---
title: "운영체제 락과 동기화 메커니즘 상세 정리: mutex, semaphore, condition variable, spinlock, futex"
description: 운영체제 락과 동기화 메커니즘 관련 면접 단골 질문을 정리했습니다. 임계 구역, mutex, spinlock, semaphore, condition variable, futex, 원자 명령어, 메모리 순서, 우선순위 역전, 그리고 사용자 영역 락과 Linux 커널 락의 차이를 설명합니다.
category: 컴퓨터 기초
tag:
  - 운영체제
  - Linux
  - 동시성 프로그래밍
head:
  - - meta
    - name: keywords
      content: 운영체제 락,동기화 메커니즘,임계 구역,뮤텍스,mutex,스핀락,spinlock,세마포어,semaphore,조건 변수,condition variable,futex,원자 명령어,메모리 배리어,우선순위 역전,Linux 커널 락,운영체제 면접 질문,동시성 프로그래밍
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/operating-system/os-lock-and-sync.md

두 스레드가 같은 카운터에 동시에 1을 더하는 아주 사소해 보이는 일에서도, 최종 결과가 한 번 덜 더해진 값이 될 수 있습니다.

원인은 사실 단순합니다. `count++`는 소스 코드에서는 한 줄이지만, 기계가 실행할 때는 보통 읽기, 계산, 쓰기 몇 단계를 거칩니다. 스레드 A가 방금 이전 값을 읽었고 아직 쓰기 전인데, 스레드 B도 같은 이전 값을 읽었습니다. 양쪽이 각자 새 값을 계산하고 나서 쓰는 결과는 결국 같은 값이 됩니다.

이런 동시성 문제를 피하기 위해 운영체제는 락과 여러 동기화 메커니즘을 제공합니다. 이들이 해결해야 하는 문제는 코드 한 구간을 동시에 실행할 수 있는가에 그치지 않고, 스레드를 블로킹해야 하는가, 리소스 개수를 어떻게 제어하는가, 조건이 충족되지 않았을 때 어떻게 기다리는가까지 포함합니다. 커널로 들어가면 인터럽트, 선점, 멀티 CPU, 실시간성, 스케줄링 지연까지 계속 고려해야 합니다.

이 글은 운영체제 관점의 동기화 메커니즘만 다룹니다. Java의 `synchronized`, `ReentrantLock`, AQS, CAS, 락 최적화는 이미 [Java 락 상세 정리](java--concurrent--java-lock.md)에서 설명했으므로 여기서는 반복하지 않습니다. 이 글은 mutex, semaphore, condition variable, spinlock, futex 같은 개념이 각각 어떤 문제를 해결하는지에 집중합니다. 이런 동기화 프리미티브를 이해한 뒤에 [데드락 상세 정리](cs-basics--operating-system--dead-lock.md)를 보면 "대기 관계가 왜 순환을 이루는지"를 더 쉽게 이해할 수 있습니다.

먼저 표 하나로 이 동기화 메커니즘들이 각각 어떤 문제를 해결하는지 대략 살펴보겠습니다.

| 메커니즘           | 주로 해결하는 문제                | 대기 방식                                   | 흔한 사용처                                 |
| ------------------ | --------------------------------- | ------------------------------------------- | ------------------------------------------- |
| mutex              | 임계 구역 상호 배제               | 의미상 락이 사용 가능해질 때까지 대기, 구현은 스핀/블로킹 모두 가능 | 공유 구조 보호                              |
| spinlock           | 매우 짧은 임계 구역의 상호 배제   | 바쁜 대기(busy wait)                        | 커널에서 잠들 수 없는 경로                  |
| semaphore          | 리소스 카운팅, 동시 실행 수 제어  | 카운트가 0이면 대기                         | 버퍼 슬롯, 커넥션 수, 동시 작업 수          |
| condition variable | 어떤 공유 상태가 참이 되기를 기다림 | mutex를 원자적으로 해제하고 대기          | 큐가 비어 있지 않음, 작업 완료, 버퍼가 가득 차지 않음 |
| futex              | 사용자 영역 락의 블로킹/깨우기 기반 | 사용자 영역 빠른 경로, 커널 느린 경로     | pthread mutex, 런타임 동기화 장치           |
| memory barrier     | 메모리 접근 순서와 가시성 제약    | 보통 블로킹을 담당하지 않음                 | 락프리 구조, 커널 동기화, 디바이스 레지스터 접근 |

## 임계 구역은 정확히 무엇을 보호하나요?

**임계 구역(critical section)** 은 공유된 가변 상태에 접근하며, 여러 실행 흐름이 마음대로 뒤섞여 실행되면 안 되는 코드 구간을 말합니다. 사용자 프로그램의 카운터 갱신 코드일 수도 있고, 커널에서 스케줄링 큐, 파일 디스크립터 테이블, 페이지 테이블, 디바이스 상태를 수정하는 코드일 수도 있습니다.

![임계 구역 보호 접근 규약 도식: 여러 스레드가 통일된 락 진입점을 통해 공유 상태에 접근하며, 락을 우회하거나 락 객체를 바꾸면 상호 배제가 깨진다](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/os-lock-critical-section.png)

