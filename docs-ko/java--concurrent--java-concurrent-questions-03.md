---
title: Java 동시성 면접 단골 질문 정리 (하)
description: "Java 동시성 심화 면접 질문: ThreadLocal 원리와 메모리 누수, 스레드 풀 파라미터 설정과 동작 원리, Future/CompletableFuture 비동기 프로그래밍, 동시성 컨테이너와 유틸리티 클래스 사용법을 자세히 설명합니다."
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: ThreadLocal,스레드 풀,Executor 프레임워크,Future,CompletableFuture,동시성 유틸리티 클래스,동시성 컨테이너,동시성 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/java-concurrent-questions-03.md

## ThreadLocal

### ThreadLocal은 어디에 쓰나요?

일반적으로 우리가 만든 변수는 어떤 스레드에서든 접근하고 수정할 수 있습니다. 이는 멀티스레드 환경에서 데이터 경쟁과 스레드 안전성 문제를 일으킬 수 있습니다. 그렇다면 **각 스레드가 자신만의 전용 로컬 변수를 가지게 하려면 어떻게 해야 할까요?**

JDK가 제공하는 `ThreadLocal` 클래스가 바로 이 문제를 해결하기 위한 것입니다. **`ThreadLocal` 클래스는 각 스레드가 자기만의 값을 바인딩할 수 있게 해 주며**, "데이터를 담는 상자"에 비유할 수 있습니다. 스레드마다 독립된 상자가 있어 비공개 데이터를 저장하고, 서로 다른 스레드의 데이터가 간섭하지 않도록 보장합니다.

`ThreadLocal` 변수를 만들면, 그 변수에 접근하는 각 스레드는 독립적인 복사본을 가지게 됩니다. `ThreadLocal`이라는 이름도 여기서 유래했습니다. 스레드는 `get()` 메서드로 자기 스레드의 로컬 복사본을 가져오거나 `set()` 메서드로 그 값을 수정할 수 있으므로 스레드 안전성 문제를 피할 수 있습니다.

간단한 예를 들어 보겠습니다. 두 사람이 보물 창고에 가서 보물을 모은다고 해 봅시다. 둘이 자루 하나를 같이 쓰면 다툼이 생기겠지만, 각자 자기 자루를 가지고 있다면 이런 문제가 없습니다. 이 두 사람을 스레드에 비유하면, `ThreadLocal`은 두 스레드가 같은 자원을 두고 경쟁하는 것을 피하게 해 주는 방법입니다.

```java
public class ThreadLocalExample {
    private static ThreadLocal<Integer> threadLocal = ThreadLocal.withInitial(() -> 0);

    public static void main(String[] args) {
        Runnable task = () -> {
            int value = threadLocal.get();
            value += 1;
            threadLocal.set(value);
            System.out.println(Thread.currentThread().getName() + " Value: " + threadLocal.get());
        };

        Thread thread1 = new Thread(task, "Thread-1");
        Thread thread2 = new Thread(task, "Thread-2");

        thread1.start(); // 출력: Thread-1 Value: 1
        thread2.start(); // 출력: Thread-2 Value: 1
    }
}
```

### ⭐️ ThreadLocal의 원리를 알고 계신가요?

`Thread` 클래스의 소스 코드부터 살펴보겠습니다.

```java
public class Thread implements Runnable {
    //......
    //이 스레드와 관련된 ThreadLocal 값. ThreadLocal 클래스가 관리한다
    ThreadLocal.ThreadLocalMap threadLocals = null;

    //이 스레드와 관련된 InheritableThreadLocal 값. InheritableThreadLocal 클래스가 관리한다
    ThreadLocal.ThreadLocalMap inheritableThreadLocals = null;
    //......
}
```

위 `Thread` 클래스 소스 코드를 보면 `Thread` 클래스에 `threadLocals`와 `inheritableThreadLocals` 변수가 하나씩 있고, 둘 다 `ThreadLocalMap` 타입임을 알 수 있습니다. `ThreadLocalMap`은 `ThreadLocal` 클래스가 구현한 커스텀 `HashMap`으로 이해하면 됩니다. 기본적으로 이 두 변수는 모두 null이며, 현재 스레드가 `ThreadLocal` 클래스의 `set` 또는 `get` 메서드를 호출할 때 비로소 생성됩니다. 실제로 이 두 메서드를 호출할 때는 `ThreadLocalMap` 클래스의 `get()`, `set()` 메서드를 호출하는 것입니다.

`ThreadLocal` 클래스의 `set()` 메서드

```java
public void set(T value) {
    //현재 요청을 처리하는 스레드를 가져온다
    Thread t = Thread.currentThread();
    //Thread 클래스 내부의 threadLocals 변수(해시 테이블 구조)를 꺼낸다
    ThreadLocalMap map = getMap(t);
    if (map != null)
        // 저장할 값을 이 해시 테이블에 넣는다
        map.set(this, value);
    else
        createMap(t, value);
}
ThreadLocalMap getMap(Thread t) {
    return t.threadLocals;
}
```

위 내용을 통해 충분히 짐작할 수 있듯이, **최종 변수는 현재 스레드의 `ThreadLocalMap`에 저장되며 `ThreadLocal`에 저장되는 것이 아닙니다. `ThreadLocal`은 `ThreadLocalMap`을 감싸서 변수 값을 전달해 주는 역할일 뿐이라고 이해할 수 있습니다.** `ThrealLocal` 클래스에서는 `Thread.currentThread()`로 현재 스레드 객체를 얻은 뒤, `getMap(Thread t)`를 통해 그 스레드의 `ThreadLocalMap` 객체에 바로 접근할 수 있습니다.

**모든 `Thread`는 `ThreadLocalMap`을 하나씩 가지고 있으며, `ThreadLocalMap`에는 `ThreadLocal`을 key로, Object 객체를 value로 하는 키-값 쌍을 저장할 수 있습니다.**

```java
ThreadLocalMap(ThreadLocal<?> firstKey, Object firstValue) {
    //......
}
```

예를 들어 같은 스레드에서 `ThreadLocal` 객체를 두 개 선언했다면, `Thread` 내부에서는 단 하나뿐인 `ThreadLocalMap`에 데이터를 저장합니다. `ThreadLocalMap`의 key는 `ThreadLocal` 객체이고, value는 그 `ThreadLocal` 객체의 `set` 메서드로 설정한 값입니다.

`ThreadLocal`의 데이터 구조는 아래 그림과 같습니다.

