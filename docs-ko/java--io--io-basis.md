---
title: Java IO 기초 지식 정리
description: Java IO 기초 지식 종합 정리. 바이트 스트림과 문자 스트림의 차이, InputStream/OutputStream 바이트 스트림, Reader/Writer 문자 스트림, 버퍼 스트림 최적화, 파일 읽기/쓰기 작업을 상세히 설명합니다.
category: Java
tag:
  - Java IO
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java IO,바이트 스트림,문자 스트림,InputStream,OutputStream,Reader,Writer,파일 작업,버퍼 스트림
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/io/io-basis.md

## IO 스트림 소개

IO는 `Input/Output`, 즉 입력과 출력을 뜻합니다. 데이터가 컴퓨터 메모리로 들어오는 과정이 입력이고, 반대로 외부 저장소(예: 데이터베이스, 파일, 원격 호스트)로 나가는 과정이 출력입니다. 데이터가 전송되는 모습이 물의 흐름과 비슷해서 IO 스트림이라고 부릅니다. Java에서 IO 스트림은 입력 스트림과 출력 스트림으로 나뉘며, 데이터를 처리하는 방식에 따라 다시 바이트 스트림과 문자 스트림으로 나뉩니다.

Java IO 스트림의 40여 개 클래스는 모두 다음 4개의 추상 기반 클래스에서 파생되었습니다.

- `InputStream`/`Reader`: 모든 입력 스트림의 기반 클래스입니다. 전자는 바이트 입력 스트림, 후자는 문자 입력 스트림입니다.
- `OutputStream`/`Writer`: 모든 출력 스트림의 기반 클래스입니다. 전자는 바이트 출력 스트림, 후자는 문자 출력 스트림입니다.

## 바이트 스트림

### InputStream(바이트 입력 스트림)

`InputStream`은 원천(보통 파일)에서 데이터(바이트 정보)를 메모리로 읽어 들이는 데 사용하며, `java.io.InputStream` 추상 클래스는 모든 바이트 입력 스트림의 부모 클래스입니다.

`InputStream`의 주요 메서드는 다음과 같습니다.

- `read()`: 입력 스트림의 다음 바이트 데이터를 반환합니다. 반환 값은 0에서 255 사이입니다. 읽은 바이트가 없으면 `-1`을 반환하며 이는 파일의 끝을 의미합니다.
- `read(byte b[ ])`: 입력 스트림에서 몇 바이트를 읽어 배열 `b`에 저장합니다. 배열 `b`의 길이가 0이면 읽지 않습니다. 읽을 수 있는 바이트가 없으면 `-1`을 반환합니다. 읽을 수 있는 바이트가 있으면 최대 `b.length`까지 읽고, 읽은 바이트 수를 반환합니다. 이 메서드는 `read(b, 0, b.length)`와 같습니다.
- `read(byte b[], int off, int len)`: `read(byte b[ ])` 메서드에 `off` 파라미터(오프셋)와 `len` 파라미터(읽을 최대 바이트 수)를 추가한 것입니다.
- `skip(long n)`: 입력 스트림에서 n바이트를 건너뛰고, 실제로 건너뛴 바이트 수를 반환합니다.
- `available()`: 블로킹 없이 읽을(또는 건너뛸) 수 있는 바이트 수의 추정값을 반환합니다. 입력 스트림의 전체 길이를 판단하는 용도로는 사용할 수 없습니다.
- `close()`: 입력 스트림을 닫고 관련 시스템 자원을 해제합니다.

Java 9부터 `InputStream`에 유용한 메서드가 여러 개 추가되었습니다.

- `readAllBytes()`: 입력 스트림의 모든 바이트를 읽어 바이트 배열로 반환합니다.
- `readNBytes(byte[] b, int off, int len)`: 최대 `len`바이트를 읽으려고 시도하며, 지정한 길이만큼 읽거나 스트림의 끝에 도달하면 반환합니다. 읽는 동안 블로킹될 수도 있고 예외가 발생할 수도 있습니다.
- `transferTo(OutputStream out)`: 입력 스트림의 모든 바이트를 출력 스트림으로 전달합니다.

