---
title: Redis로 지연 작업(Delayed Task)을 구현하려면?
description: Redis 기반 지연 작업 구현의 두 가지 방안인 만료 이벤트 리스닝과 Redisson 지연 큐를 상세히 설명하고, 각 방안의 장단점, 신뢰성 문제, 적합한 시나리오를 분석합니다.
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis 지연 작업,지연 큐,만료 이벤트 리스닝,Redisson DelayedQueue,주문 타임아웃,스케줄링 작업
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-delayed-task.md

Redis로 지연 작업 기능을 구현하는 방법은 크게 다음 두 가지입니다.

1. Redis 만료 이벤트 리스닝
2. Redisson에 내장된 지연 큐

면접에서는 먼저 이 두 가지 방안을 고민했지만, Redis 만료 이벤트 리스닝 방식에는 문제가 많다는 것을 알게 되어 최종적으로 Redisson에 내장된 DelayedQueue 방안을 선택했다고 말하면 됩니다.

이때 면접관이 관련된 문제를 꼬리 질문으로 던질 수 있는데, 뒤에서 다루므로 미리 준비해 두면 됩니다.

또한 아래에서 소개하는 문제들 외에도 Redis 관련 자주 나오는 문제를 모두 복습해 두기를 권합니다. 면접관이 Redis의 다른 문제를 덤으로 물어볼 가능성도 배제할 수 없습니다.

### Redis 만료 이벤트 리스닝으로 지연 작업 기능을 구현하는 원리는?

Redis 2.0에서 발행/구독(pub/sub) 기능이 도입되었습니다. pub/sub에는 **channel(채널)** 이라는 개념이 있는데, 메시지 큐의 **topic(토픽)** 과 비슷합니다.

pub/sub에는 발행자(publisher)와 구독자(subscriber, 소비자라고도 함)라는 두 가지 역할이 있습니다.

- 발행자는 `PUBLISH`로 지정한 channel에 메시지를 전달합니다.
- 구독자는 `SUBSCRIBE`로 관심 있는 channel을 구독합니다. 또한 구독자는 하나 이상의 channel을 구독할 수 있습니다.

