---
title: Java 기본 면접 질문 총정리(하)
description: Java 고급 기능 면접 질문 정리. 예외 처리 메커니즘, 제네릭 원리, 리플렉션 활용, 어노테이션 사용, SPI 메커니즘, 직렬화, I/O 스트림 모델(BIO/NIO/AIO), 문법적 설탕(Syntactic Sugar) 등 핵심 지식을 깊이 있게 설명합니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 예외,제네릭,리플렉션,어노테이션,SPI,직렬화,I/O 스트림,문법적 설탕,try-with-resources,BIO NIO AIO,Java 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/java-basic-questions-03.md

## 예외

**Java 예외 클래스 계층 구조도 개요**:

![Java 예외 클래스 계층 구조도](https://oss.javaguide.cn/github/javaguide/java/basis/types-of-exceptions-in-java.png)

### Exception과 Error의 차이는?

Java에서 모든 예외는 `java.lang` 패키지의 `Throwable` 클래스라는 공통 조상을 가집니다. `Throwable` 클래스에는 두 가지 중요한 자식 클래스가 있습니다.

- **`Exception`**: 프로그램 자체에서 처리할 수 있는 예외로, `catch`로 잡을 수 있습니다. `Exception`은 다시 Checked Exception(검사 예외, 반드시 처리해야 함)과 Unchecked Exception(비검사 예외, 처리하지 않아도 됨)으로 나뉩니다.
- **`Error`**: `Error`는 프로그램이 처리할 수 없는 오류입니다. ~~`catch`로 잡을 수 없습니다~~ `catch`로 잡는 것은 권장하지 않습니다. 예를 들어 Java 가상 머신 실행 오류(`Virtual MachineError`), 가상 머신 메모리 부족 오류(`OutOfMemoryError`), 클래스 정의 오류(`NoClassDefFoundError`) 등이 있습니다. 이런 예외가 발생하면 Java 가상 머신(JVM)은 보통 스레드를 종료하는 쪽을 선택합니다.

### ClassNotFoundException과 NoClassDefFoundError의 차이

- `ClassNotFoundException`은 Exception이며, 리플렉션 등으로 동적 로딩할 때 클래스를 찾지 못해 발생합니다. 예상 가능한 상황이므로 잡아서 처리할 수 있습니다.
- `NoClassDefFoundError`는 Error이며, JVM이나 클래스 로더가 클래스 정의를 로드하려 할 때 그 정의를 찾지 못했음을 나타냅니다. 런타임에 JAR가 없는 경우 외에도, 클래스 초기화가 실패한 뒤 그 클래스를 다시 사용하는 경우 등에서도 발생할 수 있습니다. 보통 현재 스레드를 종료시키지만, JVM 전체가 반드시 계속 실행될 수 없다는 뜻은 아닙니다.

### ⭐️ Checked Exception과 Unchecked Exception의 차이는?

**Checked Exception**은 검사 예외입니다. Java 코드를 컴파일할 때 검사 예외를 `catch`나 `throws` 키워드로 처리하지 않으면 컴파일을 통과할 수 없습니다.

예를 들어 다음 I/O 작업 코드가 그렇습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/checked-exception.png)

`RuntimeException`과 그 자식 클래스를 제외한 나머지 `Exception` 클래스와 그 자식 클래스는 모두 검사 예외에 속합니다. 흔한 검사 예외로는 I/O 관련 예외, `ClassNotFoundException`, `SQLException` 등이 있습니다.

**Unchecked Exception**은 **비검사 예외**입니다. Java 코드를 컴파일할 때 비검사 예외를 처리하지 않아도 정상적으로 컴파일을 통과할 수 있습니다.

`RuntimeException`과 그 자식 클래스는 비검사 예외입니다. JLS의 분류로 보면 `Error`와 그 자식 클래스도 비검사 예외에 속합니다. 흔한 `RuntimeException`은 다음과 같습니다.

- `NullPointerException`(널 포인터 오류)
- `IllegalArgumentException`(메서드 인자 타입 오류 같은 잘못된 인자 오류)
- `NumberFormatException`(문자열을 숫자로 변환할 때의 형식 오류, `IllegalArgumentException`의 자식 클래스)
- `ArrayIndexOutOfBoundsException`(배열 범위 초과 오류)
- `ClassCastException`(타입 변환 오류)
- `ArithmeticException`(산술 오류)
- `SecurityException`(권한 부족 같은 보안 오류)
- `UnsupportedOperationException`(같은 사용자를 중복 생성하는 것처럼 지원하지 않는 작업 오류)
- ……

