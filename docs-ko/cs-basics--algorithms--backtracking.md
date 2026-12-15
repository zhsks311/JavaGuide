---
title: "백트래킹 알고리즘 면접 문제 정리: 조합, 순열, 부분집합, 가지치기와 Java 템플릿"
description: 백트래킹 알고리즘 면접 문제 정리로, 백트래킹 유형 식별, 조합 템플릿, 순열 템플릿, 부분집합 템플릿, 중복 제거 가지치기, 복잡도 분석, LeetCode 빈출 문제를 설명합니다.
category: 컴퓨터 기초
tag:
  - 알고리즘
head:
  - - meta
    - name: keywords
      content: 백트래킹 알고리즘,백트래킹 템플릿,조합,순열,부분집합,N퀸,가지치기,Java 백트래킹,LeetCode 백트래킹,알고리즘 면접 문제
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/algorithms/backtracking.md

백트래킹 문제의 특징은 분명합니다. 문제가 모든 방안, 모든 경로, 모든 조합을 찾으라고 하거나, 여러 선택지 중에서 시도해 보며 탐색하라고 합니다. DFS와 매우 비슷하지만, 백트래킹은 "선택 -> 재귀 -> 선택 취소"를 더 강조한다는 점이 다릅니다.

면접에서 백트래킹을 작성할 때 가장 중요한 것은 먼저 재귀 함수의 의미를 분명히 말하는 것입니다. 함수의 의미가 안정되면 매개변수, 종료 조건, 선택 취소가 쉽게 흐트러지지 않습니다.

## 면접 평가 핵심

- 조합, 순열, 부분집합 세 가지 템플릿을 작성할 수 있다.
- `path`, `startIndex`, `used`의 역할을 설명할 수 있다.
- 문제에 따라 중복 제거가 필요한지 판단할 수 있다.
- 간단한 가지치기로 불필요한 탐색을 피할 수 있다.
- 복잡도가 결과 규모와 관련 있음을 설명할 수 있다.

## 백트래킹 문제는 어떻게 생각할까?

백트래킹 문제는 먼저 하나의 "선택 트리"로 그려 볼 수 있습니다. 트리의 각 층은 한 번의 선택을 나타내고, 루트 노드는 아직 아무것도 선택하지 않은 상태, 리프 노드는 하나의 완전한 방안을 나타냅니다.

코드를 쓰기 전에 먼저 4가지 질문에 답해 보세요.

1. 경로는 무엇인가? 보통 이미 선택한 요소이며, 코드에서는 `path`라고 부릅니다.
2. 선택 목록은 무엇인가? 현재 선택할 수 있는 요소들입니다.
3. 종료 조건은 무엇인가? 언제 `path`를 답에 넣는가입니다.
4. 가지치기가 필요한가? 어떤 선택은 절대 유효한 답이 될 수 없는가입니다.

백트래킹 템플릿의 "선택 취소"는 형식적인 절차가 아닙니다. `path`는 재사용되는 객체이기 때문에, 현재 분기를 다 시도한 뒤에는 상태를 원래대로 되돌려 다음 분기가 쓸 수 있게 해야 합니다.

## 조합 템플릿

조합은 순서를 따지지 않으며, 보통 `startIndex`로 다음 층이 어디서부터 시작할지를 제어합니다.

```java
List<List<Integer>> combine(int n, int k) {
    List<List<Integer>> ans = new ArrayList<>();
    backtrack(1, n, k, new ArrayList<>(), ans);
    return ans;
}

void backtrack(int start, int n, int k, List<Integer> path, List<List<Integer>> ans) {
    if (path.size() == k) {
        ans.add(new ArrayList<>(path));
        return;
    }
    for (int i = start; i <= n; i++) {
        path.add(i);
        backtrack(i + 1, n, k, path, ans);
        path.remove(path.size() - 1);
    }
}
```

조합 문제는 순서를 따지지 않으므로 `[1, 2]`와 `[2, 1]`은 같은 답입니다. `start`의 역할은 이후에 현재 위치 뒤의 숫자만 고를 수 있게 하여 중복을 피하는 것입니다.

`1..n` 중에서 `k`개를 고르는 문제라면 가지치기도 할 수 있습니다.

```java
for (int i = start; i <= n - (k - path.size()) + 1; i++) {
    // ...
}
```

의미는 이렇습니다. `i`에서 시작했을 때 남은 숫자의 개수가 이미 `k`개를 채우기에 부족하다면, 계속 열거할 필요가 없습니다.

## 순열 템플릿

순열은 순서를 따지며, 보통 `used`로 요소가 이미 선택되었는지 표시합니다.

```java
List<List<Integer>> permute(int[] nums) {
    List<List<Integer>> ans = new ArrayList<>();
    boolean[] used = new boolean[nums.length];
    backtrack(nums, used, new ArrayList<>(), ans);
    return ans;
}

void backtrack(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> ans) {
    if (path.size() == nums.length) {
        ans.add(new ArrayList<>(path));
        return;
    }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) {
            continue;
        }
        used[i] = true;
        path.add(nums[i]);
        backtrack(nums, used, path, ans);
        path.remove(path.size() - 1);
        used[i] = false;
    }
}
```

