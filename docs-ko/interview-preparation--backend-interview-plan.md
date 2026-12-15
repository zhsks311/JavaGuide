---
title: 2026 최신판 Java 백엔드 면접 합격 계획 (백엔드 공통 체계 포함)
description: Java 백엔드 면접 준비 계획으로, 4주 압축판과 8주 표준판을 제공합니다. 프로젝트와 이력서, Java 핵심, MySQL, Redis, Spring, 컴퓨터 기초, 분산, 고가용성, JVM을 다루며 단계별 산출물과 자가 점검 방법을 제시합니다.
category: 면접 준비
icon: mdi:star-outline
head:
  - - meta
    - name: keywords
      content: Java 백엔드 면접,면접 준비 계획,면접 가이드,면접 단골 지식,신입 공채,경력 채용,프로젝트 경험,Java 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/interview-preparation/backend-interview-plan.md

JavaGuide의 면접 질문을 처음부터 끝까지 읽는 것은 자료를 읽는 일을 마쳤다는 뜻일 뿐입니다. 면접관은 보통 이력서와 프로젝트에서 질문을 시작하고, 그 안에 있는 Java, MySQL, Redis, Spring, 메시지 큐 같은 주제로 꼬리 질문을 이어 갑니다. 지식 베이스 목차 순서대로만 복습하면 글은 많이 읽어도 막상 직접 답할 차례에는 어디서부터 말해야 할지 모르는 일이 쉽게 생깁니다.

이 계획은 프로젝트와 이력서를 앞에 두고, 기술 지식은 이력서와 목표 직무에 따라 펼쳐 갑니다. 계획은 4주 압축판과 8주 표준판으로 나뉩니다. 시간이 부족하면 직무와 관련 없는 확장 내용을 덜어내세요. 모든 주제를 대충 훑고 지나가는 식으로 압축하면 안 됩니다.

## 먼저 4주와 8주 중 선택하기

| 단계                     | 4주 압축판                                   | 8주 표준판                                  |
| ------------------------ | -------------------------------------------- | ------------------------------------------- |
| 사전 점검                | 1~2일차                                      | 1~2일차                                     |
| 프로젝트와 이력서        | 1주차 남은 기간                              | 1주차                                       |
| Java, MySQL, Redis       | 2주차                                        | 2~4주차                                     |
| Spring과 시스템 설계     | 3주차 전반                                   | 5주차                                       |
| 컴퓨터 기초와 알고리즘   | 매일 틈틈이, 직무에 따라 취사선택            | 6주차에 집중 복습, 알고리즘은 매일 꾸준히 연습 |
| 분산, JVM, 장애 분석     | 3주차 후반~4주차, 이력서에 맞춰 선택        | 7주차                                       |
| 모의 면접과 보완         | 마지막 2일                                   | 8주차                                       |

4주판은 주요 지식을 이미 공부했고 지금은 집중적으로 복습해야 하는 사람에게 적합합니다. Java 백엔드 지식을 처음 체계적으로 공부한다면 8주도 출발점일 뿐입니다. 하루에 꾸준히 낼 수 있는 시간이 2시간 미만이면 8주판을 우선 선택하세요. 이미 지원을 시작했거나 면접이 임박했다면 4주판으로 가도 되지만, 복습 범위는 이력서에 맞춰 좁혀야 합니다. 이력서에 Kafka를 쓰지 않았고 채용 공고에도 관련 요구가 없다면 메시지 큐 구현 세부 사항에 이틀, 사흘을 쓸 필요는 없습니다.

알고리즘은 마지막에 몰아서 벼락치기하지 마세요. 필기 시험이나 코딩 테스트가 있는 직무라면 첫 주부터 꾸준히 연습하세요. 알고리즘을 보지 않는 직무라면 그 시간을 프로젝트, 데이터베이스, 시나리오 문제에 쓰세요.

## 어느 정도면 안다고 할 수 있을까

