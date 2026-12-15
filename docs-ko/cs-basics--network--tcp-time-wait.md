---
title: "TCP TIME_WAIT 상세 설명: 왜 기다려야 하고, 문제가 될 수 있고, 재사용할 수 있나요?"
description: TCP TIME_WAIT 상태가 존재하는 두 가지 이유(마지막 ACK의 복구 기회 + 오래된 패킷이 새 연결에 섞이는 것 방지), 대량의 TIME_WAIT가 미치는 피해의 경계와 대략적인 추정, tcp_tw_reuse의 올바른 사용법, 그리고 TIME_WAIT와 CLOSE_WAIT의 구분 및 운영 환경 조사 방법을 깊이 있게 분석합니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
head:
  - - meta
    - name: keywords
      content: TCP,TIME_WAIT,CLOSE_WAIT,2MSL,tcp_tw_reuse,tcp_tw_recycle,4-way Handshake,포트 고갈,연결 재사용,MSL,PAWS
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/tcp-time-wait.md

TCP 4-way Handshake의 마지막 단계에서 능동적으로 닫는 쪽은 ACK를 보낸 뒤 곧바로 연결을 닫지 않고 `TIME_WAIT` 상태에 들어가 기본적으로 60초를 기다립니다.

이 60초는 자주 오해를 받습니다. 리소스 낭비라고 생각하는 사람도 있고, 커널 파라미터로 강제로 끄려는 사람도 있으며, `CLOSE_WAIT`와 `TIME_WAIT`를 섞어서 조사하는 사람도 있습니다.

이 글은 운영 환경에서 가장 흔한 몇 가지 질문에 답합니다.

1. `TIME_WAIT`는 도대체 무엇을 기다릴까요?
2. `TIME_WAIT`가 대량으로 쌓이면 정말 문제가 될까요?
3. `tcp_tw_reuse`를 마음대로 켜도 될까요?
4. `TIME_WAIT`와 `CLOSE_WAIT`는 어떻게 구분할까요?

## TIME_WAIT는 단순히 "잠깐 기다렸다가 닫는" 것이 아닙니다

ACK는 이미 보냈는데 왜 포트를 점유한 채 수십 초를 기다릴까요?

능동적으로 닫는 쪽은 마지막 ACK를 보낸 뒤 곧바로 연결을 해제하지 않고 `TIME_WAIT`에 들어갑니다. RFC 9293의 연결 상태 다이어그램에서도 `TIME_WAIT`가 2MSL 타임아웃 후 TCB를 삭제하고 `CLOSED`로 들어가는 것을 볼 수 있습니다.

여기서 세부 사항 하나에 주의해야 합니다. "FIN을 받은 쪽이 반드시 TIME_WAIT에 들어가는" 것은 아닙니다. 수동적으로 닫는 쪽은 FIN을 받으면 보통 먼저 `CLOSE_WAIT`에 들어가, 로컬 애플리케이션이 남은 데이터를 처리하고 `close()` 또는 `shutdown()`을 호출하기를 기다립니다. 더 흔한 경우는 능동적으로 닫는 쪽이 상대의 마지막 FIN을 받고 마지막 ACK로 응답한 뒤 `TIME_WAIT`에 들어가는 것입니다.

**연결을 먼저 닫는 쪽이 TIME_WAIT에 들어가기 쉽습니다.** 예를 들어 클라이언트가 HTTP 단기 연결을 먼저 끊으면 `TIME_WAIT`는 대개 클라이언트에 나타나고, 서버가 먼저 연결을 끊으면 서버에도 `TIME_WAIT`가 대량으로 쌓일 수 있습니다.

조금 더 기다리는 것처럼 보이지만, 실제로는 두 가지 문제를 해결하고 있습니다.

## 첫 번째 이유: 마지막 ACK에 복구 기회를 주기 위해서

능동적으로 닫는 쪽이 마지막 ACK를 보낸 뒤 이 ACK가 네트워크에서 유실되면, 수동적으로 닫는 쪽은 자신의 FIN이 확인되지 않았다고 생각하여 FIN을 다시 보냅니다. 능동적으로 닫는 쪽이 아직 `TIME_WAIT`에 있으면 다시 ACK로 응답할 수 있지만, 이미 `CLOSED`에 들어갔다면 RST로 응답할 수 있어 상대는 비정상 종료나 연결 리셋으로 인식하게 됩니다.

