---
title: "유니온 파인드 면접 질문 정리: 경로 압축, 연결성과 Java 템플릿"
description: 유니온 파인드 면접 질문 정리. Union Find, find, union, 경로 압축, 크기 기준 합치기, 연결성, 사이클 판별, 지역(Province) 수, LeetCode 단골 문제를 설명합니다.
category: 컴퓨터 기초
tag:
  - 자료구조
head:
  - - meta
    - name: keywords
      content: 유니온 파인드,Union Find,경로 압축,크기 기준 합치기,연결성,그래프 알고리즘,사이클 판별,지역 수,Java 유니온 파인드,LeetCode
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/data-structure/union-find.md

유니온 파인드는 "그룹화"와 "연결성" 문제를 전문적으로 해결합니다. 두 원소가 같은 그룹에 속하는가? 두 집합을 합친 뒤 연결 요소는 몇 개가 남는가? 그래프에 간선 하나를 추가하면 사이클이 생기는가? 이런 문제는 모두 유니온 파인드로 처리할 수 있습니다.

면접에서 코드 자체는 길지 않지만, `find`를 잘못 작성하면 복잡도에 직접 영향을 줍니다.

이 글의 내용 개요:

1. 유니온 파인드란 무엇인가?
2. 유니온 파인드는 배열로 집합을 어떻게 표현하는가?
3. `find`, `union`, `connected`는 각각 무엇을 하는가?
4. 경로 압축과 크기 기준 합치기는 왜 속도를 높여 주는가?
5. 유니온 파인드는 어떤 연결성 문제에 적합한가?

![유니온 파인드가 부모 노드 포인터로 연결 요소를 표현하는 포레스트 구조](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/union-find.png)

## 유니온 파인드란 무엇인가?

유니온 파인드(Disjoint Set Union, DSU, Union Find라고도 함)는 서로소인 집합들의 모음을 관리합니다. 다음 두 종류의 질문에 가장 강합니다.

1. **조회**: 두 원소가 지금 같은 집합에 속해 있는가?
2. **합치기**: 두 원소가 속한 집합을 하나의 집합으로 합친다.

유니온 파인드는 집합 내부의 전체 구조에는 관심이 없고, 두 점 사이에 구체적으로 어떤 간선을 지나는지도 신경 쓰지 않습니다. 예를 들어 소셜 관계에서 유니온 파인드는 A와 B가 같은 관계망에 속하는지를 빠르게 알려 줄 수 있지만, A에서 B까지의 최단 경로가 무엇인지는 알려 주지 않습니다.

이 점이 유니온 파인드와 BFS/DFS의 차이입니다. BFS/DFS는 매번 그래프를 따라 그 자리에서 탐색하는 것에 가깝고, 유니온 파인드는 합치는 과정에서 연결 관계를 미리 유지해 두었다가 이후 조회에서 두 원소의 대표 노드가 같은지만 확인합니다.

## 유니온 파인드는 집합을 어떻게 표현하는가?

유니온 파인드는 보통 `parent` 배열로 여러 트리로 이루어진 포레스트를 표현합니다.

- `parent[x]`는 원소 `x`의 부모 노드를 나타냅니다.
- `parent[x] == x`이면 `x`는 해당 집합의 루트 노드입니다.
- 하나의 집합은 루트 노드를 대표로 삼기만 하면 됩니다.

초기화할 때는 모든 원소가 각각 하나의 집합이므로 모든 원소의 부모 노드가 자기 자신입니다.

```text
parent[0] = 0
parent[1] = 1
parent[2] = 2
...
```

`union(0, 1)`을 실행하면 `1`의 루트 노드를 `0`의 루트 노드 아래에 붙일 수 있습니다. 이때 `0`과 `1`은 같은 집합에 속합니다. 이어서 `union(1, 2)`를 실행하면 전달된 것은 `1`과 `2`이지만 실제로 합쳐지는 것은 `1`의 루트 노드와 `2`의 루트 노드입니다.

따라서 유니온 파인드에서 핵심은 "현재 노드의 부모가 누구인가"가 아니라 "부모 노드를 따라 끝까지 올라갔을 때 최종 루트 노드가 누구인가"입니다. `find(x)`가 바로 이 일을 합니다.

