---
title: "Java 17(JDK 17) 새로운 기능: 실드 클래스, switch 패턴 매칭, 난수 API"
description: Java 17(JDK 17)의 새로운 기능을 자세히 설명합니다. 실드 클래스, switch 패턴 매칭, 새 난수 API, 외부 함수 및 메모리 API, LTS 지원 주기와 업그레이드 시 주의할 변경 사항을 다룹니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 17,JDK 17,JDK17 새로운 기능,Java17 새로운 기능,LTS,실드 클래스,switch 패턴 매칭,난수 API,외부 함수 및 메모리 API,JEP
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java17.md

Java 17(JDK 17)은 2021년 9월 14일에 정식 출시되었으며, Oracle이 지정한 장기 지원(LTS) 버전입니다.

Oracle이 2026년 4월에 업데이트한 Java SE 지원 로드맵에 따르면 Oracle JDK 17의 Premier Support는 2026년 9월까지, Extended Support는 2029년 9월까지 이어집니다. JDK 배포판마다 무료 업데이트와 상용 지원 주기가 다르므로, 운영 환경에서는 실제로 사용하는 배포판을 기준으로 확인해야 합니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/4c1611fad59449edbbd6e233690e9fa7.png)

JDK 11에서 JDK 17로 업그레이드할 때는 실드 클래스, switch 패턴 매칭, 새로운 의사 난수 API, 그리고 JDK 내부 API 강한 캡슐화로 인한 호환성 변화에 특히 주의하길 권장합니다. Spring 6.x와 Spring Boot 3.x의 최소 Java 버전도 Java 17입니다.

