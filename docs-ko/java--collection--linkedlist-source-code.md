---
title: LinkedList 소스 코드 분석
description: LinkedList 소스 코드 심층 분석 - 이중 연결 리스트 구조, Deque 인터페이스 구현, 머리/꼬리 삽입·삭제의 O(1) 시간 복잡도, ArrayList와의 성능 비교 및 적합한 사용 시나리오를 분석합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: LinkedList 소스 코드,이중 연결 리스트,Deque 인터페이스,LinkedList와 ArrayList의 차이,삽입 삭제 성능,연결 리스트 구현
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/linkedlist-source-code.md

## LinkedList 소개

`LinkedList`는 이중 연결 리스트(doubly linked list)를 기반으로 구현된 컬렉션 클래스로, `ArrayList`와 자주 비교됩니다. `LinkedList`와 `ArrayList`의 자세한 비교는 [Java 컬렉션 면접 질문 총정리 (상)](java--collection--java-collection-questions-01.md)에서 자세히 다루었습니다.

![이중 연결 리스트](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/bidirectional-linkedlist.png)

다만 프로젝트에서 `LinkedList`를 사용하는 경우는 보통 거의 없습니다. `LinkedList`가 필요한 상황은 대부분 `ArrayList`로 대체할 수 있고, 성능도 대체로 더 좋습니다! `LinkedList`의 저자인 조슈아 블로크(Josh Bloch) 본인도 `LinkedList`를 한 번도 써 본 적이 없다고 말했습니다.

