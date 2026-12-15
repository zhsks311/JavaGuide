---
title: "데드락 상세 설명: 네 가지 필요 조건, Java 데드락 추적, 데이터베이스 데드락 처리"
description: 데드락에 관한 자주 나오는 면접 질문 정리입니다. 데드락의 정의와 네 가지 필요 조건에서 출발해 Java synchronized, ReentrantLock, ThreadMXBean, jstack, jcmd, JConsole, 그리고 PostgreSQL, MySQL 데이터베이스 데드락 추적과 트랜잭션 재시도 실무를 다룹니다.
category: 컴퓨터 기초
tag:
  - 운영체제
  - Java 동시성
  - 데이터베이스
head:
  - - meta
    - name: keywords
      content: 데드락,Deadlock,데드락 네 가지 필요 조건,Java 데드락,스레드 데드락,synchronized,ReentrantLock,ThreadMXBean,jstack,jcmd,JConsole,데이터베이스 데드락,MySQL 데드락,PostgreSQL 데드락,운영체제 면접 질문,Java 동시성 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/operating-system/dead-lock.md

스레드 A는 이미 리소스 1을 확보했고, 스레드 B도 리소스 2를 확보했습니다. 그런데 스레드 A가 다음으로 나아가려면 리소스 2가 필요하고, 스레드 B가 다음으로 나아가려면 리소스 1이 필요합니다.

두 스레드 모두 예외를 던지지 않았고, CPU가 꽉 찬 것도 아닙니다. 운영 환경에서 보이는 현상은 요청 몇 개가 계속 응답하지 않고, 스레드 풀의 워커 스레드가 조금씩 점유되어 가는 정도일 수 있습니다.

이런 문제가 골치 아픈 이유는 바로 여기에 있습니다. 프로그램이 "잘못 계산한" 것이 아니라, 스스로 풀 수 없는 대기 체인에 걸려 멈춘 것이기 때문입니다.

스레드 데드락이란 바로 이런 상황을 말합니다. 일군의 스레드가 서로 상대가 리소스를 해제하기를 기다리고, 대기 관계가 순환 고리를 이루어, 그 안의 어떤 스레드도 스스로는 계속 실행할 수 없게 되는 것입니다.

이 스레드들이 하필 주문, 결제, 재고 같은 핵심 흐름을 맡고 있다면, 외부에서 보이는 것은 어떤 스레드 하나가 `BLOCKED`된 정도가 아니라 API 타임아웃, 큐 적체, 심지어 프로세스가 좀처럼 깨끗하게 종료되지 않는 현상입니다.

![데드락 시나리오 도식: 스레드 A는 resource1을 가진 채 resource2를 기다리고, 스레드 B는 resource2를 가진 채 resource1을 기다려 대기 체인이 순환 고리를 이룸](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/dead-lock-deadlock-scenario.png)

범위를 조금 넓히면, 데드락은 Java 스레드만의 문제가 아닙니다. 프로세스, 데이터베이스 트랜잭션, 분산 작업도 서로 리소스를 점유한 채 계속 기다리면 같은 모양으로 멈출 수 있습니다. 여기서 말하는 리소스도 운영체제 교재에 나오는 프린터나 테이프 드라이브일 필요는 없습니다. Java 객체 모니터, `ReentrantLock`, 데이터베이스 행 락, 분산 락, 커넥션 풀의 커넥션, 스레드 풀의 워커 스레드, 심지어 파이프 버퍼까지 모두 리소스가 될 수 있습니다.

뒤에서 Java 코드로 시연하는 이유는 이런 예제가 가장 재현하기 쉽기 때문입니다. 하지만 데드락은 Java 전용 문제가 아니라는 점을 기억해야 합니다. 시스템에 독점 리소스, 보유한 채 계속 대기, 리소스의 강제 회수 불가, 순환하는 대기 관계가 동시에 나타나면 스레드, 프로세스, 트랜잭션 모두 빠져들 수 있습니다.

mutex, semaphore, condition variable, futex 같은 동기화 프리미티브의 역할 경계를 먼저 정리하고 싶다면 [운영체제 락과 동기화 메커니즘 상세 설명: mutex, semaphore, condition variable, spinlock, futex](cs-basics--operating-system--os-lock-and-sync.md)를 먼저 보세요. 이 데드락 특집은 대기 관계가 어떻게 순환 고리를 이루는지, 그리고 운영 환경에서 어떻게 추적하고 복구하는지에 초점을 맞춥니다.

이 글은 추적할 때 더 자주 쓰는 순서로 진행합니다. 먼저 대기 사이클이 어떻게 형성되는지 보고, 이어서 네 가지 필요 조건, Java 재현 코드, 자원 할당 그래프, 처리 전략을 살펴본 뒤, 마지막으로 운영 환경에서 스레드 스택을 어떻게 수집하고 데이터베이스 락을 어떻게 보는지로 마무리합니다.

## 데드락은 어떻게 멈추는가?

먼저 동시성 프로그래밍에서 가장 흔한 시나리오를 봅시다. 시스템에 스레드 두 개와 리소스 두 개가 있습니다.

- 스레드 A는 리소스 1을 먼저 확보한 뒤 리소스 2를 요청합니다.
- 스레드 B는 리소스 2를 먼저 확보한 뒤 리소스 1을 요청합니다.

두 스레드가 마침 엇갈려 실행되면 다음과 같은 상태가 됩니다.

- 스레드 A는 리소스 1을 보유하고 리소스 2를 기다립니다.
- 스레드 B는 리소스 2를 보유하고 리소스 1을 기다립니다.

스레드 A가 계속 실행하려면 스레드 B가 리소스 2를 해제하기를 기다려야 하고, 스레드 B가 계속 실행하려면 스레드 A가 리소스 1을 해제하기를 기다려야 합니다. 양쪽 모두 상대가 먼저 움직이기를 기다리지만, 누구도 리소스를 해제하는 지점까지 계속 실행할 기회를 얻지 못합니다.

따라서 데드락과 "오래 기다리는 것"은 다른 문제입니다. 일반적인 블로킹에는 자연스럽게 풀릴 기회가 있습니다. 다른 스레드가 락을 해제하거나, 트랜잭션이 커밋되거나, 네트워크 I/O가 돌아오면 뒤의 스레드가 계속 실행됩니다. 데드락에는 순환 고리가 하나 더 있고, 고리 위의 모든 참여자가 다른 참여자가 먼저 리소스를 해제하기를 기다립니다.

추적할 때 오판하기 쉬운 점도 하나 있습니다. **데드락에 반드시 높은 CPU가 따르는 것은 아닙니다**. 많은 경우 스레드는 조용히 `BLOCKED`나 `WAITING`에 멈춰 있고 CPU는 오히려 낮습니다. API 타임아웃, 스레드 풀 포화, 데이터베이스 커넥션 고갈이 발생했을 때 CPU는 단서 중 하나일 뿐이며 유일한 판단 근거로 삼아서는 안 됩니다.

