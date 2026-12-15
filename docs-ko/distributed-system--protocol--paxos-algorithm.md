---
title: "Paxos 알고리즘 상세 해설: Basic Paxos, Multi-Paxos, 역할별 흐름과 Raft 비교"
category: 분산
description: Paxos 알고리즘을 상세히 설명합니다. Proposer, Acceptor, Learner 세 가지 역할, Basic Paxos의 2단계 흐름, Multi-Paxos 최적화, 알고리즘의 난점, Raft 알고리즘과의 비교를 다룹니다.
tag:
  - 분산 프로토콜과 알고리즘
  - 합의 알고리즘
head:
  - - meta
    - name: keywords
      content: Paxos,Paxos 알고리즘,Basic Paxos,Multi-Paxos,Proposer,Acceptor,Learner,합의 알고리즘,분산 일관성,Raft 비교
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/protocol/paxos-algorithm.md

## 배경

Paxos 알고리즘은 Leslie Lamport(레슬리 램포트)가 **1990**년에 제안한 분산 시스템 **합의** 알고리즘입니다. 가장 먼저 널리 인정받은 분산 합의 알고리즘 중 하나입니다(비잔틴 장군 문제가 없다는, 즉 악의적인 노드가 없다는 전제 하에서).

램포트는 Paxos 알고리즘을 소개하기 위해 유머러스하고 재치 있는 논문을 따로 썼습니다. 이 논문에서 그는 Paxos라는 그리스 도시국가를 가상으로 만들어 Paxos 알고리즘을 더 생생하게 소개했습니다.

그런데 심사위원들은 이 논문의 유머를 인정하지 않았습니다. 그래서 램포트에게 "이 논문을 성공적으로 발표하고 싶다면 Paxos와 관련된 이야기 배경을 모두 삭제해야 합니다"라고 말했습니다. 램포트는 이 말을 듣고 기분이 상했습니다. "내가 왜 고쳐야 하지? 심사위원들은 유머 감각이 부족하군. 발표 못 하면 말지 뭐!"

그리하여 Paxos 알고리즘을 제안한 그 논문은 당시에 성공적으로 발표되지 못했습니다.