![](https://oss.javaguide.cn/github/javaguide/java/basis/unchecked-exception.png)

### Checked Exception과 Unchecked Exception 중 어느 쪽을 더 선호하나?

기본적으로 Unchecked Exception을 사용하고, 꼭 필요할 때만 Checked Exception을 사용합니다.

Unchecked Exception(예: `NullPointerException`)은 코드 버그로 볼 수 있습니다. 버그를 대하는 가장 좋은 방법은 `try-catch`로 덮어 버리는 것이 아니라 드러나게 한 뒤 코드를 고치는 것입니다.

일반적으로 Checked Exception은 한 가지 경우에만 사용합니다. 그 예외가 비즈니스 로직의 일부이고 호출하는 쪽이 반드시 처리해야 할 때입니다. 예를 들어 잔액 부족 예외가 그렇습니다. 이것은 버그가 아니라 정상적인 비즈니스 분기이므로, Checked Exception으로 호출자가 이 상황을 반드시 처리하게 강제해 사용자에게 충전을 안내하는 식으로 대응합니다. 이렇게 하면 핵심 비즈니스 로직의 완결성을 보장하면서도 코드를 가능한 한 간결하게 유지할 수 있습니다.

### Throwable 클래스의 주요 메서드는?

- `String getMessage()`: 예외 발생 시의 상세 정보를 반환합니다.
- `String toString()`: 예외 발생 시의 간략한 설명을 반환합니다.
- `String getLocalizedMessage()`: 예외 객체의 현지화된 정보를 반환합니다. `Throwable`의 자식 클래스에서 이 메서드를 오버라이드하면 현지화된 정보를 만들 수 있습니다. 자식 클래스가 이 메서드를 오버라이드하지 않으면 이 메서드가 반환하는 정보는 `getMessage()`가 반환하는 결과와 같습니다.
- `void printStackTrace()`: `Throwable` 객체에 담긴 예외 정보를 콘솔에 출력합니다.

### try-catch-finally는 어떻게 사용하나?

- `try` 블록: 예외를 잡는 데 사용합니다. 뒤에 `catch` 블록을 0개 이상 이어 붙일 수 있으며, `catch` 블록이 없으면 반드시 `finally` 블록이 따라와야 합니다.
- `catch` 블록: try가 잡은 예외를 처리하는 데 사용합니다.
- `finally` 블록: 예외를 잡았는지 처리했는지와 상관없이 `finally` 블록 안의 문장은 항상 실행됩니다. `try` 블록이나 `catch` 블록에서 `return` 문을 만나면 `finally` 블록은 메서드가 반환되기 전에 실행됩니다.

코드 예시:

```java
try {
    System.out.println("Try to do something");
    throw new RuntimeException("RuntimeException");
} catch (Exception e) {
    System.out.println("Catch Exception -> " + e.getMessage());
} finally {
    System.out.println("Finally");
}
```

출력:

```plain
Try to do something
Catch Exception -> RuntimeException
Finally
```

**주의: finally 블록에서 return을 사용하지 마세요!** try 문과 finally 문에 모두 return 문이 있으면 try 블록의 return 문은 무시됩니다. try 문의 return 반환값은 먼저 로컬 변수에 임시로 저장되는데, finally 문의 return이 실행되면 이 로컬 변수의 값이 finally 문의 return 반환값으로 바뀌기 때문입니다.

코드 예시:

```java
public static void main(String[] args) {
    System.out.println(f(2));
}

public static int f(int value) {
    try {
        return value * value;
    } finally {
        if (value == 2) {
            return 0;
        }
    }
}
```

출력:

```plain
0
```

### finally 안의 코드는 반드시 실행되나?

반드시 그렇지는 않습니다! 어떤 경우에는 finally 안의 코드가 실행되지 않습니다.

예를 들어 finally에 도달하기 전에 가상 머신이 종료되면 finally 안의 코드는 실행되지 않습니다.

```java
try {
    System.out.println("Try to do something");
    throw new RuntimeException("RuntimeException");
} catch (Exception e) {
    System.out.println("Catch Exception -> " + e.getMessage());
    // 현재 실행 중인 Java 가상 머신을 종료
    System.exit(1);
} finally {
    System.out.println("Finally");
}
```

출력:

```plain
Try to do something
Catch Exception -> RuntimeException
```

또한 `Runtime.halt()` 호출, 운영체제의 프로세스 직접 종료, 전원 차단처럼 JVM 프로세스가 강제 종료되면 `finally` 블록이 미처 실행되지 못할 수도 있습니다. 일반적인 처리되지 않은 예외는 결국 현재 스레드를 종료시키더라도 스레드가 끝나기 전에 언어 규칙에 따라 `finally`가 실행됩니다.

관련 issue: <https://github.com/Snailclimb/JavaGuide/issues/190>.

🧗🏻 심화: 바이트코드 관점에서 `try catch finally`라는 문법적 설탕(Syntactic Sugar) 뒤에 있는 구현 원리를 분석해 보세요.

### `try-with-resources`로 `try-catch-finally`를 대체하려면 어떻게 하나?

1. **적용 범위(리소스의 정의):** `java.lang.AutoCloseable` 또는 `java.io.Closeable`을 구현한 모든 객체
2. **리소스 닫기와 finally 블록의 실행 순서:** `try-with-resources` 문에서는 선언된 리소스가 닫힌 뒤에 모든 catch 또는 finally 블록이 실행됩니다.

『Effective Java』에는 다음과 같이 명시되어 있습니다.

> 반드시 닫아야 하는 리소스를 다룰 때는 항상 `try-finally`보다 `try-with-resources`를 우선 사용해야 합니다. 결과 코드가 더 짧고 명확하며, 발생하는 예외도 우리에게 더 유용합니다. `try-with-resources` 문은 반드시 닫아야 하는 리소스를 다루는 코드를 쉽게 작성하도록 해 주며, `try-finally`로는 이를 거의 할 수 없습니다.

Java의 `InputStream`, `OutputStream`, `Scanner`, `PrintWriter` 같은 리소스는 `close()` 메서드를 호출해 직접 닫아야 하며, 일반적으로는 다음과 같이 `try-catch-finally` 문으로 이를 구현합니다.

```java
//텍스트 파일의 내용 읽기
Scanner scanner = null;
try {
    scanner = new Scanner(new File("D://read.txt"));
    while (scanner.hasNext()) {
        System.out.println(scanner.nextLine());
    }
} catch (FileNotFoundException e) {
    e.printStackTrace();
} finally {
    if (scanner != null) {
        scanner.close();
    }
}
```

Java 7 이후의 `try-with-resources` 문으로 위 코드를 바꾸면 다음과 같습니다.

```java
try (Scanner scanner = new Scanner(new File("test.txt"))) {
    while (scanner.hasNext()) {
        System.out.println(scanner.nextLine());
    }
} catch (FileNotFoundException fnfe) {
    fnfe.printStackTrace();
}
```

물론 닫아야 할 리소스가 여러 개일 때도 `try-with-resources`로 구현하면 매우 간단합니다. 여전히 `try-catch-finally`를 쓰면 많은 문제가 생길 수 있습니다.

세미콜론으로 구분하면 `try-with-resources` 블록에서 여러 리소스를 선언할 수 있습니다.

```java
try (BufferedInputStream bin = new BufferedInputStream(new FileInputStream(new File("test.txt")));
     BufferedOutputStream bout = new BufferedOutputStream(new FileOutputStream(new File("out.txt")))) {
    int b;
    while ((b = bin.read()) != -1) {
        bout.write(b);
    }
}
catch (IOException e) {
    e.printStackTrace();
}
```

### ⭐️ 예외를 사용할 때 주의할 점은?

- 예외를 static 변수로 정의하지 마세요. 예외 스택 정보가 뒤섞이게 됩니다. 예외를 직접 던질 때마다 예외 객체를 매번 new로 생성해서 던져야 합니다.
- 던지는 예외 메시지는 반드시 의미 있어야 합니다.
- 더 구체적인 예외를 던지는 것을 권장합니다. 예를 들어 문자열을 숫자로 변환할 때 형식 오류가 나면 부모 클래스인 `IllegalArgumentException`이 아니라 `NumberFormatException`을 던져야 합니다.
- 로그 중복 기록을 피하세요. 예외를 잡는 곳에서 이미 충분한 정보(예외 타입, 오류 메시지, 스택 트레이스 등)를 기록했다면, 비즈니스 코드에서 이 예외를 다시 던질 때는 같은 오류 정보를 다시 기록하지 말아야 합니다. 로그를 중복 기록하면 로그 파일이 비대해지고 문제의 실제 원인이 가려져 문제를 추적하고 해결하기가 더 어려워질 수 있습니다.
- ……

## 제네릭

### 제네릭이란? 어떤 역할을 하나?

**Java 제네릭(Generics)** 은 JDK 5에서 도입된 새로운 기능입니다. 제네릭 매개변수를 사용하면 코드의 가독성과 안정성을 높일 수 있습니다.

컴파일러는 제네릭 매개변수를 검사할 수 있고, 제네릭 매개변수로 전달할 객체 타입을 지정할 수 있습니다. 예를 들어 `ArrayList<Person> persons = new ArrayList<Person>()` 이 코드는 해당 `ArrayList` 객체에 `Person` 객체만 넣을 수 있음을 명시하며, 다른 타입의 객체를 넣으면 오류가 발생합니다.

```java
ArrayList<E> extends AbstractList<E>
```

또한 원시(raw) `List`의 반환 타입은 `Object`여서 사용하려면 직접 타입을 변환해야 하지만, 제네릭을 사용하면 컴파일러가 자동으로 변환해 줍니다.

### 제네릭을 사용하는 방식에는 어떤 것들이 있나?

제네릭은 보통 세 가지 방식으로 사용합니다. **제네릭 클래스**, **제네릭 인터페이스**, **제네릭 메서드**입니다.

**1. 제네릭 클래스**:

```java
//여기서 T는 임의의 식별자로 써도 되며, T, E, K, V 같은 형태의 매개변수가 제네릭을 나타내는 데 흔히 쓰입니다.
//제네릭 클래스를 인스턴스화할 때는 T의 구체적인 타입을 반드시 지정해야 합니다.
public class Generic<T>{

    private T key;

    public Generic(T key) {
        this.key = key;
    }

    public T getKey(){
        return key;
    }
}
```

제네릭 클래스를 인스턴스화하는 방법:

```java
Generic<Integer> genericInteger = new Generic<Integer>(123456);
```

**2. 제네릭 인터페이스**:

```java
public interface Generator<T> {
    public T method();
}
```

제네릭 인터페이스를 구현하되 타입을 지정하지 않는 경우:

```java
class GeneratorImpl<T> implements Generator<T>{
    @Override
    public T method() {
        return null;
    }
}
```

제네릭 인터페이스를 구현하면서 타입을 지정하는 경우:

```java
class GeneratorImpl implements Generator<String> {
    @Override
    public String method() {
        return "hello";
    }
}
```

**3. 제네릭 메서드**:

```java
   public static < E > void printArray( E[] inputArray )
   {
         for ( E element : inputArray ){
            System.out.printf( "%s ", element );
         }
         System.out.println();
    }
```

사용:

```java
// 서로 다른 타입의 배열 생성: Integer, Double, Character
Integer[] intArray = { 1, 2, 3 };
String[] stringArray = { "Hello", "World" };
printArray( intArray  );
printArray( stringArray  );
```

> 참고: `public static <E> void printArray(E[] inputArray)`는 static 제네릭 메서드입니다. static 컨텍스트에는 현재 인스턴스가 없으므로 클래스에 선언된 타입 매개변수를 참조할 수 없습니다. 이는 "static 메서드가 먼저 로드된다"는 것과는 무관합니다. static 메서드는 자신만의 타입 매개변수 `<E>`를 선언해서 사용할 수 있습니다.

### 프로젝트에서 제네릭은 어디에 사용되나?

- 사용자 정의 인터페이스 공통 반환 결과 `CommonResult<T>`는 매개변수 `T`를 통해 구체적인 반환 타입에 따라 결과의 데이터 타입을 동적으로 지정할 수 있습니다.
- `Excel` 처리 클래스 `ExcelUtil<T>`를 정의해 `Excel`로 내보낼 데이터 타입을 동적으로 지정합니다.
- 컬렉션 유틸리티 클래스를 만들 때(`Collections`의 `sort`, `binarySearch` 메서드 참고).
- ……

## ⭐️ 리플렉션

리플렉션에 대한 자세한 해설은 [Java 리플렉션 메커니즘 상세 설명](https://javaguide.cn/java/basis/reflection.html)(중국어 글)을 참고하세요.

### 리플렉션이란?

간단히 말해 Java 리플렉션(Reflection)은 **프로그램 실행 중에 클래스 정보를 동적으로 얻고 클래스나 객체(메서드, 속성)를 조작할 수 있는 능력**입니다.

보통 우리가 작성하는 코드는 컴파일 시점에 타입이 이미 확정되어 있어서 어떤 메서드를 호출하고 어떤 필드에 접근할지가 명확합니다. 하지만 리플렉션을 사용하면 **런타임**에야 클래스에 어떤 메서드와 속성이 있고 생성자가 어떻게 생겼는지 알아내고, 접근 제어와 모듈 경계가 허용하는 범위 안에서 객체를 동적으로 생성하거나 메서드를 호출하거나 속성을 수정할 수 있습니다.

이처럼 런타임에 "스스로를 들여다보고" 조작하는 능력 덕분에 리플렉션은 많은 **범용 프레임워크와 라이브러리의 토대**가 됩니다. 코드를 더 유연하게 만들어 주고, 컴파일 시점에는 알 수 없는 타입도 다룰 수 있게 해 줍니다.

### 리플렉션의 장단점은?

**장점:**

1. **유연성과 동적 특성**: 리플렉션을 사용하면 프로그램이 런타임에 클래스를 동적으로 로드하고, 객체를 생성하고, 메서드를 호출하고, 필드에 접근할 수 있어서 실제 요구(설정 파일, 사용자 입력, 어노테이션 등)에 따라 프로그램의 동작을 동적으로 맞추고 확장할 수 있습니다. Spring, Hibernate, MyBatis 같은 많은 최신 Java 프레임워크가 바로 이 기능을 기반으로 의존성 주입(DI), 관점 지향 프로그래밍(AOP), 객체-관계 매핑(ORM), 어노테이션 처리 등의 핵심 기능을 구현합니다. 리플렉션은 프레임워크 개발에 없어서는 안 될 기반이라고 할 수 있습니다.
2. **결합도 감소와 범용성**: 리플렉션을 통해 더 범용적이고 재사용 가능하며 결합도가 낮은 코드를 작성해 모듈 간 의존성을 줄일 수 있습니다. 예를 들어 리플렉션으로 범용 객체 복사, 직렬화, Bean 유틸리티 등을 구현할 수 있습니다.

**단점:**

1. **성능 오버헤드**: 리플렉션 작업은 보통 직접 코드를 호출하는 것보다 느립니다. 동적 타입 해석, 메서드 탐색, JIT 컴파일러의 최적화 제한 등의 요인이 관련되기 때문입니다. 다만 대부분의 프레임워크 시나리오에서는 이 정도의 성능 손실은 보통 감수할 만하거나, 프레임워크 자체가 캐시 최적화를 수행합니다.
2. **보안 문제**: 리플렉션은 접근 검사, 모듈 개방 관계 등의 조건을 만족하면 `private` 필드와 메서드에 접근하는 것처럼 Java 언어의 일부 접근 검사를 억제할 수 있어 캡슐화를 깨뜨릴 수 있습니다. 또한 리플렉션은 컴파일 시점의 제네릭 검사를 우회할 수 있어 타입 안전성 문제를 일으킬 수도 있습니다. Java 9 이후의 모듈 경계는 이런 깊은 리플렉션 접근을 거부하고 `InaccessibleObjectException`을 던질 수 있습니다.
3. **코드 가독성과 유지보수성**: 리플렉션을 지나치게 사용하면 코드가 복잡해져 이해하고 디버깅하기 어려워집니다. 오류가 보통 런타임에야 드러나므로 컴파일 시점 오류처럼 쉽게 발견되지 않습니다.

관련 읽을거리: [Java Reflection: Why is it so slow?](https://stackoverflow.com/questions/1392351/java-reflection-why-is-it-so-slow).

### 리플렉션의 활용 사례는?

평소 비즈니스 코드를 작성할 때는 Java의 리플렉션(Reflection)을 직접 다룰 일이 거의 없을 수 있습니다. 하지만 여러분은 모르는 사이에 매일 리플렉션이 주는 편리함을 누리고 있습니다! **Spring/Spring Boot, MyBatis 같은 많은 인기 프레임워크는 내부적으로 리플렉션 메커니즘을 대량으로 사용하며**, 그 덕분에 그렇게 유연하고 강력할 수 있습니다.

이해를 돕기 위해 가장 흔한 몇 가지 사례를 간단히 소개합니다.

**1. 의존성 주입과 제어의 역전(IoC)**

Spring/Spring Boot로 대표되는 IoC 프레임워크는 시작할 때 특정 어노테이션(`@Component`, `@Service`, `@Repository`, `@Controller` 등)이 붙은 클래스를 스캔하고, 리플렉션으로 객체(Bean)를 인스턴스화하며, 리플렉션으로 의존성(`@Autowired`, 생성자 주입 등)을 주입합니다.

**2. 어노테이션 처리**

어노테이션 자체는 단지 "표시"일 뿐이어서, 누군가 그 표시를 읽어야 무엇을 할지 알 수 있습니다. 리플렉션이 바로 그 "리더"입니다. 프레임워크는 리플렉션으로 클래스, 메서드, 필드에 특정 어노테이션이 붙어 있는지 검사하고, 어노테이션 정보에 따라 해당 로직을 실행합니다. 예를 들어 `@Value`를 보면 리플렉션으로 어노테이션 내용을 읽고, 설정 파일에서 대응하는 값을 찾은 뒤, 다시 리플렉션으로 그 값을 필드에 설정합니다.

**3. 동적 프록시와 AOP**

어떤 메서드를 호출하기 전후에 로그 출력, 트랜잭션 시작, 권한 검사 같은 부가 기능을 자동으로 넣고 싶으신가요? AOP(관점 지향 프로그래밍)가 바로 그 일을 하며, 동적 프록시는 AOP를 구현하는 일반적인 수단입니다. JDK 기본 동적 프록시(Proxy와 InvocationHandler)는 리플렉션 없이는 불가능합니다. 프록시 객체가 내부에서 실제 객체의 메서드를 호출할 때 리플렉션의 `Method.invoke`로 수행하기 때문입니다.

```java
public class DebugInvocationHandler implements InvocationHandler {
    private final Object target; // 실제 객체

    public DebugInvocationHandler(Object target) { this.target = target; }

    // proxy: 프록시 객체, method: 호출된 메서드, args: 메서드 인자
    public Object invoke(Object proxy, Method method, Object[] args) throws Throwable {
        System.out.println("애스펙트 로직: 메서드 " + method.getName() + " 호출 전");
        // 리플렉션으로 실제 객체의 같은 이름의 메서드를 호출
        Object result = method.invoke(target, args);
        System.out.println("애스펙트 로직: 메서드 " + method.getName() + " 호출 후");
        return result;
    }
}
```

**4. 객체-관계 매핑(ORM)**

MyBatis, Hibernate 같은 프레임워크는 데이터베이스에서 조회한 행들을 자동으로 Java 객체로 바꿔 줍니다. 데이터베이스 컬럼이 어느 Java 속성에 대응하는지는 어떻게 알까요? 이것도 리플렉션 덕분입니다. 리플렉션으로 Java 클래스의 속성 목록을 얻은 다음, 조회 결과를 이름이나 설정에 따라 대응시키고, 리플렉션으로 setter를 호출하거나 필드 값을 직접 수정합니다. 반대로 객체를 데이터베이스에 저장할 때도 리플렉션으로 속성 값을 읽어 SQL을 조립합니다.

## 프록시

Java 프록시에 대한 자세한 소개는 필자가 쓴 [Java 프록시 패턴 상세 설명](https://javaguide.cn/java/basis/proxy.html)(중국어 글)을 참고하세요.

### 동적 프록시는 어떻게 구현하나?

동적 프록시는 매우 강력한 디자인 패턴으로, **소스 코드를 수정하지 않고도** 클래스나 객체의 메서드에 **기능 강화(Enhancement)** 를 적용할 수 있게 해 줍니다.

Java에서 동적 프록시를 구현하는 가장 주된 방법은 두 가지입니다. **JDK 동적 프록시**와 **CGLIB 동적 프록시**입니다.

**첫 번째: JDK 동적 프록시**

Java가 공식으로 제공하며, 핵심 요건은 대상 클래스가 하나 이상의 인터페이스를 구현해야 한다는 것입니다. JDK 동적 프록시는 런타임에 `Proxy.newProxyInstance()` 메서드를 이용해 이러한 인터페이스를 구현한 프록시 클래스의 인스턴스를 동적으로 생성합니다. 이 프록시 클래스는 메모리에서 생성되므로 `.java`나 `.class` 파일은 볼 수 없습니다.

프록시 객체의 어떤 메서드를 호출하든 그 호출은 우리가 제공한 `InvocationHandler` 인터페이스의 `invoke` 메서드로 전달됩니다. `invoke` 메서드 안에서는 원래 메서드(대상 메서드)를 호출하기 전이나 후에 우리가 만든 강화 로직을 넣을 수 있습니다.

**두 번째: CGLIB 동적 프록시**

CGLIB은 서드파티 코드 생성 라이브러리입니다. 원리가 JDK와 완전히 달라서, 프록시 대상 클래스가 인터페이스를 구현할 필요가 없습니다. 런타임에 대상 클래스의 자식 클래스를 동적으로 생성해 프록시 클래스로 사용합니다(ASM 바이트코드 조작 기술 사용). 그런 다음 부모 클래스(즉 프록시 대상 클래스)의 `final`, `private`, `static`이 아닌 모든 메서드를 재정의합니다.

프록시 객체의 어떤 메서드를 호출하든 그 호출은 CGLIB의 `MethodInterceptor` 인터페이스의 `intercept` 메서드가 가로챕니다. `InvocationHandler`의 `invoke` 메서드와 마찬가지로, `intercept` 메서드 안에서 원래 부모 클래스 메서드를 호출하기 전이나 후에 강화 로직을 넣을 수 있습니다.

### 정적 프록시와 동적 프록시는 어떻게 다른가?

정적 프록시와 동적 프록시의 핵심 차이는 **프록시 관계가 확정되는 시점, 구현의 유연성, 유지보수 비용**에 있습니다.

| 비교 항목            | 정적 프록시 (Static Proxy)                                                                              | 동적 프록시 (Dynamic Proxy)                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 프록시 관계 확정 시점 | 컴파일 타임(컴파일 후 고정된 `.class` 바이트코드 파일이 생성됨)                                          | 런타임(프록시 클래스 바이트코드를 동적으로 생성해 JVM에 로드)                                 |
| 구현 방식            | 컴파일 전에 프록시 클래스를 직접 작성하며, 보통 합성(composition)과 위임으로 대상 객체를 호출          | 구체적인 프록시 클래스를 직접 작성할 필요 없이 `Handler`/`Interceptor`로 강화 로직을 캡슐화 |
| 인터페이스 의존성    | 필수는 아님. 인터페이스 기반 정적 프록시는 보통 프록시 클래스와 대상 클래스가 같은 인터페이스를 따름    | JDK 동적 프록시는 인터페이스 기반이며, CGLIB 같은 자식 클래스 프록시는 상속 가능한 구현 클래스 기반 |
| 코드량과 유지보수성  | 코드량이 많고(대상 클래스가 많을수록 프록시 클래스도 많아짐) 유지보수 비용이 높음. 인터페이스에 메서드가 추가되면 대상 클래스와 프록시 클래스를 함께 수정해야 함 | 코드량이 매우 적고(공통 강화 로직 재사용 가능) 유지보수성이 좋음. 인터페이스와 결합이 느슨해 인터페이스가 변경되어도 프록시 로직에 영향 없음 |
| 핵심 강점            | 구현이 단순하고 로직이 직관적이며 추가 프레임워크 의존성이 없음                                          | 유연성과 재사용성이 높아 중복 코딩을 줄이고 복잡한 시나리오에 적합                           |
| 대표 활용 사례       | 단순한 데코레이터 패턴, 소수의 고정된 클래스에 대한 강화 요구                                            | Spring AOP, RPC 프레임워크(Dubbo 등), ORM 프레임워크                                         |

### ⭐️ JDK 동적 프록시와 CGLIB 동적 프록시는 어떻게 다른가?

1. JDK 동적 프록시는 공식 기능이며, 프록시 대상 클래스가 반드시 인터페이스를 구현해야 합니다. 원리는 인터페이스의 구현 클래스를 동적으로 생성해 프록시로 사용하는 것입니다. CGLIB은 서드파티이며 인터페이스가 필요 없습니다. 원리는 프록시 대상 클래스의 자식 클래스를 동적으로 생성해 프록시로 사용하는 것입니다. 하지만 상속을 사용하기 때문에 `final` 클래스는 프록시할 수 없고, 프록시 대상 메서드도 `final`이나 `private`일 수 없습니다.
2. 두 방식의 효율을 비교하면 대부분의 경우 JDK 동적 프록시가 더 우수하며, JDK 버전이 올라갈수록 이 우위가 더 뚜렷해집니다.

### ⭐️ 프레임워크에서 동적 프록시가 실제로 쓰이는 사례를 소개해 주세요

동적 프록시의 가장 대표적인 활용 사례는 **Spring AOP**입니다.

AOP(Aspect-Oriented Programming: 관점 지향 프로그래밍)는 비즈니스와는 무관하지만 여러 비즈니스 모듈이 공통으로 호출하는 로직이나 책임(예: 트랜잭션 처리, 로그 관리, 권한 제어 등)을 캡슐화하여 시스템의 중복 코드를 줄이고 모듈 간 결합도를 낮추며 향후 확장성과 유지보수성에 도움이 됩니다.

Spring AOP는 동적 프록시를 기반으로 합니다. 프록시할 대상 객체가 어떤 인터페이스를 구현했다면 Spring AOP는 **JDK Proxy**로 프록시 객체를 생성하고, 인터페이스를 구현하지 않은 객체는 JDK Proxy로 프록시할 수 없으므로 이때는 Spring AOP가 **Cglib**으로 프록시 대상 객체의 자식 클래스를 생성해 프록시로 사용합니다. 아래 그림과 같습니다.

![SpringAOPProcess](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/230ae587a322d6e4d09510161987d346.jpeg)

## 어노테이션

### 어노테이션이란?

`Annotation`(어노테이션)은 Java 5부터 도입된 새로운 기능으로, 특수한 주석이라고 볼 수 있습니다. 주로 클래스, 메서드, 변수를 수식하며, 프로그램이 컴파일 시점이나 런타임에 사용할 수 있는 정보를 제공합니다.

어노테이션의 본질은 `Annotation`을 상속한 특수한 인터페이스입니다.

```java
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.SOURCE)
public @interface Override {

}

public interface Override extends Annotation{

}
```

JDK는 `@Override`, `@Deprecated`처럼 많은 내장 어노테이션을 제공하며, 우리가 직접 어노테이션을 정의할 수도 있습니다.

### 어노테이션을 해석하는 방법에는 어떤 것들이 있나?

어노테이션은 해석된 뒤에야 효력이 생깁니다. 흔한 해석 방법은 두 가지입니다.

- **컴파일 타임에 직접 스캔**: 컴파일러가 Java 코드를 컴파일하면서 해당 어노테이션을 스캔해 처리합니다. 예를 들어 어떤 메서드에 `@Override` 어노테이션을 사용하면 컴파일러가 컴파일할 때 현재 메서드가 부모 클래스의 해당 메서드를 재정의했는지 검사합니다.
- **런타임에 리플렉션으로 처리**: Spring 프레임워크의 `@Value`, `@Component`처럼 프레임워크에 내장된 어노테이션은 모두 리플렉션으로 처리합니다.

## ⭐️ SPI

SPI에 대한 자세한 해설은 [Java SPI 메커니즘 상세 설명](https://javaguide.cn/java/basis/spi.html)(중국어 글)을 참고하세요.

### SPI란?

SPI는 Service Provider Interface의 약자로, 글자 그대로 "서비스 제공자의 인터페이스"를 뜻합니다. 제 이해로는 서비스 제공자나 프레임워크 기능을 확장하는 개발자가 사용하도록 특별히 제공되는 인터페이스입니다.

SPI는 서비스 인터페이스와 구체적인 서비스 구현을 분리해 서비스 호출자와 서비스 구현자의 결합을 끊으며, 프로그램의 확장성과 유지보수성을 높일 수 있습니다. 서비스 구현을 수정하거나 교체해도 호출자를 수정할 필요가 없습니다.

Spring 프레임워크, 데이터베이스 드라이버 로딩, 로깅 인터페이스, Dubbo의 확장 구현 등 많은 프레임워크가 Java의 SPI 메커니즘을 사용합니다.

<img src="https://oss.javaguide.cn/github/javaguide/java/basis/spi/22e1830e0b0e4115a882751f6c417857tplv-k3u1fbpfcp-zoom-1.jpeg" style="zoom:50%;" />

### SPI와 API는 어떻게 다른가?

**그렇다면 SPI와 API는 무엇이 다를까요?**

SPI를 이야기하면 API(Application Programming Interface)도 빼놓을 수 없습니다. 넓은 의미에서 둘 다 인터페이스에 속하고 쉽게 혼동됩니다. 먼저 그림 하나로 설명해 보겠습니다.

![SPI VS API](https://oss.javaguide.cn/github/javaguide/java/basis/spi-vs-api.png)

일반적으로 모듈 간에는 인터페이스를 통해 통신하므로, 서비스 호출자와 서비스 구현자(서비스 제공자라고도 함) 사이에 "인터페이스"를 둡니다.

- 구현자가 인터페이스와 구현을 함께 제공하고, 우리가 구현자의 인터페이스를 호출해 구현자가 제공하는 능력을 얻는 경우가 **API**입니다. 이 경우 인터페이스와 구현이 모두 구현자의 패키지에 있습니다. 호출자는 인터페이스를 통해 구현자의 기능을 호출하며 구체적인 구현 세부 사항은 신경 쓰지 않아도 됩니다.
- 인터페이스가 호출자 쪽에 있는 경우가 **SPI**입니다. 인터페이스 호출자가 인터페이스 규칙을 정하고, 여러 벤더가 이 규칙에 따라 해당 인터페이스를 구현해 서비스를 제공합니다.

쉬운 예를 하나 들어 보겠습니다. H사는 기술 회사로 새로운 칩을 설계했고 이제 양산해야 합니다. 시장에는 칩 제조 회사가 여러 곳 있습니다. 이때 H사가 칩 생산 표준을 정해 주면(인터페이스 표준을 정의하면) 협력하는 칩 회사들(서비스 제공자)은 그 표준에 따라 각자의 특색 있는 칩을 납품합니다(서로 다른 방식으로 구현하지만 결과는 동일합니다).

### SPI의 장단점은?

SPI 메커니즘을 사용하면 인터페이스 설계의 유연성을 크게 높일 수 있지만, SPI 메커니즘에도 다음과 같은 단점이 있습니다.

- `ServiceLoader`는 필요에 따라 제공자를 찾아 인스턴스화합니다. 호출자가 구현을 고르기 위해 모든 제공자를 순회하면 사용 가능한 모든 제공자의 로딩이 일어납니다.
- 하나의 `ServiceLoader` 인스턴스는 멀티스레드 안전을 보장하지 않습니다. 서로 다른 인스턴스 사이에 "동시에 `load`하면 반드시 충돌한다"는 규칙은 없습니다.

## ⭐️ 직렬화와 역직렬화

직렬화와 역직렬화에 대한 자세한 해설은 [Java 직렬화 상세 설명](https://javaguide.cn/java/basis/serialization.html)(중국어 글)을 참고하세요. 관련 지식과 면접 질문이 더 폭넓게 다뤄져 있습니다.

### 직렬화란? 역직렬화란?

Java 객체를 파일에 저장하거나 네트워크로 전송하는 것처럼 Java 객체를 영속화해야 하는 경우에는 모두 직렬화가 필요합니다.

간단히 말하면 다음과 같습니다.

- **직렬화**: 데이터 구조나 객체를 저장하거나 전송할 수 있는 형태로 변환하는 것입니다. 보통 바이너리 바이트 스트림이지만 JSON, XML 같은 텍스트 형식일 수도 있습니다.
- **역직렬화**: 직렬화 과정에서 생성된 데이터를 원래의 데이터 구조나 객체로 되돌리는 과정입니다.

Java 같은 객체지향 프로그래밍 언어에서 직렬화하는 대상은 객체(Object), 즉 인스턴스화된 클래스(Class)입니다. 하지만 C++처럼 반쯤 객체지향인 언어에서는 struct(구조체)가 데이터 구조 타입을 정의하고 class가 객체 타입에 대응합니다.

다음은 직렬화와 역직렬화의 흔한 활용 사례입니다.

- 객체를 네트워크로 전송하기 전(예: 원격 메서드 호출 RPC)에는 먼저 직렬화해야 하고, 직렬화된 객체를 받은 뒤에는 역직렬화해야 합니다.
- 객체를 파일에 저장하기 전에는 직렬화가 필요하고, 파일에서 객체를 읽어 올 때는 역직렬화가 필요합니다.
- 객체를 데이터베이스(예: Redis)에 저장하기 전에는 직렬화가 필요하고, 캐시 데이터베이스에서 객체를 읽어 올 때는 역직렬화가 필요합니다.
- 객체를 오래 보관하거나 컴포넌트 간에 전달해야 하는 바이트 표현으로 변환할 때는 보통 직렬화가 필요합니다. 일반 Java 객체를 JVM 메모리 안에서 쓰는 데는 직렬화가 필요하지 않습니다.

위키백과는 직렬화를 다음과 같이 소개합니다.

> **직렬화**(serialization)는 컴퓨터 과학의 데이터 처리에서, 데이터 구조나 객체 상태를 (파일로 저장하거나, 버퍼에 저장하거나, 네트워크로 전송하는 등) 이용 가능한 형식으로 변환해 두었다가 이후 같거나 다른 컴퓨터 환경에서 원래 상태를 복원할 수 있게 하는 과정을 말합니다. 직렬화 형식에 따라 바이트를 다시 얻은 결과는 원본 객체와 의미상 동일한 복사본을 만드는 데 쓸 수 있습니다. 많은 객체, 예를 들어 참조를 대량으로 사용하는 복잡한 객체에서는 이러한 직렬화 재구성 과정이 쉽지 않습니다. 객체지향에서의 객체 직렬화는 원본 객체와 관련된 함수까지 포괄하지는 않습니다. 이 과정은 객체 마샬링(marshalling)이라고도 합니다. 일련의 바이트에서 데이터 구조를 추출하는 반대 작업은 역직렬화(역마샬링, deserialization, unmarshalling이라고도 함)입니다.

정리하면 **직렬화의 주된 목적은 객체를 네트워크 전송이나 파일 시스템, 데이터베이스, 캐시 같은 매체에 영속화하기에 적합한 표현으로 변환하는 것입니다.**

![](https://oss.javaguide.cn/github/javaguide/a478c74d-2c48-40ae-9374-87aacf05188c.png)

<p style="text-align:right;font-size:13px;color:gray">https://www.corejavaguru.com/java/serialization/interview-questions-1</p>

**직렬화 프로토콜은 TCP/IP 4계층 모델의 어느 계층에 해당할까요?**

네트워크 통신의 양쪽은 반드시 같은 프로토콜을 채택하고 따라야 합니다. TCP/IP 4계층 모델은 다음과 같은데, 직렬화 프로토콜은 어느 계층에 속할까요?

1. 애플리케이션 계층
2. 전송 계층
3. 네트워크 계층
4. 네트워크 인터페이스 계층

![TCP/IP 4계층 모델](https://oss.javaguide.cn/github/javaguide/cs-basics/network/tcp-ip-4-model.png)

위 그림에서 보듯 OSI 7계층 모델에서 표현 계층(Presentation Layer)이 하는 일은 주로 애플리케이션 계층의 사용자 데이터를 처리해 바이너리 스트림으로 변환하는 것입니다. 반대로는 바이너리 스트림을 애플리케이션 계층의 사용자 데이터로 변환합니다. 이것이 바로 직렬화와 역직렬화에 해당하지 않을까요?

OSI 7계층 모델의 애플리케이션 계층, 표현 계층, 세션 계층은 모두 TCP/IP 4계층 모델의 애플리케이션 계층에 대응하므로, 직렬화 프로토콜은 TCP/IP 프로토콜 애플리케이션 계층의 일부에 속합니다.

### 직렬화하고 싶지 않은 필드가 있으면 어떻게 하나?

직렬화하고 싶지 않은 변수에는 `transient` 키워드를 붙입니다.

`transient` 키워드의 역할은 이 키워드로 수식된 인스턴스 변수의 직렬화를 막는 것입니다. 객체가 역직렬화될 때 `transient`로 수식된 변수의 값은 영속화되거나 복원되지 않습니다.

`transient`에 관해 몇 가지 주의할 점이 있습니다.

- `transient`는 변수만 수식할 수 있으며 클래스와 메서드는 수식할 수 없습니다.
- `transient`로 수식된 변수는 역직렬화 후 변수 값이 해당 타입의 기본값으로 설정됩니다. 예를 들어 `int` 타입을 수식했다면 역직렬화 결과는 `0`입니다.
- `static` 변수는 어떤 객체(Object)에도 속하지 않으므로 `transient` 키워드의 유무와 상관없이 직렬화되지 않습니다.

### 흔히 쓰이는 직렬화 프로토콜에는 어떤 것들이 있나?

JDK 기본 직렬화 방식은 직렬화 효율이 낮고 보안 문제가 있어서 일반적으로 사용하지 않습니다. 비교적 자주 쓰이는 직렬화 프로토콜로는 Hessian, Kryo, Protobuf, ProtoStuff가 있으며, 모두 바이너리 기반 직렬화 프로토콜입니다.

JSON과 XML은 텍스트 계열 직렬화 방식입니다. 가독성은 좋지만 성능이 떨어져서 보통 선택하지 않습니다.

### JDK 기본 직렬화를 왜 권장하지 않나?

JDK 기본 직렬화 방식은 직접 사용하는 일이 드물거나 거의 없으며, 주된 이유는 다음과 같습니다.

- **다른 언어 간 호출을 지원하지 않음**: 다른 언어로 개발된 서비스를 호출할 때는 지원되지 않습니다.
- **낮은 성능**: 다른 직렬화 프레임워크에 비해 성능이 낮습니다. 주된 원인은 직렬화 후 바이트 배열의 크기가 커서 전송 비용이 늘어나기 때문입니다.
- **보안 문제**: 직렬화와 역직렬화 자체에는 문제가 없습니다. 하지만 역직렬화에 입력되는 데이터를 사용자가 제어할 수 있으면 공격자가 악의적인 입력을 만들어 역직렬화가 예기치 않은 객체를 생성하게 하고, 그 과정에서 조작된 임의의 코드를 실행할 수 있습니다. 관련 읽을거리: [애플리케이션 보안: JAVA 역직렬화 취약점의 비극](https://cryin.github.io/blog/secure-development-java-deserialization-vulnerability/)(중국어 글).

## I/O

I/O에 대한 자세한 해설은 아래 글들을 참고하세요. 관련 지식과 면접 질문이 더 폭넓게 다뤄져 있습니다.

- [Java IO 기초 지식 정리](https://javaguide.cn/java/io/io-basis.html)(중국어 글)
- [Java IO 디자인 패턴 정리](https://javaguide.cn/java/io/io-design-patterns.html)(중국어 글)
- [Java IO 모델 상세 설명](https://javaguide.cn/java/io/io-model.html)(중국어 글)

### Java IO 스트림을 알고 있나?

IO는 `Input/Output`, 즉 입력과 출력입니다. 데이터가 컴퓨터 메모리로 들어오는 과정이 입력이고, 반대로 외부 저장소(예: 데이터베이스, 파일, 원격 호스트)로 나가는 과정이 출력입니다. 데이터 전송 과정이 물의 흐름과 비슷해서 IO 스트림이라고 부릅니다. IO 스트림은 Java에서 입력 스트림과 출력 스트림으로 나뉘며, 데이터 처리 방식에 따라 다시 바이트 스트림과 문자 스트림으로 나뉩니다.

Java IO 스트림의 40여 개 클래스는 모두 다음 4개의 추상 기반 클래스에서 파생됩니다.

- `InputStream`/`Reader`: 모든 입력 스트림의 기반 클래스입니다. 앞은 바이트 입력 스트림, 뒤는 문자 입력 스트림입니다.
- `OutputStream`/`Writer`: 모든 출력 스트림의 기반 클래스입니다. 앞은 바이트 출력 스트림, 뒤는 문자 출력 스트림입니다.

### I/O 스트림을 왜 바이트 스트림과 문자 스트림으로 나눌까?

이 질문의 본질은 **파일 읽기/쓰기든 네트워크 송수신이든 정보의 최소 저장 단위는 바이트인데, 왜 I/O 스트림 작업을 바이트 스트림 작업과 문자 스트림 작업으로 나눌까?** 입니다.

개인적으로는 주로 두 가지 이유가 있다고 생각합니다.

- 문자 스트림은 Java 가상 머신이 바이트를 변환해서 얻는 것이며, 이 과정은 꽤 시간이 걸립니다.
- 인코딩 타입을 모르면 바이트 스트림을 사용하는 과정에서 글자가 깨지는 문제가 생기기 쉽습니다.

### Java IO에는 어떤 디자인 패턴이 쓰이나?

참고 답변: [Java IO 디자인 패턴 정리](https://javaguide.cn/java/io/io-design-patterns.html)(중국어 글)

### ⭐️ BIO, NIO, AIO의 차이는?

참고 답변: [Java IO 모델 상세 설명](https://javaguide.cn/java/io/io-model.html)(중국어 글)

## 문법적 설탕(Syntactic Sugar)

### 문법적 설탕이란?

**문법적 설탕(Syntactic sugar)** 은 프로그래머가 프로그램을 더 편하게 개발하도록 프로그래밍 언어가 설계한 특수한 문법을 가리키며, 이 문법은 프로그래밍 언어의 기능에는 영향을 주지 않습니다. 같은 기능을 구현할 때 문법적 설탕으로 작성한 코드는 대개 더 단순하고 간결하며 읽기도 쉽습니다.

예를 들어 Java의 `for-each`는 흔히 쓰는 문법적 설탕이며, 그 원리는 사실 일반 for 루프와 이터레이터를 기반으로 합니다.

```java
String[] strs = {"JavaGuide", "블로그: https://javaguide.cn/"};
for (String s : strs) {
    System.out.println(s);
}
```

하지만 JVM은 사실 문법적 설탕을 인식하지 못합니다. Java 문법적 설탕이 올바르게 실행되려면 먼저 컴파일러가 설탕을 풀어(desugar) 프로그램 컴파일 단계에서 JVM이 아는 기본 문법으로 변환해야 합니다. 이는 Java에서 문법적 설탕을 실제로 지원하는 것이 JVM이 아니라 Java 컴파일러라는 점도 간접적으로 보여 줍니다. `com.sun.tools.javac.main.JavaCompiler`의 소스 코드를 보면 `compile()` 안에 `desugar()`를 호출하는 단계가 있는데, 이 메서드가 바로 문법적 설탕을 푸는 구현을 담당합니다.

### Java에서 흔히 쓰이는 문법적 설탕에는 어떤 것들이 있나?

Java에서 가장 많이 쓰이는 문법적 설탕은 주로 제네릭, 자동 박싱/언박싱, 가변 인자, 열거형(enum), 내부 클래스, 향상된 for 루프, try-with-resources 문법, 람다 표현식 등입니다.

이러한 문법적 설탕에 대한 자세한 해설은 [Java 문법적 설탕 상세 설명](java--basis--syntactic-sugar.md) 글을 참고하세요.
