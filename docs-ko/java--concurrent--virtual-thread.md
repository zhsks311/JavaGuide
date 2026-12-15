---
title: 가상 스레드 자주 묻는 질문 정리
description: Java 21 가상 스레드 상세 설명. Virtual Threads의 위치, 스케줄링 원리, 플랫폼 스레드와의 차이, 적용 시나리오, 생성 방법, 성능 한계, Spring Boot 연동 방법과 실무 유의사항을 정리합니다.
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: Java 가상 스레드,Virtual Threads,Project Loom,Java 21 신기능,경량 스레드,코루틴,가상 스레드 원리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/virtual-thread.md

웹 요청 하나가 들어오면 코드는 데이터베이스를 조회하고, 원격 API를 호출하고, 파일을 읽고 씁니다. 전통적인 동기 방식으로 작성하면 이 요청은 대부분의 시간을 I/O 대기로 보내면서도 플랫폼 스레드 하나를 계속 붙잡고 있습니다.

스레드 풀은 스레드 생성 비용을 줄여 주지만, 플랫폼 스레드의 수가 운영체제의 스레드 수, 메모리, 스케줄링 비용에 의해 제한된다는 사실은 바꾸지 못합니다. 동시 요청이 계속 늘어나면 스레드 풀의 스레드는 대기 중인 작업으로 가득 차고, 처리량은 금방 한계에 부딪힙니다.

가상 스레드는 바로 이 문제를 해결하기 위해 등장했습니다. 단순한 동기 블로킹 코드를 그대로 쓰면서도, I/O를 기다리는 작업이 값비싼 플랫폼 스레드를 오래 점유하지 않도록 해 줍니다.

## 가상 스레드란 무엇인가요?

가상 스레드(Virtual Thread)는 Java 21에서 정식으로 도입된 경량 스레드로, `java.lang.Thread`의 한 구현체입니다. 특정 운영체제 스레드와 1:1로 직접 묶이지 않고 JDK가 관리하고 스케줄링합니다.

플랫폼 스레드(Platform Thread)는 보통 운영체제 스레드를 얇게 감싼 것입니다. 플랫폼 스레드는 실행되는 동안 전체 생명주기에 걸쳐 운영체제 스레드 하나를 점유합니다. 가상 스레드는 다릅니다. Java 코드를 실행할 때는 어떤 플랫폼 스레드에 마운트(mount)되어야 하고, 중단 가능한 블로킹 작업을 실행하면 JDK가 이를 플랫폼 스레드에서 언마운트(unmount)하여 그 플랫폼 스레드가 다른 가상 스레드를 실행하게 할 수 있습니다.

따라서 가상 스레드의 수는 플랫폼 스레드의 수보다 훨씬 많을 수 있습니다. 공식 문서에서는 가상 메모리에 비유합니다. 운영체제가 많은 가상 주소를 한정된 물리 메모리에 매핑하듯, Java 런타임은 많은 가상 스레드를 소수의 플랫폼 스레드에 매핑합니다.

가상 스레드의 핵심 포인트는 다음과 같습니다.

- 가상 스레드도 여전히 `Thread`이며 `ThreadLocal`, 인터럽트, 예외 스택, 디버깅, JFR 관측을 지원합니다.
- 가상 스레드는 HTTP 호출, 데이터베이스 쿼리, 메시지 큐 접근, 파일 또는 네트워크 I/O처럼 블로킹 대기가 많은 작업에 적합합니다.
- 가상 스레드는 더 빠른 CPU 실행 단위가 아니므로, 순수 계산 코드를 더 빠르게 만들어 주지 않습니다.
- 가상 스레드는 매우 저렴하므로, 플랫폼 스레드처럼 풀링해서 재사용하지 말고 보통 "작업 하나당 가상 스레드 하나"로 사용해야 합니다.

## 가상 스레드와 플랫폼 스레드는 어떤 관계인가요?

Java에서 가상 스레드, 플랫폼 스레드, 운영체제 스레드의 관계는 대략 다음과 같습니다.