어떤 락이나 동기화 메커니즘을 평가할 때는 정확성, 진행성, 공정성, 성능이라는 4가지 관점에서 볼 수 있습니다.

**첫째는 정확성입니다.** 같은 시점에 여러 실행 흐름이 공유 상태를 마음대로 뒤섞어 수정하게 해서는 안 됩니다. 멀티 CPU 환경에서는 필요한 동기화 의미도 있어야 합니다. 즉 한 스레드가 락을 해제하기 전에 쓴 상태를, 이후 같은 락을 얻은 스레드가 기대한 대로 볼 수 있어야 합니다.

**둘째는 진행성입니다.** 동기화 메커니즘 자체가 모든 대기자를 가두어 시스템에서 아무도 앞으로 나아가지 못하게 만들어서는 안 됩니다.

**셋째는 공정성입니다.** 여러 스레드가 같은 락을 기다릴 때, 특정 스레드가 오랫동안 락을 얻지 못하는 일을 최대한 피해야 합니다. 실제 시스템이 반드시 엄격한 FIFO는 아니지만, 기아(starvation) 문제는 진지하게 다뤄야 합니다.

**넷째는 성능입니다.** 경쟁이 없을 때는 락 획득과 해제 경로가 충분히 가벼워야 하고, 경쟁이 심할 때는 대기 스레드가 CPU를 쓸데없는 루프에 대량으로 낭비해서는 안 됩니다.

OSTEP도 락을 다룰 때 이런 문제에 주목합니다. 정말 상호 배제를 달성할 수 있는지, 대기 스레드가 굶어 죽지는 않는지, 경쟁이 없을 때 얼마의 비용을 치르는지, 단일 CPU와 멀티 CPU에서 어떻게 다르게 동작하는지 등입니다. "어떤 락이 가장 빠른가"만 묻는 것은 큰 의미가 없습니다. 같은 락이라도 머신, 임계 구역 길이, 경쟁 강도가 달라지면 답이 자주 바뀌기 때문입니다.

## 뮤텍스: 먼저 문을 닫고 나서 공유 상태를 수정한다

앞의 `count++`로 돌아가 봅시다. 이 증가 연산이 반드시 올바르게 계산되어야 한다면, 가장 직접적인 방법은 읽기, 더하기, 쓰기 동작 바깥에 **뮤텍스(mutex)** 를 거는 것입니다. 먼저 락을 얻은 쪽이 먼저 수정하고, 락을 얻지 못한 스레드는 문 밖에서 기다립니다.

POSIX 스레드로 쓰면 대략 다음과 같습니다.

```c
pthread_mutex_t mutex = PTHREAD_MUTEX_INITIALIZER;
int count = 0;

void increase(void) {
    pthread_mutex_lock(&mutex);
    count++;
    pthread_mutex_unlock(&mutex);
}
```

이 코드에서 `pthread_mutex_lock()`은 단순히 표시를 한 번 하는 것이 아닙니다. POSIX 의미상 락을 이미 다른 스레드가 가지고 있다면 호출 스레드는 락이 사용 가능해질 때까지 기다리고, 성공적으로 반환된 뒤에야 이 락을 소유하게 됩니다.

구체적인 구현은 더 유연할 수 있습니다. 많은 pthread mutex나 언어 런타임의 락은 먼저 사용자 영역에서 잠깐 스핀하고, 경쟁이 해소되지 않으면 futex 같은 블로킹 경로를 탑니다. 사용자 입장에서는 의미에 집중하면 됩니다. 락을 얻기 전에는 임계 구역에 들어갈 수 없고, 락을 얻은 뒤에야 보호되는 상태에 접근할 권한을 갖습니다.

mutex는 경계가 분명한 공유 상태 수정을 지키는 데 적합합니다. 참조 카운트 갱신, 연결 리스트 포인터 수정, 프로세스 테이블 유지, 작은 메모리 캐시 갱신이 전형적입니다. 이런 코드를 작성할 때 가장 먼저 확인할 것은 이 락이 어떤 상태를 보호하는지, 그리고 그 상태에 접근하는 모든 진입점이 같은 규칙을 지키는지입니다.

흔한 함정을 하나 들어 보겠습니다. 공유 객체에 접근 경로가 5개 있는데 그중 4개는 같은 락을 잡고, 나머지 하나는 "편의를 위해" 필드를 바로 수정한다고 해 봅시다. 그러면 앞의 4개 경로를 아무리 꼼꼼하게 작성했더라도 상호 배제는 우회됩니다. 락이 보호하는 것은 접근 규약이므로, 변수를 락 옆에 두는 것만으로는 아무 소용이 없습니다.

또 하나의 세부 사항으로, mutex에는 보통 소유자 의미(owner semantics)가 있습니다. 간단히 말해 락을 잡은 쪽이 해제합니다. Linux 커널 문서는 lock types를 소개할 때 owner semantics를 따로 언급하며, 대부분의 락은 락을 획득한 컨텍스트가 해제할 책임을 지도록 요구합니다. 세마포어는 조금 다르게 카운터에 가깝습니다. 세마포어를 다룰 때 이 차이가 분명히 드러납니다.