## 세 가지 핵심 연산

유니온 파인드의 흔한 연산은 세 가지로 요약할 수 있습니다.

| 연산              | 역할                                                    |
| ----------------- | ------------------------------------------------------- |
| `find(x)`         | `x`가 속한 집합의 대표 노드, 즉 루트 노드를 찾음        |
| `union(a, b)`     | `a`와 `b`가 속한 두 집합을 합침                         |
| `connected(a, b)` | `a`와 `b`의 대표 노드가 같은지 판단                     |

두 원소의 루트 노드가 같다면 이미 같은 집합에 속해 있다는 뜻입니다. 루트 노드가 다르면 `union`은 한쪽 루트 노드를 다른 쪽 루트 노드 아래에 붙입니다.

## 면접 핵심 포인트

- `find`와 `union`을 작성할 수 있어야 합니다.
- 경로 압축의 역할을 설명할 수 있어야 합니다.
- 유니온 파인드로 연결 요소를 셀 수 있어야 합니다.
- 그래프의 사이클 판별, 친구 관계망, 지역(Province) 수, 등식 관계를 처리할 수 있어야 합니다.
- 유니온 파인드는 동적인 합치기에 적합하고 빈번한 삭제에는 적합하지 않다는 점을 설명할 수 있어야 합니다.

## Quick Find에서 Quick Union까지

유니온 파인드를 이해할 때는 먼저 두 가지 극단적인 버전을 살펴보면 좋습니다.

- **Quick Find**: 배열에 각 원소가 속한 집합 번호를 직접 저장합니다. 두 원소가 같은 그룹인지 조회하는 것은 매우 빠르지만, 두 집합을 합칠 때는 배열 전체를 스캔하며 집합 번호를 수정해야 합니다.
- **Quick Union**: 배열에 부모 노드를 저장하고, 루트 노드로 집합을 대표합니다. 합칠 때는 루트 노드 하나의 부모 포인터만 바꾸면 되지만, 트리가 높으면 `find`가 느려집니다.

면접과 문제 풀이에서 자주 쓰는 것은 Quick Union의 최적화 버전인 **경로 압축 + 크기/랭크 기준 합치기**입니다.

- **경로 압축**: `find(x)`를 할 때마다 지나온 노드들을 루트 노드 아래에 직접 붙여, 이후 해당 노드를 다시 조회할 때 더 빠르게 만듭니다.
- **크기 기준 합치기**: 두 집합을 합칠 때 작은 트리를 큰 트리 아래에 붙여 트리가 너무 높아지는 것을 최대한 피합니다.

이 두 최적화를 함께 쓰면 유니온 파인드의 여러 번의 연산을 상수 시간에 매우 가깝게 줄일 수 있습니다.

## 기본 템플릿

```java
class UnionFind {
    private final int[] parent;
    private final int[] size;
    private int count;

    UnionFind(int n) {
        parent = new int[n];
        size = new int[n];
        count = n;
        for (int i = 0; i < n; i++) {
            parent[i] = i;
            size[i] = 1;
        }
    }

    int find(int x) {
        if (parent[x] != x) {
            parent[x] = find(parent[x]);
        }
        return parent[x];
    }

    boolean union(int a, int b) {
        int rootA = find(a);
        int rootB = find(b);
        if (rootA == rootB) {
            return false;
        }
        if (size[rootA] < size[rootB]) {
            parent[rootA] = rootB;
            size[rootB] += size[rootA];
        } else {
            parent[rootB] = rootA;
            size[rootA] += size[rootB];
        }
        count--;
        return true;
    }

    boolean connected(int a, int b) {
        return find(a) == find(b);
    }

    int count() {
        return count;
    }
}
```

`parent[x]`는 `x`의 부모 노드를 나타냅니다. 루트 노드의 부모 노드는 자기 자신입니다. 경로 압축은 탐색 경로 위의 노드를 루트 노드 아래에 직접 붙여 이후 조회를 더 빠르게 합니다.

이 템플릿에서 따로 살펴볼 만한 세부 사항이 두 가지 있습니다.

