---
title: Redis는 왜 Skip List로 Sorted Set을 구현할까
description: Redis Sorted Set(Zset)이 왜 Red-Black Tree나 B+Tree가 아니라 Skip List를 선택했는지 깊이 있게 설명합니다. Skip List의 데이터 구조 원리, 시간 복잡도 분석, Redis 소스 코드 구현을 상세히 다룹니다.
category: 데이터베이스
tag:
  - Redis
head:
  - - meta
    - name: keywords
      content: Redis Skip List,SkipList,Sorted Set,Zset,Skip List 원리,균형 트리 비교,Redis 데이터 구조
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-skiplist.md

## 들어가며

최근 몇 년간 Redis 면접에서는 자주 쓰이는 데이터 구조의 내부 설계를 묻는 경우가 많은데, 그중 꽤 흥미로운 질문이 하나 있습니다. “Redis의 Sorted Set은 내부적으로 왜 균형 트리, Red-Black Tree, B+Tree가 아니라 Skip List를 사용할까요?”

이 글은 대기업 면접에서 자주 나오는 이 질문을 출발점으로 삼아 Skip List라는 데이터 구조를 자세히 알아보겠습니다.

Skip List의 다단계 인덱스, 조회 복잡도, 면접 답변 틀만 먼저 빠르게 파악하고 싶다면 [Skip List 면접 문제 정리](cs-basics--data-structure--skip-list.md)를 먼저 본 뒤, 이 글로 돌아와 Redis ZSet의 소스 코드 구현을 살펴보시기 바랍니다.

이 글의 전체 흐름은 아래 그림과 같습니다. 필자는 Sorted Set의 기본 사용법부터 Skip List의 소스 코드 분석과 구현까지 설명하여, Redis Sorted Set의 내부 구현인 Skip List를 더 깊이 이해하고 익히실 수 있도록 하겠습니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005468.png)

## Redis에서 Skip List의 활용

먼저 Redis가 Skip List를 사용하는 데이터 구조인 Sorted Set의 사용법을 알아봐야 합니다. Redis에는 자주 쓰이는 데이터 구조로 **Sorted Set(sorted set, 줄여서 zset)** 이 있습니다. 이름 그대로 순서가 보장되고 원소가 유일한 집합이어서, 랭킹처럼 통계와 정렬이 필요한 시나리오에 자주 사용됩니다.

여기서는 명령줄로 랭킹 기능을 구현해 보겠습니다. 필자가 사용자 3명 **xiaoming**, **xiaohong**, **xiaowang**을 입력했고, 이들의 **score**는 각각 60, 80, 60이며, 최종적으로 점수 기준 내림차순으로 정렬된 것을 볼 수 있습니다.

```bash

127.0.0.1:6379> zadd rankList 60 xiaoming
(integer) 1
127.0.0.1:6379> zadd rankList 80 xiaohong
(integer) 1
127.0.0.1:6379> zadd rankList 60 xiaowang
(integer) 1

# 정렬된 집합에서 지정한 구간의 멤버를 인덱스로 반환하며, 점수가 높은 순서
127.0.0.1:6379> ZREVRANGE rankList 0 100 WITHSCORES
1) "xiaohong"
2) "80"
3) "xiaowang"
4) "60"
5) "xiaoming"
6) "60"
```

이때 `object` 명령으로 zset의 데이터 구조를 확인해 보면, 현재 Sorted Set이 여전히 **ziplist(압축 리스트)** 로 저장되어 있음을 알 수 있습니다.

```bash
127.0.0.1:6379> object encoding rankList
"ziplist"
```

설계자는 Redis의 데이터가 메모리에 저장된다는 점을 고려하여 귀중한 메모리 공간을 아끼기 위해, Sorted Set의 원소가 64바이트 미만이고 개수가 128개 미만일 때는 ziplist를 사용합니다. 이 임계값의 기본값은 아래 두 설정 항목에서 가져온 것입니다.

```bash
zset-max-ziplist-value 64
zset-max-ziplist-entries 128
```

Sorted Set의 원소 중 하나라도 이 두 임계값 중 하나를 넘으면 **skiplist**로 전환됩니다(실제로는 dict+skiplist이며, 지정한 원소를 가져오는 효율을 높이기 위해 딕셔너리도 함께 사용합니다).

64바이트보다 큰 원소를 하나 추가해 보면, Sorted Set의 내부 저장 방식이 skiplist로 바뀌는 것을 볼 수 있습니다.

```bash
127.0.0.1:6379> zadd rankList 90 yigemingzihuichaoguo64zijiedeyonghumingchengyongyuceshitiaobiaodeshijiyunyong
(integer) 1

# 임계값을 넘어 Skip List로 전환됨
127.0.0.1:6379> object encoding rankList
"skiplist"
```

즉 ZSet에는 ziplist와 skiplist라는 두 가지 구현이 있으며, 어느 구조로 저장할지 결정하는 규칙은 다음과 같습니다.

- Sorted Set 객체가 다음 두 조건을 동시에 만족하면 ziplist를 사용합니다.
  1. ZSet에 저장된 키-값 쌍의 개수가 128개 미만입니다.
  2. 각 원소의 길이가 64바이트 미만입니다.
- 위 두 조건을 만족하지 않으면 skiplist를 사용합니다.

## Skip List 직접 구현해 보기

앞의 질문에 더 잘 답하고 Skip List를 더 잘 이해하고 익힐 수 있도록, 간단한 Skip List를 직접 구현하면서 이 데이터 구조를 이해해 보겠습니다.

