---
title: Java NIO 핵심 지식 정리
description: "Java NIO 핵심 지식 종합 정리: Channel, Buffer, Selector 세 가지 핵심 컴포넌트, 논블로킹 IO 구현, 제로 카피 기술, 전통 IO와의 성능 비교를 자세히 설명합니다."
category: Java
tag:
  - Java IO
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java NIO,Channel,Buffer,Selector,논블로킹 IO,멀티플렉싱,제로 카피,NIO 핵심 컴포넌트
---

NIO를 배우기 전에 컴퓨터 I/O 모델의 기초 이론 지식을 먼저 알아 둘 필요가 있습니다. 아직 모른다면 제가 쓴 글 [Java IO 모델 상세 해설](./io-model.md)을 참고하세요.

## NIO 소개

전통적인 Java I/O 모델(BIO)에서는 I/O 작업이 블로킹 방식으로 이루어집니다. 즉, 스레드 하나가 I/O 작업을 수행하면 그 작업이 끝날 때까지 블로킹됩니다. 이런 블로킹 모델은 여러 동시 연결을 처리할 때 성능 병목이 될 수 있습니다. 연결마다 스레드를 하나씩 만들어야 하는데, 스레드의 생성과 전환에는 비용이 들기 때문입니다.

이 문제를 해결하기 위해 Java 1.4 버전에서 새로운 I/O 모델인 **NIO**(New IO, Non-blocking IO라고도 함)가 도입되었습니다. NIO는 동기 블로킹 I/O의 부족한 점을 보완하며, 표준 Java 코드에서 논블로킹, 버퍼 지향, 채널 기반 I/O를 제공합니다. 소수의 스레드로 여러 연결을 처리할 수 있어 I/O 효율과 동시성이 크게 향상됩니다.

아래 그림은 BIO, NIO, AIO가 클라이언트 요청을 처리하는 방식을 간단히 비교한 것입니다(AIO에 대한 소개는 제가 쓴 글 [Java IO 모델 상세 해설](./io-model.md)을 참고하세요. 핵심은 아니므로 알아만 두면 됩니다).

![BIO, NIO, AIO 비교](../../images/oss/github/javaguide/java/nio/bio-aio-nio.png)

⚠️주의하세요. NIO를 사용한다고 해서 반드시 고성능이 되는 것은 아닙니다. 성능상의 이점은 주로 고동시성, 고지연 네트워크 환경에서 나타납니다. 연결 수가 적거나 동시성 수준이 낮거나 네트워크 전송 속도가 빠를 때는 NIO의 성능이 전통적인 BIO보다 반드시 낫다고 할 수 없습니다.

## NIO 핵심 컴포넌트

NIO는 주로 다음 세 가지 핵심 컴포넌트로 구성됩니다.

- **Buffer(버퍼)**: NIO는 데이터를 읽고 쓸 때 모두 버퍼를 통해 작업합니다. 읽기 작업에서는 Channel의 데이터를 Buffer에 채우고, 쓰기 작업에서는 Buffer의 데이터를 Channel에 씁니다.
- **Channel(채널)**: Channel은 파일, 소켓 등의 엔티티에 대한 열린 연결을 나타내며, 구체적인 인터페이스에 따라 읽기, 쓰기 또는 둘 다를 지원할 수 있습니다.
- **Selector(셀렉터)**: 스레드 하나가 여러 선택 가능 채널(`SelectableChannel`)의 준비(ready) 이벤트를 감시할 수 있게 하여 I/O 멀티플렉싱을 구현합니다. Selector는 이벤트가 준비되었는지 알려 줄 뿐, 처리 스레드를 할당하지는 않습니다.

세 가지의 관계는 아래 그림과 같습니다(지금 이해되지 않아도 괜찮습니다. 뒤에서 자세히 설명합니다).

![Buffer, Channel, Selector 세 가지의 관계](../../images/oss/github/javaguide/java/nio/channel-buffer-selector.png)

이제 이 세 컴포넌트를 자세히 알아보겠습니다.

### Buffer(버퍼)

전통적인 BIO에서 데이터 읽기/쓰기는 스트림 지향이며, 바이트 스트림과 문자 스트림으로 나뉩니다.

