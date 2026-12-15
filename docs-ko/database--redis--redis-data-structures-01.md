---
title: Redis 5가지 기본 데이터 타입 상세 설명
description: Redis의 다섯 가지 기본 데이터 타입인 String, List, Set, Hash, Zset의 사용법과 활용 시나리오를 상세히 설명하고, SDS, 스킵 리스트, 압축 리스트 등 내부 데이터 구조의 구현 원리를 깊이 있게 분석합니다.
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis 데이터 타입,String,List,Set,Hash,Zset,SDS,스킵 리스트,압축 리스트,Redis 명령어
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-data-structures-01.md

Redis에는 5가지 기본 데이터 타입이 있습니다. String(문자열), List(리스트), Set(집합), Hash(해시), Zset(정렬된 집합)입니다.

이 5가지 데이터 타입은 사용자에게 직접 제공되는 데이터 저장 형태이며, 내부 구현은 주로 다음 8가지 데이터 구조에 의존합니다. 단순 동적 문자열(SDS), LinkedList(이중 연결 리스트), Dict(해시 테이블/딕셔너리), SkipList(스킵 리스트), Intset(정수 집합), ZipList(압축 리스트), QuickList(퀵 리스트)입니다.

Redis의 5가지 기본 데이터 타입과 대응하는 내부 데이터 구조 구현은 다음 표와 같습니다.

| String | List                         | Hash          | Set          | Zset              |
| :----- | :--------------------------- | :------------ | :----------- | :---------------- |
| SDS    | LinkedList/ZipList/QuickList | Dict、ZipList | Dict、Intset | ZipList、SkipList |

Redis 3.2 이전에는 List의 내부 구현이 LinkedList 또는 ZipList였습니다. Redis 3.2부터는 LinkedList와 ZipList를 결합한 QuickList가 도입되어 List의 내부 구현이 QuickList로 바뀌었습니다. Redis 7.0부터는 ZipList가 ListPack으로 대체되었습니다.

Redis 데이터 타입/구조에 대한 아주 자세한 소개는 Redis 공식 사이트에서 찾을 수 있습니다.

- [Redis Data Structures](https://redis.com/redis-enterprise/data-structures/)
- [Redis Data types tutorial](https://redis.io/docs/manual/data-types/data-types-tutorial/)

앞으로 Redis의 새 버전이 나오면 새로운 데이터 구조가 등장할 수도 있습니다. Redis 공식 사이트의 해당 소개를 찾아보면 언제나 가장 믿을 만한 정보를 얻을 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220720181630203.png)

## String(문자열)

### 소개

String은 Redis에서 가장 단순하면서도 가장 많이 쓰이는 데이터 타입입니다.

String은 바이너리 안전(binary-safe)한 데이터 타입으로, 문자열, 정수, 부동소수점 수, 이미지(이미지의 base64 인코딩 또는 디코딩 결과, 혹은 이미지 경로), 직렬화된 객체 등 어떤 타입의 데이터든 저장할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719124403897.png)

Redis는 C 언어로 작성되었지만 C의 문자열 표현을 사용하지 않고, 자체적으로 **단순 동적 문자열**(Simple Dynamic String, **SDS**)이라는 구조를 만들어 사용합니다. C의 기본 문자열과 비교하면 Redis의 SDS는 텍스트 데이터뿐 아니라 바이너리 데이터도 저장할 수 있고, 문자열 길이를 구하는 시간 복잡도가 O(1)입니다(C 문자열은 O(N)). 이 밖에 Redis SDS의 API는 안전해서 버퍼 오버플로를 일으키지 않습니다.

### 자주 쓰는 명령어

| 명령어                          | 설명                             |
| ------------------------------- | -------------------------------- |
| SET key value                   | 지정한 key의 값을 설정           |
| SETNX key value                 | key가 존재하지 않을 때만 key의 값을 설정 |
| GET key                         | 지정한 key의 값을 조회           |
| MSET key1 value1 key2 value2 …… | 하나 이상의 지정한 key의 값을 설정 |
| MGET key1 key2 ...              | 하나 이상의 지정한 key의 값을 조회 |
| STRLEN key                      | key에 저장된 문자열 값의 길이를 반환 |
| INCR key                        | key에 저장된 숫자 값을 1 증가    |
| DECR key                        | key에 저장된 숫자 값을 1 감소    |
| EXISTS key                      | 지정한 key가 존재하는지 확인     |
| DEL key (공통)                  | 지정한 key를 삭제                |
| EXPIRE key seconds (공통)       | 지정한 key에 만료 시간을 설정    |