## 스핀락: 자지 않고 제자리에서 잠깐 기다린다

mutex를 얻지 못하면 스레드는 잠들고, 나중에 커널이 깨워 줄 때까지 기다릴 수 있습니다. **스핀락(spin lock)** 은 반대입니다. 잠들지 않고 CPU에서 계속 루프를 돌며 락이 해제되었는지 확인합니다.

바보 같게 들리지만 실제로는 대기 시간에 달려 있습니다.

![mutex와 spinlock의 대기 방식 비교: mutex는 블로킹 가능한 경로에서 잠들어 대기하고, spinlock은 잠들 수 없는 짧은 경로에서 잠깐 바쁜 대기를 한다](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/os-lock-mutex-spinlock.png)

락이 단지 몇 줄의 코드를 보호한다면 락을 가진 스레드가 곧 임계 구역을 벗어나므로, 대기 스레드가 잠드는 것이 오히려 손해일 수 있습니다. 잠들고 깨어나는 데는 모두 스케줄러를 거쳐야 하고 그 사이에 컨텍스트 스위칭이 일어날 수도 있습니다. 멀티 CPU 머신에서는 락을 가진 스레드가 다른 CPU에서 실행 중이다가 몇 개의 명령어 뒤에 락을 해제할 수도 있습니다. 이때는 대기 스레드가 제자리에서 몇 바퀴 도는 비용이 더 낮을 수 있습니다.

하지만 스핀에는 두 가지 엄격한 제한이 있습니다.

**첫째, 임계 구역이 짧아야 합니다.** 락을 가진 스레드가 디스크에 접근하거나, 네트워크를 기다리거나, 잠들 수 있는 메모리를 할당해야 한다면 대기하는 쪽은 CPU 시간을 공회전에 태우게 됩니다.

**둘째, 단일 CPU나 선점 가능한 환경을 조심해야 합니다.** 락을 가진 스레드가 선점당했는데 대기 스레드가 같은 CPU에서 스핀하고 있다면, 대기 스레드가 아무리 열심히 돌아도 해제 동작을 기다릴 수 없습니다.

PREEMPT_RT가 아닌 Linux 커널에서 일반 `spinlock_t`를 획득하면 선점이 암묵적으로 비활성화됩니다. 인터럽트 핸들러가 현재 CPU에서 현재 임계 구역을 끊는 것까지 막아야 할 때만 `spin_lock_irq()`, `spin_lock_irqsave()` 같은 접미사가 붙은 인터페이스를 사용합니다. 즉 plain `spin_lock()`이 항상 하드 인터럽트를 비활성화하는 것은 아닙니다.

Linux 커널 문서는 락을 크게 sleeping locks, CPU local locks, spinning locks로 나눕니다. `mutex`, `semaphore`, `rw_semaphore`는 잠들 수 있는 락에 속하고, `raw_spinlock_t`는 일반 커널과 PREEMPT_RT 커널 모두에서 엄격한 스핀락입니다. `spinlock_t`의 의미는 PREEMPT_RT에 따라 바뀝니다. 비 PREEMPT_RT에서는 `raw_spinlock_t`에 매핑되고, PREEMPT_RT에서는 `rt_mutex` 기반으로 구현되어 선점을 암묵적으로 비활성화하지 않으며, `_irq` / `_irqsave` 접미사도 더 이상 하드 인터럽트 비활성화 상태를 직접 바꾸지 않습니다.

사용자 영역의 비즈니스 코드는 보통 스스로 스핀락을 작성하면 안 됩니다. 라이브러리와 런타임은 아주 짧은 경로에서 적응형 스핀을 할 수 있지만, 애플리케이션 코드에서 `while` 루프를 직접 작성해 락을 기다리는 것은 대부분 CPU만 뜨겁게 만들 뿐입니다.

## 세마포어: 0과 1만 있는 락이 아니다

**세마포어(semaphore)** 는 음수로 내려가지 않는 카운터로 볼 수 있습니다. `sem_wait()`는 카운트를 1 줄이려고 시도합니다. 현재 값이 0보다 크면 줄이고 계속 진행하며, 현재 값이 0이면 호출 스레드가 블로킹됩니다. `sem_post()`는 카운트를 1 늘리고 대기자를 깨울 수 있습니다.

카운트 초기값을 1로 설정하면 세마포어를 뮤텍스처럼 쓸 수 있습니다.

```c
sem_t sem;

sem_init(&sem, 0, 1);

sem_wait(&sem);
// critical section
sem_post(&sem);
```

하지만 세마포어가 실제로 흔히 쓰이는 용도는 "리소스 카운팅"입니다. 예를 들어 버퍼에 빈 슬롯이 N개 있거나, 커넥션 풀이 최대 N개의 커넥션을 허용하거나, 어떤 종류의 작업을 동시에 최대 N개까지 실행하는 경우입니다. 이때 세마포어의 초기값이 곧 리소스 개수입니다.

이진 세마포어로 상호 배제를 흉내 낼 수 있지만 mutex와 같은 것은 아닙니다. mutex는 소유자와 임계 구역 소유권을 강조하고, semaphore는 카운트와 허가 개수를 강조합니다. 유한 버퍼(bounded buffer)는 보통 이 두 종류의 문제를 분리합니다. 세마포어는 슬롯 개수를 관리하고, mutex는 버퍼 내부 구조를 관리합니다.

