---
title: Java8 새로운 기능 실전
description: Lambda, Stream, Optional, 날짜/시간 API, 인터페이스 기본 메서드 등 Java 8의 핵심 새 기능을 실전 예제로 설명합니다.
category: Java
tag:
  - Java새로운기능
head:
  - - meta
    - name: keywords
      content: Java 8,Lambda,Stream API,Optional,Date/Time API,기본 메서드,함수형 인터페이스
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java8-common-new-features.md

> 이 글은 [cowbi](https://github.com/cowbi)님의 기고입니다~

<!-- markdownlint-disable MD024 -->

JDK 8은 2014년 3월 18일에 출시된 LTS(장기 지원) 버전이며, Java 생태계에서 오랫동안 널리 사용된 버전 중 하나입니다. Oracle이 현재 나열한 LTS 버전은 JDK 8, JDK 11, JDK 17, JDK 21, JDK 25입니다.

JDK 8에는 중요한 새 기능이 많이 도입되었으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- Lambda 표현식
- Stream API
- Optional 클래스
- Date-Time API
- 인터페이스 기본 메서드
- 함수형 인터페이스

아래 그림은 JDK 8부터 JDK 24까지 각 버전의 업데이트에 포함된 새로운 기능 수와 출시 시점을 보여줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

Oracle은 2014년에 Java 8(JDK 1.8)을 출시했고, 이후 Java 생태계에서 오랫동안 폭넓게 사용되어 왔습니다. 하지만 많은 개발자가 일부 새 기능을 아직 충분히 알지 못합니다. 저처럼 Java 8 이전 버전에 익숙해진 개발자는 특히 그렇습니다.

흐름에서 너무 뒤처지지 않으려면 이런 새 기능들을 한 번 정리해 둘 필요가 있습니다. Java 8은 JDK 7보다 변화, 혹은 최적화된 부분이 많습니다. 예를 들어 interface 안에 static 메서드를 둘 수 있고 메서드 본문도 가질 수 있다는 점은 기존의 상식을 뒤집었습니다. `java.util.HashMap` 자료구조에는 레드-블랙 트리가 추가되었고, 누구나 아는 Lambda 표현식도 있습니다. 이 글에서 모든 새 기능을 하나하나 소개할 수는 없어서, 비교적 자주 쓰이는 새 기능만 골라 자세히 설명합니다. 더 많은 내용은 [Java 8 새 기능에 관한 공식 사이트 소개](https://www.oracle.com/java/technologies/javase/8-whats-new.html)를 참고하세요.

## Interface

interface의 설계 의도는 추상화 지향과 확장성 향상이었습니다. 여기에는 약간의 아쉬움이 남아 있었는데, Interface를 수정하면 그것을 구현하는 클래스도 함께 수정해야 한다는 점입니다.

인터페이스 수정이 기존 구현과 호환되지 않는 문제를 해결하기 위해, 새로운 interface의 메서드에는 `default` 또는 `static`을 붙일 수 있게 되었습니다. 이렇게 하면 메서드 본문을 가질 수 있고, 구현 클래스가 이 메서드를 반드시 오버라이드할 필요도 없습니다.

하나의 interface 안에 이 두 수정자가 붙은 메서드를 여러 개 둘 수 있으며, 두 수정자의 차이는 주로 일반 메서드와 static 메서드의 차이입니다.

1. `default`가 붙은 메서드는 일반 인스턴스 메서드로, `this`로 호출할 수 있고 하위 클래스가 상속하거나 오버라이드할 수 있습니다.
2. `static`이 붙은 메서드는 사용법이 일반 클래스의 static 메서드와 같습니다. 하지만 하위 클래스가 상속할 수 없고, `Interface` 이름으로만 호출할 수 있습니다.

실제 예제를 살펴보겠습니다.

```java
public interface InterfaceNew {
    static void sm() {
        System.out.println("interface가 제공하는 방식으로 구현");
    }
    static void sm2() {
        System.out.println("interface가 제공하는 방식으로 구현");
    }

    default void def() {
        System.out.println("interface default 메서드");
    }
    default void def2() {
        System.out.println("interface default2 메서드");
    }
    //구현 클래스가 반드시 오버라이드해야 함
    void f();
}

public interface InterfaceNew1 {
    default void def() {
        System.out.println("InterfaceNew1 default 메서드");
    }
}
```

어떤 클래스가 `InterfaceNew` 인터페이스와 `InterfaceNew1` 인터페이스를 모두 구현하고, 두 인터페이스에 모두 `def()`가 있으며, 두 인터페이스 사이에 상속 관계가 없다면 이때는 반드시 `def()`를 오버라이드해야 합니다. 그렇지 않으면 컴파일할 때 오류가 발생합니다.

```java
public class InterfaceNewImpl implements InterfaceNew , InterfaceNew1{
    public static void main(String[] args) {
        InterfaceNewImpl interfaceNew = new InterfaceNewImpl();
        interfaceNew.def();
    }

    @Override
    public void def() {
        InterfaceNew1.super.def();
    }

    @Override
    public void f() {
    }
}
```

**Java 8에서 인터페이스와 추상 클래스는 무엇이 다를까요?**

많은 분이 "interface도 자체 메서드 구현을 가질 수 있다면 abstract class와 별 차이가 없어 보인다"고 생각합니다.

하지만 여전히 차이가 있습니다.

1. interface와 class의 차이는 당연한 소리 같지만, 주로 다음과 같습니다.

   - 인터페이스는 다중 구현이 가능하고, 클래스는 단일 상속만 가능합니다.
   - 인터페이스에서 메서드 본문이 없는 인스턴스 메서드는 암묵적으로 `public abstract`이고, 필드는 암묵적으로 `public static final`입니다. 그 밖에 인터페이스는 `default`, `static` 등의 메서드도 선언할 수 있습니다. abstract class의 멤버에는 더 다양한 수정자를 사용할 수 있습니다.

2. interface의 메서드는 확장 플러그인에 가깝습니다. 반면 abstract class의 메서드는 상속받기 위한 것입니다.

앞에서 말했듯이 interface에 `default`와 `static` 메서드가 추가된 것은 인터페이스 수정이 기존 구현과 호환되지 않는 문제를 해결하기 위해서이지, `abstract class`를 대체하기 위해서가 아닙니다. 사용할 때도 abstract class를 써야 할 곳에는 여전히 abstract class를 써야 하며, interface의 새 기능 때문에 abstract class를 바꾸지 마세요.

**인터페이스는 언제나 클래스와 다르다는 것을 기억하세요.**

## functional interface 함수형 인터페이스

**정의**: SAM 인터페이스, 즉 Single Abstract Method interfaces라고도 하며, 추상 메서드가 정확히 하나만 있고 추상이 아닌 메서드는 여러 개 있어도 되는 인터페이스입니다.

Java 8에는 함수형 인터페이스를 모아 둔 전용 패키지 `java.util.function`이 있으며, 이 패키지의 모든 인터페이스에는 `@FunctionalInterface` 애노테이션이 붙어 있어 함수형 프로그래밍을 지원합니다.

다른 패키지에도 함수형 인터페이스가 있으며, 그중 일부는 `@FunctionalInterface` 애노테이션이 없습니다. 하지만 함수형 인터페이스의 정의에 부합하기만 하면 `@FunctionalInterface` 애노테이션 유무와 관계없이 함수형 인터페이스입니다. 이 애노테이션은 컴파일 시점에 정의를 강제로 지키게 하는 역할만 합니다. 함수형 인터페이스는 Lambda 표현식에서 폭넓게 활용됩니다.

## Lambda 표현식

이제 누구나 아는 Lambda 표현식을 이야기해 보겠습니다. Java 8 출시를 이끈 가장 중요한 새 기능이며, 제네릭(`Generics`)과 애노테이션(`Annotation`) 이래 가장 큰 변화입니다.

Lambda 표현식을 사용하면 코드가 더 간결하고 압축적으로 바뀌며, Java도 간단한 *함수형 프로그래밍*을 지원할 수 있게 됩니다.

> Lambda 표현식은 익명 함수이며, Java 8에서는 함수를 메서드의 인자로 전달할 수 있습니다.

### 문법 형식

```java
(parameters) -> expression 또는
(parameters) ->{ statements; }
```

### Lambda 실전

자주 쓰는 예제로 Lambda가 가져다주는 편리함을 느껴 봅시다.

#### 익명 내부 클래스 대체

과거에는 메서드에 동적인 인자를 전달하는 유일한 방법이 내부 클래스를 사용하는 것이었습니다. 예를 들면 다음과 같습니다.

**1.`Runnable` 인터페이스**

```java
new Thread(new Runnable() {
            @Override
            public void run() {
                System.out.println("The runable now is using!");
            }
}).start();
//lambda 사용
new Thread(() -> System.out.println("It's a lambda function!")).start();
```

**2.`Comparator` 인터페이스**

```java
List<Integer> strings = Arrays.asList(1, 2, 3);

Collections.sort(strings, new Comparator<Integer>() {
@Override
public int compare(Integer o1, Integer o2) {
    return Integer.compare(o1, o2);}
});

//Lambda
Collections.sort(strings, (Integer o1, Integer o2) -> Integer.compare(o1, o2));
//풀어서 쓰면
Comparator<Integer> comparator = (Integer o1, Integer o2) -> Integer.compare(o1, o2);
Collections.sort(strings, comparator);
```

**3.`Listener` 인터페이스**

```java
JButton button = new JButton();
button.addItemListener(new ItemListener() {
@Override
public void itemStateChanged(ItemEvent e) {
   e.getItem();
}
});
//lambda
button.addItemListener(e -> e.getItem());
```

**4.사용자 정의 인터페이스**

위의 3가지 예제는 개발하면서 가장 흔히 접하는 것들로, 여기서도 Lambda가 가져다주는 편리함과 깔끔함을 느낄 수 있습니다. 실제로 사용되는 코드만 남기고 쓸데없는 코드는 모두 생략합니다. 그렇다면 인터페이스에 어떤 요구 사항이 있을까요? 이 익명 내부 클래스들은 인터페이스의 메서드 하나만 오버라이드했고, 오버라이드해야 할 메서드도 하나뿐이었습니다. 이것이 앞에서 말한 **함수형 인터페이스**입니다. 즉 메서드의 인자가 함수형 인터페이스이기만 하면 Lambda 표현식을 사용할 수 있습니다.

```java
@FunctionalInterface
public interface Comparator<T>{
    int compare(T o1, T o2);
}

@FunctionalInterface
public interface Runnable{
    void run();
}
```

함수형 인터페이스를 직접 정의해 봅시다.

```java
@FunctionalInterface
public interface LambdaInterface {
 void f();
}
//사용
public class LambdaClass {
    public static void forEg() {
        lambdaInterfaceDemo(()-> System.out.println("사용자 정의 함수형 인터페이스"));
    }
    //함수형 인터페이스 매개변수
    static void lambdaInterfaceDemo(LambdaInterface i){
        i.f();
    }
}
```

#### 컬렉션 순회

```java
void lamndaFor() {
        List<String> strings = Arrays.asList("1", "2", "3");
        //기존 foreach
        for (String s : strings) {
            System.out.println(s);
        }
        //Lambda foreach
        strings.forEach((s) -> System.out.println(s));
        //or
        strings.forEach(System.out::println);
     //map
        Map<Integer, String> map = new HashMap<>();
        map.forEach((k,v)->System.out.println(v));
}
```

#### 메서드 참조

Java 8에서는 `::` 키워드로 메서드나 생성자 참조를 전달할 수 있습니다. 어떤 경우든 표현식이 반환하는 타입은 functional-interface여야 합니다.

```java
public class LambdaClassSuper {
    LambdaInterface sf(){
        return null;
    }
}

public class LambdaClass extends LambdaClassSuper {
    public static LambdaInterface staticF() {
        return null;
    }

    public LambdaInterface f() {
        return null;
    }

    void show() {
        //1.static 메서드 호출, 반환 타입은 반드시 functional-interface여야 함
        LambdaInterface t = LambdaClass::staticF;

        //2.인스턴스 메서드 호출
        LambdaClass lambdaClass = new LambdaClass();
        LambdaInterface lambdaInterface = lambdaClass::f;

        //3.상위 클래스의 메서드 호출
        LambdaInterface superf = super::sf;

        //4. 생성자 호출
        LambdaInterface tt = LambdaClassSuper::new;
    }
}
```

#### 변수 접근

```java
int i = 0;
Collections.sort(strings, (Integer o1, Integer o2) -> o1 - i);
//i =3;
```

lambda 표현식은 외부 지역 변수를 참조할 수 있지만, 그 변수는 `final`이거나 effectively final(초기화 이후 다시 대입하지 않음)이어야 합니다. 컴파일러가 변수에 `final` 수정자를 자동으로 추가해 주지는 않습니다.

## Stream

Java에는 `java.util.stream` 패키지가 새로 추가되었으며, 기존의 스트림과 크게 다르지 않습니다. 예전에 가장 많이 접한 것은 `java.io.FileInputStream` 같은 리소스 스트림으로, 스트림을 통해 파일을 한 곳에서 다른 곳으로 입력합니다. 이는 내용을 옮기는 역할만 할 뿐 파일 내용에 어떤 *CRUD*도 수행하지 않습니다.

`Stream`도 데이터를 저장하지 않습니다. 다른 점은 컬렉션 데이터를 검색(Retrieve)하고 논리적으로 처리할 수 있다는 것으로, 필터링, 정렬, 통계, 개수 세기 등이 포함됩니다. SQL 문이라고 생각하면 됩니다.

원본 데이터는 `Collection`, `Array` 등이 될 수 있습니다. 메서드의 인자가 모두 함수형 인터페이스 타입이므로 보통 Lambda와 함께 사용합니다.

### 스트림 유형

1. stream 직렬 스트림
2. parallelStream 병렬 스트림, 멀티스레드로 실행 가능

### 주요 메서드

이제 `java.util.stream.Stream`의 주요 메서드를 살펴보겠습니다.

```java
/**
* 직렬 스트림을 반환
*/
default Stream<E> stream()

/**
* 병렬 스트림을 반환
*/
default Stream<E> parallelStream()

/**
* T의 스트림을 반환
*/
public static<T> Stream<T> of(T t)

/**
* 요소가 지정한 값들인 순차 스트림을 반환합니다.
*/
public static<T> Stream<T> of(T... values) {
    return Arrays.stream(values);
}


/**
* 필터링. 주어진 predicate와 일치하는 이 스트림의 요소로 구성된 스트림을 반환
*/
Stream<T> filter(Predicate<? super T> predicate);

/**
* 이 스트림의 모든 요소가 제공된 predicate와 일치하는지 여부
*/
boolean allMatch(Predicate<? super T> predicate)

/**
* 이 스트림의 요소 중 제공된 predicate와 일치하는 것이 있는지 여부
*/
boolean anyMatch(Predicate<? super T> predicate);

/**
* Stream의 빌더를 반환합니다.
*/
public static<T> Builder<T> builder();

/**
* Collector를 사용해 이 스트림의 요소를 리듀스(reduce)
*/
<R, A> R collect(Collector<? super T, A, R> collector);

/**
 * 이 스트림의 요소 수를 반환합니다.
*/
long count();

/**
* 이 스트림에서 (Object.equals(Object) 기준으로) 서로 다른 요소로 구성된 스트림을 반환합니다.
*/
Stream<T> distinct();

/**
 * 순회
*/
void forEach(Consumer<? super T> action);

/**
* 지정한 개수의 스트림을 가져오는 데 사용하며, 잘라낸 길이는 maxSize를 넘을 수 없습니다.
*/
Stream<T> limit(long maxSize);

/**
* 각 요소를 대응하는 결과로 매핑하는 데 사용
*/
<R> Stream<R> map(Function<? super T, ? extends R> mapper);

/**
* 제공된 Comparator에 따라 정렬합니다.
*/
Stream<T> sorted(Comparator<? super T> comparator);

/**
* 이 스트림의 처음 n개 요소를 버리고, 나머지 요소로 구성된 새 스트림을 반환합니다.
*/
Stream<T> skip(long n);

/**
* 이 스트림의 요소를 담은 배열을 반환합니다.
*/
Object[] toArray();

/**
* 제공된 generator 함수를 사용해, 반환되는 배열과 분할 실행 또는 크기 조정에 필요할 수 있는 다른 배열을 할당하면서 이 스트림의 요소를 담은 배열을 반환합니다.
*/
<A> A[] toArray(IntFunction<A[]> generator);

/**
* 스트림 합치기
*/
public static <T> Stream<T> concat(Stream<? extends T> a, Stream<? extends T> b)
```

### 실전

이 글에서는 `Stream`의 대표적인 메서드 사용법만 나열합니다. 더 많은 사용법은 API 문서를 참고하세요.

```java
@Test
public void test() {
  List<String> strings = Arrays.asList("abc", "def", "gkh", "abc");
    //조건에 맞는 stream을 반환
    Stream<String> stringStream = strings.stream().filter(s -> "abc".equals(s));
    //조건에 맞는 스트림의 요소 수를 계산
    long count = stringStream.count();

    //forEach 순회 -> 요소 출력
    strings.stream().forEach(System.out::println);

    //limit 요소 1개짜리 stream을 가져옴
    Stream<String> limit = strings.stream().limit(1);
    //toArray 이 limitStream 안에 무엇이 있는지 보고 싶을 때, 예를 들어 String[]으로 변환하거나 반복문으로 순회
    String[] array = limit.toArray(String[]::new);

    //map 각 요소에 연산을 수행하고 새 스트림을 반환
    Stream<String> map = strings.stream().map(s -> s + "22");

    //sorted 정렬 후 출력
    strings.stream().sorted().forEach(System.out::println);

    //Collectors collect abc를 컨테이너에 담기
    List<String> collect = strings.stream().filter(string -> "abc".equals(string)).collect(Collectors.toList());
    //list를 string으로 변환, 각 요소를 쉼표로 구분
    String mergedString = strings.stream().filter(string -> !string.isEmpty()).collect(Collectors.joining(","));

    //배열에 대한 통계, 예를 들어 다음과 같이 사용
    List<Integer> number = Arrays.asList(1, 2, 5, 4);

    IntSummaryStatistics statistics = number.stream().mapToInt((x) -> x).summaryStatistics();
    System.out.println("리스트에서 가장 큰 수 : "+statistics.getMax());
    System.out.println("리스트에서 가장 작은 수 : "+statistics.getMin());
    System.out.println("평균 : "+statistics.getAverage());
    System.out.println("모든 수의 합 : "+statistics.getSum());

    //concat 스트림 합치기
    List<String> strings2 = Arrays.asList("xyz", "jqx");
    Stream.concat(strings2.stream(),strings.stream()).count();

    //주의: 하나의 Stream은 한 번만 사용할 수 있으며, 중간에 끊으면 오류가 발생합니다.
    Stream stream = strings.stream();
    //첫 번째 사용
    stream.limit(2);
    //두 번째 사용
    stream.forEach(System.out::println);
    //오류 java.lang.IllegalStateException: stream has already been operated upon or closed

    //같은 파이프라인 안에서는 연속해서 호출할 수 있음
    strings.stream().limit(2).forEach(System.out::println);
}
```

### 지연 실행

`Stream`을 반환하는 메서드를 실행할 때는 바로 실행되지 않고, `Stream`이 아닌 값을 반환하는 메서드가 호출된 뒤에야 실행됩니다. `Stream`을 얻었다고 해서 바로 쓸 수는 없고, 일반적인 타입으로 처리해야 하기 때문입니다. 여기서 `Stream`은 바이너리 스트림(완전히 다른 두 가지)처럼 생각하면 됩니다. 얻어도 읽어 낼 수 없습니다.

아래에서 `filter` 메서드를 분해해서 살펴보겠습니다.

```java
@Test
public void laziness(){
  List<String> strings = Arrays.asList("abc", "def", "gkh", "abc");
  Stream<Integer> stream = strings.stream().filter(new Predicate() {
      @Override
      public boolean test(Object o) {
        System.out.println("Predicate.test 실행");
        return true;
        }
      });

   System.out.println("count 실행");
   stream.count();
}
/*-------실행 결과--------*/
count 실행
Predicate.test 실행
Predicate.test 실행
Predicate.test 실행
Predicate.test 실행
```

실행 순서대로라면 먼저 "`Predicate.test` 실행"이 4번 출력된 다음 "`count` 실행"이 출력되어야 합니다. 하지만 실제 결과는 정반대입니다. 이는 filter 안의 메서드가 바로 실행되지 않고, `count()` 메서드가 호출된 뒤에야 실행된다는 것을 보여 줍니다.

위는 모두 직렬 `Stream`의 예제입니다. 병렬 `parallelStream`은 사용 방법이 직렬과 같습니다. 주요 차이는 `parallelStream`이 멀티스레드로 실행될 수 있다는 점이며, ForkJoin 프레임워크를 기반으로 구현되어 있습니다. 시간이 있을 때 `ForkJoin` 프레임워크와 `ForkJoinPool`을 알아 두면 좋습니다. 여기서는 스레드 풀로 구현된다고 간단히 이해하면 되며, 그렇기 때문에 스레드 안전성, 스레드 소모 같은 문제가 따라옵니다. 아래 코드로 병렬 스트림의 멀티스레드 실행을 체험해 봅시다.

```java
@Test
public void parallelStreamTest(){
   List<Integer> numbers = Arrays.asList(1, 2, 5, 4);
   numbers.parallelStream() .forEach(num->System.out.println(Thread.currentThread().getName()+">>"+num));
}
//실행 결과
main>>5
ForkJoinPool.commonPool-worker-2>>4
ForkJoinPool.commonPool-worker-11>>1
ForkJoinPool.commonPool-worker-9>>2
```

결과에서 for-each가 멀티스레드를 사용했음을 볼 수 있습니다.

### 정리

소스 코드와 예제에서 stream의 특징을 몇 가지 정리할 수 있습니다.

1. 간단한 체이닝 방식 프로그래밍 덕분에, 순회 처리한 데이터를 편리하게 다시 가공할 수 있습니다.
2. 메서드 인자가 모두 함수형 인터페이스 타입입니다.
3. 하나의 Stream은 한 번만 연산할 수 있으며, 연산이 끝나면 닫힙니다. 이 stream을 계속 사용하면 오류가 발생합니다.
4. Stream은 데이터를 저장하지 않으며 데이터 소스를 변경하지 않습니다.

## Optional

[알리바바 개발 매뉴얼의 Optional 소개](https://share.weiyun.com/ThuqEbD5)에는 다음과 같이 쓰여 있습니다.

> NPE를 방지하는 것은 프로그래머의 기본 소양입니다. NPE가 발생하는 상황에 주의하세요.
>
> 1) 반환 타입이 기본 데이터 타입인데 래퍼 타입의 객체를 return하면, 자동 언박싱 과정에서 NPE가 발생할 수 있습니다.
>
> 나쁜 예: public int f() { return Integer 객체}, null이면 자동 언박싱에서 NPE를 던집니다.
>
> 2) 데이터베이스 조회 결과가 null일 수 있습니다.
>
> 3) 컬렉션이 isNotEmpty이더라도, 꺼낸 요소는 null일 수 있습니다.
>
> 4) 원격 호출이 반환한 객체는 항상 null 검사를 해서 NPE를 방지해야 합니다.
>
> 5) Session에서 가져온 데이터는 NPE 검사를 하여 널 포인터를 피하는 것이 좋습니다.
>
> 6) 연쇄 호출 obj.getA().getB().getC()처럼 이어지는 호출은 NPE가 발생하기 쉽습니다.
>
> 좋은 예: JDK8의 Optional 클래스를 사용하여 NPE 문제를 방지합니다.