```mermaid
sequenceDiagram
  participant A as 능동적으로 닫는 쪽
  participant B as 수동적으로 닫는 쪽

  B->>A: FIN
  A-->>B: ACK 유실
  Note over A: A가 TIME_WAIT에 진입<br/>연결을 바로 해제하지 않음
  B->>A: FIN 재전송
  A-->>B: ACK 재응답
  Note over B: B가 ACK를 받고 CLOSED로 진입
```

**MSL(Maximum Segment Lifetime)** 은 세그먼트가 네트워크에서 존재할 수 있는 최대 시간입니다. 2MSL은 요청-응답 한 번의 최대 RTT가 아니라 보수적으로 잡은 대기 구간입니다. 마지막 ACK가 유실된 뒤 FIN이 재전송될 때 처리할 기회를 주는 동시에, 이전 연결에서 지연된 세그먼트가 네트워크에서 사라지도록 가능한 한 보장하기 위한 것입니다.

RFC의 MSL은 프로토콜 계층의 개념이며 실제 시스템 구현은 다를 수 있다는 점에 유의해야 합니다. 일반적인 Linux 구현에서 `TIME_WAIT` 유지 시간은 보통 60초입니다. 또 하나 흔한 오해가 있습니다. `tcp_fin_timeout`이 제어하는 것은 orphaned connection의 `FIN_WAIT_2` 타임아웃이지 `TIME_WAIT`가 아닙니다. `TIME_WAIT`로 인한 포트 부담을 줄이고 싶다면 `tcp_fin_timeout`으로 `TIME_WAIT`를 줄이려 하기보다 연결 재사용, 포트 범위, 능동적으로 닫는 쪽, `tcp_tw_reuse` 조건을 먼저 살펴보는 것이 좋습니다.

## 두 번째 이유: 오래된 연결의 패킷이 새 연결에 섞이지 않게 하기 위해서

TCP 연결은 4-tuple로 식별됩니다. 출발지 IP, 출발지 포트, 목적지 IP, 목적지 포트입니다. 오래된 연결이 방금 닫혔는데 곧바로 같은 4-tuple로 새 연결을 수립하면, 오래된 연결에서 뒤늦게 도착한 데이터 패킷이 마침 새 연결의 수신 윈도우에 들어가 새 연결의 데이터로 처리될 수 있습니다.

예를 들어 보겠습니다.

```text
이전 연결: client:50000 -> server:443
서버가 보낸 SEQ=301 데이터 패킷이 네트워크를 한 바퀴 돌며 좀처럼 도착하지 않는다.

이전 연결이 닫힌 뒤 클라이언트가 같은 출발지 포트를 금방 재사용했다:
새 연결: client:50000 -> server:443

이때 이전의 SEQ=301이 클라이언트에 도착한다.
마침 새 연결의 수신 윈도우 안에 들어가면 잘못 수신될 수 있다.
```

TCP 시퀀스 번호 공간은 0부터 2^32 - 1까지이며 2^32를 모듈로로 하여 한 바퀴 돌아오기(wrap around) 때문에, 시퀀스 번호만으로는 새 세그먼트와 오래된 세그먼트를 영구적으로 구분할 수 없습니다. 실제 시스템에는 타임스탬프, PAWS(Protection Against Wrapped Sequences), 무작위 ISN 같은 보호 장치도 있지만, 이것들이 `TIME_WAIT`를 "완전히 대체하는" 만능 방안은 아닙니다. RFC 1337에서도 오래된 중복 세그먼트로 인한 TIME_WAIT 위험을 논의합니다.

## 대량의 TIME_WAIT는 정말 문제가 될까요?

`TIME_WAIT` 자체는 정상 상태입니다. 진짜 문제는 보통 능동적으로 닫는 쪽이 짧은 시간에 같은 목적지 IP + 목적지 포트로 대량의 연결을 만들어 로컬 임시 포트가 점유될 때 발생합니다.

Linux의 로컬 임시 포트 범위는 `net.ipv4.ip_local_port_range`로 확인하고 조정할 수 있습니다. 업스트림 커널 문서의 기본 범위는 `32768 60999`이며, 실제 환경은 해당 머신의 출력을 기준으로 해야 합니다.

```bash
cat /proc/sys/net/ipv4/ip_local_port_range
```

