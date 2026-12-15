---
title: DNS 도메인 네임 시스템 상세 설명(애플리케이션 계층)
description: DNS의 계층 구조와 해석 과정을 상세히 설명합니다. 재귀/반복 질의, 캐시, 권위 서버를 다루고 애플리케이션 계층 포트와 성능 최적화 포인트를 정리합니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
head:
  - - meta
    - name: keywords
      content: DNS,도메인 해석,재귀 질의,반복 질의,캐시,권위 DNS,포트 53,UDP
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/dns.md

브라우저 주소창에 도메인을 입력하고 실제로 HTTP 요청을 보내기 전에, 보통 먼저 DNS 해석을 거칩니다.

DNS가 해결하는 문제는 **도메인과 IP 주소의 매핑**입니다. 겉보기에는 "도메인을 IP로 번역"할 뿐이지만, 그 뒤에는 로컬 캐시, 재귀 질의, 반복 질의, 권위 서버, 루트 서버, UDP/TCP 전환 같은 일련의 메커니즘이 얽혀 있습니다.

이 글은 주로 다음 질문에 답합니다.

1. DNS는 왜 계층적으로 설계해야 할까요?
2. 한 번의 완전한 도메인 해석은 보통 어떤 단계를 거치나요?
3. 재귀 질의와 반복 질의는 무엇이 다른가요?
4. DNS는 왜 보통 UDP를 쓰고, 어떤 경우에 TCP로 바꾸나요?

![DNS가 도메인을 IP 주소로 해석하는 시스템 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/dns-overview.png)

실제로는 브라우저가 DNS를 쓰지 않고도 도메인과 IP 주소의 매핑을 알아낼 수 있는 경우가 있습니다. 브라우저는 로컬에 `hosts` 목록을 유지하며, 일반적으로 접속하려는 도메인이 `hosts` 목록에 있는지 먼저 확인합니다. 있으면 해당 IP 주소 레코드를 바로 가져다 쓰면 됩니다. 로컬 `hosts` 목록에 도메인-IP 대응 레코드가 없다면 그때 DNS가 등장합니다.

현재 DNS는 분산된 계층형 데이터베이스 구조로 설계되어 있으며, **DNS는 애플리케이션 계층 프로토콜이고 보통 UDP 프로토콜을 사용하며 포트는 53입니다**. 응답 데이터가 UDP 메시지 길이 제한(512바이트, EDNS0로 더 크게 확장 가능)을 넘거나 영역 전송(Zone Transfer)을 할 때는 데이터 무결성을 보장하기 위해 TCP 프로토콜로 전환합니다.

![TCP/IP 각 계층 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/network-protocol-overview.png)

## DNS 서버

DNS는 두 가지 관점에서 설명할 수 있습니다. 권위 계층에는 루트, 최상위 도메인, 개별 영역의 권위 서버가 있고, 질의 측에는 스텁 리졸버(stub resolver), 재귀 리졸버(recursive resolver), 포워더(forwarder) 같은 역할이 있습니다. 같은 소프트웨어나 같은 서버가 여러 역할을 맡을 수도 있으므로, 이 분류는 서로 배타적이거나 빠짐없는 "서버 유형"이 아닙니다.

- 루트 DNS 서버. 루트 서버는 질의자에게 최상위 도메인 서버의 위임(referral) 정보를 제공합니다.
- 최상위 도메인 DNS 서버(TLD 서버). 최상위 도메인은 도메인의 접미사로, `com`, `org`, `net`, `edu` 등이 있습니다. 국가와 지역도 `uk`, `fr`, `ca`처럼 자체 최상위 도메인을 가집니다. TLD 서버는 보통 대상 도메인의 권위 서버에 대한 위임 정보를 반환합니다.
- 권위 DNS 서버. 권위 서버는 하나 이상의 DNS 영역(zone) 데이터를 보관하며, 해당 영역 내 질의에 대해 권위 있는 응답을 줍니다.
- 재귀 리졸버. 로컬 네트워크, ISP 또는 공개 DNS 서비스가 보통 재귀 리졸버를 제공합니다. 클라이언트의 질의를 받아 먼저 캐시를 확인하고, 필요하면 루트, TLD, 권위 서버에 차례로 질의합니다. 재귀 리졸버는 질의 측 역할이며 권위 DNS 계층의 한 층이 아닙니다.

**세상에 정말 루트 서버가 13대뿐일까요?** 이는 오래전부터 퍼져 있는 기술적 오해입니다. 인터넷에서 검색해 보면 지금도 "전 세계에 루트 서버는 13대뿐이고 전부 미국이 통제한다"고 주장하는 오래된 글을 많이 볼 수 있습니다.

**사실은 그렇지 않습니다.**

루트 서버 시스템에는 논리적으로 `a.root-servers.net`부터 `m.root-servers.net`까지 이름이 붙은 13개의 루트 서버 식별자가 있으며, 12개의 독립 운영 기관이 운영합니다. 이 숫자는 초기 DNS가 UDP로 전송하던 시절의 메시지 크기 제약과 관련이 있지만, 전 세계에 물리 서버가 13대뿐이라는 뜻으로 이해해서는 안 됩니다.

