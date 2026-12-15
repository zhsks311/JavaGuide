---
title: LinkedHashMap 소스 코드 분석
description: LinkedHashMap 소스 코드 심층 분석 - LinkedHashMap이 이중 연결 리스트를 유지해 삽입/접근 순서를 구현하는 방식, LRU 캐시 구현, HashMap과의 차이, 순회 효율 최적화를 상세히 설명합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: LinkedHashMap 소스 코드,삽입 순서,접근 순서,LRU 캐시,이중 연결 리스트,순서가 있는 Map,LinkedHashMap 구현 원리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/linkedhashmap-source-code.md

## LinkedHashMap 소개

`LinkedHashMap`은 Java가 제공하는 컬렉션 클래스로, `HashMap`을 상속하며 `HashMap`을 기반으로 이중 연결 리스트를 하나 더 유지하여 다음과 같은 특성을 갖습니다.

1. 순회할 때 삽입 순서대로 반복(iteration)하는 것을 지원합니다.
2. 요소의 접근 순서에 따른 정렬을 지원하며, LRU 캐시 도구를 만드는 데 적합합니다.
3. 내부적으로 이중 연결 리스트로 각 노드를 관리하므로 순회 효율이 요소 개수에 비례합니다. 용량에 비례하는 `HashMap`과 비교하면 반복 효율이 훨씬 높습니다.

`LinkedHashMap`의 논리 구조는 아래 그림과 같습니다. `HashMap`을 기반으로 각 노드 사이에 이중 연결 리스트를 유지하여, 원래 서로 다른 bucket에 흩어져 있던 노드, 연결 리스트, 레드-블랙 트리를 순서대로 연결합니다.

