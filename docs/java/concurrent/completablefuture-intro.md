---
title: CompletableFuture 상세 설명
description: "CompletableFuture 비동기 프로그래밍 상세 해설: CompletableFuture 핵심 API, 비동기 작업 오케스트레이션, thenCompose/thenCombine 조합, allOf/anyOf 집계, 스레드 풀 설정과 모범 사례를 전반적으로 설명합니다."
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: CompletableFuture,비동기 프로그래밍,비동기 오케스트레이션,Future,thenCompose,thenCombine,allOf,병렬 작업
---

실제 프로젝트에서는 하나의 API가 여러 종류의 데이터를 동시에 가져온 뒤 취합해서 반환해야 하는 경우가 꽤 흔합니다. 예를 들어 사용자가 주문 정보를 요청하면 사용자 정보, 상품 상세, 배송 정보, 상품 추천 등의 데이터를 동시에 가져와야 할 수 있습니다.

이를 직렬(각 작업을 순서대로 하나씩 실행)로 처리하면 API 응답 속도가 매우 느려집니다. 이 작업들은 대부분 **서로 선후 관계가 없으므로** **병렬로 실행**할 수 있습니다. 예를 들어 상품 상세를 조회하는 동안 배송 정보도 함께 조회할 수 있습니다. 여러 작업을 병렬로 실행하면 API 응답 속도를 크게 개선할 수 있습니다.

![](../../images/oss/github/javaguide/high-performance/serial-to-parallel.png)

호출 순서 관계가 있는 작업은 작업 오케스트레이션(Orchestration)을 할 수 있습니다.

![](../../images/oss/github/javaguide/high-performance/serial-to-parallel2.png)

1. 사용자 정보를 가져온 뒤에야 상품 상세와 배송 정보 API를 호출할 수 있습니다.
2. 상품 상세와 배송 정보를 성공적으로 가져온 뒤에야 상품 추천 API를 호출할 수 있습니다.

멀티스레드 비동기 작업 오케스트레이션을 쓸 만한 시나리오는 다음과 같습니다(어디까지나 예시이며, 데이터가 한 번에 반환되지 않고 API를 쪼갤 수도 있습니다).

1. 홈 페이지: 예를 들어 기술 커뮤니티의 홈 페이지는 추천 글 목록, 광고 배너, 글 랭킹, 인기 주제 등의 정보를 동시에 가져와야 할 수 있습니다.
2. 상세 페이지: 예를 들어 기술 커뮤니티의 글 상세 페이지는 작성자 정보, 글 상세, 글 댓글 등의 정보를 동시에 가져와야 할 수 있습니다.
3. 통계 모듈: 예를 들어 기술 커뮤니티의 관리자 통계 모듈은 팔로워 수 합계, 글 데이터(조회수, 댓글 수, 북마크 수) 합계 등의 정보를 동시에 가져와야 할 수 있습니다.

Java 프로그램에서는 Java 8에서 도입된 `CompletableFuture`로 여러 작업을 오케스트레이션할 수 있으며, 기능이 매우 강력합니다.

이 글은 `CompletableFuture`의 간단한 입문편으로, `CompletableFuture`에서 자주 쓰는 API를 살펴봅니다.

## Future 소개

`Future` 인터페이스는 비동기 사고방식을 대표하는 활용 사례로, 주로 시간이 오래 걸리는 작업을 실행해야 하는 시나리오에서 사용합니다. 프로그램이 오래 걸리는 작업이 끝날 때까지 제자리에서 계속 기다리는 비효율을 피할 수 있습니다. 구체적으로는 다음과 같습니다. 시간이 오래 걸리는 작업을 실행해야 할 때 이 작업을 자식 스레드에 맡겨 비동기로 실행하게 하고, 그동안 다른 일을 할 수 있습니다. 작업이 끝날 때까지 멍하니 기다릴 필요가 없습니다. 내 일을 마친 뒤 `Future`로 오래 걸리는 작업의 실행 결과를 가져옵니다. 이렇게 하면 프로그램의 실행 효율이 눈에 띄게 높아집니다.

이것이 바로 멀티스레드의 고전적인 **Future 패턴**입니다. 디자인 패턴의 하나로 볼 수 있으며, 핵심 아이디어는 비동기 호출입니다. 주로 멀티스레드 분야에서 쓰이고 Java 언어만의 개념은 아닙니다.

Java에서 `Future`는 `java.util.concurrent` 패키지에 있는 제네릭 인터페이스입니다. 대표적인 추상 메서드가 5개 있으며 크게 아래 4가지 기능으로 나뉩니다. JDK 19부터는 `resultNow()`, `exceptionNow()`, `state()` 세 가지 기본 조회 메서드가 추가되었습니다.

