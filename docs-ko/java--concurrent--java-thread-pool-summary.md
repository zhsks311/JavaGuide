---
title: Java 스레드 풀 상세 해설
description: Java 스레드 풀 상세 해설. ThreadPoolExecutor의 핵심 파라미터 설정, Executor 프레임워크 체계, 작업 큐 선택, 거부 정책, 스레드 풀의 동작 원리와 모범 사례를 깊이 있게 설명합니다.
category: Java
tag:
  - Java동시성
head:
  - - meta
    - name: keywords
      content: Java스레드풀,ThreadPoolExecutor,Executor프레임워크,스레드 풀 파라미터,거부 정책,작업 큐,스레드 풀 원리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/java-thread-pool-summary.md

<!-- markdownlint-disable MD024 -->

풀링(Pooling) 기법은 이미 익숙하실 것입니다. 스레드 풀, 데이터베이스 커넥션 풀, HTTP 커넥션 풀 등이 모두 이 아이디어를 응용한 것입니다. 풀링 기법의 핵심 아이디어는 자원을 얻을 때마다 드는 비용을 줄이고 자원 활용률을 높이는 것입니다.

이 글에서는 스레드 풀의 기본 개념과 핵심 원리를 자세히 소개하겠습니다.

## 스레드 풀 소개

풀링(Pooling) 기법은 이미 익숙하실 것입니다. 스레드 풀, 데이터베이스 커넥션 풀, HTTP 커넥션 풀 등이 모두 이 아이디어를 응용한 것입니다. 풀링 기법의 핵심 아이디어는 자원을 얻을 때마다 드는 비용을 줄이고 자원 활용률을 높이는 것입니다.

스레드 풀은 자원(작업 실행 포함)을 제한하고 관리하는 방법을 제공합니다. 각 스레드 풀은 완료된 작업 수 같은 기본적인 통계 정보도 유지합니다. 스레드 풀을 사용하면 주로 다음과 같은 이점이 있습니다.

1. **자원 소모 감소**: 스레드 풀 안의 스레드는 재사용할 수 있습니다. 스레드가 어떤 작업을 마치더라도 즉시 소멸하지 않고 풀로 돌아가 다음 작업을 기다립니다. 덕분에 스레드를 빈번하게 생성하고 소멸하는 비용을 피할 수 있습니다.
2. **응답 속도 향상**: 스레드 풀은 보통 일정 수의 코어 스레드(이른바 "상주 일꾼")를 유지하므로, 작업이 들어오면 이미 존재하는 유휴 스레드에 바로 넘겨 실행할 수 있습니다. 스레드를 생성하는 시간을 절약하므로 작업이 더 빨리 처리됩니다.
3. **스레드 관리 용이성 향상**: 스레드 풀을 사용하면 풀 안의 스레드를 통합 관리할 수 있습니다. 스레드 풀의 크기(코어 스레드 수, 최대 스레드 수), 작업 큐의 종류와 크기, 거부 정책 등을 설정할 수 있습니다. 이를 통해 동시 스레드의 총량을 제어하고, 자원 고갈을 방지하며, 시스템의 안정성을 보장합니다. 또한 스레드 풀은 보통 모니터링 인터페이스도 제공하므로 스레드 풀의 실행 상태(활성 스레드가 몇 개인지, 대기 중인 작업이 몇 개인지 등)를 파악하고 튜닝하기 편리합니다.

## Executor 프레임워크 소개

`Executor` 프레임워크는 Java 5 이후에 도입되었습니다. Java 5 이후에는 `Executor`로 스레드를 시작하는 것이 `Thread`의 `start` 메서드를 쓰는 것보다 낫습니다. 관리가 더 쉽고 효율도 더 좋다는 점(스레드 풀로 구현되어 비용 절약) 외에도, this 탈출(this escape) 문제를 피하는 데 도움이 된다는 핵심적인 장점이 있습니다.

> this 탈출이란 생성자가 반환되기 전에 다른 스레드가 해당 객체의 참조를 갖게 되는 것을 말합니다. 아직 완전히 생성되지 않은 객체의 메서드를 호출하면 이해하기 어려운 오류가 발생할 수 있습니다.

`Executor` 프레임워크는 스레드 풀 관리뿐 아니라 스레드 팩토리, 큐, 거부 정책 등도 제공하며, 동시성 프로그래밍을 훨씬 간단하게 만들어 줍니다.

`Executor` 프레임워크의 구조는 주로 세 부분으로 이루어집니다.

**1. 작업(`Runnable` /`Callable`)**

작업을 실행하려면 **`Runnable` 인터페이스** 또는 **`Callable` 인터페이스**를 구현해야 합니다. **`Runnable` 인터페이스**나 **`Callable` 인터페이스**의 구현 클래스는 모두 **`ThreadPoolExecutor`** 또는 **`ScheduledThreadPoolExecutor`**가 실행할 수 있습니다.

**2. 작업의 실행(`Executor`)**

아래 그림처럼 작업 실행 메커니즘의 핵심 인터페이스인 **`Executor`**와, `Executor` 인터페이스를 상속한 **`ExecutorService` 인터페이스**가 있습니다. **`ThreadPoolExecutor`**와 **`ScheduledThreadPoolExecutor`**라는 두 핵심 클래스가 **`ExecutorService`** 인터페이스를 구현합니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/executor-class-diagram.png)

여기서 많은 하위 클래스 관계를 언급했지만, 실제로 더 주목해야 할 것은 `ThreadPoolExecutor` 클래스입니다. 이 클래스는 실제로 스레드 풀을 사용할 때 사용 빈도가 매우 높습니다.

**참고:** `ScheduledThreadPoolExecutor`의 소스 코드를 보면 `ScheduledThreadPoolExecutor`가 사실은 `ThreadPoolExecutor`를 상속하고 `ScheduledExecutorService`를 구현하며, `ScheduledExecutorService`는 다시 `ExecutorService`를 구현한다는 것을 알 수 있습니다. 위에 제시한 클래스 관계도가 보여 주는 그대로입니다.

`ThreadPoolExecutor` 클래스 선언:

```java
//AbstractExecutorService는 ExecutorService 인터페이스를 구현한다
public class ThreadPoolExecutor extends AbstractExecutorService
```

`ScheduledThreadPoolExecutor` 클래스 선언:

```java
//ScheduledExecutorService는 ExecutorService 인터페이스를 상속한다
public class ScheduledThreadPoolExecutor
        extends ThreadPoolExecutor
        implements ScheduledExecutorService
```

**3. 비동기 계산의 결과(`Future`)**

**`Future`** 인터페이스와 `Future` 인터페이스의 구현 클래스인 **`FutureTask`** 클래스는 모두 비동기 계산의 결과를 나타낼 수 있습니다.

`Runnable` 인터페이스나 `Callable` 인터페이스의 구현 클래스를 **`ThreadPoolExecutor`** 또는 **`ScheduledThreadPoolExecutor`**에 제출해 실행하면, `submit()`을 호출했을 때 `Future` 인터페이스를 구현한 객체가 반환됩니다. 구체적인 구현이 반드시 `FutureTask`인 것은 아니며, 예를 들어 스케줄링 스레드 풀은 해당하는 `RunnableScheduledFuture` 구현을 반환합니다.

**`Executor` 프레임워크 사용 도식**:

![Executor 프레임워크의 사용 도식](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/java-thread-pool-summary/Executor%E6%A1%86%E6%9E%B6%E7%9A%84%E4%BD%BF%E7%94%A8%E7%A4%BA%E6%84%8F%E5%9B%BE.png)

1. 메인 스레드가 먼저 `Runnable` 또는 `Callable` 인터페이스를 구현한 작업 객체를 만들어야 합니다.
2. 만들어진 `Runnable`/`Callable` 구현 객체를 `ExecutorService`에 직접 넘겨 실행합니다: `ExecutorService.execute（Runnable command）`). 또는 `Runnable` 객체나 `Callable` 객체를 `ExecutorService`에 제출해 실행할 수도 있습니다(`ExecutorService.submit（Runnable task）` 또는 `ExecutorService.submit（Callable <T> task）`).
3. `ExecutorService.submit(...)`을 실행하면 `ExecutorService`는 `Future` 인터페이스를 구현한 객체를 반환합니다. `FutureTask`는 `Runnable`과 `Future`를 동시에 구현하므로, 직접 `FutureTask`를 만들어 `ExecutorService`에 바로 넘겨 실행할 수도 있습니다.
4. 마지막으로 메인 스레드는 `Future.get()` 메서드를 실행해 작업 완료를 기다리거나, `Future.cancel(boolean mayInterruptIfRunning)`을 실행해 작업 취소를 시도할 수 있습니다.