"읽어 본 것"과 "면접에서 답할 수 있는 것"은 큰 차이가 있습니다. 같은 질문이라도 최소한 아래 세 단계를 거쳐야 합니다.

| 단계               | 자가 점검 방법                                                        |
| ------------------ | --------------------------------------------------------------------- |
| 답할 수 있다       | 자료를 보지 않고 30~60초 안에 결론과 핵심 키워드를 말한다             |
| 꼬리 질문에 답한다 | 구현 원리, 적용 조건, 흔한 실패 양상, 대안까지 이어서 설명한다        |
| 프로젝트에 연결한다 | 프로젝트에서 사용했는지, 왜 그렇게 선택했는지, 어떤 제약이 있었는지, 결과를 어떻게 검증했는지 설명한다 |

복습 기록을 복잡하게 만들 필요는 없습니다. "질문, 자료 링크, 현재 단계, 답하지 못한 부분" 네 개의 열만 남기면 충분합니다. 그날 읽은 내용은 최소 한 번은 자료 없이 소리 내어 답해 보세요. 답이 안 나오면 원문으로 돌아가 확인하되, 반복해서 읽는 것으로 떠올리는 연습을 대신하지 마세요.

## 0단계: 먼저 범위를 정하기

1~2일 동안 세 가지를 끝냅니다. 목표 직무를 정하고, 이력서를 점검하고, 현재 실력을 가늠하는 자가 점검을 한 번 해 봅니다.

먼저 지원할 직무의 채용 공고를 몇 개 모아 반복해서 나오는 기술을 기록하고, 이력서와 하나씩 대조합니다. 복습 범위는 주로 두 곳에서 나옵니다. 공고가 명시적으로 요구하는 것, 그리고 이력서에 스스로 적은 것입니다. 이력서에 "Redis에 능숙", "주문 모듈 담당", "Kafka로 비동기 작업 처리"라고 적었다면, 이후에 그에 대응하는 질문과 프로젝트 세부 내용으로 답할 수 있어야 합니다.

이 단계에서 최소한 다음 네 가지 자료를 남깁니다.

- 바로 지원할 수 있는 PDF 이력서 한 부.
- 30~60초 분량의 자기소개 개요.
- 프로젝트별 프로젝트 정리본 한 장.
- 우선순위대로 정렬한 복습 질문 목록.

준비 방법은 [Java 면접을 효율적으로 준비하는 방법](interview-preparation--teach-you-how-to-prepare-for-the-interview-hand-in-hand.md)과 [Java 백엔드 면접 핵심 요약](interview-preparation--key-points-of-interview.md)을 참고하세요.

이력서가 아직 확정되지 않았다면 먼저 [개발자 이력서 작성 가이드](interview-preparation--resume-guide.md)를 보세요. 복습하면서 이력서에 새 기술을 자꾸 추가하면 복습 범위가 계속 늘어나니 피해야 합니다.

## 1단계: 프로젝트와 이력서 깊이 파기

프로젝트는 보통 기술 꼬리 질문의 진입점입니다. 프로젝트를 제대로 설명하지 못하면 컴포넌트 원리를 아무리 많이 외워도 답을 자신의 경험으로 이어 가기 어렵습니다.

핵심 프로젝트마다 다음 내용을 정리하세요.

| 내용               | 답해야 할 질문                                                     |
| ------------------ | ------------------------------------------------------------------ |
| 비즈니스 배경      | 프로젝트를 누가 사용하는지, 어떤 문제를 해결하는지, 핵심 흐름이 무엇인지 |
| 개인 역할          | 어떤 API, 테이블, 작업, 모듈을 직접 맡았고 어느 정도까지 참여했는지 |
| 요청 흐름          | 요청 하나가 어떤 서비스, 캐시, 데이터베이스, 메시지 큐를 거치는지  |
| 기술 선택          | 왜 현재 방식을 채택했는지, 무엇과 비교했는지, 어떤 대가를 치렀는지 |
| 난제 또는 장애     | 증상이 무엇이었고, 어떻게 원인을 찾고 수정하고 검증했는지          |
| 프로젝트 지표      | 수치가 운영 환경에서 나왔는지 테스트에서 나왔는지, 집계 기준과 비교 조건이 무엇인지 |
| 담당 범위          | 어떤 부분을 다른 동료나 팀이 맡았는지                              |

