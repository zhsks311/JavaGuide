---
title: Java 매직 클래스 Unsafe 상세 설명
description: Java 매직 클래스 Unsafe를 깊이 있게 분석합니다. Unsafe의 직접 메모리 조작, CAS 원자 연산, 객체 인스턴스화 등 저수준 기능을 설명하고, JUC 동시성 유틸리티 클래스의 구현 원리와 사용 시 위험을 이해합니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Unsafe 클래스,메모리 조작,CAS 원자 연산,오프힙 메모리,다이렉트 메모리,sun.misc.Unsafe,JUC 하위 구현
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/unsafe.md

> 이 글은 아래 두 편의 훌륭한 글을 바탕으로 정리하고 보완한 것입니다.
>
> - [Java 매직 클래스: Unsafe 활용 해설 - 메이퇀 기술팀 - 2019 (중국어 글)](https://tech.meituan.com/2019/02/14/talk-about-java-magic-class-unsafe.html)
> - [Java의 양날의 검, Unsafe 클래스 상세 설명 - 마눙찬상 - 2021 (중국어 글)](https://xie.infoq.cn/article/8b6ed4195e475bfb32dacc5cb)

<!-- markdownlint-disable MD024 -->

JUC 소스 코드를 읽어 본 분이라면 많은 동시성 유틸리티 클래스가 `Unsafe`라는 클래스를 호출한다는 것을 분명 발견했을 것입니다.

그렇다면 이 클래스는 주로 무엇에 쓰이고, 어떤 사용 시나리오가 있을까요? 이 글에서 확실히 알려 드리겠습니다!

## Unsafe 소개

`Unsafe`는 `sun.misc` 패키지에 있는 클래스로, 시스템 메모리 리소스에 직접 접근하거나 메모리 리소스를 직접 관리하는 등 저수준의 안전하지 않은 작업을 수행하는 메서드를 주로 제공합니다. 이 메서드들은 Java의 실행 효율을 높이고 Java 언어의 하위 리소스 조작 능력을 강화하는 데 큰 역할을 했습니다. 하지만 `Unsafe` 클래스 덕분에 Java 언어가 C 언어의 포인터처럼 메모리 공간을 조작할 수 있게 되면서, 프로그램에서 포인터 관련 문제가 발생할 위험도 분명 커졌습니다. 프로그램에서 `Unsafe` 클래스를 과도하게 또는 잘못 사용하면 오류가 발생할 확률이 높아지고, 안전한 언어인 Java가 더 이상 "안전"하지 않게 되므로 `Unsafe`는 반드시 신중하게 사용해야 합니다.

또한 `Unsafe`가 제공하는 이 기능들의 구현은 네이티브 메서드(Native Method)에 의존합니다. 네이티브 메서드는 Java에서 다른 프로그래밍 언어로 작성한 메서드라고 볼 수 있습니다. 네이티브 메서드는 **`native`** 키워드로 수식하며, Java 코드에서는 메서드 선언부만 두고 실제 구현은 **네이티브 코드**에 맡깁니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/unsafe/image-20220717115231125.png)

**왜 네이티브 메서드를 사용할까요?**

1. Java에는 없는 운영체제 의존적인 기능이 필요한 경우입니다. Java는 크로스 플랫폼을 구현하면서도 하위 계층을 제어해야 하므로 다른 언어의 도움이 필요합니다.
2. 다른 언어로 이미 구현된 기존 기능을 Java에서 직접 호출해 사용할 수 있습니다.
3. 프로그램이 시간에 민감하거나 성능 요구가 매우 높을 때는 C/C++, 심지어 어셈블리 같은 더 저수준의 언어를 사용할 필요가 있습니다.

JUC 패키지의 많은 동시성 유틸리티 클래스는 동시성 메커니즘을 구현할 때 네이티브 메서드를 호출하며, 이를 통해 Java 런타임의 경계를 넘어 운영체제 하위 계층의 일부 기능에 접근할 수 있습니다. 같은 네이티브 메서드라도 운영체제마다 구현 방식이 다를 수 있지만, 사용자에게는 투명하며 결국 같은 결과를 얻게 됩니다.

## Unsafe 생성

`sun.misc.Unsafe`의 소스 코드 일부는 다음과 같습니다.

```java
public final class Unsafe {
  // 싱글톤 객체
  private static final Unsafe theUnsafe;
  ......
  private Unsafe() {
  }
  @CallerSensitive
  public static Unsafe getUnsafe() {
    Class var0 = Reflection.getCallerClass();
    // 부트스트랩 클래스 로더 `BootstrapClassLoader`가 로드한 경우에만 유효
    if(!VM.isSystemDomainLoader(var0.getClassLoader())) {
      throw new SecurityException("Unsafe");
    } else {
      return theUnsafe;
    }
  }
}
```

`Unsafe` 클래스는 싱글톤으로 구현되어 있으며, 정적 메서드 `getUnsafe`로 `Unsafe` 인스턴스를 얻을 수 있습니다. 얼핏 보기에는 이 메서드로 `Unsafe` 인스턴스를 얻을 수 있을 것 같습니다. 하지만 이 정적 메서드를 직접 호출하면 `SecurityException` 예외가 발생합니다.

```bash
Exception in thread "main" java.lang.SecurityException: Unsafe
 at sun.misc.Unsafe.getUnsafe(Unsafe.java:90)
 at com.cn.test.GetUnsafeTest.main(GetUnsafeTest.java:12)
```

**`public static` 메서드인데 왜 직접 호출할 수 없을까요?**

`getUnsafe` 메서드 안에서 호출자의 `classLoader`를 검사해, 현재 클래스가 `Bootstrap classLoader`에 의해 로드되었는지 판단하고, 아니라면 `SecurityException` 예외를 던지기 때문입니다. 즉 부트스트랩 클래스 로더가 로드한 클래스만 Unsafe 클래스의 메서드를 호출할 수 있으며, 이를 통해 신뢰할 수 없는 코드에서 이 메서드들이 호출되는 것을 막습니다.

**왜 Unsafe 클래스의 사용을 이렇게까지 신중하게 제한할까요?**

`Unsafe`가 제공하는 기능은 지나치게 저수준(시스템 메모리 리소스 직접 접근, 메모리 리소스 직접 관리 등)이라 안전상의 위험도 크고, 잘못 사용하면 매우 심각한 문제가 쉽게 발생하기 때문입니다.

**`Unsafe` 클래스를 꼭 쓰고 싶다면 인스턴스는 어떻게 얻어야 할까요?**

여기서는 실현 가능한 두 가지 방법을 소개합니다.

1. 리플렉션으로 Unsafe 클래스 안에 이미 인스턴스화되어 있는 싱글톤 객체 `theUnsafe`를 얻습니다.

```java
private static Unsafe reflectGetUnsafe() {
    try {
      Field field = Unsafe.class.getDeclaredField("theUnsafe");
      field.setAccessible(true);
      return (Unsafe) field.get(null);
    } catch (Exception e) {
      log.error(e.getMessage(), e);
      return null;
    }
}
```

2. `getUnsafe` 메서드의 사용 제한 조건에서 출발해, Java 명령줄 옵션 `-Xbootclasspath/a`로 Unsafe 관련 메서드를 호출하는 클래스 A가 들어 있는 jar 경로를 기본 bootstrap 경로에 추가합니다. 이렇게 하면 A가 부트스트랩 클래스 로더에 의해 로드되므로 `Unsafe.getUnsafe` 메서드로 Unsafe 인스턴스를 안전하게 얻을 수 있습니다.

```bash
java -Xbootclasspath/a: ${path}   // path는 Unsafe 관련 메서드를 호출하는 클래스가 들어 있는 jar 경로
```

## Unsafe 기능

개괄적으로 말하면, `Unsafe` 클래스가 구현하는 기능은 다음 8가지로 나눌 수 있습니다.

1. 메모리 조작
2. 메모리 배리어
3. 객체 조작
4. 데이터 조작
5. CAS 연산
6. 스레드 스케줄링
7. Class 조작
8. 시스템 정보

### 메모리 조작

#### 소개

C나 C++을 써 본 프로그래머라면 메모리 조작이 낯설지 않겠지만, Java에서는 메모리를 직접 조작할 수 없으며 객체 메모리의 할당과 회수는 모두 JVM이 알아서 처리합니다. 하지만 `Unsafe`에서는 다음 인터페이스로 메모리를 직접 조작할 수 있습니다.

```java
//새로운 네이티브 공간 할당
public native long allocateMemory(long bytes);
//메모리 공간 크기 재조정
public native long reallocateMemory(long address, long bytes);
//메모리를 지정한 값으로 설정
public native void setMemory(Object o, long offset, long bytes, byte value);
//메모리 복사
public native void copyMemory(Object srcBase, long srcOffset,Object destBase, long destOffset,long bytes);
//메모리 해제
public native void freeMemory(long address);
```

다음 코드로 테스트해 보겠습니다.

```java
private void memoryTest() {
    int size = 4;
    // 1. 초기 메모리 할당
    long oldAddr = unsafe.allocateMemory(size);
    System.out.println("Initial address: " + oldAddr);

    // 2. 초기 메모리에 데이터 쓰기
    unsafe.putInt(oldAddr, 16843009); // 0x01010101 쓰기
    System.out.println("Value at oldAddr: " + unsafe.getInt(oldAddr));

    // 3. 메모리 재할당
    long newAddr = unsafe.reallocateMemory(oldAddr, size * 2);
    System.out.println("New address: " + newAddr);

    // 4. reallocateMemory가 이미 oldAddr의 데이터를 newAddr로 복사함
    // 따라서 newAddr의 앞 4바이트는 oldAddr의 내용과 같아야 함
    System.out.println("Value at newAddr (first 4 bytes): " + unsafe.getInt(newAddr));

    // 핵심: 이후 모든 작업은 newAddr 기준으로 해야 하며, oldAddr은 이미 무효!
    try {
        // 5. 새 메모리 블록의 뒷부분에 새 데이터 쓰기
        unsafe.putInt(newAddr + size, 33686018); // 0x02020202 쓰기

        // 6. 전체 8바이트 long 값 읽기
        System.out.println("Value at newAddr (full 8 bytes): " + unsafe.getLong(newAddr));

    } finally {
        // 7. 마지막으로 유효한 메모리 주소만 해제
        unsafe.freeMemory(newAddr);
        // freeMemory(oldAddr)를 시도하면 double free 오류가 발생함!
    }
}
```

먼저 출력 결과를 보겠습니다.

```plain
Initial address: 140467048086752
Value at oldAddr: 16843009
New address: 140467048086752
Value at newAddr (first 4 bytes): 16843009
Value at newAddr (full 8 bytes): 144680345659310337
```

`reallocateMemory`의 동작은 C 언어의 realloc 함수와 비슷하며, 데이터를 옮기지 않고 메모리 블록을 확장하거나 축소하려고 시도합니다. 동작은 크게 두 가지 경우입니다.

1. **제자리 확장**: 현재 메모리 블록 뒤에 연속된 여유 공간이 충분하면 `reallocateMemory`는 원래 주소에서 바로 메모리를 확장하고 원래 주소를 반환합니다.
2. **다른 위치로의 확장**: 현재 메모리 블록 뒤의 공간이 부족하면 충분히 큰 새 메모리 영역을 찾아 기존 데이터를 복사한 뒤, 기존 메모리 주소를 해제하고 새 주소를 반환합니다.

**이번 실행 결과를 바탕으로 다음과 같이 분석할 수 있습니다.**

**1단계: 초기 할당과 쓰기**

- `unsafe.allocateMemory(size)`는 4바이트의 오프힙 메모리를 할당했고, 주소는 `140467048086752`입니다.
- `unsafe.putInt(oldAddr, 16843009)`는 해당 주소에 int 값 `16843009`를 썼으며, 16진수로는 `0x01010101`입니다. `getInt`가 올바르게 읽었으므로 쓰기가 성공했음을 알 수 있습니다.

**2단계: 제자리 메모리 확장**

- `long newAddr = unsafe.reallocateMemory(oldAddr, size * 2)`는 메모리 블록을 8바이트로 확장하려고 시도합니다.
- 출력된 New address: `140467048086752`를 보면 `newAddr`와 `oldAddr`의 값이 **완전히 같습니다**.
- 이는 이번 작업이 "제자리 확장"을 일으켰다는 뜻입니다. 시스템이 원래 주소 `140467048086752` 뒤에서 충분한 공간을 찾아 메모리 블록을 바로 8바이트로 확장한 것입니다. 이 과정에서 기존 주소 `oldAddr`는 여전히 유효하며 곧 `newAddr`이고, 데이터도 이동하지 않았습니다.

**3단계: 데이터 검증과 새 데이터 쓰기**

- `unsafe.getInt(newAddr)`로 앞 4바이트를 다시 읽으면 결과는 여전히 `16843009`이므로 원래 데이터가 온전함이 확인됩니다.
- `unsafe.putInt(newAddr + size, 33686018)`은 확장된 뒤쪽 4바이트(오프셋 4)에 새 int 값 `33686018`(16진수 `0x02020202`)을 썼습니다.

**4단계: 전체 데이터 읽기**

- `unsafe.getLong(newAddr)`는 시작 주소에서 long 값(8바이트)을 읽습니다. 이때 메모리의 8바이트 내용은 `0x01010101`(낮은 주소)과 `0x02020202`(높은 주소)를 이어 붙인 것입니다.
- 리틀 엔디언(Little-Endian) 머신에서는 이 8바이트가 메모리에서 16진수 `0x0202020201010101`로 해석됩니다.
- 이 16진수를 10진수로 변환하면 정확히 `144680345659310337`이 됩니다. 이것이 최종 출력 결과를 완벽하게 설명해 줍니다.

**5단계: 안전한 메모리 해제**

- `finally` 블록에서 `unsafe.freeMemory(newAddr)`가 8바이트 메모리 블록 전체를 안전하게 해제했습니다.
- 이번에는 제자리 확장(`oldAddr == newAddr`)이었기 때문에, 실수로 `freeMemory(oldAddr)`를 한 줄 더 써도 이중 해제라는 심각한 오류가 발생합니다.

#### 대표적인 활용

`DirectByteBuffer`는 Java에서 오프힙 메모리를 구현하는 중요한 클래스로, 통신 과정에서 버퍼 풀로 흔히 쓰이며 Netty, MINA 같은 NIO 프레임워크에서 널리 활용됩니다. `DirectByteBuffer`의 오프힙 메모리 생성, 사용, 소멸 로직은 모두 Unsafe가 제공하는 오프힙 메모리 API로 구현됩니다.

**왜 오프힙 메모리를 사용할까요?**

- 가비지 컬렉션 중단 시간(pause)이 개선됩니다. 오프힙 메모리는 JVM이 아니라 운영체제가 직접 관리하므로, 오프힙 메모리를 사용하면 힙 내 메모리 규모를 작게 유지할 수 있습니다. 그 결과 GC 시 회수로 인한 중단이 애플리케이션에 미치는 영향이 줄어듭니다.
- 프로그램의 I/O 작업 성능이 향상됩니다. 보통 I/O 통신 과정에서는 힙 내 메모리에서 오프힙 메모리로 데이터를 복사하는 작업이 발생하므로, 메모리 간 데이터 복사가 빈번하고 수명이 짧은 임시 데이터는 오프힙 메모리에 저장하는 것이 좋습니다.

아래 코드는 `DirectByteBuffer` 생성자입니다. `DirectByteBuffer`를 만들 때 `Unsafe.allocateMemory`로 메모리를 할당하고 `Unsafe.setMemory`로 메모리를 초기화한 다음, `DirectByteBuffer` 객체의 가비지 컬렉션을 추적하는 `Cleaner` 객체를 생성합니다. 이를 통해 `DirectByteBuffer`가 가비지 컬렉션될 때 할당된 오프힙 메모리도 함께 해제됩니다.

```java
DirectByteBuffer(int cap) {                   // package-private

    super(-1, 0, cap, cap);
    boolean pa = VM.isDirectMemoryPageAligned();
    int ps = Bits.pageSize();
    long size = Math.max(1L, (long)cap + (pa ? ps : 0));
    Bits.reserveMemory(size, cap);

    long base = 0;
    try {
        // 메모리를 할당하고 기준 주소를 반환
        base = unsafe.allocateMemory(size);
    } catch (OutOfMemoryError x) {
        Bits.unreserveMemory(size, cap);
        throw x;
    }
    // 메모리 초기화
    unsafe.setMemory(base, size, (byte) 0);
    if (pa && (base % ps != 0)) {
        // Round up to page boundary
        address = base + ps - (base & (ps - 1));
    } else {
        address = base;
    }
    // DirectByteBuffer 객체의 가비지 컬렉션을 추적해 오프힙 메모리를 해제
    cleaner = Cleaner.create(this, new Deallocator(base, size, cap));
    att = null;
}
```

### 메모리 배리어

#### 소개

메모리 배리어를 소개하기에 앞서, 컴파일러와 CPU는 프로그램의 출력 결과가 같다는 것을 보장하는 범위에서 명령어 최적화 관점의 성능 향상을 위해 코드를 재정렬(reordering)한다는 점을 알아야 합니다. 그런데 명령어 재정렬은 CPU의 고속 캐시와 메모리의 데이터가 일치하지 않는 좋지 않은 결과를 낳을 수 있으며, 메모리 배리어(`Memory Barrier`)는 배리어 양쪽의 명령어 재정렬을 막아 컴파일러와 하드웨어의 잘못된 최적화를 피하게 해 줍니다.

하드웨어 수준에서 메모리 배리어는 CPU가 코드 재정렬을 막기 위해 제공하는 명령어이며, 하드웨어 플랫폼마다 메모리 배리어를 구현하는 방법은 다를 수 있습니다. Java 8에서는 메모리 배리어 함수 3개가 도입되었는데, 이 함수들은 운영체제 하위 계층의 차이를 감추고 코드에서 정의할 수 있게 하며, 메모리 배리어 명령어는 JVM이 일괄적으로 생성해 메모리 배리어 기능을 구현합니다.

`Unsafe`는 메모리 배리어와 관련된 다음 세 가지 메서드를 제공합니다.

```java
//메모리 배리어, load 연산의 재정렬 금지. 배리어 앞의 load 연산은 배리어 뒤로, 배리어 뒤의 load 연산은 배리어 앞으로 재정렬될 수 없음
public native void loadFence();
//메모리 배리어, store 연산의 재정렬 금지. 배리어 앞의 store 연산은 배리어 뒤로, 배리어 뒤의 store 연산은 배리어 앞으로 재정렬될 수 없음
public native void storeFence();
//메모리 배리어, load, store 연산의 재정렬 금지
public native void fullFence();
```

메모리 배리어가 제약하는 것은 지정된 메모리 접근 사이의 재정렬과 가시성 의미(semantics)이며, "CPU 캐시를 비우는 것"이나 모든 데이터를 메인 메모리에서 다시 읽도록 강제하는 것과는 같지 않습니다. `loadFence()`는 읽기 측의 순서 제약만 제공하며, 그것만으로는 두 개의 일반 필드 접근 사이에 Java 메모리 모델의 `happens-before` 관계를 만들 수 없습니다.

따라서 "일반 `boolean` 필드 + `loadFence()`"로 `volatile`을 대체해 스레드 간 가시성을 보장해서는 안 됩니다. 공유 플래그에는 `volatile`, 락, 또는 읽기·쓰기 접근 모드가 서로 맞는 `VarHandle` 같은 동기화 메커니즘을 써야 합니다. 그렇지 않으면 코드에는 여전히 데이터 경쟁(data race)이 존재하며, 읽는 스레드가 쓰기를 관찰한다는 보장이 없습니다.

#### 대표적인 활용

Java 8에는 락의 새로운 메커니즘인 `StampedLock`이 도입되었는데, 이는 읽기-쓰기 락의 개선 버전으로 볼 수 있습니다. `StampedLock`은 낙관적 읽기 락(optimistic read lock) 구현을 제공하며, 이 낙관적 읽기 락은 락 없는(lock-free) 연산과 비슷하게 쓰기 스레드의 쓰기 락 획득을 전혀 막지 않으므로, 읽기가 많고 쓰기가 적을 때 쓰기 스레드가 겪는 "기아(starvation)" 현상을 완화합니다. `StampedLock`이 제공하는 낙관적 읽기 락은 쓰기 스레드가 락을 얻는 것을 막지 않기 때문에, 스레드 공유 변수를 메인 메모리에서 스레드 작업 메모리로 load할 때 데이터 불일치 문제가 생길 수 있습니다.

이 문제를 해결하기 위해 `StampedLock`의 `validate` 메서드는 `Unsafe`의 `loadFence` 메서드를 통해 `load` 메모리 배리어를 추가합니다.

```java
public boolean validate(long stamp) {
   U.loadFence();
   return (stamp & SBITS) == (state & SBITS);
}
```

### 객체 조작

#### 소개

**예제**

```java
import sun.misc.Unsafe;
import java.lang.reflect.Field;

public class Main {

    private int value;

    public static void main(String[] args) throws Exception{
        Unsafe unsafe = reflectGetUnsafe();
        assert unsafe != null;
        long offset = unsafe.objectFieldOffset(Main.class.getDeclaredField("value"));
        Main main = new Main();
        System.out.println("value before putInt: " + main.value);
        unsafe.putInt(main, offset, 42);
        System.out.println("value after putInt: " + main.value);
  System.out.println("value after putInt: " + unsafe.getInt(main, offset));
    }

    private static Unsafe reflectGetUnsafe() {
        try {
            Field field = Unsafe.class.getDeclaredField("theUnsafe");
            field.setAccessible(true);
            return (Unsafe) field.get(null);
        } catch (Exception e) {
            e.printStackTrace();
            return null;
        }
    }

}
```

출력 결과:

```plain
value before putInt: 0
value after putInt: 42
value after putInt: 42
```

**객체 속성**

객체 멤버 속성의 메모리 오프셋을 얻는 방법과 필드 속성 값을 수정하는 방법은 위 예제에서 이미 테스트해 보았습니다. 앞서 본 `putInt`, `getInt` 메서드 외에도 Unsafe는 8가지 기본 데이터 타입 전부와 `Object`에 대한 `put`, `get` 메서드를 제공하며, 모든 `put` 메서드는 접근 권한을 우회해 메모리의 데이터를 직접 수정할 수 있습니다. openJDK 소스 코드의 주석을 읽어 보면 기본 데이터 타입과 `Object`의 읽기/쓰기가 약간 다르다는 것을 알 수 있습니다. 기본 데이터 타입은 속성 값(`value`)을 직접 조작하지만, `Object`의 조작은 참조 값(`reference value`)을 기반으로 합니다. 다음은 `Object`의 읽기/쓰기 메서드입니다.

```java
//객체의 지정된 오프셋 주소에서 객체 참조를 가져옴
public native Object getObject(Object o, long offset);
//객체의 지정된 오프셋 주소에 객체 참조를 씀
public native void putObject(Object o, long offset, Object x);
```

객체 속성의 일반 읽기/쓰기 외에도 `Unsafe`는 **volatile 읽기/쓰기**와 **순서 있는 쓰기(ordered write)** 메서드를 제공합니다. `volatile` 읽기/쓰기 메서드의 적용 범위는 일반 읽기/쓰기와 같아서 모든 기본 데이터 타입과 `Object` 타입을 포함하며, `int` 타입을 예로 들면 다음과 같습니다.

```java
//객체의 지정된 오프셋 주소에서 int 값을 읽음, volatile load 의미(semantics) 지원
public native int getIntVolatile(Object o, long offset);
//객체의 지정된 오프셋 주소에 int를 씀, volatile store 의미(semantics) 지원
public native void putIntVolatile(Object o, long offset, int x);
```

일반 읽기/쓰기에 비해 `volatile` 읽기/쓰기는 가시성과 순서를 보장해야 하므로 비용이 더 큽니다. `get` 연산을 수행할 때는 메인 메모리에서 속성 값을 강제로 가져오고, `put` 메서드로 속성 값을 설정할 때는 값을 메인 메모리에 강제로 갱신하여 이러한 변경이 다른 스레드에 보이도록 보장합니다.

순서 있는 쓰기 메서드는 다음 세 가지입니다.

```java
public native void putOrderedObject(Object o, long offset, Object x);
public native void putOrderedInt(Object o, long offset, int x);
public native void putOrderedLong(Object o, long offset, long x);
```

순서 있는 쓰기는 쓰기 시점의 순서만 보장하고 가시성은 보장하지 않기 때문에, 즉 한 스레드가 쓴 값이 다른 스레드에 즉시 보인다는 보장이 없기 때문에 `volatile`보다 비용이 낮습니다. 이 차이를 이해하려면 메모리 배리어에 대한 지식을 좀 더 보충해야 하며, 먼저 두 가지 명령어 개념을 알아야 합니다.

- `Load`: 메인 메모리의 데이터를 프로세서 캐시로 복사
- `Store`: 프로세서 캐시의 데이터를 메인 메모리로 플러시

순서 있는 쓰기와 `volatile` 쓰기의 차이는, 순서 있는 쓰기에서는 `StoreStore` 유형의 메모리 배리어가 추가되고 `volatile` 쓰기에서는 `StoreLoad` 유형의 메모리 배리어가 추가된다는 점입니다. 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/unsafe/image-20220717144834132.png)

