---
title: "컨시스턴트 해싱 알고리즘 상세 해설: 해시 링, 가상 노드, 데이터 쏠림, 분산 캐시 활용"
category: 분산
description: 컨시스턴트 해싱(Consistent Hashing) 알고리즘을 상세히 설명합니다. 해시 링, 노드 확장/축소, 가상 노드, 데이터 쏠림, 로드 밸런싱 원리와 함께 Redis, Memcached, 분산 캐시, 샤딩(DB/테이블 분할)에서의 대표적인 활용을 다룹니다.
tag:
  - 분산 프로토콜과 알고리즘
  - 해시 알고리즘
head:
  - - meta
    - name: keywords
      content: 컨시스턴트 해싱,Consistent Hashing,해시 링,가상 노드,데이터 쏠림,분산 캐시,Redis,Memcached,로드 밸런싱,분산 알고리즘
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/protocol/consistent-hashing.md

시작하기 전에 흔한 시나리오 두 가지를 먼저 살펴보겠습니다.

1. **로드 밸런싱**: 접속자가 너무 많아서 웹사이트에 서버를 여러 대 배포해 같은 서비스를 함께 제공하지만, 각 서버에 저장된 데이터는 서로 다릅니다. 요청이 올바르게 응답되려면 같은 파라미터(key)를 가진 요청(예: 같은 IP의 요청, 같은 사용자의 요청)은 같은 서버로 보내 처리해야 합니다.
2. **분산 캐시**: 캐시 데이터 양이 너무 커서 캐시 서버를 여러 대 배포해 캐시 서비스를 함께 제공합니다. 캐시 데이터는 이 캐시 서버들에 최대한 균등하게 분산되어야 하고, key로 해당하는 캐시 서버를 찾을 수 있어야 합니다.

이 두 시나리오의 본질은 모두 **key에서 서버/노드로 가는 안정적인 매핑 관계**를 만들어야 한다는 것입니다.

프로토콜 주제에서 컨시스턴트 해싱이 해결하는 것은 **데이터나 요청을 노드에 어떻게 분배하는가**이며, 여러 복제본이 어떻게 합의에 도달하는가의 문제가 아닙니다. 상태 전파는 [Gossip 프로토콜 상세 해설](distributed-system--protocol--gossip-protocol.md)을, 쓰기 순서와 과반수 커밋은 [Raft 알고리즘 상세 해설](distributed-system--protocol--raft-algorithm.md)을 참고하세요.

이 목표를 달성하려면 가장 먼저 어떤 방안이 떠오르나요?

## 일반 해시 알고리즘

**"해시 + 모듈러"**라는 고전적인 조합이 금방 떠오를 것입니다. 해시 함수로 key의 해시 값을 계산하고, 이를 서버 수로 나눈 나머지를 구해 key를 고정된 서버에 매핑합니다.

공식도 간단합니다.

```java
node_number = hash(key) % N
```

- `hash(key)`: 해시 함수(성능이 좋은 비암호화 해시 함수, 예를 들어 SipHash, MurMurHash3, CRC32, DJB 사용을 권장)로 고유 키를 해시합니다.
- `% N`: 해시 값에 모듈러 연산을 적용해 해시 값을 0에서 N-1 사이의 값으로 매핑합니다. N은 노드 수/서버 수입니다.

![해시 모듈러](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/consistent-hashing/hashqumo.png)

하지만 전통적인 해시 모듈러 알고리즘에는 비교적 큰 결함이 있습니다. **머신/노드가 동적으로 줄어드는 경우(예: 어떤 머신이 다운)나 늘어나는 경우(예: 머신이 한 대 더 추가)를 잘 해결하지 못한다는 점입니다.**

서버의 초기 수가 4대(N = 4)인데 그중 한 대가 다운되면 N은 3이 됩니다. 이때 같은 key에 대해 `hash(key) % 3`의 결과는 `hash(key) % 4`와 완전히 달라질 가능성이 높습니다.

![해시 모듈러 - Node2 제거](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/consistent-hashing/hashqumo-remove-node2.png)

이는 거의 모든 데이터 매핑 관계가 어긋난다는 뜻입니다. 분산 캐시 시나리오에서는 **대규모 캐시 무효화와 캐시 관통(Cache Penetration)**이 발생하고, 순식간에 모든 부하가 백엔드 데이터베이스로 쏠려 시스템 눈사태로 이어집니다.

