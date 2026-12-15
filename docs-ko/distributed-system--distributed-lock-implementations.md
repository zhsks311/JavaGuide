---
title: "분산 락 구현 방안 상세 설명: Redis, Redlock, ZooKeeper와 Redisson 워치독"
category: 분산
description: 분산 락 구현 방안 상세 설명. Redis SET NX EX, Lua 안전 해제, Redisson Watch Dog, Redlock, ZooKeeper 임시 순차 노드, Curator 재진입 락, Fencing Token 등 운영 환경 실무를 다룹니다.
tag:
  - 분산 락
head:
  - - meta
    - name: keywords
      content: 분산 락,Redis 분산 락,ZooKeeper 분산 락,Redisson,Watch Dog,SETNX,Redlock,Fencing Token,Curator,분산 락 구현,분산 락 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/distributed-lock-implementations.md

일반적으로 분산 락은 Redis 또는 ZooKeeper 기반으로 구현하며, 그중 Redis를 조금 더 많이 사용합니다. 여기서도 먼저 Redis를 예로 들어 분산 락의 구현을 소개하겠습니다.

이 글은 분산 락이 왜 필요한지 이미 알고 있다고 가정합니다. 락 단위(Granularity), owner token, 락 타임아웃, 비즈니스 임계 구역이 아직 명확하지 않다면 먼저 [분산 락 입문](distributed-system--distributed-lock.md)을 읽어 보시길 권장합니다. 락 만료, 이전 클라이언트의 복귀, Fencing Token을 더 큰 코디네이션 모델 안에서 이해하고 싶다면 [분산 코디네이션 상세 설명](distributed-system--protocol--centralized-and-decentralized.md)을 함께 보세요.

## Redis 기반 분산 락 구현

### Redis로 가장 간단한 분산 락을 구현하려면?

로컬 락이든 분산 락이든 핵심은 "상호 배제"입니다.

Redis에서는 `SETNX` 명령어로 상호 배제를 구현할 수 있습니다. `SETNX`는 **SET** if **N**ot e**X**ists(Java의 `setIfAbsent` 메서드에 해당)의 약자로, key가 존재하지 않을 때만 key의 값을 설정합니다. key가 이미 존재하면 `SETNX`는 아무 일도 하지 않습니다.

```bash
> SETNX lockKey uniqueValue
(integer) 1
> SETNX lockKey uniqueValue
(integer) 0
```

락을 해제할 때는 `DEL` 명령어로 해당 key를 삭제하면 됩니다.

```bash
> DEL lockKey
(integer) 1
```

다른 클라이언트의 락을 실수로 삭제하는 것을 막기 위해, Lua 스크립트로 key에 대응하는 value가 락을 걸 때 기록한 고유한 값인지 먼저 비교하고, 검증을 통과한 뒤에 삭제하기를 권장합니다.

Lua 스크립트를 쓰는 이유는 해제 작업의 원자성을 보장하기 위해서입니다. Redis는 Lua 스크립트를 원자적으로 실행할 수 있으므로 락 해제 작업의 원자성이 보장됩니다.

```lua
-- 락을 해제할 때, key에 대응하는 value가 락을 걸 때 기록한 고유한 값인지 먼저 비교하고, 검증을 통과한 뒤 삭제하여 다른 클라이언트가 가진 락을 실수로 삭제하는 것을 방지합니다
if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
else
    return 0
end
```

