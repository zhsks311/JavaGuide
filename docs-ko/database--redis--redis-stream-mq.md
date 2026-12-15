---
title: Redis로 메시지 큐를 구현하려면?
description: Redis를 메시지 큐로 사용하는 세 가지 방식인 List, Pub/Sub, Stream을 설명합니다. 운영 환경급 MQ의 핵심 능력과 비교하고, Redis 5.0 Stream의 Consumer Group, ACK 메커니즘, Kafka/RabbitMQ와의 적용 시나리오 차이를 자세히 다룹니다.
category: 데이터베이스
tag:
  - Redis
  - 메시지 큐
head:
  - - meta
    - name: keywords
      content: Redis 메시지 큐,Redis Stream,Redis List,Redis Pub/Sub,메시지 큐,Consumer Group,ACK 메커니즘,XREADGROUP,XADD,XACK
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-stream-mq.md

먼저 결론부터 말씀드리면, **가능은 하지만 구체적인 시나리오에 따라 다릅니다. Kafka, RabbitMQ 같은 전문 메시지 큐와 비교하면 부족한 부분이 있습니다.**

본격적으로 소개하기 전에 먼저 살펴보겠습니다. **운영 환경급 MQ에는 어떤 핵심 능력이 필요할까요?**

| 능력 차원             | 정의                                         | 핵심 지표/특징                                  |
| :-------------------- | :------------------------------------------- | :---------------------------------------------- |
| **영속성**            | 메시지가 기록된 뒤 프로세스/노드 장애로 유실되지 않음 | 동기 플러시/다중 복제본 확인, RPO ≈ 0           |
| **최소 한 번 전달**   | 메시지가 결국 소비되며 중복을 허용함         | 소비자 멱등성과 함께 사용해야 함                |
| **소비 확인**         | 소비자가 처리 성공을 명시적으로 알림         | ACK 메커니즘, 타임아웃 재시도, 데드 레터 큐     |
| **메시지 재시도**     | 소비에 실패하면 자동으로 다시 전달할 수 있음 | 백오프 전략, 최대 재시도 횟수, 데드 레터 이동   |
| **Consumer Group**    | 여러 소비자가 협력해 소비하고, 장애 시 자동 전환됨 | 그룹 내 로드 밸런싱, 파티션 할당, Rebalance     |
| **메시지 적체 능력**  | 생산 속도 > 소비 속도일 때의 버퍼링 능력     | 디스크 저장, TTL, 적체 알림                     |
| **순서 보장**         | 메시지가 전송된 순서대로 소비됨              | 파티션 내 순서/전역 순서, 순서 뒤바뀜의 대가    |
| **확장성**            | 수평 확장으로 처리량이나 재해 복구 능력을 높임 | 샤딩 메커니즘, 무상태 Broker, 동적 확장/축소    |

Redis는 MQ를 구현하는 여러 방식을 제공합니다. 초기의 `List`에서 `Pub/Sub`을 거쳐, Redis 5.0에서 새로 추가된 `Stream` 데이터 구조(정렬된 연결 리스트 기반으로 구현되며 Consumer Group과 ACK 메커니즘을 지원하여 경량 메시지 큐를 구축하는 데 사용할 수 있음)에 이르기까지 다양합니다.

### 1단계: 초기에는 List 데이터 구조 사용

**Redis 2.0 이전에는 Redis로 메시지 큐를 만들고 싶다면 List로 구현하는 방법뿐이었습니다.**

`RPUSH/LPOP` 또는 `LPUSH/RPOP`만으로 간단한 메시지 큐를 구현할 수 있습니다.

```bash
# 생산자가 메시지 생산
> RPUSH myList msg1 msg2
(integer) 2
> RPUSH myList msg3
(integer) 3
# 소비자가 메시지 소비
> LPOP myList
"msg1"
```

하지만 `RPUSH/LPOP` 또는 `LPUSH/RPOP` 방식에는 성능 문제가 있습니다. 메시지를 소비하려면 `RPOP`이나 `LPOP`을 계속 폴링하며 호출해야 합니다. List가 비어 있을 때는 대부분의 폴링 요청이 무의미한 요청이 되므로, 이 방식은 시스템 자원을 크게 낭비합니다.

