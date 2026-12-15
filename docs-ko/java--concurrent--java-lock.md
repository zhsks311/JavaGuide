---
title: "Java 락 상세 해설: 뮤텍스, 읽기-쓰기 락, 스핀 락과 synchronized 락 최적화"
description: Java 락 메커니즘을 체계적으로 정리합니다. 뮤텍스, 읽기-쓰기 락, 스핀 락부터 synchronized, ReentrantLock, AQS, StampedLock까지 락의 분류, 구현 원리, 버전별 차이와 선택 기준을 설명합니다.
category: Java
tag:
  - Java동시성
head:
  - - meta
    - name: keywords
      content: Java락,뮤텍스,읽기-쓰기 락,스핀 락,synchronized,ReentrantLock,AQS,StampedLock,CAS,락 업그레이드,락 최적화,Java동시성
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/java-lock.md

Java 동시성을 공부하다 보면 락과 관련된 이름이 쉽게 헷갈립니다. 뮤텍스, 읽기-쓰기 락, 스핀 락, 비관적 락, 낙관적 락, CAS, AQS, `synchronized`, `ReentrantLock`, `StampedLock`, 편향 락, 경량 락, 중량 락 같은 이름들입니다.

이 이름들이 모두 같은 분류 기준에 속하는 것은 아닙니다.

어떤 것은 "누가 임계 영역(Critical Section)에 들어갈 수 있는가"를 말합니다. 뮤텍스와 읽기-쓰기 락이 그렇습니다. 어떤 것은 "락을 얻지 못했을 때 어떻게 기다리는가"를 말합니다. 스핀 락과 블로킹 락이 그렇습니다. 또 어떤 것은 "공유 데이터를 수정하기 전에 먼저 잠그는가, 아니면 커밋할 때 검증하는가"를 말합니다. 비관적 락과 낙관적 락이 그렇습니다. 그리고 HotSpot이 경쟁 강도에 따라 `synchronized`를 어떻게 최적화하는지를 말하는 이름도 있습니다.

이 글에서는 먼저 락의 좌표계를 세운 다음, Java에서 자주 쓰는 락 도구가 실제로 어떻게 구현되는지 살펴봅니다. 비관적 락, 낙관적 락, CAS의 자세한 내용은 이미 사이트에 두 편의 글이 있습니다. [낙관적 락과 비관적 락 상세 해설](java--concurrent--optimistic-lock-and-pessimistic-lock.md), [CAS 상세 해설](java--concurrent--cas.md)입니다. 이 글에서는 필요한 맥락만 남기고, "락 체계를 어떻게 하나로 엮어 이해할 것인가"에 초점을 맞춥니다.

PS: 이 글은 주로 HotSpot / OpenJDK를 배경으로 합니다. `synchronized`의 monitor 상호 배제와 메모리 시맨틱은 Java/JVM 명세 차원의 내용입니다. 반면 객체 헤더, Mark Word, 경량 락, 락 팽창(Lock Inflation) 같은 내용은 HotSpot의 구현 최적화에 속하며, Java 언어 명세는 고정된 절차를 보장하지 않습니다. 편향 락은 JDK 15부터 기본적으로 비활성화되고 관련 옵션이 deprecated 되었으며, JDK 18부터는 관련 옵션이 obsoleted 되었습니다. 가상 스레드와 `synchronized` pinning에 대한 결론도 JDK 21~23과 JDK 24+를 구분해서 봐야 합니다.

먼저 표 하나로 분류 기준을 나눠 보겠습니다.

| 기준           | 대표 이름                                      | 답하는 질문                          |
| -------------- | ---------------------------------------------- | ------------------------------------ |
| 임계 영역 상호 배제 방식 | 뮤텍스, 읽기-쓰기 락                 | 누가 임계 영역에 들어갈 수 있는가    |
| 대기 전략      | 스핀 락, 블로킹 락                             | 락을 얻지 못했을 때 어떻게 기다리는가 |
| 동시성 제어 방식 | 비관적 락, 낙관적 락                         | 먼저 잠그고 수정하는가, 커밋 시점에 검증하는가 |
| 원자적 갱신 메커니즘 | CAS, Atomic 클래스                       | 블로킹 없이 단일 변수를 갱신하는 방법 |
| JVM 구현 최적화 | 경량 락, 중량 락, 락 팽창                     | HotSpot이 `synchronized`의 비용을 줄이는 방법 |
| Java 락 도구   | `synchronized`, `ReentrantLock`, `StampedLock` | 코드에서 구체적으로 무엇을 쓰는가    |

