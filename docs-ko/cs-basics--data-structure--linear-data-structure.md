---
title: 선형 데이터 구조 상세 설명 (배열, 연결 리스트, 스택, 큐)
description: 배열/연결 리스트/스택/큐의 특성과 연산을 정리하고, 복잡도 분석과 대표적인 활용 사례를 통해 선형 구조의 선택과 구현을 익힙니다.
category: 컴퓨터 기초
tag:
  - 데이터 구조
head:
  - - meta
    - name: keywords
      content: 배열,연결 리스트,스택,큐,덱,복잡도 분석,임의 접근,삽입 삭제
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/data-structure/linear-data-structure.md

# 선형 데이터 구조

## 1. 배열

**배열(Array)** 은 매우 흔한 데이터 구조입니다. 같은 타입의 요소(element)로 이루어져 있고, 연속된 메모리 블록 하나를 사용해 저장합니다.

요소의 인덱스(index)를 이용해 그 요소에 대응하는 저장 주소를 바로 계산할 수 있습니다.

배열의 특징은 **임의 접근을 제공**하며 용량이 제한되어 있다는 것입니다.

```java
배열의 길이가 n이라고 가정한다.
접근: O(1) //특정 위치의 요소에 접근
삽입: O(n) //최악의 경우는 배열의 맨 앞에 삽입하여 모든 요소를 이동해야 할 때 발생
삭제: O(n) //최악의 경우는 배열의 맨 앞을 삭제하여 첫 번째 요소 뒤의 모든 요소를 이동해야 할 때 발생
```

![배열](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/array.png)

## 2. 연결 리스트

### 2.1. 연결 리스트 소개

**연결 리스트(LinkedList)** 는 선형 테이블이지만 데이터를 선형 순서대로 저장하지 않으며, 연속된 메모리 공간을 사용해 데이터를 저장하지도 않습니다.

연결 리스트의 삽입과 삭제 연산의 복잡도는 O(1)이며, 대상 위치 요소의 이전 요소만 알면 됩니다. 하지만 노드를 찾거나 특정 위치의 노드에 접근할 때의 복잡도는 O(n)입니다.

연결 리스트 구조를 사용하면 배열이 데이터 크기를 미리 알아야 한다는 단점을 극복할 수 있고, 컴퓨터 메모리 공간을 충분히 활용해 유연한 동적 메모리 관리를 구현할 수 있습니다. 다만 연결 리스트가 공간을 절약해 주는 것은 아니며, 연결 리스트의 각 노드가 다른 노드를 가리키는 포인터도 함께 저장하므로 배열보다 더 많은 공간을 차지합니다. 이 밖에도 연결 리스트에는 배열의 임의 읽기라는 장점이 없습니다.

### 2.2. 연결 리스트 분류

**흔한 연결 리스트 분류:**

1. 단일 연결 리스트
2. 이중 연결 리스트
3. 원형 연결 리스트
4. 이중 원형 연결 리스트

```java
연결 리스트에 n개의 요소가 있다고 가정한다.
접근: O(n) //특정 위치의 요소에 접근
삽입 삭제: O(1) //삽입할 요소의 위치를 알고 있어야 함
```

#### 2.2.1. 단일 연결 리스트

**단일 연결 리스트**는 방향이 하나뿐인 연결 리스트로, 노드에 뒤쪽 노드를 가리키는 후속 포인터 next가 하나만 있습니다. 따라서 이런 연결 리스트 데이터 구조는 보통 물리 메모리상에서 연속되지 않습니다. 첫 번째 노드를 헤드 노드라고 부르는 것이 관례이며, 연결 리스트에는 보통 어떤 값도 저장하지 않는 head 노드(헤드 노드)가 하나 있어서 이 헤드 노드를 통해 연결 리스트 전체를 순회할 수 있습니다. 마지막 노드(테일 노드)는 보통 null을 가리킵니다.

![단일 연결 리스트](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/single-linkedlist.png)

#### 2.2.2. 원형 연결 리스트

**원형 연결 리스트**는 사실 특수한 단일 연결 리스트이며, 단일 연결 리스트와 달리 원형 연결 리스트의 마지막 노드는 null이 아니라 연결 리스트의 헤드 노드를 가리킵니다.

![원형 연결 리스트](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/circular-linkedlist.png)

