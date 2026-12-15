---
title: ArrayList 소스 코드 분석
description: ArrayList 소스 코드 심층 분석：ArrayList의 내부 배열 구조, 1.5배 확장 메커니즘, RandomAccess를 통한 빠른 임의 접근, 직렬화 구현, Vector와의 성능 비교를 자세히 설명합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: ArrayList 소스 코드,ArrayList 확장 메커니즘,동적 배열,RandomAccess,ArrayList 직렬화,ArrayList와 Vector 차이
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/arraylist-source-code.md

## ArrayList 소개

`ArrayList`의 내부는 배열 큐로, 동적 배열에 해당합니다. Java의 일반 배열과 달리 용량이 동적으로 늘어납니다. 애플리케이션은 대량의 요소를 추가하기 전에 `ensureCapacity` 연산으로 `ArrayList` 인스턴스의 용량을 늘려 둘 수 있습니다. 이렇게 하면 점진적 재할당 횟수를 줄일 수 있습니다.

`ArrayList`는 `AbstractList`를 상속하고 `List`, `RandomAccess`, `Cloneable`, `java.io.Serializable` 인터페이스를 구현합니다.

```java

public class ArrayList<E> extends AbstractList<E>
        implements List<E>, RandomAccess, Cloneable, java.io.Serializable{

  }
```

- `List` : 리스트임을 나타내며, 추가·삭제·조회 등의 연산을 지원하고 인덱스로 접근할 수 있습니다.
- `RandomAccess`：마커 인터페이스로, 이 인터페이스를 구현한 `List` 컬렉션이 **빠른 임의 접근**을 지원함을 나타냅니다. `ArrayList`에서는 요소의 순번으로 요소 객체를 빠르게 가져올 수 있는데, 이것이 바로 빠른 임의 접근입니다.
- `Cloneable`：`clone()` 메서드를 통한 복사를 지원함을 나타내며, `ArrayList#clone()`은 얕은 복사(shallow copy)를 반환합니다.
- `Serializable` : 직렬화를 지원함을 나타냅니다. 즉 객체를 바이트 스트림으로 변환하여 영속 저장하거나 네트워크로 전송할 수 있어 매우 편리합니다.