## 락은 도대체 무엇을 보호할까?

락이 해결하려는 것은 임계 영역 문제입니다. 임계 영역이란 공유된 가변 상태에 접근하며, 여러 실행 단위가 마음대로 뒤섞여 실행되면 안 되는 코드 구간을 말합니다.

![임계 영역 보호 접근 프로토콜 도식: 여러 스레드가 통일된 락 진입점을 통해 공유 상태에 접근하며, 락을 우회하거나 락 객체를 바꾸면 상호 배제 관계가 깨진다](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/os-lock-critical-section.png)

예를 들어 다음과 같은 증가 연산이 있습니다.

```java
count++;
```

소스 코드로는 한 줄이지만, 이 코드를 쪼갤 수 없는 하나의 동작으로 봐서는 안 됩니다. 스레드는 보통 `count`를 읽고, 1을 더한 다음, 다시 씁니다. 두 스레드가 동시에 실행하면 둘 다 이전 값 `0`을 읽고 각자 `1`을 계산해서 둘 다 `1`을 써 넣을 수 있습니다. 두 스레드가 모두 증가 연산을 실행했는데 결과는 한 번만 증가한 셈입니다.

락의 방식은 단순합니다. 이 코드에 들어가기 전에 락을 얻고, 실행이 끝나면 락을 해제합니다. 같은 공유 상태에 접근하는 모든 코드가 같은 락의 약속을 지키기만 하면, 원래 뒤섞일 수 있던 읽기/쓰기를 하나의 상호 배제된 구간으로 만들 수 있습니다.

여기에는 쉽게 간과되는 말이 하나 있습니다. **락이 진짜로 보호하는 것은 객체 상태에 접근하는 프로토콜이며, 객체 자체가 락을 건다고 자동으로 안전해지는 것은 아닙니다.**

`synchronized (account)`가 `account`의 모든 필드를 마법처럼 안전하게 만들어 주지는 않습니다. 다른 코드가 이 락을 우회해서 `account.balance`를 직접 수정하면 스레드 안전성은 여전히 깨집니다. MIT 6.005의 락 강의가 반복해서 강조하는 것도 이 점입니다. 락은 어떤 데이터 추상화의 표현 불변식(Representation Invariant)을 지켜야 하며, 아무 객체에나 락을 씌운다고 불변식이 계속 성립하는 것은 아닙니다.

## 뮤텍스: 같은 시각에 하나의 스레드만 진입

뮤텍스(Mutex)의 규칙은 단순합니다. 같은 시각에 최대 하나의 스레드만 락을 보유하고 임계 영역에 들어갈 수 있습니다.

Java에서는 `synchronized`와 `ReentrantLock` 모두 뮤텍스로 사용할 수 있습니다.

```java
class Counter {
    private int count;

    public synchronized void increment() {
        count++;
    }

    public synchronized int get() {
        return count;
    }
}
```

`ReentrantLock`으로 바꾸면 코드는 조금 장황해지지만 더 많은 제어권을 얻을 수 있습니다.

```java
class Counter {
    private final ReentrantLock lock = new ReentrantLock();
    private int count;

    public void increment() {
        lock.lock();
        try {
            count++;
        } finally {
            lock.unlock();
        }
    }
}
```

`try/finally`는 생략할 수 없습니다. `synchronized`의 해제 동작은 JVM이 대신 처리하므로 코드 블록이 정상 종료되든 예외로 종료되든 monitor가 해제됩니다. 반면 `ReentrantLock`은 명시적 API라서 락 획득과 해제를 직접 짝지어야 합니다. Oracle의 `ReentrantLock` 문서도 "`lock`을 호출한 직후 `try` 블록에 들어가는 것"을 권장 작성법으로 제시합니다.

뮤텍스에서 진짜 어려운 부분은 문법이 아니라 락 입자도(Lock Granularity)입니다.

큰 락 하나로 모든 연산을 감싸면 가장 편하지만 동시성 수준이 낮습니다. 여러 개의 작은 락으로 서로 다른 데이터를 나눠 보호하면 처리량은 더 좋아질 수 있지만, 락 순서, 데드락, 상태 일관성을 관리하기가 훨씬 어려워집니다. OSTEP도 POSIX mutex를 설명하면서 이 트레이드오프를 언급합니다. 데이터마다 다른 락을 쓰면 동시성을 높일 수 있지만, 프로그래머는 각 락이 정확히 어떤 상태를 보호하는지 분명히 알고 있어야 합니다.