![semaphore로 유한 버퍼의 리소스 개수를 관리하는 도식: empty_slots는 빈 자리 수를, filled_slots는 소비 가능한 개수를 기록하고, buffer_mutex는 버퍼 구조를 보호한다](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/os-lock-semaphore-buffer.png)

아래 코드는 `item_t`와 버퍼의 구체적인 구현을 생략하고 동기화 뼈대만 남긴 것입니다.

```c
#include <errno.h>
#include <pthread.h>
#include <semaphore.h>
#include <stdlib.h>

#define BUFFER_SIZE 1024

sem_t empty_slots;
sem_t filled_slots;
pthread_mutex_t buffer_mutex = PTHREAD_MUTEX_INITIALIZER;

void init_buffer(void) {
    if (sem_init(&empty_slots, 0, BUFFER_SIZE) == -1) {
        abort();
    }
    if (sem_init(&filled_slots, 0, 0) == -1) {
        abort();
    }
}

static void wait_sem(sem_t *sem) {
    while (sem_wait(sem) == -1) {
        if (errno == EINTR) {
            continue;
        }
        abort();
    }
}

void producer(void) {
    item_t item = produce_item();

    wait_sem(&empty_slots);
    pthread_mutex_lock(&buffer_mutex);
    put_item(item);
    pthread_mutex_unlock(&buffer_mutex);
    sem_post(&filled_slots);
}

void consumer(void) {
    wait_sem(&filled_slots);
    pthread_mutex_lock(&buffer_mutex);
    item_t item = take_item();
    pthread_mutex_unlock(&buffer_mutex);
    sem_post(&empty_slots);

    consume(item);
}
```

`empty_slots`는 아직 빈 자리가 몇 개인지, `filled_slots`는 이미 소비 가능한 요소가 몇 개인지 기록합니다. 생산자는 먼저 빈 자리 하나를 소모하고, 데이터를 넣은 뒤 소비 가능한 요소를 하나 늘립니다. 소비자는 그 반대입니다. `buffer_mutex`는 `put_item()`과 `take_item()`이 버퍼 구조를 수정하는 부분만 보호합니다.

`wait_sem()`에서 `EINTR`을 재시도하는 것도 장식이 아닙니다. Linux man-pages는 `sem_wait()`가 시그널 핸들러에 의해 중단되어 `-1`을 반환하고 `errno`를 `EINTR`로 설정할 수 있다고 명시합니다. 예제 코드가 이 분기를 전혀 처리하지 않으면, 독자가 복사해 쓴 뒤 간헐적인 버그를 남기기 쉽습니다.

Linux Kernel locking 문서는 semaphore가 직렬화와 대기에 쓰일 수 있다고 분명히 설명합니다. 다만 새 코드를 작성할 때는 상호 배제나 이벤트 완료 같은 의미를 mutex, completion 같은 메커니즘으로 분리하는 것을 더 권장합니다. 이유 중 하나는 semaphore에는 명확한 owner가 없어서 PREEMPT_RT가 우선순위 상속을 제공할 수 없고, semaphore에서 블로킹되면 우선순위 역전이 생길 수 있다는 점입니다.

## 조건 변수: 기다리는 것은 락이 아니라 어떤 조건의 성립이다

mutex는 "같은 시점에 누가 임계 구역에 들어갈 수 있는가"를 해결합니다. 하지만 스레드가 임계 구역에 들어가 보니 조건이 아직 충족되지 않았다는 경우가 많습니다.

예를 들어 소비자가 락을 얻고 보니 큐가 비어 있다고 해 봅시다. 소비자는 데이터를 계속 꺼낼 수 없고, 락을 쥔 채로 계속 잠들 수도 없습니다. 그러면 생산자가 락을 얻지 못해 큐에 데이터를 넣을 수 없고, 시스템이 굳어 버립니다.

**조건 변수(condition variable)** 가 해결하는 것이 바로 이런 조건 대기 문제입니다. 보통 mutex와 짝으로 사용합니다.

```c
pthread_mutex_t mutex = PTHREAD_MUTEX_INITIALIZER;
pthread_cond_t not_empty = PTHREAD_COND_INITIALIZER;
queue_t queue;

void consumer(void) {
    pthread_mutex_lock(&mutex);

    while (queue_empty(&queue)) {
        pthread_cond_wait(&not_empty, &mutex);
    }

    item_t item = queue_pop(&queue);
    pthread_mutex_unlock(&mutex);

    consume(item);
}

void producer(item_t item) {
    pthread_mutex_lock(&mutex);
    queue_push(&queue, item);
    pthread_cond_signal(&not_empty);
    pthread_mutex_unlock(&mutex);
}
```