여기서는 `Optional`을 사용해 "결과가 없을 수 있음"을 명시적으로 표현하여 일부 NPE(`java.lang.NullPointerException`) 위험을 줄이는 것을 권장합니다. Optional은 `null`이 아닌 값을 하나 가지고 있거나 비어 있으며, 내부에 `null`을 저장하지 않습니다. 소스 코드를 따라가며 `Optional`의 베일을 한 겹씩 벗겨 봅시다.

`Zoo` 클래스가 있고 그 안에 `Dog` 속성이 있으며, `Dog`의 `age`를 가져와야 한다고 가정합니다.

```java
class Zoo {
   private Dog dog;
}

class Dog {
   private int age;
}
```

NPE를 해결하는 전통적인 방법은 다음과 같습니다.

```java
Zoo zoo = getZoo();
if(zoo != null){
   Dog dog = zoo.getDog();
   if(dog != null){
      int age = dog.getAge();
      System.out.println(age);
   }
}
```

객체가 null이 아닌지 층층이 확인하는 이 방식이 투박하고 우아하지 않다고 하는 사람도 있지만, 저는 그렇게 생각하지 않습니다. 오히려 깔끔하고 읽기 쉽고 이해하기 쉽다고 생각합니다. 여러분은 어떻게 생각하나요?