![Redis로 구현한 간단한 분산 락](https://oss.javaguide.cn/github/javaguide/distributed-system/distributed-lock/distributed-lock-setnx.png)

이것은 가장 간단한 Redis 분산 락 구현으로, 구현이 비교적 단순하고 성능도 효율적입니다. 다만 이 방식의 분산 락에는 몇 가지 문제가 있습니다. 예를 들어 애플리케이션에 문제가 생겨 락을 해제하는 로직이 갑자기 죽어 버리면 락이 해제되지 못하고, 그 결과 공유 자원에 다른 스레드/프로세스가 더 이상 접근할 수 없게 될 수 있습니다.

### 락에 만료 시간을 설정해야 하는 이유는?

락이 해제되지 못하는 상황을 피하기 위해 떠올릴 수 있는 한 가지 해결책은 **이 key(즉 락)에 만료 시간을 설정**하는 것입니다.

```bash
127.0.0.1:6379> SET lockKey uniqueValue EX 3 NX
OK
```

- **lockKey**: 락을 거는 락 이름
- **uniqueValue**: 락을 고유하게 식별할 수 있는 랜덤 문자열
- **NX**: lockKey에 대응하는 key 값이 존재하지 않을 때만 SET에 성공
- **EX**: 만료 시간 설정(초 단위). `EX 3`은 이 락에 3초의 자동 만료 시간이 있다는 뜻입니다. `EX`에 대응하는 것이 `PX`(밀리초 단위)이며, 둘 다 만료 시간을 설정하는 옵션입니다.

**지정한 key의 값을 설정하는 것과 만료 시간을 설정하는 것은 반드시 하나의 원자적 연산이어야 합니다!!!** 그렇지 않으면 여전히 락이 해제되지 못하는 문제가 생길 수 있습니다.

왜 `SETNX` 뒤에 `EXPIRE`를 하지 않고 `SET NX EX`를 써야 할까요? 초기에 흔히 쓰이던 `SETNX` 후 `EXPIRE`는 두 단계 연산이라서, 클라이언트가 `SETNX` 성공 후 `EXPIRE` 전에 크래시하면 영구 락이 남게 됩니다. Redis 2.6.12부터 `SET key value NX EX seconds` 같은 원자적 방식을 지원하므로, 데드락 위험을 피하기 위해 이 방식을 우선적으로 사용해야 합니다.

이렇게 하면 분명 문제는 해결되지만, 이 해결책에도 허점이 있습니다. **공유 자원을 조작하는 시간이 만료 시간보다 길면 락이 일찍 만료되는 문제가 생기고, 그 결과 분산 락이 그대로 무력화됩니다. 반대로 락의 타임아웃을 너무 길게 설정하면 성능에 영향을 줍니다.**

이것이 뒤에서 Fencing Token이 필요한 근본 이유이기도 합니다. TTL을 늘리기만 해서는 "클라이언트 A는 여전히 자신이 락을 가졌다고 생각하지만 락은 실제로 이미 만료되어 클라이언트 B가 획득한" 시간 창을 없앨 수 없습니다.

어쩌면 이런 생각이 들 수 있습니다. **공유 자원을 조작하는 작업이 아직 끝나지 않았다면 락 만료 시간이 스스로 연장되면 좋겠다!**

### 락을 우아하게 갱신하려면?

Java 개발자에게는 이미 준비된 해결책이 있습니다. **[Redisson](https://github.com/redisson/redisson)** 입니다. 다른 언어의 해결책은 Redis 공식 문서에서 찾을 수 있으며, 주소는 <https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/> 입니다.

![Distributed locks with Redis](https://oss.javaguide.cn/github/javaguide/redis-distributed-lock.png)

Redisson은 오픈소스 Java 언어 Redis 클라이언트로, 여러 종류의 분산 락 구현뿐 아니라 바로 쓸 수 있는 많은 기능을 제공합니다. 또한 Redisson은 Redis 단일 노드, Redis Sentinel, Redis Cluster 등 다양한 배포 아키텍처를 지원합니다.

Redisson의 분산 락에는 자동 갱신 메커니즘이 내장되어 있어 사용법이 매우 간단하고 원리도 비교적 단순합니다. 락을 감시하고 갱신하는 전용 **Watch Dog(워치독)** 을 제공하며, 공유 자원을 조작하는 스레드가 아직 실행을 마치지 않았다면 Watch Dog이 락의 만료 시간을 계속 연장해 락이 타임아웃으로 해제되지 않도록 보장합니다.

![Redisson 워치독 자동 갱신](https://oss.javaguide.cn/github/javaguide/distributed-system/distributed-lock/distributed-lock-redisson-renew-expiration.png)

워치독이라는 이름은 `getLockWatchdogTimeout()` 메서드에서 유래했습니다. 이 메서드가 반환하는 값은 워치독이 락을 갱신할 때의 만료 시간이며 기본값은 30초입니다([redisson-3.17.6](https://github.com/redisson/redisson/releases/tag/redisson-3.17.6) 기준). Redisson은 현재 4.x 버전에 들어섰으므로, 구체적인 설정 의미는 프로젝트에서 실제로 사용하는 버전의 `Config#getLockWatchdogTimeout`과 `RedissonBaseLock#renewExpiration` 소스를 기준으로 확인하시길 권장합니다.

```java
// 기본 30초이며 변경할 수 있습니다
private long lockWatchdogTimeout = 30 * 1000;

public Config setLockWatchdogTimeout(long lockWatchdogTimeout) {
    this.lockWatchdogTimeout = lockWatchdogTimeout;
    return this;
}
public long getLockWatchdogTimeout() {
   return lockWatchdogTimeout;
}
```

`renewExpiration()` 메서드에 워치독의 주요 로직이 들어 있습니다.

```java
private void renewExpiration() {
         //......
        Timeout task = commandExecutor.getConnectionManager().newTimeout(new TimerTask() {
            @Override
            public void run(Timeout timeout) throws Exception {
                //......
                // 비동기 갱신, Lua 스크립트 기반
                CompletionStage<Boolean> future = renewExpirationAsync(threadId);
                future.whenComplete((res, e) -> {
                    if (e != null) {
                        // 갱신할 수 없음
                        log.error("Can't update lock " + getRawName() + " expiration", e);
                        EXPIRATION_RENEWAL_MAP.remove(getEntryName());
                        return;
                    }

                    if (res) {
                        // 타이머 콜백 체인으로 다음 갱신을 트리거하며, 스택 재귀가 아니므로 호출 스택이 무한히 늘어나지 않습니다
                        renewExpiration();
                    } else {
                        // 갱신 취소
                        cancelExpirationRenewal(null);
                    }
                });
            }
         // internalLockLeaseTime/3(기본 10초, 즉 30/3)만큼 지연한 뒤 호출
        }, internalLockLeaseTime / 3, TimeUnit.MILLISECONDS);

        ee.setTimeout(task);
    }
```

기본적으로 10초마다 워치독이 갱신 작업을 실행해 락의 타임아웃을 30초로 설정합니다. 워치독은 갱신하기 전에 갱신 작업이 필요한지도 먼저 판단하며, 필요할 때만 갱신하고 그렇지 않으면 갱신 작업을 취소합니다.

Watch Dog은 `renewExpirationAsync()` 메서드를 호출해 락을 비동기로 갱신합니다.

```java
protected CompletionStage<Boolean> renewExpirationAsync(long threadId) {
    return evalWriteAsync(getRawName(), LongCodec.INSTANCE, RedisCommands.EVAL_BOOLEAN,
            // 락을 가진 스레드인지 판단하고, 맞다면 갱신 작업을 실행해 락의 만료 시간을 30s(기본값)로 설정합니다
            "if (redis.call('hexists', KEYS[1], ARGV[2]) == 1) then " +
                    "redis.call('pexpire', KEYS[1], ARGV[1]); " +
                    "return 1; " +
                    "end; " +
                    "return 0;",
            Collections.singletonList(getRawName()),
            internalLockLeaseTime, getLockName(threadId));
}
```

`renewExpirationAsync` 메서드는 사실 Lua 스크립트를 호출해 갱신을 구현하며, 이렇게 하는 주된 이유는 갱신 작업의 원자성을 보장하기 위해서입니다.

여기서는 Redisson의 재진입 락 구현인 `RLock`을 예로 들어 Redisson으로 분산 락을 사용하는 방법을 설명합니다.

```java
// 1. 지정한 분산 락 객체를 가져옵니다
RLock lock = redisson.getLock("lock");
// 2. 락 타임아웃 시간을 지정하지 않고 락을 획득하며, Watch Dog 자동 갱신 메커니즘이 적용됩니다
lock.lock();
// 3. 비즈니스 로직 실행
...
// 4. 락 해제
lock.unlock();
```

락 타임아웃 시간을 지정하지 않았을 때만 Watch Dog 자동 갱신 메커니즘이 사용됩니다.

```java
// 락의 만료 시간을 직접 설정하면 Watch Dog 자동 갱신 메커니즘이 적용되지 않습니다
lock.lock(10, TimeUnit.SECONDS);
```

Redis로 분산 락을 구현한다면 Redisson을 그대로 사용하는 것을 비교적 추천합니다.

### 재진입 락은 어떻게 구현할까요?

재진입 락(Reentrant Lock)이란 한 스레드에서 같은 락을 여러 번 획득할 수 있는 락을 말합니다. 예를 들어 한 스레드가 락이 걸린 메서드를 실행하는 중에, 그 메서드 안에서 같은 락이 필요한 다른 메서드를 호출하면, 락을 다시 획득하지 않고 호출한 메서드를 바로 실행할 수 있습니다. Java의 `synchronized`와 `ReentrantLock`이 모두 재진입 락에 속합니다.

**재진입이 불가능한 분산 락으로도 대부분의 비즈니스 시나리오를 충족할 수 있으며, 일부 특수한 시나리오에서만 재진입 가능한 분산 락이 필요할 수 있습니다.**

재진입 분산 락 구현의 핵심 아이디어는 스레드가 락을 획득할 때 그 락이 자기 것인지 판단하고, 자기 것이라면 다시 획득하지 않아도 되도록 하는 것입니다. 이를 위해 각 락에 재진입 카운터와 그 락을 점유한 스레드를 연결해 둘 수 있습니다. 재진입 카운터가 0보다 크면 락이 점유된 상태이므로, 락을 점유한 스레드와 락 획득을 요청한 스레드가 같은지 판단해야 합니다.

실제 프로젝트에서는 직접 구현할 필요 없이 위에서 언급한 **Redisson** 을 쓰기를 권장합니다. Redisson에는 재진입 락(Reentrant Lock), 스핀 락(Spin Lock), 공정 락(Fair Lock), 멀티 락(MultiLock), 레드 락(RedLock), 읽기/쓰기 락(ReadWriteLock) 같은 여러 유형의 락이 내장되어 있습니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/distributed-lock/redisson-readme-locks.png)

### Redis 클러스터 환경에서 분산 락의 신뢰성은 어떻게 확보할까요?

단일 장애점을 피하기 위해 운영 환경의 Redis 서비스는 보통 클러스터로 배포합니다.

Redis 클러스터에서는 위에서 소개한 분산 락 구현에 몇 가지 문제가 생깁니다. Redis 마스터-레플리카 복제는 기본적으로 비동기입니다. 마스터 노드가 락 쓰기에 성공하면 즉시 클라이언트에 응답하고, 그 뒤에 레플리카 노드에 비동기로 동기화합니다. 마스터 노드가 동기화되기 전에 다운되면, Sentinel이나 Redis Cluster의 페일오버가 락 데이터를 아직 받지 못한 레플리카를 새 마스터로 승격시킬 수 있고, 그러면 원래 락이 사라져 다른 클라이언트가 다시 락을 걸 수 있게 되어 상호 배제가 깨집니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/distributed-lock/redis-master-slave-distributed-lock.png)

이 문제를 해결하기 위해 Redis의 아버지 antirez가 [Redlock 알고리즘](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)을 설계했습니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/distributed-lock/distributed-lock-redis.io-realock.png)

Redlock 알고리즘의 아이디어는 클라이언트가 서로 독립적인 여러 Redis master에 순차적으로 락 획득을 요청하고, 엄격한 과반수 인스턴스에서 락 획득에 성공하면 클라이언트가 분산 락을 성공적으로 얻은 것으로 간주하며, 그렇지 않으면 락 획득에 실패한 것으로 보는 것입니다.

Redlock의 전체 판단 조건은 다음과 같습니다.

- 서로 독립적인 N개의 Redis master를 사용합니다(Redis Cluster 샤드가 아닙니다).
- 클라이언트는 시작 시간을 기록합니다.
- 각 노드에 같은 key, value, TTL로 순차적으로 락을 걸며, 요청마다 짧은 타임아웃을 설정해 단일 노드가 전체 락 획득을 지연시키지 않게 합니다.
- 최소 `N/2 + 1`개의 노드에서 성공하고 총 소요 시간이 TTL보다 작아야만 락 획득에 성공한 것으로 봅니다.
- 락의 실제 유효 시간은 대략 `TTL - 락 획득 소요 시간 - 클럭 드리프트 여유분`입니다.
- 실패 시에는 락 획득에 실패했거나 요청이 타임아웃된 노드를 포함해 모든 노드에 해제를 요청해야 합니다.

Redlock은 Redis Cluster를 통하지 않고 독립된 Redis 노드를 직접 조작하며, 그래야 단일 마스터-레플리카 샤드의 페일오버로 인한 락 유실 문제를 피할 수 있습니다.

Redlock은 구현이 비교적 복잡하고 성능이 떨어지며, 시계 점프(clock jump)가 발생하는 경우 안전성 문제도 있습니다. 『데이터 중심 애플리케이션 설계』의 저자 Martin Kleppmann은 Redlock을 비판하는 글([How to do distributed locking - Martin Kleppmann - 2016](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html))을 따로 발표했으며, 그는 이것이 좋지 못한 분산 락 구현이라고 보았습니다. 관심 있는 분들은 [Redis 락, 면접 연쇄 질문에서 신들의 싸움까지 (중국어 글)](https://mp.weixin.qq.com/s?__biz=Mzg3NjU3NTkwMQ==&mid=2247505097&idx=1&sn=5c03cb769c4458350f4d4a321ad51f5a&source=41#wechat_redirect) 글을 읽어 보세요. antirez와 Martin Kleppmann이 Redlock을 두고 벌인 논쟁이 자세히 소개되어 있습니다.

Redlock을 써야 할지 판단하려면, 먼저 락의 사용 시나리오를 구분하는 것이 핵심입니다.

1. **효율형 락**, 즉 락이 무효화되더라도 중복 계산이나 작업 중복 실행처럼 감수할 수 있는 결과만 생기는 경우에는 Redis 단일 인스턴스, Sentinel 또는 Cluster 방식을 사용할 수 있으며, 극단적인 상황에서 간헐적으로 동시 실행될 위험을 명시적으로 받아들입니다.
2. **정확성형 락**, 즉 락이 무효화되면 재고 오류, 금액 오류, 데이터 손상처럼 받아들일 수 없는 결과가 생기는 경우에는 Redis 마스터-레플리카 페일오버에 강한 상호 배제를 맡기지 말고 ZooKeeper/etcd를 우선 고려하고 Fencing Token을 함께 사용해야 합니다.
3. Redlock은 유한한 네트워크 지연, 유한한 프로세스 중지, 유한한 클럭 드리프트에 의존합니다. GC 장시간 중지, 시계 점프, 지연된 패킷은 모두 정확성을 약화시킵니다.
4. Martin Kleppmann의 핵심 주장은 정확성형 락에는 반드시 Fencing Token이 필요하다는 것입니다. antirez의 반박은 실제 엔지니어링에서는 클럭 드리프트의 영향이 제한적이며 랜덤 value로 실수 삭제를 막을 수 있다는 점이 핵심입니다. 독자는 먼저 시나리오를 구분한 뒤 방식을 선택해야 합니다.

## ZooKeeper 기반 분산 락 구현

ZooKeeper로 분산 락을 구현하면 Redis에 비해 상대적으로 더 높은 신뢰성을 제공할 뿐 아니라, 기능 측면에서 매우 유용한 특성이 하나 더 있습니다. 바로 **Watch 메커니즘**입니다. 이 메커니즘으로 공정한 분산 락을 구현할 수 있습니다. 다만 ZooKeeper로 구현한 분산 락은 성능 면에서 상대적으로 떨어지므로, 성능 요구가 높다면 ZooKeeper는 적합하지 않을 수 있습니다.

### ZooKeeper로 분산 락을 구현하려면?

ZooKeeper 분산 락은 **임시 순차 노드**와 **Watcher(이벤트 리스너)** 를 기반으로 구현됩니다.

락 획득:

1. 먼저 영구 노드 `/locks`가 있어야 하며, 클라이언트가 락을 획득한다는 것은 `/locks` 아래에 임시 순차 노드를 생성한다는 뜻입니다.
2. 클라이언트 1이 `/locks/lock1` 노드를 생성했다고 가정하면, 생성에 성공한 뒤 `lock1`이 `/locks` 아래에서 가장 작은 자식 노드인지 판단합니다.
3. `lock1`이 가장 작은 자식 노드라면 락 획득에 성공합니다. 그렇지 않으면 락 획득에 실패합니다.
4. 락 획득에 실패했다면 다른 클라이언트가 이미 락을 성공적으로 획득했다는 뜻입니다. 클라이언트 1은 계속 반복해서 락을 시도하지 않고, 바로 앞 노드(예: `/locks/lock0`)에 이벤트 리스너를 등록합니다. 이 리스너는 앞 노드가 락을 해제하면 클라이언트 1에 알려 주는 역할(무의미한 스핀 방지)을 하며, 그러면 클라이언트 1이 락 획득에 성공합니다.

락 해제:

1. 락을 성공적으로 획득한 클라이언트는 비즈니스 흐름을 마친 뒤 해당 자식 노드를 삭제합니다.
2. 락을 성공적으로 획득한 클라이언트에 장애가 발생하면, 해당 자식 노드는 임시 순차 노드이므로 자동으로 삭제되어 락이 해제되지 못하는 상황을 피할 수 있습니다.
3. 앞에서 말한 이벤트 리스너가 실제로 감시하는 것이 바로 이 자식 노드의 삭제 이벤트이며, 자식 노드가 삭제되었다는 것은 락이 해제되었다는 뜻입니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/distributed-lock/distributed-lock-zookeeper.png)

실제 프로젝트에서는 Curator로 ZooKeeper 분산 락을 구현하기를 권장합니다. Curator는 Netflix에서 오픈소스로 공개한 ZooKeeper Java 클라이언트 프레임워크로, ZooKeeper에 기본 포함된 클라이언트 zookeeper에 비해 캡슐화가 더 잘 되어 있어 다양한 API를 비교적 편리하게 사용할 수 있습니다.

`Curator`는 주로 다음 네 가지 락을 구현합니다.

- `InterProcessMutex`: 분산 재진입 배타 락
- `InterProcessSemaphoreMutex`: 분산 비재진입 배타 락
- `InterProcessReadWriteLock`: 분산 읽기/쓰기 락
- `InterProcessMultiLock`: 여러 락을 하나의 엔티티로 관리하는 컨테이너입니다. 락을 획득할 때 모든 락을 획득하고, 락을 해제할 때도 모든 락 자원을 해제합니다(해제에 실패한 락은 무시).

```java
CuratorFramework client = ZKUtils.getClient();
client.start();
// 분산 재진입 배타 락
InterProcessLock lock1 = new InterProcessMutex(client, lockPath1);
// 분산 비재진입 배타 락
InterProcessLock lock2 = new InterProcessSemaphoreMutex(client, lockPath2);
// 여러 락을 하나로 묶음
InterProcessMultiLock lock = new InterProcessMultiLock(Arrays.asList(lock1, lock2));

if (!lock.acquire(10, TimeUnit.SECONDS)) {
   throw new IllegalStateException("멀티 락을 획득할 수 없습니다");
}
System.out.println("멀티 락을 획득했습니다");
System.out.println("첫 번째 락 보유 여부: " + lock1.isAcquiredInThisProcess());
System.out.println("두 번째 락 보유 여부: " + lock2.isAcquiredInThisProcess());
try {
    // 자원 조작
    resource.use();
} finally {
    System.out.println("여러 락 해제");
    lock.release();
}
System.out.println("첫 번째 락 보유 여부: " + lock1.isAcquiredInThisProcess());
System.out.println("두 번째 락 보유 여부: " + lock2.isAcquiredInThisProcess());
client.close();
```

### 왜 임시 순차 노드를 사용할까요?

ZooKeeper에서 각 데이터 노드는 **znode**라고 부르며, ZooKeeper 데이터의 최소 단위입니다.

보통 znode를 크게 4가지로 분류합니다.

- **영구(PERSISTENT) 노드**: 한 번 생성되면 ZooKeeper 클러스터가 다운되어도 삭제하기 전까지 계속 존재합니다.
- **임시(EPHEMERAL) 노드**: 임시 노드의 수명은 **클라이언트 세션(session)** 에 묶여 있어, **세션이 사라지면 노드도 사라집니다**. 또한 **임시 노드는 리프 노드만 될 수 있으며** 자식 노드를 만들 수 없습니다.
- **영구 순차(PERSISTENT_SEQUENTIAL) 노드**: 영구(PERSISTENT) 노드의 특성에 더해, 자식 노드의 이름에 순서가 부여됩니다. 예를 들어 `/node1/app0000000001`, `/node1/app0000000002` 같은 식입니다.
- **임시 순차(EPHEMERAL_SEQUENTIAL) 노드**: 임시(EPHEMERAL) 노드의 특성에 더해, 자식 노드의 이름에 순서가 부여됩니다.

임시 노드가 영구 노드와 가장 다른 점은 세션이 무효화되는 상황의 처리 방식입니다. 임시 노드는 세션이 사라지면 해당 노드도 사라집니다. 따라서 클라이언트에 예외가 발생해 락을 해제하지 못하더라도 괜찮습니다. 세션이 무효화되면 노드가 자동으로 삭제되므로, 클라이언트 프로세스가 크래시한 뒤 락을 영구적으로 점유하는 일을 피할 수 있습니다.

다만 ZooKeeper도 GC 중지, 네트워크 파티션, session timeout을 고려해야 합니다. 클라이언트의 장시간 GC나 네트워크 파티션 때문에 session이 만료되면 ZooKeeper는 임시 노드를 삭제하고 새 클라이언트가 락을 걸도록 허용하는데, 이전 클라이언트는 아직 세션 무효화를 인지하지 못한 채 자신이 여전히 락을 가졌다고 생각할 수 있습니다. 정확성 요구가 높은 시나리오에서는 여전히 Fencing Token을 함께 사용해, 이전 클라이언트가 복귀한 뒤 오래된 데이터를 쓰는 것을 막아야 합니다.

Redis로 분산 락을 구현할 때는 만료 시간으로 락이 해제되지 않아 생기는 데드락 문제를 피하지만, ZooKeeper는 임시 노드의 특성을 활용해 클라이언트 크래시 후의 락 해제 문제를 처리할 수 있습니다.

순차 노드를 사용하지 않는다고 가정하면, 락 획득을 시도하는 모든 클라이언트가 락을 쥔 자식 노드에 리스너를 걸게 됩니다. 그 락이 해제되면 락 획득을 시도하던 모든 클라이언트가 락을 두고 다투게 되므로 성능에 좋지 않습니다. 순차 노드를 사용하면 바로 앞 노드만 감시하면 되므로 성능에 더 유리합니다.

### 왜 바로 앞 노드에 리스너를 설정할까요?

> Watcher(이벤트 리스너)는 ZooKeeper의 매우 중요한 기능입니다. ZooKeeper는 사용자가 지정한 노드에 Watcher를 등록할 수 있게 하고, 특정 이벤트가 발생하면 ZooKeeper 서버가 관심 있는 클라이언트에 이벤트를 통지합니다. 이 메커니즘은 ZooKeeper가 분산 코디네이션 서비스를 구현하는 중요한 특성입니다.

같은 시간대에 많은 클라이언트가 동시에 락을 획득하려 할 수 있지만 성공하는 것은 하나뿐입니다. 락 획득에 실패했다면 다른 클라이언트가 이미 락을 성공적으로 획득했다는 뜻입니다. 락 획득에 실패한 클라이언트는 계속 반복해서 락을 시도하지 않고, 바로 앞 노드에 이벤트 리스너를 등록합니다.

이 이벤트 리스너의 역할은 이렇습니다. **앞 노드에 대응하는 클라이언트가 락을 해제하면(즉 앞 노드가 삭제되면 삭제 이벤트를 감시합니다), 락 획득에 실패한 클라이언트에게 알려(대기 중인 스레드를 깨움. Java의 `wait/notifyAll`) 락 획득을 시도하게 하고, 그러면 락 획득에 성공합니다.**

### 재진입 락은 어떻게 구현할까요?

여기서는 Curator의 `InterProcessMutex`가 구현한 재진입 락을 예로 설명합니다(소스 주소: [InterProcessMutex.java](https://github.com/apache/curator/blob/master/curator-recipes/src/main/java/org/apache/curator/framework/recipes/locks/InterProcessMutex.java)).

`InterProcessMutex#acquire` 메서드로 락을 획득하면 `InterProcessMutex#internalLock` 메서드가 호출됩니다.

```java
// 재진입 가능한 상호 배제 락을 획득하며, 성공할 때까지 대기합니다
@Override
public void acquire() throws Exception {
  if (!internalLock(-1, null)) {
    throw new IOException("Lost connection while trying to acquire lock: " + basePath);
  }
}
```

`internalLock` 메서드는 먼저 현재 락을 요청한 스레드를 가져온 뒤, `threadData`(`ConcurrentMap<Thread, LockData>` 타입)에서 현재 스레드에 대응하는 `lockData`를 가져옵니다. `lockData`에는 락 정보와 락을 건 횟수가 들어 있으며, 재진입 락을 구현하는 핵심입니다.

처음 락을 획득할 때는 `lockData`가 `null`입니다. 락 획득에 성공하면 현재 스레드와 그에 대응하는 `lockData`를 `threadData`에 넣습니다.

```java
private boolean internalLock(long time, TimeUnit unit) throws Exception {
  // 현재 락을 요청한 스레드를 가져옵니다
  Thread currentThread = Thread.currentThread();
  // 대응하는 lockData를 가져옵니다
  LockData lockData = threadData.get(currentThread);
  // 처음 락을 획득하는 경우 lockData는 null입니다
  if (lockData != null) {
    // 현재 스레드가 한 번 락을 획득한 뒤라면
    // 현재 스레드의 락이 존재하므로 lockCount를 증가시킨 뒤 반환하여 락 재진입을 구현합니다
    lockData.lockCount.incrementAndGet();
    return true;
  }
  // 락 획득 시도
  String lockPath = internals.attemptLock(time, unit, getLockNodeBytes());
  if (lockPath != null) {
    LockData newLockData = new LockData(currentThread, lockPath);
    // 락 획득에 성공하면 현재 스레드와 대응하는 lockData를 threadData에 넣습니다
    threadData.put(currentThread, newLockData);
    return true;
  }

  return false;
}
```

`LockData`는 `InterProcessMutex`의 정적 내부 클래스입니다.

```java
private final ConcurrentMap<Thread, LockData> threadData = Maps.newConcurrentMap();

private static class LockData
{
    // 현재 락을 보유한 스레드
    final Thread owningThread;
    // 락에 대응하는 자식 노드
    final String lockPath;
    // 락을 건 횟수
    final AtomicInteger lockCount = new AtomicInteger(1);

    private LockData(Thread owningThread, String lockPath)
    {
      this.owningThread = owningThread;
      this.lockPath = lockPath;
    }
}
```

이미 한 번 락을 획득했다면 이후에 다시 락을 획득하려 할 때 바로 `if (lockData != null)`에서 걸러지고, `lockData.lockCount.incrementAndGet();`이 실행되어 락 횟수가 1 증가합니다.

재진입 락 구현 로직 전체는 매우 단순합니다. 클라이언트에서 현재 스레드가 락을 획득했는지 직접 판단하고, 획득했다면 락 횟수를 1 늘리기만 하면 됩니다.

재진입의 경계도 유의해야 합니다. Curator `InterProcessMutex`의 재진입은 같은 JVM 안의 같은 스레드로 한정됩니다. Redisson의 `RLock`도 `UUID:threadId`로 락을 가진 스레드와 재진입 카운트를 기록하며, 같은 비즈니스 사용자가 JVM 간, 스레드 간에도 자연스럽게 재진입할 수 있다는 뜻이 아닙니다. 프로세스 간 또는 JVM 간의 비즈니스 수준 재진입이 필요하다면 애플리케이션 계층에서 비즈니스 신원, 멱등성, 중복 제거 로직을 설계해야 합니다.

## Fencing Token의 실무 적용

Fencing Token(격리 토큰)은 그 자체로는 단조 증가하는 버전 번호일 뿐이며, 자원 측에서 검증을 함께 해 줘야만 효과가 있습니다. 클라이언트가 데이터베이스, 오브젝트 스토리지, 외부 자원에 접근할 때는 반드시 token을 함께 보내야 하고, 자원 측은 지금까지 본 가장 큰 token을 저장해 두었다가 더 작은 token의 쓰기를 모두 거부해야 합니다. 그렇지 않으면 token만 따로 생성하는 것은 의미가 없습니다.

일반적인 적용 방식은 다음과 같습니다.

| 저장소/시스템 | Token 출처                                       | 검증 방식                                                                                                         |
| ------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| MySQL         | 비즈니스 테이블에 `fencing_token` 필드 추가      | `UPDATE ... SET fencing_token = ? WHERE id = ? AND ? > fencing_token`로 새 token이 저장된 token보다 큰지 보장     |
| 오브젝트 스토리지 | 쓰기 시 token 또는 버전 조건을 함께 전달     | 조건부 쓰기(Conditional Write) 또는 오브젝트 버전 제약 사용                                                       |
| ZooKeeper     | `zxid` 또는 znode stat version 사용을 고려할 수 있음 | 자원 측에서 이전 버전의 쓰기를 거부                                                                           |
| etcd          | `revision` / `mod_revision`                      | 조건부 트랜잭션(Txn)으로 버전 검증                                                                                |

주의: 외부 자원이 조건부 쓰기나 버전 검증을 지원하지 않는다면 정확성형 분산 락 시나리오를 맡기에 적합하지 않으므로, 더 강한 일관성을 가진 코디네이션 서비스로 바꾸거나 자원 쓰기 경로를 token 검증을 지원하도록 개조해야 합니다.

이것이 바로 앞에서 언급한 "락이 일찍 만료되는" 문제의 근원입니다. TTL을 늘리기만 해서는 "클라이언트 A는 여전히 자신이 락을 가졌다고 생각하지만 락은 실제로 이미 만료되어 클라이언트 B가 획득한" 시간 창을 없앨 수 없습니다. Fencing Token은 자원 측의 버전 검증으로 이를 최종 방어합니다.

## etcd / Consul 간단 비교

- **etcd**: Raft 기반이며 Lease, Txn, revision 등의 기능을 제공해 fencing을 포함한 코디네이션에 본질적으로 더 적합합니다. 클라우드 네이티브/Kubernetes 생태계에서 etcd가 더 흔합니다.
- **Consul**: Session + Lock을 제공하지만, session TTL의 오판과 fencing은 여전히 고려해야 합니다.

Java 생태계에서는 ZooKeeper + Curator가 더 성숙했고, 클라우드 네이티브/Kubernetes 생태계에서는 etcd가 더 흔합니다.

실제로 선택할 때는 팀에 이미 있는 인프라, 클라이언트 생태계, 성능 요구 사항, 장애 대응 능력을 함께 고려해야 합니다.

## 정리

이 글에서는 분산 락을 구현하는 두 가지 일반적인 방식인 **Redis**와 **ZooKeeper**를 주로 소개했고, etcd / Consul과의 비교도 간단히 덧붙였습니다. 구체적으로 어떤 방안을 선택할지는 비즈니스의 구체적인 요구에 따라 결정해야 합니다.

- 성능 요구가 높고 극단적인 상황에서 간헐적으로 동시 실행될 위험을 받아들일 수 있다면 Redis로 분산 락을 구현할 수 있습니다. 직접 구현하기보다 **Redisson**이 제공하는 기성 분산 락을 우선 선택하길 권장합니다.
- 신뢰성과 정확성 요구가 높다면 ZooKeeper나 etcd로 분산 락을 구현하고 Fencing Token을 함께 사용하길 권장합니다. ZooKeeper 분산 락은 **Curator** 프레임워크 기반으로 구현하길 권장합니다. 다만 요즘은 많은 프로젝트가 ZooKeeper를 사용하지 않으며, 분산 락 하나 때문에 ZooKeeper를 도입하는 것은 바람직하지 않습니다. 작은 기능 하나 때문에 시스템 복잡도를 높이는 것은 권하지 않습니다.

주의할 점은, Redis, ZooKeeper, etcd 등 어떤 방식으로 분산 락을 구현하든 프로세스 GC 중지, 네트워크 지연, 네트워크 파티션, 클럭 드리프트 같은 이상 상황에서는 리스(lease) 기반의 모든 분산 락에 클라이언트가 자신이 여전히 락을 가졌다고 착각하는 시간 창이 존재한다는 것입니다. 시스템의 신뢰성을 더 높이려면 Fencing Token 같은 자원 측 최종 방어 메커니즘을 도입해 오래된 클라이언트의 쓰기를 막길 권장합니다.
