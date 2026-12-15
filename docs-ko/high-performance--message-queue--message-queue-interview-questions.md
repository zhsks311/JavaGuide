---
title: "2026 최신 메시지 큐 면접 질문 정리: 신뢰성, 멱등성, 순서, 적체와 기술 선택"
description: 2026 최신 메시지 큐 면접 질문과 복습 로드맵입니다. 비동기, 분리, 피크 완화, 메시지 신뢰성, 중복 소비, 멱등성, 순서 메시지, 메시지 적체, Kafka, RocketMQ, RabbitMQ, 기술 선택 등 빈출 포인트를 다룹니다.
category: 고성능
tag:
  - 메시지 큐
  - 면접 질문
  - 고성능
head:
  - - meta
    - name: keywords
      content: 메시지 큐 면접 질문,MQ 면접 질문,메시지 신뢰성,중복 소비,메시지 멱등성,순서 메시지,메시지 적체,Kafka 면접 질문,RocketMQ 면접 질문,RabbitMQ 면접 질문,메시지 큐 선택
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/high-performance/message-queue/message-queue-interview-questions.md

메시지 큐 면접은 보통 "왜 MQ를 사용하는가"로 시작해, 이후 메시지 하나의 라이프사이클을 따라 꼬리 질문이 이어집니다. 생산자가 전송 타임아웃을 만나면 재시도해도 되는가? Broker가 성공을 반환했다면 메시지가 유실되지 않는다는 뜻인가? 소비자가 처리에는 성공했지만 확인(ACK)에 실패하면 어떻게 되는가? 중복 소비, 순서 꼬임, 메시지 적체는 어떻게 처리해야 하는가?

이 글은 JavaGuide 메시지 큐 주제의 복습 진입점으로, 사용 시나리오, 메시지 신뢰성, 주요 미들웨어, 기술 선택의 네 부분으로 정리했습니다. 각 부분에는 복습할 때 짚어야 할 질문만 나열하고, 완전한 답변과 구현 세부 사항은 해당 주제의 글에서 다룹니다.

## 복습할 때 먼저 짚어야 할 질문은 무엇인가요?

| 모듈                   | 분명하게 설명할 수 있어야 하는 내용                                | 자주 나오는 꼬리 질문 방향                                          |
| ---------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------- |
| 사용 시나리오와 한계   | 왜 MQ를 사용하는가, 어떤 경로는 비동기로 바꾸면 안 되는가          | 비동기, 분리, 피크 완화, 최종 일관성, RPC와 MQ                      |
| 신뢰성과 의미론        | 메시지가 생산부터 소비까지 각 단계에서 어떻게 확인, 재시도, 복구되는가 | 메시지 유실, 중복 소비, 멱등성, 순서, 재시도, Dead Letter, 적체     |
| 미들웨어 원리          | 주요 MQ가 메시지를 어떻게 구성하고, 데이터를 복제하며, 소비자를 조율하는가 | Kafka, RocketMQ, RabbitMQ, 파티션, 복제본, 컨슈머 그룹, 확인 메커니즘 |
| 선택과 거버넌스        | 업무 요구, 운영 경험, 장애 목표에 맞춰 메시지 큐를 어떻게 선택하고 관리하는가 | 처리량, 지연, 리플레이, 트랜잭션 메시지, 모니터링, 확장, 재해 복구, Disruptor |

메시지 신뢰성 문제에 답할 때는 설정 항목 하나만 말해서는 안 됩니다. 생산자 확인, Broker 영속화와 복제, 소비자 확인, 업무 멱등성, 보상과 대사(Reconciliation)를 함께 설명해야 합니다. 어느 한 구간이라도 처리가 불완전하면 메시지 유실, 중복, 결과 불일치로 나타날 수 있습니다.

## 메시지 큐 기초와 사용 시 한계

메시지 큐는 생산자와 소비자 사이의 동기 호출을 비동기 메시지 전달로 바꿉니다. 메인 경로가 더 빨리 반환할 수 있고 돌발 트래픽도 Broker에 잠시 쌓아 둘 수 있지만, 시스템에는 메시지 미들웨어, 비동기 상태, 장애 복구 절차가 함께 늘어납니다.

