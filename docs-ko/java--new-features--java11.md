---
title: Java 11 새로운 기능 개요 (중요)
description: JDK 11의 변경 사항을 정리하고, 새로운 HTTP 클라이언트와 문자열 강화 등 실용적인 기능을 살펴봅니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 11,JDK11,LTS,HTTP 클라이언트,문자열 API,제거된 기능
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java11.md

Java 11은 2018년 9월 25일에 정식 출시되었으며, 매우 중요한 버전입니다. Java 11은 Java 8 이후 첫 번째 장기 지원(Long-Term-Support) 버전입니다. Oracle의 현재 지원 로드맵에 따르면 Java 11의 Extended Support는 2032년 1월까지 이어집니다.

아래 그림은 Oracle이 공식적으로 제공한 Oracle JDK 지원 타임라인입니다.

![Oracle이 공식적으로 제공한 Oracle JDK 지원 타임라인](https://oss.javaguide.cn/github/javaguide/java/new-features/4c1611fad59449edbbd6e233690e9fa7.png)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

이 글에서는 그중 비교적 중요한 새로운 기능을 골라 자세히 소개합니다.

- [JEP 321: HTTP Client (Standard)](https://openjdk.org/jeps/321)
- [JEP 323: Local-Variable Syntax for Lambda Parameters](https://openjdk.org/jeps/323)
- [JEP 330: Launch Single-File Source-Code Programs](https://openjdk.org/jeps/330)
- [JEP 333: ZGC: A Scalable Low-Latency Garbage Collector (Experimental)](https://openjdk.org/jeps/333)

## JEP 321: HTTP Client (HTTP 클라이언트, 표준 버전)

Java 11은 Java 9에서 도입되어 Java 10에서 업데이트된 HTTP Client API를 표준화했습니다. 앞선 두 버전에서 인큐베이팅되는 동안 HTTP Client는 거의 완전히 다시 작성되었고, 이제 비동기 논블로킹을 완전히 지원합니다.

또한 Java 11에서 HTTP Client의 패키지 이름이 `jdk.incubator.http`에서 `java.net.http`로 바뀌었으며, 이 API는 `CompletableFuture`를 통해 논블로킹 요청 및 응답 시맨틱을 제공합니다. 사용법도 간단합니다.

```java
var request = HttpRequest.newBuilder()
    .uri(URI.create("https://javastack.cn"))
    .GET()
    .build();
var client = HttpClient.newHttpClient();

// 동기
HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());

// 비동기
client.sendAsync(request, HttpResponse.BodyHandlers.ofString())
    .thenApply(HttpResponse::body)
    .thenAccept(System.out::println);
```

## JEP 333: ZGC (확장 가능한 저지연 가비지 컬렉터, 실험적)

**ZGC는 Z Garbage Collector의 약자**로, 확장 가능하고 지연 시간이 낮은 가비지 컬렉터입니다.

ZGC는 주로 다음 목표를 만족하도록 설계되었습니다.

- GC 정지 시간이 10ms를 넘지 않음
- 수백 MB의 작은 힙부터 수 TB의 큰 힙까지 모두 처리 가능
- 애플리케이션 처리량 저하가 15%를 넘지 않음 (G1 회수 알고리즘과 비교)
- 이를 기반으로 새로운 GC 기능을 도입하고 colored 포인터와 Load barriers 최적화를 활용할 토대를 마련하기 쉬움
- 현재는 Linux/x64 플랫폼만 지원

ZGC는 현재 **실험 단계**이며 Linux/x64 플랫폼만 지원합니다. 참고로 ZGC는 Java 15에서 정식 기능이 되었고, Java 21에서 세대별 ZGC(Generational ZGC)가 도입되었습니다.

CMS의 ParNew, G1과 비슷하게 ZGC도 마크-복사 알고리즘을 사용하지만, ZGC는 이 알고리즘을 크게 개선했습니다.

ZGC에서는 Stop The World가 발생하는 경우가 훨씬 적습니다.

자세한 내용은 [《차세대 가비지 컬렉터 ZGC의 탐구와 실천》(중국어 글)](https://tech.meituan.com/2020/08/06/new-zgc-practice-in-meituan.html)을 참고하세요.

## JEP 323: Local-Variable Syntax for Lambda Parameters (Lambda 파라미터의 지역 변수 문법)

Java 10부터 지역 변수 타입 추론이라는 핵심 기능이 도입되었습니다. 타입 추론을 사용하면 지역 변수의 타입으로 실제 타입 대신 키워드 var를 쓸 수 있고, 컴파일러가 변수에 할당된 값으로 타입을 추론합니다.

Java 10에서 var 키워드에는 몇 가지 제한이 있었습니다.

- 지역 변수에만 사용할 수 있음
- 선언할 때 반드시 초기화해야 함
- 메서드 파라미터로 사용할 수 없음
- Lambda 표현식에서 사용할 수 없음

Java 11부터는 개발자가 Lambda 표현식에서 파라미터를 선언할 때 var를 사용할 수 있습니다.

```java
// 아래 두 가지는 동일합니다
Consumer<String> consumer = (var i) -> System.out.println(i);
Consumer<String> consumer = (String i) -> System.out.println(i);
```

## JEP 330: Launch Single-File Source-Code Programs (단일 파일 소스 코드 프로그램 실행)

이는 단일 파일로 된 Java 소스 코드를 바로 실행할 수 있다는 뜻입니다. 이 기능을 사용하면 Java 인터프리터로 Java 소스 코드를 직접 실행할 수 있습니다. 소스 코드는 메모리에서 컴파일된 뒤 인터프리터가 실행하므로 디스크에 `.class` 파일을 생성할 필요가 없습니다. 유일한 제약은 관련된 모든 클래스가 같은 Java 파일 안에 정의되어 있어야 한다는 점입니다.

Java 초보자나 간단한 프로그램을 시험해 보려는 사람에게 특히 유용하며, jshell과 함께 사용할 수 있어 Java로 스크립트 프로그램을 작성하는 능력을 어느 정도 높여 줍니다.

## API 강화

모든 API 변경이 JEP(Java Enhancement Proposal)를 통해 발표되는 것은 아닙니다.

JDK 개발 프로세스에서 **JEP**는 보통 큰 변화에 사용됩니다. 예를 들어 새로운 언어 기능(`var` 등), 새로운 JVM 메커니즘(ZGC 등), 대규모 라이브러리 리팩터링이 해당합니다. `String.isBlank()`처럼 기존 클래스에 메서드 몇 개를 추가하는 작업은 보통 일반적인 라이브러리 유지보수로 간주됩니다. 이런 변경은 JDK 개발자가 **JBS (JDK Bug System)** 의 티켓(Ticket)으로 직접 제출하고 리뷰한 뒤 버전과 함께 바로 릴리스됩니다.

### String 강화

Java 11에서는 문자열을 처리하는 메서드가 여러 개 추가되었습니다.

```java
//문자열이 비어 있는지 판단
" ".isBlank();//true
//문자열 앞뒤 공백 제거
" Java ".strip();// "Java"
//문자열 앞쪽 공백 제거
" Java ".stripLeading();   // "Java "
//문자열 뒤쪽 공백 제거
" Java ".stripTrailing();  // " Java"
//문자열을 몇 번 반복할지 지정
"Java".repeat(3);             // "JavaJavaJava"
//줄 종결자로 구분된 문자열 컬렉션을 반환
"A\nB\nC".lines().count();    // 3
"A\nB\nC".lines().collect(Collectors.toList());
```

### Optional 강화

지정한 `Optional` 객체가 비어 있는지 판단하는 `isEmpty()` 메서드가 추가되었습니다.

```java
var op = Optional.empty();
System.out.println(op.isEmpty());//지정한 Optional 객체가 비어 있는지 판단
```

## 기타 새로운 기능

- **새로운 가비지 컬렉터 Epsilon**: 완전히 소극적인 GC 구현으로, 제한된 메모리 자원만 할당하며 메모리 사용량과 메모리 처리 지연 시간을 최대한 줄입니다.
- **낮은 오버헤드의 Heap Profiling**: Java 11은 오버헤드가 낮은 Java 힙 할당 샘플링 방법을 제공하여 힙에 할당된 Java 객체 정보를 얻을 수 있고, JVMTI를 통해 힙 정보에 접근할 수 있습니다.
- **TLS 1.3 프로토콜**: Java 11에는 TLS(전송 계층 보안) 1.3 규격(RFC 8446)의 구현이 포함되어 TLS 1.2를 비롯해 이전 버전에 포함되어 있던 TLS를 대체했습니다. 또한 OCSP 스테이플링 확장(RFC 6066, RFC 6961), 세션 해시 및 확장 마스터 시크릿 확장(RFC 7627) 등 다른 TLS 기능도 개선했고, 보안과 성능 면에서도 많은 향상이 있었습니다.
- **Java Flight Recorder**: Flight Recorder는 이전에는 상용 JDK의 분석 도구였지만, Java 11에서 코드가 공개 코드 저장소에 포함되어 누구나 이 기능을 사용할 수 있게 되었습니다.
- ......

## 참고

- JDK 11 Release Notes: <https://www.oracle.com/java/technologies/javase/11-relnote-issues.html>
- Java 11 – Features and Comparison: <https://www.geeksforgeeks.org/java-11-features-and-comparison/>