순서 있는 쓰기 메서드에서는 `StoreStore` 배리어를 사용하며, 이 배리어는 `Store1`이 데이터를 즉시 메모리로 플러시하는 작업이 `Store2` 및 이후의 저장 명령어 작업보다 먼저 이루어지도록 보장합니다. 반면 `volatile` 쓰기에서는 `StoreLoad` 배리어를 사용하며, 이 배리어는 `Store1`이 데이터를 즉시 메모리로 플러시하는 작업이 `Load2` 및 이후의 로드 명령어보다 먼저 이루어지도록 보장합니다. 또한 `StoreLoad` 배리어는 그 배리어 이전의 저장 명령어와 접근 명령어를 포함한 모든 메모리 접근 명령어가 완료된 뒤에야 배리어 이후의 메모리 접근 명령어를 실행하게 합니다.

정리하면, 위 세 가지 쓰기 메서드의 쓰기 효율은 `put`, `putOrder`, `putVolatile` 순서로 점점 낮아집니다.

**객체 인스턴스화**

`Unsafe`의 `allocateInstance` 메서드를 사용하면 비정상적인 방식으로 객체를 인스턴스화할 수 있습니다. 먼저 엔티티 클래스를 정의하고, 생성자에서 멤버 변수에 값을 할당합니다.

