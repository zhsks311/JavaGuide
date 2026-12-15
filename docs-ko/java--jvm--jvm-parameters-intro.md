---
title: 가장 중요한 JVM 파라미터 정리
description: 자주 쓰는 JVM 파라미터와 설정 방법을 정리하고, 메모리 및 GC 튜닝 실무 팁을 함께 소개합니다.
category: Java
tag:
  - JVM
head:
  - - meta
    - name: keywords
      content: JVM 파라미터,힙 크기,스택 크기,GC 설정,성능 튜닝,XX 파라미터
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/jvm-parameters-intro.md

> 이 글은 JavaGuide가 [https://www.baeldung.com/jvm-parameters](https://www.baeldung.com/jvm-parameters)를 번역하고 내용을 대폭 보완한 것입니다.
> 파라미터 문서: [https://docs.oracle.com/javase/8/docs/technotes/tools/unix/java.html](https://docs.oracle.com/javase/8/docs/technotes/tools/unix/java.html)
>
> JDK 버전: 1.8 기준이며, 최신 버전에서 자주 쓰는 파라미터도 보충합니다.

이 글에서는 Java 가상 머신(JVM)에서 가장 자주 사용하는 파라미터 설정을 함께 살펴보며, Java 애플리케이션의 실행 환경을 더 잘 이해하고 튜닝할 수 있도록 도와드리겠습니다.

## 힙 메모리 관련

> Java 힙(Java Heap)은 JVM이 관리하는 메모리 중 가장 큰 영역으로, **모든 스레드가 공유**하며 가상 머신이 시작될 때 생성됩니다. **이 메모리 영역의 유일한 목적은 객체 인스턴스를 저장하는 것이며, 거의 모든 객체 인스턴스와 배열은 힙에 메모리를 할당합니다.**

![메모리 영역의 주요 설정 파라미터](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/pictures/%E5%86%85%E5%AD%98%E5%8C%BA%E5%9F%9F%E5%B8%B8%E8%A7%81%E9%85%8D%E7%BD%AE%E5%8F%82%E6%95%B0.png)

### 힙 메모리 크기 설정 (-Xms 와 -Xmx)

애플리케이션의 실제 요구에 맞게 초기 힙 크기와 최대 힙 크기를 설정하는 것은 성능 튜닝에서 가장 흔한 방법 중 하나입니다. 두 값을 같게 설정하면 런타임에 힙 용량을 조정하는 비용을 줄일 수 있습니다. 반대로 부하가 낮을 때 사용하지 않는 힙 메모리를 반환하고 싶다면 늘어나고 줄어들 여지를 남겨 두어야 합니다. 예를 들어 ZGC는 `-Xms`와 `-Xmx`가 같으면 Uncommit으로 힙 메모리를 반환할 수 없으므로, 지연 시간 목표와 메모리 비용을 고려해 선택해야 합니다.

다음 파라미터로 설정합니다.

```bash
-Xms<heap size>[unit]  # JVM 초기 힙 크기 설정
-Xmx<heap size>[unit]  # JVM 최대 힙 크기 설정
```

- `<heap size>`: 메모리의 구체적인 값을 지정합니다.
- `[unit]`: 메모리 단위를 지정합니다. g (GB), m (MB), k (KB) 등이 있습니다.

**예시:** JVM의 초기 힙과 최대 힙을 모두 4GB로 설정하기

```bash
-Xms4G -Xmx4G
```

### Young Generation 메모리 크기 설정

[Oracle 공식 문서](https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/sizing.html)에 따르면, 힙에서 사용할 수 있는 전체 메모리를 설정한 다음으로 성능에 두 번째로 큰 영향을 주는 요소는 힙에서 `Young Generation`이 차지하는 비율입니다. Young Generation의 기본 크기는 JVM 구현, 플랫폼, 가비지 컬렉터, 힙 크기, 적응형 정책의 영향을 받으므로, 모든 환경에 적용되는 고정된 "최소 1310 MB" 같은 값은 존재하지 않습니다. `NewSize`와 `MaxNewSize`는 각각 Young Generation 크기의 하한과 상한을 제한하는 데 사용합니다.

Young Generation 고정 크기 파라미터를 지원하는 세대별 컬렉터에서는 다음 두 가지 방법으로 Young Generation 메모리 크기를 설정할 수 있습니다.

**1. `-XX:NewSize`와 `-XX:MaxNewSize`로 지정**

```bash
-XX:NewSize=<young size>[unit]    # Young Generation 초기 크기 설정
-XX:MaxNewSize=<young size>[unit] # Young Generation 최대 크기 설정
```

**예시:** Young Generation 최소 512MB, 최대 1024MB로 설정하기

```bash
-XX:NewSize=512m -XX:MaxNewSize=1024m
```

**2. `-Xmn<young size>[unit]`로 지정**

**예시:** Young Generation 크기를 512MB로 고정하기

```bash
-Xmn512m
```

Young Generation 크기를 명시적으로 설정하면 가비지 컬렉터의 적응형 조정 능력이 제한됩니다. [Oracle 공식 문서](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html#extra-options-for-java)는 G1에 `-Xmn`을 설정하지 말 것을 명시적으로 권장합니다. 조정이 필요한지, 필요하다면 어떻게 조정할지는 사용 중인 컬렉터와 GC 로그를 바탕으로 판단해야 합니다.

GC 튜닝 전략에서 매우 중요한 경험칙 중 하나는 다음과 같습니다.

> 새로 생성한 객체가 가능한 한 Young Generation에서 메모리를 할당받고 회수되도록 하세요. Minor GC의 비용은 보통 Full GC보다 훨씬 낮기 때문입니다. GC 로그를 분석하여 Young Generation 공간 할당이 적절한지 판단합니다. 많은 새 객체가 너무 일찍 Old Generation으로 넘어간다면(Promotion), `-Xmn` 또는 `-XX:NewSize/-XX:MaxNewSize`로 Young Generation 크기를 적절히 조정하여 객체가 곧바로 Old Generation으로 들어가는 경우를 최대한 줄이는 것이 목표입니다.

또한 **`-XX:NewRatio=<int>`** 파라미터로 **Old Generation과 전체 Young Generation(Eden과 두 Survivor 영역 포함)의 메모리 크기 비율**을 설정할 수도 있습니다.

예를 들어 `-XX:NewRatio=2`는 Old Generation : Young Generation = 2 : 1, 즉 Young Generation이 전체 힙 크기의 1/3을 차지한다는 뜻입니다. 기본값은 JVM, 컬렉터, 플랫폼의 영향을 받습니다.

```bash
-XX:NewRatio=2
```

### Permanent Generation/Metaspace 크기 설정 (PermGen/Metaspace)

**Java 8부터 클래스 메타데이터는 네이티브 메모리를 사용합니다. `-XX:MaxMetaspaceSize`로 상한을 설정하지 않으면 계속 늘어나는 클래스 메타데이터가 네이티브 메모리를 많이 소비할 수 있습니다. 반면 Permanent Generation은 `-XX:MaxPermSize` 상한의 제약을 받습니다.**

JDK 1.8 이전, Permanent Generation이 완전히 제거되기 전에는 보통 다음 파라미터로 메서드 영역 크기를 조절했습니다.

```bash
-XX:PermSize=N #메서드 영역(Permanent Generation) 초기 크기
-XX:MaxPermSize=N #메서드 영역(Permanent Generation) 최대 크기. 이 값을 넘으면 OutOfMemoryError 예외가 발생합니다: java.lang.OutOfMemoryError: PermGen
```

상대적으로 이 영역에서는 가비지 컬렉션이 자주 일어나지 않지만, 데이터가 메서드 영역에 들어갔다고 해서 "영원히 존재"하는 것은 아닙니다.

**JDK 1.8에서 메서드 영역(HotSpot의 Permanent Generation)은 완전히 제거되었고(JDK 1.7부터 이미 시작되었습니다), 그 자리를 Metaspace가 대신하게 되었습니다. Metaspace는 네이티브 메모리를 사용합니다.**

다음은 자주 쓰는 파라미터입니다.

```bash
-XX:MetaspaceSize=N #Metaspace의 초기 크기 설정 (흔한 오해이며, 뒤에서 설명합니다)
-XX:MaxMetaspaceSize=N #Metaspace의 최대 크기 설정
```

**🐛 정정 (참고: [issue#1947](https://github.com/Snailclimb/JavaGuide/issues/1947))**:

**1. `-XX:MetaspaceSize`는 초기 용량이 아닙니다:** Metaspace의 초기 용량은 `-XX:MetaspaceSize`로 설정되지 않습니다. `-XX:MetaspaceSize`에 어떤 값을 설정하든 64비트 JVM에서 Metaspace의 초기 용량은 보통 고정된 비교적 작은 값입니다(Oracle 문서에서는 약 12MB에서 20MB 사이라고 하며, 실제로는 약 20.8MB로 관찰됩니다).

Oracle 공식 문서 [Other Considerations](https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/considerations.html)에서 언급한 다음 내용을 참고할 수 있습니다.

> Specify a higher value for the option MetaspaceSize to avoid early garbage collections induced for class metadata. The amount of class metadata allocated for an application is application-dependent and general guidelines do not exist for the selection of MetaspaceSize. The default size of MetaspaceSize is platform-dependent and ranges from 12 MB to about 20 MB.
>
> MetaspaceSize의 기본 크기는 플랫폼에 따라 다르며, 12 MB에서 약 20 MB 범위입니다.

또한 다음 실험도 참고해 볼 만합니다: [JVM 파라미터 MetaspaceSize에 대한 오해(중국어 글)](https://mp.weixin.qq.com/s/jqfppqqd98DfAJHZhFbmxA).

**2. 확장과 메타데이터 GC:** Metaspace의 커밋된 공간이 `-XX:MetaspaceSize`에 해당하는 High-Water Mark 임계값에 도달하면, JVM은 클래스를 언로드하고 클래스 메타데이터를 해제하기 위해 가비지 컬렉션을 한 번 수행합니다. 이후 JVM은 해제 효과에 따라 다음 GC를 트리거하는 임계값을 동적으로 높이거나 낮춥니다. 어떤 종류의 컬렉션 사이클을 사용하는지는 가비지 컬렉터와 JDK 버전에 따라 다르므로, 일률적으로 Full GC라고 말할 수는 없습니다. 가비지 컬렉터는 내부적으로 변수 `_capacity_until_GC`를 보고 Metaspace 영역이 임계값에 도달했는지 판단하며, 초기화 코드는 다음과 같습니다.

```c
void MetaspaceGC::initialize() {
  // Set the high-water mark to MaxMetapaceSize during VM initialization since
  // we can't do a GC during initialization.
  _capacity_until_GC = MaxMetaspaceSize;
}
```

**3. `-XX:MaxMetaspaceSize`의 역할:** `-XX:MaxMetaspaceSize`를 명시적으로 설정하지 않으면 Metaspace에는 기본적으로 고정된 상한이 없으며, 계속 늘어나는 클래스 메타데이터가 네이티브 메모리를 많이 소비할 수 있습니다. 이 파라미터를 설정할지, 설정한다면 얼마로 할지는 클래스 메타데이터 사용량과 프로세스의 네이티브 메모리 예산을 고려해 결정해야 합니다. 상한이 너무 작으면 메타데이터 GC 빈도가 늘어나고 `OutOfMemoryError: Metaspace`가 더 일찍 발생할 수도 있으므로, 모든 애플리케이션에 적용되는 권장값은 없습니다.

관련 글: [issue 정정: MaxMetaspaceSize를 지정하지 않아도 메모리가 고갈되지는 않는다 #1204](https://github.com/Snailclimb/JavaGuide/issues/1204).

## 가비지 컬렉션 관련

### 가비지 컬렉터 선택

적절한 가비지 컬렉터(Garbage Collector, GC)를 선택하는 것은 애플리케이션의 처리량과 응답 지연에 매우 중요합니다. 가비지 컬렉션 알고리즘과 컬렉터에 대한 자세한 설명은 필자가 쓴 [JVM 가비지 컬렉션 상세 설명(핵심)](https://javaguide.cn/java/jvm/jvm-garbage-collection.html)을 참고하세요.

JVM은 다양한 상황에 맞는 여러 GC 구현을 제공합니다.

- **Serial GC (직렬 가비지 컬렉터):** 단일 스레드로 GC를 수행하며, 클라이언트 모드나 단일 코어 CPU 환경에 적합합니다. 파라미터: `-XX:+UseSerialGC`.
- **Parallel GC (병렬 가비지 컬렉터):** 여러 스레드로 Young Generation과 Old Generation의 가비지 컬렉션을 수행하며 처리량을 중시합니다. JDK 8 Server VM의 기본 GC이며, JDK 8에서 `-XX:+UseParallelGC`를 켜면 기본적으로 Parallel Old와 함께 동작합니다. 파라미터: `-XX:+UseParallelGC`.
- **CMS GC (Concurrent Mark Sweep 동시 마크-스위프 컬렉터):** 가장 짧은 회수 정지 시간을 목표로 하며, 대부분의 GC 단계를 사용자 스레드와 동시에 실행할 수 있습니다. 응답 시간 요구가 높은 애플리케이션에 적합합니다. JDK 9에서 Deprecated로 표시되었고 JDK 14에서 제거되었습니다. 파라미터: `-XX:+UseConcMarkSweepGC`.
- **G1 GC (Garbage-First Garbage Collector):** JDK 9 이후 HotSpot이 일반적인 Server-class 머신에서 사용하는 기본 GC입니다. 다른 환경에서는 기본 선택이 다를 수 있습니다. 힙을 여러 Region으로 나누어 처리량과 정지 시간의 균형을 맞추고, 사용자가 설정한 정지 시간 목표를 만족시키려 시도합니다. 파라미터: `-XX:+UseG1GC`.
- **ZGC:** 저지연 GC이며, 비교적 최신 JDK 버전이 필요합니다. 파라미터: `-XX:+UseZGC`.
- **Shenandoah GC:** 또 다른 저정지 컬렉터이며, 사용 가능 여부는 JDK 배포판에 따라 다릅니다. 파라미터: `-XX:+UseShenandoahGC`.

### JDK 17 ZGC 파라미터

JDK 17의 ZGC는 세대를 구분하지 않는 컬렉터이며 `-XX:+UseZGC`로 활성화합니다. 튜닝할 때는 먼저 실제 부하에 맞춰 힙과 CPU 예산을 정한 뒤 GC 로그를 보고 파라미터를 조정해야 하며, 다른 서비스의 설정 전체를 그대로 복사하면 안 됩니다.

| 파라미터                               | 의미와 사용 시 주의할 점                                                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `-Xmx`, `-Xms`                         | 최대 힙과 초기/최소 힙 용량. 힙은 살아 있는 객체를 담을 수 있어야 하고, 동시 회수 중의 할당에 대비한 여유 공간도 확보해야 합니다. `-Xmx`는 Java 프로세스 전체의 메모리 상한도 아닙니다. |
| `-XX:ConcGCThreads`                    | 동시 GC 스레드 수. 너무 적으면 회수가 제때 이루어지지 않을 수 있고, 너무 많으면 업무 스레드와 CPU를 두고 경쟁합니다. 먼저 JVM의 자동 선택을 사용하고, 할당 정지, CPU 쿼터, 부하를 바탕으로 수동 설정이 필요한지 검증하세요. |
| `-XX:ZAllocationSpikeTolerance`        | 할당 속도 급증에 대한 허용 계수. JDK 17 기본값은 `2.0`이며 회수 시점 예측에 영향을 줍니다. 힙 확장 비율이 아니며, 충분한 메모리 여유를 대체할 수도 없습니다.                  |
| `-XX:ZCollectionInterval`              | GC 사이클의 최대 간격(초 단위). 기본값 `0`은 이 시간 간격으로는 GC를 트리거하지 않는다는 뜻이며, **GC를 비활성화하는 것이 아닙니다.** 두 GC 사이에 반드시 기다려야 하는 최소 시간으로 이해하면 안 됩니다. |
| `-XX:+ZUncommit`, `-XX:ZUncommitDelay` | 사용하지 않는 힙 메모리를 반환하도록 허용합니다. JDK 17에서는 기본으로 켜져 있고 기본 지연은 `300`초입니다. 반환해도 힙이 `-Xms` 아래로 내려가지는 않으므로, `-Xms`를 `-Xmx`와 같게 설정하면 이 메커니즘은 사실상 동작하지 않습니다. |

위 의미는 [JDK 17 `java` 명령 문서](https://docs.oracle.com/en/java/javase/17/docs/specs/man/java.html)와 [OpenJDK 17 ZGC 파라미터 정의](https://github.com/openjdk/jdk17u/blob/master/src/hotspot/share/gc/z/z_globals.hpp)를 참고해 확인할 수 있습니다. JDK 버전마다 파라미터가 달라질 수 있으므로, 특히 JDK 17에 세대별 ZGC 파라미터 `-XX:+ZGenerational`을 추가하지 않도록 주의하세요.

예를 들어 다음 명령은 GC와 Safepoint 로그를 함께 기록합니다. 힙 크기는 애플리케이션의 리소스 예산에 맞춰 따로 설정해야 합니다.

```bash
java -XX:+UseZGC \
  '-Xlog:gc*,safepoint:file=gc.log:time,uptime,level,tags:filecount=5,filesize=20M' \
  -jar app.jar
```

로그에 Allocation Stall이 나타나면 할당 속도, 살아 있는 객체 양, 사용 가능한 힙 공간, 동시 GC의 CPU 리소스를 종합해 원인을 찾아야 합니다. 주기적 회수 간격을 단순히 줄이는 것은 효과가 없을 수 있고 CPU 오버헤드만 늘릴 수도 있습니다. 컨테이너의 메모리 예산도 Metaspace, 스레드 스택, Direct Memory, JVM 네이티브 오버헤드를 모두 포함해야 하며, `-Xmx`만 보고 컨테이너 상한을 정해서는 안 됩니다.

### GC 로그 기록

운영 환경이나 GC 문제를 조사할 때는 **반드시 GC 로그 기록을 켜 두세요.** 상세한 GC 로그는 GC 문제를 분석하고 해결하는 핵심 근거입니다.

다음은 JDK 8의 GC 로그 파라미터입니다.

```bash
# --- 권장 기본 설정 ---
# 상세 GC 정보 출력
-XX:+PrintGCDetails
# GC 발생 시각의 타임스탬프 출력 (JVM 시작 시점 기준 상대 시간)
# -XX:+PrintGCTimeStamps
# GC 발생 날짜와 시간 출력 (더 많이 사용)
-XX:+PrintGCDateStamps
# GC 로그 파일의 출력 경로 지정. %t로 날짜 시간 타임스탬프를 출력할 수 있음
-Xloggc:/path/to/gc-%t.log

# --- 권장 고급 설정 ---
# 객체 나이 분포 출력 (객체가 Old Generation으로 승격되는 상황을 판단하는 데 도움이 됨)
-XX:+PrintTenuringDistribution
# GC 전후로 힙 정보 출력
-XX:+PrintHeapAtGC
# 각종 참조(Strong/Soft/Weak/Phantom)의 처리 정보 출력
-XX:+PrintReferenceGC
# 애플리케이션 정지 시간 출력 (Stop-The-World, STW)
-XX:+PrintGCApplicationStoppedTime

# --- GC 로그 파일 롤링 설정 ---
# GC 로그 파일 롤링 활성화
-XX:+UseGCLogFileRotation
# 롤링 로그 파일 개수 설정 (예: 최근 14개 유지)
-XX:NumberOfGCLogFiles=14
# 로그 파일당 최대 크기 설정 (예: 50MB)
-XX:GCLogFileSize=50M

# --- 선택적 보조 진단 설정 ---
# Safepoint 통계 정보 출력 (STW 원인 분석에 도움이 됨)
# -XX:+PrintSafepointStatistics
# -XX:PrintSafepointStatisticsCount=1
```

JDK 9 이후에는 통합 JVM 로깅 프레임워크인 `-Xlog`를 사용해야 합니다. 예를 들어 다음 설정은 상세 GC 정보를 기록하고 크기 기준 롤링을 활성화합니다.

```bash
-Xlog:gc*:file=/path/to/gc-%t.log:time,uptime,level,tags:filecount=14,filesize=50M
```

예전 파라미터가 모두 계속 사용 가능한 것은 아닙니다. 일부 파라미터는 다른 옵션으로 매핑되거나, Deprecated되거나, 아예 인식되지 않습니다. 예를 들어 `PrintGCDetails`는 `-Xlog:gc*`에, `PrintTenuringDistribution`은 `-Xlog:gc+age*=debug`에, `PrintGCApplicationStoppedTime`은 `-Xlog:safepoint`에 대응합니다. 대상 JDK의 `java` 명령 문서와 `java -Xlog:help` 출력을 기준으로 삼아야 합니다.

## OOM 처리

대규모 애플리케이션에서 메모리 부족 오류를 만나는 일은 매우 흔하며, 이는 다시 애플리케이션 크래시로 이어질 수 있습니다. 이는 매우 중요한 상황이지만 재현을 통해 문제를 해결하기는 어렵습니다.

그래서 JVM은 힙 메모리를 물리 파일로 덤프하는 파라미터를 제공하며, 이 파일은 나중에 누수를 찾는 데 사용할 수 있습니다.

```bash
# Java 힙이 고갈되어 OOME가 발생할 때 힙 덤프 파일 생성
-XX:+HeapDumpOnOutOfMemoryError

# 힙 덤프 파일 또는 디렉터리 지정. 디렉터리를 지정하면 JVM이 기본 이름 java_pid<pid>.hprof를 사용
-XX:HeapDumpPath=/data/dumps/

# (선택) OOM 발생 시 지정한 명령 또는 스크립트 실행
# 예: 알림 전송 또는 서비스 재시작 시도 (신중하게 사용해야 함)
# -XX:OnOutOfMemoryError="<command> <args>"
# 예시: -XX:OnOutOfMemoryError="sh /path/to/notify.sh"

# (선택) GC 오버헤드 제한 검사 활성화
# GC 시간이 전체 시간에서 차지하는 비율이 지나치게 높고(기본 98%) 회수 효과가 거의 없으면(기본 힙 메모리의 2% 미만),
# OOM을 앞당겨 던져서 애플리케이션이 GC에 오래 묶여 멈춰 있는 것을 방지합니다.
-XX:+UseGCOverheadLimit
```

## 그 밖에 자주 쓰는 파라미터

- `-server`: Server 모드의 HotSpot VM을 명시적으로 활성화합니다. (64비트 JVM에서는 보통 기본값입니다.)
- `-XX:+UseStringDeduplication`: (JDK 8u20+) 내용이 같은 String 객체를 찾아 내부 문자 데이터 배열을 공유하게 하여 메모리 사용량을 줄이려고 시도합니다. JDK 8에서 내부 배열은 `char[]`이고, Compact Strings가 활성화된 최신 JDK에서는 보통 `byte[]`입니다. 이 옵션은 문자열 중복 제거를 지원하는 컬렉터(예: G1)를 사용해야 합니다.
- `-XX:SurvivorRatio=<ratio>`: Eden 영역과 개별 Survivor 영역의 크기 비율을 설정합니다. 예를 들어 `-XX:SurvivorRatio=8`은 Eden:Survivor = 8:1을 의미합니다.
- `-XX:MaxTenuringThreshold=<threshold>`: 객체가 Young Generation에서 Old Generation으로 승격되는 최대 나이 임계값을 설정합니다(객체가 Minor GC를 한 번 거치고 살아남을 때마다 나이가 1 증가합니다). 기본값은 컬렉터와 JDK 버전에 따라 다르며, 예를 들어 JDK 8 문서에서 Parallel GC의 기본값은 15, CMS의 기본값은 6입니다.
- `-XX:+DisableExplicitGC`: JVM이 `System.gc()` 같은 명시적 GC 요청을 무시하게 하지만, JVM은 필요할 때 스스로 GC를 수행합니다. 명시적 요청이 Full GC를 보장하지도 않습니다. 이 파라미터를 켤지는 Direct Memory 정리, 프레임워크 동작, 사용하는 컬렉터를 종합해 평가해야 하며 일률적으로 말할 수 없습니다.
- `-XX:+UseLargePages`: (운영체제 지원 필요) 4KB 대신 2MB 같은 큰 메모리 페이지를 사용하려고 시도합니다. 메모리 집약적 애플리케이션의 성능을 높일 수 있지만 신중한 테스트가 필요합니다.
- `-XX:MinHeapFreeRatio=<percent>` / `-XX:MaxHeapFreeRatio=<percent>`: 이 파라미터 쌍을 지원하는 컬렉터에서 GC 후 기대하는 힙 여유 비율을 제어하며 힙 용량 조정에 관여합니다. 구체적인 동작은 컬렉터에 따라 다르며, 이 파라미터 쌍이 ZGC의 용량 및 반환 정책을 대신할 수는 없습니다.

**참고:** 다음 파라미터는 최신 JVM 버전에서 **Deprecated되었거나, 제거되었거나, 기본으로 켜져 있어 수동 설정이 필요 없을** 수 있습니다.

- `-XX:+UseLWPSynchronization`: 오래된 동기화 전략 옵션으로, 최신 JVM에는 보통 더 최적화된 구현이 있습니다.
- `-XX:LargePageSizeInBytes`: 보통 `-XX:+UseLargePages`가 자동으로 결정하거나 OS 설정으로 정해집니다.
- `-XX:+UseStringCache`: 제거되었습니다.
- `-XX:+UseCompressedStrings`: 오래된 실험적 옵션으로 이미 제거되었습니다. JDK 9에서 도입된 Compact Strings는 별개의 구현입니다.
- `-XX:+OptimizeStringConcat`: 구버전 HotSpot C2의 문자열 연결 최적화 옵션입니다. JDK 9부터 문자열 연결은 주로 `invokedynamic`과 `StringConcatFactory`로 구현되므로 둘을 같은 스위치로 보면 안 됩니다.

## 정리

이 글은 Java 개발자를 위해 자주 쓰는 JVM 파라미터 설정을 실용적으로 정리한 가이드로, Java 애플리케이션의 성능과 안정성을 이해하고 최적화하는 데 도움이 되도록 작성되었습니다. 글에서는 다음 내용을 중점적으로 강조했습니다.

1. **힙 메모리 설정:** 배포 환경에 맞춰 초기 힙과 최대 힙 메모리(`-Xms`, `-Xmx`)를 설정하고, 고정 힙 용량의 성능 이점과 탄력적으로 메모리를 반환해야 하는 요구 사이에서 균형을 잡습니다. Young Generation 크기를 명시적으로 설정할지는 가비지 컬렉터와 GC 로그를 보고 판단해야 합니다. G1에는 보통 `-Xmn` 설정을 권하지 않으며, JDK 17의 비세대형 ZGC에는 Young Generation이 없습니다.
2. **Metaspace 관리(Java 8+):** `-XX:MetaspaceSize`는 메타데이터 GC를 트리거하는 초기 High-Water Mark 임계값을 설정하는 것이며, Metaspace의 초기 용량이 아닙니다. `-XX:MaxMetaspaceSize`는 클래스 메타데이터가 사용하는 네이티브 메모리를 제한할 수 있지만, 구체적인 상한은 애플리케이션의 실제 상황에 따라 정해야 합니다.
3. **가비지 컬렉터 선택과 로그:** 다양한 GC 알고리즘이 적합한 상황을 소개했고, 운영 및 테스트 환경에서 상세 GC 로그를 켜는 것이 문제 조사에 필수적임을 강조했습니다. JDK 8에서는 기존 GC 로그 파라미터를, JDK 9 이후에는 `-Xlog`를 사용합니다.
4. **OOM 장애 조사:** `-XX:+HeapDumpOnOutOfMemoryError` 같은 파라미터로 OOM 발생 시 힙 덤프 파일을 자동 생성하여 이후 메모리 누수를 분석하는 방법을 설명했습니다.
5. **기타 파라미터:** 문자열 중복 제거 같은 유용한 파라미터를 간단히 소개하고, 일부 오래된 파라미터의 현재 상태를 짚었습니다.

구체적인 문제 조사와 튜닝 사례는 필자가 정리한 [JVM 운영 환경 문제 조사 및 성능 튜닝 사례](https://javaguide.cn/java/jvm/jvm-in-action.html)를 참고하세요.
