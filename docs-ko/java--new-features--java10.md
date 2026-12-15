---
title: Java 10 신기능 개요
description: JDK 10의 주요 업데이트를 개괄하며, var 타입 추론과 그 밖의 플랫폼 개선 사항을 중점적으로 소개합니다.
category: Java
tag:
  - Java 신기능
head:
  - - meta
    - name: keywords
      content: Java 10,JDK10,var 지역 변수 타입 추론,가비지 컬렉션 개선,성능
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java10.md

**Java 10**은 2018년 3월 20일에 출시되었으며, LTS(장기 지원) 버전이 아니어서 Oracle은 6개월 동안만 지원했습니다.

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트가 가져온 신기능 수와 업데이트 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트가 가져온 신기능 수와 업데이트 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

이 글에서는 그중 비교적 중요한 신기능을 골라 자세히 소개합니다.

- [JEP 286: Local-Variable Type Inference (지역 변수 타입 추론)](https://openjdk.org/jeps/286)
- [JEP 304: Garbage-Collector Interface (가비지 컬렉터 인터페이스)](https://openjdk.org/jeps/304)
- [JEP 307: Parallel Full GC for G1 (G1 병렬 Full GC)](https://openjdk.org/jeps/307)
- [JEP 310: Application Class-Data Sharing (애플리케이션 클래스 데이터 공유)](https://openjdk.org/jeps/310)
- [JEP 317: Experimental Java-Based JIT Compiler (실험적인 Java 기반 JIT 컴파일러)](https://openjdk.org/jeps/317)

## JEP 286: Local-Variable Type Inference

많은 Java 개발자가 Java에 지역 변수 타입 추론이 도입되기를 바랐고, 마침내 Java 10에서 등장했습니다. 모두가 기다리던 기능이었다고 할 수 있습니다.

Java 10은 지역 변수를 선언하는 `var` 키워드를 제공합니다.

```java
var id = 0;
var codefx = new URL("https://mp.weixin.qq.com/");
var list = new ArrayList<>();
var list = List.of(1, 2, 3);
var map = new HashMap<String, String>();
var p = Paths.of("src/test/java/Java9FeaturesTest.java");
var numbers = List.of("a", "b", "c");
for (var n : numbers)
    System.out.print(n+ " ");
```

`var`는 초기화자가 있는 지역 변수 선언에만 사용할 수 있으며, 기본 `for` 루프나 향상된 `for` 루프의 지역 변수, 그리고 `try`-with-resources의 리소스 변수에도 사용할 수 있습니다. 필드, 메서드 매개변수, 반환 타입에는 사용할 수 없습니다.

```java
var count = null; //❌컴파일 불가, null로 선언할 수 없음
var r = () -> Math.random();//❌컴파일 불가, Lambda 표현식으로 선언할 수 없음
var array = {1, 2, 3};//❌컴파일 불가, 배열로 선언할 수 없음
```

`var`가 Java가 정적 타입 언어라는 사실을 바꾸지는 않습니다. 타입은 컴파일러가 추론합니다.

참고로 Scala와 Kotlin에는 이미 `val` 키워드(`final var`를 합친 키워드)가 있습니다.

## JEP 304: Garbage-Collector Interface

초기 JDK 구조에서는 가비지 컬렉터(GC) 구현을 구성하는 컴포넌트가 코드베이스 곳곳에 흩어져 있었습니다. Java 10은 깔끔한 가비지 컬렉터 인터페이스를 도입하여 서로 다른 가비지 컬렉터의 소스 코드를 분리했습니다.

## JEP 307: Parallel Full GC for G1

Java 9부터 G1이 기본 가비지 컬렉터가 되었습니다. G1은 낮은 지연 시간을 목표로 설계되어 Full GC를 피하려는 컬렉터이지만, Java 9의 G1 Full GC는 여전히 단일 스레드로 Mark-Sweep 알고리즘을 수행했습니다. 그래서 메모리를 회수하지 못하는 상황에서 Full GC가 발생하면 오래 멈출 수 있었습니다.

Full GC로 인한 애플리케이션 정지를 줄이기 위해 Java 10부터 G1의 Full GC는 여러 병렬 작업 스레드로 마킹, 스위핑, 컴팩션을 수행합니다. 이 변화로 줄어드는 것은 Full GC의 정지 시간이며, Full GC가 발생하는 횟수가 직접 줄어드는 것은 아닙니다.

## JEP 310: **애플리케이션 클래스 데이터 공유(CDS 기능 확장)**

Java 5에서 이미 클래스 데이터 공유 메커니즘(Class Data Sharing, 줄여서 CDS)이 도입되었습니다. 이는 일련의 시스템 클래스를 공유 아카이브 파일로 미리 처리해 두고 런타임에 메모리 매핑하여, Java 프로그램의 시작 시간과 여러 JVM의 메모리 사용량을 줄이는 기능입니다. 애플리케이션 클래스를 공유 아카이브에 추가하는 AppCDS는 이전에는 Oracle JDK에서만 상용 기능으로 제공되었습니다.

Java 10은 기존 CDS 기능을 한 단계 확장하고 AppCDS를 공개하여, 애플리케이션 클래스를 공유 아카이브에 넣을 수 있게 했습니다. 일반적인 흐름은 먼저 애플리케이션 클래스 목록을 생성하고, 그 목록으로 공유 아카이브를 만든 뒤, 이후 시작할 때 이 아카이브를 메모리 매핑으로 로드하는 것입니다. 클래스 목록 텍스트 자체는 JVM이 이후 시작 시 직접 로드하는 캐시가 아닙니다.

## JEP 317: **실험적인 Java 기반 JIT 컴파일러**

Graal은 Java 언어로 작성된 JIT 컴파일러이며, JDK 9에서 도입된 실험적인 Ahead-of-Time(AOT) 컴파일러의 기반입니다.

Oracle의 HotSpot VM에는 C++로 구현된 두 가지 JIT 컴파일러, C1과 C2가 포함되어 있습니다. Java 10(Linux/x64, macOS/x64)에서도 HotSpot은 기본적으로 여전히 C2를 사용하지만, java 명령에 `-XX:+UnlockExperimentalVMOptions -XX:+UseJVMCICompiler` 옵션을 추가하면 C2를 Graal로 교체할 수 있습니다.

## API 개선

모든 API 변경이 JEP(Java Enhancement Proposal)를 통해 발표되는 것은 아닙니다.

JDK 개발 프로세스에서 **JEP**는 보통 새로운 언어 기능(`var` 등), 새로운 JVM 메커니즘(ZGC 등), 대규모 라이브러리 리팩터링처럼 큰 변경에 사용됩니다. `List.copyOf()`처럼 기존 클래스에 정적 메서드 몇 개를 추가하는 작업은 보통 일반적인 라이브러리 유지보수로 취급됩니다. 이런 변경은 JDK 개발자가 **JBS(JDK Bug System)** 티켓으로 직접 제출하고 리뷰한 뒤, 버전에 맞춰 바로 릴리스됩니다.

### 컬렉션 개선

`List`, `Set`, `Map`에는 인자로 받은 컬렉션의 불변 복사본을 반환하는 정적 메서드 `copyOf()`가 추가되었습니다.

```java
static <E> List<E> copyOf(Collection<? extends E> coll) {
    return ImmutableCollections.listCopy(coll);
}
```

`copyOf()`로 생성한 컬렉션은 불변 컬렉션이므로 추가, 삭제, 교체, 정렬 등의 작업을 할 수 없으며, 그렇지 않으면 `java.lang.UnsupportedOperationException` 예외가 발생합니다. IDEA에서도 이에 해당하는 경고가 표시됩니다.

![`copyOf()`로 생성한 컬렉션은 불변 컬렉션](https://oss.javaguide.cn/java-guide-blog/image-20210816154125579.png)

또한 `java.util.stream.Collectors`에는 스트림의 요소를 불변 컬렉션으로 수집하는 정적 메서드가 새로 추가되었습니다.

```java
var list = new ArrayList<>();
list.stream().collect(Collectors.toUnmodifiableList());
list.stream().collect(Collectors.toUnmodifiableSet());
```

### Optional 개선

`Optional`에는 매개변수가 없는 `orElseThrow()` 메서드가 추가되었습니다. 매개변수를 받는 `orElseThrow(Supplier<? extends X> exceptionSupplier)`의 간소화 버전으로, 값이 없으면 기본적으로 NoSuchElementException 예외를 던집니다.

```java
Optional<String> optional = Optional.empty();
String result = optional.orElseThrow();
```

## 기타

- **스레드 로컬 핸드셰이크(Thread-Local Handshakes)**: Java 10에서는 스레드 제어에 JVM 세이프포인트 개념이 도입되어, 전역 JVM 세이프포인트를 실행하지 않고도 스레드 콜백을 구현할 수 있습니다. 콜백은 스레드 자신 또는 JVM 스레드가 실행하며 그동안 스레드는 블록된 상태로 유지됩니다. 덕분에 모든 스레드를 한꺼번에 시작하거나 중지하는 방법밖에 없던 것에서 벗어나 개별 스레드만 중지하는 것이 가능해집니다.
- **대체 메모리 장치에 대한 힙 할당**: Java 10에서는 JVM이 서로 다른 유형의 메모리 장치에 적합한 힙을 사용하여, 선택 가능한 메모리 장치에 힙 메모리를 할당할 수 있게 됩니다.
- ……

## 참고

- Java 10 Features and Enhancements : <https://howtodoinjava.com/java10/java10-features/>

- Guide to Java10 : <https://www.baeldung.com/java-10-overview>

- 4 Class Data Sharing : <https://docs.oracle.com/javase/10/vm/class-data-sharing.htm#JSJVM-GUID-7EAA3411-8CF0-4D19-BD05-DF5E1780AA91>