`Optional`로는 이렇게 구현합니다.

```java
Optional.ofNullable(zoo).map(o -> o.getDog()).map(d -> d.getAge()).ifPresent(age ->
    System.out.println(age)
);
```

훨씬 간결해지지 않았나요?

### Optional을 생성하는 방법

위 예제의 `Optional.ofNullable`은 Optional을 생성하는 방법 중 하나입니다. 먼저 그 의미와, Optional을 생성하는 다른 메서드들의 소스 코드를 살펴봅시다.

```java
/**
* Common instance for {@code empty()}. 전역 EMPTY 객체
*/
private static final Optional<?> EMPTY = new Optional<>();

/**
* Optional이 관리하는 값
*/
private final T value;

/**
* value가 null이면 EMPTY를 반환하고, 아니면 of(T)를 반환
*/
public static <T> Optional<T> ofNullable(T value) {
   return value == null ? empty() : of(value);
}
/**
* EMPTY 객체를 반환
*/
public static<T> Optional<T> empty() {
   Optional<T> t = (Optional<T>) EMPTY;
   return t;
}
/**
* Optional 객체를 반환
*/
public static <T> Optional<T> of(T value) {
    return new Optional<>(value);
}
/**
* private 생성자, value에 값을 대입
*/
private Optional(T value) {
  this.value = Objects.requireNonNull(value);
}
/**
* 따라서 of(T value)의 value가 null이면 NullPointerException이 던져지므로, 이렇게 보면 NPE 문제를 처리하지 못하는 것처럼 보입니다
*/
public static <T> T requireNonNull(T obj) {
  if (obj == null)
         throw new NullPointerException();
  return obj;
}
```

