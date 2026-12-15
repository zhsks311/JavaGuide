---
title: "고성능 시스템 지식 체계: CDN, 로드 밸런싱, 데이터베이스 최적화, 캐시와 메시지 큐"
description: 고성능 시스템 면접과 아키텍처 학습 로드맵입니다. CDN, 로드 밸런싱, 읽기/쓰기 분리, 샤딩(분할), 콜드/핫 데이터 분리, 깊은 페이징, SQL 최적화, 메시지 큐와 주요 MQ를 다룹니다.
category: 고성능
tag:
  - 고성능
  - 시스템 설계
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.95
head:
  - - meta
    - name: keywords
      content: 고성능 시스템,고성능 시스템 설계,고성능 면접 질문,CDN,로드 밸런싱,읽기/쓰기 분리,샤딩,콜드/핫 데이터 분리,깊은 페이징,SQL 최적화,메시지 큐,Kafka,RocketMQ,RabbitMQ,Disruptor,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/high-performance/README.md

이 **고성능 시스템 지식 체계**는 백엔드 학습, 시스템 설계, 면접 준비를 위한 것으로, "지연 시간 줄이기, 처리량 높이기, 트래픽 피크 완화(Peak Shaving), 데이터베이스 부하 낮추기, 데이터 접근 경로 최적화"를 중심으로 이 사이트의 고성능 관련 글을 정리했습니다.

시간이 부족하다면 먼저 [고성능 시스템 설계 면접 질문 정리](high-performance--high-performance-system-interview-questions.md)를 보고 자주 나오는 질문 목록을 빠르게 잡아 두세요. 기초부터 체계적으로 채우고 싶다면 아래 읽기 순서를 따라 진행하면 됩니다.

이 파트를 공부할 때는 "캐시 추가, MQ 추가, 샤딩" 같은 방안 이름만 외우는 것을 권하지 않습니다. 고성능 최적화는 오히려 요청 경로를 분석하는 문제에 가깝습니다. 요청은 사용자 쪽에서 들어와 CDN, 로드 밸런서, 애플리케이션 서비스, 캐시, 데이터베이스, 메시지 큐를 차례로 거치고, 각 구간이 모두 병목이 될 수 있습니다. 병목이 어디인지, 왜 이 방안을 골랐는지, 어떤 새로운 문제가 생기는지를 설명할 수 있어야 제대로 이해했다고 할 수 있습니다.

## 누가 보면 좋은가

- 고성능 시스템 설계를 체계적으로 공부하는 백엔드 개발자.
- 신입/경력 공채, 중대형 기업 백엔드 면접을 준비하는 분.
- CDN, 로드 밸런싱, 데이터베이스 최적화, 메시지 큐 등 엔지니어링 역량을 보강하고 싶은 엔지니어.
- 느린 SQL, 깊은 페이징, 핫스팟 트래픽, 메시지 적체, 데이터베이스 부하 같은 문제를 이미 겪었지만 체계적인 해법이 없는 독자.

## 학습 포인트

- 고성능 시스템은 결국 지연 시간, 처리량, 자원 활용률 중 무엇을 최적화하는 것일까요? 아니면 사용자가 체감하는 성능일까요?
- CDN, 로드 밸런싱, 캐시, 데이터베이스 최적화, 메시지 큐는 각각 요청 경로의 어떤 병목을 해결할까요?
- 읽기/쓰기 분리, 샤딩, 콜드/핫 데이터 분리, 깊은 페이징 최적화는 각각 어떤 상황에 적합할까요?
- Kafka, RocketMQ, RabbitMQ, Disruptor의 포지셔닝과 선택 기준은 어떻게 다를까요?
- 면접에서 "병목 파악 -> 방안 선택 -> 트레이드오프 분석 -> 적용 리스크"의 흐름으로 고성능 문제에 어떻게 답할까요?

## 면접 답변의 큰 흐름

