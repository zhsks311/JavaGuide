---
title: Java 기본 면접 질문 총정리(중)
description: Java 객체지향 프로그래밍 핵심 지식 정리. 캡슐화·상속·다형성 3대 특징, 인터페이스와 추상 클래스의 차이, Object 클래스 메서드 상세, 깊은 복사와 얕은 복사, String/StringBuffer/StringBuilder 비교 등을 다루어 Java OOP의 핵심을 빠르게 익히도록 돕습니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: 객체지향,캡슐화 상속 다형성,인터페이스,추상 클래스,깊은 복사 얕은 복사,Object 클래스,equals,hashCode,String,문자열 상수 풀,Java 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/java-basic-questions-02.md

## 객체지향 기초

### ⭐️ 객체지향과 절차지향의 차이

절차지향 프로그래밍(Procedural-Oriented Programming, POP)과 객체지향 프로그래밍(Object-Oriented Programming, OOP)은 대표적인 두 가지 프로그래밍 패러다임이며, 두 방식의 가장 큰 차이는 문제를 해결하는 방식에 있습니다.

- **절차지향 프로그래밍(POP)**: 절차지향은 문제를 해결하는 과정을 여러 개의 메서드로 나누고, 그 메서드들을 차례로 실행해 문제를 해결합니다.
- **객체지향 프로그래밍(OOP)**: 객체지향은 먼저 객체를 추상화한 다음, 그 객체가 메서드를 실행하는 방식으로 문제를 해결합니다.

POP와 비교했을 때 OOP로 개발한 프로그램은 일반적으로 다음과 같은 장점이 있습니다.

- **유지보수 용이**: 구조가 잘 잡혀 있고 캡슐화되어 있어 OOP 프로그램은 대체로 유지보수하기 쉽습니다.
- **재사용 용이**: 상속과 다형성 덕분에 OOP 설계는 코드 재사용성이 높고 기능을 확장하기 편리합니다.
- **확장 용이**: 모듈화된 설계 덕분에 시스템을 더 쉽고 유연하게 확장할 수 있습니다.

POP의 프로그래밍 방식은 보통 더 단순하고 직관적이어서 비교적 간단한 작업을 처리하는 데 적합합니다.

