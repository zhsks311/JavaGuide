---
title: Java 19 새로운 기능 개요
description: JDK 19의 프리뷰 기능과 동시성 관련 업데이트를 소개하며, 이후 가상 스레드의 토대가 된 내용을 다룹니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 19,JDK19,가상 스레드 프리뷰,구조적 동시성,외부 함수 API,JEP
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java19.md

JDK 19는 2022년 9월 20일에 정식 출시되었으며 장기 지원 버전이 아닙니다.

JDK 19에는 총 7개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 424: Foreign Function & Memory API (외부 함수 및 메모리 API)](https://openjdk.org/jeps/424) (프리뷰)
- [JEP 425: Virtual Threads (가상 스레드)](https://openjdk.org/jeps/425) (프리뷰)
- [JEP 426: Vector API (벡터 API)](https://openjdk.java.net/jeps/426) (네 번째 인큐베이션)
- [JEP 428: Structured Concurrency (구조적 동시성)](https://openjdk.org/jeps/428) (인큐베이션)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

## JEP 424: 외부 함수 및 메모리 API (프리뷰)

Java 프로그램은 이 API를 통해 Java 런타임 외부의 코드 및 데이터와 상호 운용할 수 있습니다. 외부 함수(즉 JVM 밖의 코드)를 효율적으로 호출하고 외부 메모리(즉 JVM이 관리하지 않는 메모리)에 안전하게 접근함으로써, 이 API는 JNI처럼 위험하고 취약하지 않으면서 Java 프로그램이 네이티브 라이브러리를 호출하고 네이티브 데이터를 처리할 수 있게 합니다.

외부 함수 및 메모리 API는 Java 17에서 [JEP 412](https://openjdk.java.net/jeps/412)로 제안되어 첫 번째 인큐베이션을 했습니다. 두 번째 인큐베이션은 [JEP 419](https://openjdk.org/jeps/419)로 제안되어 Java 18에 통합되었고, 프리뷰는 [JEP 424](https://openjdk.org/jeps/424)로 제안되어 Java 19에 통합되었습니다.

외부 함수 및 메모리 API가 나오기 전에는 다음과 같았습니다.

- Java는 [`sun.misc.Unsafe`](https://hg.openjdk.java.net/jdk/jdk/file/tip/src/jdk.unsupported/share/classes/sun/misc/Unsafe.java)를 통해 저수준의 안전하지 않은 작업(시스템 메모리 자원에 직접 접근, 메모리 자원을 직접 관리 등)을 수행하는 메서드를 제공했습니다. `Unsafe` 클래스는 Java 언어가 C 언어의 포인터처럼 메모리 공간을 다루는 능력을 갖게 해 주는 동시에 Java 언어의 안전하지 않음도 높였고, `Unsafe` 클래스를 잘못 사용하면 프로그램에 오류가 생길 확률이 커집니다.
- Java 1.1부터 Java Native Interface(JNI)로 네이티브 메서드 호출을 지원했지만 쓰기 편하지 않았습니다. JNI는 구현이 지나치게 복잡하고 절차가 번거로우며(구체적인 절차는 이 글을 참고하세요: [Guide to JNI (Java Native Interface)](https://www.baeldung.com/jni)), JVM의 언어 안전 메커니즘의 통제를 받지 않아 Java 언어의 플랫폼 독립적 특성에 영향을 줍니다. 또한 JNI 메서드 호출은 인라이닝 같은 흔한 JIT 최적화의 혜택을 받지 못하므로 JNI의 성능도 좋지 않습니다. [JNA](https://github.com/java-native-access/jna), [JNR](https://github.com/jnr/jnr-ffi), [JavaCPP](https://github.com/bytedeco/javacpp) 같은 프레임워크가 JNI를 개선했지만 효과는 여전히 만족스럽지 않았습니다.

외부 함수 및 메모리 API의 도입은 Java가 외부 함수와 외부 메모리에 접근할 때의 여러 불편함을 해결하기 위한 것입니다.

Foreign Function & Memory API (FFM API)가 정의하는 클래스와 인터페이스는 다음과 같습니다.

- 외부 메모리 할당: `MemorySegment`, `MemoryAddress`, `SegmentAllocator`
- 구조화된 외부 메모리 조작 및 접근: `MemoryLayout`, `VarHandle`
- 외부 메모리 할당 및 해제 제어: `MemorySession`
- 외부 함수 호출: `Linker`, `FunctionDescriptor`, `SymbolLookup`

다음은 FFM API 사용 예시입니다. 이 코드는 C 라이브러리 함수 `radixsort`의 메서드 핸들을 얻은 뒤, 이를 사용해 Java 배열의 문자열 네 개를 정렬합니다.

```java
// 1. C 라이브러리 경로에서 외부 함수를 찾는다
Linker linker = Linker.nativeLinker();
SymbolLookup stdlib = linker.defaultLookup();
MethodHandle radixSort = linker.downcallHandle(
                             stdlib.lookup("radixsort"), ...);
// 2. 힙 안의 메모리를 할당하여 문자열 네 개를 저장한다
String[] javaStrings   = { "mouse", "cat", "dog", "car" };
// 3. 힙 밖의 메모리를 할당하여 포인터 네 개를 저장한다
SegmentAllocator allocator = implicitAllocator();
MemorySegment offHeap  = allocator.allocateArray(ValueLayout.ADDRESS, javaStrings.length);
// 4. 문자열을 힙 안에서 힙 밖으로 복사한다
for (int i = 0; i < javaStrings.length; i++) {
    // 힙 밖에 문자열을 할당한 다음 그 문자열을 가리키는 포인터를 저장한다
    MemorySegment cString = allocator.allocateUtf8String(javaStrings[i]);
    offHeap.setAtIndex(ValueLayout.ADDRESS, i, cString);
}
// 5. 외부 함수를 호출하여 힙 밖의 데이터를 정렬한다
radixSort.invoke(offHeap, javaStrings.length, MemoryAddress.NULL, '\0');
// 6. (재정렬된) 문자열을 힙 밖에서 힙 안으로 복사한다
for (int i = 0; i < javaStrings.length; i++) {
    MemoryAddress cStringPtr = offHeap.getAtIndex(ValueLayout.ADDRESS, i);
    javaStrings[i] = cStringPtr.getUtf8String(0);
}
assert Arrays.equals(javaStrings, new String[] {"car", "cat", "dog", "mouse"});  // true
```

## JEP 425: 가상 스레드 (프리뷰)

가상 스레드(Virtual Thread)는 OS가 아니라 JDK가 구현한 경량 스레드로, 많은 가상 스레드가 같은 운영체제 스레드를 공유하며 가상 스레드의 수는 운영체제 스레드의 수보다 훨씬 많을 수 있습니다.

가상 스레드는 Go의 Goroutine, Erlang의 프로세스처럼 다른 멀티스레드 언어에서 이미 매우 유용하다고 입증되었습니다.

가상 스레드는 보통 작업마다 운영체제 스레드를 만들거나 전환할 필요가 없으므로, 블로킹 작업이 많을 때 생기는 스레드 자원 및 스케줄링 오버헤드를 줄이고, 처리량이 높은 동시성 애플리케이션을 작성, 유지보수, 관찰하는 수고를 덜어 줍니다.

즈후(Zhihu)에 Java 19 가상 스레드에 관한 토론이 있으니 관심 있다면 살펴보세요: <https://www.zhihu.com/question/536743167>.

Java 가상 스레드의 자세한 해설과 원리는 다음 글들을 참고하세요.

- [가상 스레드 원리 및 성능 분석 | Dewu 기술팀 (중국어 글)](https://mp.weixin.qq.com/s/vdLXhZdWyxc6K-D3Aj03LA)
- [Java 19 정식 GA! 가상 스레드가 시스템 처리량을 크게 높이는 방법 (중국어 글)](https://mp.weixin.qq.com/s/yyApBXxpXxVwttr01Hld6Q)
- [가상 스레드 - VirtualThread 소스 코드 분석 (중국어 글)](https://www.cnblogs.com/throwable/p/16758997.html)

## JEP 426: 벡터 API (네 번째 인큐베이션)

벡터(Vector) API는 [JEP 338](https://openjdk.java.net/jeps/338)에서 처음 제안되어 [인큐베이터 API](http://openjdk.java.net/jeps/11)로 Java 16에 통합되었습니다. 두 번째 인큐베이션은 [JEP 414](https://openjdk.java.net/jeps/414)로 제안되어 Java 17에, 세 번째 인큐베이션은 [JEP 417](https://openjdk.java.net/jeps/417)로 제안되어 Java 18에, 네 번째는 [JEP 426](https://openjdk.java.net/jeps/426)으로 제안되어 Java 19에 통합되었습니다.

[Java 18 새로운 기능 개요](java--new-features--java18.md)에서 벡터 API를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.

## JEP 428: 구조적 동시성 (인큐베이션)

JDK 19는 구조적 동시성을 도입했습니다. 구조적 동시성은 멀티스레드 프로그래밍 방식으로, 구조적 동시성 API를 통해 멀티스레드 프로그래밍을 단순화하려는 것이며 `java.util.concurrent`를 대체하려는 것이 아닙니다. 현재는 인큐베이터 단계입니다.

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
