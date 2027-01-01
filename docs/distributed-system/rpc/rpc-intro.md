---
title: "RPC 원격 프로시저 호출 상세 설명: 원리, 호출 흐름, 직렬화 프로토콜과 프레임워크 선택"
category: 분산
description: RPC 원격 프로시저 호출의 기초를 상세히 설명하며, RPC의 핵심 원리, 호출 흐름, 동적 프록시, 직렬화 프로토콜, 네트워크 전송, 서비스 디스커버리와 Dubbo, gRPC, Thrift 등 대표적인 프레임워크의 선택 기준을 다룹니다.
tag:
  - RPC
head:
  - - meta
    - name: keywords
      content: RPC,RPC 원리,원격 프로시저 호출,동적 프록시,직렬화,서비스 디스커버리,Dubbo,gRPC,Thrift,마이크로서비스 통신,RPC 면접 질문
---

이 글에서는 RPC와 관련된 기본 개념을 간단히 소개합니다.

분산 시스템 관점에서 보면 RPC가 해결하는 것은 **서비스끼리 서로 어떻게 호출할 것인가**입니다. 외부 요청은 보통 먼저 [API 게이트웨이](../api-gateway.md)를 거쳐 시스템에 들어오고, 내부 서비스에 들어온 뒤에는 서비스끼리 RPC, HTTP Client, 메시지 큐 등의 방식으로 계속 협력합니다. Dubbo 같은 성숙한 RPC 프레임워크의 서비스 거버넌스 세부 사항이 궁금하다면 [Dubbo 면접 질문 정리](./dubbo.md)를 이어서 읽어 보세요.

## RPC란 무엇인가?

![RPC 개요](../../images/oss/github/javaguide/distributed-system/rpc/rpc-overview.png)

**RPC(Remote Procedure Call)**는 원격 프로시저 호출을 뜻하며, 이름에서 알 수 있듯이 RPC는 로컬 호출이 아닌 원격 호출에 주목합니다.

**왜 RPC가 필요할까요?** 서로 다른 서버에 있는 서비스가 제공하는 메서드는 같은 메모리 공간에 있지 않으므로, 메서드 호출에 필요한 인자를 전달하려면 네트워크 프로그래밍이 필요합니다. 메서드 호출의 결과 역시 네트워크 프로그래밍으로 받아야 합니다. 그런데 이 호출 과정을 직접 네트워크 프로그래밍으로 구현하면 작업량이 매우 큽니다. 하위 전송 방식(TCP인지 UDP인지), 직렬화 방식 등 여러 측면을 고려해야 하기 때문입니다.

**RPC는 무엇을 도와줄까요?** 간단히 말해 RPC를 사용하면 원격 컴퓨터에 있는 서비스의 메서드를 로컬 메서드를 호출하듯 간단하게 호출할 수 있습니다. 게다가 하위 네트워크 프로그래밍의 구체적인 세부 사항을 알 필요도 없습니다.

예를 들어 서로 다른 서비스 A, B가 서로 다른 두 대의 머신에 배포되어 있고, 서비스 A가 서비스 B의 어떤 메서드를 호출하려 한다면 RPC로 처리할 수 있습니다.

한마디로: **RPC가 등장한 이유는 원격 메서드를 로컬 메서드처럼 간단하게 호출할 수 있게 하기 위해서입니다.**

## RPC의 원리는 무엇인가?

RPC 원리를 이해하는 데 도움이 되도록, 전체 RPC의 핵심 기능을 다음 👇 5개 부분으로 구현된 것으로 볼 수 있습니다.

