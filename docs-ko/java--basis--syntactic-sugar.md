---
title: Java 문법적 설탕(Syntactic Sugar) 상세 설명
description: Java 문법적 설탕의 원리를 깊이 있게 분석합니다. 오토박싱/언박싱, 제네릭 소거, 향상된 for, 가변 인자, 열거형, Lambda 등 문법적 설탕의 컴파일 시점 구현 메커니즘을 상세히 설명하고, 사용상의 오해를 피하는 방법을 다룹니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 문법적 설탕,오토박싱 언박싱,제네릭 소거,향상된 for 루프,가변 인자,열거형,내부 클래스,Lambda 표현식,문법적 설탕 원리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/syntactic-sugar.md

> 저자: Hollis
>
> 원문: <https://mp.weixin.qq.com/s/o4XdEMq1DL-nBS-f8Za5Aw>

문법적 설탕은 대기업 Java 면접에서 자주 묻는 지식입니다.

이 글은 Java 컴파일 원리의 관점에서 바이트코드와 class 파일까지 파고들어 하나씩 풀어내며, Java의 문법적 설탕의 원리와 사용법을 알아봅니다. Java 문법적 설탕을 사용하는 방법을 익히는 동시에 그 배후의 원리까지 이해하도록 돕습니다.

## 문법적 설탕이란?

**문법적 설탕(Syntactic Sugar)** 은 당의(sugar coating) 문법이라고도 하며, 영국의 컴퓨터 과학자 Peter.J.Landin이 만든 용어입니다. 컴퓨터 언어에 추가된 어떤 문법으로, 이 문법은 언어의 기능에는 영향을 주지 않지만 프로그래머가 더 편리하게 사용할 수 있게 해 줍니다. 간단히 말해 문법적 설탕은 프로그램을 더 간결하게 만들고 가독성을 높입니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/syntactic-sugar/image-20220818175953954.png)

> 재미있게도 프로그래밍 분야에는 문법적 설탕 외에 문법적 소금(syntactic salt)과 문법적 사카린(syntactic saccharin)이라는 개념도 있지만, 지면 관계상 여기서는 더 다루지 않습니다.

우리가 아는 프로그래밍 언어에는 거의 모두 문법적 설탕이 있습니다. 저자는 문법적 설탕의 많고 적음이 언어가 얼마나 뛰어난지를 판단하는 기준 중 하나라고 생각합니다. 많은 사람들이 Java를 "저당(low sugar) 언어"라고 하지만, 사실 Java 7부터 Java 언어 수준에서 계속 여러 설탕을 추가해 왔으며, 주로 "Project Coin" 프로젝트 아래에서 개발되었습니다. 지금도 Java가 저당이라고 생각하는 사람이 있지만, 앞으로도 계속 "고당(high sugar)" 방향으로 발전할 것입니다.

## Java에는 어떤 대표적인 문법적 설탕이 있을까?

앞서 언급했듯이 문법적 설탕은 주로 개발자가 편리하게 사용하도록 존재합니다. 하지만 사실 **Java 가상 머신은 이런 문법적 설탕을 지원하지 않습니다. 이런 문법적 설탕은 컴파일 단계에서 단순한 기본 문법 구조로 환원되며, 이 과정이 바로 디슈가링(desugar, 문법적 설탕 해제)입니다.**

컴파일 이야기가 나왔으니 다들 아시겠지만, Java 언어에서 `javac` 명령은 확장자가 `.java`인 소스 파일을 Java 가상 머신에서 실행할 수 있는 확장자 `.class`의 바이트코드로 컴파일합니다. `com.sun.tools.javac.main.JavaCompiler`의 소스 코드를 보면 `compile()` 안에 `desugar()`를 호출하는 단계가 있는데, 이 메서드가 바로 디슈가링의 구현을 담당합니다.

Java에서 가장 많이 쓰이는 문법적 설탕에는 주로 제네릭, 가변 길이 인자, 조건부 컴파일, 오토박싱/언박싱, 내부 클래스 등이 있습니다. 이 글에서는 이런 문법적 설탕 뒤에 숨은 원리를 분석합니다. 설탕 옷을 한 겹씩 벗겨 그 본질을 살펴보겠습니다.