```java
@Data
public class A {
    private int b;
    public A(){
        this.b =1;
    }
}
```

생성자, 리플렉션, `Unsafe` 메서드라는 서로 다른 방식으로 객체를 생성해 비교해 보겠습니다.

```java
public void objTest() throws Exception{
    A a1=new A();
    System.out.println(a1.getB());
    A a2 = A.class.newInstance();
    System.out.println(a2.getB());
    A a3= (A) unsafe.allocateInstance(A.class);
    System.out.println(a3.getB());
}
```

출력 결과는 각각 1, 1, 0으로, `allocateInstance` 메서드로 객체를 생성하는 과정에서는 클래스의 생성자가 호출되지 않음을 알 수 있습니다. 이 방식으로 객체를 만들 때는 `Class` 객체만 사용하므로, 객체 초기화 단계를 건너뛰거나 생성자의 보안 검사를 건너뛰고 싶다면 이 방법을 쓸 수 있습니다. 위 예제에서 A 클래스의 생성자를 `private`으로 바꾸면 생성자와 리플렉션으로는 객체를 만들 수 없지만(생성자 객체에 setAccessible을 호출하면 만들 수 있습니다), `allocateInstance` 메서드는 여전히 동작합니다.

#### 대표적인 활용

- **일반적인 객체 인스턴스화 방식**: 우리가 보통 쓰는 객체 생성 방식은 본질적으로 모두 new 메커니즘으로 객체를 만드는 것입니다. 그런데 new 메커니즘에는 클래스가 매개변수가 있는 생성자만 제공하고 매개변수 없는 생성자를 명시적으로 선언하지 않은 경우 반드시 매개변수가 있는 생성자로 객체를 만들어야 하고, 이때 해당 개수만큼 매개변수를 전달해야 인스턴스화할 수 있다는 특징이 있습니다.
- **비정상적인 인스턴스화 방식**: 반면 Unsafe가 제공하는 allocateInstance 메서드는 Class 객체만으로 해당 클래스의 인스턴스를 만들 수 있으며, 생성자, 초기화 코드, JVM 보안 검사 등을 호출할 필요가 없습니다. 접근 제어자 검사를 억제하므로 생성자가 private으로 수식되어 있어도 이 메서드로 인스턴스화할 수 있으며, 클래스 객체만 주면 해당 객체를 만들 수 있습니다. 이런 특성 때문에 allocateInstance는 java.lang.invoke, Objenesis(클래스 생성자를 우회하는 객체 생성 방식 제공), Gson(역직렬화 시 사용)에서 각각 활용됩니다.

