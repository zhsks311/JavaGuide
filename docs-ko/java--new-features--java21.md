---
title: "Java 21(JDK 21) 새로운 기능: 가상 스레드, 세대별 ZGC, 순서 있는 컬렉션"
description: Java 21(JDK 21)의 새로운 기능을 자세히 설명합니다. 가상 스레드, 세대별 ZGC, Sequenced Collections, 레코드 패턴, switch 패턴 매칭, LTS 지원 주기를 다루고, 철회된 문자열 템플릿 프리뷰 기능도 설명합니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 21,JDK 21,JDK21 새로운 기능,Java21 새로운 기능,LTS,가상 스레드,Sequenced Collections,세대별 ZGC,레코드 패턴,switch 패턴 매칭,문자열 템플릿,외부 함수 및 메모리 API
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java21.md

Java 21(JDK 21)은 2023년 9월 19일에 정식 출시되었으며, Oracle이 지정한 장기 지원(LTS) 버전입니다.

Oracle이 2026년 4월에 업데이트한 Java SE 지원 로드맵에 따르면 Oracle JDK 21의 Premier Support는 2028년 9월까지, Extended Support는 2031년 9월까지 이어집니다. JDK 배포판마다 무료 업데이트와 상용 지원 주기가 다를 수 있습니다.

