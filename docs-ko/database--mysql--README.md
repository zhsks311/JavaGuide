---
title: "MySQL 특집: 인덱스, 트랜잭션, 로그, 백업·복구, MVCC와 성능 최적화"
description: MySQL 면접과 성능 최적화 학습 로드맵. 인덱스, 인덱스 무효화, 트랜잭션 격리 수준, MVCC, binlog, redo log, undo log, 백업·복구, 데이터 동기화, 실행 계획, SQL 최적화를 다룹니다.
category: 데이터베이스
tag:
  - MySQL
  - 데이터베이스
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: MySQL,MySQL 면접 질문,MySQL 인덱스,인덱스 무효화,트랜잭션 격리 수준,MVCC,binlog,redo log,undo log,MySQL 백업,MySQL 복구,MySQL ES 동기화,Canal,Flink CDC,실행 계획,SQL 실행 과정,MySQL 성능 최적화,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/README.md

MySQL은 백엔드 개발에서 가장 많이 쓰는 관계형 데이터베이스 중 하나이며, 데이터베이스 면접에서 가장 끝까지 파고드는 질문이 나오기 쉬운 주제이기도 합니다. MySQL을 학습할 때는 "인덱스는 어떻게 쿼리를 빠르게 만드는가, 트랜잭션은 어떻게 일관성을 보장하는가, 로그는 어떻게 복구와 복제를 보장하는가, 데이터는 어떻게 검색 같은 이기종 시스템으로 동기화되는가, 실행 계획으로 슬로 SQL을 어떻게 찾아내는가"라는 몇 가지 큰 줄기를 중심으로 전개하기를 권장합니다.

## 이런 분에게 적합합니다

- MySQL 원리와 성능 최적화를 체계적으로 공부하고 싶은 백엔드 개발자.
- MySQL 인덱스, 트랜잭션, MVCC, 로그, 실행 계획 관련 면접 질문을 준비하는 분.
- 일반적인 SQL은 작성할 수 있지만 슬로 SQL 분석, 인덱스 설계, 트랜잭션 문제에는 익숙하지 않은 독자.
- 프로젝트에서 MySQL 성능, 데이터 일관성, 이기종 데이터 동기화, 필드 설계 문제를 다뤄야 하는 엔지니어.

## 학습 포인트

- B+ 트리 인덱스, 클러스터링 인덱스, 보조 인덱스, 커버링 인덱스, 테이블 룩업(회표)은 각각 무엇인가요?
- 어떤 SQL 작성 방식이 인덱스 무효화를 일으키며, 실행 계획으로 어떻게 검증하나요?
- MySQL 트랜잭션 격리 수준은 Dirty Read, Non-Repeatable Read, Phantom Read에 어떤 영향을 주나요?
- InnoDB는 MVCC, undo log, Read View로 스냅샷 읽기를 어떻게 구현하나요?
- binlog, redo log, undo log는 각각 복제, 크래시 복구, 트랜잭션 롤백 중 어떤 문제를 해결하나요?
- MySQL은 전체 백업, binlog, PITR로 지정한 시점까지 어떻게 복구하나요?
- MySQL 데이터를 Elasticsearch로 동기화하는 방안에는 어떤 것이 있나요? 전체, 증분, 순서 뒤바뀜, 데이터 대사는 어떻게 처리하나요?
- 슬로 SQL 최적화는 테이블 생성, 인덱스, SQL 작성 방식, 실행 계획 순으로 어떻게 단계별로 원인을 찾아야 하나요?

## 권장 읽기 순서

1. [MySQL 면접 질문 총정리](database--mysql--mysql-questions-01.md): 먼저 MySQL의 빈출 질문 목록을 파악합니다.
2. [MySQL 인덱스 상세 설명](database--mysql--mysql-index.md), [MySQL 인덱스 무효화 시나리오 정리](database--mysql--mysql-index-invalidation.md): 인덱스 원리와 흔한 무효화 시나리오를 이해합니다.
3. [MySQL 트랜잭션 격리 수준 상세 설명](database--mysql--transaction-isolation-level.md), [InnoDB 스토리지 엔진의 MVCC 구현](database--mysql--innodb-implementation-of-mvcc.md): 트랜잭션과 일관된 읽기를 익힙니다.
4. [MySQL 3대 로그 상세 설명](database--mysql--mysql-logs.md), [MySQL 백업과 복구 상세 설명](database--mysql--mysql-backup-and-restore.md), [MySQL 데이터를 Elasticsearch로 동기화하는 방법 상세 설명](database--mysql--mysql-to-elasticsearch-sync.md): binlog가 커밋, 복구, 복제, 이기종 데이터 동기화에서 하는 역할을 이해합니다.
5. [SQL 문이 MySQL에서 실행되는 과정](database--mysql--how-sql-executed-in-mysql.md): 커넥터, 분석기, 옵티마이저, 실행기, 스토리지 엔진이 어떻게 협력하는지 이해합니다.
6. [MySQL 실행 계획 분석](database--mysql--mysql-query-execution-plan.md), [MySQL 고성능 최적화 규범 권장 사항 정리](database--mysql--mysql-high-performance-optimization-specification-recommendations.md): 원리를 슬로 SQL과 엔지니어링 규범에 적용합니다.

## 핵심 글

### 개요와 규범