### 배열 조작

#### 소개

`arrayBaseOffset`과 `arrayIndexScale` 두 메서드를 함께 사용하면 배열 안의 각 요소가 메모리에서 차지하는 위치를 찾아낼 수 있습니다.

```java
//배열의 첫 번째 요소의 오프셋 주소를 반환
public native int arrayBaseOffset(Class<?> arrayClass);
//배열의 요소 하나가 차지하는 크기를 반환
public native int arrayIndexScale(Class<?> arrayClass);
```

#### 대표적인 활용

데이터 조작과 관련된 이 두 메서드는 `java.util.concurrent.atomic` 패키지의 `AtomicIntegerArray`(`Integer` 배열의 각 요소에 대해 원자적 연산을 구현할 수 있음)에서 대표적으로 활용됩니다. 아래 `AtomicIntegerArray` 소스 코드 그림과 같이, `Unsafe`의 `arrayBaseOffset`, `arrayIndexScale`로 배열 첫 요소의 오프셋 주소 `base`와 단일 요소 크기 계수 `scale`을 각각 얻습니다. 이후의 관련 원자적 연산은 모두 이 두 값에 의존해 배열 요소의 위치를 찾으며, 그림 두 번째에 나온 `getAndAdd` 메서드는 `checkedByteOffset` 메서드로 특정 배열 요소의 오프셋 주소를 얻은 뒤 CAS로 원자적 연산을 구현합니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/unsafe/image-20220717144927257.png)

