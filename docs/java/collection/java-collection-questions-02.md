---
title: Java 컬렉션 면접 질문 총정리 (하)
description: Java 컬렉션 고빈도 면접 질문 - HashMap 내부 원리, 레드-블랙 트리 변환, 해시 충돌 해결, ConcurrentHashMap의 스레드 안전 메커니즘, Hashtable과의 차이 등 핵심 지식을 깊이 있게 분석합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: HashMap,ConcurrentHashMap,Hashtable,레드-블랙 트리,해시 충돌,스레드 안전,컬렉션 면접 질문
---

## Map(중요)

### ⭐️ HashMap과 Hashtable의 차이

- **스레드 안전 여부:** `HashMap`은 스레드 안전하지 않고, `Hashtable`은 스레드 안전합니다. `Hashtable` 내부의 메서드는 거의 모두 `synchronized`로 수식되어 있기 때문입니다. (스레드 안전성이 필요하다면 `ConcurrentHashMap`을 사용하세요!)
- **효율:** 스레드 안전성 때문에 `HashMap`이 `Hashtable`보다 조금 더 효율적입니다. 또한 `Hashtable`은 사실상 도태되었으므로 코드에서 사용하지 마세요.
- **Null key와 Null value 지원 여부:** `HashMap`은 null key와 null value를 저장할 수 있습니다. 다만 null 키는 하나만 가능하고, null 값은 여러 개 가능합니다. Hashtable은 null 키와 null 값을 허용하지 않으며, 사용하면 `NullPointerException`이 발생합니다.
- **초기 용량과 확장 시 용량 증가 방식의 차이:** ① 생성할 때 초기 용량을 지정하지 않으면 `Hashtable`의 기본 초기 크기는 11이고, 이후 확장될 때마다 용량이 기존의 2n+1이 됩니다. `HashMap`의 기본 초기 크기는 16이며, 이후 확장될 때마다 용량이 기존의 2배가 됩니다. ② 생성할 때 초기 용량을 지정하면 `Hashtable`은 지정한 크기를 그대로 사용하지만, `HashMap`은 이를 2의 거듭제곱 크기로 확장합니다(`HashMap`의 `tableSizeFor()` 메서드가 보장하며, 소스 코드는 아래에 있습니다). 즉 `HashMap`은 항상 2의 거듭제곱을 해시 테이블의 크기로 사용하며, 왜 2의 거듭제곱인지는 뒤에서 설명합니다.
- **내부 데이터 구조:** JDK1.8 이후의 `HashMap`은 해시 충돌을 해결하는 방식이 크게 바뀌었습니다. 연결 리스트 길이가 임계값(기본값 8)보다 커지면 연결 리스트를 레드-블랙 트리로 변환하여(변환 전에 현재 배열의 길이가 64보다 작으면 레드-블랙 트리로 바꾸는 대신 먼저 배열을 확장합니다) 검색 시간을 줄입니다(이 과정은 뒤에서 소스 코드와 함께 분석합니다). `Hashtable`에는 이런 메커니즘이 없습니다.
- **해시 함수 구현:** `HashMap`은 해시 값의 상위 비트와 하위 비트를 섞는 교란(perturbation) 처리를 하여 충돌을 줄이지만, `Hashtable`은 키의 `hashCode()` 값을 그대로 사용합니다.

**`HashMap`의 초기 용량을 받는 생성자:**

```java
    public HashMap(int initialCapacity, float loadFactor) {
        if (initialCapacity < 0)
            throw new IllegalArgumentException("Illegal initial capacity: " +
                                               initialCapacity);
        if (initialCapacity > MAXIMUM_CAPACITY)
            initialCapacity = MAXIMUM_CAPACITY;
        if (loadFactor <= 0 || Float.isNaN(loadFactor))
            throw new IllegalArgumentException("Illegal load factor: " +
                                               loadFactor);
        this.loadFactor = loadFactor;
        this.threshold = tableSizeFor(initialCapacity);
    }
     public HashMap(int initialCapacity) {
        this(initialCapacity, DEFAULT_LOAD_FACTOR);
    }
```

아래 메서드는 `HashMap`이 항상 2의 거듭제곱을 해시 테이블의 크기로 사용하도록 보장합니다.

```java
/**
 * Returns a power of two size for the given target capacity.
 */
static final int tableSizeFor(int cap) {
    int n = cap - 1;
    n |= n >>> 1;
    n |= n >>> 2;
    n |= n >>> 4;
    n |= n >>> 8;
    n |= n >>> 16;
    return (n < 0) ? 1 : (n >= MAXIMUM_CAPACITY) ? MAXIMUM_CAPACITY : n + 1;
}
```

### HashMap과 HashSet의 차이

`HashSet` 소스 코드를 본 적이 있다면 `HashSet`의 내부가 `HashMap`을 기반으로 구현되어 있다는 것을 알 것입니다. (`HashSet`의 소스 코드는 매우 짧습니다. `clone()`, `writeObject()`, `readObject()`만 `HashSet`이 직접 구현해야 하고, 나머지 메서드는 모두 `HashMap`의 메서드를 그대로 호출하기 때문입니다.)

|               `HashMap`                |                                                        `HashSet`                                                         |
| :------------------------------------: | :----------------------------------------------------------------------------------------------------------------------: |
|           `Map` 인터페이스 구현            |                                                     `Set` 인터페이스 구현                                                      |
|               키-값 쌍 저장               |                                                        객체만 저장                                                        |
|     `put()`을 호출해 map에 요소 추가      |                                           `add()` 메서드를 호출해 `Set`에 요소 추가                                            |
| `HashMap`은 키(Key)로 `hashcode`를 계산 | `HashSet`은 멤버 객체로 `hashcode` 값을 계산합니다. 두 객체의 `hashcode`가 같을 수도 있으므로 `equals()` 메서드로 객체의 동등성을 판단합니다 |

### ⭐️ HashMap과 TreeMap의 차이

`TreeMap`과 `HashMap`은 모두 `AbstractMap`을 상속하지만, `TreeMap`은 `NavigableMap` 인터페이스와 `SortedMap` 인터페이스도 구현한다는 점에 주의해야 합니다.

