---
title: Java 9 새로운 기능 개요
description: Java 9의 모듈 시스템과 jlink 등의 업데이트를 해설하고, 런타임 이미지와 라이브러리 사용에 미치는 영향을 이해합니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 9,JDK9,모듈화,JPMS,jlink,컬렉션 팩토리 메서드,새 API
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java9.md

**Java 9**는 2017년 9월 21일에 릴리스되었습니다. Java 8 이후 3년 반 만에 나온 새 버전인 만큼 Java 9에는 큰 변화가 많았고, 그중 가장 중요한 변경은 Java 플랫폼 모듈 시스템의 도입입니다. 그 밖에도 컬렉션, `Stream` 등이 개선되었습니다……

JDK 9는 LTS(장기 지원 버전)가 아닙니다. Oracle이 현재 LTS로 나열하는 버전은 JDK 8, JDK 11, JDK 17, JDK 21, JDK 25입니다.

이 글에서는 비교적 중요한 새로운 기능 몇 가지를 골라 자세히 소개합니다.

- [JEP 222: Java Shell Tool (JShell)](https://openjdk.org/jeps/222)
- [JEP 261: Module System (모듈 시스템)](https://openjdk.org/jeps/261)
- [JEP 248: G1 Becomes the Default Garbage Collector (G1이 기본 가비지 컬렉터가 되다)](https://openjdk.org/jeps/248)
- [JEP 254: Compact Strings (컴팩트 문자열)](https://openjdk.org/jeps/254)
- [JEP 193: Variable Handles (변수 핸들)](https://openjdk.org/jeps/193)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에 포함된 새로운 기능의 수와 릴리스 시점을 보여 줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

## JEP 222: Java Shell Tool (JShell)

JShell은 Java 9에 새로 추가된 유용한 도구로, Java에 Python과 비슷한 실시간 명령줄 대화형 도구를 제공합니다.

JShell에서는 표현식을 직접 입력하고 실행 결과를 바로 확인할 수 있습니다.

![](https://oss.javaguide.cn/java-guide-blog/image-20210816083417616.png)

**JShell은 어떤 이점을 가져다줄까요?**

1. 첫 번째 Java "Hello World!"를 출력하는 문턱을 낮춰 초보자의 학습 열의를 높일 수 있습니다.
2. 간단한 로직을 처리하거나 간단한 문제를 검증할 때 IDE보다 효율적입니다(IDE를 대체하려는 것이 아니며, 복잡한 로직의 검증에는 IDE가 더 적합합니다. 둘은 상호 보완 관계입니다).
3. ……

**JShell의 코드는 일반적으로 컴파일 가능한 코드와 어떻게 다를까요?**

1. 구문 입력이 끝나면 JShell이 백그라운드에서 코드를 컴파일하고 실행한 뒤 바로 결과를 반환하므로, 사용자가 직접 `javac`와 `java`를 실행할 필요가 없습니다.
2. JShell은 변수의 중복 선언을 지원하며, 나중에 선언한 것이 앞서 선언한 것을 덮어씁니다.
3. JShell은 단순한 덧셈 `1 + 1`처럼 독립된 표현식도 지원합니다.
4. ……

## JEP 261: Module System(모듈 시스템)

모듈 시스템은 [Jigsaw Project](https://openjdk.java.net/projects/jigsaw/)의 일부로, 모듈식 개발 방식을 Java 플랫폼에 도입하여 코드의 재사용성을 더 높일 수 있게 해 줍니다!

**모듈 시스템이란 무엇일까요?** 공식 정의는 다음과 같습니다.

> A uniquely named, reusable group of related packages, as well as resources (such as images and XML files) and a module descriptor。

간단히 말해 모듈은 고유한 이름을 가진, 재사용 가능한 패키지, 리소스, 모듈 설명 파일(`module-info.java`)의 묶음으로 볼 수 있습니다.

어떤 jar 파일이든 모듈 설명 파일(`module-info.java`)만 추가하면 모듈로 업그레이드할 수 있습니다.

![](https://oss.javaguide.cn/java-guide-blog/module-structure.png)

모듈 시스템이 도입된 뒤 JDK는 94개의 모듈로 재구성되었습니다. Java 애플리케이션은 새로 추가된 **[jlink](http://openjdk.java.net/jeps/282) 도구**(Jlink는 Java 9와 함께 릴리스된 새 명령줄 도구로, 개발자가 모듈 기반 Java 애플리케이션을 위한 경량의 맞춤형 JRE를 직접 만들 수 있게 해 줍니다)를 사용해 의존하는 JDK 모듈만 포함한 사용자 정의 런타임 이미지를 만들 수 있습니다. 이렇게 하면 Java 런타임 환경의 크기를 크게 줄일 수 있습니다.

`exports` 키워드로 어떤 패키지를 외부에 공개할지, 그리고 그 패키지를 어떤 모듈에 공개할지 제어할 수 있습니다.

```java
module my.module {
    //exports는 지정한 패키지의 모든 public 멤버를 공개합니다
    exports com.my.package.name;
}

module my.module {
    // exports ... to는 지정한 패키지를 지정한 모듈에만 한정하여 내보냅니다
    exports com.my.package.name to com.specific.module;
}
```

Java 9의 모듈화를 더 깊이 이해하고 싶다면 다음 글들을 참고하세요.

- [《Project Jigsaw: Module System Quick-Start Guide》](https://openjdk.java.net/projects/jigsaw/quick-start)
- [《Java 9 Modules: part 1》](https://stacktraceguru.com/java9/module-introduction)
- [Java 9 파헤치기(2. 모듈 시스템)](http://www.cnblogs.com/IcanFixIt/p/6947763.html)(중국어 글)

## JEP 248: G1 Becomes the Default Garbage Collector(G1이 기본 가비지 컬렉터가 되다)

Java 8의 기본 가비지 컬렉터는 Parallel Scavenge(Young 영역) + Parallel Old(Old 영역)였습니다. Java 9에서는 CMS 가비지 컬렉터가 폐기(deprecated)되었고 **G1(Garbage-First Garbage Collector)**이 기본 가비지 컬렉터가 되었습니다.

G1은 Java 7에서 처음 도입되었고, 두 버전 동안 우수한 성능을 보여 기본 가비지 컬렉터가 되었습니다.

## JEP 193: Variable Handles(변수 핸들)

변수 핸들은 변수 또는 변수 묶음에 대한 참조로, static 필드, 인스턴스 필드, 배열 요소, 오프힙 데이터 구조의 구성 요소 등을 포함합니다.

변수 핸들의 의미는 기존의 메서드 핸들 `MethodHandle`과 비슷하며 Java 클래스 `java.lang.invoke.VarHandle`로 표현됩니다. `java.lang.invoke.MethodHandles.Lookup` 인스턴스의 조회 메서드 등을 사용해 `VarHandle` 객체를 만들 수 있습니다.

`VarHandle`의 등장은 `java.util.concurrent.atomic`과 `sun.misc.Unsafe`의 일부 작업을 대체합니다. 또한 일련의 표준 메모리 배리어 연산을 제공해 메모리 순서를 더 세밀하게 제어할 수 있습니다. 안전성, 사용성, 성능 모두 기존 API보다 우수합니다.

## API 개선

모든 API 변경이 JEP(Java Enhancement Proposal)를 통해 발표되는 것은 아닙니다.

JDK 개발 프로세스에서 **JEP**는 새로운 언어 기능, 새로운 JVM 메커니즘, 대규모 라이브러리 리팩터링처럼 중대한 변경에 주로 쓰입니다. `List.of()`처럼 기존 클래스에 팩토리 메서드 몇 개를 추가하는 작업은 보통 일반적인 라이브러리 유지보수로 간주됩니다. 이런 변경은 JDK 개발자가 **JBS(JDK Bug System)**의 티켓(Ticket)으로 직접 제출하고 리뷰한 뒤 버전과 함께 그대로 릴리스됩니다.

### 컬렉션 개선

불변 컬렉션을 만드는 `List.of()`, `Set.of()`, `Map.of()`, `Map.ofEntries()` 등의 팩토리 메서드가 추가되었습니다(Guava를 어느 정도 참고한 느낌입니다).

```java
List.of("Java", "C++");
Set.of("Java", "C++");
Map.of("Java", 1, "C++", 2);
```

`of()`로 만든 컬렉션은 불변 컬렉션이므로 추가, 삭제, 교체, 정렬 등의 작업을 할 수 없으며, 시도하면 `java.lang.UnsupportedOperationException` 예외가 발생합니다.

### Stream 개선

`Stream`에 새 메서드 `ofNullable()`, `dropWhile()`, `takeWhile()`과 `iterate()` 메서드의 오버로드가 추가되었습니다.

Java 9의 `ofNullable()` 메서드는 `null`일 수도 있는 값으로 요소가 하나인 `Stream` 또는 빈 `Stream`을 만들 수 있습니다. Java 8에서도 `Stream.empty()`로 빈 스트림을 만들 수는 있었지만, null 가능 값을 곧바로 스트림으로 변환하는 편의 메서드는 없었습니다.

```java
Stream<String> stringStream = Stream.ofNullable("Java");
System.out.println(stringStream.count());// 1
Stream<String> nullStream = Stream.ofNullable(null);
System.out.println(nullStream.count());//0
```

`takeWhile()` 메서드는 `Stream`에서 조건을 만족하는 요소를 차례로 가져오다가 조건을 만족하지 않는 요소가 나오면 가져오기를 종료합니다.

```java
List<Integer> integerList = List.of(11, 33, 66, 8, 9, 13);
integerList.stream().takeWhile(x -> x < 50).forEach(System.out::println);// 11 33
```

`dropWhile()` 메서드의 효과는 `takeWhile()`과 반대입니다.

```java
List<Integer> integerList2 = List.of(11, 33, 66, 8, 9, 13);
integerList2.stream().dropWhile(x -> x < 50).forEach(System.out::println);// 66 8 9 13
```

`iterate()` 메서드의 새 오버로드는 반복을 언제 끝낼지 결정하는 `Predicate` 매개변수(판단 조건)를 제공합니다.

```java
public static<T> Stream<T> iterate(final T seed, final UnaryOperator<T> f) {
}
// 새로 추가된 오버로드 메서드
public static<T> Stream<T> iterate(T seed, Predicate<? super T> hasNext, UnaryOperator<T> next) {

}
```

두 방식을 비교한 사용법은 다음과 같으며, 새 `iterate()` 오버로드가 조금 더 유연합니다.

```java
// 기존 iterate() 메서드로 숫자 1~10 출력
Stream.iterate(1, i -> i + 1).limit(10).forEach(System.out::println);
// 새 iterate() 오버로드로 숫자 1~10 출력
Stream.iterate(1, i -> i <= 10, i -> i + 1).forEach(System.out::println);
```

### Optional 개선

`Optional` 클래스에 `ifPresentOrElse()`, `or()`, `stream()` 등의 메서드가 추가되었습니다.

`ifPresentOrElse()` 메서드는 `Consumer`와 `Runnable` 두 매개변수를 받으며, `Optional`이 비어 있지 않으면 `Consumer`를, 비어 있으면 `Runnable`을 호출합니다.

```java
public void ifPresentOrElse(Consumer<? super T> action, Runnable emptyAction)

Optional<Object> objectOptional = Optional.empty();
objectOptional.ifPresentOrElse(System.out::println, () -> System.out.println("Empty!!!"));// Empty!!!
```

`or()` 메서드는 `Supplier` 매개변수를 받으며, `Optional`이 비어 있으면 `Supplier`가 지정한 `Optional` 값을 반환합니다.

```java
public Optional<T> or(Supplier<? extends Optional<? extends T>> supplier)

Optional<Object> objectOptional = Optional.empty();
objectOptional.or(() -> Optional.of("java")).ifPresent(System.out::println);//java
```

### String 개선

Java 8 및 그 이전 버전에서 `String`은 줄곧 `char[]`로 저장되었습니다. Java 9부터는 `String` 구현이 `byte[]` 배열로 문자열을 저장하도록 바뀌어 공간이 절약됩니다.

```java
public final class String implements java.io.Serializable,Comparable<String>, CharSequence {
    // @Stable 애너테이션은 변수가 최대 한 번만 수정됨을 나타내며, "안정적(stable)"이라고 부릅니다.
    @Stable
    private final byte[] value;
}
```

### 인터페이스 개선

Java 9에서는 인터페이스에서 private 메서드를 사용할 수 있습니다. 덕분에 인터페이스를 더 유연하게 활용할 수 있으며, 간소화된 추상 클래스와 조금 비슷해졌습니다.

```java
public interface MyInterface {
    private void methodPrivate(){
    }
}
```

### IO 개선

Java 9 이전에는 `try-with-resources` 블록 안에서만 변수를 선언할 수 있었습니다.

```java
try (Scanner scanner = new Scanner(new File("testRead.txt"));
    PrintWriter writer = new PrintWriter(new File("testWrite.txt"))) {
    // omitted
}
```

Java 9부터는 `try-with-resources` 문에서 effectively-final 변수를 사용할 수 있습니다.

```java
final Scanner scanner = new Scanner(new File("testRead.txt"));
PrintWriter writer = new PrintWriter(new File("testWrite.txt"));
try (scanner; writer) {
    // omitted
}
```

**effectively-final 변수란 무엇일까요?** 간단히 말해 `final`로 수식되지는 않았지만 초기화된 이후 값이 한 번도 바뀌지 않은 변수입니다.

위 코드에서 보듯이 `writer` 변수는 `final`로 명시적으로 선언되지 않았지만 처음 값이 할당된 뒤 바뀌지 않으므로 effectively-final 변수입니다.

### 프로세스 API

Java 9에서는 네이티브 프로세스를 관리하기 위한 `java.lang.ProcessHandle` 인터페이스가 추가되었으며, 특히 장시간 실행되는 프로세스를 관리하는 데 적합합니다.

```java
// 현재 실행 중인 JVM의 프로세스를 가져옵니다
ProcessHandle currentProcess = ProcessHandle.current();
// 프로세스 id를 출력합니다
System.out.println(currentProcess.pid());
// 프로세스 정보를 출력합니다
System.out.println(currentProcess.info());
```

`ProcessHandle` 인터페이스 개요:

![](https://oss.javaguide.cn/java-guide-blog/image-20210816104614414.png)

### 기타 API 개선

**리액티브 스트림(Reactive Streams)**

Java 9의 `java.util.concurrent.Flow` 클래스에 리액티브 스트림 명세의 핵심 인터페이스가 추가되었습니다.

`Flow`에는 `Flow.Publisher`, `Flow.Subscriber`, `Flow.Subscription`, `Flow.Processor` 4개의 핵심 인터페이스가 포함되어 있습니다. Java 9는 `Flow.Publisher`의 구현체로 `SubmissionPublisher`도 제공합니다.

Java 9 리액티브 스트림에 대한 더 자세한 해설은 [Java 9 파헤치기(17. Reactive Streams) - Lin Bentuo](https://www.cnblogs.com/IcanFixIt/p/7245377.html)(중국어 글)를 추천합니다.

## 기타

- **플랫폼 로깅 API 개선**: Java 9에서는 JDK와 애플리케이션에 동일한 로깅 구현을 설정할 수 있습니다. JDK가 사용하는 로거 구현을 관리하기 위한 `System.LoggerFinder`가 새로 추가되었습니다. JVM은 런타임에 시스템 전체에서 하나의 `LoggerFinder` 인스턴스만 갖습니다. 자체 `System.LoggerFinder` 구현을 추가하면 JDK와 애플리케이션이 SLF4J 같은 다른 로깅 프레임워크를 사용하게 할 수 있습니다.
- **`CompletableFuture` 클래스 개선**: 새 메서드 몇 개(`completeAsync`, `orTimeout` 등)가 추가되었습니다.
- **Nashorn 엔진 개선**: Nashorn은 Java 8부터 도입된 JavaScript 엔진이며, Java 9에서 일부 개선되어 ES6의 새로운 기능 일부를 구현했습니다(Java 11에서 폐기되었습니다).
- **I/O 스트림의 새로운 기능**: `InputStream`에 포함된 데이터를 읽고 복사하는 새 메서드가 추가되었습니다.
- **애플리케이션 보안 성능 개선**: Java 9에는 SHA-3 해시 알고리즘 4개, SHA3-224, SHA3-256, SHA3-384, SHA3-512가 추가되었습니다.
- **메서드 핸들(Method Handle) 개선**: 메서드 핸들은 Java 7부터 도입되었으며, Java 9에서는 `java.lang.invoke.MethodHandles` 클래스에 다양한 유형의 메서드 핸들을 만드는 static 메서드가 더 추가되었습니다.
- ……

## 참고

- Java version history：<https://en.wikipedia.org/wiki/Java_version_history>
- Release Notes for JDK 9 and JDK 9 Update Releases : <https://www.oracle.com/java/technologies/javase/9-all-relnotes.html>
- 《Java 새로운 기능 심층 분석》- Geek Time - JShell: 간단한 문제를 빠르게 검증하려면?(중국어 도서)
- New Features in Java 9: <https://www.baeldung.com/new-java-9>
- Java – Try with Resources：<https://www.baeldung.com/java-try-with-resources>