![ThreadLocal 데이터 구조](https://oss.javaguide.cn/github/javaguide/java/concurrent/threadlocal-data-structure.png)

`ThreadLocalMap`은 `ThreadLocal`의 정적 내부 클래스입니다.

![ThreadLocal 내부 클래스](https://oss.javaguide.cn/github/javaguide/java/concurrent/thread-local-inner-class.png)

### ⭐️ ThreadLocal 메모리 누수는 어떻게 발생하나요?

`ThreadLocal` 메모리 누수의 근본 원인은 내부 구현 방식에 있습니다.

앞에서 살펴본 것처럼 각 스레드는 `ThreadLocalMap`이라는 이름의 map을 하나씩 관리합니다. `ThreadLocal`에 값을 저장하면 실제로는 현재 스레드의 `ThreadLocalMap`에 값이 저장되며, 이때 `ThreadLocal` 인스턴스 자체가 key가 되고 저장하려는 값이 value가 됩니다.

`ThreadLocal`의 `set()` 메서드 소스는 다음과 같습니다.

```java
public void set(T value) {
    Thread t = Thread.currentThread(); // 현재 스레드를 가져온다
    ThreadLocalMap map = getMap(t);   // 현재 스레드의 ThreadLocalMap을 가져온다
    if (map != null) {
        map.set(this, value);         // 값을 설정한다
    } else {
        createMap(t, value);          // 새 ThreadLocalMap을 만든다
    }
}
```

`ThreadLocalMap`의 `set()`과 `createMap()` 메서드는 `ThreadLocal` 객체 자체를 직접 저장하지 않고, `ThreadLocal`의 해시 값으로 배열 인덱스를 계산하여 `static class Entry extends WeakReference<ThreadLocal<?>>` 타입의 배열에 저장합니다.

```java
int i = key.threadLocalHashCode & (len-1);
```

`ThreadLocalMap`의 `Entry`는 다음과 같이 정의되어 있습니다.

```java
static class Entry extends WeakReference<ThreadLocal<?>> {
    Object value;

    Entry(ThreadLocal<?> k, Object v) {
        super(k);
        value = v;
    }
}
```

`ThreadLocalMap`의 `key`와 `value` 참조 방식은 다음과 같습니다.

- **key는 약한 참조(Weak Reference)입니다**: `ThreadLocalMap`의 key는 `ThreadLocal`에 대한 약한 참조(`WeakReference<ThreadLocal<?>>`)입니다. 즉 `ThreadLocal` 인스턴스를 가리키는 강한 참조가 더 이상 없으면 가비지 컬렉터가 다음 GC 때 그 인스턴스를 회수하고, `ThreadLocalMap`에서 대응하는 key는 `null`이 됩니다.
- **value는 강한 참조입니다**: `key`가 GC로 회수되더라도 `value`는 여전히 `ThreadLocalMap.Entry`가 강하게 참조하고 있어서 GC로 회수할 수 없습니다.

`ThreadLocal` 인스턴스가 강한 참조를 잃은 뒤에도, 그에 대응하는 value는 `Entry` 객체가 강하게 참조하고 있으므로 `ThreadLocalMap`에 그대로 남아 있습니다. 스레드가 계속 살아 있으면(예: 스레드 풀의 스레드) `ThreadLocalMap`도 계속 존재하므로, key가 `null`인 entry를 가비지 컬렉션으로 회수할 수 없고 결국 메모리 누수가 발생합니다.

다시 말해 메모리 누수는 다음 두 조건을 동시에 만족해야 발생합니다.

1. `ThreadLocal` 인스턴스에 대한 강한 참조가 없어진다.
2. 스레드가 계속 살아 있어 `ThreadLocalMap`이 오래 존재한다.

`ThreadLocalMap`은 `get()`, `set()`, `remove()` 연산을 수행할 때 key가 null인 entry를 정리하려고 시도하지만, 이 정리 방식은 수동적이며 완전히 신뢰할 수는 없습니다.

**메모리 누수를 어떻게 피할 수 있을까요?**

1. `ThreadLocal`을 다 쓴 뒤에는 반드시 `remove()` 메서드를 호출해야 합니다. 가장 안전하고 가장 권장되는 방법입니다. `remove()` 메서드는 `ThreadLocalMap`에서 해당 entry를 명시적으로 제거하므로 메모리 누수 위험을 완전히 없애 줍니다. `ThreadLocal`을 `static final`로 정의했더라도 사용할 때마다 `remove()`를 호출하는 것을 강력히 권장합니다.
2. 스레드 풀처럼 스레드를 재사용하는 환경에서는 `try-finally` 블록을 사용하면 예외가 발생하더라도 `remove()` 메서드가 반드시 실행됩니다.

#### 왜 Entry의 key를 약한 참조로 설계했을까요?

이것은 면접에서 자주 나오는 고전적인 꼬리 질문입니다. `ThreadLocalMap`의 key가 약한 참조라는 것은 많이 알지만, **왜 그렇게 설계했는지**, 그리고 강한 참조로 바꾸면 어떻게 되는지는 모르는 경우가 많습니다.

먼저 전체 참조 경로를 살펴보겠습니다. 스레드가 `ThreadLocal`을 사용할 때는 다음과 같은 참조 관계가 만들어집니다.

```
강한 참조(스택/정적 변수)──→ ThreadLocal 인스턴스
                              ↑
Thread ──→ ThreadLocalMap ──→ Entry ─── key（WeakReference）──┘
                              │
                              └─── value（강한 참조）──→ 실제로 저장된 객체
```

이 참조 경로를 이해했다면, 두 가지 설계안을 비교해 보겠습니다.

**key가 강한 참조라고 가정해 봅시다(실제로는 채택하지 않았습니다).**

비즈니스 코드의 `ThreadLocal` 참조가 `null`이 되면(예: 메서드 실행 종료, 객체 회수), 비즈니스 코드는 더 이상 그 `ThreadLocal`이 필요 없습니다. 하지만 `ThreadLocalMap`의 Entry가 key를 **강한 참조**로 들고 있으므로 `ThreadLocal` 인스턴스는 여전히 GC로 회수되지 않습니다. 스레드가 종료되지 않는 한 이 `ThreadLocal`과 그에 대응하는 value가 메모리에 계속 남아, key와 value **둘 다 회수되지 않는** 메모리 누수가 발생합니다.

**key가 약한 참조인 경우(실제로 채택한 방식)**

비즈니스 코드의 `ThreadLocal` 참조가 `null`이 되면, Entry의 key가 약한 참조이므로 `ThreadLocal` 인스턴스는 다음 GC 때 회수되고 key는 `null`이 됩니다. 이때 value는 (강한 참조라서) 아직 남아 있지만, `ThreadLocalMap`이 `get()`, `set()`, `remove()` 등을 수행할 때 key가 `null`인 "stale entry"(만료된 항목)를 능동적으로 탐지해 정리하므로 value 객체가 해제됩니다.

즉 **약한 참조 설계는 일종의 "최후의 보루" 방어 장치입니다.** 개발자가 `remove()` 호출을 깜빡하더라도 JVM의 GC와 `ThreadLocalMap`의 자체 정리 로직이 함께 동작해 누수된 데이터를 회수할 가능성이 남습니다. 반면 강한 참조를 사용했다면 `remove()`를 잊는 순간 만회할 방법이 전혀 없습니다.

> 다만 이 자체 정리 메커니즘은 **수동적으로 발동**되므로(`get`/`set`/`remove` 연산을 할 때 겸사겸사 정리) 모든 만료 항목이 제때 정리된다고 보장할 수 없습니다. 따라서 **약한 참조는 메모리 누수 위험을 낮출 뿐 완전히 없애 주지는 않으며**, `remove()`를 직접 호출하는 것은 여전히 필수입니다.

#### 스레드 풀 환경의 특별한 위험

앞에서 메모리 누수의 조건 중 하나로 "스레드가 계속 살아 있음"을 언급했습니다. `new Thread()`로 스레드를 만드는 경우에는 스레드가 실행을 마치면 소멸하고, 그 스레드가 가진 `ThreadLocalMap`도 함께 GC로 회수되므로 누수의 영향이 비교적 제한적입니다.

하지만 **스레드 풀** 환경에서는 문제가 크게 증폭됩니다. 스레드 풀의 코어 스레드는 기본적으로 소멸하지 않고, 서로 다른 작업을 실행하기 위해 반복해서 재사용됩니다. 이는 다음을 의미합니다.

1. **메모리 누수가 누적될 수 있습니다**: 작업이 계속 새로운 임시 `ThreadLocal`을 만들거나, 여러 `ThreadLocal`을 사용하면서 정리하지 않으면, 강한 참조를 잃은 key가 회수된 뒤에도 대응하는 value가 재사용되는 스레드의 `ThreadLocalMap`에 남아 있을 수 있습니다. 여전히 도달 가능한 같은 `ThreadLocal`에 반복해서 `set()`을 호출하면 보통 이전 value를 교체하지만, 최신 value는 덮어쓰이거나, 제거되거나, 정리되거나, 스레드가 종료될 때까지 계속 유지됩니다.
2. **데이터 오염(더티 데이터)**: 이전 작업이 설정한 `ThreadLocal` 값을 정리하지 않으면, 같은 스레드에 배정된 다음 작업이 그 잔여 값을 읽을 수 있습니다. 이는 사용자 A의 요청이 사용자 B의 신원 정보를 읽어 버리는 것과 같은 심각한 비즈니스 로직 오류로 이어질 수 있습니다.

**메이퇀 기술 팀의 실제 장애 사례:**

메이퇀 기술 팀은 [《Java 스레드 풀 구현 원리와 메이퇀 비즈니스에서의 실전》(중국어 글)](https://tech.meituan.com/2020/04/02/java-pooling-pratice-in-meituan.html)에서 `ThreadLocal`을 잘못 사용해 발생한 운영 장애를 기록했습니다. `ThreadLocal`로 사용자 컨텍스트를 전달하는 웹 애플리케이션에서 스레드 풀로 요청을 처리하면서 요청이 끝난 뒤 `ThreadLocal`을 정리하지 않았고, 그 결과 **이후 요청이 같은 스레드를 재사용할 때 이전 요청이 남긴 사용자 정보를 읽게 되어** 사용자 데이터가 뒤섞이는 심각한 문제가 발생했습니다.

#### 알리바바 Java 개발 매뉴얼의 강제 규약

스레드 풀과 `ThreadLocal`의 조합은 이렇게 함정에 빠지기 쉽기 때문에, 《알리바바 Java 개발 매뉴얼》(중국어 도서)은 "동시성 처리" 장에서 이에 대해 **강제** 수준의 요구 사항을 제시합니다.

> **【강제】** 직접 정의한 `ThreadLocal` 변수가 기록한 현재 스레드의 값은 반드시 회수해야 합니다. 특히 스레드 풀 환경에서는 스레드가 자주 재사용되므로, 직접 정의한 `ThreadLocal` 변수를 정리하지 않으면 이후 비즈니스 로직에 영향을 주고 메모리 누수 등의 문제를 일으킬 수 있습니다. 가능하면 프록시 안에서 `try-finally` 블록으로 회수하십시오.

올바른 사용 패턴은 다음과 같습니다.

```java
// static final로 정의해 ThreadLocal 인스턴스가 반복 생성되는 것을 막는다
private static final ThreadLocal<UserContext> userContextHolder = new ThreadLocal<>();

public void processRequest(HttpServletRequest request) {
    try {
        // try 블록에서 값을 설정한다
        UserContext context = buildUserContext(request);
        userContextHolder.set(context);

        // 비즈니스 로직 실행
        doBusinessLogic();
    } finally {
        // finally 블록에서 반드시 정리하여, 예외 발생 여부와 관계없이 실행되도록 한다
        userContextHolder.remove();
    }
}
```

여기에는 세 가지 핵심 포인트가 있습니다.

1. **`ThreadLocal`을 `static final`로 선언합니다**: 이 필드에 대응하는 `ThreadLocal` 인스턴스가 호출할 때마다 반복 생성되지 않도록 하여, 이전 인스턴스가 강한 참조를 잃고 만료된 항목을 남기는 일을 피합니다. 다만 이것이 애플리케이션 전체에 `ThreadLocal` 인스턴스가 하나만 있어야 한다는 뜻은 아닙니다.
2. **`try-finally`로 `remove()` 실행을 보장합니다**: 비즈니스 로직에서 예외가 던져져도 `finally` 블록이 `ThreadLocal` 정리를 보장합니다.
3. **다음 사용 전에 덮어쓰기를 기대하지 말고 사용이 끝나면 바로 정리합니다**: 같은 `ThreadLocal`에 `set()`을 호출하면 이전 value가 교체되지만, 다음 작업이 오기 전까지 이전 값은 스레드가 계속 들고 있습니다. 코드가 다른 `ThreadLocal`을 쓰도록 바뀌면 만료된 항목이 오래 남을 수도 있습니다. 사용이 끝난 뒤 `finally`에서 `remove()`를 호출하면 메모리 점유와 데이터 오염을 즉시 막을 수 있습니다.

### ⭐️ 스레드 간에 ThreadLocal 값을 전달하려면 어떻게 하나요?

**비동기 환경에서 ThreadLocal이 왜 동작하지 않을까요?**

`ThreadLocal`의 값은 `ThreadLocal` 객체 안이 아니라 `Thread` 안에 저장됩니다.

```java
Thread → ThreadLocalMap → Entry(ThreadLocal, value)
```

`ThreadLocal`의 데이터 구조는 아래 그림과 같습니다.

![ThreadLocal 데이터 구조](https://oss.javaguide.cn/github/javaguide/java/concurrent/threadlocal-data-structure.png)

비동기 실행은 흔히 작업이 현재 스레드에서 다른 스레드(예: 스레드 풀의 워커 스레드)로 넘어가 실행된다는 뜻입니다. 스레드마다 독립적인 `ThreadLocalMap`을 따로 관리하므로, 기본적으로 `ThreadLocal`의 컨텍스트는 비동기 실행 시 자동으로 전달되지 않습니다.

**스레드 간에 ThreadLocal 값을 전달하려면 어떻게 해야 할까요?**

이 문제를 해결하기 위해 업계에는 두 가지 주류 해결책이 있습니다. 하나는 JDK 기본 제공 방식이고, 다른 하나는 알리바바가 오픈소스로 공개한 방식입니다.

1. `InheritableThreadLocal`: JDK 1.2에서 제공한 클래스로 `ThreadLocal`을 상속합니다. `InheritableThreadLocal`을 사용하면 자식 스레드를 만들 때 자식 스레드가 부모 스레드의 `ThreadLocal` 값을 물려받지만, 스레드 풀 환경에서의 `ThreadLocal` 값 전달은 지원하지 못합니다.
2. `TransmittableThreadLocal`: `TransmittableThreadLocal`(줄여서 TTL)은 알리바바가 오픈소스로 공개한 유틸리티 클래스로, `InheritableThreadLocal`을 상속하고 기능을 강화하여 스레드 풀 환경에서도 `ThreadLocal` 값 전달을 지원합니다. 프로젝트 주소: <https://github.com/alibaba/transmittable-thread-local>.

#### InheritableThreadLocal 원리

`InheritableThreadLocal`은 비동기 스레드를 만들 때 부모 스레드의 `ThreadLocal` 값을 물려받는 기능을 구현합니다. 이 클래스는 JDK 팀이 제공한 것으로, JDK 소스 패키지의 `Thread` 클래스를 개조하여 스레드 생성 시 `ThreadLocal` 값이 전달되도록 구현했습니다.

**`InheritableThreadLocal`의 값은 어디에 저장될까요?**

`Thread` 클래스에 `inheritableThreadLocals`라는 이름의 새로운 `ThreadLocalMap`을 추가했습니다. 이 변수는 스레드 간에 전달해야 하는 `ThreadLocal` 값을 저장합니다. 다음과 같습니다.

```JAVA
class Thread implements Runnable {
    ThreadLocal.ThreadLocalMap threadLocals = null;
    ThreadLocal.ThreadLocalMap inheritableThreadLocals = null;
}
```

**`ThreadLocal` 값은 어떻게 전달될까요?**

`Thread` 클래스의 생성자를 개조하여 구현했습니다. `Thread` 스레드를 만들 때 부모 스레드의 `inheritableThreadLocals` 변수를 가져와 자식 스레드에 대입하면 됩니다. 관련 코드는 다음과 같습니다.

```JAVA
// Thread의 생성자는 init() 메서드를 호출한다
private void init(/* ... */) {
	// 1. 부모 스레드를 가져온다
    Thread parent = currentThread();
    // 2. 부모 스레드의 inheritableThreadLocals를 자식 스레드에 대입한다
    if (inheritThreadLocals && parent.inheritableThreadLocals != null)
        this.inheritableThreadLocals =
        	ThreadLocal.createInheritedMap(parent.inheritableThreadLocals);
}
```

**`InheritableThreadLocal` 방식에는 어떤 문제가 있을까요?**

이 방식의 결함은 **일회성**이라는 점입니다. 스레드를 생성하는 시점에 딱 한 번만 복사가 일어납니다. 그런데 요즘 개발에서는 스레드 풀을 많이 사용하고, 스레드 풀 안의 스레드는 재사용됩니다.

이런 상황을 생각해 보세요. 작업 A가 스레드 1에서 실행되면서 자신의 `ThreadLocal` 값을 스레드 풀의 자식 스레드 2에 넘겨주었습니다. 작업 A가 끝나자 스레드 1은 쉬러 갔습니다. 이어서 작업 B가 와서 스레드 3에서 실행되는데, 스레드 풀이 방금 그 자식 스레드 2를 재사용해 작업 B의 일부를 실행합니다. 이때 자식 스레드 2의 `ThreadLocal`에는 작업 A가 넘겨준 더티 데이터가 그대로 남아 있고, 정작 작업 B(스레드 3)의 컨텍스트는 전혀 전달되지 않습니다. 이렇게 데이터 오염과 컨텍스트 유실이 발생합니다.

#### TransmittableThreadLocal 원리

JDK는 기본적으로 스레드 풀 환경에서 `ThreadLocal` 값을 전달하는 기능을 지원하지 않습니다. 그래서 알리바바가 이 기능을 구현하기 위한 도구 `TransmittableThreadLocal`을 오픈소스로 공개했습니다.

알리바바는 JDK 소스를 수정할 수 없으므로, TTL은 **데코레이터 패턴**을 영리하게 활용해 작업(`Runnable`/`Callable`)이나 스레드 풀(`Executor`)을 강화하고, 컨텍스트를 전달하는 시점을 "스레드 생성 시"에서 "작업 제출 및 실행 시"로 미룹니다.

TTL의 핵심 로직은 세 단계(CRR)로 요약할 수 있습니다.

- **Capture(캡처)**: 작업을 제출하는 순간(예: `execute` 호출) `TtlRunnable`이 `TransmittableThreadLocal.Transmitter.capture()`를 호출합니다. 내부적으로 관리하는 `holder` 컬렉션을 통해 현재 부모 스레드의 모든 활성 TTL 변수를 가져와 스냅숏으로 저장합니다.
- **Replay(재생)**: 스레드 풀의 워커 스레드가 `run()` 메서드를 실행하기 전에 `replay()`를 호출합니다. 스냅숏의 값을 현재 워커 스레드에 `set`하고, 그 스레드에 원래 있던 기존 값은 백업해 둡니다.
- **Restore(복원)**: 작업 실행이 끝나면 `restore()`를 호출합니다. 백업을 바탕으로 워커 스레드를 실행 전 상태로 되돌려 컨텍스트 오염이나 메모리 누수를 방지합니다.

다음은 TTL 공식 문서가 제공하는 CRR 전체 과정의 시퀀스 다이어그램입니다.

![TTL 공식 문서가 제공하는 CRR 전체 과정의 시퀀스 다이어그램](https://oss.javaguide.cn/github/javaguide/java/concurrent/ttl-crr-timing-diagram.png)

이해하기 쉽지 않죠? 직접 그린 아래 CRR 시퀀스 다이어그램을 보면 더 명확하고 직관적입니다.

```mermaid
sequenceDiagram
    participant P as 부모 스레드（Submitter）
    participant W as TTL 래퍼（TtlRunnable / Agent）
    participant C as 스레드 풀 워커 스레드（Worker）

    Note over P: 1. set context = "A"
    P->>W: 2. 작업 제출（Capture）
    Note right of W: 부모 스레드의 모든 활성 TTL 변수 스냅숏을 캡처

    W->>C: 3. 작업 실행 run()
    Note over C: 4. Replay
    Note right of C: 워커 스레드의 기존 TTL 값을 백업하고<br/>Capture로 얻은 값을 설정

    Note over C: 5. 비즈니스 로직 실행<br/>get context = "A"

    Note over C: 6. Restore
    Note right of C: 워커 스레드의 기존 TTL 값을 복원하여<br/>컨텍스트 오염 방지

    C-->>P: 7. 작업 실행 종료

```

즉 TTL의 본질은 작업을 제출할 때 컨텍스트를 Capture하고, 작업을 실행하기 전에 Replay하며, 작업이 끝나면 스레드 상태를 Restore함으로써 스레드 풀에서도 `ThreadLocal` 전달을 안전하게 지원하는 것입니다.

TTL은 두 가지 주요 적용 방식을 제공하므로, 침투성 요구 사항과 개조 비용에 따라 선택하면 됩니다.

**1. 명시적 래핑(수동 적용)**

`TtlRunnable.get(Runnable)` 또는 `TtlCallable.get(Callable)`로 작업을 감싸고, `TtlExecutors.getTtlExecutor(Executor)`, `getTtlExecutorService(...)`로 스레드 풀을 감쌉니다. 이 방식은 명확하고 제어하기 쉽지만 비즈니스 코드가 협조해야 하므로 어느 정도 침투성이 있습니다.

아래 코드는 TTL이 CRR을 통해 스레드 풀 재사용과 거부 정책을 지원하면서도 `ThreadLocal` 컨텍스트를 안전하게 전달하고 격리하는 모습을 보여 줍니다.

```java
public class TtlContextHolder {
    private static final Logger log = LoggerFactory.getLogger(TtlContextHolder.class);

    // 1. static final를 사용해 TTL 인스턴스가 반복 생성되지 않도록 하여 메모리 누수를 방지한다
    // copy 메서드 재정의(선택): 참조 타입이라면 깊은 복사 구현을 권장한다
    private static final TransmittableThreadLocal<String> CONTEXT = new TransmittableThreadLocal<String>() {
        @Override
        public String copy(String parentValue) {
            // 기본은 참조를 그대로 반환한다. 변경 가능한 객체(예: Map)라면 여기서 새 객체를 만들어야 한다
            return parentValue;
        }
    };

    // 2. 스레드 풀 초기화: TtlExecutors로 한 번만 감싸도록 보장한다
    private static final ExecutorService TTL_EXECUTOR_SERVICE;

    static {
        ExecutorService rawExecutor = new ThreadPoolExecutor(
                2, 4, 60L, TimeUnit.SECONDS,
                new LinkedBlockingQueue<>(1000), (Runnable r) -> new Thread(r, "ttl-worker-" + r.hashCode()),
                new ThreadPoolExecutor.CallerRunsPolicy() // 핵심: TTL은 이 거부 정책을 완벽하게 지원한다
        );
        // 원본 스레드 풀을 감싼다
        TTL_EXECUTOR_SERVICE = TtlExecutors.getTtlExecutorService(rawExecutor);
    }

    public static void main(String[] args) throws Exception {
        try {
            // 3. 부모 스레드에서 컨텍스트를 설정한다
            CONTEXT.set("value-set-in-parent");
            log.info("부모 스레드 컨텍스트: {}", CONTEXT.get());

            // 4. 람다로 작업 제출을 간결하게 한다
            TTL_EXECUTOR_SERVICE.execute(() -> {
                log.info("비동기 작업(Runnable)이 읽은 컨텍스트: {}", CONTEXT.get());
                // 비즈니스 로직을 흉내 낸다
                // 주의: 자식 스레드의 수정이 부모 스레드에 영향을 주는지는 copy()가 깊은 복사를 했는지에 달려 있다
                CONTEXT.set("value-modified-in-child");
            });

            Future<String> future = TTL_EXECUTOR_SERVICE.submit(() -> {
                log.info("비동기 작업(Callable)이 읽은 컨텍스트: {}", CONTEXT.get());
                return "Success";
            });

            future.get();

            // 5. 부모 스레드 컨텍스트가 오염되지 않았는지 확인한다
            log.info("부모 스레드 최종 컨텍스트: {}", CONTEXT.get());

        } finally {
            // 6. 현재 스레드(부모 스레드)의 컨텍스트를 정리한다. 자식 스레드의 컨텍스트는 TTL의 Restore 메커니즘이 자동으로 복원한다
            CONTEXT.remove();
        }
    }
}
```

출력:

```ba
09:06:31.438 INFO  [main] TtlContextHolder - 부모 스레드 컨텍스트: value-set-in-parent
09:06:31.452 INFO  [ttl-worker-1663166483] TtlContextHolder - 비동기 작업(Runnable)이 읽은 컨텍스트: value-set-in-parent
09:06:31.453 INFO  [ttl-worker-841283083] TtlContextHolder - 비동기 작업(Callable)이 읽은 컨텍스트: value-set-in-parent
09:06:31.453 INFO  [main] TtlContextHolder - 부모 스레드 최종 컨텍스트: value-set-in-parent
```

이 코드를 직접 테스트해 보려면 TTL의 Maven 의존성을 추가하는 것을 잊지 마세요.

```XML
<dependency>
    <groupId>com.alibaba</groupId>
    <artifactId>transmittable-thread-local</artifactId>
    <version>2.14.4</version>
</dependency>
```

**2. 비침투적 적용(Java Agent)**

Java Agent를 통해 클래스 로딩 단계에서 스레드 풀 관련 클래스를 바이트코드 수준으로 강화하여 TTL의 컨텍스트 전달 로직을 자동으로 주입합니다. 그러면 비즈니스 코드를 전혀 고치지 않고도 컨텍스트가 전달됩니다. 이 방식은 비즈니스 코드가 TTL의 존재를 알 필요가 없지만 구현 복잡도는 상대적으로 높습니다.

TTL Agent는 기본적으로 다음 JDK 실행기 컴포넌트를 장식합니다.

1. **표준 스레드 풀**: `java.util.concurrent.ThreadPoolExecutor`와 `java.util.concurrent.ScheduledThreadPoolExecutor`.
2. **ForkJoin 계열**: `java.util.concurrent.ForkJoinTask`(따라서 `CompletableFuture`와 Java 8 병렬 스트림 `Stream`도 투명하게 지원).
3. **레거시 컴포넌트**: `java.util.TimerTask`(v2.7.0부터 지원, v2.11.2부터 기본 활성화).

Java 실행 인자에 `-javaagent` 설정을 추가합니다.

```bash
# 기본 설정
java -javaagent:path/to/transmittable-thread-local-2.x.y.jar \
     -cp classes \
     com.your.app.Main
```

#### 활용 시나리오

1. **부하 테스트 트래픽 표시**: 부하 테스트 시나리오에서 `ThreadLocal`에 부하 테스트 마커를 저장해 부하 테스트 트래픽과 실제 트래픽을 구분합니다. 마커가 유실되면 부하 테스트 트래픽이 운영 트래픽으로 잘못 처리될 수 있습니다.
2. **컨텍스트 전달**: 분산 시스템에서 분산 추적 정보(예: Trace ID)나 사용자 컨텍스트 정보를 전달합니다.

#### 정리

`ThreadLocal`의 값은 기본적으로 스레드 간에 전달되지 않습니다. 값이 **각 `Thread` 객체 자신의** `ThreadLocalMap`에 저장되고, 부모 스레드와 자식 스레드는 서로 다른 객체이기 때문입니다.

이 문제를 해결하는 방법은 크게 두 가지입니다.

1. **JDK의 InheritableThreadLocal**: **자식 스레드를 생성**할 때 부모 스레드의 값을 자식 스레드에 **복사**해 줍니다. 하지만 **스레드 풀** 환경에서는 동작하지 않는다는 문제가 있습니다. 스레드 풀은 스레드를 **재사용**하므로, 스레드가 이전 작업에서 전달된 **더티 데이터**를 가지고 있을 수 있기 때문입니다.
2. **알리바바의 TransmittableThreadLocal (TTL)**: 우리 프로젝트에서 사용하는 방식이며 스레드 풀 문제를 전문적으로 해결합니다. 원리는 스레드 풀에 **작업을 제출**할 때 부모 스레드의 `ThreadLocal` 값을 **캡처**해 작업과 **묶어 두는** 것입니다. 스레드 풀의 어떤 스레드가 그 작업을 실행하려 할 때 캡처해 둔 값을 그 스레드에 **설정**하고, 작업 실행이 끝나면 다시 **정리**합니다.

간단히 말해 **InheritableThreadLocal은 스레드에 묶여 있어 생성 시점에만 유효하고, TTL은 작업에 묶여 있어 스레드 풀을 완벽하게 지원합니다.**

## 스레드 풀

### 스레드 풀이란 무엇인가요?

이름 그대로 스레드 풀은 여러 스레드를 관리하는 리소스 풀입니다. 처리할 작업이 생기면 스레드 풀에서 스레드를 가져와 처리하고, 처리가 끝난 뒤에도 스레드는 곧바로 소멸하지 않고 다음 작업을 기다립니다.

### ⭐️ 왜 스레드 풀을 사용해야 하나요?

풀링(Pooling) 기법은 이미 많이 접해 보셨을 것입니다. 스레드 풀, 데이터베이스 커넥션 풀, HTTP 커넥션 풀 등이 모두 이 아이디어를 적용한 것입니다. 풀링 기법의 핵심 아이디어는 리소스를 얻을 때마다 드는 비용을 줄이고 리소스 활용도를 높이는 것입니다.

스레드 풀은 리소스(작업 하나를 실행하는 것을 포함)를 제한하고 관리하는 방법을 제공합니다. 각 스레드 풀은 완료한 작업 수와 같은 기본 통계 정보도 관리합니다. 스레드 풀을 사용하면 주로 다음과 같은 이점이 있습니다.

1. **리소스 소모 감소**: 스레드 풀 안의 스레드는 재사용할 수 있습니다. 스레드가 작업 하나를 끝내도 바로 소멸하지 않고 풀로 돌아가 다음 작업을 기다립니다. 덕분에 스레드를 자주 생성하고 소멸할 때 드는 오버헤드를 피할 수 있습니다.
2. **응답 속도 향상**: 스레드 풀은 보통 일정 수의 코어 스레드(또는 "상주 작업자")를 유지하므로, 작업이 들어오면 이미 존재하는 유휴 스레드에 바로 넘겨 실행할 수 있습니다. 스레드를 만드는 시간이 절약되어 작업이 더 빨리 처리됩니다.
3. **스레드 관리 용이성 향상**: 스레드 풀을 사용하면 풀 안의 스레드를 통합 관리할 수 있습니다. 스레드 풀의 크기(코어 스레드 수, 최대 스레드 수), 작업 큐의 종류와 크기, 거부 정책 등을 설정할 수 있어 동시에 실행되는 스레드의 총량을 제어하고 리소스 고갈을 막아 시스템 안정성을 보장합니다. 또한 스레드 풀은 보통 모니터링 인터페이스도 제공하므로 풀의 실행 상태(활성 스레드 수, 대기 중인 작업 수 등)를 파악해 튜닝하기 편합니다.

### 스레드 풀은 어떻게 만드나요?

Java에서 스레드 풀을 만드는 방법은 크게 두 가지입니다.

**방법 1: `ThreadPoolExecutor` 생성자로 직접 만들기(권장)**

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/threadpoolexecutor-construtors.png)

그림의 "기본 스레드 팩토리"와 "기본 거부 정책"은 해당 생성자에 대응하는 인자를 명시적으로 넘기지 않았을 때 `ThreadPoolExecutor`가 기본 구현을 사용한다는 뜻이며, 메서드와 설명이 어긋난 것이 아닙니다.

이 방법은 개발자가 스레드 풀의 핵심 파라미터를 명확히 지정할 수 있고 스레드 풀의 동작을 더 세밀하게 제어할 수 있어 리소스 고갈 위험을 피할 수 있으므로 가장 권장됩니다.

**방법 2: `Executors` 유틸리티 클래스로 만들기(운영 환경에서는 권장하지 않음)**

`Executors` 유틸리티 클래스가 제공하는 스레드 풀 생성 메서드는 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/executors-new-thread-pool-methods.png)

`Executors` 유틸리티 클래스로 다음과 같은 여러 유형의 스레드 풀을 만들 수 있습니다.

- `FixedThreadPool`: 정상 동작 중에는 최대 고정된 수의 워커 스레드를 사용합니다. 스레드는 예외로 종료된 뒤 교체될 수 있고 스레드 풀이 종료될 때도 빠져나가므로, 전체 생애 주기 동안 항상 수가 고정되어 있는 것은 아닙니다. 새 작업이 제출되었을 때 풀에 유휴 스레드가 있으면 즉시 실행하고, 없으면 새 작업을 작업 큐에 임시로 저장해 두었다가 스레드가 한가해지면 큐의 작업을 처리합니다.
- `SingleThreadExecutor`: 스레드가 하나뿐인 스레드 풀입니다. 작업이 둘 이상 제출되면 작업 큐에 저장되고, 스레드가 한가해지면 선입선출 순서로 큐의 작업을 실행합니다.
- `CachedThreadPool`: 상황에 따라 스레드 수를 조절하는 스레드 풀입니다. 스레드 수는 정해져 있지 않지만, 재사용할 수 있는 유휴 스레드가 있으면 그 스레드를 우선 사용합니다. 모든 스레드가 작업 중인데 새 작업이 제출되면 새 스레드를 만들어 처리합니다. 모든 스레드는 현재 작업을 끝낸 뒤 풀로 돌아가 재사용됩니다.
- `ScheduledThreadPool`: 주어진 지연 시간 후에 작업을 실행하거나 주기적으로 작업을 실행하는 스레드 풀입니다.

### ⭐️ 왜 내장 스레드 풀을 사용하지 말라고 하나요?

《알리바바 Java 개발 매뉴얼》(중국어 도서)의 "동시성 처리" 장은 스레드 리소스는 반드시 스레드 풀을 통해 제공해야 하며, 애플리케이션에서 스레드를 직접 명시적으로 만들어서는 안 된다고 분명히 밝히고 있습니다.

**왜일까요?**

> 스레드 풀을 사용하면 스레드를 생성하고 소멸하는 데 드는 시간과 시스템 리소스 오버헤드를 줄이고 리소스 부족 문제를 해결할 수 있습니다. 스레드 풀을 사용하지 않으면 시스템이 같은 종류의 스레드를 대량으로 만들어 메모리를 소진하거나 "과도한 컨텍스트 스위칭" 문제가 생길 수 있습니다.

또한 《알리바바 Java 개발 매뉴얼》은 스레드 풀을 `Executors`로 만들지 말고 `ThreadPoolExecutor` 생성자로 만들도록 강제합니다. 이렇게 하면 코드를 작성하는 개발자가 스레드 풀의 동작 규칙을 더 명확히 이해하게 되어 리소스 고갈 위험을 피할 수 있습니다.

`Executors`가 반환하는 스레드 풀 객체의 단점은 다음과 같습니다(뒤에서 자세히 설명합니다).

- `FixedThreadPool`과 `SingleThreadExecutor`: 블로킹 큐 `LinkedBlockingQueue`를 사용하며, 작업 큐의 최대 길이가 `Integer.MAX_VALUE`로 사실상 무제한(unbounded)이라 요청이 대량으로 쌓여 OOM이 발생할 수 있습니다.
- `CachedThreadPool`: 동기 큐 `SynchronousQueue`를 사용하며, 생성할 수 있는 스레드 수가 `Integer.MAX_VALUE`입니다. 작업이 너무 많고 실행 속도가 느리면 스레드가 대량으로 생성되어 OOM이 발생할 수 있습니다.
- `ScheduledThreadPool`과 `SingleThreadScheduledExecutor`: 무제한 지연 블로킹 큐 `DelayedWorkQueue`를 사용하며, 작업 큐의 최대 길이가 `Integer.MAX_VALUE`라 요청이 대량으로 쌓여 OOM이 발생할 수 있습니다.

```java
public static ExecutorService newFixedThreadPool(int nThreads) {
    // LinkedBlockingQueue의 기본 길이는 Integer.MAX_VALUE로, 사실상 무제한이다
    return new ThreadPoolExecutor(nThreads, nThreads,0L, TimeUnit.MILLISECONDS,new LinkedBlockingQueue<Runnable>());

}

public static ExecutorService newSingleThreadExecutor() {
    // LinkedBlockingQueue의 기본 길이는 Integer.MAX_VALUE로, 사실상 무제한이다
    return new FinalizableDelegatedExecutorService (new ThreadPoolExecutor(1, 1,0L, TimeUnit.MILLISECONDS,new LinkedBlockingQueue<Runnable>()));

}

// 동기 큐 SynchronousQueue는 용량이 없고, 최대 스레드 수는 Integer.MAX_VALUE`
public static ExecutorService newCachedThreadPool() {

    return new ThreadPoolExecutor(0, Integer.MAX_VALUE,60L, TimeUnit.SECONDS,new SynchronousQueue<Runnable>());

}

// DelayedWorkQueue(지연 블로킹 큐)
public static ScheduledExecutorService newScheduledThreadPool(int corePoolSize) {
    return new ScheduledThreadPoolExecutor(corePoolSize);
}
public ScheduledThreadPoolExecutor(int corePoolSize) {
    super(corePoolSize, Integer.MAX_VALUE, 0, NANOSECONDS,
          new DelayedWorkQueue());
}
```

### ⭐️ 스레드 풀의 주요 파라미터에는 어떤 것이 있고, 각각 무엇을 의미하나요?

```java
    /**
     * 주어진 초기 파라미터로 새 ThreadPoolExecutor를 만든다.
     */
    public ThreadPoolExecutor(int corePoolSize,//스레드 풀의 코어 스레드 수
                              int maximumPoolSize,//스레드 풀의 최대 스레드 수
                              long keepAliveTime,//스레드 수가 코어 스레드 수보다 많을 때, 초과된 유휴 스레드가 살아 있을 수 있는 최대 시간
                              TimeUnit unit,//시간 단위
                              BlockingQueue<Runnable> workQueue,//작업 큐. 실행을 기다리는 작업을 저장하는 큐
                              ThreadFactory threadFactory,//스레드 팩토리. 스레드를 만드는 데 사용하며 보통 기본값이면 충분하다
                              RejectedExecutionHandler handler//거부 정책. 제출된 작업이 너무 많아 제때 처리할 수 없을 때 작업을 처리하는 정책을 직접 정의할 수 있다
                               ) {
        if (corePoolSize < 0 ||
            maximumPoolSize <= 0 ||
            maximumPoolSize < corePoolSize ||
            keepAliveTime < 0)
            throw new IllegalArgumentException();
        if (workQueue == null || threadFactory == null || handler == null)
            throw new NullPointerException();
        this.corePoolSize = corePoolSize;
        this.maximumPoolSize = maximumPoolSize;
        this.workQueue = workQueue;
        this.keepAliveTime = unit.toNanos(keepAliveTime);
        this.threadFactory = threadFactory;
        this.handler = handler;
    }
```

`ThreadPoolExecutor`의 가장 중요한 3개 파라미터:

- `corePoolSize`: 기본적으로 유휴 상태여도 스레드 풀에 계속 유지되는 스레드 수입니다. 코어 스레드 타임아웃이 활성화되지 않았고 워커 스레드가 이 값보다 적으면, 새 작업이 들어올 때 우선 스레드 생성이 일어납니다.
- `maximumPoolSize`: 스레드 풀에 존재할 수 있는 최대 워커 스레드 수입니다.
- `workQueue`: 워커 스레드 수가 `corePoolSize`에 도달하면 새 작업은 먼저 큐에 넣으려고 시도합니다. 큐에 넣지 못하고 워커 스레드 수가 `maximumPoolSize`보다 작을 때만 스레드 풀이 스레드를 더 만듭니다.

`ThreadPoolExecutor`의 그 밖의 주요 파라미터:

- `keepAliveTime`: 스레드 풀의 스레드 수가 `corePoolSize`보다 많아 비코어 스레드(코어 스레드 이외의 스레드)가 있을 때, 이 비코어 스레드는 유휴 상태가 되어도 바로 소멸하지 않고 기다리다가, 대기 시간이 `keepAliveTime`을 넘으면 회수되어 소멸합니다.
- `unit`: `keepAliveTime` 파라미터의 시간 단위입니다.
- `threadFactory`: executor가 새 스레드를 만들 때 사용합니다.
- `handler`: 거부 정책입니다(뒤에서 따로 자세히 설명합니다).

아래 그림은 스레드 풀의 각 파라미터가 서로 어떤 관계인지 이해하는 데 도움이 됩니다(그림 출처: 《Java 성능 튜닝 실전》(중국어 도서)).

![스레드 풀 파라미터 간의 관계](https://oss.javaguide.cn/github/javaguide/java/concurrent/relationship-between-thread-pool-parameters.png)

### 스레드 풀의 코어 스레드도 회수되나요?

`ThreadPoolExecutor`는 기본적으로 코어 스레드가 유휴 상태여도 회수하지 않습니다. 스레드를 만드는 오버헤드를 줄이기 위해서이며, 코어 스레드는 보통 오랫동안 활성 상태를 유지해야 하기 때문입니다. 다만 스레드 풀을 주기적으로 사용하고 빈도가 높지 않은(주기 사이에 뚜렷한 유휴 시간이 있는) 시나리오라면 `allowCoreThreadTimeOut(boolean value)` 메서드의 인자를 `true`로 설정하는 것을 고려해 볼 수 있습니다. 그러면 유휴 상태(시간 간격은 `keepAliveTime`으로 지정)인 코어 스레드가 회수됩니다.

```java
public void allowCoreThreadTimeOut(boolean value) {
    // 타임아웃 메커니즘을 활성화하려면 코어 스레드의 keepAliveTime이 0보다 커야 한다
    if (value && keepAliveTime <= 0) {
        throw new IllegalArgumentException("Core threads must have nonzero keep alive times");
    }
    // allowCoreThreadTimeOut 값을 설정한다
    if (value != allowCoreThreadTimeOut) {
        allowCoreThreadTimeOut = value;
        // 타임아웃 메커니즘을 활성화했다면 코어 스레드를 포함해 유휴 스레드를 모두 정리한다
        if (value) {
            interruptIdleWorkers();
        }
    }
}
```

### 코어 스레드가 유휴 상태일 때는 어떤 상태인가요?

코어 스레드가 유휴 상태일 때의 상태는 다음 두 가지 경우로 나뉩니다.

- **코어 스레드의 생존 시간을 설정한 경우**: 코어 스레드는 유휴 상태에서 `WAITING` 상태가 되어 작업을 가져오기를 기다립니다. 블로킹 대기 시간이 코어 스레드 생존 시간을 넘으면 그 스레드는 작업을 종료하고, 스레드 풀의 워커 스레드 집합에서 제거되며, 스레드 상태는 `TERMINATED`가 됩니다.
- **코어 스레드의 생존 시간을 설정하지 않은 경우**: 코어 스레드는 유휴 상태에서 계속 `WAITING` 상태로 작업을 가져오기를 기다리며, 스레드 풀 안에 계속 살아 있습니다.

큐에 처리 가능한 작업이 생기면 블로킹된 스레드가 깨어나고, 스레드 상태가 `WAITING`에서 `RUNNABLE`로 바뀐 뒤 해당 작업을 실행합니다.

이제 관련 소스 코드로 스레드 풀 내부가 어떻게 동작하는지 살펴보겠습니다.

스레드 풀 내부에서 스레드는 `Worker`로 추상화되며, `Worker`가 시작되면 작업 큐에서 작업을 계속 가져옵니다.

작업을 가져올 때는 `timed` 값에 따라 작업 큐(`BlockingQueue`)에서 작업을 가져오는 방식이 결정됩니다.

"코어 스레드의 생존 시간을 설정했거나" 또는 "스레드 수가 코어 스레드 수를 초과했다면" `timed`를 `true`로 표시하며, 이는 작업을 가져올 때 `poll()`로 타임아웃을 지정해야 함을 뜻합니다.

- `timed == true`: `poll(timeout, unit)`으로 작업을 가져옵니다. `poll(timeout, unit)`으로 작업을 가져오다 타임아웃이 되면 현재 스레드는 실행을 종료(`TERMINATED`)하고 스레드 풀에서 제거됩니다.
- `timed == false`: `take()`로 작업을 가져옵니다. `take()`로 작업을 가져오면 현재 스레드는 계속 블로킹되어 대기(`WAITING`)합니다.

소스 코드는 다음과 같습니다.

```JAVA
// ThreadPoolExecutor
private Runnable getTask() {
    boolean timedOut = false;
    for (;;) {
        // ...

        // 1. "코어 스레드의 생존 시간을 설정했거나" 또는 "스레드 수가 코어 스레드 수를 초과했다면" timed는 true이다.
        boolean timed = allowCoreThreadTimeOut || wc > corePoolSize;
        // 2. 스레드 수를 차감한다.
        // wc > maximuimPoolSize: 스레드 풀의 스레드 수가 최대 스레드 수를 초과한 경우. wc는 스레드 풀의 스레드 수이다.
        // timed && timeOut: timeOut은 작업 가져오기가 타임아웃되었음을 나타낸다.
        // 두 가지 경우로 나뉜다. 코어 스레드에 생존 시간이 설정되어 있고 && 작업 가져오기가 타임아웃되면 스레드 수를 차감하고, 스레드 수가 코어 스레드 수를 초과했고 && 작업 가져오기가 타임아웃되면 스레드 수를 차감한다.
        if ((wc > maximumPoolSize || (timed && timedOut))
            && (wc > 1 || workQueue.isEmpty())) {
            if (compareAndDecrementWorkerCount(c))
                return null;
            continue;
        }
        try {
            // 3. timed가 true이면 poll()로 작업을 가져오고, 아니면 take()로 작업을 가져온다.
            Runnable r = timed ?
                workQueue.poll(keepAliveTime, TimeUnit.NANOSECONDS) :
                workQueue.take();
            // 4. 작업을 가져오면 반환한다.
            if (r != null)
                return r;
            timedOut = true;
        } catch (InterruptedException retry) {
            timedOut = false;
        }
    }
}
```

### ⭐️ 스레드 풀의 거부 정책에는 어떤 것이 있나요?

현재 동시에 실행 중인 스레드 수가 최대 스레드 수에 도달했고 큐도 작업으로 가득 찼다면, `ThreadPoolExecutor`는 다음과 같은 정책을 정의해 두고 있습니다.

- `ThreadPoolExecutor.AbortPolicy`: `RejectedExecutionException`을 던져 새 작업 처리를 거부합니다.
- `ThreadPoolExecutor.CallerRunsPolicy`: 호출자 자신의 스레드에서 작업을 실행합니다. 즉 `execute` 메서드를 호출한 스레드에서 거부된 작업을 직접 실행(`run`)하며, 실행기가 이미 종료되었다면 그 작업은 버려집니다. 따라서 이 정책은 새 작업 제출 속도를 낮추어 프로그램 전체 성능에 영향을 줍니다. 애플리케이션이 이런 지연을 감당할 수 있고 모든 작업 요청이 반드시 실행되어야 한다면 이 정책을 선택할 수 있습니다.
- `ThreadPoolExecutor.DiscardPolicy`: 새 작업을 처리하지 않고 그냥 버립니다.
- `ThreadPoolExecutor.DiscardOldestPolicy`: 이 정책은 처리되지 않은 가장 오래된 작업 요청을 버립니다.

예를 들어 Spring의 `ThreadPoolTaskExecutor`로, 또는 `ThreadPoolExecutor` 생성자로 직접 스레드 풀을 만들 때 `RejectedExecutionHandler` 거부 정책을 지정하지 않으면 기본으로 `AbortPolicy`가 사용됩니다. 이 거부 정책에서는 큐가 가득 차면 `ThreadPoolExecutor`가 `RejectedExecutionException` 예외를 던져 새로 들어온 작업을 거부하며, 이는 그 작업의 처리를 잃게 된다는 뜻입니다. 스레드 풀이 아직 실행 중일 때 작업을 곧바로 버리는 것을 피하고 싶다면 `CallerRunsPolicy`를 사용해 작업을 `execute()`를 호출한 스레드에 되돌려 실행하게 할 수 있습니다. 스레드 풀이 이미 종료되었다면 이 정책도 작업을 버립니다.

```java
public static class CallerRunsPolicy implements RejectedExecutionHandler {

        public CallerRunsPolicy() { }

        public void rejectedExecution(Runnable r, ThreadPoolExecutor e) {
            if (!e.isShutdown()) {
                // 스레드 풀의 스레드가 아니라 메인 스레드가 직접 실행한다
                r.run();
            }
        }
    }
```

### 포화 상태에서 가능한 한 작업을 버리지 않으려면 어떤 거부 정책을 선택해야 하나요?

스레드 풀이 아직 실행 중이고 호출 스레드가 작업을 동기적으로 실행하는 것을 받아들일 수 있는 시나리오라면 `CallerRunsPolicy`를 고려할 수 있습니다. 이 정책은 "어떤 상황에서도 작업을 잃지 않는다"는 보장을 제공하지는 않습니다. 스레드 풀이 종료된 뒤에는 작업이 버려지고, 프로세스가 비정상 종료되면 메모리상의 거부 정책으로는 작업을 복구할 수 없습니다. 강한 보장이 필요하다면 영속화나 메시지 큐와 함께 사용해야 합니다.

여기서 `CallerRunsPolicy`의 소스 코드를 함께 살펴보겠습니다.

```java
public static class CallerRunsPolicy implements RejectedExecutionHandler {

        public CallerRunsPolicy() { }


        public void rejectedExecution(Runnable r, ThreadPoolExecutor e) {
            //현재 프로그램이 종료되지 않았다면, execute 메서드를 실행한 스레드로 이 작업을 실행한다
            if (!e.isShutdown()) {

                r.run();
            }
        }
    }
```

소스 코드에서 알 수 있듯이, 현재 프로그램이 종료되지 않은 한 `execute` 메서드를 실행한 스레드가 그 작업을 실행합니다.

### CallerRunsPolicy 거부 정책에는 어떤 위험이 있고, 어떻게 해결하나요?

앞에서도 언급했듯이, 스레드 풀이 포화되었을 때 호출 스레드를 통해 배압(back pressure)을 주어 작업을 직접 버리는 것을 최대한 피하고 싶다면 `CallerRunsPolicy`가 선택지가 될 수 있습니다.

다만 `CallerRunsPolicy`로 넘어온 작업이 매우 오래 걸리는 작업이고 작업을 제출하는 스레드가 메인 스레드라면, 메인 스레드가 블로킹되어 프로그램의 정상 동작에 영향을 줄 수 있습니다.

간단한 예를 들어 보겠습니다. 이 스레드 풀은 최대 스레드 수를 2로, 블로킹 큐 크기를 1로 제한했습니다(따라서 4번째 작업부터 거부 정책을 타게 됩니다). `ThreadUtil`은 Hutool이 제공하는 유틸리티 클래스입니다.

```java
public class ThreadPoolTest {

    private static final Logger log = LoggerFactory.getLogger(ThreadPoolTest.class);

    public static void main(String[] args) {
        // 코어 스레드 수 1, 최대 스레드 수 2인 스레드 풀을 만든다
        // 스레드 수가 코어 스레드 수보다 많을 때 초과된 유휴 스레드의 최대 생존 시간은 60초이고,
        // 작업 큐는 용량 1의 ArrayBlockingQueue, 포화 정책은 CallerRunsPolicy이다.
        ThreadPoolExecutor threadPoolExecutor = new ThreadPoolExecutor(1,
                2,
                60,
                TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(1),
                new ThreadPoolExecutor.CallerRunsPolicy());

        // 첫 번째 작업 제출: 코어 스레드가 실행한다
        threadPoolExecutor.execute(() -> {
            log.info("코어 스레드가 첫 번째 작업을 실행");
            ThreadUtil.sleep(1, TimeUnit.MINUTES);
        });

        // 두 번째 작업 제출: 코어 스레드가 사용 중이므로 작업은 큐에 들어가 대기한다
        threadPoolExecutor.execute(() -> {
            log.info("비코어 스레드가 큐에 들어간 두 번째 작업을 처리");
            ThreadUtil.sleep(1, TimeUnit.MINUTES);
        });

        // 세 번째 작업 제출: 코어 스레드가 사용 중이고 큐도 가득 찼으므로 비코어 스레드를 만들어 처리한다
        threadPoolExecutor.execute(() -> {
            log.info("비코어 스레드가 세 번째 작업을 처리");
            ThreadUtil.sleep(1, TimeUnit.MINUTES);
        });

        // 네 번째 작업 제출: 코어 스레드와 비코어 스레드가 모두 사용 중이고 큐도 가득 찼으므로, CallerRunsPolicy에 따라 작업을 제출한 스레드(즉 메인 스레드)가 실행한다
        threadPoolExecutor.execute(() -> {
            log.info("메인 스레드가 네 번째 작업을 처리");
            ThreadUtil.sleep(2, TimeUnit.MINUTES);
        });

        // 다섯 번째 작업 제출: 메인 스레드가 네 번째 작업에 묶여 있으므로, 메인 스레드가 실행을 마칠 때까지 이 작업은 제출될 수 없다
        threadPoolExecutor.execute(() -> {
            log.info("코어 스레드가 다섯 번째 작업을 실행");
        });

        // 스레드 풀을 종료한다
        threadPoolExecutor.shutdown();
    }
}

```

출력:

```bash
18:19:48.203 INFO  [pool-1-thread-1] c.j.concurrent.ThreadPoolTest - 코어 스레드가 첫 번째 작업을 실행
18:19:48.203 INFO  [pool-1-thread-2] c.j.concurrent.ThreadPoolTest - 비코어 스레드가 세 번째 작업을 처리
18:19:48.203 INFO  [main] c.j.concurrent.ThreadPoolTest - 메인 스레드가 네 번째 작업을 처리
18:20:48.212 INFO  [pool-1-thread-2] c.j.concurrent.ThreadPoolTest - 비코어 스레드가 큐에 들어간 두 번째 작업을 처리
18:21:48.219 INFO  [pool-1-thread-2] c.j.concurrent.ThreadPoolTest - 코어 스레드가 다섯 번째 작업을 실행
```

출력 결과를 보면 `CallerRunsPolicy` 거부 정책 때문에 오래 걸리는 작업이 메인 스레드에서 실행되었고, 그 결과 스레드 풀이 막혀 이후 작업이 제때 실행되지 못하며, 심한 경우 OOM으로 이어질 가능성이 큽니다.

문제의 본질에서 출발해 보겠습니다. 호출자가 `CallerRunsPolicy`를 쓰는 것은 모든 작업이 실행되기를 바라기 때문이고, 당장 처리할 수 없는 작업은 블로킹 큐 `BlockingQueue`에 보관됩니다. 그렇다면 메모리가 허용하는 한 블로킹 큐 `BlockingQueue`의 크기를 늘리고 힙 메모리를 조정해 더 많은 작업을 담을 수 있게 하여, 작업이 정확히 실행되도록 보장할 수 있습니다.

CPU를 충분히 활용하기 위해 스레드 풀의 `maximumPoolSize`(최대 스레드 수) 파라미터를 조정할 수도 있습니다. 그러면 작업 처리 속도가 높아져, `BlockingQueue`에 누적된 작업이 너무 많아 메모리가 바닥나는 것을 피할 수 있습니다.

![블로킹 큐 크기와 최대 스레드 수 조정](https://oss.javaguide.cn/github/javaguide/java/concurrent/threadpool-reject-2-threadpool-reject-01.png)

서버 리소스가 활용 가능한 한계에 도달했다면, 설계 전략 차원에서 스레드 풀의 스케줄링 방식을 바꿔야 한다는 뜻입니다. 메인 스레드가 멈추는 근본 원인은 어떤 작업도 버리고 싶지 않기 때문입니다. 발상을 바꿔서, 작업이 버려지지 않도록 보장하면서 서버에 여유가 있을 때 제때 처리하는 방법은 없을까요?

여기서 **작업 영속화**라는 아이디어를 제시합니다. 작업 영속화에는 다음이 포함되며 이에 국한되지 않습니다.

1. 작업 테이블을 설계해 MySQL 데이터베이스에 작업을 저장한다.
2. Redis 캐시에 작업을 저장한다.
3. 작업을 메시지 큐에 제출한다.

방안 1을 예로 구현 로직을 간단히 소개하겠습니다.

1. `RejectedExecutionHandler` 인터페이스를 구현해 거부 정책을 직접 정의합니다. 이 거부 정책은 스레드 풀이 당장 처리할 수 없는(이때 블로킹 큐는 가득 찬 상태) 작업을 DB에 저장(MySQL에 저장)하는 역할을 합니다. 참고로 스레드 풀이 당장 처리할 수 없는 작업은 먼저 블로킹 큐에 들어가며, 블로킹 큐가 가득 차야 거부 정책이 발동합니다.
2. `BlockingQueue`를 상속해 혼합형 블로킹 큐를 구현합니다. 이 큐는 JDK의 `ArrayBlockingQueue`를 포함합니다. 또한 이 혼합형 블로킹 큐는 작업을 꺼내 처리하는 로직을 수정해야 합니다. 즉 `take()` 메서드를 재정의해, 작업을 꺼낼 때 먼저 데이터베이스에서 가장 오래된 작업을 읽고, 데이터베이스에 작업이 없을 때 `ArrayBlockingQueue`에서 작업을 꺼냅니다.

![일부 작업을 MySQL에 저장](https://oss.javaguide.cn/github/javaguide/java/concurrent/threadpool-reject-2-threadpool-reject-02.png)

전체 구현 로직은 비교적 단순하며, 핵심은 커스텀 거부 정책과 블로킹 큐입니다. 이렇게 하면 스레드 풀의 스레드가 모두 가득 찼을 때 거부 정책을 통해 최신 작업을 MySQL 데이터베이스에 영속화할 수 있고, 스레드 풀이 모든 작업을 처리할 여유가 생기면 데이터베이스의 작업을 우선 처리하게 하여 "기아(Starvation)" 문제를 피할 수 있습니다.

물론 이 문제에 대해서는 다른 주류 프레임워크의 방식을 참고할 수도 있습니다. Netty의 거부 정책은 스레드 풀 밖의 스레드를 직접 만들어 이 작업을 처리합니다. 작업을 실시간으로 처리하기 위한 이 방식은 좋은 하드웨어가 필요할 수 있고, 임시로 만든 스레드는 정확한 모니터링이 어렵습니다.

```java
private static final class NewThreadRunsPolicy implements RejectedExecutionHandler {
    NewThreadRunsPolicy() {
        super();
    }
    public void rejectedExecution(Runnable r, ThreadPoolExecutor executor) {
        try {
            //임시 스레드를 만들어 작업을 처리한다
            final Thread t = new Thread(r, "Temporary task executor");
            t.start();
        } catch (Throwable e) {
            throw new RejectedExecutionException(
                    "Failed to start a new thread", e);
        }
    }
}
```

ActiveMQ는 지정한 시간 안에 최대한 작업을 큐에 넣으려고 시도해 최대한의 전달을 보장합니다.

```java
new RejectedExecutionHandler() {
                @Override
                public void rejectedExecution(final Runnable r, final ThreadPoolExecutor executor) {
                    try {
                        //시간 제한을 두고 블로킹 대기하여 가능한 한 전달한다
                        executor.getQueue().offer(r, 60, TimeUnit.SECONDS);
                    } catch (InterruptedException e) {
                        throw new RejectedExecutionException("Interrupted waiting for BrokerService.worker");
                    }
                    throw new RejectedExecutionException("Timed Out while attempting to enqueue Task.");
                }
            });
```

### 스레드 풀에서 주로 쓰는 블로킹 큐에는 어떤 것이 있나요?

새 작업이 들어오면 먼저 현재 실행 중인 스레드 수가 코어 스레드 수에 도달했는지 확인하고, 도달했다면 새 작업은 큐에 저장됩니다.

스레드 풀마다 사용하는 블로킹 큐가 다르며, 내장 스레드 풀과 함께 살펴볼 수 있습니다.

- 용량이 `Integer.MAX_VALUE`인 `LinkedBlockingQueue`(무제한 블로킹 큐): `FixedThreadPool`과 `SingleThreadExecutor`가 사용합니다. `FixedThreadPool`은 코어 스레드 수만큼의 스레드만 만들 수 있고(코어 스레드 수와 최대 스레드 수가 같음), `SingleThreadExecutor`는 스레드를 하나만 만들 수 있으므로(코어 스레드 수와 최대 스레드 수가 모두 1) 두 풀의 작업 큐는 가득 차는 일이 없습니다.
- `SynchronousQueue`(동기 큐): `CachedThreadPool`이 사용합니다. `SynchronousQueue`는 용량이 없고 요소를 저장하지 않으며, 제출된 작업에 유휴 스레드가 있으면 그 스레드로 처리하고, 없으면 새 스레드를 만들어 처리하도록 보장하기 위한 것입니다. 즉 `CachedThreadPool`의 최대 스레드 수는 `Integer.MAX_VALUE`로, 스레드 수가 무한히 늘어날 수 있다고 볼 수 있으며 스레드가 대량으로 생성되어 OOM이 발생할 수 있습니다.
- `DelayedWorkQueue`(지연 큐): `ScheduledThreadPool`과 `SingleThreadScheduledExecutor`가 사용합니다. `DelayedWorkQueue`의 내부 요소는 넣은 시간 순이 아니라 지연 시간의 길이에 따라 정렬되며, 내부적으로 "힙" 자료구조를 사용해 큐에서 나가는 작업이 항상 현재 큐에서 실행 시각이 가장 빠른 작업이 되도록 보장합니다. `DelayedWorkQueue`는 무제한 큐입니다. 내부는 배열이지만 배열 용량이 부족하면 자동으로 확장되므로 큐는 가득 차지 않습니다. 작업이 계속 제출되면 모두 큐에 추가됩니다. 이는 스레드 풀의 스레드 수가 코어 스레드 수를 넘지 않으며, 이 큐를 사용하는 스레드 풀에서는 최대 스레드 수 파라미터가 의미가 없다는 뜻입니다.
- `ArrayBlockingQueue`(유한 블로킹 큐): 내부가 배열로 구현되어 있으며 용량은 한번 정하면 바꿀 수 없습니다.

### ⭐️ 스레드 풀이 작업을 처리하는 흐름을 알고 계신가요?

![스레드 풀 구현 원리 도해](https://oss.javaguide.cn/github/javaguide/java/concurrent/thread-pool-principle.png)

1. 현재 실행 중인 스레드 수가 코어 스레드 수보다 적으면 새 스레드를 만들어 작업을 실행합니다.
2. 현재 실행 중인 스레드 수가 코어 스레드 수 이상이지만 최대 스레드 수보다 적으면, 그 작업을 작업 큐에 넣어 실행을 기다리게 합니다.
3. 작업 큐에 작업을 넣는 데 실패했지만(작업 큐가 가득 참) 현재 실행 중인 스레드 수가 최대 스레드 수보다 적으면 새 스레드를 만들어 작업을 실행합니다.
4. 현재 실행 중인 스레드 수가 이미 최대 스레드 수와 같아서 새 스레드를 만들면 최대 스레드 수를 넘게 된다면, 현재 작업은 거부되고 거부 정책이 `RejectedExecutionHandler.rejectedExecution()` 메서드를 호출합니다.

재미있는 작은 질문을 하나 더 해 보겠습니다. **스레드 풀에서 작업을 제출하기 전에 미리 스레드를 만들어 둘 수 있을까요?**

네, 가능합니다! `ThreadPoolExecutor`는 작업을 제출하기 전에 코어 스레드를 미리 만들어 스레드 풀 워밍업 효과를 낼 수 있도록 두 가지 메서드를 제공합니다.

- `prestartCoreThread()`: 스레드 하나를 시작해 작업을 기다리게 합니다. 이미 코어 스레드 수에 도달했다면 이 메서드는 false를, 아니면 true를 반환합니다.
- `prestartAllCoreThreads()`: 모든 코어 스레드를 시작하고, 시작에 성공한 코어 스레드 수를 반환합니다.

### ⭐️ 스레드 풀의 스레드에서 예외가 발생하면 소멸하나요, 재사용하나요?

결론부터 말하면 두 경우로 나누어 봐야 합니다.

- **`execute()`로 작업을 제출한 경우**: 작업이 `execute()`로 스레드 풀에 제출되어 실행 중 예외를 던졌을 때, 그 예외가 작업 안에서 잡히지 않으면 예외로 인해 현재 스레드가 종료되고 예외는 콘솔이나 로그 파일에 출력됩니다. 스레드 풀은 이런 스레드 종료를 감지해 새 스레드를 만들어 대체하므로, 설정된 스레드 수는 그대로 유지됩니다.
- **`submit()`으로 작업을 제출한 경우**: `submit()`으로 제출한 작업에서 실행 중 예외가 발생하면 그 예외는 직접 출력되지 않습니다. 대신 예외는 `submit()`이 반환한 `Future` 객체에 담깁니다. `Future.get()` 메서드를 호출하면 `ExecutionException`을 잡을 수 있습니다. 이 경우 스레드는 예외 때문에 종료되지 않고 스레드 풀에 계속 남아 이후 작업을 실행할 준비를 합니다.

간단히 정리하면, `execute()`를 쓸 때는 잡히지 않은 예외로 스레드가 종료되고 스레드 풀이 새 스레드를 만들어 대체합니다. `submit()`을 쓸 때는 예외가 `Future`에 담기고 스레드는 계속 재사용됩니다.

이런 설계 덕분에 `submit()`은 호출자가 예외를 어떻게 처리할지 결정할 수 있어 더 유연한 오류 처리 메커니즘을 제공하고, `execute()`는 실행 결과에 신경 쓸 필요가 없는 시나리오에 적합합니다.

구체적인 소스 분석은 이 글을 참고하세요: [스레드 풀의 스레드에서 예외가 발생하면: 소멸할까, 재사용할까? - 징둥 기술(중국어 글)](https://mp.weixin.qq.com/s/9ODjdUU-EwQFF5PrnzOGfw).

### ⭐️ 스레드 풀에 이름은 어떻게 붙이나요?

스레드 풀을 초기화할 때 명시적으로 이름(스레드 풀 이름 접두사)을 지정하면 문제를 찾는 데 도움이 됩니다.

기본적으로 만들어지는 스레드 이름은 `pool-1-thread-n` 같은 형태로 비즈니스적인 의미가 없어 문제를 추적하기 어렵습니다.

스레드 풀의 스레드에 이름을 붙이는 방법은 보통 다음 두 가지입니다.

**1. guava의 `ThreadFactoryBuilder` 활용**

```java
ThreadFactory threadFactory = new ThreadFactoryBuilder()
                        .setNameFormat(threadNamePrefix + "-%d")
                        .setDaemon(true).build();
ExecutorService threadPool = new ThreadPoolExecutor(corePoolSize, maximumPoolSize, keepAliveTime, TimeUnit.MINUTES, workQueue, threadFactory);
```

**2. `ThreadFactory`를 직접 구현**

```java
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * 스레드 팩토리. 스레드 이름을 설정해 문제를 찾는 데 도움이 된다.
 */
public final class NamingThreadFactory implements ThreadFactory {

    private final AtomicInteger threadNum = new AtomicInteger();
    private final String name;

    /**
     * 이름이 있는 스레드 풀 생산 팩토리를 만든다
     */
    public NamingThreadFactory(String name) {
        this.name = name;
    }

    @Override
    public Thread newThread(Runnable r) {
        Thread t = new Thread(r);
        t.setName(name + " [#" + threadNum.incrementAndGet() + "]");
        return t;
    }
}
```

### 스레드 풀 크기는 어떻게 정하나요?

스레드 풀을 크게 설정하는 편이 낫다고 생각하는 사람도 많을 것입니다! 저는 이것이 분명 문제가 있다고 생각합니다. 일상에서 흔한 예를 들어 보겠습니다. **사람이 많다고 일이 잘되는 것은 아니며, 소통 비용만 늘어납니다. 원래 3명이면 될 일에 6명을 데려온다고 효율이 오를까요? 그렇지 않을 것입니다.** 스레드 수가 너무 많을 때의 영향도 일에 몇 명을 투입하느냐와 같으며, 멀티스레드 환경에서는 주로 **컨텍스트 스위칭** 비용이 늘어납니다. 컨텍스트 스위칭이 무엇인지 모른다면 아래 설명을 보세요.

> 컨텍스트 스위칭:
>
> 멀티스레드 프로그래밍에서는 보통 스레드 수가 CPU 코어 수보다 많고, CPU 코어 하나는 어느 순간에든 하나의 스레드만 사용할 수 있습니다. 이 스레드들이 모두 제대로 실행되도록 CPU는 스레드마다 타임 슬라이스를 할당하고 돌아가며 실행하는 방식을 씁니다. 한 스레드의 타임 슬라이스를 다 쓰면 다시 준비(ready) 상태가 되어 다른 스레드에 CPU를 양보하는데, 이 과정이 한 번의 컨텍스트 스위칭입니다. 요약하면, 현재 작업은 CPU 타임 슬라이스를 다 쓰고 다른 작업으로 전환되기 전에 자신의 상태를 저장해 두어 다음에 이 작업으로 다시 전환될 때 그 상태를 불러올 수 있게 합니다. **작업이 저장되었다가 다시 로드되는 과정이 한 번의 컨텍스트 스위칭입니다.**
>
> 컨텍스트 스위칭은 보통 계산 집약적입니다. 즉 상당한 프로세서 시간이 필요하며, 초당 수십~수백 번 일어나는 스위칭 하나하나가 나노초 단위의 시간을 요구합니다. 따라서 컨텍스트 스위칭은 시스템 입장에서 많은 CPU 시간을 소모한다는 뜻이고, 사실 운영체제에서 시간을 가장 많이 소모하는 연산일 수 있습니다.
>
> Linux는 다른 운영체제(다른 Unix 계열 시스템 포함)에 비해 장점이 많은데, 그중 하나가 컨텍스트 스위칭과 모드 스위칭에 드는 시간이 매우 적다는 것입니다.

현실에서 사람들이 협력해 일하는 것에 빗대면, 스레드 풀 크기는 너무 크거나 너무 작으면 모두 문제가 되고 적절해야 가장 좋다는 점은 분명합니다.

- 스레드 풀 크기를 너무 작게 설정하면, 같은 시간에 처리할 작업/요청이 많을 때 많은 요청/작업이 작업 큐에서 실행을 기다리게 되고, 심지어 작업 큐가 가득 차면 작업/요청을 처리하지 못하거나, 많은 작업이 작업 큐에 쌓여 OOM이 발생할 수도 있습니다. 이는 분명히 문제이며 CPU가 충분히 활용되지 못합니다.
- 스레드 수를 너무 크게 설정하면 많은 스레드가 동시에 CPU 자원을 두고 경쟁하게 되어 컨텍스트 스위칭이 많아지고, 스레드 실행 시간이 늘어나 전체 실행 효율에 영향을 줍니다.

간단하면서 적용 범위가 넓은 공식이 있습니다.

- **CPU 집약적 작업(N+1):** 이런 작업은 주로 CPU 자원을 소모하므로 스레드 수를 N(CPU 코어 수)+1로 설정할 수 있습니다. CPU 코어 수보다 하나 더 많은 스레드는 스레드에 간헐적으로 발생하는 페이지 폴트나 그 밖의 이유로 작업이 일시 중단될 때의 영향을 막기 위한 것입니다. 작업이 중단되면 CPU가 유휴 상태가 되는데, 이때 추가된 스레드 하나가 CPU의 유휴 시간을 충분히 활용할 수 있습니다.
- **I/O 집약적 작업(2N):** 이런 작업이 있는 애플리케이션에서는 시스템이 대부분의 시간을 I/O 상호작용 처리에 쓰고, 스레드는 I/O를 처리하는 동안 CPU를 점유하지 않으므로 그 CPU를 다른 스레드가 사용할 수 있습니다. 따라서 I/O 집약적 작업이 있는 애플리케이션에서는 스레드를 더 많이 설정할 수 있고, 구체적인 계산 방법은 2N입니다.

**CPU 집약적 작업인지 I/O 집약적 작업인지 어떻게 판단할까요?**

CPU 집약적 작업은 간단히 말해 CPU의 계산 능력을 쓰는 작업입니다. 예를 들어 메모리에서 대량의 데이터를 정렬하는 경우입니다. 네트워크 읽기, 파일 읽기와 같은 작업은 모두 I/O 집약적이며, 이런 작업은 CPU 계산에 드는 시간이 I/O 작업 완료를 기다리는 시간에 비해 매우 적고 대부분의 시간을 I/O 작업이 끝나기를 기다리는 데 씁니다.

> 🌈 더 알아보기(참고: [issue#1737](https://github.com/Snailclimb/JavaGuide/issues/1737)):
>
> 스레드 수를 더 엄밀하게 계산하는 방법은 `최적 스레드 수 = N(CPU 코어 수)∗(1+WT(스레드 대기 시간)/ST(스레드 계산 시간))`입니다. 여기서 `WT(스레드 대기 시간) = 스레드 총 실행 시간 - ST(스레드 계산 시간)`입니다.
>
> 스레드 대기 시간의 비율이 높을수록 더 많은 스레드가 필요하고, 스레드 계산 시간의 비율이 높을수록 더 적은 스레드가 필요합니다.
>
> JDK에 포함된 도구 VisualVM으로 `WT/ST` 비율을 확인할 수 있습니다.
>
> CPU 집약적 작업의 `WT/ST`는 0에 가깝거나 0이므로, 스레드 수를 N(CPU 코어 수)∗(1+0) = N으로 설정할 수 있고, 이는 앞에서 말한 N(CPU 코어 수)+1과 거의 비슷합니다.
>
> I/O 집약적 작업에서는 거의 전부가 스레드 대기 시간이므로 이론상 스레드 수를 2N으로 설정할 수 있습니다(원래대로라면 WT/ST 결과가 꽤 클 텐데, 여기서 2N을 선택한 이유는 스레드를 너무 많이 만드는 것을 피하기 위해서일 것입니다).

공식은 참고용일 뿐이며, 실제로는 프로젝트의 실제 운영 상황에 따라 동적으로 조정해야 합니다. 뒤에서 소개하는 메이퇀의 스레드 풀 파라미터 동적 설정 방식은 매우 훌륭하고 실용적입니다!

### ⭐️ 스레드 풀의 파라미터를 동적으로 수정하려면 어떻게 하나요?

메이퇀 기술 팀은 [《Java 스레드 풀 구현 원리와 메이퇀 비즈니스에서의 실전》(중국어 글)](https://tech.meituan.com/2020/04/02/java-pooling-pratice-in-meituan.html)에서 스레드 풀 파라미터를 사용자가 설정할 수 있게 만드는 아이디어와 방법을 소개했습니다.

메이퇀 기술 팀의 아이디어는 주로 스레드 풀의 핵심 파라미터를 사용자가 설정할 수 있게 하는 것입니다. 이 세 가지 핵심 파라미터는 다음과 같습니다.

- **`corePoolSize`:** 기본적으로 유휴 상태여도 스레드 풀에 계속 유지되는 스레드 수입니다. 워커 스레드가 이 값보다 적으면 새 작업이 들어올 때 우선 스레드 생성이 일어납니다.
- **`maximumPoolSize`:** 스레드 풀에 존재할 수 있는 최대 워커 스레드 수입니다.
- **`workQueue`:** 워커 스레드 수가 `corePoolSize`에 도달하면 새 작업은 먼저 큐에 넣으려고 시도하며, 큐에 넣지 못했을 때 `maximumPoolSize`를 넘지 않는 범위에서 스레드를 더 만듭니다.

**왜 이 세 파라미터일까요?**

저는 [Java 스레드 풀 상세 설명](https://javaguide.cn/java/concurrent/java-thread-pool-summary.html) 글에서 이 세 파라미터가 `ThreadPoolExecutor`에서 가장 중요한 파라미터이며 스레드 풀이 작업을 처리하는 전략을 사실상 결정한다고 이미 설명했습니다.

**파라미터 동적 설정은 어떻게 지원할까요?** `ThreadPoolExecutor`가 제공하는 다음 메서드들을 보세요.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/threadpoolexecutor-methods.png)

특히 주의해야 할 것은 `corePoolSize`입니다. 실행 중에 이 파라미터를 줄이면, 새 코어 스레드 수를 초과하는 기존 스레드는 다음에 유휴 상태가 될 때 종료됩니다. 값을 늘리면 큐에 이미 작업이 있을 경우 스레드 풀이 필요에 따라 새 스레드를 시작해 처리합니다.

또한 위에서 보셨듯이 큐 길이를 동적으로 지정하는 메서드는 없습니다. 메이퇀은 `ResizableCapacityLinkedBlockingQueue`라는 큐를 직접 정의했습니다(주로 `LinkedBlockingQueue`의 capacity 필드에서 final 키워드를 제거해 변경 가능하게 만든 것입니다).

최종적으로 구현된 스레드 풀 파라미터 동적 수정 효과는 다음과 같습니다. 👏👏👏

![스레드 풀 파라미터 동적 설정 최종 효과](https://oss.javaguide.cn/github/javaguide/java/concurrent/meituan-dynamically-configuring-thread-pool-parameters.png)

우리 프로젝트에서도 이런 효과를 내고 싶다면 기존 오픈소스 프로젝트를 활용할 수 있습니다.

- **[Hippo4j](https://github.com/opengoofy/hippo4j)**: 비동기 스레드 풀 프레임워크로, 스레드 풀의 동적 변경, 모니터링, 알람을 지원하며 코드를 수정하지 않고 간편하게 도입할 수 있습니다. 여러 사용 모드를 지원하며 시스템 운영 안정성을 높이는 데 주력합니다.
- **[Dynamic TP](https://github.com/dromara/dynamic-tp)**: 경량 동적 스레드 풀로, 모니터링 알람 기능을 내장하고 서드파티 미들웨어의 스레드 풀 관리를 통합하며 주류 설정 센터(Nacos, Apollo, Zookeeper, Consul, Etcd를 지원하며 SPI로 직접 구현 가능)를 기반으로 합니다.

### ⭐️ 작업의 우선순위에 따라 실행하는 스레드 풀은 어떻게 설계하나요?

자주 나오는 면접 질문이며, 본질적으로는 지원자가 스레드 풀과 블로킹 큐를 얼마나 이해하고 있는지를 묻는 것입니다.

앞에서도 언급했듯이 스레드 풀마다 작업 큐로 다른 블로킹 큐를 선택합니다. `FixedThreadPool`은 기본 용량이 `Integer.MAX_VALUE`인 `LinkedBlockingQueue`를 사용하며 보통 무제한 큐로 간주합니다. 실제 애플리케이션에서는 거의 가득 찰 수 없으므로 `FixedThreadPool`은 보통 `corePoolSize` 개의 워커 스레드만 만듭니다.

우선순위 작업 스레드 풀을 구현해야 한다면 `PriorityBlockingQueue`(우선순위 블로킹 큐)를 작업 큐로 쓰는 것을 고려할 수 있습니다(`ThreadPoolExecutor` 생성자에 작업 큐를 넘길 수 있는 `workQueue` 파라미터가 있습니다).

![ThreadPoolExecutor 생성자](https://oss.javaguide.cn/github/javaguide/java/concurrent/common-parameters-of-threadpool-workqueue.jpg)

`PriorityBlockingQueue`는 우선순위를 지원하는 무제한 블로킹 큐로, 스레드 안전한 `PriorityQueue`로 볼 수 있습니다. 둘 다 내부적으로 최소 힙 형태의 이진 힙을 사용하므로 값이 가장 작은 요소가 먼저 나갑니다. 다만 `PriorityQueue`는 블로킹 연산을 지원하지 않습니다.

`PriorityBlockingQueue`가 작업을 정렬하게 하려면 큐에 넣는 작업이 정렬 가능해야 하며, 방법은 두 가지입니다.

1. 스레드 풀에 제출하는 작업이 `Comparable` 인터페이스를 구현하고 `compareTo` 메서드를 재정의해 작업 간 우선순위 비교 규칙을 지정합니다.
2. `PriorityBlockingQueue`를 만들 때 `Comparator` 객체를 넘겨 작업 간 정렬 규칙을 지정합니다(권장).

다만 여기에는 다음과 같은 위험과 문제가 있습니다.

- `PriorityBlockingQueue`는 무제한이라 요청이 대량으로 쌓여 OOM이 발생할 수 있습니다.
- 기아 문제가 생길 수 있습니다. 즉 우선순위가 낮은 작업이 오랫동안 실행되지 못할 수 있습니다.
- 큐의 요소를 정렬해야 하고 스레드 안전성도 보장해야 하므로(동시성 제어에 재진입 락 `ReentrantLock`을 사용) 성능이 떨어집니다.

OOM 문제의 해결책은 비교적 단순하고 직접적입니다. `PriorityBlockingQueue`를 상속하고 `offer` 메서드(큐에 넣기)의 로직을 재정의하여, 삽입되는 요소 수가 지정한 값을 넘으면 false를 반환하게 하면 됩니다.

기아 문제는 설계를 개선해서 해결할 수 있습니다(다소 번거롭습니다). 예를 들어 대기 시간이 너무 긴 작업은 제거한 뒤 우선순위를 높여 큐에 다시 추가하는 방식입니다.

성능 영향은 작업을 정렬해야 하는 이상 피할 수 없습니다. 그리고 대부분의 비즈니스 시나리오에서는 이 정도 성능 영향은 감수할 만합니다.

## Future

핵심은 `CompletableFuture`의 사용법과 자주 나오는 면접 질문을 익히는 것입니다.

아래 면접 질문 외에 제가 쓴 [CompletableFuture 상세 설명](https://javaguide.cn/java/concurrent/completablefuture-intro.html) 글도 추천합니다.

### Future 인터페이스는 어디에 쓰나요?

`Future` 인터페이스는 비동기 사상을 대표적으로 활용한 것으로, 오래 걸리는 작업을 실행해야 하는 시나리오에서 프로그램이 그 작업이 끝날 때까지 제자리에서 기다리느라 실행 효율이 떨어지는 것을 막는 데 주로 쓰입니다. 구체적으로 설명하면 이렇습니다. 오래 걸리는 작업을 실행해야 할 때 그 작업을 자식 스레드에 맡겨 비동기로 실행하게 하고, 그동안 우리는 다른 일을 할 수 있습니다. 작업이 끝나기를 멍하니 기다릴 필요가 없습니다. 우리 일이 끝난 뒤 `Future`를 통해 오래 걸린 작업의 실행 결과를 가져오면 됩니다. 이렇게 하면 프로그램의 실행 효율이 눈에 띄게 높아집니다.

이것이 바로 멀티스레딩의 고전적인 **Future 패턴**입니다. 일종의 디자인 패턴으로 볼 수 있으며, 핵심 아이디어는 비동기 호출이고 주로 멀티스레드 분야에서 쓰이며 Java 언어만의 것이 아닙니다.

Java에서 `Future`는 `java.util.concurrent` 패키지에 있는 제네릭 인터페이스입니다. 고전적인 추상 메서드는 5개이며, 주로 다음 4가지 기능으로 나뉩니다. JDK 19부터는 `resultNow()`, `exceptionNow()`, `state()`라는 세 가지 기본(default) 조회 메서드가 추가되었습니다.

- 작업 취소
- 작업이 취소되었는지 판단
- 작업이 실행 완료되었는지 판단
- 작업 실행 결과 가져오기

```java
// V는 Future가 실행하는 작업의 반환값 타입을 나타낸다
public interface Future<V> {
    // 작업 실행을 취소한다
    // 성공적으로 취소하면 true, 아니면 false를 반환한다
    boolean cancel(boolean mayInterruptIfRunning);
    // 작업이 취소되었는지 판단한다
    boolean isCancelled();
    // 작업이 실행 완료되었는지 판단한다
    boolean isDone();
    // 작업 실행 결과를 가져온다
    V get() throws InterruptedException, ExecutionException;
    // 지정한 시간 안에 계산 결과가 반환되지 않으면 TimeOutException 예외를 던진다
    V get(long timeout, TimeUnit unit)

        throws InterruptedException, ExecutionException, TimeoutExceptio

}
```

간단히 이해하면 이렇습니다. 나에게 작업이 하나 있고, 그것을 `Future`에 맡겨 처리하게 했습니다. 작업이 실행되는 동안 나는 하고 싶은 어떤 일이든 할 수 있습니다. 게다가 그 사이에 작업을 취소하거나 작업의 실행 상태를 확인할 수도 있습니다. 시간이 지난 뒤에는 `Future`에서 작업 실행 결과를 바로 꺼내면 됩니다.

### Callable과 Future는 어떤 관계인가요?

`FutureTask`를 통해 `Callable`과 `Future`의 관계를 이해할 수 있습니다.

`FutureTask`는 `Future` 인터페이스의 기본 구현을 제공하며, `Callable`과 `Runnable`을 감싸는 데 자주 쓰이고, 작업 취소, 작업 실행 완료 여부 확인, 작업 실행 결과 가져오기 메서드를 갖추고 있습니다. `ExecutorService.submit()` 메서드가 반환하는 것은 사실 `Future`의 구현 클래스인 `FutureTask`입니다.

```java
<T> Future<T> submit(Callable<T> task);
Future<?> submit(Runnable task);
```

`FutureTask`는 `Future` 인터페이스뿐 아니라 `Runnable` 인터페이스도 구현하므로 작업으로서 스레드가 직접 실행할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/completablefuture-class-diagram.jpg)

`FutureTask`에는 `Callable` 또는 `Runnable` 객체를 넘길 수 있는 생성자가 두 개 있습니다. 실제로는 `Runnable` 객체를 넘겨도 메서드 내부에서 `Callable` 객체로 변환됩니다.

```java
public FutureTask(Callable<V> callable) {
    if (callable == null)
        throw new NullPointerException();
    this.callable = callable;
    this.state = NEW;
}
public FutureTask(Runnable runnable, V result) {
    // 어댑터 RunnableAdapter를 통해 Runnable 객체 runnable을 Callable 객체로 변환한다
    this.callable = Executors.callable(runnable, result);
    this.state = NEW;
}
```

`FutureTask`는 `Callable`을 감싸서 작업 실행 상황을 관리하고, `Callable`의 `call` 메서드가 낸 작업 실행 결과를 저장합니다.

`Future`의 소스 코드 세부 사항을 더 알고 싶다면 만 자 분량의 이 해설을 보세요. 아주 명확하게 쓰여 있습니다: [Java는 Future 패턴을 어떻게 구현했을까? 만 자 상세 해설! (중국어 글)](https://juejin.cn/post/6844904199625375757).

### CompletableFuture 클래스는 어디에 쓰나요?

`Future`는 실제로 사용할 때 몇 가지 한계가 있습니다. 예를 들어 비동기 작업의 오케스트레이션과 조합을 지원하지 않고, 계산 결과를 가져오는 `get()` 메서드는 블로킹 호출입니다.

Java 8에서 도입된 `CompletableFuture` 클래스는 `Future`의 이런 결함을 해결할 수 있습니다. `CompletableFuture`는 더 쓰기 편하고 강력한 `Future` 기능을 제공할 뿐 아니라, 함수형 프로그래밍과 비동기 작업 오케스트레이션 조합(여러 비동기 작업을 이어 하나의 완전한 체인 호출로 만들 수 있음) 같은 능력도 제공합니다.

`CompletableFuture` 클래스의 정의를 간단히 살펴보겠습니다.

```java
public class CompletableFuture<T> implements Future<T>, CompletionStage<T> {
}
```

보시다시피 `CompletableFuture`는 `Future`와 `CompletionStage` 인터페이스를 동시에 구현합니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/completablefuture-class-diagram.jpg)

`CompletionStage` 인터페이스는 비동기 계산의 한 단계를 나타냅니다. 많은 계산은 여러 단계로 나눌 수 있으며, 이때 이 인터페이스로 모든 단계를 조합해 비동기 계산 파이프라인을 만들 수 있습니다.

`CompletionStage` 인터페이스에는 메서드가 꽤 많고, `CompletableFuture`의 함수형 능력은 이 인터페이스가 부여한 것입니다. 이 인터페이스의 메서드 파라미터를 보면 Java 8에서 도입된 함수형 프로그래밍을 많이 사용한다는 것을 알 수 있습니다.

![](https://oss.javaguide.cn/javaguide/image-20210902093026059.png)

### ⭐️ 한 작업이 다른 두 작업의 실행이 끝난 뒤에 실행되어야 한다면 어떻게 설계하나요?

이런 작업 오케스트레이션 시나리오는 `CompletableFuture`로 구현하기에 아주 적합합니다. 여기서는 T3가 T2와 T1이 실행된 뒤에 실행되도록 구현한다고 가정하겠습니다.

코드는 다음과 같습니다(코드를 간단히 하기 위해 Hutool의 스레드 유틸리티 클래스 `ThreadUtil`과 날짜/시간 유틸리티 클래스 `DateUtil`을 사용했습니다).

```java
// T1
CompletableFuture<Void> futureT1 = CompletableFuture.runAsync(() -> {
    System.out.println("T1 is executing. Current time：" + DateUtil.now());
    // 오래 걸리는 작업을 흉내 낸다
    ThreadUtil.sleep(1000);
});
// T2
CompletableFuture<Void> futureT2 = CompletableFuture.runAsync(() -> {
    System.out.println("T2 is executing. Current time：" + DateUtil.now());
    ThreadUtil.sleep(1000);
});

// allOf() 메서드로 T1과 T2의 CompletableFuture를 합쳐 둘 다 완료되기를 기다린다
CompletableFuture<Void> bothCompleted = CompletableFuture.allOf(futureT1, futureT2);
// T1과 T2가 모두 완료되면 T3를 실행한다
bothCompleted.thenRunAsync(() -> System.out.println("T3 is executing after T1 and T2 have completed.Current time：" + DateUtil.now()));
// 모든 작업이 완료되기를 기다려 효과를 확인한다
ThreadUtil.sleep(3000);
```

`T1`과 `T2`는 앞에서 `runAsync()`로 시작되었고, `allOf()`는 그 완료 상태만 조합합니다. 둘 다 완료되면 T3를 실행합니다. 병렬로 실행되는지는 작업을 만드는 방식과 실행기에 달려 있으며 `allOf()` 자체와는 상관이 없습니다.

### ⭐️ CompletableFuture를 사용할 때 한 작업이 실패하면 예외는 어떻게 처리하나요?

`CompletableFuture`를 사용할 때는 반드시 올바른 방식으로 예외를 처리해 예외가 사라지거나 통제할 수 없는 문제가 생기지 않도록 해야 합니다.

다음은 몇 가지 권장 사항입니다.

- `whenComplete`는 단계가 정상 또는 예외로 완료되었을 때 콜백을 실행하며, 결과를 관찰하고 예외를 기록하는 데 적합합니다. 기본적으로 원래 단계의 결과나 예외를 그대로 유지합니다.
- `exceptionally`는 단계가 예외로 완료되었을 때만 실행되며, 콜백의 반환값으로 정상 결과로 복구합니다. 예외를 계속 전파해야 한다면 콜백에서 명시적으로 예외를 던지면 됩니다.
- `handle`은 단계가 정상으로 완료되든 예외로 완료되든 항상 실행되며, 결과와 예외를 바탕으로 새 결과를 만들어 냅니다.
- `CompletableFuture.allOf`는 여러 단계가 모두 완료되기를 기다릴 수 있습니다. 그중 한 단계라도 예외로 완료되면 반환되는 `CompletableFuture`도 예외로 완료되지만, 각 작업의 결과나 예외를 얻으려면 여전히 단계별로 따로 확인해야 합니다.
- ……

### ⭐️ CompletableFuture를 사용할 때 왜 스레드 풀을 직접 정의해야 하나요?

`CompletableFuture`의 기본 구현에서 `Executor`를 명시적으로 넘기지 않은 비동기 메서드는 보통 전역으로 공유되는 `ForkJoinPool.commonPool()`을 사용합니다. 하위 클래스는 `defaultExecutor()`를 재정의해 정적이 아닌 비동기 메서드의 기본 실행기를 바꿀 수 있습니다. 이는 기본 구현을 사용하는 애플리케이션과 라이브러리가 보통 같은 스레드 풀을 공유한다는 뜻입니다.

`ForkJoinPool`은 효율이 매우 높지만, 동시에 대량의 작업을 제출하면 리소스 경쟁과 스레드 기아가 발생해 시스템 성능에 영향을 줄 수 있습니다.

이런 문제를 피하려면 `CompletableFuture`에 직접 정의한 스레드 풀을 제공하는 것이 좋으며, 다음과 같은 이점이 있습니다.

- 격리성: 작업별로 독립된 스레드 풀을 할당해 전역 스레드 풀의 리소스 경쟁을 피합니다.
- 리소스 제어: 작업 특성에 맞게 스레드 풀 크기와 큐 유형을 조정해 성능을 최적화합니다.
- 예외 처리: 직접 정의한 `ThreadFactory`로 스레드에서 발생하는 예외 상황을 더 잘 처리합니다.

```java
private ThreadPoolExecutor executor = new ThreadPoolExecutor(10, 10,
        0L, TimeUnit.MILLISECONDS,
        new LinkedBlockingQueue<Runnable>());

CompletableFuture.runAsync(() -> {
     //...
}, executor);
```

## AQS

AQS 소스 코드에 대한 자세한 분석은 이 글을 참고하세요: [AQS 상세 설명](https://javaguide.cn/java/concurrent/aqs.html).

### AQS란 무엇인가요?

AQS(`AbstractQueuedSynchronizer`, 추상 큐 동기화기)는 JDK 1.5부터 제공되는 Java 동시성의 핵심 컴포넌트입니다.

AQS는 개발자가 동기화기를 구현할 때 겪는 복잡성 문제를 해결합니다. **재진입 락**(`ReentrantLock`), **세마포어**(`Semaphore`), **카운트다운 래치**(`CountDownLatch`)와 같은 다양한 동기화기를 구현하기 위한 범용 프레임워크를 제공합니다. 하위 수준의 스레드 동기화 메커니즘을 캡슐화해 복잡한 스레드 관리 로직을 숨기므로, 개발자는 구체적인 동기화 로직에만 집중하면 됩니다.

간단히 말해 AQS는 추상 클래스로, 동기화기에 범용 **실행 프레임워크**를 제공합니다. **리소스 획득과 해제의 공통 흐름**을 정의하고, 구체적인 리소스 획득 로직은 각 동기화기가 템플릿 메서드를 재정의해 구현합니다. 따라서 AQS는 동기화기의 **기반 "토대"**이고, 동기화기는 AQS를 기반으로 구현한 **구체적인 "응용"**이라고 볼 수 있습니다.

### ⭐️ AQS의 원리는 무엇인가요?

> 참고: 아래에 나오는 `waitStatus`, `Unsafe.compareAndSwapInt()` 등 내부 구조와 소스 코드 조각은 JDK 8을 기준으로 합니다. AQS의 내부 구현은 이후 계속 발전했습니다. JDK 11에는 이 글에서 다루는 주요 구조가 여전히 남아 있지만, JDK 17과 현재 버전에서는 노드 필드와 큐 진입, 대기 구현이 크게 바뀌었습니다. 다만 동기화 상태, 대기 큐, 템플릿 메서드라는 핵심 사상은 여전히 유효합니다.

AQS의 핵심 사상은 다음과 같습니다. 요청한 공유 리소스가 비어 있으면 현재 리소스를 요청한 스레드를 유효한 작업 스레드로 설정하고 공유 리소스를 잠금 상태로 설정합니다. 요청한 공유 리소스가 이미 점유되어 있다면 스레드가 블로킹되어 대기하고, 깨어날 때 락을 할당받는 메커니즘이 필요합니다. AQS는 이 메커니즘을 **CLH 락**(Craig, Landin, and Hagersten locks)을 한 단계 더 최적화해 구현했습니다.

**CLH 락**은 스핀 락을 개선한 것으로, 단일 연결 리스트 기반의 스핀 락입니다. 멀티스레드 환경에서 락 획득을 요청한 스레드들을 단방향 큐로 구성하고, 대기 중인 각 스레드는 스핀을 하며 앞 스레드 노드의 상태를 확인하다가 앞 노드가 락을 해제한 뒤에야 현재 노드가 락을 획득할 수 있습니다. **CLH 락**의 큐 구조는 아래 그림과 같습니다.

![CLH 락의 큐 구조](https://oss.javaguide.cn/github/javaguide/open-source-project/clh-lock-queue-structure.png)

AQS에서 사용하는 **대기 큐**는 CLH 락 큐의 변형입니다(이하 CLH 변형 큐).

AQS의 CLH 변형 큐는 양방향 큐이며, 당장 락을 획득하지 못한 스레드가 이 큐에 추가됩니다. CLH 변형 큐와 원래 CLH 락 큐의 차이는 주로 두 가지입니다.

- **스핀**에서 **스핀 + 블로킹**으로 최적화: 스핀 연산은 성능이 높지만 대량의 스핀은 CPU 자원을 많이 차지하므로, CLH 변형 큐에서는 먼저 스핀으로 락 획득을 시도하고 실패하면 블로킹 대기를 합니다.
- **단방향 큐**에서 **양방향 큐**로 최적화: CLH 변형 큐에서는 대기 중인 스레드를 블로킹하므로, 큐 앞쪽의 스레드가 락을 해제하면 뒤쪽 스레드를 깨워야 합니다. 그래서 `next` 포인터가 추가되어 양방향 큐가 되었습니다.

AQS는 공유 리소스를 요청하는 각 스레드를 CLH 변형 큐의 노드(Node) 하나로 감싸 락을 할당합니다. CLH 변형 큐에서 노드 하나는 스레드 하나를 나타내며, 스레드에 대한 참조(thread), 큐에서 현재 노드의 상태(waitStatus), 이전 노드(prev), 다음 노드(next)를 가지고 있습니다.

AQS의 CLH 변형 큐 구조는 아래 그림과 같습니다.

![CLH 변형 큐 구조](https://oss.javaguide.cn/github/javaguide/java/concurrent/clh-queue-structure-bianti.png)

AQS(`AbstractQueuedSynchronizer`)의 핵심 원리도:

![CLH 변형 큐](https://oss.javaguide.cn/github/javaguide/java/concurrent/clh-queue-state.png)

AQS는 **int 멤버 변수 `state`로 동기화 상태를 나타내고**, 내장된 **스레드 대기 큐**로 리소스를 획득하려는 스레드의 줄 세우기를 처리합니다.

`state` 변수는 `volatile`로 수식되며, 현재 임계 자원의 락 획득 상황을 나타냅니다.

```java
// 공유 변수. volatile로 수식해 스레드 가시성을 보장한다
private volatile int state;
```

또한 상태 정보 `state`는 `protected` 타입의 `getState()`, `setState()`, `compareAndSetState()`로 조작할 수 있습니다. 그리고 이 메서드들은 모두 `final`로 수식되어 있어 하위 클래스에서 재정의할 수 없습니다.

```java
//동기화 상태의 현재 값을 반환한다
protected final int getState() {
     return state;
}
 // 동기화 상태의 값을 설정한다
protected final void setState(int newState) {
     state = newState;
}
//현재 동기화 상태의 값이 expect(기대값)와 같으면 동기화 상태 값을 주어진 값 update로 원자적으로(CAS 연산) 설정한다
protected final boolean compareAndSetState(int expect, int update) {
      return unsafe.compareAndSwapInt(this, stateOffset, expect, update);
}
```

`ReentrantLock`을 예로 들면 `state`의 초깃값은 0이며 잠기지 않은 상태를 뜻합니다. A 스레드가 `lock()`을 호출하면 `tryAcquire()`를 호출해 그 락을 독점하고 `state+1`을 합니다. 이후 다른 스레드가 `tryAcquire()`를 호출하면 실패하고, A 스레드가 `unlock()`을 호출해 `state=`0이 될 때(즉 락이 해제될 때)까지 다른 스레드는 그 락을 획득할 기회가 없습니다. 물론 락을 해제하기 전에 A 스레드 자신은 이 락을 반복해서 획득할 수 있으며(`state`가 누적됨), 이것이 재진입의 개념입니다. 다만 획득한 횟수만큼 해제해야 state가 0으로 돌아올 수 있다는 점에 주의해야 합니다.

`CountDownLatch`를 예로 들면 `state`는 N으로 초기화되며, `countDown()`이 N번 호출되기를 기다려야 한다는 뜻입니다. N은 이벤트 수나 카운트 횟수를 나타내며 스레드 수와 같을 필요는 없습니다. 같은 스레드가 여러 번 호출할 수도 있고 여러 스레드가 나눠서 호출할 수도 있습니다. `state`가 0이 되면 `await()`를 호출해 블로킹되어 있던 대기 큐의 스레드가 깨어나 계속 실행됩니다.

### Semaphore는 어디에 쓰나요?

`synchronized`와 `ReentrantLock`은 한 번에 하나의 스레드만 어떤 리소스에 접근하도록 허용하는 반면, `Semaphore`(세마포어)는 특정 리소스에 동시에 접근하는 스레드 수를 제어하는 데 사용할 수 있습니다.

Semaphore는 사용법이 간단합니다. 여기서는 N(N>5)개의 스레드가 `Semaphore`의 공유 리소스를 얻으려 한다고 가정하겠습니다. 아래 코드는 같은 시각에 N개의 스레드 중 5개의 스레드만 공유 리소스를 얻을 수 있고 나머지 스레드는 모두 블로킹되며, 공유 리소스를 얻은 스레드만 실행될 수 있음을 나타냅니다. 어떤 스레드가 공유 리소스를 해제해야 블로킹되어 있던 다른 스레드가 그것을 얻을 수 있습니다.

```java
// 초기 공유 리소스 수
final Semaphore semaphore = new Semaphore(5);
// 허가 1개를 획득한다
semaphore.acquire();
// 허가 1개를 해제한다
semaphore.release();
```

허가(permit) 수가 1일 때 `Semaphore`는 동시 접근 수를 1로 제한할 수 있지만 뮤텍스 락과는 다릅니다. 세마포어에는 소유권 제약이 없어서, 허가를 획득한 스레드와 허가를 해제하는 스레드가 같은 스레드일 필요가 없습니다.

`Semaphore`에는 두 가지 모드가 있습니다.

- **공정 모드:** 경쟁이 있을 때 블로킹 방식의 `acquire` 메서드는 내부 대기 지점에서 FIFO로 스레드를 선택합니다. 인자 없는 `tryAcquire()`는 공정 설정을 따르지 않으므로 새치기로 성공할 수 있습니다.
- **비공정 모드:** 선점 방식입니다.

`Semaphore`에 대응하는 두 생성자는 다음과 같습니다.

```java
public Semaphore(int permits) {
    sync = new NonfairSync(permits);
}

public Semaphore(int permits, boolean fair) {
    sync = fair ? new FairSync(permits) : new NonfairSync(permits);
}
```

**두 생성자 모두 허가(permit) 수를 반드시 지정해야 하며, 두 번째 생성자는 공정 모드와 비공정 모드를 지정할 수 있습니다. 기본은 비공정 모드입니다.**

`Semaphore`는 보통 리소스에 대한 접근 수 제한이 명확한 시나리오, 예를 들어 Rate Limiting(요청 제한)에 쓰입니다(단일 머신 환경에 한정되며, 실제 프로젝트에서는 Redis + Lua로 Rate Limiting을 구현하는 것을 권장합니다).

### Semaphore의 원리는 무엇인가요?

`Semaphore`는 공유 락의 한 구현으로, 기본적으로 AQS의 `state` 값을 `permits`로 초기화합니다. `permits` 값을 허가증의 수로 이해하면 되며, 허가증을 얻은 스레드만 실행할 수 있습니다.

`semaphore.acquire()`를 호출하면 스레드가 허가증 획득을 시도하며, `state >= 0`이면 획득에 성공할 수 있다는 뜻입니다. 획득에 성공하면 CAS 연산으로 `state`의 값을 `state=state-1`로 수정합니다. `state<0`이면 허가증이 부족하다는 뜻이며, 이때는 Node 노드를 만들어 블로킹 큐에 추가하고 현재 스레드를 대기(suspend) 상태로 만듭니다.

```java
/**
 *  허가증 1개를 획득한다
 */
public void acquire() throws InterruptedException {
    sync.acquireSharedInterruptibly(1);
}
/**
 * 공유 모드에서 허가증을 획득한다. 성공하면 반환하고, 실패하면 블로킹 큐에 추가해 스레드를 대기시킨다
 */
public final void acquireSharedInterruptibly(int arg)
    throws InterruptedException {
    if (Thread.interrupted())
      throw new InterruptedException();
        // 허가증 획득을 시도한다. arg는 획득할 허가증 수이며, 사용 가능한 허가증 수에서 현재 획득한 허가증 수를 뺀 결과가 0보다 작으면 노드를 만들어 블로킹 큐에 추가하고 현재 스레드를 대기시킨다.
    if (tryAcquireShared(arg) < 0)
      doAcquireSharedInterruptibly(arg);
}
```

`semaphore.release();`를 호출하면 스레드가 허가증 해제를 시도하고 CAS 연산으로 `state`의 값을 `state=state+1`로 수정합니다. 허가증 해제에 성공하면 동시에 동기화 큐의 스레드 하나를 깨웁니다. 깨어난 스레드는 다시 `state`의 값을 `state=state-1`로 수정하려고 시도하며, `state>=0`이면 토큰 획득에 성공하고, 아니면 다시 블로킹 큐에 들어가 스레드가 대기 상태가 됩니다.

```java
// 허가증 하나를 해제한다
public void release() {
    sync.releaseShared(1);
}

// 공유 락을 해제하며, 동시에 동기화 큐의 스레드 하나를 깨운다.
public final boolean releaseShared(int arg) {
    //공유 락을 해제한다
    if (tryReleaseShared(arg)) {
      //동기화 큐의 스레드 하나를 깨운다
      doReleaseShared();
      return true;
    }
    return false;
}
```

### CountDownLatch는 어디에 쓰나요?

`CountDownLatch`는 임의 개수의 스레드가 `await()`에서 대기하도록 하다가 `countDown()`이 `count`번 호출되면 풀어 줍니다. 이 카운트는 이벤트나 작업 횟수를 나타내며, 반드시 `count`개의 서로 다른 스레드에 대응하는 것은 아닙니다.

`CountDownLatch`는 일회용입니다. 카운터 값은 생성자에서 한 번만 초기화할 수 있고 그 이후에는 다시 값을 설정할 방법이 없으므로, `CountDownLatch`를 다 사용하고 나면 재사용할 수 없습니다.

### CountDownLatch의 원리는 무엇인가요?

`CountDownLatch`는 공유 모드 동기화기의 한 구현으로, 생성할 때 AQS의 `state`를 `count`로 설정합니다. `countDown()`을 호출할 때마다 `tryReleaseShared`를 통해 `state`를 1 감소시키며 0이 될 때까지 계속됩니다. `await()`를 호출했을 때 `state`가 0이 아니면 현재 스레드는 대기합니다. 카운트가 0이 되면 인자 없는 `await()`는 정상적으로 반환하고, 타임아웃 버전은 `true`를 반환합니다. 대기 중에 인터럽트되면 `InterruptedException`을 던지고, 타임아웃 버전은 시간이 만료되면 `false`를 반환합니다. `countDown()`을 호출하는 횟수와 스레드 수 사이에는 반드시 관계가 있는 것은 아닙니다.

### CountDownLatch를 써 본 적이 있나요? 어떤 시나리오에서 사용했나요?

`CountDownLatch`의 역할은 임의 개수의 스레드가 한곳에서 대기하다가 `countDown()`이 `count`번 호출되면 풀리게 하는 것입니다. 이전에 프로젝트에서 멀티스레드로 여러 파일을 읽어 처리하는 시나리오가 있었고, 그때 `CountDownLatch`를 사용했습니다. 구체적인 시나리오는 다음과 같습니다.

6개의 파일을 읽어 처리해야 하고, 이 6개 작업은 실행 순서에 의존하지 않지만, 사용자에게 결과를 돌려줄 때 이 파일들의 처리 결과를 취합하여 정리해야 합니다.

이를 위해 스레드 풀과 count가 6인 `CountDownLatch` 객체를 정의했습니다. 스레드 풀로 읽기 작업을 처리하고, 각 스레드가 처리를 마칠 때마다 `CountDownLatch` 객체의 `countDown()` 메서드를 호출해 count를 1 줄입니다. 모든 파일 읽기가 끝나야 뒤의 로직을 이어서 실행합니다.

의사 코드는 다음과 같습니다.

```java
public class CountDownLatchExample1 {
    // 처리할 파일 수
    private static final int threadCount = 6;

    public static void main(String[] args) throws InterruptedException {
        // 고정된 스레드 수를 가진 스레드 풀 객체를 만든다(생성자로 만드는 것을 권장)
        ExecutorService threadPool = Executors.newFixedThreadPool(10);
        final CountDownLatch countDownLatch = new CountDownLatch(threadCount);
        for (int i = 0; i < threadCount; i++) {
            final int threadnum = i;
            threadPool.execute(() -> {
                try {
                    //파일을 처리하는 비즈니스 로직
                    //......
                } catch (InterruptedException e) {
                    e.printStackTrace();
                } finally {
                    //파일 하나가 완료되었음을 나타낸다
                    countDownLatch.countDown();
                }

            });
        }
        countDownLatch.await();
        threadPool.shutdown();
        System.out.println("finish");
    }
}
```

**개선할 부분은 없을까요?**

`CompletableFuture` 클래스로 개선할 수 있습니다! Java 8의 `CompletableFuture`는 멀티스레딩 친화적인 메서드를 많이 제공하므로 멀티스레드 프로그램을 작성하기 편리합니다. 비동기, 직렬, 병렬, 모든 스레드의 작업 완료 대기 등이 모두 매우 편합니다.

```java
CompletableFuture<Void> task1 =
    CompletableFuture.supplyAsync(()->{
        //사용자 정의 비즈니스 로직
    });
......
CompletableFuture<Void> task6 =
    CompletableFuture.supplyAsync(()->{
    //사용자 정의 비즈니스 로직
    });
......
CompletableFuture<Void> headerFuture=CompletableFuture.allOf(task1,.....,task6);

try {
    headerFuture.join();
} catch (Exception ex) {
    //......
}
System.out.println("all done. ");
```

위 코드는 더 최적화할 수 있습니다. 작업이 너무 많을 때는 task를 하나하나 나열하는 것이 현실적이지 않으므로 반복문으로 작업을 추가하는 방식을 고려할 수 있습니다.

```java
//폴더 위치
List<String> filePaths = Arrays.asList(...)
// 모든 파일을 비동기로 처리한다
List<CompletableFuture<String>> fileFutures = filePaths.stream()
    .map(filePath -> doSomeThing(filePath))
    .collect(Collectors.toList());
// 이들을 하나로 합친다
CompletableFuture<Void> allFutures = CompletableFuture.allOf(
    fileFutures.toArray(new CompletableFuture[fileFutures.size()])
);
```

### CyclicBarrier는 어디에 쓰나요?

`CyclicBarrier`와 `CountDownLatch`는 매우 비슷해서 스레드 간 대기를 구현할 수 있지만, `CountDownLatch`보다 기능이 더 복잡하고 강력합니다. 주요 활용 시나리오는 `CountDownLatch`와 비슷합니다.

> `CountDownLatch`의 구현은 AQS 기반이고, `CyclicBarrier`는 `ReentrantLock`(`ReentrantLock`도 AQS 동기화기에 속합니다)과 `Condition` 기반입니다.

`CyclicBarrier`의 문자 그대로의 뜻은 재사용할 수 있는(Cyclic) 장벽(Barrier)입니다. 하는 일은 이렇습니다. 한 그룹의 스레드가 장벽(동기화 지점이라고도 함)에 도달하면 블로킹되고, 마지막 스레드가 장벽에 도달해야 장벽이 열려 장벽에 막혀 있던 모든 스레드가 계속 작업합니다.

### CyclicBarrier의 원리는 무엇인가요?

`CyclicBarrier`는 내부적으로 `count` 변수를 카운터로 사용하며, `count`의 초깃값은 `parties` 속성의 초기화 값입니다. 스레드가 장벽에 도착할 때마다 카운터를 1 줄입니다. count 값이 0이 되면 이 세대(generation)의 마지막 스레드가 장벽에 도착했다는 뜻이므로, 생성자에 전달한 작업을 실행하려고 시도합니다.

```java
//매번 가로막는 스레드 수
private final int parties;
//카운터
private int count;
```

소스 코드와 함께 간단히 살펴보겠습니다.

1. `CyclicBarrier`의 기본 생성자는 `CyclicBarrier(int parties)`이며, 파라미터는 장벽이 가로막는 스레드 수를 나타냅니다. 각 스레드는 `await()` 메서드를 호출해 `CyclicBarrier`에 자신이 장벽에 도착했음을 알리고, 그러면 현재 스레드는 블로킹됩니다.

```java
public CyclicBarrier(int parties) {
    this(parties, null);
}

public CyclicBarrier(int parties, Runnable barrierAction) {
    if (parties <= 0) throw new IllegalArgumentException();
    this.parties = parties;
    this.count = parties;
    this.barrierCommand = barrierAction;
}
```

여기서 `parties`는 가로막을 스레드의 수를 뜻하며, 가로막힌 스레드 수가 이 값에 도달하면 장벽을 열어 모든 스레드를 통과시킵니다.

2. `CyclicBarrier` 객체가 `await()` 메서드를 호출하면 실제로는 `dowait(false, 0L)` 메서드가 호출됩니다. `await()` 메서드는 울타리를 세우는 것처럼 스레드를 막아 두고, 가로막힌 스레드 수가 `parties` 값에 도달해야 울타리가 열려 스레드가 통과해 실행될 수 있습니다.

```java
public int await() throws InterruptedException, BrokenBarrierException {
  try {
      return dowait(false, 0L);
  } catch (TimeoutException toe) {
      throw new Error(toe); // cannot happen
  }
}
```

`dowait(false, 0L)` 메서드의 소스 코드 분석은 다음과 같습니다.

```java
    // 스레드 수나 요청 수가 count에 도달해야 await 이후의 메서드가 실행된다. 위 예시에서 count의 값은 5이다.
    private int count;
    /**
     * Main barrier code, covering the various policies.
     */
    private int dowait(boolean timed, long nanos)
        throws InterruptedException, BrokenBarrierException,
               TimeoutException {
        final ReentrantLock lock = this.lock;
        // 락을 건다
        lock.lock();
        try {
            final Generation g = generation;

            if (g.broken)
                throw new BrokenBarrierException();

            // 스레드가 인터럽트되었다면 예외를 던진다
            if (Thread.interrupted()) {
                breakBarrier();
                throw new InterruptedException();
            }
            // count를 1 감소시킨다
            int index = --count;
            // count가 0까지 줄었다면 마지막 스레드가 장벽에 도달했다는 뜻이며, 즉 await 메서드 이후를 실행할 수 있는 조건에 도달한 것이다
            if (index == 0) {  // tripped
                boolean ranAction = false;
                try {
                    final Runnable command = barrierCommand;
                    if (command != null)
                        command.run();
                    ranAction = true;
                    // count를 parties 속성의 초기화 값으로 재설정한다
                    // 이전에 대기하던 스레드를 깨운다
                    // 다음 라운드 실행이 시작된다
                    nextGeneration();
                    return 0;
                } finally {
                    if (!ranAction)
                        breakBarrier();
                }
            }

            // loop until tripped, broken, interrupted, or timed out
            for (;;) {
                try {
                    if (!timed)
                        trip.await();
                    else if (nanos > 0L)
                        nanos = trip.awaitNanos(nanos);
                } catch (InterruptedException ie) {
                    if (g == generation && ! g.broken) {
                        breakBarrier();
                        throw ie;
                    } else {
                        // We're about to finish waiting even if we had not
                        // been interrupted, so this interrupt is deemed to
                        // "belong" to subsequent execution.
                        Thread.currentThread().interrupt();
                    }
                }

                if (g.broken)
                    throw new BrokenBarrierException();

                if (g != generation)
                    return index;

                if (timed && nanos <= 0L) {
                    breakBarrier();
                    throw new TimeoutException();
                }
            }
        } finally {
            lock.unlock();
        }
    }
```

## 가상 스레드

가상 스레드는 Java 21에서 정식 출시된 중량급 업데이트입니다. 현재 면접에서 많이 묻지는 않지만 간단히 알아 두기를 권합니다. 가상 스레드에 관한 자주 나오는 질문을 정리한 글을 썼습니다: [가상 스레드 자주 나오는 질문 정리](https://javaguide.cn/java/concurrent/virtual-thread.html). 다음 질문을 다룹니다.

1. 가상 스레드란 무엇인가요?
2. 가상 스레드와 플랫폼 스레드는 어떤 관계인가요?
3. 가상 스레드의 장점과 단점은 무엇인가요?
4. 가상 스레드는 어떻게 만드나요?
5. 가상 스레드의 내부 동작 원리는 무엇인가요?

## 참고

- 《JVM 내부 구조 깊이 이해하기》(중국어 도서)
- 《실전 Java 고동시성 프로그램 설계》(중국어 도서)
- Java 스레드 풀의 구현 원리와 업무에서의 모범 사례: 알리바바 클라우드 개발자 (중국어 글): <https://mp.weixin.qq.com/s/icrrxEsbABBvEU0Gym7D5Q>
- SynchronousQueue 알아보기(동시성 큐 특집) (중국어 글): <https://juejin.cn/post/7031196740128768037>
- 블로킹 큐 — DelayedWorkQueue 소스 코드 분석 (중국어 글): <https://zhuanlan.zhihu.com/p/310621485>
- Java 멀티스레딩 (3) — FutureTask/CompletableFuture (중국어 글): <https://www.cnblogs.com/iwehdio/p/14285282.html>
- Java 동시성의 AQS 상세 설명 (중국어 글): <https://www.cnblogs.com/waterystone/p/4920797.html>
- Java 동시성 패키지의 초석 - AQS 상세 설명 (중국어 글): <https://www.cnblogs.com/chengxiao/archive/2017/07/24/7141160.html>
