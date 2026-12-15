---
title: 그래프 상세 설명 (DFS, BFS, 최단 경로)
description: 그래프의 기본 개념과 대표적인 표현 방식을 소개하고, DFS/BFS 등 핵심 알고리즘과 활용 시나리오를 다루어 그래프 이론 입문에 필요한 지식을 익힙니다.
category: 컴퓨터 기초
tag:
  - 데이터 구조
head:
  - - meta
    - name: keywords
      content: 그래프,인접 리스트,인접 행렬,DFS,BFS,차수,방향 그래프,무방향 그래프,연결성
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/data-structure/graph.md

# 그래프

그래프는 비교적 복잡한 비선형 구조입니다. **왜 복잡하다고 할까요?**

앞의 내용을 통해 다음을 알고 있습니다.

- 선형 데이터 구조의 요소는 유일한 선형 관계를 가지며, 각 요소(첫 번째와 마지막 요소 제외)는 직접 선행자(predecessor) 하나와 직접 후속자(successor) 하나만 가집니다.
- 트리 데이터 구조의 요소들 사이에는 뚜렷한 계층 관계가 있습니다.

하지만 그래프 구조의 요소들 사이의 관계는 임의적입니다.

**그래프란 무엇일까요?** 간단히 말해 그래프는 공집합이 아닌 유한한 정점(vertex)의 집합과 정점 사이의 간선(edge)으로 이루어진 집합입니다. 보통 **G(V,E)**로 표현하며, G는 그래프, V는 정점의 집합, E는 간선의 집합을 나타냅니다.

아래 그림이 바로 그래프라는 데이터 구조이며, 방향 그래프입니다.

![방향 그래프](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/directed-graph.png)

일상생활에는 그래프의 예가 많습니다! 예를 들어 소셜 앱에서의 친구 관계를 그래프로 표현할 수 있습니다.

## 그래프의 기본 개념

### 정점

그래프 안의 데이터 요소를 정점이라고 하며, 그래프에는 정점이 최소 하나 있어야 합니다(공집합이 아닌 유한 집합).

친구 관계 그래프에서는 각 사용자가 하나의 정점입니다.

### 간선

정점 사이의 관계는 간선으로 나타냅니다.

친구 관계 그래프에서는 두 사용자가 친구라면 둘 사이에 간선이 하나 존재합니다.

### 차수

차수(degree)는 한 정점이 가진 간선의 수를 뜻합니다. 방향 그래프에서는 출력 차수(out-degree)와 입력 차수(in-degree)로 나뉩니다. 출력 차수는 해당 정점에서 나가는 간선의 수이고, 입력 차수는 해당 정점으로 들어오는 간선의 수입니다.

친구 관계 그래프에서 차수는 어떤 사람의 친구 수를 나타냅니다.

### 무방향 그래프와 방향 그래프

간선은 정점 사이의 관계를 나타냅니다. 어떤 관계는 양방향입니다. 예를 들어 동급생 관계에서 A가 B의 동급생이면 B도 반드시 A의 동급생입니다. 이럴 때 A와 B의 관계를 표현할 때는 방향을 신경 쓸 필요가 없으므로 화살표 없는 간선으로 나타내며, 이런 그래프가 무방향 그래프입니다.

어떤 관계는 방향이 있습니다. 예를 들어 부자 관계, 사제 관계, 웨이보(Weibo)의 팔로우 관계가 그렇습니다. A가 B의 아버지라면 B는 결코 A의 아버지가 아니고, A가 B를 팔로우해도 B가 A를 팔로우한다는 보장은 없습니다. 이런 경우에는 화살표가 있는 간선으로 둘의 관계를 표현하며, 이런 그래프가 방향 그래프입니다.

### 비가중 그래프와 가중 그래프

어떤 관계에서 관계의 유무만 중요하고 관계의 강도는 중요하지 않다면 비가중 그래프로 둘의 관계를 표현할 수 있습니다.

관계의 유무뿐 아니라 강도도 중요하다면, 예를 들어 지도상의 두 도시 사이의 관계를 나타내려면 거리가 필요하므로 가중 그래프로 표현합니다. 가중 그래프에서 각 간선은 수치 하나로 가중치를 나타내며, 이 가중치가 관계의 강도를 의미합니다.

아래 그림은 가중 방향 그래프입니다.

![가중 방향 그래프](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/weighted-directed-graph.png)

## 그래프의 저장

### 인접 행렬 저장

인접 행렬은 그래프를 2차원 행렬로 저장하는 방식으로, 비교적 직관적인 표현 방법입니다.

i번째 정점과 j번째 정점 사이에 관계가 있고 관계의 가중치가 n이면 `A[i][j]=n`입니다.

