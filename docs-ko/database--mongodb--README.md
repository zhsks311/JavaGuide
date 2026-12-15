---
title: "MongoDB 특집: 문서 모델, 인덱스, 레플리카 셋, 샤딩, 트랜잭션과 자주 나오는 면접 질문"
description: MongoDB 면접과 NoSQL 학습 로드맵. 문서 모델, 컬렉션, 인덱스, 레플리카 셋, 샤딩, 트랜잭션, 집계, Read/Write Concern, 스토리지 엔진, 자주 나오는 면접 질문을 다룹니다.
category: 데이터베이스
tag:
  - MongoDB
  - NoSQL
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.85
head:
  - - meta
    - name: keywords
      content: MongoDB,MongoDB 면접 질문,NoSQL,문서 데이터베이스,MongoDB 인덱스,레플리카 셋,샤딩,집계,트랜잭션,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mongodb/README.md

MongoDB는 대표적인 문서 데이터베이스로, 반정형 데이터, 유연한 필드 모델, 빠른 반복 개발이 필요한 업무 시나리오에 적합합니다. MongoDB를 학습할 때는 단순히 "JSON을 저장할 수 있는 데이터베이스"로 보지 말고, 문서 모델, 인덱스, 레플리카 셋, 샤딩, 집계, 트랜잭션 기능을 중점적으로 이해하는 것을 권장합니다.

## 이런 분에게 적합합니다

- MongoDB와 문서 데이터베이스의 핵심 개념을 알고 싶은 백엔드 개발자.
- MongoDB, NoSQL, 문서 모델 관련 면접 질문을 준비하는 분.
- 관계형 데이터베이스와 문서 데이터베이스 사이에서 기술 선택을 해야 하는 엔지니어.
- MongoDB를 접해 본 적은 있지만 인덱스, 레플리카 셋, 샤딩, 트랜잭션 메커니즘에는 익숙하지 않은 독자.

## 학습 포인트

- MongoDB의 데이터베이스, 컬렉션, 문서는 관계형 데이터베이스의 DB, 테이블, 행과 어떻게 다른가요?
- 문서 모델은 어떤 데이터 구조에 적합하고, 언제 MongoDB를 쓰지 말아야 하나요?
- MongoDB의 인덱스, 집계 파이프라인, 레플리카 셋, 샤딩은 각각 어떤 문제를 해결하나요?
- Read Concern, Write Concern, 트랜잭션, 일관성 시맨틱은 어떻게 이해해야 하나요?
- 면접에서 "모델, 쿼리, 인덱스, 고가용성, 확장성, 적용 시나리오"의 관점으로 MongoDB 질문에 어떻게 답해야 하나요?

## 권장 읽기 순서

1. [NoSQL 기초 면접 질문 총정리](database--nosql.md): 먼저 NoSQL의 분류, 적용 시나리오, 관계형 데이터베이스와의 차이를 이해합니다.
2. [MongoDB 면접 질문 총정리(상)](database--mongodb--mongodb-questions-01.md): MongoDB 기본 개념, 문서 모델, 인덱스, 쿼리를 학습합니다.
3. [MongoDB 면접 질문 총정리(하)](database--mongodb--mongodb-questions-02.md): 레플리카 셋, 샤딩, 트랜잭션, 집계, 운영 환경 실전 내용을 이어서 이해합니다.
4. 그런 다음 [데이터베이스 지식 체계](database--README.md)로 돌아가서 MongoDB를 MySQL, Redis, Elasticsearch와 함께 놓고 포지셔닝을 비교합니다.

## 핵심 글

- [MongoDB 면접 질문 총정리(상)](database--mongodb--mongodb-questions-01.md): MongoDB 기본 개념, 문서 모델, 컬렉션, 쿼리, 인덱스와 자주 겪는 사용상의 문제를 다룹니다.
- [MongoDB 면접 질문 총정리(하)](database--mongodb--mongodb-questions-02.md): 레플리카 셋, 샤딩, 트랜잭션, 집계, Read/Write Concern, 스토리지 엔진과 운영 환경 실전을 다룹니다.
- [NoSQL 기초 면접 질문 총정리](database--nosql.md): NoSQL 체계에서 MongoDB의 포지션과, 키-값, 컬럼 패밀리, 그래프 데이터베이스와의 차이를 이해하는 데 도움이 됩니다.

## 자주 나오는 질문

- MongoDB와 MySQL은 어떻게 다른가요?
- MongoDB의 문서 모델은 어떤 업무 시나리오에 적합한가요?
- MongoDB 인덱스에는 어떤 유형이 있나요? 인덱스는 어떻게 설계하나요?
- MongoDB 레플리카 셋은 고가용성을 어떻게 보장하나요?
- MongoDB 샤딩은 어떤 문제를 해결하나요? 샤드 키는 어떻게 선택하나요?
- MongoDB는 트랜잭션을 지원하나요? 복잡한 트랜잭션 시나리오에 적합한가요?
- MongoDB의 집계 파이프라인은 어떤 문제를 푸는 데 적합한가요?
- Read Concern과 Write Concern은 각각 무엇을 제어하나요?
- 어떤 시나리오에서는 MongoDB를 사용하기에 적합하지 않나요?
- MongoDB, Redis, Elasticsearch의 포지셔닝은 어떻게 다른가요?

## 관련 특집

- [데이터베이스 지식 체계](database--README.md)
- [NoSQL 기초 면접 질문 총정리](database--nosql.md)
- [MySQL 특집](database--mysql--README.md)
- [Redis 특집](database--redis--README.md)