`ofNullable` 메서드와 `of` 메서드의 주된 차이는 이렇습니다. value가 `null`일 때 `ofNullable`은 빈 Optional을 반환하고, `of`는 `NullPointerException`을 던집니다. `null`이 "값이 없음"을 나타내는 정당한 상태일 때는 `ofNullable`을 사용하고, 약속상 인자가 반드시 `null`이 아니어야 할 때는 `of`를 사용해 오류를 일찍 드러낼 수 있습니다.

**`map()`과 `flatMap()`은 무엇이 다를까요?**

`map`과 `flatMap`은 모두 컬렉션의 각 요소에 함수를 적용하지만, `map`은 새 컬렉션을 반환하고 `flatMap`은 각 요소를 하나의 컬렉션으로 매핑한 뒤 마지막에 그 컬렉션들을 평탄화(flatten)합니다.

실제 활용 시나리오에서 `map`이 배열을 반환하면 최종 결과는 2차원 배열이 되는데, `flatMap`을 사용하는 목적은 이 2차원 배열을 평탄화하여 1차원 배열로 만드는 것입니다.

```java
public class MapAndFlatMapExample {
    public static void main(String[] args) {
        List<String[]> listOfArrays = Arrays.asList(
                new String[]{"apple", "banana", "cherry"},
                new String[]{"orange", "grape", "pear"},
                new String[]{"kiwi", "melon", "pineapple"}
        );

        List<String[]> mapResult = listOfArrays.stream()
                .map(array -> Arrays.stream(array).map(String::toUpperCase).toArray(String[]::new))
                .collect(Collectors.toList());

        System.out.println("Using map:");
        mapResult.forEach(arrays-> System.out.println(Arrays.toString(arrays)));

        List<String> flatMapResult = listOfArrays.stream()
                .flatMap(array -> Arrays.stream(array).map(String::toUpperCase))
                .collect(Collectors.toList());

        System.out.println("Using flatMap:");
        System.out.println(flatMapResult);
    }
}

```

