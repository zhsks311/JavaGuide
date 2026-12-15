---
title: "분산 시스템 지식 체계: 입문, 이론과 프로토콜, RPC, 게이트웨이, 락, 트랜잭션, ID"
description: 분산 시스템 면접과 학습 로드맵. 분산 시스템 입문, 중앙화와 탈중앙화, CAP, BASE, 비잔틴 장군 문제, Paxos, Raft, ZAB, Gossip, 일관된 해싱, RPC, API 게이트웨이, 분산 락, 분산 트랜잭션, ZooKeeper를 다룹니다.
category: 분산
tag:
  - 분산
  - 시스템 설계
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.95
head:
  - - meta
    - name: keywords
      content: 분산 시스템,분산 시스템 입문,분산 시스템 면접 질문,중앙화,탈중앙화,CAP,BASE,비잔틴 장군 문제,Paxos,Raft,ZAB,Gossip,RPC,Dubbo,API 게이트웨이,분산 ID,분산 락,분산 트랜잭션,설정 센터,ZooKeeper,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/README.md

이 **분산 시스템 지식 체계**는 백엔드 학습, 시스템 설계, 면접 준비를 위해 만들었습니다. 이 사이트의 분산 관련 글을 "분산 입문 -> 통신과 호출 -> 서비스 거버넌스 -> 일관성과 조율 -> 엔지니어링 실무" 순서로 정리했습니다.

분산을 막 공부하기 시작했다면 먼저 [분산 시스템 입문](distributed-system--distributed-system-intro.md)을 읽고 전체적인 그림을 잡는 것을 권장합니다. 시간이 부족하다면 [분산 시스템 면접 질문 정리](distributed-system--distributed-system-interview-questions.md)를 먼저 읽고 빈출 질문 목록을 빠르게 파악하세요. 직무에서 마이크로서비스를 명확히 묻는다면 [마이크로서비스 면접 질문 정리](distributed-system--microservices-interview-questions.md)를 이어서 읽으면 서비스 분리, 통신, 데이터 일관성, 안정성을 한 줄로 연결할 수 있습니다.

## 이런 분께 적합합니다

- 분산 시스템을 체계적으로 공부하는 백엔드 개발자.
- 신입·경력 공채, 중대형 IT 기업의 백엔드 면접을 준비하는 분.
- 분산 이론, 엔지니어링 실무, 방안 선택 역량을 보강하고 싶은 엔지니어.
- 이미 비즈니스 코드를 작성해 봤지만 RPC, 분산 락, 분산 트랜잭션, 설정 센터 같은 하위 원리에 익숙하지 않은 독자.

## 학습 포인트

- 분산 시스템은 왜 일관성, 가용성, 성능, 복잡도 사이에서 트레이드오프를 해야 할까요?
- CAP, BASE, Paxos, Raft, ZAB, Gossip, 일관된 해싱은 각각 어떤 문제를 해결할까요?
- RPC, API 게이트웨이, 설정 센터, 레지스트리는 마이크로서비스 체계에서 각각 어떤 역할을 맡을까요?
- 분산 ID, 분산 락, 분산 트랜잭션에는 실제 비즈니스에서 어떤 흔한 방안과 함정이 있을까요?
- 면접에서 "개념, 원리, 시나리오, 방안 비교, 적용 경험"을 하나의 완결된 답변으로 엮으려면 어떻게 해야 할까요?

## 이 글들은 어떻게 이어질까요?

이 글들은 4개의 흐름으로 함께 읽을 수 있습니다.

첫 번째는 **이론 흐름**입니다. [분산 시스템 입문](distributed-system--distributed-system-intro.md)은 다중 노드 시스템이 왜 복잡해지는지 설명하고, [CAP 정리와 BASE 이론 상세 설명](distributed-system--protocol--cap-and-base-theorem.md)은 파티션이 발생했을 때 일관성과 가용성을 어떻게 취사선택하는지 설명하며, [분산 조율 상세 설명](distributed-system--protocol--centralized-and-decentralized.md)은 Leader, Quorum, Lease, Fencing Token, Gossip을 하나의 흐름으로 정리합니다.

