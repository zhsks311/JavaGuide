---
title: "메시지 큐 특집: 비동기 처리, 피크 완화, 신뢰성, 순서 보장, Kafka, RocketMQ, RabbitMQ"
description: 메시지 큐 면접과 MQ 학습 로드맵입니다. 비동기 처리, 애플리케이션 결합도 분리, 피크 완화, 메시지 신뢰성, 멱등성, 순서 보장, 메시지 적체, Kafka, RocketMQ, RabbitMQ를 다룹니다.
category: 고성능
tag:
  - 메시지 큐
  - Kafka
  - RocketMQ
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 메시지 큐,메시지 큐 면접 질문,Kafka,RocketMQ,RabbitMQ,Disruptor,메시지 신뢰성,메시지 멱등성,메시지 순서 보장,메시지 적체,비동기 처리,피크 완화,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/high-performance/message-queue/README.md

메시지 큐는 고성능 시스템과 고가용성 시스템 모두에서 매우 흔히 쓰이는 미들웨어로, 주로 비동기 처리, 애플리케이션 결합도 분리, 피크 완화(Peak Shaving), 트래픽 버퍼링에 사용됩니다. 메시지 큐를 공부할 때는 Kafka, RocketMQ, RabbitMQ의 특성을 외우는 데 그치지 말고 메시지 신뢰성, 순서 보장, 멱등성, 적체 처리, 기술 선택을 이해해야 합니다.

면접을 준비한다면 먼저 [메시지 큐 면접 질문 정리](high-performance--message-queue--message-queue-interview-questions.md)를 보고 MQ 질문을 생산, 저장, 소비, 확인, 보상의 흐름 속에서 복습한 뒤, 프로젝트에서 쓰는 미들웨어에 맞춰 해당 특집 글을 깊이 있게 보세요.

## 누가 보면 좋은가

- 메시지 큐를 체계적으로 공부하고 싶은 백엔드 개발자.
- Kafka, RocketMQ, RabbitMQ, 메시지 신뢰성 관련 면접 질문을 준비하는 분.
- 프로젝트에서 이미 MQ를 쓰고 있지만 메시지 유실, 중복 소비, 순서 소비, 메시지 적체 처리에는 익숙하지 않은 독자.
- Kafka, RocketMQ, RabbitMQ, Disruptor 사이에서 기술 선택을 해야 하는 엔지니어.

## 학습 포인트

- 메시지 큐는 비동기, 결합도 분리, 피크 완화, 버퍼링 문제를 해결하는 도구이며, 모든 경로에 MQ를 도입해야 하는 것은 아닙니다.
- 메시지 신뢰성은 Producer, Broker, Consumer, 비즈니스 멱등성을 각각 나누어 봐야 합니다.
- 메시지 순서 보장은 보통 Topic, 큐, 파티션, 소비 스레드, 비즈니스 Key를 함께 설계해야 합니다.
- 메시지 적체는 단일 지점의 문제가 아니며, 소비 능력, 하위 의존 서비스, Rate Limiting 정책, 데이터 쏠림(Skew)에서 비롯될 수 있습니다.
- Kafka, RocketMQ, RabbitMQ, Disruptor는 포지셔닝이 다르므로, 선택할 때는 처리량, 지연 시간, 메시지 모델, 생태계, 운영 비용을 함께 고려해야 합니다.

## 추천 읽기 순서

1. [메시지 큐 면접 질문 정리](high-performance--message-queue--message-queue-interview-questions.md): 신뢰성, 멱등성, 순서, 적체, 선택 기준에 관한 질문 목록을 먼저 잡습니다.
2. [메시지 큐 기초 지식 정리](high-performance--message-queue--message-queue.md): MQ의 공통 모델, 활용 시나리오, 자주 나오는 문제를 이해합니다.
3. [Kafka 자주 묻는 질문 정리](high-performance--message-queue--kafka-questions-01.md): 고처리량 로그 스트림, 파티션, 복제본, Consumer Group, Rebalance를 이해합니다.
4. [RocketMQ 자주 묻는 질문 정리](high-performance--message-queue--rocketmq-questions.md): 비즈니스 메시지 시나리오, 트랜잭션 메시지, 예약 메시지, 순서 메시지, 메시지 저장을 이해합니다.
5. [RabbitMQ 자주 묻는 질문 정리](high-performance--message-queue--rabbitmq-questions.md): AMQP, Exchange, 메시지 확인, 데드 레터 큐, 지연 큐를 이해합니다.
6. [Disruptor 자주 묻는 질문 정리](high-performance--message-queue--disruptor-questions.md): 고성능 인메모리 큐, 락 프리 설계, 저지연 시나리오를 이해합니다.