정렬된 연결 리스트는 추가, 조회, 삭제의 평균 시간 복잡도가 모두 **O(n)**, 즉 선형으로 증가한다는 것은 잘 아실 겁니다. 그래서 노드 수가 일정 규모에 이르면 성능이 매우 나빠집니다. 반면 Skip List는 원래 연결 리스트 위에 다단계 인덱스를 만들고, 이 다단계 인덱스로 검색하고 위치를 찾아 추가/삭제/수정/조회의 시간 복잡도를 **O(log n)** 으로 만든 것이라고 이해하면 됩니다.

다소 추상적으로 들릴 수 있으니 예를 들어 보겠습니다. 아래 그림의 Skip List는 원래 연결 리스트에 1~10이 순서대로 저장되어 있고 2단계 인덱스가 있으며, 각 단계의 인덱스 개수는 아래 단계 원소 개수의 절반입니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005436.png)

원소 6을 조회한다고 가정하면 작동 과정은 다음과 같습니다.

1. 2단계 인덱스에서 시작해 먼저 노드 4에 도착합니다.
2. 4의 후속 노드를 보면 8의 2단계 인덱스이고, 이 값은 6보다 큽니다. 2단계 인덱스의 뒤쪽 인덱스는 모두 6보다 크다는 뜻이므로 더 뒤로 찾을 필요가 없어서 아래 단계로 내려갑니다.
3. 4의 1단계 인덱스에 도착해 후속 노드를 비교하면 6이므로 조회가 끝납니다.

원래의 정렬된 연결 리스트에서는 6번이 필요하지만, Skip List는 다단계 인덱스를 만들어 두 번 만에 대상 원소를 바로 찾았으며, 조회 복잡도가 **O(log n)** 으로 곧바로 최적화되었습니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005524.png)

추가도 같은 원리입니다. 이 Sorted Set에 원소 7을 추가한다고 하면, Skip List를 통해 **원소 7보다 작은 값 중 최댓값**, 즉 아래 그림에서 원소 6의 위치를 찾아 그 뒤에 삽입하고, 원소 6의 인덱스가 새로 삽입된 노드 7을 가리키게 해야 합니다. 작동 과정은 다음과 같습니다.

1. 2단계 인덱스에서 시작해 원소 4의 인덱스를 찾습니다.
2. 인덱스 4의 후속 인덱스가 8이므로 아래 단계로 내려갑니다.
3. 1단계 인덱스에 도착해 보니 인덱스 4의 후속 인덱스는 6이고 삽입할 원소 7보다 작으므로, 포인터를 인덱스 6 위치로 이동합니다.
4. 이어서 6의 후속 노드를 비교하면 인덱스 8이고 원소 7보다 크므로 다시 아래로 내려갑니다.
5. 마지막으로 6의 원래 노드에 도착하면 후속 노드가 7이고 포인터가 더 내려갈 곳이 없습니다. 이로써 원소 6이 삽입할 원소 7보다 작은 값 중 최댓값임을 알 수 있으므로 원소 7을 삽입합니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005480.png)

여기서 또 문제가 생깁니다. 원소 7에 인덱스를 만들어야 할까요? 인덱스는 어느 정도 높이가 적당할까요?

앞에서 말했듯이 이상적인 경우에는 각 단계의 인덱스가 아래 단계 원소 개수의 2분의 1입니다. 전체 원소가 16개라고 가정하면 각 단계 인덱스의 원소 개수는 다음과 같아야 합니다.

```bash
1. 1단계 인덱스:16/2=8
2. 2단계 인덱스:8/2 =4
3. 3단계 인덱스:4/2=2
```

수학적 귀납법으로 정리하면 다음과 같습니다.

```bash
1. 1단계 인덱스:16/2=16/2^1=8
2. 2단계 인덱스:8/2 => 16/2^2 =4
3. 3단계 인덱스:4/2=>16/2^3=2
```

원소 개수를 n이라고 하면, k단계 인덱스의 원소 개수 r을 구하는 공식은 다음과 같습니다.

```bash
r=n/2^k
```

같은 방식으로 인덱스의 최대 높이를 추론해 보겠습니다. 일반적으로 최상위 인덱스의 원소 개수는 2이므로, 전체 원소 개수를 n, 인덱스 높이를 h라고 하고 위 공식에 대입하면 다음과 같습니다.

```bash
2= n/2^h
=> 2*2^h=n
=> 2^(h+1)=n
=> h+1=log2^n
=> h=log2^n -1
```

그런데 Redis는 인메모리 데이터베이스이므로 원소의 최대 개수를 **65536**이라고 가정하고, **65536**을 위 공식에 대입하면 최대 높이가 16임을 알 수 있습니다. 따라서 원소를 추가한 뒤 그 원소에 만드는 인덱스 높이는 16을 넘지 않도록 하는 것을 권장합니다.

각 상위 인덱스가 하위 인덱스의 절반이 되도록 최대한 보장해야 하므로, 높이 생성 알고리즘은 다음과 같이 설계할 수 있습니다.

1. Skip List의 높이 계산은 원래 연결 리스트에서 시작합니다. 즉, 기본적으로 삽입되는 원소의 높이는 1이며, 이는 인덱스 없이 원소 노드만 있다는 뜻입니다.
2. 삽입하는 원소의 노드 인덱스 높이 level을 생성하는 메서드를 설계합니다.
3. 0과 1 사이의 난수를 한 번 생성합니다.
4. 난수가 0.5보다 크면 현재 원소에 1단계 인덱스를 추가합니다. 이렇게 하면 1단계 인덱스가 생성될 확률이 **50%** 가 되고, 이상적인 경우 1단계 인덱스는 원소의 절반에만 생성됩니다.
5. 같은 방식으로 이후 난수 알고리즘의 값이 0.5보다 클 때마다 인덱스 높이에 1을 더하면, 노드에 2단계 인덱스가 생성될 확률은 **25%**, 3단계 인덱스는 **12.5%** ...가 됩니다.

