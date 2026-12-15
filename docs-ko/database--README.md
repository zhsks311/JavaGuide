---
title: "데이터베이스 지식 체계: SQL, MySQL, Redis, MongoDB, Elasticsearch"
description: 데이터베이스 면접과 지식 체계 학습 로드맵으로, SQL, MySQL 인덱스, 트랜잭션, 로그, MVCC, 실행 계획, Redis 캐시, MongoDB, Elasticsearch를 다룹니다.
category: 데이터베이스
tag:
  - 데이터베이스
  - MySQL
  - Redis
sitemap:
  changefreq: weekly
  priority: 0.95
head:
  - - meta
    - name: keywords
      content: 데이터베이스,데이터베이스 면접 질문,SQL,MySQL,Redis,MongoDB,Elasticsearch,MySQL 인덱스,MySQL 트랜잭션,MySQL 로그,MVCC,Redis 캐시,Redis 영속성,Redis 클러스터,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/README.md

이 **데이터베이스 지식 체계**는 백엔드 학습, 실무, 면접 준비를 위한 문서로, "데이터베이스 기초 -> SQL -> MySQL -> Redis -> NoSQL과 검색" 순서로 이 사이트의 데이터베이스 관련 글을 정리했습니다.

시간이 부족하다면 [데이터베이스 기초 면접 질문 정리](database--basis.md), [SQL 문법 기초 지식 정리](database--sql--sql-syntax-summary.md), [MySQL 면접 질문 정리](database--mysql--mysql-questions-01.md), [Redis 면접 질문 정리(상)](database--redis--redis-questions-01.md)를 먼저 보고 자주 나오는 질문 목록을 빠르게 잡아 두는 것을 권장합니다.

## 이런 분에게 적합합니다

- 데이터베이스 기초, SQL, MySQL, Redis를 체계적으로 공부하는 백엔드 개발자.
- 신입·경력 공채나 중견·대기업 백엔드 면접을 준비하는 분.
- 인덱스, 트랜잭션, 로그, 실행 계획, 캐시 일관성, Redis 영속성과 클러스터 역량을 보완하고 싶은 엔지니어.
- 업무용 CRUD는 작성해 봤지만 데이터베이스 내부 원리, 성능 최적화, NoSQL 선택 기준에는 익숙하지 않은 독자.

## 학습 포인트

- 관계형 데이터베이스와 NoSQL은 각각 어떤 문제를 해결하는 데 적합하며, 일반적인 선택 기준은 어디에 있는가?
- SQL의 조회, 집계, 조인, 서브쿼리, 트랜잭션 시맨틱을 어떻게 익혀야 하는가?
- MySQL 인덱스, 트랜잭션 격리, MVCC, 3대 로그, 실행 계획을 어떻게 하나의 흐름으로 엮을 것인가?
- Redis는 왜 빠른가? 주요 데이터 구조, 캐시 전략, 영속성, 블로킹 문제, 클러스터 메커니즘은 어떻게 이해해야 하는가?
- MongoDB, Elasticsearch 같은 NoSQL/검색 시스템은 백엔드 면접과 실무 선택에서 어떤 내용이 자주 나오는가?

## 권장 읽기 순서

1. [데이터베이스 기초 면접 질문 정리](database--basis.md)와 [NoSQL 기초 면접 질문 정리](database--nosql.md): 먼저 데이터베이스 분류, 트랜잭션, 정규형, NoSQL 유형과 대표적인 활용 시나리오를 이해합니다.
2. [SQL 문법 기초 지식 정리](database--sql--sql-syntax-summary.md): 조회, 필터링, 정렬, 집계, 조인, 서브쿼리, 삽입, 수정, 삭제 등 SQL 기본기를 보완합니다.
3. [MySQL 주제](database--mysql--README.md): 인덱스, 트랜잭션 격리, MVCC, 3대 로그, 실행 과정, 실행 계획을 중점적으로 학습합니다.
4. [Redis 주제](database--redis--README.md): 캐시 기초, 데이터 구조, 캐시 읽기/쓰기 전략, 영속성, 블로킹 문제, 메모리 단편화, 클러스터를 중점적으로 학습합니다.
5. [MongoDB 주제](database--mongodb--README.md)와 [Elasticsearch 면접 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/elasticsearch/elasticsearch-questions-01.md): 직무 요구 사항에 따라 문서 데이터베이스와 검색 엔진 지식을 보충합니다.

