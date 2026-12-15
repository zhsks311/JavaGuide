---
title: Redis 3가지 특수 데이터 타입 상세 설명
description: Redis의 세 가지 특수 데이터 타입인 Bitmap, HyperLogLog, GEO의 사용법과 활용 시나리오를 상세히 설명하며, 출석 체크 통계, UV 집계, 주변 사람 찾기 같은 대표적인 업무 시나리오 구현을 다룹니다.
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis 특수 데이터 타입,Bitmap,HyperLogLog,GEO,비트맵,카디널리티 집계,지리 위치,출석 체크 통계,UV 집계
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-data-structures-02.md

5가지 기본 데이터 타입 외에도 Redis는 Bitmap, HyperLogLog, GEO라는 3가지 특수 데이터 타입을 지원합니다.

## Bitmap(비트맵)

### 소개

공식 문서의 설명은 다음과 같습니다.

> Bitmaps are not an actual data type, but a set of bit-oriented operations defined on the String type which is treated like a bit vector. Since strings are binary safe blobs and their maximum length is 512 MB, they are suitable to set up to 2^32 different bits.
>
> Bitmap은 Redis의 실제 데이터 타입이 아니라, String 타입 위에 정의된 비트 지향 연산의 집합으로, String을 비트 벡터처럼 다룹니다. 문자열은 바이너리 안전한 블록이고 최대 길이가 512 MB이므로, 최대 2^32개의 서로 다른 비트를 설정하는 데 적합합니다.

Bitmap은 연속된 이진 숫자(0과 1)를 저장합니다. Bitmap을 사용하면 어떤 요소에 대응하는 값이나 상태를 bit 하나로 표현할 수 있고, key가 곧 해당 요소 자체가 됩니다. 8개의 bit가 1개의 byte를 이루므로 Bitmap 자체가 저장 공간을 크게 절약해 줍니다.

Bitmap은 이진 숫자(0과 1)를 저장하는 배열로 볼 수 있으며, 배열 각 요소의 인덱스를 offset(오프셋)이라고 부릅니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220720194154133.png)

### 자주 쓰는 명령어

| 명령어                                | 설명                                                             |
| ------------------------------------- | ---------------------------------------------------------------- |
| SETBIT key offset value               | 지정한 offset 위치의 값을 설정                                   |
| GETBIT key offset                     | 지정한 offset 위치의 값을 조회                                   |
| BITCOUNT key start end                | start와 end 사이에서 값이 1인 요소의 개수를 조회                 |
| BITOP operation destkey key1 key2 ... | 하나 이상의 Bitmap에 대해 연산을 수행하며, 사용 가능한 연산자는 AND, OR, XOR, NOT |

**Bitmap 기본 조작 예시**:

```bash
# SETBIT는 이전 비트의 값(기본값은 0)을 반환합니다. 여기서는 7개의 비트가 생성됩니다
> SETBIT mykey 7 1
(integer) 0
> SETBIT mykey 7 0
(integer) 1
> GETBIT mykey 7
(integer) 0
> SETBIT mykey 6 1
(integer) 0
> SETBIT mykey 8 1
(integer) 0
# bitcount로 1로 설정된 비트의 개수를 집계합니다.
> BITCOUNT mykey
(integer) 2
```

### 활용 시나리오

**상태 정보(0/1로 표현 가능한 것)를 저장해야 하는 경우**

- 예시: 사용자 출석 체크 현황, 활성 사용자 현황, 사용자 행동 통계(예: 특정 동영상에 좋아요를 눌렀는지 여부).
- 관련 명령어: `SETBIT`, `GETBIT`, `BITCOUNT`, `BITOP`.

## HyperLogLog(카디널리티 집계)

### 소개

HyperLogLog는 유명한 카디널리티 카운팅 확률 알고리즘으로, LogLog Counting(LLC)을 최적화·개선해서 나온 것입니다. Redis에만 있는 것이 아니며, Redis는 이 알고리즘을 구현하고 바로 쓸 수 있는 API를 제공할 뿐입니다.

