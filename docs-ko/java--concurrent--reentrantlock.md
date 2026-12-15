---
title: ReentrantLock 구현으로 보는 AQS의 원리와 활용
description: ReentrantLock과 AQS 원리를 깊이 있게 분석합니다. ReentrantLock 재진입 락 구현, 공정 락과 비공정 락의 차이, AQS 기반 락 획득·해제 흐름, synchronized와의 성능 비교를 상세히 설명합니다.
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: ReentrantLock,AQS,공정 락,비공정 락,재진입 락,lock unlock,ReentrantLock 원리,synchronized 비교
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/reentrantlock.md

> 이 글은 다음 글을 옮겨 실은 것입니다: <https://tech.meituan.com/2019/12/05/aqs-theory-and-apply.html>
>
> 저자: 메이퇀 기술팀

Java의 동기화 클래스 대부분(Semaphore, ReentrantLock 등)은 AbstractQueuedSynchronizer(줄여서 AQS)를 기반으로 구현되어 있습니다. AQS는 동기화 상태를 원자적으로 관리하고, 스레드를 블로킹하고 깨우는 기능과 큐 모델을 제공하는 간단한 프레임워크입니다.

이 글에서는 애플리케이션 계층에서 시작해 점차 원리 계층으로 깊이 들어가며, ReentrantLock의 기본 특성과 ReentrantLock이 AQS와 어떻게 연결되는지를 통해 AQS의 배타적 락(exclusive lock) 관련 내용을 깊이 있게 읽어 보겠습니다. 또한 문답 형식을 사용해 AQS를 이해하는 데 도움을 드리려 합니다. 분량 문제로 이 글은 AQS의 배타적 락 로직과 Sync Queue를 중심으로 설명하고, 공유 락과 Condition Queue를 포함한 부분은 다루지 않습니다(이 글의 핵심은 AQS 원리 분석이며 ReentrantLock은 간단히 소개만 합니다. 관심 있는 분은 ReentrantLock의 소스 코드를 읽어 보세요).

> 이 글의 소스 코드 분석은 JDK 8을 기준으로 합니다. AQS의 내부 구현은 이후에도 계속 발전했습니다. JDK 11에서는 이 글에서 다루는 주요 필드와 메서드를 여전히 볼 수 있지만, JDK 17과 현재 버전에서는 노드 필드와 큐 진입, 대기 구현이 크게 달라졌습니다. 동기화 상태, 대기 큐, 자원 획득/해제라는 핵심 아이디어는 여전히 이해의 기초로 삼을 수 있습니다.

## 1 ReentrantLock

### 1.1 ReentrantLock 특성 개요

ReentrantLock은 재진입 락(reentrant lock)을 뜻하며, 하나의 스레드가 하나의 임계 자원에 반복해서 락을 걸 수 있다는 의미입니다. ReentrantLock의 특성을 더 잘 이해할 수 있도록, 먼저 자주 쓰는 Synchronized와 비교해 보겠습니다. 특성은 다음과 같습니다(파란색 부분이 이 글에서 주로 분석하는 부분입니다).

