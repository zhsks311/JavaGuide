---
title: 블룸 필터 상세 설명 (원리, 구현, 활용 시나리오)
description: Bloom Filter의 원리와 오탐 특성을 분석하고, 해시와 비트 배열을 이용한 구현을 다룹니다. 대용량 데이터 중복 제거와 캐시 관통 방어에 적합합니다.
category: 컴퓨터 기초
tag:
  - 데이터 구조
head:
  - - meta
    - name: keywords
      content: 블룸 필터,Bloom Filter,오탐률,해시 함수,비트 배열,중복 제거,캐시 관통
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/data-structure/bloom-filter.md

# 블룸 필터

블룸 필터는 직접 써 본 적이 없더라도 이름은 들어 보셨을 것입니다.

블룸 필터는 주로 대용량 데이터의 존재 여부 판단 문제를 해결하기 위한 것입니다. 대용량 데이터 중에서 특정 데이터가 존재하는지 판단하되 약간의 오차를 허용할 수 있는 시나리오(예: 캐시 관통, 대용량 데이터 중복 제거)에 매우 적합합니다.

문서 내용 개요:

1. 블룸 필터란 무엇인가?
2. 블룸 필터의 원리.
3. 블룸 필터 활용 시나리오.
4. Java 프로그래밍으로 블룸 필터를 직접 구현하기.
5. Google이 오픈소스로 공개한 Guava에 내장된 블룸 필터 사용하기.
6. Redis의 블룸 필터.

## 블룸 필터란 무엇인가?

먼저 블룸 필터의 개념을 알아야 합니다.

블룸 필터(Bloom Filter, BF)는 Bloom이라는 사람이 1970년에 제안했습니다. 이진 벡터(또는 비트 배열)와 일련의 무작위 매핑 함수(해시 함수) 두 부분으로 구성된 데이터 구조라고 볼 수 있습니다. 평소 자주 쓰는 List, Map, Set 같은 데이터 구조에 비해 공간을 적게 차지하고 효율도 높지만, 단점은 반환하는 결과가 정확하지 않고 확률적이라는 점입니다. 이론적으로는 집합에 추가하는 요소가 많을수록 오탐(false positive) 가능성이 커집니다. 또한 블룸 필터에 저장된 데이터는 삭제하기 어렵습니다.

Bloom Filter는 큰 bit 배열 하나로 모든 데이터를 저장하며, 배열의 각 요소는 1 bit만 차지하고 0 또는 1(false 또는 true를 의미)만 될 수 있습니다. 이것이 Bloom Filter가 메모리를 절약하는 핵심입니다. 이렇게 계산하면 요소 100만 개짜리 비트 배열을 할당해도 1000000 Bit / 8 = 125000 Byte = 125000 / 1024 KB ≈ 122 KB의 공간만 차지합니다.

![블룸 필터가 사용하는 비트 배열 구조](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/bloom-filter-bit-table.png)

정리하면, **Bloom이라는 사람이 어떤 요소가 주어진 큰 집합에 속하는지 검색하는 데이터 구조를 제안했습니다. 이 데이터 구조는 효율적이고 성능이 좋지만, 어느 정도의 오식별률이 있고 삭제가 어렵다는 단점이 있습니다. 또한 이론적으로 집합에 추가하는 요소가 많을수록 오탐 가능성이 커집니다.**

## 블룸 필터의 원리

**요소가 블룸 필터에 추가될 때는 다음과 같은 작업을 수행합니다.**

1. 블룸 필터의 해시 함수로 요소 값을 계산해 해시 값을 얻습니다(해시 함수가 몇 개면 해시 값도 그만큼 나옵니다).
2. 얻은 해시 값에 따라 비트 배열에서 해당 인덱스의 값을 1로 설정합니다.

**요소가 블룸 필터에 존재하는지 판단해야 할 때는 다음과 같은 작업을 수행합니다.**