![LinkedHashMap 논리 구조](https://oss.javaguide.cn/github/javaguide/java/collection/linkhashmap-structure-overview.png)

## LinkedHashMap 사용 예시

### 삽입 순서 순회

아래와 같이 `LinkedHashMap`에 순서대로 요소를 추가한 다음 순회합니다.

```java
HashMap < String, String > map = new LinkedHashMap < > ();
map.put("a", "2");
map.put("g", "3");
map.put("r", "1");
map.put("e", "23");

for (Map.Entry < String, String > entry: map.entrySet()) {
    System.out.println(entry.getKey() + ":" + entry.getValue());
}
```

출력:

```java
a:2
g:3
r:1
e:23
```

`LinkedHashMap`의 반복 순서가 삽입 순서와 일치함을 알 수 있으며, 이는 `HashMap`에는 없는 특성입니다.

### 접근 순서 순회

`LinkedHashMap`은 정렬 모드 `accessOrder`(boolean 타입, 기본값 false)를 정의합니다. 접근 순서이면 true, 삽입 순서이면 false입니다.

접근 순서 순회를 구현하려면 `accessOrder` 속성을 받는 `LinkedHashMap` 생성자를 사용하고 `accessOrder`를 true로 설정하여 접근 순서를 따르도록 지정하면 됩니다.

```java
LinkedHashMap<Integer, String> map = new LinkedHashMap<>(16, 0.75f, true);
map.put(1, "one");
map.put(2, "two");
map.put(3, "three");
map.put(4, "four");
map.put(5, "five");
//요소 2에 접근하면 해당 요소가 연결 리스트의 끝으로 이동됨
map.get(2);
//요소 3에 접근하면 해당 요소가 연결 리스트의 끝으로 이동됨
map.get(3);
for (Map.Entry<Integer, String> entry : map.entrySet()) {
    System.out.println(entry.getKey() + " : " + entry.getValue());
}
```

출력:

```java
1 : one
4 : four
5 : five
2 : two
3 : three
```

`LinkedHashMap`의 반복 순서가 접근 순서와 일치함을 알 수 있습니다.

### LRU 캐시

앞의 예제에서 `LinkedHashMap`으로 간단한 LRU(**L**east **R**ecently **U**sed, 가장 오래 사용되지 않은 항목 제거) 캐시를 만들 수 있음을 알 수 있습니다. 저장된 요소가 컨테이너 용량을 초과하면 가장 최근에 가장 적게 접근한 요소를 제거하도록 보장합니다.

![](https://oss.javaguide.cn/github/javaguide/java/collection/lru-cache.png)

구체적인 구현 방법은 다음과 같습니다.

- `LinkedHashMap`을 상속합니다.
- 생성자에서 `accessOrder`를 true로 지정합니다. 이렇게 하면 요소에 접근할 때 해당 요소가 연결 리스트의 꼬리로 이동하고, 연결 리스트의 첫 요소가 가장 오래 접근되지 않은 요소가 됩니다.
- `removeEldestEntry` 메서드를 재정의합니다. 이 메서드는 boolean 값을 반환하여 `LinkedHashMap`에 연결 리스트의 첫 요소를 제거해야 하는지 알려 줍니다(캐시 용량은 제한되어 있습니다).

```java
public class LRUCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    public LRUCache(int capacity) {
        super(capacity, 0.75f, true);
        this.capacity = capacity;
    }

    /**
     * size가 용량을 초과하면 true를 반환하여 LinkedHashMap에 가장 오래된 캐시 항목(즉 연결 리스트의 첫 번째 요소)을 제거하라고 알림
     */
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;
    }
}
```

테스트 코드는 다음과 같습니다. 필자는 캐시 용량을 3으로 초기화한 뒤 순서대로 요소 5개를 추가했습니다.

```java
LRUCache<Integer, String> cache = new LRUCache<>(3);
cache.put(1, "one");
cache.put(2, "two");
cache.put(3, "three");
cache.put(4, "four");
cache.put(5, "five");
for (int i = 1; i <= 5; i++) {
    System.out.println(cache.get(i));
}
```

출력:

```java
null
null
three
four
five
```

출력 결과를 보면 캐시 용량이 3이므로 네 번째 요소를 추가할 때 첫 번째 요소가 삭제되고, 다섯 번째 요소를 추가할 때 두 번째 요소가 삭제됩니다.

## LinkedHashMap 소스 코드 해설

### Node의 설계

`LinkedHashMap`을 본격적으로 논의하기 전에 먼저 `LinkedHashMap`의 노드 `Entry`의 설계를 살펴보겠습니다. 우리는 `HashMap`의 bucket에서 충돌로 인해 연결 리스트가 된 노드들이 다음 두 조건을 만족하면 연결 리스트를 레드-블랙 트리로 바꾼다는 것을 알고 있습니다.

1. ~~연결 리스트의 노드 개수가 트리화 임계값 7, 즉 `TREEIFY_THRESHOLD - 1`에 도달.~~
2. bucket의 용량이 최소 트리화 용량, 즉 `MIN_TREEIFY_CAPACITY`에 도달.

> **🐛 정정 (참고: [issue#2147](https://github.com/Snailclimb/JavaGuide/issues/2147))**:
>
> 연결 리스트의 노드 개수가 트리화 임계값에 도달하는 기준은 7이 아니라 8입니다. 소스 코드의 판단이 연결 리스트의 초기 요소부터 순회를 시작하고 인덱스가 0부터 시작하기 때문에 판단 조건이 8-1=7로 설정되어 있지만, 실제로는 마지막 요소까지 반복한 뒤에 전체 연결 리스트 길이가 8 이상일 때 트리화를 수행합니다.
>
> ![](https://oss.javaguide.cn/github/javaguide/java/jvm/LinkedHashMap-putval-TREEIFY.png)

`LinkedHashMap`은 `HashMap`을 기반으로 bucket의 각 노드에 대해 이중 연결 리스트를 만들기 때문에, 레드-블랙 트리로 변환된 트리 노드도 이중 연결 리스트 노드의 특성을 가져야 합니다. 즉 각 트리 노드는 선행 노드와 후속 노드의 주소를 저장하는 두 개의 참조를 가져야 하므로, 트리 노드 클래스 `TreeNode`의 설계는 꽤 까다로운 문제입니다.

이에 대해 두 클래스의 노드 클래스 다이어그램을 살펴보면 다음을 알 수 있습니다.

1. `LinkedHashMap`의 노드 내부 클래스 `Entry`는 `HashMap`을 기반으로 `before`와 `after` 포인터를 추가해 노드가 이중 연결 리스트의 특성을 갖게 합니다.
2. `HashMap`의 트리 노드 `TreeNode`는 이중 연결 리스트 특성을 가진 `LinkedHashMap`의 `Entry`를 상속합니다.

![LinkedHashMap과 HashMap의 관계](https://oss.javaguide.cn/github/javaguide/java/collection/map-hashmap-linkedhashmap.png)

많은 독자가 이쯤에서 이런 의문을 가질 것입니다. 왜 `HashMap`의 트리 노드 `TreeNode`가 이중 연결 리스트의 특성을 `LinkedHashMap`에서 가져와야 할까요? 왜 `Node`에 직접 선행/후속 포인터를 구현하지 않았을까요?

첫 번째 질문부터 답해 보겠습니다. `LinkedHashMap`은 `HashMap`을 기반으로 노드에 양방향 포인터를 추가해 이중 연결 리스트 특성을 구현합니다. 그래서 `LinkedHashMap` 내부에서 연결 리스트가 레드-블랙 트리로 바뀔 때 해당 노드는 트리 노드 `TreeNode`로 변환됩니다. `LinkedHashMap`을 사용할 때 트리 노드도 이중 연결 리스트 특성을 갖도록 보장하려면 트리 노드 `TreeNode`가 `LinkedHashMap`의 `Entry`를 상속해야 합니다.

두 번째 질문입니다. `HashMap`의 노드 `Node`에 직접 선행/후속 포인터를 구현하고 `TreeNode`가 `Node`를 상속해 이중 연결 리스트 특성을 얻는 방식은 왜 안 될까요? 사실 그렇게 해도 됩니다. 다만 그렇게 하면 `HashMap`을 사용할 때 키-값 쌍을 저장하는 노드 클래스 `Node`에 불필요한 참조가 두 개 늘어나 불필요한 메모리 공간을 차지하게 됩니다.

따라서 `HashMap` 내부의 노드 클래스 `Node`에 불필요한 참조가 없도록 하면서 `LinkedHashMap`의 노드 클래스 `Entry`는 연결 리스트용 참조를 갖도록 하기 위해, 설계자는 `LinkedHashMap`의 노드 `Entry`가 Node를 상속하고 선행/후속 노드를 저장하는 참조 `before`, `after`를 추가하도록 했습니다. 연결 리스트 특성이 필요한 노드가 필요한 로직을 구현하게 한 것입니다. 그리고 트리 노드 `TreeNode`는 `Entry`를 상속해 `before`, `after` 두 포인터를 얻습니다.

```java
static class Entry<K,V> extends HashMap.Node<K,V> {
        Entry<K,V> before, after;
        Entry(int hash, K key, V value, Node<K,V> next) {
            super(hash, key, value, next);
        }
    }
```

하지만 이렇게 하면 `HashMap`을 사용할 때의 `TreeNode`에 불필요한 참조가 두 개 늘어나는 것 아닐까요? 이것도 공간 낭비 아닐까요?

```java
static final class TreeNode<K,V> extends LinkedHashMap.Entry<K,V> {
  //생략

}
```

이 문제에 대해 저자의 주석을 인용합니다. 저자들은 `hashCode` 알고리즘이 좋다면 `HashMap`이 레드-블랙 트리로 바뀔 확률은 크지 않다고 봤습니다. 설령 레드-블랙 트리로 바뀌어 트리 노드가 되더라도 제거나 확장으로 인해 `TreeNode`가 다시 `Node`로 바뀔 수 있으므로 `TreeNode`가 사용될 확률은 그리 크지 않고, 이 정도의 자원 공간 낭비는 받아들일 만하다는 것입니다.

```bash
Because TreeNodes are about twice the size of regular nodes, we
use them only when bins contain enough nodes to warrant use
(see TREEIFY_THRESHOLD). And when they become too small (due to
removal or resizing) they are converted back to plain bins.  In
usages with well-distributed user hashCodes, tree bins are
rarely used.  Ideally, under random hashCodes, the frequency of
nodes in bins follows a Poisson distribution
```

### 생성자

`LinkedHashMap`의 생성자는 4개이며 구현도 비교적 간단합니다. 부모 클래스인 `HashMap`의 생성자를 직접 호출해 초기화를 완료합니다.

```java
public LinkedHashMap() {
    super();
    accessOrder = false;
}

public LinkedHashMap(int initialCapacity) {
    super(initialCapacity);
    accessOrder = false;
}

public LinkedHashMap(int initialCapacity, float loadFactor) {
    super(initialCapacity, loadFactor);
    accessOrder = false;
}

public LinkedHashMap(int initialCapacity,
    float loadFactor,
    boolean accessOrder) {
    super(initialCapacity, loadFactor);
    this.accessOrder = accessOrder;
}
```

앞에서도 언급했듯이 기본적으로 `accessOrder`는 false입니다. `LinkedHashMap`이 키-값 쌍을 접근 순서로 정렬하게 하려면(즉 최근에 접근하지 않은 요소를 연결 리스트의 머리에, 최근에 접근한 요소를 연결 리스트의 꼬리로 이동), 네 번째 생성자를 호출해 `accessOrder`를 true로 설정해야 합니다.

### get 메서드

`get` 메서드는 `LinkedHashMap`의 추가/삭제/수정/조회 연산 중 유일하게 재정의된 메서드입니다. `accessOrder`가 true이면 요소 조회가 끝난 뒤 현재 접근한 요소를 연결 리스트의 끝으로 옮깁니다.

```java
public V get(Object key) {
     Node < K, V > e;
     //key의 키-값 쌍을 가져오고, null이면 바로 반환
     if ((e = getNode(hash(key), key)) == null)
         return null;
     //accessOrder가 true이면 afterNodeAccess를 호출해 현재 요소를 연결 리스트 끝으로 이동
     if (accessOrder)
         afterNodeAccess(e);
     //키-값 쌍의 값을 반환
     return e.value;
 }
```

소스 코드에서 알 수 있듯이 `get`의 실행 단계는 매우 단순합니다.

1. 부모 클래스인 `HashMap`의 `getNode`를 호출해 키-값 쌍을 가져오고, null이면 바로 반환합니다.
2. `accessOrder`가 true인지 판단합니다. true이면 `LinkedHashMap`의 연결 리스트 접근 순서를 보장해야 하므로 3단계를 실행합니다.
3. `LinkedHashMap`이 재정의한 `afterNodeAccess`를 호출해 현재 요소를 연결 리스트 끝에 추가합니다.

핵심은 `afterNodeAccess` 메서드의 구현이며, 이 메서드가 요소를 연결 리스트 끝으로 이동시키는 역할을 합니다.

```java
void afterNodeAccess(Node < K, V > e) { // move node to last
    LinkedHashMap.Entry < K, V > last;
    //accessOrder이고 현재 노드가 연결 리스트의 테일 노드가 아니라면
    if (accessOrder && (last = tail) != e) {

        //현재 노드와 그 선행 노드, 후속 노드를 가져옴
        LinkedHashMap.Entry < K, V > p =
            (LinkedHashMap.Entry < K, V > ) e, b = p.before, a = p.after;

        //현재 노드의 후속 노드 포인터를 null로 만들어 후속 노드와의 연결을 끊음
        p.after = null;

        //선행 노드가 null이면 현재 노드가 연결 리스트의 첫 노드라는 뜻이므로 후속 노드를 첫 노드로 설정
        if (b == null)
            head = a;
        else
            //선행 노드가 null이 아니면 선행 노드가 후속 노드를 가리키게 함
            b.after = a;

        //후속 노드가 null이 아니면 후속 노드가 선행 노드를 가리키게 함
        if (a != null)
            a.before = b;
        else
            //후속 노드가 null이면 현재 노드가 연결 리스트의 맨 끝에 있다는 뜻이므로 last가 선행 노드를 가리키게 함. 이 else는 사실 의미가 없음. 맨 처음의 if에서 p가 테일 노드가 아님을 이미 보장하므로 after가 null일 수 없기 때문
            last = b;

        //last가 null이면 현재 연결 리스트에 노드 p 하나뿐이라는 뜻이므로 head가 p를 가리키게 함
        if (last == null)
            head = p;
        else {
            //그렇지 않으면 p의 선행 포인터가 테일 노드를 가리키게 하고, 테일 노드의 후속 포인터가 p를 가리키게 함
            p.before = last;
            last.after = p;
        }
        //tail이 p를 가리키게 하여 노드 p를 연결 리스트 끝으로 이동 완료
        tail = p;

        ++modCount;
    }
}
```

소스 코드에서 알 수 있듯이 `afterNodeAccess` 메서드는 다음 작업을 수행합니다.

1. `accessOrder`가 true이고 연결 리스트의 꼬리가 현재 노드 p가 아니라면 현재 노드를 연결 리스트의 꼬리로 옮겨야 합니다.
2. 현재 노드 p와 그 선행 노드 b, 후속 노드 a를 가져옵니다.
3. 현재 노드 p의 후속 포인터를 null로 설정하여 후속 노드와의 연결을 끊습니다.
4. 선행 노드가 후속 노드를 가리키게 합니다. 선행 노드가 null이면 현재 노드 p가 연결 리스트의 첫 노드라는 뜻이므로 후속 노드 a를 첫 노드로 설정하고, 이후 p를 a의 끝에 추가합니다.
5. 다시 후속 노드 a가 선행 노드 b를 가리키게 합니다.
6. 위 작업으로 선행 노드와 후속 노드가 서로 연결되고 현재 노드 p는 독립됩니다. 이 단계에서는 현재 노드 p를 연결 리스트 끝에 추가하며, 연결 리스트의 끝이 null이면 현재 연결 리스트에 노드가 p 하나뿐이라는 뜻이므로 head가 p를 가리키게 하면 됩니다.
7. 위 작업으로 p가 연결 리스트 끝에 도달했으므로, 마지막으로 tail 포인터, 즉 연결 리스트 끝을 가리키는 포인터가 p를 가리키게 합니다.

다음 그림과 함께 보면 이해하기 쉽습니다. key가 13인 요소가 연결 리스트 꼬리로 이동한 모습을 보여 줍니다.

![LinkedHashMap이 요소 13을 연결 리스트 꼬리로 이동](https://oss.javaguide.cn/github/javaguide/java/collection/linkedhashmap-get.png)

잘 이해되지 않아도 괜찮습니다. 이 메서드의 역할만 알면 충분하고, 나중에 시간이 날 때 천천히 소화하면 됩니다.

### newNode - 새 노드를 연결 리스트 꼬리에 삽입

앞에서는 `afterNodeAccess`가 **이미 존재하는 노드**를 연결 리스트 꼬리로 옮기는 방법을 소개했습니다. 그렇다면 **새로 삽입된 노드**는 어떻게 연결 리스트에 추가될까요?

답은 `LinkedHashMap`이 `HashMap`의 `newNode` 메서드를 재정의했다는 데 있습니다. `HashMap`이 새 키-값 쌍을 삽입할 때 `newNode`를 호출해 노드 객체를 만드는데, `LinkedHashMap`은 재정의한 메서드에서 `Entry` 노드를 생성할 뿐 아니라 `linkNodeLast`를 추가로 호출해 이를 이중 연결 리스트의 꼬리에 연결합니다.

```java
// HashMap의 newNode는 일반적인 구현
Node<K,V> newNode(int hash, K key, V value, Node<K,V> next) {
    return new Node<>(hash, key, value, next);
}

// LinkedHashMap은 newNode를 재정의하고 linkNodeLast를 추가로 호출
Node<K,V> newNode(int hash, K key, V value, Node<K,V> e) {
    LinkedHashMap.Entry<K,V> p =
        new LinkedHashMap.Entry<>(hash, key, value, e);
    linkNodeLast(p);  // 핵심: 새 노드를 연결 리스트 꼬리에 연결
    return p;
}
```

`linkNodeLast` 메서드의 구현은 다음과 같습니다.

```java
// 노드를 이중 연결 리스트 꼬리에 연결
private void linkNodeLast(LinkedHashMap.Entry<K,V> p) {
    LinkedHashMap.Entry<K,V> last = tail;
    tail = p;  // tail이 새 노드를 가리킴
    if (last == null)
        head = p;  // 연결 리스트가 비어 있으면 head도 새 노드를 가리킴
    else {
        p.before = last;  // 새 노드의 선행 포인터가 기존 테일 노드를 가리킴
        last.after = p;   // 기존 테일 노드의 후속 포인터가 새 노드를 가리킴
    }
}
```

**이것이 LinkedHashMap이 삽입 순서를 구현하는 핵심 메커니즘입니다.** 새 노드를 삽입할 때마다 `newNode`를 재정의하고 `linkNodeLast`를 호출해 새 노드를 이중 연결 리스트 꼬리에 덧붙입니다. 따라서 순회할 때 헤드 노드 `head`부터 `after` 포인터를 따라가면 삽입 순서대로 모든 요소를 얻을 수 있습니다.

마찬가지로 `LinkedHashMap`은 `newTreeNode` 메서드도 재정의하여, 트리 노드를 삽입할 때도 연결 리스트 꼬리에 연결되도록 보장합니다.

```java
TreeNode<K,V> newTreeNode(int hash, K key, V value, Node<K,V> next) {
    TreeNode<K,V> p = new TreeNode<K,V>(hash, key, value, next);
    linkNodeLast(p);
    return p;
}
```

### remove 메서드의 후처리 작업 - afterNodeRemoval

`LinkedHashMap`은 `remove` 메서드를 재정의하지 않고 `HashMap`의 `remove` 메서드를 그대로 상속합니다. 키-값 쌍이 제거된 후 이중 연결 리스트의 노드도 함께 제거되도록 보장하기 위해, `LinkedHashMap`은 `HashMap`의 빈 구현 메서드 `afterNodeRemoval`을 재정의했습니다.

```java
final Node<K,V> removeNode(int hash, Object key, Object value,
                               boolean matchValue, boolean movable) {
        //생략
            if (node != null && (!matchValue || (v = node.value) == value ||
                                 (value != null && value.equals(v)))) {
                if (node instanceof TreeNode)
                    ((TreeNode<K,V>)node).removeTreeNode(this, tab, movable);
                else if (node == p)
                    tab[index] = node.next;
                else
                    p.next = node.next;
                ++modCount;
                --size;
                //HashMap의 removeNode는 요소 제거를 마친 뒤 afterNodeRemoval을 호출해 제거 후처리를 수행
                afterNodeRemoval(node);
                return node;
            }
        }
        return null;
    }
//빈 구현
void afterNodeRemoval(Node<K,V> p) { }
```

`HashMap`에서 상속받은 `remove` 메서드가 내부에서 호출하는 `removeNode` 메서드가 노드를 bucket에서 삭제한 뒤 `afterNodeRemoval`을 호출하는 것을 볼 수 있습니다.

```java
void afterNodeRemoval(Node<K,V> e) { // unlink

    //현재 노드 p와 e의 선행 노드 b, 후속 노드 a를 가져옴
        LinkedHashMap.Entry<K,V> p =
            (LinkedHashMap.Entry<K,V>)e, b = p.before, a = p.after;
    //p의 선행 포인터와 후속 포인터를 모두 null로 설정해 선행/후속 노드와의 연결을 끊음
        p.before = p.after = null;

    //선행 노드가 null이면 현재 노드 p가 연결 리스트의 첫 노드라는 뜻이므로 head 포인터가 후속 노드 a를 가리키게 하면 됨
        if (b == null)
            head = a;
        else
        //선행 노드 b가 null이 아니면 b가 후속 노드 a를 직접 가리키게 함
            b.after = a;

    //후속 노드가 null이면 현재 노드 p가 연결 리스트의 끝에 있다는 뜻이므로 tail 포인터가 선행 노드 a를 가리키게 하면 됨
        if (a == null)
            tail = b;
        else
        //그렇지 않으면 후속 노드의 선행 포인터가 선행 노드를 직접 가리키게 함
            a.before = b;
    }
```

소스 코드에서 알 수 있듯이 `afterNodeRemoval` 메서드의 전체 동작은 현재 노드 p를 선행 노드, 후속 노드와의 연결에서 분리해 gc가 회수하기를 기다리게 하는 것이며, 전체 단계는 다음과 같습니다.

1. 현재 노드 p와 p의 선행 노드 b, 후속 노드 a를 가져옵니다.
2. 현재 노드 p를 선행 노드, 후속 노드와의 연결에서 분리합니다.
3. 선행 노드 b가 후속 노드 a를 가리키게 합니다. b가 null이면 현재 노드 p가 연결 리스트의 머리에 있다는 뜻이므로 head를 후속 노드 a로 지정하면 됩니다.
4. 후속 노드 a가 선행 노드 b를 가리키게 합니다. a가 null이면 현재 노드 p가 연결 리스트의 끝에 있다는 뜻이므로 tail 포인터가 선행 노드 b를 가리키게 하면 됩니다.

다음 그림과 함께 보면 이해하기 쉽습니다. key가 13인 요소가 삭제되어, 즉 연결 리스트에서 이 요소가 제거된 모습을 보여 줍니다.

![LinkedHashMap에서 요소 13 삭제](https://oss.javaguide.cn/github/javaguide/java/collection/linkedhashmap-remove.png)

잘 이해되지 않아도 괜찮습니다. 이 메서드의 역할만 알면 충분하고, 나중에 시간이 날 때 천천히 소화하면 됩니다.

### put 메서드의 후처리 작업 - afterNodeInsertion

마찬가지로 `LinkedHashMap`은 삽입 메서드를 구현하지 않고 `HashMap`의 모든 삽입 메서드를 그대로 상속해 사용자에게 제공합니다. 다만 이중 연결 리스트 접근 순서를 유지하기 위해 다음 두 가지를 수행합니다.

1. `afterNodeAccess`를 재정의합니다(앞에서 언급). 삽입하려는 key가 이미 `map`에 존재하는 경우, `LinkedHashMap`의 삽입 연산은 새 노드를 연결 리스트 꼬리에 추가하므로, 이미 존재하는 key에 대해서는 `afterNodeAccess`를 호출해 연결 리스트 끝으로 옮깁니다.
2. `HashMap`의 `afterNodeInsertion` 메서드를 재정의하여, `removeEldestEntry`가 true를 반환하면 연결 리스트의 첫 노드를 제거합니다.

이는 `HashMap`의 삽입 핵심 메서드 `putVal`에서 확인할 수 있습니다.

```java
final V putVal(int hash, K key, V value, boolean onlyIfAbsent,
                   boolean evict) {
          //생략
            if (e != null) { // existing mapping for key
                V oldValue = e.value;
                if (!onlyIfAbsent || oldValue == null)
                    e.value = value;
                 //현재 key가 map에 이미 존재하면 afterNodeAccess를 호출
                afterNodeAccess(e);
                return oldValue;
            }
        }
        ++modCount;
        if (++size > threshold)
            resize();
         //삽입 후처리 메서드를 호출하며, 이 메서드는 LinkedHashMap이 재정의함
        afterNodeInsertion(evict);
        return null;
    }
```

위 단계들의 소스 코드는 앞에서 이미 설명했으므로, 여기서는 `afterNodeInsertion`의 동작 흐름을 집중적으로 살펴보겠습니다. `removeEldestEntry`를 재정의해 연결 리스트 `size`가 `capacity`를 초과하면 true를 반환하도록 했다고 가정합니다.

```java
/**
 * size가 용량을 초과하면 true를 반환하여 LinkedHashMap에 가장 오래된 캐시 항목(즉 연결 리스트의 첫 번째 요소)을 제거하라고 알림
 */
protected boolean removeEldestEntry(Map.Entry < K, V > eldest) {
    return size() > capacity;
}
```

아래 그림을 예로 들어, 필자가 마지막에 존재하지 않는 노드 19를 새로 삽입했다고 하고 `capacity`가 4라고 가정하면 `removeEldestEntry`가 true를 반환하므로 연결 리스트의 첫 노드를 제거해야 합니다.

![LinkedHashMap에 새 요소 19 삽입](https://oss.javaguide.cn/github/javaguide/java/collection/linkedhashmap-after-insert-1.png)

제거 단계는 간단합니다. 연결 리스트의 첫 노드가 존재하는지 확인하고, 존재하면 첫 노드와 후속 노드의 관계를 끊은 뒤 첫 노드 포인터가 다음 노드를 가리키게 합니다. 그래서 head 포인터가 12를 가리키게 되고, 노드 10은 어떤 참조도 가리키지 않는 빈 객체가 되어 GC를 기다립니다.

![LinkedHashMap에 새 요소 19 삽입](https://oss.javaguide.cn/github/javaguide/java/collection/linkedhashmap-after-insert-2.png)

```java
void afterNodeInsertion(boolean evict) { // possibly remove eldest
        LinkedHashMap.Entry<K,V> first;
        //evict가 true이고 큐의 첫 요소가 null이 아니며 removeEldestEntry가 true를 반환하면, 가장 오래된 요소(즉 연결 리스트 머리의 요소)를 제거해야 한다는 뜻
        if (evict && (first = head) != null && removeEldestEntry(first)) {
          //연결 리스트 머리의 키-값 쌍의 key를 가져옴
            K key = first.key;
            //removeNode를 호출해 요소를 HashMap의 bucket에서 제거하고 LinkedHashMap의 이중 연결 리스트에서도 연결을 끊어 gc 회수를 기다림
            removeNode(hash(key), key, null, false, true);
        }
    }
```

소스 코드에서 알 수 있듯이 `afterNodeInsertion` 메서드는 다음 작업을 수행합니다.

1. `eldest`가 true인지 판단합니다. true여야만 가장 오래된 키-값 쌍(즉 연결 리스트 머리의 요소)을 제거해야 할 가능성이 있습니다. 실제로 제거할지는 연결 리스트가 비어 있지 않은지 `((first = head) != null)`, 그리고 `removeEldestEntry` 메서드가 true를 반환하는지 확인해야 합니다. 이 두 조건이 모두 true여야 현재 연결 리스트가 비어 있지 않고 제거 작업이 필요하다고 확정할 수 있습니다.
2. 연결 리스트 첫 요소의 key를 가져옵니다.
3. `HashMap`의 `removeNode` 메서드를 호출합니다. 이 메서드는 앞에서 언급했듯이 노드를 `HashMap`의 bucket에서 제거하고, `LinkedHashMap`이 `removeNode` 안의 `afterNodeRemoval` 메서드도 재정의했으므로, 이 단계에서는 `removeNode`를 호출해 요소를 `HashMap`의 bucket에서 제거하고 `LinkedHashMap`의 이중 연결 리스트와의 연결도 끊어 gc 회수를 기다리게 됩니다.

## LinkedHashMap과 HashMap의 순회 성능 비교

`LinkedHashMap`은 데이터 삽입 순서를 기록하기 위해 이중 연결 리스트를 유지하므로, 순회용 이터레이터를 만들어 반복할 때 이중 연결 리스트의 경로를 따라 순회합니다. 이는 `HashMap`처럼 전체 bucket을 훑는 방식보다 훨씬 효율적입니다.

두 컨테이너의 이터레이터에서 이를 확인할 수 있습니다. 먼저 `HashMap`의 이터레이터를 보면, `HashMap`이 키-값 쌍을 반복할 때는 `nextNode` 메서드를 사용합니다. 이 메서드는 next가 가리키는 다음 요소를 반환하고, next부터 bucket을 순회하며 다음으로 비어 있지 않은 bucket의 요소 Node를 찾습니다.

```java
 final class EntryIterator extends HashIterator
 implements Iterator < Map.Entry < K, V >> {
     public final Map.Entry < K,
     V > next() {
         return nextNode();
     }
 }

 //다음 Node 가져오기
 final Node < K, V > nextNode() {
     Node < K, V > [] t;
     //다음 요소 next 가져오기
     Node < K, V > e = next;
     if (modCount != expectedModCount)
         throw new ConcurrentModificationException();
     if (e == null)
         throw new NoSuchElementException();
     //next가 bucket에서 다음으로 비어 있지 않은 Node를 가리키게 함
     if ((next = (current = e).next) == null && (t = table) != null) {
         do {} while (index < t.length && (next = t[index++]) == null);
     }
     return e;
 }
```

반면 `LinkedHashMap`의 이터레이터는 `after` 포인터로 현재 노드의 후속 노드를 바로 찾으므로 훨씬 간결하고 효율적입니다.

```java
 final class LinkedEntryIterator extends LinkedHashIterator
 implements Iterator < Map.Entry < K, V >> {
     public final Map.Entry < K,
     V > next() {
         return nextNode();
     }
 }
 //다음 Node 가져오기
 final LinkedHashMap.Entry < K, V > nextNode() {
     //다음 노드 next 가져오기
     LinkedHashMap.Entry < K, V > e = next;
     if (modCount != expectedModCount)
         throw new ConcurrentModificationException();
     if (e == null)
         throw new NoSuchElementException();
     //current 포인터가 현재 노드를 가리키게 함
     current = e;
     //next는 현재 노드의 after 포인터로 다음 노드를 바로 찾음
     next = e.after;
     return e;
 }
```

필자의 주장을 검증하기 위해 두 컨테이너에 대해 부하 테스트를 수행하여, 1000만 건 삽입과 1000만 건 반복에 걸리는 시간을 측정했습니다. 코드는 다음과 같습니다.

```java
int count = 1000_0000;
Map<Integer, Integer> hashMap = new HashMap<>();
Map<Integer, Integer> linkedHashMap = new LinkedHashMap<>();

long start, end;

start = System.currentTimeMillis();
for (int i = 0; i < count; i++) {
    hashMap.put(ThreadLocalRandom.current().nextInt(1, count), ThreadLocalRandom.current().nextInt(0, count));
}
end = System.currentTimeMillis();
System.out.println("map time putVal: " + (end - start));

start = System.currentTimeMillis();
for (int i = 0; i < count; i++) {
    linkedHashMap.put(ThreadLocalRandom.current().nextInt(1, count), ThreadLocalRandom.current().nextInt(0, count));
}
end = System.currentTimeMillis();
System.out.println("linkedHashMap putVal time: " + (end - start));

start = System.currentTimeMillis();
long num = 0;
for (Integer v : hashMap.values()) {
    num = num + v;
}
end = System.currentTimeMillis();
System.out.println("map get time: " + (end - start));

start = System.currentTimeMillis();
for (Integer v : linkedHashMap.values()) {
    num = num + v;
}
end = System.currentTimeMillis();
System.out.println("linkedHashMap get time: " + (end - start));
System.out.println(num);
```

출력 결과를 보면, `LinkedHashMap`은 이중 연결 리스트를 유지해야 하므로 요소 삽입이 `HashMap`보다 시간이 더 걸리지만, 이중 연결 리스트로 앞뒤 노드 관계가 명확해서 반복 효율은 `HashMap`보다 훨씬 높습니다. 다만 데이터 양이 이렇게 방대한데도 전체적으로 차이가 크지는 않습니다.

```bash
map time putVal: 5880
linkedHashMap putVal time: 7567
map get time: 143
linkedHashMap get time: 67
63208969074998
```

## LinkedHashMap 면접 질문

### LinkedHashMap이란 무엇인가요?

`LinkedHashMap`은 Java 컬렉션 프레임워크에서 `HashMap`의 하위 클래스로, `HashMap`의 모든 속성과 메서드를 상속하며 `HashMap`을 기반으로 `afterNodeRemoval`, `afterNodeInsertion`, `afterNodeAccess` 메서드를 재정의했습니다. 이를 통해 삽입 순서와 접근 순서를 유지하는 특성을 갖게 되었습니다.

### LinkedHashMap은 어떻게 삽입 순서대로 요소를 반복하나요?

`LinkedHashMap`은 기본적으로 삽입 순서대로 요소를 반복합니다. `LinkedHashMap`은 내부적으로 요소의 삽입 순서를 기록하는 이중 연결 리스트를 유지하므로, 이터레이터로 요소를 반복하면 요소의 순서가 처음 삽입된 순서와 같습니다.

### LinkedHashMap은 어떻게 접근 순서대로 요소를 반복하나요?

`LinkedHashMap`은 생성자의 `accessOrder` 매개변수로 접근 순서대로 요소를 반복하도록 지정할 수 있습니다. `accessOrder`가 true이면 요소에 접근할 때마다 그 요소가 연결 리스트의 끝으로 이동하므로, 다음에 그 요소에 접근하면 연결 리스트의 마지막 요소가 되어 접근 순서대로 요소를 반복하게 됩니다.

### LinkedHashMap으로 LRU 캐시를 어떻게 구현하나요?

`accessOrder`를 true로 설정하고 `removeEldestEntry` 메서드를 재정의하여 연결 리스트 크기가 용량을 초과하면 true를 반환하게 합니다. 그러면 요소에 접근할 때마다 그 요소가 연결 리스트 끝으로 이동합니다. 삽입 연산으로 `removeEldestEntry`가 true를 반환하면 캐시가 가득 찬 것으로 간주되어 `LinkedHashMap`이 연결 리스트의 첫 요소를 제거하며, 이렇게 LRU 캐시를 구현할 수 있습니다.

### LinkedHashMap과 HashMap은 어떻게 다른가요?

`LinkedHashMap`과 `HashMap`은 모두 Java 컬렉션 프레임워크에서 Map 인터페이스의 구현 클래스입니다. 가장 큰 차이는 요소를 반복하는 순서입니다. `HashMap`은 요소의 반복 순서가 정해져 있지 않지만, `LinkedHashMap`은 삽입 순서 또는 접근 순서대로 요소를 반복하는 기능을 제공합니다. 또한 `LinkedHashMap`은 내부적으로 요소의 삽입 순서나 접근 순서를 기록하는 이중 연결 리스트를 유지하지만 `HashMap`에는 이 연결 리스트가 없습니다. 따라서 `LinkedHashMap`의 삽입 성능은 `HashMap`보다 약간 낮을 수 있지만, 더 많은 기능을 제공하며 반복 효율은 `HashMap`보다 더 높습니다.

## 참고 문헌

- LinkedHashMap 소스 코드 상세 분석(JDK1.8)(중국어 글): <https://www.imooc.com/article/22931>
- HashMap과 LinkedHashMap(중국어 글): <https://www.cnblogs.com/Spground/p/8536148.html>
- LinkedHashMap 소스 코드에서 비롯된 LRU 캐시(중국어 글): <https://leetcode.cn/problems/lru-cache/solution/yuan-yu-linkedhashmapyuan-ma-by-jeromememory/>
