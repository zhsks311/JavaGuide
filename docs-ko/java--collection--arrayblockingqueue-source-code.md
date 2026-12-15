---
title: ArrayBlockingQueue 소스 코드 분석
description: ArrayBlockingQueue 소스 코드 심층 분석. 크기가 제한된 블로킹 큐의 구현, 생산자-소비자 패턴 활용, ReentrantLock+Condition 동시성 제어, 스레드 풀 작업 큐 메커니즘을 상세히 설명합니다.
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: ArrayBlockingQueue 소스 코드,블로킹 큐,유한 큐,생산자-소비자 패턴,ReentrantLock,Condition,스레드 풀 작업 큐
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/arrayblockingqueue-source-code.md

## 블로킹 큐 소개

### 블로킹 큐의 역사

Java 블로킹 큐의 역사는 JDK1.5 버전으로 거슬러 올라갑니다. 당시 Java 플랫폼에 `java.util.concurrent`, 즉 흔히 말하는 JUC 패키지가 추가되었고, 여기에는 각종 동시성 흐름 제어 도구, 동시성 컨테이너, 원자 클래스 등이 들어 있었습니다. 이 글에서 다루는 블로킹 큐 역시 당연히 여기에 포함됩니다.

고동시성 시나리오에서 멀티스레드 간 데이터 공유 문제를 해결하기 위해 JDK1.5 버전에 `ArrayBlockingQueue`와 `LinkedBlockingQueue`가 등장했으며, 이들은 생산자-소비자 패턴이 구현된 동시성 컨테이너입니다. 그중 `ArrayBlockingQueue`는 크기가 제한된(bounded) 큐로, 추가한 요소가 상한에 도달한 뒤 다시 추가하면 블로킹되거나 예외가 발생합니다. 반면 `LinkedBlockingQueue`는 연결 리스트로 구성된 큐이며, 연결 리스트의 특성 덕분에 `LinkedBlockingQueue`는 요소를 추가할 때 `ArrayBlockingQueue`처럼 제약이 많지 않습니다. 그래서 `LinkedBlockingQueue`는 큐에 크기 제한을 둘지 여부를 선택할 수 있습니다(여기서 무제한(unbounded)이란 요소를 무한히 추가할 수 있다는 뜻이 아니라, 큐의 크기가 기본적으로 `Integer.MAX_VALUE`여서 거의 무한대에 가깝다는 뜻입니다).

`SynchronousQueue`와 `DelayQueue`도 JDK 1.5에 도입되었고, JDK 1.7에서는 전송(transfer) 연산을 지원하는 `TransferQueue` 인터페이스가 추가되었습니다.

### 블로킹 큐의 사상

블로킹 큐는 전형적인 생산자-소비자 모델이며, 다음과 같은 일을 할 수 있습니다.

1. 블로킹 큐의 데이터가 비어 있으면 모든 소비자 스레드가 블로킹되어 큐가 비어 있지 않게 될 때까지 기다립니다.
2. 생산자가 큐에 데이터를 채우면 큐는 소비자에게 큐가 비어 있지 않다고 알리고, 소비자는 그때 들어와 소비할 수 있습니다.
3. 소비자의 소비가 너무 느리거나 생산자가 요소를 너무 빨리 넣어서 큐가 가득 차 새 요소를 담을 수 없게 되면 생산자가 블로킹되어, 큐가 가득 차 있지 않을 때까지 기다렸다가 요소를 계속 넣습니다.
4. 소비자가 큐에서 요소 하나를 소비하면 큐는 생산자에게 큐가 가득 차 있지 않다고 알리고, 생산자는 데이터를 계속 채울 수 있습니다.

정리하면, 블로킹 큐는 비어 있지 않음(non-empty)과 가득 차 있지 않음(non-full)이라는 두 조건을 기반으로 생산자와 소비자 간의 상호작용을 구현합니다. 이러한 상호작용 흐름과 대기-통지 메커니즘의 구현은 매우 복잡하지만, 다행히 Doug Lea가 손수 설계한 덕분에 블로킹 큐의 세부 사항이 감춰져 있어서 우리는 `put`, `take`, `offer`, `poll` 등의 API만 호출하면 멀티스레드 간 생산과 소비를 구현할 수 있습니다.

이 때문에 블로킹 큐는 멀티스레드 개발에서 폭넓게 쓰이며, 가장 흔한 예가 바로 스레드 풀입니다. 소스 코드를 보면 코어 스레드가 작업을 제때 처리하지 못할 때 이 작업들이 `workQueue`에 던져진다는 것을 알 수 있습니다.

```java
public ThreadPoolExecutor(int corePoolSize,
                            int maximumPoolSize,
                            long keepAliveTime,
                            TimeUnit unit,
                            BlockingQueue<Runnable> workQueue,
                            ThreadFactory threadFactory,
                            RejectedExecutionHandler handler) {// ...}
```

## ArrayBlockingQueue 주요 메서드와 테스트

블로킹 큐의 역사를 간단히 살펴보았으니, 이제 이 글의 핵심 주제인 동시성 컨테이너 `ArrayBlockingQueue`를 본격적으로 다루겠습니다. 이후 `ArrayBlockingQueue`를 더 깊이 이해하기 위해, 아래 몇 가지 예제로 `ArrayBlockingQueue`의 사용법을 먼저 살펴보겠습니다.

첫 번째 예제입니다. 여기서는 두 스레드로 생산자와 소비자를 각각 시뮬레이션합니다. 생산자는 `put` 메서드로 소비자가 소비할 요소 10개를 생산하며, 큐의 요소 수가 우리가 설정한 상한인 5에 도달하면 `put` 메서드가 블로킹됩니다.
마찬가지로 소비자도 `take` 메서드로 요소를 소비하며, 큐가 비어 있으면 `take` 메서드가 소비자 스레드를 블로킹합니다. 여기서 필자는 소비자가 요소 10개를 모두 소비한 뒤 제때 종료되도록, CountDownLatch(카운트다운 래치)로 소비자의 종료를 제어했으며, 생산자는 요소를 10개만 생산합니다. 소비자가 10개 요소를 모두 소비하고 나면 래치를 내리고(countDown) 모든 스레드가 멈춥니다.

