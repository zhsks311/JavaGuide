---
title: "SQL 전문 주제: 문법 기초, 조회, 집계, 조인, 서브쿼리와 자주 나오는 면접 문제"
description: SQL 면접과 데이터베이스 기초 학습 로드맵입니다. SQL 조회, 필터링, 정렬, 집계, 그룹화, 조인, 서브쿼리, 데이터 변경, 제약 조건, 트랜잭션과 자주 나오는 SQL 면접 문제를 다룹니다.
category: 데이터베이스
tag:
  - SQL
  - 데이터베이스
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: SQL,SQL 면접 문제,SQL 문법,SQL 조회,SQL 집계,SQL 조인,SQL 서브쿼리,데이터베이스 기초,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/sql/README.md

SQL은 백엔드 개발자가 피해 갈 수 없는 데이터베이스 기본기입니다. 이후 MySQL 인덱스와 실행 계획을 공부하든 느린 SQL을 최적화하든, 먼저 조회, 필터링, 집계, 조인, 서브쿼리, 데이터 수정이라는 기초 의미를 탄탄하게 익혀 두어야 합니다.

## 이런 분들께 추천합니다

- 데이터베이스 기초와 SQL 문법을 공부하는 백엔드 개발자.
- SQL 기초, SQL 조회 문제, 데이터베이스 CRUD 관련 면접 문제를 준비하는 분.
- 간단한 SQL은 작성해 봤지만 JOIN, GROUP BY, HAVING, 서브쿼리, 실행 순서가 아직 익숙하지 않은 독자.
- MySQL 인덱스와 SQL 최적화를 공부하기 전에 SQL 기본기를 보충하고 싶은 엔지니어.

## 학습 핵심

- SELECT, WHERE, ORDER BY, LIMIT, GROUP BY, HAVING의 역할과 실행 순서는 어떻게 이해해야 할까요?
- INNER JOIN, LEFT JOIN, RIGHT JOIN, UNION, 서브쿼리는 각각 어떤 상황에 적합할까요?
- 집계 함수, 그룹별 통계, 조건 필터링은 어떻게 조합해서 사용할까요?
- INSERT, UPDATE, DELETE를 작성할 때 놓치기 쉬운 경계 조건에는 무엇이 있을까요?
- 면접의 SQL 문제는 테이블 관계, 필터 조건, 집계 기준, 정렬과 페이징으로 어떻게 나누어 풀어야 할까요?

## 권장 읽기 순서

1. [SQL 문법 기초 지식 정리](database--sql--sql-syntax-summary.md): 먼저 SQL의 기본 문법과 자주 쓰는 연산을 체계적으로 익힙니다.
2. [자주 나오는 SQL 면접 문제 정리 (1)](database--sql--sql-questions-01.md), [자주 나오는 SQL 면접 문제 정리 (2)](database--sql--sql-questions-02.md): 기본 조회, 정렬, 집계와 자주 쓰는 함수를 연습합니다.
3. [자주 나오는 SQL 면접 문제 정리 (3)](database--sql--sql-questions-03.md): 조인, 서브쿼리와 복잡한 조회의 접근법을 추가로 익힙니다.
4. [자주 나오는 SQL 면접 문제 정리 (4)](database--sql--sql-questions-04.md), [자주 나오는 SQL 면접 문제 정리 (5)](database--sql--sql-questions-05.md): 더 많은 문제로 조회를 분해하는 능력을 다집니다.
5. SQL 기초를 마친 뒤에는 [MySQL 전문 주제](database--mysql--README.md)를 이어서 읽으며 SQL 작성법을 인덱스, 실행 계획과 연결해 보시기 바랍니다.

## 핵심 글

- [SQL 문법 기초 지식 정리](database--sql--sql-syntax-summary.md): 조회, 필터링, 정렬, 집계, 그룹화, 조인, 서브쿼리, 삽입, 수정, 삭제, 제약 조건 등 기초 문법을 다룹니다.
- [자주 나오는 SQL 면접 문제 정리 (1)](database--sql--sql-questions-01.md): 기본 문제로 조회, 정렬, 간단한 필터링에 익숙해집니다.
- [자주 나오는 SQL 면접 문제 정리 (2)](database--sql--sql-questions-02.md): 함수, 문자열 처리, 날짜 처리와 자주 쓰는 조회 작성법을 이어서 연습합니다.
- [자주 나오는 SQL 면접 문제 정리 (3)](database--sql--sql-questions-03.md): 다중 테이블 조회, 그룹별 통계, 서브쿼리 분해를 훈련하기에 적합합니다.
- [자주 나오는 SQL 면접 문제 정리 (4)](database--sql--sql-questions-04.md): 더 많은 SQL 면접 문제와 풀이 사고방식을 보충합니다.
- [자주 나오는 SQL 면접 문제 정리 (5)](database--sql--sql-questions-05.md): SQL 조회 문제의 종합 응용 능력을 한층 더 다집니다.

## 자주 나오는 질문

- SQL 조회문의 논리적 실행 순서는 무엇인가요?
- WHERE와 HAVING은 어떻게 다른가요?
- INNER JOIN과 LEFT JOIN은 어떻게 다른가요?
- UNION과 UNION ALL은 어떻게 다른가요?
- COUNT(\*), COUNT(1), COUNT(컬럼명)은 어떻게 다른가요?
- 서브쿼리와 JOIN 중 무엇을 선택해야 할까요?
- GROUP BY 이후에는 왜 그룹 컬럼이나 집계 결과만 선택할 수 있나요?
- 페이징 조회에는 어떤 일반적인 작성법이 있나요?
- UPDATE와 DELETE에는 왜 반드시 필터 조건을 신중하게 붙여야 할까요?
- SQL 문제는 테이블 관계에 따라 어떻게 분해해야 할까요?

## 관련 주제

- [데이터베이스 지식 체계](database--README.md)
- [MySQL 전문 주제](database--mysql--README.md)
- [고성능 시스템 지식 체계](high-performance--README.md)
- [자주 쓰는 SQL 최적화 방법 정리](high-performance--sql-optimization.md)