1. **클라이언트(서비스 소비 측)**: 원격 메서드를 호출하는 쪽입니다.
1. **클라이언트 Stub(스텁)**: 사실상 프록시 클래스입니다. 프록시 클래스가 하는 일은 단순합니다. 호출하는 메서드, 클래스, 메서드 인자 등의 정보를 서버 측으로 전달하는 것입니다.
1. **네트워크 전송**: 호출하려는 메서드의 정보(예: 인자)를 서버 측으로 전송하고, 서버가 실행을 마친 뒤 반환 결과를 다시 네트워크로 전송해 돌려주는 것입니다. 네트워크 전송의 구현 방식은 가장 기본적인 Socket부터 성능과 캡슐화가 더 뛰어난 Netty(추천)까지 여러 가지가 있습니다.
1. **서버 Stub(스텁)**: 이 스텁은 프록시 클래스가 아닙니다. 개인적으로는 스텁이라고 이해하는 것이 사실 그리 좋지 않다고 생각하니 참고만 하세요. 여기서 서버 Stub은 실제로는 클라이언트의 메서드 실행 요청을 받은 뒤 해당 메서드를 실행하고 결과를 클라이언트에 반환하는 클래스를 가리킵니다.
1. **서버(서비스 제공 측)**: 원격 메서드를 제공하는 쪽입니다.

구체적인 원리도는 다음과 같습니다. 이어서 전체 RPC 과정을 하나로 엮어 설명하겠습니다.

![RPC 원리도](../../images/oss/github/javaguide/distributed-system/rpc/rpc-principle.png)

1. 서비스 소비 측(client)이 로컬 호출 방식으로 원격 서비스를 호출합니다.
1. 클라이언트 Stub(client stub)이 호출을 받으면 메서드, 인자 등을 네트워크로 전송할 수 있는 메시지 본문(직렬화)인 `RpcRequest`로 조립합니다.
1. 클라이언트 Stub(client stub)이 원격 서비스의 주소를 찾아 서비스 제공 측으로 메시지를 보냅니다.
1. 서버 Stub(스텁)이 메시지를 받아 Java 객체인 `RpcRequest`로 역직렬화합니다.
1. 서버 Stub(스텁)이 `RpcRequest`에 담긴 클래스, 메서드, 메서드 인자 등의 정보를 이용해 로컬 메서드를 호출합니다.
1. 서버 Stub(스텁)이 메서드 실행 결과를 얻어 네트워크로 전송할 수 있는 메시지 본문인 `RpcResponse`(직렬화)로 조립한 뒤 소비 측으로 보냅니다.
1. 클라이언트 Stub(client stub)이 메시지를 받아 Java 객체인 `RpcResponse`로 역직렬화하면 최종 결과를 얻게 됩니다. 끝!

위 설명을 읽고 나면 RPC의 원리를 이해하셨을 것입니다.

분량은 많지 않지만 RPC 프레임워크의 핵심 원리를 대체로 분명하게 설명했습니다! 위의 기술적인 세부 사항은 뒤의 장에서 소개하겠습니다.

**마지막으로, RPC의 원리는 이해하는 데서 그치지 말고 직접 그릴 수 있고 다른 사람에게 설명할 수 있어야 합니다. 면접관이 RPC 관련 내용을 물으면 이 질문은 거의 항상 나오기 때문입니다.**

## 대표적인 RPC 프레임워크에는 무엇이 있나요?

여기서 말하는 RPC 프레임워크는 클라이언트가 서버의 메서드를 로컬 메서드를 호출하듯 간단하게 직접 호출할 수 있게 해 주는 프레임워크를 가리킵니다. 아래에서 소개하는 Dubbo, Motan, gRPC 등이 그렇습니다. HTTP 프로토콜을 직접 다루어 HTTP 요청과 응답을 파싱하고 캡슐화해야 하는 프레임워크는 "RPC 프레임워크"로 볼 수 없습니다. Feign이 그 예입니다.

### Dubbo

![](../../images/oss/github/javaguide/distributed-system/rpc/image-20220716111053081.png)

Apache Dubbo는 마이크로서비스 프레임워크로, 대규모 마이크로서비스 실무를 위한 고성능 RPC 통신, 트래픽 거버넌스, 관측 가능성(Observability) 등의 솔루션을 제공하며,
Java, Golang 등 여러 언어의 SDK 구현을 아우릅니다.

