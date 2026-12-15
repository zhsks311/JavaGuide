---
title: Redis 영속화 메커니즘 상세 설명
description: Redis의 세 가지 영속화 메커니즘인 RDB 스냅샷, AOF 로그, 하이브리드 영속화의 동작 원리, 설정 방법, 장단점 비교를 깊이 있게 분석하여 업무 시나리오에 맞는 영속화 전략을 선택하도록 돕습니다.
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis 영속화,RDB,AOF,하이브리드 영속화,bgsave,데이터 복구,Redis 백업,fork 자식 프로세스
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-persistence.md

캐시를 사용할 때는 메모리의 데이터를 영속화, 즉 메모리의 데이터를 디스크에 기록해야 하는 경우가 많습니다. 대부분은 나중에 데이터를 재사용하기 위해서(예: 서버 재시작이나 장애 이후 데이터 복구), 또는 데이터 동기화를 위해서(예: Redis 클러스터의 마스터/슬레이브 노드가 RDB 파일로 데이터를 동기화)입니다.

Redis가 Memcached와 다른 매우 중요한 점은 Redis가 영속화를 지원하며, 3가지 영속화 방식을 지원한다는 것입니다.

- 스냅샷(snapshotting, RDB)
- 추가 전용 파일(append-only file, AOF)
- RDB와 AOF의 하이브리드 영속화(Redis 4.0에서 추가)

공식 문서 주소: <https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/> .

