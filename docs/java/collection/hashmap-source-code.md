---
title: HashMap 소스 코드 분석
description: "HashMap 소스 코드 심층 분석: JDK1.7/1.8 구조 차이, hash 섭동 함수, 0.75 로드 팩터, 확장 rehash 메커니즘, 연결 리스트의 레드-블랙 트리 전환 임계값 등 HashMap의 핵심 원리를 설명합니다."
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: HashMap 소스 코드,해시 테이블,레드-블랙 트리,연결 리스트,섭동 함수,로드 팩터,HashMap 확장,해시 충돌,JDK1.8 최적화
---

> [changfubai](https://github.com/changfubai) 님이 이 글을 개선하는 데 기여해 주셨습니다. 감사합니다!

## HashMap 소개

HashMap은 주로 키-값 쌍을 저장하는 데 사용됩니다. 해시 테이블을 기반으로 한 Map 인터페이스 구현체이며, 자주 쓰이는 Java 컬렉션 중 하나입니다. 스레드에 안전하지 않습니다.

`HashMap`은 null 키와 null 값을 저장할 수 있습니다. 다만 null 키는 하나만 허용되고, null 값은 여러 개 허용됩니다.

JDK 1.8 이전에는 `HashMap`이 주로 배열과 연결 리스트로 키-값 쌍을 저장했습니다. JDK 1.8에서 레드-블랙 트리가 도입되었습니다. `put`을 예로 들면, 이미 노드가 8개 있는 연결 리스트에 아홉 번째 노드를 추가한 뒤 `HashMap`은 배열 길이를 확인합니다. 배열 길이가 64 이상일 때만 레드-블랙 트리로 변환하고, 그렇지 않으면 먼저 배열을 확장합니다.

`HashMap`의 기본 초기 크기는 16입니다. 이후 확장할 때마다 용량이 기존의 2배가 됩니다. 또한 `HashMap`은 항상 2의 거듭제곱을 해시 테이블의 크기로 사용합니다.

## 내부 데이터 구조 분석

### JDK1.8 이전

JDK1.8 이전의 HashMap은 내부적으로 **배열과 연결 리스트** 를 결합하여 사용했으며, 이를 **연결 리스트 해싱(Chained Hashing)** 이라고 합니다.

HashMap은 key의 hashCode를 섭동 함수로 처리하여 hash 값을 얻고, `(n - 1) & hash`로 현재 요소가 저장될 위치를 판단합니다(여기서 n은 배열의 길이). 현재 위치에 이미 요소가 있다면, 그 요소와 저장하려는 요소의 hash 값 및 key가 같은지 비교합니다. 같으면 그대로 덮어쓰고, 다르면 체이닝으로 충돌을 해결합니다.

섭동 함수란 HashMap의 hash 메서드를 가리킵니다. hash 메서드(섭동 함수)를 사용하는 이유는 구현이 부실한 hashCode() 메서드에 대비하기 위해서입니다. 다시 말해 섭동 함수를 사용하면 충돌을 줄일 수 있습니다.

**JDK 1.8 HashMap의 hash 메서드 소스 코드:**

JDK 1.8의 hash 메서드는 JDK 1.7의 hash 메서드보다 단순해졌지만 원리는 같습니다.

```java
    static final int hash(Object key) {
      int h;
      // key.hashCode()：해시값, 즉 hashcode를 반환
      // ^：비트 XOR
      // >>>:부호 없는 오른쪽 시프트. 부호 비트를 무시하고 빈 자리를 모두 0으로 채움
      return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
  }
```

JDK1.7 HashMap의 hash 메서드 소스 코드와 비교해 봅시다.

```java
static int hash(int h) {
    // This function ensures that hashCodes that differ only by
    // constant multiples at each bit position have a bounded
    // number of collisions (approximately 8 at default load factor).

    h ^= (h >>> 20) ^ (h >>> 12);
    return h ^ (h >>> 7) ^ (h >>> 4);
}
```

JDK1.8의 hash 메서드와 비교하면 JDK 1.7의 hash 메서드는 섭동을 4번 수행하므로 성능이 조금 떨어집니다.

**“체이닝”** 이란 연결 리스트와 배열을 결합한 방식입니다. 즉 연결 리스트 배열을 만들고, 배열의 각 칸이 하나의 연결 리스트가 됩니다. 해시 충돌이 발생하면 충돌한 값을 연결 리스트에 추가하면 됩니다.

![jdk1.8 이전의 내부 구조-HashMap](../../images/oss/github/javaguide/java/collection/jdk1.7_hashmap.png)

### JDK1.8 이후

같은 버킷에 있는 노드는 연결 리스트로 구성할 수도 있고 레드-블랙 트리로 구성할 수도 있습니다. 아래 그림은 이 두 가지 구조를 보여 주며, 구체적인 변환 시점은 [put 메서드](#put-메서드)를 참고하세요.

![jdk1.8 이후의 내부 구조-HashMap](../../images/oss/github/javaguide/java/collection/jdk1.8_hashmap.png)

**클래스 속성:**

```java
public class HashMap<K,V> extends AbstractMap<K,V> implements Map<K,V>, Cloneable, Serializable {
    // 직렬화 버전 번호
    private static final long serialVersionUID = 362498820763181265L;
    // 기본 초기 용량은 16
    static final int DEFAULT_INITIAL_CAPACITY = 1 << 4;
    // 최대 용량
    static final int MAXIMUM_CAPACITY = 1 << 30;
    // 기본 로드 팩터
    static final float DEFAULT_LOAD_FACTOR = 0.75f;
    // put이 이미 노드가 8개 이상인 연결 리스트 끝에 새 노드를 삽입한 후 treeifyBin을 호출
    static final int TREEIFY_THRESHOLD = 8;
    // 버킷(bucket)의 노드 수가 이 값 이하이면 트리를 연결 리스트로 변환
    static final int UNTREEIFY_THRESHOLD = 6;
    // 버킷 내 구조를 레드-블랙 트리로 변환하기 위한 table의 최소 용량
    static final int MIN_TREEIFY_CAPACITY = 64;
    // 요소를 저장하는 배열. 크기는 항상 2의 거듭제곱
    transient Node<k,v>[] table;
    // 맵의 모든 키-값 쌍을 담은 컬렉션 뷰
    transient Set<map.entry<k,v>> entrySet;
    // 저장된 요소의 개수. 배열의 길이와 같지 않다는 점에 주의
    transient int size;
    // 확장 및 map 구조 변경이 일어날 때마다 증가하는 카운터
    transient int modCount;
    // 임계값(용량*로드 팩터). 실제 크기가 임계값을 넘으면 확장 수행
    int threshold;
    // 로드 팩터
    final float loadFactor;
}
```

- **loadFactor 로드 팩터**

  loadFactor 로드 팩터는 배열에 데이터가 얼마나 조밀하게 저장되는지를 제어합니다. loadFactor가 1에 가까울수록 배열에 저장되는 데이터(entry)가 많아져 더 조밀해지고, 연결 리스트의 길이가 늘어납니다. loadFactor가 작을수록, 즉 0에 가까울수록 배열에 저장되는 데이터(entry)가 적어져 더 듬성듬성해집니다.

  **loadFactor가 너무 크면 요소 검색 효율이 낮아지고, 너무 작으면 배열 이용률이 낮아져 저장된 데이터가 넓게 흩어집니다. loadFactor의 기본값 0.75f는 공식적으로 제시된 비교적 좋은 임계값입니다**.

  기본 용량은 16, 로드 팩터는 0.75입니다. Map을 사용하면서 데이터를 계속 넣어 개수가 16 \* 0.75 = 12를 넘으면 현재 용량 16을 확장해야 합니다. 확장 과정에서는 새 배열을 만들고 노드를 옮기는 등의 작업이 필요하므로 성능 소모가 매우 큽니다.

- **threshold**

  **threshold = capacity \* loadFactor** 이며, **Size>threshold** 가 되면 배열 확장을 고려해야 합니다. 즉 이것은 **배열을 확장해야 하는지 판단하는 기준** 입니다.

**Node 노드 클래스 소스 코드:**

```java
// Map.Entry<K,V>를 상속
static class Node<K,V> implements Map.Entry<K,V> {
       final int hash;// 해시값. hashmap에 요소를 저장할 때 다른 요소의 hash 값과 비교하는 데 사용
       final K key;//키
       V value;//값
       // 다음 노드를 가리킴
       Node<K,V> next;
       Node(int hash, K key, V value, Node<K,V> next) {
            this.hash = hash;
            this.key = key;
            this.value = value;
            this.next = next;
        }
        public final K getKey()        { return key; }
        public final V getValue()      { return value; }
        public final String toString() { return key + "=" + value; }
        // hashCode() 메서드 재정의
        public final int hashCode() {
            return Objects.hashCode(key) ^ Objects.hashCode(value);
        }

        public final V setValue(V newValue) {
            V oldValue = value;
            value = newValue;
            return oldValue;
        }
        // equals() 메서드 재정의
        public final boolean equals(Object o) {
            if (o == this)
                return true;
            if (o instanceof Map.Entry) {
                Map.Entry<?,?> e = (Map.Entry<?,?>)o;
                if (Objects.equals(key, e.getKey()) &&
                    Objects.equals(value, e.getValue()))
                    return true;
            }
            return false;
        }
}
```

**트리 노드 클래스 소스 코드:**

```java
static final class TreeNode<K,V> extends LinkedHashMap.Entry<K,V> {
        TreeNode<K,V> parent;  // 부모
        TreeNode<K,V> left;    // 왼쪽
        TreeNode<K,V> right;   // 오른쪽
        TreeNode<K,V> prev;    // needed to unlink next upon deletion
        boolean red;           // 색상 판별
        TreeNode(int hash, K key, V val, Node<K,V> next) {
            super(hash, key, val, next);
        }
        // 루트 노드 반환
        final TreeNode<K,V> root() {
            for (TreeNode<K,V> r = this, p;;) {
                if ((p = r.parent) == null)
                    return r;
                r = p;
       }
```

## HashMap 소스 코드 분석

### 생성자

HashMap에는 네 개의 생성자가 있으며 다음과 같습니다.

```java
    // 기본 생성자
    public HashMap() {
        this.loadFactor = DEFAULT_LOAD_FACTOR; // all   other fields defaulted
     }

     // 다른 “Map”을 받는 생성자
     public HashMap(Map<? extends K, ? extends V> m) {
         this.loadFactor = DEFAULT_LOAD_FACTOR;
         putMapEntries(m, false);//아래에서 이 메서드를 분석합니다
     }

     // “용량 크기”를 지정하는 생성자
     public HashMap(int initialCapacity) {
         this(initialCapacity, DEFAULT_LOAD_FACTOR);
     }

     // “용량 크기”와 “로드 팩터”를 지정하는 생성자
     public HashMap(int initialCapacity, float loadFactor) {
         if (initialCapacity < 0)
             throw new IllegalArgumentException("Illegal initial capacity: " + initialCapacity);
         if (initialCapacity > MAXIMUM_CAPACITY)
             initialCapacity = MAXIMUM_CAPACITY;
         if (loadFactor <= 0 || Float.isNaN(loadFactor))
             throw new IllegalArgumentException("Illegal load factor: " + loadFactor);
         this.loadFactor = loadFactor;
         // 초기 용량을 일단 threshold에 저장해 두고, resize에서 newCap에 대입하여 table을 초기화
         this.threshold = tableSizeFor(initialCapacity);
     }
```

> 특히 주의할 점: 전달한 `initialCapacity`가 최종 배열 용량은 아닙니다. `HashMap`은 `tableSizeFor()`를 호출하여 이 값을 **그 값 이상인 가장 작은 2의 거듭제곱으로 올림** 하고, 이를 일단 `threshold` 필드에 저장합니다. 실제 `table` 배열은 첫 번째 확장(`resize()`) 시점에 이 크기로 초기화됩니다.
>
> 예: `initialCapacity = 9` → `threshold = 16` → `table` 길이는 최종적으로 16.

**putMapEntries 메서드:**

```java
final void putMapEntries(Map<? extends K, ? extends V> m, boolean evict) {
    int s = m.size();
    if (s > 0) {
        // table이 이미 초기화되었는지 판단
        if (table == null) { // pre-size
            /*
             * 초기화되지 않은 경우, s는 m의 실제 요소 개수이고 ft=s/loadFactor => s=ft*loadFactor 입니다.
             * 앞서 말한 임계값=용량*로드 팩터 와 매우 비슷하죠? 그렇습니다. ft는 s개의 요소를 추가하는 데 필요한 최소 용량을 뜻합니다
             */
            float ft = ((float)s / loadFactor) + 1.0F;
            int t = ((ft < (float)MAXIMUM_CAPACITY) ?
                    (int)ft : MAXIMUM_CAPACITY);
            /*
             * 생성자를 보면 알 수 있듯이 table이 초기화되지 않았을 때 threshold에는 사실 초기 용량이 저장되어 있습니다.
             * s개의 요소를 추가하는 데 필요한 최소 용량이 초기 용량보다 크면, 최소 용량을 가장 가까운 2의 거듭제곱 크기로 올려 초기화에 사용합니다.
             * 여기서는 임계값을 초기화하는 것이 아니라는 점에 주의하세요
             */
            if (t > threshold)
                threshold = tableSizeFor(t);
        }
        // 이미 초기화되었고 m의 요소 개수가 임계값보다 크면 확장 처리
        else if (s > threshold)
            resize();
        // m의 모든 요소를 HashMap에 추가. table이 초기화되지 않았다면 putVal에서 resize를 호출해 초기화 또는 확장
        for (Map.Entry<? extends K, ? extends V> e : m.entrySet()) {
            K key = e.getKey();
            V value = e.getValue();
            putVal(hash(key), key, value, false, evict);
        }
    }
}
```

### put 메서드

JDK 8의 `put(key, value)`는 `putVal`을 호출합니다. 배열이 아직 초기화되지 않았다면 먼저 `resize()`를 호출해 배열을 할당하고, 이어서 `(n - 1) & hash`로 버킷을 찾습니다. 그림을 볼 때는 먼저 이번 작업에서 새 키가 추가되었는지를 확인하세요.

![HashMap.put은 기존 키를 갱신하면 이전 값을 반환하고, 새 키를 추가하면 먼저 삽입한 뒤 개수를 갱신하고 확장 조건을 검사합니다](./images/hashmap-source-code/hashmap-put-flow.svg)

- **기존 키**. 먼저 버킷의 첫 번째 노드를 검사합니다. 첫 번째 노드가 일치하지 않으면 `putTreeVal`로 트리 노드를 찾거나 연결 리스트를 순회합니다. 같은 키를 찾으면 `put`은 값을 갱신하고 이전 값을 반환하며, `size`와 `modCount`는 모두 변하지 않습니다.
- **새 키**. 빈 버킷이면 새 노드를 바로 넣고, 트리 버킷이면 `putTreeVal`이 새 노드를 삽입하며, 연결 리스트이면 끝에 추가합니다. 그림에서는 탐색과 삽입을 나누어 그렸지만, 실제로는 연결 리스트를 한 번만 순회합니다.

**왜 9번째 노드를 추가한 뒤에야 트리화를 검사할까요?** `binCount`는 0부터 시작하므로 8번째 노드까지 순회했을 때 7이 됩니다. 이때 먼저 `p.next = newNode(...)`를 실행한 다음 `binCount >= TREEIFY_THRESHOLD - 1`을 판단합니다. 조건이 성립하면 `treeifyBin`을 호출하는데, 배열 길이가 64보다 작으면 `resize()`를 호출하고, 그렇지 않으면 새 노드를 포함한 연결 리스트를 레드-블랙 트리로 변환합니다. 새 노드는 이미 연결 리스트에 들어 있으므로 다시 삽입하지 않습니다.

세 가지 추가 경로는 모두 마지막에 `++modCount`와 `++size`를 실행합니다. 새로운 `size`가 현재 `threshold`를 넘으면 `resize()`를 호출합니다. 여기서 비교하는 것은 Map 전체의 키-값 쌍 개수이고, 앞서의 트리화 검사는 개별 버킷의 연결 리스트 길이와 배열 길이를 대상으로 합니다.

```java
public V put(K key, V value) {
    return putVal(hash(key), key, value, false, true);
}

final V putVal(int hash, K key, V value, boolean onlyIfAbsent,
                   boolean evict) {
    Node<K,V>[] tab; Node<K,V> p; int n, i;
    // table이 초기화되지 않았거나 길이가 0이면 확장 수행
    if ((tab = table) == null || (n = tab.length) == 0)
        n = (tab = resize()).length;
    // (n - 1) & hash 로 요소가 저장될 버킷을 결정. 버킷이 비어 있으면 새 노드를 만들어 버킷에 넣음(이때 이 노드는 배열에 놓임)
    if ((p = tab[i = (n - 1) & hash]) == null)
        tab[i] = newNode(hash, key, value, null);
    // 버킷에 이미 요소가 있는 경우(hash 충돌 처리)
    else {
        Node<K,V> e; K k;
        // 먼저 버킷의 첫 번째 노드를 검사하고, 일치하면 기존 노드를 기록해 두었다가 나중에 한꺼번에 값을 갱신
        if (p.hash == hash &&
            ((k = p.key) == key || (key != null && key.equals(k))))
                e = p;
        // 현재 버킷이 트리 버킷인지 검사
        else if (p instanceof TreeNode)
            // 같은 키를 찾으면 기존 노드를 반환하고, 그렇지 않으면 새 노드를 삽입하고 null을 반환
            e = ((TreeNode<K,V>)p).putTreeVal(this, tab, hash, key, value);
        // 레드-블랙 트리 노드가 아니면 연결 리스트 노드임
        else {
            // 연결 리스트의 맨 끝에 노드 삽입
            for (int binCount = 0; ; ++binCount) {
                // 연결 리스트의 꼬리에 도달
                if ((e = p.next) == null) {
                    // 꼬리에 새 노드 삽입
                    p.next = newNode(hash, key, value, null);
                    // binCount는 0부터 시작하며, 7일 때 막 9번째 노드를 추가한 상태
                    // treeifyBin은 배열 길이가 64보다 작으면 확장하고, 그렇지 않으면 연결 리스트를 레드-블랙 트리로 변환
                    if (binCount >= TREEIFY_THRESHOLD - 1) // -1 for 1st
                        treeifyBin(tab, hash);
                    // 반복문 탈출
                    break;
                }
                // 연결 리스트 노드의 key 값이 삽입하려는 요소의 key 값과 같은지 판단
                if (e.hash == hash &&
                    ((k = e.key) == key || (key != null && key.equals(k))))
                    // 같으면 반복문 탈출
                    break;
                // 버킷 안의 연결 리스트를 순회하는 데 사용. 앞의 e = p.next와 함께 연결 리스트를 순회할 수 있음
                p = e;
            }
        }
        // 버킷에서 key 값과 hash 값이 삽입 요소와 같은 노드를 찾았음을 의미
        if (e != null) {
            // e의 value를 기록
            V oldValue = e.value;
            // onlyIfAbsent가 false이거나 기존 값이 null인 경우
            if (!onlyIfAbsent || oldValue == null)
                //새 값으로 기존 값을 교체
                e.value = value;
            // 접근 후 콜백
            afterNodeAccess(e);
            // 기존 값 반환
            return oldValue;
        }
    }
    // 구조적 변경
    ++modCount;
    // 실제 크기가 임계값보다 크면 확장
    if (++size > threshold)
        resize();
    // 삽입 후 콜백
    afterNodeInsertion(evict);
    return null;
}
```

**JDK1.7 put 메서드의 코드와도 비교해 봅시다**

**put 메서드 분석:**

- ① 계산된 배열 위치에 요소가 없으면 바로 삽입합니다.
- ② 계산된 배열 위치에 요소가 있으면, 그 요소를 헤드 노드로 하는 연결 리스트를 순회하며 삽입하려는 key와 차례로 비교합니다. key가 같으면 그대로 덮어쓰고, 다르면 헤드 삽입(head insertion) 방식으로 요소를 삽입합니다.

```java
public V put(K key, V value)
    if (table == EMPTY_TABLE) {
    inflateTable(threshold);
}
    if (key == null)
        return putForNullKey(value);
    int hash = hash(key);
    int i = indexFor(hash, table.length);
    for (Entry<K,V> e = table[i]; e != null; e = e.next) { // 먼저 순회
        Object k;
        if (e.hash == hash && ((k = e.key) == key || key.equals(k))) {
            V oldValue = e.value;
            e.value = value;
            e.recordAccess(this);
            return oldValue;
        }
    }

    modCount++;
    addEntry(hash, key, value, i);  // 그다음 삽입
    return null;
}
```

### get 메서드

```java
public V get(Object key) {
    Node<K,V> e;
    return (e = getNode(hash(key), key)) == null ? null : e.value;
}

final Node<K,V> getNode(int hash, Object key) {
    Node<K,V>[] tab; Node<K,V> first, e; int n; K k;
    if ((tab = table) != null && (n = tab.length) > 0 &&
        (first = tab[(n - 1) & hash]) != null) {
        // 배열 요소가 같음
        if (first.hash == hash && // always check first node
            ((k = first.key) == key || (key != null && key.equals(k))))
            return first;
        // 버킷에 노드가 둘 이상인 경우
        if ((e = first.next) != null) {
            // 트리에서 get
            if (first instanceof TreeNode)
                return ((TreeNode<K,V>)first).getTreeNode(hash, key);
            // 연결 리스트에서 get
            do {
                if (e.hash == hash &&
                    ((k = e.key) == key || (key != null && key.equals(k))))
                    return e;
            } while ((e = e.next) != null);
        }
    }
    return null;
}
```

### resize 메서드

확장할 때는 hash 테이블의 요소를 순회하면서 노드가 이미 가진 hash 값과 기존 용량을 이용해 새 배열에서의 노드 위치를 판단하므로 매우 오래 걸립니다. 프로그램을 작성할 때는 resize를 가능한 한 피해야 합니다. resize 메서드는 사실상 table 초기화와 table 확장을 하나로 합친 것으로, 내부 동작은 모두 table에 새 배열을 대입하는 것입니다.

![HashMap이 8개 버킷에서 16개 버킷으로 확장될 때, 기존 버킷 4의 두 노드가 hash의 오른쪽에서 4번째 비트에 따라 버킷 4와 버킷 12로 나뉘는 모습](./images/hashmap-source-code/hashmap-resize-split.svg)

```java
final Node<K,V>[] resize() {
    Node<K,V>[] oldTab = table;
    int oldCap = (oldTab == null) ? 0 : oldTab.length;
    int oldThr = threshold;
    int newCap, newThr = 0;
    if (oldCap > 0) {
        // 최댓값을 넘으면 더 이상 확장하지 않고 충돌을 감수함
        if (oldCap >= MAXIMUM_CAPACITY) {
            threshold = Integer.MAX_VALUE;
            return oldTab;
        }
        // 최댓값을 넘지 않으면 기존의 2배로 확장
        else if ((newCap = oldCap << 1) < MAXIMUM_CAPACITY && oldCap >= DEFAULT_INITIAL_CAPACITY)
            newThr = oldThr << 1; // double threshold
    }
    else if (oldThr > 0) // initial capacity was placed in threshold
        // 객체 생성 시 초기 용량이 threshold에 저장되어 있으므로, 이를 그대로 새 배열 용량으로 사용
        newCap = oldThr;
    else {
        // signifies using defaults 기본 생성자로 만든 객체는 여기서 용량과 임계값을 계산
        newCap = DEFAULT_INITIAL_CAPACITY;
        newThr = (int)(DEFAULT_LOAD_FACTOR * DEFAULT_INITIAL_CAPACITY);
    }
    if (newThr == 0) {
        // 생성 시 초기 용량이나 로드 팩터를 지정한 경우 여기서 임계값을 초기화하거나,
    	// 확장 전의 기존 용량이 16보다 작은 경우 여기서 새로운 resize 상한을 계산
        float ft = (float)newCap * loadFactor;
        newThr = (newCap < MAXIMUM_CAPACITY && ft < (float)MAXIMUM_CAPACITY ? (int)ft : Integer.MAX_VALUE);
    }
    threshold = newThr;
    @SuppressWarnings({"rawtypes","unchecked"})
        Node<K,V>[] newTab = (Node<K,V>[])new Node[newCap];
    table = newTab;
    if (oldTab != null) {
        // 각 bucket을 새 buckets로 이동
        for (int j = 0; j < oldCap; ++j) {
            Node<K,V> e;
            if ((e = oldTab[j]) != null) {
                oldTab[j] = null;
                if (e.next == null)
                    // 노드가 하나뿐이면 요소의 새 위치를 바로 계산하면 됨
                    newTab[e.hash & (newCap - 1)] = e;
                else if (e instanceof TreeNode)
                    // 레드-블랙 트리를 2개의 서브트리로 분할하고, 서브트리의 노드 수가 UNTREEIFY_THRESHOLD(기본값 6) 이하이면 서브트리를 연결 리스트로 변환합니다.
                    // 서브트리의 노드 수가 UNTREEIFY_THRESHOLD보다 크면 서브트리의 트리 구조를 유지합니다.
                    ((TreeNode<K,V>)e).split(this, newTab, j, oldCap);
                else {
                    Node<K,V> loHead = null, loTail = null;
                    Node<K,V> hiHead = null, hiTail = null;
                    Node<K,V> next;
                    do {
                        next = e.next;
                        // 원래 인덱스
                        if ((e.hash & oldCap) == 0) {
                            if (loTail == null)
                                loHead = e;
                            else
                                loTail.next = e;
                            loTail = e;
                        }
                        // 원래 인덱스+oldCap
                        else {
                            if (hiTail == null)
                                hiHead = e;
                            else
                                hiTail.next = e;
                            hiTail = e;
                        }
                    } while ((e = next) != null);
                    // 원래 인덱스를 bucket에 배치
                    if (loTail != null) {
                        loTail.next = null;
                        newTab[j] = loHead;
                    }
                    // 원래 인덱스+oldCap을 bucket에 배치
                    if (hiTail != null) {
                        hiTail.next = null;
                        newTab[j + oldCap] = hiHead;
                    }
                }
            }
        }
    }
    return newTab;
}
```

## HashMap 주요 메서드 테스트

```java
package map;

import java.util.Collection;
import java.util.HashMap;
import java.util.Set;

public class HashMapDemo {

    public static void main(String[] args) {
        HashMap<String, String> map = new HashMap<String, String>();
        // 키는 중복될 수 없고, 값은 중복될 수 있음
        map.put("san", "장삼");
        map.put("si", "이사");
        map.put("wu", "왕오");
        map.put("wang", "노왕");
        map.put("wang", "노왕2");// 노왕이 덮어쓰임
        map.put("lao", "노왕");
        System.out.println("-------hashmap 직접 출력:-------");
        System.out.println(map);
        /**
         * HashMap 순회
         */
        // 1.Map의 모든 키 가져오기
        System.out.println("-------foreach로 Map의 모든 키 가져오기:------");
        Set<String> keys = map.keySet();
        for (String key : keys) {
            System.out.print(key+"  ");
        }
        System.out.println();//줄 바꿈
        // 2.Map의 모든 값 가져오기
        System.out.println("-------foreach로 Map의 모든 값 가져오기:------");
        Collection<String> values = map.values();
        for (String value : values) {
            System.out.print(value+"  ");
        }
        System.out.println();//줄 바꿈
        // 3.key와 함께 key에 대응하는 값도 가져오기
        System.out.println("-------key와 함께 key에 대응하는 값도 가져오기:-------");
        Set<String> keys2 = map.keySet();
        for (String key : keys2) {
            System.out.print(key + "：" + map.get(key)+"   ");

        }
        /**
         * key와 value를 모두 순회해야 한다면 이 방식을 권장합니다. 먼저 keySet을 가져온 뒤 map.get(key)를 실행하면 map 내부에서 순회가 두 번 일어나기 때문입니다.
         * 한 번은 keySet을 가져올 때이고, 다른 한 번은 모든 key를 순회할 때입니다.
         */
        // put(key,value) 메서드를 호출하면 먼저 key와 value를
        // Entry라는 정적 내부 클래스 객체로 감싸고, 그 Entry 객체를 배열에 추가합니다. 따라서
        // map의 모든 키-값 쌍을 얻으려면 배열의 모든 Entry 객체를 가져온 다음
        // Entry 객체의 getKey()와 getValue() 메서드를 호출하면 키-값 쌍을 얻을 수 있습니다
        Set<java.util.Map.Entry<String, String>> entrys = map.entrySet();
        for (java.util.Map.Entry<String, String> entry : entrys) {
            System.out.println(entry.getKey() + "--" + entry.getValue());
        }

        /**
         * HashMap의 기타 주요 메서드
         */
        System.out.println("after map.size()："+map.size());
        System.out.println("after map.isEmpty()："+map.isEmpty());
        System.out.println(map.remove("san"));
        System.out.println("after map.remove()："+map);
        System.out.println("after map.get(si)："+map.get("si"));
        System.out.println("after map.containsKey(si)："+map.containsKey("si"));
        System.out.println("after containsValue(이사)："+map.containsValue("이사"));
        System.out.println(map.replace("si", "이사2"));
        System.out.println("after map.replace(si, 이사2):"+map);
    }

}
```