각 루트 서버 식별자 뒤에는 **IP 애니캐스트(Anycast)** 로 배포된 여러 물리 인스턴스가 있을 수 있습니다. BGP가 현재 네트워크 라우팅에 따라 질의를 경로상 적절한 인스턴스로 유도하며, 반드시 지리적으로 가장 가까운 인스턴스는 아닙니다. 인스턴스의 수와 위치는 계속 변하므로 **[Root-Servers.org](https://root-servers.org/)** 의 실시간 데이터를 기준으로 삼아야 합니다.

![Root-Servers.org가 보여 주는 전 세계 루트 서버 인스턴스 분포](https://oss.javaguide.cn/github/javaguide/cs-basics/network/root-servers-org.png)

## DNS 동작 과정

아래 그림을 예로 DNS의 질의 해석 과정을 설명합니다. DNS의 질의 해석 과정에는 두 가지 모드가 있습니다.

- **반복**
- **재귀**

아래 그림은 실제로 흔히 쓰이는 방식으로, 요청 호스트에서 로컬 DNS 서버까지의 질의는 재귀이고 나머지 질의는 반복입니다.

![재귀 질의와 반복 질의를 결합한 DNS 해석 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/network/DNS-process.png)

이제 호스트 `cis.poly.edu`가 `gaia.cs.umass.edu`의 IP 주소를 알고 싶다고 합시다. 호스트 `cis.poly.edu`의 로컬 DNS 서버는 `dns.poly.edu`이고, `gaia.cs.umass.edu`의 권위 DNS 서버는 `dns.cs.umass.edu`라고 가정합니다.

1. 먼저 호스트 `cis.poly.edu`가 로컬 DNS 서버 `dns.poly.edu`에 DNS 요청을 보냅니다. 이 질의 메시지에는 변환할 도메인 `gaia.cs.umass.edu`가 담겨 있습니다.
2. 로컬 DNS 서버 `dns.poly.edu`는 자신의 캐시를 확인하지만 레코드가 없고, `gaia.cs.umass.edu`의 IP 주소가 어디에 있는지도 알지 못하므로 어쩔 수 없이 루트 서버에 요청을 보냅니다.
3. 루트 서버는 요청 메시지에 `edu` 최상위 도메인이 들어 있음을 확인하고, 로컬 DNS에 `edu`의 TLD DNS에 요청을 보내라고 알려 줍니다. 대상 도메인의 IP 주소가 그곳에 있을 가능성이 높기 때문입니다.
4. 로컬 DNS는 `edu`의 TLD DNS 서버 주소를 얻어 그곳에 `gaia.cs.umass.edu`의 IP 주소를 질의합니다.
5. `edu`의 TLD DNS 서버도 요청한 도메인의 IP 주소는 모르지만, 해당 도메인에 `umass.edu` 접두사가 있음을 확인하고, `umass.edu`의 권위 서버에 대상 도메인의 IP 주소가 기록되어 있을 수 있다고 로컬 DNS에 알려 줍니다.
6. 이번에는 로컬 DNS가 권위 DNS 서버 `dns.cs.umass.edu`에 요청을 보냅니다.
7. 마침내 `gaia.cs.umass.edu`가 권위 DNS 서버에 등록되어 있어 IP 주소 레코드가 그곳에 있으므로, 권위 DNS가 IP 주소를 로컬 DNS에 성공적으로 반환합니다.
8. 마지막으로 로컬 DNS가 대상 도메인의 IP 주소를 얻어 요청한 호스트에 돌려줍니다.

반복식 질의 외에 아래 그림과 같은 재귀식 질의도 있습니다. 구체적인 과정은 위와 비슷하고 순서만 다릅니다.

![재귀 질의로 도메인을 해석하는 DNS 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/network/DNS-process2.png)

재귀 리졸버는 이전에 질의해서 얻은 위임 정보와 리소스 레코드를 캐시하므로, 많은 질의가 매번 루트 서버에서 시작할 필요가 없습니다. 관련 캐시가 TTL 유효 기간 안에 있기만 하면, 리졸버는 이미 알고 있는 TLD 서버나 권위 서버에 바로 접속할 수 있어 질의 경로가 짧아지고 상위 서버의 부담도 줄어듭니다.

## DNS 메시지 형식

DNS의 메시지 형식은 아래 그림과 같습니다.

![DNS 질의 메시지와 응답 메시지의 필드 형식](https://oss.javaguide.cn/github/javaguide/cs-basics/network/DNS-packet.png)

DNS 메시지는 질의 메시지와 응답 메시지로 나뉘며, 두 형식의 메시지 구조는 같습니다.

- 식별자(Identifier). 16비트이며 해당 질의를 식별하는 데 쓰입니다. 이 식별자는 질의에 대한 응답 메시지에 복사되어, 클라이언트가 보낸 요청과 받은 응답을 짝지을 수 있게 해 줍니다.
- 플래그(Flags). 1비트 "질의/응답" 구분 비트로, `0`은 질의 메시지, `1`은 응답 메시지를 뜻합니다. 1비트 "권위(authoritative)" 플래그는 DNS 서버가 요청된 이름의 권위 DNS 서버이면서 응답 메시지일 때 사용합니다. 1비트 "재귀 요청(recursion desired)" 플래그는 재귀 질의 수행을 명시적으로 요구합니다. 1비트 "재귀 가능(recursion available)" 플래그는 응답 메시지에서 DNS 서버가 재귀 질의를 지원함을 나타냅니다.
- 질문 수, 응답 RR 수, 권위 RR 수, 추가 RR 수. 뒤따르는 4종류의 데이터 영역에 각각 몇 개의 항목이 있는지 나타냅니다.
- 질문 영역(Question section). 질의 대상 호스트 이름과 질의 유형이 들어 있습니다.
- 응답 영역(Answer section). 처음 요청한 이름에 대한 리소스 레코드가 들어 있습니다. **응답 메시지의 응답 영역에는 여러 RR이 들어갈 수 있으므로 하나의 호스트 이름이 여러 IP 주소를 가질 수 있습니다.**
- 권위 영역(Authority section). 다른 권위 서버의 레코드가 들어 있습니다.
- 추가 영역(Additional section). 그 밖에 도움이 되는 레코드가 들어 있습니다.

## DNS 레코드

DNS 서버는 질의에 응답할 때 자신의 데이터베이스를 조회해야 하며, 데이터베이스의 항목을 **리소스 레코드(Resource Record, RR)** 라고 합니다. RR은 호스트 이름에서 IP 주소로의 매핑을 제공합니다. RR은 `Name`, `Value`, `Type`, `TTL` 네 개의 필드로 이루어진 4-튜플입니다.

![DNS 리소스 레코드의 4-튜플 필드](https://oss.javaguide.cn/github/javaguide/cs-basics/network/20210506174303797.png)

`TTL`은 해당 레코드의 생존 시간으로, 리소스 레코드를 캐시에서 삭제해야 하는 시점을 결정합니다.

`Name`과 `Value` 필드의 값은 `Type`에 따라 달라집니다.

![DNS 리소스 레코드 유형별 Name과 Value의 의미](https://oss.javaguide.cn/github/javaguide/cs-basics/network/20210506170307897.png)

- `Type=A`이면 `Name`은 호스트 이름 정보이고 `Value`는 그 호스트 이름에 해당하는 IP 주소입니다. 이런 RR은 호스트 이름에서 IP 주소로의 매핑 하나를 기록합니다.
- `Type=AAAA`(`A` 레코드와 매우 비슷)이면, 유일한 차이는 A 레코드가 IPv4를 쓰고 `AAAA` 레코드가 IPv6를 쓴다는 점입니다.
- `Type=CNAME`(Canonical Name Record, 정식 이름 레코드)이면 `Value`는 별칭이 `Name`인 호스트의 정식 호스트 이름(canonical hostname)입니다. 정식 호스트 이름은 `Value` 값입니다. `CNAME` 레코드는 한 호스트 이름을 다른 호스트 이름에 매핑하며, 기존 `A` 레코드에 별칭을 만들 때 사용합니다. 아래에 예시가 있습니다.
- `Type=NS`이면 `Name`은 도메인이고 `Value`는 그 도메인 안의 호스트 IP 주소를 구하는 방법을 아는 권위 DNS 서버의 호스트 이름입니다. 보통 이런 RR은 TLD 서버가 발행합니다.
- `Type=MX`이면 `Value`는 별칭이 `Name`인 메일 서버의 정식 호스트 이름입니다. `MX` 레코드가 있으므로 메일 서버가 다른 서버와 같은 별칭을 쓸 수 있습니다. 메일 서버의 정식 호스트 이름을 얻으려면 `MX` 레코드를 요청하고, 다른 서버의 정식 호스트 이름을 얻으려면 `CNAME` 레코드를 요청해야 합니다.

`CNAME` 레코드는 항상 IP 주소가 아니라 다른 도메인 이름을 가리킵니다. 다음과 같은 DNS zone이 있다고 가정해 보겠습니다.

```plain
NAME                    TYPE   VALUE
--------------------------------------------------
bar.example.com.        CNAME  foo.example.com.
foo.example.com.        A      192.0.2.23
```

사용자가 `bar.example.com`을 질의하면 DNS Server가 실제로 반환하는 것은 `foo.example.com`의 IP 주소입니다.

## 참고

- DNS 서버 유형(중국어 글): <https://www.cloudflare.com/zh-cn/learning/dns/dns-server-types/>
- DNS Message Resource Record Field Formats: <http://www.tcpipguide.com/free/t_DNSMessageResourceRecordFieldFormats-2.htm>
- Understanding Different Types of Record in DNS Server: <https://www.mustbegeek.com/understanding-different-types-of-record-in-dns-server/>