두 번째는 **호출 흐름**입니다. [RPC 원격 프로시저 호출 주제](distributed-system--rpc--README.md)는 서비스끼리 서로 어떻게 호출하는지를 다루고, [API 게이트웨이 상세 설명](distributed-system--api-gateway.md)은 외부 트래픽이 시스템에 어떻게 들어오는지를 다루며, [Spring Cloud Gateway 면접 질문 정리](distributed-system--spring-cloud-gateway-questions.md)는 Spring Cloud Gateway의 라우팅, Predicate, 필터, Rate Limiting(요청 제한)을 풀어서 설명합니다.

세 번째는 **데이터 일관성 흐름**입니다. [분산 ID 생성 방안 상세 설명](distributed-system--distributed-id.md)은 전역 고유 식별자 문제를 해결하고, [분산 ID 설계 실전](distributed-system--distributed-id-design.md)은 ID를 주문 번호, 쿠폰, 단축 URL 같은 비즈니스에 적용해 봅니다. [분산 락](distributed-system--distributed-lock.md)과 [분산 트랜잭션](distributed-system--distributed-transaction.md)은 노드 간 상호 배제와 서비스 간 쓰기 일관성 문제를 이어서 다룹니다.

네 번째는 **조율 컴포넌트 흐름**입니다. [분산 설정 센터 상세 설명](distributed-system--distributed-configuration-center.md)은 설정 배포와 클라이언트 장애 대응을 다루고, [ZooKeeper 주제](distributed-system--distributed-process-coordination--zookeeper--README.md)는 조율 컴포넌트의 개념, ZAB, 세션, Watcher, Curator 실전을 다룹니다.

## 권장 읽기 순서

1. [분산 시스템 입문](distributed-system--distributed-system-intro.md): 분산 시스템이 무엇인지, 그리고 다중 노드로 나누면 왜 통신, 장애, 일관성 문제가 생기는지 먼저 이해합니다.
2. [분산 시스템 면접 질문 정리](distributed-system--distributed-system-interview-questions.md): 빈출 질문 목록을 잡아 면접에서 가장 자주 나오는 포인트를 파악합니다.
3. [마이크로서비스 면접 질문 정리](distributed-system--microservices-interview-questions.md): 서비스 분리, 서비스 통신, 데이터 일관성, 안정성, 마이그레이션 문제를 이해합니다.
4. [분산 조율 상세 설명](distributed-system--protocol--centralized-and-decentralized.md): Leader, Quorum, Gossip, Lease, 스플릿 브레인, Fencing Token 사이의 관계를 이해합니다.
5. [CAP 정리와 BASE 이론 상세 설명](distributed-system--protocol--cap-and-base-theorem.md): 분산 시스템에서 가장 핵심적인 트레이드오프 논리를 이해합니다.
6. [비잔틴 장군 문제 상세 설명](distributed-system--protocol--byzantine-generals-problem.md): 합의 문제에서의 악의적 노드, 장애 가정, BFT 내결함성의 경계를 이해합니다.
7. [RPC 원격 프로시저 호출 상세 설명](distributed-system--rpc--rpc-intro.md): 서비스 사이에서 어떻게 통신하는지, RPC 프레임워크가 어떤 엔지니어링 문제를 해결하는지 익힙니다.
8. [분산 ID 생성 방안 상세 설명](distributed-system--distributed-id.md), [분산 락 입문](distributed-system--distributed-lock.md), [분산 트랜잭션 해결 방안 상세 설명](distributed-system--distributed-transaction.md): 빈출 엔지니어링 실무를 보강합니다.
9. [ZooKeeper 입문 가이드](distributed-system--distributed-process-coordination--zookeeper--zookeeper-intro.md)와 [분산 설정 센터 상세 설명](distributed-system--distributed-configuration-center.md): 분산 조율과 설정 거버넌스를 이해합니다.

## 핵심 글

### 분산 기초와 이론, 프로토콜

이 부분은 분산 시스템의 밑바탕 인식을 먼저 세우는 데 적합하며, 일관성, 가용성, 파티션 내성, 합의 알고리즘, 데이터 분산을 중점적으로 이해합니다.