실행 결과:

```plain
Using map:
[[APPLE, BANANA, CHERRY], [ORANGE, GRAPE, PEAR], [KIWI, MELON, PINEAPPLE]]

Using flatMap:
[APPLE, BANANA, CHERRY, ORANGE, GRAPE, PEAR, KIWI, MELON, PINEAPPLE]
```

가장 간단하게 이해하자면, `flatMap()`은 `map()`의 결과를 펼쳐 주는 것입니다.

`Optional`에서 `map()`을 사용할 때, 매핑 함수가 일반 값을 반환하면 그 값을 새로운 `Optional`로 감쌉니다. 반면 `flatMap`을 사용할 때 매핑 함수가 `Optional`을 반환하면, 그 반환된 `Optional`을 평탄화하여 중첩된 `Optional`로 감싸지 않습니다.

다음은 비교를 위한 예제 코드입니다.

```java
public static void main(String[] args) {
        int userId = 1;

        // flatMap을 사용한 코드
        String cityUsingFlatMap = getUserById(userId)
                .flatMap(OptionalExample::getAddressByUser)
                .map(Address::getCity)
                .orElse("Unknown");

        System.out.println("User's city using flatMap: " + cityUsingFlatMap);

        // flatMap을 사용하지 않은 코드
        Optional<Optional<Address>> optionalAddress = getUserById(userId)
                .map(OptionalExample::getAddressByUser);

        String cityWithoutFlatMap;
        if (optionalAddress.isPresent()) {
            Optional<Address> addressOptional = optionalAddress.get();
            if (addressOptional.isPresent()) {
                Address address = addressOptional.get();
                cityWithoutFlatMap = address.getCity();
            } else {
                cityWithoutFlatMap = "Unknown";
            }
        } else {
            cityWithoutFlatMap = "Unknown";
        }

        System.out.println("User's city without flatMap: " + cityWithoutFlatMap);
    }
```