`pthread_cond_wait()`는 매우 중요한 일을 합니다. mutex를 원자적으로 해제하고 현재 스레드를 조건 변수에서 대기시키며, 깨어나서 반환되기 전에 다시 mutex를 획득합니다. 이 "락 해제와 잠들기" 동작은 반드시 이어져 있어야 합니다. 그렇지 않으면 신호 유실이 생길 수 있습니다. 스레드가 막 잠들려는 순간 생산자가 이미 알림을 보내 버리고, 그 뒤에 소비자가 잠들면 아무도 깨워 주지 않게 됩니다.

![condition variable의 조건 성립 대기 흐름도: 스레드가 while 안에서 공유 상태를 검사하고, 조건이 충족되지 않으면 mutex를 해제하고 잠들며, signal로 깨어나면 조건을 다시 검사한다](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/os-lock-condition-variable.png)

조건 변수에는 중요한 사용 규칙이 세 가지 있습니다.

**첫째, 대기 조건은 `if`가 아니라 `while` 안에 써야 합니다.** POSIX는 condition wait에서 spurious wakeup, 즉 스레드가 깨어났을 때 조건이 성립했다는 보장이 없는 상황이 생길 수 있음을 명시적으로 허용합니다. 이런 깨움이 없더라도 여러 소비자가 동시에 깨어나면 한 스레드만 데이터를 가져가고, 나머지 스레드는 다시 큐가 비어 있음을 발견할 수 있습니다.

**둘째, 조건 변수 자체는 상태를 저장하지 않으며, 진짜 상태는 mutex로 보호되는 공유 변수에 두어야 합니다.** `pthread_cond_signal()`은 큐에 영구히 유효한 표를 한 장 넣어 주는 것이 아닙니다. signal이 발생했을 때 기다리는 스레드가 없었다면 이번 알림은 그냥 지나갈 수 있습니다. 소비자가 계속 실행할 수 있는지를 실제로 결정하는 것은 `queue_empty()` 뒤에 있는 큐 길이입니다.

**셋째, 같은 조건 변수는 대기자가 있는 동안 같은 mutex와 함께 사용해야 합니다.** POSIX는 이를 동적 바인딩이라고 부릅니다. 어떤 condition variable에서 블로킹된 스레드가 있는 동안 다른 스레드가 다른 mutex로 같은 condition variable을 기다리면 동작이 정의되지 않습니다(undefined). 이 규칙은 평소 자주 언급되지 않지만, 조건 변수 코드에서 보통 "상태 변수, mutex, condvar"를 같은 자료구조 안에서 함께 관리하는 이유를 설명해 줍니다.

많은 조건 변수 버그가 여기서 나옵니다. signal을 상태로 착각하거나, 깨어난 뒤 조건을 다시 검사하지 않는 경우입니다.

## futex: 사용자 영역에서 먼저 시도하고, 실패하면 커널을 찾는다

Linux에서는 futex(fast userspace mutex)라는 이름을 자주 듣게 됩니다. 이름에 mutex가 들어 있지만 futex는 락을 쌓아 올리는 기초 공사에 더 가깝습니다.

futex의 설계 아이디어는 이렇습니다. 경쟁이 없을 때는 완전히 사용자 영역에서 원자 명령어로 32비트 정수 하나를 수정합니다. 잠들거나 대기자를 깨워야 할 때만 커널에 들어가 `futex()`를 호출합니다. 이렇게 하면 락을 잡을 때마다 시스템 콜을 하는 오버헤드를 피할 수 있습니다.

단순화한 흐름은 다음과 같습니다.

1. 스레드가 먼저 사용자 영역에서 원자 연산으로 락 워드를 0에서 1로 바꾸려고 시도합니다.
2. 성공하면 경쟁하는 스레드가 없다는 뜻이므로 바로 임계 구역에 들어갑니다.
3. 실패하면 락이 점유되어 있다는 뜻이므로 `FUTEX_WAIT`를 호출해 커널이 스레드를 중단(suspend)시키게 합니다.
4. 락을 가진 스레드가 락을 해제한 뒤 대기자가 있음을 발견하면 `FUTEX_WAKE`를 호출해 하나 또는 여러 대기자를 깨웁니다.

![futex의 사용자 영역 빠른 경로와 커널 느린 경로 도식: 경쟁이 없으면 사용자 영역 원자 연산으로 락을 얻고, 경쟁에 실패하면 FUTEX_WAIT로 들어가며, 해제할 때 FUTEX_WAKE로 대기 스레드를 깨운다](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/os-lock-futex.png)

`FUTEX_WAIT`는 compare-and-block 방식으로 동작합니다. 커널은 먼저 futex word가 여전히 호출자가 전달한 기대 값과 같은지 확인하고, 일치할 때만 스레드를 중단시킵니다. 이 비교와 블로킹 동작은 원자적이므로 사용자 영역의 원자 연산과 커널의 수면 큐를 이어 줄 수 있습니다.

man-pages의 futex 설명도 이 점을 강조합니다. futex 연산은 사용자 공간 주소에 있는 32비트 값을 중심으로 전개되며, 흔한 연산으로 대기와 깨우기가 있습니다. 애플리케이션은 보통 futex를 비즈니스 락으로 직접 사용하지 않습니다. pthread mutex, 조건 변수, 런타임 동기화 장치 같은 라이브러리가 더 높은 수준의 동기화 프리미티브 안에서 futex를 사용합니다.