다시 돌아와서, 위에서 7을 삽입한 뒤 난수 알고리즘으로 2를 얻었다고 하면 1단계 인덱스를 만들어 주어야 합니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005505.png)

마지막으로 삭제를 설명하겠습니다. 원소 10을 삭제한다고 하면, 현재 Skip List의 **각 단계**에서 10보다 작은 값 중 최댓값을 찾아야 합니다. 인덱스 실행 단계는 다음과 같습니다.

1. 2단계 인덱스 4의 후속 노드가 8이므로 포인터를 앞으로 이동합니다.
2. 인덱스 8에는 후속 노드가 없으므로 이 단계에는 삭제할 원소가 없고, 포인터는 곧바로 아래로 내려갑니다.
3. 1단계 인덱스 8의 후속 노드가 10이므로, 1단계 인덱스 8은 삭제할 때 자신의 포인터와 1단계 인덱스 10의 연결을 끊고 10을 삭제해야 합니다.
4. 1단계 인덱스에서 위치 확인이 끝나면 포인터는 아래로 내려가고, 후속 노드는 9이므로 포인터를 이동합니다.
5. 9의 후속 노드가 10이므로 마찬가지로 null을 가리키게 하여 10을 삭제합니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005503.png)

### 템플릿 정의

전체적인 아이디어가 잡혔으니 Skip List 구현을 시작할 수 있습니다. 먼저 Skip List의 노드 **Node**를 정의하겠습니다. 위의 시연에서 보았듯이 각 **Node**에는 다음 요소가 들어 있습니다.

1. 저장되는 **value** 값.
2. 후속 노드의 주소.
3. 다단계 인덱스.

**Node**의 후속 노드 주소와 다단계 인덱스가 가리키는 원소 주소를 더 편리하게 통합 관리하기 위해, 필자는 **Node**에 **forwards** 배열을 두어 원래 연결 리스트 노드의 후속 노드와 다단계 인덱스의 후속 노드 지점을 기록하도록 했습니다.

아래 그림을 예로 들면, **forwards** 배열의 길이는 5이고, **인덱스 0**에는 원래 연결 리스트 노드의 후속 노드 주소가 기록되며, 나머지는 아래에서 위로 1단계 인덱스부터 4단계 인덱스까지의 후속 노드 지점을 나타냅니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005347.png)

이렇게 해서 다음과 같은 코드 정의가 나옵니다. 필자는 배열의 길이를 16으로 고정했고(앞에서 추정한 최대 높이 권장값이 16입니다), 기본 **data**는 -1, 노드의 최대 높이 **maxLevel**은 1로 초기화했습니다. 이 **maxLevel**의 값은 원래 연결 리스트에 인덱스를 더한 전체 높이를 뜻한다는 점에 유의하세요.

```java
/**
 * Skip List 인덱스의 최대 높이는 16
 */
private static final int MAX_LEVEL = 16;

class Node {
    private int data = -1;
    private Node[] forwards = new Node[MAX_LEVEL];
    private int maxLevel = 0;

}
```

### 원소 추가

노드를 정의했으니 먼저 원소 추가를 구현하겠습니다. 원소를 추가할 때 가장 먼저 할 일은 당연히 **data**를 설정하는 것인데, 이 단계에서는 전달받은 **value**를 그대로 **data**에 설정하면 됩니다.

그다음은 높이 **maxLevel**의 설정입니다. 이 역시 앞에서 방법을 제시했습니다. 기본 높이는 1, 즉 원래 연결 리스트 노드 하나뿐이며, 난수 알고리즘으로 값이 0.5보다 클 때마다 인덱스 높이에 1을 더합니다. 이렇게 해서 높이를 계산하는 알고리즘 `randomLevel()`을 얻습니다.

```java
/**
 * 이론상 1단계 인덱스의 원소 개수는 원본 데이터의 50%, 2단계 인덱스는 25%, 3단계 인덱스는 12.5%이고, 최상위 층까지 계속 이어져야 합니다.
 * 여기서는 각 층의 승급 확률이 50%이기 때문입니다. 새로 삽입되는 노드마다 randomLevel을 호출해 적절한 층 수를 생성해야 합니다.
 * 이 randomLevel 메서드는 1~MAX_LEVEL 사이의 수를 무작위로 생성하며,
 * 50%의 확률로 1을 반환
 * 25%의 확률로 2를 반환
 *  12.5%의 확률로 3을 반환 ...
 * @return
 */
private int randomLevel() {
    int level = 1;
    while (Math.random() > PROB && level < MAX_LEVEL) {
        ++level;
    }
    return level;
}
```

그다음 삽입할 **Node**와 **Node** 인덱스의 후속 노드 주소를 설정하는데, 이 단계는 조금 더 복잡합니다. 현재 노드의 높이가 4, 즉 노드 1개와 인덱스 3개라고 가정하면, 길이 4인 배열 **maxOfMinArr**를 만들고 각 단계 인덱스 노드 중 현재 **value**보다 작은 값의 최댓값을 순회하며 찾습니다.

삽입할 **value**가 5라고 가정하면, 배열 조회 결과 현재 노드의 선행 노드와 1단계 인덱스, 2단계 인덱스의 선행 노드는 모두 4이고, 3단계 인덱스는 비어 있습니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005299.png)