클라이언트가 짧은 시간에 같은 목적지 IP + 목적지 포트로 반복해서 연결하고 이전 연결이 모두 `TIME_WAIT`에 머물러 있으면, 로컬에서 사용 가능한 임시 포트가 가득 차서 새 연결에 출발지 포트를 할당하지 못할 수 있습니다. 흔한 오류는 다음과 같습니다.

```text
Cannot assign requested address
```

다음 방식으로 판단할 수 있습니다.

- **서버에서 TIME_WAIT가 많이 보이는 경우**: 서버가 먼저 연결을 닫았는지 먼저 확인합니다. 예를 들어 서버가 단기 연결을 먼저 끊었거나, 게이트웨이가 업스트림 연결을 먼저 닫았거나, 커넥션 풀이 연결을 먼저 퇴출했을 수 있습니다.
- **클라이언트나 게이트웨이에서 TIME_WAIT가 많이 보이는 경우**: 단기 연결 폭주가 있는지, 커넥션 풀이 재사용되지 않는지, HTTP keep-alive가 꺼져 있는지, 업스트림이 자주 연결을 끊는지를 중점적으로 봅니다.

대략적인 추정도 해 볼 수 있습니다.

```text
같은 목적지 IP:Port로의 단기 연결 상한 ≈ 사용 가능한 임시 포트 수 / TIME_WAIT 유지 시간
```

예를 들어 기본 포트 범위 `32768~60999`는 대략 2.8만 개의 포트입니다. `TIME_WAIT` 유지 시간이 약 60초라면, 같은 목적지 IP:Port에 단기 연결을 지속적으로 새로 만드는 상한은 대략 수백 QPS 수준입니다. 실제 결과는 연결 재사용, 포트 예약, NAT, 커널 정책, 서로 다른 원격 4-tuple의 재사용 규칙의 영향도 받으므로 `TIME_WAIT` 총 개수만 보고 결론을 내려서는 안 됩니다.

## 왜 tcp_tw_reuse를 마음대로 켜지 말라고 할까요?

`tcp_tw_reuse`는 프로토콜이 안전하다고 판단하는 조건에서 새로운 능동적 연결을 위해 `TIME_WAIT` socket을 재사용하도록 허용합니다. 포트 부담을 줄이는 지름길처럼 보이지만, 이런 파라미터는 TCP가 오래된 연결의 세그먼트를 기다리는 정책을 바꾸는 것이므로 범용 스위치로 취급해서는 안 됩니다.

세 가지 층위로 나눠서 봐야 합니다.

1. **"새 세그먼트가 충분히 새로운가"를 타임스탬프 같은 조건으로 판단합니다.** 타임스탬프는 일부 오래된 세그먼트를 걸러낼 수 있지만 모든 이상 상황을 커버하지는 못합니다. RFC 1337은 `TIME_WAIT` 상태가 오래된 RST 같은 세그먼트로 인해 일찍 종료되는 위험을 중점적으로 논의했습니다. 오래된 데이터 세그먼트가 새 연결이 받아들일 수 있는 윈도우에 들어가면 새 데이터와 오래된 데이터가 섞일 수 있으며, 오래된 ACK의 영향은 시퀀스 번호, 윈도우, 구현 세부 사항에 달려 있으므로 오래된 RST와 같은 종류의 연결 끊김 위험으로 곧바로 나란히 놓는 것은 적절하지 않습니다.
2. **현재 업스트림 Linux 문서에서 `tcp_tw_reuse`는 0/1/2를 가질 수 있고 기본값은 2입니다.** loopback 트래픽에만 재사용을 허용한다는 뜻이며, `1`이 전역 활성화입니다. 하지만 오래된 버전의 커널 문서, 배포판 man page, 과거 자료에는 여전히 "기본값은 꺼짐"으로 쓰여 있을 수 있으므로, 실제 머신에서는 `sysctl net.ipv4.tcp_tw_reuse`를 기준으로 해야 합니다. 커널 문서도 전문가의 조언이나 명확한 필요 없이 수정하지 말라고 분명히 경고합니다.
3. **`tcp_tw_reuse`를 이미 폐기된 `tcp_tw_recycle`과 혼동하지 마세요.** `tcp_tw_recycle`은 NAT 환경에서 타임스탬프 충돌을 일으켜 대량의 연결이 비정상적으로 폐기되며, Linux 4.12 이후 제거되었습니다. 인터넷의 오래된 글 중에는 여전히 `tcp_tw_reuse`와 `tcp_tw_recycle`을 함께 켜라고 권하는 것이 많은데, 이런 설정은 그대로 따라 하면 안 됩니다.

