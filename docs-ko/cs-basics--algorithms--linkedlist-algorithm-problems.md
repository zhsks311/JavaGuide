---
title: 자주 나오는 연결 리스트 알고리즘 문제 몇 가지
description: 연결 리스트 빈출 문제의 풀이 아이디어와 구현을 엄선해 소개합니다. 두 수 더하기, 뒤집기, 사이클 검출 등을 다루며 경계 조건 처리와 복잡도 분석을 강조합니다.
category: 컴퓨터 기초
tag:
  - 알고리즘
head:
  - - meta
    - name: keywords
      content: 연결 리스트 알고리즘,두 수 더하기,연결 리스트 뒤집기,사이클 검출,연결 리스트 병합,복잡도 분석
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/algorithms/linkedlist-algorithm-problems.md

<!-- markdownlint-disable MD024 -->

## 1. 두 수 더하기

### 문제 설명

> Leetcode: 비어 있지 않은 두 연결 리스트가 주어지며, 각각 음이 아닌 정수를 나타냅니다. 자릿수는 역순으로 저장되며, 각 노드에는 숫자 한 자리만 저장됩니다. 두 수를 더한 결과를 새로운 연결 리스트로 반환하세요.
>
> 숫자 0 자체를 제외하면, 두 수 모두 0으로 시작하지 않는다고 가정해도 됩니다.

예시:

```plain
입력: (2 -> 4 -> 3) + (5 -> 6 -> 4)
출력: 7 -> 0 -> 8
이유: 342 + 465 = 807
```

### 문제 분석

Leetcode 공식 상세 풀이 주소:

<https://leetcode-cn.com/problems/add-two-numbers/solution/>

> 헤드 노드를 조작해야 할 때는 더미 노드 dummy를 만들고 dummy->next로 실제 헤드 노드를 나타내는 것을 고려하세요. 이렇게 하면 헤드 노드가 비어 있는 경계 문제를 처리하지 않아도 됩니다.

변수로 올림수를 추적하면서, 가장 낮은 자릿수가 들어 있는 리스트의 맨 앞부터 시작해 자리별 덧셈을 시뮬레이션합니다.

![그림 1, 두 수 더하기 방법의 시각화: 342 + 465 = 807, 각 노드에는 숫자 하나가 들어 있고 숫자는 자릿수 역순으로 저장됩니다.](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/34910956.jpg)

### Solution

**먼저 가장 낮은 자릿수, 즉 리스트 l1과 l2의 맨 앞에서부터 더합니다. 올림수가 생기는 경우를 반드시 고려해야 합니다!**

```java
/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode(int x) { val = x; }
 * }
 */
 //https://leetcode-cn.com/problems/add-two-numbers/description/
class Solution {
public ListNode addTwoNumbers(ListNode l1, ListNode l2) {
    ListNode dummyHead = new ListNode(0);
    ListNode p = l1, q = l2, curr = dummyHead;
    //carry는 올림수를 나타냄
    int carry = 0;
    while (p != null || q != null) {
        int x = (p != null) ? p.val : 0;
        int y = (q != null) ? q.val : 0;
        int sum = carry + x + y;
        //올림수
        carry = sum / 10;
        //새 노드의 값은 sum % 10
        curr.next = new ListNode(sum % 10);
        curr = curr.next;
        if (p != null) p = p.next;
        if (q != null) q = q.next;
    }
    if (carry > 0) {
        curr.next = new ListNode(carry);
    }
    return dummyHead.next;
}
}
```

## 2. 연결 리스트 뒤집기

### 문제 설명

> 검지 Offer: 연결 리스트를 입력받아, 리스트를 뒤집은 뒤 리스트의 모든 원소를 출력하세요.

![연결 리스트 뒤집기](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/81431871.jpg)

### 문제 분석

이 알고리즘 문제를 쉽게 말하면, 뒤에 있는 노드가 앞에 있는 노드를 가리키게 만드는 것입니다! 아래 코드에서는 next 노드를 하나 정의했는데, 이 노드는 뒤집을 차례인 노드를 저장해 두어 연결 리스트가 "끊어지는" 것을 막는 역할을 합니다.

### Solution

```java
public class ListNode {
  int val;
  ListNode next = null;

  ListNode(int val) {
    this.val = val;
  }
}
```