![Redis 발행/구독(pub/sub) 기능](https://oss.javaguide.cn/github/javaguide/database/redis/redis-pub-sub.png)

pub/sub 모드에서 생산자는 메시지를 보낼 channel을 지정해야 하고, 소비자는 해당 channel을 구독해서 메시지를 받습니다.

Redis에는 기본 channel이 많이 있는데, 이 channel들에는 우리가 작성한 코드가 아니라 Redis 자체가 메시지를 보냅니다. 그중 `__keyevent@0__:expired`는 key의 만료 이벤트를 감시하는 기본 channel입니다. 즉 key가 만료되면 Redis는 `__keyevent@<db>__:expired` channel에 key 만료 이벤트를 발행합니다.

이 channel만 구독하면 만료된 key의 메시지를 받을 수 있고, 이를 통해 지연 작업 기능을 구현할 수 있습니다.

이 기능은 Redis 공식적으로 **keyspace notifications**라고 부르며, Redis의 키와 값의 변화를 실시간으로 모니터링하는 용도입니다.

### Redis 만료 이벤트 리스닝으로 지연 작업 기능을 구현하면 어떤 결함이 있나요?

**1. 시간 정확성이 떨어집니다**

공식 문서의 한 대목이 시간 정확성이 떨어지는 이유를 설명해 줍니다. 주소는 <https://redis.io/docs/manual/keyspace-notifications/#timing-of-expired-events> 입니다.

![Redis 만료 이벤트](https://oss.javaguide.cn/github/javaguide/database/redis/redis-timing-of-expired-events.png)

이 내용의 핵심은 만료 이벤트 메시지가 key가 만료되자마자 바로 발행되는 것이 아니라, Redis 서버가 key를 삭제할 때 발행된다는 것입니다.

일반적으로 쓰이는 만료 데이터 삭제 전략은 두 가지입니다.

1. **지연 삭제(Lazy Deletion)**: key를 꺼낼 때만 데이터의 만료 여부를 검사합니다. CPU에는 가장 유리하지만, 만료된 key가 너무 많이 삭제되지 않고 남아 있을 수 있습니다.
2. **주기적 삭제(Periodic Deletion)**: 일정 시간마다 key 일부를 뽑아 만료된 key를 삭제합니다. 또한 Redis는 내부적으로 삭제 작업의 실행 시간과 빈도를 제한해서 삭제 작업이 CPU 시간에 미치는 영향을 줄입니다.

주기적 삭제는 메모리에 더 유리하고 지연 삭제는 CPU에 더 유리합니다. 둘 다 장단점이 있어서 Redis는 **주기적 삭제 + 지연 삭제**를 함께 사용합니다.

따라서 key에 만료 시간을 설정했는데 지정한 시간이 되어도 key가 아직 삭제되지 않았고, 그래서 만료 이벤트가 발행되지 않는 상황이 생길 수 있습니다.

**2. 메시지 유실**

Redis pub/sub 모드의 메시지는 영속화를 지원하지 않는다는 점에서 메시지 큐와 다릅니다. Redis의 pub/sub 모드에서 발행자는 지정한 채널로 메시지를 보내고, 구독자는 해당 채널을 리스닝해서 메시지를 받습니다. 구독자가 없을 때 메시지는 그대로 버려지며 Redis에 저장되지 않습니다.

**3. 여러 서비스 인스턴스에서 메시지 중복 소비**

Redis의 pub/sub 모드는 현재 브로드캐스트 모드만 있습니다. 즉 생산자가 특정 채널에 메시지를 발행하면 그 채널을 구독하는 모든 소비자가 그 메시지를 받습니다.

이때 여러 서비스 인스턴스가 메시지를 중복 처리하는 문제에 주의해야 하며, 이는 코드 개발량과 유지보수 난이도를 높입니다.

### Redisson 지연 큐의 원리는 무엇이고, 어떤 장점이 있나요?

Redisson은 오픈 소스 Java용 Redis 클라이언트로, 여러 종류의 분산 락 구현이나 지연 큐처럼 바로 쓸 수 있는 기능을 많이 제공합니다.

Redisson에 내장된 지연 큐 RDelayedQueue를 이용하면 지연 작업 기능을 구현할 수 있습니다.

Redisson의 지연 큐 RDelayedQueue는 Redis의 SortedSet을 기반으로 구현됩니다. SortedSet은 정렬된 집합으로, 각 요소에 요소의 가중치를 나타내는 점수(score)를 설정할 수 있습니다. Redisson은 이 특성을 이용해 지연 실행이 필요한 작업을 SortedSet에 넣고, 해당 만료 시간을 점수로 설정합니다.

Redisson은 주기적으로 `zrangebyscore` 명령어로 SortedSet에서 만료된 요소를 스캔한 뒤, 이 만료된 요소들을 SortedSet에서 제거하고 준비 완료 메시지 리스트에 추가합니다. 준비 완료 메시지 리스트는 블로킹 큐이며, 메시지가 들어오면 소비자가 그것을 감지합니다. 이렇게 하면 소비자가 SortedSet 전체를 폴링하지 않아도 되므로 실행 효율이 높아집니다.

Redis 만료 이벤트 리스닝으로 지연 작업을 구현하는 방식과 비교하면, 이 방식에는 다음과 같은 장점이 있습니다.

1. **메시지 유실 가능성이 줄어듭니다**: DelayedQueue의 메시지는 영속화되므로 Redis가 다운되더라도 영속화 메커니즘에 따라 일부 메시지만 유실될 수 있어 영향이 크지 않습니다. 물론 데이터베이스를 스캔하는 방법을 보완 수단으로 함께 쓸 수도 있습니다.
2. **메시지 중복 소비 문제가 없습니다**: 모든 클라이언트가 같은 대상 큐에서 작업을 가져가므로 중복 소비 문제가 없습니다.

Redisson에 내장된 지연 큐와 비교하면, 메시지 큐는 메시지 소비의 신뢰성을 보장하고 메시지 생산자와 소비자의 수를 제어하는 등의 방법으로 더 높은 처리량과 더 강한 신뢰성을 얻을 수 있으므로, 실제 프로젝트에서는 메시지 큐의 지연 메시지 방안을 우선적으로 사용합니다.
