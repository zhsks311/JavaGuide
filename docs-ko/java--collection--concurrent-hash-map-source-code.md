---
title: ConcurrentHashMap 소스 코드 분석
description: ConcurrentHashMap 소스 코드 심층 분석：JDK1.7의 분할 락 Segment 와 JDK1.8의 CAS+Synchronized 구현을 비교하며 고동시성 Map 의 스레드 안전 메커니즘과 성능 최적화를 이해합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: ConcurrentHashMap 소스 코드,스레드 안전 Map,분할 락 Segment,CAS 연산,동시성 컨테이너,JDK7 과 JDK8 차이
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/concurrent-hash-map-source-code.md

> 이 글은 말독 코드의 기고를 바탕으로 합니다：<https://mp.weixin.qq.com/s/AHWzboztt53ZfFZmsSnMSw>，JavaGuide 가 원문을 대폭 개선·다듬었습니다.

지난 글에서 HashMap 소스 코드를 소개했는데 반응이 좋았고, 많은 분들이 자신의 의견도 남겨 주셨습니다. 이번에는 `ConcurrentHashMap` 입니다. 스레드 안전한 HashMap 으로서 사용 빈도가 매우 높습니다. 그렇다면 저장 구조와 구현 원리는 어떻게 될까요?

## 1. ConcurrentHashMap 1.7

### 1. 저장 구조

