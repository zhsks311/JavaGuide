---
title: RocketMQ 자주 묻는 질문 정리
description: RocketMQ 면접 단골 질문과 핵심 지식 정리. RocketMQ 아키텍처(NameServer/Broker/Proxy), 메시지 유형(일반/순서/트랜잭션/예약 메시지), 메시지 저장 메커니즘(CommitLog/ConsumeQueue), 고성능 원리(Zero-Copy/순차 쓰기), 메시지 신뢰성 보장, RocketMQ 5.x 신기능 등을 다룹니다.
category: 고성능
tag:
  - RocketMQ
  - 메시지 큐
head:
  - - meta
    - name: keywords
      content: RocketMQ,메시지 큐,NameServer,Broker,Proxy,순서 메시지,트랜잭션 메시지,예약 메시지,메시지 저장,RocketMQ 면접,RocketMQ5.x
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/high-performance/message-queue/rocketmq-questions.md

> 이 글은 FrancisQ 님이 기고했습니다! 원문과 비교해 다음과 같은 부분이 보완되었습니다.
>
> - [RocketMQ의 고성능 읽기/쓰기 원리와 순서 소비의 구체적인 구현 분석](https://github.com/Snailclimb/JavaGuide/pull/2133)
> - [메시지 유형, Consumer 유형, Consumer Group과 Producer Group 소개 추가](https://github.com/Snailclimb/JavaGuide/pull/2134)
> - [RocketMQ 5.x의 메시지 단위 분배 지원](https://github.com/Snailclimb/JavaGuide/issues/2778)

## 메시지 큐 기초

RocketMQ 면접은 보통 "메시지 큐가 무엇인가"에서 끝나지 않습니다. 더 자주 나오는 꼬리 질문은 다음과 같습니다. NameServer는 왜 가볍게 만들 수 있는가, Broker 마스터/슬레이브는 어떻게 동기화하는가, CommitLog와 ConsumeQueue는 각각 무엇을 담당하는가, 순서 메시지·트랜잭션 메시지·예약 메시지는 각각 무엇으로 구현되는가.

아직 MQ를 체계적으로 써 본 적이 없다면, 먼저 세 가지 시나리오를 기억해 두세요. 비동기, 디커플링, Peak Shaving(피크 완화)입니다. 이후에 다룰 RocketMQ 아키텍처, 저장소, 소비 모델은 대부분 이 세 가지 문제와 맞닿아 있습니다.

### 메시지 큐는 왜 등장했을까?

모놀리식 애플리케이션에서는 인터페이스끼리 직접 호출하는 것이 가장 편합니다. 하지만 시스템이 여러 서비스로 나뉘어 호출 체인이 길어지면, 동기 호출은 응답 시간, 장애, 트래픽 피크를 모두 하류로 전파합니다. 메시지 큐를 중간에 두면 메시지를 먼저 저장해 두고, 하류가 자기 속도에 맞게 소비하도록 할 수 있습니다.

### 메시지 큐는 어디에 쓸 수 있을까?

#### 비동기

애플리케이션 간 통신을 꼭 메시지 큐로만 해결해야 하는 것은 아닌데, 왜 굳이 중간에 메시지 큐를 끼워 넣을까요? 직접 통신하면 안 될까요?

여기서 또 다른 개념인 **동기 통신**이 등장합니다. 예를 들어 업계에서 많이 쓰는 Dubbo는 시스템 간 동기 통신에 적합한 RPC 프레임워크입니다.

티켓 구매 시스템을 예로 들어 보겠습니다. 요구 사항은 사용자가 구매를 완료한 뒤 구매 완료 문자 알림을 받는 것입니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef37fee7e09230.jpg)

중간의 네트워크 통신 시간은 생략하고, 티켓 구매 시스템의 처리에 150ms, 문자 시스템의 처리에 200ms가 걸린다고 가정하면 전체 처리 시간은 150ms + 200ms = 350ms입니다.

얼핏 보면 문제가 없어 보입니다. 하지만 자세히 분석하면 문제가 보입니다. 사용자의 티켓 구매는 티켓 구매 시스템의 처리가 끝난 시점에 이미 완료되었는데, 동기 호출 때문에 전체 요청 시간이 길어집니다. 문자 시스템은 사용자 경험을 높이기 위한 보조 기능일 뿐 핵심 비즈니스가 아닙니다. 그래서 전체 호출 흐름이 **머리가 무거운 구조**가 됩니다. 티켓 구매는 시간이 많이 걸리지 않는 흐름인데, 동기 호출 때문에 시간이 더 걸리는 문자 발송이 끝날 때까지 기다려야 결과를 반환할 수 있습니다. 여기에 이메일 발송 요구 사항까지 추가되면 어떻게 될까요?

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef380429cf373e.jpg)

그러면 전체 시스템의 호출 체인이 더 길어지고, 전체 시간은 550ms가 됩니다.

구내식당에서 줄을 서서 밥을 받을 때, 우리와 식당 직원 사이는 동기 모델입니다.

우리는 직원에게 "닭다리 하나 올려 주시고, 매콤한 감자채볶음도 주세요. 밥은 많이 주세요"라고 말해야 합니다.

그러면 직원이 밥과 반찬을 담아 주고, 우리는 그 과정이 끝나기를 기다려야 합니다.

마지막으로 직원에게서 식판을 받아 자리를 찾으러 갑니다.

돌이켜 보면, 우리는 요구 사항을 전달한 뒤 **직원이 음식을 다 담을 때까지 동기적으로 기다렸습니다**. 반찬이 더 늘어나면 직원이 담는 과정이 길어지고, 우리가 기다리는 시간도 그만큼 늘어납니다.

반면 식당에서 식사할 때는 종업원에게 계란프라이를 얹은 소고기 국수 한 그릇을 달라고 **(메시지 전달)** 말한 뒤, 테이블에서 다른 일을 하다가 **(다른 일 하기)** 국수가 나오면 먹기 시작합니다. 국수를 만드는 시간이 짧아지는 것은 아니지만, 메시지 하나만 전달하면 다른 일을 할 수 있습니다. 이것이 **비동기**의 개념입니다.

그래서 이 문제를 해결하기 위해 영리한 개발자들은 종업원 같은 미들웨어, 즉 메시지 큐를 중간에 두었습니다. 이제 모델을 이렇게 바꿀 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef38124f55eaea.jpg)

이렇게 하면 메시지를 메시지 큐에 넣은 뒤 바로 반환할 수 있으므로(종업원에게 먹을 것을 말하고 휴대폰을 보는 것과 같습니다), 전체 소요 시간은 150ms + 10ms = 160ms가 됩니다.

> 다만 주의할 점은 전체 프로세스에 걸리는 시간 자체는 변하지 않는다는 것입니다. 종업원에게 무엇을 먹을지 말하는 것만으로는 국수를 만드는 속도에 영향을 주지 않는 것과 같습니다.

#### 디커플링

처음의 동기 호출 과정으로 돌아가서 의사 코드로 간단히 정리해 보겠습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef381a505d3e1f.jpg)

두 번째 단계에서 이메일 발송이 추가되면 코드를 다시 수정해야 합니다. 거기에 사용자가 구매를 마치면 포인트도 적립해 줘야 한다는 요구 사항이 또 생기면, 또 코드를 고쳐야 하겠죠?

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef381c4e1b1ac7.jpg)

그래도 감수할 만하다고 해 봅시다. 그런데 이메일 발송 서비스를 제거해야 하면 또 코드를 고치고 애플리케이션을 재시작해야 하지 않을까요?

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef381f273a66bd.jpg)

이렇게 코드를 자주 수정하는 것은 분명 번거롭습니다. 이때 **메시지 큐로 디커플링**할 수 있습니다. 주의할 점은, 이후의 문자 발송, 이메일 발송, 포인트 적립 등의 작업이 모두 `result`, 즉 티켓 구매 처리 결과(주문 번호, 사용자 계정 등)에 의존한다는 것입니다. 다시 말해 후속 서비스들이 모두 동일한 메시지를 받아 처리해야 합니다. 따라서 **"브로드캐스트 메시지"** 방식으로 구현할 수 있습니다.

여기서 말하는 "브로드캐스트"는 진짜 브로드캐스트가 아니라, 하류 시스템이 Consumer로서 특정 Topic을 **구독**하는 것입니다. 예를 들어 Topic 이름을 `티켓예매`로 짓고, 구매 시스템이 Producer로서 메시지 큐에 메시지를 보내면, Consumer는 해당 Topic을 구독한 뒤 메시지 큐에서 메시지를 가져와 소비합니다. Producer 쪽에서는 **지정한 Topic으로 메시지를 생산하는 것**만, **Consumer는 지정한 Topic에서 메시지를 가져오는 것**만 신경 쓰면 됩니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef382674b66892.jpg)

> 메시지 큐가 없다면 새로운 업무가 붙을 때마다 메인 시스템에서 새 인터페이스를 호출해야 하고, 어떤 업무를 없앨 때도 메인 시스템에서 해당 인터페이스 호출을 지워야 합니다. 메시지 큐가 있으면 메시지가 큐에 도착했는지만 신경 쓰면 됩니다. 누가 구독하고 싶은지, 메시지를 받은 뒤 어떻게 처리할지는 하류의 일이므로 개발과 연동 테스트 작업량이 크게 줄어듭니다.

#### Peak Shaving(피크 완화)

동기 호출 시스템 시나리오로 돌아가 생각해 봅시다. 많은 사용자가 동시에 티켓 구매를 요청하면 전체 시스템은 어떻게 될까요?

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef382a9756bb1c.jpg)

티켓 구매 시스템에 1만 건의 요청이 들어왔다고 가정해 봅시다. 핵심 업무를 처리하는 서버는 보통 사양이 좋으므로 티켓 구매 시스템은 1만 건의 사용자 요청을 감당할 수 있습니다. 하지만 이는 동시에 문자 서비스를 호출하는 요청도 1만 건 발생한다는 뜻입니다. 문자 시스템은 핵심 업무가 아니라서 하드웨어 자원이 많지 않습니다. 이때 문자 시스템이 1만 건의 피크를 감당할 수 있을까요? 시스템이 **그대로 다운될** 가능성이 매우 큽니다.

문자 업무는 핵심 업무가 아니니 **절충**할 수 있지 않을까요? 구매 완료 정보를 메시지 큐로 보내고, 문자 시스템이 **자기 능력이 되는 만큼** 메시지 큐에서 메시지를 꺼내 소비하게 하면 됩니다. 처리 속도가 조금 느려도 상관없고, 시스템이 다운되지만 않으면 허용할 수 있습니다.

시스템 가용성이 가장 중요하며, 인증번호 문자가 사용자 휴대폰에 몇 초 늦게 도착하는 것은 보통 받아들일 수 있습니다.

### 메시지 큐는 어떤 이점을 가져올까?

세 가지 키워드로 요약됩니다. **비동기, 디커플링, Peak Shaving(피크 완화)**. 이는 메시지 큐의 핵심 가치일 뿐 아니라 분산 아키텍처 설계의 중요한 사상이기도 합니다.

```mermaid
flowchart LR
    subgraph MQ["메시지 큐의 3대 활용 시나리오"]
        style MQ fill:#F0F2F5,stroke:#E0E6ED,stroke-width:1.5px
        Async["비동기 처리"]
        Decouple["디커플링"]
        Peak["Peak Shaving"]
    end

    Async --> A1["응답 속도 향상"]
    Async --> A2["사용자 경험 개선"]

    Decouple --> D1["시스템 결합도 감소"]
    Decouple --> D2["확장성 향상"]

    Peak --> P1["시스템 부하 완화"]
    Peak --> P2["시스템 안정성 보장"]

    classDef app fill:#4CA497,color:#fff,rx:10,ry:10
    classDef benefit fill:#00838F,color:#fff,rx:10,ry:10

    class Async,Decouple,Peak app
    class A1,A2,D1,D2,P1,P2 benefit

    linkStyle default stroke-width:1.5px,opacity:0.8
```

### 메시지 큐에는 부작용이 없을까?

만능 기술(은탄환)은 없습니다. 메시지 큐에도 부작용이 있습니다.

예를 들어 멀쩡하던 두 시스템 사이의 호출 중간에 메시지 큐를 넣었는데, 메시지 큐가 죽으면 어떻게 될까요? **시스템 가용성이 떨어진** 것 아닐까요?

그렇다면 HA(고가용성)를 보장해야 하고, 클러스터를 구성해야 할 것입니다. 그러면 **전체 시스템의 복잡도가 올라간** 것 아닐까요?

이 문제는 제쳐 두더라도, 발신 측에서 전송에 실패해 재시도를 하면 중복 메시지가 생길 수 있습니다.

또는 소비 측에서 처리에 실패해 재전송을 요청해도 중복 메시지가 생깁니다.

일부 마이크로서비스에서는 중복 메시지를 소비하면 더 큰 문제가 생깁니다. 예를 들어 포인트 적립을 여러 번 하면 다른 사용자에게 불공평하지 않을까요?

그렇다면 **중복 소비 문제는 어떻게 해결**할까요?

메시지에 엄격한 순서 보장이 필요한 경우에는 어떻게 할까요? 예를 들어 Producer가 일련의 순서 있는 메시지(id가 1인 레코드에 대한 삭제, 추가, 수정)를 생산했는데, 발행/구독 모델에서 Topic은 순서가 없다는 점을 알고 있습니다. 그러면 Consumer가 Producer가 보낸 순서대로 소비하지 못하고, 예를 들어 수정, 삭제, 추가 순으로 소비할 수도 있습니다. 해당 레코드가 금액과 관련되어 있다면 큰일 나지 않을까요?

그렇다면 **메시지의 순서 소비 문제는 어떻게 해결**할까요?

앞서 말한 분산 시스템을 예로 들면, 사용자가 티켓 구매를 마친 뒤 계정 포인트를 적립해야 하지 않을까요? 같은 시스템 안에서는 보통 트랜잭션으로 해결합니다. `Spring`을 쓴다면 위의 의사 코드에 `@Transactional` 어노테이션만 붙이면 됩니다. 하지만 서로 다른 시스템 사이에서는 트랜잭션을 어떻게 보장할까요? 이쪽에서 결제는 성공했는데 포인트 시스템에서 포인트가 적립되지 않으면 안 되겠죠? 반대로 결제는 분명 실패했는데 포인트 시스템에서 포인트를 적립해 주어도 안 됩니다.

그렇다면 **분산 트랜잭션 문제는 어떻게 해결**할까요?

방금 메시지 큐로 Peak Shaving(피크 완화)을 할 수 있다고 했습니다. 그런데 Consumer의 소비가 매우 느리거나 Producer가 메시지를 매우 빠르게 생산하면 메시지가 메시지 큐에 쌓이지 않을까요?

그렇다면 **메시지 적체 문제는 어떻게 해결**할까요?

가용성은 떨어지고 복잡도는 올라가며, 중복 소비, 순서 소비, 분산 트랜잭션, 메시지 적체 같은 일련의 문제까지 따라옵니다. 이런 문제들은 어떻게 해결할까요?

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef382d709abc9d.png)

이제부터 이 문제들의 해결 방안을 하나씩 살펴보겠습니다.

## RocketMQ란?

![RocketMQ 공식 사이트 소개](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef383014430799.jpg)

위 문제들의 해결 방안을 논의하기 전에, 먼저 RocketMQ의 내부 구조를 알아보겠습니다. 질문을 품고 읽고 이해하기를 권장합니다.

RocketMQ는 **Topic 기반의 발행/구독 메시지 시스템**으로, Topic 아래에 여러 MessageQueue를 둘 수 있으며 MessageQueue는 메시지 저장과 전송의 최소 큐 단위입니다. **고성능, 고신뢰, 고실시간, 분산**이라는 특징이 있고, Java로 개발되었으며 알리바바 팀이 2016년 말 Apache에 기부해 Apache 최상위 프로젝트가 되었습니다. 알리바바 내부에서 RocketMQ는 그룹 내 크고 작은 수천 개의 애플리케이션을 훌륭히 지원해 왔고, 매년 광군제(11월 11일) 당일에는 조 단위의 메시지가 RocketMQ를 통해 흐릅니다.

RocketMQ는 높은 처리량, 낮은 지연, 고가용성이라는 특징을 갖추고 있으며 광군제 같은 대규모 시나리오에서 검증되었습니다.

RocketMQ 5.x부터 공식 문서는 클라우드 네이티브 아키텍처를 더 강조합니다. Proxy 계층이 gRPC, 다국어 SDK, 멀티 프로토콜 접속을 지원하고, Broker는 메시지 저장과 고가용성에 더 집중합니다. 따라서 신규 프로젝트에서 선택할 때는 전통적인 NameServer, Broker, Producer, Consumer뿐 아니라 Proxy, gRPC SDK, Kubernetes 배포, 클라우드 네이티브 관측 가능성이 필요한지도 살펴봐야 합니다.

## 큐 모델과 Topic 모델이란?

RocketMQ의 기술 아키텍처를 이야기하기 전에, 먼저 두 가지 개념인 **큐 모델**과 **Topic 모델**을 알아보겠습니다.

우선, 메시지 큐는 왜 이름이 메시지 큐일까요?

사실 초기 메시지 미들웨어는 **큐**라는 모델로 구현되었습니다. 역사적 이유로 보이는데, 우리는 메시지 미들웨어를 습관적으로 메시지 큐라고 부릅니다.

하지만 요즘의 RocketMQ, Kafka 같은 우수한 메시지 미들웨어는 단순히 하나의 **큐**만으로 메시지를 저장하지 않습니다.

### 큐 모델

우리가 아는 큐 그대로, 메시지 미들웨어의 큐 모델은 말 그대로 하나의 큐일 뿐입니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef3834ae653469.jpg)

큐 모델의 특징: **하나의 메시지는 하나의 Consumer만 소비할 수 있습니다**.

```mermaid
flowchart LR
    P["Producer"] --> Q["큐"]
    Q --> C1["Consumer 1"]
    Q --> C2["Consumer 2"]

    classDef producer fill:#4CA497,color:#fff,rx:10,ry:10
    classDef queue fill:#E99151,color:#fff,rx:10,ry:10
    classDef consumer fill:#00838F,color:#fff,rx:10,ry:10

    class P producer
    class Q queue
    class C1,C2 consumer

    linkStyle default stroke-width:1.5px,opacity:0.8
```

처음에 **"브로드캐스트"** 개념을 언급했습니다. 즉, 하나의 메시지를 여러 Consumer에게 보내야 한다면(예를 들어 문자 시스템과 이메일 시스템 모두에 정보를 보내야 하는 경우) 단일 큐로는 요구 사항을 충족할 수 없습니다.

물론 Producer가 메시지를 여러 큐에 넣고 각 큐를 각 Consumer와 대응시키면 문제를 풀 수는 있습니다. 하지만 큐를 여러 개 만들고 메시지를 여러 벌 복제하면 자원과 성능에 큰 영향을 줍니다. 게다가 Producer가 Consumer의 구체적인 수를 알고 그만큼 메시지 큐를 복제해야 하므로, 메시지 미들웨어의 **디커플링** 원칙에도 어긋납니다.

