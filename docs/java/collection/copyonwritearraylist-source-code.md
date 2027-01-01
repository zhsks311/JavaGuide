---
title: CopyOnWriteArrayList 소스 코드 분석
description: CopyOnWriteArrayList 소스 코드 심층 분석：쓰기 시 복사(COW) 메커니즘, 읽기가 많고 쓰기가 적은 시나리오에의 적합성, 스레드 안전 List 구현, 스냅샷 일관성 보장, 메모리 오버헤드 트레이드오프를 자세히 설명합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: CopyOnWriteArrayList 소스 코드,쓰기 시 복사 COW,스레드 안전 List,읽기 많고 쓰기 적음,동시성 컨테이너,스냅샷 일관성
---

## CopyOnWriteArrayList 소개

JDK1.5 이전에 동시성 안전한 `List` 를 사용하려면 `Vector` 나 `Collections.synchronizedList()` 가 반환하는 동기화 래퍼를 선택할 수 있었습니다. 그런데 `Vector` 는 낡은 컬렉션이라 이미 도태되었습니다. `Vector` 는 추가·삭제·수정·조회 등 대부분의 메서드에 `synchronized` 가 붙어 있는데, 이 방식은 동기화를 보장할 수는 있지만 `Vector` 전체에 큰 락 하나를 건 것과 같아서 모든 메서드가 실행될 때마다 락을 획득해야 하므로 성능이 매우 떨어집니다.

JDK1.5 에서는 `Java.util.concurrent`（JUC） 패키지가 도입되어 스레드 안전하면서 동시성 성능도 좋은 컨테이너가 많이 제공되었으며, 그중 유일한 스레드 안전 `List` 구현이 `CopyOnWriteArrayList` 입니다. `java.util.concurrent` 패키지의 주요 동시성 컨테이너 정리는 제가 쓴 이 글을 참고하세요：[Java 주요 동시성 컨테이너 정리](../concurrent/java-concurrent-collections.md).

### CopyOnWriteArrayList 의 대단한 점은 무엇일까요?

대부분의 업무 시나리오에서 읽기 연산은 쓰기 연산보다 훨씬 많습니다. 읽기 연산은 기존 데이터를 수정하지 않으므로 매번 읽을 때마다 락을 거는 것은 사실 자원 낭비입니다. 오히려 여러 스레드가 `List` 의 내부 데이터에 동시에 접근하도록 허용해야 합니다. 읽기 연산에 대해서는 안전하기 때문입니다.

이 발상은 `ReentrantReadWriteLock` 읽기-쓰기 락의 설계 사상과 매우 비슷합니다. 즉 읽기-읽기는 상호 배타적이지 않고, 읽기-쓰기와 쓰기-쓰기는 상호 배타적입니다（읽기-읽기만 상호 배타적이지 않음）. `CopyOnWriteArrayList` 는 이 사상을 한 걸음 더 나아가 구현했습니다. 읽기 연산 성능을 극한까지 끌어올리기 위해 `CopyOnWriteArrayList` 의 읽기 연산은 락이 전혀 필요 없습니다. 더 대단한 점은 쓰기 연산도 읽기 연산을 블로킹하지 않으며, 쓰기-쓰기만 상호 배타적이라는 것입니다. 이렇게 하면 읽기 연산의 성능을 크게 높일 수 있습니다.

`CopyOnWriteArrayList` 스레드 안전의 핵심은 **쓰기 시 복사（Copy-On-Write）** 전략을 채택했다는 데 있으며, 이는 `CopyOnWriteArrayList` 의 이름에서도 알 수 있습니다.

### Copy-On-Write 의 사상은 무엇일까요?

`CopyOnWriteArrayList` 이름 속의 “Copy-On-Write” 는 쓰기 시 복사를 뜻하며, 줄여서 COW 라고 합니다.

다음은 위키백과의 Copy-On-Write 소개이며 꽤 잘 설명되어 있습니다：

> 쓰기 시 복사（영어：Copy-on-write，줄여서 COW）는 컴퓨터 프로그램 설계 분야의 최적화 전략입니다. 핵심 사상은 여러 호출자（callers）가 동시에 같은 자원（메모리나 디스크상의 데이터 저장소 등）을 요청하면 이들은 같은 자원을 가리키는 같은 포인터를 함께 얻고, 어떤 호출자가 자원의 내용을 수정하려고 시도할 때에야 시스템이 비로소 그 호출자에게 전용 복사본（private copy）을 실제로 복사해 준다는 것입니다. 다른 호출자가 보는 최초의 자원은 그대로 유지됩니다. 이 과정은 다른 호출자에게 투명합니다. 이 방식의 주된 장점은 호출자가 해당 자원을 수정하지 않으면 복사본（private copy）이 만들어지지 않으므로, 여러 호출자가 읽기만 할 때는 같은 자원을 공유할 수 있다는 것입니다.

