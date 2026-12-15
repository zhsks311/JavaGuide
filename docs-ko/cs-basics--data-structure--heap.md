---
title: 힙 상세 설명 (최대 힙, 최소 힙, 우선순위 큐)
description: 힙의 성질과 연산을 분석하고, 우선순위 큐 구현과 힙 정렬의 성능 이점을 이해하며, 삽입/삭제의 복잡도와 실무 활용 시나리오를 익힙니다.
category: 컴퓨터 기초
tag:
  - 데이터 구조
head:
  - - meta
    - name: keywords
      content: 힙,최대 힙,최소 힙,우선순위 큐,힙화,상향 이동,하향 이동,힙 정렬
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/data-structure/heap.md

## 힙이란

힙은 다음 조건을 만족하는 트리입니다.

힙의 모든 노드 값은 서브트리에 있는 모든 노드의 값보다 크거나 같습니다(또는 작거나 같습니다). 다시 말해, 임의의 노드 값은 모든 자식 노드의 값보다 크거나 같습니다(또는 작거나 같습니다).

> 힙(최대 힙)을 하나의 회사로 이해해 보세요. 이 회사는 매우 공정해서 능력이 뛰어난 사람이 우두머리가 되고, 능력이 부족한 사람이 우두머리가 되는 일은 없으며, 우두머리 밑의 사람은 반드시 우두머리보다 뛰어나지 않습니다. 이렇게 이해하면 이후의 힙 연산을 이해하는 데 도움이 됩니다.

**!!!특별 주의:**

- 많은 블로그에서 힙이 완전 이진 트리라고 하지만 사실은 그렇지 않습니다. **힙이 반드시 완전 이진 트리인 것은 아니며**, 저장과 인덱싱의 편의를 위해 보통 완전 이진 트리 형태로 힙을 표현할 뿐입니다. 실제로 잘 알려진 피보나치 힙과 이항 힙은 완전 이진 트리가 아니며 이진 트리조차 아닙니다.
- (**이진**) 힙은 배열이며, **근사 완전 이진 트리**로 볼 수 있습니다. ―― 『알고리즘 입문(Introduction to Algorithms)』 제3판 (중국어 도서)

아래 그림이 힙인지 판단해 볼 수 있나요?

![힙 성질 만족 여부 판단 예시](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-1.png)

첫 번째와 두 번째는 힙입니다. 첫 번째는 최대 힙으로, 각 노드가 서브트리의 모든 노드보다 큽니다. 두 번째는 최소 힙으로, 각 노드가 서브트리의 모든 노드보다 작습니다.

세 번째는 힙이 아닙니다. 세 번째에서 루트 노드 1은 2와 15보다 작은데 15는 3보다 크고 19는 5보다 크므로 힙의 성질을 만족하지 않습니다.

## 힙의 용도

모든 데이터 중 최댓값이나 최솟값만 관심이 있고, 최댓값이나 최솟값을 여러 번 가져오며, 데이터를 여러 번 삽입하거나 삭제할 때 힙을 사용할 수 있습니다.

정렬된 배열을 떠올리는 분도 있을 것입니다. 정렬된 배열을 초기화하는 시간 복잡도는 `O(nlog(n))`이고 최댓값이나 최솟값을 찾는 시간 복잡도는 모두 `O(1)`입니다. 하지만 데이터를 갱신(삽입 또는 삭제)할 때는 시간 복잡도가 `O(n)`입니다. 삽입하거나 삭제할 데이터의 위치를 복잡도 `O(log(n))`의 이진 탐색으로 찾더라도, 데이터를 이동할 때 `O(n)`의 시간 복잡도가 필요합니다.

**정렬된 배열과 비교한 힙의 주된 장점은 데이터 삽입과 삭제의 효율이 높다는 점입니다.** 힙은 완전 이진 트리를 기반으로 구현되므로 데이터를 삽입하고 삭제할 때 이진 트리에서 노드를 위아래로 이동시키기만 하면 되어 시간 복잡도가 `O(log(n))`이며, 정렬된 배열의 `O(n)`보다 효율적입니다.

다만 Floyd 힙 구축법으로 마지막 비단말 노드부터 차례로 하향 이동(sink)을 수행하면 시간 복잡도가 `O(n)`이고, 빈 힙에서 시작해 n개의 요소를 하나씩 삽입하면 시간 복잡도가 `O(nlogn)`이라는 점에 주의해야 합니다.