#### 2.2.3. 이중 연결 리스트

**이중 연결 리스트**는 포인터를 두 개 가지며, prev는 이전 노드를, next는 다음 노드를 가리킵니다.

![이중 연결 리스트](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/bidirectional-linkedlist.png)

#### 2.2.4. 이중 원형 연결 리스트

**이중 원형 연결 리스트**는 마지막 노드의 next가 head를 가리키고 head의 prev가 마지막 노드를 가리켜 하나의 고리를 이룹니다.

![이중 원형 연결 리스트](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/bidirectional-circular-linkedlist.png)

### 2.3. 활용 시나리오

- 임의 접근을 지원해야 한다면 연결 리스트로는 할 수 없습니다.
- 저장할 데이터 요소의 개수가 정해져 있지 않고 데이터를 자주 추가하거나 삭제해야 한다면 연결 리스트를 사용하는 것이 적합합니다.
- 저장할 데이터 요소의 개수가 정해져 있고 데이터를 자주 추가하거나 삭제할 필요가 없다면 배열을 사용하는 것이 적합합니다.

### 2.4. 배열 vs 연결 리스트

- 배열은 임의 접근을 지원하지만 연결 리스트는 지원하지 않습니다.
- 배열은 연속된 메모리 공간을 사용하므로 CPU의 캐시 메커니즘에 친화적이지만, 연결 리스트는 그 반대입니다.
- 배열의 크기는 고정이지만 연결 리스트는 본질적으로 동적 확장을 지원합니다. 선언한 배열이 너무 작으면 더 큰 메모리 공간을 따로 할당해 배열 요소를 담고 원래 배열을 복사해 넣어야 하는데, 이 작업은 비교적 시간이 많이 듭니다!

## 3. 스택

### 3.1. 스택 소개

**스택(Stack)** 은 정렬된 선형 데이터 집합의 한쪽 끝(스택 최상단 top이라고 함)에서만 데이터 추가(push)와 제거(pop)를 허용합니다. 따라서 **후입선출(LIFO, Last In First Out)** 원리로 동작합니다. **스택에서 push와 pop 연산은 모두 스택 최상단에서 일어납니다.**

스택은 보통 1차원 배열이나 연결 리스트로 구현하며, 배열로 구현한 스택을 **순차 스택**, 연결 리스트로 구현한 스택을 **연결 스택**이라고 합니다.

```java
스택에 n개의 요소가 있다고 가정한다.
접근: O(n) //최악의 경우
삽입 삭제: O(1) //최상단에서 요소를 삽입하고 삭제
```

![스택의 후입선출 구조 도식](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/stack.png)

### 3.2. 스택의 대표적인 활용 시나리오

처리할 데이터가 한쪽 끝에서의 삽입과 삭제만 관련되고 **후입선출(LIFO, Last In First Out)** 특성을 만족한다면 스택 데이터 구조를 사용할 수 있습니다.

#### 3.2.1. 브라우저의 뒤로 가기와 앞으로 가기 기능 구현

스택 두 개(Stack1과 Stack2)만 있으면 이 기능을 구현할 수 있습니다. 예를 들어 1, 2, 3, 4 네 페이지를 순서대로 봤다면 1, 2, 3, 4 네 페이지를 차례로 Stack1에 push합니다. 2번 페이지를 다시 보고 싶어 뒤로 가기 버튼을 누르면 4, 3 두 페이지를 차례로 Stack1에서 pop하고 Stack2에 push합니다. 다시 3번 페이지로 돌아가고 싶어 앞으로 가기 버튼을 누르면 3번 페이지를 Stack2에서 pop하고 Stack1에 push합니다. 예시 그림은 다음과 같습니다.

![두 개의 스택으로 브라우저 뒤로 가기와 앞으로 가기 기능 구현](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/stack-browser-back-forward.png)

#### 3.2.2. 기호가 짝을 이루는지 검사

> `'('`, `')'`, `'{'`, `'}'`, `'['`, `']'`만 포함하는 문자열이 주어졌을 때, 이 문자열이 유효한지 판단하세요.
>
> 유효한 문자열은 다음을 만족해야 합니다.
>
> 1. 열린 괄호는 같은 종류의 닫는 괄호로 닫혀야 합니다.
> 2. 열린 괄호는 올바른 순서로 닫혀야 합니다.
>
> 예를 들어 "()", "()[]{}", "{[]}"는 유효한 문자열이고, "(]", "([)]"는 그렇지 않습니다.