## ThreadPoolExecutor 클래스 소개(중요)

스레드 풀 구현 클래스 `ThreadPoolExecutor`는 `Executor` 프레임워크에서 가장 핵심적인 클래스입니다.

### 스레드 풀 파라미터 분석

`ThreadPoolExecutor` 클래스는 네 개의 생성자를 제공합니다. 가장 긴 생성자를 살펴보겠습니다. 나머지 세 개는 모두 이 생성자를 바탕으로 만들어졌습니다(쉽게 말해 다른 생성자들은 일부 파라미터에 기본값을 준 생성자입니다. 예를 들어 기본 거부 정책을 무엇으로 지정할지 같은 것입니다).

```java
    /**
     * 주어진 초기 파라미터로 새로운 ThreadPoolExecutor를 생성한다.
     */
    public ThreadPoolExecutor(int corePoolSize,//스레드 풀의 코어 스레드 수
                              int maximumPoolSize,//스레드 풀의 최대 스레드 수
                              long keepAliveTime,//스레드 수가 코어 스레드 수보다 많을 때, 초과된 유휴 스레드가 살아 있을 수 있는 최대 시간
                              TimeUnit unit,//시간 단위
                              BlockingQueue<Runnable> workQueue,//작업 큐. 실행 대기 중인 작업을 저장하는 큐
                              ThreadFactory threadFactory,//스레드 팩토리. 스레드를 생성하는 데 쓰이며 보통 기본값이면 충분하다
                              RejectedExecutionHandler handler//거부 정책. 제출된 작업이 너무 많아 제때 처리할 수 없을 때 작업을 처리할 정책을 직접 정의할 수 있다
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

아래 파라미터들은 매우 중요하며, 이후 스레드 풀을 사용하는 과정에서 반드시 쓰게 됩니다! 그러니 수첩에 꼼꼼히 적어 두세요.

`ThreadPoolExecutor`의 가장 중요한 3가지 파라미터:

- `corePoolSize`: 스레드 풀이 우선적으로 유지하는 작업 스레드 수입니다. 기본적으로 스레드는 필요할 때 생성되며, 작업 스레드 수가 이 값에 도달하면 새 작업은 보통 먼저 큐에 들어갑니다.
- `maximumPoolSize`: 작업 큐에 저장된 작업이 큐 용량에 도달했을 때, 현재 동시에 실행할 수 있는 스레드 수가 최대 스레드 수로 늘어납니다.
- `workQueue`: 새 작업이 들어오면 먼저 현재 실행 중인 스레드 수가 코어 스레드 수에 도달했는지 판단하고, 도달했다면 새 작업은 큐에 저장됩니다.

`ThreadPoolExecutor`의 그 밖의 주요 파라미터:

- `keepAliveTime`: 스레드 풀의 스레드 수가 `corePoolSize`보다 많은 상태에서 새 작업이 제출되지 않으면, 코어 스레드 외의 스레드는 즉시 소멸하지 않고 대기하다가 대기 시간이 `keepAliveTime`을 넘으면 회수되어 소멸합니다.
- `unit`: `keepAliveTime` 파라미터의 시간 단위입니다.
- `threadFactory`: executor가 새 스레드를 만들 때 사용됩니다.
- `handler`: 거부 정책입니다(뒤에서 따로 자세히 소개합니다).

아래 그림은 스레드 풀의 각 파라미터가 서로 어떤 관계인지 이해하는 데 도움이 됩니다(그림 출처: 『Java 성능 튜닝 실전』(중국어 도서)).

![스레드 풀 각 파라미터의 관계](https://oss.javaguide.cn/github/javaguide/java/concurrent/relationship-between-thread-pool-parameters.png)

### 스레드 풀 생명주기 상태

`ThreadPoolExecutor`는 `ctl` 변수(`AtomicInteger` 타입)로 스레드 풀의 실행 상태와 작업 스레드 수를 함께 관리합니다. 스레드 풀에는 모두 5가지 상태가 있습니다.

- **실행 중(`RUNNING`)**: 새 작업을 받고 큐의 작업을 처리합니다. 스레드 풀이 생성된 직후의 초기 상태입니다.
- **종료 중(`SHUTDOWN`)**: 새 작업을 더 이상 받지 않지만, 큐에 이미 있는 작업은 계속 처리합니다. `shutdown()`을 호출하면 이 상태가 됩니다.
- **정지(`STOP`)**: 새 작업을 받지 않고, 큐의 작업도 처리하지 않으며, 실행 중인 작업에 인터럽트를 시도합니다. `shutdownNow()`를 호출하면 이 상태가 됩니다.
- **정리 중(`TIDYING`)**: 모든 작업이 종료되었고 작업 스레드 수가 0이며, 곧 `terminated()` 훅 메서드를 실행합니다.
- **종료 완료(`TERMINATED`)**: `terminated()` 메서드 실행이 끝나 스레드 풀이 완전히 종료된 상태입니다.

상태는 한 방향으로만 전이됩니다. 실행 중(`RUNNING`) → 종료 중(`SHUTDOWN`) → 정리 중(`TIDYING`) → 종료 완료(`TERMINATED`), 또는 실행 중(`RUNNING`) → 정지(`STOP`) → 정리 중(`TIDYING`) → 종료 완료(`TERMINATED`)입니다. 종료 중(`SHUTDOWN`) 상태에서 `shutdownNow()`를 호출해도 정지(`STOP`) 상태로 바뀝니다.

`shutdown()`은 "부드러운 종료"입니다. 유휴 스레드를 인터럽트하지만 큐의 작업은 끝까지 실행됩니다. `shutdownNow()`는 "강제 종료"입니다. 실행 중인 모든 스레드에 인터럽트를 시도하고, 큐에서 아직 실행되지 않은 작업을 `List<Runnable>`로 반환합니다. `terminated()`는 비어 있는 훅 메서드이며, `ThreadPoolExecutor`를 상속해 오버라이드하면 스레드 풀이 종료된 뒤의 정리 작업에 쓸 수 있습니다.

### Worker 작업 스레드 메커니즘

`ThreadPoolExecutor`는 각 작업 스레드를 내부 클래스 `Worker`로 감쌉니다. `Worker`는 AQS를 상속하고 `Runnable` 인터페이스를 구현합니다.

**`Worker`는 왜 AQS를 상속할까요?** `Worker`는 **재진입 불가능한 독점 락**을 구현하여 `shutdown()`과 함께 스레드가 유휴 상태인지 작업 중인지 구분하는 데 씁니다. 작업을 실행 중인 Worker는 락을 쥐고 있고, `shutdown()`은 각 Worker에 `tryLock()`을 시도해서 실패하면 그 스레드가 작업 중이라고 보고 인터럽트하지 않습니다.

**Worker의 생명주기:**

1. **생성**: `execute()`가 새 스레드가 필요하다고 판단하면 `addWorker()`를 호출해 `Worker` 인스턴스를 만들고, 내부에서 `ThreadFactory`로 스레드를 생성합니다.
2. **실행**: 스레드가 시작되면 `runWorker()`의 `while` 루프에 들어가 `getTask()`로 큐에서 계속 작업을 꺼내 실행합니다. Worker가 영구적으로 "코어" 또는 "비코어"로 표시되는 것은 아닙니다. 코어 스레드의 타임아웃이 허용되거나 현재 작업 스레드 수가 `corePoolSize`보다 클 때만 `getTask()`가 타임아웃이 있는 `workQueue.poll(keepAliveTime, unit)`을 사용하고, 그렇지 않으면 `workQueue.take()`로 블로킹 대기합니다.
3. **종료**: `getTask()`가 `null`을 반환하면 Worker는 루프를 빠져나와 정리됩니다. `null`을 반환하는 경우는 스레드 풀이 정지(`STOP`) 상태일 때, 스레드 풀이 종료 중(`SHUTDOWN`) 상태이면서 큐가 비어 있을 때, 비코어 스레드의 대기가 타임아웃되었을 때, 또는 실행 중에 `maximumPoolSize`가 줄었을 때입니다. 종료 후 작업 스레드 수가 코어 수보다 적어지면 새 스레드가 자동으로 보충됩니다.

**`ThreadPoolExecutor` 거부 정책 정의:**

스레드 풀이 이미 종료되었거나, 현재 작업 스레드 수가 상한에 도달했고 큐도 새 작업을 받을 수 없을 때 `ThreadPoolExecutor`는 거부 정책을 호출합니다.

- `ThreadPoolExecutor.AbortPolicy`: `RejectedExecutionException`을 던져 새 작업의 처리를 거부합니다.
- `ThreadPoolExecutor.CallerRunsPolicy`: 호출한 스레드가 직접 작업을 실행합니다. 즉 `execute` 메서드를 호출한 스레드에서 거부된 작업을 바로 실행(`run`)합니다. 실행기가 이미 종료되었다면 작업은 버려집니다. 따라서 이 정책은 새 작업의 제출 속도를 떨어뜨려 프로그램 전체 성능에 영향을 줍니다. 애플리케이션이 이 지연을 감당할 수 있고 모든 작업 요청이 반드시 실행되어야 한다면 이 정책을 선택할 수 있습니다.
- `ThreadPoolExecutor.DiscardPolicy`: 새 작업을 처리하지 않고 그대로 버립니다.
- `ThreadPoolExecutor.DiscardOldestPolicy`: 이 정책은 처리되지 않은 가장 오래된 작업 요청을 버립니다.

예를 들어 보겠습니다.

예를 들어 보겠습니다. Spring의 `ThreadPoolTaskExecutor`를 통해서든 `ThreadPoolExecutor`의 생성자를 직접 사용하든, 스레드 풀을 설정할 때 `RejectedExecutionHandler` 거부 정책을 지정하지 않으면 기본으로 `AbortPolicy`가 사용됩니다. 이 거부 정책에서는 큐가 가득 차면 `ThreadPoolExecutor`가 `RejectedExecutionException` 예외를 던져 새 작업을 거부하며, 이는 해당 작업에 대한 처리를 잃게 된다는 뜻입니다. 스레드 풀이 아직 실행 상태일 때 `CallerRunsPolicy`는 거부된 작업을 호출자 스레드에 넘겨 실행하고, 스레드 풀이 이미 종료되었을 때는 이 정책이 작업을 그대로 버립니다.

```java
public static class CallerRunsPolicy implements RejectedExecutionHandler {