## 힙의 분류

힙은 **최대 힙**과 **최소 힙**으로 나뉩니다. 둘의 차이는 노드의 정렬 방식입니다.

- **최대 힙**: 힙의 각 노드 값이 서브트리의 모든 노드 값보다 크거나 같음
- **최소 힙**: 힙의 각 노드 값이 서브트리의 모든 노드 값보다 작거나 같음

아래 그림에서 그림 1은 최대 힙, 그림 2는 최소 힙입니다.

![최대 힙과 최소 힙 예시](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-2.png)

## 힙의 저장

앞서 트리를 소개할 때 말했듯이, 완전 이진 트리의 훌륭한 성질 덕분에 배열로 이진 트리를 저장하면 공간도 절약되고 인덱싱도 편리합니다(루트 노드의 번호가 1이면, 트리의 임의의 노드 i에 대해 왼쪽 자식 노드 번호는 `2*i`, 오른쪽 자식 노드 번호는 `2*i+1`입니다).

저장과 인덱싱의 편의를 위해 (이진) 힙은 완전 이진 트리 형태로 저장할 수 있습니다. 저장 방식은 아래 그림과 같습니다.

![힙의 배열 순차 저장 도식](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-storage.png)

## 힙의 연산

힙의 갱신 연산은 주로 두 가지입니다. **요소 삽입**과 **힙 최상단 요소 삭제**입니다. 연산 과정을 중점적으로 익히고 이해해야 합니다.

> 본론에 들어가기 전에 다시 강조하면, 힙은 공정한 회사이며 능력 있는 사람은 자연히 자신의 능력에 맞는 자리로 올라갑니다.

### 요소 삽입

> 요소 삽입은, 갓 입사한 신입 사원처럼 이 사원도 밑바닥에서부터 시작해야 합니다.

**1. 삽입할 요소를 맨 끝에 놓습니다**

![힙 요소 삽입: 새 요소를 배열 끝에 추가](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-insert-1.png)

> 능력 있는 사람은 점차 승진하고 연봉도 오릅니다. 금은 언제나 빛나는 법입니다!!!

**2. 아래에서 위로, 부모 노드가 해당 요소보다 작으면 그 노드와 부모 노드를 교환하고, 더 이상 교환할 수 없을 때까지 반복합니다**

![힙 요소 삽입: 새 요소를 부모 노드와 비교하며 상향 이동](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-insert-2.png)

![힙 요소 삽입: 상향 이동 후 힙 성질 복구](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-insert-3.png)

### 힙 최상단 요소 삭제

힙의 성질에 따라 최대 힙의 최상단 요소는 모든 요소 중 가장 크고, 최소 힙의 최상단 요소는 모든 요소 중 가장 작습니다. 최대 요소나 최소 요소를 여러 번 찾아야 할 때 힙으로 구현할 수 있습니다.

힙 최상단 요소를 삭제한 뒤에는 힙의 성질을 유지하기 위해 힙의 구조를 조정해야 하며, 이 과정을 "**힙화**(heapify)"라고 합니다. 일반적인 조정 방향은 두 가지입니다.

- 상향식 힙화: 요소를 삽입할 때 새 요소가 끝에서 위로 이동하는 것으로, 상향 이동(sift-up)이라고도 합니다.
- 하향식 힙화: 힙 최상단을 삭제할 때 끝 요소를 힙 최상단으로 옮긴 뒤 아래로 이동하는 것으로, 하향 이동(sift-down)이라고도 합니다.

#### 불완전한 빈자리 끌어올리기 과정

> 힙이라는 회사에서는 우두머리가 퇴사하는 일이 생기며, 우두머리가 퇴사하면 그의 자리가 비게 됩니다.

먼저 쉽게 떠올릴 수 있지만 불완전한 방법을 살펴봅시다. 힙 최상단 요소를 곧바로 삭제해 배열의 인덱스 1 위치를 비우는 것입니다.

![힙 최상단 요소 삭제: 루트 노드 제거](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-delete-top-1.png)

> 그럼 그 자리는 누가 이어받을까요? 당연히 직속 부하이고, 능력이 더 뛰어난 쪽이 하면 됩니다.

루트 노드의 왼쪽 자식 노드와 오른쪽 자식 노드, 즉 인덱스 2, 3의 배열 요소를 비교해 더 큰 요소를 루트 노드(인덱스 1)의 자리에 채웁니다.

