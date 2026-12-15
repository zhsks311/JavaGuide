---
title: Java 컬렉션 사용 시 주의사항 정리
description: "Java 컬렉션 사용 시 주의사항 정리: 알리바바 개발 매뉴얼을 바탕으로 컬렉션 빈 값 검사, Arrays.asList의 함정, subList 문제, 동시성 컨테이너 선택 등 모범 사례를 정리하여 흔한 실수를 방지합니다."
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: Java 컬렉션 모범 사례,컬렉션 빈 값 검사,Arrays.asList,subList,동시성 컨테이너,컬렉션 사용 주의사항,성능 최적화
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/java-collection-precautions-for-use.md

이 글에서는 《알리바바 Java 개발 매뉴얼》을 바탕으로 컬렉션을 사용할 때 흔히 주의해야 할 사항과 그 구체적인 원리를 정리했습니다.

코드를 작성할 때 이런 초보적인 문제가 생기지 않도록 여러 번 읽어 보시길 강력히 권합니다.

## 컬렉션 빈 값 검사

《알리바바 Java 개발 매뉴얼》의 설명은 다음과 같습니다.

> **모든 컬렉션 내부의 요소가 비어 있는지 판단할 때는 `size()==0` 방식이 아니라 `isEmpty()` 메서드를 사용합니다.**

`isEmpty()` 메서드가 가독성이 더 좋고, 시간 복잡도가 `O(1)`이기 때문입니다.

우리가 사용하는 대부분 컬렉션의 `size()` 메서드도 시간 복잡도가 `O(1)`입니다. 하지만 `O(1)`이 아닌 경우도 많은데, 예를 들어 `java.util.concurrent` 패키지의 `ConcurrentLinkedQueue`가 그렇습니다. `ConcurrentLinkedQueue`의 `isEmpty()` 메서드는 `first()` 메서드로 판단하며, `first()` 메서드는 큐에서 값이 `null`이 아닌 첫 번째 노드를 반환합니다(노드 값이 `null`인 이유는 이터레이터에서 논리적 삭제를 사용하기 때문입니다).

```java
public boolean isEmpty() { return first() == null; }

Node<E> first() {
    restartFromHead:
    for (;;) {
        for (Node<E> h = head, p = h, q;;) {
            boolean hasItem = (p.item != null);
            if (hasItem || (q = p.next) == null) {  // 현재 노드 값이 null이 아니거나 큐의 끝에 도달
                updateHead(h, p);  // head를 p로 설정
                return hasItem ? p : null;
            }
            else if (p == q) continue restartFromHead;
            else p = q;  // p = p.next
        }
    }
}
```

요소를 삽입하거나 삭제할 때 항상 `updateHead(h, p)` 메서드가 실행되므로, 이 메서드의 실행 시간 복잡도는 대략 `O(1)`로 볼 수 있습니다. 반면 `size()` 메서드는 연결 리스트 전체를 순회해야 하므로 시간 복잡도가 `O(n)`입니다.

```java
public int size() {
    int count = 0;
    for (Node<E> p = first(); p != null; p = succ(p))
        if (p.item != null)
            if (++count == Integer.MAX_VALUE)
                break;
    return count;
}
```

또한 `ConcurrentHashMap` 1.7에서도 `size()` 메서드와 `isEmpty()` 메서드의 시간 복잡도가 서로 다릅니다. `ConcurrentHashMap` 1.7은 요소 개수를 각 `Segment`에 저장하므로 `size()` 메서드는 모든 `Segment`의 개수를 집계해야 하지만, `isEmpty()`는 비어 있지 않은 첫 번째 `Segment`만 찾으면 됩니다. 반면 `ConcurrentHashMap` 1.8의 `size()` 메서드와 `isEmpty()`는 모두 `sumCount()` 메서드를 호출하여 `baseCount`와 `CounterCell[]`에 있는 카운트를 합산합니다. 다음은 `sumCount()` 메서드의 소스 코드입니다.

```java
final long sumCount() {
    CounterCell[] as = counterCells; CounterCell a;
    long sum = baseCount;
    if (as != null)
        for (int i = 0; i < as.length; ++i)
            if ((a = as[i]) != null)
                sum += a.value;
    return sum;
}
```

동시성 환경에서 `ConcurrentHashMap` 1.8은 각 `Node`에 노드 수를 저장하는 대신 `baseCount`와 `CounterCell[]`을 사용하여 카운트 갱신 시의 경합을 분산합니다. `ConcurrentHashMap` 1.7에서는 요소 개수가 각 `Segment`에 저장되므로 `size()` 메서드는 모든 `Segment`의 개수를 집계해야 하고, `isEmpty()`는 비어 있지 않은 첫 번째 `Segment`만 찾으면 됩니다.