### CAS 연산

#### 소개

이 부분은 주로 CAS 관련 연산 메서드입니다.

```java
/**
  *  CAS
  * @param o         수정할 field를 포함하는 객체
  * @param offset    객체 내 특정 field의 오프셋
  * @param expected  기대 값
  * @param update    갱신 값
  * @return          true | false
  */
public final native boolean compareAndSwapObject(Object o, long offset,  Object expected, Object update);

public final native boolean compareAndSwapInt(Object o, long offset, int expected,int update);

public final native boolean compareAndSwapLong(Object o, long offset, long expected, long update);
```

**CAS란 무엇일까요?** CAS는 비교 후 교환(Compare And Swap)의 약자로, 동시성 알고리즘을 구현할 때 자주 쓰이는 기법입니다. CAS 연산에는 메모리 위치, 기대하는 기존 값, 새 값이라는 세 개의 피연산자가 있습니다. CAS 연산을 수행할 때 메모리 위치의 값이 기대 값과 같으면 원자적 방식으로 새 값으로 갱신하고, 그렇지 않으면 갱신하지 않습니다. HotSpot은 관련 연산을 대상 플랫폼이 제공하는 원자 프리미티브로 매핑하며, x86에서는 보통 `cmpxchg`를 사용하고 다른 프로세서 아키텍처에서는 다른 명령어나 명령어 시퀀스를 사용할 수 있습니다.