## 읽기-쓰기 락: 읽기끼리는 공유, 쓰기는 독점

뮤텍스는 읽기 연산에도 매우 엄격합니다. 한 스레드가 읽고 있으면 다른 스레드는 읽으러 들어올 수도 없습니다. 하지만 많은 업무 객체에는 읽기가 상태를 바꾸지 않으므로 여러 읽기 스레드가 동시에 실행되어도 서로를 망가뜨리지 않는다는 특징이 있습니다.

읽기-쓰기 락은 바로 이런 상황을 위해 준비된 것입니다.

접근을 두 종류로 나눕니다.

- 읽기 락: 공유 락으로, 여러 스레드가 동시에 보유할 수 있습니다.
- 쓰기 락: 독점 락으로, 하나의 스레드만 보유할 수 있으며 쓰기 락은 읽기 락과도 상호 배제됩니다.

규칙도 기억하기 쉽습니다.

- 읽기-읽기는 상호 배제하지 않습니다.
- 읽기-쓰기는 상호 배제합니다.
- 쓰기-쓰기는 상호 배제합니다.

Java의 대표적인 구현은 `ReentrantReadWriteLock`입니다.

```java
class ProfileCache {
    private final ReentrantReadWriteLock rwLock = new ReentrantReadWriteLock();
    private final Lock readLock = rwLock.readLock();
    private final Lock writeLock = rwLock.writeLock();
    private final Map<Long, String> cache = new HashMap<>();

    public String get(long userId) {
        readLock.lock();
        try {
            return cache.get(userId);
        } finally {
            readLock.unlock();
        }
    }

    public void put(long userId, String profile) {
        writeLock.lock();
        try {
            cache.put(userId, profile);
        } finally {
            writeLock.unlock();
        }
    }
}
```

읽기-쓰기 락은 읽기가 많고 쓰기가 적으며, 읽기 연산이 충분히 짧고, 자료구조가 쉽게 깨지지 않는 상황에 적합합니다. 모든 캐시에 적합한 것도 아니고, 뮤텍스보다 항상 빠른 것도 아닙니다. 쓰기가 빈번하면 읽기 스레드와 쓰기 스레드가 계속 서로를 가로막고, 읽기-쓰기 락의 유지 비용이 오히려 이득을 상쇄할 수 있습니다.

Java는 `StampedLock`도 제공합니다. 쓰기 락, 비관적 읽기 락, 낙관적 읽기를 지원합니다. 낙관적 읽기는 전통적인 읽기 락을 실제로 보유하지 않습니다. 먼저 stamp를 얻고, 읽기를 마친 뒤 그 사이에 쓰기가 발생했는지 검증합니다.

```java
class Point {
    private final StampedLock lock = new StampedLock();
    private double x;
    private double y;

    double distanceFromOrigin() {
        long stamp = lock.tryOptimisticRead();
        double currentX = x;
        double currentY = y;
        if (!lock.validate(stamp)) {
            stamp = lock.readLock();
            try {
                currentX = x;
                currentY = y;
            } finally {
                lock.unlockRead(stamp);
            }
        }
        return Math.hypot(currentX, currentY);
    }
}
```

`StampedLock`의 낙관적 읽기에는 한계가 있습니다. 읽은 데이터가 일시적으로 일관되지 않을 수 있으므로, 지역 변수 안에서 읽기를 끝낼 수 있고 `validate`가 실패하면 다시 읽는 방식으로 보완할 수 있는 짧은 읽기 상황에만 적합합니다. 또한 `ReentrantReadWriteLock`을 그대로 대체하기도 어렵습니다. 특히 재진입(Reentrancy)을 지원하지 않는다는 점에 주의해야 합니다.

## 스핀 락: 블로킹하지 않고 제자리에서 잠시 기다린다

스레드가 락을 얻지 못했을 때 기다리는 방식은 보통 두 가지입니다.

- 블로킹: 현재 스레드를 일시 중단시키고, 나중에 운영체제가 깨워 주기를 기다립니다.
- 스핀: 스레드를 중단하지 않고 CPU에서 루프를 돌며 락을 사용할 수 있는지 계속 확인합니다.