Redis가 제공하는 HyperLogLog는 차지하는 공간이 아주 작아서, 12k의 공간만으로 `2^64`개에 가까운 서로 다른 요소를 저장할 수 있습니다. 정말 대단한데, 이것이 수학의 매력이겠죠! 또한 Redis는 HyperLogLog의 저장 구조를 최적화해서 두 가지 방식으로 카운팅합니다.

- **희소 행렬(Sparse)**: 카운트가 적을 때는 차지하는 공간이 아주 작습니다.
- **밀집 행렬(Dense)**: 카운트가 특정 임계값에 도달하면 12k의 공간을 차지합니다.

Redis 공식 문서에 관련 설명이 자세히 나와 있습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220721091424563.png)

카디널리티 카운팅 확률 알고리즘은 메모리를 절약하기 위해 원본 데이터를 직접 저장하지 않고, 일정한 확률 통계 방법으로 카디널리티 값(집합에 포함된 요소의 개수)을 추정합니다. 따라서 HyperLogLog의 카운팅 결과는 정확한 값이 아니라 어느 정도 오차가 있습니다(표준 오차는 `0.81%`).

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220720194154133.png)

HyperLogLog는 사용법은 아주 간단하지만 원리는 매우 복잡합니다. HyperLogLog의 원리와 Redis에서의 구현은 이 글을 참고하세요: [HyperLogLog 알고리즘의 원리 설명과 Redis가 이를 활용하는 방식](https://juejin.cn/post/6844903785744056333) (중국어 글).

HyperLogLog의 원리를 이해하는 데 도움이 되는 도구도 하나 더 추천합니다: [Sketch of the Day: HyperLogLog — Cornerstone of a Big Data Infrastructure](http://content.research.neustar.biz/blog/hll.html) .

HyperLogLog 외에도 Redis는 다른 확률적 데이터 구조를 제공하며, 해당 공식 문서 주소는 <https://redis.io/docs/data-types/probabilistic/> 입니다.

### 자주 쓰는 명령어

HyperLogLog 관련 명령어는 매우 적으며, 가장 자주 쓰는 것은 3개뿐입니다.

| 명령어                                    | 설명                                                                             |
| ----------------------------------------- | -------------------------------------------------------------------------------- |
| PFADD key element1 element2 ...           | 하나 이상의 요소를 HyperLogLog에 추가                                            |
| PFCOUNT key1 key2                         | 하나 이상의 HyperLogLog의 고유 카운트를 조회                                     |
| PFMERGE destkey sourcekey1 sourcekey2 ... | 여러 HyperLogLog를 destkey로 병합합니다. destkey는 여러 소스를 결합해 해당 고유 카운트를 계산합니다. |

**HyperLogLog 기본 조작 예시**:

```bash
> PFADD hll foo bar zap
(integer) 1
> PFADD hll zap zap zap
(integer) 0
> PFADD hll foo bar
(integer) 0
> PFCOUNT hll
(integer) 3
> PFADD some-other-hll 1 2 3
(integer) 1
> PFCOUNT hll some-other-hll
(integer) 6
> PFMERGE desthll hll some-other-hll
"OK"
> PFCOUNT desthll
(integer) 6
```

### 활용 시나리오

**규모가 매우 큰(백만, 천만 단위 이상) 카운팅 경우**

- 예시: 인기 웹사이트의 일/주/월 방문 IP 수 집계, 인기 게시글의 UV 집계.
- 관련 명령어: `PFADD`, `PFCOUNT` .

## Geospatial(지리 위치)

### 소개

Geospatial index(지리 공간 인덱스, 줄여서 GEO)는 주로 지리 위치 정보를 저장하는 데 쓰이며, Sorted Set을 기반으로 구현됩니다.

GEO를 이용하면 두 위치 사이의 거리 계산, 지정한 위치 주변의 요소 조회 같은 기능을 쉽게 구현할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220720194359494.png)

### 자주 쓰는 명령어

| 명령어                                           | 설명                                                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| GEOADD key longitude1 latitude1 member1 ...      | 하나 이상의 요소에 대응하는 위도·경도 정보를 GEO에 추가                                              |
| GEOPOS key member1 member2 ...                   | 주어진 요소의 위도·경도 정보를 반환                                                                  |
| GEODIST key member1 member2 M/KM/FT/MI           | 주어진 두 요소 사이의 거리를 반환                                                                    |
| GEORADIUS key longitude latitude radius distance | 지정한 위치 주변 distance 범위 안의 다른 요소를 조회하며, ASC(가까운 순), DESC(먼 순), Count(개수) 등의 매개변수를 지원 |
| GEORADIUSBYMEMBER key member radius distance     | GEORADIUS 명령어와 비슷하지만, 기준 중심점이 GEO 안의 요소라는 점이 다릅니다                         |

**기본 조작**:

```bash
> GEOADD personLocation 116.33 39.89 user1 116.34 39.90 user2 116.35 39.88 user3
3
> GEOPOS personLocation user1
116.3299986720085144
39.89000061669732844
> GEODIST personLocation user1 user2 km
1.4018
```

Redis 시각화 도구로 `personLocation`을 확인해 보면, 예상대로 내부는 Sorted Set입니다.

GEO에 저장된 지리 위치 정보의 위도·경도 데이터는 GeoHash 알고리즘을 통해 하나의 정수로 변환되고, 이 정수가 Sorted Set의 score(가중치 매개변수)로 사용됩니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220721201545147.png)