`Stream`과 `Optional`에서 `flatMap`을 올바르게 사용하면 불필요한 코드를 많이 줄일 수 있습니다.

### value가 null인지 판단

```java
/**
* value가 null인지 여부
*/
public boolean isPresent() {
    return value != null;
}
/**
* value가 null이 아니면 consumer.accept를 실행
*/
public void ifPresent(Consumer<? super T> consumer) {
   if (value != null)
    consumer.accept(value);
}
```

### value 가져오기

```java
/**
* Return the value if present, otherwise invoke {@code other} and return
* the result of that invocation.
* value != null이면 value를 반환하고, 아니면 other의 실행 결과를 반환
*/
public T orElseGet(Supplier<? extends T> other) {
    return value != null ? value : other.get();
}

/**
* value != null이면 value를 반환하고, 아니면 T를 반환
*/
public T orElse(T other) {
    return value != null ? value : other;
}

/**
* value != null이면 value를 반환하고, 아니면 인자가 반환하는 예외를 던짐
*/
public <X extends Throwable> T orElseThrow(Supplier<? extends X> exceptionSupplier) throws X {
        if (value != null) {
            return value;
        } else {
            throw exceptionSupplier.get();
        }
}
/**
* value가 null이면 NoSuchElementException을 던지고, null이 아니면 value를 반환합니다.
*/
public T get() {
  if (value == null) {
      throw new NoSuchElementException("No value present");
  }
  return value;
}
```

### 값 필터링

```java
/**
* 1. empty이면 empty를 반환
* 2. predicate.test(value)==true이면 this를 반환하고, 아니면 empty를 반환
*/
public Optional<T> filter(Predicate<? super T> predicate) {
        Objects.requireNonNull(predicate);
        if (!isPresent())
            return this;
        else
            return predicate.test(value) ? this : empty();
}
```

### 정리

`Optional` 소스 코드를 살펴보면 다음을 알 수 있습니다. `of()`는 인자가 `null`이 아니어야 하고, `get()`은 Optional이 비어 있을 때 `NoSuchElementException`을 던지며, `flatMap()`은 Optional을 반환하는 매핑 결과를 평탄화하는 용도이지 피해야 할 메서드가 아닙니다. 보통은 값이 없을 수 있는지에 따라 `of()` 또는 `ofNullable()`을 선택하고, 빈 값은 `orElse`, `orElseGet`, `orElseThrow` 등으로 처리하는 것이 좋습니다. 마지막으로 `Optional`의 자주 쓰는 메서드를 종합해서 사용해 봅시다.

```java
Optional.ofNullable(zoo).map(o -> o.getDog()).map(d -> d.getAge()).filter(v->v==1).orElse(3);
```

## Date-Time API

`java.util.Date`를 강력하게 보완하는 API로, Date 클래스의 대부분의 문제점을 해결했습니다.

1. 스레드 안전하지 않음
2. 시간대 처리가 번거로움
3. 각종 포맷팅과 시간 계산이 번거로움
4. 설계에 결함이 있음. Date 클래스가 날짜와 시간을 모두 포함하고, java.sql.Date도 따로 있어 혼동하기 쉬움.

자주 쓰는 시간 예제로 java.util.Date와 새로운 Date가 어떻게 다른지 비교해 봅시다. `java.util.Date`를 쓰던 코드는 이제 고칠 때가 되었습니다.

### java.time 주요 클래스

`java.util.Date`는 날짜와 시간을 모두 포함하지만, `java.time`은 이를 분리했습니다.

```java
LocalDateTime.class //날짜+시간 format: yyyy-MM-ddTHH:mm:ss.SSS
LocalDate.class //날짜 format: yyyy-MM-dd
LocalTime.class //시간 format: HH:mm:ss
```

### 포맷팅

**Java 8 이전:**

```java
public void oldFormat(){
    Date now = new Date();
    //format yyyy-MM-dd
    SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd");
    String date  = sdf.format(now);
    System.out.println(String.format("date format : %s", date));

    //format HH:mm:ss
    SimpleDateFormat sdft = new SimpleDateFormat("HH:mm:ss");
    String time = sdft.format(now);
    System.out.println(String.format("time format : %s", time));

    //format yyyy-MM-dd HH:mm:ss
    SimpleDateFormat sdfdt = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
    String datetime = sdfdt.format(now);
    System.out.println(String.format("dateTime format : %s", datetime));
}
```