여기서는 [디컴파일](https://mp.weixin.qq.com/s?__biz=MzI3NzE0NjcwMg==&mid=2650120609&idx=1&sn=5659f96310963ad57d55b48cee63c788&chksm=f36bbc80c41c3596a1e4bf9501c6280481f1b9e06d07af354474e6f3ed366fef016df673a7ba&scene=21#wechat_redirect)을 사용하며, [Decompilers online](http://www.javadecompilers.com/)에서 Class 파일을 온라인으로 디컴파일할 수 있습니다.

### switch의 String과 열거형 지원

앞서 언급했듯이 Java 7부터 Java 언어의 문법적 설탕이 점차 풍부해졌는데, 그중 비교적 중요한 것이 Java 7에서 `switch`가 `String`을 지원하기 시작한 것입니다.

시작하기 전에 짚고 넘어가면, 초기 Java의 `switch`는 `byte`, `short`, `char`, `int`와 그에 대응하는 래퍼 타입을 지원했으며 `boolean`, `long`, `float`, `double`은 지원하지 않았습니다. `char`는 UTF-16 코드 단위를 나타내며 ASCII 타입이 아닙니다. 이후 Java는 열거형과 `String` 같은 참조 타입에 대한 지원을 추가했습니다.

그럼 `switch`의 `String` 지원을 살펴보겠습니다. 다음 코드가 있습니다.

```java
public class switchDemoString {
    public static void main(String[] args) {
        String str = "world";
        switch (str) {
        case "hello":
            System.out.println("hello");
            break;
        case "world":
            System.out.println("world");
            break;
        default:
            break;
        }
    }
}
```

디컴파일한 내용은 다음과 같습니다.

```java
public class switchDemoString
{
    public switchDemoString()
    {
    }
    public static void main(String args[])
    {
        String str = "world";
        String s;
        switch((s = str).hashCode())
        {
        default:
            break;
        case 99162322:
            if(s.equals("hello"))
                System.out.println("hello");
            break;
        case 113318802:
            if(s.equals("world"))
                System.out.println("world");
            break;
        }
    }
}
```

특정 버전의 `javac`가 생성하고 디컴파일한 이 코드에서 볼 수 있듯이, **문자열 `switch`는 `hashCode()` 분기와 `equals()` 검증으로 변환되었습니다.** 이것은 컴파일러의 구현 전략이며, JLS가 강제하는 바이트코드 형태가 아닙니다.

자세히 보면 실제로 `switch`를 수행하는 것은 해시값이고, 그다음 `equals` 메서드로 비교하여 안전성을 검사한다는 것을 알 수 있습니다. 해시 충돌이 발생할 수 있으므로 이 검사는 필수입니다. 따라서 성능은 열거형이나 순수 정수 상수로 `switch`하는 것만 못하지만, 그렇게 나쁘지도 않습니다.

### 제네릭

많은 언어가 제네릭을 지원하지만, 컴파일러마다 제네릭을 처리하는 방식이 다르다는 것은 많은 분들이 모릅니다. 일반적으로 컴파일러가 제네릭을 처리하는 방식은 `Code specialization`과 `Code sharing` 두 가지입니다. C++와 C#은 `Code specialization` 처리 메커니즘을 사용하고, Java는 `Code sharing` 메커니즘을 사용합니다.

> Code sharing 방식은 각 제네릭 타입마다 유일한 바이트코드 표현을 만들고, 그 제네릭 타입의 인스턴스를 모두 이 유일한 바이트코드 표현에 매핑합니다. 여러 제네릭 클래스 인스턴스를 유일한 바이트코드 표현에 매핑하는 것은 타입 소거(`type erasure`)를 통해 구현됩니다.

즉, **Java 가상 머신은 `Map<String, String> map` 같은 문법을 아예 알지 못합니다. 컴파일 단계에서 타입 소거 방식으로 디슈가링해야 합니다.**

타입 소거의 주요 과정은 다음과 같습니다. 1. 모든 제네릭 매개변수를 가장 왼쪽 경계(가장 상위 부모 타입) 타입으로 대체합니다. 2. 모든 타입 매개변수를 제거합니다.

다음 코드는

```java
Map<String, String> map = new HashMap<String, String>();
map.put("name", "hollis");
map.put("wechat", "Hollis");
map.put("blog", "www.hollischuang.com");
```

디슈가링 후 다음과 같이 바뀝니다.

```java
Map map = new HashMap();
map.put("name", "hollis");
map.put("wechat", "Hollis");
map.put("blog", "www.hollischuang.com");
```

다음 코드는

```java
public static <A extends Comparable<A>> A max(Collection<A> xs) {
    Iterator<A> xi = xs.iterator();
    A w = xi.next();
    while (xi.hasNext()) {
        A x = xi.next();
        if (w.compareTo(x) < 0)
            w = x;
    }
    return w;
}
```

타입 소거 후 다음과 같이 바뀝니다.

```java
 public static Comparable max(Collection xs){
    Iterator xi = xs.iterator();
    Comparable w = (Comparable)xi.next();
    while(xi.hasNext())
    {
        Comparable x = (Comparable)xi.next();
        if(w.compareTo(x) < 0)
            w = x;
    }
    return w;
}
```

**가상 머신에는 제네릭이 없고 일반 클래스와 일반 메서드만 있습니다. 모든 제네릭 클래스의 타입 매개변수는 컴파일 시점에 소거되며, 제네릭 클래스는 자신만의 `Class` 클래스 객체를 갖지 않습니다. 예를 들어 `List<String>.class`나 `List<Integer>.class`는 존재하지 않고 `List.class`만 있습니다.**

### 오토박싱과 언박싱

오토박싱은 Java가 원시 타입 값을 대응하는 객체로 자동 변환하는 것입니다. 예를 들어 int 변수를 Integer 객체로 변환하는 이 과정을 박싱이라 하고, 반대로 Integer 객체를 int 타입 값으로 변환하는 과정을 언박싱이라 합니다. 여기서의 박싱과 언박싱은 사람이 하지 않고 자동으로 이루어지는 변환이므로 오토박싱과 오토언박싱이라고 부릅니다. 원시 타입 byte, short, char, int, long, float, double, boolean에 대응하는 래퍼 클래스는 Byte, Short, Character, Integer, Long, Float, Double, Boolean입니다.

먼저 오토박싱 코드를 보겠습니다.

```java
 public static void main(String[] args) {
    int i = 10;
    Integer n = i;
}
```

디컴파일한 코드는 다음과 같습니다.

```java
public static void main(String args[])
{
    int i = 10;
    Integer n = Integer.valueOf(i);
}
```

이번에는 오토언박싱 코드를 보겠습니다.

```java
public static void main(String[] args) {

    Integer i = 10;
    int n = i;
}
```

디컴파일한 코드는 다음과 같습니다.

```java
public static void main(String args[])
{
    Integer i = Integer.valueOf(10);
    int n = i.intValue();
}
```

디컴파일된 내용을 보면 박싱할 때 자동으로 호출되는 것은 `Integer`의 `valueOf(int)` 메서드이고, 언박싱할 때 자동으로 호출되는 것은 `Integer`의 `intValue` 메서드임을 알 수 있습니다.

따라서 **박싱 과정은 래퍼 클래스의 valueOf 메서드를 호출하여 구현되고, 언박싱 과정은 래퍼 클래스의 xxxValue 메서드를 호출하여 구현됩니다.**

### 가변 길이 인자

가변 인자(`variable arguments`)는 Java 1.5에서 도입된 기능입니다. 메서드가 임의 개수의 값을 인자로 받을 수 있게 해 줍니다.

다음 가변 인자 코드를 보겠습니다. `print` 메서드가 가변 인자를 받습니다.

```java
public static void main(String[] args)
    {
        print("Holis", "공식 계정:Hollis", "블로그：www.hollischuang.com", "QQ：907607222");
    }

public static void print(String... strs)
{
    for (int i = 0; i < strs.length; i++)
    {
        System.out.println(strs[i]);
    }
}
```

디컴파일한 코드:

```java
 public static void main(String args[])
{
    print(new String[] {
        "Holis", "\uACF5\uC2DD\u0020\uACC4\uC815:Hollis", "\uBE14\uB85C\uADF8\uFF1Awww.hollischuang.com", "QQ\uFF1A907607222"
    });
}

public static transient void print(String strs[])
{
    for(int i = 0; i < strs.length; i++)
        System.out.println(strs[i]);

}
```

디컴파일된 코드를 보면, 가변 인자를 사용할 때 먼저 배열을 만들고 그 배열의 길이는 메서드를 호출할 때 전달한 실제 인자의 개수이며, 그다음 인자 값을 모두 이 배열에 넣고, 이 배열을 호출되는 메서드의 인자로 전달합니다. (참고: `transient`는 멤버 변수를 수식할 때만 의미가 있습니다. 여기서 "메서드를 수식"하는 것처럼 보이는 이유는 javassist에서 `transient`와 `vararg`를 같은 수치로 나타내기 때문입니다. [여기](https://github.com/jboss-javassist/javassist/blob/7302b8b0a09f04d344a26ebe57f29f3db43f2a3e/src/main/javassist/bytecode/AccessFlag.java#L32)를 참고하세요.)

### 열거형

Java SE5는 새로운 타입인 Java의 열거형 타입을 제공했습니다. `enum` 키워드로 이름이 붙은 값의 유한 집합을 하나의 새로운 타입으로 만들 수 있고, 이 이름 붙은 값들을 일반적인 프로그램 구성 요소로 사용할 수 있습니다. 매우 유용한 기능입니다.

소스 코드를 보려면 먼저 클래스가 있어야 하는데, 열거형 타입은 도대체 어떤 클래스일까요? `enum`일까요? 답은 분명히 아닙니다. `enum`은 `class`처럼 단지 키워드일 뿐이며 클래스가 아닙니다. 그렇다면 열거형은 어떤 클래스가 관리할까요? 간단히 열거형을 하나 작성해 보겠습니다.

```java
public enum t {
    SPRING,SUMMER;
}
```

그런 다음 디컴파일을 사용해 이 코드가 실제로 어떻게 구현되어 있는지 보겠습니다. 디컴파일한 코드 내용은 다음과 같습니다.

```java
// 열거형의 바이너리 이름은 여전히 t이며, Java 식별자는 대소문자를 구분합니다
public final class t extends Enum
{
    private t(String s, int i)
    {
        super(s, i);
    }
    public static t[] values()
    {
        t at[];
        int i;
        t at1[];
        System.arraycopy(at = ENUM$VALUES, 0, at1 = new t[i = at.length], 0, i);
        return at1;
    }

    public static t valueOf(String s)
    {
        return (t) Enum.valueOf(t.class, s);
    }

    public static final t SPRING;
    public static final t SUMMER;
    private static final t ENUM$VALUES[];
    static
    {
        SPRING = new t("SPRING", 0);
        SUMMER = new t("SUMMER", 1);
        ENUM$VALUES = (new t[] {
            SPRING, SUMMER
        });
    }
}
```

디컴파일된 코드를 보면 `public final class t extends Enum`이므로 이 클래스가 `Enum` 클래스를 상속함을 알 수 있습니다. 현재 열거형은 상수별 클래스 본문을 포함하지 않으므로 암묵적으로 `final`입니다.

**`enum`으로 정의한 열거형 클래스는 `Enum`을 직접 상속하므로 다른 클래스를 명시적으로 상속할 수 없고, 일반 클래스가 이를 상속할 수도 없습니다. 상수별 클래스 본문이 없는 열거형 클래스는 암묵적으로 `final`입니다. 상수별 클래스 본문을 가진 열거 상수가 하나라도 선언되면 열거형 클래스는 암묵적으로 `sealed`가 되며, 이 상수별 클래스 본문은 허용된(permitted) 익명 하위 클래스에 대응합니다.**

### 내부 클래스

내부 클래스는 중첩 클래스라고도 하며, 내부 클래스를 외부 클래스의 일반 멤버로 이해하면 됩니다.

**내부 클래스도 문법적 설탕인 이유는 컴파일 시점의 개념일 뿐이기 때문입니다. `outer.java`에 내부 클래스 `inner`를 정의하고 컴파일에 성공하면 완전히 다른 두 개의 `.class` 파일, 즉 `outer.class`와 `outer$inner.class`가 생성됩니다. 다만 JLS는 중첩 클래스가 어떤 바깥 클래스나 인터페이스와도 같은 단순 이름을 갖는 것을 명시적으로 금지합니다.**

```java
public class OuterClass {
    private String userName;

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public static void main(String[] args) {

    }

    class InnerClass{
        private String name;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }
    }
}
```

위 코드를 컴파일하면 class 파일 두 개 `OuterClass$InnerClass.class`, `OuterClass.class`가 생성됩니다. `OuterClass.class` 파일을 디컴파일하려고 하면 명령줄에 다음 내용이 출력됩니다: `Parsing OuterClass.class...Parsing inner class OuterClass$InnerClass.class... Generating OuterClass.jad`. 두 파일을 모두 디컴파일하여 하나의 `OuterClass.jad` 파일로 함께 생성합니다. 파일 내용은 다음과 같습니다.

```java
public class OuterClass
{
    class InnerClass
    {
        public String getName()
        {
            return name;
        }
        public void setName(String name)
        {
            this.name = name;
        }
        private String name;
        final OuterClass this$0;

        InnerClass()
        {
            this.this$0 = OuterClass.this;
            super();
        }
    }

    public OuterClass()
    {
    }
    public String getUserName()
    {
        return userName;
    }
    public void setUserName(String userName){
        this.userName = userName;
    }
    public static void main(String args1[])
    {
    }
    private String userName;
}
```

**내부 클래스가 외부 클래스의 private 속성을 사용할 수 있는 이유**:

InnerClass에 외부 클래스의 userName 속성을 출력하는 메서드를 추가해 보겠습니다.

```java
//다른 속성은 생략
public class OuterClass {
    private String userName;
    ......
    class InnerClass{
    ......
        public void printOut(){
            System.out.println("Username from OuterClass:"+userName);
        }
    }
}

// 이때 javap -p 명령으로 OuterClass를 디컴파일한 결과:
public classOuterClass {
    private String userName;
    ......
    static String access$000(OuterClass);
}
// 이때 InnerClass의 디컴파일 결과:
class OuterClass$InnerClass {
    final OuterClass this$0;
    ......
    public void printOut();
}

```

실제로 컴파일이 끝난 뒤 inner 인스턴스 내부에는 보통 outer 인스턴스를 가리키는 참조 `this$0`가 있습니다. JDK 10 및 그 이전 버전이 생성한 class 파일에서는 컴파일러가 보통 `access$000` 같은 합성(synthetic) 접근 메서드를 통해 중첩 클래스 사이의 private 멤버 접근을 구현하므로, 디컴파일한 `printOut()` 메서드는 대략 다음과 같습니다. JDK 11부터는 nest 기반 접근 제어가 도입되어, 같은 nest 안의 클래스는 서로의 private 멤버에 직접 접근할 수 있으므로 보통 이런 합성 접근 메서드가 필요하지 않습니다.

```java
public void printOut() {
    System.out.println("Username from OuterClass:" + OuterClass.access$000(this.this$0));
}
```

보충:

1. JDK 10 및 그 이전 버전의 전형적인 `javac` 출력에서는 익명 내부 클래스, 지역 내부 클래스, 정적 내부 클래스도 합성 접근 메서드를 통해 private 속성을 얻을 수 있습니다. JDK 11부터는 보통 nest 기반 접근 제어를 사용합니다.
2. 정적 내부 클래스에는 `this$0` 참조가 없습니다.
3. 익명 내부 클래스와 지역 내부 클래스는 지역 변수를 복사해서 사용하며, 이 변수는 초기화된 뒤에는 수정할 수 없습니다. 다음은 예시입니다.

```java
public class OuterClass {
    private String userName;

    public void test(){
        //여기서 i는 1로 초기화된 뒤에는 더 이상 수정할 수 없습니다
        int i=1;
        class Inner{
            public void printName(){
                System.out.println(userName);
                System.out.println(i);
            }
        }
    }
}
```

디컴파일 후:

```java
//javap 명령으로 Inner를 디컴파일한 결과
//i가 내부 클래스로 복사되며 final임
class OuterClass$1Inner {
  final int val$i;
  final OuterClass this$0;
  OuterClass$1Inner();
  public void printName();
}

```

### 조건부 컴파일

일반적으로 프로그램의 모든 코드 줄은 컴파일에 참여합니다. 하지만 때로는 프로그램 코드 최적화를 위해 그중 일부만 컴파일하고 싶을 때가 있습니다. 이때 프로그램에 조건을 추가하여 컴파일러가 조건을 만족하는 코드만 컴파일하고 만족하지 않는 코드는 버리도록 하는데, 이것이 조건부 컴파일입니다.

C나 CPP에서는 전처리문으로 조건부 컴파일을 구현할 수 있습니다. 사실 Java에서도 조건부 컴파일을 구현할 수 있습니다. 먼저 코드를 보겠습니다.

```java
public class ConditionalCompilation {
    public static void main(String[] args) {
        final boolean DEBUG = true;
        if(DEBUG) {
            System.out.println("Hello, DEBUG!");
        }

        final boolean ONLINE = false;

        if(ONLINE){
            System.out.println("Hello, ONLINE!");
        }
    }
}
```

디컴파일한 코드는 다음과 같습니다.

```java
public class ConditionalCompilation
{

    public ConditionalCompilation()
    {
    }

    public static void main(String args[])
    {
        boolean DEBUG = true;
        System.out.println("Hello, DEBUG!");
        boolean ONLINE = false;
    }
}
```

먼저 디컴파일된 코드에 `System.out.println("Hello, ONLINE!");`이 없다는 것을 알 수 있는데, 이것이 바로 조건부 컴파일입니다. `if(ONLINE)`이 false일 때 컴파일러는 그 안의 코드를 컴파일하지 않았습니다.

따라서 **Java 문법의 조건부 컴파일은 조건이 상수인 if 문을 통해 구현됩니다. 그 원리도 Java 언어의 문법적 설탕입니다. if 판단 조건의 참/거짓에 따라 컴파일러가 false인 분기의 코드 블록을 직접 제거합니다. 이 방식으로 구현한 조건부 컴파일은 반드시 메서드 본문 안에서 구현해야 하며, Java 클래스 전체 구조나 클래스의 속성에 대해서는 조건부 컴파일을 할 수 없습니다. 이는 C/C++의 조건부 컴파일과 비교하면 확실히 제약이 더 많습니다. Java 언어 설계 초기에는 조건부 컴파일 기능을 도입하지 않았는데, 제약이 있더라도 없는 것보다는 낫습니다.**

### 단언문(assert)

Java에서 `assert` 키워드는 JAVA SE 1.4부터 도입되었습니다. 이전 버전의 Java 코드에서 `assert`를 식별자로 사용해 오류가 나는 것을 피하기 위해, Java는 실행 시 기본적으로 단언 검사를 활성화하지 않습니다(이때 모든 단언문은 무시됩니다!). 단언 검사를 켜려면 `-enableassertions` 또는 `-ea` 스위치로 활성화해야 합니다.

단언을 포함한 코드를 보겠습니다.

```java
public class AssertTest {
    public static void main(String args[]) {
        int a = 1;
        int b = 1;
        assert a == b;
        System.out.println("공식 계정：Hollis");
        assert a != b : "Hollis";
        System.out.println("블로그：www.hollischuang.com");
    }
}
```

디컴파일한 코드는 다음과 같습니다.

```java
public class AssertTest {
   public AssertTest()
    {
    }
    public static void main(String args[])
{
    int a = 1;
    int b = 1;
    if(!$assertionsDisabled && a != b)
        throw new AssertionError();
    System.out.println("\uACF5\uC2DD\u0020\uACC4\uC815\uFF1AHollis");
    if(!$assertionsDisabled && a == b)
    {
        throw new AssertionError("Hollis");
    } else
    {
        System.out.println("\uBE14\uB85C\uADF8\uFF1Awww.hollischuang.com");
        return;
    }
}

static final boolean $assertionsDisabled = !com/hollis/suguar/AssertTest.desiredAssertionStatus();

}
```

디컴파일된 코드가 우리가 작성한 코드보다 훨씬 복잡한 것이 분명합니다. 따라서 assert라는 문법적 설탕을 사용해 많은 코드를 아낄 수 있습니다. **사실 단언의 내부 구현은 if 문입니다. 단언 결과가 true이면 아무것도 하지 않고 프로그램이 계속 실행되며, 단언 결과가 false이면 프로그램이 `AssertionError`를 던져 실행을 중단시킵니다.** `-enableassertions`는 \$assertionsDisabled 필드의 값을 설정합니다.

### 숫자 리터럴

Java 7에서는 숫자 리터럴이 정수든 부동 소수점이든 숫자 사이에 임의 개수의 밑줄을 넣을 수 있습니다. 이 밑줄은 리터럴의 값에 영향을 주지 않으며, 읽기 편하게 하기 위한 것입니다.

예를 들면 다음과 같습니다.

```java
public class Test {
    public static void main(String... args) {
        int i = 10_000;
        System.out.println(i);
    }
}
```

디컴파일 후:

```java
public class Test
{
  public static void main(String[] args)
  {
    int i = 10000;
    System.out.println(i);
  }
}
```

디컴파일 결과에서 `_`가 보이지 않는 것은, 이것이 소스 코드의 리터럴 문법의 일부일 뿐 값에 영향을 주지 않고 class 파일에도 기록되지 않기 때문입니다. **컴파일러는 `_`의 위치를 식별하고 검증한 다음, 리터럴의 값을 바이트코드에 써야 합니다.**

### for-each

향상된 for 루프(`for-each`)는 다들 낯설지 않을 것입니다. 일상 개발에서 자주 사용하며, for 루프보다 훨씬 적은 코드를 작성하면 됩니다. 이 문법적 설탕은 뒤에서 어떻게 구현될까요?

```java
public static void main(String... args) {
    String[] strs = {"Hollis", "공식 계정：Hollis", "블로그：www.hollischuang.com"};
    for (String s : strs) {
        System.out.println(s);
    }
    List<String> strList = ImmutableList.of("Hollis", "공식 계정：Hollis", "블로그：www.hollischuang.com");
    for (String s : strList) {
        System.out.println(s);
    }
}
```

디컴파일한 코드는 다음과 같습니다.

```java
public static transient void main(String args[])
{
    String strs[] = {
        "Hollis", "\uACF5\uC2DD\u0020\uACC4\uC815\uFF1AHollis", "\uBE14\uB85C\uADF8\uFF1Awww.hollischuang.com"
    };
    String args1[] = strs;
    int i = args1.length;
    for(int j = 0; j < i; j++)
    {
        String s = args1[j];
        System.out.println(s);
    }

    List strList = ImmutableList.of("Hollis", "\uACF5\uC2DD\u0020\uACC4\uC815\uFF1AHollis", "\uBE14\uB85C\uADF8\uFF1Awww.hollischuang.com");
    String s;
    for(Iterator iterator = strList.iterator(); iterator.hasNext(); System.out.println(s))
        s = (String)iterator.next();

}
```

코드는 매우 간단합니다. **for-each의 구현 원리는 사실 일반 for 루프와 이터레이터를 사용하는 것입니다.**

### try-with-resource

Java에서 파일 조작 IO 스트림, 데이터베이스 연결처럼 비용이 매우 큰 리소스는 사용 후 반드시 제때 close 메서드로 닫아야 합니다. 그렇지 않으면 리소스가 계속 열린 상태로 남아 메모리 누수 등의 문제를 일으킬 수 있습니다.

리소스를 닫는 일반적인 방식은 `finally` 블록에서 해제하는 것, 즉 `close` 메서드를 호출하는 것입니다. 예를 들어 우리는 자주 이런 코드를 작성합니다.

```java
public static void main(String[] args) {
    BufferedReader br = null;
    try {
        String line;
        br = new BufferedReader(new FileReader("d:\\hollischuang.xml"));
        while ((line = br.readLine()) != null) {
            System.out.println(line);
        }
    } catch (IOException e) {
        // handle exception
    } finally {
        try {
            if (br != null) {
                br.close();
            }
        } catch (IOException ex) {
            // handle exception
        }
    }
}
```

Java 7부터 jdk는 리소스를 닫는 더 나은 방식인 `try-with-resources` 문을 제공합니다. 위 코드를 고쳐 쓰면 다음과 같습니다.

```java
public static void main(String... args) {
    try (BufferedReader br = new BufferedReader(new FileReader("d:\\ hollischuang.xml"))) {
        String line;
        while ((line = br.readLine()) != null) {
            System.out.println(line);
        }
    } catch (IOException e) {
        // handle exception
    }
}
```

보세요, 이건 정말 큰 복음입니다. 예전에는 보통 `IOUtils`로 스트림을 닫았고 `finally`에 많은 코드를 쓰는 방식은 쓰지 않았지만, 이 새로운 문법적 설탕은 훨씬 우아해 보입니다. 그 뒷모습을 살펴보겠습니다.

```java
public static transient void main(String args[])
    {
        BufferedReader br;
        Throwable throwable;
        br = new BufferedReader(new FileReader("d:\\ hollischuang.xml"));
        throwable = null;
        String line;
        try
        {
            while((line = br.readLine()) != null)
                System.out.println(line);
        }
        catch(Throwable throwable2)
        {
            throwable = throwable2;
            throw throwable2;
        }
        finally
        {
            if(br != null)
                if(throwable != null)
                    try
                    {
                        br.close();
                    }
                    catch(Throwable throwable1)
                    {
                        throwable.addSuppressed(throwable1);
                    }
                else
                    br.close();
        }
    }
}
```

**사실 뒤의 원리도 간단합니다. 우리가 하지 않은 리소스 닫기 작업을 컴파일러가 모두 대신해 줍니다. 다시 한번 확인되는 것은, 문법적 설탕의 역할은 프로그래머가 편리하게 사용하도록 하는 것이지만 결국에는 컴파일러가 알아보는 언어로 변환되어야 한다는 점입니다.**

### Lambda 표현식

lambda 표현식에 대해서는 의문을 제기하는 사람이 있을 수 있습니다. 인터넷에서 lambda 표현식은 문법적 설탕이 아니라고 말하는 사람이 있기 때문입니다. 이 주장을 바로잡고 싶습니다. **Lambda 표현식은 익명 내부 클래스의 문법적 설탕은 아니지만, 그래도 문법적 설탕입니다. 구현 방식은 JVM 밑단이 제공하는 lambda 관련 api 몇 가지에 의존합니다.**

먼저 간단한 lambda 표현식을 보겠습니다. list를 순회합니다.

```java
public static void main(String... args) {
    List<String> strList = ImmutableList.of("Hollis", "공식 계정：Hollis", "블로그：www.hollischuang.com");

    strList.forEach( s -> { System.out.println(s); } );
}
```

내부 클래스의 문법적 설탕이 아니라고 하는 이유는, 앞서 내부 클래스를 설명할 때 내부 클래스는 컴파일 후 class 파일이 두 개 생긴다고 했지만, lambda 표현식을 포함한 클래스는 컴파일 후 파일이 하나뿐이기 때문입니다.

디컴파일한 코드는 다음과 같습니다.

```java
public static /* varargs */ void main(String ... args) {
    ImmutableList strList = ImmutableList.of((Object)"Hollis", (Object)"\uacf5\uc2dd \uacc4\uc815\uff1aHollis", (Object)"\ube14\ub85c\uadf8\uff1awww.hollischuang.com");
    strList.forEach((Consumer<String>)LambdaMetafactory.metafactory(null, null, null, (Ljava/lang/Object;)V, lambda$main$0(java.lang.String ), (Ljava/lang/String;)V)());
}

private static /* synthetic */ void lambda$main$0(String s) {
    System.out.println(s);
}
```

`forEach` 메서드에서 실제로는 `java.lang.invoke.LambdaMetafactory#metafactory` 메서드를 호출하고 있고, 이 메서드의 네 번째 매개변수 `implMethod`가 메서드 구현을 지정하는 것을 볼 수 있습니다. 여기서는 실제로 `lambda$main$0` 메서드를 호출해 출력합니다.

조금 더 복잡한 예를 보겠습니다. List를 먼저 필터링한 다음 출력합니다.

```java
public static void main(String... args) {
    List<String> strList = ImmutableList.of("Hollis", "공식 계정：Hollis", "블로그：www.hollischuang.com");

    List HollisList = strList.stream().filter(string -> string.contains("Hollis")).collect(Collectors.toList());

    HollisList.forEach( s -> { System.out.println(s); } );
}
```

디컴파일한 코드는 다음과 같습니다.

```java
public static /* varargs */ void main(String ... args) {
    ImmutableList strList = ImmutableList.of((Object)"Hollis", (Object)"\uacf5\uc2dd \uacc4\uc815\uff1aHollis", (Object)"\ube14\ub85c\uadf8\uff1awww.hollischuang.com");
    List<Object> HollisList = strList.stream().filter((Predicate<String>)LambdaMetafactory.metafactory(null, null, null, (Ljava/lang/Object;)Z, lambda$main$0(java.lang.String ), (Ljava/lang/String;)Z)()).collect(Collectors.toList());
    HollisList.forEach((Consumer<Object>)LambdaMetafactory.metafactory(null, null, null, (Ljava/lang/Object;)V, lambda$main$1(java.lang.Object ), (Ljava/lang/Object;)V)());
}

private static /* synthetic */ void lambda$main$1(Object s) {
    System.out.println(s);
}

private static /* synthetic */ boolean lambda$main$0(String string) {
    return string.contains("Hollis");
}
```

두 lambda 표현식은 각각 `lambda$main$1`과 `lambda$main$0` 두 메서드를 호출합니다.

**따라서 lambda 표현식의 구현은 사실 몇 가지 하위 api에 의존하며, 컴파일 단계에서 컴파일러가 lambda 표현식을 디슈가링하여 내부 api를 호출하는 방식으로 변환합니다.**

## 빠지기 쉬운 함정

### 제네릭

**하나. 제네릭이 오버로딩을 만날 때**

```java
public class GenericTypes {

    public static void method(List<String> list) {
        System.out.println("invoke method(List<String> list)");
    }

    public static void method(List<Integer> list) {
        System.out.println("invoke method(List<Integer> list)");
    }
}
```

위 코드에는 오버로딩된 함수 두 개가 있고 매개변수 타입이 각각 `List<String>`과 `List<Integer>`로 다르지만, 이 코드는 컴파일되지 않습니다. 앞에서 설명했듯이 매개변수 `List<Integer>`와 `List<String>`은 컴파일 후 모두 소거되어 똑같은 원시 타입 List가 되며, 소거 때문에 이 두 메서드의 시그니처가 완전히 같아지기 때문입니다.

**둘. 제네릭이 catch를 만날 때**

제네릭의 타입 매개변수는 Java 예외 처리의 catch 문에서 사용할 수 없습니다. 예외 처리는 JVM이 런타임에 수행하는데, 타입 정보가 소거되기 때문에 JVM은 `MyException<String>`과 `MyException<Integer>` 두 예외 타입을 구분할 수 없습니다.

**셋. 제네릭 안에 정적 변수가 있을 때**

```java
public class StaticTest{
    public static void main(String[] args){
        GT<Integer> gti = new GT<Integer>();
        gti.var=1;
        GT<String> gts = new GT<String>();
        gts.var=2;
        System.out.println(gti.var);
    }
}
class GT<T>{
    public static int var=0;
    public void nothing(T x){}
}
```

위 코드의 출력 결과는 2입니다!

일부 분들은 제네릭 클래스가 서로 다른 클래스이고 서로 다른 바이트코드에 대응한다고 오해할 수 있지만, 사실
타입 소거를 거치기 때문에 모든 제네릭 클래스 인스턴스는 같은 바이트코드에 연결되고, 제네릭 클래스의 정적 변수는 공유됩니다. 위 예제의 `GT<Integer>.var`와 `GT<String>.var`는 사실 하나의 변수입니다.

### 오토박싱과 언박싱

**객체 동등 비교**

```java
public static void main(String[] args) {
    Integer a = 1000;
    Integer b = 1000;
    Integer c = 100;
    Integer d = 100;
    System.out.println("a == b is " + (a == b));
    System.out.println(("c == d is " + (c == d)));
}
```

출력 결과:

```plain
a == b is false
c == d is true
```

Java 5에서는 메모리를 절약하고 성능을 높이기 위해 Integer 연산에 새로운 기능이 도입되었습니다. 정수 객체가 같은 객체 참조를 사용하여 캐시되고 재사용됩니다.

> 정수 값 범위 -128부터 +127까지 적용됩니다.
>
> 오토박싱에만 적용됩니다. 생성자로 객체를 만드는 경우에는 적용되지 않습니다.

### 향상된 for 루프

```java
for (Student stu : students) {
    if (stu.getId() == 2)
        students.remove(stu);
}
```

`ConcurrentModificationException` 예외가 발생합니다.

여기에는 컬렉션의 **fail-fast(빠른 실패)** 메커니즘이 관련됩니다. `ArrayList`를 예로 들면, 내부에 `modCount` 카운터를 유지하며 컬렉션 구조를 수정할 때마다(추가, 삭제 등) 이 카운터를 증가시킵니다. `Iterator`를 생성할 때 현재의 `modCount`를 `expectedModCount`로 기록합니다. `next()`를 호출할 때마다 `Iterator`는 `modCount`가 `expectedModCount`와 같은지 검사하고, 다르면 순회 중에 컬렉션이 다른 방식으로 수정되었다는 뜻이므로 `java.util.ConcurrentModificationException` 예외를 던집니다.

따라서 `Iterator`가 동작하는 동안에는 순회 대상 객체가 변경되는 것이 허용되지 않습니다. 하지만 `Iterator` 자체의 메서드 `remove()`로 객체를 삭제할 수는 있습니다. `Iterator.remove()` 메서드는 요소를 삭제한 뒤 `expectedModCount`를 함께 갱신하므로 이 예외가 발생하지 않습니다.

## 정리

앞에서 Java에서 흔히 쓰이는 12가지 문법적 설탕을 소개했습니다. 문법적 설탕이란 개발자의 개발을 편리하게 하려고 제공되는 문법일 뿐입니다. 하지만 이 문법은 개발자만 알아봅니다. 실행되려면 디슈가링, 즉 JVM이 알아보는 문법으로 변환되어야 합니다. 문법적 설탕을 디슈가링해 보면, 우리가 일상적으로 사용하는 이 편리한 문법들이 사실은 다른 더 단순한 문법들로 이루어져 있음을 알게 됩니다.

이런 문법적 설탕 덕분에 일상 개발에서 효율을 크게 높일 수 있지만, 동시에 과도한 사용은 피해야 합니다. 사용하기 전에 원리를 이해해 두면 함정에 빠지는 것을 피할 수 있습니다.