이 문제는 사실 Leetcode의 문제 하나이며, 스택 `Stack`을 이용해 해결할 수 있습니다.

1. 먼저 괄호 사이의 대응 규칙을 `Map`에 저장합니다. 이 부분은 의심의 여지가 없을 것입니다.
2. 스택을 하나 만듭니다. 문자열을 순회하면서 문자가 열린 괄호이면 곧바로 `stack`에 넣고, 아니면 `stack`의 최상단 요소와 이 괄호를 비교해 같지 않으면 바로 false를 반환합니다. 순회가 끝났을 때 `stack`이 비어 있으면 `true`를 반환합니다.

```java
public boolean isValid(String s){
    // 괄호 사이의 대응 규칙
    HashMap<Character, Character> mappings = new HashMap<Character, Character>();
    mappings.put(')', '(');
    mappings.put('}', '{');
    mappings.put(']', '[');
    Stack<Character> stack = new Stack<Character>();
    char[] chars = s.toCharArray();
    for (int i = 0; i < chars.length; i++) {
        if (mappings.containsKey(chars[i])) {
            char topElement = stack.empty() ? '#' : stack.pop();
            if (topElement != mappings.get(chars[i])) {
                return false;
            }
        } else {
            stack.push(chars[i]);
        }
    }
    return stack.isEmpty();
}
```

#### 3.2.3. 문자열 뒤집기

문자열의 각 문자를 먼저 스택에 넣었다가 꺼내기만 하면 됩니다.

#### 3.2.4. 함수 호출 관리

가장 마지막에 호출된 함수가 먼저 실행을 마쳐야 하므로 스택의 **후입선출(LIFO, Last In First Out)** 특성에 부합합니다.
예를 들어 재귀 함수 호출은 스택으로 구현할 수 있으며, 재귀 호출이 일어날 때마다 매개변수와 반환 주소를 스택에 push합니다.

#### 3.2.5 깊이 우선 순회(DFS)

깊이 우선 탐색 과정에서 스택은 탐색 경로를 저장하는 데 쓰여, 이전 단계로 백트래킹할 수 있게 합니다.

### 3.3. 스택의 구현

스택은 배열로도, 연결 리스트로도 구현할 수 있습니다. 배열 기반이든 연결 리스트 기반이든 push와 pop의 시간 복잡도는 모두 O(1)입니다.

아래에서는 배열로 스택을 구현하며, 이 스택은 `push()`, `pop()`(최상단 요소를 반환하고 꺼냄), `peek()`(최상단 요소를 반환하되 꺼내지 않음), `isEmpty()`, `size()` 같은 기본 메서드를 갖습니다.

> 참고: push하기 전에 항상 스택의 용량이 충분한지 판단하고, 부족하면 `Arrays.copyOf()`로 확장합니다.

```java
public class MyStack {
    private int[] storage;//스택의 요소를 저장하는 배열
    private int capacity;//스택의 용량
    private int count;//스택의 요소 수
    private static final int GROW_FACTOR = 2;

    //초기 용량이 없는 생성자. 기본 용량은 8
    public MyStack() {
        this.capacity = 8;
        this.storage=new int[8];
        this.count = 0;
    }

    //초기 용량이 있는 생성자
    public MyStack(int initialCapacity) {
        if (initialCapacity < 1)
            throw new IllegalArgumentException("Capacity too small.");

        this.capacity = initialCapacity;
        this.storage = new int[initialCapacity];
        this.count = 0;
    }

    //push
    public void push(int value) {
        if (count == capacity) {
            ensureCapacity();
        }
        storage[count++] = value;
    }

    //용량 크기 확보
    private void ensureCapacity() {
        int newCapacity = capacity * GROW_FACTOR;
        storage = Arrays.copyOf(storage, newCapacity);
        capacity = newCapacity;
    }

    //최상단 요소를 반환하고 pop
    public int pop() {
        if (count == 0)
            throw new IllegalArgumentException("Stack is empty.");
        count--;
        return storage[count];
    }

    //최상단 요소를 반환하되 pop하지 않음
    public int peek() {
        if (count == 0){
            throw new IllegalArgumentException("Stack is empty.");
        }else {
            return storage[count-1];
        }
    }

    //스택이 비어 있는지 판단
    public boolean isEmpty() {
        return count == 0;
    }

    //스택의 요소 개수 반환
    public int size() {
        return count;
    }

}
```