스핀 락은 임계 영역이 매우 짧은 상황에 적합합니다. 예를 들어 락을 쥔 스레드가 곧 락을 해제할 것이라면, 대기 스레드가 곧바로 블로킹되는 것보다 "제자리에서 몇 바퀴 도는" 편이 스레드 중단과 깨움 비용보다 저렴할 수 있습니다.

문제도 여기에 있습니다. 스핀에는 CPU 비용이 듭니다. CPU를 계속 점유하기 때문입니다. 락이 오랫동안 해제되지 않거나 대기 스레드가 많으면 스핀은 CPU 시간을 헛돌기에 낭비합니다.

Java 코드에서는 CAS로 아주 작은 스핀 락 예제를 만들 수 있습니다.

```java
class SpinLock {
    private final AtomicReference<Thread> owner = new AtomicReference<>();

    public void lock() {
        Thread current = Thread.currentThread();
        while (!owner.compareAndSet(null, current)) {
            Thread.onSpinWait();
        }
    }

    public void unlock() {
        Thread current = Thread.currentThread();
        if (!owner.compareAndSet(current, null)) {
            throw new IllegalMonitorStateException();
        }
    }
}
```

이 코드는 "스핀 + CAS"의 관계를 설명하기 위한 것일 뿐, 업무용 락으로 그대로 쓰는 것은 권장하지 않습니다. 실제 락은 재진입, 공정성, 인터럽트, 타임아웃, 예외 시 해제, 모니터링 지표, 대기 큐 같은 문제를 고려해야 합니다. JDK는 이런 복잡성을 `synchronized`, `ReentrantLock`, AQS 동기화기, Atomic 클래스 안에 이미 캡슐화해 두었습니다.

## 비관적 락, 낙관적 락, CAS의 위치

비관적 락과 낙관적 락은 두 가지 동시성 제어 사고방식을 설명하는 개념이며, 특정 Java 클래스에 대응하지 않습니다.

비관적 락은 충돌이 발생할 가능성이 높다고 가정하므로, 먼저 자원을 잠근 뒤 작업합니다. `synchronized`, `ReentrantLock`, 데이터베이스의 `SELECT ... FOR UPDATE`가 대표적인 예입니다.

낙관적 락은 충돌이 자주 일어나지 않는다고 가정하므로, 다른 사람을 먼저 막지 않고 수정 사항을 커밋할 때 데이터가 바뀌었는지 확인합니다. 데이터베이스의 `version` 필드나 Java Atomic 클래스의 CAS가 이 방향에 속합니다.

CAS(Compare-And-Swap, 비교 후 교환)는 하드웨어가 지원하는 원자적 갱신 방식으로 이해할 수 있습니다. 메모리의 값이 여전히 기대한 이전 값과 같을 때만 새 값으로 바꿉니다. 그렇지 않다면 누군가 먼저 바꿨다는 뜻이므로, 현재 스레드는 재시도하거나 포기하거나 서비스 저하(Fallback) 로직으로 갈 수 있습니다.

CAS의 흔한 문제는 세 가지입니다.

- 실패 후 재시도가 CPU를 소모하며, 충돌이 심할수록 더 두드러집니다.
- 단일 변수만 자연스럽게 처리할 수 있고, 여러 변수 간의 일관성은 별도로 설계해야 합니다.
- ABA 문제: 값이 A에서 B로 바뀌었다가 다시 A로 돌아오면, 값만 봐서는 바뀐 적이 없다고 착각하게 됩니다.

ABA는 버전 번호, 타임스탬프, 또는 마크가 있는 참조로 해결할 수 있습니다. Java에는 `AtomicStampedReference`와 `AtomicMarkableReference` 같은 도구가 있지만, 업무 코드에서는 데이터 모델 자체가 버전 번호를 갖도록 하는 방식이 더 흔합니다.

이 부분을 더 펼치면 기존 글과 내용이 겹치게 됩니다. 구현 방식, 버전 번호 예제, ABA 처리, Atomic 클래스 소스 코드가 궁금하다면 다음 글을 계속 읽어 보세요.

- [낙관적 락과 비관적 락 상세 해설](java--concurrent--optimistic-lock-and-pessimistic-lock.md)
- [CAS 상세 해설](java--concurrent--cas.md)
- [Atomic 원자 클래스 정리](java--concurrent--atomic-classes.md)