그래서 Redis는 `BLPOP`, `BRPOP` 같은 블로킹 읽기 명령(B-Blocking이 붙은 것은 모두 블로킹 방식입니다)도 제공하며, 타임아웃 파라미터도 지원합니다. List가 비어 있으면 Redis 서버는 결과를 즉시 반환하지 않고, List에 새 데이터가 들어올 때까지 기다렸다가 반환하거나 최대 타임아웃 시간만큼 기다린 뒤 빈 값을 반환합니다. 타임아웃을 0으로 설정하면 메시지가 꺼내질 때까지 무한정 기다립니다.

```bash
# 타임아웃은 10초
# 데이터가 있으면 즉시 반환하고, 없으면 최대 10초 동안 대기
> BRPOP myList 10
null
```

List로 구현한 메시지 큐는 기능이 너무 단순해서, 메시지 확인 메커니즘 같은 기능은 직접 구현해야 합니다. **가장 치명적인 점은 하나의 메시지를 여러 소비자가 소비하는 것(브로드캐스트)을 지원하지 않는다는 것이며, 메시지가 한번 꺼내지면 사라지기 때문에 소비자의 처리가 실패하면 메시지가 영구적으로 유실된다는 것입니다.**

### 2단계: Pub/Sub(발행/구독) 모드 도입

**Redis 2.0에서는 발행/구독(Pub/Sub) 기능을 도입하여, List로 구현한 메시지 큐에 브로드캐스트 메커니즘이 없다는 문제를 해결했습니다.**