무방향 그래프에서는 관계의 유무만 중요하므로, 정점 i와 정점 j에 관계가 있으면 `A[i][j]`=1, 관계가 없으면 `A[i][j]`=0입니다. 아래 그림과 같습니다.

![무방향 그래프의 인접 행렬 저장](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/adjacency-matrix-representation-of-undirected-graph.png)

주목할 점은, **무방향 그래프의 인접 행렬은 대칭 행렬이라는 것입니다. 무방향 그래프에서 정점 i와 정점 j에 관계가 있으면 정점 j와 정점 i에도 반드시 관계가 있기 때문입니다.**

![방향 그래프의 인접 행렬 저장](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/adjacency-matrix-representation-of-directed-graph.png)

인접 행렬 저장 방식의 장점은 단순하고 직관적이라는 것(2차원 배열 하나만 쓰면 됨)과, 두 정점 사이의 관계를 가져올 때 매우 효율적이라는 것(지정한 위치의 배열 요소 값을 바로 가져오면 됨)입니다. 하지만 이 저장 방식의 단점도 분명합니다. 공간이 많이 낭비된다는 것입니다.

### 인접 리스트 저장

위의 인접 행렬이 메모리 공간을 낭비하는 문제를 해결하기 위해 그래프의 또 다른 저장 방법인 **인접 리스트**가 등장했습니다.

인접 리스트는 연결 리스트를 사용해 어떤 정점의 모든 후속 인접 정점을 저장합니다. 그래프의 각 정점 Vi에 대해 Vi에 인접한 모든 정점 Vj를 하나의 단일 연결 리스트로 연결하며, 이 단일 연결 리스트를 정점 Vi의 **인접 리스트**라고 합니다. 아래 그림과 같습니다.

![무방향 그래프의 인접 리스트 저장](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/adjacency-list-representation-of-undirected-graph.png)

![방향 그래프의 인접 리스트 저장](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/adjacency-list-representation-of-directed-graph.png)

인접 리스트에 저장된 요소의 개수와 그래프의 간선 수를 세어 보면 다음을 알 수 있습니다.

- 무방향 그래프에서 인접 리스트의 요소 수는 간선 수의 두 배입니다. 왼쪽 그림의 무방향 그래프에서는 간선이 7개이고 인접 리스트에 저장된 요소는 14개입니다.
- 방향 그래프에서 인접 리스트의 요소 수는 간선 수와 같습니다. 오른쪽 그림의 방향 그래프에서는 간선이 8개이고 인접 리스트에 저장된 요소도 8개입니다.

## 그래프 탐색

### 너비 우선 탐색

너비 우선 탐색(BFS)은 수면의 파문처럼 한 층씩 바깥으로 퍼져 나갑니다. 아래 그림과 같습니다.

![너비 우선 탐색 도식](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/breadth-first-search.png)

**너비 우선 탐색의 구체적인 구현에는 앞에서 배운 선형 데이터 구조인 큐가 사용됩니다.** 구체적인 과정은 아래 그림과 같습니다.

**1단계:**

![너비 우선 탐색 1](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/breadth-first-search1.png)

**2단계:**

![너비 우선 탐색 2](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/breadth-first-search2.png)

**3단계:**

![너비 우선 탐색 3](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/breadth-first-search3.png)

**4단계:**

![너비 우선 탐색 4](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/breadth-first-search4.png)

**5단계:**

![너비 우선 탐색 5](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/breadth-first-search5.png)

**6단계:**

![너비 우선 탐색 6](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/breadth-first-search6.png)

### 깊이 우선 탐색

깊이 우선 탐색(DFS)은 "막힐 때까지 한 길로 끝까지 가는" 방식입니다. 시작 정점에서 출발해 더 이상 후속 노드가 없을 때까지 가고, 그때서야 이전 정점으로 되돌아가(백트래킹) 다시 "한 길로 끝까지" 갑니다. 아래 그림과 같습니다.

![깊이 우선 탐색 도식](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/depth-first-search.png)

**너비 우선 탐색과 비슷하게, 깊이 우선 탐색의 구체적인 구현에는 또 다른 선형 데이터 구조인 스택이 사용됩니다.** 구체적인 과정은 아래 그림과 같습니다.

**1단계:**

![깊이 우선 탐색 1](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/depth-first-search1.png)

**2단계:**

![깊이 우선 탐색 2](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/depth-first-search2.png)

**3단계:**

![깊이 우선 탐색 3](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/depth-first-search3.png)

**4단계:**

![깊이 우선 탐색 4](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/depth-first-search4.png)

**5단계:**

![깊이 우선 탐색 5](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/depth-first-search5.png)

**6단계:**

![깊이 우선 탐색 6](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/depth-first-search6.png)

## 면접 복습 핵심