- [MySQL 면접 질문 총정리](database--mysql--mysql-questions-01.md): 인덱스, 트랜잭션, 락, 로그, 스토리지 엔진, SQL 최적화 등 빈출 포인트를 한데 엮습니다.
- [MySQL 고성능 최적화 규범 권장 사항 정리](database--mysql--mysql-high-performance-optimization-specification-recommendations.md): 테이블 생성, 필드, 인덱스, SQL, 트랜잭션, 개발 규범의 관점에서 최적화 권장 사항을 정리합니다.
- [천 줄짜리 MySQL 학습 노트](database--mysql--a-thousand-lines-of-mysql-study-notes.md): 부족한 부분을 채우고 MySQL의 주요 지식 포인트를 빠르게 복습하기에 좋습니다.

### 인덱스와 실행 계획

- [MySQL 인덱스 상세 설명](database--mysql--mysql-index.md): 인덱스 데이터 구조, 클러스터링 인덱스, 보조 인덱스, 커버링 인덱스, 왼쪽 접두사 원칙, 인덱스 설계를 이해합니다.
- [MySQL 인덱스 무효화 시나리오 정리](database--mysql--mysql-index-invalidation.md): 흔한 인덱스 무효화 작성 방식과 원인 파악 방법을 정리합니다.
- [MySQL 암묵적 형 변환으로 인한 인덱스 무효화](database--mysql--index-invalidation-caused-by-implicit-conversion.md): 암묵적 타입 변환 때문에 발생하는 인덱스 무효화 문제에 초점을 맞춥니다.
- [MySQL 실행 계획 분석](database--mysql--mysql-query-execution-plan.md): EXPLAIN의 type, key, rows, Extra 등 핵심 필드를 익힙니다.

### 트랜잭션, MVCC, 로그, 데이터 동기화

- [MySQL 트랜잭션 격리 수준 상세 설명](database--mysql--transaction-isolation-level.md): 읽기 미커밋, 읽기 커밋, 반복 가능한 읽기, 직렬화와 동시 읽기 이상 현상을 이해합니다.
- [InnoDB 스토리지 엔진의 MVCC 구현](database--mysql--innodb-implementation-of-mvcc.md): 숨겨진 필드, undo log, Read View, 가시성 판단을 이해합니다.
- [MySQL 3대 로그 상세 설명](database--mysql--mysql-logs.md): binlog, redo log, undo log의 역할, 기록 시점, 2단계 커밋을 이해합니다.
- [MySQL 백업과 복구 상세 설명](database--mysql--mysql-backup-and-restore.md): mysqldump, XtraBackup, binlog, PITR, RTO/RPO와 복구 훈련을 이해합니다.
- [MySQL 데이터를 Elasticsearch로 동기화하는 방법 상세 설명](database--mysql--mysql-to-elasticsearch-sync.md): 애플리케이션 계층 이중 쓰기, 주기적 동기화, Canal, Debezium, Flink CDC를 비교하고 전체, 증분, 최종 일관성 문제를 이해합니다.

### 실행 과정과 엔지니어링 세부 사항

- [SQL 문이 MySQL에서 실행되는 과정](database--mysql--how-sql-executed-in-mysql.md): 커넥터, 쿼리 캐시, 분석기, 옵티마이저, 실행기, 스토리지 엔진의 협력 방식을 이해합니다.
- [MySQL 쿼리 캐시 상세 설명](database--mysql--mysql-query-cache.md): 쿼리 캐시의 동작 방식, 무효화 원인, 제거된 배경을 이해합니다.
- [MySQL 자동 증가 기본키는 반드시 연속적일까?](database--mysql--mysql-auto-increment-primary-key-continuous.md): 자동 증가 값 할당, 롤백, 일괄 삽입과 기본키 연속성의 관계를 이해합니다.
- [MySQL 날짜 타입 선택 가이드](database--mysql--some-thoughts-on-database-storage-time.md): DATE, DATETIME, TIMESTAMP 등 타입별 적합한 시나리오를 비교합니다.

## 자주 나오는 질문

- MySQL은 왜 B+ 트리 인덱스 사용을 권장하나요?
- 클러스터링 인덱스와 보조 인덱스는 어떻게 다른가요? 테이블 룩업(회표)과 커버링 인덱스는 무엇인가요?
- 왼쪽 접두사 원칙이란 무엇인가요? 어떤 시나리오에서 인덱스 무효화가 발생하나요?
- EXPLAIN으로 SQL이 적절한 인덱스를 타는지 어떻게 판단하나요?
- MySQL의 네 가지 트랜잭션 격리 수준은 각각 어떤 문제를 해결하나요?
- MVCC는 어떻게 구현되나요? Read View에는 어떤 핵심 필드가 있나요?
- binlog, redo log, undo log는 어떻게 다른가요? 2단계 커밋은 어떤 문제를 해결하나요?
- MySQL은 전체 백업과 binlog로 특정 시점 복구를 어떻게 하나요?
- MySQL 데이터를 Elasticsearch로 동기화하는 방안에는 어떤 것이 있나요? 멱등성을 보장하고 메시지 순서 뒤바뀜을 어떻게 처리하나요?
- 슬로 SQL 최적화는 어떤 차원에서 접근해야 하나요?
- 자동 증가 기본키는 왜 반드시 연속적이지 않나요?
- DATETIME과 TIMESTAMP는 어떻게 선택해야 하나요?

## 관련 특집

- [데이터베이스 지식 체계](database--README.md)
- [SQL 특집](database--sql--README.md)
- [고성능 시스템 지식 체계](high-performance--README.md)
- [고가용성 시스템 지식 체계](high-availability--README.md)
