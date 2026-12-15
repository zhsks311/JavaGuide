---
title: Java 18 새로운 기능 개요
description: JDK 18의 업데이트와 프리뷰 기능을 개괄하고, 새 API가 가져온 개선점을 이해합니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 18,JDK18,프리뷰 기능,API 업데이트,JEP
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java18.md

Java 18은 2022년 3월 22일에 정식 출시되었으며 장기 지원 버전이 아닙니다.

JDK 18에는 총 8개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 400: UTF-8 by Default (UTF-8을 기본 문자셋으로)](https://openjdk.java.net/jeps/400)
- [JEP 408: Simple Web Server (간단한 Web 서버)](https://openjdk.java.net/jeps/408)
- [JEP 413: Code Snippets in Java API Documentation (API 문서의 코드 스니펫)](https://openjdk.java.net/jeps/413)
- [JEP 416: Reimplement Core Reflection with Method Handles (메서드 핸들로 핵심 리플렉션 재구현)](https://openjdk.java.net/jeps/416)
- [JEP 417: Vector API (Third Incubator) (벡터 API, 세 번째 인큐베이션)](https://openjdk.java.net/jeps/417)
- [JEP 418: Internet-Address Resolution SPI (인터넷 주소 해석 SPI)](https://openjdk.java.net/jeps/418)
- [JEP 419: Foreign Function & Memory API (Second Incubator) (외부 함수 및 메모리 API, 두 번째 인큐베이션)](https://openjdk.java.net/jeps/419)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

관련 자료:

- [OpenJDK Java 18 문서](https://openjdk.java.net/projects/jdk/18/)
- [IntelliJ IDEA | Java 18 기능 지원 (중국어 글)](https://mp.weixin.qq.com/s/PocFKR9z9u7-YCZHsrA5kQ)

## JEP 400: UTF-8 by Default (UTF-8을 기본 문자셋으로, 정식 전환)

JDK가 마침내 UTF-8을 기본 문자셋으로 설정했습니다.

Java 17 및 이전 버전에서는 기본 문자셋이 Java 가상 머신이 실행될 때 비로소 결정되며 운영체제, 로케일 등 여러 요인에 따라 달라지므로 잠재적인 위험이 있었습니다. 예를 들어 Mac에서 정상적으로 동작하던, 콘솔에 문자를 출력하는 Java 프로그램이 Windows에서는 문자셋을 직접 바꾸지 않으면 글자가 깨져 보일 수 있습니다.

## JEP 408: Simple Web Server (간단한 Web 서버, 정식 전환)

Java 18부터는 `jwebserver` 명령어로 간단한 정적 Web 서버를 시작할 수 있습니다.

```bash
$ jwebserver
Binding to loopback by default. For all interfaces use "-b 0.0.0.0" or "-b ::".
Serving /cwd and subdirectories on 127.0.0.1 port 8000
URL: http://127.0.0.1:8000/
```

이 서버는 CGI와 Servlet을 지원하지 않으며 정적 파일만 제공합니다.

## JEP 413: Code Snippets in Java API Documentation (API 문서의 코드 스니펫, 정식 전환)

Java 18 이전에 Javadoc에 코드 스니펫을 넣으려면 `<pre>{@code ...}</pre>`를 사용할 수 있었습니다.

```java
<pre>{@code
    lines of source code
}</pre>
```

`<pre>{@code ...}</pre>` 방식으로 생성되는 결과는 그다지 좋지 않습니다.

Java 18 이후에는 `@snippet` 태그로 이를 할 수 있습니다.

```java
/**
 * The following code shows how to use {@code Optional.isPresent}:
 * {@snippet :
 * if (v.isPresent()) {
 *     System.out.println("v: " + v.get());
 * }
 * }
 */
```

`@snippet` 방식은 생성 결과가 더 좋고 사용도 더 편리합니다.

## JEP 416: Reimplement Core Reflection with Method Handles (메서드 핸들로 핵심 리플렉션 재구현, 정식 전환)

Java 18은 `java.lang.reflect.Method`, `Constructor`의 구현 로직을 개선하여 성능을 높이고 속도를 빠르게 했습니다. 이 변경은 관련 API를 바꾸지 않으므로, 개발 중에 리플렉션 관련 코드를 수정하지 않고도 성능이 더 좋은 리플렉션을 경험할 수 있습니다.

OpenJDK 공식 사이트에서 기존 구현과 새 구현의 리플렉션 성능 벤치마크 결과를 제공했습니다.

![기존 구현과 새 구현의 리플렉션 성능 벤치마크 결과](https://oss.javaguide.cn/github/javaguide/java/new-features/JEP416Benchmark.png)

## JEP 417: Vector API (벡터 API, 세 번째 인큐베이션)

벡터(Vector) API는 [JEP 338](https://openjdk.java.net/jeps/338)에서 처음 제안되어 [인큐베이터 API](http://openjdk.java.net/jeps/11)로 Java 16에 통합되었습니다. 두 번째 인큐베이션은 [JEP 414](https://openjdk.java.net/jeps/414)로 제안되어 Java 17에, 세 번째 인큐베이션은 [JEP 417](https://openjdk.java.net/jeps/417)로 제안되어 Java 18에, 네 번째는 [JEP 426](https://openjdk.java.net/jeps/426)으로 제안되어 Java 19에 통합되었습니다.

벡터 연산은 벡터에 대한 일련의 연산으로 이루어집니다. 벡터 API는 벡터 연산을 표현하는 데 사용되며, 이 연산은 런타임에 지원되는 CPU 아키텍처의 최적 벡터 명령어로 안정적으로 컴파일되어 동등한 스칼라 연산보다 뛰어난 성능을 냅니다.

벡터 API의 목표는 사용자에게 간결하고 사용하기 쉬우며 플랫폼에 독립적인 방식으로 폭넓은 벡터 연산을 표현할 수 있게 하는 것입니다.

다음은 배열 요소에 대한 단순한 스칼라 연산입니다.

```java
void scalarComputation(float[] a, float[] b, float[] c) {
   for (int i = 0; i < a.length; i++) {
        c[i] = (a[i] * a[i] + b[i] * b[i]) * -1.0f;
   }
}
```

다음은 Vector API를 사용한 동등한 벡터 연산입니다.

```java
static final VectorSpecies<Float> SPECIES = FloatVector.SPECIES_PREFERRED;

void vectorComputation(float[] a, float[] b, float[] c) {
    int i = 0;
    int upperBound = SPECIES.loopBound(a.length);
    for (; i < upperBound; i += SPECIES.length()) {
        // FloatVector va, vb, vc;
        var va = FloatVector.fromArray(SPECIES, a, i);
        var vb = FloatVector.fromArray(SPECIES, b, i);
        var vc = va.mul(va)
                   .add(vb.mul(vb))
                   .neg();
        vc.intoArray(c, i);
    }
    for (; i < a.length; i++) {
        c[i] = (a[i] * a[i] + b[i] * b[i]) * -1.0f;
    }
}

```

JDK 18에서는 벡터 API의 성능이 더욱 최적화되었습니다.

## JEP 418: Internet-Address Resolution SPI (인터넷 주소 해석 SPI, 정식 전환)

Java 18은 주로 이름과 주소의 해석을 위한 완전히 새로운 SPI(service-provider interface)를 정의하여, `java.net.InetAddress`가 플랫폼 외부의 서드파티 리졸버를 사용할 수 있게 했습니다.

## JEP 419: Foreign Function & Memory API (외부 함수 및 메모리 API, 두 번째 인큐베이션)

Java 프로그램은 이 API를 통해 Java 런타임 외부의 코드 및 데이터와 상호 운용할 수 있습니다. 외부 함수(즉 JVM 밖의 코드)를 효율적으로 호출하고 외부 메모리(즉 JVM이 관리하지 않는 메모리)에 안전하게 접근함으로써, 이 API는 JNI처럼 위험하고 취약하지 않으면서 Java 프로그램이 네이티브 라이브러리를 호출하고 네이티브 데이터를 처리할 수 있게 합니다.

외부 함수 및 메모리 API는 Java 17에서 [JEP 412](https://openjdk.java.net/jeps/412)로 제안되어 첫 번째 인큐베이션을 했습니다. 두 번째 인큐베이션은 [JEP 419](https://openjdk.org/jeps/419)로 제안되어 Java 18에 통합되었고, 프리뷰는 [JEP 424](https://openjdk.org/jeps/424)로 제안되어 Java 19에 통합되었습니다.

[Java 19 새로운 기능 개요](java--new-features--java19.md)에서 외부 함수 및 메모리 API를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.