그래서 Linux 사용자 영역 락을 볼 때는 이 한 문장을 기억해 두면 좋습니다. 빠른 경로는 최대한 사용자 영역에 두고, 느린 경로에서만 커널로 들어가 큐에서 잠듭니다.

## 원자 명령어: 락에는 쪼갤 수 없는 출발점이 있어야 한다

mutex든 spinlock이든 futex든, 결국에는 어떤 하드웨어가 지원하는 원자 연산에 기대야 합니다. 그렇지 않으면 "락이 비어 있는지 확인"하는 것과 "락을 점유 상태로 표시"하는 것 사이에 다른 스레드가 끼어들 수 있습니다.

흔한 원자 명령어로는 test-and-set, compare-and-swap, fetch-and-add 등이 있습니다. 이들은 특정 메모리 위치에 대한 읽기-수정-쓰기가 다른 CPU에 반쯤 끝난 상태로 관찰되지 않도록 보장합니다.

초기 교재에서는 "인터럽트를 끄는 방식으로 락 구현하기"도 다룹니다. 단일 CPU 커널에서는 인터럽트를 끄면 현재 실행 흐름이 인터럽트 처리에 끊기지 않게 하여 일부 커널 임계 구역을 보호할 수 있습니다. 하지만 이 방법에는 강한 한계가 있습니다. 현재 CPU에만 영향을 주며, 다른 CPU가 같은 메모리에 동시에 접근하는 것은 막을 수 없습니다. 멀티프로세서 시스템에서 CPU 간 상호 배제는 여전히 원자 명령어, 캐시 일관성 프로토콜, 커널 락 규칙에 의존해야 합니다.

운영체제 수업이 락 구현보다 원자 명령어를 먼저 다루는 이유도 여기에 있습니다. 락이 프로그래머에게 노출하는 것은 `lock()` / `unlock()`이지만, 그 밑에서는 CPU와 커널이 함께 유지하는 쪼갤 수 없는 갱신이 받치고 있습니다.

## 락은 메모리 순서도 책임진다

락은 임계 구역 입구에서 줄을 세우기만 하는 것이 아닙니다. 멀티 CPU 시스템에서는 CPU와 컴파일러 모두 메모리 접근 순서를 조정할 수 있습니다. 동기화 의미가 충분하지 않으면 한 CPU가 쓴 상태를 다른 CPU가 소스 순서대로 본다는 보장이 없습니다.

그래서 락 획득과 락 해제에는 보통 메모리 순서 의미도 함께 따라옵니다. 우선 이 두 용어로 이해하면 됩니다.

- acquire: 락을 얻은 뒤의 메모리 접근이 락을 얻기 전으로 재배치될 수 없습니다.
- release: 락을 해제하기 전의 메모리 접근이 락을 해제한 뒤로 재배치될 수 없습니다.

Linux 커널 메모리 배리어 문서도 LOCK 연산을 acquire로, UNLOCK 연산을 release로 분류합니다. mutex, spinlock 같은 동기화 프리미티브를 올바르게 사용한다면 개발자는 보통 메모리 배리어를 직접 작성할 필요가 없습니다. 락프리 구조, 드라이버, 커널 하위 동기화, 디바이스 상호작용을 작성할 때만 memory barrier를 직접 다루게 됩니다.

여기에는 경계도 하나 있습니다. acquire와 release는 최소한의 보장이며, 이 둘을 함께 쓴다고 해서 어떤 상황에서나 full memory barrier가 되는 것은 아닙니다. 일반 비즈니스 코드는 이런 세부 사항을 외울 필요가 없지만, 이미 락프리 큐, RCU, 드라이버, MMIO 접근을 작성하고 있다면 이 차이를 건너뛸 수 없습니다.

## 우선순위 역전: 락은 스케줄링에도 영향을 준다

락은 스케줄링 문제까지 끌고 들어옵니다.

고전적인 문제가 우선순위 역전입니다. 낮은 우선순위 스레드 L이 락을 가지고 있고, 높은 우선순위 스레드 H가 이 락을 기다립니다. 이때 중간 우선순위 스레드 M이 계속 실행되면서 L을 선점해 버립니다. 그 결과 H는 우선순위가 가장 높은데도 L이 락을 해제하기를 계속 기다리게 됩니다.

해결 방법 중 하나는 우선순위 상속입니다. 락을 가진 낮은 우선순위 스레드가 대기자 중 가장 높은 우선순위를 임시로 물려받아, 임계 구역을 최대한 빨리 끝내고 락을 해제하게 하는 것입니다.

POSIX mutex의 protocol 속성에는 `PTHREAD_PRIO_INHERIT`와 `PTHREAD_PRIO_PROTECT`가 있습니다. Linux의 `rt_mutex`도 priority inheritance를 중심으로 설계되어 PI-futex와 우선순위 상속 속성을 가진 pthread mutex를 지원합니다.

앞에서 semaphore에 owner가 없으면 제한이 생긴다고 말한 이유가 이것입니다. 명확한 소유자가 없으면 시스템은 누구의 우선순위를 올려야 하는지 알 수 없습니다. Linux Kernel locking 문서도 semaphore는 PREEMPT_RT에서 우선순위 상속을 제공할 수 없고, semaphore에서 블로킹되면 우선순위 역전이 생길 수 있다고 지적합니다.