한마디로, `tcp_tw_reuse`는 논의할 수 있지만 Linux 버전, loopback 여부, NAT 경유 여부, 타임스탬프 활성화 여부, 정말로 포트 고갈이 존재하는지를 종합해서 판단해야 합니다. 애플리케이션 계층에서 해결할 수 있는 것은 애플리케이션 계층에서 먼저 해결하세요.

## TIME_WAIT와 CLOSE_WAIT: 하나는 정상적인 대기이고, 다른 하나는 애플리케이션이 마무리하지 못한 쪽에 가깝습니다

연결 상태를 조사할 때는 `CLOSE_WAIT`가 `TIME_WAIT`보다 대개 더 경계할 만합니다.

상대의 FIN을 받으면 로컬 커널은 ACK로 응답한 뒤 `CLOSE_WAIT`에 들어가, 애플리케이션이 남은 데이터를 처리하고 `close()` 또는 `shutdown()`을 호출하기를 기다립니다. Java 서비스에서 `CLOSE_WAIT`가 쌓이는 것은 흔히 연결이 제대로 닫히지 않은 것과 관련이 있습니다. 예를 들어 직접 작성한 Socket, close하지 않은 HTTP 클라이언트 응답 본문, 예외 분기에서 일찍 return한 경우, 반납되지 않은 커넥션 풀 연결 등이 모두 커널은 이미 상대의 FIN에 ACK를 보냈는데도 애플리케이션이 close를 호출하지 않는 상황을 만들 수 있습니다.

먼저 다음 방식으로 판단해 볼 수 있습니다.

- **TIME_WAIT**: 능동적으로 닫는 쪽이 2MSL을 기다리는 상태로, 보통 프로토콜 설계의 일부입니다.
- **CLOSE_WAIT**: 수동적으로 닫는 쪽이 상대가 더 이상 보내지 않는다는 것은 이미 알고 있지만, 로컬 애플리케이션이 아직 socket을 닫지 않은 상태입니다. 대량으로 쌓였다면 애플리케이션 코드가 연결을 해제하지 않았는지, 스레드가 멈췄는지, 커넥션 풀 반납에 이상이 있는지, 읽기/쓰기 흐름이 finally까지 도달하지 못했는지를 우선 의심하세요.

| 상태       | 주로 나타나는 쪽     | 의미                                                    | 조사 방향                                                        |
| ---------- | -------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| TIME_WAIT  | 능동적으로 닫는 쪽   | 마지막 ACK 재전송 기회를 기다리고, 오래된 세그먼트가 사라지기도 기다림 | 단기 연결, 커넥션 풀, keep-alive, 포트 범위                      |
| CLOSE_WAIT | 수동적으로 닫는 쪽   | 상대는 이미 닫았지만 로컬 애플리케이션이 아직 close하지 않음 | 코드가 socket을 해제하는지, 스레드가 멈췄는지, 커넥션 풀이 누수되는지 |

## 조사할 때는 개수만 보지 말고 누가 먼저 닫는지부터 확인하세요

