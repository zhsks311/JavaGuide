---
title: 검지 Offer 일부 코딩 문제
description: 《검지 Offer》의 대표적인 코딩 문제를 엄선하고, 재귀와 반복 등 여러 접근 방식과 예시 코드를 제시해 빈출 문제 유형을 효율적으로 복습하도록 돕습니다.
category: 컴퓨터 기초
tag:
  - 알고리즘
head:
  - - meta
    - name: keywords
      content: 검지 Offer,피보나치,재귀,반복,연결 리스트,배열,면접 문제
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/algorithms/the-sword-refers-to-offer.md

# 검지 Offer 일부 코딩 문제

## 피보나치 수열

**문제 설명:**

피보나치 수열은 다들 알고 계실 것입니다. 정수 n을 입력받아 피보나치 수열의 n번째 항을 출력하세요. n<=39

**문제 분석:**

이 문제는 재귀 방식으로 풀 수 있는 것은 분명하지만, 큰 문제가 하나 있습니다. 재귀에서 대량의 중복 계산이 발생해 메모리 오버플로가 날 수 있다는 점입니다. 또 다른 방법으로 반복법이 있는데, fn1과 fn2로 계산 중간 결과를 저장해 재사용합니다. 아래에 두 방법의 예시 코드를 모두 제시하고 두 방법의 실행 시간도 비교해 보겠습니다.

**예시 코드:**

반복법 사용:

```java
int Fibonacci(int number) {
    if (number <= 0) {
        return 0;
    }
    if (number == 1 || number == 2) {
        return 1;
    }
    int first = 1, second = 1, third = 0;
    for (int i = 3; i <= number; i++) {
        third = first + second;
        first = second;
        second = third;
    }
    return third;
}
```

재귀 사용:

```java
public int Fibonacci(int n) {
    if (n <= 0) {
        return 0;
    }
    if (n == 1||n==2) {
        return 1;
    }

    return Fibonacci(n - 2) + Fibonacci(n - 1);
}
```

## 계단 점프 문제

**문제 설명:**

개구리 한 마리가 한 번에 계단 1칸을 오르거나 2칸을 오를 수 있습니다. 이 개구리가 n칸짜리 계단을 오르는 방법은 모두 몇 가지인지 구하세요.

**문제 분석:**

일반적인 분석 방법:

> a. 점프 방법이 1칸 또는 2칸 두 가지라고 할 때, 첫 번째로 1칸을 뛰었다고 가정하면 남은 계단은 n-1칸이고 방법의 수는 f(n-1)입니다;
> b. 첫 번째로 2칸을 뛰었다고 가정하면 남은 계단은 n-2칸이고 방법의 수는 f(n-2)입니다
> c. a, b의 가정으로부터 전체 방법의 수는 f(n) = f(n-1) + f(n-2)임을 얻을 수 있습니다
> d. 그리고 실제 상황으로부터, 계단이 1칸뿐일 때 f(1) = 1이고, 2칸뿐일 때 f(2) = 2임을 알 수 있습니다

규칙 찾기 방법:

> f(1) = 1, f(2) = 2, f(3) = 3, f(4) = 5이므로 f(n) = f(n-1) + f(n-2)라는 규칙을 정리할 수 있습니다. 그런데 왜 이런 규칙이 나올까요? 지금 계단이 6칸이라고 해 봅시다. 5번째 칸에서 한 칸을 뛰어 6번째 칸으로 갈 수 있으므로, 5번째 칸에 도달하는 방법의 수만큼 6번째 칸에 도달하는 방법이 있습니다. 또 4번째 칸에서 두 칸을 뛰어 6번째 칸으로 갈 수도 있으므로, 4번째 칸에 도달하는 방법의 수만큼 6번째 칸에 도달하는 방법이 있습니다. 3번째 칸에서 6번째 칸으로 가는 것 같은 다른 경우는 안 되므로, 결국 f(6) = f(5) + f(4)입니다. 이렇게 이해하면 무제한 계단 점프 문제도 쉽게 이해할 수 있습니다.

**따라서 이 문제는 사실 피보나치 수열 문제입니다.**