프로젝트마다 30초 버전과 3분 버전을 준비하세요. 30초 버전은 비즈니스, 역할, 핵심 포인트 하나를 말합니다. 3분 버전은 거기에 핵심 흐름, 기술 선택, 그리고 꼬리 질문으로 이어질 만한 문제 하나를 덧붙입니다. 대본을 글자 그대로 외우지 말고, 순서와 키워드만 기억하세요. 구체적인 작성법은 [백엔드 프로젝트 면접에서 어떻게 설명할까?](interview-preparation--backend-project-interview-guide.md)를 보세요.

프로젝트에 쓰인 기술별로 질문을 계속 뽑아 보세요. 예를 들어 Redis로 상품 정보를 캐시했다면 최소한 Key 설계, 만료 전략, 캐시 미스, 데이터 일관성, Redis를 쓸 수 없을 때의 처리를 준비해야 합니다. 스레드 풀을 썼다고 적었다면 작업 유형, 핵심 파라미터, 큐, 거부 정책, 다운스트림의 처리 능력까지 설명할 수 있어야 합니다.

프로젝트 성과는 수치로 나타낼 수 있지만 숫자에는 반드시 출처가 있어야 합니다. 운영 지표가 없다면 테스트 환경에서 추가로 측정하고, 장비 사양, 데이터 규모, 동시성 모델, 테스트 시간을 함께 밝히세요. 연습용 프로젝트에 운영 QPS를 지어내서는 안 되고, 읽어 보기만 한 모듈을 자신이 맡은 것처럼 써서도 안 됩니다.

인턴이나 정식 프로젝트 경험이 없어도 준비할 수 있습니다. 강의를 따라 만든 프로젝트, 2차 개발한 오픈소스 프로젝트, 수업 과제, 대회 프로젝트도 모두 쓸 수 있습니다. 핵심은 자신이 어떤 변경을 했는가입니다. 기능을 추가했는지, 테이블 구조를 조정했는지, 테스트를 보강했는지, 버그를 고쳤는지, 서로 다른 방안을 비교했는지 등입니다. [프로젝트 경험 가이드](interview-preparation--project-experience-guide.md), [신입 공채에서 인턴 경험이 없다면?](interview-preparation--internship-experience.md), [Java 우수 오픈소스 실전 프로젝트](open-source-project--practical-project.md)를 이어서 읽어 보세요.

이 단계를 마치면 프로젝트 하나를 무작위로 골라 자료 없이 다음 네 가지 질문에 답해 보세요.

1. 이 프로젝트는 어떤 문제를 해결하고, 당신은 무엇을 맡았나요?
2. 핵심 요청 하나는 어떻게 흘러가나요?
3. 가장 설명할 가치가 있는 기술 선택은 무엇이고, 왜 그랬나요?
4. 어떤 문제를 겪었고, 결론은 어떤 증거로 뒷받침되나요?

## 2단계: Java, MySQL, Redis

이 세 부분은 범위가 매우 넓어서 시간을 균등하게 나누는 것은 적절하지 않습니다. 먼저 무작위로 질문을 뽑아 한 바퀴 돌려 보고, 정의만 말할 수 있는 주제에 시간을 더 투입하세요. 이미 프로젝트와 연결해 답할 수 있는 내용은 복기만 하면 됩니다.

### Java 기초, 컬렉션, 동시성

먼저 Java 기초, 컬렉션, 동시성 세 묶음의 글을 읽으세요.