그런 다음 이 배열 **maxOfMinArr**를 기반으로 각 단계의 후속 노드를 찾아 삽입한 원소 5가 이 후속 노드들을 가리키게 하고, **maxOfMinArr**는 5를 가리키게 합니다. 결과는 아래 그림과 같습니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005369.png)

이를 코드로 옮기면 아래와 같습니다. 정말 간단하지 않나요? 계속 진행해 보겠습니다.

```java
/**
 * 기본 높이는 1, 즉 자기 자신 노드 하나뿐
 */
private int levelCount = 1;

/**
 * Skip List 최하위 층의 노드, 즉 헤드 노드
 */
private Node h = new Node();

public void add(int value) {
    int level = randomLevel(); // 새 노드의 무작위 높이

    Node newNode = new Node();
    newNode.data = value;
    newNode.maxLevel = level;

    // 각 층의 선행 노드를 기록하는 배열
    Node[] update = new Node[level];
    for (int i = 0; i < level; i++) {
        update[i] = h;
    }

    Node p = h;
    // 핵심 수정: Skip List의 현재 최상위 층부터 조회 시작
    for (int i = levelCount - 1; i >= 0; i--) {
        while (p.forwards[i] != null && p.forwards[i].data < value) {
            p = p.forwards[i];
        }
        // 업데이트가 필요한 층의 선행 노드만 기록
        if (i < level) {
            update[i] = p;
        }
    }

    // 새 노드 삽입
    for (int i = 0; i < level; i++) {
        newNode.forwards[i] = update[i].forwards[i];
        update[i].forwards[i] = newNode;
    }

    // Skip List의 전체 높이 갱신
    if (levelCount < level) {
        levelCount = level;
    }
}
```

### 원소 조회

조회 로직은 비교적 간단합니다. Skip List의 최상위 인덱스에서 시작하여 찾으려는 value보다 작은 값 중 최댓값을 찾습니다. 아래 그림에서 노드 8을 찾으려 한다고 가정해 보겠습니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005323.png)

- **최상위 레벨(3단계 인덱스)에서 시작**: 조회 포인터 `p`는 헤드 노드에서 출발합니다. 3단계 인덱스에서 `p`의 후속 `forwards[2]`(최대 3층이고 인덱스는 0부터 시작한다고 가정)는 노드 `5`를 가리킵니다. `5 < 8`이므로 포인터 `p`는 노드 `5`로 오른쪽 이동합니다. 노드 `5`의 3단계 인덱스 후속 `forwards[2]`는 `null`(또는 `8`보다 큰 노드를 가리키지만 그림에는 나와 있지 않음)입니다. 현재 레벨에서 오른쪽 탐색이 끝나고, 포인터 `p`는 노드 `5`에 머문 채 **2단계 인덱스로 내려갑니다**.
- **2단계 인덱스에서**: 현재 포인터 `p`는 노드 `5`입니다. `p`의 후속 `forwards[1]`은 노드 `8`을 가리킵니다. `8`은 `8`보다 작지 않으므로(즉 `8 < 8`이 `false`), 현재 레벨에서 오른쪽 탐색이 끝납니다(`p`는 노드 `8`로 이동하지 않습니다). 포인터 `p`는 노드 `5`에 머문 채 **1단계 인덱스로 내려갑니다**.
- **1단계 인덱스에서**: 현재 포인터 `p`는 노드 `5`입니다. `p`의 후속 `forwards[0]`은 최하위 층의 노드 `5`를 가리킵니다. `5 < 8`이므로 포인터 `p`는 최하위 층의 노드 `5`로 오른쪽 이동합니다. 이제 현재 포인터 `p`는 최하위 층의 노드 `5`입니다. 그 후속 `forwards[0]`은 최하위 층의 노드 `6`을 가리킵니다. `6 < 8`이므로 포인터 `p`는 최하위 층의 노드 `6`으로 오른쪽 이동합니다. 현재 포인터 `p`는 최하위 층의 노드 `6`이고, 그 후속 `forwards[0]`은 최하위 층의 노드 `7`을 가리킵니다. `7 < 8`이므로 포인터 `p`는 최하위 층의 노드 `7`로 오른쪽 이동합니다. 현재 포인터 `p`는 최하위 층의 노드 `7`이고, 그 후속 `forwards[0]`은 최하위 층의 노드 `8`을 가리킵니다. `8`은 `8`보다 작지 않으므로(즉 `8 < 8`이 `false`), 현재 레벨에서 오른쪽 탐색이 끝납니다. 이제 모든 레벨을 다 순회했으므로 `for` 루프가 종료됩니다.
- **최종 위치 확인과 검사**: 모든 레벨의 탐색을 마치면 포인터 `p`는 최하위 층(0단계 인덱스)의 노드 `7`에 머뭅니다. 이 노드는 Skip List 전체에서 값이 목표값 `8`보다 작은 노드 중 가장 큰 노드입니다. 노드 `7`의 **후속 노드**(즉 `p.forwards[0]`)를 검사합니다. `p.forwards[0]`은 노드 `8`을 가리킵니다. `p.forwards[0].data`(즉 노드 `8`의 값)가 목표값 `8`과 같은지 판단합니다. 조건이 만족되므로(`8 == 8`) **조회에 성공하여 노드 `8`을 찾았습니다**.

코드 구현도 위 단계와 거의 같습니다. 최상위 인덱스에서 시작해 앞으로 탐색하며, null이 아니고 찾는 값보다 작으면 계속 앞으로 탐색하고, 작지 않은 노드를 만나면 아래로 내려갑니다. 이를 반복하여 현재 Skip List에서 찾는 값보다 작은 최대 노드를 얻은 뒤, 그 다음 노드가 찾는 값과 같은지 확인합니다.

