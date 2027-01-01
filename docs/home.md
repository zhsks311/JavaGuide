---
icon: "mdi:head-lightbulb-outline"
title: Java 면접 가이드(JavaGuide 백엔드 공통 면접 질문 정리)
description: JavaGuide Java 면접 가이드. Java 면접 단골 지식과 백엔드 면접 질문을 체계적으로 정리했으며, Java 기초, 컬렉션, 동시성, JVM, Spring, MySQL, Redis, 시스템 설계, 분산을 아우르고 신입·경력 공채 준비에 활용할 수 있습니다.
sitemap:
  changefreq: weekly
  priority: 1
head:
  - - meta
    - name: keywords
      content: Java 면접,Java 면접 가이드,Java 면접 단골 지식,Java 면접 질문,Java 기초 면접,JVM 면접,동시성 면접,스레드 풀 면접,Spring 면접,MySQL 면접,Redis 면접,시스템 설계 면접,분산 면접,백엔드 면접
---

<!-- markdownlint-disable MD024 -->

JavaGuide는 체계적으로 정리된 **Java 면접 가이드**이자 **백엔드 공통 면접 복습 자료**입니다. Java 기초, 컬렉션, 동시성 프로그래밍, JVM, Spring/Spring Boot, MySQL, Redis, 분산, 고동시성, 고가용성, 시스템 설계 등 핵심 지식을 다룹니다.

신입 공채, 경력 채용, 이직 면접을 준비하고 있다면 [Java 백엔드 면접 통과 계획](./interview-preparation/backend-interview-plan.md)부터 시작한 뒤, 아래 모듈에 따라 자주 나오는 Java 면접 단골 지식과 백엔드 면접 질문을 차근차근 복습하세요.

이 사이트의 모든 콘텐츠는 무료로 오픈소스 공개되어 있으며, 함께 [유지·보완](./javaguide/contribution-guideline.md)해 주시기를 환영합니다.

- **프로젝트 주소**: 한국어판 <https://github.com/zhsks311/JavaGuide> · 원본 <https://github.com/Snailclimb/JavaGuide>
- **온라인 읽기**: 한국어판 <https://zhsks311.github.io/JavaGuide/> · 원본(중국어) <https://javaguide.cn/>

## 추가 자료

- [Java 우수 오픈소스 프로젝트](./open-source-project/README.md): 학습, 실전, 이력서에 쓰기 좋은 Gitee/GitHub의 Java 오픈소스 프로젝트를 엄선했습니다.
- [우수 기술 서적 추천](./books/README.md): 한국에서 구할 수 있는 책으로 Java, 컴퓨터 기초, 데이터베이스, 분산 시스템, 검색 엔진, 소프트웨어 품질 분야를 정리했습니다.

## 면접 준비

- [⭐Java 백엔드 면접 통과 계획(백엔드 공통 체계 포함)](./interview-preparation/backend-interview-plan.md) (꼭 보세요 :+1:)
- [Java 면접을 효율적으로 준비하려면?](./interview-preparation/teach-you-how-to-prepare-for-the-interview-hand-in-hand.md)
- [Java 백엔드 면접 핵심 정리](./interview-preparation/key-points-of-interview.md)
- [Java 학습 로드맵(최신판, 4만 자 이상)](./interview-preparation/java-roadmap.md)
- [개발자 이력서 작성 가이드](./interview-preparation/resume-guide.md)
- [프로젝트 경험 가이드](./interview-preparation/project-experience-guide.md)
- [자주 나오는 면접 질문 자가 테스트](./interview-preparation/self-test-of-common-interview-questions.md)
- [우수 면접 후기 모음](./interview-preparation/interview-experience.md)
- [면접에서 너무 긴장될 때는?](./interview-preparation/how-to-handle-interview-nerves.md)
- [신입 공채에서 인턴 경험이 없다면? 인턴 경험은 어떻게 쓸까?](./interview-preparation/internship-experience.md)

## Java

### 기초

**지식 포인트/면접 질문 정리** : (필독 :+1: )：

