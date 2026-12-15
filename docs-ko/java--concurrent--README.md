---
title: "Java 동시성 프로그래밍 주제: 스레드, 락, JMM, CAS, AQS, 스레드 풀, 가상 스레드"
description: Java 동시성 프로그래밍 면접 및 학습 로드맵으로, 스레드, 락, synchronized, ReentrantLock, JMM, CAS, AQS, ThreadLocal, 스레드 풀, CompletableFuture, 가상 스레드를 다룹니다.
category: Java
tag:
  - Java
  - Java 동시성
  - Java 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: Java 동시성,Java 락,synchronized,ReentrantLock,JMM,CAS,AQS,ThreadLocal,스레드 풀,CompletableFuture,동시성 컨테이너,Atomic,가상 스레드
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/README.md

Java 동시성 프로그래밍은 백엔드 개발과 면접에서 가장 중요하면서도 가장 헷갈리기 쉬운 모듈 중 하나입니다. 동시성을 학습할 때는 API만 외워서는 안 되며, 스레드 생명주기, 락 메커니즘, 메모리 모델, 원자 연산, 스레드 풀, 동시성 유틸리티 클래스를 하나의 흐름으로 묶어 이해해야 합니다.

## 이런 분들께 적합합니다

- Java 동시성 프로그래밍을 체계적으로 학습하고 싶은 백엔드 개발자.
- 스레드, 락, JMM, CAS, AQS, 스레드 풀 등 면접 질문을 준비하는 분.
- 프로젝트에서 이미 멀티스레드를 사용하고 있지만 데드락, 스레드 풀 파라미터, ThreadLocal 누수 같은 문제에는 아직 익숙하지 않은 독자.
- 동시성 컨테이너, CompletableFuture, 가상 스레드 등 실무 엔지니어링 역량을 이해하고 싶은 엔지니어.

## 학습 핵심

- 스레드 생성, 생명주기, 컨텍스트 스위칭, 스레드 안전성과 흔한 동시성 문제.
- `synchronized`, `volatile`, `ReentrantLock`, 뮤텍스 락, 읽기-쓰기 락, 낙관적 락, 비관적 락의 적용 범위.
- JMM, happens-before, 명령어 재정렬, 가시성, 원자성, 순서성.
- CAS, Atomic 원자 클래스, AQS, 동시성 컨테이너와 블로킹 큐의 내부 원리.
- 스레드 풀 핵심 파라미터, 거부 정책, 작업 큐, 파라미터 설정과 운영 환경 실무.
- CompletableFuture, ThreadLocal, 가상 스레드를 실제 프로젝트에서 사용하는 방법과 위험.

## 권장 읽기 순서

1. [Java 동시성 면접 질문 총정리 (상)](java--concurrent--java-concurrent-questions-01.md): 먼저 스레드, 락, 스레드 안전성에 관한 기본 질문 목록을 잡습니다.
2. [Java 동시성 면접 질문 총정리 (중)](java--concurrent--java-concurrent-questions-02.md)와 [Java 동시성 면접 질문 총정리 (하)](java--concurrent--java-concurrent-questions-03.md): JMM, CAS, AQS, 스레드 풀, 동시성 도구를 이어서 채웁니다.
3. [Java 락 상세 설명](java--concurrent--java-lock.md), [낙관적 락과 비관적 락 상세 설명](java--concurrent--optimistic-lock-and-pessimistic-lock.md), [CAS 상세 설명](java--concurrent--cas.md), [JMM(Java 메모리 모델) 상세 설명](java--concurrent--jmm.md): 먼저 락 체계를 잡은 뒤 동시성 제어의 근본 의미를 이해합니다.
4. [AQS 상세 설명](java--concurrent--aqs.md), [ReentrantLock 구현으로 보는 AQS의 원리와 활용](java--concurrent--reentrantlock.md): Java 락과 동기화 도구를 깊이 이해합니다.
5. [Java 스레드 풀 상세 설명](java--concurrent--java-thread-pool-summary.md)과 [Java 스레드 풀 모범 사례](java--concurrent--java-thread-pool-best-practices.md): 운영 환경에서 가장 많이 쓰이는 동시성 기반 요소를 익힙니다.

## 핵심 문서

### 동시성 면접 질문

