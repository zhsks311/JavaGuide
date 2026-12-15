---
title: Java 키워드 총정리
description: Java에서 자주 쓰는 키워드를 체계적으로 정리합니다. final, static, this, super, volatile, transient, synchronized 등 키워드의 사용법과 차이를 자세히 설명하여 Java 개발자가 핵심 문법을 익히도록 돕습니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 키워드,final 키워드,static 키워드,this 키워드,super 키워드,volatile,transient,synchronized
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/java-keyword-summary.md

# final, static, this, super 키워드 총정리

## final 키워드

**final 키워드는 "최종적인, 수정할 수 없는"이라는 뜻으로, 변화를 가장 싫어하며 클래스, 메서드, 변수를 수식하는 데 쓰입니다. 다음과 같은 특징이 있습니다.**

1. final로 수식한 클래스는 상속할 수 없으며, final 클래스의 모든 멤버 메서드는 암묵적으로 final 메서드로 지정됩니다.

2. final로 수식한 메서드는 재정의할 수 없습니다.

3. final로 수식한 변수는 한 번만 값을 할당할 수 있습니다. 기본 데이터 타입 변수라면 초기화 후 값을 바꿀 수 없고, 참조 타입 변수라면 초기화 후 다른 객체를 가리키도록 다시 지정할 수 없지만 참조하는 객체 자체는 여전히 변경 가능할 수 있습니다. JLS의 "상수 변수(constant variable)" 조건을 만족하는 final 변수만 컴파일 타임 상수입니다.

설명: final 메서드를 사용하는 이유는 두 가지입니다.

1. 메서드를 잠가서 어떤 상속 클래스도 그 의미를 수정하지 못하게 하기 위해서입니다.
2. 효율 때문입니다. 초기 Java 구현에서는 final 메서드를 인라인 호출로 변환했습니다. 하지만 메서드가 너무 크면 인라인 호출로 인한 성능 향상을 전혀 볼 수 없을 수도 있습니다(현재의 Java 버전에서는 이런 최적화를 위해 final 메서드를 사용할 필요가 없습니다).

## static 키워드

**static 키워드는 주로 다음 네 가지 경우에 사용합니다.**

1. **멤버 변수와 멤버 메서드 수식:** static으로 수식된 멤버는 클래스에 속하며, 이 클래스의 개별 객체에 속하지 않고 클래스의 모든 객체가 공유합니다. 클래스 이름으로 호출할 수 있고 그렇게 하기를 권장합니다. 정적 변수의 구체적인 저장 위치는 JVM 구현 세부 사항입니다. JDK 8 이후의 HotSpot을 예로 들면, 클래스 메타데이터는 네이티브 메모리의 메타스페이스에 있고 클래스 정적 변수는 Java 힙에 있습니다. 호출 형식: `클래스명.정적변수명` `클래스명.정적메서드명()`
2. **정적 코드 블록:** 정적 코드 블록은 클래스 안, 메서드 밖에 정의하며, 비정적 코드 블록보다 먼저 실행됩니다(정적 코드 블록 -> 비정적 코드 블록 -> 생성자). 이 클래스로 객체를 몇 개 만들든 정적 코드 블록은 한 번만 실행됩니다.
3. **정적 내부 클래스(static으로 클래스를 수식할 때는 내부 클래스만 가능):** 정적 내부 클래스와 비정적 내부 클래스의 가장 큰 차이는 이렇습니다. 비정적 내부 클래스는 컴파일이 끝난 뒤 자신을 생성한 외부 클래스에 대한 참조를 암묵적으로 가지고 있지만, 정적 내부 클래스는 그렇지 않습니다. 이 참조가 없다는 것은 다음을 의미합니다. 1. 생성할 때 외부 클래스의 생성에 의존하지 않습니다. 2. 외부 클래스의 non-static 멤버 변수와 메서드를 사용할 수 없습니다.
4. **정적 임포트(클래스의 정적 리소스를 가져오는 용도, 1.5 이후의 새 기능):** 형식은 `import static`이며, 이 두 키워드를 함께 쓰면 특정 클래스의 지정한 정적 리소스를 임포트할 수 있습니다. 클래스 이름 없이 그 클래스의 정적 멤버를 호출할 수 있고, 클래스의 정적 멤버 변수와 멤버 메서드를 바로 사용할 수 있습니다.

