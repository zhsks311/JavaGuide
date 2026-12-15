---
title: 10대 고전 정렬 알고리즘 정리
description: 10대 고전 정렬 알고리즘을 체계적으로 정리하고 복잡도와 안정성을 비교하며, 비교 기반 정렬과 비교 기반이 아닌 정렬의 핵심 원리와 적용 상황을 다룹니다. 빠른 선택과 최적화에 도움이 됩니다.
category: 컴퓨터 기초
tag:
  - 알고리즘
head:
  - - meta
    - name: keywords
      content: 정렬 알고리즘,퀵 정렬,병합 정렬,힙 정렬,버블 정렬,선택 정렬,삽입 정렬,셸 정렬,버킷 정렬,계수 정렬,기수 정렬,시간 복잡도,공간 복잡도,안정성
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/algorithms/10-classical-sorting-algorithms.md

<!-- markdownlint-disable MD024 -->

## 들어가며

정렬이란 일련의 레코드를 그중 하나 또는 여러 키의 크기에 따라 오름차순 또는 내림차순으로 배열하는 작업입니다. 정렬 알고리즘은 레코드를 요구에 맞게 배열하는 방법을 말합니다. 정렬 알고리즘은 많은 분야에서 상당히 중요하게 여겨지며, 특히 대량의 데이터를 처리할 때 그렇습니다. 우수한 알고리즘 하나가 많은 자원을 절약해 줄 수 있습니다. 각 분야에서 데이터의 여러 제약과 규범을 고려하여 실제에 맞는 우수한 알고리즘을 얻으려면 많은 추론과 분석을 거쳐야 합니다.

## 개요

### 정렬 알고리즘 요약

흔히 쓰이는 내부 정렬 알고리즘에는 **삽입 정렬**, **셸 정렬**, **선택 정렬**, **버블 정렬**, **병합 정렬**, **퀵 정렬**, **힙 정렬**, **기수 정렬** 등이 있으며, 이 글에서는 내부 정렬 알고리즘만 설명합니다. 표 하나로 정리하면 다음과 같습니다.

| 정렬 알고리즘 | 시간 복잡도(평균)       | 시간 복잡도(최악)        | 시간 복잡도(최선) | 공간 복잡도             | 제자리 여부 | 안정성                   |
| ------------- | ----------------------- | ------------------------ | ----------------- | ----------------------- | ----------- | ------------------------ |
| 버블 정렬     | O(n^2)                  | O(n^2)                   | O(n)              | O(1)                    | 예          | 안정                     |
| 선택 정렬     | O(n^2)                  | O(n^2)                   | O(n^2)            | O(1)                    | 예          | 불안정                   |
| 삽입 정렬     | O(n^2)                  | O(n^2)                   | O(n)              | O(1)                    | 예          | 안정                     |
| 셸 정렬       | 증분 수열에 따라 다름   | O(n^2)                   | O(nlogn)          | O(1)                    | 예          | 불안정                   |
| 병합 정렬     | O(nlogn)                | O(nlogn)                 | O(nlogn)          | O(n)                    | 아니요      | 안정                     |
| 퀵 정렬       | O(nlogn)                | O(n^2)                   | O(nlogn)          | 평균 O(logn), 최악 O(n) | 예          | 불안정                   |
| 힙 정렬       | O(nlogn)                | O(nlogn)                 | O(nlogn)          | O(1)                    | 예          | 불안정                   |
| 계수 정렬     | O(n+k)                  | O(n+k)                   | O(n+k)            | O(n+k)                  | 아니요      | 안정                     |
| 버킷 정렬     | 데이터 분포에 따라 다름 | 버킷 내 정렬에 따라 다름 | O(n+k)            | O(n+k)                  | 아니요      | 버킷 내 정렬에 따라 다름 |
| 기수 정렬     | O(d(n+r))               | O(d(n+r))                | O(d(n+r))         | O(n+r)                  | 아니요      | 안정                     |

**용어 설명**:

- **n**: 데이터 규모로, 정렬할 데이터의 양을 나타냅니다.
- **k**: 계수 범위의 크기 또는 버킷의 수로, 구체적인 의미는 알고리즘 설명과 함께 봐야 합니다.
- **d**: 기수 정렬이 처리하는 최대 자릿수입니다.
- **r**: 기수 정렬에서 사용하는 기수로, 예를 들어 십진수에서는 `r=10`입니다.
- **내부 정렬**: 정렬할 데이터를 전부 메모리에 올릴 수 있고, 정렬 작업이 주로 메모리에서 이루어지는 정렬입니다. 이 글의 코드는 모두 내부 정렬 구현입니다.
- **외부 정렬**: 데이터 양이 너무 커서 전부 메모리에 올릴 수 없을 때, 디스크 등 외부 저장 장치를 활용해 나누어 처리하는 정렬입니다. 같은 알고리즘이라도 메모리 구현이 있을 수 있고 외부 정렬 방식으로 개조될 수도 있으므로, 이는 알고리즘 고유의 분류 라벨이 아닙니다.
- **안정**: A가 원래 B보다 앞에 있고 $A=B$일 때, 정렬 후에도 A가 여전히 B보다 앞에 있습니다.
- **불안정**: A가 원래 B보다 앞에 있고 $A=B$일 때, 정렬 후 A가 B보다 뒤에 나타날 수 있습니다.
- **시간 복잡도**: 알고리즘 실행에 드는 시간을 정성적으로 설명한 것입니다.
- **공간 복잡도**: 알고리즘 실행에 필요한 메모리 크기를 정성적으로 설명한 것입니다.

### 정렬 알고리즘 분류

흔한 10가지 정렬 알고리즘은 **비교 기반 정렬**과 **비교 기반이 아닌 정렬**의 두 가지 범주로 나눌 수 있습니다.

![정렬 알고리즘 분류](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/sort2.png)

흔히 쓰이는 **퀵 정렬**, **병합 정렬**, **힙 정렬**, **버블 정렬** 등은 모두 **비교 기반 정렬 알고리즘**에 속합니다. 비교 기반 정렬은 비교를 통해 요소 간의 상대적 순서를 결정합니다. 비교 모델에서 범용 정렬은 최악의 경우 `Ω(nlogn)`번의 비교가 필요합니다. 버블 정렬은 여러 번 스캔해야 하며 평균 시간 복잡도는 `O(n²)`입니다. 병합 정렬과 퀵 정렬은 분할 정복을 이용해 문제를 더 작은 하위 문제로 나누며, 평균 시간 복잡도는 `O(nlogn)`입니다.