## 핵심 글

### 데이터베이스 기초와 SQL

이 파트는 먼저 데이터베이스에 대한 일반적인 인식을 쌓기에 적합하며, 데이터베이스 유형, 트랜잭션 시맨틱, 문자 집합, SQL 기초와 자주 나오는 쿼리 문제를 중점적으로 이해합니다.

- [데이터베이스 기초 면접 질문 정리](database--basis.md): 데이터베이스 기본 개념, 트랜잭션 특성, 동시성 제어, 정규형과 자주 나오는 면접 질문을 정리했습니다.
- [NoSQL 기초 면접 질문 정리](database--nosql.md): 키-값, 문서, 컬럼 패밀리, 그래프 데이터베이스 등 NoSQL 유형과 적합한 시나리오를 이해합니다.
- [문자 집합 상세 설명: 문자 집합이란? 어떻게 사용하는가?](database--character-set.md): 문자 집합, 인코딩, 문자가 깨지는 원인, MySQL 문자 집합 설정을 이해합니다.
- [SQL 주제](database--sql--README.md): SQL 문법 기초부터 자주 나오는 SQL 면접 문제까지 다룹니다.
- [SQL 문법 기초 지식 정리](database--sql--sql-syntax-summary.md): 조회, 필터링, 정렬, 집계, 그룹화, 조인, 서브쿼리, 데이터 수정을 다룹니다.

### MySQL

MySQL은 백엔드 개발에서 가장 핵심적인 관계형 데이터베이스 면접 주제 중 하나이므로, 학습할 때 "인덱스 -> 실행 계획 -> 트랜잭션 -> MVCC -> 로그 -> 성능 최적화"를 하나로 연결해서 보는 것을 권장합니다.

- [MySQL 주제](database--mysql--README.md): MySQL 인덱스, 트랜잭션, MVCC, 로그, 실행 계획, 성능 최적화를 한데 엮어 설명합니다.
- [MySQL 면접 질문 정리](database--mysql--mysql-questions-01.md): MySQL의 자주 나오는 질문 목록을 빠르게 잡을 수 있습니다.
- [MySQL 인덱스 상세 설명](database--mysql--mysql-index.md): 인덱스 데이터 구조, 최좌측 접두사, 커버링 인덱스, 테이블 재조회(Lookup), 인덱스 설계 원칙을 이해합니다.
- [MySQL 트랜잭션 격리 수준 상세 설명](database--mysql--transaction-isolation-level.md): Dirty Read, Non-Repeatable Read, Phantom Read와 격리 수준별 트레이드오프를 이해합니다.
- [InnoDB 스토리지 엔진의 MVCC 구현](database--mysql--innodb-implementation-of-mvcc.md): Read View, 숨겨진 필드, undo log, 스냅샷 읽기를 이해합니다.
- [MySQL 3대 로그 상세 설명](database--mysql--mysql-logs.md): binlog, redo log, undo log의 역할과 관계를 이해합니다.
- [MySQL 데이터를 Elasticsearch로 동기화하는 방법 상세 설명](database--mysql--mysql-to-elasticsearch-sync.md): 애플리케이션 계층 이중 쓰기, 정기 동기화, Canal, Debezium, Flink CDC를 비교하고 전체·증분 동기화와 데이터 일관성 문제를 이해합니다.
- [MySQL 실행 계획 분석](database--mysql--mysql-query-execution-plan.md): EXPLAIN의 주요 필드와 슬로우 SQL 분석의 출발점을 익힙니다.