## synchronized의 내부: monitor, 바이트코드, 메모리 시맨틱

`synchronized`는 Java 언어에 내장된 동기화 메커니즘으로, 인스턴스 메서드와 정적 메서드를 수식할 수도 있고 코드 블록을 감쌀 수도 있습니다.

```java
class Account {
    private long balance;

    public synchronized void deposit(long amount) {
        balance += amount;
    }

    public long balance() {
        synchronized (this) {
            return balance;
        }
    }
}
```

동기화 메서드와 동기화 코드 블록은 바이트코드 수준에서 표현이 완전히 같지는 않습니다.

- 동기화 메서드는 메서드 접근 플래그 `ACC_SYNCHRONIZED`에 의존합니다.
- 동기화 코드 블록은 `monitorenter`와 `monitorexit` 명령어를 생성합니다.

표현 방식이 어떻든 시맨틱은 monitor에 진입하고 monitor에서 나오는 것입니다. Java 언어 명세는 락 해제와 이후의 락 획득 사이의 happens-before 관계도 규정합니다. 한 스레드가 어떤 락을 해제하기 전에 한 쓰기는, 이후 같은 락을 얻는 스레드에게 보입니다.

이 점이 `synchronized`가 "상호 배제만 하는" 일반 개념의 락과 다른 부분입니다. `synchronized`는 상호 배제와 메모리 가시성을 함께 제공합니다. 임계 영역만 보호하고 가시성을 만들지 않으면 다른 스레드가 여전히 오래된 값을 읽을 수 있습니다.

또한 `synchronized`는 재진입 가능합니다. 한 스레드가 이미 어떤 객체의 monitor를 보유하고 있으면, 같은 락이 보호하는 코드에 다시 들어갈 수 있습니다. JVM은 재진입 횟수를 기록하고, 빠져나올 때 단계별로 줄여 나갑니다.

```java
class ReentrantDemo {
    public synchronized void outer() {
        inner();
    }

    public synchronized void inner() {
        // 같은 스레드가 this의 monitor에 다시 진입할 수 있다
    }
}
```

## synchronized 락 최적화: "락 업그레이드"를 고정 암기 문구로 외우지 마세요

많은 자료가 `synchronized`를 "무락 -> 편향 락 -> 경량 락 -> 중량 락"으로 설명합니다. 이 흐름은 HotSpot 초기 최적화를 이해하는 데는 도움이 되지만, 버전과 떼어서 이해해서는 안 됩니다.

JDK 6 이후 HotSpot은 `synchronized`에 대해 많은 최적화를 했습니다. 편향 락은 "항상 같은 스레드가 같은 락에 진입하는" 상황을 겨냥합니다. 경량 락은 "경쟁이 심하지 않고 여러 스레드가 시간차를 두고 진입하는" 상황을 겨냥합니다. 중량 락은 ObjectMonitor를 사용하며, 경쟁하는 스레드가 블로킹되고 깨어날 수 있습니다.

버전 차이는 따로 기억해 둘 만합니다.

- JDK 6 ~ JDK 14: 편향 락은 HotSpot의 흔한 최적화 중 하나였습니다.
- JDK 15: JEP 374가 편향 락을 기본 비활성화하고 관련 옵션을 deprecated 처리했습니다.
- JDK 18: 편향 락 관련 옵션이 obsoleted 되어, 전달하면 무시되고 경고가 출력됩니다.
- JDK 21 ~ JDK 23: 가상 스레드가 `synchronized` 안에서 블로킹되면 플랫폼 스레드를 pin 할 수 있습니다.
- JDK 24: JEP 491이 가상 스레드와 `synchronized`의 협력을 개선했습니다. `synchronized`에서 블로킹된 가상 스레드가 하부 플랫폼 스레드를 해제할 수 있게 되어 pinning 문제가 줄었습니다.

따라서 면접이나 글을 쓸 때 "HotSpot은 과거에 편향 락, 경량 락, 중량 락으로 `synchronized`의 비용을 낮췄다"고 말하는 것은 괜찮지만, 편향 락이 현대 JDK에서 반드시 거치는 기본 경로라고 말해서는 안 됩니다.

