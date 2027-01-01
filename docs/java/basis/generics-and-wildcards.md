---
title: 제네릭&와일드카드 상세 설명
description: Java 제네릭과 와일드카드를 전체적으로 해설합니다. 타입 소거 메커니즘, 상한/하한 와일드카드 사용법, PECS 원칙 적용을 깊이 이해하고 제네릭 프로그래밍의 핵심 기법을 익힙니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 제네릭,와일드카드,타입 소거,제네릭 경계,PECS 원칙,제네릭 메서드,상한 하한 와일드카드,제네릭 인터페이스
---

## 제네릭

### 제네릭이란 무엇인가요? 어떤 역할을 하나요?

**Java 제네릭(Generics)** 은 JDK 5에서 도입된 새로운 기능입니다. 제네릭 파라미터를 사용하면 코드의 가독성과 안정성을 높일 수 있습니다. **별도로 언급하지 않는 한, 아래 동작은 Java 8을 기준으로 합니다.**

컴파일러는 제네릭 파라미터를 검사할 수 있고, 제네릭 파라미터를 통해 전달할 객체의 타입을 지정할 수 있습니다. 예를 들어 `ArrayList<Person> persons = new ArrayList<Person>()`이라는 코드는 이 `ArrayList`에 `Person` 타입의 객체만 전달할 수 있음을 나타내며, 다른 타입을 전달하면 오류가 발생합니다(JDK 7부터는 `new ArrayList<>()`로 쓸 수 있고, 컴파일러가 타입 파라미터를 추론합니다).

```java
ArrayList<E> extends AbstractList<E>
```

또한 원시(raw) `List`의 반환 타입은 `Object`여서 사용하려면 직접 타입을 변환해야 하지만, 제네릭을 사용하면 컴파일러가 자동으로 변환해 줍니다.

### 제네릭을 사용하는 방식에는 어떤 것들이 있나요?

제네릭은 보통 세 가지 방식으로 사용합니다: **제네릭 클래스**, **제네릭 인터페이스**, **제네릭 메서드**.

**1. 제네릭 클래스**:

```java
//여기서 T는 임의의 식별자로 자유롭게 써도 되며, T, E, K, V 같은 형태의 파라미터가 제네릭을 나타낼 때 흔히 쓰입니다
//제네릭 클래스를 인스턴스화할 때는 T의 구체적인 타입을 반드시 지정해야 합니다
public class Generic<T>{

    private T key;

    public Generic(T key) {
        this.key = key;
    }

    public T getKey(){
        return key;
    }
}
```

제네릭 클래스를 인스턴스화하는 방법:

```java
Generic<Integer> genericInteger = new Generic<Integer>(123456);
// JDK 7부터는 다음과 같이 쓸 수 있습니다: new Generic<>(123456)
```

**2. 제네릭 인터페이스**:

```java
public interface Generator<T> {
    public T method();
}
```

제네릭 인터페이스를 구현하면서 타입을 지정하지 않는 경우:

```java
class GeneratorImpl<T> implements Generator<T>{
    @Override
    public T method() {
        return null;
    }
}
```

제네릭 인터페이스를 구현하면서 타입을 지정하는 경우:

```java
class GeneratorImpl implements Generator<String> {
    @Override
    public String method() {
        return "hello";
    }
}
```

**3. 제네릭 메서드**:

```java
   public static < E > void printArray( E[] inputArray )
   {
         for ( E element : inputArray ){
            System.out.printf( "%s ", element );
         }
         System.out.println();
    }
```

사용 예:

```java
// 서로 다른 타입의 배열 생성: Integer, Double, Character
Integer[] intArray = { 1, 2, 3 };
String[] stringArray = { "Hello", "World" };
printArray( intArray  );
printArray( stringArray  );
```

### 프로젝트에서 제네릭은 어디에 사용되나요?

- 사용자 정의 인터페이스의 공통 반환 결과 `CommonResult<T>`는 파라미터 `T`를 통해 구체적인 반환 타입에 따라 결과의 데이터 타입을 동적으로 지정할 수 있습니다.
- `Excel` 처리 클래스 `ExcelUtil<T>`를 정의하여 `Excel` 내보내기 데이터의 타입을 동적으로 지정합니다.
- 컬렉션 유틸리티 클래스를 만들 때(`Collections`의 `sort`, `binarySearch` 메서드 참고).
- ……

### 제네릭 소거 메커니즘이란 무엇인가요? 왜 소거하나요?

