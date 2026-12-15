---
title: "분산 이론, 알고리즘, 프로토콜: CAP, BASE, 중앙화와 탈중앙화, Paxos, Raft, Consistent Hashing"
description: 분산 이론과 프로토콜 학습 로드맵입니다. CAP, BASE, 중앙화와 탈중앙화, 비잔틴 장군 문제, Paxos, Raft, ZAB, Gossip, Consistent Hashing 등을 다루며 일관성, 장애 허용, 합의, 상태 전파, 데이터 분산 문제를 이해합니다.
category: 분산
tag:
  - 분산 이론
  - 분산 프로토콜과 알고리즘
  - 합의 알고리즘
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 분산 이론,분산 알고리즘,분산 프로토콜,중앙화,탈중앙화,CAP,BASE,비잔틴 장군 문제,Paxos,Raft,ZAB,Gossip,Consistent Hashing,합의 알고리즘,비잔틴 장애 허용,BFT,최종 일관성,분산 시스템 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/protocol/README.md

분산 이론, 알고리즘, 프로토콜은 분산 시스템을 이해하는 기초입니다. 이 부분을 공부할 때는 결론만 외우기보다, 각 방안이 일관성, 가용성, 장애 허용, 합의, 성능, 엔지니어링 복잡도 사이에서 어떤 트레이드오프를 택하는지 이해하는 것이 더 중요합니다.

## 누가 읽으면 좋을까

- 분산 일관성, 합의 알고리즘, 데이터 분산을 체계적으로 이해하고 싶은 백엔드 개발자.
- 분산 시스템, 시스템 설계, 백엔드 아키텍처 면접을 준비하는 분.
- CAP, BASE, Paxos, Raft, ZAB, Gossip 같은 개념을 "외운 수준"에서만 알고 있는 독자.
- ZooKeeper, Redis Cluster, 분산 캐시, 서비스 디스커버리의 내부 동작 원리를 이해해야 하는 엔지니어.

## 학습 포인트

- CAP과 BASE는 구호가 아닙니다. 그 뒤에는 어떤 실제 엔지니어링 트레이드오프가 있을까요?
- 중앙화와 탈중앙화는 어떤 문제를 해결하려는 것일까요? Leader, 과반수(Quorum), Gossip은 각각 어떤 시나리오에 적합할까요?
- Paxos, Raft, ZAB는 모두 합의 문제를 해결하는데, 왜 엔지니어링 복잡도와 사용 시나리오가 다를까요?
- Gossip은 왜 대규모 노드에 상태를 전파하는 데 적합하며, 강한 일관성 프로토콜과는 무엇이 다를까요?
- Consistent Hashing은 노드를 늘리거나 줄일 때 발생하는 데이터 이동 비용을 어떻게 낮출까요?
- 면접에서 "문제 배경 -> 핵심 아이디어 -> 흐름 -> 장단점 -> 사용 시나리오" 순서로 프로토콜 하나를 명확하게 설명하려면 어떻게 해야 할까요?

## 이 글들은 서로 어떻게 보완될까?

[CAP 정리와 BASE 이론 상세 설명](distributed-system--protocol--cap-and-base-theorem.md)은 분산 시스템에서 "일관성, 가용성, 분할 허용성"이라는 트레이드오프를 설명합니다. [분산 조정 상세 설명](distributed-system--protocol--centralized-and-decentralized.md)은 한 걸음 더 나아가 엔지니어링 시나리오에서 누가 결정을 내리는지, 이전 Leader가 왜 문제를 일으키는지, 언제 Gossip을 써야 하는지를 다룹니다.

Paxos, Raft, ZAB는 합의 프로토콜 계열입니다. 먼저 [Raft 알고리즘 상세 설명](distributed-system--protocol--raft-algorithm.md)을 읽고, 이어서 [Paxos 알고리즘 상세 설명](distributed-system--protocol--paxos-algorithm.md)과 [ZAB 프로토콜 상세 설명](distributed-system--protocol--zab.md)을 읽는 것을 권장합니다. Raft는 입문에 더 적합하고, Paxos는 고전 이론에 더 가까우며, ZAB는 ZooKeeper의 Atomic Broadcast와 Crash Recovery에 해당합니다.

[Gossip 프로토콜 상세 설명](distributed-system--protocol--gossip-protocol.md)과 [Consistent Hashing 알고리즘 상세 설명](distributed-system--protocol--consistent-hashing.md)은 강한 일관성이 필요한 쓰기 순서를 담당하지 않으며, 각각 상태 전파와 데이터 매핑 문제를 해결합니다. 이 두 글을 합의 프로토콜 뒤에 읽으면 "상태를 전파하는 것"과 "합의에 도달하는 것"을 혼동하지 않을 수 있습니다.

## 권장 읽기 순서