여기서 다시 `CopyOnWriteArrayList` 를 예로 설명합니다. `CopyOnWriteArrayList` 의 내용을 수정（`add`，`set`、`remove` 등의 연산）해야 할 때는 원래 배열을 직접 수정하지 않고, 먼저 내부 배열의 복사본을 만들어 복사본 배열을 수정한 뒤, 수정이 끝나면 수정된 배열을 다시 대입합니다. 이렇게 하면 쓰기 연산이 읽기 연산에 영향을 주지 않도록 보장할 수 있습니다.

![C를 쓴 뒤 리스트는 새 배열을 가리키지만, 기존 이터레이터는 여전히 A와 B만 들어 있는 배열을 읽습니다](../../images/oss/github/javaguide/java/collection/cow-iterator-snapshots.svg)

이처럼 쓰기 시 복사 메커니즘은 읽기가 많고 쓰기가 적은 동시성 시나리오에 매우 적합하며 시스템의 동시성 성능을 크게 높일 수 있습니다.

다만 쓰기 시 복사 메커니즘이 만능은 아니며 여전히 몇 가지 단점이 있습니다. 아래에 몇 가지를 나열합니다：

1. 메모리 사용：내부 배열을 복사하는 동안 새 배열과 기존 배열이 동시에 메모리를 차지합니다. 리스트가 클수록 필요한 추가 공간도 늘어납니다.
2. 쓰기 연산 오버헤드：n개의 요소가 들어 있는 배열을 복사하는 데는 O(n)의 시간이 걸립니다. 쓰기가 빈번하면 이 오버헤드가 성능에 영향을 줍니다.
3. 스냅샷 일관성：이터레이터는 생성 시점의 내부 배열 스냅샷을 유지하므로 이후의 수정은 이 이터레이터에 반영되지 않습니다.
4. ……

## CopyOnWriteArrayList 소스 코드 분석

여기서는 JDK1.8 을 예로 `CopyOnWriteArrayList` 의 내부 핵심 소스 코드를 분석합니다.

`CopyOnWriteArrayList` 의 클래스 정의는 다음과 같습니다：

```java
public class CopyOnWriteArrayList<E>
extends Object
implements List<E>, RandomAccess, Cloneable, Serializable
{
  //...
}
```

`CopyOnWriteArrayList` 는 다음 인터페이스를 구현합니다：

- `List` : 리스트임을 나타내며, 추가·삭제·조회 등의 연산을 지원하고 인덱스로 접근할 수 있습니다.
- `RandomAccess`：마커 인터페이스로, 이 인터페이스를 구현한 `List` 컬렉션이 **빠른 임의 접근**을 지원함을 나타냅니다.
- `Cloneable`：`clone()` 메서드를 통한 복사를 지원함을 나타내며, `CopyOnWriteArrayList#clone()` 은 얕은 복사를 반환합니다.
- `Serializable` : 직렬화를 지원함을 나타냅니다. 즉 객체를 바이트 스트림으로 변환하여 영속 저장하거나 네트워크로 전송할 수 있어 매우 편리합니다.

