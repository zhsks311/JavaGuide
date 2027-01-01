---
title: Java 25 새로운 기능 개요
description: JDK 25의 주요 새 기능과 프리뷰 변경 사항을 살펴보며, 동시성, GC, 언어/플랫폼 개선에 주목합니다.
category: Java
tag:
  - Java새로운기능
head:
  - - meta
    - name: keywords
      content: Java 25,JDK25,LTS,스코프 값,컴팩트 객체 헤더,세대별 Shenandoah,모듈 임포트,구조적 동시성
---

JDK 25는 2025년 9월 16일에 출시되었으며, 이정표가 될 만큼 매우 중요한 버전입니다.

JDK 25는 Oracle을 비롯한 대부분의 JDK 배포사에서 LTS(장기 지원 버전)로 지정했습니다. Oracle의 현재 LTS 버전은 JDK 8, JDK 11, JDK 17, JDK 21, JDK 25입니다.

JDK 25에는 총 18개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 506: Scoped Values (스코프 값)](https://openjdk.org/jeps/506)
- [JEP 512: Compact Source Files and Instance Main Methods (컴팩트 소스 파일과 인스턴스 main 메서드)](https://openjdk.org/jeps/512)
- [JEP 519: Compact Object Headers (컴팩트 객체 헤더)](https://openjdk.org/jeps/519)
- [JEP 521: Generational Shenandoah (세대별 Shenandoah GC)](https://openjdk.org/jeps/521)
- [JEP 507: Primitive Types in Patterns, instanceof, and switch (패턴 매칭의 원시 타입 지원, 세 번째 프리뷰)](https://openjdk.org/jeps/507)
- [JEP 505: Structured Concurrency (구조적 동시성, 다섯 번째 프리뷰)](https://openjdk.org/jeps/505)
- [JEP 511: Module Import Declarations (모듈 임포트 선언)](https://openjdk.org/jeps/511)
- [JEP 513: Flexible Constructor Bodies (유연한 생성자 본문)](https://openjdk.org/jeps/513)
- [JEP 508: Vector API (벡터 API, 열 번째 인큐베이션)](https://openjdk.org/jeps/508)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에 포함된 새로운 기능 수와 출시 시점을 보여줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

## JDK 25

### JEP 506: 스코프 값

JDK 25에서 스코프 값(`ScopedValue`)이 정식 API가 되었습니다. 스코프 값을 사용하면 호출 체인에 있는 메서드들이 컨텍스트를 공유할 수 있습니다. 직접 정리해야 하는 `ThreadLocal` 방식과 달리, `ScopedValue`의 바인딩은 스코프를 벗어날 때 자동으로 복원됩니다.

```java
private static final ScopedValue<Integer> V = ScopedValue.newInstance();

static void example() {
    ScopedValue.where(V, 10).run(() -> {
        System.out.println(V.get()); // 10
        ScopedValue.where(V, 20).run(() -> {
            System.out.println(V.get()); // 20
        });
        System.out.println(V.get()); // 10
    });
    System.out.println(V.isBound()); // false
}
```

바깥쪽에서 `V`를 10에 바인딩합니다. 안쪽에서는 같은 `V`를 20에 일시적으로 바인딩하며, 안쪽을 빠져나온 뒤 바깥쪽에서 `V.get()`을 호출하면 여전히 10이 보입니다. 가장 바깥쪽이 끝나면 `V`는 처음의 바인딩되지 않은 상태로 돌아갑니다.

![안쪽에서 V를 10에서 20으로 일시적으로 다시 바인딩하고, 안쪽을 빠져나오면 10으로 복원되며, 바깥쪽을 빠져나오면 V가 다시 바인딩되지 않은 상태가 됨](./images/java25/scoped-value-rebinding.svg)

안쪽에서 `StructuredTaskScope.open()`을 호출하면 태스크 스코프가 그 시점의 바인딩을 캡처합니다. 같은 바인딩 아래에서 `fork()`를 호출하면 하위 작업도 20을 읽을 수 있습니다. 여기서 사용한 구조적 동시성 API는 JDK 25에서 아직 프리뷰 단계입니다.

### JEP 512: 컴팩트 소스 파일과 인스턴스 main 메서드

이 기능은 [JEP 445](https://openjdk.org/jeps/445 "JEP 445")(JDK 21)에서 처음 프리뷰가 제안되었고, 이후 JDK 22, JDK 23, JDK 24를 거치며 개선 및 보완되어 마침내 JDK 25에서 정식 기능이 되었습니다.

이 개선은 간단한 Java 프로그램을 작성하는 절차를 크게 단순화합니다. 최상위 `public class`가 없는 파일 하나에 클래스와 main 메서드를 함께 작성할 수 있고, `main` 메서드가 static이 아닌 인스턴스 메서드가 될 수도 있습니다.

```java
class HelloWorld {
    void main() {
        System.out.println("Hello, World!");
    }
}
```

더 단순화한 형태입니다.

```java
void main() {
    System.out.println("Hello, World!");
}
```

이는 Java의 학습 장벽을 낮추고 작은 프로그램이나 스크립트를 작성하는 효율을 높이기 위한 큰 걸음입니다. 초보자는 더 이상 `public static void main(String[] args)`라는 길고 복잡한 선언을 이해할 필요가 없습니다. 빠른 프로토타입 검증과 스크립트 작성에서도 Java가 더 매력적인 선택지가 됩니다.

### JEP 519: 컴팩트 객체 헤더

이 기능은 [JEP 450](https://openjdk.org/jeps/450 "JEP 450")(JDK 24)에서 실험적 기능으로 도입되었고, JDK 25에서 정식 기능이 되었습니다.

객체 헤더의 내부 구조를 최적화하여, 64비트 아키텍처의 HotSpot 가상 머신에서 객체 헤더 크기를 기존 96~128비트(12~16바이트)에서 64비트(8바이트)로 줄입니다. 그 결과 힙 메모리 사용량 감소, 배포 밀도 향상, 데이터 지역성 강화 효과를 얻습니다.

컴팩트 객체 헤더가 JVM의 기본 객체 헤더 레이아웃이 된 것은 아니며, 명시적인 설정으로 활성화해야 합니다.

- JDK 24에서는 커맨드라인 옵션 조합으로 활성화해야 합니다.
  `$ java -XX:+UnlockExperimentalVMOptions -XX:+UseCompactObjectHeaders ...`
- JDK 25 이후에는 `-XX:+UseCompactObjectHeaders`만으로 활성화할 수 있습니다.

### JEP 521: 세대별 Shenandoah GC

Shenandoah GC는 JDK 12에서 실험적 기능으로 도입되었고 JDK 15에서 정식 제품 기능이 되었습니다. 기본적으로 꺼져 있으며 `-XX:+UseShenandoahGC`로 활성화할 수 있습니다.

Shenandoah는 Red Hat이 주도해 개발한 저지연(low-pause) 가비지 컬렉터로, 힙이 클 때도 힙 크기와 비교적 무관하게 짧은 중단 시간을 유지하는 것을 목표로 합니다.

기존 Shenandoah는 힙 전체에 대해 동시 마킹과 컴팩션(정리)을 수행합니다. 중단 시간은 매우 짧지만, Young 영역 객체를 처리하는 효율은 세대별 GC보다 떨어집니다. 세대 구분을 도입하면 Shenandoah는 Young 영역에 있는 "금방 생겼다 사라지는" 많은 객체를 더 자주, 더 효율적으로 회수할 수 있어, 극히 낮은 중단 시간을 유지하면서도 더 높은 처리량과 더 낮은 CPU 오버헤드를 얻게 됩니다.

Shenandoah GC는 명령어 옵션으로 활성화해야 합니다.

- JDK 24에서는 커맨드라인 옵션 조합으로 활성화해야 합니다. `-XX:+UseShenandoahGC -XX:+UnlockExperimentalVMOptions -XX:ShenandoahGCMode=generational`
- JDK 25 이후에는 `-XX:+UseShenandoahGC -XX:ShenandoahGCMode=generational`만으로 활성화할 수 있습니다.

### JEP 507: 패턴 매칭의 원시 타입 지원(세 번째 프리뷰)

이 기능은 [JEP 455](https://openjdk.org/jeps/455 "JEP 455")(JDK 23)에서 처음 프리뷰가 제안되었습니다.

패턴 매칭은 `switch`와 `instanceof` 문에서 모든 원시 데이터 타입(`int`, `double`, `boolean` 등)을 처리할 수 있습니다.

```java
static void test(Object obj) {
    if (obj instanceof int i) {
        System.out.println("int 타입입니다: " + i);
    }
}
```

이렇게 하면 객체 타입을 다룰 때처럼 원시 타입에 대해서도 더 안전하고 간결하게 타입 매칭과 변환을 할 수 있어, Java의 보일러플레이트 코드가 한층 줄어듭니다.

### JEP 505: 구조적 동시성(다섯 번째 프리뷰)

JDK 19에서 구조적 동시성이 인큐베이터 API 형태로 도입되었습니다. JDK 25에서는 이 API가 다섯 번째 프리뷰 단계에 있으며, 멀티스레드 프로그래밍을 단순화하는 것이 목적이고 `java.util.concurrent`를 대체하려는 것은 아닙니다.

구조적 동시성은 서로 다른 스레드에서 실행되는 여러 작업을 하나의 작업 단위로 취급하여 오류 처리를 단순화하고 신뢰성을 높이며 관측 가능성(observability)을 강화합니다. 즉, 구조적 동시성은 단일 스레드 코드가 가지는 가독성, 유지보수성, 관측 가능성을 그대로 유지합니다.

구조적 동시성의 기본 API는 `StructuredTaskScope`이며, 작업을 여러 개의 동시 하위 작업으로 나누어 각자의 스레드에서 실행하도록 지원합니다. 하위 작업은 메인 작업이 계속 진행되기 전에 반드시 완료되어야 합니다.

`StructuredTaskScope`의 기본 사용법은 다음과 같습니다.

```java
    try (var scope = StructuredTaskScope.open()) {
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

### JEP 511: 모듈 임포트 선언

이 기능은 [JEP 476](https://openjdk.org/jeps/476 "JEP 476")(JDK 23)에서 처음 프리뷰가 제안되었고, 이후 [JEP 494](https://openjdk.org/jeps/494 "JEP 494")(JDK 24)에서 보완되어 JDK 25에서 정식 기능이 되었습니다.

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

### JEP 513: 유연한 생성자 본문

이 기능은 [JEP 447](https://openjdk.org/jeps/447 "JEP 447")(JDK 22)에서 처음 프리뷰가 제안되었고, 이후 [JEP 482 ](https://openjdk.org/jeps/482 "JEP 482 ")(JDK 23)와 [JEP 492](https://openjdk.org/jeps/492 "JEP 492")(JDK 24)에서 프리뷰를 거쳐 JDK 25에서 정식 기능이 되었습니다.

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

### JEP 508: 벡터 API(열 번째 인큐베이션)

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

아직 인큐베이션 중이지만, 열 번째 반복에 이르렀다는 사실만으로도 그 중요성을 충분히 보여 줍니다. 이를 통해 Java는 과학 계산, 머신러닝, 빅데이터 처리 같은 성능에 민감한 분야에서 C++ 같은 네이티브 언어에 근접하거나 견줄 만한 성능의 코드를 작성할 수 있습니다. 이는 Java가 고성능 컴퓨팅 분야에서 경쟁력을 유지하는 데 핵심이 되는 기능입니다.
