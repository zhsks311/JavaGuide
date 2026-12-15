---
title: Redis 면접 단골 질문 정리(하)
description: "최신 Redis 면접 질문 정리(하): Redis 트랜잭션 원리, 성능 최적화(pipeline/Lua/bigkey/hotkey), 캐시 관통/브레이크다운/눈사태 해결 방안, 슬로우 쿼리와 메모리 단편화, Redis Sentinel과 Cluster 클러스터를 깊이 있게 다룹니다. 백엔드 기술 면접을 수월하게 대비하세요!"
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis 면접 질문,Redis 트랜잭션,Redis 성능 최적화,Redis 캐시 관통,Redis 캐시 브레이크다운,Redis 캐시 눈사태,Redis bigkey,Redis hotkey,Redis 슬로우 쿼리,Redis 메모리 단편화,Redis 클러스터,Redis Sentinel,Redis Cluster,Redis pipeline,Redis Lua 스크립트
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-questions-02.md

## Redis 트랜잭션

### Redis 트랜잭션이란 무엇인가요?

Redis의 트랜잭션은 다음과 같이 이해할 수 있습니다. **Redis 트랜잭션은 여러 명령 요청을 하나로 묶는 기능을 제공합니다. 그리고 묶인 모든 명령을 순서대로 실행하며 중간에 끊기지 않습니다.**

Redis 트랜잭션은 실제 개발에서 거의 쓰이지 않으며 기능도 애매하므로, 우리가 흔히 이해하는 관계형 데이터베이스의 트랜잭션과 혼동하면 안 됩니다.

Redis 트랜잭션은 전통적인 관계형 데이터베이스 트랜잭션처럼 실패 시 롤백하는 메커니즘을 제공하지 않으며, 지속성은 Redis 자체의 영속화 메커니즘에 의존합니다. 트랜잭션 안의 각 명령은 Redis 서버와 네트워크 통신을 하며, 이 명령들은 서버 측에서 먼저 큐에 쌓였다가 EXEC가 실행될 때 순서대로 연속 실행됩니다.

일상적인 개발에서 Redis 트랜잭션은 사용하지 않는 것을 권장합니다.

### Redis 트랜잭션은 어떻게 사용하나요?

Redis는 **`MULTI`, `EXEC`, `DISCARD`, `WATCH`** 등의 명령으로 트랜잭션(Transaction) 기능을 구현할 수 있습니다.

```bash
> MULTI
OK
> SET PROJECT "JavaGuide"
QUEUED
> GET PROJECT
QUEUED
> EXEC
1) OK
2) "JavaGuide"
```