### Topic 모델

그렇다면 이 문제를 해결할 좋은 방법은 없을까요? 있습니다. 바로 **Topic 모델**, 또는 **발행/구독 모델**이라고 부르는 것입니다.

> 관심 있는 분들은 디자인 패턴의 옵저버 패턴을 알아보고 직접 구현해 보세요. 얻는 것이 있을 것입니다.

Topic 모델에서 메시지 Producer는 **발행자(Publisher)**, 메시지 Consumer는 **구독자(Subscriber)**, 메시지를 담는 컨테이너는 **Topic**이라고 부릅니다.

발행자는 지정한 Topic에 메시지를 보내고, 구독자는 특정 Topic의 메시지를 받으려면 **먼저 그 Topic을 구독**해야 합니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef3837887d9a54sds.jpg)

Topic 모델의 특징: **하나의 Topic을 여러 Consumer Group이 구독할 수 있으며, 각 Consumer Group은 독립적인 소비 진행 상황(Offset)을 가집니다**. 클러스터 소비 모드에서는 같은 Consumer Group 안에서 보통 하나의 Consumer 인스턴스만 해당 메시지를 처리하고, 브로드캐스트 소비 모드에서는 같은 Consumer Group 안의 모든 Consumer가 메시지를 받습니다.

```mermaid
flowchart LR
    P1["발행자 1"] --> T["Topic"]
    P2["발행자 2"] --> T
    T --> S1["구독자 1"]
    T --> S2["구독자 2"]
    T --> S3["구독자 3"]

    classDef publisher fill:#4CA497,color:#fff,rx:10,ry:10
    classDef topic fill:#E99151,color:#fff,rx:10,ry:10
    classDef subscriber fill:#00838F,color:#fff,rx:10,ry:10

    class P1,P2 publisher
    class T topic
    class S1,S2,S3 subscriber

    linkStyle default stroke-width:1.5px,opacity:0.8
```

### RocketMQ의 메시지 모델

RocketMQ의 메시지 모델은 **Topic 모델**에 따라 구현되어 있습니다. 그렇다면 **Topic**은 실제로 어떻게 구현될까요?

사실 Topic 모델의 구현은 메시지 미들웨어마다 내부 설계가 다릅니다. Kafka의 **파티션**, RocketMQ의 **큐**, RabbitMQ의 Exchange처럼 말이죠. **Topic 모델/발행·구독 모델**은 하나의 표준이고, 각 미들웨어는 이 표준에 따라 구현했을 뿐이라고 이해하면 됩니다.

그렇다면 RocketMQ의 **Topic 모델**은 실제로 어떻게 구현되어 있을까요? 먼저 그림을 보겠습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef383d3e8c9788.jpg)

그림에는 `Producer Group`, Topic, `Consumer Group`이라는 세 가지 역할이 있습니다. 이 그림은 초기 및 호환 모델에 가깝습니다. 5.x를 이해할 때는 새 도메인 모델에서 Producer 자체가 가볍고 익명적이며, Producer Group은 더 이상 핵심 개념이 아니라는 점을 기억하세요.

- `Producer Group`(생산자 그룹): 초기 클라이언트와 호환 시나리오에서 어떤 종류의 Producer를 대표합니다. 예를 들어 여러 대의 플래시 세일 시스템이 Producer라면, 이들을 합쳐 하나의 `Producer Group`이 되며 보통 같은 종류의 메시지를 생산합니다.
- `Consumer Group`(소비자 그룹): 어떤 종류의 Consumer를 대표합니다. 예를 들어 여러 대의 문자 시스템이 Consumer라면, 이들을 합쳐 하나의 `Consumer Group`이 되며 보통 같은 메시지를 소비합니다.
- Topic: 한 종류의 메시지를 대표합니다. 예를 들어 주문 메시지, 물류 메시지 등입니다.

그림에서 Producer Group의 Producer가 Topic으로 메시지를 보내는데, **Topic에는 여러 개의 큐가 있고** Producer는 메시지를 생산할 때마다 지정한 Topic의 큐 중 하나로 메시지를 보냅니다.

각 Topic에는 여러 큐가 있으며(서로 다른 Broker에 분산되어 있고, 클러스터라면 Broker도 서로 다른 서버에 분산됩니다), 클러스터 소비 모드에서는 Consumer 클러스터의 여러 머신이 하나의 `topic`의 여러 큐를 함께 소비합니다.

**로드 밸런싱 전략 비교**

아래는 **같은 Consumer Group 내의 클러스터 소비(공유 소비)**를 비교한 것입니다. 로드 밸런싱의 단위는 클라이언트 유형과 소비 프로토콜에 따라 달라지므로 Broker 버전만 봐서는 안 됩니다. 전통적인 3.x/4.x Remoting SDK의 Consumer는 큐 단위를 사용하고, 5.x 신규 SDK의 PushConsumer와 SimpleConsumer는 메시지 단위를 사용하며, PullConsumer는 여전히 큐 단위를 사용합니다.

```mermaid
flowchart TB
    subgraph Queue["큐 단위: 큐 3개, Consumer 4개"]
        style Queue fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        direction TB
        Q1["큐 1"] --> C1["Consumer 1"]
        Q2["큐 2"] --> C2["Consumer 2"]
        Q3["큐 3"] --> C3["Consumer 3"]
        C4["Consumer 4<br/>(할당할 큐 없음)"]
    end

    subgraph Message["메시지 단위: 같은 큐의 서로 다른 일반 메시지를 그룹 내 Consumer가 분담"]
        style Message fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        direction TB
        MQ1["큐 1"] --> MC1["Consumer 1<br/>메시지 1 소비"]
        MQ1 --> MC2["Consumer 2<br/>메시지 2 소비"]
        MQ1 --> MC3["Consumer 3<br/>메시지 3 소비"]
    end

    classDef queue fill:#4CA497,color:#fff,rx:10,ry:10
    classDef consumer4x fill:#E99151,color:#fff,rx:10,ry:10
    classDef consumer5x fill:#00838F,color:#fff,rx:10,ry:10

    class Q1,Q2,Q3,MQ1 queue
    class C1,C2,C3,C4 consumer4x
    class MC1,MC2,MC3 consumer5x

    linkStyle default stroke-width:1.5px,opacity:0.8
```

- **큐 단위 로드 밸런싱**: 할당이 안정된 상태에서는 같은 Consumer Group 내에서 하나의 큐가 하나의 Consumer 인스턴스에만 할당되며, 하나의 Consumer는 여러 큐를 할당받을 수 있습니다. 어떤 Consumer가 죽으면 리밸런싱을 통해 그 Consumer의 큐가 그룹 내 다른 Consumer에게 재할당됩니다. Consumer 수가 큐 수보다 많으면 큐를 할당받지 못하는 Consumer가 생깁니다. 이 방식은 부하 불균형이 생기기 쉽습니다. 어떤 Consumer의 처리 속도가 느리거나 할당받은 큐에 메시지가 많으면, 그 Consumer에만 적체가 생기고 다른 Consumer는 놀게 될 수 있습니다. 서로 다른 Consumer Group은 같은 큐를 각각 소비할 수 있으며, 그룹 내 독점 할당의 제약을 받지 않습니다.
- **메시지 단위 로드 밸런싱**: 5.x 신규 SDK의 PushConsumer와 SimpleConsumer는 같은 Consumer Group 내의 여러 Consumer가 같은 큐의 서로 다른 메시지를 분담하게 할 수 있습니다. 그림은 한 번의 할당 예시일 뿐이며, 메시지가 특정 Consumer에 고정되지는 않습니다. 메시지를 가져간 뒤 비가시 시간(invisible time) 동안에는 **같은 그룹**의 다른 Consumer에게 다시 전달되지 않습니다. 소비 실패나 타임아웃이 발생하면 여전히 재시도가 일어날 수 있으므로, 절대 중복 소비되지 않는다는 뜻은 아닙니다. 이 방식은 큐 할당 불균형과 Consumer 처리 능력 차이로 인한 적체를 완화할 수 있지만, 업무 처리가 느린 것과 같은 모든 병목을 없애지는 못합니다. 순서 메시지는 메시지 그룹의 순서 제약도 받으므로, 같은 메시지 그룹 안의 메시지를 임의로 병렬 처리할 수는 없습니다.

아래 그림은 **큐 단위 로드 밸런싱**에만 해당합니다. Consumer 수가 큐 수보다 적은 것은 문제가 아닙니다. 하나의 Consumer가 여러 큐를 소비할 수 있기 때문입니다. 확장 후의 Consumer가 모두 큐를 할당받게 하려면 큐가 충분히 있어야 합니다. 메시지 단위 로드 밸런싱에서는 Consumer 인스턴스 수가 큐 수에 직접적인 제약을 받지 않습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef3850c808d707.jpg)

**서로 다른 Consumer Group은 왜 각 큐의 소비 진행 상황을 따로 기록해야 할까요?**

서로 다른 Consumer Group이 같은 Topic을 구독하면 각자 그 메시지들을 소비해야 하고, 소비 속도도 다를 수 있기 때문입니다. 전통적인 큐 단위 클러스터 소비를 예로 들면, 소비 오프셋은 **Consumer Group + Topic + 큐** 단위로 따로 기록되며 그룹 내 Consumer들이 이 진행 상황을 공유합니다. 리밸런싱이 일어나면 큐를 넘겨받은 Consumer는 이미 커밋된 오프셋부터 이어서 소비할 수 있습니다.

소비 오프셋(ConsumerOffset)은 해당 그룹이 해당 큐에서 다음에 이어서 소비할 위치를 나타냅니다. 메시지 ID도 아니고, Topic 전체가 공유하는 일련번호도 아닙니다. 아래는 두 그룹이 같은 Topic을 구독하고, 필터링과 재시도가 없으며, 메시지가 큐 순서대로 소비되어 오프셋이 커밋된 상태를 가정한 예시입니다.

| Consumer Group | 큐 Q0의 소비 진행 상황                              | 큐 Q1의 소비 진행 상황                              |
| -------------- | --------------------------------------------------- | --------------------------------------------------- |
| Group A        | offset 3: 0~2 소비 완료, 다음은 3부터 시작          | offset 1: 0 소비 완료, 다음은 1부터 시작            |
| Group B        | offset 1: 0 소비 완료, 다음은 1부터 시작            | offset 4: 0~3 소비 완료, 다음은 4부터 시작          |

Q0과 Q1의 offset은 각각 자기 큐 안에서 증가합니다. Group A가 Q0의 오프셋을 올려도 Group B의 오프셋은 바뀌지 않고, 자신의 Q1 오프셋도 바뀌지 않습니다.

**오프셋 갱신을 "한 건 성공할 때마다 1 증가"로 단순하게 이해해서는 안 되며, 중복 소비가 없다고 보장할 수도 없습니다.** 배치 가져오기, 동시 처리, 메시지 필터링, 오프셋 커밋이 모두 진행 상황이 올라가는 방식에 영향을 줍니다. 예를 들어 앞쪽 메시지가 아직 처리되지 않았다면, 뒤쪽 메시지가 먼저 처리를 마쳤더라도 앞쪽 메시지를 건너뛰어 진행 상황을 커밋할 수는 없습니다. 소비는 성공했지만 오프셋이 아직 영속화되지 않은 상태에서 장애가 나면 다시 소비될 수 있습니다. 5.x 신규 SDK의 PushConsumer와 SimpleConsumer는 메시지별 확인(ack)을 통해 서버 측에서 소비 상태를 관리하므로, "클라이언트가 한 건 성공할 때마다 offset을 1 증가시킨다"는 설명을 그대로 적용할 수도 없습니다.

어떤 그룹이 메시지를 성공적으로 소비했다고 해서 메시지가 저장소에서 즉시 삭제되는 것은 아니며, 모든 그룹이 소비를 끝낼 때까지 반드시 기다렸다가 삭제하는 것도 아닙니다. RocketMQ는 보관 기간, 저장 공간 등의 정리 정책에 따라 메시지를 회수하며, 소비되지 않은 메시지도 정리될 수 있습니다. 소비 진행 관리, 메시지 보관, 업무 멱등성은 서로 다른 문제입니다.

공식 문서 참고: [Consumer 로드 밸런싱](https://rocketmq.apache.org/zh/docs/featureBehavior/08consumerloadbalance/), [소비 진행 상황 관리](https://rocketmq.apache.org/zh/docs/featureBehavior/09consumerprogress/), [메시지 저장 및 정리 메커니즘](https://rocketmq.apache.org/zh/docs/featureBehavior/11messagestorepolicy/).

또 이런 의문이 들 수 있습니다. **왜 하나의 Topic에서 여러 개의 큐를 유지해야 할까요?**

답은 **동시성 처리 능력을 높이기 위해서**입니다. Topic마다 큐가 하나뿐이어도 가능은 하며, 서로 다른 Consumer Group이 이를 각자 구독하고 각자의 소비 진행 상황을 유지할 수 있습니다. 아래 그림은 큐 단위 로드 밸런싱에서 큐가 하나뿐인 시나리오를 보여 줍니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef38600cdb6d4b.jpg)

큐가 하나뿐이면 Producer의 메시지가 모두 이 큐에 기록되므로, 여러 큐를 서로 다른 Broker로 분산시키는 이점을 활용할 수 없습니다. 큐 단위 로드 밸런싱에서는 같은 그룹에서도 하나의 Consumer 인스턴스만 이 큐를 할당받고 다른 인스턴스는 분담할 수 없습니다. 이는 큐 할당 전략의 한계이지, 소비 오프셋을 유지하기 때문에 필연적으로 생기는 문제가 아닙니다. 메시지 단위 로드 밸런싱에서는 그룹 내 여러 Consumer가 단일 큐의 서로 다른 메시지를 분담할 수 있으며, 여러 큐는 저장과 읽기/쓰기 부하를 분산하는 데 여전히 유리합니다.

따라서 정리하면, RocketMQ는 **하나의 Topic에 여러 큐를 설정하고 각 큐가 Consumer Group별 소비 위치를 유지하도록** 하여 **Topic 모드/발행·구독 모드**를 구현했습니다.

## RocketMQ 아키텍처

메시지 모델을 다뤘으니 RocketMQ의 기술 아키텍처를 이해하기가 훨씬 쉬워졌을 것입니다.

RocketMQ의 핵심 컴포넌트는 **NameServer, Broker, Producer, Consumer**이며, 5.0 버전에서는 **Proxy** 컴포넌트도 도입되었습니다.

```mermaid
flowchart TB
    subgraph RocketMQ["RocketMQ 시스템 아키텍처"]
        direction TB
        style RocketMQ fill:#F0F2F5,stroke:#E0E6ED,stroke-width:1.5px

        subgraph Components["핵심 컴포넌트"]
            direction TB
            style Components fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            NS["NameServer<br/>레지스트리"]
            BK["Broker<br/>메시지 저장"]
            PX["Proxy<br/>프록시 계층(5.0+)"]
            PD["Producer<br/>생산자"]
            CM["Consumer<br/>소비자"]
        end

        subgraph Protocol["통신 프로토콜"]
            direction LR
            style Protocol fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            RP["Remoting<br/>전용 프로토콜"]
            GP["gRPC<br/>클라우드 네이티브 프로토콜"]
        end

        subgraph Network["네트워크 계층"]
            style Network fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            NB["Netty<br/>고성능 통신 프레임워크"]
        end
    end

    NS <--> BK
    NS <--> PD
    NS <--> CM
    PD <--> PX
    CM <--> PX
    PX <--> BK
    PD -.->|Remoting 직접 연결| BK
    CM -.->|Remoting 직접 연결| BK
    BK --> NB
    RP --> NB
    GP --> NB

    classDef ns fill:#E99151,color:#fff,rx:10,ry:10
    classDef broker fill:#4CA497,color:#fff,rx:10,ry:10
    classDef proxy fill:#005D7B,color:#fff,rx:10,ry:10
    classDef producer fill:#00838F,color:#fff,rx:10,ry:10
    classDef consumer fill:#7E57C2,color:#fff,rx:10,ry:10
    classDef remoting fill:#FFC107,color:#333,rx:10,ry:10
    classDef grpc fill:#26A69A,color:#fff,rx:10,ry:10
    classDef netty fill:#EF5350,color:#fff,rx:10,ry:10

    class NS ns
    class BK broker
    class PX proxy
    class PD producer
    class CM consumer
    class RP remoting
    class GP grpc
    class NB netty

    linkStyle default stroke-width:1.5px,opacity:0.8
```

### 핵심 컴포넌트 요점

| 컴포넌트       | 기술 요점                                                |
| -------------- | -------------------------------------------------------- |
| **NameServer** | 경량 레지스트리, 노드 간 데이터 동기화 없음              |
| **Broker**     | 메시지 저장 및 전달, 마스터/슬레이브 배포 지원           |
| **Proxy**      | 5.0 신규, 프로토콜 어댑테이션 및 연산 오프로딩(선택 컴포넌트) |
| **Producer**   | 동기, 비동기, 단방향 등 다양한 전송 방식                 |
| **Consumer**   | Push/Pull/Simple 세 가지 소비 모드                       |

### NameServer(레지스트리)

NameServer는 메타데이터 저장을 담당하며 클러스터의 "중추 신경계" 역할을 합니다. 핵심 역할은 Producer와 Consumer에게 라우팅 정보를 제공해 해당 Broker 주소를 찾도록 돕는 것입니다.

**핵심 기능:**

1. **Broker 관리**: Broker는 시작할 때 NameServer에 능동적으로 연결해 메타데이터 정보를 보고합니다.
2. **라우팅 정보 관리**: Producer와 Consumer는 NameServer에서 Broker 라우팅 테이블을 가져옵니다.

**하트비트 메커니즘:**

```mermaid
flowchart LR
    subgraph Heartbeat["하트비트 메커니즘"]
        style Heartbeat fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        direction TB
        BK["Broker"] -->|시작 시| Reg["메타데이터 등록"]
        BK -->|30초마다| HB["하트비트 패킷 전송"]
        HB --> NS["NameServer<br/>라우팅 테이블 갱신"]
        NS -->|10초마다 점검| Check["하트비트 확인<br/>(120초 타임아웃)"]
        Check -->|타임아웃| Down["Broker 다운으로 표시"]
    end

    classDef broker fill:#4CA497,color:#fff,rx:10,ry:10
    classDef ns fill:#E99151,color:#fff,rx:10,ry:10
    classDef check fill:#FFC107,color:#333,rx:10,ry:10
    classDef down fill:#EF5350,color:#fff,rx:10,ry:10
    classDef default fill:#4CA497,color:#fff,rx:10,ry:10

    class BK broker
    class NS ns
    class Check check
    class Down down
    class Reg,HB default

    linkStyle default stroke-width:1.5px,opacity:0.8
```

**메타데이터에 포함되는 내용:**