- [Java 기초 자주 나오는 면접 질문 (상)](java--basis--java-basic-questions-01.md), [(중)](java--basis--java-basic-questions-02.md), [(하)](java--basis--java-basic-questions-03.md)
- [Java 컬렉션 자주 나오는 면접 질문 (상)](java--collection--java-collection-questions-01.md), [(하)](java--collection--java-collection-questions-02.md)
- [Java 동시성 자주 나오는 면접 질문 (상)](java--concurrent--java-concurrent-questions-01.md), [(중)](java--concurrent--java-concurrent-questions-02.md), [(하)](java--concurrent--java-concurrent-questions-03.md)

기초 부분은 자주 나오는 개념과 코드 동작을 설명할 수 있어야 합니다. 컬렉션은 선택 기준, 확장(Resize), 스레드 안전성, 흔한 오용에 초점을 두세요. 동시성은 스레드 상태, 락, JMM, ThreadLocal, 스레드 풀, 비동기 작업을 하나로 엮어 설명할 수 있어야 합니다. 이력서에 동시성 프로그래밍이 포함되어 있다면 [JMM](java--concurrent--jmm.md), [스레드 풀 상세 설명](java--concurrent--java-thread-pool-summary.md), [ThreadLocal](java--concurrent--threadlocal.md), [AQS](java--concurrent--aqs.md), [CompletableFuture](java--concurrent--completablefuture-intro.md)를 더 깊이 보세요.

### MySQL

[MySQL 자주 나오는 면접 질문 정리](database--mysql--mysql-questions-01.md)를 주축으로 삼는 것이 좋습니다. 인덱스, 트랜잭션, 락 부분을 읽을 때 전문 주제 글로 들어가세요.

- [MySQL 인덱스 상세 설명](database--mysql--mysql-index.md)
- [MySQL 3대 로그](database--mysql--mysql-logs.md)
- [트랜잭션 격리 수준](database--mysql--transaction-isolation-level.md)
- [InnoDB의 MVCC 구현](database--mysql--innodb-implementation-of-mvcc.md)
- [MySQL에서 SQL은 어떻게 실행되는가](database--mysql--how-sql-executed-in-mysql.md)
- [MySQL 실행 계획 분석](database--mysql--mysql-query-execution-plan.md)

인덱스 질문에서 최좌측 일치와 인덱스 무효화에서 멈추지 마세요. 프로젝트의 SQL 한 건을 놓고 조회 조건, 데이터 분포, 실행 계획, 스캔한 행 수, 최종적으로 어떻게 수정했는지 설명하세요. 트랜잭션 질문도 코드로 내려와야 합니다. 트랜잭션 범위가 왜 너무 큰지, 어떤 호출을 트랜잭션 안에 넣으면 안 되는지, Spring 트랜잭션이 어떤 경우에 무효가 되는지를 설명할 수 있어야 합니다.

### Redis

먼저 [Redis 자주 나오는 면접 질문 (상)](database--redis--redis-questions-01.md)과 [(하)](database--redis--redis-questions-02.md)를 읽고, 이후 프로젝트에 맞춰 전문 주제를 고르세요.

- 데이터 구조: [5가지 기본 데이터 타입](database--redis--redis-data-structures-01.md), [3가지 특수 데이터 타입](database--redis--redis-data-structures-02.md), [스킵 리스트](database--redis--redis-skiplist.md)
- 캐시 문제: [캐시 기초](database--redis--cache-basics.md), [자주 쓰는 캐시 읽기/쓰기 전략](database--redis--3-commonly-used-cache-read-and-write-strategies.md)
- 운영과 저장: [영속화](database--redis--redis-persistence.md), [메모리 단편화](database--redis--redis-memory-fragmentation.md), [흔한 블로킹 원인](database--redis--redis-common-blocking-problems-summary.md)
- 비즈니스 활용: [Redis 지연 작업](database--redis--redis-delayed-task.md), [Redis Stream으로 메시지 큐 구현하기](database--redis--redis-stream-mq.md)