[`MULTI`](https://redis.io/commands/multi) 명령 뒤에는 여러 명령을 입력할 수 있으며, Redis는 이 명령들을 즉시 실행하지 않고 큐에 넣어 두었다가 [`EXEC`](https://redis.io/commands/exec) 명령을 호출하면 모든 명령을 실행합니다.

이 과정은 다음과 같습니다.

1. 트랜잭션 시작(`MULTI`)
2. 명령 큐잉(Redis를 일괄 조작하는 명령을 선입선출(FIFO) 순서로 실행)
3. 트랜잭션 실행(`EXEC`)

[`DISCARD`](https://redis.io/commands/discard) 명령으로 트랜잭션을 취소할 수도 있으며, 이 명령은 트랜잭션 큐에 저장된 모든 명령을 비웁니다.

```bash
> MULTI
OK
> SET PROJECT "JavaGuide"
QUEUED
> GET PROJECT
QUEUED
> DISCARD
OK
```

[`WATCH`](https://redis.io/commands/watch) 명령으로 지정한 Key를 감시할 수 있으며, `EXEC` 명령으로 트랜잭션을 실행할 때 `WATCH`로 감시 중인 Key가 **다른 클라이언트/Session**에 의해 수정되었다면 트랜잭션 전체가 실행되지 않습니다.

```bash
# 클라이언트 1
> SET PROJECT "RustGuide"
OK
> WATCH PROJECT
OK
> MULTI
OK
> SET PROJECT "JavaGuide"
QUEUED

# 클라이언트 2
# 클라이언트 1이 EXEC 명령으로 트랜잭션을 커밋하기 전에 PROJECT의 값을 수정
> SET PROJECT "GoGuide"

# 클라이언트 1
# 수정 실패. PROJECT의 값이 클라이언트 2에 의해 수정되었기 때문
> EXEC
(nil)
> GET PROJECT
"GoGuide"
```

다만 **WATCH**와 **트랜잭션**이 같은 Session 안에 있고, **WATCH**로 감시 중인 Key를 수정하는 작업이 트랜잭션 내부에서 일어난다면 그 트랜잭션은 성공적으로 실행될 수 있습니다(관련 issue: [WATCH 명령이 MULTI 명령을 만났을 때의 서로 다른 동작](https://github.com/Snailclimb/JavaGuide/issues/1714)(중국어 글)).

트랜잭션 내부에서 WATCH로 감시 중인 Key를 수정하는 경우:

```bash
> SET PROJECT "JavaGuide"
OK
> WATCH PROJECT
OK
> MULTI
OK
> SET PROJECT "JavaGuide1"
QUEUED
> SET PROJECT "JavaGuide2"
QUEUED
> SET PROJECT "JavaGuide3"
QUEUED
> EXEC
1) OK
2) OK
3) OK
127.0.0.1:6379> GET PROJECT
"JavaGuide3"
```

트랜잭션 외부에서 WATCH로 감시 중인 Key를 수정하는 경우:

```bash
> SET PROJECT "JavaGuide"
OK
> WATCH PROJECT
OK
> SET PROJECT "JavaGuide2"
OK
> MULTI
OK
> GET USER
QUEUED
> EXEC
(nil)
```

Redis 공식 사이트의 관련 소개 [https://redis.io/topics/transactions](https://redis.io/topics/transactions)는 다음과 같습니다.

![Redis 트랜잭션](https://oss.javaguide.cn/github/javaguide/database/redis/redis-transactions.png)

### Redis 트랜잭션은 원자성을 지원하나요?

Redis의 트랜잭션은 우리가 흔히 이해하는 관계형 데이터베이스의 트랜잭션과 다릅니다. 트랜잭션에는 네 가지 특성이 있다고 알려져 있습니다. **1. 원자성**, **2. 격리성**, **3. 지속성**, **4. 일관성**.

1. **원자성(Atomicity)**: 트랜잭션은 가장 작은 실행 단위이며 분할할 수 없습니다. 트랜잭션의 원자성은 동작이 모두 완료되거나 전혀 영향을 주지 않도록 보장합니다.
2. **격리성(Isolation)**: 데이터베이스에 동시 접근할 때 한 사용자의 트랜잭션이 다른 트랜잭션의 간섭을 받지 않으며, 동시에 실행되는 트랜잭션들 사이에서 데이터베이스는 서로 독립적입니다.
3. **지속성(Durability)**: 트랜잭션이 커밋된 후 그것이 데이터베이스의 데이터에 일으킨 변경은 영구적이며, 데이터베이스에 장애가 발생해도 그 변경에 아무런 영향이 없어야 합니다.
4. **일관성(Consistency)**: 트랜잭션 실행 전후에 데이터가 일관되게 유지되며, 여러 트랜잭션이 같은 데이터를 읽은 결과가 동일합니다.

Redis 트랜잭션은 실행 중 오류가 발생하더라도, 실행 과정에서 오류가 난 명령을 제외한 나머지 명령은 정상적으로 실행됩니다. 그리고 Redis 트랜잭션은 롤백(roll back) 작업을 지원하지 않습니다. 따라서 Redis 트랜잭션은 사실 원자성을 만족하지 않습니다.

Redis 공식 사이트에서도 왜 롤백을 지원하지 않는지 설명합니다. 간단히 말해 Redis 개발자들은 롤백을 지원할 필요가 없다고 생각했고, 이렇게 하는 편이 더 단순하고 편리하며 성능도 더 좋다는 것입니다. Redis 개발자들은 명령 실행 오류가 있더라도 운영 중이 아니라 개발 과정에서 발견되어야 한다고 생각합니다.

![Redis는 왜 롤백을 지원하지 않는가](https://oss.javaguide.cn/github/javaguide/database/redis/redis-rollback.png)

**관련 issue**:

- [issue#452: Redis 트랜잭션이 원자성을 만족하지 않는 문제에 관하여](https://github.com/Snailclimb/JavaGuide/issues/452)(중국어 글)
- [Issue#491: Redis에 트랜잭션 롤백이 없는 것에 관하여?](https://github.com/Snailclimb/JavaGuide/issues/491)(중국어 글)

### Redis 트랜잭션은 지속성을 지원하나요?

Redis가 Memcached와 다른 매우 중요한 점은 Redis가 영속화를 지원하며 3가지 영속화 방식을 지원한다는 것입니다.

- 스냅샷(snapshotting, RDB)
- 추가 전용 파일(append-only file, AOF)
- RDB와 AOF의 혼합 영속화(Redis 4.0에서 추가)

RDB 영속화에 비해 AOF 영속화는 실시간성이 더 좋습니다. Redis 설정 파일에는 세 가지 AOF 영속화 방식(`fsync` 정책)이 있으며 각각 다음과 같습니다.

```bash
appendfsync always    # 데이터 수정이 발생할 때마다 메인 스레드가 fsync를 직접 호출해 AOF 파일을 동기화(디스크에 기록)하고, fsync가 끝나면 반환합니다. always는 백그라운드 스레드가 아닌 메인 스레드가 실행하므로 Redis 성능을 심각하게 떨어뜨립니다
appendfsync everysec  # 1초마다 fsync 함수를 호출해 AOF 파일을 한 번 동기화합니다
appendfsync no        # 운영체제가 동기화 시점을 결정하도록 맡기며, 보통 30초에 한 번입니다
```

AOF 영속화의 `fsync` 정책이 no나 everysec일 때는 데이터 유실이 발생할 수 있습니다. always에서는 기본적으로 지속성 요구를 만족할 수 있지만 성능이 너무 나빠 실제 개발에서는 사용하지 않습니다.

따라서 Redis 트랜잭션의 지속성 역시 보장할 방법이 없습니다.

### Redis 트랜잭션의 결함은 어떻게 해결하나요?

Redis는 2.6 버전부터 Lua 스크립트 실행을 지원하며, 그 기능은 트랜잭션과 매우 비슷합니다. Lua 스크립트를 이용해 여러 Redis 명령을 일괄 실행할 수 있으며, 이 Redis 명령들은 Redis 서버에 제출되어 한 번에 실행이 완료되므로 네트워크 오버헤드가 크게 줄어듭니다.

Lua 스크립트 한 덩어리는 하나의 명령 실행으로 볼 수 있고, Lua 스크립트가 실행되는 동안에는 다른 스크립트나 Redis 명령이 동시에 실행되지 않으므로, 다른 명령이 끼어들거나 방해하지 않도록 보장합니다.

다만 Lua 스크립트가 실행 중 오류가 나서 중간에 종료되면 오류 이후의 명령은 실행되지 않습니다. 그리고 오류 이전에 실행된 명령은 취소할 수 없으므로, 관계형 데이터베이스에서 실행에 실패하면 롤백할 수 있는 것과 같은 원자성 효과는 얻을 수 없습니다. 따라서 **엄밀히 말하면 Lua 스크립트로 Redis 명령을 일괄 실행하는 것도 실제로는 원자성을 완전히 만족하지는 않습니다.**

Lua 스크립트의 명령이 모두 실행되도록 하려면 구문과 명령이 모두 올바른지 보장해야 합니다.

또한 Redis 7.0에서는 [Redis functions](https://redis.io/docs/latest/develop/programmability/functions-intro/) 기능이 추가되었습니다. Redis functions는 Lua보다 더 강력한 스크립트로 볼 수 있습니다.

## ⭐️Redis 성능 최적화(중요)

아래에서 소개하는 내용 외에 괜찮은 글 두 편을 더 추천합니다.

- [당신의 Redis는 정말 느려졌나요? 성능 최적화는 어떻게 하나 - 알리바바 개발자](https://mp.weixin.qq.com/s/nNEuYw0NlYGhuKKKKoWfcQ)(중국어 글)
- [Redis 흔한 블로킹 원인 정리 - JavaGuide](https://javaguide.cn/database/redis/redis-common-blocking-problems-summary.html)(중국어 글)

### 배치 작업으로 네트워크 전송 줄이기

Redis 명령 하나의 실행은 다음 4단계로 단순화할 수 있습니다.

1. 명령 전송
2. 명령 큐잉
3. 명령 실행
4. 결과 반환

이 중 1단계와 4단계에 걸리는 시간의 합을 **Round Trip Time(RTT, 왕복 시간)**이라고 하며, 데이터가 네트워크로 전송되는 시간을 말합니다.

배치 작업을 사용하면 네트워크 전송 횟수를 줄여 네트워크 오버헤드를 효과적으로 낮추고 RTT를 크게 줄일 수 있습니다.

또한 RTT를 줄이는 것 외에도, 명령을 한 번 보내는 socket I/O 비용 역시 비교적 높으며(컨텍스트 스위칭이 수반되고 `read()`와 `write()` 시스템 콜이 발생합니다), 배치 작업은 socket I/O 비용도 줄일 수 있습니다. 이는 공식 문서의 pipeline 소개에도 언급되어 있습니다. <https://redis.io/docs/manual/pipelining/>

#### 네이티브 배치 작업 명령

Redis에는 배치 작업을 네이티브로 지원하는 명령이 몇 가지 있습니다. 예를 들면 다음과 같습니다.

- `MGET`(지정한 하나 이상의 key의 값을 가져옴), `MSET`(지정한 하나 이상의 key의 값을 설정),
- `HMGET`(지정한 해시 테이블에서 하나 이상의 지정한 필드의 값을 가져옴), `HMSET`(하나 이상의 field-value 쌍을 지정한 해시 테이블에 동시에 설정),
- `SADD`(지정한 집합에 하나 이상의 요소를 추가)
- ……

다만 Redis 공식 샤딩 클러스터 솔루션인 Redis Cluster에서는 이런 네이티브 배치 작업 명령을 사용할 때 해결해야 할 작은 문제가 있을 수 있습니다. 예를 들어 `MGET`은 모든 key가 같은 **hash slot(해시 슬롯)**에 있다고 보장할 수 없어서, `MGET`도 여전히 여러 번의 네트워크 전송이 필요할 수 있고 원자적 작업도 보장되지 않습니다. 그래도 배치가 아닌 작업에 비하면 네트워크 전송 횟수를 상당히 절약할 수 있습니다.

전체 단계의 단순화된 버전은 다음과 같습니다(보통 Redis 클라이언트가 구현하므로 직접 구현할 필요는 없습니다).

1. key에 대응하는 모든 hash slot을 찾습니다.
2. 각각 해당 Redis 노드에 `MGET` 요청을 보내 데이터를 가져옵니다.
3. 모든 요청의 실행이 끝나기를 기다린 뒤, 입력 key의 순서와 같도록 결과 데이터를 다시 조립하여 반환합니다.

이렇게 여러 번 네트워크 전송이 일어나는 문제를 해결하려면 key와 slot의 관계를 직접 관리하는 방법을 흔히 씁니다. 다만 이 방식은 그다지 유연하지 않고 성능은 올라가지만 시스템 복잡도도 함께 올라갑니다.

> Redis Cluster는 일관된 해싱(Consistent Hashing)을 사용하지 않고 **해시 슬롯 파티셔닝**을 사용하며, 모든 키-값 쌍은 하나의 **hash slot(해시 슬롯)**에 속합니다. 클라이언트가 명령 요청을 보낼 때는 먼저 key를 통해 위의 계산 공식으로 해당 해시 슬롯을 찾은 다음 해시 슬롯과 노드의 매핑 관계를 조회하면 대상 Redis 노드를 찾을 수 있습니다.
>
> 저는 [Redis 클러스터 상세 설명(유료)](https://javaguide.cn/database/redis/redis-cluster.html)(중국어 글)에서 Redis Cluster 부분을 자세히 소개했으니 관심 있는 분들은 살펴보세요.

#### pipeline

배치 작업을 지원하지 않는 명령에는 **pipeline(파이프라인)**을 이용해 Redis 명령 묶음을 하나의 그룹으로 포장할 수 있습니다. 이 Redis 명령들은 Redis 서버에 한 번에 제출되므로 네트워크 전송이 한 번만 필요합니다. 다만 한 번의 배치 작업에 포함되는 **요소 개수**(예: 500개 이내이며, 실제로는 요소의 바이트 수와도 관련 있습니다)를 적절히 제어해 네트워크로 전송되는 데이터량이 너무 커지지 않게 해야 합니다.

`MGET`, `MSET` 같은 네이티브 배치 작업 명령과 마찬가지로 pipeline도 Redis Cluster에서 사용할 때 작은 문제가 있습니다. 이유도 비슷하게 모든 key가 같은 **hash slot(해시 슬롯)**에 있다고 보장할 수 없기 때문입니다. 사용하려면 클라이언트가 key와 slot의 관계를 직접 관리해야 합니다.

네이티브 배치 작업 명령과 pipeline에는 차이가 있으므로 사용할 때 주의해야 합니다.

- 네이티브 배치 작업 명령은 원자적 작업이지만 pipeline은 비원자적 작업입니다.
- pipeline은 서로 다른 명령을 묶을 수 있지만 네이티브 배치 작업 명령은 그럴 수 없습니다.
- 네이티브 배치 작업 명령은 Redis 서버가 지원하여 구현하지만, pipeline은 서버와 클라이언트가 함께 구현해야 합니다.

pipeline과 Redis 트랜잭션의 비교도 덧붙이겠습니다.

- 트랜잭션은 원자적 작업이고 pipeline은 비원자적 작업입니다. 서로 다른 두 트랜잭션은 동시에 실행되지 않지만 pipeline은 교차(interleaved) 방식으로 동시에 실행될 수 있습니다.
- Redis 트랜잭션에서는 각 명령을 모두 서버로 보내야 하지만 Pipeline은 한 번만 보내면 되므로 요청 횟수가 더 적습니다.

> 트랜잭션은 하나의 원자적 작업으로 볼 수 있지만 사실 원자성을 만족하지는 않습니다. Redis에서 원자적 작업이라고 할 때는 주로 이 작업(예: 트랜잭션, Lua 스크립트)이 다른 작업(예: 다른 트랜잭션, Lua 스크립트)에 방해받지 않는다는 뜻이며, 이 작업 안의 모든 쓰기 명령이 전부 실행되거나 전부 실행되지 않는다는 것까지 완전히 보장하지는 않습니다. 이는 주로 Redis가 롤백 작업을 지원하지 않기 때문입니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/redis-pipeline-vs-transaction.png)

또한 pipeline은 실행 순서에 의존 관계가 있는 명령 묶음에는 적합하지 않습니다. 예를 들어 앞 명령의 결과를 뒤 명령에서 사용해야 한다면 pipeline으로는 요구를 만족할 수 없습니다. 이런 요구에는 **Lua 스크립트**를 사용할 수 있습니다.

#### Lua 스크립트

Lua 스크립트도 여러 명령의 배치 작업을 지원합니다. Lua 스크립트 한 덩어리는 하나의 명령 실행으로 볼 수 있으며 **원자적 작업**으로 볼 수 있습니다. 즉 Lua 스크립트가 실행되는 동안에는 다른 스크립트나 Redis 명령이 동시에 실행되지 않으므로 다른 명령이 끼어들거나 방해하지 않도록 보장하며, 이는 pipeline에는 없는 특성입니다.

또한 Lua 스크립트는 명령으로 값을 읽은 뒤 Lua 스크립트 안에서 처리하는 것과 같은 간단한 로직 처리를 지원하는데, 이 역시 pipeline에는 없는 특성입니다.

다만 Lua 스크립트에도 다음과 같은 결함이 있습니다.

- Lua 스크립트가 실행 중 오류가 나서 중간에 종료되면 이후 작업은 진행되지 않지만 이미 발생한 쓰기 작업은 취소되지 않으므로, Lua 스크립트를 사용하더라도 데이터베이스 롤백과 같은 원자성은 구현할 수 없습니다.
- Redis Cluster에서는 Lua 스크립트의 원자적 작업도 보장되지 않습니다. 이유 역시 모든 key가 같은 **hash slot(해시 슬롯)**에 있다고 보장할 수 없기 때문입니다.

### 대량의 key가 한꺼번에 만료되는 문제

앞에서 말씀드렸듯이 만료 key에 대해 Redis는 **주기적 삭제 + 지연(lazy) 삭제** 전략을 사용합니다.

주기적 삭제를 실행하는 중에 갑자기 만료 key가 대량으로 나타나면, 이 주기적 작업 스레드가 Redis 메인 스레드에서 실행되기 때문에 클라이언트 요청은 만료 key를 정리하는 주기적 작업 스레드가 끝나기를 기다려야 합니다. 그래서 클라이언트 요청이 제때 처리되지 못하고 응답 속도가 느려집니다.

**어떻게 해결할까요?** 일반적인 방법은 두 가지입니다.

1. key에 무작위 만료 시간을 설정합니다.
2. lazy-free(지연 삭제/지연 해제)를 활성화합니다. lazy-free 기능은 Redis 4.0부터 도입되었으며, Redis가 key가 사용하던 메모리를 비동기 방식으로 지연 해제하도록 하고 이 작업을 별도의 하위 스레드에 맡겨 메인 스레드가 블로킹되지 않게 하는 것을 말합니다.

개인적으로는 lazy-free 활성화 여부와 관계없이 key에 무작위 만료 시간을 설정하기를 권장합니다.

### Redis bigkey(큰 Key)

#### bigkey란 무엇인가요?

간단히 말해 어떤 key에 대응하는 value가 차지하는 메모리가 크면 그 key를 bigkey로 볼 수 있습니다. 구체적으로 얼마나 커야 큰 것일까요? 그다지 정확하지는 않은 참고 기준이 있습니다.

- String 타입의 value가 1MB를 초과
- 복합 타입(List, Hash, Set, Sorted Set 등)의 value에 포함된 요소가 5000개를 초과(다만 복합 타입의 value는 포함된 요소가 많다고 해서 반드시 메모리를 더 많이 차지하는 것은 아닙니다).

![bigkey 판정 기준](https://oss.javaguide.cn/github/javaguide/database/redis/bigkey-criterion.png)

#### bigkey는 어떻게 생기며 어떤 위험이 있나요?

bigkey는 보통 다음과 같은 이유로 생깁니다.

- 프로그램 설계가 부적절한 경우. 예를 들어 용량이 큰 파일에 해당하는 바이너리 데이터를 String 타입으로 직접 저장하는 경우입니다.
- 비즈니스 데이터 규모를 충분히 고려하지 않은 경우. 예를 들어 컬렉션 타입을 사용하면서 데이터 양이 빠르게 늘어날 것을 고려하지 않은 경우입니다.
- 불필요한 데이터를 제때 정리하지 않은 경우. 예를 들어 해시에 쓸모없는 키-값 쌍이 대량으로 쌓여 있는 경우입니다.

bigkey는 더 많은 메모리 공간과 대역폭을 소모할 뿐 아니라 성능에도 상당히 큰 영향을 줍니다.

[Redis 흔한 블로킹 원인 정리](database--redis--redis-common-blocking-problems-summary.md)(중국어 글)에서 큰 key가 블로킹 문제도 일으킨다고 언급했습니다. 구체적으로는 다음 세 가지 측면에서 나타납니다.

1. 클라이언트 타임아웃 블로킹: Redis는 명령을 단일 스레드로 처리하는데 큰 key를 조작하면 시간이 오래 걸려 Redis가 블로킹되고, 클라이언트 입장에서는 오랫동안 응답이 없는 것으로 보입니다.
2. 네트워크 블로킹: 큰 key를 가져올 때마다 발생하는 네트워크 트래픽이 큽니다. key 하나의 크기가 1MB이고 초당 접근 횟수가 1000이라면 초당 1000MB의 트래픽이 발생하는데, 일반적인 기가비트 네트워크 카드를 쓰는 서버에는 재앙적인 수준입니다.
3. 워커 스레드 블로킹: del로 큰 key를 삭제하면 워커 스레드가 블로킹되어 이후 명령을 처리할 수 없습니다.

큰 key로 인한 블로킹 문제는 마스터-슬레이브 동기화와 클러스터 확장에도 추가로 영향을 줄 수 있습니다.

정리하면 큰 key가 가져오는 잠재적 문제는 매우 많으므로 Redis에 bigkey가 존재하지 않도록 최대한 피해야 합니다.

#### bigkey는 어떻게 찾나요?

**1. Redis 기본 제공 `--bigkeys` 파라미터로 찾기.**

```bash
# redis-cli -p 6379 --bigkeys

# Scanning the entire keyspace to find biggest keys as well as
# average sizes per key type.  You can use -i 0.1 to sleep 0.1 sec
# per 100 SCAN commands (not usually needed).

[00.00%] Biggest string found so far '"ballcat:oauth:refresh_auth:f6cdb384-9a9d-4f2f-af01-dc3f28057c20"' with 4437 bytes
[00.00%] Biggest list   found so far '"my-list"' with 17 items

-------- summary -------

Sampled 5 keys in the keyspace!
Total key length in bytes is 264 (avg len 52.80)

Biggest   list found '"my-list"' has 17 items
Biggest string found '"ballcat:oauth:refresh_auth:f6cdb384-9a9d-4f2f-af01-dc3f28057c20"' has 4437 bytes

1 lists with 17 items (20.00% of keys, avg size 17.00)
0 hashs with 0 fields (00.00% of keys, avg size 0.00)
4 strings with 4831 bytes (80.00% of keys, avg size 1207.75)
0 streams with 0 entries (00.00% of keys, avg size 0.00)
0 sets with 0 members (00.00% of keys, avg size 0.00)
0 zsets with 0 members (00.00% of keys, avg size 0.00
```

이 명령의 실행 결과를 보면, 이 명령은 Redis의 모든 key를 스캔(Scan)하므로 Redis 성능에 약간 영향을 줍니다. 또한 이 방식은 데이터 구조별 top 1 bigkey(메모리를 가장 많이 차지하는 String 데이터 타입, 요소가 가장 많은 복합 데이터 타입)만 찾을 수 있습니다. 그런데 key의 요소가 많다고 해서 메모리도 많이 차지한다는 뜻은 아니므로 구체적인 비즈니스 상황에 따라 추가로 판단해야 합니다.

운영 환경에서 이 명령을 실행할 때는 Redis에 미치는 영향을 줄이기 위해 `-i` 파라미터로 스캔 빈도를 제어해야 합니다. `redis-cli -p 6379 --bigkeys -i 3`은 스캔 과정에서 매번 스캔한 뒤 3초씩 쉰다는 뜻입니다.

**2. Redis 기본 제공 SCAN 명령 사용하기**

`SCAN` 명령은 일정한 패턴과 개수에 따라 일치하는 key를 반환합니다. key를 얻은 뒤에는 `STRLEN`, `HLEN`, `LLEN` 등의 명령으로 길이나 멤버 수를 확인할 수 있습니다.

| 데이터 구조 | 명령 | 복잡도 | 결과(해당 key) |
| ---------- | ------ | ------ | ------------------ |
| String | STRLEN | O(1) | 문자열 값의 길이 |
| Hash | HLEN | O(1) | 해시 테이블의 필드 수 |
| List | LLEN | O(1) | 리스트 요소 수 |
| Set | SCARD | O(1) | 집합 요소 수 |
| Sorted Set | ZCARD | O(1) | 정렬 집합의 요소 수 |

컬렉션 타입에는 `MEMORY USAGE` 명령(Redis 4.0+)도 사용할 수 있으며, 이 명령은 키-값 쌍이 차지하는 메모리 공간을 반환합니다.

**3. 오픈소스 도구로 RDB 파일 분석하기.**

RDB 파일을 분석해 big key를 찾는 방식입니다. 이 방안은 Redis가 RDB 영속화를 사용한다는 것이 전제입니다.

인터넷에 바로 가져다 쓸 수 있는 코드/도구가 있습니다.

- [redis-rdb-tools](https://github.com/sripathikrishnan/redis-rdb-tools): Python으로 작성된, Redis의 RDB 스냅샷 파일을 분석하는 도구입니다.
- [rdb_bigkeys](https://github.com/weiyanwei412/rdb_bigkeys): Go 언어로 작성된, Redis의 RDB 스냅샷 파일을 분석하는 도구로 성능이 더 좋습니다.

**4. 퍼블릭 클라우드의 Redis 분석 서비스 활용하기.**

퍼블릭 클라우드의 Redis 서비스를 사용 중이라면 key 분석 기능을 제공하는지 확인해 보세요(대체로 제공합니다).

여기서는 알리바바 클라우드 Redis를 예로 들면, bigkey 실시간 분석과 탐지를 지원하며 문서 주소는 <https://www.alibabacloud.com/help/zh/apsaradb-for-redis/latest/use-the-real-time-key-statistics-feature>입니다.

![알리바바 클라우드 Key 분석](https://oss.javaguide.cn/github/javaguide/database/redis/aliyun-key-analysis.png)

#### bigkey는 어떻게 처리하나요?

bigkey의 일반적인 처리 및 최적화 방법은 다음과 같습니다(이 방법들은 함께 사용할 수 있습니다).

- **bigkey 분할**: bigkey 하나를 여러 개의 작은 key로 나눕니다. 예를 들어 필드가 수만 개 들어 있는 Hash를 일정한 전략(예: 이중 해싱)으로 여러 Hash로 분할합니다.
- **수동 정리**: Redis 4.0+에서는 `UNLINK` 명령으로 하나 이상의 지정한 key를 비동기로 삭제할 수 있습니다. Redis 4.0 미만에서는 `SCAN` 명령과 `DEL` 명령을 결합해 여러 배치로 나누어 삭제하는 것을 고려할 수 있습니다.
- **적합한 데이터 구조 사용**: 예를 들어 파일 바이너리 데이터는 String으로 저장하지 않고, 페이지 UV 집계에는 HyperLogLog를, 상태 정보(0/1) 저장에는 Bitmap을 사용합니다.
- **lazy-free(지연 삭제/지연 해제) 활성화**: lazy-free 기능은 Redis 4.0부터 도입되었으며, Redis가 key가 사용하던 메모리를 비동기 방식으로 지연 해제하도록 하고 이 작업을 별도의 하위 스레드에 맡겨 메인 스레드가 블로킹되지 않게 하는 것을 말합니다.

### Redis hotkey(핫 Key)

#### hotkey란 무엇인가요?

어떤 key의 접근 횟수가 많고 다른 key보다 눈에 띄게 많다면 그 key를 **hotkey(핫 Key)**로 볼 수 있습니다. 예를 들어 Redis 인스턴스가 초당 처리하는 요청이 5000건에 달하는데 그중 특정 key 하나의 초당 접근량이 2000건이나 된다면 그 key는 hotkey로 볼 수 있습니다.

hotkey가 생기는 주된 이유는 특정 핫 데이터의 접근량이 폭증하기 때문이며, 대형 실시간 검색어 이슈나 타임 세일(플래시 세일)에 참여하는 상품 등이 그 예입니다.

#### hotkey는 어떤 위험이 있나요?

hotkey를 처리하려면 많은 CPU와 대역폭이 사용되어 같은 인스턴스의 다른 요청의 지연에 영향을 줍니다. 처리 능력을 초과하면 보통 먼저 요청 대기, 타임아웃, 처리량 저하로 나타나며, Redis가 반드시 곧바로 다운된다는 뜻은 아닙니다. 애플리케이션이 타임아웃 후 무제한으로 재시도하거나 원본 소스(DB)로 되돌아가 조회하면 부하가 데이터베이스로 전파될 수도 있습니다.

점검할 때는 접근 횟수만 봐서는 안 됩니다. 복잡한 명령을 고빈도로 실행하면 CPU가 더 쉽게 고갈되고, 큰 value를 자주 읽으면 대역폭이 먼저 가득 찰 수 있습니다. 또한 **읽기 핫스팟과 쓰기 핫스팟**을 구분해야 합니다. 로컬 캐시는 주로 읽기 요청을 분담할 수 있을 뿐 같은 key에 쓰기가 집중되는 문제를 직접 해결하지는 못합니다.

따라서 hotkey는 시스템 성능의 병목 지점이 될 가능성이 크므로 따로 최적화하여 시스템의 고가용성과 안정성을 확보해야 합니다.

#### hotkey는 어떻게 찾나요?

**1. Redis 기본 제공 `--hotkeys` 파라미터로 찾기.**

`redis-cli --hotkeys`는 `SCAN`으로 key를 순회하면서 `OBJECT FREQ`를 읽어 빈도 값이 높은 후보 key를 찾습니다. **반환되는 counter는 LFU의 근사 빈도 값이며 실제 접근 횟수가 아니고 QPS로 직접 환산할 수도 없습니다.**

이 방안을 사용하려면 Redis Server의 `maxmemory-policy`가 `allkeys-lfu` 또는 `volatile-lfu`로 설정되어 있어야 하며, 그렇지 않으면 다음과 같은 오류가 발생합니다.

```bash
# redis-cli -p 6379 --hotkeys

# Scanning the entire keyspace to find hot keys as well as
# average sizes per key type.  You can use -i 0.1 to sleep 0.1 sec
# per 100 SCAN commands (not usually needed).

Error: ERR An LFU maxmemory policy is not selected, access frequency not tracked. Please note that when switching between policies at runtime LRU and LFU data will take some time to adjust.
```

Redis에는 LFU 기반 축출 정책이 두 가지 있습니다.

1. **volatile-lfu (least frequently used)**: 만료 시간이 설정된 데이터 집합(`server.db[i].expires`)에서 가장 덜 자주 사용된 데이터를 골라 축출합니다.
2. **allkeys-lfu (least frequently used)**: 메모리가 새로 쓰는 데이터를 담기에 부족할 때 키 공간에서 가장 덜 자주 사용된 key를 제거합니다.

핫스팟을 점검하려는 목적만으로 운영 인스턴스의 축출 정책을 직접 수정하지 마세요. 메모리가 상한에 도달했을 때의 동작이 바뀌기 때문입니다. 인스턴스가 이미 LFU를 사용 중이라면 스캔 속도를 제한할 수 있습니다.

```bash
redis-cli -h 127.0.0.1 -p 6379 --hotkeys -i 0.1
```

LFU 카운트는 확률적으로 증가하고 설정에 따라 시간이 지나며 감소하므로 최근 접근 열기를 비교하는 데 적합합니다. 스캔에도 시간과 추가 요청이 필요하며 어느 한 순간의 전체 트래픽 스냅샷이 아니므로 짧게 나타났다 사라지는 핫스팟은 놓칠 수 있습니다. 클러스터에서 점검할 때는 노드 범위도 명확히 해야 하며, 슬레이브 노드의 통계가 마스터 노드의 읽기 트래픽을 직접 대표하지는 않습니다. 메커니즘 설명은 [OBJECT FREQ](https://redis.io/docs/latest/commands/object-freq/), [LFU 축출 정책](https://redis.io/docs/latest/develop/reference/eviction/#lfu-eviction), [Redis CLI 문서](https://redis.io/docs/latest/develop/tools/cli/)를 참고하세요.

**2. `MONITOR` 명령 사용하기.**

`MONITOR`는 서버가 처리하는 명령을 실시간으로 출력하며, 짧은 시간 동안 수집해 key별로 집계하는 데 쓸 수 있습니다. 완전한 감사 로그는 아니며 일부 명령은 기록되지 않습니다.

이 명령은 Redis 성능에 미치는 영향이 크므로 `MONITOR`를 장시간 켜 두면 안 됩니다(운영 환경에서는 이 명령을 신중하게 사용하길 권장합니다).

```bash
# redis-cli
127.0.0.1:6379> MONITOR
OK
1683638260.637378 [0 172.17.0.1:61516] "ping"
1683638267.144236 [0 172.17.0.1:61518] "smembers" "mySet"
1683638268.941863 [0 172.17.0.1:61518] "smembers" "mySet"
1683638269.551671 [0 172.17.0.1:61518] "smembers" "mySet"
1683638270.646256 [0 172.17.0.1:61516] "ping"
1683638270.849551 [0 172.17.0.1:61518] "smembers" "mySet"
1683638271.926945 [0 172.17.0.1:61518] "smembers" "mySet"
1683638274.276599 [0 172.17.0.1:61518] "smembers" "mySet2"
1683638276.327234 [0 172.17.0.1:61518] "smembers" "mySet"
```

짧게 진단해야 할 때는 수집 시간과 파일 크기를 제한하고, 수집이 끝난 뒤 오프라인으로 집계할 수 있습니다. 이 방법은 켜 둔 동안의 요청만 볼 수 있어 그 이전에 이미 사라진 핫스팟은 복원할 수 없으며, 출력에 비즈니스 파라미터가 포함될 수 있으므로 접근 권한을 통제해야 합니다. 성능 영향은 [MONITOR 공식 설명](https://redis.io/docs/latest/commands/monitor/)을 참고하세요.

**3. 오픈소스 프로젝트 활용하기.**

징둥 리테일의 [hotkey](https://gitee.com/jd-platform-opensource/hotkey) 프로젝트는 hotkey 탐지뿐 아니라 hotkey 처리도 지원합니다.

![징둥 리테일이 공개한 오픈소스 hotkey](https://oss.javaguide.cn/github/javaguide/database/redis/jd-hotkey.png)

**4. 비즈니스 상황에 따라 미리 예측하기.**

비즈니스 상황에 따라 일부 hotkey를 미리 예측할 수 있습니다. 예를 들어 타임 세일 이벤트에 참여하는 상품 데이터 등입니다. 다만 돌발적인 핫 뉴스 이슈처럼 모든 hotkey의 출현을 예측할 수는 없습니다.

**5. 클라이언트 또는 프록시 계층에서 수집하기.**

통합 SDK나 Proxy에서 시간 윈도우별로 key의 읽기/쓰기 횟수를 기록한 뒤 여러 인스턴스의 데이터를 취합할 수 있습니다. 단일 인스턴스는 자신의 트래픽만 볼 수 있으므로 전역 핫스팟을 얻으려면 집계 기준과 윈도우를 통일해야 하고, 로컬 캐시에 적중한 뒤의 비즈니스 접근량은 Redis가 받은 요청량과 같지 않다는 점에 유의해야 합니다.

이 방식은 지속적인 관측에 적합하지만 수집 및 집계 로직을 유지보수해야 합니다. 샘플링과 크기가 제한된 카운팅 구조로 오버헤드를 제어할 수 있으며, 각 key의 통계를 상한 없이 저장하거나 모든 원본 key를 모니터링 지표의 레이블로 사용해서는 안 됩니다.

**6. 퍼블릭 클라우드의 Redis 분석 서비스 활용하기.**

퍼블릭 클라우드의 Redis 서비스를 사용 중이라면 key 분석 기능을 제공하는지 확인해 보세요(대체로 제공합니다).

여기서는 알리바바 클라우드 Redis를 예로 들면, hotkey 실시간 분석과 탐지를 지원하며 문서 주소는 <https://www.alibabacloud.com/help/zh/apsaradb-for-redis/latest/use-the-real-time-key-statistics-feature>입니다.

![알리바바 클라우드 Key 분석](https://oss.javaguide.cn/github/javaguide/database/redis/aliyun-key-analysis.png)

**7. 서버 측에서 핫스팟 집계하기.**

서버는 해당 노드에 도달하는 요청을 한곳에서 관찰할 수 있습니다. 맞춤형 집계 기능이 필요하면 용량이 제한된 기록 구조로 한 시간 윈도우 안의 접근을 집계하고, 읽기/쓰기 핫스팟을 각각 기록하며, 조회 및 알림 인터페이스를 제공할 수 있습니다. 이런 확장은 서버 코드를 유지보수해야 하고 Redis 버전 업그레이드와의 호환성도 평가해야 합니다.

크기가 제한된 통계 구조는 메모리 사용량을 제어할 수 있지만, 기록이 축출되거나 샘플링되면 결과가 모든 접근을 다 포괄하지는 않을 수 있습니다. 방안을 평가할 때는 집계 윈도우, 샘플링 비율, 기록 용량, 알림 오버헤드, 누락 상황을 명확히 해야 하며, "한 번의 집계가 빠르다"를 "전체적으로 비용이 없다"와 같은 것으로 보면 안 됩니다.

**버전 보충: Redis Open Source 8.6.0부터 네이티브 `HOTKEYS` 명령군을 제공합니다.** 지정한 관측 시간 동안 CPU 시간 또는 네트워크 바이트를 기준으로 핫스팟을 식별하며, LFU에 의존하는 `redis-cli --hotkeys`와는 집계 기준이 다릅니다. 예를 들어 이 명령을 지원하고 해당 권한이 있는 인스턴스에서는 다음과 같이 실행할 수 있습니다.

```bash
# 30초 동안 수집하며 CPU와 네트워크 트래픽 기준으로 각각 Top 10을 유지합니다. SAMPLE 10은 1/10 확률로 샘플링한다는 뜻입니다
redis-cli HOTKEYS START METRICS 2 CPU NET COUNT 10 DURATION 30 SAMPLE 10
# 수집 중 또는 종료 후에 결과를 확인합니다
redis-cli HOTKEYS GET
```

샘플링은 정확도에 영향을 주며, 결과도 지정한 관측 범위에만 해당하므로 한 번도 수집하지 않은 과거 핫스팟을 조회하는 데는 쓸 수 없습니다. 파라미터와 반환값은 [HOTKEYS START](https://redis.io/docs/latest/commands/hotkeys-start/)와 [HOTKEYS GET](https://redis.io/docs/latest/commands/hotkeys-get/)를 참고하세요.

탐지 방안을 선택할 때는 먼저 기존 모니터링으로 부하가 높은 노드와 이상 시간대를 확인한 뒤, 현재 버전에 맞는 핫스팟 도구로 범위를 좁힐 수 있습니다. 네트워크 패킷 캡처도 평문 RESP 트래픽 분석에 도움이 되지만 프로토콜 파싱, 수집 오버헤드, TLS 암호화 같은 제약을 처리해야 하므로 보통 지속적인 모니터링 방식으로는 우선 선택하지 않습니다.

#### hotkey는 어떻게 해결하나요?

hotkey의 일반적인 처리 및 최적화 방법은 다음과 같습니다(이 방법들은 함께 사용할 수 있습니다).

- **읽기 핫스팟은 읽기 요청 분담을 우선**: 안정적이고 읽기가 많고 쓰기가 적은 데이터를 JVM 로컬 캐시(예: Caffeine)나 프록시 캐시에 넣고, 용량 상한, TTL, 무효화 메커니즘을 설정합니다. 캐시가 무효화되면 동시에 들어온 원본 조회 요청을 하나로 합칩니다.
- **읽기/쓰기 분리**: 클라이언트가 오래된 데이터를 허용할 수 있는 읽기 요청을 슬레이브 노드로 라우팅합니다. 다만 비동기 복제 지연을 고려해야 하며, 슬레이브 노드를 늘려도 같은 key에 대한 쓰기는 분산되지 않습니다.
- **여러 핫스팟과 단일 핫스팟 구분**: Redis Cluster는 서로 다른 key를 서로 다른 샤드에 분산할 수 있지만, 하나의 key는 여전히 하나의 슬롯에만 대응하고 정상 운영 시에는 하나의 마스터 노드가 담당합니다. 샤드를 늘리기만 해서는 이 key의 부하를 분산할 수 없습니다. 슬롯과 노드의 관계는 [Cluster 명세](https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/)와 함께 이해할 수 있습니다.
- **비즈니스 의미에 따라 쓰기 핫스팟 분할**: 예를 들어 지연 집계를 허용하는 카운트는 여러 하위 카운트로 나누어 나중에 합산할 수 있지만, 읽기 비용, 원자성, 일관성을 다시 평가해야 합니다. 재고 차감처럼 통일된 제약이 필요한 작업에는 카운트 샤딩을 그대로 적용할 수 없습니다.
- **과부하 전파 제어**: Rate Limiting(요청 제한), 서비스 저하(Fallback), 요청 병합, 제한된 재시도를 함께 사용해, Redis가 타임아웃되었을 때 모든 요청이 동시에 데이터베이스로 몰리지 않게 합니다.

읽기 핫스팟을 위해 서로 다른 key로 여러 데이터 복제본을 만든다면, 이 복제본들이 실제로 서로 다른 샤드에 분산되는지 보장하고 모든 복제본의 갱신이나 무효화도 처리해야 합니다. 복제본에 같은 hash tag를 사용하면 같은 슬롯에 놓이게 되어 샤드 부하를 분산할 수 없습니다. 다단계 캐시의 알림과 일관성 경계는 [캐시 기초](database--redis--cache-basics.md)(중국어 글)를 이어서 읽어 보세요.

이런 방법 외에도 퍼블릭 클라우드의 Redis 서비스를 사용한다면 그 서비스가 제공하는 바로 쓸 수 있는 해결책도 살펴보세요.

여기서는 알리바바 클라우드 Redis를 예로 들면, 프록시 쿼리 캐시 기능(Proxy Query Cache)을 통해 핫 Key 문제를 최적화하도록 지원합니다.

![알리바바 클라우드의 Proxy Query Cache로 핫 Key 문제 최적화](https://oss.javaguide.cn/github/javaguide/database/redis/aliyun-hotkey-proxy-query-cache.png)

### 슬로우 쿼리 명령

#### 왜 슬로우 쿼리 명령이 생기나요?

Redis 명령 하나의 실행은 다음 4단계로 단순화할 수 있습니다.

1. 명령 전송
2. 명령 큐잉
3. 명령 실행
4. 결과 반환

Redis 슬로우 쿼리는 명령 실행 단계의 소요 시간을 집계하며, 슬로우 쿼리 명령이란 명령 실행 시간이 긴 명령을 말합니다.

Redis에는 왜 슬로우 쿼리 명령이 있을까요?

Redis의 대부분의 명령은 O(1) 시간 복잡도지만 O(n) 시간 복잡도를 가진 명령도 일부 있습니다. 예를 들면 다음과 같습니다.

- `KEYS *`: 규칙에 맞는 모든 key를 반환합니다.
- `HGETALL`: Hash의 모든 키-값 쌍을 반환합니다.
- `LRANGE`: List에서 지정한 범위의 요소를 반환합니다.
- `SMEMBERS`: Set의 모든 요소를 반환합니다.
- `SINTER`/`SUNION`/`SDIFF`: 여러 Set의 교집합/합집합/차집합을 계산합니다.
- ……

이 명령들은 시간 복잡도가 O(n)이고 때로는 풀 스캔을 하기도 하므로 n이 커질수록 실행 시간도 길어집니다. 다만 이 명령들을 절대 쓰면 안 되는 것은 아니고, N의 값을 명확히 알고 써야 합니다. 또한 순회가 필요하다면 `HSCAN`, `SSCAN`, `ZSCAN`으로 대체할 수 있습니다.

이런 O(n) 시간 복잡도의 명령 외에도 시간 복잡도가 O(N) 이상일 수 있는 명령이 있습니다. 예를 들면 다음과 같습니다.

- `ZRANGE`/`ZREVRANGE`: 지정한 Sorted Set에서 지정한 순위 범위의 모든 요소를 반환합니다. 시간 복잡도는 O(log(n)+m)이며 n은 전체 요소 수, m은 반환되는 요소 수입니다. m과 n이 상당히 크면 O(n)의 시간 복잡도가 더 작습니다.
- `ZREMRANGEBYRANK`/`ZREMRANGEBYSCORE`: Sorted Set에서 지정한 순위 범위/지정한 score 범위의 모든 요소를 제거합니다. 시간 복잡도는 O(log(n)+m)이며 n은 전체 요소 수, m은 삭제되는 요소 수입니다. m과 n이 상당히 크면 O(n)의 시간 복잡도가 더 작습니다.
- ……

#### 슬로우 쿼리 명령은 어떻게 찾나요?

Redis는 실행 시간이 지정한 임계값을 넘는 명령을 기록하는 전용 내장 **슬로우 쿼리 로그(Slow Log)** 기능을 제공합니다. 성능 병목을 점검하고 Redis를 블로킹하는 "느린" 작업을 찾는 데 매우 유용하며, 원리는 MySQL의 슬로우 쿼리 로그와 비슷합니다.

`redis.conf` 파일에서 `slowlog-log-slower-than` 파라미터로 시간이 오래 걸리는 명령의 임계값을 설정하고, `slowlog-max-len` 파라미터로 시간이 오래 걸리는 명령의 최대 기록 개수를 설정할 수 있습니다.

Redis 서버가 실행 시간이 `slowlog-log-slower-than` 임계값을 넘는 명령을 감지하면 그 명령을 슬로우 쿼리 로그(slow log)에 기록하며, 이는 MySQL이 슬로우 쿼리문을 기록하는 것과 비슷합니다. 슬로우 쿼리 로그가 설정한 최대 기록 개수를 넘으면 Redis는 가장 오래된 실행 명령부터 차례로 버립니다.

⚠️ 주의: 슬로우 쿼리 로그는 일정한 메모리 공간을 차지하므로 최대 기록 개수를 너무 크게 설정하면 메모리 사용량이 과도하게 높아질 수 있습니다.

`slowlog-log-slower-than`과 `slowlog-max-len`의 기본 설정은 다음과 같습니다(직접 수정할 수 있습니다).

```properties
# The following time is expressed in microseconds, so 1000000 is equivalent
# to one second. Note that a negative number disables the slow log, while
# a value of zero forces the logging of every command.
slowlog-log-slower-than 10000

# There is no limit to this length. Just be aware that it will consume memory.
# You can reclaim memory used by the slow log with SLOWLOG RESET.
slowlog-max-len 128
```

설정 파일을 수정하는 것 외에 `CONFIG` 명령으로 직접 설정할 수도 있습니다.

```bash
# 명령 실행 시간이 10000마이크로초(즉 10밀리초)를 넘으면 기록됩니다
CONFIG SET slowlog-log-slower-than 10000
# 최근 128개의 시간이 오래 걸린 명령만 보관합니다
CONFIG SET slowlog-max-len 128
```

슬로우 쿼리 로그의 내용을 가져오는 것은 간단하며 `SLOWLOG GET` 명령을 바로 사용하면 됩니다.

```bash
127.0.0.1:6379> SLOWLOG GET # 슬로우 로그 조회
 1) 1) (integer) 5
   2) (integer) 1684326682
   3) (integer) 12000
   4) 1) "KEYS"
      2) "*"
   5) "172.17.0.1:61152"
   6) ""
  // ...
```

슬로우 쿼리 로그의 각 항목은 다음 여섯 가지 값으로 구성됩니다.

1. **고유 ID**: 로그 항목의 고유 식별자입니다.
2. **타임스탬프 (Timestamp)**: 명령 실행이 완료된 시점의 Unix 타임스탬프입니다.
3. **소요 시간 (Duration)**: 명령 실행에 걸린 시간이며 단위는 **마이크로초**입니다.
4. **명령 및 인자 (Command)**: 실행된 구체적인 명령과 그 인자 배열입니다.
5. **클라이언트 정보 (Client IP:Port)**: 명령을 실행한 클라이언트의 주소와 포트입니다.
6. **클라이언트 이름 (Client Name)**: 클라이언트가 이름을 설정한 경우(CLIENT SETNAME)입니다.

`SLOWLOG GET` 명령은 기본적으로 최근 10개의 슬로우 쿼리 명령을 반환하며, `SLOWLOG GET N`처럼 반환할 슬로우 쿼리 명령의 개수를 직접 지정할 수도 있습니다.

다음은 그 밖에 자주 쓰이는 슬로우 쿼리 관련 명령입니다.

```bash
# 슬로우 쿼리 명령의 개수를 반환
127.0.0.1:6379> SLOWLOG LEN
(integer) 128
# 슬로우 쿼리 명령을 비움
127.0.0.1:6379> SLOWLOG RESET
OK
```

### Redis 메모리 단편화

**관련 질문**:

1. 메모리 단편화란 무엇인가요? Redis에는 왜 메모리 단편화가 생기나요?
2. Redis 메모리 단편화는 어떻게 정리하나요?

**참고 답변**: [Redis 메모리 단편화 상세 설명](https://javaguide.cn/database/redis/redis-memory-fragmentation.html)(중국어 글)

## ⭐️Redis 운영 환경 문제(중요)

### 캐시 관통(Cache Penetration)

#### 캐시 관통이란 무엇인가요?

캐시 관통을 간단히 말하면, 대량의 요청이 사용하는 key가 비정상적이어서 **캐시에도 없고 데이터베이스에도 없는** 경우입니다. 그 결과 이 요청들이 캐시 계층을 전혀 거치지 않고 데이터베이스로 바로 향하게 되어 데이터베이스에 막대한 부하를 주며, 이렇게 많은 요청 때문에 데이터베이스가 곧바로 다운될 수도 있습니다.

![캐시 관통](https://oss.javaguide.cn/github/javaguide/database/redis/redis-cache-penetration.png)

예를 들어 해커가 일부러 잘못된 key를 만들어 대량의 요청을 보내면, 대량의 요청이 데이터베이스에 도달하지만 데이터베이스에서도 해당 데이터를 찾지 못합니다. 즉 이 요청들이 결국 모두 데이터베이스에 도달해 데이터베이스에 막대한 부하를 줍니다.

#### 해결 방법에는 무엇이 있나요?

가장 기본은 먼저 파라미터 검증을 잘 하는 것입니다. 유효하지 않은 파라미터가 담긴 요청은 예외 정보를 던져 클라이언트에 바로 반환합니다. 예를 들어 조회하는 데이터베이스 id가 0보다 작을 수 없다거나, 입력된 이메일 형식이 틀렸을 때 바로 클라이언트에 오류 메시지를 반환하는 것 등입니다.

**1) 유효하지 않은 key 캐싱**

캐시와 데이터베이스 모두에서 어떤 key의 데이터를 찾을 수 없다면, Redis에 하나 써 넣고 만료 시간을 설정합니다. 구체적인 명령은 `SET key value EX 10086`입니다. 이 방식은 요청하는 key가 자주 바뀌지 않는 경우에는 문제를 해결할 수 있지만, 해커가 악의적으로 공격하면서 매번 다른 요청 key를 만들면 Redis에 유효하지 않은 key가 대량으로 캐싱되는 문제가 생깁니다. 분명히 이 방안은 문제를 근본적으로 해결하지 못합니다. 굳이 이 방식으로 관통 문제를 해결해야 한다면 유효하지 않은 key의 만료 시간을 1분처럼 짧게 설정하는 것이 좋습니다.

여기서 한마디 덧붙이면, 일반적으로 key는 `테이블명:컬럼명:기본키명:기본키값`으로 설계합니다.

Java 코드로 나타내면 대략 다음과 같습니다.

```java
public Object getObjectInclNullById(Integer id) {
    // 캐시에서 데이터 가져오기
    Object cacheValue = cache.get(id);
    // 캐시가 비어 있음
    if (cacheValue == null) {
        // 데이터베이스에서 가져오기
        Object storageValue = storage.get(key);
        // 빈 객체 캐싱
        cache.set(key, storageValue);
        // 저장된 데이터가 비어 있으면 만료 시간을 설정해야 함(300초)
        if (storageValue == null) {
            // 반드시 만료 시간을 설정해야 하며, 그렇지 않으면 공격당할 위험이 있음
            cache.expire(key, 60 * 5);
        }
        return storageValue;
    }
    return cacheValue;
}
```

**2) 블룸 필터**

블룸 필터는 매우 신기한 데이터 구조로, 이것을 이용하면 주어진 데이터가 방대한 데이터 안에 존재하는지 아주 편리하게 판단할 수 있습니다. 이진 벡터(또는 비트 배열)와 일련의 무작위 매핑 함수(해시 함수) 두 부분으로 이루어진 데이터 구조로 볼 수 있습니다. 평소 자주 쓰는 List, Map, Set 같은 데이터 구조에 비해 차지하는 공간이 더 적고 효율이 더 높지만, 반환 결과가 정확하지 않고 확률적이라는 단점이 있습니다. 이론적으로 집합에 추가된 요소가 많을수록 오탐 가능성이 커집니다. 또한 블룸 필터에 저장된 데이터는 삭제하기 어렵습니다.

![Bloom Filter의 간단한 원리 도식](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/bloom-filter-simple-schematic-diagram.png)

Bloom Filter는 비교적 큰 bit 배열을 사용해 모든 데이터를 저장하며, 배열의 각 요소는 1 bit만 차지하고 각 요소는 0 또는 1(false 또는 true를 나타냄)만 될 수 있습니다. 이것이 Bloom Filter가 메모리를 절약하는 핵심입니다. 이렇게 계산하면 100만 개 요소의 비트 배열을 할당해도 1000000Bit / 8 = 125000 Byte = 125000/1024 KB ≈ 122KB의 공간만 차지합니다.

![비트 배열](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/bloom-filter-bit-table.png)

구체적인 방법은 이렇습니다. 존재할 수 있는 모든 요청 값을 블룸 필터에 저장해 두고, 사용자의 요청이 들어오면 먼저 사용자가 보낸 요청 값이 블룸 필터에 존재하는지 판단합니다. 존재하지 않으면 요청 파라미터 오류 정보를 클라이언트에 바로 반환하고, 존재하는 경우에만 아래 흐름을 진행합니다.

블룸 필터를 추가한 뒤의 캐시 처리 흐름도는 다음과 같습니다.

![블룸 필터를 추가한 뒤의 캐시 처리 흐름도](https://oss.javaguide.cn/github/javaguide/database/redis/redis-cache-penetration-bloom-filter.png)

블룸 필터에 대한 더 자세한 소개는 제가 쓴 원본 글 [블룸 필터를 잘 모르시나요? 이 글 하나로 확실하게 정리해 드립니다!](https://javaguide.cn/cs-basics/data-structure/bloom-filter.html)(중국어 글)를 참고하세요. 강력히 추천합니다.

**3) API Rate Limiting(요청 제한)**

사용자나 IP를 기준으로 API에 Rate Limiting(요청 제한)을 적용하고, 비정상적으로 빈번한 접근 행위에는 블랙리스트 메커니즘을 적용해 예를 들어 비정상 IP를 블랙리스트에 올릴 수도 있습니다.

뒤에서 다룰 캐시 브레이크다운과 눈사태 모두 API Rate Limiting과 함께 사용해 해결할 수 있습니다. 이런 문제들의 핵심은 결국 많은 요청이 데이터베이스에 도달해 데이터베이스 부하가 과도해지는 것이기 때문입니다.

Rate Limiting의 구체적인 방안은 [서비스 Rate Limiting(요청 제한) 상세 설명](https://javaguide.cn/high-availability/limit-request.html)(중국어 글)을 참고하세요.

### 캐시 브레이크다운(Cache Breakdown)

#### 캐시 브레이크다운이란 무엇인가요?

캐시 브레이크다운에서는 요청한 key가 **핫 데이터**에 해당하며, 이 데이터는 **데이터베이스에는 존재하지만 캐시에는 존재하지 않습니다(보통 캐시에 있던 그 데이터가 이미 만료되었기 때문입니다)**. 그러면 순간적으로 대량의 요청이 데이터베이스에 바로 도달하여 데이터베이스에 막대한 부하를 주고, 이렇게 많은 요청 때문에 데이터베이스가 곧바로 다운될 수도 있습니다.

![캐시 브레이크다운](https://oss.javaguide.cn/github/javaguide/database/redis/redis-cache-breakdown.png)

예를 들어 타임 세일이 진행되는 동안 캐시에 있던 특정 타임 세일 상품의 데이터가 갑자기 만료되면, 그 상품에 대한 대량의 요청이 순간적으로 데이터베이스에 바로 도달하여 데이터베이스에 막대한 부하를 줍니다.

#### 해결 방법에는 무엇이 있나요?

1. **만료되지 않게 설정**(비추천): 핫 데이터가 만료되지 않도록 하거나 만료 시간을 비교적 길게 설정합니다.
2. **사전 워밍업**(추천): 핫 데이터를 미리 워밍업하여 캐시에 넣고 적절한 만료 시간을 설정합니다. 예를 들어 타임 세일 시나리오의 데이터는 타임 세일이 끝나기 전까지 만료되지 않게 합니다.
3. **락 걸기**(상황에 따라): 캐시가 무효화된 뒤 뮤텍스 락을 설정해 하나의 요청만 데이터베이스를 조회하고 캐시를 갱신하도록 보장합니다.

#### 캐시 관통과 캐시 브레이크다운은 어떻게 다른가요?

캐시 관통에서는 요청한 key가 캐시에도 없고 데이터베이스에도 없습니다.

캐시 브레이크다운에서는 요청한 key가 **핫 데이터**에 해당하며, 이 데이터는 **데이터베이스에는 존재하지만 캐시에는 존재하지 않습니다(보통 캐시에 있던 그 데이터가 이미 만료되었기 때문입니다)**.

### 캐시 눈사태(Cache Avalanche)

#### 캐시 눈사태란 무엇인가요?

캐시 눈사태라는 이름이 꽤 재미있게 지어졌다고 생각합니다, 하하.

실제로 캐시 눈사태가 설명하는 것은 이런 간단한 상황입니다. **캐시가 같은 시간에 대규모로 무효화되어 대량의 요청이 모두 데이터베이스에 바로 도달하고, 데이터베이스에 막대한 부하를 줍니다.** 마치 눈사태처럼 모든 것을 휩쓸어 버리는 기세여서 데이터베이스가 받을 부하를 짐작할 수 있으며, 이렇게 많은 요청 때문에 데이터베이스가 곧바로 다운될 수도 있습니다.

또한 캐시 서비스가 다운되어도 캐시 눈사태 현상이 발생하여 모든 요청이 데이터베이스에 도달합니다.

![캐시 눈사태](https://oss.javaguide.cn/github/javaguide/database/redis/redis-cache-avalanche.png)

예를 들어 캐시의 대량의 데이터가 같은 시간에 만료되었는데 그때 갑자기 만료된 그 데이터에 접근하려는 요청이 대량으로 들어옵니다. 그러면 대량의 요청이 데이터베이스에 바로 도달해 데이터베이스에 막대한 부하를 줍니다.

#### 해결 방법에는 무엇이 있나요?

**Redis 서비스를 사용할 수 없는 경우**:

1. **Redis 클러스터**: Redis 클러스터를 사용해 단일 머신에 문제가 생겼을 때 캐시 서비스 전체를 사용하지 못하는 일을 피합니다. Redis Cluster와 Redis Sentinel은 가장 흔히 쓰이는 두 가지 Redis 클러스터 구현 방안이며, 자세한 소개는 [Redis 클러스터 상세 설명(유료)](https://javaguide.cn/database/redis/redis-cluster.html)(중국어 글)를 참고하세요.
2. **다단계 캐시**: 로컬 캐시 + Redis 캐시의 2단계 캐시 조합처럼 다단계 캐시를 설정하면, Redis 캐시에 문제가 생겨도 로컬 캐시에서 일부 데이터를 가져올 수 있습니다.

**대량의 캐시가 동시에 무효화되는 경우**:

1. **무작위 만료 시간 설정**(선택): 캐시에 무작위 만료 시간을 설정합니다. 예를 들어 고정된 만료 시간에 무작위 값을 더하면 대량의 캐시가 동시에 만료되는 것을 피해 캐시 눈사태 위험을 줄일 수 있습니다.
2. **사전 워밍업**(추천): 핫 데이터를 미리 워밍업하여 캐시에 넣고 적절한 만료 시간을 설정합니다. 예를 들어 타임 세일 시나리오의 데이터는 타임 세일이 끝나기 전까지 만료되지 않게 합니다.
3. **영구 캐시 전략**(상황에 따라): 일반적으로 캐시를 만료되지 않게 설정하는 것은 권장하지 않지만, 핵심적이고 자주 바뀌지 않는 일부 데이터에는 이 전략을 고려할 수 있습니다.

#### 캐시 워밍업은 어떻게 구현하나요?

일반적인 캐시 워밍업 방식은 두 가지입니다.

1. xxl-job 같은 스케줄 작업을 사용해 캐시 워밍업 로직을 주기적으로 트리거하여, 데이터베이스의 핫 데이터를 조회해 캐시에 넣습니다.
2. Kafka 같은 메시지 큐를 사용해 캐시 워밍업을 비동기로 수행합니다. 데이터베이스의 핫 데이터의 기본키나 ID를 메시지 큐로 보내면, 캐시 서비스가 메시지 큐의 데이터를 소비하면서 기본키나 ID로 데이터베이스를 조회해 캐시를 갱신합니다.

#### 캐시 눈사태와 캐시 브레이크다운은 어떻게 다른가요?

캐시 눈사태와 캐시 브레이크다운은 비슷하지만, 캐시 눈사태의 원인은 캐시의 대량 또는 모든 데이터가 무효화되는 것이고, 캐시 브레이크다운의 원인은 주로 특정 핫 데이터가 캐시에 존재하지 않는 것(보통 캐시에 있던 그 데이터가 이미 만료되었기 때문)입니다.

### 캐시와 데이터베이스 데이터의 일관성은 어떻게 보장하나요?

캐시와 데이터베이스의 일관성은 꽤 흔한 기술적 과제입니다. 캐시를 도입하는 주된 목적은 성능을 높이고 데이터베이스 부하를 줄이는 것이지만, 데이터 불일치의 위험이 생기는 것은 사실입니다. 절대적인 일관성은 보통 더 높은 시스템 복잡도와 성능 오버헤드를 의미하므로, 실무에서는 대개 비즈니스 시나리오에 맞는 적절한 전략을 선택해 성능과 일관성 사이에서 균형점을 찾습니다.

아래에서는 **Cache Aside Pattern(캐시 어사이드 패턴)**을 따로 이야기해 보겠습니다. 매우 자주 쓰이는 캐시 읽기/쓰기 전략이며 읽기/쓰기 로직은 다음과 같습니다.

- **읽기 작업**:
  1. 먼저 캐시에서 데이터를 읽어 봅니다.
  2. 캐시 적중이면 데이터를 바로 반환합니다.
  3. 캐시 미적중이면 데이터베이스에서 데이터를 조회하고, 조회한 데이터를 캐시에 넣은 뒤 데이터를 반환합니다.
- **쓰기 작업**:
  1. 먼저 데이터베이스를 갱신하고 트랜잭션을 커밋합니다.
  2. 커밋에 성공한 뒤 캐시에서 해당 데이터를 삭제합니다.

그림으로 보면 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/cache-aside-write.png)

![](https://oss.javaguide.cn/github/javaguide/database/redis/cache-aside-read.png)

이 순서에서도 다음 문제를 처리해야 합니다.

- **삭제 실패**: 복구 가능한 작업으로 무효화 작업을 재시도합니다. MQ를 사용한다면 "DB는 커밋되었지만 메시지가 아직 발송되지 않은 상태에서 다운"되는 공백을 고려해야 하며, 필요하면 트랜잭션 메시지 테이블이나 CDC로 연결하고 보상 작업을 모니터링해야 합니다.
- **오래된 값 재기록**: 읽기 요청이 갱신 전에 오래된 값을 읽고 삭제가 끝난 뒤에야 캐시를 채울 수 있습니다. 지연 더블 삭제(Delayed Double Delete)는 일부 위험만 줄일 뿐 임의로 긴 지연까지 커버한다고 보장할 수 없으며, 슬레이브에서 읽기나 긴 트랜잭션 스냅샷도 오래된 데이터를 가져올 수 있습니다.
- **만료 보완책**: 비즈니스가 허용하는 수준의 TTL을 설정하되, 만료 후 원본 조회로 충분히 최신인 데이터를 얻을 수 있어야 합니다. TTL 자체가 강한 일관성을 제공하지는 못합니다.
- **읽기 측 능력과 다단계 복제본**: 캐시를 삭제하려면 미적중 후 원본 조회를 하거나 명확한 서비스 저하(Fallback) 방안이 있어야 합니다. JVM 로컬 캐시도 있다면 각 인스턴스의 무효화 알림을 별도로 처리해야 합니다.

각종 동시성 타이밍, 트랜잭션 커밋, 재시도 경계는 [자주 쓰이는 3가지 캐시 읽기/쓰기 전략 상세 설명](database--redis--3-commonly-used-cache-read-and-write-strategies.md)(중국어 글)을, 다단계 캐시의 원본 조회와 알림 문제는 [캐시 기초](database--redis--cache-basics.md)(중국어 글)를 참고하세요.

추천 글: [캐시와 데이터베이스 일관성 문제, 이 글 하나면 충분합니다 - 물방울과 은 탄환](https://mp.weixin.qq.com/s?__biz=MzIyOTYxNDI5OA==&mid=2247487312&idx=1&sn=fa19566f5729d6598155b5c676eee62d&chksm=e8beb8e5dfc931f3e35655da9da0b61c79f2843101c130cf38996446975014f958a6481aacf1&scene=178&cur_album_id=1699766580538032128#rd)(중국어 글)

### 어떤 경우에 Redis가 블로킹될 수 있나요?

Redis가 블로킹되는 일반적인 원인은 다음과 같습니다.

- `O(n)` 복잡도 명령 실행(예: `KEYS *`, `HGETALL`, `LRANGE`, `SMEMBERS` 등). 데이터 양이 늘수록 실행 시간이 너무 길어집니다.
- `SAVE` 명령으로 RDB 스냅샷을 생성할 때 메인 스레드가 동기적으로 블로킹되며, `BGSAVE`는 `fork`로 자식 프로세스를 만들어 블로킹을 피합니다.
- AOF 로그 기록이 메인 스레드에서 이루어져, 명령 실행 후 로그를 쓰는 과정에서 이후 명령이 블로킹될 수 있습니다.
- AOF 디스크 기록(fsync) 시 백그라운드 스레드가 디스크에 동기화하는데, 디스크 부하가 크면 `fsync`가 블로킹되고 이어서 메인 스레드의 `write` 작업도 블로킹됩니다. 특히 `appendfsync always`나 `everysec` 설정에서 두드러집니다.
- AOF 재작성 과정에서 재작성 버퍼의 내용을 새 AOF 파일에 추가할 때 블로킹이 발생합니다.
- 큰 key(string > 1MB 또는 복합 타입 요소 > 5000)를 조작하면 클라이언트 타임아웃, 네트워크 블로킹, 워커 스레드 블로킹이 발생합니다.
- `flushdb`나 `flushall`로 데이터베이스를 비울 때 대량의 키-값 삭제와 메모리 해제가 수반되어 메인 스레드가 블로킹됩니다.
- 클러스터 확장/축소 시 데이터 마이그레이션이 동기 작업이라, 큰 key를 마이그레이션하면 양쪽 노드가 오랫동안 블로킹되어 페일오버가 트리거될 수 있습니다.
- 메모리 부족으로 Swap이 발생해 운영체제가 Redis 메모리를 디스크로 내보내면 읽기/쓰기 성능이 급격히 떨어집니다.
- 다른 프로세스가 CPU를 과도하게 점유해 Redis 처리량이 떨어집니다.
- 연결 거부, 높은 지연, 네트워크 카드 소프트 인터럽트 같은 네트워크 문제로 Redis가 블로킹됩니다.

자세한 소개는 [Redis 흔한 블로킹 원인 정리](https://javaguide.cn/database/redis/redis-common-blocking-problems-summary.html)(중국어 글)를 참고하세요.

## Redis 클러스터

**Redis Sentinel**:

1. Sentinel이란 무엇이고 어디에 쓰나요?
2. Sentinel은 노드가 다운되었는지 어떻게 감지하나요? 주관적 다운과 객관적 다운의 차이는 무엇인가요?
3. Sentinel은 페일오버를 어떻게 구현하나요?
4. 왜 sentinel 노드를 여러 개(센티넬 클러스터) 배포하는 것을 권장하나요?
5. Sentinel은 새 master를 어떻게 선택하나요(선출 메커니즘)?
6. Sentinel 클러스터에서 Leader는 어떻게 선택하나요?
7. Sentinel은 스플릿 브레인을 방지할 수 있나요?

**Redis Cluster**:

1. 왜 Redis Cluster가 필요한가요? 어떤 문제를 해결하며 어떤 장점이 있나요?
2. Redis Cluster는 어떻게 샤딩하나요?
3. 왜 Redis Cluster의 해시 슬롯은 16384개인가요?
4. 주어진 key가 어느 해시 슬롯에 분포해야 하는지는 어떻게 결정하나요?
5. Redis Cluster는 해시 슬롯 재분배를 지원하나요?
6. Redis Cluster는 확장/축소 중에도 서비스를 제공할 수 있나요?
7. Redis Cluster의 노드들은 어떻게 통신하나요?

**참고 답변**: [Redis 클러스터 상세 설명(유료)](https://javaguide.cn/database/redis/redis-cluster.html)(중국어 글)

## Redis 사용 규범

실제로 Redis를 사용할 때는 다음과 같은 일반적인 규범을 최대한 지켜야 합니다.

1. 커넥션 풀 사용: 클라이언트 연결을 빈번하게 생성하고 닫는 것을 피합니다.
2. 가능하면 O(n) 명령을 사용하지 않고, O(n) 명령을 사용할 때는 n의 크기에 주의합니다: `KEYS *`, `HGETALL`, `LRANGE`, `SMEMBERS`, `SINTER`/`SUNION`/`SDIFF` 같은 O(n) 명령을 쓰지 못하는 것은 아니지만 n의 값을 명확히 알아야 합니다. 또한 순회가 필요하다면 `HSCAN`, `SSCAN`, `ZSCAN`으로 대체할 수 있습니다.
3. 배치 작업으로 네트워크 전송 줄이기: 네이티브 배치 작업 명령(예: `MGET`, `MSET` 등), pipeline, Lua 스크립트.
4. 가능하면 Redis 트랜잭션을 사용하지 않기: Redis 트랜잭션이 구현하는 기능은 애매하므로 Lua 스크립트로 대체할 수 있습니다.
5. monitor를 장시간 켜 두지 않기: 성능에 미치는 영향이 큽니다.
6. key의 수명 주기 관리: Redis에 자주 접근하지 않는 데이터가 너무 많이 저장되지 않도록 합니다.
7. ……

## 참고

- 《Redis 개발과 운영》(중국어 도서)
- 《Redis 설계와 구현》(중국어 도서)
- Redis Transactions: <https://redis.io/docs/manual/transactions/>
- What is Redis Pipeline: <https://buildatscale.tech/what-is-redis-pipeline/>
- Redis의 BigKey, HotKey 탐지와 처리를 한 번에 설명(중국어 글): <https://mp.weixin.qq.com/s/FPYE1B839_8Yk1-YSiW-1Q>
- Bigkey 문제의 해결 방향과 방식 탐구(중국어 글): <https://mp.weixin.qq.com/s/Sej7D9TpdAobcCmdYdMIyA>
- Redis 지연 문제 전면 장애 해결 가이드(중국어 글): <https://mp.weixin.qq.com/s/mIc6a9mfEGdaNDD3MmfFsg>