실무에서 더 중요한 결론은 따로 있습니다. 예전의 "쓸 수 있으면 쓰지 말라"는 말은 오늘날의 `synchronized`에는 더 이상 맞지 않습니다. 일반적인 상호 배제 상황에서 `synchronized`는 문법이 단순하고, 예외 시 해제도 안전하며, JIT 최적화도 성숙했습니다. 공정 락, 인터럽트 가능한 획득, 타임아웃 획득, 여러 개의 조건 큐가 필요할 때 비로소 `ReentrantLock`으로 넘어가는 것이 더 자연스럽습니다.

## ReentrantLock, Condition, AQS는 어떻게 연결될까

`ReentrantLock`은 `synchronized`보다 세밀한 제어 능력을 제공합니다.

- 공정 락과 비공정 락 중에서 선택할 수 있습니다.
- `lockInterruptibly()`로 인터럽트에 응답할 수 있습니다.
- `tryLock()` 또는 `tryLock(timeout, unit)`으로 무한 대기를 피할 수 있습니다.
- 여러 개의 `Condition`을 만들어 서로 다른 대기 조건을 분리해 관리할 수 있습니다.

대표적인 작성 예는 다음과 같습니다.

```java
class BoundedBuffer<E> {
    private final ReentrantLock lock = new ReentrantLock();
    private final Condition notFull = lock.newCondition();
    private final Condition notEmpty = lock.newCondition();
    private final Queue<E> queue = new ArrayDeque<>();
    private final int capacity;

    BoundedBuffer(int capacity) {
        this.capacity = capacity;
    }

    public void put(E item) throws InterruptedException {
        lock.lockInterruptibly();
        try {
            while (queue.size() == capacity) {
                notFull.await();
            }
            queue.add(item);
            notEmpty.signal();
        } finally {
            lock.unlock();
        }
    }

    public E take() throws InterruptedException {
        lock.lockInterruptibly();
        try {
            while (queue.isEmpty()) {
                notEmpty.await();
            }
            E item = queue.remove();
            notFull.signal();
            return item;
        } finally {
            lock.unlock();
        }
    }
}
```

여기서 `while`을 함부로 `if`로 바꿔서도 안 됩니다. 스레드가 깨어났다는 것은 "락을 다시 경쟁하고 조건을 확인할 기회가 생겼다"는 뜻일 뿐, 조건이 반드시 성립한다는 뜻이 아닙니다. 가짜 깨어남(Spurious Wakeup), 여러 대기 스레드 간의 경쟁, 다른 스레드가 먼저 조건을 소비해 버리는 경우 모두 깨어난 뒤에 조건을 다시 확인해야 합니다.

`ReentrantLock`은 내부적으로 AQS(AbstractQueuedSynchronizer)에 의존합니다. AQS는 우선 일종의 동기화기 프레임워크로 이해할 수 있습니다. `state` 하나로 동기화 상태를 나타내고, FIFO 큐로 자원을 얻지 못한 스레드를 관리하며, CAS와 `LockSupport.park/unpark`를 결합해 대기, 블로킹, 깨움을 처리합니다.

많은 동시성 도구가 AQS 위에 만들어져 있습니다. `ReentrantLock`, `Semaphore`, `CountDownLatch`, `ReentrantReadWriteLock` 같은 것들입니다. 큐, `state`, CAS, 블로킹과 깨움으로 이어지는 흐름을 더 자세히 분해해 보고 싶다면 [AQS 상세 해설](java--concurrent--aqs.md)과 [ReentrantLock의 구현으로 보는 AQS의 원리와 활용](java--concurrent--reentrantlock.md)을 이어서 보세요.

## Java 락은 어떻게 선택할까?

락을 고를 때 "어느 것이 가장 빠른가"부터 비교하려 들지 마세요. 락의 성능은 임계 영역의 길이, 경쟁 강도, 스레드 수, 실패 후 처리 방식에 따라 달라집니다. 먼저 몇 가지 질문을 분명히 하세요. 이 코드는 어떤 공유 상태를 보호하는가? 락을 쥐는 시간은 대략 얼마나 되는가? 락을 얻지 못했을 때 기다려도 되는가? 대기에 실패하면 반환할지, 재시도할지, 바로 오류를 낼지?

JVM 프로세스 안의 작은 상태를 보호하는 정도라면 `synchronized`로 충분한 경우가 많습니다. 예를 들어 필드 몇 개를 갱신하거나, 메모리 Map을 유지하거나, 객체 상태를 전환하는 경우입니다. 작성하기 짧고, 코드 블록을 빠져나올 때 자동으로 락이 해제되며, 직접 `unlock()`을 쓰다가 빠뜨릴 위험도 없습니다. 타임아웃 획득, 인터럽트 가능한 획득, 공정 락이 필요하거나, 여러 `Condition`으로 서로 다른 대기 큐를 관리해야 할 때 `ReentrantLock`으로 바꾸면 더 편합니다.