## 핵심 글

- [메시지 큐 면접 질문 정리](high-performance--message-queue--message-queue-interview-questions.md): 메시지 생명주기를 따라 공통 빈출 질문, 주요 미들웨어 원리, 기술 선택, 프로젝트 후속 질문을 엮었습니다.
- [메시지 큐 기초 지식 정리](high-performance--message-queue--message-queue.md): 활용 시나리오, 메시지 모델, 메시지 신뢰성, 멱등성, 순서 보장, 적체 처리, 기술 선택을 체계적으로 설명합니다.
- [Kafka 자주 묻는 질문 정리](high-performance--message-queue--kafka-questions-01.md): Broker, Topic, Partition, Consumer Group, 제로 카피, 순차 쓰기, ACK, ISR, Rebalance를 다룹니다.
- [RocketMQ 자주 묻는 질문 정리](high-performance--message-queue--rocketmq-questions.md): NameServer, Broker, Proxy, 일반 메시지, 순서 메시지, 트랜잭션 메시지, 예약 메시지, 저장 메커니즘을 다룹니다.
- [RabbitMQ 자주 묻는 질문 정리](high-performance--message-queue--rabbitmq-questions.md): AMQP, Exchange 유형, 확인 메커니즘, 데드 레터 큐, 지연 큐, 우선순위 큐, 고가용성 클러스터를 다룹니다.
- [Disruptor 자주 묻는 질문 정리](high-performance--message-queue--disruptor-questions.md): RingBuffer, Sequencer, WaitStrategy, 락 프리 설계, 캐시 라인 패딩, 메모리 사전 할당을 다룹니다.

## 자주 나오는 질문

- 메시지 큐를 왜 사용하나요? 어떤 시나리오에는 MQ 도입이 적합하지 않나요?
- 메시지가 유실되지 않도록 어떻게 보장하나요?
- 중복 소비와 비즈니스 멱등성은 어떻게 처리하나요?
- 메시지 순서는 어떻게 보장하나요?
- 메시지 적체는 어떻게 원인을 찾고 처리하나요?
- Kafka는 왜 처리량이 높은가요? 제로 카피와 순차 쓰기는 각각 어떤 역할을 하나요?
- RocketMQ의 트랜잭션 메시지는 어떻게 동작하나요?
- RabbitMQ의 Exchange에는 어떤 유형이 있나요? 각각 어떤 시나리오에 적합한가요?
- Kafka, RocketMQ, RabbitMQ는 어떻게 선택해야 하나요?

## 선택 빠른 참조

| 시나리오                   | 일반적인 선택 | 중점 확인 사항                         |
| -------------------------- | ------------- | -------------------------------------- |
| 로그, 트래킹, 스트림 처리  | Kafka, Pulsar | 처리량, 파티션 확장, 생태계            |
| 주문, 거래, 비즈니스 이벤트 | RocketMQ      | 트랜잭션 메시지, 지연 메시지, 순서 메시지 |
| 유연한 라우팅, 가벼운 도입 | RabbitMQ      | Exchange, 확인 메커니즘, 큐 유형       |
| 프로세스 내 저지연 이벤트 처리 | Disruptor | RingBuffer, WaitStrategy, 락 프리 설계 |

선택할 때는 처리량만 비교해서는 안 됩니다. 팀의 운영 경험, 기존 기술 스택, 메시지 시맨틱, 지연 시간 요구 사항, 메시지 보관 기간, 재처리(Replay) 필요 여부 모두 최종 선택에 영향을 줍니다.

## 관련 특집

- [고성능 시스템 지식 체계](high-performance--README.md)
- [고가용성 시스템 지식 체계](high-availability--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [시스템 설계](system-design--README.md)
