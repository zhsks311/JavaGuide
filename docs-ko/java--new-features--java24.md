---
title: Java 24 새로운 기능 개요
description: JDK 24의 새로운 기능과 변경 사항을 정리하여 Java의 발전을 추적하기 쉽게 합니다.
category: Java
tag:
  - Java새로운기능
head:
  - - meta
    - name: keywords
      content: Java 24,JDK24,JEP 업데이트,언어 기능,GC 개선,플랫폼 강화
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java24.md

JDK 24는 2025년 3월에 출시되었으며, non-LTS(장기 지원이 아닌) 버전입니다. 다음 버전은 2025년 9월에 출시된 LTS 버전인 **JDK 25**입니다.

JDK 24에는 총 24개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 478: Key Derivation Function API (키 파생 함수 API, 프리뷰)](https://openjdk.org/jeps/478)
- [JEP 483: Early Class-File Loading & Linking (클래스 로딩 및 링크 앞당기기)](https://openjdk.org/jeps/483)
- [JEP 484: Class File API (클래스 파일 API)](https://openjdk.org/jeps/484)
- [JEP 485: Stream Gatherers (스트림 개더러)](https://openjdk.org/jeps/485)
- [JEP 486: Disable the Security Manager (Security Manager 영구 비활성화)](https://openjdk.org/jeps/486)
- [JEP 487: Scoped Values (스코프 값, 네 번째 프리뷰)](https://openjdk.org/jeps/487)
- [JEP 495: Simplified Source Files and Instance Main Methods (간소화된 소스 파일과 인스턴스 main 메서드, 네 번째 프리뷰)](https://openjdk.org/jeps/495)
- [JEP 497: Quantum-Resistant Digital Signature Algorithm (ML-DSA) (양자 내성 디지털 서명 알고리즘)](https://openjdk.org/jeps/497)
- [JEP 499: Structured Concurrency (구조적 동시성, 네 번째 프리뷰)](https://openjdk.org/jeps/499)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에 포함된 새로운 기능 수와 출시 시점을 보여줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

## JEP 478: Key Derivation Function API(키 파생 함수 API, 프리뷰)

키 파생 함수 API는 초기 키와 기타 데이터로부터 추가 키를 파생하기 위한 표준 인터페이스를 제공합니다. 암호화, 인증 등 서로 다른 암호화 목적에 맞는 여러 개의 서로 다른 키를 생성할 수 있어, 같은 키를 그대로 반복해서 사용하는 일을 피할 수 있습니다. 이 API는 JDK 24에서 프리뷰 단계입니다.

이 API를 사용하면 개발자는 보안 프로바이더가 구현한 HKDF 같은 키 파생 알고리즘을 사용할 수 있습니다.

```java
// KDF 객체를 생성합니다. HKDF-SHA256 알고리즘을 사용합니다.
KDF hkdf = KDF.getInstance("HKDF-SHA256");

// Extract 및 Expand 파라미터 스펙을 생성
AlgorithmParameterSpec params =
    HKDFParameterSpec.ofExtract()
                     .addIKM(initialKeyMaterial) // 초기 키 재료 설정
                     .addSalt(salt)             // 솔트 값 설정
                     .thenExpand(info, 32);     // 확장 정보와 목표 길이 설정

// 32바이트 AES 키를 파생
SecretKey key = hkdf.deriveKey("AES", params);

// 같은 KDF 객체로 다른 키 파생 작업도 수행할 수 있음
```

## JEP 483: Early Class-File Loading & Linking(클래스 로딩 및 링크 앞당기기)

기존 JVM에서는 애플리케이션이 시작할 때마다 클래스를 동적으로 로드하고 링크해야 합니다. 이 기능은 이미 로드하고 링크한 클래스를 캐시에 저장하여, 이후 시작 시 반복되는 작업을 줄입니다. JEP 483이 제시한 Spring PetClinic 벤치마크에서는 AOT 캐시를 사용했을 때 시작 시간이 최대 약 42%까지 단축되었습니다. 실제 이득은 애플리케이션과 실행 환경에 따라 달라집니다.

이 최적화는 애플리케이션, 라이브러리, 프레임워크의 코드를 수정할 필요는 없지만, 먼저 훈련 실행(training run)을 기록하여 AOT 캐시를 만든 다음 실제 시작 시 그 캐시를 로드해야 합니다. 관련 옵션으로 `-XX:AOTMode=record`, `-XX:AOTConfiguration`, `-XX:AOTMode=create`, `-XX:AOTCache`가 있습니다.

## JEP 484: Class File API(클래스 파일 API)

클래스 파일 API는 JDK 22에서 첫 번째 프리뷰([JEP 457](https://openjdk.org/jeps/457))를, JDK 23에서 두 번째 프리뷰([JEP 466](https://openjdk.org/jeps/466))를 거치며 더욱 다듬어졌습니다. 그리고 마침내 이 기능은 JDK 24에서 정식 기능이 되었습니다.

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

## JEP 485: Stream Gatherers(스트림 개더러)

스트림 개더러 `Stream::gather(Gatherer)`는 강력한 새 기능으로, 개발자가 사용자 정의 중간 연산을 정의하여 더 복잡하고 유연한 데이터 변환을 구현할 수 있게 합니다. `Gatherer` 인터페이스가 이 기능의 핵심이며, 스트림에서 요소를 어떻게 수집하고, 중간 상태를 어떻게 유지하며, 처리 과정에서 결과를 어떻게 생성할지를 정의합니다.

`filter`, `map`, `distinct` 같은 기존 내장 연산과 달리, `Stream::gather`를 사용하면 표준 Stream 연산으로는 처리하기 어려운 작업을 구현할 수 있습니다. 예를 들어 `Stream::gather`로 슬라이딩 윈도우, 사용자 정의 규칙의 중복 제거, 또는 더 복잡한 상태 변환과 집계를 구현할 수 있습니다. 이런 유연성은 Stream API의 활용 범위를 크게 넓혀, 개발자가 더 복잡한 데이터 처리 시나리오에 대응할 수 있게 해 줍니다.

`Stream::gather(Gatherer)`를 기반으로 문자열 길이 기준 중복 제거 로직을 구현한 예입니다.

```java
var result = Stream.of("foo", "bar", "baz", "quux")
                   .gather(Gatherer.ofSequential(
                       HashSet::new, // 상태를 HashSet으로 초기화하여 이미 나온 문자열 길이를 저장
                       (set, str, downstream) -> {
                           if (set.add(str.length())) {
                               return downstream.push(str);
                           }
                           return true; // 스트림 처리를 계속
                       }
                   ))
                   .toList();// 리스트로 변환

// 출력 결과 ==> [foo, quux]
```

## JEP 486: Disable the Security Manager(Security Manager 영구 비활성화)

JDK 24에서는 더 이상 `Security Manager`를 활성화할 수 없으며, `java -Djava.security.manager` 명령으로도 활성화할 수 없습니다. 이는 이 기능을 단계적으로 제거하는 핵심 단계입니다. `Security Manager`는 한때 코드 권한(파일 시스템이나 네트워크 접근, 민감한 파일 읽기/쓰기, 시스템 명령 실행 등)을 제한하는 Java의 중요한 도구였지만, 복잡도가 높고 사용률이 낮으며 유지보수 비용이 크다는 이유로 Java 커뮤니티는 결국 이를 제거하기로 결정했습니다.

## JEP 487: Scoped Values(스코프 값, 네 번째 프리뷰)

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

## JEP 491: Virtual Threads Synchronization Without Pinning(플랫폼 스레드를 고정하지 않는 가상 스레드 동기화)

가상 스레드와 `synchronized`의 동작 방식이 최적화되었습니다. 가상 스레드가 `synchronized` 메서드와 블록에서 블로킹될 때 보통 자신이 점유하던 운영체제 스레드(플랫폼 스레드)를 해제할 수 있어, 플랫폼 스레드를 오래 점유하는 일을 피하고 애플리케이션의 동시성 처리 능력을 높입니다. 이 메커니즘은 "고정(Pinning)", 즉 가상 스레드가 플랫폼 스레드를 오래 점유하여 그 스레드가 다른 가상 스레드를 처리하지 못하게 되는 상황을 방지합니다.

`synchronized`를 사용하는 기존 Java 코드는 수정하지 않고도 가상 스레드의 확장성 이점을 누릴 수 있습니다. 예를 들어 I/O 집약적인 애플리케이션이 기존 플랫폼 스레드를 사용하면 스레드 블로킹 때문에 동시성 처리 능력이 떨어질 수 있습니다. 반면 가상 스레드를 사용하면 `synchronized` 블록에서 블로킹이 발생해도 플랫폼 스레드가 고정되지 않으므로, 플랫폼 스레드가 계속해서 다른 가상 스레드를 처리할 수 있어 전체 동시성 성능이 향상됩니다.

## JEP 493: Linking Run-Time Images Without JMOD Files(JMOD 파일 없이 런타임 이미지 링크)

기본적으로 JDK에는 런타임 이미지(런타임에 필요한 모듈)와 JMOD 파일이 모두 포함되어 있습니다. 이 기능은 jlink 도구가 JDK의 JMOD 파일 없이도 사용자 정의 런타임 이미지를 만들 수 있게 하여, JDK 설치 크기를 약 25% 줄여 줍니다.

참고:

- Jlink는 Java 9와 함께 출시된 새로운 커맨드라인 도구입니다. 개발자가 모듈 기반 Java 애플리케이션을 위한 경량의 맞춤형 JRE를 직접 만들 수 있게 해 줍니다.
- JMOD 파일은 모듈화된 아카이브 파일로, 클래스 파일, 네이티브 라이브러리, 설정 파일, 헤더 파일, 법적 고지 등을 포함할 수 있습니다.

## JEP 495: Simplified Source Files and Instance Main Methods(간소화된 소스 파일과 인스턴스 main 메서드, 네 번째 프리뷰)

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

## JEP 497: Quantum-Resistant Digital Signature Algorithm (ML-DSA)(양자 내성 디지털 서명 알고리즘)

JDK 24는 양자 내성을 갖춘 모듈 격자 기반 디지털 서명 알고리즘(Module-Lattice-Based Digital Signature Algorithm, **ML-DSA**)의 구현을 지원하도록 도입되어, 미래의 양자 컴퓨터가 가져올 수 있는 위협에 대비합니다.

ML-DSA는 미국 국립표준기술연구소(NIST)가 FIPS 204에서 표준화한 양자 내성 알고리즘으로, 디지털 서명과 신원 인증에 사용됩니다.

## JEP 498: Warnings When Using `sun.misc.Unsafe` Memory Access Methods(`sun.misc.Unsafe` 메모리 접근 메서드 사용 시 경고)

JDK 23([JEP 471](https://openjdk.org/jeps/471))은 `sun.misc.Unsafe`의 메모리 접근 메서드를 지원 중단(deprecate)할 것을 제안했으며, 이 메서드들은 향후 버전에서 제거됩니다. JDK 24에서는 `sun.misc.Unsafe`의 메모리 접근 메서드가 처음 호출될 때 런타임이 경고를 출력합니다.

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

## JEP 499: Structured Concurrency(구조적 동시성, 네 번째 프리뷰)

JDK 19에서 구조적 동시성이 인큐베이터 API 형태로 도입되었습니다. JDK 24에서는 이 API가 네 번째 프리뷰 단계에 있으며, 멀티스레드 프로그래밍을 단순화하는 것이 목적이고 `java.util.concurrent`를 대체하려는 것은 아닙니다.

구조적 동시성은 서로 다른 스레드에서 실행되는 여러 작업을 하나의 작업 단위로 취급하여 오류 처리를 단순화하고 신뢰성을 높이며 관측 가능성(observability)을 강화합니다. 즉, 구조적 동시성은 단일 스레드 코드가 가지는 가독성, 유지보수성, 관측 가능성을 그대로 유지합니다.

구조적 동시성의 기본 API는 `StructuredTaskScope`이며, 작업을 여러 개의 동시 하위 작업으로 나누어 각자의 스레드에서 실행하도록 지원합니다. 하위 작업은 메인 작업이 계속 진행되기 전에 반드시 완료되어야 합니다.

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