Redis String 명령어 전체와 자세한 사용 가이드는 Redis 공식 사이트의 해당 소개를 참고하세요: <https://redis.io/commands/?group=string> .

**기본 조작**:

```bash
> SET key value
OK
> GET key
"value"
> EXISTS key
(integer) 1
> STRLEN key
(integer) 5
> DEL key
(integer) 1
> GET key
(nil)
```

**일괄 설정**:

```bash
> MSET key1 value1 key2 value2
OK
> MGET key1 key2 # 여러 key에 대응하는 value를 일괄 조회
1) "value1"
2) "value2"
```

**카운터 (문자열의 내용이 정수일 때 사용할 수 있습니다):**

```bash
> SET number 1
OK
> INCR number # key에 저장된 숫자 값을 1 증가
(integer) 2
> GET number
"2"
> DECR number # key에 저장된 숫자 값을 1 감소
(integer) 1
> GET number
"1"
```

**만료 시간 설정 (기본값은 만료 없음)**:

```bash
> EXPIRE key 60
(integer) 1
> SETEX key 60 value # 값을 설정하면서 만료 시간도 설정
OK
> TTL key
(integer) 56
```

### 활용 시나리오

**일반적인 데이터를 저장해야 하는 경우**

- 예시: Session, Token, 이미지 주소, 직렬화된 객체 캐싱(Hash로 저장하는 것보다 메모리를 더 절약할 수 있습니다).
- 관련 명령어: `SET`, `GET`.

**카운팅이 필요한 경우**

- 예시: 사용자의 단위 시간당 요청 수(간단한 Rate Limiting에 활용 가능), 페이지의 단위 시간당 방문 수.
- 관련 명령어: `SET`, `GET`, `INCR`, `DECR` .

**분산 락**

`SETNX key value` 명령어를 이용하면 가장 단순한 분산 락을 구현할 수 있습니다(몇 가지 결함이 있어 보통 이런 방식으로 분산 락을 구현하는 것은 권장하지 않습니다).

## List(리스트)

### 소개

Redis의 List는 사실 연결 리스트 데이터 구조의 구현입니다. 저는 [선형 데이터 구조: 배열, 연결 리스트, 스택, 큐](https://javaguide.cn/cs-basics/data-structure/linear-data-structure.html) 글에서 연결 리스트라는 데이터 구조를 자세히 소개했으므로, 여기서는 더 설명하지 않겠습니다.

많은 고급 프로그래밍 언어는 Java의 `LinkedList`처럼 연결 리스트 구현을 내장하고 있지만, C 언어에는 연결 리스트 구현이 없습니다. 그래서 Redis는 자체 연결 리스트 데이터 구조를 구현했습니다. Redis의 List는 **이중 연결 리스트**로 구현되어 있어 역방향 탐색과 순회를 지원하므로 조작하기 더 편하지만, 그만큼 메모리 오버헤드가 일부 추가됩니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719124413287.png)

### 자주 쓰는 명령어

| 명령어                      | 설명                                       |
| --------------------------- | ------------------------------------------ |
| RPUSH key value1 value2 ... | 지정한 리스트의 꼬리(오른쪽)에 하나 이상의 요소를 추가 |
| LPUSH key value1 value2 ... | 지정한 리스트의 머리(왼쪽)에 하나 이상의 요소를 추가 |
| LSET key index value        | 지정한 리스트의 index 위치 값을 value로 설정 |
| LPOP key                    | 지정한 리스트의 첫 번째 요소(맨 왼쪽)를 제거하고 반환 |
| RPOP key                    | 지정한 리스트의 마지막 요소(맨 오른쪽)를 제거하고 반환 |
| LLEN key                    | 리스트의 요소 개수를 조회                  |
| LRANGE key start end        | 리스트에서 start와 end 사이의 요소를 조회  |

Redis List 명령어 전체와 자세한 사용 가이드는 Redis 공식 사이트의 해당 소개를 참고하세요: <https://redis.io/commands/?group=list> .

**`RPUSH/LPOP` 또는 `LPUSH/RPOP`으로 큐 구현하기**:

```bash
> RPUSH myList value1
(integer) 1
> RPUSH myList value2 value3
(integer) 3
> LPOP myList
"value1"
> LRANGE myList 0 1
1) "value2"
2) "value3"
> LRANGE myList 0 -1
1) "value2"
2) "value3"
```

**`RPUSH/RPOP` 또는 `LPUSH/LPOP`으로 스택 구현하기**:

```bash
> RPUSH myList2 value1 value2 value3
(integer) 3
> RPOP myList2 # list의 맨 오른쪽 요소를 꺼냄
"value3"
```

`RPUSH`, `LPOP`, `LPUSH`, `RPOP` 명령어를 이해하기 쉽도록 그림을 하나 그려 두었습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/redis-list.png)

**`LRANGE`로 해당 인덱스 범위의 리스트 요소 조회하기**:

```bash
> RPUSH myList value1 value2 value3
(integer) 3
> LRANGE myList 0 1
1) "value1"
2) "value2"
> LRANGE myList 0 -1
1) "value1"
2) "value2"
3) "value3"
```

`LRANGE` 명령어를 사용하면 List를 기반으로 페이징 조회를 구현할 수 있으며, 성능이 매우 좋습니다!

**`LLEN`으로 리스트 길이 조회하기**:

```bash
> LLEN myList
(integer) 3
```

### 활용 시나리오

**피드(정보 스트림) 표시**

- 예시: 최신 글, 최신 소식.
- 관련 명령어: `LPUSH`, `LRANGE`.

**메시지 큐**

`List`로 메시지 큐를 만들 수는 있지만, 기능이 지나치게 단순하고 결함이 많아서 이렇게 하는 것은 권장하지 않습니다.

상대적으로는 Redis 5.0에서 새로 추가된 데이터 구조인 `Stream`이 메시지 큐에 더 적합하지만, 기능은 여전히 매우 빈약합니다. 전문 메시지 큐와 비교하면 메시지 유실과 적체 문제를 해결하기 어렵다는 등 부족한 점이 많습니다.

## Hash(해시)

### 소개

Redis의 Hash는 String 타입의 field-value(키-값 쌍) 매핑 테이블로, 객체를 저장하는 데 특히 적합합니다. 이후 작업할 때 이 객체의 일부 필드 값만 직접 수정할 수 있습니다.

Hash는 JDK 1.8 이전의 `HashMap`과 비슷하며 내부 구현도 거의 같습니다(배열 + 연결 리스트). 다만 Redis의 Hash는 더 많은 최적화가 적용되어 있습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719124421703.png)

### 자주 쓰는 명령어

| 명령어                                    | 설명                                                     |
| ----------------------------------------- | -------------------------------------------------------- |
| HSET key field value                      | 지정한 해시 테이블의 지정한 필드 값을 설정               |
| HSETNX key field value                    | 지정한 필드가 존재하지 않을 때만 해당 필드 값을 설정     |
| HMSET key field1 value1 field2 value2 ... | 하나 이상의 field-value(필드-값) 쌍을 지정한 해시 테이블에 동시에 설정 |
| HGET key field                            | 지정한 해시 테이블에서 지정한 필드의 값을 조회           |
| HMGET key field1 field2 ...               | 지정한 해시 테이블에서 하나 이상의 지정한 필드 값을 조회 |
| HGETALL key                               | 지정한 해시 테이블의 모든 키-값 쌍을 조회                |
| HEXISTS key field                         | 지정한 해시 테이블에 지정한 필드가 존재하는지 확인       |
| HDEL key field1 field2 ...                | 하나 이상의 해시 테이블 필드를 삭제                      |
| HLEN key                                  | 지정한 해시 테이블의 필드 개수를 조회                    |
| HINCRBY key field increment               | 지정한 해시의 지정한 필드에 연산을 수행 (양수는 덧셈, 음수는 뺄셈) |

Redis Hash 명령어 전체와 자세한 사용 가이드는 Redis 공식 사이트의 해당 소개를 참고하세요: <https://redis.io/commands/?group=hash> .

**객체 데이터 저장 흉내 내기**:

```bash
> HMSET userInfoKey name "guide" description "dev" age 24
OK
> HEXISTS userInfoKey name # key에 대응하는 value 안에 지정한 필드가 존재하는지 확인
(integer) 1
> HGET userInfoKey name # 해시 테이블에 저장된 지정한 필드의 값을 조회
"guide"
> HGET userInfoKey age
"24"
> HGETALL userInfoKey # 해시 테이블에서 지정한 key의 모든 필드와 값을 조회
1) "name"
2) "guide"
3) "description"
4) "dev"
5) "age"
6) "24"
> HSET userInfoKey name "GuideGeGe"
> HGET userInfoKey name
"GuideGeGe"
> HINCRBY userInfoKey age 2
(integer) 26
```

### 활용 시나리오

**객체 데이터를 저장하는 경우**

- 예시: 사용자 정보, 상품 정보, 게시글 정보, 장바구니 정보.
- 관련 명령어: `HSET`(단일 필드 값 설정), `HMSET`(여러 필드 값 설정), `HGET`(단일 필드 값 조회), `HMGET`(여러 필드 값 조회).

## Set(집합)

### 소개

Redis의 Set 타입은 순서가 없는 집합으로, 집합 안의 요소에는 앞뒤 순서가 없고 모두 유일합니다. Java의 `HashSet`과 비슷합니다. 목록 데이터를 저장하면서 중복 데이터가 생기지 않게 하고 싶을 때 Set은 좋은 선택이며, 어떤 요소가 Set 안에 있는지 판단하는 중요한 인터페이스를 Set이 제공한다는 점도 List에는 없는 장점입니다.

Set을 기반으로 교집합, 합집합, 차집합 연산을 쉽게 구현할 수 있습니다. 예를 들어 한 사용자가 팔로우하는 사람을 모두 하나의 집합에, 그 사용자의 팔로워를 모두 다른 집합에 저장할 수 있습니다. 그러면 Set으로 공통 팔로우, 공통 팔로워, 공통 관심사 같은 기능을 아주 편하게 구현할 수 있습니다. 이 과정이 바로 교집합을 구하는 과정입니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719124430264.png)

### 자주 쓰는 명령어

| 명령어                                | 설명                                      |
| ------------------------------------- | ----------------------------------------- |
| SADD key member1 member2 ...          | 지정한 집합에 하나 이상의 요소를 추가     |
| SMEMBERS key                          | 지정한 집합의 모든 요소를 조회            |
| SCARD key                             | 지정한 집합의 요소 개수를 조회            |
| SISMEMBER key member                  | 지정한 요소가 지정한 집합에 있는지 확인   |
| SINTER key1 key2 ...                  | 주어진 모든 집합의 교집합을 조회          |
| SINTERSTORE destination key1 key2 ... | 주어진 모든 집합의 교집합을 destination에 저장 |
| SUNION key1 key2 ...                  | 주어진 모든 집합의 합집합을 조회          |
| SUNIONSTORE destination key1 key2 ... | 주어진 모든 집합의 합집합을 destination에 저장 |
| SDIFF key1 key2 ...                   | 주어진 모든 집합의 차집합을 조회          |
| SDIFFSTORE destination key1 key2 ...  | 주어진 모든 집합의 차집합을 destination에 저장 |
| SPOP key count                        | 지정한 집합에서 하나 이상의 요소를 무작위로 제거하고 반환 |
| SRANDMEMBER key count                 | 지정한 집합에서 지정한 개수의 요소를 무작위로 조회 |

Redis Set 명령어 전체와 자세한 사용 가이드는 Redis 공식 사이트의 해당 소개를 참고하세요: <https://redis.io/commands/?group=set> .

**기본 조작**:

```bash
> SADD mySet value1 value2
(integer) 2
> SADD mySet value1 # 중복 요소는 허용되지 않으므로 추가 실패
(integer) 0
> SMEMBERS mySet
1) "value1"
2) "value2"
> SCARD mySet
(integer) 2
> SISMEMBER mySet value1
(integer) 1
> SADD mySet2 value2 value3
(integer) 2
```

- `mySet` : `value1`, `value2` .
- `mySet2`: `value2`, `value3` .

**교집합 구하기**:

```bash
> SINTERSTORE mySet3 mySet mySet2
(integer) 1
> SMEMBERS mySet3
1) "value2"
```

**합집합 구하기**:

```bash
> SUNION mySet mySet2
1) "value3"
2) "value2"
3) "value1"
```