## this 키워드

this 키워드는 클래스의 현재 인스턴스를 참조하는 데 사용합니다. 예를 들면 다음과 같습니다.

```java
class Manager {
    Employees[] employees;
    void manageEmployees() {
        int totalEmp = this.employees.length;
        System.out.println("Total employees: " + totalEmp);
        this.report();
    }
    void report() { }
}
```

위 예제에서 this 키워드는 두 곳에 쓰였습니다.

- this.employees.length: 클래스 Manager의 현재 인스턴스의 변수에 접근합니다.
- this.report(): 클래스 Manager의 현재 인스턴스의 메서드를 호출합니다.

이 키워드는 선택 사항이므로, 위 예제에서 이 키워드를 쓰지 않아도 똑같이 동작합니다. 다만 이 키워드를 쓰면 코드를 읽고 이해하기가 더 쉬워질 수 있습니다.

## super 키워드

super 키워드는 자식 클래스에서 부모 클래스의 변수와 메서드에 접근하는 데 사용합니다. 예를 들면 다음과 같습니다.

```java
public class Super {
    protected int number;
    protected void showNumber() {
        System.out.println("number = " + number);
    }
}
public class Sub extends Super {
    void bar() {
        super.number = 10;
        super.showNumber();
    }
}
```

위 예제에서 Sub 클래스는 부모 클래스의 멤버 변수 number에 접근하고, 부모 클래스 Super의 `showNumber()` 메서드를 호출합니다.

**this와 super를 사용할 때 주의할 점:**

- 생성자에서 `super()`로 부모 클래스의 다른 생성자를 호출할 때는 그 문장이 생성자의 첫 줄에 있어야 하며, 그렇지 않으면 컴파일러가 오류를 냅니다. 또한 this로 같은 클래스의 다른 생성자를 호출할 때도 첫 줄에 두어야 합니다.
- this와 super는 static 메서드에서 사용할 수 없습니다.

**간단히 설명하면:**

static으로 수식된 멤버는 클래스에 속하며, 정적 컨텍스트에는 현재 인스턴스가 없으므로 `this`를 쓸 수 없습니다. `super`도 "부모 클래스 객체"를 가리키는 독립적인 참조가 아니라 부모 클래스의 멤버에 접근하거나 부모 클래스 생성자를 호출하기 위한 제한된 문법 형태이므로, 마찬가지로 정적 컨텍스트에서 사용할 수 없습니다.

## 참고 자료

- <https://www.codejava.net/java-core/the-java-language/java-keywords>
- <https://blog.csdn.net/u013393958/article/details/79881037>

# static 키워드 상세 설명

## static 키워드는 주로 다음 네 가지 경우에 사용합니다

1. 멤버 변수와 멤버 메서드 수식
2. 정적 코드 블록
3. 클래스 수식(내부 클래스만 가능)
4. 정적 임포트(클래스의 정적 리소스를 가져오는 용도, 1.5 이후의 새 기능)

### 멤버 변수와 멤버 메서드 수식(자주 사용)

static으로 수식된 멤버는 클래스에 속하며, 이 클래스의 개별 객체에 속하지 않고 클래스의 모든 객체가 공유합니다. 클래스 이름으로 호출할 수 있고 그렇게 하기를 권장합니다. 정적 변수의 구체적인 저장 위치는 JVM 구현 세부 사항입니다.