1. `find()`의 `parent[x] = find(parent[x])`가 경로 압축입니다. 재귀가 루트 노드를 반환하면 그 김에 `x`를 루트 노드에 바로 연결합니다.
2. `union()`에서 `size`로 누가 누구 아래에 붙을지 결정하는 것이 크기 기준 합치기입니다. 이렇게 하면 트리 높이의 증가를 줄일 수 있습니다.

`count`는 현재 연결 요소가 몇 개 남았는지를 나타냅니다. `union()`이 원래 연결되지 않았던 두 집합을 실제로 합쳤을 때만 `count`를 1 줄입니다. 두 원소가 원래부터 연결되어 있었다면 중복해서 줄이면 안 됩니다.

## 복잡도

경로 압축과 크기 기준 합치기를 사용하면 유니온 파인드의 단일 연산 분할 상환(amortized) 복잡도는 `O(α(n))`입니다. 여기서 `α(n)`은 역 아커만 함수이며 증가 속도가 극도로 느립니다. 실제 면접에서는 보통 "거의 상수 시간"이라고 말하면 충분합니다.

공간 복잡도는 `O(n)`이며, 주로 `parent`와 `size` 배열에서 발생합니다.

## 대표적인 시나리오

| 시나리오                   | 처리 방식                                              |
| -------------------------- | ------------------------------------------------------ |
| 두 노드의 연결 여부 판단   | `find(a)`와 `find(b)`를 비교                           |
| 두 집합 합치기             | `union(a, b)`                                          |
| 연결 요소 개수 세기        | `n`으로 초기화하고 합치기에 성공할 때마다 1 감소       |
| 무방향 그래프의 사이클 판별 | 간선의 양 끝이 이미 연결되어 있다면 그 간선을 추가할 때 사이클이 생김 |
| 등식 방정식                | 먼저 같음 관계를 합친 뒤, 다름 관계가 충돌하는지 검사  |

유니온 파인드는 "관계가 계속 합쳐지고, 같은 그룹인지 조회하는" 문제에 특히 적합합니다. 예를 들면 지역(Province) 수, 중복 연결(Redundant Connection), 계정 병합, 최소 신장 트리의 Kruskal 알고리즘 등이 있습니다.

다만 유니온 파인드는 관계 삭제를 잘 처리하지 못합니다. 두 집합이 한번 합쳐지고 나면, 내부의 어떤 간선들이 이 집합들을 연결했는지에 대한 정보가 보통 이미 압축되어 사라지기 때문입니다. 간선 하나를 삭제한 뒤에 집합이 여전히 연결되어 있는지는 `parent` 배열을 단순히 수정하는 것으로는 알 수 없습니다.

## 흔한 실수

- `find`에서는 부모 노드가 아니라 루트 노드를 반환해야 합니다.
- 경로 압축에서 재귀 반환값을 빠뜨리면 안 됩니다.
- `union`에서 두 집합이 원래 연결되어 있지 않았을 때만 연결 요소 수를 1 줄입니다.
- 유니온 파인드는 합치기에 적합하고 관계 삭제에는 약합니다.
- 2차원 격자 문제에서는 `(i, j)`를 `i * cols + j`처럼 1차원 번호로 매핑해야 합니다.

## 추천 연습 문제

- [547. 지역(Province)의 개수](https://leetcode.cn/problems/number-of-provinces/)
- [684. 중복 연결](https://leetcode.cn/problems/redundant-connection/)
- [990. 등식 방정식의 만족 가능성](https://leetcode.cn/problems/satisfiability-of-equality-equations/)
- [1319. 네트워크 연결을 위한 작업 횟수](https://leetcode.cn/problems/number-of-operations-to-make-network-connected/)
- [200. 섬의 개수](https://leetcode.cn/problems/number-of-islands/)

## 참고 자료

- [Algorithms, 4th Edition：Union-Find](https://algs4.cs.princeton.edu/15uf/)
- [Algorithms, 4th Edition：WeightedQuickUnionPathCompressionUF](https://algs4.cs.princeton.edu/15uf/WeightedQuickUnionPathCompressionUF.java.html)
- [CP-Algorithms：Disjoint Set Union](https://cp-algorithms.com/data_structures/disjoint_set_union.html)
