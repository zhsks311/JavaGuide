---
title: Java 22 & 23 새로운 기능 개요
description: JDK 22/23의 주요 JEP와 언어/플랫폼 개선 사항을 살펴보고, 성능 및 동시성 관련 변경 사항을 지속적으로 추적합니다.
category: Java
tag:
  - Java새로운기능
head:
  - - meta
    - name: keywords
      content: Java 22,Java 23,JEP,Markdown 문서 주석,클래스 파일 API,벡터 API,구조적 동시성,스코프 값
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java22-23.md

JDK 23은 JDK 22와 마찬가지로 non-LTS(장기 지원이 아닌) 버전이며, Oracle은 보통 이런 버전에 대해 6개월 동안만 업데이트를 제공합니다. 이후의 장기 지원(LTS) 버전은 2025년 9월에 출시된 JDK 25입니다.

아래 그림은 JDK 8부터 JDK 24까지 각 버전의 업데이트에 포함된 새로운 기능 수와 출시 시점을 보여줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

JDK 22와 JDK 23은 겹치는 새로운 기능이 많으므로, 여기서는 주로 JDK 23을 중심으로 소개하고 JDK 22에만 있는 기능을 추가로 다룹니다.

JDK 23에는 총 12개의 새로운 기능이 있습니다.

