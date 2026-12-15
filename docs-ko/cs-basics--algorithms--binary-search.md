---
title: "이분 탐색 면접 문제 정리: 좌우 경계, 정답 이분 탐색과 Java 템플릿"
description: 이분 탐색 면접 문제 정리로, 기본 이분 탐색, 왼쪽 경계, 오른쪽 경계, 정답 이분 탐색, Java 손코딩 템플릿, 복잡도 분석, LeetCode 빈출 문제를 체계적으로 설명합니다.
category: 컴퓨터 기초
tag:
  - 알고리즘
head:
  - - meta
    - name: keywords
      content: 이분 탐색,이분 탐색 템플릿,좌우 경계,정답 이분 탐색,Java 이분 탐색,LeetCode 이분 탐색,알고리즘 면접 문제
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/algorithms/binary-search.md

이분 탐색에서 가장 쉽게 실수하는 부분은 아이디어가 아니라 경계입니다. `left`, `right`, `mid`, 반복 조건, 반환값 중 하나라도 의미를 분명히 생각하지 않으면 무한 루프에 빠지거나 정답을 놓치는 코드를 쓰기 쉽습니다.

면접에서 이분 탐색을 쓸 수 있는지 판단하려면 먼저 이 한 문장을 보세요. **정답이 놓인 공간에 단조성이 있는가.** 배열이 정렬되어 있다는 것은 가장 직관적인 경우일 뿐이며, 최소 속도, 최소 용량, 최소 일수 같은 문제도 정답 범위에서 이분 탐색을 할 수 있습니다.

## 면접 평가 핵심

- 기본 이분 탐색 템플릿을 작성할 수 있다.
- 왼쪽 경계와 오른쪽 경계를 처리할 수 있다.
- 배열에서 값을 찾는 것뿐 아니라 정답 이분 탐색을 식별할 수 있다.
- 반복이 왜 끝나는지, 왜 정답을 놓치지 않는지 설명할 수 있다.
- 시간 복잡도는 `O(logn)`, 공간 복잡도는 보통 `O(1)`이라고 말할 수 있다.

## 언제 이분 탐색을 떠올릴까?

이분 탐색을 "정렬된 배열에서 숫자를 찾는 것만 가능하다"고 이해하지 마세요. 이분 탐색이 진짜로 의존하는 것은 **단조성**입니다.

흔한 단조성은 두 가지입니다.

| 유형 | 예시 | 판단 방법 |
| -------- | ------------------------------ | ------------------------------------------ |
| 배열 단조 | 정렬된 배열에서 `target` 찾기 | `nums[mid]`와 `target`을 비교하면 절반을 제외할 수 있음 |
| 정답 단조 | 최소 속도, 최소 용량, 최소 일수 구하기 | 어떤 정답이 가능하면 더 큰 정답도 가능하거나, 그 반대임 |

예를 들어 "코코와 바나나" 문제에서는 바나나를 먹는 속도가 빠를수록 정해진 시간 안에 다 먹기 쉽습니다. 여기서는 배열 자체가 정렬되어 있을 필요가 없고, 단조로운 것은 "속도"와 "다 먹을 수 있는지" 사이의 관계입니다.

면접에서는 이렇게 판단할 수 있습니다.

1. 문제가 위치, 경계, 또는 최소/최대 가능 값을 찾고 있는가?
2. 정답 `x`를 하나 추측했을 때, `O(n)` 이하의 복잡도로 그것이 가능한지 판단할 수 있는가?
3. `x`가 커지거나 작아질 때 가능 여부가 단조롭게 변하는가?

세 질문에 모두 답할 수 있다면 대체로 이분 탐색을 시도해 볼 수 있습니다.

## 기본 이분 탐색 템플릿

정렬된 배열에서 특정 값 하나를 찾을 때 적합합니다.

```java
int binarySearch(int[] nums, int target) {
    int left = 0;
    int right = nums.length - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) {
            return mid;
        } else if (nums[mid] < target) {
            left = mid + 1;
        } else {
            right = mid - 1;
        }
    }
    return -1;
}
```

이 템플릿에서 탐색 구간은 닫힌 구간 `[left, right]`이므로 반복 조건은 `left <= right`입니다. 매번 `mid`를 제외하므로 `mid + 1` 또는 `mid - 1`로 갱신합니다.

이 템플릿은 한 문장으로 기억하세요. **구간 안의 모든 위치가 여전히 정답일 수 있고, 반복이 끝나면 구간은 비어 있습니다.**

예를 들어 배열 `[1, 3, 5, 7, 9]`에서 `7`을 찾는다면 다음과 같습니다.