![비동기 처리를 통한 시스템 성능 향상](https://oss.javaguide.cn/github/javaguide/Asynchronous-message-queue.png)

관련 내용:

- [메시지 큐 기초 지식 정리](high-performance--message-queue--message-queue.md)
- [고성능 시스템 설계 면접 질문 정리](high-performance--high-performance-system-interview-questions.md)

자주 나오는 면접 질문:

- 메시지 큐로 비동기, 애플리케이션 분리, 피크 완화(Peak Shaving & Valley Filling)를 어떻게 구현하나요?
- 메시지 큐를 도입하면 시스템 복잡도와 데이터 일관성에 어떤 변화가 생기나요?
- 어떤 업무가 비동기 처리에 적합한가요? 결제 결과, 재고 차감처럼 실시간성이 강한 경로를 바로 비동기화해도 될까요?
- RPC와 메시지 큐는 통신 방향, 응답 시점, 결합 방식, 장애 처리 측면에서 어떻게 다른가요?
- 점대점 모델과 발행-구독 모델은 각각 어떤 시나리오에 적합한가요?
- 메시지를 MQ에 썼다고 해서 곧바로 사용자에게 "업무 성공"을 반환하면 안 되는 이유는 무엇인가요?

"왜 MQ를 사용하는가"에 답할 때는 구체적인 흐름과 엮는 것이 좋습니다. 예를 들어 주문이 생성된 뒤 어떤 단계는 반드시 동기로 완료해야 하고, 어떤 알림, 포인트, 리스크 관리 작업은 비동기로 처리할 수 있는지, 소비자가 실패했을 때 사용자에게 보이는 상태와 백그라운드 보상이 어떻게 이어지는지 설명하면 됩니다.

## 메시지 신뢰성과 소비 의미론

메시지 신뢰성은 생산자, Broker, 소비자, 업무 처리의 네 구간을 따라 답할 수 있습니다. 생산자는 메시지가 수신되었는지 확인해야 하고, Broker는 영속화와 복제본을 고려해야 하며, 소비자는 업무가 완료된 뒤에 확인해야 합니다. 업무 측에서는 중복과 결과가 불확실한 상황도 처리해야 합니다.

![큐 모델](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/message-queue-queue-model.png)

관련 내용:

- [메시지 큐 기초 지식 정리](high-performance--message-queue--message-queue.md)
- [Kafka 자주 묻는 질문 정리](high-performance--message-queue--kafka-questions-01.md)
- [RocketMQ 자주 묻는 질문 정리](high-performance--message-queue--rocketmq-questions.md)
- [RabbitMQ 자주 묻는 질문 정리](high-performance--message-queue--rabbitmq-questions.md)

자주 나오는 면접 질문:

- At Most Once, At Least Once, Exactly Once는 각각 무엇을 의미하나요?
- 메시지는 어떤 단계에서 유실될 수 있나요? 각 단계에서 위험을 어떻게 줄이나요?
- At Least Once는 왜 중복 메시지가 생기기 쉬운가요? 소비자는 업무 멱등성을 어떻게 보장하나요?
- 메시지 ID 기반 중복 제거가 업무 고유 키를 완전히 대체할 수 없는 이유는 무엇인가요?
- 같은 주문이나 같은 사용자의 메시지를 어떻게 순서대로 처리하도록 보장하나요?
- 소비 실패 후 어떤 오류는 재시도하는 것이 적합하고, 어떤 메시지는 Dead Letter Queue로 보내야 하나요?
- 메시지가 적체되었을 때 생산 트래픽 급증, 소비자 지연, 파티션 부족, 다운스트림 장애를 어떻게 구분하나요?

순서, 신뢰성, 처리량은 서로 영향을 주는 경우가 많습니다. 같은 업무 키를 하나의 큐나 파티션에 고정하면 부분 순서를 보장할 수 있지만 병렬도가 제한됩니다. 동기 플러시와 더 많은 복제본은 데이터 유실 위험을 낮추는 동시에 쓰기 지연과 자원 비용을 늘립니다.

## Kafka 빈출 질문

Kafka의 빈출 질문은 주로 파티션, 복제본, 컨슈머 그룹, 신뢰성, 고처리량 설계를 중심으로 전개됩니다. 답할 때는 Producer, Broker, Partition, Replica, Consumer Group, Offset을 하나의 읽기/쓰기 경로 안에 놓고 설명해야 합니다.

![Kafka Topic 파티션 레이아웃](https://oss.javaguide.cn/github/javaguide/high-performance/message-queue/KafkaTopicPartionsLayout.png)

관련 내용: [Kafka 자주 묻는 질문 정리](high-performance--message-queue--kafka-questions-01.md)

자주 나오는 면접 질문:

- Topic, Partition, Replica, Consumer Group, Offset은 각각 어떤 역할을 맡나요?
- Kafka는 왜 단일 Partition 안에서만 순서를 보장할 수 있나요? 업무 Key는 어떻게 선택해야 하나요?
- Leader, Follower, ISR, HW, LEO는 서로 어떤 관계인가요?
- `acks=all`, 복제본 수, `min.insync.replicas`는 어떻게 함께 설정해야 하나요?
- Kafka는 왜 처리량이 높은가요? 순차 쓰기, Page Cache, Zero-copy, 배치 처리, 압축은 각각 어떤 역할을 하나요?
- Kafka의 멱등 생산자와 트랜잭션은 어떤 문제를 해결하나요? Exactly Once가 외부 데이터베이스까지 포괄할 수 있나요?
- Kafka 4.0은 왜 KRaft만 지원하나요? 초기 ZooKeeper 모드와는 어떻게 다른가요?
- Rebalance는 어떤 영향을 주나요? 불필요한 리밸런싱을 어떻게 줄이나요?

Kafka 파라미터는 따로따로 외우면 안 됩니다. 예를 들어 `acks=all`이 기다리는 것은 현재 ISR 중 조건을 만족하는 복제본의 확인이며, 설정된 모든 복제본이 이미 디스크에 기록했다는 뜻은 아닙니다. 소비에 성공한 뒤 Offset을 언제 커밋하느냐도 중복 소비와 메시지 유실 위험에 직접 영향을 줍니다.

## RocketMQ 빈출 질문

RocketMQ 면접은 보통 업무 메시지 시나리오에 더 가깝고, 트랜잭션 메시지, 지연 메시지, 순서 메시지, 메시지 저장이 자주 꼬리 질문으로 나옵니다. 복습할 때는 메시지가 NameServer, Producer, Broker, Consumer를 어떻게 거치는지에서 시작해 CommitLog, ConsumeQueue, 플러시와 복제 메커니즘으로 들어가면 됩니다.

관련 내용: [RocketMQ 자주 묻는 질문 정리](high-performance--message-queue--rocketmq-questions.md)

자주 나오는 면접 질문:

- NameServer, Broker, Producer, Consumer, Proxy는 각각 무엇을 담당하나요?
- NameServer 노드 사이에 통신이 없는데 어떻게 라우팅 탐색 기능을 제공하나요?
- CommitLog, ConsumeQueue, IndexFile은 각각 어떤 데이터를 저장하나요?
- RocketMQ 트랜잭션 메시지의 Half Message, 커밋, 롤백, 트랜잭션 회신 조회(Check Back)는 어떻게 맞물려 동작하나요?
- 지연 메시지와 예약 메시지는 어떤 시나리오에 적합한가요? 소비자는 왜 그래도 업무 상태를 확인해야 하나요?
- RocketMQ는 같은 업무 그룹 안의 메시지 순서를 어떻게 보장하나요?
- 동기 플러시, 비동기 플러시, 동기 복제, 비동기 복제는 각각 무엇에 영향을 주나요?
- 메시지가 쌓였을 때 소비자를 늘려도 처리 속도가 반드시 올라가지 않는 이유는 무엇인가요?

트랜잭션 메시지는 로컬 트랜잭션과 메시지 전송 사이의 조율을 해결할 뿐, 소비자를 대신해 멱등성과 보상을 완성해 주지는 않습니다. Broker가 회신 조회로 얻는 것은 여전히 생산자의 로컬 트랜잭션 상태이므로, 소비자의 중복 실행, 다운스트림 실패, 업무 대사는 별도로 처리해야 합니다.

## RabbitMQ 빈출 질문

RabbitMQ는 AMQP 라우팅 모델, 확인 메커니즘, Dead Letter와 지연 큐, 그리고 큐 타입별 신뢰성을 중점적으로 평가합니다. Exchange, Routing Key, Binding, Queue의 관계를 먼저 분명히 설명할 수 있어야 합니다.

![RabbitMQ 핵심 아키텍처와 메시지 라이프사이클](https://oss.javaguide.cn/github/javaguide/high-performance/rabbitmq/rabbitmq-core-architecture-and-message-lifecycle-flow.png)

관련 내용: [RabbitMQ 자주 묻는 질문 정리](high-performance--message-queue--rabbitmq-questions.md)

자주 나오는 면접 질문:

- direct, fanout, topic, headers Exchange는 각각 메시지를 어떻게 라우팅하나요?
- Publisher Confirms는 어느 단계까지 확인해 주나요? 메시지를 큐로 라우팅할 수 없을 때는 어떻게 알아차리나요?
- Exchange, Queue, Message를 영속화하면 메시지가 유실되지 않는다고 보장하기에 충분한가요?
- 수동 ACK, NACK, 재입큐(Requeue), 재시도, Dead Letter Queue는 어떻게 함께 동작하나요?
- TTL과 Dead Letter Exchange로 지연 메시지를 구현할 때 왜 Head-of-Line Blocking이 생길 수 있나요?
- Classic Queue, Quorum Queue, Stream은 각각 어떤 시나리오에 적합한가요?
- RabbitMQ 클러스터에 노드를 여러 개 배포하면 큐 메시지에 이미 복제본이 있다는 뜻인가요?
- Ready, Unacked, 메시지 나이, 확인 속도, 복제본 상태는 어떻게 모니터링해야 하나요?

Publisher Confirm은 Broker가 이번 발행을 처리했다는 것만 알려 줄 뿐이며, 메시지가 대상 업무 큐에 들어갔는지는 라우팅 결과를 따로 봐야 합니다. 소비자 확인 역시 소비 측이 처리 결과를 수락했다는 것만 의미하므로, 업무 데이터베이스에 올바르게 기록되었는지는 여전히 트랜잭션, 멱등성, 보상으로 보장해야 합니다.

## 메시지 큐 선택과 프로젝트 꼬리 질문

선택할 때는 먼저 업무에 어떤 메시지 의미론이 필요한지 확인한 뒤, 팀에 해당 제품의 배포와 장애 처리 경험이 있는지 봅니다. 단일 서버 처리량만 비교해서는 믿을 만한 결론을 내기 어렵습니다.

관련 내용:

- [메시지 큐 기초 지식 정리](high-performance--message-queue--message-queue.md)
- [Disruptor 자주 묻는 질문 정리](high-performance--message-queue--disruptor-questions.md)

자주 나오는 면접 질문:

- Kafka, RocketMQ, RabbitMQ는 메시지 모델, 처리량, 지연, 리플레이, 운영 측면에서 어떻게 다른가요?
- 로그 스트림, 주문 이벤트, 복잡한 라우팅, 지연 작업에는 각각 어떤 제품이 적합한가요?
- 회사에서 이미 한 가지 MQ를 안정적으로 운영하고 있을 때, 다른 제품을 도입할 가치가 있는 경우는 언제인가요?
- 메시지 큐에서는 생산, 저장, 소비, 업무 측면의 어떤 지표를 모니터링해야 하나요?
- Broker, 소비자, 다운스트림 의존성에 장애가 생긴 뒤 시스템은 어떻게 서비스를 저하(Fallback)하고 복구하나요?
- Disruptor와 분산 메시지 큐는 어떻게 다른가요?

프로젝트 꼬리 질문은 보통 구체적인 수치와 예외 처리로 귀결됩니다. 피크 생산 속도, 소비 지연, 파티션 또는 큐 개수, 메시지 보존 기간, 최대 재시도 횟수, 적체 알림 임계값, 장애 복구 과정 등입니다. 직접 참여하지 않은 설정이나 사고는 학습한 결과로 답하면 충분하며, 실제 운영 데이터를 지어내서는 안 됩니다.

## 준비 시간에 따른 복습 계획

| 남은 시간 | 권장 일정                                                                                                       | 복습 목표                                  |
| --------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 1~2일     | 먼저 이 글의 핵심 질문을 한 번 훑으면서 신뢰성, 멱등성, 순서, 적체를 우선 보강합니다                            | 메시지 라이프사이클을 따라 빈출 질문에 답할 수 있다 |
| 3~7일     | 공통 질문 외에, 프로젝트에서 실제로 쓰는 MQ 하나를 집중적으로 학습하고 나머지 두 제품의 포지셔닝과 주요 차이를 보강합니다 | 제품 원리, 예외 처리, 선택 꼬리 질문에 답할 수 있다 |
| 1주 이상  | 이 글의 순서대로 주제 글을 읽고, 생산, 저장, 복제, 소비, 확인, 보상 경로를 그려 본 뒤 프로젝트와 엮어 모니터링과 장애 복구 과정을 정리합니다 | 업무 요구에서 설정, 트레이드오프, 운영까지 설명할 수 있다 |