비교 기반 정렬의 장점은 다양한 규모의 데이터에 적용할 수 있고 데이터 분포에도 구애받지 않아 어떤 데이터든 정렬할 수 있다는 것입니다. 정렬이 필요한 모든 경우에 적용할 수 있다고 할 수 있습니다.

반면 **계수 정렬**, **기수 정렬**, **버킷 정렬**은 **비교 기반이 아닌 정렬 알고리즘**에 속합니다. 이들은 키 값의 범위, 데이터 분포, 숫자의 자릿수 같은 추가 정보를 이용해 비교 기반 정렬의 하한을 우회하지만, 모두가 한 번의 순회로 `O(n)`에 완료되는 것은 아닙니다. 계수 정렬은 보통 `O(n+k)`, 버킷 정렬의 효율은 데이터 분포와 버킷 내 정렬에 달려 있고, 기수 정렬은 보통 `O(d(n+r))`입니다.

비교 기반이 아닌 정렬은 시간 복잡도가 낮지만, 유일한 위치를 정하기 위해 공간을 차지해야 합니다. 따라서 데이터 규모와 데이터 분포에 어느 정도 요구 조건이 있습니다.

## 버블 정렬(Bubble Sort)

버블 정렬은 간단한 정렬 알고리즘입니다. 정렬할 수열을 반복해서 순회하며 두 요소를 차례로 비교하고, 순서가 잘못되어 있으면 서로 교환합니다. 수열을 순회하는 작업은 더 이상 교환할 것이 없을 때까지 반복되며, 이때 수열의 정렬이 끝났다는 뜻입니다. 이 알고리즘의 이름은 작은 요소일수록 교환을 통해 천천히 수열의 맨 위로 "떠오르는" 데서 유래했습니다.

### 알고리즘 단계

1. 인접한 요소를 비교합니다. 첫 번째가 두 번째보다 크면 둘을 교환합니다.
2. 첫 번째 쌍부터 마지막 쌍까지 모든 인접한 쌍에 대해 같은 작업을 합니다. 이렇게 하면 마지막 요소가 가장 큰 수가 됩니다.
3. 마지막 요소를 제외한 모든 요소에 대해 위의 단계를 반복합니다.
4. 정렬이 끝날 때까지 단계 1~3을 반복합니다.

### 알고리즘 도해

![버블 정렬](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/bubble_sort.gif)

### 코드 구현

```java
/**
 * 버블 정렬
 * @param arr
 * @return arr
 */
public static int[] bubbleSort(int[] arr) {
    for (int i = 1; i < arr.length; i++) {
        // Set a flag, if true, that means the loop has not been swapped,
        // that is, the sequence has been ordered, the sorting has been completed.
        boolean flag = true;
        for (int j = 0; j < arr.length - i; j++) {
            if (arr[j] > arr[j + 1]) {
                int tmp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = tmp;
       // Change flag
                flag = false;
            }
        }
        if (flag) {
            break;
        }
    }
    return arr;
}
```

**여기서는 코드에 작은 최적화를 하나 적용하여 `is_sorted` Flag를 추가했습니다. 목적은 알고리즘의 최선 시간 복잡도를 `O(n)`으로 최적화하는 것으로, 원래 입력 수열이 이미 정렬되어 있는 경우 이 알고리즘의 시간 복잡도가 `O(n)`이 됩니다.**

### 알고리즘 분석

- **안정성**: 안정
- **시간 복잡도**: 최선: $O(n)$, 최악: $O(n^2)$, 평균: $O(n^2)$
- **공간 복잡도**: $O(1)$
- **정렬 방식**: In-place

## 선택 정렬(Selection Sort)

선택 정렬은 간단하고 직관적인 정렬 알고리즘으로, 어떤 데이터가 들어와도 시간 복잡도가 $O(n^2)$입니다. 그래서 이 알고리즘을 쓸 때는 데이터 규모가 작을수록 좋습니다. 유일한 장점은 추가 메모리 공간을 차지하지 않는다는 점일 것입니다. 동작 원리는 이렇습니다. 먼저 정렬되지 않은 수열에서 가장 작은(큰) 요소를 찾아 정렬된 수열의 시작 위치에 저장하고, 그다음 남은 정렬되지 않은 요소에서 계속 가장 작은(큰) 요소를 찾아 정렬된 수열의 끝에 놓습니다. 이런 식으로 모든 요소의 정렬이 끝날 때까지 반복합니다.

### 알고리즘 단계

1. 먼저 정렬되지 않은 수열에서 가장 작은(큰) 요소를 찾아 정렬된 수열의 시작 위치에 저장합니다.
2. 다시 남은 정렬되지 않은 요소에서 계속 가장 작은(큰) 요소를 찾아 정렬된 수열의 끝에 놓습니다.
3. 모든 요소의 정렬이 끝날 때까지 2단계를 반복합니다.

### 알고리즘 도해

![선택 정렬은 매 라운드마다 가장 작은 요소를 골라 정렬된 영역의 끝에 놓는다](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/selection_sort.gif)

### 코드 구현

```java
/**
 * 선택 정렬
 * @param arr
 * @return arr
 */
public static int[] selectionSort(int[] arr) {
    for (int i = 0; i < arr.length - 1; i++) {
        int minIndex = i;
        for (int j = i + 1; j < arr.length; j++) {
            if (arr[j] < arr[minIndex]) {
                minIndex = j;
            }
        }
        if (minIndex != i) {
            int tmp = arr[i];
            arr[i] = arr[minIndex];
            arr[minIndex] = tmp;
        }
    }
    return arr;
}
```

### 알고리즘 분석

- **안정성**: 불안정
- **시간 복잡도**: 최선: $O(n^2)$, 최악: $O(n^2)$, 평균: $O(n^2)$
- **공간 복잡도**: $O(1)$
- **정렬 방식**: In-place

## 삽입 정렬(Insertion Sort)