```java
/**
 *
 * @author Snailclimb
 * @date 2018년 9월 19일
 * @Description: 단일 연결 리스트 뒤집기
 */
public class Solution {

  public ListNode ReverseList(ListNode head) {

    ListNode next = null;
    ListNode pre = null;

    while (head != null) {
      // 뒤집을 차례인 노드를 저장
      next = head.next;
      // 뒤집을 노드가 이미 뒤집힌 이전 노드를 가리키게 함(참고: 첫 번째 뒤집기에서는 null을 가리킴)
      head.next = pre;
      // 이미 맨 앞으로 뒤집힌 이전 노드
      pre = head;
      // 리스트 끝 방향으로 계속 이동
      head = next;
    }
    return pre;
  }

}
```

테스트 방법:

```java
  public static void main(String[] args) {

    ListNode a = new ListNode(1);
    ListNode b = new ListNode(2);
    ListNode c = new ListNode(3);
    ListNode d = new ListNode(4);
    ListNode e = new ListNode(5);
    a.next = b;
    b.next = c;
    c.next = d;
    d.next = e;
    new Solution().ReverseList(a);
    while (e != null) {
      System.out.println(e.val);
      e = e.next;
    }
  }
```

출력:

```plain
5
4
3
2
1
```

## 3. 연결 리스트의 뒤에서 k번째 노드

### 문제 설명

> 검지 Offer: 연결 리스트를 입력받아, 이 리스트의 뒤에서 k번째 노드를 출력하세요.

### 문제 분석

> **연결 리스트의 뒤에서 k번째 노드는 앞에서 세면 (L-K+1)번째 노드입니다. 이 점만 알면 이 문제는 거의 해결된 것입니다!**

먼저 노드(포인터) 두 개를 사용합니다. 하나의 노드 node1이 먼저 달리기 시작해 k-1개의 노드를 지나면, 다른 노드 node2가 달리기 시작합니다. node1이 끝까지 도달했을 때 node2가 가리키는 노드가 뒤에서 k번째 노드, 즉 앞에서 (L-K+1)번째 노드입니다.

### Solution

```java
/*
public class ListNode {
    int val;
    ListNode next = null;

    ListNode(int val) {
        this.val = val;
    }
}*/

// 시간 복잡도 O(n), 한 번 순회로 충분
// https://www.nowcoder.com/practice/529d3ae5a407492994ad2a246518148a?tpId=13&tqId=11167&tPage=1&rp=1&ru=/ta/coding-interviews&qru=/ta/coding-interviews/question-ranking
public class Solution {
  public ListNode FindKthToTail(ListNode head, int k) {
    // 연결 리스트가 비어 있거나 k가 0 이하인 경우
    if (head == null || k <= 0) {
      return null;
    }
    // 헤드 노드를 가리키는 노드 두 개를 선언
    ListNode node1 = head, node2 = head;
    // 노드의 개수를 기록
    int count = 0;
    // k 값을 기록(나중에 사용)
    int index = k;
    // p 포인터가 먼저 달리면서 노드 수를 기록하고, node1이 k-1개의 노드를 지나면 node2가 달리기 시작함,
    // node1이 끝까지 도달했을 때 node2가 가리키는 노드가 뒤에서 k번째 노드
    while (node1 != null) {
      node1 = node1.next;
      count++;
      if (k < 1) {
        node2 = node2.next;
      }
      k--;
    }
    // 노드 개수가 구하려는 뒤에서 k번째보다 작으면 null 반환
    if (count < index)
      return null;
    return node2;

  }
}
```

## 4. 연결 리스트의 뒤에서 N번째 노드 삭제하기

> Leetcode: 연결 리스트가 주어졌을 때, 리스트의 뒤에서 n번째 노드를 삭제하고 헤드 노드를 반환하세요.

**예시:**

```plain
연결 리스트가 주어짐: 1->2->3->4->5, n = 2.

뒤에서 두 번째 노드를 삭제하면 연결 리스트는 1->2->3->5가 됩니다.

```

**설명:**

주어지는 n은 항상 유효하다고 보장됩니다.

**심화:**

한 번의 스캔으로 구현할 수 있나요?

이 문제는 LeetCode에 상세한 풀이가 있으니 LeetCode를 참고하세요.

### 문제 분석

이 문제는 다른 문제로 쉽게 바꿀 수 있습니다. 리스트의 맨 앞에서부터 세어 (L - n + 1)번째 노드를 삭제하는 문제이며, 여기서 L은 리스트의 길이입니다. 리스트의 길이 L만 알아내면 문제는 쉽게 풀립니다.