## 사용자 영역 락과 커널 락은 어떻게 다른가요?

사용자 영역 프로그램이 신경 쓰는 것은 스레드 사이의 협업 방식입니다. Pthreads는 mutex, condition variable, semaphore를 제공하고, C++, Java, Go, Rust는 각자의 런타임과 표준 라이브러리 안에서 언어에 더 가까운 동기화 도구를 감싸 제공합니다.

커널 안의 락에는 컨텍스트 제약이라는 층이 하나 더 있습니다. 커널 코드는 일반 프로세스 컨텍스트에서 실행될 수도 있고, 인터럽트, 소프트 인터럽트, 선점 불가 영역에서 실행될 수도 있습니다. 어떤 경로는 잠들 수 있고, 어떤 경로는 절대 잠들면 안 됩니다. 어떤 락은 잡고 있는 동안 선점이나 인터럽트를 비활성화하고, 실시간 커널은 우선순위 역전과 스케줄링 지연까지 처리해야 합니다.

그래서 커널 락을 볼 때는 몇 가지를 더 물어봐야 합니다.

- 현재 컨텍스트에서 잠들 수 있는가?
- 락을 잡고 있는 동안 선점될 수 있는가?
- 인터럽트 핸들러에 의해 재진입될 가능성이 있는가?
- 보호하는 것이 per-CPU 데이터인가, CPU 간 공유 데이터인가?
- 현재 실행 중인 것이 일반 커널인가, PREEMPT_RT 커널인가?
- 실시간 지연을 제어하기 위해 우선순위 상속이 필요한가?

![사용자 영역 락과 커널 락의 컨텍스트 차이 도식: 사용자 영역은 주로 스레드 협업에 주목하고, 커널 영역은 잠들 수 있는지, 선점될 수 있는지, 인터럽트 경로에 있는지, CPU 간 공유되는지도 판단해야 한다](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/os-lock-kernel-context.png)

몇 가지 흔한 차이를 먼저 잡아 두면 좋습니다.

- mutex 같은 sleeping lock은 태스크를 잠들게 할 수 있어 비교적 긴 임계 구역에 적합하지만, 인터럽트 컨텍스트에서 함부로 사용할 수 없습니다.
- spinlock은 매우 짧고 잠들 수 없는 커널 경로에 적합하며, 락을 잡고 있는 동안에는 블로킹될 수 있는 함수를 호출하지 않아야 합니다.
- rw_semaphore, rwlock은 다중 읽기-단일 쓰기를 위한 것이지만, 공정성과 실시간 의미는 커널 설정에 따라 달라집니다.
- local lock, 선점 비활성화, 인터럽트 비활성화는 현재 CPU의 데이터를 보호하는 데 더 가까우며, CPU 간 락을 자연스럽게 대체할 수 없습니다.

Linux Kernel locking 문서는 이런 규칙을, 특히 PREEMPT_RT에서의 락 의미 변화를 매우 상세하게 적어 두었습니다. 일반 애플리케이션 개발에서 모든 세부 사항을 외울 필요는 없지만 한 가지는 알아야 합니다. 커널 락은 "상호 배제/읽기-쓰기/스핀"이라는 몇 가지 이름만으로 이해해서는 안 되며, 현재 컨텍스트에서 잠들 수 있는지, 선점될 수 있는지, 인터럽트를 처리할 수 있는지와 긴밀하게 얽혀 있다는 점입니다.

## 동기화 프리미티브는 어떻게 선택하나요?

단지 공유 상태 수정 한 구간을 보호하는 것이라면 먼저 mutex를 고려합니다. 의미가 분명하고, 대기할 때 잠들 수 있으며, 대부분의 사용자 영역 임계 구역에 적합합니다.

어떤 종류의 리소스를 동시에 몇 개의 스레드가 사용할 수 있는지 제한해야 한다면 세마포어가 더 자연스럽습니다. 예를 들어 최대 10개의 동시 다운로드 작업, 커넥션 풀 최대 50개 커넥션 같은 경우입니다. 이 시나리오의 핵심은 "개수"이지 누가 임계 구역에 들어가느냐가 아닙니다.

스레드가 어떤 상태 변화를 기다려야 한다면 조건 변수를 씁니다. 큐가 비어 있다가 비어 있지 않게 되는 것, 작업이 미완료에서 완료로 바뀌는 것, 버퍼가 가득 찬 상태에서 가득 차지 않은 상태가 되는 것이 모두 이런 대기 조건입니다. 상태는 공유 변수에 두고 mutex로 보호하며 `while` 안에서 기다린다는 점을 기억하세요.

커널에서 매우 짧은 경로를 보호하면서 현재 컨텍스트가 잠들 수 없을 때만 spinlock을 고려합니다. 사용자 영역 비즈니스 코드에서 오래 스핀하는 것은 보통 나쁜 코드 냄새입니다.