**Java 제네릭은 타입 소거로 구현됩니다. 제네릭 인스턴스는 런타임에 구체적인 타입 인자를 보존하지 않지만, 클래스 파일은 여전히 `Signature` 등의 속성에 제네릭 선언 정보를 남길 수 있고, 리플렉션 API로 이를 읽을 수 있습니다.**

컴파일러는 컴파일 중에 제네릭 `T`를 `Object`로 소거하거나, `T extends xxx`를 그 한정 타입인 `xxx`로 소거합니다.

타입 소거 덕분에 제네릭 코드는 제네릭이 도입되기 전의 Java 클래스 라이브러리 및 바이너리 코드와 호환성을 유지할 수 있습니다. 컴파일러는 필요한 타입 변환과 브리지 메서드를 통해 타입 안전성과 다형성 의미를 유지합니다.

다소 추상적일 수 있으니 예를 들어 보겠습니다.

```java
List<Integer> list = new ArrayList<>();

list.add(12);
//1. 컴파일 중에 직접 추가하면 오류가 발생합니다
list.add("a");
Class<? extends List> clazz = list.getClass();
Method add = clazz.getDeclaredMethod("add", Object.class);
//2. 런타임에 리플렉션으로 추가하는 것은 가능합니다
add.invoke(list, "kl");

System.out.println(list)
```

또 다른 예를 들어 보겠습니다. 제네릭 소거 때문에 아래 메서드 오버로딩은 오류가 발생합니다.

```java
public void print(List<String> list)  { }
public void print(List<Integer> list) { }
```