![힙 최상단 요소 삭제: 더 큰 자식 노드가 루트 노드로 상향 이동](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-delete-top-2.png)

> 이때 또 빈자리가 생겼습니다. 늘 하던 대로 능력 있는 사람이 올라갑니다.

빈자리의 왼쪽과 오른쪽 자식 노드를 계속 비교해 더 큰 쪽을 빈자리로 옮기는 과정을 힙의 맨 아래까지 반복합니다.

![힙 최상단 요소 삭제: 상향식 힙화 후 빈자리가 남음](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-delete-top-3.png)

이때 더 큰 자식 노드가 경로를 따라 올라가긴 했지만 배열 내부에 빈자리가 남아 더 이상 완전 이진 트리 구조를 만족하지 않으므로, 완전하고 유효한 힙 최상단 삭제로 볼 수 없습니다. 표준적인 방법은 먼저 끝 요소로 힙 최상단을 채운 뒤 그 요소를 아래로 조정하는 것입니다.

#### 하향식 힙화

하향식 힙화는 한마디로 "돌이 바다에 가라앉는 것"입니다. 첫 번째 할 일은 돌을 들어 올려 해수면에서 던지는 것입니다. 이 돌이 바로 힙의 마지막 요소이며, 마지막 요소를 힙 최상단으로 옮깁니다.

![힙 최상단 요소 삭제: 끝 요소를 힙 최상단으로 이동](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-delete-top-4.png)

그런 다음 이 돌을 바다 밑바닥으로 가라앉히기 시작합니다. 왼쪽과 오른쪽 자식 노드의 값과 계속 비교하여 더 큰 자식 노드와 위치를 교환하고, 더 이상 교환할 수 없을 때까지 반복합니다.

![힙 최상단 요소 삭제: 힙 최상단 요소 하향 조정](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-delete-top-5.png)

![힙 최상단 요소 삭제: 하향식 힙화 완료](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-delete-top-6.png)

### 힙 연산 정리

- **요소 삽입**: 먼저 요소를 배열 끝에 놓고, 상향식 힙화로 끝 요소를 위로 이동시킵니다.
- **힙 최상단 요소 삭제**: 힙 최상단 요소와 끝 요소를 교환하고 힙의 크기를 줄인 뒤, 힙 최상단부터 아래로 조정하여 힙의 성질이 복구될 때까지 반복합니다.

## 힙 정렬

힙 정렬 과정은 두 단계로 나뉩니다.

- 첫 번째 단계는 힙 구축으로, 정렬되지 않은 배열을 힙으로 만듭니다.
- 두 번째 단계는 정렬로, 힙 최상단 요소를 꺼내고 나머지 요소를 힙화하는 과정을 모든 요소가 꺼내질 때까지 반복합니다.

### 힙 구축

힙화 과정을 충분히 이해했다면 힙을 구축하는 과정은 비교적 쉽게 익힐 수 있습니다. 힙 구축 과정은 모든 비단말 노드에 대해 하향식 힙화를 수행하는 과정입니다.

먼저 어떤 것이 비단말 노드인지 알아야 합니다. 마지막 노드의 부모 노드와 그 앞의 요소들이 모두 비단말 노드입니다. 즉 노드 개수가 n이면 n/2부터 1까지의 노드에 대해 하향식(가라앉히기) 힙화를 수행해야 합니다.

구체적인 과정은 아래 그림과 같습니다.

![힙 구축 과정: 초기 정렬되지 않은 배열에 대응하는 완전 이진 트리](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-build-1.png)

처음의 정렬되지 않은 배열을 트리 하나로 추상화합니다. 그림의 노드 개수는 6이므로 4, 5, 6번 노드는 단말 노드이고 1, 2, 3번 노드는 비단말 노드입니다. 따라서 1~3번 노드에 대해 하향식(가라앉히기) 힙화를 수행해야 하며, 순서는 뒤에서 앞으로 3번 노드부터 1번 노드까지라는 점에 주의하세요.

3번 노드 힙화 결과:

![힙 구축 과정: 3번 노드 하향 이동 완료](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-build-2.png)

2번 노드 힙화 결과:

![힙 구축 과정: 2번 노드 하향 이동 완료](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-build-3.png)

1번 노드 힙화 결과:

![힙 구축 과정: 1번 노드 하향 이동 완료 및 최대 힙 형성](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-build-4.png)

이로써 배열에 대응하는 트리가 최대 힙이 되었고 힙 구축이 완료되었습니다!

### 정렬

힙 최상단 요소는 모든 요소 중 가장 크므로, 힙 최상단 요소를 반복해서 꺼내 이 가장 큰 요소를 배열 끝에 놓고 남은 요소를 힙화하면 됩니다.

이제 두 가지 질문을 생각해 봅시다.

- 힙 최상단 요소를 삭제한 뒤에는 하향식(가라앉히기) 힙화를 해야 할까요, 상향식(떠오르기) 힙화를 해야 할까요?
- 꺼낸 힙 최상단 요소는 어디에 저장할까요? 새 배열을 만들어 저장할까요?

첫 번째 질문부터 답하면, 하향식(가라앉히기) 힙화를 해야 합니다. 이 힙화는 처음에 끝 요소를 힙 최상단으로 옮겨야 하는데, 이때 끝 위치가 비게 됩니다. 힙의 요소 수가 줄어들었으므로 이 위치는 더 이상 사용되지 않기 때문에 꺼낸 요소를 끝에 놓을 수 있습니다.

눈치 빠른 분은 이미 발견했겠지만, 이것은 사실 교환 연산을 한 번 한 것입니다. 힙 최상단과 끝 요소의 위치를 바꿈으로써 힙 최상단 요소를 꺼내는 것과 힙화의 첫 단계(끝 요소를 루트 노드 위치에 놓는 것)를 하나로 합친 것입니다.

자세한 과정은 아래 그림과 같습니다.

첫 번째 요소를 꺼내고 힙화:

![힙 정렬 과정: 1회차 힙 최상단 요소를 꺼내고 힙화](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-sort-1.png)

두 번째 요소를 꺼내고 힙화:

![힙 정렬 과정: 2회차 힙 최상단 요소를 꺼내고 힙화](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-sort-2.png)

세 번째 요소를 꺼내고 힙화:

![힙 정렬 과정: 3회차 힙 최상단 요소를 꺼내고 힙화](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-sort-3.png)

네 번째 요소를 꺼내고 힙화:

![힙 정렬 과정: 4회차 힙 최상단 요소를 꺼내고 힙화](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-sort-4.png)

다섯 번째 요소를 꺼내고 힙화:

![힙 정렬 과정: 5회차 힙 최상단 요소를 꺼내고 힙화](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-sort-5.png)

여섯 번째 요소를 꺼내고 힙화:

![힙 정렬 과정: 모든 요소 정렬 완료](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/heap-sort-6.png)

힙 정렬 완료!

## 면접 복습 핵심

면접에서 힙은 우선순위 큐, Top K, 예약 작업, 지연 큐와 함께 묻는 경우가 많습니다.

| 연산         | 시간 복잡도 | 설명                           |
| ------------ | ----------- | ------------------------------ |
| 힙 최상단 확인 | `O(1)`    | 최대 힙의 최상단이 최대, 최소 힙의 최상단이 최소 |
| 요소 삽입    | `O(logn)`   | 끝에 삽입한 뒤 상향 이동       |
| 힙 최상단 삭제 | `O(logn)` | 끝 요소를 최상단으로 옮긴 뒤 하향 이동 |
| 힙 구축      | `O(n)`      | 마지막 비단말 노드부터 하향 이동 |
| 힙 정렬      | `O(nlogn)`  | 제자리(in-place) 정렬이지만 불안정 정렬 |

Java의 `PriorityQueue`는 기본적으로 최소 힙입니다.

```java
PriorityQueue<Integer> minHeap = new PriorityQueue<>();
PriorityQueue<Integer> maxHeap = new PriorityQueue<>((a, b) -> Integer.compare(b, a));
```

`b - a`로 쓰지 마세요. 극단적인 정수 값에서 오버플로가 발생해 비교 결과가 틀릴 수 있습니다.

Top K 문제에서 흔한 선택:

- 일반적인 시나리오나 데이터 스트림에서 K번째로 큰 값 구하기: 크기가 K인 최소 힙을 유지하며, 시간 복잡도는 `O(nlogk)`, 공간 복잡도는 `O(k)`입니다.
- 일회성 배열에서 K번째로 큰 값을 선형 시간으로 구해야 하는 경우: 퀵 셀렉트(Quickselect)를 사용하며, 평균 시간 복잡도는 `O(n)`입니다.
- 상위 K개 빈도 요소 구하기: 먼저 해시 테이블로 카운팅한 다음 최소 힙으로 빈도가 높은 K개 요소를 유지합니다.
- 데이터 스트림의 중앙값: 최대 힙 하나는 작은 쪽 절반을, 최소 힙 하나는 큰 쪽 절반을 유지합니다.

주의할 점은, 최소 힙이 K번째로 큰 값을 구하는 일반적인 해법이지만 모든 문제의 복잡도 요구를 만족하지는 않는다는 것입니다. 예를 들어 [LeetCode 215. 배열의 K번째 큰 요소](https://leetcode.cn/problems/kth-largest-element-in-an-array/)는 `O(n)` 시간 복잡도의 알고리즘을 요구하므로 보통 무작위 퀵 셀렉트를 사용해야 하며, 기대 시간 복잡도는 `O(n)`입니다. 최악 시간 복잡도까지 엄격하게 `O(n)`을 요구한다면 BFPRT 알고리즘을 사용해야 합니다. 구체적인 방안 비교는 [Top K 문제 면접 질문 정리](cs-basics--algorithms--top-k.md#퀵-정렬-파티션-접근)를 참고하세요.

## Java 코드 템플릿

K번째로 큰 값 문제는 크기가 K인 최소 힙으로 풀 수 있습니다. 힙 최상단은 항상 현재 상위 K개 중 가장 작은 요소이며, 새 요소가 힙 최상단보다 크면 힙 최상단을 교체합니다. 이 방식의 시간 복잡도는 `O(nlogk)`, 공간 복잡도는 `O(k)`이며 일반적인 Top K와 데이터 스트림 시나리오에 적합합니다.

```java
int findKthLargest(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    for (int num : nums) {
        if (heap.size() < k) {
            heap.offer(num);
        } else if (num > heap.peek()) {
            heap.poll();
            heap.offer(num);
        }
    }
    return heap.peek();
}
```

상위 K개 빈도 요소는 보통 "해시 테이블 카운팅 + 최소 힙"입니다.

```java
int[] topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> count = new HashMap<>();
    for (int num : nums) {
        count.put(num, count.getOrDefault(num, 0) + 1);
    }
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
    for (Map.Entry<Integer, Integer> entry : count.entrySet()) {
        heap.offer(new int[] {entry.getKey(), entry.getValue()});
        if (heap.size() > k) {
            heap.poll();
        }
    }
    int[] ans = new int[k];
    for (int i = k - 1; i >= 0; i--) {
        ans[i] = heap.poll()[0];
    }
    return ans;
}
```

## 과정 도식과 경계 사례

크기가 K인 최소 힙을 유지할 때 힙을 "후보 풀"로 이해할 수 있습니다.

```text
1. 후보 풀이 차지 않았으면: 그대로 넣는다.
2. 후보 풀이 찼고 새 요소 <= 힙 최상단이면: 상위 K에 들지 못하므로 건너뛴다.
3. 후보 풀이 찼고 새 요소 > 힙 최상단이면: 힙 최상단을 꺼내고 새 요소를 넣는다.
4. 순회가 끝나면 힙 최상단이 K번째로 큰 값이다.
```

먼저 확인해 볼 만한 경계 사례는 다음과 같습니다.

- `k == 1`: 최댓값 구하기.
- `k == nums.length`: 최솟값 구하기.
- 배열에 중복 요소가 있는 경우: K번째로 큰 값은 보통 정렬 위치 기준이며, K번째로 다른 요소가 아닙니다.
- 비교자를 `b - a`로 쓰지 마세요. 극단값에서 오버플로가 발생할 수 있습니다.

## 추천 연습 문제

- [215. 배열의 K번째 큰 요소](https://leetcode.cn/problems/kth-largest-element-in-an-array/) (문제가 `O(n)` 시간 복잡도를 요구하므로 퀵 셀렉트를 우선 연습)
- [347. 상위 K개 빈도 요소](https://leetcode.cn/problems/top-k-frequent-elements/)
- [703. 데이터 스트림에서의 K번째 큰 요소](https://leetcode.cn/problems/kth-largest-element-in-a-stream/)
- [295. 데이터 스트림의 중앙값](https://leetcode.cn/problems/find-median-from-data-stream/)