- [Java 기초 주요 지식 포인트 & 면접 질문 정리(상)](./java/basis/java-basic-questions-01.md)
- [Java 기초 주요 지식 포인트 & 면접 질문 정리(중)](./java/basis/java-basic-questions-02.md)
- [Java 기초 주요 지식 포인트 & 면접 질문 정리(하)](./java/basis/java-basic-questions-03.md)

**주요 지식 포인트 상세 설명**：

- [왜 Java에는 값 전달만 있을까?](./java/basis/why-there-only-value-passing-in-java.md)
- [Java 직렬화 상세 설명](./java/basis/serialization.md)
- [제네릭 & 와일드카드 상세 설명](./java/basis/generics-and-wildcards.md)
- [Java 리플렉션 메커니즘 상세 설명](./java/basis/reflection.md)
- [Java 프록시 패턴 상세 설명](./java/basis/proxy.md)
- [BigDecimal 상세 설명](./java/basis/bigdecimal.md)
- [Java 매직 클래스 Unsafe 상세 설명](./java/basis/unsafe.md)
- [Java SPI 메커니즘 상세 설명](./java/basis/spi.md)
- [Java 문법적 설탕(Syntactic Sugar) 상세 설명](./java/basis/syntactic-sugar.md)

### 컬렉션

**지식 포인트/면접 질문 정리**：

- [Java 컬렉션 주요 지식 포인트 & 면접 질문 정리(상)](./java/collection/java-collection-questions-01.md) (필독 :+1:)
- [Java 컬렉션 주요 지식 포인트 & 면접 질문 정리(하)](./java/collection/java-collection-questions-02.md) (필독 :+1:)
- [Java 컬렉션 사용 시 주의사항 정리](./java/collection/java-collection-precautions-for-use.md)

**소스 코드 분석**：

- [ArrayList 핵심 소스 코드 + 확장 메커니즘 분석](./java/collection/arraylist-source-code.md)
- [LinkedList 핵심 소스 코드 분석](./java/collection/linkedlist-source-code.md)
- [HashMap 핵심 소스 코드 + 내부 자료구조 분석](./java/collection/hashmap-source-code.md)
- [ConcurrentHashMap 핵심 소스 코드 + 내부 자료구조 분석](./java/collection/concurrent-hash-map-source-code.md)
- [LinkedHashMap 핵심 소스 코드 분석](./java/collection/linkedhashmap-source-code.md)
- [CopyOnWriteArrayList 핵심 소스 코드 분석](./java/collection/copyonwritearraylist-source-code.md)
- [ArrayBlockingQueue 핵심 소스 코드 분석](./java/collection/arrayblockingqueue-source-code.md)
- [PriorityQueue 핵심 소스 코드 분석](./java/collection/priorityqueue-source-code.md)
- [DelayQueue 핵심 소스 코드 분석](./java/collection/delayqueue-source-code.md)

### IO

- [IO 기초 지식 정리](./java/io/io-basis.md)
- [IO 디자인 패턴 정리](./java/io/io-design-patterns.md)
- [IO 모델 상세 설명](./java/io/io-model.md)
- [NIO 핵심 지식 정리](./java/io/nio-basis.md)

### 동시성

**지식 포인트/면접 질문 정리** : (필독 :+1:)

- [Java 동시성 주요 지식 포인트 & 면접 질문 정리（상）](./java/concurrent/java-concurrent-questions-01.md)
- [Java 동시성 주요 지식 포인트 & 면접 질문 정리（중）](./java/concurrent/java-concurrent-questions-02.md)
- [Java 동시성 주요 지식 포인트 & 면접 질문 정리（하）](./java/concurrent/java-concurrent-questions-03.md)

**주요 지식 포인트 상세 설명**：