```java
public Node get(int value) {
    Node p = h; // 헤드 노드에서 시작

    // 최상위 레벨 인덱스에서 시작해 한 층씩 아래로
    for (int i = levelCount - 1; i >= 0; i--) {
        // 현재 레벨에서 p.forwards[i]가 null이 되거나
        // p.forwards[i].data가 목표값 value 이상이 될 때까지 오른쪽으로 탐색
        while (p.forwards[i] != null && p.forwards[i].data < value) {
            p = p.forwards[i]; // 오른쪽으로 이동
        }
        // 이 시점에서 p.forwards[i]는 null이거나 p.forwards[i].data >= value입니다.
        // 또는 p가 현재 레벨에서 value보다 작은 최대 노드입니다(그런 노드가 존재하는 경우).
    }

    // 모든 레벨의 탐색을 마치면 p는 원래 연결 리스트(0단계 인덱스)에서
    // 목표값 value보다 작은 최대 노드입니다(모든 원소가 value 이상이면 헤드 노드).

    // 원래 연결 리스트에서 p의 다음 노드가 목표값인지 검사
    if (p.forwards[0] != null && p.forwards[0].data == value) {
        return p.forwards[0]; // 찾음, 해당 노드 반환
    }

    return null; // 찾지 못함
}
```

### 원소 삭제

마지막은 삭제 로직입니다. 삭제할 노드보다 작은 각 레벨의 최댓값을 찾아야 합니다. 10을 삭제한다고 가정해 보겠습니다.

1. 3단계 인덱스에서 10보다 작은 최댓값 5를 얻고, 계속 아래로 내려갑니다.
2. 2단계 인덱스에서는 인덱스 5부터 찾아 10보다 작은 최댓값 8을 확인하고, 계속 아래로 내려갑니다.
3. 마찬가지로 1단계 인덱스에서 8을 얻고, 계속 아래로 내려갑니다.
4. 원래 노드에서 9를 찾습니다.
5. 최상위 인덱스부터 10보다 작은 각 노드의 후속 노드가 10인지 확인하여, 10이면 이 노드가 10의 후속 노드를 가리키게 하고, 노드 10과 그 인덱스는 GC가 회수하도록 맡깁니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005350.png)

```java
/**
 * 삭제
 *
 * @param value
 */
public void delete(int value) {
    Node p = h;
    //각 레벨에서 value보다 작은 최댓값을 찾음
    Node[] updateArr = new Node[levelCount];
    for (int i = levelCount - 1; i >= 0; i--) {
        while (p.forwards[i] != null && p.forwards[i].data < value) {
            p = p.forwards[i];
        }
        updateArr[i] = p;
    }
    //원래 층 노드의 다음 노드가 value와 같은지 확인하여, 같으면 삭제할 값이 존재한다는 뜻
    if (p.forwards[0] != null && p.forwards[0].data == value) {
        //최상위 인덱스부터 그 다음 노드가 value와 같은지 확인하여, 같으면 현재 노드가 value 노드의 후속 노드를 가리키게 함
        for (int i = levelCount - 1; i >= 0; i--) {
            if (updateArr[i].forwards[i] != null && updateArr[i].forwards[i].data == value) {
                updateArr[i].forwards[i] = updateArr[i].forwards[i].forwards[i];
            }
        }
    }

    //최상위부터 비어 있는 인덱스 레벨이 있는지 확인하여, 비어 있으면 층 수를 1 감소
    while (levelCount > 1 && h.forwards[levelCount - 1] == null) {
        levelCount--;
    }

}
```

### 전체 코드와 테스트

전체 코드는 아래와 같으니 필요하신 분은 직접 참고하시기 바랍니다.