1. `left = 0`, `right = 4`, `mid = 2`, `nums[mid] = 5`이므로 목표는 오른쪽에 있습니다.
2. `left = mid + 1 = 3`으로 갱신합니다.
3. `mid = 3`에서 `7`을 찾습니다.

`6`을 찾는다면 마지막에 `left > right`가 되어 닫힌 구간이 비었음을 뜻하고, `-1`을 반환합니다.

## 왼쪽 경계 템플릿

`target` 이상인 첫 번째 위치를 찾습니다.

```java
int lowerBound(int[] nums, int target) {
    int left = 0;
    int right = nums.length;
    while (left < right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] >= target) {
            right = mid;
        } else {
            left = mid + 1;
        }
    }
    return left;
}
```

이 템플릿의 탐색 구간은 왼쪽이 닫히고 오른쪽이 열린 `[left, right)`입니다. `right`는 `nums.length`로 초기화하며, 반환값이 `nums.length`일 수도 있는데 이는 배열에 `target` 이상인 위치가 없다는 뜻입니다.

왼쪽 경계 템플릿의 핵심은 "target을 찾는 것"이 아니라 "조건을 만족하는 첫 번째 위치를 찾는 것"입니다. 이 방식은 목표가 존재하지 않는 경우도 자연스럽게 처리합니다.

예를 들어 배열 `[1, 2, 2, 2, 4]`에서 `2` 이상인 첫 번째 위치를 찾는다면 다음과 같습니다.

- `nums[mid] >= 2`이면 `mid`가 정답일 수 있으므로 `mid`를 제외할 수 없고, `right = mid`로 갱신합니다.
- `nums[mid] < 2`이면 `mid`와 그 왼쪽은 정답일 수 없으므로 `left = mid + 1`로 갱신합니다.

반복이 끝나면 `left == right`이고, 이 위치가 조건을 만족하는 첫 번째 위치입니다.

## 오른쪽 경계 템플릿

`target` 이하인 마지막 위치를 찾으려면, 먼저 `target`보다 큰 첫 번째 위치를 찾은 뒤 1을 빼면 됩니다.

```java
int upperBound(int[] nums, int target) {
    int left = 0;
    int right = nums.length;
    while (left < right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] > target) {
            right = mid;
        } else {
            left = mid + 1;
        }
    }
    return left - 1;
}
```

이 방식의 장점은 좌우 경계를 하나의 사고방식, 즉 조건을 만족하는 첫 번째 위치 찾기로만 기억하면 된다는 점입니다.

오른쪽 경계는 틀리기 쉬우므로 왼쪽 경계 문제로 변환하는 것을 권장합니다.

- `target` 이하인 마지막 위치 = `target`보다 큰 첫 번째 위치 - 1.
- `target` 미만인 마지막 위치 = `target` 이상인 첫 번째 위치 - 1.

이렇게 하면 템플릿 두 벌을 관리할 필요가 없어, 면접에서 손으로 작성할 때 더 안정적입니다.

## 정답 이분 탐색

정답 이분 탐색은 배열에서 요소를 찾는 것이 아니라, 정답 범위에서 최소 가능 값이나 최대 가능 값을 찾는 것입니다.

대표적인 문제는 이렇습니다. 바나나 더미 여러 개와 총 시간 `h`가 주어졌을 때, 바나나를 먹는 최소 속도를 구합니다. 속도가 빠를수록 `h`시간 안에 다 먹기 쉬운데, 이것이 단조성입니다.

이런 문제는 보통 두 단계로 나뉩니다.

1. 정답 범위를 정합니다. 예를 들어 속도의 최솟값은 `1`이고, 최댓값은 가장 큰 바나나 더미의 개수를 넘지 않습니다.
2. `check` 함수를 작성합니다. 속도 하나가 주어졌을 때 `h`시간 안에 다 먹을 수 있는지 판단합니다.

이 상한이 성립하는 것은 문제 제약인 `h >= piles.length`에 의존합니다. 속도가 가장 큰 더미의 크기와 같으면 각 더미를 최대 1시간에 먹을 수 있어, 총 소요 시간이 더미 수를 넘지 않기 때문입니다.

```java
int minEatingSpeed(int[] piles, int h) {
    int left = 1;
    int right = 0;
    for (int pile : piles) {
        right = Math.max(right, pile);
    }
    while (left < right) {
        int mid = left + (right - left) / 2;
        if (canFinish(piles, h, mid)) {
            right = mid;
        } else {
            left = mid + 1;
        }
    }
    return left;
}

boolean canFinish(int[] piles, int h, int speed) {
    long hours = 0;
    for (int pile : piles) {
        hours += (pile + speed - 1) / speed;
    }
    return hours <= h;
}
```