읽기가 많고 쓰기가 적다면 `ReentrantReadWriteLock`을 볼 수 있습니다. 여기서 핵심은 "쓰기가 적다"는 것이며, 읽기 메서드가 있다는 것만으로는 부족합니다. 쓰기가 빈번하면 읽기 락과 쓰기 락이 계속 서로를 막고, 읽기-쓰기 상태를 유지하는 비용도 있어서 결국 뮤텍스 하나보다 이득이 아닐 수 있습니다. `StampedLock`의 낙관적 읽기는 상황을 더 가립니다. 읽기 로직이 짧아야 하고, 중간 상태를 읽어도 큰 문제가 없어야 하며, 검증에 실패하면 다시 읽는 것을 받아들여야 합니다.

카운트, 상태 비트, 참조 하나를 갱신하는 정도라면 Atomic 클래스, `LongAdder`, `LongAccumulator` 같은 도구를 먼저 살펴보세요. 이들은 매우 짧은 원자적 갱신에 적합하며, 업무 흐름 전체를 CAS 재시도 루프에 넣는 용도에는 맞지 않습니다. 업무 흐름이 길수록 실패 재시도가 CPU를 무의미한 루프에 소모하기 쉽고, 부수 효과(Side Effect) 처리도 더 어려워집니다.

문제가 이미 JVM 경계를 넘었다면, 예를 들어 여러 애플리케이션 인스턴스가 같은 데이터베이스 레코드 한 행을 동시에 수정한다면 Java의 락으로는 제어할 수 없습니다. 충돌이 드물면 버전 번호로 낙관적 락을 쓸 수 있습니다. 충돌이 잦고 반드시 강한 일관성으로 수정해야 한다면 보통 데이터베이스 행 락, `SELECT ... FOR UPDATE`, 유니크 제약 같은 데이터베이스 메커니즘으로 돌아가야 합니다. 더 나아가 서비스 간 상호 배제가 필요하다면 Redis, ZooKeeper, 데이터베이스 같은 외부 시스템이 맡아야 하며, `synchronized`나 `ReentrantLock`에 기대할 수 없습니다.

락 입자도도 무조건 "작게"만 추구해서는 안 됩니다. 큰 락 하나는 정확성을 보장하기 쉽지만 처리량에 영향을 줄 수 있습니다. 여러 개의 작은 락으로 쪼개면 경쟁은 줄지만 락 순서, 데드락, 원인 분석 비용이 올라갑니다. 많은 경우 처음부터 세밀한 락을 잔뜩 설계하기보다, 먼저 명확한 락 하나로 불변식을 지키고 부하 테스트 결과에 따라 락을 쪼개는 편이 더 안정적입니다.

## 흔한 함정

**락 객체가 안정적이지 않다.**

락을 건 것처럼 보이는 코드가 실제로는 서로 다른 객체에 락을 걸고 있을 수 있습니다. 흔한 원인은 락 객체가 바뀔 수 있기 때문입니다. 예를 들어 문자열 연결 결과, 박싱된 객체, 재할당 가능한 필드가 그렇습니다. 스레드 A가 들어올 때는 이전 객체에 락을 걸고, 스레드 B가 들어올 때는 새 객체에 락을 걸면 양쪽이 서로 영향을 주지 못해 임계 영역이 쪼개집니다.

```java
private Object lock = new Object();

public void update() {
    synchronized (lock) {
        lock = new Object(); // 이후 스레드는 다른 락을 잡을 수 있다
    }
}
```

별도의 락 객체가 필요하다면 보통 `private final`로 정의하고, 외부 코드에 노출하지 않아야 합니다.

**외부에서 보이는 객체를 잠근다.**

`synchronized (this)`와 `synchronized (SomeClass.class)`는 때로는 문제가 없지만, 외부 코드가 이 객체로 락을 걸 수도 있어서 락 경쟁 범위를 통제할 수 없게 됩니다. 특히 라이브러리 코드는 조심해야 하며, 보통 private final 락 객체를 더 권장합니다.

```java
private final Object lock = new Object();
```