고성능 시스템 설계 문제에 답할 때는 다음 흐름으로 풀어갈 수 있습니다.

1. **먼저 목표를 확인합니다**: QPS, RT, P99, 데이터 규모, 읽기/쓰기 비율, 일관성 요구 사항, 비용 제약.
2. **다음으로 병목을 찾습니다**: 진입 대역폭, 애플리케이션 스레드 풀, 느린 SQL, 락 경합, 캐시 적중률, MQ 적체, 하위 의존 서비스.
3. **그다음 방안을 고릅니다**: 진입 계층은 CDN/로드 밸런싱, 애플리케이션 계층은 캐시/Rate Limiting/비동기화, 데이터 계층은 인덱스/읽기/쓰기 분리/샤딩/콜드·핫 데이터 분리, 피크 완화 계층은 MQ를 사용합니다.
4. **마지막으로 트레이드오프를 설명합니다**: 방안이 가져오는 복잡도, 일관성 리스크, 운영 비용, 롤백 방안, 모니터링 지표.

면접에서 가장 피해야 할 것은 처음부터 기술 용어만 쌓아 놓는 것입니다. 예를 들어 "주문 조회가 느리다"고 해서 반드시 샤딩이 필요한 것은 아닙니다. 인덱스가 없거나, 깊은 페이징이거나, 이력 데이터가 너무 많거나, 인기 판매자에 조회가 몰려서일 수도 있습니다. 상황을 먼저 확인한 뒤 방안을 제시하면 답변이 훨씬 안정적입니다.

## 추천 읽기 순서

1. [고성능 시스템 설계 면접 질문 정리](high-performance--high-performance-system-interview-questions.md): 캐시, 데이터베이스, 메시지 큐, 로드 밸런싱 등 자주 나오는 질문 목록을 먼저 잡습니다.
2. [CDN 동작 원리 상세 설명](high-performance--cdn.md)과 [로드 밸런싱 원리 및 알고리즘 상세 설명](high-performance--load-balancing.md): 트래픽 진입점과 요청 분배를 이해합니다.
3. [읽기/쓰기 분리와 샤딩 상세 설명](high-performance--read-and-write-separation-and-library-subtable.md), [자주 쓰는 SQL 최적화 기법 정리](high-performance--sql-optimization.md), [깊은 페이징 소개 및 최적화 제안](high-performance--deep-pagination-optimization.md): 데이터베이스 성능 최적화의 큰 줄기를 채웁니다.
4. [메시지 큐 면접 질문 정리](high-performance--message-queue--message-queue-interview-questions.md): 신뢰성, 멱등성, 순서, 적체, 선택 기준에 관한 질문 목록을 만듭니다.
5. [메시지 큐 기초 지식 정리](high-performance--message-queue--message-queue.md): 비동기 처리, 결합도 분리, 피크 완화, 메시지 신뢰성, 순서 보장, 멱등성을 이해합니다.
6. 이후 기술 스택에 맞춰 [Kafka 자주 묻는 질문 정리](high-performance--message-queue--kafka-questions-01.md), [RocketMQ 자주 묻는 질문 정리](high-performance--message-queue--rocketmq-questions.md), [RabbitMQ 자주 묻는 질문 정리](high-performance--message-queue--rabbitmq-questions.md)를 깊이 있게 봅니다.

## 핵심 글

### 트래픽 진입점과 요청 분배

- [CDN 동작 원리 상세 설명](high-performance--cdn.md): GSLB 스케줄링, 캐시 전략, 프리워밍(Preheat)과 갱신(Refresh), 적중률 최적화, 핫링크 방지를 이해합니다.
- [로드 밸런싱 원리 및 알고리즘 상세 설명](high-performance--load-balancing.md): 4계층/7계층 로드 밸런싱, 서버 측/클라이언트 측 로드 밸런싱, 대표적인 스케줄링 알고리즘을 이해합니다.

### 데이터베이스와 데이터 접근 최적화