```java
public class ProducerConsumerExample {

    public static void main(String[] args) throws InterruptedException {

        // 크기가 5인 ArrayBlockingQueue 생성
        ArrayBlockingQueue<Integer> queue = new ArrayBlockingQueue<>(5);

        // 생산자 스레드 생성
        Thread producer = new Thread(() -> {
            try {
                for (int i = 1; i <= 10; i++) {
                    // 큐에 요소를 추가, 큐가 가득 차 있으면 블로킹 대기
                    queue.put(i);
                    System.out.println("생산자가 요소 추가: " + i);
                }
            } catch (InterruptedException e) {
                e.printStackTrace();
            }

        });

        CountDownLatch countDownLatch = new CountDownLatch(1);

        // 소비자 스레드 생성
        Thread consumer = new Thread(() -> {
            try {
                int count = 0;
                while (true) {

                    // 큐에서 요소를 꺼냄, 큐가 비어 있으면 블로킹 대기
                    int element = queue.take();
                    System.out.println("소비자가 요소 꺼냄: " + element);
                    ++count;
                    if (count == 10) {
                        break;
                    }
                }

                countDownLatch.countDown();
            } catch (InterruptedException e) {
                e.printStackTrace();
            }

        });

        // 스레드 시작
        producer.start();
        consumer.start();

        // 스레드 종료 대기
        producer.join();
        consumer.join();

        countDownLatch.await();

        producer.interrupt();
        consumer.interrupt();
    }

}
```

코드 출력 결과는 다음과 같습니다. 생산자가 큐에 요소를 넣은 뒤에야 소비자가 소비할 수 있음을 볼 수 있으며, 이는 큐에 데이터가 없을 때 소비자가 블로킹되어 큐가 비어 있지 않게 될 때까지 기다렸다가 소비를 이어 간다는 뜻입니다.

```cpp
생산자가 요소 추가: 1
생산자가 요소 추가: 2
소비자가 요소 꺼냄: 1
소비자가 요소 꺼냄: 2
생산자가 요소 추가: 3
소비자가 요소 꺼냄: 3
생산자가 요소 추가: 4
생산자가 요소 추가: 5
소비자가 요소 꺼냄: 4
생산자가 요소 추가: 6
소비자가 요소 꺼냄: 5
생산자가 요소 추가: 7
생산자가 요소 추가: 8
생산자가 요소 추가: 9
생산자가 요소 추가: 10
소비자가 요소 꺼냄: 6
소비자가 요소 꺼냄: 7
소비자가 요소 꺼냄: 8
소비자가 요소 꺼냄: 9
소비자가 요소 꺼냄: 10
```

블로킹되는 저장/조회 메서드인 `put`, `take`를 알아보았으니, 이번에는 블로킹 큐의 논블로킹 삽입/제거 메서드인 `offer`와 `poll`을 살펴보겠습니다.

아래와 같이 크기가 3인 블로킹 큐를 만들고, 큐에 offer 메서드로 요소 4개를 넣어 본 다음 `poll`로 큐에서 4번 꺼내 보겠습니다.

```cpp
public class OfferPollExample {

    public static void main(String[] args) {
        // 크기가 3인 ArrayBlockingQueue 생성
        ArrayBlockingQueue<String> queue = new ArrayBlockingQueue<>(3);

        // 큐에 요소 추가
        System.out.println(queue.offer("A"));
        System.out.println(queue.offer("B"));
        System.out.println(queue.offer("C"));

        // 큐에 요소를 추가하려 하지만 큐가 가득 차 있어 false 반환
        System.out.println(queue.offer("D"));

        // 큐에서 요소 꺼내기
        System.out.println(queue.poll());
        System.out.println(queue.poll());
        System.out.println(queue.poll());

        // 큐에서 요소를 꺼내려 하지만 큐가 비어 있어 null 반환
        System.out.println(queue.poll());
    }

}
```

최종 코드의 출력 결과는 다음과 같습니다. 큐의 크기가 3이기 때문에 처음 3번은 큐에 저장한 결과가 true이고, 4번째 저장 시에는 큐가 가득 차 있어 저장 결과가 false를 반환합니다. 이것이 이후 `poll` 메서드로 3개 요소의 값만 얻은 이유이기도 합니다.

```cpp
true
true
true
false
A
B
C
null
```

블로킹 저장/조회와 논블로킹 저장/조회를 알아보았으니, 이번에는 블로킹 큐의 조금 특별한 연산을 살펴보겠습니다. 어떤 시나리오에서는 블로킹 큐의 내용을 한 번에 리스트에 담은 뒤 일괄 처리하고 싶을 수 있는데, 이럴 때 블로킹 큐의 `drainTo` 메서드를 사용할 수 있습니다. 이 메서드는 큐의 모든 요소를 한 번에 리스트로 옮기며, 큐에 요소가 있어 list에 성공적으로 옮겼다면 `drainTo`는 이번에 list로 옮겨진 요소 수를 반환하고, 반대로 큐가 비어 있으면 `drainTo`는 바로 0을 반환합니다.

```java
public class DrainToExample {

    public static void main(String[] args) {
        // 크기가 5인 ArrayBlockingQueue 생성
        ArrayBlockingQueue<Integer> queue = new ArrayBlockingQueue<>(5);

        // 큐에 요소 추가
        queue.add(1);
        queue.add(2);
        queue.add(3);
        queue.add(4);
        queue.add(5);

        // 큐에서 꺼낸 요소를 저장할 List 생성
        List<Integer> list = new ArrayList<>();

        // 큐의 모든 요소를 꺼내 List에 추가
        queue.drainTo(list);

        // List의 요소 출력
        System.out.println(list);
    }

}
```

코드 출력 결과는 다음과 같습니다.

```cpp
[1, 2, 3, 4, 5]
```

## ArrayBlockingQueue 소스 코드 분석

이로써 블로킹 큐의 사용법에 대한 기본적인 인상을 얻었으니, 이제 `ArrayBlockingQueue`의 동작 메커니즘을 더 자세히 알아보겠습니다.