코드는 이전 문제의 코드를 조금만 수정하면 됩니다. 이전 문제와 유일하게 다른 점은 이 문제의 초기 요소가 1 2 3 5 8……이 되고, 이전 문제는 1 1 2 3 5……였다는 것입니다. 또 이 문제도 재귀로 풀 수 있지만 재귀는 효율이 너무 낮아서 여기서는 반복 방식의 코드만 제시했습니다.

**예시 코드:**

```java
int jumpFloor(int number) {
    if (number <= 0) {
        return 0;
    }
    if (number == 1) {
        return 1;
    }
    if (number == 2) {
        return 2;
    }
    int first = 1, second = 2, third = 0;
    for (int i = 3; i <= number; i++) {
        third = first + second;
        first = second;
        second = third;
    }
    return third;
}
```

## 무제한 계단 점프 문제

**문제 설명:**

개구리 한 마리가 한 번에 계단 1칸을 오르거나 2칸을 오를 수 있고……n칸까지도 오를 수 있습니다. 이 개구리가 n칸짜리 계단을 오르는 방법은 모두 몇 가지인지 구하세요.

**문제 분석:**

n>=2라고 가정하면, 첫 걸음에는 n가지 선택이 있습니다. 1칸 뛰기, 2칸 뛰기, ……, n칸 뛰기입니다
1칸을 뛰면 n-1칸이 남으므로 남은 방법의 수는 f(n-1)입니다
2칸을 뛰면 n-2칸이 남으므로 남은 방법의 수는 f(n-2)입니다
……
n-1칸을 뛰면 1칸이 남으므로 남은 방법의 수는 f(1)입니다
n칸을 뛰면 0칸이 남으므로 남은 방법의 수는 f(0)입니다
따라서 n>=2인 경우:
f(n)=f(n-1)+f(n-2)+...+f(1)
그리고 f(n-1)=f(n-2)+f(n-3)+...+f(1)이므로
f(n)=2\*f(n-1)이고, f(1)=1이므로 **f(n)=2^(number-1)**을 얻을 수 있습니다

**예시 코드:**

```java
int JumpFloorII(int number) {
    return 1 << --number;//2^(number-1)을 비트 시프트 연산으로 계산하면 더 빠름
}
```

**보충:**

Java에는 세 가지 시프트 연산자가 있습니다.

1. "<<": **왼쪽 시프트 연산자**, 2의 n제곱을 곱하는 것과 같습니다
2. ">>": **오른쪽 시프트 연산자**, 2의 n제곱으로 나누는 것과 같습니다
3. ">>>": **부호 없는 오른쪽 시프트 연산자**, 이동 전 최상위 비트가 0이든 1이든 오른쪽으로 이동한 뒤 왼쪽에 생긴 빈 자리를 0으로 채웁니다. >>와 비슷합니다.

```java
int a = 16;
int b = a << 2;//왼쪽으로 2 시프트, 16 * 2의 2제곱, 즉 16 * 4와 같음
int c = a >> 2;//오른쪽으로 2 시프트, 16 / 2의 2제곱, 즉 16 / 4와 같음
```

## 2차원 배열에서 찾기

**문제 설명:**

2차원 배열에서 각 행은 왼쪽에서 오른쪽으로 오름차순으로 정렬되어 있고, 각 열은 위에서 아래로 오름차순으로 정렬되어 있습니다. 이런 2차원 배열과 정수를 입력받아, 배열에 해당 정수가 있는지 판단하는 함수를 완성하세요.

**문제 해설:**

이 문제는 비교적 간단합니다. 우리가 생각해야 할 것은 어떻게 해야 가장 효율적인가입니다. 이해하기 쉬운 좋은 아이디어가 하나 있습니다.

> 행렬이 정렬되어 있으므로, 왼쪽 아래 모서리에서 보면 위로 갈수록 숫자가 작아지고 오른쪽으로 갈수록 숫자가 커집니다.
> 따라서 왼쪽 아래 모서리에서 찾기 시작해, 찾는 숫자가 왼쪽 아래 숫자보다 크면 오른쪽으로 이동하고
> 찾는 숫자가 왼쪽 아래 숫자보다 작으면 위로 이동합니다. 이렇게 하면 가장 빠르게 찾을 수 있습니다.