```java
public class SkipList {

    /**
     * Skip List 인덱스의 최대 높이는 16
     */
    private static final int MAX_LEVEL = 16;

    /**
     * 각 노드가 인덱스 높이를 한 층 더 얻을 확률은 2분의 1
     */
    private static final float PROB = 0.5f;

    /**
     * 기본 높이는 1, 즉 자기 자신 노드 하나뿐
     */
    private int levelCount = 1;

    /**
     * Skip List 최하위 층의 노드, 즉 헤드 노드
     */
    private Node h = new Node();

    public SkipList() {
    }

    public class Node {

        private int data = -1;
        /**
         *
         */
        private Node[] forwards = new Node[MAX_LEVEL];
        private int maxLevel = 0;

        @Override
        public String toString() {
            return "Node{"
                    + "data=" + data
                    + ", maxLevel=" + maxLevel
                    + '}';
        }
    }

    public void add(int value) {
        int level = randomLevel(); // 새 노드의 무작위 높이

        Node newNode = new Node();
        newNode.data = value;
        newNode.maxLevel = level;

        // 각 층의 선행 노드를 기록하는 배열
        Node[] update = new Node[level];
        for (int i = 0; i < level; i++) {
            update[i] = h;
        }

        Node p = h;
        // 핵심 수정: Skip List의 현재 최상위 층부터 조회 시작
        for (int i = levelCount - 1; i >= 0; i--) {
            while (p.forwards[i] != null && p.forwards[i].data < value) {
                p = p.forwards[i];
            }
            // 업데이트가 필요한 층의 선행 노드만 기록
            if (i < level) {
                update[i] = p;
            }
        }

        // 새 노드 삽입
        for (int i = 0; i < level; i++) {
            newNode.forwards[i] = update[i].forwards[i];
            update[i].forwards[i] = newNode;
        }

        // Skip List의 전체 높이 갱신
        if (levelCount < level) {
            levelCount = level;
        }
    }

    /**
     * 이론상 1단계 인덱스의 원소 개수는 원본 데이터의 50%, 2단계 인덱스는 25%, 3단계 인덱스는 12.5%이고, 최상위 층까지 계속 이어져야 합니다.
     * 여기서는 각 층의 승급 확률이 50%이기 때문입니다. 새로 삽입되는 노드마다 randomLevel을 호출해 적절한 층 수를 생성해야 합니다. 이 randomLevel
     * 메서드는 1~MAX_LEVEL 사이의 수를 무작위로 생성하며, 50%의 확률로 1을 반환 25%의 확률로 2를 반환 12.5%의 확률로 3을 반환 ...
     *
     * @return
     */
    private int randomLevel() {
        int level = 1;
        while (Math.random() > PROB && level < MAX_LEVEL) {
            ++level;
        }
        return level;
    }

    public Node get(int value) {
        Node p = h;
        //value보다 작은 최댓값을 찾음
        for (int i = levelCount - 1; i >= 0; i--) {
            while (p.forwards[i] != null && p.forwards[i].data < value) {
                p = p.forwards[i];
            }
        }
        //p의 다음 노드가 value와 같으면 바로 반환
        if (p.forwards[0] != null && p.forwards[0].data == value) {
            return p.forwards[0];
        }

        return null;
    }

    /**
     * 삭제
     *
     * @param value
     */
    public void delete(int value) {
        Node p = h;
        //각 레벨에서 value보다 작은 최댓값을 찾음
        Node[] updateArr = new Node[levelCount];
        for (int i = levelCount - 1; i >= 0; i--) {
            while (p.forwards[i] != null && p.forwards[i].data < value) {
                p = p.forwards[i];
            }
            updateArr[i] = p;
        }
        //원래 층 노드의 다음 노드가 value와 같은지 확인하여, 같으면 삭제할 값이 존재한다는 뜻
        if (p.forwards[0] != null && p.forwards[0].data == value) {
            //최상위 인덱스부터 그 다음 노드가 value와 같은지 확인하여, 같으면 현재 노드가 value 노드의 후속 노드를 가리키게 함
            for (int i = levelCount - 1; i >= 0; i--) {
                if (updateArr[i].forwards[i] != null && updateArr[i].forwards[i].data == value) {
                    updateArr[i].forwards[i] = updateArr[i].forwards[i].forwards[i];
                }
            }
        }

        //최상위부터 비어 있는 인덱스 레벨이 있는지 확인하여, 비어 있으면 층 수를 1 감소
        while (levelCount > 1 && h.forwards[levelCount - 1] == null) {
            levelCount--;
        }

    }

    public void printAll() {
        Node p = h;
        //비인덱스인 최하위 층을 기준으로 순회하며, 후속 노드가 null이 아닌 동안 현재 노드를 출력하고 후속 노드로 이동
        while (p.forwards[0] != null) {
            System.out.println(p.forwards[0]);
            p = p.forwards[0];
        }

    }
}

```

테스트 코드:

```java
public static void main(String[] args) {
        SkipList skipList = new SkipList();
        for (int i = 0; i < 24; i++) {
            skipList.add(i);
        }

        System.out.println("**********추가 결과 출력**********");
        skipList.printAll();

        SkipList.Node node = skipList.get(22);
        System.out.println("**********조회 결과:" + node+" **********");

        skipList.delete(22);
        System.out.println("**********삭제 결과**********");
        skipList.printAll();


    }
```

**Redis Skip List의 특징**:

1. **이중 연결 리스트**를 사용합니다. 위의 예시와 달리 후퇴 포인터(backward pointer)가 존재합니다. 주로 작업을 단순화하기 위한 것으로, 예를 들어 어떤 원소를 삭제할 때 그 원소의 선행 노드도 찾아야 하는데 후퇴 포인터를 사용하면 매우 편리합니다.
2. `score` 값은 중복될 수 있으며, `score` 값이 같으면 ele(노드에 저장된 값으로, sds)의 사전순으로 정렬합니다.
3. Redis Skip List가 기본적으로 허용하는 최대 층 수는 32이며, 소스 코드의 `ZSKIPLIST_MAXLEVEL`로 정의되어 있습니다.

## 나머지 세 가지 데이터 구조와의 비교

마지막으로 글 첫머리의 면접 질문에 답해 보겠습니다. “Redis의 Sorted Set은 내부적으로 왜 균형 트리, Red-Black Tree, B+Tree가 아니라 Skip List를 사용할까요?”

### 균형 트리 vs Skip List

먼저 균형 트리와의 비교입니다. 균형 트리는 **AVL 트리**라고도 하며, 엄격한 균형 이진 트리로 균형 조건(모든 노드의 좌우 서브트리 높이 차이가 1을 넘지 않아야 하며, 즉 균형 계수의 범위가 `[-1,1]`)을 반드시 만족해야 합니다. 균형 트리의 삽입, 삭제, 조회 시간 복잡도는 Skip List와 마찬가지로 모두 **O(log n)** 입니다.

범위 조회의 경우에도 중위 순회로 Skip List와 같은 효과를 낼 수 있습니다. 하지만 삽입이나 삭제를 할 때마다 트리 전체의 좌우 노드가 완전히 균형을 이루도록 보장해야 하며, 균형이 깨지면 회전 연산으로 균형을 유지해야 하는데 이 과정은 비교적 시간이 많이 듭니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005312.png)