### 전체 설계

`ArrayBlockingQueue`의 구체적인 세부 사항을 알아보기 전에, 먼저 `ArrayBlockingQueue`의 클래스 다이어그램을 보겠습니다.

![ArrayBlockingQueue 클래스 다이어그램](https://oss.javaguide.cn/github/javaguide/java/collection/arrayblockingqueue-class-diagram.png)

그림에서 `ArrayBlockingQueue`가 블로킹 큐 `BlockingQueue` 인터페이스를 구현하고 있음을 알 수 있으며, `BlockingQueue` 인터페이스를 구현함으로써 `ArrayBlockingQueue`가 블로킹 큐의 일반적인 연산 동작을 갖게 된다고 쉽게 짐작할 수 있습니다.

또한 `ArrayBlockingQueue`는 `AbstractQueue` 추상 클래스도 상속하는데, 이 추상 클래스는 `AbstractCollection`을 상속하고 `Queue`를 구현합니다. 추상 클래스의 특성과 의미로 볼 때, 이 상속 관계 덕분에 `ArrayBlockingQueue`가 큐의 일반적인 연산을 갖게 된다고 짐작할 수 있습니다.

그렇다면 다음과 같은 결론을 내릴 수 있지 않을까요? `AbstractQueue`를 상속함으로써 큐의 모든 연산 템플릿, 즉 입큐(enqueue)와 출큐(dequeue) 연산이 구현하는 전체 틀을 얻습니다. 그리고 `ArrayBlockingQueue`는 `BlockingQueue`를 구현하여 블로킹 큐의 일반적인 연산을 얻고 이를 구현해 `AbstractQueue` 템플릿 메서드의 세부 사항을 채우며, 이렇게 `ArrayBlockingQueue`는 완전한 블로킹 큐가 됩니다.

이를 확인하기 위해 소스 코드를 직접 들여다보겠습니다. 먼저 `AbstractQueue`를 보면, 클래스 상속 관계에서 `AbstractCollection`을 통해 컬렉션의 일반적인 연산 메서드를 얻고 `Queue` 인터페이스를 통해 큐의 특성을 얻는다는 것을 대략 알 수 있습니다.

```java
public abstract class AbstractQueue<E>
    extends AbstractCollection<E>
    implements Queue<E> {
       //...
}
```

컬렉션에 대한 연산은 결국 추가, 삭제, 수정, 조회이므로 추가 메서드부터 살펴보겠습니다. 소스 코드를 보면 `AbstractCollection`의 `add` 메서드를 구현하고 있으며, 내부 로직은 다음과 같습니다.

1. `Queue` 인터페이스를 상속해 얻은 `offer` 메서드를 호출하고, `offer`가 성공하면 `true`를 반환합니다.
2. `offer`가 실패하면 현재 요소의 입큐에 실패했다는 뜻이므로 바로 예외를 던집니다.

```java
public boolean add(E e) {
  if (offer(e))
      return true;
  else
      throw new IllegalStateException("Queue full");
}
```

그런데 `AbstractQueue`에는 `Queue`의 `offer` 구현이 없습니다. 이는 분명 `add`의 핵심 로직만 정의해 두고, `offer`의 세부 사항은 하위 클래스, 즉 `ArrayBlockingQueue`가 구현하도록 맡기려는 의도입니다.

여기까지로 추상 클래스 `AbstractQueue`에 대한 분석은 끝났고, `ArrayBlockingQueue`가 구현한 또 다른 중요한 인터페이스 `BlockingQueue`를 살펴보겠습니다.

`BlockingQueue`를 열어 보면 이 인터페이스 역시 `Queue` 인터페이스를 상속하고 있으며, 이는 큐가 가진 모든 동작을 갖는다는 뜻입니다. 동시에 자신이 구현해야 할 메서드도 정의합니다.

```java
public interface BlockingQueue<E> extends Queue<E> {

     //요소 입큐에 성공하면 true를 반환하고, 그렇지 않으면 IllegalStateException 예외를 던짐
    boolean add(E e);

     //요소 입큐에 성공하면 true를 반환하고, 그렇지 않으면 false를 반환
    boolean offer(E e);

     //요소 입큐에 성공하면 바로 반환하고, 큐가 가득 차 요소를 넣을 수 없으면 스레드를 블로킹함. 블로킹 중에 인터럽트될 수 있으므로 메서드 시그니처에 InterruptedException을 선언함
    void put(E e) throws InterruptedException;

   //위 메서드와 같지만, 큐가 가득 찼을 때 단위가 unit이고 시간이 timeout인 만큼만 블로킹하며, 대기 시간 안에 입큐에 성공하지 못하면 바로 false를 반환함.
    boolean offer(E e, long timeout, TimeUnit unit)
        throws InterruptedException;

    //큐의 머리에서 요소 하나를 꺼냄. 큐가 비어 있으면 블로킹 대기하며, 스레드를 블로킹하기 때문에 이 메서드는 인터럽트될 수 있으므로 시그니처에 InterruptedException을 정의함
    E take() throws InterruptedException;

      //큐 머리의 요소를 꺼내 반환함. 현재 큐가 비어 있으면 단위가 unit인 timeout만큼 블로킹 대기하고, 그 시간 동안 요소가 없으면 바로 null을 반환함.
    E poll(long timeout, TimeUnit unit)
        throws InterruptedException;

      //큐에 남은 요소 개수를 가져옴
    int remainingCapacity();

     //지정한 객체를 삭제함. 성공하면 true, 그렇지 않으면 false를 반환함.
    boolean remove(Object o);

    //큐에 지정한 요소가 포함되어 있는지 판단
    public boolean contains(Object o);

     //큐의 모든 요소를 지정한 컬렉션에 저장
    int drainTo(Collection<? super E> c);

    //maxElements개의 요소를 컬렉션으로 옮김
    int drainTo(Collection<? super E> c, int maxElements);
}
```

`BlockingQueue`의 일반적인 연산을 알았으니, `ArrayBlockingQueue`가 `BlockingQueue`의 메서드를 구현하고 오버라이드해서 `AbstractQueue`의 메서드에 채워 넣는다는 것을 알 수 있습니다. 이로써 앞에서 본 `AbstractQueue`의 `add` 메서드가 호출하는 `offer` 메서드가 어디에서 구현되었는지도 알게 되었습니다.

```java
public boolean add(E e) {
  //AbstractQueue의 offer는 하위의 ArrayBlockingQueue가 BlockingQueue로부터 구현하고 오버라이드한 offer 메서드임
  if (offer(e))
      return true;
  else
      throw new IllegalStateException("Queue full");
}
```

### 초기화

`ArrayBlockingQueue`의 세부 사항을 알아보기 전에, 먼저 생성자를 보면서 초기화 과정을 이해해 보겠습니다. 소스 코드를 보면 `ArrayBlockingQueue`에는 3개의 생성자가 있으며, 가장 핵심적인 생성자는 아래의 것입니다.

```java
// capacity 는 큐의 초기 용량, fair 는 락의 공정성을 나타냄
public ArrayBlockingQueue(int capacity, boolean fair) {
  //설정한 큐 크기가 0 이하이면 바로 IllegalArgumentException을 던짐
  if (capacity <= 0)
      throw new IllegalArgumentException();
  //큐의 요소를 저장할 배열을 초기화
  this.items = new Object[capacity];
  //블로킹 큐의 흐름 제어용 락을 생성
  lock = new ReentrantLock(fair);
  //lock 락으로 큐의 생산과 소비를 제어하는 두 조건을 생성
  notEmpty = lock.newCondition();
  notFull =  lock.newCondition();
}
```

이 생성자에는 특히 눈여겨봐야 할 핵심 멤버 변수 두 개, `notEmpty`(비어 있지 않음)와 `notFull`(가득 차 있지 않음)이 있습니다. 이 둘은 생산자와 소비자가 질서 있게 동작하도록 하는 핵심이며, 이 부분은 이후 소스 코드 분석에서 자세히 설명하겠습니다. 여기서는 블로킹 큐의 생성 과정을 대략 이해하는 정도로 충분합니다.

나머지 두 생성자는 모두 위의 생성자를 기반으로 합니다. 기본적으로는 아래 생성자를 사용하는데, 이 생성자는 `ArrayBlockingQueue`가 비공정 락을 사용한다는 뜻이며, 즉 각 생산자 또는 소비자 스레드가 통지를 받은 뒤 락을 두고 경쟁하는 순서는 무작위입니다.

```java
 public ArrayBlockingQueue(int capacity) {
        this(capacity, false);
    }
```

잘 쓰이지 않는 생성자도 하나 있는데, 용량과 락의 비공정성을 초기화한 뒤 `Collection` 매개변수를 추가로 받습니다. 소스 코드를 보면 이 생성자는 외부에서 전달된 컬렉션의 요소를 초기화 시점에 바로 블로킹 큐에 저장한다는 것을 쉽게 알 수 있습니다.

```java
public ArrayBlockingQueue(int capacity, boolean fair,
                              Collection<? extends E> c) {
  //용량과 락의 공정성을 초기화
  this(capacity, fair);

  final ReentrantLock lock = this.lock;
  //락을 걸고 c의 요소를 ArrayBlockingQueue 내부 배열에 저장
  lock.lock();
  try {
      int i = 0;
      try {
                //순회하며 배열에 요소를 추가
          for (E e : c) {
              checkNotNull(e);
              items[i++] = e;
          }
      } catch (ArrayIndexOutOfBoundsException ex) {
          throw new IllegalArgumentException();
      }
      //현재 큐의 요소 수를 기록
      count = i;
                      //다음에 put, offer, add 메서드로 큐 내부 배열에 추가할 위치를 갱신
      putIndex = (i == capacity) ? 0 : i;
  } finally {
      //순회를 마친 뒤 락을 해제
      lock.unlock();
  }
}
```

### 블로킹 방식의 요소 조회 및 추가

`ArrayBlockingQueue`의 블로킹 방식 요소 조회와 추가는 생산자-소비자 모델에 해당합니다. 논블로킹 방식의 요소 조회와 추가(예: `poll()`과 `offer(E e)` 메서드, 뒤에서 소개합니다)도 지원하지만 일반적으로는 사용하지 않습니다.

`ArrayBlockingQueue`의 블로킹 방식 요소 조회 및 추가 메서드는 다음과 같습니다.

- `put(E e)`: 요소를 큐에 삽입합니다. 큐가 가득 차 있으면 이 메서드는 큐에 여유 공간이 생기거나 스레드가 인터럽트될 때까지 계속 블로킹됩니다.
- `take()`: 큐의 머리 요소를 가져오면서 제거합니다. 큐가 비어 있으면 이 메서드는 큐가 비어 있지 않게 되거나 스레드가 인터럽트될 때까지 계속 블로킹됩니다.

이 두 메서드 구현의 핵심은 두 조건 객체 `notEmpty`(비어 있지 않음)와 `notFull`(가득 차 있지 않음)에 있으며, 이는 앞서 생성자에서 언급했습니다.

이제 두 장의 그림으로 이 두 조건이 블로킹 큐에서 어떻게 활용되는지 알아보겠습니다.

![ArrayBlockingQueue 비어 있지 않음 조건](https://oss.javaguide.cn/github/javaguide/java/collection/ArrayBlockingQueue-notEmpty-take.png)

코드에서 소비자가 먼저 시작되었다고 가정해 보겠습니다. 소비자가 큐에 데이터가 없는 것을 발견하면 비어 있지 않음 조건이 이 스레드를 중단(suspend)시키며, 즉 조건이 비어 있지 않게 될 때까지 대기하도록 중단합니다. 그다음 CPU 실행 권한이 생산자에게 넘어가고, 생산자는 큐에 데이터를 넣을 수 있음을 확인한 뒤 데이터를 저장하고 조건이 비어 있지 않음이 되었다고 알립니다. 그러면 소비자가 깨어나 큐에서 `take` 등의 메서드로 값을 가져올 수 있게 됩니다.

![ArrayBlockingQueue 가득 차 있지 않음 조건](https://oss.javaguide.cn/github/javaguide/java/collection/ArrayBlockingQueue-notFull-put.png)

이후 실행에서 생산자의 생산 속도가 소비자의 소비 속도보다 훨씬 빠르면, 생산자는 큐를 가득 채운 뒤 다시 큐에 데이터를 넣으려다 큐가 가득 찬 것을 발견하고, 블로킹 큐는 현재 스레드를 중단시켜 가득 차 있지 않을 때까지 대기시킵니다. 그다음 소비자가 CPU 실행 권한을 얻어 소비하면 큐에 새 데이터를 넣을 수 있게 되어 가득 차 있지 않음 통지를 보내고, 중단되어 있던 생산자는 CPU 실행 권한이 돌아올 때 다시 큐에 데이터를 저장하려고 시도합니다.

블로킹 큐가 두 조건을 기반으로 상호작용하는 흐름을 간단히 이해했으니, `put`과 `take` 메서드의 소스 코드를 살펴보겠습니다.

```java
public void put(E e) throws InterruptedException {
    //삽입하는 요소가 null이 아닌지 확인
    checkNotNull(e);
    //락 획득
    final ReentrantLock lock = this.lock;
    //여기서 lock() 메서드 대신 lockInterruptibly() 메서드를 사용하는 이유는 인터럽트 작업에 응답하기 위함이며, 락을 얻기 위해 대기하는 중에 인터럽트되면 이 메서드는 InterruptedException 예외를 던짐.
    lock.lockInterruptibly();
    try {
            //count가 배열 길이와 같으면 큐가 가득 찬 것이므로, 현재 스레드는 중단되어 AQS 큐에 들어가 큐가 가득 차 있지 않을 때 삽입하도록 대기함(가득 차 있지 않음 조건).
       //대기하는 동안 락은 해제되며, 다른 스레드가 큐에 대한 작업을 계속할 수 있음.
        while (count == items.length)
            notFull.await();
           //큐에 요소를 저장할 수 있으면 enqueue를 호출해 요소를 입큐
        enqueue(e);
    } finally {
        //락 해제
        lock.unlock();
    }
}
```

`put` 메서드는 내부에서 `enqueue` 메서드를 호출해 요소 입큐를 구현합니다. `enqueue` 메서드의 구현 세부 사항을 더 들여다보겠습니다.

```java
private void enqueue(E x) {
   //큐 내부의 배열을 가져옴
    final Object[] items = this.items;
    //putindex 위치의 값을 전달받은 x로 설정
    items[putIndex] = x;
    //putindex 갱신, putindex가 배열 길이와 같아지면 0으로 갱신
    if (++putIndex == items.length)
        putIndex = 0;
    //큐 길이 +1
    count++;
    //큐가 비어 있지 않음을 알림, 요소를 가져오려다 블로킹된 스레드들이 계속 동작할 수 있음
    notEmpty.signal();
}
```

소스 코드에서 입큐 연산의 로직은 배열에 새 요소를 덧붙이는 것임을 알 수 있으며, 전체 실행 단계는 다음과 같습니다.

1. `ArrayBlockingQueue` 내부의 배열 `items`를 가져옵니다.
2. 요소를 `putIndex` 위치에 저장합니다.
3. `putIndex`를 다음 위치로 갱신합니다. `putIndex`가 큐 길이와 같으면 `putIndex`가 배열 끝에 도달한 것이므로 다음 삽입은 0부터 시작해야 합니다. (`ArrayBlockingQueue`는 순환 큐(circular queue)의 사상을 사용하며, 즉 처음부터 끝까지 하나의 배열을 순환하며 재사용합니다.)
4. `count` 값을 갱신하여 현재 큐 길이가 +1되었음을 나타냅니다.
5. `notEmpty.signal()`을 호출해 큐가 비어 있지 않음을 알리고, 소비자가 큐에서 값을 가져올 수 있게 합니다.

이로써 `put` 메서드의 흐름을 이해했습니다. `ArrayBlockingQueue`의 생산자-소비자 모델 설계를 더 온전히 이해하기 위해, 큐 요소를 블로킹 방식으로 가져오는 `take` 메서드도 살펴보겠습니다.

```java
public E take() throws InterruptedException {
       //락 획득
     final ReentrantLock lock = this.lock;
     lock.lockInterruptibly();
     try {
             //큐의 요소 수가 0이면 현재 스레드를 중단시켜 AQS 큐에 넣고, 큐가 비어 있지 않을 때 요소를 가져와 제거하도록 대기함(비어 있지 않음 조건)
         while (count == 0)
             notEmpty.await();
            //큐가 비어 있지 않으면 dequeue를 호출해 요소를 가져옴
         return dequeue();
     } finally {
          //락 해제
         lock.unlock();
     }
}
```

`put` 메서드를 이해했다면 `take` 메서드는 매우 간단합니다. 핵심 로직이 `put` 메서드와 정반대이기 때문입니다. 예를 들어 `put` 메서드는 큐가 가득 찼을 때 큐가 가득 차 있지 않을 때까지 기다렸다가 요소를 삽입하지만(가득 차 있지 않음 조건), `take` 메서드는 큐가 비어 있지 않을 때까지 기다렸다가 요소를 가져와 제거합니다(비어 있지 않음 조건).

`take` 메서드는 내부에서 `dequeue` 메서드를 호출해 요소 출큐를 구현하며, 그 핵심 로직 역시 `enqueue` 메서드와 반대입니다.

```java
private E dequeue() {
  //블로킹 큐 내부의 배열을 가져옴
  final Object[] items = this.items;
  @SuppressWarnings("unchecked")
  //큐에서 takeIndex 위치의 요소를 가져옴
  E x = (E) items[takeIndex];
  //takeIndex 위치를 비움
  items[takeIndex] = null;
  //takeIndex를 뒤로 옮기고, 배열 길이와 같아지면 0으로 갱신
  if (++takeIndex == items.length)
      takeIndex = 0;
  //큐 길이 -1
  count--;
  if (itrs != null)
      itrs.elementDequeued();
  //인터럽트되어 대기 중이던 스레드들에게 현재 큐가 가득 차 있지 않으므로 계속 요소를 저장해도 된다고 알림
  notFull.signal();
  return x;
}
```

`dequeue` 메서드(출큐)는 앞서 소개한 `enqueue` 메서드(입큐)와 단계가 대체로 비슷하므로 여기서는 반복해서 설명하지 않겠습니다.

이해를 돕기 위해, `notEmpty`(비어 있지 않음)와 `notFull`(가득 차 있지 않음)이라는 두 조건 객체가 `ArrayBlockingQueue`의 저장과 조회를 어떻게 제어하는지 보여 주는 그림을 따로 그렸습니다.

![ArrayBlockingQueue 비어 있지 않음, 가득 차 있지 않음](https://oss.javaguide.cn/github/javaguide/java/collection/ArrayBlockingQueue-notEmpty-notFull.png)

- **소비자**: 소비자가 큐에서 `take`나 `poll` 등의 연산으로 요소 하나를 꺼내면 큐가 가득 차 있지 않음을 알리고, 가득 차 있지 않음을 기다리던 생산자들이 깨어나 CPU 시간 조각(time slice)을 얻어 입큐 작업을 하기를 기다립니다.
- **생산자**: 생산자가 요소를 큐에 저장하면 큐가 비어 있지 않음 통지가 발생하고, 소비자가 깨어나 CPU 시간 조각을 기다렸다가 요소를 가져오려고 시도합니다. 이렇게 반복되면서 두 조건 객체가 하나의 순환 고리를 이루어 멀티스레드 간의 저장과 조회를 제어합니다.

### 논블로킹 방식의 요소 조회 및 추가

`ArrayBlockingQueue`의 논블로킹 방식 요소 조회 및 추가 메서드는 다음과 같습니다.

- `offer(E e)`: 요소를 큐의 꼬리에 삽입합니다. 큐가 가득 차 있으면 이 메서드는 대기하거나 스레드를 블로킹하지 않고 바로 false를 반환합니다.
- `poll()`: 큐의 머리 요소를 가져오면서 제거합니다. 큐가 비어 있으면 이 메서드는 대기하거나 스레드를 블로킹하지 않고 바로 null을 반환합니다.
- `add(E e)`: 요소를 큐의 꼬리에 삽입합니다. 큐가 가득 차 있으면 `IllegalStateException` 예외를 던지며, 내부적으로 `offer(E e)` 메서드를 기반으로 합니다.
- `remove()`: 큐의 머리 요소를 제거합니다. 큐가 비어 있으면 `NoSuchElementException` 예외를 던지며, 내부적으로 `poll()`을 기반으로 합니다.
- `peek()`: 큐의 머리 요소를 제거하지 않고 가져옵니다. 큐가 비어 있으면 이 메서드는 대기하거나 스레드를 블로킹하지 않고 바로 null을 반환합니다.

먼저 `offer` 메서드를 보겠습니다. 로직은 `put`과 거의 비슷하며, 유일한 차이는 입큐에 실패했을 때 현재 스레드를 블로킹하지 않고 바로 `false`를 반환한다는 점입니다.

```java
public boolean offer(E e) {
        //삽입하는 요소가 null이 아닌지 확인
        checkNotNull(e);
        //락 획득
        final ReentrantLock lock = this.lock;
        lock.lock();
        try {
             //큐가 가득 찼으면 바로 false 반환
            if (count == items.length)
                return false;
            else {
                //그렇지 않으면 요소를 입큐하고 바로 true 반환
                enqueue(e);
                return true;
            }
        } finally {
            //락 해제
            lock.unlock();
        }
    }
```

`poll` 메서드도 마찬가지로, 요소 조회에 실패하면 바로 null을 반환하며 요소를 가져오려는 스레드를 블로킹하지 않습니다.

```java
public E poll() {
        final ReentrantLock lock = this.lock;
        //락 걸기
        lock.lock();
        try {
            //큐가 비어 있으면 바로 null을 반환하고, 그렇지 않으면 출큐하여 요소 값을 반환
            return (count == 0) ? null : dequeue();
        } finally {
            lock.unlock();
        }
    }
```

`add` 메서드는 사실 `offer`를 한 겹 감싼 것입니다. 아래 코드처럼 `add`는 시간 제한이 없는 `offer`를 호출하며, 입큐에 실패하면 바로 예외를 던집니다.

```java
public boolean add(E e) {
        return super.add(e);
    }


public boolean add(E e) {
        //offer 메서드를 호출하여 실패하면 바로 예외를 던짐
        if (offer(e))
            return true;
        else
            throw new IllegalStateException("Queue full");
    }
```

`remove` 메서드도 마찬가지로 `poll`을 호출하며, `null`이 반환되면 큐에 요소가 없다는 뜻이므로 바로 예외를 던집니다.

```java
public E remove() {
        E x = poll();
        if (x != null)
            return x;
        else
            throw new NoSuchElementException();
    }
```

`peek()` 메서드의 로직도 간단하며, 내부에서 `itemAt` 메서드를 호출합니다.

```java
public E peek() {
        //락 획득
        final ReentrantLock lock = this.lock;
        lock.lock();
        try {
            //큐가 비어 있으면 null 반환
            return itemAt(takeIndex);
        } finally {
            //락 해제
            lock.unlock();
        }
    }

//큐에서 지정한 위치의 요소를 반환
@SuppressWarnings("unchecked")
final E itemAt(int i) {
    return (E) items[i];
}
```

### 지정한 타임아웃 시간 내 블로킹 방식의 요소 조회 및 추가

`offer(E e)`와 `poll()`의 논블로킹 요소 조회 및 추가를 기반으로, 설계자는 대기 시간이 있는 `offer(E e, long timeout, TimeUnit unit)`와 `poll(long timeout, TimeUnit unit)`을 제공하여 지정한 타임아웃 시간 내에서 블로킹 방식으로 요소를 추가하고 가져올 수 있게 했습니다.

```java
 public boolean offer(E e, long timeout, TimeUnit unit)
        throws InterruptedException {

        checkNotNull(e);
        long nanos = unit.toNanos(timeout);
        final ReentrantLock lock = this.lock;
        lock.lockInterruptibly();
        try {
        //큐가 가득 찼으면 루프 진입
            while (count == items.length) {
            //시간이 다 됐는데도 큐가 여전히 가득 차 있으면 바로 false 반환
                if (nanos <= 0)
                    return false;
                 //nanos 시간 동안 블로킹하며 가득 차 있지 않음을 대기
                nanos = notFull.awaitNanos(nanos);
            }
            enqueue(e);
            return true;
        } finally {
            lock.unlock();
        }
    }
```

타임아웃이 있는 `offer` 메서드는 큐가 가득 찬 경우 사용자가 전달한 시간만큼 기다리며, 정해진 시간 안에도 요소를 저장할 수 없으면 바로 `false`를 반환합니다.

```java
public E poll(long timeout, TimeUnit unit) throws InterruptedException {
        long nanos = unit.toNanos(timeout);
        final ReentrantLock lock = this.lock;
        lock.lockInterruptibly();
        try {
          //큐가 비어 있으면 루프를 돌며 대기하고, 시간이 다 됐는데도 비어 있으면 바로 null 반환
            while (count == 0) {
                if (nanos <= 0)
                    return null;
                nanos = notEmpty.awaitNanos(nanos);
            }
            return dequeue();
        } finally {
            lock.unlock();
        }
    }
```

마찬가지로 타임아웃이 있는 `poll`도 같아서, 큐가 비어 있으면 정해진 시간 동안 대기하고, 시간이 다 됐는데도 비어 있으면 바로 null을 반환합니다.

### 요소 존재 여부 확인

`ArrayBlockingQueue`는 지정한 요소가 큐에 존재하는지 판단하는 `contains(Object o)`를 제공합니다.

```java
public boolean contains(Object o) {
    //대상 요소가 null이면 바로 false 반환
    if (o == null) return false;
    //현재 큐의 요소 배열을 가져옴
    final Object[] items = this.items;
    //락 획득
    final ReentrantLock lock = this.lock;
    lock.lock();
    try {
        // 큐가 비어 있지 않으면
        if (count > 0) {
            final int putIndex = this.putIndex;
            //큐의 머리부터 순회 시작
            int i = takeIndex;
            do {
                if (o.equals(items[i]))
                    return true;
                if (++i == items.length)
                    i = 0;
            } while (i != putIndex);
        }
        return false;
    } finally {
        //락 해제
        lock.unlock();
    }
}
```

## ArrayBlockingQueue의 요소 조회 및 추가 메서드 비교

`ArrayBlockingQueue`를 이해하는 데 도움이 되도록, 위에서 언급한 요소 조회 및 추가 메서드들을 다시 비교해 보겠습니다.

요소 추가:

| 메서드                                    | 큐가 가득 찼을 때의 처리 방식                                     | 메서드 반환값 |
| ----------------------------------------- | ----------------------------------------------------------------- | ------------- |
| `put(E e)`                                | 스레드가 블로킹되며, 인터럽트되거나 깨어날 때까지 대기            | void          |
| `offer(E e)`                              | 바로 false 반환                                                   | boolean       |
| `offer(E e, long timeout, TimeUnit unit)` | 지정한 타임아웃 시간 내 블로킹, 정해진 시간이 지나도 추가하지 못하면 false 반환 | boolean       |
| `add(E e)`                                | 바로 `IllegalStateException` 예외를 던짐                          | boolean       |

요소 조회/제거:

| 메서드                              | 큐가 비어 있을 때의 처리 방식                                   | 메서드 반환값 |
| ----------------------------------- | --------------------------------------------------------------- | ------------- |
| `take()`                            | 스레드가 블로킹되며, 인터럽트되거나 깨어날 때까지 대기          | E             |
| `poll()`                            | null 반환                                                       | E             |
| `poll(long timeout, TimeUnit unit)` | 지정한 타임아웃 시간 내 블로킹, 정해진 시간이 지나도 비어 있으면 null 반환 | E             |
| `peek()`                            | null 반환                                                       | E             |
| `remove()`                          | 바로 `NoSuchElementException` 예외를 던짐                       | boolean       |

![](https://oss.javaguide.cn/github/javaguide/java/collection/ArrayBlockingQueue-get-add-element-methods.png)

## ArrayBlockingQueue 관련 면접 질문

### ArrayBlockingQueue란 무엇인가요? 특징은 무엇인가요?

`ArrayBlockingQueue`는 `BlockingQueue` 인터페이스의 유한(bounded) 큐 구현 클래스로, 멀티스레드 간 데이터 공유에 자주 쓰이며 이름에서 알 수 있듯이 내부적으로 배열로 구현되어 있습니다.

`ArrayBlockingQueue`의 용량은 제한되어 있으며, 한 번 생성하면 용량을 바꿀 수 없습니다.

스레드 안전성을 보장하기 위해 `ArrayBlockingQueue`의 동시성 제어는 재진입 락 `ReentrantLock`을 사용하며, 삽입 연산이든 조회 연산이든 락을 얻어야만 작업할 수 있습니다. 또한 공정 락과 비공정 락 두 가지 접근 방식을 지원하며, 기본값은 비공정 락입니다.

`ArrayBlockingQueue`는 이름이 블로킹 큐이지만 논블로킹 방식의 요소 조회 및 추가(예: `poll()`과 `offer(E e)` 메서드)도 지원합니다. 큐가 가득 차 있을 때 `offer(E e)`는 `false`를 반환하고, 큐가 비어 있을 때 `poll()`은 `null`을 반환합니다.

### ArrayBlockingQueue와 LinkedBlockingQueue는 무엇이 다른가요?

`ArrayBlockingQueue`와 `LinkedBlockingQueue`는 Java 동시성 패키지에서 자주 쓰이는 두 가지 블로킹 큐 구현이며, 둘 다 스레드 안전합니다. 그러나 둘 사이에는 다음과 같은 차이가 있습니다.

- 내부 구현: `ArrayBlockingQueue`는 배열 기반으로 구현되고, `LinkedBlockingQueue`는 연결 리스트 기반으로 구현됩니다.
- 크기 제한 여부: `ArrayBlockingQueue`는 유한 큐이므로 생성 시 반드시 용량 크기를 지정해야 합니다. `LinkedBlockingQueue`는 생성 시 용량 크기를 지정하지 않아도 되며 기본값은 `Integer.MAX_VALUE`, 즉 무제한입니다. 하지만 큐 크기를 지정해 유한 큐로 만들 수도 있습니다.
- 락 분리 여부: `ArrayBlockingQueue`의 락은 분리되어 있지 않아서 생산과 소비가 같은 락을 사용합니다. `LinkedBlockingQueue`의 락은 분리되어 있어서 생산은 `putLock`, 소비는 `takeLock`을 사용하며, 이를 통해 생산자 스레드와 소비자 스레드 간의 락 경쟁을 방지할 수 있습니다.
- 메모리 사용량: `ArrayBlockingQueue`는 배열 메모리를 미리 할당해야 하지만, `LinkedBlockingQueue`는 연결 리스트 노드 메모리를 동적으로 할당합니다. 즉 `ArrayBlockingQueue`는 생성 시점부터 일정한 메모리 공간을 차지하며 실제 사용량보다 더 큰 메모리를 요청하는 경우가 많은 반면, `LinkedBlockingQueue`는 요소가 늘어남에 따라 점차 메모리 공간을 차지합니다.

### ArrayBlockingQueue와 ConcurrentLinkedQueue는 무엇이 다른가요?

`ArrayBlockingQueue`와 `ConcurrentLinkedQueue`는 Java 동시성 패키지에서 자주 쓰이는 두 가지 큐 구현이며, 둘 다 스레드 안전합니다. 그러나 둘 사이에는 다음과 같은 차이가 있습니다.

- 내부 구현: `ArrayBlockingQueue`는 배열 기반으로 구현되고, `ConcurrentLinkedQueue`는 연결 리스트 기반으로 구현됩니다.
- 크기 제한 여부: `ArrayBlockingQueue`는 유한 큐이므로 생성 시 반드시 용량 크기를 지정해야 하는 반면, `ConcurrentLinkedQueue`는 무제한 큐이므로 용량을 동적으로 늘릴 수 있습니다.
- 블로킹 여부: `ArrayBlockingQueue`는 블로킹과 논블로킹 두 가지 요소 조회 및 추가 방식을 지원하며(보통 전자만 사용), `ConcurrentLinkedQueue`는 무제한이므로 논블로킹 방식의 요소 조회 및 추가만 지원합니다.

### ArrayBlockingQueue의 구현 원리는 무엇인가요?

`ArrayBlockingQueue`의 구현 원리는 크게 다음과 같습니다(여기서는 블로킹 방식의 요소 조회 및 추가를 예로 설명합니다).

- `ArrayBlockingQueue`는 내부에 요소를 저장하기 위한 고정 길이 배열을 유지합니다.
- `ReentrantLock` 락 객체로 읽기/쓰기 연산을 동기화합니다. 즉 락 메커니즘으로 스레드 안전성을 구현합니다.
- `Condition`으로 스레드 간 대기와 깨우기 연산을 구현합니다.

스레드 간 대기와 깨우기의 구체적인 구현을 좀 더 자세히 설명하겠습니다(구체적인 메서드를 외울 필요는 없고, 면접에서는 요점만 답하면 됩니다).

- 큐가 가득 차 있으면 생산자 스레드는 `notFull.await()` 메서드를 호출해 생산자를 대기시키며, 큐가 가득 차 있지 않을 때 삽입하도록 기다립니다(가득 차 있지 않음 조건).
- 큐가 비어 있으면 소비자 스레드는 `notEmpty.await()` 메서드를 호출해 소비자를 대기시키며, 큐가 비어 있지 않을 때 소비하도록 기다립니다(비어 있지 않음 조건).
- 새 요소가 추가되면 생산자 스레드는 `notEmpty.signal()` 메서드를 호출해 소비를 기다리고 있는 소비자 스레드를 깨웁니다.
- 큐에서 요소가 꺼내지면 소비자 스레드는 `notFull.signal()` 메서드를 호출해 요소 삽입을 기다리고 있는 생산자 스레드를 깨웁니다.

`Condition` 인터페이스에 대한 보충 설명:

> `Condition`은 JDK1.5 이후에 생긴 것으로 유연성이 뛰어납니다. 예를 들어 다중 통지 기능을 구현할 수 있는데, 하나의 `Lock` 객체 안에 여러 `Condition` 인스턴스(즉 객체 모니터)를 만들 수 있고, **스레드 객체를 지정한 `Condition`에 등록하면 선택적으로 스레드에 통지할 수 있어 스레드 스케줄링이 더 유연해집니다. `notify()/notifyAll()` 메서드로 통지할 때는 통지받는 스레드를 JVM이 선택하지만, `ReentrantLock` 클래스와 `Condition` 인스턴스를 결합하면 "선택적 통지"를 구현할 수 있습니다.** 이 기능은 매우 중요하며 `Condition` 인터페이스가 기본으로 제공합니다. 반면 `synchronized` 키워드는 전체 `Lock` 객체에 `Condition` 인스턴스가 하나만 있는 것에 해당하며, 모든 스레드가 그 하나에 등록됩니다. `notifyAll()` 메서드를 실행하면 대기 상태에 있는 모든 스레드에 통지하게 되어 효율 문제가 크게 발생합니다. 반면 `Condition` 인스턴스의 `signalAll()` 메서드는 해당 `Condition` 인스턴스에 등록된 모든 대기 스레드만 깨웁니다.

## 참고 문헌

- 깊이 이해하는 Java 시리즈 | BlockingQueue 사용법 상세 설명 (중국어 글): <https://juejin.cn/post/6999798721269465102>
- 쉽게 풀어 쓴 블로킹 큐 BlockingQueue와 대표 구현체 ArrayBlockingQueue (중국어 글): <https://zhuanlan.zhihu.com/p/539619957>
- 동시성 프로그래밍 대청소: ArrayBlockingQueue 내부 원리와 실전 (중국어 글): <https://zhuanlan.zhihu.com/p/339662987>
