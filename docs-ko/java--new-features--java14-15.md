---
title: Java 14 & 15 새로운 기능 개요
description: JDK 14/15의 주요 기능인 record, 텍스트 블록, 정확한 NullPointerException 안내 등 언어 강화를 개괄합니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 14,Java 15,record,텍스트 블록,NullPointerException 상세 메시지,패턴 매칭,JEP
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java14-15.md

## Java 14

JDK 14는 2020년 3월 17일에 출시되었으며 LTS 버전이 아닙니다.

이 글에서는 그중 비교적 중요한 새로운 기능을 골라 자세히 소개합니다.

- [JEP 305: Pattern Matching for instanceof (instanceof 패턴 매칭, 프리뷰)](https://openjdk.org/jeps/305)
- [JEP 358: Helpful NullPointerExceptions (NullPointerException 정확한 안내)](https://openjdk.org/jeps/358)
- [JEP 361: Switch Expressions (Standard) (switch 표현식, 정식 전환)](https://openjdk.org/jeps/361)
- [JEP 359: Records (Preview) (record 키워드, 프리뷰 기능)](https://openjdk.org/jeps/359)
- [JEP 368: Text Blocks (Second Preview) (텍스트 블록, 두 번째 프리뷰)](https://openjdk.org/jeps/368)
- [JEP 363: Remove the CMS Garbage Collector (CMS 가비지 컬렉터 제거)](https://openjdk.org/jeps/363)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

### JEP 305: Pattern Matching for instanceof (instanceof 패턴 매칭, 프리뷰)

Java 14는 instanceof 패턴 매칭을 프리뷰 기능으로 도입했습니다(JEP 305).

이 기능은 instanceof 검사와 동시에 타입 변환을 수행할 수 있어 명시적 강제 형변환이 필요 없습니다. 참고로 instanceof 패턴 매칭은 Java 14에서 첫 번째 프리뷰(JEP 305), Java 15에서 두 번째 프리뷰(JEP 375)였고, 마지막으로 Java 16에서 정식 기능이 되었습니다(JEP 394).

### JEP 358: Helpful NullPointerExceptions (NullPointerException 정확한 안내)

JVM 파라미터에 `-XX:+ShowCodeDetailsInExceptionMessages`를 추가하면 NullPointerException에서 더 상세한 호출 정보를 얻을 수 있어, 문제를 더 빠르게 찾고 해결할 수 있습니다.

```java
a.b.c.i = 99; // 이 코드에서 NullPointerException이 발생한다고 가정
```

Java 14 이전:

```java
Exception in thread "main" java.lang.NullPointerException
    at NullPointerExample.main(NullPointerExample.java:5)
```

Java 14 이후:

```java
 // 파라미터를 추가하면 예외 메시지에 어디가 null이어서 발생했는지 명확하게 알려 줍니다
Exception in thread "main" java.lang.NullPointerException:
        Cannot read field 'c' because 'a.b' is null.
    at Prog.main(Prog.java:5)
```

### JEP 361: Switch Expressions (switch 표현식, 표준 버전)

Java 12에서 도입된 switch(프리뷰 기능)가 Java 14에서 정식 버전이 되어, 파라미터를 추가해 활성화할 필요 없이 JDK 14에서 바로 사용할 수 있습니다.

Java 12는 switch 표현식에 lambda와 비슷한 문법으로 조건이 일치했을 때 실행할 블록을 쓸 수 있게 하여 break를 추가로 쓸 필요가 없게 했고, Java 13은 block에서 값을 반환하는 `yield`를 제공했습니다.

```java
String result = switch (day) {
            case "M", "W", "F" -> "MWF";
            case "T", "TH", "S" -> "TTS";
            default -> {
                if(day.isEmpty())
                    yield "Please insert a valid day.";
                else
                    yield "Looks like a Sunday.";
            }

        };
System.out.println(result);
```

### JEP 359: Records (record 클래스, 프리뷰)

`record` 키워드를 사용하면 **데이터 클래스**(Java 클래스가 한 번 인스턴스화되면 더 이상 수정할 수 없는 클래스)의 정의 방식을 단순화할 수 있습니다. `class` 대신 `record`로 정의한 클래스는 속성만 선언하면 속성 접근 메서드와 `toString()`, `hashCode()`, `equals()` 메서드를 얻을 수 있습니다.

`class`로 클래스를 정의하면서 lombok 플러그인을 사용하고 `@Getter,@ToString,@EqualsAndHashCode` 어노테이션을 붙인 것과 비슷합니다.

```java
/**
 * 이 클래스에는 두 가지 특징이 있습니다
 * 1. 모든 멤버 속성이 final
 * 2. 모든 메서드가 생성자와 두 멤버 속성의 접근자(총 3개)로 구성됨
 * 그렇다면 이런 클래스는 record로 선언하기에 적합합니다
 */
final class Rectangle implements Shape {
    final double length;
    final double width;

    public Rectangle(double length, double width) {
        this.length = length;
        this.width = width;
    }

    double length() { return length; }
    double width() { return width; }
}
/**
 * 1. record로 선언한 클래스는 위 클래스의 세 메서드를 자동으로 갖습니다
 * 2. 여기에 더해 equals(), hashCode() 메서드와 toString() 메서드도 덤으로 제공됩니다
 * 3. toString 메서드에는 모든 멤버 속성의 문자열 표현과 이름이 포함됩니다
 */
record Rectangle(float length, float width) { }
```

### JEP 368: Text Blocks (텍스트 블록, 두 번째 프리뷰)

Java 14에서 텍스트 블록은 여전히 프리뷰 기능이지만, 두 가지 새로운 이스케이프 문자가 도입되었습니다.

- `\` : 줄 끝을 나타내며 줄바꿈 문자를 넣지 않습니다.
- `\s`: 공백 한 칸을 나타냅니다.

```java
String str = "마음이 향하는 곳으로, 소박한 걸음이 닿는 곳으로, 인생은 나그네길, 갈대 한 잎에 몸을 싣고 건너가리라.";

String str2 = """
        마음이 향하는 곳으로, 소박한 걸음이 닿는 곳으로, \
        인생은 나그네길, 갈대 한 잎에 몸을 싣고 건너가리라.""";
System.out.println(str2);// 마음이 향하는 곳으로, 소박한 걸음이 닿는 곳으로, 인생은 나그네길, 갈대 한 잎에 몸을 싣고 건너가리라.
String text = """
        java
        c++\sphp
        """;
System.out.println(text);
//출력:
java
c++ php
```

### 기타 기능

- Java 11에서 도입된 ZGC는 G1 다음 세대의 GC 알고리즘으로, Linux 플랫폼만 지원하다가 Java 14부터 MacOS와 Windows도 지원합니다(개인적으로는 일상적인 개발 환경에서 ZGC의 효과를 먼저 체험해 볼 수 있게 되어 드디어 반갑다는 느낌입니다. 사실 G1도 충분하긴 하지만요).
- [JEP 363: Remove the CMS Garbage Collector](https://openjdk.org/jeps/363) (CMS 가비지 컬렉터 제거, 소임을 다하고 물러남)
- jpackage 도구가 추가되었습니다. 기본적인 jar 패키징 외에 플랫폼별 패키지도 지원하는데, 예를 들어 Linux에서는 `deb`와 `rpm`, Windows 플랫폼에서는 `msi`와 `exe`입니다.

## Java 15

JDK 15는 2020년 9월 15일에 출시되었으며 LTS 버전이 아닙니다.

이 글에서는 그중 비교적 중요한 새로운 기능을 골라 자세히 소개합니다.

- [JEP 379: Shenandoah: A Low-Pause-Time Garbage Collector (Shenandoah GC, 정식 전환)](https://openjdk.org/jeps/379)
- [JEP 371: Hidden Classes (히든 클래스)](https://openjdk.org/jeps/371)
- [JEP 378: Text Blocks (Standard) (텍스트 블록, 정식 전환)](https://openjdk.org/jeps/378)
- [JEP 360: Sealed Classes (Preview) (실드 클래스, 프리뷰 기능)](https://openjdk.org/jeps/360)
- [JEP 339: EdDSA (디지털 서명 알고리즘)](https://openjdk.org/jeps/339)

아래 그림은 JDK 8부터 JDK 24까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

### JEP 379: Shenandoah (Shenandoah GC, 표준 버전)

Shenandoah 가비지 컬렉터는 Java 12부터 실험적 기능으로 도입되었고, 여러 버전에 걸친 반복과 개선을 거쳐 Java 15에서 마침내 정식 기능이 되었습니다.

Shenandoah는 Red Hat이 주도해 개발한 저지연 가비지 컬렉터이며 주요 목표는 다음과 같습니다.

- GC 정지 시간의 99.9%가 10ms 미만
- 정지 시간이 힙 크기와 무관
- 수백 MB부터 수 TB까지의 힙 메모리 지원

G1, ZGC와 달리 Shenandoah는 동시(concurrent) 마크-컴팩션 알고리즘을 사용하므로 애플리케이션 스레드를 멈추지 않고 가비지 컬렉션을 수행할 수 있습니다.

Shenandoah GC 활성화:

```bash
java -XX:+UseShenandoahGC className
```

### JEP 339: EdDSA (디지털 서명 알고리즘)

Edwards-Curve Digital Signature Algorithm(EdDSA) 기반으로 구현된, 보안성과 성능이 모두 더 뛰어난 디지털 서명 알고리즘이 새로 추가되었습니다.

기존 ECDSA 구현보다 성능은 좋지만, JDK에 있는 기존 타원 곡선 디지털 서명 알고리즘(ECDSA)을 완전히 대체하지는 않습니다.

```java
KeyPairGenerator kpg = KeyPairGenerator.getInstance("Ed25519");
KeyPair kp = kpg.generateKeyPair();

byte[] msg = "test_string".getBytes(StandardCharsets.UTF_8);

Signature sig = Signature.getInstance("Ed25519");
sig.initSign(kp.getPrivate());
sig.update(msg);
byte[] s = sig.sign();

String encodedString = Base64.getEncoder().encodeToString(s);
System.out.println(encodedString);
```

출력:

```plain
0Hc0lxxASZNvS52WsvnncJOH/mlFhnA8Tc6D/k5DtAX5BSsNVjtPF4R4+yMWXVjrvB2mxVXmChIbki6goFBgAg==
```

### JEP 378: Text Blocks (텍스트 블록, 표준 버전)

Java 15에서 텍스트 블록은 마침내 정식 기능이 되어 더 이상 `--enable-preview` 파라미터 없이 사용할 수 있습니다.

텍스트 블록은 여러 줄 문자열을 더 간결하게 정의하는 방법을 제공하며, 특히 SQL, JSON, HTML 같은 상황에 적합합니다.

### JEP 371: Hidden Classes (히든 클래스)

히든 클래스는 프레임워크(frameworks)를 위해 설계된 것으로, 동적으로 생성되는 클래스를 지원합니다. 이런 클래스는 다른 클래스의 바이트코드가 직접 사용할 수 없고, 런타임에 리플렉션을 통해 간접적으로만 사용할 수 있습니다.

주요 특징:

- 발견 불가: 히든 클래스는 다른 클래스가 직접 의존할 수 없습니다.
- 짧은 생명주기: 보통 사용이 끝나면 곧바로 언로드됩니다.
- 성능 최적화: 동적 언어 런타임에 더 나은 성능 지원을 제공합니다.

적용 시나리오:

- 동적 언어 런타임 (JavaScript, Groovy 등)
- 바이트코드 생성 프레임워크 (ASM, CGLIB 등)
- 리플렉션 프록시 (동적 프록시 등)

### JEP 360: Sealed Classes (실드 클래스, 프리뷰)

**실드 클래스(Sealed Classes)** 는 Java 15의 프리뷰 신기능입니다.

실드 클래스가 없던 시절 Java에서 클래스가 상속되거나 수정되지 않게 하려면 `final` 키워드로 클래스를 수식하면 되었습니다. 하지만 이 방식은 그다지 유연하지 않아서 클래스의 상속과 수정 경로를 완전히 막아 버립니다.

실드 클래스는 자신을 상속하거나 구현하는 클래스를 제한할 수 있으므로, 이 클래스는 지정된 클래스만 상속할 수 있습니다.

```java
// 추상 클래스 Person은 Employee와 Manager만 상속할 수 있습니다.
public abstract sealed class Person
    permits Employee, Manager {

    //...
}
```

또한 실드 클래스를 확장하는 모든 클래스는 반드시 `sealed`, `non-sealed`, `final` 중 하나로 선언해야 합니다.

```java
public final class Employee extends Person {
}

public non-sealed class Manager extends Person {
}
```

![](https://oss.javaguide.cn/javaguide/image-20210820153955587.png)

확장을 허용하는 하위 클래스가 실드 클래스와 같은 소스 코드 파일에 있다면 실드 클래스는 permits 절을 사용하지 않아도 됩니다. Java 컴파일러가 소스 파일을 검색하여 컴파일 시점에 실드 클래스에 허용된 하위 클래스를 추가합니다.

### JEP 375: Pattern Matching for instanceof (instanceof 패턴 매칭, 두 번째 프리뷰)

Java 15는 instanceof 패턴 매칭을 계속 프리뷰 기능으로 유지했으며 큰 조정은 없었고, 주로 더 많은 사용 피드백을 수집하기 위해서였습니다.

instanceof 패턴 매칭은 타입 검사와 동시에 변수 바인딩을 할 수 있어 명시적 형변환을 피하고 코드를 더 간결하고 안전하게 만들어 줍니다.

예시:

```java
// 전통적인 방식
if (obj instanceof String) {
    String str = (String) obj;
    System.out.println(str.length());
}

// 패턴 매칭 방식
if (obj instanceof String str) {
    System.out.println(str.length());
}
```

### API 강화

#### CharSequence 강화

Java 15 이전에 `StringBuilder`, `StringBuffer`, `CharBuffer`가 비어 있는지 판단하려면 보통 `length() == 0`을 호출해야 했습니다.

`CharSequence` 인터페이스에 문자 시퀀스가 비어 있는지 판단하는 default 메서드 `isEmpty()`가 추가되어, 비어 있으면 true를 반환합니다.

```java
public interface CharSequence {
  default boolean isEmpty() {
      return this.length() == 0;
  }
}
```

`String`, `StringBuilder` 등이 모두 이 인터페이스를 구현하므로, 이제 더 통일되고 의미가 분명한 방식으로 판단 로직을 작성할 수 있습니다. 다양한 문자 시퀀스를 처리하는 제네릭 코드를 작성할 때 특히 편리합니다.

**참고:** `String` 클래스에는 예전부터 `isEmpty()` 메서드가 있었지만 그것은 `String`이 직접 정의한 것이고, Java 15에서는 이 기능을 인터페이스 계층으로 "끌어올린" 것입니다.

#### TreeMap 성능 향상

매우 본격적인 최적화입니다. `putIfAbsent()`, `compute()` 등의 메서드는 Java 8부터 `Map` 인터페이스에 있었지만, Java 15 이전에는 `TreeMap`이 이를 직접 구현하지 않고 인터페이스의 `default` 구현을 그대로 사용했습니다.

**Java 15의 변화**: `TreeMap`이 다음 메서드를 전용으로 오버라이드했습니다.

- `putIfAbsent()`
- `computeIfAbsent()`
- `computeIfPresent()`
- `compute()`
- `merge()`

**왜 오버라이드했을까요?**

- **성능 향상**: 인터페이스의 기본 구현은 보통 "둔해서" 여러 번 조회해야 하는 경우가 많습니다(예: 먼저 존재 여부를 조회한 뒤 삽입 여부를 결정).
- **O(log n) 보장**: `TreeMap`의 최적화된 구현은 조회와 삽입을 레드-블랙 트리 순회 한 번으로 합칠 수 있어 중복된 트리 탐색을 피하고, 대규모 데이터를 처리할 때 실행 효율을 크게 높입니다.

### 기타 기능

- **Nashorn JavaScript 엔진 완전 제거**: Nashorn은 Java 8부터 도입된 JavaScript 엔진으로, Java 9에서 일부 개선되어 ES6의 새 기능 일부를 구현했습니다. Java 11에서 이미 deprecated되었고 Java 15에서 완전히 삭제되었습니다.
- **DatagramSocket API 재구성**
- **편향 락(Biased Locking) 비활성화 및 deprecated**: 편향 락 도입은 성능 향상보다 JVM의 복잡성을 더 크게 늘렸습니다. 그래도 `-XX:+UseBiasedLocking`으로 편향 락을 활성화할 수는 있지만, deprecated된 API라는 경고가 표시됩니다.
- ……