**락을 쥔 채로 느린 작업을 한다.**

락을 쥔 채 데이터베이스에 접근하거나, RPC를 호출하거나, 큰 파일을 쓰면 락 점유 시간이 길어집니다. 락을 오래 점유할수록 대기 스레드가 늘어나고, 타임아웃, 스레드 풀 고갈, 데드락 위험이 모두 높아집니다.

**락 순서가 일관되지 않다.**

두 스레드가 각각 `A -> B`와 `B -> A` 순서로 락을 잡으면 데드락이 생기기 쉽습니다. 여러 락을 함께 쓸 때는 자원에 전역적으로 안정적인 순서를 부여해야 합니다. 데드락에 대한 자세한 설명은 [데드락 상세 해설](cs-basics--operating-system--dead-lock.md)에서 볼 수 있습니다.

**스레드 안전한 클래스와 복합 연산을 혼동한다.**

`ConcurrentHashMap`의 단일 `get`, `put`은 스레드 안전하지만, "없는지 확인한 뒤 삽입"은 복합 연산이므로 `computeIfAbsent` 같은 원자적 메서드를 쓰거나 별도로 동기화해야 합니다.

```java
// 비권장: containsKey와 put 사이에 다른 스레드가 삽입할 수 있다
if (!map.containsKey(key)) {
    map.put(key, createValue());
}

// 권장: 복합 로직을 ConcurrentHashMap의 원자적 메서드에 맡긴다
map.computeIfAbsent(key, ignored -> createValue());
```

**락만 보고 자원 풀은 보지 않는다.**

운영 환경의 많은 "멈춤" 현상은 Java 락 데드락과 무관합니다. 스레드들이 데이터베이스 커넥션, HTTP 커넥션, 스레드 풀 큐, 외부 서비스 응답을 기다리고 있을 수도 있습니다. 스레드 스택에서 `WAITING`이 보인다는 것은 스레드가 기다리고 있다는 사실만 말해 줄 뿐이며, 데드락을 판단하려면 안정적인 대기 사이클을 찾아야 합니다.

## 정리

락은 일군의 동시성 제어 도구를 가리키는 총칭이므로, 상당히 큰 개념입니다.

뮤텍스와 읽기-쓰기 락은 "누가 임계 영역에 들어갈 수 있는가"에 답합니다. 스핀 락과 블로킹 락은 "락을 못 얻으면 어떻게 기다리는가"에 답합니다. 비관적 락과 낙관적 락은 "충돌이 발생하기 전과 후에 어떻게 처리하는가"에 답합니다. CAS와 Atomic 클래스는 단일 변수의 원자적 갱신을 해결합니다. `synchronized`, `ReentrantLock`, `StampedLock`, AQS는 Java가 이런 아이디어를 코드로 구현한 방식입니다.

실제로 코드를 작성할 때는 먼저 공유 상태와 불변식을 찾아내고, 그다음에 락이 무엇을 보호할지, 락 입자도는 얼마나 클지, 대기를 인터럽트할 수 있는지, 실패 시 재시도할 수 있는지를 결정하세요. 도구는 수단일 뿐이고, 정말 지켜야 할 것은 하나의 동일한 동기화 프로토콜입니다. 공유 상태에 접근하는 모든 경로가 이 프로토콜을 지켜야 합니다.

## 참고 자료

- [The Java Language Specification, Chapter 17. Threads and Locks](https://docs.oracle.com/javase/specs/jls/se24/html/jls-17.html)
- [The Java Virtual Machine Specification, monitorenter](https://docs.oracle.com/javase/specs/jvms/se24/html/jvms-6.html#jvms-6.5.monitorenter)
- [Oracle Java API: Lock](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/locks/Lock.html)
- [Oracle Java API: ReentrantLock](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/locks/ReentrantLock.html)
- [Oracle Java API: StampedLock](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/locks/StampedLock.html)
- [OpenJDK JEP 374: Deprecate and Disable Biased Locking](https://openjdk.org/jeps/374)
- [OpenJDK JEP 491: Synchronize Virtual Threads without Pinning](https://openjdk.org/jeps/491)
- [OSTEP 중국어판: Locks](https://pages.cs.wisc.edu/~remzi/OSTEP/Chinese/28.pdf)
- [MIT 6.005: Locks and Synchronization](http://web.mit.edu/6.005/www/fa15/classes/23-locks/)
