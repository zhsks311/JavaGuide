---
title: Ping이 되면 TCP도 반드시 연결될까?
description: Ping/ICMP와 TCP 연결성의 차이를 설명하고, Ping이 된다고 해서 포트에 도달할 수 있는 것은 아니며 HTTPS도 SNI가 식별되어 차단될 수 있는 이유를 설명합니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
head:
  - - meta
    - name: keywords
      content: Ping,ICMP,TCP,3-way 핸드셰이크,포트 연결성,방화벽,TLS,SNI,HTTPS
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/can-ping-but-tcp-may-not-connect.md

Ping이 되면 TCP도 반드시 연결될까요? 샤오 G가 결론부터 말씀드리면 **아닙니다**.

이쯤에서 이런 의문이 들 수 있습니다. 분명 Ping은 되는데 TCP는 왜 안 될까? 더 정확히 말하면, Ping이 된다는 것은 현재 정책에서 ICMP Echo 경로가 왕복할 수 있다는 것만 보여 줄 뿐, 대상 TCP 포트에 반드시 도달할 수 있다는 뜻은 아닙니다.

솔직히 저도 네트워크를 꼼꼼히 공부했고 칼럼 자료도 꽤 많이 봤지만, 면접에서 이 질문을 처음 받았을 때는 정말 멍해졌습니다.

답은 사실 간단합니다. **Ping은 ICMP를 쓰고, TCP 연결은 TCP를 씁니다. 둘은 같은 네트워크 경로를 지날 수 있지만, 중간 장비는 프로토콜 종류, 포트, 연결 상태, 보안 정책에 따라 각각 따로 처리합니다.**

ICMP는 네트워크 계층에서, TCP는 전송 계층에서 동작하므로 프로토콜 스택에서 애초에 같은 계층이 아닙니다.

