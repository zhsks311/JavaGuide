---
title: Java 값 전달(Pass by Value) 상세 설명
description: Java에는 왜 값 전달만 존재하는지 상세히 설명합니다. 예제로 Java의 매개변수 전달 메커니즘을 깊이 있게 분석하고, 값 전달과 참조 전달에 대한 흔한 오해를 바로잡으며, 형식 매개변수와 실제 매개변수의 본질적인 차이를 이해합니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 값 전달,참조 전달,매개변수 전달,형식 매개변수,실제 매개변수,객체 참조,메서드 호출,Java 인자 전달 메커니즘
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/why-there-only-value-passing-in-java.md

시작하기 전에, 먼저 다음 두 가지 개념부터 확실히 짚고 넘어가겠습니다.

- 형식 매개변수 & 실제 매개변수
- 값 전달 & 참조 전달

## 형식 매개변수 & 실제 매개변수

메서드를 정의할 때는 **매개변수**(매개변수가 있는 메서드)를 사용할 수 있으며, 프로그래밍 언어에서 매개변수는 다음과 같이 나뉩니다.

- **실제 매개변수(실인자, Arguments)**: 함수/메서드에 전달하는 매개변수로, 반드시 확정된 값이 있어야 합니다.
- **형식 매개변수(형식 인자, Parameters)**: 함수/메서드를 정의할 때 사용하며 실제 매개변수를 받습니다. 확정된 값이 있을 필요는 없습니다.

```java
String hello = "Hello!";
// hello 는 실제 매개변수
sayHello(hello);
// str 은 형식 매개변수
void sayHello(String str) {
    System.out.println(str);
}
```

## 값 전달 & 참조 전달

프로그래밍 언어가 실제 매개변수를 메서드(또는 함수)에 전달하는 방식은 두 가지로 나뉩니다.

- **값 전달(Pass by Value)**: 메서드가 실제 매개변수 값의 복사본을 전달받으며, 사본이 생성됩니다.
- **참조 전달(Pass by Reference)**: 메서드가 실제 매개변수 안의 값이 아니라 실제 매개변수의 주소를 직접 전달받습니다. 이것이 바로 포인터이며, 이때 형식 매개변수는 곧 실제 매개변수이므로 형식 매개변수에 가하는 모든 수정이 재할당을 포함해 실제 매개변수에 반영됩니다.

많은 프로그래밍 언어(예: C++, Pascal)는 두 가지 매개변수 전달 방식을 모두 제공하지만, Java에는 값 전달만 있습니다.

## 왜 Java에는 값 전달만 있을까?

**Java에는 왜 값 전달만 있다고 할까요?** 군말 없이 3가지 예제로 증명해 보겠습니다.

### 사례 1: 기본 타입 매개변수 전달

코드:

```java
public static void main(String[] args) {
    int num1 = 10;
    int num2 = 20;
    swap(num1, num2);
    System.out.println("num1 = " + num1);
    System.out.println("num2 = " + num2);
}

public static void swap(int a, int b) {
    int temp = a;
    a = b;
    b = temp;
    System.out.println("a = " + a);
    System.out.println("b = " + b);
}
```

출력:

```plain
a = 20
b = 10
num1 = 10
num2 = 20
```

해설:

`swap()` 메서드에서 `a`, `b`의 값을 서로 바꾸더라도 `num1`, `num2`에는 영향을 주지 않습니다. `a`, `b`의 값은 `num1`, `num2`에서 복사되어 온 것일 뿐이기 때문입니다. 즉 a, b는 `num1`, `num2`의 사본에 해당하며, 사본의 내용을 아무리 수정해도 원본 자체에는 영향을 주지 않습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/java-value-passing-01.png)

위 예제를 통해 메서드가 기본 데이터 타입 매개변수를 수정할 수 없다는 것을 알았습니다. 반면 객체 참조를 매개변수로 쓰면 이야기가 달라지는데, 사례 2를 보겠습니다.

### 사례 2: 참조 타입 매개변수 전달 1

코드:

```java
  public static void main(String[] args) {
      int[] arr = { 1, 2, 3, 4, 5 };
      System.out.println(arr[0]);
      change(arr);
      System.out.println(arr[0]);
  }

  public static void change(int[] array) {
      // 배열의 첫 번째 요소를 0으로 변경
      array[0] = 0;
  }
```

출력:

```plain
1
0
```

해설:

![](https://oss.javaguide.cn/github/javaguide/java/basis/java-value-passing-02.png)

이 사례를 보면 Java가 참조 타입 매개변수에는 참조 전달을 사용한다고 생각하는 분이 많을 것입니다.

하지만 사실은 그렇지 않습니다. 여기서도 전달되는 것은 여전히 값이며, 다만 그 값이 객체 참조의 사본일 뿐입니다.

다시 말해 `change` 메서드의 매개변수는 `arr`에 저장된 참조 값을 복사한 것이므로, 형식 매개변수와 `arr`은 같은 배열 객체를 가리킵니다. 이것이 형식 매개변수를 통해 배열 내용을 수정하면 호출한 쪽에서 그 변경을 확인할 수 있는 이유입니다.

Java가 참조 타입 매개변수에 참조 전달을 사용하지 않는다는 점을 더 확실하게 반박하기 위해, 다음 사례를 살펴보겠습니다!

### 사례 3: 참조 타입 매개변수 전달 2

```java
public class Person {
    private String name;
   // 생성자, Getter&Setter 메서드는 생략
}

public static void main(String[] args) {
    Person xiaoZhang = new Person("샤오장");
    Person xiaoLi = new Person("샤오리");
    swap(xiaoZhang, xiaoLi);
    System.out.println("xiaoZhang:" + xiaoZhang.getName());
    System.out.println("xiaoLi:" + xiaoLi.getName());
}

public static void swap(Person person1, Person person2) {
    Person temp = person1;
    person1 = person2;
    person2 = temp;
    System.out.println("person1:" + person1.getName());
    System.out.println("person2:" + person2.getName());
}
```

출력:

```plain
person1:샤오리
person2:샤오장
xiaoZhang:샤오장
xiaoLi:샤오리
```

해설:

어떻게 된 걸까요?? 두 참조 타입 형식 매개변수를 맞바꿨는데 실제 매개변수에는 영향이 없습니다!

`swap` 메서드의 매개변수 `person1`과 `person2`는 실제 매개변수 `xiaoZhang`과 `xiaoLi`에 저장된 참조 값을 복사했을 뿐입니다. 따라서 `person1`과 `person2`를 교환하는 것은 형식 매개변수가 각자 가진 참조 사본을 서로 바꾸는 것에 불과하며, 호출한 쪽 변수 `xiaoZhang`과 `xiaoLi`의 값은 바뀌지 않습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/java-value-passing-03.png)

## 참조 전달은 어떤 모습일까?

여기까지 읽었다면 Java에는 값 전달만 있고 참조 전달은 없다는 것을 이미 알았을 것입니다.
그렇다면 참조 전달은 대체 어떻게 생겼을까요? 아래 `C++` 코드를 예로 들어 참조 전달의 진면목을 보여드리겠습니다.

```C++
#include <iostream>

void incr(int& num)
{
    std::cout << "incr before: " << num << "\n";
    num++;
    std::cout << "incr after: " << num << "\n";
}

int main()
{
    int age = 10;
    std::cout << "invoke before: " << age << "\n";
    incr(age);
    std::cout << "invoke after: " << age << "\n";
}
```

출력 결과:

```plain
invoke before: 10
incr before: 10
incr after: 11
invoke after: 11
```

분석: `incr` 함수 안에서 형식 매개변수를 수정하면 실제 매개변수의 값에 영향을 줄 수 있음을 확인할 수 있습니다. 주의할 점은, 여기서 `incr`의 형식 매개변수 데이터 타입으로 `int&`를 썼기 때문에 참조 전달이 되는 것이며, `int`를 썼다면 여전히 값 전달입니다!

## 왜 Java는 참조 전달을 도입하지 않았을까?

참조 전달은 메서드 안에서 실제 매개변수의 값을 바로 수정할 수 있어 좋아 보입니다. 그런데 왜 Java는 참조 전달을 도입하지 않았을까요?

**주의: 아래 내용은 Java 공식 입장이 아니라 개인적인 견해입니다.**

1. 안전성 때문입니다. 메서드 내부에서 값에 수행하는 작업은 호출자가 알 수 없습니다(메서드를 인터페이스로 정의하면 호출하는 쪽은 구체적인 구현에 관심을 두지 않습니다). 은행 카드를 들고 돈을 찾는데 100을 인출했는데 200이 차감된다고 상상해 보세요. 무섭지 않겠습니까?
2. Java의 아버지 James Gosling은 설계 초기에 C와 C++의 많은 폐단을 보았고, 그래서 새로운 언어 Java를 설계하려 했습니다. Java를 설계할 때 그는 단순하고 쓰기 쉬워야 한다는 원칙을 따랐고, 개발자가 조금만 방심해도 문제를 일으키는 많은 "기능"을 버렸습니다. 언어 자체의 요소가 줄어들면 개발자가 배워야 할 것도 줄어듭니다.

## 정리

Java에서 실제 매개변수를 메서드(또는 함수)에 전달하는 방식은 **값 전달**입니다.

- 매개변수가 기본 타입이라면 간단합니다. 기본 타입 리터럴 값의 복사본이 전달되며 사본이 생성됩니다.
- 매개변수가 참조 타입이라면 참조 값의 사본이 전달됩니다. 형식 매개변수와 실제 매개변수는 처음에는 같은 객체를 가리키지만, 형식 매개변수에 새 값을 할당해도 실제 매개변수 변수는 바뀌지 않습니다.

## 참고

- 《Java 핵심 기술 Volume Ⅰ》 기초 지식 제10판 제4장 4.5절 (중국어 도서)
- [Java는 도대체 값 전달인가, 참조 전달인가? - Hollis의 답변 - 즈후 (중국어 글)](https://www.zhihu.com/question/31203609/answer/576030121)
- [Oracle Java Tutorials - Passing Information to a Method or a Constructor](https://docs.oracle.com/javase/tutorial/java/javaOO/arguments.html)
- [Interview with James Gosling, Father of Java](https://mappingthejourney.com/single-post/2017/06/29/episode-3-interview-with-james-gosling-father-of-java/)