메서드 영역은 Java 힙과 마찬가지로 모든 스레드가 공유하는 런타임 데이터 영역입니다. JVM 명세에 따르면 여기에는 런타임 상수 풀, 필드와 메서드 데이터, 메서드와 생성자의 코드 등 각 클래스의 구조 정보가 저장됩니다. 구체적인 저장 레이아웃은 JVM 구현이 결정합니다.

JDK 7 및 그 이전 버전의 HotSpot에서 메서드 영역은 주로 영구 세대(PermGen)로 구현되었지만, 메서드 영역과 영구 세대가 같은 것은 아닙니다. JDK 8에서는 영구 세대가 제거되었고, 클래스 메타데이터는 네이티브 메모리의 메타스페이스에 저장되며, 문자열 상수와 클래스 정적 변수 등은 Java 힙에 있습니다.

호출 형식:

- `클래스명.정적변수명`
- `클래스명.정적메서드명()`

변수나 메서드가 private이면 해당 속성이나 메서드는 클래스 내부에서만 접근할 수 있고 클래스 외부에서는 접근할 수 없다는 뜻입니다.

테스트 방법:

```java
public class StaticBean {
    String name;
    //정적 변수
    static int age;
    public StaticBean(String name) {
        this.name = name;
    }
    //정적 메서드
    static void sayHello() {
        System.out.println("Hello i am java");
    }
    @Override
    public String toString() {
        return "StaticBean{"+
                "name=" + name + ",age=" + age +
                "}";
    }
}
```

```java
public class StaticDemo {
    public static void main(String[] args) {
        StaticBean staticBean = new StaticBean("1");
        StaticBean staticBean2 = new StaticBean("2");
        StaticBean staticBean3 = new StaticBean("3");
        StaticBean staticBean4 = new StaticBean("4");
        StaticBean.age = 33;
        System.out.println(staticBean + " " + staticBean2 + " " + staticBean3 + " " + staticBean4);
        //StaticBean{name=1,age=33} StaticBean{name=2,age=33} StaticBean{name=3,age=33} StaticBean{name=4,age=33}
        StaticBean.sayHello();//Hello i am java
    }
}
```

### 정적 코드 블록

정적 코드 블록은 클래스 안, 메서드 밖에 정의하며, 비정적 코드 블록보다 먼저 실행됩니다(정적 코드 블록 -> 비정적 코드 블록 -> 생성자). 이 클래스로 객체를 몇 개 만들든 정적 코드 블록은 한 번만 실행됩니다.

정적 코드 블록의 형식은 다음과 같습니다.

```plain
static {
문장;
}
```

한 클래스에 정적 코드 블록은 여러 개 있을 수 있고 위치는 자유롭게 둘 수 있으며, 어떤 메서드 본문 안에도 있지 않습니다. 정적 코드 블록은 클래스 초기화 시점에 실행됩니다. 여러 개이면 JVM은 클래스에 나타난 순서대로 차례로 실행하며, 각 코드 블록은 한 번만 실행됩니다. 클래스 로딩은 초기화보다 먼저 일어날 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/88531075.jpg)

정적 코드 블록은 자신보다 뒤에 정의된 정적 변수에 값을 할당할 수는 있지만 접근(읽기)할 수는 없습니다.

### 정적 내부 클래스

정적 내부 클래스와 비정적 내부 클래스의 가장 큰 차이는 이렇습니다. 비정적 내부 클래스는 컴파일이 끝난 뒤 자신을 생성한 외부 클래스에 대한 참조를 암묵적으로 가지고 있지만, 정적 내부 클래스는 그렇지 않습니다. 이 참조가 없다는 것은 다음을 의미합니다.

1. 생성할 때 외부 클래스의 생성에 의존하지 않습니다.
2. 외부 클래스의 non-static 멤버 변수와 메서드를 사용할 수 없습니다.

Example(정적 내부 클래스로 싱글톤 패턴 구현)