Skip List는 애초에 균형 트리의 몇 가지 단점을 극복하기 위해 탄생했으며, Skip List의 발명자는 논문 [《Skip lists: a probabilistic alternative to balanced trees》](https://15721.courses.cs.cmu.edu/spring2018/papers/08-oltpindexes1/pugh-skiplists-cacm1990.pdf)에서 이를 자세히 언급했습니다.

![](https://oss.javaguide.cn/github/javaguide/database/redis/skiplist-a-probabilistic-alternative-to-balanced-trees.png)

> Skip lists are a data structure that can be used in place of balanced trees. Skip lists use probabilistic balancing rather than strictly enforced balancing and as a result the algorithms for insertion and deletion in skip lists are much simpler and significantly faster than equivalent algorithms for balanced trees.
>
> Skip List는 균형 트리를 대체하는 데 쓸 수 있는 데이터 구조입니다. Skip List는 엄격하게 강제되는 균형 대신 확률적 균형을 사용하므로, Skip List의 삽입과 삭제 알고리즘은 균형 트리의 동등한 알고리즘보다 훨씬 간단하고 속도도 훨씬 빠릅니다.

필자는 AVL 트리의 삽입 연산 핵심 코드도 함께 올려 두었습니다. 추가 연산마다 재귀로 삽입 위치를 찾아야 하고, 루트 노드까지 거슬러 올라가며 경로상의 각 층 노드가 균형을 잃었는지 검사한 뒤 노드 회전으로 조정해야 한다는 것을 볼 수 있습니다.

```java
// 이진 탐색 트리에 새 원소(key, value) 추가
public void add(K key, V value) {
    root = add(root, key, value);
}

// node를 루트로 하는 이진 탐색 트리에 원소(key, value)를 삽입하는 재귀 알고리즘
// 새 노드를 삽입한 뒤의 이진 탐색 트리의 루트를 반환
private Node add(Node node, K key, V value) {

    if (node == null) {
        size++;
        return new Node(key, value);
    }

    if (key.compareTo(node.key) < 0)
        node.left = add(node.left, key, value);
    else if (key.compareTo(node.key) > 0)
        node.right = add(node.right, key, value);
    else // key.compareTo(node.key) == 0
        node.value = value;

    node.height = 1 + Math.max(getHeight(node.left), getHeight(node.right));

    int balanceFactor = getBalanceFactor(node);

    // LL형은 우회전 필요
    if (balanceFactor > 1 && getBalanceFactor(node.left) >= 0) {
        return rightRotate(node);
    }

    //RR형 불균형은 좌회전 필요
    if (balanceFactor < -1 && getBalanceFactor(node.right) <= 0) {
        return leftRotate(node);
    }

    //LR은 먼저 좌회전하여 LL형으로 만든 뒤 우회전
    if (balanceFactor > 1 && getBalanceFactor(node.left) < 0) {
        node.left = leftRotate(node.left);
        return rightRotate(node);
    }

    //RL
    if (balanceFactor < -1 && getBalanceFactor(node.right) > 0) {
        node.right = rightRotate(node.right);
        return leftRotate(node);
    }
    return node;
}
```

### Red-Black Tree vs Skip List

Red-Black Tree(Red Black Tree)도 자가 균형 이진 탐색 트리입니다. 조회 성능은 AVL 트리보다 약간 떨어지지만 삽입과 삭제 효율은 더 높습니다. Red-Black Tree의 삽입, 삭제, 조회 시간 복잡도는 Skip List와 마찬가지로 모두 **O(log n)** 입니다.

Red-Black Tree는 **블랙 균형 트리**로, 임의의 노드에서 다른 리프 노드까지 지나는 블랙 노드의 수가 같습니다. 삽입 연산을 할 때는 회전과 색 변경(레드-블랙 변환)으로 블랙 균형을 유지해야 합니다. 다만 AVL 트리가 균형을 유지하는 데 드는 비용보다는 작습니다. Red-Black Tree에 대한 자세한 소개는 이 글을 참고하세요: [Red-Black Tree](https://javaguide.cn/cs-basics/data-structure/red-black-tree.html).

Red-Black Tree에 비해 Skip List는 구현도 더 간단합니다. 또한 구간으로 데이터를 조회하는 연산에서는 Red-Black Tree의 효율이 Skip List만큼 높지 않습니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005709.png)

Red-Black Tree의 추가 연산 핵심 코드는 다음과 같으며, 독자께서 직접 참고하여 이해하시기 바랍니다.

```java
private Node < K, V > add(Node < K, V > node, K key, V val) {

    if (node == null) {
        size++;
        return new Node(key, val);

    }

    if (key.compareTo(node.key) < 0) {
        node.left = add(node.left, key, val);
    } else if (key.compareTo(node.key) > 0) {
        node.right = add(node.right, key, val);
    } else {
        node.val = val;
    }

    //왼쪽 노드가 레드가 아니고 오른쪽 노드가 레드이면 좌회전
    if (isRed(node.right) && !isRed(node.left)) {
        node = leftRotate(node);
    }

    //왼쪽 연속 링크는 우회전
    if (isRed(node.left) && isRed(node.left.left)) {
        node = rightRotate(node);
    }

    //색 뒤집기
    if (isRed(node.left) && isRed(node.right)) {
        flipColors(node);
    }

    return node;
}
```

### B+Tree vs Skip List

MySQL을 사용하는 독자라면 B+Tree라는 데이터 구조를 알고 계실 것입니다. B+Tree는 자주 쓰이는 데이터 구조로 다음과 같은 특징이 있습니다.

1. **다진 트리 구조**: 각 노드가 여러 자식 노드를 가질 수 있는 다진 트리로, 트리의 높이가 줄어들어 조회 효율이 높습니다.
2. **높은 저장 효율**: 리프가 아닌 노드는 여러 key를 저장하고 리프 노드는 value를 저장하므로, 각 노드에 더 많은 키를 저장할 수 있어 인덱스로 범위 조회를 할 때 조회 효율이 더 높습니다.
3. **균형성**: 절대적으로 균형이 잡혀 있어 트리의 각 가지 높이 차이가 크지 않으며, 조회와 삽입의 시간 복잡도가 **O(log n)** 임을 보장합니다.
4. **순차 접근**: 리프 노드끼리 연결 리스트 포인터로 이어져 있어 범위 조회 성능이 뛰어납니다.
5. **데이터의 균등 분포**: B+Tree는 삽입 시 데이터가 재분배되어 데이터가 트리 전체에 더 고르게 분포하게 되며, 이로써 범위 조회와 삭제 효율이 보장됩니다.

![](https://oss.javaguide.cn/javaguide/database/redis/skiplist/202401222005649.png)

따라서 B+Tree는 데이터베이스와 파일 시스템에서 흔히 쓰는 인덱스 구조로 더 적합합니다. 핵심 아이디어는 가능한 한 적은 IO로 가능한 한 많은 인덱스를 찾아내 조회할 데이터를 얻는 것입니다. 인메모리 데이터베이스인 Redis는 이런 점에 큰 관심이 없습니다. Redis는 인메모리 데이터베이스이므로 대량의 데이터를 저장할 수 없고, 따라서 인덱스를 B+Tree 방식으로 유지할 필요 없이 확률에 따라 무작위로 유지하기만 하면 되어 메모리도 절약됩니다. 또한 Skip List로 zset을 구현하면 B+Tree보다 더 간단합니다. 삽입할 때 인덱스를 통해 데이터를 연결 리스트의 적절한 위치에 넣고 일정 높이의 인덱스를 무작위로 유지하기만 하면 되며, B+Tree처럼 삽입 시 불균형이 발견되면 노드를 분할하고 병합할 필요도 없습니다.

### Redis 작성자가 제시한 이유

물론 Redis의 작성자 본인이 제시한 이유를 통해서도 알 수 있습니다.

> There are a few reasons:
> 1、They are not very memory intensive. It's up to you basically. Changing parameters about the probability of a node to have a given number of levels will make then less memory intensive than btrees.
> 2、A sorted set is often target of many ZRANGE or ZREVRANGE operations, that is, traversing the skip list as a linked list. With this operation the cache locality of skip lists is at least as good as with other kind of balanced trees.
> 3、They are simpler to implement, debug, and so forth. For instance thanks to the skip list simplicity I received a patch (already in Redis master) with augmented skip lists implementing ZRANK in O(log(N)). It required little changes to the code.

번역하면 다음과 같습니다.

> 몇 가지 이유가 있습니다.
>
> 1、메모리를 많이 차지하지 않습니다. 이는 기본적으로 여러분에게 달려 있습니다. 노드가 특정 개수의 층을 가질 확률에 관한 파라미터를 바꾸면 B-Tree보다 메모리를 덜 사용하게 만들 수 있습니다.
>
> 2、Sorted Set은 ZRANGE나 ZREVRANGE 연산의 대상이 되는 경우가 많습니다. 즉 Skip List를 연결 리스트처럼 순회하는 것입니다. 이런 연산에서 Skip List의 캐시 지역성은 다른 종류의 균형 트리만큼은 좋습니다.
>
> 3、구현하고 디버깅하는 등의 작업이 더 쉽습니다. 예를 들어 Skip List가 단순한 덕분에, 증강된 Skip List로 O(log(N))의 ZRANK를 구현한 패치(이미 Redis 마스터 브랜치에 들어 있음)를 받았습니다. 코드를 거의 수정할 필요가 없었습니다.

## 정리

이 글에서는 많은 분량을 들여 Skip List의 작동 원리와 구현을 소개하여, 독자가 Skip List라는 데이터 구조의 장단점을 더 깊이 이해하도록 했습니다. 마지막으로 각 데이터 구조의 연산 특성을 비교하여 이 면접 질문을 더 잘 이해할 수 있게 했습니다. Skip List를 이해할 때는 가능하다면 직접 손으로 써 가며 추가, 삭제, 수정, 조회의 구체적인 과정을 시뮬레이션해 보시기를 권장합니다.

## 데이터 구조 더 읽어 보기

면접 관점에서 Skip List를 빠르게 복습하고 싶다면 [Skip List 면접 문제 정리](cs-basics--data-structure--skip-list.md)를 보세요. Redis ZSet 뒤에 있는 다른 구조와 비교하고 싶다면 [Red-Black Tree 상세 설명](cs-basics--data-structure--red-black-tree.md)과 [해시 테이블 면접 문제 정리](cs-basics--data-structure--hash-table.md)도 함께 복습해 보시기 바랍니다.

## 참고

- 왜 Redis는 Red-Black Tree가 아니라 Skip List(skiplist)를 사용할까?(중국어 글):<https://www.zhihu.com/question/20202931/answer/16086538>
- Skip List -- 스킵 리스트(전 인터넷에서 가장 자세한 Skip List 글이라 해도 과언이 아님)(중국어 글):<https://www.jianshu.com/p/9d8296562806>
- Redis 객체와 내부 데이터 구조 상세 설명(중국어 글):<https://blog.csdn.net/shark_chili3007/article/details/104171986>
- Redis Sorted Set(sorted set)(중국어 글):<https://www.runoob.com/redis/redis-sorted-sets.html>
- Red-Black Tree와 Skip List 비교(중국어 글):<https://zhuanlan.zhihu.com/p/576984787>
- 왜 Redis의 zset은 B+ tree가 아니라 Skip List를 사용할까?(중국어 글):<https://blog.csdn.net/f80407515/article/details/129136998>