1. 주어진 요소에 대해 같은 해시 계산을 다시 수행합니다.
2. 이 해시 값들에 대응하는 bit를 확인합니다. 1이 아닌 bit가 하나라도 있으면 그 요소는 반드시 삽입된 적이 없습니다. 모두 1이면 그 요소가 삽입되었을 가능성이 있다고만 말할 수 있으며, 여전히 오판이 존재합니다.

Bloom Filter의 간단한 원리도는 다음과 같습니다.

![Bloom Filter의 간단한 원리 도식](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/bloom-filter-simple-schematic-diagram.png)

그림에서 보듯이, 문자열을 블룸 필터에 추가할 때 먼저 여러 해시 함수가 서로 다른 해시 값을 생성하고, 비트 배열의 해당 위치를 1로 설정합니다(비트 배열을 초기화할 때는 모든 위치가 0입니다). 같은 문자열을 다시 조회하면 해당 위치가 모두 1이므로 블룸 필터는 "존재할 가능성이 있음"을 반환합니다. 실제로 존재하는지는 결국 업무 데이터로 확인해야 합니다.

어떤 문자열이 블룸 필터에 있는지 판단하려면 그 문자열에 같은 해시 계산을 다시 수행하기만 하면 됩니다. 대응하는 위치 중 하나라도 0이면 그 요소는 반드시 삽입된 적이 없습니다. 모든 위치가 1이면 그 요소가 삽입되었을 수도 있고, 다른 요소들이 함께 만든 위양성(false positive)일 수도 있습니다.

**서로 다른 문자열이 같은 위치로 해시될 수 있습니다. 이런 경우에는 비트 배열 크기를 적절히 늘리거나 해시 함수를 조정하면 됩니다.**

이상을 종합하면 다음과 같이 말할 수 있습니다. **블룸 필터가 어떤 요소가 존재한다고 하면 낮은 확률로 오판일 수 있습니다. 블룸 필터가 어떤 요소가 없다고 하면 그 요소는 반드시 없습니다.**

## 블룸 필터 활용 시나리오

1. 주어진 데이터의 존재 여부 판단: 예를 들어 방대한 숫자 집합(숫자 집합이 매우 커서 수억 개)에 어떤 숫자가 존재하는지 판단하기, 캐시 관통 방지(요청한 데이터가 유효한지 판단해 캐시를 건너뛰고 곧바로 데이터베이스를 조회하는 일 방지) 등, 이메일 스팸 필터링(이메일 주소가 스팸 목록에 있는지 판단), 블랙리스트 기능(IP 주소나 휴대폰 번호가 블랙리스트에 있는지 판단) 등이 있습니다.
2. 중복 제거: 예를 들어 주어진 웹 사이트를 크롤링할 때 이미 크롤링한 URL 중복 제거, 방대한 QQ 번호/주문 번호 중복 제거 등이 있습니다.

중복 제거 시나리오도 주어진 데이터의 존재 여부 판단을 필요로 하므로, 블룸 필터는 주로 대용량 데이터의 존재 여부 판단 문제를 해결하기 위한 것입니다.

## 코딩 실습

### Java 프로그래밍으로 블룸 필터 직접 구현하기

앞에서 블룸 필터의 원리를 설명했으니, 원리를 알았다면 직접 구현해 볼 수 있습니다.

직접 구현하려면 다음이 필요합니다.

1. 데이터를 저장할 적절한 크기의 비트 배열
2. 서로 다른 해시 함수 몇 개
3. 비트 배열(블룸 필터)에 요소를 추가하는 메서드 구현
4. 주어진 요소가 비트 배열(블룸 필터)에 존재하는지 판단하는 메서드 구현

아래는 제가 꽤 잘 썼다고 생각하는 코드입니다(인터넷에 있는 기존 코드를 참고해 개선했으며 모든 타입의 객체에 사용할 수 있습니다).