- Broker의 주소, 이름, BrokerId
- 마스터 노드 주소
- 해당 Broker에 있는 모든 Topic의 큐 설정

### Broker(메시지 저장)

Broker는 메시지의 저장, 전달, 조회와 서비스 고가용성 보장을 담당합니다.

**저장 메커니즘:**

1. **메시지 쓰기**: 메시지를 받으면 CommitLog 파일에 순차적으로 추가(append)합니다.
2. **파일 분할**: 파일이 정해진 크기(기본 1G)를 넘으면 새 파일을 생성합니다.
3. **논리적 분할**: MessageQueue는 논리적 샤드이고, ConsumeQueue는 메시지 인덱스입니다.

**하나의 Topic은 여러 Broker에 분산되고, 하나의 Broker에는 여러 Topic을 설정할 수 있으며, 둘은 다대다 관계입니다**.

어떤 Topic의 메시지 양이 매우 많다면 큐를 여러 개 설정하고(앞에서 동시성 처리 능력 향상을 언급했습니다), **가능한 한 서로 다른 Broker에 분산시켜 특정 Broker의 부담을 줄이는 것**이 좋습니다.

Topic별 메시지 양이 비교적 균등한 경우, 특정 Broker에 큐가 많을수록 그 Broker의 부담이 커집니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef38687488a5a4.jpg)

### Producer(생산자)

**전송 흐름:**

```mermaid
flowchart TB
    subgraph ProducerFlow["Producer 전송 흐름"]
        direction TB
        style ProducerFlow fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px

        P["Producer 시작"] -->|1.장기 연결 수립| NS1["NameServer 연결<br/>라우팅 테이블 획득"]
        NS1 -->|2.큐 선택| LB["로드 밸런싱 알고리즘<br/>MessageQueue 선택"]
        LB -->|3.연결 수립| BK["Broker와 장기 연결 수립"]
        BK -->|4.메시지 전송| MSG["MessageQueue로<br/>메시지 전송"]
    end

    classDef producer fill:#00838F,color:#fff,rx:10,ry:10
    classDef ns fill:#E99151,color:#fff,rx:10,ry:10
    classDef lb fill:#FFC107,color:#333,rx:10,ry:10
    classDef broker fill:#4CA497,color:#fff,rx:10,ry:10
    classDef msg fill:#7E57C2,color:#fff,rx:10,ry:10

    class P producer
    class NS1 ns
    class LB lb
    class BK broker
    class MSG msg

    linkStyle default stroke-width:1.5px,opacity:0.8
```

**세 가지 전송 방식:**

- **단방향 전송(Oneway)**: 전송 후 즉시 반환하며 성공 여부는 신경 쓰지 않습니다.
- **동기 전송(Sync)**: 전송 후 응답을 기다립니다.
- **비동기 전송(Async)**: 전송 후 즉시 반환하고, 콜백 메서드에서 응답을 처리합니다.

### Consumer(소비자)

**소비 흐름:**

```mermaid
flowchart TB
    subgraph ConsumerFlow["Consumer 소비 흐름"]
        direction TB
        style ConsumerFlow fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px

        C["Consumer 시작"] -->|1.장기 연결 수립| NS2["NameServer 연결<br/>라우팅 테이블 획득"]
        NS2 -->|2.연결 수립| BK2["Broker와 연결 수립"]
        BK2 -->|3.메시지 소비| CONS["메시지 소비 시작"]
        CONS -->|4.오프셋 커밋| OFFSET["소비 오프셋 커밋<br/>소비 진행 상황 저장"]
    end

    classDef consumer fill:#7E57C2,color:#fff,rx:10,ry:10
    classDef ns fill:#E99151,color:#fff,rx:10,ry:10
    classDef broker fill:#4CA497,color:#fff,rx:10,ry:10
    classDef consume fill:#00838F,color:#fff,rx:10,ry:10
    classDef offset fill:#FFC107,color:#333,rx:10,ry:10

    class C consumer
    class NS2 ns
    class BK2 broker
    class CONS consume
    class OFFSET offset

    linkStyle default stroke-width:1.5px,opacity:0.8
```

**세 가지 소비 모드:**

- **Pull 모드**: Consumer가 Broker에 능동적으로 Pull 요청을 보냅니다.
- **Push 모드**: 롱 폴링 메커니즘으로, Broker에 메시지가 있을 때만 응답을 반환합니다.
- **무상태 모드(Pop)**: RocketMQ 5.0 신규 기능으로, 서버가 리밸런싱과 오프셋을 관리합니다.

### 네트워크 프로토콜

RocketMQ에서 현재 흔히 쓰이는 접속 방식은 Remoting과 gRPC 두 가지입니다.

| 비교 항목  | Remoting(전통 프로토콜)                  | gRPC(5.x 신규 SDK)                                  |
| ---------- | ---------------------------------------- | --------------------------------------------------- |
| **성숙도** | Java 생태계에서 오래 사용되었고 경로가 짧음 | 다국어 및 클라우드 네이티브 접속에 적합하며, 보통 Proxy를 거쳐 접속 |
| **확장성** | 다국어 접속 시 언어별로 별도 어댑테이션 필요 | 표준 프로토콜 기반으로 클라이언트 생태계와 게이트웨이 거버넌스에 더 유리 |
| **트레이드오프** | 기존 4.x 클라이언트와 내부 고성능 경로에 적합 | 경로에 Proxy가 한 계층 추가되므로 지연과 용량에 추가로 주의해야 함 |

### 네트워크 모듈(Netty 기반)

RocketMQ의 RPC 통신은 Netty를 하위 통신 라이브러리로 사용하며, Reactor 멀티 스레드 모델을 기반으로 심도 있게 확장하고 최적화했습니다.

**스레드 모델 요약:**

- **Reactor 메인 스레드**: 1개, 연결 수신 대기를 담당
- **Reactor 스레드 풀**: 기본 3개, 네트워크 데이터 처리를 담당
- **업무 스레드 풀**: 동적으로 조정되며 CPU 코어 수에 따라 결정

### Proxy(프록시 계층, 5.0 신규)

RocketMQ 5.0은 **Proxy** 컴포넌트를 도입했습니다. 이는 **연산과 저장의 분리** 아키텍처를 핵심적으로 보여 주는 요소입니다. Proxy는 클라이언트와 Broker 사이의 프록시 계층으로서, 클라이언트 프로토콜 어댑테이션, 권한 관리, 소비 관리 등의 연산 로직을 Broker에서 분리해 Broker가 메시지 저장과 고가용성에 더 집중하도록 합니다. 이러한 설계는 클라우드 네이티브 아키텍처에서 매우 중요하며, 연산 계층을 독립적으로 탄력 확장할 수 있게 해 줍니다.

**두 가지 배포 모드:**

| 모드             | 설명                                                      | 적용 시나리오                                              |
| ---------------- | --------------------------------------------------------- | ---------------------------------------------------------- |
| **Local 모드**   | Proxy와 Broker를 같은 프로세스에 배포하며 Proxy 설정만 추가하면 됨 | 구버전에서 매끄럽게 업그레이드하거나 특별한 요구 사항이 없는 경우 |
| **Cluster 모드** | Proxy와 Broker를 각각 독립적으로 배포                     | 탄력 확장이 필요하거나 프로토콜 어댑테이션에 맞춤 요구가 있는 경우 |

**핵심 역할:**

- **프로토콜 어댑테이션**: gRPC 프로토콜 접속을 지원해 다국어 클라이언트가 쉽게 접속할 수 있도록 함
- **연산 오프로딩**: 인증/권한 부여, 소비 관리 등의 연산 로직을 Broker에서 분리해 Broker 부하를 낮춤
- **탄력 확장**: Proxy는 무상태이므로 독립적으로 수평 확장 가능

> **참고**: 5.0 버전에서 신규 SDK(gRPC 프로토콜)를 사용하는 클라이언트는 Proxy를 통해 접속해야 하며, 구버전 SDK(Remoting 프로토콜)는 여전히 Broker에 직접 연결할 수 있습니다.

Proxy의 가치는 단순히 "프록시를 한 겹 더 두는 것"에 그치지 않습니다. 클라우드 네이티브 환경에서는 프로토콜 접속, 인증/권한 부여, 트래픽 거버넌스, 소비 관리 같은 연산 로직을 Broker에서 분리해, Broker가 저장 책임을 더 안정적으로 맡도록 해 줍니다. 그 대가로 경로에 홉이 하나 늘어나므로 Proxy의 수평 확장, 지연, Rate Limiting(요청 제한), 모니터링에 추가로 주의해야 합니다.

### 왜 NameServer가 반드시 필요할까?

먼저 간단한 아키텍처 모델을 보겠습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef386c6d1e8bdb.jpg)

이런 의문이 들 수 있습니다. NameServer는 무엇을 하는 걸까? Producer, Consumer, Broker가 직접 메시지를 생산하고 소비하면 안 될까?

Broker는 고가용성을 보장해야 하는데, 전체 시스템을 Broker 하나로만 유지하면 부담이 매우 큽니다. 그래서 여러 Broker를 사용해 **로드 밸런싱**을 보장해야 합니다. Consumer와 Producer가 여러 Broker에 직접 연결되어 있으면 Broker가 변경될 때 모든 Producer와 Consumer에 영향이 미쳐 결합 문제가 생깁니다. NameServer 레지스트리는 바로 이 문제를 해결하기 위한 것입니다.

**NameServer의 설계 철학:**

NameServer는 **무상태이며 노드 간에 서로 통신하지 않습니다**. 이는 ZooKeeper의 강한 일관성(선출 메커니즘 필요)과 뚜렷하게 대비되며, **극한의 성능과 단순한 아키텍처**를 추구하는 RocketMQ의 설계 철학을 보여 줍니다. 각 Broker는 모든 NameServer와 장기 연결을 유지하며 주기적으로 자신의 정보를 보고하므로, 일부 NameServer 노드가 다운되더라도 전체 클러스터의 가용성에는 영향이 없습니다.

다음은 공식 사이트의 아키텍처 그림입니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef386fa3be1e53.jpg)

앞의 단순화한 아키텍처 그림과 비교하면 주로 세부 사항에서 차이가 있습니다.

첫째, Broker는 **클러스터로 구성되고 마스터/슬레이브 배포까지 합니다**. 메시지가 각 Broker에 분산되어 있으므로 특정 Broker가 다운되면 그 Broker의 메시지 읽기/쓰기가 영향을 받습니다. 그래서 RocketMQ는 `master/slave` 구조를 제공합니다. `slave`가 `master`에서 주기적으로 데이터를 동기화하며(동기 플러시 또는 비동기 플러시), `master`가 다운되면 **`slave`가 소비 서비스를 제공하지만 메시지를 쓸 수는 없습니다**(뒤에서 자세히 설명합니다).

둘째, HA를 보장하기 위해 NameServer도 클러스터로 배포하지만 **탈중앙화** 방식입니다. 즉 마스터 노드가 없으며, NameServer의 모든 노드 사이에 `Info Replicate`가 없다는 것을 그림에서 분명히 알 수 있습니다. RocketMQ에서 **하나의 Broker는 모든 NameServer와 장기 연결을 유지**하고, **30초마다** Broker가 모든 NameServer에 하트비트를 보내며 하트비트에는 자신의 Topic 설정 정보가 담겨 있습니다. NameServer는 **10초마다** 하트비트를 점검하고, 어떤 Broker의 하트비트가 **120초 넘게** 없으면 그 Broker가 다운되었다고 판단합니다.

셋째, Producer가 Broker에 메시지를 보내려면 **먼저 NameServer에서 Broker의 라우팅 정보를 가져와야** 합니다. 그런 다음 **라운드 로빈** 방식으로 각 큐에 데이터를 생산하여 **로드 밸런싱** 효과를 얻습니다.

넷째, Consumer는 NameServer에서 모든 Broker의 라우팅 정보를 가져온 뒤 Broker에 `Pull` 요청을 보내 메시지 데이터를 가져옵니다. Consumer는 두 가지 모드로 시작할 수 있습니다. **브로드캐스트(Broadcast)와 클러스터(Cluster)**입니다. 브로드캐스트 모드에서는 하나의 메시지가 **같은 Consumer Group의 모든 Consumer**에게 전송되고, 클러스터 모드에서는 메시지가 하나의 Consumer에게만 전송됩니다.

## RocketMQ 메시지

### 일반 메시지

일반 메시지는 보통 마이크로서비스 디커플링, 이벤트 기반 아키텍처, 데이터 통합 같은 시나리오에 쓰입니다. 이런 시나리오는 대부분 데이터 전송 채널이 신뢰성 있게 전달하는 능력을 갖추기를 요구하며, 메시지의 처리 시점이나 처리 순서에는 특별한 요구가 없습니다. 온라인 이커머스 거래를 예로 들면, 상류 주문 시스템이 사용자의 주문·결제라는 비즈니스 이벤트를 독립적인 일반 메시지로 만들어 RocketMQ 서버로 보내고, 하류는 필요에 따라 서버에서 메시지를 구독해 로컬 소비 로직대로 하류 작업을 처리합니다. 각 메시지는 서로 독립적이며 연관될 필요가 없습니다. 그 밖에 로그 시스템도 있습니다. 오프라인 로그 수집 시나리오를 예로 들면, 트래킹 컴포넌트로 프런트엔드 애플리케이션의 조작 로그를 수집해 RocketMQ로 전달합니다.

**일반 메시지 라이프사이클**

```mermaid
  flowchart LR
      N1["초기화"] --> N2["소비 대기"] --> N3["소비 중"] --> N4["소비 커밋"] --> N5["메시지 삭제"]

      classDef default fill:#4CA497,color:#fff,rx:10,ry:10
      classDef final fill:#00838F,color:#fff,rx:10,ry:10

      class N1,N2,N3,N4 default
      class N5 final

      linkStyle default stroke-width:1.5px,opacity:0.8
```

- 초기화: 메시지가 Producer에 의해 구성되고 초기화를 마쳐, 서버로 전송되기를 기다리는 상태입니다.
- 소비 대기: 메시지가 서버로 전송되어 Consumer에게 보이며, Consumer가 소비하기를 기다리는 상태입니다.
- 소비 중: 메시지를 Consumer가 가져가 Consumer의 로컬 비즈니스 로직에 따라 처리하는 과정입니다. 이때 서버는 Consumer가 소비를 마치고 소비 결과를 커밋하기를 기다리며, 일정 시간이 지나도 Consumer의 응답이 없으면 RocketMQ는 해당 메시지를 재시도 처리합니다.
- 소비 커밋: Consumer가 소비 처리를 마치고 서버에 소비 결과를 커밋한 상태입니다. 소비에 실패하거나 타임아웃이 발생하면 메시지는 재시도 정책에 따라 다시 전달되며, 최대 재시도 횟수를 넘기면 Dead Letter Queue로 들어갈 수 있습니다. RocketMQ는 어떤 Consumer Group이 소비에 성공했다고 해서 메시지를 즉시 삭제하지 않고, 메시지 보관 메커니즘에 따라 순차적으로 정리합니다. 보관 기간이 만료되거나 저장 공간이 부족해 삭제되기 전까지는 Consumer가 메시지를 되돌려 다시 소비(Replay)할 수 있습니다.
- 메시지 삭제: RocketMQ는 메시지 보관 메커니즘에 따라 가장 오래된 메시지 데이터부터 순차적으로 정리하여 물리 파일에서 메시지를 삭제합니다.

### 예약/지연 메시지

> **참고: 예약 메시지와 지연 메시지는 본질적으로 같습니다. 모두 서버가 메시지에 설정된 예약 시각에 맞춰 특정 시점에 메시지를 Consumer에게 전달해 소비하도록 하는 방식입니다.**

분산 예약 스케줄링 트리거나 작업 타임아웃 처리 같은 시나리오에서는 정확하고 신뢰할 수 있는 예약 이벤트 트리거가 필요합니다. RocketMQ의 예약 메시지를 사용하면 예약 스케줄링 작업의 개발 로직을 단순화하고, 고성능·확장 가능·고신뢰의 예약 트리거 능력을 구현할 수 있습니다.

**대표 시나리오 1: 분산 예약 스케줄링**

분산 예약 스케줄링 시나리오에서는 매일 5시에 파일 정리 실행, 2분마다 메시지 푸시 트리거처럼 다양한 정밀도의 예약 작업을 구현해야 합니다. 데이터베이스에 기반한 전통적인 예약 스케줄링 방식은 분산 환경에서 성능이 낮고 구현이 복잡합니다.

**대표 시나리오 2: 작업 타임아웃 처리**

이커머스 거래 시나리오를 예로 들면, 주문 후 아직 결제하지 않았더라도 바로 주문을 닫아서는 안 되고 일정 시간을 기다린 뒤에 닫아야 합니다. RocketMQ 예약 메시지를 사용하면 타임아웃 작업의 점검과 트리거를 구현할 수 있습니다.

예약 메시지 기반의 타임아웃 작업 처리에는 다음과 같은 장점이 있습니다.

- **더 유연한 정밀도, 낮은 개발 진입 장벽**: 5.x는 더 이상 고정된 지연 레벨에만 의존하지 않고 타임스탬프로 전달 시각을 설정할 수 있습니다. 다만 기본 전달 단위는 여전히 초 단위이므로, 엄밀한 밀리초 단위의 정시 트리거로 이해해서는 안 됩니다.
- **고성능 및 확장성**: 전통적인 데이터베이스 스캔 방식은 비교적 복잡하고 인터페이스를 자주 호출해 스캔해야 하므로 성능 병목이 생기기 쉽습니다. RocketMQ의 예약 메시지는 고동시성과 수평 확장 능력을 갖추고 있습니다.

**예약 시각 설정 원칙**

RocketMQ 예약 메시지에 설정하는 예약 시각은 트리거를 기대하는 시스템 타임스탬프이며, 지연 시간 역시 현재 시스템 시각 이후의 특정 타임스탬프로 변환해야 합니다. 지연 시간의 길이 자체를 넣는 것이 아닙니다.

- **시간 형식**: 밀리초 단위 Unix 타임스탬프
- **예약 시간 최댓값**: 기본 24시간이며 사용자 정의로 변경할 수 없음
- **예약 시각은 반드시 현재 시각 이후로 설정해야** 하며, 그렇지 않으면 예약이 적용되지 않고 서버가 메시지를 즉시 전달합니다

**예시**:

- 예약 메시지: 현재 시스템 시각이 2022-06-09 17:30:00이고 메시지를 19:20:00에 전달하려면 예약 타임스탬프는 1654773600000입니다
- 지연 메시지: 현재 시스템 시각이 2022-06-09 17:30:00이고 1시간 지연 후 전달하려면 예약 타임스탬프는 1654770600000입니다

**4.x 버전과 5.x 버전의 차이**

