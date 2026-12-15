---
title: Java 동시성 면접 단골 질문 정리(중)
description: "Java 동시성 심화 면접 질문: synchronized와 ReentrantLock의 차이, volatile의 가시성 보장, JMM 메모리 모델, happens-before 원칙 등 동시성 프로그래밍의 핵심 메커니즘을 깊이 있게 분석합니다."
category: Java
tag:
  - Java동시성
head:
  - - meta
    - name: keywords
      content: synchronized,ReentrantLock,volatile,JMM,happens-before,가시성,원자성,순서성,동시성 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/java-concurrent-questions-02.md

## ⭐️ JMM(Java 메모리 모델)

JMM(Java 메모리 모델) 관련 질문은 비교적 많고 중요하기 때문에, JMM 관련 지식과 질문을 따로 한 편의 글로 정리했습니다: [JMM(Java 메모리 모델) 상세 설명](https://javaguide.cn/java/concurrent/jmm.html).

## ⭐️ volatile 키워드

### 변수의 가시성은 어떻게 보장하나요?

Java에서 `volatile` 키워드는 변수의 가시성을 보장합니다. 어떤 `volatile` 변수에 대한 쓰기는 이후 같은 변수에 대한 읽기보다 happens-before 관계이므로, 읽는 스레드는 해당 쓰기 결과와, 쓰기 이전에 happens-before 전이성으로 전달되는 결과를 볼 수 있습니다. 이것은 JMM이 규정한 의미론이며, 매 접근마다 CPU 캐시를 우회해 물리적 메인 메모리를 직접 읽고 쓰도록 요구한다는 뜻은 아닙니다.

![JMM(Java 메모리 모델)](https://oss.javaguide.cn/github/javaguide/java/concurrent/jmm.png)

![JMM(Java 메모리 모델)이 메인 메모리에서 읽기를 강제함](https://oss.javaguide.cn/github/javaguide/java/concurrent/jmm2.png)

`volatile` 키워드는 Java 언어에만 있는 것은 아니지만, 언어마다 의미가 다릅니다. Java의 `volatile`은 JMM이 정의한 가시성과 순서성 보장이며, "CPU 캐시를 비활성화한다"는 식으로 설명해서는 안 됩니다.

`volatile` 키워드는 데이터의 가시성은 보장하지만 데이터의 원자성은 보장하지 못합니다. `synchronized` 키워드는 둘 다 보장합니다.

### 명령어 재정렬은 어떻게 금지하나요?

**Java에서 `volatile` 키워드는 변수의 가시성을 보장하는 것 외에, JVM의 명령어 재정렬(Instruction Reordering)을 막는 중요한 역할도 합니다.** 변수를 **`volatile`**로 선언하면, 그 변수를 읽고 쓸 때 특정 **메모리 장벽(Memory Barrier)** 을 삽입하는 방식으로 명령어 재정렬을 금지합니다.

Java에서 `Unsafe` 클래스는 운영체제 하위 계층의 차이를 감춘, 바로 쓸 수 있는 메모리 장벽 관련 메서드 세 가지를 제공합니다:

```java
public native void loadFence();
public native void storeFence();
public native void fullFence();
```

이론적으로는 이 세 메서드로도 `volatile`이 재정렬을 금지하는 것과 같은 효과를 낼 수 있지만, 조금 더 번거롭습니다.

#### 4가지 메모리 장벽 유형

JVM 구현을 설명할 때는 제약해야 할 재정렬 관계를 기술하기 위해 보통 다음 4가지 메모리 장벽을 사용합니다. 이는 이해하기 쉬운 구현 계층의 모델일 뿐, JLS가 JVM에 어떤 구체적인 장벽 명령어를 하나하나 삽입해야 한다고 규정한 것은 아닙니다:

| 장벽 유형      | 명령어 예시                  | 설명                                                                                                                                                                                                             |
| -------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **LoadLoad**   | `Load1; LoadLoad; Load2`     | `Load1`의 읽기 연산이 `Load2` 및 그 이후의 읽기 연산보다 먼저 완료되도록 보장합니다                                                                                                                              |
| **StoreStore** | `Store1; StoreStore; Store2` | 두 쓰기 연산의 순서를 제약하여, `Store1`의 효과가 `Store2`보다 늦게 다른 프로세서에 보이는 일이 없도록 합니다                                                                                                    |
| **LoadStore**  | `Load1; LoadStore; Store2`   | `Load1`의 읽기 연산이 `Store2` 및 그 이후의 쓰기 연산이 메모리에 반영되기 전에 완료되도록 보장합니다                                                                                                             |
| **StoreLoad**  | `Store1; StoreLoad; Load2`   | `Store1`의 쓰기 연산이 `Load2` 및 그 이후의 읽기 연산보다 먼저 다른 프로세서에 보이도록 보장합니다. `StoreLoad` 장벽은 네 가지 장벽 중 오버헤드가 가장 크며, 나머지 세 장벽의 효과를 모두 가지므로 **Full Barrier**라고도 합니다 |

#### volatile 읽기/쓰기 연산의 메모리 장벽 삽입 전략

다음은 `volatile` 의미론을 이해하기 쉽게 보여 주는 보수적인 장벽 삽입 전략입니다. 실제 JVM은 대상 프로세서의 메모리 모델에 따라 구체적인 장벽을 선택·병합·생략할 수 있으며, 최종 동작이 JMM을 만족하기만 하면 됩니다:

**volatile 쓰기 연산의 메모리 장벽 삽입 전략:**

모든 volatile 쓰기 연산의 **앞**에 `StoreStore` 장벽을, **뒤**에 `StoreLoad` 장벽을 삽입합니다.

```
StoreStore 장벽
volatile 쓰기 연산
StoreLoad 장벽
```

- 앞쪽의 `StoreStore` 장벽: `volatile` 쓰기 이전의 일반 쓰기가 해당 `volatile` 쓰기 뒤로 재정렬되지 않도록 보장합니다.
- 뒤쪽의 `StoreLoad` 장벽: volatile 쓰기 이후, 쓰여진 값이 뒤따르는 volatile 읽기/쓰기 연산에 보이도록 보장합니다. 오버헤드가 가장 큰 장벽이지만 가장 핵심적인 장벽이기도 합니다. volatile 쓰기가 뒤따를 수 있는 volatile 읽기/쓰기 연산과 재정렬되는 것을 막기 때문입니다.

**volatile 읽기 연산의 메모리 장벽 삽입 전략:**

모든 volatile 읽기 연산의 **뒤**에 `LoadLoad` 장벽과 `LoadStore` 장벽을 삽입합니다.

```
volatile 읽기 연산
LoadLoad 장벽
LoadStore 장벽
```

- `LoadLoad` 장벽: volatile 읽기 이후의 일반 읽기 연산이 volatile 읽기 앞으로 재정렬되지 않도록 보장합니다.
- `LoadStore` 장벽: volatile 읽기 이후의 일반 쓰기 연산이 volatile 읽기 앞으로 재정렬되지 않도록 보장합니다.

이렇게 volatile 쓰기-읽기 조합은 **락의 해제-획득**과 비슷한 의미론을 만듭니다. **volatile 쓰기 이전의 모든 연산 결과는, 이후 그 volatile 변수를 읽은 다음에 이어지는 모든 연산에 보입니다.**

이제 흔한 면접 질문을 예로 들어 `volatile` 키워드가 명령어 재정렬을 금지하는 효과를 설명하겠습니다.

면접에서 면접관은 종종 이렇게 말합니다. "싱글톤 패턴 알고 있나요? 직접 손으로 작성해 보세요! 더블 체크 락 방식으로 싱글톤 패턴을 구현하는 원리를 설명해 주세요."

**더블 체크 락으로 구현한 객체 싱글톤(스레드 안전)**:

```java
public class Singleton {

    private volatile static Singleton uniqueInstance;

    private Singleton() {
    }

    public static Singleton getUniqueInstance() {
       // 먼저 객체가 이미 인스턴스화되었는지 확인하고, 인스턴스화되지 않았을 때만 락 코드로 진입
        if (uniqueInstance == null) {
            // 클래스 객체에 락 획득
            synchronized (Singleton.class) {
                if (uniqueInstance == null) {
                    uniqueInstance = new Singleton();
                }
            }
        }
        return uniqueInstance;
    }
}
```

`uniqueInstance`를 `volatile` 키워드로 수식하는 것도 꼭 필요합니다. `uniqueInstance = new Singleton();` 이 코드는 사실 세 단계로 실행됩니다:

1. `uniqueInstance`에 메모리 공간을 할당
2. `uniqueInstance`를 초기화
3. `uniqueInstance`가 할당된 메모리 주소를 가리키도록 설정

그런데 JVM에는 명령어 재정렬 특성이 있어 실행 순서가 1->3->2로 바뀔 수 있습니다. 명령어 재정렬은 단일 스레드 환경에서는 문제가 없지만, 멀티 스레드 환경에서는 한 스레드가 아직 초기화되지 않은 인스턴스를 얻게 될 수 있습니다. 예를 들어 스레드 T1이 1과 3을 실행한 상태에서 T2가 `getUniqueInstance`()를 호출하면 `uniqueInstance`가 null이 아니므로 `uniqueInstance`를 반환하지만, 이때 `uniqueInstance`는 아직 초기화되지 않은 상태입니다.

#### 메모리 장벽 관점에서 이해하는 DCL에 volatile이 필요한 이유

위에서는 명령어 재정렬 관점에서 DCL 싱글톤의 `uniqueInstance`에 왜 `volatile` 수식이 필요한지 설명했습니다. 이제 메모리 장벽 관점에서 `volatile`이 이 문제를 어떻게 해결하는지 좀 더 분석해 보겠습니다.

`uniqueInstance = new Singleton();` 이 코드의 세 단계(메모리 할당, 객체 초기화, 참조 대입) 중 `volatile`을 붙이지 않으면 단계 2와 단계 3이 재정렬되어 1→3→2가 될 수 있습니다. `volatile`을 붙이면 `uniqueInstance`가 volatile 변수이므로, 이 변수에 대한 쓰기 연산(단계 3: `uniqueInstance`에 참조를 대입)은 앞에서 소개한 volatile 쓰기의 메모리 장벽 삽입 전략에 따라 처리됩니다:

1. volatile 쓰기 **앞**에 `StoreStore` 장벽 삽입: 단계 1(메모리 할당)과 단계 2(객체 초기화)의 쓰기가 단계 3(참조 대입)보다 먼저 완료되도록 보장하여, **단계 2와 단계 3의 재정렬을 금지**합니다.
2. volatile 쓰기 **뒤**에 `StoreLoad` 장벽 삽입: 이 쓰기와 뒤따르는 읽기/쓰기의 재정렬을 제약하고, `volatile` 읽기와 함께 JMM이 요구하는 가시성을 만듭니다.

이렇게 하면 스레드 T2가 `uniqueInstance`를 읽을 때(volatile 읽기) `uniqueInstance != null`임을 확인했다면, 해당 객체가 반드시 완전히 초기화되었음을 보장할 수 있습니다.

### volatile과 happens-before의 관계

JMM의 happens-before 원칙은 데이터 경쟁이 존재하는지, 스레드가 안전한지를 판단하는 중요한 근거입니다. `volatile` 변수의 읽기/쓰기 연산은 happens-before 원칙과 밀접한 관계가 있습니다.

> happens-before 원칙에 대한 자세한 설명은 [JMM(Java 메모리 모델) 상세 설명](https://javaguide.cn/java/concurrent/jmm.html) 글을 참고하세요.

happens-before 원칙 중 `volatile`과 직접 관련된 것은 **volatile 변수 규칙**입니다:

> **volatile 변수에 대한 쓰기 연산은 이후 그 volatile 변수에 대한 읽기 연산보다 happens-before 관계입니다.**

즉, 스레드 A가 volatile 변수를 썼고 스레드 B가 그 뒤에 같은 volatile 변수를 읽었다면, 스레드 A가 volatile 변수를 쓰기 전에 수행한 모든 수정(volatile이 아닌 변수에 대한 수정 포함)이 스레드 B에게 보입니다.

이 규칙은 happens-before의 **전이성 규칙**(A happens-before B이고 B happens-before C이면 A happens-before C)과 함께 쓰여 가벼운 스레드 간 통신을 구현할 수 있습니다. 예제로 설명하겠습니다:

```java
public class VolatileHappensBeforeDemo {
    private int a = 0;
    private int b = 0;
    private volatile boolean flag = false;

    // 스레드 A가 실행
    public void writer() {
        a = 1;           // 연산1: 일반 쓰기
        b = 2;           // 연산2: 일반 쓰기
        flag = true;     // 연산3: volatile 쓰기
    }

    // 스레드 B가 실행
    public void reader() {
        if (flag) {      // 연산4: volatile 읽기
            int x = a;   // 연산5: 일반 읽기, x는 반드시 1
            int y = b;   // 연산6: 일반 읽기, y는 반드시 2
            System.out.println("x=" + x + ", y=" + y);
        }
    }
}
```

위 코드에서 happens-before 관계 사슬은 다음과 같습니다:

1. 연산 1, 연산 2 happens-before 연산 3 (**프로그램 순서 규칙**: 같은 스레드에서 앞의 연산은 뒤의 연산보다 happens-before)
2. 연산 3 happens-before 연산 4 (**volatile 변수 규칙**: volatile 쓰기 happens-before volatile 읽기)
3. 연산 4 happens-before 연산 5, 연산 6 (**프로그램 순서 규칙**)

**전이성**에 따라 연산 1, 연산 2는 연산 5, 연산 6보다 happens-before 관계입니다.

따라서 스레드 B가 연산 4에서 `flag == true`를 읽었다면, 스레드 A가 연산 3 이전에 `a`와 `b`에 한 수정은 스레드 B에게 반드시 보입니다. 여기서 핵심은 **volatile 변수의 쓰기-읽기 연산이 volatile 변수 자체의 가시성뿐 아니라, happens-before의 전이성을 통해 그 앞뒤에 있는 일반 변수의 가시성까지 "덤으로" 보장한다**는 점입니다.

이는 실제 개발에서 `volatile`이 **상태 플래그**(위 예제의 `flag`)로 자주 쓰이는 이유도 설명해 줍니다. 락을 사용하지 않고도 스레드 간에 상태 정보를 안전하게 전달하면서 관련 데이터의 가시성도 보장할 수 있기 때문입니다.

### volatile은 원자성을 보장하나요?

**`volatile` 키워드는 변수의 가시성은 보장하지만, 변수에 대한 연산이 원자적임은 보장하지 못합니다.**

다음 코드로 증명할 수 있습니다:

```java
/**
 * @author Guide
 * @date 2022/08/03 13:40
 **/
public class VolatileAtomicityDemo {
    public volatile static int inc = 0;

    public void increase() {
        inc++;
    }

    public static void main(String[] args) throws InterruptedException {
        ExecutorService threadPool = Executors.newFixedThreadPool(5);
        VolatileAtomicityDemo volatileAtomicityDemo = new VolatileAtomicityDemo();
        for (int i = 0; i < 5; i++) {
            threadPool.execute(() -> {
                for (int j = 0; j < 500; j++) {
                    volatileAtomicityDemo.increase();
                }
            });
        }
        // 1.5초 대기하여 위 프로그램이 완료되도록 보장
        Thread.sleep(1500);
        System.out.println(inc);
        threadPool.shutdown();
    }
}
```

정상적이라면 위 코드를 실행했을 때 `2500`이 출력되어야 합니다. 하지만 실제로 실행해 보면 매번 출력 결과가 `2500`보다 작다는 것을 알 수 있습니다.

왜 이런 일이 생길까요? `volatile`이 변수의 가시성을 보장한다고 하지 않았나요?

다시 말해, `volatile`이 `inc++` 연산의 원자성을 보장한다면 각 스레드에서 `inc` 변수를 증가시킨 뒤 다른 스레드가 수정된 값을 즉시 볼 수 있을 것입니다. 5개의 스레드가 각각 500번씩 연산했으니 최종 inc 값은 5\*500=2500이어야 합니다.

많은 사람이 증가 연산 `inc++`이 원자적이라고 오해하지만, 사실 `inc++`은 세 단계로 이루어진 복합 연산입니다:

1. inc의 값을 읽는다.
2. inc에 1을 더한다.
3. inc의 값을 메모리에 다시 쓴다.

`volatile`은 이 세 연산이 원자적임을 보장하지 못하므로 다음과 같은 상황이 벌어질 수 있습니다:

1. 스레드 1이 `inc`를 읽은 뒤 아직 수정하기 전에, 스레드 2가 `inc`의 값을 읽고 수정(+1)한 다음 `inc`의 값을 메모리에 다시 씁니다.
2. 스레드 2의 작업이 끝난 뒤 스레드 1이 `inc`의 값을 수정(+1)하고 메모리에 다시 씁니다.

그 결과 두 스레드가 각각 `inc`를 한 번씩 증가시켰는데도 `inc`는 실제로 1만 증가하게 됩니다.

사실 위 코드가 올바르게 동작하도록 하는 것은 아주 간단합니다. `synchronized`, `Lock`, 또는 `AtomicInteger`를 사용하면 됩니다.

`synchronized`로 개선:

```java
public synchronized void increase() {
    inc++;
}
```

`AtomicInteger`로 개선:

```java
public AtomicInteger inc = new AtomicInteger();

public void increase() {
    inc.getAndIncrement();
}
```

`ReentrantLock`으로 개선:

```java
Lock lock = new ReentrantLock();
public void increase() {
    lock.lock();
    try {
        inc++;
    } finally {
        lock.unlock();
    }
}
```

## ⭐️ 낙관적 락과 비관적 락

### 비관적 락이란?

비관적 락은 항상 최악의 상황을 가정합니다. 공유 자원에 접근할 때마다 문제가 생길 것이라고(예를 들어 공유 데이터가 수정되는 경우) 보고, 자원을 획득하는 연산을 할 때마다 락을 겁니다. 그러면 다른 스레드가 이 자원을 얻으려 할 때, 이전 보유자가 락을 해제할 때까지 블로킹됩니다. 즉, **공유 자원을 한 번에 한 스레드만 사용하게 하고 다른 스레드는 블로킹시키며, 사용이 끝나면 자원을 다른 스레드에게 넘겨줍니다**.

Java의 `synchronized`와 `ReentrantLock` 같은 독점 락이 비관적 락 사상을 구현한 것입니다.

```java
public void performSynchronisedTask() {
    synchronized (this) {
        // 동기화가 필요한 연산
    }
}

private Lock lock = new ReentrantLock();
lock.lock();
try {
   // 동기화가 필요한 연산
} finally {
    lock.unlock();
}
```

고동시성 상황에서 치열한 락 경합은 스레드 블로킹을 일으키고, 대량의 블로킹된 스레드는 시스템의 컨텍스트 스위칭을 유발하여 성능 오버헤드를 늘립니다. 또한 비관적 락은 데드락 문제가 생길 수도 있어 코드의 정상 동작에 영향을 줍니다.

### 낙관적 락이란?

낙관적 락은 항상 최상의 상황을 가정합니다. 공유 자원에 접근할 때 문제가 생기지 않을 것이라고 보고, 스레드는 락을 걸지도 기다리지도 않고 계속 실행할 수 있으며, 수정 사항을 제출할 때에만 해당 자원(즉 데이터)이 다른 스레드에 의해 수정되었는지 검증합니다(구체적인 방법으로는 버전 번호 메커니즘이나 CAS 알고리즘을 사용할 수 있습니다).

Java의 `java.util.concurrent.atomic` 패키지 아래 원자 변수 클래스(예: `AtomicInteger`, `LongAdder`)는 낙관적 락의 한 구현 방식인 **CAS**로 구현되어 있습니다.
![JUC 원자 클래스 개요](https://oss.javaguide.cn/github/javaguide/java/JUC%E5%8E%9F%E5%AD%90%E7%B1%BB%E6%A6%82%E8%A7%88-20230814005211968.png)

```java
// LongAdder는 고동시성 상황에서 AtomicInteger, AtomicLong보다 성능이 좋습니다
// 대신 더 많은 메모리 공간을 소비합니다(공간을 시간과 맞바꿈)
LongAdder sum = new LongAdder();
sum.increment();
```

고동시성 상황에서 낙관적 락은 비관적 락과 달리 락 경합으로 인한 스레드 블로킹이 없고 데드락 문제도 없어서, 성능 면에서 보통 더 우수합니다. 다만 충돌이 빈번하게 발생하면(쓰기 비중이 매우 큰 경우) 실패와 재시도가 잦아지고, 이 역시 성능에 큰 영향을 주어 CPU 사용률이 급등할 수 있습니다.

그렇지만 대량의 실패·재시도 문제도 해결할 수 있습니다. 앞에서 언급한 `LongAdder`가 공간을 시간과 맞바꾸는 방식으로 이 문제를 해결합니다.

이론적으로는 다음과 같습니다:

- 비관적 락은 보통 쓰기가 많은 경우(쓰기 위주, 경합이 치열한 상황)에 주로 사용합니다. 이렇게 하면 잦은 실패와 재시도가 성능에 미치는 영향을 피할 수 있고, 비관적 락의 오버헤드는 고정적입니다. 다만 낙관적 락이 빈번한 실패와 재시도 문제를 해결한 경우(예: `LongAdder`)에는 낙관적 락 사용을 고려할 수도 있으므로, 실제 상황에 따라 판단해야 합니다.
- 낙관적 락은 보통 쓰기가 적은 경우(읽기 위주, 경합이 적은 상황)에 주로 사용합니다. 이렇게 하면 빈번한 락 획득이 성능에 미치는 영향을 피할 수 있습니다. 다만 낙관적 락이 주로 겨냥하는 대상은 단일 공유 변수입니다(`java.util.concurrent.atomic` 패키지의 원자 변수 클래스 참고).

### 낙관적 락은 어떻게 구현하나요?

낙관적 락은 보통 버전 번호 메커니즘이나 CAS 알고리즘으로 구현하며, 상대적으로 CAS 알고리즘이 더 많이 쓰이므로 특별히 주의해야 합니다.

#### 버전 번호 메커니즘

보통 데이터 테이블에 데이터 버전 번호 `version` 필드를 추가하여 데이터가 수정된 횟수를 나타냅니다. 데이터가 수정될 때마다 `version` 값이 1씩 증가합니다. 스레드 A가 데이터 값을 갱신하려 할 때 데이터를 읽으면서 `version` 값도 함께 읽고, 갱신을 제출할 때 방금 읽은 version 값이 현재 데이터베이스의 `version` 값과 같을 때만 갱신하며, 그렇지 않으면 성공할 때까지 갱신 연산을 재시도합니다.

**간단한 예를 들어 보겠습니다**: 데이터베이스의 계좌 정보 테이블에 version 필드가 있고 현재 값이 1이며, 현재 계좌 잔액 필드(`balance`)가 \$100이라고 가정합니다.

1. 작업자 A가 이 데이터를 읽고(`version`=1), 계좌 잔액에서 $50을 차감합니다($100-\$50).
2. 작업자 A가 작업하는 동안 작업자 B도 이 사용자 정보를 읽고(`version`=1), 계좌 잔액에서 $20을 차감합니다($100-\$20).
3. 작업자 A가 수정을 마치고, 데이터 버전 번호(`version`=1)와 차감 후 계좌 잔액(`balance`=\$50)을 데이터베이스에 제출해 갱신합니다. 이때 제출한 데이터 버전이 데이터베이스 레코드의 현재 버전과 같으므로 데이터가 갱신되고, 데이터베이스 레코드의 `version`은 2로 갱신됩니다.
4. 작업자 B도 작업을 마치고 버전 번호(`version`=1)로 데이터(`balance`=\$80)를 제출하려 하지만, 데이터베이스 레코드 버전과 비교해 보니 작업자 B가 제출한 데이터 버전 번호는 1이고 데이터베이스 레코드의 현재 버전은 2여서, "제출 버전이 현재 버전과 같아야만 갱신할 수 있다"는 낙관적 락 정책을 만족하지 못합니다. 따라서 작업자 B의 제출은 거부됩니다.

이렇게 하면 작업자 B가 `version`=1 기준의 오래된 데이터로 수정한 결과가 작업자 A의 작업 결과를 덮어쓰는 일을 막을 수 있습니다.

#### CAS 알고리즘

CAS의 정식 명칭은 **Compare And Swap(비교 후 교환)** 이며, 낙관적 락을 구현하는 데 쓰이고 여러 프레임워크에서 널리 사용됩니다. CAS의 아이디어는 간단합니다. 예상 값과 갱신할 변수 값을 비교해서, 두 값이 같을 때만 갱신합니다.

CAS는 원자적 연산이며, 하위 계층에서는 CPU의 원자 명령어 하나에 의존합니다.

> **원자적 연산**이란 더 이상 쪼갤 수 없는 최소 단위의 연산입니다. 즉, 연산이 시작되면 완료될 때까지 중단될 수 없습니다.

CAS에는 세 개의 피연산자가 관여합니다:

- **V**: 갱신할 변수 값(Var)
- **E**: 예상 값(Expected)
- **N**: 새로 쓰려는 값(New)

V의 값이 E와 같을 때에 한해, CAS는 원자적인 방식으로 새 값 N으로 V의 값을 갱신합니다. 같지 않다면 이미 다른 스레드가 V를 갱신했다는 뜻이므로 현재 스레드는 갱신을 포기합니다.

**간단한 예를 들어 보겠습니다**: 스레드 A가 변수 i의 값을 6으로 바꾸려 하고, i의 원래 값은 1입니다(V = 1, E=1, N=6, ABA 문제는 없다고 가정).

1. i와 1을 비교해서 같다면 다른 스레드에 의해 수정되지 않은 것이므로 6으로 설정할 수 있습니다.
2. i와 1을 비교해서 같지 않다면 다른 스레드에 의해 수정된 것이므로 현재 스레드는 갱신을 포기하고 CAS 연산은 실패합니다.

여러 스레드가 동시에 CAS로 한 변수를 연산하면 하나만 성공적으로 갱신하고 나머지는 모두 실패합니다. 하지만 실패한 스레드는 일시 중단(suspend)되지 않고 실패했다는 사실만 통지받으며, 다시 시도할 수도 있고 물론 연산을 포기할 수도 있습니다.

Java 코드는 원자 클래스, `VarHandle` 같은 API로 CAS 의미론을 표현할 수 있습니다. HotSpot은 보통 관련 호출을 JVM 내장 함수(intrinsic)로 인식하여 대상 프로세서가 지원하는 원자 명령어나 그에 준하는 구현으로 매핑합니다. 이것은 Java 명세가 고정적으로 요구하는 "JNI로 C++ 인라인 어셈블리를 호출"하는 방식이 아닙니다.

`sun.misc` 패키지의 `Unsafe` 클래스는 `compareAndSwapObject`, `compareAndSwapInt`, `compareAndSwapLong` 메서드를 제공하여 `Object`, `int`, `long` 타입에 대한 CAS 연산을 구현합니다.

```java
/**
  *  CAS
  * @param o         수정할 field를 포함한 객체
  * @param offset    객체 내 특정 field의 오프셋
  * @param expected  기대 값
  * @param update    갱신 값
  * @return          true | false
  */
public final native boolean compareAndSwapObject(Object o, long offset,  Object expected, Object update);

public final native boolean compareAndSwapInt(Object o, long offset, int expected,int update);

public final native boolean compareAndSwapLong(Object o, long offset, long expected, long update);
```

`Unsafe` 클래스에 대한 자세한 설명은 이 글을 참고하세요: [Java 매직 클래스 Unsafe 상세 설명 - JavaGuide - 2022](https://javaguide.cn/java/basis/unsafe.html).

### Java에서 CAS는 어떻게 구현되나요?

Java에서 CAS(Compare-And-Swap, 비교 후 교환) 연산을 구현하는 핵심 클래스는 `Unsafe`입니다.

`Unsafe` 클래스는 `sun.misc` 패키지에 있으며, 저수준의 안전하지 않은 연산을 제공하는 클래스입니다. 강력한 기능과 잠재적 위험성 때문에 보통 JVM 내부나 극도의 성능과 하위 계층 접근이 필요한 일부 라이브러리에서 사용되며, 일반 개발자가 애플리케이션에서 쓰는 것은 권장하지 않습니다. `Unsafe` 클래스에 대한 자세한 설명은 이 글을 읽어 보세요: 📌[Java 매직 클래스 Unsafe 상세 설명](https://javaguide.cn/java/basis/unsafe.html).

`sun.misc` 패키지의 `Unsafe` 클래스는 `compareAndSwapObject`, `compareAndSwapInt`, `compareAndSwapLong` 메서드를 제공하여 `Object`, `int`, `long` 타입에 대한 CAS 연산을 구현합니다:

```java
/**
 * 객체 필드의 값을 원자적으로 갱신합니다.
 *
 * @param o        연산할 객체
 * @param offset   객체 필드의 메모리 오프셋
 * @param expected 기대하는 이전 값
 * @param x        설정할 새 값
 * @return 값이 성공적으로 갱신되면 true, 아니면 false 반환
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

JDK 8에서 `Unsafe`의 이 CAS 메서드들은 `native` 메서드입니다. Java 코드는 이들을 통해 원자적 비교 후 교환 의미론을 표현하고, HotSpot은 보통 관련 호출을 JVM 내장 함수로 처리하여 대상 프로세서가 지원하는 원자 명령어나 그에 준하는 구현으로 매핑합니다. 구체적인 구현은 JVM과 CPU 아키텍처에 따라 다르며, 단순히 "JNI로 C++ 인라인 어셈블리를 호출한다"고 요약할 수는 없습니다.

`java.util.concurrent.atomic` 패키지는 원자 연산에 사용하는 클래스들을 제공합니다. 이 클래스들은 하위 계층의 원자 명령어를 활용하여 멀티 스레드 환경에서의 연산이 스레드 안전하도록 보장합니다.

![JUC 원자 클래스 개요](https://oss.javaguide.cn/github/javaguide/java/JUC%E5%8E%9F%E5%AD%90%E7%B1%BB%E6%A6%82%E8%A7%88.png)

이 Atomic 원자 클래스들의 소개와 사용법은 이 글을 읽어 보세요: [Atomic 원자 클래스 정리](https://javaguide.cn/java/concurrent/atomic-classes.html).

`AtomicInteger`는 Java의 원자 클래스 중 하나로, 주로 `int` 타입 변수에 대한 원자적 연산에 사용되며 `Unsafe` 클래스가 제공하는 저수준 원자 연산 메서드를 이용해 락 없이 스레드 안전성을 구현합니다.

이제 `AtomicInteger`의 핵심 소스 코드(JDK1.8)를 해석하면서, Java가 `Unsafe` 클래스의 메서드를 어떻게 사용해 원자적 연산을 구현하는지 설명하겠습니다.

`AtomicInteger` 핵심 소스 코드는 다음과 같습니다:

```java
// Unsafe 인스턴스 획득
private static final Unsafe unsafe = Unsafe.getUnsafe();
private static final long valueOffset;

static {
    try {
        // AtomicInteger 클래스에서 "value" 필드의 메모리 오프셋을 획득
        valueOffset = unsafe.objectFieldOffset
            (AtomicInteger.class.getDeclaredField("value"));
    } catch (Exception ex) { throw new Error(ex); }
}
// "value" 필드의 가시성을 보장
private volatile int value;

// 현재 값이 기대 값과 같으면 값을 newValue로 원자적으로 설정
// Unsafe#compareAndSwapInt 메서드로 CAS 연산 수행
public final boolean compareAndSet(int expect, int update) {
    return unsafe.compareAndSwapInt(this, valueOffset, expect, update);
}

// 현재 값에 delta를 원자적으로 더하고 이전 값을 반환
public final int getAndAdd(int delta) {
    return unsafe.getAndAddInt(this, valueOffset, delta);
}

// 현재 값에 1을 원자적으로 더하고 더하기 전의 값(이전 값)을 반환
// Unsafe#getAndAddInt 메서드로 CAS 연산 수행
public final int getAndIncrement() {
    return unsafe.getAndAddInt(this, valueOffset, 1);
}

// 현재 값에서 1을 원자적으로 빼고 빼기 전의 값(이전 값)을 반환
public final int getAndDecrement() {
    return unsafe.getAndAddInt(this, valueOffset, -1);
}
```

`Unsafe#getAndAddInt` 소스 코드:

```java
// 정수 값을 원자적으로 가져오고 증가시킴
public final int getAndAddInt(Object o, long offset, int delta) {
    int v;
    do {
        // 객체 o의 메모리 오프셋 offset 위치의 정수 값을 volatile 방식으로 가져옴
        v = getIntVolatile(o, offset);
    } while (!compareAndSwapInt(o, offset, v, v + delta));
    // 이전 값 반환
    return v;
}
```

보시다시피 `getAndAddInt`는 `do-while` 루프를 사용합니다. `compareAndSwapInt` 연산이 실패하면 성공할 때까지 계속 재시도합니다. 즉, `getAndAddInt` 메서드는 `compareAndSwapInt` 메서드로 `value` 값을 갱신하려 시도하고, 갱신에 실패하면(그 사이 현재 값이 다른 스레드에 의해 수정됨) 현재 값을 다시 가져와 다시 갱신을 시도하며, 연산이 성공할 때까지 이를 반복합니다.

CAS 연산은 동시성 충돌로 인해 실패할 수 있으므로, 보통 `while` 루프와 함께 사용하여 실패 후 성공할 때까지 계속 재시도합니다. 이것이 바로 **스핀 락 메커니즘**입니다.

### CAS 알고리즘에는 어떤 문제가 있나요?

ABA 문제는 CAS 알고리즘에서 가장 흔한 문제입니다.

#### ABA 문제

어떤 변수 V를 처음 읽었을 때 A 값이었고, 값을 대입하려는 시점에 검사해 보니 여전히 A 값이라면, 그 값이 다른 스레드에 의해 수정된 적이 없다고 말할 수 있을까요? 분명히 그렇지 않습니다. 그 사이에 값이 다른 값으로 바뀌었다가 다시 A로 돌아왔을 수 있고, 그러면 CAS 연산은 한 번도 수정되지 않았다고 오인합니다. 이 문제를 CAS 연산의 **"ABA" 문제**라고 합니다.

ABA 문제의 해결 방법은 변수 앞에 **버전 번호나 타임스탬프**를 덧붙이는 것입니다. JDK 1.5 이후의 `AtomicStampedReference` 클래스가 ABA 문제를 해결하기 위한 것으로, 그 안의 `compareAndSet()` 메서드는 먼저 현재 참조가 기대 참조와 같은지, 현재 스탬프가 기대 스탬프와 같은지를 검사하고, 모두 같다면 해당 참조와 스탬프의 값을 주어진 갱신 값으로 원자적으로 설정합니다.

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

#### 루프 시간이 길어지면 오버헤드가 큼

CAS는 재시도를 위해 스핀 연산을 자주 사용합니다. 즉, 성공하지 못하면 성공할 때까지 계속 루프를 돕니다. 오랫동안 성공하지 못하면 CPU에 매우 큰 실행 오버헤드를 줍니다.

JVM이 프로세서가 제공하는 `pause` 명령어를 지원할 수 있다면 스핀 연산의 효율이 어느 정도 향상됩니다. `pause` 명령어에는 두 가지 중요한 역할이 있습니다:

1. **파이프라인의 명령어 실행 지연**: `pause` 명령어는 명령어 실행을 지연시켜 CPU의 자원 소모를 줄일 수 있습니다. 구체적인 지연 시간은 프로세서 구현 버전에 따라 다르며, 일부 프로세서에서는 지연 시간이 0일 수도 있습니다.
2. **메모리 순서 충돌 방지**: 루프를 빠져나올 때 `pause` 명령어는 메모리 순서 충돌로 인해 CPU 파이프라인이 비워지는 것을 막아 CPU의 실행 효율을 높입니다.

#### 하나의 공유 변수에 대한 원자적 연산만 보장할 수 있음

CAS 연산은 단일 공유 변수에만 유효합니다. 여러 공유 변수를 연산해야 할 때는 CAS로는 어쩔 수 없습니다. 다만 JDK 1.5부터 Java는 `AtomicReference` 클래스를 제공하여 참조 객체 사이의 원자성을 보장할 수 있게 했습니다. 여러 변수를 하나의 객체에 담아 `AtomicReference`로 CAS 연산을 수행할 수 있습니다.

`AtomicReference` 방식 외에 락을 사용해 보장할 수도 있습니다.

### 정리

| **비교 항목**    | **낙관적 락 (Optimistic Locking)**          | **비관적 락 (Pessimistic Locking)**                                                    |
| ---------------- | ------------------------------------------- | -------------------------------------------------------------------------------------- |
| **핵심 가정**    | 충돌이 거의 발생하지 않는다고 가정하고, 제출 시에만 검증합니다. | 충돌이 반드시 발생한다고 가정하고, 읽을 때부터 락을 겁니다.                            |
| **일반적 구현**  | **CAS (Compare And Swap)** 또는 버전 번호 메커니즘.   | Java 모니터, `Lock`, 데이터베이스 락 등. 구체적 구현에는 스핀, 대기열, 일시 중단이 포함될 수 있습니다. |
| **경합 시 동작** | 갱신 실패 후 재시도, 포기, 롤백 여부는 비즈니스 로직이 결정합니다. | 획득에 실패한 스레드는 구체적인 락 구현에 따라 스핀하거나, 대기열에 들어가거나, 일시 중단될 수 있습니다. |
| **동시성 오버헤드** | **CPU 소모** (고동시성 쓰기 시 빈번한 스핀 재시도). | **컨텍스트 스위칭 오버헤드** (스레드 일시 중단과 깨우기).                              |
| **데드락 위험**  | **데드락 없음** (락을 보유한 채 대기하는 일이 없음). | **데드락 위험 있음** (여러 락이 서로를 기다림).                                        |
| **데이터베이스 구현** | `UPDATE ... SET version = version + 1`      | `SELECT ... FOR UPDATE`                                                                |
| **Java 대표 클래스** | `AtomicInteger`, `LongAdder`, `StampedLock` | `synchronized`, `ReentrantLock`                                                        |
| **적합한 상황**  | **읽기 많고 쓰기 적은**, 동시성 충돌 확률이 낮은 업무. | **쓰기 많고 읽기 적은**, 데이터 일관성 요구가 매우 높은 핵심 업무.                     |

## synchronized 키워드

### synchronized란 무엇이고 어디에 쓰나요?

`synchronized`는 Java의 키워드로, 한국어로 옮기면 "동기화"라는 뜻입니다. 주로 여러 스레드가 자원에 접근할 때의 동기성을 해결하며, 이 키워드로 수식한 메서드나 코드 블록은 어느 시점에든 한 스레드만 실행할 수 있도록 보장합니다.

Java 초기 버전에서 `synchronized`는 **무거운 락(Heavyweight Lock)** 이어서 효율이 낮았습니다. 모니터 락(monitor)이 하위 운영체제의 `Mutex Lock`에 의존해 구현되고, Java의 스레드는 운영체제의 네이티브 스레드에 매핑되기 때문입니다. 스레드를 일시 중단하거나 깨우려면 모두 운영체제의 도움이 필요하고, 운영체제가 스레드 간 전환을 구현할 때는 사용자 모드에서 커널 모드로 전환해야 합니다. 이 모드 전환에는 상대적으로 긴 시간이 걸려 시간 비용이 높은 편입니다.

하지만 Java 6 이후 `synchronized`에는 스핀 락, 적응형 스핀 락, 락 제거(Lock Elimination), 락 확장(Lock Coarsening), 편향 락(Biased Lock), 경량 락(Lightweight Lock) 등 락 연산의 오버헤드를 줄이는 많은 최적화가 도입되어 `synchronized` 락의 효율이 크게 좋아졌습니다. 따라서 `synchronized`는 실제 프로젝트에서도 충분히 사용할 수 있으며, JDK 소스 코드나 많은 오픈 소스 프레임워크에서도 `synchronized`를 많이 사용합니다.

편향 락에 대해 한 가지 덧붙이면, 편향 락은 JVM의 복잡성을 높이는 데다 모든 애플리케이션에서 성능 향상을 가져오는 것도 아닙니다. 그래서 JDK15에서 편향 락은 기본적으로 비활성화되었고(`-XX:+UseBiasedLocking`으로 여전히 활성화할 수 있음), JDK18에서는 편향 락이 완전히 폐기되었습니다(명령줄로 켤 수 없음).

### synchronized는 어떻게 사용하나요?

`synchronized` 키워드의 사용 방식은 크게 다음 3가지입니다:

1. 인스턴스 메서드 수식
2. 정적 메서드 수식
3. 코드 블록 수식

**1. 인스턴스 메서드 수식**(현재 객체 인스턴스에 락)

현재 객체 인스턴스에 락을 걸며, 동기화 코드에 진입하기 전에 **현재 객체 인스턴스의 락**을 획득해야 합니다.

```java
synchronized void method() {
    //비즈니스 코드
}
```

**2. 정적 메서드 수식**(현재 클래스에 락)

현재 클래스에 락을 걸며 클래스의 모든 객체 인스턴스에 영향을 줍니다. 동기화 코드에 진입하기 전에 **현재 class의 락**을 획득해야 합니다.

정적 멤버는 어떤 인스턴스 객체에도 속하지 않고 클래스 전체에 속하며, 클래스의 특정 인스턴스에 의존하지 않고 클래스의 모든 인스턴스가 공유하기 때문입니다.

```java
synchronized static void method() {
    //비즈니스 코드
}
```

정적 `synchronized` 메서드와 비정적 `synchronized` 메서드 사이의 호출은 상호 배제될까요? 아닙니다! 스레드 A가 어떤 인스턴스 객체의 비정적 `synchronized` 메서드를 호출하는 동안, 스레드 B가 그 인스턴스 객체가 속한 클래스의 정적 `synchronized` 메서드를 호출해야 하는 경우는 허용되며 상호 배제 현상이 발생하지 않습니다. 정적 `synchronized` 메서드에 접근할 때 점유하는 락은 현재 클래스의 락이고, 비정적 `synchronized` 메서드에 접근할 때 점유하는 락은 현재 인스턴스 객체의 락이기 때문입니다.

**3. 코드 블록 수식**(지정한 객체/클래스에 락)

괄호 안에 지정한 객체/클래스에 락을 겁니다:

- `synchronized(object)`는 동기화 코드 블록에 진입하기 전에 **주어진 객체의 락**을 획득해야 함을 의미합니다.
- `synchronized(클래스.class)`는 동기화 코드 블록에 진입하기 전에 **주어진 Class의 락**을 획득해야 함을 의미합니다.

```java
synchronized(this) {
    //비즈니스 코드
}
```

**정리:**

- `synchronized` 키워드를 `static` 정적 메서드와 `synchronized(class)` 코드 블록에 붙이면 모두 Class 클래스에 락을 거는 것입니다.
- `synchronized` 키워드를 인스턴스 메서드에 붙이면 객체 인스턴스에 락을 거는 것입니다.
- `synchronized(String a)`는 가급적 사용하지 마세요. JVM에서 문자열 상수 풀(String Constant Pool)에는 캐시 기능이 있기 때문입니다.

### 생성자에 synchronized를 붙일 수 있나요?

생성자는 synchronized 키워드로 수식할 수 없습니다. 다만 생성자 내부에서 synchronized 코드 블록을 사용할 수는 있습니다.

또한 생성자 자체는 스레드 안전하지만, 생성자에서 공유 자원에 대한 연산이 포함된다면 전체 생성 과정이 스레드 안전하도록 적절한 동기화 조치를 취해야 합니다.

### ⭐️ synchronized의 하위 원리를 알고 있나요?

synchronized 키워드의 하위 원리는 JVM 계층의 내용입니다.

#### synchronized 동기화 문 블록의 경우

```java
public class SynchronizedDemo {
    public void method() {
        synchronized (this) {
            System.out.println("synchronized 코드 블록");
        }
    }
}
```

JDK에 포함된 `javap` 명령어로 `SynchronizedDemo` 클래스의 바이트코드 정보를 확인할 수 있습니다. 먼저 클래스가 있는 디렉터리로 이동해 `javac SynchronizedDemo.java` 명령어로 컴파일된 .class 파일을 생성한 다음, `javap -c -s -v -l SynchronizedDemo.class`를 실행합니다.

![synchronized 키워드 원리](https://oss.javaguide.cn/github/javaguide/java/concurrent/synchronized-principle.png)

위 결과에서 알 수 있듯이, **`synchronized` 동기화 문 블록은 `monitorenter`와 `monitorexit` 명령어로 구현되며, `monitorenter` 명령어는 동기화 코드 블록의 시작 위치를, `monitorexit` 명령어는 동기화 코드 블록의 종료 위치를 가리킵니다.**

위 바이트코드에는 `monitorenter` 명령어 하나와 `monitorexit` 명령어 두 개가 있는데, 이는 동기화 코드 블록이 정상적으로 실행되는 경우와 예외가 발생하는 경우 모두에서 락이 올바르게 해제되도록 보장하기 위해서입니다.

`monitorenter` 명령어를 실행하면 스레드는 락을 획득하려 시도하는데, 이는 곧 **객체 모니터 `monitor`** 의 소유권을 얻는 것입니다.

> Java 가상 머신(HotSpot)에서 Monitor는 C++ 기반으로 구현되며, [ObjectMonitor](https://github.com/openjdk-mirror/jdk7u-hotspot/blob/50bdefc3afe944ca74c3093e7448d6b889cd20d1/src/share/vm/runtime/objectMonitor.cpp)가 이를 구현합니다. 모든 객체에는 `ObjectMonitor` 객체가 내장되어 있습니다.
>
> 또한 `wait/notify` 등의 메서드도 `monitor` 객체에 의존합니다. 그래서 동기화된 블록이나 메서드 안에서만 `wait/notify` 등의 메서드를 호출할 수 있고, 그렇지 않으면 `java.lang.IllegalMonitorStateException` 예외가 발생합니다.

`monitorenter`를 실행할 때 객체의 락을 획득하려 시도하며, 락의 카운터가 0이면 락을 획득할 수 있다는 뜻이고, 획득한 뒤에는 락 카운터를 1로 설정합니다(1 증가).

![monitorenter 실행으로 락 획득](https://oss.javaguide.cn/github/javaguide/java/concurrent/synchronized-get-lock-code-block.png)

객체 락을 소유한 스레드만 `monitorexit` 명령어를 실행해 락을 해제할 수 있습니다. `monitorexit` 명령어를 실행한 후에는 락 카운터를 0으로 설정하여 락이 해제되었음을 나타내며, 다른 스레드가 락 획득을 시도할 수 있습니다.

![monitorexit 실행으로 락 해제](https://oss.javaguide.cn/github/javaguide/java/concurrent/synchronized-release-lock-block.png)

객체 락 획득에 실패하면 현재 스레드는 다른 스레드가 락을 해제할 때까지 블로킹되어 대기해야 합니다.

#### synchronized로 메서드를 수식한 경우

```java
public class SynchronizedDemo2 {
    public synchronized void method() {
        System.out.println("synchronized 메서드");
    }
}

```

![synchronized 키워드 원리](https://oss.javaguide.cn/github/javaguide/synchronized%E5%85%B3%E9%94%AE%E5%AD%97%E5%8E%9F%E7%90%862.png)

`synchronized`로 수식한 메서드에는 `monitorenter` 명령어와 `monitorexit` 명령어가 없고, 대신 `ACC_SYNCHRONIZED` 플래그가 있습니다. 이 플래그는 해당 메서드가 동기화 메서드임을 나타냅니다. JVM은 이 `ACC_SYNCHRONIZED` 접근 플래그로 메서드가 동기화 메서드로 선언되었는지 식별하여 해당하는 동기화 호출을 수행합니다.

인스턴스 메서드라면 JVM은 인스턴스 객체의 락을 획득하려 시도합니다. 정적 메서드라면 JVM은 현재 class의 락을 획득하려 시도합니다.

#### 정리

`synchronized` 동기화 문 블록은 `monitorenter`와 `monitorexit` 명령어로 구현되며, `monitorenter` 명령어는 동기화 코드 블록의 시작 위치를, `monitorexit` 명령어는 동기화 코드 블록의 종료 위치를 가리킵니다.

`synchronized`로 수식한 메서드에는 `monitorenter` 명령어와 `monitorexit` 명령어가 없고, 대신 `ACC_SYNCHRONIZED` 플래그가 있습니다. 이 플래그는 해당 메서드가 동기화 메서드임을 나타냅니다.

**하지만 두 방식의 본질은 모두 객체 모니터 monitor를 획득하는 것입니다.**

추천 자료: [Java 락과 스레드에 얽힌 이야기 - Youzan 기술팀](https://tech.youzan.com/javasuo-yu-xian-cheng-de-na-xie-shi/)(중국어 글).

🧗🏻 심화 학습: 여력이 되는 분들은 시간을 내어 객체 모니터 `monitor`를 자세히 연구해 보세요.

### JDK1.6 이후 synchronized의 하위 계층에는 어떤 최적화가 이루어졌나요? 락 업그레이드 원리를 알고 있나요?

Java 6 이후 `synchronized`에는 스핀 락, 적응형 스핀 락, 락 제거, 락 확장, 편향 락, 경량 락 등 락 연산의 오버헤드를 줄이는 많은 최적화가 도입되어 `synchronized` 락의 효율이 크게 좋아졌습니다(JDK18에서 편향 락이 완전히 폐기된 것은 앞에서 이미 언급했습니다).

락에는 주로 네 가지 상태가 있으며 순서대로 락 없음 상태, 편향 락 상태, 경량 락 상태, 중량 락 상태입니다. 경합이 치열해짐에 따라 점차 업그레이드됩니다. 락은 업그레이드만 가능하고 다운그레이드는 불가능하다는 점에 유의하세요. 이 전략은 락 획득과 해제의 효율을 높이기 위한 것입니다.

`synchronized`의 락 업그레이드는 비교적 복잡한 과정이며 면접에서도 거의 묻지 않습니다. 자세히 알고 싶다면 이 글을 참고하세요: [synchronized 락 업그레이드의 원리와 구현 분석](https://www.cnblogs.com/star95/p/17542850.html)(중국어 글).

### synchronized의 편향 락은 왜 폐기되었나요?

OpenJDK 공식 문서: [JEP 374: Deprecate and Disable Biased Locking](https://openjdk.org/jeps/374)

JDK15에서 편향 락은 기본적으로 비활성화되었고(`-XX:+UseBiasedLocking`으로 여전히 활성화할 수 있음), JDK18에서는 편향 락이 완전히 폐기되었습니다(명령줄로 켤 수 없음).

공식 문서에 따르면 주된 이유는 두 가지입니다:

- **성능 이득이 뚜렷하지 않음:**

편향 락은 HotSpot 가상 머신의 최적화 기법으로, 단일 스레드가 동기화 코드 블록에 접근할 때의 성능을 높일 수 있습니다.

편향 락의 혜택을 보는 애플리케이션은 보통 HashTable, Vector 같은 초기 Java 컬렉션 API를 사용하는 경우입니다. 이런 컬렉션 클래스는 synchronized로 동기화를 제어하므로, 단일 스레드가 빈번하게 접근할 때 편향 락으로 동기화 오버헤드를 줄일 수 있습니다.

JDK가 발전하면서 ConcurrentHashMap 같은 고성능 컬렉션 클래스가 등장했고, 컬렉션 클래스 내부에서 많은 성능 최적화가 이루어져 편향 락이 주는 성능 이득은 뚜렷하지 않게 되었습니다.

편향 락은 단일 스레드가 동기화 코드 블록에 접근하는 상황에서만 성능 이득을 얻을 수 있습니다.

멀티 스레드 경합이 있으면 **편향 락을 철회(revoke)** 해야 하는데, 이 연산의 성능 비용은 상당히 비쌉니다. 편향 락의 철회는 전역 세이프포인트(safe point)에 진입할 때까지 기다려야 하며, 이 상태에서는 모든 스레드가 중단되어 있고 이때 스레드 상태를 검사하고 편향 락을 철회합니다.

- **JVM 내부 코드의 유지보수 비용이 너무 높음:**

편향 락은 동기화 서브시스템에 많은 복잡한 코드를 끌어들였고, 다른 HotSpot 구성 요소에도 침투적입니다. 이런 복잡성은 코드 이해와 시스템 리팩터링을 어렵게 만들었기 때문에, OpenJDK 공식은 편향 락을 비활성화, 폐기하고 삭제하기를 원했습니다.

### ⭐️ synchronized와 volatile의 차이는 무엇인가요?

`synchronized` 키워드와 `volatile` 키워드는 서로 보완하는 존재이지 대립하는 존재가 아닙니다!

- `volatile` 키워드는 스레드 동기화의 경량 구현이므로 `volatile`의 성능이 `synchronized` 키워드보다 당연히 좋습니다. 다만 `volatile` 키워드는 변수에만 사용할 수 있고, `synchronized` 키워드는 메서드와 코드 블록을 수식할 수 있습니다.
- `volatile` 키워드는 데이터의 가시성은 보장하지만 데이터의 원자성은 보장하지 못합니다. `synchronized` 키워드는 둘 다 보장합니다.
- `volatile` 키워드는 주로 변수의 여러 스레드 간 가시성 문제를 해결하고, `synchronized` 키워드는 여러 스레드 간 자원 접근의 동기성을 해결합니다.

#### volatile과 synchronized의 성능 비교

앞에서 `volatile`은 스레드 동기화의 경량 구현이고 성능이 `synchronized`보다 좋다고 했습니다. 아래에서는 하위 원리 관점에서 `volatile`의 성능이 왜 더 좋은지, 그리고 어떤 경우에 무엇을 선택해야 하는지 분석합니다.

저우즈밍은 『자바 가상 머신 심층 이해』(중국어 도서)에서 이렇게 지적했습니다:

> volatile 변수의 읽기 연산 성능 소모는 일반 변수와 거의 차이가 없지만, 쓰기 연산은 조금 느릴 수 있습니다. 프로세서가 비순차 실행(out-of-order execution)을 하지 않도록 보장하기 위해 네이티브 코드에 많은 메모리 장벽 명령어를 삽입해야 하기 때문입니다. 그렇다 하더라도 대부분의 상황에서 volatile의 전체 오버헤드는 여전히 락보다 낮습니다.

두 방식의 성능 차이는 근본적으로 하위 구현 메커니즘이 다르기 때문입니다:

| 비교 항목          | `volatile`                                                                 | `synchronized`                                                     |
| ------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **구현 계층**      | 메모리 장벽 명령어를 삽입하여 구현하며, 스레드 블로킹과 컨텍스트 스위칭이 없음 | 운영체제의 뮤텍스 락(Mutex Lock)에 의존하며, 사용자 모드와 커널 모드 전환이 수반됨 |
| **읽기 연산 오버헤드** | 일반 변수와 거의 같음                                                    | monitor 락을 획득해야 하므로 경합이 없어도 일정한 오버헤드가 있음(편향 락/경량 락 CAS) |
| **쓰기 연산 오버헤드** | `StoreStore` + `StoreLoad` 메모리 장벽을 삽입해야 하므로 일정한 오버헤드가 있지만 스레드 블로킹은 일으키지 않음 | monitor 락을 획득하고 해제해야 하며, 경합이 있으면 스레드 블로킹과 컨텍스트 스위칭이 발생 |
| **경합 시 동작**   | 스레드 블로킹을 일으키지 않으며 항상 논블로킹                              | 스레드 경합이 치열하면 블로킹과 깨우기가 빈번하게 발생하여 컨텍스트 스위칭 오버헤드가 큼 |
| **기능 범위**      | 변수만 수식할 수 있고, 가시성과 순서성만 보장                              | 메서드와 코드 블록을 수식할 수 있고, 가시성, 순서성, 원자성을 모두 보장 |

**선택 가이드:**

- 변수의 가시성만 보장하면 되는 경우(상태 플래그, DCL 싱글톤의 인스턴스 참조 등)에는 오버헤드가 더 작은 `volatile`을 우선 사용합니다.
- 복합 연산의 원자성을 보장해야 하는 경우(`i++`, 검사 후 실행 등)에는 반드시 `synchronized`, `Lock` 또는 원자 클래스를 사용해야 하며, `volatile`로는 감당할 수 없습니다.

## ReentrantLock

### ReentrantLock이란?

`ReentrantLock`은 `Lock` 인터페이스를 구현한, 재진입 가능하고 독점적인 락으로 `synchronized` 키워드와 비슷합니다. 다만 `ReentrantLock`은 더 유연하고 강력하며, 폴링, 타임아웃, 인터럽트, 공정 락과 비공정 락 같은 고급 기능이 추가되어 있습니다.

```java
public class ReentrantLock implements Lock, java.io.Serializable {}
```

`ReentrantLock` 안에는 내부 클래스 `Sync`가 있고, `Sync`는 AQS(`AbstractQueuedSynchronizer`)를 상속합니다. 락을 걸고 해제하는 대부분의 연산은 실제로 `Sync`에서 구현됩니다. `Sync`에는 공정 락 `FairSync`와 비공정 락 `NonfairSync`라는 두 하위 클래스가 있습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/reentrantlock-class-diagram.png)

`ReentrantLock`은 기본적으로 비공정 락을 사용하며, 생성자로 공정 락 사용을 명시적으로 지정할 수도 있습니다.

```java
// boolean 값을 전달하며, true이면 공정 락, false이면 비공정 락
public ReentrantLock(boolean fair) {
    sync = fair ? new FairSync() : new NonfairSync();
}
```

위 내용에서 알 수 있듯이 `ReentrantLock`의 하위 계층은 AQS로 구현됩니다. AQS에 관한 내용은 [AQS 상세 설명](https://javaguide.cn/java/concurrent/aqs.html) 글을 읽어 보시길 권합니다.

### 공정 락과 비공정 락의 차이는 무엇인가요?

- **공정 락**: 경합이 있을 때 보통 대기 시간이 가장 긴 스레드가 먼저 락을 얻도록 하지만, 운영체제의 스레드 스케줄링이 시간 순서를 엄격히 따른다고 보장하지는 않습니다. `ReentrantLock`의 인자 없는 `tryLock()`도 공정 설정을 따르지 않습니다.
- **비공정 락**: 락이 해제된 뒤, 나중에 요청한 스레드가 먼저 락을 얻을 수 있으며, 무작위이거나 다른 우선순위에 따라 정렬됩니다. 성능은 더 좋지만 일부 스레드가 영원히 락을 얻지 못할 수 있습니다.

### ⭐️ synchronized와 ReentrantLock의 차이는 무엇인가요?

#### 둘 다 재진입 가능한 락입니다

**재진입 가능 락(Reentrant Lock)** 은 재귀 락이라고도 하며, 스레드가 자신이 이미 가진 내부 락을 다시 획득할 수 있다는 뜻입니다. 예를 들어 한 스레드가 어떤 객체의 락을 획득했고 이 객체 락이 아직 해제되지 않은 상태에서 그 객체의 락을 다시 획득하려 해도 획득할 수 있습니다. 재진입 불가능한 락이라면 데드락이 발생합니다.

JDK에서 자주 쓰는 락(synchronized, ReentrantLock, ReentrantReadWriteLock 등)은 재진입이 가능하지만, 모든 Lock 구현이 재진입을 지원하는 것은 아닙니다. 예를 들어 StampedLock은 재진입이 불가능합니다.

아래 코드에서 `method1()`과 `method2()`는 모두 `synchronized` 키워드로 수식되어 있고, `method1()`은 `method2()`를 호출합니다.

```java
public class SynchronizedDemo {
    public synchronized void method1() {
        System.out.println("메서드1");
        method2();
    }

    public synchronized void method2() {
        System.out.println("메서드2");
    }
}
```

`synchronized` 락은 재진입이 가능하므로, 같은 스레드가 `method1()`을 호출할 때 현재 객체의 락을 바로 얻을 수 있고, `method2()`를 실행할 때도 이 객체의 락을 다시 획득할 수 있어 데드락 문제가 생기지 않습니다. 만약 `synchronized`가 재진입 불가능한 락이라면 해당 객체의 락이 이미 현재 스레드에 의해 보유되어 해제할 수 없으므로, 스레드가 `method2()`를 실행할 때 락 획득에 실패하여 데드락 문제가 발생할 것입니다.

#### synchronized는 JVM에 의존하고 ReentrantLock은 API에 의존합니다

`synchronized`는 JVM에 의존해 구현됩니다. 앞에서 설명했듯이 가상 머신 팀은 JDK1.6에서 `synchronized` 키워드에 많은 최적화를 했지만, 이 최적화들은 모두 가상 머신 계층에서 구현되어 우리에게 직접 노출되지 않습니다.

`ReentrantLock`은 JDK 계층에서 구현되므로(즉 API 계층이며, `lock()`과 `unlock()` 메서드를 `try/finally` 구문 블록과 함께 사용해야 함) 소스 코드를 보면서 어떻게 구현되었는지 살펴볼 수 있습니다.

#### ReentrantLock은 synchronized보다 고급 기능이 추가되어 있습니다

`synchronized`와 비교하면 `ReentrantLock`에는 몇 가지 고급 기능이 추가되어 있습니다. 크게 세 가지(아래 목록에는 네 항목)입니다:

- **대기 중 인터럽트 가능**: `ReentrantLock`은 락을 기다리는 스레드를 인터럽트할 수 있는 메커니즘을 제공하며, `lock.lockInterruptibly()`로 이 메커니즘을 구현합니다. 즉 현재 스레드가 락을 얻으려고 기다리는 동안 다른 스레드가 현재 스레드를 인터럽트(`interrupt()`)하면 현재 스레드는 `InterruptedException` 예외를 던지고, 이 예외를 잡아서 적절히 처리할 수 있습니다.
- **공정성 정책 설정 가능**: `ReentrantLock`은 공정 또는 비공정 정책을 지정할 수 있으며 기본값은 비공정이고, `ReentrantLock(boolean fair)` 생성자로 설정할 수 있습니다. `synchronized`는 공정성 설정을 제공하지 않으며, 대기 중인 스레드가 순서대로 모니터를 얻는다고 보장하지도 않습니다.
- **더 강력한 통지 메커니즘**: `ReentrantLock`은 여러 `Condition` 객체를 바인딩하여 그룹별 깨우기와 선택적 통지를 구현할 수 있습니다. 이는 `synchronized`가 무작위로 하나를 깨우거나 전부 깨우는 방식만 가능해 생기는 효율 문제를 해결하며, 복잡한 스레드 협업 시나리오를 강력하게 지원합니다.
- **타임아웃 지원**: `ReentrantLock`은 `tryLock(timeout)` 메서드를 제공하여 락 획득을 기다릴 최대 시간을 지정할 수 있으며, 대기 시간을 넘기면 락 획득에 실패하고 계속 기다리지 않습니다.

위 기능을 사용하고 싶다면 `ReentrantLock`을 선택하는 것이 좋습니다.

`Condition` 인터페이스에 대한 보충:

> `Condition`은 JDK1.5 이후에 생겼으며 유연성이 매우 좋습니다. 예를 들어 다중 경로 통지 기능, 즉 하나의 `Lock` 객체 안에 여러 `Condition` 인스턴스(즉 객체 모니터)를 만들 수 있습니다. **스레드 객체를 지정한 `Condition`에 등록하면 선택적으로 스레드를 통지할 수 있어 스레드 스케줄링이 더 유연해집니다. `notify()/notifyAll()` 메서드로 통지할 때 통지받는 스레드는 JVM이 선택하는 반면, `ReentrantLock` 클래스와 `Condition` 인스턴스를 함께 쓰면 "선택적 통지"를 구현할 수 있습니다.** 이 기능은 매우 중요하며 `Condition` 인터페이스가 기본으로 제공합니다. 반면 `synchronized` 키워드는 전체 `Lock` 객체 안에 `Condition` 인스턴스가 하나뿐인 것과 같아서 모든 스레드가 그 하나에 등록됩니다. `notifyAll()` 메서드를 실행하면 대기 상태의 모든 스레드에 통지하게 되어 큰 효율 문제가 생깁니다. 반면 `Condition` 인스턴스의 `signalAll()` 메서드는 해당 `Condition` 인스턴스에 등록된 모든 대기 스레드만 깨웁니다.

**대기 중 인터럽트 가능**에 대한 보충:

> `lockInterruptibly()`는 락을 얻으려는 스레드가 블로킹 대기하는 동안 인터럽트에 응답할 수 있게 합니다. 즉 현재 스레드가 락을 얻을 때 락이 다른 스레드에 의해 보유되어 있으면 블로킹 대기합니다.
>
> 블로킹 대기 중에 다른 스레드가 현재 스레드를 `interrupt()`로 인터럽트하면 `InterruptedException` 예외가 발생하며, 이 예외를 잡아서 처리 작업을 할 수 있습니다.
>
> 이 메서드를 더 잘 이해하기 위해 Stack Overflow의 사례를 빌려 오면 `lockInterruptibly()`가 인터럽트에 응답한다는 것을 더 잘 이해할 수 있습니다:
>
> ```JAVA
> public class MyReentrantLock {
>     Thread t = new Thread() {
>         @Override
>         public void run() {
>             ReentrantLock r = new ReentrantLock();
>             // 1.1. 첫 번째로 락 획득을 시도하며, 성공적으로 획득할 수 있음
>             r.lock();
>
>             // 1.2. 이때 락의 재진입 횟수는 1
>             System.out.println("lock() : lock count :" + r.getHoldCount());
>
>             // 2. 현재 스레드를 인터럽트함. Thread.currentThread().isInterrupted()로 현재 스레드의 인터럽트 상태가 true임을 확인할 수 있음
>             interrupt();
>             System.out.println("Current thread is interrupted");
>
>             // 3.1. 락 획득을 시도하며, 성공적으로 획득할 수 있음
>             r.tryLock();
>             // 3.2. 이때 락의 재진입 횟수는 2
>             System.out.println("tryLock() on interrupted thread lock count :" + r.getHoldCount());
>             try {
>                 // 4. 스레드의 인터럽트 상태를 출력하면 true이므로, lockInterruptibly() 메서드를 호출하면 InterruptedException 예외가 발생함
>                 System.out.println("Current Thread isInterrupted:" + Thread.currentThread().isInterrupted());
>                 r.lockInterruptibly();
>                 System.out.println("lockInterruptibly() --NOt executable statement" + r.getHoldCount());
>             } catch (InterruptedException e) {
>                 r.lock();
>                 System.out.println("Error");
>             } finally {
>                 r.unlock();
>             }
>
>             // 5. 락의 재진입 횟수를 출력해 보면 lockInterruptibly() 메서드가 락을 성공적으로 획득하지 못했음을 알 수 있음
>             System.out.println("lockInterruptibly() not able to Acqurie lock: lock count :" + r.getHoldCount());
>
>             r.unlock();
>             System.out.println("lock count :" + r.getHoldCount());
>             r.unlock();
>             System.out.println("lock count :" + r.getHoldCount());
>         }
>     };
>     public static void main(String str[]) {
>         MyReentrantLock m = new MyReentrantLock();
>         m.t.start();
>     }
> }
> ```
>
> 출력:
>
> ```BASH
> lock() : lock count :1
> Current thread is interrupted
> tryLock() on interrupted thread lock count :2
> Current Thread isInterrupted:true
> Error
> lockInterruptibly() not able to Acqurie lock: lock count :2
> lock count :1
> lock count :0
> ```

**타임아웃 지원**에 대한 보충:

> **왜 `tryLock(timeout)` 기능이 필요할까요?**
>
> `tryLock(timeout)` 메서드는 지정한 타임아웃 시간 안에 락 획득을 시도합니다. 락을 성공적으로 획득하면 `true`를 반환하고, 락이 사용 가능해지기 전에 타임아웃되면 `false`를 반환합니다. 이 기능은 다음과 같은 여러 상황에서 매우 유용합니다:
>
> - **데드락 방지:** 복잡한 락 시나리오에서 `tryLock(timeout)`은 스레드가 합리적인 시간 안에 포기하고 재시도하도록 허용하여 데드락을 방지하는 데 도움이 됩니다.
> - **응답 속도 향상:** 스레드가 무기한 블로킹되는 것을 방지합니다.
> - **시간에 민감한 연산 처리:** 엄격한 시간 제한이 있는 연산에서 `tryLock(timeout)`은 스레드가 제때 락을 얻지 못했을 때 대체 연산을 계속 실행할 수 있게 해 줍니다.

### 인터럽트 가능한 락과 불가능한 락의 차이는 무엇인가요?

차이는 **스레드가 락을 얻는 과정에서 블로킹되었을 때, 인터럽트로 인해 대기를 일찍 포기할 수 있는지 여부**입니다.

- **인터럽트 불가능 락**: 스레드가 락을 기다리는 동안 인터럽트 신호를 받아도 블로킹 상태에서 빠져나오지 않고 락을 얻을 때까지 계속 기다립니다. 인터럽트 상태는 유지되지만 락 획득 과정에는 영향을 주지 않습니다.
  - `synchronized`가 대표적인 인터럽트 불가능 락입니다.
  - `ReentrantLock#lock()`도 인터럽트 불가능합니다.
- **인터럽트 가능 락**: 스레드가 락을 기다리는 도중 인터럽트 신호를 받으면 즉시 대기를 멈추고 `InterruptedException`을 던지므로, 취소나 오류 처리를 할 기회가 생깁니다.
  - `ReentrantLock#lockInterruptibly()`가 인터럽트 가능 락을 구현합니다.
  - `ReentrantLock#tryLock(long time, TimeUnit unit)`(타임아웃이 있는 획득 시도)도 인터럽트 가능합니다.

## ReentrantReadWriteLock

`ReentrantReadWriteLock`은 실제 프로젝트에서 많이 쓰이지 않고 면접에서도 비교적 적게 묻기 때문에 간단히 알아 두면 충분합니다. JDK 1.8에서는 성능이 더 좋은 읽기-쓰기 락 `StampedLock`이 도입되었습니다.

### ReentrantReadWriteLock이란?

`ReentrantReadWriteLock`은 `ReadWriteLock`을 구현한, 재진입 가능한 읽기-쓰기 락입니다. 여러 스레드가 동시에 읽을 때의 효율을 보장하면서 쓰기 연산이 있을 때의 스레드 안전성도 보장합니다.

```java
public class ReentrantReadWriteLock
        implements ReadWriteLock, java.io.Serializable{
}
public interface ReadWriteLock {
    Lock readLock();
    Lock writeLock();
}
```

- 일반 락의 동시성 제어 규칙: 읽기-읽기 상호 배제, 읽기-쓰기 상호 배제, 쓰기-쓰기 상호 배제.
- 읽기-쓰기 락의 동시성 제어 규칙: 읽기-읽기는 상호 배제하지 않고, 읽기-쓰기 상호 배제, 쓰기-쓰기 상호 배제(읽기-읽기만 상호 배제하지 않음).

`ReentrantReadWriteLock`은 사실 두 개의 락으로, 하나는 `WriteLock`(쓰기 락), 다른 하나는 `ReadLock`(읽기 락)입니다. 읽기 락은 공유 락이고 쓰기 락은 독점 락입니다. 읽기 락은 동시에 읽을 수 있고 여러 스레드가 동시에 보유할 수 있지만, 쓰기 락은 한 번에 최대 한 스레드만 보유할 수 있습니다.

`ReentrantLock`과 마찬가지로 `ReentrantReadWriteLock`의 하위 계층도 AQS를 기반으로 구현됩니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/reentrantreadwritelock-class-diagram.png)

`ReentrantReadWriteLock`도 공정 락과 비공정 락을 지원하며 기본값은 비공정 락이고, 생성자로 명시적으로 지정할 수 있습니다.

```java
// boolean 값을 전달하며, true이면 공정 락, false이면 비공정 락
public ReentrantReadWriteLock(boolean fair) {
    sync = fair ? new FairSync() : new NonfairSync();
    readerLock = new ReadLock(this);
    writerLock = new WriteLock(this);
}
```

### ReentrantReadWriteLock은 어떤 상황에 적합한가요?

`ReentrantReadWriteLock`은 여러 스레드가 동시에 읽을 때의 효율을 보장하면서 쓰기 연산이 있을 때의 스레드 안전성도 보장합니다. 따라서 읽기가 많고 쓰기가 적은 상황에서 `ReentrantReadWriteLock`을 사용하면 시스템 성능을 눈에 띄게 높일 수 있습니다.

### 공유 락과 독점 락의 차이는 무엇인가요?

- **공유 락**: 하나의 락을 여러 스레드가 동시에 얻을 수 있습니다.
- **독점 락**: 하나의 락을 한 스레드만 얻을 수 있습니다.

### 스레드가 읽기 락을 보유한 채로 쓰기 락을 얻을 수 있나요?

- 스레드가 읽기 락을 보유한 경우, 그 스레드는 쓰기 락을 얻을 수 없습니다(쓰기 락을 획득할 때 현재 읽기 락이 점유되어 있으면, 그 읽기 락을 현재 스레드가 보유하고 있는지와 상관없이 즉시 획득에 실패하기 때문).
- 스레드가 쓰기 락을 보유한 경우, 그 스레드는 계속해서 읽기 락을 얻을 수 있습니다(읽기 락을 획득할 때 쓰기 락이 점유되어 있더라도, 쓰기 락이 현재 스레드에 의해 점유되지 않은 경우에만 획득에 실패합니다).

읽기-쓰기 락의 소스 코드 분석은 [Java의 JVM 수준 락 몇 가지 이야기 - 알리바바 미들웨어](https://mp.weixin.qq.com/s/h3VIUyH9L0v14MrQJiiDbw)(중국어 글) 글을 읽어 보시길 추천합니다. 아주 잘 쓰인 글입니다.

### 읽기 락은 왜 쓰기 락으로 업그레이드할 수 없나요?

쓰기 락은 읽기 락으로 다운그레이드할 수 있지만, `ReentrantReadWriteLock`은 읽기 락을 쓰기 락으로 직접 업그레이드하는 것을 지원하지 않습니다. 핵심 원인은 여러 스레드가 동시에 읽기 락을 보유할 수 있다는 점입니다. 이 스레드들이 모두 읽기 락을 해제하지 않은 채 쓰기 락을 기다리면 서로를 기다리게 되어 쓰기 락의 독점 조건을 만족할 수 없습니다. 업그레이드가 필요하면 먼저 읽기 락을 해제한 다음 쓰기 락을 획득하고, 쓰기 락을 얻은 뒤 공유 상태를 다시 확인해야 합니다.

## StampedLock

```mermaid
flowchart TB
    subgraph StampedLock["StampedLock(JDK1.8+)"]
        style StampedLock fill:#F0F2F5,stroke:#E0E6ED,rx:10,ry:10
        subgraph Modes["모드 분류"]
            style Modes fill:#F5F7FA,stroke:#E0E6ED,rx:10,ry:10
            Write(["쓰기 락(독점): 단일 스레드가 보유, 다른 읽기/쓰기를 블로킹"]):::write
            Read(["읽기 락(비관적 읽기): 쓰기 락이 없을 때 여러 스레드가 공유"]):::read
            Optimistic(["낙관적 읽기: 쓰기 락이 없을 때 바로 접근, 제출 시 검증"]):::optimistic
        end
        subgraph Features["핵심 특징"]
            style Features fill:#F5F7FA,stroke:#E0E6ED,rx:10,ry:10
            F1(["재진입 불가, Condition 미지원"]):::feature
            F2(["우수한 성능(낙관적 읽기로 블로킹 감소)"]):::feature
            F3(["적합한 상황: 읽기 많고 쓰기 적음, 재진입 요구 없음"]):::feature
        end
    end

    classDef write fill:#C44545,color:#fff,rx:10,ry:10
    classDef read fill:#00838F,color:#fff,rx:10,ry:10
    classDef optimistic fill:#4CA497,color:#fff,rx:10,ry:10
    classDef feature fill:#E99151,color:#333,rx:10,ry:10

    linkStyle default stroke-width:1.5px,opacity:0.8
```

`StampedLock`은 면접에서 비교적 적게 묻고 그다지 중요하지 않으므로 간단히 알아 두면 충분합니다.

### StampedLock이란?

`StampedLock`은 JDK 1.8에서 도입된, 성능이 더 좋은 읽기-쓰기 락으로, 재진입이 불가능하며 조건 변수 `Condition`을 지원하지 않습니다.

일반적인 `Lock` 클래스와 달리 `StampedLock`은 `Lock`이나 `ReadWriteLock` 인터페이스를 직접 구현하지 않고, **CLH 락**을 기반으로 독립적으로 구현되었습니다(AQS도 이것을 기반으로 합니다).

```java
public class StampedLock implements java.io.Serializable {
}
```

`StampedLock`은 읽기-쓰기 제어 모드를 세 가지 제공합니다: 읽기 락, 쓰기 락, 낙관적 읽기.

- **쓰기 락**: 독점 락으로, 하나의 락을 한 스레드만 얻을 수 있습니다. 한 스레드가 쓰기 락을 얻으면 읽기 락과 쓰기 락을 요청한 다른 스레드들은 기다려야 합니다. `ReentrantReadWriteLock`의 쓰기 락과 비슷하지만, 여기서의 쓰기 락은 재진입이 불가능합니다.
- **읽기 락**(비관적 읽기): 공유 락으로, 쓰기 락을 얻은 스레드가 없으면 여러 스레드가 동시에 읽기 락을 보유할 수 있습니다. 이미 쓰기 락을 보유한 스레드가 있으면 다른 스레드의 읽기 락 획득 요청은 블로킹됩니다. `ReentrantReadWriteLock`의 읽기 락과 비슷하지만, 여기서의 읽기 락은 재진입이 불가능합니다.
- **낙관적 읽기**: 여러 스레드가 낙관적 읽기와 읽기 락을 얻는 것을 허용합니다. 동시에 쓰기 스레드 하나가 쓰기 락을 얻는 것도 허용합니다.

또한 `StampedLock`은 일정한 조건에서 이 세 가지 락 사이의 상호 변환도 지원합니다.

```java
long tryConvertToWriteLock(long stamp){}
long tryConvertToReadLock(long stamp){}
long tryConvertToOptimisticRead(long stamp){}
```

`StampedLock`은 락을 획득할 때 long 타입의 스탬프(stamp)를 반환하며, 이 스탬프는 나중에 락을 해제할 때 인자로 사용합니다. 반환된 스탬프가 0이면 락 획득에 실패했음을 뜻합니다. 현재 스레드가 이미 락을 보유한 상태에서 다시 락을 획득할 때의 반환 결과는 현재 어떤 락을 보유하고 있는지, 다시 어떤 락을 요청하는지, 그리고 블로킹 메서드를 쓰는지 `try` 메서드를 쓰는지에 따라 다릅니다:

- **현재 스레드가 쓰기 락을 보유한 채 다시 쓰기 락을 획득하는 경우**: 쓰기 락은 독점 락이므로 두 번째 획득은 기다려야 하는데, 첫 번째 쓰기 락은 두 번째 호출이 반환된 뒤에야 해제할 수 있으므로 현재 스레드가 스스로를 잠가 버립니다. 결과적으로 계속 블로킹되어 반환되지 않습니다.
- **`tryWriteLock()`을 사용하면 0이 반환됩니다**: `tryWriteLock()`은 계속 기다리지 않고 즉시 시도합니다. 획득에 성공하면 0이 아닌 스탬프를 반환하고, 실패하면 0을 반환합니다.
- **같은 스레드가 다시 비관적 읽기 락을 획득하면 새 스탬프가 반환됩니다**: 읽기 락은 공유 락이며 읽기 락끼리는 충돌하지 않으므로 정상적으로 스탬프가 반환됩니다.

진정한 "재진입 락"은 스레드 신원을 식별합니다. 여기서 `StampedLock`은 같은 스레드가 읽기 락을 2번 획득해 스탬프 2개를 반환받을 수 있지만, `StampedLock`은 락의 스레드 소유권을 기록하지 않습니다. 재진입 가능 여부를 판단하는 핵심은 독점 쓰기 락입니다. `StampedLock`의 쓰기 락은 같은 스레드가 다시 획득할 수 없으므로 재진입이 불가능합니다.

```java
// 쓰기 락
public long writeLock() {
    long s, next;  // bypass acquireWrite in fully unlocked case only
    return ((((s = state) & ABITS) == 0L &&
             U.compareAndSwapLong(this, STATE, s, next = s + WBIT)) ?
            next : acquireWrite(false, 0L));
}
// 읽기 락
public long readLock() {
    long s = state, next;  // bypass acquireRead on common uncontended case
    return ((whead == wtail && (s & ABITS) < RFULL &&
             U.compareAndSwapLong(this, STATE, s, next = s + RUNIT)) ?
            next : acquireRead(false, 0L));
}
// 낙관적 읽기
public long tryOptimisticRead() {
    long s;
    return (((s = state) & WBIT) == 0L) ? (s & SBITS) : 0L;
}
```

### StampedLock의 성능은 왜 더 좋은가요?

전통적인 읽기-쓰기 락에 비해 추가된 낙관적 읽기가 `StampedLock`이 `ReadWriteLock`보다 성능이 좋은 핵심 이유입니다. `StampedLock`의 낙관적 읽기는 쓰기 스레드 하나가 쓰기 락을 얻는 것을 허용하므로 모든 쓰기 스레드가 블로킹되지 않습니다. 즉 읽기가 많고 쓰기가 적을 때 쓰기 스레드가 쓰기 락을 얻을 기회가 있어 스레드 기아(starvation) 문제가 줄어들고 처리량이 크게 향상됩니다.

### StampedLock은 어떤 상황에 적합한가요?

`ReentrantReadWriteLock`과 마찬가지로 `StampedLock`도 읽기가 많고 쓰기가 적은 비즈니스 상황에 적합하며, `ReentrantReadWriteLock`의 대체재로 쓸 수 있고 성능이 더 좋습니다.

다만 `StampedLock`은 재진입이 불가능하고, 조건 변수 `Condition`을 지원하지 않으며, 인터럽트 연산에 대한 지원도 좋지 않다는 점(잘못 사용하면 CPU 사용률이 급등하기 쉬움)에 유의해야 합니다. `ReentrantLock`의 고급 기능이 필요하다면 `StampedLock` 사용은 그다지 권장하지 않습니다.

또한 `StampedLock`은 성능은 좋지만 사용이 상대적으로 번거롭고, 잘못 사용하면 운영 환경 문제가 발생합니다. `StampedLock`을 사용하기 전에 [StampedLock 공식 문서의 예제](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/locks/StampedLock.html)를 꼭 살펴보시길 강력히 권합니다.

### StampedLock의 하위 원리를 알고 있나요?

`StampedLock`은 `Lock`이나 `ReadWriteLock` 인터페이스를 직접 구현하지 않고 **CLH 락**을 기반으로 구현됩니다(AQS도 이것을 기반으로 합니다). CLH 락은 스핀 락을 개량한 것으로, 암묵적인 연결 리스트 큐입니다. `StampedLock`은 CLH 큐로 스레드를 관리하고, 동기화 상태 값 `state`로 락의 상태와 유형을 나타냅니다.

`StampedLock`의 원리는 AQS 원리와 비슷하므로 여기서는 자세히 소개하지 않겠습니다. 관심 있는 분들은 아래 두 글을 참고하세요:

- [AQS 상세 설명](https://javaguide.cn/java/concurrent/aqs.html)
- [StampedLock 하위 원리 분석](https://segmentfault.com/a/1190000015808032)(중국어 글)

면접 준비만 하는 거라면 AQS 원리를 이해하는 데 더 힘을 쏟는 것을 권하며, `StampedLock`의 하위 원리는 면접에서 마주칠 확률이 매우 낮습니다.

## Atomic 원자 클래스

Atomic 원자 클래스 부분의 내용은 따로 한 편의 글로 정리했습니다: [Atomic 원자 클래스 정리](java--concurrent--atomic-classes.md).

## 참고 자료

- 『자바 가상 머신 심층 이해』(중국어 도서)
- 『실전 Java 고동시성 프로그램 설계』(중국어 도서)
- Guide to the Volatile Keyword in Java - Baeldung: <https://www.baeldung.com/java-volatile>
- 꼭 짚고 넘어가야 할 Java "락" 이야기 - 메이퇀 기술팀(중국어 글): <https://tech.meituan.com/2018/11/15/java-lock.html>
- ReadWriteLock 클래스에서 읽기 락은 왜 쓰기 락으로 업그레이드할 수 없나요?(중국어 글): <https://cloud.tencent.com/developer/article/1176230>
- 스레드 기아를 고성능으로 해결하는 도구 StampedLock(중국어 글): <https://mp.weixin.qq.com/s/2Acujjr4BHIhlFsCLGwYSg>
- Java의 ThreadLocal 이해하기 - Technical Dark Room(기술 샤오헤이우)(중국어 글): <https://droidyue.com/blog/2016/03/13/learning-threadlocal-in-java/>
- ThreadLocal (Java Platform SE 8 ) - Oracle Help Center: <https://docs.oracle.com/javase/8/docs/api/java/lang/ThreadLocal.html>
