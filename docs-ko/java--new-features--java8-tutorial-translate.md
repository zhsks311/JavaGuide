---
title: 《Java8 가이드》 번역
description: Java 8 튜토리얼을 번역하고 정리한 문서로, Lambda, 메서드 참조, 인터페이스 기본 메서드, Stream 등의 새로운 기능과 예제 코드를 다룹니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 8,가이드,Lambda,메서드 참조,기본 메서드,Stream API,함수형 인터페이스,Date/Time API
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java8-tutorial-translate.md

#《Java8 가이드》 번역

JDK 8은 2014년 3월 18일에 릴리스된 LTS(장기 지원 버전) 버전으로, Java 역사상 가장 중요한 버전 중 하나입니다. 현재까지 장기 지원 버전은 JDK 8, JDK 11, JDK 17, JDK 21, JDK 25의 다섯 가지입니다.

JDK 8에는 중요한 새로운 기능이 많이 도입되었으며, 이 글에서는 그중 비교적 중요한 몇 가지를 골라 자세히 소개합니다.

- Lambda 표현식
- 메서드 참조
- 인터페이스 기본 메서드
- Stream API
- 함수형 인터페이스
- Optional 클래스
- Date/Time API
- 애너테이션 개선

아래 그림은 JDK 8부터 JDK 24까지 각 버전의 업데이트에 포함된 새로운 기능의 수와 릴리스 시점을 보여 줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