**예시 코드:**

```java
public boolean Find(int target, int [][] array) {
    //기본 아이디어: 왼쪽 아래에서 찾기 시작하면 가장 빠름
    int row = array.length-1;//행
    int column = 0;//열
    //행 번호가 0 이상이고 현재 열 번호가 전체 열 수보다 작을 때 루프 조건이 성립
    while((row >= 0)&& (column< array[0].length)){
        if(array[row][column] > target){
            row--;
        }else if(array[row][column] < target){
            column++;
        }else{
            return true;
        }
    }
    return false;
}
```

## 공백 치환하기

**문제 설명:**

문자열의 공백을 "%20"으로 바꾸는 함수를 구현하세요. 예를 들어 문자열이 We Are Happy.이면 치환 후 문자열은 We%20Are%20Happy가 됩니다.

**문제 분석:**

이 문제는 어렵지 않습니다. 반복문으로 문자열의 문자가 공백인지 판단해, 공백이면 append() 메서드로 "%20"을 덧붙이고 아니면 원래 문자를 그대로 덧붙이면 됩니다.

`String.replace()`로 리터럴 공백을 바로 치환할 수도 있으며, 한 줄 코드로 해결됩니다.

**예시 코드:**

일반적인 방법:

```java
public String replaceSpace(StringBuffer str) {
    StringBuffer out = new StringBuffer();
    for (int i = 0; i < str.toString().length(); i++) {
        char b = str.charAt(i);
        if(String.valueOf(b).equals(" ")){
            out.append("%20");
        }else{
            out.append(b);
        }
    }
    return out.toString();
}
```

한 줄 코드로 해결:

```java
public String replaceSpace(StringBuffer str) {
    return str.toString().replace(" ", "%20");
}
```

## 수의 정수 거듭제곱

**문제 설명:**

double 타입의 부동소수점 수 base와 int 타입의 정수 exponent가 주어졌을 때, base의 exponent제곱을 구하세요.

**문제 해설:**

이 문제는 **빠른 거듭제곱**을 사용할 수 있습니다. 두 가지 경계 조건을 중점적으로 처리해야 합니다. 밑이 0이고 지수가 음수일 때는 역수를 구할 수 없습니다. `Integer.MIN_VALUE`는 바로 부호를 바꾸면 오버플로가 나므로 먼저 지수를 `long`으로 변환해야 합니다.

"정확히 0인가"라는 비즈니스 조건은 `base == 0.0`으로 직접 판단하면 됩니다. epsilon 비교를 쓰면 매우 작지만 0이 아닌 밑을 0으로 잘못 판단하게 됩니다.

빠른 거듭제곱은 매 라운드 지수를 절반으로 줄입니다. 지수의 현재 비트가 1이면 현재 밑을 결과에 곱하고, 이어서 밑을 제곱하고 지수를 오른쪽으로 한 비트 시프트합니다. 시간 복잡도는 O(logn)입니다.

**시간 복잡도**: O(logn)

**예시 코드:**

```java
public class Solution {
    public double Power(double base, int exponent) {
        if (base == 0.0 && exponent < 0) {
            throw new ArithmeticException("zero cannot be raised to a negative exponent");
        }

        long exp = exponent;
        if (exp < 0) {
            base = 1.0 / base;
            exp = -exp;
        }

        double result = 1.0;
        while (exp > 0) {
            if ((exp & 1L) != 0) {
                result *= base;
            }
            base *= base;
            exp >>= 1;
        }
        return result;
    }
}
```

물론 이 문제는 단순한 방법인 누적 곱셈으로도 풀 수 있습니다. 다만 이 방법의 시간 복잡도는 O(n)이어서 앞의 방법보다 효율이 떨어집니다.

```java
// 누적 곱셈 사용
public double powerAnother(double base, int exponent) {
    if (base == 0.0 && exponent < 0) {
        throw new ArithmeticException("zero cannot be raised to a negative exponent");
    }
    long exp = exponent;
    if (exp < 0) {
        exp = -exp;
    }
    double result = 1.0;
    for (long i = 0; i < exp; i++) {
        result *= base;
    }
    if (exponent >= 0) {
        return result;
    }
    return 1.0 / result;
}
```

