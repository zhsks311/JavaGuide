---
title: Java 주요 동시성 컬렉션 정리
description: "Java 동시성 컬렉션 종합 정리: ConcurrentHashMap/CopyOnWriteArrayList/BlockingQueue 등 JUC 스레드 안전 컬렉션의 특성, 적합한 시나리오, 성능 비교를 자세히 설명합니다."
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: Java 동시성 컬렉션,ConcurrentHashMap,CopyOnWriteArrayList,BlockingQueue,ConcurrentLinkedQueue,스레드 안전 컬렉션
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/java-concurrent-collections.md

JDK가 제공하는 이러한 컬렉션은 대부분 `java.util.concurrent` 패키지에 있습니다.

- **`ConcurrentHashMap`** : 스레드 안전한 `HashMap`
- **`CopyOnWriteArrayList`** : 스레드 안전한 `List`로, 읽기가 많고 쓰기가 적은 상황에서 성능이 매우 좋으며 `Vector`보다 훨씬 뛰어납니다.
- **`ConcurrentLinkedQueue`** : 효율적인 동시성 큐로, 연결 리스트로 구현되어 있습니다. 스레드 안전한 `LinkedList`로 볼 수 있으며, 논블로킹 큐입니다.
- **`BlockingQueue`** : 인터페이스이며, JDK 내부에서 연결 리스트, 배열 등의 방식으로 이 인터페이스를 구현했습니다. 블로킹 큐를 나타내며, 데이터 공유 채널로 사용하기에 매우 적합합니다.
- **`ConcurrentSkipListMap`** : 스킵 리스트(Skip List) 구현체입니다. 스킵 리스트 자료 구조로 빠르게 조회하는 Map입니다.

## ConcurrentHashMap

`HashMap`은 스레드 안전하지 않다는 것을 알고 있습니다. 동시성 환경에서 사용해야 할 때 흔히 쓰는 해결 방법은 `Collections.synchronizedMap()` 메서드로 `HashMap`을 감싸 스레드 안전하게 만드는 것입니다. 하지만 이 방식은 전역 락 하나로 스레드 간 동시 접근을 동기화하기 때문에, 특히 고동시성 환경에서 심각한 성능 병목이 생깁니다.

이 문제를 해결하기 위해 `ConcurrentHashMap`이 등장했습니다. `HashMap`의 스레드 안전 버전으로서 더 효율적인 동시성 처리 능력을 제공합니다.

JDK 1.7에서 `ConcurrentHashMap`은 전체 버킷 배열을 여러 세그먼트(`Segment`, 세그먼트 락)로 분할했고, 각 락은 컬렉션 데이터의 일부만 잠급니다(아래에 그림이 있습니다). 여러 스레드가 컬렉션 안의 서로 다른 데이터 세그먼트에 접근하면 락 경쟁이 생기지 않으므로 동시 접근 효율이 높아집니다.