- **4.x 버전**: 지연 메시지만 지원하며 기본적으로 18개 레벨(1s 5s 10s 30s 1m 2m 3m 4m 5m 6m 7m 8m 9m 10m 20m 30m 1h 2h)로 나뉩니다. 설정 파일에서 사용자 정의 지연 레벨과 시간을 추가할 수도 있습니다.
- **5.x 버전**: 밀리초 단위 Unix 타임스탬프로 전달 시각을 설정할 수 있어, 4.x의 고정 지연 레벨보다 유연합니다. 다만 기본 예약 단위는 1000ms이고 실제 전달은 서버 부하, 저장소 복구 등의 요인에도 영향을 받으므로, 엄밀한 밀리초 단위 정시 트리거로 이해해서는 안 됩니다.

**예약 메시지 라이프사이클**

```mermaid
  flowchart LR
      T1["초기화"] --> T2["예약 중"] --> T3["소비 대기"] --> T4["소비 중"] --> T5["소비 커밋"] --> T6["메시지 삭제"]

      classDef default fill:#E99151,color:#fff,rx:10,ry:10
      classDef final fill:#00838F,color:#fff,rx:10,ry:10

      class T1,T2,T3,T4,T5 default
      class T6 final

      linkStyle default stroke-width:1.5px,opacity:0.8
```

- **초기화**: 메시지가 Producer에 의해 구성되고 초기화를 마쳐, 서버로 전송되기를 기다리는 상태입니다.
- **예약 중**: 메시지가 서버로 전송된 상태입니다. 일반 메시지와 달리 서버는 메시지 인덱스를 바로 만들지 않고, 예약 메시지를 **예약 저장 시스템에 별도로 저장**한 채 예약 시각이 되기를 기다립니다.
- **소비 대기**: 예약 시각이 되면 서버가 메시지를 일반 저장 엔진에 다시 기록하여 하류 Consumer에게 보이게 되고, Consumer가 소비하기를 기다리는 상태입니다.
- **소비 중**: 메시지를 Consumer가 가져가 Consumer의 로컬 비즈니스 로직에 따라 처리하는 과정입니다. 이때 서버는 Consumer가 소비를 마치고 소비 결과를 커밋하기를 기다리며, 일정 시간이 지나도 Consumer의 응답이 없으면 RocketMQ는 해당 메시지를 재시도 처리합니다.
- **소비 커밋**: Consumer가 소비 처리를 마치고 서버에 소비 결과를 커밋한 상태입니다. 소비에 실패하거나 타임아웃이 발생하면 메시지는 재시도 정책에 따라 다시 전달되며, 최대 재시도 횟수를 넘기면 Dead Letter Queue로 들어갈 수 있습니다. RocketMQ는 어떤 Consumer Group이 소비에 성공했다고 해서 메시지를 즉시 삭제하지 않고, 메시지 보관 메커니즘에 따라 순차적으로 정리합니다.
- **메시지 삭제**: Apache RocketMQ는 메시지 보관 메커니즘에 따라 가장 오래된 메시지 데이터부터 순차적으로 정리하여 물리 파일에서 메시지를 삭제합니다.

**사용 제한**

1. **메시지 유형 일관성**: 예약 메시지는 MessageType이 Delay인 Topic 안에서만 사용할 수 있습니다
2. **예약 정밀도 제약**: 예약 시간 파라미터는 밀리초 단위까지 지정할 수 있지만 기본 정밀도는 1000ms(초 단위 정밀도)입니다

**사용 권장 사항**

예약 메시지의 구현 로직은 먼저 예약 저장소에서 트리거를 기다린 뒤, 예약 시각이 되어야 Consumer에게 전달됩니다. 따라서 많은 예약 메시지의 예약 시각을 같은 시점으로 설정하면, 그 시점이 되었을 때 많은 메시지를 동시에 처리해야 하므로 시스템 부담이 과도해져 메시지 분배가 지연되고 예약 정밀도에 영향을 줍니다.

### 순서 메시지

**순서 메시지란?**

순서 메시지는 Apache RocketMQ가 제공하는 고급 메시지 유형으로, Consumer가 메시지를 보낸 순서대로 가져오도록 지원하여 비즈니스 시나리오에서의 순차 처리를 구현합니다.

**적용 시나리오**

순서가 있는 이벤트 처리, 매칭 거래, 데이터 실시간 증분 동기화 같은 시나리오에서는 이기종 시스템 간에 강한 일관성의 상태 동기화를 유지해야 하며, 상류의 이벤트 변경이 순서대로 하류에 전달되어 처리되어야 합니다.

- **매칭 거래**: 증권·주식 거래 매칭 시나리오를 예로 들면, 호가가 같은 주문에는 먼저 호가를 낸 주문이 먼저 체결된다는 원칙을 지켜야 하므로, 주문을 처리하는 하류 시스템은 호가 순서를 엄격히 따라 주문을 처리해야 합니다.
- **데이터 실시간 증분 동기화**: 데이터베이스 변경 증분 동기화 시나리오를 예로 들면, 상류 원본 데이터베이스에서 필요에 따라 추가/삭제/수정 작업을 실행하고 바이너리 작업 로그를 메시지로 삼아 RocketMQ를 통해 하류 검색 시스템으로 전송합니다. 하류 시스템은 메시지 데이터를 순서대로 복원하여 상태 데이터를 순서에 맞게 갱신합니다.

**메시지 순서를 보장하는 방법**

RocketMQ의 메시지 순서성은 **생산 순서성**과 **소비 순서성** 두 부분으로 나뉩니다.

**생산 순서성**

메시지 생산의 순서성을 보장하려면 다음 조건을 충족해야 합니다.

1. **단일 Producer**: 메시지 생산의 순서성은 단일 Producer에서만 지원됩니다
2. **직렬 전송**: Producer가 멀티 스레드로 병렬 전송하면 서로 다른 스레드에서 생성된 메시지 간의 선후 순서를 판단할 수 없습니다

위 조건을 만족하는 Producer가 순서 메시지를 RocketMQ로 보내면, 같은 **메시지 그룹**으로 설정된 메시지는 전송 순서대로 같은 큐에 저장됩니다.

**메시지 그룹(MessageGroup)**

RocketMQ 순서 메시지의 순서 관계는 메시지 그룹(MessageGroup)으로 판정하고 식별하며, 순서 메시지를 보낼 때 각 메시지에 소속 메시지 그룹을 설정해야 합니다.

- **같은 메시지 그룹**의 여러 메시지 사이에는 선입선출 순서 관계가 적용됩니다
- **서로 다른 메시지 그룹** 사이, 그리고 메시지 그룹이 없는 메시지 사이에는 순서성이 적용되지 않습니다

메시지 그룹에 기반한 순서 판정 로직 덕분에 비즈니스 로직에 따라 세밀하게 분할할 수 있으며, 비즈니스상 필요한 부분 순서를 만족하면서 시스템의 병렬도와 처리량을 높일 수 있습니다.

```mermaid
flowchart TB
    subgraph Order["주문 시스템"]
        style Order fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        O1["주문 A<br/>메시지 그룹: orderA"]
        O2["주문 B<br/>메시지 그룹: orderB"]
        O3["주문 C<br/>메시지 그룹: orderC"]
    end

    subgraph Queue["큐"]
        style Queue fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        Q["큐 1<br/>(서로 다른 메시지 그룹을 혼합 저장)"]
    end

    subgraph Storage["저장 순서"]
        style Storage fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        direction LR
        S1["orderA-M1<br/>↓"]
        S2["orderB-M1<br/>↓"]
        S3["orderA-M2<br/>↓"]
        S4["orderC-M1<br/>↓"]
        S5["orderB-M2<br/>↓"]
    end

    O1 --> Q
    O2 --> Q
    O3 --> Q
    Q --> Storage

    classDef orderA fill:#4CA497,color:#fff,rx:10,ry:10
    classDef orderB fill:#E99151,color:#fff,rx:10,ry:10
    classDef orderC fill:#7E57C2,color:#fff,rx:10,ry:10
    classDef queue fill:#00838F,color:#fff,rx:10,ry:10
    classDef storage fill:#FFC107,color:#333,rx:10,ry:10

    class O1 orderA
    class O2 orderB
    class O3 orderC
    class Q queue
    class S1,S2,S3,S4,S5 storage

    linkStyle default stroke-width:1.5px,opacity:0.8
```

**설명**:

- orderA 메시지 그룹의 M1, M2는 순서가 유지됩니다
- orderB 메시지 그룹의 M1, M2는 순서가 유지됩니다
- 서로 다른 메시지 그룹을 같은 큐에 혼합해 저장할 수 있습니다

**소비 순서성**

메시지 소비의 순서성을 보장하려면 다음 조건을 충족해야 합니다.

1. **전달 순서**: RocketMQ는 클라이언트 SDK와 서버 통신 프로토콜을 통해 메시지가 서버 저장 순서대로 전달되도록 보장합니다
2. **제한된 재시도**: 순서 메시지의 전달은 재시도 횟수 제한 범위 안에서만 이루어지며, 최대 재시도 횟수를 넘기면 더 이상 재시도하지 않고 해당 메시지의 소비를 건너뜁니다

**Consumer 유형이 순서 소비에 미치는 영향**

- **PushConsumer**: RocketMQ가 메시지를 저장 순서대로 한 건씩 Consumer에게 전달하도록 보장합니다
- **SimpleConsumer**: Consumer가 한 번에 여러 메시지를 가져올 수 있으므로, 이 경우 메시지 소비의 순서성은 비즈니스 측에서 직접 보장해야 합니다

**생산 순서성과 소비 순서성의 조합**

| 생산 순서                                  | 소비 순서 | 순서성 효과                                               |
| ------------------------------------------ | --------- | --------------------------------------------------------- |
| 메시지 그룹을 설정해 메시지를 순서대로 전송 | 순서 소비 | 메시지 그룹 단위로 메시지 순서를 엄격히 보장              |
| 메시지 그룹을 설정해 메시지를 순서대로 전송 | 동시 소비 | 동시 소비이며 가능한 한 시간 순서대로 처리                |
| 메시지 그룹을 설정하지 않고 메시지를 무순서로 전송 | 순서 소비 | 큐 저장 순서만 보장하며 비즈니스 전송 순서는 보장하지 않음 |
| 메시지 그룹을 설정하지 않고 메시지를 무순서로 전송 | 동시 소비 | 동시 소비이며 가능한 한 시간 순서대로 처리                |

**사용 제한**

1. **메시지 유형 일관성**: 순서 메시지는 MessageType이 FIFO인 Topic 안에서만 사용할 수 있습니다. RocketMQ 5.x에서는 순서 메시지에 MessageGroup을 설정하고 Consumer Group을 순서 전달로 설정해야 하며, 그렇지 않으면 여전히 동시 방식으로 전달될 수 있습니다
2. 순서 메시지의 소비가 실패해 재시도할 때는 메시지 순서를 보장하기 위해 뒤의 메시지를 소비할 수 없으며, 앞의 메시지 소비가 끝나야 처리할 수 있습니다

**사용 권장 사항**

1. **직렬 소비**: 메시지 소비는 직렬로 처리하는 것이 좋으며, 한 번에 여러 메시지를 소비해 순서가 뒤섞이는 일을 피해야 합니다
2. **메시지 그룹을 가능한 한 분산**: 비즈니스를 메시지 그룹 단위로 나누는 것이 좋습니다. 예를 들어 주문 ID나 사용자 ID를 메시지 그룹 키로 쓰면 같은 최종 사용자의 메시지는 순서대로 처리하고, 서로 다른 사용자의 메시지는 순서를 보장할 필요가 없게 할 수 있습니다

### 트랜잭션 메시지

**트랜잭션 메시지란?**

트랜잭션 메시지는 Apache RocketMQ가 제공하는 고급 메시지 유형으로, 분산 환경에서 메시지 생산과 로컬 트랜잭션의 최종 일관성을 보장하도록 지원합니다. 간단히 말해 로컬 트랜잭션(데이터베이스의 DML 작업)과 메시지 전송을 하나의 트랜잭션으로 합치는 것입니다.

**적용 시나리오**

분산 시스템 호출의 특징은 하나의 핵심 비즈니스 로직을 실행하면서 여러 하류 비즈니스를 함께 호출해 처리해야 한다는 점입니다. 핵심 비즈니스와 여러 하류 비즈니스의 실행 결과를 완전히 일치시키는 것이 분산 트랜잭션이 해결해야 할 주요 문제입니다.

이커머스 거래 시나리오를 예로 들면, 사용자가 주문을 결제하는 핵심 작업과 동시에 하류의 물류 배송, 포인트 변경, 장바구니 상태 비우기 등 여러 하위 시스템의 변경이 수반됩니다.

- **메인 분기 주문 시스템 상태 갱신**: 미결제에서 결제 성공으로 변경
- **물류 시스템 상태 추가**: 배송 대기 물류 기록을 추가하고 주문 물류 기록 생성
- **포인트 시스템 상태 변경**: 사용자 포인트를 변경하고 사용자 포인트 테이블 갱신
- **장바구니 시스템 상태 변경**: 장바구니를 비우고 사용자 장바구니 기록 갱신

**전통 방식의 문제**

- **전통적인 XA 트랜잭션 방식**: XA 프로토콜 기반 분산 트랜잭션 시스템은 일관성을 구현할 수 있지만, 다중 분기 환경에서는 리소스 잠금 범위가 넓고 동시성이 낮습니다
- **일반 메시지 기반 방식**: 일반 메시지와 주문 트랜잭션은 일관성을 보장할 수 없어, 메시지 전송은 성공했지만 주문 실행은 실패하거나, 주문 실행은 성공했지만 메시지 전송은 실패하는 상황이 생기기 쉽습니다

**RocketMQ 트랜잭션 메시지 방식**

RocketMQ 트랜잭션 메시지 방식은 고성능, 확장성, 쉬운 비즈니스 개발이라는 장점을 갖추고 있으며 2단계 커밋 능력을 지원합니다. 2단계 커밋과 로컬 트랜잭션을 묶어 **로컬 트랜잭션과 메시지 전송**의 최종 일관성을 구현합니다.

**트랜잭션 메시지 처리 흐름**

```mermaid
flowchart TB
    subgraph Phase1["1단계: 하프 트랜잭션 메시지 전송"]
        direction TB
        style Phase1 fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        M1["Producer가 메시지 구성"] --> M2["서버로 전송"]
        M2 --> M3["서버가 메시지 영속화"]
        M3 --> M4["Ack 확인 반환"]
        M4 --> M5["메시지를<br/>'전달 불가'로 표시<br/>(하프 트랜잭션 메시지)"]
    end

    subgraph Phase2["2단계: 로컬 트랜잭션 실행"]
        direction TB
        style Phase2 fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        L1["Producer가<br/>로컬 트랜잭션 로직 실행 시작"] --> L2{"로컬 트랜잭션<br/>실행 결과"}
        L2 -->|Commit| L3["2차 확인 Commit 제출"]
        L2 -->|Rollback| L4["2차 확인 Rollback 제출"]
        L2 -->|Unknown| L5["트랜잭션 회신 조회 대기"]
    end

    subgraph Phase3["3단계: 트랜잭션 회신 조회 메커니즘"]
        direction TB
        style Phase3 fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        C1["서버가 확인을 받지 못했거나<br/>Unknown을 받음"] --> C2["일정 시간 후<br/>메시지 회신 조회 시작"]
        C2 --> C3["Producer가 로컬 트랜잭션의<br/>최종 상태 확인"]
        C3 --> C4["2차 확인 재제출"]
    end

    subgraph Result["최종 처리"]
        style Result fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        direction TB
        R1["Commit: Consumer에게 메시지 전달"]
        R2["Rollback: 트랜잭션 롤백<br/>메시지 미전달"]
    end

    Phase1 --> Phase2
    L3 --> R1
    L4 --> R2
    L5 --> Phase3
    C4 --> R1

    classDef normal fill:#4CA497,color:#fff,rx:10,ry:10
    classDef decision fill:#E99151,color:#fff,rx:10,ry:10
    classDef result fill:#00838F,color:#fff,rx:10,ry:10

    class M1,M2,M3,M4,M5,L1,C1,C2,C3,C4 normal
    class L2,L3,L4,L5 decision
    class R1,R2 result

    linkStyle default stroke-width:1.5px,opacity:0.8
```

1. Producer가 메시지를 RocketMQ 서버로 전송합니다
2. 서버가 메시지를 성공적으로 영속화한 뒤 Producer에게 Ack를 반환해 메시지 전송이 성공했음을 알립니다. 이때 메시지는 "전달 불가"로 표시되며, 이 상태의 메시지를 **하프 트랜잭션 메시지**라고 합니다
3. Producer가 로컬 트랜잭션 로직을 실행하기 시작합니다
4. Producer가 로컬 트랜잭션 실행 결과에 따라 서버에 2차 확인 결과(Commit 또는 Rollback)를 제출합니다
5. 서버가 2차 확인 결과를 받지 못했거나 받은 결과가 Unknown이면, 일정 시간이 지난 뒤 서버가 메시지 Producer에게 **메시지 회신 조회(Check Back)**를 시작합니다
6. Producer는 회신 조회를 받으면 해당 메시지의 로컬 트랜잭션 실행의 최종 결과를 확인해야 합니다
7. Producer는 확인한 로컬 트랜잭션의 최종 상태에 따라 2차 확인을 다시 제출합니다

**트랜잭션 메시지 라이프사이클**

- **초기화**: 하프 트랜잭션 메시지가 Producer에 의해 구성되고 초기화를 마쳐, 서버로 전송되기를 기다리는 상태
- **트랜잭션 커밋 대기**: 하프 트랜잭션 메시지는 서버로 전송된 뒤 트랜잭션 관련 저장소에 영속화되지만 일반 소비 가능 상태로 바로 들어가지는 않습니다. 2단계의 로컬 트랜잭션이 Commit 또는 Rollback을 반환한 뒤에야 전달 여부가 결정됩니다. 이때 메시지는 하류 Consumer에게 보이지 않습니다
- **메시지 롤백**: 2단계에서 트랜잭션 실행 결과가 명확히 롤백이면 서버는 하프 트랜잭션 메시지를 롤백하고, 해당 트랜잭션 메시지의 흐름은 종료됩니다
- **커밋 후 소비 대기**: 2단계에서 트랜잭션 실행 결과가 명확히 커밋이면 서버는 하프 트랜잭션 메시지를 일반 저장 시스템에 다시 저장하며, 이때 메시지는 하류 Consumer에게 보입니다
- **소비 중**: 메시지를 Consumer가 가져가 Consumer의 로컬 비즈니스 로직에 따라 처리하는 과정
- **소비 커밋**: Consumer가 소비 처리를 마치고 서버에 소비 결과를 커밋한 상태. 소비에 실패하거나 타임아웃이 발생하면 여전히 재시도, Dead Letter, 보상 흐름으로 들어갑니다
- **메시지 삭제**: RocketMQ는 메시지 보관 메커니즘에 따라 가장 오래된 메시지 데이터부터 순차적으로 정리합니다

**사용 제한**