![그림 1. 리스트에서 L - n + 1번째 원소 삭제하기](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/94354387.jpg)

### Solution

**두 번 순회하는 방법**

먼저 보조용으로 **더미 노드**를 하나 추가합니다. 이 노드는 리스트의 맨 앞에 위치합니다. 더미 노드는 리스트에 노드가 하나뿐이거나 리스트의 헤드를 삭제해야 하는 등 일부 극단적인 경우를 단순화하는 데 쓰입니다. 첫 번째 순회에서 리스트의 길이 L을 구합니다. 그런 다음 더미 노드를 가리키는 포인터를 하나 두고, 이를 이동시키며 리스트를 순회해 (L - n)번째 노드에 도달할 때까지 진행합니다. **(L - n)번째 노드의 next 포인터를 (L - n + 2)번째 노드에 다시 연결하면 알고리즘이 완성됩니다.**

```java
/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode(int x) { val = x; }
 * }
 */
// https://leetcode-cn.com/problems/remove-nth-node-from-end-of-list/description/
public class Solution {
  public ListNode removeNthFromEnd(ListNode head, int n) {
    // 더미 노드, 더미 노드는 리스트에 노드가 하나뿐이거나 리스트의 헤드를 삭제해야 하는 등 일부 극단적인 경우를 단순화하는 데 쓰임
    ListNode dummy = new ListNode(0);
    // 더미 노드가 헤드 노드를 가리키게 함
    dummy.next = head;
    // 연결 리스트 길이를 저장
    int length = 0;
    ListNode len = head;
    while (len != null) {
      length++;
      len = len.next;
    }
    length = length - n;
    ListNode target = dummy;
    // L-n 위치의 노드를 찾음
    while (length > 0) {
      target = target.next;
      length--;
    }
    // (L - n)번째 노드의 next 포인터를 (L - n + 2)번째 노드에 다시 연결
    target.next = target.next.next;
    return dummy.next;
  }
}
```

**심화: 한 번 순회하는 방법**

> 연결 리스트의 뒤에서 N번째 노드는 앞에서 세면 (L - n + 1)번째 노드입니다.

사실 이 방법은 위의 네 번째 문제에서 "연결 리스트의 뒤에서 k번째 노드"를 찾을 때 쓴 아이디어와 같습니다. **기본 아이디어는 다음과 같습니다.** 노드 두 개 node1, node2를 정의하고, node1이 먼저 달립니다. node1이 (n+1)번째 노드까지 갔을 때 node2가 달리기 시작합니다. node1이 마지막 노드에 도달했을 때 node2가 있는 위치가 (L - n)번째 노드(L은 연결 리스트의 전체 길이, 즉 뒤에서 (n + 1)번째 노드)입니다.

```java
/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode(int x) { val = x; }
 * }
 */
public class Solution {
  public ListNode removeNthFromEnd(ListNode head, int n) {

    ListNode dummy = new ListNode(0);
    dummy.next = head;
    // 헤드 노드를 가리키는 노드 두 개를 선언
    ListNode node1 = dummy, node2 = dummy;

    // node1 노드가 먼저 달리고, node1 노드가 n번째 노드까지 갔을 때 node2 노드가 달리기 시작
    // node1 노드가 마지막 노드에 도달했을 때 node2 노드가 있는 위치가 (L-n)번째 노드, 즉 뒤에서 n+1번째 노드(L은 전체 연결 리스트 길이)
    while (node1 != null) {
      node1 = node1.next;
      if (n < 1 && node1 != null) {
        node2 = node2.next;
      }
      n--;
    }

    node2.next = node2.next.next;

    return dummy.next;

  }
}
```

## 5. 정렬된 두 연결 리스트 병합하기

### 문제 설명

> 검지 Offer: 단조 증가하는 연결 리스트 두 개를 입력받아, 두 리스트를 합친 리스트를 출력하세요. 물론 합쳐진 리스트는 단조 비감소 규칙을 만족해야 합니다.

### 문제 분석

다음과 같이 분석할 수 있습니다.