JDK 21에는 총 15개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 430: String Templates (문자열 템플릿)](https://openjdk.org/jeps/430) (프리뷰)
- [JEP 431: Sequenced Collections (순서 있는 컬렉션)](https://openjdk.org/jeps/431)
- [JEP 439: Generational ZGC (세대별 ZGC)](https://openjdk.org/jeps/439)
- [JEP 440: Record Patterns (레코드 패턴)](https://openjdk.org/jeps/440)
- [JEP 441: Pattern Matching for switch (switch 패턴 매칭)](https://openjdk.org/jeps/441)
- [JEP 442: Foreign Function & Memory API (외부 함수 및 메모리 API)](https://openjdk.org/jeps/442) (세 번째 프리뷰)
- [JEP 443: Unnamed Patterns and Variables (이름 없는 패턴과 변수)](https://openjdk.org/jeps/443) (프리뷰)
- [JEP 444: Virtual Threads (가상 스레드)](https://openjdk.org/jeps/444)
- [JEP 445: Unnamed Classes and Instance Main Methods (이름 없는 클래스와 인스턴스 main 메서드)](https://openjdk.org/jeps/445) (프리뷰)

주로 운영 환경 업그레이드에 관심이 있다면 Sequenced Collections, 세대별 ZGC, 가상 스레드부터 살펴보면 좋습니다. String Templates는 JDK 21, 22에서만 프리뷰 구현이 제공되었고 이후 제안이 철회되어, 현재 JDK에서는 이 API와 문법을 더 이상 제공하지 않습니다.

아래 그림은 JDK 8부터 JDK 24까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

## JEP 430: String Templates (문자열 템플릿, 프리뷰)

String Templates(문자열 템플릿)는 JDK 21의 프리뷰 기능입니다. 이 기능은 JDK 22에서 두 번째 프리뷰를 거친 뒤 철회되었으므로, 현재 JDK에서는 이 API와 문법을 더 이상 제공하지 않습니다.

String Templates는 문자열을 동적으로 구성하는 더 간결하고 직관적인 방법을 제공합니다. JDK 21의 프리뷰 문법은 `\{표현식}`을 임베디드 표현식으로 사용하며, 템플릿 프로세서가 템플릿을 처리합니다. 표현식에는 지역 변수, static 또는 비static 필드, 메서드 호출, 계산 결과 등을 쓸 수 있습니다.

사실 String Templates(문자열 템플릿)는 대부분의 프로그래밍 언어에 존재합니다.

```typescript
"Greetings {{ name }}!";  //Angular
`Greetings ${ name }!`;    //Typescript
$"Greetings { name }!"    //Visual basic
f"Greetings { name }!"    //Python
```

Java에 String Templates가 없던 시절에는 보통 문자열 연결이나 포맷 메서드로 문자열을 구성했습니다.

```java
//concatenation
message = "Greetings " + name + "!";

//String.format()
message = String.format("Greetings %s!", name);  //concatenation

//MessageFormat
message = new MessageFormat("Greetings {0}!").format(name);

//StringBuilder
message = new StringBuilder().append("Greetings ").append(name).append("!").toString();
```

이 방법들은 읽기 어렵고, 장황하고, 복잡하다는 등 다소간의 단점이 있습니다.

Java에서 String Templates로 문자열을 합치면 별도의 처리 없이 문자열 안에 표현식을 바로 넣을 수 있습니다.

```java
String message = STR."Greetings \{name}!";
```

위 템플릿 표현식에서:

- STR은 템플릿 프로세서입니다.
- `\{name}`은 표현식이며, 런타임에 이 표현식들이 해당 변수 값으로 대체됩니다.

Java는 현재 세 가지 템플릿 프로세서를 지원합니다.

- STR: 문자열 보간을 자동으로 수행합니다. 즉 템플릿의 각 임베디드 표현식을 그 값(문자열로 변환)으로 대체합니다.
- FMT: STR과 비슷하지만, 임베디드 표현식 왼쪽에 오는 포맷 지정자를 받아 출력 스타일을 제어할 수도 있습니다.
- RAW: STR, FMT 템플릿 프로세서처럼 문자열 템플릿을 자동으로 처리하지 않고, 템플릿의 텍스트와 표현식 정보를 담은 `StringTemplate` 객체를 반환합니다.

```java
String name = "Lokesh";

//STR
String message = STR."Greetings \{name}.";

//FMT
String message = FMT."Greetings %-12s\{name}.";

//RAW
StringTemplate st = RAW."Greetings \{name}.";
String message = STR.process(st);
```

JDK에 내장된 세 가지 템플릿 프로세서 외에도 `StringTemplate.Processor` 인터페이스를 구현해 자신만의 템플릿 프로세서를 만들 수 있습니다. `StringTemplate.Processor` 인터페이스를 상속하고 `process` 메서드를 구현하면 됩니다.

지역 변수, static/비static 필드, 심지어 메서드까지 임베디드 표현식으로 사용할 수 있습니다.

```java
//variable
message = STR."Greetings \{name}!";

//method
message = STR."Greetings \{getName()}!";

//field
message = STR."Greetings \{this.name}!";
```

표현식 안에서 계산을 수행하고 결과를 출력할 수도 있습니다.

```java
int x = 10, y = 20;
String s = STR."\{x} + \{y} = \{x + y}";  //"10 + 20 = 30"
```

가독성을 높이기 위해 임베디드 표현식을 여러 줄로 나눌 수 있습니다.

```java
String time = STR."The current time is \{
    //sample comment - current time in HH:mm:ss
    DateTimeFormatter
      .ofPattern("HH:mm:ss")
      .format(LocalTime.now())
  }.";
```

## JEP 431: Sequenced Collections (순서 있는 컬렉션)

JDK 21은 새로운 컬렉션 인터페이스 모음인 **Sequenced Collections(순서 있는 컬렉션)** 를 도입했습니다. 이 컬렉션들은 순회 순서(encounter order)가 확정되어 있으며, 컬렉션의 처음과 끝 요소에 접근하는 메서드와 역방향 뷰를 얻는 메서드를 제공합니다.

Sequenced Collections에는 다음 세 가지 인터페이스가 포함됩니다.

- [`SequencedCollection`](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/SequencedCollection.html)
- [`SequencedSet`](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/SequencedSet.html)
- [`SequencedMap`](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/SequencedMap.html)

`SequencedCollection` 인터페이스는 `Collection` 인터페이스를 상속하며, 컬렉션 양쪽 끝의 요소에 접근하거나 추가·삭제하는 메서드와 컬렉션의 역방향 뷰를 얻는 메서드를 제공합니다.

```java
interface SequencedCollection<E> extends Collection<E> {

  // New Method

  SequencedCollection<E> reversed();

  // Promoted methods from Deque<E>

  void addFirst(E);
  void addLast(E);

  E getFirst();
  E getLast();

  E removeFirst();
  E removeLast();
}
```

`List`와 `Deque` 인터페이스가 `SequencedCollection` 인터페이스를 상속합니다.

여기서는 `ArrayList`를 예로 들어 실제 사용 모습을 보여 드리겠습니다.

```java
ArrayList<Integer> arrayList = new ArrayList<>();

arrayList.add(1);   // List contains: [1]

arrayList.addFirst(0);  // List contains: [0, 1]
arrayList.addLast(2);   // List contains: [0, 1, 2]

Integer firstElement = arrayList.getFirst();  // 0
Integer lastElement = arrayList.getLast();  // 2

List<Integer> reversed = arrayList.reversed();
System.out.println(reversed); // Prints [2, 1, 0]
```

`SequencedSet` 인터페이스는 `SequencedCollection` 인터페이스를 직접 상속하고 `reversed()` 메서드를 오버라이드합니다.

```java
interface SequencedSet<E> extends SequencedCollection<E>, Set<E> {

    SequencedSet<E> reversed();
}
```

`SortedSet` 인터페이스가 `SequencedSet` 인터페이스를 상속하고, `LinkedHashSet`이 `SequencedSet` 인터페이스를 구현합니다.

여기서는 `LinkedHashSet`을 예로 들어 실제 사용 모습을 보여 드리겠습니다.

```java
LinkedHashSet<Integer> linkedHashSet = new LinkedHashSet<>(List.of(1, 2, 3));

Integer firstElement = linkedHashSet.getFirst();   // 1
Integer lastElement = linkedHashSet.getLast();    // 3

linkedHashSet.addFirst(0);  //List contains: [0, 1, 2, 3]
linkedHashSet.addLast(4);   //List contains: [0, 1, 2, 3, 4]

System.out.println(linkedHashSet.reversed());   //Prints [4, 3, 2, 1, 0]
```

`SequencedMap` 인터페이스는 `Map` 인터페이스를 상속하며, 컬렉션 양쪽 끝의 키-값 쌍에 접근하거나 추가·삭제하는 메서드, key를 담은 `SequencedSet`, value를 담은 `SequencedCollection`, entry(키-값 쌍)를 담은 `SequencedSet`을 얻는 메서드, 그리고 컬렉션의 역방향 뷰를 얻는 메서드를 제공합니다.

```java
interface SequencedMap<K,V> extends Map<K,V> {

  // New Methods

  SequencedMap<K,V> reversed();

  SequencedSet<K> sequencedKeySet();
  SequencedCollection<V> sequencedValues();
  SequencedSet<Entry<K,V>> sequencedEntrySet();

  V putFirst(K, V);
  V putLast(K, V);


  // Promoted Methods from NavigableMap<K, V>

  Entry<K, V> firstEntry();
  Entry<K, V> lastEntry();

  Entry<K, V> pollFirstEntry();
  Entry<K, V> pollLastEntry();
}
```

`SortedMap` 인터페이스가 `SequencedMap` 인터페이스를 상속하고, `LinkedHashMap`이 `SequencedMap` 인터페이스를 구현합니다.

여기서는 `LinkedHashMap`을 예로 들어 실제 사용 모습을 보여 드리겠습니다.

```java
LinkedHashMap<Integer, String> map = new LinkedHashMap<>();

map.put(1, "One");
map.put(2, "Two");
map.put(3, "Three");

map.firstEntry();   //1=One
map.lastEntry();    //3=Three

System.out.println(map);  //{1=One, 2=Two, 3=Three}

Map.Entry<Integer, String> first = map.pollFirstEntry();   //1=One
Map.Entry<Integer, String> last = map.pollLastEntry();    //3=Three

System.out.println(map);  //{2=Two}

map.putFirst(1, "One");     //{1=One, 2=Two}
map.putLast(3, "Three");    //{1=One, 2=Two, 3=Three}

System.out.println(map);  //{1=One, 2=Two, 3=Three}
System.out.println(map.reversed());   //{3=Three, 2=Two, 1=One}
```

## JEP 439: Generational ZGC (세대별 ZGC)

JDK 21에서는 ZGC의 기능을 확장하여 세대별 GC 기능을 추가했습니다. 다만 기본값은 꺼져 있으며 설정으로 켜야 합니다.

```bash
# JDK 21에서 세대별 ZGC 활성화
java -XX:+UseZGC -XX:+ZGenerational ...
```

이후 버전에서 이 두 단계의 진화가 완료되었습니다. JDK 23은 [JEP 474](https://openjdk.org/jeps/474)를 통해 세대별 모드를 ZGC의 기본 모드로 만들었고, JDK 24는 [JEP 490](https://openjdk.org/jeps/490)을 통해 비세대별 모드를 제거했습니다. 따라서 JDK 23 및 이후 버전에서는 `-XX:+UseZGC`만 사용하면 세대별 ZGC가 활성화되며 `-XX:+ZGenerational`을 더 추가할 필요가 없습니다. 이것이 JVM이 기본으로 ZGC를 선택한다는 뜻은 아닙니다. JDK 21, 22에서는 여전히 위 명령어로 세대별 모드를 명시적으로 켜야 합니다.

세대별 ZGC는 ZGC의 낮은 정지 시간 목표를 유지하면서, 주로 젊은 객체를 더 자주 회수하여 할당 정지 위험을 낮추고, 필요한 힙 메모리를 줄이고, 처리량을 높입니다.

## JEP 440: Record Patterns (레코드 패턴)

레코드 패턴은 Java 19에서 [JEP 405](https://openjdk.org/jeps/405)로 제안되어 첫 번째 프리뷰를 했습니다. JDK 20에서는 [JEP 432](https://openjdk.org/jeps/432)로 제안된 두 번째 프리뷰였습니다. 마침내 레코드 패턴은 JDK 21에서 정식 기능이 되었습니다.

[Java 20 새로운 기능 개요](java--new-features--java20.md)에서 레코드 패턴을 이미 자세히 소개했으므로 여기서는 반복하지 않습니다.

## JEP 441: Pattern Matching for switch (switch 패턴 매칭)

Java의 switch 표현식과 문을 강화하여 case 레이블에서 패턴을 사용할 수 있게 합니다. 패턴이 일치하면 해당 case 레이블에 대응하는 코드를 실행합니다.

아래 코드에서 switch 표현식은 타입 패턴으로 매칭합니다.

```java
static String formatterPatternSwitch(Object obj) {
    return switch (obj) {
        case Integer i -> String.format("int %d", i);
        case Long l    -> String.format("long %d", l);
        case Double d  -> String.format("double %f", d);
        case String s  -> String.format("String %s", s);
        default        -> obj.toString();
    };
}
```

## JEP 442: Foreign Function & Memory API (외부 함수 및 메모리 API, 세 번째 프리뷰)

Java 프로그램은 이 API를 통해 Java 런타임 외부의 코드 및 데이터와 상호 운용할 수 있습니다. 외부 함수(즉 JVM 밖의 코드)를 효율적으로 호출하고 외부 메모리(즉 JVM이 관리하지 않는 메모리)에 안전하게 접근함으로써, 이 API는 JNI처럼 위험하고 취약하지 않으면서 Java 프로그램이 네이티브 라이브러리를 호출하고 네이티브 데이터를 처리할 수 있게 합니다.

외부 함수 및 메모리 API는 Java 17에서 [JEP 412](https://openjdk.java.net/jeps/412)로 제안되어 첫 번째 인큐베이션을 했습니다. Java 18에서는 [JEP 419](https://openjdk.org/jeps/419)로 제안된 두 번째 인큐베이션을 했고, Java 19에서는 [JEP 424](https://openjdk.org/jeps/424)로 제안된 첫 번째 프리뷰를 했습니다. JDK 20에서는 [JEP 434](https://openjdk.org/jeps/434)로 제안된 두 번째 프리뷰를, JDK 21에서는 [JEP 442](https://openjdk.org/jeps/442)로 제안된 세 번째 프리뷰를 했습니다.

[Java 19 새로운 기능 개요](java--new-features--java19.md)에서 외부 함수 및 메모리 API를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.

## JEP 443: Unnamed Patterns and Variables (이름 없는 패턴과 변수, 프리뷰)

이름 없는 패턴과 변수를 사용하면 밑줄 `_`로 이름 없는 변수와 패턴 매칭 시 사용하지 않는 컴포넌트를 나타낼 수 있으며, 코드의 가독성과 유지보수성을 높이는 것이 목적입니다.

이름 없는 변수의 대표적인 사용 상황은 `try-with-resources` 문, `catch` 절의 예외 변수, `for` 루프입니다. 변수를 사용할 필요가 없을 때 밑줄 `_`로 대체하면 사용하지 않는 변수임을 분명히 표시할 수 있습니다.

```java
try (var _ = ScopedContext.acquire()) {
  // No use of acquired resource
}
try { ... }
catch (Exception _) { ... }
catch (Throwable _) { ... }

for (int i = 0, _ = runOnce(); i < arr.length; i++) {
  ...
}
```

이름 없는 패턴은 무조건 일치하는 패턴이며 어떤 값도 바인딩하지 않습니다. 이름 없는 패턴 변수는 타입 패턴에 나타납니다.

```java
if (r instanceof ColoredPoint(_, Color c)) { ... c ... }

switch (b) {
    case Box(RedBall _), Box(BlueBall _) -> processBox(b);
    case Box(GreenBall _)                -> stopProcessing();
    case Box(_)                          -> pickAnotherBox();
}
```

## JEP 444: Virtual Threads (가상 스레드)

가상 스레드는 중량급 업데이트이므로 반드시 주목해야 합니다!

가상 스레드는 Java 19에서 [JEP 425](https://openjdk.org/jeps/425)로 제안되어 첫 번째 프리뷰를 했습니다. JDK 20에서는 두 번째 프리뷰였습니다. 마침내 가상 스레드는 JDK 21에서 정식 기능이 되었습니다.

[Java 20 새로운 기능 개요](java--new-features--java20.md)에서 가상 스레드를 이미 자세히 소개했으므로 여기서는 반복하지 않습니다.

## JEP 445: Unnamed Classes and Instance Main Methods (이름 없는 클래스와 인스턴스 main 메서드, 프리뷰)

이 기능은 주로 `main` 메서드의 선언을 단순화합니다. Java 초보자에게 이 `main` 메서드 선언은 너무 많은 Java 문법 개념을 한꺼번에 도입하여 빠르게 익히는 데 불리합니다.

이 기능을 사용하기 전의 `main` 메서드 정의:

```java
public class HelloWorld {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}
```

이 새 기능을 사용한 후의 `main` 메서드 정의:

```java
class HelloWorld {
    void main() {
        System.out.println("Hello, World!");
    }
}
```

더 간소화한 형태(이름 없는 클래스는 클래스 이름을 정의하지 않아도 됩니다):

```java
void main() {
   System.out.println("Hello, World!");
}
```

## 참고

- Java 21 String Templates: <https://howtodoinjava.com/java/java-string-templates/>
- Java 21 Sequenced Collections: <https://howtodoinjava.com/java/sequenced-collections/>
