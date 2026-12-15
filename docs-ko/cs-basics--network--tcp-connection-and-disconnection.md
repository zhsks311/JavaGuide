---
title: TCP 3-way Handshake와 4-way Handshake(전송 계층)
description: TCP 3-way Handshake와 4-way Handshake를 한 번에 정리합니다. SEQ/ACK/SYN/FIN이 어떻게 동기화되는지, TIME_WAIT와 2MSL이 필요한 이유, 반연결 큐(SYN Queue)와 완전 연결 큐(Accept Queue)의 동작 방식, 그리고 고동시성과 SYN Flood 상황에서 backlog/somaxconn/syncookies가 미치는 영향을 다룹니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
head:
  - - meta
    - name: keywords
      content: TCP,3-way Handshake,4-way Handshake,3-way Handshake 이유,4-way Handshake 이유,TIME_WAIT,CLOSE_WAIT,2MSL,상태 머신,SEQ,ACK,SYN,FIN,RST,반연결 큐,완전 연결 큐,SYN 큐,Accept 큐,backlog,somaxconn,SYN Flood,syncookies
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/tcp-connection-and-disconnection.md

TCP 3-way Handshake와 4-way Handshake는 흔히 하나의 흐름도로 외워집니다. 클라이언트가 `SYN`을 보내고, 서버가 `SYN+ACK`로 응답하고, 마지막으로 `ACK`가 한 번 더 오갑니다. 연결을 닫을 때는 다시 `FIN`, `ACK`, `FIN`, `ACK` 순서로 진행됩니다.

하지만 실제로 네트워크 문제를 조사하거나 패킷 캡처를 보거나 면접 질문을 이야기할 때는 순서만 외워서는 부족한 경우가 많습니다. 예를 들어 연결 수립은 왜 2-way Handshake가 아닐까요? 서버가 세 번째 Handshake를 받은 뒤 연결은 정확히 어느 큐에 들어갈까요? 4-way Handshake에서 ACK와 FIN은 왜 보통 따로 보내질까요? 그리고 어떤 조건에서 3-way로 합쳐질 수 있을까요?

이 글은 TCP 연결의 수립과 해제를 중심으로 이런 질문을 하나로 엮어 설명합니다.

1. TCP 3-way Handshake의 각 단계는 무엇을 할까요?
2. 연결 수립에 2-way나 4-way가 아니라 3-way Handshake가 필요한 이유는 무엇일까요?
3. 반연결 큐와 완전 연결 큐는 각각 무엇을 저장할까요?
4. TCP 4-way Handshake의 각 단계는 무엇을 할까요?
5. `TIME_WAIT`, `CLOSE_WAIT`, 3-way 종료 같은 세부 사항은 어떻게 이해해야 할까요?

> **용어 약속**: 이 글의 본문에서는 `SYN_RCVD`, `TIME_WAIT`처럼 밑줄을 사용하는 표기로 통일합니다. RFC에서는 `SYN-RECEIVED`, `TIME-WAIT`로 자주 쓰고, Linux `ss` 명령에서는 `syn-recv`, `time-wait`로 자주 표시됩니다. 모두 같은 종류의 TCP 상태를 가리키며, 문맥에 따라 표기만 다를 뿐입니다.

## 연결 수립: TCP 3-way Handshake

