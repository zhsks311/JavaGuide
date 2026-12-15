---
title: JDK 모니터링 및 장애 처리 도구 정리
description: JDK에서 자주 쓰는 모니터링·문제 진단 도구와 사용 예시를 정리하여 JVM 문제를 찾고 분석하는 데 도움을 줍니다.
category: Java
tag:
  - JVM
head:
  - - meta
    - name: keywords
      content: JDK 도구,jps,jstat,jmap,jstack,jvisualvm,진단,모니터링
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/jdk-monitoring-and-troubleshooting-tools.md

## JDK 명령줄 도구

이 명령들은 JDK 설치 디렉터리의 bin 디렉터리에 있습니다.

- **`jps`** (JVM Process Status): UNIX의 `ps` 명령과 비슷합니다. 모든 Java 프로세스의 시작 클래스, 전달된 인자, Java 가상 머신 인자 등의 정보를 확인할 때 사용합니다.
- **`jstat`** (JVM Statistics Monitoring Tool): HotSpot 가상 머신의 여러 측면에 대한 실행 데이터를 수집할 때 사용합니다.
- **`jinfo`** (Configuration Info for Java): Configuration Info for Java, 가상 머신 설정 정보를 표시합니다.
- **`jmap`** (Memory Map for Java): 힙 덤프 스냅샷을 생성합니다.
- **`jhat`** (JVM Heap Dump Browser): heapdump 파일을 분석할 때 사용하며, HTTP/HTML 서버를 띄워 사용자가 브라우저에서 분석 결과를 볼 수 있게 해 줍니다. JDK 9에서 jhat이 제거되었습니다.
- **`jstack`** (Stack Trace for Java): 가상 머신의 현재 시점 스레드 스냅샷을 생성합니다. 스레드 스냅샷이란 현재 가상 머신 내 각 스레드가 실행 중인 메서드 스택의 집합입니다.

### `jps`: 모든 Java 프로세스 확인

`jps`(JVM Process Status) 명령은 UNIX의 `ps` 명령과 비슷하며, 현재 사용자가 접근 권한을 가지고 있고 이 도구가 발견할 수 있는 JVM 프로세스를 나열합니다. 시스템 내 모든 Java 프로세스를 빠짐없이 열거한다고 보장하지는 않습니다.

`jps`: 가상 머신이 실행하는 메인 클래스 이름과 해당 프로세스의 로컬 가상 머신 고유 ID(Local Virtual Machine Identifier, LVMID)를 표시합니다. `jps -q`: 프로세스의 로컬 가상 머신 고유 ID만 출력합니다.

```powershell
C:\Users\SnailClimb>jps
7360 NettyClient2
17396
7972 Launcher
16504 Jps
17340 NettyServer
```

`jps -l`: 메인 클래스의 전체 이름을 출력하며, 프로세스가 Jar 파일을 실행 중이면 Jar 경로를 출력합니다.

```powershell
C:\Users\SnailClimb>jps -l
7360 firstNettyDemo.NettyClient2
17396
7972 org.jetbrains.jps.cmdline.Launcher
16492 sun.tools.jps.Jps
17340 firstNettyDemo.NettyServer
```

`jps -v`: 가상 머신 프로세스가 시작될 때 지정된 JVM 인자를 출력합니다.

`jps -m`: Java 프로세스의 main() 함수에 전달된 인자를 출력합니다.

### `jstat`: 가상 머신의 각종 실행 상태 정보 모니터링

jstat(JVM Statistics Monitoring Tool)은 가상 머신의 각종 실행 상태 정보를 모니터링하는 명령줄 도구입니다. 로컬 또는 원격(원격 호스트가 RMI를 지원해야 함) 가상 머신 프로세스의 클래스 정보, 메모리, 가비지 컬렉션, JIT 컴파일 등의 실행 데이터를 보여 줄 수 있으며, GUI가 없고 순수 텍스트 콘솔 환경만 제공하는 서버에서 실행 중 가상 머신 성능 문제를 찾아내는 데 가장 먼저 선택하는 도구입니다.

**`jstat` 명령 사용 형식:**

