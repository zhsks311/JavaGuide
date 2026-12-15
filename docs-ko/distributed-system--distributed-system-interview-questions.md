---
title: "2026 최신 분산 시스템 면접 질문 총정리: CAP, Raft, RPC, 분산 락, 트랜잭션과 ID"
description: 2026 최신 분산 시스템 면접 질문과 학습 로드맵 모음. CAP, BASE, 중앙화와 탈중앙화, Paxos, Raft, ZAB, Gossip, 일관성 해시, RPC, API 게이트웨이, 분산 ID, 분산 락, 분산 트랜잭션, 설정 센터, ZooKeeper 등 자주 나오는 핵심 주제를 다룹니다.
category: 분산
tag:
  - 분산
  - 면접 질문
  - 시스템 설계
head:
  - - meta
    - name: keywords
      content: 분산 면접 질문,분산 시스템 면접 질문,중앙화,탈중앙화,CAP 면접 질문,BASE 면접 질문,RPC 면접 질문,API 게이트웨이 면접 질문,분산 락 면접 질문,분산 트랜잭션 면접 질문,분산 ID 면접 질문,ZooKeeper 면접 질문,Raft 면접 질문,Paxos 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/distributed-system-interview-questions.md

분산 시스템 면접에서는 CAP 정의 하나만 따로 외우라고 하는 경우가 드뭅니다. 면접관은 보통 어떤 업무 문제에서 출발해 꼬리 질문을 이어 갑니다. 서비스를 왜 여러 노드로 나눠야 하는가? 네트워크 타임아웃이 발생했을 때 재시도해도 되는가? 락이 예상보다 일찍 만료되면 어떻게 하는가? 서비스 간에 걸친 데이터는 어떻게 일관성을 유지하는가?

이 글은 JavaGuide 분산 시스템 주제의 복습 진입점으로, 분산 이론, RPC와 게이트웨이, 분산 ID/락/트랜잭션, 설정 센터와 ZooKeeper의 네 부분으로 정리했습니다. 각 부분에는 복습할 때 짚어야 할 질문만 나열하고, 답변과 구현 세부 사항은 해당 주제의 글에 두었습니다.