순열 문제는 순서를 따지므로 매 층마다 모든 숫자 중에서 고를 수 있지만, 같은 숫자를 중복해서 쓸 수는 없습니다. `used[i]`는 `nums[i]`가 현재 경로에 이미 들어 있는지를 나타냅니다.

배열에 중복 숫자가 있으면 순열의 중복 제거는 조합보다 틀리기 쉽습니다. 보통 먼저 정렬한 다음, 같은 층에서 "앞의 같은 숫자가 아직 사용되지 않은" 경우를 건너뜁니다.

```java
if (i > 0 && nums[i] == nums[i - 1] && !used[i - 1]) {
    continue;
}
```

이 문장은 같은 층에서 중복 숫자를 고르는 순서를 고정하여 중복 순열이 생성되는 것을 막습니다.

## 부분집합 템플릿

부분집합 문제는 보통 모든 노드가 하나의 답입니다.

```java
List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> ans = new ArrayList<>();
    backtrack(0, nums, new ArrayList<>(), ans);
    return ans;
}

void backtrack(int start, int[] nums, List<Integer> path, List<List<Integer>> ans) {
    ans.add(new ArrayList<>(path));
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);
        backtrack(i + 1, nums, path, ans);
        path.remove(path.size() - 1);
    }
}
```

부분집합 문제는 조합 문제와 비슷하지만, 고정된 길이일 때만 답을 수집하는 것이 아니라 모든 노드에 도달할 때마다 한 번씩 수집합니다. 어떤 길이의 경로든 하나의 부분집합이 될 수 있기 때문입니다.

문제가 중복 제거를 요구한다면, 예를 들어 입력이 `[1, 2, 2]`인 경우에도 먼저 정렬한 뒤 같은 층의 중복 요소를 건너뜁니다.

```java
if (i > start && nums[i] == nums[i - 1]) {
    continue;
}
```

## 중복 제거는 어떻게 하는가?

입력에 중복 요소가 있으면 보통 먼저 정렬한 다음, 문제 유형에 따라 중복 제거 전략을 고릅니다.

- 부분집합, 조합처럼 인덱스를 뒤로 진행하며 선택하는 문제는 같은 층의 중복 요소를 건너뜁니다. 예: `i > start && nums[i] == nums[i - 1]`.
- 전체 순열처럼 매 층마다 처음부터 스캔할 수 있는 문제는 보통 `used[]`와 함께 사용하여 같은 위치가 중복 사용되는 것을 막습니다.
- 중복 제거 판단에서는 "같은 층에서의 중복 선택"과 "같은 경로에서의 중복 사용"을 구분해야 합니다. 전자는 중복된 답을 만들고, 후자는 오히려 문제가 허용하는 선택일 수 있습니다.

## 과정 도식과 경계 사례

`n = 3, k = 2`인 조합 문제를 예로 들면, 선택 트리는 다음과 같이 단순화할 수 있습니다.

| 첫 번째 층 선택 | 두 번째 층 선택 가능 | 생성되는 결과 |
| ---------- | ---------- | ------------------ |
| 1 선택 | 2, 3 | `[1, 2]`, `[1, 3]` |
| 2 선택 | 3 | `[2, 3]` |
| 3 선택 | 없음 | 2개가 안 되므로 가지치기 |

백트래킹 문제에서는 다음 경계 조건을 확인하는 것이 좋습니다.

| 입력 | 핵심 |
| ------------ | ----------------------- |
| 빈 배열 | 부분집합 문제는 보통 `[[]]`을 반환해야 함 |
| `k = 0` | 조합 문제에서 빈 조합을 반환할지 여부 |
| 중복 요소 있음 | 먼저 정렬하고 같은 층 중복 제거를 했는지 |
| 결과가 하나뿐 | `path`를 올바르게 복사했는지 |

자주 하는 잘못된 작성법:

```java
ans.add(path); // 틀림: 이후에도 path가 계속 변한다
```

이렇게 작성해야 합니다.

```java
ans.add(new ArrayList<>(path));
```

백트래킹의 `path`는 재사용되는 객체이므로, 복사하지 않으면 답 안의 리스트들이 이후 재귀에 의해 한꺼번에 수정됩니다.

## 실수하기 쉬운 점

- 답에 추가할 때는 `path`를 복사해야 하며, 참조를 그대로 넣으면 안 됩니다.
- 조합은 `startIndex`, 순열은 `used`를 사용하며, 섞어서 쓰지 마세요.
- 중복 제거는 보통 먼저 정렬해야 합니다.
- 가지치기 조건은 올바른 답에 영향을 주면 안 됩니다.
- 백트래킹의 복잡도는 흔히 결과 개수와 같은 수준이므로, 무심코 `O(n)`이라고 쓰지 마세요.

## 추천 연습 문제

- [77. 조합](https://leetcode.cn/problems/combinations/)
- [78. 부분집합](https://leetcode.cn/problems/subsets/)
- [46. 전체 순열](https://leetcode.cn/problems/permutations/)
- [39. 조합의 합](https://leetcode.cn/problems/combination-sum/)
- [51. N 퀸](https://leetcode.cn/problems/n-queens/)