```powershell
jstat -<option> [-t] [-h<lines>] <vmid> [<interval> [<count>]]
```

예를 들어 `jstat -gc -h3 31736 1000 10`은 프로세스 id가 31736인 프로세스의 gc 상황을 분석하며, 1000ms마다 한 번씩 기록을 출력하고 10번 출력한 뒤 종료하고, 3줄마다 지표 헤더를 출력한다는 뜻입니다.

**자주 쓰는 option은 다음과 같습니다.**

- `jstat -class vmid`: ClassLoader 관련 정보를 표시합니다.
- `jstat -compiler vmid`: JIT 컴파일 관련 정보를 표시합니다.
- `jstat -gc vmid`: GC와 관련된 힙 정보를 표시합니다.
- `jstat -gccapacity vmid`: 각 세대의 용량과 사용 현황을 표시합니다.
- `jstat -gcnew vmid`: 새 세대(Young Generation) 정보를 표시합니다.
- `jstat -gcnewcapacity vmid`: 새 세대의 크기와 사용 현황을 표시합니다.
- `jstat -gcold vmid`: 올드 세대(Old Generation)의 동작 통계를 표시합니다. 최신 JDK에서는 출력에 메타스페이스와 압축 클래스 공간 등의 통계 정보도 포함됩니다.
- `jstat -gcoldcapacity vmid`: 올드 세대의 크기를 표시합니다.
- `jstat -gcpermcapacity vmid`: 영구 세대(PermGen) 크기를 표시합니다. JDK 8부터는 이 옵션이 없어졌으며, 최신 JDK에서는 `-gcmetacapacity`로 메타스페이스 용량 통계를 볼 수 있습니다.
- `jstat -gcutil vmid`: 가비지 컬렉션 정보를 표시합니다.

또한 `-t` 인자를 붙이면 출력 정보에 Timestamp 열이 추가되어 프로그램의 실행 시간을 보여 줍니다.

### `jinfo`: 가상 머신의 각종 인자를 실시간으로 확인하고 조정

`jinfo vmid`: 현재 jvm 프로세스의 모든 인자와 시스템 속성을 출력합니다(첫 번째 부분은 시스템 속성, 두 번째 부분은 JVM 인자입니다).

`jinfo -flag name vmid`: 해당 이름의 인자의 구체적인 값을 출력합니다. 예를 들어 `MaxHeapSize`를 출력할 수 있습니다. 아래의 `PrintGC` 확인 및 동적 조정 예시는 JDK 8 기준입니다. JDK 9 이후의 GC 로그는 통합 로깅 인자 `-Xlog`를 사용해야 하며, `jcmd VM.log`로 실행 중에 조정할 수 있습니다.

```powershell
C:\Users\SnailClimb>jinfo  -flag MaxHeapSize 17340
-XX:MaxHeapSize=2124414976
C:\Users\SnailClimb>jinfo  -flag PrintGC 17340
-XX:-PrintGC
```

`jinfo`는 가상 머신을 재시작하지 않고도 manageable로 표시된 일부 JVM 인자를 동적으로 수정할 수 있습니다. 모든 인자가 실행 중 수정을 지원하는 것은 아닙니다. 다음 JDK 8 예시를 보세요.

`jinfo -flag [+|-]name vmid`는 해당 이름의 인자를 켜거나 끕니다.

```powershell
C:\Users\SnailClimb>jinfo  -flag  PrintGC 17340
-XX:-PrintGC

C:\Users\SnailClimb>jinfo  -flag  +PrintGC 17340

C:\Users\SnailClimb>jinfo  -flag  PrintGC 17340
-XX:+PrintGC
```

### `jmap`: 힙 덤프 스냅샷 생성

`jmap`(Memory Map for Java) 명령은 힙 덤프 스냅샷을 생성하는 데 사용합니다. `jmap` 명령을 쓰지 않고 Java 힙 덤프를 얻으려면 `-XX:+HeapDumpOnOutOfMemoryError` 인자를 사용해 가상 머신이 OOM 예외가 발생한 뒤 자동으로 dump 파일을 생성하게 할 수 있습니다. Linux/macOS에서 `kill -3 <pid>`가 보내는 것은 `SIGQUIT`이며, HotSpot은 Java 스레드 스택을 표준 에러 스트림에 출력합니다. 이때 얻는 것은 힙 덤프가 아니라 스레드 덤프입니다.