```java
public class Singleton {
    //기본 생성자로 객체를 생성하는 것을 막기 위해 private으로 선언
    private Singleton() {
    }
   // private으로 선언해 이 정적 내부 클래스가 Singleton 클래스 안에서만 접근 가능함을 나타냄
    private static class SingletonHolder {
        private static final Singleton INSTANCE = new Singleton();
    }
    public static Singleton getUniqueInstance() {
        return SingletonHolder.INSTANCE;
    }
}
```

`getUniqueInstance()`를 호출해 `SingletonHolder.INSTANCE`를 처음 능동적으로 사용할 때 `SingletonHolder`가 초기화되며, 이때 `INSTANCE`가 초기화됩니다. JVM은 `SingletonHolder`를 더 일찍 로드할 수 있지만 그렇다고 정적 초기화를 실행하지는 않으며, 이 클래스가 한 번만 초기화됨을 보장합니다.

이 방식은 지연 초기화(lazy initialization)의 장점이 있을 뿐만 아니라 JVM이 스레드 안전성도 지원해 줍니다.

### 정적 임포트

형식은 import static입니다.

이 두 키워드를 함께 쓰면 특정 클래스의 지정한 정적 리소스를 임포트할 수 있고, 클래스 이름 없이 그 클래스의 정적 멤버를 호출할 수 있으며, 클래스의 정적 멤버 변수와 멤버 메서드를 바로 사용할 수 있습니다.

```java
 //Math의 모든 정적 리소스를 임포트하면 그 안의 정적 메서드를 클래스 이름 없이 바로 사용할 수 있음
 //특정 정적 메서드 하나만 임포트하려면 *를 해당 메서드 이름으로 바꾸면 됨
import static java.lang.Math.*;//import static java.lang.Math.max;로 바꾸면 정적 메서드 max만 지정해 임포트할 수 있음
public class Demo {
  public static void main(String[] args) {
    int max = max(1,2);
    System.out.println(max);
  }
}
```

## 보충 내용

### 정적 메서드와 비정적 메서드

정적 메서드는 클래스 자체에 속하고, 비정적 메서드는 그 클래스에서 생성된 각 객체에 속합니다. 메서드가 하는 일이 그 클래스의 개별 변수나 메서드에 의존하지 않는다면 static으로 만드세요(프로그램의 메모리 사용량이 더 적어집니다). 그렇지 않다면 비정적이어야 합니다.

Example

```java
class Foo {
    int i;
    public Foo(int i) {
       this.i = i;
    }
    public static String method1() {
       return "An example string that doesn't depend on i (an instance variable)";
    }
    public int method2() {
       return this.i + 1;  //Depends on i
    }
}
```

정적 메서드는 `Foo.method1()`처럼 호출할 수 있습니다. 이 방식으로 method2를 호출하려고 하면 실패합니다. 하지만 다음과 같이 하면 동작합니다.

```java
Foo bar = new Foo(1);
bar.method2();
```

정리:

- 외부에서 정적 메서드를 호출할 때는 "클래스명.메서드명" 방식도, "객체명.메서드명" 방식도 사용할 수 있습니다. 반면 인스턴스 메서드는 후자의 방식만 가능합니다. 즉 정적 메서드는 객체를 생성하지 않고도 호출할 수 있습니다.
- 정적 메서드가 같은 클래스의 멤버에 접근할 때는 정적 멤버(정적 멤버 변수와 정적 메서드)에만 접근할 수 있고 인스턴스 멤버 변수와 인스턴스 메서드에는 접근할 수 없습니다. 인스턴스 메서드에는 이런 제한이 없습니다.

### `static{}` 정적 코드 블록과 `{}` 비정적 코드 블록(생성자 코드 블록)

공통점: 둘 다 클래스에 여러 개 정의할 수 있습니다. 같은 클래스의 여러 정적 코드 블록은 텍스트 순서대로 클래스 초기화 과정에 포함되고, 여러 인스턴스 초기화 블록은 텍스트 순서대로 인스턴스 초기화 과정에 포함됩니다.