Redis를 준비할 때 데이터 타입만 외우지 마세요. 프로젝트에서 실제 캐시 흐름 하나를 골라 처음부터 끝까지 설명해 보세요. 요청이 캐시를 어떻게 읽는지, 캐시 미스 후 어디에서 데이터를 조회하는지, 조회한 뒤 어떻게 채워 넣는지, 캐시는 얼마 동안 유지되는지, Redis에 장애가 나면 서비스가 어떻게 대비하는지를 설명하는 것입니다.

복습을 마친 뒤에는 Java, MySQL, Redis 질문을 섞어서 각 분야에서 5개씩 뽑으세요. 문제마다 먼저 한두 문장으로 결론을 말하고, 이어서 꼬리 질문 두 번에 답합니다. "왜 그런가요?", "프로젝트에서는 어떻게 쓰나요?" 막히는 문제가 있으면 해당 글로 돌아가 그 지식 하나만 보강하세요. 장 전체를 다시 읽을 필요는 없습니다.

## 3단계: Spring과 시스템 설계

### Spring, Spring Boot, MyBatis

Spring 준비의 핵심은 프로젝트에서 실제로 쓴 기능입니다. 먼저 [Spring 자주 나오는 면접 질문](system-design--framework--spring--spring-knowledge-and-questions-summary.md)과 [Spring Boot 자주 나오는 면접 질문](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/springboot-knowledge-and-questions-summary.md)을 읽고, 아래 전문 주제를 보충하세요.

- [IoC와 AOP](system-design--framework--spring--ioc-and-aop.md)
- [Spring 트랜잭션](system-design--framework--spring--spring-transaction.md)
- [Spring Boot 자동 구성](system-design--framework--spring--spring-boot-auto-assembly-principles.md)
- [Spring에서 사용되는 디자인 패턴](system-design--framework--spring--spring-design-patterns-summary.md)
- [MyBatis 자주 나오는 면접 질문](system-design--framework--mybatis--mybatis-interview.md)

자가 점검에서 어노테이션의 의미만 설명하지 마세요. 프로젝트와 연결해서 Bean이 어떻게 생성되는지, AOP를 어디에 썼는지, 트랜잭션 경계를 어떻게 나누는지, 어떤 트랜잭션이 왜 무효가 되었는지, MyBatis가 최종적으로 어떤 SQL을 실행했는지를 설명하세요. 프로젝트에서 Netty, 리액티브 프로그래밍, 복잡한 확장 포인트를 쓰지 않았다면, 범위를 넓히려고 급하게 이력서에 끼워 넣을 필요가 없습니다.

### 인증, 인가, 흔한 보안 문제

이력서에 로그인, 권한, 오픈 API가 있다면 [인증·인가 기초](system-design--security--basis-of-authority-certification.md), [JWT](system-design--security--jwt-intro.md), [SSO](system-design--security--sso-intro.md), [권한 시스템 설계](system-design--security--design-of-authority-system.md)를 준비하세요. 답변할 때는 인증 정보를 어디에 두는지, 권한을 어느 위치에서 검증하는지, Token을 어떻게 무효화하는지, API에서 권한 우회와 중복 제출을 어떻게 막는지를 분명히 설명해야 합니다.

### 시스템 설계와 시나리오 문제

시스템 설계 문제는 요구 사항과 제약을 먼저 확인한 뒤에 컴포넌트를 그리기 시작하세요. 다음 순서로 답을 전개합니다.

1. 사용자 규모, 요청량, 지연 시간, 가용성, 일관성 요구 사항을 명확히 한다.
2. 핵심 비즈니스 흐름, 데이터 모델, API를 도출한다.
3. 동작하는 기본 방안을 제시한다.
4. 병목에 따라 캐시, 비동기, 샤딩, Rate Limiting, 서비스 저하(Fallback)를 추가한다.
5. 실패 시나리오, 데이터 일관성, 모니터링, 용량 검증을 설명한다.