![제네릭 소거의 문제](https://oss.javaguide.cn/github/javaguide/java/basis/generics-runtime-erasure.png)

이유도 간단합니다. 제네릭이 소거되면 `List<String>`과 `List<Integer>`는 컴파일 이후 모두 `List`가 되기 때문입니다.

**컴파일러가 제네릭을 소거할 거라면 왜 굳이 제네릭을 써야 할까요? Object로 대신하면 안 되나요?**

이 질문은 사실 제네릭의 역할을 돌려서 묻는 것입니다.

- 제네릭을 사용하면 컴파일 중에 타입 검사를 할 수 있습니다.

- `Object` 타입을 사용하면 강제 타입 변환을 직접 추가해야 하므로 코드 가독성이 떨어지고 오류가 날 확률이 높아집니다.

- 제네릭은 `T extends Comparable` 같은 자기 한정 타입을 사용할 수 있습니다.

### 브리지 메서드란 무엇인가요?

브리지 메서드(`Bridge Method`)는 제네릭 클래스를 상속할 때 다형성을 보장하기 위해 사용됩니다.

```java
class Node<T> {
    public T data;
    public Node(T data) { this.data = data; }
    public void setData(T data) {
        System.out.println("Node.setData");
        this.data = data;
    }
}

class MyNode extends Node<Integer> {
    public MyNode(Integer data) { super(data); }

  	// Node<T>는 제네릭 소거 후 setData(Object data)가 되는데, 하위 클래스 MyNode에는 이 메서드를 재정의한 것이 없으므로 컴파일러가 다형성을 보장하기 위해 이 브리지 메서드를 추가합니다
   	public void setData(Object data) {
        setData((Integer) data);
    }

    public void setData(Integer data) {
        System.out.println("MyNode.setData");
        super.setData(data);
    }
}
```

⚠️**주의**: 브리지 메서드는 컴파일러가 자동으로 생성하는 것이며 직접 작성하는 것이 아닙니다.

### 제네릭에는 어떤 제한이 있나요? 왜 그런가요?

제네릭의 제한은 보통 제네릭 소거 메커니즘 때문에 생깁니다. `Object`로 소거된 후에는 타입 판단을 할 수 없습니다.

- `T` 타입의 변수를 선언할 수는 있지만, `new T()`로 타입 파라미터를 직접 인스턴스화할 수는 없습니다.
- 제네릭 파라미터는 기본 타입이 될 수 없습니다. 기본 타입은 `Object`의 하위 클래스가 아니므로, 기본 타입에 대응하는 참조 타입으로 대체해야 합니다.
- 제네릭 파라미터의 배열을 인스턴스화할 수 없습니다. `Object`로 소거된 후에는 타입 판단을 할 수 없기 때문입니다.
- 제네릭 배열을 인스턴스화할 수 없습니다.
- 제네릭에서는 `instanceof`로 타입 파라미터 T를 런타임에 판단할 수 없으며, `getClass()`도 소거 후에는 서로 다른 제네릭 인자를 구분할 수 없습니다(예: `List<String>`과 `List<Integer>`는 모두 `List.class`를 얻습니다).
- 서로 다른 제네릭 인자로 같은 인터페이스를 두 번 구현할 수 없습니다. 소거 후 여러 상위 타입의 브리지 메서드가 충돌하기 때문입니다.
- 클래스의 `static` 컨텍스트에서는 그 클래스가 선언한 타입 파라미터를 참조할 수 없지만, 정적 제네릭 메서드는 자신의 타입 파라미터를 선언하고 사용할 수 있습니다.
- ……

### 다음 코드는 컴파일될까요? 이유는 무엇인가요?

```java
public final class Algorithm {
    public static <T> T max(T x, T y) {
        return x > y ? x : y;
    }
}
```

컴파일되지 않습니다. x와 y가 모두 `Object` 타입으로 소거되는데, `Object`는 `>`로 비교할 수 없기 때문입니다.

```java
public class Singleton<T> {

    public static T getInstance() {
        if (instance == null)
            instance = new Singleton<T>();

        return instance;
    }

    private static T instance = null;
}
```

컴파일되지 않습니다. 클래스의 정적 필드와 정적 메서드는 클래스가 선언한 타입 파라미터 `T`를 참조할 수 없기 때문입니다. 정적 메서드는 자신의 타입 파라미터를 선언할 수 있으며, 예를 들어 `public static <T> T getInstance()`처럼 씁니다.

## 와일드카드

### 와일드카드란 무엇인가요? 어떤 역할을 하나요?

제네릭 타입은 고정되어 있어서 일부 상황에서는 사용하기가 그다지 유연하지 않습니다. 그래서 와일드카드가 등장했습니다! 와일드카드는 타입 파라미터가 변할 수 있도록 허용하여, 제네릭이 공변(covariant)이 되지 못하는 문제를 해결합니다.

예를 들어 보겠습니다.

```java
// 타입을 Person의 하위 클래스로 제한
<? extends Person>
// 타입을 Manager의 상위 클래스로 제한
<? super Manager>
```

### 와일드카드 ?와 흔히 쓰는 제네릭 T는 어떻게 다른가요?

- `T`는 변수나 상수를 선언하는 데 사용할 수 있지만 `?`는 그럴 수 없습니다.
- `T`는 보통 제네릭 클래스나 메서드를 선언할 때 사용하고, 와일드카드 `?`는 보통 제네릭 메서드의 호출 코드와 형식 파라미터에 사용합니다.
- `T`는 컴파일 시점에 한정 타입 또는 `Object`로 소거됩니다. 와일드카드 `?`는 메서드 내부에서 컴파일러에 의해 구체적이지만 알 수 없는 어떤 타입으로 "캡처(capture)"되므로, `List<?>`에는 `null` 외의 요소를 쓸 수 없지만 제네릭 메서드와 함께 사용할 수 있습니다.

### 무한 와일드카드(unbounded wildcard)란 무엇인가요?

무한 와일드카드는 어떤 제네릭 타입 데이터든 받을 수 있으며, 구체적인 타입 파라미터에 의존하지 않는 간단한 메서드를 구현하는 데 쓰입니다. 파라미터 타입을 캡처하여 제네릭 메서드가 처리하도록 넘길 수 있습니다.

```java
void testMethod(Person<?> p) {
  // 제네릭 메서드가 알아서 처리합니다
}
```

**`List<?>`와 `List`는 차이가 있을까요?** 물론 있습니다!

- `List<?> list`는 `list`의 요소 타입이 **알 수 없지만 고정된 어떤 타입**임을 뜻합니다(즉 "어떤 타입 `T`가 존재하며 list는 `List<T>`이다"). 따라서 컴파일러는 타입 불안전을 피하기 위해 `null` 외의 어떤 요소도 추가하지 못하게 합니다.
- `List list`는 원시 타입(raw type)으로, 일부 제네릭 타입 검사를 우회하며 `List<Object>`와 같지 않습니다. 여기에 요소를 추가하면 보통 unchecked 경고가 발생하고, 타입 오류가 런타임으로 미뤄질 수 있습니다.

```java
List<?> list = new ArrayList<>();
list.add("sss");//오류 발생
List list2 = new ArrayList<>();
list2.add("sss");//경고 메시지
```

### 상한 와일드카드란 무엇인가요? 하한 와일드카드란 무엇인가요?

제네릭을 사용할 때 전달하는 제네릭 타입 인자에 상한과 하한의 제한을 둘 수도 있습니다. 예를 들면 **타입 인자로 어떤 타입의 상위 타입 또는 어떤 타입의 하위 타입만 전달할 수 있게** 하는 것입니다.

**상한 와일드카드 `extends`** 는 타입 인자가 지정한 타입 또는 그 하위 타입이어야 함을 나타냅니다.

예를 들어 보겠습니다.

```java
// Person 클래스의 하위 클래스여야 한다는 제한
<? extends Person>
```

타입 경계는 여러 개 설정할 수 있고, `T` 타입을 제한할 수도 있습니다.

```java
<T extends T1 & T2>
<T extends XXX>
```

**하한 와일드카드 `super`** 는 타입 인자가 지정한 타입 또는 그 상위 타입이어야 함을 나타냅니다.

예를 들어 보겠습니다.

```java
//  Employee 클래스의 상위 클래스여야 한다는 제한
List<? super Employee>
```

**`? extends xxx`와 `? super xxx`는 어떻게 다른가요?**

두 와일드카드는 받을 수 있는 타입 인자의 범위가 다릅니다. `List<? extends Xxx>`는 `Xxx`로 읽을 수 있지만 `null` 외에는 안전하게 쓸 수 없고, `List<? super Xxx>`는 `Xxx`와 그 하위 타입을 쓸 수 있지만 읽은 결과는 안전하게 `Object`로만 취급할 수 있습니다.

**PECS 원칙(Producer Extends, Consumer Super)** 은 요소를 제공하는 소스 리스트를 생산자로 보아 `extends`를 사용하고, 요소를 받는 대상 리스트를 소비자로 보아 `super`를 사용한다는 원칙입니다. `Collections.copy(List<? super T> dest, List<? extends T> src)`를 예로 들어, `T`가 `Number`라고 가정해 보겠습니다.

![Number를 T로 하여 Integer 리스트에서 7을 읽고 Object 리스트에 쓰는 과정](../../images/oss/github/javaguide/java/basis/pecs-producer-consumer.webp)

소스 리스트는 `List<Integer>`일 수 있고, 읽어 낸 7은 `Number`로 취급할 수 있습니다. 대상 리스트는 `List<Object>`일 수 있으며 이 값을 받을 수 있습니다. `Collections.copy`는 기존 요소를 덮어쓰므로 대상 리스트가 `set`을 지원해야 하고, `size()`가 소스 리스트의 `size()`보다 작으면 안 됩니다. 예를 들어 `new ArrayList<Object>(10)`의 초기 크기는 0이므로, 이 요소를 그대로 복사하면 `IndexOutOfBoundsException`이 발생합니다.

**`T extends xxx`와 `? extends xxx`는 또 어떻게 다른가요?**

`T extends xxx`는 상한이 있는 타입 파라미터를 선언하는 데 쓰이며 소거 후에는 `xxx`가 됩니다. `? extends xxx`는 매개변수화 타입의 와일드카드 인자로 쓰이며, 필드, 지역 변수, 메서드 파라미터, 반환 타입 등의 위치에 나타날 수 있습니다.

**`Class<?>`와 `Class`의 차이는?**

Class를 직접 사용하면 타입 경고가 발생하지만 `Class<?>`를 사용하면 발생하지 않습니다. Class는 제네릭 클래스이므로 원시 타입을 받으면 경고가 발생하기 때문입니다.

### 다음 코드는 컴파일될까요? 이유는 무엇인가요?

```java
class Shape { /* ... */ }
class Circle extends Shape { /* ... */ }
class Rectangle extends Shape { /* ... */ }

class Node<T> { /* ... */ }

Node<Circle> nc = new Node<>();
Node<Shape>  ns = nc;
```

컴파일되지 않습니다. `Node<Circle>`은 `Node<Shape>`의 하위 클래스가 아니기 때문입니다.

```java
class Shape { /* ... */ }
class Circle extends Shape { /* ... */ }
class Rectangle extends Shape { /* ... */ }

class Node<T> { /* ... */ }
class ChildNode<T> extends Node<T>{

}
ChildNode<Circle> nc = new ChildNode<>();
Node<Circle>  ns = nc;
```

컴파일됩니다. `ChildNode<Circle>`은 `Node<Circle>`의 하위 클래스입니다.

```java
public static void print(List<? extends Number> list) {
    for (Number n : list)
        System.out.print(n + " ");
    System.out.println();
}
```

컴파일됩니다. `List<? extends Number>`에서는 요소를 꺼낼 수 있지만 `add()`를 호출해 요소를 추가할 수는 없습니다.

## 참고

- Java 공식 문서: https://docs.oracle.com/javase/tutorial/java/generics/index.html
- Java 기초 한 번에 이해하는 제네릭(중국어 글): https://www.cnblogs.com/XiiX/p/14719568.html
