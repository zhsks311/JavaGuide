---
title: RabbitMQ 자주 묻는 질문 정리
description: RabbitMQ 면접 질문과 지식 포인트 정리입니다. AMQP 프로토콜, Exchange 타입(Direct/Topic/Fanout), 메시지 확인 메커니즘, Dead Letter Queue, 지연 큐, 우선순위 큐, Quorum Queue, Streams 등을 다룹니다.
category: 고성능
tag:
  - 메시지 큐
head:
  - - meta
    - name: keywords
      content: RabbitMQ,AMQP 프로토콜,Exchange,메시지 확인,Dead Letter Queue,지연 큐,우선순위 큐,RabbitMQ 클러스터,메시지 큐 면접
---

이제 RabbitMQ를 "Exchange + Queue"라는 옛 답안만으로 준비해서는 안 됩니다. RabbitMQ 4.0에서는 미러 큐가 제거되었습니다. 복제와 고가용성이 필요하다면 주로 Quorum Queue를 보고, 로그형 저장, 이력 리플레이, 대량 적체가 필요하다면 그때 Streams를 검토합니다.

이 글은 RabbitMQ 4.x 최신 버전을 중심으로 소개하되, 3.x 기존 클러스터에서 여전히 마주칠 수 있는 미러 큐 문제도 함께 남겨 두었습니다. 핵심은 네 가지입니다. AMQP 모델이 어떻게 동작하는지, Exchange가 어떻게 라우팅하는지, 메시지 신뢰성을 어떻게 보장하는지, 그리고 Classic Queue, Quorum Queue, Streams 중 무엇을 선택해야 하는지입니다.

## RabbitMQ란 무엇인가요?

RabbitMQ는 Erlang으로 작성된 오픈소스 메시지 미들웨어로, 가장 많이 쓰는 프로토콜은 AMQP 0-9-1이며 AMQP 1.0, MQTT, STOMP 등의 프로토콜도 지원합니다.

시스템에서 Broker 역할을 합니다. 생산자가 메시지를 Exchange로 보내면, Exchange가 바인딩 규칙에 따라 메시지를 큐로 라우팅하고, 소비자가 큐에서 메시지를 가져갑니다. RabbitMQ의 강점은 주로 라우팅 능력, 확인 메커니즘, 플러그인 체계, 다국어 클라이언트 생태계에서 나타납니다.

## RabbitMQ의 특징

- **신뢰성**: 메시지 영속화, 소비자 수동 Ack, Publisher Confirms, Dead Letter Exchange 등의 메커니즘을 지원합니다.
- **유연한 라우팅**: 메시지가 먼저 Exchange로 들어가고, Exchange가 라우팅 키와 바인딩 관계에 따라 큐로 전달합니다. 일반적인 라우팅은 내장 Exchange로 충분하며, 복잡한 시나리오에서는 여러 Exchange를 조합하거나 플러그인을 사용할 수도 있습니다.
- **확장성**: 여러 RabbitMQ 노드가 클러스터를 구성할 수 있으며, 큐의 복제본 기능은 큐 타입에 따라 결정되므로 "클러스터"라는 두 글자만 봐서는 안 됩니다.
- **고가용성**: Quorum Queue는 Raft 프로토콜로 데이터를 복제합니다. Streams도 복제형 데이터 구조이며 로그와 리플레이 시나리오에 더 적합합니다.
- **다양한 프로토콜**: RabbitMQ는 AMQP 프로토콜을 네이티브로 지원할 뿐 아니라 STOMP, MQTT 등 여러 메시지 미들웨어 프로토콜도 지원합니다.
- **다국어 클라이언트**: RabbitMQ는 Java, Python, Ruby, PHP, C#, JavaScript 등 거의 모든 주요 언어를 지원합니다.
- **관리 UI**: Management UI에서 큐, 연결, Channel, Exchange, 노드 상태, 주요 런타임 지표를 볼 수 있습니다.
- **플러그인 메커니즘**: RabbitMQ는 플러그인으로 MQTT, STOMP, Prometheus 모니터링 등의 기능을 확장합니다.

## RabbitMQ의 중요한 개념에는 무엇이 있나요?

RabbitMQ는 전체적으로 생산자-소비자 모델이며, 주로 메시지를 수신, 저장, 전달하는 일을 맡습니다. 메시지 전달 과정을 이렇게 상상해 볼 수 있습니다. 우체국에 소포를 맡기면 우체국이 이를 보관했다가 최종적으로 집배원을 통해 수신자의 손에 전달합니다. RabbitMQ는 우체국, 우편함, 집배원으로 이루어진 시스템과 같습니다. 컴퓨터 용어로 보면 RabbitMQ 모델은 스위치(Exchange) 모델에 더 가깝습니다.

RabbitMQ의 전체 모델 아키텍처는 다음과 같습니다.

![RabbitMQ 4.0 핵심 아키텍처와 메시지 라이프사이클 흐름도](../../images/oss/github/javaguide/high-performance/rabbitmq/rabbitmq-core-architecture-and-message-lifecycle-flow.png)

주요 객체를 하나씩 살펴보겠습니다.

### Producer(생산자)와 Consumer(소비자)

