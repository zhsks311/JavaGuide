---
title: Disruptor 자주 묻는 질문 정리
description: 이 글은 Disruptor 고성능 인메모리 큐의 핵심 지식과 면접 포인트를 정리합니다. Disruptor 아키텍처(RingBuffer/Sequencer/WaitStrategy), 고성능 원리(Lock-free 설계/캐시 라인 패딩/메모리 사전 할당), ArrayBlockingQueue와의 비교, 생산자-소비자 패턴 등을 다루어 Disruptor 학습과 면접 준비에 도움이 됩니다.
category: 고성능
tag:
  - 메시지 큐
head:
  - - meta
    - name: keywords
      content: Disruptor,고성능 큐,RingBuffer,Lock-free 큐,캐시 라인 패딩,LMAX,인메모리 큐,Disruptor 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/high-performance/message-queue/disruptor-questions.md

Disruptor는 비교적 인지도가 낮은 지식이지만, 프로젝트 경험에서 Disruptor를 사용했다면 면접에서 질문받을 가능성이 높습니다.

한 독자가 예전에 투고한 면접 후기(경력직)에도 Disruptor 관련 질문이 몇 가지 나옵니다. 글 링크: [꿈을 이뤘습니다! 바이트댄스, 타오바오, 핀둬둬 등 대기업 offer를 무사히 받았어요!](https://mp.weixin.qq.com/s/C5QMjwEb6pzXACqZsyqC4A) (중국어 글)

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/disruptor-interview-questions.png)

이 글은 Disruptor에 대한 간단한 정리로 볼 수 있습니다. 각 질문을 너무 깊게 파고들지 않고, 면접 대비나 Disruptor를 빠르게 훑어보는 데 초점을 맞췄습니다.

## Disruptor 란?

Disruptor는 오픈소스 고성능 인메모리 큐로, 인메모리 큐의 성능과 메모리 안전성 문제를 해결하려는 취지에서 영국 외환 거래 회사 LMAX가 개발했습니다.