1. **메시지 유형 일관성**: 트랜잭션 메시지는 MessageType이 Transaction인 Topic 안에서만 사용할 수 있습니다
2. **소비 트랜잭션성**: RocketMQ 트랜잭션 메시지는 로컬 메인 분기 트랜잭션과 하류 메시지 전송 트랜잭션의 일관성은 보장하지만, 메시지 소비 결과와 상류 트랜잭션의 일관성은 보장하지 않습니다
3. **중간 상태 가시성**: 트랜잭션 메시지는 최종 일관성 모델이므로, 메시지가 커밋되어 하류 Consumer에서 처리가 끝나기 전까지는 하류 분기와 상류 트랜잭션 사이의 상태가 일치하지 않습니다
4. **트랜잭션 타임아웃 메커니즘**: 트랜잭션 메시지의 라이프사이클에는 타임아웃 메커니즘이 있어, 하프 트랜잭션 메시지를 Producer가 서버로 보낸 뒤 지정한 시간 안에 서버가 커밋 또는 롤백 상태를 확인하지 못하면 메시지는 기본적으로 롤백됩니다
5. **트랜잭션 회신 조회 메커니즘**: 서버는 기본적으로 **60초마다** 확인되지 않은 하프 트랜잭션 메시지에 대해 회신 조회를 시작하며, 하프 트랜잭션 메시지의 기본 최대 타임아웃은 **4시간**이고 타임아웃되면 강제로 롤백됩니다. 구버전이나 일부 클라우드 벤더 구현에서는 최대 회신 조회 횟수 파라미터가 노출될 수도 있으므로, 면접이나 운영 설정에서는 실제 버전에 맞춰 확인해야 합니다.

**사용 권장 사항**

1. **대량의 미결 트랜잭션으로 인한 타임아웃 방지**: Producer는 로컬 트랜잭션이 알 수 없는 결과를 반환하는 것을 가능한 한 피해야 합니다. 트랜잭션 확인이 대량으로 발생하면 시스템 성능이 떨어집니다
2. **"진행 중"인 트랜잭션을 올바르게 처리**: 메시지 회신 조회 시 아직 진행 중인 트랜잭션에는 Rollback이나 Commit 결과를 반환하지 말고 Unknown 상태를 유지해야 합니다
3. **로컬 트랜잭션 상태는 조회 가능해야 함**: 트랜잭션 회신 조회는 Producer가 로컬 트랜잭션의 최종 상태를 조회하는 데 의존하므로, DB에 저장하거나 신뢰할 수 있는 저장소에 기록하는 것이 좋으며 프로세스 메모리에만 두면 안 됩니다.
4. **하류 소비에도 여전히 멱등성 필요**: 트랜잭션 메시지가 해결하는 것은 "로컬 트랜잭션과 메시지 전송"의 일관성이며, Consumer의 비즈니스가 반드시 성공함을 보장하지는 않습니다. 소비 측에도 재시도, 멱등성, 보상 처리가 여전히 필요합니다.

### 메시지 전송 관련

#### 단일 프로세스에서 대량의 Producer를 만드는 것은 권장하지 않음

Apache RocketMQ의 Producer와 Topic은 다대다 관계이며, 같은 Producer가 여러 Topic에 메시지를 보낼 수 있습니다. Producer의 생성과 초기화는 충분한 만큼만, 최대한 재사용한다는 원칙을 따르는 것이 좋습니다. 여러 Topic에 메시지를 보내야 하는 경우에도 Topic마다 Producer를 하나씩 만들 필요가 없습니다.

#### Producer를 자주 생성하고 소멸시키는 것은 권장하지 않음

Apache RocketMQ의 Producer는 재사용 가능한 하위 리소스로, 데이터베이스 커넥션 풀과 비슷합니다. 따라서 메시지를 보낼 때마다 동적으로 Producer를 만들고 전송이 끝나면 소멸시킬 필요가 없습니다. 이렇게 자주 생성하고 소멸시키면 서버에 단기 연결 요청이 대량으로 발생해 시스템 성능에 심각한 영향을 줍니다.

올바른 예시:

```java
Producer p = ProducerBuilder.build();
for (int i =0;i<n;i++){
    Message m= MessageBuilder.build();
    p.send(m);
 }
p.shutdown();
```

## Consumer 유형

### PushConsumer(푸시 모드 Consumer)

**핵심 특징:**

고도로 캡슐화된 Consumer 유형으로, 메시지 소비는 소비 리스너로 감시하고 결과를 반환하기만 하면 됩니다. 메시지 가져오기, 소비 상태 커밋, 소비 재시도는 모두 RocketMQ 클라이언트 SDK가 처리합니다.

**적용 시나리오:**

- 메시지 처리 시간을 예측할 수 있는 경우
- 비동기화나 고급 커스터마이징 요구가 없는 경우
- 빠르게 개발하고 싶은 경우

**사용 예시:**

```java
public static void main(String[] args) throws InterruptedException, MQClientException {
    // Push 모드 Consumer 생성
    DefaultMQPushConsumer consumer = new DefaultMQPushConsumer("CID_JODIE_1");

    // Topic 구독
    consumer.subscribe("TopicTest", "*");

    // 어디서부터 소비를 시작할지 설정
    consumer.setConsumeFromWhere(ConsumeFromWhere.CONSUME_FROM_FIRST_OFFSET);

    // 메시지 리스너 등록
    consumer.registerMessageListener(new MessageListenerConcurrently() {
        @Override
        public ConsumeConcurrentlyStatus consumeMessage(
                List<MessageExt> msgs,
                ConsumeConcurrentlyContext context) {
            System.out.printf("Receive New Messages: %s %n", msgs);
            // 비즈니스 처리 로직
            return ConsumeConcurrentlyStatus.CONSUME_SUCCESS;
        }
    });

    consumer.start();
}
```

**소비 리스너 실행 결과:**

- **소비 성공 반환**: 해당 메시지 처리에 성공했음을 의미하며, 서버는 소비 결과에 따라 소비 진행 상황을 갱신합니다
- **소비 실패 반환**: 해당 메시지 처리에 실패했음을 의미하며, 소비 재시도 로직에 따라 재시도 소비 여부가 결정됩니다
- **예외 발생**: 소비 실패로 처리되며, 소비 재시도 로직에 따라 재시도 소비 여부가 결정됩니다

**사용 시 주의사항:**

PushConsumer로 소비할 때는 다음 방식으로 메시지를 처리해서는 안 됩니다.

1. **잘못된 방식 1**: 메시지 처리가 끝나기 전에 미리 소비 성공 결과를 반환하는 경우입니다. 이때 메시지 소비가 실패해도 RocketMQ 서버는 이를 알 수 없으므로 소비 재시도가 일어나지 않습니다.

2. **잘못된 방식 2**: 소비 리스너 안에서 메시지를 사용자 정의 다른 스레드로 다시 분배하고, 소비 리스너가 소비 결과를 먼저 반환하는 경우입니다. 이때 메시지 소비가 실패해도 RocketMQ 서버는 마찬가지로 알 수 없으므로 소비 재시도가 일어나지 않습니다.

**전통 Remoting SDK의 Push 모드 동작 원리(위의 DefaultMQPushConsumer 예시에 해당):**

1. **로드 밸런싱**: RebalanceService 스레드가 큐 개수와 Consumer 수에 따라 로드 밸런싱을 수행하고, 할당받은 큐의 pullRequest를 pullRequestQueue에 발행합니다
2. **메시지 가져오기**: PullMessageService 스레드가 pullRequestQueue에서 pullRequest를 계속 가져와 Broker에서 메시지를 Pull하고 ProcessQueue에 캐시합니다
3. **메시지 소비**: ConsumeMessageService 스레드가 ProcessQueue에서 메시지를 가져와 리스너를 호출해 비즈니스 로직을 처리합니다
4. **오프셋 커밋**: 소비가 끝나면 소비 오프셋을 자동으로 커밋합니다
5. **흐름 제어 보호**: 가져오기 전에 캐시 임계값(메시지 1000건 또는 100M)을 확인하고, 초과하면 가져오기를 지연시킵니다

### SimpleConsumer

SimpleConsumer는 인터페이스 원자형 Consumer 유형으로, 메시지 가져오기, 소비 상태 커밋, 소비 재시도를 모두 Consumer의 비즈니스 로직이 능동적으로 호출해 수행합니다.

**메시지 비가시 시간(Invisible Time):**

SimpleConsumer의 핵심 메커니즘은 **메시지 비가시 시간**입니다. Consumer가 메시지를 가져온 뒤, 그 메시지는 지정된 비가시 시간 동안 다른 Consumer에게 보이지 않습니다. 비가시 시간 안에 소비를 마치고 ACK를 커밋하면 메시지는 소비 완료로 표시되고, 시간 내에 ACK를 커밋하지 않으면 메시지는 다시 가시 상태가 되어 다른 Consumer가 가져갈 수 있습니다. 이는 PushConsumer의 예약 재시도 큐 메커니즘과 다르며, SimpleConsumer는 비가시 시간을 동적으로 수정하여 더 유연한 재시도 제어를 구현합니다.

공식 사이트의 예시입니다.

```java
// 소비 예시: SimpleConsumer로 일반 메시지를 소비하고, 능동적으로 메시지를 가져와 처리한 뒤 커밋합니다.
ClientServiceProvider provider = ClientServiceProvider.loadService();
String topic = "YourTopic";
FilterExpression filterExpression = new FilterExpression("YourFilterTag", FilterExpressionType.TAG);
SimpleConsumer simpleConsumer = provider.newSimpleConsumerBuilder()
        // Consumer Group 설정
        .setConsumerGroup("YourConsumerGroup")
        // 접속 지점(Endpoint) 설정
        .setClientConfiguration(ClientConfiguration.newBuilder().setEndpoints("YourEndpoint").build())
        // 사전 바인딩된 구독 관계 설정
        .setSubscriptionExpressions(Collections.singletonMap(topic, filterExpression))
        // 서버로부터 메시지를 받을 때의 최대 대기 시간 설정
        .setAwaitDuration(Duration.ofSeconds(1))
        .build();
try {
    // SimpleConsumer는 능동적으로 메시지를 가져와 처리해야 합니다.
    List<MessageView> messageViewList = simpleConsumer.receive(10, Duration.ofSeconds(30));
    messageViewList.forEach(messageView -> {
        System.out.println(messageView);
        // 소비 처리가 끝나면 능동적으로 ACK를 호출해 소비 결과를 커밋해야 합니다.
        try {
            simpleConsumer.ack(messageView);
        } catch (ClientException e) {
            logger.error("Failed to ack message, messageId={}", messageView.getMessageId(), e);
        }
    });
} catch (ClientException e) {
    // 시스템 흐름 제어 등의 이유로 가져오기에 실패하면 메시지 가져오기 요청을 다시 보내야 합니다.
    logger.error("Failed to receive message", e);
}
```

SimpleConsumer는 다음 시나리오에 적합합니다.

- 메시지 처리 시간을 통제할 수 없는 경우: 메시지 처리 시간을 예측할 수 없고 오래 걸리는 메시지 처리가 자주 발생한다면 SimpleConsumer 유형을 사용하는 것이 좋습니다. 소비할 때 메시지의 예상 처리 시간을 직접 지정할 수 있고, 실제 비즈니스에서 예상 처리 시간이 기대와 다르면 인터페이스로 미리 수정할 수도 있습니다.
- 비동기화, 배치 소비 같은 고급 커스터마이징이 필요한 경우: SimpleConsumer는 SDK 내부에 복잡한 스레드 캡슐화가 없어 비즈니스 로직이 자유롭게 커스터마이징할 수 있으므로, 비동기 분배, 배치 소비 같은 고급 커스터마이징 시나리오를 구현할 수 있습니다.
- 소비 속도를 직접 제어해야 하는 경우: SimpleConsumer는 비즈니스 로직이 능동적으로 인터페이스를 호출해 메시지를 가져오므로, 메시지를 가져오는 빈도를 자유롭게 조절해 소비 속도를 직접 제어할 수 있습니다.

**SimpleConsumer 동작 원리:**

1. **능동적 메시지 가져오기**: 비즈니스 측이 receive() 인터페이스를 호출해 능동적으로 메시지를 가져옵니다
2. **비즈니스 처리**: 가져온 메시지는 비즈니스 측이 직접 처리합니다
3. **능동적 ACK 커밋**: 소비 처리가 끝나면 비즈니스 측이 ack() 인터페이스를 능동적으로 호출해 소비 결과를 커밋합니다
4. **높은 제어 가능성**: 비즈니스 측이 메시지 처리 시점과 소비 속도를 완전히 제어할 수 있습니다

### PullConsumer(풀 모드 Consumer)

**핵심 특징:**

Pull 모드에서는 **애플리케이션이 메시지를 가져오는 과정에 깊이 관여하며 제어 가능성이 높습니다**. 언제 메시지를 가져올지, 어떤 위치(offset)부터 가져올지를 스스로 결정할 수 있습니다.

**Push 모드와의 비교:**

| 특성               | Push 모드                       | Pull 모드                      |
| ------------------ | ------------------------------- | ------------------------------ |
| **제어권**         | 클라이언트 SDK가 자동으로 가져옴 | 애플리케이션이 능동적으로 가져옴 |
| **제어 가능성**    | 제어 가능성이 부족함            | 제어 가능성이 높음             |
| **개발 복잡도**    | 단순하며 리스너만 구현하면 됨   | 가져오기 과정을 직접 관리해야 함 |
| **적용 시나리오**  | 메시지 처리를 예측할 수 있는 경우 | 가져오기를 정밀하게 제어해야 하는 경우 |

**사용 예시(DefaultMQPullConsumer):**

```java
@Test
public void testPullConsumer() throws Exception {
    DefaultMQPullConsumer consumer = new DefaultMQPullConsumer("group1_pull");
    consumer.setNamesrvAddr(this.nameServer);
    String topic = "topic1";
    consumer.start();

    // Topic에 대응하는 메시지 큐 가져오기
    Set<MessageQueue> messageQueues = consumer.fetchSubscribeMessageQueues(topic);
    int maxNums = 10; // 한 번에 가져올 메시지의 최대 개수

    while (true) {
        boolean found = false;
        for (MessageQueue messageQueue : messageQueues) {
            // 소비 위치 가져오기
            long offset = consumer.fetchConsumeOffset(messageQueue, false);
            // 메시지 가져오기
            PullResult pullResult = consumer.pull(messageQueue, "tag8", offset, maxNums);

            switch (pullResult.getPullStatus()) {
                case FOUND:
                    found = true;
                    List<MessageExt> msgs = pullResult.getMsgFoundList();
                    System.out.println("메시지 수신, 개수----" + msgs.size());
                    // 메시지 처리
                    for (MessageExt msg : msgs) {
                        System.out.println("메시지 처리——" + msg.getMsgId());
                    }
                    // 소비 위치 갱신
                    long nextOffset = pullResult.getNextBeginOffset();
                    consumer.updateConsumeOffset(messageQueue, nextOffset);
                    break;
                case NO_NEW_MSG:
                    System.out.println("새 메시지 없음");
                    break;
                case NO_MATCHED_MSG:
                    System.out.println("일치하는 메시지 없음");
                    break;
                case OFFSET_ILLEGAL:
                    System.err.println("offset 오류");
                    break;
            }
        }
        if (!found) {
            // 어떤 큐에도 새 메시지가 없으면 잠시 멈춥니다
            TimeUnit.MILLISECONDS.sleep(5000);
        }
    }
}
```

**사용 예시(DefaultLitePullConsumer - 권장):**

```java
DefaultLitePullConsumer litePullConsumer =
        new DefaultLitePullConsumer("lite_pull_consumer_test");
litePullConsumer.setConsumeFromWhere(ConsumeFromWhere.CONSUME_FROM_FIRST_OFFSET);
litePullConsumer.subscribe("TopicTest", "*");
litePullConsumer.start();

try {
    while (running) {
        // 애플리케이션이 poll 메서드를 능동적으로 호출해 메시지를 가져옵니다
        List<MessageExt> messageExts = litePullConsumer.poll();
        System.out.printf("%s%n", messageExts);
    }
} finally {
    litePullConsumer.shutdown();
}
```

**적용 시나리오:**

- **가져오기 시점을 정밀하게 제어해야 하는 경우**: 비즈니스 요구에 따라 언제 메시지를 가져올지 스스로 결정할 수 있습니다
- **소비 속도를 제어해야 하는 경우**: 가져오기 빈도를 유연하게 조절할 수 있습니다
- **배치 소비 시나리오**: 한 번에 많은 메시지를 가져와 배치 처리할 수 있습니다
- **특수한 소비 요구**: 특정 offset부터 소비를 시작해야 하거나 소비를 일시 중지해야 하는 경우 등입니다

**Pull 모드 동작 원리:**

1. **로드 밸런싱**: RebalanceService 스레드가 소비 스냅샷이 변경된 것을 발견하면 메시지 가져오기 스레드를 시작합니다
2. **메시지 가져오기**: PullTaskImpl이 메시지를 가져오면 그 메시지를 consumeRequestCache에 넣습니다
3. **메시지 소비**: 애플리케이션이 poll 메서드를 호출해 consumeRequestCache에서 메시지를 계속 가져와 비즈니스 처리를 합니다

### 세 가지 Consumer 유형 비교

| 비교 항목            | PushConsumer                                                                 | SimpleConsumer                                              | PullConsumer                                              |
| -------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------- |
| 인터페이스 방식      | 리스너 콜백 인터페이스로 소비 결과를 반환하며, Consumer는 리스너 범위 안에서만 소비 로직을 처리할 수 있습니다. | 비즈니스 측이 메시지 처리를 직접 구현하고 능동적으로 인터페이스를 호출해 소비 결과를 반환합니다. | 비즈니스 측이 큐 단위로 직접 메시지를 가져오며, 소비 결과는 선택적으로 커밋할 수 있습니다. |
| 소비 동시성 관리     | SDK가 소비 동시성을 관리합니다.                                              | 비즈니스 측 소비 로직이 소비 스레드를 직접 관리합니다.      | 비즈니스 측 소비 로직이 소비 스레드를 직접 관리합니다.    |
| 로드 밸런싱 단위     | 5.x SDK는 기본적으로 메시지 단위, 초기 버전은 큐 단위                        | 5.x SDK는 기본적으로 메시지 단위                            | 큐 단위. 처리량을 모아 배치로 처리하는 성능은 더 좋지만 불균형이 생기기 쉽습니다 |
| 인터페이스 유연성    | 고도로 캡슐화되어 유연하지 않습니다.                                         | 원자 인터페이스로 유연하게 커스터마이징할 수 있습니다.      | 원자 인터페이스로 유연하게 커스터마이징할 수 있습니다.    |
| 적용 시나리오        | 커스텀 흐름이 없는 비즈니스 메시지 개발 시나리오에 적합합니다.               | 비즈니스 흐름을 고도로 커스터마이징해야 하는 개발 시나리오에 적합합니다. | 스트림 처리 프레임워크 시나리오에서 통합해 사용하는 경우에만 권장합니다 |

**선택 권장 사항:**