`jmap`의 역할은 dump 파일을 얻는 것에 그치지 않으며, 파이널라이저 큐, Java 힙, 클래스 로더 등의 정보도 조회할 수 있습니다. 구체적인 하위 명령은 JDK 버전에 따라 달라집니다. 영구 세대는 오래된 HotSpot에만 존재하며, 최신 JDK의 관련 출력은 메타스페이스 또는 클래스 로더 통계입니다. `jinfo`와 마찬가지로 `jmap`의 일부 기능도 운영체제와 대상 프로세스에 대한 attach 권한의 제한을 받습니다.

예시: 지정한 애플리케이션의 힙 스냅샷을 바탕화면에 출력합니다. 이후 jhat, Visual VM 같은 도구로 이 힙 파일을 분석할 수 있습니다.

```powershell
C:\Users\SnailClimb>jmap -dump:format=b,file=C:\Users\SnailClimb\Desktop\heap.hprof 17340
Dumping heap to C:\Users\SnailClimb\Desktop\heap.hprof ...
Heap dump file created
```

### **`jhat`**: heapdump 파일 분석

**`jhat`**은 heapdump 파일을 분석하는 데 사용하며, HTTP/HTML 서버를 띄워 사용자가 브라우저에서 분석 결과를 볼 수 있게 해 줍니다.

```powershell
C:\Users\SnailClimb>jhat C:\Users\SnailClimb\Desktop\heap.hprof
Reading from C:\Users\SnailClimb\Desktop\heap.hprof...
Dump file created Sat May 04 12:30:31 CST 2019
Snapshot read, resolving...
Resolving 131419 objects...
Chasing references, expect 26 dots..........................
Eliminating duplicate references..........................
Snapshot resolved.
Started HTTP server on port 7000
Server is ready.
```

<http://localhost:7000/>에 접속합니다.

