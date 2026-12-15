---
title: Java 20 새로운 기능 개요
description: JDK 20의 언어 및 동시성 변경 사항을 정리하며, 가상 스레드와 패턴 매칭 관련 강화가 이어진 내용을 다룹니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 20,JDK20,레코드 패턴 프리뷰,가상 스레드 개선,언어 강화,JEP
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java20.md

JDK 20은 2023년 3월 21일에 출시되었으며 장기 지원 버전이 아닙니다.

다음 버전은 2023년 9월에 출시된 LTS 버전 JDK 21입니다.

JDK 20에는 총 7개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 429: Scoped Values (스코프 값)](https://openjdk.org/jeps/429) (첫 번째 인큐베이션)
- [JEP 432: Record Patterns (레코드 패턴)](https://openjdk.org/jeps/432) (두 번째 프리뷰)
- [JEP 433: Pattern Matching for switch (switch 패턴 매칭)](https://openjdk.org/jeps/433) (네 번째 프리뷰)
- [JEP 434: Foreign Function & Memory API (외부 함수 및 메모리 API)](https://openjdk.org/jeps/434) (두 번째 프리뷰)
- [JEP 436: Virtual Threads (가상 스레드)](https://openjdk.org/jeps/436) (두 번째 프리뷰)
- [JEP 437: Structured Concurrency (구조적 동시성)](https://openjdk.org/jeps/437) (두 번째 인큐베이션)
- [JEP 438: Vector API (벡터 API)](https://openjdk.org/jeps/438) (다섯 번째 인큐베이션)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

## JEP 429: Scoped Values (스코프 값, 첫 번째 인큐베이션)

스코프 값(Scoped Values)은 스레드 내부와 스레드 사이에서 불변 데이터를 공유할 수 있게 하며, 특히 가상 스레드를 대량으로 사용할 때 스레드 로컬 변수보다 우수합니다.

```java
final static ScopedValue<...> V = ScopedValue.newInstance();

// In some method
ScopedValue.where(V, <value>)
           .run(() -> { ... V.get() ... call methods ... });

// In a method called directly or indirectly from the lambda expression
... V.get() ...
```

스코프 값을 사용하면 메서드 파라미터에 의존하지 않고도 대규모 프로그램의 컴포넌트 사이에서 데이터를 안전하고 효율적으로 공유할 수 있습니다.

스코프 값에 대한 자세한 설명은 [스코프 값 FAQ](https://www.happycoders.eu/java/scoped-values/) 글을 읽어 보길 권장합니다.

## JEP 432: Record Patterns (레코드 패턴, 두 번째 프리뷰)

레코드 패턴(Record Patterns)은 record의 값을 분해(destructuring)할 수 있게 하여, 레코드 클래스(Record Class)에서 데이터를 더 편리하게 꺼낼 수 있습니다. 또한 레코드 패턴과 타입 패턴을 중첩해서 함께 사용하면 강력하고 선언적이며 조합 가능한 데이터 탐색 및 처리 방식을 구현할 수 있습니다.

레코드 패턴은 단독으로 사용할 수 없고 instanceof 또는 switch 패턴 매칭과 함께 사용해야 합니다.

먼저 instanceof로 간단히 시연해 보겠습니다.

레코드 클래스를 간단히 정의합니다.

```java
record Shape(String type, long unit){}
```

레코드 패턴이 없던 시절:

```java
Shape circle = new Shape("Circle", 10);
if (circle instanceof Shape shape) {

  System.out.println("Area of " + shape.type() + " is : " + Math.PI * Math.pow(shape.unit(), 2));
}
```

레코드 패턴을 사용한 후:

```java
Shape circle = new Shape("Circle", 10);
if (circle instanceof Shape(String type, long unit)) {
  System.out.println("Area of " + type + " is : " + Math.PI * Math.pow(unit, 2));
}
```

이번에는 레코드 패턴을 switch와 함께 사용하는 모습을 살펴보겠습니다.

몇 가지 클래스를 정의합니다.

```java
interface Shape {}
record Circle(double radius) implements Shape { }
record Square(double side) implements Shape { }
record Rectangle(double length, double width) implements Shape { }
```

레코드 패턴이 없던 시절:

```java
Shape shape = new Circle(10);
switch (shape) {
    case Circle c:
        System.out.println("The shape is Circle with area: " + Math.PI * c.radius() * c.radius());
        break;

    case Square s:
        System.out.println("The shape is Square with area: " + s.side() * s.side());
        break;

    case Rectangle r:
        System.out.println("The shape is Rectangle with area: " + r.length() * r.width());
        break;

    default:
        System.out.println("Unknown Shape");
        break;
}
```

레코드 패턴을 사용한 후:

```java
Shape shape = new Circle(10);
switch(shape) {

  case Circle(double radius):
    System.out.println("The shape is Circle with area: " + Math.PI * radius * radius);
    break;

  case Square(double side):
    System.out.println("The shape is Square with area: " + side * side);
    break;

  case Rectangle(double length, double width):
    System.out.println("The shape is Rectangle with area: " + length * width);
    break;

  default:
    System.out.println("Unknown Shape");
    break;
}
```

레코드 패턴은 불필요한 형변환을 피하게 해 주어 코드를 더 간결하고 읽기 쉽게 만듭니다. 다만 레코드 패턴이 모든 `null` 또는 `NullPointerException` 위험을 없애 주지는 않습니다. `null`은 레코드 패턴과 일치하지 않고, 레코드 컴포넌트 참조도 여전히 `null`일 수 있습니다.

레코드 패턴은 Java 19에서 [JEP 405](https://openjdk.org/jeps/405)로 제안되어 첫 번째 프리뷰를 했습니다. JDK 20에서는 [JEP 432](https://openjdk.org/jeps/432)로 제안된 두 번째 프리뷰입니다. 이번 개선 사항은 다음과 같습니다.

- 제네릭 레코드 패턴의 타입 인자 추론 지원 추가
- 향상된 `for` 문의 헤더에 레코드 패턴이 나올 수 있도록 지원 추가
- 이름이 붙은 레코드 패턴(named record patterns) 지원 삭제

**참고**: 레코드 패턴을 [JDK 16](java--new-features--java16.md)에서 정식 도입된 레코드 클래스와 혼동하지 마세요.

## JEP 433: Pattern Matching for switch (switch 패턴 매칭, 네 번째 프리뷰)

`instanceof`와 마찬가지로 `switch`에도 곧바로 타입 매칭 자동 변환 기능이 추가되었습니다.

`instanceof` 코드 예시:

```java
// Old code
if (o instanceof String) {
    String s = (String)o;
    ... use s ...
}

// New code
if (o instanceof String s) {
    ... use s ...
}
```

`switch` 코드 예시:

```java
// Old code
static String formatter(Object o) {
    String formatted = "unknown";
    if (o instanceof Integer i) {
        formatted = String.format("int %d", i);
    } else if (o instanceof Long l) {
        formatted = String.format("long %d", l);
    } else if (o instanceof Double d) {
        formatted = String.format("double %f", d);
    } else if (o instanceof String s) {
        formatted = String.format("String %s", s);
    }
    return formatted;
}

// New code
static String formatterPatternSwitch(Object o) {
    return switch (o) {
        case Integer i -> String.format("int %d", i);
        case Long l    -> String.format("long %d", l);
        case Double d  -> String.format("double %f", d);
        case String s  -> String.format("String %s", s);
        default        -> o.toString();
    };
}
```

`switch` 패턴 매칭은 Java 17, Java 18, Java 19에서 각각 프리뷰를 거쳤고, Java 20이 네 번째 프리뷰입니다. 프리뷰마다 대체로 작은 개선이 있었으므로 여기서는 자세히 언급하지 않습니다.

## JEP 434: Foreign Function & Memory API (외부 함수 및 메모리 API, 두 번째 프리뷰)

Java 프로그램은 이 API를 통해 Java 런타임 외부의 코드 및 데이터와 상호 운용할 수 있습니다. 외부 함수(즉 JVM 밖의 코드)를 효율적으로 호출하고 외부 메모리(즉 JVM이 관리하지 않는 메모리)에 안전하게 접근함으로써, 이 API는 JNI처럼 위험하고 취약하지 않으면서 Java 프로그램이 네이티브 라이브러리를 호출하고 네이티브 데이터를 처리할 수 있게 합니다.

외부 함수 및 메모리 API는 Java 17에서 [JEP 412](https://openjdk.java.net/jeps/412)로 제안되어 첫 번째 인큐베이션을 했습니다. Java 18에서는 [JEP 419](https://openjdk.org/jeps/419)로 제안된 두 번째 인큐베이션을 했고, Java 19에서는 [JEP 424](https://openjdk.org/jeps/424)로 제안된 첫 번째 프리뷰를 했습니다.

JDK 20은 [JEP 434](https://openjdk.org/jeps/434)로 제안된 두 번째 프리뷰이며, 이번 개선 사항은 다음과 같습니다.

- `MemorySegment`와 `MemoryAddress` 추상화의 통합
- 강화된 `MemoryLayout` 계층 구조
- `MemorySession`을 `Arena`와 `SegmentScope`로 분리하여, 유지보수 경계를 넘나드는 세그먼트 공유를 촉진

[Java 19 새로운 기능 개요](java--new-features--java19.md)에서 외부 함수 및 메모리 API를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.

## JEP 436: Virtual Threads (가상 스레드, 두 번째 프리뷰)

가상 스레드(Virtual Thread)는 OS가 아니라 JDK가 구현하고 JDK가 스케줄링하는 경량 스레드입니다. 많은 가상 스레드가 같은 운영체제 스레드를 공유하며 가상 스레드의 수는 운영체제 스레드의 수보다 훨씬 많을 수 있습니다.

가상 스레드가 도입되기 전에도 `java.lang.Thread` 패키지는 이미 플랫폼 스레드를 지원했습니다. 즉 가상 스레드가 없던 시절 우리가 계속 사용해 온 스레드입니다. JVM 스케줄러는 플랫폼 스레드(캐리어 스레드)를 통해 가상 스레드를 관리하며, 하나의 플랫폼 스레드는 시점에 따라 서로 다른 가상 스레드를 실행할 수 있습니다(여러 가상 스레드가 하나의 플랫폼 스레드에 마운트됨). 가상 스레드가 블로킹되거나 대기하면 플랫폼 스레드는 다른 가상 스레드를 실행하도록 전환할 수 있습니다.

가상 스레드, 플랫폼 스레드, 시스템 커널 스레드의 관계도는 아래와 같습니다(그림 출처: [How to Use Java 19 Virtual Threads](https://medium.com/javarevisited/how-to-use-java-19-virtual-threads-c16a32bad5f7)).

![가상 스레드, 플랫폼 스레드, 시스템 커널 스레드의 관계](https://oss.javaguide.cn/github/javaguide/java/new-features/virtual-threads-platform-threads-kernel-threads-relationship.png)

플랫폼 스레드와 시스템 커널 스레드의 대응 관계에 대해 한 가지 더 짚자면, Windows와 Linux 같은 주류 운영체제에서 Java 스레드는 일대일 스레드 모델을 사용합니다. 즉 플랫폼 스레드 하나가 시스템 커널 스레드 하나에 대응합니다. Solaris 시스템은 예외로, HotSpot VM은 Solaris에서 다대다와 일대일을 모두 지원합니다. 자세한 내용은 RednaxelaFX의 답변을 참고하세요: [JVM의 스레드 모델은 사용자 수준인가요? (중국어 글)](https://www.zhihu.com/question/23096638/answer/29617153).

플랫폼 스레드에 비해 가상 스레드는 저렴하고 가볍고, 사용이 끝나면 바로 폐기할 수 있으므로 재사용하거나 풀링할 필요가 없으며 작업마다 전용 가상 스레드로 실행할 수 있습니다. 가상 스레드의 일시 중지와 재개는 보통 작업마다 운영체제 스레드를 만들거나 전환할 필요가 없으므로, 블로킹 작업이 많을 때 생기는 스레드 자원 및 스케줄링 오버헤드를 줄여 줍니다.

가상 스레드는 Go의 Goroutine, Erlang의 프로세스처럼 다른 멀티스레드 언어에서 이미 매우 유용하다고 입증되었습니다.

즈후(Zhihu)에 Java 19 가상 스레드에 관한 토론이 있으니 관심 있다면 살펴보세요: <https://www.zhihu.com/question/536743167>.

Java 가상 스레드의 자세한 해설과 원리는 다음 글들을 참고하세요.

- [가상 스레드 초간단 입문 (중국어 글)](https://javaguide.cn/java/concurrent/virtual-thread.html)
- [Java 19 정식 GA! 가상 스레드가 시스템 처리량을 크게 높이는 방법 (중국어 글)](https://mp.weixin.qq.com/s/yyApBXxpXxVwttr01Hld6Q)
- [가상 스레드 - VirtualThread 소스 코드 분석 (중국어 글)](https://www.cnblogs.com/throwable/p/16758997.html)

가상 스레드는 Java 19에서 [JEP 425](https://openjdk.org/jeps/425)로 제안되어 첫 번째 프리뷰를 했습니다. JDK 20은 두 번째 프리뷰이며 약간의 변경이 있었지만 여기서는 자세히 언급하지 않습니다.

마지막으로 가상 스레드를 만드는 네 가지 방법을 살펴보겠습니다.

```java
// 1. Thread.ofVirtual()로 생성
Runnable fn = () -> {
  // your code here
};

Thread thread = Thread.ofVirtual()
                      .start(fn);

// 2. Thread.startVirtualThread()로 생성
Thread thread = Thread.startVirtualThread(() -> {
  // your code here
});

// 3. Executors.newVirtualThreadPerTaskExecutor()로 생성
var executorService = Executors.newVirtualThreadPerTaskExecutor();

executorService.submit(() -> {
  // your code here
});

class CustomThread implements Runnable {
  @Override
  public void run() {
    System.out.println("CustomThread run");
  }
}

//4. ThreadFactory로 생성
CustomThread customThread = new CustomThread();
// 스레드 팩토리 클래스를 가져온다
ThreadFactory factory = Thread.ofVirtual().factory();
// 가상 스레드를 생성한다
Thread thread = factory.newThread(customThread);
// 스레드를 시작한다
thread.start();
```

위에서 나열한 4가지 가상 스레드 생성 방식을 보면, 공식 측이 가상 스레드의 진입 장벽을 낮추기 위해 기존 `Thread` 스레드 클래스를 최대한 재사용하려 했음을 알 수 있습니다. 덕분에 가상 스레드 사용으로 부드럽게 전환할 수 있습니다.

## JEP 437: Structured Concurrency (구조적 동시성, 두 번째 인큐베이션)

Java 19는 구조적 동시성을 도입했습니다. 구조적 동시성은 멀티스레드 프로그래밍 방식으로, 구조적 동시성 API를 통해 멀티스레드 프로그래밍을 단순화하려는 것이며 `java.util.concurrent`를 대체하려는 것이 아닙니다. 현재는 인큐베이터 단계입니다.

구조적 동시성은 서로 다른 스레드에서 실행되는 여러 작업을 하나의 작업 단위로 취급하여 오류 처리를 단순화하고, 신뢰성을 높이며, 관찰 가능성을 강화합니다. 즉 구조적 동시성은 단일 스레드 코드의 가독성, 유지보수성, 관찰 가능성을 그대로 유지합니다.

구조적 동시성의 기본 API는 [`StructuredTaskScope`](https://download.java.net/java/early_access/loom/docs/api/jdk.incubator.concurrent/jdk/incubator/concurrent/StructuredTaskScope.html)입니다. `StructuredTaskScope`는 작업을 여러 동시 하위 작업으로 나누어 각자의 스레드에서 실행하는 것을 지원하며, 하위 작업은 메인 작업이 계속 진행되기 전에 완료되어야 합니다.

`StructuredTaskScope`의 기본 사용법은 다음과 같습니다.

```java
    try (var scope = new StructuredTaskScope<Object>()) {
        // fork 메서드로 스레드를 파생시켜 하위 작업을 실행한다
        Future<Integer> future1 = scope.fork(task1);
        Future<String> future2 = scope.fork(task2);
        // 스레드가 완료되기를 기다린다
        scope.join();
        // 결과 처리에는 예외 처리 또는 재던지기가 포함될 수 있다
        ... process results/exceptions ...
    } // close
```

구조적 동시성은 가상 스레드와 매우 잘 어울립니다. 가상 스레드는 JDK가 구현한 경량 스레드이며, 많은 가상 스레드가 같은 운영체제 스레드를 공유하므로 매우 많은 수의 가상 스레드를 둘 수 있습니다.

JDK 20에서 구조적 동시성의 유일한 변경 사항은, 작업 범위 안에서 생성된 스레드가 `StructuredTaskScope`의 스코프 값을 상속하도록 업데이트된 것입니다. 이로써 스레드 간 불변 데이터 공유가 단순해졌으며, 자세한 내용은 [JEP 429](https://openjdk.org/jeps/429)를 참고하세요.

## JEP 438: Vector API (벡터 API, 다섯 번째 인큐베이션)

벡터 연산은 벡터에 대한 일련의 연산으로 이루어집니다. 벡터 API는 벡터 연산을 표현하는 데 사용되며, 이 연산은 런타임에 지원되는 CPU 아키텍처의 최적 벡터 명령어로 안정적으로 컴파일되어 동등한 스칼라 연산보다 뛰어난 성능을 냅니다.

벡터 API의 목표는 사용자에게 간결하고 사용하기 쉬우며 플랫폼에 독립적인 방식으로 폭넓은 벡터 연산을 표현할 수 있게 하는 것입니다.

벡터(Vector) API는 [JEP 338](https://openjdk.java.net/jeps/338)에서 처음 제안되어 [인큐베이터 API](http://openjdk.java.net/jeps/11)로 Java 16에 통합되었습니다. 두 번째 인큐베이션은 [JEP 414](https://openjdk.java.net/jeps/414)로 제안되어 Java 17에, 세 번째 인큐베이션은 [JEP 417](https://openjdk.java.net/jeps/417)로 제안되어 Java 18에, 네 번째는 [JEP 426](https://openjdk.java.net/jeps/426)으로 제안되어 Java 19에 통합되었습니다.

Java 20의 이번 인큐베이션은 벡터 API를 거의 바꾸지 않았고 버그 수정과 성능 향상만 이루어졌습니다. 자세한 내용은 [JEP 438](https://openjdk.org/jeps/438)을 참고하세요.