![Java 7 ConcurrentHashMap 저장 구조](https://oss.javaguide.cn/github/javaguide/java/collection/java7_concurrenthashmap.png)

JDK 1.8에서는 `ConcurrentHashMap`이 `Segment` 세그먼트 락을 없애고 `Node + CAS + synchronized`로 동시성 안전을 보장합니다. 자료 구조는 `HashMap` 1.8과 비슷하게 배열 + 연결 리스트/레드-블랙 트리입니다. Java 8은 연결 리스트의 길이가 일정 임계값(8)을 넘으면 연결 리스트(탐색 시간 복잡도 O(N))를 레드-블랙 트리(탐색 시간 복잡도 O(log(N)))로 변환합니다.

Java 8에서는 갱신 연산의 락 단위가 더 세밀해졌습니다. 락이 필요할 때 `synchronized`는 해당 버킷의 첫 번째 노드를 잠그므로, 서로 다른 버킷에 대한 갱신은 보통 동시에 진행할 수 있습니다. 읽기 연산은 일반적으로 락이 필요 없으며 갱신 연산과 동시에 진행될 수 있습니다.

![Java 8 ConcurrentHashMap 저장 구조](https://oss.javaguide.cn/github/javaguide/java/collection/java8_concurrenthashmap.png)

`ConcurrentHashMap`에 대한 자세한 소개는 제가 쓴 [`ConcurrentHashMap` 소스 코드 분석](java--collection--concurrent-hash-map-source-code.md)을 참고하세요.

## CopyOnWriteArrayList

JDK 1.5에서 `CopyOnWriteArrayList`가 도입되기 전에는 오래된 `Vector` 외에도 `Collections.synchronizedList()`로 일반 `List`를 감싸 동기화된 접근 기능을 얻을 수 있었습니다. `Vector`의 추가·삭제·수정·조회 메서드는 기본적으로 모두 `synchronized`가 붙어 있어 개별 메서드 호출은 스레드 안전하지만, 복합 연산에는 별도의 동기화가 필요합니다.

JDK 1.5는 `java.util.concurrent`(JUC) 패키지를 도입했고, 여기에는 스레드 안전하면서 동시성 성능도 좋은 컬렉션이 많이 포함되어 있습니다. 그중 스레드 안전한 `List` 구현체는 `CopyOnWriteArrayList`가 유일합니다.

대부분의 비즈니스 시나리오에서는 읽기 연산이 쓰기 연산보다 훨씬 많습니다. 읽기 연산은 기존 데이터를 수정하지 않으므로 매번 읽을 때마다 락을 거는 것은 사실상 자원 낭비입니다. 오히려 여러 스레드가 `List`의 내부 데이터에 동시에 접근하도록 허용해야 합니다. 읽기 연산에는 안전하기 때문입니다.

이런 접근은 `ReentrantReadWriteLock` 읽기-쓰기 락의 설계 사상, 즉 읽기-읽기는 상호 배제하지 않고 읽기-쓰기와 쓰기-쓰기는 상호 배제한다(읽기-읽기만 상호 배제하지 않음)는 것과 매우 비슷합니다. `CopyOnWriteArrayList`는 이 사상을 한 단계 더 발전시켜 구현했습니다. 읽기 성능을 극대화하기 위해 `CopyOnWriteArrayList`의 읽기 연산은 락이 전혀 필요 없습니다. 더 대단한 점은 쓰기 연산도 읽기 연산을 막지 않으며, 쓰기-쓰기만 상호 배제된다는 것입니다. 이렇게 해서 읽기 성능을 크게 높일 수 있습니다.

`CopyOnWriteArrayList`가 스레드 안전한 핵심은 **쓰기 시 복사(Copy-On-Write)** 전략을 사용한다는 데 있으며, 이는 이름에서도 알 수 있습니다.

`CopyOnWriteArrayList`의 내용을 수정(`add`, `set`, `remove` 등의 연산)해야 할 때는 원래 배열을 직접 수정하지 않고, 먼저 내부 배열의 복사본을 만들어 복사본 배열을 수정한 다음, 수정이 끝난 배열을 다시 대입합니다. 이렇게 하면 쓰기 연산이 읽기 연산에 영향을 주지 않습니다.

`CopyOnWriteArrayList`에 대한 자세한 소개는 제가 쓴 [`CopyOnWriteArrayList` 소스 코드 분석](java--collection--copyonwritearraylist-source-code.md)을 참고하세요.

## ConcurrentLinkedQueue

Java가 제공하는 스레드 안전한 `Queue`는 **블로킹 큐**와 **논블로킹 큐**로 나눌 수 있습니다. 블로킹 큐의 대표적인 예는 `BlockingQueue`이고, 논블로킹 큐의 대표적인 예는 `ConcurrentLinkedQueue`입니다. 실제 애플리케이션에서는 필요에 따라 블로킹 큐나 논블로킹 큐를 선택해야 합니다. **블로킹 큐는 락으로 구현할 수 있고, 논블로킹 큐는 CAS 연산으로 구현할 수 있습니다.**

이름에서 알 수 있듯이 `ConcurrentLinkedQueue`는 연결 리스트를 자료 구조로 사용합니다. `ConcurrentLinkedQueue`는 고동시성 환경에서 성능이 가장 좋은 큐라고 할 수 있습니다. 성능이 좋은 이유는 내부 구현이 복잡하기 때문입니다.

`ConcurrentLinkedQueue`의 내부 코드는 분석하지 않겠습니다. `ConcurrentLinkedQueue`가 주로 CAS 논블로킹 알고리즘으로 스레드 안전을 구현한다는 점만 알아 두면 됩니다.

`ConcurrentLinkedQueue`는 성능 요구가 상대적으로 높고, 큐에 대한 읽기와 쓰기를 여러 스레드가 동시에 수행하는 시나리오에 적합합니다. 즉 큐에 락을 거는 비용이 크다면 락 프리인 `ConcurrentLinkedQueue`로 대체하는 것이 적합합니다.

## BlockingQueue

### BlockingQueue 소개

앞에서 고성능 논블로킹 큐로 `ConcurrentLinkedQueue`를 이미 언급했습니다. 이제 블로킹 큐인 `BlockingQueue`를 살펴보겠습니다. 블로킹 큐(`BlockingQueue`)는 "생산자-소비자" 문제에 널리 쓰입니다. `BlockingQueue`가 블로킹 가능한 삽입과 제거 메서드를 제공하기 때문입니다. 큐가 가득 차면 생산자 스레드는 큐에 빈 공간이 생길 때까지 블로킹되고, 큐가 비어 있으면 소비자 스레드는 큐에 요소가 들어올 때까지 블로킹됩니다.

`BlockingQueue`는 `Queue`를 상속한 인터페이스이므로 그 구현 클래스를 `Queue` 구현체로도 사용할 수 있고, `Queue`는 다시 `Collection` 인터페이스를 상속합니다. 다음은 `BlockingQueue`의 관련 구현 클래스입니다.

![BlockingQueue의 구현 클래스](https://oss.javaguide.cn/github/javaguide/java/51622268.jpg)

아래에서는 자주 쓰는 `BlockingQueue` 구현 클래스 3개, 즉 `ArrayBlockingQueue`, `LinkedBlockingQueue`, `PriorityBlockingQueue`를 주로 소개합니다.

### ArrayBlockingQueue

`ArrayBlockingQueue`는 `BlockingQueue` 인터페이스의 유한(bounded) 큐 구현 클래스로, 내부적으로 배열을 사용해 구현합니다.

```java
public class ArrayBlockingQueue<E>
extends AbstractQueue<E>
implements BlockingQueue<E>, Serializable{}
```

`ArrayBlockingQueue`는 한 번 생성하면 용량을 바꿀 수 없습니다. 동시성 제어는 재진입 가능 락 `ReentrantLock`을 사용하며, 삽입 연산이든 읽기 연산이든 모두 락을 획득해야 수행할 수 있습니다. 큐가 가득 찼을 때 요소를 큐에 넣으려 하면 연산이 블로킹되고, 빈 큐에서 요소를 꺼내려 해도 마찬가지로 블로킹됩니다.

`ArrayBlockingQueue`는 기본적으로 대기 중인 스레드의 큐 접근 공정성을 보장하지 않습니다. 공정 정책을 활성화하면 경쟁이 있을 때 큐가 FIFO 순서로 대기 중인 생산자나 소비자에게 접근 기회를 부여합니다. 이는 큐 안의 대기 순서를 설명하는 것이며, 운영체제가 실제 시계 시간 기준으로 엄격하게 스레드를 스케줄링한다는 뜻은 아닙니다. 비공정 모드에서는 오래 블로킹된 스레드가 여전히 제때 큐에 접근하지 못할 수 있습니다. 공정 정책은 보통 처리량을 떨어뜨리며, 필요하다면 다음 코드처럼 사용할 수 있습니다.

```java
private static ArrayBlockingQueue<Integer> blockingQueue = new ArrayBlockingQueue<Integer>(10,true);
```

### LinkedBlockingQueue

`LinkedBlockingQueue`는 **단방향 연결 리스트**를 기반으로 구현한 블로킹 큐로, 무한(unbounded) 큐로도 유한 큐로도 사용할 수 있으며 FIFO 특성을 만족합니다. `ArrayBlockingQueue`보다 처리량이 높습니다. `LinkedBlockingQueue`의 용량이 급격히 늘어 많은 메모리를 소모하는 것을 막기 위해, 보통 `LinkedBlockingQueue` 객체를 생성할 때 크기를 지정합니다. 지정하지 않으면 용량은 `Integer.MAX_VALUE`가 됩니다.

**관련 생성자:**

```java
    /**
     *어떤 의미에서는 무한 큐
     * Creates a {@code LinkedBlockingQueue} with a capacity of
     * {@link Integer#MAX_VALUE}.
     */
    public LinkedBlockingQueue() {
        this(Integer.MAX_VALUE);
    }

    /**
     *유한 큐
     * Creates a {@code LinkedBlockingQueue} with the given (fixed) capacity.
     *
     * @param capacity the capacity of this queue
     * @throws IllegalArgumentException if {@code capacity} is not greater
     *         than zero
     */
    public LinkedBlockingQueue(int capacity) {
        if (capacity <= 0) throw new IllegalArgumentException();
        this.capacity = capacity;
        last = head = new Node<E>(null);
    }
```

### PriorityBlockingQueue

`PriorityBlockingQueue`는 우선순위를 지원하는 무한 블로킹 큐입니다. 기본적으로 요소를 자연 순서(natural ordering)로 정렬하며, 사용자 정의 클래스에서 `compareTo()` 메서드를 구현해 정렬 규칙을 지정하거나, 초기화할 때 생성자 파라미터 `Comparator`로 정렬 규칙을 지정할 수도 있습니다.

`PriorityBlockingQueue`의 동시성 제어는 재진입 가능 락 `ReentrantLock`을 사용하며, 큐는 무한 큐입니다(`ArrayBlockingQueue`는 유한 큐이고, `LinkedBlockingQueue`도 생성자에 `capacity`를 전달해 큐의 최대 용량을 지정할 수 있지만, `PriorityBlockingQueue`는 초기 큐 크기만 지정할 수 있고 이후 요소를 삽입할 때 **공간이 부족하면 자동으로 확장됩니다**).

간단히 말해 `PriorityQueue`의 스레드 안전 버전입니다. null 값은 삽입할 수 없으며, 큐에 삽입하는 객체는 크기를 비교할 수 있어야(comparable) 합니다. 그렇지 않으면 `ClassCastException` 예외가 발생합니다. 삽입 연산인 put 메서드는 무한 큐이므로 block되지 않습니다(take 메서드는 큐가 비어 있을 때 블로킹됩니다).

**추천 글:** [《Java 동시성 큐 BlockingQueue 읽어 보기》](https://javadoop.com/post/java-concurrent-queue)(중국어 글)

## ConcurrentSkipListMap

> 아래 내용은 Geek Time 칼럼 [《데이터 구조와 알고리즘의 아름다움》](https://time.geekbang.org/column/intro/126?code=zl3GYeAsRI4rEJIBNu5B/km7LSZsPDlGWQEpAYw5Vu0=&utm_term=SPoster “《데이터 구조와 알고리즘의 아름다움》”)(중국어 글)과 《실전 Java 고동시성 프로그램 설계》(중국어 도서)를 참고했습니다.

`ConcurrentSkipListMap`을 소개하기에 앞서 스킵 리스트를 간단히 이해해 봅시다.

단일 연결 리스트는 정렬되어 있더라도 특정 데이터를 찾으려면 처음부터 끝까지 순회할 수밖에 없어 효율이 낮습니다. 스킵 리스트는 다릅니다. 스킵 리스트는 빠른 조회에 쓸 수 있는 자료 구조로, 균형 트리와 약간 비슷합니다. 둘 다 요소를 빠르게 조회할 수 있습니다. 하지만 중요한 차이가 있습니다. 균형 트리에 삽입하거나 삭제하면 트리 전체를 한 번 재조정해야 할 가능성이 높습니다. 반면 스킵 리스트의 삽입과 삭제는 전체 자료 구조의 일부분만 조작하면 됩니다. 그 결과 고동시성 환경에서 균형 트리의 스레드 안전을 보장하려면 전역 락이 필요하지만, 스킵 리스트는 부분 락만 있으면 됩니다. 따라서 고동시성 환경에서 더 좋은 성능을 얻을 수 있습니다. 조회 성능 면에서도 스킵 리스트의 시간 복잡도는 **O(logn)** 이므로, JDK는 동시성 자료 구조로 스킵 리스트를 사용해 Map을 구현했습니다.

스킵 리스트의 본질은 여러 개의 연결 리스트를 동시에 유지하되, 이 리스트들이 계층으로 나뉘어 있다는 것입니다.

![2단계 인덱스 스킵 리스트](https://oss.javaguide.cn/github/javaguide/java/93666217.jpg)

가장 아래 계층의 연결 리스트는 스킵 리스트의 모든 요소를 유지하며, 위의 각 계층 리스트는 바로 아래 계층의 부분집합입니다.

스킵 리스트 안의 모든 연결 리스트의 요소는 정렬되어 있습니다. 조회할 때는 최상위 리스트에서부터 찾기 시작할 수 있습니다. 찾는 요소가 현재 방문 중인 노드의 후속 노드보다 작다는 것(또는 후속 노드가 비어 있다는 것)을 발견하면 아래 계층의 리스트로 내려가 계속 찾습니다. 즉 조회 과정에서 탐색이 건너뛰듯 이루어집니다. 위 그림처럼 스킵 리스트에서 요소 18을 찾는 경우를 보겠습니다.

![스킵 리스트에서 요소 18 찾기](https://oss.javaguide.cn/github/javaguide/java/32005738.jpg)

18을 찾을 때 원래는 18번 순회해야 했지만 이제는 7번이면 됩니다. 연결 리스트 길이가 클수록 인덱스를 구성해 조회할 때의 효율 향상이 매우 뚜렷해집니다.

위 내용에서 쉽게 알 수 있듯이 **스킵 리스트는 공간을 시간과 맞바꾸는 알고리즘입니다.**

스킵 리스트로 `Map`을 구현하는 것과 해시 알고리즘으로 `Map`을 구현하는 것의 또 다른 차이는, 해시는 요소의 순서를 보존하지 않지만 스킵 리스트의 모든 요소는 정렬되어 있다는 점입니다. 따라서 스킵 리스트를 순회하면 정렬된 결과를 얻습니다. 애플리케이션에 순서가 필요하다면 스킵 리스트가 최선의 선택입니다. JDK에서 이 자료 구조를 구현한 클래스가 `ConcurrentSkipListMap`입니다.

## 참고

- 《실전 Java 고동시성 프로그램 설계》(중국어 도서)
- <https://javadoop.com/post/java-concurrent-queue>
- <https://juejin.im/post/5aeebd02518825672f19c546>