![ArrayList 클래스 다이어그램](https://oss.javaguide.cn/github/javaguide/java/collection/arraylist-class-diagram.png)

### ArrayList 와 Vector 의 차이?（알아 두는 정도면 충분합니다）

- `ArrayList`는 `List`의 주요 구현 클래스로, 내부적으로 `Object[]`를 사용해 저장하며 빈번한 조회 작업에 적합하고 스레드 안전하지 않습니다.
- `Vector`는 `List`의 오래된 구현 클래스로, 내부적으로 `Object[]`를 사용해 저장하며 스레드 안전합니다.

### ArrayList 에 null 값을 추가할 수 있나요？

`ArrayList`에는 `null` 값을 포함해 어떤 타입의 객체든 저장할 수 있습니다. 다만 `ArrayList`에 `null` 값을 추가하는 것은 권장하지 않습니다. `null` 값은 의미가 없고, 예를 들어 null 검사를 깜빡하면 NullPointerException이 발생하는 등 코드 유지보수를 어렵게 만들기 때문입니다.

예제 코드：

```java
ArrayList<String> listOfStrings = new ArrayList<>();
listOfStrings.add(null);
listOfStrings.add("java");
System.out.println(listOfStrings);
```

출력：

```plain
[null, java]
```

### Arraylist 와 LinkedList 의 차이？

- **스레드 안전성 보장 여부：** `ArrayList`와 `LinkedList`는 모두 동기화되지 않으므로 스레드 안전을 보장하지 않습니다；
- **내부 데이터 구조：** `ArrayList`는 내부적으로 **`Object` 배열**을 사용하고, `LinkedList`는 내부적으로 **이중 연결 리스트** 자료구조를 사용합니다（JDK1.6 이전에는 순환 연결 리스트였고 JDK1.7에서 순환이 제거되었습니다. 이중 연결 리스트와 이중 순환 연결 리스트의 차이에 주의하세요. 아래에서 소개합니다！）
- **삽입과 삭제가 요소 위치의 영향을 받는지 여부：**
  - `ArrayList`는 배열로 저장하므로 요소 삽입·삭제의 시간 복잡도가 요소 위치의 영향을 받습니다. 예를 들어 `add(E e)` 메서드를 실행하면 `ArrayList`는 기본적으로 지정한 요소를 리스트의 끝에 추가하며, 이 경우 시간 복잡도는 O(1)입니다. 하지만 지정한 위치 i에 요소를 삽입하거나 삭제하려면（`add(int index, E element)`） 시간 복잡도가 O(n)입니다. 이런 연산을 할 때 컬렉션의 i번째 요소와 그 뒤의 (n-i)개 요소를 모두 한 칸씩 뒤로/앞으로 이동해야 하기 때문입니다.
  - `LinkedList`는 연결 리스트로 저장하므로 머리와 꼬리에서의 삽입·삭제는 요소 위치의 영향을 받지 않아（`add(E e)`、`addFirst(E e)`、`addLast(E e)`、`removeFirst()`、 `removeLast()`） 시간 복잡도가 O(1)입니다. 지정한 위치 `i`에 요소를 삽입하거나 삭제하려면（`add(int index, E element)`，`remove(Object o)`,`remove(int index)`） 먼저 해당 위치까지 이동한 뒤 삽입·삭제해야 하므로 시간 복잡도는 O(n)입니다.
- **빠른 임의 접근 지원 여부：** `LinkedList`는 효율적인 임의 요소 접근을 지원하지 않지만, `ArrayList`（`RandomAccess` 인터페이스를 구현）는 지원합니다. 빠른 임의 접근이란 요소의 순번으로 요소 객체를 빠르게 가져오는 것입니다(`get(int index)` 메서드에 해당).
- **메모리 공간 사용량：** `ArrayList`의 공간 낭비는 주로 list 끝에 일정한 용량 공간을 미리 확보해 둔다는 점에서 나타나고, LinkedList의 공간 비용은 각 요소가 ArrayList보다 더 많은 공간을 소모한다는 점에서 나타납니다(직접 후속 노드와 직접 선행 노드, 그리고 데이터를 저장해야 하기 때문입니다).

## ArrayList 핵심 소스 코드 해설

여기서는 JDK1.8을 예로 `ArrayList`의 내부 소스 코드를 분석합니다.

```java
public class ArrayList<E> extends AbstractList<E>
        implements List<E>, RandomAccess, Cloneable, java.io.Serializable {
    private static final long serialVersionUID = 8683452581122892189L;

    /**
     * 기본 초기 용량 크기
     */
    private static final int DEFAULT_CAPACITY = 10;

    /**
     * 빈 배열（빈 인스턴스용）.
     */
    private static final Object[] EMPTY_ELEMENTDATA = {};

    //기본 크기의 빈 인스턴스를 위한 공유 빈 배열 인스턴스.
    //첫 번째 요소를 추가할 때 용량을 얼마나 늘려야 하는지 알 수 있도록 EMPTY_ELEMENTDATA 배열과 구분했습니다.
    private static final Object[] DEFAULTCAPACITY_EMPTY_ELEMENTDATA = {};

    /**
     * ArrayList 데이터를 저장하는 배열
     */
    transient Object[] elementData; // non-private to simplify nested class access

    /**
     * ArrayList 가 포함하는 요소의 개수
     */
    private int size;

    /**
     * 초기 용량 매개변수가 있는 생성자（사용자가 ArrayList 객체를 생성할 때 컬렉션의 초기 크기를 직접 지정할 수 있습니다）
     */
    public ArrayList(int initialCapacity) {
        if (initialCapacity > 0) {
            //전달된 인자가 0보다 크면 initialCapacity 크기의 배열을 생성
            this.elementData = new Object[initialCapacity];
        } else if (initialCapacity == 0) {
            //전달된 인자가 0이면 빈 배열을 생성
            this.elementData = EMPTY_ELEMENTDATA;
        } else {
            //그 외의 경우 예외를 던짐
            throw new IllegalArgumentException("Illegal Capacity: " +
                    initialCapacity);
        }
    }

    /**
     * 기본 무인자 생성자
     * DEFAULTCAPACITY_EMPTY_ELEMENTDATA 는 0이며 10으로 초기화됩니다. 즉 처음에는 사실 빈 배열이고 첫 번째 요소를 추가할 때 배열 용량이 10이 됩니다
     */
    public ArrayList() {
        this.elementData = DEFAULTCAPACITY_EMPTY_ELEMENTDATA;
    }

    /**
     * 지정한 컬렉션의 요소를 포함하는 리스트를 생성합니다. 요소 순서는 컬렉션의 이터레이터가 반환하는 순서를 따릅니다.
     */
    public ArrayList(Collection<? extends E> c) {
        //지정한 컬렉션을 배열로 변환
        elementData = c.toArray();
        //elementData 배열의 길이가 0이 아니면
        if ((size = elementData.length) != 0) {
            // elementData 가 Object 타입 배열이 아니라면（c.toArray 가 Object 타입이 아닌 배열을 반환할 수 있으므로 아래 문장으로 판단합니다）
            if (elementData.getClass() != Object[].class)
                //Object 타입이 아니던 elementData 배열의 내용을 새로운 Object 타입 elementData 배열에 대입
                elementData = Arrays.copyOf(elementData, size, Object[].class);
        } else {
            // 그 외의 경우 빈 배열로 대체
            this.elementData = EMPTY_ELEMENTDATA;
        }
    }

    /**
     * 이 ArrayList 인스턴스의 용량을 리스트의 현재 크기로 조정합니다. 애플리케이션은 이 연산으로 ArrayList 인스턴스의 저장 공간을 최소화할 수 있습니다.
     */
    public void trimToSize() {
        modCount++;
        if (size < elementData.length) {
            elementData = (size == 0)
                    ? EMPTY_ELEMENTDATA
                    : Arrays.copyOf(elementData, size);
        }
    }
//아래는 ArrayList 의 확장 메커니즘입니다
//ArrayList 의 확장 메커니즘은 성능을 높여 줍니다. 매번 하나씩만 확장한다면
//빈번한 삽입이 빈번한 복사로 이어져 성능이 떨어지는데, ArrayList 의 확장 메커니즘은 이런 상황을 피합니다.

    /**
     * 필요한 경우 이 ArrayList 인스턴스의 용량을 늘려, 최소한 지정한 개수의 요소를 담을 수 있도록 보장합니다
     *
     * @param minCapacity 필요한 최소 용량
     */
    public void ensureCapacity(int minCapacity) {
        // 기본 빈 배열이 아니면 minExpand 의 값은 0;
        // 기본 빈 배열이면 minExpand 의 값은 10
        int minExpand = (elementData != DEFAULTCAPACITY_EMPTY_ELEMENTDATA)
                // 기본 요소 테이블이 아니면 임의의 크기를 사용할 수 있음
                ? 0
                // 기본 빈 배열이면 이미 기본 크기여야 함
                : DEFAULT_CAPACITY;

        // 최소 용량이 기존의 최대 용량보다 크면
        if (minCapacity > minExpand) {
            // 필요한 최소 용량에 따라 용량이 충분하도록 보장
            ensureExplicitCapacity(minCapacity);
        }
    }


    // 주어진 최소 용량과 현재 배열 요소를 기준으로 필요한 용량을 계산합니다.
    private static int calculateCapacity(Object[] elementData, int minCapacity) {
        // 현재 배열 요소가 빈 배열이면（초기 상태）, 기본 용량과 최소 용량 중 큰 값을 필요한 용량으로 반환
        if (elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA) {
            return Math.max(DEFAULT_CAPACITY, minCapacity);
        }
        // 그렇지 않으면 최소 용량을 그대로 반환
        return minCapacity;
    }

    // 내부 용량이 지정한 최소 용량에 도달하도록 보장합니다.
    private void ensureCapacityInternal(int minCapacity) {
        ensureExplicitCapacity(calculateCapacity(elementData, minCapacity));
    }

    //확장이 필요한지 판단
    private void ensureExplicitCapacity(int minCapacity) {
        modCount++;
        // overflow-conscious code
        if (minCapacity - elementData.length > 0)
            //grow 메서드를 호출해 확장합니다. 이 메서드를 호출했다는 것은 이미 확장이 시작되었다는 뜻입니다
            grow(minCapacity);
    }

    /**
     * 할당할 수 있는 최대 배열 크기
     */
    private static final int MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;

    /**
     * ArrayList 확장의 핵심 메서드.
     */
    private void grow(int minCapacity) {
        // oldCapacity 는 이전 용량, newCapacity 는 새 용량
        int oldCapacity = elementData.length;
        //oldCapacity 를 오른쪽으로 한 비트 이동하면 oldCapacity /2 와 같은 효과입니다.
        //비트 연산이 나눗셈보다 훨씬 빠르다는 것은 잘 알려져 있으며, 이 식의 결과는 새 용량을 이전 용량의 1.5배로 갱신하는 것입니다,
        int newCapacity = oldCapacity + (oldCapacity >> 1);
        //그런 다음 새 용량이 필요한 최소 용량보다 큰지 확인하고, 여전히 최소 필요 용량보다 작으면 최소 필요 용량을 배열의 새 용량으로 사용합니다,
        if (newCapacity - minCapacity < 0)
            newCapacity = minCapacity;
        //다시 새 용량이 ArrayList 에 정의된 최대 용량을 넘었는지 확인하고,
        //넘었다면 hugeCapacity() 를 호출해 minCapacity 와 MAX_ARRAY_SIZE 를 비교합니다.
        //minCapacity 가 MAX_ARRAY_SIZE 보다 크면 새 용량은 Integer.MAX_VALUE 이고, 그렇지 않으면 새 용량 크기는 MAX_ARRAY_SIZE 입니다.
        if (newCapacity - MAX_ARRAY_SIZE > 0)
            newCapacity = hugeCapacity(minCapacity);
        // minCapacity is usually close to size, so this is a win:
        elementData = Arrays.copyOf(elementData, newCapacity);
    }

    //minCapacity 와 MAX_ARRAY_SIZE 를 비교
    private static int hugeCapacity(int minCapacity) {
        if (minCapacity < 0) // overflow
            throw new OutOfMemoryError();
        return (minCapacity > MAX_ARRAY_SIZE) ?
                Integer.MAX_VALUE :
                MAX_ARRAY_SIZE;
    }

    /**
     * 이 리스트의 요소 수를 반환합니다.
     */
    public int size() {
        return size;
    }

    /**
     * 이 리스트에 요소가 없으면 true 를 반환합니다 .
     */
    public boolean isEmpty() {
        //=와 == 의 차이에 주의하세요
        return size == 0;
    }

    /**
     * 이 리스트가 지정한 요소를 포함하면 true 를 반환합니다 .
     */
    public boolean contains(Object o) {
        //indexOf() 메서드：이 리스트에서 지정한 요소가 처음 나타나는 인덱스를 반환하며, 리스트에 이 요소가 없으면 -1 입니다
        return indexOf(o) >= 0;
    }

    /**
     * 이 리스트에서 지정한 요소가 처음 나타나는 인덱스를 반환하며, 리스트에 이 요소가 없으면 -1 입니다
     */
    public int indexOf(Object o) {
        if (o == null) {
            for (int i = 0; i < size; i++)
                if (elementData[i] == null)
                    return i;
        } else {
            for (int i = 0; i < size; i++)
                //equals() 메서드로 비교
                if (o.equals(elementData[i]))
                    return i;
        }
        return -1;
    }

    /**
     * 이 리스트에서 지정한 요소가 마지막으로 나타나는 인덱스를 반환하며, 리스트에 요소가 없으면 -1 을 반환합니다。.
     */
    public int lastIndexOf(Object o) {
        if (o == null) {
            for (int i = size - 1; i >= 0; i--)
                if (elementData[i] == null)
                    return i;
        } else {
            for (int i = size - 1; i >= 0; i--)
                if (o.equals(elementData[i]))
                    return i;
        }
        return -1;
    }

    /**
     * 이 ArrayList 인스턴스의 얕은 복사본을 반환합니다. （요소 자체는 복사되지 않습니다.）
     */
    public Object clone() {
        try {
            ArrayList<?> v = (ArrayList<?>) super.clone();
            //Arrays.copyOf 는 배열을 복사하고 복사된 배열을 반환하는 기능입니다. 인자는 복사할 배열과 복사할 길이입니다
            v.elementData = Arrays.copyOf(elementData, size);
            v.modCount = 0;
            return v;
        } catch (CloneNotSupportedException e) {
            // 우리는 clone 이 가능하므로 이런 일은 일어나지 않아야 합니다
            throw new InternalError(e);
        }
    }

    /**
     * 올바른 순서（첫 번째 요소부터 마지막 요소까지）로 이 리스트의 모든 요소를 담은 배열을 반환합니다.
     * 반환된 배열은 “안전”합니다. 리스트가 그 배열에 대한 참조를 유지하지 않기 때문입니다.
     * （즉 이 메서드는 반드시 새로운 배열을 할당해야 합니다）.
     * 따라서 호출자는 반환된 배열의 구조를 자유롭게 수정할 수 있습니다.
     * 참고：요소가 참조 타입이면 요소의 내용을 수정하는 것은 원래 리스트의 객체에 영향을 줍니다.
     * 이 메서드는 배열 기반 API와 컬렉션 기반 API 사이의 다리 역할을 합니다.
     */
    public Object[] toArray() {
        return Arrays.copyOf(elementData, size);
    }

    /**
     * 올바른 순서로 이 리스트의 모든 요소를 담은 배열을 반환합니다（첫 번째 요소부터 마지막 요소까지）;
     * 반환되는 배열의 런타임 타입은 지정한 배열의 런타임 타입입니다. 리스트가 지정한 배열에 들어맞으면 그 배열에 담아 반환합니다.
     * 그렇지 않으면 지정한 배열의 런타임 타입과 이 리스트의 크기로 새 배열을 할당합니다.
     * 리스트가 지정한 배열에 들어가고 남는 공간이 있으면（즉 배열이 리스트보다 요소 수가 더 많으면）, 컬렉션이 끝난 직후 위치의 배열 요소는 null 로 설정됩니다 .
     * （이는 호출자가 리스트에 null 요소가 없다는 것을 알고 있는 경우에만 리스트의 길이를 판단하는 데 유용합니다.）
     */
    @SuppressWarnings("unchecked")
    public <T> T[] toArray(T[] a) {
        if (a.length < size)
            // 새로운 런타임 타입의 배열을 만들지만 내용은 ArrayList 배열의 것입니다
            return (T[]) Arrays.copyOf(elementData, size, a.getClass());
        //System 이 제공하는 arraycopy() 메서드를 호출해 배열 간 복사를 수행
        System.arraycopy(elementData, 0, a, 0, size);
        if (a.length > size)
            a[size] = null;
        return a;
    }

    // Positional Access Operations

    @SuppressWarnings("unchecked")
    E elementData(int index) {
        return (E) elementData[index];
    }

    /**
     * 이 리스트의 지정한 위치에 있는 요소를 반환합니다.
     */
    public E get(int index) {
        rangeCheck(index);

        return elementData(index);
    }

    /**
     * 이 리스트의 지정한 위치에 있는 요소를 지정한 요소로 교체합니다.
     */
    public E set(int index, E element) {
        //index 에 대한 범위 검사
        rangeCheck(index);

        E oldValue = elementData(index);
        elementData[index] = element;
        //원래 이 위치에 있던 요소를 반환
        return oldValue;
    }

    /**
     * 지정한 요소를 이 리스트의 끝에 추가합니다.
     */
    public boolean add(E e) {
        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //여기서 ArrayList 에 요소를 추가하는 본질이 사실상 배열에 값을 대입하는 것임을 알 수 있습니다
        elementData[size++] = e;
        return true;
    }

    /**
     * 이 리스트의 지정한 위치에 지정한 요소를 삽입합니다.
     * 먼저 rangeCheckForAdd 를 호출해 index 에 대한 범위 검사를 하고, ensureCapacityInternal 메서드를 호출해 capacity 가 충분히 크도록 보장합니다；
     * 그다음 index 이후의 모든 요소를 한 칸씩 뒤로 이동시키고, element 를 index 위치에 삽입하며, 마지막으로 size 를 1 증가시킵니다.
     */
    public void add(int index, E element) {
        rangeCheckForAdd(index);

        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //arraycopy() 는 배열 간 복사를 구현하는 메서드이므로 꼭 살펴보세요. 아래에서는 arraycopy() 메서드로 배열이 자기 자신을 복사하도록 합니다
        System.arraycopy(elementData, index, elementData, index + 1,
                size - index);
        elementData[index] = element;
        size++;
    }

    /**
     * 이 리스트의 지정한 위치에 있는 요소를 삭제합니다. 이후의 모든 요소를 왼쪽으로 이동합니다（인덱스에서 1을 뺍니다）.
     */
    public E remove(int index) {
        rangeCheck(index);

        modCount++;
        E oldValue = elementData(index);

        int numMoved = size - index - 1;
        if (numMoved > 0)
            System.arraycopy(elementData, index + 1, elementData, index,
                    numMoved);
        elementData[--size] = null; // clear to let GC do its work
        //리스트에서 삭제된 요소
        return oldValue;
    }

    /**
     * 리스트에서 지정한 요소가 처음 나타나는 것을 삭제합니다（존재하는 경우）. 리스트가 해당 요소를 포함하지 않으면 변경되지 않습니다.
     * 이 리스트가 지정한 요소를 포함했다면 true 를 반환합니다
     */
    public boolean remove(Object o) {
        if (o == null) {
            for (int index = 0; index < size; index++)
                if (elementData[index] == null) {
                    fastRemove(index);
                    return true;
                }
        } else {
            for (int index = 0; index < size; index++)
                if (o.equals(elementData[index])) {
                    fastRemove(index);
                    return true;
                }
        }
        return false;
    }

    /*
     * 이 메서드는 private 제거 메서드로, 경계 검사를 건너뛰고 제거된 값을 반환하지 않습니다.
     */
    private void fastRemove(int index) {
        modCount++;
        int numMoved = size - index - 1;
        if (numMoved > 0)
            System.arraycopy(elementData, index + 1, elementData, index,
                    numMoved);
        elementData[--size] = null; // 요소를 제거한 뒤 해당 위치의 요소를 null 로 설정해 가비지 컬렉터（GC）가 그 요소를 회수할 수 있도록 합니다.
    }

    /**
     * 리스트에서 모든 요소를 삭제합니다.
     */
    public void clear() {
        modCount++;

        // 배열의 모든 요소 값을 null 로 설정
        for (int i = 0; i < size; i++)
            elementData[i] = null;

        size = 0;
    }

    /**
     * 지정한 컬렉션의 Iterator 가 반환하는 순서대로 지정한 컬렉션의 모든 요소를 이 리스트의 끝에 추가합니다.
     */
    public boolean addAll(Collection<? extends E> c) {
        Object[] a = c.toArray();
        int numNew = a.length;
        ensureCapacityInternal(size + numNew);  // Increments modCount
        System.arraycopy(a, 0, elementData, size, numNew);
        size += numNew;
        return numNew != 0;
    }

    /**
     * 지정한 컬렉션의 모든 요소를 지정한 위치부터 시작하여 이 리스트에 삽입합니다.
     */
    public boolean addAll(int index, Collection<? extends E> c) {
        rangeCheckForAdd(index);

        Object[] a = c.toArray();
        int numNew = a.length;
        ensureCapacityInternal(size + numNew);  // Increments modCount

        int numMoved = size - index;
        if (numMoved > 0)
            System.arraycopy(elementData, index, elementData, index + numNew,
                    numMoved);

        System.arraycopy(a, 0, elementData, index, numNew);
        size += numNew;
        return numNew != 0;
    }

    /**
     * 이 리스트에서 인덱스가 fromIndex （포함）와 toIndex 사이인 모든 요소를 삭제합니다.
     * 이후의 모든 요소를 왼쪽으로 이동합니다（인덱스를 줄입니다）.
     */
    protected void removeRange(int fromIndex, int toIndex) {
        modCount++;
        int numMoved = size - toIndex;
        System.arraycopy(elementData, toIndex, elementData, fromIndex,
                numMoved);

        // clear to let GC do its work
        int newSize = size - (toIndex - fromIndex);
        for (int i = newSize; i < size; i++) {
            elementData[i] = null;
        }
        size = newSize;
    }

    /**
     * 주어진 인덱스가 범위 안에 있는지 검사합니다.
     */
    private void rangeCheck(int index) {
        if (index >= size)
            throw new IndexOutOfBoundsException(outOfBoundsMsg(index));
    }

    /**
     * add 와 addAll 에서 사용하는 rangeCheck 의 한 버전
     */
    private void rangeCheckForAdd(int index) {
        if (index > size || index < 0)
            throw new IndexOutOfBoundsException(outOfBoundsMsg(index));
    }

    /**
     * IndexOutOfBoundsException 의 상세 정보를 반환
     */
    private String outOfBoundsMsg(int index) {
        return "Index: " + index + ", Size: " + size;
    }

    /**
     * 이 리스트에서 지정한 컬렉션에 포함된 모든 요소를 삭제합니다.
     */
    public boolean removeAll(Collection<?> c) {
        Objects.requireNonNull(c);
        //이 리스트가 수정되었으면 true 를 반환
        return batchRemove(c, false);
    }

    /**
     * 이 리스트에서 지정한 컬렉션에 포함된 요소만 남깁니다.
     * 다시 말해 이 리스트에서 지정한 컬렉션에 포함되지 않은 모든 요소를 삭제합니다.
     */
    public boolean retainAll(Collection<?> c) {
        Objects.requireNonNull(c);
        return batchRemove(c, true);
    }


    /**
     * 리스트의 지정한 위치부터 시작하여 리스트의 요소를（올바른 순서로） 순회하는 리스트 이터레이터를 반환합니다.
     * 지정한 인덱스는 최초 호출 시 next 로 반환될 첫 번째 요소를 나타냅니다. 최초로 previous 를 호출하면 지정한 인덱스에서 1을 뺀 위치의 요소를 반환합니다.
     * 반환된 리스트 이터레이터는 fail-fast 입니다 .
     */
    public ListIterator<E> listIterator(int index) {
        if (index < 0 || index > size)
            throw new IndexOutOfBoundsException("Index: " + index);
        return new ListItr(index);
    }

    /**
     * 리스트의 리스트 이터레이터를（적절한 순서로） 반환합니다.
     * 반환된 리스트 이터레이터는 fail-fast 입니다 .
     */
    public ListIterator<E> listIterator() {
        return new ListItr(0);
    }

    /**
     * 올바른 순서로 이 리스트의 요소를 순회하는 이터레이터를 반환합니다.
     * 반환된 이터레이터는 fail-fast 입니다 .
     */
    public Iterator<E> iterator() {
        return new Itr();
    }
```

## ArrayList 확장 메커니즘 분석

### 먼저 ArrayList 의 생성자부터 살펴보겠습니다

ArrayList 를 초기화하는 방법은 세 가지이며, 생성자 소스 코드는 다음과 같습니다（JDK8）：

```java
/**
 * 기본 초기 용량 크기
 */
private static final int DEFAULT_CAPACITY = 10;

private static final Object[] DEFAULTCAPACITY_EMPTY_ELEMENTDATA = {};

/**
 * 기본 생성자로, 초기 용량 10 으로 빈 리스트를 생성합니다(인자 없는 생성)
 */
public ArrayList() {
    this.elementData = DEFAULTCAPACITY_EMPTY_ELEMENTDATA;
}

/**
 * 초기 용량 매개변수가 있는 생성자。（사용자가 직접 용량을 지정）
 */
public ArrayList(int initialCapacity) {
    if (initialCapacity > 0) {//초기 용량이 0보다 큼
        //initialCapacity 크기의 배열 생성
        this.elementData = new Object[initialCapacity];
    } else if (initialCapacity == 0) {//초기 용량이 0 과 같음
        //빈 배열 생성
        this.elementData = EMPTY_ELEMENTDATA;
    } else {//초기 용량이 0보다 작으면 예외를 던짐
        throw new IllegalArgumentException("Illegal Capacity: " + initialCapacity);
    }
}


/**
 *지정한 collection 의 요소를 포함하는 리스트를 생성하며, 이 요소들은 해당 컬렉션의 이터레이터가 반환하는 순서를 따릅니다
 *지정한 컬렉션이 null 이면 NullPointerException 을 던집니다.
 */
public ArrayList(Collection<? extends E> c) {
    elementData = c.toArray();
    if ((size = elementData.length) != 0) {
        // c.toArray might (incorrectly) not return Object[] (see 6260652)
        if (elementData.getClass() != Object[].class)
            elementData = Arrays.copyOf(elementData, size, Object[].class);
    } else {
        // replace with empty array.
        this.elementData = EMPTY_ELEMENTDATA;
    }
}
```

꼼꼼한 분이라면 눈치채셨을 겁니다. **인자 없는 생성자로 `ArrayList` 를 생성하면 실제로는 빈 배열이 초기값으로 대입됩니다. 배열에 요소를 추가하는 작업을 실제로 할 때 비로소 용량이 할당됩니다. 즉 배열에 첫 번째 요소를 추가할 때 배열 용량이 10 으로 확장됩니다.** 아래에서 `ArrayList` 확장을 분석하면서 이 내용을 다룹니다!

> 참고：JDK6 에서는 인자 없는 생성자로 `ArrayList` 객체를 new 하면 길이 10 의 `Object[]` 배열 `elementData` 를 바로 생성했습니다.

### ArrayList 확장 메커니즘 단계별 분석

여기서는 인자 없는 생성자로 만든 `ArrayList` 를 예로 분석합니다.

#### add 메서드

```java
/**
* 지정한 요소를 이 리스트의 끝에 추가합니다.
*/
public boolean add(E e) {
    // 요소를 추가하기 전에 먼저 ensureCapacityInternal 메서드를 호출
    ensureCapacityInternal(size + 1);  // Increments modCount!!
    // 여기서 ArrayList 에 요소를 추가하는 본질이 사실상 배열에 값을 대입하는 것임을 알 수 있습니다
    elementData[size++] = e;
    return true;
}
```

**참고**：JDK11 에서는 `ensureCapacityInternal()` 과 `ensureExplicitCapacity()` 메서드가 제거되었습니다

`ensureCapacityInternal` 메서드의 소스 코드는 다음과 같습니다：

```java
// 주어진 최소 용량과 현재 배열 요소를 기준으로 필요한 용량을 계산합니다.
private static int calculateCapacity(Object[] elementData, int minCapacity) {
    // 현재 배열 요소가 빈 배열이면（초기 상태）, 기본 용량과 최소 용량 중 큰 값을 필요한 용량으로 반환
    if (elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA) {
        return Math.max(DEFAULT_CAPACITY, minCapacity);
    }
    // 그렇지 않으면 최소 용량을 그대로 반환
    return minCapacity;
}

// 내부 용량이 지정한 최소 용량에 도달하도록 보장합니다.
private void ensureCapacityInternal(int minCapacity) {
    ensureExplicitCapacity(calculateCapacity(elementData, minCapacity));
}
```

`ensureCapacityInternal` 메서드는 매우 단순하며, 내부에서 `ensureExplicitCapacity` 메서드를 바로 호출합니다：

```java
//확장이 필요한지 판단
private void ensureExplicitCapacity(int minCapacity) {
    modCount++;
    //현재 배열 용량이 minCapacity 개의 요소를 저장하기에 충분한지 판단
    if (minCapacity - elementData.length > 0)
        //grow 메서드를 호출해 확장
        grow(minCapacity);
}
```

자세히 분석해 보겠습니다：

- `ArrayList` 에 첫 번째 요소를 `add` 할 때 `elementData.length` 는 0 입니다（아직 빈 list 이므로）. `ensureCapacityInternal()` 메서드가 실행되었기 때문에 이때 `minCapacity` 는 10 입니다. 그러면 `minCapacity - elementData.length > 0` 이 성립하므로 `grow(minCapacity)` 메서드로 들어갑니다.
- 두 번째 요소를 `add` 할 때 `minCapacity` 는 2 이고, 이때 `elementData.length`（용량）는 첫 번째 요소를 추가한 뒤 `10` 으로 확장되어 있습니다. 그러면 `minCapacity - elementData.length > 0` 이 성립하지 않으므로 `grow(minCapacity)` 메서드로 들어가지（실행되지） 않습니다.
- 3번째, 4번째 ··· 10번째 요소를 추가할 때도 grow 메서드는 실행되지 않으며 배열 용량은 계속 10 입니다.

11번째 요소를 추가할 때가 되면 `minCapacity`（11）가 `elementData.length`（10）보다 커집니다. 그러면 `grow` 메서드로 들어가 확장합니다.

#### grow 메서드

```java
/**
 * 할당할 수 있는 최대 배열 크기
 */
private static final int MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;

/**
 * ArrayList 확장의 핵심 메서드.
 */
private void grow(int minCapacity) {
    // oldCapacity 는 이전 용량, newCapacity 는 새 용량
    int oldCapacity = elementData.length;
    // oldCapacity 를 오른쪽으로 한 비트 이동하면 oldCapacity /2 와 같은 효과입니다.
    // 비트 연산이 나눗셈보다 훨씬 빠르다는 것은 잘 알려져 있으며, 이 식의 결과는 새 용량을 이전 용량의 1.5배로 갱신하는 것입니다,
    int newCapacity = oldCapacity + (oldCapacity >> 1);

    // 그런 다음 새 용량이 필요한 최소 용량보다 큰지 확인하고, 여전히 최소 필요 용량보다 작으면 최소 필요 용량을 배열의 새 용량으로 사용합니다,
    if (newCapacity - minCapacity < 0)
        newCapacity = minCapacity;

    // 새 용량이 MAX_ARRAY_SIZE 보다 크면 `hugeCapacity()` 메서드로 들어가(실행하여) minCapacity 와 MAX_ARRAY_SIZE 를 비교합니다,
    // minCapacity 가 최대 용량보다 크면 새 용량은 `Integer.MAX_VALUE` 이고, 그렇지 않으면 새 용량 크기는 MAX_ARRAY_SIZE 즉 `Integer.MAX_VALUE - 8` 입니다.
    if (newCapacity - MAX_ARRAY_SIZE > 0)
        newCapacity = hugeCapacity(minCapacity);

    // minCapacity is usually close to size, so this is a win:
    elementData = Arrays.copyOf(elementData, newCapacity);
}
```

**`int newCapacity = oldCapacity + (oldCapacity >> 1)` 이므로 ArrayList 는 확장할 때마다 용량이 원래의 1.5배 정도가 됩니다（oldCapacity 가 짝수면 정확히 1.5배이고, 그렇지 않으면 약 1.5배입니다）!** 홀짝에 따라 다른데, 예를 들어 10+10/2 = 15, 33+33/2=49 입니다. 홀수이면 소수점 이하는 버려집니다.

> ">>"（시프트 연산자）：>>1 은 오른쪽으로 한 비트 이동하는 것으로 2 로 나누는 것과 같고, n 비트 오른쪽 이동은 2 의 n 제곱으로 나누는 것과 같습니다. 여기서 oldCapacity 는 명백히 1 비트 오른쪽으로 이동했으므로 oldCapacity /2 에 해당합니다. 큰 수의 2진 연산에서 시프트 연산자는 일반 연산자보다 훨씬 빠릅니다. 프로그램이 단지 비트를 옮기기만 할 뿐 계산하지 않기 때문에 효율이 높아지고 자원이 절약됩니다

**예제를 통해 `grow()` 메서드를 다시 살펴보겠습니다：**

- 첫 번째 요소를 `add` 할 때 `oldCapacity` 는 0 이고, 비교 후 첫 번째 if 판단이 성립하여 `newCapacity = minCapacity`（10）가 됩니다. 하지만 두 번째 if 판단은 성립하지 않습니다. 즉 `newCapacity` 가 `MAX_ARRAY_SIZE` 보다 크지 않으므로 `hugeCapacity` 메서드로 들어가지 않습니다. 배열 용량은 10 이 되고 `add` 메서드에서 return true, size 는 1 이 됩니다.
- 11번째 요소를 `add` 하여 `grow` 메서드에 들어가면 `newCapacity` 는 15 이고 `minCapacity`（11）보다 크므로 첫 번째 if 판단은 성립하지 않습니다. 새 용량이 배열 최대 size 를 넘지 않았으므로 `hugeCapacity` 메서드로 들어가지 않습니다. 배열 용량은 15 로 확장되고 add 메서드에서 return true, size 는 11 이 됩니다.
- 이런 식으로 계속됩니다······

**여기서 비교적 중요하지만 간과하기 쉬운 지식을 하나 보충합니다：**

- Java 의 `length` 속성은 배열에 대한 것으로, 배열을 선언하고 그 길이를 알고 싶을 때 length 속성을 사용합니다.
- Java 의 `length()` 메서드는 문자열에 대한 것으로, 문자열의 길이를 보고 싶을 때 `length()` 메서드를 사용합니다.
- Java 의 `size()` 메서드는 제네릭 컬렉션에 대한 것으로, 그 제네릭 컬렉션에 요소가 몇 개 있는지 보고 싶을 때 이 메서드를 호출합니다!

#### hugeCapacity() 메서드

위의 `grow()` 메서드 소스 코드에서 알 수 있듯이, 새 용량이 `MAX_ARRAY_SIZE` 보다 크면 `hugeCapacity()` 메서드로 들어가（실행하여） `minCapacity` 와 `MAX_ARRAY_SIZE` 를 비교하고, `minCapacity` 가 최대 용량보다 크면 새 용량은 `Integer.MAX_VALUE` 이며, 그렇지 않으면 새 용량 크기는 `MAX_ARRAY_SIZE` 즉 `Integer.MAX_VALUE - 8` 입니다.

```java
private static int hugeCapacity(int minCapacity) {
    if (minCapacity < 0) // overflow
        throw new OutOfMemoryError();
    // minCapacity 와 MAX_ARRAY_SIZE 를 비교
    // minCapacity 가 크면 Integer.MAX_VALUE 를 새 배열의 크기로 사용
    // MAX_ARRAY_SIZE 가 크면 MAX_ARRAY_SIZE 를 새 배열의 크기로 사용
    // MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;
    return (minCapacity > MAX_ARRAY_SIZE) ?
        Integer.MAX_VALUE :
        MAX_ARRAY_SIZE;
}
```

### `System.arraycopy()` 와 `Arrays.copyOf()` 메서드

소스 코드를 읽다 보면 `ArrayList` 에서 이 두 메서드가 많이 호출됨을 알 수 있습니다. 예를 들어 위에서 설명한 확장 연산과 `add(int index, E element)`、`toArray()` 등의 메서드에서 모두 이 메서드를 사용합니다!

#### `System.arraycopy()` 메서드

소스 코드：

```java
    // arraycopy 가 native 메서드임을 알 수 있습니다. 이제 각 매개변수의 구체적인 의미를 설명하겠습니다
    /**
    *   배열 복사
    * @param src 원본 배열
    * @param srcPos 원본 배열에서의 시작 위치
    * @param dest 대상 배열
    * @param destPos 대상 배열에서의 시작 위치
    * @param length 복사할 배열 요소의 개수
    */
    public static native void arraycopy(Object src,  int  srcPos,
                                        Object dest, int destPos,
                                        int length);
```

사용 사례：

```java
    /**
     * 이 리스트의 지정한 위치에 지정한 요소를 삽입합니다.
     *먼저 rangeCheckForAdd 를 호출해 index 에 대한 범위 검사를 하고, ensureCapacityInternal 메서드를 호출해 capacity 가 충분히 크도록 보장합니다；
     *그다음 index 이후의 모든 요소를 한 칸씩 뒤로 이동시키고, element 를 index 위치에 삽입하며, 마지막으로 size 를 1 증가시킵니다.
     */
    public void add(int index, E element) {
        rangeCheckForAdd(index);

        ensureCapacityInternal(size + 1);  // Increments modCount!!
        //arraycopy() 메서드로 배열이 자기 자신을 복사
        //elementData:원본 배열;index:원본 배열에서의 시작 위치;elementData：대상 배열；index + 1：대상 배열에서의 시작 위치； size - index：복사할 배열 요소의 개수；
        System.arraycopy(elementData, index, elementData, index + 1, size - index);
        elementData[index] = element;
        size++;
    }
```

간단한 메서드를 작성해 테스트해 보겠습니다：

```java
public class ArraycopyTest {

  public static void main(String[] args) {
    // TODO Auto-generated method stub
    int[] a = new int[10];
    a[0] = 0;
    a[1] = 1;
    a[2] = 2;
    a[3] = 3;
    System.arraycopy(a, 2, a, 3, 3);
    a[2]=99;
    for (int i = 0; i < a.length; i++) {
      System.out.print(a[i] + " ");
    }
  }

}
```

결과：

```plain
0 1 99 2 3 0 0 0 0 0
```

#### `Arrays.copyOf()` 메서드

소스 코드：

```java
    public static int[] copyOf(int[] original, int newLength) {
      // 새 배열을 할당
        int[] copy = new int[newLength];
  // System.arraycopy 를 호출해 원본 배열의 데이터를 복사하고 새 배열을 반환
        System.arraycopy(original, 0, copy, 0,
                         Math.min(original.length, newLength));
        return copy;
    }
```

사용 사례：

```java
   /**
     올바른 순서로 이 리스트의 모든 요소를 담은 배열을 반환합니다（첫 번째 요소부터 마지막 요소까지）; 반환되는 배열의 런타임 타입은 지정한 배열의 런타임 타입입니다.
     */
    public Object[] toArray() {
    //elementData：복사할 배열；size：복사할 길이
        return Arrays.copyOf(elementData, size);
    }
```

개인적으로 `Arrays.copyOf()` 메서드는 주로 기존 배열을 확장하기 위해 사용한다고 생각하며, 테스트 코드는 다음과 같습니다：

```java
public class ArrayscopyOfTest {

  public static void main(String[] args) {
    int[] a = new int[3];
    a[0] = 0;
    a[1] = 1;
    a[2] = 2;
    int[] b = Arrays.copyOf(a, 10);
    System.out.println("b.length"+b.length);
  }
}
```

결과：

```plain
10
```

#### 둘의 관계와 차이

**관계：**

두 메서드의 소스 코드를 보면 `copyOf()` 가 내부적으로 실제로는 `System.arraycopy()` 메서드를 호출함을 알 수 있습니다

**차이：**

`arraycopy()` 는 대상 배열이 필요하며, 원본 배열을 직접 정의한 배열이나 원본 배열 자신에 복사합니다. 또한 복사 시작 위치와 길이, 그리고 새 배열에 넣을 위치를 선택할 수 있습니다. `copyOf()` 는 시스템이 내부에서 자동으로 새 배열을 만들어 그 배열을 반환합니다.

### `ensureCapacity` 메서드

`ArrayList` 소스 코드에는 `ensureCapacity` 메서드가 하나 있는데, 눈치채셨는지 모르겠습니다. 이 메서드는 `ArrayList` 내부에서 호출되지 않으므로 사용자가 호출하도록 제공된 것이 분명한데, 그렇다면 이 메서드는 어떤 역할을 할까요?

```java
    /**
    필요한 경우 이 ArrayList 인스턴스의 용량을 늘려, 최소한 minimum capacity 인자로 지정한 개수의 요소를 담을 수 있도록 보장합니다.
     *
     * @param   minCapacity   필요한 최소 용량
     */
    public void ensureCapacity(int minCapacity) {
        int minExpand = (elementData != DEFAULTCAPACITY_EMPTY_ELEMENTDATA)
            // any size if not default element table
            ? 0
            // larger than default for default empty table. It's already
            // supposed to be at default size.
            : DEFAULT_CAPACITY;

        if (minCapacity > minExpand) {
            ensureExplicitCapacity(minCapacity);
        }
    }

```

이론적으로는 `ArrayList` 에 대량의 요소를 추가하기 전에 `ensureCapacity` 메서드를 사용하는 것이 좋으며, 이렇게 하면 점진적 재할당 횟수를 줄일 수 있습니다

아래 코드로 이 메서드의 효과를 실제로 테스트해 보겠습니다：

```java
public class EnsureCapacityTest {
  public static void main(String[] args) {
    ArrayList<Object> list = new ArrayList<Object>();
    final int N = 10000000;
    long startTime = System.currentTimeMillis();
    for (int i = 0; i < N; i++) {
      list.add(i);
    }
    long endTime = System.currentTimeMillis();
    System.out.println("ensureCapacity 메서드 사용 전："+(endTime - startTime));

  }
}
```

실행 결과：

```plain
ensureCapacity 메서드 사용 전：2158
```

```java
public class EnsureCapacityTest {
    public static void main(String[] args) {
        ArrayList<Object> list = new ArrayList<Object>();
        final int N = 10000000;
        long startTime1 = System.currentTimeMillis();
        list.ensureCapacity(N);
        for (int i = 0; i < N; i++) {
            list.add(i);
        }
        long endTime1 = System.currentTimeMillis();
        System.out.println("ensureCapacity 메서드 사용 후："+(endTime1 - startTime1));
    }
}
```

실행 결과：

```plain
ensureCapacity 메서드 사용 후：1773
```

실행 결과를 보면 `ArrayList` 에 대량의 요소를 추가하기 전에 `ensureCapacity` 메서드를 사용하면 성능을 높일 수 있음을 알 수 있습니다. 다만 이 성능 차이는 거의 무시해도 될 정도입니다. 게다가 실제 프로젝트에서는 `ArrayList` 에 이렇게 많은 요소를 추가할 일이 애초에 없습니다.