![Redis 발행/구독(Pub/Sub) 기능](https://oss.javaguide.cn/github/javaguide/database/redis/redis-pub-sub.png)

Pub/Sub에는 **Channel(채널)** 이라는 개념이 도입되었고, 발행/구독 메커니즘은 이 Channel을 기반으로 구현됩니다.

Pub/Sub에는 발행자(Publisher)와 구독자(Subscriber, 소비자라고도 함)라는 두 가지 역할이 있습니다.

- 발행자는 `PUBLISH`로 지정한 Channel에 메시지를 전달합니다.
- 구독자는 `SUBSCRIBE`로 관심 있는 Channel을 구독합니다. 구독자는 하나 이상의 Channel을 구독할 수 있습니다.

즉, 여러 소비자가 같은 Channel을 구독할 수 있고, 생산자가 이 Channel에 메시지를 발행하면 모든 구독자가 받을 수 있습니다.

여기서는 Redis 클라이언트 3개를 띄워 간단히 시연해 보겠습니다.

![Pub/Sub으로 메시지 큐를 구현하는 시연](https://oss.javaguide.cn/github/javaguide/database/redis/redis-pubsub-message-queue.png)

Pub/Sub은 유니캐스트와 브로드캐스트를 모두 지원하며, Channel에 대한 간단한 정규식 매칭도 지원합니다.

Pub/Sub에는 치명적인 결함이 있습니다. **보내고 나면 잊어버리는 방식이라서 영속성과 신뢰성 보장이 전혀 없다는 점입니다.** 메시지가 발행될 때 어떤 소비자가 오프라인이거나 네트워크가 잠깐 흔들리면, 그 메시지는 해당 소비자에게 영원히 사라집니다. 또한 **ACK 메커니즘이 없어** 소비자가 성공적으로 처리했는지 알 수 없으며, **메시지 적체** 문제는 말할 것도 없습니다. 따라서 Pub/Sub은 신뢰성 요구가 매우 낮은 실시간 알림에만 적합하며, 중요한 업무용 메시지 큐로는 절대 사용해서는 안 됩니다.

### 3단계: Redis 5.0에서 Stream 추가

Redis 5.0에서는 `Stream` 데이터 구조가 새로 추가되었습니다. 이는 Radix Tree(기수 트리)로 구현된 정렬된 메시지 로그로, Consumer Group과 ACK 메커니즘을 기본적으로 지원하여 경량 메시지 큐를 구축하는 데 사용할 수 있습니다.

**왜 Radix Tree를 사용할까요?** 왜 계속 `List/LinkedList`를 쓰지 않는지 궁금해하는 분이 많습니다.

1. **메모리를 극도로 압축**: `Stream`의 메시지 ID(예: `1625000000000-0`)는 순서가 매우 엄격하고 접두사가 크게 겹칩니다. Radix Tree는 압축된 접두사 트리로, 접두사가 같은 노드를 병합합니다. 반면 List/LinkedList는 원소마다 완전한 연결 리스트 노드 오버헤드가 필요하고, ID 접두사가 반복되는 특성을 활용해 공간을 절약할 수도 없습니다.
2. **효율적인 검색**: 수백만 건 규모의 메시지가 적체된 상황에서도 Radix Tree는 매우 높은 조회 효율을 유지합니다. 이것이 `Stream`이 대용량 범위 조회(`XRANGE`)를 지원할 수 있는 밑바탕입니다. 반면 `List/LinkedList`는 양 끝에서만 조작할 수 있어 ID 범위로 효율적으로 조회할 수 없고, `XRANGE`를 실행하려면 리스트 전체를 순회해야 합니다.

Stream은 Kafka 등 전문 MQ의 핵심 개념을 차용했습니다.

1. **Consumer Group**: 메시지를 여러 소비자에게 로드 밸런싱하고, 장애 시 자동 전환을 지원합니다.
2. **영속성**: RDB와 AOF로 Redis가 재시작된 뒤에도 메시지가 유실되지 않도록 할 수 있습니다(`appendfsync` 설정에 따라 다르며, `everysec` 모드에서는 보통 최대 1초 분량의 데이터가 유실될 수 있습니다).
3. **ACK 메커니즘**: 소비자는 메시지를 처리한 뒤 수동으로 `XACK`를 실행해 확인해야 하며, 그렇지 않으면 메시지가 `Pending List`에 남습니다. 이를 통해 메시지가 최소 한 번은 성공적으로 소비되도록 보장합니다.
4. **메시지 되감기와 이전**: `XRANGE`로 시간 범위에 따라 메시지를 되감아 볼 수 있고, `XCLAIM`으로 대기 중인 메시지를 다른 소비자에게 넘겨 처리할 수 있습니다.

> 🌈 버전 변화:
>
> - Redis 8.2: `XACKDEL`, `XDELEX`, `XADD`, `XTRIM` 명령이 스트림 작업이 여러 Consumer Group과 어떻게 상호작용할지 세밀하게 제어할 수 있게 하여, 다양한 애플리케이션 전반의 메시지 처리 조정을 단순화합니다.
> - Redis 8.6: 멱등 메시지 처리(최대 한 번 생산)를 지원하여, 최소 한 번 전달 모드를 사용할 때 중복 항목이 생기는 것을 방지합니다. 이 기능으로 신뢰할 수 있는 메시지 제출과 자동 중복 제거를 구현할 수 있습니다.

`Stream`의 구조는 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/redis-stream-structure.png)

이것은 정렬된 메시지 연결 리스트이며, 각 메시지에는 고유한 ID와 그에 대응하는 내용이 있습니다. ID는 타임스탬프와 시퀀스 번호의 조합으로, 메시지의 고유성과 증가하는 순서를 보장합니다. 내용은 하나 이상의 키-값 쌍(Hash 기본 데이터 타입과 유사)으로, 메시지의 데이터를 저장합니다.

그림에 등장하는 몇 가지 개념을 간단히 설명하겠습니다.

- `Consumer Group`: 여러 소비자를 조직하고 관리하는 데 사용합니다. Consumer Group 자체는 메시지를 처리하지 않고 메시지를 소비자에게 분배하며, 실제 소비는 소비자가 수행합니다.
- `last_delivered_id`: Consumer Group의 현재 소비 위치를 나타내는 커서입니다. Consumer Group 안의 어느 소비자든 메시지를 읽으면 last_delivered_id가 앞으로 이동합니다.
- `pending_ids`: 클라이언트가 소비했지만 아직 ack하지 않은 메시지의 ID를 기록합니다.

다음은 `Stream`을 메시지 큐로 사용할 때 자주 쓰는 명령입니다.

- `XADD`: 스트림에 새 메시지를 추가합니다.
- `XREAD`: 스트림에서 메시지를 읽습니다.
- `XREADGROUP`: Consumer Group에서 메시지를 읽습니다.
- `XRANGE`: 메시지 ID 범위에 따라 스트림의 메시지를 읽습니다.
- `XREVRANGE`: `XRANGE`와 비슷하지만 결과를 반대 순서로 반환합니다.
- `XDEL`: 스트림에서 메시지를 삭제합니다.
- `XTRIM`: 스트림의 길이를 잘라냅니다. 트리밍 전략(`MAXLEN`/`MINID`)을 지정할 수 있습니다.
- `XLEN`: 스트림의 길이를 가져옵니다.
- `XGROUP CREATE`: Consumer Group을 생성합니다.
- `XGROUP DESTROY`: Consumer Group을 삭제합니다.
- `XGROUP DELCONSUMER`: Consumer Group에서 소비자 하나를 삭제합니다.
- `XGROUP SETID`: Consumer Group에 새로운 마지막 전달 메시지 ID를 설정합니다.
- `XACK`: Consumer Group의 메시지가 처리되었음을 확인합니다.
- `XPENDING`: Consumer Group에서 대기 중인(확인되지 않은) 메시지를 조회합니다.
- `XCLAIM`: 대기 중인 메시지를 한 소비자에서 다른 소비자로 이전합니다.
- `XINFO`: 스트림(`XINFO STREAM`), Consumer Group(`XINFO GROUPS`), 소비자(`XINFO CONSUMERS`)의 상세 정보를 가져옵니다.

다음 시퀀스 다이어그램은 Stream Consumer Group의 메시지 흐름과 ACK 메커니즘을 보여 줍니다.

```mermaid
sequenceDiagram
    participant P as Producer
    participant R as Redis Stream<br/>(my_stream)
    participant CG as Consumer Group<br/>(group_a)
    participant C1 as Consumer-1
    participant C2 as Consumer-2

    %% 메시지 생산
    P->>R: XADD my_stream * field value
    R-->>P: ID = 1001 반환

    %% 새 메시지 소비
    C1->>R: XREADGROUP GROUP group_a consumer-1<br/>STREAMS my_stream >
    R-->>C1: 메시지 1001 반환

    Note over CG: 1️⃣ last_delivered_id가 1001로 이동
    Note over CG: 2️⃣ 1001이 PEL (Pending Entries List)에 들어감

    %% 정상 소비
    alt 정상 처리 완료
        C1->>R: XACK my_stream group_a 1001
        R-->>C1: OK
        Note over CG: 1001이 PEL에서 제거됨
    else 소비자 장애
        Note over C1: ACK 없이 연결 끊김
        Note over CG: 1001이 여전히 PEL에 남아 있음<br/>idle time이 계속 증가

        C2->>R: XPENDING my_stream group_a
        R-->>C2: 1001 + idle time 반환

        C2->>R: XCLAIM my_stream group_a consumer-2 60000 1001
        R-->>C2: 1001 반환

        Note over CG: 1001이 consumer-2로 이전됨

        C2->>R: XACK my_stream group_a 1001
        R-->>C2: OK
    end

```

종합하면 `Stream`은 이미 메시지 큐의 기본 요건을 충족할 수 있습니다. 다만 `Stream`을 실제로 사용할 때는 다음 사항에 유의해야 합니다.

1. **영속성 한계**: Redis 5.0의 Stream은 RDB/AOF 비동기 영속화에 의존하므로, 장애 복구 시 아직 영속화되지 않은 최근 메시지가 유실될 수 있습니다(`appendfsync` 설정에 따라 다름). AOF의 `everysec` 모드에서는 보통 최대 1초 분량의 데이터가 유실될 수 있습니다.
2. **메시지 적체 제한**: Redis Stream의 데이터는 메모리에 저장되므로 서버 메모리 용량의 제약을 받습니다. 디스크 기반으로 저장하는 Kafka와 비교하면 Redis Stream은 대량 적체 시나리오에 적합하지 않습니다.
3. **Consumer Group 관리**: Consumer Group의 상태 정보(예: `last_delivered_id`)는 주기적으로 관리해야 하며, 오랫동안 처리되지 않은 Pending 메시지는 메모리를 차지합니다.

다음 표는 Redis Stream과 일반적인 MQ를 비교한 것입니다.

| 항목             | Redis Stream                     | RabbitMQ                              | Kafka                                       | 인메모리 큐                     |
| :--------------- | :------------------------------- | :------------------------------------ | :------------------------------------------ | :------------------------------ |
| **처리량**       | 높음(십만 단위 QPS)              | 중간(만 단위 QPS)                     | **매우 높음(백만 단위, 파티션 수평 확장)**  | 매우 높음(CPU/메모리에 제한)    |
| **지연 시간**    | **극히 낮음(서브밀리초 수준)**   | **낮음(마이크로초/밀리초 수준, 실시간성 강함)** | 중간(밀리초 수준, 배치 처리 영향)           | 극히 낮음(나노초/마이크로초 수준) |
| **영속성**       | 지원(RDB/AOF 비동기)             | 지원(디스크)                          | **강력히 지원(네이티브 디스크 순차 쓰기)**  | 없음                            |
| **메시지 적체**  | 보통(메모리 제한)                | 중간(적체가 많으면 성능 저하가 뚜렷함) | **매우 강함(TB급 디스크 저장, 성능 안정)**  | 나쁨(OOM 발생 쉬움)             |
| **메시지 되감기** | 지원(ID/시간 기준)               | **미지원(전통적인 큐 모드에서)**      | **강력히 지원(Offset/시간 기준)**           | 미지원                          |
| **신뢰성**       | 중간(AOF 데이터 유실 위험)       | **높음(Confirm/확인 메커니즘이 성숙함)** | **매우 높음(다중 복제본 + 강한 일관성 설정)** | 낮음                            |
| **운영 복잡도**  | 낮음(Redis만 운영하면 됨)        | 중간(Erlang 환경, 클러스터 관리)      | 높음(ZK 또는 KRaft에 의존)                  | 극히 낮음                       |
| **적합한 시나리오** | 경량, 저지연, 이미 Redis를 사용 중인 경우 | **복잡한 라우팅, 높은 신뢰성, 금융 업무** | **빅데이터, 로그 집계, 고처리량 스트림 처리** | 프로세스 내 분리, 극한의 성능 요구 |

### 정리

**처음의 질문으로 돌아가 보겠습니다. Redis는 과연 MQ로 쓸 수 있을까요?**

- **업무가 단순하고 규모가 작으며 극한의 성능을 추구하고**, 극히 낮은 확률의 데이터 유실을 감수할 수 있다면 **Redis Stream**을 사용하는 것이 최선입니다. MQ를 배포하고 유지하는 비용을 아낄 수 있고, 기존 Redis 구성 요소를 재사용할 수 있기 때문입니다(MQ가 필요한 프로젝트 대부분은 보통 Redis도 필요합니다).
- **금융급 업무이거나 데이터 규모가 방대하고 메시지가 절대 유실되지 않도록 엄격히 보장해야 한다면** 반드시 **Kafka, RabbitMQ** 같은 더 성숙한 MQ를 선택해야 합니다.

Redis의 자주 나오는 핵심 지식과 면접 문제를 더 정리한 글은 필자가 쓴 아래 글들에서 읽어 보실 수 있습니다.

- [Redis 자주 나오는 면접 문제 정리(상)](https://javaguide.cn/database/redis/redis-questions-01.html "Redis 자주 나오는 면접 문제 정리(상)")(Redis 기초, 활용, 데이터 타입, 영속화 메커니즘, 스레드 모델 등)
- [Redis 자주 나오는 면접 문제 정리(하)](https://javaguide.cn/database/redis/redis-questions-02.html "Redis 자주 나오는 면접 문제 정리(하)")(Redis 트랜잭션, 성능 최적화, 운영 환경 문제, 클러스터, 사용 규범 등)
- [Redis로 지연 작업을 구현하는 방법](https://javaguide.cn/database/redis/redis-delayed-task.html "Redis로 지연 작업을 구현하는 방법")
- [Redis 5가지 기본 데이터 타입 상세 설명](https://javaguide.cn/database/redis/redis-data-structures-01.html "Redis 5가지 기본 데이터 타입 상세 설명")
- [Redis 3가지 특수 데이터 타입 상세 설명](https://javaguide.cn/database/redis/redis-data-structures-02.html "Redis 3가지 특수 데이터 타입 상세 설명")
- [Redis는 왜 Skip List로 Sorted Set을 구현할까](https://javaguide.cn/database/redis/redis-skiplist.html "Redis는 왜 Skip List로 Sorted Set을 구현할까")
- [Redis 영속화 메커니즘 상세 설명](https://javaguide.cn/database/redis/redis-persistence.html "Redis 영속화 메커니즘 상세 설명")
- [Redis 메모리 단편화 상세 설명](https://javaguide.cn/database/redis/redis-memory-fragmentation.html "Redis 메모리 단편화 상세 설명")
- [Redis 자주 발생하는 블로킹 원인 정리](https://javaguide.cn/database/redis/redis-common-blocking-problems-summary.html "Redis 자주 발생하는 블로킹 원인 정리")