![CopyOnWriteArrayList 클래스 다이어그램](https://oss.javaguide.cn/github/javaguide/java/collection/copyonwritearraylist-class-diagram.png)

### 초기화

`CopyOnWriteArrayList` 에는 인자 없는 생성자 하나와 인자 있는 생성자 두 개가 있습니다.

```java
// 빈 CopyOnWriteArrayList 를 생성
public CopyOnWriteArrayList() {
    setArray(new Object[0]);
}

// 컬렉션의 이터레이터가 반환하는 순서대로 지정한 컬렉션의 요소를 포함하는 CopyOnWriteArrayList 를 생성
public CopyOnWriteArrayList(Collection<? extends E> c) {
    Object[] elements;
    if (c.getClass() == CopyOnWriteArrayList.class)
        elements = ((CopyOnWriteArrayList<?>)c).getArray();
    else {
        elements = c.toArray();
        // c.toArray might (incorrectly) not return Object[] (see 6260652)
        if (elements.getClass() != Object[].class)
            elements = Arrays.copyOf(elements, elements.length, Object[].class);
    }
    setArray(elements);
}

// 지정한 배열의 복사본을 포함하는 리스트를 생성
public CopyOnWriteArrayList(E[] toCopyIn) {
    setArray(Arrays.copyOf(toCopyIn, toCopyIn.length, Object[].class));
}
```

### 요소 삽입

`CopyOnWriteArrayList` 의 `add()` 메서드에는 세 가지 버전이 있습니다：

- `add(E e)`：`CopyOnWriteArrayList` 의 끝에 요소를 삽입합니다.
- `add(int index, E element)`：`CopyOnWriteArrayList` 의 지정한 위치에 요소를 삽입합니다.
- `addIfAbsent(E e)`：지정한 요소가 존재하지 않으면 그 요소를 추가합니다. 요소가 성공적으로 추가되면 true 를 반환합니다.

여기서는 `add(E e)` 를 예로 설명합니다：

```java
// CopyOnWriteArrayList 의 끝에 요소를 삽입
public boolean add(E e) {
    final ReentrantLock lock = this.lock;
    // 락 획득
    lock.lock();
    try {
        // 기존 배열을 가져옴
        Object[] elements = getArray();
        // 기존 배열의 길이
        int len = elements.length;
        // 길이가 +1 인 새 배열을 만들고 기존 배열의 요소를 새 배열에 복사
        Object[] newElements = Arrays.copyOf(elements, len + 1);
        // 요소를 새 배열의 끝에 넣음
        newElements[len] = e;
        // array 가 새 배열을 가리키도록 함
        setArray(newElements);
        return true;
    } finally {
        // 락 해제
        lock.unlock();
    }
}
```

위 소스 코드에서 알 수 있는 점은 다음과 같습니다：

- `add` 메서드 내부에서는 `ReentrantLock` 으로 락을 걸어 동기화를 보장하고 여러 스레드가 동시에 쓰기 연산을 수행하는 것을 막습니다. 락 필드는 `final` 로 수식되어 있어 참조가 초기화된 뒤에는 다른 객체를 가리킬 수 없으며, 락을 해제하는 로직이 `finally` 에 있으므로 락이 반드시 해제됨을 보장할 수 있습니다.
- `CopyOnWriteArrayList` 는 내부 배열을 복사하는 방식으로 쓰기 연산을 구현합니다. 즉 먼저 새로 추가할 요소를 담을 새 배열을 만들고, 새 배열에서 쓰기 연산을 수행한 뒤, 마지막으로 새 배열을 내부 배열의 참조에 대입하여 이전 배열을 교체합니다. 이는 앞에서 말한 `CopyOnWriteArrayList` 스레드 안전의 핵심이 **쓰기 시 복사（Copy-On-Write）** 전략을 채택했다는 점에 있다는 것을 증명합니다.
- `add(E e)` 를 호출할 때마다 `Arrays.copyOf` 로 내부 배열을 복사해야 하므로 시간 복잡도는 O(n) 이고 추가 메모리 공간도 차지합니다. 따라서 `CopyOnWriteArrayList` 는 읽기가 많고 쓰기가 적은 시나리오에 적합하며, 쓰기 연산이 빈번하지 않고 메모리 자원이 충분한 경우 시스템 성능을 높일 수 있습니다.
- `CopyOnWriteArrayList` 에는 `ArrayList` 의 `grow()` 메서드 같은 확장 연산이 없습니다.

> `Arrays.copyOf` 메서드의 시간 복잡도는 O(n) 이며, 여기서 n 은 복사해야 하는 배열의 길이입니다. 이 메서드의 구현 원리는 먼저 새 배열을 만들고, 원본 배열의 데이터를 새 배열에 복사한 뒤, 새 배열을 반환하는 것이기 때문입니다. 이 메서드는 배열 전체를 복사하므로 시간 복잡도가 배열 길이에 비례하여 O(n) 입니다. 참고로 내부적으로 시스템 수준의 복사 명령을 호출하기 때문에 실제 응용에서 이 메서드의 성능은 비교적 우수하지만, 복사하는 데이터량을 제어하여 메모리 사용량이 지나치게 높아지는 일이 없도록 주의해야 합니다.

### 요소 읽기

`CopyOnWriteArrayList` 의 읽기 연산은 내부 배열 `array` 에 실제 수정이 일어나지 않는다는 것에 기반하므로, 읽기 연산 시 동기화 제어와 락 연산이 필요 없어도 데이터의 안전성을 보장할 수 있습니다. 이 메커니즘에서는 여러 스레드가 리스트의 요소를 동시에 읽을 수 있습니다.

```java
// 내부 배열로, getArray 와 setArray 메서드로만 접근할 수 있음
private transient volatile Object[] array;

public E get(int index) {
    return get(getArray(), index);
}

final Object[] getArray() {
    return array;
}

private E get(Object[] a, int index) {
    return (E) a[index];
}
```

다만 `get` 메서드는 약한 일관성(weak consistency)을 가지므로 경우에 따라 오래된 요소 값을 읽을 수 있습니다.

`get(int index)` 메서드는 두 단계로 진행됩니다：

1. `getArray()` 로 현재 배열의 참조를 가져옵니다；
2. 배열에서 인덱스가 index 인 요소를 바로 가져옵니다.

이 과정에는 락이 없으므로 동시성 환경에서는 다음과 같은 상황이 발생할 수 있습니다：

1. 스레드 1 이 `get(int index)` 메서드를 호출해 값을 가져오는데, 내부적으로 `getArray()` 메서드로 array 속성 값을 얻었습니다；
2. 스레드 2 가 `CopyOnWriteArrayList` 의 `add`、`set`、`remove` 등 수정 메서드를 호출하면서 내부적으로 `setArray` 메서드로 `array` 속성의 값을 수정했습니다；
3. 스레드 1 은 여전히 이전 `array` 배열에서 값을 가져옵니다.

### 리스트의 요소 개수 가져오기

```java
public int size() {
    return getArray().length;
}
```

`CopyOnWriteArrayList` 의 `array` 배열은 복사할 때마다 모든 요소를 딱 담을 수 있는 크기이며, `ArrayList` 처럼 일정한 공간을 미리 확보해 두지 않습니다. 따라서 `CopyOnWriteArrayList` 에는 `size` 속성이 없습니다. `CopyOnWriteArrayList` 의 내부 배열 길이가 곧 요소 개수이므로 `size()` 메서드는 배열 길이만 반환하면 됩니다.

### 요소 삭제

`CopyOnWriteArrayList` 에서 요소 삭제와 관련된 메서드는 모두 4 개입니다：

1. `remove(int index)`：이 리스트의 지정한 위치에 있는 요소를 제거합니다. 이후의 모든 요소를 왼쪽으로 이동합니다（인덱스에서 1 을 뺍니다）.
2. `boolean remove(Object o)`：이 리스트에서 지정한 요소가 처음 나타나는 것을 삭제하며, 해당 요소가 없으면 false 를 반환합니다.
3. `boolean removeAll(Collection<?> c)`：이 리스트에서 지정한 컬렉션에 포함된 모든 요소를 삭제합니다.
4. `void clear()`：이 리스트의 모든 요소를 제거합니다.

여기서는 `remove(int index)` 를 예로 설명합니다：

```java
public E remove(int index) {
    // 재진입 가능 락을 가져옴
    final ReentrantLock lock = this.lock;
    // 락 획득
    lock.lock();
    try {
         //현재 array 배열을 가져옴
        Object[] elements = getArray();
        // 현재 array 길이를 가져옴
        int len = elements.length;
        //지정한 인덱스의 요소(이전 값)를 가져옴
        E oldValue = get(elements, index);
        int numMoved = len - index - 1;
        // 삭제하는 것이 마지막 요소인지 판단
        if (numMoved == 0)
             // 마지막 요소를 삭제하는 경우, 그 요소 앞의 모든 요소를 새 배열로 바로 복사
            setArray(Arrays.copyOf(elements, len - 1));
        else {
            // 나누어 복사: index 앞의 요소와 index+1 뒤의 요소를 새 배열에 복사
            // 새 배열의 길이는 이전 배열 길이-1
            Object[] newElements = new Object[len - 1];
            System.arraycopy(elements, 0, newElements, 0, index);
            System.arraycopy(elements, index + 1, newElements, index,
                             numMoved);
            //새 배열을 array 참조에 대입
            setArray(newElements);
        }
        return oldValue;
    } finally {
         // 락 해제
        lock.unlock();
    }
}
```

### 요소 수정

`set(index, element)`를 호출해 지정한 위치의 요소를 교체하면 항상 배열을 복사할까요?

```java
/**
 * 리스트의 지정한 위치를 지정한 요소로 교체한다
 *
 * @throws IndexOutOfBoundsException {@inheritDoc}
 */
public E set(int index, E element) {
    final ReentrantLock lock = this.lock;
    lock.lock();
    try {
        Object[] elements = getArray();
        E oldValue = get(elements, index);

        if (oldValue != element) {
            int len = elements.length;
            Object[] newElements = Arrays.copyOf(elements, len);
            newElements[index] = element;
            setArray(newElements);
        } else {
            // 원래 배열을 재사용하더라도 volatile 쓰기 의미(semantics)는 유지해야 한다
            setArray(elements);
        }
        return oldValue;
    } finally {
        lock.unlock();
    }
}
```

`oldValue != element`는 두 참조를 비교합니다. 참조가 다르면 `equals`가 `true`를 반환하더라도 `set`은 배열을 복사하고, 복사본에서 요소를 교체합니다. 참조가 같으면 `set`은 원래 배열을 그대로 재사용하지만, 그래도 `setArray(elements)`를 호출해 `volatile` 필드 `array`에 한 번 쓰기를 수행합니다.

### 요소 존재 여부 판단

`CopyOnWriteArrayList` 는 지정한 요소가 리스트에 있는지 판단하는 메서드를 두 개 제공합니다：

- `contains(Object o)`：지정한 요소를 포함하는지 판단합니다.
- `containsAll(Collection<?> c)`：지정한 컬렉션의 모든 요소를 포함하는지 판단합니다.

```java
// 지정한 요소를 포함하는지 판단
public boolean contains(Object o) {
    //현재 array 배열을 가져옴
    Object[] elements = getArray();
    //index 를 호출해 지정한 요소를 찾아보고, 반환값이 0 이상이면 true, 그렇지 않으면 false 를 반환
    return indexOf(o, elements, 0, elements.length) >= 0;
}

// 지정한 컬렉션의 모든 요소를 포함하는지 판단
public boolean containsAll(Collection<?> c) {
    //현재 array 배열을 가져옴
    Object[] elements = getArray();
    //배열 길이를 가져옴
    int len = elements.length;
    //지정한 컬렉션을 순회
    for (Object e : c) {
        //루프에서 indexOf 메서드를 호출해 판단하며, 하나라도 포함하지 않으면 바로 false 를 반환
        if (indexOf(e, elements, 0, len) < 0)
            return false;
    }
    //마지막까지 왔다면 전부 포함하거나 지정한 컬렉션이 빈 컬렉션이라는 뜻이므로 true 를 반환
    return true;
}
```

## CopyOnWriteArrayList 주요 메서드 테스트

코드：

```java
// CopyOnWriteArrayList 객체를 생성
CopyOnWriteArrayList<String> list = new CopyOnWriteArrayList<>();

// 리스트에 요소를 추가
list.add("Java");
list.add("Python");
list.add("C++");
System.out.println("초기 리스트：" + list);

// get 메서드로 지정한 위치의 요소를 가져옴
System.out.println("리스트의 두 번째 요소：" + list.get(1));

// remove 메서드로 지정한 요소를 삭제
boolean result = list.remove("C++");
System.out.println("삭제 결과：" + result);
System.out.println("요소 삭제 후 리스트：" + list);

// set 메서드로 지정한 위치의 요소를 갱신
list.set(1, "Golang");
System.out.println("갱신 후 리스트：" + list);

// add 메서드로 지정한 위치에 요소를 삽입
list.add(0, "PHP");
System.out.println("요소 삽입 후 리스트：" + list);

// size 메서드로 리스트 크기를 가져옴
System.out.println("리스트 크기：" + list.size());

// removeAll 메서드로 지정한 컬렉션에 나타나는 모든 요소를 삭제
result = list.removeAll(List.of("Java", "Golang"));
System.out.println("일괄 삭제 결과：" + result);
System.out.println("일괄 삭제 후 리스트：" + list);

// clear 메서드로 리스트의 모든 요소를 비움
list.clear();
System.out.println("비운 후 리스트：" + list);
```

출력：

```plain
초기 리스트：[Java, Python, C++]
리스트의 두 번째 요소：Python
삭제 결과：true
요소 삭제 후 리스트：[Java, Python]
갱신 후 리스트：[Java, Golang]
요소 삽입 후 리스트：[PHP, Java, Golang]
리스트 크기：3
일괄 삭제 결과：true
일괄 삭제 후 리스트：[PHP]
비운 후 리스트：[]
```
