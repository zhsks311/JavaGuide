---
title: DelayQueue 소스 코드 분석
description: DelayQueue 소스 코드 심층 분석：지연 큐의 구현 원리, Delayed 인터페이스 사용법, 지연 작업 스케줄링, 주문 타임아웃 취소 등 활용 시나리오, PriorityQueue 기반의 스레드 안전 설계를 자세히 설명합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: DelayQueue 소스 코드,지연 큐,Delayed 인터페이스,지연 작업,예약 작업,주문 타임아웃,PriorityQueue 구현
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/delayqueue-source-code.md

## DelayQueue 소개

`DelayQueue` 는 JUC 패키지(`java.util.concurrent)` 가 제공하는 지연 큐로, 주문 후 15 분 안에 결제하지 않으면 바로 취소하는 것과 같은 지연 작업을 구현하는 데 사용됩니다. `BlockingQueue` 의 한 종류이며, 내부적으로는 `PriorityQueue` 를 기반으로 구현된 무한 크기(unbounded) 큐이고 스레드 안전합니다. `PriorityQueue` 에 대해서는 필자가 작성한 이 글을 참고하세요：[PriorityQueue 소스 코드 분석](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/priorityqueue-source-code.md).

![BlockingQueue 의 구현 클래스](https://oss.javaguide.cn/github/javaguide/java/collection/blocking-queue-hierarchy.png)

`DelayQueue` 에 저장되는 요소는 반드시 `Delayed` 인터페이스를 구현해야 하며, `getDelay()` 메서드를 오버라이드해야 합니다（만료 여부를 계산）.

```java
public interface Delayed extends Comparable<Delayed> {
    long getDelay(TimeUnit unit);
}
```

기본적으로 `DelayQueue` 는 만료 시각 오름차순으로 작업을 정렬합니다. 요소가 만료되었을 때（`getDelay()` 메서드의 반환값이 0 이하）에만 큐에서 꺼낼 수 있습니다.

`DelayQueue` 는 Java 5 에서 처음 도입되었으며 스레드 안전한 무한 크기 블로킹 큐입니다.

## DelayQueue 일반적인 사용 시나리오 예제

여기서는 작업이 기대한 지연 시간에 맞춰 가져올 수 있는 상태가 되기를 원합니다. 예를 들어 작업 3 개를 제출하면서 각각 1s、2s、3s 의 지연을 설정하면, 순서를 섞어서 추가하더라도 지연이 가장 먼저 만료되는 작업이 가장 먼저 가져올 수 있는 상태가 됩니다.

![지연 작업](https://oss.javaguide.cn/github/javaguide/java/collection/delayed-task.png)

이는 `DelayQueue` 로 구현할 수 있으므로, 먼저 `Delayed` 를 상속해 `DelayedTask` 를 구현하고 `getDelay` 메서드와 우선순위 비교인 `compareTo` 를 구현해야 합니다.

```java
/**
 * 지연 작업
 */
public class DelayedTask implements Delayed {
    /**
     * 작업 만료 시각
     */
    private long executeTime;
    /**
     * 작업
     */
    private Runnable task;

    public DelayedTask(long delay, Runnable task) {
        this.executeTime = System.currentTimeMillis() + delay;
        this.task = task;
    }

    /**
     * 현재 작업이 만료되기까지 얼마나 남았는지 확인
     * @param unit
     * @return
     */
    @Override
    public long getDelay(TimeUnit unit) {
        return unit.convert(executeTime - System.currentTimeMillis(), TimeUnit.MILLISECONDS);
    }

    /**
     * 지연 큐는 만료 시각 오름차순으로 큐에 들어가야 하므로 만료 시각을 비교하기 위해 compareTo 를 구현해야 합니다
     * @param o
     * @return
     */
    @Override
    public int compareTo(Delayed o) {
        return Long.compare(this.executeTime, ((DelayedTask) o).executeTime);
    }

    public void execute() {
        task.run();
    }
}
```

작업 캡슐화를 마치면 사용은 매우 간단합니다. 만료까지의 시간을 설정한 뒤 작업을 지연 큐에 제출하면 됩니다.

```java
// 지연 큐를 생성하고 작업을 추가
DelayQueue < DelayedTask > delayQueue = new DelayQueue < > ();

//각각 1s、2s、3s 에 만료되는 작업을 추가
delayQueue.add(new DelayedTask(2000, () -> System.out.println("Task 2")));
delayQueue.add(new DelayedTask(1000, () -> System.out.println("Task 1")));
delayQueue.add(new DelayedTask(3000, () -> System.out.println("Task 3")));

// 작업을 꺼내 실행
while (!delayQueue.isEmpty()) {
  //가장 먼저 만료되는 작업을 블로킹하며 가져옴
  DelayedTask task = delayQueue.take();
  if (task != null) {
    task.execute();
  }
}
```

출력 결과를 보면, 필자가 2s 에 만료되는 작업을 먼저 제출했는데도 1s 에 만료되는 작업 Task1 이 먼저 실행됨을 알 수 있습니다.

```java
Task 1
Task 2
Task 3
```

## DelayQueue 소스 코드 해설

여기서는 JDK1.8 을 예로 `DelayQueue` 의 내부 핵심 소스 코드를 분석합니다.

`DelayQueue` 의 클래스 정의는 다음과 같습니다：

```java
public class DelayQueue<E extends Delayed> extends AbstractQueue<E> implements BlockingQueue<E>
{
  //...
}
```

`DelayQueue` 는 `AbstractQueue` 클래스를 상속하고 `BlockingQueue` 인터페이스를 구현합니다.

![DelayQueue 클래스 다이어그램](https://oss.javaguide.cn/github/javaguide/java/collection/delayqueue-class-diagram.png)

### 핵심 멤버 변수

`DelayQueue` 의 핵심 멤버 변수 4 개는 다음과 같습니다：

```java
//재진입 가능 락, 스레드 안전을 구현하는 핵심
private final transient ReentrantLock lock = new ReentrantLock();
//지연 큐가 내부적으로 데이터를 저장하는 컬렉션으로, 요소가 만료 시각 오름차순으로 정렬되도록 보장
private final PriorityQueue<E> q = new PriorityQueue<E>();

//실행 준비 중인 우선순위가 가장 높은 스레드를 가리킴
private Thread leader = null;
//여러 스레드 사이의 대기-깨우기 상호작용을 구현
private final Condition available = lock.newCondition();
```

- `lock` : `DelayQueue` 의 저장과 조회가 스레드 안전하다는 것은 잘 알려져 있습니다. 요소를 저장하고 꺼낼 때 스레드 안전을 보장하려면 저장·조회 시 락을 걸어야 하며, `DelayQueue` 는 `ReentrantLock` 독점 락을 기반으로 저장·조회 연산의 스레드 안전을 확보합니다.
- `q` : 지연 큐는 요소가 만료 시각 오름차순으로 정렬되어야 하므로 요소를 추가할 때 반드시 우선순위 정렬을 해야 합니다. 그래서 `DelayQueue` 내부의 요소 저장과 조회는 모두 우선순위 큐 `PriorityQueue` 타입의 멤버 변수 `q` 를 통해 관리됩니다.
- `leader` : 지연 큐의 작업은 만료된 뒤에야 실행되며, 만료되지 않은 작업은 기다릴 수밖에 없습니다. 우선순위가 가장 높은 작업이 만료되었을 때 즉시 실행될 수 있도록 설계자는 `leader` 로 지연 작업을 관리합니다. `leader` 가 가리키는 스레드만 작업 만료까지 시간을 정해 대기했다가 실행할 권한을 가지며, 우선순위가 낮은 다른 작업들은 `leader` 스레드가 손에 든 지연 작업을 끝내고 깨워 줄 때까지 무기한 기다려야 합니다.
- `available` : 앞에서 `leader` 스레드를 설명할 때 언급한 대기-깨우기 상호작용이 바로 `available` 로 구현됩니다. 예를 들어 스레드 1 이 비어 있는 `DelayQueue` 에서 작업을 가져오려고 하면 `available` 이 해당 스레드를 대기 큐에 넣습니다. 이후 어떤 스레드가 지연 작업을 추가하고 `available` 의 `signal` 메서드로 깨울 때까지 대기합니다.

### 생성자

다른 동시성 컨테이너에 비해 지연 큐의 생성자는 비교적 단순합니다. 생성자는 두 개뿐이며, 모든 멤버 변수가 클래스 로딩 시점에 이미 초기화되므로 기본 생성자는 아무것도 하지 않습니다. `Collection` 객체를 받는 생성자도 하나 있는데, 이 생성자는 `addAll()` 메서드를 호출해 컬렉션의 요소를 우선순위 큐 `q` 에 저장합니다.

```java
public DelayQueue() {}

public DelayQueue(Collection<? extends E> c) {
    this.addAll(c);
}
```

### 요소 추가

`DelayQueue` 에 요소를 추가하는 메서드는 `add`、`put`、`offer` 중 어느 것이든 본질적으로 `offer` 를 한 번 호출하는 것이므로, 지연 큐의 추가 로직을 이해하려면 offer 메서드만 읽으면 됩니다.

`offer` 메서드의 전체 로직은 다음과 같습니다:

1. `lock` 획득을 시도합니다.
2. 락 획득에 성공하면 `q` 의 `offer` 메서드를 호출해 요소를 우선순위 큐에 저장합니다.
3. `peek` 메서드를 호출해 현재 큐의 맨 앞 요소가 이번에 들어간 요소인지 확인하고, 그렇다면 이 요소가 곧 만료될 작업（즉 우선순위가 가장 높은 요소）이라는 뜻이므로 `leader` 를 null 로 설정하고, 큐가 비어 있을 때 `take` 등의 메서드를 호출해 블로킹된 스레드들에게 요소를 다투도록 알립니다.
4. 위 단계가 끝나면 `lock` 을 해제합니다.
5. true 를 반환합니다.

소스 코드는 다음과 같으며, 필자가 자세히 주석을 달아 두었으니 독자께서 직접 참고하시기 바랍니다:

```java
public boolean offer(E e) {
    //lock 획득 시도
    final ReentrantLock lock = this.lock;
    lock.lock();
    try {
        //락 획득에 성공하면 q 의 offer 메서드를 호출해 요소를 우선순위 큐에 저장
        q.offer(e);
        //peek 메서드를 호출해 현재 큐의 맨 앞 요소가 이번에 들어간 요소인지 확인하고, 그렇다면 이 요소가 곧 만료될 작업(즉 우선순위가 가장 높은 요소)이라는 뜻
        if (q.peek() == e) {
            //leader 를 null 로 설정하고, 요소를 꺼내는 메서드를 호출해 블로킹된 스레드들에게 이 작업을 다투도록 알림
            leader = null;
            available.signal();
        }
        return true;
    } finally {
        //위 단계가 끝나면 lock 을 해제
        lock.unlock();
    }
}
```

### 요소 가져오기

`DelayQueue` 에서 요소를 가져오는 방식은 블로킹 방식과 논블로킹 방식으로 나뉩니다. 먼저 로직이 비교적 복잡한 블로킹 방식의 요소 가져오기 메서드 `take` 를 살펴보겠습니다. 독자가 블로킹 방식으로 요소를 가져오는 전체 흐름을 더 직관적으로 이해할 수 있도록, 필자는 3 개의 스레드가 동시에 요소를 가져오는 경우를 예로 `take` 의 동작 흐름을 설명합니다.

> 아래 내용을 이해하려면 AQS 관련 지식이 필요하며, 다음 두 글을 읽어 보시길 권합니다：
>
> - [그림과 함께 설명하는 AQS, 함께 AQS 소스 코드를 살펴봅시다……(그림과 글이 긴 편입니다)](https://xie.infoq.cn/article/5a3cc0b709012d40cb9f41986)
> - [AQS 를 다 봤다면 Condition 원리도 빼놓을 수 없죠!](https://xie.infoq.cn/article/0223d5e5f19726b36b084b10d)

1、먼저 3 개의 스레드가 재진입 가능 락 `lock` 을 얻으려고 시도합니다. 지금 스레드가 t1、t2、t3 세 개 있다고 가정하면, 이어서 t1 이 락을 얻고 t2、t3 은 락을 얻지 못하므로 이 두 스레드는 대기 큐에 저장됩니다.

![](https://oss.javaguide.cn/github/javaguide/java/collection/delayqueue-take-0.png)

2、곧이어 t1 이 요소를 가져오는 로직을 시작합니다.

3、스레드 t1 은 먼저 `DelayQueue` 큐의 맨 앞 요소가 비어 있는지 확인합니다.

4、요소가 비어 있다면 현재 큐에 요소가 전혀 없다는 뜻이므로 t1 은 블로킹되어 `conditionWaiter` 라는 큐에 저장됩니다.

![](https://oss.javaguide.cn/github/javaguide/java/collection/delayqueue-take-1.png)

참고로 `await` 를 호출하면 t1 은 `lock` 락을 해제합니다. `DelayQueue` 가 계속 비어 있다면 t2、t3 도 t1 과 똑같은 로직을 실행하고 `conditionWaiter` 큐에 들어갑니다.

![](https://oss.javaguide.cn/github/javaguide/java/collection/delayqueue-take-2.png)

요소가 비어 있지 않으면 현재 작업이 만료되었는지 판단합니다. 요소가 만료되었다면 바로 반환합니다. 요소가 아직 만료되지 않았다면 현재 `leader` 스레드(`DelayQueue` 에서 유일하게 대기하며 요소를 가져올 수 있는 스레드 참조)가 비어 있는지 판단합니다. 비어 있지 않다면 현재 `leader` 가 지금 요소보다 우선순위가 높은 요소가 만료되기를 기다리고 있다는 뜻이므로, 현재 스레드 t1 은 `await` 를 호출해 무기한 대기하다가 `leader` 가 요소를 얻은 뒤 깨워 줄 때까지 기다릴 수밖에 없습니다. 반대로 `leader` 스레드가 비어 있다면 현재 스레드를 leader 로 설정하고 시간 제한이 있는 대기에 들어가며, 만료되면 요소를 꺼내 반환합니다.

이렇게 블로킹 방식의 요소 가져오기 로직을 모두 살펴보았으며, 소스 코드는 다음과 같습니다. 독자께서 직접 참고하시기 바랍니다:

```java
public E take() throws InterruptedException {
    // 재진입 가능 락 획득을 시도하며, 내부 AQS 의 state 를 1 로 설정하고 독점 락으로 설정
    final ReentrantLock lock = this.lock;
    lock.lockInterruptibly();
    try {
        for (;;) {
            //큐의 첫 번째 요소를 확인
            E first = q.peek();
            //비어 있으면 현재 스레드를 ConditionObject 의 대기 큐에 넣고 내부 AQS 의 state 를 0 으로 설정하여, 락을 해제하고 무기한 대기에 들어감
            if (first == null)
                available.await();
            else {
                //요소가 비어 있지 않으면 현재 요소가 얼마 후 만료되는지 확인
                long delay = first.getDelay(NANOSECONDS);
                //0 이하이면 이미 만료되었다는 뜻이므로 바로 반환
                if (delay <= 0)
                    return q.poll();
                //0 보다 크면 작업이 아직 만료되지 않은 것이므로 먼저 이 요소에 대한 참조를 해제해야 함
                first = null; // don't retain ref while waiting
                //leader 가 비어 있는지 판단하여, 비어 있지 않으면 어떤 스레드가 leader 로서 작업 만료를 기다리고 있다는 뜻이므로 현재 스레드는 무기한 대기에 들어감
                if (leader != null)
                    available.await();
                else {
                    //반대로 비어 있으면 우리 스레드가 leader 가 됨
                    Thread thisThread = Thread.currentThread();
                    leader = thisThread;
                    try {
                        //그리고 시간 제한이 있는 대기에 들어감
                        available.awaitNanos(delay);
                    } finally {
                        //작업이 만료될 때까지 기다린 뒤 leader 참조를 해제하고, 다음 루프에서 작업을 return 함
                        if (leader == thisThread)
                            leader = null;
                    }
                }
            }
        }
    } finally {
        // 마무리 로직: leader 가 null 이고 큐에 작업이 있으면 요소를 가져오려고 대기 중인 스레드를 깨움.
        if (leader == null && q.peek() != null)
            available.signal();
        //락 해제
        lock.unlock();
    }
}
```

이제 논블로킹 요소 가져오기 메서드 `poll` 을 살펴보겠습니다. 로직이 비교적 단순하며 전체 단계는 다음과 같습니다:

1. 재진입 가능 락 획득을 시도합니다.
2. 큐의 첫 번째 요소를 확인하여 요소가 비어 있는지 판단합니다.
3. 요소가 비어 있거나 아직 만료되지 않았으면 바로 null 을 반환합니다.
4. 요소가 비어 있지 않고 만료되었으면 `poll` 을 바로 호출해 반환합니다.
5. 재진입 가능 락 `lock` 을 해제합니다.

소스 코드는 다음과 같으며, 독자께서 소스 코드와 주석을 직접 참고하시기 바랍니다:

```java
public E poll() {
    //재진입 가능 락 획득 시도
    final ReentrantLock lock = this.lock;
    lock.lock();
    try {
        //큐의 첫 번째 요소를 확인하고 요소가 비어 있는지 판단
        E first = q.peek();

        //요소가 비어 있거나 아직 만료되지 않았으면 바로 null 을 반환
        if (first == null || first.getDelay(NANOSECONDS) > 0)
            return null;
        else
            //요소가 비어 있지 않고 만료되었으면 poll 을 바로 호출해 반환
            return q.poll();
    } finally {
        //재진입 가능 락 lock 해제
        lock.unlock();
    }
}
```

### 요소 확인

앞에서 요소를 가져올 때마다 `peek` 메서드를 호출했습니다. peek 는 이름 그대로 큐 안의 요소를 살짝 엿보기만 하는 것으로, 단계는 4 단계뿐입니다:

1. 락을 겁니다.
2. 우선순위 큐 q 의 peek 메서드를 호출해 인덱스 0 위치의 요소를 확인합니다.
3. 락을 해제합니다.
4. 요소를 반환합니다.

```java
public E peek() {
    final ReentrantLock lock = this.lock;
    lock.lock();
    try {
        return q.peek();
    } finally {
        lock.unlock();
    }
}
```

## DelayQueue 자주 나오는 면접 질문

### DelayQueue 의 구현 원리는 무엇인가요?

`DelayQueue` 는 내부적으로 우선순위 큐 `PriorityQueue` 를 사용해 요소를 저장하며, `PriorityQueue` 는 이진 최소 힙 사상을 채택해 값이 작은 요소가 맨 앞에 오도록 보장합니다. 덕분에 `DelayQueue` 가 지연 작업의 우선순위를 관리하기가 매우 편해집니다. 또한 `DelayQueue` 는 스레드 안전을 보장하기 위해 재진입 가능 락 `ReentrantLock` 을 사용하여 단위 시간 내에 하나의 스레드만 지연 큐를 조작할 수 있도록 합니다. 마지막으로 여러 스레드 사이의 대기와 깨우기 상호작용의 효율을 위해 `DelayQueue` 는 `Condition` 도 사용하며, `Condition` 의 `await` 와 `signal` 메서드로 여러 스레드 간의 대기-깨우기를 수행합니다.

### DelayQueue 의 구현은 스레드 안전한가요?

`DelayQueue` 의 구현은 스레드 안전합니다. `ReentrantLock` 으로 상호 배제 접근을 구현하고 `Condition` 으로 스레드 간 대기와 깨우기 연산을 구현하여 멀티스레드 환경에서의 안전성과 신뢰성을 보장합니다.

### DelayQueue 의 사용 시나리오에는 어떤 것이 있나요?

`DelayQueue` 는 보통 예약 작업 스케줄링과 캐시 만료 삭제 같은 시나리오를 구현하는 데 사용됩니다. 예약 작업 스케줄링에서는 실행해야 할 작업을 지연 작업 객체로 캡슐화하여 `DelayQueue` 에 추가하면, 지연이 만료된 맨 앞 요소를 꺼낼 수 있습니다. 작업이 실제로 언제 실행되는지는 소비 스레드의 스케줄링에도 좌우됩니다. 캐시 만료 시나리오에서는 데이터가 메모리에 캐시된 뒤 캐시의 key 를 지연 삭제 작업으로 캡슐화하여 `DelayQueue` 에 추가해 두고, 데이터가 만료되면 이 작업의 key 를 얻어 그 key 를 메모리에서 제거할 수 있습니다.

### DelayQueue 에서 Delayed 인터페이스의 역할은 무엇인가요?

`Delayed` 인터페이스는 요소의 남은 지연 시간(`getDelay`)과 요소 간 비교 규칙(이 인터페이스는 `Comparable` 인터페이스를 상속)을 정의합니다. 요소를 `DelayQueue` 에 저장하려면 반드시 `Delayed` 인터페이스의 `getDelay()` 메서드와 `compareTo()` 메서드를 구현해야 하며, 그렇지 않으면 `DelayQueue` 는 현재 작업의 남은 시간과 작업 우선순위 비교를 알 수 없습니다.

### DelayQueue 와 Timer/TimerTask 의 차이는 무엇인가요?

`DelayQueue` 와 `Timer/TimerTask` 는 모두 예약 작업 스케줄링을 구현하는 데 사용할 수 있지만 구현 방식이 다릅니다. `DelayQueue` 는 우선순위 큐를 기반으로 구현되어 지연 요소를 보관하고 만료 후 꺼낼 수 있게 하는 역할만 합니다. 반면 `Timer/TimerTask` 는 단일 백그라운드 스레드가 작업을 순차적으로 실행하므로, 어떤 작업의 실행 시간이 너무 길면 다른 작업의 실행에 영향을 줍니다. 둘 다 실행 중에 작업을 추가할 수 있지만 `DelayQueue` 는 그 안의 지연 요소를 직접 제거할 수도 있습니다.

## 참고 문헌

- 고동시성 프로그래밍 심층 이해: JDK 핵심 기술 (중국어 도서):
- 한 번에 말하는 Java 6 가지 지연 큐 구현 방법（면접관도 감탄） (중국어 글):<https://www.jb51.net/article/186192.htm>
- 그림으로 보는 DelayQueue 소스 코드（java 8）——지연 큐의 속사정 (중국어 글): <https://blog.csdn.net/every__day/article/details/113810985>