그래프 문제는 먼저 저장 방식을 고르고 그다음 탐색 방식을 고릅니다. 면접에서 가장 흔한 그래프 문제 유형은 4가지로, 연결 요소, 최소 이동 횟수, 의존 관계, 사이클 판별입니다.

| 저장 방식 | 공간 복잡도 | 두 정점의 인접 여부 판단 | 한 정점의 이웃 순회 | 적합한 시나리오            |
| --------- | ----------- | ------------------------ | ------------------- | -------------------------- |
| 인접 행렬 | `O(V^2)`    | `O(1)`                   | `O(V)`              | 밀집 그래프, 노드 수가 적은 경우 |
| 인접 리스트 | `O(V + E)` | 인접 리스트 구조에 따라 다름 | 차수에 비례        | 희소 그래프, 알고리즘 문제에서 자주 사용 |

DFS/BFS 템플릿은 [DFS와 BFS 면접 질문 정리](cs-basics--algorithms--dfs-bfs.md)를 참고하세요. 여기서는 면접 답변 포인트를 몇 가지 더 보충합니다.

- 인접 리스트에서 DFS와 BFS의 시간 복잡도는 보통 `O(V + E)`입니다.
- 비가중 그래프에서 최소 이동 횟수를 구할 때는 BFS를 우선 고려합니다.
- 방향 그래프의 의존 관계에는 보통 위상 정렬을 사용하며, 대표 문제는 Course Schedule(수강 과목 순서)입니다.
- 무방향 그래프의 연결성과 사이클 판별은 DFS/BFS로도 가능하고 유니온 파인드로도 가능합니다.
- 가중 최단 경로는 일반 BFS가 아니며, 대표 알고리즘으로 Dijkstra, Bellman-Ford, Floyd가 있습니다. 면접에서는 문제 범위에 맞게 선택합니다.

## Java 코드 템플릿

알고리즘 문제에서 가장 많이 쓰는 것은 인접 리스트입니다. 노드 번호는 보통 `0`부터 `n - 1`까지이며 `List<Integer>[]`로 표현할 수 있습니다.

```java
List<Integer>[] buildGraph(int n, int[][] edges) {
    List<Integer>[] graph = new ArrayList[n];
    for (int i = 0; i < n; i++) {
        graph[i] = new ArrayList<>();
    }
    for (int[] edge : edges) {
        int from = edge[0];
        int to = edge[1];
        graph[from].add(to);
        // 무방향 그래프는 반대 방향 간선을 하나 더 추가해야 한다:
        // graph[to].add(from);
    }
    return graph;
}
```

BFS는 비가중 그래프의 최소 이동 횟수를 구하는 데 적합합니다.

```java
int bfs(List<Integer>[] graph, int start, int target) {
    boolean[] visited = new boolean[graph.length];
    Queue<Integer> queue = new ArrayDeque<>();
    queue.offer(start);
    visited[start] = true;
    int step = 0;
    while (!queue.isEmpty()) {
        int size = queue.size();
        for (int i = 0; i < size; i++) {
            int cur = queue.poll();
            if (cur == target) {
                return step;
            }
            for (int next : graph[cur]) {
                if (!visited[next]) {
                    visited[next] = true;
                    queue.offer(next);
                }
            }
        }
        step++;
    }
    return -1;
}
```

## 과정 도식과 경계 사례

비가중 그래프의 최단 경로를 예로 들면, BFS가 레벨 순서로 퍼져 나가는 과정은 다음과 같이 이해할 수 있습니다.

```text
0번째 레벨: start
1번째 레벨: start의 방문하지 않은 모든 이웃
2번째 레벨: 1번째 레벨 노드들의 방문하지 않은 모든 이웃
...
target을 처음 만났을 때의 현재 레벨 수가 최소 이동 횟수
```

먼저 확인해 볼 만한 경계 사례는 다음과 같습니다.

- `start == target`이면 답은 `0`이어야 합니다.
- 그래프가 연결되어 있지 않아 목표 정점에 도달할 수 없으면 답은 `-1`이어야 합니다.
- 무방향 그래프를 만들 때 반대 방향 간선을 추가하는 것을 잊으면 연결 그래프를 비연결로 잘못 판단하게 됩니다.
- 사이클이 있는 그래프에서 `visited`를 표시하지 않으면 BFS/DFS가 같은 노드를 반복 방문하거나 무한 루프에 빠집니다.

## 추천 연습 문제

- [200. 섬의 개수](https://leetcode.cn/problems/number-of-islands/)
- [695. 섬의 최대 면적](https://leetcode.cn/problems/max-area-of-island/)
- [994. 썩어가는 오렌지](https://leetcode.cn/problems/rotting-oranges/)
- [207. 수강 과목 순서](https://leetcode.cn/problems/course-schedule/)
- [547. 지역(Province)의 개수](https://leetcode.cn/problems/number-of-provinces/)