- [분산 시스템 입문](distributed-system--distributed-system-intro.md): 분산 시스템의 정의, 아키텍처 발전, 전형적인 특징, 대표적인 시스템, 학습 로드맵을 이해합니다.
- [마이크로서비스 면접 질문 정리](distributed-system--microservices-interview-questions.md): 서비스 분리, RPC와 메시지, 데이터 귀속, 분산 트랜잭션, 장애 허용, 관측, 마이그레이션을 한데 엮습니다.
- [분산 이론, 알고리즘, 프로토콜 주제](distributed-system--protocol--README.md): CAP, BASE, Paxos, Raft, ZAB, Gossip, 일관된 해싱을 하나의 학습 흐름에 놓았습니다.
- [분산 조율 상세 설명](distributed-system--protocol--centralized-and-decentralized.md): Leader/Quorum, 스플릿 브레인, Lease, Fencing Token, Gossip을 엮어 "누가 결정하는가, 상태는 어떻게 전파되는가"라는 두 가지 질문을 이해합니다.
- [CAP 정리와 BASE 이론 상세 설명](distributed-system--protocol--cap-and-base-theorem.md): 일관성, 가용성, 파티션 내성, 최종 일관성을 이해합니다.
- [비잔틴 장군 문제 상세 설명](distributed-system--protocol--byzantine-generals-problem.md): 악의적 노드 시나리오에서의 합의의 어려움, `3m + 1` 노드 요구 사항, BFT 내결함성을 이해합니다.
- [Raft 알고리즘 상세 설명](distributed-system--protocol--raft-algorithm.md): 더 이해하기 쉬운 합의 알고리즘으로 Leader 선출과 로그 복제를 입문합니다.
- [Paxos 알고리즘 상세 설명](distributed-system--protocol--paxos-algorithm.md): 고전 합의 알고리즘의 역할, 흐름, 난점을 보강합니다.
- [ZAB 프로토콜 상세 설명](distributed-system--protocol--zab.md): ZooKeeper의 원자적 브로드캐스트, 크래시 복구, 트랜잭션 로그 메커니즘을 이해합니다.
- [Gossip 프로토콜 상세 설명](distributed-system--protocol--gossip-protocol.md): 대규모 노드 사이의 정보 전파와 최종 일관성을 이해합니다.
- [일관된 해싱 알고리즘 상세 설명](distributed-system--protocol--consistent-hashing.md): 분산 캐시, 로드 밸런싱, 샤딩(분할 저장)에서의 데이터 분산 문제를 이해합니다.

### RPC와 서비스 호출

RPC가 해결하는 것은 원격 서비스 호출의 엔지니어링 복잡도이며, 직렬화, 네트워크 전송, 서비스 디스커버리, 로드 밸런싱, 타임아웃과 재시도, 서비스 거버넌스를 포함합니다.

- [RPC 주제](distributed-system--rpc--README.md): RPC 기초, Dubbo, HTTP와 RPC의 관계까지 다루며 서비스 호출에 대한 완전한 인식을 세웁니다.
- [RPC 원격 프로시저 호출 상세 설명](distributed-system--rpc--rpc-intro.md): RPC 호출 흐름, 동적 프록시, 직렬화, 네트워크 전송, 프레임워크 선택을 이해합니다.
- [Dubbo 면접 질문 정리](distributed-system--rpc--dubbo.md): Dubbo 아키텍처, 서비스 노출과 참조, SPI, 로드 밸런싱, 클러스터 장애 허용을 엮어 정리합니다.
- [HTTP 프로토콜이 있는데 왜 RPC가 필요할까?](cs-basics--network--http-vs-rpc.md): HTTP와 RPC의 계층 관계와 선택 기준을 분명히 합니다.

### API 게이트웨이와 트래픽 진입점

API 게이트웨이는 통합 접속, 라우팅과 전달, 인증과 인가, Rate Limiting(요청 제한)과 Circuit Breaker, 카나리 배포, CORS 처리를 담당하며, 마이크로서비스 체계의 중요한 진입 계층입니다.

- [API 게이트웨이 상세 설명](distributed-system--api-gateway.md): 요청 라우팅, 인증과 인가, Rate Limiting(요청 제한)과 Circuit Breaker, 로드 밸런싱, 2계층 게이트웨이 아키텍처를 이해합니다.
- [Spring Cloud Gateway 면접 질문 정리](distributed-system--spring-cloud-gateway-questions.md): Predicate, GatewayFilter, GlobalFilter, Rate Limiting(요청 제한)과 Circuit Breaker, 흔한 운영 문제를 익힙니다.

### 분산 ID, 락, 트랜잭션