검증:

```java
MyStack myStack = new MyStack(3);
myStack.push(1);
myStack.push(2);
myStack.push(3);
myStack.push(4);
myStack.push(5);
myStack.push(6);
myStack.push(7);
myStack.push(8);
System.out.println(myStack.peek());//8
System.out.println(myStack.size());//8
for (int i = 0; i < 8; i++) {
    System.out.println(myStack.pop());
}
System.out.println(myStack.isEmpty());//true
myStack.pop();//오류: java.lang.IllegalArgumentException: Stack is empty.
```

## 4. 큐

### 4.1. 큐 소개

**큐(Queue)** 는 **선입선출(FIFO, First In, First Out)** 선형 테이블입니다. 실제 활용에서는 보통 연결 리스트나 배열로 구현하며, 배열로 구현한 큐를 **순차 큐**, 연결 리스트로 구현한 큐를 **연결 큐**라고 합니다. **큐는 후단(rear)에서만 삽입 연산, 즉 인큐(enqueue)를 하고 전단(front)에서만 삭제 연산, 즉 디큐(dequeue)를 할 수 있습니다.**

큐의 연산 방식은 스택과 비슷하며, 유일한 차이는 큐는 새 데이터를 후단에서만 추가할 수 있다는 점입니다.

```java
큐에 n개의 요소가 있다고 가정한다.
접근: O(n) //최악의 경우
삽입 삭제: O(1) //후단에서 삽입하고 전단에서 요소를 삭제
```

![큐](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/queue.png)

### 4.2. 큐 분류

#### 4.2.1. 단일 큐

단일 큐는 흔히 보는 큐로, 요소를 추가할 때마다 큐의 끝에 추가합니다. 단일 큐는 다시 **순차 큐(배열 구현)** 와 **연결 큐(연결 리스트 구현)** 로 나뉩니다.

**순차 큐에는 "가짜 오버플로(false overflow)" 문제, 즉 분명히 자리가 있는데도 요소를 추가할 수 없는 경우가 있습니다.**

아래 그림이 순차 큐라고 가정하고, 앞의 두 요소 1, 2를 디큐하고 요소 7, 8 두 개를 인큐한다고 해 봅시다. 인큐와 디큐 연산을 할 때 front와 rear는 계속 뒤로 이동하며, rear가 맨 끝까지 이동하면 배열에 여유 공간이 남아 있더라도 큐에 더 이상 데이터를 추가할 수 없습니다. 이 현상이 **"가짜 오버플로"** 입니다. 가짜 오버플로 문제 외에도, 아래 그림처럼 요소 8을 추가할 때 rear 포인터가 배열 밖으로 이동합니다(범위 초과).

> 요소가 하나뿐일 때 큐의 머리와 꼬리가 겹쳐 처리가 번거로워지는 것을 피하기 위해 포인터를 두 개 도입합니다. front 포인터는 큐의 머리 요소를, rear 포인터는 큐의 마지막 요소의 다음 위치를 가리키게 하면, front와 rear가 같을 때 이 큐는 요소가 하나 남은 것이 아니라 빈 큐입니다. ―― 출처: 『대화 데이터 구조』 (중국어 도서)

![순차 큐의 가짜 오버플로](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/seq-queue-false-overflow.png)

#### 4.2.2. 원형 큐

원형 큐는 순차 큐의 가짜 오버플로와 범위 초과 문제를 해결할 수 있습니다. 해결 방법은 처음부터 다시 시작하는 것이며, 이렇게 하면 머리와 꼬리가 이어진 고리가 형성되는데 이것이 원형 큐라는 이름의 유래입니다.

위의 그림을 다시 쓰면, rear 포인터가 배열 인덱스 0의 위치를 가리키게 하면 범위 초과 문제가 없습니다. 큐에 요소를 다시 추가할 때 rear는 뒤로 이동합니다.

![원형 큐](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/circular-queue.png)