![ICMP와 TCP는 TCP/IP 프로토콜 스택의 서로 다른 계층에 위치한다](https://oss.javaguide.cn/github/javaguide/cs-basics/network/tcp-ip-4-model.png)

## Ping이 된다는 것은 ICMP 응답이 있다는 것뿐

![ICMP와 TCP 경로 차이](https://oss.javaguide.cn/github/javaguide/cs-basics/network/can-ping-but-tcp-may-not-connect-icmp-and-tcp-path-differences.png)

Ping은 ICMP(Internet Control Message Protocol, 인터넷 제어 메시지 프로토콜)를 기반으로 하며, ICMP 메시지를 보내고 받는 방식으로 탐지를 수행합니다.

ICMP 메시지는 두 종류로 나뉩니다. **질의 메시지**(Ping이 쓰는 Echo Request / Echo Reply, 타입은 각각 8과 0)와 **오류 메시지**(Destination Unreachable처럼 네트워크 오류 상황을 보고)입니다.

일반적인 시스템의 `ping`은 기본적으로 Echo 탐지를 사용합니다. IPv4에서는 ICMP Echo Request / Echo Reply이고, IPv6에서는 ICMPv6 Echo Request / Echo Reply입니다. 포트를 보지 않으며, 대상 머신에서 실제로 서비스가 실행 중인지도 상관하지 않습니다. `tcping`, `hping`이나 클라우드 업체의 탐지 도구라면 구체적인 탐지 유형을 따져 봐야 합니다.

어떤 머신에 Ping이 된다는 것은 대략 ICMP 탐지에 응답이 돌아왔고, 이 ICMP 요청과 응답의 경로가 통한다는 정도만 말해 줍니다. 대상 IP 앞에 NAT, 로드 밸런서, 방화벽, Anycast 스케줄링이 있다면 ICMP 응답은 중간 장비나 어떤 엣지 노드에서 올 수 있으므로, 백엔드 서비스 포트에 도달할 수 있다는 증거가 되지 못합니다.

딱 그 정도까지만 말해 줍니다.

TCP는 확인할 것이 더 많습니다. 예를 들어 `example.com:443`에 접속하려면 클라이언트가 먼저 `SYN`을 보내고, 서버가 `SYN-ACK`로 응답하고, 클라이언트가 다시 `ACK`를 보내야 합니다. 이 세 단계가 끝나야 TCP 연결이 수립된 것이고, 그 뒤의 TLS, HTTP, 비즈니스 인증은 여전히 실패할 수 있습니다.

중간의 어느 단계에서든 방화벽이 패킷을 버리거나, 보안 그룹이 막거나, 서버에서 해당 포트를 아무도 리슨하지 않으면 TCP는 연결되지 않습니다.

그러니 `ping`은 첫 번째 판단에는 쓸 수 있지만, 이것으로 TCP에 문제가 없다는 것을 바로 증명해서는 안 됩니다.

## ICMP가 허용된다고 TCP도 허용되는 것은 아니다

많은 네트워크 장비는 운영에 편리하기 때문에 ICMP를 허용합니다. 머신이 온라인인지, 지연이 큰지, 눈에 띄는 패킷 손실이 있는지 `ping` 한 번으로 대충 알 수 있습니다.

하지만 TCP 규칙은 보통 더 엄격합니다. 서버는 `22`, `80`, `443`만 열고 데이터베이스 포트, 비즈니스 포트, 디버그 포트는 모두 허용하지 않을 수 있습니다.

그러면 이런 상황이 나타납니다.

```bash
ping 10.0.0.10
# 통과

nc -vz 10.0.0.10 8080
# 타임아웃 또는 refused
```

이는 모순이 아닙니다. ICMP와 TCP 포트 접근은 서로 다른 허용 규칙에 걸립니다.

여기서 두 가지 실패를 구분해야 합니다.

1. `Connection timed out`은 보통 `SYN`이 유효한 응답을 받지 못했다는 뜻으로, 방화벽이 조용히 폐기했거나 라우팅 또는 복귀 경로 문제일 수 있습니다.
2. `Connection refused`는 보통 대상이 `RST`를 반환했다는 뜻으로, 흔한 원인은 포트를 리슨하지 않거나 정책이 적극적으로 거부한 경우입니다.

| 현상                   | 대략적인 설명                                                       |
| ---------------------- | ------------------------------------------------------------------- |
| `Connection refused`   | 보통 `RST`를 받음. 포트를 리슨하지 않거나 적극적으로 거부됨         |
| `Connection timed out` | `SYN`이 유효한 응답을 받지 못함. 폐기, 라우팅 이상 또는 복귀 경로 문제 가능 |
| `No route to host`     | 로컬 라우팅, 인접 네트워크 또는 ICMP unreachable 관련 문제          |
| TLS 핸드셰이크 실패    | TCP는 이미 연결되었을 수 있음. SNI, 인증서, 프로토콜 버전 또는 프록시 정책을 이어서 확인 |
| HTTP `4xx` / `5xx`     | TCP/TLS는 이미 애플리케이션 계층까지 도달함. 문제는 애플리케이션이나 게이트웨이 계층일 가능성이 큼 |

더 직접적인 경우도 있습니다. 머신은 살아 있지만 서비스는 죽어 있는 경우입니다. 호스트는 ICMP에 응답하지만 Nginx가 시작되지 않았거나, MySQL이 연결하려는 주소에서 리슨하지 않는 경우입니다. 이때는 Ping이 당연히 되고 TCP는 당연히 실패합니다.

## 중간에 게이트웨이가 있으면 Ping만 봐서는 더더욱 안 된다

공인 IP 뒤에는 실제 서버 한 대가 있는 것이 아니라 방화벽, NAT 게이트웨이, 로드 밸런서, 보안 장비가 있는 경우가 많습니다.

받은 ICMP 응답은 VIP가 있는 장비나 엣지 노드에서 올 수도 있고, 어떤 백엔드로 포워딩된 것일 수도 있습니다. 구체적인 것은 NAT, 로드 밸런서, 방화벽 구현에 따라 다릅니다. ICMP 응답을 그대로 백엔드 애플리케이션이 사용 가능하다는 것과 동일시해서는 안 됩니다.

하지만 TCP 요청은 그렇게 단순하지 않습니다. `공인 IP:443`에 접속하면 트래픽이 다시 백엔드 머신으로 포워딩될 수 있습니다. 포트 매핑이 설정되지 않았거나, 백엔드 서비스가 죽었거나, 헬스 체크가 실패했거나, 보안 그룹이 허용하지 않았다면 모두 TCP가 막히는 원인이 됩니다.

밖에서 보면 한마디로 이렇습니다. IP에는 Ping이 되는데 포트는 연결되지 않는다는 것입니다.

그래서 실제로 원인을 조사할 때는 `ping` 하나만 치지 마세요. 대상이 도메인이라면 먼저 DNS 해석 결과를 확인하고, 특히 A / AAAA 레코드, CDN 스케줄링, IPv4 / IPv6 차이를 살펴봅니다.

```bash
dig example.com A +short
dig example.com AAAA +short
```

애플리케이션 접근과 `ping`이 선택하는 주소 체계가 반드시 같지는 않으며, `curl`은 Happy Eyeballs에 따라 IPv6 / IPv4 중 더 나은 쪽을 고르기도 합니다. 필요하면 `curl -4`, `curl -6` 또는 `curl --resolve`로 변수를 고정할 수 있습니다.

그다음 포트를 테스트합니다.

```bash
nc -vz example.com 443
```

포트가 통한다면 애플리케이션 계층을 봅니다.

```bash
curl -v https://example.com
```

HTTPS 시나리오에서는 TLS 핸드셰이크를 직접 볼 수도 있습니다.

```bash
openssl s_client -connect example.com:443 -servername example.com -brief
```

여러 도메인이 같은 IP를 공유한다면 `-servername`을 붙이는 것을 권장합니다. 그렇지 않으면 기본 인증서를 받아서 오판할 수 있습니다.

그래도 잘 보이지 않으면 패킷을 캡처해 어느 계층인지 확인합니다.

```bash
tcpdump -nn host <ip> and port <port>
tcpdump -nn icmp
```

`SYN` 재전송만 보인다면 보통 TCP 계층이 아직 통하지 않는다는 뜻입니다. TCP는 수립되었는데 TLS에서 멈춘다면 `ClientHello`, SNI, 인증서, 프록시, 보안 정책을 이어서 확인합니다.

## HTTPS도 SNI에서 막힐 수 있다

오판하기 쉬운 부분이 하나 더 있습니다. 같은 `443`이고 같은 HTTPS라고 해서 반드시 통과하는 것은 아닙니다.

HTTPS의 본문 내용은 암호화되지만, TLS 핸드셰이크 시작 부분의 `ClientHello`에는 보통 SNI(Server Name Indication, TLS 확장)가 담겨 있습니다. SNI는 서버에 "어떤 도메인에 접속하려는지"를 알려 주는 역할을 하며, 그래야 같은 IP에 여러 HTTPS 사이트를 둘 수 있습니다.

문제는 전통적인 SNI가 보통 평문이라는 점입니다.

![TLS 1.2 ECDHE 핸드셰이크 흐름](https://oss.javaguide.cn/github/javaguide/cs-basics/network/https-rsa-ecdhe-tls-1-2-ecdhe-rsa-handshake-process.png)

위 그림에서 보듯 TLS 핸드셰이크는 여러 단계로 나뉩니다. ClientHello(SNI, 지원하는 암호 스위트 포함) → ServerHello(암호 스위트 선택) → 인증서 → 키 교환 → 양측이 공유 비밀 계산 → 핸드셰이크 완료입니다. 중간 장비는 HTTPS 내용을 복호화할 필요 없이 `ClientHello`만 한 번 봐도 어떤 도메인에 접속하려는지 알 수 있고, 도메인 정책에 따라 이 연결을 처리할 수 있습니다.

TLS 생태계에는 이후 `ClientHello`의 더 많은 정보(실제 SNI 포함)를 암호화하는 ECH(Encrypted ClientHello)가 도입되었습니다. 다만 ECH가 실제로 적용되는지는 클라이언트, 서버, DNS `HTTPS` / SVCB 레코드, 네트워크 환경에 따라 다르므로, 모든 HTTPS에서 SNI가 이미 숨겨졌다고 기본으로 가정해서는 안 됩니다.

정책에 걸리면 중간 장비는 조용히 폐기하거나, `RST`를 주입하거나, TLS를 종료하거나, 차단 페이지를 반환하거나, 연결을 TLS 핸드셰이크 단계에서 멈추게 할 수 있습니다. 구체적인 양상은 방화벽, 프록시, 보안 장비의 구현에 따라 다릅니다.

이런 문제는 패킷을 캡처해 보면 꽤 헷갈립니다. TCP 3-way 핸드셰이크는 이미 성공해서 연결이 수립된 것처럼 보이지만, `ClientHello`를 보낸 뒤 응답이 없거나 금방 리셋됩니다.

따라서 "TCP가 통한다"와 "HTTPS에 정상적으로 접근할 수 있다"도 같은 말이 아닙니다. 전자는 3-way 핸드셰이크를 보는 것이고, 후자는 TLS 핸드셰이크, SNI, 인증서, 프록시, 보안 정책까지 봐야 합니다.

## 정리

`ping`이 테스트하는 것은 ICMP입니다. TCP는 대상 포트의 리슨 여부, 3-way 핸드셰이크 완료 여부, 중간 장비의 허용 여부를 봐야 합니다. HTTPS는 TLS 핸드셰이크, 특히 SNI 단계에서 막힐 수도 있습니다.

반대도 마찬가지입니다. Ping이 안 된다고 TCP가 반드시 안 되는 것은 아닙니다. 일부 서버나 클라우드 보안 그룹은 ICMP를 아예 막아 두지만 비즈니스 포트는 정상일 수 있습니다. 그러니 원인을 조사할 때는 명령어 하나로 결론을 내리지 말고 계층별로 검증해야 합니다.

샤오 G는 보통 이 순서로 확인합니다. 도메인이라면 먼저 DNS를 보고, `ping`으로 ICMP를 확인하고, `nc`로 포트를 테스트하고, 마지막으로 `curl`이나 `openssl s_client`로 HTTPS/TLS를 봅니다. `ping` 하나가 문제의 성격을 너무 일찍 규정하게 두지 마세요.

![HTTPS 연결 원인 조사 계층](https://oss.javaguide.cn/github/javaguide/cs-basics/network/can-ping-but-tcp-may-not-connect-https-connection-troubleshooting-layers.png)