입문으로는 [시스템 설계 자주 나오는 면접 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/system-design-questions.md), [고성능 시스템 설계 면접 질문](high-performance--high-performance-system-interview-questions.md), [고가용성 시스템 설계 면접 질문](high-availability--high-availability-system-interview-questions.md)을 먼저 보세요.

마친 뒤에는 문제 두 개를 골라 기존 아키텍처 그림을 보지 않고 구두로 설명해 보세요. 처음에는 기본 방안을 제시하고, 면접관이 트래픽, 장애, 일관성 요구를 추가하면 그에 맞춰 조정합니다. 방안이 왜 바뀌는지를 분명히 설명하는 것이 핵심입니다.

## 4단계: 컴퓨터 기초와 알고리즘

컴퓨터 기초 복습의 깊이는 직무와 면접 절차에 따라 정해집니다. 필기 시험, 알고리즘 면접, 손코딩 단계가 있다면 알고리즘을 첫 주부터 꾸준히 연습해야 합니다. 직무가 비즈니스 개발에 더 무게를 두더라도 네트워크, 운영체제, 흔한 자료구조는 답할 수 있어야 합니다.

### 알고리즘과 자료구조

먼저 [알고리즘 주제](cs-basics--algorithms--README.md)로 범위를 정하고, [이진 탐색](cs-basics--algorithms--binary-search.md), [투 포인터와 슬라이딩 윈도우](cs-basics--algorithms--two-pointers-and-sliding-window.md), [DFS/BFS](cs-basics--algorithms--dfs-bfs.md), [백트래킹](cs-basics--algorithms--backtracking.md), [동적 계획법](cs-basics--algorithms--dynamic-programming.md), [Top K](cs-basics--algorithms--top-k.md)를 연습하세요.

문제를 풀 때는 틀린 문제와 경계 조건을 남기고, 템플릿만 외우려 하지 마세요. 최소한 시간 복잡도를 설명할 수 있어야 하고, 흔한 연결 리스트, 트리 순회, 이진 탐색, 해시, 힙 관련 문제를 손으로 작성할 수 있어야 합니다. 이력서에 어떤 자료구조를 썼다면 그것이 현재 상황에 왜 적합한지도 설명해야 합니다.

### 컴퓨터 네트워크와 운영체제

네트워크는 먼저 [컴퓨터 네트워크 자주 나오는 면접 질문 (상)](cs-basics--network--other-network-questions.md)과 [(하)](cs-basics--network--other-network-questions2.md)를 훑고, 이어서 [URL을 입력하고 페이지가 표시되기까지의 과정](cs-basics--network--the-whole-process-of-accessing-web-pages.md), [HTTP와 HTTPS](cs-basics--network--http-vs-https.md), [TCP 3-way handshake와 4-way handshake](cs-basics--network--tcp-connection-and-disconnection.md), [TCP는 어떻게 신뢰성 있는 전송을 보장하는가](cs-basics--network--tcp-reliability-guarantee.md)를 중점적으로 보세요.

운영체제는 [운영체제 자주 나오는 면접 질문 (상)](cs-basics--operating-system--operating-system-basic-questions-01.md)과 [(하)](cs-basics--operating-system--operating-system-basic-questions-02.md)를 중심으로 하고, 프로세스와 스레드, 가상 메모리, I/O, 데드락, 시스템 콜을 중점 점검하세요. 정의만 외우지 말고, 이것들을 Java 스레드, 파일 I/O, 네트워크 요청, OOM, 컨텍스트 스위칭과 연결해 보세요.

## 5단계: 분산, 고성능, 고가용성

이 단계는 이력서와 직무를 따라갑니다. 프로젝트가 단일 애플리케이션이고 직무에도 분산 요구가 없다면 흔한 질문을 익혀 두는 정도면 됩니다. 이력서에 마이크로서비스, 메시지 큐, 분산 락, 데이터베이스 샤딩을 적었다면 해당 주제는 꼬리 질문을 버텨 낼 수 있어야 합니다.