## 데드락의 네 가지 필요 조건

운영체제 교재는 보통 Coffman 조건을 설명합니다. 데드락이 발생하려면 다음 네 가지 조건이 동시에 성립해야 합니다.

| 조건                                | 의미                                              | Java나 데이터베이스에서의 대응                       |
| ----------------------------------- | ------------------------------------------------- | ---------------------------------------------------- |
| 상호 배제                           | 어떤 리소스는 같은 시점에 하나의 실행 단위만 점유할 수 있음 | `synchronized` 락 객체, 행 수준 배타 락, 독점 파일 락 |
| 점유와 대기(Hold and Wait)          | 일부 리소스를 가진 채 다른 리소스를 계속 기다림   | 스레드가 `resource1`을 보유한 채 `resource2`를 계속 요청 |
| 비선점                              | 리소스를 외부에서 강제로 빼앗을 수 없고 보유자만 해제할 수 있음 | Java 내장 락은 다른 스레드가 직접 빼앗을 수 없음 |
| 순환 대기                           | 대기 관계가 순환 고리를 이룸                      | 스레드 1이 스레드 2를 기다리고, 스레드 2가 다시 스레드 1을 기다림 |

![데드락 네 가지 필요 조건 도식: 상호 배제, 점유와 대기, 비선점, 순환 대기가 동시에 성립해야 데드락이 형성됨](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/dead-lock-four-conditions.png)

이 표를 "그중 하나만 만족해도 데드락"이라는 목록으로 받아들이면 안 됩니다. 표가 실제로 말하는 것은 네 가지가 동시에 나타나야 데드락이 발생할 조건이 갖춰진다는 점이며, 어느 하나라도 빠지면 대기 사이클이 닫히기 어렵다는 것입니다.

비즈니스 코드를 작성할 때 가장 손대기 쉬운 것은 2번과 4번 조건입니다.

상호 배제는 대개 피할 수 없습니다. 같은 행의 재고, 같은 계좌의 잔액, 같은 공유 메모리 영역은 원래 여러 스레드가 동시에 마구 쓰면 안 됩니다. 비선점도 억지로 바꾸기 어렵습니다. 락이 보호하는 것은 아직 완료되지 않은 상태인 경우가 많아서, 거칠게 빼앗으면 반쪽짜리 결과물이 남을 수 있기 때문입니다. 이에 비해 스레드가 리소스를 한 번에 모두 확보하게 하거나, 모든 진입점이 같은 순서로 락을 잡도록 규정하는 것은 팀이 지킬 수 있는 코드 규칙으로 만들기가 더 쉽습니다.

## Java로 데드락 재현하기

아래 코드는 첫 번째 그림을 Java로 옮긴 것입니다. `Object` 두 개가 각각 리소스 1과 리소스 2 역할을 하고, 두 스레드가 반대 순서로 `synchronized`에 진입합니다.

`Thread.sleep(1000)`은 데드락의 원인이 아니라, 두 스레드가 엇갈려 실행되는 구간을 넓혀서 문제를 더 쉽게 재현하게 해 줄 뿐입니다.

```java
public class DeadLockDemo {
    private static final Object resource1 = new Object();
    private static final Object resource2 = new Object();

    public static void main(String[] args) {
        new Thread(() -> {
            synchronized (resource1) {
                System.out.println(Thread.currentThread() + "get resource1");
                try {
                    Thread.sleep(1000);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                System.out.println(Thread.currentThread() + "waiting get resource2");
                synchronized (resource2) {
                    System.out.println(Thread.currentThread() + "get resource2");
                }
            }
        }, "스레드 1").start();

        new Thread(() -> {
            synchronized (resource2) {
                System.out.println(Thread.currentThread() + "get resource2");
                try {
                    Thread.sleep(1000);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                System.out.println(Thread.currentThread() + "waiting get resource1");
                synchronized (resource1) {
                    System.out.println(Thread.currentThread() + "get resource1");
                }
            }
        }, "스레드 2").start();
    }
}
```

전형적인 출력 한 가지는 다음과 같습니다.

```text
Thread[스레드 1,5,main]get resource1
Thread[스레드 2,5,main]get resource2
Thread[스레드 1,5,main]waiting get resource2
Thread[스레드 2,5,main]waiting get resource1
```

프로그램은 여기서 멈춥니다. `sleep()`은 언젠가 끝나며, 실제로 막힌 것은 두 번째 `synchronized`입니다. 스레드 1은 `resource2`에 들어가지 못하고, 스레드 2는 `resource1`에 들어가지 못합니다.

이 현장을 앞의 네 가지 조건에 대입해 봅시다.

- 상호 배제: `resource1`과 `resource2`는 같은 시점에 하나의 스레드만 보유할 수 있습니다.
- 점유와 대기: 스레드 1은 `resource1`을 쥔 채 `resource2`를 기다리고, 스레드 2는 `resource2`를 쥔 채 `resource1`을 기다립니다.
- 비선점: Java는 스레드 1의 손에서 `resource1`을 강제로 빼앗지 않습니다.
- 순환 대기: 스레드 1이 스레드 2를 기다리고, 스레드 2가 다시 스레드 1을 기다립니다.

네 가지 조건이 모두 맞아떨어졌고, 남은 것은 스케줄링 타이밍뿐입니다. 발생이 타이밍에 달려 있기 때문에, 어떤 데드락은 운영 환경에서 매번 재현되지 않습니다. 부하 테스트를 열 번 돌려도 한두 번만 멈출 수 있습니다.

**이 코드를 어떻게 고치면 데드락 문제가 없을까요?**

가장 직접적인 수정은 락을 잡는 순서를 고정하는 것입니다. 모든 스레드가 먼저 `resource1`을 잡고 그다음 `resource2`를 잡으면 대기 체인이 출발점으로 돌아올 기회가 없습니다.

```java
public class OrderedLockDemo {
    private static final Object resource1 = new Object();
    private static final Object resource2 = new Object();

    public static void main(String[] args) {
        Runnable task = () -> {
            synchronized (resource1) {
                System.out.println(Thread.currentThread() + "get resource1");

                synchronized (resource2) {
                    System.out.println(Thread.currentThread() + "get resource2");
                }
            }
        };

        new Thread(task, "스레드 1").start();
        new Thread(task, "스레드 2").start();
    }
}
```

이 수정이 깨뜨리는 것은 "순환 대기"입니다. 모든 코드 경로가 같은 순서를 지키기만 하면 A가 B를 기다리고 B가 다시 A를 기다리는 순환 고리가 나타나지 않습니다.

어려운 점은 "모든 코드 경로"에 있습니다. 작은 예제에는 락이 두 개뿐이라 한눈에 다 볼 수 있지만, 비즈니스 시스템에서는 락이 주문, 재고, 결제 같은 여러 모듈에 흩어져 있을 수 있습니다. A 경로는 주문 락을 먼저 잡고 재고 락을 잡는데 B 경로는 재고 락을 먼저 잡고 주문 락을 잡는다면, 각 메서드만 보면 합리적으로 보여도 조합했을 때 문제가 생깁니다.