언어 런타임, 스레드 라이브러리, 고성능 동기화 장치를 구현하고 있다면 futex 같은 메커니즘이 시야에 들어옵니다. 일반 비즈니스 코드는 futex 시스템 콜을 직접 프로그래밍하기보다 표준 라이브러리나 검증된 동시성 라이브러리를 사용하는 것이 좋습니다.

이런 판단은 Java 글에서 `synchronized`, `ReentrantLock`, AQS, CAS를 함께 다루는 이유도 설명해 줍니다. Java 개발자가 마주하는 것은 언어 수준의 추상화이고, 운영체제가 마주하는 것은 스레드 스케줄링, 블로킹과 깨우기, CPU 원자 명령어, 커널 컨텍스트입니다.

## 흔한 실수

**락을 성능 스위치로 취급하는 것.**

락은 먼저 정확성을 보장하고, 그다음에 성능을 이야기해야 합니다. 공유 상태가 망가질 수 있다면 락을 하나 줄이는 것은 버그를 스케줄링 타이밍에 맡기는 일일 뿐입니다.

**`if`로 조건 변수를 기다리는 것.**

조건 변수에서 깨어났다고 해서 조건이 이미 성립한 것은 아닙니다. 깨어난 뒤에는 반드시 조건을 다시 검사해야 합니다. 여기서는 `while`을 써야 조건 변수의 사용 의미에 맞습니다.

**semaphore를 만능 락으로 취급하는 것.**

세마포어는 많은 일을 할 수 있고, 바로 그 때문에 코드를 읽을 때 의미를 잃기 쉽습니다. 단순한 상호 배제라면 mutex를 쓰고, 일회성 이벤트를 기다리는 것뿐이라면 커널에서는 completion 같은 더 직접적인 도구가 흔하며, 리소스 카운팅이 필요할 때 semaphore를 쓰세요.

**락을 잡은 채로 느린 작업을 하는 것.**

락을 잡고 디스크에 접근하거나, 네트워크 요청을 보내거나, 외부 시스템을 기다리면 임계 구역이 길어집니다. 스레드가 많을수록 락 경쟁이 처리량 저하, 대기 적체, 심지어 데드락으로까지 증폭되기 쉽습니다.

**락 순서를 무시하는 것.**

두 스레드가 각각 `A -> B`와 `B -> A` 순서로 락을 잡으면 대기 순환이 쉽게 만들어집니다. 운영체제, 데이터베이스, Java 스레드 모두 같은 문제를 겪습니다. 데드락에 대한 전체 설명은 [데드락 상세 정리](cs-basics--operating-system--dead-lock.md)를 참고하세요.

## 정리

운영체제의 락은 특정 API 하나만으로 이해해서는 안 됩니다. 공유 상태, 대기 조건, 리소스 개수, 스케줄링 컨텍스트를 둘러싸고 설계된 일련의 동기화 메커니즘입니다.

mutex는 상호 배제를 담당하고, spinlock은 바쁜 대기로 잠들고 전환하는 비용을 대체하며, semaphore는 카운팅과 Rate Limiting(요청 제한)을 담당하고, condition variable은 조건이 충족되지 않았을 때 스레드를 잠들게 하며, futex는 사용자 영역 원자 연산과 커널의 블로킹/깨우기를 이어 줍니다. 모두 "기다림"과 관련되어 보이지만 실제로 기다리는 대상은 다릅니다. 어떤 것은 임계 구역에 들어가기를, 어떤 것은 리소스 개수를, 어떤 것은 상태 변화를, 어떤 것은 커널이 자신을 다시 실행 가능 큐에 넣어 주기를 기다립니다.

Java 락을 공부할 때는 많은 세부 사항이 JVM과 클래스 라이브러리에 감싸여 있습니다. 운영체제 계층으로 돌아오면 핵심은 이렇게 바뀝니다. 스레드는 언제 잠들어야 하고, 언제 스핀해도 되는지, 누가 깨울 책임을 지는지, 어떤 코드가 선점되면 안 되는지, 어떤 컨텍스트에서 블로킹하면 안 되는지입니다.

## 참고 자료

- [OSTEP: Locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf)
- [OSTEP: Condition Variables](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf)
- [OSTEP: Semaphores](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf)
- [POSIX Programmer's Manual: pthread_mutex_lock](https://man7.org/linux/man-pages/man3/pthread_mutex_lock.3p.html)
- [POSIX Programmer's Manual: pthread_cond_wait](https://man7.org/linux/man-pages/man3/pthread_cond_wait.3p.html)
- [POSIX Programmer's Manual: pthread_mutexattr_getprotocol](https://man7.org/linux/man-pages/man3/pthread_mutexattr_getprotocol.3p.html)
- [Linux man-pages: sem_wait](https://man7.org/linux/man-pages/man3/sem_wait.3.html)
- [Linux man-pages: futex](https://man7.org/linux/man-pages/man2/futex.2.html)
- [Linux Kernel Documentation: Lock types and their rules](https://docs.kernel.org/locking/locktypes.html)
- [Linux Kernel Documentation: Memory Barriers](https://www.kernel.org/doc/Documentation/memory-barriers.txt)
- [Linux Kernel Documentation: RT-mutex subsystem with PI support](https://docs.kernel.org/locking/rt-mutex.html)