순차 큐에서는 `front==rear`일 때 큐가 비어 있다고 했지만, 원형 큐에서는 그렇지 않아서 가득 찬 경우도 있을 수 있습니다(위 그림 참고). 해결 방법은 두 가지입니다.

1. 플래그 변수 `flag`를 두어, `front==rear`이고 `flag=0`이면 큐가 비어 있고, `front==rear`이고 `flag=1`이면 큐가 가득 찬 것으로 합니다.
2. 큐가 비어 있을 때는 `front==rear`이고, 큐가 가득 찰 때는 배열에 빈 위치가 하나 남도록 보장하며 rear가 이 빈 위치를 가리키게 합니다. 아래 그림과 같으며, 이때 큐가 가득 찼는지 판단하는 조건은 `(rear+1) % QueueSize==front`입니다.

#### 4.2.3 덱(Deque)

**덱(Deque, 양방향 큐)** 은 큐의 양쪽 끝에서 모두 삽입과 삭제를 할 수 있는 큐로, 단일 큐에 비해 더 유연합니다.

일반적으로 덱에는 `addFirst`, `addLast`, `removeFirst`, `removeLast` 연산을 수행할 수 있습니다.

#### 4.2.4 우선순위 큐

**우선순위 큐(Priority Queue)** 는 내부 구조로 보면 선형 데이터 구조가 아니며, 보통 힙으로 구현합니다.

1. 요소가 인큐될 때마다 우선순위 큐는 새 요소를 힙에 삽입하고 힙을 조정합니다.
2. 큐의 머리에서 디큐할 때 우선순위 큐는 힙 최상단 요소를 반환하고 힙을 조정합니다.