        public CallerRunsPolicy() { }

        public void rejectedExecution(Runnable r, ThreadPoolExecutor e) {
            if (!e.isShutdown()) {
                // 스레드 풀의 스레드가 아니라 메인 스레드에서 직접 실행한다
                r.run();
            }
        }
    }
```

### 4가지 거부 정책의 실제 적용 시나리오

위에서 4가지 내장 거부 정책의 기본 동작을 소개했습니다. 이제 실제 운영 경험을 바탕으로 각각 어떤 시나리오에 적합한지 설명하겠습니다.

**`AbortPolicy`**: 작업 유실을 전혀 용납할 수 없는 핵심 업무(결제, 이체 등)에 적합합니다. 작업이 거부되면 호출자가 `RejectedExecutionException`을 받으며, 업무 코드에서 이를 잡아 보상 처리(재시도 또는 데이터베이스에 영속화한 뒤 보상 실행 등)를 해야 합니다. 『알리바바 Java 개발 매뉴얼』(중국어 도서)은 아무 설정도 하지 않으면 큐가 찼을 때 바로 예외가 던져지므로 개발자가 반드시 명시적으로 처리해야 한다고 지적합니다.

**`CallerRunsPolicy`**: 작업을 버려서는 안 되고 제출 속도가 느려지는 것은 허용되는 시나리오에 적합합니다. 작업이 호출자 스레드에서 실행되므로 호출자는 그동안 새 작업을 제출할 수 없고, 이것이 자연스러운 **백프레셔(back-pressure)** 메커니즘이 됩니다. 메이퇀 기술팀은 『Java 스레드 풀 구현 원리와 메이퇀 업무에서의 실천』(중국어 글)에서 이것이 자신들의 운영 업무에서 비교적 자주 쓰는 거부 정책이라고 언급했습니다. 다만 작업을 제출하는 스레드가 웹 컨테이너의 요청 처리 스레드(예: Tomcat의 Worker 스레드)라면 해당 요청의 응답 시간이 크게 늘어나므로, 지연에 민감한 시나리오에서는 신중해야 합니다.

**`DiscardPolicy`**: 작업 유실이 허용되는 비핵심 경로, 예를 들어 로그 비동기 기록이나 모니터링 지표 보고에 적합합니다. 이 정책은 완전히 조용하게(빈 구현) 동작하므로 거부된 작업은 어떤 흔적도 남기지 않으며, 문제를 조사할 때 작업 유실을 발견하기 어려울 수 있습니다.

**`DiscardOldestPolicy`**: 최신 데이터만 중요하고 오래된 작업은 덮어써도 되는 시나리오, 예를 들어 실시간 시세 푸시나 센서 데이터 수집에 적합합니다. 주의할 점은 `PriorityBlockingQueue`를 사용하면 `poll()`이 가장 오래된 작업이 아니라 우선순위가 가장 높은 작업을 꺼내므로 중요한 작업이 잘못 버려질 수 있다는 것입니다.

**운영 환경의 일반적인 방식**: 위의 4가지 내장 정책만으로는 요구를 완전히 충족하지 못하는 경우가 많습니다. Dubbo 프레임워크는 `AbortPolicyWithReport` 정책을 직접 정의해, 예외를 던지는 것 외에 거부된 작업 정보를 로컬 파일로 dump해서 사후 조사에 도움이 되게 합니다. 메이퇀 기술팀은 스레드 풀의 거부 횟수를 모니터링하고 알림을 설정할 것을 권장합니다. 일반적인 사용자 정의 정책 아이디어로는 거부된 작업을 데이터베이스나 메시지 큐에 기록해 나중에 보상 소비하기, 모니터링 카운터를 증가시켜 Prometheus에 보고하기, `workQueue.put(r)`을 호출해 큐에 빈 자리가 생길 때까지 블로킹 대기하기(Netty에 비슷한 구현이 있음) 등이 있습니다.

### 스레드 풀을 만드는 두 가지 방법

Java에서 스레드 풀을 만드는 방법은 크게 두 가지입니다.

**방법 1: `ThreadPoolExecutor` 생성자로 직접 만들기(권장)**

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/threadpoolexecutor-construtors.png)

그림의 "기본 스레드 팩토리"와 "기본 거부 정책"은 현재 생성자에 해당 파라미터를 명시적으로 전달하지 않았을 때 `ThreadPoolExecutor`가 기본 구현을 사용한다는 뜻이며, 메서드와 설명이 어긋난 것이 아닙니다.

이 방법이 가장 권장되는데, 개발자가 스레드 풀의 핵심 파라미터를 명확히 지정할 수 있어 스레드 풀의 동작을 더 세밀하게 제어할 수 있고, 그 덕분에 자원 고갈 위험을 피할 수 있기 때문입니다.

**방법 2: `Executors` 유틸리티 클래스로 만들기(운영 환경에서는 권장하지 않음)**

`Executors` 유틸리티 클래스가 제공하는 스레드 풀 생성 메서드는 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/executors-new-thread-pool-methods.png)

`Executors` 유틸리티 클래스로 다음과 같은 여러 종류의 스레드 풀을 만들 수 있습니다.

- `FixedThreadPool`: 정상 실행 중에는 최대 고정된 수의 작업 스레드를 사용합니다. 스레드가 예외로 종료된 뒤 교체될 수 있고 스레드 풀이 종료될 때도 스레드가 빠져나가므로, 전체 생명주기 동안 스레드 수가 항상 고정인 것은 아닙니다. 새 작업이 제출되었을 때 스레드 풀에 유휴 스레드가 있으면 즉시 실행합니다. 없으면 새 작업은 작업 큐에 임시 보관되었다가, 스레드가 한가해지면 작업 큐의 작업을 처리합니다.
- `SingleThreadExecutor`: 스레드가 하나뿐인 스레드 풀입니다. 둘 이상의 작업이 이 스레드 풀에 제출되면 작업은 작업 큐에 보관되고, 스레드가 한가해지면 선입선출 순서로 큐의 작업을 실행합니다.
- `CachedThreadPool`: 실제 상황에 따라 스레드 수를 조정하는 스레드 풀입니다. 스레드 수가 정해져 있지 않지만 재사용할 수 있는 유휴 스레드가 있으면 재사용 가능한 스레드를 우선 사용합니다. 모든 스레드가 작업 중인데 새 작업이 제출되면 새 스레드를 만들어 작업을 처리합니다. 모든 스레드는 현재 작업을 마친 뒤 스레드 풀로 돌아가 재사용됩니다.
- `ScheduledThreadPool`: 주어진 지연 시간 뒤에 작업을 실행하거나 주기적으로 작업을 실행하는 스레드 풀입니다.

『알리바바 Java 개발 매뉴얼』(중국어 도서)은 스레드 풀을 `Executors`로 만들지 못하게 강제하고, `ThreadPoolExecutor` 생성자 방식으로 만들도록 합니다. 이렇게 하면 작성하는 개발자가 스레드 풀의 실행 규칙을 더 분명히 알게 되고 자원 고갈 위험을 피할 수 있습니다.

`Executors`가 반환하는 스레드 풀 객체의 단점은 다음과 같습니다(뒤에서 자세히 소개합니다).

- `FixedThreadPool`과 `SingleThreadExecutor`: 블로킹 큐 `LinkedBlockingQueue`를 사용하며 작업 큐의 최대 길이가 `Integer.MAX_VALUE`여서 사실상 무한으로 볼 수 있습니다. 대량의 요청이 쌓여 OOM이 발생할 수 있습니다.
- `CachedThreadPool`: 동기 큐 `SynchronousQueue`를 사용하며 생성할 수 있는 스레드 수가 `Integer.MAX_VALUE`입니다. 작업 수가 너무 많고 실행 속도가 느리면 대량의 스레드가 생성되어 OOM이 발생할 수 있습니다.
- `ScheduledThreadPool`과 `SingleThreadScheduledExecutor`: 무한 지연 블로킹 큐 `DelayedWorkQueue`를 사용하며 작업 큐의 최대 길이가 `Integer.MAX_VALUE`입니다. 대량의 요청이 쌓여 OOM이 발생할 수 있습니다.

```java
public static ExecutorService newFixedThreadPool(int nThreads) {
    // LinkedBlockingQueue의 기본 길이는 Integer.MAX_VALUE이므로 무한으로 볼 수 있다
    return new ThreadPoolExecutor(nThreads, nThreads,0L, TimeUnit.MILLISECONDS,new LinkedBlockingQueue<Runnable>());

}