**지정한 위치 범위 안의 다른 요소 조회하기**:

```bash
> GEORADIUS personLocation 116.33 39.87 3 km
user3
user1
> GEORADIUS personLocation 116.33 39.87 2 km
> GEORADIUS personLocation 116.33 39.87 5 km
user3
user1
user2
> GEORADIUSBYMEMBER personLocation user1 5 km
user3
user1
user2
> GEORADIUSBYMEMBER personLocation user1 2 km
user1
user2
```

`GEORADIUS` 명령어의 내부 원리 분석은 알리바바의 이 글을 참고하세요: [Redis는 도대체 '주변 사람 찾기' 기능을 어떻게 구현할까?](https://juejin.cn/post/6844903966061363207) (중국어 글).

**요소 제거하기**:

GEO의 내부는 Sorted Set이므로, GEO에 Sorted Set 관련 명령어를 사용할 수 있습니다.

```bash
> ZREM personLocation user1
1
> ZRANGE personLocation 0 -1
user3
user2
> ZSCORE personLocation user2
4069879562983946
```

### 활용 시나리오

**지리 공간 데이터를 관리하고 사용해야 하는 경우**

- 예시: 주변 사람 찾기.
- 관련 명령어: `GEOADD`, `GEORADIUS`, `GEORADIUSBYMEMBER` .

## 정리

| 데이터 타입      | 설명                                                                                                                                                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bitmap           | Bitmap은 이진 숫자(0과 1)를 저장하는 배열로 볼 수 있으며, 배열 각 요소의 인덱스를 offset(오프셋)이라고 부릅니다. Bitmap을 사용하면 어떤 요소에 대응하는 값이나 상태를 bit 하나로 표현할 수 있고, key가 곧 해당 요소 자체가 됩니다. 8개의 bit가 1개의 byte를 이루므로 Bitmap 자체가 저장 공간을 크게 절약해 줍니다. |
| HyperLogLog      | Redis가 제공하는 HyperLogLog는 차지하는 공간이 아주 작아서, 12k의 공간만으로 `2^64`개에 가까운 서로 다른 요소를 저장할 수 있습니다. 다만 HyperLogLog의 카운팅 결과는 정확한 값이 아니라 어느 정도 오차가 있습니다(표준 오차는 `0.81%`).                                  |
| Geospatial index | Geospatial index(지리 공간 인덱스, 줄여서 GEO)는 주로 지리 위치 정보를 저장하는 데 쓰이며, Sorted Set을 기반으로 구현됩니다.                                                                                                                                          |

## 참고

- Redis Data Structures: <https://redis.com/redis-enterprise/data-structures/> .
- 《Redis 딥 다이브: 핵심 원리와 응용 실천》 1.6 사량발천근 - HyperLogLog (중국어 도서)
- 블룸 필터, 비트맵, HyperLogLog (중국어 글): <https://hogwartsrico.github.io/2020/06/08/BloomFilter-HyperLogLog-BitMap/index.html>