![](https://p0.meituan.net/travelcube/412d294ff5535bbcddc0d979b2a339e6102264.png)

아래 의사 코드로 더 직관적으로 비교해 봅시다.

```java
// **************************Synchronized 사용 방식**************************
// 1.코드 블록에 사용
synchronized (this) {}
// 2.객체에 사용
synchronized (object) {}
// 3.메서드에 사용
public synchronized void test () {}
// 4.재진입 가능
for (int i = 0; i < 100; i++) {
  synchronized (this) {}
}
// **************************ReentrantLock 사용 방식**************************
public void test () throws Exception {
  // 1.초기화 시 공정 락, 비공정 락 선택
  ReentrantLock lock = new ReentrantLock(true);
  // 2.코드 블록에 사용 가능
  lock.lock();
  try {
    // 3.여러 가지 락 획득 방식을 지원하여 유연함; 재진입 특성이 있음
    if (lock.tryLock(100, TimeUnit.MILLISECONDS)) {
      try {
        // 두 번째 락을 획득한 뒤 실행되는 로직
      } finally {
        // 락을 성공적으로 획득할 때마다 한 번씩 해제해야 함
        lock.unlock();
      }
    }
  } finally {
    lock.unlock();
  }
}
```

### 1.2 ReentrantLock과 AQS의 연관 관계

앞에서 살펴본 것처럼 ReentrantLock은 공정 락과 비공정 락을 지원하며(공정 락과 비공정 락의 원리 분석은 「[꼭 알아야 할 Java "락" 이야기](https://mp.weixin.qq.com/s?__biz=MjM5NjQ5MTI5OA==&mid=2651749434&idx=3&sn=5ffa63ad47fe166f2f1a9f604ed10091&chksm=bd12a5778a652c61509d9e718ab086ff27ad8768586ea9b38c3dcf9e017a8e49bcae3df9bcc8&scene=38#wechat_redirect)」(중국어 글)를 참고하세요), ReentrantLock의 밑바탕은 AQS로 구현되어 있습니다. 그렇다면 ReentrantLock은 공정 락과 비공정 락을 통해 어떻게 AQS와 연결될까요? 두 락의 락 획득 과정을 중심으로 AQS와의 관계를 이해해 보겠습니다(락 획득 과정에서는 AQS와의 연관이 비교적 뚜렷하며, 락 해제 흐름은 뒤에서 소개합니다).

비공정 락 소스 코드의 락 획득 흐름은 다음과 같습니다.

```java
// java.util.concurrent.locks.ReentrantLock#NonfairSync

// 비공정 락
static final class NonfairSync extends Sync {
  ...
  final void lock() {
    if (compareAndSetState(0, 1))
      setExclusiveOwnerThread(Thread.currentThread());
    else
      acquire(1);
    }
  ...
}
```

이 코드의 의미는 다음과 같습니다.

- CAS로 변수 State(동기화 상태)를 설정하는 데 성공하면, 즉 락 획득에 성공하면 현재 스레드를 독점 스레드로 설정합니다.
- CAS로 변수 State(동기화 상태)를 설정하는 데 실패하면, 즉 락 획득에 실패하면 Acquire 메서드로 들어가 후속 처리를 합니다.

첫 번째 단계는 이해하기 쉽지만, 두 번째 단계에서 락 획득에 실패한 뒤의 처리 전략은 어떨까요? 여기서 다음과 같은 의문이 생길 수 있습니다.

- 어떤 스레드가 락 획득에 실패한 뒤의 흐름은 무엇일까요? 두 가지 가능성이 있습니다.

(1) 현재 스레드의 락 획득 결과를 실패로 설정하고 락 획득 흐름을 끝냅니다. 이런 설계는 시스템의 동시성 수준을 크게 떨어뜨려 실제 요구를 만족하지 못합니다. 그래서 아래와 같은 흐름, 즉 AQS 프레임워크의 처리 흐름이 필요합니다.

(2) 어떤 대기열 메커니즘이 존재해서 스레드가 계속 기다리며 락을 획득할 가능성을 그대로 유지하고, 락 획득 흐름도 계속 진행됩니다.

- 질문 1의 두 번째 경우에서, 대기열 메커니즘이 있다면 반드시 어떤 큐가 형성될 텐데, 이 큐는 어떤 자료구조일까요?
- 대기열 메커니즘에 있는 스레드는 언제 락을 획득할 기회를 얻을까요?
- 대기열 메커니즘에 있는 스레드가 계속 락을 획득하지 못하면 계속 기다려야 할까요, 아니면 이 문제를 해결하는 다른 전략이 있을까요?

비공정 락에 대한 이런 질문을 가지고, 공정 락 소스 코드의 락 획득 방식을 살펴보겠습니다.

```java
// java.util.concurrent.locks.ReentrantLock#FairSync

static final class FairSync extends Sync {
  ...
  final void lock() {
    acquire(1);
  }
  ...
}
```

이 코드를 보면 이런 의문이 들 수 있습니다. Lock 함수는 Acquire 메서드로 락을 거는데, 구체적으로 어떻게 거는 걸까요?

공정 락과 비공정 락의 락 획득 흐름은 조금 다르지만, 둘 다 Acquire 메서드를 호출하며, Acquire 메서드는 FairSync와 UnfairSync의 부모 클래스인 AQS의 핵심 메서드입니다.

위에서 제기한 질문들은 사실 ReentrantLock 클래스의 소스 코드만으로는 답할 수 없습니다. 이 질문들의 답은 모두 Acquire 메서드가 있는 클래스인 AbstractQueuedSynchronizer, 즉 이 글의 핵심인 AQS에 있습니다. 이제 AQS와 ReentrantLock-AQS의 연관 관계를 자세히 소개하겠습니다(관련 질문의 답은 2.3.5절에서 다룹니다).

## 2 AQS

먼저 아래 아키텍처 다이어그램으로 AQS 프레임워크를 전체적으로 살펴보겠습니다.

![](https://p1.meituan.net/travelcube/82077ccf14127a87b77cefd1ccf562d3253591.png)

- 위 그림에서 색이 있는 것은 Method이고 색이 없는 것은 Attribution입니다.
- 전체적으로 AQS 프레임워크는 다섯 계층으로 나뉘며, 위에서 아래로 갈수록 깊어집니다. AQS가 외부에 노출하는 API부터 가장 밑바닥의 기초 데이터까지 이어집니다.
- 사용자 정의 동기화기를 연결할 때는 첫 번째 계층에서 필요한 일부 메서드만 재정의하면 되며, 밑바탕의 구체적인 구현 흐름은 신경 쓰지 않아도 됩니다. 사용자 정의 동기화기가 락을 걸거나 해제할 때는 먼저 첫 번째 계층의 API를 거쳐 AQS 내부 메서드로 들어가고, 두 번째 계층에서 락 획득을 수행합니다. 락 획득에 실패한 흐름은 세 번째와 네 번째 계층의 대기 큐 처리로 들어가며, 이 처리 방식은 모두 다섯 번째 계층인 기초 데이터 제공 계층에 의존합니다.

이제 전체에서 세부로, 흐름에서 메서드로 AQS 프레임워크를 하나씩 분석해 보겠습니다. 주요 분석 과정은 다음과 같습니다.

![](https://p1.meituan.net/travelcube/d2f7f7fffdc30d85d17b44266c3ab05323338.png)

### 2.1 원리 개요

AQS의 핵심 사상은 다음과 같습니다. 요청된 공유 자원이 비어 있으면 그 자원을 요청한 스레드를 유효한 작업 스레드로 설정하고 공유 자원을 잠금 상태로 설정합니다. 공유 자원이 점유되어 있으면 락 할당을 보장하기 위해 블로킹 대기 및 깨우기 메커니즘이 필요합니다. 이 메커니즘은 주로 CLH 큐의 변형으로 구현되며, 당장 락을 얻지 못하는 스레드를 큐에 추가합니다.

CLH: Craig, Landin and Hagersten 큐로, 단방향 연결 리스트입니다. AQS의 큐는 CLH 변형의 가상 양방향 큐(FIFO)이며, AQS는 공유 자원을 요청하는 각 스레드를 하나의 노드로 감싸서 락 할당을 구현합니다.

주요 원리도는 다음과 같습니다.

![](https://p0.meituan.net/travelcube/7132e4cef44c26f62835b197b239147b18062.png)

AQS는 Volatile인 int 타입 멤버 변수로 동기화 상태를 나타내고, 내장 FIFO 큐로 자원 획득의 대기열 작업을 처리하며, CAS로 State 값을 수정합니다.

#### 2.1.1 AQS 자료구조

먼저 AQS에서 가장 기본적인 자료구조인 Node를 살펴보겠습니다. Node는 위에서 말한 CLH 변형 큐의 노드입니다.

![](https://p1.meituan.net/travelcube/960271cf2b5c8a185eed23e98b72c75538637.png)

몇 가지 메서드와 속성 값의 의미를 설명하면 다음과 같습니다.

| 메서드와 속성 값 | 의미                                                                                                       |
| :--------------- | :--------------------------------------------------------------------------------------------------------- |
| waitStatus       | 큐에서 현재 노드의 상태                                                                                    |
| thread           | 해당 노드에 있는 스레드                                                                                    |
| prev             | 선행 포인터                                                                                                |
| predecessor      | 선행 노드를 반환하며, 없으면 NPE를 던집니다                                                                |
| nextWaiter       | CONDITION 상태인 다음 노드를 가리킵니다(이 글에서는 Condition Queue를 다루지 않으므로 이 포인터는 자세히 설명하지 않습니다) |
| next             | 후속 포인터                                                                                                |

스레드의 두 가지 락 모드:

| 모드      | 의미                                   |
| :-------- | :------------------------------------- |
| SHARED    | 스레드가 공유 모드로 락을 기다림을 나타냄 |
| EXCLUSIVE | 스레드가 배타적 방식으로 락을 기다리는 중임을 나타냄 |

waitStatus에는 다음과 같은 열거 값이 있습니다.

| 열거      | 의미                                                        |
| :-------- | :---------------------------------------------------------- |
| 0         | Node가 초기화될 때의 기본값                                 |
| CANCELLED | 1이며, 스레드의 락 획득 요청이 취소되었음을 나타냄          |
| CONDITION | -2이며, 노드가 대기 큐에 있고 노드의 스레드가 깨워지기를 기다림을 나타냄 |
| PROPAGATE | -3이며, 현재 스레드가 SHARED 상황일 때만 이 필드를 사용함   |
| SIGNAL    | -1이며, 스레드가 준비를 마치고 자원이 해제되기만 기다리고 있음을 나타냄 |

#### 2.1.2 동기화 상태 State

자료구조를 이해했으니, 이제 AQS의 동기화 상태인 State를 알아보겠습니다. AQS는 state라는 이름의 필드를 유지하며, 이는 동기화 상태를 뜻하고 Volatile로 수식되어 있으며 현재 임계 자원의 락 획득 상황을 나타내는 데 쓰입니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private volatile int state;
```

이 필드에 접근하는 메서드는 다음과 같습니다.

| 메서드 이름                                                        | 설명                    |
| :----------------------------------------------------------------- | :---------------------- |
| protected final int getState()                                     | State 값을 가져옴       |
| protected final void setState(int newState)                        | State 값을 설정함       |
| protected final boolean compareAndSetState(int expect, int update) | CAS 방식으로 State를 업데이트함 |

이 메서드들은 모두 Final로 수식되어 있으므로 하위 클래스에서 재정의할 수 없습니다. State 필드가 나타내는 동기화 상태를 수정함으로써 멀티스레드의 배타 모드와 공유 모드(락 획득 과정)를 구현할 수 있습니다.

![](https://p0.meituan.net/travelcube/27605d483e8935da683a93be015713f331378.png)

![](https://p0.meituan.net/travelcube/3f1e1a44f5b7d77000ba4f9476189b2e32806.png)

사용자 정의 동기화 도구에서는 동기화 상태를 획득하고 해제하는 방식을 직접 정의해야 하며, 이것이 AQS 아키텍처 다이어그램의 첫 번째 계층인 API 계층입니다.

### 2.2 AQS의 주요 메서드와 ReentrantLock의 연관 관계

아키텍처 다이어그램에서 알 수 있듯이, AQS는 사용자 정의 동기화기를 구현하기 위한 Protected 메서드를 다수 제공합니다. 사용자 정의 동기화기 구현과 관련된 메서드도 State 필드를 수정해 멀티스레드의 배타 모드나 공유 모드를 구현하기 위한 것일 뿐입니다. 사용자 정의 동기화기는 다음 메서드를 구현해야 합니다(아래는 ReentrantLock이 구현해야 하는 메서드이며, 전체가 아닙니다).

| 메서드 이름                                 | 설명                                                                                                                                              |
| :------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| protected boolean isHeldExclusively()       | 이 스레드가 자원을 독점하고 있는지 여부. Condition을 사용할 때만 구현하면 됩니다.                                                                  |
| protected boolean tryAcquire(int arg)       | 배타 방식. arg는 락 획득 횟수이며, 자원 획득을 시도하여 성공하면 True, 실패하면 False를 반환합니다.                                                |
| protected boolean tryRelease(int arg)       | 배타 방식. arg는 락 해제 횟수이며, 자원 해제를 시도하여 성공하면 True, 실패하면 False를 반환합니다.                                                |
| protected int tryAcquireShared(int arg)     | 공유 방식. arg는 락 획득 횟수이며, 자원 획득을 시도합니다. 음수는 실패, 0은 성공했지만 남은 가용 자원이 없음, 양수는 성공했고 남은 자원도 있음을 뜻합니다. |
| protected boolean tryReleaseShared(int arg) | 공유 방식. arg는 락 해제 횟수이며, 자원 해제를 시도하여 해제 후 대기 중인 후속 노드를 깨워도 되면 True, 아니면 False를 반환합니다.                 |

일반적으로 사용자 정의 동기화기는 배타 방식이거나 공유 방식 중 하나이며, tryAcquire-tryRelease, tryAcquireShared-tryReleaseShared 중 한 쌍만 구현하면 됩니다. AQS는 ReentrantReadWriteLock처럼 사용자 정의 동기화기가 배타와 공유 두 방식을 모두 구현하는 것도 지원합니다. ReentrantLock은 배타 락이므로 tryAcquire-tryRelease를 구현합니다.

비공정 락을 예로 들어, 비공정 락과 AQS 사이의 메서드 연관 지점을 주로 설명하겠습니다. 각 핵심 메서드의 구체적인 역할은 글 뒤쪽에서 자세히 설명합니다.

![](https://p1.meituan.net/travelcube/b8b53a70984668bc68653efe9531573e78636.png)

> 🐛 수정(참고: [issue#1761](https://github.com/Snailclimb/JavaGuide/issues/1761)): 그림의 사소한 오류입니다. (AQS) CAS로 공유 자원 State를 수정하는 데 성공한 뒤에는 락 획득에 성공한 것이어야 합니다(비공정 락).
>
> 대응하는 소스 코드는 다음과 같습니다.
>
> ```java
> final boolean nonfairTryAcquire(int acquires) {
>          final Thread current = Thread.currentThread();//현재 스레드 가져오기
>          int c = getState();
>          if (c == 0) {
>              if (compareAndSetState(0, acquires)) {//CAS로 락 획득
>                  setExclusiveOwnerThread(current);//현재 스레드를 독점 스레드로 설정
>                  return true;//락 획득 성공
>              }
>          }
>          else if (current == getExclusiveOwnerThread()) {
>              int nextc = c + acquires;
>              if (nextc < 0) // overflow
>                  throw new Error("Maximum lock count exceeded");
>              setState(nextc);
>              return true;
>          }
>          return false;
>      }
> ```

ReentrantLock과 AQS 사이의 메서드 상호작용 과정을 이해하기 쉽도록, 비공정 락을 예로 들어 락 획득과 해제의 상호작용 흐름을 따로 떼어 강조하겠습니다. 이후 내용을 이해하는 데 도움이 될 것입니다.

![](https://p1.meituan.net/travelcube/7aadb272069d871bdee8bf3a218eed8136919.png)

락 획득:

- ReentrantLock의 락 획득 메서드 Lock으로 락을 겁니다.
- 내부 클래스 Sync의 Lock 메서드가 호출됩니다. Sync#lock은 추상 메서드이므로, ReentrantLock 초기화 시 선택한 공정 락/비공정 락에 따라 해당 내부 클래스의 Lock 메서드가 실행되며, 본질적으로는 모두 AQS의 Acquire 메서드를 실행합니다.
- AQS의 Acquire 메서드는 tryAcquire 메서드를 실행하는데, tryAcquire는 사용자 정의 동기화기가 구현해야 하므로 ReentrantLock의 tryAcquire 메서드가 실행됩니다. ReentrantLock은 공정 락과 비공정 락 내부 클래스로 tryAcquire 메서드를 구현하므로, 락 유형에 따라 서로 다른 tryAcquire가 실행됩니다.
- tryAcquire는 락 획득 로직이며, 획득에 실패하면 프레임워크 AQS의 후속 로직이 실행됩니다. 이는 ReentrantLock이라는 사용자 정의 동기화기와는 무관합니다.

락 해제:

- ReentrantLock의 해제 메서드 Unlock으로 락을 해제합니다.
- Unlock은 내부 클래스 Sync의 Release 메서드를 호출하며, 이 메서드는 AQS로부터 상속받은 것입니다.
- Release에서 tryRelease 메서드를 호출하는데, tryRelease는 사용자 정의 동기화기가 구현해야 하며 ReentrantLock의 Sync에서만 구현됩니다. 따라서 락을 해제하는 과정은 공정 락인지 여부를 구분하지 않음을 알 수 있습니다.
- 해제에 성공한 뒤의 모든 처리는 AQS 프레임워크가 수행하며 사용자 정의 동기화기와는 무관합니다.

위 설명을 통해 ReentrantLock의 락 획득/해제 시 API 계층 핵심 메서드의 매핑 관계를 대략 정리할 수 있습니다.

![](https://p0.meituan.net/travelcube/f30c631c8ebbf820d3e8fcb6eee3c0ef18748.png)

## 3 ReentrantLock으로 이해하는 AQS

ReentrantLock의 공정 락과 비공정 락은 밑바탕이 동일하므로, 여기서는 비공정 락을 예로 들어 분석하겠습니다.

비공정 락에는 다음과 같은 코드가 있습니다.

```java
// java.util.concurrent.locks.ReentrantLock

static final class NonfairSync extends Sync {
  ...
  final void lock() {
    if (compareAndSetState(0, 1))
      setExclusiveOwnerThread(Thread.currentThread());
    else
      acquire(1);
  }
  ...
}
```

이 Acquire가 어떻게 작성되어 있는지 살펴보겠습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

public final void acquire(int arg) {
  if (!tryAcquire(arg) && acquireQueued(addWaiter(Node.EXCLUSIVE), arg))
    selfInterrupt();
}
```

다음으로 tryAcquire 메서드를 보겠습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

protected boolean tryAcquire(int arg) {
  throw new UnsupportedOperationException();
}
```

보시다시피 여기는 AQS의 단순한 구현일 뿐이며, 락을 획득하는 구체적인 구현 메서드는 각각의 공정 락과 비공정 락이 개별적으로 구현합니다(ReentrantLock 기준). 이 메서드가 True를 반환하면 현재 스레드가 락 획득에 성공한 것이므로 뒤쪽을 실행할 필요가 없습니다. 획득에 실패하면 대기 큐에 추가해야 합니다. 스레드가 언제, 어떻게 대기 큐에 추가되는지 아래에서 자세히 설명하겠습니다.

### 3.1 스레드가 대기 큐에 들어가기

#### 3.1.1 큐에 들어가는 시점

Acquire(1)을 실행하면 tryAcquire로 락을 획득합니다. 이때 락 획득에 실패하면 addWaiter를 호출해 대기 큐에 추가합니다.

#### 3.1.2 큐에 들어가는 방법

락 획득에 실패하면 addWaiter(Node.EXCLUSIVE)를 실행해 대기 큐에 추가하며, 구체적인 구현은 다음과 같습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private Node addWaiter(Node mode) {
  Node node = new Node(Thread.currentThread(), mode);
  // Try the fast path of enq; backup to full enq on failure
  Node pred = tail;
  if (pred != null) {
    node.prev = pred;
    if (compareAndSetTail(pred, node)) {
      pred.next = node;
      return node;
    }
  }
  enq(node);
  return node;
}
private final boolean compareAndSetTail(Node expect, Node update) {
  return unsafe.compareAndSwapObject(this, tailOffset, expect, update);
}
```

주요 흐름은 다음과 같습니다.

- 현재 스레드와 락 모드로 새 노드를 만듭니다.
- Pred 포인터가 꼬리 노드 Tail을 가리키게 합니다.
- New로 만든 Node의 Prev 포인터가 Pred를 가리키게 합니다.
- compareAndSetTail 메서드로 꼬리 노드 설정을 완료합니다. 이 메서드는 주로 tailOffset과 Expect를 비교하여, tailOffset의 Node와 Expect의 Node 주소가 같으면 Tail 값을 Update 값으로 설정합니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

static {
  try {
    stateOffset = unsafe.objectFieldOffset(AbstractQueuedSynchronizer.class.getDeclaredField("state"));
    headOffset = unsafe.objectFieldOffset(AbstractQueuedSynchronizer.class.getDeclaredField("head"));
    tailOffset = unsafe.objectFieldOffset(AbstractQueuedSynchronizer.class.getDeclaredField("tail"));
    waitStatusOffset = unsafe.objectFieldOffset(Node.class.getDeclaredField("waitStatus"));
    nextOffset = unsafe.objectFieldOffset(Node.class.getDeclaredField("next"));
  } catch (Exception ex) {
    throw new Error(ex);
  }
}
```

AQS의 static 블록을 보면, 모두 객체의 속성이 그 객체의 메모리 상에서 갖는 오프셋을 얻는 것임을 알 수 있습니다. 이 오프셋이 있으면 객체 메모리에서 해당 속성을 찾을 수 있습니다. tailOffset은 tail에 해당하는 오프셋이므로, 이때 new로 만든 Node를 현재 큐의 꼬리 노드로 설정합니다. 또한 양방향 연결 리스트이므로 이전 노드도 꼬리 노드를 가리키도록 해야 합니다.

- Pred 포인터가 Null이거나(대기 큐에 요소가 없다는 뜻), 현재 Pred 포인터와 Tail이 가리키는 위치가 다르다면(다른 스레드가 이미 수정했다는 뜻) Enq 메서드를 살펴봐야 합니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private Node enq(final Node node) {
  for (;;) {
    Node t = tail;
    if (t == null) { // Must initialize
      if (compareAndSetHead(new Node()))
        tail = head;
    } else {
      node.prev = t;
      if (compareAndSetTail(t, node)) {
        t.next = node;
        return t;
      }
    }
  }
}
```

초기화되지 않았다면 헤드 노드를 초기화해서 만들어야 합니다. 다만 초기화된 헤드 노드는 현재 스레드의 노드가 아니라 인자 없는 생성자를 호출해 만든 노드라는 점에 유의하세요. 초기화를 거쳤거나 동시성 때문에 큐에 요소가 있는 경우에는 앞의 메서드와 같습니다. 사실 addWaiter는 양방향 연결 리스트의 꼬리에 노드를 추가하는 연산이며, 양방향 연결 리스트의 헤드 노드는 인자 없는 생성자로 만든 노드라는 점에 주의해야 합니다.

정리하면, 스레드가 락을 획득할 때의 과정은 대체로 다음과 같습니다.

1. 락을 획득한 스레드가 없을 때는 스레드 1이 락 획득에 성공합니다.

2. 스레드 2가 락을 요청하지만 락은 스레드 1이 점유하고 있습니다.

![img](https://p0.meituan.net/travelcube/e9e385c3c68f62c67c8d62ab0adb613921117.png)

3. 락을 획득하려는 스레드가 더 있다면 큐의 뒤쪽에 차례로 줄을 서면 됩니다.

위의 코드로 돌아가면, hasQueuedPredecessors는 공정 락이 락을 걸 때 대기 큐에 유효한 노드가 있는지 판단하는 메서드입니다. False를 반환하면 현재 스레드가 공유 자원을 두고 경쟁할 수 있다는 뜻이고, True를 반환하면 큐에 유효한 노드가 있으므로 현재 스레드는 반드시 대기 큐에 들어가야 한다는 뜻입니다.

```java
// java.util.concurrent.locks.ReentrantLock

public final boolean hasQueuedPredecessors() {
  // The correctness of this depends on head being initialized
  // before tail and on head.next being accurate if the current
  // thread is first in queue.
  Node t = tail; // Read fields in reverse initialization order
  Node h = head;
  Node s;
  return h != t && ((s = h.next) == null || s.thread != Thread.currentThread());
}
```

여기까지 보면 h != t && ((s = h.next) == null || s.thread != Thread.currentThread());에서 왜 헤드 노드의 다음 노드를 판단하는지, 첫 번째 노드에는 어떤 데이터가 저장되어 있는지 이해해 봅시다.

> 양방향 연결 리스트에서 첫 번째 노드는 더미 노드(dummy node)이며 실제로는 아무 정보도 저장하지 않고 자리만 차지합니다. 데이터가 있는 진짜 첫 번째 노드는 두 번째 노드부터입니다. h != t일 때: (s = h.next) == null이면 대기 큐에서 어떤 스레드가 초기화를 진행 중인데 Tail이 Head를 가리키는 데까지만 진행되었고 Head가 Tail을 가리키게 하지는 못한 상태이며, 이때 큐에 요소가 있으므로 True를 반환해야 합니다(이 부분은 아래 코드 분석을 참고하세요). (s = h.next) != null이면 이 시점에 큐에 최소한 하나의 유효한 노드가 있다는 뜻입니다. 이때 s.thread == Thread.currentThread()라면 대기 큐의 첫 번째 유효 노드의 스레드가 현재 스레드와 같다는 뜻이므로 현재 스레드는 자원을 획득할 수 있습니다. s.thread != Thread.currentThread()라면 대기 큐의 첫 번째 유효 노드 스레드가 현재 스레드와 다르다는 뜻이므로 현재 스레드는 반드시 대기 큐에 들어가야 합니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer#enq

if (t == null) { // Must initialize
  if (compareAndSetHead(new Node()))
    tail = head;
} else {
  node.prev = t;
  if (compareAndSetTail(t, node)) {
    t.next = node;
    return t;
  }
}
```

노드의 큐 진입은 원자적 연산이 아니므로 일시적으로 head != tail인 상황이 나타날 수 있습니다. 이때 Tail은 마지막 노드를 가리키고, Tail이 Head를 가리킵니다. Head가 Tail을 가리키지 않는 경우(5, 6, 7행 참고)에도 관련 스레드를 큐에 추가해야 합니다. 따라서 이 코드는 극단적인 경우의 동시성 문제를 해결하기 위한 것입니다.

#### 3.1.3 대기 큐의 스레드가 큐에서 나가는 시점

처음의 소스 코드로 돌아가 보겠습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

public final void acquire(int arg) {
  if (!tryAcquire(arg) && acquireQueued(addWaiter(Node.EXCLUSIVE), arg))
    selfInterrupt();
}
```

앞에서 addWaiter 메서드를 설명했는데, 이 메서드는 사실 해당 스레드를 Node 자료구조 형태로 양방향 큐에 추가하고, 그 스레드를 담은 Node를 반환합니다. 이 Node는 인자로 acquireQueued 메서드에 전달됩니다. acquireQueued 메서드는 대기 중인 스레드에 대해 "락 획득" 연산을 수행합니다.

정리하면, 스레드가 락 획득에 실패하면 대기 큐에 들어가고, `acquireQueued`는 그 스레드가 계속 기다리면서 락을 얻으려 시도하게 하며 획득에 성공할 때까지 이어집니다. `acquire(int)`는 인터럽트되지 않는 획득 방식입니다. 대기 중에 인터럽트가 발생하면 먼저 인터럽트 상태를 기록해 두었다가, 락을 성공적으로 획득한 뒤 `selfInterrupt()`로 복원하며, 이 때문에 이번 획득을 취소하지는 않습니다.

이제 "언제 큐에서 나가는가?"와 "어떻게 큐에서 나가는가?"라는 두 방향에서 acquireQueued 소스 코드를 분석해 보겠습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

final boolean acquireQueued(final Node node, int arg) {
  // 자원을 성공적으로 얻었는지 표시
  boolean failed = true;
  try {
    // 대기 과정에서 인터럽트된 적이 있는지 표시
    boolean interrupted = false;
    // 스핀 시작: 락을 얻거나 인터럽트되거나 둘 중 하나
    for (;;) {
      // 현재 노드의 선행 노드를 가져옴
      final Node p = node.predecessor();
      // p가 헤드 노드라면 현재 노드는 실제 데이터 큐의 맨 앞에 있다는 뜻이므로 락 획득을 시도(헤드 노드가 더미 노드임을 잊지 마세요)
      if (p == head && tryAcquire(arg)) {
        // 락 획득 성공, 헤드 포인터를 현재 node로 이동
        setHead(node);
        p.next = null; // help GC
        failed = false;
        return interrupted;
      }
      // p가 헤드 노드이지만 현재 락을 획득하지 못했거나(비공정 락이 선점당했을 수 있음) p가 헤드 노드가 아닌 경우이므로, 현재 node를 블로킹해야 하는지 판단(블로킹 조건: 선행 노드의 waitStatus가 -1)하여 무한 루프로 자원을 낭비하지 않도록 함. 두 메서드는 아래에서 자세히 분석
      if (shouldParkAfterFailedAcquire(p, node) && parkAndCheckInterrupt())
        interrupted = true;
    }
  } finally {
    if (failed)
      cancelAcquire(node);
  }
}
```

참고: setHead 메서드는 현재 노드를 더미 노드로 만들지만 waitStatus는 수정하지 않습니다. 이 데이터는 계속 사용해야 하기 때문입니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private void setHead(Node node) {
  head = node;
  node.thread = null;
  node.prev = null;
}

// java.util.concurrent.locks.AbstractQueuedSynchronizer

// 선행 노드를 기준으로 현재 스레드를 블로킹해야 하는지 판단
private static boolean shouldParkAfterFailedAcquire(Node pred, Node node) {
  // 선행 노드의 상태를 가져옴
  int ws = pred.waitStatus;
  // 선행 노드가 깨우기 상태임을 의미
  if (ws == Node.SIGNAL)
    return true;
  // 열거 값에서 보듯 waitStatus>0은 취소 상태
  if (ws > 0) {
    do {
      // 앞쪽으로 순회하며 취소된 노드를 찾아 큐에서 제거
      node.prev = pred = pred.prev;
    } while (pred.waitStatus > 0);
    pred.next = node;
  } else {
    // 선행 노드의 대기 상태를 SIGNAL로 설정
    compareAndSetWaitStatus(pred, ws, Node.SIGNAL);
  }
  return false;
}
```

parkAndCheckInterrupt는 주로 현재 스레드를 일시 중단하고(콜 스택을 블로킹하고) 현재 스레드의 인터럽트 상태를 반환하는 데 쓰입니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private final boolean parkAndCheckInterrupt() {
    LockSupport.park(this);
    return Thread.interrupted();
}
```

위 메서드의 흐름도는 다음과 같습니다.

![](https://p0.meituan.net/travelcube/c124b76dcbefb9bdc778458064703d1135485.png)

위 그림에서 보듯, 현재 루프를 빠져나오는 조건은 "선행 노드가 헤드 노드이고 현재 스레드가 락 획득에 성공했을 때"입니다. 무한 루프로 CPU 자원이 낭비되는 것을 막기 위해 선행 노드의 상태를 판단해 현재 스레드를 일시 중단할지 결정합니다. 구체적인 일시 중단 흐름은 다음 흐름도로 나타낼 수 있습니다(shouldParkAfterFailedAcquire 흐름).

![](https://p0.meituan.net/travelcube/9af16e2481ad85f38ca322a225ae737535740.png)

큐에서 노드가 해제되는 방식에 대한 의문은 풀렸지만, 새로운 의문이 생깁니다.

- shouldParkAfterFailedAcquire에서 취소 노드는 어떻게 만들어질까요? 언제 노드의 waitStatus를 -1로 설정할까요?
- 언제 노드를 해제하여 일시 중단된 스레드에 알릴까요?

### 3.2 CANCELLED 상태 노드의 생성

acquireQueued 메서드의 Finally 코드입니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

final boolean acquireQueued(final Node node, int arg) {
  boolean failed = true;
  try {
    ...
    for (;;) {
      final Node p = node.predecessor();
      if (p == head && tryAcquire(arg)) {
        ...
        failed = false;
        ...
      }
      ...
  } finally {
    if (failed)
      cancelAcquire(node);
    }
}
```

cancelAcquire 메서드로 Node의 상태를 CANCELLED로 표시합니다. 이어서 이 메서드의 원리를 한 줄씩 분석해 보겠습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private void cancelAcquire(Node node) {
  // 유효하지 않은 노드는 걸러냄
  if (node == null)
    return;
  // 이 노드가 어떤 스레드와도 연결되지 않게 설정, 즉 더미 노드로 만듦
  node.thread = null;
  Node pred = node.prev;
  // 선행 노드를 따라가며 취소 상태의 node를 건너뜀
  while (pred.waitStatus > 0)
    node.prev = pred = pred.prev;
  // 걸러낸 후의 선행 노드의 후속 노드를 가져옴
  Node predNext = pred.next;
  // 현재 node의 상태를 CANCELLED로 설정
  node.waitStatus = Node.CANCELLED;
  // 현재 노드가 꼬리 노드라면, 뒤에서부터 첫 번째 비취소 상태 노드를 꼬리 노드로 설정
  // 업데이트에 실패하면 else로 들어가고, 성공하면 tail의 후속 노드를 null로 설정
  if (node == tail && compareAndSetTail(node, pred)) {
    compareAndSetNext(pred, predNext, null);
  } else {
    int ws;
    // 현재 노드가 head의 후속 노드가 아니라면, 1: 현재 노드의 선행 노드가 SIGNAL인지 판단, 2: 아니라면 선행 노드를 SIGNAL로 설정하는 데 성공하는지 확인
    // 1과 2 중 하나가 true이면 현재 노드의 스레드가 null인지 추가로 판단
    // 위 조건을 모두 만족하면 현재 노드의 선행 노드의 후속 포인터가 현재 노드의 후속 노드를 가리키게 함
    if (pred != head && ((ws = pred.waitStatus) == Node.SIGNAL || (ws <= 0 && compareAndSetWaitStatus(pred, ws, Node.SIGNAL))) && pred.thread != null) {
      Node next = node.next;
      if (next != null && next.waitStatus <= 0)
        compareAndSetNext(pred, predNext, next);
    } else {
      // 현재 노드가 head의 후속 노드이거나 위 조건을 만족하지 않으면 현재 노드의 후속 노드를 깨움
      unparkSuccessor(node);
    }
    node.next = node; // help GC
  }
}
```

현재 흐름은 다음과 같습니다.

- 현재 노드의 선행 노드를 가져옵니다. 선행 노드의 상태가 CANCELLED이면 계속 앞쪽으로 순회하여 waitStatus <= 0인 첫 번째 노드를 찾고, 찾은 Pred 노드를 현재 Node와 연결한 뒤 현재 Node를 CANCELLED로 설정합니다.
- 현재 노드의 위치에 따라 다음 세 가지 경우를 생각해야 합니다.

(1) 현재 노드가 꼬리 노드인 경우.

(2) 현재 노드가 Head의 후속 노드인 경우.

(3) 현재 노드가 Head의 후속 노드도 아니고 꼬리 노드도 아닌 경우.

위의 두 번째 항목에 따라 각 경우의 흐름을 분석해 보겠습니다.

현재 노드가 꼬리 노드인 경우.

![](https://p1.meituan.net/travelcube/b845211ced57561c24f79d56194949e822049.png)

현재 노드가 Head의 후속 노드인 경우.

![](https://p1.meituan.net/travelcube/ab89bfec875846e5028a4f8fead32b7117975.png)

현재 노드가 Head의 후속 노드도 아니고 꼬리 노드도 아닌 경우.

![](https://p0.meituan.net/travelcube/45d0d9e4a6897eddadc4397cf53d6cd522452.png)

위 흐름을 통해 CANCELLED 노드 상태의 생성과 변화를 대략 이해했습니다. 그런데 왜 모든 변경이 Next 포인터에 대해서만 이루어지고 Prev 포인터는 건드리지 않을까요? 어떤 경우에 Prev 포인터를 조작할까요?

> cancelAcquire를 실행할 때 현재 노드의 선행 노드는 이미 큐에서 빠져나갔을 수 있습니다(Try 블록에 있는 shouldParkAfterFailedAcquire 메서드가 이미 실행된 경우). 이때 Prev 포인터를 수정하면 Prev가 이미 큐에서 제거된 다른 Node를 가리키게 될 수 있으므로, 여기서 Prev 포인터를 변경하는 것은 안전하지 않습니다. shouldParkAfterFailedAcquire 메서드에서는 아래 코드를 실행하는데, 이것이 바로 Prev 포인터를 처리하는 부분입니다. shouldParkAfterFailedAcquire는 락 획득에 실패한 경우에만 실행되며, 이 메서드에 들어왔다면 공유 자원이 이미 획득된 상태이고 현재 노드 앞의 노드들은 변하지 않으므로, 이때 Prev 포인터를 변경하는 것이 비교적 안전합니다.
>
> ```java
> do {
>   node.prev = pred = pred.prev;
> } while (pred.waitStatus > 0);
> ```

### 3.3 락 해제 방법

락 획득 과정의 기본 흐름을 분석했으니, 이제 락 해제의 기본 흐름을 분석하겠습니다. ReentrantLock은 락을 해제할 때 공정 락과 비공정 락을 구분하지 않으므로, 바로 해제 소스 코드를 살펴보겠습니다.

```java
// java.util.concurrent.locks.ReentrantLock

public void unlock() {
  sync.release(1);
}
```

보시다시피 락을 실제로 해제하는 부분은 프레임워크를 통해 이루어집니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

public final boolean release(int arg) {
  if (tryRelease(arg)) {
    Node h = head;
    if (h != null && h.waitStatus != 0)
      unparkSuccessor(h);
    return true;
  }
  return false;
}
```

ReentrantLock에서 공정 락과 비공정 락의 부모 클래스인 Sync가 재진입 락의 해제 메커니즘을 정의합니다.

```java
// java.util.concurrent.locks.ReentrantLock.Sync

// 이 메서드는 현재 락이 어떤 스레드에도 점유되어 있지 않은지를 반환
protected final boolean tryRelease(int releases) {
  // 재진입 횟수를 줄임
  int c = getState() - releases;
  // 현재 스레드가 락을 보유한 스레드가 아니면 예외를 던짐
  if (Thread.currentThread() != getExclusiveOwnerThread())
    throw new IllegalMonitorStateException();
  boolean free = false;
  // 보유 스레드가 모두 해제했다면, 현재 배타 락의 소유 스레드를 null로 설정하고 state를 갱신
  if (c == 0) {
    free = true;
    setExclusiveOwnerThread(null);
  }
  setState(c);
  return free;
}
```

아래 소스 코드를 설명해 보겠습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

public final boolean release(int arg) {
  // 위에서 정의한 tryRelease가 true를 반환하면 이 락이 어떤 스레드에도 점유되어 있지 않다는 뜻
  if (tryRelease(arg)) {
    // 헤드 노드를 가져옴
    Node h = head;
    // 헤드 노드가 null이 아니고 헤드 노드의 waitStatus가 초기화 노드 상태가 아니면 스레드의 일시 중단 상태를 해제
    if (h != null && h.waitStatus != 0)
      unparkSuccessor(h);
    return true;
  }
  return false;
}
```

여기서 판단 조건이 왜 h != null && h.waitStatus != 0일까요?

> h == null은 Head가 아직 초기화되지 않았다는 뜻입니다. 초기 상태에서는 head == null이고, 첫 번째 노드가 큐에 들어올 때 Head가 더미 노드로 초기화됩니다. 따라서 아직 큐에 들어오기 전이라면 head == null인 경우가 생깁니다.
>
> h != null && waitStatus == 0은 후속 노드에 해당하는 스레드가 아직 실행 중이므로 깨울 필요가 없음을 나타냅니다.
>
> h != null && waitStatus < 0은 후속 노드가 블로킹되어 있을 수 있으므로 깨워야 함을 나타냅니다.

unparkSuccessor 메서드도 살펴보겠습니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private void unparkSuccessor(Node node) {
  // 헤드 노드의 waitStatus를 가져옴
  int ws = node.waitStatus;
  if (ws < 0)
    compareAndSetWaitStatus(node, ws, 0);
  // 현재 노드의 다음 노드를 가져옴
  Node s = node.next;
  // 다음 노드가 null이거나 cancelled 상태이면, 큐의 맨 앞에서 가장 가까운 비cancelled 노드를 찾음
  if (s == null || s.waitStatus > 0) {
    s = null;
    // 꼬리 노드에서 시작해 큐의 맨 앞까지 거슬러 올라가며, 큐에서 waitStatus<0인 첫 번째 노드를 찾음
    for (Node t = tail; t != null && t != node; t = t.prev)
      if (t.waitStatus <= 0)
        s = t;
  }
  // 현재 노드의 다음 노드가 null이 아니고 상태가 <=0이면 그 노드의 스레드를 unpark
  if (s != null)
    LockSupport.unpark(s.thread);
}
```

왜 뒤에서부터 앞으로 거슬러 올라가며 첫 번째 비Cancelled 노드를 찾아야 할까요? 이유는 다음과 같습니다.

앞서 본 addWaiter 메서드입니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private Node addWaiter(Node mode) {
  Node node = new Node(Thread.currentThread(), mode);
  // Try the fast path of enq; backup to full enq on failure
  Node pred = tail;
  if (pred != null) {
    node.prev = pred;
    if (compareAndSetTail(pred, node)) {
      pred.next = node;
      return node;
    }
  }
  enq(node);
  return node;
}
```

여기서 노드의 큐 진입이 원자적 연산이 아님을 알 수 있습니다. 즉 node.prev = pred; compareAndSetTail(pred, node) 두 부분은 Tail 진입의 원자적 연산으로 볼 수 있지만, 이 시점에는 pred.next = node;가 아직 실행되지 않았습니다. 이때 unparkSuccessor 메서드가 실행되면 앞에서 뒤로 찾을 방법이 없으므로 뒤에서 앞으로 찾아야 합니다. 또 다른 이유도 있습니다. CANCELLED 상태 노드가 생성될 때는 Next 포인터가 먼저 끊어지고 Prev 포인터는 끊어지지 않으므로, 모든 Node를 빠짐없이 순회하려면 역시 뒤에서 앞으로 순회해야 합니다.

종합하면, 앞에서 뒤로 찾으면 극단적인 경우 큐 진입이 원자적 연산이 아니라는 점과 CANCELLED 노드 생성 과정에서 Next 포인터가 끊어진다는 점 때문에 모든 노드를 순회하지 못할 수 있습니다. 그래서 해당 스레드를 깨운 뒤 그 스레드는 계속 아래로 실행됩니다. acquireQueued 메서드를 계속 실행한 이후 인터럽트는 어떻게 처리될까요?

### 3.4 인터럽트 복원 이후의 실행 흐름

깨어난 뒤에는 return Thread.interrupted();를 실행하는데, 이 함수는 현재 실행 중인 스레드의 인터럽트 상태를 반환하고 그 상태를 지웁니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private final boolean parkAndCheckInterrupt() {
  LockSupport.park(this);
  return Thread.interrupted();
}
```

다시 acquireQueued 코드로 돌아가 보면, parkAndCheckInterrupt가 True를 반환하든 False를 반환하든 interrupted의 값이 달라질 뿐 모두 다음 루프를 실행합니다. 이때 락 획득에 성공하면 현재 interrupted를 반환합니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

final boolean acquireQueued(final Node node, int arg) {
  boolean failed = true;
  try {
    boolean interrupted = false;
    for (;;) {
      final Node p = node.predecessor();
      if (p == head && tryAcquire(arg)) {
        setHead(node);
        p.next = null; // help GC
        failed = false;
        return interrupted;
      }
      if (shouldParkAfterFailedAcquire(p, node) && parkAndCheckInterrupt())
        interrupted = true;
      }
  } finally {
    if (failed)
      cancelAcquire(node);
  }
}
```

acquireQueued가 True이면 selfInterrupt 메서드를 실행합니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

static void selfInterrupt() {
  Thread.currentThread().interrupt();
}
```

이 메서드는 사실 스레드를 인터럽트하기 위한 것입니다. 그런데 왜 락을 획득한 뒤에 스레드를 인터럽트해야 할까요? 이 부분은 Java가 제공하는 협력적 인터럽트(cooperative interruption)에 관한 내용이므로, 관심 있는 분은 찾아보세요. 여기서는 간단히 소개하겠습니다.

1. 인터럽트된 스레드가 깨어날 때는 깨어난 이유를 알 수 없습니다. 대기 중에 현재 스레드가 인터럽트되었을 수도 있고, 락이 해제된 뒤에 깨워졌을 수도 있습니다. 그래서 Thread.interrupted() 메서드로 인터럽트 플래그를 확인하고(이 메서드는 현재 스레드의 인터럽트 상태를 반환하면서 현재 스레드의 인터럽트 플래그를 False로 설정합니다) 기록해 두며, 그 스레드가 인터럽트된 적이 있다고 확인되면 한 번 더 인터럽트합니다.
2. 스레드는 자원을 기다리는 과정에서 깨어난 뒤에도 락을 얻을 때까지 계속 획득을 시도합니다. 즉 전체 흐름에서 인터럽트에는 반응하지 않고 인터럽트 기록만 남깁니다. 마지막에 락을 얻어 반환했을 때 인터럽트된 적이 있다면 인터럽트를 한 번 보충해야 합니다.

여기서의 처리 방식은 주로 스레드 풀의 기본 작업 단위인 Worker의 runWorker에서 Thread.interrupted()로 추가 판단을 처리하는 방식과 같으며, 관심 있는 분은 ThreadPoolExecutor 소스 코드를 살펴보세요.

### 3.5 소결

1.3절에서 제기한 질문들에 이제 답해 보겠습니다.

> Q: 어떤 스레드가 락 획득에 실패한 뒤의 흐름은 무엇인가요?
>
> A: 어떤 대기열 메커니즘이 존재해서 스레드가 계속 기다리며 락을 획득할 가능성을 그대로 유지하고, 락 획득 흐름은 계속 진행됩니다.
>
> Q: 대기열 메커니즘이 있다면 반드시 어떤 큐가 형성될 텐데, 이 큐는 어떤 자료구조인가요?
>
> A: CLH 변형의 FIFO 양방향 큐입니다.
>
> Q: 대기열 메커니즘에 있는 스레드는 언제 락을 획득할 기회를 얻나요?
>
> A: 2.3.1.3절을 자세히 보세요.
>
> Q: 대기열 메커니즘에 있는 스레드가 계속 락을 획득하지 못하면 계속 기다려야 하나요? 아니면 이 문제를 해결하는 다른 전략이 있나요?
>
> A: 스레드가 속한 노드의 상태가 취소 상태로 바뀌고, 취소 상태의 노드는 큐에서 해제됩니다. 자세한 내용은 2.3.2절을 보세요.
>
> Q: Lock 함수는 Acquire 메서드로 락을 거는데, 구체적으로 어떻게 거나요?
>
> A: AQS의 Acquire는 tryAcquire 메서드를 호출하며, tryAcquire는 각 사용자 정의 동기화기가 구현합니다. 락 획득 과정은 tryAcquire를 통해 완료됩니다.

## 4 AQS 활용

### 4.1 ReentrantLock의 재진입 활용

ReentrantLock의 재진입성은 AQS의 훌륭한 활용 사례 중 하나로, 위의 내용을 이해하고 나면 ReentrantLock이 재진입을 구현하는 방법을 쉽게 알 수 있습니다. ReentrantLock에서는 공정 락이든 비공정 락이든 모두 다음과 같은 로직이 있습니다.

공정 락:

```java
// java.util.concurrent.locks.ReentrantLock.FairSync#tryAcquire

if (c == 0) {
  if (!hasQueuedPredecessors() && compareAndSetState(0, acquires)) {
    setExclusiveOwnerThread(current);
    return true;
  }
}
else if (current == getExclusiveOwnerThread()) {
  int nextc = c + acquires;
  if (nextc < 0)
    throw new Error("Maximum lock count exceeded");
  setState(nextc);
  return true;
}
```

비공정 락:

```java
// java.util.concurrent.locks.ReentrantLock.Sync#nonfairTryAcquire

if (c == 0) {
  if (compareAndSetState(0, acquires)){
    setExclusiveOwnerThread(current);
    return true;
  }
}
else if (current == getExclusiveOwnerThread()) {
  int nextc = c + acquires;
  if (nextc < 0) // overflow
    throw new Error("Maximum lock count exceeded");
  setState(nextc);
  return true;
}
```

위 두 코드에서 모두 동기화 상태 State가 전체 재진입 상황을 제어함을 볼 수 있습니다. State는 Volatile로 수식되어 있어 일정 수준의 가시성과 순서성을 보장합니다.

```java
// java.util.concurrent.locks.AbstractQueuedSynchronizer

private volatile int state;
```

이제 State 필드의 주요 과정을 살펴보겠습니다.

1. State는 초기화될 때 0이며, 어떤 스레드도 락을 보유하지 않았음을 나타냅니다.
2. 어떤 스레드가 이 락을 보유하면 값이 기존 값에서 +1 되고, 같은 스레드가 여러 번 락을 획득하면 여러 번 +1 됩니다. 이것이 재진입의 개념입니다.
3. 락 해제 때는 이 필드를 -1 하며, 0이 될 때까지 이어지면 이 스레드가 락을 해제한 것입니다.

### 4.2 JUC에서의 활용 시나리오

위의 ReentrantLock 재진입성 활용 외에도, AQS는 동시성 프로그래밍 프레임워크로서 다른 많은 동기화 도구에 훌륭한 해법을 제공합니다. 아래는 JUC의 몇 가지 동기화 도구를 나열하여 AQS의 활용 시나리오를 대략 소개한 것입니다.

| 동기화 도구            | 동기화 도구와 AQS의 연관 관계                                                                                                                                                    |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ReentrantLock          | AQS를 사용해 락을 중복 보유한 횟수를 저장합니다. 스레드가 락을 획득할 때 ReentrantLock은 현재 락을 획득한 스레드 식별자를 기록하여, 중복 획득 여부를 검사하고 잘못된 스레드가 락 해제를 시도하는 예외 상황을 처리하는 데 사용합니다. |
| Semaphore              | AQS 동기화 상태를 사용해 세마포어의 현재 카운트를 저장합니다. tryRelease는 카운트를 늘리고 acquireShared는 카운트를 줄입니다.                                                      |
| CountDownLatch         | AQS 동기화 상태를 사용해 카운트를 나타냅니다. 카운트가 0이 되어야 모든 Acquire 연산(CountDownLatch의 await 메서드)이 통과할 수 있습니다.                                          |
| ReentrantReadWriteLock | AQS 동기화 상태의 16비트로 쓰기 락의 보유 횟수를 저장하고, 나머지 16비트로 읽기 락의 보유 횟수를 저장합니다.                                                                       |
| ThreadPoolExecutor     | Worker가 AQS 동기화 상태를 이용해 독점 스레드 변수의 설정(tryAcquire와 tryRelease)을 구현합니다.                                                                                  |

### 4.3 사용자 정의 동기화 도구

AQS의 기본 원리를 이해했으니, 위에서 설명한 AQS 지식을 바탕으로 직접 동기화 도구를 구현해 보겠습니다.

```java
public class LeeLock  {

    private static class Sync extends AbstractQueuedSynchronizer {
        @Override
        protected boolean tryAcquire (int arg) {
            if (compareAndSetState(0, 1)) {
                setExclusiveOwnerThread(Thread.currentThread());
                return true;
            }
            return false;
        }

        @Override
        protected boolean tryRelease (int arg) {
            if (getState() == 0 || getExclusiveOwnerThread() != Thread.currentThread()) {
                throw new IllegalMonitorStateException();
            }
            setExclusiveOwnerThread(null);
            setState(0);
            return true;
        }

        @Override
        protected boolean isHeldExclusively () {
            return getState() == 1 && getExclusiveOwnerThread() == Thread.currentThread();
        }
    }

    private final Sync sync = new Sync();

    public void lock () {
        sync.acquire(1);
    }

    public void unlock () {
        sync.release(1);
    }
}
```

직접 정의한 Lock으로 일정한 동기화 기능을 구현해 보겠습니다.

```java
public class LeeMain {

    static int count = 0;
    static LeeLock leeLock = new LeeLock();

    public static void main (String[] args) throws InterruptedException {

        Runnable runnable = new Runnable() {
            @Override
            public void run () {
                try {
                    leeLock.lock();
                    for (int i = 0; i < 10000; i++) {
                        count++;
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                } finally {
                    leeLock.unlock();
                }

            }
        };
        Thread thread1 = new Thread(runnable);
        Thread thread2 = new Thread(runnable);
        thread1.start();
        thread2.start();
        thread1.join();
        thread2.join();
        System.out.println(count);
    }
}
```

위 코드는 실행할 때마다 결과가 20000이 됩니다. 몇 줄 안 되는 코드로 동기화 기능을 구현할 수 있다는 점이 AQS의 강력함입니다.

## 5 정리

일상 개발에서 동시성을 사용하는 시나리오는 매우 많지만, 동시성 내부의 기본 프레임워크 원리를 아는 사람은 많지 않습니다. 분량 문제로 이 글에서는 재진입 락 ReentrantLock의 원리와 AQS 원리만 소개했으며, AQS와 ReentrantLock 등의 동기화기를 이해하는 "입문의 열쇠"가 되기를 바랍니다.

## 참고 자료

- Lea D. The java. util. concurrent synchronizer framework\[J]. Science of Computer Programming, 2005, 58(3): 293-309.
- 《Java 동시성 프로그래밍 실전》 (중국어 도서)
- [꼭 알아야 할 Java "락" 이야기](https://tech.meituan.com/2018/11/15/java-lock.html) (중국어 글)