![TreeMap 상속 관계도](https://oss.javaguide.cn/github/javaguide/java/collection/treemap_hierarchy.png)

`NavigableMap` 인터페이스를 구현함으로써 `TreeMap`은 컬렉션 내부 요소를 검색하는 능력을 갖게 됩니다.

`NavigableMap` 인터페이스는 키-값 쌍을 탐색하고 조작하는 다양한 메서드를 제공합니다.

1. **방향성 검색**: `ceilingEntry()`, `floorEntry()`, `higherEntry()`, `lowerEntry()` 등의 메서드로 주어진 키보다 크거나 같은, 작거나 같은, 엄격히 큰, 엄격히 작은 가장 가까운 키-값 쌍을 찾을 수 있습니다.
2. **부분 집합 연산**: `subMap()`, `headMap()`, `tailMap()` 메서드는 전체 컬렉션을 복사하지 않고도 원본 컬렉션의 부분 집합 뷰를 효율적으로 만들 수 있습니다.
3. **역순 뷰**: `descendingMap()` 메서드는 역순 `NavigableMap` 뷰를 반환하므로 `TreeMap` 전체를 거꾸로 순회할 수 있습니다.
4. **경계 연산**: `firstEntry()`, `lastEntry()`, `pollFirstEntry()`, `pollLastEntry()` 등의 메서드로 요소에 편리하게 접근하고 제거할 수 있습니다.

이 메서드들은 모두 레드-블랙 트리 자료구조의 특성을 바탕으로 구현됩니다. 레드-블랙 트리는 균형 상태를 유지하므로 검색 연산의 시간 복잡도가 O(log n)임을 보장하며, 덕분에 `TreeMap`은 정렬된 컬렉션의 검색 문제를 처리하는 강력한 도구가 됩니다.

`SortedMap` 인터페이스를 구현함으로써 `TreeMap`은 컬렉션 내 요소를 키 기준으로 정렬하는 능력을 갖게 됩니다. 기본값은 key의 오름차순 정렬이지만, 정렬에 사용할 비교자(Comparator)를 지정할 수도 있습니다. 예제 코드는 다음과 같습니다.

```java
/**
 * @author shuang.kou
 * @createTime 2020년 06월 15일 17:02:00
 */
public class Person {
    private Integer age;

    public Person(Integer age) {
        this.age = age;
    }

    public Integer getAge() {
        return age;
    }


    public static void main(String[] args) {
        TreeMap<Person, String> treeMap = new TreeMap<>(new Comparator<Person>() {
            @Override
            public int compare(Person person1, Person person2) {
                int num = person1.getAge() - person2.getAge();
                return Integer.compare(num, 0);
            }
        });
        treeMap.put(new Person(3), "person1");
        treeMap.put(new Person(18), "person2");
        treeMap.put(new Person(35), "person3");
        treeMap.put(new Person(16), "person4");
        treeMap.entrySet().stream().forEach(personStringEntry -> {
            System.out.println(personStringEntry.getValue());
        });
    }
}
```

출력:

```plain
person1
person4
person2
person3
```

`TreeMap`의 요소가 `Person`의 age 필드 기준 오름차순으로 정렬되어 있음을 알 수 있습니다.

위에서는 익명 내부 클래스를 전달하는 방식으로 구현했는데, 코드를 Lambda 표현식으로 바꿔 구현할 수도 있습니다.

```java
TreeMap<Person, String> treeMap = new TreeMap<>((person1, person2) -> {
  int num = person1.getAge() - person2.getAge();
  return Integer.compare(num, 0);
});
```

**정리하면, `HashMap`과 비교했을 때 `TreeMap`은 컬렉션 내 요소를 키 기준으로 정렬하는 능력과 컬렉션 내부 요소를 검색하는 능력이 추가되었습니다.**

### HashSet은 중복을 어떻게 검사하나요?

다음 내용은 원작자의 Java 입문서인 《Head First Java》(영어 원서) 2판에서 발췌한 것입니다.

> `HashSet`에 객체를 추가하면 `HashSet`은 먼저 객체의 `hashcode` 값을 계산해 객체를 넣을 위치를 판단하고, 이미 추가된 다른 객체들의 `hashcode` 값과도 비교합니다. 일치하는 `hashcode`가 없으면 `HashSet`은 객체가 중복되지 않는다고 가정합니다. 그러나 `hashcode` 값이 같은 객체가 발견되면 `equals()` 메서드를 호출해 `hashcode`가 같은 객체들이 정말로 같은지 확인합니다. 둘이 같다면 `HashSet`은 추가 연산을 성공시키지 않습니다.

JDK1.8에서 `HashSet`의 `add()` 메서드는 단순히 `HashMap`의 `put()` 메서드를 호출하고, 반환값을 확인해 중복 요소가 있는지 판단합니다. `HashSet`의 소스 코드를 직접 살펴보겠습니다.

```java
// Returns: true if this set did not already contain the specified element
// 반환값: set에 add한 요소가 들어 있지 않았을 때 true 반환
public boolean add(E e) {
        return map.put(e, PRESENT)==null;
}
```

`HashMap`의 `putVal()` 메서드에도 다음과 같은 설명이 있습니다.

```java
// Returns : previous value, or null if none
// 반환값: 삽입 위치에 요소가 없으면 null을 반환하고, 그렇지 않으면 이전 요소를 반환
final V putVal(int hash, K key, V value, boolean onlyIfAbsent,
                   boolean evict) {
...
}
```

즉 JDK1.8에서 `HashSet`에 이미 같은 요소가 존재하면 내부 `HashMap`은 기존 키를 유지하고 `HashSet#add()`는 `false`를 반환합니다. 존재하지 않을 때만 요소를 새로 추가하고 `true`를 반환합니다.

### ⭐️ HashMap의 내부 구현

#### JDK1.8 이전

JDK1.8 이전의 `HashMap` 내부는 **배열과 연결 리스트**를 결합해서 사용하는 **연결 리스트 해시(chained hashing)** 방식이었습니다. HashMap은 key의 `hashcode`를 교란 함수로 처리해 hash 값을 얻고, `(n - 1) & hash`로 현재 요소가 저장될 위치를 판단합니다(여기서 n은 배열의 길이입니다). 현재 위치에 요소가 이미 있다면 그 요소와 저장하려는 요소의 hash 값 및 key가 같은지 확인하여, 같으면 바로 덮어쓰고 다르면 체이닝(chaining)으로 충돌을 해결합니다.

`HashMap`의 교란 함수(`hash` 메서드)는 해시 값의 분포를 최적화하는 데 사용됩니다. 원래의 `hashCode()`에 추가 처리를 해서, 나쁘게 구현된 `hashCode()` 때문에 발생하는 충돌을 줄이고 데이터 분포의 균일성을 높입니다.

**JDK 1.8 HashMap의 hash 메서드 소스 코드:**

JDK 1.8의 hash 메서드는 JDK 1.7의 hash 메서드보다 단순해졌지만 원리는 같습니다.

```java
    static final int hash(Object key) {
      int h;
      // key.hashCode(): 해시 값, 즉 hashcode를 반환
      // ^: 비트 XOR
      // >>>: 부호 없는 오른쪽 시프트, 부호 비트를 무시하고 빈 자리를 모두 0으로 채움
      return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
  }
```

JDK1.7 HashMap의 hash 메서드 소스 코드와 비교해 보겠습니다.

```java
static int hash(int h) {
    // This function ensures that hashCodes that differ only by
    // constant multiples at each bit position have a bounded
    // number of collisions (approximately 8 at default load factor).

    h ^= (h >>> 20) ^ (h >>> 12);
    return h ^ (h >>> 7) ^ (h >>> 4);
}
```

JDK1.8의 hash 메서드와 비교하면 JDK 1.7의 hash 메서드는 4번 교란하기 때문에 성능이 아주 조금 떨어집니다.

**"체이닝(Chaining)"** 이란 연결 리스트와 배열을 결합한 방식입니다. 즉 연결 리스트 배열을 만들고, 배열의 각 칸이 하나의 연결 리스트가 됩니다. 해시 충돌이 발생하면 충돌한 값을 연결 리스트에 추가하면 됩니다.

![jdk1.8 이전의 내부 구조 - HashMap](../../images/oss/github/javaguide/java/collection/jdk1.7_hashmap.png)

#### JDK1.8 이후

이전 버전과 비교해 JDK1.8 이후에는 해시 충돌을 해결하는 방식이 크게 바뀌었습니다. 연결 리스트 길이가 임계값(기본값 8)보다 커지면(연결 리스트를 레드-블랙 트리로 바꾸기 전에 현재 배열의 길이가 64보다 작으면 레드-블랙 트리로 바꾸는 대신 먼저 배열을 확장합니다) 연결 리스트를 레드-블랙 트리로 변환합니다.

이렇게 하는 목적은 검색 시간을 줄이는 것입니다. 연결 리스트의 조회 효율은 O(n)(n은 연결 리스트의 길이)이고, 레드-블랙 트리는 자가 균형 이진 탐색 트리로서 조회 효율이 O(log n)입니다. 연결 리스트가 짧을 때는 O(n)과 O(log n)의 성능 차이가 크지 않지만, 연결 리스트가 길어지면 조회 성능이 크게 떨어집니다.

![jdk1.8 이후의 내부 구조 - HashMap](../../images/oss/github/javaguide/java/collection/jdk1.8_hashmap.png)

**왜 바로 레드-블랙 트리로 바꾸지 않고 확장을 우선할까요?**

배열을 확장하면 해시 충돌 발생 확률을 줄일 수 있고(즉 요소를 새로운 더 큰 배열에 다시 분산시킵니다), 대부분의 경우 바로 레드-블랙 트리로 변환하는 것보다 효율적입니다.

레드-블랙 트리는 자가 균형을 유지해야 하므로 유지 비용이 높습니다. 또한 레드-블랙 트리를 너무 일찍 도입하면 오히려 복잡도만 높아집니다.

**왜 임계값으로 8과 64를 선택했을까요?**

1. 푸아송 분포에 따르면 연결 리스트 길이가 8에 도달할 확률은 극히 낮습니다(천만분의 일 미만). 대부분의 경우 연결 리스트 길이는 8을 넘지 않습니다. 임계값을 8로 설정하면 성능과 공간 효율의 균형을 맞출 수 있습니다.
2. 배열 길이 임계값 64 역시 실무에서 검증된 경험값입니다. 작은 배열에서는 확장 비용이 낮으므로 확장을 우선하면 레드-블랙 트리를 너무 일찍 도입하는 것을 피할 수 있습니다. 배열 크기가 64에 도달하면 충돌 확률이 높아지므로 이때부터 레드-블랙 트리의 성능 이점이 드러나기 시작합니다.

> TreeMap, TreeSet 그리고 JDK1.8 이후의 HashMap은 내부적으로 모두 레드-블랙 트리를 사용합니다. 레드-블랙 트리는 이진 탐색 트리의 결함을 해결하기 위한 것으로, 이진 탐색 트리는 경우에 따라 선형 구조로 퇴화할 수 있기 때문입니다.

소스 코드와 함께 `HashMap`에서 연결 리스트가 레드-블랙 트리로 변환되는 과정을 분석해 보겠습니다.

![HashMap 삽입 시 treeifyBin이 호출되었을 때 배열 길이가 64보다 작으면 먼저 확장한다](./images/hashmap-source-code/hashmap-put-flow.svg)

**1. `putVal` 메서드에서 연결 리스트를 레드-블랙 트리로 바꿀지 판단하는 로직.**

연결 리스트의 길이가 8보다 커지면 `treeifyBin`(레드-블랙 트리 변환) 로직을 실행합니다.

```java
// 연결 리스트 순회
for (int binCount = 0; ; ++binCount) {
    // 연결 리스트의 마지막 노드까지 순회한 경우
    if ((e = p.next) == null) {
        p.next = newNode(hash, key, value, null);
        // 연결 리스트의 요소 개수가 TREEIFY_THRESHOLD(8)보다 크면
        if (binCount >= TREEIFY_THRESHOLD - 1) // -1 for 1st
            // 레드-블랙 트리 변환 (바로 레드-블랙 트리로 변환되는 것은 아님)
            treeifyBin(tab, hash);
        break;
    }
    if (e.hash == hash &&
        ((k = e.key) == key || (key != null && key.equals(k))))
        break;
    p = e;
}
```

**2. `treeifyBin` 메서드에서 실제로 레드-블랙 트리로 변환할지 판단.**

```java
final void treeifyBin(Node<K,V>[] tab, int hash) {
    int n, index; Node<K,V> e;
    // 현재 배열의 길이가 64보다 작은지 판단
    if (tab == null || (n = tab.length) < MIN_TREEIFY_CAPACITY)
        // 현재 배열의 길이가 64보다 작으면 먼저 배열을 확장
        resize();
    else if ((e = tab[index = (n - 1) & hash]) != null) {
        // 그렇지 않을 때만 리스트를 레드-블랙 트리로 변환

        TreeNode<K,V> hd = null, tl = null;
        do {
            TreeNode<K,V> p = replacementTreeNode(e, null);
            if (tl == null)
                hd = p;
            else {
                p.prev = tl;
                tl.next = p;
            }
            tl = p;
        } while ((e = e.next) != null);
        if ((tab[index] = hd) != null)
            hd.treeify(tab);
    }
}
```

연결 리스트를 레드-블랙 트리로 변환하기 전에 현재 배열의 길이가 64보다 작은지 확인하며, 작다면 레드-블랙 트리로 변환하는 대신 먼저 배열을 확장합니다.

### ⭐️ HashMap의 길이는 왜 2의 거듭제곱일까요

`HashMap`의 저장과 조회를 효율적으로 하고 충돌을 줄이려면 데이터가 최대한 균등하게 분포되도록 해야 합니다. 해시 값은 Java에서 보통 `int`로 표현하며 범위는 `-2147483648 ~ 2147483647`로, 앞뒤를 합치면 약 40억 개의 매핑 공간입니다. 해시 함수의 매핑이 어느 정도 균등하고 느슨하다면 일반적인 애플리케이션에서 충돌은 거의 발생하지 않습니다. 하지만 문제는 길이가 40억인 배열은 메모리에 올릴 수 없다는 점입니다. 따라서 이 해시 값을 그대로 사용할 수 없습니다. 사용하기 전에 배열 길이로 나머지(모듈로) 연산을 해서, 그 나머지를 저장할 위치, 즉 해당 배열 인덱스로 써야 합니다.

**이 알고리즘은 어떻게 설계해야 할까요?**

가장 먼저 떠오르는 것은 % 나머지 연산을 사용하는 것입니다. 음수가 아닌 `hash`에 대해 `length`가 2의 거듭제곱이면 `hash % length`는 `hash & (length - 1)`과 같습니다. `HashMap`은 후자로 배열 인덱스를 계산합니다.

위에서 말한 비트 연산이 나머지 연산보다 효율적이라는 점 외에, 더 중요한 이유는 **길이가 2의 거듭제곱이면 `HashMap`이 확장될 때 더 균등하게 분포시킬 수 있다**는 것입니다. 예를 들면 다음과 같습니다.

- length = 8일 때 length - 1 = 7의 이진수는 `0111`
- length = 16일 때 length - 1 = 15의 이진수는 `1111`

이때 `HashMap`에 원래 저장되어 있던 요소의 새 배열 위치를 `hash&(length-1)`로 계산하면, hash의 (오른쪽에서 센) 네 번째 이진 비트에 따라 두 가지 경우가 생깁니다.

1. 네 번째 이진 비트가 0이면 배열 위치가 바뀌지 않습니다. 즉 현재 요소는 새 배열과 기존 배열에서 같은 위치에 있습니다.
2. 네 번째 이진 비트가 1이면 배열 위치가 새 배열이 확장되면서 추가된 부분에 놓입니다.

예를 들어 보겠습니다.

```plain
어떤 요소의 해시 값이 10101100이라고 가정

기존 배열에서의 요소 위치 계산:
hash        = 10101100
length - 1  = 00000111
& -----------------
index       = 00000100  (4)

새 배열에서의 요소 위치 계산:
hash        = 10101100
length - 1  = 00001111
& -----------------
index       = 00001100  (12)

네 번째 비트(오른쪽에서 셈)를 보면:
1. 상위 비트가 0: 위치가 바뀌지 않음.
2. 상위 비트가 1: 새 위치로 이동(기존 인덱스 위치 + 기존 용량).
```

![HashMap이 버킷 8개에서 16개로 확장될 때, 기존 버킷 4의 두 노드가 hash의 오른쪽에서 네 번째 비트에 따라 버킷 4와 버킷 12로 나뉘는 모습](./images/hashmap-source-code/hashmap-resize-split.svg)

⚠️주의: 여기서 든 예시는 네 번째 이진 비트를 보지만, 더 정확히는 (오른쪽에서 센) 상위 비트를 보는 것입니다. 예를 들어 `length = 32`이면 `length - 1 = 31`이고 이진수는 `11111`이므로 이때는 다섯 번째 이진 비트를 봅니다.

즉 확장 후에, 기존 배열 요소의 hash 값이 비교적 균등하다면(hash 값이 균등한지는 앞서 설명한 객체의 `hashcode()` 메서드와 교란 함수에 달려 있습니다) 새 배열의 요소도 비교적 균등하게 분배됩니다. 가장 좋은 경우에는 절반이 새 배열의 앞쪽 절반에, 나머지 절반이 뒤쪽 절반에 위치하게 됩니다.

이 덕분에 확장 메커니즘도 단순하고 효율적이 됩니다. 확장 후에는 해시 값 상위 비트의 변화만 확인하면 요소의 새 위치를 결정할 수 있고, 위치가 그대로이거나(상위 비트가 0), 새 위치로 이동합니다(상위 비트가 1, 기존 인덱스 위치 + 기존 용량).

마지막으로 `HashMap`의 길이가 2의 거듭제곱인 이유를 간단히 정리하겠습니다.

1. 비트 연산의 효율이 더 높음: 비트 연산(&)이 나머지 연산(%)보다 효율적입니다. 음수가 아닌 `hash`에 대해 길이가 2의 거듭제곱이면 `hash % length`는 `hash & (length - 1)`과 같습니다.
2. 해시 값의 균등 분포를 더 잘 보장: 확장 후 기존 배열 요소의 hash 값이 비교적 균등하다면 새 배열 요소도 비교적 균등하게 분배되며, 가장 좋은 경우에는 절반이 새 배열의 앞쪽 절반에, 나머지 절반이 뒤쪽 절반에 위치합니다.
3. 확장 메커니즘이 단순하고 효율적: 확장 후 해시 값 상위 비트의 변화만 확인하면 요소의 새 위치를 결정할 수 있으며, 위치가 그대로이거나(상위 비트가 0) 새 위치로 이동합니다(상위 비트가 1, 기존 인덱스 위치 + 기존 용량).

### ⭐️ HashMap의 멀티스레드 조작으로 인한 무한 루프 문제

JDK1.7 및 그 이전 버전의 `HashMap`은 멀티스레드 환경에서 확장 시 무한 루프 문제가 발생할 수 있습니다. 한 버킷에 확장해야 할 요소가 여러 개 있을 때 여러 스레드가 동시에 연결 리스트를 조작하면, 헤드 삽입(head insertion) 방식 때문에 연결 리스트의 노드가 잘못된 위치를 가리키게 되어 순환 연결 리스트가 만들어질 수 있고, 그 결과 요소 조회 연산이 무한 루프에 빠져 끝나지 않게 됩니다.

이 문제를 해결하기 위해 JDK1.8 버전의 HashMap은 헤드 삽입 대신 테일 삽입(tail insertion)을 사용하여 연결 리스트가 뒤집히는 것을 방지했습니다. 삽입되는 노드가 항상 연결 리스트의 끝에 놓이므로 연결 리스트의 순환 구조를 피할 수 있습니다. 하지만 멀티스레드 환경에서 `HashMap`을 사용하면 여전히 데이터 덮어쓰기 문제가 있으므로 사용하지 않는 것이 좋습니다. 동시성 환경에서는 `ConcurrentHashMap`을 권장합니다.

일반적인 면접에서는 이 정도로 소개하면 충분하며, 온갖 세부 사항을 외울 필요는 없고 개인적으로도 외울 필요가 없다고 생각합니다. `HashMap` 확장으로 인한 무한 루프 문제를 자세히 알고 싶다면 하오쯔슈(Haozi 아저씨)의 이 글을 참고하세요: [Java HashMap의 무한 루프(중국어 글)](https://coolshell.cn/articles/9606.html).

### ⭐️ HashMap은 왜 스레드 안전하지 않을까요?

`HashMap`은 스레드 안전하지 않습니다. 멀티스레드 환경에서 `HashMap`에 동시 쓰기 연산을 하면 두 가지 주요 문제가 발생할 수 있습니다.

1. **데이터 손실**: 동시 `put` 연산으로 한 스레드의 쓰기가 다른 스레드에 의해 덮어써질 수 있습니다.
2. **무한 루프**: JDK 7 및 그 이전 버전에서는 동시 확장 시 헤드 삽입으로 인해 연결 리스트에 순환이 생길 수 있고, 그 결과 `get` 연산에서 무한 루프가 발생하며 CPU가 100%까지 치솟습니다.

데이터 손실은 JDK1.7과 JDK 1.8 모두에 존재하며, 여기서는 JDK 1.8을 예로 설명합니다.

JDK 1.8 이후 `HashMap`에서는 여러 키-값 쌍이 같은 버킷(bucket)에 할당될 수 있고, 연결 리스트나 레드-블랙 트리 형태로 저장됩니다. 여러 스레드가 `HashMap`에 `put` 연산을 하면 스레드 안전하지 않으며, 구체적으로는 데이터가 덮어써질 위험이 있습니다.

예를 들어 보겠습니다.

- 두 스레드 1, 2가 동시에 put 연산을 하고 해시 충돌이 발생합니다(hash 함수로 계산한 삽입 인덱스가 같습니다).
- 서로 다른 스레드는 서로 다른 타임 슬라이스에 CPU 실행 기회를 얻을 수 있습니다. 현재 스레드 1이 해시 충돌 판단을 끝낸 뒤 타임 슬라이스를 소진해 일시 중단되고, 스레드 2가 먼저 삽입 연산을 완료합니다.
- 이후 스레드 1이 타임 슬라이스를 얻으면, 이미 hash 충돌 판단을 마친 상태이므로 바로 삽입을 수행하고, 그 결과 스레드 2가 삽입한 데이터가 스레드 1에 의해 덮어써집니다.

```java
public V put(K key, V value) {
    return putVal(hash(key), key, value, false, true);
}

final V putVal(int hash, K key, V value, boolean onlyIfAbsent,
                   boolean evict) {
    // ...
    // hash 충돌 발생 여부 판단
    // (n - 1) & hash로 요소가 저장될 버킷을 결정하고, 버킷이 비어 있으면 새 노드를 생성해 버킷에 넣음(이때 이 노드는 배열에 놓임)
    if ((p = tab[i = (n - 1) & hash]) == null)
        tab[i] = newNode(hash, key, value, null);
    // 버킷에 이미 요소가 존재함 (hash 충돌 처리)
    else {
    // ...
}
```

또 다른 경우로, 두 스레드가 동시에 `put` 연산을 해서 `size` 값이 올바르지 않게 되는 상황이 있습니다.

1. 스레드 1이 `if(++size > threshold)` 판단을 실행할 때 `size` 값이 10이었다고 가정하고, 타임 슬라이스가 소진되어 일시 중단됩니다.
2. 스레드 2도 `if(++size > threshold)` 판단을 실행해 `size` 값 10을 얻고, 해당 버킷에 요소를 삽입한 뒤 `size` 값을 11로 갱신합니다.
3. 이후 스레드 1이 타임 슬라이스를 얻어 마찬가지로 요소를 버킷에 넣고 size 값을 11로 갱신합니다.
4. 스레드 1, 2가 각각 `put` 연산을 한 번씩 실행했지만 `size` 값은 1만 증가했습니다. 이때 카운트의 갱신 손실(lost update)이 발생한 것이며, `size` 결과만으로 실제로 몇 개의 요소가 삽입되었는지 판단해서는 안 됩니다.

```java
public V put(K key, V value) {
    return putVal(hash(key), key, value, false, true);
}

final V putVal(int hash, K key, V value, boolean onlyIfAbsent,
                   boolean evict) {
    // ...
    // 실제 크기가 임계값보다 크면 확장
    if (++size > threshold)
        resize();
    // 삽입 후 콜백
    afterNodeInsertion(evict);
    return null;
}
```

### HashMap의 일반적인 순회 방식은?

[HashMap의 7가지 순회 방식과 성능 분석!(중국어 글)](https://mp.weixin.qq.com/s/zQBN3UvJDhRTKP6SzcZFKw)

**🐛 정정 (참고: 원본 저장소의 중국어 이슈 [issue#1411](https://github.com/Snailclimb/JavaGuide/issues/1411))**:

이 글의 parallelStream 순회 방식 성능 분석에는 오류가 있습니다. 결론부터 말하면 **블로킹이 있을 때 parallelStream의 성능이 가장 높고, 블로킹이 없을 때 parallelStream의 성능이 가장 낮습니다**.

순회에 블로킹이 없을 때 parallelStream의 성능이 가장 낮습니다.

```plain
Benchmark               Mode  Cnt     Score      Error  Units
Test.entrySet           avgt    5   288.651 ±   10.536  ns/op
Test.keySet             avgt    5   584.594 ±   21.431  ns/op
Test.lambda             avgt    5   221.791 ±   10.198  ns/op
Test.parallelStream     avgt    5  6919.163 ± 1116.139  ns/op
```

블로킹 코드 `Thread.sleep(10)`을 추가하면 그제야 parallelStream의 성능이 가장 높아집니다.

```plain
Benchmark               Mode  Cnt           Score          Error  Units
Test.entrySet           avgt    5  1554828440.000 ± 23657748.653  ns/op
Test.keySet             avgt    5  1550612500.000 ±  6474562.858  ns/op
Test.lambda             avgt    5  1551065180.000 ± 19164407.426  ns/op
Test.parallelStream     avgt    5   186345456.667 ±  3210435.590  ns/op
```

### ⭐️ ConcurrentHashMap과 Hashtable의 차이

`ConcurrentHashMap`과 `Hashtable`의 차이는 주로 스레드 안전성을 구현하는 방식이 다르다는 점에서 드러납니다.

- **내부 데이터 구조:** JDK1.7의 `ConcurrentHashMap`은 내부적으로 **분할된 배열 + 연결 리스트**로 구현되며, JDK1.8에서는 `HashMap`과 같은 구조인 배열 + 연결 리스트/레드-블랙 이진 트리를 사용합니다. `Hashtable`과 JDK1.8 이전의 `HashMap`은 내부 데이터 구조가 비슷하게 **배열 + 연결 리스트** 형태입니다. 배열이 HashMap의 본체이고, 연결 리스트는 주로 해시 충돌을 해결하기 위해 존재합니다.
- **스레드 안전성 구현 방식(중요):**
  - JDK1.7에서 `ConcurrentHashMap`은 전체 버킷 배열을 여러 구간(`Segment`, 세그먼트 락)으로 분할하고, 각 락이 컨테이너의 일부 데이터만 잠급니다(아래에 도식이 있습니다). 여러 스레드가 컨테이너 안의 서로 다른 데이터 구간에 접근하면 락 경합이 발생하지 않으므로 동시 접근 효율이 높아집니다.
  - JDK1.8에서 `ConcurrentHashMap`은 `Segment` 개념을 버리고 `Node` 배열 + 연결 리스트 + 레드-블랙 트리 구조로 직접 구현하며, 동시성 제어에는 `synchronized`와 CAS를 사용합니다. (JDK1.6 이후 `synchronized` 락은 많은 최적화가 이루어졌습니다.) 전체적으로 최적화된 스레드 안전 `HashMap`처럼 보이며, JDK1.8에서도 `Segment` 자료구조를 볼 수 있지만 속성이 단순화되었고 구버전과의 호환을 위해서만 남아 있습니다.
  - **`Hashtable`(하나의 락)**: `synchronized`로 스레드 안전성을 보장하므로 효율이 매우 낮습니다. 한 스레드가 동기화 메서드에 접근하고 있을 때 다른 스레드도 동기화 메서드에 접근하면 블로킹 또는 폴링 상태에 들어갈 수 있습니다. 예를 들어 한 스레드가 put으로 요소를 추가하는 동안 다른 스레드는 put으로 요소를 추가할 수도, get을 사용할 수도 없으며, 경합이 심해질수록 효율이 떨어집니다.

이제 두 구현의 내부 데이터 구조를 비교하는 그림을 살펴보겠습니다.

**Hashtable**:

![Hashtable의 내부 구조](../../images/oss/github/javaguide/java/collection/jdk1.7_hashmap.png)

<p style="text-align:right;font-size:13px;color:gray">https://www.cnblogs.com/chengxiao/p/6842045.html></p>

**JDK1.7의 ConcurrentHashMap**:

![Java7 ConcurrentHashMap 저장 구조](../../images/oss/github/javaguide/java/collection/java7_concurrenthashmap.png)

`ConcurrentHashMap`은 `Segment` 배열 구조와 `HashEntry` 배열 구조로 이루어져 있습니다.

`Segment` 배열의 각 요소는 `HashEntry` 배열을 하나씩 포함하며, 각 `HashEntry` 배열은 연결 리스트 구조입니다.

**JDK1.8의 ConcurrentHashMap**:

![확장 중이 아닐 때는 빈 버킷에 CAS로 첫 노드를 설치하고, 비어 있지 않은 버킷은 버킷 헤드를 잠근 뒤 다시 확인하여 연결 리스트를 갱신하거나 TreeBin이 레드-블랙 트리를 조작합니다](../../images/oss/github/javaguide/java/collection/concurrent-map-write-bins.svg)

JDK 8의 `ConcurrentHashMap`은 `Node` 배열을 사용합니다. 일반 연결 리스트 버킷의 버킷 헤드는 연결 리스트의 첫 노드이고, 트리 버킷의 버킷 헤드는 `TreeBin`입니다. 새 키를 삽입할 때 버킷 안에 연결 리스트 노드가 이미 8개 이상 있으면 트리화를 시도합니다. 이때 배열 길이가 64보다 작으면 먼저 확장을 시도합니다.

`TreeBin.root`는 레드-블랙 트리의 루트 노드를 가리키며, 회전할 때 루트 노드가 바뀔 수 있습니다. 트리 버킷을 갱신할 때 쓰기 스레드는 먼저 버킷 헤드를 잠그고 다시 확인합니다. 트리 구조를 조정해야 할 때는 `lockState`를 통해 읽기와 쓰기를 조율합니다. `waiter`는 내부 쓰기 락을 기다리고 있는 스레드를 기록해 두었다가, 마지막 읽기 스레드가 빠져나갈 때 해당 스레드를 깨울 수 있게 합니다.

```java
static final class TreeBin<K,V> extends Node<K,V> {
        TreeNode<K,V> root;
        volatile TreeNode<K,V> first;
        volatile Thread waiter;
        volatile int lockState;
        // values for lockState
        static final int WRITER = 1; // set while holding write lock
        static final int WAITER = 2; // set when waiting for write lock
        static final int READER = 4; // increment value for setting read lock
...
}
```

### ⭐️ ConcurrentHashMap의 스레드 안전성 구체적 구현 방식 / 내부 구현

#### JDK1.8 이전

![Java7 ConcurrentHashMap 저장 구조](../../images/oss/github/javaguide/java/collection/java7_concurrenthashmap.png)

먼저 데이터를 구간 단위(이 "구간"이 `Segment`입니다)로 나누어 저장하고, 각 구간의 데이터마다 락을 하나씩 둡니다. 한 스레드가 락을 점유하고 한 구간의 데이터에 접근하는 동안에도 다른 구간의 데이터는 다른 스레드가 접근할 수 있습니다.

**`ConcurrentHashMap`은 `Segment` 배열 구조와 `HashEntry` 배열 구조로 이루어져 있습니다**.

`Segment`는 `ReentrantLock`을 상속하므로 재진입 가능한 락이며 락 역할을 합니다. `HashEntry`는 키-값 쌍 데이터를 저장하는 데 사용됩니다.

```java
static class Segment<K,V> extends ReentrantLock implements Serializable {
}
```

하나의 `ConcurrentHashMap`에는 `Segment` 배열이 하나 들어 있으며, `Segment`의 개수는 **초기화된 후에는 바꿀 수 없습니다**. `Segment` 배열의 기본 크기는 16이므로 기본적으로 16개 스레드의 동시 쓰기를 지원합니다.

`Segment`의 구조는 `HashMap`과 비슷하게 배열과 연결 리스트 구조입니다. 하나의 `Segment`는 `HashEntry` 배열 하나를 포함하고, 각 `HashEntry`는 연결 리스트 구조의 요소입니다. 각 `Segment`는 `HashEntry` 배열 안의 요소들을 지키며, `HashEntry` 배열의 데이터를 수정할 때는 먼저 해당 `Segment`의 락을 얻어야 합니다. 즉 같은 `Segment`에 대한 동시 쓰기는 블로킹되고, 서로 다른 `Segment`에 대한 쓰기는 동시에 실행될 수 있습니다.

#### JDK1.8 이후

![확장 중이 아닐 때는 빈 버킷에 CAS로 첫 노드를 설치하고, 비어 있지 않은 버킷은 버킷 헤드를 잠근 뒤 다시 확인하고 나서 연결 리스트를 갱신하거나 TreeBin이 레드-블랙 트리를 조작합니다](../../images/oss/github/javaguide/java/collection/concurrent-map-write-bins.svg)

Java 8은 `ConcurrentHashMap`을 거의 완전히 다시 작성했으며, 코드 양이 Java 7의 1000여 줄에서 현재 6000여 줄로 늘었습니다.

JDK 8의 `ConcurrentHashMap`은 `Segment` 세그먼트 락을 없애고 `Node + CAS + synchronized`로 동시성 안전을 보장합니다. 새 키를 삽입할 때 버킷 안에 이미 연결 리스트 노드가 8개 이상 있으면 트리화를 시도합니다. 이때 배열 길이가 64보다 작으면 확장을 먼저 시도합니다.

Java 8에서는 락 단위가 더 세밀해졌습니다. 비어 있지 않은 버킷을 갱신할 때는 보통 `synchronized`로 버킷의 첫 노드를 잠그며, 서로 다른 버킷에 대한 갱신은 보통 병렬로 실행될 수 있고 읽기 연산도 이런 버킷 락을 사용하지 않습니다.

### ⭐️ JDK 1.7과 JDK 1.8의 ConcurrentHashMap 구현은 어떻게 다른가요?

- **스레드 안전성 구현 방식**: JDK 1.7은 `Segment` 세그먼트 락으로 안전성을 보장하며, `Segment`는 `ReentrantLock`을 상속합니다. JDK1.8은 `Segment` 세그먼트 락 설계를 버리고 `Node + CAS + synchronized`로 스레드 안전성을 보장하며, 락 단위가 더 세밀하고 `synchronized`는 현재 연결 리스트 또는 레드-블랙 이진 트리의 첫 노드만 잠급니다.
- **Hash 충돌 해결 방법**: JDK 1.7은 체이닝(Chaining)을 사용하고, JDK1.8은 체이닝과 레드-블랙 트리를 결합합니다(연결 리스트 길이가 일정 임계값을 넘으면 연결 리스트를 레드-블랙 트리로 변환).
- **동시성 수준**: JDK 1.7의 동시 갱신은 주로 `Segment` 개수에 의해 제한되며 기본값은 16입니다. JDK 1.8은 더 이상 고정된 개수의 `Segment`를 사용하지 않으며, 서로 다른 버킷에 대한 갱신은 보통 병렬로 실행될 수 있습니다.

### ConcurrentHashMap의 key와 value는 왜 null일 수 없나요?

`ConcurrentHashMap`의 key와 value가 null일 수 없는 것은 주로 모호성을 피하기 위해서입니다. null은 객체가 없거나 참조가 없음을 나타내는 특수한 값입니다. null을 키로 사용하면 그 키가 `ConcurrentHashMap`에 존재하는 것인지, 아니면 해당 키가 아예 없는 것인지 구분할 수 없습니다. 마찬가지로 null을 값으로 사용하면 그 값이 `ConcurrentHashMap`에 실제로 저장된 것인지, 아니면 대응하는 키를 찾지 못해서 반환된 것인지 구분할 수 없습니다.

get 메서드로 값을 가져오는 경우를 보면, 반환 결과가 null일 때 두 가지 상황이 있습니다.

- 값이 컬렉션에 없음
- 값 자체가 null임

이것이 모호성이 생기는 이유입니다.

자세한 내용은 [ConcurrentHashMap 소스 코드 분석](./concurrent-hash-map-source-code.md)을 참고하세요.

멀티스레드 환경에서는 한 스레드가 이 `ConcurrentHashMap`을 조작하는 동안 다른 스레드가 이를 수정할 수 있으므로, `containsKey(key)`로 해당 키-값 쌍이 존재하는지 판단할 수 없고, 따라서 모호성 문제를 해결할 방법이 없습니다.

이와 대조적으로 `HashMap`은 null key와 null value를 저장할 수 있지만, null 키는 하나만 가능하고 null 값은 여러 개 가능합니다. null을 인자로 전달하면 hash 값이 0인 위치의 값을 반환합니다. 단일 스레드 환경에서는 한 스레드가 이 HashMap을 조작하는 동안 다른 스레드가 `HashMap`을 수정하는 일이 없으므로 `containsKey(key)`로 해당 키-값 쌍이 존재하는지 판단하고 그에 맞게 처리할 수 있어, 모호성 문제가 없습니다.

즉 멀티스레드에서는 키-값 쌍의 존재 여부를 정확히 판단할 수 없고(다른 스레드가 수정하는 경우가 있기 때문입니다), 단일 스레드에서는 가능합니다(다른 스레드의 수정이 없기 때문입니다).

ConcurrentHashMap에서 null을 꼭 사용해야 한다면 null 대신 특별한 정적 빈 객체를 사용할 수 있습니다.

```java
public static final Object NULL = new Object();
```

마지막으로 `ConcurrentHashMap`의 저자인 Doug Lea 본인이 이 문제에 대해 남긴 답변도 공유합니다.

> The main reason that nulls aren't allowed in ConcurrentMaps (ConcurrentHashMaps, ConcurrentSkipListMaps) is that ambiguities that may be just barely tolerable in non-concurrent maps can't be accommodated. The main one is that if `map.get(key)` returns `null`, you can't detect whether the key explicitly maps to `null` vs the key isn't mapped. In a non-concurrent map, you can check this via `map.contains(key)`, but in a concurrent one, the map might have changed between calls.

번역하면, 대체로 단일 스레드에서는 모호성을 용인할 수 있지만 멀티스레드에서는 용인할 수 없다는 뜻입니다.

### ⭐️ ConcurrentHashMap은 복합 연산의 원자성을 보장할 수 있나요?

`ConcurrentHashMap`이 스레드 안전하다는 것은, 여러 스레드가 동시에 읽고 쓰더라도 데이터 불일치가 발생하지 않으며 JDK1.7 및 그 이전 버전의 `HashMap`에서 멀티스레드 조작 때문에 생기던 무한 루프 문제도 일으키지 않는다는 의미입니다. 하지만 모든 복합 연산의 원자성까지 보장한다는 뜻은 아니므로 절대 혼동하지 마세요!

복합 연산이란 여러 기본 연산(`put`, `get`, `remove`, `containsKey` 등)으로 이루어진 연산을 말합니다. 예를 들어 먼저 `containsKey(key)`로 어떤 키가 존재하는지 확인한 다음, 결과에 따라 `put(key, value)`로 삽입하거나 갱신하는 경우입니다. 이런 연산은 실행 도중 다른 스레드가 끼어들 수 있어 결과가 예상과 달라질 수 있습니다.

예를 들어 두 스레드 A와 B가 동시에 `ConcurrentHashMap`에 대해 다음과 같은 복합 연산을 한다고 해 보겠습니다.

```java
// 스레드 A
if (!map.containsKey(key)) {
map.put(key, value);
}
// 스레드 B
if (!map.containsKey(key)) {
map.put(key, anotherValue);
}
```

스레드 A와 B의 실행 순서가 다음과 같다면:

1. 스레드 A가 map에 key가 없다고 판단
2. 스레드 B가 map에 key가 없다고 판단
3. 스레드 B가 (key, anotherValue)를 map에 삽입
4. 스레드 A가 (key, value)를 map에 삽입

최종 결과는 예상한 (key, anotherValue)가 아니라 (key, value)가 됩니다. 이것이 복합 연산의 비원자성 때문에 생기는 문제입니다.

B가 같은 키를 먼저 쓴다고 가정해 보겠습니다. 이때 A가 `putIfAbsent`를 사용하면 결과가 어떻게 달라질까요?

![B가 먼저 쓴 뒤, A의 일반 put은 기존 값을 덮어쓰지만 putIfAbsent는 B의 값을 유지합니다](./images/java-collection-questions-02/concurrent-map-check-then-put.svg)

**그렇다면 `ConcurrentHashMap` 복합 연산의 원자성은 어떻게 보장할까요?**

`ConcurrentHashMap`은 원자적으로 실행되는 복합 연산을 제공합니다. `putIfAbsent(key, value)`는 키가 없을 때만 전달한 값을 씁니다. 함수로 새 값을 계산해야 한다면 `compute`, `computeIfAbsent`, `computeIfPresent` 또는 `merge`를 사용할 수 있습니다.

위 코드는 다음과 같이 바꿀 수 있습니다.

```java
// 스레드 A
map.putIfAbsent(key, value);
// 스레드 B
map.putIfAbsent(key, anotherValue);
```

또는 다음과 같이 쓸 수 있습니다.

```java
// 스레드 A
map.computeIfAbsent(key, k -> value);
// 스레드 B
map.computeIfAbsent(key, k -> anotherValue);
```

이런 경우에도 락으로 동기화하면 되지 않느냐고 말하는 분들이 많을 것입니다. 물론 가능하지만, 락 기반 동기화 메커니즘은 `ConcurrentHashMap`을 사용하는 본래 취지에 어긋나므로 권장하지 않습니다. `ConcurrentHashMap`을 사용할 때는 가능한 한 이런 원자적 복합 연산 메서드를 사용해 원자성을 보장하세요.

## Collections 유틸리티 클래스(중요도 낮음)

**`Collections` 유틸리티 클래스의 주요 메서드**:

- 정렬
- 검색, 치환 연산
- 동기화 제어(권장하지 않음. 스레드 안전한 컬렉션 타입이 필요하면 JUC 패키지의 동시성 컬렉션을 사용하세요)

### 정렬 연산

```java
void reverse(List list)//뒤집기
void shuffle(List list)//무작위 정렬
void sort(List list)//자연 순서 기준 오름차순 정렬
void sort(List list, Comparator c)//사용자 정의 정렬, Comparator가 정렬 로직을 제어
void swap(List list, int i , int j)//두 인덱스 위치의 요소 교환
void rotate(List list, int distance)//회전. distance가 양수이면 list의 마지막 distance개 요소를 통째로 앞으로 옮기고, distance가 음수이면 list의 앞쪽 distance개 요소를 통째로 뒤로 옮김
```

### 검색, 치환 연산

```java
int binarySearch(List list, Object key)//List에 대해 이진 탐색을 수행하고 인덱스를 반환. List는 반드시 정렬되어 있어야 함
int max(Collection coll)//요소의 자연 순서에 따라 최댓값 요소를 반환. int min(Collection coll)도 마찬가지
int max(Collection coll, Comparator c)//사용자 정의 정렬에 따라 최댓값 요소를 반환하며, 정렬 규칙은 Comparator 클래스가 제어. int min(Collection coll, Comparator c)도 마찬가지
void fill(List list, Object obj)//지정한 list의 모든 요소를 지정한 요소로 대체
int frequency(Collection c, Object o)//요소의 출현 횟수를 집계
int indexOfSubList(List list, List target)//target이 list에서 처음 나타나는 인덱스를 반환하며, 찾지 못하면 -1을 반환. int lastIndexOfSubList(List source, list target)도 마찬가지
boolean replaceAll(List list, Object oldVal, Object newVal)//이전 요소를 새 요소로 치환
```

### 동기화 제어

`Collections`는 여러 `synchronizedXxx()` 메서드를 제공하며, 이 메서드로 지정한 컬렉션을 스레드 동기화 컬렉션으로 감쌀 수 있어 멀티스레드 동시 접근 시의 스레드 안전 문제를 해결할 수 있습니다.

모든 접근은 반환된 래퍼를 통해 이루어져야 하며, `Iterator`, `Spliterator`, `Stream`으로 순회할 때는 이 래퍼를 수동으로 동기화해야 합니다.

`HashSet`, `TreeSet`, `ArrayList`, `LinkedList`, `HashMap`, `TreeMap`은 모두 스레드 안전하지 않다는 것을 알고 있습니다. `Collections`는 이들을 스레드 동기화 컬렉션으로 감싸는 여러 정적 메서드를 제공합니다.

**아래 메서드들은 효율이 매우 낮으므로 가급적 사용하지 말고, 스레드 안전한 컬렉션 타입이 필요하면 JUC 패키지의 동시성 컬렉션을 사용하세요.**

메서드는 다음과 같습니다.

```java
synchronizedCollection(Collection<T>  c) //지정한 collection이 지원하는 동기화(스레드 안전) collection을 반환.
synchronizedList(List<T> list)//지정한 리스트가 지원하는 동기화(스레드 안전) List를 반환.
synchronizedMap(Map<K,V> m) //지정한 맵이 지원하는 동기화(스레드 안전) Map을 반환.
synchronizedSet(Set<T> s) //지정한 set이 지원하는 동기화(스레드 안전) set을 반환.
```