#### 대표적인 활용

JUC 패키지의 동시성 유틸리티 클래스에서는 CAS 연산이 대량으로 사용되며, 앞서 `synchronized`와 `AQS`를 소개한 글에서도 CAS가 여러 번 언급되었습니다. CAS는 낙관적 락으로서 동시성 유틸리티 클래스에서 폭넓게 활약합니다. `Unsafe` 클래스는 `compareAndSwapObject`, `compareAndSwapInt`, `compareAndSwapLong` 메서드를 제공해 `Object`, `int`, `long` 타입에 대한 CAS 연산을 구현합니다. `compareAndSwapInt` 메서드를 예로 들어 보겠습니다.

```java
public final native boolean compareAndSwapInt(Object o, long offset,int expected,int x);
```

매개변수에서 `o`는 갱신할 객체, `offset`은 객체 `o` 안의 정수형 필드의 오프셋이며, 이 필드의 값이 `expected`와 같으면 필드 값을 새 값 `x`로 설정합니다. 이 갱신은 중단될 수 없는, 즉 원자적 연산입니다. 다음은 `compareAndSwapInt`를 사용하는 예제입니다.

```java
private volatile int a;
public static void main(String[] args){
    CasTest casTest=new CasTest();
    new Thread(()->{
        for (int i = 1; i < 5; i++) {
            casTest.increment(i);
            System.out.print(casTest.a+" ");
        }
    }).start();
    new Thread(()->{
        for (int i = 5 ; i <10 ; i++) {
            casTest.increment(i);
            System.out.print(casTest.a+" ");
        }
    }).start();
}

private void increment(int x){
    while (true){
        try {
            long fieldOffset = unsafe.objectFieldOffset(CasTest.class.getDeclaredField("a"));
            if (unsafe.compareAndSwapInt(this,fieldOffset,x-1,x))
                break;
        } catch (NoSuchFieldException e) {
            e.printStackTrace();
        }
    }
}
```

코드를 실행하면 다음과 같이 차례로 출력됩니다.

```plain
1 2 3 4 5 6 7 8 9
```

위 코드를 IDE에 붙여넣어 실행해 보면 목표 출력 결과가 나오지 않는다는 것을 알게 될 것입니다. 이 문제는 이미 한 분이 Github에서 지적했습니다: [issue#2650](https://github.com/Snailclimb/JavaGuide/issues/2650). 다음은 수정된 코드입니다.

```java
// 증가와 출력 작업을 더 원자성이 강한 메서드 안에 캡슐화
private void incrementAndPrint(int targetValue) {
    while (true) {
        int currentValue = a; // 현재 a의 값을 읽음
        // 현재 값이 이미 목표 값에 도달했거나 넘었다면 다른 스레드가 이미 처리한 것이므로 건너뜀
        if (currentValue >= targetValue) {
            return;
        }

        // CAS 연산 시도: 현재 값이 targetValue - 1 과 같으면 원자적으로 targetValue 로 설정
        if (currentValue == targetValue - 1) {
          if (unsafe.compareAndSwapInt(this, fieldOffset, currentValue, targetValue)) {
              // CAS 성공 직후 출력하여, 출력되는 값이 이번에 설정한 값임을 보장
              System.out.print(targetValue + " ");
              return;
          }
        }
        // CAS 실패, 다시 읽고 재시도
    }
}
```

위 예제에서는 공유 변수 a를 수정하려는 스레드 두 개를 만들었습니다. 각 스레드가 `incrementAndPrint(targetValue)` 메서드를 호출할 때는 다음과 같이 동작합니다.

1. 먼저 a의 현재 값 `currentValue`를 읽습니다.
2. `currentValue`가 `targetValue - 1`(즉 기대하는 이전 값)과 같은지 검사합니다.
3. 조건을 만족하면 `unsafe.compareAndSwapInt()`를 호출해 `a`를 `currentValue`에서 `targetValue`로 갱신하려고 시도합니다.
4. CAS 연산이 성공(true 반환)하면 `targetValue`를 출력하고 루프를 빠져나옵니다.
5. CAS 연산이 실패하면 다른 스레드와 동시에 경합했다는 뜻이므로 `currentValue`를 다시 읽고 성공할 때까지 재시도합니다.

이 메커니즘은 각 숫자(1부터 9까지)가 정확히 한 번만 설정·출력되고, 그것도 순서대로 이루어지도록 보장합니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/unsafe/image-20220717144939826.png)

주의할 점은 다음과 같습니다.