**Java 8 이후:**

```java
public void newFormat(){
    //format yyyy-MM-dd
    LocalDate date = LocalDate.now();
    System.out.println(String.format("date format : %s", date));

    //format HH:mm:ss
    LocalTime time = LocalTime.now().withNano(0);
    System.out.println(String.format("time format : %s", time));

    //format yyyy-MM-dd HH:mm:ss
    LocalDateTime dateTime = LocalDateTime.now();
    DateTimeFormatter dateTimeFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    String dateTimeStr = dateTime.format(dateTimeFormatter);
    System.out.println(String.format("dateTime format : %s", dateTimeStr));
}
```

### 문자열을 날짜 형식으로 변환

**Java 8 이전:**

```java
//deprecated됨
Date date = new Date("2021-01-26");
//다음으로 대체
SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd");
Date date1 = sdf.parse("2021-01-26");
```

**Java 8 이후:**

```java
LocalDate date = LocalDate.of(2021, 1, 26);
LocalDate.parse("2021-01-26");

LocalDateTime dateTime = LocalDateTime.of(2021, 1, 26, 12, 12, 22);
LocalDateTime.parse("2021-01-26T12:12:22");

LocalTime time = LocalTime.of(12, 12, 22);
LocalTime.parse("12:12:22");
```

**Java 8 이전**에는 변환할 때 모두 `SimpleDateFormat` 클래스의 도움이 필요했지만, **Java 8 이후**에는 `LocalDate`, `LocalTime`, `LocalDateTime`의 `of` 또는 `parse` 메서드만 있으면 됩니다.

### 날짜 계산

아래에서는 **일주일 후 날짜**만 예로 들며, 다른 단위(년, 월, 일, 반나절, 시 등)도 거의 비슷합니다. 또한 이 단위들은 모두 _java.time.temporal.ChronoUnit_ 열거형에 정의되어 있습니다.

**Java 8 이전:**

```java
public void afterDay(){
     //일주일 후 날짜
     SimpleDateFormat formatDate = new SimpleDateFormat("yyyy-MM-dd");
     Calendar ca = Calendar.getInstance();
     ca.add(Calendar.DATE, 7);
     Date d = ca.getTime();
     String after = formatDate.format(d);
     System.out.println("일주일 후 날짜：" + after);

   //두 날짜 사이의 간격이 며칠인지 계산. 몇 년, 몇 개월 간격인지 계산하는 방법도 비슷
     String dates1 = "2021-12-23";
   String dates2 = "2021-02-26";
     SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd");
     Date date1 = format.parse(dates1);
     Date date2 = format.parse(dates2);
     int day = (int) ((date1.getTime() - date2.getTime()) / (1000 * 3600 * 24));
     System.out.println(dates1 + "와 " + dates2 + "의 차이는 " + day + "일");
     //결과：2021-02-26과 2021-12-23의 차이는 300일
}
```

**Java 8 이후:**

```java
public void pushWeek(){
     //일주일 후 날짜
     LocalDate localDate = LocalDate.now();
     //방법1
     LocalDate after = localDate.plus(1, ChronoUnit.WEEKS);
     //방법2
     LocalDate after2 = localDate.plusWeeks(1);
     System.out.println("일주일 후 날짜：" + after);

     //두 날짜 사이의 간격이 며칠인지, 몇 년, 몇 개월인지 계산
     LocalDate date1 = LocalDate.parse("2021-02-26");
     LocalDate date2 = LocalDate.parse("2021-12-23");
     Period period = Period.between(date1, date2);
     System.out.println("date1 부터 date2 까지의 간격："
                + period.getYears() + "년"
                + period.getMonths() + "개월"
                + period.getDays() + "일");
   //출력 결과는 "date1 부터 date2 까지의 간격：0년9개월27일"
     //여기서 period.getDays()로 얻은 일수는 년과 월을 제외한 일수이며, 전체 일수가 아닙니다
     //순수한 전체 일수를 얻으려면 아래 방법을 사용해야 합니다
     long day = date2.toEpochDay() - date1.toEpochDay();
     System.out.println(date1 + "와 " + date2 + "의 차이는 " + day + "일");
     //출력 결과：2021-02-26과 2021-12-23의 차이는 300일
}
```

### 특정 날짜 가져오기

날짜 계산이 번거로울 뿐 아니라, 이번 달의 마지막 날이나 첫날처럼 특정한 날짜를 얻는 것도 번거롭습니다.

**Java 8 이전:**

```java
public void getDay() {

        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd");
        //이번 달 첫날 가져오기：
        Calendar c = Calendar.getInstance();
        c.set(Calendar.DAY_OF_MONTH, 1);
        String first = format.format(c.getTime());
        System.out.println("first day:" + first);

        //이번 달 마지막 날 가져오기
        Calendar ca = Calendar.getInstance();
        ca.set(Calendar.DAY_OF_MONTH, ca.getActualMaximum(Calendar.DAY_OF_MONTH));
        String last = format.format(ca.getTime());
        System.out.println("last day:" + last);

        //올해 마지막 날
        Calendar currCal = Calendar.getInstance();
        Calendar calendar = Calendar.getInstance();
        calendar.clear();
        calendar.set(Calendar.YEAR, currCal.get(Calendar.YEAR));
        calendar.roll(Calendar.DAY_OF_YEAR, -1);
        Date time = calendar.getTime();
        System.out.println("last day:" + format.format(time));
}
```

**Java 8 이후:**