`FileInputStream`은 자주 쓰이는 바이트 입력 스트림 객체로, 파일 경로를 직접 지정할 수 있고 단일 바이트 데이터를 바로 읽을 수도, 바이트 배열로 읽을 수도 있습니다.

`FileInputStream` 코드 예제:

```java
try (InputStream fis = new FileInputStream("input.txt")) {
    System.out.println("Number of remaining bytes:"
            + fis.available());
    int content;
    long skip = fis.skip(2);
    System.out.println("The actual number of bytes skipped:" + skip);
    System.out.print("The content read from file:");
    while ((content = fis.read()) != -1) {
        System.out.print((char) content);
    }
} catch (IOException e) {
    e.printStackTrace();
}
```

`input.txt` 파일 내용:

![](https://oss.javaguide.cn/github/javaguide/java/image-20220419155214614.png)

출력:

```plain
Number of remaining bytes:11
The actual number of bytes skipped:2
The content read from file:JavaGuide
```

다만 일반적으로 `FileInputStream`을 단독으로 직접 사용하지는 않고, 보통 `BufferedInputStream`(바이트 버퍼 입력 스트림, 뒤에서 설명합니다)과 함께 사용합니다.

아래 코드는 프로젝트에서 꽤 흔히 볼 수 있는 형태로, `readAllBytes()`로 입력 스트림의 모든 바이트를 읽어 `String` 객체에 바로 할당합니다.

```java
// BufferedInputStream 객체 생성
BufferedInputStream bufferedInputStream = new BufferedInputStream(new FileInputStream("input.txt"));
// 파일 내용을 읽어 String 객체로 복사
String result = new String(bufferedInputStream.readAllBytes());
System.out.println(result);
```

`DataInputStream`은 지정한 타입의 데이터를 읽는 데 사용하며, 단독으로 사용할 수 없고 `FileInputStream` 같은 다른 스트림과 결합해서 사용해야 합니다.

```java
FileInputStream fileInputStream = new FileInputStream("input.txt");
// fileInputStream을 생성자 인자로 넘겨야만 사용할 수 있음
DataInputStream dataInputStream = new DataInputStream(fileInputStream);
// 임의의 구체적인 타입 데이터를 읽을 수 있음
dataInputStream.readBoolean();
dataInputStream.readInt();
dataInputStream.readUTF();
```

`ObjectInputStream`은 입력 스트림에서 Java 객체를 읽는 데(역직렬화), `ObjectOutputStream`은 객체를 출력 스트림에 쓰는 데(직렬화) 사용합니다.

```java
ObjectInputStream input = new ObjectInputStream(new FileInputStream("object.data"));
MyClass object = (MyClass) input.readObject();
input.close();
```

또한 직렬화와 역직렬화에 사용하는 클래스는 `Serializable` 인터페이스를 구현해야 하며, 객체의 속성 중 직렬화하고 싶지 않은 것이 있다면 `transient`로 수식합니다.

### OutputStream(바이트 출력 스트림)

`OutputStream`은 데이터(바이트 정보)를 목적지(보통 파일)에 쓰는 데 사용하며, `java.io.OutputStream` 추상 클래스는 모든 바이트 출력 스트림의 부모 클래스입니다.

`OutputStream`의 주요 메서드는 다음과 같습니다.

- `write(int b)`: 특정 바이트를 출력 스트림에 씁니다.
- `write(byte b[ ])`: 배열 `b`를 출력 스트림에 쓰며, `write(b, 0, b.length)`와 같습니다.
- `write(byte[] b, int off, int len)`: `write(byte b[ ])` 메서드에 `off` 파라미터(오프셋)와 `len` 파라미터(쓸 바이트 수)를 추가한 것입니다.
- `flush()`: 이 출력 스트림을 비워 버퍼에 남아 있는 모든 출력 바이트를 강제로 내보냅니다.
- `close()`: 출력 스트림을 닫고 관련 시스템 자원을 해제합니다.

`FileOutputStream`은 가장 많이 쓰이는 바이트 출력 스트림 객체로, 파일 경로를 직접 지정할 수 있고 단일 바이트 데이터를 바로 출력할 수도, 지정한 바이트 배열을 출력할 수도 있습니다.

`FileOutputStream` 코드 예제:

```java
try (FileOutputStream output = new FileOutputStream("output.txt")) {
    byte[] array = "JavaGuide".getBytes();
    output.write(array);
} catch (IOException e) {
    e.printStackTrace();
}
```

실행 결과:

![](https://oss.javaguide.cn/github/javaguide/java/image-20220419155514392.png)

`FileInputStream`과 마찬가지로 `FileOutputStream`도 보통 `BufferedOutputStream`(바이트 버퍼 출력 스트림, 뒤에서 설명합니다)과 함께 사용합니다.

```java
FileOutputStream fileOutputStream = new FileOutputStream("output.txt");
BufferedOutputStream bos = new BufferedOutputStream(fileOutputStream);
```

**`DataOutputStream`** 은 지정한 타입의 데이터를 쓰는 데 사용하며, 단독으로 사용할 수 없고 `FileOutputStream` 같은 다른 스트림과 결합해서 사용해야 합니다.

```java
// 출력 스트림
FileOutputStream fileOutputStream = new FileOutputStream("out.txt");
DataOutputStream dataOutputStream = new DataOutputStream(fileOutputStream);
// 임의의 데이터 타입 출력
dataOutputStream.writeBoolean(true);
dataOutputStream.writeByte(1);
```

`ObjectInputStream`은 입력 스트림에서 Java 객체를 읽는 데(역직렬화), `ObjectOutputStream`은 객체를 출력 스트림에 쓰는 데(직렬화) 사용합니다.

```java
ObjectOutputStream output = new ObjectOutputStream(new FileOutputStream("file.txt"));
Person person = new Person("Guide형", "JavaGuide 저자");
output.writeObject(person);
```

## 문자 스트림

파일 읽기/쓰기든 네트워크 송수신이든 정보의 최소 저장 단위는 바이트입니다. **그런데 I/O 스트림 작업은 왜 바이트 스트림 작업과 문자 스트림 작업으로 나뉠까요?**

개인적으로는 크게 두 가지 이유가 있다고 생각합니다.

- 문자 스트림은 Java 가상 머신이 바이트를 변환해서 얻는 것인데, 이 과정은 꽤 시간이 많이 걸립니다.
- 인코딩 타입을 모르면 문자가 깨지는 문제가 쉽게 발생합니다.

문자 깨짐 문제는 쉽게 재현할 수 있습니다. 앞에서 나온 `FileInputStream` 코드 예제에서 `input.txt` 파일의 내용을 중국어로 바꾸기만 하면 되며, 원래 코드는 수정할 필요가 없습니다.

![](https://oss.javaguide.cn/github/javaguide/java/image-20220419154632551.png)

출력:

```java
Number of remaining bytes:9
The actual number of bytes skipped:2
The content read from file:§å®¶å¥½
```

읽어 온 내용이 깨진 문자로 바뀐 것을 분명하게 볼 수 있습니다.

그래서 I/O 스트림은 아예 문자를 직접 다루는 인터페이스를 제공하여, 평소 문자를 스트림으로 다루기 편하게 해 줍니다. 오디오 파일이나 이미지 같은 미디어 파일은 바이트 스트림이 좋고, 문자가 관련된 경우에는 문자 스트림이 좋습니다.

`Reader`와 `Writer`는 문자를 다루는 데 사용합니다. 바이트 스트림과 문자 스트림 사이를 변환할 때는 `Charset`으로 인코딩을 지정해야 합니다. 인코딩을 명시하지 않은 변환 클래스는 JVM의 기본 문자셋을 사용합니다.

Unicode 자체는 문자셋일 뿐이며 각 문자에 고유한 숫자 번호를 부여할 뿐 구체적인 저장 방식을 규정하지 않습니다. UTF-8, UTF-16, UTF-32는 모두 Unicode의 인코딩 방식이며, Unicode 문자를 표현하는 데 서로 다른 바이트 수를 사용합니다. 예를 들어 UTF-8에서는 영문이 1바이트, 중국어(한자)가 3바이트를 차지합니다.

### Reader(문자 입력 스트림)

`Reader`는 원천(보통 파일)에서 데이터(문자 정보)를 메모리로 읽어 들이는 데 사용하며, `java.io.Reader` 추상 클래스는 모든 문자 입력 스트림의 부모 클래스입니다.

`Reader`는 텍스트를 읽는 데, `InputStream`은 원시 바이트를 읽는 데 사용합니다.

`Reader`의 주요 메서드는 다음과 같습니다.

- `read()`: 입력 스트림에서 문자 하나를 읽습니다.
- `read(char[] cbuf)`: 입력 스트림에서 몇 개의 문자를 읽어 문자 배열 `cbuf`에 저장하며, `read(cbuf, 0, cbuf.length)`와 같습니다.
- `read(char[] cbuf, int off, int len)`: `read(char[] cbuf)` 메서드에 `off` 파라미터(오프셋)와 `len` 파라미터(읽을 최대 문자 수)를 추가한 것입니다.
- `skip(long n)`: 입력 스트림에서 n개의 문자를 건너뛰고, 실제로 건너뛴 문자 수를 반환합니다.
- `close()`: 입력 스트림을 닫고 관련 시스템 자원을 해제합니다.

`InputStreamReader`는 바이트 스트림을 문자 스트림으로 변환하는 다리 역할을 하며, 그 하위 클래스인 `FileReader`는 이를 기반으로 감싼 것으로 문자 파일을 직접 다룰 수 있습니다.

```java
// 바이트 스트림을 문자 스트림으로 변환하는 다리
public class InputStreamReader extends Reader {
}
// 문자 파일을 읽는 데 사용
public class FileReader extends InputStreamReader {
}
```

`FileReader` 코드 예제:

```java
try (FileReader fileReader = new FileReader("input.txt");) {
    int content;
    long skip = fileReader.skip(3);
    System.out.println("The actual number of characters skipped:" + skip);
    System.out.print("The content read from file:");
    while ((content = fileReader.read()) != -1) {
        System.out.print((char) content);
    }
} catch (IOException e) {
    e.printStackTrace();
}
```

`input.txt` 파일 내용:

![](https://oss.javaguide.cn/github/javaguide/java/image-20220419154632551.png)

출력:

```plain
The actual number of characters skipped:3
The content read from file:저는 Guide입니다.
```

### Writer(문자 출력 스트림)

`Writer`는 데이터(문자 정보)를 목적지(보통 파일)에 쓰는 데 사용하며, `java.io.Writer` 추상 클래스는 모든 문자 출력 스트림의 부모 클래스입니다.

`Writer`의 주요 메서드는 다음과 같습니다.

- `write(int c)`: 문자 하나를 씁니다.
- `write(char[] cbuf)`: 문자 배열 `cbuf`를 쓰며, `write(cbuf, 0, cbuf.length)`와 같습니다.
- `write(char[] cbuf, int off, int len)`: `write(char[] cbuf)` 메서드에 `off` 파라미터(오프셋)와 `len` 파라미터(쓸 문자 수)를 추가한 것입니다.
- `write(String str)`: 문자열을 쓰며, `write(str, 0, str.length())`와 같습니다.
- `write(String str, int off, int len)`: `write(String str)` 메서드에 `off` 파라미터(오프셋)와 `len` 파라미터(쓸 문자 수)를 추가한 것입니다.
- `append(CharSequence csq)`: 지정한 문자 시퀀스를 지정한 `Writer` 객체에 덧붙이고 그 `Writer` 객체를 반환합니다.
- `append(char c)`: 지정한 문자를 지정한 `Writer` 객체에 덧붙이고 그 `Writer` 객체를 반환합니다.
- `flush()`: 이 출력 스트림을 비워 버퍼에 남아 있는 모든 출력 문자를 강제로 내보냅니다.
- `close()`: 출력 스트림을 닫고 관련 시스템 자원을 해제합니다.

`OutputStreamWriter`는 문자 스트림을 바이트 스트림으로 변환하는 다리 역할을 하며, 그 하위 클래스인 `FileWriter`는 이를 기반으로 감싼 것으로 문자를 파일에 직접 쓸 수 있습니다.

```java
// 문자 스트림을 바이트 스트림으로 변환하는 다리
public class OutputStreamWriter extends Writer {
}
// 문자를 파일에 쓰는 데 사용
public class FileWriter extends OutputStreamWriter {
}
```

`FileWriter` 코드 예제:

```java
try (Writer output = new FileWriter("output.txt")) {
    output.write("안녕하세요, 저는 Guide입니다.");
} catch (IOException e) {
    e.printStackTrace();
}
```

출력 결과:

![](https://oss.javaguide.cn/github/javaguide/java/image-20220419155802288.png)

## 바이트 버퍼 스트림

IO 작업은 성능을 많이 소모합니다. 버퍼 스트림은 데이터를 버퍼에 적재한 뒤 한 번에 여러 바이트를 읽고 쓰므로, 잦은 IO 작업을 피하고 스트림의 전송 효율을 높입니다.

바이트 버퍼 스트림은 데코레이터 패턴을 사용해 `InputStream`과 `OutputStream` 하위 클래스 객체의 기능을 강화합니다.

예를 들어 `BufferedInputStream`(바이트 버퍼 입력 스트림)으로 `FileInputStream`의 기능을 강화할 수 있습니다.

```java
// BufferedInputStream 객체 생성
BufferedInputStream bufferedInputStream = new BufferedInputStream(new FileInputStream("input.txt"));
```

바이트 스트림과 바이트 버퍼 스트림의 성능 차이는 주로 둘 다 `write(int b)`와 `read()`처럼 한 번에 한 바이트만 읽는 메서드를 호출할 때 나타납니다. 바이트 버퍼 스트림은 내부에 버퍼(바이트 배열)가 있기 때문에 읽어 들인 바이트를 먼저 버퍼에 저장해 두어 IO 횟수를 크게 줄이고 읽기 효율을 높입니다.

`write(int b)`와 `read()` 메서드를 사용해 바이트 스트림과 바이트 버퍼 스트림으로 `524.9 mb`짜리 PDF 파일을 복사했을 때의 소요 시간 비교는 다음과 같습니다.

```plain
버퍼 스트림으로 PDF 파일 복사 총 소요 시간:15428 밀리초
일반 바이트 스트림으로 PDF 파일 복사 총 소요 시간:2555062 밀리초
```

두 방식의 소요 시간 차이가 매우 크며, 버퍼 스트림의 소요 시간은 바이트 스트림의 1/165입니다.

테스트 코드는 다음과 같습니다.

```java
@Test
void copy_pdf_to_another_pdf_buffer_stream() {
    // 시작 시간 기록
    long start = System.currentTimeMillis();
    try (BufferedInputStream bis = new BufferedInputStream(new FileInputStream("컴퓨터 시스템 깊이 이해하기.pdf"));
         BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream("컴퓨터 시스템 깊이 이해하기-사본.pdf"))) {
        int content;
        while ((content = bis.read()) != -1) {
            bos.write(content);
        }
    } catch (IOException e) {
        e.printStackTrace();
    }
    // 종료 시간 기록
    long end = System.currentTimeMillis();
    System.out.println("버퍼 스트림으로 PDF 파일 복사 총 소요 시간:" + (end - start) + " 밀리초");
}

@Test
void copy_pdf_to_another_pdf_stream() {
    // 시작 시간 기록
    long start = System.currentTimeMillis();
    try (FileInputStream fis = new FileInputStream("컴퓨터 시스템 깊이 이해하기.pdf");
         FileOutputStream fos = new FileOutputStream("컴퓨터 시스템 깊이 이해하기-사본.pdf")) {
        int content;
        while ((content = fis.read()) != -1) {
            fos.write(content);
        }
    } catch (IOException e) {
        e.printStackTrace();
    }
    // 종료 시간 기록
    long end = System.currentTimeMillis();
    System.out.println("일반 스트림으로 PDF 파일 복사 총 소요 시간:" + (end - start) + " 밀리초");
}
```

`read(byte b[])`와 `write(byte b[], int off, int len)`처럼 바이트 배열을 한 번에 쓰는 메서드를 호출한다면, 바이트 배열의 크기가 적당하기만 하면 둘의 성능 차이는 사실 크지 않아 거의 무시할 수 있습니다.

이번에는 `read(byte b[])`와 `write(byte b[], int off, int len)` 메서드를 사용해 바이트 스트림과 바이트 버퍼 스트림으로 524.9 mb짜리 PDF 파일을 복사했을 때의 소요 시간 비교는 다음과 같습니다.

```plain
버퍼 스트림으로 PDF 파일 복사 총 소요 시간:695 밀리초
일반 바이트 스트림으로 PDF 파일 복사 총 소요 시간:989 밀리초
```

두 방식의 소요 시간 차이는 크지 않으며, 버퍼 스트림의 성능이 아주 약간 더 좋습니다.

테스트 코드는 다음과 같습니다.

```java
@Test
void copy_pdf_to_another_pdf_with_byte_array_buffer_stream() {
    // 시작 시간 기록
    long start = System.currentTimeMillis();
    try (BufferedInputStream bis = new BufferedInputStream(new FileInputStream("컴퓨터 시스템 깊이 이해하기.pdf"));
         BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream("컴퓨터 시스템 깊이 이해하기-사본.pdf"))) {
        int len;
        byte[] bytes = new byte[4 * 1024];
        while ((len = bis.read(bytes)) != -1) {
            bos.write(bytes, 0, len);
        }
    } catch (IOException e) {
        e.printStackTrace();
    }
    // 종료 시간 기록
    long end = System.currentTimeMillis();
    System.out.println("버퍼 스트림으로 PDF 파일 복사 총 소요 시간:" + (end - start) + " 밀리초");
}

@Test
void copy_pdf_to_another_pdf_with_byte_array_stream() {
    // 시작 시간 기록
    long start = System.currentTimeMillis();
    try (FileInputStream fis = new FileInputStream("컴퓨터 시스템 깊이 이해하기.pdf");
         FileOutputStream fos = new FileOutputStream("컴퓨터 시스템 깊이 이해하기-사본.pdf")) {
        int len;
        byte[] bytes = new byte[4 * 1024];
        while ((len = fis.read(bytes)) != -1) {
            fos.write(bytes, 0, len);
        }
    } catch (IOException e) {
        e.printStackTrace();
    }
    // 종료 시간 기록
    long end = System.currentTimeMillis();
    System.out.println("일반 스트림으로 PDF 파일 복사 총 소요 시간:" + (end - start) + " 밀리초");
}
```

### BufferedInputStream(바이트 버퍼 입력 스트림)

`BufferedInputStream`은 원천(보통 파일)에서 데이터(바이트 정보)를 메모리로 읽어 들일 때, 매번 하위 계층에서 바이트를 하나씩 읽지 않고 한 묶음의 바이트를 먼저 내부 버퍼에 저장한 뒤 내부 버퍼에서 바이트를 하나씩 읽습니다. 이렇게 IO 횟수를 크게 줄여 읽기 효율을 높입니다.

`BufferedInputStream`은 내부에 버퍼를 유지하는데, 이 버퍼는 실제로 바이트 배열입니다. 이는 `BufferedInputStream` 소스 코드를 읽어 보면 알 수 있습니다.

```java
public
class BufferedInputStream extends FilterInputStream {
    // 내부 버퍼 배열
    protected volatile byte buf[];
    // 버퍼의 기본 크기
    private static int DEFAULT_BUFFER_SIZE = 8192;
    // 기본 버퍼 크기 사용
    public BufferedInputStream(InputStream in) {
        this(in, DEFAULT_BUFFER_SIZE);
    }
    // 버퍼 크기 직접 지정
    public BufferedInputStream(InputStream in, int size) {
        super(in);
        if (size <= 0) {
            throw new IllegalArgumentException("Buffer size <= 0");
        }
        buf = new byte[size];
    }
}
```

버퍼 크기는 기본적으로 **8192** 바이트입니다. 물론 `BufferedInputStream(InputStream in, int size)` 생성자로 버퍼 크기를 직접 지정할 수도 있습니다.

### BufferedOutputStream(바이트 버퍼 출력 스트림)

`BufferedOutputStream`은 데이터(바이트 정보)를 목적지(보통 파일)에 쓸 때, 매번 바이트 하나를 하위 목적지에 쓰지 않고 쓸 바이트를 먼저 내부 버퍼에 하나씩 저장한 뒤 버퍼의 데이터를 하위 출력 스트림에 일괄적으로 씁니다. 이렇게 IO 횟수를 크게 줄여 쓰기 효율을 높입니다.

```java
try (BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream("output.txt"))) {
    byte[] array = "JavaGuide".getBytes();
    bos.write(array);
} catch (IOException e) {
    e.printStackTrace();
}
```

`BufferedInputStream`과 마찬가지로 `BufferedOutputStream`도 내부에 버퍼를 유지하며, 이 버퍼의 크기 역시 **8192** 바이트입니다.

## 문자 버퍼 스트림

`BufferedReader`(문자 버퍼 입력 스트림)와 `BufferedWriter`(문자 버퍼 출력 스트림)는 `BufferedInputStream`(바이트 버퍼 입력 스트림), `BufferedOutputStream`(바이트 버퍼 출력 스트림)과 비슷하지만, 앞의 두 클래스는 내부에서 문자 버퍼를 유지하여 문자 정보를 다룹니다.

## 프린트 스트림

아래 코드는 모두 자주 사용해 보셨죠?

```java
System.out.print("Hello!");
System.out.println("Hello!");
```

`System.out`은 실제로 `PrintStream` 객체를 얻는 데 쓰이며, `print` 메서드는 실제로 `PrintStream` 객체의 `write` 메서드를 호출합니다.

`PrintStream`은 바이트 프린트 스트림에 속하며, 이에 대응하는 것이 `PrintWriter`(문자 프린트 스트림)입니다. `PrintStream`은 `OutputStream`의 하위 클래스이고 `PrintWriter`는 `Writer`의 하위 클래스입니다.

```java
public class PrintStream extends FilterOutputStream
    implements Appendable, Closeable {
}
public class PrintWriter extends Writer {
}
```

## 랜덤 액세스 스트림

여기서 소개하는 랜덤 액세스 스트림은 파일의 임의 위치로 자유롭게 이동해 읽고 쓸 수 있는 `RandomAccessFile`을 말합니다.

`RandomAccessFile`의 생성자는 다음과 같으며, `mode`(읽기/쓰기 모드)를 지정할 수 있습니다.

```java
// openAndDelete 파라미터는 기본값이 false로, 파일을 열고 이 파일은 삭제되지 않음을 의미
public RandomAccessFile(File file, String mode)
    throws FileNotFoundException {
    this(file, mode, false);
}
// private 메서드
private RandomAccessFile(File file, String mode, boolean openAndDelete)  throws FileNotFoundException{
  // 대부분의 코드는 생략
}
```

읽기/쓰기 모드는 주로 다음 네 가지가 있습니다.

- `r`: 읽기 전용 모드.
- `rw`: 읽기/쓰기 모드.
- `rws`: `rw`와 달리 "파일 내용" 또는 "메타데이터"의 변경 사항을 외부 저장 장치에 동기적으로 반영합니다.
- `rwd`: `rw`와 달리 "파일 내용"의 변경 사항을 외부 저장 장치에 동기적으로 반영합니다.

파일 내용은 파일에 실제로 저장된 데이터를 가리키고, 메타데이터는 파일의 크기 정보, 생성 및 수정 시간처럼 파일 속성을 설명하는 데이터입니다.

`RandomAccessFile`에는 다음에 쓰거나 읽을 바이트의 위치를 나타내는 파일 포인터가 있습니다. `RandomAccessFile`의 `seek(long pos)` 메서드로 파일 포인터의 오프셋(파일 시작에서 `pos`바이트 떨어진 위치)을 설정할 수 있습니다. 파일 포인터의 현재 위치를 얻고 싶다면 `getFilePointer()` 메서드를 사용하면 됩니다.

`RandomAccessFile` 코드 예제:

```java
RandomAccessFile randomAccessFile = new RandomAccessFile(new File("input.txt"), "rw");
System.out.println("읽기 전 오프셋:" + randomAccessFile.getFilePointer() + ",현재 읽은 문자" + (char) randomAccessFile.read() + ",읽은 후 오프셋:" + randomAccessFile.getFilePointer());
// 포인터의 현재 오프셋은 6
randomAccessFile.seek(6);
System.out.println("읽기 전 오프셋:" + randomAccessFile.getFilePointer() + ",현재 읽은 문자" + (char) randomAccessFile.read() + ",읽은 후 오프셋:" + randomAccessFile.getFilePointer());
// 오프셋 7 위치부터 뒤로 바이트 데이터를 씀
randomAccessFile.write(new byte[]{'H', 'I', 'J', 'K'});
// 포인터의 현재 오프셋은 0, 시작 위치로 되돌아감
randomAccessFile.seek(0);
System.out.println("읽기 전 오프셋:" + randomAccessFile.getFilePointer() + ",현재 읽은 문자" + (char) randomAccessFile.read() + ",읽은 후 오프셋:" + randomAccessFile.getFilePointer());
```

`input.txt` 파일 내용:

![](https://oss.javaguide.cn/github/javaguide/java/image-20220421162050158.png)

출력:

```plain
읽기 전 오프셋:0,현재 읽은 문자A,읽은 후 오프셋:1
읽기 전 오프셋:6,현재 읽은 문자G,읽은 후 오프셋:7
읽기 전 오프셋:0,현재 읽은 문자A,읽은 후 오프셋:1
```

`input.txt` 파일 내용은 `ABCDEFGHIJK`로 바뀝니다.

`RandomAccessFile`의 `write` 메서드는 객체를 쓸 때 해당 위치에 이미 데이터가 있으면 그 데이터를 덮어씁니다.

```java
RandomAccessFile randomAccessFile = new RandomAccessFile(new File("input.txt"), "rw");
randomAccessFile.write(new byte[]{'H', 'I', 'J', 'K'});
```

위 프로그램을 실행하기 전에 `input.txt` 파일 내용이 `ABCD`였다고 가정하면, 실행 후에는 `HIJK`로 바뀝니다.

`RandomAccessFile`의 비교적 흔한 활용 사례는 대용량 파일의 **이어 올리기(Resumable Upload)** 구현입니다. 이어 올리기란 무엇일까요? 간단히 말해 파일 업로드가 중간에 멈추거나(예: 네트워크 문제) 실패했을 때 처음부터 다시 올리지 않고, 아직 업로드에 성공하지 못한 파일 조각만 업로드하면 되는 방식입니다. 파일 조각 업로드(먼저 파일을 여러 조각으로 나눕니다)는 이어 올리기의 기반입니다.

`RandomAccessFile`을 사용하면 파일 조각을 병합할 수 있으며, 예제 코드는 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/io/20210609164749122.png)

`RandomAccessFile`의 구현은 `FileDescriptor`(파일 디스크립터)와 `FileChannel`(메모리 매핑 파일)에 의존합니다.
