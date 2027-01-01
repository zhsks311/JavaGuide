---
title: Java 26 새로운 기능 개요
description: JDK 26의 주요 새 기능과 프리뷰 변경 사항을 살펴보며, HTTP/3, GC 성능 최적화, AOT 캐시, 언어/플랫폼 개선에 주목합니다.
category: Java
tag:
  - Java새로운기능
head:
  - - meta
    - name: keywords
      content: Java 26,JDK26,HTTP/3,G1 GC,AOT 캐시,지연 상수,구조적 동시성,벡터 API,패턴 매칭
---

JDK 26은 2026년 3월 17일에 출시되었으며, non-LTS(장기 지원이 아닌) 버전입니다. 직전 장기 지원 버전은 **JDK 25**이고, 다음 장기 지원 버전은 **JDK 29**가 될 것으로 예상됩니다.

JDK 26에는 총 10개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 517: HTTP/3 for the HTTP Client API (HTTP Client API에 HTTP/3 지원 도입)](https://openjdk.org/jeps/517)
- [JEP 522: G1 GC: Improve Throughput by Reducing Synchronization (G1 GC 처리량 최적화)](https://openjdk.org/jeps/522)
- [JEP 516: Ahead-of-Time Object Caching with Any GC (모든 GC에서 사용할 수 있는 AOT 객체 캐시)](https://openjdk.org/jeps/516)
- [JEP 500: Prepare to Make Final Mean Final (final을 진정한 불변으로 만들기 위한 준비)](https://openjdk.org/jeps/500)
- [JEP 526: Lazy Constants (지연 상수, 두 번째 프리뷰)](https://openjdk.org/jeps/526)
- [JEP 525: Structured Concurrency (구조적 동시성, 여섯 번째 프리뷰)](https://openjdk.org/jeps/525)
- [JEP 530: Primitive Types in Patterns, instanceof, and switch (패턴 매칭의 원시 타입 지원, 네 번째 프리뷰)](https://openjdk.org/jeps/530)
- [JEP 524: PEM Encodings of Cryptographic Objects (암호화 객체의 PEM 인코딩, 두 번째 프리뷰)](https://openjdk.org/jeps/524)
- [JEP 529: Vector API (벡터 API, 열한 번째 인큐베이션)](https://openjdk.org/jeps/529)
- [JEP 504: Remove the Applet API (Applet API 제거)](https://openjdk.org/jeps/504)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에 포함된 새로운 기능 수와 출시 시점을 보여줍니다.

![](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

## JEP 517: HTTP Client API에 HTTP/3 지원 도입

JDK 26은 `java.net.http.HttpClient` API에 **HTTP/3** 지원을 정식으로 추가했습니다. 오랫동안 기다려 온 중요한 업데이트입니다.

**HTTP/3의 장점**:

- **QUIC 프로토콜 기반**: HTTP/2는 TCP 프로토콜 위에서 구현되지만, HTTP/3는 신뢰할 수 있는 전송을 위해 QUIC(Quick UDP Internet Connections) 프로토콜을 새로 사용하며, TLS/SSL에 필적하는 보안성과 낮은 연결 및 전송 지연을 제공합니다. QUIC는 UDP의 업그레이드 버전으로 볼 수 있으며, UDP 위에 암호화, 재전송 등 많은 기능을 추가했습니다.
- **헤드 오브 라인 블로킹 제거**: HTTP/2는 여러 요청이 하나의 TCP 연결을 다중화하여 사용하므로, 패킷 손실이 한 번 발생하면 모든 HTTP 요청이 막힙니다. QUIC 프로토콜의 특성 덕분에 HTTP/3는 헤드 오브 라인 블로킹(Head-of-Line blocking, 약칭 HOL blocking) 문제를 어느 정도 해결합니다. 하나의 연결에 서로 다른 여러 데이터 스트림을 만들고, 어떤 스트림에서 패킷 손실이 발생해도 다른 스트림은 영향을 받지 않습니다.
- **더 빠른 연결 수립**: HTTP/2는 전형적인 TCP 3-way handshake 과정을 거쳐야 합니다(보안이 적용된 HTTPS 연결은 TLS 핸드셰이크도 필요하므로 총 약 3 RTT가 필요합니다). QUIC 프로토콜의 특성(TLS 1.3을 사용하며, TLS 1.3은 1 RTT 핸드셰이크뿐 아니라 0 RTT 핸드셰이크도 지원합니다) 덕분에 연결 수립에는 0-RTT 또는 1-RTT만 필요합니다. 이는 QUIC가 최선의 경우 추가 왕복 시간 없이 새 연결을 수립할 수 있다는 뜻입니다.
- **더 나은 모바일 환경**: HTTP/3는 QUIC 연결 마이그레이션을 지원합니다. QUIC는 엔드포인트가 선택한 가변 길이 연결 ID로 연결을 식별하고 라우팅하며, 연결 ID는 연결 도중에 교체할 수도 있습니다. 경로 검증 등을 거친 뒤에는 네트워크 주소가 바뀌어도(예: Wi-Fi에서 모바일 데이터로 전환) 기존 TCP의 4-tuple이 바뀔 때처럼 연결 전체를 다시 수립할 필요가 없습니다.

자세한 내용은 이 글을 참고하세요: [컴퓨터 네트워크 단골 면접 질문 정리(상)](../../cs-basics/network/other-network-questions.md)(네트워크 계층 모델, 주요 네트워크 프로토콜 정리, HTTP, WebSocket, DNS 등) (중국어 글)

**사용 방법**:

JDK 26에서 `HttpClient`의 기본 프로토콜은 여전히 HTTP/2입니다. HTTP/3를 사용하려면 `HttpClient` 또는 개별 `HttpRequest`에 `HTTP_3`를 명시적으로 지정해야 합니다.

```java
HttpClient client = HttpClient.newBuilder()
    .version(HttpClient.Version.HTTP_3)
    .build();

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://example.com"))
    .build();

// HTTP/3를 우선 시도하며, 서버가 지원하지 않으면 기본적으로 HTTP/2 또는 HTTP/1.1로 폴백
HttpResponse<String> response = client.send(request,
    HttpResponse.BodyHandlers.ofString());

System.out.println(response.body());
```

HTTP/3 사용을 명확하게 지정하려면 `version()` 메서드로 설정할 수 있습니다.

```java
// 모든 요청이 기본적으로 HTTP/3를 우선 사용
HttpClient client = HttpClient.newBuilder()
    .version(HttpClient.Version.HTTP_3)  // HTTP/3를 명시적으로 지정
    .build();

// 개별 HttpRequest 객체의 선호 프로토콜 버전을 설정
HttpRequest request = HttpRequest.newBuilder(URI.create("https://javaguide.cn/"))
                         .version(HttpClient.Version.HTTP_3)
                         .GET().build();
```

## JEP 522: G1 GC 처리량 최적화

**JDK 9부터 G1 가비지 컬렉터가 기본 가비지 컬렉터가 되었습니다.** G1은 지연 시간과 처리량 사이에서 균형을 찾습니다. 그러나 이 균형이 때때로 애플리케이션 성능에 영향을 줍니다. 처리량 중심의 Parallel GC와 비교하면, G1은 GC 중단 시간을 줄이기 위해 애플리케이션과 더 많이 동시에 작업합니다. 하지만 이는 애플리케이션 스레드가 GC 스레드와 CPU를 공유하고 서로 조율해야 한다는 뜻이며, 이런 동기화가 처리량을 떨어뜨리고 지연을 늘립니다.

JEP 522는 **이중 카드 테이블(Card Table)** 메커니즘을 도입합니다.

1. **첫 번째 카드 테이블**: 애플리케이션 스레드의 쓰기 배리어가 이 카드 테이블을 갱신할 때 **어떤 동기화도 필요 없으므로**, 쓰기 배리어 코드가 더 단순하고 빨라집니다.
2. **두 번째 카드 테이블**: 옵티마이저 스레드가 처음에는 비어 있는 이 카드 테이블을 백그라운드에서 병렬로 처리합니다.

G1은 첫 번째 카드 테이블을 스캔하는 데 걸리는 시간이 중단 시간 목표를 초과할 수 있다고 판단하면 두 카드 테이블을 원자적으로 교환합니다. 애플리케이션 스레드는 비어 있는, 원래 두 번째였던 테이블을 계속 갱신하고, 옵티마이저 스레드는 가득 찬, 원래 첫 번째였던 테이블을 추가 동기화 없이 처리합니다.

**성능 향상 효과**:

- **객체 참조 필드를 자주 수정하는** 애플리케이션에서는 처리량이 **5-15%** 향상됩니다.
- 참조 필드를 자주 수정하지 않는 애플리케이션에서도 쓰기 배리어가 단순해진 덕분에(x64에서 약 50개 명령어에서 12개로 감소) 처리량이 최대 **5%** 향상됩니다.
- GC 중단 시간도 **소폭 감소**합니다.

**메모리 오버헤드**:

두 번째 카드 테이블은 첫 번째와 용량이 같으며, 각 카드 테이블은 Java 힙 용량의 0.2%가 필요합니다. 즉 힙 1GB당 약 2MB의 네이티브 메모리를 추가로 사용합니다.

## JEP 516: 모든 GC에서 사용할 수 있는 AOT 객체 캐시

**Project Leyden**의 중요한 이정표로, AOT(Ahead-of-Time) 객체 캐시를 **어떤 가비지 컬렉터와도** 함께 사용할 수 있게 됩니다.

이전에 JDK 24에서 도입된 AOT 클래스 데이터 공유(JEP 483)는 G1 가비지 컬렉터만 지원했고, ZGC 같은 다른 GC와는 함께 사용할 수 없었습니다. AOT 캐시에 저장되는 객체 참조가 물리 메모리 주소를 사용하는데, GC마다 메모리 레이아웃과 객체 이동 전략이 다르기 때문입니다.

JEP 516은 객체 참조의 저장 방식을 **물리 메모리 주소**에서 **논리 인덱스**로 바꿉니다.

- GC에 독립적인 스트리밍 형식으로 캐시를 저장합니다.
- 캐시는 런타임에 어떤 GC로든 로드하고 해석할 수 있습니다.
- JVM이 로드할 때 논리 인덱스를 실제 메모리 주소로 변환합니다.

**성능 이점**:

- **시작 시간 최적화**: Java 애플리케이션의 콜드 스타트 시간을 크게 줄입니다.
- **ZGC 지원**: 저지연 ZGC도 이제 AOT 캐시가 가져다주는 시작 속도 향상을 누릴 수 있습니다.
- **클라우드 네이티브 친화적**: 마이크로서비스나 서버리스 함수처럼 시작 시간에 민감한 시나리오에서 특히 가치가 큽니다.

## JEP 500: final을 진정한 불변으로 만들기 위한 준비

이 기능은 Java의 무결성 우선(integrity by default) 원칙으로 가는 길을 닦아, `final` 필드를 진정한 불변으로 만들 준비를 합니다.

JDK 5부터는 직렬화 같은 시나리오를 지원하기 위해, 리플렉션 API가 **딥 리플렉션**을 통해 일부 `final` 필드를 수정할 수 있도록 허용해 왔습니다.

```java
import java.lang.reflect.Field;

class Example {
    private final String name;

    Example(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }
}

// 리플렉션으로 final 필드를 수정
Example example = new Example("Original");
Field field = Example.class.getDeclaredField("name");
field.setAccessible(true);
field.set(example, "Modified");  // JDK 26에서는 기본적으로 성공하지만, 허용되지 않는 final 필드 수정 경고가 함께 출력됨
System.out.println(example.getName());  // "Modified" 출력
```

이 기능은 일부 프레임워크(직렬화 라이브러리, 의존성 주입 프레임워크, 테스트 도구 등)에서 사용되지만, `final`의 불변성 보장을 깨뜨리고 컴파일러 최적화도 방해합니다.

JDK 26에서는 딥 리플렉션으로 `final` 필드를 수정하면 JVM이 **경고를 출력**합니다. 이는 향후 버전에서 이런 작업을 기본적으로 금지하기 위한 준비입니다.

`final` 필드를 수정해야 하는 경우를 위해, JDK 26은 명시적인 선택(opt-in) 메커니즘을 제공하여 개발자가 전환 기간 동안에는 이 기능을 계속 사용할 수 있게 하면서 향후의 엄격한 모드에 대비할 수 있게 합니다.

## JEP 526: 지연 상수(두 번째 프리뷰)

이 기능은 JDK 25에서 [JEP 502: Stable Values(프리뷰)](https://openjdk.org/jeps/502)로 처음 프리뷰되었고, JDK 26의 JEP 526에서 API 이름을 Lazy Constants로 바꾸어 두 번째 프리뷰를 진행합니다.

기존의 `static final` 필드는 보통 클래스가 초기화될 때 함께 초기화되며, 이로 인해 다음과 같은 문제가 생깁니다.

- 시작 시간이 늘어납니다.
- 그 상수가 한 번도 사용되지 않으면 메모리가 낭비됩니다.
- 복잡한 지연 초기화 패턴(더블 체크 락킹, Holder 클래스 패턴 등)이 필요합니다.

JEP 526은 불변 데이터를 담는 객체인 `LazyConstant<T>`를 도입합니다. JVM은 이를 진정한 상수로 취급하여 `final` 필드를 선언했을 때와 같은 성능을 냅니다.

```java
// 기존 방식: 클래스 초기화 시 즉시 초기화
static final ExpensiveObject TRADITIONAL = new ExpensiveObject();

// 새로운 방식: 처음 접근할 때 초기화
static final LazyConstant<ExpensiveObject> LAZY =
    LazyConstant.of(() -> new ExpensiveObject());

// 사용할 때
ExpensiveObject obj = LAZY.get();  // 이때 초기화됨
```

**장점**:

- **필요할 때 초기화**: 처음 접근할 때만 초기화하므로 시작 성능이 향상됩니다.
- **스레드 안전**: 스레드 안전성이 내장되어 있어 수동 동기화가 필요 없습니다.
- **JVM 최적화**: JVM이 지연 상수를 `final` 필드처럼 최적화할 수 있습니다.
- **코드 단순화**: 더블 체크 락킹 같은 복잡한 지연 초기화 패턴이 필요 없어집니다.

## JEP 525: 구조적 동시성(여섯 번째 프리뷰)

JDK 19에서 구조적 동시성이 인큐베이터 API 형태로 도입되었습니다. JDK 26에서는 이 API가 여섯 번째 프리뷰 단계에 있으며, 멀티스레드 프로그래밍을 단순화하는 것이 목적이고 `java.util.concurrent`를 대체하려는 것은 아닙니다.

구조적 동시성은 서로 다른 스레드에서 실행되는 여러 작업을 하나의 작업 단위로 취급하여 오류 처리를 단순화하고 신뢰성을 높이며 관측 가능성(observability)을 강화합니다. 즉, 구조적 동시성은 단일 스레드 코드가 가지는 가독성, 유지보수성, 관측 가능성을 그대로 유지합니다.

`StructuredTaskScope`는 관련된 하위 작업을 하나의 스코프에 묶고, 각 하위 작업을 자신의 스레드에서 실행합니다. 기본 정책에서는 모든 하위 작업이 성공하면 `join()`이 정상적으로 반환됩니다. 하위 작업 중 하나라도 실패하면 스코프는 아직 끝나지 않은 하위 작업의 취소를 요청합니다.

`StructuredTaskScope`의 기본 사용법은 다음과 같습니다.

```java
    try (var scope = StructuredTaskScope.open()) {
        // fork 메서드로 스레드를 파생시켜 하위 작업을 실행
        Subtask<Integer> subtask1 = scope.fork(task1);
        Subtask<String> subtask2 = scope.fork(task2);
        // 모든 하위 작업이 성공하거나, 어느 하위 작업이든 실패할 때까지 대기
        scope.join();
        // join이 정상적으로 반환된 뒤 결과를 읽음
        ... process results ...
    } // close
```

A가 실패했을 때 B가 아직 실행 중이라고 가정해 봅시다. 부모 스레드는 언제 `try` 문 전체를 벗어날 수 있을까요?

![기본 정책에서 A가 실패하면 B에 대한 인터럽트 요청이 발생하고, join은 먼저 예외를 던질 수 있지만 close는 여전히 B의 스레드가 끝나기를 기다립니다](./images/java26/structured-scope-cancellation.svg)

기본 정책에서 `join()`은 B가 종료되기 전에 `StructuredTaskScope.FailedException`을 던질 수 있습니다. 하지만 코드 블록을 벗어날 때 자동으로 호출되는 `close()`는 여전히 B의 스레드가 끝나기를 기다려야 합니다. B가 인터럽트에 제때 반응하지 않으면 이 단계에서 오래 대기할 수도 있습니다.

구조적 동시성은 가상 스레드와 매우 잘 어울립니다. 가상 스레드는 JDK가 구현한 경량 스레드로, 많은 가상 스레드가 하나의 운영체제 스레드를 공유하므로 매우 많은 수의 가상 스레드를 만들 수 있습니다.

**Java 26의 새로운 변경 사항**:

- **Joiner 강화**: `Joiner` 인터페이스에 `onTimeout()` 메서드가 추가되어, 타임아웃이 발생했을 때 특정 결과를 반환할 수 있습니다.
- **반환 타입 최적화**: `allSuccessfulOrThrow()`가 이제 이전의 하위 작업 스트림 대신 결과 리스트(`List`)를 직접 반환합니다.
- **API 단순화**: `anySuccessfulResultOrThrow()`를 `anySuccessfulOrThrow()`로 단순하게 이름을 바꿨습니다.

## JEP 530: 패턴 매칭의 원시 타입 지원(네 번째 프리뷰)

이 기능은 [JEP 455](https://openjdk.org/jeps/455 "JEP 455")(JDK 23)에서 처음 프리뷰가 제안되었습니다.

패턴 매칭은 `switch`와 `instanceof` 문에서 모든 원시 데이터 타입(`int`, `double`, `boolean` 등)을 처리할 수 있습니다.

```java
static void test(Object obj) {
    if (obj instanceof int i) {
        System.out.println("int 타입입니다: " + i);
    }
}
```

JDK 26에서는 이 기능이 한층 강화되었습니다.

- 원시 타입과 관련된 여러 제한을 없애, 패턴 매칭, `instanceof`, `switch`가 더 일관되고 표현력이 풍부해졌습니다.
- 무조건적 정확성(unconditional exactness)의 정의를 강화했습니다.
- `switch` 구문에서 더 엄격한 지배(dominance) 검사를 적용하여, 컴파일러가 더 다양한 코딩 오류를 식별하고 줄일 수 있게 했습니다.

이렇게 하면 객체 타입을 다룰 때처럼 원시 타입에 대해서도 더 안전하고 간결하게 타입 매칭과 변환을 할 수 있어, Java의 보일러플레이트 코드가 한층 줄어듭니다.

## JEP 524: 암호화 객체의 PEM 인코딩(두 번째 프리뷰)

이 기능은 [JEP 518](https://openjdk.org/jeps/518)(JDK 25)에서 처음 프리뷰가 제안되었습니다.

PEM(Privacy-Enhanced Mail)은 인증서, 개인 키, 공개 키 같은 암호화 객체를 저장하고 전송하는 데 널리 쓰이는 텍스트 형식입니다. JEP 524는 암호화 객체를 PEM 형식으로 인코딩하고, PEM 형식에서 다시 암호화 객체로 디코딩하는 새로운 API를 제공합니다.

```java
// 키를 PEM 형식으로 인코딩
KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
kpg.initialize(2048);
KeyPair keyPair = kpg.generateKeyPair();

// PEM으로 인코딩
String pemEncoded = PEMEncoder.of().encodeToString(keyPair.getPrivate());

// PEM에서 디코딩
PrivateKey decodedKey = PEMDecoder.of().decode(pemEncoded, PrivateKey.class);
```

이 API는 오류 위험을 줄이고 컴플라이언스 요구 사항을 단순화하며, 기업, 클라우드, 규제 요구 사항에 맞춘 암호화 설정과 통합을 간소화하여 보안 Java 애플리케이션의 이식성과 상호 운용성을 높입니다.

## JEP 529: Vector API(벡터 API, 열한 번째 인큐베이션)

벡터 연산은 벡터에 대한 일련의 연산으로 구성됩니다. 벡터 API는 벡터 연산을 표현하는 데 사용되며, 이 연산은 런타임에 지원되는 CPU 아키텍처에서 최적의 벡터 명령어로 안정적으로 컴파일되어 동등한 스칼라 연산보다 뛰어난 성능을 냅니다.

벡터 API의 목표는 사용자에게 간결하고 사용하기 쉬우며 플랫폼에 독립적인 방식으로 폭넓은 벡터 연산을 표현할 수 있는 수단을 제공하는 것입니다.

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

아직 인큐베이션 중이지만, 열한 번째 반복에 이르렀다는 사실만으로도 그 중요성을 충분히 보여 줍니다. 이를 통해 Java는 과학 계산, 머신러닝, AI 추론, 빅데이터 처리 같은 성능에 민감한 분야에서 C++ 같은 네이티브 언어에 근접하거나 견줄 만한 성능의 코드를 작성할 수 있습니다.

## JEP 504: Applet API 제거

Applet API는 JDK 9에서 deprecated로 표시되었고, JDK 17에서 제거 예정(for removal)으로 표시되었습니다. JDK 26에서 마침내 Applet API가 **완전히 제거**되었습니다. 속이 시원한 소식입니다!

이는 다음을 의미합니다.

- `java.applet.Applet` 클래스와 관련 클래스가 삭제되었습니다.
- JDK의 설치 크기와 소스 코드 크기가 줄어듭니다.
- 애플리케이션의 성능, 안정성, 보안이 향상됩니다.

Applet 기술은 이미 오래전에 구식이 되었고, 현대 웹 개발은 완전히 다른 기술 스택으로 넘어갔습니다. 이 레거시 API를 제거하는 것은 Java 플랫폼 현대화를 위해 필요한 단계입니다.

## 정리

JDK 26은 non-LTS 버전이지만 주목할 만한 중요한 기능이 몇 가지 포함되어 있습니다.

| 분류     | 기능                                                         |
| -------- | ------------------------------------------------------------ |
| **네트워크** | HTTP/3 지원                                              |
| **성능** | G1 GC 처리량 최적화, 모든 GC에서 사용할 수 있는 AOT 캐시     |
| **언어** | 패턴 매칭의 원시 타입 지원(네 번째 프리뷰), 지연 상수(두 번째 프리뷰) |
| **동시성** | 구조적 동시성(여섯 번째 프리뷰), 벡터 API(열한 번째 인큐베이션) |
| **보안** | final을 진정한 불변으로 만들기, PEM 인코딩 지원              |
| **정리** | Applet API 제거                                              |

Oracle은 2026년 9월까지 업데이트를 제공하며, 그 이후에는 Oracle JDK 27로 대체됩니다.