힙의 구체적인 구현은 [힙](https://javaguide.cn/cs-basics/data-structure/heap.html) 절을 참고하세요.

우선순위 큐는 큐의 머리가 현재 우선순위가 가장 높은(또는 가장 낮은) 요소라는 것만 보장하며, 내부 배열, 이터레이터, 컬렉션 전체가 전역적으로 정렬되어 있음을 보장하지는 않습니다. 큐의 머리를 꺼낸 뒤에야 다음 우선순위의 요소가 새로운 큐의 머리가 됩니다.

우선순위 큐는 보통 힙이라는 비선형 구조로 구현되지만, 큐 인터페이스를 통해 사용자에게 우선순위 순서대로 디큐하는 기능을 제공합니다. 여기서 "우선"은 디큐 순서만 설명하는 것이며, 컬렉션의 모든 요소가 자동으로 정렬된다는 뜻으로 이해해서는 안 됩니다.

### 4.3. 큐의 대표적인 활용 시나리오

일정한 순서에 따라 데이터를 처리해야 할 때 큐 데이터 구조의 사용을 고려할 수 있습니다.

- **블로킹 큐:** 블로킹 큐는 큐에 블로킹 연산을 추가한 큐로 볼 수 있습니다. 큐가 비어 있을 때는 디큐 연산이 블로킹되고, 큐가 가득 찼을 때는 인큐 연산이 블로킹됩니다. 블로킹 큐를 사용하면 "생산자 - 소비자" 모델을 쉽게 구현할 수 있습니다.
- **스레드 풀의 요청/작업 큐:** 스레드 풀에 유휴 스레드가 없을 때 스레드 자원을 요청하는 새 작업은 어떻게 처리될까요? 정답은 이 작업들이 작업 큐에 들어가 스레드 풀의 스레드가 한가해지기를 기다렸다가 큐에서 꺼내져 실행된다는 것입니다. 작업 큐는 무한 큐(연결 리스트 기반)와 유한 큐(배열 기반)로 나뉩니다. 무한 큐의 특징은 큐 용량이 이론적으로 제한이 없어 시스템 자원이 고갈될 때까지 작업이 계속 인큐될 수 있다는 것입니다. 예를 들어 `FixedThreadPool`이 사용하는 블로킹 큐 `LinkedBlockingQueue`의 기본 용량은 `Integer.MAX_VALUE`이므로 "무한 큐"로 볼 수 있습니다. 반면 유한 큐는 다릅니다. 큐가 가득 찬 상태에서 새 작업이 제출되면 큐가 더 이상 작업을 수용할 수 없으므로 스레드 풀은 이 작업들을 거부하고 `java.util.concurrent.RejectedExecutionException` 예외를 던집니다.
- **스택:** 덱은 스택의 모든 기능(`push`, `pop`, `peek`)을 구현할 수 있고, 관련 메서드가 `Deque` 인터페이스에 이미 정의되어 있습니다. `Stack`은 deprecated로 표시되지는 않았지만 비교적 오래된 `Vector`의 하위 클래스이며, JDK 문서는 스택 연산에 `Deque`와 그 구현체(예: `ArrayDeque`)를 우선 사용할 것을 권장합니다.
- **너비 우선 탐색(BFS):** 그래프의 너비 우선 탐색 과정에서 큐는 방문할 노드를 저장하는 데 쓰여, 레벨 순서대로 그래프의 노드를 순회하도록 보장합니다.
- Linux 커널 프로세스 큐(우선순위에 따라 대기)
- 현실 속 파티, 플레이어의 재생 목록
- 메시지 큐
- 등등……

## 면접 복습 핵심

선형 구조는 알고리즘 문제와 Java 컬렉션의 기초이며, 면접에서는 배열, 연결 리스트, 스택, 큐를 함께 놓고 비교하는 경우가 많습니다.

| 구조        | 조회          | 삽입/삭제              | 대표적인 Java 타입     | 빈출 문제 유형               |
| ----------- | ------------- | ---------------------- | ---------------------- | ---------------------------- |
| 배열        | 인덱스로 `O(1)` | 중간 위치 `O(n)`     | `ArrayList` 내부 배열  | 이진 탐색, 투 포인터, 누적 합 |
| 연결 리스트 | `O(n)`        | 노드를 알고 있을 때 `O(1)` | `LinkedList`      | 연결 리스트 뒤집기, 빠른/느린 포인터, 연결 리스트 병합 |
| 스택        | 최상단 `O(1)` | 최상단 `O(1)`          | `ArrayDeque`           | 괄호 매칭, 모노토닉 스택, DFS |
| 큐          | 큐의 머리 `O(1)` | 인큐/디큐 `O(1)`    | `ArrayDeque`, 블로킹 큐 | BFS, 생산자 소비자, 작업 대기열 |

면접 질문에 답할 때 매우 유용한 포인트 몇 가지:

- 배열의 임의 접근이 빠른 이유는 메모리가 연속되어 있어 기준 주소와 인덱스로 주소를 바로 계산할 수 있기 때문입니다.
- 연결 리스트의 삽입과 삭제가 빠르다는 데는 전제가 있습니다. 조작할 위치의 노드를 이미 얻은 상태여야 하며, 먼저 탐색해야 한다면 전체적으로는 여전히 `O(n)`입니다.
- Java에서는 `Stack`을 계속 사용하는 것을 권장하지 않으며, 더 흔한 선택은 `Deque`, 예를 들어 `ArrayDeque`입니다.
- 큐는 실무에서 알고리즘의 BFS에만 쓰이는 것이 아니라 스레드 풀 작업 큐, 메시지 큐, Rate Limiting과 피크 완화 같은 시나리오에도 쓰입니다.
- 원형 큐의 핵심은 큐가 비었을 때와 가득 찼을 때를 구분하는 것이며, 흔한 방법은 위치 하나를 낭비하거나 요소 수를 별도로 관리하는 것입니다.

## 추천 연습 문제

- 배열: [704. 이진 탐색](https://leetcode.cn/problems/binary-search/), [26. 정렬된 배열에서 중복 제거](https://leetcode.cn/problems/remove-duplicates-from-sorted-array/)
- 연결 리스트: [206. 연결 리스트 뒤집기](https://leetcode.cn/problems/reverse-linked-list/), [19. 연결 리스트의 끝에서 N번째 노드 삭제](https://leetcode.cn/problems/remove-nth-node-from-end-of-list/)
- 스택: [20. 유효한 괄호](https://leetcode.cn/problems/valid-parentheses/), [739. 일일 온도](https://leetcode.cn/problems/daily-temperatures/)
- 큐: [102. 이진 트리의 레벨 순회](https://leetcode.cn/problems/binary-tree-level-order-traversal/), [239. 슬라이딩 윈도우 최댓값](https://leetcode.cn/problems/sliding-window-maximum/)