![TCP 3-way Handshake 도해](https://oss.javaguide.cn/github/javaguide/cs-basics/network/tcp-shakes-hands-three-times.png)

가장 흔한 "한쪽이 능동적으로 연결을 시작하고 다른 한쪽이 수동적으로 대기(listen)하는" 시나리오에서 TCP 연결은 보통 3-way Handshake로 수립됩니다.

1. **첫 번째 Handshake(SYN)**: 클라이언트가 서버로 SYN(Synchronize Sequence Numbers) 세그먼트를 보냅니다. 여기에는 클라이언트가 생성한 초기 시퀀스 번호(Initial Sequence Number, ISN)가 들어 있으며, 예를 들어 `seq=x`입니다. 전송 후 클라이언트는 `SYN_SENT` 상태가 되어 서버의 확인을 기다립니다.
2. **두 번째 Handshake(SYN+ACK)**: 서버는 SYN을 받고 연결을 수락하면 SYN+ACK 세그먼트로 응답합니다. 이 세그먼트에는 두 가지 핵심 정보가 들어 있습니다.
   - **SYN**: 서버도 자신의 초기 시퀀스 번호를 동기화해야 하므로, 서버가 생성한 ISN(예: `seq=y`)을 함께 보냅니다.
   - **ACK**: 클라이언트의 SYN을 받았음을 확인하는 용도이며, 확인 응답 번호는 클라이언트의 초기 시퀀스 번호에 1을 더한 값, 즉 `ack=x+1`로 설정됩니다.
   - 이 세그먼트를 보낸 뒤 서버는 `SYN_RCVD` 상태가 됩니다.
3. **세 번째 Handshake(ACK)**: 클라이언트는 서버의 SYN+ACK를 받으면 서버에 최종 확인 세그먼트를 보냅니다. 클라이언트의 SYN이 시퀀스 번호를 하나 소비하므로 이 ACK 세그먼트의 시퀀스 번호는 보통 `seq=x+1`이며, 서버의 SYN을 확인하기 위해 확인 응답 번호는 `ack=y+1`이 됩니다. 전송 후 클라이언트는 `ESTABLISHED` 상태가 됩니다. 서버도 이 ACK를 받으면 `ESTABLISHED` 상태가 됩니다.

이로써 양쪽은 초기 시퀀스 번호 동기화를 마치고, 이 연결에서 양방향 데이터 전송을 시작할 수 있음을 확인합니다.

### 반연결 큐와 완전 연결 큐란 무엇인가요?

```mermaid
sequenceDiagram
  autonumber
  participant C as 클라이언트 Client
  participant K as 서버 커널 TCP
  box 서버 커널 큐
    participant SQ as 반연결 큐 SYN queue
    participant AQ as 완전 연결 큐 Accept queue
  end
  participant App as 사용자 영역 애플리케이션 Server app

  C->>K: SYN
  K-->>C: SYN+ACK
  Note over SQ: 커널이 해당 연결의 요청 엔트리를 생성<br/>연결 상태 SYN_RCVD<br/>SYN queue에 추가

  C->>K: ACK 세 번째 Handshake
  Note over SQ,AQ: 커널이 ACK를 받고 Handshake 완료<br/>연결을 SYN queue에서 Accept queue로 이동<br/>큐에 여유가 있을 때만 진입 가능
  Note over AQ: 연결 완료 accept 가능<br/>연결 상태 ESTABLISHED

  App->>K: accept
  K-->>App: 준비된 socket 반환
  Note over AQ: 해당 연결이 Accept queue에서 제거됨
```

TCP 3-way Handshake 과정에서 서버 커널은 보통 두 개의 큐로 연결 요청을 관리합니다. 아래 설명은 일반적인 Linux 동작을 기준으로 하며, 운영체제, 커널 버전, socket 옵션, 배포 환경에 따라 세부 사항이 다를 수 있습니다.

1. **반연결 큐(SYN Queue)**:
   - "Handshake가 아직 끝나지 않은" 요청을 저장합니다. 서버가 SYN을 받고 SYN+ACK로 응답하면 연결은 `SYN_RCVD`가 되어 클라이언트의 최종 ACK를 기다립니다.
   - ACK가 계속 오지 않으면 커널은 재전송 정책에 따라 SYN+ACK를 다시 보내고, 결국 타임아웃으로 정리합니다.
   - 자주 관련되는 파라미터로 `net.ipv4.tcp_max_syn_backlog`가 있습니다. SYN Flood 상황에서는 `net.ipv4.tcp_syncookies`도 관련됩니다.
2. **완전 연결 큐(Accept Queue)**:

   - "Handshake는 끝났지만 애플리케이션이 아직 accept하지 않은" 연결을 저장합니다. 서버가 최종 ACK를 받으면 연결은 `ESTABLISHED`가 되고 완전 연결 큐에 들어가 애플리케이션 계층의 `accept()`가 가져가기를 기다립니다.
   - 큐 용량은 `listen(fd, backlog)`와 시스템 상한 `net.core.somaxconn`의 영향을 함께 받습니다. 실무에서는 유효 상한을 대략 `min(backlog, somaxconn)`으로 이해하는 경우가 많지만, 구체적인 동작은 커널 버전과 애플리케이션 설정에 따라 달라집니다.

정리하면 다음과 같습니다.

| 큐                         | 역할                                         | 상태          | 제거 조건                     |
| -------------------------- | -------------------------------------------- | ------------- | ----------------------------- |
| 반연결 큐(SYN Queue)       | Handshake가 끝나지 않은 연결을 저장          | `SYN_RCVD`    | ACK 수신 / 타임아웃 재전송 실패 |
| 완전 연결 큐(Accept Queue) | Handshake가 끝나 애플리케이션 accept를 기다리는 연결을 저장 | `ESTABLISHED` | 애플리케이션 계층의 `accept()`가 꺼냄 |

완전 연결 큐가 가득 차면 `net.ipv4.tcp_abort_on_overflow`가 처리 방식에 영향을 줍니다.

- `0`(기본값): Linux는 보통 즉시 RST를 반환하지 않고 세 번째 Handshake의 ACK를 버릴 수 있습니다. 그러면 서버는 Handshake가 완전히 끝나지 않은 상태에 머물면서 SYN+ACK를 재전송합니다. 클라이언트는 세 번째 ACK를 보낸 뒤 보통 `connect()`가 성공했다고 판단하지만, 서버는 이 연결을 완전 연결 큐에 넣지 않았습니다. 그래서 클라이언트가 이후 데이터를 보내도 정상적인 응답을 한참 받지 못할 수 있으며, 결국 첫 패킷 블로킹, 읽기 타임아웃, 재시도로 나타납니다.
- `1`: 클라이언트에 바로 `RST`로 응답하여 연결이 빠르게 실패하게 합니다.

조사할 때는 `ss -ltn`으로 listen 중인 socket을 볼 수 있습니다. `LISTEN` 상태에서 `Recv-Q`는 보통 현재 backlog에서 애플리케이션 accept를 기다리는 연결 수를, `Send-Q`는 socket backlog 상한을 나타냅니다. `Recv-Q`가 오랫동안 `Send-Q`에 가까우면 애플리케이션의 accept 지연, 작은 backlog, 스레드 풀 정체, GC 지연(stall), 또는 짧은 시간의 연결 급증을 중점적으로 의심해야 합니다.

반연결 큐가 가득 찼을 때 `tcp_syncookies=1`이면 Linux는 SYN backlog 오버플로 시 SYN Cookie를 활성화합니다. 서버는 요청마다 완전한 반연결 상태를 유지하는 대신, 필요한 정보를 반환하는 SYN+ACK에 인코딩해 넣습니다. 즉 SYN Cookie가 적용되면 서버는 이 SYN을 위해 반연결 큐에 일반적인 상태를 할당하지 않으며, 유효한 최종 ACK를 받은 뒤에야 커널이 cookie를 검증하고 연결에 필요한 정보를 재구성합니다.

하지만 SYN Cookie는 방어 수단이지 용량 확장 수단이 아닙니다. SYN Flood가 반연결 큐에 주는 충격을 완화할 수 있지만 여전히 CPU를 소모하며, 공격 트래픽이 이미 대역폭을 가득 채웠다면 SYN Cookie로도 근본적으로 가용성을 회복할 수 없습니다. 또한 SYN Cookie 모드에서는 일부 TCP 확장 기능이 제한될 수 있고, 고지연·고대역폭 링크에서는 성능이 저하될 수 있습니다. `tcp_syncookies=2`는 테스트 용도에 가깝고, 운영 환경의 기본 설정으로는 권장하지 않습니다.

### 왜 3-way Handshake가 필요한가요?

TCP 3-way Handshake는 주로 두 가지 일을 합니다. **양쪽의 초기 시퀀스 번호를 동기화**하고, **양쪽의 송수신 경로가 사용 가능한지 확인**하는 것입니다. 실제 데이터의 신뢰성 있는 전달은 이후 전송 과정의 확인 응답, 재전송, 윈도우 제어, 혼잡 제어에 달려 있습니다.

#### 1. 양쪽의 송수신 능력을 확인하고 초기 시퀀스 번호를 동기화

```mermaid
sequenceDiagram
  autonumber
  participant C as 클라이언트 Client
  participant S as 서버 Server

  Note over C,S: 목표 양쪽 ISN을 동기화하고 양방향 도달 가능 여부를 확인

  C->>S: SYN seq=ISN_C
  Note right of S: 서버는 C→S 방향이 도달 가능함을 알게 됨<br/>클라이언트는 보낼 수 있고 서버는 받을 수 있음
  Note right of S: 서버 상태 SYN_RCVD

  S->>C: SYN+ACK seq=ISN_S ack=ISN_C+1
  Note left of C: 클라이언트는 S→C 방향이 도달 가능함을 알게 됨<br/>서버가 자신의 SYN을 받았다는 것도 알게 됨

  C->>S: ACK seq=ISN_C+1 ack=ISN_S+1
  Note left of C: 클라이언트 상태 ESTABLISHED
  Note right of S: 서버는 클라이언트가 SYN+ACK를 받았음을 알게 됨<br/>Handshake가 닫힌 고리를 이루고 양쪽 ISN 동기화 완료
  Note right of S: 서버 상태 ESTABLISHED

  Note over C,S: 연결 수립 완료 데이터 전송 시작 가능
```

TCP는 시퀀스 번호(SEQ)와 확인 응답 번호(ACK)에 의존해 데이터의 순서 보장, 중복 제거, 재전송을 수행합니다. 3-way Handshake는 양쪽의 ISN을 교환하고 확인함으로써 "어느 번호부터 데이터를 주고받을지"에 두 끝단이 합의하게 하며, 동시에 단방향 정보만으로 연결 수립 상태에 들어가는 것을 피합니다.

다음 표로 기억할 수 있습니다.

| 단계 | 세그먼트     | 확인할 수 있는 것                                                                   |
| ---- | ------------ | ----------------------------------------------------------------------------------- |
| 1    | C→S: SYN     | 서버가 알게 되는 것: 클라이언트는 보낼 수 있고 서버는 받을 수 있으며 C→S 방향이 도달 가능함 |
| 2    | S→C: SYN+ACK | 클라이언트가 알게 되는 것: 서버는 보낼 수 있고 클라이언트는 받을 수 있음. 동시에 서버가 자신의 SYN을 받았음을 확인 |
| 3    | C→S: ACK     | 서버가 알게 되는 것: 클라이언트가 SYN+ACK를 받았고 S→C 방향도 서버 쪽에서 확인됨. 이로써 Handshake가 닫힌 고리가 됨 |

주의할 점이 있습니다. 2단계가 끝난 시점에는 클라이언트만 양방향 도달 가능을 확인한 상태입니다. 서버는 이때 자신이 보낸 SYN+ACK를 클라이언트가 받았는지 아직 모릅니다. 서버는 세 번째 Handshake의 ACK를 받아야 비로소 이 고리를 확인하게 되며, 이것이 2-way Handshake로 부족한 핵심 이유입니다.

#### 2. 이미 무효가 된 연결 요청이 잘못 수립되는 것을 방지

```mermaid
sequenceDiagram
    participant C as 클라이언트 Client
    participant S as 서버 Server

    Note over C,S: 시나리오 오래된 SYN 세그먼트가 네트워크에서 지연됨

    C->>S: 1. SYN 전송 오래된 요청 지연 중
    Note over C: 클라이언트 타임아웃 해당 요청 포기

    C->>S: 2. SYN 전송 새 요청
    S-->>C: 3. 연결 수립 후 정상 해제

    rect rgb(255, 240, 240)
        Note right of S: 이때 오래된 SYN이 뒤늦게 서버에 도착
        S->>C: 4. SYN+ACK 전송 오래된 요청에 대한 응답

        alt 2-way Handshake인 경우
            Note right of S: 서버가 SYN+ACK를 응답한 뒤<br/>연결이 수립되었다고 간주한다고 가정
            Note right of S: 연결이 잘못 수립됨<br/>리소스를 할당하여 낭비 발생
        else 3-way Handshake인 경우
            Note left of C: 클라이언트에는 해당 연결 상태가 없음<br/>또는 예상하지 못한 세그먼트로 판단
            C->>S: 5. RST 전송 또는 그냥 폐기
            Note right of S: RST를 받으면 즉시 정리<br/>또는 ACK가 오지 않아 타임아웃 후 정리
        end
    end
```

다음과 같은 시나리오를 생각해 보겠습니다. 클라이언트가 보낸 첫 번째 연결 요청 SYN1이 네트워크 지연으로 정체됩니다. 클라이언트는 타임아웃 후 SYN2를 다시 보내 연결을 성공적으로 수립하고, 데이터 전송을 마친 뒤 연결도 해제합니다. 그때서야 지연되었던 SYN1이 서버에 도착합니다.

- **2-way Handshake인 경우**: 서버는 이 무효한 SYN1을 받고 새 연결 요청으로 오인해 즉시 리소스를 할당하고 연결을 수립할 수 있습니다. 하지만 클라이언트에는 이 연결을 맺을 의도가 이미 없고 전송에 협조하지도 않으므로, 서버는 혼자서 무효한 연결을 유지하게 됩니다.
- **세 번째 Handshake가 있는 경우**: 서버가 무효한 SYN1을 받고 SYN+ACK로 응답한 뒤에도 클라이언트의 최종 ACK를 기다려야 합니다. 클라이언트에는 현재 이 연결 상태가 없으므로 그냥 폐기하거나 RST를 보낼 수 있습니다. 서버는 유효한 ACK를 받지 못하므로 결국 잘못된 연결을 정리합니다.

따라서 3-way Handshake는 "패킷을 한 번 더 보내는 것"이 아닙니다. 연결 수립 과정이 닫힌 고리를 이루게 하여, 네트워크에서 지연되거나 중복된 과거 요청이 새 연결을 방해하지 못하게 합니다.

### 두 번째 Handshake에서 이미 ACK를 돌려주는데, 왜 SYN도 함께 보내나요?

두 번째 Handshake의 ACK는 "서버가 클라이언트의 SYN을 받았음"을 확인하기 위한 것입니다. 즉 C→S 방향의 요청이 도달했음을 확인합니다.

SYN을 함께 보내는 이유는 서버도 자신의 ISN을 클라이언트에 동기화하고 클라이언트의 확인을 받아야 하기 때문입니다. 양쪽의 ISN 동기화가 모두 끝나야 이후의 신뢰성 있는 전송에 공통의 시퀀스 번호 시작점이 생깁니다.

간단히 말해 ACK는 "네 SYN을 받았다"는 뜻이고, SYN은 "나도 내 초기 시퀀스 번호를 동기화해야 하니 확인해 달라"는 뜻입니다.

> SYN(Synchronize Sequence Numbers)은 TCP가 연결을 수립할 때 사용하는 동기화 신호입니다. 클라이언트가 먼저 SYN을 보내면 서버가 SYN+ACK로 응답하고, 마지막으로 클라이언트가 ACK로 확인합니다. 이렇게 해야 양쪽이 초기 시퀀스 번호 동기화를 마치고, 신뢰성 있는 데이터 전송에 사용할 TCP 연결을 수립할 수 있습니다.

### 3-way Handshake 과정에서 데이터를 실을 수 있나요?

일반 TCP에서는 세 번째 Handshake의 ACK가 데이터를 실을 수 있습니다. RFC 9293도 연결 동기화 단계에서 데이터를 실은 세그먼트가 나타나는 것을 허용하지만, 수신 측은 데이터가 유효하다고 확인하기 전에는 이 데이터를 애플리케이션에 전달해서는 안 됩니다. 보통 연결이 `ESTABLISHED`에 들어간 뒤에야 애플리케이션 계층이 이 데이터를 읽을 수 있습니다.

세 번째 Handshake의 ACK가 유실되었더라도, 클라이언트가 이후 데이터를 싣고 ACK 플래그가 설정된 세그먼트를 보냈다면 서버는 이를 유효한 세 번째 Handshake 확인으로 간주할 수 있습니다. 연결이 수립된 것으로 판단한 뒤 서버는 해당 데이터를 계속 처리합니다.

이것은 TCP Fast Open(TFO)과는 다릅니다. TFO는 첫 번째 SYN부터 애플리케이션 데이터를 싣는 방식으로, 클라이언트, 서버, 시스템 설정이 모두 지원해야 하며 일반 TCP의 기본 동작이 아닙니다.

## 연결 해제: TCP 4-way Handshake

![TCP 4-way Handshake 도해](https://oss.javaguide.cn/github/javaguide/cs-basics/network/tcp-waves-four-times.png)

TCP는 전이중(full-duplex) 통신이며 양 끝단의 전송 방향은 서로 독립적입니다. 연결을 닫을 때는 보통 두 방향 각각에서 "나는 더 보내지 않겠다"와 "네가 더 보내지 않는다는 것을 확인했다"는 과정을 마쳐야 하므로, 논리적으로 "4-way Handshake"라고 설명하는 경우가 많습니다.

다만 4-way Handshake는 논리적인 동작을 말하는 것이며, 패킷을 캡처했을 때 항상 독립된 세그먼트 4개가 보인다는 뜻은 아닙니다. 어떤 시나리오에서는 ACK와 FIN이 하나의 세그먼트로 합쳐질 수 있습니다.

전형적인 흐름은 다음과 같습니다.

1. **첫 번째 Handshake(FIN)**: 클라이언트(또는 어느 쪽이든)가 자신의 전송 방향을 닫기로 결정하면 FIN 세그먼트를 보내 더 보낼 데이터가 없음을 알립니다. 이 세그먼트에는 시퀀스 번호(예: `seq=u`)가 들어 있습니다. 전송 후 능동적으로 닫는 쪽은 `FIN_WAIT_1` 상태가 됩니다.
2. **두 번째 Handshake(ACK)**: 서버는 FIN을 받으면 확인 응답 번호 `ack=u+1`인 ACK로 응답합니다. 전송 후 서버는 `CLOSE_WAIT` 상태가 됩니다. 클라이언트는 ACK를 받고 `FIN_WAIT_2` 상태가 됩니다. 이때 연결은 **반닫힘(Half-Close)** 상태입니다. 클라이언트에서 서버로 가는 전송 방향은 닫혔지만, 서버는 여전히 클라이언트에 남은 데이터를 계속 보낼 수 있습니다.
3. **세 번째 Handshake(FIN)**: 서버는 남은 데이터를 모두 보냈다고 확인하면 자신도 FIN을 보내 전송 방향을 닫을 준비가 되었음을 알립니다. 이 세그먼트에도 시퀀스 번호(예: `seq=v`)가 들어 있으며, 보통 현재의 확인 응답 번호(예: `ack=u+1`)도 계속 싣습니다. 전송 후 서버는 `LAST_ACK` 상태가 되어 클라이언트의 최종 확인을 기다립니다.
4. **네 번째 Handshake(ACK)**: 클라이언트는 서버의 FIN을 받으면 확인 응답 번호 `ack=v+1`인 최종 ACK로 응답합니다. 전송 후 클라이언트는 `TIME_WAIT` 상태가 됩니다. 서버는 이 ACK를 받으면 `CLOSED`가 됩니다. 클라이언트는 `TIME_WAIT` 상태에서 2MSL을 기다린 뒤 최종적으로 `CLOSED`가 됩니다.

여기서는 이해를 돕기 위해 클라이언트가 연결 종료를 시작하는 경우를 예로 들었습니다. 실제로는 누가 먼저 연결을 닫든 먼저 닫은 쪽이 `TIME_WAIT`에 들어가며, 이는 "클라이언트 / 서버"라는 역할과 반드시 관련되지는 않습니다.

> 구분에 주의하세요. **반닫힘(Half-Close)** 은 한 방향이 이미 FIN을 보냈지만 다른 방향은 계속 데이터를 보낼 수 있는 상태를 말합니다. **반열림 연결(Half-Open Connection)** 은 보통 한쪽이 크래시, 재시작, 상태 유실을 겪은 뒤에도 다른 쪽은 여전히 연결이 존재한다고 생각하는 상태를 말합니다. 두 개념은 서로 다릅니다.

TCP 연결 수립과 종료의 일반적인 상태 전이 경로는 아래와 같습니다. 그림에서는 동시 오픈, 동시 종료, RST, CLOSING 등 드물거나 비정상적인 분기를 생략했습니다.

![TCP 연결 수립과 종료의 일반적인 상태 전이 경로](https://oss.javaguide.cn/github/javaguide/cs-basics/network/tcp-state-diagram.png)

### 왜 4-way Handshake가 필요한가요?

TCP는 전이중이기 때문입니다. A가 더 보내지 않겠다고 해서 B도 곧바로 보낼 데이터가 없는 것은 아닙니다.

예를 들어 A와 B가 전화를 하다가 통화가 끝나가는 상황을 생각해 봅시다.

1. A가 말합니다. "나는 더 할 말이 없어." (A가 FIN 전송)
2. B가 대답합니다. "알겠어." 하지만 B에게는 아직 할 말이 있을 수 있습니다. (B가 ACK 응답)
3. B는 남은 말을 계속하고, 마지막에 말합니다. "나도 다 말했어." (B가 FIN 전송)
4. A가 대답합니다. "알았어." (A가 ACK 응답)

이것을 TCP에 대응시키면 두 방향을 각각 닫고 각각 확인하는 과정입니다.

### 왜 보통 서버가 보내는 ACK와 FIN을 합쳐서 3-way 종료로 만들 수 없나요?

```mermaid
sequenceDiagram
  autonumber
  participant C as 클라이언트
  participant K as 서버 커널
  participant A as 서버 애플리케이션

  Note over C,K: 클라이언트가 종료를 시작
  C->>K: FIN
  Note right of K: 커널이 ACK로 응답<br/>상대 FIN을 확인하기 위함
  K-->>C: ACK
  Note right of K: 서버 상태가 CLOSE_WAIT로 변경

  Note over K,A: 애플리케이션 처리 단계
  K->>A: 로컬 애플리케이션에 통지<br/>상대가 전송 방향을 닫음 예: read가 0을 반환
  A->>A: 남은 데이터를 읽고 처리
  A->>A: 마지막 응답 전송
  A->>K: close 또는 shutdown 호출

  Note right of K: 로컬 FIN 전송<br/>LAST_ACK로 진입
  K-->>C: FIN
  Note left of C: 클라이언트가 ACK로 응답<br/>TIME_WAIT로 진입
  C->>K: ACK
  Note right of K: 서버가 최종 ACK를 받고<br/>CLOSED로 진입
```

핵심 이유는 **ACK 응답**과 **FIN 전송**이 일어나는 시점이 보통 다르기 때문입니다.

- 서버가 클라이언트의 FIN을 받으면 커널 프로토콜 스택은 "상대가 전송 방향을 닫겠다는 요청을 받았다"는 것을 확인하는 ACK로 응답해야 합니다. 이때 서버는 `CLOSE_WAIT`에 들어가 로컬 애플리케이션이 남은 데이터를 처리하기를 기다립니다.
- 서버 애플리케이션이 처리를 마치고 `close()` 또는 `shutdown()`을 호출한 뒤에야 커널이 로컬 FIN을 보냅니다.
- 따라서 "커널이 자동으로 ACK 응답"과 "애플리케이션이 FIN 전송을 결정"은 시간상 분리되어 있어 보통 합칠 수 없습니다. 서버도 마침 즉시 닫을 준비가 되어 있을 때만 FIN+ACK가 하나의 세그먼트로 합쳐지는 경우가 나타날 수 있습니다.

### CLOSE_WAIT는 왜 쌓이나요?

`CLOSE_WAIT`는 수동적으로 닫는 쪽이 FIN을 받고 ACK로 응답한 뒤 들어가는 상태입니다. 정상적인 경우에는 단지 과도기 상태입니다. 애플리케이션이 상대가 전송 방향을 닫았다는 신호를 읽고 남은 데이터를 처리한 뒤 `close()` 또는 `shutdown()`을 호출하면 연결은 `LAST_ACK`로 넘어갑니다.

머신에 `CLOSE_WAIT`가 대량으로 나타난다면 보통 커널 파라미터를 잘못 조정해서가 아니라 애플리케이션 계층이 연결을 제때 닫지 않았기 때문입니다. 흔한 원인으로는 예외 분기에서 `close()`를 빠뜨린 경우, 커넥션 풀의 반납 로직과 실제 종료 로직이 일치하지 않는 경우, 비즈니스 스레드가 슬로우 쿼리나 외부 호출에 막혀 코드가 socket을 닫는 지점까지 좀처럼 도달하지 못하는 경우 등이 있습니다.

조사할 때는 `ss -tan state close-wait`로 어떤 연결이 `CLOSE_WAIT`에 머물러 있는지 먼저 보고, 애플리케이션 로그, 스레드 스택, 커넥션 풀 모니터링을 결합해 구체적인 코드 경로를 찾아냅니다. `CLOSE_WAIT`의 핵심은 "로컬 애플리케이션이 아직 닫지 않았다"는 점이므로, TCP 파라미터만 조정해서는 보통 근본 원인을 해결할 수 없습니다.

### 어떤 경우에 3-way 종료가 나타나나요?

4-way Handshake가 3-way로 바뀌는 것은 본질적으로 종료 단계가 줄어서가 아니라, **두 번째 Handshake의 ACK와 세 번째 Handshake의 FIN이 하나의 세그먼트로 합쳐지기** 때문입니다.

비교적 전형적인 조건은 수동적으로 닫는 쪽이 FIN을 받았을 때 로컬에 보낼 데이터가 더 이상 없고, 애플리케이션도 곧바로 연결을 닫기로 결정하는 경우입니다.

여기에는 TCP 지연 확인 응답(Delayed ACK)도 함께 이해해야 합니다. 지연 확인 응답의 목적은 ACK가 윈도우 업데이트, 애플리케이션 응답 또는 다른 송신 세그먼트와 합쳐질 기회를 주어 순수 ACK 세그먼트의 수를 줄이는 것입니다. RFC 1122는 ACK를 과도하게 지연해서는 안 된다고 요구하지만, 얼마나 기다릴지는 구현에 맡깁니다. Linux 등의 구현에서 "상대 FIN을 확인하는" ACK가 아직 합쳐지기를 기다리는 중인데 로컬 애플리케이션이 곧바로 `close()` 또는 `shutdown()`을 호출하면, 커널은 FIN+ACK 하나를 보낼 수 있습니다. 상대의 FIN을 확인하는 동시에 "나도 더 이상 데이터를 보내지 않겠다"는 뜻을 전달하는 것입니다.

패킷 캡처에서 보이는 흐름은 다음과 같이 바뀝니다.

1. 능동적으로 닫는 쪽이 FIN을 보냅니다.
2. 수동적으로 닫는 쪽이 FIN+ACK를 보냅니다.
3. 능동적으로 닫는 쪽이 ACK로 응답하고 `TIME_WAIT`에 들어갑니다.

여기서 혼동하기 쉬운 세부 사항이 두 가지 있습니다.

- 3-way 종료는 TCP의 전이중 종료 의미론에 어긋나지 않습니다. 두 방향을 모두 닫아야 한다는 점은 그대로이며, 수동적으로 닫는 쪽의 "확인"과 "전송 방향 닫기"가 마침 하나의 TCP 세그먼트에 들어갔을 뿐입니다.
- 합칠 수 있는지는 구체적인 TCP 구현, 지연 확인 응답 정책, 애플리케이션이 닫는 시점에도 달려 있습니다. ACK가 이미 커널에서 단독으로 나갔다면 이후 FIN을 보낼 때 "되돌려서" 합칠 수는 없습니다. `TCP_QUICKACK` 같은 빠른 확인 응답 정책을 켜서 ACK가 가능한 한 빨리 독립적으로 나가게 하면 완전한 4-way 종료도 더 쉽게 볼 수 있습니다.

### 두 번째 Handshake에서 서버의 ACK가 클라이언트에 전달되지 않으면 어떻게 되나요?

클라이언트는 첫 번째 FIN을 보낸 뒤 `FIN_WAIT_1`에 들어가고 재전송 타이머를 시작합니다. 제한 시간 안에 상대로부터 FIN에 대한 확인 ACK를 받지 못하면 클라이언트는 FIN을 재전송합니다.

서버는 중복 FIN을 받으면 보통 ACK를 다시 보냅니다. 네트워크 문제로 ACK가 계속 전달되지 않으면 클라이언트는 일정한 재시도 횟수나 타임아웃 임계값에 도달한 뒤 오류를 내거나 포기할 수 있습니다. 구체적인 동작은 구현과 파라미터에 따라 달라집니다. Linux에서는 socket이 이미 애플리케이션에 의해 닫혀 orphaned socket이 된 경우 이후 재시도는 `tcp_orphan_retries`의 영향을 더 직접적으로 받고, 일반적으로 살아 있는 연결의 RTO 재전송 타임아웃은 `tcp_retries2`와 관련됩니다.

### 왜 네 번째 Handshake 후에 2MSL을 기다려야 하나요?

네 번째 Handshake에서 능동적으로 닫는 쪽이 수동적으로 닫는 쪽에 보낸 마지막 ACK가 유실될 수 있습니다. 수동적으로 닫는 쪽이 ACK를 받지 못하면 FIN을 재전송합니다. 능동적으로 닫는 쪽이 아직 `TIME_WAIT`에 있으면 다시 ACK로 응답할 수 있습니다.

능동적으로 닫는 쪽이 마지막 ACK를 보낸 직후 곧바로 `CLOSED`에 들어가 버리면, 상대가 재전송한 FIN이 도착했을 때 로컬에는 해당 연결 상태가 이미 없어 RST로 응답할 수밖에 없고, 상대는 비정상 종료나 연결 리셋을 보게 됩니다.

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

RFC의 MSL은 프로토콜 계층의 개념이며 실제 시스템 구현은 다를 수 있다는 점에 유의해야 합니다. 일반적인 Linux 구현에서 `TIME_WAIT` 유지 시간은 보통 60초이며, 이는 커널의 `TCP_TIMEWAIT_LEN` 상수에 해당합니다. 실시간 네트워크 환경에 따라 동적으로 계산되는 "MSL의 2배"가 아닙니다. 또 하나 흔한 오해가 있습니다. `tcp_fin_timeout`이 제어하는 것은 orphaned connection의 `FIN_WAIT_2` 타임아웃이지 `TIME_WAIT`가 아닙니다. `TIME_WAIT`로 인한 포트 부담을 줄이고 싶다면 `tcp_fin_timeout`으로 `TIME_WAIT`를 줄이려 하기보다 연결 재사용, 포트 범위, 능동적으로 닫는 쪽, `tcp_tw_reuse` 조건을 먼저 살펴보는 것이 좋습니다.

## TIME_WAIT 관련 자주 묻는 질문: 왜 기다려야 하고, 문제가 될 수 있고, 재사용할 수 있나요?

이 내용은 별도의 글로 정리되어 있습니다. [TCP TIME_WAIT 상세 설명: 왜 기다려야 하고, 문제가 될 수 있고, 재사용할 수 있나요?](cs-basics--network--tcp-time-wait.md)를 참고하세요.

## 정리

TCP 3-way Handshake의 핵심은 "패킷을 딱 세 번 보낸다"는 것이 아니라, `SYN`, `ACK`, 초기 시퀀스 번호 동기화를 통해 클라이언트와 서버가 모두 연결이 양방향 통신 능력을 갖췄음을 확인하는 데 있습니다. Handshake가 한 번 모자라면 서버는 자신이 보낸 `SYN+ACK`를 클라이언트가 받았는지 확인하지 못할 수 있고, 네트워크에 남아 있던 오래된 연결 요청의 방해도 더 쉽게 받습니다.

서버는 Handshake 과정에서 반연결 큐와 완전 연결 큐를 다룹니다. 앞의 큐는 아직 Handshake가 끝나지 않은 연결을, 뒤의 큐는 이미 수립되어 애플리케이션의 `accept()`를 기다리는 연결을 저장합니다. 연결 수립 지연, 간헐적 타임아웃, SYN Flood, accept 지연 같은 문제를 조사할 때 이 두 큐는 매우 중요한 관찰 지점입니다.

TCP 4-way Handshake의 핵심은 전이중 연결의 두 전송 방향을 각각 닫아야 한다는 점입니다. 능동적으로 닫는 쪽이 FIN을 보내는 것은 "나는 더 이상 데이터를 보내지 않겠다"는 뜻일 뿐, 상대도 곧바로 보낼 데이터가 없다는 뜻은 아닙니다. 그래서 ACK와 FIN은 보통 따로 전송됩니다. 수동적으로 닫는 쪽에 보낼 데이터가 없고, 애플리케이션이 곧바로 연결을 닫으며, ACK가 지연 확인 응답 같은 메커니즘으로 합쳐지기를 기다릴 수 있을 때에만 ACK와 FIN이 하나의 FIN+ACK로 합쳐질 수 있으며, 패킷 캡처에서는 3-way 종료처럼 보입니다. 한편 `CLOSE_WAIT`는 보통 수동적으로 닫는 쪽의 애플리케이션이 아직 연결을 실제로 닫지 않았음을 알려 줍니다.

마지막으로 `TIME_WAIT`는 불필요한 대기가 아닙니다. 마지막 ACK가 유실된 뒤 FIN이 재전송될 때 처리할 기회를 주는 동시에, 이전 연결에서 지연된 세그먼트가 이후의 새 연결에 영향을 주는 것을 가능한 한 피하게 해 줍니다. "몇 번의 Handshake인가"만 외우는 것보다 이런 상태와 세그먼트가 언제 발생하는지를 이해하는 편이 훨씬 유용합니다.

## 참고

- 컴퓨터 네트워크(제7판) (중국어 도서)
- 그림으로 배우는 HTTP (중국어 도서)
- TCP and UDP Tutorial：<https://www.9tut.com/tcp-and-udp-tutorial>
- 한 번의 운영 장애 이야기에서 출발해 TCP 반연결 큐와 완전 연결 큐를 자세히 설명 (중국어 글)：<https://mp.weixin.qq.com/s/YpSlU1yaowTs-pF6R43hMw>
- RFC 9293: Transmission Control Protocol（TCP）：<https://www.rfc-editor.org/rfc/rfc9293>
- RFC 1122: Requirements for Internet Hosts - Communication Layers：<https://www.rfc-editor.org/rfc/rfc1122>
- RFC 1337: TIME-WAIT Assassination Hazards in TCP：<https://www.rfc-editor.org/rfc/rfc1337>
- tcp(7) - Linux manual page：<https://www.man7.org/linux/man-pages/man7/tcp.7.html>
- Linux 커널 ip-sysctl 문서：<https://www.kernel.org/doc/Documentation/networking/ip-sysctl.txt>
- Linux 커널 `include/net/tcp.h`：<https://codebrowser.dev/linux/linux/include/net/tcp.h.html>
- SoByte - 왜 TCP에는 TIME_WAIT 상태가 필요한가 (중국어 글)：<https://www.sobyte.net/post/2022-10/tcp-time-wait/>
