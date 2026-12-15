---
title: Java IO 디자인 패턴 정리
description: "Java IO 디자인 패턴 심층 분석: BufferedInputStream에 적용된 데코레이터 패턴, InputStreamReader의 어댑터 패턴 구현, InputStream의 템플릿 메서드 패턴 설계를 자세히 살펴보며 Java IO 클래스 라이브러리의 아키텍처를 이해합니다."
category: Java
tag:
  - Java IO
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java IO 디자인 패턴,데코레이터 패턴,어댑터 패턴,템플릿 메서드 패턴,FilterInputStream,IO 스트림 설계
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/io/io-design-patterns.md

이 글에서는 IO에서 어떤 디자인 패턴의 활용 사례를 배울 수 있는지 간단히 살펴봅니다.

## 데코레이터 패턴

**데코레이터(Decorator) 패턴** 은 기존 객체를 변경하지 않고도 그 기능을 확장할 수 있게 해 줍니다.

데코레이터 패턴은 상속 대신 합성(composition)으로 원본 클래스의 기능을 확장하며, 상속 관계가 복잡한 상황(IO 영역은 각종 클래스의 상속 관계가 꽤 복잡합니다)에서 더욱 유용합니다.

바이트 스트림에서는 `FilterInputStream`(입력 스트림용)과 `FilterOutputStream`(출력 스트림용)이 데코레이터 패턴의 핵심이며, 각각 `InputStream`과 `OutputStream` 하위 클래스 객체의 기능을 강화하는 데 쓰입니다.

흔히 보는 `BufferedInputStream`(바이트 버퍼 입력 스트림), `DataInputStream` 등은 모두 `FilterInputStream`의 하위 클래스이고, `BufferedOutputStream`(바이트 버퍼 출력 스트림), `DataOutputStream` 등은 모두 `FilterOutputStream`의 하위 클래스입니다.

예를 들어 `BufferedInputStream`(바이트 버퍼 입력 스트림)을 통해 `FileInputStream`의 기능을 강화할 수 있습니다.

`BufferedInputStream`의 생성자는 다음과 같습니다.

```java
public BufferedInputStream(InputStream in) {
    this(in, DEFAULT_BUFFER_SIZE);
}

public BufferedInputStream(InputStream in, int size) {
    super(in);
    if (size <= 0) {
        throw new IllegalArgumentException("Buffer size <= 0");
    }
    buf = new byte[size];
}
```

`BufferedInputStream` 생성자의 매개변수 중 하나가 `InputStream`임을 알 수 있습니다.

`BufferedInputStream` 코드 예시:

```java
try (BufferedInputStream bis = new BufferedInputStream(new FileInputStream("input.txt"))) {
    int content;
    long skip = bis.skip(2);
    while ((content = bis.read()) != -1) {
        System.out.print((char) content);
    }
} catch (IOException e) {
    e.printStackTrace();
}
```

이쯤에서 이런 생각이 들 수 있습니다. **왜 `BufferedFileInputStream`(문자 버퍼 파일 입력 스트림) 같은 것을 직접 만들지 않을까요?**

```java
BufferedFileInputStream bfis = new BufferedFileInputStream("input.txt");
```

`InputStream`의 하위 클래스가 적다면 이렇게 해도 문제가 없습니다. 하지만 `InputStream`의 하위 클래스는 너무 많고 상속 관계도 너무 복잡합니다. 하위 클래스마다 대응하는 버퍼 입력 스트림을 따로 만들어야 한다면 너무 번거롭겠죠.

IO 스트림에 익숙하다면 `ZipInputStream`과 `ZipOutputStream`이 각각 `BufferedInputStream`과 `BufferedOutputStream`의 기능을 다시 강화할 수 있다는 것도 알 수 있습니다.

```java
BufferedInputStream bis = new BufferedInputStream(new FileInputStream(fileName));
ZipInputStream zis = new ZipInputStream(bis);

BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream(fileName));
ZipOutputStream zipOut = new ZipOutputStream(bos);
```

`ZipInputStream`과 `ZipOutputStream`은 각각 `InflaterInputStream`과 `DeflaterOutputStream`을 상속합니다.

```java
public
class InflaterInputStream extends FilterInputStream {
}

public
class DeflaterOutputStream extends FilterOutputStream {
}

```