```java
public void getDayNew() {
    LocalDate today = LocalDate.now();
    //이번 달 첫날 가져오기：
    LocalDate firstDayOfThisMonth = today.with(TemporalAdjusters.firstDayOfMonth());
    // 이번 달 마지막 날 가져오기
    LocalDate lastDayOfThisMonth = today.with(TemporalAdjusters.lastDayOfMonth());
    //다음 날 가져오기：
    LocalDate nextDay = lastDayOfThisMonth.plusDays(1);
    //올해 마지막 날
    LocalDate lastday = today.with(TemporalAdjusters.lastDayOfYear());
    //2021년의 마지막 일요일. Calendar를 사용하면 얼마나 짜증 나겠습니까.
    LocalDate lastMondayOf2021 = LocalDate.parse("2021-12-31").with(TemporalAdjusters.lastInMonth(DayOfWeek.SUNDAY));
}
```

`java.time.temporal.TemporalAdjusters`에는 편리한 알고리즘이 더 많이 있습니다. 여기서는 API를 하나하나 보여 드리지 않겠습니다. 모두 간단해서 보면 바로 이해됩니다.

### JDBC와 java8

현재 jdbc 시간 타입과 java8 시간 타입의 대응 관계는 다음과 같습니다.

1. `Date` ---> `LocalDate`
2. `Time` ---> `LocalTime`
3. `Timestamp` ---> `LocalDateTime`

JDBC 4.2 이전에는 보통 `java.sql.Date`, `java.sql.Time`, `java.sql.Timestamp`로 이 SQL 시간 타입들을 각각 표현했습니다.

### 시간대

> 시간대: 공식적인 시간대 구분은 경도 15°마다 하나의 시간대로 나누어 전 세계에 총 24개의 시간대가 있으며, 시간대마다 1시간씩 차이가 납니다. 그러나 행정상의 편의를 위해 한 나라나 한 개 성(행정구역)을 하나로 묶는 경우가 많습니다. 예를 들어 중국은 영토가 넓어 대략 5개의 시간대에 걸쳐 있지만, 실제로는 동8시간대의 표준시, 즉 베이징 시간만 사용합니다.

`java.util.Date` 객체는 본질적으로 1970년 1월 1일 0시(GMT)부터 Date 객체가 나타내는 시점까지 경과한 밀리초 수를 저장합니다. 즉 어느 시간대에서 new Date를 하더라도 기록되는 밀리초 수는 같으며, 시간대와는 무관합니다. 하지만 사용할 때는 이를 현지 시간으로 변환해야 하며, 여기에서 시간의 국제화 문제가 생깁니다. `java.util.Date` 자체는 국제화를 지원하지 않으므로 `TimeZone`의 도움이 필요합니다.

```java
//베이징 시간：Wed Jan 27 14:05:29 CST 2021
Date date = new Date();

SimpleDateFormat bjSdf = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
//베이징 시간대
bjSdf.setTimeZone(TimeZone.getTimeZone("Asia/Shanghai"));
System.out.println("밀리초:" + date.getTime() + ", 베이징 시간:" + bjSdf.format(date));

//도쿄 시간대
SimpleDateFormat tokyoSdf = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
tokyoSdf.setTimeZone(TimeZone.getTimeZone("Asia/Tokyo"));  // 도쿄 시간대 설정
System.out.println("밀리초:" + date.getTime() + ", 도쿄 시간:" + tokyoSdf.format(date));

//바로 print하면 자동으로 현재 시간대의 시간으로 변환됨
System.out.println(date);
//Wed Jan 27 14:05:29 CST 2021
```

새로운 기능에서는 시간대가 있는 시간을 나타내기 위해 `java.time.ZonedDateTime`이 도입되었습니다. 이는 `LocalDateTime + ZoneId`로 볼 수 있습니다.

```java
//현재 시간대의 시간
ZonedDateTime zonedDateTime = ZonedDateTime.now();
System.out.println("현재 시간대 시간: " + zonedDateTime);

//도쿄 시간
ZoneId zoneId = ZoneId.of(ZoneId.SHORT_IDS.get("JST"));
ZonedDateTime tokyoTime = zonedDateTime.withZoneSameInstant(zoneId);
System.out.println("도쿄 시간: " + tokyoTime);

// ZonedDateTime을 LocalDateTime으로 변환
LocalDateTime localDateTime = tokyoTime.toLocalDateTime();
System.out.println("도쿄 시간을 현지 시간으로 변환: " + localDateTime);

//LocalDateTime을 ZonedDateTime으로 변환
ZonedDateTime localZoned = localDateTime.atZone(ZoneId.systemDefault());
System.out.println("로컬 시간대 시간: " + localZoned);

//출력 결과
현재 시간대 시간: 2021-01-27T14:43:58.735+08:00[Asia/Shanghai]
도쿄 시간: 2021-01-27T15:43:58.735+09:00[Asia/Tokyo]
도쿄 시간을 현지 시간으로 변환: 2021-01-27T15:43:58.735
현지 시간대 시간: 2021-01-27T15:43:58.735+08:00[Asia/Shanghai]
```

### 정리

위에서 기존 `Date`와 새 `Date`의 차이를 비교해 보았습니다. 물론 기능상의 차이 중 일부만 나열했으며, 더 많은 기능은 직접 찾아보셔야 합니다. 어쨌든 date-time-api는 날짜 작업에 큰 편의를 가져다줍니다. 일상 업무에서 date 타입 작업을 만나면 가장 먼저 date-time-api를 고려하고, 정말 해결되지 않을 때만 기존 Date를 고려하세요.

## 요약

이번에 정리한 java 8 새 기능은 다음과 같습니다.

- Interface & functional Interface
- Lambda
- Stream
- Optional
- Date time-api

이들은 모두 개발에서 비교적 자주 쓰이는 기능입니다. 정리해 보니 정말 좋은데, 더 일찍 적용하지 못한 것이 아쉽습니다. java 8 새 기능을 배우는 것이 번거롭다고 생각해 계속 예전 방식으로 구현해 왔습니다. 사실 이 새 기능들은 며칠이면 익힐 수 있고, 한번 익히면 효율이 크게 올라갑니다. 연봉이 오르는 것도 결국 배움에 대한 보상이며, 배우지 않으면 결국 도태되고 35세 위기가 더 일찍 찾아올 것입니다.