| 이력서나 직무에 나오는 내용 | 복습 진입점                                                                                                                                                                                                                    | 최소한 준비할 수준                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| 마이크로서비스, RPC         | [마이크로서비스 면접 질문](distributed-system--microservices-interview-questions.md), [RPC 기초](distributed-system--rpc--rpc-intro.md)                                                                                      | 서비스를 어떻게 나누는지, 호출 타임아웃과 재시도는 어떻게 하는지, 장애를 어떻게 격리하는지 |
| 게이트웨이, 설정 센터       | [API 게이트웨이](distributed-system--api-gateway.md), [분산 설정 센터](distributed-system--distributed-configuration-center.md)                                                                                            | 요청 라우팅, 인증, Rate Limiting, 설정 푸시와 장애 처리 |
| 분산 ID, 락, 트랜잭션       | [분산 ID](distributed-system--distributed-id.md), [분산 락](distributed-system--distributed-lock-implementations.md), [분산 트랜잭션](distributed-system--distributed-transaction.md)                                      | 선택 조건, 정확성 위험, 타임아웃과 실패 복구           |
| 메시지 큐                   | [메시지 큐 면접 질문](high-performance--message-queue--message-queue-interview-questions.md)                                                                                                                                  | 발행 실패, 중복 소비, 순서, 적체, 다운스트림 용량      |
| 고동시성과 데이터베이스 최적화 | [고성능 시스템 설계](high-performance--high-performance-system-interview-questions.md), [SQL 최적화](high-performance--sql-optimization.md)                                                                               | 병목 위치, 용량 상한, 캐시와 비동기가 가져오는 비용    |
| 안정성 구축                 | [고가용성 시스템 설계](high-availability--high-availability-system-design.md), [타임아웃과 재시도](high-availability--timeout-and-retry.md), [Rate Limiting](high-availability--limit-request.md), [멱등성](high-availability--idempotency.md) | 장애가 어떻게 전파되는지, 어떻게 피해를 막는지, 임시 조치의 부작용은 무엇인지 |

CAP, BASE, 일관된 해싱, Raft 같은 이론은 구체적인 설계를 설명하는 데 쓰는 것이며, 프로젝트와 떼어 놓고 긴 정의를 외울 필요는 없습니다. 프로젝트에서 분산 방안 하나를 골라 왜 필요했는지, 왜 이렇게 선택했는지, 실패하면 어떻게 되는지, 정말 효과가 있다는 것을 어떻게 증명하는지를 답해 보세요.

## 6단계: JVM과 운영 중 문제 분석

이력서에 JVM 튜닝, GC 최적화, OOM 분석을 적었거나 직무가 운영 환경 문제 처리를 강조한다면, 이 단계를 Java 동시성 다음으로 앞당겨야 합니다. 운영 경험이 부족한 신입이라면 최소한 메모리 영역, 객체 회수, 클래스 로딩, 흔한 진단 방법은 알고 있어야 합니다.

먼저 [JVM 자주 나오는 면접 질문 정리](java--jvm--jvm-interview-questions.md)로 답해야 할 질문을 나열하고, 아래 전문 주제를 보충하세요.

- [Java 메모리 영역](java--jvm--memory-area.md)
- [JVM 가비지 컬렉션](java--jvm--jvm-garbage-collection.md)
- [클래스 로딩 과정](java--jvm--class-loading-process.md)과 [클래스 로더](java--jvm--classloader.md)
- [JDK 모니터링 및 장애 처리 도구](java--jvm--jdk-monitoring-and-troubleshooting-tools.md)
- [Java 백엔드 운영 환경 문제 분석](java--jvm--jvm-in-action.md)

자가 점검에서 "힙에는 객체, 스택에는 지역 변수"에서 멈추지 마세요. CPU 급등, 빈번한 Full GC, OOM 같은 구체적인 알림을 스스로 설정하고, 먼저 어떤 지표를 확인하는지, 현장을 어떻게 보존하는지, 어떤 도구로 범위를 좁히는지, 어떤 조작이 장애를 키울 수 있는지, 수정 후 어떻게 검증하는지를 설명해 보세요.