- **Producer(생산자)**: 메시지를 생산하는 쪽(우편물 발송자)
- **Consumer(소비자)**: 메시지를 소비하는 쪽(우편물 수신자)

메시지는 보통 두 부분으로 구성됩니다. **메시지 헤더**(또는 레이블 Label)와 **메시지 본문**입니다. 메시지 본문은 **payload**라고도 하며 불투명(opaque)합니다. 반면 메시지 헤더는 선택적 속성들로 이루어지며, routing-key(라우팅 키), priority(다른 메시지 대비 우선순위), delivery-mode(이 메시지에 영속 저장이 필요할 수 있음을 나타냄) 등이 포함됩니다. 생산자가 메시지를 RabbitMQ에 넘기면, RabbitMQ는 메시지 헤더에 따라 관심 있는 Consumer(소비자)에게 메시지를 보냅니다.

### Exchange(교환기)

RabbitMQ에서 메시지는 **Queue(메시지 큐)** 로 직접 전달되지 않고, 중간에 반드시 **Exchange(교환기)** 계층을 거칩니다. **Exchange(교환기)** 가 메시지를 해당 **Queue(메시지 큐)** 로 분배합니다.

**Exchange(교환기)** 는 생산자가 보낸 메시지를 받아 하나 이상의 큐로 라우팅합니다. 라우팅할 곳이 없으면 메시지가 생산자에게 반환될 수도, 대체 Exchange(Alternate Exchange)로 들어갈 수도, 그냥 버려질 수도 있으며, 이는 발행 파라미터와 Exchange 설정에 따라 달라집니다.

**RabbitMQ의 Exchange(교환기)에는 4가지 타입이 있고, 타입마다 라우팅 전략이 다릅니다**: **direct**, **fanout**, **topic**, **headers**이며, Exchange 타입별로 메시지를 전달하는 전략이 다릅니다. 이는 **Exchange Types(교환기 타입)** 를 소개할 때 설명합니다.

> 참고: AMQP 0-9-1에는 기본 교환기(Default Exchange)가 있습니다. 미리 선언된 direct 교환기이며 이름은 빈 문자열 `""`입니다. 업무용 교환기를 만들 때는 교환기 타입을 명시적으로 지정해야 합니다.

생산자가 메시지를 교환기로 보낼 때는 보통 **RoutingKey(라우팅 키)** 를 지정해 이 메시지의 라우팅 규칙을 정하는데, 이 **RoutingKey는 교환기 타입 및 바인딩 키(BindingKey)와 함께 사용되어야 최종적으로 효력이 생깁니다**.

RabbitMQ에서는 **Binding(바인딩)** 으로 **Exchange(교환기)** 와 **Queue(메시지 큐)** 를 연결합니다. 바인딩할 때는 보통 **BindingKey(바인딩 키)** 를 지정하며, RabbitMQ는 이를 보고 메시지가 어느 큐로 들어가야 하는지 판단합니다. 바인딩 하나는 라우팅 규칙 하나로 이해할 수 있고, Exchange와 Queue는 다대다 관계일 수 있습니다.

생산자가 메시지를 교환기로 보낼 때는 보통 RoutingKey를 함께 보냅니다. BindingKey와 RoutingKey가 현재 교환기 타입에 따라 일치하면 메시지는 해당 큐로 라우팅됩니다. 같은 교환기에 큐를 여러 개 바인딩할 수 있고, 여러 바인딩이 같은 BindingKey를 쓰는 것도 허용됩니다. BindingKey가 매칭에 참여하는지는 교환기 타입에 따라 다릅니다. 예를 들어 fanout 교환기는 BindingKey를 무시하고 바인딩된 모든 큐에 메시지를 전달합니다.

### Queue(메시지 큐)

**Queue(메시지 큐)** 는 메시지를 소비자에게 보내기 전까지 보관하는 데 쓰입니다. 메시지의 컨테이너이자 메시지의 종착점입니다. 메시지 하나는 큐 하나 또는 여러 개에 넣을 수 있습니다. 메시지는 소비자가 그 큐에 연결해 가져갈 때까지 큐 안에 머무릅니다.

**RabbitMQ** 는 전통적인 아키텍처에서 메시지를 **큐**에만 저장할 수 있는데, 이는 **Kafka** 같은 메시지 미들웨어와 반대입니다. Kafka는 메시지를 **topic(토픽)** 이라는 논리 계층에 저장하고, 대응하는 큐 로직은 topic이 실제로 저장된 파일 안의 오프셋 표시일 뿐입니다. RabbitMQ의 생산자는 메시지를 생산해 최종적으로 큐에 전달하고, 소비자는 큐에서 메시지를 가져와 소비합니다.

> RabbitMQ 3.9부터 Streams를 제공합니다. Streams는 append-only 로그를 사용합니다. 메시지를 소비한 뒤에도 로그에서 삭제되지 않으며, 소비자는 offset으로 과거 메시지를 리플레이할 수 있습니다. 이벤트 소싱, 로그 분배, 대량 메시지 적체 같은 시나리오에는 Streams가 더 적합하고, 일반적인 비동기 작업은 여전히 Classic Queue나 Quorum Queue를 우선 봅니다.