## 배열 순서를 조정해 홀수를 짝수 앞에 두기

**문제 설명:**

정수 배열을 입력받아, 배열 안의 숫자 순서를 조정해 모든 홀수가 배열의 앞부분에, 모든 짝수가 배열의 뒷부분에 오도록 하는 함수를 구현하세요. 또한 홀수끼리, 짝수끼리의 상대적인 위치는 변하지 않아야 합니다.

**문제 해설:**

이 문제는 해법이 꽤 많은데, 제가 이해하기 쉽다고 생각하는 방법을 하나 소개하겠습니다.
먼저 홀수의 개수를 세어 n이라고 하고, 같은 길이의 새 배열을 만든 뒤, 반복문으로 원래 배열의 요소가 짝수인지 홀수인지 판단합니다. 홀수이면 배열 인덱스 0의 위치부터 새 배열에 그 홀수를 추가하고, 짝수이면 배열 인덱스 n의 위치부터 새 배열에 그 짝수를 추가합니다.

**예시 코드:**

시간 복잡도 O(n), 공간 복잡도 O(n)인 알고리즘

```java
public class Solution {
    public void reOrderArray(int [] array) {
        //배열 길이가 0이거나 1이면 아무것도 하지 않고 바로 반환
        if(array.length==0||array.length==1)
            return;
        //oddCount: 홀수의 개수를 저장
        //oddBegin: 홀수를 배열 앞부분부터 추가
        int oddCount=0,oddBegin=0;
        //새 배열 생성
        int[] newArray=new int[array.length];
        //(배열 안의 홀수 개수)를 계산해 그 위치부터 요소를 추가
        for(int i=0;i<array.length;i++){
            if((array[i]&1)==1) oddCount++;
        }
        for(int i=0;i<array.length;i++){
            //수가 홀수이면 새 배열의 앞에서부터 요소를 추가
            //짝수이면 oddCount(배열 안의 홀수 개수) 위치부터 요소를 추가
            if((array[i]&1)==1)
                newArray[oddBegin++]=array[i];
            else newArray[oddCount++]=array[i];
        }
        for(int i=0;i<array.length;i++){
            array[i]=newArray[i];
        }
    }
}
```

## 연결 리스트의 뒤에서 k번째 노드

**문제 설명:**

연결 리스트를 입력받아, 이 리스트의 뒤에서 k번째 노드를 출력하세요

**문제 분석:**

**한 문장으로 요약하면:**
포인터 두 개 중 p1이 먼저 달리기 시작하고, p1이 k-1개의 노드를 지나면 다른 노드 p2가 달리기 시작합니다. p1이 끝까지 도달했을 때 p2가 가리키는 포인터가 뒤에서 k번째 노드입니다.

**아이디어의 간단한 이해:**
전제 가정: 연결 리스트의 노드 개수(길이)는 n입니다.
규칙 1: 뒤에서 k번째 노드를 찾으려면 앞으로 몇 걸음 가야 할까요? 예를 들어 뒤에서 첫 번째 노드는 n걸음을 가야 하고, 뒤에서 두 번째 노드는 어떨까요? 분명히 n-1걸음을 간 것입니다. 따라서 뒤에서 k번째 노드를 찾으려면 앞으로 n-k+1걸음을 가야 한다는 규칙을 찾을 수 있습니다.

**알고리즘 시작:**

1. 둘 다 head를 가리키는 포인터 p1과 p2를 두고, p1이 k-1걸음을 가면 멈춥니다. p2는 그전까지 계속 움직이지 않습니다.
2. p1의 다음 걸음은 k번째 걸음이며, 이때 p2도 함께 움직이기 시작합니다. 왜 이때 p2가 움직일까요? 아래 분석을 보세요.
3. p1이 연결 리스트의 끝에 도달했을 때, 즉 p1이 n걸음을 갔을 때를 봅시다. p2는 p1이 k-1걸음을 간 뒤에 움직이기 시작했으므로, p1과 p2는 항상 k-1걸음 차이가 납니다. 따라서 p1이 n걸음을 갔을 때 p2가 간 걸음은 n-(k-1)입니다. 즉 p2는 n-k+1걸음을 갔고, 이때 절묘하게도 p2는 규칙 1의 뒤에서 k번째 노드를 정확히 가리키게 됩니다.
   이렇게 하면 이해하기 쉽지 않나요?