Java 1.4의 NIO 라이브러리에서는 모든 데이터를 버퍼로 처리합니다. 이것이 새 라이브러리와 기존 BIO의 중요한 차이이며, BIO의 버퍼 스트림과 약간 비슷합니다. NIO는 데이터를 읽을 때 버퍼로 직접 읽어 들이고, 데이터를 쓸 때는 버퍼에 씁니다. NIO로 데이터를 읽고 쓸 때는 모두 버퍼를 통해 작업합니다.

`Buffer`의 하위 클래스는 아래 그림과 같습니다. 그중 가장 많이 쓰이는 것은 `ByteBuffer`로, 바이트 데이터를 저장하고 조작하는 데 사용할 수 있습니다.

![Buffer의 하위 클래스](https://oss.javaguide.cn/github/javaguide/java/nio/buffer-subclasses.png)

Buffer는 선형적이고 크기가 유한한 동일 타입 데이터의 시퀀스로 이해하면 됩니다. 일부 Buffer는 배열을 기반으로 하지만, 다이렉트 버퍼 같은 구현은 접근 가능한 내부 배열을 갖고 있지 않을 수 있습니다.

버퍼를 더 명확히 이해하기 위해 `Buffer` 클래스에 정의된 네 개의 멤버 변수를 간단히 살펴보겠습니다.

```java
public abstract class Buffer {
    // Invariants: mark <= position <= limit <= capacity
    private int mark = -1;
    private int position = 0;
    private int limit;
    private int capacity;
}
```

이 네 멤버 변수의 구체적인 의미는 다음과 같습니다.

1. 용량(`capacity`): `Buffer`가 저장할 수 있는 최대 데이터량으로, `Buffer` 생성 시 설정되며 변경할 수 없습니다.
2. 한계(`limit`)는 읽거나 쓸 수 없는 첫 번째 위치를 나타냅니다. `flip()`을 호출하면 호출 전의 `position` 값과 같아집니다.
3. 위치(`position`)는 다음 상대 읽기/쓰기가 시작될 지점을 나타냅니다. 요소를 하나 읽거나 쓸 때마다 위치가 한 칸씩 뒤로 이동합니다.
4. 표시(`mark`): `Buffer`는 위치를 이 표시 지점으로 바로 되돌릴 수 있게 해 주며, 선택적인 속성입니다.

`mark`가 정의되어 있을 때 위 변수들은 다음 관계를 만족합니다. **0 <= mark <= position <= limit <= capacity**. `mark`가 정의되지 않은 상태에서 `reset()`을 호출하면 `InvalidMarkException`이 발생합니다.

상대 읽기/쓰기 연산에서 다음 `get()` 또는 `put()`은 `position`에서 시작하며 `limit`를 넘을 수 없습니다. 작업 가능한 구간은 `[position, limit)`이고, 남은 요소 수는 `limit - position`입니다. 보통 버퍼에 데이터를 채우는 단계를 쓰기 모드, 데이터를 꺼내는 단계를 읽기 모드라고 부릅니다.

![Buffer가 쓰기 모드에서 읽기 모드로 전환될 때 position과 limit의 위치 변화](https://oss.javaguide.cn/github/javaguide/java/nio/JavaNIOBuffer.png)

아래 그림을 볼 때는 화살표의 위치에 주목하세요. 쓰기 모드에서는 `position`부터 `limit` 사이가 쓸 수 있는 공간입니다. 읽기 모드에서는 이 구간이 아직 읽지 않은 데이터이며, `limit` 이후의 공간은 더 이상 읽을 수 없습니다.

![쓰기 모드와 읽기 모드에서 position, limit, capacity의 상대적 위치](../../images/oss/github/javaguide/java/nio/NIOBufferClassAttributes.png)

`Buffer` 객체는 `new`로 생성자를 호출해 만들 수 없고, 정적 메서드로만 `Buffer`를 인스턴스화할 수 있습니다.

여기서는 `ByteBuffer`를 예로 들어 설명합니다.

```java
// 힙 메모리 할당
public static ByteBuffer allocate(int capacity);
// 다이렉트 메모리 할당
public static ByteBuffer allocateDirect(int capacity);
```

Buffer의 가장 핵심적인 두 메서드:

1. `get` : 버퍼의 데이터를 읽습니다.
2. `put`: 버퍼에 데이터를 씁니다.

위 두 메서드 외에 다른 중요한 메서드는 다음과 같습니다.

- `flip`: 버퍼를 쓰기 모드에서 읽기 모드로 전환합니다. `limit` 값을 현재 `position` 값으로 설정하고, `position` 값을 0으로 설정합니다.
- `clear`: `position`을 0으로, `limit`를 `capacity`로 설정해 처음부터 쓸 준비를 합니다. 기존 데이터는 그대로 남아 있으며, 이후 쓰기 작업이 그 데이터를 덮어씁니다.
- `compact`: 아직 다 읽지 않은 데이터가 있다면, 읽지 않은 부분을 버퍼의 맨 앞으로 옮기고 `position`을 읽지 않은 요소의 개수로 설정한 뒤 이어서 쓸 수 있습니다.

용량이 8인 `CharBuffer`를 예로 들어 보겠습니다. `abc`를 쓰고 나면 `position`은 3입니다. `flip()`을 호출하면 이 3이 읽기의 상한선이 됩니다. 3개의 문자를 모두 읽고 나면 `position`과 `limit`가 같아지고, `hasRemaining()`은 `false`를 반환합니다.

아래 코드는 버퍼를 생성한 직후, 쓰기 후, `flip()` 호출 후, 모두 읽은 후, `clear()` 호출 후의 상태를 출력합니다.

```java
import java.nio.*;

public class CharBufferDemo {
    public static void main(String[] args) {
        // 용량이 8인 CharBuffer 할당
        CharBuffer buffer = CharBuffer.allocate(8);
        System.out.println("초기 상태：");
        printState(buffer);

        // buffer에 문자 3개 쓰기
        buffer.put('a').put('b').put('c');
        System.out.println("문자 3개를 쓴 후의 상태：");
        printState(buffer);

        // 방금 쓴 문자 3개를 읽을 준비를 합니다
        buffer.flip();
        System.out.println("flip() 메서드 호출 후의 상태：");
        printState(buffer);

        System.out.print("읽은 데이터：");
        while (buffer.hasRemaining()) {
            System.out.print(buffer.get());
        }
        System.out.println();
        printState(buffer);

        // 읽기/쓰기 범위를 초기화하고 처음부터 쓸 준비를 합니다
        buffer.clear();
        System.out.println("clear() 메서드 호출 후의 상태：");
        printState(buffer);

    }

    // buffer의 capacity, limit, position 출력
    private static void printState(CharBuffer buffer) {
        System.out.print("capacity: " + buffer.capacity());
        System.out.print(", limit: " + buffer.limit());
        System.out.print(", position: " + buffer.position());
        System.out.println("\n");
    }
}
```

출력:

```bash
초기 상태：
capacity: 8, limit: 8, position: 0

문자 3개를 쓴 후의 상태：
capacity: 8, limit: 8, position: 3

flip() 메서드 호출 후의 상태：
capacity: 8, limit: 3, position: 0

읽은 데이터：abc
capacity: 8, limit: 3, position: 3

clear() 메서드 호출 후의 상태：
capacity: 8, limit: 8, position: 0
```

아래 그림에서는 `abc`를 모두 읽는 단계가 생략되어 있습니다. 출력과 대조해 보면, `clear()`를 호출한 뒤 `position`은 0으로 돌아가고 `limit`는 8로 복원되지만 기존의 문자 세 개는 여전히 버퍼에 남아 있습니다.

![abc를 쓰고 flip과 clear를 호출한 후 버퍼 커서의 변화](../../images/oss/github/javaguide/java/nio/NIOBufferClassAttributesDataChanges.png)

### Channel(채널)

Channel은 통로로, 데이터 소스(파일, 네트워크 소켓 등)와의 연결을 만들어 줍니다. 이를 이용해 데이터를 읽고 쓸 수 있으며, 수도관을 열어 놓고 Channel 안에서 데이터가 자유롭게 흐르게 하는 것과 같습니다.

BIO의 스트림은 단방향이며 `InputStream`(입력 스트림)과 `OutputStream`(출력 스트림)으로 나뉘어, 데이터가 한 방향으로만 전송됩니다. 채널은 종류에 따라 읽기, 쓰기 또는 읽기/쓰기 모두에 사용할 수 있습니다. 예를 들어 `FileChannel`의 읽기/쓰기 능력은 열 때의 방식에 따라 달라지고, `SocketChannel`은 읽기와 쓰기를 모두 지원합니다.

Channel은 앞에서 소개한 Buffer와 함께 동작합니다. 읽기 작업에서는 Channel의 데이터를 Buffer에 채우고, 쓰기 작업에서는 Buffer의 데이터를 Channel에 씁니다.

![Channel과 Buffer의 관계](https://oss.javaguide.cn/github/javaguide/java/nio/channel-buffer.png)

또한 일부 Channel(예: `SocketChannel`)은 읽기와 쓰기를 동시에 지원하므로, 하위 운영체제의 양방향 통신 능력을 더 직접적으로 매핑할 수 있습니다.

`Channel`의 하위 클래스는 아래 그림과 같습니다.

![Channel의 하위 클래스](https://oss.javaguide.cn/github/javaguide/java/nio/channel-subclasses.png)

그중 가장 많이 쓰이는 채널 유형은 다음과 같습니다.

- `FileChannel`: 파일 접근 채널
- `SocketChannel`, `ServerSocketChannel`: TCP 통신 채널
- `DatagramChannel`: UDP 통신 채널

![Channel 상속 관계도](https://oss.javaguide.cn/github/javaguide/java/nio/channel-inheritance-relationship.png)

Channel의 가장 핵심적인 두 메서드:

1. `read`: 데이터를 읽어 Buffer에 씁니다.
2. `write`: Buffer의 데이터를 Channel에 씁니다.

여기서는 `FileChannel`을 예로 들어 파일 데이터를 읽는 방법을 보여 드립니다.

```java
RandomAccessFile reader = new RandomAccessFile("/Users/guide/Documents/test_read.in", "r");
FileChannel channel = reader.getChannel();
ByteBuffer buffer = ByteBuffer.allocate(1024);
channel.read(buffer);
```

### Selector(셀렉터)

`Selector`(셀렉터)를 사용하면 스레드 하나가 여러 채널을 동시에 감시할 수 있습니다. 채널과 관심 있는 이벤트를 셀렉터에 등록한 뒤 `select()`를 호출해 이벤트가 준비될 때까지 기다립니다. 예를 들어 수락할 새 연결이 있으면 셀렉터는 해당 `SelectionKey`를 선택된 키 집합에 추가합니다. 집합을 순회할 때 `key.channel()`로 채널을 얻은 다음 준비된 이벤트를 처리하면 됩니다.

![Selector 동작 개념도](../../images/oss/github/javaguide/java/nio/selector-channel-selectionkey.png)

멀티플렉서인 Selector 하나가 여러 Channel을 동시에 감시할 수 있습니다. Selector의 하위 구현은 플랫폼의 `SelectorProvider`가 결정합니다. 예를 들어 Linux에서는 epoll을 사용할 수 있지만 다른 플랫폼에서는 각자의 구현을 사용합니다. 수용 가능한 연결 수는 여전히 파일 디스크립터, 메모리, 시스템 설정 등의 자원에 의해 제한됩니다.

Selector가 감시할 수 있는 이벤트 유형은 네 가지입니다.

1. `SelectionKey.OP_ACCEPT`: 채널이 연결을 수락하는 이벤트를 나타내며, 주로 `ServerSocketChannel`에 사용됩니다.
2. `SelectionKey.OP_CONNECT`: 채널이 연결을 완료하는 이벤트를 나타내며, 주로 `SocketChannel`에 사용됩니다.
3. `SelectionKey.OP_READ`: 채널이 읽을 준비가 된 이벤트, 즉 읽을 데이터가 있음을 나타냅니다.
4. `SelectionKey.OP_WRITE`: 채널이 쓸 준비가 된 이벤트, 즉 데이터를 쓸 수 있음을 나타냅니다.

`Selector`는 추상 클래스이며, 이 클래스의 `open()` 정적 메서드를 호출해 Selector 인스턴스를 만들 수 있습니다. Selector는 여러 `SelectableChannel`의 `IO` 상태를 동시에 감시할 수 있으며, 논블로킹 `IO`의 핵심입니다.

Selector 인스턴스 하나에는 `SelectionKey` 집합이 세 개 있습니다.

1. **등록된 키 집합**(`keys()`)은 이 셀렉터에 아직 등록되어 있는 모든 채널에 대응하는 키를 포함합니다.
2. **선택된 키 집합**(`selectedKeys()`)은 선택 작업에서 선택된 키를 보관합니다. 키 하나를 처리한 뒤에는 보통 이터레이터의 `remove()`로 이 집합에서 제거합니다.
3. **취소 대기 집합**은 이미 무효화되었지만 아직 등록 해제가 끝나지 않은 키를 보관합니다. 선택 작업이 이 키들을 처리하며, 애플리케이션에서는 이 집합에 직접 접근할 수 없습니다.

아래 코드는 선택된 키 집합을 순회하며 준비된 이벤트를 처리하는 방법을 보여 줍니다.

```java
Set<SelectionKey> selectedKeys = selector.selectedKeys();
Iterator<SelectionKey> keyIterator = selectedKeys.iterator();
while (keyIterator.hasNext()) {
    SelectionKey key = keyIterator.next();
    if (key != null) {
        if (key.isAcceptable()) {
            // ServerSocketChannel이 새 연결을 수락했습니다
        } else if (key.isConnectable()) {
            // 새 연결이 수립되었음을 나타냅니다
        } else if (key.isReadable()) {
            // Channel에 준비된 데이터가 있어 읽을 수 있습니다
        } else if (key.isWritable()) {
            // Channel이 준비되어 데이터 쓰기를 시도할 수 있습니다
        }
    }
    keyIterator.remove();
}
```

같은 `SelectionKey` 하나를 따라가 보겠습니다. 위의 `keyIterator.remove()`를 먼저 실행하고 그다음 `key.cancel()`을 호출하면, 이 키는 어떤 집합에 남아 있을까요?

![이터레이터로 선택된 키를 제거해도 등록은 여전히 유효하고, cancel은 키를 즉시 무효화하며 다음 선택 작업에서 등록이 정리됨](./images/nio-basis/selector-key-lifecycle.svg)

`remove()`는 키를 선택된 키 집합에서만 제거할 뿐, 채널은 여전히 셀렉터에 등록되어 있습니다. `cancel()`은 키를 즉시 무효화하며, 다음 선택 작업(예: `selectNow()`)에서 등록 관계가 정리됩니다.

Selector는 `select()`와 관련된 여러 메서드도 제공합니다.

- `int select()`: 등록된 모든 `Channel`을 감시하다가, 그중 처리해야 할 `IO` 작업이 생기면 이 메서드가 반환되고 해당 `SelectionKey`가 선택된 `SelectionKey` 집합에 추가됩니다. 반환값은 이번 작업에서 준비 집합이 갱신된 key의 개수입니다.
- `int select(long timeout)`: 타임아웃을 설정할 수 있는 `select()` 작업입니다.
- `int selectNow()`: 즉시 반환되는 `select()` 작업을 수행합니다. 인자 없는 `select()` 메서드와 달리 이 메서드는 스레드를 블로킹하지 않습니다.
- `Selector wakeup()`: 아직 반환되지 않은 `select()` 메서드를 즉시 반환하게 합니다.
- ……

Selector로 네트워크 읽기/쓰기를 구현하는 간단한 예제:

```java
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.nio.channels.SelectionKey;
import java.nio.channels.Selector;
import java.nio.channels.ServerSocketChannel;
import java.nio.channels.SocketChannel;
import java.util.Iterator;
import java.util.Set;

public class NioSelectorExample {

  public static void main(String[] args) {
    try {
      ServerSocketChannel serverSocketChannel = ServerSocketChannel.open();
      serverSocketChannel.configureBlocking(false);
      serverSocketChannel.socket().bind(new InetSocketAddress(8080));

      Selector selector = Selector.open();
      // ServerSocketChannel을 Selector에 등록하고 OP_ACCEPT 이벤트를 감시합니다
      serverSocketChannel.register(selector, SelectionKey.OP_ACCEPT);

      while (true) {
        int readyChannels = selector.select();

        if (readyChannels == 0) {
          continue;
        }

        Set<SelectionKey> selectedKeys = selector.selectedKeys();
        Iterator<SelectionKey> keyIterator = selectedKeys.iterator();

        while (keyIterator.hasNext()) {
          SelectionKey key = keyIterator.next();
          keyIterator.remove();

          if (key.isAcceptable()) {
            ServerSocketChannel server = (ServerSocketChannel) key.channel();
            SocketChannel client = server.accept();
            // 논블로킹 모드에서는 수락할 연결이 없으면 null을 반환합니다
            if (client != null) {
              client.configureBlocking(false);
              client.register(selector, SelectionKey.OP_READ);
            }
            continue;
          }

          SocketChannel client = (SocketChannel) key.channel();
          try {
            if (key.isReadable()) {
              // 읽기 이벤트 처리
              ByteBuffer buffer = ByteBuffer.allocate(1024);
              int bytesRead = client.read(buffer);

              if (bytesRead > 0) {
                buffer.flip();
                System.out.println("수신한 데이터: " + new String(buffer.array(), 0, bytesRead));
                // 전송할 데이터를 저장하고 OP_WRITE 이벤트를 감시합니다
                key.attach(ByteBuffer.wrap("Hello, Client!".getBytes()));
                key.interestOps(SelectionKey.OP_WRITE);
              } else if (bytesRead < 0) {
                // 클라이언트가 연결을 끊음
                client.close();
              }
            } else if (key.isWritable()) {
              // 쓰기 이벤트 처리
              ByteBuffer buffer = (ByteBuffer) key.attachment();
              client.write(buffer);

              // 논블로킹 write는 데이터 일부만 쓸 수도 있으므로, 모두 쓴 뒤에 OP_READ로 되돌립니다
              if (!buffer.hasRemaining()) {
                key.attach(null);
                key.interestOps(SelectionKey.OP_READ);
              }
            }
          } catch (IOException e) {
            // 연결을 닫는 것도 실패할 수 있으므로, 두 예외를 모두 보존하고 다른 클라이언트 처리를 계속합니다
            try {
              client.close();
            } catch (IOException closeError) {
              e.addSuppressed(closeError);
            }
            e.printStackTrace();
          }
        }
      }
    } catch (IOException e) {
      e.printStackTrace();
    }
  }
}
```

예제에서는 8080 포트를 감시하는 간단한 서버를 만들고, Selector로 연결, 읽기, 쓰기 이벤트를 처리합니다. 클라이언트의 데이터를 받으면 서버는 그 데이터를 읽어 콘솔에 출력한 다음, 클라이언트에 "Hello, Client!"로 응답합니다.

Selector가 연결 준비를 알려 주더라도, `accept()`를 호출하는 시점에 대기 중인 연결이 이미 없다면 논블로킹 `accept()`는 `null`을 반환합니다. 따라서 null 여부를 먼저 확인한 뒤 읽기 이벤트를 등록해야 합니다. 개별 클라이언트의 읽기/쓰기 중 던져지는 `IOException`도 루프 안에서 처리해야 합니다. 그렇지 않으면 다른 클라이언트까지 함께 서비스를 받지 못하게 됩니다.

연결을 닫을 때도 `IOException`이 발생했다면 `addSuppressed()`로 원래의 읽기/쓰기 예외에 덧붙일 수 있습니다. 이렇게 하면 로그에서 두 예외를 모두 확인할 수 있고, 이벤트 루프도 다른 연결을 계속 처리할 수 있습니다.

## NIO 제로 카피

제로 카피는 IO 작업 성능을 높이는 데 흔히 쓰이는 수단으로, ActiveMQ, Kafka, RocketMQ, QMQ(중국 Qunar의 메시지 큐), Netty 등 대표적인 오픈소스 프로젝트에서 모두 제로 카피를 사용합니다.

제로 카피의 목표는 데이터를 전송할 때 CPU가 페이로드를 복사하는 일을 줄이는 것입니다. Linux에서 파일 내용을 네트워크로 보내는 경우를 예로 들면, 전통적인 `read + write`는 데이터를 커널에서 사용자 버퍼로 복사한 뒤 다시 커널로 복사합니다. `sendfile`은 데이터를 커널 안에 그대로 두어 이 왕복 과정을 없앱니다.

아래는 한 번의 전송 경로를 단순화하여 집계한 것입니다. 파일 데이터가 아직 페이지 캐시에 올라와 있지 않다고 가정하고, 페이지 폴트 등의 추가 오버헤드는 무시합니다. 마지막 열은 시스템 콜로 인한 사용자 모드와 커널 모드 사이의 전환만 집계합니다.

| 전송 방식           | CPU 복사 | DMA 복사 | 시스템 콜     | 커널 모드 진입 또는 복귀 |
| ------------------ | -------- | -------- | ------------ | ---------------- |
| 전통적인 읽기/쓰기           | 2        | 2        | read + write | 4회             |
| mmap + write       | 1        | 2        | mmap + write | 4회             |
| sendfile (SG-DMA 미사용) | 1        | 2        | sendfile     | 2회             |
| sendfile + SG-DMA  | 0        | 2        | sendfile     | 2회             |

네트워크 카드가 분산/수집 DMA(SG-DMA)를 지원하면, 커널은 페이지 캐시에 있는 데이터의 위치와 길이만 네트워크 카드에 넘겨 주면 됩니다. 이렇게 하면 페이지 캐시에서 Socket 버퍼로 복사하는 CPU 복사 한 번을 생략할 수 있습니다. 파일이 이미 페이지 캐시에 있다면 그림에서 디스크로부터 데이터를 읽는 단계도 생략할 수 있습니다.

![sendfile과 SG-DMA를 함께 사용하면 네트워크 카드가 디스크립터 정보를 바탕으로 페이지 캐시의 파일 데이터를 직접 읽습니다](../../images/oss/github/javaguide/cs-basics/operating-system/zero-copy-sendfile-sg-dma.png)

Java의 제로 카피 지원:

- `MappedByteBuffer`는 Java NIO가 제공하는 메모리 맵 파일 구현으로, 파일의 일부를 메모리에 매핑할 수 있습니다. 하위 메커니즘은 운영체제에 따라 다르며, 예를 들어 Linux에서는 보통 `mmap`을 기반으로 합니다.
- `FileChannel`의 `transferTo()/transferFrom()`은 채널 사이에서 바이트를 직접 전송할 수 있으며, 많은 운영체제가 이 전송을 최적화할 수 있습니다. 예를 들어 Linux에서는 내부적으로 `sendfile`이 사용될 수 있습니다. 구체적인 구현은 JDK와 운영체제에 따라 다릅니다. `FileChannel`의 사용법은 이 글을 참고하세요: [Java NIO 파일 채널 FileChannel 사용법(중국어 글)](https://www.cnblogs.com/robothy/p/14235598.html).

코드 예시:

```java
private void loadFileIntoMemory(File xmlFile) throws IOException {
  FileInputStream fis = new FileInputStream(xmlFile);
  // FileChannel 객체 생성
  FileChannel fc = fis.getChannel();
  // FileChannel.map()은 파일을 다이렉트 메모리에 매핑하고 MappedByteBuffer 객체를 반환합니다
  MappedByteBuffer mmb = fc.map(FileChannel.MapMode.READ_ONLY, 0, fc.size());
  xmlFileBuffer = new byte[(int)fc.size()];
  mmb.get(xmlFileBuffer);
  fis.close();
}
```

## 정리

이 글에서는 NIO의 핵심 지식인 NIO의 핵심 컴포넌트와 제로 카피를 주로 다뤘습니다.

NIO로 네트워크 프로그램을 만들어야 한다면 네이티브 NIO를 직접 사용하는 것은 권장하지 않습니다. 프로그래밍이 복잡하고 기능이 너무 빈약하기 때문입니다. Netty처럼 NIO를 기반으로 한 성숙한 네트워크 프로그래밍 프레임워크를 사용하기를 권장합니다. Netty는 NIO를 기반으로 여러 프로토콜 지원, SSL/TLS 지원 등 다양한 최적화와 확장을 제공합니다.

## 참고

- Java NIO 간단 분석(중국어 글): <https://tech.meituan.com/2016/11/04/nio.html>

- 면접관: Java NIO를 아시나요?(중국어 글) <https://mp.weixin.qq.com/s/mZobf-U8OSYQfHfYBEB6KA>

- Java NIO: Buffer, Channel, Selector(중국어 글): <https://www.javadoop.com/post/java-nio>