- [낙관적 락과 비관적 락 상세 설명](./java/concurrent/optimistic-lock-and-pessimistic-lock.md)
- [CAS 상세 설명](./java/concurrent/cas.md)
- [JMM(Java 메모리 모델) 상세 설명](./java/concurrent/jmm.md)
- **스레드 풀**：[Java 스레드 풀 상세 설명](./java/concurrent/java-thread-pool-summary.md)、[Java 스레드 풀 모범 사례](./java/concurrent/java-thread-pool-best-practices.md)
- [ThreadLocal 상세 설명](./java/concurrent/threadlocal.md)
- [Java 동시성 컨테이너 정리](./java/concurrent/java-concurrent-collections.md)
- [Atomic 원자 클래스 정리](./java/concurrent/atomic-classes.md)
- [AQS 상세 설명](./java/concurrent/aqs.md)
- [CompletableFuture 상세 설명](./java/concurrent/completablefuture-intro.md)

### JVM (필독 :+1:)

JVM 파트는 주로 [JVM 가상 머신 사양-Java8](https://docs.oracle.com/javase/specs/jvms/se8/html/index.html)과 저우즈밍 선생님의 [《Java 가상 머신 심층 이해(제3판)》](https://book.douban.com/subject/34907497/) (중국어) (중국어 도서)을 참고했습니다 (여러 번 읽기를 강력히 권장합니다!).

- **[⭐JVM 주요 면접 질문 정리](./java/jvm/jvm-interview-questions.md)**
- **[Java 메모리 영역](./java/jvm/memory-area.md)**
- **[JVM 가비지 컬렉션](./java/jvm/jvm-garbage-collection.md)**
- [클래스 파일 구조](./java/jvm/class-file-structure.md)
- **[클래스 로딩 과정](./java/jvm/class-loading-process.md)**
- [클래스 로더](./java/jvm/classloader.md)
- [【작성 예정】가장 중요한 JVM 파라미터 정리(번역 반쯤 보완)](./java/jvm/jvm-parameters-intro.md)
- [【보너스】쉬운 말로 알아보는 JVM](./java/jvm/jvm-intro.md)
- [JDK 모니터링 및 장애 처리 도구](./java/jvm/jdk-monitoring-and-troubleshooting-tools.md)

### 신규 기능

- **Java 8**：[Java 8 신규 기능 정리(번역)](./java/new-features/java8-tutorial-translate.md)、[Java8 주요 신규 기능 정리](./java/new-features/java8-common-new-features.md)
- [Java 9 신규 기능 개요](./java/new-features/java9.md)
- [Java 10 신규 기능 개요](./java/new-features/java10.md)
- [Java 11 신규 기능 개요](./java/new-features/java11.md)
- [Java 12 & 13 신규 기능 개요](./java/new-features/java12-13.md)
- [Java 14 & 15 신규 기능 개요](./java/new-features/java14-15.md)
- [Java 16 신규 기능 개요](./java/new-features/java16.md)
- [Java 17 신규 기능 개요](./java/new-features/java17.md)
- [Java 18 신규 기능 개요](./java/new-features/java18.md)
- [Java 19 신규 기능 개요](./java/new-features/java19.md)
- [Java 20 신규 기능 개요](./java/new-features/java20.md)
- [Java 21 신규 기능 개요](./java/new-features/java21.md)
- [Java 22 & 23 신규 기능 개요](./java/new-features/java22-23.md)
- [Java 24 신규 기능 개요](./java/new-features/java24.md)
- [Java 25 신규 기능 개요](./java/new-features/java25.md)

## Go

- [Go 기초 면접 질문 총정리](./go/go-basic-questions.md)
- [Go 동시성 프로그래밍 면접 질문 총정리](./go/go-concurrency-questions.md)
- [Go 런타임 면접 질문 총정리](./go/go-runtime-questions.md)
- [Go 백엔드 개발 면접 질문 총정리](./go/go-backend-questions.md)

## Python

- [Python 백엔드 면접 가이드](./python/)
- [Python 기초 면접 질문 정리](./python/python-basic-questions.md)
- [Python 동시성 프로그래밍 면접 질문 정리](./python/python-concurrency-questions.md)
- [Python 런타임 면접 질문 정리](./python/python-runtime-questions.md)
- [Python 백엔드 개발 면접 질문 정리](./python/python-backend-questions.md)

## 컴퓨터 기초

> 컴퓨터 기초(컴퓨터 네트워크, 운영체제, 자료구조와 알고리즘)는 별도 모듈로 분리되었습니다. 자세한 내용은 [컴퓨터 기초 지식 정리](./cs-basics/README.md)를 참고하세요.

## 데이터베이스

### 기초

- [데이터베이스 기초 지식 정리](./database/basis.md)
- [NoSQL 기초 지식 정리](./database/nosql.md)
- [문자 집합 상세 설명](./database/character-set.md)
- SQL :
  - [SQL 문법 기초 지식 정리](./database/sql/sql-syntax-summary.md)
  - [SQL 주요 면접 질문 정리](./database/sql/sql-questions-01.md)

### MySQL

**지식 포인트/면접 질문 정리：**

- **[MySQL 주요 지식 포인트 & 면접 질문 정리](./database/mysql/mysql-questions-01.md)** (필독 :+1:)
- [MySQL 고성능 최적화 규범 및 권장 사항 정리](./database/mysql/mysql-high-performance-optimization-specification-recommendations.md)

**주요 지식 포인트：**

- [MySQL 인덱스 상세 설명](./database/mysql/mysql-index.md)
- [MySQL 인덱스 무효화 시나리오 정리](./database/mysql/mysql-index-invalidation.md)
- [MySQL 트랜잭션 격리 수준 그림으로 보는 상세 설명)](./database/mysql/transaction-isolation-level.md)
- [MySQL 3대 로그(binlog, redo log, undo log) 상세 설명](./database/mysql/mysql-logs.md)
- [InnoDB 스토리지 엔진의 MVCC 구현](./database/mysql/innodb-implementation-of-mvcc.md)
- [MySQL에서 SQL 문의 실행 과정](./database/mysql/how-sql-executed-in-mysql.md)
- [MySQL 쿼리 캐시 상세 설명](./database/mysql/mysql-query-cache.md)
- [MySQL 실행 계획 분석](./database/mysql/mysql-query-execution-plan.md)
- [MySQL 자동 증가 기본 키는 반드시 연속적일까](./database/mysql/mysql-auto-increment-primary-key-continuous.md)
- [MySQL 시간 타입 데이터 저장 권장 사항](./database/mysql/some-thoughts-on-database-storage-time.md)
- [MySQL 암시적 형 변환으로 인한 인덱스 무효화](./database/mysql/index-invalidation-caused-by-implicit-conversion.md)

