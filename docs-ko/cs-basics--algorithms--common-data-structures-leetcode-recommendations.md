---
title: 자주 나오는 자료구조 대표 LeetCode 문제 추천
description: 배열, 연결 리스트, 스택, 큐, 해시 테이블, 트리, 그래프, 힙, Trie, 유니온 파인드 등 자료구조별로 LeetCode 빈출 문제를 정리하고, 유형, 템플릿, 면접 가치, 복습 포인트를 제시합니다.
category: 컴퓨터 기초
tag:
  - 알고리즘
  - 자료구조
  - LeetCode
head:
  - - meta
    - name: keywords
      content: LeetCode,자료구조,배열,연결 리스트,스택,큐,해시 테이블,이진 트리,그래프,힙,Trie,유니온 파인드,문제 추천,문제 풀이 로드맵
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/algorithms/common-data-structures-leetcode-recommendations.md

자료구조 문제를 풀 때는 난이도만 보고 Easy부터 Hard까지 풀어 나가는 방식을 권하지 않습니다. 더 안정적인 방법은 자료구조별로 유형을 세우는 것입니다. 배열은 인덱스와 구간, 연결 리스트는 포인터, 스택과 큐는 순서 제약, 트리와 그래프는 순회, 힙은 우선순위, 해시 테이블은 빠른 위치 찾기를 봅니다.

아래 문제 목록은 면접 빈출 문제와 템플릿 대표 문제 범위로 제한했습니다. 각 유형마다 먼저 "필수 문제"를 풀고 그다음 "심화 문제"를 푸세요. 문제를 푼 뒤에는 최소한 복잡도, 경계 사례, 그리고 이 문제가 어느 템플릿에 속하는지를 적어 두세요.

## 이 문제 목록을 사용하는 방법

자료구조 문제는 결론만 외우지 마세요. 한 유형의 문제를 풀 때마다 먼저 해당 자료구조로 돌아가 "저장 방식, 핵심 연산, 복잡도"를 한 번 살펴본 뒤 문제를 풀어 보세요. 그러면 면접관이 Java 컬렉션, Redis, MySQL 인덱스, 캐시 시나리오를 추가로 물어도 답이 문제 풀이 수준에만 머물지 않습니다.

| 자료구조                   | 먼저 읽을 것                                                                                                                               | 문제를 풀 때 중점적으로 볼 것                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| 배열, 연결 리스트, 스택/큐 | [선형 자료구조 상세 설명](cs-basics--data-structure--linear-data-structure.md), [투 포인터와 슬라이딩 윈도우](cs-basics--algorithms--two-pointers-and-sliding-window.md) | 인덱스, 포인터 갱신, push/pop 시점                        |
| 해시 테이블                | [해시 테이블 면접 문제 정리](cs-basics--data-structure--hash-table.md)                                                                              | key 설계, 카운팅 시점, 충돌과 확장                        |
| 트리와 그래프              | [트리 구조 상세 설명](cs-basics--data-structure--tree.md), [그래프 상세 설명](cs-basics--data-structure--graph.md), [DFS와 BFS](cs-basics--algorithms--dfs-bfs.md)                | 재귀 반환값, 방문 표시, BFS 레벨 수 세기                  |
| 힙과 Top K                 | [힙 상세 설명](cs-basics--data-structure--heap.md), [Top K 문제 면접 정리](cs-basics--algorithms--top-k.md)                                                              | 힙 크기, 비교자, 데이터 스트림 상황                       |
| Trie와 유니온 파인드       | [Trie 접두사 트리 면접 문제 정리](cs-basics--data-structure--trie.md), [유니온 파인드 면접 문제 정리](cs-basics--data-structure--union-find.md)              | 노드 구조, 종료 표시, 경로 압축, 연결 여부 판단           |
| LRU                        | [LRU 캐시 면접 문제 정리](cs-basics--data-structure--lru-cache.md)                                                                                  | 해시 테이블과 이중 연결 리스트로 어떻게 O(1)을 유지하는지 |

## 배열