**차집합 구하기**:

```bash
> SDIFF mySet mySet2 # 차집합은 mySet에는 속하지만 A에는 속하지 않는 모든 요소로 이루어진 집합
1) "value1"
```

### 활용 시나리오

**저장할 데이터가 중복되면 안 되는 경우**

- 예시: 웹사이트 UV 집계(데이터 양이 매우 큰 경우에는 `HyperLogLog`가 더 적합합니다), 게시글 좋아요, 소식 좋아요 등.
- 관련 명령어: `SCARD`(집합의 요소 개수 조회) .

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719073733851.png)

**여러 데이터 소스의 교집합, 합집합, 차집합을 구해야 하는 경우**

- 예시: 공통 친구(교집합), 공통 팔로워(교집합), 공통 팔로우(교집합), 친구 추천(차집합), 음악 추천(차집합), 구독 계정 추천(차집합 + 교집합) 등.
- 관련 명령어: `SINTER`(교집합), `SINTERSTORE`(교집합), `SUNION`(합집합), `SUNIONSTORE`(합집합), `SDIFF`(차집합), `SDIFFSTORE`(차집합).

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719074543513.png)

**데이터 소스에서 요소를 무작위로 가져와야 하는 경우**

- 예시: 경품 추첨 시스템, 무작위 호명 등.
- 관련 명령어: `SPOP`(집합에서 요소를 무작위로 가져오면서 제거하므로 중복 당첨을 허용하지 않는 경우에 적합), `SRANDMEMBER`(집합에서 요소를 무작위로 가져오므로 중복 당첨을 허용하는 경우에 적합).

## Sorted Set(정렬된 집합)

### 소개

Sorted Set은 Set과 비슷하지만, Set과 달리 가중치 매개변수인 `score`가 추가되어 집합의 요소를 `score` 기준으로 정렬할 수 있고, `score`의 범위로 요소 목록을 가져올 수도 있습니다. Java의 `HashMap`과 `TreeSet`을 합쳐 놓은 것과 비슷합니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719124437791.png)

### 자주 쓰는 명령어

| 명령어                                        | 설명                                                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| ZADD key score1 member1 score2 member2 ...    | 지정한 정렬된 집합에 하나 이상의 요소를 추가                                                                  |
| ZCARD KEY                                     | 지정한 정렬된 집합의 요소 개수를 조회                                                                         |
| ZSCORE key member                             | 지정한 정렬된 집합에서 지정한 요소의 score 값을 조회                                                          |
| ZINTERSTORE destination numkeys key1 key2 ... | 주어진 모든 정렬된 집합의 교집합을 destination에 저장하며, 같은 요소의 score 값에 대해 SUM 집계를 수행합니다. numkeys는 집합의 개수 |
| ZUNIONSTORE destination numkeys key1 key2 ... | 합집합을 구하며, 나머지는 ZINTERSTORE와 비슷                                                                  |
| ZDIFFSTORE destination numkeys key1 key2 ...  | 차집합을 구하며, 나머지는 ZINTERSTORE와 비슷                                                                  |
| ZRANGE key start end                          | 지정한 정렬된 집합에서 start와 end 사이의 요소를 조회 (score 낮은 순)                                         |
| ZREVRANGE key start end                       | 지정한 정렬된 집합에서 start와 end 사이의 요소를 조회 (score 높은 순)                                         |
| ZREVRANK key member                           | 지정한 정렬된 집합에서 지정한 요소의 순위를 조회 (score 큰 순으로 정렬)                                       |

Redis Sorted Set 명령어 전체와 자세한 사용 가이드는 Redis 공식 사이트의 해당 소개를 참고하세요: <https://redis.io/commands/?group=sorted-set> .

**기본 조작**:

```bash
> ZADD myZset 2.0 value1 1.0 value2
(integer) 2
> ZCARD myZset
2
> ZSCORE myZset value1
2.0
> ZRANGE myZset 0 1
1) "value2"
2) "value1"
> ZREVRANGE myZset 0 1
1) "value1"
2) "value2"
> ZADD myZset2 4.0 value2 3.0 value3
(integer) 2

```

- `myZset` : `value1`(2.0), `value2`(1.0) .
- `myZset2`: `value2` (4.0), `value3`(3.0) .

**지정한 요소의 순위 조회하기**:

```bash
> ZREVRANK myZset value1
0
> ZREVRANK myZset value2
1
```

**교집합 구하기**:

```bash
> ZINTERSTORE myZset3 2 myZset myZset2
1
> ZRANGE myZset3 0 1 WITHSCORES
value2
5
```

**합집합 구하기**:

```bash
> ZUNIONSTORE myZset4 2 myZset myZset2
3
> ZRANGE myZset4 0 2 WITHSCORES
value1
2
value3
3
value2
5
```

**차집합 구하기**:

```bash
> ZDIFF 2 myZset myZset2 WITHSCORES
value1
2
```

### 활용 시나리오

**데이터 소스의 요소를 어떤 가중치 기준으로 정렬해서 가져와야 하는 경우**

- 예시: 각종 랭킹. 예를 들어 라이브 방송에서 선물을 보낸 순위, SNS 모멘트의 걸음 수 랭킹, 왕자영요(Honor of Kings)의 티어 랭킹, 화제 인기 순위 등.
- 관련 명령어: `ZRANGE`(오름차순 정렬), `ZREVRANGE`(내림차순 정렬), `ZREVRANK`(지정한 요소의 순위).

![](https://oss.javaguide.cn/github/javaguide/database/redis/2021060714195385.png)

![](https://oss.javaguide.cn/github/javaguide/database/redis/image-20220719071115140.png)

**저장할 데이터에 우선순위나 중요도가 있는 경우** 예를 들어 우선순위 작업 큐.

- 예시: 우선순위 작업 큐.
- 관련 명령어: `ZRANGE`(오름차순 정렬), `ZREVRANGE`(내림차순 정렬), `ZREVRANK`(지정한 요소의 순위).

## 정리

| 데이터 타입 | 설명                                                                                                                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| String   | 바이너리 안전한 데이터 타입으로, 문자열, 정수, 부동소수점 수, 이미지(이미지의 base64 인코딩 또는 디코딩 결과, 혹은 이미지 경로), 직렬화된 객체 등 어떤 타입의 데이터든 저장할 수 있습니다.        |
| List     | Redis의 List는 이중 연결 리스트로 구현되어 있어 역방향 탐색과 순회를 지원하므로 조작하기 더 편하지만, 그만큼 메모리 오버헤드가 일부 추가됩니다.                                                  |
| Hash     | String 타입의 field-value(키-값 쌍) 매핑 테이블로, 객체를 저장하는 데 특히 적합합니다. 이후 작업할 때 이 객체의 일부 필드 값만 직접 수정할 수 있습니다.                                          |
| Set      | 순서가 없는 집합으로, 집합 안의 요소에는 앞뒤 순서가 없고 모두 유일합니다. Java의 `HashSet`과 비슷합니다.                                                                                      |
| Zset     | Set과 달리 Sorted Set에는 가중치 매개변수 `score`가 추가되어 집합의 요소를 `score` 기준으로 정렬할 수 있고, `score`의 범위로 요소 목록을 가져올 수도 있습니다. Java의 `HashMap`과 `TreeSet`을 합쳐 놓은 것과 비슷합니다. |

## 데이터 구조 더 읽어보기

Redis 데이터 타입 뒤에서는 기초 데이터 구조가 많이 사용됩니다. 면접 관점에서 내부 구조를 보강하고 싶다면 다음 글들을 함께 보세요.

- [선형 데이터 구조 상세 설명](cs-basics--data-structure--linear-data-structure.md): List, 큐, 연결 리스트의 관계를 이해합니다.
- [해시 테이블 면접 문제 정리](cs-basics--data-structure--hash-table.md): Hash, Set 같은 구조의 조회와 충돌 처리를 이해합니다.
- [스킵 리스트 면접 문제 정리](cs-basics--data-structure--skip-list.md): Sorted Set의 범위 조회와 순위 기능 뒤에 있는 구조적 트레이드오프를 이해합니다.

## 참고

- Redis Data Structures: <https://redis.com/redis-enterprise/data-structures/> .
- Redis Commands: <https://redis.io/commands/> .
- Redis Data types tutorial: <https://redis.io/docs/manual/data-types/data-types-tutorial/> .
- Redis에서 객체 정보를 저장할 때 Hash를 쓸까, String을 쓸까 (중국어 글): <https://segmentfault.com/a/1190000040032006>