이 부분은 엔지니어링 적용에 치중되어 있으며, 주문, 결제, 플래시 세일, 재고 차감, 데이터 일관성, 서비스 간 협업 시나리오에서 자주 등장합니다.

- [분산 ID 생성 방안 상세 설명](distributed-system--distributed-id.md): UUID, 데이터베이스 자동 증가, 세그먼트 모드, Redis, Snowflake, Leaf, Tinyid 등의 방안을 비교합니다.
- [분산 ID 설계 실전](distributed-system--distributed-id-design.md): 주문 번호, 결제 코드, 쿠폰, 통합 QR 결제 등의 비즈니스 시나리오와 결합해 비즈니스 ID 설계를 이해합니다.
- [분산 락 입문](distributed-system--distributed-lock.md): 상호 배제 의미론, 락 단위(Granularity), 안전한 해제, 타임아웃 갱신, Fencing Token을 이해합니다.
- [분산 락 구현 방안 상세 설명](distributed-system--distributed-lock-implementations.md): Redis, Redisson, Redlock, ZooKeeper, Curator 분산 락을 비교합니다.
- [분산 트랜잭션 해결 방안 상세 설명](distributed-system--distributed-transaction.md): XA, AT, TCC, Saga, 로컬 메시지 테이블, 트랜잭션 메시지, 최선 노력 알림을 체계적으로 이해합니다.

### 설정 센터와 ZooKeeper

설정 센터와 ZooKeeper는 주로 서비스 설정, 등록과 디스커버리, 분산 조율, 클러스터 일관성 문제를 해결합니다.

- [분산 설정 센터 상세 설명](distributed-system--distributed-configuration-center.md): Apollo, Nacos, Spring Cloud Config, Kubernetes ConfigMap을 비교합니다.
- [ZooKeeper 주제](distributed-system--distributed-process-coordination--zookeeper--README.md): ZooKeeper 핵심 개념부터 ZAB, Leader 선출, Curator, 분산 락 실습까지 설명합니다.
- [ZooKeeper 입문 가이드](distributed-system--distributed-process-coordination--zookeeper--zookeeper-intro.md): ZNode, Watcher, ACL과 전형적인 활용 시나리오를 익힙니다.
- [ZooKeeper 심화 상세 설명](distributed-system--distributed-process-coordination--zookeeper--zookeeper-plus.md): ZAB 프로토콜, Leader 선출, 클러스터 배포, 세션 관리를 이해합니다.
- [ZooKeeper 실전 튜토리얼](distributed-system--distributed-process-coordination--zookeeper--zookeeper-in-action.md): Docker, zkCli, 4글자 명령(Four Letter Words), Curator로 실습합니다.

## 빈출 질문

- 분산 시스템은 왜 일관성, 가용성, 파티션 내성을 동시에 완벽하게 만족할 수 없을까요?
- CAP과 BASE는 어떤 관계일까요? 최종 일관성은 어떤 시나리오에 적합할까요?
- 분산 시스템에는 왜 조율이 필요할까요? 중앙화와 탈중앙화는 각각 어떤 시나리오에 적합할까요?
- Paxos, Raft, ZAB는 어떤 차이가 있고, 각각 어디에 쓰일까요?
- RPC와 HTTP는 어떤 차이가 있을까요? 내부 서비스 호출에 왜 RPC를 자주 사용할까요?
- 분산 ID는 어떻게 전역 고유성, 추세 증가, 비즈니스 가독성을 보장할까요?
- Redis 분산 락에는 어떤 함정이 있을까요? Redlock은 반드시 신뢰할 수 있을까요?
- 분산 트랜잭션에는 어떤 방안이 있을까요? TCC, Saga, 로컬 메시지 테이블은 각각 어떤 시나리오에 적합할까요?
- 설정 센터와 레지스트리는 어떻게 다를까요? Apollo, Nacos, Spring Cloud Config는 어떻게 선택할까요?
- 마이크로서비스는 어떻게 분리해야 할까요? 어떤 경우에 분리가 분산 모놀리스로 변질될까요?
- 마이크로서비스 사이의 통신 실패, 서비스 간 데이터 일관성, 카나리 배포는 어떻게 처리할까요?

## 관련 주제

- [시스템 설계](system-design--README.md)
- [고가용성 시스템 설계](high-availability--README.md)
- [고성능 시스템 설계](high-performance--README.md)
- [컴퓨터 네트워크](cs-basics--network--README.md)
