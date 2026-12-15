---
title: Redis 메모리 단편화 상세 설명
description: Redis 메모리 단편화가 발생하는 원인, 판단 방법, 최적화 방안을 깊이 있게 분석하며, 메모리 단편화율 계산, jemalloc 할당자 원리, 자동 메모리 단편화 정리 설정 등을 다룹니다.
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis 메모리 단편화,메모리 단편화율,jemalloc,메모리 할당,activedefrag,메모리 최적화,Redis 메모리 관리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-memory-fragmentation.md

## 메모리 단편화란?

메모리 단편화는 사용할 수 없는 빈 메모리라고 간단히 이해하면 됩니다.

예를 들어 운영체제가 연속된 32바이트의 메모리 공간을 할당해 주었는데, 데이터를 저장하는 데 실제로는 24바이트만 필요하다고 합시다. 이때 남는 8바이트의 메모리 공간을 이후에 다른 데이터를 저장하는 데 다시 할당할 수 없다면, 이를 메모리 단편화라고 부를 수 있습니다.

![메모리 단편화](https://oss.javaguide.cn/github/javaguide/memory-fragmentation.png)

Redis 메모리 단편화는 Redis 성능에는 영향을 주지 않지만, 메모리 소비를 늘립니다.

## Redis 메모리 단편화는 왜 생기나요?

Redis 메모리 단편화가 생기는 비교적 흔한 원인은 2가지입니다.

**1. Redis가 데이터를 저장할 때 운영체제에 요청하는 메모리 공간이 데이터가 실제로 필요로 하는 저장 공간보다 클 수 있습니다.**

다음은 Redis 공식 문서의 원문입니다.

> To store user keys, Redis allocates at most as much memory as the `maxmemory` setting enables (however there are small extra allocations possible).

Redis는 `zmalloc` 메서드(Redis가 직접 구현한 메모리 할당 메서드)로 메모리를 할당할 때, `size` 크기의 메모리를 할당하는 것 외에 `PREFIX_SIZE` 크기의 메모리를 추가로 할당합니다.

`zmalloc` 메서드의 소스 코드는 다음과 같습니다(소스 코드 주소: <https://github.com/antirez/redis-tools/blob/master/zmalloc.c）：>

```java
void *zmalloc(size_t size) {
   // 지정한 크기의 메모리를 할당
   void *ptr = malloc(size+PREFIX_SIZE);
   if (!ptr) zmalloc_oom_handler(size);
#ifdef HAVE_MALLOC_SIZE
   update_zmalloc_stat_alloc(zmalloc_size(ptr));
   return ptr;
#else
   *((size_t*)ptr) = size;
   update_zmalloc_stat_alloc(size+PREFIX_SIZE);
   return (char*)ptr+PREFIX_SIZE;
#endif
}
```

또한 Redis는 여러 메모리 할당자(libc, jemalloc, tcmalloc)를 사용해 메모리를 할당할 수 있으며, 기본값은 [jemalloc](https://github.com/jemalloc/jemalloc)입니다. jemalloc은 일련의 고정된 크기(8바이트, 16바이트, 32바이트 ......)에 맞춰 메모리를 할당합니다. jemalloc이 나누는 메모리 단위는 아래 그림과 같습니다.

![jemalloc 메모리 단위 도식](https://oss.javaguide.cn/github/javaguide/database/redis/6803d3929e3e46c1b1c9d0bb9ee8e717.png)

프로그램이 요청한 메모리가 어떤 고정 크기에 가장 가까우면 jemalloc은 그에 해당하는 크기의 공간을 할당해 줍니다. 예를 들어 프로그램이 17바이트의 메모리를 요청하면 jemalloc은 곧바로 32바이트의 메모리를 할당하므로 15바이트의 메모리가 낭비됩니다. 다만 jemalloc은 메모리 단편화 문제를 위해 별도로 최적화되어 있어서 보통은 과도한 단편화가 발생하지 않습니다.

**2. Redis의 데이터를 자주 수정해도 메모리 단편화가 생깁니다.**

Redis에서 어떤 데이터를 삭제할 때, Redis는 보통 메모리를 운영체제에 쉽게 반환하지 않습니다.

이 내용 역시 Redis 공식 문서에 원문이 있습니다.

![](https://oss.javaguide.cn/github/javaguide/redis-docs-memory-optimization.png)

문서 주소: <https://redis.io/topics/memory-optimization> .

## Redis 메모리 단편화 정보는 어떻게 확인하나요?

`info memory` 명령어로 Redis 메모리 관련 정보를 볼 수 있습니다. 아래 그림의 각 매개변수가 의미하는 바는 Redis 공식 문서에 자세히 소개되어 있습니다: <https://redis.io/commands/INFO> .

![](https://oss.javaguide.cn/github/javaguide/redis-info-memory.png)

Redis 메모리 단편화율의 계산 공식은 다음과 같습니다. `mem_fragmentation_ratio`(메모리 단편화율) = `used_memory_rss`(운영체제가 Redis에 실제로 할당한 물리 메모리 공간의 크기) / `used_memory`(Redis 메모리 할당자가 데이터를 저장하기 위해 실제로 요청해서 사용 중인 메모리 공간의 크기)

즉, `mem_fragmentation_ratio`(메모리 단편화율)의 값이 클수록 메모리 단편화가 심하다는 뜻입니다.

`used_memory_rss`에서 `used_memory`를 뺀 값이 곧 메모리 단편화의 크기라고 오해해서는 절대 안 됩니다!!! 이 값에는 메모리 단편화뿐 아니라 다른 프로세스의 오버헤드, 그리고 공유 라이브러리, 스택 등의 오버헤드도 포함됩니다.

많은 분들이 "단편화율이 어느 정도여야 정리가 필요한가요?"라고 물을 수 있습니다.

일반적으로는 `mem_fragmentation_ratio > 1.5`일 때 메모리 단편화를 정리해야 한다고 봅니다. `mem_fragmentation_ratio > 1.5`는 Redis로 실제 크기 2G의 데이터를 저장하는 데 3G보다 많은 메모리를 사용한다는 뜻입니다.

메모리 단편화율을 빠르게 확인하고 싶다면 다음 명령어를 사용할 수도 있습니다.

```bash
> redis-cli -p 6379 info | grep mem_fragmentation_ratio
```

또한 메모리 단편화율이 1보다 작은 경우도 있을 수 있습니다. 이런 경우는 제가 일상적으로 사용하면서 만난 적이 없는데, 관심 있는 분은 이 글 [장애 분석 | Redis 메모리 단편화율이 너무 낮으면 어떻게 해야 할까? - 아이커성 오픈소스 커뮤니티](https://mp.weixin.qq.com/s/drlDvp7bfq5jt2M5pTqJCw) (중국어 글)를 참고하세요.

## Redis 메모리 단편화는 어떻게 정리하나요?

Redis 4.0-RC3 버전 이후에는 메모리 정리(defrag) 기능이 내장되어 있어서 메모리 단편화율이 지나치게 커지는 문제를 피할 수 있습니다.

`config set` 명령어로 `activedefrag` 설정 항목을 `yes`로 설정하기만 하면 됩니다.

```bash
config set activedefrag yes
```

구체적으로 언제 정리할지는 다음 두 매개변수로 제어합니다.

```bash
# 메모리 단편화가 차지하는 공간이 500mb에 도달하면 정리를 시작
config set active-defrag-ignore-bytes 500mb
# 메모리 단편화율이 1.5보다 크면 정리를 시작
config set active-defrag-threshold-lower 50
```

Redis의 자동 메모리 단편화 정리 메커니즘은 Redis 성능에 영향을 줄 수 있는데, 다음 두 매개변수로 Redis 성능에 미치는 영향을 줄일 수 있습니다.

```bash
# 메모리 단편화 정리가 차지하는 CPU 시간의 비율이 20% 이상이 되도록 설정
config set active-defrag-cycle-min 20
# 메모리 단편화 정리가 차지하는 CPU 시간의 비율이 50%를 넘지 않도록 설정
config set active-defrag-cycle-max 50
```

또한 노드를 재시작하면 메모리 단편화를 다시 정리할 수 있습니다. 고가용성 아키텍처의 Redis 클러스터를 사용 중이라면, 단편화율이 지나치게 높은 마스터 노드를 슬레이브 노드로 전환해서 안전하게 재시작할 수 있습니다.

## 참고

- Redis 공식 문서: <https://redis.io/topics/memory-optimization>
- Redis 핵심 기술과 실전 - Geek Time - 데이터를 삭제했는데 왜 메모리 사용률이 여전히 높을까? (중국어 글): <https://time.geekbang.org/column/article/289140>
- Redis 소스 코드 분석: 메모리 할당 (중국어 글): <https://shinerio.cc/2020/05/17/redis/Redis%20源码解析——内存管理>