- **일반 시나리오**: **PushConsumer**를 우선 사용합니다. 개발이 간단하고 SDK가 가져오기와 커밋을 자동으로 관리합니다
- **메시지 처리 시간을 통제할 수 없는 경우**: **SimpleConsumer**를 사용하면 처리 시간을 직접 지정할 수 있습니다
- **정밀한 제어가 필요한 경우**: **PullConsumer**를 사용하면 가져오기 과정을 완전히 직접 제어할 수 있습니다

**참고**: 운영 환경에서는 같은 ConsumerGroup 아래에서 PullConsumer와 다른 두 가지 Consumer를 섞어 쓰는 것을 엄격히 금지합니다. 그렇지 않으면 메시지 소비에 이상이 생깁니다.

## Consumer Group과 Producer Group

### Producer Group

RocketMQ 5.x의 새 도메인 모델에서 **Producer는 가볍고 익명적인 실행 주체**이므로, 초기 버전처럼 Producer Group(ProducerGroup)을 중점적으로 관리할 필요가 보통 없습니다. 다만 3.x/4.x 클라이언트, Spring 생태계, 호환 모드에서는 여전히 ProducerGroup 설정을 볼 수 있습니다. 마이그레이션할 때 단순히 삭제하지 말고 실제 클라이언트 버전에 맞춰 확인해야 합니다.

### Consumer Group

Consumer Group은 소비 동작이 동일한 여러 Consumer의 로드 밸런싱 그룹입니다. Consumer Group은 구체적인 실체가 아니라 논리적 리소스입니다. Consumer Group을 통해 소비 성능의 수평 확장과 고가용성 재해 복구를 구현합니다.

**Consumer Group의 핵심 역할:**

```mermaid
flowchart TB
    subgraph ConsumerGroup["Consumer Group 개념"]
        direction TB
        style ConsumerGroup fill:#F0F2F5,stroke:#E0E6ED,stroke-width:1.5px

        subgraph Cluster["클러스터 소비 모드(큐 단위 기준)"]
            direction TB
            style Cluster fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            CG["Consumer Group"] --> C1["Consumer 1<br/>큐 1 소비"]
            CG --> C2["Consumer 2<br/>큐 2 소비"]
            CG --> C3["Consumer 3<br/>유휴"]
            Note1["어떤 메시지든<br/>소비 그룹 내<br/>Consumer 하나만 처리하면 됨"]
        end

        subgraph Broadcast["브로드캐스트 소비 모드"]
            direction TB
            style Broadcast fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            BG["Consumer Group"] --> B1["Consumer 1<br/>모든 메시지 소비"]
            BG --> B2["Consumer 2<br/>모든 메시지 소비"]
            BG --> B3["Consumer 3<br/>모든 메시지 소비"]
            Note2["각 메시지를<br/>소비 그룹의<br/>모든 Consumer에게 푸시"]
        end

        %% 최적화: 주석 연결선을 조정하여 서브그래프 간 렌더링 이상 방지
        C1 -.-> Note1
        C2 -.-> Note1
        C3 -.-> Note1
        B1 -.-> Note2
        B2 -.-> Note2
        B3 -.-> Note2
    end

    classDef cg fill:#4CA497,color:#fff,rx:10,ry:10
    classDef consumer fill:#E99151,color:#fff,rx:10,ry:10
    classDef note fill:#00838F,color:#fff,rx:10,ry:10

    class CG,BG cg
    class C1,C2,C3,B1,B2,B3 consumer
    class Note1,Note2 note

    linkStyle default stroke-width:1.5px,opacity:0.8
```

Consumer Group 안에서는 구독 관계, 전달 순서성, 소비 재시도 정책이 모두 동일합니다.

- 구독 관계: Apache RocketMQ는 Consumer Group 단위로 구독 관계를 관리하여 구독 관계의 관리와 추적을 구현합니다.
- 전달 순서성: Apache RocketMQ 서버가 메시지를 Consumer에게 전달해 소비하게 할 때 순서 전달과 동시 전달을 지원하며, 전달 방식은 Consumer Group에서 일괄 설정합니다.
- 소비 재시도 정책: Consumer가 메시지 소비에 실패했을 때의 재시도 정책으로, 재시도 횟수와 Dead Letter Queue 설정 등을 포함합니다.

RocketMQ 서버 5.x 버전: 위의 Consumer 소비 동작은 연관된 Consumer Group에서 일괄 가져오므로, 같은 그룹 안의 모든 Consumer의 소비 동작은 반드시 동일하며 클라이언트가 신경 쓸 필요가 없습니다.

RocketMQ 서버 3.x/4.x 구버전: 위의 소비 로직은 Consumer 클라이언트 인터페이스에서 정의하므로, 같은 그룹의 Consumer들이 동일한 소비 동작을 하도록 Consumer 클라이언트 설정에서 직접 보장해야 합니다. (공식 사이트에서 발췌)

**두 가지 소비 모드 비교:**

| 비교 항목       | 클러스터 소비 모드                                      | 브로드캐스트 소비 모드                              |
| --------------- | ------------------------------------------------------- | --------------------------------------------------- |
| **메시지 소비** | 어떤 메시지든 소비 그룹 내 Consumer 하나만 처리하면 됨  | 각 메시지를 소비 그룹의 모든 Consumer에게 푸시      |
| **스케일 인/아웃** | Consumer 수를 늘리거나 줄여 소비 능력을 높이거나 낮출 수 있음 | Consumer 수를 늘리거나 줄여도 소비 능력이 달라지지 않음 |
| **적용 시나리오** | 소비 능력을 높이고 중복 소비를 피해야 하는 경우         | 모든 Consumer가 메시지를 받아야 하는 경우           |

## 순서 소비와 중복 소비는 어떻게 해결할까?

사실 이런 문제들은 메시지 큐가 가져오는 부작용을 소개할 때 이미 언급했습니다. 즉, 이 문제들은 RocketMQ에만 해당하는 것이 아니라 모든 메시지 미들웨어가 해결해야 하는 문제입니다.

앞서 RocketMQ의 기술 아키텍처를 소개할 때 **고가용성을 어떻게 보장하는지** 이미 보여 드렸습니다. 운영 측면의 구축은 다루지 않으니, 관심이 있다면 공식 사이트의 예제를 따라 직접 RocketMQ 클러스터를 구축해 보세요.

> 사실 Kafka의 아키텍처는 RocketMQ와 대체로 비슷합니다. 다만 초기 Kafka는 메타데이터 관리를 ZooKeeper에 의존했고, Kafka의 **파티션**은 RocketMQ의 **큐**에 해당합니다. 그 밖의 사소한 차이점은 뒤에서 언급하겠습니다.
>
> 보충: 초기 Kafka는 메타데이터 관리를 ZooKeeper에 의존했지만 새 버전에서는 KRaft 모드가 도입되었습니다. 여기서 비교하는 것은 "파티션/큐로 병렬성을 높인다"는 아키텍처 아이디어이므로, Kafka가 반드시 ZooKeeper에 의존한다고 단순하게 생각해서는 안 됩니다.

### 순서 소비

위의 기술 아키텍처 소개에서 **RocketMQ는 Topic 수준에서는 순서가 없고, 큐 수준에서만 순서가 보장된다**는 것을 이미 알았습니다.

여기서 두 가지 개념이 또 나옵니다. **일반 순서**와 **엄격한 순서**입니다.

일반 순서란 Consumer가 **같은 소비 큐를 통해 받은 메시지는 순서가 있지만**, 서로 다른 메시지 큐에서 받은 메시지는 순서가 없을 수 있다는 뜻입니다. 일반 순서 메시지는 Broker가 **재시작되는 상황에서(짧은 시간 동안) 메시지 순서를 보장하지 않습니다**.

엄격한 순서란 Consumer가 받는 **모든 메시지**가 순서를 가진다는 뜻입니다. 엄격한 순서 메시지는 **예외 상황에서도 메시지의 순서를 보장합니다**.

하지만 엄격한 순서는 좋아 보여도 구현하려면 막대한 대가를 치러야 합니다. 엄격한 순서 모드를 사용하면 Broker 클러스터에서 한 대라도 사용할 수 없을 때 클러스터 전체를 사용할 수 없게 됩니다. 그러면 무슨 소용이 있을까요? 현재 주요 사용처는 `binlog` 동기화 정도입니다.

일반적으로 `MQ`는 짧은 순서 뒤섞임을 허용할 수 있으므로 일반 순서 모드를 사용하는 것을 권장합니다.

그럼 이제 **일반 순서 모드**를 쓴다고 합시다. 위에서 배웠듯이 Producer가 메시지를 생산할 때는 (로드 밸런싱 전략에 따라) 라운드 로빈으로 같은 Topic의 서로 다른 메시지 큐에 메시지를 보냅니다. 그런데 같은 주문의 생성, 결제, 배송 메시지가 있다면, 라운드 로빈 전략에서는 **이 세 메시지가 서로 다른 큐로 전송**됩니다. 서로 다른 큐에 있으면 RocketMQ가 제공하는 큐 단위 순서 특성으로 메시지 순서를 보장할 수 없습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef3874585e096e.jpg)

그렇다면 어떻게 해결할까요?

사실 아주 간단합니다. 같은 의미 단위(여기서는 같은 주문)의 메시지를 같은 큐에 넣기만 하면 됩니다. 그러려면 **해시 모듈러 방식**으로 같은 주문이 같은 큐에 들어가도록 하면 됩니다.

**4.x 버전: MessageQueueSelector 사용**

RocketMQ 4.x 버전에서는 `MessageQueueSelector`를 상속해 사용자 정의 큐 선택 로직을 구현합니다.

```java
SendResult sendResult = producer.send(msg, new MessageQueueSelector() {
    @Override
    public MessageQueue select(List<MessageQueue> mqs, Message msg, Object arg) {
        // 주문 ID 같은 비즈니스 키로 큐 인덱스 계산
        Long orderId = (Long) arg;
        int index = Math.floorMod(Long.hashCode(orderId), mqs.size());
        return mqs.get(index);
    }
}, orderId);
```

**5.x 버전: 메시지 그룹(MessageGroup) 사용**

RocketMQ 5.x 버전에는 **메시지 그룹** 개념이 도입되어, 메시지 그룹을 설정하면 같은 그룹 안의 메시지 순서를 보장할 수 있습니다.

```java
Message message = messageBuilder.setTopic("topic")
        .setTag("messageTag")
        // 순서 메시지의 정렬 그룹 설정
        .setMessageGroup("fifoGroup001")  // 예: 주문 ID를 메시지 그룹으로 사용
        .setBody("messageBody".getBytes())
        .build();
```

**큐 선택 알고리즘**

RocketMQ는 두 가지 큐 선택 알고리즘을 구현하고 있습니다.

- **라운드 로빈 알고리즘**(기본값): 메시지에 지정된 topic의 큐들에 차례대로 메시지를 보내 메시지가 고르게 분포되도록 합니다
- **최소 전달 지연 알고리즘**: 메시지를 전달할 때마다 전달 지연을 집계하고, 큐를 선택할 때 메시지 지연이 작은 큐를 우선 선택합니다

```java
// 최소 전달 지연 알고리즘 활성화
producer.setSendLatencyFaultEnable(true);
```

### 특수한 경우 처리

#### 전송 예외

큐를 선택한 뒤에는 Broker와 연결을 맺고 네트워크 요청으로 메시지를 Broker에 보내는데, Broker가 죽었거나 네트워크 변동으로 전송이 타임아웃되면 RocketMQ가 재시도를 수행합니다.

다른 Broker의 메시지 큐를 다시 선택해 전송하며, 기본 재시도 횟수는 2회이고 직접 설정할 수 있습니다.

```java
producer.setRetryTimesWhenSendFailed(5);
```

#### 메시지가 너무 큰 경우

여기서는 두 가지 제한을 구분해야 합니다. 클라이언트는 메시지 본문이 특정 임계값을 넘으면 압축하도록 설정할 수 있으며(예를 들어 Java 4.x 클라이언트의 일반적인 기본값은 4KB), RocketMQ 5.x 공식 파라미터에서 기본 최대 메시지 본문 크기는 4MB이고 이 크기에는 압축 후의 추가 효과가 포함되지 않습니다. 큰 파일을 메시지 본문에 바로 넣는 것은 권장하지 않으며, 보통 파일은 오브젝트 스토리지나 파일 시스템에 두고 MQ에는 비즈니스 ID와 파일 주소만 전달합니다.

### 중복 소비

RocketMQ도 대부분의 메시지 큐와 마찬가지로 엔지니어링 측면에서 보통 **At-least-once 전달**로 설계합니다. 소비 실패, 타임아웃, 클라이언트 재시작, 네트워크 흔들림 등이 발생하면 같은 비즈니스 메시지가 다시 전달될 수 있습니다. 따라서 중복 소비를 해결하는 핵심 아이디어는 두 글자, **멱등성**입니다. 프로그래밍에서 *멱등* 연산의 특징은 몇 번을 실행하든 한 번 실행한 것과 영향이 같다는 것입니다. 예를 들어 주문의 포인트를 처리하는 시스템이 있어서, 메시지가 올 때마다 해당 주문을 생성한 사용자의 포인트에 해당 값을 더해 준다고 합시다. 그런데 어느 날 메시지 큐가 주문 시스템 FrancisQ의 주문 정보를 보냈고, 그 요구 사항은 FrancisQ의 포인트에 500을 더하는 것이었습니다. 포인트 시스템은 FrancisQ의 주문 정보를 받아 처리를 마친 뒤 메시지 큐에 처리 성공 응답을 반환하는 순간 네트워크 변동이 생겼고(물론 Broker가 예기치 않게 재시작되는 등 여러 경우가 있습니다), 이 응답이 전달되지 못했습니다.

그러면 메시지 큐는 포인트 시스템의 응답을 받지 못했으니 이 메시지를 재전송하려 하지 않을까요? 문제가 여기서 생깁니다. 메시지를 다시 보내면 FrancisQ의 계정에 또 500 포인트가 더해질 수도 있습니다.

그래서 Consumer에 **멱등성**을 구현해야 합니다. 즉 같은 메시지에 대한 처리 결과가 몇 번을 실행해도 변하지 않게 해야 합니다.

그렇다면 비즈니스에 멱등성을 어떻게 구현할까요? 이는 구체적인 비즈니스와 결합해서 생각해야 합니다. Redis의 `SETNX`는 단기 중복 제거나 약한 멱등성 제어에 쓸 수 있지만, 모든 시나리오의 유일한 근거로 삼아서는 안 됩니다. 주문, 결제, 재고처럼 강한 일관성이 필요한 시나리오에서는 **데이터베이스 유니크 키, 멱등성 테이블, 비즈니스 상태 머신**을 최후의 보루로 쓰는 것을 더 권장하며, 이렇게 해야 중복 메시지가 중복 쓰기나 중복 차감을 일으키지 않습니다.

하지만 가장 중요한 것은 **특정 시나리오에 맞는 특정 해결책을 사용하는 것**입니다. 메시지 소비가 절대 중복되어서는 안 되는지, 중복 소비를 감수할 수 있는지를 파악한 뒤 강한 검증 방식과 약한 검증 방식 중에서 선택해야 합니다. 어쨌든 컴퓨터 과학 분야에 은탄환이라고 할 만한 기술은 거의 없으니까요.

RocketMQ 소비 측 멱등성은 메시지 ID에만 의존하지 말고 비즈니스 유니크 키를 기준으로 설계하는 것이 좋습니다. 예를 들어 주문 결제 메시지는 결제 번호나 주문 번호를 유니크 키로 쓰고, 재고 차감 메시지는 비즈니스 일련번호를 유니크 키로 씁니다. 그러면 메시지 재시도, 보상, 재전달이 있더라도 비즈니스 유니크 키가 바뀌지 않는 한 중복 쓰기를 막을 수 있습니다.

인터넷 업계 전반에서 멱등성은 메시지 큐의 중복 소비 문제에만 적용되는 것이 아니며, 이러한 멱등성 구현 방법은 **다른 시나리오에서 중복 요청이나 중복 호출 문제를 해결하는 데도** 똑같이 적용됩니다. 예를 들어 HTTP 서비스를 멱등하게 설계하면 **프런트엔드나 앱의 폼 데이터 중복 제출 문제를 해결**할 수 있고, 마이크로서비스를 멱등하게 설계하면 RPC 프레임워크의 자동 재시도로 인한 **중복 호출 문제**를 해결할 수 있습니다.

## RocketMQ는 분산 트랜잭션을 어떻게 구현할까?

분산 트랜잭션을 어떻게 설명할 수 있을까요? 트랜잭션은 다들 아시죠? **모두 실행되거나 모두 실행되지 않는 것**입니다. 같은 시스템 안에서는 트랜잭션을 쉽게 구현할 수 있지만, 분산 아키텍처에서는 많은 서비스가 서로 다른 시스템에 배포되어 있고 서로 다른 서비스 사이에 호출이 필요합니다. 예를 들어 주문을 하고 포인트를 적립하는 경우, 분산 트랜잭션을 보장하지 못하면 A 시스템에서는 주문이 되었는데 B 시스템에서 포인트 적립이 실패하거나, A 시스템에서는 주문이 되지 않았는데 B 시스템에서는 포인트가 적립되는 일이 생길 수 있습니다. 전자는 사용자에게 불친절하고 후자는 사업자에게 불리하므로, 어느 쪽도 원하지 않는 상황입니다.

그렇다면 이 문제는 어떻게 해결할까요?

요즘 흔히 쓰이는 분산 트랜잭션 구현으로는 2PC, TCC, 트랜잭션 메시지(half 메시지 메커니즘)가 있습니다. 각 구현에는 저마다 적합한 시나리오가 있지만 각자의 문제도 있으며, **어느 것도 완벽한 해결책은 아닙니다**.

RocketMQ에서는 **트랜잭션 메시지와 트랜잭션 회신 조회 메커니즘**으로 분산 트랜잭션 문제를 해결합니다. 그림을 그려 보았으니 그림과 함께 이해해 보세요.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef38798d7a987f.png)

**트랜잭션 메시지 처리 흐름 상세**

1. **하프 트랜잭션 메시지 전송**: Producer가 메시지를 RocketMQ 서버로 전송합니다
2. **서버 확인**: 서버가 메시지를 성공적으로 영속화한 뒤 Producer에게 Ack를 반환해 메시지 전송이 성공했음을 알립니다. 이때 메시지는 "전달 불가"로 표시되며, 이 상태의 메시지를 **하프 트랜잭션 메시지**라고 합니다
3. **로컬 트랜잭션 실행**: Producer가 로컬 트랜잭션 로직을 실행하기 시작합니다
4. **2차 확인 제출**: Producer가 로컬 트랜잭션 실행 결과에 따라 서버에 2차 확인 결과(Commit 또는 Rollback)를 제출합니다
5. **트랜잭션 회신 조회**: 서버가 2차 확인 결과를 받지 못했거나 받은 결과가 Unknown이면, 일정 시간이 지난 뒤 서버가 메시지 Producer에게 **메시지 회신 조회**를 시작합니다
6. **로컬 트랜잭션 확인**: Producer는 회신 조회를 받으면 해당 메시지의 로컬 트랜잭션 실행의 최종 결과를 확인해야 합니다
7. **확인 재제출**: Producer는 확인한 로컬 트랜잭션의 최종 상태에 따라 2차 확인을 다시 제출합니다