**여러 소비자가 같은 큐를 구독할 수 있으며**, 큐의 메시지는 그중 한 소비자에게 분배되어 처리되고, 모든 소비자가 한 부씩 받는 것은 아닙니다.

> 참고: 실제 분배 효과는 `prefetch_count`의 영향을 받습니다. AMQP 0-9-1에서 `prefetch_count=0`은 확인되지 않은 메시지 수를 제한하지 않는다는 뜻이므로, 소비자가 한 번에 많은 메시지를 가져갈 수 있습니다. 업무 처리 시간이 일정하지 않다면 소비자에게 적절한 prefetch 값을 설정해, 메시지가 모두 특정 소비자의 로컬에 쌓이는 일을 피하는 것이 좋습니다.

**RabbitMQ** 는 큐 수준의 브로드캐스트 소비를 지원하지 않습니다. 모든 소비자가 메시지를 한 부씩 받게 하려면, 보통 소비자마다 독립된 큐를 준비하고 이 큐들을 같은 fanout 또는 topic 교환기에 바인딩합니다.

### Broker(메시지 미들웨어의 서버 노드)

RabbitMQ에서 RabbitMQ Broker 하나는 간단히 RabbitMQ 서비스 노드 또는 RabbitMQ 서비스 인스턴스로 볼 수 있습니다. 대부분의 경우 RabbitMQ Broker 하나를 RabbitMQ 서버 한 대로 볼 수도 있습니다.

### Exchange Types(교환기 타입)

RabbitMQ에서 자주 쓰는 Exchange Type은 **fanout**, **direct**, **topic**, **headers** 네 가지입니다(AMQP 규격에는 system과 사용자 정의라는 두 가지 Exchange Type도 언급되어 있지만 여기서는 설명하지 않습니다).

![RabbitMQ Exchange 네 가지 타입 비교](../../images/oss/github/javaguide/high-performance/rabbitmq/rabbitmq-exchange-types.png)

| 타입    | 라우팅 규칙                                                       | 자주 쓰는 시나리오                                           |
| ------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| fanout  | RoutingKey를 무시하고 바인딩된 모든 큐로 전달                     | 설정 갱신, 캐시 무효화, 로그를 여러 소비자에게 동시에 분배   |
| direct  | BindingKey와 RoutingKey가 완전히 일치                             | 레벨, 업무 유형, 서비스 이름별 정확한 분배                   |
| topic   | RoutingKey를 `.`로 분할하며, BindingKey는 `*`와 `#`를 지원        | 지역, 업무 모듈, 이벤트 유형별 다단계 필터링                 |
| headers | 메시지 headers로 매칭하며 `x-match=all`과 `any`를 지원            | 거의 쓰이지 않으며, topic으로 표현할 수 있으면 보통 headers는 선택하지 않음 |

topic의 두 와일드카드는 헷갈리기 쉽습니다. `*`는 단어 하나만 매칭하고, `#`는 0개 이상의 단어를 매칭할 수 있습니다. 예를 들어 `order.china.*`는 `order.china.beijing`과 매칭되지만 `order.china.beijing.created`와는 매칭되지 않으며, `#.client.#`는 `com.rabbitmq.client`와 매칭됩니다.

## AMQP란 무엇인가요?

RabbitMQ는 처음에 AMQP 0-9-1을 중심으로 구현되었으며, 생산자, 교환기, 큐, 바인딩, 라우팅 키 같은 개념은 모두 AMQP 모델에서 왔습니다. RabbitMQ는 AMQP 1.0, MQTT, STOMP 등의 프로토콜도 지원하며, 프로토콜에 따라 연동 시 기능 세부 사항에 차이가 있습니다.

RabbitMQ의 교환기, 교환기 타입, 큐, 바인딩, 라우팅 키 등은 모두 AMQP 프로토콜의 **해당** 개념을 따릅니다.

> RabbitMQ 4.0부터 AMQP 1.0을 네이티브로 지원하며 기본으로 활성화됩니다. 더 이상 구 버전 AMQP 1.0 플러그인을 통한 프로토콜 변환에 의존하지 않습니다. AMQP 0-9-1도 계속 지원되며, 기존 Java, Spring AMQP 등의 생태계 대부분은 여전히 이를 중심으로 합니다. 새 프로젝트에서 AMQP 1.0을 선택할지는 클라이언트 라이브러리의 성숙도, 상호운용 요구, RabbitMQ의 AMQP 1.0 기능 실제 지원 상황을 봐야 합니다.

**AMQP 0-9-1에서는 AMQ model과 프로토콜 계층을 구분해야 합니다**:

- **AMQ model**: 교환기, 큐, 바인딩 등 핵심 객체와, 메시지가 생산자에서 소비자로 어떻게 라우팅되는지를 정의합니다.
- **Functional Layer**: exchange, queue, basic, tx 등 논리 클래스별로 묶인 프로토콜 명령을 정의합니다.
- **Transport Layer**: 프레임 처리, Channel 멀티플렉싱, 하트비트, 오류 처리, 데이터 표현 등을 담당합니다.