차이점: 정적 코드 블록은 클래스 초기화 시점에 한 번 실행되며, 실행을 유발하는 시점이 반드시 첫 번째 `new`는 아닙니다. 비정적 코드 블록(인스턴스 초기화 블록)은 새 인스턴스를 초기화할 때마다 실행되며, 인스턴스 필드 초기화자와 텍스트 순서대로 인스턴스 초기화 과정에 포함됩니다. 이들은 부모 클래스 생성자가 반환된 뒤, 생성자의 나머지 문장이 실행되기 전에 실행됩니다. 생성자가 `this(...)`로 같은 클래스의 다른 생성자에게 위임하는 경우, 이 초기화 과정은 위임 체인에서 실제로 부모 클래스 생성자를 호출하는 생성자가 수행합니다. 일반 메서드 안의 단독 코드 블록은 지역 코드 블록일 뿐 인스턴스 초기화 블록이 아닙니다.

> **🐛 정정(참고: [issue #677](https://github.com/Snailclimb/JavaGuide/issues/677))**: 정적 코드 블록은 처음 객체를 new할 때 실행될 수 있지만, 처음 new할 때만 실행되는 것은 아닙니다. 예를 들어 `Class.forName("ClassDemo")`로 Class 객체를 생성할 때도 실행되므로, new나 `Class.forName("ClassDemo")` 모두 정적 코드 블록을 실행합니다.
> 일반적으로 프로젝트에서 가장 자주 쓰는 변수나 객체처럼 프로젝트가 시작될 때 반드시 실행해야 하는 코드가 있다면 정적 코드 블록을 사용해야 하며, 이런 코드는 능동적으로 실행됩니다. `Arrays` 클래스, `Character` 클래스, `String` 클래스 등처럼 객체를 생성하지 않고도 클래스의 메서드를 호출할 수 있게 설계하려면 정적 메서드를 사용해야 합니다. 둘의 차이는 정적 코드 블록은 자동으로 실행되고 정적 메서드는 호출될 때만 실행된다는 점입니다.

Example:

```java
public class Test {
    public Test() {
        System.out.print("기본 생성자!--");
    }
    //비정적 코드 블록
    {
        System.out.print("비정적 코드 블록!--");
    }
    //정적 코드 블록
    static {
        System.out.print("정적 코드 블록!--");
    }
    private static void test() {
        System.out.print("정적 메서드 안의 내용! --");
        {
            System.out.print("정적 메서드 안의 코드 블록!--");
        }
    }
    public static void main(String[] args) {
        Test test = new Test();
        Test.test();//정적 코드 블록!--정적 메서드 안의 내용! --정적 메서드 안의 코드 블록!--
    }
}
```

위 코드의 출력:

```plain
정적 코드 블록!--비정적 코드 블록!--기본 생성자!--정적 메서드 안의 내용! --정적 메서드 안의 코드 블록!--
```

`Test.test();`만 실행했을 때의 출력:

```plain
정적 코드 블록!--정적 메서드 안의 내용! --정적 메서드 안의 코드 블록!--
```

`Test test = new Test();`만 실행했을 때의 출력:

```plain
정적 코드 블록!--비정적 코드 블록!--기본 생성자!--
```

비정적 코드 블록과 생성자의 차이는 이렇습니다. 비정적 코드 블록은 모든 객체를 공통으로 초기화하고, 생성자는 해당 객체를 초기화합니다. 생성자는 여러 개일 수 있으며 어떤 생성자를 실행하느냐에 따라 만들어지는 객체가 달라지지만, 어떤 객체를 만들든 항상 같은 생성자 코드 블록이 먼저 실행됩니다. 즉 생성자 코드 블록에는 서로 다른 객체들의 공통 초기화 내용이 정의됩니다.

### 참고 자료

- <https://blog.csdn.net/chen13579867831/article/details/78995480>
- <https://www.cnblogs.com/chenssy/p/3388487.html>
- <https://www.cnblogs.com/Qian123/p/5713440.html>