1. [CAP 정리와 BASE 이론 상세 설명](distributed-system--protocol--cap-and-base-theorem.md): 먼저 일관성, 가용성, 분할 허용성 사이의 트레이드오프 관점을 세웁니다.
2. [분산 조정 상세 설명](distributed-system--protocol--centralized-and-decentralized.md): Leader, Quorum, Split-Brain, Lease, Fencing Token, Gossip을 하나의 흐름으로 묶어 봅니다.
3. [비잔틴 장군 문제 상세 설명](distributed-system--protocol--byzantine-generals-problem.md): 악의적인 노드, 모순된 메시지, `3m + 1` 노드 요구 조건, BFT 장애 허용의 한계를 이해합니다.
4. [Raft 알고리즘 상세 설명](distributed-system--protocol--raft-algorithm.md): 비교적 이해하기 쉬운 Leader 선출과 로그 복제로 합의 알고리즘에 입문합니다.
5. [Paxos 알고리즘 상세 설명](distributed-system--protocol--paxos-algorithm.md): 고전 합의 알고리즘의 역할, 단계, 어려운 점을 이해합니다.
6. [ZAB 프로토콜 상세 설명](distributed-system--protocol--zab.md): 합의 알고리즘이 ZooKeeper의 메시지 브로드캐스트와 Crash Recovery 시나리오에 어떻게 적용되는지 살펴봅니다.
7. [Gossip 프로토콜 상세 설명](distributed-system--protocol--gossip-protocol.md)과 [Consistent Hashing 알고리즘 상세 설명](distributed-system--protocol--consistent-hashing.md): 대규모 시스템에서의 상태 전파와 데이터 분산을 이해합니다.

## 핵심 글

### 일관성과 분산 이론

- [CAP 정리와 BASE 이론 상세 설명](distributed-system--protocol--cap-and-base-theorem.md): 일관성, 가용성, 분할 허용성의 트레이드오프와 BASE 이론, 최종 일관성의 엔지니어링적 의미를 이해합니다.
- [분산 조정 상세 설명](distributed-system--protocol--centralized-and-decentralized.md): 분산 시스템에 조정이 왜 필요한지, 그리고 Leader/Quorum, Gossip, Lease, Fencing Token이 각각 조정 문제를 어떻게 처리하는지 이해합니다.
- [비잔틴 장군 문제 상세 설명](distributed-system--protocol--byzantine-generals-problem.md): 악의적이거나 비정상적인 노드가 있을 때 정상 노드들이 같은 결과에 어떻게 합의하는지 이해합니다.

### 합의 알고리즘

- [Paxos 알고리즘 상세 설명](distributed-system--protocol--paxos-algorithm.md): Proposer, Acceptor, Learner 역할, 2단계 흐름, Multi-Paxos 최적화를 이해합니다.
- [Raft 알고리즘 상세 설명](distributed-system--protocol--raft-algorithm.md): Leader 선출, 로그 복제, 안전성 제약, 멤버십 변경, Paxos와의 차이를 이해합니다.
- [ZAB 프로토콜 상세 설명](distributed-system--protocol--zab.md): ZooKeeper Atomic Broadcast, 메시지 브로드캐스트, Crash Recovery, ZXID, 트랜잭션 로그를 이해합니다.

### 데이터 전파와 데이터 분산

- [Gossip 프로토콜 상세 설명](distributed-system--protocol--gossip-protocol.md): Anti-Entropy, Rumor Mongering, Push/Pull 모드, SWIM 프로토콜, 최종 일관성을 이해합니다.
- [Consistent Hashing 알고리즘 상세 설명](distributed-system--protocol--consistent-hashing.md): 해시 링, 가상 노드, 노드 확장과 축소, 데이터 쏠림, 분산 캐시 활용을 이해합니다.

## 자주 나오는 질문

- CAP의 C, A, P는 각각 무엇을 뜻할까요? 분할 허용성은 왜 보통 포기할 수 없을까요?
- BASE 이론과 최종 일관성은 어떤 문제를 해결할까요?
- 중앙화 설계와 탈중앙화 설계의 차이는 무엇일까요? Leader가 있어도 왜 반드시 단일 장애 지점(SPOF)은 아닐까요?
- Paxos는 왜 이해하기 어려울까요? Basic Paxos와 Multi-Paxos는 어떻게 다를까요?
- Raft는 왜 엔지니어링으로 구현하기 더 쉬울까요? Leader 선출과 로그 복제는 어떻게 안전성을 보장할까요?
- ZAB와 Raft는 어떤 점이 비슷하고 어떤 점이 다를까요?
- Gossip 프로토콜은 어떤 시나리오에 적합할까요? 왜 보통 강한 일관성을 제공하지 않을까요?
- Consistent Hashing에는 왜 가상 노드가 필요할까요?

## 관련 주제

- [분산 시스템 지식 체계](distributed-system--README.md)
- [ZooKeeper 주제](distributed-system--distributed-process-coordination--zookeeper--README.md)
- [분산 설정 센터 상세 설명](distributed-system--distributed-configuration-center.md)
- [분산 ID 생성 방안 상세 설명](distributed-system--distributed-id.md)