**출제 의도:**

연결 리스트 + 코드의 견고성

**예시 코드:**

```java
/*
//연결 리스트 클래스
public class ListNode {
    int val;
    ListNode next = null;

    ListNode(int val) {
        this.val = val;
    }
}*/

//시간 복잡도 O(n), 한 번 순회로 충분
public class Solution {
    public ListNode FindKthToTail(ListNode head,int k) {
        ListNode pre=null,p=null;
        //두 포인터 모두 헤드 노드를 가리킴
        p=head;
        pre=head;
        //k 값을 기록
        int a=k;
        //노드의 개수를 기록
        int count=0;
        //p 포인터가 먼저 달리면서 노드 수를 기록하고, p 포인터가 k-1개의 노드를 지나면 pre 포인터가 달리기 시작함,
        //p 포인터가 끝까지 도달했을 때 pre가 가리키는 포인터가 뒤에서 k번째 노드
        while(p!=null){
            p=p.next;
            count++;
            if(k<1){
                pre=pre.next;
            }
            k--;
        }
        //노드 개수가 구하려는 뒤에서 k번째보다 작으면 null 반환
        if(count<a) return null;
        return pre;

    }
}
```

## 연결 리스트 뒤집기

**문제 설명:**

연결 리스트를 입력받아, 리스트를 뒤집은 뒤 리스트의 모든 요소를 출력하세요.

**문제 분석:**

연결 리스트의 아주 일반적인 문제입니다. 이 문제는 아이디어가 어렵지는 않지만, 직접 구현하려고 하면 어디서부터 손대야 할지 막막하게 느껴질 수 있습니다. 저는 다른 사람의 코드를 참고했습니다.
아이디어는 연결 리스트의 특징, 즉 앞 노드가 다음 노드를 가리킨다는 특징을 이용해 뒤에 있는 노드를 앞으로 옮기는 것입니다.
예를 들어 아래 그림처럼 1번 노드와 2번 노드의 위치를 서로 바꾸고, 3번 노드가 2번 노드를 가리키게 하고, 4번 노드가 3번 노드를 가리키게 하면 아래의 연결 리스트가 뒤집힙니다.