### Redis

**지식 포인트/면접 질문 정리** : (필독 :+1: )：

- [Redis 주요 지식 포인트 & 면접 질문 정리(상)](./database/redis/redis-questions-01.md)
- [Redis 주요 지식 포인트 & 면접 질문 정리(하)](./database/redis/redis-questions-02.md)

**주요 지식 포인트：**

- [자주 쓰는 3가지 캐시 읽기/쓰기 전략 상세 설명](./database/redis/3-commonly-used-cache-read-and-write-strategies.md)
- [Redis로 메시지 큐를 만들 수 있을까? 어떻게 구현할까?](./database/redis/redis-stream-mq.md)
- [Redis 5가지 기본 자료구조 상세 설명](./database/redis/redis-data-structures-01.md)
- [Redis 3가지 특수 자료구조 상세 설명](./database/redis/redis-data-structures-02.md)
- [Redis 영속화 메커니즘 상세 설명](./database/redis/redis-persistence.md)
- [Redis 메모리 단편화 상세 설명](./database/redis/redis-memory-fragmentation.md)
- [Redis 주요 블로킹 원인 정리](./database/redis/redis-common-blocking-problems-summary.md)
- [Redis 클러스터 상세 설명](./database/redis/redis-cluster.md)

### MongoDB

- [MongoDB 주요 지식 포인트 & 면접 질문 정리(상)](./database/mongodb/mongodb-questions-01.md)
- [MongoDB 주요 지식 포인트 & 면접 질문 정리(하)](./database/mongodb/mongodb-questions-02.md)

## 검색 엔진

[Elasticsearch 자주 나오는 면접 질문 정리](./database/elasticsearch/elasticsearch-questions-01.md)

## 개발 도구

### Maven