추정에 따르면 노드 수가 N에서 N-1로 바뀔 때 평균적으로 (N-1)/N 비율의 데이터를 이동해야 하며, 이 비율은 **100%에 수렴합니다**. 이런 "하나를 건드리면 전체가 흔들리는" 효과는 프로덕션 환경에서 전혀 받아들일 수 없습니다.

이 문제를 더 잘 해결하기 위해 컨시스턴트 해싱 알고리즘이 탄생했습니다.

## 컨시스턴트 해싱 알고리즘

컨시스턴트 해싱 알고리즘은 1997년 매사추세츠 공과대학에서 제안되었으며(논문 PDF 온라인 열람 주소: <https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf>), 서버를 제거하거나 추가할 때 이미 존재하는 서비스 요청과 요청 처리 서버 사이의 매핑 관계를 최대한 적게 바꿀 수 있는 특수한 해시 알고리즘입니다. 컨시스턴트 해싱은 전통적인 해시 알고리즘이 분산 [해시 테이블](https://baike.baidu.com/item/哈希表/5981869)(Distributed Hash Table, DHT)에서 겪던 동적 확장/축소 등의 문제를 해결했습니다.

컨시스턴트 해싱 알고리즘의 기본 원리도 간단하며, 핵심은 **해시 링**의 도입에 있습니다.

### 해시 링

컨시스턴트 해싱 알고리즘은 해시 공간을 원형 구조로 구성하고, 데이터와 노드를 모두 이 링에 매핑한 다음 시계 방향 규칙으로 데이터나 요청이 어느 노드에 할당될지 결정합니다. 보통 해시 링의 시작점은 0, 끝점은 2^32 - 1이며 시작점과 끝점이 이어져 있으므로, 이 링의 정수 분포 범위는 **[0, 2^32-1]**입니다.

전통적인 해시 알고리즘은 서버 수로 모듈러를 하지만, 컨시스턴트 해싱 알고리즘은 해시 링의 범위로 모듈러를 합니다. 고정값이며 보통 2^32입니다.

```java
node_number = hash(key) % 2^32
```

서버/노드는 어떻게 해시 링에 매핑할까요? 마찬가지로 해시 모듈러입니다. 예를 들어 일반적으로 서버의 IP나 호스트 이름을 해시한 다음 모듈러를 합니다.

```java
hash(서버ip) % 2^32
```

아래 그림과 같습니다.

![해시 링](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/consistent-hashing/consistent-hashing-circle.png)

데이터와 노드를 모두 해시 링에 매핑하면, 링 위의 각 노드는 하나의 구간을 담당합니다. 위 그림에서 각 노드가 담당하는 데이터는 다음과 같습니다.

- **Node1:** Node4에서 Node1 사이의 영역을 담당합니다(value6 포함).
- **Node2:** Node1에서 Node2 사이의 영역을 담당합니다(value1, value2 포함).
- **Node3:** Node2에서 Node3 사이의 영역을 담당합니다(value3 포함).
- **Node4:** Node3에서 Node4 사이의 영역을 담당합니다(value4, value5 포함).

### 노드 제거/추가

노드를 추가하거나 제거할 때 해시 링을 도입하면 영향 범위가 너무 커지는 것을 피하고 이동해야 하는 데이터를 줄일 수 있습니다.

앞에서 본 해시 링 그림을 다시 예로 들어, Node2가 제거된다면 Node3이 Node2의 데이터를 담당해야 하므로 Node2의 데이터를 Node3으로 바로 이동하면 되고, 다른 노드는 영향을 받지 않습니다.

![노드 제거](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/consistent-hashing/consistent-hashing-circle-remove-node2.png)

마찬가지로 Node1과 Node2 사이에 새 노드 Node5를 추가하면, 원래 Node2가 담당하던 데이터의 일부(즉 해시 값이 Node1과 Node5 사이에 떨어지는 데이터, 그림의 value1 등)는 이제 Node5가 담당합니다. 이 부분의 데이터만 Node2에서 Node5로 이동하면 되며, 역시 인접한 노드에만 영향을 주므로 영향 범위가 매우 작습니다.

![노드 추가](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/consistent-hashing/consistent-hashing-circle-add-node5.png)

### 데이터 쏠림 문제

이상적으로는 노드가 링 위에 균등하게 분포합니다. 하지만 현실은 그렇지 않을 수 있으며, 특히 노드 수가 적을 때 그렇습니다. 노드가 서로 가까운 영역에 매핑될 수 있고, 그러면 대부분의 데이터를 그중 한 노드가 담당하게 됩니다.

![데이터 쏠림](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/consistent-hashing/consistent-hashing-circle-unbalance.png)

위 그림에서 각 노드가 담당하는 데이터는 다음과 같습니다.

- **Node1:** Node4에서 Node1 사이의 영역을 담당합니다(value6 포함).
- **Node2:** Node1에서 Node2 사이의 영역을 담당합니다(value1 포함).
- **Node3:** Node2에서 Node3 사이의 영역을 담당합니다(value2, value3, value4, value5 포함).
- **Node4:** Node3에서 Node4 사이의 영역을 담당합니다.

데이터 쏠림 문제 외에도 한 가지 잠재적인 위험이 있습니다. 노드를 추가하거나 삭제할 때 데이터 분배가 불균형해진다는 점입니다. 예를 들어 Node3이 제거되면 Node3이 담당하던 모든 데이터를 Node4가 넘겨받고, 이후 모든 요청이 Node4로 몰립니다. Node4 서버의 처리 능력이 낮다면 그대로 뻗어 버릴 수도 있습니다. 이상적으로는 더 많은 노드가 부하를 나눠 가져야 합니다.

이 문제들을 어떻게 해결할까요? 답은 **가상 노드**를 도입하는 것입니다.

### 가상 노드

가상 노드란 실제 물리 노드의 분신 노드 몇 개를 해시 링 위에 가상으로 만드는 것입니다. 데이터가 분신 노드에 떨어지면 실제로는 실제 물리 노드에 떨어진 것이며, 가상 노드를 해시 링의 여러 부분에 고르게 흩어 놓습니다.

아래 그림과 같이 Node1, Node2, Node3, Node4 이 4개 노드는 각각 3개의 가상 노드에 대응합니다(아래 그림은 설명을 위한 것일 뿐이며, 실제로는 노드 분포가 이렇게 규칙적이지 않습니다).

![가상 노드](https://oss.javaguide.cn/github/javaguide/distributed-system/protocol/consistent-hashing/consistent-hashing-circle-virtual-node.png)

위 그림에서 각 노드가 최종적으로 담당하는 데이터는 다음과 같습니다.

- **Node1**: value4
- **Node2**: value1, value3
- **Node3**: value5
- **Node4**: value2, value6

**가상 노드를 도입했을 때의 이점은 매우 큽니다.**

1. **데이터 균형:** 가상 노드가 많을수록 링 위의 "서버 점"이 더 촘촘해지고 데이터 분포도 자연스럽게 더 균등해져, 데이터 쏠림 문제를 근본적으로 해결합니다. 보통 실제 노드 하나당 가상 노드 수는 100~200개이며, 예를 들어 Nginx는 가중치 하나당 160개의 가상 노드를 할당합니다. 여기서 가중치는 서버를 구분하기 위한 것으로, 처리 능력이 더 강한 서버일수록 가중치가 높고, 그에 따라 대응하는 가상 노드가 많아져 선택될 확률이 커집니다.
2. **장애 허용성 강화:** 이것이 가상 노드의 가장 절묘한 점입니다. 물리 노드 하나가 다운되면 링 위의 여러 가상 노드가 동시에 내려가는 것과 같습니다. 이 가상 노드들이 원래 담당하던 데이터와 트래픽은 링 위의 **서로 다른 여러** 물리 노드에 **자연스럽고 고르게 분산**되어 인계되며, 특정 이웃 노드 하나에 부하가 집중되지 않습니다. 이는 시스템의 안정성과 장애 허용 능력을 크게 높여 줍니다.

## 참고

- Nginx 로드 밸런싱 알고리즘 심층 분석(중국어 글): <https://www.taohui.tech/2021/02/08/nginx/%E6%B7%B1%E5%85%A5%E5%89%96%E6%9E%90Nginx%E8%B4%9F%E8%BD%BD%E5%9D%87%E8%A1%A1%E7%AE%97%E6%B3%95/>
- 소스 코드를 읽으며 배우는 아키텍처 시리즈: 컨시스턴트 해싱(중국어 글): <https://zhaoyang.me/posts/consistent-hash-algorithm/>
- 컨시스턴트 Hash 알고리즘 원리 정리(중국어 글): <https://mp.weixin.qq.com/s/WTz1KA9kOGrqFVTtALJzjQ>
