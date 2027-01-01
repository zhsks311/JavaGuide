---
title: AQS 상세 해설
description: "AQS(AbstractQueuedSynchronizer) 심층 분석: AQS의 핵심 원리, CLH 큐 구조, 독점 락과 공유 락 구현, ReentrantLock/Semaphore 등 동기화 도구의 활용, 스레드 블로킹과 깨우기 메커니즘을 상세히 설명합니다."
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: AQS,AbstractQueuedSynchronizer,큐 동기화기,독점 락,공유 락,CLH 큐,ReentrantLock 구현 원리
---

<!-- markdownlint-disable MD024 -->

## AQS 소개

AQS의 전체 이름은 `AbstractQueuedSynchronizer`이며, 번역하면 추상 큐 동기화기(Abstract Queued Synchronizer)라는 뜻입니다. 이 클래스는 `java.util.concurrent.locks` 패키지 아래에 있습니다.

![](https://oss.javaguide.cn/github/javaguide/AQS.png)

AQS는 추상 클래스이며, 주로 락과 동기화기를 구축하는 데 사용됩니다.

```java
public abstract class AbstractQueuedSynchronizer extends AbstractOwnableSynchronizer implements java.io.Serializable {
}
```

AQS는 락과 동기화기를 구축하기 위한 여러 공통 기능의 구현을 제공합니다. 따라서 AQS를 사용하면 널리 쓰이는 다양한 동기화기를 간단하고 효율적으로 만들 수 있으며, `ReentrantLock`, `Semaphore`, `ReentrantReadWriteLock` 등이 그 예입니다. `SynchronousQueue`도 대기 큐와 CAS를 사용해 스레드 짝짓기를 구현하지만 AQS를 기반으로 하지는 않습니다.

## AQS 원리

> 참고: 아래의 AQS 소스 코드와 노드 상태 분석은 주로 JDK 8을 기준으로 합니다. AQS의 내부 구현은 이후에도 계속 발전했습니다. JDK 11에서는 이 글에서 다루는 `waitStatus`, `addWaiter()`, `acquireQueued()` 등의 필드나 메서드를 여전히 볼 수 있지만, JDK 17과 현재 버전에서는 노드 필드와 큐 삽입, 대기 구현이 크게 달라졌습니다. 동기화 상태, 대기 큐, 템플릿 메서드를 기반으로 동기화기를 구축한다는 전체적인 설계 사상은 바뀌지 않았습니다.

면접에서 동시성 지식을 물을 때 "AQS 원리에 대해 어떻게 이해하고 있는지 말씀해 보세요"라는 질문이 대부분 나옵니다. 아래에 참고할 만한 예시 답변을 소개합니다. 면접은 문제를 외우는 자리가 아니므로 반드시 자신의 생각을 더해야 하며, 설령 자신의 생각을 더하지 못하더라도 외운 것이 아니라 쉽게 풀어서 설명할 수 있어야 합니다.

### AQS 빠르게 이해하기

AQS 소스 코드를 본격적으로 설명하기 전에 AQS에 대한 전체적인 이해가 필요합니다. 여기서는 먼저 몇 가지 질문을 통해 AQS를 전체적인 관점에서 이해하고, AQS가 Java 동시성 전반에서 어느 계층에 위치하는지 살펴봅니다. 그래야 이후 AQS 소스 코드를 학습하면서 동기화기와 AQS의 관계를 더 잘 이해할 수 있습니다.

#### AQS의 역할은 무엇인가요?

AQS는 개발자가 동기화기를 구현할 때 겪는 복잡성 문제를 해결합니다. 다양한 동기화기를 구현하기 위한 범용 프레임워크를 제공하며, 예를 들어 **재진입 락**(`ReentrantLock`), **세마포어**(`Semaphore`), **카운트다운 래치**(`CountDownLatch`)가 있습니다. 하위 계층의 스레드 동기화 메커니즘을 캡슐화하여 복잡한 스레드 관리 로직을 감추므로, 개발자는 구체적인 동기화 로직에만 집중하면 됩니다.

간단히 말해 AQS는 추상 클래스로서 동기화기에 범용 **실행 프레임워크**를 제공합니다. **리소스 획득과 해제의 공통 흐름**을 정의하고, 구체적인 리소스 획득 로직은 각 동기화기가 템플릿 메서드를 재정의하여 구현합니다. 따라서 AQS는 동기화기의 **기반 "토대"**이고, 동기화기는 AQS를 기반으로 구현된 **구체적인 "애플리케이션"**이라고 볼 수 있습니다.

#### AQS는 왜 CLH 락 큐의 변형을 사용하나요?

CLH 락은 **스핀 락**을 기반으로 한 최적화 구현입니다.

먼저 스핀 락의 문제점을 짚어 보겠습니다. 스핀 락은 스레드가 하나의 원자 변수에 계속 `compareAndSet`(줄여서 `CAS`) 연산을 수행하면서 락 획득을 시도하는 방식입니다. 고동시성 상황에서는 여러 스레드가 같은 원자 변수를 동시에 경쟁하므로, 특정 스레드의 `CAS` 연산이 오랫동안 실패하기 쉽고 그 결과 **"기아(Starvation)" 문제**(일부 스레드가 영원히 락을 얻지 못할 수 있음)가 발생합니다.

CLH 락은 큐를 도입해 동시에 경쟁하는 스레드들을 조직화함으로써 스핀 락을 개선했습니다.

- 각 스레드는 하나의 노드로서 큐에 추가되며, 공유 변수를 직접 경쟁하는 대신 스핀하면서 앞 스레드 노드의 상태를 감시합니다.
- 스레드가 순서대로 줄을 서므로 공정성이 보장되어 "기아" 문제를 피할 수 있습니다.

AQS(AbstractQueuedSynchronizer)는 CLH 락을 기반으로 한 단계 더 최적화하여 내부적으로 **CLH 큐 변형**을 구성했습니다. 주요 개선점은 다음 두 가지입니다.

1. **스핀 + 블로킹**: CLH 락은 순수 스핀 방식으로 락이 해제되기를 기다리지만, 대량의 스핀 연산은 CPU 자원을 너무 많이 차지합니다. AQS는 **스핀 + 블로킹**의 혼합 메커니즘을 도입했습니다.
   - 스레드가 락 획득에 실패하면 먼저 짧게 스핀하며 락 획득을 시도합니다.
   - 그래도 실패하면 스레드는 블로킹 상태로 들어가 깨워지기를 기다리므로 CPU 낭비가 줄어듭니다.
2. **단방향 큐에서 양방향 큐로 변경**: CLH 락은 단방향 큐를 사용하므로 노드는 앞쪽(전임) 노드의 상태만 알 수 있고, 어떤 노드가 락을 해제할 때는 큐를 통해 뒤쪽 노드를 깨워야 합니다. AQS는 큐를 **양방향 큐**로 바꾸고 `next` 포인터를 추가했습니다. 그 덕분에 노드가 전임 노드뿐 아니라 후속 노드도 직접 깨울 수 있어 큐 연산이 단순해지고 깨우기 효율이 높아졌습니다.

#### AQS의 성능이 좋은 이유는 무엇인가요?

AQS 내부에서 `CAS` 연산을 많이 사용하기 때문입니다.

AQS는 내부적으로 큐를 통해 대기 중인 스레드 노드를 저장합니다. 큐는 공유 리소스이므로 멀티 스레드 환경에서는 큐에 대한 접근을 동기화해야 합니다.

AQS 내부에서는 `CAS` 연산으로 큐에 대한 동기화된 접근을 제어하며, `CAS` 연산은 주로 `큐 초기화`와 `스레드 노드 큐 삽입` 두 연산의 동시성 안전성을 제어하는 데 쓰입니다. `CAS`로 동시성 안전성을 제어하면 비교적 좋은 성능을 보장할 수 있지만, 동시에 **코드 복잡도**가 상당히 높아집니다.

#### AQS에서 Node 노드에 서로 다른 상태가 필요한 이유는 무엇인가요?

AQS의 `waitStatus`는 **상태 머신**과 비슷하게 동작합니다. 서로 다른 상태로 Node 노드의 서로 다른 의미를 나타내고, 연산에 따라 상태 간 전이를 제어합니다.

- 상태 `0`: 새 노드가 큐에 추가된 직후의 초기 상태는 `0`입니다.

- 상태 `SIGNAL`: 새 노드가 큐에 추가되면 새 노드의 전임 노드 상태가 `0`에서 `SIGNAL`로 갱신되며, 이는 전임 노드가 락을 해제한 뒤 새 노드를 깨워야 한다는 뜻입니다. `SIGNAL` 상태 노드의 후속 노드를 깨울 때는 `SIGNAL` 상태를 `0`으로 갱신합니다. 즉 `SIGNAL` 상태를 지우는 것으로 깨우기 동작이 이미 수행되었음을 나타냅니다.

- 상태 `CANCELLED`: 노드가 큐에서 락을 얻기 위해 대기하다가 어떤 이유로 실패하면 해당 노드의 상태가 `CANCELLED`로 바뀌며, 이는 락 획득을 취소했음을 나타냅니다. 이 상태의 노드는 비정상 노드로서 깨워질 수 없고 후속 노드를 깨울 수도 없습니다.

### AQS 핵심 사상

AQS의 핵심 사상은 다음과 같습니다. 요청한 공유 리소스가 비어 있으면 해당 리소스를 요청한 스레드를 유효한 작업 스레드로 설정하고 공유 리소스를 잠금 상태로 설정합니다. 요청한 공유 리소스가 이미 사용 중이라면 스레드를 블로킹하여 대기시키고, 깨워졌을 때 락을 할당하는 메커니즘이 필요합니다. AQS는 이 메커니즘을 **CLH 락**(Craig, Landin, and Hagersten locks)을 기반으로 더 최적화하여 구현했습니다.

**CLH 락**은 스핀 락을 개선한 것으로, 단일 연결 리스트 기반의 스핀 락입니다. 멀티 스레드 환경에서 락 획득을 요청한 스레드들을 단방향 큐로 구성하며, 각 대기 스레드는 스핀하면서 앞 스레드 노드의 상태에 접근합니다. 앞 노드가 락을 해제해야 현재 노드가 락을 얻을 수 있습니다. **CLH 락**의 큐 구조는 아래 그림과 같습니다.

![CLH 락에서 C는 큐에 들어가 꼬리 노드가 되고, C는 스핀하며 B의 상태를 읽습니다. A가 락을 해제할 때 이 변화를 직접 관찰하는 것은 B입니다](../../images/oss/github/javaguide/java/concurrent/clh-predecessor-spin.svg)

AQS에서 사용하는 **대기 큐**는 CLH 락 큐의 변형입니다(이하 CLH 변형 큐라고 부릅니다).

AQS의 CLH 변형 큐는 양방향 큐이며, 당장 락을 얻지 못하는 스레드가 이 큐에 추가됩니다. CLH 변형 큐와 원래의 CLH 락 큐의 차이는 크게 두 가지입니다.

- **스핀**에서 **스핀 + 블로킹**으로 최적화: 스핀 연산은 성능이 높지만 대량의 스핀은 CPU 자원을 많이 차지합니다. 그래서 CLH 변형 큐에서는 먼저 스핀으로 락 획득을 시도하고, 실패하면 블로킹 상태로 대기합니다.
- **단방향 큐**에서 **양방향 큐**로 최적화: CLH 변형 큐에서는 대기 중인 스레드를 블로킹하므로, 큐 앞쪽 스레드가 락을 해제하면 뒤쪽 스레드를 깨워야 합니다. 그래서 `next` 포인터가 추가되어 양방향 큐가 되었습니다.

AQS는 공유 리소스를 요청하는 각 스레드를 CLH 변형 큐의 노드(Node) 하나로 캡슐화하여 락 할당을 구현합니다. CLH 변형 큐에서 노드 하나는 스레드 하나를 나타내며, 스레드 참조(thread), 큐에서 현재 노드의 상태(waitStatus), 전임 노드(prev), 후속 노드(next)를 보관합니다.

AQS의 CLH 변형 큐 구조는 아래 그림과 같습니다.

![JDK 8의 AQS 동기화 큐는 prev로 전임 노드를, next로 후속 노드를 가리킵니다. 예시에서 B와 C는 모두 정지(park)된 상태이며, 전임 노드의 SIGNAL은 해제 시 후속 노드를 깨워야 함을 나타냅니다](./images/aqs/aqs-node-links.svg)

AQS의 핵심 데이터 구조인 CLH 락에 대한 자세한 해설은 [Java AQS 핵심 데이터 구조-CLH 락 - Qunar 기술 살롱(중국어 글)](https://mp.weixin.qq.com/s/jEx-4XhNGOFdCo4Nou5tqg) 글을 강력히 추천합니다.

AQS(`AbstractQueuedSynchronizer`)의 핵심 원리도는 다음과 같습니다.

![JDK 8의 ReentrantLock을 예로 들면, A가 락을 해제한 뒤 B를 깨웁니다. B는 다시 락 획득을 시도하고, 성공한 뒤에야 헤드 노드를 갱신하며, C는 계속 대기합니다](../../images/oss/github/javaguide/java/concurrent/aqs-retry-after-wakeup.svg)

AQS는 **int 멤버 변수 `state`로 동기화 상태를 나타내고**, 내장된 **FIFO 스레드 대기 큐**로 리소스를 획득하려는 스레드의 줄 세우기를 처리합니다.

`state` 변수는 `volatile`로 수식되어 현재 임계 자원의 획득 상황을 나타냅니다. 여기서 `volatile`의 역할은 가시성 보장만이 아닙니다. 더 중요한 것은 happens-before 규칙(volatile 변수의 쓰기 연산이 이후의 읽기 연산보다 먼저 발생함)을 통해 컴파일러와 프로세서의 명령어 재정렬을 막아 락 의미론의 정확성을 보장한다는 점입니다.

```java
// 공유 변수. volatile로 수식하여 스레드 가시성을 보장하고 명령어 재정렬을 방지한다
private volatile int state;
```

또한 상태 정보 `state`는 `protected` 타입의 `getState()`, `setState()`, `compareAndSetState()`로 조작할 수 있습니다. 이 메서드들은 모두 `final`로 수식되어 있어 하위 클래스에서 재정의할 수 없습니다.

```java
//동기화 상태의 현재 값을 반환
protected final int getState() {
     return state;
}
 // 동기화 상태의 값을 설정
protected final void setState(int newState) {
     state = newState;
}
//현재 동기화 상태의 값이 expect(기대값)와 같으면 원자적으로(CAS 연산) 동기화 상태 값을 주어진 값 update로 설정
protected final boolean compareAndSetState(int expect, int update) {
      return unsafe.compareAndSwapInt(this, stateOffset, expect, update);
}
```

[ReentrantLock](./reentrantlock.md)을 예로 들면, `state`는 같은 스레드가 이 락을 보유한 횟수를 나타내며 초기값은 0입니다. 스레드 A가 처음 락을 획득하는 데 성공하면 `state`는 1이 됩니다. A가 `lock()`을 다시 호출하면 재진입이며, `state`는 2로 늘어납니다. 이때 스레드 B가 `lock()`을 호출하면 획득에 실패하고 동기화 큐에 들어가 대기합니다.

![스레드 A가 재진입하면 state는 2가 되고, 연속으로 두 번 해제해야 0으로 내려가며, 그 뒤 스레드 B가 락을 획득합니다](./images/aqs/lock-hold-count.svg)

A가 처음 `unlock()`을 호출한 뒤에도 `state`는 여전히 1이므로 B는 아직 락을 얻지 못합니다. 두 번째 호출 후 `state`가 0으로 내려가면 A가 락을 완전히 해제한 것입니다. 그림에서 B는 깨워진 뒤 다시 락 획득을 시도하고, 성공하면 `state`가 1로 돌아오며 이때 보유자는 B입니다.

카운트다운 래치 `CountDownLatch`를 다시 예로 들면, `state`를 N으로 초기화하여 `countDown()`이 N번 호출되기를 기다린다는 뜻으로 사용할 수 있습니다. N은 이벤트 수 또는 카운트 횟수를 나타내며 스레드 수와 같을 필요는 없습니다. 같은 스레드가 `countDown()`을 여러 번 호출할 수도 있고 여러 스레드가 각각 호출할 수도 있습니다. `state`가 0이 되면 AQS는 `await()` 호출로 블로킹된 채 대기 큐에 있던 스레드들을 깨우고, 이 스레드들은 이어서 실행을 계속할 수 있습니다.

### Node 노드의 waitStatus 상태 의미

AQS의 `waitStatus`는 **상태 머신**과 비슷하게 동작합니다. 서로 다른 상태로 Node 노드의 서로 다른 의미를 나타내고, 연산에 따라 상태 간 전이를 제어합니다.

| Node 노드 상태 | 값  | 의미                                                                                                                                  |
| -------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `CANCELLED`    | 1   | 스레드가 락 획득을 취소했음을 나타냅니다. 스레드가 리소스를 기다리는 중 인터럽트되거나 대기 시간이 초과되면 이 상태로 갱신됩니다.     |
| `SIGNAL`       | -1  | 후속 노드를 현재 노드가 깨워야 함을 나타냅니다. 현재 스레드 노드가 락을 해제한 뒤 후속 노드를 깨워야 합니다.                           |
| `CONDITION`    | -2  | 노드가 Condition을 기다리고 있음을 나타냅니다. 다른 스레드가 Condition의 `signal()` 메서드를 호출하면 노드는 대기 큐에서 동기화 큐로 이동하여 리소스 획득을 기다립니다. |
| `PROPAGATE`    | -3  | 공유 모드에서 사용합니다. 공유 모드에서는 큐 안의 스레드가 깨워지지 못하는 상황이 생길 수 있어, 이를 해결하기 위해 `PROPAGATE` 상태를 도입했습니다. |
|                | 0   | 큐에 추가된 새 노드의 초기 상태입니다.                                                                                                |

AQS 소스 코드에서는 `waitStatus`를 판단할 때 `> 0`, `< 0` 비교를 자주 사용합니다.

`waitStatus > 0`이면 노드가 리소스 획득을 위한 대기를 이미 취소한 상태입니다.

`waitStatus < 0`이면 노드가 정상 상태이며, 대기를 취소하지 않았다는 뜻입니다.

이 중 `SIGNAL` 상태가 가장 중요하며, 노드 상태 전이와 그에 대응하는 동작은 다음과 같습니다.

| 상태 전이        | 대응 동작                                                                                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0`              | 새 노드가 큐에 들어갈 때의 초기 상태는 `0`입니다.                                                                                                                                 |
| `0 -> SIGNAL`    | 새 노드가 큐에 들어갈 때 그 전임 노드의 상태가 `0`에서 `SIGNAL`로 갱신됩니다. `SIGNAL` 상태는 해당 노드의 후속 노드를 깨워야 함을 나타냅니다.                                      |
| `SIGNAL -> 0`    | 후속 노드를 깨울 때 현재 노드의 상태를 지워야 합니다. 보통 `head` 노드에서 일어나며, 예를 들어 `head` 노드의 상태가 `SIGNAL`에서 `0`으로 갱신되면 `head` 노드의 후속 노드를 이미 깨웠음을 나타냅니다. |
| `0 -> PROPAGATE` | AQS 내부에 도입된 `PROPAGATE` 상태는 동시성 상황에서 발생할 수 있는, 스레드 노드를 깨우지 못하는 상황을 해결하기 위한 것입니다. (AQS 공유 모드 리소스 획득 소스 코드 분석에서 설명합니다)       |

### 사용자 정의 동기화기

AQS를 기반으로 사용자 정의 동기화기를 구현할 수 있으며, AQS는 5개의 템플릿 메서드(템플릿 메서드 패턴)를 제공합니다. 사용자 정의 동기화기를 만드는 일반적인 방법은 다음과 같습니다(템플릿 메서드 패턴의 대표적인 응용입니다).

1. 사용자 정의 동기화기가 `AbstractQueuedSynchronizer`를 상속합니다.
2. AQS가 노출한 템플릿 메서드를 재정의합니다.

**AQS는 템플릿 메서드 패턴을 사용하므로, 사용자 정의 동기화기를 만들 때 AQS가 제공하는 다음 훅(Hook) 메서드를 재정의해야 합니다.**

```java
//독점 방식. 리소스 획득을 시도하며, 성공하면 true, 실패하면 false를 반환한다.
protected boolean tryAcquire(int)
//독점 방식. 리소스 해제를 시도하며, 성공하면 true, 실패하면 false를 반환한다.
protected boolean tryRelease(int)
//공유 방식. 리소스 획득을 시도한다. 음수는 실패, 0은 성공했지만 남은 사용 가능 리소스가 없음, 양수는 성공했고 남은 리소스도 있음을 뜻한다.
protected int tryAcquireShared(int)
//공유 방식. 리소스 해제를 시도하며, 성공하면 true, 실패하면 false를 반환한다.
protected boolean tryReleaseShared(int)
//해당 스레드가 리소스를 독점 중인지 여부. condition을 사용할 때만 구현하면 된다.
protected boolean isHeldExclusively()
```

**훅 메서드란 무엇일까요?** 훅 메서드는 추상 클래스에 선언된 메서드로, 보통 `protected` 키워드로 수식합니다. 빈 메서드(하위 클래스가 구현)일 수도 있고 기본 구현이 있는 메서드일 수도 있습니다. 템플릿 디자인 패턴은 훅 메서드를 통해 고정된 단계의 구현을 제어합니다.

지면 관계상 여기서 템플릿 메서드 패턴을 자세히 소개하지는 않겠습니다. 잘 모르시는 분은 이 글을 참고하세요: [Java8로 개선한 템플릿 메서드 패턴, 정말 최고입니다!(중국어 글)](https://mp.weixin.qq.com/s/zpScSCktFpnSWHWIQem2jg).

위에서 언급한 훅 메서드 외에 AQS 클래스의 다른 메서드는 모두 `final`이므로 다른 클래스에서 재정의할 수 없습니다.

### AQS 리소스 공유 방식

AQS는 두 가지 리소스 공유 방식을 정의합니다. `Exclusive`(독점, 한 스레드만 실행할 수 있음. 예: `ReentrantLock`)와 `Share`(공유, 여러 스레드가 동시에 실행할 수 있음. 예: `Semaphore`/`CountDownLatch`)입니다.

일반적으로 사용자 정의 동기화기의 공유 방식은 독점이거나 공유 중 하나이며, `tryAcquire-tryRelease`, `tryAcquireShared-tryReleaseShared` 중 한 쌍만 구현하면 됩니다. 하지만 AQS는 `ReentrantReadWriteLock`처럼 사용자 정의 동기화기가 독점과 공유 두 방식을 모두 구현하는 것도 지원합니다.

### 독점 모드와 공유 모드 심층 비교

앞에서 AQS의 두 가지 리소스 공유 방식을 간단히 소개했습니다. 이제 여러 관점에서 독점 모드와 공유 모드를 체계적으로 비교하여 둘의 차이를 더 깊이 이해해 보겠습니다.

#### 특성 비교

| 비교 항목                | 독점 모드(Exclusive)                               | 공유 모드(Share)                                                                                                  |
| ------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **동시성 수준**          | 같은 시점에 한 스레드만 리소스를 획득할 수 있음    | 같은 시점에 여러 스레드가 동시에 리소스를 획득할 수 있음                                                          |
| **리소스 획득 진입점**   | `acquire(int arg)`                                 | `acquireShared(int arg)`                                                                                          |
| **리소스 해제 진입점**   | `release(int arg)`                                 | `releaseShared(int arg)`                                                                                          |
| **재정의할 템플릿 메서드** | `tryAcquire(int)` / `tryRelease(int)`            | `tryAcquireShared(int)` / `tryReleaseShared(int)`                                                                 |
| **tryXxx 반환값**        | `boolean`, `true`는 획득/해제 성공을 의미          | `int`(획득 시): 음수는 실패, 0은 성공했지만 남은 리소스 없음, 양수는 성공했고 남은 리소스 있음. `boolean`(해제 시) |
| **후속 노드 깨우기**     | 리소스를 해제할 때 후속 노드 하나를 깨움           | 리소스 획득에 성공한 뒤 남은 리소스가 있으면 계속해서 후속 노드를 깨움(전파 깨우기)                               |
| **Node 유형 표식**       | `Node.EXCLUSIVE`(`null`)                           | `Node.SHARED`(정적 `Node` 인스턴스)                                                                               |
| **대표 구현**            | `ReentrantLock`, `ReentrantReadWriteLock`의 쓰기 락 | `Semaphore`, `CountDownLatch`, `ReentrantReadWriteLock`의 읽기 락                                                 |

#### 동기화기별 `state`의 의미

AQS의 `state`는 범용 동기화 상태 변수이며, 동기화기마다 서로 다른 의미를 부여합니다.

| 동기화기                 | 모드        | `state`의 의미                                                                                        |
| ------------------------ | ----------- | ----------------------------------------------------------------------------------------------------- |
| `ReentrantLock`          | 독점        | 락의 재진입 횟수를 나타냅니다. `state == 0`은 락이 비어 있음, `state > 0`은 락이 점유 중이며 값이 재진입 횟수입니다 |
| `ReentrantReadWriteLock` | 독점 + 공유 | 상위 16비트는 읽기 락의 보유 수(공유), 하위 16비트는 쓰기 락의 재진입 횟수(독점)를 나타냅니다         |
| `Semaphore`              | 공유        | 사용 가능한 허가(permit)의 수를 나타냅니다. `acquire()`할 때마다 줄고 `release()`할 때마다 늘어납니다 |
| `CountDownLatch`         | 공유        | 기다려야 하는 카운트를 나타냅니다. `countDown()`할 때마다 1씩 줄고, 0이 되면 대기 중인 모든 스레드를 깨웁니다 |

아래 코드 예제로 독점 모드와 공유 모드의 사용상 차이를 직관적으로 느껴 보겠습니다.

```java
import java.util.concurrent.Semaphore;
import java.util.concurrent.locks.ReentrantLock;

public class ExclusiveVsSharedDemo {
    public static void main(String[] args) {
        // 독점 모드: 같은 시점에 1개의 스레드만 임계 영역에 진입할 수 있다
        ReentrantLock lock = new ReentrantLock();

        // 공유 모드: 같은 시점에 최대 3개의 스레드가 임계 영역에 진입할 수 있다
        Semaphore semaphore = new Semaphore(3);

        // 독점 모드 예제
        Runnable exclusiveTask = () -> {
            lock.lock();
            try {
                System.out.println(Thread.currentThread().getName()
                        + " 독점 락을 획득했습니다. 실행 중...");
                Thread.sleep(500);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } finally {
                lock.unlock();
            }
        };

        // 공유 모드 예제
        Runnable sharedTask = () -> {
            boolean acquired = false;
            try {
                semaphore.acquire();
                acquired = true;
                System.out.println(Thread.currentThread().getName()
                        + " 허가를 획득했습니다. 실행 중...");
                Thread.sleep(500);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } finally {
                if (acquired) {
                    semaphore.release();
                }
            }
        };

        System.out.println("=== 독점 모드(ReentrantLock)===");
        for (int i = 0; i < 5; i++) {
            new Thread(exclusiveTask, "독점 스레드-" + i).start();
        }

        try { Thread.sleep(3000); } catch (InterruptedException e) { }

        System.out.println("\n=== 공유 모드(Semaphore)===");
        for (int i = 0; i < 5; i++) {
            new Thread(sharedTask, "공유 스레드-" + i).start();
        }
    }
}
```

위 코드를 실행하면 다음을 관찰할 수 있습니다. 독점 모드에서는 같은 시점에 하나의 스레드만 실행되지만, 기본값인 비공정 `ReentrantLock`은 스레드가 시작된 순서나 대기한 순서대로 락을 얻는 것을 엄격하게 보장하지 않습니다. 공유 모드에서는 최대 3개의 스레드가 동시에 실행됩니다.

### AQS 리소스 획득 소스 코드 분석(독점 모드)

AQS에서 독점 모드로 리소스를 획득하는 진입 메서드는 `acquire()`이며 다음과 같습니다.

```JAVA
// AQS
public final void acquire(int arg) {
    if (!tryAcquire(arg) &&
        acquireQueued(addWaiter(Node.EXCLUSIVE), arg))
        selfInterrupt();
}
```

`acquire()`에서 스레드는 먼저 공유 리소스 획득을 시도합니다. 획득에 실패하면 스레드를 Node 노드로 캡슐화하여 AQS의 대기 큐에 추가합니다. 큐에 추가된 뒤에는 대기 큐의 스레드가 리소스 획득을 시도하게 하고, 스레드를 블로킹합니다. 이는 다음 세 메서드에 각각 대응합니다.

- `tryAcquire()`: 락 획득을 시도합니다(템플릿 메서드). `AQS`는 구체적인 구현을 제공하지 않으며 하위 클래스가 구현합니다.
- `addWaiter()`: 락 획득에 실패하면 현재 스레드를 Node 노드로 캡슐화하여 AQS의 CLH 변형 큐에 추가하고 락 획득을 기다리게 합니다.
- `acquireQueued()`: 스레드를 블로킹하고, `tryAcquire()` 메서드를 호출하여 큐 안의 스레드가 락 획득을 시도하게 합니다.

#### `tryAcquire()` 분석

AQS의 `tryAcquire()` 템플릿 메서드는 다음과 같습니다.

```JAVA
// AQS
protected boolean tryAcquire(int arg) {
    throw new UnsupportedOperationException();
}
```

`tryAcquire()` 메서드는 AQS가 제공하는 템플릿 메서드이며 기본 구현이 없습니다.

따라서 여기서는 `tryAcquire()` 메서드를 분석할 때 `ReentrantLock`의 비공정 락(독점 락)을 예로 들겠습니다. `ReentrantLock` 내부에서 구현한 `tryAcquire()`는 아래의 `nonfairTryAcquire()`를 호출합니다.

```JAVA
// ReentrantLock
final boolean nonfairTryAcquire(int acquires) {
    final Thread current = Thread.currentThread();
    // 1、AQS의 state 상태를 가져온다
    int c = getState();
    // 2、state가 0이면 락이 다른 스레드에 점유되지 않았음을 의미한다
    if (c == 0) {
        // 2.1、CAS로 state를 갱신한다
        if (compareAndSetState(0, acquires)) {
            // 2.2、CAS 갱신에 성공하면 락의 소유자를 현재 스레드로 설정한다
            setExclusiveOwnerThread(current);
            return true;
        }
    }
    // 3、현재 스레드가 락을 보유한 스레드와 같으면 「락 재진입」이 발생한 것이다
    else if (current == getExclusiveOwnerThread()) {
        int nextc = c + acquires;
        if (nextc < 0) // overflow
            throw new Error("Maximum lock count exceeded");
        // 3.1、락의 재진입 횟수를 1 증가시킨다
        setState(nextc);
        return true;
    }
    // 4、락이 다른 스레드에 점유되어 있으면 false를 반환하여 락 획득에 실패했음을 나타낸다
    return false;
}
```

`nonfairTryAcquire()` 메서드 내부에서는 두 가지 핵심 연산으로 리소스 획득을 완료합니다.

- `CAS`로 `state` 변수를 갱신합니다. `state == 0`은 리소스가 점유되지 않았음을 의미하고, `state > 0`은 리소스가 점유 중임을 의미하며 이때 `state`는 재진입 횟수를 나타냅니다.
- `setExclusiveOwnerThread()`로 리소스를 보유한 스레드를 설정합니다.

스레드가 `state` 변수를 갱신하는 데 성공했다면 리소스를 획득한 것이므로, 리소스를 보유한 스레드를 현재 스레드로 설정하면 됩니다.

#### `addWaiter()` 분석

`tryAcquire()` 메서드로 리소스 획득을 시도했다가 실패하면 `addWaiter()` 메서드를 호출해 현재 스레드를 Node 노드로 캡슐화하여 `AQS` 내부 큐에 추가합니다. `addWaite()` 코드는 다음과 같습니다.

```JAVA
// AQS
private Node addWaiter(Node mode) {
    // 1、현재 스레드를 Node 노드로 캡슐화한다.
    Node node = new Node(Thread.currentThread(), mode);
    Node pred = tail;
    // 2、pred ！= null이면 tail 노드가 이미 초기화되었다는 뜻이므로 Node 노드를 바로 큐에 추가하면 된다.
    if (pred != null) {
        node.prev = pred;
        // 2.1、CAS로 동시성 안전성을 제어한다.
        if (compareAndSetTail(pred, node)) {
            pred.next = node;
            return node;
        }
    }
    // 3、큐를 초기화하고 새로 생성한 Node 노드를 큐에 추가한다.
    enq(node);
    return node;
}
```

**노드 큐 삽입의 동시성 안전성:**

`addWaiter()` 메서드에서는 Node 노드를 **큐에 삽입**하는 연산을 수행합니다. 멀티 스레드 환경이므로 `CAS` 연산으로 동시성 안전성을 보장해야 합니다.

`CAS` 연산으로 `tail` 포인터가 새로 삽입된 Node 노드를 가리키도록 갱신하며, `CAS`는 오직 하나의 스레드만 `tail` 포인터를 수정하는 데 성공함을 보장합니다. 이를 통해 Node 노드가 큐에 삽입될 때의 동시성 안전성을 보장합니다.

**AQS 내부 큐의 초기화:**

`addWaiter()`를 실행할 때 `pred == null`, 즉 `tail` 포인터가 null이면 큐가 초기화되지 않았다는 뜻이므로 `enq()` 메서드를 호출해 큐를 초기화하고, 초기화된 큐에 `Node` 노드를 추가해야 합니다. 코드는 다음과 같습니다.

```JAVA
// AQS
private Node enq(final Node node) {
    for (;;) {
        Node t = tail;
        if (t == null) {
            // 1、CAS 연산으로 큐 초기화의 동시성 안전성을 보장한다
            if (compareAndSetHead(new Node()))
                tail = head;
        } else {
            // 2、addWaiter() 메서드의 노드 큐 삽입 연산과 동일하다
            node.prev = t;
            if (compareAndSetTail(t, node)) {
                t.next = node;
                return t;
            }
        }
    }
}
```

`enq()` 메서드에서 큐를 초기화하는데, 초기화 과정에서도 `CAS`로 동시성 안전성을 보장해야 합니다.

큐 초기화는 모두 두 단계로 이루어집니다. `head` 노드를 초기화하고, `tail`이 `head` 노드를 가리키게 합니다.

**초기화된 큐는 아래 그림과 같습니다.**

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/clh-queue-structure-init.png)

#### `acquireQueued()` 분석

읽기 편하도록 `AQS`의 `acquire()` 리소스 획득 코드를 다시 붙여 둡니다.

```JAVA
// AQS
public final void acquire(int arg) {
    if (!tryAcquire(arg) &&
        acquireQueued(addWaiter(Node.EXCLUSIVE), arg))
        selfInterrupt();
}
```

`acquire()` 메서드에서 `addWaiter()` 메서드로 `Node` 노드를 큐에 추가한 뒤에는 `acquireQueued()` 메서드를 호출합니다. 코드는 다음과 같습니다.

```JAVA
// AQS: 큐 안의 노드가 락 획득을 시도하게 하고, 스레드를 블로킹한다.
final boolean acquireQueued(final Node node, int arg) {
    boolean failed = true;
    try {
        boolean interrupted = false;
        for (;;) {
            // 1、락 획득을 시도한다.
            final Node p = node.predecessor();
            if (p == head && tryAcquire(arg)) {
                setHead(node);
                p.next = null; // help GC
                failed = false;
                return interrupted;
            }
            // 2、스레드를 블로킹할 수 있는지 판단하고, 가능하면 현재 스레드를 블로킹한다.
            if (shouldParkAfterFailedAcquire(p, node) &&
                parkAndCheckInterrupt())
                interrupted = true;
        }
    } finally {
        // 3、락 획득에 실패하면 락 획득을 취소하고 노드 상태를 CANCELLED로 갱신한다.
        if (failed)
            cancelAcquire(node);
    }
}
```

`acquireQueued()` 메서드는 주로 두 가지 일을 합니다.

- **리소스 획득 시도:** 현재 스레드가 큐에 추가된 뒤 전임 노드가 `head` 노드라면 현재 스레드가 큐에서 가장 먼저 기다리는 노드라는 뜻이므로, `tryAcquire()`를 호출해 리소스 획득을 시도합니다.

- **현재 스레드 블로킹**: 리소스 획득 시도에 실패하면 현재 스레드를 블로킹하고, 깨워진 뒤에 리소스를 획득해야 합니다.

**1、리소스 획득 시도**

`acquireQueued()` 메서드에서 리소스 획득을 시도하는 데는 모두 2가지 조건이 있습니다.

- `p == head`: 현재 노드의 전임 노드가 `head` 노드임을 나타냅니다. 이때 현재 노드는 AQS 큐에서 첫 번째로 기다리는 노드입니다.
- `tryAcquire(arg) == true`: 현재 스레드가 리소스 획득에 성공했음을 나타냅니다.

리소스 획득에 성공하면 현재 스레드의 노드를 **대기 큐에서 제거**해야 합니다. 제거 방법은 현재 대기하던 스레드 노드를 `head` 노드로 설정하는 것입니다(`head` 노드는 가상 노드이며 리소스를 얻기 위한 줄 서기에 참여하지 않습니다).

**2、현재 스레드 블로킹**

`AQS`에서 현재 노드를 깨우는 일은 이전 노드에 의존합니다. 이전 노드가 락 획득을 취소하면 상태가 `CANCELLED`로 바뀌는데, `CANCELLED` 상태의 노드는 락을 얻지 못했으므로 락 해제 동작으로 현재 노드를 깨울 수도 없습니다. 따라서 현재 스레드를 블로킹하기 전에 `CANCELLED` 상태의 노드를 건너뛰어야 합니다.

`shouldParkAfterFailedAcquire()` 메서드로 현재 스레드 노드를 블로킹해도 되는지 판단하며, 코드는 다음과 같습니다.

```JAVA
// AQS: 현재 스레드 노드를 블로킹해도 되는지 판단한다.
private static boolean shouldParkAfterFailedAcquire(Node pred, Node node) {
    int ws = pred.waitStatus;
    // 1、전임 노드 상태가 정상이면 바로 true를 반환하면 된다.
    if (ws == Node.SIGNAL)
        return true;
    // 2、ws > 0이면 전임 노드 상태가 비정상, 즉 CANCELLED 상태이므로 비정상 상태의 노드를 건너뛰어야 한다.
    if (ws > 0) {
        do {
            node.prev = pred = pred.prev;
        } while (pred.waitStatus > 0);
        pred.next = node;
    } else {
        // 3、전임 노드의 상태가 SIGNAL도 CANCELLED도 아니면 상태를 SIGNAL로 설정한다.
        compareAndSetWaitStatus(pred, ws, Node.SIGNAL);
    }
    return false;
}
```

`shouldParkAfterFailedAcquire()` 메서드의 판단 로직은 다음과 같습니다.

- 전임 노드의 상태가 `SIGNAL`이면 현재 스레드를 블로킹해도 됩니다.
- 전임 노드의 상태가 `CANCELLED`이면 `CANCELLED` 상태의 노드를 건너뛰어야 합니다.
- 전임 노드의 상태가 `SIGNAL`도 `CANCELLED`도 아니면, 전임 노드가 정상적으로 리소스를 기다리는 상태라는 뜻이므로 전임 노드의 상태를 `SIGNAL`로 설정하여 해당 전임 노드가 후속 노드를 깨워야 함을 나타냅니다.

현재 스레드를 블로킹해도 된다고 판단되면 `parkAndCheckInterrupt()` 메서드를 호출해 현재 스레드를 블로킹합니다. 내부적으로 `LockSupport`를 사용해 블로킹을 구현합니다. `LockSupoprt`는 내부적으로 `Unsafe` 클래스를 기반으로 스레드를 블로킹하며, 코드는 다음과 같습니다.

```JAVA
// AQS
private final boolean parkAndCheckInterrupt() {
    // 1、스레드가 여기서 블로킹된다
    LockSupport.park(this);
    // 2、스레드가 깨워진 뒤 스레드의 인터럽트 상태를 반환한다
    return Thread.interrupted();
}
```

**스레드가 깨워진 뒤 왜 스레드의 인터럽트 상태를 반환할까요?**

`parkAndCheckInterrupt()` 메서드에서 `LockSupport.park(this)`가 실행되면 스레드가 블로킹되며, 코드는 다음과 같습니다.

```JAVA
// AQS
private final boolean parkAndCheckInterrupt() {
    LockSupport.park(this);
    // 스레드가 깨워진 뒤에는 스레드의 인터럽트 상태를 반환해야 한다
    return Thread.interrupted();
}
```

스레드가 깨워진 뒤 `Thread.interrupted()`를 실행해 스레드의 인터럽트 상태를 반환해야 하는데, 왜 그럴까요?

이는 스레드의 인터럽트 협력 메커니즘과 관련이 있습니다. 스레드가 깨워졌을 때 인터럽트 때문에 깨어난 것인지 `LockSupport.unpark()` 때문에 깨어난 것인지 확실하지 않으므로, 스레드의 인터럽트 상태로 판단해야 합니다.

**`acquire()` 메서드에서 왜 `selfInterrupt()`를 호출해야 할까요?**

`acquire()` 메서드 코드는 다음과 같습니다.

```JAVA
// AQS
public final void acquire(int arg) {
    if (!tryAcquire(arg) &&
        acquireQueued(addWaiter(Node.EXCLUSIVE), arg))
        selfInterrupt();
}
```

`acquire()` 메서드에서 `if` 문의 조건이 `true`를 반환하면 `selfInterrupt()`를 호출하는데, 이 메서드는 현재 스레드를 인터럽트합니다. 왜 현재 스레드를 인터럽트해야 할까요?

`if` 판단이 `true`가 되려면 `tryAcquire()`가 `false`를 반환하고 `acquireQueued()`가 `true`를 반환해야 합니다.

여기서 `acquireQueued()` 메서드가 반환하는 것은 스레드가 깨워진 뒤의 **인터럽트 상태**이며, `Thread.interrupted()`를 실행해 반환합니다. 이 메서드는 인터럽트 상태를 반환하면서 동시에 스레드의 인터럽트 상태를 지웁니다.

따라서 `if` 판단이 `true`라면 스레드의 인터럽트 상태가 `true`였다는 뜻인데, `Thread.interrupted()`를 호출한 뒤 스레드의 인터럽트 상태는 `false`로 지워졌으므로, `selfInterrupt()`를 다시 실행해 스레드의 인터럽트 상태를 재설정해야 합니다.

### AQS 리소스 해제 소스 코드 분석(독점 모드)

AQS에서 독점 모드로 리소스를 해제하는 진입 메서드는 `release()`이며 코드는 다음과 같습니다.

```JAVA
// AQS

public final boolean release(int arg) {
    // 1、락 해제를 시도한다
    if (tryRelease(arg)) {
        Node h = head;
        // 2、후속 노드를 깨운다
        if (h != null && h.waitStatus != 0)
            unparkSuccessor(h);
        return true;
    }
    return false;
}
```

`release()` 메서드는 주로 락 해제 시도와 후속 노드 깨우기라는 두 가지 일을 합니다. 각각에 대응하는 메서드는 다음과 같습니다.

**1、락 해제 시도**

`tryRelease()` 메서드로 락 해제를 시도합니다. 이 메서드는 템플릿 메서드로서 사용자 정의 동기화기가 구현하므로, 여기서도 `ReentrantLock`을 예로 들어 설명합니다.

`ReentrantLock`에 구현된 `tryRelease()` 메서드는 다음과 같습니다.

```JAVA
// ReentrantLock
protected final boolean tryRelease(int releases) {
    int c = getState() - releases;
    // 1、락을 보유한 스레드가 현재 스레드인지 확인한다
    if (Thread.currentThread() != getExclusiveOwnerThread())
        throw new IllegalMonitorStateException();
    boolean free = false;
    // 2、state가 0이면 현재 스레드에 남은 재진입 횟수가 없다는 뜻이다. 따라서 free를 true로 갱신하여 이 스레드가 락을 해제함을 나타낸다.
    if (c == 0) {
        free = true;
        // 3、리소스를 보유한 스레드를 null로 갱신한다
        setExclusiveOwnerThread(null);
    }
    // 4、state 값을 갱신한다
    setState(c);
    return free;
}
```

`tryRelease()` 메서드에서는 먼저 락을 해제한 뒤의 `state` 값을 계산하고, `state` 값이 0인지 확인합니다.

- `state == 0`이면 해당 스레드에 남은 재진입 횟수가 없다는 뜻이므로 `free = true`로 갱신하고 리소스를 보유한 스레드를 null로 바꿔, 이 스레드가 락을 완전히 해제했음을 나타냅니다.
- `state != 0`이면 해당 스레드에 아직 재진입 횟수가 남아 있다는 뜻이므로 `free` 값을 갱신하지 않으며, `free`가 `false`이면 이 스레드가 락을 완전히 해제하지 않았음을 나타냅니다.

이후 `state` 값을 갱신하고 `free` 값을 반환하며, `free` 값은 스레드가 락을 완전히 해제했는지를 나타냅니다.

**2、후속 노드 깨우기**

`tryRelease()`가 `true`를 반환하면 스레드에 남은 재진입 횟수가 없고 락이 완전히 해제되었다는 뜻이므로 후속 노드를 깨워야 합니다.

후속 노드를 깨우기 전에 깨워도 되는지 판단해야 하며, 판단 조건은 `h != null && h.waitStatus != 0`입니다. 왜 이렇게 판단하는지 설명하면 다음과 같습니다.

- `h == null`: `head` 노드가 아직 초기화되지 않았다는 뜻, 즉 AQS의 큐가 초기화되지 않았다는 뜻이므로 큐 안의 스레드 노드를 깨울 수 없습니다.
- `h != null && h.waitStatus == 0`: 헤드 노드가 막 초기화를 마쳤고(노드의 초기 상태는 0) 후속 노드 스레드가 아직 큐에 삽입되지 못했다는 뜻이므로 후속 노드를 깨울 필요가 없습니다. (후속 노드가 큐에 삽입되면 전임 노드의 상태를 `SIGNAL`로 바꿔 후속 노드를 깨워야 함을 나타냅니다)
- `h != null && h.waitStatus != 0`: 이때 `waitStatus`는 0보다 클 수도, 작을 수도 있습니다. `> 0`은 노드가 리소스 획득 대기를 이미 취소했음을, `< 0`은 노드가 정상적으로 대기 중임을 나타냅니다.

이어서 `unparkSuccessor()` 메서드로 들어가 후속 노드를 어떻게 깨우는지 살펴보겠습니다.

```JAVA
// AQS: 여기서 입력 인자 node는 큐의 헤드 노드(가상 헤드 노드)이다
private void unparkSuccessor(Node node) {
    int ws = node.waitStatus;
    // 1、이후의 깨우기를 준비하기 위해 헤드 노드의 상태를 지운다.
    if (ws < 0)
        compareAndSetWaitStatus(node, ws, 0);

    Node s = node.next;
    // 2、후속 노드가 비정상이면 tail에서 앞으로 순회하며 정상 상태의 노드를 찾아 깨워야 한다.
    if (s == null || s.waitStatus > 0) {
        s = null;
        for (Node t = tail; t != null && t != node; t = t.prev)
            if (t.waitStatus <= 0)
                s = t;
    }
    if (s != null)
        // 3、후속 노드를 깨운다
        LockSupport.unpark(s.thread);
}
```

`unparkSuccessor()`에서 헤드 노드의 상태가 `< 0`이면(정상적인 경우 후속 노드가 있는 한 헤드 노드의 상태는 `SIGNAL`, 즉 -1이어야 합니다) 후속 노드를 깨워야 한다는 뜻입니다. 그래서 헤드 노드의 상태 표식을 미리 지워 상태를 0으로 바꾸며, 이는 후속 노드를 깨우는 동작을 이미 수행했음을 나타냅니다.

`s == null`이거나 `s.waitStatus > 0`이면 후속 노드가 비정상이라는 뜻입니다. 이때는 비정상 노드를 깨울 수 없으므로 정상 상태의 노드를 찾아 깨워야 합니다.

따라서 `tail` 포인터에서 앞으로 순회하며 처음으로 상태가 정상(`waitStatus <= 0`)인 노드를 찾아 깨웁니다.

**정상 상태의 노드를 찾을 때 왜 `head` 포인터에서 뒤로 순회하지 않고 `tail` 포인터에서 앞으로 순회할까요?**

순회 방향은 **노드의 큐 삽입 연산**과 관련이 있습니다. 큐 삽입 메서드는 다음과 같습니다.

```JAVA
// AQS: 노드 큐 삽입 메서드
private Node addWaiter(Node mode) {
    Node node = new Node(Thread.currentThread(), mode);
    Node pred = tail;
    if (pred != null) {
        // 1、먼저 prev 포인터를 수정한다.
        node.prev = pred;
        if (compareAndSetTail(pred, node)) {
            // 2、그다음 next 포인터를 수정한다.
            pred.next = node;
            return node;
        }
    }
    enq(node);
    return node;
}
```

`addWaiter()` 메서드에서 `node` 노드를 큐에 삽입하려면 `node.prev`와 `pred.next` 두 포인터를 수정해야 하는데, 이 두 연산은 **원자 연산**이 아닙니다. `node.prev` 포인터를 먼저 수정한 뒤에 `pred.next` 포인터를 수정합니다.

극단적인 경우 `head` 노드의 다음 노드 상태가 `CANCELLED`이고, 새로 큐에 삽입된 노드는 `node.prev` 포인터만 갱신되었을 뿐 아직 `pred.next` 포인터가 갱신되지 않은 상황이 생길 수 있습니다. 아래 그림과 같습니다.

![](../../images/oss/github/javaguide/java/concurrent/aqs-addWaiter.png)

이 경우 `head` 포인터에서 뒤로 순회하면 새로 삽입된 노드를 찾을 수 없으므로, `tail` 포인터에서 앞으로 순회해야 새로 삽입된 노드를 찾을 수 있습니다.

### AQS 동작 원리 그림으로 보기(독점 모드)

여기까지 AQS에서 독점 모드로 리소스를 획득하고 해제하는 소스 코드 설명을 마쳤습니다. AQS의 동작 원리와 노드 상태 변화를 더 명확히 이해할 수 있도록, 이제 그림을 통해 AQS 전체의 동작 원리를 살펴보겠습니다.

AQS는 하위 계층의 동기화 도구라서 리소스를 획득하고 해제하는 메서드에 구체적인 구현이 없으므로, 여기서는 `ReentrantLock`을 기반으로 그림을 그려 설명합니다.

총 3개의 스레드 `T1`, `T2`, `T3`가 락 획득을 시도한다고 가정합니다.

먼저 스레드 `T1`이 락을 획득하고, 스레드 `T2`는 줄을 서서 락 획득을 기다린다고 가정합니다. 스레드 `T2`가 큐에 들어가기 전에 AQS 내부 큐를 초기화해야 합니다. `head` 노드는 초기화 후 상태가 `0`입니다. AQS 내부가 초기화된 뒤의 큐는 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/aqs-acquire-and-release-process.png)

이때 스레드 `T2`가 락 획득을 시도합니다. 스레드 `T1`이 락을 보유하고 있으므로 스레드 `T2`는 큐에 들어가 락 획득을 기다립니다. 동시에 전임 노드(`head` 노드)의 상태를 `0`에서 `SIGNAL`로 갱신하여 `head` 노드의 후속 노드를 깨워야 함을 나타냅니다. 이때 AQS 내부 큐는 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/aqs-acquire-and-release-process-2.png)

이때 스레드 `T3`가 락 획득을 시도합니다. 스레드 `T1`이 락을 보유하고 있으므로 스레드 `T3`는 큐에 들어가 락 획득을 기다립니다. 동시에 전임 노드(스레드 `T2` 노드)의 상태를 `0`에서 `SIGNAL`로 갱신하여 스레드 `T2` 노드가 후속 노드를 깨워야 함을 나타냅니다. 이때 AQS 내부 큐는 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/aqs-acquire-and-release-process-3.png)

이때 스레드 `T1`이 락을 해제하면 후속 노드 `T2`를 깨웁니다. 스레드 `T2`는 깨어난 뒤 락을 획득하고 대기 큐에서 빠져나옵니다.

여기서 스레드 `T2` 노드가 대기 큐에서 빠져나온다는 것은 큐에서 직접 제거된다는 뜻이 아니라, 스레드 `T2` 노드가 새로운 `head` 노드가 되어 리소스 획득 대기에서 벗어난다는 뜻입니다. 이때 AQS 내부 큐는 다음과 같습니다.

![](../../images/oss/github/javaguide/java/concurrent/aqs-acquire-and-release-process-4.png)

이때 스레드 `T2`가 락을 해제하면 후속 노드 `T3`를 깨웁니다. 스레드 `T3`가 락을 획득한 뒤에도 마찬가지로 대기 큐에서 빠져나오며, 즉 스레드 `T3` 노드가 `head` 노드가 되어 리소스 획득 대기에서 벗어납니다. 이때 AQS 내부 큐는 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/aqs-acquire-and-release-process-5.png)

### AQS 리소스 획득 소스 코드 분석(공유 모드)

AQS에서 공유 모드로 리소스를 획득하는 진입 메서드는 `acquireShared()`이며 다음과 같습니다.

```JAVA
// AQS

public final void acquireShared(int arg) {
    if (tryAcquireShared(arg) < 0)
        doAcquireShared(arg);
}
```

`acquireShared()` 메서드에서는 먼저 공유 락 획득을 시도하고, 실패하면 현재 스레드를 큐에 추가해 블로킹한 뒤 깨워지면 다시 공유 락 획득을 시도합니다. 이는 `tryAcquireShared()`와 `doAcquireShared()` 두 메서드에 각각 대응합니다.

이 중 `tryAcquireShared()` 메서드는 AQS가 제공하는 템플릿 메서드로, 구체적인 로직은 동기화기가 구현합니다. 따라서 여기서는 `Semaphore`를 예로 들어 공유 모드에서 리소스를 어떻게 획득하는지 분석합니다.

#### `tryAcquireShared()` 분석

`Semaphore`는 공정 락과 비공정 락을 모두 구현하고 있으며, 여기서는 비공정 락을 예로 들어 `tryAcquireShared()` 소스 코드를 분석합니다.

`Semaphore`에서 재정의한 `tryAcquireShared()` 메서드는 아래의 `nonfairTryAcquireShared()` 메서드를 호출합니다.

```JAVA
// Semaphore가 AQS의 템플릿 메서드를 재정의한 것
protected int tryAcquireShared(int acquires) {
    return nonfairTryAcquireShared(acquires);
}

// Semaphore
final int nonfairTryAcquireShared(int acquires) {
    for (;;) {
        // 1、사용 가능한 리소스 수를 가져온다.
        int available = getState();
        // 2、남은 리소스 수를 계산한다.
        int remaining = available - acquires;
        // 3、남은 리소스 수 < 0이면 리소스가 부족하다는 뜻이므로 바로 반환한다. CAS로 state 갱신에 성공하면 현재 스레드가 공유 리소스를 획득한 것이므로 바로 반환한다.
        if (remaining < 0 ||
            compareAndSetState(available, remaining))
            return remaining;
    }
}
```

공유 모드에서 AQS의 `state` 값은 공유 리소스의 수를 나타냅니다.

`nonfairTryAcquireShared()` 메서드는 무한 루프 안에서 계속 리소스 획득을 시도하며, 「남은 리소스 수가 부족」하거나 「현재 스레드가 리소스를 성공적으로 획득」하면 루프를 빠져나옵니다. 메서드는 **남은 리소스 수**를 반환하며, 반환값에 따라 3가지 경우로 나뉩니다.

- **남은 리소스 수 > 0**: 리소스를 성공적으로 획득했고 이후의 스레드도 리소스를 획득할 수 있음을 나타냅니다.
- **남은 리소스 수 = 0**: 리소스를 성공적으로 획득했지만 이후의 스레드는 리소스를 획득할 수 없음을 나타냅니다.
- **남은 리소스 수 < 0**: 리소스 획득에 실패했음을 나타냅니다.

#### `doAcquireShared()` 분석

읽기 편하도록 리소스 획득의 진입 메서드 `acquireShared()`를 다시 붙여 둡니다.

```JAVA
// AQS
public final void acquireShared(int arg) {
    if (tryAcquireShared(arg) < 0)
        doAcquireShared(arg);
}
```

`acquireShared()` 메서드에서는 먼저 `tryAcquireShared()`로 리소스 획득을 시도합니다.

메서드의 반환값이 `< 0`, 즉 남은 리소스 수가 0보다 작으면 현재 스레드가 리소스 획득에 실패했다는 뜻입니다. 따라서 `doAcquireShared()` 메서드로 들어가 현재 스레드를 AQS 큐에 추가해 대기시킵니다. 코드는 다음과 같습니다.

```JAVA
// AQS
private void doAcquireShared(int arg) {
    // 1、현재 스레드를 큐에 추가해 대기시킨다.
    final Node node = addWaiter(Node.SHARED);
    boolean failed = true;
    try {
        boolean interrupted = false;
        for (;;) {
            final Node p = node.predecessor();
            if (p == head) {
                // 2、현재 스레드가 대기 큐의 첫 번째 노드이면 리소스 획득을 시도한다.
                int r = tryAcquireShared(arg);
                if (r >= 0) {
					// 3、현재 스레드 노드를 대기 큐에서 빼내고 후속 스레드 노드를 깨운다.
                    setHeadAndPropagate(node, r);
                    p.next = null; // help GC
                    if (interrupted)
                        selfInterrupt();
                    failed = false;
                    return;
                }
            }
            if (shouldParkAfterFailedAcquire(p, node) &&
                parkAndCheckInterrupt())
                interrupted = true;
        }
    } finally {
        // 3、리소스 획득에 실패하면 리소스 획득을 취소하고 노드 상태를 CANCELLED로 갱신한다.
        if (failed)
            cancelAcquire(node);
    }
}
```

현재 스레드는 이미 리소스 획득을 시도했다가 실패했으므로, `doAcquireShared()` 메서드에서는 현재 스레드를 Node 노드로 캡슐화해 큐에 추가하고 대기시켜야 합니다.

**공유 모드**로 리소스를 획득하는 것과 **독점 모드**로 리소스를 획득하는 것의 가장 큰 차이는, 공유 모드에서는 리소스 수가 1보다 클 수 있다는 점, 즉 여러 스레드가 동시에 리소스를 보유할 수 있다는 점입니다.

따라서 공유 모드에서는 스레드가 깨워져 리소스를 획득한 뒤 남은 리소스가 있으면 뒤쪽 스레드를 깨워 리소스 획득을 시도하게 합니다. 이에 대응하는 `setHeadAndPropagate()` 메서드는 다음과 같습니다.

```JAVA
// AQS
private void setHeadAndPropagate(Node node, int propagate) {
    Node h = head;
    // 1、현재 스레드 노드를 대기 큐에서 빼낸다.
    setHead(node);
	// 2、후속 대기 노드를 깨운다.
    if (propagate > 0 || h == null || h.waitStatus < 0 ||
        (h = head) == null || h.waitStatus < 0) {
        Node s = node.next;
        if (s == null || s.isShared())
            doReleaseShared();
    }
}
```

`setHeadAndPropagate()` 메서드에서 후속 노드를 깨우려면 일정한 조건을 만족해야 하며, 주로 다음 2가지 조건입니다.

- `propagate > 0`: `propagate`는 리소스를 획득한 뒤 남은 리소스 수를 나타내며, `> 0`이면 후속 스레드를 깨워 리소스를 획득하게 할 수 있습니다.
- `h.waitStatus < 0`: 여기서 `h` 노드는 `setHead()`를 실행하기 전의 `head` 노드입니다. `head.waitStatus`를 판단할 때 `< 0`을 사용하는 것은 주로 `head` 노드의 상태가 `SIGNAL` 또는 `PROPAGATE`임을 확인하기 위해서입니다. `head` 노드가 `SIGNAL`이면 후속 노드를 깨울 수 있고, `head` 노드 상태가 `PROPAGATE`여도 후속 노드를 깨울 수 있습니다(동시성 상황에서 발생하는 문제를 해결하기 위한 것이며, 뒤에서 자세히 설명합니다).

코드에서 **후속 대기 노드를 깨우는** `if` 판단은 조금 복잡하므로, 왜 이렇게 작성했는지 설명하겠습니다.

```JAVA
if (propagate > 0 || h == null || h.waitStatus < 0 ||
    (h = head) == null || h.waitStatus < 0)
```

- `h == null || h.waitStatus < 0`: `h == null`은 널 포인터 예외를 방지하기 위한 것입니다. 정상적인 경우 h는 `null`이 아닙니다. 여기까지 실행되기 전에 현재 노드가 이미 큐에 추가되었으므로 큐가 아직 초기화되지 않았을 리 없기 때문입니다.

  `h.waitStatus < 0`은 주로 `head` 노드의 상태가 `SIGNAL` 또는 `PROPAGATE`인지 판단하는 것이며, `< 0`으로 직접 판단하는 것이 편리합니다.

- `(h = head) == null || h.waitStatus < 0`: 여기까지 왔다면 앞서 판단한 `h.waitStatus < 0`이 거짓이었다는 뜻이고, 동시성 상황이 존재한다는 뜻입니다.

  동시에 다른 스레드가 후속 노드를 깨우면서 `head` 노드의 값을 `SIGNAL`에서 `0`으로 이미 수정했습니다. 그래서 여기서는 새로운 `head` 노드를 다시 가져오며, 이번에 가져오는 `head` 노드는 `setHead()`로 설정한 현재 스레드 노드이고, 그 뒤에 `waitStatus` 상태를 다시 판단합니다.

`if` 조건 판단을 통과하면 `doReleaseShared()` 메서드로 가서 후속 대기 노드를 깨웁니다. 코드는 다음과 같습니다.

```JAVA
private void doReleaseShared() {
    for (;;) {
        Node h = head;
        // 1、큐에 대기 중인 스레드 노드가 최소 하나는 있어야 한다.
        if (h != null && h != tail) {
            int ws = h.waitStatus;
            // 2、head 노드의 상태가 SIGNAL이면 후속 노드를 깨울 수 있다.
            if (ws == Node.SIGNAL) {
                // 2.1 head 노드의 SIGNAL 상태를 지우고 0으로 갱신한다. 해당 노드의 후속 노드를 이미 깨웠음을 나타낸다.
                if (!compareAndSetWaitStatus(h, Node.SIGNAL, 0))
                    continue;
                // 2.2 후속 노드를 깨운다
                unparkSuccessor(h);
            }
            // 3、head 노드의 상태가 0이면 PROPAGATE로 갱신한다. 동시성 상황에서 존재하는 문제를 해결하기 위한 것이며, 이어서 자세히 설명한다.
            else if (ws == 0 &&
                     !compareAndSetWaitStatus(h, 0, Node.PROPAGATE))
                continue;
        }
        if (h == head)
            break;
    }
}
```

`doReleaseShared()` 메서드에서는 `head` 노드의 `waitStatus` 상태를 판단해 이후 동작을 결정하며, 두 가지 경우가 있습니다.

- `head` 노드의 상태가 `SIGNAL`: `head` 노드에 깨워야 할 후속 노드가 있다는 뜻이므로, `CAS` 연산으로 `head` 노드의 `SIGNAL` 상태를 `0`으로 갱신합니다. `SIGNAL` 상태를 지우는 것으로 `head` 노드의 후속 노드를 깨우는 동작을 이미 수행했음을 나타냅니다.
- `head` 노드의 상태가 `0`: 동시성 상황이 존재한다는 뜻이므로, 동시성 환경에서도 스레드를 정상적으로 깨울 수 있도록 `0`을 `PROPAGATE`로 수정해야 합니다.

#### 왜 `PROPAGATE` 상태가 필요할까요?

`doReleaseShared()`로 리소스를 해제할 때 3번째 단계는 이해하기 쉽지 않습니다. 즉 `head` 노드의 상태가 `0`이면 `head` 노드의 상태를 `0`에서 `PROPAGATE`로 갱신하는 부분입니다.

AQS에서 Node 노드의 `PROPAGATE`는 동시성 상황에서 스레드 노드를 깨우지 못하는 문제를 처리하기 위한 것입니다. `PROPAGATE`는 `doReleaseShared()` 메서드에서 단 한 번만 사용됩니다.

**이제 사례를 통해 왜 `PROPAGATE` 상태가 필요한지 분석해 보겠습니다.**

공유 모드에서 스레드가 리소스를 획득하고 해제하는 메서드 호출 체인은 다음과 같습니다.

- 스레드가 리소스를 획득하는 메서드 호출 체인: `acquireShared() -> tryAcquireShared() -> 스레드 블로킹 후 깨우기 대기 -> tryAcquireShared() -> setHeadAndPropagate() -> if (남은 리소스 수 > 0) || (head.waitStatus < 0)이면 후속 노드를 깨움`.

- 스레드가 리소스를 해제하는 메서드 호출 체인: `releaseShared() -> tryReleaseShared() -> doReleaseShared()`.

**리소스를 해제할 때 `head` 노드의 상태를 `0`에서 `PROPAGATE`로 바꾸지 않는다면:**

총 4개의 스레드가 공유 모드로 리소스 획득을 시도하고, 리소스는 총 2개라고 가정합니다. 처음에 `T3`와 `T4` 스레드가 리소스를 획득했고 `T1`과 `T2` 스레드는 획득하지 못해 큐에서 줄을 서 기다립니다.

- 시점 1에서 스레드 `T1`과 `T2`는 대기 큐에 있고 `T3`와 `T4`가 리소스를 보유하고 있습니다. 이때 대기 큐 안의 노드와 해당 상태는 다음과 같습니다(괄호 안은 노드의 `waitStatus` 상태).

  `head(-1) -> T1(-1) -> T2(0)`.

- 시점 2에서 스레드 `T3`가 리소스를 해제하며, `doReleaseShared()` 메서드로 `head` 노드의 상태를 `SIGNAL`에서 `0`으로 갱신하고 스레드 `T1`을 깨운 뒤 스레드 `T3`는 종료됩니다.

  스레드 `T1`은 깨어난 뒤 `tryAcquireShared()`로 리소스를 획득했지만, 아직 `setHeadAndPropagate()`를 실행해 자신을 `head` 노드로 설정하지는 못했습니다. 이때 대기 큐 안의 노드 상태는 다음과 같습니다.

  `head(0) -> T1(-1) -> T2(0)`.

- 시점 3에서 스레드 `T4`가 리소스를 해제합니다. 이때 `head` 노드의 상태가 `0`이므로, `doReleaseShared()`에서 `ws == 0`일 때 아무것도 하지 않으면(즉 `PROPAGATE` 상태가 없다면) `T4`는 `head`의 후속 노드를 깨우지 못하고 스레드 `T4`는 종료됩니다.

- 시점 4에서 스레드 `T1`이 `setHeadAndPropagate()` 메서드를 계속 실행합니다. 먼저 기존 `head`(`waitStatus == 0`)를 저장한 뒤 `setHead(T1)`을 실행해 자신을 `head` 노드로 설정합니다.

  이때 `propagate == 0`이고 기존 `head.waitStatus == 0`이므로 앞의 두 조건은 만족하지 않습니다. 하지만 `setHead()`는 `waitStatus`를 초기화하지 않으므로 새 `head`(즉 원래의 `T1` 노드)의 `waitStatus`는 여전히 `-1`(SIGNAL)입니다. 따라서 두 번째 판단 `(h = head).waitStatus < 0`이 여전히 성립하여 `doReleaseShared()`를 호출해 `T2`를 깨웁니다.

  이 타이밍에서는 두 번째 head 판단이 실제로 문제를 막아 줍니다. 그렇다면 `PROPAGATE`가 해결하는 문제는 무엇일까요?

- 시점 5(더 극단적인 타이밍)에서 다음과 같은 교차 실행을 생각해 봅니다. 스레드 `T1`이 `setHead(T1)`을 실행한 뒤 새 `head.waitStatus`를 판단하기 **전에**, 스레드 `T4`의 `doReleaseShared()`가 마침 `unparkSuccessor()`를 실행해 `T2`를 깨우고, `T2`가 빠르게 리소스를 획득한 뒤 `setHead(T2)`를 실행해 자신을 새 `head`로 설정합니다. `T2`는 원래 큐의 꼬리 노드였으므로 `waitStatus`가 `0`입니다. `T1`이 실행을 재개해 새 `head`를 읽으면 `T2` 노드(`waitStatus == 0`)가 읽히므로, 이때는 두 번째 판단도 통과하지 못합니다.

  이런 극단적인 동시성 타이밍에서는 `propagate == 0`, 기존 `head.waitStatus == 0`, 새 `head.waitStatus == 0`으로 세 조건이 모두 만족되지 않아 `T1`이 `doReleaseShared()`를 호출하지 않습니다. 이때 큐에 후속 대기 노드가 더 있다면 깨우기 신호가 유실됩니다.

대응하는 시간표는 다음과 같습니다.

| 시점   | 스레드 T1                                                                              | 스레드 T2                                                         | 스레드 T3         | 스레드 T4                                                              | 대기 큐                           |
| ------ | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------- | --------------------------------- |
| 시점 1 | 대기 큐                                                                                | 대기 큐                                                           | 리소스 보유       | 리소스 보유                                                            | `head(-1) -> T1(-1) -> T2(0)`     |
| 시점 2 | (실행) 깨어난 뒤 리소스를 획득했지만 자신을 `head` 노드로 설정하지는 못함              | 대기 큐                                                           | (실행) 리소스 해제 | 리소스 보유                                                            | `head(0) -> T1(-1) -> T2(0)`      |
| 시점 3 |                                                                                        | 대기 큐                                                           | 종료됨            | (실행) 리소스 해제. 하지만 `head` 노드 상태가 `0`이라 후속 노드를 깨우지 못함 | `head(0) -> T1(-1) -> T2(0)`      |
| 시점 4 | (실행) `setHead(T1)` 완료, 새 `head.waitStatus`는 아직 판단하지 않음                   | 대기 큐                                                           | 종료됨            | 종료됨                                                                 | `head(-1, 스레드 T1 노드) -> T2(0)` |
| 시점 5 |                                                                                        | (실행) T4에 의해 깨어나 리소스를 획득하고 `setHead(T2)`를 실행해 새 `head`가 됨 | 종료됨            | (실행) `doReleaseShared()`로 T2를 깨움                                 | `head(0, 스레드 T2 노드)`         |
| 시점 6 | (실행) 새 `head`를 T2 노드로 읽음. `waitStatus == 0`이라 두 번째 판단 실패, 후속 노드를 깨우지 않음 | 리소스 획득 완료                                                  | 종료됨            | 종료됨                                                                 | `head(0, 스레드 T2 노드)`         |

**스레드가 리소스를 해제할 때 `head` 노드의 상태를 `0`에서 `PROPAGATE`로 바꾸면 위에서 나타난 동시성 문제를 해결할 수 있으며, 과정은 다음과 같습니다.**

`PROPAGATE`의 핵심은 **기존 `head`**의 상태를 수정한다는 점입니다. 그리고 기존 `head`의 참조는 `setHeadAndPropagate()` 메서드 시작 부분에서 이미 지역 변수 `h`에 저장되어 있으므로 이후의 동시 수정에 영향을 받지 않습니다.

- 시점 1~2는 위 시나리오와 같습니다.

  시점 1: `head(-1) -> T1(-1) -> T2(0)`.

  시점 2: `T3`가 리소스를 해제하여 `head` 상태가 `0`이 되고 `T1`을 깨웁니다.

- 시점 3에서 스레드 `T4`가 리소스를 해제합니다. 이때 `head` 노드의 상태가 `0`이므로 `doReleaseShared()`는 `head` 노드의 상태를 `0`에서 `PROPAGATE(-3)`로 갱신하고, 이후 스레드 `T4`는 종료됩니다. 이때 대기 큐 안의 노드 상태는 다음과 같습니다.

  `head(PROPAGATE) -> T1(-1) -> T2(0)`.

- 시점 4에서 스레드 `T1`이 `setHeadAndPropagate()` 메서드를 계속 실행합니다. 먼저 기존 `head`를 지역 변수 `h`에 저장하며, 이때 `h.waitStatus == PROPAGATE(-3)`입니다. 그다음 `setHead(T1)`을 실행해 자신을 `head` 노드로 설정합니다.

- 시점 5에서 앞서와 같은 극단적인 교차 실행(`T4`가 `T2`를 깨우고 `T2`가 새 `head`가 됨)이 일어나더라도, `T1`은 다음과 같이 판단합니다.

  - `propagate > 0` → `0 > 0` → false
  - `h == null` → false
  - `h.waitStatus < 0` → `PROPAGATE(-3) < 0` → **true**!

  기존 `head`의 참조 `h`는 메서드 시작 부분에서 이미 저장되어 이후의 `setHead()`와 동시 연산의 영향을 받지 않으므로, `PROPAGATE` 상태는 `h.waitStatus < 0`이 반드시 통과하도록 보장합니다. 따라서 스레드 `T1`은 `setHeadAndPropagate()` 메서드에서 `doReleaseShared()`를 호출해 후속 노드를 깨웁니다.

`PROPAGATE` 상태가 있으면 극단적인 동시성 타이밍에서 깨우기 신호가 유실되는 문제를 피할 수 있습니다. 대응하는 시간표는 다음과 같습니다.

| 시점   | 스레드 T1                                                                                                | 스레드 T2                                                  | 스레드 T3         | 스레드 T4                                                              | 대기 큐                              |
| ------ | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------- | ------------------------------------ |
| 시점 1 | 대기 큐                                                                                                  | 대기 큐                                                    | 리소스 보유       | 리소스 보유                                                            | `head(-1) -> T1(-1) -> T2(0)`        |
| 시점 2 | (실행) 깨어난 뒤 리소스를 획득했지만 자신을 `head` 노드로 설정하지는 못함                                | 대기 큐                                                    | (실행) 리소스 해제 | 리소스 보유                                                            | `head(0) -> T1(-1) -> T2(0)`         |
| 시점 3 | 아직 아래로 진행하지 않음                                                                                | 대기 큐                                                    | 종료됨            | (실행) 리소스 해제. 이때 `head` 노드 상태를 `0`에서 `PROPAGATE`로 갱신 | `head(PROPAGATE) -> T1(-1) -> T2(0)` |
| 시점 4 | (실행) 기존 `head`(`waitStatus == PROPAGATE`)를 저장하고 `setHead(T1)` 실행                             | 대기 큐                                                    | 종료됨            | 종료됨                                                                 | `head(-1, 스레드 T1 노드) -> T2(0)`  |
| 시점 5 | (실행) 기존 `h.waitStatus < 0`(`PROPAGATE(-3) < 0`)이 성립하여 `doReleaseShared()`를 호출해 후속 노드를 깨움 | 대기 큐                                                    | 종료됨            | 종료됨                                                                 | `head(0, 스레드 T1 노드) -> T2(0)`   |
| 시점 6 | 종료됨                                                                                                   | (실행) 스레드 `T2`가 깨어난 뒤 리소스를 획득하고 자신을 `head` 노드로 설정 | 종료됨            | 종료됨                                                                 | `head(0, 스레드 T2 노드)`            |

간단히 정리하면, `PROPAGATE` 상태와 `setHeadAndPropagate()`의 두 번째 head 판단은 JDK 7에서 같은 버그 수정([JDK-6801020](https://bugs.openjdk.org/browse/JDK-6801020))으로 도입된 **이중 안전장치**입니다. `PROPAGATE`는 기존 `head`의 상태를 수정하는 방식으로 더 신뢰할 수 있는 보장을 제공합니다. 기존 `head`의 참조는 메서드 시작 부분에서 지역 변수에 저장되므로 동시에 실행되는 `setHead()` 연산으로 교체되지 않기 때문입니다.

### AQS 리소스 해제 소스 코드 분석(공유 모드)

AQS에서 공유 모드로 리소스를 해제하는 진입 메서드는 `releaseShared()`이며 코드는 다음과 같습니다.

```JAVA
// AQS
public final boolean releaseShared(int arg) {
    if (tryReleaseShared(arg)) {
        doReleaseShared();
        return true;
    }
    return false;
}
```

이 중 `tryReleaseShared()` 메서드는 AQS가 제공하는 템플릿 메서드이며, 여기서도 `Semaphore`로 설명합니다.

```JAVA
// Semaphore
protected final boolean tryReleaseShared(int releases) {
    for (;;) {
        int current = getState();
        int next = current + releases;
        if (next < current) // overflow
            throw new Error("Maximum permit count exceeded");
        if (compareAndSetState(current, next))
            return true;
    }
}
```

`Semaphore`가 구현한 `tryReleaseShared()` 메서드는 무한 루프 안에서 계속 리소스 해제를 시도하며, 즉 `CAS` 연산으로 `state` 값을 갱신합니다.

갱신에 성공하면 리소스 해제에 성공한 것이므로 `doReleaseShared()` 메서드로 들어갑니다.

`doReleaseShared()` 메서드는 앞서 리소스 획득(공유 모드) 부분에서 소스 코드를 자세히 분석했으므로 여기서는 반복하지 않습니다.

### Condition 조건 큐의 동작 메커니즘

앞서 `waitStatus` 상태 표에서 `CONDITION`(값 -2) 상태를 언급했으며, 이는 노드가 Condition 조건 큐에서 대기 중임을 나타냅니다. 여기서는 Condition 조건 큐의 동작 메커니즘을 체계적으로 설명합니다.

#### Condition이란 무엇인가요?

`Condition`은 `java.util.concurrent.locks` 패키지에 정의된 인터페이스로, `Object.wait()` / `Object.notify()`와 비슷한 스레드 대기/통지 메커니즘을 제공하지만 기능이 더 강력하고 유연합니다. `wait/notify`가 `synchronized`와 함께 써야 하는 것처럼 `Condition`도 반드시 `Lock`과 함께 사용해야 합니다.

`Object`의 `wait/notify`와 비교했을 때 `Condition`의 주요 장점은 다음과 같습니다.

- **여러 대기 큐 지원**: 하나의 `Lock`으로 여러 `Condition` 인스턴스를 만들 수 있으며, 서로 다른 스레드가 서로 다른 조건에서 대기하게 하여 더 정교한 스레드 협력을 구현할 수 있습니다. 반면 `synchronized`에는 대기 큐가 하나뿐입니다.
- **인터럽트에 응답하지 않는 대기 지원**: `Condition`은 `awaitUninterruptibly()` 메서드를 제공합니다.
- **타임아웃 대기 지원**: `Condition`은 `awaitNanos(long)`과 `await(long, TimeUnit)` 메서드를 제공하여 대기 마감 시간을 지정할 수 있습니다.

#### AQS의 두 가지 큐

AQS 내부에서는 실제로 **두 가지 큐**를 유지합니다.

1. **동기화 큐(CLH 변형 큐)**: 앞서 자세히 분석한 양방향 큐로, 리소스 획득에 실패해 대기하는 스레드 노드를 저장합니다.
2. **조건 큐(Condition Queue)**: 단방향 연결 리스트이며, `Condition.await()` 메서드를 호출해 대기하는 스레드 노드를 저장합니다. 각 `Condition` 인스턴스가 독립적인 조건 큐를 유지합니다.

조건 큐의 노드는 `Node`의 `nextWaiter` 포인터로 다음 노드를 연결하여 단방향 연결 리스트를 이룹니다. 조건 큐의 헤드 노드는 `firstWaiter`, 테일 노드는 `lastWaiter`입니다.

#### Condition의 핵심 동작 흐름

AQS의 내부 클래스 `ConditionObject`가 `Condition` 인터페이스를 구현하며, 핵심 메서드는 `await()`와 `signal()`입니다.

**`await()` 메서드의 동작 흐름:**

1. 현재 스레드를 `Node` 노드(`waitStatus`를 `CONDITION`으로 설정)로 캡슐화하여 조건 큐의 끝에 추가합니다.
2. 현재 스레드가 보유한 락을 완전히 해제하고(즉 `state` 값을 0으로 만들고) 해제하기 전의 `state` 값을 저장합니다.
3. 현재 스레드를 블로킹하여 통지 또는 인터럽트를 기다립니다.
4. 정상적으로 `signal()` 통지를 받으면 노드는 이미 통지한 스레드에 의해 동기화 큐로 옮겨진 상태입니다. 대기 스레드는 `acquireQueued()`를 통해 락을 다시 획득하고, 앞서 저장해 둔 `state` 값(재진입 횟수)을 복원한 뒤에야 `await()`가 정상적으로 반환됩니다.

**`signal()` 메서드의 동작 흐름:**

1. `signal()`을 호출한 스레드가 락을 보유하고 있는지 확인합니다(보유하지 않으면 `IllegalMonitorStateException`을 던집니다).
2. 조건 큐에서 첫 번째로 대기 중인 노드를 조건 큐에서 제거합니다.
3. 해당 노드의 `waitStatus`를 `CONDITION`에서 `0`으로 수정하고, `enq()` 메서드로 동기화 큐의 끝에 추가합니다.
4. 동기화 큐에서 전임 노드의 상태가 비정상(`CANCELLED`)이거나 전임 노드 상태를 `SIGNAL`로 설정하는 CAS가 실패하면, 해당 스레드를 바로 깨웁니다.

`signalAll()` 메서드는 `signal()`과 비슷하지만, 조건 큐의 **모든** 노드를 동기화 큐로 옮긴다는 점이 다릅니다.

JDK 8의 `ReentrantLock`을 예로 들어 보겠습니다. 스레드 A가 락을 두 번 획득한 상태입니다. 스레드 B가 `signal()`을 호출한 뒤에도 여전히 락을 보유하고 있으므로, A는 B가 락을 해제할 때까지 기다린 다음 락을 다시 획득합니다.

![signal()이 A의 노드를 조건 큐에서 동기화 큐로 옮기고, B는 여전히 락을 보유하며, A는 락을 다시 획득하고 원래 보유 횟수를 복원한 뒤에야 await()가 정상적으로 반환됩니다](./images/aqs/condition-signal-transfer.svg)

아래 코드 예제는 `Condition`의 대표적인 사용법인 간단한 유한 블로킹 큐 구현을 보여 줍니다.

```java
import java.util.LinkedList;
import java.util.Queue;
import java.util.concurrent.locks.Condition;
import java.util.concurrent.locks.ReentrantLock;

public class SimpleBlockingQueue<T> {
    private final Queue<T> queue = new LinkedList<>();
    private final int capacity;
    private final ReentrantLock lock = new ReentrantLock();
    // 서로 다른 두 조건 큐: 각각 "큐가 가득 차지 않음"과 "큐가 비어 있지 않음"에 사용한다
    private final Condition notFull = lock.newCondition();
    private final Condition notEmpty = lock.newCondition();

    public SimpleBlockingQueue(int capacity) {
        this.capacity = capacity;
    }

    /**
     * 큐에 요소를 추가하며, 큐가 가득 찼으면 대기한다.
     */
    public void put(T item) throws InterruptedException {
        lock.lock();
        try {
            // 큐가 가득 차면 notFull 조건에서 대기한다
            while (queue.size() == capacity) {
                notFull.await();
            }
            queue.offer(item);
            // 요소를 추가한 뒤 notEmpty 조건에서 대기 중인 소비자 스레드에 통지한다
            notEmpty.signal();
        } finally {
            lock.unlock();
        }
    }

    /**
     * 큐에서 요소를 꺼내며, 큐가 비어 있으면 대기한다.
     */
    public T take() throws InterruptedException {
        lock.lock();
        try {
            // 큐가 비면 notEmpty 조건에서 대기한다
            while (queue.isEmpty()) {
                notEmpty.await();
            }
            T item = queue.poll();
            // 요소를 꺼낸 뒤 notFull 조건에서 대기 중인 생산자 스레드에 통지한다
            notFull.signal();
            return item;
        } finally {
            lock.unlock();
        }
    }

    public static void main(String[] args) {
        SimpleBlockingQueue<Integer> blockingQueue = new SimpleBlockingQueue<>(5);

        // 생산자 스레드
        Thread producer = new Thread(() -> {
            try {
                for (int i = 0; i < 10; i++) {
                    blockingQueue.put(i);
                    System.out.println("생산: " + i);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }, "Producer");

        // 소비자 스레드
        Thread consumer = new Thread(() -> {
            try {
                for (int i = 0; i < 10; i++) {
                    int item = blockingQueue.take();
                    System.out.println("소비: " + item);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }, "Consumer");

        producer.start();
        consumer.start();
    }
}
```

위 예제에서 `notFull`과 `notEmpty`는 서로 독립된 `Condition` 인스턴스이며 각자의 조건 큐를 유지합니다. 생산자는 큐가 가득 차면 `notFull`에서 대기하고, 소비자는 큐가 비어 있으면 `notEmpty`에서 대기합니다. 이처럼 대기 조건을 분리한 설계는 불필요한 스레드 깨우기를 피할 수 있어 `synchronized` + `wait/notifyAll`보다 효율적입니다.

#### `await()` 핵심 소스 코드 분석

```java
// AQS 내부 클래스 ConditionObject
public final void await() throws InterruptedException {
    if (Thread.interrupted())
        throw new InterruptedException();
    // 1、현재 스레드를 Node 노드로 캡슐화하여 조건 큐에 추가한다
    Node node = addConditionWaiter();
    // 2、락을 완전히 해제하고, 해제하기 전의 state 값을 저장한다
    int savedState = fullyRelease(node);
    int interruptMode = 0;
    // 3、노드가 동기화 큐에 없으면 현재 스레드를 블로킹한다
    while (!isOnSyncQueue(node)) {
        LockSupport.park(this);
        if ((interruptMode = checkInterruptWhileWaiting(node)) != 0)
            break;
    }
    // 4、깨워진 뒤 다시 동기화 큐에 들어가 락을 경쟁한다
    if (acquireQueued(node, savedState) && interruptMode != THROW_IE)
        interruptMode = REINTERRUPT;
    if (node.nextWaiter != null)
        unlinkCancelledWaiters();
    if (interruptMode != 0)
        reportInterruptAfterWait(interruptMode);
}
```

`await()` 메서드에는 두 가지 핵심 연산이 있습니다.

- `fullyRelease(node)`: 락을 한 번만 해제하는 것이 아니라 완전히 해제합니다. 그래서 스레드가 락을 여러 번 재진입했더라도 대기하는 동안 다른 스레드가 락을 획득할 수 있습니다. 깨워진 뒤에는 `acquireQueued(node, savedState)`를 통해 이전의 재진입 횟수를 복원합니다.
- `isOnSyncQueue(node)`: 노드가 이미 동기화 큐로 옮겨졌는지 판단합니다. 다른 스레드가 `signal()`을 호출하면 노드가 조건 큐에서 동기화 큐로 옮겨지고, 이때 `isOnSyncQueue()`가 `true`를 반환하여 스레드가 `while` 루프를 빠져나와 락 경쟁을 시작합니다.

### 공정 락과 비공정 락의 성능 차이 분석

앞의 소스 코드 분석에서는 `ReentrantLock`의 비공정 락을 예로 들어 `tryAcquire()` 구현을 설명했습니다. 실제로 `ReentrantLock`은 공정 락과 비공정 락 두 가지 모드를 모두 지원합니다. 여기서는 둘의 구현 차이와 그것이 성능에 미치는 영향을 깊이 있게 분석합니다.

#### 소스 코드 수준의 차이

`ReentrantLock`은 기본적으로 비공정 락을 사용하며, 생성자 인자로 공정 락으로 전환할 수 있습니다.

```java
// 비공정 락(기본값)
ReentrantLock unfairLock = new ReentrantLock();
// 공정 락
ReentrantLock fairLock = new ReentrantLock(true);
```

둘의 핵심 차이는 `tryAcquire()` 메서드의 구현에 있습니다. 비공정 락의 `nonfairTryAcquire()`는 앞에서 이미 분석했으므로, 이제 공정 락의 구현을 살펴보겠습니다.

```java
// ReentrantLock.FairSync
protected final boolean tryAcquire(int acquires) {
    final Thread current = Thread.currentThread();
    int c = getState();
    if (c == 0) {
        // 핵심 차이: 먼저 hasQueuedPredecessors()를 호출해 동기화 큐에 더 오래 기다린 스레드가 있는지 판단한다
        if (!hasQueuedPredecessors() &&
            compareAndSetState(0, acquires)) {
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
    return false;
}
```

**유일한 차이**는 공정 락이 CAS로 `state`를 수정하기 전에 `hasQueuedPredecessors()` 판단을 하나 더 한다는 점입니다.

```java
// AQS
public final boolean hasQueuedPredecessors() {
    Node t = tail;
    Node h = head;
    Node s;
    return h != t &&
        ((s = h.next) == null || s.thread != Thread.currentThread());
}
```

이 메서드는 현재 스레드보다 앞에서 줄을 서 있는 다른 스레드가 있는지 판단합니다. 있다면 현재 스레드는 락을 바로 획득할 수 없고 줄을 서서 기다려야 하므로 **FIFO** 공정성이 보장됩니다.

반면 비공정 락에는 이 판단이 없어서, 락이 마침 해제되는 순간 새로 도착한 스레드가 CAS로 락을 바로 가로챌 수 있습니다. 동기화 큐에 이미 대기 중인 다른 스레드가 있더라도 마찬가지입니다.

#### 성능 차이 비교

| 비교 항목            | 비공정 락(기본값)                                                                          | 공정 락                                                   |
| -------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| **처리량**           | 더 높음. 새 스레드가 락을 바로 획득할 기회가 있어 스레드 컨텍스트 스위칭이 줄어듭니다      | 더 낮음. 모든 스레드가 줄을 서야 하므로 컨텍스트 스위칭 비용이 늘어납니다 |
| **스레드 기아**      | 발생할 수 있음. 극단적인 경우 일부 스레드가 오랫동안 락을 얻지 못합니다                    | 보통 더 잘 발생하지 않지만, 공정 락이 운영체제의 스레드 스케줄링까지 보장하지는 않습니다 |
| **컨텍스트 스위칭**  | 적음. 락을 보유한 스레드가 락을 해제한 뒤 새로 도착한 스레드가 락을 바로 획득할 수 있어 큐의 스레드를 깨울 필요가 없습니다 | 많음. 락을 해제할 때마다 큐의 다음 스레드를 깨워야 합니다 |
| **적합한 상황**      | 대부분의 상황(응답 시간과 처리량 요구가 높은 경우)                                         | 공정성에 대한 요구가 엄격한 상황(리소스 할당, 작업 스케줄링 등) |

**비공정 락의 성능이 보통 더 좋은 이유는 무엇일까요?**

핵심 이유는 **스레드 컨텍스트 스위칭 횟수를 줄이기** 때문입니다. 락을 보유한 스레드 A가 락을 해제했을 때:

- **비공정 락**: 이때 마침 스레드 B가 락 획득을 시도하고 있다면(아직 동기화 큐에 들어가지 않은 상태), 스레드 B는 CAS로 락을 바로 획득해 즉시 실행할 수 있어 큐의 스레드를 깨우는 비용이 절약됩니다. 큐에서 대기하던 스레드는 깨어난 뒤 락이 이미 점유된 것을 알고 다시 블로킹되므로, 깨우기를 한 번 "낭비"한 것처럼 보이지만 전체적으로는 스레드 전환 횟수가 줄어듭니다.
- **공정 락**: 스레드 B는 반드시 큐의 끝에 줄을 서야 하고, 큐 앞쪽의 스레드를 깨웁니다. 스레드가 깨워진 시점부터 실제로 실행을 시작하기까지 **스케줄링 지연**(스레드 상태가 블로킹에서 실행으로 전환되는 시간)이 존재하며, 이 지연 동안 락이 유휴 상태로 남아 락의 활용률이 떨어집니다.

Doug Lea는 `ReentrantLock` 문서에서, 공정 락을 사용하는 프로그램은 멀티 스레드 환경에서 전체 처리량이 보통 비공정 락을 사용하는 프로그램보다 낮다(즉 더 느리다)고 지적했습니다. 그래서 `ReentrantLock`은 기본적으로 비공정 모드를 사용합니다. 다만 요청 처리 순서를 보장하거나 스레드 기아를 피해야 하는 상황(예: 커넥션 풀 할당)에서는 공정 락이 더 좋은 선택입니다.

아래 코드 예제로 공정 락과 비공정 락의 동작 차이를 살펴보겠습니다.

```java
import java.util.concurrent.locks.ReentrantLock;

public class FairVsUnfairLockDemo {
    // 공정 락과 비공정 락을 각각 테스트한다
    private static void testLock(ReentrantLock lock, String lockType) {
        System.out.println("=== " + lockType + " ===");
        Runnable task = () -> {
            for (int i = 0; i < 2; i++) {
                lock.lock();
                try {
                    System.out.println(Thread.currentThread().getName() + " 락 획득");
                } finally {
                    lock.unlock();
                }
            }
        };

        Thread[] threads = new Thread[5];
        for (int i = 0; i < 5; i++) {
            threads[i] = new Thread(task, lockType + "-스레드-" + i);
        }
        for (Thread t : threads) {
            t.start();
        }
        for (Thread t : threads) {
            try { t.join(); } catch (InterruptedException e) { }
        }
        System.out.println();
    }

    public static void main(String[] args) {
        // 비공정 락: 같은 스레드가 연속으로 여러 번 락을 획득할 수 있다
        testLock(new ReentrantLock(false), "비공정 락");

        // 공정 락: 경쟁이 있을 때 더 오래 기다린 스레드가 먼저 락을 획득하는 경향이 있다
        testLock(new ReentrantLock(true), "공정 락");
    }
}
```

위 코드를 실행하면 보통 다음을 관찰할 수 있습니다. 비공정 락 모드에서는 같은 스레드가 연속으로 여러 번 락을 획득하기 더 쉽습니다(락을 해제한 직후 바로 다시 경쟁하므로, 큐의 스레드가 깨워지기 전에 락을 가로챌 기회가 있기 때문입니다). 공정 락은 대기자가 있을 때 큐 순서대로 락을 배분하는 경향이 있습니다. 다만 공정성이 운영체제 스케줄링의 공정성과 같지는 않으므로, 다른 스레드가 아직 대기 지점까지 실행되지 못했다면 같은 스레드가 연속으로 락을 얻을 수도 있습니다.

## 주요 동기화 도구 클래스

### Semaphore(세마포어)

#### 소개

`synchronized`와 `ReentrantLock`은 모두 한 번에 하나의 스레드만 특정 리소스에 접근하도록 허용하지만, `Semaphore`(세마포어)는 특정 리소스에 동시에 접근하는 스레드 수를 제어하는 데 사용할 수 있습니다.

`Semaphore`는 사용법이 간단합니다. 여기서는 `N(N>5)`개의 스레드가 `Semaphore`의 공유 리소스를 획득하려 한다고 가정합니다. 아래 코드는 같은 시점에 N개의 스레드 중 5개의 스레드만 공유 리소스를 획득할 수 있고, 나머지 스레드는 모두 블로킹되며, 공유 리소스를 획득한 스레드만 실행될 수 있음을 나타냅니다. 어떤 스레드가 공유 리소스를 해제해야 비로소 블로킹된 다른 스레드가 획득할 수 있습니다.

```java
// 초기 공유 리소스 수
final Semaphore semaphore = new Semaphore(5);
// 허가 1개 획득
semaphore.acquire();
// 허가 1개 해제
semaphore.release();
```

초기 허가 수가 1이고 획득과 해제가 짝을 이루어 호출되면, `Semaphore`는 같은 시점에 하나의 스레드만 공유 리소스에 접근하도록 제한할 수 있습니다. 허가에는 스레드 소유권이 없으므로 다른 스레드가 해제할 수도 있습니다.

`Semaphore`에는 두 가지 모드가 있습니다.

- **공정 모드:** 경쟁이 있을 때 블로킹 방식의 `acquire` 메서드는 내부 대기 지점에서 FIFO 순서로 스레드를 선택합니다. 이는 메서드 호출의 실제 시각(wall-clock time) 순서와 엄격히 같다는 뜻은 아닙니다. 또한 인자 없는 `tryAcquire()`는 공정 설정을 따르지 않아 여전히 새치기에 성공할 수 있습니다.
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

**이 두 생성자는 모두 허가 수를 반드시 제공해야 하며, 두 번째 생성자로 공정 모드인지 비공정 모드인지 지정할 수 있습니다. 기본은 비공정 모드입니다.**

`Semaphore`는 보통 리소스에 대한 접근 수가 명확히 제한된 상황, 예를 들어 Rate Limiting(요청 제한)에 사용됩니다(단일 서버 모드에 한정되며, 실제 프로젝트에서는 Redis + Lua로 Rate Limiting을 구현하기를 권장합니다).

#### 원리

`Semaphore`는 공유 락의 한 구현이며, 기본적으로 AQS의 `state` 값을 `permits`로 구성합니다. `permits` 값은 허가증의 수라고 이해할 수 있으며, 허가증을 얻은 스레드만 실행될 수 있습니다.

비공정 모드에서 `semaphore.acquire()`를 예로 들면, 스레드는 먼저 현재 사용 가능한 허가증 수 `available`을 읽고, 허가증 1개를 획득한 뒤의 남은 수량 `remaining = available - 1`을 계산합니다.

- `remaining >= 0`이면 스레드는 CAS로 `state`를 `available`에서 `remaining`으로 갱신하려 시도합니다. CAS에 성공하면 허가증을 얻은 것이고, 실패하면 사용 가능한 허가증 수를 다시 읽어 재시도합니다.
- `remaining < 0`이면 허가증이 부족한 것이므로, 이번 시도에서는 음수 값을 `state`에 쓰지 않습니다. 스레드는 다른 스레드가 허가증을 해제할 때까지 기다려야 합니다.

예를 들어 허가증이 1개만 남았을 때, `state`를 1에서 0으로 갱신하는 데 성공한 스레드가 마지막 허가증을 얻습니다. 이때 다른 스레드가 허가증 1개를 다시 요청하면 계산된 `remaining`은 -1이므로 이번 획득은 실패합니다.

```java
// 허가증 1개 획득
public void acquire() throws InterruptedException {
    sync.acquireSharedInterruptibly(1);
}

// 허가증 하나 또는 여러 개 획득
public void acquire(int permits) throws InterruptedException {
    if (permits < 0) throw new IllegalArgumentException();
    sync.acquireSharedInterruptibly(permits);
}
```

`acquireSharedInterruptibly` 메서드는 `AbstractQueuedSynchronizer`의 기본 구현입니다.

```java
// 공유 모드에서 허가증을 획득한다. 성공하면 반환하고, 실패하면 대기 큐에 들어간다
public final void acquireSharedInterruptibly(int arg)
    throws InterruptedException {
    if (Thread.interrupted())
      throw new InterruptedException();
    // arg는 요청한 허가증 수이며, 음수가 반환되면 이번 획득이 실패했음을 뜻한다
    if (tryAcquireShared(arg) < 0)
      doAcquireSharedInterruptibly(arg);
}
```

여기서도 비공정 모드(`NonfairSync`)를 예로 들어 `tryAcquireShared` 메서드의 구현을 살펴보겠습니다.

```java
// 공유 모드에서 리소스(Semaphore에서의 리소스는 곧 허가증) 획득을 시도한다:
protected int tryAcquireShared(int acquires) {
    return nonfairTryAcquireShared(acquires);
}

// 비공정 공유 모드로 허가증을 획득한다
final int nonfairTryAcquireShared(int acquires) {
    for (;;) {
        // 현재 사용 가능한 허가증 수
        int available = getState();
        // 남은 수량이 음수이면 바로 반환한다. 그렇지 않으면 CAS를 시도하고, 실패하면 사용 가능한 허가증 수를 다시 읽는다.
        int remaining = available - acquires;
        if (remaining < 0 ||
            compareAndSetState(available, remaining))
            return remaining;
    }
}
```

`semaphore.release()`를 호출하면 스레드가 CAS로 `state`를 1 증가시키고, 이어서 AQS가 대기 스레드를 깨우려 시도합니다. 깨어난 스레드도 허가증을 얻으려면 다시 경쟁해야 합니다. 허가증을 이미 다른 스레드가 가져갔다면 계속 대기해야 합니다.

```java
// 허가증 하나 해제
public void release() {
    sync.releaseShared(1);
}

// 허가증 하나 또는 여러 개 해제
public void release(int permits) {
    if (permits < 0) throw new IllegalArgumentException();
    sync.releaseShared(permits);
}
```

`releaseShared` 메서드는 `AbstractQueuedSynchronizer`의 기본 구현입니다.

```java
// 공유 락을 해제한다
// tryReleaseShared가 true를 반환하면 대기 스레드를 깨우려 시도한다.
public final boolean releaseShared(int arg) {
    //공유 락 해제
    if (tryReleaseShared(arg)) {
      // 후속 노드에서 대기 중인 스레드를 깨우려 시도
      doReleaseShared();
      return true;
    }
    return false;
}
```

`tryReleaseShared` 메서드는 `Semaphore`의 내부 클래스 `Sync`가 재정의한 메서드이며, `AbstractQueuedSynchronizer`의 기본 구현은 `UnsupportedOperationException` 예외를 던질 뿐입니다.

```java
// 내부 클래스 Sync에서 재정의한 메서드
// 리소스 해제를 시도한다
protected final boolean tryReleaseShared(int releases) {
    for (;;) {
        int current = getState();
        // 이번에 해제하는 허가증 수만큼 증가시킨다
        int next = current + releases;
        if (next < current) // overflow
            throw new Error("Maximum permit count exceeded");
         // CAS로 state 값을 수정
        if (compareAndSetState(current, next))
            return true;
    }
}
```

위의 여러 메서드는 모두 동기화기 `sync`를 통해 구현됩니다. `Sync`는 `Semaphore`의 추상 정적 중첩 클래스이며 `AbstractQueuedSynchronizer`를 상속합니다. 두 하위 클래스 `NonfairSync`와 `FairSync`가 각각 비공정 모드와 공정 모드를 구현합니다.

```java
abstract static class Sync extends AbstractQueuedSynchronizer {
  // ...
}
static final class NonfairSync extends Sync {
  // ...
}
static final class FairSync extends Sync {
  // ...
}
```

#### 실전

```java
public class SemaphoreExample {
  // 요청 수
  private static final int threadCount = 550;

  public static void main(String[] args) throws InterruptedException {
    // 고정된 스레드 수를 가진 스레드 풀 객체를 생성한다(여기서 스레드 풀의 스레드 수를 너무 적게 주면 실행이 매우 느려진다)
    ExecutorService threadPool = Executors.newFixedThreadPool(300);
    // 초기 허가증 수
    final Semaphore semaphore = new Semaphore(20);

    for (int i = 0; i < threadCount; i++) {
      final int threadnum = i;
      threadPool.execute(() -> {
        try {
          semaphore.acquire();
          try {
            test(threadnum);
          } finally {
            semaphore.release();
          }
        } catch (InterruptedException e) {
          Thread.currentThread().interrupt();
        }
      });
    }
    threadPool.shutdown();
    System.out.println("finish");
  }

  public static void test(int threadnum) throws InterruptedException {
    Thread.sleep(1000);// 요청의 시간이 걸리는 작업을 시뮬레이션
    System.out.println("threadnum:" + threadnum);
    Thread.sleep(1000);// 요청의 시간이 걸리는 작업을 시뮬레이션
  }
}
```

`acquire()` 메서드를 실행하면 허가증을 얻을 수 있을 때까지 블로킹되었다가 허가증 하나를 가져갑니다. 각 `release` 메서드는 허가증을 하나 늘리며, 이로 인해 블로킹된 `acquire()` 메서드 하나가 풀릴 수 있습니다. 그러나 실제로 허가증이라는 객체가 존재하는 것은 아니며, `Semaphore`는 획득 가능한 허가증의 수만 유지합니다. `Semaphore`는 특정 리소스를 획득하는 스레드 수를 제한하는 데 자주 쓰입니다.

허가를 성공적으로 획득한 뒤에만 안쪽 `try`로 들어갑니다. 이렇게 하면 `test(threadnum)`이 인터럽트되거나 예외가 발생하더라도 `finally`에서 허가를 반환합니다. 스레드가 `acquire()`를 기다리다가 인터럽트되더라도 허가를 초과해서 해제하는 일은 없습니다.

한 번에 여러 허가를 획득할 수도 있습니다. 예를 들어 각 작업에 허가 5개가 필요하다면, 허가 20개로는 최대 4개의 작업을 동시에 실행할 수 있습니다. 위 예제에서 허가를 획득하고 사용하고 해제하는 코드는 다음과 같이 작성할 수 있습니다.

```java
semaphore.acquire(5);
try {
  test(threadnum);
} finally {
  semaphore.release(5);
}
```

`acquire()` 메서드 외에 자주 쓰이는 대응 메서드로 `tryAcquire()`가 있으며, 이 메서드는 허가를 얻지 못하면 즉시 false를 반환합니다.

[issue645 보충 내용](https://github.com/Snailclimb/JavaGuide/issues/645):

> `Semaphore`는 AQS를 기반으로 구현되어 동시에 접근하는 스레드 수를 제어하지만, 공유 락이라는 개념과는 다소 다릅니다. `Semaphore`의 생성자는 `permits` 인자로 AQS의 `state` 변수를 초기화하며, 이 변수는 사용 가능한 허가 수를 나타냅니다. 스레드가 `acquire()` 메서드를 호출해 허가 획득을 시도하면 `state`가 원자적으로 1 감소합니다. `state`가 1 감소한 뒤 0 이상이면 `acquire()`가 성공적으로 반환되고 스레드는 계속 실행할 수 있습니다. `state`가 1 감소한 뒤 0보다 작으면 현재 동시 접근 중인 스레드 수가 `permits` 한도에 도달했다는 뜻이며, 해당 스레드는 AQS의 대기 큐에 들어가 블로킹됩니다. **스핀하며 대기하는 것이 아닙니다.** 다른 스레드가 작업을 마치고 `release()` 메서드를 호출하면 `state`가 원자적으로 1 증가합니다. `release()` 연산은 AQS 대기 큐에서 블로킹된 스레드 하나 또는 여러 개를 깨웁니다. 깨어난 스레드들은 다시 `acquire()` 연산을 시도하여 사용 가능한 허가를 두고 경쟁합니다. 따라서 `Semaphore`는 스핀이나 공유 락 메커니즘이 아니라, 허가 수를 제어하는 방식으로 동시에 접근하는 스레드 수를 제한합니다.

참고로 인용문의 "1 감소한 뒤 0보다 작다"는 계산된 남은 수량이 0보다 작다는 뜻입니다. 이 경우 획득에 실패하며, 이번 시도에서는 `state`를 수정하지 않습니다.

### CountDownLatch(카운트다운 래치)

#### 소개

`CountDownLatch`는 `count`개의 스레드가 한곳에서 블로킹되어, 모든 스레드의 작업이 끝날 때까지 기다리게 할 수 있습니다.

`CountDownLatch`는 일회용입니다. 카운터 값은 생성자에서 한 번만 초기화할 수 있고 그 이후에는 값을 다시 설정할 방법이 없으므로, `CountDownLatch`를 다 사용하고 나면 다시 사용할 수 없습니다.

#### 원리

`CountDownLatch`는 공유 락의 한 구현이며, 기본적으로 AQS의 `state` 값을 `count`로 구성합니다. 이는 `CountDownLatch`의 생성자를 보면 알 수 있습니다.

```java
public CountDownLatch(int count) {
    if (count < 0) throw new IllegalArgumentException("count < 0");
    this.sync = new Sync(count);
}

private static final class Sync extends AbstractQueuedSynchronizer {
    Sync(int count) {
        setState(count);
    }
  //...
}
```

스레드가 `countDown()`을 호출하면 실제로는 `tryReleaseShared` 메서드를 사용해 CAS 연산으로 `state`를 `0`이 될 때까지 감소시킵니다. `state`가 0이 되면 모든 스레드가 `countDown` 메서드를 호출했다는 뜻이므로, `CountDownLatch`에서 대기 중이던 스레드가 깨워져 계속 실행됩니다.

```java
public void countDown() {
    // Sync는 CountDownLatch의 내부 클래스이며 AbstractQueuedSynchronizer를 상속한다
    sync.releaseShared(1);
}
```

`releaseShared` 메서드는 `AbstractQueuedSynchronizer`의 기본 구현입니다.

```java
// 공유 락을 해제한다
// tryReleaseShared가 true를 반환하면 대기 큐의 스레드 하나 또는 여러 개를 깨운다.
public final boolean releaseShared(int arg) {
    //공유 락 해제
    if (tryReleaseShared(arg)) {
      //현재 노드의 후속 대기 노드를 해제
      doReleaseShared();
      return true;
    }
    return false;
}
```

`tryReleaseShared` 메서드는 `CountDownLatch`의 내부 클래스 `Sync`가 재정의한 메서드이며, `AbstractQueuedSynchronizer`의 기본 구현은 `UnsupportedOperationException` 예외를 던질 뿐입니다.

```java
// state를 0이 될 때까지 감소시킨다
// count가 0까지 감소했을 때만 countDown이 true를 반환한다
protected boolean tryReleaseShared(int releases) {
    // 스핀하며 state가 0인지 확인한다
    for (;;) {
        int c = getState();
        // state가 이미 0이면 바로 false를 반환한다
        if (c == 0)
            return false;
        // state를 감소시킨다
        int nextc = c-1;
        // CAS 연산으로 state 값을 갱신한다
        if (compareAndSetState(c, nextc))
            return nextc == 0;
    }
}
```

인자 없는 `await` 메서드를 예로 들면, `await()`를 호출했을 때 `state`가 0이 아니면 작업이 아직 끝나지 않았다는 뜻이므로 `await()`는 계속 블로킹됩니다. 즉 `await()` 뒤의 문장은 실행되지 않습니다(`main` 스레드가 대기 큐, 곧 변형 CLH 큐에 추가된 상태입니다). 그리고 `CountDownLatch`는 스핀 CAS로 `state == 0`인지 판단하며, `state == 0`이면 대기 중인 모든 스레드를 해제하여 `await()` 메서드 뒤의 문장이 실행됩니다.

```java
// 대기(락을 건다고도 할 수 있다)
public void await() throws InterruptedException {
    sync.acquireSharedInterruptibly(1);
}
// 타임아웃이 있는 대기
public boolean await(long timeout, TimeUnit unit)
    throws InterruptedException {
    return sync.tryAcquireSharedNanos(1, unit.toNanos(timeout));
}
```

`acquireSharedInterruptibly` 메서드는 `AbstractQueuedSynchronizer`의 기본 구현입니다.

```java
// 락 획득을 시도한다. 성공하면 반환하고, 실패하면 대기 큐에 추가해 스레드를 일시 중단한다
public final void acquireSharedInterruptibly(int arg)
    throws InterruptedException {
    if (Thread.interrupted())
      throw new InterruptedException();
        // 락 획득을 시도하며, 성공하면 반환한다
    if (tryAcquireShared(arg) < 0)
      // 획득에 실패하면 대기 큐에 추가하고 스레드를 일시 중단한다
      doAcquireSharedInterruptibly(arg);
}
```

`tryAcquireShared` 메서드는 `CountDownLatch`의 내부 클래스 `Sync`가 재정의한 메서드로, `state` 값이 0인지 판단해 0이면 1을, 아니면 -1을 반환하는 역할을 합니다.

```java
protected int tryAcquireShared(int acquires) {
    return (getState() == 0) ? 1 : -1;
}
```

#### 실전

**CountDownLatch의 두 가지 대표적인 사용법**:

1. 어떤 스레드가 실행을 시작하기 전에 n개의 스레드가 실행을 마치기를 기다림: `CountDownLatch`의 카운터를 n으로 초기화하고(`new CountDownLatch(n)`), 작업 스레드 하나가 실행을 마칠 때마다 카운터를 1 감소시킵니다(`countdownlatch.countDown()`). 카운터 값이 0이 되면 `CountDownLatch`에서 `await()`하던 스레드가 깨워집니다. 대표적인 응용 사례는 서비스를 시작할 때 메인 스레드가 여러 컴포넌트의 로딩이 끝나기를 기다린 뒤 계속 실행하는 경우입니다.
2. 여러 스레드가 작업을 시작할 때 최대의 병렬성을 확보: 병렬성이지 동시성이 아니라는 점에 주의하세요. 여러 스레드가 특정 시점에 동시에 실행을 시작한다는 점을 강조합니다. 달리기 경주와 비슷하게, 여러 스레드를 출발선에 세워 두고 출발 신호총이 울리기를 기다렸다가 동시에 달리기 시작합니다. 방법은 공유 `CountDownLatch` 객체를 초기화하고 카운터를 1로 설정하는 것입니다(`new CountDownLatch(1)`). 여러 스레드는 작업을 시작하기 전에 먼저 `coundownlatch.await()`를 호출하고, 메인 스레드가 `countDown()`을 호출하면 카운터가 0이 되어 여러 스레드가 동시에 깨워집니다.

**CountDownLatch 코드 예제**:

```java
public class CountDownLatchExample {
  // 요청 수
  private static final int THREAD_COUNT = 550;

  public static void main(String[] args) throws InterruptedException {
    // 고정된 스레드 수를 가진 스레드 풀 객체를 생성한다(여기서 스레드 풀의 스레드 수를 너무 적게 주면 실행이 매우 느려진다)
    // 테스트용일 뿐이므로 실제 상황에서는 스레드 풀 파라미터를 직접 지정하세요
    ExecutorService threadPool = Executors.newFixedThreadPool(300);
    final CountDownLatch countDownLatch = new CountDownLatch(THREAD_COUNT);
    for (int i = 0; i < THREAD_COUNT; i++) {
      final int threadNum = i;
      threadPool.execute(() -> {
        try {
          test(threadNum);
        } catch (InterruptedException e) {
          e.printStackTrace();
        } finally {
          // 요청 하나가 완료되었음을 나타낸다
          countDownLatch.countDown();
        }

      });
    }
    countDownLatch.await();
    threadPool.shutdown();
    System.out.println("finish");
  }

  public static void test(int threadnum) throws InterruptedException {
    Thread.sleep(1000);
    System.out.println("threadNum:" + threadnum);
    Thread.sleep(1000);
  }
}
```

위 코드에서는 요청 수를 550으로 정의했으며, 이 550개의 요청이 모두 처리 완료된 뒤에야 `System.out.println("finish");`가 실행됩니다.

`CountDownLatch`와의 첫 번째 상호작용은 메인 스레드가 다른 스레드를 기다리는 것입니다. 메인 스레드는 다른 스레드를 시작한 직후 `CountDownLatch.await()` 메서드를 호출해야 합니다. 그러면 메인 스레드의 동작이 이 메서드에서 블로킹되며, 다른 스레드가 각자의 작업을 마칠 때까지 기다립니다.

나머지 N개의 스레드는 래치 객체를 참조해야 합니다. 각자의 작업을 완료했음을 `CountDownLatch` 객체에 알려야 하기 때문입니다. 이 통지 메커니즘은 `CountDownLatch.countDown()` 메서드로 이루어지며, 이 메서드를 한 번 호출할 때마다 생성자에서 초기화한 count 값이 1 감소합니다. 따라서 N개의 스레드가 모두 이 메서드를 호출하면 count 값이 0이 되고, 그러면 메인 스레드가 `await()` 메서드를 통과해 자신의 작업을 재개할 수 있습니다.

한 마디 덧붙이면, `CountDownLatch`의 `await()` 메서드는 잘못 사용하면 데드락이 생기기 쉽습니다. 예를 들어 위 코드의 for 루프를 다음과 같이 바꾸면 됩니다.

```java
for (int i = 0; i < threadCount-1; i++) {
.......
}
```

이렇게 하면 `count` 값이 0이 될 방법이 없어져 계속 대기하게 됩니다.

### CyclicBarrier(순환 배리어)

#### 소개

`CyclicBarrier`와 `CountDownLatch`는 매우 비슷하며, 마찬가지로 스레드 간 카운트 기반 대기를 구현할 수 있지만 `CountDownLatch`보다 기능이 더 복잡하고 강력합니다. 주요 활용 상황은 `CountDownLatch`와 비슷합니다.

> `CountDownLatch`의 구현은 AQS를 기반으로 하지만, `CyclicBarrier`는 `ReentrantLock`(`ReentrantLock`도 AQS 동기화기에 속합니다)과 `Condition`을 기반으로 합니다.

`CyclicBarrier`의 문자 그대로의 의미는 순환해서 사용할 수 있는(Cyclic) 장벽(Barrier)입니다. 이것이 하는 일은 한 무리의 스레드가 장벽(동기화 지점이라고도 함)에 도착하면 블로킹시키고, 마지막 스레드가 장벽에 도착해야 비로소 장벽이 열려 장벽에 막혀 있던 모든 스레드가 계속 일하게 하는 것입니다.

#### 원리

`CyclicBarrier`는 내부적으로 `count` 변수를 카운터로 사용하며, `count`의 초기값은 `parties` 속성의 초기화 값입니다. 스레드가 배리어에 도착할 때마다 카운터를 1 감소시킵니다. count 값이 0이 되면 이번 세대(generation)의 마지막 스레드가 배리어에 도착했다는 뜻이므로, 생성자에 전달한 작업을 실행하려 시도합니다.

```java
//한 번에 가로막는 스레드 수
private final int parties;
//카운터
private int count;
```

이제 소스 코드와 함께 간단히 살펴보겠습니다.

1、`CyclicBarrier`의 기본 생성자는 `CyclicBarrier(int parties)`이며, 인자는 배리어가 가로막는 스레드 수를 나타냅니다. 각 스레드는 `await()` 메서드를 호출해 `CyclicBarrier`에 자신이 배리어에 도착했음을 알리고, 그러면 현재 스레드는 블로킹됩니다.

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

여기서 `parties`는 가로막을 스레드의 수를 나타내며, 가로막힌 스레드 수가 이 값에 도달하면 배리어를 열어 모든 스레드를 통과시킵니다.

2、`CyclicBarrier` 객체가 `await()` 메서드를 호출하면 실제로는 `dowait(false, 0L)` 메서드가 호출됩니다. `await()` 메서드는 배리어를 세워 스레드를 막는 동작과 같으며, 가로막힌 스레드 수가 `parties` 값에 도달해야 배리어가 열리고 스레드들이 통과해 실행될 수 있습니다.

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
    // 스레드 수 또는 요청 수가 count에 도달해야 await 이후의 메서드가 실행된다. 위 예제에서 count 값은 5이다.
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

            // 스레드가 인터럽트되었으면 예외를 던진다
            if (Thread.interrupted()) {
                breakBarrier();
                throw new InterruptedException();
            }
            // count를 1 감소
            int index = --count;
            // count가 0으로 줄어들면 마지막 스레드가 배리어에 도착했다는 뜻이며, await 이후의 메서드를 실행할 수 있는 조건에 도달한 것이다
            if (index == 0) {  // tripped
                boolean ranAction = false;
                try {
                    final Runnable command = barrierCommand;
                    if (command != null)
                        command.run();
                    ranAction = true;
                    // count를 parties 속성의 초기화 값으로 재설정한다
                    // 앞서 대기하던 스레드를 깨운다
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

#### 실전

예제 1:

```java
public class CyclicBarrierExample1 {
  // 요청 수
  private static final int threadCount = 550;
  // 동기화가 필요한 스레드 수
  private static final CyclicBarrier cyclicBarrier = new CyclicBarrier(5);

  public static void main(String[] args) throws InterruptedException {
    // 스레드 풀 생성
    ExecutorService threadPool = Executors.newFixedThreadPool(10);

    for (int i = 0; i < threadCount; i++) {
      final int threadNum = i;
      Thread.sleep(1000);
      threadPool.execute(() -> {
        try {
          test(threadNum);
        } catch (InterruptedException e) {
          // TODO Auto-generated catch block
          e.printStackTrace();
        } catch (BrokenBarrierException e) {
          // TODO Auto-generated catch block
          e.printStackTrace();
        }
      });
    }
    threadPool.shutdown();
  }

  public static void test(int threadnum) throws InterruptedException, BrokenBarrierException {
    System.out.println("threadnum:" + threadnum + "is ready");
    try {
      /**60초 동안 대기하여 하위 스레드가 완전히 실행을 마치도록 보장한다*/
      cyclicBarrier.await(60, TimeUnit.SECONDS);
    } catch (Exception e) {
      System.out.println("-----CyclicBarrierException------");
    }
    System.out.println("threadnum:" + threadnum + "is finish");
  }

}
```

실행 결과는 다음과 같습니다.

```plain
threadnum:0is ready
threadnum:1is ready
threadnum:2is ready
threadnum:3is ready
threadnum:4is ready
threadnum:4is finish
threadnum:0is finish
threadnum:1is finish
threadnum:2is finish
threadnum:3is finish
threadnum:5is ready
threadnum:6is ready
threadnum:7is ready
threadnum:8is ready
threadnum:9is ready
threadnum:9is finish
threadnum:5is finish
threadnum:8is finish
threadnum:7is finish
threadnum:6is finish
......
```

스레드 수, 즉 요청 수가 우리가 정의한 5개에 도달했을 때 `await()` 메서드 이후의 메서드가 실행되는 것을 볼 수 있습니다.

또한 `CyclicBarrier`는 더 고급 생성자 `CyclicBarrier(int parties, Runnable barrierAction)`도 제공합니다. 스레드가 배리어에 도착했을 때 `barrierAction`을 우선 실행하게 하여 더 복잡한 비즈니스 상황을 처리하기 편하게 해 줍니다.

예제 2:

```java
public class CyclicBarrierExample2 {
  // 요청 수
  private static final int threadCount = 550;
  // 동기화가 필요한 스레드 수
  private static final CyclicBarrier cyclicBarrier = new CyclicBarrier(5, () -> {
    System.out.println("------스레드 수가 도달하면 우선 실행------");
  });

  public static void main(String[] args) throws InterruptedException {
    // 스레드 풀 생성
    ExecutorService threadPool = Executors.newFixedThreadPool(10);

    for (int i = 0; i < threadCount; i++) {
      final int threadNum = i;
      Thread.sleep(1000);
      threadPool.execute(() -> {
        try {
          test(threadNum);
        } catch (InterruptedException e) {
          // TODO Auto-generated catch block
          e.printStackTrace();
        } catch (BrokenBarrierException e) {
          // TODO Auto-generated catch block
          e.printStackTrace();
        }
      });
    }
    threadPool.shutdown();
  }

  public static void test(int threadnum) throws InterruptedException, BrokenBarrierException {
    System.out.println("threadnum:" + threadnum + "is ready");
    cyclicBarrier.await();
    System.out.println("threadnum:" + threadnum + "is finish");
  }

}
```

실행 결과는 다음과 같습니다.

```plain
threadnum:0is ready
threadnum:1is ready
threadnum:2is ready
threadnum:3is ready
threadnum:4is ready
------스레드 수가 도달하면 우선 실행------
threadnum:4is finish
threadnum:0is finish
threadnum:2is finish
threadnum:1is finish
threadnum:3is finish
threadnum:5is ready
threadnum:6is ready
threadnum:7is ready
threadnum:8is ready
threadnum:9is ready
------스레드 수가 도달하면 우선 실행------
threadnum:9is finish
threadnum:5is finish
threadnum:6is finish
threadnum:8is finish
threadnum:7is finish
......
```

## 참고 자료

- Java 동시성의 AQS 상세 해설(중국어 글): <https://www.cnblogs.com/waterystone/p/4920797.html>
- ReentrantLock의 구현으로 보는 AQS의 원리와 응용(중국어 글): <https://tech.meituan.com/2019/12/05/aqs-theory-and-apply.html>

```

```