```java
import java.util.BitSet;

public class MyBloomFilter {

    /**
     * 비트 배열의 크기
     */
    private static final int DEFAULT_SIZE = 2 << 24;
    /**
     * 이 배열로 서로 다른 해시 함수 6개를 만들 수 있다
     */
    private static final int[] SEEDS = new int[]{3, 13, 46, 71, 91, 134};

    /**
     * 비트 배열. 배열의 요소는 0 또는 1만 될 수 있다
     */
    private BitSet bits = new BitSet(DEFAULT_SIZE);

    /**
     * hash 함수를 포함한 클래스를 담는 배열
     */
    private SimpleHash[] func = new SimpleHash[SEEDS.length];

    /**
     * hash 함수를 포함한 클래스 배열을 여러 개 초기화하며, 각 클래스의 hash 함수는 모두 다르다
     */
    public MyBloomFilter() {
        // 서로 다른 Hash 함수 여러 개를 초기화
        for (int i = 0; i < SEEDS.length; i++) {
            func[i] = new SimpleHash(DEFAULT_SIZE, SEEDS[i]);
        }
    }

    /**
     * 비트 배열에 요소를 추가
     */
    public void add(Object value) {
        for (SimpleHash f : func) {
            bits.set(f.hash(value), true);
        }
    }

    /**
     * 지정한 요소가 비트 배열에 존재하는지 판단
     */
    public boolean contains(Object value) {
        boolean ret = true;
        for (SimpleHash f : func) {
            ret = bits.get(f.hash(value));
            if(!ret)
              return ret;
        }
        return ret;
    }

    /**
     * 정적 내부 클래스. hash 연산에 사용한다!
     */
    public static class SimpleHash {

        private int cap;
        private int seed;

        public SimpleHash(int cap, int seed) {
            this.cap = cap;
            this.seed = seed;
        }

        /**
         * hash 값 계산
         */
        public int hash(Object value) {
            int h;
            return (value == null) ? 0 : Math.abs((cap - 1) & seed * ((h = value.hashCode()) ^ (h >>> 16)));
        }

    }
}
```

테스트:

```java
String value1 = "https://javaguide.cn/";
String value2 = "https://github.com/Snailclimb";
MyBloomFilter filter = new MyBloomFilter();
System.out.println(filter.contains(value1));
System.out.println(filter.contains(value2));
filter.add(value1);
filter.add(value2);
System.out.println(filter.contains(value1));
System.out.println(filter.contains(value2));
```

Output:

```plain
false
false
true
true
```

테스트:

```java
Integer value1 = 13423;
Integer value2 = 22131;
MyBloomFilter filter = new MyBloomFilter();
System.out.println(filter.contains(value1));
System.out.println(filter.contains(value2));
filter.add(value1);
filter.add(value2);
System.out.println(filter.contains(value1));
System.out.println(filter.contains(value2));
```

Output:

```java
false
false
true
true
```

### Google이 오픈소스로 공개한 Guava에 내장된 블룸 필터 사용하기

직접 구현하는 주된 목적은 블룸 필터의 원리를 이해하기 위해서입니다. Guava의 블룸 필터 구현은 꽤 신뢰할 만하므로, 실제 프로젝트에서는 블룸 필터를 직접 구현할 필요가 없습니다.