### Redis

Redis는 캐시이면서 미들웨어 면접에서도 자주 나오는 주제입니다. 학습할 때 명령어만 외우지 말고 캐시 전략, 데이터 구조, 영속성, 블로킹 원인, 클러스터 메커니즘을 이해해야 합니다.

- [Redis 주제](database--redis--README.md): 캐시, 데이터 구조, 영속성, 클러스터, 블로킹 문제와 실무 활용을 중심으로 다룹니다.
- [캐시 기초 면접 질문 정리](database--redis--cache-basics.md): 캐시 사용 시나리오, 캐시 관통, 캐시 브레이크다운(핫 키 만료), 캐시 눈사태, 일관성 문제를 이해합니다.
- [Redis 면접 질문 정리(상)](database--redis--redis-questions-01.md)와 [Redis 면접 질문 정리(하)](database--redis--redis-questions-02.md): Redis의 자주 나오는 질문 목록을 빠르게 잡을 수 있습니다.
- [Redis 5가지 기본 데이터 타입 상세 설명](database--redis--redis-data-structures-01.md): String, List, Hash, Set, Sorted Set의 활용 시나리오를 이해합니다.
- [Redis 영속성 메커니즘 상세 설명](database--redis--redis-persistence.md): RDB, AOF, AOF 재작성, 하이브리드 영속성을 이해합니다.
- [Redis 클러스터 상세 설명](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/redis/redis-cluster.md): 마스터-슬레이브 복제, Sentinel, Cluster, 슬롯, 장애 조치(Failover)를 이해합니다.

### NoSQL과 검색

이 파트는 관계형 데이터베이스와 캐시를 익힌 뒤 보충하기에 적합하며, 문서 데이터베이스, 검색 엔진, 비관계형 저장소의 선택 기준을 이해하는 데 도움이 됩니다.

- [MongoDB 주제](database--mongodb--README.md): MongoDB 문서 모델, 인덱스, 레플리카 셋, 샤딩, 트랜잭션과 자주 나오는 면접 질문을 정리했습니다.
- [MongoDB 면접 질문 정리(상)](database--mongodb--mongodb-questions-01.md)와 [MongoDB 면접 질문 정리(하)](database--mongodb--mongodb-questions-02.md): MongoDB의 핵심 개념과 실무 활용을 이해합니다.
- [Elasticsearch 면접 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/elasticsearch/elasticsearch-questions-01.md): 역인덱스, 샤드, 레플리카, 쓰기·조회 흐름과 검색 시나리오를 이해합니다.

## 자주 나오는 질문

- 관계형 데이터베이스와 NoSQL은 어떻게 다른가? 각각 어떤 시나리오에 적합한가?
- 데이터베이스 트랜잭션의 ACID란 무엇인가? 격리 수준은 각각 어떤 문제를 해결하는가?
- SQL의 WHERE, GROUP BY, HAVING, ORDER BY 실행 순서는 어떻게 이해해야 하는가?
- MySQL 인덱스는 왜 쿼리를 빠르게 만드는가? 어떤 경우에 인덱스가 무효화되는가?
- InnoDB는 MVCC를 통해 논블로킹 일관된 읽기를 어떻게 구현하는가?
- binlog, redo log, undo log는 각각 어떤 문제를 해결하는가?
- EXPLAIN으로 SQL 실행 계획을 어떻게 분석하는가?
- Redis는 왜 빠른가? 캐시 관통, 브레이크다운, 눈사태는 어떻게 처리하는가?
- Redis 영속성, 마스터-슬레이브 복제, Sentinel, Cluster는 각각 어떤 문제를 해결하는가?
- MongoDB와 Elasticsearch는 각각 어떤 비즈니스 시나리오에 적합한가?

## 관련 주제

- [고성능 시스템 지식 체계](high-performance--README.md)
- [고가용성 시스템 지식 체계](high-availability--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [시스템 설계](system-design--README.md)
