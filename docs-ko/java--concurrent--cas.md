---
title: CAS 상세 설명
description: "CAS(Compare-And-Swap) 심층 분석: CAS 원자 연산의 원리, Unsafe 클래스 구현, ABA 문제와 해결 방안, 스핀 락 메커니즘, 비관적 락과의 성능 비교를 자세히 설명합니다."
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: CAS,Compare-And-Swap,원자 연산,ABA 문제,스핀 락,낙관적 락,Unsafe,CAS 원리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/cas.md

낙관적 락과 비관적 락의 소개, 그리고 낙관적 락의 일반적인 구현 방식은 필자가 쓴 [낙관적 락과 비관적 락 상세 설명](https://javaguide.cn/java/concurrent/optimistic-lock-and-pessimistic-lock.html)을 참고하세요.

이 글에서는 Java에서 CAS가 어떻게 구현되는지, 그리고 CAS의 몇 가지 문제점을 주로 소개합니다.

## Java에서 CAS는 어떻게 구현될까?

Java에서 CAS(Compare-And-Swap, 비교 후 교환) 연산을 구현하는 핵심 클래스는 `Unsafe`입니다.

`Unsafe` 클래스는 `sun.misc` 패키지에 있으며, 저수준의 안전하지 않은 연산을 제공하는 클래스입니다. 강력한 기능과 잠재적인 위험성 때문에 보통 JVM 내부나 극도의 성능과 저수준 접근이 필요한 라이브러리에서 사용되며, 일반 개발자가 애플리케이션에서 사용하는 것은 권장하지 않습니다. `Unsafe` 클래스에 대한 자세한 소개는 📌[Java 매직 클래스 Unsafe 상세 설명](https://javaguide.cn/java/basis/unsafe.html)을 참고하세요.

`sun.misc` 패키지의 `Unsafe` 클래스는 `compareAndSwapObject`, `compareAndSwapInt`, `compareAndSwapLong` 메서드를 제공하여 `Object`, `int`, `long` 타입에 대한 CAS 연산을 구현합니다.

```java
/**
 * 객체 필드의 값을 원자적으로 갱신합니다.
 *
 * @param o        조작할 객체
 * @param offset   객체 필드의 메모리 오프셋
 * @param expected 기대하는 이전 값
 * @param x        설정할 새 값
 * @return 값이 성공적으로 갱신되면 true, 아니면 false를 반환합니다
 */
boolean compareAndSwapObject(Object o, long offset, Object expected, Object x);

/**
 * int 타입 객체 필드의 값을 원자적으로 갱신합니다.
 */
boolean compareAndSwapInt(Object o, long offset, int expected, int x);

/**
 * long 타입 객체 필드의 값을 원자적으로 갱신합니다.
 */
boolean compareAndSwapLong(Object o, long offset, long expected, long x);
```

JDK 8에서 `Unsafe`가 제공하는 이러한 CAS 메서드는 `native` 메서드입니다. Java 코드는 이 메서드들로 원자적인 비교 후 교환 의미론을 표현하고, HotSpot은 보통 관련 호출을 JVM 내부 함수(intrinsic)로 인식한 뒤 대상 프로세서가 지원하는 원자 명령어나 그에 준하는 구현으로 매핑합니다. 구체적인 구현은 JVM과 CPU 아키텍처에 따라 다르며, 단순히 "JNI로 C++ 인라인 어셈블리를 호출한다"고 요약할 수는 없습니다.

`java.util.concurrent.atomic` 패키지는 원자 연산을 위한 여러 클래스를 제공합니다.

![JUC 원자 클래스 개요](https://oss.javaguide.cn/github/javaguide/java/JUC%E5%8E%9F%E5%AD%90%E7%B1%BB%E6%A6%82%E8%A7%88.png)

이러한 Atomic 원자 클래스의 소개와 사용법은 [Atomic 원자 클래스 정리](https://javaguide.cn/java/concurrent/atomic-classes.html)를 참고하세요.

Atomic 클래스는 CAS 낙관적 락에 의존해 메서드의 원자성을 보장하며, `synchronized` 블록이나 `ReentrantLock` 같은 전통적인 락 메커니즘을 사용하지 않아도 됩니다.

`AtomicInteger`는 Java의 원자 클래스 중 하나로, 주로 `int` 타입 변수에 대한 원자 연산에 사용됩니다. 아래 JDK 8 구현은 `Unsafe`가 제공하는 저수준 원자 연산 메서드를 활용합니다. 더 최신 JDK에서는 관련 API와 내부 구현 세부 사항이 다를 수 있으며, 애플리케이션 코드에서도 표준 `VarHandle`로 원자적 접근 의미론을 표현할 수 있습니다.

이제 `AtomicInteger`의 핵심 소스 코드(JDK 1.8)를 살펴보면서, Java가 `Unsafe` 클래스의 메서드를 사용해 원자 연산을 구현하는 방식을 설명하겠습니다.

`AtomicInteger`의 핵심 소스 코드는 다음과 같습니다.

```java
// Unsafe 인스턴스를 가져옵니다
private static final Unsafe unsafe = Unsafe.getUnsafe();
private static final long valueOffset;

static {
    try {
        // AtomicInteger 클래스에서 "value" 필드의 메모리 오프셋을 가져옵니다
        valueOffset = unsafe.objectFieldOffset
            (AtomicInteger.class.getDeclaredField("value"));
    } catch (Exception ex) { throw new Error(ex); }
}
// "value" 필드의 가시성을 보장합니다
private volatile int value;

// 현재 값이 기대값과 같으면 값을 newValue로 원자적으로 설정합니다
// Unsafe#compareAndSwapInt 메서드로 CAS 연산을 수행합니다
public final boolean compareAndSet(int expect, int update) {
    return unsafe.compareAndSwapInt(this, valueOffset, expect, update);
}

// 현재 값에 delta를 원자적으로 더하고 이전 값을 반환합니다
public final int getAndAdd(int delta) {
    return unsafe.getAndAddInt(this, valueOffset, delta);
}

// 현재 값에 1을 원자적으로 더하고 더하기 전의 값(이전 값)을 반환합니다
// Unsafe#getAndAddInt 메서드로 CAS 연산을 수행합니다.
public final int getAndIncrement() {
    return unsafe.getAndAddInt(this, valueOffset, 1);
}

// 현재 값에서 1을 원자적으로 빼고 빼기 전의 값(이전 값)을 반환합니다
public final int getAndDecrement() {
    return unsafe.getAndAddInt(this, valueOffset, -1);
}
```

`Unsafe#getAndAddInt` 소스 코드:

```java
// 정수 값을 원자적으로 가져오고 증가시킵니다
public final int getAndAddInt(Object o, long offset, int delta) {
    int v;
    do {
        // volatile 방식으로 객체 o의 메모리 오프셋 offset 위치의 정수 값을 가져옵니다
        v = getIntVolatile(o, offset);
    } while (!compareAndSwapInt(o, offset, v, v + delta));
    // 이전 값을 반환합니다
    return v;
}
```

보다시피 `getAndAddInt`는 `do-while` 루프를 사용합니다. `compareAndSwapInt` 연산이 실패하면 성공할 때까지 계속 재시도합니다. 즉 `getAndAddInt` 메서드는 `compareAndSwapInt` 메서드로 `value` 값을 갱신하려고 시도하고, 갱신에 실패하면(그사이 다른 스레드가 현재 값을 수정한 경우) 현재 값을 다시 가져와 갱신을 재시도하며, 성공할 때까지 이를 반복합니다.

CAS 연산은 동시성 충돌 때문에 실패할 수 있으므로 보통 `while` 루프와 함께 사용하여, 실패하면 성공할 때까지 계속 재시도합니다. 이것이 바로 **스핀 락 메커니즘**입니다.

## CAS 알고리즘에는 어떤 문제가 있을까?

ABA 문제는 CAS 알고리즘에서 가장 흔한 문제입니다.

### ABA 문제

어떤 변수 V를 처음 읽었을 때 값이 A였고, 값을 대입하려는 시점에도 여전히 A인 것을 확인했다면, 그 값이 다른 스레드에 의해 수정된 적이 없다고 말할 수 있을까요? 당연히 그렇지 않습니다. 그 사이에 값이 다른 값으로 바뀌었다가 다시 A로 돌아왔을 수 있고, 그러면 CAS 연산은 값이 한 번도 수정되지 않았다고 잘못 판단합니다. 이 문제를 CAS 연산의 **"ABA" 문제**라고 합니다.

ABA 문제의 해결 방법은 변수 앞에 **버전 번호나 타임스탬프**를 덧붙이는 것입니다. JDK 1.5 이후의 `AtomicStampedReference` 클래스가 ABA 문제를 해결하기 위한 것으로, 이 클래스의 `compareAndSet()` 메서드는 먼저 현재 참조가 기대하는 참조와 같은지, 그리고 현재 스탬프가 기대하는 스탬프와 같은지 검사합니다. 모두 같으면 해당 참조와 스탬프의 값을 주어진 갱신 값으로 원자적으로 설정합니다.

```java
public boolean compareAndSet(V   expectedReference,
                             V   newReference,
                             int expectedStamp,
                             int newStamp) {
    Pair<V> current = pair;
    return
        expectedReference == current.reference &&
        expectedStamp == current.stamp &&
        ((newReference == current.reference &&
          newStamp == current.stamp) ||
         casPair(current, Pair.of(newReference, newStamp)));
}
```

### 루프 시간이 길어지면 오버헤드가 크다

CAS는 재시도를 위해 스핀 연산을 자주 사용합니다. 즉 성공하지 못하면 성공할 때까지 계속 루프를 도는 것입니다. 오랫동안 성공하지 못하면 CPU에 매우 큰 실행 오버헤드를 줍니다.

JVM이 프로세서가 제공하는 `pause` 명령어를 지원할 수 있다면 스핀 연산의 효율이 어느 정도 향상됩니다. `pause` 명령어에는 두 가지 중요한 역할이 있습니다.

1. **파이프라인 명령어 실행 지연**: `pause` 명령어는 명령어 실행을 지연시켜 CPU의 자원 소모를 줄일 수 있습니다. 구체적인 지연 시간은 프로세서 구현 버전에 따라 다르며, 일부 프로세서에서는 지연 시간이 0일 수도 있습니다.
2. **메모리 순서 충돌 방지**: 루프를 빠져나올 때 `pause` 명령어는 메모리 순서 충돌로 인해 CPU 파이프라인이 비워지는 것을 막아 CPU의 실행 효율을 높일 수 있습니다.

### 하나의 공유 변수에 대한 원자 연산만 보장할 수 있다

CAS 연산은 단일 공유 변수에만 유효합니다. 여러 공유 변수를 다뤄야 할 때 CAS는 무력합니다. 다만 JDK 1.5부터 Java는 `AtomicReference` 클래스를 제공하여 참조 객체 단위의 원자성을 보장할 수 있게 되었습니다. 여러 변수를 하나의 객체에 담아 `AtomicReference`로 CAS 연산을 수행할 수 있습니다.

`AtomicReference` 방식 외에도 락을 사용해 보장할 수 있습니다.

## 정리

Java에서는 원자 클래스, `VarHandle` 등의 API로 CAS 연산을 표현할 수 있고, JVM이 이를 대상 플랫폼에 맞게 프로세서가 지원하는 원자 명령어나 그에 준하는 메커니즘으로 구현합니다. 구체적인 구현은 JVM과 CPU 아키텍처에 따라 다르며, Java 사양이 JNI나 특정 어셈블리 작성 방식으로 한정하지 않습니다.

CAS는 효율적인 락 프리(lock-free) 특성을 갖지만, ABA 문제와 루프 시간이 길어질 때의 큰 오버헤드 같은 문제에도 유의해야 합니다.