먼저 프로젝트에 Guava 의존성을 추가해야 합니다. 버전은 프로젝트의 의존성 관리에서 일괄 관리하고, [Guava Releases](https://github.com/google/guava/releases)를 참고해 아직 유지보수되는 버전을 선택하기를 권장합니다.

```xml
<dependency>
    <groupId>com.google.guava</groupId>
    <artifactId>guava</artifactId>
    <version>${guava.version}</version>
</dependency>
```

실제 사용 예는 다음과 같습니다.

정수 1500개를 삽입할 것으로 예상하는 블룸 필터를 만들고 목표 오탐률을 1%(0.01)로 설정했습니다. 여기서 1500은 용량 추정치이며, 도달하는 즉시 무효가 되는 하드 상한이 아닙니다.

```java
// 블룸 필터 객체 생성
BloomFilter<Integer> filter = BloomFilter.create(
    Funnels.integerFunnel(),
    1500,
    0.01);
// 지정한 요소가 존재하는지 판단
System.out.println(filter.mightContain(1));
System.out.println(filter.mightContain(2));
// 블룸 필터에 요소 추가
filter.put(1);
filter.put(2);
System.out.println(filter.mightContain(1));
System.out.println(filter.mightContain(2));
```

이 예제에서 `mightContain()`이 `false`를 반환하면 그 요소가 삽입된 적이 없음이 확실하고, `true`를 반환하면 삽입되었을 가능성이 있다는 뜻일 뿐입니다. 매개변수 `0.01`은 용량 추정치와 구현상의 가정이 성립할 때, 삽입되지 않은 요소를 조회했을 때의 목표 위양성 확률이 약 1%라는 뜻이며, 이로부터 "true가 반환되면 99% 확률로 실제 존재한다"는 결론을 도출해서는 안 됩니다.

**Guava의 블룸 필터는 현재 프로세스 메모리에 저장되며 사용이 간단해 단일 프로세스이거나 노드 간 공유가 필요 없는 시나리오에 적합합니다. 여러 노드가 같은 필터 상태를 공유해야 한다면 RedisBloom 같은 중앙 집중식 방안을 고려할 수 있습니다.**

## Redis의 블룸 필터

### 소개

RedisBloom은 블룸 필터, 쿠쿠 필터(Cuckoo Filter) 같은 확률적 데이터 구조를 제공합니다. Redis 8부터 이 기능들이 Redis Open Source에 포함되어, 예전의 서드파티 `rebloom` 이미지를 따로 설치할 필요가 없습니다. 구체적인 명령어와 클라이언트 지원은 [Redis Bloom Filter 공식 문서](https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/)에서 확인할 수 있습니다.

### Docker로 설치하기

Docker로 Redis 8을 띄워 체험해 볼 수 있습니다. 실제 프로젝트에서는 `latest` 태그에 의존하지 말고 검증된 구체적인 버전을 고정하기를 권장합니다.

```bash
docker run -d --name redis -p 6379:6379 redis:8
docker exec -it redis redis-cli
```

운영 환경의 설치와 버전 선택은 [Redis Open Source 설치 문서](https://redis.io/docs/latest/operate/oss_and_stack/)를 기준으로 하세요.

### 주요 명령어 한눈에 보기

> 참고: key는 블룸 필터의 이름, item은 추가할 요소입니다.

1. `BF.ADD`: 요소를 블룸 필터에 추가하며, 해당 필터가 아직 없으면 생성합니다. 형식: `BF.ADD {key} {item}`.
2. `BF.MADD`: 하나 이상의 요소를 블룸 필터에 추가하며, 아직 없는 필터는 생성합니다. 이 명령은 `BF.ADD`와 동일하게 동작하지만, 여러 입력을 받고 여러 값을 반환할 수 있다는 점이 다릅니다. 형식: `BF.MADD {key} {item} [item ...]`.
3. `BF.EXISTS`: 요소가 블룸 필터에 존재하는지 확인합니다. 형식: `BF.EXISTS {key} {item}`.
4. `BF.MEXISTS`: 하나 이상의 요소가 블룸 필터에 존재하는지 확인합니다. 형식: `BF.MEXISTS {key} {item} [item ...]`.

그 밖에 `BF.RESERVE` 명령은 따로 소개할 필요가 있습니다.

이 명령의 형식은 다음과 같습니다.

`BF.RESERVE {key} {error_rate} {capacity} [EXPANSION expansion]`.

각 매개변수의 구체적인 의미는 다음과 같습니다.

1. key: 블룸 필터의 이름
2. error_rate: 기대하는 오탐률. 이 값은 0과 1 사이여야 합니다. 예를 들어 기대 오탐률이 0.1%(1000건 중 1건)라면 error_rate를 0.001로 설정해야 합니다. 이 숫자가 0에 가까울수록 항목당 메모리 소비가 커지고 연산당 CPU 사용률도 높아집니다.
3. capacity: 삽입할 것으로 예상하는 요소 수. 확장 가능한 필터는 이 용량을 넘으면 하위 필터를 만들며, 조회할 때 더 많은 하위 필터를 확인해야 합니다. `NONSCALING`으로 고정 용량 필터를 만든 경우 계속 삽입하면 실제 오탐률이 설정값보다 높아집니다.

선택 매개변수:

- expansion: 새 하위 필터가 만들어지면 그 크기는 현재 필터 크기에 `expansion`을 곱한 값이 됩니다. 기본 확장 값은 2입니다. 즉, 이후의 각 하위 필터는 이전 하위 필터의 두 배 크기가 됩니다.

### 실제 사용

```shell
127.0.0.1:6379> BF.ADD myFilter java
(integer) 1
127.0.0.1:6379> BF.ADD myFilter javaguide
(integer) 1
127.0.0.1:6379> BF.EXISTS myFilter java
(integer) 1
127.0.0.1:6379> BF.EXISTS myFilter javaguide
(integer) 1
127.0.0.1:6379> BF.EXISTS myFilter github
(integer) 0
```

## 면접 복습 핵심

블룸 필터 면접에서 가장 흔한 4가지 질문은 왜 빠른가, 왜 공간을 절약하는가, 왜 오탐이 발생하는가, 왜 삭제가 어려운가입니다.

| 질문                 | 답변 요점                                             |
| -------------------- | ----------------------------------------------------- |
| 왜 공간을 절약하나?  | 비트 배열과 여러 해시 함수로 집합을 표현하고 원본 요소를 저장하지 않음 |
| 왜 오탐이 생기나?    | 여러 요소가 같은 bit들을 1로 설정할 수 있어, 조회 시 대상이 존재한다고 착각함 |
| 누락 판정(false negative)은 없나? | 표준 블룸 필터는 이미 추가된 요소를 존재하지 않는다고 판단하지 않음 |
| 왜 삭제가 어렵나?    | 한 bit를 여러 요소가 공유할 수 있어 0으로 지우면 다른 요소에 영향을 줌 |

대표적인 실무 시나리오:

- 캐시 관통: 먼저 블룸 필터로 key가 존재할 가능성이 있는지 판단하고, 존재하지 않으면 데이터베이스를 조회하지 않습니다.
- 대규모 중복 제거: 예를 들어 URL 중복 제거, 블랙리스트 필터링, 추천 시스템의 읽은 항목 필터링.
- 분산 시나리오: 단일 서버에서는 Guava 방식이 간단하지만, 노드 간 공유는 보통 RedisBloom을 고려합니다.

답변할 때는 한계를 먼저 한마디 덧붙이세요. 블룸 필터는 "소량의 오탐은 허용하지만 누락 판정은 받아들일 수 없는" 시나리오에 적합합니다. 비즈니스가 100% 정확한 존재 여부 판단을 요구한다면 블룸 필터만으로는 안 됩니다.

## 자주 나오는 꼬리 질문

- 오탐률은 비트 배열 크기, 해시 함수 개수와 어떤 관계가 있는가?
- 블룸 필터에서 요소를 삭제할 수 있는가?
- 캐시 관통, 캐시 브레이크다운(Cache Breakdown), 캐시 눈사태(Cache Avalanche)는 각각 무엇인가?
- Guava 블룸 필터와 RedisBloom은 어떻게 선택하는가?
- 용량을 잘못 예측하면 어떻게 되는가?
