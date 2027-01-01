---
title: Kafka 자주 묻는 질문 정리
description: 이 문서는 Kafka 면접에서 자주 나오는 질문과 핵심 지식을 정리합니다. Kafka 아키텍처(Broker/Topic/Partition/Consumer Group), 고성능 원리(zero-copy/순차 쓰기/배치 처리), 메시지 신뢰성(ACK 메커니즘/ISR 복제본), 메시지 순서 보장, Rebalance 메커니즘, Kafka와 RocketMQ 비교 등을 다루며 Kafka 학습과 면접 준비에 도움이 됩니다.
category: 고성능
tag:
  - 메시지 큐
head:
  - - meta
    - name: keywords
      content: Kafka,메시지 큐,Kafka 파티션,Kafka 복제본,ISR,Consumer Group,Rebalance,zero-copy,Kafka 면접
---

> **번역자 주:** 원문의 Producer 설정 설명 중 `acks` 기본값이 1이라는 내용과 `retries` 3회 권장은 오래되었습니다. Kafka Java producer는 3.0부터 `acks=all`이 기본이고, 4.x에서 `retries` 기본값은 2147483647이며 공식 문서는 재시도 횟수보다 `delivery.timeout.ms`로 제어하라고 안내합니다. https://kafka.apache.org/44/configuration/producer-configs/ 또한 같은 key가 항상 같은 파티션으로 간다는 설명은 파티션 수를 늘리면 달라질 수 있습니다.

## Kafka 기초

### Kafka란 무엇인가요? 주요 활용 시나리오는 무엇인가요?

Kafka는 분산 스트림 처리 플랫폼입니다. 이것이 정확히 무슨 뜻일까요?

스트림 플랫폼에는 세 가지 핵심 기능이 있습니다.

1. **메시지 큐**: 메시지 스트림을 발행(publish)하고 구독(subscribe)합니다. 이 기능은 메시지 큐와 비슷하며, Kafka가 메시지 큐로 분류되기도 하는 이유입니다.
2. **내결함성을 갖춘 영속적인 방식으로 레코드 스트림 저장**: Kafka는 메시지를 디스크에 영속화하므로 메시지 유실 위험을 효과적으로 줄입니다.
3. **스트림 처리 플랫폼:** 메시지가 발행되는 시점에 처리를 수행하며, Kafka는 완전한 스트림 처리 라이브러리를 제공합니다.

Kafka의 주요 활용 시나리오는 크게 두 가지입니다.

1. **메시지 큐**: 실시간 스트리밍 데이터 파이프라인을 구축하여 시스템이나 애플리케이션 사이에서 데이터를 안정적으로 가져옵니다.
2. **데이터 처리:** 실시간 스트리밍 데이터 처리 프로그램을 구축하여 데이터 스트림을 변환하거나 처리합니다.

### 다른 메시지 큐와 비교했을 때 Kafka의 장점은 무엇인가요?

요즘은 Kafka를 언급하면 으레 매우 우수한 메시지 큐라고 여기고, RocketMQ, RabbitMQ와 자주 비교합니다. 저는 Kafka가 다른 메시지 큐에 비해 가지는 주요 장점이 다음과 같다고 생각합니다.

1. **극강의 성능**: Scala와 Java로 개발되었고, 설계 전반에 배치 처리와 비동기 개념이 폭넓게 사용되어 초당 최대 천만 건 수준의 메시지를 처리할 수 있습니다.
2. **비할 데 없는 생태계 호환성**: Kafka는 주변 생태계와의 호환성이 단연 최고이며, 특히 빅데이터와 스트림 컴퓨팅 분야에서 그렇습니다.

사실 초창기의 Kafka는 합격점을 받을 만한 메시지 큐가 아니었습니다. 초기 Kafka는 메시지 큐 분야에서 누더기 옷을 입은 아이 같았습니다. 기능이 완비되지 않았고 메시지 유실, 메시지 신뢰성 미보장 같은 사소한 문제들이 있었습니다. 물론 이는 LinkedIn이 처음에 방대한 양의 로그를 처리하려고 Kafka를 개발했다는 점과도 관련이 큽니다. 하하하, 애초에 메시지 큐로 만들려던 게 아니었는데 어쩌다 보니 메시지 큐 분야에 자리를 잡은 셈이죠.

이후 발전 과정에서 이런 단점들은 Kafka에서 차츰 보완되었습니다. 따라서 **Kafka가 메시지 큐로서 신뢰할 수 없다는 말은 이미 낡은 이야기입니다!**

### 큐 모델을 알고 계신가요? Kafka의 메시지 모델은 알고 계신가요?