여기서 왜 `left`를 반환할까요? 반복이 계속 "가능한 첫 번째 속도"를 찾고 있기 때문입니다. `canFinish(mid)`가 true이면 `mid`는 가능하지만 더 작은 속도도 가능할 수 있으므로 오른쪽 경계를 줄입니다. 마지막에 좌우 경계가 겹치는 위치가 최소 가능 속도입니다.

정답 이분 탐색에서는 `check` 함수가 이분 탐색 자체보다 더 중요한 경우가 많습니다. 면접에서는 먼저 `check`의 의미를 분명히 설명한 뒤 이분 탐색 틀을 작성하는 것이 좋습니다.

## 세 가지 이분 탐색은 어떻게 고를까?

| 목표 | 추천 템플릿 | 반환값 |
| ---------------------------- | -------- | ----------------------------- |
| `target`과 같은 인덱스 하나 찾기 | 기본 이분 탐색 | 찾으면 인덱스, 못 찾으면 `-1` 반환 |
| 조건을 만족하는 첫 번째 위치 찾기 | 왼쪽 경계 | `left` 반환, 배열 길이와 같을 수 있음 |
| 최소 가능 정답 찾기 | 정답 이분 탐색 | 최종 `left` 반환 |

문제에 "첫 번째", "마지막", "최소 가능", "최대 가능"이라는 말이 있다면 서둘러 기본 이분 탐색을 쓰지 말고, 먼저 경계 문제인지 판단하세요.

## 면접 손코딩 경로

이분 탐색 코드는 길지 않기 때문에, 면접에서는 "왜 절반을 버려도 된다고 확신하는가"라는 추가 질문을 받기 쉽습니다. 손으로 작성할 때는 이 순서를 따르면 됩니다.

1. 먼저 탐색 공간을 설명합니다. 배열 인덱스에서 찾는지, 정답 범위에서 찾는지입니다.
2. 그다음 단조성을 설명합니다. `mid`의 좌우 중 한쪽을 왜 제외할 수 있는지입니다.
3. 구간의 의미를 명확히 합니다. 닫힌 구간 `[left, right]`인지, 왼쪽 닫힘 오른쪽 열림 `[left, right)`인지입니다.
4. 갱신 규칙을 씁니다. `mid`가 여전히 정답이 될 수 있는지에 따라 `right = mid`로 쓸지 `right = mid - 1`로 쓸지 정해집니다.
5. 마지막으로 반환값을 설명합니다. 반복이 끝났을 때 `left`와 `right`가 각각 무엇을 나타내는지입니다.

아주 실용적인 자가 점검 질문은 이것입니다. **`nums[mid]`가 마침 조건을 만족할 때, 가능한 정답을 지워 버리지는 않았는가?** 왼쪽 경계와 정답 이분 탐색에서는 `mid`가 여전히 정답일 수 있는 경우가 많으므로, 무심코 `right = mid - 1`이라고 쓰면 안 됩니다.

## 대표 문제 상세: 첫 번째와 마지막 위치 찾기