주의⚠️: JDK 9에서 jhat이 제거되었습니다([JEP 241: Remove the jhat Tool](https://openjdk.org/jeps/241)). 대체 도구로 Eclipse Memory Analyzer Tool (MAT)과 VisualVM을 사용할 수 있으며, 이는 공식에서도 권장하는 방법입니다.

### **`jstack`**: 가상 머신의 현재 시점 스레드 스냅샷 생성

`jstack`(Stack Trace for Java) 명령은 가상 머신의 현재 시점 스레드 스냅샷을 생성하는 데 사용합니다. 스레드 스냅샷이란 현재 가상 머신 내 각 스레드가 실행 중인 메서드 스택의 집합입니다.

스레드 스냅샷을 생성하는 주된 목적은 스레드가 오랫동안 멈춰 있는 원인을 찾는 것입니다. 스레드 간 데드락, 무한 루프, 외부 리소스 요청으로 인한 장시간 대기 등이 모두 스레드가 오래 멈추는 원인이 될 수 있습니다. 스레드가 멈춰 있을 때 `jstack`으로 각 스레드의 호출 스택을 확인하면 응답이 없는 스레드가 백그라운드에서 무엇을 하고 있는지, 또는 어떤 리소스를 기다리고 있는지 알 수 있습니다.

**아래 코드는 sleep으로 두 스레드가 서로 락을 쥐고 있을 확률을 높여, `jstack`으로 데드락을 확인하는 방법을 보여 줍니다. 스레드 스케줄링은 결정적이지 않으므로 매번 실행할 때마다 데드락이 재현된다고 엄밀히 보장하지는 않습니다.**

```java
public class DeadLockDemo {
    private static Object resource1 = new Object();//리소스 1
    private static Object resource2 = new Object();//리소스 2

    public static void main(String[] args) {
        new Thread(() -> {
            synchronized (resource1) {
                System.out.println(Thread.currentThread() + "get resource1");
                try {
                    Thread.sleep(1000);
                } catch (InterruptedException e) {
                    e.printStackTrace();
                }
                System.out.println(Thread.currentThread() + "waiting get resource2");
                synchronized (resource2) {
                    System.out.println(Thread.currentThread() + "get resource2");
                }
            }
        }, "스레드 1").start();

        new Thread(() -> {
            synchronized (resource2) {
                System.out.println(Thread.currentThread() + "get resource2");
                try {
                    Thread.sleep(1000);
                } catch (InterruptedException e) {
                    e.printStackTrace();
                }
                System.out.println(Thread.currentThread() + "waiting get resource1");
                synchronized (resource1) {
                    System.out.println(Thread.currentThread() + "get resource1");
                }
            }
        }, "스레드 2").start();
    }
}
```

Output

```plain
Thread[스레드 1,5,main]get resource1
Thread[스레드 2,5,main]get resource2
Thread[스레드 1,5,main]waiting get resource2
Thread[스레드 2,5,main]waiting get resource1
```

스레드 A는 synchronized (resource1)을 통해 resource1의 모니터 락을 얻은 뒤, `Thread.sleep(1000);`으로 1초간 잠들어 스레드 B가 실행되어 resource2의 모니터 락을 얻을 수 있게 합니다. 스레드 A와 스레드 B가 잠에서 깨면 둘 다 상대방의 리소스를 얻으려 시도하고, 이 두 스레드는 서로를 기다리는 상태에 빠지게 되어 데드락이 발생합니다.

**`jstack` 명령으로 분석하기:**

```powershell
C:\Users\SnailClimb>jps
13792 KotlinCompileDaemon
7360 NettyClient2
17396
7972 Launcher
8932 Launcher
9256 DeadLockDemo
10764 Jps
17340 NettyServer

C:\Users\SnailClimb>jstack 9256
```

출력의 일부는 다음과 같습니다.

```powershell
Found one Java-level deadlock:
=============================
"스레드 2":
  waiting to lock monitor 0x000000000333e668 (object 0x00000000d5efe1c0, a java.lang.Object),
  which is held by "스레드 1"
"스레드 1":
  waiting to lock monitor 0x000000000333be88 (object 0x00000000d5efe1d0, a java.lang.Object),
  which is held by "스레드 2"

Java stack information for the threads listed above:
===================================================
"스레드 2":
        at DeadLockDemo.lambda$main$1(DeadLockDemo.java:31)
        - waiting to lock <0x00000000d5efe1c0> (a java.lang.Object)
        - locked <0x00000000d5efe1d0> (a java.lang.Object)
        at DeadLockDemo$$Lambda$2/1078694789.run(Unknown Source)
        at java.lang.Thread.run(Thread.java:748)
"스레드 1":
        at DeadLockDemo.lambda$main$0(DeadLockDemo.java:16)
        - waiting to lock <0x00000000d5efe1d0> (a java.lang.Object)
        - locked <0x00000000d5efe1c0> (a java.lang.Object)
        at DeadLockDemo$$Lambda$1/1324119927.run(Unknown Source)
        at java.lang.Thread.run(Thread.java:748)

Found 1 deadlock.
```

`jstack` 명령이 데드락이 발생한 스레드의 구체적인 정보를 찾아 준 것을 볼 수 있습니다.

## JDK 시각화 분석 도구

### JConsole: Java 모니터링 및 관리 콘솔

JConsole은 JMX 기반의 시각적 모니터링·관리 도구입니다. 로컬 및 원격 서버의 java 프로세스 메모리 사용 현황을 편리하게 모니터링할 수 있습니다. 콘솔에 `jconsole` 명령을 입력해 실행하거나, JDK 디렉터리의 bin 디렉터리에서 `jconsole.exe`를 찾아 더블클릭해서 실행할 수 있습니다.

#### Jconsole 연결

![Jconsole 연결](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/pictures/jdk%E7%9B%91%E6%8E%A7%E5%92%8C%E6%95%85%E9%9A%9C%E5%A4%84%E7%90%86%E5%B7%A5%E5%85%B7%E6%80%BB%E7%BB%93/1JConsole%E8%BF%9E%E6%8E%A5.png)

JConsole로 원격 프로세스에 연결해야 한다면, 원격 Java 프로그램을 시작할 때 다음과 같은 인자를 추가하면 됩니다.

```properties
-Djava.rmi.server.hostname=외부 접속 ip 주소
-Dcom.sun.management.jmxremote.port=60001   //모니터링 포트 번호
-Dcom.sun.management.jmxremote.authenticate=false   //인증 끄기
-Dcom.sun.management.jmxremote.ssl=false
```

이 예시는 인증과 SSL을 모두 끄므로, 통제된 로컬 개발 환경이나 격리된 테스트 환경에서만 사용하는 것이 적합합니다. Oracle 공식 문서는 이 설정이 포트에 접근할 수 있는 원격 사용자가 애플리케이션을 모니터링하고 제어하도록 허용한다고 명시하고 있습니다. 운영 환경에서는 인증과 보안 전송을 활성화하고, 네트워크 접근 제어로 노출 범위를 제한해야 합니다.

JConsole로 연결할 때 원격 프로세스 주소는 다음과 같습니다.

```plain
외부 접속 ip 주소:60001
```

#### Java 프로그램 개요 보기

![Java 프로그램 개요 보기 ](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/pictures/jdk%E7%9B%91%E6%8E%A7%E5%92%8C%E6%95%85%E9%9A%9C%E5%A4%84%E7%90%86%E5%B7%A5%E5%85%B7%E6%80%BB%E7%BB%93/2%E6%9F%A5%E7%9C%8BJava%E7%A8%8B%E5%BA%8F%E6%A6%82%E5%86%B5.png)

#### 메모리 모니터링

JConsole은 현재 메모리의 상세 정보를 보여 줍니다. 힙 메모리/비힙 메모리의 전체 정보뿐 아니라 eden 영역, survivor 영역 등의 사용 현황까지 세분해서 볼 수 있으며, 아래 그림과 같습니다.

오른쪽의 "GC 수행(G)" 버튼을 클릭하면 관리 인터페이스를 통해 명시적인 가비지 컬렉션 요청을 보냅니다. 그 의미는 `System.gc()`를 호출하는 것과 비슷하며, JVM이 반드시 컬렉션을 수행한다고 보장하지 않고, 특정 형태의 Full GC로 수행한다고도 보장하지 않습니다.

> - **새 세대 GC(Minor GC)**: 새 세대에서 발생하는 가비지 컬렉션 동작을 가리킵니다. Minor GC는 매우 빈번하게 일어나며, 회수 속도도 일반적으로 비교적 빠릅니다.
> - **올드 세대 GC(Major GC/Old GC)**: 올드 세대만을 대상으로 하는 컬렉션입니다. 자료마다 Major GC의 용법이 완전히 일치하지는 않으며, 때로는 힙 전체 컬렉션을 가리키는 데 쓰이기도 합니다. 따라서 로그를 읽을 때는 구체적인 컬렉터와 로그 이벤트를 함께 보고 판단해야 합니다.
> - **힙 전체 컬렉션(Full GC)**: Java 힙 전체를 대상으로 하는 컬렉션으로, 보통 비교적 긴 중단(pause)을 일으킵니다. 소요 시간은 힙 크기, 살아 있는 객체, 컬렉터 등 여러 요인에 따라 달라지므로 고정된 배수로 Minor GC와 비교할 수 없습니다.

![메모리 모니터링 ](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/pictures/jdk%E7%9B%91%E6%8E%A7%E5%92%8C%E6%95%85%E9%9A%9C%E5%A4%84%E7%90%86%E5%B7%A5%E5%85%B7%E6%80%BB%E7%BB%93/3%E5%86%85%E5%AD%98%E7%9B%91%E6%8E%A7.png)

#### 스레드 모니터링

앞에서 설명한 `jstack` 명령과 비슷하지만, 이쪽은 시각적입니다.

맨 아래에 "데드락 검색(D)" 버튼이 있으며, 이 버튼을 클릭하면 데드락이 발생한 스레드와 그 상세 정보를 자동으로 찾아 줍니다.

![스레드 모니터링 ](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/pictures/jdk%E7%9B%91%E6%8E%A7%E5%92%8C%E6%95%85%E9%9A%9C%E5%A4%84%E7%90%86%E5%B7%A5%E5%85%B7%E6%80%BB%E7%BB%93/4%E7%BA%BF%E7%A8%8B%E7%9B%91%E6%8E%A7.png)

### Visual VM: 올인원 장애 처리 도구

VisualVM은 Java 가상 머신(Java Virtual Machine, JVM) 위에서 실행되는 Java 애플리케이션의 상세 정보를 제공합니다. VisualVM의 그래픽 사용자 인터페이스에서 여러 Java 애플리케이션 관련 정보를 편리하고 빠르게 확인할 수 있습니다. Visual VM 공식 사이트: <https://visualvm.github.io/>. Visual VM 중국어 문서: <https://visualvm.github.io/documentation.html>.

아래 글은 『Java 가상 머신 심층 이해』(중국어 도서)에서 발췌한 것입니다.

> VisualVM(All-in-One Java Troubleshooting Tool)은 런타임 모니터링, 장애 처리, 성능 분석(Profiling) 등의 기능을 제공합니다. Java VisualVM은 Oracle JDK 6~8에는 함께 배포되었지만, Oracle JDK 9부터는 JDK에 번들로 포함되지 않습니다. 현재는 보통 VisualVM을 별도로 다운로드해서 설치해야 합니다. 운영 환경에서 곧바로 프로파일링을 켤지는 샘플링 또는 계측(instrumentation) 모드와 실제 오버헤드를 따져 신중하게 판단해야 합니다.

VisualVM은 NetBeans 플랫폼을 기반으로 개발되어 처음부터 플러그인 확장 기능을 갖추고 있으며, 플러그인 확장 지원을 통해 VisualVM은 다음을 할 수 있습니다.

- 가상 머신 프로세스와 프로세스의 설정, 환경 정보 표시(jps, jinfo).
- 애플리케이션의 CPU, GC, 힙, 메서드 영역, 스레드 정보 모니터링(jstat, jstack).
- 힙 덤프 스냅샷의 dump 및 분석(jmap, jhat).
- 메서드 수준의 프로그램 실행 성능 분석으로, 가장 많이 호출되거나 실행 시간이 가장 긴 메서드 찾기.
- 오프라인 프로그램 스냅샷: 프로그램의 런타임 설정, 스레드 dump, 메모리 dump 등의 정보를 수집해 스냅샷을 만들고, 이 스냅샷을 개발자에게 보내 버그 피드백을 할 수 있습니다.
- 그 밖의 다른 plugins가 가져올 무한한 가능성……

여기서는 VisualVM의 사용법을 구체적으로 소개하지 않습니다. 알고 싶다면 다음을 참고하세요.

- <https://visualvm.github.io/documentation.html>
- <https://www.ibm.com/developerworks/cn/java/j-lo-visualvm/index.html>

### MAT: 메모리 분석기 도구

MAT(Memory Analyzer Tool)는 빠르고 편리하며 기능이 풍부한 강력한 JVM 힙 메모리 오프라인 분석 도구입니다. JVM 예외 발생 시 기록된 런타임 힙 덤프 스냅샷(Heap dump) 상태를 보여 주며(정상 실행 중에도 힙 덤프 분석이 가능합니다), 메모리 누수 문제를 찾거나 메모리를 많이 소비하는 로직을 최적화하는 데 도움을 줍니다.

OOM이나 GC 문제를 만났을 때 저는 보통 MAT로 dump 파일을 분석하는 것을 가장 먼저 선택하며, 이것이 이 도구가 가장 많이 쓰이는 시나리오이기도 합니다.

MAT에 대한 자세한 소개로는 다음 두 글을 추천합니다. 잘 쓰인 글입니다.

- [JVM 메모리 분석 도구 MAT의 심층 설명과 실습 - 입문편](https://juejin.cn/post/6908665391136899079) (중국어 글)
- [JVM 메모리 분석 도구 MAT의 심층 설명과 실습 - 심화편](https://juejin.cn/post/6911624328472133646) (중국어 글)