Java 8이 점점 더 보편화되면서 면접에서도 Java 8 관련 지식이 자주 나온다는 이야기가 많습니다. 여러분의 요청과 필요에 따라 이 부분의 지식을 정리해 보려 했습니다. 처음에는 직접 정리하려 했지만, GitHub에서 관련 저장소를 발견했습니다. 주소는 다음과 같습니다.
[https://github.com/winterbe/java8-tutorial](https://github.com/winterbe/java8-tutorial). 이 저장소는 영어로 되어 있어 제가 번역하면서 일부 내용을 추가하고 수정했으며, 아래가 본문입니다.

---

Java 8에 대한 제 소개 글을 읽어 주셔서 환영합니다. 이 튜토리얼은 모든 새로운 언어 기능을 단계별로 안내합니다. 짧은 코드 예제를 바탕으로 기본 인터페이스 메서드, lambda 표현식, 메서드 참조, 반복 가능한 애너테이션을 사용하는 방법을 배우게 됩니다. 글의 끝에 이르면 스트림, 함수형 인터페이스(Functional Interfaces), Map 클래스의 확장, 새로운 Date API 같은 최신 API 변경 사항에 익숙해질 것입니다. 지루한 장문의 설명은 없고, 주석이 달린 코드 조각만 가득합니다.

## 인터페이스의 기본 메서드(Default Methods for Interfaces)

Java 8에서는 `default` 키워드를 사용해 인터페이스에 추상적이지 않은 메서드 구현을 추가할 수 있습니다. 이 기능은 [가상 확장 메서드](http://stackoverflow.com/a/24102730)(Virtual Extension Methods)라고도 불립니다.

첫 번째 예제입니다.

```java
interface Formula{

    double calculate(int a);

    default double sqrt(int a) {
        return Math.sqrt(a);
    }

}
```

Formula 인터페이스에는 공식을 계산하는 추상 메서드 외에 기본 메서드 `sqrt`도 정의되어 있습니다. 이 인터페이스를 구현하는 클래스는 추상 메서드 `calculate`만 구현하면 됩니다. 기본 메서드 `sqrt`는 바로 사용할 수 있습니다. 물론 인터페이스로 직접 객체를 만들면서 인터페이스의 메서드를 구현하는 방식도 가능한데, 코드로 이 방식을 보여 드리겠습니다.

```java
public class Main {

  public static void main(String[] args) {
    // 익명 내부 클래스 방식으로 인터페이스에 접근
    Formula formula = new Formula() {
        @Override
        public double calculate(int a) {
            return sqrt(a * 100);
        }
    };

    System.out.println(formula.calculate(100));     // 100.0
    System.out.println(formula.sqrt(16));           // 4.0

  }

}
```

formula는 익명 객체로 구현되었습니다. 이 코드는 매우 이해하기 쉬우며, 6줄의 코드로 `sqrt(a * 100)` 계산을 구현했습니다. 다음 절에서는 Java 8에서 메서드가 하나뿐인 객체를 구현하는 더 좋고 편리한 방법을 살펴보겠습니다.

**역자 주:** 추상 클래스든 인터페이스든 익명 내부 클래스 방식으로 접근할 수 있습니다. 추상 클래스나 인터페이스로 직접 객체를 만들 수는 없습니다. 위의 익명 내부 클래스 방식으로 인터페이스에 접근하는 코드는 이렇게 이해할 수 있습니다. 내부 클래스가 인터페이스의 추상 메서드를 구현하고 내부 클래스 객체를 반환하며, 이후 인터페이스 참조가 이 객체를 가리키게 하는 것입니다.

## Lambda 표현식(Lambda expressions)

먼저 이전 버전의 Java에서는 문자열을 어떻게 정렬했는지 살펴보겠습니다.

```java
List<String> names = Arrays.asList("peter", "anna", "mike", "xenia");

Collections.sort(names, new Comparator<String>() {
    @Override
    public int compare(String a, String b) {
        return b.compareTo(a);
    }
});
```

static 메서드 `Collections.sort`에 List 객체와 지정한 순서대로 정렬할 비교자(Comparator)를 전달하기만 하면 됩니다. 보통은 익명 비교자 객체를 만들어 `sort` 메서드에 전달합니다.

Java 8에서는 이런 전통적인 익명 객체 방식을 쓸 필요가 없습니다. Java 8은 더 간결한 문법인 lambda 표현식을 제공합니다.

```java
Collections.sort(names, (String a, String b) -> {
    return b.compareTo(a);
});
```

보시다시피 코드가 더 짧아지고 가독성도 좋아졌지만, 실제로는 더 짧게 쓸 수 있습니다.

```java
Collections.sort(names, (String a, String b) -> b.compareTo(a));
```

함수 본문이 한 줄뿐이라면 중괄호 {}와 return 키워드를 생략할 수 있습니다. 하지만 더 짧게 쓸 수도 있습니다.

```java
names.sort((a, b) -> b.compareTo(a));
```

List 클래스 자체에 `sort` 메서드가 있습니다. 그리고 Java 컴파일러가 매개변수 타입을 자동으로 추론하므로 타입을 다시 쓸 필요가 없습니다. 이어서 lambda 표현식의 다른 활용법을 살펴보겠습니다.

## 함수형 인터페이스(Functional Interfaces)

**역자 주:** 원문의 이 부분 설명이 명확하지 않아 수정했습니다!

Java 언어 설계자들은 기존 함수가 Lambda를 친화적으로 지원하도록 만드는 방법을 고민하는 데 많은 노력을 기울였습니다. 최종적으로 채택한 방법은 함수형 인터페이스라는 개념을 추가하는 것이었습니다. **"함수형 인터페이스"란 추상 메서드가 단 하나만 있고, 추상적이지 않은 메서드(앞서 언급한 기본 메서드)는 여러 개 있어도 되는 인터페이스를 말합니다.** 이런 인터페이스는 lambda 표현식의 대상 타입으로 사용할 수 있습니다. `java.lang.Runnable`과 `java.util.concurrent.Callable`이 함수형 인터페이스의 가장 대표적인 두 예입니다. Java 8에는 특별한 애너테이션 `@FunctionalInterface`가 추가되었지만, 이 애너테이션은 보통 필수가 아닙니다. 인터페이스가 함수형 인터페이스의 정의를 만족하기만 하면 Java 컴파일러는 이를 lambda 표현식의 대상 타입으로 사용할 수 있습니다. 일반적으로는 인터페이스에 `@FunctionalInterface` 애너테이션을 붙여 선언하길 권장하는데, 그러면 컴파일러가 해당 인터페이스가 함수형 인터페이스 요건을 만족하지 않는다는 것을 발견했을 때 오류를 내 주기 때문입니다. 아래 그림을 참고하세요.

![@FunctionalInterface 애너테이션](https://oss.javaguide.cn/github/javaguide/java/@FunctionalInterface.png)

예제:

```java
@FunctionalInterface
public interface Converter<F, T> {
  T convert(F from);
}
```

```java
    // TODO 숫자 문자열을 정수 타입으로 변환
    Converter<String, Integer> converter = (from) -> Integer.valueOf(from);
    Integer converted = converter.convert("123");
    System.out.println(converted.getClass()); //class java.lang.Integer
```

**역자 주:** 대부분의 함수형 인터페이스는 직접 작성할 필요가 없습니다. Java 8이 이미 구현해 두었으며, 이 인터페이스들은 java.util.function 패키지에 있습니다.

## 메서드 및 생성자 참조(Method and Constructor References)

앞 절의 코드는 static 메서드 참조로도 표현할 수 있습니다.

```java
    Converter<String, Integer> converter = Integer::valueOf;
    Integer converted = converter.convert("123");
    System.out.println(converted.getClass());   //class java.lang.Integer
```

Java 8에서는 `::` 키워드로 메서드나 생성자의 참조를 전달할 수 있습니다. 위 예제는 static 메서드를 참조하는 방법을 보여 줍니다. 하지만 객체의 메서드도 참조할 수 있습니다.

```java
class Something {
    String startsWith(String s) {
        return String.valueOf(s.charAt(0));
    }
}
```

```java
Something something = new Something();
Converter<String, String> converter = something::startsWith;
String converted = converter.convert("Java");
System.out.println(converted);    // "J"
```

이제 생성자를 `::` 키워드로 어떻게 참조하는지 살펴보겠습니다. 먼저 생성자가 여러 개 있는 간단한 클래스를 정의합니다.

```java
class Person {
    String firstName;
    String lastName;

    Person() {}

    Person(String firstName, String lastName) {
        this.firstName = firstName;
        this.lastName = lastName;
    }
}
```

다음으로 Person 객체를 생성하는 객체 팩토리 인터페이스를 지정합니다.

```java
interface PersonFactory<P extends Person> {
    P create(String firstName, String lastName);
}
```

여기서는 완전한 팩토리를 직접 구현하는 대신 생성자 참조로 둘을 연결합니다.

```java
PersonFactory<Person> personFactory = Person::new;
Person person = personFactory.create("Peter", "Parker");
```

`Person::new`만 사용하면 Person 클래스 생성자의 참조를 얻을 수 있으며, Java 컴파일러가 `PersonFactory.create` 메서드의 매개변수 타입에 따라 적절한 생성자를 자동으로 선택합니다.

## Lambda 표현식 스코프(Lambda Scopes)

### 지역 변수 접근

lambda 표현식 안에서 외부의 지역 변수에 직접 접근할 수 있습니다.

```java
final int num = 1;
Converter<Integer, String> stringConverter =
        (from) -> String.valueOf(from + num);

stringConverter.convert(2);     // 3
```

하지만 익명 객체와 달리 여기서는 변수 num을 final로 선언하지 않아도 되며, 다음 코드도 똑같이 올바릅니다.

```java
int num = 1;
Converter<Integer, String> stringConverter =
        (from) -> String.valueOf(from + num);

stringConverter.convert(2);     // 3
```

다만 여기서 num은 이후 코드에서 수정될 수 없어야 합니다(즉 암묵적으로 final의 의미를 가집니다). 예를 들어 아래 코드는 컴파일되지 않습니다.

```java
int num = 1;
Converter<Integer, String> stringConverter =
        (from) -> String.valueOf(from + num);
num = 3;//lambda 표현식에서 num을 수정하려는 시도 역시 허용되지 않습니다.
```

### 필드와 static 변수 접근

지역 변수와 달리, lambda 표현식 안에서 인스턴스 필드와 static 변수는 읽기와 쓰기 접근이 모두 가능합니다. 이 동작은 익명 객체와 같습니다.

```java
class Lambda4 {
    static int outerStaticNum;
    int outerNum;

    void testScopes() {
        Converter<Integer, String> stringConverter1 = (from) -> {
            outerNum = 23;
            return String.valueOf(from);
        };

        Converter<Integer, String> stringConverter2 = (from) -> {
            outerStaticNum = 72;
            return String.valueOf(from);
        };
    }
}
```

### 인터페이스 기본 메서드 접근

첫 번째 절의 formula 예제를 기억하시나요? `Formula` 인터페이스에는 기본 메서드 `sqrt`가 정의되어 있고, 익명 객체를 포함한 각 formula 인스턴스에서 이 메서드에 접근할 수 있었습니다. 이것은 lambda 표현식에는 적용되지 않습니다.

lambda 표현식 안에서는 기본 메서드에 접근할 수 없으므로 다음 코드는 컴파일되지 않습니다.

```java
Formula formula = (a) -> sqrt(a * 100);
```

## 내장 함수형 인터페이스(Built-in Functional Interfaces)

JDK 1.8 API에는 많은 내장 함수형 인터페이스가 포함되어 있습니다. 그중 일부는 `Comparator`나 `Runnable`처럼 이전 버전의 Java에서도 흔히 보던 인터페이스이며, 이들에는 lambda 표현식에서 쓸 수 있도록 `@FunctionalInterface` 애너테이션이 추가되었습니다.

그런데 Java 8 API는 프로그래밍을 더 편리하게 해 주는 완전히 새로운 함수형 인터페이스도 많이 제공합니다. 일부 인터페이스는 [Google Guava](https://code.google.com/p/guava-libraries/) 라이브러리에서 왔습니다. 이미 익숙하더라도 이들이 lambda에서 쓰이도록 어떻게 확장되었는지 살펴볼 필요가 있습니다.

### Predicate

Predicate 인터페이스는 매개변수가 하나이고 불리언 값을 반환하는 **단언(Predicate)형** 인터페이스입니다. 이 인터페이스에는 Predicate를 조합해 더 복잡한 로직(예: AND, OR, NOT)을 만드는 여러 기본 메서드가 있습니다.

**역자 주:** Predicate 인터페이스의 소스 코드는 다음과 같습니다.

```java
package java.util.function;
import java.util.Objects;

@FunctionalInterface
public interface Predicate<T> {

    // 이 메서드는 입력 타입 하나를 받아 불리언 값을 반환합니다. 판단에 사용되는 메서드입니다.
    boolean test(T t);

    //and 메서드는 관계 연산자 "&&"와 비슷하며, 양쪽이 모두 성립해야 true를 반환합니다
    default Predicate<T> and(Predicate<? super T> other) {
        Objects.requireNonNull(other);
        return (t) -> test(t) && other.test(t);
    }
    // 관계 연산자 "!"와 비슷하며, 판단 결과를 반전시킵니다
    default Predicate<T> negate() {
        return (t) -> !test(t);
    }
    //or 메서드는 관계 연산자 "||"와 비슷하며, 양쪽 중 하나만 성립해도 true를 반환합니다
    default Predicate<T> or(Predicate<? super T> other) {
        Objects.requireNonNull(other);
        return (t) -> test(t) || other.test(t);
    }
   // 이 메서드는 Object 객체를 받아 Predicate 타입을 반환합니다. 첫 번째 test 메서드와 두 번째 test 메서드가 같은지(equal) 판단하는 데 사용합니다.
    static <T> Predicate<T> isEqual(Object targetRef) {
        return (null == targetRef)
                ? Objects::isNull
                : object -> targetRef.equals(object);
    }
```

예제:

```java
Predicate<String> predicate = (s) -> s.length() > 0;

predicate.test("foo");              // true
predicate.negate().test("foo");     // false

Predicate<Boolean> nonNull = Objects::nonNull;
Predicate<Boolean> isNull = Objects::isNull;

Predicate<String> isEmpty = String::isEmpty;
Predicate<String> isNotEmpty = isEmpty.negate();
```

### Function

Function 인터페이스는 매개변수 하나를 받아 결과를 생성합니다. 기본 메서드로 여러 함수를 서로 연결할 수 있습니다(compose, andThen).

**역자 주:** Function 인터페이스의 소스 코드는 다음과 같습니다.

```java

package java.util.function;

import java.util.Objects;

@FunctionalInterface
public interface Function<T, R> {

    //Function 객체를 입력 매개변수에 적용한 뒤 계산 결과를 반환합니다.
    R apply(T t);
    //두 Function을 결합하여, 두 Function 객체의 기능을 모두 수행하는 Function 객체를 반환합니다.
    default <V> Function<V, R> compose(Function<? super V, ? extends T> before) {
        Objects.requireNonNull(before);
        return (V v) -> apply(before.apply(v));
    }
    //
    default <V> Function<T, V> andThen(Function<? super R, ? extends V> after) {
        Objects.requireNonNull(after);
        return (T t) -> after.apply(apply(t));
    }

    static <T> Function<T, T> identity() {
        return t -> t;
    }
}
```

```java
Function<String, Integer> toInteger = Integer::valueOf;
Function<String, String> backToString = toInteger.andThen(String::valueOf);
backToString.apply("123");     // "123"
```

### Supplier

Supplier 인터페이스는 주어진 제네릭 타입의 결과를 생성합니다. Function 인터페이스와 달리 Supplier 인터페이스는 매개변수를 받지 않습니다.

```java
Supplier<Person> personSupplier = Person::new;
personSupplier.get();   // new Person
```

### Consumer

Consumer 인터페이스는 단일 입력 매개변수에 대해 수행할 동작을 나타냅니다.

```java
Consumer<Person> greeter = (p) -> System.out.println("Hello, " + p.firstName);
greeter.accept(new Person("Luke", "Skywalker"));
```

### Comparator

Comparator는 예전 Java의 고전적인 인터페이스이며, Java 8에서는 여기에 여러 기본 메서드가 추가되었습니다.

```java
Comparator<Person> comparator = (p1, p2) -> p1.firstName.compareTo(p2.firstName);

Person p1 = new Person("John", "Doe");
Person p2 = new Person("Alice", "Wonderland");

comparator.compare(p1, p2);             // > 0
comparator.reversed().compare(p1, p2);  // < 0
```

## Optional

Optional은 함수형 인터페이스가 아니라 "값이 없을 수도 있음"을 명시적으로 나타내는 컨테이너입니다. 올바르게 사용하면 수동 `null` 검사를 일부 줄일 수 있지만, 프로그램에서 `NullPointerException`이 더는 발생하지 않도록 보장하지는 않습니다. 이는 다음 절에서 중요한 개념이 되니, Optional이 어떻게 동작하는지 빠르게 살펴보겠습니다.

Optional은 `null`이 아닌 값을 가지고 있거나 비어 있는 단순한 컨테이너입니다. "결과가 존재하지 않을 수 있음"을 표현하기에 적합한 반환값 시나리오에서는 `null`로 결과 없음을 나타내는 대신 Optional을 반환할 수 있습니다.

역자 주: 예제의 각 메서드 역할은 주석으로 추가해 두었습니다.

```java
//of(): null이 아닌 값으로 Optional을 생성합니다
Optional<String> optional = Optional.of("bam");
// isPresent(): 값이 존재하면 true, 아니면 false를 반환합니다
optional.isPresent();           // true
//get(): Optional에 값이 있으면 반환하고, 없으면 NoSuchElementException을 던집니다
optional.get();                 // "bam"
//orElse(): 값이 있으면 반환하고, 없으면 지정한 다른 값을 반환합니다
optional.orElse("fallback");    // "bam"
//ifPresent(): Optional 인스턴스에 값이 있으면 consumer를 호출하고, 없으면 아무것도 하지 않습니다
optional.ifPresent((s) -> System.out.println(s.charAt(0)));     // "b"
```

추천 글: [[Java8]Optional을 올바르게 사용하는 방법](https://blog.kaaass.net/archives/764)(중국어 글)

## Streams(스트림)

`java.util.stream.Stream`은 일련의 요소에 대해 차례로 수행할 수 있는 연산 시퀀스를 나타냅니다. Stream 연산은 중간 연산과 최종 연산 두 가지로 나뉩니다. 최종 연산은 특정 타입의 계산 결과를 반환하고, 중간 연산은 Stream 자신을 반환하므로 여러 연산을 차례로 이어 붙일 수 있습니다. Stream은 컬렉션, 배열, 생성 함수 등 다양한 데이터 소스에서 만들 수 있습니다. Map 자체에는 `stream()` 메서드가 없지만 key, value, entry 뷰를 통해 스트림을 만들 수 있습니다. Stream 연산은 직렬로도, 병렬로도 실행할 수 있습니다.

먼저 Stream을 어떻게 사용하는지 살펴보겠습니다. 우선 예제 코드에서 사용할 데이터 List를 만듭니다.

```java
List<String> stringList = new ArrayList<>();
stringList.add("ddd2");
stringList.add("aaa2");
stringList.add("bbb1");
stringList.add("aaa1");
stringList.add("bbb3");
stringList.add("ccc");
stringList.add("bbb2");
stringList.add("ddd1");
```

Java 8은 컬렉션 클래스를 확장하여 Collection.stream() 또는 Collection.parallelStream()으로 Stream을 만들 수 있게 했습니다. 다음 절들에서 자주 쓰이는 Stream 연산을 자세히 설명합니다.

### Filter(필터링)

필터링은 predicate 인터페이스로 요소를 걸러 조건에 맞는 요소만 남기는 연산이며, **중간 연산**입니다. 따라서 필터링한 결과에 다른 Stream 연산(예: forEach)을 적용할 수 있습니다. forEach는 필터링된 요소에 대해 차례로 실행할 함수를 필요로 합니다. forEach는 최종 연산이므로 forEach 뒤에는 다른 Stream 연산을 실행할 수 없습니다.

```java
        // Filter(필터링) 테스트
        stringList
                .stream()
                .filter((s) -> s.startsWith("a"))
                .forEach(System.out::println);//aaa2 aaa1
```

forEach는 Lambda를 위해 설계되어 가장 간결한 스타일을 유지합니다. 게다가 Lambda 표현식 자체를 재사용할 수 있어 매우 편리합니다.

### Sorted(정렬)

정렬은 **중간 연산**이며 정렬된 Stream을 반환합니다. **사용자 정의 Comparator를 지정하지 않으면 기본 정렬이 사용됩니다.**

```java
        // Sort(정렬) 테스트
        stringList
                .stream()
                .sorted()
                .filter((s) -> s.startsWith("a"))
                .forEach(System.out::println);// aaa1 aaa2
```

주의할 점은 정렬이 정렬된 Stream을 새로 만들 뿐 원래 데이터 소스에는 영향을 주지 않는다는 것입니다. 정렬한 뒤에도 원본 데이터 stringList는 수정되지 않습니다.

```java
    System.out.println(stringList);// ddd2, aaa2, bbb1, aaa1, bbb3, ccc, bbb2, ddd1
```

### Map(매핑)

중간 연산 map은 지정한 Function 인터페이스에 따라 요소들을 차례로 다른 객체로 변환합니다.

아래 예제는 문자열을 대문자 문자열로 변환하는 모습을 보여 줍니다. map으로 객체를 다른 타입으로 변환할 수도 있으며, map이 반환하는 Stream의 타입은 map에 전달한 함수의 반환값에 따라 결정됩니다.

```java
        // Map 연산 테스트
        stringList
                .stream()
                .map(String::toUpperCase)
                .sorted((a, b) -> b.compareTo(a))
                .forEach(System.out::println);// "DDD2", "DDD1", "CCC", "BBB3", "BBB2", "BBB1", "AAA2", "AAA1"
```

### Match(매칭)

Stream은 지정한 Predicate가 Stream 전체와 일치하는지 검사할 수 있는 여러 매칭 연산을 제공합니다. 모든 매칭 연산은 **최종 연산**이며 boolean 타입의 값을 반환합니다.

```java
        // Match(매칭) 연산 테스트
        boolean anyStartsWithA =
                stringList
                        .stream()
                        .anyMatch((s) -> s.startsWith("a"));
        System.out.println(anyStartsWithA);      // true

        boolean allStartsWithA =
                stringList
                        .stream()
                        .allMatch((s) -> s.startsWith("a"));

        System.out.println(allStartsWithA);      // false

        boolean noneStartsWithZ =
                stringList
                        .stream()
                        .noneMatch((s) -> s.startsWith("z"));

        System.out.println(noneStartsWithZ);      // true
```

### Count(카운트)

카운트는 **최종 연산**이며 Stream에 있는 요소의 개수를 반환하고, **반환값 타입은 long**입니다.

```java
      //Count(카운트) 연산 테스트
        long startsWithB =
                stringList
                        .stream()
                        .filter((s) -> s.startsWith("b"))
                        .count();
        System.out.println(startsWithB);    // 3
```

### Reduce(리덕션)

이것은 **최종 연산**으로, 지정한 함수를 통해 stream의 여러 요소를 하나의 요소로 줄입니다(reduce). 리덕션 결과는 Optional 인터페이스로 표현됩니다.

```java
        //Reduce(리덕션) 연산 테스트
        Optional<String> reduced =
                stringList
                        .stream()
                        .sorted()
                        .reduce((s1, s2) -> s1 + "#" + s2);

        reduced.ifPresent(System.out::println);//aaa1#aaa2#bbb1#bbb2#bbb3#ccc#ddd1#ddd2
```

**역자 주:** 이 메서드의 주된 역할은 Stream 요소들을 조합하는 것입니다. 시작값(시드)을 제공하면 연산 규칙(BinaryOperator)에 따라 앞쪽 Stream의 첫 번째, 두 번째, n번째 요소와 차례로 조합합니다. 이런 의미에서 문자열 이어 붙이기, 숫자의 sum, min, max, average는 모두 특수한 reduce입니다. 예를 들어 Stream의 sum은 `Integer sum = integers.reduce(0, (a, b) -> a+b);`와 같습니다. 시작값이 없는 경우도 있는데, 이때는 Stream의 처음 두 요소를 조합하며 반환값은 Optional입니다.

```java
// 문자열 연결, concat = "ABCD"
String concat = Stream.of("A", "B", "C", "D").reduce("", String::concat);
// 최솟값 구하기, minValue = -3.0
double minValue = Stream.of(-1.5, 1.0, -3.0, -2.0).reduce(Double.MAX_VALUE, Double::min);
// 합계 구하기, sumValue = 10, 시작값 있음
int sumValue = Stream.of(1, 2, 3, 4).reduce(0, Integer::sum);
// 합계 구하기, sumValue = 10, 시작값 없음
sumValue = Stream.of(1, 2, 3, 4).reduce(Integer::sum).get();
// 필터링 후 문자열 연결, concat = "ace"
concat = Stream.of("a", "B", "c", "D", "e", "F").
 filter(x -> x.compareTo("Z") > 0).
 reduce("", String::concat);
```

위 코드에서 첫 번째 예제의 reduce()를 보면, 첫 번째 인자(빈 문자열)가 시작값이고 두 번째 인자(String::concat)가 BinaryOperator입니다. 이처럼 시작값이 있는 reduce()는 구체적인 객체를 반환합니다. 반면 네 번째 예제처럼 시작값이 없는 reduce()는 요소가 충분하지 않을 수 있으므로 Optional을 반환하니 이 차이에 유의하세요. 더 자세한 내용은 [IBM: Java 8의 Streams API 상세 해설](https://www.ibm.com/developerworks/cn/java/j-lo-java8streamapi/index.html)(중국어 글)을 참고하세요.

## Parallel Streams(병렬 스트림)

앞서 Stream에는 직렬과 병렬 두 가지가 있다고 언급했습니다. 직렬 Stream의 연산은 하나의 스레드에서 차례로 수행되고, 병렬 Stream은 여러 스레드에서 동시에 실행됩니다.

다음 예제는 병렬 Stream으로 성능을 높이는 방법을 보여 줍니다.

먼저 중복 요소가 없는 큰 리스트를 만듭니다.

```java
int max = 1000000;
List<String> values = new ArrayList<>(max);
for (int i = 0; i < max; i++) {
    UUID uuid = UUID.randomUUID();
    values.add(uuid.toString());
}
```

직렬과 병렬 두 방식으로 각각 정렬해 보고, 마지막에 걸린 시간을 비교합니다.

### Sequential Sort(직렬 정렬)

```java
//직렬 정렬
long t0 = System.nanoTime();
long count = Arrays.stream(list.stream().sorted().toArray()).count();
System.out.println(count);

long t1 = System.nanoTime();

long millis = TimeUnit.NANOSECONDS.toMillis(t1 - t0);
System.out.println(String.format("sequential sort took: %d ms", millis));
```

```plain
1000000
sequential sort took: 709 ms//직렬 정렬에 걸린 시간
```

### Parallel Sort(병렬 정렬)

```java
//병렬 정렬
long t0 = System.nanoTime();

long count = Arrays.stream(list.parallelStream().sorted().toArray()).count();
System.out.println(count);

long t1 = System.nanoTime();

long millis = TimeUnit.NANOSECONDS.toMillis(t1 - t0);
System.out.println(String.format("parallel sort took: %d ms", millis));

```

```java
1000000
parallel sort took: 475 ms//병렬 정렬에 걸린 시간
```

위 두 코드는 거의 같지만 병렬 버전이 약 50% 빠릅니다. 필요한 변경은 `stream()`을 `parallelStream()`으로 바꾸는 것뿐입니다.

## Maps

앞서 언급했듯이 Map 타입은 streams를 지원하지 않지만, Map은 일상적인 작업을 처리하는 데 유용한 새 메서드를 몇 가지 제공합니다. Map 인터페이스 자체에는 사용할 수 있는 `stream()` 메서드가 없지만, 키와 값에 대한 전용 스트림을 만들거나 `map.keySet().stream()`, `map.values().stream()`, `map.entrySet().stream()`을 사용할 수 있습니다.

또한 Maps는 일반적인 작업을 수행하는 다양한 새로운 유용한 메서드를 지원합니다.

```java
Map<Integer, String> map = new HashMap<>();

for (int i = 0; i < 10; i++) {
    map.putIfAbsent(i, "val" + i);
}

map.forEach((id, val) -> System.out.println(val));//val0 val1 val2 val3 val4 val5 val6 val7 val8 val9
```

`putIfAbsent`는 null 검사를 위해 추가 코드를 작성하지 않아도 되게 해 주고, `forEach`는 map의 각 요소에 대해 동작을 수행할 consumer를 받습니다.

이 예제는 함수를 사용해 map에서 값을 계산하는 방법을 보여 줍니다.

```java
map.computeIfPresent(3, (num, val) -> val + num);
map.get(3);             // val33

map.computeIfPresent(9, (num, val) -> null);
map.containsKey(9);     // false

map.computeIfAbsent(23, num -> "val" + num);
map.containsKey(23);    // true

map.computeIfAbsent(3, num -> "bam");
map.get(3);             // val33
```

다음은 Map에서 키와 값이 모두 일치하는 항목을 삭제하는 방법입니다.

```java
map.remove(3, "val3");
map.get(3);             // val33
map.remove(3, "val33");
map.get(3);             // null
```

또 하나의 유용한 메서드입니다.

```java
map.getOrDefault(42, "not found");  // not found
```

Map의 요소를 병합하는 것도 매우 쉬워졌습니다.

```java
map.merge(9, "val9", (value, newValue) -> value.concat(newValue));
map.get(9);             // val9
map.merge(9, "concat", (value, newValue) -> value.concat(newValue));
map.get(9);             // val9concat
```

Merge는 키가 존재하지 않으면 삽입하고, 존재하면 기존 키에 대응하는 값에 병합 연산을 수행한 뒤 다시 map에 삽입합니다.

## Date API(날짜 관련 API)

Java 8의 `java.time` 패키지에는 완전히 새로운 날짜 및 시간 API가 들어 있습니다. 새 Date API는 Joda-Time 라이브러리와 비슷하지만 같지는 않습니다. 다음 예제들은 이 새 API의 가장 중요한 부분을 다룹니다. 역자는 이 부분 내용을 관련 서적을 참고해 대부분 수정했습니다.

**역자 주(요약):**

- Clock 클래스는 현재 날짜와 시간에 접근하는 메서드를 제공하며, Clock은 시간대(time zone)를 인식하므로 현재 밀리초 값을 얻는 데 사용할 수 있습니다. 특정 시점은 `Instant` 클래스로도 표현할 수 있으며, `Instant` 클래스는 이전 버전의 `java.util.Date` 객체를 만드는 데도 사용할 수 있습니다.

- 새 API에서 시간대는 ZoneId로 표현합니다. 시간대는 static 메서드 of로 간편하게 얻을 수 있습니다. 추상 클래스 `ZoneId`(`java.time` 패키지)는 지역 식별자를 나타냅니다. 이 클래스에는 모든 지역 식별자를 반환하는 `getAvailableZoneIds`라는 static 메서드가 있습니다.

- JDK 1.8에는 날짜 처리 방법을 해결하기 위한 LocalDate, LocalDateTime 등의 클래스가 추가되었고, 날짜 포맷 문제를 해결하기 위한 새 클래스 DateTimeFormatter도 도입되었습니다. Date 대신 Instant를, Calendar 대신 LocalDateTime을, SimpleDateFormat 대신 DateTimeFormatter를 사용할 수 있습니다.

### Clock

Clock 클래스는 현재 날짜와 시간에 접근하는 메서드를 제공하며, Clock은 시간대(time zone)를 인식하므로 현재 밀리초 값을 얻는 데 사용할 수 있습니다. 특정 시점은 `Instant` 클래스로도 표현할 수 있으며, `Instant` 클래스는 이전 버전의 `java.util.Date` 객체를 만드는 데도 사용할 수 있습니다.

```java
Clock clock = Clock.systemDefaultZone();
long millis = clock.millis();
System.out.println(millis);//1552379579043
Instant instant = clock.instant();
System.out.println(instant);
Date legacyDate = Date.from(instant); //2019-03-12T08:46:42.588Z
System.out.println(legacyDate);//Tue Mar 12 16:32:59 CST 2019
```

### Timezones(시간대)

새 API에서 시간대는 ZoneId로 표현합니다. 시간대는 static 메서드 of로 간편하게 얻을 수 있습니다. 추상 클래스 `ZoneId`(`java.time` 패키지)는 지역 식별자를 나타냅니다. 이 클래스에는 모든 지역 식별자를 반환하는 `getAvailableZoneIds`라는 static 메서드가 있습니다.

```java
//모든 지역 식별자 출력
System.out.println(ZoneId.getAvailableZoneIds());

ZoneId zone1 = ZoneId.of("Europe/Berlin");
ZoneId zone2 = ZoneId.of("Brazil/East");
System.out.println(zone1.getRules());// ZoneRules[currentStandardOffset=+01:00]
System.out.println(zone2.getRules());// ZoneRules[currentStandardOffset=-03:00]
```

### LocalTime(로컬 시간)

LocalTime은 밤 10시나 17:30:15처럼 시간대 정보가 없는 시간을 정의합니다. 다음 예제는 앞의 코드에서 만든 시간대로 로컬 시간 두 개를 만듭니다. 그런 다음 두 시간을 비교하고, 시간과 분 단위로 두 시간의 차이를 계산합니다.

```java
LocalTime now1 = LocalTime.now(zone1);
LocalTime now2 = LocalTime.now(zone2);
System.out.println(now1.isBefore(now2));  // false

long hoursBetween = ChronoUnit.HOURS.between(now1, now2);
long minutesBetween = ChronoUnit.MINUTES.between(now1, now2);

System.out.println(hoursBetween);       // -3
System.out.println(minutesBetween);     // -239
```

LocalTime은 시간 문자열 파싱을 포함해 객체 생성을 단순화하는 여러 팩토리 메서드를 제공합니다.

```java
LocalTime late = LocalTime.of(23, 59, 59);
System.out.println(late);       // 23:59:59
DateTimeFormatter germanFormatter =
    DateTimeFormatter
        .ofLocalizedTime(FormatStyle.SHORT)
        .withLocale(Locale.GERMAN);

LocalTime leetTime = LocalTime.parse("13:37", germanFormatter);
System.out.println(leetTime);   // 13:37
```

### LocalDate(로컬 날짜)

LocalDate는 2014-03-11처럼 정확한 날짜를 나타냅니다. 이 객체의 값은 불변이며 사용법은 LocalTime과 기본적으로 같습니다. 다음 예제는 Date 객체에 일/월/년을 더하거나 빼는 방법을 보여 줍니다. 또한 이 객체들은 불변이므로 연산은 항상 새 인스턴스를 반환한다는 점에 유의하세요.

```java
LocalDate today = LocalDate.now();//현재 날짜를 가져옵니다
System.out.println("오늘 날짜: "+today);//2019-03-12
LocalDate tomorrow = today.plus(1, ChronoUnit.DAYS);
System.out.println("내일 날짜: "+tomorrow);//2019-03-13
LocalDate yesterday = tomorrow.minusDays(2);
System.out.println("어제 날짜: "+yesterday);//2019-03-11
LocalDate independenceDay = LocalDate.of(2019, Month.MARCH, 12);
DayOfWeek dayOfWeek = independenceDay.getDayOfWeek();
System.out.println("오늘은 무슨 요일인가:"+dayOfWeek);//TUESDAY
```

문자열에서 LocalDate 타입을 파싱하는 것은 LocalTime을 파싱하는 것만큼 간단합니다. 다음은 `DateTimeFormatter`로 문자열을 파싱하는 예제입니다.

```java
    String str1 = "2014==04==12 01시06분09초";
        // 파싱할 날짜·시간 문자열에 맞춰 파싱용 포매터를 정의합니다
        DateTimeFormatter fomatter1 = DateTimeFormatter
                .ofPattern("yyyy==MM==dd HH시mm분ss초");

        LocalDateTime dt1 = LocalDateTime.parse(str1, fomatter1);
        System.out.println(dt1); // 2014-04-12T01:06:09 출력

        String str2 = "2014$$$4월$$$13 20시간";
        DateTimeFormatter fomatter2 = DateTimeFormatter
                .ofPattern("yyy$$$MMM$$$dd HH시간");
        LocalDateTime dt2 = LocalDateTime.parse(str2, fomatter2);
        System.out.println(dt2); // 2014-04-13T20:00 출력

```

이번에는 `DateTimeFormatter`로 날짜를 포맷하는 예제입니다.

```java
LocalDateTime rightNow=LocalDateTime.now();
String date=DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(rightNow);
System.out.println(date);//2019-03-12T16:26:48.29
DateTimeFormatter formatter=DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
System.out.println(formatter.format(rightNow));//2019-03-12 16:26:48
```

**🐛 수정(참고: [issue#1157](https://github.com/Snailclimb/JavaGuide/issues/1157))**: 연도를 `YYYY`로 표시하면 현재 시간이 속한 주(week)의 연도가 표시되어, 해를 넘기는 주에서 문제가 생깁니다. 일반적으로는 정확한 연도를 표시하기 위해 `yyyy`를 사용합니다.

해를 넘기면서 날짜가 잘못 표시되는 예제:

```java
LocalDateTime rightNow = LocalDateTime.of(2020, 12, 31, 12, 0, 0);
String date= DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(rightNow);
// 2020-12-31T12:00:00
System.out.println(date);
DateTimeFormatter formatterOfYYYY = DateTimeFormatter.ofPattern("YYYY-MM-dd HH:mm:ss");
// 2021-12-31 12:00:00
System.out.println(formatterOfYYYY.format(rightNow));

DateTimeFormatter formatterOfYyyy = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
// 2020-12-31 12:00:00
System.out.println(formatterOfYyyy.format(rightNow));
```

아래 그림에서 구체적인 오류를 더 선명하게 볼 수 있으며, IDEA도 `YYYY`보다 `yyyy`를 사용하라고 똑똑하게 안내해 줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/2021042717491413.png)

### LocalDateTime(로컬 날짜시간)

LocalDateTime은 시간과 날짜를 함께 나타내며, 앞의 두 절의 내용을 하나의 객체로 합친 것과 같습니다. LocalDateTime은 LocalTime, LocalDate와 마찬가지로 불변입니다. LocalDateTime은 구체적인 필드에 접근할 수 있는 몇 가지 메서드를 제공합니다.

```java
LocalDateTime sylvester = LocalDateTime.of(2014, Month.DECEMBER, 31, 23, 59, 59);

DayOfWeek dayOfWeek = sylvester.getDayOfWeek();
System.out.println(dayOfWeek);      // WEDNESDAY

Month month = sylvester.getMonth();
System.out.println(month);          // DECEMBER

long minuteOfDay = sylvester.getLong(ChronoField.MINUTE_OF_DAY);
System.out.println(minuteOfDay);    // 1439
```

시간대 정보만 덧붙이면 시점을 나타내는 Instant 객체로 변환할 수 있으며, Instant 시점 객체는 예전 방식의 `java.util.Date`로 쉽게 변환할 수 있습니다.

```java
Instant instant = sylvester
        .atZone(ZoneId.systemDefault())
        .toInstant();

Date legacyDate = Date.from(instant);
System.out.println(legacyDate);     // Wed Dec 31 23:59:59 CET 2014
```

LocalDateTime을 포맷하는 것은 시간과 날짜를 포맷하는 것과 같으며, 미리 정의된 형식 외에 직접 형식을 정의할 수도 있습니다.

```java
DateTimeFormatter formatter =
    DateTimeFormatter
        .ofPattern("MMM dd, yyyy - HH:mm");
LocalDateTime parsed = LocalDateTime.parse("Nov 03, 2014 - 07:13", formatter);
String string = formatter.format(parsed);
System.out.println(string);     // Nov 03, 2014 - 07:13
```

java.text.NumberFormat과 달리 새 DateTimeFormatter는 불변이므로 스레드에 안전합니다(Thread-safe).
날짜와 시간 형식에 대한 자세한 내용은 [여기](https://docs.oracle.com/javase/8/docs/api/java/time/format/DateTimeFormatter.html)에 있습니다.

## Annotations(애너테이션)

Java 8에서는 다중 애너테이션을 지원합니다. 어떤 의미인지 예제로 이해해 보겠습니다.
먼저 구체적인 Hint 애너테이션 여러 개를 담는 래퍼 애너테이션 Hints를 정의합니다.

```java
@Retention(RetentionPolicy.RUNTIME)
@interface Hints {
    Hint[] value();
}
@Repeatable(Hints.class)
@interface Hint {
    String value();
}
```

Java 8에서는 같은 타입의 애너테이션을 여러 번 사용할 수 있으며, 해당 애너테이션에 `@Repeatable`만 붙이면 됩니다.

예 1: 래퍼 클래스를 컨테이너로 사용해 여러 애너테이션 저장(기존 방식)

```java
@Hints({@Hint("hint1"), @Hint("hint2")})
class Person {}
```

예 2: 다중 애너테이션 사용(새 방식)

```java
@Hint("hint1")
@Hint("hint2")
class Person {}
```

두 번째 예제에서는 java 컴파일러가 @Hints 애너테이션을 암묵적으로 정의해 줍니다. 이를 알아 두면 리플렉션으로 이 정보를 가져올 때 도움이 됩니다.

```java
Hint hint = Person.class.getAnnotation(Hint.class);
System.out.println(hint);                   // null
Hints hints1 = Person.class.getAnnotation(Hints.class);
System.out.println(hints1.value().length);  // 2

Hint[] hints2 = Person.class.getAnnotationsByType(Hint.class);
System.out.println(hints2.length);          // 2
```

`Person` 클래스에 `@Hints` 애너테이션을 정의하지 않았더라도 `getAnnotation(Hints.class)`로 `@Hints` 애너테이션을 가져올 수 있고, 더 편리한 방법으로 `getAnnotationsByType`을 쓰면 모든 `@Hint` 애너테이션을 바로 가져올 수 있습니다.
또한 Java 8의 애너테이션은 두 가지 새로운 target에도 사용할 수 있게 되었습니다.

```java
@Target({ElementType.TYPE_PARAMETER, ElementType.TYPE_USE})
@interface MyAnnotation {}
```

## Where to go from here?

Java 8의 새로운 기능에 대한 설명은 여기까지입니다. 아직 발굴해야 할 기능이 분명 더 있을 것입니다. JDK 1.8에는 `Arrays.parallelSort`, `StampedLock`, `CompletableFuture` 등 유용한 것이 아주 많습니다.