실제 프로젝트에서는 다음 몇 가지를 동시성 코드의 체크리스트에 넣을 것을 더 권합니다.

- 리소스에는 안정적인 순서가 있어야 합니다. 비즈니스 ID, 데이터베이스 기본 키, 계좌 번호처럼 변하지 않는 값으로 정렬할 수 있고, 객체 해시처럼 비즈니스 순서를 표현하기에 적합하지 않은 것에 의존해서는 안 됩니다.
- 락 안에서는 꼭 필요한 상태 수정만 합니다. RPC, 느린 SQL, 파일 I/O 같은 작업은 가능한 한 락 밖으로 빼야 하며, 그렇지 않으면 느린 호출 한 번이 대기 체인을 길게 늘입니다.
- 리소스를 다 모으지 못하면 빠져나옵니다. A는 잡았는데 B를 못 잡았다면, A를 쥔 채 B를 계속 기다리는 것보다 A를 해제하고 재시도하는 편이 더 안전합니다.
- 비즈니스가 실패를 허용한다면 `tryLock(timeout, unit)`으로 대기에 상한을 두어, 스레드가 무한정 매달리지 않게 합니다.
- 두 락이 항상 함께 등장한다면 더 굵은 락 하나로 합치는 것도 고려해 봅니다. 동시성은 떨어지지만 대신 정확성을 증명하기가 쉬워집니다.

마지막 항목은 다소 "후퇴"처럼 보이지만 엔지니어링에서는 자주 유용합니다. 락을 너무 잘게 쪼갠다고 더 고급인 것은 아닙니다. 여러 상태가 본래 강하게 연관되어 있다면 쪼개는 것이 오히려 데드락의 여지를 만듭니다.

## 자원 할당 그래프와 대기 그래프

운영체제 교재에서는 데드락을 그릴 때 자원 할당 그래프를 자주 씁니다. 그래프에는 사실 두 종류만 있습니다.

- 프로세스 또는 스레드 노드.
- 리소스 노드.

화살표도 두 종류입니다.

- 스레드에서 리소스로 향하는 화살표는 스레드가 그 리소스를 기다리고 있음을 나타냅니다.
- 리소스에서 스레드로 향하는 화살표는 리소스가 그 스레드에 할당되었음을 나타냅니다.

먼저 가장 쓸모 있는 결론은 이것입니다. 그래프에 사이클이 없으면 데드락도 없습니다.

그래프에 사이클이 있다고 해서 바로 단정할 수는 없고, 리소스 인스턴스 수를 봐야 합니다.

- 리소스 종류마다 인스턴스가 1개뿐이라면 사이클은 곧 데드락을 뜻합니다.
- 리소스 종류마다 인스턴스가 여러 개라면 사이클은 데드락이 발생할 수 있음을 뜻할 뿐이며, 먼저 작업을 마치고 리소스를 해제할 수 있는 스레드가 있는지 계속 판단해야 합니다.

데이터베이스 행 락을 예로 들어 봅시다. 트랜잭션 T1이 주문 `id=1`을 이미 잠그고 이어서 `id=2`를 업데이트하려 하고, 트랜잭션 T2가 먼저 `id=2`를 잠근 뒤 돌아와 `id=1`을 업데이트하려 합니다. 이때 리소스 노드를 먼저 빼고 트랜잭션 사이의 대기 관계만 볼 수 있습니다.

```text
T1 -> T2
T2 -> T1
```

"누가 누구를 기다리는가"만 남긴 이런 그래프를 대기 그래프(Wait-for Graph)라고 하며, 자원 할당 그래프를 단순화한 것으로 볼 수 있습니다. Java 스레드 데드락, 데이터베이스 데드락 감지, Linux lockdep 모두 비슷한 그래프 사고를 사용하지만 쓰이는 시점이 다릅니다. 데이터베이스는 보통 트랜잭션이 실제로 블록된 뒤에 대기 사이클을 검사하고, lockdep은 락 획득 순서를 기록해 어떤 순서 조합이 순환 고리를 이룰 수 있는지 미리 발견하는 쪽에 가깝습니다.

![자원 할당 그래프와 대기 그래프 도식: 자원 할당 그래프는 스레드와 리소스 노드를 포함하고, 대기 그래프는 스레드 사이의 대기 관계만 남김](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/dead-lock-resource-allocation-graph.png)

## 예방, 회피, 감지, 복구

데드락 처리를 이야기할 때는 예방, 회피, 감지, 복구라는 네 단어를 자주 보게 됩니다. 이름은 비슷하지만 개입하는 시점이 서로 다릅니다.

비즈니스 코드에서 가장 흔한 것은 예방입니다. 예를 들어 락 순서를 통일하고 락 보유 시간을 줄입니다. 데이터베이스는 트랜잭션을 롤백할 수 있으므로 감지와 복구를 더 선호합니다. 은행원 알고리즘은 "회피"에 속하며 안전 상태를 이해하기에는 매우 좋지만, 일반적인 백엔드 서비스가 실제로 그대로 구현하는 경우는 드뭅니다.

| 방법 | 방식                                                   | 비용                                   | 엔지니어링에서의 흔한 정도                     |
| ---- | ------------------------------------------------------ | -------------------------------------- | ---------------------------------------------- |
| 예방 | 데드락 네 조건 중 하나를 깨서 구조적으로 데드락이 성립하지 않게 함 | 동시성이 낮아지거나 코딩 제약이 늘어날 수 있음 | 매우 흔함                                |
| 회피 | 리소스를 할당하기 전에 이번 할당이 시스템을 위험 상태로 몰고 가지 않는지 판단 | 리소스 요구량을 미리 알아야 하고 검사 비용이 큼 | 교재에서는 자주 다루지만 범용 시스템에서는 드묾 |
| 감지 | 데드락 발생을 허용하고 주기적으로 또는 필요할 때 대기 사이클을 검사 | 감지 자체에 비용이 있음                | 데이터베이스, JVM 도구, 커널 디버깅에서 흔함   |
| 복구 | 데드락을 감지한 뒤 종료, 롤백 또는 리소스 선점을 수행  | 이미 완료한 작업을 버릴 수 있음        | 데이터베이스 트랜잭션에서 비교적 자연스러움    |

![데드락 처리 전략 도식: 예방, 회피, 감지, 복구 네 가지 방법의 작용 위치와 엔지니어링에서의 흔한 정도](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/dead-lock-strategies.png)

### 데드락 예방

예방이 하는 일은 단순합니다. 네 가지 필요 조건이 동시에 갖춰지지 않게 하는 것입니다.