public static ExecutorService newSingleThreadExecutor() {
    // LinkedBlockingQueue의 기본 길이는 Integer.MAX_VALUE이므로 무한으로 볼 수 있다
    return new FinalizableDelegatedExecutorService (new ThreadPoolExecutor(1, 1,0L, TimeUnit.MILLISECONDS,new LinkedBlockingQueue<Runnable>()));

}

// 동기 큐 SynchronousQueue는 용량이 없으며 최대 스레드 수는 Integer.MAX_VALUE`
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

### 스레드 풀에서 자주 쓰는 블로킹 큐 정리

새 작업이 들어오면 먼저 현재 실행 중인 스레드 수가 코어 스레드 수에 도달했는지 판단하고, 도달했다면 새 작업은 큐에 저장됩니다.

스레드 풀마다 서로 다른 블로킹 큐를 선택하며, 내장 스레드 풀과 연결해서 분석해 볼 수 있습니다.

- 용량이 `Integer.MAX_VALUE`인 `LinkedBlockingQueue`(무한 큐): `FixedThreadPool`과 `SingleThreadExecutor`. `FixedThreadPool`은 최대 코어 스레드 수만큼의 스레드만 만들 수 있고(코어 스레드 수와 최대 스레드 수가 같음), `SingleThreadExecutor`는 스레드를 하나만 만들 수 있습니다(코어 스레드 수와 최대 스레드 수가 모두 1). 둘 다 실제 사용에서 작업 큐가 가득 차는 일은 거의 없습니다.
- `SynchronousQueue`(동기 큐): `CachedThreadPool`. `SynchronousQueue`는 용량이 없고 요소를 저장하지 않으며, 제출된 작업에 대해 유휴 스레드가 있으면 그 유휴 스레드로 처리하고, 없으면 새 스레드를 만들어 작업을 처리하도록 보장하는 것이 목적입니다. 즉 `CachedThreadPool`의 최대 스레드 수는 `Integer.MAX_VALUE`이며, 스레드 수가 무한히 늘어날 수 있다고 이해할 수 있고 대량의 스레드가 만들어져 OOM이 발생할 수 있습니다.
- `DelayedWorkQueue`(지연 블로킹 큐): `ScheduledThreadPool`과 `SingleThreadScheduledExecutor`. `DelayedWorkQueue` 내부 요소는 넣은 시간 순서가 아니라 지연 시간의 길이에 따라 정렬되며, 내부적으로 "힙" 자료구조를 사용해 매번 꺼내는 작업이 현재 큐에서 실행 시각이 가장 빠른 작업임을 보장합니다. `DelayedWorkQueue`는 요소를 추가해 가득 차면 기존 용량의 1/2만큼 자동으로 확장하므로 절대 블로킹되지 않으며 최대 `Integer.MAX_VALUE`까지 확장될 수 있습니다. 그래서 최대 코어 스레드 수만큼의 스레드만 만들 수 있습니다.

## 스레드 풀 원리 분석(중요)

앞에서 `Executor` 프레임워크와 `ThreadPoolExecutor` 클래스를 설명했습니다. 이제 `ThreadPoolExecutor`로 작은 데모를 작성해 보면서 앞의 내용을 실전으로 복습해 보겠습니다.

### 스레드 풀 예제 코드

먼저 `Runnable` 인터페이스의 구현 클래스를 만듭니다(물론 `Callable` 인터페이스여도 되며, 둘의 차이는 뒤에서 소개합니다).

`MyRunnable.java`

```java
import java.util.Date;

/**
 * 작업을 실행하는 데 약 5초가 걸리는 간단한 Runnable 클래스.
 * @author shuang.kou
 */
public class MyRunnable implements Runnable {

    private String command;

    public MyRunnable(String s) {
        this.command = s;
    }

    @Override
    public void run() {
        System.out.println(Thread.currentThread().getName() + " Start. Time = " + new Date());
        processCommand();
        System.out.println(Thread.currentThread().getName() + " End. Time = " + new Date());
    }

    private void processCommand() {
        try {
            Thread.sleep(5000);
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }

    @Override
    public String toString() {
        return this.command;
    }
}

```

테스트 프로그램을 작성합니다. 여기서는 알리바바가 권장하는, `ThreadPoolExecutor` 생성자로 파라미터를 직접 지정해 스레드 풀을 만드는 방식을 사용합니다.

`ThreadPoolExecutorDemo.java`

```java
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public class ThreadPoolExecutorDemo {

    private static final int CORE_POOL_SIZE = 5;
    private static final int MAX_POOL_SIZE = 10;
    private static final int QUEUE_CAPACITY = 100;
    private static final Long KEEP_ALIVE_TIME = 1L;
    public static void main(String[] args) {

        //알리바바가 권장하는 스레드 풀 생성 방식을 사용
        //ThreadPoolExecutor 생성자로 파라미터를 직접 지정해 생성
        ThreadPoolExecutor executor = new ThreadPoolExecutor(
                CORE_POOL_SIZE,
                MAX_POOL_SIZE,
                KEEP_ALIVE_TIME,
                TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(QUEUE_CAPACITY),
                new ThreadPoolExecutor.CallerRunsPolicy());

        for (int i = 0; i < 10; i++) {
            //WorkerThread 객체 생성(WorkerThread 클래스는 Runnable 인터페이스를 구현)
            Runnable worker = new MyRunnable("" + i);
            //Runnable 실행
            executor.execute(worker);
        }
        //스레드 풀 종료
        executor.shutdown();
        while (!executor.isTerminated()) {
        }
        System.out.println("Finished all threads");
    }
}

```