삽입 정렬은 간단하고 직관적인 정렬 알고리즘입니다. 동작 원리는 정렬된 수열을 구축해 나가면서, 정렬되지 않은 데이터를 정렬된 수열에서 뒤에서 앞으로 스캔하여 알맞은 위치를 찾아 삽입하는 것입니다. 삽입 정렬은 구현 시 보통 in-place 정렬(즉 $O(1)$의 추가 공간만 사용하는 정렬)을 사용하므로, 뒤에서 앞으로 스캔하는 과정에서 정렬된 요소를 반복적으로 하나씩 뒤로 옮겨 새 요소가 들어갈 공간을 마련해야 합니다.

삽입 정렬의 코드 구현은 버블 정렬이나 선택 정렬만큼 단순무식하지는 않지만, 원리는 가장 이해하기 쉬울 것입니다. 카드놀이를 해 본 사람이라면 누구나 바로 이해할 수 있기 때문입니다. 삽입 정렬은 가장 단순하고 직관적인 정렬 알고리즘으로, 동작 원리는 정렬된 수열을 구축해 나가면서 정렬되지 않은 데이터를 정렬된 수열에서 뒤에서 앞으로 스캔하여 알맞은 위치를 찾아 삽입하는 것입니다.

삽입 정렬도 버블 정렬처럼 최적화 알고리즘이 있는데, 이진 삽입이라고 합니다.

### 알고리즘 단계

1. 첫 번째 요소부터 시작하며, 이 요소는 이미 정렬된 것으로 볼 수 있습니다.
2. 다음 요소를 꺼내 이미 정렬된 요소 수열에서 뒤에서 앞으로 스캔합니다.
3. 그 (정렬된) 요소가 새 요소보다 크면, 그 요소를 다음 위치로 옮깁니다.
4. 정렬된 요소가 새 요소보다 작거나 같은 위치를 찾을 때까지 3단계를 반복합니다.
5. 그 위치 뒤에 새 요소를 삽입합니다.
6. 2~5단계를 반복합니다.

### 알고리즘 도해

![삽입 정렬 과정 시연](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/insertion_sort.gif)

### 코드 구현

```java
/**
 * 삽입 정렬
 * @param arr
 * @return arr
 */
public static int[] insertionSort(int[] arr) {
    for (int i = 1; i < arr.length; i++) {
        int preIndex = i - 1;
        int current = arr[i];
        while (preIndex >= 0 && current < arr[preIndex]) {
            arr[preIndex + 1] = arr[preIndex];
            preIndex -= 1;
        }
        arr[preIndex + 1] = current;
    }
    return arr;
}
```

### 알고리즘 분석

- **안정성**: 안정
- **시간 복잡도**: 최선: $O(n)$, 최악: $O(n^2)$, 평균: $O(n^2)$
- **공간 복잡도**: $O(1)$
- **정렬 방식**: In-place

## 셸 정렬(Shell Sort)

셸 정렬은 셸(Donald Shell)이 1959년에 제안한 정렬 알고리즘입니다. 셸 정렬도 삽입 정렬의 일종으로, 단순 삽입 정렬을 개선한 더 효율적인 버전이며 감소 증분 정렬 알고리즘이라고도 합니다. 성능은 증분 수열에 크게 의존합니다. 나중에 설계된 일부 증분 수열은 2차 미만의 상한을 얻을 수 있지만, 이 글에서 사용하는 Shell의 원래 증분은 최악의 경우 여전히 $O(n^2)$입니다.

셸 정렬의 기본 아이디어는 이렇습니다. 먼저 정렬할 전체 레코드 수열을 여러 하위 수열로 나누어 각각 직접 삽입 정렬을 하고, 전체 수열의 레코드가 "대체로 정렬된" 상태가 되면 그때 전체 레코드에 대해 한 번 직접 삽입 정렬을 합니다.

### 알고리즘 단계

셸 정렬의 기본 단계를 살펴보겠습니다. 여기서는 증분 $gap=length/2$를 선택하고, 증분을 줄여 가며 $gap = gap/2$ 방식으로 계속합니다. 이런 증분 선택은 수열 $\lbrace \frac{n}{2}, \frac{(n/2)}{2}, \dots, 1 \rbrace$로 나타낼 수 있으며 **증분 수열**이라고 합니다. 셸 정렬의 증분 수열 선택과 증명은 수학적으로 어려운 문제입니다. 우리가 선택한 이 증분 수열은 비교적 흔히 쓰이며 셸이 권장한 증분이기도 해서 셸 증분이라고 하지만, 사실 이 증분 수열이 최적은 아닙니다. 여기서는 예시로 셸 증분을 사용합니다.

먼저 정렬할 전체 레코드 수열을 여러 하위 수열로 나누어 각각 직접 삽입 정렬을 하며, 구체적인 알고리즘 설명은 다음과 같습니다.

- 증분 수열 $\lbrace t_1, t_2, \dots, t_k \rbrace$를 선택합니다. 여기서 $t_i \gt t_j, i \lt j, t_k = 1$입니다.
- 증분 수열의 개수 k에 따라 수열에 대해 k번의 정렬을 수행합니다.
- 각 정렬 회차마다 해당 증분 $t$에 따라 정렬할 수열을 길이가 $m$인 여러 하위 수열로 나누고, 각 하위 테이블에 대해 직접 삽입 정렬을 합니다. 증분 인자가 1일 때만 전체 수열을 하나의 테이블로 처리하며, 테이블 길이가 곧 전체 수열의 길이입니다.

### 알고리즘 도해

![셸 정렬이 증분에 따라 그룹을 나누고 삽입 정렬을 하는 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/shell_sort.png)

### 코드 구현

```java
/**
 * 셸 정렬
 *
 * @param arr
 * @return arr
 */
public static int[] shellSort(int[] arr) {
    int n = arr.length;
    int gap = n / 2;
    while (gap > 0) {
        for (int i = gap; i < n; i++) {
            int current = arr[i];
            int preIndex = i - gap;
            // Insertion sort
            while (preIndex >= 0 && arr[preIndex] > current) {
                arr[preIndex + gap] = arr[preIndex];
                preIndex -= gap;
            }
            arr[preIndex + gap] = current;

        }
        gap /= 2;
    }
    return arr;
}
```

### 알고리즘 분석

- **안정성**: 불안정
- **시간 복잡도**: 최선: $O(nlogn)$, 최악: $O(n^2)$, 평균 복잡도는 증분 수열에 따라 다름
- **공간 복잡도**: $O(1)$