**상호 배제 깨기**: 리소스를 공유 가능하게 바꿉니다. 읽기 전용 데이터, 불변 객체, 락 프리 자료구조, append-only 로그는 모두 상호 배제의 필요를 줄여 줍니다. 하지만 이 길은 막힌 경우가 많습니다. 같은 행의 재고 차감, 같은 파일의 쓰기 위치, 같은 사용자의 잔액은 본래 여러 실행 단위가 마음대로 동시에 수정하면 안 되기 때문입니다.

**점유와 대기 깨기**: 리소스를 한 번에 모두 확보하거나, 하나도 확보하지 않습니다. 그러면 "손에 A를 쥐고 B를 계속 기다리는" 상태가 나타나지 않습니다. 대가도 분명합니다. 리소스 활용률이 떨어질 수 있고, 호출하는 쪽이 자신이 필요한 리소스가 정확히 무엇인지 미리 알아야 합니다.

**비선점 깨기**: 새 리소스를 얻지 못하면 이미 가진 리소스를 스스로 해제하고 잠시 후 다시 시도합니다. Java 내장 락은 타임아웃 획득을 지원하지 않고 다른 스레드가 강제로 철회할 수도 없습니다. `Lock` 인터페이스가 제공하는 `tryLock()`으로 "기다려도 얻지 못하면 빠져나온다"는 로직을 코드에 쓸 수 있습니다.

```java
boolean gotA = false;
boolean gotB = false;

try {
    gotA = lockA.tryLock(100, TimeUnit.MILLISECONDS);
    if (!gotA) {
        return;
    }

    gotB = lockB.tryLock(100, TimeUnit.MILLISECONDS);
    if (!gotB) {
        return;
    }

    // 두 락을 모두 얻은 뒤에 공유 상태를 처리한다
    updateSharedState();
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
    // 인터럽트 신호를 삼키지 말 것. 반환할지 예외를 던질지는 비즈니스가 결정한다.
} finally {
    if (gotB) {
        lockB.unlock();
    }
    if (gotA) {
        lockA.unlock();
    }
}
```

이 코드의 장점은 무한정 기다리지 않는다는 점입니다. 단점도 분명히 봐야 합니다. 대기가 실패 반환으로 바뀌었을 뿐이므로, 이후 어떻게 재시도할지, 재시도를 허용할지, 멱등성 키가 있는지는 모두 비즈니스가 직접 처리해야 합니다. 그렇지 않으면 데드락은 사라졌어도 빈번한 실패나 라이브락이 찾아옵니다.

**순환 대기 깨기**: 리소스에 안정적인 순서를 매기고, 모든 스레드가 그 순서대로만 요청하게 합니다. 백엔드 비즈니스에서 가장 흔한 예는 여러 데이터베이스 행을 일괄 업데이트할 때 먼저 기본 키로 정렬한 뒤 하나씩 업데이트하는 것입니다.

### 데드락 회피

데드락 회피는 네 가지 조건을 직접 해체하지 않고, 리소스를 할당하기 전에 먼저 묻습니다. 이번에 할당해 주고 나면 시스템이 "모두가 차례로 완료할 수 있는" 순서를 여전히 찾을 수 있는가?

교재에서 가장 전형적인 것은 은행원 알고리즘입니다. 각 프로세스가 최대 리소스 요구량을 미리 선언해야 하고, 시스템은 리소스를 할당하기 전마다 안전성 검사를 수행합니다.

- 할당한 뒤에도 안전 시퀀스가 존재하면 할당을 허용합니다.
- 할당한 뒤 안전 시퀀스를 찾을 수 없으면 요청한 쪽을 먼저 대기시킵니다.

안전 상태는 데드락으로 이어지지 않습니다. 불안전 상태가 곧 데드락인 것은 아니고, 이후에 데드락에 빠질 수 있다는 뜻일 뿐입니다.

은행원 알고리즘은 "안전 상태"를 이해하는 데는 적합하지만 일반 비즈니스 서비스에서 직접 쓰는 경우는 드뭅니다. 이유는 어렵지 않습니다. 대부분의 프로그램은 최대 리소스 요구량을 미리 명확히 말하기 어렵고, 요청 순서도 비즈니스 분기에 따라 달라집니다. 할당 때마다 전역 검사를 하는 비용도 낮지 않습니다.

### 데드락 감지

감지의 발상은 방향이 다릅니다. 시스템을 먼저 정상적으로 운영하다가, 스레드나 트랜잭션이 실제로 서로 대기에 걸리면 그때 대기 사이클을 찾습니다.

데이터베이스는 이 방식이 잘 맞습니다. 트랜잭션에는 원래 롤백 경계가 있으므로, 데드락을 발견하면 트랜잭션 하나를 골라 롤백하고 다른 트랜잭션이 계속 실행되게 할 수 있습니다. 애플리케이션 쪽에서 할 일은 이런 오류를 식별하고 트랜잭션 전체를 재시도할지 결정하는 것입니다.

Java 프로세스 안에서도 진단할 수 있습니다. JDK는 `ThreadMXBean`을 제공합니다.

```java
import java.lang.management.ManagementFactory;
import java.lang.management.ThreadInfo;
import java.lang.management.ThreadMXBean;

public class DeadlockDetector {
    public static void printDeadlocks() {
        ThreadMXBean bean = ManagementFactory.getThreadMXBean();
        long[] threadIds = bean.findDeadlockedThreads();

        if (threadIds == null || threadIds.length == 0) {
            System.out.println("No deadlock found");
            return;
        }

        ThreadInfo[] threadInfos = bean.getThreadInfo(threadIds, true, true);
        for (ThreadInfo threadInfo : threadInfos) {
            System.out.println(threadInfo);
        }
    }
}
```

`findDeadlockedThreads()`는 객체 모니터를 검사할 수 있고, `java.util.concurrent`의 ownable synchronizer도 포함합니다. 이 메서드는 진단 도구나 임시 장애 추적 스크립트에 넣는 데 더 적합하며, 비즈니스 메인 흐름에 고빈도로 넣기에는 적절하지 않습니다. 이런 검사 자체에도 오버헤드가 있습니다.

한계도 분명히 해 두어야 합니다. 이 메서드는 JVM 내부에서 보이는 monitor와 ownable synchronizer만 볼 수 있습니다. 스레드 A가 Java 락을 쥔 채 데이터베이스 행 락을 기다리고, 스레드 B가 데이터베이스 행 락을 쥔 채 또 다른 애플리케이션 동작에서 막혀 있는 경우와 같은 시스템 간 대기 체인은 `ThreadMXBean`만으로는 온전히 볼 수 없습니다. 스레드 스택, 데이터베이스 락 뷰, 비즈니스 로그를 함께 대조해야 합니다.

운영 환경에서 더 흔한 방법은 스레드 스택을 직접 덤프하는 것입니다.

```bash
jcmd <pid> Thread.print -l
jstack -l <pid>
```