위 코드에서 다음과 같이 지정한 것을 볼 수 있습니다.

- `corePoolSize`: 코어 스레드 수는 5.
- `maximumPoolSize`: 최대 스레드 수는 10.
- `keepAliveTime`: 대기 시간은 1L.
- `unit`: 대기 시간의 단위는 TimeUnit.SECONDS.
- `workQueue`: 작업 큐는 `ArrayBlockingQueue`이며 용량은 100.
- `handler`: 거부 정책은 `CallerRunsPolicy`.

**출력 결과**:

```plain
pool-1-thread-3 Start. Time = Sun Apr 12 11:14:37 CST 2020
pool-1-thread-5 Start. Time = Sun Apr 12 11:14:37 CST 2020
pool-1-thread-2 Start. Time = Sun Apr 12 11:14:37 CST 2020
pool-1-thread-1 Start. Time = Sun Apr 12 11:14:37 CST 2020
pool-1-thread-4 Start. Time = Sun Apr 12 11:14:37 CST 2020
pool-1-thread-3 End. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-4 End. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-1 End. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-5 End. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-1 Start. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-2 End. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-5 Start. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-4 Start. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-3 Start. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-2 Start. Time = Sun Apr 12 11:14:42 CST 2020
pool-1-thread-1 End. Time = Sun Apr 12 11:14:47 CST 2020
pool-1-thread-4 End. Time = Sun Apr 12 11:14:47 CST 2020
pool-1-thread-5 End. Time = Sun Apr 12 11:14:47 CST 2020
pool-1-thread-3 End. Time = Sun Apr 12 11:14:47 CST 2020
pool-1-thread-2 End. Time = Sun Apr 12 11:14:47 CST 2020
Finished all threads  // 작업이 전부 실행된 뒤에야 빠져나온다. executor.isTerminated()가 true가 되어야 while 루프를 벗어나기 때문이며, shutdown() 메서드를 호출한 뒤 제출된 모든 작업이 완료되었을 때에만 true를 반환한다

```

### 스레드 풀 원리 분석

앞의 코드 출력 결과를 보면 **스레드 풀은 먼저 5개의 작업을 실행하고, 그중 실행이 끝난 작업이 생기면 새 작업을 가져와 실행합니다.** 위에서 설명한 내용을 바탕으로 도대체 어떻게 된 일인지 먼저 직접 분석해 보세요(스스로 잠시 생각해 보기).

이제 위의 출력 내용을 분석하면서 스레드 풀의 원리를 간단히 살펴보겠습니다.

스레드 풀의 원리를 이해하려면 먼저 `execute` 메서드를 분석해야 합니다. 예제 코드에서는 `executor.execute(worker)`로 스레드 풀에 작업 하나를 제출했습니다.

이 메서드는 매우 중요하므로 소스 코드를 살펴보겠습니다.

```java
   // 스레드 풀의 실행 상태(runState)와 스레드 풀 안의 유효 스레드 수(workerCount)를 저장한다
   private final AtomicInteger ctl = new AtomicInteger(ctlOf(RUNNING, 0));

    private static int workerCountOf(int c) {
        return c & CAPACITY;
    }
    //작업 큐
    private final BlockingQueue<Runnable> workQueue;

    public void execute(Runnable command) {
        // 작업이 null이면 예외를 던진다.
        if (command == null)
            throw new NullPointerException();
        // ctl에는 스레드 풀의 현재 상태 정보가 저장되어 있다
        int c = ctl.get();

        //  아래에는 3단계 동작이 있다
        // 1. 먼저 현재 스레드 풀의 작업 스레드 총수가 corePoolSize보다 작은지 판단한다
        // 작다면 addWorker(command, true)로 새 스레드를 만들고 작업(command)을 그 스레드에 추가한 뒤, 그 스레드를 시작해 작업을 실행한다.
        if (workerCountOf(c) < corePoolSize) {
            if (addWorker(command, true))
                return;
            c = ctl.get();
        }
        // 2. 현재 작업 스레드 총수가 corePoolSize 이상이면 여기로 오며, 코어 스레드 생성 분기를 타지 않았다는 뜻이다.
        // isRunning 메서드로 스레드 풀 상태를 판단하고, 스레드 풀이 RUNNING 상태이면서 큐에 작업을 넣을 수 있어야 그 작업이 큐에 들어간다
        if (isRunning(c) && workQueue.offer(command)) {
            int recheck = ctl.get();
            // 스레드 풀 상태를 다시 얻어, RUNNING 상태가 아니면 작업 큐에서 작업을 제거하고 스레드가 모두 실행을 마쳤는지 판단을 시도한다. 동시에 거부 정책을 실행한다.
            if (!isRunning(recheck) && remove(command))
                reject(command);
                // 현재 작업 스레드 수가 0이면 새 스레드를 만들어 실행한다.
            else if (workerCountOf(recheck) == 0)
                addWorker(null, false);
        }
        //3. addWorker(command, false)로 새 스레드를 만들고 작업(command)을 그 스레드에 추가한 뒤, 그 스레드를 시작해 작업을 실행한다.
        // false를 전달하면 스레드를 추가할 때 현재 스레드 수가 maxPoolSize보다 적은지 판단한다는 뜻이다
        //addWorker(command, false)의 실행이 실패하면 reject()로 해당 거부 정책의 내용을 실행한다.
        else if (!addWorker(command, false))
            reject(command);
    }
```

전체 흐름을 간단히 분석해 보겠습니다(이해하기 쉽도록 전체 로직을 단순화했습니다).

1. 현재 작업 스레드 총수가 코어 스레드 수보다 작으면 새 스레드를 만들어 작업을 실행합니다.
2. 현재 작업 스레드 총수가 이미 코어 스레드 수에 도달했다면, 먼저 작업을 작업 큐에 넣어 실행을 기다리게 합니다.
3. 작업 큐에 작업을 넣는 데 실패하고(작업 큐가 가득 참) 현재 작업 스레드 총수가 최대 스레드 수보다 작으면, 새 비코어 스레드를 만들어 작업을 실행합니다.
4. 현재 작업 스레드 총수가 이미 최대 스레드 수와 같고 작업 큐도 더 이상 작업을 받을 수 없다면, 현재 작업은 거부되며 거부 정책이 `RejectedExecutionHandler.rejectedExecution()` 메서드를 호출합니다.

> **보충 설명**: 많은 사람이 비코어 스레드는 작업 큐가 가득 찼을 때만 만들어지고, 그 뒤에는 "놀면서" 소멸을 기다린다고 오해합니다. 실제로 비코어 스레드는 처음 받은 작업을 실행한 뒤에도 즉시 소멸하지 않고 **작업 큐에서 직접 작업을 가져와 실행**합니다(`getTask()` 메서드를 통해). 구체적으로 코어 스레드는 `workQueue.take()`로 블로킹 대기하며 작업을 기다리고, 비코어 스레드는 `workQueue.poll(keepAliveTime, unit)`을 사용합니다. 생존 시간 안에 큐에서 작업을 얻으면 계속 실행하고, 타임아웃되어 작업을 얻지 못했을 때에야 비코어 스레드가 회수됩니다. 즉 새 작업이 큐에 들어간 경우에도 유휴 상태의 비코어 스레드가 먼저 큐에서 작업을 가져가 실행하며, 큐가 가득 찰 때까지 수동적으로 기다리지 않습니다.