**AMQP 모델의 세 가지 핵심 컴포넌트**:

- **교환기(Exchange)**: 메시지 브로커 서버에서 메시지를 큐로 라우팅하는 컴포넌트입니다.
- **큐(Queue)**: 메시지를 저장하는 데이터 구조로, 디스크나 메모리에 있습니다.
- **바인딩(Binding)**: 교환기에게 메시지를 어느 큐로 전달해야 하는지 알려 주는 규칙 집합입니다.

## 생산자 Producer와 소비자 Consumer에 대해 설명해 주세요

**생산자**:

- 메시지 생산자, 즉 메시지를 전달하는 쪽입니다.
- 메시지는 보통 **메시지 본문**(payload)과 **메시지 헤더**(Label/Headers) 두 부분을 포함합니다.

**소비자**:

- 메시지를 소비하는, 즉 메시지를 받는 쪽입니다.
- 소비자는 RabbitMQ 서버에 연결해 큐를 구독합니다. 업무는 보통 메시지 본문을 처리하며, routing key, headers, delivery tag 등은 라우팅 또는 전달 메타데이터이므로 로그, 멱등성, 확인 처리에 활용할 수는 있지만 업무 메시지 본문 자체로 취급해서는 안 됩니다.

## Broker 서비스 노드, Queue 큐, Exchange 교환기에 대해 설명해 주세요

- **Broker**: RabbitMQ의 서비스 노드로 볼 수 있습니다. 일반적으로 Broker 하나는 RabbitMQ 서버 한 대로 볼 수 있습니다.
- **Queue**: RabbitMQ의 내부 객체로 메시지를 저장합니다. 여러 소비자가 같은 큐를 구독할 수 있으며, 이때 큐의 메시지는 여러 소비자에게 나뉘어(라운드 로빈) 처리됩니다.
- **Exchange**: 생산자가 메시지를 교환기로 보내면, 교환기가 메시지를 하나 이상의 큐로 라우팅합니다. 라우팅할 곳이 없으면 생산자에게 반환하거나 바로 버립니다.

## Dead Letter Queue란 무엇인가요? 어떻게 발생하나요?

DLX는 `Dead-Letter-Exchange`(Dead Letter Exchange)의 약자로, 메시지가 큐에서 데드 레터(`dead message`)가 되면 다른 교환기로 다시 보낼 수 있는데, 이 교환기가 DLX이고 DLX에 바인딩된 큐를 Dead Letter Queue라고 합니다.

**데드 레터가 발생하는 대표적인 원인**:

- 메시지가 거부되었고(`Basic.Reject` 또는 `Basic.Nack`) `requeue = false`인 경우.
- 메시지 TTL이 만료된 경우.
- 큐가 길이 제한에 도달해 메시지가 버려진 경우.
- Quorum Queue에서 메시지 반환 횟수가 `delivery-limit`를 초과한 경우.

## 지연 큐란 무엇인가요? RabbitMQ는 지연 큐를 어떻게 구현하나요?

지연 큐에는 지연 메시지가 저장됩니다. 메시지는 이미 RabbitMQ로 전송되었지만, 업무에서는 일정 시간이 지난 뒤에 소비자가 가져가기를 원합니다.

메시지를 보낸 뒤 일정 시간 기다렸다가 소비자가 받도록 하고 싶다면 **메시지 TTL + Dead Letter Exchange**(DLX)를 사용할 수 있습니다. 메시지는 먼저 소비자가 없는 대기 큐로 들어갑니다. 큐는 만료된 메시지를 데드 레터로 DLX에 다시 발행하고, DLX는 바인딩 관계에 따라 메시지를 비즈니스 큐로 라우팅합니다.