이것이 데코레이터 패턴의 매우 중요한 특징이기도 합니다. 원본 클래스에 여러 데코레이터를 중첩해서 사용할 수 있다는 점입니다.

이를 가능하게 하려면 데코레이터 클래스가 원본 클래스와 같은 추상 클래스를 상속하거나 같은 인터페이스를 구현해야 합니다. 위에서 소개한 IO 관련 데코레이터 클래스와 원본 클래스의 공통 부모는 `InputStream`과 `OutputStream`입니다.

문자 스트림에서는 `BufferedReader`로 `Reader`(문자 입력 스트림) 하위 클래스의 기능을 강화하고, `BufferedWriter`로 `Writer`(문자 출력 스트림) 하위 클래스의 기능을 강화할 수 있습니다.

```java
BufferedWriter bw = new BufferedWriter(new OutputStreamWriter(new FileOutputStream(fileName), "UTF-8"));
```

IO 스트림에서 데코레이터 패턴이 적용된 예는 너무 많아서 일부러 외울 필요는 전혀 없습니다! 데코레이터 패턴의 핵심만 이해하면 사용하면서 어디에 데코레이터 패턴이 쓰였는지 자연스럽게 알게 됩니다.

## 어댑터 패턴

**어댑터(Adapter) 패턴** 은 서로 호환되지 않는 인터페이스를 가진 클래스들이 함께 동작하도록 조율하는 데 주로 쓰입니다. 일상에서 자주 쓰는 전원 어댑터를 떠올리면 됩니다.

어댑터 패턴에서 적응 대상이 되는 객체나 클래스를 **어댑티(Adaptee)** 라고 하고, 어댑티에 작용하는 객체나 클래스를 **어댑터(Adapter)** 라고 합니다. 어댑터는 객체 어댑터와 클래스 어댑터로 나뉩니다. 클래스 어댑터는 상속 관계로 구현하고, 객체 어댑터는 합성 관계로 구현합니다.

IO 스트림에서 문자 스트림과 바이트 스트림은 인터페이스가 서로 다른데, 이 둘이 함께 동작할 수 있는 것은 어댑터 패턴 덕분이며, 정확히는 객체 어댑터입니다. 어댑터를 통해 바이트 스트림 객체를 문자 스트림 객체로 변환할 수 있고, 그러면 바이트 스트림 객체로 문자 데이터를 직접 읽거나 쓸 수 있습니다.

`InputStreamReader`와 `OutputStreamWriter`가 바로 두 어댑터(Adapter)이며, 동시에 바이트 스트림과 문자 스트림을 잇는 다리이기도 합니다. `InputStreamReader`는 `StreamDecoder`(스트림 디코더)로 바이트를 디코딩하여 **바이트 스트림에서 문자 스트림으로의 변환을 구현** 하고, `OutputStreamWriter`는 `StreamEncoder`(스트림 인코더)로 문자를 인코딩하여 문자 스트림에서 바이트 스트림으로의 변환을 구현합니다.

`InputStream`과 `OutputStream`의 하위 클래스가 어댑티이고, `InputStreamReader`와 `OutputStreamWriter`가 어댑터입니다.

```java
// InputStreamReader는 어댑터이고, FileInputStream은 적응 대상 클래스입니다
InputStreamReader isr = new InputStreamReader(new FileInputStream(fileName), "UTF-8");
// BufferedReader가 InputStreamReader의 기능을 강화합니다 (데코레이터 패턴)
BufferedReader bufferedReader = new BufferedReader(isr);
```

`java.io.InputStreamReader` 소스 일부:

```java
public class InputStreamReader extends Reader {
    // 디코딩에 사용하는 객체
    private final StreamDecoder sd;
    public InputStreamReader(InputStream in) {
        super(in);
        try {
            // StreamDecoder 객체를 얻습니다
            sd = StreamDecoder.forInputStreamReader(in, this, (String)null);
        } catch (UnsupportedEncodingException e) {
            throw new Error(e);
        }
    }
    // StreamDecoder 객체로 실제 읽기 작업을 수행합니다
    public int read() throws IOException {
        return sd.read();
    }
}
```

`java.io.OutputStreamWriter` 소스 일부:

```java
public class OutputStreamWriter extends Writer {
    // 인코딩에 사용하는 객체
    private final StreamEncoder se;
    public OutputStreamWriter(OutputStream out) {
        super(out);
        try {
           // StreamEncoder 객체를 얻습니다
            se = StreamEncoder.forOutputStreamWriter(out, this, (String)null);
        } catch (UnsupportedEncodingException e) {
            throw new Error(e);
        }
    }
    // StreamEncoder 객체로 실제 쓰기 작업을 수행합니다
    public void write(int c) throws IOException {
        se.write(c);
    }
}
```

**어댑터 패턴과 데코레이터 패턴은 어떻게 다를까요?**

**데코레이터 패턴** 은 원본 클래스의 기능을 동적으로 강화하는 데 더 중점을 둡니다. 데코레이터 클래스는 원본 클래스와 같은 추상 클래스를 상속하거나 같은 인터페이스를 구현해야 하고, 원본 클래스에 여러 데코레이터를 중첩해서 사용하는 것도 지원합니다.

**어댑터 패턴** 은 인터페이스가 호환되지 않아 상호작용할 수 없는 클래스들이 함께 동작하도록 만드는 데 더 중점을 둡니다. 어댑터의 메서드를 호출하면 어댑터 내부에서 어댑티 클래스 또는 어댑티와 관련된 클래스의 메서드를 호출하며, 이 과정은 투명합니다. 예를 들어 `InputStreamReader`와 `OutputStreamWriter`는 각각 바이트 입력 스트림과 바이트 출력 스트림을 문자 입력 스트림과 문자 출력 스트림으로 적응시키고, 내부에서 바이트와 문자 간의 인코딩/디코딩을 처리합니다.

```java
Reader reader = new InputStreamReader(inputStream, StandardCharsets.UTF_8);
Writer writer = new OutputStreamWriter(outputStream, StandardCharsets.UTF_8);
```

어댑터와 어댑티는 같은 추상 클래스를 상속하거나 같은 인터페이스를 구현할 필요가 없습니다.

또한 `FutureTask` 클래스도 어댑터 패턴을 사용합니다. `Executors`의 내부 클래스 `RunnableAdapter`가 어댑터에 해당하며, `Runnable`을 `Callable`로 적응시키는 데 쓰입니다.

`Runnable`을 매개변수로 받는 `FutureTask`의 생성자:

```java
public FutureTask(Runnable runnable, V result) {
    // Executors 클래스의 callable 메서드를 호출합니다
    this.callable = Executors.callable(runnable, result);
    this.state = NEW;
}
```

`Executors`의 해당 메서드와 어댑터:

```java
// 실제로는 Executors의 내부 클래스 RunnableAdapter의 생성자를 호출합니다
public static <T> Callable<T> callable(Runnable task, T result) {
    if (task == null)
        throw new NullPointerException();
    return new RunnableAdapter<T>(task, result);
}
// 어댑터
static final class RunnableAdapter<T> implements Callable<T> {
    final Runnable task;
    final T result;
    RunnableAdapter(Runnable task, T result) {
        this.task = task;
        this.result = result;
    }
    public T call() {
        task.run();
        return result;
    }
}
```

## 팩토리 패턴

팩토리 패턴은 객체를 생성하는 데 쓰이며, NIO에서 팩토리 패턴이 많이 사용됩니다. 예를 들어 `Files` 클래스의 `newInputStream` 메서드는 `InputStream` 객체를 생성하고(정적 팩토리), `Paths` 클래스의 `get` 메서드는 `Path` 객체를 생성하며(정적 팩토리), `ZipFileSystem` 클래스(`sun.nio` 패키지 아래의 클래스로, `java.nio`와 관련된 내부 구현입니다)의 `getPath` 메서드도 `Path` 객체를 생성합니다(단순 팩토리).

```java
InputStream is = Files.newInputStream(Paths.get(generatorLogoPath))
```

## 옵저버 패턴

NIO의 파일 디렉터리 감시 서비스에는 옵저버 패턴이 사용됩니다.

NIO의 파일 디렉터리 감시 서비스는 `WatchService` 인터페이스와 `Watchable` 인터페이스를 기반으로 합니다. `WatchService`는 옵저버이고, `Watchable`은 관찰 대상(Subject)입니다.