![Java 7 ConcurrentHashMap 저장 구조](https://oss.javaguide.cn/github/javaguide/java/collection/java7_concurrenthashmap.png)

Java 7 의 `ConcurrentHashMap` 저장 구조는 위 그림과 같습니다. `ConcurrentHashMap` 은 여러 개의 `Segment` 로 구성되며, 각 `Segment` 는 `HashMap` 과 비슷한 구조이므로 각 `HashMap` 의 내부에서 확장이 가능합니다. 하지만 `Segment` 의 개수는 한 번 **초기화되면 변경할 수 없고**, 기본 `Segment` 개수는 16 개이므로 기본적으로 최대 16 개의 세그먼트가 동시에 업데이트 연산을 수행할 수 있습니다.

### 2. 초기화

`ConcurrentHashMap` 의 인자 없는 생성자를 통해 `ConcurrentHashMap` 의 초기화 흐름을 살펴봅니다.

```java
    /**
     * Creates a new, empty map with a default initial capacity (16),
     * load factor (0.75) and concurrencyLevel (16).
     */
    public ConcurrentHashMap() {
        this(DEFAULT_INITIAL_CAPACITY, DEFAULT_LOAD_FACTOR, DEFAULT_CONCURRENCY_LEVEL);
    }
```

인자 없는 생성자에서는 인자가 있는 생성자를 호출하면서 세 인자의 기본값을 전달하며, 그 값은 다음과 같습니다.

```java
    /**
     * 기본 초기 용량
     */
    static final int DEFAULT_INITIAL_CAPACITY = 16;

    /**
     * 기본 로드 팩터
     */
    static final float DEFAULT_LOAD_FACTOR = 0.75f;

    /**
     * 기본 동시성 수준
     */
    static final int DEFAULT_CONCURRENCY_LEVEL = 16;
```

이어서 이 인자가 있는 생성자 함수의 내부 구현 로직을 살펴봅니다.

```java
@SuppressWarnings("unchecked")
public ConcurrentHashMap(int initialCapacity,float loadFactor, int concurrencyLevel) {
    // 인자 검증
    if (!(loadFactor > 0) || initialCapacity < 0 || concurrencyLevel <= 0)
        throw new IllegalArgumentException();
    // 동시성 수준 크기를 검증하고, 1<<16 보다 크면 65536 으로 재설정
    if (concurrencyLevel > MAX_SEGMENTS)
        concurrencyLevel = MAX_SEGMENTS;
    // Find power-of-two sizes best matching arguments
    // 2 의 몇 제곱인지
    int sshift = 0;
    int ssize = 1;
    // 이 루프는 concurrencyLevel 이상이면서 가장 가까운 2 의 거듭제곱 값을 찾습니다
    while (ssize < concurrencyLevel) {
        ++sshift;
        ssize <<= 1;
    }
    // 세그먼트 오프셋 기록
    this.segmentShift = 32 - sshift;
    // 세그먼트 마스크 기록
    this.segmentMask = ssize - 1;
    // 용량 설정
    if (initialCapacity > MAXIMUM_CAPACITY)
        initialCapacity = MAXIMUM_CAPACITY;
    // c = 용량 / ssize ，기본 16 / 16 = 1，여기서는 각 Segment 안의 HashMap 과 유사한 구조의 용량을 계산합니다
    int c = initialCapacity / ssize;
    if (c * ssize < initialCapacity)
        ++c;
    int cap = MIN_SEGMENT_TABLE_CAPACITY;
    //Segment 안의 HashMap 과 유사한 구조의 용량은 최소 2 이거나 2 의 배수입니다
    while (cap < c)
        cap <<= 1;
    // create segments and segments[0]
    // Segment 배열을 생성하고 segments[0] 을 설정
    Segment<K,V> s0 = new Segment<K,V>(loadFactor, (int)(cap * loadFactor),
                         (HashEntry<K,V>[])new HashEntry[cap]);
    Segment<K,V>[] ss = (Segment<K,V>[])new Segment[ssize];
    UNSAFE.putOrderedObject(ss, SBASE, s0); // ordered write of segments[0]
    this.segments = ss;
}
```

Java 7 에서 ConcurrentHashMap 의 초기화 로직을 정리해 봅니다.

1. 필수 인자를 검증합니다.
2. 동시성 수준 `concurrencyLevel` 의 크기를 검증하고, 최댓값보다 크면 최댓값으로 재설정합니다. 인자 없는 생성자의 **기본값은 16 입니다.**
3. 동시성 수준 `concurrencyLevel` 이상이면서 가장 가까운 **2 의 거듭제곱** 값을 찾아 `segments` 배열의 길이로 삼으며, **기본값은 16** 입니다.
4. `segmentShift` 오프셋을 기록합니다. 이 값은 **32 - sshift** 이며 이후 Put 시 위치를 계산할 때 사용되고, 기본값은 28 입니다.
5. `segmentMask` 를 기록하며, 기본값은 ssize - 1 = 16 -1 = 15 입니다.
6. **`segments[0]` 을 초기화**합니다. **기본 크기는 2**, **로드 팩터는 0.75**, **확장 임계값은 2\*0.75=1.5** 이므로 두 번째 값을 삽입할 때 비로소 확장이 일어납니다.

### 3. put

위의 초기화 인자에 이어서 put 메서드 소스 코드를 계속 살펴봅니다.

```java
/**
 * Maps the specified key to the specified value in this table.
 * Neither the key nor the value can be null.
 *
 * <p> The value can be retrieved by calling the <tt>get</tt> method
 * with a key that is equal to the original key.
 *
 * @param key key with which the specified value is to be associated
 * @param value value to be associated with the specified key
 * @return the previous value associated with <tt>key</tt>, or
 *         <tt>null</tt> if there was no mapping for <tt>key</tt>
 * @throws NullPointerException if the specified key or value is null
 */
public V put(K key, V value) {
    Segment<K,V> s;
    if (value == null)
        throw new NullPointerException();
    int hash = hash(key);
    // hash 값을 부호 없이 오른쪽으로 28비트 이동（초기화 시 얻은 값）한 뒤 segmentMask=15 와 AND 연산
    // 사실상 상위 4비트를 segmentMask（1111）와 AND 연산하는 것입니다
    int j = (hash >>> segmentShift) & segmentMask;
    if ((s = (Segment<K,V>)UNSAFE.getObject          // nonvolatile; recheck
         (segments, (j << SSHIFT) + SBASE)) == null) //  in ensureSegment
        // 찾은 Segment 가 비어 있으면 초기화
        s = ensureSegment(j);
    return s.put(key, hash, value, false);
}

/**
 * Returns the segment for the given index, creating it and
 * recording in segment table (via CAS) if not already present.
 *
 * @param k the index
 * @return the segment
 */
@SuppressWarnings("unchecked")
private Segment<K,V> ensureSegment(int k) {
    final Segment<K,V>[] ss = this.segments;
    long u = (k << SSHIFT) + SBASE; // raw offset
    Segment<K,V> seg;
    // u 위치의 Segment 가 null 인지 판단
    if ((seg = (Segment<K,V>)UNSAFE.getObjectVolatile(ss, u)) == null) {
        Segment<K,V> proto = ss[0]; // use segment 0 as prototype
        // 0번 segment 의 HashEntry<K,V> 초기 길이를 가져옴
        int cap = proto.table.length;
        // 0번 segment 의 hash 테이블에서 확장용 로드 팩터를 가져옴. 모든 segment 의 loadFactor 는 같습니다
        float lf = proto.loadFactor;
        // 확장 임계값 계산
        int threshold = (int)(cap * lf);
        // cap 용량의 HashEntry 배열을 생성
        HashEntry<K,V>[] tab = (HashEntry<K,V>[])new HashEntry[cap];
        if ((seg = (Segment<K,V>)UNSAFE.getObjectVolatile(ss, u)) == null) { // recheck
            // u 위치의 Segment 가 null 인지 다시 검사합니다. 이 사이에 다른 스레드가 작업했을 수 있기 때문입니다
            Segment<K,V> s = new Segment<K,V>(lf, threshold, tab);
            // 스핀하며 u 위치의 Segment 가 null 인지 검사
            while ((seg = (Segment<K,V>)UNSAFE.getObjectVolatile(ss, u))
                   == null) {
                // CAS 로 대입하며, 단 한 번만 성공합니다
                if (UNSAFE.compareAndSwapObject(ss, u, null, seg = s))
                    break;
            }
        }
    }
    return seg;
}
```

위 소스 코드는 `ConcurrentHashMap` 이 데이터를 put 할 때의 처리 흐름을 분석한 것이며, 아래에서 구체적인 흐름을 정리합니다.

1. put 할 key 의 위치를 계산하고, 지정한 위치의 `Segment` 를 가져옵니다.

2. 지정한 위치의 `Segment` 가 비어 있으면 이 `Segment` 를 초기화합니다.

   **Segment 초기화 흐름：**

   1. 계산된 위치의 `Segment` 가 null 인지 검사합니다.
   2. null 이면 초기화를 계속하며, `Segment[0]` 의 용량과 로드 팩터로 `HashEntry` 배열을 생성합니다.
   3. 계산된 지정 위치의 `Segment` 가 null 인지 다시 검사합니다.
   4. 생성한 `HashEntry` 배열로 이 Segment 를 초기화합니다.
   5. 스핀하며 계산된 지정 위치의 `Segment` 가 null 인지 판단하고, CAS 로 이 위치에 `Segment` 를 대입합니다.

3. `Segment.put` 으로 key,value 값을 삽입합니다.

위에서 `Segment` 세그먼트를 가져오고 초기화하는 동작을 살펴보았습니다. 마지막 줄의 `Segment` put 메서드는 아직 보지 않았으므로 계속 분석합니다.

```java
final V put(K key, int hash, V value, boolean onlyIfAbsent) {
    // ReentrantLock 독점 락을 획득하고, 획득하지 못하면 scanAndLockForPut 으로 획득합니다.
    HashEntry<K,V> node = tryLock() ? null : scanAndLockForPut(key, hash, value);
    V oldValue;
    try {
        HashEntry<K,V>[] tab = table;
        // put 할 데이터의 위치를 계산
        int index = (tab.length - 1) & hash;
        // CAS 로 index 좌표의 값을 가져옴
        HashEntry<K,V> first = entryAt(tab, index);
        for (HashEntry<K,V> e = first;;) {
            if (e != null) {
                // key 가 이미 존재하는지 검사하고, 존재하면 연결 리스트를 순회하며 위치를 찾아 찾은 뒤 value 를 교체
                K k;
                if ((k = e.key) == key ||
                    (e.hash == hash && key.equals(k))) {
                    oldValue = e.value;
                    if (!onlyIfAbsent) {
                        e.value = value;
                        ++modCount;
                    }
                    break;
                }
                e = e.next;
            }
            else {
                // first 에 값이 있다는 것은 index 위치에 이미 값이 있어 충돌이 났다는 뜻이며, 연결 리스트 헤드 삽입(head insertion)을 합니다.
                if (node != null)
                    node.setNext(first);
                else
                    node = new HashEntry<K,V>(hash, key, value, first);
                int c = count + 1;
                // 용량이 확장 임계값보다 크고 최대 용량보다 작으면 확장
                if (c > threshold && tab.length < MAXIMUM_CAPACITY)
                    rehash(node);
                else
                    // index 위치에 node 를 대입. node 는 하나의 요소일 수도 있고 연결 리스트의 헤드일 수도 있습니다
                    setEntryAt(tab, index, node);
                ++modCount;
                count = c;
                oldValue = null;
                break;
            }
        }
    } finally {
        unlock();
    }
    return oldValue;
}
```

`Segment` 는 `ReentrantLock` 을 상속하므로 `Segment` 내부에서 락을 편리하게 획득할 수 있으며, put 흐름에서 바로 이 기능을 사용합니다.

1. `tryLock()` 으로 락을 획득하고, 획득하지 못하면 **`scanAndLockForPut`** 메서드로 계속 획득합니다.

2. put 할 데이터가 들어갈 index 위치를 계산한 뒤, 그 위치의 `HashEntry` 를 가져옵니다.

3. 새 요소를 put 하기 위해 순회합니다. 왜 순회할까요? 여기서 가져온 `HashEntry` 가 빈 요소일 수도 있고 이미 연결 리스트가 존재할 수도 있으므로 구분해서 처리해야 하기 때문입니다.

   이 위치의 **`HashEntry` 가 존재하지 않는 경우**：

   1. 현재 용량이 확장 임계값보다 크고 최대 용량보다 작으면 **확장합니다**.
   2. 그대로 헤드 삽입으로 삽입합니다.

   이 위치의 **`HashEntry` 가 존재하는 경우**：

   1. 연결 리스트의 현재 요소의 key 와 hash 값이 put 할 key 및 hash 값과 일치하는지 판단합니다. 일치하면 값을 교체합니다
   2. 일치하지 않으면 연결 리스트의 다음 노드를 가져오며, 같은 것을 발견해 값을 교체하거나 연결 리스트 순회가 끝날 때까지 같은 것이 없을 때까지 반복합니다.
      1. 현재 용량이 확장 임계값보다 크고 최대 용량보다 작으면 **확장합니다**.
      2. 그대로 연결 리스트 헤드 삽입으로 삽입합니다.

4. 삽입하려는 위치에 이미 존재했다면 교체한 뒤 이전 값을 반환하고, 그렇지 않으면 null 을 반환합니다.

첫 번째 단계의 `scanAndLockForPut` 연산은 여기서 소개하지 않았는데, 이 메서드가 하는 일은 `tryLock()` 으로 계속 스핀하며 락을 획득하는 것입니다. 스핀 횟수가 지정한 횟수보다 커지면 `lock()` 으로 블로킹하며 락을 획득합니다. 스핀하는 동안 hash 위치의 `HashEntry` 도 겸사겸사 가져옵니다.

```java
private HashEntry<K,V> scanAndLockForPut(K key, int hash, V value) {
    HashEntry<K,V> first = entryForHash(this, hash);
    HashEntry<K,V> e = first;
    HashEntry<K,V> node = null;
    int retries = -1; // negative while locating node
    // 스핀하며 락 획득
    while (!tryLock()) {
        HashEntry<K,V> f; // to recheck first below
        if (retries < 0) {
            if (e == null) {
                if (node == null) // speculatively create node
                    node = new HashEntry<K,V>(hash, key, value, null);
                retries = 0;
            }
            else if (key.equals(e.key))
                retries = 0;
            else
                e = e.next;
        }
        else if (++retries > MAX_SCAN_RETRIES) {
            // 스핀이 지정한 횟수에 도달하면 락을 획득할 때까지 블로킹하며 대기
            lock();
            break;
        }
        else if ((retries & 1) == 0 &&
                 (f = entryForHash(this, hash)) != first) {
            e = first = f; // re-traverse if entry changed
            retries = -1;
        }
    }
    return node;
}

```

### 4. 확장 rehash

`ConcurrentHashMap` 의 확장은 원래의 두 배로만 이루어집니다. 기존 배열의 데이터를 새 배열로 옮길 때 위치는 그대로이거나 `index+ oldSize` 가 되며, 인자로 받은 node 는 확장 이후에 연결 리스트 **헤드 삽입**으로 지정한 위치에 삽입됩니다.

```java
private void rehash(HashEntry<K,V> node) {
    HashEntry<K,V>[] oldTable = table;
    // 이전 용량
    int oldCapacity = oldTable.length;
    // 새 용량, 두 배로 확대
    int newCapacity = oldCapacity << 1;
    // 새 확장 임계값
    threshold = (int)(newCapacity * loadFactor);
    // 새 배열 생성
    HashEntry<K,V>[] newTable = (HashEntry<K,V>[]) new HashEntry[newCapacity];
    // 새 마스크. 기본값 2 는 확장 후 4 가 되고, -1 하면 3 이며 이진수로는 11 입니다.
    int sizeMask = newCapacity - 1;
    for (int i = 0; i < oldCapacity ; i++) {
        // 이전 배열을 순회
        HashEntry<K,V> e = oldTable[i];
        if (e != null) {
            HashEntry<K,V> next = e.next;
            // 새 위치를 계산합니다. 새 위치는 변하지 않거나 이전 위치+이전 용량 중 하나일 수밖에 없습니다.
            int idx = e.hash & sizeMask;
            if (next == null)   //  Single node on list
                // 현재 위치가 아직 연결 리스트가 아니라 요소 하나뿐이면 바로 대입
                newTable[idx] = e;
            else { // Reuse consecutive sequence at same slot
                // 연결 리스트인 경우
                HashEntry<K,V> lastRun = e;
                int lastIdx = idx;
                // 새 위치는 변하지 않거나 이전 위치+이전 용량 중 하나일 수밖에 없습니다.
                // 순회가 끝나면 lastRun 뒤에 있는 요소들의 위치는 모두 같습니다
                for (HashEntry<K,V> last = next; last != null; last = last.next) {
                    int k = last.hash & sizeMask;
                    if (k != lastIdx) {
                        lastIdx = k;
                        lastRun = last;
                    }
                }
                // lastRun 뒤에 있는 요소들의 위치는 모두 같으므로 그대로 연결 리스트로서 새 위치에 대입합니다.
                newTable[lastIdx] = lastRun;
                // Clone remaining nodes
                for (HashEntry<K,V> p = e; p != lastRun; p = p.next) {
                    // 나머지 요소를 순회하며 지정한 k 위치에 헤드 삽입합니다.
                    V v = p.value;
                    int h = p.hash;
                    int k = h & sizeMask;
                    HashEntry<K,V> n = newTable[k];
                    newTable[k] = new HashEntry<K,V>(h, p.key, v, n);
                }
            }
        }
    }
    // 헤드 삽입으로 새 노드를 삽입
    int nodeIndex = node.hash & sizeMask; // add the new node
    node.setNext(newTable[nodeIndex]);
    newTable[nodeIndex] = node;
    table = newTable;
}
```

마지막 두 개의 for 루프가 의아한 분도 있을 것입니다. 첫 번째 for 는 그 뒤에 이어지는 모든 next 노드의 새 위치가 동일한 노드를 찾기 위한 것이고, 이 노드부터를 하나의 연결 리스트로서 새 위치에 대입합니다. 두 번째 for 루프는 나머지 요소를 헤드 삽입으로 지정한 위치의 연결 리스트에 삽입하기 위한 것입니다. ~~이렇게 구현한 이유는 확률 통계에 기반했기 때문일 수 있으며, 깊이 연구한 분이 의견을 남겨 주셔도 좋습니다.~~

내부의 두 번째 `for` 루프에서는 이전 것을 재사용하지 않고 `new HashEntry<K,V>(h, p.key, v, n)` 으로 새로운 `HashEntry` 를 생성합니다. 이전 것을 재사용하면 순회 중인（예를 들어 `get` 메서드를 실행 중인） 스레드가 포인터 수정 때문에 더 이상 순회를 이어 갈 수 없게 되기 때문입니다. 주석에서 말하듯이：

> 교체된 노드는 테이블을 동시에 순회하고 있을 수 있는 어떤 읽기 스레드도 더 이상 참조하지 않게 되는 즉시 가비지 컬렉션 대상이 됩니다.
>
> The nodes they replace will be garbage collectable as soon as they are no longer referenced by any reader thread that may be in the midst of concurrently traversing table

왜 `for` 루프를 하나 더 사용해 `lastRun` 을 찾아야 할까요? 사실은 객체 생성 횟수를 줄이기 위해서이며, 주석에서 말하듯이：

> 통계적으로 기본 임계값에서는 테이블 용량이 두 배가 될 때 노드의 약 6분의 1 정도만 복제하면 됩니다.
>
> Statistically, at the default threshold, only about one-sixth of them need cloning when a table doubles.

### 5. get

여기까지 오면 아주 간단합니다. get 메서드는 두 단계면 충분합니다.

1. key 의 저장 위치를 계산합니다.
2. 지정한 위치를 순회하며 같은 key 의 value 값을 찾습니다.

```java
public V get(Object key) {
    Segment<K,V> s; // manually integrate access methods to reduce overhead
    HashEntry<K,V>[] tab;
    int h = hash(key);
    long u = (((h >>> segmentShift) & segmentMask) << SSHIFT) + SBASE;
    // key 의 저장 위치를 계산
    if ((s = (Segment<K,V>)UNSAFE.getObjectVolatile(segments, u)) != null &&
        (tab = s.table) != null) {
        for (HashEntry<K,V> e = (HashEntry<K,V>) UNSAFE.getObjectVolatile
                 (tab, ((long)(((tab.length - 1) & h)) << TSHIFT) + TBASE);
             e != null; e = e.next) {
            // 연결 리스트이면 순회하며 같은 key 의 value 를 찾습니다.
            K k;
            if ((k = e.key) == key || (e.hash == h && key.equals(k)))
                return e.value;
        }
    }
    return null;
}
```

## 2. ConcurrentHashMap 1.8

전반적으로 `ConcurrentHashMap` 은 Java8 에서 Java7 에 비해 변화가 꽤 큽니다，

### 1. 저장 구조

![Java8 ConcurrentHashMap 저장 구조（그림 출처: javadoop）](https://oss.javaguide.cn/github/javaguide/java/collection/java8_concurrenthashmap.png)

Java8 의 ConcurrentHashMap 은 Java7 에 비해 변화가 비교적 큽니다. 더 이상 기존의 **Segment 배열 + HashEntry 배열 + 연결 리스트** 가 아니라 **Node 배열 + 연결 리스트 / 레드-블랙 트리** 입니다. 충돌 연결 리스트가 일정 길이에 도달하면 연결 리스트가 레드-블랙 트리로 변환됩니다.

### 2. 초기화 initTable

```java
/**
 * Initializes table, using the size recorded in sizeCtl.
 */
private final Node<K,V>[] initTable() {
    Node<K,V>[] tab; int sc;
    while ((tab = table) == null || tab.length == 0) {
        //　sizeCtl < 0 이면 다른 스레드가 CAS 에 성공해 초기화를 진행 중이라는 뜻입니다.
        if ((sc = sizeCtl) < 0)
            // CPU 사용권을 양보
            Thread.yield(); // lost initialization race; just spin
        else if (U.compareAndSwapInt(this, SIZECTL, sc, -1)) {
            try {
                if ((tab = table) == null || tab.length == 0) {
                    int n = (sc > 0) ? sc : DEFAULT_CAPACITY;
                    @SuppressWarnings("unchecked")
                    Node<K,V>[] nt = (Node<K,V>[])new Node<?,?>[n];
                    table = tab = nt;
                    sc = n - (n >>> 2);
                }
            } finally {
                sizeCtl = sc;
            }
            break;
        }
    }
    return tab;
}
```

소스 코드를 보면 `ConcurrentHashMap` 의 초기화가 **스핀과 CAS** 연산으로 이루어짐을 알 수 있습니다. 여기서 주의할 것은 변수 `sizeCtl`（sizeControl 의 약자）로, 이 값이 현재의 초기화 상태를 결정합니다.

1. -1 은 초기화 중임을 뜻하며, 다른 스레드는 스핀하며 기다려야 합니다
2. -N 은 table 이 확장 중임을 뜻하며, 상위 16비트는 확장의 식별 스탬프를, 하위 16비트에서 1을 뺀 값은 확장을 진행 중인 스레드 수를 나타냅니다
3. 0 은 table 이 아직 초기화되지 않았음을 뜻하며, 초기화 시 기본 용량을 사용합니다
4. \>0 은 table 이 이미 초기화되었다면 table 확장의 임계값을 뜻합니다.

### 3. put

put 소스 코드를 바로 훑어보겠습니다.

```java
public V put(K key, V value) {
    return putVal(key, value, false);
}

/** Implementation for put and putIfAbsent */
final V putVal(K key, V value, boolean onlyIfAbsent) {
    // key 와 value 는 null 일 수 없음
    if (key == null || value == null) throw new NullPointerException();
    int hash = spread(key.hashCode());
    int binCount = 0;
    for (Node<K,V>[] tab = table;;) {
        // f = 목표 위치의 요소
        Node<K,V> f; int n, i, fh;// fh 는 이후 목표 위치 요소의 hash 값을 저장
        if (tab == null || (n = tab.length) == 0)
            // 배열 버킷이 비어 있으면 배열 버킷을 초기화（스핀+CAS)
            tab = initTable();
        else if ((f = tabAt(tab, i = (n - 1) & hash)) == null) {
            // 버킷이 비어 있으면 CAS 로 넣으며, 락을 걸지 않고 성공하면 바로 break 로 빠져나옴
            if (casTabAt(tab, i, null,new Node<K,V>(hash, key, value, null)))
                break;  // no lock when adding to empty bin
        }
        else if ((fh = f.hash) == MOVED)
            tab = helpTransfer(tab, f);
        else {
            V oldVal = null;
            // synchronized 로 락을 걸고 노드를 추가
            synchronized (f) {
                if (tabAt(tab, i) == f) {
                    // 연결 리스트인 경우
                    if (fh >= 0) {
                        binCount = 1;
                        // 반복하며 새 노드를 추가하거나 기존 노드를 덮어씀
                        for (Node<K,V> e = f;; ++binCount) {
                            K ek;
                            if (e.hash == hash &&
                                ((ek = e.key) == key ||
                                 (ek != null && key.equals(ek)))) {
                                oldVal = e.val;
                                if (!onlyIfAbsent)
                                    e.val = value;
                                break;
                            }
                            Node<K,V> pred = e;
                            if ((e = e.next) == null) {
                                pred.next = new Node<K,V>(hash, key,
                                                          value, null);
                                break;
                            }
                        }
                    }
                    else if (f instanceof TreeBin) {
                        // 레드-블랙 트리
                        Node<K,V> p;
                        binCount = 2;
                        if ((p = ((TreeBin<K,V>)f).putTreeVal(hash, key,
                                                       value)) != null) {
                            oldVal = p.val;
                            if (!onlyIfAbsent)
                                p.val = value;
                        }
                    }
                }
            }
            if (binCount != 0) {
                if (binCount >= TREEIFY_THRESHOLD)
                    treeifyBin(tab, i);
                if (oldVal != null)
                    return oldVal;
                break;
            }
        }
    }
    addCount(1L, binCount);
    return null;
}
```

1. key 로 hashcode 를 계산합니다.

2. 초기화가 필요한지 판단합니다.

3. 현재 key 로 찾은 Node 가 비어 있으면 현재 위치에 데이터를 쓸 수 있다는 뜻이므로 CAS 로 쓰기를 시도하고, 실패하면 루프로 다시 들어가 최신 상태를 판단합니다.

4. 현재 위치의 `hashcode == MOVED == -1` 이면 확장이 필요합니다.

5. 위 조건에 모두 해당하지 않으면 synchronized 락으로 데이터를 씁니다.

6. 개수가 `TREEIFY_THRESHOLD` 보다 크면 트리화 메서드를 실행해야 하며, `treeifyBin` 에서는 먼저 현재 배열 길이가 ≥64 일 때만 연결 리스트를 레드-블랙 트리로 변환합니다.

### 4. get

get 흐름은 비교적 간단하므로 소스 코드를 바로 훑어보겠습니다.

```java
public V get(Object key) {
    Node<K,V>[] tab; Node<K,V> e, p; int n, eh; K ek;
    // key 가 위치한 hash 위치
    int h = spread(key.hashCode());
    if ((tab = table) != null && (n = tab.length) > 0 &&
        (e = tabAt(tab, (n - 1) & h)) != null) {
        // 지정한 위치의 요소가 존재하고 헤드 노드의 hash 값이 같으면
        if ((eh = e.hash) == h) {
            if ((ek = e.key) == key || (ek != null && key.equals(ek)))
                // key hash 값이 같고 key 값도 같으면 요소의 value 를 바로 반환
                return e.val;
        }
        else if (eh < 0)
            // 헤드 노드의 hash 값이 0보다 작으면 확장 중이거나 레드-블랙 트리라는 뜻이므로 find 로 조회
            return (p = e.find(h, key)) != null ? p.val : null;
        while ((e = e.next) != null) {
            // 연결 리스트이면 순회하며 조회
            if (e.hash == h &&
                ((ek = e.key) == key || (ek != null && key.equals(ek))))
                return e.val;
        }
    }
    return null;
}
```

get 과정을 정리해 봅니다：

1. hash 값으로 위치를 계산합니다.
2. 지정한 위치를 찾았을 때 헤드 노드가 찾던 것이면 그 value 를 바로 반환합니다.
3. 헤드 노드의 hash 값이 0보다 작으면 확장 중이거나 레드-블랙 트리라는 뜻이므로 해당 방식으로 조회합니다.
4. 연결 리스트이면 순회하며 조회합니다.

### 5. size 카운트

`ConcurrentHashMap` 의 `size()` 메서드는 현재 Map 에 있는 요소의 총 개수를 가져오는 데 쓰이지만, 고동시성 환경에서 요소 개수를 정확하고 효율적으로 집계하는 것은 기술적으로 어려운 문제입니다. Java8 은 정교한 분할 카운트 메커니즘으로 이 문제를 해결했습니다.

#### 5.1 왜 분할 카운트가 필요한가

동시성 환경에서 여러 스레드가 동시에 `put` 연산을 수행하면 모두 요소의 총 개수를 갱신해야 합니다. 공유 카운터 변수 하나를 사용하면 치열한 경쟁이 발생합니다. 모든 스레드가 같은 변수의 수정 권한을 다투게 되어 성능에 심각한 영향을 줍니다.

이 문제를 해결하기 위해 `ConcurrentHashMap` 은 **핫스팟 분산**이라는 설계 사상을 채택했습니다. 단일 카운터를 쓰지 않고 카운트를 여러 변수에 분산시키는 것입니다. 은행이 창구를 하나만 열지 않고 여러 창구를 열어 고객을 분산시키는 것과 같으며, 이렇게 하면 충돌을 크게 줄일 수 있습니다.

#### 5.2 baseCount 와 counterCells 의 설계

`ConcurrentHashMap` 은 내부적으로 카운트와 관련된 핵심 필드 두 개를 유지합니다：

- **baseCount**：기본 카운터로, 경쟁이 없을 때는 이 변수를 CAS 로 바로 갱신합니다. “메인 카운터”로 이해하면 됩니다.
- **counterCells**：카운터 배열입니다. 여러 스레드가 `baseCount` 를 두고 경쟁하다 실패하면 카운트 증분을 `counterCells` 배열의 서로 다른 위치로 분산시키려 시도합니다.
  - 각 스레드는 자신의 **Probe 값**（스레드 ID 로 생성한 일종의 해시 코드로 이해할 수 있습니다）에 따라 배열의 한 슬롯에 매핑되고, 이 “편향된 칸”에서 우선적으로 누적합니다.
  - **참고**：이 칸은 엄밀한 의미의 “스레드 전용”이 아니며, 해시 충돌이 나면 여러 스레드가 여전히 같은 슬롯에 매핑되어 동시에 갱신할 수 있습니다.

**예를 들어**：10 개의 스레드가 동시에 Map 에 요소를 추가한다고 가정합니다. 첫 번째 스레드는 CAS 로 `baseCount` 를 성공적으로 갱신했지만, 나머지 9 개 스레드는 `baseCount` 를 갱신할 때 경쟁이 있음을 발견하고 `counterCells` 배열에서 위치를 하나 찾아 누적합니다. 이 9 개 스레드는 배열의 서로 다른 위치로 분산될 수 있으며（예를 들어 스레드 2 는 `counterCells[1]`, 스레드 3 은 `counterCells[2]`）, 그렇게 경쟁이 한 지점에서 여러 지점으로 분산됩니다.

#### 5.3 put 시 카운트를 갱신하는 방법

`putVal` 메서드의 마지막에서 `addCount(1L, binCount)` 메서드를 호출하는 것을 볼 수 있는데, 이 메서드가 바로 요소 카운트를 갱신합니다.

`addCount` 의 실행 로직은 대략 다음과 같이 요약할 수 있습니다：

1. **우선 baseCount 갱신을 시도**

   - 현재 아직 `counterCells` 를 사용하지 않고 있다면（`counterCells == null`）, 스레드는 먼저 CAS 로 `baseCount` 를 직접 갱신해 봅니다.
   - CAS 가 성공하면 경쟁이 심하지 않다는 뜻이므로 바로 반환하면 됩니다.

2. **경쟁이 발생하면 counterCells 로 전환**

   - CAS 로 `baseCount` 를 갱신하는 데 실패했거나（다른 스레드가 경쟁 중이라는 뜻）, `counterCells` 가 이미 존재하면（시스템이 이전에 경쟁을 겪었다는 뜻）, 스레드는 `counterCells` 에서 갱신을 시도합니다：
     - 자신의 probe 값에 따라 어떤 슬롯에 매핑하고；
     - 그 슬롯에 해당하는 `CounterCell` 에 CAS 누적을 한 번 수행합니다.
   - 이 슬롯이 비어 있거나 CAS 가 여전히 충돌하면 더 “무거운” 경로인 `fullAddCount` 로 들어가, 그 안에서 슬롯 초기화와 슬롯 재선택 등을 담당합니다.

3. **counterCells 의 동적 초기화와 확장**
   - 경쟁이 꽤 치열하다고 감지되면（예：어떤 cell 의 CAS 도 자주 실패） `fullAddCount` 는 경량 스핀 락 `cellsBusy` 의 보호 아래에서：
     - `counterCells` 가 아직 초기화되지 않았다면 비교적 작은 배열（예를 들어 길이 2）을 초기화하고；
     - 이미 존재하고 길이가 아직 상한에 도달하지 않았다면（보통 CPU 코어 수를 넘지 않음） 2 배로 확장하여 카운트 슬롯을 더 늘리고 스레드를 더욱 분산시킵니다.

이러한 설계는 낮은 동시성에서는 단순한 `baseCount` 만 사용해 경로가 매우 짧고, 높은 동시성에서는 자동으로 분할 카운트로 전환하여 `counterCells` 와 확장 메커니즘으로 경쟁을 분산시킴으로써 성능과 정확성을 함께 확보합니다.

#### 5.4 sumCount 가 요소 총 개수를 계산하는 방법

`size()` 메서드를 호출하면 최종적으로 `sumCount()` 메서드가 호출되어 요소 총 개수를 계산합니다. `sumCount()` 의 로직은 매우 단순하고 직관적입니다：

1. `baseCount` 의 값을 기본값으로 읽습니다.
2. `counterCells` 배열을 순회하며 비어 있지 않은 모든 위치의 카운트 값을 기본값에 누적합니다.
3. 누적 결과를 반환합니다.

**참고**：

- **약한 일관성**：`sumCount()` 는 전 과정에서 **락을 걸지 않습니다**. 계산하는 동안 다른 스레드가 데이터를 삽입하면 반환 결과는 **근사값**에 불과합니다. 하지만 고동시성 환경에서 “찰나의 정확한 총계”를 추구하는 것은 비용이 너무 크고 의미도 없으며, 근사값이면 보통 충분합니다.
- **정수 오버플로**：`size()` 메서드는 `int` 타입을 반환합니다. 요소 수가 `Integer.MAX_VALUE` 를 초과하면 `Integer.MAX_VALUE` 만 반환합니다. Java 8 에서 추가된 **`mappingCount()`** 메서드는 `long` 타입을 반환하므로 더 큰 카운트를 나타내기에 적합하지만, 동시 갱신 중에는 여전히 추정값을 반환합니다.

## 3. 정리

Java7 의 `ConcurrentHashMap` 은 분할 락을 사용합니다. 즉 각 Segment 에서 동시에 하나의 스레드만 작업할 수 있고, 각 `Segment` 는 `HashMap` 배열과 비슷한 구조여서 확장할 수 있으며 충돌은 연결 리스트로 변환됩니다. 하지만 `Segment` 의 개수는 한 번 초기화되면 변경할 수 없습니다.

Java8 의 `ConcurrentHashMap` 은 `Synchronized` 락과 CAS 메커니즘을 사용합니다. 구조도 Java7 의 **`Segment` 배열 + `HashEntry` 배열 + 연결 리스트** 에서 **Node 배열 + 연결 리스트 / 레드-블랙 트리** 로 진화했으며, Node 는 HashEntry 와 비슷한 구조입니다. 충돌이 일정 크기에 도달하면 `TREEIFY_THRESHOLD = 8` 에서 레드-블랙 트리로 변환되고, 충돌이 일정 개수보다 적어지면 `UNTREEIFY_THRESHOLD = 6` 에서 다시 연결 리스트로 돌아갑니다.

`Synchronized` 의 성능에 의문을 가진 분도 있을 텐데, 사실 `Synchronized` 락은 락 업그레이드(lock escalation) 전략이 도입된 이후 성능이 더 이상 문제가 되지 않습니다. 관심 있는 분은 `Synchronized` 의 **락 업그레이드**를 직접 찾아보시기 바랍니다.