## 병합 정렬(Merge Sort)

병합 정렬은 병합 연산을 기반으로 하는 효율적인 정렬 알고리즘입니다. 이 알고리즘은 분할 정복(Divide and Conquer)을 매우 전형적으로 응용한 예입니다. 병합 정렬은 안정적인 정렬 방법입니다. 이미 정렬된 하위 수열들을 합쳐 완전히 정렬된 수열을 얻는 방식으로, 먼저 각 하위 수열을 정렬한 다음 하위 수열 구간 사이를 정렬합니다. 두 개의 정렬된 테이블을 하나의 정렬된 테이블로 합치는 것을 2-way 병합이라고 합니다.

선택 정렬과 마찬가지로 병합 정렬의 성능은 입력 데이터의 영향을 받지 않지만, 선택 정렬보다 훨씬 좋은 성능을 보입니다. 항상 $O(nlogn)$의 시간 복잡도를 갖기 때문입니다. 대가로 추가 메모리 공간이 필요합니다.

### 알고리즘 단계

병합 정렬 알고리즘은 재귀 과정이며, 경계 조건은 입력 수열에 요소가 하나뿐일 때 바로 반환하는 것입니다. 구체적인 과정은 다음과 같습니다.

1. 입력에 요소가 하나뿐이면 바로 반환하고, 그렇지 않으면 길이가 $n$인 입력 수열을 길이가 $n/2$인 두 하위 수열로 나눕니다.
2. 이 두 하위 수열에 대해 각각 병합 정렬을 수행하여 하위 수열이 정렬된 상태가 되게 합니다.
3. 이미 정렬된 두 하위 수열의 시작 위치를 각각 가리키는 포인터 두 개를 설정합니다.
4. 두 포인터가 가리키는 요소를 비교하여 상대적으로 작은 요소를 병합 공간(정렬 결과를 저장하는 공간)에 넣고, 포인터를 다음 위치로 이동합니다.
5. 어느 한 포인터가 수열의 끝에 도달할 때까지 3~4단계를 반복합니다.
6. 다른 수열에 남은 모든 요소를 병합 수열의 끝에 그대로 복사합니다.

### 알고리즘 도해

![병합 정렬이 배열을 재귀적으로 나누고 정렬된 하위 배열을 합치는 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/merge_sort.gif)

### 코드 구현

```java
/**
 * 병합 정렬
 *
 * @param arr
 * @return arr
 */
public static int[] mergeSort(int[] arr) {
    if (arr.length <= 1) {
        return arr;
    }
    int middle = arr.length / 2;
    int[] arr_1 = Arrays.copyOfRange(arr, 0, middle);
    int[] arr_2 = Arrays.copyOfRange(arr, middle, arr.length);
    return merge(mergeSort(arr_1), mergeSort(arr_2));
}

/**
 * Merge two sorted arrays
 *
 * @param arr_1
 * @param arr_2
 * @return sorted_arr
 */
public static int[] merge(int[] arr_1, int[] arr_2) {
    int[] sorted_arr = new int[arr_1.length + arr_2.length];
    int idx = 0, idx_1 = 0, idx_2 = 0;
    while (idx_1 < arr_1.length && idx_2 < arr_2.length) {
        if (arr_1[idx_1] <= arr_2[idx_2]) {
            sorted_arr[idx] = arr_1[idx_1];
            idx_1 += 1;
        } else {
            sorted_arr[idx] = arr_2[idx_2];
            idx_2 += 1;
        }
        idx += 1;
    }
    if (idx_1 < arr_1.length) {
        while (idx_1 < arr_1.length) {
            sorted_arr[idx] = arr_1[idx_1];
            idx_1 += 1;
            idx += 1;
        }
    } else {
        while (idx_2 < arr_2.length) {
            sorted_arr[idx] = arr_2[idx_2];
            idx_2 += 1;
            idx += 1;
        }
    }
    return sorted_arr;
}
```

### 알고리즘 분석

- **안정성**: 안정
- **시간 복잡도**: 최선: $O(nlogn)$, 최악: $O(nlogn)$, 평균: $O(nlogn)$
- **공간 복잡도**: $O(n)$

## 퀵 정렬(Quick Sort)

퀵 정렬은 분할 정복 아이디어를 사용하며, 병합 정렬도 마찬가지입니다. 얼핏 보면 퀵 정렬과 병합 정렬은 매우 비슷해 보입니다. 둘 다 문제를 작게 만들어 먼저 부분 문자열을 정렬하고 마지막에 합칩니다. 다른 점은 퀵 정렬이 하위 문제를 나눌 때 한 단계 더 처리하여 나뉜 두 그룹의 데이터를 하나는 크고 하나는 작게 나눈다는 것입니다. 이렇게 하면 마지막에 합칠 때 병합 정렬처럼 다시 비교할 필요가 없습니다. 하지만 바로 그 때문에 분할의 불확실성이 퀵 정렬의 시간 복잡도를 불안정하게 만듭니다.

퀵 정렬의 기본 아이디어: 한 번의 정렬로 정렬할 수열을 독립된 두 부분으로 나누되, 한 부분의 레코드 요소가 모두 다른 부분의 요소보다 작게 만듭니다. 그러면 이 두 부분 수열에 대해 계속 각각 정렬을 수행하여 전체 수열을 정렬된 상태로 만들 수 있습니다.

### 알고리즘 단계