1. 연결 리스트 A, B가 있다고 가정합니다.
2. A의 헤드 노드 A1의 값과 B의 헤드 노드 B1의 값을 비교하고, A1이 더 작다면 A1이 헤드 노드가 됩니다.
3. A2를 다시 B1과 비교하고, B1이 더 작다면 A1이 B1을 가리킵니다.
4. A2를 다시 B2와 비교합니다.
5. 이렇게 계속 반복하면 됩니다. 이해하기 어렵지 않을 것입니다.

재귀 방식으로 구현하는 것을 생각해 봅시다!

### Solution

**재귀 버전:**

```java
/*
public class ListNode {
    int val;
    ListNode next = null;

    ListNode(int val) {
        this.val = val;
    }
}*/
//https://www.nowcoder.com/practice/d8b6b4358f774294a89de2a6ac4d9337?tpId=13&tqId=11169&tPage=1&rp=1&ru=/ta/coding-interviews&qru=/ta/coding-interviews/question-ranking
public class Solution {
  public ListNode Merge(ListNode list1, ListNode list2) {
    if (list1 == null) {
      return list2;
    }
    if (list2 == null) {
      return list1;
    }
    if (list1.val <= list2.val) {
      list1.next = Merge(list1.next, list2);
      return list1;
    } else {
      list2.next = Merge(list1, list2.next);
      return list2;
    }
  }
}
```

## 면접 복습 핵심

연결 리스트 문제의 코드는 보통 길지 않지만, 포인터를 갱신하는 순서를 틀리기 쉽습니다. 면접 전에 최소한 4가지 템플릿(더미 헤드 노드, 연결 리스트 뒤집기, 빠른/느린 포인터, 연결 리스트 병합)은 익혀 두어야 합니다.

| 템플릿             | 적합한 문제 유형                                  | 핵심                                       |
| ------------------ | ------------------------------------------------- | ------------------------------------------ |
| 더미 헤드 노드     | 노드 삭제, 리스트 병합, 헤드 노드가 바뀔 수 있는 경우 | `dummy.next`를 반환                     |
| 연결 리스트 뒤집기 | 전체 뒤집기, 구간 뒤집기, K개씩 묶어 뒤집기       | `next`를 저장한 뒤 `cur.next`를 변경       |
| 빠른/느린 포인터   | 사이클 검출, 뒤에서 K번째, 중간 노드              | 먼저 `fast`와 `fast.next`를 판단           |
| 연결 리스트 병합   | 정렬된 두 리스트, 정렬된 K개 리스트               | 재귀 또는 반복, 끝에 남은 리스트를 이어 붙이는 것에 주의 |

연결 리스트 뒤집기의 반복 템플릿은 완전히 익혀 두는 것을 권장합니다.

```java
ListNode reverseList(ListNode head) {
    ListNode prev = null;
    ListNode cur = head;
    while (cur != null) {
        ListNode next = cur.next;
        cur.next = prev;
        prev = cur;
        cur = next;
    }
    return prev;
}
```

## 과정 도식과 경계 사례

연결 리스트를 뒤집을 때의 핵심은 먼저 `next`를 저장한 뒤 `cur.next`를 수정하는 것입니다. 아래의 포인터 변화로 기억하면 됩니다.

```text
초기: prev = null, cur = head

매 라운드:
next = cur.next
cur.next = prev
prev = cur
cur = next

종료: cur == null, prev가 새 헤드 노드를 가리킴
```

노드 삭제나 리스트 병합 같은 문제에서는 더미 헤드 노드를 우선 고려하세요.

```java
ListNode dummy = new ListNode(0);
dummy.next = head;
// 중간에서는 dummy 뒤의 연결 리스트를 일관되게 조작
return dummy.next;
```

실수하기 쉬운 부분은 다음과 같습니다.

- 뒤에서 N번째 노드를 삭제할 때, 더미 헤드 노드를 쓰면 헤드 노드를 삭제하는 경우를 일관되게 처리할 수 있습니다.
- 구간 뒤집기에서는 구간 바로 앞의 노드와 구간 바로 뒤의 노드를 먼저 저장해야 합니다.
- 연결 리스트에 사이클이 있는지 판단할 때 반복 조건은 `fast != null && fast.next != null`입니다.
- 재귀로 리스트를 병합하면 코드가 짧지만, 리스트가 매우 길면 재귀 스택 위험이 있을 수 있습니다.
- 빈 리스트, 노드가 하나뿐인 리스트, 헤드 노드 삭제, 꼬리 노드 삭제는 각각 따로 점검해야 합니다.