> 여담: 초기의 JMS와 AMQP는 메시지 서비스 분야의 권위 있는 기관이 만든 관련 표준입니다. 저는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)의 [《메시지 큐는 사실 아주 간단하다》](https://github.com/Snailclimb/JavaGuide#%E6%95%B0%E6%8D%AE%E9%80%9A%E4%BF%A1%E4%B8%AD%E9%97%B4%E4%BB%B6) 글에서 이를 소개한 적이 있습니다. 하지만 이러한 표준의 진화 속도가 메시지 큐의 발전 속도를 따라가지 못해, 사실상 폐기된 상태입니다. 그래서 메시지 큐마다 각자의 메시지 모델을 가지고 있을 수 있습니다.

#### 큐 모델: 초기의 메시지 모델

![큐 모델](../../images/oss/_enc/109f70ced9f4.png)

**큐(Queue)를 메시지 통신의 매개체로 사용하며 생산자-소비자 패턴을 충족합니다. 하나의 메시지는 하나의 소비자만 사용할 수 있고, 소비되지 않은 메시지는 소비되거나 타임아웃될 때까지 큐에 보관됩니다.** 예를 들어 생산자가 100개의 메시지를 보내고 두 소비자가 소비한다면, 일반적으로 두 소비자는 메시지가 전송된 순서대로 각자 절반씩 소비합니다(즉, 하나는 너, 하나는 나, 이런 식으로 번갈아 소비합니다).

**큐 모델의 문제점:**

생산자가 만든 메시지를 여러 소비자에게 분배해야 하고, 각 소비자가 메시지 내용을 온전히 받아야 하는 상황을 가정해 봅시다.

이런 경우 큐 모델로는 해결하기 어렵습니다. 따지기 좋아하는 사람들은 "소비자마다 별도의 큐를 만들고 생산자가 여러 벌을 보내게 하면 된다"고 말합니다. 이는 매우 어리석은 방법입니다. 자원을 낭비할 뿐 아니라 메시지 큐를 사용하는 목적에도 어긋납니다.

#### 발행-구독 모델: Kafka의 메시지 모델

발행-구독 모델은 주로 큐 모델의 문제를 해결하기 위한 것입니다.

![발행 구독 모델](../../images/oss/_enc/4648478c7732.png)

발행-구독 모델(Pub-Sub)은 **토픽(Topic)** 을 메시지 통신의 매개체로 사용하며 **브로드캐스트 방식**과 비슷합니다. 발행자가 메시지를 발행하면 그 메시지는 토픽을 통해 모든 구독자에게 전달되고, **메시지가 브로드캐스트된 이후에 구독한 사용자는 그 메시지를 받지 못합니다**.

**발행-구독 모델에서 구독자가 한 명뿐이라면 큐 모델과 거의 같습니다. 따라서 발행-구독 모델은 기능 면에서 큐 모델과 호환될 수 있습니다.**

**Kafka가 채택한 것이 바로 발행-구독 모델입니다.**

> **RocketMQ의 메시지 모델은 Kafka와 거의 완전히 동일합니다. 유일한 차이는 Kafka에는 큐라는 개념이 없고, 이에 대응하는 것이 Partition(파티션)이라는 점입니다.**

## Kafka 핵심 개념

### Producer, Consumer, Broker, Topic, Partition이란 무엇인가요?

Kafka는 생산자가 발행한 메시지를 **Topic(토픽)** 으로 보내고, 해당 메시지가 필요한 소비자는 이 **Topic(토픽)** 을 구독할 수 있습니다. 아래 그림과 같습니다.

![Topic 주문에는 두 개의 파티션이 있고, 각 파티션의 Leader는 서로 다른 Broker에 분산되어 있습니다. 소비자 그룹 A는 두 소비자가 파티션을 나누어 맡고, 그룹 B의 소비자 한 명은 두 파티션을 독립적으로 읽을 수 있습니다](../../images/oss/github/javaguide/high-performance/message-queue/kafka-topic-layout.svg)

위 그림은 Kafka의 몇 가지 중요한 개념을 보여 줍니다.

1. **Producer(생산자)** : 메시지를 만들어 내는 쪽입니다.
2. **Consumer(소비자)** : 메시지를 소비하는 쪽입니다.
3. **Broker(브로커)** : 독립적인 하나의 Kafka 인스턴스로 볼 수 있습니다. 여러 Kafka Broker가 모여 하나의 Kafka Cluster를 이룹니다.

또한 각 Broker 안에 Topic과 Partition이라는 두 가지 중요한 개념이 들어 있다는 점도 눈치채셨을 것입니다.

- **Topic(토픽)** : Producer는 특정 토픽으로 메시지를 보내고, Consumer는 특정 Topic(토픽)을 구독하여 메시지를 소비합니다.
- **Partition(파티션)** : Partition은 Topic의 일부입니다. 하나의 Topic은 여러 Partition을 가질 수 있고, 같은 Topic 아래의 Partition은 서로 다른 Broker에 분산될 수 있습니다. 즉, 하나의 Topic이 여러 Broker에 걸쳐 있을 수 있다는 뜻이며, 위에서 그린 그림이 바로 그런 모습입니다.

> 핵심 포인트: **Kafka의 Partition(파티션)은 메시지 큐의 큐에 해당한다고 볼 수 있습니다. 이렇게 보면 이해가 더 쉽지 않나요?**

### Kafka의 다중 복제본 메커니즘을 알고 계신가요? 어떤 이점이 있나요?

또 하나 중요하다고 생각하는 점은 Kafka가 파티션(Partition)에 다중 복제본(Replica) 메커니즘을 도입했다는 것입니다. 파티션(Partition)의 여러 복제본 중에는 leader라고 불리는 복제본이 하나 있고, 나머지 복제본은 follower라고 부릅니다. 우리가 보낸 메시지는 leader 복제본으로 전송되고, follower 복제본은 leader 복제본에서 메시지를 가져와(pull) 동기화합니다.

> 생산자는 leader 복제본에만 메시지를 보내고, 소비자도 기본적으로 leader 복제본에서 메시지를 읽습니다. 다른 복제본은 leader 복제본의 사본이며, 주로 메시지 저장의 안전성을 보장하기 위해 존재한다고 이해하면 됩니다. Kafka 2.4부터는 브로커의 [`replica.selector.class`](https://kafka.apache.org/40/configuration/broker-configs/#replica.selector.class), `broker.rack`과 소비자의 `client.rack`을 설정해 소비자가 [가까운 follower 복제본에서 읽게](https://cwiki.apache.org/confluence/display/KAFKA/KIP-392%3A+Allow+consumers+to+fetch+from+closest+replica) 할 수도 있습니다. leader 복제본에 장애가 발생하면 follower 중에서 leader를 새로 선출하지만, follower 중 leader와의 동기화 수준이 요구 조건에 미치지 못하는 복제본은 leader 선거에 참여할 수 없습니다.

**Kafka의 다중 파티션(Partition)과 다중 복제본(Replica) 메커니즘에는 어떤 이점이 있을까요?**

1. Kafka는 특정 Topic에 여러 Partition을 지정하고, 각 Partition을 서로 다른 Broker에 분산할 수 있어 비교적 좋은 동시성 처리 능력(부하 분산)을 제공합니다.
2. Partition에 대해 Replica 수를 지정할 수 있어 메시지 저장의 안전성이 크게 높아지고 재해 복구 능력도 향상됩니다. 다만 그만큼 필요한 저장 공간도 늘어납니다.

## ZooKeeper와 Kafka

### Kafka에서 ZooKeeper의 역할은 무엇인가요?

> ZooKeeper가 Kafka에서 하는 역할을 제대로 이해하려면 직접 Kafka 환경을 구축하고 ZooKeeper에 들어가 Kafka와 관련된 폴더가 무엇이 있는지, 각 노드에 어떤 정보가 저장되어 있는지 직접 확인해 보아야 합니다. 보기만 하고 실습하지 않으면 배운 것도 결국 잊어버립니다! 이 부분은 다음 글을 참고하고 인용했습니다: <https://www.jianshu.com/p/a036405f989c> (중국어) .

아래 그림은 제 로컬 ZooKeeper이며, 로컬 Kafka와 성공적으로 연결되어 있습니다(아래 폴더 구조는 IDEA 플러그인 ZooKeeper tool로 확인했습니다).

![ZooKeeper 안의 Kafka 관련 노드 정보](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/zookeeper-kafka.jpg)

ZooKeeper는 주로 Kafka에 메타데이터 관리 기능을 제공합니다.

그림을 보면 ZooKeeper가 Kafka를 위해 주로 다음과 같은 일을 한다는 것을 알 수 있습니다.

1. **Broker 등록**: ZooKeeper에는 **Broker 서버 목록을 기록하는 전용** 노드가 있습니다. 각 Broker는 시작할 때 ZooKeeper에 등록합니다. 즉 `/brokers/ids` 아래에 자신의 노드를 생성하고, 자신의 IP 주소와 포트 등의 정보를 그 노드에 기록합니다.
2. **Topic 등록**: Kafka에서 같은 **Topic의 메시지는 여러 파티션으로 나뉘어** 여러 Broker에 분산되며, **이러한 파티션 정보와 Broker와의 대응 관계**도 ZooKeeper가 관리합니다. 예를 들어 my-topic이라는 이름의 토픽을 만들고 파티션을 두 개 지정하면, ZooKeeper에는 다음과 같은 폴더가 생성됩니다: `/brokers/topics/my-topic/Partitions/0`, `/brokers/topics/my-topic/Partitions/1`
3. **부하 분산**: 앞에서도 말했듯이 Kafka는 특정 Topic에 여러 Partition을 지정하고 각 Partition을 서로 다른 Broker에 분산하여 비교적 좋은 동시성 처리 능력을 제공합니다. 같은 Topic의 서로 다른 Partition에 대해, Kafka는 이 Partition들을 가능한 한 서로 다른 Broker 서버에 분산하려고 합니다. 생산자가 메시지를 만들 때도 가능한 한 서로 다른 Broker의 Partition에 전달합니다. Consumer가 소비할 때는 ZooKeeper가 현재 Partition 수와 Consumer 수에 따라 동적 부하 분산을 구현할 수 있습니다.
4. ……

### Kafka를 사용할 때 ZooKeeper를 도입하지 않을 수 있나요?

Kafka 2.8 이전에는 Kafka가 ZooKeeper에 크게 의존한다는 점이 가장 많이 비판받았습니다. Kafka 2.8에서 Raft 프로토콜 기반의 KRaft 모드가 도입되었지만 당시에는 아직 Early Access 단계였고, Kafka 3.3.x부터 KRaft가 신규 클러스터에 대해 프로덕션 사용 가능으로 표시되었으며, Kafka 4.0부터는 ZooKeeper 모드가 제거되어 Kafka는 KRaft 모드만 지원합니다.

다만 주의할 점이 있습니다. 기존 클러스터를 ZooKeeper 모드에서 KRaft 모드로 마이그레이션하려면 공식 마이그레이션 절차에 따라야 하며, 단순히 설정을 바꾸고 재시작하는 것으로는 안 됩니다. 신규 클러스터는 공식적으로 현재 권장하는 모드로 우선 배포하는 것이 좋습니다.

![](../../images/oss/github/javaguide/high-performance/message-queue/kafka3.3.1-kraft-production-ready.png)

## Kafka 소비 순서, 메시지 유실, 중복 소비

### Kafka는 메시지의 소비 순서를 어떻게 보장하나요?

메시지 큐를 사용하다 보면 메시지의 소비 순서를 엄격하게 보장해야 하는 업무 시나리오가 자주 있습니다. 예를 들어 동시에 2개의 메시지를 보냈고, 이 2개의 메시지에 대응하는 데이터베이스 작업이 각각 다음과 같다고 해 봅시다.

1. 사용자 회원 등급 변경.
2. 회원 등급에 따라 주문 가격 계산.

두 메시지의 소비 순서가 다르면 최종 결과가 완전히 달라집니다.

Kafka에서 Partition(파티션)이 메시지를 실제로 저장하는 곳이며, 우리가 보낸 메시지는 모두 여기에 저장된다는 것을 알고 있습니다. 그리고 Partition(파티션)은 Topic(토픽)이라는 개념 안에 존재하며, 특정 Topic에 여러 Partition을 지정할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/KafkaTopicPartionsLayout.png)

Partition(파티션)에 메시지를 추가할 때는 항상 끝에 덧붙이는 방식(append)을 사용합니다. 위 그림과 같습니다. **Kafka는 Partition(파티션) 안의 메시지 순서만 보장할 수 있습니다.**

> 메시지가 Partition(파티션)에 추가될 때마다 특정 오프셋(offset)이 할당됩니다. Kafka는 오프셋(offset)을 통해 파티션 내 메시지의 순서를 보장합니다.

그래서 메시지 소비 순서를 보장하는 아주 간단한 방법이 있습니다. **1개의 Topic에 Partition을 하나만 두는 것**입니다. 물론 이렇게 하면 문제는 해결되지만 Kafka의 설계 취지를 해치게 됩니다.

Kafka에서 메시지 1건을 보낼 때는 topic, partition, key, data(데이터) 4개의 매개변수를 지정할 수 있습니다. 메시지를 보낼 때 Partition을 지정하면 모든 메시지가 지정한 Partition으로 전송됩니다. 또한 같은 key를 가진 메시지는 같은 partition으로만 전송되는 것이 보장되는데, 이때 테이블/객체의 id를 key로 사용할 수 있습니다.

정리하면, Kafka에서 메시지 소비 순서를 보장하는 방법은 다음 두 가지입니다.

1. 1개의 Topic에 Partition을 하나만 둡니다.
2. (권장) 메시지를 보낼 때 key/Partition을 지정합니다.

물론 위의 두 가지 방법 외에도 방법은 있습니다. 위의 두 가지는 제가 이해하기 비교적 쉽다고 생각하는 방법입니다.

순서대로 소비할 때는 두 가지 경계도 주의해야 합니다.

- **같은 파티션 내에서만 순서가 보장됩니다**: 여러 파티션 사이는 본질적으로 병렬이므로 전역 순서는 보장되지 않습니다.
- **실패 재시도가 업무 결과를 어지럽힐 수 있습니다**: 어떤 메시지의 처리가 실패했는데 이후 메시지는 이미 처리되었다면, 업무 계층에서 상태 머신이나 버전 번호로 보완해야 합니다.

따라서 운영 환경에서는 보통 "같은 업무 key는 같은 파티션으로 + 단일 파티션 내 순차 소비 + 소비 측 멱등성/상태 머신 검증"을 함께 사용합니다.

### Kafka는 메시지가 유실되지 않도록 어떻게 보장하나요?

#### 생산자가 메시지를 잃어버리는 경우

생산자(Producer)가 `send` 메서드로 메시지를 보낸 뒤, 네트워크 문제 등으로 메시지가 실제로 전달되지 않았을 수 있습니다.

따라서 `send` 메서드를 호출했다고 해서 메시지 전송이 성공했다고 가정해서는 안 됩니다. 메시지가 성공적으로 전송되었는지 확인하려면 전송 결과를 확인해야 합니다. 다만 Kafka 생산자(Producer)가 `send` 메서드로 메시지를 보내는 것은 실제로는 비동기 작업이며, `get()` 메서드로 호출 결과를 얻을 수 있지만 그러면 동기 작업으로 바뀌게 됩니다. 예제 코드는 다음과 같습니다.

> **자세한 코드는 제 다음 글을 참고하세요: [Kafka 시리즈 세 번째 글! 10분 만에 배우는 Spring Boot 프로그램에서 Kafka를 메시지 큐로 사용하는 방법?](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247486269&idx=2&sn=ec00417ad641dd8c3d145d74cafa09ce&chksm=cea244f6f9d5cde0c8eb233fcc4cf82e11acd06446719a7af55230649863a3ddd95f78d111de&token=1633957262&lang=zh_CN#rd) (중국어)**

```java
SendResult<String, Object> sendResult = kafkaTemplate.send(topic, o).get();
if (sendResult.getRecordMetadata() != null) {
  logger.info("프로듀서가 메시지를 성공적으로 전송했습니다: " + sendResult.getProducerRecord().topic() + "-> " + sendRe
              sult.getProducerRecord().value().toString());
}
```

하지만 일반적으로 이렇게 하는 것은 권장하지 않습니다! 콜백 함수를 추가하는 방식을 사용할 수 있으며, 예제 코드는 다음과 같습니다.

```java
        ListenableFuture<SendResult<String, Object>> future = kafkaTemplate.send(topic, o);
        future.addCallback(result -> logger.info("프로듀서가 topic:{} partition:{}로 메시지를 성공적으로 전송했습니다", result.getRecordMetadata().topic(), result.getRecordMetadata().partition()),
                ex -> logger.error("프로듀서의 메시지 전송이 실패했습니다. 원인: {}", ex.getMessage()));
```

메시지 전송이 실패하면 실패 원인을 확인한 뒤 다시 보내면 됩니다!

또한 Producer의 `retries`(재시도 횟수)에 적절한 값을 설정하는 것을 권장합니다. 일반적으로 3이지만, 메시지 유실을 막으려면 보통 좀 더 크게 설정합니다. 설정하고 나면 네트워크 문제가 생겼을 때 메시지 전송을 자동으로 재시도하여 메시지 유실을 방지할 수 있습니다. 또한 재시도 간격도 설정하는 것이 좋습니다. 간격이 너무 짧으면 재시도 효과가 뚜렷하지 않기 때문입니다. 네트워크가 한 번 흔들리면 3번의 재시도가 순식간에 끝나 버립니다.

#### 소비자가 메시지를 잃어버리는 경우

Kafka는 파티션 내의 각 메시지에 오프셋(offset)을 할당합니다. 소비자가 어디까지 가져왔는지, 비즈니스 로직이 실제로 어디까지 처리했는지, 소비자 그룹이 어떤 오프셋을 커밋했는지, 이 세 가지는 서로 다를 수 있습니다. 커밋된 오프셋은 나중에 소비를 재개할 때 읽기 시작할 위치를 나타냅니다.

![같은 소비자 그룹이 8~11을 가져왔지만 8과 9만 처리를 마쳤습니다. 다음 오프셋 12를 미리 커밋하면 크래시 후 재시작 시 10과 11을 건너뜁니다](../../images/oss/github/javaguide/high-performance/message-queue/kafka-offset-skip.svg)

그림에서 소비자는 8~11을 가져왔고 8과 9만 처리를 마쳤는데, 이미 오프셋 12를 커밋했습니다. 이때 프로세스가 크래시되면 재시작 후 12부터 읽게 되므로 아직 처리하지 못한 10과 11을 건너뛰게 됩니다. 예를 들어 자동 커밋을 켠 상태에서 메시지를 다른 스레드에 넘겨 비동기로 처리하고, 소비 스레드는 계속 `poll()`을 호출하는 경우 이런 상황이 발생할 수 있습니다.

**해결 방법은 꽤 투박합니다. 자동 offset 커밋을 수동으로 끄고, 메시지를 실제로 다 소비한 뒤에 직접 offset을 수동 커밋하는 것입니다.** 그러나 꼼꼼한 분이라면 이렇게 하면 메시지가 다시 소비되는 문제가 생긴다는 것을 알아챘을 것입니다. 예를 들어 메시지를 방금 소비했는데 offset을 커밋하기 전에 소비자가 죽으면, 이 메시지는 이론적으로 두 번 소비됩니다.

#### Kafka가 메시지를 잃어버리는 경우

Kafka가 파티션(Partition)에 다중 복제본(Replica) 메커니즘을 도입했다는 것은 알고 있습니다. 파티션(Partition)의 여러 복제본 중에는 leader라고 불리는 복제본이 하나 있고, 나머지 복제본은 follower라고 부릅니다. 우리가 보낸 메시지는 leader 복제본으로 전송되고, follower 복제본은 leader 복제본에서 메시지를 가져와 동기화합니다. 생산자는 leader 복제본에만 메시지를 보내고, 소비자도 기본적으로 leader 복제본에서 메시지를 읽습니다(Kafka 2.4부터는 설정하면 follower 복제본에서도 읽을 수 있습니다). 다른 복제본은 leader 복제본의 사본이며, 주로 메시지 저장의 안전성을 보장하기 위해 존재한다고 이해하면 됩니다.

**이런 경우를 생각해 봅시다. leader 복제본이 있는 broker가 갑자기 죽으면 follower 복제본 중에서 leader를 다시 뽑아야 하는데, leader의 데이터 중 일부가 아직 follower 복제본에 동기화되지 않았다면 메시지 유실이 발생합니다.**

**acks = all 설정**

해결 방법은 **acks = all**로 설정하는 것입니다. acks는 Kafka 생산자(Producer)의 매우 중요한 매개변수입니다.

`acks=1`로 설정하면 Leader는 메시지를 로컬 로그에 기록한 직후 생산자에게 성공을 확인해 줍니다. [`acks=all`](https://kafka.apache.org/40/configuration/producer-configs/#acks)로 설정하면 Leader는 동기화 복제본 집합(ISR)에 있는 모든 복제본의 확인을 기다립니다. 그렇다면 ISR에 Leader만 남아 있는 경우에도 여러 복제본이 메시지를 저장했다고 보장할 수 있을까요?

**replication.factor >= 3 설정**

leader 복제본의 메시지를 동기화해 갈 follower 복제본이 있도록 보장하기 위해, 보통 topic에 **replication.factor >= 3**을 설정합니다. 이렇게 하면 각 파티션(partition)에 최소 3개의 복제본이 있음을 보장할 수 있습니다. 데이터 중복이 발생하지만 데이터 안전성을 얻을 수 있습니다.

**min.insync.replicas > 1 설정**

[`min.insync.replicas`](https://kafka.apache.org/40/configuration/broker-configs/#min.insync.replicas)는 `acks=all` 쓰기가 성공하기 위해 필요한 최소 동기화 복제본 수를 결정합니다. 예를 들어 2로 설정하면 ISR에 Leader만 남았을 때는 쓰기에 성공할 수 없습니다.

복제본 하나에 장애가 발생해도 쓰기를 계속할 수 있도록, 보통 복제본 수 `replication.factor`를 이 기준값보다 높게 설정합니다. 예를 들어 복제본 3개 중 1개가 ISR에서 빠져도 나머지 2개가 요구 조건을 만족합니다.

한 파티션에 복제본이 3개 있고 `min.insync.replicas=2`이며, 각 쓰기 동안 ISR이 변하지 않는다고 가정해 봅시다. ISR에 복제본이 3개 있을 때 `acks=all`은 몇 개의 복제본이 확인해 줄 때까지 기다려야 할까요?

![최소 동기화 복제본 수가 2이고 ISR이 안정적일 때 acks=all은 ISR의 모든 복제본을 기다리며, ISR에 1개만 남으면 쓰기를 거부합니다](./images/kafka-questions-01/kafka-acks-isr.svg)

**unclean.leader.election.enable = false 설정**

> **Kafka 0.11.0.0 버전부터 unclean.leader.election.enable 매개변수의 기본값이 기존 true에서 false로 변경되었습니다**

처음에 우리가 보낸 메시지는 leader 복제본으로 전송되고 follower 복제본이 leader 복제본에서 메시지를 가져와 동기화한다고 말씀드렸습니다. 여러 follower 복제본 사이의 메시지 동기화 상태는 서로 다릅니다. **unclean.leader.election.enable = false**로 설정하면, leader 복제본에 장애가 발생했을 때 leader와의 동기화 수준이 요구 조건에 미치지 못하는 follower 복제본 중에서는 leader를 선출하지 않으므로 메시지 유실 가능성이 줄어듭니다.

운영 환경에서는 생산자 측 설정도 함께 살펴볼 것을 권장합니다.

- 멱등 생산자(idempotent producer)를 활성화하여, 생산자 재시도로 인해 같은 파티션에 중복 기록되는 것을 방지합니다.
- `delivery.timeout.ms`, `request.timeout.ms`, `linger.ms`를 적절히 설정하여 신뢰성, 지연 시간, 처리량 사이에서 균형을 잡습니다.
- 핵심 업무 메시지는 전송 실패 로그나 로컬 메시지 테이블을 기록하여 이후 보상 처리를 쉽게 합니다.

Kafka의 신뢰성은 어느 한 가지 매개변수가 결정하는 것이 아니라, Topic 복제본, ISR, Producer ACK, Consumer offset 커밋 시점, 그리고 업무 멱등성이 함께 결정합니다.

### Kafka는 메시지가 중복 소비되지 않도록 어떻게 보장하나요?

**kafka에서 메시지 중복 소비가 발생하는 원인:**

- 서버 측에서 이미 소비한 데이터의 offset이 성공적으로 커밋되지 않았습니다(근본 원인).
- Kafka 측에서, 서버가 업무를 처리하는 시간이 길거나 네트워크 연결 문제 등으로 서비스가 멈춘 것(좀비 상태)으로 판단하여 파티션 rebalance가 발생했습니다.

**해결 방안:**

- 메시지를 소비하는 서비스에서 멱등성 검증을 수행합니다. 예를 들어 Redis의 set, MySQL의 기본 키 등 본래 멱등 기능을 가진 수단을 활용합니다. 이 방법이 가장 효과적입니다.
- **`enable.auto.commit`** 매개변수를 false로 설정하여 자동 커밋을 끄고, 개발자가 코드에서 직접 offset을 커밋합니다. 그러면 이런 문제가 생깁니다: **offset은 언제 커밋하는 것이 적절할까요?**
  - 메시지를 처리한 뒤 커밋: 자동 커밋과 마찬가지로 여전히 메시지가 중복 소비될 위험이 있습니다.
  - 메시지를 가져오자마자 커밋: 메시지가 유실될 위험이 있습니다. 메시지 지연이 허용되는 시나리오에서는 보통 이 방식을 사용합니다. 그런 다음 업무가 바쁘지 않은 시간(예: 새벽)에 스케줄 작업으로 데이터를 보완합니다.

## Rebalance에는 어떤 위험이 있나요? 영향을 어떻게 줄이나요?

Consumer Group 내 소비자 수의 변화, 구독 Topic의 변화, 소비자가 오랫동안 heartbeat를 보내지 않는 경우 모두 Rebalance를 유발할 수 있습니다. Rebalance 동안 파티션이 재할당되고 일부 소비자는 소비를 일시 중단하며, 심한 경우 소비 불안정과 중복 소비가 발생할 수 있습니다.

소비자 그룹이 이 파티션에서 커밋한 offset이 10이라고 가정해 보겠습니다. 소비자 A가 offset 10인 메시지를 데이터베이스에 기록했지만, 다음 offset인 11을 미처 커밋하기 전에 파티션이 같은 그룹의 B에게 넘어갔습니다. B는 어디서부터 읽기 시작할까요?

![소비자 그룹이 커밋한 offset은 여전히 10이므로, B가 파티션을 넘겨받으면 A가 이미 처리한 메시지 10을 다시 읽게 됩니다](./images/kafka-questions-01/kafka-rebalance-replay.svg)

일반적인 최적화 방향은 다음과 같습니다.

- 소비자 인스턴스가 빈번하게 올라오고 내려가지 않도록 제어하고, 배포할 때는 가능한 한 롤링 방식으로 나누어 진행합니다.
- `max.poll.interval.ms`를 적절히 설정하여, 한 배치의 메시지 처리가 너무 오래 걸려 소비자가 그룹에서 쫓겨나는 일을 방지합니다.
- 한 번에 가져오는 개수를 제어하여, 너무 많이 가져와서 처리 시간이 heartbeat나 poll 간격을 넘기는 일을 방지합니다.
- static membership(정적 멤버십)이나 더 부드러운 파티션 할당 전략을 사용하여 불필요한 파티션 이동을 줄입니다.
- Rebalance 전후로 offset 커밋과 업무 처리 사이에 여전히 중복이 발생할 수 있으므로, 소비 측은 반드시 멱등이어야 합니다.

면접에서 Rebalance에 대해 질문받았을 때 "소비자에게 파티션을 다시 할당하는 것"이라고만 답해서는 안 됩니다. 더 중요한 것은 Rebalance가 짧은 정지, 중복 소비 위험을 가져온다는 점과, 매개변수·배포 전략·멱등 설계로 그 영향을 줄이는 방법을 분명히 설명하는 것입니다.

## Kafka 재시도 메커니즘

Kafka가 메시지 유실을 방지하는 방법을 설명하면서 Kafka의 재시도 메커니즘을 언급했습니다. 이 부분은 비교적 중요하므로 여기서 다시 자세히 소개하겠습니다.

인터넷에는 Spring Kafka의 기본 재시도 메커니즘에 관한 글이 많지만 대부분 오래된 내용이라 실제 실행 결과와 완전히 다릅니다. 다음은 [spring-kafka-2.9.3](https://mvnrepository.com/artifact/org.springframework.kafka/spring-kafka/2.9.3) 소스 코드를 바탕으로 다시 정리한 내용입니다.

### 소비에 실패하면 어떻게 되나요?

소비 과정에서 메시지 하나의 소비에 예외가 발생하면 뒤따르는 큐의 메시지 소비가 막히지는 않을까요? 그러면 업무가 멈추는 것 아닐까요?

생산자 코드:

```Java
 for (int i = 0; i < 10; i++) {
   kafkaTemplate.send(KafkaConst.TEST_TOPIC, String.valueOf(i))
 }
```

소비자 코드:

```Java
   @KafkaListener(topics = {KafkaConst.TEST_TOPIC},groupId = "apple")
   private void customer(String message) throws InterruptedException {
       log.info("kafka customer:{}",message);
       Integer n = Integer.parseInt(message);
       if (n%5==0){
           throw new  RuntimeException();
       }
   }
```

기본 설정에서는 소비 중 예외가 발생하면 재시도하고, 여러 번 재시도한 뒤에는 현재 메시지를 건너뛰고 이후 메시지의 소비를 계속하며, 현재 메시지에서 계속 멈춰 있지 않습니다. 다음은 소비 로그의 일부이며, `test-0@95`가 여러 번 재시도된 뒤 건너뛰어지는 것을 볼 수 있습니다.

```Java
2023-08-10 12:03:32.918 DEBUG 9700 --- [ntainer#0-0-C-1] o.s.kafka.listener.DefaultErrorHandler   : Skipping seek of: test-0@95
2023-08-10 12:03:32.918 TRACE 9700 --- [ntainer#0-0-C-1] o.s.kafka.listener.DefaultErrorHandler   : Seeking: test-0 to: 96
2023-08-10 12:03:32.918  INFO 9700 --- [ntainer#0-0-C-1] o.a.k.clients.consumer.KafkaConsumer     : [Consumer clientId=consumer-apple-1, groupId=apple] Seeking to offset 96 for partition test-0

```

따라서 어떤 메시지의 소비에 예외가 발생하더라도 Kafka 소비자는 이후 메시지를 계속 소비할 수 있으며 현재 메시지에서 계속 멈춰 있지 않으므로, 업무가 정상적으로 진행됩니다.

### 기본적으로 몇 번 재시도하나요?

기본 설정에서 소비 예외가 발생하면 재시도를 하는데, 재시도 횟수는 몇 번이고 재시도 사이에 시간 간격이 있을까요?

소스 코드를 보면 `FailedRecordTracker` 클래스에 `recovered` 함수가 있고, 재시도 여부를 판단하는 Boolean 값을 반환합니다. 다음은 이 함수에서 재시도 여부를 판단하는 로직입니다.

```java
	@Override
	public boolean recovered(ConsumerRecord<?, ?> record, Exception exception,
	    @Nullable MessageListenerContainer container,
	    @Nullable Consumer<?, ?> consumer) throws InterruptedException {

	    if (this.noRetries) {
         // 재시도를 지원하지 않음
	        attemptRecovery(record, exception, null, consumer);
	        return true;
	    }
     // 이미 실패한 소비 레코드 집합을 가져옴
	    Map < TopicPartition, FailedRecord > map = this.failures.get();
	    if (map == null) {
	        this.failures.set(new HashMap < > ());
	        map = this.failures.get();
	    }
     //  소비 레코드가 속한 Topic과 Partition을 가져옴
	    TopicPartition topicPartition = new TopicPartition(record.topic(), record.partition());
	    FailedRecord failedRecord = getFailedRecordInstance(record, exception, map, topicPartition);
     // 등록된 재시도 리스너에 메시지 전달 실패를 알림
	    this.retryListeners.forEach(rl - >
	        rl.failedDelivery(record, exception, failedRecord.getDeliveryAttempts().get()));
	    // 다음 재시도까지의 시간 간격을 가져옴
    long nextBackOff = failedRecord.getBackOffExecution().nextBackOff();
	    if (nextBackOff != BackOffExecution.STOP) {
	        this.backOffHandler.onNextBackOff(container, exception, nextBackOff);
	        return false;
	    } else {
	        attemptRecovery(record, exception, topicPartition, consumer);
	        map.remove(topicPartition);
	        if (map.isEmpty()) {
	            this.failures.remove();
	        }
	        return true;
	    }
	}
```

여기서 `BackOffExecution.STOP`의 값은 -1입니다.

```java
@FunctionalInterface
public interface BackOffExecution {

	long STOP = -1;
	long nextBackOff();

}
```

`nextBackOff`의 값은 `BackOff` 클래스의 `nextBackOff()` 함수를 호출하여 얻습니다. 현재 실행 횟수가 최대 실행 횟수보다 크면 `STOP`을 반환하며, 즉 이 최대 실행 횟수를 넘어야 재시도를 멈춥니다.

```Java
public long nextBackOff() {
  this.currentAttempts++;
  if (this.currentAttempts <= getMaxAttempts()) {
    return getInterval();
  }
  else {
    return STOP;
  }
}
```

그렇다면 `getMaxAttempts`의 값은 얼마일까요? 처음으로 돌아가 보면, 실행 중 오류가 발생하면 `DefaultErrorHandler`로 들어갑니다. `DefaultErrorHandler`의 기본 생성자는 다음과 같습니다.

```Java
public DefaultErrorHandler() {
  this(null, SeekUtils.DEFAULT_BACK_OFF);
}
```

`SeekUtils.DEFAULT_BACK_OFF`는 다음과 같이 정의되어 있습니다.

```Java
public static final int DEFAULT_MAX_FAILURES = 10;

public static final FixedBackOff DEFAULT_BACK_OFF = new FixedBackOff(0, DEFAULT_MAX_FAILURES - 1);
```

`DEFAULT_MAX_FAILURES`의 값은 10이고 `currentAttempts`는 0부터 9까지이므로 총 10번 실행되며, 각 재시도 사이의 시간 간격은 0입니다.

마지막으로 간단히 정리하면, Kafka 소비자는 기본 설정에서 최대 10번 재시도하고 각 재시도의 시간 간격은 0, 즉 즉시 재시도합니다. 10번 재시도한 뒤에도 메시지를 성공적으로 소비하지 못하면 더 이상 재시도하지 않으며, 해당 메시지는 소비 실패로 간주됩니다.

### 재시도 횟수와 시간 간격을 사용자 정의하려면 어떻게 하나요?

위 코드에서 알 수 있듯이, 기본 오류 처리기의 재시도 횟수와 시간 간격은 `FixedBackOff`가 제어하며, `FixedBackOff`는 `DefaultErrorHandler`가 초기화될 때의 기본값입니다. 따라서 재시도 횟수와 시간 간격을 사용자 정의하려면 `DefaultErrorHandler`를 초기화할 때 사용자 정의 `FixedBackOff`를 전달하면 됩니다. `KafkaListenerContainerFactory`를 새로 구현하고 `setCommonErrorHandler`를 호출하여 새로운 사용자 정의 오류 처리기를 설정하면 됩니다.

```Java
@Bean
public KafkaListenerContainerFactory kafkaListenerContainerFactory(ConsumerFactory<String, String> consumerFactory) {
    ConcurrentKafkaListenerContainerFactory factory = new ConcurrentKafkaListenerContainerFactory();
    // 재시도 시간 간격과 횟수를 사용자 정의
    FixedBackOff fixedBackOff = new FixedBackOff(1000, 5);
    factory.setCommonErrorHandler(new DefaultErrorHandler(fixedBackOff));
    factory.setConsumerFactory(consumerFactory);
    return factory;
}
```

### 재시도에 실패한 뒤 알림(alert)을 보내려면 어떻게 하나요?

재시도 실패 후의 로직을 사용자 정의하려면 직접 구현해야 합니다. 다음은 간단한 예제로, `DefaultErrorHandler`의 `handleRemaining` 함수를 오버라이드하여 사용자 정의 알림 등의 작업을 추가합니다.

```Java
@Slf4j
public class DelErrorHandler extends DefaultErrorHandler {

    public DelErrorHandler(FixedBackOff backOff) {
        super(null,backOff);
    }

    @Override
    public void handleRemaining(Exception thrownException, List<ConsumerRecord<?, ?>> records, Consumer<?, ?> consumer, MessageListenerContainer container) {
        super.handleRemaining(thrownException, records, consumer, container);
        log.info("여러 번 재시도했으나 실패했습니다");
        // 사용자 정의 작업
    }
}
```

`DefaultErrorHandler`는 기본으로 제공되는 오류 처리기일 뿐이며, Spring Kafka는 `CommonErrorHandler` 인터페이스도 제공합니다. `CommonErrorHandler`를 직접 구현하면 더 다양한 사용자 정의 작업을 수행할 수 있어 유연성이 매우 높습니다. 예를 들어 오류 유형에 따라 서로 다른 재시도 로직과 업무 로직을 구현할 수 있습니다.

### 재시도에 실패한 데이터는 어떻게 다시 처리하나요?

최대 재시도 횟수에 도달하면 데이터는 그대로 건너뛰어지고 다음 메시지로 진행됩니다. 코드를 수정한 뒤 재시도에 실패했던 이 데이터들을 어떻게 다시 소비할 수 있을까요?

**데드 레터 큐(Dead Letter Queue, 약칭 DLQ)** 는 메시지 미들웨어의 특수한 큐입니다. 주로 소비자가 올바르게 처리하지 못하는 메시지, 보통은 메시지 형식 오류, 처리 실패, 소비 타임아웃 등으로 메시지가 "버려지거나" "죽은" 경우를 처리하는 데 사용됩니다. 메시지가 큐에 들어가면 소비자가 처리를 시도합니다. 처리에 실패하거나 일정 재시도 횟수를 넘겨도 성공적으로 처리되지 않으면, 메시지는 영구적으로 버려지는 대신 데드 레터 큐로 보내질 수 있습니다. 데드 레터 큐에서는 정상적으로 소비되지 못한 이 메시지들을 추가로 분석하고 처리하여, 문제를 파악하고 오류를 수정하며 적절한 조치를 취할 수 있습니다.

`@RetryableTopic`은 Spring Kafka의 애너테이션으로, 특정 Topic이 메시지 재시도를 지원하도록 설정하는 데 사용되며 재시도는 이 애너테이션으로 처리하는 것을 더 권장합니다.

```Java
// 5번 재시도, 재시도 간격 100밀리초, 최대 간격 1초
@RetryableTopic(
        attempts = "5",
        backoff = @Backoff(delay = 100, maxDelay = 1000)
)
@KafkaListener(topics = {KafkaConst.TEST_TOPIC}, groupId = "apple")
private void customer(String message) {
    log.info("kafka customer:{}", message);
    Integer n = Integer.parseInt(message);
    if (n % 5 == 0) {
        throw new RuntimeException();
    }
    System.out.println(n);
}
```

최대 재시도 횟수에 도달한 뒤에도 메시지를 성공적으로 처리하지 못하면 메시지는 해당하는 데드 레터 큐로 전송됩니다. 데드 레터 큐의 처리는 `@DltHandler`로 할 수도 있고, `@KafkaListener`로 다시 소비할 수도 있습니다.

## 참고

- Kafka 공식 문서: <https://kafka.apache.org/documentation/>
- Geek Time 『Kafka 핵심 기술과 실전』(중국어 유료 강의) 제11강: 무손실 메시지 설정은 어떻게 구현하나요?