![연결 리스트를 뒤집을 때 인접 노드의 가리킴을 교환하는 과정](https://oss.javaguide.cn/p3-juejin/844773c7300e4373922bb1a6ae2a55a3~tplv-k3u1fbpfcp-zoom-1.png)

**출제 의도:**

연결 리스트 + 코드의 견고성

**예시 코드:**

```java
/*
public class ListNode {
    int val;
    ListNode next = null;

    ListNode(int val) {
        this.val = val;
    }
}*/
public class Solution {
    public ListNode ReverseList(ListNode head) {
       ListNode next = null;
       ListNode pre = null;
        while (head != null) {
              //뒤집을 차례인 노드를 저장
               next = head.next;
               //뒤집을 노드가 이미 뒤집힌 이전 노드를 가리키게 함
               head.next = pre;
               //이미 맨 앞으로 뒤집힌 이전 노드
               pre = head;
               //리스트 끝 방향으로 계속 이동
               head = next;
        }
        return pre;
    }
}
```

## 정렬된 두 연결 리스트 병합하기

**문제 설명:**

단조 증가하는 연결 리스트 두 개를 입력받아, 두 리스트를 합친 리스트를 출력하세요. 물론 합쳐진 리스트는 단조 비감소 규칙을 만족해야 합니다.

**문제 분석:**

다음과 같이 분석할 수 있습니다.

1. 연결 리스트 A, B가 있다고 가정합니다;
2. A의 헤드 노드 A1의 값과 B의 헤드 노드 B1의 값을 비교하고, A1이 더 작다면 A1이 헤드 노드가 됩니다;
3. A2를 다시 B1과 비교하고, B1이 더 작다면 A1이 B1을 가리킵니다;
4. A2를 다시 B2와 비교합니다……
   이렇게 계속 반복하면 됩니다. 이해하기 어렵지 않을 것입니다.

**출제 의도:**

연결 리스트 + 코드의 견고성

**예시 코드:**

비재귀 버전:

```java
/*
public class ListNode {
    int val;
    ListNode next = null;

    ListNode(int val) {
        this.val = val;
    }
}*/
public class Solution {
    public ListNode Merge(ListNode list1,ListNode list2) {
       //list1이 비어 있으면 바로 list2를 반환
       if(list1 == null){
            return list2;
        }
        //list2가 비어 있으면 바로 list1을 반환
        if(list2 == null){
            return list1;
        }
        ListNode mergeHead = null;
        ListNode current = null;
        //list1과 list2가 비어 있지 않을 때
        while(list1!=null && list2!=null){
            //더 작은 값을 헤드 노드로 선택
            if(list1.val <= list2.val){
                if(mergeHead == null){
                   mergeHead = current = list1;
                }else{
                   current.next = list1;
                    //다음에 다시 써야 하므로 current 노드에 list1 노드의 값을 저장
                   current = list1;
                }
                //list1이 다음 노드를 가리키게 함
                list1 = list1.next;
            }else{
                if(mergeHead == null){
                   mergeHead = current = list2;
                }else{
                   current.next = list2;
                     //다음에 다시 써야 하므로 current 노드에 list2 노드의 값을 저장
                   current = list2;
                }
                //list2가 다음 노드를 가리키게 함
                list2 = list2.next;
            }
        }
        if(list1 == null){
            current.next = list2;
        }else{
            current.next = list1;
        }
        return mergeHead;
    }
}
```

재귀 버전:

```java
public ListNode Merge(ListNode list1,ListNode list2) {
    if(list1 == null){
        return list2;
    }
    if(list2 == null){
        return list1;
    }
    if(list1.val <= list2.val){
        list1.next = Merge(list1.next, list2);
        return list1;
    }else{
        list2.next = Merge(list1, list2.next);
        return list2;
    }
}
```

## 두 개의 스택으로 큐 구현하기

**문제 설명:**

두 개의 스택으로 큐를 구현해 큐의 Push와 Pop 연산을 완성하세요. 큐의 요소는 int 타입입니다.

**문제 분석:**

먼저 스택과 큐의 기본 특징을 복습해 봅시다.
**스택:** 후입선출(LIFO)
**큐:** 선입선출
분명히 JDK가 제공하는 스택의 기본 메서드를 이용해 구현해야 합니다. 먼저 Stack 클래스의 기본 메서드를 살펴보겠습니다.

![Stack 클래스의 대표적인 메서드](https://oss.javaguide.cn/github/javaguide/cs-basics/algorithms/5985000.jpg)

문제에서 스택 두 개를 주었으므로 이렇게 생각할 수 있습니다. push할 때는 요소를 stack1에 push하고, pop할 때는 먼저 stack1의 요소를 stack2로 pop한 다음 stack2에서 pop 연산을 수행합니다. 이렇게 하면 선입선출이 보장됩니다. (음수 [pop] 곱하기 음수 [pop]은 양수 [선입선출])

**출제 의도:**

큐 + 스택

**예시 코드:**

```java
//Zuo Chengyun의 《프로그래머 코드 면접 가이드》(중국어 도서)의 답안
import java.util.Stack;

public class Solution {
    Stack<Integer> stack1 = new Stack<Integer>();
    Stack<Integer> stack2 = new Stack<Integer>();

    //push 연산을 수행할 때 요소를 stack1에 추가
    public void push(int node) {
        stack1.push(node);
    }

    public int pop() {
        //두 큐가 모두 비어 있으면 예외를 던짐. 사용자가 아무 요소도 push하지 않았다는 뜻
        if(stack1.empty()&&stack2.empty()){
            throw new RuntimeException("Queue is empty!");
        }
        //stack2가 비어 있지 않으면 바로 stack2에서 pop 연산을 수행,
        if(stack2.empty()){
            while(!stack1.empty()){
                //stack1의 요소를 후입선출 순서로 stack2에 push
                stack2.push(stack1.pop());
            }
        }
          return stack2.pop();
    }
}
```

## 스택의 push, pop 수열

**문제 설명:**

정수 수열 두 개를 입력받습니다. 첫 번째 수열은 스택의 push 순서를 나타내며, 두 번째 수열이 이 스택의 pop 순서가 될 수 있는지 판단하세요. 스택에 push되는 모든 숫자는 서로 다르다고 가정합니다. 예를 들어 수열 1,2,3,4,5가 어떤 스택의 push 순서일 때, 수열 4,5,3,2,1은 해당 push 수열에 대응하는 pop 수열이 될 수 있지만, 4,3,5,1,2는 해당 push 수열의 pop 수열이 될 수 없습니다. (주의: 두 수열의 길이는 같습니다)

**문제 분석:**

이 문제는 한참을 생각해도 아이디어가 떠오르지 않아 [Alias의 답안(중국어 글)](https://www.nowcoder.com/questionTerminal/d77d11405cc7470d82554cb392585106)을 참고했습니다. 그분의 아이디어도 아주 자세히 쓰여 있어 이해하기 쉬울 것입니다.

【아이디어】 보조 스택을 하나 빌려, push 순서를 순회하면서 먼저 첫 번째 요소를 스택에 넣습니다. 여기서는 1입니다. 그런 다음 스택 최상단 요소가 pop 순서의 첫 번째 요소인지 판단합니다. 여기서는 4이므로 1≠4가 분명하고, 따라서 계속 push합니다. 같아질 때까지 push한 뒤에 pop을 시작하고, 요소를 하나 pop할 때마다 pop 순서를 한 칸 뒤로 옮깁니다. 같지 않을 때까지 반복하며, 이렇게 push 순서의 순회가 끝날 때까지 반복합니다. 그때 보조 스택이 비어 있지 않다면 pop 수열이 이 스택의 pop 순서가 아니라는 뜻입니다.

예시:

push 1,2,3,4,5

pop 4,5,3,2,1

먼저 1을 보조 스택에 push합니다. 이때 최상단 1≠4이므로 계속 2를 push합니다

이때 최상단 2≠4이므로 계속 3을 push합니다

이때 최상단 3≠4이므로 계속 4를 push합니다

이때 최상단 4=4이므로 4를 pop하고 pop 수열을 한 칸 뒤로 옮깁니다. 이때는 5이고, 보조 스택 안에는 1,2,3이 있습니다

이때 최상단 3≠5이므로 계속 5를 push합니다

이때 최상단 5=5이므로 5를 pop하고 pop 수열을 한 칸 뒤로 옮깁니다. 이때는 3이고, 보조 스택 안에는 1,2,3이 있습니다

……
이런 식으로 차례로 수행하면 마지막에 보조 스택이 비게 됩니다. 비어 있지 않다면 pop 수열이 이 스택의 pop 순서가 아니라는 뜻입니다.

**출제 의도:**

스택

**예시 코드:**

```java
import java.util.ArrayList;
import java.util.Stack;
//이 문제는 생각해 내지 못해 Alias 님의 답안을 참고했습니다: https://www.nowcoder.com/questionTerminal/d77d11405cc7470d82554cb392585106
public class Solution {
    public boolean IsPopOrder(int [] pushA,int [] popA) {
        if(pushA.length == 0 || popA.length == 0)
            return false;
        Stack<Integer> s = new Stack<Integer>();
        //pop 수열의 위치를 나타내는 용도
        int popIndex = 0;
        for(int i = 0; i< pushA.length;i++){
            s.push(pushA[i]);
            //스택이 비어 있지 않고, 최상단 요소가 pop 수열의 현재 요소와 같다면
            while(!s.empty() &&s.peek() == popA[popIndex]){
                //pop
                s.pop();
                //pop 수열을 한 칸 뒤로 옮김
                popIndex++;
            }
        }
        return s.empty();
    }
}
```