![TIME_WAIT와 CLOSE_WAIT 문제의 조사 흐름](https://oss.javaguide.cn/github/javaguide/cs-basics/network/tcp-time-wait-close-wait-troubleshooting-flowchart.png)

`TIME_WAIT`나 `CLOSE_WAIT`가 대량으로 보이면 먼저 아래 몇 가지 명령으로 방향을 잡을 수 있습니다.

`ss`는 Linux에서 `iproute2`가 제공하는 명령이며 macOS에는 기본으로 없습니다. 개발 환경이 macOS라면 `netstat`과 `lsof`로 대체할 수 있습니다.

```bash
# Linux: TCP 상태별 개수 확인
ss -ant | awk 'NR>1 {cnt[$1]++} END {for (s in cnt) print s, cnt[s]}'

# macOS: TCP 상태별 개수 확인
netstat -anp tcp | awk '$1 ~ /^tcp/ {cnt[$NF]++} END {for (s in cnt) print s, cnt[s]}'

# Linux: TIME-WAIT가 주로 어떤 목적지에 몰려 있는지 확인
ss -ant state time-wait | awk 'NR>1 {print $5}' | sort | uniq -c | sort -nr | head

# macOS: TIME-WAIT가 주로 어떤 원격에 몰려 있는지 확인
netstat -anp tcp | awk '$1 ~ /^tcp/ && $NF=="TIME_WAIT" {print $(NF-1)}' | sort | uniq -c | sort -nr | head

# Linux: CLOSE-WAIT가 어느 프로세스에 대응하는지 확인 (프로세스 정보를 보려면 sudo 필요)
sudo ss -tanp state close-wait

# macOS: CLOSE-WAIT가 어느 프로세스에 대응하는지 확인
sudo lsof -nP -iTCP -sTCP:CLOSE_WAIT

# Linux: listen socket의 accept queue 상황 확인
ss -ltn
```

![macOS: TCP 상태별 개수와 TIME-WAIT가 주로 어떤 원격에 몰려 있는지 확인](https://oss.javaguide.cn/github/javaguide/cs-basics/network/macos-check-tcp-state-count-and-time-wait-remote-distribution.png)

명령 뒤에 있는 판단 기준은 다음과 같습니다.

- **TIME_WAIT가 특정 원격 서비스에 몰려 있는 경우**: 단기 연결이 너무 많지 않은지, HTTP 연결 재사용이 동작하지 않는지, 커넥션 풀 설정이 너무 작지 않은지, 커넥션 풀이 자주 파괴되지 않는지, 또는 상대가 자주 먼저 연결을 끊지 않는지 확인합니다.
- **CLOSE_WAIT가 특정 로컬 프로세스에 몰려 있는 경우**: 애플리케이션 코드를 우선 점검하세요. 특히 예외 분기에서 응답 본문, socket, 연결 객체를 닫았는지 봅니다.
- **LISTEN socket의 Recv-Q가 오랫동안 Send-Q에 가까운 경우**: accept queue 적체를 중점적으로 조사하여, 애플리케이션 accept가 제때 이루어지는지, 스레드 풀이 멈추지 않았는지, backlog 설정이 너무 작지 않은지 살펴봅니다.
- 게이트웨이, 프록시, 크롤러, 부하 테스트 클라이언트에서는 `TIME_WAIT`가 더 흔하고, Java 서버 내부의 의존성 호출에서 누수가 발생하면 `CLOSE_WAIT`가 더 흔합니다.

## 절제된 최적화 제안

우선순위에 따라 조사하세요.

1. **불필요한 단기 연결을 우선 줄이기**: HTTP keep-alive를 켜고 커넥션 풀을 재사용합니다.
2. **누가 연결을 먼저 닫는지 확인**: 서버, 클라이언트, 게이트웨이, 커넥션 풀 모두 능동적으로 닫는 쪽이 될 수 있습니다.
3. **애플리케이션 측 리소스 해제 점검**: 특히 HTTP 응답 본문, Socket, 데이터베이스 연결, 커넥션 풀 연결의 반납을 확인합니다.
4. **로컬 포트 범위 확대**: 클라이언트의 단기 연결이 실제로 매우 많고 포트 고갈의 증거가 있을 때에 한해 `ip_local_port_range` 조정을 고려합니다.
5. **커널 파라미터는 마지막에**: `tcp_tw_reuse`, `tcp_abort_on_overflow`, `tcp_syncookies`는 모두 Linux 버전, 비즈니스 연결 모델, NAT 경유 여부, 공격 여부, 실제 관측 데이터가 있는지를 종합해서 판단해야 하며, 인터넷의 설정을 그대로 따라 하는 것은 권장하지 않습니다.

`TIME_WAIT`가 많다고 해서 반드시 장애는 아닙니다. `CLOSE_WAIT`가 많다면 보통 먼저 코드를 봐야 합니다. 이 두 상태는 모두 "연결이 깔끔하게 닫히지 않은 것"처럼 보이지만 문제의 방향은 완전히 다릅니다.

## 참고

- RFC 9293: Transmission Control Protocol（TCP）：<https://www.rfc-editor.org/rfc/rfc9293>
- RFC 1337: TIME-WAIT Assassination Hazards in TCP：<https://www.rfc-editor.org/rfc/rfc1337>
- Linux 커널 ip-sysctl 문서：<https://www.kernel.org/doc/Documentation/networking/ip-sysctl.txt>
- SoByte - 왜 TCP에는 TIME_WAIT 상태가 필요한가 (중국어 글)：<https://www.sobyte.net/post/2022-10/tcp-time-wait/>
