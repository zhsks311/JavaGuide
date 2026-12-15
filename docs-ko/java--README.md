---
title: "Java 지식 체계: 기초, 컬렉션, 동시성, JVM, IO, 신기능"
description: Java 면접과 지식 체계 학습 로드맵으로, Java 기초, 컬렉션 소스 코드, 동시성 프로그래밍, JVM, IO/NIO, Java 신기능을 다루며 신입 공채, 경력 채용, Java 백엔드 면접 복습에 적합합니다.
category: Java
tag:
  - Java
  - Java 기초
  - Java 면접
sitemap:
  changefreq: weekly
  priority: 0.95
head:
  - - meta
    - name: keywords
      content: Java,Java 기초,Java 컬렉션,Java 동시성,JVM,Java IO,Java NIO,Java 신기능,Java 면접 문제,Java 백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/README.md

이 **Java 지식 체계**는 Java 백엔드 학습과 면접 복습을 위한 것으로, "기초 문법 -> 컬렉션 컨테이너 -> 동시성 프로그래밍 -> IO/NIO -> JVM -> 신기능" 순서로 이 사이트의 Java 관련 글을 정리했습니다.

시간이 부족하다면 먼저 Java 기초, 컬렉션, 동시성, JVM의 면접 문제 정리를 보고 자주 나오는 질문 목록을 빠르게 만들어 보세요. 기초를 체계적으로 보충하고 싶다면 아래 주제 순서대로 읽으면 됩니다.

## 이런 분에게 적합합니다

- Java를 체계적으로 공부하고 있는 백엔드 개발자.
- 신입 공채, 경력 채용, 중견·대기업 Java 백엔드 면접을 준비하는 분.
- Java 기초, 컬렉션, 동시성, JVM, IO, 신기능을 하나로 엮어 복습하고 싶은 독자.
- 이미 Java 프로젝트를 작성해 봤지만 내부 원리, 소스 코드 설계, 엔지니어링 실무에 대한 이해가 체계적이지 못한 엔지니어.

## 학습 핵심

- Java 기본 문법, 객체 지향, 예외, 제네릭, 리플렉션, 프록시, 직렬화 등 핵심 메커니즘.
- List, Map, Queue, 동시성 컨테이너의 사용 범위, 소스 코드 구현, 자주 나오는 면접 문제.
- Java 스레드, 락, JMM, CAS, AQS, 스레드 풀, CompletableFuture, 가상 스레드.
- JVM 메모리 영역, 클래스 로딩, 가비지 컬렉션, 파라미터 설정, 모니터링 도구, 운영 환경 문제 분석.
- BIO, NIO, AIO, IO 모델, 그리고 데코레이터, 어댑터 등 IO 관련 디자인 패턴.
- Java 8부터 Java 26까지의 주요 신기능과 그중 실제로 일상 개발에 영향을 주는 기능.

## 권장 읽기 순서

1. [Java 기초 주제](java--basis--README.md): 먼저 문법, 객체 지향, 제네릭, 리플렉션, 프록시, 직렬화 등 기초 역량을 익힙니다.
2. [Java 컬렉션 주제](java--collection--README.md): ArrayList, LinkedList, HashMap, ConcurrentHashMap 등 자주 쓰는 컨테이너의 사용법과 소스 코드를 이해합니다.
3. [Java 동시성 프로그래밍 주제](java--concurrent--README.md): 스레드, 락, JMM, CAS, AQS, 스레드 풀, 동시성 유틸리티 클래스를 체계적으로 학습합니다.
4. [JVM 주제](java--jvm--README.md): 메모리 영역, 클래스 로딩, 가비지 컬렉션, JVM 파라미터, 운영 환경 분석을 이해합니다.
5. [Java IO 주제](java--io--README.md): BIO, NIO, AIO, Reactor, 멀티플렉싱, IO 디자인 패턴을 보충합니다.
6. [Java 신기능 주제](java--new-features--README.md): 버전별로 Lambda, Stream, 모듈화, var, Record, 가상 스레드 등 핵심 기능을 정리합니다.

## 핵심 글

### Java 기초

- [Java 기초 주제](java--basis--README.md): 기초 문법부터 핵심 메커니즘, 자주 나오는 Java 면접 문제까지 다룹니다.
- [Java 기초 자주 나오는 면접 문제 정리(상)](java--basis--java-basic-questions-01.md): Java 언어의 특징, 기초 문법, 객체 지향, 자주 쓰는 클래스를 다룹니다.
- [Java 기초 자주 나오는 면접 문제 정리(중)](java--basis--java-basic-questions-02.md): 이어서 예외, 제네릭, 리플렉션, 애너테이션과 자주 나오는 세부 사항을 정리합니다.
- [Java 기초 자주 나오는 면접 문제 정리(하)](java--basis--java-basic-questions-03.md): 고급 기초 지식과 자주 틀리는 부분을 보충합니다.
- [Java 값 전달 상세 설명](java--basis--why-there-only-value-passing-in-java.md): 값 전달, 참조 변수, 객체 수정 사이의 관계를 명확히 합니다.
- [Java 직렬화 상세 설명](java--basis--serialization.md): 직렬화 메커니즘, serialVersionUID, 보안 위험, 대안을 이해합니다.
- [Java 리플렉션 메커니즘 상세 설명](java--basis--reflection.md)과 [Java 프록시 패턴 상세 설명](java--basis--proxy.md): 프레임워크 내부에서 자주 쓰이는 메커니즘을 익힙니다.

### Java 컬렉션