POP와 OOP의 성능 차이는 프로그래밍 패러다임 자체보다 주로 실행 메커니즘에 좌우됩니다. 따라서 두 방식의 성능을 단순 비교하는 것은 흔한 오해입니다(관련 issue: [절차지향이 객체지향보다 성능이 높다?](https://github.com/Snailclimb/JavaGuide/issues/431), 중국어 글).

![POP와 OOP 성능 비교는 적절하지 않음](https://oss.javaguide.cn/github/javaguide/java/basis/pop-vs-oop-performance.png)

프로그래밍 패러다임을 선택할 때 성능이 유일한 고려 사항은 아닙니다. 코드의 유지보수성, 확장성, 개발 효율도 똑같이 중요합니다.

현대 프로그래밍 언어는 대부분 여러 프로그래밍 패러다임을 지원하므로, 절차지향 프로그래밍과 객체지향 프로그래밍을 모두 할 수 있습니다.

다음은 원의 넓이와 둘레를 구하는 예제로, 객체지향과 절차지향이라는 두 가지 해결 방식을 간단히 비교해 보여 줍니다.

**객체지향**:

```java
public class Circle {
    // 원의 반지름 정의
    private double radius;

    // 생성자
    public Circle(double radius) {
        this.radius = radius;
    }

    // 원의 넓이 계산
    public double getArea() {
        return Math.PI * radius * radius;
    }

    // 원의 둘레 계산
    public double getPerimeter() {
        return 2 * Math.PI * radius;
    }

    public static void main(String[] args) {
        // 반지름이 3인 원 생성
        Circle circle = new Circle(3.0);

        // 원의 넓이와 둘레 출력
        System.out.println("원의 넓이: " + circle.getArea());
        System.out.println("원의 둘레: " + circle.getPerimeter());
    }
}
```

원을 나타내는 `Circle` 클래스를 정의했고, 이 클래스에는 원의 반지름 속성과 넓이·둘레를 계산하는 메서드가 들어 있습니다.

**절차지향**:

```java
public class Main {
    public static void main(String[] args) {
        // 원의 반지름 정의
        double radius = 3.0;

        // 원의 넓이와 둘레 계산
        double area = Math.PI * radius * radius;
        double perimeter = 2 * Math.PI * radius;

        // 원의 넓이와 둘레 출력
        System.out.println("원의 넓이: " + area);
        System.out.println("원의 둘레: " + perimeter);
    }
}
```

원의 반지름을 직접 정의하고, 그 반지름으로 원의 넓이와 둘레를 곧바로 계산했습니다.

### 객체를 생성할 때 사용하는 연산자는? 객체 인스턴스와 객체 참조는 어떻게 다른가?

`new` 연산자로 객체 인스턴스를 생성할 수 있습니다. JVM의 힙은 클래스 인스턴스와 배열을 할당하는 데 쓰이며, 참조 값은 지역 변수, 객체 필드, static 필드, 배열 요소 등에 저장될 수 있으므로 반드시 스택에 있는 것은 아닙니다.

- 하나의 객체 참조는 0개 또는 1개의 객체를 가리킬 수 있습니다(끈 하나에 풍선을 묶지 않을 수도 있고, 풍선 하나를 묶을 수도 있는 것과 같습니다).
- 하나의 객체에는 n개의 참조가 그 객체를 가리킬 수 있습니다(풍선 하나를 n개의 끈으로 묶을 수 있는 것과 같습니다).

### ⭐️ 객체의 동등성과 참조의 동일성은 어떻게 다른가?

- 객체의 동등성은 보통 `equals()`로 정의하며, 타입이 약속한 논리적 상태나 값을 비교하는 데 쓰입니다.
- 참조의 동일성은 `==`로 판단하며, 두 참조가 같은 객체를 가리키는지(또는 둘 다 `null`인지)를 나타냅니다. Java 언어는 물리적 메모리 주소를 노출하거나 비교하지 않습니다.

예를 하나 들어 보겠습니다.

```java
String str1 = "hello";
String str2 = new String("hello");
String str3 = "hello";
// == 로 문자열의 참조 동일성 비교
System.out.println(str1 == str2);
System.out.println(str1 == str3);
// equals 메서드로 문자열의 동등성 비교
System.out.println(str1.equals(str2));
System.out.println(str1.equals(str3));

```

출력 결과:

```plain
false
true
true
true
```

위 코드의 출력 결과를 보면 다음을 알 수 있습니다.

- `str1`과 `str2`는 같지 않지만 `str1`과 `str3`은 같습니다. `==` 연산자는 문자열의 참조가 같은지를 비교하기 때문입니다.
- `str1`, `str2`, `str3` 세 문자열의 내용은 모두 같습니다. `equals` 메서드는 문자열의 내용을 비교하므로, 문자열 객체의 참조가 달라도 내용이 같으면 같은 것으로 간주합니다.

### 클래스에 생성자를 선언하지 않으면 프로그램이 정상 실행될까?

생성자는 특수한 메서드로, 주된 역할은 객체의 초기화 작업을 수행하는 것입니다.

클래스에 생성자를 선언하지 않아도 실행됩니다! 생성자를 선언하지 않더라도 클래스에는 매개변수가 없는 기본 생성자가 자동으로 생기기 때문입니다. 다만 우리가 직접 생성자를 추가하면(매개변수가 있든 없든) Java는 기본 무인자 생성자를 추가하지 않습니다.

우리는 알게 모르게 계속 생성자를 사용하고 있습니다. 객체를 생성할 때 뒤에 괄호를 붙이는 것도 그 때문입니다(무인자 생성자를 호출하기 때문입니다). 매개변수가 있는 생성자를 오버로딩했다면, 쓰든 안 쓰든 무인자 생성자도 함께 작성해 두는 것을 잊지 마세요. 객체를 생성할 때 시행착오를 줄이는 데 도움이 됩니다.

### 생성자의 특징은? override가 가능한가?

생성자에는 다음과 같은 특징이 있습니다.

- **이름이 클래스 이름과 같음**: 생성자의 이름은 클래스 이름과 정확히 일치해야 합니다.
- **반환값이 없음**: 생성자에는 반환 타입이 없으며 `void`로 선언할 수도 없습니다.
- **자동 실행**: 클래스의 객체를 생성할 때 생성자가 자동으로 실행되므로 명시적으로 호출할 필요가 없습니다.

생성자는 **재정의(override)할 수 없지만** **오버로딩(overload)은 할 수 있습니다**. 따라서 한 클래스에 여러 생성자가 있을 수 있고, 이 생성자들은 서로 다른 매개변수 목록을 가져 다양한 방식의 객체 초기화를 제공할 수 있습니다.

### ⭐️ 객체지향의 3대 특징

#### 캡슐화

캡슐화란 객체의 상태 정보(즉 속성)를 객체 내부에 숨기고, 외부 객체가 객체의 내부 정보에 직접 접근하지 못하게 하는 것입니다. 대신 외부에서 접근할 수 있는 메서드를 제공해 속성을 조작하게 할 수 있습니다. 벽에 걸린 에어컨 내부의 부품 정보(즉 속성)는 볼 수 없지만 리모컨(메서드)으로 에어컨을 제어할 수 있는 것과 같습니다. 속성을 외부에서 접근하지 못하게 하고 싶다면 외부에 접근용 메서드를 굳이 제공하지 않아도 됩니다. 하지만 외부에서 접근할 수 있는 메서드가 하나도 없다면 그 클래스는 별 의미가 없습니다. 에어컨 리모컨이 없으면 에어컨의 냉방을 제어할 수 없어 에어컨 자체가 의미 없어지는 것과 같습니다(물론 요즘은 다른 방법도 많지만 여기서는 예를 들기 위한 것입니다).

```java
public class Student {
    private int id;//id 속성을 private으로 지정
    private String name;//name 속성을 private으로 지정

    //id를 가져오는 메서드
    public int getId() {
        return id;
    }

    //id를 설정하는 메서드
    public void setId(int id) {
        this.id = id;
    }

    //name을 가져오는 메서드
    public String getName() {
        return name;
    }

    //name을 설정하는 메서드
    public void setName(String name) {
        this.name = name;
    }
}
```

#### 상속

서로 다른 유형의 객체들은 서로 어느 정도 공통점을 가지는 경우가 많습니다. 예를 들어 민수, 지영, 철수는 모두 학생의 특성(반, 학번 등)을 공유합니다. 동시에 각 객체는 서로를 구별하는 고유한 특성도 따로 정의합니다. 예를 들어 민수는 수학을 잘하고, 지영은 성격이 사랑스럽고, 철수는 힘이 셉니다. 상속은 이미 존재하는 클래스의 정의를 기반으로 새 클래스를 만드는 기법입니다. 새 클래스는 새로운 데이터나 기능을 추가할 수 있고 부모 클래스의 기능을 사용할 수도 있지만, 부모 클래스를 선택적으로 상속할 수는 없습니다. 상속을 사용하면 새 클래스를 빠르게 만들 수 있고, 코드 재사용성과 프로그램의 유지보수성을 높이며, 새 클래스를 만드는 시간을 많이 절약해 개발 효율을 높일 수 있습니다.

**상속에 관해 다음 3가지를 기억하세요.**

1. 자식 클래스의 객체는 부모 클래스가 선언한 인스턴스 상태를 포함하지만, 부모 클래스의 `private` 멤버는 자식 클래스에 상속되지 않으며 자식 클래스가 이 멤버에 직접 접근할 수도 없습니다.
2. 자식 클래스는 자신만의 속성과 메서드를 가질 수 있습니다. 즉 자식 클래스는 부모 클래스를 확장할 수 있습니다.
3. 자식 클래스는 부모 클래스의 메서드를 자신만의 방식으로 구현할 수 있습니다(뒤에서 소개합니다).

#### 다형성

다형성은 이름 그대로 하나의 객체가 여러 가지 상태를 가질 수 있다는 뜻이며, 구체적으로는 부모 클래스의 참조가 자식 클래스의 인스턴스를 가리키는 형태로 나타납니다.

**다형성의 특징:**

- 객체 타입과 참조 타입 사이에는 상속(클래스) 또는 구현(인터페이스) 관계가 있습니다.
- 참조 타입 변수가 호출한 메서드가 실제로 어느 클래스의 메서드인지는 프로그램 실행 중에만 결정할 수 있습니다.
- 다형성으로는 "자식 클래스에만 있고 부모 클래스에는 없는" 메서드를 호출할 수 없습니다.
- 자식 클래스가 부모 클래스의 메서드를 재정의했다면 실제로 실행되는 것은 자식 클래스가 재정의한 메서드이고, 재정의하지 않았다면 부모 클래스의 메서드가 실행됩니다.

```mermaid
flowchart LR
    subgraph OOP["객체지향 3대 특징"]
        style OOP fill:#F0F2F5,stroke:#E0E6ED,stroke-width:1.5px

        subgraph Encapsulation["캡슐화 Encapsulation"]
            style Encapsulation fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            E1["내부 상태 은닉"]:::core
            E2["공개 메서드 제공"]:::core
            E3["데이터 안전 보호"]:::core
        end

        subgraph Inheritance["상속 Inheritance"]
            style Inheritance fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            I1["코드 재사용"]:::core
            I2["기능 확장"]:::core
            I3["단일 상속 제한"]:::highlight
        end

        subgraph Polymorphism["다형성 Polymorphism"]
            style Polymorphism fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            P1["부모 참조가 자식을 가리킴"]:::core
            P2["런타임 동적 바인딩"]:::core
            P3["메서드 재정의로 구현"]:::core
        end
    end

    classDef core fill:#4CA497,color:#fff,rx:10,ry:10
    classDef highlight fill:#E99151,color:#fff,rx:10,ry:10

    linkStyle default stroke-width:1.5px,opacity:0.8
```

### ⭐️ 인터페이스와 추상 클래스의 공통점과 차이점은?

#### 인터페이스와 추상 클래스의 공통점

- **인스턴스화**: 인터페이스와 추상 클래스는 모두 직접 인스턴스화할 수 없으며, 구현(인터페이스)되거나 상속(추상 클래스)된 뒤에야 구체적인 객체를 만들 수 있습니다.
- **추상 메서드**: 인터페이스와 추상 클래스는 모두 추상 메서드를 포함할 수 있습니다. 추상 메서드는 메서드 본문이 없으며 자식 클래스나 구현 클래스에서 반드시 구현해야 합니다.

#### 인터페이스와 추상 클래스의 차이점

- **설계 목적**: 인터페이스는 주로 클래스의 행위를 제약하는 데 쓰이며, 어떤 인터페이스를 구현하면 그에 해당하는 행위를 갖게 됩니다. 추상 클래스는 주로 코드 재사용을 위한 것이며 소속 관계(is-a)를 강조합니다.
- **상속과 구현**: Java는 다중 상속을 지원하지 않으므로 클래스는 (추상 클래스를 포함해) 하나의 클래스만 상속할 수 있습니다. 하지만 클래스는 여러 인터페이스를 구현할 수 있고, 인터페이스도 여러 다른 인터페이스를 상속할 수 있습니다.
- **멤버 변수**: 인터페이스의 멤버 변수는 `public static final` 타입만 가능하며 값을 변경할 수 없고 반드시 초기값이 있어야 합니다. 추상 클래스의 멤버 변수는 어떤 접근 제어자(`private`, `protected`, `public`)든 가질 수 있고 자식 클래스에서 재정의하거나 값을 할당할 수 있습니다.
- **메서드**:
  - Java 8 이전에는 인터페이스의 메서드가 기본적으로 `public abstract`여서 메서드 선언만 가질 수 있었습니다. Java 8부터는 인터페이스에 `default`(기본) 메서드와 `static`(정적) 메서드를 정의할 수 있습니다. Java 9부터는 인터페이스에 `private` 메서드를 둘 수 있습니다.
  - 추상 클래스는 추상 메서드와 비추상 메서드를 모두 포함할 수 있습니다. 추상 메서드는 메서드 본문이 없으며 자식 클래스에서 구현해야 합니다. 비추상 메서드는 구체적인 구현이 있어서 추상 클래스에서 직접 사용하거나 자식 클래스에서 재정의할 수 있습니다.

Java 8은 인터페이스에 `default` 메서드와 `static` 메서드를 도입했고, Java 9는 인터페이스에 `private` 메서드를 선언하는 것도 허용했습니다. 이러한 메서드 덕분에 인터페이스를 더 유연하게 사용할 수 있습니다.

Java 8에서 도입된 `default` 메서드는 인터페이스 메서드의 기본 구현을 제공하며, 구현 클래스에서 오버라이드할 수 있습니다. 이를 통해 구현 클래스를 수정하지 않고도 기존 인터페이스에 새 기능을 추가할 수 있어 인터페이스의 확장성과 하위 호환성이 향상됩니다.

```java
public interface MyInterface {
    default void defaultMethod() {
        System.out.println("This is a default method.");
    }
}
```

Java 8에서 도입된 `static` 메서드는 구현 클래스에서 오버라이드할 수 없고 인터페이스 이름으로만 직접 호출할 수 있으며(`MyInterface.staticMethod()`), 클래스의 정적 메서드와 비슷합니다. `static` 메서드는 보통 인터페이스와 관련된 범용 유틸리티 메서드를 정의하는 데 쓰이지만, 실제로는 거의 쓰이지 않습니다.

```java
public interface MyInterface {
    static void staticMethod() {
        System.out.println("This is a static method in the interface.");
    }
}
```

Java 9에서는 인터페이스에서 `private` 메서드를 사용할 수 있습니다. `private` 메서드는 인터페이스 내부에서 코드를 공유하는 데 쓸 수 있으며 외부에는 노출되지 않습니다.

```java
public interface MyInterface {
    // default 메서드
    default void defaultMethod() {
        commonMethod();
    }

    // static 메서드
    static void staticMethod() {
        commonMethod();
    }

    // private 정적 메서드: static 메서드와 default 메서드에서 호출 가능
    private static void commonMethod() {
        System.out.println("This is a private method used internally.");
    }

      // 인스턴스 private 메서드: default 메서드에서만 호출 가능
    private void instanceCommonMethod() {
        System.out.println("This is a private instance method used internally.");
    }
}
```

### 깊은 복사와 얕은 복사의 차이를 알고 있나? 참조 복사란 무엇인가?

```mermaid
flowchart LR
    Copy["객체 복사"] --> RefCopy["참조 복사<br/>두 참조가 같은 객체를 가리킴"]
    Copy --> ShallowCopy["얕은 복사<br/>기본 타입은 복사, 참조 타입은 공유"]
    Copy --> DeepCopy["깊은 복사<br/>모든 속성을 재귀적으로 복사"]

    classDef main fill:#005D7B,color:#fff,rx:10,ry:10
    class Copy main

    linkStyle default stroke-width:1.5px,opacity:0.8
```

깊은 복사와 얕은 복사의 차이에 대해서는 먼저 결론부터 말씀드리겠습니다.

- **얕은 복사**: 얕은 복사는 힙에 새로운 객체를 생성합니다(참조 복사와 구별되는 점입니다). 다만 원본 객체 내부의 속성이 참조 타입이면, 얕은 복사는 내부 객체의 참조 주소를 그대로 복사합니다. 즉 복사본 객체와 원본 객체가 같은 내부 객체를 공유합니다.
- **깊은 복사**: 깊은 복사는 객체 전체를 완전히 복사하며, 그 객체가 포함하고 있는 내부 객체까지 모두 복사합니다.

위 결론이 완전히 이해되지 않아도 괜찮습니다. 구체적인 사례를 살펴보겠습니다!

#### 얕은 복사

얕은 복사의 예제 코드는 다음과 같습니다. 여기서는 `Cloneable` 인터페이스를 구현하고 `clone()` 메서드를 재정의했습니다.

`clone()` 메서드의 구현은 간단합니다. 부모 클래스 `Object`의 `clone()` 메서드를 그대로 호출합니다.

```java
public class Address implements Cloneable{
    private String name;
    // 생성자, Getter&Setter 메서드 생략
    @Override
    public Address clone() {
        try {
            return (Address) super.clone();
        } catch (CloneNotSupportedException e) {
            throw new AssertionError();
        }
    }
}

public class Person implements Cloneable {
    private Address address;
    // 생성자, Getter&Setter 메서드 생략
    @Override
    public Person clone() {
        try {
            Person person = (Person) super.clone();
            return person;
        } catch (CloneNotSupportedException e) {
            throw new AssertionError();
        }
    }
}
```

테스트:

```java
Person person1 = new Person(new Address("우한"));
Person person1Copy = person1.clone();
// true
System.out.println(person1.getAddress() == person1Copy.getAddress());
```

출력 결과를 보면 `person1`의 복제 객체와 `person1`이 여전히 같은 `Address` 객체를 사용하고 있음을 알 수 있습니다.

#### 깊은 복사

여기서는 `Person` 클래스의 `clone()` 메서드를 간단히 수정해, `Person` 객체 내부의 `Address` 객체까지 함께 복사하도록 합니다.

```java
@Override
public Person clone() {
    try {
        Person person = (Person) super.clone();
        person.setAddress(person.getAddress().clone());
        return person;
    } catch (CloneNotSupportedException e) {
        throw new AssertionError();
    }
}
```

테스트:

```java
Person person1 = new Person(new Address("우한"));
Person person1Copy = person1.clone();
// false
System.out.println(person1.getAddress() == person1Copy.getAddress());
```

출력 결과를 보면 `person1`의 복제 객체와 `person1`이 포함한 `Address` 객체가 이제 서로 다른 객체임을 분명히 알 수 있습니다.

**그렇다면 참조 복사란 무엇일까요?** 간단히 말해 참조 복사는 서로 다른 두 참조가 같은 객체를 가리키는 것입니다.

얕은 복사, 깊은 복사, 참조 복사를 설명하기 위해 따로 그림을 하나 그렸습니다.

![얕은 복사, 깊은 복사, 참조 복사 도해](https://oss.javaguide.cn/github/javaguide/java/basis/shallow&deep-copy.png)

## ⭐️ Object

### Object 클래스의 주요 메서드는?

Object 클래스는 모든 클래스의 부모 클래스인 특수한 클래스로, 주로 다음 메서드를 제공합니다. `finalize()`는 JDK 9부터 deprecated되었고 JDK 18에서 제거 예정으로 표시되었으므로 새 코드에서는 사용하지 말아야 합니다.

```java
/**
 * native 메서드로, 현재 런타임 객체의 Class 객체를 반환합니다. final 키워드로 수식되어 있으므로 자식 클래스가 재정의할 수 없습니다.
 */
public final native Class<?> getClass()
/**
 * native 메서드로, 객체의 해시 코드를 반환합니다. 주로 해시 테이블에서 사용되며, 예를 들어 JDK의 HashMap이 있습니다.
 */
public native int hashCode()
/**
 * 두 참조가 같은 객체를 가리키는지 비교합니다. String 클래스는 이 메서드를 재정의하여 문자열의 값이 같은지 비교합니다.
 */
public boolean equals(Object obj)
/**
 * native 메서드로, 현재 객체의 복사본을 생성하여 반환합니다.
 */
protected native Object clone() throws CloneNotSupportedException
/**
 * 클래스 이름과 인스턴스 해시 코드의 16진수 문자열을 반환합니다. Object의 모든 자식 클래스가 이 메서드를 재정의할 것을 권장합니다.
 */
public String toString()
/**
 * native 메서드이며 재정의할 수 없습니다. 이 객체의 모니터에서 대기 중인 스레드 하나를 깨웁니다(모니터는 락과 같은 개념입니다). 대기 중인 스레드가 여러 개이면 그중 임의의 하나만 깨웁니다.
 */
public final native void notify()
/**
 * native 메서드이며 재정의할 수 없습니다. notify와 같지만, 하나의 스레드가 아니라 이 객체의 모니터에서 대기 중인 모든 스레드를 깨운다는 점만 다릅니다.
 */
public final native void notifyAll()
/**
 * native 메서드이며 재정의할 수 없습니다. 스레드의 실행을 일시 중지합니다. 주의: sleep 메서드는 락을 해제하지 않지만 wait 메서드는 락을 해제합니다. timeout은 대기 시간입니다.
 */
public final native void wait(long timeout) throws InterruptedException
/**
 * nanos 매개변수가 추가되었으며, 이 매개변수는 추가 시간(나노초 단위, 범위는 0-999999)을 의미합니다. 따라서 타임아웃 시간에 nanos 나노초를 더해야 합니다.
 */
public final void wait(long timeout, int nanos) throws InterruptedException
/**
 * 앞의 두 wait 메서드와 같지만, 이 메서드는 타임아웃 개념 없이 계속 대기합니다.
 */
public final void wait() throws InterruptedException
/**
 * 인스턴스가 가비지 컬렉터에 의해 회수될 때 실행되는 동작
 */
protected void finalize() throws Throwable { }
```

### == 와 equals()의 차이

**`==`** 는 기본 타입과 참조 타입에서 동작 방식이 다릅니다.

- 기본 데이터 타입에서 `==` 는 값을 비교합니다.
- 참조 데이터 타입에서 `==` 는 참조가 같은 객체를 가리키는지(또는 둘 다 `null`인지)를 비교하며, 물리적 메모리 주소를 비교하는 것이 아닙니다.

> `==` 는 기본 타입을 비교하든 참조 타입을 비교하든 항상 피연산자의 값을 비교합니다. 참조 값은 그것이 가리키는 객체를 나타내지만, Java 언어는 이를 눈에 보이는 물리적 메모리 주소로 정의하지 않습니다.

**`equals()`** 는 기본 데이터 타입 변수를 판단하는 데 쓸 수 없고, 두 객체가 같은지 판단하는 데만 쓸 수 있습니다. `equals()` 메서드는 `Object` 클래스에 있으며, `Object` 클래스는 모든 클래스의 직접 또는 간접 부모 클래스이므로 모든 클래스에 `equals()` 메서드가 있습니다.

`Object` 클래스의 `equals()` 메서드:

```java
public boolean equals(Object obj) {
     return (this == obj);
}
```

`equals()` 메서드는 두 가지 경우로 사용됩니다.

- **클래스가 `equals()` 메서드를 재정의하지 않은 경우**: `equals()`로 해당 클래스의 두 객체를 비교하면 "==" 로 두 객체를 비교하는 것과 같습니다. 기본으로 `Object` 클래스의 `equals()` 메서드가 사용되기 때문입니다.
- **클래스가 `equals()` 메서드를 재정의한 경우**: 보통 두 객체의 속성이 같은지 비교하기 위해 `equals()` 메서드를 재정의합니다. 속성이 같으면 true를 반환합니다(즉 두 객체가 같다고 봅니다).

예를 하나 들어 보겠습니다(예시를 위한 것일 뿐입니다. 실제로 아래와 같이 작성하면 IDEA처럼 똑똑한 IDE는 `==` 를 `equals()` 로 바꾸라고 알려 줍니다).

```java
String a = new String("ab"); // a는 하나의 참조
String b = new String("ab"); // b는 또 다른 참조이며 객체의 내용은 같음
String aa = "ab"; // 상수 풀에 저장
String bb = "ab"; // 상수 풀에서 조회
System.out.println(aa == bb);// true
System.out.println(a == b);// false
System.out.println(a.equals(b));// true
System.out.println(42 == 42.0);// true
```

`String`의 `equals` 메서드는 재정의된 것입니다. `Object`의 `equals` 메서드는 두 참조가 같은 객체를 가리키는지 판단하지만, `String`의 `equals` 메서드는 문자열의 값을 비교하기 때문입니다.

문자열 리터럴로 `String` 타입 객체를 생성할 때(예: `String aa = "ab"`)는, 가상 머신이 상수 풀에서 생성하려는 값과 같은 값을 가진 객체가 이미 있는지 찾아서 있으면 그것을 현재 참조에 할당합니다. 없으면 상수 풀에 `String` 객체를 생성해 현재 참조에 할당합니다. 반면 `new` 키워드로 객체를 생성할 때(예: `String a = new String("ab")`)는, 가상 머신이 항상 힙 메모리에 **새로운 객체를 생성**하고 상수 풀의 값(없으면 먼저 문자열 상수 풀에 문자열 객체 "ab"를 생성합니다)으로 초기화한 다음 현재 참조에 할당합니다.

`String` 클래스의 `equals()` 메서드:

```java
public boolean equals(Object anObject) {
    if (this == anObject) {
        return true;
    }
    if (anObject instanceof String) {
        String anotherString = (String)anObject;
        int n = value.length;
        if (n == anotherString.value.length) {
            char v1[] = value;
            char v2[] = anotherString.value;
            int i = 0;
            while (n-- != 0) {
                if (v1[i] != v2[i])
                    return false;
                i++;
            }
            return true;
        }
    }
    return false;
}
```

### hashCode()는 어디에 쓰나?

`hashCode()`의 역할은 해시 코드(`int` 정수)를 얻는 것입니다. 이 해시 코드는 해당 객체가 해시 테이블에서 위치할 인덱스를 결정하는 데 쓰입니다.

![hashCode() 메서드](https://oss.javaguide.cn/github/javaguide/java/basis/java-hashcode-method.png)

`hashCode()`는 JDK의 `Object` 클래스에 정의되어 있으므로 Java의 모든 클래스가 `hashCode()` 함수를 가지고 있습니다. 또한 `Object`의 `hashCode()` 메서드는 네이티브 메서드, 즉 C 또는 C++로 구현되어 있다는 점에 유의하세요.

> ⚠️ 주의: 이 메서드는 **Oracle OpenJDK8**에서 기본적으로 "스레드 로컬 상태를 이용해 Marsaglia의 xor-shift 난수 생성을 구현"하며, "주소"나 "주소를 변환한 값"이 아닙니다. JDK/VM에 따라 다를 수 있습니다. **Oracle OpenJDK8**에는 여섯 가지 생성 방식이 있으며(그중 다섯 번째가 주소를 반환하는 방식), VM 매개변수 -XX:hashCode=4를 추가하면 다섯 번째 방식이 활성화됩니다. 참고한 소스 코드:
>
> - <https://hg.openjdk.org/jdk8u/jdk8u/hotspot/file/87ee5ee27509/src/share/vm/runtime/globals.hpp>（1127 행）
> - <https://hg.openjdk.org/jdk8u/jdk8u/hotspot/file/87ee5ee27509/src/share/vm/runtime/synchronizer.cpp>（537 행부터）

```java
public native int hashCode();
```

해시 테이블은 키-값 쌍(key-value)을 저장하며, **"키"로 대응하는 "값"을 빠르게 찾을 수 있다**는 것이 특징입니다. 여기에 해시 코드가 활용됩니다! (필요한 객체를 빠르게 찾을 수 있습니다.)

### 왜 hashCode가 필요한가?

"HashSet이 중복을 검사하는 방법"을 예로 들어 hashCode가 왜 필요한지 설명하겠습니다.

객체를 HashSet에 추가할 때 HashSet은 먼저 객체의 `hashCode()` 메서드를 호출해 "해시 값"을 얻고, 내부 해시 함수로 이 해시 값에 간단한 변환(예: 나머지 연산)을 한 번 더 적용해 이 데이터를 내부 배열의 어느 버킷(bucket, 내부 배열의 특정 위치에 해당)에 넣을지 결정합니다.

1. 해당 버킷이 현재 비어 있으면 객체에 해당하는 노드를 그 버킷에 바로 삽입합니다.
2. 해당 버킷에 이미 다른 요소가 있으면 HashSet은 그 버킷에 연결된 링크드 리스트나 레드-블랙 트리에서 하나씩 비교합니다.
   - **해시 값이 다른** 노드는 그냥 건너뜁니다.
   - **해시 값이 같은** 노드는 `equals()` 메서드를 추가로 호출해 두 객체가 "같은지" 검사합니다.
     – `equals()`가 true를 반환하면 컬렉션에 이미 현재 객체와 동등한 요소가 존재한다는 뜻이므로 `HashSet`은 이를 다시 추가하지 않습니다.
     – false를 반환하면 새 요소로 간주하여 이 객체를 **같은 버킷**의 링크드 리스트나 레드-블랙 트리에 새 노드로 추가합니다.

먼저 `hashCode()`로 후보 범위를 같은 버킷 안으로 좁힌 뒤, 버킷 안의 소수 요소에 대해서만 `equals()`로 정밀하게 판단하기 때문에 `HashSet`은 `equals()` 호출 횟수를 크게 줄여 조회와 삽입의 실행 효율을 높입니다.

**그런데 JDK는 왜 이 두 메서드를 모두 제공할까요?**

`HashMap`, `HashSet` 같은 일부 컨테이너에서는 `hashCode()`가 있으면 요소가 해당 컨테이너에 있는지 판단하는 효율이 더 높아지기 때문입니다(`HashSet`에 요소를 추가하는 과정을 참고하세요)!

앞에서 `HashSet`에 요소를 추가하는 과정도 언급했듯이, `HashSet`이 비교할 때 같은 `hashCode`를 가진 객체가 여러 개이면 `equals()`를 계속 사용해 정말 같은지 판단합니다. 즉 `hashCode`는 검색 비용을 크게 줄여 줍니다.

**그러면 왜 `hashCode()` 메서드만 제공하지 않을까요?**

두 객체의 `hashCode` 값이 같다고 해서 두 객체가 같다는 뜻은 아니기 때문입니다.

**그렇다면 두 객체의 `hashCode` 값이 같아도 왜 반드시 같은 객체는 아닐까요?**

`hashCode()`가 사용하는 해시 알고리즘이 우연히 여러 객체에 같은 해시 값을 반환할 수 있기 때문입니다. 해시 알고리즘이 나쁠수록 충돌이 더 쉽게 일어나지만, 이는 데이터 값 도메인의 분포 특성과도 관련이 있습니다(해시 충돌이란 서로 다른 객체가 같은 `hashCode`를 얻는 것을 말합니다).

정리하면 다음과 같습니다.

- 두 객체의 `hashCode` 값이 같아도 두 객체가 반드시 같은 것은 아닙니다(해시 충돌).
- 두 객체의 `hashCode` 값이 같고 `equals()` 메서드도 `true`를 반환해야 두 객체가 같다고 봅니다.
- 두 객체의 `hashCode` 값이 다르면 두 객체는 다르다고 바로 판단할 수 있습니다.

앞에서 `hashCode()`와 `equals()`를 설명한 내용을 읽으셨다면, 아래 질문은 이제 어렵지 않을 것입니다.

### equals()를 재정의할 때 왜 hashCode() 메서드도 반드시 재정의해야 하나?

서로 같은 두 객체의 `hashCode` 값은 반드시 같아야 하기 때문입니다. 즉 `equals` 메서드가 두 객체를 같다고 판단했다면, 두 객체의 `hashCode` 값도 같아야 합니다.

`equals()`를 재정의하면서 `hashCode()` 메서드를 재정의하지 않으면, `equals` 메서드로는 같다고 판단되는 두 객체의 `hashCode` 값이 다를 수 있습니다.

**생각해 보기**: `equals()`를 재정의하면서 `hashCode()` 메서드를 재정의하지 않으면 `HashMap`을 사용할 때 어떤 문제가 생길 수 있을까요?

**정리**:

- `equals` 메서드가 두 객체를 같다고 판단하면 두 객체의 `hashCode` 값도 같아야 합니다.
- 두 객체의 `hashCode` 값이 같아도 반드시 같은 객체는 아닙니다(해시 충돌).

`hashCode()`와 `equals()`에 관한 더 많은 내용은 [Java hashCode()와 equals()에 관한 여러 문제 해설](https://www.cnblogs.com/skywang12345/p/3324958.html)(중국어 글)에서 볼 수 있습니다.

## String

### ⭐️ String, StringBuffer, StringBuilder의 차이는?

**가변성**

`String`은 불변입니다(이유는 뒤에서 자세히 분석합니다). 수정할 때마다 새 객체를 생성하고 참조가 새 인스턴스를 가리키게 합니다. 반면 `StringBuffer`와 `StringBuilder`는 모두 가변이어서, 문자열을 수정할 때 새 객체를 만들지 않고 기존 문자 배열에서 직접 작업합니다.

`StringBuilder`와 `StringBuffer`는 모두 `AbstractStringBuilder` 클래스를 상속합니다. `AbstractStringBuilder`에서도 문자 배열로 문자열을 저장하지만 `final`과 `private` 키워드로 수식하지 않았고, 가장 중요한 점은 이 `AbstractStringBuilder` 클래스가 `append` 메서드처럼 문자열을 수정하는 여러 메서드를 제공한다는 것입니다.

```java
abstract class AbstractStringBuilder implements Appendable, CharSequence {
    char[] value;
    public AbstractStringBuilder append(String str) {
        if (str == null)
            return appendNull();
        int len = str.length();
        ensureCapacityInternal(count + len);
        str.getChars(0, len, value, count);
        count += len;
        return this;
    }
    //...
}
```

**스레드 안전성**

`String`의 객체는 불변이므로 상수로 볼 수 있어 스레드 안전합니다. `AbstractStringBuilder`는 `StringBuilder`와 `StringBuffer`의 공통 부모 클래스로, `expandCapacity`, `append`, `insert`, `indexOf` 등 문자열의 기본 연산을 공통 메서드로 정의합니다. `StringBuffer`는 메서드에 동기화 락을 걸거나 호출하는 메서드에 동기화 락을 걸어 두었으므로 스레드 안전합니다. `StringBuilder`는 메서드에 동기화 락을 걸지 않았으므로 스레드 안전하지 않습니다.

<img src="https://oss.javaguide.cn/github/javaguide/java/basis/stringbuffer-methods.png" style="zoom:50%;" />

**성능**

두 클래스의 성능 차이는 주로 스레드 안전 메커니즘에서 비롯됩니다.

- `StringBuffer`의 메서드는 보통 동기화되어 있어(스레드 안전) 일정한 성능 오버헤드가 있습니다.
- `StringBuilder`는 동기화 오버헤드가 없어서(스레드 안전하지 않음) 단일 스레드 환경에서는 보통 더 나은 성능을 보입니다.
  같은 조건에서 `StringBuilder`를 `StringBuffer` 대신 사용해 얻을 수 있는 성능 향상은 10%~15% 정도에 불과하지만, 멀티스레드에서 안전하지 않다는 위험을 감수해야 합니다.
  또한 구체적인 성능 차이는 고정된 것이 아니며, 최신 JVM에서는 락 최적화(락 제거 등) 덕분에 일부 상황에서 두 클래스의 성능 차이가 크지 않을 수 있습니다.

**세 클래스 사용 정리:**

- 소량의 데이터를 다룰 때: `String` 사용
- 단일 스레드에서 문자열 버퍼로 대량의 데이터를 다룰 때: `StringBuilder` 사용
- 멀티스레드에서 문자열 버퍼로 대량의 데이터를 다룰 때: `StringBuffer` 사용

### ⭐️ String은 왜 불변인가?

`String` 클래스는 `final` 키워드로 수식한 문자 배열로 문자열을 저장하므로, ~~`String` 객체는 불변입니다.~~

```java
public final class String implements java.io.Serializable, Comparable<String>, CharSequence {
    private final char value[];
  //...
}
```

> 🐛 정정: `final` 키워드로 수식한 클래스는 상속할 수 없고, 수식한 메서드는 재정의할 수 없으며, 수식한 변수가 기본 데이터 타입이면 값을 바꿀 수 없고, 참조 타입이면 다른 객체를 가리키도록 다시 지정할 수 없습니다. 따라서 `final`로 수식한 배열에 문자열을 저장한다는 것이 `String`이 불변인 근본 이유는 아닙니다. 이 배열에 저장된 문자열 내용은 바뀔 수 있기 때문입니다(`final`로 참조 타입 변수를 수식한 경우입니다).
>
> `String`이 진짜로 불변인 이유는 다음과 같습니다.
>
> 1. 문자열을 저장하는 배열이 `final`로 수식되고 private이며, `String` 클래스가 이 문자열을 수정하는 메서드를 제공/노출하지 않습니다.
> 2. `String` 클래스가 `final`로 수식되어 상속할 수 없으므로, 자식 클래스가 `String`의 불변성을 깨뜨리는 것을 방지합니다.
>
> 관련 읽을거리: [String 타입 값의 불변성은 어떻게 이해해야 할까? - 즈후 질문](https://www.zhihu.com/question/20618891/answer/114125846)(중국어 글)
>
> 보충([issue 675](https://github.com/Snailclimb/JavaGuide/issues/675) 참고): Java 9 이후 `String`, `StringBuilder`, `StringBuffer`의 구현은 문자열을 `byte` 배열로 저장하는 방식으로 바뀌었습니다.
>
> ```java
> public final class String implements java.io.Serializable,Comparable<String>, CharSequence {
>     // @Stable 어노테이션은 변수가 최대 한 번만 수정됨을 뜻하며 "안정적(stable)"이라고 부릅니다.
>     @Stable
>     private final byte[] value;
> }
>
> abstract class AbstractStringBuilder implements Appendable, CharSequence {
>     byte[] value;
>
> }
> ```
>
> **Java 9는 왜 `String`의 내부 구현을 `char[]`에서 `byte[]`로 바꿨을까요?**
>
> 새 버전의 String은 내부적으로 Latin-1과 UTF-16 두 가지 인코딩 방식을 지원합니다. 문자열의 모든 문자를 Latin-1로 표현할 수 있으면 Latin-1을 사용하고, 그렇지 않으면 UTF-16을 사용합니다. 한자는 Latin-1의 문자 범위에 속하지 않습니다. Latin-1 방식에서는 각 문자 내용을 1바이트로 저장하므로, 기존 `char[]`에 비해 문자 데이터 공간을 절반 절약할 수 있습니다.
>
> JDK 공식 문서도 대부분의 문자열 객체가 Latin-1로 표현 가능한 문자만 포함한다고 밝히고 있습니다.
>
> ![](https://oss.javaguide.cn/github/javaguide/jdk9-string-latin1.png)
>
> 문자열에 Latin-1로 표현할 수 없는 문자(예: 한자)가 있으면 내부적으로 UTF-16을 사용하며, 코드 단위마다 2바이트를 사용합니다.
>
> 공식 소개는 다음과 같습니다: <https://openjdk.java.net/jeps/254>.

### ⭐️ 문자열 연결에는 "+"를 쓸까, StringBuilder를 쓸까?

Java는 사용자 정의 연산자 오버로딩을 지원하지 않지만, 언어 명세는 문자열 연결을 위해 `+`와 `+=` 연산자를 특별히 정의해 두었습니다.

```java
String str1 = "he";
String str2 = "llo";
String str3 = "world";
String str4 = str1 + str2 + str3;
```

위 코드에 대응하는 바이트코드는 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/image-20220422161637929.png)

여기에 보이는 JDK 8 바이트코드에서는 문자열 "+" 연결이 `javac`에 의해 `StringBuilder.append()` 호출로 변환됩니다. JDK 9부터 `javac`는 기본적으로 `invokedynamic`과 `StringConcatFactory`를 사용하므로, `StringBuilder`가 모든 버전에서 반드시 쓰이는 구현 방식이라고 볼 수는 없습니다.

그렇지만 반복문 안에서 "+"로 문자열을 연결하면 눈에 띄는 단점이 있습니다. **컴파일러가 재사용할 단일 `StringBuilder`를 만들지 않아 `StringBuilder` 객체가 지나치게 많이 생성됩니다.**

```java
String[] arr = {"he", "llo", "world"};
String s = "";
for (int i = 0; i < arr.length; i++) {
    s += arr[i];
}
System.out.println(s);
```

`StringBuilder` 객체가 반복문 내부에서 생성되므로, 반복할 때마다 `StringBuilder` 객체가 하나씩 생성된다는 뜻입니다.

![](https://oss.javaguide.cn/github/javaguide/java/image-20220422161320823.png)

`StringBuilder` 객체를 직접 사용해 문자열을 연결하면 이런 문제가 없습니다.

```java
String[] arr = {"he", "llo", "world"};
StringBuilder s = new StringBuilder();
for (String value : arr) {
    s.append(value);
}
System.out.println(s);
```

![](https://oss.javaguide.cn/github/javaguide/java/image-20220422162327415.png)

IDEA를 사용한다면 IDEA에 내장된 코드 검사 기능도 코드를 수정하라고 알려 줍니다.

JDK 9에서는 문자열 덧셈 "+"가 동적 메서드 `makeConcatWithConstants()`로 구현되며, 공간을 미리 할당해 임시 객체 생성을 일부 줄였습니다. 하지만 이 최적화는 `a+b+c` 같은 단순한 문자열 연결을 주된 대상으로 합니다. 반복문 안의 대량 연결 작업에서는 여전히 하나씩 동적으로 메모리를 할당하므로(두 개씩 append하는 개념과 비슷합니다), 직접 StringBuilder를 사용해 연결하는 것만큼 효율적이지 않습니다. 이 개선은 JDK 9의 [JEP 280](https://openjdk.org/jeps/280)에서 제안되었으며, 이 개선에 대한 자세한 설명은 [아직도 무작정 StringBuilder를 쓰나요? 문자열 연결을 다시 짚어 봅시다](https://juejin.cn/post/7182872058743750715)(중국어 글) 글을 읽어 보시길 권하고, [issue#2442](https://github.com/Snailclimb/JavaGuide/issues/2442)도 참고하세요.

### String#equals()와 Object#equals()는 어떻게 다른가?

`String`의 `equals` 메서드는 재정의되어 있으며 String 문자열의 값이 같은지 비교합니다. `Object`의 `equals` 메서드는 두 참조가 같은 객체를 가리키는지 판단합니다.

### ⭐️ 문자열 상수 풀의 역할을 알고 있나?

**문자열 상수 풀**은 JVM이 성능을 높이고 메모리 소비를 줄이기 위해 문자열(String 클래스)을 위해 따로 마련한 영역이며, 주된 목적은 문자열의 중복 생성을 피하는 것입니다.

```java
// 1. 문자열 상수 풀에서 문자열 객체 "ab"를 조회하고, 없으면 "ab"를 생성해 문자열 상수 풀에 넣음
// 2. 문자열 객체 "ab"의 참조를 aa에 대입
String aa = "ab";
// 문자열 상수 풀에 있는 문자열 객체 "ab"를 그대로 반환해 참조 bb에 대입
String bb = "ab";
System.out.println(aa==bb); // true
```

문자열 상수 풀에 대한 더 자세한 설명은 [Java 메모리 영역 상세 설명](https://javaguide.cn/java/jvm/memory-area.html)(중국어 글) 글을 참고하세요.

### ⭐️ String s1 = new String("abc"); 이 문장은 문자열 객체를 몇 개 생성하나?

먼저 답부터 말씀드리면, 문자열 객체를 1개 또는 2개 생성합니다.

1. 문자열 상수 풀에 "abc"가 없는 경우: 문자열 객체 2개를 생성합니다. 하나는 문자열 상수 풀에 있으며 `ldc` 명령어가 생성을 유발합니다. 다른 하나는 힙에 있으며 `new String()`이 생성하고 상수 풀의 "abc"로 초기화합니다.
2. 문자열 상수 풀에 "abc"가 이미 있는 경우: 문자열 객체 1개를 생성합니다. 이 객체는 힙에 있으며 `new String()`이 생성하고 상수 풀의 "abc"로 초기화합니다.

지금부터 자세히 분석해 보겠습니다.

1. 문자열 상수 풀에 문자열 객체 "abc"가 없으면, 먼저 문자열 상수 풀에 문자열 객체 "abc"를 생성하고, 그다음 힙 메모리에 문자열 객체 "abc"를 하나 더 생성합니다.

예제 코드(JDK 1.8):

```java
String s1 = new String("abc");
```

대응하는 바이트코드:

```java
// 힙 메모리에 아직 초기화되지 않은 String 객체를 할당합니다.
// #2는 상수 풀의 심볼릭 참조이며 java/lang/String 클래스를 가리킵니다.
// 클래스 로딩의 해석(resolution) 단계에서 이 심볼릭 참조는 직접 참조, 즉 실제 java/lang/String 클래스를 가리키는 참조로 해석됩니다.
0 new #2 <java/lang/String>
// 스택 최상단의 String 객체 참조를 복사하여 이후 생성자 호출을 준비합니다.
// 이때 피연산자 스택에는 동일한 객체 참조가 두 개 있습니다. 하나는 생성자에 전달하기 위한 것이고, 다른 하나는 새 객체에 대한 참조를 유지했다가 나중에 지역 변수 테이블에 저장하기 위한 것입니다.
3 dup
// JVM은 먼저 문자열 상수 풀에 "abc"가 있는지 확인합니다.
// 상수 풀에 "abc"가 이미 있으면 그 문자열의 참조를 그대로 반환하고,
// 상수 풀에 "abc"가 없으면 JVM이 상수 풀에 그 문자열 리터럴을 생성하고 그 참조를 반환합니다.
// 이 참조는 피연산자 스택에 푸시되어 생성자의 인자로 쓰입니다.
4 ldc #3 <abc>
// 생성자를 호출하여, 상수 풀에서 로드한 "abc"로 힙의 String 객체를 초기화합니다.
// 새 String 객체는 상수 풀의 "abc"와 같은 내용을 갖지만 힙에 저장되는 독립된 객체입니다.
6 invokespecial #4 <java/lang/String.<init> : (Ljava/lang/String;)V>
// 힙의 String 객체 참조를 지역 변수 테이블에 저장
9 astore_1
// 반환, 메서드 종료
10 return
```

`ldc (load constant)` 명령어는 문자열 상수, 정수 상수, 부동소수점 상수, 심지어 클래스 참조까지 다양한 타입의 상수를 상수 풀에서 로드합니다. 문자열 상수에 대해 `ldc` 명령어는 다음과 같이 동작합니다.

1. **상수 풀에서 문자열 로드**: `ldc`는 먼저 문자열 상수 풀에 내용이 같은 문자열 객체가 이미 있는지 확인합니다.
2. **기존 문자열 객체 재사용**: 문자열 상수 풀에 내용이 같은 문자열 객체가 이미 있으면 `ldc`는 그 객체의 참조를 피연산자 스택에 로드합니다.
3. **없으면 새 객체를 생성해 상수 풀에 추가**: 문자열 상수 풀에 내용이 같은 문자열 객체가 없으면 JVM이 상수 풀에 새 문자열 객체를 생성하고 그 참조를 피연산자 스택에 로드합니다.

2. 문자열 상수 풀에 문자열 객체 "abc"가 이미 있으면, 힙에는 문자열 객체 "abc"를 1개만 생성합니다.

예제 코드(JDK 1.8):

```java
// 문자열 상수 풀에 문자열 객체 "abc"가 이미 존재
String s1 = "abc";
// 아래 코드는 힙에 문자열 객체 "abc"를 1개만 생성함
String s2 = new String("abc");
```

대응하는 바이트코드:

```java
0 ldc #2 <abc>
2 astore_1
3 new #3 <java/lang/String>
6 dup
7 ldc #2 <abc>
9 invokespecial #4 <java/lang/String.<init> : (Ljava/lang/String;)V>
12 astore_2
13 return
```

위 바이트코드에는 자세한 주석을 달지 않겠습니다. 7번 위치의 `ldc` 명령어는 힙에 새로운 문자열 객체 "abc"를 생성하지 않습니다. 0번 위치에서 이미 `ldc` 명령어가 한 번 실행되어 문자열 객체 "abc"가 한 번 생성되어 있기 때문입니다. 7번 위치에서 `ldc` 명령어를 실행하면 문자열 상수 풀에 있는 문자열 객체 "abc"에 대응하는 참조를 그대로 반환합니다.

### String#intern 메서드는 어떤 역할을 하나?

`String.intern()`은 `native`(네이티브) 메서드로, 문자열 상수 풀에 있는 문자열 객체의 참조를 처리하는 데 쓰입니다. 동작 과정은 다음 두 가지 경우로 요약할 수 있습니다.

1. **상수 풀에 내용이 같은 문자열 객체가 이미 있는 경우**: 문자열 상수 풀에 `intern()` 메서드를 호출한 문자열과 내용이 같은 `String` 객체가 이미 있으면, `intern()` 메서드는 상수 풀에 있는 그 객체의 참조를 그대로 반환합니다.
2. **상수 풀에 내용이 같은 문자열 객체가 없는 경우**: 문자열 상수 풀에 `intern()` 메서드를 호출한 문자열과 내용이 같은 객체가 아직 없으면, `intern()` 메서드는 현재 문자열 객체의 참조를 문자열 상수 풀에 추가하고 그 참조를 반환합니다.

정리:

- `intern()` 메서드의 주된 역할은 상수 풀에서 문자열 참조의 유일성을 보장하는 것입니다.
- `intern()`을 호출했을 때 상수 풀에 같은 내용의 문자열이 이미 있으면 상수 풀에 있는 기존 객체의 참조를 반환하고, 없으면 그 문자열을 상수 풀에 추가한 뒤 그 참조를 반환합니다.

예제 코드(JDK 1.8):

```java
// s1은 문자열 상수 풀의 "Java" 객체를 가리킴
String s1 = "Java";
// s2도 문자열 상수 풀의 "Java" 객체를 가리키며 s1과 같은 객체임
String s2 = s1.intern();
// 힙에 새로운 "Java" 객체를 생성하고 s3이 이를 가리킴
String s3 = new String("Java");
// s4는 문자열 상수 풀의 "Java" 객체를 가리키며 s1과 같은 객체임
String s4 = s3.intern();
// s1과 s2는 같은 상수 풀 객체를 가리킴
System.out.println(s1 == s2); // true
// s3은 힙의 객체를, s4는 상수 풀의 객체를 가리키므로 다름
System.out.println(s3 == s4); // false
// s1과 s4는 모두 상수 풀의 같은 객체를 가리킴
System.out.println(s1 == s4); // true
```

### String 타입의 변수와 상수를 "+" 연산할 때 어떤 일이 일어나나?

먼저 `final` 키워드 없이 문자열을 연결하는 경우를 보겠습니다(JDK1.8).

```java
String str1 = "str";
String str2 = "ing";
String str3 = "str" + "ing";
String str4 = str1 + str2;
String str5 = "string";
System.out.println(str3 == str4);//false
System.out.println(str3 == str5);//true
System.out.println(str4 == str5);//false
```

> **참고**: String 문자열의 값이 같은지 비교하려면 `equals()` 메서드를 사용할 수 있습니다. `String`의 `equals` 메서드는 재정의되어 있습니다. `Object`의 `equals` 메서드는 두 참조가 같은 객체를 가리키는지 판단하지만, `String`의 `equals` 메서드는 문자열의 값이 같은지 비교합니다. `==` 로 두 문자열이 같은지 비교하면 IDEA는 `equals()` 메서드로 바꾸라고 알려 줍니다.

![](https://oss.javaguide.cn/java-guide-blog/image-20210817123252441.png)

**컴파일 타임에 값을 확정할 수 있는 문자열 표현식에 대해 컴파일러는 상수 접기(constant folding)를 수행하고, 그 결과를 문자열 상수로 class 파일의 상수 풀에 기록합니다. 해당 문자열 객체는 런타임에 생성되어 문자열 풀에 intern됩니다.**

컴파일 과정에서 Javac 컴파일러(이하 컴파일러)는 **상수 접기(Constant Folding)** 라는 코드 최적화를 수행합니다. 『자바 가상 머신 심층 이해』(중국어 도서)에도 이에 대한 설명이 있습니다.

![](https://oss.javaguide.cn/javaguide/image-20210817142715396.png)

상수 접기는 상수 표현식의 값을 미리 계산해 상수로서 최종 생성 코드에 삽입하며, 이는 Javac 컴파일러가 소스 코드에 적용하는 몇 안 되는 최적화 조치 중 하나입니다(코드 최적화는 거의 대부분 JIT 컴파일러에서 이루어집니다).

`String str3 = "str" + "ing";` 은 컴파일러가 `String str3 = "string";` 으로 최적화해 줍니다.

모든 상수가 접기 대상은 아니며, 컴파일러가 프로그램 컴파일 시점에 값을 확정할 수 있는 상수만 해당합니다.

- 기본 데이터 타입(`byte`, `boolean`, `short`, `char`, `int`, `float`, `long`, `double`)과 문자열 상수
- `final`로 수식한 기본 데이터 타입과 문자열 변수
- 문자열을 "+"로 연결해 얻은 문자열, 기본 데이터 타입 간의 산술 연산(덧셈, 뺄셈, 곱셈, 나눗셈), 기본 데이터 타입의 비트 연산(<<, \>>, \>>>)

**참조의 값은 프로그램 컴파일 시점에 확정할 수 없으므로 컴파일러가 최적화할 수 없습니다.**

객체 참조와 "+"로 문자열을 연결하는 방식은 실제로는 `StringBuilder`가 `append()` 메서드를 호출하는 방식으로 구현되며, 연결이 끝나면 `toString()`을 호출해 `String` 객체를 얻습니다.

```java
String str4 = new StringBuilder().append(str1).append(str2).toString();
```

평소 코드를 작성할 때 여러 문자열 객체를 연결하는 것은 가급적 피하세요. 객체를 다시 생성하게 되기 때문입니다. 문자열을 변경해야 한다면 `StringBuilder`나 `StringBuffer`를 사용할 수 있습니다.

다만 문자열을 `final` 키워드로 선언하면 컴파일러가 이를 상수로 처리하게 할 수 있습니다.

예제 코드:

```java
final String str1 = "str";
final String str2 = "ing";
// 아래 두 표현식은 사실 동일함
String c = "str" + "ing";// 상수 풀의 객체
String d = str1 + str2; // 상수 풀의 객체
System.out.println(c == d);// true
```

`final` 키워드로 수식된 `String`은 컴파일러가 상수로 처리하며, 컴파일러가 프로그램 컴파일 시점에 그 값을 확정할 수 있으므로 효과는 상수에 접근하는 것과 같습니다.

컴파일러가 런타임에야 정확한 값을 알 수 있다면 최적화할 수 없습니다.

예제 코드(`str2`는 런타임에야 값을 확정할 수 있음):

```java
final String str1 = "str";
final String str2 = getStr();
String c = "str" + "ing";// 상수 풀의 객체
String d = str1 + str2; // 힙에 생성된 새로운 객체
System.out.println(c == d);// false
public static String getStr() {
      return "ing";
}
```

## 참고 자료

- String#intern 심층 해설(중국어 글): <https://tech.meituan.com/2014/03/06/in-depth-understanding-string-intern.html>
- Java String 소스 코드 해설(중국어 글): <http://keaper.cn/2020/09/08/java-string-mian-mian-guan/>
- R 대(RednaxelaFX)의 상수 접기 관련 답변(중국어 글): <https://www.zhihu.com/question/55976094/answer/147302764>