메시지별로 TTL을 설정할 때는 [큐 헤드 블로킹](https://www.rabbitmq.com/docs/ttl#per-message-ttl-and-dead-lettering)에 주의해야 합니다. A, B가 연달아 같은 Quorum Queue에 들어가고 TTL이 각각 60초와 5초라고 가정해 보겠습니다. B가 먼저 만료되더라도 앞에 있는 A가 빠져나가 B가 큐의 맨 앞에 도달해야 비로소 데드 레터 처리가 시작됩니다.

![RabbitMQ 대기 큐에서 B는 이미 만료되었지만 A에 막혀 있다가, 큐 맨 앞에 도달한 뒤에야 데드 레터로 DLX를 거쳐 비즈니스 큐로 라우팅되는 모습](./images/rabbitmq-questions/rabbitmq-ttl-head-of-line.svg)

지연 시간별로 큐를 따로 만들고 같은 큐에는 동일한 TTL을 사용하면, 짧은 지연 메시지가 긴 지연 메시지 뒤에 밀리는 문제를 피할 수 있습니다. 다만 지연 단계가 많아질수록 관리해야 할 큐도 늘어납니다.

오래된 프로젝트에서는 [`rabbitmq-delayed-message-exchange` 플러그인](https://github.com/rabbitmq/rabbitmq-delayed-message-exchange)을 사용하기도 하는데, `x-delayed-message` 교환기를 통해 메시지별로 지연 시간을 지정합니다. 다만 RabbitMQ 팀은 이 플러그인의 유지보수를 중단했습니다. 일, 주, 월 단위로 스케줄링해야 하거나 오랫동안 많은 메시지가 쌓이는 경우에는 외부 저장소와 스케줄링 시스템을 사용하는 것이 좋습니다.

## 우선순위 큐란 무엇인가요?

RabbitMQ가 지원하는 것은 메시지 우선순위이고, 큐 자체에는 우선순위 구분이 없습니다. 우선순위 큐는 같은 큐 안에서 메시지 우선순위에 따라 전달하는 것을 가리키며, 우선순위가 높은 메시지가 소비자에게 더 먼저 전달됩니다.

Classic Queue는 `x-max-priority` 파라미터로 우선순위 큐를 선언할 수 있고, Quorum Queue도 우선순위를 지원합니다. 주의할 점은, 소비 속도가 계속 생산 속도보다 빨라 큐에 적체가 없다면 우선순위 효과가 드러나기 어렵다는 것입니다.

## RabbitMQ에는 어떤 작업 모드가 있나요?

- 단순 모드
- work 작업 모드
- pub/sub 발행-구독 모드
- Routing 라우팅 모드
- Topic 토픽 모드

## RabbitMQ 메시지는 어떻게 전송되나요?

TCP 연결을 생성하고 해제하는 비용이 크고(3-way handshake, Slow Start 등) 동시 연결 수도 시스템 자원에 제한을 받기 때문에, RabbitMQ는 채널(Channel)로 TCP 연결을 멀티플렉싱합니다. Channel은 TCP 연결 위에 만들어진 가상 통신 채널입니다.

> 참고:
>
> - TCP 연결 하나에 여러 Channel을 태울 수 있지만, 공식은 연결당 100~200개를 넘기지 말 것을 권장합니다
> - 각 Channel은 독립된 번호를 가지지만 같은 TCP 연결의 흐름 제어를 공유합니다
> - **Channel은 Thread-safe하지 않으므로** 멀티 스레드에서는 서로 다른 Channel 인스턴스를 사용해야 합니다

## 메시지 신뢰성은 어떻게 보장하나요?

![RabbitMQ 4.0 메시지 신뢰성과 큐 아키텍처 전체 그림](../../images/oss/github/javaguide/high-performance/rabbitmq/rabbitmq-message-reliability-and-queue-architecture-overview.png)

메시지는 세 단계에서 문제가 생길 수 있습니다. 생산자에서 Broker로, Broker 저장 기간 중, Broker에서 소비자로입니다.

**1. 생산자에서 Broker로**

생산자 측에서는 보통 "Broker가 수신했는가"와 "큐로 성공적으로 라우팅되었는가" 두 가지를 함께 처리합니다.

- **Publisher Confirms**: 메시지를 Broker가 수신했는지 확인합니다. 영속 메시지가 영속 큐로 라우팅되는 경우 확인은 메시지가 영속화될 때까지 기다리며, Quorum Queue의 경우 확인은 과반수 복제본이 수락할 때까지 기다립니다.

  ```java
  channel.confirmSelect();
  channel.addConfirmListener((sequenceNumber, multiple) -> {
      // Broker가 해당 시퀀스 번호의 메시지를 처리함
  }, (sequenceNumber, multiple) -> {
      // Broker가 해당 메시지를 처리하지 못함. 로그를 남기고 업무 전략에 따라 재시도
  });
  ```

- **mandatory + Return Listener**: 메시지가 Exchange에는 도착했지만 매칭되는 큐가 없을 때, 생산자가 return을 받을 수 있습니다.

  ```java
  channel.basicPublish("exchange", "routingKey",
      true,  // mandatory=true
      null,
      messageBody);

  channel.addReturnListener((replyCode, replyText, exchange, routingKey, properties, body) -> {
      // 메시지가 Exchange에는 도착했지만 어떤 큐로도 라우팅되지 않음
      log.error("Message returned: {}", replyText);
  });
  ```

Confirm만 켜서는 부족합니다. 라우팅에 실패한 메시지도 `basic.ack`를 받을 수 있습니다. Broker가 이번 발행을 이미 처리했기 때문입니다. 업무 큐로 들어갔는지는 mandatory return이나 Alternate Exchange로 막아야 합니다.

- **트랜잭션 메커니즘**(권장하지 않음): 동기 블로킹 방식이라 처리량이 보통 Publisher Confirms보다 훨씬 떨어집니다.
  - 참고: 트랜잭션 메커니즘과 Confirm 메커니즘은 상호 배타적이어서 함께 쓸 수 없습니다

**2. Broker 저장 기간 중**

- `delivery_mode=2`: 메시지를 영속 메시지로 처리합니다.
- `durable=true`: 큐 메타데이터가 Broker 재시작 후에도 복구될 수 있습니다.
- 복제형 큐: RabbitMQ 4.x에서는 미러 큐가 제거되었으며, 복제가 필요하면 주로 Quorum Queue나 Streams를 고려합니다.

영속화만 설정했다고 해서 메시지가 절대 유실되지 않는 것은 아닙니다. 생산자는 Publisher Confirm도 기다려야 하고, 소비자도 수동 Ack를 사용해야 합니다. 그렇지 않으면 Broker 다운, 연결 끊김, 소비 실패 같은 상황에서 여전히 데이터가 유실되거나 중복 소비될 수 있습니다.

**3. Broker에서 소비자로**

- **수동 Ack**: `basicAck(deliveryTag, multiple)`로, 소비에 성공한 뒤에 확인하도록 보장합니다
- **재시도 메커니즘**: 소비에 실패하면 `basicNack` 또는 `basicReject`를 쓰고, 예외 유형에 따라 `requeue` 여부를 결정할 수 있습니다
- **Dead Letter Queue**: 최대 재시도 횟수에 도달했거나 거부되면 DLQ로 라우팅하고, 이후 알림, 보상, 수작업 처리를 합니다
- **멱등성 보장**: 업무 계층에서 구현하며, 중복 소비로 인한 데이터 불일치를 피합니다. 멱등성의 구체적인 구현 방안은 이 글을 참고하세요: [API 멱등성 방안 정리](../../high-availability/idempotency.md) (중국어 글).

> 참고: Alternate Exchange(대체 교환기)로도 라우팅 실패를 처리할 수 있습니다. 대체 교환기를 설정하면 라우팅할 수 없는 메시지가 그쪽으로 전달되며, 대체 교환기에서도 라우팅할 수 없고 메시지에 mandatory가 설정되어 있을 때에만 생산자가 return을 받습니다.

## RabbitMQ 메시지의 순서는 어떻게 보장하나요?

RabbitMQ의 FIFO는 단일 큐 안에서만 성립하며, 소비자 수, prefetch, 재시도, 재입큐(Requeue)의 영향을 받습니다. 일반적인 처리 방식은 세 가지입니다.

**1. 단일 Consumer 모드**: 큐 하나에 소비자 하나만 바인딩합니다. 순서는 가장 확실하게 보장되지만 처리량이 병목이 되기 가장 쉽습니다.

**2. 파티션별 순서 보장**: 업무 key(주문 ID 등)를 해시해 서로 다른 큐로 보내고, 각 큐를 독립된 소비자가 처리합니다. 같은 업무 key는 항상 같은 큐로 들어가므로, 처리량을 높이면서 부분 순서를 유지할 수 있습니다.

파티션 방식에는 두 가지 함정이 있습니다. 큐를 확장/축소하면 해시 결과가 바뀌어 같은 업무 key의 새 메시지와 옛 메시지가 서로 다른 큐로 들어갈 수 있고, 소비 실패 후 재입큐하면 이후 전달 순서가 바뀔 수도 있습니다. 강한 순서가 필요한 업무는 업무 테이블에 상태 머신, 버전 번호, 유니크 제약을 추가하는 것이 좋으며, MQ의 전달 순서에만 의존해서는 안 됩니다.

**3. 소비자 내부 대기열**: 단일 소비자가 먼저 메시지를 가져온 뒤, 업무 key별로 로컬 메모리 큐와 Worker 스레드에 분배합니다. 이 방식은 메모리 적체, 프로세스 다운 시 유실, Ack 시점, 백프레셔를 직접 처리해야 하므로 운영 환경에서는 신중하게 써야 합니다.

## RabbitMQ 고가용성은 어떻게 보장하나요?

RabbitMQ의 고가용성은 두 계층으로 나눠서 봐야 합니다. 클러스터는 여러 노드가 메타데이터와 연결을 함께 관리하게 해 줄 뿐이며, 큐 안의 메시지가 복제되는지는 큐 타입에 달려 있습니다.

RabbitMQ 4.x에서 Classic Queue는 비복제 큐이고, 미러 큐는 제거되었으며, 복제형 데이터 구조는 주로 Quorum Queue와 Streams입니다. 아직 3.x를 쓰는 기존 클러스터에서만 미러 큐 유지보수 문제를 마주치게 됩니다.

네트워크 파티션도 별도로 처리해야 합니다. 일반 클러스터와 구 미러 큐 모두 네트워크 흔들림의 영향을 받을 수 있으며, 일반적인 전략은 `cluster_partition_handling = pause_minority`를 설정해 소수 파티션 노드가 서비스를 일시 중지하게 함으로써 양쪽이 각자 계속 쓰기를 받는 상황을 피하는 것입니다. Quorum Queue는 Raft를 사용해 일관성이 더 명확하지만, 이것도 과반수 복제본이 살아 있어야 하므로 "어떤 네트워크 장애에서도 서비스를 계속할 수 있다"고 이해해서는 안 됩니다.

**단일 머신 모드**

데모 수준으로, 보통 로컬에서 띄워 가지고 노는 용도이며 운영 환경에서 단일 머신 모드를 쓰는 사람은 없습니다.

**일반 클러스터 모드**

여러 머신에 RabbitMQ 인스턴스를 여러 개 띄운다는 뜻으로, 머신마다 하나씩 띄웁니다. 생성한 queue는 RabbitMQ 인스턴스 하나에만 놓이지만, 모든 인스턴스가 queue의 메타데이터(queue의 설정 정보라고 볼 수 있으며, 메타데이터로 queue가 있는 인스턴스를 찾을 수 있습니다)를 동기화합니다.

소비할 때 다른 인스턴스에 연결했다면, 그 인스턴스가 queue가 있는 인스턴스에서 데이터를 가져옵니다. 이 방안은 주로 처리량을 높이기 위한 것으로, 클러스터의 여러 노드가 어떤 queue의 읽기/쓰기를 함께 처리하게 하는 것입니다.

**미러 클러스터 모드**(Classic Queue Mirroring, 제거됨)

미러 큐는 RabbitMQ 4.0에서 제거되었습니다. RabbitMQ 3.8에서 대체 방안으로 Quorum Queue가 도입되었고, 3.13 버전에서는 아직 미러 큐를 쓸 수 있지만 이미 deprecated 상태입니다. 새 프로젝트에서는 더 이상 미러 큐를 선택하지 마세요.

이 모드는 RabbitMQ 초기 버전의 고가용성 방안이었습니다. 일반 클러스터 모드와 다른 점은, 미러 클러스터 모드에서는 생성한 queue의 메타데이터와 queue 안의 메시지가 모두 여러 인스턴스에 존재한다는 것입니다. 각 RabbitMQ 노드가 이 queue의 완전한 미러를 가지며 queue의 모든 데이터를 포함합니다. queue에 메시지를 쓸 때마다 메시지가 자동으로 여러 인스턴스의 queue에 동기화됩니다.

대략 다음과 같이 동작합니다.

- Queue 마스터 노드가 메시지를 받아 N개의 미러 노드에 동기화합니다
- 마스터 노드가 다운되면 가장 오래된 미러 노드가 마스터로 승격됩니다
- 관리 콘솔에서 정책을 추가해 데이터를 모든 노드 또는 지정한 수의 노드에 동기화하도록 지정합니다

장점:

- 어떤 머신이 다운되어도 다른 노드가 해당 queue의 완전한 데이터를 갖고 있습니다
- Consumer가 다른 노드로 전환해 계속 소비할 수 있습니다

단점:

- 성능 오버헤드가 큽니다. 메시지를 모든 머신에 동기화해야 합니다
- 네트워크 대역폭 부담과 소모가 큽니다
- 진정한 분산 아키텍처가 아니라 마스터-슬레이브 복제입니다

**Quorum Queue**(3.8+)

Quorum Queue는 Raft 프로토콜 기반의 복제 큐로, 오래 존재하고 데이터 안전성 요구가 높은 큐에 적합합니다.

- **Raft 프로토콜 기반**: 로그 복제와 리더 선출로 일관성을 구현합니다
- **정족수 쓰기**: 과반수 노드(N/2 + 1)가 확인해야 쓰기가 성공한 것으로 봅니다
- **복제 의미론이 더 명확함**: 미러 큐보다 마스터 노드 장애와 네트워크 파티션을 처리하기 쉽습니다
- **적합한 시나리오**: 주문, 결제, 재고 차감 등 메시지를 쉽게 잃어서는 안 되는 업무 경로

Quorum Queue가 모든 시나리오에 맞는 것은 아닙니다. 임시 큐, 큐를 자주 생성/삭제하는 경우, 극히 낮은 지연, 대량의 장기 적체(특히 백만 건 이상), 대규모 fanout 같은 시나리오에서는 Classic Queue나 Streams를 먼저 검토해야 합니다. 공식 문서는 큐 개수와 관계없이 업그레이드와 장애 훈련을 하라고도 권장합니다.

**선언 방식(클라이언트)**:

Java:

```java
Map<String, Object> args = new HashMap<>();
args.put("x-queue-type", "quorum");
channel.queueDeclare("my-queue", true, false, false, args);
```

Python:

```python
channel.queue_declare(
    queue='my-queue',
    durable=True,
    arguments={'x-queue-type': 'quorum'}
)
```

> `x-queue-type`은 큐를 선언할 때 제공해야 하며 Policy로 나중에 바꿀 수 없습니다. 큐 타입이 한 번 정해지면 기존 classic queue를 quorum queue로 바로 바꿀 수 없습니다.

## 메시지 큐의 지연과 만료 실효 문제는 어떻게 해결하나요?

RabbitMQ는 메시지 만료 시간(TTL)을 설정할 수 있습니다. 메시지가 큐에 머문 시간이 TTL을 넘으면 만료되며, DLX가 설정되어 있으면 Dead Letter Exchange로 들어가고 그렇지 않으면 버려집니다.

데이터를 데이터베이스 같은 원천에서 복구할 수 있다면 배치 재적재로 보상할 수 있습니다.

1. 피크 시간에는 제때 처리할 수 없는 데이터를 먼저 버려 시스템 가용성을 지킵니다.
2. 한가한 시간에 임시 프로그램을 작성해 데이터베이스에서 누락된 데이터를 조회합니다.
3. 조회한 데이터를 MQ에 다시 보내 소비자가 보상 처리하게 합니다.

**예시 시나리오**:

- 주문 1만 건이 MQ에 처리되지 않은 채 적체되어 있다고 가정합니다
- 그중 1000건이 TTL 만료로 버려졌습니다
- 처리 방안: 데이터베이스에서 이 1000건의 주문을 조회해 MQ에 다시 보내 보상합니다

이 방안에는 전제가 있습니다. 데이터베이스에 완전한 이력 데이터가 있어야 하고, 보상 소비는 멱등성을 갖춰야 하며, 메시지 적체에 대한 모니터링 알림도 있어야 합니다. 그렇지 않으면 임시 보상 프로그램이 중복 데이터나 오염된 데이터를 다시 쏟아내기 쉽습니다.

## 운영 환경에서는 어떤 지표를 주시해야 하나요?

**1. 메모리 워터마크**

- `rabbitmq_memory_limit` 비율을 모니터링합니다
- 알림 임계값: 기본 High Watermark는 0.4(40%)입니다
- 영향: High Watermark에 도달하면 RabbitMQ가 발행 연결을 차단하여 생산자의 쓰기가 느려지거나 멈춥니다
- 권장 설정:

  ```ini
  vm_memory_high_watermark.relative = 0.4
  vm_memory_high_watermark_paging_ratio = 0.5
  ```

**2. 파일 핸들 소모**

- File Descriptors 사용률을 모니터링합니다
- 연결 수가 급증했을 때 파일 핸들이 고갈되면 새 연결이 실패하고, 심하면 노드 안정성에 영향을 줍니다
- 연결 수가 많은 환경에서는 `ulimit -n 100000`처럼 시스템 제한을 미리 키워야 합니다

**3. Channel 생성 및 해제 속도**

- 채널의 생성과 해제 속도를 모니터링합니다
- Channel을 자주 생성/해제하면 추가적인 CPU와 Erlang 프로세스 오버헤드가 생깁니다
- Channel은 재사용해야 하지만, 연결 하나에 무한정 쌓아서도 안 되며 보통 수십에서 100~200개 이내로 제어합니다

**4. 메시지 적체 깊이**

- Queue 메시지 수와 Consumer Lag를 모니터링합니다
- 알림 임계값: 업무에 따라 정의합니다(예: 10,000건 초과)
- 도구: RabbitMQ Management UI, Prometheus + Grafana

**5. 디스크 공간과 I/O**

- 디스크 잔여 공간과 IOPS를 모니터링합니다
- 알림 임계값: 디스크 잔여 공간이 20% 미만이면 알림을 발생시킵니다
- Quorum Queue는 디스크 I/O 요구가 높으므로 NVMe SSD 사용을 권장합니다

## RabbitMQ를 사용할 때 흔한 오해에는 무엇이 있나요?

**오해 1: 모든 큐에 Quorum Queue를 쓴다**

Quorum Queue는 메시지를 여러 복제본에 복제하고 Raft 의미론에 따라 쓰기를 확인합니다. 신뢰성이 높은 큐에는 적합하지만 임시 큐, 극히 낮은 지연, 수명이 짧은 큐가 많은 경우, 초대형 적체, 대규모 fanout에는 적합하지 않습니다. 처리량이 우선이라면 비복제 Classic Queue나 Streams를 검토할 수 있고, 신뢰성이 우선일 때 Quorum Queue를 보면 됩니다.

**오해 2: Prefetch Count는 클수록 좋다**

Prefetch가 너무 크면 소비자가 많은 메시지를 미리 가져가 버립니다. 서버 측 큐는 적체되지 않은 것처럼 보이지만 메시지는 모두 소비자 로컬의 Unacked 상태에 묶여 있어 다른 소비자가 받을 수 없고, 클라이언트 메모리도 고갈될 수 있습니다.

먼저 보수적인 값을 주고, 처리 시간과 처리량을 부하 테스트하며 조정하면 됩니다.

```java
channel.basicQos(20);
```

**오해 3: 지연 큐 플러그인을 스케줄링 시스템처럼 써도 된다**

`rabbitmq-delayed-message-exchange`는 짧은 시간의 지연에 적합하며, 장기 스케줄링이나 수십만, 수백만 건의 지연 메시지 적체에는 적합하지 않습니다. 대규모 지연 작업은 스케줄링 상태를 데이터베이스, Redis, Timing Wheel 또는 스케줄링 시스템에 두고, 시각이 되면 MQ로 전달해야 합니다.

**오해 4: 네트워크 파티션은 우리 환경에서는 일어나지 않는다**

데이터센터 간 배포, 가용 영역 간 배포, 스위치 흔들림 모두 네트워크 파티션을 일으킬 수 있습니다. 일반 클러스터와 구 미러 큐는 파티션 복구 전략을 설정해야 하며, 복제 큐가 필요하면 Quorum Queue를 우선 검토하되 과반수 복제본이 신뢰할 수 있는 가용 영역 토폴로지에 놓일 수 있는지도 확인해야 합니다.

**오해 5: 트랜잭션 메커니즘을 켜면 Publisher Confirms는 필요 없다**

트랜잭션 메커니즘은 동기 블로킹 방식이며, 공식 문서에서도 처리량을 눈에 띄게 떨어뜨린다고 명시합니다. 생산자 측에서는 보통 Publisher Confirms를 우선 사용하고, 여기에 mandatory return이나 Alternate Exchange를 더해 라우팅 실패를 처리합니다.