첫 번째 단계에서 보내는 half 메시지는 **트랜잭션이 커밋되기 전에는 Consumer에게 이 메시지가 보이지 않는다**는 뜻입니다.

> 그렇다면 메시지를 기록하면서도 사용자에게는 보이지 않게 하려면 어떻게 할까요? RocketMQ 트랜잭션 메시지의 방식은 이렇습니다. 메시지가 half 메시지이면 원래 메시지의 Topic과 메시지 소비 큐를 백업한 다음 **Topic을 변경**하여 RMQ_SYS_TRANS_HALF_TOPIC으로 바꿉니다. Consumer Group이 이 Topic을 구독하지 않으므로 소비 측에서는 half 유형의 메시지를 소비할 수 없습니다. **그다음 RocketMQ가 예약 작업을 시작해 Topic이 RMQ_SYS_TRANS_HALF_TOPIC인 곳에서 메시지를 가져와 소비**하고, Producer Group을 기준으로 서비스 제공자 하나를 골라 트랜잭션 상태 회신 조회 요청을 보내며, 트랜잭션 상태에 따라 메시지를 커밋할지 롤백할지 결정합니다.

5번 단계부터의 **트랜잭션 회신 조회 메커니즘**이 없다고 생각해 보세요. 네트워크 변동으로 4번 단계의 전송이 실패하면, MQ가 이 메시지를 Consumer가 소비하게 해야 하는지 알 수 없는 문제가 생깁니다. RocketMQ에서는 위의 트랜잭션 회신 조회로 이를 해결하고, Kafka에서는 보통 예외를 던져서 사용자가 직접 해결하도록 합니다.

또 주의할 점은, `MQ Server`가 시스템 B를 가리키는 동작은 이미 시스템 A와 무관하다는 것입니다. 즉 메시지 큐에서의 분산 트랜잭션은 **로컬 트랜잭션과 메시지 큐에 메시지를 저장하는 것이 같은 트랜잭션**이라는 뜻입니다. 그래서 트랜잭션의 **최종 일관성**이 생깁니다. 전체 과정이 비동기이므로 **각 시스템은 자기 몫의 트랜잭션만 보장하면 됩니다**.

실무에서 마주치는 문제: 트랜잭션 메시지는 로컬 트랜잭션의 성공 여부를 감시하는 트랜잭션 리스너가 필요한데, 트랜잭션 리스너 인터페이스는 한 번만 구현할 수 있습니다. 즉 모든 트랜잭션 메시지의 로컬 트랜잭션을 하나의 인터페이스 메서드에 작성해야 하므로 결합도와 타입 분기가 대량으로 생기게 됩니다. 이를 피하려면 함수형 Function 인터페이스로 전체 비즈니스 과정을 감싸 파라미터로 리스너의 인터페이스 메서드에 전달하고, Function의 apply() 메서드를 호출해 비즈니스를 실행하면 트랜잭션도 apply() 메서드 안에서 실행됩니다. 이렇게 하면 리스너와 비즈니스가 디커플링되어 실제 운영 환경에서도 실행 가능한 구조가 됩니다.

또한 트랜잭션 회신 조회 시 Redis만 조회해서는 안 됩니다. 트랜잭션의 최종 상태는 로컬 트랜잭션과 같은 DB에서 함께 커밋된 트랜잭션 테이블이나 비즈니스 테이블의 상태를 기준으로 해야 하며, Redis는 기껏해야 캐시나 조회 가속용 사본일 뿐입니다. 아래 예시에서 Redis 방식을 남겨 둔 것은 아이디어를 보여 주기 위해서이며, 운영 환경에서는 로컬 트랜잭션 상태를 신뢰할 수 있는 저장소에 기록하고 비즈니스 유니크 키나 데이터베이스 제약 조건으로 소비 측 멱등성을 보장해야 합니다.

1. 사용자 조회 기록 추가 요구 사항을 시뮬레이션

```java
@PostMapping("/add")
@ApiOperation("사용자 조회 기록 추가")
public Result<TransactionSendResult> add(Long userId, Long forecastLogId) {

        // 함수형 프로그래밍: 조회 기록을 DB에 저장
        Function<String, Boolean> function = transactionId -> viewHistoryHandler.addViewHistory(transactionId, userId, forecastLogId);

        Map<String, Long> hashMap = new HashMap<>();
        hashMap.put("userId", userId);
        hashMap.put("forecastLogId", forecastLogId);
        String jsonString = JSON.toJSONString(hashMap);

        // 트랜잭션 메시지 전송; 로컬 트랜잭션 작업을 Function 인터페이스로 받아 메서드에 파라미터로 전달
        TransactionSendResult transactionSendResult = mqProducerService.sendTransactionMessage(jsonString, MQDestination.TAG_ADD_VIEW_HISTORY, function);
        return Result.success(transactionSendResult);
}
```

2. 트랜잭션 메시지를 전송하는 메서드

```java
/**
 * 트랜잭션 메시지 전송
 *
 * @param msgBody
 * @param tag
 * @param function
 * @return
 */
public TransactionSendResult sendTransactionMessage(String msgBody, String tag, Function<String, Boolean> function) {
    // 메시지 본문 구성
    Message<String> message = buildMessage(msgBody);

    // 메시지 전달 정보 구성
    String destination = buildDestination(tag);

    TransactionSendResult result = rocketMQTemplate.sendMessageInTransaction(destination, message, function);
    return result;
}
```

3. Producer 메시지 리스너. 이 리스너는 하나의 클래스만 구현할 수 있습니다

```java
@Slf4j
@RocketMQTransactionListener
public class TransactionMsgListener implements RocketMQLocalTransactionListener {

    @Autowired
    private RedisService redisService; // 예시용 캐시이며, 운영 환경에서는 트랜잭션 상태의 유일한 출처로 쓰지 말 것

    /**
     * 로컬 트랜잭션 실행(메시지 전송이 성공했을 때 실행됨)
     *
     * @param message
     * @param o
     * @return commit or rollback or unknown
     */
    @Override
    public RocketMQLocalTransactionState executeLocalTransaction(Message message, Object o) {

        // 1. 트랜잭션 ID 가져오기
        String transactionId = null;
        try {
            transactionId = message.getHeaders().get("rocketmq_TRANSACTION_ID").toString();
            // 2. 전달된 함수 객체가 null인지 확인하고, null이면 실행할 비즈니스가 없으므로 메시지를 바로 폐기
            if (o == null) {
                // ROLLBACK 상태를 반환한 메시지는 폐기됨
                log.info("트랜잭션 메시지 롤백, 처리할 비즈니스 없음 transactionId={}", transactionId);
                return RocketMQLocalTransactionState.ROLLBACK;
            }
            // Object o를 Function 객체로 변환
            Function<String, Boolean> function = (Function<String, Boolean>) o;
            // 비즈니스 실행. 트랜잭션도 function.apply 안에서 실행됨
            Boolean apply = function.apply(transactionId);
            if (apply) {
                log.info("트랜잭션 커밋, 메시지 정상 처리 transactionId={}", transactionId);
                // COMMIT 상태를 반환한 메시지는 Consumer가 즉시 소비할 수 있음
                return RocketMQLocalTransactionState.COMMIT;
            }
        } catch (Exception e) {
            log.info("예외 발생, ROLLBACK 반환 transactionId={}", transactionId);
            return RocketMQLocalTransactionState.ROLLBACK;
        }
        return RocketMQLocalTransactionState.ROLLBACK;
    }

    /**
     * 트랜잭션 회신 조회 메커니즘, 로컬 트랜잭션의 상태를 확인
     *
     * @param message
     * @return
     */
    @Override
    public RocketMQLocalTransactionState checkLocalTransaction(Message message) {

        String transactionId = message.getHeaders().get("rocketmq_TRANSACTION_ID").toString();

        // 예시에서는 Redis를 조회하지만, 운영 환경에서는 로컬 트랜잭션 테이블이나 비즈니스 테이블의 최종 상태를 조회하는 것이 좋음
        MqTransaction mqTransaction = redisService.getCacheObject("mqTransaction:" + transactionId);
        if (Objects.isNull(mqTransaction)) {
            return RocketMQLocalTransactionState.ROLLBACK;
        }
        return RocketMQLocalTransactionState.COMMIT;
    }
}
```

4. 시뮬레이션한 비즈니스 시나리오. 여기의 메서드는 반드시 별도 클래스로 분리해야 합니다. 호출하는 쪽과 호출되는 쪽이 같은 클래스에 있으면 트랜잭션이 적용되지 않는 문제가 발생합니다.

```java
@Component
public class ViewHistoryHandler {

    @Autowired
    private IViewHistoryService viewHistoryService;

    @Autowired
    private IMqTransactionService mqTransactionService;

    @Autowired
    private RedisService redisService; // 예시용 캐시이며, 트랜잭션 상태는 여전히 DB를 기준으로 해야 함

    /**
     * 조회 기록을 DB에 저장
     *
     * @param transactionId
     * @param userId
     * @param forecastLogId
     * @return
     */
    @Transactional
    public Boolean addViewHistory(String transactionId, Long userId, Long forecastLogId) {
        // 조회 기록 구성
        ViewHistory viewHistory = new ViewHistory();
        viewHistory.setUserId(userId);
        viewHistory.setForecastLogId(forecastLogId);
        viewHistory.setCreateTime(LocalDateTime.now());
        boolean save = viewHistoryService.save(viewHistory);

        // 로컬 트랜잭션 정보
        MqTransaction mqTransaction = new MqTransaction();
        mqTransaction.setTransactionId(transactionId);
        mqTransaction.setCreateTime(new Date());
        mqTransaction.setStatus(MqTransaction.StatusEnum.VALID.getStatus());

        // 트랜잭션 상태는 로컬 비즈니스 데이터와 같은 트랜잭션 안에서 저장해야 함
        mqTransactionService.save(mqTransaction);

        // Redis는 캐시 사본으로만 쓸 수 있으며, 트랜잭션 상태의 유일한 출처가 되어서는 안 됨
        redisService.setCacheObject("mqTransaction:" + transactionId, mqTransaction, 4L, TimeUnit.HOURS);

        // 주석을 해제하면 예외를 시뮬레이션하여 트랜잭션이 롤백됨
        // int i = 10 / 0;

        return save;
    }
}
```

5. 메시지 소비 및 멱등성 처리

```java
@Service
@RocketMQMessageListener(topic = MQDestination.TOPIC, selectorExpression = MQDestination.TAG_ADD_VIEW_HISTORY, consumerGroup = MQDestination.TAG_ADD_VIEW_HISTORY)
public class ConsumerAddViewHistory implements RocketMQListener<Message> {
    // 메시지가 감지되면 이 메서드가 실행됨
    @Override
    public void onMessage(Message message) {
        // 멱등성 검사
        String transactionId = message.getTransactionId();

        // 예시에서는 Redis를 조회하지만, 강한 일관성이 필요한 시나리오에서는 비즈니스 유니크 키, 멱등성 테이블, DB 제약 조건으로 보완하는 것이 좋음
        MqTransaction mqTransaction = redisService.getCacheObject("mqTransaction:" + transactionId);

        // 트랜잭션 기록이 없음
        if (Objects.isNull(mqTransaction)) {
            return;
        }

        // 이미 소비됨
        if (Objects.equals(mqTransaction.getStatus(), MqTransaction.StatusEnum.CONSUMED.getStatus())) {
            return;
        }

        String msg = new String(message.getBody());
        Map<String, Long> map = JSON.parseObject(msg, new TypeReference<HashMap<String, Long>>() {
        });
        Long userId = map.get("userId");
        Long forecastLogId = map.get("forecastLogId");

        // 하류 비즈니스 처리
        // TODO 사용자 선호도 기록, 사용자 프로필 갱신

        // TODO '증권 예측 기사'의 조회수를 갱신하고 기사의 노출 순위를 다시 계산

        // 상태를 소비 완료로 갱신
        mqTransaction.setUpdateTime(new Date());
        mqTransaction.setStatus(MqTransaction.StatusEnum.CONSUMED.getStatus());
        redisService.setCacheObject("mqTransaction:" + transactionId, mqTransaction, 4L, TimeUnit.HOURS);
        log.info("메시지 감지: msg={}", JSON.toJSONString(map));
    }
}
```

## 메시지 적체 문제는 어떻게 해결할까?

앞에서 메시지 큐의 매우 중요한 기능으로 **Peak Shaving(피크 완화)**을 언급했습니다. 그런데 피크가 너무 커서 메시지가 큐에 적체되면 어떻게 해야 할까요?

사실 이 문제는 일반화할 수 있습니다. 메시지 적체가 생기는 근본 원인은 두 가지뿐이기 때문입니다. Producer가 너무 빠르게 생산하거나 Consumer가 너무 느리게 소비하는 것입니다.

여러 각도에서 이 문제를 생각해 볼 수 있습니다. 트래픽이 피크에 이르렀을 때 원인이 Producer의 과도한 생산 속도라면 **Rate Limiting(요청 제한)과 서비스 저하(Fallback)** 같은 방법을 쓸 수 있고, 물론 Consumer 인스턴스를 여러 개 늘려 수평 확장으로 소비 능력을 높여 생산 급증에 맞출 수도 있습니다. Consumer의 소비가 너무 느리다면 먼저 **Consumer에서 소비 오류가 대량으로 발생하고 있는지** 확인하거나, 로그를 찍어 어느 스레드가 멈췄는지, 락 리소스가 해제되지 않는 등의 문제가 있는지 살펴볼 수 있습니다.

> Consumer 인스턴스를 늘리면 보통 소비 능력 부족으로 인한 적체를 완화할 수 있지만, 큐를 늘릴 필요가 있는지는 로드 밸런싱 전략과 현재 큐 수에 따라 달라집니다.
>
> **참고**: 전통 Remoting SDK의 큐 단위 로드 밸런싱에서는 **같은 그룹 안에서 하나의 큐가 하나의 Consumer 인스턴스에만 할당**됩니다. 확장 후의 Consumer 수가 할당 가능한 큐 수를 넘을 때만, 일부 Consumer가 소비할 큐를 받지 못하는 상황이 생깁니다.
>
> RocketMQ 5.x의 PushConsumer와 SimpleConsumer는 기본적으로 **메시지 단위 로드 밸런싱 전략**을 사용하므로, 같은 Consumer Group의 여러 Consumer가 메시지 단위로 같은 큐의 메시지를 함께 소비할 수 있습니다. 따라서 Consumer 수가 큐 수보다 많아도 소비 병렬도를 높일 수 있습니다. PullConsumer는 여전히 큐 단위이므로 확장할 때 큐 수에 계속 주의해야 합니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef387d939ab66d.jpg)

운영 환경에서 메시지 적체를 점검할 때는 다음 순서를 따를 수 있습니다.

1. **먼저 적체 범위 확인**: 단일 Topic인지, 단일 큐인지, 아니면 Broker 전체에 적체가 있는지 확인합니다.
2. **생산 속도와 소비 속도 확인**: 생산이 급증했다면 Rate Limiting(요청 제한)이나 Peak Shaving(피크 완화)을 적용하고, 소비가 떨어졌다면 Consumer를 점검합니다.
3. **Consumer 소요 시간 확인**: 느린 SQL, 외부 API, 락 경합, 스레드 풀, 배치 크기를 중점적으로 봅니다.
4. **큐와 Consumer의 매칭 관계 확인**: 4.x와 PullConsumer는 큐 수가 동시성을 제한하고 있지 않은지 살펴보고, 5.x PushConsumer/SimpleConsumer는 메시지 단위 로드 밸런싱 전략도 함께 살펴봅니다.
5. **임시 확장과 보상 수행**: 필요하면 Consumer를 임시로 확장하고, 큐를 늘리고, Topic을 분리하며, 과거 적체분은 배치 처리 작업으로 천천히 따라잡습니다.

"Consumer를 늘리는 것"만 보지 마세요. 단일 큐 순서 소비가 막혀 있거나 비즈니스 처리 자체가 매우 느리다면, Consumer를 늘려도 눈에 띄게 개선되지 않습니다.

## 회귀 소비(Replay)란?

회귀 소비란 Consumer가 이미 성공적으로 소비한 메시지를 비즈니스 요구로 인해 다시 소비해야 하는 것을 말합니다. RocketMQ에서는 Broker가 Consumer에게 메시지를 성공적으로 전달한 후에도 **메시지를 계속 보관해야** 합니다. 그리고 재소비는 보통 시간 기준으로 이루어집니다. 예를 들어 Consumer 시스템 장애로 인해 복구 후 1시간 전의 데이터부터 다시 소비해야 한다면, Broker는 시간 기준으로 소비 진행 상황을 되돌릴 수 있는 메커니즘을 제공해야 합니다. RocketMQ는 시간 기준 회귀 소비를 지원하며 시간 정밀도는 밀리초 단위입니다.

## RocketMQ는 어떻게 고성능 읽기/쓰기를 보장할까?

### 전통적인 IO 방식

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/31699457085_.pic.jpg)

전통적인 IO 읽기/쓰기는 사실 read + write 작업이며, 전체 과정은 다음 단계로 나뉩니다.

- 사용자가 read() 메서드를 호출해 데이터를 읽기 시작하며, 이때 사용자 모드에서 커널 모드로 컨텍스트 전환이 한 번 일어납니다. 그림의 전환 1입니다
- 디스크 데이터를 DMA로 커널 버퍼에 복사합니다
- 커널 버퍼의 데이터를 사용자 버퍼로 복사하며, 이렇게 해야 사용자(즉 우리가 작성한 코드)가 파일 데이터를 얻을 수 있습니다
- read() 메서드가 반환되며, 이때 커널 모드에서 사용자 모드로 전환됩니다. 그림의 전환 2입니다
- 데이터를 얻은 뒤 write() 메서드를 호출할 수 있으며, 이때 컨텍스트가 사용자 모드에서 커널 모드로 전환됩니다. 그림의 전환 3입니다
- CPU가 사용자 버퍼의 데이터를 Socket 버퍼로 복사합니다
- Socket 버퍼의 데이터를 네트워크 카드로 복사합니다
- write() 메서드가 반환되고, 컨텍스트가 다시 커널 모드에서 사용자 모드로 전환됩니다. 그림의 전환 4입니다

전체 과정에서 4번의 컨텍스트 전환과 4번의 데이터 복사가 일어나며, 이는 고동시성 시나리오에서 읽기/쓰기 성능에 심각한 영향을 주기 때문에 Zero-Copy 기술이 도입되었습니다.

### Zero-Copy 기술

#### mmap