1998년이 되어 시스템 연구 센터(Systems Research Center, SRC)의 연구원 두 명이 자신들이 구축하던 분산 시스템에 쓸 적절한 분산 알고리즘을 찾아야 했는데, Paxos 알고리즘이 마침 그들의 요구 일부를 해결해 줄 수 있었습니다. 그래서 램포트는 논문을 그들에게 보냈고, 논문을 읽은 두 거장은 논문이 꽤 괜찮다고 생각했습니다. 그리하여 램포트는 **1998**년에 논문 [《The Part-Time Parliament》](http://lamport.azurewebsites.net/pubs/lamport-paxos.pdf)를 다시 발표했습니다.

논문이 발표된 뒤 많은 학자들이 이해할 수 없다고 외쳤고, 말투에는 약간 조롱하는 기색도 있었습니다. 이걸 누가 참겠습니까. **2001**년에 램포트는 Paxos 소개를 간소화하기 위해 [《Paxos Made Simple》](http://lamport.azurewebsites.net/pubs/paxos-simple.pdf)이라는 논문을 또 따로 썼습니다. 주로 2단계 합의 프로토콜 부분을 다루었고, 그러면서 그 학자들을 슬쩍 비꼬는 것도 잊지 않았습니다.

《Paxos Made Simple》 논문은 14페이지에 불과해, 33페이지인 《The Part-Time Parliament》보다 훨씬 간결해졌습니다. 가장 핵심은 이 논문의 초록이 단 한 문장이라는 점입니다.

![《Paxos Made Simple》](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/paxos-made-simple.png)

> The Paxos algorithm, when presented in plain English, is very simple.

번역하면 대략 이런 뜻입니다. 꾸밈없는 영어로 설명하면 Paxos 알고리즘은 정말 간단하다!

램포트 거장의 가득한 조롱의 느낌이 전해지지 않나요?

## 소개

이 글은 Paxos를 두 부분으로 나누어 설명합니다.

- **Basic Paxos 알고리즘**: 여러 노드가 단일 값(value)에 어떻게 합의하는지 설명합니다.
- **Multi-Paxos 사상**: 여러 Basic Paxos 인스턴스를 실행하여 일련의 값에 합의합니다.

합의 알고리즘의 역할은 분산 시스템의 여러 노드가 어떤 제안(proposal)에 대해 일치된 결론에 도달하게 하는 것입니다. "제안"이 가리킬 수 있는 대상은 시스템마다 매우 넓어서, 리더 선출, 이벤트 순서 결정 등이 모두 제안이 될 수 있습니다.

Paxos 알고리즘은 이해하고 구현하기 어렵다고 널리 알려져 있어서, 2013년에 더 이해하기 쉬운 [Raft 알고리즘](distributed-system--protocol--raft-algorithm.md)이 탄생했습니다.

**Raft와 Paxos의 관계에 대하여**: 학술적 관점에서 Raft는 Paxos의 엄밀한 변형이 아닙니다. 둘은 근본적인 설계 철학(예: 로그 공백, Leader 권한)에서 본질적인 차이가 있습니다. 하지만 엔지니어링 실무 관점에서 Raft의 설계 영감은 Multi-Paxos에서 왔으며, "Multi-Paxos에서 영감을 받은 재설계"로 이해할 수 있습니다. 이 글의 뒷부분에서 둘의 차이를 자세히 비교합니다.

비잔틴이 아닌 시나리오(악의적인 노드 없음)에서는 Raft 외에도 **ZAB 프로토콜**, **Fast Paxos** 등이 Paxos를 기반으로 개선된 합의 알고리즘입니다.

비잔틴 시나리오(악의적인 노드 존재)에서는 보통 **작업 증명(PoW, Proof-of-Work)**, **지분 증명(PoS, Proof-of-Stake)** 등의 합의 알고리즘을 사용하며, 대표적인 활용처는 블록체인 시스템입니다.

## Basic Paxos 알고리즘

### 역할 정의

Basic Paxos에는 3가지 중요한 역할이 있습니다.

1. **제안자(Proposer)**: 코디네이터(coordinator)라고도 하며, 클라이언트 요청을 받아 제안을 시작하는 역할을 합니다. 제안 정보에는 보통 제안 번호(proposal ID)와 제안하는 값(value)이 포함됩니다.
2. **수락자(Acceptor)**: 투표자(voter)라고도 하며, 제안에 대해 투표하는 역할을 하고 자신의 투표 이력을 기억해야 합니다.
3. **학습자(Learner)**: 선택된(chosen) 값을 학습(learn)하는 역할을 합니다. 복제 상태 머신(RSM) 구현에서 이 값은 보통 실행 대기 중인 명령에 해당하며, 상태 머신이 순서대로 apply한 뒤 외부 서비스 계층이 결과를 반환합니다.

![Basic Paxos의 역할](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/up-890fa3212e8bf72886a595a34654918486c.png)

**역할 상호작용 관계도**:

```mermaid
flowchart LR
    subgraph Roles["Paxos 3가지 핵심 역할"]
        direction LR
        Prop[Proposer<br/>제안자<br/>제안 시작]
        Acc[Acceptor<br/>수락자<br/>투표 표결]
        Lear[Learner<br/>학습자<br/>결과 획득]
    end

    Prop -->|Prepare| Acc
    Acc -->|Promise| Prop
    Prop -->|Accept| Acc
    Acc -->|Accepted| Prop
    Prop -->|선택됨 통지| Lear

    style Roles fill:#F5F7FA,color:#333,stroke:#005D7B,stroke-width:2px
    classDef role fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10

    class Prop,Acc,Lear role
```

이 알고리즘을 구현하는 데 필요한 노드 수를 줄이기 위해 한 노드가 여러 역할을 겸할 수 있습니다. 또한 하나의 제안이 선택되려면 절반 이상의 Acceptor가 수락해야 합니다. 이 덕분에 Basic Paxos 알고리즘은 장애 허용성도 갖추어, 절반 미만의 노드에 장애가 생겨도 클러스터가 정상적으로 동작할 수 있습니다.

### Basic Paxos 실행 흐름

Basic Paxos는 두 단계를 거쳐 합의에 도달합니다. **Prepare/Promise(준비/약속) 단계**와 **Accept/Accepted(수락/수락됨) 단계**입니다.

```mermaid
sequenceDiagram
    participant P as Proposer
    participant A1 as Acceptor 1
    participant A2 as Acceptor 2
    participant A3 as Acceptor 3

    note over P, A3: Phase 1: 준비 단계 (Prepare) - 락 경쟁과 이력 확보
    P->>A1: Prepare(ID=N)
    P->>A2: Prepare(ID=N)
    P->>A3: Prepare(ID=N)

    A1-->>P: Promise(ID=N, 수락한 값=null)
    A2-->>P: Promise(ID=N, 수락한 값=null)
    note right of A3: A3은 네트워크 지연으로 응답하지 않았다고 가정

    note over P, A3: Phase 2: 수락 단계 (Accept) - 결의 제출
    P->>A1: Accept(ID=N, Value="Set X=1")
    P->>A2: Accept(ID=N, Value="Set X=1")

    A1-->>P: Accepted(ID=N)
    A2-->>P: Accepted(ID=N)
    note over P: 과반수(2개)의 Accepted를 받아 결의 달성 (Chosen)
```

#### Phase 1: Prepare/Promise(준비/약속 단계)

Proposer는 제안 번호 n(전역적으로 유일하고 증가해야 함)을 선택하여, 절반을 넘는 Acceptor에게 `Prepare(n)` 요청을 보냅니다.

**Acceptor의 처리 로직**(각 제안 번호 n에 대한 처리 로직):

- n > 이 Acceptor가 본 최대 제안 번호 max_n 이면
  - `Promise(n, max_v)`를 반환합니다. 여기서 max_v는 이전에 수락했던 가장 큰 번호의 제안 값입니다(있는 경우).
  - 번호가 n보다 작은 제안은 더 이상 수락하지 않겠다고 약속합니다.
- n ≤ max_n 이면
  - 해당 요청을 거부하거나 무시합니다.

**목적**: Proposer가 현재 시스템에서 이미 수락되었거나 수락을 준비 중인 제안을 파악하게 하여, 충돌하는 값을 제안하는 일을 피합니다.

#### Phase 2: Accept/Accepted(수락/수락됨 단계)

Proposer는 절반을 넘는 Acceptor의 Promise 응답을 받으면, 응답 중 max_v가 가장 큰 값(없으면 임의의 값)을 선택하여 절반을 넘는 Acceptor에게 `Accept(n, v)` 요청을 보냅니다.

**Acceptor의 처리 로직**:

- n ≥ 이 Acceptor가 Phase 1에서 약속한 max_n 이면
  - 해당 제안을 수락하고 (n, v)를 기록하며 `Accepted(n, v)`를 반환합니다.
- 그렇지 않으면
  - 해당 요청을 거부합니다.

#### 수렴 조건

Proposer가 절반을 넘는 Acceptor로부터 `Accept(n, v)`에 대한 응답을 받으면 제안 v가 **선택(chosen)**됩니다. Proposer는 모든 Learner에게 제안이 선택되었음을 알립니다.

### 안전성 보장

Basic Paxos는 다음 안전성을 보장합니다.

1. **일관성**: 어떤 값이 한 번 선택되면 이후에 선택되는 모든 값은 그 값이다.
2. **종료 가능성**: Proposer 간 경쟁이 없고 통신이 신뢰할 수 있다면 결국 하나의 값을 선택할 수 있다.

**핵심 메커니즘**: Phase 1에서 Promise를 수집함으로써, Proposer는 이미 Acceptor들에게 약속된 값만 선택할 수 있고(또는 새 값을 선택할 수 있고), 충돌하는 값이 선택되는 일이 없도록 보장합니다.

### 활성(Liveness) 문제

Basic Paxos에는 **라이브락(Livelock)** 위험이 있습니다.

- 여러 Proposer가 동시에 제안을 시작하고, 제안 번호가 번갈아 증가하면
- 어떤 제안도 절반을 넘는 Accept를 얻지 못할 수 있습니다.
- 시스템이 무한 경쟁에 빠져 합의에 도달하지 못합니다.

**라이브락 예시**(Dueling Proposers):

두 Proposer P1과 P2가 동시에 제안을 시작한다고 가정합니다.

1. P1이 `Prepare(1)`을 보내고, P2가 `Prepare(2)`를 보냅니다.
2. Acceptor들은 번호가 더 큰 P2에게 약속합니다.
3. P1은 번호가 추월당한 것을 알고 `Prepare(3)`을 보냅니다.
4. P2는 번호가 추월당한 것을 알고 `Prepare(4)`를 보냅니다.
5. ... 이렇게 계속 반복되어 영원히 Phase 2에 진입하지 못합니다.

**라이브락 시퀀스 다이어그램**:

```mermaid
sequenceDiagram
    participant P1 as Proposer 1
    participant A as Acceptors
    participant P2 as Proposer 2

    Note over P1,P2: 라이브락 시나리오: Dueling Proposers

    P1->>A: Prepare(N=1)
    P2->>A: Prepare(N=2)
    A-->>P1: Promise(거부, N=2가 더 큼)
    A-->>P2: Promise(수락, N=2)

    Note over P1: 번호가 추월당해 증가
    P1->>A: Prepare(N=3)
    A-->>P2: Promise(거부, N=3이 더 큼)
    A-->>P1: Promise(수락, N=3)

    Note over P2: 번호가 추월당해 증가
    P2->>A: Prepare(N=4)
    A-->>P1: Promise(거부, N=4가 더 큼)
    A-->>P2: Promise(수락, N=4)

    Note over P1,P2: ... 계속 반복되어 영원히 Phase 2에 진입하지 못함
```

**해결 방안**: Multi-Paxos로 안정적인 Leader 메커니즘을 도입합니다.

**무작위 백오프 알고리즘(Randomized Exponential Backoff)**:

여러 Proposer의 경쟁으로 라이브락이 발생하는 것을 막기 위해, 프로덕션 수준의 구현은 보통 무작위 백오프를 도입합니다.

Proposer의 Prepare 요청이 거부되었을 때(번호가 너무 작음):

1. 무작위 시간을 대기합니다: `base_delay * random(1, 2^attempt)`
2. 더 큰 제안 번호를 선택합니다(예: `n = n + k`, `k > 0`).
3. Prepare 단계를 재시도합니다.

파라미터 예시:

- `base_delay`: 10ms
- `attempt`: 재시도 횟수(1, 2, 3...)
- 최대 백오프 시간: `max(1s, base_delay * 2^10)`

이 메커니즘은 경쟁자들이 동시에 재시도하지 않도록 하여, 결국 어느 한 Proposer가 Phase 1을 성공적으로 마칠 수 있게 합니다.

**파티션 처리**: 네트워크 파티션이 발생하면 과반수 쪽은 계속 Leader를 선출하고 새 제안을 커밋할 수 있습니다. 소수파는 정족수(quorum)를 이루지 못하므로 파티션이 복구되기를 기다릴 수밖에 없습니다.

## Multi-Paxos 사상

### 핵심 아이디어

Basic Paxos 알고리즘은 단일 값에 대해서만 합의할 수 있으므로, 일련의 값에 합의하려면 Multi-Paxos 사상이 필요합니다.

Multi-Paxos의 핵심 최적화 아이디어는 **Leader 재사용**입니다. Basic Paxos로 안정적인 Proposer를 Leader로 뽑고, 이후의 제안은 이 Leader가 직접 시작하여 Phase 1의 Prepare/Promise 단계를 건너뜁니다.

### 최적화 메커니즘

#### 1. Leader 안정 선출

- Basic Paxos로 유일한 Proposer를 Leader로 선출합니다.
- Leader가 크래시하면 새로운 Basic Paxos 라운드로 새 Leader를 선출합니다.
- 여러 Proposer의 경쟁으로 인한 라이브락을 피합니다.

#### 2. Phase 1 건너뛰기

- Leader가 안정된 뒤 이후의 제안은 곧바로 Phase 2(Accept 단계)로 들어갑니다.
- 매번 Prepare/Promise를 실행할 필요가 없어 RPC 한 라운드가 줄어듭니다.
- **지연 최적화**: Basic Paxos는 제안마다 2-RTT(Prepare + Accept)가 필요하지만, Multi-Paxos의 이후 제안은 1-RTT(Accept만)면 되므로 **제안 커밋 지연이 50% 감소**합니다(2-RTT → 1-RTT).

**성능 최적화 비교도**:

```mermaid
flowchart LR
    subgraph Basic["Basic Paxos (첫 제안)"]
        direction TB
        C1[클라이언트 요청] --> P1[Phase 1: Prepare/Promise<br/>1-RTT]
        P1 --> P2[Phase 2: Accept/Accepted<br/>1-RTT]
        P2 --> D1[제안 선택됨<br/>총 지연: 2-RTT]
    end

    subgraph Multi["Multi-Paxos (Leader 안정 후)"]
        direction TB
        C2[클라이언트 요청] --> A[Phase 2: Accept/Accepted<br/>1-RTT<br/>Phase 1 건너뜀]
        A --> D2[제안 선택됨<br/>총 지연: 1-RTT]
    end

    style Basic fill:#FFF5F5,color:#333,stroke:#C44545,stroke-width:2px
    style Multi fill:#F0FFF4,color:#333,stroke:#4CA497,stroke-width:2px
    classDef phase fill:#F39C12,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef done fill:#4CA497,color:#FFFFFF,stroke:none,rx:10,ry:10

    class C1,C2 client
    class P1,P2,A phase
    class D1,D2 done
```

#### 3. 로그 번호

- 각 제안에 증가하는 **로그 인덱스(log index)**를 할당합니다.
- 전역 순서 보장: Leader는 순서대로 로그를 추가하고, Acceptor는 번호 순서대로 수락합니다.
- **공백**을 지원합니다: 어떤 위치의 제안은 Leader 교체로 인해 일시적으로 비어 있을 수 있으며, 이후 채울 수 있습니다.

#### 4. 로그 공백(gap)과 NOP 채우기

**문제 설명**: 새 Leader가 올라올 때 까다로운 상황을 만날 수 있습니다. 이전 Leader가 어떤 로그 위치에서 이미 합의를 이루었는데 새 Leader는 그 값을 모르는 경우입니다. 새 Leader가 그 위치에 새 값을 커밋하려 하면 이미 선택된 값을 덮어써서 일관성이 깨집니다.

**해결 방안: NOP(No-Operation) 로그**

Multi-Paxos는 NOP 로그를 도입하여 이 문제를 해결합니다.

1. **상황 감지**: 새 Leader는 Phase 1(Prepare) 단계에서 Acceptor가 반환한 수락된 값을 수집합니다.
2. **반드시 재사용**: 어떤 위치에 이미 선택된 값이 있음을 발견하면 새 Leader는 그 값을 **반드시** 재사용해야 하며 새 값을 제안해서는 안 됩니다.
3. **NOP 자리 채우기**: 공백 위치(수락된 값이 전혀 없음)에 대해서는 새 Leader가 특수한 값인 NOP(빈 연산)을 커밋할 수 있습니다.
4. **상태 머신 건너뛰기**: NOP 로그는 로그 위치를 차지하지만, 상태 머신이 리플레이할 때 건너뛰며 어떤 비즈니스 로직도 실행하지 않습니다.

**예시 흐름**:

```
이전 Leader 크래시 전:
Index 1: Value=A (chosen)
Index 2: Value=B (chosen)
Index 3: <공백> (미완료)

새 Leader 온라인 후:
Index 1: Value=A 재사용
Index 2: Value=B 재사용
Index 3: NOP 커밋 (공백을 채우며 비즈니스 로직은 실행하지 않음)
Index 4: Value=C 커밋 (정상 비즈니스 로그)
```

**공백과 수락된 값 복구 흐름**:

```mermaid
sequenceDiagram
    participant OldL as 이전 Leader
    participant A1 as Acceptor 1
    participant A2 as Acceptor 2
    participant NewL as 새 Leader
    participant SM as 상태 머신

    Note over OldL, A2: 이전 Leader 크래시 전
    OldL->>A1: Accept(ID=5, Value="X")
    OldL->>A2: Accept(ID=5, Value="X")
    A1-->>OldL: Accepted(ID=5)
    Note over OldL: 크래시! A2의 응답을 받지 못함<br/>Value="X"는 이미 A1이 수락함

    Note over NewL, A2: 새 Leader 온라인
    NewL->>A1: Prepare(ID=10, index=5)
    NewL->>A2: Prepare(ID=10, index=5)
    A1-->>NewL: Promise(수락한 값="X")
    A2-->>NewL: Promise(수락한 값=null)

    Note over NewL: A1이 "X"를 수락했음을 발견<br/>그 값을 반드시 재사용
    NewL->>A1: Accept(ID=10, index=5, Value="X")
    NewL->>A2: Accept(ID=10, index=5, Value="X")
    A1-->>NewL: Accepted(ID=10)
    A2-->>NewL: Accepted(ID=10)

    Note over NewL, SM: 커밋 및 리플레이
    NewL->>SM: Apply Value="X"
    Note over SM: 상태 머신이 "X"를 실행<br/>(공백/수락된 값이 안전하게 처리됨)
```

### Multi-Paxos 실행 흐름

1. **Leader 선출**: Basic Paxos로 Leader를 선출합니다.
2. **로그 복제**: Leader가 클라이언트 요청을 받아 로컬 로그에 추가하고 증가하는 인덱스를 할당합니다.
3. **직접 Accept**: Leader가 Acceptor에게 `Accept(index, value)`를 보냅니다(Prepare 건너뜀).
4. **응답 처리**: Acceptor가 번호 순서대로 로그를 수락하고 로컬에 기록합니다.
5. **커밋 확인**: 절반을 넘는 Acceptor가 어떤 위치의 로그를 수락하면 그 위치는 커밋될 수 있습니다.

### 장애 허용과 복구

- **Leader 크래시**: 새 Leader가 로그 비교를 통해 커밋된 위치를 찾아내고 커밋되지 않은 로그를 채웁니다.
- **네트워크 파티션**: 과반수 쪽은 계속 서비스하고 소수파는 복구를 기다립니다.
- **로그 공백**: 새 Leader는 이전 Leader가 커밋하지 못한 로그 위치를 채울 수 있습니다.

**새 Leader 복구 흐름도**:

```mermaid
flowchart TB
    subgraph Recovery["새 Leader 복구 흐름"]
        direction TB
        Start[새 Leader 온라인] --> Phase1[Phase 1 실행: Prepare<br/>수락된 값 수집]

        Phase1 --> Check{공백 위치가 있는가?}

        Check -->|예| NOP[NOP 로그 커밋<br/>공백 채우기]
        Check -->|아니오| Next[다음 항목 계속]

        NOP --> Next
        Next --> More{아직 처리할 것이 남았는가?}

        More -->|예| Phase1
        More -->|아니오| Done[복구 완료<br/>정상 서비스 시작]
    end

    style Recovery fill:#F5F7FA,color:#333,stroke:#005D7B,stroke-width:2px
    classDef step fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef decision fill:#3498DB,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef success fill:#4CA497,color:#FFFFFF,stroke:none,rx:10,ry:10

    class Start,Phase1,NOP,Next step
    class Check,More decision
    class Done success
```

⚠️ **주의**: Multi-Paxos는 하나의 사상일 뿐이며, 이 사상의 핵심은 여러 Basic Paxos 인스턴스로 일련의 값에 합의하는 것입니다. 즉 Basic Paxos가 Multi-Paxos 사상의 핵심이고, Multi-Paxos는 Basic Paxos를 여러 번 실행하는 것입니다.

Lamport가 제안한 Multi-Paxos 사상에는 코드 구현에 필요한 세부 사항(예: 리더를 어떻게 선출할지, 로그 공백을 어떻게 처리할지)이 빠져 있어서 이해하고 구현하기가 어렵습니다.

하지만 걱정할 필요는 없습니다. Multi-Paxos 사상에 기반한 합의 알고리즘을 직접 구현할 필요는 없고, 업계에는 이미 꽤 유명한 구현이 있습니다. 예를 들어 Raft 알고리즘은 Paxos의 엄밀한 변형은 아니지만 그 핵심 사상(Leader 선출, 로그 복제)을 차용하고 구현 세부 사항을 단순화하여 이해와 엔지니어링 구현이 더 쉬워졌으므로, 실제 프로젝트에서는 Raft 알고리즘을 우선 고려할 수 있습니다.

## Paxos vs Raft

2014년 이후 Raft 알고리즘은 뛰어난 이해 용이성 덕분에 업계의 새로운 총아가 되었습니다. Raft가 Paxos의 변형이 아니라는 점을 분명히 해야 하며, 둘은 근본적인 설계 철학에서 확실한 차이가 있습니다.

| **비교 항목**               | **Multi-Paxos**                                             | **Raft**                                                                    | **핵심 엔지니어링 영향**                                                        |
| --------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **로그 흐름과 제약**        | 순서 없는 커밋을 허용하며 **로그 공백**이 생길 수 있음.     | 순서대로 추가(Append-Only)를 강제하며 **로그 공백을 절대 허용하지 않음**.   | Raft는 구현이 간단하고 상태 머신 리플레이가 매우 매끄럽다. Paxos는 동시성 상한이 더 높지만 구현 난이도가 지수적으로 증가한다. |
| **Leader 선출과 권한**      | Leader는 성능 최적화 수단(Phase 1 생략)일 뿐 필수 역할이 아님. | **강한 Leader 모델**. 모든 데이터는 Leader를 기준으로 하며 로그는 Leader에서 Follower로만 흐름. | Raft는 "로그가 가장 완전한" 노드만 Leader로 당선되도록 제한하여 데이터 복구 로직을 단순화했다. |
| **라이브락 방어**           | 무작위 백오프나 외부 리더 선출 알고리즘을 별도로 도입해야 함. | 프로토콜에 무작위 타임아웃(Randomized Timeout) 기반 리더 선출 방어 메커니즘이 내장됨. | Raft의 즉시 사용성(Out-of-the-box)이 Paxos보다 훨씬 높다.                      |
| **업계 적용 대표 사례**     | Apache ZooKeeper (ZAB 기반, Multi-Paxos 유사), Google Spanner | etcd, HashiCorp Consul, TiKV                                                | 현대 마이크로서비스 인프라는 Raft를 선택하는 경향이 있다.                       |

## 실제 활용

Paxos 알고리즘 또는 그 변형을 기반으로 하는 시스템은 다음과 같습니다.

- **Google Chubby**: Paxos 기반으로 구현된 분산 락 서비스
- **Apache ZooKeeper 3.8+**: ZAB 프로토콜 기반(Multi-Paxos 유사, 쓰기는 Leader 브로드캐스트를 거치며 FIFO 순서를 지원)
- **etcd 3.5+**: Raft 알고리즘 기반(강한 일관성 합의, 동적 멤버 변경과 경량 트랜잭션 Txn 지원)
- **HashiCorp Consul**: Raft 알고리즘 기반(서비스 디스커버리와 설정 관리)

이런 시스템은 분산 코디네이션, 설정 관리, 서비스 디스커버리 등의 분야에서 핵심적인 역할을 합니다.

> **버전 설명**: 위 시스템들은 버전이 진화하면서 프로토콜이 최적화됩니다(예: etcd 3.4의 Lease Keep-Alive 최적화 도입, ZooKeeper 3.5의 동적 재구성 도입). 프로덕션 배포 전에 해당 버전의 Release Notes를 확인하는 것이 좋습니다.

## 프로덕션 적용 제안

### 관측 가능성 지표(Observability Checklist)

| 분류       | 핵심 지표                   | 알림 임계값 제안        | 설명                               |
| ---------- | --------------------------- | ----------------------- | ---------------------------------- |
| **지연**   | 제안 커밋 지연 (p99)        | > 100ms                 | 클라이언트 요청부터 과반수 확인 수신까지 |
| **처리량** | 제안 처리 속도              | < 예상 QPS의 50%        | 네트워크 파티션이나 노드 장애 가능성 |
| **리더 선출** | Leader 전환 횟수         | > 3회/시간              | 리더가 자주 바뀌면 클러스터가 불안정하다는 신호 |
| **공백**   | 커밋되지 않은 로그 위치 수  | > 100                   | 공백이 너무 많으면 상태 머신 리플레이에 영향 |
| **스플릿 브레인** | 다중 Leader 경쟁 이벤트 | = 0                     | 절대 발생해서는 안 됨              |

### 카오스 엔지니어링 제안

| 테스트 시나리오   | 검증 목표                              | 추천 도구                |
| ----------------- | -------------------------------------- | ------------------------ |
| **Leader 크래시** | 빠른 리더 선출과 데이터 무손실 검증    | Chaos Mesh, Chaos Monkey |
| **네트워크 파티션** | 과반수 계속 서비스, 소수파 대기 검증 | Toxiproxy                |
| **네트워크 지터** | 무작위 백오프 메커니즘이 라이브락을 피하는지 검증 | tc (netem)       |
| **시계 드리프트** | 제안 번호의 유일성이 영향받지 않는지 검증 | --                   |

### 흔한 안티 패턴(Anti-Patterns)

1. **공백 처리 무시**: 상태 머신 리플레이 중 공백 위치를 만나 그냥 건너뛰면 클라이언트 요청이 유실될 수 있습니다.
2. **고정된 제안 번호**: 타임스탬프나 노드 ID를 제안 번호로 쓰면 전역 증가를 보장할 수 없습니다.
3. **타임아웃 메커니즘 없음**: Prepare/Accept 요청이 무한정 대기하여 시스템이 멈춥니다.
4. **수락된 값 무시**: 새 Leader가 자신의 값을 강제로 커밋하여 일관성을 깨뜨립니다.

## 정리

- Paxos 알고리즘은 Lamport가 1990년에 제안한 분산 합의 알고리즘이며, 강한 일관성 합의의 이론적 기반입니다.
- Basic Paxos는 두 단계(Prepare/Promise, Accept/Accepted)를 거쳐 단일 값에 합의합니다.
- Multi-Paxos는 Leader 재사용과 Phase 1 건너뛰기 최적화를 통해 일련의 값에 대한 합의를 구현합니다(제안 지연이 2-RTT에서 1-RTT로 감소).
- Raft 알고리즘은 Multi-Paxos 사상을 차용하되 구현 세부 사항을 다시 설계하여(강한 Leader 모델, 로그 공백 금지) 이해와 엔지니어링 구현이 더 쉽습니다.
- 실제 프로젝트에서는 Raft, etcd, ZooKeeper 등 이미 완성도 높은 구현을 우선 선택하는 것을 권장합니다.

## 참고

- [《Paxos Made Simple》](http://lamport.azurewebsites.net/pubs/paxos-simple.pdf) - Lamport, 2001
- [《The Part-Time Parliament》](http://lamport.azurewebsites.net/pubs/lamport-paxos.pdf) - Lamport, 1998
- [《In Search of an Understandable Consensus Algorithm》](https://raft.github.io/raft.pdf) - Ongaro & Ousterhout, 2014 (Raft 논문)
- <https://zh.wikipedia.org/wiki/Paxos>
- 분산 시스템의 일관성과 합의 알고리즘(중국어 글): <http://www.xuyasong.com/?p=1970>