- [Java 컬렉션 주제](java--collection--README.md): 컬렉션 프레임워크, 사용 시 주의 사항, 자주 보는 소스 코드 분석을 엮어 다룹니다.
- [Java 컬렉션 자주 나오는 면접 문제 정리(상)](java--collection--java-collection-questions-01.md)와 [Java 컬렉션 자주 나오는 면접 문제 정리(하)](java--collection--java-collection-questions-02.md): List, Set, Map, Queue, 동시성 컬렉션의 빈출 문제를 다룹니다.
- [Java 컬렉션 사용 시 주의 사항 정리](java--collection--java-collection-precautions-for-use.md): 컬렉션의 빈 값 확인, 순회, 확장, 스레드 안전성, 성능 관련 주의점을 정리합니다.
- [ArrayList 소스 코드 분석](java--collection--arraylist-source-code.md), [HashMap 소스 코드 분석](java--collection--hashmap-source-code.md), [ConcurrentHashMap 소스 코드 분석](java--collection--concurrent-hash-map-source-code.md): 소스 코드로 자주 쓰는 컨테이너의 설계 트레이드오프를 이해합니다.

### Java 동시성

- [Java 동시성 프로그래밍 주제](java--concurrent--README.md): 스레드, 락, 메모리 모델, 스레드 풀, 동시성 도구를 중심으로 전개합니다.
- [Java 동시성 자주 나오는 면접 문제 정리(상)](java--concurrent--java-concurrent-questions-01.md), [Java 동시성 자주 나오는 면접 문제 정리(중)](java--concurrent--java-concurrent-questions-02.md), [Java 동시성 자주 나오는 면접 문제 정리(하)](java--concurrent--java-concurrent-questions-03.md): 동시성 면접 질문 목록을 만듭니다.
- [JMM(Java 메모리 모델) 상세 설명](java--concurrent--jmm.md): 가시성, 원자성, 순서성, happens-before를 이해합니다.
- [CAS 상세 설명](java--concurrent--cas.md), [AQS 상세 설명](java--concurrent--aqs.md), [Java 스레드 풀 상세 설명](java--concurrent--java-thread-pool-summary.md): 동시성 내부 구조의 빈출 시험 포인트를 익힙니다.
- [가상 스레드 자주 묻는 질문 정리](java--concurrent--virtual-thread.md): Project Loom이 동시성 모델에 미치는 영향을 이해합니다.

### JVM과 IO

- [JVM 주제](java--jvm--README.md): 메모리, 클래스 로딩, GC, 파라미터, 도구, 운영 환경 분석을 중심으로 전개합니다.
- [Java 메모리 영역 상세 설명(핵심)](java--jvm--memory-area.md): 프로그램 카운터, 가상 머신 스택, 네이티브 메서드 스택, 힙, 메서드 영역을 이해합니다.
- [JVM 가비지 컬렉션 상세 설명(핵심)](java--jvm--jvm-garbage-collection.md): 객체 생존 판단, 가비지 컬렉션 알고리즘, 주요 가비지 컬렉터를 이해합니다.
- [클래스 로딩 과정 상세 설명](java--jvm--class-loading-process.md)과 [클래스 로더 상세 설명(핵심)](java--jvm--classloader.md): 클래스 생명주기와 부모 위임 모델을 익힙니다.
- [Java IO 주제](java--io--README.md): BIO, NIO, AIO부터 IO 모델과 IO 디자인 패턴까지 다룹니다.
- [Java IO 기초 지식 정리](java--io--io-basis.md), [Java NIO 핵심 지식 정리](java--io--nio-basis.md), [Java IO 모델 상세 설명](java--io--io-model.md): 네트워크 프로그래밍과 미들웨어 학습의 선행 지식을 보충합니다.

### Java 신기능

- [Java 신기능 주제](java--new-features--README.md): 버전별로 Java 8 이후의 주요 언어, 표준 라이브러리, JVM 기능을 정리합니다.
- [Java 8 신기능 실전](java--new-features--java8-common-new-features.md): Lambda, Stream, Optional, 인터페이스 기본 메서드, 새로운 날짜 API를 익힙니다.
- [Java 11 신기능 개요(중요)](java--new-features--java11.md), [Java 17 신기능 개요(중요)](java--new-features--java17.md), [Java 21 신기능 개요(중요)](java--new-features--java21.md): LTS 버전에서 오래 사용할 수 있는 기능에 우선 주목합니다.

## 빈출 질문

- Java는 왜 값 전달일까요? 객체 참조를 인자로 전달할 때 실제로 무슨 일이 일어날까요?
- `String`, `StringBuilder`, `StringBuffer`의 차이는 무엇인가요?
- `equals()`와 `hashCode()`는 어떤 관계인가요?
- `ArrayList`와 `LinkedList`는 어떻게 선택하나요? `HashMap`은 왜 스레드에 안전하지 않나요?
- `ConcurrentHashMap`은 JDK 7과 JDK 8에서 어떤 변화가 있었나요?
- `synchronized`와 `ReentrantLock`의 차이는 무엇인가요?
- JMM은 가시성, 순서성, 원자성을 어떻게 보장하나요?
- 스레드 풀의 핵심 파라미터는 어떻게 설정하나요? 왜 `Executors`를 직접 사용하는 것을 권장하지 않나요?
- JVM 메모리 영역은 어떻게 나뉘나요? 어떤 영역에서 OOM이 발생할 수 있나요?
- G1, ZGC, Shenandoah는 각각 어떤 시나리오에 적합한가요?
- BIO, NIO, AIO의 차이는 무엇인가요? Reactor 모델은 어떤 문제를 해결하나요?
- Java 8, 11, 17, 21의 신기능 중 어떤 것을 익히는 것이 가장 가치 있나요?

## 관련 주제

- [컴퓨터 기초](cs-basics--README.md)
- [시스템 설계](system-design--README.md)
- [데이터베이스](database--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [고성능 시스템 지식 체계](high-performance--README.md)