출력에 `Found one Java-level deadlock`, `waiting to lock`, `which is held by`가 나타나면 보통 대기 체인을 따라 비즈니스 코드를 역추적할 수 있습니다. 여기서는 `-l`을 붙일 것을 권합니다. 많은 프로젝트가 `ReentrantLock`, `ReentrantReadWriteLock` 같은 JUC 락을 쓰는데, `-l`이 없으면 ownable synchronizer 정보가 불완전할 수 있습니다.

로컬에서 재현할 때는 JConsole, VisualVM 같은 GUI 도구도 매우 유용합니다. JConsole을 예로 들면 먼저 JDK의 `bin` 디렉터리를 찾아 `jconsole`을 실행합니다.

![jconsole](https://oss.javaguide.cn/github/javaguide/java/concurrent/jdk-home-bin-jconsole.png)

대상 Java 프로세스에 연결한 뒤 "스레드" 탭으로 들어가 "데드락 감지"를 클릭합니다.

![jconsole 데드락 감지](https://oss.javaguide.cn/github/javaguide/java/concurrent/jconsole-check-deadlock.png)

대상 프로세스에 Java 스레드 데드락이 있다면 JConsole이 관련 스레드를 따로 나열해 줍니다.

![jconsole이 데드락을 감지한 모습](https://oss.javaguide.cn/github/javaguide/java/concurrent/jconsole-check-deadlock-done.png)

운영 환경에서는 대체로 여전히 `jcmd`, `jstack`을 우선 사용합니다. 이 명령들은 SSH로 실행할 수 있고 출력도 보관하기 쉽습니다. JConsole은 로컬 재현, 교육용 시연, 또는 테스트 환경에서 스레드 상태를 빠르게 볼 때 더 적합합니다. 운영 환경에서 JConsole을 원격으로 연결하려면 권한, 네트워크 노출, 실행 오버헤드를 추가로 고려해야 하므로, 많은 팀이 먼저 스레드 스택을 내보낸 뒤 오프라인으로 분석합니다.

애플리케이션이 Java 21+ 가상 스레드를 많이 사용한다면 한 가지 더 유의해야 합니다. 가상 스레드는 특정 OS 스레드에 장기간 묶여 있지 않으므로, 전통적인 `jstack`이나 `Thread.print`로 보이는 정보가 플랫폼 스레드만큼 직관적이지 않을 수 있습니다. 다음 명령으로 가상 스레드 덤프를 내보낼 수 있습니다.

```bash
jcmd <pid> Thread.dump_to_file -format=text thread-dump.txt
jcmd <pid> Thread.dump_to_file -format=json thread-dump.json
```

가상 스레드 덤프와 전통적인 스레드 덤프의 필드는 완전히 같지 않습니다. 객체 주소, 락, JNI 통계, 힙 통계 등 전통적인 스레드 덤프에서 흔히 보이는 정보가 모두 포함되지는 않을 수 있습니다. 추적할 때는 덤프 한 부만 보지 말고, 비즈니스 로그, JFR, 데이터베이스와 외부 의존성의 상태도 함께 봐야 합니다.

### 데드락 복구

복구는 감지보다 더 까다롭습니다. 시스템이 "누구를 희생시킬지" 결정해야 하기 때문입니다.

흔한 수단은 세 가지입니다.

- 데드락에 참여한 모든 실행 단위를 종료합니다.
- 하나씩 종료하면서 데드락이 해소되었는지 감지합니다.
- 일부 리소스를 선점하고, 계속 실행할 수 있는 상태로 롤백합니다.

데이터베이스 트랜잭션은 경계가 분명하고 롤백한 뒤 다시 실행할 수 있어서 복구에 적합합니다. 일반 Java 스레드는 훨씬 골치 아픕니다. 스레드가 락을 쥐고 있을 때 이미 메모리 상태를 반쯤 바꿨거나, 파일을 반쯤 썼거나, 원격 요청을 반쯤 보냈을 수 있으므로 직접 죽이는 것은 보통 바람직하지 않습니다. Java가 오래전부터 `Thread.stop()` 사용을 권장하지 않는 것도 이 때문입니다.

애플리케이션 코드가 더 해야 할 일은 스스로를 막다른 길에 써 넣지 않는 것입니다. 일단 멈추면 프로세스를 죽이는 것으로만 복구할 수 있는 상황을 피해야 합니다.

## 데이터베이스의 데드락

데이터베이스에서 데드락은 흔하며, 특히 여러 트랜잭션이 여러 행을 업데이트할 때 그렇습니다.

주문 테이블이 있다고 가정합니다.

```sql
CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  status VARCHAR(32) NOT NULL
);
```

두 트랜잭션이 다음과 같이 실행됩니다.

```sql
-- 트랜잭션 T1
BEGIN;
UPDATE orders SET status = 'PAID' WHERE id = 1;
UPDATE orders SET status = 'PAID' WHERE id = 2;
COMMIT;
```

```sql
-- 트랜잭션 T2
BEGIN;
UPDATE orders SET status = 'CANCELLED' WHERE id = 2;
UPDATE orders SET status = 'CANCELLED' WHERE id = 1;
COMMIT;
```

T1이 `id=1`을 먼저 잠그고 T2가 `id=2`를 먼저 잠갔다면, 이후 서로를 기다리게 됩니다.

데이터베이스는 보통 이 두 트랜잭션을 계속 매달아 두지 않습니다. PostgreSQL에는 `deadlock_timeout` 파라미터가 있으며 기본값은 `1s`입니다. 트랜잭션이 락을 이 시간 넘게 기다린 뒤에야 데이터베이스가 데드락 검사를 시작하는데, 대기 그래프를 구성하고 스캔하는 데도 비용이 들기 때문입니다. MySQL InnoDB는 기본적으로 데드락 감지가 켜져 있고, 대기 사이클을 발견하면 트랜잭션 하나를 롤백해 상황을 풀며 보통 수정한 행 수가 더 적은 트랜잭션을 선택하는 경향이 있습니다.

애플리케이션 계층은 두 가지를 맞춰 주어야 합니다.

첫째, 트랜잭션이 실패한 뒤 다시 실행할 수 있어야 합니다. PostgreSQL의 데드락 오류 코드는 SQLSTATE `40P01`이고, MySQL InnoDB는 데드락을 만나면 트랜잭션 전체를 롤백합니다. 애플리케이션은 이런 오류를 받으면 마지막 SQL 하나만 보충하는 것이 아니라 트랜잭션 전체를 다시 실행해야 합니다.

둘째, 락을 잡는 순서가 안정적이어야 합니다. 여러 행을 일괄 업데이트할 때는 먼저 기본 키나 유니크 비즈니스 키로 정렬하고, 모든 진입점이 같은 순서로 업데이트하게 합니다. 이 습관은 평범하지만 교차 대기를 크게 줄여 줍니다.

재시도하기 전에 비즈니스에 멱등성 능력이 있는지도 확인해야 합니다. 비교적 흔한 방법은 고유한 요청 번호, 비즈니스 일련번호, 상태 머신 검증을 사용하는 것입니다. 그렇지 않으면 데이터베이스는 데드락을 이미 처리했는데 애플리케이션 계층이 재시도 때문에 중복 결제나 중복 발송을 일으킬 수 있습니다.

데이터베이스 데드락을 줄이고 추적할 때는 먼저 다음 몇 가지 정보를 볼 수 있습니다.

- 트랜잭션은 가능한 한 짧게 유지하고, 트랜잭션 안에서 사용자 입력을 기다리거나, 느린 API를 호출하거나, 대용량 파일을 처리하지 않습니다.
- 인덱스가 올바라야 합니다. 그렇지 않으면 한 행을 업데이트하는데 더 많은 레코드를 스캔하고 잠글 수 있습니다.
- 불필요한 `SELECT ... FOR UPDATE`는 되도록 쓰지 않습니다.
- MySQL은 `SHOW ENGINE INNODB STATUS`로 가장 최근의 InnoDB 데드락 정보를 볼 수 있습니다. 데드락이 매우 빈번하다면 `innodb_print_all_deadlocks`를 켜서 모든 데드락 정보를 에러 로그에 기록하는 것을 고려할 수 있습니다.
- PostgreSQL은 에러 로그, `pg_locks`, `pg_stat_activity`를 함께 사용해 블로킹 관계를 조회할 수 있습니다.

PostgreSQL에서는 다음 쿼리로 현재 어떤 세션이 락을 기다리고 있는지, 그리고 어떤 pid에 의해 블록되어 있는지 먼저 볼 수 있습니다.

```sql
SELECT
    a.pid,
    a.usename,
    a.state,
    a.wait_event_type,
    a.wait_event,
    pg_blocking_pids(a.pid) AS blocking_pids,
    a.query
FROM pg_stat_activity a
WHERE a.wait_event_type = 'Lock';
```

이 SQL은 현재의 대기 관계만 볼 수 있습니다. 이미 발생한 데드락을 분석하려면 데이터베이스 에러 로그의 데드락 상세 정보로 돌아가 애플리케이션 로그의 traceId/requestId를 찾고, 두 트랜잭션이 각각 SQL을 실행한 순서를 복원해야 합니다.

데이터베이스 데드락은 "데이터베이스가 고장 났다"는 뜻이 아닙니다. 더 많은 경우, 애플리케이션 계층이 같은 리소스 묶음에 접근하는 순서가 충분히 안정적이지 않다고 알려 주는 신호입니다.

## 데드락, 기아, 라이브락은 어떻게 다른가?

이 개념들은 모두 "프로그램이 기대대로 앞으로 나아가지 않는다"는 모습으로 나타나지만, 현장은 크게 다릅니다.

| 문제     | 증상                                                       | 대표적인 원인                              |
| -------- | ---------------------------------------------------------- | ------------------------------------------ |
| 데드락   | 여러 실행 단위가 서로 기다려 순환 고리를 이룸              | 반대 순서의 락 획득, 트랜잭션의 교차 업데이트 |
| 기아     | 어떤 실행 단위가 오랫동안 리소스를 얻지 못하지만 시스템 전체는 계속 진행됨 | 지나치게 낮은 우선순위, 불공정 락 경쟁 |
| 라이브락 | 실행 단위가 계속 동작하지만 서로 양보만 해서 아무도 완료하지 못함 | 실패 후 동시에 재시도, 지나치게 동기화된 백오프 전략 |

![데드락, 기아, 라이브락 비교 도식: 데드락은 대기 사이클, 기아는 오랫동안 리소스를 얻지 못함, 라이브락은 계속 동작하지만 진전이 없음으로 나타남](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/dead-lock-deadlock-vs-starvation-livelock.png)

세 가지 장면으로 기억할 수 있습니다. 데드락은 좁은 다리 한가운데서 마주 선 두 차가 서로 후진하지 않는 것과 같고, 기아는 줄에서 계속 새치기하는 사람이 있어 맨 뒤의 사람이 영원히 차례를 못 받는 것과 같으며, 라이브락은 마주 걸어오던 두 사람이 매번 동시에 같은 쪽으로 비켜서 계속 엇갈리지 못하는 것과 같습니다.

추적할 때 "멈췄다"는 현상 하나만 보면 안 됩니다. 데드락은 대기 사이클을 찾아야 하고, 기아는 스케줄링이나 락 경쟁이 오랫동안 한쪽으로 치우쳐 있는지 봐야 하며, 라이브락은 재시도 로직이 모든 참여자를 같은 리듬에 묶어 두고 있는지 봐야 합니다.

## 멈춘 것처럼 보여도 데드락이 아닌 경우는?

운영 환경에는 데드락처럼 보이는 "멈춤"이 많지만, 끝까지 조사해 보면 대기 사이클이 없는 경우가 많습니다. 흔한 것은 다음과 같습니다.

- **스레드 풀 고갈**: 모든 워커 스레드가 느린 작업을 실행 중이라 새 요청이 줄을 설 수밖에 없는 경우.
- **커넥션 풀 고갈**: 스레드들이 모두 데이터베이스 커넥션을 기다리지만 서로 기다리는 순환 고리는 형성되지 않은 경우.
- **느린 SQL**: 스레드가 JDBC 호출에 멈춰 있고 데이터베이스가 아직 실행 중인 경우.
- **외부 서비스 타임아웃**: 스레드가 HTTP/RPC 호출에서 상대의 응답을 기다리며 멈춘 경우.
- **GC 또는 safepoint 정지**: 모든 Java 스레드가 짧은 시간 동안 멈추는 경우.
- **기아**: 일부 스레드가 오랫동안 리소스를 빼앗지 못하지만 시스템 전체는 계속 진행되는 경우.

데드락을 판단하는 핵심 증거는 "느리다"거나 "멈췄다"가 아니라 안정적인 대기 사이클을 찾을 수 있는가입니다.

## 운영 환경에서 Java 데드락은 어떻게 추적할까?

운영 환경의 API가 멈췄다면 서둘러 재시작하지 마세요. 프로세스가 아직 살아 있다면 가능한 한 먼저 스레드 스택과 현장 지표를 남겨 두어야 합니다.

### 1. 먼저 "전부 먹통"인지 확인하기

먼저 현상이 "스레드가 리소스를 해제하지 않는 것"에 집중되어 있는지 봅니다.

- 일부 API가 계속 타임아웃되지만 프로세스는 살아 있습니다.
- CPU는 높지 않은데 스레드 수, 커넥션 수, 요청 큐가 계속 쌓입니다.
- 스레드 풀의 활성 스레드가 오랫동안 가득 차 있고 큐가 줄지 않습니다.
- 데이터베이스 커넥션 풀의 커넥션이 점유된 채 해제되지 않습니다.

이런 현상은 서비스가 무언가를 기다리고 있음을 말해 줄 뿐 데드락임을 증명하기에는 부족합니다. 느린 SQL, 멈춘 외부 의존성, 부적절한 스레드 풀 설정도 비슷한 현장을 만들 수 있습니다.

### 2. 스레드 스택을 연속으로 2~3번 수집하기

스레드 스택은 10~30초 간격으로 몇 차례 연속해서 수집하는 것을 권장합니다. 한 번만 수집하면 순간적인 블로킹을 데드락으로 오판하기 쉽습니다.

```bash
jcmd <pid> Thread.print -l > thread-1.log
sleep 10
jcmd <pid> Thread.print -l > thread-2.log
sleep 10
jcmd <pid> Thread.print -l > thread-3.log
```

여러 번 수집한 스택의 가치는 비교에 있습니다. 세 번 모두 같은 락, 같은 커넥션 풀, 같은 비즈니스 코드에 멈춰 있다면 한 번의 스택보다 훨씬 신뢰할 수 있는 판단이 됩니다.

Java가 식별할 수 있는 스레드 데드락이라면 스레드 스택에 보통 데드락 정보가 직접 출력됩니다. 직접 출력되지 않더라도 많은 스레드가 같은 락 묶음, 같은 커넥션 풀 획득 로직, 같은 비즈니스 메서드에 오랫동안 멈춰 있는지 관찰할 수 있습니다.

### 3. `waiting to lock`을 따라 보유자 찾기

스레드 스택을 읽을 때는 먼저 다음 몇 가지 정보를 잡습니다.

- 스레드 이름과 스레드 상태. 예: `BLOCKED`, `WAITING`.
- 현재 기다리고 있는 락 객체.
- 현재 이미 보유한 락.
- 스택 최상단의 비즈니스 메서드.
- `parking to wait for`에 대응하는 `Lock` 또는 조건 큐.

A가 B가 보유한 락을 기다리고, B가 다시 A가 보유한 락을 기다리는 것이 보인다면 대기 사이클이 거의 드러난 것입니다.

`synchronized` 관련 데드락에서는 보통 `waiting to lock <...>`와 `locked <...>`가 보이고, `ReentrantLock` 같은 JUC 락에서는 보통 `parking to wait for <...>`가 보이며 `Locked ownable synchronizers`도 살펴봐야 합니다. 따라서 스택을 수집할 때는 `-l`을 붙이는 것을 권장합니다.

### 4. 코드로 돌아가 락 순서 확인하기

스택에서 비즈니스 메서드를 찾았다면 코드로 돌아가 다음 항목들을 확인합니다.

- 여러 진입점이 같은 락 묶음을 반대 순서로 획득하는 경우가 있는가.
- 락을 보유한 동안 외부 서비스나 데이터베이스를 호출하는가.
- 전역 `Map`, 싱글턴 객체, `Class` 객체처럼 범위가 지나치게 큰 객체를 잠그고 있는가.
- Java 락과 데이터베이스 트랜잭션 락을 섞어 써서 경로가 더 길어졌는가.
- 불공정 락, 무한 대기, 타임아웃 없는 획득을 사용했는가.

많은 데드락은 코드 한 줄이 단독으로 만드는 것이 아니라 두 호출 체인이 조합된 뒤에 나타납니다. A 경로와 B 경로를 각각 보면 말이 되지만, 함께 놓았을 때 비로소 순환 고리가 됩니다.

## 코드를 작성할 때 데드락을 줄이려면?

아래 몇 가지는 코드 리뷰에서 쓰는 체크 항목에 가까우며, 특히 다중 락, 다중 트랜잭션, 다중 리소스 업데이트 시나리오에 적합합니다.

### 락 획득 순서 고정하기

여러 사용자, 주문, 계좌를 동시에 다룰 때는 먼저 정렬한 다음 락을 잡습니다. 아래 송금 예제는 계좌 ID가 전역에서 유일하고 생성 후 바뀌지 않는다고 가정합니다.

```java
public void transfer(Account from, Account to, long amount) {
    if (from == to) {
        return;
    }

    Account first;
    Account second;
    int compare = Long.compare(from.id(), to.id());
    if (compare < 0) {
        first = from;
        second = to;
    } else if (compare > 0) {
        first = to;
        second = from;
    } else {
        throw new IllegalStateException("Account id must be unique");
    }

    synchronized (first) {
        synchronized (second) {
            from.withdraw(amount);
            to.deposit(amount);
        }
    }
}
```

이 예제에서는 A가 B에게 송금하든 B가 A에게 송금하든 ID가 작은 계좌를 먼저 잠그고 ID가 큰 계좌를 나중에 잠급니다. 순서가 고정되면 순환 대기에서 간선 하나가 사라집니다.

### 락을 쥔 채 느린 작업 하지 않기

락을 보유한 동안에는 다음 작업들을 가능한 한 하지 않아야 합니다.

- RPC 또는 HTTP 요청.
- 느린 SQL 또는 큰 트랜잭션.
- 파일 업로드와 다운로드.
- 메시지 큐의 응답 대기.
- 내부에서 락을 잡는지 알 수 없는 서드파티 코드 호출.

락은 공유 상태를 보호해야 하며, 비즈니스 흐름 전체를 감싸서는 안 됩니다. 미리 계산할 수 있는 데이터는 락 밖에서 계산하고, 락 안에는 가장 짧은 상태 전환만 남깁니다.

### 타임아웃과 실패 전략 사용하기

내장 락 `synchronized`에는 타임아웃 획득 기능이 없습니다. 비즈니스가 실패나 재시도를 허용한다면 `ReentrantLock.tryLock()`을 고려할 수 있습니다.

```java
try {
    if (!lock.tryLock(200, TimeUnit.MILLISECONDS)) {
        throw new IllegalStateException("시스템이 바쁩니다. 잠시 후 다시 시도해 주세요");
    }

    try {
        updateSharedState();
    } finally {
        lock.unlock();
    }
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
    throw new IllegalStateException("락을 획득하는 중 인터럽트되었습니다", e);
}
```

타임아웃은 대기 시간을 제한할 뿐 비즈니스의 정확성을 자동으로 보장하지 않습니다. 락을 얻지 못한 뒤 재시도할지, 최대 몇 번 재시도할지, 중복 제출이 되지 않을지, 멱등성 키가 필요한지 등을 미리 설계해 두어야 합니다. 그렇지 않으면 타임아웃은 오류를 더 빨리 드러낼 뿐입니다.

### 여러 락 체계를 섞어 쓰지 않기

추적하기 비교적 어려운 것은 계층을 넘나드는 데드락입니다. 예를 들면 다음과 같습니다.

- Java 스레드가 JVM 락을 보유한 채 데이터베이스 행 락을 기다립니다.
- 다른 요청이 데이터베이스 행 락을 보유한 채 애플리케이션 로직으로 콜백해 JVM 락을 기다립니다.

이런 대기 체인은 JVM 스레드 스택과 데이터베이스 로그에 동시에 나타나므로, 한쪽만 봐서는 온전하지 않습니다. 락을 같은 계층에서 제어할 수 있다면 대기 관계가 너무 많은 컴포넌트를 관통하게 하지 말아야 하고, 계층을 넘을 수밖에 없다면 적어도 타임아웃, 로그, 통일된 순서가 있어야 합니다.

### 락에 이름 붙이고 스레드에 이름 붙이기

운영 환경에서 추적할 때 가장 곤란한 것은 "Thread-17이 Object@4afcd809를 기다린다" 같은 정보를 보는 것입니다. 스레드 풀의 스레드 이름을 직접 지정하고, 락 객체를 비즈니스 ID와 연결하고, 로그에 핵심 리소스의 순서를 출력해 두면, 평소에 몇 줄 더 쓰는 것이 문제가 생겼을 때 많은 시간을 아껴 줍니다.

예를 들어 스레드 이름에 비즈니스 풀을 넣을 수 있습니다.

```java
private static final AtomicInteger THREAD_INDEX = new AtomicInteger();

ThreadFactory factory = runnable -> {
    Thread thread = new Thread(runnable);
    thread.setName("order-worker-" + THREAD_INDEX.incrementAndGet());
    return thread;
};
```

`AtomicInteger`는 `java.util.concurrent.atomic`에 있습니다. 직접 번호를 매기는 것이 스레드 ID에 의존하는 것보다 안정적이며, Java 8/11처럼 여전히 흔한 실행 환경과도 호환됩니다.

이름을 붙이는 것 자체가 데드락을 막아 주지는 않지만, 어떤 종류의 비즈니스 스레드가 멈췄는지 더 빨리 알 수 있게 해 줍니다.

## 면접에서는 데드락을 어떻게 답할까?

면접에서 데드락을 물으면 처음부터 긴 정의를 외울 필요가 없습니다. 먼저 락 두 개가 서로를 기다리는 예제로 상황을 설명하면 됩니다.

> 데드락은 여러 스레드나 프로세스가 서로 상대가 리소스를 해제하기를 기다려, 모든 참여자가 계속 실행할 수 없게 된 상태입니다. 전형적인 예는 스레드 A가 락 1을 쥔 채 락 2를 기다리고, 스레드 B가 락 2를 쥔 채 락 1을 기다리는 경우입니다.

그다음 네 가지 필요 조건을 덧붙입니다.

> 데드락은 상호 배제, 점유와 대기, 비선점, 순환 대기, 이 네 가지 조건을 동시에 만족해야 발생합니다. 이 중 하나만 깨도 구조적으로 데드락을 피할 수 있습니다.

이어서 처리 방법을 말합니다.

> 엔지니어링에서 가장 많이 쓰는 것은 예방입니다. 예를 들어 락 순서를 통일하고, 락 범위를 줄이고, 완전한 리소스를 한 번에 요청하고, 타임아웃 락을 사용합니다. 운영체제 교재에는 은행원 알고리즘도 나오는데, 이는 데드락 회피에 속하며 최대 리소스 요구량을 미리 알아야 합니다. 데이터베이스는 보통 감지와 복구를 택해, 대기 사이클을 발견하면 트랜잭션 하나를 롤백하고 애플리케이션 계층이 재시도합니다.

Java 추적을 이어서 물으면 이렇게 답합니다.

> Java에서는 `jcmd <pid> Thread.print -l`이나 `jstack -l <pid>`로 스레드 스택을 덤프할 수 있고, `ThreadMXBean.findDeadlockedThreads()`로 프로그램 안에서 진단할 수도 있습니다. 추적할 때는 스레드 상태, 기다리고 있는 락, 이미 보유한 락을 보고, 코드로 돌아가 반대 순서의 락 획득이나 락을 쥔 채의 느린 작업이 있는지 확인합니다.

이렇게 답하면 개념, 조건, 해결책, 추적을 모두 아우를 수 있어 네 가지 조건만 외우는 것보다 훨씬 완성도 있는 답변이 됩니다.

## 정리

데드락에서 가장 기억해야 할 것은 용어가 아니라 대기 관계입니다.

코드에 "리소스 일부를 이미 보유한 채 나머지 리소스를 계속 기다리는" 경로가 있다면, 이 대기 관계가 순환 고리를 이룰 가능성이 없는지 한 번 더 물어야 합니다. 가능성이 있다면 순서를 고정하거나, 보유 시간을 줄이거나, 타임아웃으로 물러설 수 있게 하거나, 데이터베이스 트랜잭션처럼 감지하고 롤백할 수 있는 시스템에 맡겨야 합니다.

복잡한 데이터베이스 트랜잭션, 고동시성 일괄 업데이트, 서비스 간 리소스 오케스트레이션처럼 영원히 데드락이 없다고 보장할 수 없는 곳도 있습니다. 더 현실적인 목표는 발생 확률을 낮추고, 현장을 남겨 두고, 실패를 안전하게 재시도할 수 있게 만들어, 프로세스를 재시작하는 것밖에 방법이 없는 상태로 끌고 가지 않는 것입니다.

## 참고 자료

- [JavaGuide: 운영체제 주요 면접 질문 정리(상)](https://github.com/Snailclimb/JavaGuide)(중국어 글)
- [쉬운 예로 설명하는 데드락 - 즈후 칼럼](https://zhuanlan.zhihu.com/p/26945588)(중국어 글)
- [Yale CS: Deadlock](https://www.cs.yale.edu/homes/aspnes/pinewiki/Deadlock.html)
- [University of Wisconsin CS 537 Notes: Deadlock](https://pages.cs.wisc.edu/~bart/537/lecturenotes/s12.html)
- [Oracle Java Tutorials: Deadlock](https://docs.oracle.com/javase/tutorial/essential/concurrency/deadlock.html)
- [Oracle JDK API: ReentrantLock](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html)
- [Oracle JDK API: ThreadMXBean](https://docs.oracle.com/javase/8/docs/api/java/lang/management/ThreadMXBean.html)
- [Oracle Troubleshooting Guide: The jstack Utility](https://docs.oracle.com/javase/8/docs/technotes/guides/troubleshoot/tooldescr016.html)
- [Oracle Java Documentation: Virtual Threads](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)
- [Linux Kernel Documentation: Runtime locking correctness validator](https://docs.kernel.org/locking/lockdep-design.html)
- [PostgreSQL Documentation: Lock Management](https://www.postgresql.org/docs/current/runtime-config-locks.html)
- [PostgreSQL Documentation: Error Codes](https://www.postgresql.org/docs/current/errcodes-appendix.html)
- [PostgreSQL Documentation: pg_locks](https://www.postgresql.org/docs/current/view-pg-locks.html)
- [MySQL 8.4 Reference Manual: Deadlock Detection](https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlock-detection.html)
- [MySQL 8.4 Reference Manual: InnoDB Error Handling](https://dev.mysql.com/doc/refman/8.4/en/innodb-error-handling.html)