![](https://oss.javaguide.cn/github/javaguide/redisimage-20220412110853807.png)

또한 `LinkedList`가 연결 리스트라서 요소 추가/삭제 시나리오에 가장 적합할 것이라고 무의식적으로 생각해서는 안 됩니다. 위에서도 말했듯이 `LinkedList`는 머리나 꼬리에서 요소를 삽입하거나 삭제할 때만 시간 복잡도가 O(1)에 가깝고, 그 외의 경우 요소 추가/삭제의 평균 시간 복잡도는 O(n)입니다.

### LinkedList의 요소 삽입과 삭제 시간 복잡도는?

- 머리 삽입/삭제: 헤드 노드의 포인터만 수정하면 삽입/삭제가 완료되므로 시간 복잡도는 O(1)입니다.
- 꼬리 삽입/삭제: 테일 노드의 포인터만 수정하면 삽입/삭제가 완료되므로 시간 복잡도는 O(1)입니다.
- 지정 위치 삽입/삭제: 먼저 지정한 위치까지 이동한 다음 해당 노드의 포인터를 수정해 삽입/삭제를 완료해야 합니다. 다만 머리와 꼬리 포인터가 모두 있으므로 더 가까운 포인터에서 출발할 수 있어 평균 n/4개의 요소를 순회해야 하며, 시간 복잡도는 O(n)입니다.

### LinkedList는 왜 RandomAccess 인터페이스를 구현하지 않을까요?

`RandomAccess`는 이 인터페이스를 구현한 클래스가 임의 접근(즉 인덱스로 요소에 빠르게 접근하는 것)을 지원함을 나타내는 마커 인터페이스입니다. `LinkedList`의 내부 데이터 구조는 연결 리스트이고 메모리 주소가 연속적이지 않아 포인터로만 위치를 찾을 수 있으며 임의의 빠른 접근을 지원하지 않기 때문에 `RandomAccess` 인터페이스를 구현할 수 없습니다.

## LinkedList 소스 코드 분석

여기서는 JDK1.8을 예로 들어 `LinkedList`의 핵심 내부 소스 코드를 분석합니다.

`LinkedList`의 클래스 정의는 다음과 같습니다.

```java
public class LinkedList<E>
    extends AbstractSequentialList<E>
    implements List<E>, Deque<E>, Cloneable, java.io.Serializable
{
  //...
}
```

`LinkedList`는 `AbstractSequentialList`를 상속하고, `AbstractSequentialList`는 다시 `AbstractList`를 상속합니다.

`ArrayList`의 소스 코드를 읽어 보았다면 알겠지만 `ArrayList`도 `AbstractList`를 상속하므로, `LinkedList`의 대부분의 메서드는 `ArrayList`와 비슷합니다.

`LinkedList`는 다음 인터페이스를 구현합니다.

- `List`: 리스트임을 나타내며, 추가, 삭제, 검색 등의 연산을 지원하고 인덱스로 접근할 수 있습니다.
- `Deque`: `Queue` 인터페이스를 상속하며 양방향 큐(double-ended queue)의 특성을 가지고 있어 양쪽 끝에서 요소를 삽입하고 삭제할 수 있으므로 스택과 큐 같은 자료구조를 구현하기 편리합니다. `Deque`의 발음은 "deck" [dɛk]이며, 대부분의 사람들이 잘못 읽는다는 점에 주의하세요.
- `Cloneable`: 복사 능력이 있음을 나타내며 깊은 복사 또는 얕은 복사를 수행할 수 있습니다.
- `Serializable`: 직렬화할 수 있음을 나타냅니다. 즉 객체를 바이트 스트림으로 변환해 영구 저장하거나 네트워크로 전송할 수 있어 매우 편리합니다.

![LinkedList 클래스 다이어그램](https://oss.javaguide.cn/github/javaguide/java/collection/linkedlist--class-diagram.png)

`LinkedList`의 요소는 `Node`로 정의됩니다.

```java
private static class Node<E> {
    E item;// 노드 값
    Node<E> next; // 가리키는 다음 노드(후속 노드)
    Node<E> prev; // 가리키는 이전 노드(선행 노드)

    // 초기화 인자 순서: 선행 노드, 노드 자신의 값, 후속 노드
    Node(Node<E> prev, E element, Node<E> next) {
        this.item = element;
        this.next = next;
        this.prev = prev;
    }
}
```

### 초기화

`LinkedList`에는 인자 없는 생성자 하나와 인자가 있는 생성자 하나가 있습니다.

```java
// 빈 연결 리스트 객체 생성
public LinkedList() {
}

// 컬렉션 타입을 인자로 받아, 전달된 컬렉션과 같은 요소를 가진 연결 리스트 객체를 생성
public LinkedList(Collection<? extends E> c) {
    this();
    addAll(c);
}
```

### 요소 삽입

`LinkedList`는 `List` 인터페이스 관련 메서드뿐 아니라 `Deque` 인터페이스의 많은 메서드도 구현하므로 요소를 삽입하는 방법이 다양합니다.

여기서는 `List` 인터페이스의 삽입 메서드인 `add()` 메서드를 예로 소스 코드를 설명합니다.

`add()` 메서드에는 두 가지 버전이 있습니다.

- `add(E e)`: `LinkedList`의 꼬리에 요소를 삽입합니다. 즉 새 요소를 연결 리스트의 마지막 요소로 만들며 시간 복잡도는 O(1)입니다.
- `add(int index, E element)`: 지정한 위치에 요소를 삽입합니다. 이 방식은 먼저 지정한 위치까지 이동한 다음 해당 노드의 포인터를 수정해 삽입/삭제를 완료해야 하므로 평균 n/4개의 요소를 이동해야 하며 시간 복잡도는 O(n)입니다.

```java
// 연결 리스트 꼬리에 요소 삽입
public boolean add(E e) {
    linkLast(e);
    return true;
}

// 연결 리스트의 지정 위치에 요소 삽입
public void add(int index, E element) {
    // 인덱스 범위 검사
    checkPositionIndex(index);

    // index가 연결 리스트의 꼬리 위치인지 판단
    if (index == size)
        // 꼬리 위치이면 linkLast 메서드를 바로 호출해 요소 노드를 연결 리스트 꼬리에 삽입
        linkLast(element);
    else
        // 아니면 linkBefore 메서드를 호출해 지정한 요소 앞에 삽입
        linkBefore(element, node(index));
}

// 요소 노드를 연결 리스트 꼬리에 삽입
void linkLast(E e) {
    // 마지막 요소를 노드 l에 대입(참조 전달)
    final Node<E> l = last;
    // 노드를 생성하고, 노드의 선행 노드는 연결 리스트의 꼬리 노드 last, 후속 참조는 null로 지정
    final Node<E> newNode = new Node<>(l, e, null);
    // last 참조가 새 노드를 가리키게 함
    last = newNode;
    // 꼬리 노드가 비어 있는지 판단
    // l이 null이면 처음으로 요소를 추가하는 것
    if (l == null)
        // 처음 추가하는 경우 first를 새 노드로 대입하며, 이때 연결 리스트에는 요소가 하나뿐
        first = newNode;
    else
        // 처음 추가하는 것이 아니면 새 노드를 l(추가 전의 마지막 요소)의 next에 대입
        l.next = newNode;
    size++;
    modCount++;
}

// 지정한 요소 앞에 요소 삽입
void linkBefore(E e, Node<E> succ) {
    // assert succ != null; succ가 null이 아님을 단언
    // succ의 prev 참조, 즉 앞 노드 정보를 저장할 노드 변수 정의
    final Node<E> pred = succ.prev;
    // 노드를 초기화하고 선행 노드와 후속 노드를 지정
    final Node<E> newNode = new Node<>(pred, e, succ);
    // succ 노드의 선행 참조 prev가 새 노드를 가리키게 함
    succ.prev = newNode;
    // 선행 노드가 비어 있는지 판단하며, 비어 있으면 succ가 첫 번째 노드라는 뜻
    if (pred == null)
        // 새 노드가 첫 번째 노드가 됨
        first = newNode;
    else
        // succ 노드의 선행 노드의 후속 참조가 새 노드를 가리키게 함
        pred.next = newNode;
    size++;
    modCount++;
}
```

### 요소 조회

`LinkedList`에서 요소를 가져오는 메서드는 모두 3개입니다.

1. `getFirst()`: 연결 리스트의 첫 번째 요소를 가져옵니다.
2. `getLast()`: 연결 리스트의 마지막 요소를 가져옵니다.
3. `get(int index)`: 연결 리스트의 지정한 위치의 요소를 가져옵니다.

```java
// 연결 리스트의 첫 번째 요소 가져오기
public E getFirst() {
    final Node<E> f = first;
    if (f == null)
        throw new NoSuchElementException();
    return f.item;
}

// 연결 리스트의 마지막 요소 가져오기
public E getLast() {
    final Node<E> l = last;
    if (l == null)
        throw new NoSuchElementException();
    return l.item;
}

// 연결 리스트의 지정 위치 요소 가져오기
public E get(int index) {
  // 인덱스 범위 검사, 범위를 벗어나면 예외 발생
  checkElementIndex(index);
  // 연결 리스트에서 해당 인덱스의 요소 반환
  return node(index).item;
}
```

여기서 핵심은 `node(int index)` 메서드입니다.

```java
// 지정한 인덱스의 null이 아닌 노드를 반환
Node<E> node(int index) {
    // 인덱스가 범위를 벗어나지 않았음을 단언
    // assert isElementIndex(index);
    // index가 size의 절반보다 작으면 앞에서부터 탐색(뒤쪽 방향), 아니면 뒤에서부터 탐색
    if (index < (size >> 1)) {
        Node<E> x = first;
        // 순회하며 뒤쪽으로 탐색, i == index가 될 때까지
        for (int i = 0; i < index; i++)
            x = x.next;
        return x;
    } else {
        Node<E> x = last;
        for (int i = size - 1; i > index; i--)
            x = x.prev;
        return x;
    }
}
```

`get(int index)`나 `remove(int index)` 같은 메서드는 내부에서 이 메서드를 호출해 해당 노드를 가져옵니다.

이 메서드의 소스 코드를 보면, 인덱스 값과 연결 리스트 size의 절반을 비교해 연결 리스트의 머리와 꼬리 중 어느 쪽에서 순회를 시작할지 결정합니다. 인덱스 값이 size의 절반보다 작으면 머리부터, 그렇지 않으면 꼬리부터 순회합니다. 이렇게 하면 비교적 짧은 시간에 대상 노드를 찾을 수 있으며, 이중 연결 리스트의 특성을 충분히 활용해 효율을 높입니다.

### 요소 삭제

`LinkedList`에서 요소를 삭제하는 메서드는 모두 5개입니다.

1. `removeFirst()`: 연결 리스트의 첫 번째 요소를 삭제하고 반환합니다.
2. `removeLast()`: 연결 리스트의 마지막 요소를 삭제하고 반환합니다.
3. `remove(E e)`: 연결 리스트에서 처음 나타나는 지정 요소를 삭제하며, 해당 요소가 없으면 false를 반환합니다.
4. `remove(int index)`: 지정한 인덱스의 요소를 삭제하고 그 요소의 값을 반환합니다.
5. `void clear()`: 이 연결 리스트의 모든 요소를 제거합니다.

```java
// 연결 리스트의 첫 번째 요소를 삭제하고 반환
public E removeFirst() {
    final Node<E> f = first;
    if (f == null)
        throw new NoSuchElementException();
    return unlinkFirst(f);
}

// 연결 리스트의 마지막 요소를 삭제하고 반환
public E removeLast() {
    final Node<E> l = last;
    if (l == null)
        throw new NoSuchElementException();
    return unlinkLast(l);
}

// 연결 리스트에서 처음 나타나는 지정 요소를 삭제, 해당 요소가 없으면 false 반환
public boolean remove(Object o) {
    // 지정한 요소가 null이면 연결 리스트를 순회해 처음 나타나는 null 요소를 찾아 삭제
    if (o == null) {
        for (Node<E> x = first; x != null; x = x.next) {
            if (x.item == null) {
                unlink(x);
                return true;
            }
        }
    } else {
        // null이 아니면 연결 리스트를 순회해 삭제할 노드를 찾음
        for (Node<E> x = first; x != null; x = x.next) {
            if (o.equals(x.item)) {
                unlink(x);
                return true;
            }
        }
    }
    return false;
}

// 연결 리스트의 지정 위치 요소 삭제
public E remove(int index) {
    // 인덱스 범위 검사, 범위를 벗어나면 예외 발생
    checkElementIndex(index);
    return unlink(node(index));
}
```

여기서 핵심은 `unlink(Node<E> x)` 메서드입니다.

```java
E unlink(Node<E> x) {
    // x가 null이 아님을 단언
    // assert x != null;
    // 현재 노드(삭제할 노드)의 요소 가져오기
    final E element = x.item;
    // 현재 노드의 다음 노드 가져오기
    final Node<E> next = x.next;
    // 현재 노드의 이전 노드 가져오기
    final Node<E> prev = x.prev;

    // 이전 노드가 null이면 현재 노드가 헤드 노드라는 뜻
    if (prev == null) {
        // 연결 리스트의 헤드가 현재 노드의 다음 노드를 가리키게 함
        first = next;
    } else { // 이전 노드가 null이 아니면
        // 이전 노드의 next 포인터가 현재 노드의 다음 노드를 가리키게 함
        prev.next = next;
        // 현재 노드의 prev 포인터를 null로 설정하여 GC가 회수하기 쉽게 함
        x.prev = null;
    }

    // 다음 노드가 null이면 현재 노드가 테일 노드라는 뜻
    if (next == null) {
        // 연결 리스트의 꼬리가 현재 노드의 이전 노드를 가리키게 함
        last = prev;
    } else { // 다음 노드가 null이 아니면
        // 다음 노드의 prev 포인터가 현재 노드의 이전 노드를 가리키게 함
        next.prev = prev;
        // 현재 노드의 next 포인터를 null로 설정하여 GC가 회수하기 쉽게 함
        x.next = null;
    }

    // 현재 노드의 요소를 null로 설정하여 GC가 회수하기 쉽게 함
    x.item = null;
    size--;
    modCount++;
    return element;
}
```

`unlink()` 메서드의 로직은 다음과 같습니다.

1. 먼저 삭제할 노드 x의 선행 노드와 후속 노드를 가져옵니다.
2. 삭제할 노드가 헤드 노드인지 테일 노드인지 판단합니다.
   - x가 헤드 노드이면 first가 x의 후속 노드 next를 가리키게 합니다.
   - x가 테일 노드이면 last가 x의 선행 노드 prev를 가리키게 합니다.
   - x가 헤드 노드도 테일 노드도 아니면 다음 단계를 수행합니다.
3. 삭제할 노드 x의 선행 노드의 후속 포인터가 삭제할 노드의 후속 노드 next를 가리키게 하고, x와 x.prev 사이의 연결을 끊습니다.
4. 삭제할 노드 x의 후속 노드의 선행 포인터가 삭제할 노드의 선행 노드 prev를 가리키게 하고, x와 x.next 사이의 연결을 끊습니다.
5. 삭제할 노드 x의 요소를 비우고 연결 리스트의 길이를 수정합니다.

아래 그림을 참고하면 이해하기 쉽습니다(그림 출처: [LinkedList 소스 코드 분석(JDK 1.8)(중국어 글)](https://www.tianxiaobo.com/2018/01/31/LinkedList-%E6%BA%90%E7%A0%81%E5%88%86%E6%9E%90-JDK-1-8/)).

![unlink 메서드 로직](https://oss.javaguide.cn/github/javaguide/java/collection/linkedlist-unlink.jpg)

### 연결 리스트 순회

`LinkedList`의 요소를 순회할 때는 `for-each` 루프를 사용하는 것이 좋습니다. `for-each` 루프는 최종적으로 이터레이터 형태로 변환됩니다.

```java
LinkedList<String> list = new LinkedList<>();
list.add("apple");
list.add("banana");
list.add("pear");

for (String fruit : list) {
    System.out.println(fruit);
}
```

`LinkedList` 순회의 핵심은 이터레이터 구현입니다.

```java
// 양방향 이터레이터
private class ListItr implements ListIterator<E> {
    // 마지막으로 next() 또는 previous() 메서드를 호출했을 때 지나간 노드를 나타냄
    private Node<E> lastReturned;
    // 다음에 순회할 노드를 나타냄
    private Node<E> next;
    // 다음에 순회할 노드의 인덱스, 즉 현재 노드의 후속 노드의 인덱스를 나타냄
    private int nextIndex;
    // 현재 순회에서 기대하는 수정 횟수 값으로, LinkedList의 modCount와 비교해 다른 스레드가 연결 리스트를 수정했는지 판단하는 데 사용
    private int expectedModCount = modCount;
    …………
}
```

이제 이터레이터 `ListItr`의 핵심 메서드를 자세히 살펴보겠습니다.

먼저 머리에서 꼬리 방향의 순회를 보겠습니다.

```java
// 다음 노드가 있는지 판단
public boolean hasNext() {
    // 다음 노드의 인덱스가 연결 리스트의 크기보다 작은지 판단하며, 그렇다면 순회할 다음 요소가 더 있다는 뜻
    return nextIndex < size;
}
// 다음 노드 가져오기
public E next() {
    // 순회 도중 연결 리스트가 수정되었는지 검사
    checkForComodification();
    // 순회할 다음 노드가 더 있는지 판단하고, 없으면 NoSuchElementException 예외 발생
    if (!hasNext())
        throw new NoSuchElementException();
    // lastReturned가 현재 노드를 가리키게 함
    lastReturned = next;
    // next가 다음 노드를 가리키게 함
    next = next.next;
    nextIndex++;
    return lastReturned.item;
}
```

다음으로 꼬리에서 머리 방향의 순회를 보겠습니다.

```java
// 이전 노드가 더 있는지 판단
public boolean hasPrevious() {
    return nextIndex > 0;
}

// 이전 노드 가져오기
public E previous() {
    // 순회 도중 연결 리스트가 수정되었는지 검사
    checkForComodification();
    // 이전 노드가 없으면 예외 발생
    if (!hasPrevious())
        throw new NoSuchElementException();
    // lastReturned와 next 포인터가 이전 노드를 가리키게 함
    lastReturned = next = (next == null) ? last : next.prev;
    nextIndex--;
    return lastReturned.item;
}
```

요소를 삭제하거나 삽입해야 한다면 이터레이터로 처리할 수도 있습니다.

```java
LinkedList<String> list = new LinkedList<>();
list.add("apple");
list.add(null);
list.add("banana");

//  Collection 인터페이스의 removeIf 메서드도 내부적으로는 이터레이터를 기반으로 함
list.removeIf(Objects::isNull);

for (String fruit : list) {
    System.out.println(fruit);
}
```

이터레이터의 요소 제거 메서드는 다음과 같습니다.

```java
// 리스트에서 마지막으로 반환된 요소를 삭제
public void remove() {
    // 순회 도중 연결 리스트가 수정되었는지 검사
    checkForComodification();
    // 마지막으로 반환된 노드가 null이면 예외 발생
    if (lastReturned == null)
        throw new IllegalStateException();

    // 현재 노드의 다음 노드 가져오기
    Node<E> lastNext = lastReturned.next;
    // 연결 리스트에서 마지막으로 반환된 노드를 삭제
    unlink(lastReturned);
    // 포인터 수정
    if (next == lastReturned)
        next = lastNext;
    else
        nextIndex--;
    // 마지막으로 반환된 노드의 참조를 null로 설정하여 GC가 회수하기 쉽게 함
    lastReturned = null;
    expectedModCount++;
}
```

## LinkedList 주요 메서드 테스트

코드:

```java
// LinkedList 객체 생성
LinkedList<String> list = new LinkedList<>();

// 연결 리스트 끝에 요소 추가
list.add("apple");
list.add("banana");
list.add("pear");
System.out.println("연결 리스트 내용：" + list);

// 지정한 위치에 요소 삽입
list.add(1, "orange");
System.out.println("연결 리스트 내용：" + list);

// 지정한 위치의 요소 가져오기
String fruit = list.get(2);
System.out.println("인덱스 2의 요소：" + fruit);

// 지정한 위치의 요소 수정
list.set(3, "grape");
System.out.println("연결 리스트 내용：" + list);

// 지정한 위치의 요소 삭제
list.remove(0);
System.out.println("연결 리스트 내용：" + list);

// 처음 나타나는 지정 요소 삭제
list.remove("banana");
System.out.println("연결 리스트 내용：" + list);

// 연결 리스트의 길이 가져오기
int size = list.size();
System.out.println("연결 리스트 길이：" + size);

// 연결 리스트 비우기
list.clear();
System.out.println("비운 후의 연결 리스트：" + list);
```

출력:

```plain
연결 리스트 내용：[apple, banana, pear]
연결 리스트 내용：[apple, orange, banana, pear]
인덱스 2의 요소：banana
연결 리스트 내용：[apple, orange, banana, grape]
연결 리스트 내용：[orange, banana, grape]
연결 리스트 내용：[orange, grape]
연결 리스트 길이：2
비운 후의 연결 리스트：[]
```
