---
title: "ZooKeeper 특집: 핵심 개념, ZNode, Watcher, ZAB, 클러스터 배포, Curator와 분산 락"
description: ZooKeeper 면접과 분산 코디네이션 학습 로드맵. ZNode, 노드 유형, Watcher, ACL, ZAB 프로토콜, Leader 선출, 클러스터 배포, Curator, 분산 락을 다룹니다.
category: 분산
tag:
  - ZooKeeper
  - 분산 코디네이션
  - 분산 락
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: ZooKeeper,ZooKeeper 입문,ZooKeeper 심화,ZNode,Watcher,ZAB 프로토콜,Leader 선출,Curator,분산 코디네이션,분산 락,레지스트리,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/distributed-process-coordination/zookeeper/README.md

ZooKeeper는 대표적인 분산 코디네이션 컴포넌트로, 레지스트리, 설정 관리, 분산 락, Leader 선출, 클러스터 메타데이터 관리 등에 자주 쓰입니다. ZooKeeper를 학습할 때는 먼저 데이터 모델과 Watcher를 익힌 뒤, ZAB 프로토콜, Leader 선출, 실무 활용으로 넘어가는 것이 좋습니다.

## 이런 분께 추천합니다

- ZooKeeper를 체계적으로 학습하고 싶은 백엔드 개발자.
- ZooKeeper, 레지스트리, 분산 락, 분산 코디네이션 관련 면접 질문을 준비하는 분.
- ZooKeeper나 Curator를 써 봤지만 ZNode, Watcher, ZAB, Leader 선출이 아직 익숙하지 않은 독자.
- ZooKeeper, Eureka, Nacos 같은 레지스트리 및 코디네이션 컴포넌트를 비교해야 하는 엔지니어.

## 학습 포인트

- ZooKeeper의 데이터 모델은 왜 트리 형태의 ZNode일까요?
- 임시 노드, 순차 노드, Watcher 메커니즘은 각각 어떤 문제를 해결하는 데 적합할까요?
- ZooKeeper는 ZAB 프로토콜로 메시지 브로드캐스트, 리더-팔로워 동기화, 크래시 복구를 어떻게 처리할까요?
- ZooKeeper 클러스터는 왜 보통 홀수 개의 노드로 배포하라고 권장할까요?
- Curator는 네이티브 ZooKeeper 클라이언트 개발과 분산 락 구현을 어떻게 단순화할까요?

## 다른 글과의 관계

[분산 코디네이션 상세 설명](distributed-system--protocol--centralized-and-decentralized.md)에서는 먼저 Leader, Quorum, 스플릿 브레인, 리스(Lease) 같은 공통 문제를 다룹니다. ZooKeeper 특집은 이 문제들을 ZNode, Watcher, Session, ZAB 위에서 구체적으로 풀어냅니다.

[ZAB 프로토콜 상세 설명](distributed-system--protocol--zab.md)은 ZooKeeper의 원자적 브로드캐스트와 크래시 복구만 다루며, ZNode, Curator 명령어, 활용 시나리오는 다루지 않습니다. 실제 명령어와 클라이언트 코드가 궁금하다면 [ZooKeeper 실전 튜토리얼](distributed-system--distributed-process-coordination--zookeeper--zookeeper-in-action.md)을 이어서 읽어 보세요.

## 권장 읽기 순서

1. [분산 코디네이션 상세 설명](distributed-system--protocol--centralized-and-decentralized.md): 먼저 분산 코디네이션, Leader, Quorum, 스플릿 브레인, 리스(Lease) 같은 공통 문제를 이해합니다.
2. [ZooKeeper 입문 가이드](distributed-system--distributed-process-coordination--zookeeper--zookeeper-intro.md): 그다음 ZNode, Watcher, ACL, 대표적인 활용 시나리오를 이해합니다.
3. [ZooKeeper 심화 상세 설명](distributed-system--distributed-process-coordination--zookeeper--zookeeper-plus.md): ZAB, Leader 선출, 클러스터 배포, 세션 메커니즘을 이어서 보충합니다.
4. [ZooKeeper 실전 튜토리얼](distributed-system--distributed-process-coordination--zookeeper--zookeeper-in-action.md): 마지막으로 Docker, zkCli, Four Letter Words 명령어, Curator로 실습합니다.

## 핵심 글

- [ZooKeeper 입문 가이드](distributed-system--distributed-process-coordination--zookeeper--zookeeper-intro.md): ZooKeeper의 핵심 개념, ZNode 데이터 모델, 노드 유형, Watcher 감시 메커니즘, ACL 권한 제어, 대표적인 활용 시나리오를 설명합니다.
- [ZooKeeper 심화 상세 설명](distributed-system--distributed-process-coordination--zookeeper--zookeeper-plus.md): ZAB 프로토콜, Leader 선출, 클러스터 배포 전략, 홀수 노드 원칙, 세션 관리, 그리고 Eureka, Nacos 같은 레지스트리와의 비교를 깊이 있게 설명합니다.
- [ZooKeeper 실전 튜토리얼](distributed-system--distributed-process-coordination--zookeeper--zookeeper-in-action.md): Docker 설치 및 배포, zkCli 주요 명령어, Four Letter Words 명령어, Curator Java 클라이언트의 CRUD 작업과 분산 락 예제를 다룹니다.

## 자주 나오는 질문

- ZooKeeper는 어떤 분산 코디네이션 문제를 해결하기에 적합한가요?
- ZNode에는 어떤 유형이 있나요? 임시 순차 노드는 왜 분산 락에 자주 쓰이나요?
- Watcher는 왜 한 번만 트리거되나요? 사용할 때 주의할 점은 무엇인가요?
- ZAB 프로토콜과 Raft, Paxos는 어떤 관계인가요?
- ZooKeeper 클러스터는 왜 보통 홀수 개의 노드로 배포하나요?
- ZooKeeper와 Eureka, Nacos를 레지스트리로 쓸 때 어떤 차이가 있나요?
- Curator는 네이티브 ZooKeeper 클라이언트와 비교해 어떤 개발상의 불편을 해결해 주나요?

## 관련 특집

- [분산 시스템 지식 체계](distributed-system--README.md)
- [분산 이론, 알고리즘, 프로토콜 특집](distributed-system--protocol--README.md)
- [분산 코디네이션 상세 설명](distributed-system--protocol--centralized-and-decentralized.md)
- [ZAB 프로토콜 상세 설명](distributed-system--protocol--zab.md)
- [분산 락 구현 방안 상세 설명](distributed-system--distributed-lock-implementations.md)
- [분산 설정 센터 상세 설명](distributed-system--distributed-configuration-center.md)