1. **스핀 로직:** `compareAndSwapInt` 메서드 자체는 비교와 교환을 한 번만 수행하고 결과를 즉시 반환합니다. 따라서 (값이 기대와 일치하는 경우) 연산이 결국 성공하도록 보장하려면 코드에서 스핀 로직(예: `while(true)` 루프)을 명시적으로 구현해 CAS 연산이 성공할 때까지 계속 시도해야 합니다.
2. **`AtomicInteger`의 구현:** JDK의 `java.util.concurrent.atomic.AtomicInteger` 클래스는 내부적으로 바로 이와 비슷한 CAS 연산과 스핀 로직을 사용해 원자적인 `getAndIncrement()`, `compareAndSet()` 등의 메서드를 구현합니다. `AtomicInteger`를 직접 사용하는 것이 보통 더 안전하고 권장되는 방법인데, 하위 계층의 복잡성을 캡슐화해 주기 때문입니다.
3. **ABA 문제:** CAS 연산 자체에는 ABA 문제(값이 A에서 B로 바뀌었다가 다시 A로 돌아오면 CAS 검사 시 값이 바뀌지 않았다고 판단하는 문제)가 있습니다. 일부 시나리오에서 값의 변경 이력이 중요하다면 `AtomicStampedReference`로 해결해야 할 수 있습니다. 하지만 이 예제와 같은 단순 증가 시나리오에서는 보통 ABA 문제가 영향을 주지 않습니다.
4. **CPU 소모:** 오랜 스핀은 CPU 리소스를 소모합니다. 경합이 치열하거나 조건이 오랫동안 만족되지 않는 경우에는 더 정교한 백오프 전략(예: `Thread.sleep()` 또는 `LockSupport.parkNanos()`)을 도입해 최적화하는 것을 고려할 수 있습니다.

### 스레드 스케줄링

#### 소개

현재 `Unsafe`에서 스레드 스케줄링과 직접 관련된 주요 메서드는 `park`와 `unpark`입니다. 과거에 있던 `monitorEnter`, `monitorExit`, `tryMonitorEnter`는 JDK 9에서 제거되었습니다.

```java
//스레드 블로킹 해제
public native void unpark(Object thread);
//스레드 블로킹
public native void park(boolean isAbsolute, long time);
```

`park`, `unpark` 메서드로 스레드의 중단(suspend)과 재개를 구현할 수 있습니다. 스레드를 중단시키는 것은 `park` 메서드로 하며, `park` 메서드를 호출하면 타임아웃이나 인터럽트 같은 조건이 발생할 때까지 스레드가 계속 블로킹됩니다. `unpark`는 중단된 스레드를 종료시켜 정상 상태로 되돌릴 수 있습니다.

`monitor` 관련 세 메서드는 구버전 구현을 소개하는 용도로만 해당하며, 현재 JDK 코드에서는 더 이상 호출할 수 없습니다. 객체 모니터가 필요하면 Java 언어의 `synchronized` 문이나 `java.util.concurrent`의 락과 동기화 도구를 사용해야 합니다.

#### 대표적인 활용

Java 락과 동기화 프레임워크의 핵심 클래스인 `AbstractQueuedSynchronizer`(AQS)는 `LockSupport.park()`와 `LockSupport.unpark()`를 호출해 스레드의 블로킹과 깨우기를 구현하며, `LockSupport`의 `park`, `unpark` 메서드는 실제로 `Unsafe`의 `park`, `unpark`를 호출해 구현됩니다.

```java
public static void park(Object blocker) {
    Thread t = Thread.currentThread();
    setBlocker(t, blocker);
    UNSAFE.park(false, 0L);
    setBlocker(t, null);
}
public static void unpark(Thread thread) {
    if (thread != null)
        UNSAFE.unpark(thread);
}
```

`LockSupport`의 `park` 메서드는 내부적으로 `Unsafe`의 `park` 메서드를 호출합니다. `park`는 사용 가능한 퍼밋(permit)이 있거나, 다른 스레드가 `unpark`를 호출하거나, 스레드가 인터럽트되거나, 아무 이유 없이 반환될 수 있으며, 타임아웃이 있는 변형은 시간 초과 후에도 반환됩니다. 따라서 조건에 의존하는 블로킹 로직은 루프 안에서 조건을 다시 확인해야 합니다. 다음 예제는 다른 스레드가 `unpark`를 호출하는 경우를 보여 줍니다.

```java
public static void main(String[] args) {
    Thread mainThread = Thread.currentThread();
    new Thread(()->{
        try {
            TimeUnit.SECONDS.sleep(5);
            System.out.println("subThread try to unpark mainThread");
            unsafe.unpark(mainThread);
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }).start();

    System.out.println("park main mainThread");
    unsafe.park(false,0L);
    System.out.println("unpark mainThread success");
}
```

프로그램 출력은 다음과 같습니다.

```plain
park main mainThread
subThread try to unpark mainThread
unpark mainThread success
```

프로그램의 실행 흐름도 비교적 이해하기 쉽습니다. 자식 스레드는 실행을 시작한 뒤 먼저 sleep하여 메인 스레드가 `park` 메서드를 호출해 스스로를 블로킹할 수 있도록 보장하고, 5초간 sleep한 뒤 `unpark` 메서드를 호출해 메인 스레드를 깨워 메인 스레드가 계속 실행되게 합니다. 전체 흐름은 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/unsafe/image-20220717144950116.png)

### Class 조작

#### 소개

`Unsafe`의 `Class` 관련 조작에는 주로 클래스 로딩과 정적 변수를 다루는 메서드가 있습니다.

**정적 속성 읽기 관련 메서드**

> 버전 참고: `shouldBeInitialized`와 `ensureClassInitialized`는 JDK 22에서 `sun.misc.Unsafe`에서 제거되었으며, 표준 대체 수단은 JDK 15에서 도입된 `MethodHandles.Lookup.ensureInitialized`입니다. 아래 관련 코드는 더 이전 버전의 JDK에서만 사용할 수 있습니다.

```java
//정적 속성의 오프셋을 가져옴
public native long staticFieldOffset(Field f);
//정적 속성의 객체 포인터를 가져옴
public native Object staticFieldBase(Field f);
//클래스를 초기화해야 하는지 판단(클래스의 정적 속성을 가져오기 전 검사용)
public native boolean shouldBeInitialized(Class<?> c);
```

정적 속성을 가진 클래스를 만들어 테스트해 보겠습니다.

```java
@Data
public class User {
    public static String name="Hydra";
    int age;
}
private void staticTest() throws Exception {
    User user=new User();
    // 아래 문장으로도 클래스 초기화를 트리거할 수 있음
    // 1.
    // unsafe.ensureClassInitialized(User.class);
    // 2.
    // System.out.println(User.name);
    System.out.println(unsafe.shouldBeInitialized(User.class));
    Field sexField = User.class.getDeclaredField("name");
    long fieldOffset = unsafe.staticFieldOffset(sexField);
    Object fieldBase = unsafe.staticFieldBase(sexField);
    Object object = unsafe.getObject(fieldBase, fieldOffset);
    System.out.println(object);
}
```

