---
title: Java 12 & 13 새로운 기능 개요
description: JDK 12/13의 기능 업데이트를 정리하며, 문자열 강화, switch 개선, GC 조정 등을 다룹니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 12,Java 13,문자열 강화,switch 표현식,가비지 컬렉션,JEP
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java12-13.md

## Java 12

JDK 12는 2019년 3월 19일에 출시되었으며 LTS 버전이 아닙니다.

이 글에서는 그중 비교적 중요한 새로운 기능을 골라 자세히 소개합니다.

- [JEP 189: Shenandoah: A Low-Pause-Time Garbage Collector (Experimental)](https://openjdk.org/jeps/189)
- [JEP 325: Switch Expressions (Preview) (switch 표현식, 프리뷰 기능)](https://openjdk.org/jeps/325)
- [JEP 334: JVM Constants API (JVM 상수 API)](https://openjdk.org/jeps/334)
- [JEP 344: Abortable Mixed Collections for G1 (G1의 중단 가능한 혼합 수집 집합)](https://openjdk.org/jeps/344)
- [JEP 346: Promptly Return Unused Committed Memory (G1의 사용하지 않는 커밋 메모리 즉시 반환)](https://openjdk.org/jeps/346)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

### JEP 189: Shenandoah (저지연 가비지 컬렉터, 실험적)

Shenandoah는 Red Hat이 주도해 개발한 저정지(low-pause) 가비지 컬렉터로, 힙이 클 때도 힙 크기와 상대적으로 무관한 짧은 정지 시간을 유지하는 것을 목표로 합니다.

Java 11에서 오픈소스로 공개된 ZGC(JDK 11로 업그레이드해야 사용 가능)와 비교하면, Shenandoah GC는 안정적인 JDK 8u 버전이 있어 Java 8이 여전히 시장 점유율의 대부분을 차지하는 지금 도입 가능성이 더 큽니다.

### JEP 344 & JEP 346: G1 컬렉터 최적화

Java 12는 기본 가비지 컬렉터인 G1에 두 가지 업데이트를 가져왔습니다.

- **중단 가능한 혼합 수집 집합**: JEP 344의 구현입니다. 사용자가 지정한 정지 시간 목표를 달성하기 위해, JEP 344는 회수 대상 영역 집합(혼합 수집 집합)을 필수 부분과 선택 부분으로 나누어 G1 가비지 컬렉터가 가비지 컬렉션 과정을 중단할 수 있게 합니다. G1은 정지 시간 목표를 달성하기 위해 선택 부분의 회수를 중단할 수 있습니다.
- **사용하지 않는 커밋 메모리의 즉시 반환**: JEP 346의 구현입니다. G1 GC를 개선하여 유휴 상태일 때 Java 힙 메모리를 운영체제에 자동으로 반환합니다.

### JEP 334: JVM Constants API (JVM 상수 API)

핵심적인 클래스 파일 및 런타임 아티팩트, 특히 상수 풀에서 로드할 수 있는 상수에 대한 명목상(nominal) 설명을 모델링하는 API를 도입했습니다.

이 API는 클래스 파일의 상수 풀 엔트리를 표현하고 조작하기 위한 인터페이스와 유틸리티 클래스 모음을 제공합니다. 주요 구성은 다음과 같습니다.

- **상수 디스크립터 인터페이스**: `ConstantDesc` 인터페이스와 그 하위 인터페이스로, 다양한 종류의 상수를 설명합니다.
- **상수 값 타입**: `ClassDesc`, `MethodTypeDesc`, `MethodHandleDesc`, `DynamicConstantDesc` 등
- **부트스트랩 메서드**: `invokedynamic` 명령어와 상수 동적 부트스트랩 메서드를 지원합니다.

이 API는 주로 다음 시나리오를 지원하기 위한 것입니다.

1. **클래스 파일 조작**: 클래스 파일의 상수 풀을 설명하고 조작하는 표준화된 방법을 제공합니다.
2. **바이트코드 생성**: 바이트코드 생성 프레임워크(ASM 등)와 Java 코드 간의 상호작용을 단순화합니다.
3. **리플렉션 강화**: 리플렉션 작업을 더 타입 안전하고 표현력 있게 만듭니다.
4. **컴파일러 도구**: 컴파일러와 코드 생성 도구에 더 나은 추상화를 제공합니다.

이 API는 Java 12의 중요한 하위 수준 개선으로, 이후의 바이트코드 조작과 컴파일러 기능의 토대를 마련했습니다.

### JEP 325: Switch Expressions (switch 표현식, 프리뷰)

기존 `switch` 문법에는 `break`를 빠뜨리기 쉽다는 문제가 있고, 코드 간결성 측면에서도 여러 개의 break는 본질적으로 중복입니다.

Java 12는 `switch` 표현식을 강화하여, 조건이 일치했을 때 실행할 블록을 lambda와 비슷한 문법으로 쓸 수 있게 했습니다. break를 추가로 쓸 필요가 없습니다.

```java
switch (day) {
    case MONDAY, FRIDAY, SUNDAY -> System.out.println(6);
    case TUESDAY                -> System.out.println(7);
    case THURSDAY, SATURDAY     -> System.out.println(8);
    case WEDNESDAY              -> System.out.println(9);
}
```

## Java 13

JDK 13은 2019년 9월 17일에 출시되었으며 LTS 버전이 아닙니다.

이 글에서는 그중 비교적 중요한 새로운 기능을 골라 자세히 소개합니다.

- [JEP 350: Dynamic CDS Archives (동적 CDS 아카이브)](https://openjdk.org/jeps/350)
- [JEP 351: ZGC: Uncommit Unused Memory (ZGC의 사용하지 않는 메모리 해제)](https://openjdk.org/jeps/351)
- [JEP 355: Text Blocks (Preview) (텍스트 블록, 프리뷰 기능)](https://openjdk.org/jeps/355)
- [JEP 354: Switch Expressions (Second Preview) (switch 표현식, 두 번째 프리뷰)](https://openjdk.org/jeps/354)

아래 그림은 JDK 8부터 JDK 24까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

### JEP 351: ZGC (사용하지 않는 메모리 해제)

Java 11에서 실험적으로 도입된 ZGC는 실제 사용 시 사용하지 않는 메모리를 운영체제에 능동적으로 돌려주지 못하는 문제가 있었습니다.

ZGC 힙은 ZPages라는 힙 영역들로 구성됩니다. GC 주기에서 ZPages 영역이 비워지면 해제되어 페이지 캐시 **ZPageCache**로 반환되고, 이 캐시의 ZPages는 최근 최소 사용(LRU) 순서로, 크기별로 정리됩니다.

Java 13에서 ZGC는 오랫동안 사용되지 않은 것으로 식별된 페이지를 운영체제에 반환하며, 반환된 페이지는 다른 프로세스가 재사용할 수 있습니다.

### JEP 350: Dynamic CDS Archives (동적 CDS 아카이브)

Java 13은 Java 10에서 도입된 애플리케이션 클래스 데이터 공유(AppCDS)를 더욱 단순화하고 개선하고 확장했습니다. 즉, **Java 애플리케이션 실행이 끝날 때 동적으로 클래스를 아카이브할 수 있습니다.** 아카이브 대상이 되는 클래스는 이미 로드되었지만 기본 베이스 계층 CDS에 속하지 않는 모든 애플리케이션 클래스와 참조된 라이브러리의 클래스입니다.

이로써 애플리케이션 클래스 데이터 공유([AppCDS](https://openjdk.java.net/jeps/310))의 사용성이 향상되었습니다. 애플리케이션마다 클래스 목록을 만들기 위해 사용자가 시험 실행을 할 필요가 없습니다.

```bash
java -XX:ArchiveClassesAtExit=my_app_cds.jsa -cp my_app.jar
java -XX:SharedArchiveFile=my_app_cds.jsa -cp my_app.jar
```

### JEP 355: Text Blocks (텍스트 블록, 프리뷰)

Java에서 여러 줄 문자열을 정의할 때 줄바꿈 이스케이프나 줄바꿈 연결자로만 우회해서 지원하던 문제를 해결하기 위해, 여러 줄 텍스트를 정의하는 **삼중 큰따옴표**를 도입했습니다.

Java 13은 두 `"""` 기호 사이의 모든 내용을 줄바꿈 문자를 포함해 문자열의 일부로 해석합니다. 참고로 여기서 "두 개"는 "한 쌍", 즉 시작과 끝에 하나씩이라는 뜻으로 이해해야 합니다.

텍스트 블록을 지원하기 전의 HTML 작성 방식:

```java
String json ="{\n" +
              "   \"name\":\"mkyong\",\n" +
              "   \"age\":38\n" +
              "}\n";
```

텍스트 블록을 지원한 후의 HTML 작성 방식:

```java
 String json = """
                {
                    "name":"mkyong",
                    "age":38
                }
                """;
```

텍스트 블록을 지원하기 전의 SQL 작성 방식:

```sql
String query = "SELECT `EMP_ID`, `LAST_NAME` FROM `EMPLOYEE_TB`\n" +
               "WHERE `CITY` = 'INDIANAPOLIS'\n" +
               "ORDER BY `EMP_ID`, `LAST_NAME`;\n";
```

텍스트 블록을 지원한 후의 SQL 작성 방식:

```sql
String query = """
               SELECT `EMP_ID`, `LAST_NAME` FROM `EMPLOYEE_TB`
               WHERE `CITY` = 'INDIANAPOLIS'
               ORDER BY `EMP_ID`, `LAST_NAME`;
               """;
```

텍스트 블록 관련 메서드(`formatted()`, `stripIndent()`, `translateEscapes()`)는 이 글의 [API 강화 - String 강화(텍스트 블록 관련 메서드)](#string-강화-텍스트-블록-관련-메서드) 부분을 참고하세요.

### JEP 354: Switch Expressions (switch 표현식, 두 번째 프리뷰)

`Switch` 표현식에 `Switch` 블록을 빠져나오는 키워드 `yield`가 추가되었으며, 주로 값을 반환하는 데 사용합니다.

`yield`와 `return`의 차이는 다음과 같습니다. `return`은 현재 메서드를 종료하고 결과를 반환하지만, `yield`는 현재 `switch` 표현식 분기를 종료하고 그 표현식의 값을 만들어 냅니다. `switch` 표현식은 가능한 모든 입력을 포괄해야 하지만, 이미 모든 값을 빠짐없이 다루고 있다면 `default` 분기가 꼭 필요하지는 않습니다.

```java
 private static String descLanguage(String name) {
        return switch (name) {
            case "Java": yield "object-oriented, platform independent and secured";
            case "Ruby": yield "a programmer's best friend";
            default: yield name +" is a good language";
        };
 }
```

## API 강화

모든 API 변경이 JEP(Java Enhancement Proposal)를 통해 발표되는 것은 아닙니다.

JDK 개발 프로세스에서 **JEP**는 보통 큰 변화에 사용됩니다. 예를 들어 새로운 언어 기능(`switch` 표현식 등), 새로운 JVM 메커니즘(ZGC 등), 대규모 라이브러리 리팩터링이 해당합니다. `String.indent()`처럼 기존 클래스에 메서드 몇 개를 추가하는 작업은 보통 일반적인 라이브러리 유지보수로 간주됩니다. 이런 변경은 JDK 개발자가 **JBS (JDK Bug System)** 의 티켓(Ticket)으로 직접 제출하고 리뷰한 뒤 버전과 함께 바로 릴리스됩니다.

### String 강화

Java 12에서는 문자열 처리 메서드가 두 개 추가되었습니다.

#### indent() - 들여쓰기 메서드

`indent()` 메서드로 문자열을 들여쓸 수 있습니다.

```java
String text = "Java";
// 4칸 들여쓰기
text = text.indent(4);
System.out.println(text);
text = text.indent(-10);
System.out.println(text);
```

출력:

```plain
     Java
Java
```

#### transform() - 변환 메서드

`transform()` 메서드로 지정한 문자열을 변환할 수 있습니다.

```java
String result = "foo".transform(input -> input + " bar");
System.out.println(result); // foo bar
```

### Files 강화

Java 12에서는 두 파일을 비교하는 `mismatch()` 메서드가 추가되었습니다.

```java
public static long mismatch(Path path, Path path2) throws IOException
```

`mismatch()` 메서드는 두 파일을 비교하여 처음으로 일치하지 않는 바이트의 위치를 반환하며, 파일이 같으면 `-1L`을 반환합니다.

코드 예시 (두 파일의 내용이 같은 경우):

```java
Path filePath1 = Files.createTempFile("file1", ".txt");
Path filePath2 = Files.createTempFile("file2", ".txt");
Files.writeString(filePath1, "Java 12 Article");
Files.writeString(filePath2, "Java 12 Article");

long mismatch = Files.mismatch(filePath1, filePath2);
assertEquals(-1, mismatch);
```

코드 예시 (두 파일의 내용이 다른 경우):

```java
Path filePath3 = Files.createTempFile("file3", ".txt");
Path filePath4 = Files.createTempFile("file4", ".txt");
Files.writeString(filePath3, "Java 12 Article");
Files.writeString(filePath4, "Java 12 Tutorial");

long mismatch = Files.mismatch(filePath3, filePath4);
assertEquals(8, mismatch);
```

### NumberFormat 강화

Java 12에서 `NumberFormat`에 복잡한 숫자를 포맷하는 기능이 추가되었습니다.

```java
NumberFormat fmt = NumberFormat.getCompactNumberInstance(Locale.US, NumberFormat.Style.SHORT);
String result = fmt.format(1000);
System.out.println(result);
```

출력:

```plain
1K
```

### Socket API 강화

Java 13은 Socket API의 내부 구현을 다시 작성했습니다. `NioSocketImpl`은 `PlainSocketImpl`을 직접 대체하며, synchronized 메서드 대신 `java.util.concurrent` 패키지의 락을 사용합니다. 이전 구현을 사용하려면 `-Djdk.net.usePlainSocketImpl=true`를 사용하세요.

또한 Java 13에서는 기본적으로 새로운 Socket 구현을 사용합니다.

```java
public final class NioSocketImpl extends SocketImpl implements PlatformSocketImpl {
}
```

### FileSystems 강화

Java 13에서는 파일의 내용을 파일 시스템으로 취급하는 파일 시스템 제공자를 더 쉽게 사용할 수 있도록 `FileSystems` 클래스에 다음 세 가지 새 메서드가 추가되었습니다.

- `newFileSystem(Path)`
- `newFileSystem(Path, Map<String, ?>)`
- `newFileSystem(Path, Map<String, ?>, ClassLoader)`

### String 강화 (텍스트 블록 관련 메서드)

Java 13은 텍스트 블록(Text Blocks) 프리뷰 기능을 도입했으며, `String` 클래스에는 텍스트 블록을 다루는 새 메서드 3개가 추가되었습니다.

- `formatted(Object... args)`: `String`의 `format()` 메서드와 비슷합니다. 텍스트 블록의 서식 지정을 지원하기 위해 추가되었습니다.
- `stripIndent()`: 텍스트 블록의 각 줄 앞뒤 공백을 제거합니다.
- `translateEscapes()`: _"\\\t"_ 같은 이스케이프 시퀀스를 _"\t"_ 로 변환합니다.

텍스트 블록은 프리뷰 기능이라 이후 버전에서 삭제될 수 있으므로, 이 새 메서드들은 deprecated로 표시되었습니다.

```java
@Deprecated(forRemoval=true, since="13")
public String stripIndent() {
}
@Deprecated(forRemoval=true, since="13")
public String formatted(Object... args) {

}
@Deprecated(forRemoval=true, since="13")
public String translateEscapes() {
}
```

텍스트 블록에 대한 자세한 설명은 이 글의 [JEP 355: Text Blocks (Preview)](#jep-355-text-blocks-텍스트-블록-프리뷰) 부분을 참고하세요.

## 보충

### 프리뷰 기능에 대하여

먼저 Oracle 공식 사이트의 원문을 인용합니다: `This is a preview feature, which is a feature whose design, specification, and implementation are complete, but is not permanent, which means that the feature may exist in a different form or not at all in future JDK releases. To compile and run code that contains preview features, you must specify additional command-line options.`

이는 프리뷰 기능으로, 설계, 사양, 구현은 완성되었지만 영구적이지는 않다는 뜻입니다. 즉 이 기능은 이후 JDK 버전에서 다른 형태로 존재하거나 아예 존재하지 않을 수도 있습니다. 프리뷰 기능을 포함한 코드를 컴파일하고 실행하려면 추가 명령줄 옵션을 지정해야 합니다.

`switch` 표현식을 예로 들면, Java 12부터 프리뷰로 제공되었고 Java 13에서 계속 조정된 뒤 Java 14에서 정식 언어 기능이 되었습니다. 정식으로 전환된 후 그 문법과 시맨틱은 Java SE 사양의 일부가 되어 더 이상 프리뷰 기능을 활성화할 필요가 없습니다.

한편으로는 JDK가 표준 플랫폼으로서 새 기능을 추가할 때 엄격한 태도를 보인다는 것을 알 수 있고, 다른 한편으로 개인적으로는 프리뷰 기능을 신중하게 사용해야 한다고 생각합니다. 기능의 설계와 구현은 쉽지만, 실제 가치는 사용을 통해 검증해야 하기 때문입니다.

### JVM 최적화

Java 버전이 출시될 때마다 JVM 최적화가 함께 이루어집니다. 기존 가비지 컬렉션 알고리즘의 개선, 새로운 가비지 컬렉션 알고리즘의 도입, 오늘날에는 더 이상 맞지 않는 오래된 가비지 컬렉션 알고리즘의 제거 등이 포함됩니다.

전체적인 최적화 방향은 **효율적이고 지연 시간이 낮은 가비지 컬렉션 성능**입니다.

일상적인 애플리케이션 개발자는 새로운 문법 기능에 더 관심을 가질 수 있지만, 회사 입장에서 Java 플랫폼 업그레이드를 고려할 때는 **JVM 런타임의 향상**을 더 중요하게 봅니다.

## 참고

- JDK Project Overview: <https://openjdk.java.net/projects/jdk/>
- Oracle Java12 ReleaseNote: <https://www.oracle.com/java/technologies/javase/12all-relnotes.htm>
- What is new in Java 12: <https://mkyong.com/java/what-is-new-in-java-12/>
- Oracle Java13 ReleaseNote <https://www.oracle.com/technetwork/java/javase/13all-relnotes-5461743.html#NewFeature>
- New Java13 Features <https://www.baeldung.com/java-13-new-features>
- Java13 새로운 기능 개요 (중국어 글) <https://www.ibm.com/developerworks/cn/java/the-new-features-of-Java-13/index.html>