Disruptor 공식 소개에 따르면, Disruptor로 개발한 시스템 LMAX(새로운 소매 금융 거래 플랫폼)는 단일 스레드만으로 초당 600만 건의 주문을 처리할 수 있습니다. Martin Fowler가 2011년에 쓴 글 [The LMAX Architecture](https://martinfowler.com/articles/lmax.html)에서 이 LMAX 시스템의 아키텍처를 자세히 소개했으니, 관심 있다면 읽어 보세요.

LMAX가 2010년 QCon에서 발표한 뒤 Disruptor는 업계의 주목을 받았고, 2011년 Oracle 공식 Duke's Choice Awards(Duke 선정 대상)를 받았습니다.

![](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/640.png)

> "Duke 선정 대상"은 지난 1년간 전 세계의 개인 또는 기업이 개발한 가장 영향력 있는 Java 기술 응용을 표창하기 위한 상으로, 오라클이 주최합니다. 권위가 매우 높습니다!

저는 Oracle 공식이 당시 Duke's Choice Awards 수상 프로젝트를 발표한 글을 직접 찾아봤습니다(글 주소: <https://blogs.oracle.com/java/post/and-the-winners-arethe-dukes-choice-award> ). 글을 보면 같은 해에 이 상을 받은 프로젝트에는 유명한 Netty, JRebel 등도 있었습니다.

![2011년 Oracle 공식 Duke's Choice Awards](https://oss.javaguide.cn/javaguide/image-20211015152323898.png)

Disruptor가 제공하는 기능과 장점은 Kafka, RocketMQ 같은 분산 큐와 비슷하지만, 적용 범위는 JVM(메모리) 내부입니다.

- Github 주소: <https://github.com/LMAX-Exchange/disruptor>
- 공식 튜토리얼: <https://lmax-exchange.github.io/disruptor/user-guide/index.html>

Spring Boot 프로젝트에서 Disruptor를 사용하는 방법은 이 글을 참고하세요: [Spring Boot + Disruptor 실전 입문](https://mp.weixin.qq.com/s/0iG5brK3bYF0BgSjX4jRiA) (중국어 글)

## 왜 Disruptor를 사용할까요?

Disruptor는 주로 JDK 내장 Thread-safe 큐의 성능과 메모리 안전성 문제를 해결합니다.

**JDK에서 자주 쓰는 Thread-safe 큐는 다음과 같습니다**:

| 큐 이름                 | 락                       | 크기 제한 여부 |
| ----------------------- | ------------------------ | -------------- |
| `ArrayBlockingQueue`    | 락 사용(`ReentrantLock`) | 유계           |
| `LinkedBlockingQueue`   | 락 사용(`ReentrantLock`) | 유계           |
| `LinkedTransferQueue`   | Lock-free(`CAS`)         | 무계           |
| `ConcurrentLinkedQueue` | Lock-free(`CAS`)         | 무계           |

위 표에서 알 수 있듯 이 큐들은 락을 쓰는 유계 큐이거나, Lock-free이지만 무계 큐입니다. 락을 쓰는 큐는 성능에 영향을 줄 수밖에 없고, 무계 큐는 메모리 오버플로 위험이 있습니다.

그래서 일반적으로는 JDK 내장 Thread-safe 큐를 쓰지 않는 것을 권장합니다.

**Disruptor는 다릅니다! Lock-free 상태에서도 큐의 크기를 제한(유계)할 수 있고, Thread-safe하기까지 합니다.**

아래 그림은 Disruptor 공식 사이트에서 제공하는 Disruptor와 ArrayBlockingQueue의 지연 시간 히스토그램 비교입니다.

![disruptor-latency-histogram](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/disruptor-latency-histogram.png)

Disruptor는 정말 빠릅니다. 왜 이렇게 빠른지는 뒤에서 설명합니다.

이 밖에도 Disruptor는 배치 작업 지원, 다양한 대기 전략 지원 등 풍부한 확장 기능을 제공합니다.

## Kafka와 Disruptor는 무엇이 다른가요?

- **Kafka**: 분산 메시지 큐로, 주로 시스템이나 서비스 간 메시지 전달에 쓰이며 스트림 처리 플랫폼으로도 사용할 수 있습니다.
- **Disruptor**: 메모리 수준의 메시지 큐로, 주로 시스템 내부에서 스레드 간 메시지 전달에 쓰입니다.

이 둘은 해결하는 문제의 계층이 다릅니다.

| 비교 항목     | Kafka/RocketMQ/RabbitMQ                    | Disruptor                                    |
| ------------- | ------------------------------------------ | -------------------------------------------- |
| 사용 범위     | 프로세스 간, 머신 간, 서비스 간            | 단일 JVM 프로세스 내부                       |
| 영속화 여부   | 보통 지원                                  | 영속화를 담당하지 않음                       |
| 재생 지원     | 보통 지원                                  | 과거 이력 재생을 담당하지 않음               |
| 핵심 역량     | 신뢰성 있는 전달, 피크 완화, 분리, 소비 그룹 | 낮은 지연, 적은 락 경합, 높은 처리량의 이벤트 처리 |
| 대표 시나리오 | 주문 이벤트, 로그 수집, 비동기 분리        | 비동기 로그, 매칭 엔진, 프로세스 내 파이프라인 |

따라서 Disruptor는 Kafka, RocketMQ 같은 분산 메시지 큐를 대체할 수 없습니다. 서비스 내부에서 빈번한 이벤트 처리 경로를 더 빠르게 만드는 용도로 쓰는 편이 적합합니다.

## 어떤 컴포넌트가 Disruptor를 사용하나요?

Disruptor를 사용하는 오픈소스 프로젝트는 꽤 많습니다. 몇 가지 예를 들어 보겠습니다.

- **Log4j2**: Log4j2는 많이 쓰이는 로깅 프레임워크로, Disruptor를 기반으로 비동기 로그를 구현합니다.
- **SOFATracer**: SOFATracer는 앤트 파이낸셜이 오픈소스로 공개한 분산 애플리케이션 트레이싱 도구로, Disruptor를 기반으로 비동기 로그를 구현합니다.
- **Storm** : Storm은 오픈소스 분산 실시간 연산 시스템으로, Disruptor를 기반으로 워커 프로세스 내부에서 일어나는 메시지 전달(같은 Storm 노드 위의 스레드 간, 네트워크 통신 불필요)을 구현합니다.
- **HBase**: HBase는 분산 컬럼 기반 데이터베이스 시스템으로, Disruptor를 기반으로 쓰기 동시성 성능을 높입니다.
- ……

## Disruptor의 핵심 개념에는 무엇이 있나요?

- **Event**: Event는 큐에 저장되어 소비를 기다리는 메시지 객체로 이해하면 됩니다.
- **EventFactory**: 이벤트 팩토리는 이벤트를 생성하는 데 쓰이며, `Disruptor` 클래스를 초기화할 때 필요합니다.
- **EventHandler**: Event는 해당 Handler에서 처리됩니다. 생산자-소비자 모델의 소비자로 이해하면 됩니다.
- **EventProcessor**: EventProcessor는 특정 소비자(Consumer)의 Sequence를 가지고 있으며, 이벤트 처리 구현을 호출하는 이벤트 루프(Event Loop)를 제공합니다.
- **Disruptor**: 이벤트의 생산과 소비에는 `Disruptor` 객체가 필요합니다.
- **RingBuffer**: RingBuffer(환형 배열)는 이벤트를 보관하는 데 쓰입니다.
- **WaitStrategy**: 대기 전략입니다. 소비할 이벤트가 없을 때 이벤트 소비자가 새 이벤트를 어떻게 기다릴지 결정합니다.
- **Producer**: 생산자는 `Disruptor` 객체를 호출해 이벤트를 발행하는 사용자 코드를 통칭할 뿐이며, Disruptor는 특정 인터페이스나 타입을 정의하지 않습니다.
- **ProducerType**: 이벤트 발행자가 하나인 모드인지 여러 개인 모드인지 지정합니다(발행자와 생산자는 비슷한 의미인데, 저는 개인적으로 발행자라는 표현을 더 좋아합니다).
- **Sequencer**: Sequencer는 Disruptor의 진짜 핵심입니다. 이 인터페이스에는 `SingleProducerSequencer`, `MultiProducerSequencer` 두 구현 클래스가 있으며, 생산자와 소비자 사이에서 데이터를 빠르고 정확하게 전달하는 동시성 알고리즘을 정의합니다.

아래 그림은 Disruptor 공식 사이트에서 가져온 것으로, LMAX 시스템이 Disruptor를 사용하는 예시를 보여 줍니다.

![LMAX 시스템이 Disruptor를 사용하는 예시](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/disruptor-models.png)

## Disruptor의 대기 전략에는 무엇이 있나요?

**대기 전략(WaitStrategy)** 은 소비할 이벤트가 없을 때 이벤트 소비자가 새 이벤트를 어떻게 기다릴지 결정합니다.

자주 쓰는 대기 전략은 다음과 같습니다.

![Disruptor 대기 전략](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/DisruptorWaitStrategy.png)

- `BlockingWaitStrategy`: `ReentrantLock`+`Condition`으로 대기와 깨우기 동작을 구현합니다. 구현 코드가 매우 단순하며 Disruptor의 기본 대기 전략입니다. 가장 느리지만 CPU 사용률이 가장 낮고 가장 안정적인 선택지라 운영 환경에서 권장합니다.
- `BusySpinWaitStrategy`: 성능이 매우 좋지만 계속 스핀할 위험이 있어, 잘못 쓰면 CPU 부하가 100%가 될 수 있으므로 신중하게 사용해야 합니다.
- `LiteBlockingWaitStrategy`: `BlockingWaitStrategy` 기반의 경량 대기 전략으로, 락 경합이 없을 때는 깨우기 동작을 생략합니다. 하지만 작성자가 테스트가 충분하지 않다고 밝혔으므로 사용을 권장하지 않습니다.
- `TimeoutBlockingWaitStrategy`: 타임아웃이 있는 대기 전략으로, 타임아웃이 지나면 업무에서 지정한 처리 로직을 실행합니다.
- `LiteTimeoutBlockingWaitStrategy`: `TimeoutBlockingWaitStrategy` 기반 전략으로, 락 경합이 없을 때는 깨우기 동작을 생략합니다.
- `SleepingWaitStrategy`: 3단계 전략입니다. 첫 단계에서는 스핀하고, 두 번째 단계에서는 Thread.yield를 실행해 CPU를 양보하며, 세 번째 단계에서는 일정 시간 동안 sleep하는 동작을 반복합니다.
- `YieldingWaitStrategy`: 2단계 전략입니다. 첫 단계에서는 스핀하고, 두 번째 단계에서는 Thread.yield를 실행해 CPU를 넘겨줍니다.
- `PhasedBackoffWaitStrategy`: 4단계 전략입니다. 첫 단계에서는 지정한 횟수만큼 스핀하고, 두 번째 단계에서는 지정한 시간 동안 스핀하며, 세 번째 단계에서는 `Thread.yield`를 실행해 CPU를 넘겨주고, 네 번째 단계에서는 멤버 변수의 `waitFor` 메서드를 호출합니다. 이 멤버 변수는 `BlockingWaitStrategy`, `LiteBlockingWaitStrategy`, `SleepingWaitStrategy` 셋 중 하나로 설정할 수 있습니다.

대기 전략은 본질적으로 지연 시간과 CPU 소모 사이에서 균형을 잡는 선택입니다.

- 지연 시간에 매우 민감하고 머신 자원을 독점할 수 있다면 `BusySpinWaitStrategy` 또는 `YieldingWaitStrategy`를 검토해 볼 수 있습니다.
- 일반적인 업무 서비스라면 `BlockingWaitStrategy`로 시작하는 것을 더 권장합니다. 안정성과 자원 사용량을 통제하기 더 쉽습니다.
- 공회전은 줄이면서 짧은 시간 안에 빠르게 반응하고 싶다면 `SleepingWaitStrategy` 또는 `PhasedBackoffWaitStrategy`를 검토해 볼 수 있습니다.

공유 업무 머신에서 Busy-wait 전략을 무턱대고 사용하지 마세요. CPU를 100%까지 끌어올려 같은 머신의 다른 서비스에 영향을 주기 쉽습니다.

## Disruptor는 왜 이렇게 빠른가요?

- **RingBuffer(환형 배열)** : Disruptor 내부의 RingBuffer는 배열로 구현되어 있습니다. 이 배열의 모든 요소가 초기화 시점에 한꺼번에 생성되므로, 이 요소들의 메모리 주소는 일반적으로 연속적입니다. 덕분에 생산자가 RingBuffer에 새 이벤트 객체를 계속 넣어도 이벤트 객체의 메모리 주소가 연속적으로 유지되어, CPU 캐시의 지역성 원리를 활용해 인접한 이벤트 객체를 한꺼번에 캐시에 로드하고 프로그램 성능을 높일 수 있습니다. 이는 MySQL의 Read-ahead 메커니즘이 연속된 여러 페이지를 미리 메모리에 읽어 두는 것과 비슷합니다. 그 밖에 RingBuffer는 배열 기반이라 배치 작업(한 번에 여러 요소 처리)을 지원하고, 빈번한 메모리 할당과 가비지 컬렉션도 피할 수 있습니다(RingBuffer는 고정 크기 배열이라, 배열에 새 요소를 추가할 때 배열이 가득 차 있으면 새 요소가 가장 오래된 요소를 덮어씁니다).
- **False Sharing 문제 회피**: CPU 캐시 내부는 Cache Line(캐시 라인) 단위로 관리되며, 일반적인 Cache Line 크기는 64바이트 정도입니다. Disruptor는 대상 필드가 Cache Line 하나를 독점하도록 대상 필드 앞뒤에 바이트 패딩(앞 56바이트와 뒤 56바이트)을 추가하며, 이를 통해 Cache Line의 False Sharing 문제를 피할 수 있습니다. 또한 RingBuffer가 데이터를 저장하는 배열이 캐시 라인을 독점하도록, 배열은 무효 패딩(128바이트) + 유효 데이터 구조로 설계되어 있습니다.
- **Lock-free 설계**: Disruptor는 Lock-free 설계를 채택해 기존 락 메커니즘에서 생기는 경합과 지연을 피합니다. Disruptor의 Lock-free 구현은 비교적 복잡하며, 주로 CAS, 메모리 배리어(Memory Barrier), RingBuffer 등의 기술을 기반으로 구현됩니다.

정리하면, Disruptor가 이처럼 빠른 것은 일련의 최적화 전략이 종합적으로 작용한 결과입니다. 현대 CPU 캐시 구조의 특성을 충분히 활용하면서, 흔히 발생하는 동시성 문제와 성능 병목도 피합니다.

다만 Disruptor의 성능 이점에도 전제가 있습니다. 이벤트 처리 로직이 너무 무거우면 안 되고, 소비자가 오랫동안 블로킹되어서도 안 되며, RingBuffer 용량은 피크 트래픽을 고려해 산정해야 합니다. 소비자 안에서 느린 API, 느린 SQL을 호출하거나 락을 오래 잡고 있으면, 아무리 빠른 큐라도 다운스트림의 처리 능력에 발목을 잡힙니다.

Disruptor 고성능 큐의 원리에 대한 자세한 설명은 이 글을 참고하세요: [Disruptor 고성능 큐 원리 분석](https://qin.news/disruptor/) (중국어 글) (메이퇀 기술팀의 [고성능 큐 - Disruptor](https://tech.meituan.com/2016/11/18/disruptor.html) 글을 참고했습니다).

🌈 여기서 한 가지 더 보충합니다. **배열 안 객체 요소의 주소가 연속적이면 왜 성능이 올라갈까요?**

CPU 캐시는 최근 사용한 데이터를 고속 캐시에 저장해 읽기 속도를 높이고, Prefetch 메커니즘으로 인접 메모리의 데이터를 미리 로드해 지역성 원리를 활용합니다.

컴퓨터 시스템에서 CPU는 주로 고속 캐시와 메모리에 접근합니다. 고속 캐시는 속도가 매우 빠르고 용량이 상대적으로 작은 메모리로, 보통 여러 단계의 캐시로 나뉘며 L1, L2, L3는 각각 1차 캐시, 2차 캐시, 3차 캐시를 뜻합니다. CPU에 가까운 캐시일수록 속도가 빠르고 용량은 작습니다. 이에 비해 메모리는 용량이 상대적으로 크지만 속도가 느립니다.

![CPU 캐시 모델 도식](https://oss.javaguide.cn/github/javaguide/java/concurrent/cpu-cache.png)

데이터 읽기를 가속하기 위해 CPU는 먼저 메모리에서 고속 캐시로 데이터를 로드하고, 다음에 같은 데이터에 접근해야 하면 메모리에 다시 접근하지 않고 고속 캐시에서 바로 읽을 수 있습니다. 이것이 **캐시 히트**입니다. 또한 **지역성 원리**를 활용하기 위해 CPU는 이전에 접근한 메모리 주소를 바탕으로 인접한 메모리 데이터를 미리 가져옵니다. 프로그램에서 연속된 메모리 주소는 자주 함께 접근되는 경우가 많기 때문이며, 이렇게 하면 데이터의 캐시 히트율을 높이고 프로그램 성능도 높일 수 있습니다.

## 참고

- Disruptor 고성능의 비결 - 대기 전략 (중국어 글): <http://wuwenliang.net/2022/02/28/Disruptor>
- 《Java 동시성 프로그래밍 실전》 - 40 | 사례 분석(3): 고성능 큐 Disruptor (중국어 도서): <https://time.geekbang.org/column/article/98134>