## 컬렉션을 Map으로 변환

《알리바바 Java 개발 매뉴얼》의 설명은 다음과 같습니다.

> **`java.util.stream.Collectors` 클래스의 `toMap()` 메서드로 `Map` 컬렉션으로 변환할 때는 value가 null이면 NPE 예외가 발생한다는 점에 반드시 주의해야 합니다.**

```java
class Person {
    private String name;
    private String phoneNumber;
     // getters and setters
}

List<Person> bookList = new ArrayList<>();
bookList.add(new Person("jack","18163138123"));
bookList.add(new Person("martin",null));
// 널 포인터 예외
bookList.stream().collect(Collectors.toMap(Person::getName, Person::getPhoneNumber));
```

그 이유를 설명해 보겠습니다.

먼저 `java.util.stream.Collectors` 클래스의 `toMap()` 메서드를 보면, 내부에서 `Map` 인터페이스의 `merge()` 메서드를 호출하는 것을 알 수 있습니다.

```java
public static <T, K, U, M extends Map<K, U>>
Collector<T, ?, M> toMap(Function<? super T, ? extends K> keyMapper,
                            Function<? super T, ? extends U> valueMapper,
                            BinaryOperator<U> mergeFunction,
                            Supplier<M> mapSupplier) {
    BiConsumer<M, T> accumulator
            = (map, element) -> map.merge(keyMapper.apply(element),
                                          valueMapper.apply(element), mergeFunction);
    return new CollectorImpl<>(mapSupplier, accumulator, mapMerger(mergeFunction), CH_ID);
}
```

`Map` 인터페이스의 `merge()` 메서드는 다음과 같으며, 인터페이스의 기본(default) 구현입니다.