![가상 스레드, 플랫폼 스레드, 시스템 커널 스레드의 관계](https://oss.javaguide.cn/github/javaguide/java/new-features/virtual-threads-platform-threads-kernel-threads-relationship.png)

Windows, Linux 같은 주류 운영체제에서 HotSpot JVM의 플랫폼 스레드는 보통 1:1 스레드 모델을 사용합니다. 즉 플랫폼 스레드 하나가 운영체제 스레드 하나에 대응합니다. 가상 스레드가 도입되면서 JDK는 플랫폼 스레드 위에 스케줄링 계층을 하나 더 추가했습니다.

- 가상 스레드는 작업을 담는 주체입니다. 비즈니스 코드에서 `Thread.currentThread()`가 반환하는 것은 가상 스레드 자신입니다.
- 플랫폼 스레드는 가상 스레드의 캐리어(Carrier Thread)로, 가상 스레드 안의 Java 코드를 실제로 실행합니다.
- 운영체제는 여전히 플랫폼 스레드만 스케줄링하며 가상 스레드의 존재를 알지 못합니다.

가상 스레드가 실행을 시작하면 JDK 스케줄러가 이를 어떤 플랫폼 스레드에 마운트합니다. 블로킹 I/O, `BlockingQueue.take()`, `Future.get()`처럼 중단을 지원하는 블로킹 지점에 도달하면 가상 스레드는 언마운트될 수 있고, 해제된 플랫폼 스레드는 다른 가상 스레드를 계속 실행합니다. 블로킹 작업이 준비되면 가상 스레드가 다시 스케줄러에 제출되어 어떤 플랫폼 스레드에 마운트된 뒤 실행을 이어 갑니다.

이 마운트와 언마운트 과정은 비즈니스 코드에는 투명합니다. 우리가 작성하는 것은 여전히 평범한 동기 코드입니다.

```java
String body = httpClient.send(request, BodyHandlers.ofString()).body();
Result result = repository.query(body);
return service.handle(result);
```

이 호출들 내부에서 블로킹이 발생하면 가상 스레드는 스스로 중단될 수 있습니다. 반면 플랫폼 스레드였다면 해당 스레드는 대응하는 운영체제 스레드를 계속 점유합니다.

## Project Loom과 가상 스레드는 어떤 관계인가요?

Project Loom은 OpenJDK에서 Java 동시성 모델을 개선하는 프로젝트이며, 가상 스레드는 Loom의 가장 중요한 성과 중 하나입니다. 가상 스레드는 JDK 19, JDK 20에서 프리뷰를 거쳐 [JEP 444](https://openjdk.org/jeps/444)를 통해 JDK 21에서 정식 기능이 되었습니다.

Loom은 경량 스레드 API를 하나 추가하는 데 그치지 않습니다. JDK의 블로킹 I/O, 디버깅, JFR, 스레드 덤프 등 관련 기능도 함께 조정하여, 전통적인 thread-per-request 프로그래밍 스타일이 고동시성 I/O 시나리오에서 다시 확장 가능하도록 만들었습니다.

이 점이 가상 스레드와 일반적인 "코루틴 라이브러리"의 중요한 차이이기도 합니다. 가상 스레드는 Java 플랫폼의 스레드 모델에 편입되었습니다. 디버거, Profiler, JFR, 스레드 덤프가 모두 스레드 단위로 가상 스레드를 이해할 수 있으며, 비즈니스 호출 체인이 여러 콜백 단계로 쪼개지지 않습니다.

## 가상 스레드는 어떤 문제를 해결하나요?

많은 서버 프로그램은 본래 "요청 하나에 스레드 하나" 모델에 잘 맞습니다. 장점은 분명합니다. 코드가 순차적으로 실행되고, 예외가 호출 스택을 따라 던져지며, 디버거로 한 단계씩 따라갈 수 있고, 스레드 덤프로 요청이 어디에서 멈췄는지도 볼 수 있습니다.

문제는 플랫폼 스레드가 너무 비싸다는 점입니다.

API 하나의 평균 응답 시간이 50ms이고 시스템이 2000 QPS에 도달해야 한다고 가정해 봅시다. Little's Law로 대략 추정하면 동시에 약 100개의 요청을 처리해야 합니다. 평균 응답 시간이 500ms로 늘어나면 같은 2000 QPS에서 약 1000개의 동시 요청이 필요합니다. 요청마다 플랫폼 스레드를 하나씩 점유하면, CPU, 네트워크 대역폭, 데이터베이스 커넥션 같은 자원보다 스레드 수가 먼저 병목이 되기 쉽습니다.

비동기 프로그래밍과 Reactive 프로그래밍은 스레드를 I/O 대기에서 해방시킬 수 있지만 대가도 분명합니다. 호출 체인이 콜백, `CompletableFuture` 체인, 리액티브 파이프라인으로 쪼개지면서 예외 처리, 디버깅, 플레임 그래프, 스레드 컨텍스트가 모두 복잡해집니다.

가상 스레드는 동기 코드의 가독성을 유지하면서, 블로킹 대기 중에 플랫폼 스레드를 점유하는 비용을 낮추려는 시도입니다. 주로 향상되는 것은 처리량과 동시성 수용 능력이며, 개별 요청의 실행 속도는 아닙니다.

## 가상 스레드는 어떤 시나리오에 적합한가요?

가상 스레드는 다음과 같은 작업에 가장 적합합니다.

- 동시 작업 수가 매우 많아 보통 수천~수만 개 수준인 경우.
- 작업 시간의 대부분이 데이터베이스, Redis, HTTP/RPC, 메시지 큐, 파일 및 네트워크 읽기/쓰기 같은 I/O 대기인 경우.
- 기존 코드가 주로 동기 블로킹 모델이고, 확장성을 위해 복잡한 비동기 체인으로 바꾸고 싶지 않은 경우.
- 전통적인 호출 스택을 유지하여 디버깅, 부하 테스트 분석, 운영 환경 장애 분석을 쉽게 하고 싶은 경우.

대표적인 시나리오는 다음과 같습니다.

- Spring MVC / Servlet API에서 데이터베이스와 외부 HTTP 서비스를 호출하는 경우.
- 백그라운드 작업에서 서드파티 API를 일괄 호출하는 경우.
- 게이트웨이나 집계 서비스가 여러 다운스트림 서비스를 동시에 호출하는 경우.
- 메시지 소비 로직에 블로킹 방식의 데이터베이스 쓰기나 원격 호출이 포함된 경우.

가상 스레드는 CPU 집약적인 작업을 "빠르게" 만들어 주지 않습니다. 작업이 주로 해시 계산, 이미지 압축, 큰 배열 정렬, 복잡한 룰 엔진 실행이라면, 스레드 수가 CPU 코어 수를 넘어선 뒤에는 처리량이 보통 더 이상 늘지 않습니다. CPU 집약적인 작업은 여전히 알고리즘, 자료구조, 배치 처리, 병렬 스트림, 전용 연산 스레드 풀, 네이티브 최적화에 집중해야 합니다.

## 가상 스레드는 어떻게 생성하나요?

JDK 21에서 흔히 쓰는 생성 방법은 네 가지입니다.

### `Thread.startVirtualThread()` 사용

아주 간단한 가상 스레드를 시작할 때 적합합니다.

```java
public class VirtualThreadDemo {
  public static void main(String[] args) throws InterruptedException {
    Thread thread = Thread.startVirtualThread(() -> {
      System.out.println(Thread.currentThread());
    });

    thread.join();
  }
}
```

가상 스레드는 데몬 스레드라는 점에 주의해야 합니다. `main` 메서드가 가상 스레드의 종료를 기다리지 않으면 JVM이 그대로 종료되어, 작업이 끝까지 실행되지 못할 수 있습니다.

### `Thread.ofVirtual()` 사용

`Thread.ofVirtual()`은 `Thread.Builder.OfVirtual`을 반환하며, 스레드 이름을 지정하거나 생성 즉시 시작할지 나중에 시작할지 선택할 수 있습니다.

```java
public class VirtualThreadDemo {
  public static void main(String[] args) throws InterruptedException {
    Thread unstarted = Thread.ofVirtual()
        .name("order-query")
        .unstarted(() -> System.out.println("query order"));

    unstarted.start();
    unstarted.join();

    Thread started = Thread.ofVirtual()
        .name("payment-query")
        .start(() -> System.out.println("query payment"));

    started.join();
  }
}
```

### `ThreadFactory` 사용

스레드 이름을 일관되게 지정하고 싶거나 스레드 팩토리를 프레임워크에 넘겨 사용하고 싶다면 `ThreadFactory`로 가상 스레드를 생성할 수 있습니다.

```java
import java.util.concurrent.ThreadFactory;

public class VirtualThreadDemo {
  public static void main(String[] args) throws InterruptedException {
    ThreadFactory factory = Thread.ofVirtual()
        .name("worker-", 0)
        .factory();

    Thread thread = factory.newThread(() -> {
      System.out.println(Thread.currentThread().getName());
    });

    thread.start();
    thread.join();
  }
}
```

### `Executors.newVirtualThreadPerTaskExecutor()` 사용

실무에서 가장 흔히 쓰는 방식입니다. 제출된 작업마다 새 가상 스레드를 생성합니다.

```java
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class VirtualThreadDemo {
  public static void main(String[] args) throws Exception {
    try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
      Future<String> future = executor.submit(() -> {
        return "hello virtual thread";
      });

      System.out.println(future.get());
    }
  }
}
```

여기서 `ExecutorService`는 전통적인 의미의 스레드 풀이 아닙니다. 고정된 가상 스레드 집합을 유지하며 재사용하지 않고, 작업마다 새 가상 스레드를 만듭니다. `try-with-resources`가 끝날 때 `close()`가 호출되어 제출된 작업이 완료되기를 기다립니다.

## 가상 스레드를 풀링해야 하나요?

가상 스레드는 풀링하지 마세요.

스레드 풀의 주된 목적은 값비싼 플랫폼 스레드를 재사용하고 부수적으로 동시성을 제한하는 것입니다. 가상 스레드 자체는 희소 자원이 아니므로 풀링하는 것은 보통 의미가 없고, "작업 하나당 스레드 하나" 모델을 다시 예전 방식으로 되돌려 놓게 됩니다.

실제 목적이 특정 자원에 대한 접근 동시성을 제한하는 것이라면, 가상 스레드의 수가 아니라 자원을 제한해야 합니다. 예를 들어 오래된 시스템이 최대 20개의 동시 요청만 감당할 수 있다면 `Semaphore`로 동시성을 제어할 수 있습니다.

```java
import java.util.concurrent.Semaphore;

public class OldServiceClient {
  private static final Semaphore LIMIT = new Semaphore(20);

  public String call() throws InterruptedException {
    LIMIT.acquire();
    try {
      return doCall();
    } finally {
      LIMIT.release();
    }
  }

  private String doCall() {
    return "ok";
  }
}
```

병목이 데이터베이스 커넥션이라면 커넥션 풀 크기를 조정하고, 병목이 다운스트림 API의 Rate Limiting이라면 Rate Limiting, Circuit Breaker, 재시도 백오프를 적용해야 합니다. 가상 스레드는 대기를 저렴하게 만들어 주지만 데이터베이스 커넥션, 다운스트림 용량, CPU, 메모리를 무한하게 만들어 주지는 않습니다.

## 가상 스레드와 플랫폼 스레드 성능 비교

결론부터 말하면, 가상 스레드는 "더 빨리 달리는 스레드"가 아니라 "많이 만들 수 있고 블로킹 비용이 낮은 스레드"입니다. 보통 I/O 집약적인 서비스의 처리량을 높여 주지만, 데이터베이스 쿼리 한 번이나 HTTP 호출 한 번 자체의 소요 시간을 줄여 주지는 않습니다.

다음 예제는 1초 동안 블로킹되는 작업 10,000개를 시뮬레이션합니다.

```java
import java.time.Duration;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

public class VirtualThreadCompareDemo {
  public static void main(String[] args) {
    long start = System.currentTimeMillis();

    try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
      IntStream.range(0, 10_000).forEach(i -> {
        executor.submit(() -> {
          Thread.sleep(Duration.ofSeconds(1));
          return i;
        });
      });
    }

    System.out.println("cost: " + (System.currentTimeMillis() - start) + "ms");
  }
}
```

이것을 `Executors.newFixedThreadPool(200)`으로 바꾸면 동시에 최대 200개의 작업만 실행되므로 10,000개의 작업이 여러 배치로 나뉘어 처리됩니다. 배치당 1초로 대략 추정하면 총 소요 시간은 50초에 가깝습니다. 가상 스레드 버전에서는 10,000개 작업이 거의 동시에 대기 상태로 들어가고, 대기하는 동안 플랫폼 스레드가 해제되므로 총 소요 시간은 작업 하나의 대기 시간에 더 가깝습니다.

이 예제는 가상 스레드가 "블로킹 대기"에 유리하다는 점만 보여 줄 뿐, 엄밀한 벤치마크는 아닙니다. 실제 서비스에서는 데이터베이스 커넥션 풀, HTTP 클라이언트 커넥션 풀, 다운스트림 Rate Limiting, GC, 객체 할당, 락 경합, 컨테이너 CPU 쿼터 같은 요소를 함께 살펴봐야 합니다.

## 가상 스레드의 내부 원리는 무엇인가요?

가상 스레드의 실행 과정은 스케줄링, 마운트/언마운트, 스택 관리라는 세 가지로 나누어 볼 수 있습니다.

### 스케줄링

플랫폼 스레드는 운영체제 스케줄링에 의존합니다. 가상 스레드는 JDK 자체 스케줄러가 스케줄링하고 플랫폼 스레드가 이를 실어 실행합니다. JEP 444에 따르면 가상 스레드 스케줄러는 FIFO 모드로 동작하는 work-stealing `ForkJoinPool`이며, 병렬 스트림이 사용하는 common pool과는 다른 풀입니다.

기본적으로 스케줄러의 병렬도는 사용 가능한 프로세서 수와 관련이 있으며, 다음 시스템 프로퍼티로 조정할 수 있습니다.

- `jdk.virtualThreadScheduler.parallelism`: 스케줄러의 목표 병렬도.
- `jdk.virtualThreadScheduler.maxPoolSize`: 스케줄러가 확장할 수 있는 플랫폼 스레드 상한.

대부분의 비즈니스 시스템에서는 이 두 파라미터를 바꿀 필요가 없습니다. 스케줄러 파라미터를 조정하기보다 커넥션 풀, Rate Limiting, 락, 블로킹 지점을 먼저 점검하는 편이 보통 더 효과적입니다.

### 마운트와 언마운트

가상 스레드는 Java 코드를 실행할 때 어떤 플랫폼 스레드에 마운트됩니다. 중단을 지원하는 블로킹 작업을 만나면 가상 스레드는 현재 실행 상태를 저장하고 언마운트될 수 있으며, 플랫폼 스레드는 다른 가상 스레드를 계속 처리합니다.

JDK의 흔한 블로킹 작업들은 이미 가상 스레드에 맞게 조정되어 있습니다. 예를 들어 네트워크 I/O, `BlockingQueue`, `Future.get()` 등은 가상 스레드에서 블로킹되더라도 보통 하위 플랫폼 스레드를 오래 점유하지 않습니다.

모든 블로킹이 언마운트될 수 있는 것은 아닙니다. JDK 21에서 JDK 23까지는 가상 스레드가 `synchronized` 블록이나 메서드 안에서 블로킹되면 Pinning, 즉 캐리어 스레드에 고정되는 현상이 발생합니다. JDK 24의 [JEP 491](https://openjdk.org/jeps/491)은 이를 개선하여 가상 스레드가 `synchronized` 안에서 블로킹되어도 하위 플랫폼 스레드를 해제할 수 있게 했고, `synchronized`로 인한 대부분의 Pinning 상황을 없앴습니다. native 메서드를 호출하거나 Foreign Function & Memory API 관련 코드를 사용할 때는 남아 있는 Pinning 위험에 여전히 주의해야 합니다.

### 스택 관리

플랫폼 스레드는 보통 고정 크기의 운영체제 스레드 스택을 사용합니다. 가상 스레드의 스택은 스택 청크(stack chunk) 객체 형태로 Java 힙에 저장되며 실행 과정에서 늘어나고 줄어들 수 있습니다. 이것도 가상 스레드를 대량으로 만들 수 있는 중요한 이유 중 하나입니다.

다만 가상 스레드에 메모리 비용이 없다는 뜻은 아닙니다. 가상 스레드도 여전히 객체이며 스택 청크, 지역 변수, `ThreadLocal` 등의 메모리 오버헤드가 있습니다. 백만 개 단위의 가상 스레드가 공짜는 아니며, 백만 개 단위의 플랫폼 스레드보다 훨씬 현실적일 뿐입니다.

## Pinning이란 무엇인가요?

Pinning은 "가상 스레드가 일시적으로 캐리어 스레드에서 언마운트될 수 없는 상태"로 이해할 수 있습니다. 가상 스레드가 특정 플랫폼 스레드에 고정되면, 블로킹되는 동안 하위 운영체제 스레드까지 함께 점유하게 되어 확장성도 나빠집니다.

JDK 21에서 JDK 23까지 가장 전형적인 Pinning 시나리오는 가상 스레드가 `synchronized` 블록이나 메서드 안에서 블로킹 I/O를 실행하는 경우입니다.

```java
public synchronized String load() throws IOException {
  return remoteClient.get("/config"); // JDK 21-23에서는 여기서 블로킹될 때 캐리어 스레드가 고정될 수 있음
}
```

짧고 순수하게 메모리만 다루는 `synchronized`는 큰 문제가 없습니다. 정말 주의해야 할 것은 빈번하게 실행되는 경로에서 락을 잡은 채 느린 I/O를 실행하는 경우입니다. 예를 들어 객체 락을 잡은 상태에서 데이터베이스를 조회하거나, 원격 API를 호출하거나, 큰 파일을 읽는 경우입니다.

JDK 21에서 JDK 23을 사용한다면 다음을 고려할 수 있습니다.

- `synchronized` 내부에서 느린 I/O를 실행하지 않습니다.
- 블로킹이 잦은 락 시나리오에는 `ReentrantLock`을 사용하고 `try/finally`로 락을 해제합니다.
- JFR로 `jdk.VirtualThreadPinned` 이벤트를 관찰합니다.
- 임시로 `-Djdk.tracePinnedThreads=full`을 사용해 고정된 호출 스택을 찾습니다.

JDK 24 이상을 사용한다면 `synchronized`로 인한 주요 Pinning 문제는 JEP 491로 이미 해결되었습니다. `synchronized`와 `java.util.concurrent.locks` 중 무엇을 쓸지는 코드 의미, 유지보수성, 락 기능 자체를 기준으로 다시 판단하면 됩니다.

## 가상 스레드를 사용할 때 주의할 점은 무엇인가요?

### 가상 스레드를 CPU 속도 향상 도구로 생각하지 마세요

가상 스레드가 높여 주는 것은 대기형 작업의 동시성 수용 능력입니다. CPU 집약적인 작업은 결국 CPU 타임 슬라이스를 두고 경쟁해야 하므로, 가상 스레드를 아무리 많이 만들어도 CPU 코어 수라는 물리적 한계를 넘을 수 없습니다.

### 스레드 풀 사고방식으로 가상 스레드를 제한하지 마세요

고정된 개수의 가상 스레드 풀을 만들지 마세요. 동시성을 제한해야 한다면 `Semaphore`, 커넥션 풀, Rate Limiter, 큐 용량으로 구체적인 자원을 제한하세요.

### `ThreadLocal`에 큰 객체를 캐싱하는 것을 조심하세요

Java 21 정식 버전은 가상 스레드에서 `ThreadLocal`을 지원하도록 보장하므로 기존 코드와 프레임워크와의 호환에 유리합니다. 하지만 `ThreadLocal`로 가상 스레드마다 큰 객체를 캐싱해서는 안 됩니다.

예전에 스레드 풀에서는 `ThreadLocal<SimpleDateFormat>` 하나가 수십~수백 개의 플랫폼 스레드에만 대응했을 수 있습니다. 가상 스레드로 옮긴 뒤 작업마다 가상 스레드를 하나씩 쓰면, 같은 코드가 작업마다 캐시 객체를 하나씩 만드는 것으로 바뀌어 메모리와 할당 부담이 확대될 수 있습니다.

요청 컨텍스트, 사용자 ID, Trace ID를 전달하는 정도라면 보통 문제가 없습니다. 하지만 데이터베이스 커넥션, 큰 배열, 복잡한 formatter, 클라이언트 객체를 캐싱한다면 다시 평가해야 합니다. JDK 25는 JEP 506을 통해 Scoped Values를 정식 기능으로 만들었으며, 이는 대량의 가상 스레드 사이에서 불변 컨텍스트를 전달하는 데 더 적합합니다.

### 가상 스레드가 스레드 안전성 문제를 없애 주지는 않습니다

가상 스레드는 스레드 생성을 저렴하게 만들어 주므로, 그만큼 대량의 동시 작업을 한꺼번에 실행하기도 쉬워집니다. 스레드 풀이 작아서 드러나지 않던 데이터 경쟁이 가상 스레드로 전환한 뒤 더 쉽게 나타날 수 있습니다.

동시성 프로그래밍의 기본 규칙은 계속 지켜야 합니다. 공유되는 가변 상태는 락을 걸거나 격리해야 하고, 데이터베이스 커넥션, 세션 객체, 스레드 안전하지 않은 클라이언트를 여러 가상 스레드가 동시에 함부로 사용해서는 안 됩니다.

### 커넥션 풀과 다운스트림 용량에 주의하세요

많은 서비스가 가상 스레드로 전환한 뒤 첫 번째 병목이 더 이상 비즈니스 스레드 풀이 아니라, 데이터베이스 커넥션 풀, HTTP 커넥션 풀, Redis 커넥션 수, 다운스트림 Rate Limiting이 됩니다.

이것은 가상 스레드의 문제가 아닙니다. 가상 스레드는 더 많은 작업이 동시에 진행될 기회를 줄 뿐이며, 진짜 공유 자원은 여전히 용량에 맞게 관리해야 합니다. 부하 테스트 시에는 다음을 함께 관찰하는 것이 좋습니다.

- 애플리케이션 QPS, 응답 시간, 에러율.
- 데이터베이스 커넥션 풀의 활성 커넥션, 대기 큐, 타임아웃 횟수.
- HTTP 클라이언트 커넥션 풀과 다운스트림의 429/5xx.
- CPU, 힙 메모리, GC, 객체 할당 속도.
- JFR의 가상 스레드 이벤트와 락 경합.

### 너무 많은 비동기 모델을 섞어 쓰지 마세요

가상 스레드는 동기 블로킹 코드에 가장 적합합니다. 이미 Reactive/WebFlux/Netty로 전 구간을 비동기로 작성한 시스템이라면, 가상 스레드를 켠다고 해서 반드시 뚜렷한 이득을 얻는 것은 아닙니다.

더 골치 아픈 것은 모델을 섞는 경우입니다. 바깥은 가상 스레드인데 안쪽에서는 비동기 콜백과 스레드 풀을 다시 많이 사용하면, 장애를 분석할 때 가상 스레드, 이벤트 루프, 비즈니스 스레드 풀, 커넥션 풀의 여러 컨텍스트를 동시에 마주해야 할 수 있습니다. 전환할 때는 전체 시스템을 한 번에 바꾸기보다 먼저 동기 블로킹 구간 하나를 시범 적용하는 것이 좋습니다.

## 기존 스레드 풀에서 가상 스레드로 어떻게 마이그레이션하나요?

이미 있는 동기 블로킹 코드라면 `submit()`, `Future.get()` 같은 사용 방식은 보통 그대로 유지할 수 있습니다. 마이그레이션할 때는 기존 스레드 풀이 다른 어떤 역할을 맡고 있었는지 확인해야 합니다. 예를 들어 다운스트림 동시성 제한, 대기 작업 수 제어, 과부하 요청 거부 같은 역할입니다.

Oracle의 [가상 스레드 마이그레이션 가이드](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)는 이에 대한 방법을 제시합니다. 작업마다 가상 스레드를 하나씩 만들고, 제한된 자원에 접근할 때는 `Semaphore` 같은 도구로 동시성을 제어하는 것입니다.

### 마이그레이션 전: 플랫폼 스레드 풀로 HTTP 호출 실행

애플리케이션이 특정 다운스트림 서비스를 호출하는 전용 스레드 풀 하나를 공유하며, 플랫폼 스레드를 최대 20개 사용하고 큐에는 최대 100개의 작업을 넣을 수 있다고 가정해 봅시다. 아래에서는 작업 제출과 결과 획득만 보여 주며, import, HTTP 클라이언트 초기화, 예외 처리, 애플리케이션 종료 시의 자원 해제는 생략합니다.

```java
ExecutorService executor = new ThreadPoolExecutor(
    20, 20,
    0L, TimeUnit.MILLISECONDS,
    new ArrayBlockingQueue<>(100),
    Thread.ofPlatform().name("remote-call-", 0).factory(),
    new ThreadPoolExecutor.AbortPolicy());

Future<String> future = executor.submit(() ->
    httpClient.send(request, HttpResponse.BodyHandlers.ofString()).body());

String body = future.get(3, TimeUnit.SECONDS);
```

여기서 20개의 스레드는 동시에 실행되는 호출 수도 제한합니다. 스레드가 모두 바쁘면 새 작업은 큐에 들어가고, 큐도 가득 차면 `AbortPolicy`가 `RejectedExecutionException`을 던집니다.

이 스레드 풀을 `Executors.newVirtualThreadPerTaskExecutor()`로 그대로 바꾸면 기존의 동시성 및 대기열 제한이 사라집니다. [`Executors`의 API 문서](<https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html#newVirtualThreadPerTaskExecutor()>)에 따르면 이 Executor는 생성되는 가상 스레드의 수를 제한하지 않으며, 애플리케이션은 여전히 CPU, 메모리 등의 자원에 의해 제약받습니다.

### 마이그레이션 후: 작업마다 가상 스레드 하나, 다운스트림 동시성은 별도로 제한

아래 예제는 Java 21 정식 API를 사용하며, 동기 HTTP 호출과 `Future`를 유지하고 `Semaphore`로 로컬에서 동시에 실행되는 다운스트림 호출 수를 제한합니다. 20개의 허가, 200ms 대기 시간, 이후의 타임아웃 값은 모두 예시일 뿐이며, 실제로는 다운스트림 용량과 API 응답 시간에 맞춰 설정해야 합니다. 예제는 응답 본문을 그대로 반환하지만, 실제 비즈니스 코드에서는 HTTP 상태 코드에 따라 호출 결과를 처리해야 합니다.

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

public class RemoteServiceClient implements AutoCloseable {
  private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
  private final Semaphore limit = new Semaphore(20);
  private final HttpClient httpClient = HttpClient.newBuilder()
      .connectTimeout(Duration.ofSeconds(1))
      .build();

  public String fetch(URI uri)
      throws InterruptedException, ExecutionException, TimeoutException {
    Future<String> future = executor.submit(() -> {
      if (!limit.tryAcquire(200, TimeUnit.MILLISECONDS)) {
        throw new RejectedExecutionException("다운스트림 호출 허가 대기 시간 초과");
      }

      try {
        HttpRequest request = HttpRequest.newBuilder(uri)
            .timeout(Duration.ofSeconds(2))
            .GET()
            .build();
        return httpClient.send(request, HttpResponse.BodyHandlers.ofString()).body();
      } finally {
        limit.release();
      }
    });

    try {
      return future.get(3, TimeUnit.SECONDS);
    } catch (TimeoutException | InterruptedException e) {
      future.cancel(true);
      throw e;
    }
  }

  @Override
  public void close() {
    executor.close();
    httpClient.close();
  }
}
```

같은 다운스트림을 호출하는 코드는 이 `RemoteServiceClient` 인스턴스를 공유해야 합니다. 예를 들어 Spring의 싱글톤 Bean으로 관리하고 애플리케이션 종료 시 `close()`를 호출하는 식입니다. 요청마다 인스턴스를 만들면 각각 20개의 허가를 따로 가지게 되어 동시성을 통합적으로 제한하는 효과가 없습니다. 애플리케이션이 여러 인스턴스로 배포되어 있다면 인스턴스별 허가도 서로 독립적입니다.

허가 획득에 실패하면 작업 안의 `RejectedExecutionException`이 `ExecutionException`으로 감싸지며, 호출자는 `getCause()`로 원인을 판단할 수 있습니다. 이는 마이그레이션 전에 작업을 제출할 때 거부 예외가 직접 던져지던 것과 처리 위치가 다릅니다.

이 예제는 호출 동시성을 제한하고 허가 대기에도 타임아웃을 두었지만, 기존의 "최대 100개 작업까지 대기"라는 제한은 유지하지 않았습니다. 짧은 시간에 대량의 요청이 몰리면 허가를 기다리는 가상 스레드가 여전히 대량으로 생성될 수 있습니다. 원래 유한 큐로 메모리를 보호하던 시스템이라면, 진입 지점에서 처리 중인 요청 수를 제한하거나, 용량 상한이 있는 큐나 빠른 거부 같은 방식으로 과부하를 처리해야 합니다.

### 타임아웃과 작업 취소에서는 또 무엇을 주의해야 하나요?

[`Future.get(3, TimeUnit.SECONDS)`](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html)는 `get()`을 호출한 시점부터 대기 시간을 제한하며, 타임아웃 후에도 작업은 계속 실행 중일 수 있습니다. 예제에서는 대기가 타임아웃되거나 호출자가 인터럽트되면 `future.cancel(true)`를 호출해 작업 취소를 시도한 뒤 예외를 상위로 던집니다. 플랫폼 스레드 풀에서도 이 두 경우를 똑같이 처리해야 합니다.

여기서는 `InterruptedException`을 계속 던지면 충분합니다. 잡은 뒤 계속 던질 수 없다면 보통 `Thread.currentThread().interrupt()`로 인터럽트 플래그를 복원해, 상위 코드가 인터럽트 신호를 잃지 않도록 해야 합니다.

예제의 여러 타임아웃은 시작 시점이 서로 다릅니다. 200ms는 허가를 기다리는 데 쓰이고, 연결 타임아웃과 HTTP 요청 타임아웃은 HTTP 클라이언트가 처리하며, 3초는 전체 작업의 결과를 기다리는 데 쓰이므로 그 사이에는 허가 대기와 HTTP 호출이 포함될 수 있습니다. 이 시간들은 겹칠 수 있으므로 단순히 더할 수 없습니다. 다운스트림을 여러 번 호출하는 경우에는 요청의 남은 시간에 따라 타임아웃 예산을 나눠야 합니다.

예외도 구분해야 합니다. `get()` 대기 타임아웃은 `TimeoutException`을 직접 던집니다. 반면 [`HttpRequest.Builder.timeout()`](<https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpRequest.Builder.html#timeout(java.time.Duration)>)이 발생시키는 `HttpTimeoutException`은 작업 내부에서 발생하므로, 호출자가 받는 것은 이를 감싼 `ExecutionException`입니다. `TimeoutException`만 잡으면 HTTP 클라이언트의 요청 타임아웃은 처리되지 않습니다.

`cancel(true)`는 작업이 인터럽트에 반응하는 데 의존하므로 작업이 즉시 멈춘다고 보장하지 않습니다. JDK 기본 [`HttpClient.send()` 구현](<https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpClient.html#send(java.net.http.HttpRequest,java.net.http.HttpResponse.BodyHandler)>)은 인터럽트되면 HTTP 교환 취소를 시도하지만, 요청이 이미 서버에 전달되었을 수 있고 원격 비즈니스 로직도 계속 실행될 수 있습니다. JDBC 드라이버나 서드파티 SDK로 바꾸는 경우에는 해당 라이브러리의 타임아웃과 인터럽트 동작을 확인해야 하며, 쓰기 작업이 포함된다면 멱등성도 고려해야 합니다.

또한 [`ExecutorService.close()`](<https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html#close()>)는 제출된 작업이 끝나기를 기다립니다. 요청 하나 안에서 `try-with-resources`로 Executor를 만들어 쓰면, `get()`이 이미 타임아웃되었더라도 블록을 빠져나올 때 계속 기다릴 수 있습니다. 위 예제는 Executor를 클라이언트의 멤버로 재사용하고 애플리케이션 종료 시 한꺼번에 해제합니다. `close()` 자체에는 대기 시간 제한이 없으므로, 종료 시간에 요구사항이 있는 서비스라면 타임아웃이 있는 종료 절차를 별도로 설계해야 합니다.

## Spring Boot에서 가상 스레드는 어떻게 켜나요?

Spring Boot 3.2부터 비교적 직접적인 스위치가 제공됩니다. Java 21 이상을 사용한다면 설정에서 다음과 같이 켤 수 있습니다.

```properties
spring.threads.virtual.enabled=true
```

Spring Boot 공식 문서는 몇 가지 실무 포인트도 언급합니다.

- 가상 스레드를 켜면 전통적인 스레드 풀 크기를 설정하는 일부 프로퍼티는 기존 방식대로 적용되지 않습니다. 가상 스레드 스케줄링이 JVM 전역의 플랫폼 스레드 풀에 의존하기 때문입니다.
- 가상 스레드는 데몬 스레드입니다. 애플리케이션이 `@Scheduled` 같은 백그라운드 작업으로 JVM을 살려 두는 구조라면 `spring.main.keep-alive=true`를 설정하는 것이 좋습니다.
- Spring Boot 공식 문서는 현재 더 나은 가상 스레드 경험을 위해 Java 24 이상을 권장하며, 이는 주로 Pinning 개선과 관련이 있습니다.

간단한 설정은 다음과 같습니다.

```yaml
spring:
  threads:
    virtual:
      enabled: true
  main:
    keep-alive: true
```

켠다고 해서 모든 API가 빨라지는 것은 아닙니다. 개선될 가능성이 큰 것은 동기 블로킹 방식이고 I/O 대기가 뚜렷하며 동시성이 높은 API입니다. API의 시간이 주로 CPU, 락 경합, 느린 SQL 자체, 다운스트림 Rate Limiting에서 소모된다면 가상 스레드는 문제를 더 일찍 드러낼 뿐입니다.

## 가상 스레드 문제는 어떻게 분석하나요?

JDK에는 가상 스레드를 위한 관측 기능이 이미 상당수 추가되어 있습니다.

### `jcmd`로 스레드 덤프 내보내기

전통적인 `jstack`은 수천~수만 개의 가상 스레드를 다루기에는 적합하지 않습니다. JDK는 새로운 스레드 덤프 기능을 제공합니다.

```bash
jcmd <pid> Thread.dump_to_file -format=json thread-dump.json
```

텍스트 형식으로 내보낼 수도 있습니다.

```bash
jcmd <pid> Thread.dump_to_file -format=text thread-dump.txt
```

JSON 형식은 도구로 분석하기에 더 적합하며, 특히 가상 스레드 수가 많을 때 그렇습니다.

### JFR로 가상 스레드 이벤트 관찰

JFR에서 가상 스레드와 관련된 이벤트는 다음과 같습니다.

- `jdk.VirtualThreadStart`
- `jdk.VirtualThreadEnd`
- `jdk.VirtualThreadPinned`
- `jdk.VirtualThreadSubmitFailed`

이 중 `jdk.VirtualThreadPinned`는 Pinning을 분석할 때 매우 유용합니다. JDK 24 이후에는 `synchronized` 관련 Pinning이 대부분 해결되었지만, native/FFM 등 남은 시나리오는 여전히 JFR로 관찰할 수 있습니다.

### Pinning 스택 추적을 임시로 켜기

JDK 21에서 JDK 23까지는 다음 옵션을 임시로 사용할 수 있습니다.

```bash
-Djdk.tracePinnedThreads=full
```

가상 스레드가 블로킹되면서 고정될 때 호출 스택을 출력하므로 로컬이나 테스트 환경에서 문제를 찾는 데 적합합니다. JDK 24의 JEP 491 이후 `synchronized` 관련 주요 Pinning 시나리오는 개선되었으며, native/FFM 등 남은 경계는 JFR과 스레드 덤프를 함께 보고 판단하는 것을 권장합니다.

## 가상 스레드 관련 자주 나오는 면접 질문

### 가상 스레드와 플랫폼 스레드의 차이는 무엇인가요?

플랫폼 스레드는 보통 운영체제 스레드와 1:1로 대응하며, 생성과 컨텍스트 스위칭 비용이 높고 수에 한계가 있습니다. 가상 스레드는 JDK가 스케줄링하며, 대량의 가상 스레드를 소수의 플랫폼 스레드에 매핑할 수 있습니다. 가상 스레드가 I/O를 기다리며 블로킹되면 보통 캐리어 스레드에서 언마운트되고, 플랫폼 스레드는 다른 가상 스레드를 계속 실행합니다.

### 가상 스레드는 왜 I/O 집약적인 작업에 적합한가요?

I/O 집약적인 작업은 대부분의 시간을 외부 자원을 기다리는 데 씁니다. 플랫폼 스레드는 기다리는 동안 운영체제 스레드를 점유하지만, 가상 스레드는 기다리는 동안 스스로 중단되고 캐리어 스레드를 해제할 수 있습니다. 그래서 같은 수의 플랫폼 스레드로 더 많은 동시 작업을 감당할 수 있습니다.

### 가상 스레드는 CPU 집약적인 작업에 적합한가요?

CPU 속도를 높이는 도구로 쓰기에는 적합하지 않습니다. CPU 집약적인 작업은 실제 CPU 시간이 필요하며, 스레드 수가 코어 수를 넘으면 스케줄링 경쟁만 늘어납니다. 가상 스레드는 고동시성 대기 상황을 개선할 수는 있어도 개별 계산 작업을 더 빠르게 만들지는 않습니다.

### 가상 스레드를 풀링해야 하나요?

필요하지 않으며 권장하지도 않습니다. 가상 스레드는 저렴하므로 작업마다 생성하는 것이 맞습니다. 동시성을 제한해야 한다면 가상 스레드를 풀링하는 대신 데이터베이스 커넥션 풀, HTTP 커넥션 풀, `Semaphore`, Rate Limiter 같은 구체적인 자원을 제한하세요.

### 가상 스레드는 코루틴과 같은 건가요?

둘 다 경량 동시성이라는 발상에 속하지만, Java 가상 스레드는 `java.lang.Thread`의 구현체이며 Java의 기존 스레드 모델에 편입되어 있습니다. 비즈니스 코드에서 `async/await`를 쓸 필요도, 수동으로 yield할 필요도 없습니다. Go의 goroutine과 비교하면 가상 스레드는 Java의 기존 스레드 API, 디버깅 도구, 블로킹 코드 스타일과의 호환성을 더 강조합니다. 개발자 입장에서는 "훨씬 저렴한 스레드"에 더 가깝습니다.

### 가상 스레드를 쓰면 Reactive 프로그래밍은 더 이상 필요 없나요?

시나리오에 따라 다릅니다. 동기 블로킹 방식의 많은 서버 API는 가상 스레드로 더 나은 가독성과 충분한 처리량을 얻을 수 있으며, 스레드를 해방시키려고 복잡한 콜백 체인을 쓸 필요가 없습니다. 하지만 Reactive는 여전히 스트림 처리, 배압(Backpressure), 이벤트 기반, 롱 커넥션, 이미 전 구간이 비동기화된 시스템에 적합합니다. 가상 스레드가 모든 비동기 모델을 대체하는 만능 해법은 아닙니다.

### JDK 21에서 `synchronized`는 계속 써도 되나요?

쓸 수는 있지만 경계에 주의해야 합니다. JDK 21에서 JDK 23까지는 가상 스레드가 `synchronized` 내부에서 블로킹 작업을 실행하면 Pinning이 발생할 수 있습니다. 짧은 메모리 동기화는 문제가 크지 않지만, 빈번하게 실행되는 경로에서 `synchronized` 락을 잡은 채 느린 I/O를 실행해서는 안 됩니다. JDK 24에서 JEP 491로 개선된 뒤에는 `synchronized` 관련 Pinning이 사실상 대부분 해결되었습니다.

## 참고 자료

- [JEP 444: Virtual Threads](https://openjdk.org/jeps/444)
- [Oracle Java 21 Documentation: Virtual Threads](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)
- [Java 21 API: Executors](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html)
- [Java 21 API: Future](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html)
- [Java 21 API: ExecutorService](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html)
- [Java 21 API: HttpClient](https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpClient.html)
- [Java 21 API: HttpRequest.Builder](https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpRequest.Builder.html)
- [JEP 491: Synchronize Virtual Threads without Pinning](https://openjdk.org/jeps/491)
- [JEP 506: Scoped Values](https://openjdk.org/jeps/506)
- [Spring Boot Reference Documentation: Virtual threads](https://docs.spring.io/spring-boot/reference/features/spring-application.html#features.spring-application.virtual-threads)
- [Spring Blog: Embracing Virtual Threads](https://spring.io/blog/2022/10/11/embracing-virtual-threads/)
- [Inside Java: Managing Throughput with Virtual Threads](https://inside.java/2024/02/04/sip094/)
- [Quarkus Blog: When Quarkus meets Virtual Threads](https://quarkus.io/blog/virtual-thread-1/)