- 작업 취소
- 작업이 취소되었는지 확인
- 작업이 이미 완료되었는지 확인
- 작업 실행 결과 가져오기

```java
// V는 Future가 실행하는 작업의 반환 값 타입입니다
public interface Future<V> {
    // 작업 실행을 취소합니다
    // 성공적으로 취소하면 true, 아니면 false를 반환합니다
    boolean cancel(boolean mayInterruptIfRunning);
    // 작업이 취소되었는지 확인합니다
    boolean isCancelled();
    // 작업이 이미 완료되었는지 확인합니다
    boolean isDone();
    // 작업 실행 결과를 가져옵니다
    V get() throws InterruptedException, ExecutionException;
    // 지정한 시간 안에 계산 결과를 반환하지 않으면 TimeoutException 예외를 던집니다
    V get(long timeout, TimeUnit unit)
        throws InterruptedException, ExecutionException, TimeoutException;
}
```

쉽게 말하면 이렇습니다. 나에게 작업이 하나 있고, 그것을 `Future`에 맡겨 처리합니다. 작업이 실행되는 동안 나는 하고 싶은 다른 일을 할 수 있습니다. 그리고 이 기간에 작업을 취소하거나 작업의 실행 상태를 조회할 수도 있습니다. 시간이 지나면 `Future`에서 작업 실행 결과를 바로 꺼내면 됩니다.

## CompletableFuture 소개

`Future`는 실제로 사용할 때 몇 가지 한계가 있습니다. 예를 들어 비동기 작업의 오케스트레이션과 조합을 지원하지 않고, 계산 결과를 가져오는 `get()` 메서드가 블로킹 호출이라는 점입니다.

Java 8에서 도입된 `CompletableFuture` 클래스는 `Future`의 이런 단점을 해결할 수 있습니다. `CompletableFuture`는 더 쓰기 편하고 강력한 `Future` 기능을 제공하는 것 외에도, 함수형 프로그래밍과 비동기 작업의 오케스트레이션 및 조합(여러 비동기 작업을 연결해 하나의 완전한 체이닝 호출로 만들 수 있음) 같은 기능을 제공합니다.

`CompletableFuture` 클래스의 정의를 간단히 살펴보겠습니다.

```java
public class CompletableFuture<T> implements Future<T>, CompletionStage<T> {
}
```

보다시피 `CompletableFuture`는 `Future`와 `CompletionStage` 인터페이스를 동시에 구현합니다.