- [Maven 핵심 개념 정리](./tools/maven/maven-core-concepts.md)
- [Maven 모범 사례](./tools/maven/maven-best-practices.md)

### Gradle

[Gradle 핵심 개념 정리](./tools/gradle/gradle-core-concepts.md)(선택 사항, 현재 중국 내에서는 Maven을 쓰는 곳이 더 일반적입니다)

### Docker

- [Docker 핵심 개념 정리](./tools/docker/docker-intro.md)
- [Docker 실전](./tools/docker/docker-in-action.md)

### Git

- [Git 핵심 개념 정리](./tools/git/git-intro.md)
- [GitHub 실용 팁 정리](./tools/git/github-tips.md)

## 풀스택 개발 실전

백엔드 면접을 준비한다면 먼저 프런트엔드와 백엔드 연동 관련 단골 면접 질문 가운데 자신의 프로젝트와 관련된 것을 몇 개 골라 보세요. AI의 도움을 받아 자신의 백엔드 프로젝트에 관리 페이지를 추가하고 싶다면, [풀스택 학습 로드맵](./roadmap/full-stack-roadmap.md)을 따라 사용자 목록 페이지를 직접 수정해 보는 것을 권합니다. 예를 들어, 필터링한 뒤 목록이 비어 버렸을 때 요청에 담긴 페이지 번호가 잘못 전달된 것인지, 아니면 프런트엔드가 데이터를 받았는데도 화면에 표시하지 못한 것인지 어떻게 판단할까요?

- [백엔드 개발자의 풀스택 개발 실전(가이드)](./full-stack/)
- [백엔드 개발자는 프런트엔드 기술 스택을 어떻게 선택해야 할까요? Vue일까요, React일까요?](./full-stack/frontend-stack-selection.md)
- [백엔드 개발자가 갖춰야 할 JavaScript와 TypeScript 지식은 무엇일까요?](./full-stack/javascript-typescript-for-backend.md)
- [백엔드 개발자는 Vue와 React 프로젝트를 어떻게 읽어야 할까요?](./full-stack/vue-react-for-backend.md)
- [백엔드 개발자가 꼭 알아야 할 프런트엔드·백엔드 연동 단골 면접 질문](./full-stack/frontend-backend-interaction-interview-questions.md)
- [API는 하위 호환성을 어떻게 보장할까요?](./full-stack/spring-dto-compatibility.md)
- [프런트엔드·백엔드 분리 프로젝트 배포 시 자주 겪는 문제 정리](./full-stack/frontend-backend-deployment.md)
- [API 응답은 빠른데 페이지가 열릴 때는 왜 여전히 느릴까요?](./full-stack/frontend-backend-performance.md)

## 시스템 설계

- [⭐시스템 설계 단골 면접 질문 정리](./system-design/system-design-questions.md)
- [⭐디자인 패턴 단골 면접 질문 정리](./system-design/design-pattern.md)

### 기초

- [RestFul API 간단 튜토리얼](./system-design/basis/RESTfulAPI.md)
- [소프트웨어 공학 간단 튜토리얼](./system-design/basis/software-engineering.md)
- [코드 네이밍 가이드](./system-design/basis/naming.md)
- [코드 리팩터링 가이드](./system-design/basis/refactoring.md)
- [단위 테스트 가이드](./system-design/basis/unit-test.md)

### 주요 프레임워크

#### Spring/SpringBoot (필독 :+1:)

**지식 포인트/면접 질문 정리** :