## 일주일 복습 일정

하루 시간은 대략 세 덩어리로 나눕니다. 절반은 읽고 이해하는 데, 4분의 1은 자료 없이 답하는 데, 남은 시간은 프로젝트 표현이나 알고리즘 연습에 씁니다. 그날 몇 페이지를 읽었는지는 중요하지 않습니다. 최소한 다시 말할 수 있는 질문 하나와 여전히 답이 부족한 지점 하나는 남겨야 합니다.

매주 30~60분짜리 모의 면접을 한 번 잡으세요. 상대에게 이력서부터 질문하게 하고, 프로젝트 꼬리 질문이 끝나면 Java, 데이터베이스, 시나리오 문제로 넘어갑니다. 동료가 없다면 녹음을 하거나 AI로 꼬리 질문을 모의할 수도 있지만, 답변이 끝난 뒤에는 반드시 글, 코드, 공식 문서로 돌아가 사실을 확인하세요.

복습 도중 새 자료를 계속 늘리면 계획이 쉽게 통제를 벗어납니다. 주제 하나에는 주축 자료 한 건과 소수의 전문 글만 남기세요. 같은 문제에 대한 답을 세 개나 읽고도 말하지 못한다면, 네 번째를 북마크하는 대신 자료 없이 답하는 연습을 시작해야 합니다.

## 면접 1~2일 전에 할 일

면접이 임박했을 때는 새로운 주제를 시작하지 말고, 이력서와 틀린 문제를 기준으로 마무리하세요.

| 항목               | 방법                                                                   |
| ------------------ | ---------------------------------------------------------------------- |
| 자기소개           | 30~60초 버전을 한 번 말해 보고, 경력, 기술 스택, 지원 방향이 일치하는지 확인 |
| 프로젝트           | 핵심 프로젝트마다 30초 버전과 3분 버전을 말해 보고, 막힌 부분은 바로 자료를 보강 |
| 이력서 기술 스택   | "능숙" 또는 "숙달"이라고 쓴 기술을 점검해 원리, 한계, 프로젝트 활용을 답할 수 있는지 확인 |
| 자주 틀린 문제     | 자신의 오답과 약점만 복기하고, 전체 문제집을 다시 풀지 않는다          |
| 코드와 장비        | 온라인 면접이라면 네트워크, 카메라, 마이크, 화면 공유, 코딩 환경을 미리 점검 |
| 직무 정보          | 채용 공고를 한 번 더 보고 직무와 가장 관련 깊은 프로젝트와 질문을 준비 |

긴장해서 실력 발휘가 어려울 때는 [면접이 너무 긴장될 땐 어떻게 해야 할까?](interview-preparation--how-to-handle-interview-nerves.md)를 참고하세요.

## 면접이 끝난 뒤 복기하는 방법

면접이 끝나면 되도록 빨리 질문을 적으세요. 완전하게 재현하려고 애쓸 필요는 없습니다. 잘 답하지 못한 문제마다 다섯 가지를 기록합니다. 문제, 당시 어떻게 답했는지, 무엇이 부족했는지, 정확한 근거는 어디에 있는지, 다음에는 어떻게 답할지입니다. 프로젝트 꼬리 질문에서 막혔다면 프로젝트 정리본으로 돌아가 역할, 코드 위치, 지표 집계 기준, 방안의 한계도 보강하세요.

다음 면접 전에는 이 복기 기록과 원래의 높은 우선순위 질문만 보세요. 몇 번의 면접 동안 한 번도 나오지 않았고 이력서와 직무에도 등장하지 않은 확장 내용은 우선순위를 낮춰도 됩니다. 반복해서 나오는 질문은 핵심 목록으로 올리세요. 복습 범위는 실제 면접을 거치며 점차 좁혀집니다.