시간이 빠듯하다면 먼저 [분산 시스템 자주 묻는 면접 질문 총정리](https://interview.javaguide.cn/distributed-system/distributed-system.html)를 보면서 모르는 질문을 표시한 다음, 이 글로 돌아와 원리와 엔지니어링 세부 사항을 보충하세요.

## 복습할 때 먼저 짚어야 할 질문은?

| 모듈         | 설명할 수 있어야 하는 내용                                         | 자주 나오는 꼬리 질문 방향                                             |
| ------------ | -------------------------------------------------------- | -------------------------------------------------------- |
| 분산 이론   | 노드와 네트워크가 모두 신뢰할 수 없을 때 시스템이 일관성과 가용성 사이에서 어떻게 선택하는가   | CAP, BASE, 합의 알고리즘, Gossip, 일관성 해시                  |
| RPC와 게이트웨이   | 요청이 시스템에 어떻게 들어오고, 서비스끼리는 어떻게 호출을 완료하는가                 | 서비스 등록과 탐색, 로드 밸런싱, 직렬화, 타임아웃과 재시도, 라우팅과 Rate Limiting         |
| ID, 락, 트랜잭션 | 여러 노드가 동시에 데이터를 읽고 쓸 때 유일성, 상호 배제, 비즈니스 일관성을 어떻게 제어하는가 | Snowflake, Redis 락, 2PC, TCC, 트랜잭션 메시지, Saga            |
| 설정과 조정   | 노드가 설정 변경을 어떻게 감지하고 협력해서 동작하는가                           | 설정 푸시, 버전 관리, ZooKeeper 노드, Watcher, Leader 선출 |

이런 질문에 답할 때는 "방안에 어떤 것들이 있다"에서 멈추면 안 됩니다. 최소한 선택 조건, 실패했을 때 어떤 일이 벌어지는지, 프로젝트에서 어떤 보완책을 마련했는지까지 설명해야 합니다.

## 분산 이론과 알고리즘

가장 흔한 상황을 먼저 떠올려 봅시다. 같은 데이터가 여러 복제본에 저장되어 있고, 노드는 다운될 수 있으며, 노드 사이의 네트워크도 끊길 수 있습니다. CAP, BASE, 합의 알고리즘은 모두 이 상황에서의 선택과 제약을 다룹니다.

![분산 시스템 통신 메커니즘: 중앙화 vs 탈중앙화](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/gossip-centralized-vs-decentralized.png)

관련 내용:

- [CAP 이론과 BASE 이론 해설](https://javaguide.cn/distributed-system/protocol/cap-and-base-theorem.html)
- [분산 조정 상세 설명](https://javaguide.cn/distributed-system/protocol/centralized-and-decentralized.html)
- [Paxos 알고리즘 해설](https://javaguide.cn/distributed-system/protocol/paxos-algorithm.html)
- [Raft 알고리즘 해설](https://javaguide.cn/distributed-system/protocol/raft-algorithm.html)
- [ZAB 프로토콜 상세 설명](https://javaguide.cn/distributed-system/protocol/zab.html)
- [Gossip 프로토콜 상세 설명](https://javaguide.cn/distributed-system/protocol/gossip-protocol.html)
- [일관성 해시 알고리즘 상세 설명](https://javaguide.cn/distributed-system/protocol/consistent-hashing.html)

자주 나오는 면접 질문:

- CAP는 "셋 중 둘을 고르는" 것인가요? 분산 시스템에서 P를 사실상 피할 수 없다고 하는 이유는 무엇인가요?
- BASE와 ACID의 차이는 무엇인가요? 최종 일관성은 어떻게 구현하나요?
- 중앙화와 탈중앙화는 어떻게 다른가요? Leader 단일 장애 지점, 스플릿 브레인, 과반수(Quorum), Gossip은 각각 어떻게 이해해야 하나요?
- Paxos, Raft, ZAB는 각각 어떤 문제를 해결하나요? Raft가 더 이해하고 구현하기 쉬운 이유는 무엇인가요?
- Gossip 프로토콜이 노드 탐색과 상태 전파에 적합한 이유는 무엇인가요?
- 일관성 해시는 어떤 문제를 해결하나요? 가상 노드는 어떤 역할을 하나요?

이 부분은 하나로 이어서 답할 수 있어야 합니다. 네트워크 파티션이 발생한 뒤 시스템은 어떤 기능을 계속 제공할 수 있는가, 여러 복제본 사이에 의견이 갈리면 누가 최종 결과를 결정하는가, 노드가 늘거나 줄면 데이터는 어떻게 재분배되는가입니다. 알고리즘 단계만 외우면 상황을 가정한 꼬리 질문에서는 보통 부족합니다.

## RPC와 API 게이트웨이

RPC는 서비스 간 호출을 처리하고, API 게이트웨이는 외부 요청을 받아 줍니다. 복습할 때는 요청 하나를 따라 내려가면서 설명하면 좋습니다. 요청이 먼저 게이트웨이에서 인증, 라우팅, Rate Limiting을 거친 뒤 구체적인 서비스로 들어가고, 서비스끼리는 RPC로 계속 호출하며, 서비스 등록과 탐색, 로드 밸런싱, 직렬화, 타임아웃 제어가 모두 이 경로에서 역할을 합니다.

API 게이트웨이 개념도는 다음과 같습니다.

![게이트웨이 개념도](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway-overview.png)

RPC 개념도는 다음과 같습니다.

![RPC 개요](https://oss.javaguide.cn/github/javaguide/distributed-system/rpc/rpc-overview.png)

관련 내용:

- [마이크로서비스 면접 질문 총정리](https://javaguide.cn/distributed-system/microservices-interview-questions.html)
- [RPC 기초 자주 묻는 면접 질문 총정리](https://javaguide.cn/distributed-system/rpc/rpc-intro.html)
- [Dubbo 자주 묻는 면접 질문 총정리](https://javaguide.cn/distributed-system/rpc/dubbo.html)
- [HTTP와 RPC는 무엇이 다른가요?](https://javaguide.cn/distributed-system/rpc/http&rpc.html)
- [API 게이트웨이 기초 지식 총정리](https://javaguide.cn/distributed-system/api-gateway.html)
- [Spring Cloud Gateway 자주 묻는 질문 총정리](https://javaguide.cn/distributed-system/spring-cloud-gateway-questions.html)

자주 나오는 면접 질문:

- RPC와 HTTP는 무엇이 다른가요? 서비스 내부 호출에 RPC를 많이 쓰는 이유는 무엇인가요?
- RPC 프레임워크에는 보통 어떤 핵심 모듈이 있나요?
- 서비스 등록과 탐색, 로드 밸런싱, 직렬화, 타임아웃과 재시도는 각각 어떤 문제를 해결하나요?
- API 게이트웨이와 Nginx, 로드 밸런서, BFF의 경계는 무엇인가요?
- Spring Cloud Gateway는 라우트 매칭을 어떻게 수행하나요? 필터 체인, Rate Limiting, Circuit Breaker는 각각 어느 단계에서 동작하나요?

이 질문들은 호출 경로와 함께 답하는 것이 가장 좋습니다. 특히 타임아웃과 재시도는 "실패하면 재시도한다"로 끝내면 안 됩니다. 읽기 요청과 쓰기 요청은 처리 방식이 다르고, 여러 계층에서 재시도하면 트래픽이 증폭될 수 있으며, 쓰기 요청이라면 먼저 멱등성과 결과의 불확실성을 고려해야 합니다.

## 분산 ID, 락, 트랜잭션

주문 번호를 어떻게 생성할지, 여러 인스턴스가 같은 리소스를 두고 어떻게 경쟁할지, 하나의 업무가 여러 서비스에 걸쳤을 때 부분 성공을 어떻게 처리할지. 이 세 가지 문제가 각각 분산 ID, 분산 락, 분산 트랜잭션에 해당합니다. 백엔드 면접에서 이 주제들은 프로젝트와 엮어 계속 꼬리 질문이 이어지는 경우가 많으므로 복습 시간을 더 확보해야 합니다.

관련 내용:

- [분산 ID 소개 및 구현 방안 총정리](https://javaguide.cn/distributed-system/distributed-id.html)
- [분산 ID 설계 가이드](https://javaguide.cn/distributed-system/distributed-id-design.html)
- [분산 락 소개](https://javaguide.cn/distributed-system/distributed-lock.html)
- [분산 락 주요 구현 방안 총정리](https://javaguide.cn/distributed-system/distributed-lock-implementations.html)
- [분산 트랜잭션 해결 방안 총정리](https://javaguide.cn/distributed-system/distributed-transaction.html)

자주 나오는 면접 질문:

- 샤딩(분할) 이후에는 왜 데이터베이스 자동 증가 ID를 계속 쓸 수 없나요?
- UUID, 데이터베이스 번호 구간(세그먼트), Redis, Snowflake는 각각 어떤 장단점이 있나요?
- Redis 분산 락에 왜 만료 시간을 설정해야 하나요? 락 해제의 원자성을 보장하기 위해 왜 Lua를 사용하나요?
- Redisson 워치독은 어떤 문제를 해결하나요? 어떤 경우에 락이 여전히 무효가 될 수 있나요?
- 2PC, TCC, 로컬 메시지 테이블, 트랜잭션 메시지, Saga는 각각 어떤 상황에 적합한가요?

답변을 준비할 때는 예외 상황을 방안 안에 넣어서 함께 설명하세요. 시계 역행이 ID에 영향을 주지 않는지, 락이 만료된 뒤에도 원래 보유자가 계속 실행 중인지, 메시지가 중복 전달되면 어떻게 처리하는지, 보상 작업이 실패하면 누가 이어받는지 같은 것들입니다. 엔지니어링 방안의 차이는 바로 이런 부분에 숨어 있는 경우가 많습니다.

## 설정 센터와 ZooKeeper

설정 센터는 보통 설정 변경, 클라이언트의 Push/Pull, 버전 관리와 함께 질문받습니다. ZooKeeper는 서비스 등록과 탐색, 분산 조정, Leader 선출 같은 질문에서 자주 나옵니다.

이력서와 프로젝트에서 ZooKeeper를 사용하지 않았다면 이 부분의 복습 우선순위를 낮춰도 됩니다. 다만 이력서에 ZooKeeper를 적었다면 임시 노드, 순차 노드, Watcher, 세션 메커니즘, 대표적인 활용 사례를 준비해야 하며, "분산 락을 만들 수 있다" 정도로만 답해서는 안 됩니다.

관련 내용:

- [분산 설정 센터 면접 질문 총정리](https://javaguide.cn/distributed-system/distributed-configuration-center.html)
- [ZooKeeper 관련 개념 총정리(입문)](https://javaguide.cn/distributed-system/distributed-process-coordination/zookeeper/zookeeper-intro.html)
- [ZooKeeper 관련 개념 총정리(심화)](https://javaguide.cn/distributed-system/distributed-process-coordination/zookeeper/zookeeper-plus.html)

자주 나오는 면접 질문:

- 설정 센터가 왜 단순한 설정 파일 저장소여서는 안 되나요?
- 설정 변경은 어떻게 푸시하나요? 클라이언트가 받은 것이 새 설정임을 어떻게 보장하나요?
- ZooKeeper의 임시 노드, 순차 노드, Watcher는 각각 어떤 문제를 해결할 수 있나요?
- ZooKeeper가 분산 조정에 적합한 이유는 무엇인가요?
- ZooKeeper와 레지스트리(서비스 등록 센터), 설정 센터는 어떤 관계인가요?

## 준비 시간별 복습 계획

| 남은 시간 | 권장 계획                                                                                                                                              | 복습 목표                                       |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1~2일  | 먼저 [분산 시스템 자주 묻는 면접 질문 총정리](https://interview.javaguide.cn/distributed-system/distributed-system.html)를 한 번 훑고, 분산 ID, 락, 트랜잭션, RPC와 게이트웨이를 우선 보충 | 자주 나오는 질문에 완결된 답변을 할 수 있고 각 방안의 가장 큰 제약을 안다 |
| 3~7일  | 자주 나오는 질문 외에 CAP/BASE, Raft, 일관성 해시를 보충하고, 게이트웨이에서 RPC 서비스까지의 호출 경로를 그려 본다                                                                          | 방안 뒤에 있는 트레이드오프를 설명할 수 있고, 꼬리 질문에서 정의만 말하고 멈추지 않는다   |
| 1주 이상 | 이 글의 순서대로 주제별 글을 읽은 뒤, 자신의 프로젝트와 연결해 예외 사례와 선택 근거를 정리한다                                                                                        | 업무 제약에서 출발해 방안, 장애 처리, 확장 방식까지 설명할 수 있다       |

경력직과 중상급 포지션이라면 답변을 자신의 프로젝트로 연결해야 합니다. 면접관이 "왜 Redis 분산 락을 썼나요?"라고 물을 때, 일반적인 장단점은 시작일 뿐이고 이어서 이런 질문이 나오는 경우가 많습니다. 락이 보호한 리소스는 무엇인지, 동시성 규모는 어느 정도인지, 타임아웃과 갱신은 어떻게 처리했는지, 해제 실패는 어떻게 발견하는지. 실제로 사용해 보지 않은 방안은 학습과 조사 결과를 바탕으로 답하면 되고, 프로젝트 데이터를 지어내서는 안 됩니다.