![](https://oss.javaguide.cn/github/javaguide/database/redis/redis4.0-persitence.png)

**이 글은 Redis 7.0+ 버전을 기준으로 합니다**. 버전마다 영속화 메커니즘에 중요한 차이가 있으니, 사용하기 전에 Redis 버전을 확인하세요.

| 버전           | 기본 영속화 방식 | 주요 특징                     |
| -------------- | -------------- | ----------------------------- |
| **Redis 4.0**  | RDB            | RDB+AOF 하이브리드 영속화 도입 |
| **Redis 6.0**  | RDB            | AOF는 여전히 수동으로 켜야 함  |
| **Redis 7.0**  | RDB            | Multi-Part AOF 도입           |
| **Redis 7.2+** | RDB            | 영속화 성능을 추가로 최적화    |

**주요 동작 차이**:

- **AOF rewrite 메모리 사용량**: Redis 7.0 이전에는 rewrite 중의 증분 데이터를 메모리에 유지해야 했지만, 7.0+에서는 Multi-Part AOF로 이를 해결했습니다
- **하이브리드 영속화**: Redis 4.0에서는 기본적으로 꺼져 있어 수동으로 켜야 했고, Redis 5.0부터 기본적으로 활성화됩니다.

Redis 버전 확인:

```bash
redis-cli INFO server | grep redis_version
# 출력 예시: redis_version:7.0.12
```

다음 그림은 Redis 영속화 메커니즘의 전체 흐름을 보여 주며, 이 글의 핵심 내용을 담고 있습니다.

![Redis 영속화 메커니즘 전체 흐름](https://oss.javaguide.cn/github/javaguide/database/redis/redis-persistence-flow.png)

## RDB 영속화

### RDB 영속화란?

Redis는 스냅샷을 생성해서 메모리에 저장된 데이터의 **특정 시점** 복사본을 얻을 수 있습니다. Redis가 스냅샷을 생성한 뒤에는 스냅샷을 백업할 수 있고, 스냅샷을 다른 서버로 복사해서 같은 데이터를 가진 서버 복제본을 만들 수도 있으며(Redis 마스터/슬레이브 구조, 주로 Redis 성능을 높이는 용도), 서버를 재시작할 때 쓰도록 스냅샷을 그대로 남겨 둘 수도 있습니다.

스냅샷 영속화는 Redis가 기본으로 사용하는 영속화 방식이며, `redis.conf` 설정 파일에 기본적으로 다음과 같은 설정이 있습니다.

```clojure
# Redis 7.0 기본 설정 (한 줄 형식)
save 3600 1 300 100 60 10000

# 각 조건의 의미:
# - 3600초(1시간) 안에 key가 최소 1개 변경됨
# - 300초(5분) 안에 key가 최소 100개 변경됨
# - 60초(1분) 안에 key가 최소 10000개 변경됨

# 이전 버전의 여러 줄 형식과 동일:
# save 3600 1
# save 300 100
# save 60 10000
```

### RDB 스냅샷을 생성할 때 메인 스레드가 블로킹되나요?

Redis는 RDB 스냅샷 파일을 생성하는 두 가지 명령어를 제공합니다.

- `save`: 동기 저장 작업으로, Redis 메인 스레드를 블로킹합니다.
- `bgsave`: 자식 프로세스를 fork하고, 자식 프로세스가 실행합니다.

> 여기서 메인 프로세스가 아니라 Redis 메인 스레드라고 하는 이유는, Redis가 시작된 후 주요 작업을 주로 싱글 스레드 방식으로 처리하기 때문입니다. Redis 메인 프로세스라고 표현해도 틀린 것은 아닙니다.

#### fork 성능 오버헤드 분석

`bgsave`는 자식 프로세스에서 실행되므로 메인 스레드의 명령어 요청 처리를 블로킹하지 않지만, **fork 작업 자체는 블로킹**이며 추가 메모리 오버헤드도 발생합니다(아래 표의 수치는 참고값이며, 실제 수치는 CPU 성능, 메모리 단편화율, 시스템 부하 등의 요인에 영향을 받습니다).

| 데이터셋 크기 | fork 지연 | 추가 메모리 사용량 | 위험 등급 |
| ---------- | --------- | ---------------- | -------- |
| < 1GB      | < 10ms    | ~10MB (페이지 테이블 복사) | 낮음     |
| 1-10GB     | 10-100ms  | 10-100MB         | 중간     |
| 10-50GB    | 100ms-1s  | 100-500MB        | 높음     |
| > 50GB     | > 1s      | > 500MB          | 매우 높음 |

> 이 글은 RDB의 `bgsave`를 예로 fork 성능 영향을 설명하지만, **같은 메커니즘이 AOF 재작성(`BGREWRITEAOF` 명령어)에도 적용됩니다**. AOF 재작성도 자식 프로세스를 fork해야 하므로 fork 지연, COW 메모리 오버헤드, THP 위험을 똑같이 겪습니다. 운영 환경에서는 RDB든 AOF 재작성이든 fork 관련 성능 지표를 주시해야 합니다.

#### Copy-on-Write (COW) 메커니즘

- fork 후 자식 프로세스는 부모 프로세스의 메모리 페이지(표준 페이지 4KB)를 공유합니다
- 부모 프로세스나 자식 프로세스가 메모리 페이지를 수정하면 커널이 해당 페이지를 복사합니다(Copy-on-Write)
- 큰 데이터셋 + 높은 쓰기 부하에서는 페이지 복사가 대량으로 발생해 성능에 영향을 줍니다

#### THP(Transparent Huge Pages)로 인한 메모리 눈사태 문제

Linux 배포판은 기본적으로 **THP(Transparent Huge Pages)** 를 켜 두며, 크기는 2MB입니다. THP는 큰 페이지가 COW될 확률을 높이며, **최악의 경우** 메모리가 2MB 큰 페이지로 병합되어 있으면 클라이언트가 10바이트의 데이터만 수정해도 커널이 2MB 메모리 페이지 전체를 복사하게 되어 COW의 메모리 오버헤드가 **512배로 증폭**됩니다(2MB / 4KB = 512).

**실제 동작**: 커널은 모든 메모리에 2MB 큰 페이지를 강제로 사용하지 않고, 상황에 따라 병합 여부를 동적으로 결정합니다. THP가 큰 페이지로 병합에 성공한 뒤에 수정이 일어나야 2MB COW가 발생합니다. 그래도 고동시성 쓰기 시나리오에서는 메모리 소비가 눈에 띄게 늘어나, 순식간에 호스트 메모리를 고갈시키고 **OOM Killer가 Redis 프로세스를 강제 종료**하게 만들 수 있습니다.

**확인 방법**:

```bash
cat /sys/kernel/mm/transparent_hugepage/enabled
# 출력이 [always] madvise never 이면 켜져 있는 것입니다 (위험!)
# always madvise [never] 가 출력되어야 합니다
```

**해결 방법**: Redis 시작 스크립트에 `echo never > /sys/kernel/mm/transparent_hugepage/enabled`를 추가하거나, `redis-server --disable-thp yes`를 사용합니다(Redis 6.0+ 지원).

**시작 경고**: Redis는 THP가 켜져 있음을 감지하면 시작 로그에 `WARNING you have Transparent Huge Pages (THP) support enabled in your kernel`을 출력하며, 즉시 처리해야 합니다.

#### 운영 환경 권장 사항

```bash
# 1. fork 위험 지표 모니터링
redis-cli INFO memory | grep -E "(used_memory|used_memory_rss)"

# 출력 예시:
# used_memory:1073741824
# used_memory_rss:1226833920
# used_memory_rss_human:1.14G

# RSS/USED 비율을 계산하며, fork 시에는 < 2 여야 합니다
# 2에 가깝거나 넘으면 fork 위험이 높다는 뜻입니다

# 2. maxmemory로 Redis 메모리 사용량을 제한하고, fork를 위한 여유 공간을 남겨 둡니다
# redis.conf에 설정:
# maxmemory 8gb
# maxmemory-policy allkeys-lru

# 3. 피크 시간대에 BGSAVE를 수동으로 실행하지 않습니다
# Redis가 설정 규칙에 따라 자동으로 실행하도록 둡니다

# 4. 마스터/슬레이브 복제 + 슬레이브 노드 영속화 아키텍처를 고려합니다
# 영속화 작업을 슬레이브 노드로 옮겨 마스터 노드의 fork 오버헤드를 피합니다
```

**모니터링 알림**:

- `rdb_last_bgsave_time_sec`: 마지막 bgsave 소요 시간으로, < 5s 여야 합니다
- `rdb_last_cow_size`: 마지막 fork의 COW 메모리 크기로, `used_memory`의 < 10% 여야 합니다

## AOF 영속화

### AOF 영속화란?

스냅샷 영속화와 비교하면 AOF 영속화는 실시간성이 더 좋습니다. 기본적으로 Redis는 AOF(append only file) 방식의 영속화를 켜지 않으며, `appendonly` 매개변수로 켤 수 있습니다.

> **버전 안내**: Redis는 기본적으로 RDB 영속화 방식을 사용합니다. AOF를 사용하려면 `appendonly yes`를 수동으로 설정해야 합니다. Redis 7.0에서는 AOF 성능을 최적화하는 Multi-Part AOF 메커니즘이 도입되었지만 기본 영속화 방식이 바뀐 것은 아닙니다.

```bash
appendonly yes
```

AOF 영속화를 켜면 Redis의 데이터를 변경하는 명령어를 실행할 때마다 Redis는 해당 명령어를 AOF 버퍼 `server.aof_buf`에 기록하고, 이어서 AOF 파일에 기록합니다(이때는 아직 시스템 커널 캐시 영역에 있고 디스크에 동기화되지 않은 상태입니다). 마지막으로 영속화 방식(`fsync` 정책) 설정에 따라 시스템 커널 캐시 영역의 데이터를 언제 디스크에 동기화할지 결정합니다.

디스크에 동기화되어야 영속화되어 저장된 것으로 볼 수 있으며, 그렇지 않으면 데이터 유실 위험이 여전히 존재합니다. 예를 들어 시스템 커널 캐시 영역의 데이터가 아직 동기화되지 않았는데 서버가 다운되면 그 데이터는 유실됩니다.

AOF 파일의 저장 위치는 RDB 파일의 위치와 같으며, 둘 다 `dir` 매개변수로 설정합니다. 기본 파일 이름은 `appendonly.aof`입니다.

### AOF의 기본 동작 흐름은 어떻게 되나요?

AOF 영속화 기능의 구현은 간단히 5단계로 나눌 수 있습니다.

1. **명령어 추가(append)**: 모든 쓰기 명령어가 AOF 버퍼에 추가됩니다.
2. **파일 쓰기(write)**: AOF 버퍼의 데이터를 AOF 파일에 기록합니다. 이 단계에서는 `write` 함수(시스템 콜)를 호출하며, `write`는 데이터를 시스템 커널 버퍼에 기록한 뒤 바로 반환합니다(지연 쓰기). 주의하세요!!! 이때는 아직 디스크에 동기화되지 않았습니다.
3. **파일 동기화(fsync)**: 이 단계가 영속화의 핵심입니다! `redis.conf` 파일의 `appendfsync`에 설정한 정책에 따라 Redis가 서로 다른 시점에 `fsync` 함수(시스템 콜)를 호출합니다. `fsync`는 단일 파일을 대상으로 동작하며 강제로 디스크 동기화를 수행하고(파일의 커널 버퍼 데이터를 디스크에 기록), 디스크 기록이 끝날 때까지 블로킹되었다가 반환되어 데이터 영속화를 보장합니다.
4. **파일 재작성(rewrite)**: AOF 파일이 점점 커지므로 주기적으로 AOF 파일을 재작성해서 압축해야 합니다.
5. **재시작 로드(load)**: Redis가 재시작될 때 AOF 파일을 로드해서 데이터를 복구할 수 있습니다.

> Linux 시스템은 파일과 장치에 접근하고 제어하기 위한 함수를 직접 제공하는데, 이런 함수를 **시스템 콜(syscall)** 이라고 합니다.

위에서 언급한 Linux 시스템 콜을 다시 한번 설명하겠습니다.

- `write`: 시스템 커널 버퍼에 기록한 뒤 바로 반환하며(버퍼에 쓰기만 함), 즉시 디스크에 동기화되지는 않습니다. 효율은 높아지지만 데이터 유실 위험도 생깁니다. **디스크 동기화는 Linux 커널의 더티 페이지 쓰기 되돌림 정책(Dirty Page Writeback)에 달려 있으며**, 주로 다음 매개변수의 영향을 받습니다.
  - `/proc/sys/vm/dirty_expire_centisecs`: 더티 페이지 만료 시간(기본 30초)
  - `/proc/sys/vm/dirty_writeback_centisecs`: 커널 쓰기 되돌림 스레드의 깨우기 간격(기본 5초)
  - 시스템 메모리 압박: 메모리가 부족하면 동기화를 더 적극적으로 트리거합니다
- **즉 `appendfsync no` 모드에서 서버가 다운되면 유실될 수 있는 데이터 양을 통제하거나 예측할 수 없으며**, 마지막 커널 동기화 시점에 달려 있습니다.
- `fsync`: `fsync`는 시스템 커널 버퍼를 강제로 플러시(디스크에 동기화)하며, 디스크 쓰기 작업이 끝나야 반환됩니다.

AOF 동작 흐름도는 다음과 같습니다.

![AOF 기본 동작 흐름](https://oss.javaguide.cn/github/javaguide/database/redis/aof-work-process.png)

### AOF 영속화 방식에는 어떤 것이 있나요?

Redis 설정 파일에는 세 가지 서로 다른 AOF 영속화 방식(`fsync` 정책)이 있으며, 각각 다음과 같습니다.

1. `appendfsync always`: 메인 스레드가 `write`로 쓰기 작업을 수행한 직후 `fsync` 함수를 호출해 AOF 파일을 동기화(디스크 플러시)합니다. 이 동안 메인 스레드는 블로킹되며, `fsync`가 데이터를 디스크에 완전히 플러시한 뒤에야 반환됩니다. `always` 정책은 백그라운드 스레드가 아니라 **메인 스레드가 직접 fsync를 실행**합니다. 이 방식은 데이터가 가장 안전하고 이론상 데이터 유실이 전혀 없습니다. 하지만 모든 쓰기 작업이 메인 스레드를 동기적으로 블로킹하므로 성능이 매우 나쁩니다.
2. `appendfsync everysec`: 메인 스레드가 `write`로 쓰기 작업을 수행한 뒤 즉시 반환하고, 백그라운드 스레드(`aof_fsync` 스레드)가 1초마다 `fsync` 함수(시스템 콜)를 호출해 AOF 파일을 한 번 동기화합니다(`write`+`fsync`, `fsync` 간격은 1초). 이 방식은 메인 스레드의 성능이 거의 영향을 받지 않으며, 성능과 데이터 안전성 사이에서 훌륭한 균형을 이룹니다. 다만 Redis가 비정상적으로 다운되면 보통 최근 1초 이내의 데이터가 유실될 수 있습니다.

> **운영 환경의 진실(2초 유실과 블로킹 위험)**:
>
> "최대 1초 유실"은 이상적인 경우입니다. 디스크 I/O가 바쁠 때는 백그라운드 fsync의 실행 시간이 길어지고, 메인 스레드는 쓰기 명령어를 실행할 때 이전 fsync의 완료 시간을 확인합니다. 마지막으로 성공한 fsync로부터 2초가 넘었다면 메모리가 폭증하지 않도록 보호하기 위해 메인 스레드가 **강제로 블로킹**됩니다(Redis 소스 코드 `aof.c`의 `aof_background_fsync` 블로킹 판단 로직).
>
> 따라서 **극단적인 다운 상황에서는 최대 2초의 데이터가 유실될 수 있고**, 디스크 지터는 곧바로 Redis P99 지연 급등으로 이어집니다.
>
> **반드시 모니터링할 지표**: `redis-cli INFO persistence | grep aof_delayed_fsync` (메인 스레드가 fsync에 블로킹된 누적 횟수를 기록하며, AOF를 켠 경우에만 이 필드가 있습니다).

3. `appendfsync no`: 메인 스레드가 `write`로 쓰기 작업을 수행한 뒤 즉시 반환하고, 동기화 시점은 운영체제가 결정하도록 맡깁니다. Linux에서는 보통 30초에 한 번입니다(`write`만 하고 `fsync`는 하지 않으며, `fsync`의 시점은 운영체제가 결정). 이 방식은 `fsync`의 블로킹을 피하므로 성능이 가장 좋습니다. 하지만 데이터 안전성이 가장 나쁘고, 다운 시 유실되는 데이터 양을 통제할 수 없으며 운영체제의 마지막 동기화 시점에 달려 있습니다.

**이 3가지 영속화 방식의 주된 차이는 `fsync`로 AOF 파일을 동기화하는(디스크에 플러시하는) 시점**이라는 것을 알 수 있습니다.

데이터와 쓰기 성능을 모두 고려하려면 `appendfsync everysec` 옵션을 고려해 볼 수 있습니다. Redis가 1초마다 AOF 파일을 동기화하므로 Redis 성능이 받는 영향이 작습니다. 일반적으로 시스템이 크래시되더라도 사용자는 최대 1초 이내에 생성된 데이터만 잃게 됩니다. 디스크가 쓰기 작업으로 바쁠 때는 Redis가 알아서 속도를 늦춰 디스크의 최대 쓰기 속도에 맞춥니다.

> ⚠️ **주의**: 디스크 I/O 병목이 심하면 Redis 메인 스레드가 fsync를 기다리느라 최대 2초까지 블로킹될 수 있으며, 이 기간 동안 데이터 유실 구간이 2초로 늘어납니다. 운영 환경에서는 `aof_delayed_fsync` 지표를 모니터링해서 디스크 상태를 평가해야 합니다.

Redis 7.0.0부터 Redis는 **Multi Part AOF** 메커니즘을 사용합니다. 이름 그대로 Multi Part AOF는 기존의 단일 AOF 파일을 여러 개의 AOF 파일로 나눈 것입니다. Multi Part AOF에서 AOF 파일은 세 가지 유형으로 나뉩니다.

- BASE: 기본 AOF 파일을 나타내며, 보통 자식 프로세스가 재작성을 통해 생성합니다. 이 파일은 최대 하나만 존재합니다.
- INCR: 증분 AOF 파일을 나타내며, 보통 AOFRW가 실행되기 시작할 때 생성됩니다. 이 파일은 여러 개 존재할 수 있습니다.
- HISTORY: 과거 AOF 파일을 나타내며, BASE와 INCR AOF가 변해서 만들어집니다. AOFRW가 성공적으로 완료될 때마다 이번 AOFRW 이전에 해당하던 BASE와 INCR AOF는 모두 HISTORY가 되고, HISTORY 유형의 AOF는 Redis가 자동으로 삭제합니다.

Multi Part AOF는 핵심이 아니므로 알아 두는 정도면 충분합니다. 자세한 소개는 알리바바 개발자의 [Redis 7.0 Multi Part AOF의 설계와 구현](https://zhuanlan.zhihu.com/p/467217082) (중국어 글)을 참고하세요.

**관련 issue**: [Redis의 AOF 방식 #783](https://github.com/Snailclimb/JavaGuide/issues/783).

### AOF는 왜 명령어를 실행한 뒤에 로그를 기록하나요?

관계형 데이터베이스(MySQL 등)는 보통 명령어를 실행하기 전에 로그를 기록하지만(장애 복구를 쉽게 하기 위해), Redis AOF 영속화 메커니즘은 명령어를 실행한 뒤에 로그를 기록합니다.

![AOF 로그 기록 과정](https://oss.javaguide.cn/github/javaguide/database/redis/redis-aof-write-log-disc.png)

**왜 명령어를 실행한 뒤에 로그를 기록할까요?**

- 추가적인 검사 오버헤드를 피할 수 있습니다. AOF는 로그를 기록할 때 명령어의 문법 검사를 하지 않습니다.
- 명령어 실행이 끝난 뒤에 기록하므로 현재 명령어의 실행을 블로킹하지 않습니다.

이 방식에는 위험도 따릅니다(앞서 AOF 영속화를 소개할 때도 언급했습니다).

- 명령어를 막 실행한 직후 Redis가 다운되면 해당 변경 사항이 유실됩니다.
- 이후 다른 명령어의 실행을 블로킹할 수 있습니다(AOF 로그 기록은 Redis 메인 스레드에서 이루어집니다).

### AOF 재작성에 대해 알고 있나요?

AOF가 너무 커지면 Redis는 백그라운드에서 AOF를 자동으로 재작성해 새로운 AOF 파일을 만들 수 있습니다. 이 새 AOF 파일은 기존 AOF 파일과 같은 데이터베이스 상태를 저장하지만 크기는 더 작습니다.

![AOF 재작성](https://oss.javaguide.cn/github/javaguide/database/redis/aof-rewrite.png)

> AOF 재작성(rewrite)은 모호한 이름입니다. 이 기능은 데이터베이스의 키-값 쌍을 읽어서 구현되며, 프로그램이 기존 AOF 파일을 읽거나 분석하거나 쓸 필요가 전혀 없습니다.

AOF 재작성은 대량의 쓰기 작업을 수행하므로, Redis가 명령어 요청을 정상적으로 처리하는 데 영향을 주지 않도록 Redis는 AOF 재작성 프로그램을 자식 프로세스에서 실행합니다.

AOF 파일 재작성 중에 Redis는 **AOF 재작성 버퍼**도 관리하는데, 이 버퍼는 자식 프로세스가 새 AOF 파일을 만드는 동안 서버가 실행한 모든 쓰기 명령어를 기록합니다. 자식 프로세스가 새 AOF 파일 생성을 마치면 서버는 재작성 버퍼의 모든 내용을 새 AOF 파일의 끝에 추가해서, 새 AOF 파일이 저장하는 데이터베이스 상태가 현재 데이터베이스 상태와 일치하도록 만듭니다. 마지막으로 서버는 새 AOF 파일로 이전 AOF 파일을 교체해 AOF 파일 재작성을 완료합니다.

AOF 재작성 기능은 `BGREWRITEAOF` 명령어를 호출해 수동으로 실행할 수도 있고, 다음 두 설정 항목을 지정해 프로그램이 트리거 시점을 자동으로 결정하게 할 수도 있습니다.

- `auto-aof-rewrite-min-size`: AOF 파일 크기가 이 값보다 작으면 AOF 재작성을 트리거하지 않습니다. 기본값은 64 MB입니다.
- `auto-aof-rewrite-percentage`: AOF 재작성을 실행할 때 현재 AOF 크기(aof_current_size)와 마지막 재작성 시점의 AOF 크기(aof_base_size)의 비율입니다. 현재 AOF 파일 크기가 이 퍼센트 값만큼 증가하면 AOF 재작성이 트리거됩니다. 이 값을 0으로 설정하면 자동 AOF 재작성이 비활성화됩니다. 기본값은 100입니다.

**AOF rewrite의 실패 경계와 위험 시나리오**:

AOF rewrite는 자식 프로세스에서 실행되지만, 다음과 같은 위험이 여전히 존재하므로 알아 두어야 합니다.

| 위험 시나리오    | 영향                        | 발생 조건                | 대응 방안                                   |
| ---------------- | --------------------------- | ------------------------ | ------------------------------------------- |
| **fork 실패**    | rewrite 자식 프로세스를 만들 수 없음 | 메모리 부족, 시스템 제한 | 메모리 사용률을 모니터링하고 `maxmemory`를 설정 |
| **디스크 가득 참** | 새 AOF 파일 쓰기 실패       | rewrite 중 데이터량이 빠르게 증가 | 디스크 사용률(`df -h`)을 모니터링하고 알림 임계값을 70%로 설정 |
| **inode 고갈**   | 새 파일을 만들 수 없음      | 작은 파일이 너무 많은 시스템 | inode 사용률(`df -i`)을 모니터링하고 임시 파일을 정리 |
| **타임스탬프 역행** | Multi-Part AOF 파일 관리 혼란 | 가상 머신 시계 동기화 문제 | NTP 서비스를 설정하고 `aof-timestamp-enabled`를 설정 |
| **SIGTERM 시그널** | rewrite가 중단됨            | 운영자가 수동으로 재시작 | 우아한 종료(`shutdown-timeout`)를 설정      |

**운영 환경 모니터링 권장 사항**:

```bash
# AOF rewrite 상태 모니터링
redis-cli INFO persistence | grep aof_rewrite_in_progress

# AOF 파일 크기 증가 모니터링
redis-cli INFO persistence | grep aof_current_size
redis-cli INFO persistence | grep aof_base_size

# 디스크와 inode 사용률 확인
df -h /var/lib/redis
df -i /var/lib/redis

# AOF rewrite 중 증분 fsync 정책 설정(Redis 7.0+)
# aof-rewrite-incremental-sync yes
```

Redis 7.0 이전에는 재작성 중에 쓰기 명령어가 있으면 AOF가 많은 메모리를 사용할 수 있었고, 재작성 중에 도착한 모든 쓰기 명령어는 디스크에 두 번 기록되었습니다.

Redis 7.0 이후에는 AOF 재작성 메커니즘이 최적화·개선되었습니다. 아래 내용은 알리바바 개발자의 [Redis 7.0 출시로 보는 Redis의 과거와 미래](https://mp.weixin.qq.com/s/RnoPPL7jiFSKkx3G4p57Pg) (중국어 글)에서 발췌한 것입니다.

> AOF 재작성 중의 증분 데이터를 어떻게 처리할지는 늘 문제였습니다. 과거에는 재작성 중의 증분 데이터를 메모리에 보관했다가, 재작성이 끝나면 이 증분 데이터를 새 AOF 파일에 기록해 데이터 완전성을 보장했습니다. AOF 재작성이 메모리와 디스크 IO를 추가로 소모한다는 것을 알 수 있으며, 이것이 Redis AOF 재작성의 고질적인 문제입니다. 이전에도 여러 차례 개선이 있었지만 자원 소모라는 본질적인 문제는 해결되지 않았습니다.
>
> 알리바바 클라우드의 Redis 엔터프라이즈 에디션도 처음에 이 문제를 겪었고, 내부적으로 여러 차례 반복 개발을 거쳐 Multi-part AOF 메커니즘으로 해결했으며, 이를 커뮤니티에도 기여해 이번 7.0 릴리스에 포함되었습니다. 구체적인 방법은 base(전체 데이터)+inc(증분 데이터)를 독립된 파일로 저장하는 방식을 채택해 메모리와 IO 자원의 낭비를 근본적으로 해결하는 것이며, 과거 AOF 파일의 저장 관리도 지원합니다. AOF 파일의 시간 정보와 결합하면 PITR 시점 복구도 구현할 수 있어(알리바바 클라우드 엔터프라이즈 에디션 Tair는 이미 지원), Redis의 데이터 신뢰성이 한층 강화되고 사용자 데이터 롤백 등의 요구를 충족할 수 있습니다.

**관련 issue**: [Redis AOF 재작성 설명이 정확하지 않음 #1439](https://github.com/Snailclimb/JavaGuide/issues/1439).

### AOF 파일은 어떻게 데이터 무결성을 검증하나요?

**핵심 결론**: 순수 AOF 파일에는 체크섬 메커니즘이 **없으며**, 명령어를 하나씩 파싱하는 것으로만 검증합니다. CRC64 체크섬은 하이브리드 영속화 파일의 **RDB 부분**에만 존재합니다.

#### 순수 AOF 모드: 체크섬 없음, 문법 파싱만 수행

순수 AOF 파일은 전체 또는 개별 명령어에 대해 CRC64 체크섬을 계산하지 않고, 파일 안의 명령어를 하나씩 파싱해서 유효성을 검증합니다.

**왜 체크섬이 없을까요?**

AOF는 고빈도로 추가 기록되는 텍스트 로그입니다. 명령어를 추가할 때마다 파일 전체의 CRC64 체크섬을 다시 계산한다면 메인 스레드의 CPU와 디스크 I/O에 심각한 부담이 됩니다. 그래서 Redis는 더 가벼운 방식을 택했습니다. 재시작 로드 시 명령어를 하나씩 읽어서 명령어 문법을 파싱하는 것입니다.

파싱 도중 문법 오류(명령어가 불완전하거나 형식이 잘못된 경우 등)를 발견하면 Redis는 로드를 중단하고 오류를 보고합니다.

> **끝부분 잘림 재해 복구(자동 복구)**:
>
> 예기치 않은 정전이나 `kill -9` 강제 종료가 발생하면 AOF 파일의 마지막 명령어가 불완전하게(절반만) 기록되었을 가능성이 높습니다. 이때의 복구 동작은 **`aof-load-truncated`** 설정이 결정합니다.
>
> | 설정값        | 동작                                                                            | 적합한 시나리오                          |
> | ------------- | ------------------------------------------------------------------------------- | ---------------------------------------- |
> | `yes`(기본값) | Redis가 파일 끝부분의 불완전한 명령어를 자동으로 버리고 시작을 계속하며, 로그에 경고 메시지를 출력합니다 | 운영 환경 권장. 소량의 데이터 유실을 허용하고 가용성을 얻습니다 |
> | `no`          | Redis가 시작을 거부하고 곧바로 오류를 내며, `redis-check-aof` 도구로 사람이 직접 확인하고 복구하도록 강제합니다 | 금융 등 데이터 무결성 요구가 매우 높은 시나리오 |
>
> **잘림 복구 검증**:
>
> ```bash
> # 정전 시나리오 모사: AOF 파일에 의미 없는 깨진 문자열을 추가
> echo "truncated garbage data" >> /var/lib/redis/appendonly.aof
>
> # Redis 재시작 (aof-load-truncated=yes 이면 자동으로 복구됩니다)
> redis-server /path/to/redis.conf
> # 로그 출력: # Bad file format reading the append only file: make a backup of your AOF file, then use ./redis-check-aof --fix <filename>
> ```
>
> **실패 모드**: AOF 파일의 **중간 부분**(끝부분이 아니라)이 디스크의 조용한 손상(silent corruption)으로 깨진 경우에는 자동 잘림 메커니즘이 동작하지 않으며, Redis는 곧바로 다운되어 서비스를 거부합니다. 이때는 `redis-check-aof --fix` 도구로 복구해야 합니다.

**redis-check-aof 동작 원리**:

- **검사 단계**: AOF 파일 형식에 따라 명령어를 하나씩 읽고 명령어 인자 개수, 인자 문자열 길이 등을 판단해서 오류/불완전한 명령어의 파일 위치를 알려 줍니다
- **복구 단계**: 오류 위치부터 이후의 파일 내용을 잘라 냅니다(**주의: 잘린 지점 이후의 모든 데이터가 유실됩니다**). 원본 파일은 `appendonly.aof.broken`으로 백업됩니다

#### 하이브리드 영속화 모드: 구간별 검증 전략

**하이브리드 영속화 모드**(Redis 4.0에서 도입)에서 AOF 파일은 "구간별 관리" 검증 전략을 사용합니다.

```
┌─────────────────────────────────────────────────────────┐
│                  하이브리드 영속화 파일 구조             │
├─────────────────────────────────────────────────────────┤
│  RDB 스냅샷 부분(바이너리)  ← CRC64 체크섬이 이 부분을 보호 │
│  ├── "REDIS" 헤더                                       │
│  ├── 데이터베이스 번호, 키-값 쌍...                      │
│  ├── EOF 표시                                           │
│  └── CRC64 체크섬(8바이트)  ← 검증 경계가 여기           │
├─────────────────────────────────────────────────────────┤
│  AOF 증분 부분(텍스트)    ← 체크섬 없음, 문법 파싱만 수행 │
│  ├── *3\r\n$3\r\nSET\r\n...                             │
│  └── ...                                                │
└─────────────────────────────────────────────────────────┘
```

- **RDB 스냅샷 부분**: 고정된 `REDIS` 문자로 시작하며 특정 시점의 메모리 데이터 스냅샷을 저장하고, 스냅샷 데이터 끝에 CRC64 체크섬이 붙습니다. 이 체크섬은 **RDB 데이터 블록의 끝에 정확히 위치하며**, 이 부분의 바이너리 스냅샷 무결성만 보장합니다.
- **AOF 증분 부분**: RDB 스냅샷 바로 뒤에 이어지며 증분 쓰기 명령어를 기록합니다. 이 부분에는 **여전히 체크섬이 없고**, 순수 AOF와 같은 명령어별 문법 파싱 검증을 사용합니다.

**로드 시의 검증 흐름**:

1. Redis는 먼저 RDB 스냅샷 부분을 검증합니다. 이 부분 데이터의 CRC64 체크섬을 계산해 저장된 체크섬 값과 비교하며, 일치하지 않으면 Redis는 시작을 거부합니다.
2. RDB 부분 검증을 통과하면 AOF 증분 명령어를 하나씩 파싱합니다. 파싱 오류가 나면 이후 명령어의 로드를 중단합니다(다만 이때 RDB 스냅샷 데이터는 이미 성공적으로 로드된 상태입니다).

#### 설정 항목 설명

| 설정 항목            | 적용 범위                              | 설명                                               |
| -------------------- | -------------------------------------- | -------------------------------------------------- |
| `rdbchecksum`        | RDB 파일, 하이브리드 영속화의 RDB 부분 | CRC64 체크섬 계산 여부를 제어하며, 순수 AOF 증분 부분에는 적용되지 않습니다 |
| `aof-load-truncated` | 순수 AOF 파일, 하이브리드 영속화의 AOF 증분 부분 | 끝부분이 잘렸을 때 자동으로 버리고 시작을 계속할지 제어합니다 |

**수동 보수**(고급 사용자):

- 잘라 내는 방식으로 AOF 파일을 복구하고 싶지 않다면 수동 보수를 시도할 수 있습니다
- 텍스트 편집기로 AOF 파일(일반 텍스트 형식)을 열어 잘못된 명령어를 직접 삭제하거나 수정합니다
- 오류 위치를 명확히 아는 특정 시나리오에 적합합니다

## 새 버전 최적화

### Redis 4.0은 영속화 메커니즘에 어떤 최적화를 했나요?

RDB와 AOF에는 각각 장점이 있으므로, Redis 4.0부터 RDB와 AOF의 하이브리드 영속화를 지원합니다.

#### 설정 설명

```bash
# AOF 켜기
appendonly yes

# 하이브리드 영속화 켜기(Redis 5.0+ 에서는 기본 활성화)
aof-use-rdb-preamble yes

# 재작성 트리거 조건 최적화
auto-aof-rewrite-percentage 100   # AOF 파일 크기가 마지막 재작성 이후 100% 증가하면 트리거
auto-aof-rewrite-min-size 64mb    # AOF 파일이 최소 64MB에 도달해야 재작성을 트리거
```

**버전별 차이**:

- **Redis 4.0**: 하이브리드 영속화가 기본적으로 꺼져 있어 `aof-use-rdb-preamble yes`를 수동으로 설정해야 합니다
- **Redis 5.0+**: 하이브리드 영속화가 **기본적으로 활성화**되어 있어 추가 설정이 필요 없습니다

#### 동작 원리

하이브리드 영속화를 켜면 AOF 재작성 때 RDB의 내용을 AOF 파일의 맨 앞에 곧바로 기록합니다. 이렇게 하면 RDB와 AOF의 장점을 결합해, 빠르게 로드하면서도 너무 많은 데이터를 잃지 않을 수 있습니다.

**하이브리드 영속화 파일 구조**:

```
┌───────────────────┐
│   RDB Header      │ ← 바이너리 스냅샷(압축 형식)
│   REDIS0009       │
│   ...             │
├───────────────────┤
│   AOF Log Entries │ ← 텍스트 형식 명령어
│   *3\r\n$3\r\nSET\r\n$5\r\nkey01\r\n...
│   INCR counter    │
│   ...             │
└───────────────────┘
```

**핵심 동작 흐름**:

1. **쓰기 처리 단계**:

   - 클라이언트가 쓰기 명령어(`SET/INCR` 등)를 실행
   - Redis가 즉시 메모리 데이터를 갱신
   - 명령어를 AOF 버퍼에 추가(텍스트 형식)

2. **영속화 트리거 단계**:

   - AOF 파일 크기가 임계값(기본 64MB)에 도달하거나 100% 증가
   - AOF 재작성(`BGREWRITEAOF`) 트리거

3. **파일 구성 단계**:

   - 자식 프로세스가 현재 메모리 데이터를 RDB 형식으로 새 AOF 파일의 맨 앞에 기록
   - 부모 프로세스는 쓰기 명령어를 계속 처리하며, 증분 데이터를 재작성 버퍼에 기록
   - 재작성이 끝나면 재작성 버퍼의 증분 명령어를 새 AOF 파일의 끝에 추가

4. **데이터 복구 단계**:
   - Redis가 시작될 때 RDB 부분을 먼저 로드(기본 데이터를 빠르게 복구)
   - 이어서 AOF 증분 명령어를 순서대로 재실행(최신 데이터 복구)

#### 장점 비교

| 지표             | 순수 RDB     | 순수 AOF       | 하이브리드 영속화 |
| ---------------- | ------------ | -------------- | -------------- |
| **복구 속도**    | 빠름(초 단위) | 느림(분 단위)  | 빠름(초 단위)  |
| **데이터 유실 구간** | 분 단위   | ≤2초           | ≤2초           |
| **파일 크기**    | 작음(압축)   | 큼(텍스트 로그) | 중간           |
| **쓰기 영향**    | 낮음         | 높음           | 중간           |
| **가독성**       | 나쁨(바이너리) | 좋음(텍스트) | 나쁨(RDB 부분) |

**벤치마크 데이터**(1GB 데이터셋, SSD):

- 순수 AOF 복구: 30-60초
- 하이브리드 영속화 복구: 2-5초(**5-10배 빠름**)

**하이브리드 영속화의 단점**:

- AOF 파일 안의 RDB 부분은 압축 형식이라 더 이상 AOF 형식이 아니므로 가독성이 떨어집니다.
- RDB 압축과 압축 해제를 위해 CPU를 추가로 소모해야 합니다.

#### 자주 겪는 문제와 해결 방안

**1. 설정 검증**:

```bash
# 방법 1: 파일 헤더 확인(REDIS가 출력되면 하이브리드 영속화가 켜져 있는 것)
head -c 5 appendonly.aof

# 방법 2: CLI로 검증
redis-cli CONFIG GET aof-use-rdb-preamble
# 출력: 1) "aof-use-rdb-preamble"
#      2) "yes"
```

**2. 파일 손상 복구**:

**도구 설명**:

| 도구                | 동작 원리                                                         | 오류 검출                            | 복구 기능                                           |
| ------------------- | ----------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| **redis-check-aof** | AOF 파일 형식에 따라 명령어를 하나씩 읽고 명령어 인자 개수, 인자 문자열 길이 등을 판단 | 명령어의 정확성과 완전성을 검사하고 오류 위치를 알려 줌 | ✅ **복구 지원**: 오류 위치부터 이후 내용을 잘라 내거나 수동으로 보수 |
| **redis-check-rdb** | RDB 파일 형식에 따라 파일 헤더, 데이터 부분, 파일 꼬리를 차례로 읽음 | 읽는 과정에서 내용이 올바른지 판단해 오류를 보고 | ❌ **복구 미지원**: 문제만 검사하며 수동 복구가 필요 |

**복구 절차**:

```bash
# 단계 1: AOF 파일 문제 검사
redis-check-aof appendonly.aof
# 오류 위치와 원인을 출력

# 단계 2: AOF 파일 복구(오류 위치부터 잘라 냄)
redis-check-aof --fix appendonly.aof
# 원본 AOF 파일은 appendonly.aof.broken 으로 백업됨

# 단계 3: RDB 부분 검사
redis-check-rdb appendonly.aof
# 검사만 가능하며 --fix 매개변수는 지원하지 않음

# 단계 4: RDB 부분에 문제가 있으면 수동 복구하거나 파일 전체를 폐기해야 함
# 옵션 A: 수동 복구(RDB 바이너리 형식을 알아야 함)
# 옵션 B: 하이브리드 영속화 파일을 삭제하고 순수 RDB 또는 순수 AOF로만 복구

# 단계 5: Redis 시작
redis-server --appendonly yes --appendfilename appendonly.aof
```

> **⚠️ 중요 안내**:
>
> - **AOF 파일**: `redis-check-aof --fix`는 오류 위치부터 파일을 잘라 내며, **잘린 지점 이후의 모든 데이터가 유실됩니다**
> - **RDB 파일**: `redis-check-rdb`는 **복구를 지원하지 않으므로**, RDB 부분이 손상되면 하이브리드 영속화 파일 전체를 복구할 수 없고 백업이나 순수 AOF 파일에 의존할 수밖에 없습니다
> - **수동 복구**: RDB 부분은 꼭 복구해야 한다면 16진수 편집기(`hexdump`, `xxd` 등)로 바이너리 형식을 직접 수정해야 합니다

#### 운영 환경 설정 권장 사항

```bash
# 전체 운영 설정 예시
appendonly yes
aof-use-rdb-preamble yes

# 성능 최적화
aof-rewrite-incremental-fsync yes   # 증분 fsync로 디스크 I/O 피크를 줄임
# 지연에 민감한 시나리오(yes 권장)
no-appendfsync-on-rewrite yes       # 재작성 중 fsync를 일시 중지해 블로킹을 피함
# 데이터 안전이 중요한 시나리오(no 권장)
no-appendfsync-on-rewrite no        # 재작성 중에도 fsync를 실행하므로 블로킹될 수 있지만 더 안전함

# 용량 계획 권장 사항:
# - 디스크 공간으로 메모리의 2배를 확보
# - AOF 파일 하나의 크기를 16GB 미만으로 유지
# - aof_delayed_fsync 지표를 모니터링
```

공식 문서 주소: <https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/>

![](https://oss.javaguide.cn/github/javaguide/database/redis/redis4.0-persitence.png)

### Redis 7.0은 영속화 메커니즘에 어떤 최적화를 했나요?

AOF 재작성 과정에서 증분 데이터를 메모리에 버퍼링해야 하고 디스크에 이중으로 쓰는 문제가 있어서, Redis 7.0부터 Multi-Part AOF를 지원합니다(기본 활성화이며, 설정 항목 `appenddirname`으로 디렉터리를 지정할 수 있습니다).

Multi-Part AOF를 켜면 AOF 파일은 base 파일(최대 하나, 초기 전체 스냅샷이며 RDB 또는 AOF 형식일 수 있음)과 여러 개의 incr 파일(증분 명령어 로그)로 나뉘고, 재작성 중에 추가되는 명령어는 새 incr 파일에 곧바로 기록되며, manifest 파일이 모든 부분을 추적합니다. 이렇게 하면 재작성 시의 메모리 버퍼 오버헤드와 이중 I/O 쓰기를 없애 성능을 높이고 잠재적인 fsync 블로킹을 줄일 수 있습니다. 파일 구조가 분리되어 있어 INCR 파일은 재작성 전까지 읽기 전용으로 유지되므로 단일 파일 복사는 비교적 안전합니다. 다만 파일 간 일관성 있는 백업을 하려면 여전히 재작성을 일시 중지해야 하므로 전체 백업 흐름은 단일 파일 AOF보다 복잡하고, 매우 큰 데이터셋에서는 여전히 자원 모니터링이 필요할 수 있습니다.

> **핵심 단일 장애점 위험: manifest 파일 손상**
>
> Multi-Part AOF는 **manifest 파일**에 의존해 모든 `base/incr/history` 파일을 추적하고 관리하는데, 이는 증분 로그 체계 전체의 핵심 메타데이터입니다. manifest 파일이 손상되거나 유실되면 다음과 같습니다.
>
> | 위험 시나리오                  | 영향                                                    | 복구 난이도                 |
> | ------------------------------ | ------------------------------------------------------- | --------------------------- |
> | **manifest 조용한 손상**       | Redis 시작 시 AOF 파일을 올바르게 식별하고 로드하지 못해 데이터베이스를 복구할 수 없음 | 매우 높음(manifest를 수동으로 재구성해야 함) |
> | **디스크 장애로 manifest 유실** | base/incr 파일이 온전해도 Redis가 파일 간 의존 관계를 재구성할 수 없음 | 매우 높음(사람의 개입 필요) |
>
> **완화 조치**:
>
> ```bash
> # 1. manifest 파일 백업(데이터 파일과 똑같이 중요)
> cp /var/lib/redis/appendonlydir/appendonly.aof.manifest /backup/
>
> # 2. 디스크 상태 모니터링(장애를 미리 발견)
> smartctl -a /dev/sda | grep -E "SMART overall-health self-assessment|Media_Errors"
>
> # 3. manifest 무결성을 주기적으로 검증(Redis는 시작 시 자동으로 검증)
> redis-check-aof /var/lib/redis/appendonlydir/appendonly.aof.manifest
> ```
>
> **공식적으로 제공되는 자동 복구 도구는 없으므로**, 운영 환경에서는 manifest 파일을 반드시 백업 전략에 포함해야 하며, 그 중요성은 RDB/AOF 데이터 파일 자체와 같습니다.

## 운영 환경 모니터링 지표

### 영속화 성능 지표

```bash
# RDB 관련 지표
redis-cli INFO persistence | grep rdb_last_bgsave_time_sec
# 권장: < 5s. 5s를 넘으면 데이터셋이 너무 크거나 I/O 성능에 병목이 있다는 뜻

redis-cli INFO persistence | grep rdb_last_cow_size
# 권장: < 10% used_memory. 넘으면 fork의 Copy-on-Write 메모리 오버헤드가 크다는 뜻

redis-cli INFO memory | grep used_memory_rss
redis-cli INFO memory | grep used_memory
# 계산: used_memory_rss / used_memory, fork 시에는 < 2 여야 함

# AOF 관련 지표
redis-cli INFO persistence | grep aof_rewrite_in_progress
# 기대값: 0(재작성 중 아님) 또는 1(재작성 중)

redis-cli INFO persistence | grep aof_current_size
redis-cli INFO persistence | grep aof_base_size
# 증가율을 모니터링해 rewrite가 너무 잦지 않도록 함

redis-cli INFO persistence | grep aof_buffer_length
# 권장: < 4MB. 너무 크면 메인 스레드의 쓰기 속도가 fsync 속도보다 빠르다는 뜻
```

### 시스템 자원 모니터링

```bash
# 디스크 사용률과 I/O 대기
iostat -x 1 5 | grep dm-0
# 주목할 항목: %util(I/O 사용률), await(평균 대기 시간)

# 디스크 공간(rewrite가 새 파일을 만들 여유 공간을 확보)
df -h /var/lib/redis
# 권장: 사용률 < 70%

# inode 사용률(작은 파일이 많은 시나리오)
df -i /var/lib/redis
# 권장: 사용률 < 90%

# 메모리 사용률
free -h
# 권장: fork를 위해 최소 20%의 여유 메모리를 확보
```

### 알림 규칙 권장 사항

> **지표 출처 설명**:
>
> - **Redis 지표**: `redis-cli INFO` 또는 Redis exporter로 얻습니다(예: `redis_rss_memory`, `aof_current_size`)
> - **노드 수준 지표**: node_exporter 또는 시스템 명령어로 얻습니다(예: `disk_usage`, 시스템 메모리, CPU 사용률)
>
> 아래 알림 규칙은 Prometheus + Redis exporter + node_exporter 모니터링 체계를 사용한다고 가정합니다.

```yaml
alert_rules:
  # ── Redis 영속화 관련 알림 ────────────────────────────────────────
  - name: "RedisHighMemFragmentation"
    expr: redis_memory_rss_bytes / redis_memory_used_bytes > 2
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Redis 메모리 단편화율이 너무 높아 fork COW 위험이 커집니다"
      description: >
        인스턴스 {{ $labels.instance }}의 mem_fragmentation_ratio = {{ $value | humanize }}로,
        임계값 2를 초과했습니다. 단편화율이 너무 높다는 것은 OS가 실제로 할당한 물리 페이지가 Redis 자체 통계보다 훨씬 많다는 뜻이며,
        BGSAVE / BGREWRITEAOF를 실행해 fork가 일어나면 COW로 복사해야 하는 페이지 수가 크게 늘어나고,
        쓰기 부하가 높을 때는 메모리가 폭증해 OOM 위험이 커질 수 있습니다.
        MEMORY PURGE를 실행하거나 트래픽이 적은 시간대에 인스턴스를 재시작해 단편화를 정리하는 것을 권장합니다.

  - name: "RedisAofGrowthTooFast"
    expr: deriv(redis_aof_current_size_bytes[5m]) * 60 > 10485760
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Redis AOF 파일 쓰기 속도가 너무 높습니다"
      description: >
        인스턴스 {{ $labels.instance }}의 AOF 증가 속도가 10 MB/min을 넘었습니다
        (현재 약 {{ $value | humanize1024 }}B/min).
        빠른 쓰기는 auto-aof-rewrite를 계속 트리거해 디스크 I/O 부담을 키우고,
        쓰기 증폭(write amplification)을 일으킬 수 있습니다. 비즈니스에서 작은 명령어가 폭주하거나 KEYS 같은 전체 스캔이 있는지 확인하세요.

  - name: "RedisAofFsyncDelayed"
    expr: rate(redis_aof_delayed_fsync_total[5m]) > 0
    for: 2m
    labels:
      severity: critical
    annotations:
      summary: "Redis AOF fsync 지연으로 메인 스레드 응답이 막혔습니다"
      description: >
        인스턴스 {{ $labels.instance }}에서 aof_delayed_fsync가 계속 증가하고 있습니다.
        메인 스레드가 AOF fsync 완료를 기다리느라 블로킹되어 명령어 응답 P99가 직접적으로 나빠집니다.
        흔한 원인: ① 디스크 I/O 대역폭 포화, ② appendfsync가 always로 설정됨,
        ③ 다른 고 I/O 프로세스와 디스크를 공유함. everysec 정책으로 전환하거나 독립 디스크로 이전하는 것을 권장합니다.

  # ── 노드 수준 자원 알림 ─────────────────────────────────────────────
  - name: "RedisDiskUsageHigh"
    expr: >
      (1 - node_filesystem_avail_bytes{mountpoint="/var/lib/redis"}
         / node_filesystem_size_bytes{mountpoint="/var/lib/redis"}) * 100 > 70
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Redis 데이터 디스크 사용률이 70%를 초과했습니다"
      description: >
        마운트 지점 /var/lib/redis의 현재 사용률은 {{ $value | humanize }}%입니다.
        AOF rewrite 중에는 새 파일이 임시로 생성되므로 현재 AOF 크기의 약 1.5배 공간을 확보해야 하며,
        디스크가 부족하면 rewrite가 실패하고 Redis 오류 로그에 "MISCONF"가 기록됩니다.
        RDB bgsave도 마찬가지입니다.
      remediation: >
        1. 만료된 RDB 스냅샷과 과거 AOF 파일을 정리합니다.
        2. auto-aof-rewrite-min-size를 높여 rewrite 빈도를 낮춥니다.
        3. 디스크를 확장하거나 데이터 디렉터리를 더 큰 파티션으로 옮깁니다.
```

## RDB와 AOF 중 무엇을 선택해야 하나요?

RDB와 AOF의 장단점에 대해서는 공식 사이트에도 비교적 자세한 설명이 있으며([Redis persistence](https://redis.io/docs/manual/persistence/)), 여기서는 제 이해를 더해 간단히 정리해 보겠습니다.

**RDB가 AOF보다 나은 점**:

- **파일이 간결해 백업과 재해 복구에 적합**: RDB 파일에 저장되는 내용은 압축된 바이너리 데이터로, 특정 시점의 데이터셋을 담고 있으며 파일이 매우 작아서 데이터 백업과 재해 복구에 아주 적합합니다. AOF 파일에는 모든 쓰기 명령어가 저장되며 MySQL의 binlog 로그와 비슷해서 보통 RDB 파일보다 훨씬 큽니다. AOF가 너무 커지면 Redis는 백그라운드에서 AOF를 자동으로 재작성할 수 있고, 새 AOF 파일은 기존 AOF 파일과 같은 데이터베이스 상태를 저장하지만 크기는 더 작습니다. 다만 Redis 7.0 이전에는 재작성 중에 쓰기 명령어가 있으면 AOF가 많은 메모리를 사용할 수 있었고, 재작성 중에 도착한 모든 쓰기 명령어는 디스크에 두 번 기록되었습니다.
- **복구 속도가 빠름**: RDB 파일로 데이터를 복구할 때는 데이터를 직접 파싱해서 복원하면 되고 명령어를 하나씩 실행할 필요가 없어 속도가 매우 빠릅니다. 반면 AOF는 쓰기 명령어를 차례대로 실행해야 해서 속도가 매우 느립니다. 즉 AOF와 비교하면 큰 데이터셋을 복구할 때 RDB가 더 빠릅니다.
- **마스터/슬레이브 복제의 이점**: 레플리카(replica)에서 RDB는 재시작과 장애 조치(failover) 이후의 **부분 재동기화**(Partial Resynchronization)를 지원합니다. 레플리카는 RDB 스냅샷을 사용해 마스터 노드의 특정 시점 상태로 빠르게 동기화할 수 있어 전체 동기화가 필요 없습니다.
- **성능 오버헤드가 작음**: RDB는 Redis 성능을 극대화합니다. Redis 부모 프로세스가 영속화를 위해 해야 하는 유일한 작업은 자식 프로세스를 fork하는 것이고, 나머지 모든 작업은 자식 프로세스가 완료하기 때문입니다. 부모 프로세스는 디스크 I/O 등을 전혀 수행하지 않습니다.

**AOF가 RDB보다 나은 점**:

- **데이터 안전성이 더 높고 초 단위 영속화를 지원**: RDB는 데이터 안전성이 AOF보다 낮고, 실시간 또는 초 단위로 데이터를 영속화할 방법이 없습니다. RDB 파일을 생성하는 과정은 꽤 무거워서, BGSAVE 자식 프로세스가 RDB 파일을 쓰는 작업이 메인 스레드를 블로킹하지는 않지만 머신의 CPU 자원과 메모리 자원에 영향을 주며, 심한 경우 Redis 서비스를 그대로 다운시키기도 합니다. AOF는 초 단위 데이터 유실을 지원하며(`fsync` 정책에 따라 다르며 `everysec`이면 보통 최대 1초의 데이터가 유실됩니다. 다만 디스크 I/O가 바쁠 때는 2초가 유실될 수 있고 메인 스레드가 블로킹됩니다), 명령어를 AOF 파일에 추가하기만 하므로 작업이 가볍습니다.
- **버전 호환성이 좋음**: RDB 파일은 특정 바이너리 형식으로 저장되고 Redis 버전이 발전하면서 RDB도 여러 버전이 있었으므로, 오래된 버전의 Redis 서버가 새 버전의 RDB 형식과 호환되지 않는 문제가 있습니다.
- **가독성과 조작성이 좋음**: AOF는 이해하고 파싱하기 쉬운 형식으로 모든 작업의 로그를 담고 있습니다. AOF 파일을 쉽게 내보내 분석할 수 있고, AOF 파일을 직접 조작해 일부 문제를 해결할 수도 있습니다. 예를 들어 `FLUSHALL` 명령어를 실수로 실행해 모든 내용이 지워졌더라도, AOF 파일이 재작성되지 않았다면 가장 최근 명령어를 삭제하고 재시작하는 것만으로 이전 상태를 복구할 수 있습니다.
- **추가 로그라서 손상 위험이 없음**: AOF 로그는 추가(append) 로그이므로 디스크 탐색(seek)도 없고 정전으로 인한 손상 문제도 없습니다. 어떤 이유(디스크가 가득 찼거나 기타 이유)로 로그가 절반만 기록된 명령어로 끝나더라도 `redis-check-aof` 도구로 쉽게 복구할 수 있습니다.

**버전 발전이 선택에 미치는 영향**:

| 버전          | 주요 개선                                | AOF에 미치는 영향                                       | 선택에 주는 의미                                               |
| ------------- | ---------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| **Redis 4.0** | 하이브리드 영속화 도입(`aof-use-rdb-preamble`) | AOF 재작성 시 base 파일이 RDB 형식을 사용해 복구 속도가 5-10배 향상 | 순수 AOF의 느린 로드 문제를 완화했지만, 재작성 중의 메모리와 I/O 오버헤드는 여전히 주의해야 함 |
| **Redis 7.0** | Multi-Part AOF 도입                      | 재작성 중의 이중 쓰기 문제를 완전히 없애 메모리와 I/O 오버헤드가 크게 감소 | AOF 단독 사용이 운영 환경에서 더 현실적이 되었지만, fork 블로킹 문제는 여전히 해결되지 않음 |

**아직 해결되지 않은 핵심 문제**:

- **fork 블로킹**: RDB bgsave든 AOF 재작성이든 fork 작업 자체가 메인 스레드를 블로킹합니다(데이터셋이 클수록 블로킹 시간이 길어집니다)
- **공식 권장 사항**: Redis 공식 문서는 지금도 **RDB와 AOF를 동시에 켜는 것**을 권장하며, RDB를 추가적인 콜드 백업 수단으로 삼아 AOF 파일 손상이나 쓰기 오류 같은 극단적인 상황에 대비하도록 합니다

**AOF와 RDB의 상호작용**:

AOF와 RDB 영속화를 동시에 켜면 다음과 같습니다.

- **무거운 I/O 작업의 동시 수행 방지**: Redis 2.4+는 RDB 스냅샷이 진행되는 동안 AOF 재작성이 트리거되거나, AOF 재작성 중에 BGSAVE가 실행되는 것을 피하도록 보장합니다. 이는 두 Redis 백그라운드 프로세스가 동시에 무거운 디스크 I/O를 수행하는 것을 막습니다.
- **AOF 재작성 스케줄링**: 스냅샷이 진행 중일 때 사용자가 로그 재작성 작업(BGREWRITEAOF 사용)을 명시적으로 요청하면, 서버는 작업이 예약되었음을 알리는 OK 상태 코드를 반환하고 스냅샷이 끝난 뒤 재작성을 시작합니다.
- **재시작 복구 우선순위**: AOF와 RDB 영속화가 모두 켜진 상태에서 Redis가 재시작되면 **AOF 파일을 사용해 원본 데이터셋을 재구성**합니다. AOF가 가장 완전하다고 보장되기 때문입니다.

**선택 권장 사항**:

| 시나리오                         | 권장 방안                                                            | 설명                                                        |
| -------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| **순수 캐시(유실 가능)**         | **영속화 끄기** 또는 RDB만(저빈도)                                   | 완전히 끄면 오버헤드가 가장 작고, 콜드 백업이 필요하면 저빈도 RDB를 유지 |
| **데이터 중요도 중간**(세션, 설정) | **RDB + AOF 하이브리드 영속화**(Redis 4.0+)                        | RDB로 복구를 가속하고 AOF로 증분을 보완하며, `everysec`이면 최대 1초 유실 |
| **데이터 중요도 높음**(비즈니스 핵심 데이터) | **RDB + AOF(MP-AOF, Redis 7.0+)**, 그리고 Redis는 유일한 저장소가 아니라 캐시 계층으로 사용 | MP-AOF가 재작성 오버헤드를 낮추며, 진정한 영속화는 주 데이터베이스(MySQL 등)가 담당 |
| **마스터/슬레이브 아키텍처**     | **마스터 노드는 영속화를 끄고, 슬레이브 노드에서 AOF를 켬**          | 마스터 노드는 자동 재시작 설정을 금지해, 빈 데이터셋이 슬레이브 노드를 덮어쓰는 것을 방지 |

## 참고

- 《Redis 설계와 구현》 (중국어 도서)
- Redis persistence - Redis 공식 문서: <https://redis.io/docs/management/persistence/>
- The difference between AOF and RDB persistence: <https://www.sobyte.net/post/2022-04/redis-rdb-and-aof/>
- Redis AOF 영속화 상세 설명 - 프로그래머 리샤오빙 (중국어 글): <http://remcarpediem.net/article/376c55d8/>
- Redis RDB와 AOF 영속화 · Analyze (중국어 글): <https://wingsxdu.com/posts/database/redis/rdb-and-aof/>