JDK 17에는 총 14개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 356: Enhanced Pseudo-Random Number Generators (향상된 의사 난수 생성기)](https://openjdk.java.net/jeps/356)
- [JEP 398: Deprecate the Applet API for Removal (제거를 위해 Applet API를 deprecated 처리)](https://openjdk.java.net/jeps/398)
- [JEP 403: Strongly Encapsulate JDK Internals (JDK 내부 API 강한 캡슐화)](https://openjdk.org/jeps/403)
- [JEP 406: Pattern Matching for switch (Preview) (switch 패턴 매칭, 프리뷰)](https://openjdk.java.net/jeps/406)
- [JEP 407: Remove RMI Activation (RMI 활성화 메커니즘 제거)](https://openjdk.java.net/jeps/407)
- [JEP 409: Sealed Classes (실드 클래스, 정식 전환)](https://openjdk.java.net/jeps/409)
- [JEP 410: Remove the Experimental AOT and JIT Compiler (실험적 AOT 및 JIT 컴파일러 제거)](https://openjdk.java.net/jeps/410)
- [JEP 411: Deprecate the Security Manager for Removal (제거를 위해 보안 관리자를 deprecated 처리)](https://openjdk.java.net/jeps/411)
- [JEP 412: Foreign Function & Memory API (Incubator) (외부 함수 및 메모리 API, 첫 번째 인큐베이션)](https://openjdk.java.net/jeps/412)
- [JEP 414: Vector API (Second Incubator) (벡터 API, 두 번째 인큐베이션)](https://openjdk.java.net/jeps/414)

아래 그림은 JDK 8부터 JDK 16까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

관련 자료: [OpenJDK Java 17 문서](https://openjdk.java.net/projects/jdk/17/)

## JEP 356: Enhanced Pseudo-Random Number Generators (향상된 의사 난수 생성기)

JDK 17 이전에는 `Random`, `ThreadLocalRandom`, `SplittableRandom`으로 난수를 생성할 수 있었습니다. 하지만 이 3개 클래스는 각각 단점이 있고, 흔히 쓰이는 의사 난수 알고리즘도 지원하지 않았습니다.

Java 17은 의사 난수 생성기(pseudorandom number generator, PRNG, 결정적 난수 비트 생성기라고도 함)에 새로운 인터페이스 타입과 구현을 추가하여, 개발자가 애플리케이션에서 다양한 PRNG 알고리즘을 서로 바꿔 가며 쓰기 쉽게 했습니다.

> [PRNG](https://ctf-wiki.org/crypto/streamcipher/prng/intro/)는 절대적인 난수열에 가까운 숫자열을 생성하는 데 사용됩니다. 일반적으로 PRNG는 시드(seed)라고도 하는 초기값에 의존하여 그에 대응하는 의사 난수열을 생성합니다. 시드가 정해지면 PRNG가 생성하는 난수는 완전히 결정되므로, 생성된 난수열은 진짜 무작위가 아닙니다.

사용 예시:

```java
RandomGeneratorFactory<RandomGenerator> l128X256MixRandom = RandomGeneratorFactory.of("L128X256MixRandom");
// 타임스탬프를 난수 시드로 사용
RandomGenerator randomGenerator = l128X256MixRandom.create(System.currentTimeMillis());
// 난수 생성
randomGenerator.nextInt(10);
```

## JEP 398: Deprecate the Applet API for Removal (제거를 위해 Applet API를 deprecated 처리)

Applet API는 웹 브라우저에서 실행되는 Java 애플릿을 작성하기 위한 것으로, 오래전에 이미 도태되어 더 이상 사용할 이유가 없습니다.

Applet API는 Java 9에서 deprecated 처리되었지만([JEP 289](https://openjdk.java.net/jeps/289)), 삭제를 위한 것은 아니었습니다.

## JEP 403: Strongly Encapsulate JDK Internals (JDK 내부 API 강한 캡슐화)

JDK 17은 JDK 내부 API를 더욱 강하게 캡슐화합니다. 일부 오래된 프레임워크, 직렬화 라이브러리, 바이트코드 도구, Java Agent는 JDK 내부 멤버에 대한 리플렉션 접근에 의존하므로, 업그레이드 후 `InaccessibleObjectException`이 발생할 수 있습니다. 따라서 비즈니스 코드가 컴파일되는지만 검증해서는 안 됩니다.

업그레이드 전에 `jdeps --jdk-internals`로 내부 API에 대한 정적 의존성을 찾는 데 도움을 받을 수 있지만, 모든 리플렉션 접근을 찾아내지는 못하므로 애플리케이션 시작, 핵심 API, 스케줄 작업, 모니터링 프로브에 대한 런타임 검증이 여전히 필요합니다. 비호환이 발견되면 의존성을 우선 업그레이드하거나 지원되는 공개 API로 바꿔야 하며, 구체적인 절차는 [Oracle JDK 17 마이그레이션 준비 가이드](https://docs.oracle.com/en/java/javase/17/migrate/preparing-migration.html)를 참고하세요.

**JDK 17에서 `--illegal-access=permit`은 더 이상 과거의 느슨한 접근 동작을 복원하지 못합니다.** 당장 업그레이드할 수 없는 의존성은 예외 메시지에 따라 `--add-opens`로 필요한 패키지만 선택적으로 열 수 있습니다. 예를 들어 아래 파라미터는 클래스패스의 코드가 `java.base` 모듈의 `java.lang` 패키지에 깊은 리플렉션 접근을 하도록 허용합니다.

```bash
--add-opens java.base/java.lang=ALL-UNNAMED
```

이는 특정 접근 문제에 대한 호환성 조치일 뿐이며, 모든 애플리케이션에 공통으로 쓰는 시작 파라미터로 사용해서는 안 되고 JDK 업그레이드 문제를 전부 해결해 주지도 않습니다. 구체적인 범위는 [JEP 403](https://openjdk.org/jeps/403)을 참고하세요. 업그레이드하면서 ZGC로 전환할 계획도 있다면, 의존성 호환성 검증과 컬렉터 성능 비교를 분리해서 진행하길 권장하며, [ZGC 컬렉터](java--jvm--jvm-garbage-collection.md#zgc-컬렉터)를 참고하세요.

## JEP 406: Pattern Matching for switch (switch 패턴 매칭, 프리뷰)

`instanceof`와 마찬가지로 `switch`에도 곧바로 타입 매칭 자동 변환 기능이 추가되었습니다.

`instanceof` 코드 예시:

```java
// Old code
if (o instanceof String) {
    String s = (String)o;
    ... use s ...
}

// New code
if (o instanceof String s) {
    ... use s ...
}
```

`switch` 코드 예시:

```java
// Old code
static String formatter(Object o) {
    String formatted = "unknown";
    if (o instanceof Integer i) {
        formatted = String.format("int %d", i);
    } else if (o instanceof Long l) {
        formatted = String.format("long %d", l);
    } else if (o instanceof Double d) {
        formatted = String.format("double %f", d);
    } else if (o instanceof String s) {
        formatted = String.format("String %s", s);
    }
    return formatted;
}

// New code
static String formatterPatternSwitch(Object o) {
    return switch (o) {
        case Integer i -> String.format("int %d", i);
        case Long l    -> String.format("long %d", l);
        case Double d  -> String.format("double %f", d);
        case String s  -> String.format("String %s", s);
        default        -> o.toString();
    };
}

```

`null` 값 판단도 최적화되었습니다.

```java
// Old code
static void testFooBar(String s) {
    if (s == null) {
        System.out.println("oops!");
        return;
    }
    switch (s) {
        case "Foo", "Bar" -> System.out.println("Great");
        default           -> System.out.println("Ok");
    }
}

// New code
static void testFooBar(String s) {
    switch (s) {
        case null         -> System.out.println("Oops");
        case "Foo", "Bar" -> System.out.println("Great");
        default           -> System.out.println("Ok");
    }
}
```

## JEP 407: Remove RMI Activation (RMI 활성화 메커니즘 제거)

원격 메서드 호출(RMI)의 활성화 메커니즘을 삭제하고 RMI의 나머지 부분은 유지합니다. RMI 활성화 메커니즘은 구식이며 더 이상 사용되지 않습니다.

## JEP 409: Sealed Classes (실드 클래스)

실드 클래스는 [JEP 360](https://openjdk.java.net/jeps/360)에서 프리뷰로 제안되어 Java 15에 통합되었습니다. JDK 16에서는 실드 클래스가 개선되었고(더 엄격한 참조 검사와 실드 클래스의 상속 관계), [JEP 397](https://openjdk.java.net/jeps/397)에서 다시 프리뷰로 제안되었습니다.

[Java 14 & 15 새로운 기능 개요](java--new-features--java14-15.md)에서 실드 클래스를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.

## JEP 410: Remove the Experimental AOT and JIT Compiler (실험적 AOT 및 JIT 컴파일러 제거)

Java 9의 [JEP 295](https://openjdk.java.net/jeps/295)에서는 가상 머신을 시작하기 전에 Java 클래스를 네이티브 코드로 컴파일하는 실험적 AOT(Ahead-Of-Time) 컴파일러가 도입되었습니다.

Java 17에서는 실험적 AOT 및 JIT(Just-In-Time) 컴파일러를 삭제했습니다. 이 컴파일러는 도입 이후 거의 사용되지 않았고 유지보수에 필요한 노력이 컸기 때문입니다. 실험적인 Java 수준 JVM 컴파일러 인터페이스(JVMCI)는 유지하여, 개발자가 외부에서 빌드한 컴파일러 버전을 JIT 컴파일에 계속 사용할 수 있습니다.

## JEP 411: Deprecate the Security Manager for Removal (제거를 위해 보안 관리자를 deprecated 처리)

향후 버전에서 삭제하기 위해 보안 관리자를 deprecated 처리했습니다.

보안 관리자는 Java 1.0까지 거슬러 올라가며, 오랫동안 클라이언트 Java 코드를 보호하는 주된 방법이 아니었고 서버 측 코드를 보호하는 데도 거의 사용되지 않았습니다. Java를 앞으로 나아가게 하기 위해 Java 17은 보안 관리자를 deprecated 처리하여, 레거시 Applet API([JEP 398](https://openjdk.java.net/jeps/398))와 함께 제거할 수 있도록 했습니다.

## JEP 412: Foreign Function & Memory API (외부 함수 및 메모리 API, 인큐베이션)

Java 프로그램은 이 API를 통해 Java 런타임 외부의 코드 및 데이터와 상호 운용할 수 있습니다. 외부 함수(즉 JVM 밖의 코드)를 효율적으로 호출하고 외부 메모리(즉 JVM이 관리하지 않는 메모리)에 안전하게 접근함으로써, 이 API는 JNI처럼 위험하고 취약하지 않으면서 Java 프로그램이 네이티브 라이브러리를 호출하고 네이티브 데이터를 처리할 수 있게 합니다.

외부 함수 및 메모리 API는 Java 17에서 [JEP 412](https://openjdk.java.net/jeps/412)로 제안되어 첫 번째 인큐베이션을 했습니다. 두 번째 인큐베이션은 [JEP 419](https://openjdk.org/jeps/419)로 제안되어 Java 18에 통합되었고, 프리뷰는 [JEP 424](https://openjdk.org/jeps/424)로 제안되어 Java 19에 통합되었습니다.

[Java 19 새로운 기능 개요](java--new-features--java19.md)에서 외부 함수 및 메모리 API를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.

## JEP 414: Vector API (벡터 API, 두 번째 인큐베이션)

벡터(Vector) API는 [JEP 338](https://openjdk.java.net/jeps/338)에서 처음 제안되어 [인큐베이터 API](http://openjdk.java.net/jeps/11)로 Java 16에 통합되었습니다. 두 번째 인큐베이션은 [JEP 414](https://openjdk.java.net/jeps/414)로 제안되어 Java 17에, 세 번째 인큐베이션은 [JEP 417](https://openjdk.java.net/jeps/417)로 제안되어 Java 18에, 네 번째는 [JEP 426](https://openjdk.java.net/jeps/426)으로 제안되어 Java 19에 통합되었습니다.

이 인큐베이터 API는 벡터 연산을 표현하기 위한 API의 초기 버전을 제공합니다. 이 연산은 런타임에 지원되는 CPU 아키텍처의 최적 벡터 하드웨어 명령어로 안정적으로 컴파일되어, 동등한 스칼라 연산보다 뛰어난 성능을 내며 단일 명령어 다중 데이터(SIMD) 기술(대부분의 현대 CPU에서 사용할 수 있는 명령어의 한 종류)을 충분히 활용합니다. HotSpot도 자동 벡터화를 지원하지만, 변환 가능한 스칼라 연산의 집합이 제한적이고 코드 변경에 취약합니다. 이 API를 사용하면 개발자가 Java로 이식성 높은 고성능 벡터 알고리즘을 쉽게 작성할 수 있습니다.

[Java 18 새로운 기능 개요](java--new-features--java18.md)에서 벡터 API를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.