![스레드 풀 구현 원리 도해](https://oss.javaguide.cn/github/javaguide/java/concurrent/thread-pool-principle.png)

`execute` 메서드에서는 `addWorker` 메서드를 여러 번 호출합니다. `addWorker` 메서드는 주로 새 작업 스레드를 만드는 데 쓰이며, true를 반환하면 작업 스레드의 생성과 시작에 성공했다는 뜻이고, 아니면 false를 반환합니다.

```java
    // 전역 락. 동시성 작업에 필수
    private final ReentrantLock mainLock = new ReentrantLock();
    // 스레드 풀의 최대 크기를 추적한다. 전역 락 mainLock을 쥔 상태에서만 이 컬렉션에 접근할 수 있다
    private int largestPoolSize;
    // 작업 스레드 컬렉션. 스레드 풀의 모든 (활성) 작업 스레드를 저장하며, 전역 락 mainLock을 쥔 상태에서만 이 컬렉션에 접근할 수 있다
    private final HashSet<Worker> workers = new HashSet<>();
    //스레드 풀 상태 얻기
    private static int runStateOf(int c)     { return c & ~CAPACITY; }
    //스레드 풀의 상태가 Running인지 판단
    private static boolean isRunning(int c) {
        return c < SHUTDOWN;
    }


    /**
     * 스레드 풀에 새 작업 스레드를 추가한다
     * @param firstTask 실행할 작업
     * @param core 파라미터가 true이면 스레드 풀의 기본 크기를 사용하고, false이면 스레드 풀의 최대 크기를 사용한다는 뜻
     * @return 추가에 성공하면 true, 아니면 false를 반환
     */
   private boolean addWorker(Runnable firstTask, boolean core) {
        retry:
        for (;;) {
            //이 두 줄은 스레드 풀의 상태를 얻는 데 쓰인다
            int c = ctl.get();
            int rs = runStateOf(c);

            // Check if queue empty only if necessary.
            if (rs >= SHUTDOWN &&
                ! (rs == SHUTDOWN &&
                   firstTask == null &&
                   ! workQueue.isEmpty()))
                return false;

            for (;;) {
               //스레드 풀에서 작업 중인 스레드 수를 얻는다
                int wc = workerCountOf(c);
                // core 파라미터가 false이면 큐도 가득 찼다는 뜻이며, 스레드 풀 크기가 maximumPoolSize가 된다
                if (wc >= CAPACITY ||
                    wc >= (core ? corePoolSize : maximumPoolSize))
                    return false;
               //원자적 연산으로 workcount를 1 증가시킨다
                if (compareAndIncrementWorkerCount(c))
                    break retry;
                // 스레드의 상태가 바뀌었다면 위 작업을 다시 실행한다
                c = ctl.get();
                if (runStateOf(c) != rs)
                    continue retry;
                // else CAS failed due to workerCount change; retry inner loop
            }
        }
        // 작업 스레드가 성공적으로 시작되었는지 표시
        boolean workerStarted = false;
        // 작업 스레드가 성공적으로 생성되었는지 표시
        boolean workerAdded = false;
        Worker w = null;
        try {

            w = new Worker(firstTask);
            final Thread t = w.thread;
            if (t != null) {
              // 락 획득
                final ReentrantLock mainLock = this.mainLock;
                mainLock.lock();
                try {
                   //스레드 풀 상태 얻기
                    int rs = runStateOf(ctl.get());
                   //rs < SHUTDOWN: 스레드 풀 상태가 여전히 RUNNING이고 스레드의 상태가 살아 있다면 작업 스레드를 작업 스레드 컬렉션에 추가한다
                  //(rs=SHUTDOWN && firstTask == null): 스레드 풀 상태가 STOP보다 작은, 즉 RUNNING 또는 SHUTDOWN 상태이면서 전달된 작업 인스턴스 firstTask가 null이면 작업 스레드 컬렉션에 추가하고 새 Worker를 시작해야 한다
                   // firstTask == null은 작업을 실행하지 않고 스레드만 새로 만든다는 뜻이다
                    if (rs < SHUTDOWN ||
                        (rs == SHUTDOWN && firstTask == null)) {
                        if (t.isAlive()) // precheck that t is startable
                            throw new IllegalThreadStateException();
                        workers.add(w);
                       //현재 작업 스레드의 최대 용량을 갱신한다
                        int s = workers.size();
                        if (s > largestPoolSize)
                            largestPoolSize = s;
                      // 작업 스레드가 성공적으로 추가되었는지
                        workerAdded = true;
                    }
                } finally {
                    // 락 해제
                    mainLock.unlock();
                }
                //// 작업 스레드가 성공적으로 추가되었다면 Worker 내부의 스레드 인스턴스 t의 Thread#start() 메서드를 호출해 실제 스레드 인스턴스를 시작한다
                if (workerAdded) {
                    t.start();
                  /// 스레드 시작 성공을 표시
                    workerStarted = true;
                }
            }
        } finally {
           // 스레드 시작에 실패하면 작업 스레드에서 해당 Worker를 제거해야 한다
            if (! workerStarted)
                addWorkerFailed(w);
        }
        return workerStarted;
    }
```

스레드 풀 소스 코드 분석에 대한 더 많은 내용은 이 글을 추천합니다. 핵심 알짜 내용: [4W자로 소스 코드에서 분석하는 JUC 스레드 풀 ThreadPoolExecutor의 구현 원리](https://www.cnblogs.com/throwable/p/13574306.html)(중국어 글).

이제 예제 코드로 돌아가 보겠습니다. 이제는 그 원리를 쉽게 이해할 수 있지 않을까요?

이해하지 못했더라도 괜찮습니다. 제 분석을 읽어 보세요.

> 코드에서 10개의 작업을 시뮬레이션했고, 코어 스레드 수는 5, 대기 큐 용량은 100으로 설정했으므로 한 번에 5개의 작업만 동시에 실행될 수 있고 나머지 5개의 작업은 대기 큐에 들어갑니다. 현재 실행 중인 5개의 작업 중 하나가 끝나면 스레드 풀이 새 작업을 가져와 실행합니다.

### 몇 가지 자주 나오는 비교

#### `Runnable` vs `Callable`

`Runnable`은 Java 1.0부터 있었지만 `Callable`은 Java 1.5에서야 도입되었으며, `Runnable`이 지원하지 않는 사용 사례를 처리하려는 목적이었습니다. `Runnable` 인터페이스는 결과를 반환하거나 체크 예외를 던질 수 없지만 `Callable` 인터페이스는 가능합니다. 따라서 작업이 결과를 반환하거나 예외를 던질 필요가 없다면 `Runnable` 인터페이스를 쓰는 것이 코드가 더 간결해 보여서 권장됩니다.

`Executors` 유틸리티 클래스로 `Runnable` 객체를 `Callable` 객체로 변환할 수 있습니다(`Executors.callable(Runnable task)` 또는 `Executors.callable(Runnable task, Object result)`).

`Runnable.java`

```java
@FunctionalInterface
public interface Runnable {
   /**
    * 스레드가 실행하며, 반환값이 없고 예외도 던질 수 없다
    */
    public abstract void run();
}
```

`Callable.java`

```java
@FunctionalInterface
public interface Callable<V> {
    /**
     * 결과를 계산하며, 계산할 수 없으면 예외를 던진다.
     * @return 계산된 결과
     * @throws 결과를 계산할 수 없으면 예외를 던진다
     */
    V call() throws Exception;
}

```

#### `execute()` vs `submit()`

`execute()`와 `submit()`은 스레드 풀에 작업을 제출하는 두 가지 메서드이며 몇 가지 차이가 있습니다.

- **반환값**: `execute()` 메서드는 반환값이 필요 없는 `Runnable` 작업을 제출하는 데 쓰입니다. `submit()`은 `Runnable` 또는 `Callable` 작업을 제출할 수 있으며 `Future` 객체를 반환합니다. `Future.isDone()`은 작업이 정상 완료, 예외, 취소 중 어느 한 상태로 끝났다는 것만 알려 줍니다. 결과를 얻거나 작업이 던진 예외를 알려면 `get()`을 호출해야 합니다(`get(long timeout, TimeUnit unit)`은 타임아웃 전에 완료되지 않으면 `TimeoutException`을 던집니다).
- **예외 처리**: `submit()` 메서드를 사용할 때는 `Future` 객체를 통해 작업 실행 중 던져진 예외를 처리할 수 있습니다. 반면 `execute()` 메서드를 사용할 때는 사용자 정의 `ThreadFactory`(스레드 팩토리가 스레드를 만들 때 `UncaughtExceptionHandler` 객체를 설정해 예외를 처리)나 `ThreadPoolExecutor`의 `afterExecute()` 메서드로 예외를 처리해야 합니다.

예제 1: `get()` 메서드로 반환값 얻기.

```java
// 여기서는 사용법을 보여 주기 위한 것일 뿐이며, 스레드 풀은 `ThreadPoolExecutor` 생성자로 만드는 것을 권장합니다.
ExecutorService executorService = Executors.newFixedThreadPool(3);

Future<String> submit = executorService.submit(() -> {
    try {
        Thread.sleep(5000L);
    } catch (InterruptedException e) {
        e.printStackTrace();
    }
    return "abc";
});

String s = submit.get();
System.out.println(s);
executorService.shutdown();
```

출력:

```plain
abc
```

예제 2: `get（long timeout，TimeUnit unit）` 메서드로 반환값 얻기.

```java
ExecutorService executorService = Executors.newFixedThreadPool(3);

Future<String> submit = executorService.submit(() -> {
    try {
        Thread.sleep(5000L);
    } catch (InterruptedException e) {
        e.printStackTrace();
    }
    return "abc";
});

String s = submit.get(3, TimeUnit.SECONDS);
System.out.println(s);
executorService.shutdown();
```

출력:

```plain
Exception in thread "main" java.util.concurrent.TimeoutException
  at java.util.concurrent.FutureTask.get(FutureTask.java:205)
```

#### `shutdown()` VS `shutdownNow()`

- **`shutdown()`**: 스레드 풀을 종료하며 스레드 풀의 상태가 `SHUTDOWN`이 됩니다. 스레드 풀은 더 이상 새 작업을 받지 않지만 큐에 있는 작업은 끝까지 실행해야 합니다.
- **`shutdownNow()`**: 스레드 풀을 종료하며 스레드 풀의 상태가 `STOP`이 됩니다. 스레드 풀은 실행 중인 작업에 인터럽트를 시도하고, 대기 중인 작업의 처리를 멈추며, 아직 실행을 시작하지 않은 작업 목록을 반환합니다. 작업이 인터럽트에 응답하지 않으면 즉시 종료된다고 보장할 수 없습니다.

#### `isTerminated()` VS `isShutdown()`

- **`isShutDown`**은 `shutdown()` 메서드를 호출한 뒤 true를 반환합니다.
- **`isTerminated`**는 `shutdown()` 메서드를 호출한 뒤 제출된 모든 작업이 완료되면 true를 반환합니다.

## 자주 쓰는 내장 스레드 풀

### FixedThreadPool

#### 소개

`FixedThreadPool`은 스레드 수가 고정된 재사용 가능한 스레드 풀이라고 불립니다. `Executors` 클래스의 관련 소스 코드로 구현을 살펴보겠습니다.

```java
   /**
     * 고정된 수의 스레드를 재사용하는 스레드 풀을 생성한다
     */
    public static ExecutorService newFixedThreadPool(int nThreads, ThreadFactory threadFactory) {
        return new ThreadPoolExecutor(nThreads, nThreads,
                                      0L, TimeUnit.MILLISECONDS,
                                      new LinkedBlockingQueue<Runnable>(),
                                      threadFactory);
    }
```

이 밖에 `FixedThreadPool`의 구현 메서드가 하나 더 있으며 위와 비슷하므로 여기서는 자세히 설명하지 않습니다.

```java
    public static ExecutorService newFixedThreadPool(int nThreads) {
        return new ThreadPoolExecutor(nThreads, nThreads,
                                      0L, TimeUnit.MILLISECONDS,
                                      new LinkedBlockingQueue<Runnable>());
    }
```

위 소스 코드에서 새로 생성된 `FixedThreadPool`의 `corePoolSize`와 `maximumPoolSize`가 모두 `nThreads`로 설정되는 것을 볼 수 있으며, 이 `nThreads` 파라미터는 사용할 때 직접 전달하는 값입니다.

`maximumPoolSize`의 값이 `corePoolSize`보다 크더라도 최대 `corePoolSize`개의 스레드만 만들어집니다. `FixedThreadPool`이 용량이 `Integer.MAX_VALUE`인 `LinkedBlockingQueue`(무한 큐)를 사용하므로 큐가 절대 가득 차지 않기 때문입니다.

#### 작업 실행 과정 소개

`FixedThreadPool`의 `execute()` 메서드 실행 도식입니다(그림 출처: 『Java 동시성 프로그래밍의 기술』(중국어 도서)).

![FixedThreadPool의 execute() 메서드 실행 도식](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/java-thread-pool-summary/FixedThreadPool.png)

**위 그림 설명:**

1. 현재 작업 스레드 총수가 `corePoolSize`보다 작을 때 새 작업이 오면 새 스레드를 만들어 작업을 실행합니다.
2. 현재 작업 스레드 총수가 `corePoolSize`에 도달한 뒤 새 작업이 오면 작업을 `LinkedBlockingQueue`에 넣습니다.
3. 스레드 풀의 스레드는 맡은 작업을 마친 뒤 루프를 돌며 `LinkedBlockingQueue`에서 반복적으로 작업을 가져와 실행합니다.

#### `FixedThreadPool`을 권장하지 않는 이유는?

`FixedThreadPool`이 무한 큐 `LinkedBlockingQueue`(큐의 용량이 Integer.MAX_VALUE)를 스레드 풀의 작업 큐로 사용하면 스레드 풀에 다음과 같은 영향을 줍니다.

1. 스레드 풀의 스레드 수가 `corePoolSize`에 도달한 뒤 새 작업은 무한 큐에서 대기하므로, 스레드 풀의 스레드 수는 `corePoolSize`를 넘지 않습니다.
2. 무한 큐를 사용하면 작업 큐가 가득 차는 일이 있을 수 없으므로 `maximumPoolSize`는 무의미한 파라미터가 됩니다. 그래서 `FixedThreadPool`을 생성하는 소스 코드에서 `corePoolSize`와 `maximumPoolSize`가 같은 값으로 설정되는 것을 볼 수 있습니다.
3. 1과 2 때문에 무한 큐를 사용하면 `keepAliveTime`도 무의미한 파라미터가 됩니다.
4. 실행 중인(`shutdown()`이나 `shutdownNow()`를 실행하지 않은) `FixedThreadPool`은 작업을 거부하지 않으며, 작업이 많아지면 OOM(메모리 부족)이 발생할 수 있습니다.

### SingleThreadExecutor

#### 소개

`SingleThreadExecutor`는 스레드가 하나뿐인 스레드 풀입니다. **SingleThreadExecutor의 구현**을 살펴보겠습니다.

```java
   /**
     *스레드가 하나뿐인 스레드 풀을 반환한다
     */
    public static ExecutorService newSingleThreadExecutor(ThreadFactory threadFactory) {
        return new FinalizableDelegatedExecutorService
            (new ThreadPoolExecutor(1, 1,
                                    0L, TimeUnit.MILLISECONDS,
                                    new LinkedBlockingQueue<Runnable>(),
                                    threadFactory));
    }
```

```java
   public static ExecutorService newSingleThreadExecutor() {
        return new FinalizableDelegatedExecutorService
            (new ThreadPoolExecutor(1, 1,
                                    0L, TimeUnit.MILLISECONDS,
                                    new LinkedBlockingQueue<Runnable>()));
    }
```

위 소스 코드에서 새로 생성된 `SingleThreadExecutor`의 `corePoolSize`와 `maximumPoolSize`가 모두 1로 설정되고, 나머지 파라미터는 `FixedThreadPool`과 같다는 것을 볼 수 있습니다.

#### 작업 실행 과정 소개

`SingleThreadExecutor`의 실행 도식입니다(그림 출처: 『Java 동시성 프로그래밍의 기술』(중국어 도서)).

![SingleThreadExecutor의 실행 도식](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/java-thread-pool-summary/SingleThreadExecutor.png)

**위 그림 설명** :

1. 현재 실행 중인 스레드 수가 `corePoolSize`보다 적으면 새 스레드를 만들어 작업을 실행합니다.
2. 현재 스레드 풀에 실행 중인 스레드가 하나 있으면 작업을 `LinkedBlockingQueue`에 넣습니다.
3. 스레드는 현재 작업을 마친 뒤 루프를 돌며 `LinkedBlockingQueue`에서 반복적으로 작업을 가져와 실행합니다.

#### `SingleThreadExecutor`를 권장하지 않는 이유는?

`SingleThreadExecutor`는 `FixedThreadPool`과 마찬가지로 용량이 `Integer.MAX_VALUE`인 `LinkedBlockingQueue`(무한 큐)를 사용합니다. `SingleThreadExecutor`가 무한 큐를 스레드 풀의 작업 큐로 사용할 때 스레드 풀에 주는 영향은 `FixedThreadPool`과 같습니다. 간단히 말해 OOM이 발생할 수 있다는 것입니다.

### CachedThreadPool

#### 소개

`CachedThreadPool`은 필요에 따라 새 스레드를 만드는 스레드 풀입니다. 소스 코드로 `CachedThreadPool`의 구현을 살펴보겠습니다.

```java
    /**
     * 필요에 따라 새 스레드를 만들되, 이전에 만든 스레드를 사용할 수 있게 되면 재사용하는 스레드 풀을 생성한다.
     */
    public static ExecutorService newCachedThreadPool(ThreadFactory threadFactory) {
        return new ThreadPoolExecutor(0, Integer.MAX_VALUE,
                                      60L, TimeUnit.SECONDS,
                                      new SynchronousQueue<Runnable>(),
                                      threadFactory);
    }

```

```java
    public static ExecutorService newCachedThreadPool() {
        return new ThreadPoolExecutor(0, Integer.MAX_VALUE,
                                      60L, TimeUnit.SECONDS,
                                      new SynchronousQueue<Runnable>());
    }
```

`CachedThreadPool`의 `corePoolSize`는 비어 있음(0)으로, `maximumPoolSize`는 `Integer.MAX_VALUE`로 설정됩니다. 즉 무한이라는 뜻이며, 메인 스레드가 작업을 제출하는 속도가 `maximumPool`의 스레드가 작업을 처리하는 속도보다 빠르면 `CachedThreadPool`은 새 스레드를 계속 만들어 낸다는 의미입니다. 극단적인 경우에는 CPU와 메모리 자원을 모두 소진할 수 있습니다.

#### 작업 실행 과정 소개

`CachedThreadPool`의 `execute()` 메서드 실행 도식입니다(그림 출처: 『Java 동시성 프로그래밍의 기술』(중국어 도서)).

![CachedThreadPool의 execute() 메서드 실행 도식](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/java-thread-pool-summary/CachedThreadPool-execute.png)

**위 그림 설명:**

1. 먼저 `SynchronousQueue.offer(Runnable task)`를 실행해 작업 큐에 작업을 제출합니다. 현재 `maximumPool`에 `SynchronousQueue.poll(keepAliveTime,TimeUnit.NANOSECONDS)`를 실행 중인 유휴 스레드가 있다면, 메인 스레드가 실행한 offer 연산과 유휴 스레드가 실행한 `poll` 연산이 짝을 이루는 데 성공하여 메인 스레드가 작업을 유휴 스레드에 넘겨 실행하고 `execute()` 메서드 실행이 완료됩니다. 그렇지 않으면 아래의 2단계를 실행합니다.
2. 초기 `maximumPool`이 비어 있거나 `maximumPool`에 유휴 스레드가 없으면 `SynchronousQueue.poll(keepAliveTime,TimeUnit.NANOSECONDS)`를 실행하는 스레드가 없습니다. 이 경우 1단계는 실패하며, 이때 `CachedThreadPool`은 새 스레드를 만들어 작업을 실행하고 execute 메서드 실행이 완료됩니다.

#### `CachedThreadPool`을 권장하지 않는 이유는?

`CachedThreadPool`은 동기 큐 `SynchronousQueue`를 사용하며 생성할 수 있는 스레드 수가 `Integer.MAX_VALUE`여서, 대량의 스레드가 만들어져 OOM이 발생할 수 있습니다.

### ScheduledThreadPool

#### 소개

`ScheduledThreadPool`은 주어진 지연 시간 뒤에 작업을 실행하거나 주기적으로 작업을 실행하는 데 쓰입니다. 실제 프로젝트에서는 거의 쓰이지 않고 권장하지도 않으므로, 간단히 알아 두는 정도면 충분합니다.

```java
public static ScheduledExecutorService newScheduledThreadPool(int corePoolSize) {
    return new ScheduledThreadPoolExecutor(corePoolSize);
}
public ScheduledThreadPoolExecutor(int corePoolSize) {
    super(corePoolSize, Integer.MAX_VALUE, 0, NANOSECONDS,
          new DelayedWorkQueue());
}
```

`ScheduledThreadPool`은 `ScheduledThreadPoolExecutor`로 생성되며, `DelayedWorkQueue`(지연 블로킹 큐)를 스레드 풀의 작업 큐로 사용합니다.

`DelayedWorkQueue` 내부 요소는 넣은 시간 순서가 아니라 지연 시간의 길이에 따라 정렬되며, 내부적으로 "힙" 자료구조를 사용해 매번 꺼내는 작업이 현재 큐에서 실행 시각이 가장 빠른 작업임을 보장합니다. `DelayedWorkQueue`는 요소를 추가해 가득 차면 기존 용량의 1/2만큼 자동으로 확장하므로 절대 블로킹되지 않으며 최대 `Integer.MAX_VALUE`까지 확장될 수 있습니다. 그래서 최대 코어 스레드 수만큼의 스레드만 만들 수 있습니다.

`ScheduledThreadPoolExecutor`는 `ThreadPoolExecutor`를 상속하므로 `ScheduledThreadExecutor`를 만드는 것도 본질적으로는 `ThreadPoolExecutor` 스레드 풀을 만드는 것이며, 전달하는 파라미터만 다릅니다.

```java
public class ScheduledThreadPoolExecutor
        extends ThreadPoolExecutor
        implements ScheduledExecutorService
```

#### ScheduledThreadPoolExecutor와 Timer 비교

- `Timer`는 시스템 시계의 변화에 민감하지만 `ScheduledThreadPoolExecutor`는 그렇지 않습니다.
- `Timer`는 실행 스레드가 하나뿐이어서 오래 실행되는 작업이 다른 작업을 지연시킬 수 있습니다. `ScheduledThreadPoolExecutor`는 원하는 수만큼 스레드를 설정할 수 있습니다. 또한 원한다면(`ThreadFactory`를 제공해) 생성되는 스레드를 완전히 제어할 수 있습니다.
- `TimerTask`에서 던져진 런타임 예외는 `Timer`의 유일한 스레드를 종료시켜 이후 예약된 작업도 계속 실행되지 못합니다. `ScheduledThreadPoolExecutor`에서는 어떤 작업이 예외를 던져도 다른 작업이 종료되지 않습니다. 주기 작업이 예외를 던지면 이후 실행은 억제됩니다. `submit()`이나 스케줄링 메서드로 제출한 작업은 보통 예외를 `Future`에 저장하며, 호출자는 `Future.get()`으로 이를 얻을 수 있습니다. `afterExecute()`에서 일괄 점검하려는 경우에도 전달된 `Future`에서 예외를 읽어야 합니다.

스케줄 작업에 대한 자세한 소개는 이 글을 참고하세요: [Java 스케줄 작업 상세 해설](https://javaguide.cn/system-design/schedule-task.html).

## 스레드 풀 모범 사례

[Java 스레드 풀 모범 사례](https://javaguide.cn/java/concurrent/java-thread-pool-best-practices.html) 글은 스레드 풀을 사용할 때 주의해야 할 점들을 정리했습니다. 실제 프로젝트에서 스레드 풀을 사용하기 전에 읽어 보면 좋습니다.

## 참고

- Java 동시성 프로그래밍의 기술 (중국어 도서)
- [Java Scheduler ScheduledExecutorService ScheduledThreadPoolExecutor Example](https://www.journaldev.com/2340/java-scheduler-scheduledexecutorservice-scheduledthreadpoolexecutor-example "Java Scheduler ScheduledExecutorService ScheduledThreadPoolExecutor Example")
- [java.util.concurrent.ScheduledThreadPoolExecutor Example](https://examples.javacodegeeks.com/core-java/util/concurrent/scheduledthreadpoolexecutor/java-util-concurrent-scheduledthreadpoolexecutor-example/ "java.util.concurrent.ScheduledThreadPoolExecutor Example")
- [ThreadPoolExecutor – Java Thread Pool Example](https://www.journaldev.com/1069/threadpoolexecutor-java-thread-pool-example-executorservice "ThreadPoolExecutor – Java Thread Pool Example")