> Java 8의 새로운 기능을 아직 잘 모른다면 이 글을 참고하세요: [《Java8 새로운 기능 정리》(중국어 글)](https://mp.weixin.qq.com/s/ojyl7B6PiHaTWADqmUq2rw).

```java
default V merge(K key, V value,
        BiFunction<? super V, ? super V, ? extends V> remappingFunction) {
    Objects.requireNonNull(remappingFunction);
    Objects.requireNonNull(value);
    V oldValue = get(key);
    V newValue = (oldValue == null) ? value :
               remappingFunction.apply(oldValue, value);
    if(newValue == null) {
        remove(key);
    } else {
        put(key, newValue);
    }
    return newValue;
}
```

`merge()` 메서드는 먼저 `Objects.requireNonNull()` 메서드를 호출하여 value가 비어 있는지 판단합니다.

```java
public static <T> T requireNonNull(T obj) {
    if (obj == null)
        throw new NullPointerException();
    return obj;
}
```

> `Collectors`는 mergeFunction이 필요 없는 `toMap()` 메서드도 제공하지만, 이 경우 key 충돌이 발생하면 `duplicateKeyException` 예외가 던져집니다. 따라서 `toMap()` 메서드를 사용할 때는 mergeFunction을 반드시 지정할 것을 강력히 권장합니다.

## 컬렉션 순회

《알리바바 Java 개발 매뉴얼》의 설명은 다음과 같습니다.

> **foreach 루프 안에서 요소의 `remove/add` 작업을 하지 마세요. 요소를 remove할 때는 `Iterator` 방식을 사용하고, 동시성 작업이라면 `Iterator` 객체에 락을 걸어야 합니다.**

다만 `Iterator` 객체에만 락을 거는 것으로는 다른 스레드가 컬렉션을 수정하는 것을 막을 수 없습니다. `Collections.synchronizedXxx()`가 반환하는 동기화 래퍼를 예로 들면, 순회할 때는 래핑된 컬렉션 객체에 대해 동기화해야 하며, 모든 접근이 해당 래퍼를 통해 이루어지도록 해야 합니다.

디컴파일해 보면 foreach 문법도 내부적으로는 `Iterator`에 의존한다는 것을 알 수 있습니다. 하지만 `remove/add` 작업은 `Iterator`의 `remove/add` 메서드가 아니라 컬렉션 자신의 메서드를 직접 호출합니다.

그 결과 `Iterator`는 영문도 모른 채 요소가 `remove/add`되었음을 발견하고, 동시 수정 예외가 발생했음을 알리기 위해 `ConcurrentModificationException`을 던집니다. 이것이 단일 스레드 상태에서 발생하는 **fail-fast 메커니즘** 입니다.

> **fail-fast 메커니즘**: 여러 스레드가 fail-fast 컬렉션을 수정할 때 `ConcurrentModificationException`이 발생할 수 있습니다. 앞에서 언급했듯이 단일 스레드에서도 이런 상황이 생길 수 있습니다.
>
> 관련 글: [fail-fast란 무엇인가](https://www.cnblogs.com/54chensongxia/p/12470446.html)(중국어 글).

Java8부터는 `Collection#removeIf()` 메서드로 특정 조건을 만족하는 요소를 삭제할 수 있습니다. 예를 들면 다음과 같습니다.

```java
List<Integer> list = new ArrayList<>();
for (int i = 1; i <= 10; ++i) {
    list.add(i);
}
list.removeIf(filter -> filter % 2 == 0); /* list의 모든 짝수 삭제 */
System.out.println(list); /* [1, 3, 5, 7, 9] */
```

위에서 소개한 `Iterator`를 직접 사용한 순회 외에도 다음과 같은 방법이 있습니다.

- 일반 for 루프 사용
- 상황에 따라 스냅샷 반복 또는 약한 일관성(weakly consistent) 반복을 지원하는 컬렉션 클래스 사용. 예를 들어 `CopyOnWriteArrayList`의 이터레이터는 스냅샷 기반이고, `ConcurrentHashMap`의 이터레이터는 약한 일관성을 가집니다.
- ……

## 컬렉션 중복 제거

《알리바바 Java 개발 매뉴얼》의 설명은 다음과 같습니다.

> **`Set` 요소의 유일성이라는 특성을 이용하면 컬렉션의 중복을 빠르게 제거할 수 있습니다. `List`의 `contains()`로 순회하면서 중복을 제거하거나 포함 여부를 판단하는 방식은 피하세요.**

여기서는 `HashSet`과 `ArrayList`를 예로 설명합니다.

```java
// Set 중복 제거 코드 예시
public static <T> Set<T> removeDuplicateBySet(List<T> data) {

    if (CollectionUtils.isEmpty(data)) {
        return new HashSet<>();
    }
    return new HashSet<>(data);
}

// List 중복 제거 코드 예시
public static <T> List<T> removeDuplicateByList(List<T> data) {

    if (CollectionUtils.isEmpty(data)) {
        return new ArrayList<>();

    }
    List<T> result = new ArrayList<>(data.size());
    for (T current : data) {
        if (!result.contains(current)) {
            result.add(current);
        }
    }
    return result;
}

```

두 방식의 핵심 차이는 `contains()` 메서드의 구현에 있습니다.

`HashSet`의 `contains()` 메서드는 내부적으로 `HashMap`의 `containsKey()` 메서드에 의존하며, 시간 복잡도는 O(1)에 가깝습니다(해시 충돌이 없을 때는 O(1)).

```java
private transient HashMap<E,Object> map;
public boolean contains(Object o) {
    return map.containsKey(o);
}
```

N개의 요소를 Set에 삽입하면 시간 복잡도는 O(n)에 가깝습니다.

`ArrayList`의 `contains()` 메서드는 모든 요소를 순회하는 방식으로 동작하므로 시간 복잡도가 O(n)에 가깝습니다.

```java
public boolean contains(Object o) {
    return indexOf(o) >= 0;
}
public int indexOf(Object o) {
    if (o == null) {
        for (int i = 0; i < size; i++)
            if (elementData[i]==null)
                return i;
    } else {
        for (int i = 0; i < size; i++)
            if (o.equals(elementData[i]))
                return i;
    }
    return -1;
}

```

## 컬렉션을 배열로 변환

《알리바바 Java 개발 매뉴얼》의 설명은 다음과 같습니다.

> **컬렉션을 배열로 변환할 때는 반드시 컬렉션의 `toArray(T[] array)`를 사용하고, 타입이 완전히 같고 길이가 0인 빈 배열을 전달해야 합니다.**

`toArray(T[] array)` 메서드의 매개변수는 제네릭 배열입니다. `toArray` 메서드에 아무 매개변수도 전달하지 않으면 `Object` 타입 배열이 반환됩니다.

```java
String [] s= new String[]{
    "dog", "lazy", "a", "over", "jumps", "fox", "brown", "quick", "A"
};
List<String> list = Arrays.asList(s);
Collections.reverse(list);
//타입을 지정하지 않으면 에러가 발생
s=list.toArray(new String[0]);
```

JVM 최적화 덕분에 이제는 `Collection.toArray()` 메서드의 인자로 `new String[0]`을 사용하는 편이 더 좋습니다. `new String[0]`은 템플릿 역할을 하여 반환할 배열의 타입을 지정하며, 0은 공간을 절약하기 위한 것입니다. 반환 타입을 알려 주는 용도일 뿐이기 때문입니다. 자세한 내용은 <https://shipilev.net/blog/2016/arrays-wisdom-ancients/>를 참고하세요.

## 배열을 컬렉션으로 변환

《알리바바 Java 개발 매뉴얼》의 설명은 다음과 같습니다.

> **유틸리티 클래스 `Arrays.asList()`로 배열을 컬렉션으로 변환할 때는 컬렉션을 수정하는 메서드를 사용할 수 없습니다. `add/remove/clear` 메서드는 `UnsupportedOperationException` 예외를 던집니다.**

저도 예전 프로젝트에서 이와 비슷한 함정에 빠진 적이 있습니다.

`Arrays.asList()`는 평소 개발에서 꽤 자주 쓰이며, 배열을 `List` 컬렉션으로 변환할 수 있습니다.

```java
String[] myArray = {"Apple", "Banana", "Orange"};
List<String> myList = Arrays.asList(myArray);
//위의 두 문장은 아래 한 문장과 같음
List<String> myList = Arrays.asList("Apple","Banana", "Orange");
```

JDK 소스 코드의 이 메서드에 대한 설명:

```java
/**
  *지정한 배열이 뒷받침하는 고정 크기 리스트를 반환합니다. 이 메서드는 배열 기반 API와 컬렉션 기반 API 사이의 가교 역할을 하며,
  * Collection.toArray()와 함께 사용됩니다. 반환되는 List는 직렬화 가능하며 RandomAccess 인터페이스를 구현합니다.
  */
public static <T> List<T> asList(T... a) {
    return new ArrayList<>(a);
}
```

이제 사용 시 주의사항을 정리해 보겠습니다.

**1、`Arrays.asList()`는 기본 타입 배열을 자동으로 박싱하여 리스트 요소로 펼치지 않습니다.**

```java
int[] myArray = {1, 2, 3};
List myList = Arrays.asList(myArray);
System.out.println(myList.size());//1
System.out.println(myList.get(0));//배열의 주소값
System.out.println(myList.get(1));//에러：ArrayIndexOutOfBoundsException
int[] array = (int[]) myList.get(0);
System.out.println(array[0]);//1
```

원시 데이터 타입 배열을 전달하면 `Arrays.asList()`가 실제로 받는 인자는 배열 안의 요소가 아니라 배열 객체 자체입니다! 이때 `List`의 유일한 요소는 그 배열이며, 위 코드의 결과가 이렇게 나오는 이유입니다.

래퍼 타입 배열을 사용하면 이 문제를 해결할 수 있습니다.

```java
Integer[] myArray = {1, 2, 3};
```

**2、컬렉션의 수정 메서드 `add()`、`remove()`、`clear()`를 사용하면 예외가 발생합니다.**

```java
List myList = Arrays.asList(1, 2, 3);
myList.add(4);//런타임 에러：UnsupportedOperationException
myList.remove(1);//런타임 에러：UnsupportedOperationException
myList.clear();//런타임 에러：UnsupportedOperationException
```

`Arrays.asList()` 메서드가 반환하는 것은 `java.util.ArrayList`가 아니라 `java.util.Arrays`의 내부 클래스입니다. 이 내부 클래스는 컬렉션의 수정 메서드를 구현하지 않았고, 즉 이 메서드들을 재정의하지 않았습니다.

```java
List myList = Arrays.asList(1, 2, 3);
System.out.println(myList.getClass());//class java.util.Arrays$ArrayList
```

아래는 `java.util.Arrays$ArrayList`의 간략한 소스 코드이며, 이 클래스가 재정의한 메서드가 무엇인지 확인할 수 있습니다.

```java
  private static class ArrayList<E> extends AbstractList<E>
        implements RandomAccess, java.io.Serializable
    {
        ...

        @Override
        public E get(int index) {
          ...
        }

        @Override
        public E set(int index, E element) {
          ...
        }

        @Override
        public int indexOf(Object o) {
          ...
        }

        @Override
        public boolean contains(Object o) {
           ...
        }

        @Override
        public void forEach(Consumer<? super E> action) {
          ...
        }

        @Override
        public void replaceAll(UnaryOperator<E> operator) {
          ...
        }

        @Override
        public void sort(Comparator<? super E> c) {
          ...
        }
    }
```

`java.util.AbstractList`의 `add/remove/clear` 메서드를 보면 왜 `UnsupportedOperationException`이 발생하는지 알 수 있습니다.

```java
public E remove(int index) {
    throw new UnsupportedOperationException();
}
public boolean add(E e) {
    add(size(), e);
    return true;
}
public void add(int index, E element) {
    throw new UnsupportedOperationException();
}

public void clear() {
    removeRange(0, size());
}
protected void removeRange(int fromIndex, int toIndex) {
    ListIterator<E> it = listIterator(fromIndex);
    for (int i=0, n=toIndex-fromIndex; i<n; i++) {
        it.next();
        it.remove();
    }
}
```

**그렇다면 배열을 `List`로 어떻게 변환할까요?**

아래 방법들이 반환하는 리스트가 반드시 수정 가능한 것은 아닙니다. 요소를 추가하거나 삭제해야 한다면 `new ArrayList<>(Arrays.asList(array))`로 가변 리스트를 만들 수 있습니다.

1、유틸리티 메서드 직접 구현

```java
//JDK1.5+
static <T> List<T> arrayToList(final T[] array) {
  final List<T> l = new ArrayList<T>(array.length);

  for (final T s : array) {
    l.add(s);
  }
  return l;
}


Integer [] myArray = { 1, 2, 3 };
System.out.println(arrayToList(myArray).getClass());//class java.util.ArrayList
```

2、가장 간단한 방법

```java
List list = new ArrayList<>(Arrays.asList("a", "b", "c"))
```

3、Java8의 `Stream` 사용(권장)

```java
Integer [] myArray = { 1, 2, 3 };
List myList = Arrays.stream(myArray).collect(Collectors.toList());
//기본 타입도 변환할 수 있음（boxed의 박싱 연산에 의존）
int [] myArray2 = { 1, 2, 3 };
List myList = Arrays.stream(myArray2).boxed().collect(Collectors.toList());
```

4、Guava 사용

불변 컬렉션에는 [`ImmutableList`](https://github.com/google/guava/blob/master/guava/src/com/google/common/collect/ImmutableList.java) 클래스와 그 [`of()`](https://github.com/google/guava/blob/master/guava/src/com/google/common/collect/ImmutableList.java#L101) 및 [`copyOf()`](https://github.com/google/guava/blob/master/guava/src/com/google/common/collect/ImmutableList.java#L225) 팩토리 메서드를 사용할 수 있습니다(인자는 null이 될 수 없음).

```java
List<String> il = ImmutableList.of("string", "elements");  // from varargs
List<String> il = ImmutableList.copyOf(aStringArray);      // from array
```

가변 컬렉션에는 [`Lists`](https://github.com/google/guava/blob/master/guava/src/com/google/common/collect/Lists.java) 클래스와 그 [`newArrayList()`](https://github.com/google/guava/blob/master/guava/src/com/google/common/collect/Lists.java#L87) 팩토리 메서드를 사용할 수 있습니다.

```java
List<String> l1 = Lists.newArrayList(anotherListOrCollection);    // from collection
List<String> l2 = Lists.newArrayList(aStringArray);               // from array
List<String> l3 = Lists.newArrayList("or", "string", "elements"); // from varargs
```

5、Apache Commons Collections 사용

```java
List<String> list = new ArrayList<String>();
CollectionUtils.addAll(list, str);
```

6、Java 9의 `List.of()` 메서드로 수정 불가능한 리스트 생성

`List.of()`가 반환하는 것은 가변 `ArrayList`가 아닙니다. `add()`, `remove()`, `set()` 같은 수정 메서드를 호출하면 모두 `UnsupportedOperationException`이 발생합니다. `Arrays.asList()`와 달리 요소 교체도 지원하지 않으며, `null` 요소를 포함할 수 없어 포함하면 생성 시 `NullPointerException`이 발생합니다.

```java
Integer[] array = {1, 2, 3};
List<Integer> list = List.of(array);
// list.add(4);    // UnsupportedOperationException 발생
// list.set(0, 4); // UnsupportedOperationException 발생
```

가변 리스트가 필요하면 `ArrayList`로 복사하면 됩니다.

```java
List<Integer> mutableList = new ArrayList<>(list);
mutableList.add(4);    // [1, 2, 3, 4]
mutableList.set(0, 5); // [5, 2, 3, 4]
```