`Watchable` 인터페이스는 객체를 `WatchService`(감시 서비스)에 등록하고 감시할 이벤트를 바인딩하는 메서드 `register`를 정의합니다.

```java
public interface Path
    extends Comparable<Path>, Iterable<Path>, Watchable{
}

public interface Watchable {
    WatchKey register(WatchService watcher,
                      WatchEvent.Kind<?>[] events,
                      WatchEvent.Modifier... modifiers)
        throws IOException;
}
```

`WatchService`는 파일 디렉터리의 변화를 감시하는 데 쓰이며, 하나의 `WatchService` 객체로 여러 파일 디렉터리를 감시할 수 있습니다.

```java
// WatchService 객체 생성
WatchService watchService = FileSystems.getDefault().newWatchService();

// 감시할 폴더의 Path 객체를 초기화합니다:
Path path = Paths.get("workingDirectory");
// 이 path 객체를 WatchService(감시 서비스)에 등록합니다
WatchKey watchKey = path.register(
watchService, StandardWatchEventKinds...);
```

`Path` 클래스 `register` 메서드의 두 번째 매개변수 `events`(감시할 이벤트)는 가변 인자이므로, 여러 종류의 이벤트를 동시에 감시할 수 있습니다.

```java
WatchKey register(WatchService watcher,
                  WatchEvent.Kind<?>... events)
    throws IOException;
```

자주 쓰는 감시 이벤트는 3가지입니다.

- `StandardWatchEventKinds.ENTRY_CREATE`: 파일 생성.
- `StandardWatchEventKinds.ENTRY_DELETE` : 파일 삭제.
- `StandardWatchEventKinds.ENTRY_MODIFY` : 파일 수정.

`register` 메서드는 `WatchKey` 객체를 반환하며, `WatchKey` 객체를 통해 이벤트의 구체적인 정보를 얻을 수 있습니다. 예를 들어 파일 디렉터리에서 파일이 생성, 삭제, 수정 중 무엇이었는지, 생성·삭제·수정된 파일의 구체적인 이름이 무엇인지 알 수 있습니다.

```java
WatchKey key;
while ((key = watchService.take()) != null) {
    for (WatchEvent<?> event : key.pollEvents()) {
      // WatchEvent 객체의 메서드를 호출해 이벤트의 구체적인 컨텍스트 정보를 출력하는 등의 작업을 할 수 있습니다
    }
    key.reset();
}
```

`WatchService`의 구체적인 구현은 파일 시스템과 하위 Provider에 따라 달라집니다. 구현은 네이티브 파일 이벤트 메커니즘을 직접 사용할 수도 있고, 주기적인 폴링으로 대체될 수도 있습니다. 아래는 폴링 구현을 단순화한 소스입니다.

```java
class PollingWatchService
    extends AbstractWatchService
{
    // 파일 변화를 폴링으로 검사하는 daemon thread(데몬 스레드)를 정의합니다
    private final ScheduledExecutorService scheduledExecutor;

    PollingWatchService() {
        scheduledExecutor = Executors
            .newSingleThreadScheduledExecutor(new ThreadFactory() {
                 @Override
                 public Thread newThread(Runnable r) {
                     Thread t = new Thread(r);
                     t.setDaemon(true);
                     return t;
                 }});
    }

  void enable(Set<? extends WatchEvent.Kind<?>> events, long period) {
    synchronized (this) {
      // 감시 이벤트를 갱신합니다
      this.events = events;

        // 주기적 폴링을 시작합니다
      Runnable thunk = new Runnable() { public void run() { poll(); }};
      this.poller = scheduledExecutor
        .scheduleAtFixedRate(thunk, period, period, TimeUnit.SECONDS);
    }
  }
}
```

## 참고

- Patterns in Java APIs：<http://cecs.wright.edu/~tkprasad/courses/ceg860/paper/node26.html>
- 데코레이터 패턴: Java IO 클래스 라이브러리 소스 분석을 통해 배우는 데코레이터 패턴(중국어 글)：<https://time.geekbang.org/column/article/204845>
- sun.nio 패키지는 무엇이며 Java 코드인가요? - RednaxelaFX(중국어 글) <https://www.zhihu.com/question/29237781/answer/43653953>