Dubbo는 서비스 정의, 서비스 디스커버리, 서비스 통신, 트래픽 제어에 이르기까지 사실상 모든 서비스 거버넌스 기능을 제공하며, Triple 프로토콜(HTTP/2 위에 정의된 차세대 RPC 통신 프로토콜), 애플리케이션 단위 서비스 디스커버리, Dubbo Mesh(Dubbo3는 클라우드 네이티브 친화적인 새 기능을 많이 갖추었습니다) 등을 지원합니다.

![Dubbo3](../../images/oss/github/javaguide/distributed-system/rpc/image-20220716111545343.png)

Dubbo는 알리바바가 오픈소스로 공개했고, 이후 Apache에 합류했습니다. Dubbo가 등장한 덕분에 점점 더 많은 회사가 분산 아키텍처를 사용하고 받아들이기 시작했습니다.

Dubbo는 중국산 오픈소스 프로젝트 중 상당히 뛰어난 편이며, 소스 코드도 배우고 읽어 볼 가치가 매우 큽니다!

- GitHub：[https://github.com/apache/incubator-dubbo](https://github.com/apache/incubator-dubbo "https://github.com/apache/incubator-dubbo")
- 공식 사이트：<https://dubbo.apache.org/zh/>

### Motan

Motan은 신랑 웨이보(Sina Weibo, 중국 SNS)가 오픈소스로 공개한 RPC 프레임워크로, 신랑 웨이보에서 천억 건 단위의 호출을 지탱하고 있다고 합니다. 다만 필자는 이를 사용하는 회사를 거의 본 적이 없고, 인터넷에 있는 자료도 비교적 적습니다.

많은 사람이 Motan과 Dubbo를 비교하기를 좋아합니다. 둘 다 중국 대기업이 오픈소스로 공개한 것이기 때문입니다. 필자가 많은 자료를 찾아보고 소스 코드도 간단히 살펴본 결과, **Motan은 Dubbo의 간소화 버전에 가깝습니다. Dubbo의 사상을 참고했는지 Motan은 설계가 더 간결하고 기능이 더 순수합니다.**

그렇지만 실제 프로젝트에서 Motan을 사용하는 것은 추천하지 않습니다. 회사에서 실제로 사용한다면 여전히 Dubbo를 추천하며, 커뮤니티 활성도와 생태계가 훨씬 좋습니다.

- Motan으로 보는 RPC 프레임워크 설계 (중국어 글)：[http://kriszhang.com/motan-rpc-impl/](http://kriszhang.com/motan-rpc-impl/ "http://kriszhang.com/motan-rpc-impl/")
- Motan 중국어 문서 (중국어 문서)：[https://github.com/weibocom/motan/wiki/zh_overview](https://github.com/weibocom/motan/wiki/zh_overview "https://github.com/weibocom/motan/wiki/zh_overview")

### gRPC

![](https://oss.javaguide.cn/github/javaguide/distributed-system/rpc/2843b10d-0c2f-4b7e-9c3e-ea4466792a8b.png)

gRPC는 Google이 오픈소스로 공개한 고성능 범용 오픈소스 RPC 프레임워크입니다. 주로 모바일 애플리케이션 개발을 겨냥해 HTTP/2 프로토콜 표준을 기반으로 설계되었고(양방향 스트림, 메시지 헤더 압축 등을 지원하여 대역폭을 더 절약), ProtoBuf 직렬화 프로토콜을 기반으로 개발되었으며 다양한 개발 언어를 지원합니다.

**ProtoBuf란 무엇일까요?** [ProtoBuf(Protocol Buffer)](https://github.com/protocolbuffers/protobuf)는 더 유연하고 효율적인 데이터 형식으로, 통신 프로토콜, 데이터 저장 등의 분야에 쓸 수 있으며 거의 모든 주요 프로그래밍 언어를 지원하고 플랫폼과 무관합니다. 다만 ProtoBuf로 인터페이스와 데이터 타입을 정의하는 것은 꽤 번거로운데, 이는 작은 문제입니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/rpc/image-20220716104304033.png)

gRPC의 통신 계층 설계는 정말 매우 뛰어나다고 할 수 있으며, [Dubbo-go 3.0](https://dubbogo.github.io/)의 통신 계층 개선은 주로 gRPC를 참고했습니다.

하지만 gRPC는 설계상 서비스 거버넌스 능력이 거의 없습니다. 이 문제를 해결하려면 텐센트의 PolarisMesh(북극성) 같은 다른 컴포넌트에 의존해야 합니다.

- GitHub：[https://github.com/grpc/grpc](https://github.com/grpc/grpc "https://github.com/grpc/grpc")
- 공식 사이트：[https://grpc.io/](https://grpc.io/ "https://grpc.io/")

### Thrift

Apache Thrift는 Facebook이 오픈소스로 공개한 다중 언어 RPC 통신 프레임워크로, 현재는 Apache 재단에 기증되어 관리되고 있습니다. 다중 언어 지원과 뛰어난 성능 덕분에 많은 인터넷 기업에서 쓰이며, 역량이 있는 회사는 Thrift를 기반으로 서비스 등록, 서비스 디스커버리 같은 기능을 추가한 분산 서비스 프레임워크를 직접 개발하기도 합니다.

`Thrift`는 `C++`, `Java`, `Python`, `PHP`, `Ruby` 등 다양한 **프로그래밍 언어**를 지원합니다(gRPC가 지원하는 언어보다 더 많습니다).

- 공식 사이트：[https://thrift.apache.org/](https://thrift.apache.org/ "https://thrift.apache.org/")
- Thrift 간단 소개 (중국어 글)：[https://www.jianshu.com/p/8f25d057a5a9](https://www.jianshu.com/p/8f25d057a5a9 "https://www.jianshu.com/p/8f25d057a5a9")

### 정리

gRPC와 Thrift는 다중 언어 RPC 호출을 지원하지만, 가장 기본적인 RPC 프레임워크 기능만 제공할 뿐 일련의 부속 서비스화 컴포넌트와 서비스 거버넌스 기능의 뒷받침이 부족합니다.

Dubbo는 기능의 완성도, 생태계, 커뮤니티 활성도 어느 면에서든 가장 뛰어납니다. 게다가 Dubbo는 중국 내에서 당당왕(Dangdang, 중국 온라인 서점), 디디(Didi, 중국 차량 호출 서비스) 등 성공 사례가 많아 운영 환경의 검증을 견뎌 낸 성숙하고 안정적인 RPC 프레임워크입니다. 무엇보다 Dubbo 관련 참고 자료를 아주 많이 찾을 수 있어 학습 비용도 상대적으로 낮습니다.

아래 그림은 Dubbo의 생태계를 보여 줍니다.

![](../../images/oss/github/javaguide/distributed-system/rpc/eee98ff2-8e06-4628-a42b-d30ffcd2831e.png)

Dubbo는 Spring Cloud Alibaba의 컴포넌트 중 하나이기도 합니다.

![](../../images/oss/github/javaguide/distributed-system/rpc/0d195dae-72bc-4956-8451-3eaf6dd11cbd.png)

다만 Dubbo와 Motan은 주로 Java 언어용입니다. Dubbo와 Motan이 현재 일부 언어와도 호환되기는 하지만 그다지 추천하지 않습니다. 여러 언어에 걸친 호출이 필요하다면 gRPC 사용을 고려할 수 있습니다.

종합하면, Java 백엔드 기술 스택이고 어떤 RPC 프레임워크를 고를지 고민 중이라면 Dubbo를 고려해 보시기를 권합니다.

## RPC 프레임워크는 어떻게 설계하고 구현할까요?

저는 [guide-rpc-framework](https://github.com/Snailclimb/guide-rpc-framework)의 코드를 오픈소스로 공개했습니다. 먼저 두 Java 프로세스가 Socket으로 원격 호출을 한 번 수행하게 만들어 보고, 그다음 Netty로 바꿔 가며 요청이 프록시, 인코딩, 네트워크 전송, 서버 측 호출을 거치는 과정을 따라가 볼 수 있습니다.

![직접 만드는 Java RPC 프레임워크의 호출 흐름](../../images/oss/github/javaguide/distributed-system/rpc/guide-rpc-framework-architecture.webp)

호출자가 `orderService.getOrder(1001L)`을 실행했고, 주문 서비스는 다른 머신에서 돌고 있다고 가정해 보겠습니다. 이 한 줄의 코드가 원격 조회 결과를 받아 오게 하려면 적어도 세 가지 문제를 해결해야 합니다.

1. **어디로 보낼까?** 클라이언트 프록시가 인터페이스 이름, 메서드 이름, 파라미터 타입, 파라미터 값을 받아 요청으로 조립합니다. 첫 버전에서는 서버 주소를 직접 지정해도 됩니다. 서비스 인스턴스가 여러 개가 되면 그때 서비스 디스커버리와 로드 밸런싱을 도입합니다.
2. **서버는 어떻게 읽을까?** 양쪽이 메시지 헤더와 본문의 형식을 미리 약속해 둡니다. 헤더에는 메시지 길이, 직렬화 방식 같은 정보를 적어 두고, 서버는 한 프레임을 다 받은 뒤에 역직렬화합니다. 그런 다음 서비스 이름으로 등록된 구현 객체를 찾아 해당 메서드를 호출합니다. 메시지가 반쪽만 도착했을 때 어떻게 처리할지는 [Netty의 패킷 분할 예제](../../system-design/framework/netty.md)를 참고하세요.
3. **결과는 누구에게 전달할까?** 요청에 고유한 `requestId`를 담아 보내고, 서버는 응답에 그 값을 그대로 실어 돌려줍니다. 클라이언트는 전송하기 전에 요청 번호와 결과를 기다리는 `CompletableFuture`를 같은 테이블에 저장해 둡니다.

왜 전송 전에 기록해야 할까요? 서버가 아주 빠르게 응답하면, 클라이언트가 응답을 받았을 때 아직 번호를 테이블에 넣지 못한 상태일 수 있습니다. 그러면 결과를 기다리는 호출자를 찾을 수 없게 됩니다.

이번에는 같은 커넥션에서 두 요청이 연달아 나갔다고 해 보겠습니다. A는 주문 조회, B는 재고 조회입니다. A가 아직 데이터베이스를 조회하는 동안 B는 캐시에 적중해 먼저 반환됩니다. 프로젝트의 `UnprocessedRequests.complete()`에서는 클라이언트가 B의 요청 번호로 테이블에서 해당 Future를 꺼내 제거한 뒤 `complete()`를 호출해 결과를 채웁니다. A의 기록은 여전히 테이블에 남아 있으므로, 자기 응답을 계속 기다립니다.

A가 타임아웃되면 클라이언트는 A의 기록도 정리해야 합니다. 오래된 응답이 뒤늦게 도착하더라도 그 결과를 다른 요청에 넘겨서는 안 됩니다. 만약 A가 주문 생성 API를 호출한 것이라면, 타임아웃이 났다고 해서 주문이 생성되지 않았다고 단정할 수 없습니다. 재시도는 [비즈니스 멱등성](../../high-availability/idempotency.md)을 별도로 고려해서 처리해야 합니다.

![클라이언트는 전송 전에 요청 ID를 등록하고, B가 먼저 반환되면 B의 Future만 완료되며, A가 타임아웃으로 정리된 뒤 늦게 도착한 A의 응답은 폐기됨](./images/rpc-intro/rpc-response-by-request-id.svg)

## HTTP 프로토콜이 있는데 왜 RPC가 또 필요한가요?

이 질문에 대한 자세한 답은 [HTTP 프로토콜이 있는데 왜 RPC가 또 필요한가?](../../cs-basics/network/http-vs-rpc.md) 글을 참고하세요.
