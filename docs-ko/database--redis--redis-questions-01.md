---
title: Redis 면접 단골 질문 정리(상)
description: "최신 Redis 면접 질문 정리(상): Redis 기초, 5가지 대표 데이터 구조, 단일 스레드 모델 원리, 영속화 메커니즘, 메모리 축출 및 만료 전략, 분산 락과 메시지 큐 구현을 깊이 있게 다룹니다. 백엔드 면접을 준비하는 개발자에게 적합합니다!"
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis 면접 질문,Redis 기초,Redis 데이터 구조,Redis 스레드 모델,Redis 영속화,Redis 메모리 관리,Redis 성능 최적화,Redis 분산 락,Redis 메시지 큐,Redis 지연 큐,Redis 캐시 전략,Redis 단일 스레드,Redis 멀티 스레드,Redis 만료 전략,Redis 축출 전략
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-questions-01.md

## Redis 기초

### Redis란 무엇인가요?

[Redis](https://redis.io/) (**RE**mote **DI**ctionary **S**erver)는 C 언어로 개발된 오픈소스 NoSQL 데이터베이스(BSD 라이선스)입니다. 기존 데이터베이스와 달리 Redis의 데이터는 메모리에 저장되므로(인메모리 데이터베이스이며 영속화를 지원합니다) 읽기/쓰기 속도가 매우 빠르고, 분산 캐시 분야에서 널리 사용됩니다. 또한 Redis는 KV 키-값 쌍 데이터를 저장합니다.

다양한 비즈니스 시나리오를 충족하기 위해 Redis는 여러 데이터 타입(String, Hash, Sorted Set, Bitmap, HyperLogLog, GEO 등)을 내장하고 있습니다. 그리고 트랜잭션, 영속화, Lua 스크립트, 발행/구독 모델, 바로 사용할 수 있는 여러 클러스터 방식(Redis Sentinel, Redis Cluster)도 지원합니다.

![Redis 데이터 타입 개요](https://oss.javaguide.cn/github/javaguide/database/redis/redis-overview-of-data-types-2023-09-28.jpg)

Redis는 외부 의존성이 없으며, Linux와 OS X가 Redis를 가장 많이 개발하고 테스트하는 두 운영체제입니다. 공식적으로는 운영 환경에서 Linux에 Redis를 배포하도록 권장합니다.

개인 학습이라면 로컬에 Redis를 직접 설치하거나, Redis 공식 사이트에서 제공하는 [온라인 Redis 환경](https://redis.io/try/sandbox/)(일부 명령은 사용할 수 없습니다)으로 Redis를 직접 체험해 볼 수 있습니다.

![try-redis](https://oss.javaguide.cn/github/javaguide/database/redis/try.redis.io.png)

전 세계적으로 매우 많은 웹사이트가 Redis를 사용하고 있으며, [techstacks.io](https://techstacks.io/)에서는 [Redis를 사용하는 인기 사이트 목록](https://techstacks.io/tech/redis)을 따로 관리하고 있으니 관심 있으면 살펴보세요.

### ⭐️Redis는 왜 이렇게 빠른가요?

Redis는 내부적으로 매우 많은 성능 최적화를 해 두었으며, 그중 중요한 것은 다음 4가지입니다.

1. **순수 메모리 연산 (Memory-Based Storage)**: 가장 핵심적인 이유입니다. Redis의 데이터 읽기/쓰기는 모두 메모리에서 이루어지며 접근 속도는 나노초 단위입니다. 반면 기존 데이터베이스가 빈번하게 수행하는 디스크 읽기/쓰기는 밀리초 단위여서 둘 사이에는 몇 자릿수의 차이가 있습니다.
2. **효율적인 I/O 모델 (I/O Multiplexing & Single-Threaded Event Loop)**: Redis는 단일 스레드 이벤트 루프와 I/O 멀티플렉싱 기술을 함께 사용해, 하나의 스레드가 여러 네트워크 연결의 I/O 이벤트(읽기/쓰기 등)를 동시에 처리할 수 있게 합니다. 덕분에 멀티 스레드 모델의 컨텍스트 스위칭과 락 경합 문제를 피할 수 있습니다. 단일 스레드이지만 메모리 연산의 효율성과 I/O 멀티플렉싱이 결합되어 Redis는 많은 동시 요청을 거뜬히 처리합니다(Redis 스레드 모델은 뒤에서 자세히 소개합니다).
3. **최적화된 내부 데이터 구조 (Optimized Data Structures)**: Redis는 여러 데이터 타입(String, List, Hash, Set, Sorted Set 등)을 제공하며, 내부 구현에는 고도로 최적화된 인코딩 방식(ziplist, quicklist, skiplist, hashtable 등)을 사용합니다. Redis는 데이터 크기와 타입에 따라 가장 적합한 내부 인코딩을 동적으로 선택해 성능과 공간 효율 사이에서 최적의 균형을 잡습니다.
4. **간결하고 효율적인 통신 프로토콜 (Simple Protocol - RESP)**: Redis는 자체 설계한 RESP (REdis Serialization Protocol) 프로토콜을 사용합니다. 이 프로토콜은 구현이 단순하고 파싱 성능이 좋으며 바이너리 세이프(binary-safe)합니다. 클라이언트와 서버 사이 통신의 직렬화/역직렬화 오버헤드가 매우 작아 전체적인 상호작용 속도를 높이는 데 도움이 됩니다.

> 아래 그림이 내용을 잘 정리하고 있어 공유합니다. 출처는 [Why is Redis so fast?](https://twitter.com/alexxubyte/status/1498703822528544770)입니다.

![why-redis-so-fast](https://oss.javaguide.cn/github/javaguide/database/redis/why-redis-so-fast.png)

이렇게 빠르다면 왜 Redis를 메인 데이터베이스로 직접 쓰지 않을까요? 주된 이유는 메모리 비용이 너무 높고, Redis가 제공하는 데이터 영속화에도 여전히 데이터 유실 위험이 있기 때문입니다.

### Redis 외에 다른 분산 캐시 방안도 알고 계신가요?

면접에서 이 질문을 받는다면 면접관이 주로 보고 싶은 것은 다음과 같습니다.

1. 분산 캐시 방안으로 Redis를 선택할 때 엄밀한 조사와 고민을 거쳤는지, 아니면 단지 Redis가 요즘 "핫한" 기술이라서 선택했는지.
2. 분산 캐시 분야에서의 기술적 폭.

다른 방안을 알고 있고 최종적으로 왜 Redis를 선택했는지까지 설명할 수 있다면(한 걸음 더 나아간 답변입니다!) 면접에서 상당한 가산점이 됩니다!

아래에서는 대표적인 분산 캐시 기술 선택지를 간단히 이야기해 보겠습니다.

분산 캐시로는 역사가 오래되었고 많이 쓰인 것이 **Memcached**와 **Redis**입니다. 다만 요즘은 **Memcached**로 캐시를 구현하는 프로젝트를 거의 본 적이 없고, 모두 **Redis**를 바로 사용합니다.

Memcached는 분산 캐시가 막 부상하던 시기에 흔히 쓰였습니다. 이후 Redis가 발전하면서 사람들은 점차 더 강력한 Redis로 옮겨 갔습니다.

일부 대기업은 Redis와 비슷한 분산 고성능 KV 저장 데이터베이스를 오픈소스로 공개하기도 했습니다. 예를 들어 텐센트가 공개한 [**Tendis**](https://github.com/Tencent/Tendis)가 있습니다. Tendis는 유명 오픈소스 프로젝트인 [RocksDB](https://github.com/facebook/rocksdb)를 스토리지 엔진으로 사용하며, Redis 프로토콜과 Redis 4.0의 모든 데이터 모델과 100% 호환됩니다. Redis와 Tendis의 비교에 관해서는 텐센트 공식에서 [Redis vs Tendis: 콜드/핫 혼합 스토리지 버전 아키텍처 해설](https://mp.weixin.qq.com/s/MeYkfOIdnU6LYlsGb24KjQ)(중국어 글)이라는 글을 올린 적이 있으니 가볍게 참고해 보세요.

하지만 Tendis 프로젝트의 GitHub 커밋 기록을 보면 Tendis 오픈소스 버전은 사실상 더 이상 유지보수되지 않고 있습니다. 게다가 관심도도 높지 않고 사용하는 회사도 적습니다. 따라서 Tendis로 분산 캐시를 구현하는 것은 권장하지 않습니다.

현재 업계에서 비교적 인정받는 Redis 대체품은 아래 두 가지 오픈소스 분산 캐시입니다(둘 다 Redis의 인기에 편승해 유명해졌습니다).

- [Dragonfly](https://github.com/dragonflydb/dragonfly): 현대 애플리케이션의 부하 요구에 맞춰 만들어진 인메모리 데이터베이스로, Redis 및 Memcached API와 완전히 호환되어 마이그레이션 시 코드를 전혀 수정할 필요가 없으며, 세계에서 가장 빠른 인메모리 데이터베이스를 표방합니다.
- [KeyDB](https://github.com/Snapchat/KeyDB): Redis의 고성능 포크로, 멀티 스레딩, 메모리 효율, 높은 처리량에 집중합니다.

다만 개인적으로는 분산 캐시로 여전히 Redis를 첫 번째로 추천합니다. 오랜 세월 검증을 거쳤고 생태계가 매우 훌륭하며 자료도 풍부하기 때문입니다!

PS: 분량 문제로 위에서 언급한 분산 캐시 선택지를 자세히 소개하거나 비교하지는 않았습니다. 관심 있다면 직접 조사해 보세요.

### Redis와 Memcached의 차이점과 공통점을 설명해 주세요

요즘 회사들은 대체로 Redis로 캐시를 구현하며, Redis 자체도 갈수록 강력해지고 있습니다! 그래도 Redis와 Memcached의 차이점과 공통점을 알아 두면 기술 선택을 할 때 근거를 갖고 판단하는 데 도움이 됩니다!

**공통점**:

1. 둘 다 메모리 기반 데이터베이스이며, 보통 캐시로 사용합니다.
2. 둘 다 만료 전략이 있습니다.
3. 둘 다 성능이 매우 높습니다.

**차이점**:

1. **데이터 타입**: Redis는 더 풍부한 데이터 타입을 지원합니다(더 복잡한 활용 시나리오를 지원합니다). Redis는 단순한 k/v 타입 데이터뿐 아니라 list, set, zset, hash 같은 데이터 구조의 저장도 제공하지만, Memcached는 가장 단순한 k/v 데이터 타입만 지원합니다.
2. **데이터 영속화**: Redis는 데이터 영속화를 지원하여 메모리의 데이터를 디스크에 보관했다가 재시작할 때 다시 로드해 사용할 수 있습니다. 반면 Memcached는 데이터를 모두 메모리에만 저장합니다. 즉 Redis에는 장애 복구 메커니즘이 있고 Memcached에는 없습니다.
3. **클러스터 모드 지원**: Memcached에는 네이티브 클러스터 모드가 없어 클러스터에 데이터를 샤딩해 쓰는 일을 클라이언트에 의존해야 합니다. 반면 Redis는 3.0 버전부터 네이티브 클러스터 모드를 지원합니다.
4. **스레드 모델**: Memcached는 멀티 스레드, 논블로킹 IO 멀티플렉싱 네트워크 모델입니다. Redis는 단일 스레드 다중 IO 멀티플렉싱 모델을 사용합니다(Redis 6.0부터는 네트워크 데이터 읽기/쓰기에 멀티 스레드가 도입되었습니다).
5. **지원 기능**: Redis는 발행/구독 모델, Lua 스크립트, 트랜잭션 등을 지원하지만 Memcached는 지원하지 않습니다. 또한 Redis는 더 많은 프로그래밍 언어를 지원합니다.
6. **만료 데이터 삭제**: Memcached는 만료 데이터 삭제 전략으로 지연 삭제(Lazy Deletion)만 사용하지만, Redis는 지연 삭제와 주기적 삭제를 함께 사용합니다.

위 비교를 보면 이제 Memcached를 자신의 프로젝트 분산 캐시로 선택할 이유는 거의 없다고 생각할 수 있을 것입니다.

### ⭐️왜 Redis를 사용해야 하나요?

**1. 더 빠른 접근 속도**

기존 데이터베이스는 데이터를 디스크에 저장하지만, Redis는 메모리를 기반으로 하며 메모리의 접근 속도는 디스크보다 훨씬 빠릅니다. Redis를 도입하면 자주 접근하는 데이터를 Redis에 넣어 두고 다음부터는 메모리에서 바로 읽을 수 있으므로 속도를 수십 배, 심지어 수백 배까지 높일 수 있습니다.

**2. 고동시성**

MySQL 같은 데이터베이스의 QPS는 보통 4k 정도(4코어 8GB)이지만, Redis 캐시를 사용하면 5만 이상, 심지어 10만 이상도 쉽게 달성할 수 있습니다(단일 Redis 인스턴스 기준이며, Redis 클러스터라면 더 높습니다).

> QPS(Query Per Second): 서버가 초당 처리할 수 있는 쿼리 수입니다.

이를 보면 캐시를 직접 조작할 때 감당할 수 있는 요청 수가 데이터베이스에 직접 접근할 때보다 훨씬 많다는 것을 알 수 있습니다. 그래서 데이터베이스의 일부 데이터를 캐시로 옮겨, 사용자 요청의 일부가 데이터베이스를 거치지 않고 캐시에서 바로 처리되도록 할 수 있습니다. 그 결과 시스템 전체의 동시성이 높아집니다.

**3. 풍부한 기능**

Redis는 캐시 외에도 분산 락, Rate Limiting(요청 제한), 메시지 큐, 지연 큐 등의 시나리오에 사용할 수 있어 기능이 강력합니다!

### ⭐️왜 로컬 캐시가 아니라 Redis를 사용하나요?

| 특성 | 로컬 캐시 | Redis |
| ------------ | ------------------------------------ | -------------------------------- |
| 데이터 일관성 | 여러 서버에 배포하면 데이터 불일치 문제가 있음 | 데이터 일관성 유지 |
| 메모리 제한 | 단일 서버의 메모리에 제한됨 | 독립 배포로 메모리 공간이 더 큼 |
| 데이터 유실 위험 | 서버가 다운되면 데이터 유실 | 영속화 가능, 데이터가 잘 유실되지 않음 |
| 관리 및 유지보수 | 분산되어 있어 관리가 불편함 | 중앙 집중 관리, 풍부한 관리 도구 제공 |
| 기능 풍부성 | 기능이 제한적이며 보통 단순한 키-값 저장만 제공 | 기능이 풍부하고 여러 데이터 구조와 기능을 지원 |

로컬 캐시, 분산 캐시, 다단계 캐시에 대한 자세한 소개는 제가 쓴 [캐시 기초 면접 단골 질문 정리](https://javaguide.cn/database/redis/cache-basics.html)(중국어 글)를 참고하세요.

### 일반적인 캐시 읽기/쓰기 전략에는 어떤 것들이 있나요?

일반적인 캐시 읽기/쓰기 전략에 대한 자세한 소개는 제가 쓴 [자주 쓰이는 3가지 캐시 읽기/쓰기 전략 상세 설명](https://javaguide.cn/database/redis/3-commonly-used-cache-read-and-write-strategies.html)(중국어 글)을 참고하세요.

### Redis Module이란 무엇이고 어디에 쓰나요?

Redis는 4.0 버전부터 Module을 통한 기능 확장을 지원해 특수한 요구를 충족할 수 있습니다. 이 Module은 동적 링크 라이브러리(so 파일) 형태로 Redis에 로드되며, 매우 유연한 동적 기능 확장 방식이라 배워 둘 만합니다!

누구나 Redis를 기반으로 자신만의 Module을 커스텀 개발할 수 있습니다. 예를 들어 검색 엔진 기능, 커스텀 분산 락, 분산 Rate Limiting(요청 제한) 등을 구현할 수 있습니다.

현재 Redis 공식이 추천하는 Module은 다음과 같습니다.

- [RediSearch](https://github.com/RediSearch/RediSearch): 검색 엔진을 구현하는 모듈입니다.
- [RedisJSON](https://github.com/RedisJSON/RedisJSON): JSON 데이터를 처리하는 모듈입니다.
- [RedisGraph](https://github.com/RedisGraph/RedisGraph): 그래프 데이터베이스를 구현하는 모듈입니다.
- [RedisTimeSeries](https://github.com/RedisTimeSeries/RedisTimeSeries): 시계열 데이터를 처리하는 모듈입니다.
- [RedisBloom](https://github.com/RedisBloom/RedisBloom): 블룸 필터를 구현하는 모듈입니다.
- [RedisAI](https://github.com/RedisAI/RedisAI): 딥러닝/머신러닝 모델을 실행하고 그 데이터를 관리하는 모듈입니다.
- [RedisCell](https://github.com/brandur/redis-cell): 분산 Rate Limiting(요청 제한)을 구현하는 모듈입니다.
- ……

Redis 모듈에 대한 자세한 소개는 공식 문서 <https://redis.io/modules>를 참고하세요.

## ⭐️Redis 활용

### Redis는 캐시 외에 무엇을 할 수 있나요?

- **분산 락**: Redis로 분산 락을 구현하는 것은 비교적 흔한 방식입니다. 보통은 Redisson을 기반으로 분산 락을 구현합니다. Redis 분산 락에 대한 자세한 소개는 제가 쓴 [분산 락 상세 설명](https://javaguide.cn/distributed-system/distributed-lock.html)(중국어 글)을 참고하세요.
- **Rate Limiting(요청 제한)**: 일반적으로 Redis + Lua 스크립트로 구현합니다. Lua 스크립트를 직접 작성하고 싶지 않다면 Redisson의 `RRateLimiter`를 사용해 분산 Rate Limiting을 구현할 수도 있으며, 그 내부 구현은 Lua 코드 + 토큰 버킷 알고리즘입니다.
- **메시지 큐**: Redis 기본 제공 List 데이터 구조를 간단한 큐로 사용할 수 있습니다. Redis 5.0에 추가된 Stream 타입 데이터 구조는 메시지 큐로 쓰기에 더 적합합니다. Kafka와 비슷하게 토픽과 컨슈머 그룹 개념이 있고, 메시지 영속화와 ACK 메커니즘을 지원합니다.
- **지연 큐**: Redisson에는 지연 큐가 내장되어 있습니다(Sorted Set 기반으로 구현되어 있습니다).
- **분산 Session**: String 또는 Hash 데이터 타입으로 Session 데이터를 저장하면 모든 서버가 접근할 수 있습니다.
- **복잡한 비즈니스 시나리오**: Redis와 Redis 확장(예: Redisson)이 제공하는 데이터 구조를 이용하면 많은 복잡한 비즈니스 시나리오를 편리하게 구현할 수 있습니다. 예를 들어 Bitmap으로 활성 사용자를 집계하고, Sorted Set으로 랭킹을 관리하며, HyperLogLog로 웹사이트 UV와 PV를 집계할 수 있습니다.
- ……

### Redis로 분산 락을 어떻게 구현하나요?

Redis 분산 락 구현에 대한 자세한 소개는 제가 쓴 [분산 락 상세 설명](https://javaguide.cn/distributed-system/distributed-lock-implementations.html)(중국어 글)을 참고하세요.

### Redis로 메시지 큐를 만들 수 있나요? 어떻게 구현하나요?

먼저 결론부터 말씀드리겠습니다.

- **비즈니스가 단순하고, 양이 적으며, 극한의 성능을 추구하면서** 극히 낮은 확률의 데이터 유실을 감수할 수 있다면 **Redis Stream**을 사용하는 것이 최선입니다. MQ를 배포하고 유지보수하는 비용이 들지 않고, 이미 있는 Redis 컴포넌트를 재사용할 수 있기 때문입니다(MQ가 필요한 대부분의 프로젝트는 보통 Redis도 필요로 합니다).
- **금융급 비즈니스이거나, 데이터 양이 방대하거나, 메시지가 유실되지 않음을 엄격히 보장해야 한다면** 반드시 **Kafka, RabbitMQ** 같은 더 성숙한 MQ를 선택해야 합니다.

이 문제는 꽤 중요하고 기술 선택에도 활용할 수 있어서, 이를 자세히 소개하고 분석한 글을 따로 썼습니다. 시간이 충분한 분들은 틈틈이 몇 번 꼼꼼히 읽어 보고 즐겨찾기에 저장해 두시길 권합니다. [Redis로 메시지 큐를 만들 수 있나요? 어떻게 구현하나요?](https://javaguide.cn/database/redis/redis-stream-mq.html)(중국어 글)

### Redis로 지연 작업을 어떻게 구현하나요?

> 비슷한 질문:
>
> - 주문이 10분 안에 결제되지 않으면 만료되도록 하려면 Redis로 어떻게 구현하나요?
> - 빨간 봉투(홍바오)를 24시간 동안 확인하지 않으면 자동으로 환불되도록 하려면 Redis로 어떻게 구현하나요?

Redis로 지연 작업을 구현하는 방법은 크게 다음 두 가지입니다.

1. Redis 만료 이벤트 리스닝.
2. Redisson에 내장된 지연 큐.

Redis 만료 이벤트 리스닝은 적시성이 떨어지고, 메시지가 유실되며, 서비스 인스턴스가 여러 개일 때 메시지가 중복 소비되는 등의 문제가 있어 사용을 권장하지 않습니다.

Redisson에 내장된 지연 큐에는 다음과 같은 장점이 있습니다.

1. **메시지 유실 가능성이 줄어듭니다**: DelayedQueue의 메시지는 영속화되므로 Redis가 다운되어도 영속화 메커니즘에 따라 일부 메시지만 유실될 수 있고 영향이 크지 않습니다. 물론 데이터베이스를 스캔하는 방법을 보상 메커니즘으로 함께 사용할 수도 있습니다.
2. **메시지 중복 소비 문제가 없습니다**: 각 클라이언트는 같은 대상 큐에서 작업을 가져가므로 중복 소비 문제가 존재하지 않습니다.

Redis로 지연 작업을 구현하는 방법에 대한 자세한 소개는 제가 쓴 [Redis로 지연 작업을 어떻게 구현하나요?](database--redis--redis-delayed-task.md)(중국어 글)를 참고하세요.

## ⭐️Redis 데이터 타입

Redis의 5가지 기본 데이터 타입과 3가지 특수 데이터 타입에 대한 자세한 소개는 아래 두 글과 [Redis 공식 문서](https://redis.io/docs/data-types/)를 참고하세요.

- [Redis 5가지 기본 데이터 타입 상세 설명](https://javaguide.cn/database/redis/redis-data-structures-01.html)(중국어 글)
- [Redis 3가지 특수 데이터 타입 상세 설명](https://javaguide.cn/database/redis/redis-data-structures-02.html)(중국어 글)

### Redis에서 자주 쓰는 데이터 타입에는 어떤 것들이 있나요?

Redis에서 비교적 흔한 데이터 타입은 다음과 같습니다.

- **5가지 기본 데이터 타입**: String(문자열), List(리스트), Set(집합), Hash(해시), Zset(정렬 집합).
- **3가지 특수 데이터 타입**: HyperLogLog(카디널리티 집계), Bitmap(비트맵), Geospatial(지리 위치).

위에서 언급한 것들 외에도 [Bloom filter(블룸 필터)](https://javaguide.cn/cs-basics/data-structure/bloom-filter.html), Bitfield(비트필드) 같은 것이 더 있습니다.

### String의 활용 시나리오에는 어떤 것들이 있나요?

String은 Redis에서 가장 단순하면서 가장 많이 쓰이는 데이터 타입입니다. 바이너리 세이프한 데이터 타입이라 문자열, 정수, 부동소수점, 이미지(이미지의 base64 인코딩 또는 디코딩 결과, 혹은 이미지 경로), 직렬화된 객체 등 어떤 타입의 데이터든 저장할 수 있습니다.

String의 일반적인 활용 시나리오는 다음과 같습니다.

- 일반 데이터(예: Session, Token, 직렬화된 객체, 이미지 경로) 캐시.
- 사용자의 단위 시간당 요청 수(간단한 Rate Limiting에 활용 가능), 페이지의 단위 시간당 방문 수 같은 카운팅.
- 분산 락(`SETNX key value` 명령으로 가장 간단한 분산 락을 구현할 수 있습니다).
- ……

String에 대한 자세한 소개는 [Redis 5가지 기본 데이터 타입 상세 설명](https://javaguide.cn/database/redis/redis-data-structures-01.html)(중국어 글)을 참고하세요.

### 객체 데이터를 저장할 때 String과 Hash 중 어느 것이 더 좋은가요?

둘을 간단히 비교해 보겠습니다.

- **객체 저장 방식**: String은 직렬화된 객체 데이터를 저장하며 객체 전체를 저장하므로 조작이 단순하고 직관적입니다. Hash는 객체의 각 필드를 개별적으로 저장하므로 일부 필드의 정보만 가져오거나 일부 필드를 수정/추가할 수 있어 네트워크 트래픽을 절약합니다. 객체의 일부 필드가 자주 바뀌거나 객체의 개별 필드 정보를 자주 따로 조회해야 한다면 Hash가 매우 적합합니다.
- **메모리 소비**: Hash는 보통 String보다 메모리를 더 절약하며, 특히 필드 수가 많고 필드 길이가 짧을 때 그렇습니다. Redis는 작은 Hash를 최적화(예: ziplist로 저장)하여 메모리 사용량을 더 낮춥니다.
- **복잡한 객체 저장**: 여러 단계로 중첩되었거나 구조가 복잡한 객체를 다룰 때는 각 필드를 독립적으로 저장하고 조작할 필요가 없으므로 String이 더 편리합니다.
- **성능**: String의 조작은 보통 O(1) 시간 복잡도를 가집니다. 객체 전체를 저장하므로 조작이 단순하고 직관적이며 전반적인 읽기/쓰기 성능이 좋습니다. Hash는 여러 필드에 대한 추가/삭제/수정/조회를 처리해야 하므로, 필드가 많고 자주 바뀌는 경우 추가적인 성능 오버헤드가 생길 수 있습니다.

정리하면 다음과 같습니다.

- 대부분의 경우 객체 데이터 저장에는 **String**이 더 적합합니다. 특히 객체 구조가 단순하고 전체 읽기/쓰기가 주된 조작일 때 그렇습니다.
- 객체의 일부 필드를 빈번하게 조작하거나 메모리를 절약해야 한다면 **Hash**가 더 나은 선택일 수 있습니다.

### String의 내부 구현은 무엇인가요?

Redis는 C 언어로 작성되었지만, Redis String 타입의 내부 구현은 C 언어의 문자열(즉 널 문자 `\0`로 끝나는 문자 배열)이 아니라 직접 만든 [SDS](https://github.com/antirez/sds)(Simple Dynamic String, 단순 동적 문자열)를 사용합니다.

SDS는 원래 Redis 작성자가 일상적인 C 언어 개발을 위해 설계한 C 문자열이었는데, 이후 Redis에 적용되면서 고성능 연산에 맞게 많은 수정과 개선을 거쳤습니다.

Redis 7.0의 SDS 소스 코드 일부는 다음과 같습니다(<https://github.com/redis/redis/blob/7.0/src/sds.h>).

```c
/* Note: sdshdr5 is never used, we just access the flags byte directly.
 * However is here to document the layout of type 5 SDS strings. */
struct __attribute__ ((__packed__)) sdshdr5 {
    unsigned char flags; /* 3 lsb of type, and 5 msb of string length */
    char buf[];
};
struct __attribute__ ((__packed__)) sdshdr8 {
    uint8_t len; /* used */
    uint8_t alloc; /* excluding the header and null terminator */
    unsigned char flags; /* 3 lsb of type, 5 unused bits */
    char buf[];
};
struct __attribute__ ((__packed__)) sdshdr16 {
    uint16_t len; /* used */
    uint16_t alloc; /* excluding the header and null terminator */
    unsigned char flags; /* 3 lsb of type, 5 unused bits */
    char buf[];
};
struct __attribute__ ((__packed__)) sdshdr32 {
    uint32_t len; /* used */
    uint32_t alloc; /* excluding the header and null terminator */
    unsigned char flags; /* 3 lsb of type, 5 unused bits */
    char buf[];
};
struct __attribute__ ((__packed__)) sdshdr64 {
    uint64_t len; /* used */
    uint64_t alloc; /* excluding the header and null terminator */
    unsigned char flags; /* 3 lsb of type, 5 unused bits */
    char buf[];
};
```

소스 코드를 보면 SDS에는 SDS_TYPE_5(실제로는 사용되지 않음), SDS_TYPE_8, SDS_TYPE_16, SDS_TYPE_32, SDS_TYPE_64의 다섯 가지 구현이 있고, 이 중 뒤의 네 가지만 실제로 사용됩니다. Redis는 초기화 길이에 따라 사용할 타입을 결정하여 메모리 사용을 줄입니다.

| 타입 | 바이트 | 비트 |
| -------- | ---- | --- |
| sdshdr5 | < 1 | <8 |
| sdshdr8 | 1 | 8 |
| sdshdr16 | 2 | 16 |
| sdshdr32 | 4 | 32 |
| sdshdr64 | 8 | 64 |

뒤의 네 가지 구현은 모두 다음 4가지 속성을 가집니다.

- `len`: 문자열의 길이, 즉 이미 사용 중인 바이트 수입니다.
- `alloc`: 사용 가능한 문자 공간의 총 크기이며, alloc-len이 SDS의 남은 공간 크기입니다.
- `buf[]`: 실제로 문자열을 저장하는 배열입니다.
- `flags`: 하위 3비트에 타입 플래그를 저장합니다.

SDS는 C 언어의 문자열에 비해 다음과 같은 개선점이 있습니다.

1. **버퍼 오버플로를 방지할 수 있습니다**: C 언어의 문자열을 수정(예: 이어 붙이기)할 때 충분한 길이의 메모리 공간이 할당되어 있지 않으면 버퍼 오버플로가 발생합니다. SDS는 수정할 때 먼저 len 속성으로 공간이 충분한지 확인하고, 부족하면 필요한 크기로 먼저 확장한 뒤 수정 작업을 수행합니다.
2. **문자열 길이를 얻는 복잡도가 낮습니다**: C 언어에서 문자열의 길이는 보통 순회하며 세어서 구하므로 시간 복잡도가 O(n)입니다. SDS는 len 속성을 바로 읽으면 되므로 시간 복잡도가 O(1)입니다.
3. **메모리 할당 횟수를 줄입니다**: 문자열을 수정(증가/감소)할 때마다 메모리를 다시 할당해야 하는 것(C 언어의 문자열이 그렇습니다)을 피하기 위해, SDS는 공간 사전 할당과 지연 공간 해제라는 두 가지 최적화 전략을 구현했습니다. SDS의 문자열을 늘려야 할 때 Redis는 SDS에 메모리를 할당하면서 특정 알고리즘에 따라 여분의 메모리도 함께 할당하므로, 문자열 증가 작업을 연속으로 수행할 때 필요한 메모리 재할당 횟수를 줄일 수 있습니다. SDS의 문자열을 줄여야 할 때는 해당 메모리를 즉시 회수하지 않고 기록해 두었다가 이후에 사용합니다(수동 해제도 지원하며 이를 위한 API가 있습니다).
4. **바이너리 세이프**: C 언어의 문자열은 널 문자 `\0`를 문자열 종료 표시로 사용하는데 여기에는 문제가 있습니다. 이미지, 비디오, 오디오 같은 일부 바이너리 파일에는 널 문자가 포함될 수 있어 C 문자열로는 올바르게 저장할 수 없습니다. SDS는 len 속성으로 문자열의 종료 여부를 판단하므로 이런 문제가 없습니다.

🤐 한 가지 덧붙이면, 많은 글에서 SDS의 정의를 다음과 같이 설명합니다.

```c
struct sdshdr {
    unsigned int len;
    unsigned int free;
    char buf[];
};
```

이것도 틀리지 않았으며 Redis 3.2 이전에는 실제로 이렇게 정의되어 있었습니다. 이후 이런 정의 방식에 문제가 있어 `len`과 `free`가 4바이트를 사용하면서 낭비가 발생했습니다. Redis 3.2 이후 Redis는 SDS 정의를 개선해 현재의 5가지 타입으로 나누었습니다.

### 장바구니 정보는 String과 Hash 중 어느 것으로 저장하는 것이 더 좋은가요?

장바구니의 상품은 자주 수정되고 변동되므로 장바구니 정보는 Hash로 저장하는 것을 권장합니다.

- 사용자 id를 key로 사용
- 상품 id를 field로, 상품 수량을 value로 사용

![Hash로 관리하는 간단한 장바구니 정보](https://oss.javaguide.cn/github/javaguide/database/redis/hash-shopping-cart.png)

그렇다면 사용자 장바구니 정보는 구체적으로 어떻게 관리해야 할까요?

- 사용자가 상품을 추가하면 Hash에 새로운 field와 value를 추가합니다.
- 장바구니 정보를 조회하려면 해당 Hash를 순회합니다.
- 상품 수량을 변경하려면 해당 value 값을 직접 수정합니다(직접 set 하거나 연산을 해도 됩니다).
- 상품을 삭제하려면 Hash에서 해당 field를 삭제합니다.
- 장바구니를 비우려면 해당 key를 삭제하면 됩니다.

여기서는 비즈니스가 비교적 단순한 장바구니 시나리오를 예로 들었을 뿐이며, 실제 이커머스 시나리오에서는 field에 상품 id 하나만 저장해서는 요구 사항을 충족할 수 없습니다.

### Redis로 랭킹을 어떻게 구현하나요?

Redis에는 `Sorted Set`(정렬 집합)이라는 데이터 타입이 있으며 각종 랭킹 시나리오에 자주 쓰입니다. 예를 들어 라이브 방송에서 선물을 보낸 순위, 위챗 모멘트의 걸음 수 순위, 왕자영요(Honor of Kings)의 랭크 순위, 화제 인기도 순위 등이 있습니다.

관련 Redis 명령은 다음과 같습니다. `ZRANGE`(오름차순 정렬), `ZREVRANGE`(내림차순 정렬), `ZREVRANK`(지정한 요소의 순위).

![](https://oss.javaguide.cn/github/javaguide/database/redis/2021060714195385.png)

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719071115140.png)

### Redis의 정렬 집합은 내부적으로 왜 균형 트리, 레드-블랙 트리, B+ 트리가 아니라 스킵 리스트를 사용하나요?

이 면접 질문은 많은 대기업이 즐겨 묻는 편이며 난이도가 꽤 높습니다.

- 균형 트리 vs 스킵 리스트: 균형 트리의 삽입, 삭제, 조회 시간 복잡도는 스킵 리스트와 마찬가지로 **O(log n)**입니다. 범위 조회도 균형 트리에서 중위 순회로 스킵 리스트와 같은 효과를 낼 수 있습니다. 하지만 삽입이나 삭제를 할 때마다 트리 전체의 좌우 노드가 절대적으로 균형을 이루도록 보장해야 하고, 불균형이 되면 회전 연산으로 균형을 유지해야 하므로 이 과정이 꽤 많은 시간이 듭니다. 스킵 리스트는 애초에 균형 트리의 몇 가지 단점을 극복하기 위해 탄생했습니다. 스킵 리스트는 엄격하게 강제된 균형이 아니라 확률적 균형을 사용하므로, 스킵 리스트의 삽입·삭제 알고리즘은 균형 트리의 대응 알고리즘보다 훨씬 단순하고 속도도 훨씬 빠릅니다.
- 레드-블랙 트리 vs 스킵 리스트: 레드-블랙 트리에 비해 스킵 리스트는 구현도 더 단순하며, 블랙 균형을 유지하기 위한 회전과 색 변경(레드-블랙 변환)이 필요 없습니다. 또한 구간으로 데이터를 찾는 연산은 레드-블랙 트리의 효율이 스킵 리스트만큼 높지 않습니다.
- B+ 트리 vs 스킵 리스트: B+ 트리는 데이터베이스와 파일 시스템에서 자주 쓰는 인덱스 구조로 더 적합하며, 핵심 아이디어는 가능한 한 적은 IO로 가능한 한 많은 인덱스를 찾아 데이터를 조회하는 것입니다. Redis 같은 인메모리 데이터베이스는 이런 점에 별로 관심이 없습니다. Redis는 인메모리 데이터베이스이므로 대량의 데이터를 저장할 수 없고, 따라서 인덱스를 B+ 트리 방식으로 관리할 필요 없이 확률에 따라 무작위로 관리하면 되어 메모리를 절약할 수 있기 때문입니다. 또한 스킵 리스트로 zset을 구현하는 편이 B+ 트리보다 더 단순합니다. 삽입할 때 인덱스를 통해 데이터를 연결 리스트의 적절한 위치에 넣고 일정 높이의 인덱스를 무작위로 관리하기만 하면 되며, B+ 트리처럼 삽입 시 불균형이 발견되면 노드를 분할하고 병합할 필요도 없습니다.

이와 별개로, 정렬 집합의 기본 사용법부터 스킵 리스트의 소스 코드 분석과 구현까지 다룬 글을 따로 써 두었습니다. Redis 정렬 집합의 내부 구현인 스킵 리스트를 더 깊이 이해하고 익히는 데 도움이 될 것입니다. [Redis는 왜 스킵 리스트로 정렬 집합을 구현할까](https://javaguide.cn/database/redis/redis-skiplist.html)(중국어 글). 스킵 리스트의 기본 구조, 복잡도, 범위 조회만 먼저 훑어보고 싶다면 [스킵 리스트 면접 질문 정리](https://javaguide.cn/cs-basics/data-structure/skip-list.html)(중국어 글)를 보세요.

### Set의 활용 시나리오는 무엇인가요?

Redis의 `Set`은 순서가 없는 집합으로, 집합 안의 요소는 선후 순서가 없지만 모두 유일하며 Java의 `HashSet`과 비슷합니다.

`Set`의 일반적인 활용 시나리오는 다음과 같습니다.

- 저장하는 데이터가 중복되면 안 되는 시나리오: 웹사이트 UV 집계(데이터 양이 매우 큰 경우에는 `HyperLogLog`가 더 적합합니다), 게시글 좋아요, 피드 좋아요 등.
- 여러 데이터 소스의 교집합, 합집합, 차집합을 구해야 하는 시나리오: 공통 친구(교집합), 공통 팔로워(교집합), 공통 팔로잉(교집합), 친구 추천(차집합), 음악 추천(차집합), 구독 계정 추천(차집합 + 교집합) 등.
- 데이터 소스에서 요소를 무작위로 가져와야 하는 시나리오: 추첨 시스템, 무작위 호명 등.

### Set으로 추첨 시스템을 어떻게 구현하나요?

`Set`으로 간단한 추첨 시스템을 구현하려면 다음 몇 가지 명령만 사용하면 됩니다.

- `SADD key member1 member2 ...`: 지정한 집합에 하나 이상의 요소를 추가합니다.
- `SPOP key count`: 지정한 집합에서 하나 이상의 요소를 무작위로 제거하면서 가져옵니다. 중복 당첨을 허용하지 않는 시나리오에 적합합니다.
- `SRANDMEMBER key count`: 지정한 집합에서 지정한 개수의 요소를 무작위로 가져옵니다. 중복 당첨을 허용하는 시나리오에 적합합니다.

### Bitmap으로 활성 사용자를 어떻게 집계하나요?

Bitmap은 연속된 이진수(0과 1)를 저장하며, Bitmap을 이용하면 단 1비트로 어떤 요소에 대응하는 값이나 상태를 표현할 수 있고 key가 곧 해당 요소 자체가 됩니다. 8비트가 1바이트를 이루므로 Bitmap 자체가 저장 공간을 크게 절약해 줍니다.

Bitmap을 이진수(0과 1)를 저장하는 배열로 볼 수 있으며, 배열 각 요소의 인덱스를 offset(오프셋)이라고 합니다.

![img](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220720194154133.png)

Bitmap으로 활성 사용자를 집계하려면 날짜(일 단위)를 key로, 사용자 ID를 offset으로 사용하고, 해당 날짜에 활성화된 적이 있으면 1로 설정하면 됩니다.

데이터 초기화:

```bash
> SETBIT 20210308 1 1
(integer) 0
> SETBIT 20210308 2 1
(integer) 0
> SETBIT 20210309 1 1
(integer) 0
```

20210308~20210309 전체 활성 사용자 수 집계:

```bash
> BITOP and desk1 20210308 20210309
(integer) 1
> BITCOUNT desk1
(integer) 1
```

20210308~20210309 온라인 활성 사용자 수 집계:

```bash
> BITOP or desk2 20210308 20210309
(integer) 1
> BITCOUNT desk2
(integer) 2
```

### HyperLogLog는 어떤 시나리오에 적합한가요?

HyperLogLog(HLL)는 매우 기발한 확률적 데이터 구조로, 아주 까다로운 빅데이터 문제 하나를 전문적으로 해결합니다. 방대한 데이터에서 아주 적은 메모리로 집합 안의 중복되지 않는 요소의 개수, 즉 흔히 말하는 카디널리티(Cardinality)를 추정하는 것입니다.

HLL의 가장 핵심적인 트레이드오프는 약간의 정확도 손실을 감수하는 대신 엄청난 메모리 공간을 절약하는 것입니다. HLL이 내놓는 값은 100% 정확한 숫자가 아니라, 매우 작은 표준 오차(Redis에서는 기본 0.81%)를 가진 근사값입니다.

**이 핵심 트레이드오프를 바탕으로, HyperLogLog는 다음과 같은 특징을 가진 시나리오에 가장 적합합니다.**

1. **데이터 양이 매우 크고 메모리에 민감한 경우:** 이것이 HLL의 주 무대입니다. 예를 들어 일일 활성 사용자가 1억 명인 App의 일별 순 방문자 수를 집계해야 한다고 해 봅시다. 기존 Set으로 사용자 ID를 저장하면 ID 하나가 수십 바이트를 차지하므로 1억 개의 ID에는 몇 GB, 심지어 수십 GB의 메모리가 필요할 수 있는데, 이는 많은 상황에서 받아들일 수 없습니다. 반면 HLL은 Redis에서 고정 12KB의 메모리만으로 천문학적인 규모의 카디널리티를 처리할 수 있으며, 이는 혁신적인 장점입니다.
2. **결과의 정확도가 100%일 필요가 없는 경우:** 이것이 HLL을 사용하기 위한 전제입니다. 예를 들어 프로덕트 매니저가 인기 게시글의 UV(순 방문자 수)가 대략 1000만인지 1010만인지 알고 싶어 한다면, 이 미세한 차이는 보통 비즈니스 의사결정에 영향을 주지 않습니다. 하지만 거래 시스템의 정확한 거래 건수를 집계하는 시나리오라면 HLL은 전혀 적합하지 않습니다. 금융 시나리오는 100% 정확해야 하기 때문입니다.

**그러므로 HyperLogLog의 구체적인 활용 시나리오는 매우 분명합니다.**

- **웹사이트/App의 UV(Unique Visitor) 집계:** 예를 들어 메인 페이지에 하루 동안 서로 다른 IP나 사용자 ID가 몇 개 방문했는지 집계합니다.
- **검색 엔진 키워드 집계:** 하루 동안 서로 다른 사용자 몇 명이 특정 키워드를 검색했는지 집계합니다.
- **소셜 네트워크 상호작용 집계:** 예를 들어 웨이보 게시글 하나를 서로 다른 사용자 몇 명이 리포스트했는지 집계합니다.

이런 시나리오에서 우리가 관심을 두는 것은 자릿수와 추세이지, 한 자릿수 단위의 차이가 아닙니다.

마지막으로, Redis의 구현은 매우 똑똑해서 카디널리티의 크기에 따라 내부적으로 **희소 행렬**(차지하는 공간이 더 작음)과 **밀집 행렬**(고정 12KB) 사이를 자동으로 전환하여 메모리 사용을 더욱 최적화합니다. 요컨대 방대한 데이터에 대해 중복 제거 카운팅이 필요하고 미세한 오차를 받아들일 수 있다면 HyperLogLog가 최선의 선택입니다.

### HyperLogLog로 페이지 UV를 어떻게 집계하나요?

HyperLogLog로 페이지 UV를 집계하려면 주로 다음 두 명령을 사용합니다.

- `PFADD key element1 element2 ...`: 하나 이상의 요소를 HyperLogLog에 추가합니다.
- `PFCOUNT key1 key2`: 하나 이상의 HyperLogLog의 고유 카운트를 가져옵니다.

1. 지정한 페이지를 방문한 각 사용자 ID를 `HyperLogLog`에 추가합니다.

```bash
PFADD PAGE_1:UV USER1 USER2 ...... USERn
```

2. 지정한 페이지의 UV를 집계합니다.

```bash
PFCOUNT PAGE_1:UV
```

### 어떤 요소가 방대한 요소 집합에 없는지 판단하고 싶다면 어떤 데이터 타입을 사용하나요?

이것은 블룸 필터의 전형적인 활용 시나리오입니다. 블룸 필터는 어떤 요소가 확실히 존재하지 않는다 또는 존재할 수도 있다고 알려 줍니다. 공간 효율이 매우 높고 어느 정도의 오탐률이 있지만 누락(false negative)은 절대 없습니다. 즉 블룸 필터가 어떤 요소가 존재한다고 말하면 낮은 확률로 오탐일 수 있지만, 블룸 필터가 어떤 요소가 없다고 말하면 그 요소는 반드시 없습니다.

Bloom Filter의 간단한 원리도는 다음과 같습니다.

![Bloom Filter의 간단한 원리 도식](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/bloom-filter-simple-schematic-diagram.png)

문자열을 블룸 필터에 추가하려고 저장할 때, 이 문자열은 먼저 여러 해시 함수로 서로 다른 해시 값이 생성되고, 그에 대응하는 비트 배열의 인덱스를 1로 설정합니다(비트 배열을 초기화할 때는 모든 위치가 0입니다). 같은 문자열을 두 번째로 저장할 때는 이전에 대응하는 위치가 이미 1로 설정되어 있으므로 이 값이 이미 존재함을 쉽게 알 수 있습니다(중복 제거가 매우 편리합니다).

어떤 문자열이 블룸 필터에 있는지 판단해야 할 때는, 주어진 문자열에 대해 같은 해시 계산을 다시 수행해 값을 얻은 뒤 비트 배열의 각 요소가 모두 1인지 확인하면 됩니다. 값이 모두 1이면 이 값이 블룸 필터에 있다는 뜻이고, 1이 아닌 값이 하나라도 있으면 해당 요소가 블룸 필터에 없다는 뜻입니다.

블룸 필터의 오탐, 삭제가 어려운 이유, Guava와 RedisBloom 사용법은 [블룸 필터 상세 설명](https://javaguide.cn/cs-basics/data-structure/bloom-filter.html)(중국어 글)에서 계속 볼 수 있습니다.

## ⭐️Redis 영속화 메커니즘(중요)

Redis 영속화 메커니즘(RDB 영속화, AOF 영속화, RDB와 AOF의 혼합 영속화)과 관련된 질문은 꽤 많고 중요하기도 해서, Redis 영속화 메커니즘 관련 지식과 질문을 정리한 글을 따로 분리해 두었습니다: [Redis 영속화 메커니즘 상세 설명](https://javaguide.cn/database/redis/redis-persistence.html)(중국어 글).

## ⭐️Redis 스레드 모델(중요)

읽기/쓰기 명령에 대해 Redis는 줄곧 단일 스레드 모델이었습니다. 다만 Redis 4.0 버전 이후 큰 키-값 쌍의 비동기 삭제 같은 작업을 실행하기 위해 멀티 스레드가 도입되었고, Redis 6.0 버전 이후에는 네트워크 요청을 처리하기 위해(네트워크 IO 읽기/쓰기 성능 향상) 멀티 스레드가 도입되었습니다.

### Redis 단일 스레드 모델에 대해 알고 계신가요?

**Redis는 Reactor 패턴을 기반으로 효율적인 이벤트 처리 모델을 설계하고 개발했습니다**(Netty의 스레드 모델도 Reactor 패턴을 기반으로 하며, Reactor 패턴은 과연 고성능 IO의 초석이라 할 만합니다). 이 이벤트 처리 모델은 Redis의 파일 이벤트 처리기(file event handler)에 해당합니다. 파일 이벤트 처리기(file event handler)는 단일 스레드 방식으로 실행되므로, 일반적으로 Redis를 단일 스레드 모델이라고 말합니다.

《Redis 설계와 구현》(중국어 도서)에 파일 이벤트 처리기를 소개한 대목이 있는데 꽤 잘 쓰였다고 생각합니다.

> Redis는 Reactor 패턴을 기반으로 자체 네트워크 이벤트 처리기를 개발했습니다. 이 처리기를 파일 이벤트 처리기(file event handler)라고 부릅니다.
>
> - 파일 이벤트 처리기는 I/O 멀티플렉싱(multiplexing) 프로그램을 사용해 여러 소켓을 동시에 감시하고, 소켓이 현재 수행 중인 작업에 따라 소켓에 서로 다른 이벤트 처리기를 연결합니다.
> - 감시 중인 소켓이 연결 응답(accept), 읽기(read), 쓰기(write), 닫기(close) 등의 작업을 수행할 준비가 되면 그 작업에 대응하는 파일 이벤트가 발생하고, 이때 파일 이벤트 처리기는 소켓에 미리 연결해 둔 이벤트 처리기를 호출해 이러한 이벤트를 처리합니다.
>
> **파일 이벤트 처리기는 단일 스레드 방식으로 실행되지만, I/O 멀티플렉싱 프로그램을 사용해 여러 소켓을 감시하기 때문에** 파일 이벤트 처리기는 고성능 네트워크 통신 모델을 구현하는 동시에, 마찬가지로 단일 스레드 방식으로 실행되는 Redis 서버의 다른 모듈과도 잘 연동될 수 있습니다. 이로써 Redis 내부의 단일 스레드 설계가 가진 단순성이 유지됩니다.

**단일 스레드인데 어떻게 수많은 클라이언트 연결을 감시할까요?**

Redis는 **IO 멀티플렉싱 프로그램**을 통해 클라이언트로부터 오는 수많은 연결을 감시합니다(즉 여러 socket을 감시합니다). 관심 있는 이벤트와 그 종류(읽기, 쓰기)를 커널에 등록하고 각 이벤트가 발생했는지 감시합니다.

이 방식의 장점은 매우 분명합니다. **I/O 멀티플렉싱 기술을 사용하므로 Redis는 수많은 클라이언트 연결을 감시하기 위해 별도의 스레드를 추가로 만들 필요가 없어 자원 소모가 줄어듭니다**(NIO의 `Selector` 컴포넌트와 매우 비슷합니다).

파일 이벤트 처리기(file event handler)는 크게 4개 부분으로 구성됩니다.

- 여러 socket(클라이언트 연결)
- IO 멀티플렉싱 프로그램(여러 클라이언트 연결을 지원하는 핵심)
- 파일 이벤트 디스패처(socket을 해당 이벤트 처리기에 연결)
- 이벤트 처리기(연결 응답 처리기, 명령 요청 처리기, 명령 응답 처리기)

![파일 이벤트 처리기(file event handler)](https://oss.javaguide.cn/github/javaguide/database/redis/redis-event-handler.png)

### Redis 6.0 이전에는 왜 멀티 스레드를 사용하지 않았나요?

Redis가 단일 스레드 모델이라고 하지만 실제로는 **Redis 4.0 이후 버전부터 이미 멀티 스레드 지원이 추가되었습니다.**

다만 Redis 4.0에서 추가된 멀티 스레드는 주로 큰 키-값 쌍의 삭제 명령을 위한 것으로, 이런 명령을 사용하면 메인 스레드 외의 다른 스레드가 "비동기로 처리"하여 메인 스레드에 미치는 영향을 줄입니다.

이를 위해 Redis 4.0 이후 몇 가지 비동기 명령이 추가되었습니다.

- `UNLINK`: `DEL` 명령의 비동기 버전으로 볼 수 있습니다.
- `FLUSHALL ASYNC`: 현재 `SELECT`한 데이터베이스에 국한되지 않고 모든 데이터베이스의 모든 키를 비웁니다.
- `FLUSHDB ASYNC`: 현재 `SELECT`한 데이터베이스의 모든 키를 비웁니다.

![redis4.0 more thread](https://oss.javaguide.cn/github/javaguide/database/redis/redis4.0-more-thread.png)

종합하면 Redis 6.0 이전까지 Redis의 주요 작업은 여전히 단일 스레드로 처리되었습니다.

**그렇다면 Redis 6.0 이전에는 왜 멀티 스레드를 사용하지 않았을까요?** 주된 이유는 다음 3가지라고 생각합니다.

- 단일 스레드 프로그래밍은 쉽고 유지보수하기도 더 쉽습니다.
- Redis의 성능 병목은 CPU가 아니라 주로 메모리와 네트워크에 있습니다.
- 멀티 스레드에서는 데드락, 스레드 컨텍스트 스위칭 같은 문제가 생기며 심지어 성능에 영향을 줄 수도 있습니다.

관련 읽을거리: [왜 Redis는 단일 스레드 모델을 선택했을까?](https://draveness.me/whys-the-design-redis-single-thread/)(중국어 글)

### Redis 6.0 이후에는 왜 멀티 스레드를 도입했나요?

**Redis 6.0이 멀티 스레드를 도입한 주된 이유는 네트워크 IO 읽기/쓰기 성능을 높이기 위해서입니다.** 이것이 Redis의 성능 병목 중 하나이기 때문입니다(Redis의 병목은 주로 메모리와 네트워크에 의해 제한됩니다).

Redis 6.0이 멀티 스레드를 도입했지만, Redis의 멀티 스레드는 네트워크 데이터 읽기/쓰기처럼 시간이 많이 드는 작업에만 사용되고 명령 실행은 여전히 단일 스레드로 순차 실행됩니다. 따라서 스레드 안전성 문제를 걱정할 필요도 없습니다.

Redis 6.0의 멀티 스레드는 기본적으로 비활성화되어 있고 메인 스레드만 사용합니다. 활성화하려면 IO 스레드 수를 1보다 크게 설정해야 하며, redis 설정 파일 `redis.conf`를 수정해야 합니다.

```bash
io-threads 4 # 1로 설정하면 메인 스레드만 활성화됩니다. 공식 사이트에서는 4코어 머신은 2~3개 스레드, 8코어는 6개 스레드로 설정하길 권장합니다
```

추가로 다음 사항이 있습니다.

- io-threads의 개수는 한 번 설정하면 config로 동적으로 설정할 수 없습니다.
- ssl을 설정하면 io-threads는 동작하지 않습니다.

멀티 스레드를 활성화하면 기본적으로는 멀티 스레드를 IO 쓰기(writes), 즉 클라이언트로 데이터를 보내는 데만 사용합니다. 멀티 스레드 IO 읽기(reads)도 활성화하려면 마찬가지로 redis 설정 파일 `redis.conf`를 수정해야 합니다.

```bash
io-threads-do-reads yes
```

하지만 공식 사이트 설명에 따르면 멀티 스레드 읽기를 켜도 큰 향상은 없으므로 일반적으로는 활성화를 권장하지 않습니다.

관련 읽을거리:

- [Redis 6.0 신기능 - 멀티 스레드 연쇄 13문](https://mp.weixin.qq.com/s/FZu3acwK6zrCBZQ_3HoUgw)(중국어 글)
- [Redis 멀티 스레드 네트워크 모델 완전 해부](https://segmentfault.com/a/1190000039223696)(중국어 글) (추천)

### Redis 백그라운드 스레드에 대해 알고 계신가요?

Redis를 흔히 단일 스레드 모델(주요 로직이 단일 스레드로 처리됨)이라고 말하지만, 실제로는 시간이 오래 걸리는 일부 작업을 실행하는 백그라운드 스레드가 몇 개 있습니다.

- `bio_close_file` 백그라운드 스레드로 AOF / RDB 등의 과정에서 생성된 임시 파일 자원을 해제합니다.
- `bio_aof_fsync` 백그라운드 스레드로 `fsync` 함수를 호출해 시스템 커널 버퍼에 있는, 아직 디스크에 동기화되지 않은 데이터를 강제로 디스크(AOF 파일)에 기록합니다.
- `bio_lazy_free` 백그라운드 스레드로 (이미 삭제된) 큰 객체가 차지하던 메모리 공간을 해제합니다.

`bio.h` 파일에 정의되어 있습니다(Redis 6.0 버전, 소스 코드 주소: <https://github.com/redis/redis/blob/6.0/src/bio.h>).

```java
#ifndef __BIO_H
#define __BIO_H

/* Exported API */
void bioInit(void);
void bioCreateBackgroundJob(int type, void *arg1, void *arg2, void *arg3);
unsigned long long bioPendingJobsOfType(int type);
unsigned long long bioWaitStepOfType(int type);
time_t bioOlderJobOfType(int type);
void bioKillThreads(void);

/* Background job opcodes */
#define BIO_CLOSE_FILE    0 /* Deferred close(2) syscall. */
#define BIO_AOF_FSYNC     1 /* Deferred AOF fsync. */
#define BIO_LAZY_FREE     2 /* Deferred objects freeing. */
#define BIO_NUM_OPS       3

#endif
```

Redis 백그라운드 스레드에 대한 자세한 소개는 [Redis 6.0의 백그라운드 스레드에는 무엇이 있나?](https://juejin.cn/post/7102780434739626014)(중국어 글) 글을 참고하세요.

## ⭐️Redis 메모리 관리

### Redis에서 캐시 데이터에 만료 시간을 설정하면 어떤 점이 좋은가요?

일반적으로 캐시 데이터를 저장할 때는 만료 시간을 함께 설정합니다. 왜일까요?

메모리는 한정되어 있고 소중합니다. 캐시 데이터에 만료 시간을 설정하지 않으면 메모리 사용량이 계속 늘어나 결국 OOM 문제가 발생할 수 있습니다. 적절한 만료 시간을 설정하면 Redis가 당장 필요 없는 데이터를 자동으로 삭제하여 새 캐시 데이터를 위한 공간을 확보합니다.

Redis에는 캐시 데이터에 만료 시간을 설정하는 기능이 기본으로 있습니다. 예를 들면 다음과 같습니다.

```bash
127.0.0.1:6379> expire key 60 # 데이터가 60초 후에 만료됩니다
(integer) 1
127.0.0.1:6379> setex key 60 value # 데이터가 60초 후에 만료됩니다 (setex:[set] + [ex]pire)
OK
127.0.0.1:6379> ttl key # 데이터가 만료되기까지 얼마나 남았는지 확인합니다
(integer) 56
```

주의 ⚠️: Redis에서 문자열 타입만 만료 시간을 설정하는 전용 명령 `setex`가 있고, 그 외의 방법은 모두 `expire` 명령으로 만료 시간을 설정해야 합니다. 또한 `persist` 명령으로 키의 만료 시간을 제거할 수 있습니다.

**만료 시간은 메모리 소비를 줄이는 것 외에 또 다른 용도가 있나요?**

비즈니스 시나리오에서 어떤 데이터가 특정 시간 동안에만 존재해야 하는 경우가 많습니다. 예를 들어 SMS 인증번호는 1분 동안만 유효하고, 사용자 로그인 Token은 1일 동안만 유효할 수 있습니다.

기존 데이터베이스로 이를 처리하려면 보통 직접 만료 여부를 판단해야 하는데, 이는 더 번거롭고 성능도 훨씬 떨어집니다.

### Redis는 데이터가 만료되었는지 어떻게 판단하나요?

Redis는 만료 딕셔너리(해시 테이블로 볼 수 있습니다)라는 것을 통해 데이터의 만료 시간을 저장합니다. 만료 딕셔너리의 키는 Redis 데이터베이스의 어떤 key(키)를 가리키고, 만료 딕셔너리의 값은 long long 타입의 정수로서 key가 가리키는 데이터베이스 키의 만료 시간(밀리초 정밀도의 UNIX 타임스탬프)을 저장합니다.

![Redis 만료 딕셔너리](https://oss.javaguide.cn/github/javaguide/database/redis/redis-expired-dictionary.png)

만료 딕셔너리는 redisDb 구조체 안에 저장됩니다.

```c
typedef struct redisDb {
    ...

    dict *dict;     //데이터베이스 키 공간, 데이터베이스의 모든 키-값 쌍을 저장
    dict *expires   // 만료 딕셔너리, 키의 만료 시간을 저장
    ...
} redisDb;
```

key를 조회할 때 Redis는 먼저 그 key가 만료 딕셔너리에 있는지 확인하며(시간 복잡도 O(1)), 없으면 바로 반환하고 있으면 그 key가 만료되었는지 판단합니다. 만료되었다면 key를 바로 삭제하고 null을 반환합니다.

### Redis의 만료 key 삭제 전략을 알고 계신가요?

1분 동안만 살아 있도록 설정한 key 묶음이 있다고 가정하면, 1분 뒤 Redis는 이 key들을 어떻게 삭제할까요?

일반적으로 쓰이는 만료 데이터 삭제 전략은 다음과 같습니다.

1. **지연 삭제(Lazy Deletion)**: key를 꺼내거나 조회할 때만 데이터의 만료 여부를 검사합니다. 이 방식은 CPU에 가장 친화적이지만, 만료된 key가 너무 많이 삭제되지 않고 남을 수 있습니다.
2. **주기적 삭제**: 만료 시간이 설정된 key 중 일부를 주기적으로 무작위로 샘플링해 각 key의 만료 여부를 확인하고, 만료되었으면 key를 삭제합니다. 지연 삭제에 비해 주기적 삭제는 메모리에 더 친화적이고 CPU에는 덜 친화적입니다.
3. **지연 큐**: 만료 시간이 설정된 key를 지연 큐에 넣고, 시간이 되면 key를 삭제합니다. 이 방식은 모든 만료 key가 삭제되도록 보장할 수 있지만 지연 큐를 유지하는 일이 너무 번거롭고 큐 자체도 자원을 차지합니다.
4. **타이머 삭제**: 만료 시간이 설정된 각 key는 설정된 시간이 되는 즉시 삭제됩니다. 이 방법은 메모리에 만료된 키가 없도록 보장할 수 있지만 모든 키마다 타이머를 설정해야 하므로 CPU 부담이 가장 큽니다.

**Redis는 어떤 삭제 전략을 사용하나요?**

Redis는 **주기적 삭제 + 지연(lazy) 삭제**를 결합한 전략을 사용하며, 이는 대부분의 캐시 프레임워크가 선택하는 방식이기도 합니다. 주기적 삭제는 메모리에 더 친화적이고 지연 삭제는 CPU에 더 친화적입니다. 둘은 각각 장단점이 있으며 결합해서 사용하면 CPU 친화성과 메모리 친화성을 모두 고려할 수 있습니다.

이제 Redis에서 주기적 삭제가 구체적으로 어떻게 이루어지는지 자세히 살펴보겠습니다.

Redis의 주기적 삭제 과정은 무작위입니다(만료 시간이 설정된 key 중 일부를 주기적으로 무작위 샘플링합니다). 따라서 모든 만료 키가 즉시 삭제된다고 보장하지 않습니다. 이것이 어떤 key는 만료되었는데도 삭제되지 않는 이유를 설명해 줍니다. 또한 Redis 내부에서는 삭제 작업의 실행 시간과 빈도를 제한하여 삭제 작업이 CPU 시간에 미치는 영향을 줄입니다.

이 밖에 주기적 삭제는 실행 시간과 만료 key 비율의 영향도 받습니다.

- 실행 시간이 임계값을 넘으면 CPU 시간을 과도하게 쓰지 않도록 이번 주기적 삭제 루프를 중단합니다.
- 이번 샘플에서 만료된 key의 비율이 일정 비율을 넘으면 이 삭제 과정을 반복 실행해 만료 key를 더 적극적으로 정리합니다. 반대로 만료된 key의 비율이 이 비율보다 낮으면 이번 주기적 삭제 루프를 중단해, 적은 메모리를 회수하기 위해 너무 많은 일을 하지 않도록 합니다.

Redis 7.2 버전의 실행 시간 임계값은 **25ms**이고, 만료 key 비율 설정값은 **10%**입니다.

```c
#define ACTIVE_EXPIRE_CYCLE_FAST_DURATION 1000 /* Microseconds. */
#define ACTIVE_EXPIRE_CYCLE_SLOW_TIME_PERC 25 /* Max % of CPU to use. */
#define ACTIVE_EXPIRE_CYCLE_ACCEPTABLE_STALE 10 /* % of stale keys after which
                                                   we do extra efforts. */
```

**매번 무작위로 샘플링하는 개수는 얼마인가요?**

`expire.c`에 매번 무작위로 샘플링하는 개수가 정의되어 있으며 Redis 7.2 버전에서는 20입니다. 즉 매번 만료 시간이 설정된 key 20개를 무작위로 골라 만료 여부를 판단합니다.

```c
#define ACTIVE_EXPIRE_CYCLE_KEYS_PER_LOOP 20 /* Keys for each DB loop. */
```

**주기적 삭제의 실행 빈도는 어떻게 제어하나요?**

Redis에서 주기적 삭제의 빈도는 **hz** 파라미터로 제어합니다. hz의 기본값은 10이며 초당 10번 실행한다는 뜻입니다. 즉 1초에 10번 만료된 key를 찾아 삭제하려고 시도합니다.

hz의 값 범위는 1~500입니다. hz 값을 키우면 주기적 삭제의 빈도가 높아집니다. 주기적 삭제 작업을 더 자주 실행하고 싶다면 hz 값을 적절히 늘릴 수 있지만 CPU 사용률이 올라갑니다. Redis 공식 권장에 따르면 hz 값은 100을 넘기지 않는 것이 좋고, 대부분의 사용자에게는 기본값 10으로 충분합니다.

아래는 hz 파라미터의 공식 주석이며, 그중 중요한 정보를 번역했습니다(Redis 7.2 버전).

![redis.conf의 hz 주석](https://oss.javaguide.cn/github/javaguide/database/redis/redis.conf-hz.png)

비슷한 파라미터로 **dynamic-hz**도 있는데, 이 파라미터를 활성화하면 Redis가 hz를 기반으로 값을 동적으로 계산합니다. Redis는 적응형 hz 값을 사용하는 기능을 제공하며 기본적으로 활성화되어 있습니다.

이 두 파라미터는 모두 Redis 설정 파일 `redis.conf`에 있습니다.

```properties
# 기본값은 10
hz 10
# 기본적으로 활성화
dynamic-hz yes
```

한 가지 덧붙이면, 만료 key를 주기적으로 삭제하는 작업 외에도 타임아웃된 클라이언트 연결 닫기, 통계 정보 갱신 같은 다른 주기적 작업이 있으며, 이러한 주기적 작업의 실행 빈도도 hz 파라미터로 결정됩니다.

**주기적 삭제는 왜 모든 만료 key를 삭제하지 않나요?**

그렇게 하면 성능에 너무 큰 영향을 주기 때문입니다. key 수가 매우 많다면 하나씩 순회하며 검사하는 데 시간이 매우 많이 걸려 성능에 심각한 영향을 줍니다. Redis가 이런 전략을 설계한 목적은 메모리와 성능의 균형을 맞추기 위해서입니다.

**key가 만료되면 왜 바로 삭제하지 않나요? 그러면 메모리 공간을 많이 낭비하지 않나요?**

그렇게 하기가 쉽지 않기 때문입니다. 달리 말하면 이런 삭제 방식은 비용이 너무 높습니다. 예를 들어 지연 큐를 삭제 전략으로 사용한다면 다음과 같은 문제가 있습니다.

1. 큐 자체의 오버헤드가 클 수 있습니다. key가 많으면 지연 큐 하나로 감당하지 못할 수 있습니다.
2. 지연 큐를 유지하기가 너무 번거롭습니다. key의 만료 시간을 수정하면 지연 큐에서의 위치를 조정해야 하고, 동시성 제어도 도입해야 합니다.

### 대량의 key가 한꺼번에 만료되면 어떻게 하나요?

Redis에서 대량의 key가 같은 시점에 한꺼번에 만료되면 다음과 같은 문제가 생길 수 있습니다.

- **요청 지연 증가**: Redis가 만료 key를 처리하려면 CPU 자원을 소모하므로, 만료 key 수가 매우 많으면 Redis 인스턴스의 CPU 사용률이 올라가 다른 요청의 처리 속도에 영향을 주고 지연이 늘어납니다.
- **메모리 사용량 과다**: 만료된 key는 이미 무효이지만 Redis가 실제로 삭제하기 전까지는 여전히 메모리 공간을 차지합니다. 만료 key를 제때 정리하지 않으면 메모리 사용량이 너무 높아지고 심지어 메모리 부족이 발생할 수 있습니다.

이러한 문제를 피하기 위해 다음 방안을 사용할 수 있습니다.

1. **key가 한꺼번에 만료되지 않도록 최대한 피합니다**: 키의 만료 시간을 설정할 때 가능한 한 무작위성을 주세요.
2. **lazy free 메커니즘 활성화**: `redis.conf` 설정 파일을 수정해 `lazyfree-lazy-expire` 파라미터를 `yes`로 설정하면 lazy free 메커니즘이 활성화됩니다. lazy free를 활성화하면 Redis가 백그라운드에서 만료 key를 비동기로 삭제하므로 메인 스레드의 실행을 막지 않아 Redis 성능에 미치는 영향이 줄어듭니다.

### Redis의 메모리 축출 정책을 알고 계신가요?

> 관련 질문: MySQL에 2000만 건의 데이터가 있고 Redis에는 20만 건의 데이터만 저장한다면, Redis의 데이터가 모두 핫 데이터임을 어떻게 보장하나요?

Redis의 메모리 축출 정책은 실행 중인 메모리가 설정된 최대 메모리 임계값에 도달했을 때만 발동하며, 이 임계값은 `redis.conf`의 `maxmemory` 파라미터로 정의합니다. 64비트 운영체제에서 `maxmemory`의 기본값은 0이며 메모리 크기를 제한하지 않는다는 뜻입니다. 32비트 운영체제에서 기본 최대 메모리 값은 3GB입니다.

`config get maxmemory` 명령으로 `maxmemory` 값을 확인할 수 있습니다.

```bash
> config get maxmemory
maxmemory
0
```

Redis는 6가지 메모리 축출 정책을 제공합니다.

1. **volatile-lru (least recently used)**: 만료 시간이 설정된 데이터 집합(`server.db[i].expires`)에서 가장 최근에 가장 적게 사용된 데이터를 골라 축출합니다.
2. **volatile-ttl**: 만료 시간이 설정된 데이터 집합(`server.db[i].expires`)에서 곧 만료될 데이터를 골라 축출합니다.
3. **volatile-random**: 만료 시간이 설정된 데이터 집합(`server.db[i].expires`)에서 임의의 데이터를 골라 축출합니다.
4. **allkeys-lru (least recently used)**: 데이터 집합(`server.db[i].dict`)에서 가장 최근에 가장 적게 사용된 데이터를 제거하여 축출합니다.
5. **allkeys-random**: 데이터 집합(`server.db[i].dict`)에서 임의의 데이터를 골라 축출합니다.
6. **no-eviction** (기본 메모리 축출 정책): 데이터 축출을 금지하며, 메모리가 새로 쓰는 데이터를 담기에 부족하면 새 쓰기 작업이 오류를 반환합니다.

4.0 버전 이후 다음 두 가지가 추가되었습니다.

7. **volatile-lfu (least frequently used)**: 만료 시간이 설정된 데이터 집합(`server.db[i].expires`)에서 가장 덜 자주 사용된 데이터를 골라 축출합니다.
8. **allkeys-lfu (least frequently used)**: 데이터 집합(`server.db[i].dict`)에서 가장 덜 자주 사용된 데이터를 제거하여 축출합니다.

`allkeys-xxx`는 모든 키-값에서 데이터를 축출한다는 뜻이고, `volatile-xxx`는 만료 시간이 설정된 키-값에서 데이터를 축출한다는 뜻입니다.

`config.c`에 메모리 축출 정책의 열거형 배열이 정의되어 있습니다.

```c
configEnum maxmemory_policy_enum[] = {
    {"volatile-lru", MAXMEMORY_VOLATILE_LRU},
    {"volatile-lfu", MAXMEMORY_VOLATILE_LFU},
    {"volatile-random",MAXMEMORY_VOLATILE_RANDOM},
    {"volatile-ttl",MAXMEMORY_VOLATILE_TTL},
    {"allkeys-lru",MAXMEMORY_ALLKEYS_LRU},
    {"allkeys-lfu",MAXMEMORY_ALLKEYS_LFU},
    {"allkeys-random",MAXMEMORY_ALLKEYS_RANDOM},
    {"noeviction",MAXMEMORY_NO_EVICTION},
    {NULL, 0}
};
```

`config get maxmemory-policy` 명령으로 현재 Redis의 메모리 축출 정책을 확인할 수 있습니다.

```bash
> config get maxmemory-policy
maxmemory-policy
noeviction
```

`config set maxmemory-policy 메모리_축출_정책` 명령으로 메모리 축출 정책을 수정할 수 있으며 즉시 적용되지만, 이 방식은 Redis를 재시작하면 사라집니다. `redis.conf`의 `maxmemory-policy` 파라미터를 수정하면 재시작해도 사라지지 않습니다. 다만 재시작한 뒤에야 수정 내용이 적용됩니다.

```properties
maxmemory-policy noeviction
```

축출 정책에 대한 자세한 설명은 Redis 공식 문서 <https://redis.io/docs/reference/eviction/>를 참고하세요.

## 참고

- 《Redis 개발과 운영》(중국어 도서)
- 《Redis 설계와 구현》(중국어 도서)
- 《Redis 핵심 원리와 실전》(중국어 도서)
- Redis 명령어 매뉴얼(중국어 글): <https://www.redis.com.cn/commands.html>
- RedisSearch 궁극의 사용 가이드, 꼭 알아 두세요!(중국어 글): <https://mp.weixin.qq.com/s/FA4XVAXJksTOHUXMsayy2g>
- WHY Redis choose single thread (vs multi threads): [https://medium.com/@jychen7/sharing-redis-single-thread-vs-multi-threads-5870bd44d153](https://medium.com/@jychen7/sharing-redis-single-thread-vs-multi-threads-5870bd44d153)