실행 결과:

```plain
false
Hydra
```

`Unsafe`의 객체 조작에서 우리는 `objectFieldOffset` 메서드로 객체 속성의 오프셋을 얻고 이를 기반으로 변수 값을 읽고 쓰는 방법을 배웠습니다. 하지만 이 방법은 클래스의 정적 속성에는 적용되지 않으며, 이때는 `staticFieldOffset` 메서드를 사용해야 합니다. 위 코드에서 `Class`에 의존하는 부분은 `Field` 객체를 얻는 과정뿐이며, 정적 변수의 속성을 가져올 때는 더 이상 `Class`에 의존하지 않습니다.

위 코드에서 먼저 `User` 객체를 만든 이유는, 클래스가 초기화되지 않으면 정적 속성도 초기화되지 않아 최종적으로 가져온 필드 속성이 `null`이 되기 때문입니다. 따라서 정적 속성을 가져오기 전에 `shouldBeInitialized` 메서드를 호출해 가져오기 전에 이 클래스를 초기화해야 하는지 판단해야 합니다. User 객체를 생성하는 문장을 삭제하면 실행 결과는 다음과 같이 바뀝니다.

```plain
true
null
```

**`defineClass` 메서드를 사용하면 프로그램이 런타임에 클래스를 동적으로 생성할 수 있습니다**

> 버전 참고: `sun.misc.Unsafe.defineClass`는 JDK 11에서 제거되었습니다. JDK 9 이후에는 접근 제어 요구 사항에 따라 `MethodHandles.Lookup.defineClass`를 사용할 수 있습니다.

```java
public native Class<?> defineClass(String name, byte[] b, int off, int len, ClassLoader loader,ProtectionDomain protectionDomain);
```

실제 사용 시에는 바이트 배열, 시작 바이트의 인덱스, 읽을 바이트 길이만 전달해도 되며, 기본적으로 클래스 로더(`ClassLoader`)와 보호 도메인(`ProtectionDomain`)은 이 메서드를 호출한 인스턴스에서 가져옵니다. 다음 예제는 컴파일되어 생성된 class 파일을 역으로 로드하는 기능을 구현합니다.

```java
private static void defineTest() {
    String fileName="F:\\workspace\\unsafe-test\\target\\classes\\com\\cn\\model\\User.class";
    File file = new File(fileName);
    try(FileInputStream fis = new FileInputStream(file)) {
        byte[] content=new byte[(int)file.length()];
        fis.read(content);
        Class clazz = unsafe.defineClass(null, content, 0, content.length, null, null);
        Object o = clazz.getDeclaredConstructor().newInstance();
        Object age = clazz.getMethod("getAge").invoke(o, null);
        System.out.println(age);
    } catch (Exception e) {
        e.printStackTrace();
    }
}
```

위 과거 코드에서는 먼저 `class` 파일을 읽어 파일 스트림으로 바이트 배열로 변환한 뒤, `defineClass`로 클래스를 동적으로 생성하고 인스턴스화합니다. 이 방식으로 정의한 클래스도 여전히 JVM의 class 파일 형식 검사, 바이트코드 검증, 해당 로딩 제약을 거쳐야 하며, 모든 보안 검사를 건너뛰는 것은 아닙니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/unsafe/image-20220717145000710.png)

구버전 Unsafe에는 `defineAnonymousClass` 메서드도 있었습니다.

```java
public native Class<?> defineAnonymousClass(Class<?> hostClass, byte[] data, Object[] cpPatches);
```

이 메서드는 익명 클래스를 동적으로 생성하는 데 쓸 수 있었지만 JDK 17에서 제거되었습니다. JDK 15에서 도입된 `MethodHandles.Lookup.defineHiddenClass`가 지원되는 대체 수단입니다. Lambda의 구체적인 구현은 JDK 구현 세부 사항이므로, 현재 버전에서는 이미 제거된 `Unsafe.defineAnonymousClass`에 의존한다고 설명할 수 없습니다.

#### 대표적인 활용

과거 버전의 JDK는 일부 동적 언어 구현을 지원하기 위해 `Unsafe.defineAnonymousClass`를 사용했으며, 현재 JDK는 히든 클래스(hidden class) 등의 메커니즘을 사용하고 이 Unsafe 메서드는 더 이상 제공하지 않습니다.

### 시스템 정보

#### 소개

이 부분에는 시스템 관련 정보를 가져오는 메서드 두 개가 있습니다.

```java
//시스템 포인터의 크기를 반환. 반환 값은 4(32비트 시스템) 또는 8(64비트 시스템).
public native int addressSize();
//메모리 페이지의 크기, 이 값은 2의 거듭제곱.
public native int pageSize();
```

#### 대표적인 활용

이 두 메서드의 활용 시나리오는 비교적 적습니다. `java.nio.Bits` 클래스에서 `pageCount`로 필요한 메모리 페이지 수를 계산할 때 `pageSize` 메서드를 호출해 메모리 페이지의 크기를 가져옵니다. 또한 `copySwapMemory` 메서드로 메모리를 복사할 때 `addressSize` 메서드를 호출해 32비트 시스템인지 검사합니다.

## 정리

이 글에서는 `Unsafe`의 기본 개념, 동작 원리, 그리고 일부 과거 API를 소개했습니다. 주의할 점은 `sun.misc.Unsafe`가 지원되지 않는 내부 API이며, 여러 메서드가 JDK 버전별로 이미 제거되었다는 것입니다. JDK 23에서는 메모리 접근 메서드가 제거 예정(deprecated for removal)으로 표시되었고, JDK 24부터는 기본적으로 처음 호출할 때 런타임 경고가 출력됩니다. 새 코드에서는 표준 API를 우선 사용해야 합니다. 힙 내 필드와 배열 접근에는 `VarHandle`, 오프힙 메모리 접근에는 Foreign Function and Memory API(`MemorySegment` 등), 스레드 동기화에는 `java.util.concurrent`를 사용하세요.