![](https://oss.javaguide.cn/github/javaguide/java/concurrent/completablefuture-class-diagram.jpg)

`CompletableFuture`는 더 쓰기 편하고 강력한 `Future` 기능을 제공하는 것 외에도 함수형 프로그래밍 기능도 제공합니다.

![](https://oss.javaguide.cn/javaguide/image-20210902092441434.png)

`Future` 인터페이스에는 5개의 메서드가 있습니다.

- `boolean cancel(boolean mayInterruptIfRunning)`: 작업 실행 취소를 시도합니다.
- `boolean isCancelled()`: 작업이 취소되었는지 확인합니다.
- `boolean isDone()`: 작업이 이미 완료되었는지 확인합니다.
- `get()`: 작업이 완료될 때까지 기다린 뒤 연산 결과를 가져옵니다.
- `get(long timeout, TimeUnit unit)`: 타임아웃 시간이 추가된 버전입니다.

`CompletionStage` 인터페이스는 비동기 계산의 한 단계를 나타냅니다. 많은 계산은 여러 단계로 나눌 수 있는데, 이때 이 인터페이스로 모든 단계를 조합하여 비동기 계산 파이프라인을 만들 수 있습니다.

`CompletionStage` 인터페이스에는 메서드가 꽤 많으며, `CompletableFuture`의 함수형 기능은 바로 이 인터페이스가 부여한 것입니다. 이 인터페이스의 메서드 파라미터를 보면 Java 8에서 도입된 함수형 프로그래밍을 많이 사용한다는 것을 알 수 있습니다.

![](https://oss.javaguide.cn/javaguide/image-20210902093026059.png)

메서드가 많아서 여기서 하나하나 설명할 수는 없으니, 이후 본문에서 자주 쓰는 메서드의 사용법을 대부분 소개하겠습니다.

## CompletableFuture 주요 연산

### CompletableFuture 생성하기

`CompletableFuture` 객체를 생성하는 일반적인 방법은 다음과 같습니다.

1. new 키워드를 사용합니다.
2. `CompletableFuture`가 제공하는 정적 팩토리 메서드 `runAsync()`, `supplyAsync()`를 사용합니다.

#### new 키워드

new 키워드로 `CompletableFuture` 객체를 생성하는 이 방식은 `CompletableFuture`를 `Future`처럼 사용하는 것으로 볼 수 있습니다.

저는 제 오픈소스 프로젝트 [guide-rpc-framework](https://github.com/Snailclimb/guide-rpc-framework)에서 이 방식으로 `CompletableFuture` 객체를 생성했습니다.

간단한 예제를 살펴보겠습니다.

결과 값 타입이 `RpcResponse<Object>`인 `CompletableFuture`를 생성했습니다. `resultFuture`를 비동기 연산 결과를 담는 그릇으로 생각하면 됩니다.

```java
CompletableFuture<RpcResponse<Object>> resultFuture = new CompletableFuture<>();
```

미래의 어느 시점에 최종 결과를 얻었다고 가정해 봅시다. 이때 `complete()` 메서드에 결과를 전달할 수 있으며, 이는 `resultFuture`가 완료되었음을 의미합니다.

```java
// resultFuture가 이미 완료된 경우 complete()는 false를 반환하며, 기존 결과가 그대로 유지됩니다.
resultFuture.complete(rpcResponse);
```

`isDone()` 메서드로 완료되었는지 확인할 수 있습니다.

```java
public boolean isDone() {
    return result != null;
}
```

비동기 계산의 결과를 가져오는 것도 매우 간단합니다. `get()` 메서드를 직접 호출하면 됩니다. `get()` 메서드를 호출한 스레드는 `CompletableFuture`의 연산이 완료될 때까지 블로킹됩니다.

```java
rpcResponse = resultFuture.get();
```

계산 결과를 이미 알고 있다면 정적 메서드 `completedFuture()`로 `CompletableFuture`를 생성할 수 있습니다.

```java
CompletableFuture<String> future = CompletableFuture.completedFuture("hello!");
assertEquals("hello!", future.get());
```

`completedFuture()` 메서드는 내부적으로 파라미터가 있는 new 생성자를 호출합니다. 다만 그 생성자는 외부에 공개되어 있지 않습니다.

```java
public static <U> CompletableFuture<U> completedFuture(U value) {
    return new CompletableFuture<U>((value == null) ? NIL : value);
}
```

#### 정적 팩토리 메서드

이 두 메서드로 계산 로직을 캡슐화할 수 있습니다.

```java
static <U> CompletableFuture<U> supplyAsync(Supplier<U> supplier);
// 사용자 정의 스레드 풀 사용(권장)
static <U> CompletableFuture<U> supplyAsync(Supplier<U> supplier, Executor executor);
static CompletableFuture<Void> runAsync(Runnable runnable);
// 사용자 정의 스레드 풀 사용(권장)
static CompletableFuture<Void> runAsync(Runnable runnable, Executor executor);
```

`runAsync()` 메서드가 받는 파라미터는 `Runnable`로, 반환 값을 허용하지 않는 함수형 인터페이스입니다. 비동기 연산이 필요하지만 반환 결과에는 관심이 없을 때 `runAsync()` 메서드를 사용할 수 있습니다.

```java
@FunctionalInterface
public interface Runnable {
    public abstract void run();
}
```

`supplyAsync()` 메서드가 받는 파라미터는 `Supplier<U>`로, 이 역시 함수형 인터페이스이며 `U`는 반환 결과 값의 타입입니다.

```java
@FunctionalInterface
public interface Supplier<T> {

    /**
     * Gets a result.
     *
     * @return a result
     */
    T get();
}
```

비동기 연산이 필요하고 반환 결과도 필요할 때는 `supplyAsync()` 메서드를 사용할 수 있습니다.

```java
CompletableFuture<Void> future = CompletableFuture.runAsync(() -> System.out.println("hello!"));
future.get();// "hello!"를 출력합니다
CompletableFuture<String> future2 = CompletableFuture.supplyAsync(() -> "hello!");
assertEquals("hello!", future2.get());
```

### 비동기 계산 결과 처리하기

비동기 계산의 결과를 얻은 뒤에는 그 결과를 추가로 처리할 수 있습니다. 자주 쓰는 메서드는 다음과 같습니다.

- `thenApply()`
- `thenAccept()`
- `thenRun()`
- `whenComplete()`

`thenApply()` 메서드는 `Function` 인스턴스를 받아 결과를 처리합니다.

```java
// 비동기가 아닌 콜백: 이전 단계를 완료한 스레드가 실행할 수도 있고, 이미 단계가 완료된 경우 현재 호출 스레드가 실행할 수도 있습니다
public <U> CompletableFuture<U> thenApply(
    Function<? super T,? extends U> fn) {
    return uniApplyStage(null, fn);
}

//기본 ForkJoinPool 스레드 풀 사용(권장하지 않음)
public <U> CompletableFuture<U> thenApplyAsync(
    Function<? super T,? extends U> fn) {
    return uniApplyStage(defaultExecutor(), fn);
}
// 사용자 정의 스레드 풀 사용(권장)
public <U> CompletableFuture<U> thenApplyAsync(
    Function<? super T,? extends U> fn, Executor executor) {
    return uniApplyStage(screenExecutor(executor), fn);
}
```

`thenApply()`는 새로운 단계(stage)를 반환합니다. 반환값을 저장하지 않더라도 원래 단계가 정상적으로 완료되면 콜백은 그대로 실행됩니다. 변환된 결과를 얻으려면 새 단계를 읽어야 합니다.

```java
CompletableFuture<String> future = CompletableFuture.completedFuture("hello!")
        .thenApply(s -> s + "world!");
assertEquals("hello!world!", future.get());
CompletableFuture<String> next = future.thenApply(s -> s + "nice!");
assertEquals("hello!world!", future.get());
assertEquals("hello!world!nice!", next.get());
```

**체이닝 호출**도 할 수 있습니다.

```java
CompletableFuture<String> future = CompletableFuture.completedFuture("hello!")
        .thenApply(s -> s + "world!").thenApply(s -> s + "nice!");
assertEquals("hello!world!nice!", future.get());
```

**콜백 함수에서 반환 결과를 가져올 필요가 없다면 `thenAccept()` 또는 `thenRun()`을 사용할 수 있습니다. 두 메서드의 차이는 `thenRun()`이 비동기 계산의 결과에 접근할 수 없다는 점입니다.**

`thenAccept()` 메서드의 파라미터는 `Consumer<? super T>`입니다.

```java
public CompletableFuture<Void> thenAccept(Consumer<? super T> action) {
    return uniAcceptStage(null, action);
}

public CompletableFuture<Void> thenAcceptAsync(Consumer<? super T> action) {
    return uniAcceptStage(defaultExecutor(), action);
}

public CompletableFuture<Void> thenAcceptAsync(Consumer<? super T> action,
                                               Executor executor) {
    return uniAcceptStage(screenExecutor(executor), action);
}
```

이름 그대로 `Consumer`는 소비형 인터페이스로, 입력 객체 1개를 받아 "소비"할 수 있습니다.

```java
@FunctionalInterface
public interface Consumer<T> {

    void accept(T t);

    default Consumer<T> andThen(Consumer<? super T> after) {
        Objects.requireNonNull(after);
        return (T t) -> { accept(t); after.accept(t); };
    }
}
```

`thenRun()` 메서드의 파라미터는 `Runnable`입니다.

```java
public CompletableFuture<Void> thenRun(Runnable action) {
    return uniRunStage(null, action);
}

public CompletableFuture<Void> thenRunAsync(Runnable action) {
    return uniRunStage(defaultExecutor(), action);
}

public CompletableFuture<Void> thenRunAsync(Runnable action,
                                            Executor executor) {
    return uniRunStage(screenExecutor(executor), action);
}
```

`thenAccept()`와 `thenRun()` 사용 예제는 다음과 같습니다.

```java
CompletableFuture.completedFuture("hello!")
        .thenApply(s -> s + "world!").thenApply(s -> s + "nice!").thenAccept(System.out::println);//hello!world!nice!

CompletableFuture.completedFuture("hello!")
        .thenApply(s -> s + "world!").thenApply(s -> s + "nice!").thenRun(() -> System.out.println("hello!"));//hello!
```

`whenComplete()` 메서드의 파라미터는 `BiConsumer<? super T, ? super Throwable>`입니다.

```java
public CompletableFuture<T> whenComplete(
    BiConsumer<? super T, ? super Throwable> action) {
    return uniWhenCompleteStage(null, action);
}


public CompletableFuture<T> whenCompleteAsync(
    BiConsumer<? super T, ? super Throwable> action) {
    return uniWhenCompleteStage(defaultExecutor(), action);
}
// 사용자 정의 스레드 풀 사용(권장)
public CompletableFuture<T> whenCompleteAsync(
    BiConsumer<? super T, ? super Throwable> action, Executor executor) {
    return uniWhenCompleteStage(screenExecutor(executor), action);
}
```

`Consumer`와 달리 `BiConsumer`는 입력 객체 2개를 받아 "소비"할 수 있습니다.

```java
@FunctionalInterface
public interface BiConsumer<T, U> {
    void accept(T t, U u);

    default BiConsumer<T, U> andThen(BiConsumer<? super T, ? super U> after) {
        Objects.requireNonNull(after);

        return (l, r) -> {
            accept(l, r);
            after.accept(l, r);
        };
    }
}
```

`whenComplete()` 사용 예제는 다음과 같습니다.

```java
CompletableFuture<String> future = CompletableFuture.supplyAsync(() -> "hello!")
        .whenComplete((res, ex) -> {
            // res는 반환된 결과를 나타냅니다
            // ex의 타입은 Throwable이며, 던져진 예외를 나타냅니다
            System.out.println(res);
            // 여기서는 예외가 던져지지 않았으므로 null입니다
            assertNull(ex);
        });
assertEquals("hello!", future.get());
```

### 예외 처리

작업이 정상적으로 완료되든 예외로 완료되든 `handle()`의 콜백은 항상 실행됩니다. 정상 결과도 `null`일 수 있으므로, 예외 발생 여부는 두 번째 파라미터가 `null`인지로 판단해야 합니다.

```java
public <U> CompletableFuture<U> handle(
    BiFunction<? super T, Throwable, ? extends U> fn) {
    return uniHandleStage(null, fn);
}

public <U> CompletableFuture<U> handleAsync(
    BiFunction<? super T, Throwable, ? extends U> fn) {
    return uniHandleStage(defaultExecutor(), fn);
}

public <U> CompletableFuture<U> handleAsync(
    BiFunction<? super T, Throwable, ? extends U> fn, Executor executor) {
    return uniHandleStage(screenExecutor(executor), fn);
}
```

예제 코드는 다음과 같습니다.

```java
BiFunction<String, Throwable, String> recover = (res, ex) -> ex == null ? res : "world!";

CompletableFuture<String> failed = CompletableFuture.supplyAsync(() -> {
    throw new RuntimeException("Computation error!");
});
assertEquals("world!", failed.handle(recover).get());

CompletableFuture<String> empty = CompletableFuture.completedFuture(null);
assertNull(empty.handle(recover).get());
```

`exceptionally()` 메서드로도 예외 상황을 처리할 수 있습니다.

```java
CompletableFuture<String> future
        = CompletableFuture.supplyAsync(() -> {
    if (true) {
        throw new RuntimeException("Computation error!");
    }
    return "hello!";
}).exceptionally(ex -> {
    System.out.println(ex.toString());// CompletionException
    return "world!";
});
assertEquals("world!", future.get());
```

`CompletableFuture`의 결과를 예외 자체로 만들고 싶다면 `completeExceptionally()` 메서드로 값을 지정할 수 있습니다.

```java
CompletableFuture<String> completableFuture = new CompletableFuture<>();
// ...
completableFuture.completeExceptionally(
  new RuntimeException("Calculation failed!"));
// ...
completableFuture.get(); // ExecutionException
```

### CompletableFuture 조합하기

`thenCompose()`로 두 `CompletableFuture` 객체를 순서대로 연결하여 비동기 작업 체인을 만들 수 있습니다. 앞선 작업의 반환 결과를 다음 작업의 입력 파라미터로 사용하여 의존 관계를 형성하는 것이 역할입니다.

```java
public <U> CompletableFuture<U> thenCompose(
    Function<? super T, ? extends CompletionStage<U>> fn) {
    return uniComposeStage(null, fn);
}

public <U> CompletableFuture<U> thenComposeAsync(
    Function<? super T, ? extends CompletionStage<U>> fn) {
    return uniComposeStage(defaultExecutor(), fn);
}

public <U> CompletableFuture<U> thenComposeAsync(
    Function<? super T, ? extends CompletionStage<U>> fn,
    Executor executor) {
    return uniComposeStage(screenExecutor(executor), fn);
}
```

`thenCompose()` 메서드 사용 예제는 다음과 같습니다.

```java
CompletableFuture<String> future
        = CompletableFuture.supplyAsync(() -> "hello!")
        .thenCompose(s -> CompletableFuture.supplyAsync(() -> s + "world!"));
assertEquals("hello!world!", future.get());
```

실제 개발에서 이 메서드는 매우 유용합니다. 예를 들어 task1과 task2가 모두 비동기로 실행되지만, task1이 완료된 뒤에야 task2를 시작할 수 있는 경우(task2가 task1의 실행 결과에 의존하는 경우)입니다.

`thenCompose()`와 비슷한 메서드로 `thenCombine()`이 있으며, 이 역시 두 `CompletableFuture` 객체를 조합할 수 있습니다.

```java
CompletableFuture<String> completableFuture
        = CompletableFuture.supplyAsync(() -> "hello!")
        .thenCombine(CompletableFuture.supplyAsync(
                () -> "world!"), (s1, s2) -> s1 + s2)
        .thenCompose(s -> CompletableFuture.supplyAsync(() -> s + "nice!"));
assertEquals("hello!world!nice!", completableFuture.get());
```

**그렇다면 `thenCompose()`와 `thenCombine()`은 무엇이 다를까요?**

- `thenCompose()`는 두 `CompletableFuture` 객체를 연결하고 앞선 작업의 반환 결과를 다음 작업의 파라미터로 전달하므로, 둘 사이에 선후 순서가 존재합니다.
- `thenCombine()`은 두 단계가 모두 정상적으로 완료된 뒤 두 결과를 합칩니다. 이 두 단계는 서로 독립적일 수 있지만, 병렬로 실행되는지는 생성 방식과 사용한 Executor에 달려 있으며 `thenCombine()` 자체는 작업을 시작시키지 않습니다.

`thenCompose()`와 `thenCombine()` 외에도 `CompletableFuture`를 조합하는 다른 메서드가 있어 다양한 효과를 내고 여러 비즈니스 요구를 충족할 수 있습니다.

예를 들어 task1과 task2가 모두 정상적으로 완료되는 시나리오에서는 `acceptEither()`를 사용해 task3이 둘 중 먼저 완료된 작업의 결과를 받도록 할 수 있습니다. 다만 이 메서드를 신뢰할 수 있는 "첫 번째 성공 결과" 선택기로 쓸 수는 없다는 점에 주의해야 합니다. 둘 중 한 단계라도 예외로 완료되면, 반환되는 단계의 결과는 `CompletionStage`가 정한 either 조합의 예외 규칙을 따릅니다.

```java
public CompletableFuture<Void> acceptEither(
    CompletionStage<? extends T> other, Consumer<? super T> action) {
    return orAcceptStage(null, other, action);
}

public CompletableFuture<Void> acceptEitherAsync(
    CompletionStage<? extends T> other, Consumer<? super T> action) {
    return orAcceptStage(asyncPool, other, action);
}
```

간단한 예를 들어 보겠습니다.

```java
CompletableFuture<String> task = CompletableFuture.supplyAsync(() -> {
    System.out.println("작업 1 실행 시작, 현재 시간: " + System.currentTimeMillis());
    try {
        Thread.sleep(500);
    } catch (InterruptedException e) {
        e.printStackTrace();
    }
    System.out.println("작업 1 실행 완료, 현재 시간: " + System.currentTimeMillis());
    return "task1";
});

CompletableFuture<String> task2 = CompletableFuture.supplyAsync(() -> {
    System.out.println("작업 2 실행 시작, 현재 시간: " + System.currentTimeMillis());
    try {
        Thread.sleep(1000);
    } catch (InterruptedException e) {
        e.printStackTrace();
    }
    System.out.println("작업 2 실행 완료, 현재 시간: " + System.currentTimeMillis());
    return "task2";
});

task.acceptEitherAsync(task2, (res) -> {
    System.out.println("작업 3 실행 시작, 현재 시간: " + System.currentTimeMillis());
    System.out.println("이전 작업의 결과: " + res);
});

// 비동기 작업이 충분히 완료되도록 지연 시간을 추가합니다
try {
    Thread.sleep(2000);
} catch (InterruptedException e) {
    e.printStackTrace();
}
```

출력:

```plain
작업 1 실행 시작, 현재 시간: 1695088058520
작업 2 실행 시작, 현재 시간: 1695088058521
작업 1 실행 완료, 현재 시간: 1695088059023
작업 3 실행 시작, 현재 시간: 1695088059023
이전 작업의 결과: task1
작업 2 실행 완료, 현재 시간: 1695088059523
```

두 단계가 모두 정상적으로 완료되면 `acceptEitherAsync()`는 이미 완료된 단계 중 하나의 결과(보통 먼저 완료된 쪽의 결과)를 사용해 작업 3을 비동기로 실행합니다. 하지만 한 단계가 예외로 완료되고 다른 단계가 아직 완료되지 않았거나 정상 완료된 경우, 반환되는 단계가 최종적으로 정상 완료될지 예외로 완료될지는 사양에서 보장하지 않습니다. 따라서 먼저 발생한 예외를 무시하고 다른 쪽의 성공 결과를 계속 기다리는 용도로 이 메서드에 의존해서는 안 됩니다.

### 여러 CompletableFuture가 완료되기를 기다리기

`CompletableFuture.allOf()`는 이미 존재하는 여러 작업을 하나의 새로운 `CompletableFuture<Void>`로 조합합니다. 호출해도 해당 작업을 시작시키지 않으며, 현재 스레드를 블로킹하지도 않습니다. 작업이 병렬로 실행되는지는 제출 방식과 Executor에 달려 있습니다.

`runAsync()`로 T1과 T2를 각각 제출하고, `allOf(t1, t2).thenRunAsync(...)`로 T3를 예약한다고 가정해 봅시다. T1이 먼저 실패하면 T3는 그래도 실행될까요?

![T1이 먼저 끝나도 allOf는 T2를 계속 기다리며, 둘 다 성공해야만 thenRunAsync를 통해 T3가 스케줄링된다](./images/java-concurrent-questions-03/completablefuture-allof-join.svg)

T1이 실패하면 조합 단계는 T2가 끝날 때까지 기다린 뒤 예외로 완료되며, T3는 실행되지 않습니다. T1과 T2가 모두 정상적으로 완료되어야만 T3가 스케줄링됩니다.

같은 방식으로 서로 의존하지 않는 파일 6개를 처리할 수도 있습니다. 아래 예제에서는 실제 처리 로직 대신 파일 번호를 출력합니다. 모든 작업이 성공해야만 마지막 줄이 출력됩니다.

```java
CompletableFuture<?>[] tasks = new CompletableFuture<?>[6];
for (int i = 0; i < tasks.length; i++) {
    int fileNo = i + 1;
    tasks[i] = CompletableFuture.runAsync(() ->
        System.out.println("Processing file " + fileNo)
    );
}

CompletableFuture.allOf(tasks).join();
System.out.println("all done.");
```

`allOf()` 메서드와 자주 비교되는 것이 `anyOf()` 메서드입니다.

**`allOf()`가 반환하는 단계는 모든 입력이 완료되어야 완료됩니다.** 그중 하나라도 예외로 완료되면 조합 단계도 예외로 완료됩니다.

```java
Random rand = new Random();
CompletableFuture<String> future1 = CompletableFuture.supplyAsync(() -> {
    try {
        Thread.sleep(1000 + rand.nextInt(1000));
    } catch (InterruptedException e) {
        e.printStackTrace();
    } finally {
        System.out.println("future1 done...");
    }
    return "abc";
});
CompletableFuture<String> future2 = CompletableFuture.supplyAsync(() -> {
    try {
        Thread.sleep(1000 + rand.nextInt(1000));
    } catch (InterruptedException e) {
        e.printStackTrace();
    } finally {
        System.out.println("future2 done...");
    }
    return "efg";
});
```

조합 단계가 아직 완료되지 않았다면 `join()`을 호출한 스레드는 `future1`과 `future2`가 모두 완료될 때까지 블로킹됩니다.

```java
CompletableFuture<Void> completableFuture = CompletableFuture.allOf(future1, future2);
completableFuture.join();
assertTrue(completableFuture.isDone());
System.out.println("all futures done...");
```

출력:

```plain
future1 done...
future2 done...
all futures done...
```

**`anyOf()`가 반환하는 단계는 입력 중 하나만 완료되면 완료됩니다.** 그 입력은 정상적으로 완료될 수도, 예외로 완료될 수도 있습니다.

```java
CompletableFuture<Object> f = CompletableFuture.anyOf(future1, future2);
System.out.println(f.get());
```

출력 결과는 다음과 같을 수 있습니다.

```plain
future2 done...
efg
```

다음과 같을 수도 있습니다.

```plain
future1 done...
abc
```

## CompletableFuture 사용 권장 사항

### 사용자 정의 스레드 풀 사용하기

위의 코드 예제에서는 편의상 모두 사용자 정의 스레드 풀을 선택하지 않았습니다. 실제 프로젝트에서는 이렇게 해서는 안 됩니다.

`CompletableFuture`의 기본 구현에서 `Executor`를 명시적으로 전달하지 않은 비동기 메서드는 보통 전역으로 공유되는 `ForkJoinPool.commonPool()`을 사용합니다. 하위 클래스에서 `defaultExecutor()`를 오버라이드하여 정적이 아닌 비동기 메서드의 기본 Executor를 바꿀 수도 있습니다. 즉 애플리케이션, 여러 라이브러리, 프레임워크가 모두 기본 구현을 사용하면 관련 비동기 작업들이 보통 같은 스레드 풀을 공유하게 됩니다.

`ForkJoinPool`은 효율이 매우 높지만, 대량의 작업을 동시에 제출하면 자원 경쟁과 스레드 기아(Starvation)가 발생해 시스템 성능에 영향을 줄 수 있습니다.

이런 문제를 피하려면 `CompletableFuture`에 사용자 정의 스레드 풀을 제공하는 것이 좋으며, 다음과 같은 이점이 있습니다.

- **격리성**: 작업별로 독립적인 스레드 풀을 할당하여 전역 스레드 풀의 자원 경쟁을 피합니다.
- **자원 제어**: 작업 특성에 맞춰 스레드 풀 크기와 큐 타입을 조정해 성능을 최적화합니다.
- **예외 처리**: 사용자 정의 `ThreadFactory`로 스레드의 예외 상황을 더 잘 처리할 수 있습니다.

```java
private ThreadPoolExecutor executor = new ThreadPoolExecutor(10, 10,
        0L, TimeUnit.MILLISECONDS,
        new LinkedBlockingQueue<Runnable>());

CompletableFuture.runAsync(() -> {
     //...
}, executor);
```

### get() 사용은 가능한 한 피하기

`CompletableFuture`의 `get()` 메서드는 블로킹 방식이므로 가능한 한 사용을 피하세요. 꼭 사용해야 한다면 타임아웃을 지정해야 합니다. 그렇지 않으면 메인 스레드가 계속 기다리면서 다른 작업을 실행하지 못할 수 있습니다.

```java
    CompletableFuture<String> future = CompletableFuture.supplyAsync(() -> {
        try {
            Thread.sleep(10_000);
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
        return "Hello, world!";
    });

    // 비동기 작업의 반환 값을 가져옵니다. 타임아웃은 5초로 설정합니다
    try {
        String result = future.get(5, TimeUnit.SECONDS);
        System.out.println(result);
    } catch (InterruptedException | ExecutionException | TimeoutException e) {
        // 예외를 처리합니다
        e.printStackTrace();
    }
}
```

위 코드는 `get()`을 호출할 때 `TimeoutException` 예외를 던집니다. 이렇게 하면 예외 처리 과정에서 작업 취소, 작업 재시도, 로그 기록 같은 적절한 동작을 수행할 수 있습니다.

### 예외를 올바르게 처리하기

`CompletableFuture`를 사용할 때는 반드시 올바른 방식으로 예외를 처리하여, 예외가 유실되거나 통제할 수 없는 문제가 발생하지 않도록 해야 합니다.

몇 가지 권장 사항은 다음과 같습니다.

- `whenComplete`는 단계가 정상 또는 예외로 완료될 때 콜백을 실행하므로 결과를 관찰하거나 예외를 기록하는 데 적합합니다. 기본적으로 원래 단계의 결과나 예외를 그대로 유지하며, 예외를 정상 결과로 바꾸는 용도로는 쓰지 않습니다.
- `exceptionally`는 단계가 예외로 완료될 때만 실행되며, 콜백의 반환 값으로 정상 결과를 복구합니다. 예외를 계속 전파해야 한다면 콜백에서 명시적으로 예외를 던지면 됩니다.
- `handle`은 단계가 정상 완료되든 예외로 완료되든 항상 실행되며, 결과와 예외를 바탕으로 새 결과를 만들어 냅니다.
- `CompletableFuture.allOf`는 여러 단계가 모두 완료되기를 기다릴 수 있습니다. 그중 한 단계라도 예외로 완료되면 반환된 `CompletableFuture`도 예외로 완료되지만, 각 작업의 결과나 예외를 얻으려면 여전히 각 단계를 따로 확인해야 합니다.
- ……

### 여러 비동기 작업을 적절히 조합하기

`thenCompose()`, `thenCombine()`, `acceptEither()`, `allOf()`, `anyOf()` 등의 메서드를 올바르게 사용해 여러 비동기 작업을 조합하면 실제 비즈니스 요구를 충족하고 프로그램 실행 효율을 높일 수 있습니다.

실제로는 이미 만들어진 비동기 작업 오케스트레이션 프레임워크를 활용하거나 참고할 수도 있습니다. 예를 들어 징둥(JD)의 [asyncTool](https://gitee.com/jd-platform-opensource/asyncTool)이 있습니다.

![asyncTool README 문서](../../images/oss/github/javaguide/java/concurrent/asyncTool-readme.png)

## 후기

이 글은 `CompletableFuture`의 핵심 개념과 비교적 자주 쓰는 API 몇 가지를 간단히 소개했을 뿐입니다. 더 깊이 학습하고 싶다면 책이나 블로그를 더 찾아보세요. 예를 들어 아래 글들이 꽤 좋습니다.

- [CompletableFuture 원리와 실전 - 음식 배달 판매자용 API의 비동기화 - 메이퇀 기술팀](https://tech.meituan.com/2022/05/12/principles-and-practices-of-completablefuture.html)(중국어 글): 이 글은 실제 프로젝트에서 `CompletableFuture`를 어떻게 활용하는지 자세히 소개합니다. 이 글을 참고하면 프로젝트의 비슷한 시나리오를 최적화할 수 있어 작은 강점이 될 수도 있습니다. 이런 성능 최적화 방식은 비교적 간단하면서도 효과가 좋은 편입니다!
- [RocketMQ 소스 코드를 읽으며 배우는 동시성 프로그래밍 3대 도구 - 융거 Java 실전 공유](https://mp.weixin.qq.com/s/32Ak-WFLynQfpn0Cg0N-0A)(중국어 글): 이 글은 RocketMQ가 `CompletableFuture`를 활용하는 방식을 소개합니다. 구체적으로 RocketMQ 4.7부터 `CompletableFuture`를 도입해 비동기 메시지 처리를 구현했습니다.

또한 독자 여러분은 징둥의 [asyncTool](https://gitee.com/jd-platform-opensource/asyncTool) 동시성 프레임워크도 살펴보시기 바랍니다. 내부에서 `CompletableFuture`를 많이 사용합니다.