- [JEP 455: Primitive Types in Patterns, instanceof, and switch (Preview)(패턴, instanceof, switch의 원시 타입 지원, 프리뷰)](https://openjdk.org/jeps/455)
- [JEP 466: Class File API (Second Preview)(클래스 파일 API, 두 번째 프리뷰)](https://openjdk.org/jeps/466)
- [JEP 467: Markdown Documentation Comments(Markdown 문서 주석)](https://openjdk.org/jeps/467)
- [JEP 469: Vector API (Eighth Incubator)(벡터 API, 여덟 번째 인큐베이션)](https://openjdk.org/jeps/469)
- [JEP 473: Stream Gatherers (Second Preview)(스트림 개더러, 두 번째 프리뷰)](https://openjdk.org/jeps/473)
- [JEP 471: Deprecate the Memory-Access Methods in sun.misc.Unsafe for Removal(sun.misc.Unsafe의 메모리 접근 메서드를 제거 대상으로 지정)](https://openjdk.org/jeps/471)
- [JEP 474: ZGC: Generational Mode by Default(ZGC: 세대별 모드를 기본값으로)](https://openjdk.org/jeps/474)
- [JEP 476: Module Import Declarations (Preview)(모듈 임포트 선언, 프리뷰)](https://openjdk.org/jeps/476)
- [JEP 477: Unnamed Classes and Instance Main Methods (Third Preview)(이름 없는 클래스와 인스턴스 main 메서드, 세 번째 프리뷰)](https://openjdk.org/jeps/477)
- [JEP 480: Structured Concurrency (Third Preview)(구조적 동시성, 세 번째 프리뷰)](https://openjdk.org/jeps/480)
- [JEP 481: Scoped Values (Third Preview)(스코프 값, 세 번째 프리뷰)](https://openjdk.org/jeps/481)
- [JEP 482: Flexible Constructor Bodies (Second Preview)(유연한 생성자 본문, 두 번째 프리뷰)](https://openjdk.org/jeps/482)

JDK 22에도 총 12개의 새로운 기능이 있으며, 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk22-new-features.png)

이 중 아래 4가지 새로운 기능은 따로 뽑아서 자세히 소개하겠습니다.

- [JEP 423: G1 가비지 컬렉터의 리전 고정](https://openjdk.org/jeps/423)
- [JEP 454: 외부 함수 및 메모리 API](https://openjdk.org/jeps/454)
- [JEP 456: 이름 없는 패턴과 변수](https://openjdk.org/jeps/456)
- [JEP 458: 다중 파일 소스 코드 프로그램 실행](https://openjdk.org/jeps/458)

## JDK 23

### JEP 455: 패턴, instanceof, switch의 원시 타입 지원(프리뷰)

JEP 455 이전에는 `instanceof`가 참조 타입만 지원했고, `switch` 표현식과 문장의 `case` 레이블에는 정수 리터럴, 열거형 상수, 문자열 리터럴만 사용할 수 있었습니다.

JEP 455의 프리뷰 기능에서는 `instanceof`와 `switch`가 `byte`, `short`, `char`, `int`, `long`, `float`, `double`, `boolean`을 포함한 모든 원시 타입을 완전히 지원합니다.

```java
// 기존 방식
if (i >= -128 && i <= 127) {
    byte b = (byte)i;
    ... b ...
}

// instanceof를 사용한 개선
if (i instanceof byte b) {
    ... b ...
}

long v = ...;
// 기존 방식
if (v == 1L) {
    // ...
} else if (v == 2L) {
    // ...
} else if (v == 10_000_000_000L) {
    // ...
}

// long 타입의 case 레이블 사용
switch (v) {
    case 1L:
        // ...
        break;
    case 2L:
        // ...
        break;
    case 10_000_000_000L:
        // ...
        break;
    default:
        // ...
}
```

### JEP 466: 클래스 파일 API(두 번째 프리뷰)

클래스 파일 API는 JDK 22에서 첫 번째 프리뷰를 거쳤으며, [JEP 457](https://openjdk.org/jeps/457)에서 제안되었습니다.

클래스 파일 API의 목표는 Java 클래스 파일을 파싱, 생성, 변환하기 위한 표준화된 API를 제공하여, 클래스 파일 처리 시 서드파티 라이브러리(예: ASM)에 의존하던 방식을 대체하는 것입니다.

```java
// ClassFile 객체를 생성합니다. 클래스 파일을 다루는 진입점입니다.
ClassFile cf = ClassFile.of();
// 바이트 배열을 ClassModel로 파싱
ClassModel classModel = cf.parse(bytes);

// 새 클래스 파일을 빌드하면서 "debug"로 시작하는 모든 메서드를 제거
byte[] newBytes = cf.build(classModel.thisClass().asSymbol(),
        classBuilder -> {
            // 모든 클래스 요소를 순회
            for (ClassElement ce : classModel) {
                // 메서드이면서 메서드 이름이 "debug"로 시작하는지 판단
                if (!(ce instanceof MethodModel mm
                        && mm.methodName().stringValue().startsWith("debug"))) {
                    // 새 클래스 파일에 추가
                    classBuilder.with(ce);
                }
            }
        });
```

### JEP 467: Markdown 문서 주석

JavaDoc 문서 주석에서 Markdown 문법을 사용할 수 있게 되어, 기존에 HTML과 JavaDoc 태그만 사용할 수 있던 방식을 대체합니다.

Markdown은 더 간결하고 읽기 쉬우며, HTML을 직접 작성하는 번거로움을 줄여 줍니다. 동시에 HTML 요소와 JavaDoc 태그에 대한 지원도 유지합니다. 이 개선은 API 문서 주석을 더 쉽게 작성하고 읽을 수 있도록 하면서 기존 주석의 해석에는 영향을 주지 않는 것을 목표로 합니다. Markdown은 문단, 목록, 링크 같은 일반적인 문서 요소를 간단하게 표현하는 방법을 제공하여 문서 주석의 유지보수성과 개발자 경험을 높여 줍니다.

![Markdown 문서 주석](https://oss.javaguide.cn/github/javaguide/java/new-features/jep467-markdown-documentation-comments.png)

### JEP 469: 벡터 API(여덟 번째 인큐베이션)

벡터 연산은 벡터에 대한 일련의 연산으로 구성됩니다. 벡터 API는 벡터 연산을 표현하는 데 사용되며, 이 연산은 런타임에 지원되는 CPU 아키텍처에서 최적의 벡터 명령어로 안정적으로 컴파일되어 동등한 스칼라 연산보다 뛰어난 성능을 냅니다.

벡터 API의 목표는 사용자에게 간결하고 사용하기 쉬우며 플랫폼에 독립적인 방식으로 폭넓은 벡터 연산을 표현할 수 있는 수단을 제공하는 것입니다.

다음은 배열 요소에 대한 단순한 스칼라 연산입니다.

```java
void scalarComputation(float[] a, float[] b, float[] c) {
   for (int i = 0; i < a.length; i++) {
        c[i] = (a[i] * a[i] + b[i] * b[i]) * -1.0f;
   }
}
```

다음은 Vector API를 사용한 동등한 벡터 연산입니다.

```java
static final VectorSpecies<Float> SPECIES = FloatVector.SPECIES_PREFERRED;

void vectorComputation(float[] a, float[] b, float[] c) {
    int i = 0;
    int upperBound = SPECIES.loopBound(a.length);
    for (; i < upperBound; i += SPECIES.length()) {
        // FloatVector va, vb, vc;
        var va = FloatVector.fromArray(SPECIES, a, i);
        var vb = FloatVector.fromArray(SPECIES, b, i);
        var vc = va.mul(va)
                   .add(vb.mul(vb))
                   .neg();
        vc.intoArray(c, i);
    }
    for (; i < a.length; i++) {
        c[i] = (a[i] * a[i] + b[i] * b[i]) * -1.0f;
    }
}
```

### JEP 473: 스트림 개더러(두 번째 프리뷰)

스트림 개더러는 JDK 22에서 첫 번째 프리뷰를 거쳤으며, [JEP 461](https://openjdk.org/jeps/461)에서 제안되었습니다.

이 개선으로 Stream API가 사용자 정의 중간 연산을 지원할 수 있게 됩니다.

```java
source.gather(a).gather(b).gather(c).collect(...)
```

### JEP 471: sun.misc.Unsafe의 메모리 접근 메서드 지원 중단

JEP 471은 `sun.misc.Unsafe`의 메모리 접근 메서드를 지원 중단(deprecate)할 것을 제안하며, 이 메서드들은 향후 버전에서 제거됩니다.

이 안전하지 않은 메서드들에는 이미 안전하고 효율적인 대안이 있습니다.

- `java.lang.invoke.VarHandle`: JDK 9(JEP 193)에서 도입되었으며, 객체 필드, 클래스의 static 필드, 배열 요소를 포함한 힙 메모리를 안전하고 효율적으로 다루는 방법을 제공합니다.
- `java.lang.foreign.MemorySegment`: JDK 22(JEP 454)에서 도입되었으며, 오프힙(off-heap) 메모리에 안전하고 효율적으로 접근하는 방법을 제공합니다. 경우에 따라 `VarHandle`과 함께 사용됩니다.

`MemorySegment`는 Foreign Function & Memory API(외부 함수 및 메모리 API)의 핵심 타입 중 하나로, 힙 또는 오프힙 메모리에 안전하게 접근하는 데 사용됩니다. `VarHandle`은 독립적인 표준 API로, 필드나 배열 요소에 접근하거나 메모리 레이아웃에 따라 데이터에 접근하는 데 사용할 수 있습니다. Foreign Function & Memory API는 JDK 22에서 정식 기능이 되었습니다.

```java
import java.lang.foreign.*;
import java.lang.invoke.VarHandle;

// 오프힙 정수 배열을 관리하는 클래스
class OffHeapIntBuffer {

    // 정수 요소에 접근하기 위한 VarHandle
    private static final VarHandle ELEM_VH = ValueLayout.JAVA_INT.arrayElementVarHandle();

    // 메모리 관리자
    private final Arena arena;

    // 오프힙 메모리 세그먼트
    private final MemorySegment buffer;

    // 생성자: 지정한 개수의 정수를 담을 공간을 할당
    public OffHeapIntBuffer(long size) {
        this.arena  = Arena.ofShared();
        this.buffer = arena.allocate(ValueLayout.JAVA_INT, size);
    }

    // 메모리 해제
    public void deallocate() {
        arena.close();
    }

    // 지정한 인덱스의 값을 volatile 방식으로 설정
    public void setVolatile(long index, int value) {
        ELEM_VH.setVolatile(buffer, 0L, index, value);
    }

    // 지정한 범위의 요소를 0으로 초기화
    public void initialize(long start, long n) {
        buffer.asSlice(ValueLayout.JAVA_INT.byteSize() * start,
                       ValueLayout.JAVA_INT.byteSize() * n)
              .fill((byte) 0);
    }

    // 지정한 범위의 요소를 새 배열로 복사
    public int[] copyToNewArray(long start, int n) {
        return buffer.asSlice(ValueLayout.JAVA_INT.byteSize() * start,
                              ValueLayout.JAVA_INT.byteSize() * n)
                     .toArray(ValueLayout.JAVA_INT);
    }
}
```

### JEP 474: ZGC: 세대별 모드를 기본값으로

Z 가비지 컬렉터(ZGC)의 기본 모드가 세대별(generational) 모드로 바뀌었고, 비세대별 모드는 지원 중단되어 향후 버전에서 제거될 예정입니다. 대부분의 시나리오에서 세대별 ZGC가 더 나은 선택이기 때문입니다.

### JEP 476: 모듈 임포트 선언(프리뷰)

모듈 임포트 선언을 사용하면 패키지를 하나씩 임포트하지 않고도 Java 코드에서 모듈이 export하는 모든 패키지를 한 번에 간결하게 임포트할 수 있습니다. 이 기능은 모듈화된 라이브러리의 재사용을 단순하게 해 줍니다. 특히 여러 모듈을 사용할 때 수많은 패키지 임포트 선언을 피할 수 있어, 개발자가 서드파티 라이브러리와 Java 기본 클래스에 더 편리하게 접근할 수 있습니다.

이 기능은 개발자가 자신의 코드를 모듈화하지 않아도 되므로 초보자와 프로토타입 개발에 특히 유용하며, 기존 임포트 방식과의 호환성도 유지하면서 개발 효율과 코드 가독성을 높여 줍니다.

```java
// java.base 모듈 전체를 임포트합니다. 개발자는 관련 패키지를 일일이 임포트하지 않고도 List, Map, Stream 같은 클래스에 바로 접근할 수 있습니다.
import module java.base;

public class Example {
    public static void main(String[] args) {
        String[] fruits = { "apple", "berry", "citrus" };
        Map<String, String> fruitMap = Stream.of(fruits)
            .collect(Collectors.toMap(
                s -> s.toUpperCase().substring(0, 1),
                Function.identity()));

        System.out.println(fruitMap);
    }
}
```

### JEP 477: 이름 없는 클래스와 인스턴스 main 메서드(세 번째 프리뷰)

이 기능은 주로 `main` 메서드 선언을 단순화합니다. Java 초보자에게 `main` 메서드 선언은 너무 많은 Java 문법 개념을 한꺼번에 소개하게 되어 빠르게 익히는 데 방해가 됩니다.

이 기능을 사용하기 전의 `main` 메서드 정의는 다음과 같습니다.

```java
public class HelloWorld {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}
```

이 새로운 기능을 사용한 후의 `main` 메서드 정의는 다음과 같습니다.

```java
class HelloWorld {
    void main() {
        System.out.println("Hello, World!");
    }
}
```

더 단순화한 형태입니다(이름 없는 클래스를 사용하면 클래스 이름을 생략할 수 있습니다).

```java
void main() {
   System.out.println("Hello, World!");
}
```

### JEP 480: 구조적 동시성(세 번째 프리뷰)

Java 19에서 구조적 동시성이 인큐베이터 API 형태로 도입되었습니다. JDK 23에서는 이 API가 세 번째 프리뷰 단계에 있으며, 멀티스레드 프로그래밍을 단순화하는 것이 목적이고 `java.util.concurrent`를 대체하려는 것은 아닙니다.

구조적 동시성은 서로 다른 스레드에서 실행되는 여러 작업을 하나의 작업 단위로 취급하여 오류 처리를 단순화하고 신뢰성을 높이며 관측 가능성(observability)을 강화합니다. 즉, 구조적 동시성은 단일 스레드 코드가 가지는 가독성, 유지보수성, 관측 가능성을 그대로 유지합니다.

구조적 동시성의 기본 API는 [`StructuredTaskScope`](https://openjdk.org/jeps/480)입니다. `StructuredTaskScope`는 작업을 여러 개의 동시 하위 작업으로 나누어 각자의 스레드에서 실행하도록 지원하며, 하위 작업은 메인 작업이 계속 진행되기 전에 반드시 완료되어야 합니다.

`StructuredTaskScope`의 기본 사용법은 다음과 같습니다.

```java
    try (var scope = new StructuredTaskScope<Object>()) {
        // fork 메서드로 스레드를 파생시켜 하위 작업을 실행
        Subtask<Integer> subtask1 = scope.fork(task1);
        Subtask<String> subtask2 = scope.fork(task2);
        // 스레드가 완료될 때까지 대기
        scope.join();
        // 결과 처리에는 예외를 처리하거나 다시 던지는 작업이 포함될 수 있음
        ... process results/exceptions ...
    } // close
```

구조적 동시성은 가상 스레드와 매우 잘 어울립니다. 가상 스레드는 JDK가 구현한 경량 스레드로, 많은 가상 스레드가 하나의 운영체제 스레드를 공유하므로 매우 많은 수의 가상 스레드를 만들 수 있습니다.

### JEP 481: 스코프 값(세 번째 프리뷰)

스코프 값(Scoped Values)을 사용하면 스레드 내부와 스레드 사이에서 불변 데이터를 공유할 수 있으며, 특히 가상 스레드를 많이 사용할 때 스레드 로컬 변수보다 우수합니다.

```java
final static ScopedValue<...> V = ScopedValue.newInstance();

// In some method
ScopedValue.where(V, <value>)
           .run(() -> { ... V.get() ... call methods ... });

// In a method called directly or indirectly from the lambda expression
... V.get() ...
```

스코프 값을 사용하면 메서드 매개변수에 의존하지 않고도 대규모 프로그램의 컴포넌트 간에 데이터를 안전하고 효율적으로 공유할 수 있습니다.

### JEP 482: 유연한 생성자 본문(두 번째 프리뷰)

이 기능은 처음 JDK 22에서 [JEP 447: Statements before super(...) (Preview)](https://openjdk.org/jeps/447)로 제안되었습니다.

Java는 생성자에서 `super(...)` 또는 `this(...)` 호출이 반드시 첫 번째 문장으로 나와야 한다고 요구합니다. 이는 하위 클래스 생성자에서 상위 클래스 생성자를 호출하기 전에 필드를 직접 초기화할 수 없다는 뜻입니다.

유연한 생성자 본문은 이 문제를 해결합니다. 생성자 본문에서 `super(..)` 또는 `this(..)`를 호출하기 전에 문장을 작성할 수 있으며, 이 문장들은 필드를 초기화할 수는 있지만 생성 중인 인스턴스를 참조할 수는 없습니다. 이렇게 하면 상위 클래스 생성자에서 하위 클래스 메서드를 호출할 때 하위 클래스의 필드가 제대로 초기화되지 않은 상태가 되는 것을 막아, 클래스 생성의 신뢰성이 높아집니다.

이 기능은 기존 Java 문법이 생성자 코드의 구성을 제한하던 문제를 해결하여, 개발자가 생성자의 동작을 더 자유롭고 자연스럽게 표현할 수 있게 해 줍니다. 예를 들어 보조 메서드나 보조 생성자에 의존하지 않고 생성자 안에서 직접 인자 검증, 준비, 공유를 할 수 있어 코드의 가독성과 유지보수성이 높아집니다.

```java
class Person {
    private final String name;
    private int age;

    public Person(String name, int age) {
        if (age < 0) {
            throw new IllegalArgumentException("Age cannot be negative.");
        }
        this.name = name; // 상위 클래스 생성자를 호출하기 전에 필드를 초기화
        this.age = age;
        // ... 기타 초기화 코드
    }
}

class Employee extends Person {
    private final int employeeId;

    public Employee(String name, int age, int employeeId) {
        this.employeeId = employeeId; // 상위 클래스 생성자를 호출하기 전에 필드를 초기화
        super(name, age); // 상위 클래스 생성자 호출
        // ... 기타 초기화 코드
    }
}
```

## JDK 22

### JEP 423: G1 가비지 컬렉터의 리전 고정

JEP 423은 G1 가비지 컬렉터에 리전 고정(Region Pinning) 기능을 구현하자고 제안하며, Java Native Interface(JNI) 크리티컬 리전 때문에 발생하는 지연(latency) 문제를 줄이는 것을 목표로 합니다.

JNI 크리티컬 리전 안의 객체는 가비지 컬렉션 중에 이동할 수 없습니다. 그래서 G1은 예전에 가비지 컬렉션 자체를 비활성화하는 방식으로 이 문제를 해결했고, 그 결과 스레드가 블로킹되고 심각한 지연이 발생했습니다. G1의 Old 영역과 Young 영역에 리전 고정 메커니즘을 도입하면, 크리티컬 리전 안의 객체가 있는 메모리 리전을 고정하면서도 고정되지 않은 리전은 계속 회수할 수 있어 가비지 컬렉션을 비활성화할 필요가 없어집니다. 이 개선은 지연을 크게 줄이고, JNI와 상호작용할 때 시스템의 처리량과 안정성을 높이는 데 도움이 됩니다.

### JEP 454: 외부 함수 및 메모리 API

Java 프로그램은 이 API를 통해 Java 런타임 밖의 코드 및 데이터와 상호 운용할 수 있습니다. 외부 함수(즉, JVM 밖의 코드)를 효율적으로 호출하고 외부 메모리(즉, JVM이 관리하지 않는 메모리)에 안전하게 접근함으로써, 이 API는 JNI처럼 위험하고 취약하지 않으면서도 Java 프로그램이 네이티브 라이브러리를 호출하고 네이티브 데이터를 처리할 수 있게 합니다.

외부 함수 및 메모리 API는 Java 17에서 [JEP 412](https://openjdk.java.net/jeps/412)로 첫 번째 인큐베이션을 거쳤습니다. Java 18에서는 [JEP 419](https://openjdk.org/jeps/419)로 두 번째 인큐베이션을, Java 19에서는 [JEP 424](https://openjdk.org/jeps/424)로 첫 번째 프리뷰를, JDK 20에서는 [JEP 434](https://openjdk.org/jeps/434)로 두 번째 프리뷰를, JDK 21에서는 [JEP 442](https://openjdk.org/jeps/442)로 세 번째 프리뷰를 거쳤습니다.

그리고 마침내 이 기능은 JDK 22에서 정식 기능이 되었습니다.

[Java 19 새로운 기능 개요](java--new-features--java19.md)에서 외부 함수 및 메모리 API를 자세히 소개했으므로, 여기서는 추가로 다루지 않습니다.

### JEP 456: 이름 없는 패턴과 변수

이름 없는 패턴과 변수는 JDK 21에서 [JEP 443](https://openjdk.org/jeps/443)으로 프리뷰가 제안되었고, JDK 22에서 정식 기능이 되었습니다.

이 새로운 기능에 대한 자세한 설명은 [Java 21 새로운 기능 개요(중요)](java--new-features--java21.md) 글의 해당 부분을 참고하세요.

### JEP 458: 다중 파일 소스 코드 프로그램 실행

Java 11은 [JEP 330: 단일 파일 소스 코드 프로그램 실행](https://openjdk.org/jeps/330)을 도입하여 `java` 런처가 단일 Java 소스 파일을 직접 실행할 수 있도록 기능을 강화했습니다. `java HelloWorld.java` 명령을 사용하면 Java가 메모리에서 소스 코드를 암묵적으로 컴파일하여 즉시 실행하며, 디스크에 `.class` 파일을 생성하지 않습니다. 이는 작은 유틸리티 프로그램을 작성하거나 Java를 학습할 때의 작업 흐름을 단순화하여 수동 컴파일이라는 추가 단계를 없애 줍니다.

`Prog.java` 파일이 두 개의 클래스를 선언한다고 가정해 봅시다.

```java
class Prog {
    public static void main(String[] args) { Helper.run(); }
}

class Helper {
    static void run() { System.out.println("Hello!"); }
}
```

`java Prog.java` 명령은 두 클래스를 메모리에서 컴파일한 뒤, 해당 파일에 선언된 첫 번째 클래스의 `main` 메서드를 실행합니다.

이 방식에는 프로그램의 모든 소스 코드가 하나의 `.java` 파일에 들어 있어야 한다는 제한이 있습니다.

[JEP 458: 다중 파일 소스 코드 프로그램 실행](https://openjdk.org/jeps/458)은 JEP 330의 기능을 확장하여, 명시적인 컴파일 단계 없이 여러 Java 소스 파일로 이루어진 프로그램을 직접 실행할 수 있게 해 줍니다.

한 디렉터리에 `Prog.java`와 `Helper.java`라는 두 Java 소스 파일이 있고, 각 파일이 클래스를 하나씩 선언한다고 가정해 봅시다.

```java
// Prog.java
class Prog {
    public static void main(String[] args) { Helper.run(); }
}

// Helper.java
class Helper {
    static void run() { System.out.println("Hello!"); }
}
```

`java Prog.java` 명령을 실행하면 Java 런처가 메모리에서 `Prog` 클래스를 컴파일하고 `main` 메서드를 실행합니다. `Prog` 클래스의 코드가 `Helper` 클래스를 참조하므로, 런처는 파일 시스템에서 `Helper.java` 파일을 자동으로 찾아 그 안의 `Helper` 클래스를 컴파일하고 메모리에서 실행합니다. 이 과정은 자동으로 이루어지며, 개발자가 `javac`를 명시적으로 호출해 모든 소스 파일을 컴파일할 필요가 없습니다.

이 기능 덕분에 작은 프로젝트에서 큰 프로젝트로의 전환이 더 매끄러워지고, 개발자는 빌드 도구를 언제 도입할지 자유롭게 선택할 수 있으며, 빠르게 반복 개발하는 중에 복잡한 프로젝트 구조를 억지로 설정할 필요가 없습니다. 이 기능은 단일 파일 제한을 없애 단일 파일에서 다중 파일 프로그램으로 이어지는 개발 과정을 한층 단순하게 만들며, 특히 프로토타입 개발, 빠른 실험, 초기 프로젝트 탐색 단계에 적합합니다.