[34. 정렬된 배열에서 요소의 첫 번째와 마지막 위치 찾기](https://leetcode.cn/problems/find-first-and-last-position-of-element-in-sorted-array/)는 경계 이분 탐색의 대표 문제입니다. 문제는 `target`의 시작 위치와 끝 위치를 반환하고, 존재하지 않으면 `[-1, -1]`을 반환하라고 요구합니다.

이 문제를 "target 하나를 찾은 뒤 양쪽으로 스캔"하는 방식으로 쓰지 마세요. 일부 테스트 케이스는 통과하겠지만 최악의 경우 `O(n)`으로 퇴화합니다. 더 안정적인 방식은 경계 탐색을 두 번 하는 것입니다.

- 첫 번째는 `target` 이상인 첫 번째 위치를 찾습니다.
- 두 번째는 `target`보다 큰 첫 번째 위치를 찾은 뒤 1을 뺍니다.

아래 두 보조 메서드는 위의 템플릿과 같으며, 반환값의 의미와 메인 로직을 함께 대조해 볼 수 있도록 전체 코드를 남겨 두었습니다.

```java
int[] searchRange(int[] nums, int target) {
    int left = lowerBound(nums, target);
    if (left == nums.length || nums[left] != target) {
        return new int[] {-1, -1};
    }
    int right = upperBound(nums, target) - 1;
    return new int[] {left, right};
}

int lowerBound(int[] nums, int target) {
    int left = 0;
    int right = nums.length;
    while (left < right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] >= target) {
            right = mid;
        } else {
            left = mid + 1;
        }
    }
    return left;
}

int upperBound(int[] nums, int target) {
    int left = 0;
    int right = nums.length;
    while (left < right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] > target) {
            right = mid;
        } else {
            left = mid + 1;
        }
    }
    return left;
}
```

면접에서 이 문제에 자주 따라오는 질문은 이렇습니다. 배열이 전부 `target`이면 어떻게 하나? `target`이 없지만 중간에 삽입되어야 한다면 어떻게 하나? 이 두 질문은 사실 모두 반환값의 의미를 묻고 있습니다. `lowerBound`가 반환하는 것은 조건을 만족하는 첫 번째 위치이며, 그 위치의 값이 반드시 `target`과 같다고 보장하지 않으므로 반환하기 전에 한 번 더 확인해야 합니다.

## 과정 도식과 경계 사례

왼쪽 경계 템플릿을 예로 들어, 배열 `[1, 2, 2, 2, 4]`에서 `2` 이상인 첫 번째 위치를 찾는 과정은 다음과 같습니다.

| 라운드 | `left` | `right` | `mid` | 판단 | 다음 단계 |
| ---- | ------ | ------- | ----- | --------------- | ----------- |
| 1 | 0 | 5 | 2 | `nums[2] >= 2` | `right = 2` |
| 2 | 0 | 2 | 1 | `nums[1] >= 2` | `right = 1` |
| 3 | 0 | 1 | 0 | `nums[0] < 2` | `left = 1` |
| 종료 | 1 | 1 | - | `left == right` | 1 반환 |

손으로 작성하기 전에 다음 경계 사례를 먼저 확인해 보는 것이 좋습니다.

| 입력 | 목표 | 기대 결과 |
| ----------- | ---------- | ------------------------------------ |
| `[]` | `1` | `-1` 또는 삽입 위치 `0` 반환. 문제 요구에 따름 |
| `[1]` | `1` | 유일한 요소를 찾아야 함 |
| `[1, 1, 1]` | 왼쪽 경계 `1` | `0` 반환 |
| `[1, 3, 5]` | 왼쪽 경계 `4` | `2` 반환 |
| `[1, 3, 5]` | 왼쪽 경계 `6` | `3` 반환 |

자주 하는 잘못된 작성법:

```java
while (left < right) {
    int mid = (left + right) / 2;
    if (nums[mid] >= target) {
        right = mid - 1; // 틀림: mid가 바로 왼쪽 경계일 수 있어 곧바로 제외하면 안 된다
    } else {
        left = mid + 1;
    }
}
```

왼쪽 경계에서 `nums[mid] >= target`이면 `mid`가 여전히 정답일 수 있으므로 `right = mid`로 써야 합니다.

## 실수하기 쉬운 점

- `mid = (left + right) / 2`는 정수 오버플로가 날 수 있으므로 `left + (right - left) / 2`로 쓰는 것을 권장합니다.
- 닫힌 구간과 왼쪽 닫힘 오른쪽 열림 구간의 갱신 방식을 섞어 쓰지 마세요.
- 경계를 찾을 때는 보통 목표를 찾았다고 바로 반환하면 안 되고, 구간을 계속 줄여야 합니다.
- 정답 이분 탐색은 먼저 단조성을 증명해야 하며, "최솟값"이라는 말만 보고 억지로 적용해서는 안 됩니다.
- `canFinish` 같은 판단 함수에서는 누적 값이 넘치지 않도록 `long`이 필요할 수 있습니다.

## 빈출 질문 자가 점검

- `left < right`와 `left <= right`는 무엇이 다른가?
- 이분 탐색은 왜 `O(logn)`인가?
- 왼쪽 경계를 찾을 때, 찾은 뒤에 왜 `right`를 이동하는가?
- 정답 이분 탐색이란 무엇인가? 일반 이분 탐색과 무엇이 다른가?
- 이분 탐색은 반드시 배열이 정렬되어 있어야 하는가?

## 추천 연습 문제

- [704. 이분 탐색](https://leetcode.cn/problems/binary-search/)
- [35. 삽입 위치 검색](https://leetcode.cn/problems/search-insert-position/)
- [34. 정렬된 배열에서 요소의 첫 번째와 마지막 위치 찾기](https://leetcode.cn/problems/find-first-and-last-position-of-element-in-sorted-array/)
- [875. 코코와 바나나](https://leetcode.cn/problems/koko-eating-bananas/)
- [1011. D일 안에 택배를 배송하는 능력](https://leetcode.cn/problems/capacity-to-ship-packages-within-d-days/)