mmap(memory map)은 메모리 맵 파일 방식으로, 파일이나 다른 객체를 프로세스의 주소 공간에 매핑하여 파일의 디스크 주소와 프로세스 가상 주소 공간의 일정 구간 가상 주소 사이에 일대일 대응 관계를 구현합니다.

간단히 말해 커널 버퍼와 애플리케이션 버퍼를 공유하여, 읽기 버퍼에서 사용자 버퍼로의 CPU 복사를 한 번 줄이는 것입니다. 이에 따라 위 구조도는 다음과 같이 바뀝니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/41699457086_.pic.jpg)

mmap 기반 IO 읽기/쓰기는 사실 mmap + write 작업이 되며, 전통 IO의 read 작업을 mmap으로 대체한 것입니다.

사용자가 mmap을 호출하면 커널은 주로 파일과 프로세스 가상 주소 공간 사이의 매핑 관계를 만들 뿐이며, 이 단계에서 파일 전체 내용을 메모리로 복사하지는 않습니다. 매핑된 영역에 실제로 접근할 때 해당 페이지가 아직 Page Cache에 없으면 그때 페이지 폴트가 발생하고 디스크 데이터가 메모리로 로드됩니다. 이후 사용자가 write를 호출하면 여전히 데이터를 커널 버퍼에서 Socket 버퍼로 써야 합니다.

4번의 컨텍스트 전환과 3번의 IO 복사가 일어나며, Java에서의 구현은 다음과 같습니다.

```java
FileChannel fileChannel = new RandomAccessFile("test.txt", "rw").getChannel();
MappedByteBuffer mappedByteBuffer = fileChannel.map(FileChannel.MapMode.READ_WRITE, 0, fileChannel.size());
```

#### sendfile

sendfile()도 mmap()처럼 CPU 복사를 한 번 줄이며, 동시에 컨텍스트 전환도 두 번 줄입니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/51699457087_.pic.jpg)

그림과 같이 사용자가 sendfile()을 호출할 때 전환 1이 일어나고, 이후 데이터가 DMA로 커널 버퍼에 복사된 뒤 커널이 데이터를 Socket 관련 버퍼로 보내 마지막으로 네트워크 카드에 기록하며, sendfile()이 반환되면서 전환 2가 일어납니다. 운영체제와 네트워크 카드 성능에 따라 구체적인 복사 횟수는 달라질 수 있지만, 핵심 이점은 사용자 모드와 커널 모드 사이의 데이터 복사와 컨텍스트 전환을 줄이는 것입니다. Java도 이에 대응하는 API를 제공합니다.

```java
FileChannel channel = FileChannel.open(Paths.get("./test.txt"), StandardOpenOption.WRITE, StandardOpenOption.CREATE);
// transferTo 메서드를 호출해 대상으로 데이터를 전송
channel.transferTo(position, len, target);
```

위 코드에는 파일의 읽기/쓰기 작업이 없고 파일 데이터를 target 대상 버퍼로 바로 전송합니다. 즉 sendfile은 파일의 구체적인 데이터를 알 수 없습니다. 하지만 mmap은 다릅니다. mmap은 커널 버퍼의 데이터를 수정할 수 있습니다. 파일 내용을 수정한 뒤 전송해야 한다면 mmap만 이를 만족할 수 있습니다.

위 소개를 통해 얻는 결론은, Zero-Copy 기술을 기반으로 하면 CPU 복사와 컨텍스트 전환을 줄여 파일 읽기/쓰기와 네트워크 전송 효율을 높일 수 있다는 것입니다.

RocketMQ가 빠른 이유는 mmap 때문만이 아닙니다. 더 중요한 것은 CommitLog의 순차 추가 쓰기, Page Cache, ConsumeQueue의 고정 길이 인덱스, 그리고 플러시와 복제 전략 사이의 트레이드오프입니다. mmap은 주로 파일 읽기/쓰기 경로에서의 추가 복사와 시스템 콜 비용을 줄여 주며, 그중 중요한 한 요소입니다.

## RocketMQ의 플러시(디스크 쓰기) 메커니즘

RocketMQ의 아키텍처와 설계 원리를 알아봤으니, 이제 몇 가지 핵심 문제를 살펴보겠습니다.

- Topic의 **큐는 어떤 형태로 존재할까요?**
- **큐 안의 메시지는 어떻게 저장되고 영속화될까요?**
- **동기 플러시**와 **비동기 플러시**란 무엇이며, 영속화에 어떤 영향을 줄까요?

### 동기 플러시와 비동기 플러시

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef387fba311cda-20230814005009889.jpg)

위 그림과 같이 동기 플러시에서는 플러시 성공 ACK를 기다려야 합니다. 동기 플러시는 `MQ` 메시지 신뢰성 측면에서 좋은 보장 수단이지만 **성능에 큰 영향**을 주므로, 일반적으로 금융 같은 특정 비즈니스 시나리오에 적합합니다.

반면 비동기 플러시는 보통 스레드를 하나 시작해 비동기로 플러시를 실행합니다. 메시지 플러시를 백그라운드 비동기 스레드가 커밋하는 방식으로 처리하여 **읽기/쓰기 지연을 낮추고** `MQ`의 성능과 처리량을 높이므로, 인증번호 발송처럼 메시지 보장 요구 수준이 그리 높지 않은 비즈니스 시나리오에 적합합니다.

일반적으로 **비동기 플러시는 Broker가 예기치 않게 다운될 때만 일부 데이터가 유실됩니다**. Broker 파라미터 `FlushDiskType`을 설정해 플러시 전략(ASYNC_FLUSH 또는 SYNC_FLUSH)을 조정할 수 있습니다.

### 동기 복제와 비동기 복제

위의 동기 플러시와 비동기 플러시는 단일 노드 수준의 이야기이고, 동기 복제와 비동기 복제는 주로 `Broker` 마스터/슬레이브 모드에서 마스터 노드가 클라이언트에 메시지 결과를 반환할 때 슬레이브 노드와 동기화해야 하는지를 말합니다.

- 동기 복제: "동기 이중 쓰기"라고도 하며, **메시지가 마스터와 슬레이브 노드에 동기적으로 이중 기록되어야만 쓰기 성공을 반환**합니다.
- 비동기 복제: **메시지가 마스터 노드에 기록되면 바로 쓰기 성공을 반환**합니다.

하지만 완벽한 방안이 있는 일은 많지 않습니다. 메시지를 기록하는 노드가 많을수록 메시지 신뢰성은 더 잘 보장되지만 그만큼 성능은 떨어지므로, 개발자가 특정 비즈니스 시나리오에 맞게 적절한 마스터/슬레이브 복제 방식을 선택해야 합니다.

그렇다면 **비동기 복제도 비동기 플러시처럼 메시지 신뢰성에 영향을 줄까요?**

답은 영향을 준다는 것입니다. 플러시 전략은 메시지가 로컬 디스크에 기록되는지를 결정하고, 복제 전략은 메시지가 복제본에 동기화되었는지를 결정합니다. 비동기 복제에서는 마스터 노드가 성공을 반환할 때 메시지가 아직 슬레이브 노드에 복제되지 않았을 수 있으며, 이때 마스터 노드가 다운되고 데이터를 복구할 수 없다면 슬레이브 노드에 해당 메시지가 없을 수 있습니다. 따라서 더 높은 신뢰성이 필요할 때는 보통 동기 플러시 + 동기 복제를 선택하거나 DLedger 같은 과반수 복제 방식을 사용합니다.

예를 들어 비동기 복제를 쓰면 마스터 노드가 이미 Producer에게 성공을 반환했지만 일부 메시지는 아직 슬레이브 노드로 동기화되지 못했을 수 있습니다. 마스터 노드가 잠시 사용 불가였다가 복구되면 계속 복제를 이어 맞출 수 있지만, 마스터 노드의 데이터가 유실되거나 되돌릴 수 없는 장애가 발생하면 슬레이브 노드에는 이 메시지가 영영 없을 수 있습니다. 여기서 영향을 받는 것은 가용성만이 아니라 신뢰성도 포함됩니다.

단일 마스터/슬레이브 아키텍처에서는 마스터 노드가 하나 죽으면 시스템 전체가 더 이상 메시지를 생산할 수 없습니다. 그럼 이 가용성 문제는 해결할 수 있을까요? **멀티 마스터/슬레이브 아키텍처로 해결할 수 있습니다**. 처음의 아키텍처 그림에서 각 Topic은 서로 다른 Broker에 분산되어 있습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef38687488a5asadasfg4.jpg)

하지만 이런 복제 방식은 **엄격한 순서**를 보장할 수 없다는 문제도 가져옵니다. 앞에서 메시지 순서를 보장하는 방법으로, 같은 의미의 메시지를 같은 큐에 보내고 Topic 아래의 큐를 이용해 순서를 보장한다고 했습니다. 만약 마스터 노드 A가 주문 A의 일련의 메시지를 담당하는데 그 노드가 죽으면, 다른 노드가 마스터 노드 A를 대체할 수 없습니다. 아무 노드에나 어떤 메시지든 저장할 수 있게 한다면 순서성은 말할 수 없게 됩니다.

RocketMQ에서는 이 문제를 DLedger로 해결합니다. DLedger는 메시지를 기록할 때 **적어도 과반수 노드에 메시지가 복제된 뒤에야** 클라이언트에 쓰기 성공을 반환하도록 요구하며, 선출을 통해 마스터 노드를 동적으로 전환하는 것을 지원합니다.

> DLedger도 완벽한 방안은 아닙니다. 선출 과정에서는 서비스를 제공할 수 없고, 노드를 세 개 이상 써야 하며, 과반수 노드가 동시에 죽으면 가용성을 보장할 수 없고, 메시지를 과반수 노드에 복제하도록 요구하는 효율은 단순 비동기 복제와는 여전히 차이가 있습니다.

### 저장 메커니즘

여기까지 플러시와 복제 문제는 해결되었습니다.

이제 **큐는 어떤 형태로 존재하는지, 큐 안의 메시지는 어떻게 저장되고 영속화되는지**를 논의합니다. 이는 RocketMQ의 저장 구조 설계와 관련이 있습니다. 먼저 RocketMQ 메시지 저장 아키텍처의 세 가지 핵심 요소인 CommitLog, ConsumeQueue, IndexFile을 소개합니다.

**저장 아키텍처의 세 가지 컴포넌트:**

- **CommitLog**: **메시지 본문과 메타데이터의 저장 주체**로, Producer가 기록한 메시지 본문 내용을 저장하며 메시지 내용은 고정 길이가 아닙니다. 파일 하나의 크기는 기본 **1G**이고, 파일 이름은 20자리이며 왼쪽을 0으로 채우고 나머지는 시작 오프셋입니다. 예를 들어 00000000000000000000은 첫 번째 파일이며 시작 오프셋은 0입니다. 첫 번째 파일이 가득 차면 두 번째 파일은 00000000001073741824이고 시작 오프셋은 1073741824이며, 이런 식으로 이어집니다. 메시지는 주로 **로그 파일에 순차적으로 기록**되며, 파일이 가득 차면 다음 파일에 기록합니다.
- **ConsumeQueue**: 지정된 Topic 아래 특정 MessageQueue의 물리 인덱스 파일로, **도입 목적은 주로 메시지 소비 성능을 높이는 것**입니다. RocketMQ는 Topic 기반의 구독 모델이므로, CommitLog 파일을 순회하며 Topic과 큐로 메시지를 검색하는 것은 매우 비효율적입니다. ConsumeQueue는 메시지의 CommitLog 내 **시작 물리 오프셋 offset**, 메시지 크기 size, 메시지 Tag의 HashCode 값을 저장합니다. ConsumeQueue 폴더의 구성 방식은 topic/queue/file의 3계층 구조이며, 구체적인 저장 경로는 `$HOME/store/consumequeue/{topic}/{queueId}/{fileName}`입니다. ConsumeQueue 파일은 고정 길이로 설계되어 각 엔트리는 총 **20바이트**(8바이트 commitlog 물리 오프셋 + 4바이트 메시지 길이 + 8바이트 tag hashcode)이고, 파일 하나는 **30만 개의 엔트리**로 구성되어 ConsumeQueue 파일 하나의 크기는 약 **5.72M**입니다.
- **IndexFile**: 인덱스 파일로, key나 시간 구간으로 메시지를 조회하는 방법을 제공합니다.

정리하면 전체 메시지 저장 구조에서 가장 핵심은 `CommitLog`와 ConsumeQueue입니다. MessageQueue는 Topic 아래의 논리 큐이고, ConsumeQueue는 이 논리 큐에 대응하는 물리 인덱스 파일이므로 둘을 완전히 같은 것으로 보아서는 안 됩니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef3884c02acc72.png)

RocketMQ는 **혼합형 저장 구조**를 채택하고 있습니다. 즉 Broker 인스턴스 하나 안의 모든 큐가 하나의 로그 데이터 파일(CommitLog)을 공유해 메시지를 저장합니다. 반면 Kafka는 파티션(Partition)마다 독립된 저장 파일을 할당합니다.

RocketMQ가 이렇게 한 이유는 **데이터 쓰기 효율을 높이기 위해서**입니다. Topic을 구분하지 않으면 **묶음(batch)** 메시지를 순차 쓰기할 가능성이 더 커집니다. 하지만 메시지를 읽을 때 CommitLog 파일 전체를 순회하면 효율이 매우 낮다는 문제도 생깁니다.

그래서 RocketMQ는 각 큐의 인덱스 파일로 ConsumeQueue를 사용해 **메시지 읽기 효율을 높입니다**. 큐 내 메시지 순번으로 인덱스의 전역 위치(인덱스 순번 × 인덱스 고정 길이 20)를 바로 계산하고, 그 인덱스를 직접 읽은 뒤, 인덱스에 기록된 메시지의 전역 위치로 메시지를 찾을 수 있습니다.

아키텍처 그림과 함께 저장 구조를 이해해 보겠습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/16ef388763c25c62.jpg)

> 위 설명이 이해되지 않았다면 아래의 흐름 분석을 꼭 주의 깊게 읽어 보세요!

먼저 그림 맨 위에서 `ConsumeQueue`를 어떤 MessageQueue의 인덱스 파일로 이해할 수 있으며, 메시지 본문 자체가 아닙니다.

그림의 맨 왼쪽에서 빨간 사각형은 기록된 메시지를, 점선 사각형은 기록을 기다리는 메시지를 나타냅니다. 왼쪽의 Producer가 메시지를 보낼 때 Topic, `QueueId`, 구체적인 메시지 내용을 지정하지만, Broker에서는 메시지 유형을 구분하지 않고 **전부 CommitLog에 순차적으로 저장**합니다. Producer가 지정한 Topic과 `QueueId`에 따라, 이 메시지의 CommitLog 내 오프셋(offset), 메시지 크기, tag의 해시 값을 해당 ConsumeQueue 인덱스 파일에 저장합니다.

각 큐에는 `ConsumeOffset`, 즉 각 Consumer Group의 소비 위치가 저장되어 있어, Consumer가 메시지를 가져와 소비할 때는 `ConsumeOffset`을 기준으로 다음에 소비되지 않은 메시지를 가져오기만 하면 됩니다.

이것이 RocketMQ 저장 아키텍처의 핵심 원리입니다.

마지막으로 생각해 볼 문제를 하나 남깁니다. **CommitLog 파일은 왜 고정된 크기로 설계했을까요?** 힌트: **메모리 맵 메커니즘(mmap)**과 관련이 있습니다.

## 정리

이 글은 RocketMQ의 핵심 지식을 체계적으로 소개했으며, 핵심 내용은 다음과 같습니다.

**메시지 큐의 핵심 가치**

- **비동기**: 시스템 응답 속도를 높이고, 비핵심 흐름은 비동기로 처리
- **디커플링**: 시스템 간 결합도를 낮추고, 발행/구독 모델로 느슨한 결합 구현
- **Peak Shaving(피크 완화)**: 순간적인 트래픽 부담을 완화하고 하류 시스템이 무너지지 않도록 보호

**RocketMQ 아키텍처 요점**

| 컴포넌트       | 핵심 역할                                                  |
| -------------- | ---------------------------------------------------------- |
| **NameServer** | 무상태 레지스트리, 노드끼리 통신하지 않으며 단순함과 효율을 추구 |
| **Broker**     | 메시지 저장 및 전달, 마스터/슬레이브 아키텍처와 DLedger 모드 지원 |
| **Proxy**      | 5.0 신규, 연산과 저장 분리, gRPC 프로토콜 지원             |
| **Producer**   | 메시지 생산자, 동기·비동기·단방향 전송 지원                |
| **Consumer**   | 메시지 소비자, Push, Pull, Simple 세 가지 모드 지원        |

**메시지 유형 비교**

| 메시지 유형       | 적용 시나리오                      | 핵심 특성                            |
| ----------------- | ---------------------------------- | ------------------------------------ |
| **일반 메시지**   | 마이크로서비스 디커플링, 이벤트 기반 | 순서 요구 없음, 메시지끼리 서로 독립 |
| **순서 메시지**   | 주문 처리, 데이터 동기화           | 같은 메시지 그룹 안에서 엄격히 순서 보장 |
| **예약 메시지**   | 지연 작업, 타임아웃 처리           | 5.x는 타임스탬프로 전달 시각 설정 지원 |
| **트랜잭션 메시지** | 분산 트랜잭션                    | 하프 메시지 메커니즘 + 트랜잭션 회신 조회 |

**5.x 버전의 핵심 업그레이드**

- **메시지 단위 로드 밸런싱**: 5.x PushConsumer/SimpleConsumer가 기본으로 사용하며, 큐 단위 부하 불균형을 완화
- **연산과 저장의 분리**: Proxy 컴포넌트가 프로토콜 어댑테이션과 연산 로직을 맡고, Broker는 저장에 집중
- **예약 메시지 강화**: 고정 지연 레벨에만 제한되지 않고 밀리초 단위 타임스탬프로 전달 시각을 설정할 수 있으며, 기본 단위는 초
- **gRPC 다국어 SDK**: 다국어 클라이언트 접속 비용을 낮추며 클라우드 네이티브와 멀티 프로토콜 시나리오에 더 적합

**고성능 설계**

- **순차 쓰기**: CommitLog는 순차 쓰기를 사용해 디스크 순차 IO의 고성능을 충분히 활용
- **Zero-Copy**: mmap, Page Cache 등의 메커니즘을 결합해 데이터 복사와 시스템 콜 비용을 줄임
- **인덱스 설계**: ConsumeQueue를 메시지 인덱스로 사용해 CommitLog 순회를 방지

**신뢰성 보장**

- **플러시 전략**: 동기 플러시는 로컬 영속화 신뢰성을 높이고, 비동기 플러시는 성능을 높임
- **마스터/슬레이브 복제**: 동기 복제는 복제본의 신뢰성을 높이고, 비동기 복제는 처리량을 높이지만 아직 복제되지 않은 메시지가 유실될 수 있음
- **DLedger**: Raft 프로토콜 기반으로 자동 마스터/슬레이브 전환을 구현해 고가용성을 높임