퀵 정렬은 [분할 정복법](https://zh.wikipedia.org/wiki/分治法)(Divide and conquer) 전략을 사용하여 수열을 더 작은 부분 수열과 더 큰 부분 수열 2개로 나눈 다음, 두 부분 수열을 재귀적으로 정렬합니다. 구체적인 알고리즘 설명은 다음과 같습니다.

1. **기준(Pivot) 선택**: 배열에서 요소 하나를 기준으로 선택합니다. 최악의 경우를 피하기 위해 보통 무작위로 선택합니다.
2. **분할(Partition)**: 수열을 재배열하여 기준값보다 작은 모든 요소를 기준 앞에, 기준값보다 큰 모든 요소를 기준 뒤에 놓습니다(같은 수는 어느 쪽에 가도 됩니다). 이 작업이 끝나면 그 기준은 수열의 중간 위치에 놓이게 됩니다.
3. **재귀(Recurse)**: 기준값보다 작은 요소의 하위 수열과 기준값보다 큰 요소의 하위 수열을 재귀적으로 퀵 정렬합니다.

**성능에 관해서는, 이것이 병합 정렬과의 핵심적인 차이이기도 합니다.**

- **평균 및 최선의 경우:** 시간 복잡도는 $O(nlogn)$입니다. 이 경우는 매번 분할이 배열을 균등한 두 반으로 나눌 때 발생합니다.
- **최악의 경우:** 시간 복잡도가 $O(n^2)$으로 퇴화합니다. 이는 매번 선택한 기준이 현재 배열의 최솟값이나 최댓값일 때 발생합니다. 예를 들어 이미 정렬된 배열에서 매번 첫 번째 요소를 기준으로 고르면 분할이 극도로 불균형해져 알고리즘이 버블 정렬과 비슷하게 퇴화합니다. 이것이 **무작위로 기준을 선택하는 것**이 매우 중요한 이유입니다.

### 알고리즘 도해

![무작위 퀵 정렬이 기준을 선택하고 하위 수열을 재귀적으로 분할하는 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/random_quick_sort.gif)

### 코드 구현

```java
import java.util.concurrent.ThreadLocalRandom;

class Solution {
    public int[] sortArray(int[] a) {
        quick(a, 0, a.length - 1);
        return a;
    }

    // 퀵 정렬의 핵심 재귀 함수
    void quick(int[] a, int left, int right) {
        if (left >= right) { // 재귀 종료 조건: 구간에 요소가 하나이거나 없음
            return;
        }
        int p = partition(a, left, right); // 분할 연산, 분할 지점의 인덱스를 반환
        quick(a, left, p - 1); // 왼쪽 하위 배열을 재귀적으로 정렬
        quick(a, p + 1, right); // 오른쪽 하위 배열을 재귀적으로 정렬
    }

    // 분할 함수: 배열을 두 부분으로 나눠 기준값보다 작은 것은 왼쪽, 큰 것은 오른쪽에 둔다
    int partition(int[] a, int left, int right) {
        // 기준점을 무작위로 선택해 최악의 경우(배열이 거의 정렬된 경우 등)를 피한다
        int idx = ThreadLocalRandom.current().nextInt(right - left + 1) + left;
        swap(a, left, idx); // 기준점을 배열의 맨 왼쪽에 놓는다
        int pv = a[left]; // 기준값
        int i = left + 1; // 왼쪽 포인터, 현재 검사해야 할 요소를 가리킨다
        int j = right; // 오른쪽 포인터, 오른쪽에서 왼쪽으로 기준값보다 작은 요소를 찾는다

        while (i <= j) {
            // 왼쪽 포인터를 오른쪽으로 이동하며 기준값 이상인 요소를 찾는다
            while (i <= j && a[i] < pv) {
                i++;
            }
            // 오른쪽 포인터를 왼쪽으로 이동하며 기준값 이하인 요소를 찾는다
            while (i <= j && a[j] > pv) {
                j--;
            }
            // 왼쪽 포인터가 아직 오른쪽 포인터를 넘지 않았다면, 위치가 맞지 않는 두 요소를 교환한다
            if (i <= j) {
                swap(a, i, j);
                i++;
                j--;
            }
        }
        // 기준값을 분할 지점 위치에 놓아, 기준값의 왼쪽은 그보다 작고 오른쪽은 그보다 크게 만든다
        swap(a, j, left);
        return j;
    }

    // 배열의 두 요소 위치를 교환한다
    void swap(int[] a, int i, int j) {
        int t = a[i];
        a[i] = a[j];
        a[j] = t;
    }
}
```

### 알고리즘 분석

- **안정성**: 불안정
- **시간 복잡도**: 최선: $O(nlogn)$, 최악: $O(n^2)$, 평균: $O(nlogn)$
- **공간 복잡도**: 평균 $O(logn)$, 최악 $O(n)$(재귀 호출 스택)

## 힙 정렬(Heap Sort)

힙 정렬은 힙이라는 자료구조를 이용해 설계한 정렬 알고리즘입니다. 힙은 완전 이진 트리에 가까운 구조이면서 동시에 **힙의 성질**을 만족합니다. 즉 **자식 노드의 값은 항상 부모 노드보다 작거나(또는 크거나) 합니다**.

### 알고리즘 단계

1. 초기 정렬 대상 수열 $(R_1, R_2, \dots, R_n)$을 최대 힙으로 구성합니다. 이 힙이 초기의 정렬되지 않은 영역입니다.
2. 힙의 최상단 요소 $R_1$과 마지막 요소 $R_n$을 교환합니다. 그러면 새로운 정렬되지 않은 영역 $(R_1, R_2, \dots, R_{n-1})$과 새로운 정렬된 영역 $R_n$을 얻으며, $R_i \leqslant R_n (i \in 1, 2,\dots, n-1)$을 만족합니다.
3. 교환 후 새로운 힙의 최상단 $R_1$이 힙의 성질을 위반할 수 있으므로, 현재 정렬되지 않은 영역 $(R_1, R_2, \dots, R_{n-1})$을 새 힙으로 조정한 다음, 다시 $R_1$을 정렬되지 않은 영역의 마지막 요소와 교환하여 새로운 정렬되지 않은 영역 $(R_1, R_2, \dots, R_{n-2})$과 새로운 정렬된 영역 $(R_{n-1}, R_n)$을 얻습니다. 이 과정을 정렬된 영역의 요소 수가 $n-1$이 될 때까지 반복하면 전체 정렬 과정이 완료됩니다.

### 알고리즘 도해

![힙 정렬이 최대 힙을 구성하고 힙의 최상단 요소를 차례로 꺼내는 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/heap_sort.gif)

### 코드 구현

```java
// Global variable that records the length of an array;
static int heapLen;

/**
 * Swap the two elements of an array
 * @param arr
 * @param i
 * @param j
 */
private static void swap(int[] arr, int i, int j) {
    int tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
}

/**
 * Build Max Heap
 * @param arr
 */
private static void buildMaxHeap(int[] arr) {
    for (int i = arr.length / 2 - 1; i >= 0; i--) {
        heapify(arr, i);
    }
}

/**
 * Adjust it to the maximum heap
 * @param arr
 * @param i
 */
private static void heapify(int[] arr, int i) {
    int left = 2 * i + 1;
    int right = 2 * i + 2;
    int largest = i;
    if (right < heapLen && arr[right] > arr[largest]) {
        largest = right;
    }
    if (left < heapLen && arr[left] > arr[largest]) {
        largest = left;
    }
    if (largest != i) {
        swap(arr, largest, i);
        heapify(arr, largest);
    }
}

/**
 * Heap Sort
 * @param arr
 * @return
 */
public static int[] heapSort(int[] arr) {
    // index at the end of the heap
    heapLen = arr.length;
    // build MaxHeap
    buildMaxHeap(arr);
    for (int i = arr.length - 1; i > 0; i--) {
        // Move the top of the heap to the tail of the heap in turn
        swap(arr, 0, i);
        heapLen -= 1;
        heapify(arr, 0);
    }
    return arr;
}
```

### 알고리즘 분석

- **안정성**: 불안정
- **시간 복잡도**: 최선: $O(nlogn)$, 최악: $O(nlogn)$, 평균: $O(nlogn)$
- **공간 복잡도**: $O(1)$

## 계수 정렬(Counting Sort)

계수 정렬의 핵심은 입력 데이터 값을 키로 변환하여 별도로 확보한 배열 공간에 저장하는 것입니다. 선형 시간 복잡도를 가진 정렬로서, **계수 정렬은 입력 데이터가 반드시 범위가 정해진 정수여야 합니다**.

계수 정렬(Counting sort)은 안정적인 정렬 알고리즘입니다. 계수 정렬은 추가 배열 `C`를 사용하며, 이 배열의 `i`번째 요소는 정렬할 배열 `A`에서 값이 `i`인 요소의 개수입니다. 그런 다음 배열 `C`에 따라 `A`의 요소를 올바른 위치에 배치합니다. **정수만 정렬할 수 있습니다**.

### 알고리즘 단계

1. 배열에서 최댓값 `max`와 최솟값 `min`을 찾습니다.
2. 길이가 `max-min+1`인 새 배열 `C`를 만들고, 모든 요소의 기본값을 0으로 합니다.
3. 원래 배열 `A`의 요소 `A[i]`를 순회하며, `A[i] - min`을 `C` 배열의 인덱스로 사용하고, `A`에서 `A[i]` 값이 나타나는 횟수를 `C[A[i] - min]`의 값으로 합니다.
4. `C` 배열을 변형합니다. **새 요소의 값은 그 요소와 앞 요소 값의 합**입니다. 즉 `i>1`일 때 `C[i] = C[i] + C[i-1]`입니다.
5. 원래 배열과 길이가 같은 결과 배열 `R`을 만듭니다.
6. 원래 배열 `A`의 요소 `A[i]`를 **뒤에서 앞으로** 순회하며, `A[i]`에서 최솟값 `min`을 뺀 값을 인덱스로 하여 계수 배열 `C`에서 대응하는 값 `C[A[i] - min]`을 찾습니다. `C[A[i] - min] - 1`이 결과 배열 `R`에서 `A[i]`의 위치입니다. 이 작업을 마친 뒤 `count[A[i] - min]`을 1 줄입니다.

### 알고리즘 도해

![계수 정렬이 요소의 출현 횟수를 세어 정렬된 위치를 결정하는 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/counting_sort.gif)

### 코드 구현

```java
/**
 * Gets the maximum and minimum values in the array
 *
 * @param arr
 * @return
 */
private static int[] getMinAndMax(int[] arr) {
    int maxValue = arr[0];
    int minValue = arr[0];
    for (int i = 0; i < arr.length; i++) {
        if (arr[i] > maxValue) {
            maxValue = arr[i];
        } else if (arr[i] < minValue) {
            minValue = arr[i];
        }
    }
    return new int[] { minValue, maxValue };
}

/**
 * Counting Sort
 *
 * @param arr
 * @return
 */
public static int[] countingSort(int[] arr) {
    if (arr.length < 2) {
        return arr;
    }
    int[] extremum = getMinAndMax(arr);
    int minValue = extremum[0];
    int maxValue = extremum[1];
    int[] countArr = new int[maxValue - minValue + 1];
    int[] result = new int[arr.length];

    for (int i = 0; i < arr.length; i++) {
        countArr[arr[i] - minValue] += 1;
    }
    for (int i = 1; i < countArr.length; i++) {
        countArr[i] += countArr[i - 1];
    }
    for (int i = arr.length - 1; i >= 0; i--) {
        int idx = countArr[arr[i] - minValue] - 1;
        result[idx] = arr[i];
        countArr[arr[i] - minValue] -= 1;
    }
    return result;
}
```

### 알고리즘 분석

입력 요소가 `0`부터 `k` 사이의 정수 `n`개일 때 실행 시간은 $O(n+k)$입니다. 계수 정렬은 비교 정렬이 아니며, 정렬 속도는 어떤 비교 정렬 알고리즘보다 빠릅니다. 개수를 세는 데 쓰는 배열 `C`의 길이는 정렬할 배열의 데이터 범위(**최댓값과 최솟값의 차에 1을 더한 값**)에 달려 있으므로, 데이터 범위가 매우 큰 배열에 대해서는 계수 정렬이 대량의 추가 메모리 공간을 필요로 합니다.

- **안정성**: 안정
- **시간 복잡도**: 최선: $O(n+k)$, 최악: $O(n+k)$, 평균: $O(n+k)$
- **공간 복잡도**: $O(n+k)$

## 버킷 정렬(Bucket Sort)

버킷 정렬은 계수 정렬의 업그레이드 버전입니다. 함수의 매핑 관계를 이용하며, 효율이 좋은지 여부의 핵심은 이 매핑 함수를 어떻게 정하느냐에 있습니다. 버킷 정렬을 더 효율적으로 만들려면 다음 두 가지를 해야 합니다.

1. 추가 공간이 충분한 경우 버킷의 수를 가능한 한 늘립니다
2. 사용하는 매핑 함수가 입력된 N개의 데이터를 K개의 버킷에 고르게 분배할 수 있어야 합니다

버킷 정렬의 동작 원리: 입력 데이터가 균등 분포를 따른다고 가정하고, 데이터를 유한한 수의 버킷에 나누어 담은 뒤 각 버킷을 따로 정렬합니다(다른 정렬 알고리즘을 쓸 수도 있고, 재귀적으로 버킷 정렬을 계속 쓸 수도 있습니다).

### 알고리즘 단계

1. BucketSize를 설정하여 각 버킷에 몇 개의 서로 다른 값을 담을 수 있는지 정합니다.
2. 입력 데이터를 순회하며 데이터를 차례로 해당하는 버킷에 매핑합니다.
3. 비어 있지 않은 각 버킷을 정렬합니다. 다른 정렬 방법을 쓸 수도 있고, 재귀적으로 버킷 정렬을 쓸 수도 있습니다.
4. 비어 있지 않은 버킷에서 정렬된 데이터를 이어 붙입니다.

### 알고리즘 도해

![버킷 정렬이 데이터를 여러 버킷에 나눈 뒤 각각 정렬하고 합치는 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/bucket_sort.gif)

### 코드 구현

```java
/**
 * Gets the maximum and minimum values in the array
 * @param arr
 * @return
 */
private static int[] getMinAndMax(List<Integer> arr) {
    int maxValue = arr.get(0);
    int minValue = arr.get(0);
    for (int i : arr) {
        if (i > maxValue) {
            maxValue = i;
        } else if (i < minValue) {
            minValue = i;
        }
    }
    return new int[] { minValue, maxValue };
}

/**
 * Bucket Sort
 * @param arr
 * @return
 */
public static List<Integer> bucketSort(List<Integer> arr, int bucket_size) {
    if (bucket_size <= 0) {
        throw new IllegalArgumentException("bucket_size must be positive");
    }
    if (arr.size() < 2) {
        return arr;
    }
    int[] extremum = getMinAndMax(arr);
    int minValue = extremum[0];
    int maxValue = extremum[1];
    int bucket_cnt = (maxValue - minValue) / bucket_size + 1;
    List<List<Integer>> buckets = new ArrayList<>();
    for (int i = 0; i < bucket_cnt; i++) {
        buckets.add(new ArrayList<Integer>());
    }
    for (int element : arr) {
        int idx = (element - minValue) / bucket_size;
        buckets.get(idx).add(element);
    }
    for (int i = 0; i < buckets.size(); i++) {
        if (buckets.get(i).size() > 1) {
            buckets.get(i).sort(Integer::compareTo);
        }
    }
    ArrayList<Integer> result = new ArrayList<>();
    for (List<Integer> bucket : buckets) {
        for (int element : bucket) {
            result.add(element);
        }
    }
    return result;
}
```

### 알고리즘 분석

- **안정성**: 버킷 내 정렬에 따라 달라집니다. 현재 구현은 원래 순서대로 버킷에 넣고 안정적인 `List.sort`를 사용하므로 안정적입니다
- **시간 복잡도**: 현재 구현의 최선은 $O(n+k)$입니다. 데이터가 균등하게 분포하면 기대값은 $O(n+k)$에 가깝고, 최악은 $O(nlogn+k)$입니다. 버킷 내부에 삽입 정렬을 대신 쓰면 최악의 경우 $O(n^2)$으로 퇴화합니다
- **공간 복잡도**: $O(n+k)$

## 기수 정렬(Radix Sort)

기수 정렬도 비교 기반이 아닌 정렬 알고리즘으로, 요소의 각 자리 숫자를 기준으로 가장 낮은 자리부터 정렬합니다. 배열 길이를 $n$, 최대 자릿수를 $d$, 기수를 $r$이라 하면 복잡도는 $O(d(n+r))$입니다. 아래의 십진수 LSD 구현은 음이 아닌 정수만 지원합니다.

기수 정렬은 낮은 자리부터 먼저 정렬하여 수집하고, 다시 높은 자리 기준으로 정렬하여 수집하는 식으로 가장 높은 자리까지 차례로 진행합니다. 때로는 속성에 우선순위 순서가 있는 경우가 있는데, 먼저 낮은 우선순위로 정렬한 뒤 높은 우선순위로 정렬합니다. 최종 순서는 높은 우선순위가 높은 것이 앞에 오고, 높은 우선순위가 같으면 낮은 우선순위가 높은 것이 앞에 옵니다. 기수 정렬은 각각 정렬하고 각각 수집하는 방식에 기반하므로 안정적입니다.

### 알고리즘 단계

1. 배열에서 가장 큰 수를 구하고 그 자릿수를 구합니다. 이것이 반복 횟수 $N$입니다(예: 배열의 최댓값이 1000이면 $N=4$).
2. `A`를 원래 배열이라 하고, 가장 낮은 자리부터 각 자리를 취해 `radix` 배열을 구성합니다.
3. `radix`에 대해 계수 정렬을 수행합니다(계수 정렬이 작은 범위의 수에 적합하다는 특징을 이용).
4. `radix`를 차례로 원래 배열에 대입합니다.
5. 2~4단계를 $N$번 반복합니다

### 알고리즘 도해

![기수 정렬이 숫자의 낮은 자리부터 높은 자리까지 차례로 정렬하고 수집하는 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/sorting-algorithms/radix_sort.gif)

### 코드 구현

```java
/**
 * Radix Sort
 *
 * @param arr
 * @return
 */
public static int[] radixSort(int[] arr) {
    if (arr.length < 2) {
        return arr;
    }
    for (int element : arr) {
        if (element < 0) {
            throw new IllegalArgumentException("radixSort only supports non-negative integers");
        }
    }
    int N = 1;
    int maxValue = arr[0];
    for (int element : arr) {
        if (element > maxValue) {
            maxValue = element;
        }
    }
    while (maxValue / 10 != 0) {
        maxValue = maxValue / 10;
        N += 1;
    }
    for (int i = 0; i < N; i++) {
        List<List<Integer>> radix = new ArrayList<>();
        for (int k = 0; k < 10; k++) {
            radix.add(new ArrayList<Integer>());
        }
        for (int element : arr) {
            int idx = (element / (int) Math.pow(10, i)) % 10;
            radix.get(idx).add(element);
        }
        int idx = 0;
        for (List<Integer> l : radix) {
            for (int n : l) {
                arr[idx++] = n;
            }
        }
    }
    return arr;
}
```

### 알고리즘 분석

- **안정성**: 안정
- **시간 복잡도**: 최선, 최악, 평균 모두 $O(d(n+r))$
- **공간 복잡도**: $O(n+r)$

**기수 정렬 vs 계수 정렬 vs 버킷 정렬**

이 세 가지 정렬 알고리즘은 모두 버킷이라는 개념을 이용하지만, 버킷을 사용하는 방식에는 뚜렷한 차이가 있습니다.

- 기수 정렬: 키 값의 각 자리 숫자에 따라 버킷을 배정합니다
- 계수 정렬: 각 버킷에 단일 키 값만 저장합니다
- 버킷 정렬: 각 버킷에 일정 범위의 값을 저장합니다

## 참고 글

- [정렬 알고리즘 총정리 (이 글의 주요 참고 출처)](https://www.cnblogs.com/guoyaohua/p/8600214.html) (중국어 글)
- <https://en.wikipedia.org/wiki/Sorting_algorithm>
- <https://sort.hust.cc/>

## 면접 복습 핵심

정렬 알고리즘 면접에서 보통 10가지 정렬을 전부 손으로 작성하라고 요구하지는 않지만, 복잡도, 안정성, 제자리 정렬 여부, 적용 상황은 설명할 수 있어야 합니다.

| 정렬 알고리즘 | 평균 시간 복잡도        | 최악 시간 복잡도         | 공간 복잡도                 | 안정성                   | 제자리 여부 |
| ------------- | ----------------------- | ------------------------ | --------------------------- | ------------------------ | ----------- |
| 버블 정렬     | `O(n^2)`                | `O(n^2)`                 | `O(1)`                      | 안정                     | 예          |
| 선택 정렬     | `O(n^2)`                | `O(n^2)`                 | `O(1)`                      | 불안정                   | 예          |
| 삽입 정렬     | `O(n^2)`                | `O(n^2)`                 | `O(1)`                      | 안정                     | 예          |
| 병합 정렬     | `O(nlogn)`              | `O(nlogn)`               | `O(n)`                      | 안정                     | 아니요      |
| 퀵 정렬       | `O(nlogn)`              | `O(n^2)`                 | 평균 `O(logn)`, 최악 `O(n)` | 불안정                   | 예          |
| 힙 정렬       | `O(nlogn)`              | `O(nlogn)`               | `O(1)`                      | 불안정                   | 예          |
| 계수 정렬     | `O(n+k)`                | `O(n+k)`                 | `O(n+k)`                    | 안정                     | 아니요      |
| 버킷 정렬     | 데이터 분포에 따라 다름 | 버킷 내 정렬에 따라 다름 | `O(n+k)`                    | 버킷 내 정렬에 따라 다름 | 아니요      |
| 기수 정렬     | `O(d(n+r))`             | `O(d(n+r))`              | `O(n+r)`                    | 안정                     | 아니요      |

자주 나오는 추가 질문:

- 퀵 정렬은 왜 최악이 `O(n^2)`인가? 퇴화 확률은 어떻게 낮추는가? pivot을 무작위로 고르거나 median-of-three를 쓸 수 있습니다.
- 병합 정렬은 왜 안정적인가? 병합할 때 같은 요소는 왼쪽 요소를 먼저 취할 수 있기 때문입니다.
- 힙 정렬은 왜 불안정한가? 힙 조정과 교환이 같은 요소들의 원래 순서를 흐트러뜨릴 수 있기 때문입니다.
- 삽입 정렬은 언제 성능이 좋은가? 배열이 거의 정렬되어 있고 규모가 크지 않을 때입니다.
- 계수 정렬, 버킷 정렬, 기수 정렬은 왜 범용 정렬이 아닌가? 데이터 범위, 분포 또는 자릿수에 의존하기 때문입니다.

## Java 코드 템플릿

정렬 면접에서 가장 자주 손으로 작성하게 되는 것은 퀵 정렬과 병합 정렬입니다. 퀵 정렬은 분할 경계에 특히 주의해야 하며, 다음은 흔한 작성 방식입니다.

```java
void quickSort(int[] nums, int left, int right) {
    if (left >= right) {
        return;
    }
    int pivotIndex = partition(nums, left, right);
    quickSort(nums, left, pivotIndex - 1);
    quickSort(nums, pivotIndex + 1, right);
}

int partition(int[] nums, int left, int right) {
    int pivot = nums[right];
    int less = left;
    for (int i = left; i < right; i++) {
        if (nums[i] <= pivot) {
            swap(nums, less, i);
            less++;
        }
    }
    swap(nums, less, right);
    return less;
}

void swap(int[] nums, int i, int j) {
    int temp = nums[i];
    nums[i] = nums[j];
    nums[j] = temp;
}
```

정렬된 배열 때문에 퀵 정렬이 퇴화할까 걱정된다면, 분할 전에 pivot을 무작위로 선택해 `right` 위치로 교환하면 됩니다.

```java
int randomIndex = left + new Random().nextInt(right - left + 1);
swap(nums, randomIndex, right);
```

## 과정 도식과 경계 사례

퀵 정렬의 한 번의 분할은 다음과 같이 이해할 수 있습니다.

```text
원래 배열 구간: [left ... right]
pivot: nums[right]를 선택
less: "pivot 이하 영역"의 다음 위치를 가리킴
i: left부터 right - 1까지 스캔

스캔이 끝난 뒤:
[left ... less - 1] <= pivot
[less ... right - 1] > pivot
pivot을 less로 교환하고, pivot의 좌우 양쪽을 각각 재귀 처리
```

손으로 작성하기 전에 다음 경계 사례를 먼저 확인해 보는 것이 좋습니다.

- 빈 배열이거나 요소가 하나뿐인 경우: 바로 반환합니다.
- 이미 정렬되었거나 역순인 경우: 처음이나 끝 요소를 pivot으로 고정해 고르면 퇴화하기 쉽습니다.
- 중복 요소가 많은 경우: 일반적인 2-way 분할은 이상적이지 않을 수 있으므로, 3-way 퀵 정렬을 알아 두면 좋습니다.
- 면접관이 안정성을 물을 때 퀵 정렬이 안정적이라고 말하면 안 됩니다. 일반 퀵 정렬은 요소를 교환하므로 같은 요소의 순서를 흐트러뜨립니다.