- [읽기/쓰기 분리와 샤딩 상세 설명](high-performance--read-and-write-separation-and-library-subtable.md): 마스터-슬레이브 복제, 읽기/쓰기 분리, 수직 분할, 수평 분할, 샤딩 이후 생기는 문제를 이해합니다.
- [데이터 콜드/핫 분리 상세 설명](high-performance--data-cold-hot-separation.md): 콜드/핫 데이터 판별, 계층형 스토리지, 데이터 이전 시 일관성, 콜드 데이터 조회 최적화를 이해합니다.
- [자주 쓰는 SQL 최적화 기법 정리](high-performance--sql-optimization.md): 느린 SQL 찾기, 인덱스 최적화, 쿼리 재작성, 페이징 최적화 등 실전 방법을 정리합니다.
- [깊은 페이징 소개 및 최적화 제안](high-performance--deep-pagination-optimization.md): 깊은 페이징의 성능 문제와 범위 쿼리, 서브쿼리 최적화, 지연 조인(Deferred Join), 커버링 인덱스 방안을 이해합니다.

### 메시지 큐와 비동기 피크 완화

- [메시지 큐 특집](high-performance--message-queue--README.md): 메시지 큐 기초부터 Kafka, RocketMQ, RabbitMQ, Disruptor의 사용 범위까지 다룹니다.
- [메시지 큐 면접 질문 정리](high-performance--message-queue--message-queue-interview-questions.md): 메시지 생명주기에 따라 신뢰성, 소비 시맨틱, 주요 제품, 프로젝트 관련 후속 질문을 복습합니다.
- [메시지 큐 기초 지식 정리](high-performance--message-queue--message-queue.md): 활용 시나리오, 메시지 모델, 메시지 신뢰성, 순서 보장, 멱등성, 적체 처리를 이해합니다.
- [Kafka 자주 묻는 질문 정리](high-performance--message-queue--kafka-questions-01.md): Kafka 아키텍처, 고성능 원리, 메시지 신뢰성, 순서 보장, Rebalance를 익힙니다.
- [RocketMQ 자주 묻는 질문 정리](high-performance--message-queue--rocketmq-questions.md): RocketMQ 아키텍처, 메시지 유형, 저장 메커니즘, 신뢰성, 5.x 신규 기능을 이해합니다.
- [RabbitMQ 자주 묻는 질문 정리](high-performance--message-queue--rabbitmq-questions.md): AMQP, Exchange 유형, 확인(Ack) 메커니즘, 데드 레터 큐, 지연 큐, Quorum Queue, Streams를 이해합니다.
- [Disruptor 자주 묻는 질문 정리](high-performance--message-queue--disruptor-questions.md): RingBuffer, Sequencer, WaitStrategy, 락 프리 설계, 캐시 라인 패딩을 이해합니다.

## 자주 나오는 질문

- 고성능 시스템을 최적화할 때 먼저 확인해야 할 지표는 무엇인가요?
- CDN과 로드 밸런싱은 각각 어떤 문제를 해결하나요?
- 4계층 로드 밸런싱과 7계층 로드 밸런싱은 어떻게 다른가요?
- 읽기/쓰기 분리는 어떤 일관성 문제를 일으키나요? 마스터-슬레이브 지연은 어떻게 처리하나요?
- 샤딩 이후 분산 ID, 크로스 DB JOIN, 분산 트랜잭션은 어떻게 처리하나요?
- 깊은 페이징은 왜 느린가요? 어떤 최적화 방안이 있나요?
- 메시지 큐는 메시지가 유실되지 않고, 중복되지 않고, 순서가 뒤바뀌지 않도록 어떻게 보장하나요?
- Kafka, RocketMQ, RabbitMQ는 어떻게 선택하나요?
- 메시지 적체는 어떻게 원인을 찾고 처리하나요?

## 관련 특집

- [고가용성 시스템 지식 체계](high-availability--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [데이터베이스](database--README.md)
- [시스템 설계](system-design--README.md)