- [Spring 주요 지식 포인트 & 면접 질문 정리](./system-design/framework/spring/spring-knowledge-and-questions-summary.md)
- [Spring Boot 주요 지식 포인트 & 면접 질문 정리](./system-design/framework/spring/springboot-knowledge-and-questions-summary.md)
- [Spring/Spring Boot 주요 애너테이션 정리](./system-design/framework/spring/spring-common-annotations.md)
- [SpringBoot 입문 가이드](https://github.com/Snailclimb/springboot-guide)

**주요 지식 포인트 상세 설명**：

- [IoC & AOP 상세 설명(빠르게 이해하기)](./system-design/framework/spring/ioc-and-aop.md)
- [Spring 트랜잭션 상세 설명](./system-design/framework/spring/spring-transaction.md)
- [Spring에서 사용된 디자인 패턴 상세 설명](./system-design/framework/spring/spring-design-patterns-summary.md)
- [SpringBoot 자동 설정 원리 상세 설명](./system-design/framework/spring/spring-boot-auto-assembly-principles.md)

#### MyBatis

[MyBatis 주요 면접 질문 정리](./system-design/framework/mybatis/mybatis-interview.md)

### 보안

#### 인증과 인가

- [인증과 인가 기본 개념 상세 설명](./system-design/security/basis-of-authority-certification.md)
- [JWT 기본 개념 상세 설명](./system-design/security/jwt-intro.md)
- [JWT의 장단점 분석 및 주요 문제 해결 방안](./system-design/security/advantages-and-disadvantages-of-jwt.md)
- [SSO 싱글 사인온 상세 설명](./system-design/security/sso-intro.md)
- [권한 시스템 설계 상세 설명](./system-design/security/design-of-authority-system.md)

#### 데이터 보안

- [주요 암호화 알고리즘 정리](./system-design/security/encryption-algorithms.md)
- [민감어 필터링 방안 정리](./system-design/security/sentive-words-filter.md)
- [데이터 마스킹 방안 정리](./system-design/security/data-desensitization.md)
- [왜 프런트엔드와 백엔드 모두에서 데이터 검증을 해야 할까](./system-design/security/data-validation.md)
- [왜 비밀번호를 잊었을 때 재설정만 가능하고 원래 비밀번호를 알려 주지 않을까?](./system-design/security/why-password-reset-instead-of-retrieval.md)

### 스케줄링 작업

[Java 스케줄링 작업 상세 설명](./system-design/schedule-task.md)

### Web 실시간 메시지 푸시

[Web 실시간 메시지 푸시 상세 설명](./system-design/web-real-time-message-push.md)

## 분산

- [분산 시스템 면접 준비](./distributed-system/distributed-system-interview-questions.md)
- [마이크로서비스 면접 준비](./distributed-system/microservices-interview-questions.md)
- [분산 시스템 입문](./distributed-system/distributed-system-intro.md)

### 이론 & 알고리즘 & 프로토콜

- [CAP 이론과 BASE 이론 해설](./distributed-system/protocol/cap-and-base-theorem.md)
- [분산 코디네이션 상세 설명](./distributed-system/protocol/centralized-and-decentralized.md)
- [비잔틴 장군 문제 상세 설명](./distributed-system/protocol/byzantine-generals-problem.md)
- [Paxos 알고리즘 해설](./distributed-system/protocol/paxos-algorithm.md)
- [Raft 알고리즘 해설](./distributed-system/protocol/raft-algorithm.md)
- [ZAB 프로토콜 해설](./distributed-system/protocol/zab.md)
- [Gossip 프로토콜 상세 설명](./distributed-system/protocol/gossip-protocol.md)
- [일관된 해싱 알고리즘 상세 설명](./distributed-system/protocol/consistent-hashing.md)

### RPC

- [RPC 기초 지식 정리](./distributed-system/rpc/rpc-intro.md)
- [Dubbo 주요 지식 포인트 & 면접 질문 정리](./distributed-system/rpc/dubbo.md)

### ZooKeeper

> 이 두 글은 내용이 일부 겹칠 수 있으니 둘 다 읽어 보시길 권합니다.

- [ZooKeeper 관련 개념 정리(입문)](./distributed-system/distributed-process-coordination/zookeeper/zookeeper-intro.md)
- [ZooKeeper 관련 개념 정리(심화)](./distributed-system/distributed-process-coordination/zookeeper/zookeeper-plus.md)

### API 게이트웨이

- [API 게이트웨이 기초 지식 정리](./distributed-system/api-gateway.md)
- [Spring Cloud Gateway 주요 지식 포인트 & 면접 질문 정리](./distributed-system/spring-cloud-gateway-questions.md)

### 분산 ID

- [분산 ID 주요 지식 포인트 & 면접 질문 정리](./distributed-system/distributed-id.md)
- [분산 ID 설계 가이드](./distributed-system/distributed-id-design.md)

### 분산 락

- [분산 락 소개](./distributed-system/distributed-lock.md)
- [분산 락 주요 구현 방안 정리](./distributed-system/distributed-lock-implementations.md)

### 분산 트랜잭션

[분산 트랜잭션 주요 지식 포인트 & 면접 질문 정리](./distributed-system/distributed-transaction.md)

### 분산 설정 센터

[분산 설정 센터 주요 지식 포인트 & 면접 질문 정리](./distributed-system/distributed-configuration-center.md)

## 고성능

### 데이터베이스 최적화

- [데이터베이스 읽기/쓰기 분리와 샤딩](./high-performance/read-and-write-separation-and-library-subtable.md)
- [데이터 핫/콜드 분리](./high-performance/data-cold-hot-separation.md)
- [주요 SQL 최적화 기법 정리](./high-performance/sql-optimization.md)
- [딥 페이징 소개 및 최적화 권장 사항](./high-performance/deep-pagination-optimization.md)

### 로드 밸런싱

[로드 밸런싱 주요 지식 포인트 & 면접 질문 정리](./high-performance/load-balancing.md)

### CDN

[CDN(콘텐츠 전송 네트워크) 주요 지식 포인트 & 면접 질문 정리](./high-performance/cdn.md)

### 메시지 큐

- [메시지 큐 면접 준비](./high-performance/message-queue/message-queue-interview-questions.md)
- [메시지 큐 기초 지식 정리](./high-performance/message-queue/message-queue.md)
- [Disruptor 주요 지식 포인트 & 면접 질문 정리](./high-performance/message-queue/disruptor-questions.md)
- [RabbitMQ 주요 지식 포인트 & 면접 질문 정리](./high-performance/message-queue/rabbitmq-questions.md)
- [RocketMQ 주요 지식 포인트 & 면접 질문 정리](./high-performance/message-queue/rocketmq-questions.md)
- [Kafka 주요 지식 포인트 & 면접 질문 정리](./high-performance/message-queue/kafka-questions-01.md)

## 고가용성

[고가용성 시스템 설계 가이드](./high-availability/high-availability-system-design.md)

### 중복 설계

[중복 설계 상세 설명](./high-availability/redundancy.md)

### Rate Limiting

[서비스 Rate Limiting 상세 설명](./high-availability/limit-request.md)

### 서비스 저하 & Circuit Breaker

[서비스 저하(Fallback) & Circuit Breaker 상세 설명](./high-availability/fallback-and-circuit-breaker.md)

### 타임아웃 & 재시도

[타임아웃 & 재시도 상세 설명](./high-availability/timeout-and-retry.md)

### 클러스터

같은 서비스를 여러 개 배포해 단일 장애점(SPOF)을 피합니다.

### 재해 복구 설계와 지역 간 액티브-액티브

**재해 복구** = 재해 대응 + 백업.

- **백업**: 시스템이 생성하는 모든 중요 데이터를 여러 벌 백업합니다.
- **재해 대응**: 다른 지역에 완전히 동일한 시스템을 두 개 구축합니다. 어느 한 곳의 시스템이 갑자기 중단되면 전체 애플리케이션 시스템을 다른 쪽으로 전환할 수 있어서 시스템이 정상적으로 서비스를 제공할 수 있습니다.

**지역 간 액티브-액티브**는 서비스를 서로 다른 지역에 배포하고 동시에 외부에 서비스를 제공하는 것을 말합니다. 전통적인 재해 복구 설계와의 가장 큰 차이는 "액티브-액티브"에 있으며, 즉 모든 사이트가 동시에 외부에 서비스를 제공한다는 점입니다. 지역 간 액티브-액티브는 화재, 지진 같은 자연재해나 인재 등 돌발 상황에 대응하기 위한 것입니다.

## Star 추이

원본 저장소(Snailclimb/JavaGuide)의 Star 추이입니다.

![Stars](https://api.star-history.com/svg?repos=Snailclimb/JavaGuide&type=Date)