- [Java 동시성 면접 질문 총정리 (상)](java--concurrent--java-concurrent-questions-01.md): 스레드 기초, 스레드 안전성, 락, 흔한 동시성 문제를 다룹니다.
- [Java 동시성 면접 질문 총정리 (중)](java--concurrent--java-concurrent-questions-02.md): JMM, volatile, CAS, AQS 등 핵심 지식을 이어서 정리합니다.
- [Java 동시성 면접 질문 총정리 (하)](java--concurrent--java-concurrent-questions-03.md): 스레드 풀, 동시성 유틸리티 클래스, CompletableFuture, 가상 스레드 등의 내용을 보충합니다.

### 락, 메모리 모델, 동기화 도구

- [Java 락 상세 설명](java--concurrent--java-lock.md): 뮤텍스 락, 읽기-쓰기 락, 스핀 락부터 `synchronized`, `ReentrantLock`, AQS까지 Java 락 체계를 세웁니다.
- [낙관적 락과 비관적 락 상세 설명](java--concurrent--optimistic-lock-and-pessimistic-lock.md): 서로 다른 동시성 충돌 처리 전략을 이해합니다.
- [CAS 상세 설명](java--concurrent--cas.md): Compare-And-Swap, ABA 문제, 스핀 오버헤드를 이해합니다.
- [JMM(Java 메모리 모델) 상세 설명](java--concurrent--jmm.md): 가시성, 원자성, 순서성, happens-before를 익힙니다.
- [AQS 상세 설명](java--concurrent--aqs.md): 동기화 큐, 배타/공유 모드, 흔한 동기화 도구의 내부 구현을 이해합니다.
- [ReentrantLock 구현으로 보는 AQS의 원리와 활용](java--concurrent--reentrantlock.md): ReentrantLock을 통해 AQS를 깊이 이해합니다.

### 동시성 도구와 실무

- [Java 스레드 풀 상세 설명](java--concurrent--java-thread-pool-summary.md): 핵심 파라미터, 작업 큐, 거부 정책, 실행 흐름을 이해합니다.
- [Java 스레드 풀 모범 사례](java--concurrent--java-thread-pool-best-practices.md): 운영 환경의 스레드 풀 격리, 파라미터 설정, 모니터링 권장 사항을 정리합니다.
- [Java 주요 동시성 컨테이너 정리](java--concurrent--java-concurrent-collections.md): ConcurrentHashMap, CopyOnWriteArrayList, BlockingQueue 등의 컨테이너를 정리합니다.
- [Atomic 원자 클래스 정리](java--concurrent--atomic-classes.md): 기본 타입, 배열, 참조, 필드의 원자적 업데이트를 이해합니다.
- [ThreadLocal 상세 설명](java--concurrent--threadlocal.md): 스레드 로컬 변수, ThreadLocalMap, 메모리 누수 위험을 이해합니다.
- [CompletableFuture 상세 설명](java--concurrent--completablefuture-intro.md): 비동기 조합, 예외 처리, 스레드 풀 사용법을 익힙니다.
- [가상 스레드 자주 묻는 질문 정리](java--concurrent--virtual-thread.md): 가상 스레드의 위치, 적합한 시나리오, 사용 제약을 이해합니다.

## 자주 나오는 질문

- 스레드와 프로세스는 어떻게 다른가요? 스레드에는 어떤 상태가 있나요?
- 스레드 안전성이란 무엇인가요? 데드락은 어떻게 찾아내나요?
- 뮤텍스 락, 읽기-쓰기 락, 스핀 락은 어떻게 다른가요?
- `synchronized`와 `ReentrantLock`은 어떻게 다른가요?
- `volatile`은 원자성을 보장하나요? 어떤 문제를 해결하나요?
- JMM이란 무엇인가요? happens-before 규칙은 어디에 쓰이나요?
- CAS의 장단점은 무엇인가요? ABA 문제는 어떻게 해결하나요?
- AQS의 핵심 아이디어는 무엇인가요? 어떤 유틸리티 클래스가 AQS를 기반으로 하나요?
- 스레드 풀의 핵심 파라미터는 어떻게 설정하나요? 거부 정책은 어떻게 선택하나요?
- 왜 `Executors`로 직접 스레드 풀을 만드는 것을 권장하지 않나요?
- `ThreadLocal`은 왜 메모리 누수가 발생할 수 있나요?
- CompletableFuture의 기본 스레드 풀에는 어떤 위험이 있나요?
- 가상 스레드는 CPU 집약적 작업에 적합한가요?

## 관련 주제

- [Java 지식 체계](java--README.md)
- [Java 컬렉션 주제](java--collection--README.md)
- [JVM 주제](java--jvm--README.md)
- [Java IO 주제](java--io--README.md)
- [운영체제](cs-basics--operating-system--README.md)