| 유형        | 필수 문제                                                                                               | 심화 문제                                                                                                                                      | 면접 가치               | 복습 포인트                         |
| ----------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ----------------------------------- |
| 이분 탐색   | [704. 이분 탐색](https://leetcode.cn/problems/binary-search/)                                           | [34. 정렬된 배열에서 요소의 첫 번째와 마지막 위치 찾기](https://leetcode.cn/problems/find-first-and-last-position-of-element-in-sorted-array/) | 반복 조건과 경계를 평가 | `left <= right`, 좌우 경계 갱신     |
| 제자리 수정 | [26. 정렬된 배열에서 중복 항목 제거](https://leetcode.cn/problems/remove-duplicates-from-sorted-array/) | [80. 정렬된 배열에서 중복 항목 제거 II](https://leetcode.cn/problems/remove-duplicates-from-sorted-array-ii/)                                  | 투 포인터 작성법을 평가 | 느린 포인터의 의미, 덮어쓰는 시점   |
| 투 포인터   | [977. 정렬된 배열의 제곱](https://leetcode.cn/problems/squares-of-a-sorted-array/)                      | [15. 3Sum](https://leetcode.cn/problems/3sum/)                                                                                                 | 배열 빈출 문제          | 정렬 후 중복 제거, 좌우 포인터 이동 |
| 누적 합     | [303. 구간 합 조회 - 배열 불변](https://leetcode.cn/problems/range-sum-query-immutable/)                | [560. 합이 K인 부분 배열](https://leetcode.cn/problems/subarray-sum-equals-k/)                                                                 | 부분 배열 문제의 입구   | 누적 합의 의미, 해시 테이블 카운팅  |

## 연결 리스트

| 유형               | 필수 문제                                                                                                  | 심화 문제                                                                                 | 면접 가치               | 복습 포인트                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------- |
| 기본 연산          | [707. 연결 리스트 설계](https://leetcode.cn/problems/design-linked-list/)                                  | [24. 연결 리스트의 노드를 쌍으로 교환](https://leetcode.cn/problems/swap-nodes-in-pairs/) | 노드 조작 기본기를 평가 | 더미 헤드 노드, 삽입/삭제 순서              |
| 연결 리스트 뒤집기 | [206. 연결 리스트 뒤집기](https://leetcode.cn/problems/reverse-linked-list/)                               | [92. 연결 리스트 뒤집기 II](https://leetcode.cn/problems/reverse-linked-list-ii/)         | 손코딩 빈출 문제        | `prev`, `cur`, `next`의 갱신 순서           |
| 빠른/느린 포인터   | [141. 순환 연결 리스트](https://leetcode.cn/problems/linked-list-cycle/)                                   | [142. 순환 연결 리스트 II](https://leetcode.cn/problems/linked-list-cycle-ii/)            | 흔한 추가 질문          | 만나는 지점과 순환 진입점 도출              |
| 노드 삭제          | [19. 연결 리스트의 끝에서 N번째 노드 삭제](https://leetcode.cn/problems/remove-nth-node-from-end-of-list/) | [61. 연결 리스트 회전](https://leetcode.cn/problems/rotate-list/)                         | 경계 처리를 평가        | 연결 리스트 길이, 헤드 노드가 삭제되는 경우 |

## 스택과 큐

| 유형            | 필수 문제                                                                           | 심화 문제                                                                                                          | 면접 가치               | 복습 포인트                                          |
| --------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------- | ---------------------------------------------------- |
| 구조 시뮬레이션 | [232. 스택으로 큐 구현](https://leetcode.cn/problems/implement-queue-using-stacks/) | [225. 큐로 스택 구현](https://leetcode.cn/problems/implement-stack-using-queues/)                                  | 자료구조 이해도를 평가  | 입력 스택과 출력 스택의 역할                         |
| 괄호 매칭       | [20. 유효한 괄호](https://leetcode.cn/problems/valid-parentheses/)                  | [394. 문자열 디코딩](https://leetcode.cn/problems/decode-string/)                                                  | 문자열 스택 문제의 입구 | 언제 push하고 언제 pop하는지                         |
| 단조 스택       | [739. 일일 온도](https://leetcode.cn/problems/daily-temperatures/)                  | [84. 히스토그램에서 가장 큰 직사각형](https://leetcode.cn/problems/largest-rectangle-in-histogram/)                | 중상 빈도 유형          | 스택에 증가 순서를 유지하는지 감소 순서를 유지하는지 |
| 단조 큐         | [239. 슬라이딩 윈도우 최댓값](https://leetcode.cn/problems/sliding-window-maximum/) | [862. 합이 최소 K 이상인 가장 짧은 부분 배열](https://leetcode.cn/problems/shortest-subarray-with-sum-at-least-k/) | Hard 문제의 흔한 템플릿 | 큐 앞쪽의 만료, 큐 뒤쪽의 단조성 유지                |

## 해시 테이블

| 유형           | 필수 문제                                                                      | 심화 문제                                                                                            | 면접 가치                  | 복습 포인트                                                         |
| -------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------- |
| 빠른 조회      | [1. Two Sum](https://leetcode.cn/problems/two-sum/)                            | [49. 애너그램 그룹화](https://leetcode.cn/problems/group-anagrams/)                                  | 해시 테이블 입문           | key 설계                                                            |
| 카운팅         | [242. 유효한 애너그램](https://leetcode.cn/problems/valid-anagram/)            | [347. 빈도 상위 K개 요소](https://leetcode.cn/problems/top-k-frequent-elements/)                     | 빈출 통계 문제             | 배열 카운팅과 Map 카운팅 중 무엇을 고를지                           |
| 누적 합 + 해시 | [560. 합이 K인 부분 배열](https://leetcode.cn/problems/subarray-sum-equals-k/) | [974. 합이 K로 나누어떨어지는 부분 배열](https://leetcode.cn/problems/subarray-sums-divisible-by-k/) | 부분 배열 문제에 자주 출제 | 먼저 조회하고 나중에 더해, 현재 누적 합이 계산에 들어가지 않게 하기 |
| 캐시 구조      | [146. LRU 캐시](https://leetcode.cn/problems/lru-cache/)                       | [460. LFU 캐시](https://leetcode.cn/problems/lfu-cache/)                                             | 손코딩 설계 문제           | 해시 테이블과 이중 연결 리스트의 협력                               |

## 이진 트리

| 유형           | 필수 문제                                                                                                                                   | 심화 문제                                                                                                                                    | 면접 가치        | 복습 포인트                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------ |
| 순회           | [144. 이진 트리의 전위 순회](https://leetcode.cn/problems/binary-tree-preorder-traversal/)                                                  | [102. 이진 트리의 레벨 순서 순회](https://leetcode.cn/problems/binary-tree-level-order-traversal/)                                           | 트리 문제의 기초 | 재귀 경계, 큐 레벨 수          |
| 경로 문제      | [112. 경로의 합](https://leetcode.cn/problems/path-sum/)                                                                                    | [124. 이진 트리의 최대 경로 합](https://leetcode.cn/problems/binary-tree-maximum-path-sum/)                                                  | DFS 빈출         | 반환값과 전역 정답을 분리      |
| 트리 구성      | [105. 전위 순회와 중위 순회 결과로 이진 트리 구성](https://leetcode.cn/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) | [106. 중위 순회와 후위 순회 결과로 이진 트리 구성](https://leetcode.cn/problems/construct-binary-tree-from-inorder-and-postorder-traversal/) | 재귀 구간을 평가 | 인덱스 범위가 꼬이지 않게 하기 |
| 최소 공통 조상 | [236. 이진 트리의 최소 공통 조상](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-tree/)                                    | [235. 이진 탐색 트리의 최소 공통 조상](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-search-tree/)                         | 빈출 추가 질문   | 일반 트리와 BST의 풀이 차이    |

## 그래프

| 유형         | 필수 문제                                                              | 심화 문제                                                               | 면접 가치            | 복습 포인트             |
| ------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------- | ----------------------- |
| 격자 DFS/BFS | [200. 섬의 개수](https://leetcode.cn/problems/number-of-islands/)      | [695. 섬의 최대 면적](https://leetcode.cn/problems/max-area-of-island/) | 그래프 탐색 입문     | 범위 초과, 방문 표시    |
| 위상 정렬    | [207. 수강 과목](https://leetcode.cn/problems/course-schedule/)        | [210. 수강 과목 II](https://leetcode.cn/problems/course-schedule-ii/)   | 의존 관계 문제       | 진입 차수 배열, 큐      |
| 최단 경로    | [994. 썩어 가는 오렌지](https://leetcode.cn/problems/rotting-oranges/) | [127. 단어 변환](https://leetcode.cn/problems/word-ladder/)             | BFS 레벨 순서 응용   | 레벨별 단계 수 세기     |
| 연결성       | [547. 지역의 개수](https://leetcode.cn/problems/number-of-provinces/)  | [684. 중복 연결](https://leetcode.cn/problems/redundant-connection/)    | 유니온 파인드의 입구 | `find`와 `union` 템플릿 |

## 힙

| 유형          | 필수 문제                                                                                      | 심화 문제                                                                                               | 면접 가치        | 복습 포인트              |
| ------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------ |
| K번째로 큰 값 | [215. 배열에서 K번째로 큰 요소](https://leetcode.cn/problems/kth-largest-element-in-an-array/) | [703. 데이터 스트림에서 K번째로 큰 요소](https://leetcode.cn/problems/kth-largest-element-in-a-stream/) | Top K 빈출       | 최소 힙 크기를 K로 유지  |
| 빈도 통계     | [347. 빈도 상위 K개 요소](https://leetcode.cn/problems/top-k-frequent-elements/)               | [692. 빈도 상위 K개 단어](https://leetcode.cn/problems/top-k-frequent-words/)                           | 해시 테이블 + 힙 | 비교자 작성법            |
| 두 개의 힙    | [295. 데이터 스트림의 중앙값](https://leetcode.cn/problems/find-median-from-data-stream/)      | [480. 슬라이딩 윈도우 중앙값](https://leetcode.cn/problems/sliding-window-median/)                      | 고급 설계 문제   | 최대 힙과 최소 힙의 균형 |

## Trie와 유니온 파인드

| 자료구조                  | 필수 문제                                                                  | 심화 문제                                                                                                            | 면접 가치               | 복습 포인트                     |
| ------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------- |
| Trie                      | [208. Trie 구현](https://leetcode.cn/problems/implement-trie-prefix-tree/) | [211. 단어 추가 및 검색](https://leetcode.cn/problems/design-add-and-search-words-data-structure/)                   | 문자열 집합 문제        | 노드 구조, 종료 표시            |
| Trie + DFS                | [212. 단어 검색 II](https://leetcode.cn/problems/word-search-ii/)          | [648. 단어 대체](https://leetcode.cn/problems/replace-words/)                                                        | 중상 빈도 문제          | 접두사 가지치기                 |
| 유니온 파인드             | [547. 지역의 개수](https://leetcode.cn/problems/number-of-provinces/)      | [1319. 네트워크 연결을 위한 연산 횟수](https://leetcode.cn/problems/number-of-operations-to-make-network-connected/) | 연결성 템플릿           | 경로 압축                       |
| 유니온 파인드 사이클 판정 | [684. 중복 연결](https://leetcode.cn/problems/redundant-connection/)       | [990. 등식 방정식의 만족 가능성](https://leetcode.cn/problems/satisfiability-of-equality-equations/)                 | 그래프 문제의 흔한 변형 | 먼저 등식을 합친 뒤 충돌을 확인 |

## 복습 로드맵 진입점

이 문서에는 자료구조 관련 문제 목록만 남겨 두었습니다. 7일 복습 로드맵과 30일 복습 로드맵은 [자료구조 복습 총람](cs-basics--data-structure--README.md)에서 통합 관리하므로, 문제 목록 문서와 총람 페이지가 같은 계획을 중복 관리하지 않아도 됩니다.
