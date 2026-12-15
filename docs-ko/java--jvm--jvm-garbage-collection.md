---
title: JVM 가비지 컬렉션 상세 해설(핵심)
description: "JVM 가비지 컬렉션 상세 해설: GC 알고리즘(Mark-Sweep, Copying, Mark-Compact), 세대별 컬렉션 메커니즘, 주요 가비지 컬렉터(Serial, Parallel, CMS, G1, ZGC, Shenandoah), GC 튜닝 실전까지 전반적으로 설명합니다."
category: Java
tag:
  - JVM
head:
  - - meta
    - name: keywords
      content: JVM 가비지 컬렉션,GC 알고리즘,가비지 컬렉터,세대별 컬렉션,Mark-Sweep,Copying 알고리즘,G1 GC,ZGC,Shenandoah,GC 튜닝
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/jvm-garbage-collection.md

> 별도 설명이 없는 한 모두 HotSpot 가상 머신을 기준으로 합니다.
>
> 이 글은 『Java 가상 머신 심층 이해: JVM 고급 특성과 모범 사례』(중국어 도서)를 바탕으로 정리하고 보충한 것입니다.
>
> 자주 나오는 면접 질문:
>
> - 객체가 죽었는지 어떻게 판단하나요(두 가지 방법).
> - 강한 참조, 소프트 참조, 약한 참조, 팬텀 참조를 간단히 소개해 주세요(팬텀 참조와 소프트·약한 참조의 차이, 소프트 참조를 사용할 때의 이점).
> - 상수가 폐기 상수인지 어떻게 판단하나요
> - 클래스가 쓸모없는 클래스인지 어떻게 판단하나요
> - 가비지 컬렉션 알고리즘에는 어떤 것이 있고, 각각의 특징은 무엇인가요?
> - HotSpot은 왜 새 세대와 올드 세대로 나누나요?
> - 자주 쓰는 가비지 컬렉터에는 어떤 것이 있나요?
> - CMS, G1 컬렉터를 소개해 주세요.
> - Minor GC와 Full GC는 어떻게 다른가요?

## 들어가며

각종 메모리 오버플로 문제를 조사해야 할 때, 또는 가비지 컬렉션이 시스템이 더 높은 동시성에 도달하는 데 병목이 될 때에는, 이러한 "자동화" 기술에 대해 필요한 모니터링과 조정을 해야 합니다.

## 힙 공간의 기본 구조

Java의 자동 메모리 관리는 주로 객체 메모리의 회수와 객체 메모리의 할당을 대상으로 합니다. 또한 Java 자동 메모리 관리의 가장 핵심적인 기능은 **힙** 메모리에서의 객체 할당과 회수입니다.

Java 힙은 가비지 컬렉터가 관리하는 주요 영역이므로 **GC 힙(Garbage Collected Heap)** 이라고도 부릅니다.

가비지 컬렉션 관점에서 보면, 오늘날의 컬렉터는 대부분 세대별 가비지 컬렉션 알고리즘을 사용하므로 Java 힙은 여러 개의 서로 다른 영역으로 나뉩니다. 덕분에 각 영역의 특성에 맞는 가비지 컬렉션 알고리즘을 선택할 수 있습니다.

JDK 7 및 그 이전 버전의 HotSpot에서 GC는 보통 아래 세 부분으로 나누어 설명하며, 이 중 영구 세대는 메서드 영역의 구현이고 Java 힙에 속하지 않습니다.

1. 새 세대 메모리(Young Generation)
2. 올드 세대(Old Generation)
3. 영구 세대(Permanent Generation)

아래 그림에서 Eden 영역과 두 개의 Survivor 영역 S0, S1은 모두 새 세대에 속하고, 가운데 층은 올드 세대, 맨 아래 층은 영구 세대에 속합니다.

![힙 메모리 구조](https://oss.javaguide.cn/github/javaguide/java/jvm/hotspot-heap-structure.png)

**JDK 8에서는 PermGen(영구 세대)이 제거되었고, 클래스 메타데이터는 네이티브 메모리를 사용하는 Metaspace(메타스페이스)에 저장되도록 바뀌었습니다.**

힙 공간 구조에 대한 더 자세한 설명은 [Java 메모리 영역 상세 해설](java--jvm--memory-area.md) 글을 다시 살펴보세요.

## 메모리 할당과 회수 원칙

### 객체는 우선 Eden 영역에 할당된다

대부분의 경우 객체는 새 세대의 Eden 영역에 할당됩니다. Eden 영역에 할당할 공간이 충분하지 않으면 가상 머신은 Minor GC를 한 번 수행합니다. 이제 실제로 테스트해 보겠습니다.

테스트 코드:

```java
public class GCTest {
  public static void main(String[] args) {
    byte[] allocation1, allocation2;
    allocation1 = new byte[30900*1024];
  }
}
```

다음과 같이 실행합니다.
![](https://oss.javaguide.cn/github/javaguide/java/jvm/25178350.png)

추가한 인자: `-XX:+PrintGCDetails`
![](https://oss.javaguide.cn/github/javaguide/java/jvm/run-with-PrintGCDetails.png)

실행 결과(빨간색 글씨의 설명은 틀렸으며, JDK 1.7의 영구 세대에 해당하는 것이 맞습니다):

![](https://oss.javaguide.cn/github/javaguide/java/jvm/28954286.jpg)

위 그림에서 Eden 영역 메모리가 거의 다 할당된 것을 볼 수 있습니다(프로그램이 아무 일을 하지 않아도 새 세대는 2000여 k의 메모리를 사용합니다).

그렇다면 `allocation2`에도 메모리를 할당하면 어떻게 될까요?

```java
allocation2 = new byte[900*1024];
```

![](https://oss.javaguide.cn/github/javaguide/java/jvm/28128785.jpg)

`allocation2`에 메모리를 할당할 때 Eden 영역 메모리는 이미 거의 다 할당된 상태였습니다.

Eden 영역에 할당할 공간이 충분하지 않으면 가상 머신은 Minor GC를 한 번 수행합니다. GC 도중 가상 머신은 `allocation1`을 Survivor 공간에 넣을 수 없다는 것을 발견하므로, **할당 보증(Allocation Guarantee) 메커니즘** 을 통해 새 세대의 객체를 미리 올드 세대로 옮길 수밖에 없습니다. 올드 세대에는 `allocation1`을 저장할 공간이 충분하므로 Full GC는 발생하지 않습니다. Minor GC를 수행한 뒤, 이후에 할당되는 객체가 Eden 영역에 들어갈 수 있다면 여전히 Eden 영역에 메모리가 할당됩니다. 다음 코드를 실행해 확인할 수 있습니다.

```java
public class GCTest {

  public static void main(String[] args) {
    byte[] allocation1, allocation2,allocation3,allocation4,allocation5;
    allocation1 = new byte[32000*1024];
    allocation2 = new byte[1000*1024];
    allocation3 = new byte[1000*1024];
    allocation4 = new byte[1000*1024];
    allocation5 = new byte[1000*1024];
  }
}

```

### 큰 객체는 곧바로 올드 세대로 들어간다

큰 객체란 연속된 메모리 공간을 많이 필요로 하는 객체(예: 문자열, 배열)를 말합니다.

큰 객체를 곧바로 올드 세대에 넣는 동작은 가상 머신이 동적으로 결정하며, 실제로 사용하는 가비지 컬렉터와 관련 인자에 따라 달라집니다. 큰 객체를 곧바로 올드 세대에 넣는 것은 큰 객체가 새 세대에 들어가지 않게 하여 새 세대의 가비지 컬렉션 빈도와 비용을 줄이려는 최적화 전략입니다.

- G1 가비지 컬렉터는 크기가 Region의 절반 이상인 객체를 Humongous Object로 간주하고, 올드 세대에 속하는 연속된 Humongous Region에 곧바로 할당합니다. Region 크기는 `-XX:G1HeapRegionSize`로 설정할 수 있습니다.
- 다른 컬렉터가 큰 객체를 올드 세대에 곧바로 할당하는지, 그리고 어떤 조건에서 그렇게 하는지는 구체적인 컬렉터와 JDK 버전에 따라 다르며, 하나의 범용 임계값으로 요약할 수 없습니다.

### 오래 살아남은 객체는 올드 세대로 들어간다

가상 머신이 세대별 컬렉션 개념으로 메모리를 관리하는 이상, 메모리를 회수할 때 어떤 객체를 새 세대에 두고 어떤 객체를 올드 세대에 둘지 구분할 수 있어야 합니다. 이를 위해 가상 머신은 각 객체에 객체 나이(Age) 카운터를 부여합니다.

대부분의 경우 객체는 먼저 Eden 영역에 할당됩니다. 객체가 Eden에서 태어나 첫 번째 Minor GC를 거친 뒤에도 살아남고 Survivor가 수용할 수 있다면, Survivor 공간(s0 또는 s1)으로 이동하며 객체 나이는 1로 설정됩니다(Eden 영역 -> Survivor 영역으로 이동한 뒤 객체의 초기 나이가 1이 됩니다).

객체가 Survivor에서 Minor GC를 한 번 견뎌 낼 때마다 나이가 1살씩 늘어나며, 나이가 승격 임계값(promotion threshold)에 도달하면 올드 세대로 승격됩니다. `-XX:MaxTenuringThreshold`는 객체 승격 나이의 최대 임계값을 설정하는 데 쓰이며, 기본값은 가비지 컬렉터에 따라 다릅니다. 예를 들어 JDK 8에서 Parallel GC의 기본값은 15이고 CMS의 기본값은 6입니다. 실제 승격 임계값은 JVM이 동적으로 조정하기도 합니다.

> 정정([issue552](https://github.com/Snailclimb/JavaGuide/issues/552)): "Hotspot은 모든 객체를 순회할 때 나이가 작은 것부터 큰 것 순으로 객체가 차지하는 크기를 누적하며, 누적된 어떤 나이의 크기가 survivor 영역의 50%(기본값이 50%이며 `-XX:TargetSurvivorRatio=percent`로 설정할 수 있습니다. [issue1199](https://github.com/Snailclimb/JavaGuide/issues/1199) 참고)를 넘으면, 이 나이와 MaxTenuringThreshold 중 더 작은 값을 새로운 승격 나이 임계값으로 삼습니다."
>
> jdk8 공식 문서 인용: <https://docs.oracle.com/javase/8/docs/technotes/tools/unix/java.html>.
>
> ![](https://oss.javaguide.cn/java-guide-blog/image-20210523201742303.png)
>
> **동적 나이 계산 코드는 다음과 같습니다.**
>
> ```c++
> uint ageTable::compute_tenuring_threshold(size_t survivor_capacity) {
> //survivor_capacity는 survivor 공간의 크기
> size_t desired_survivor_size = (size_t)((((double)survivor_capacity)*TargetSurvivorRatio)/100);
> size_t total = 0;
> uint age = 1;
> while (age < table_size) {
> //sizes 배열은 각 나이대 객체의 크기
> total += sizes[age];
> if (total > desired_survivor_size) {
> break;
> }
> age++;
> }
> uint result = age < MaxTenuringThreshold ? age : MaxTenuringThreshold;
> ...
> }
>
> ```
>
> 추가 보충 설명([issue672](https://github.com/Snailclimb/JavaGuide/issues/672)): **기본 승격 나이가 15라는 말의 출처는 대부분 『Java 가상 머신 심층 이해』라는 책입니다.**
> Oracle 공식 사이트에서 [관련 가상 머신 인자](https://docs.oracle.com/javase/8/docs/technotes/tools/unix/java.html)를 읽어 보면 `-XX:MaxTenuringThreshold=threshold`에 다음과 같은 설명이 있습니다.
>
> **Sets the maximum tenuring threshold for use in adaptive GC sizing. The largest value is 15. The default value is 15 for the parallel (throughput) collector, and 6 for the CMS collector. 기본 승격 나이가 모두 15인 것은 아니며, 가비지 컬렉터에 따라 구분해야 합니다. CMS는 6입니다.**

### GC가 주로 일어나는 영역

저우즈밍 선생은 『Java 가상 머신 심층 이해』 제2판 P92에서 다음과 같이 썼습니다.

> ~~_"올드 세대 GC(Major GC/Full GC)는 올드 세대에서 발생하는 GC를 말한다……"_~~

위 설명은 『Java 가상 머신 심층 이해』 제3판에서 이미 바로잡혔습니다. R 대의 답변에 감사드립니다.

![R 대의 답변](https://oss.javaguide.cn/github/javaguide/java/jvm/rf-hotspot-vm-gc.png)

**정리:**

HotSpot VM의 구현 기준으로, 그 안의 GC는 정확히 분류하면 크게 두 종류뿐입니다.

부분 컬렉션(Partial GC):

- 새 세대 컬렉션(Minor GC / Young GC): 새 세대만 대상으로 가비지 컬렉션을 수행합니다.
- 올드 세대 컬렉션(Major GC / Old GC): 올드 세대만 대상으로 가비지 컬렉션을 수행합니다. 다만 Major GC는 문맥에 따라 힙 전체 컬렉션을 가리키는 데 쓰이기도 한다는 점에 유의해야 합니다.
- 혼합 컬렉션(Mixed GC): 새 세대 전체와 올드 세대 일부를 대상으로 가비지 컬렉션을 수행합니다.

힙 전체 컬렉션(Full GC): Java 힙 전체를 대상으로 컬렉션을 수행합니다. 메서드 영역의 클래스 메타데이터를 함께 회수하는지는 컬렉터, JDK 버전, 클래스 언로드 조건에 따라 달라집니다.

### 공간 할당 보증

공간 할당 보증은 Minor GC 이전에 올드 세대에 새 세대의 모든 객체를 수용할 만한 남은 공간이 있는지 보장하기 위한 것입니다.

『Java 가상 머신 심층 이해』 3장은 공간 할당 보증을 다음과 같이 설명합니다.

> JDK 6 Update 24 이전에는 Minor GC가 발생하기 전에 가상 머신이 먼저 올드 세대의 최대 연속 가용 공간이 새 세대 모든 객체의 총 공간보다 큰지 확인해야 했습니다. 이 조건이 성립하면 이번 Minor GC는 안전함이 보장됩니다. 성립하지 않으면 가상 머신은 먼저 `-XX:HandlePromotionFailure` 인자의 설정값이 보증 실패(Handle Promotion Failure)를 허용하는지 확인합니다. 허용한다면 올드 세대의 최대 연속 가용 공간이 이전에 올드 세대로 승격된 객체들의 평균 크기보다 큰지 계속 확인하고, 크면 이번 Minor GC가 위험하긴 하지만 Minor GC를 시도합니다. 작거나 `-XX: HandlePromotionFailure` 설정이 위험 감수를 허용하지 않으면 이때는 Full GC를 대신 수행해야 합니다.
>
> JDK 6 Update 24 이후의 규칙은, 올드 세대의 연속 공간이 새 세대 객체의 총 크기 또는 이전 승격들의 평균 크기보다 크기만 하면 Minor GC를 수행하고, 그렇지 않으면 Full GC를 수행하는 것으로 바뀌었습니다.

## 죽은 객체 판단 방법

힙에는 거의 모든 객체 인스턴스가 들어 있으므로, 힙에 대한 가비지 컬렉션을 하기 전의 첫 단계는 어떤 객체가 이미 죽었는지(즉, 어떤 경로로도 더 이상 사용될 수 없는 객체인지) 판단하는 것입니다.

### 참조 카운팅 방식

객체에 참조 카운터를 추가합니다.

- 어딘가에서 객체를 참조할 때마다 카운터를 1 증가시킵니다.
- 참조가 무효가 되면 카운터를 1 감소시킵니다.
- 카운터가 0인 객체는 언제든 더 이상 사용될 수 없는 객체입니다.

**이 방식은 구현이 간단하지만, 현재 주류 Java 가상 머신은 이 알고리즘으로 객체 생명주기를 관리하지 않습니다. 중요한 이유 중 하나는 이 알고리즘만으로는 객체 간 순환 참조 문제를 해결할 수 없기 때문입니다.**

![객체 간 순환 참조](https://oss.javaguide.cn/github/javaguide/java/jvm/object-circular-reference.png)

객체 간 상호 참조 문제란 아래 코드와 같습니다. 객체 `objA`와 `objB`가 서로를 참조하는 것 말고는 이 두 객체를 가리키는 참조가 전혀 없습니다. 하지만 서로를 참조하기 때문에 두 객체의 참조 카운터는 모두 0이 아니며, 따라서 참조 카운팅 알고리즘은 GC 컬렉터에 이들을 회수하라고 알려 줄 수 없습니다.

```java
public class ReferenceCountingGc {
    Object instance = null;
    public static void main(String[] args) {
        ReferenceCountingGc objA = new ReferenceCountingGc();
        ReferenceCountingGc objB = new ReferenceCountingGc();
        objA.instance = objB;
        objB.instance = objA;
        objA = null;
        objB = null;
    }
}
```

### 도달 가능성 분석 알고리즘

이 알고리즘의 기본 아이디어는 **"GC Roots"** 라고 부르는 일련의 객체를 시작점으로 삼아, 이 노드들에서부터 아래로 탐색해 나가는 것입니다. 노드가 지나간 경로를 참조 체인(reference chain)이라고 하며, 어떤 객체가 GC Roots와 어떤 참조 체인으로도 연결되어 있지 않다면 이 객체는 사용할 수 없으므로 회수되어야 한다는 것이 증명됩니다.

아래 그림에서 `Object 6 ~ Object 10`은 서로 참조 관계가 있지만 GC Roots에서 도달할 수 없으므로 회수되어야 하는 객체입니다.

![도달 가능성 분석 알고리즘](https://oss.javaguide.cn/github/javaguide/java/jvm/jvm-gc-roots.png)

**어떤 객체를 GC Roots로 쓸 수 있을까요?**

- 가상 머신 스택(스택 프레임의 로컬 변수 테이블)에서 참조하는 객체
- 네이티브 메서드 스택(Native 메서드)에서 참조하는 객체
- 메서드 영역에서 클래스 정적 속성이 참조하는 객체
- 메서드 영역에서 상수가 참조하는 객체
- 동기화 락이 잡고 있는 모든 객체
- JNI(Java Native Interface)가 참조하는 객체

**객체가 회수될 수 있다는 것이 반드시 회수된다는 뜻일까요?**

`finalize()` 메서드를 오버라이드했고 이 메서드가 아직 실행된 적 없는 객체의 경우, HotSpot은 객체가 도달 불가능함을 확인한 뒤 해당 파이널라이저 참조를 대기 큐에 넣고 Finalizer 스레드가 비동기로 처리하게 할 수 있습니다. 객체가 `finalize()` 메서드 안에서 참조 체인상의 객체와 다시 연관을 맺으면 일시적으로 회수를 피할 수 있고, 그렇지 않으면 이후의 가비지 컬렉션에서 회수 가능 상태를 다시 확인합니다. 이 과정은 흔히 "두 번 표시(two-time marking)"로 요약되지만, 가비지 컬렉터가 `finalize()` 메서드의 실행을 동기적으로 기다린다는 뜻은 아니며 이 메서드가 반드시 호출된다고 보장하지도 않습니다.

> `Object` 클래스의 `finalize` 메서드는 줄곧 나쁜 설계로 여겨져 왔으며, Java 언어의 부담이 되어 Java 언어의 안전성과 GC 성능에 악영향을 주었습니다. `Object.finalize()`는 JDK 9부터 deprecated되었고, JEP 421은 JDK 18에서 파이널라이제이션 메커니즘을 제거 예정으로 표시했습니다. 새 코드는 이에 의존해서는 안 됩니다.
>
> 참고:
>
> - [JEP 421: Deprecate Finalization for Removal](https://openjdk.java.net/jeps/421)
> - [이제 finalize 메서드는 잊을 때가 되었다](https://mp.weixin.qq.com/s/LW-paZAMD08DP_3-XCUxmg) (중국어 글)

### 참조 유형 정리

참조 카운팅 방식으로 객체의 참조 수를 판단하든, 도달 가능성 분석으로 객체의 참조 체인이 도달 가능한지 판단하든, 객체의 생존 여부 판정은 모두 "참조"와 관련이 있습니다.

JDK 1.2 이전에 Java에서 참조의 정의는 매우 전통적이었습니다. reference 타입의 데이터에 저장된 값이 다른 메모리 조각의 시작 주소를 나타내면, 그 메모리 조각이 하나의 참조를 나타낸다고 했습니다.

JDK 1.2 이후 Java는 참조의 개념을 확장하여 참조를 강한 참조, 소프트 참조, 약한 참조, 팬텀 참조의 네 가지로 나누었습니다(참조 강도가 점차 약해집니다). 강한 참조는 프로그램 코드에서 흔히 존재하는 일반적인 참조 대입이고, 소프트 참조, 약한 참조, 팬텀 참조에 해당하는 JDK의 클래스는 각각 `SoftReference`, `WeakReference`, `PhantomReference`입니다.

![Java 참조 유형 정리](https://oss.javaguide.cn/github/javaguide/java/jvm/java-reference-type.png)

**1. 강한 참조(StrongReference)**

강한 참조는 사실상 프로그램 코드에서 흔히 존재하는 참조 대입으로, 가장 널리 쓰이는 참조입니다. 코드는 다음과 같습니다.

```java
String strongReference = new String("abc");
```

어떤 객체에 여전히 강한 참조로 접근할 수 있다면, 이는 **없어서는 안 될 생활필수품** 과 비슷하여 가비지 컬렉터가 회수하지 않습니다. 메모리 공간이 부족할 때 Java 가상 머신은 강하게 도달 가능한 객체를 함부로 회수해서 메모리 부족 문제를 해결하느니 `OutOfMemoryError` 에러를 던져 프로그램을 비정상 종료시키는 쪽을 택합니다.

**2. 소프트 참조(SoftReference)**

어떤 객체가 소프트 참조만 가지고 있다면, 이는 **있어도 없어도 그만인 생활용품** 과 비슷합니다. 소프트 참조 코드는 다음과 같습니다.

```java
// --- 예시1 ---
String str = new String("abc");
SoftReference<String> softReference1 = new SoftReference<>(str);
str = null; // 강한 참조 제거

// --- 예시2 ---
SoftReference<String> softReference2 = new SoftReference<>(new String("def")); // 익명 객체
```

소프트 참조 객체는 메모리 압박이 클 때 회수될 수 있지만, JVM이 메모리가 부족할 때에만 정리한다고 보장하지는 않습니다. 유일하게 강하게 보장되는 것은 OutOfMemoryError를 던지기 전에 소프트 참조로만 도달 가능한 모든 객체가 반드시 정리된다는 점입니다. 가비지 컬렉터가 회수하지 않는 한 그 객체는 프로그램에서 사용할 수 있습니다. 소프트 참조는 메모리에 민감한 고속 캐시를 구현하는 데 쓸 수 있습니다.

소프트 참조는 참조 큐(ReferenceQueue)와 함께 사용할 수 있습니다. 가비지 컬렉터가 소프트 참조를 클리어한 후, 같은 시점 또는 나중에 참조 큐에 등록된 소프트 참조를 해당 큐에 추가합니다. 참조가 큐에 들어갔다는 것은 가비지 컬렉터가 해당 도달 가능성 변화를 감지했음을 의미하며, 객체가 차지하던 메모리가 물리적으로 해제되었음을 증명하는 용도는 아닙니다.

**3. 약한 참조(WeakReference)**

어떤 객체가 약한 참조만 가지고 있다면, 이는 **있어도 없어도 그만인 생활용품** 과 비슷합니다. 약한 참조 코드는 다음과 같습니다.

```java
// --- 예시1 ---
String str = new String("abc");
WeakReference<String> weakReference1 = new WeakReference<>(str);
str = null; //강한 참조 제거

// --- 예시2 ---
WeakReference<String> weakReference2 = new WeakReference<>(new String("abc")); // 익명 객체
```

약한 참조와 소프트 참조의 차이는, 약한 참조만 가진 객체가 더 짧은 생명주기를 가진다는 점입니다. 가비지 컬렉터가 어떤 객체가 약하게만 도달 가능하다고 판단하면, 그 객체를 가리키는 약한 참조를 원자적으로 클리어합니다. 다만 클리어 동작은 가비지 컬렉션이 일어날 때에야 수행되므로, 객체가 약하게 도달 가능해진 뒤 즉시 회수된다고 보장되지는 않습니다.

약한 참조도 참조 큐(ReferenceQueue)와 함께 사용할 수 있습니다. 가비지 컬렉터가 약한 참조를 클리어한 후, 같은 시점 또는 나중에 참조 큐에 등록된 약한 참조를 해당 큐에 추가합니다.

**4. 팬텀 참조(PhantomReference)**

"팬텀 참조"는 이름 그대로 있으나 마나 한 참조이며, 다른 참조들과 달리 팬텀 참조는 가비지 컬렉터가 그것이 가리키는 객체를 회수하는 것을 막지 않습니다. 팬텀 참조 코드는 다음과 같습니다.

```java
// --- 예시1 ---
String str = new String("abc");
ReferenceQueue queue = new ReferenceQueue();
// 팬텀 참조 생성, 반드시 참조 큐와 연결해야 함
PhantomReference phantomReference1 = new PhantomReference(str, queue);
str = null; // 강한 참조 제거

// --- 예시2 ---
PhantomReference phantomReference2 = new PhantomReference(new String("abc"), queue); // 익명 객체
```

**팬텀 참조는 주로 객체의 도달 가능성이 변경되었다는 알림을 받고, 참조 큐와 함께 정리 작업을 예약하는 데 쓰입니다.**

**팬텀 참조와 소프트·약한 참조의 한 가지 차이는 다음과 같습니다.** 팬텀 참조는 보통 참조 큐(ReferenceQueue)와 함께 사용합니다. 가비지 컬렉터가 객체가 팬텀하게 도달 가능한 상태(phantom reachable)에 들어갔다고 판단하면 관련 팬텀 참조를 클리어하고, 같은 시점 또는 나중에 참조 큐에 등록된 팬텀 참조를 큐에 넣습니다. `PhantomReference.get()`은 항상 `null`을 반환하므로 프로그램은 팬텀 참조를 통해 객체를 다시 얻을 수 없습니다. 팬텀 참조는 주로 객체에 더 이상 접근할 수 없게 된 뒤 정리 작업을 예약하는 데 사용됩니다.

특히 주의할 점은, 소프트 참조는 주로 메모리에 민감한 캐시를 구현하는 데 쓰이지만 애플리케이션에 `OutOfMemoryError`가 발생하지 않는다고 보장하지는 못한다는 것입니다. 메모리 오버플로는 힙 외 리소스 고갈 등의 원인으로도 발생할 수 있습니다.

### 상수가 폐기 상수인지 어떻게 판단할까?

문자열 상수 풀에서 주로 회수되는 것은 폐기된 상수입니다. 그렇다면 어떤 상수가 폐기 상수인지 어떻게 판단할까요?

~~**JDK 1.7 및 이후 버전의 JVM은 런타임 상수 풀을 메서드 영역에서 빼내어, Java 힙(Heap)에 런타임 상수 풀을 저장하는 영역을 따로 마련했습니다.**~~

> **🐛 정정(참고: [issue747](https://github.com/Snailclimb/JavaGuide/issues/747), [reference](https://blog.csdn.net/q5706503/article/details/84640762))**:
>
> 1. **JDK 1.7 이전에는 런타임 상수 풀이 논리적으로 문자열 상수 풀을 포함하며 메서드 영역에 저장되었고, 이때 hotspot 가상 머신은 메서드 영역을 영구 세대로 구현했습니다.**
> 2. **JDK 1.7에서는 문자열 상수 풀이 메서드 영역에서 힙으로 옮겨졌습니다. 여기서는 런타임 상수 풀을 언급하지 않았는데, 즉 문자열 상수 풀만 따로 힙으로 옮겨졌고 런타임 상수 풀의 나머지 내용은 여전히 메서드 영역, 즉 hotspot의 영구 세대에 있다는 뜻입니다.**
> 3. **JDK 1.8에서 hotspot은 영구 세대를 제거하고 메타스페이스(Metaspace)로 대체했습니다. 이때 문자열 상수 풀은 여전히 힙에 있고 런타임 상수 풀은 여전히 메서드 영역에 있으며, 다만 메서드 영역의 구현이 영구 세대에서 메타스페이스(Metaspace)로 바뀌었을 뿐입니다.**

문자열 상수 풀에 문자열 "abc"가 있고, 현재 어떤 String 객체도 이 문자열 상수를 참조하지 않는다면 상수 "abc"는 폐기 상수라는 뜻입니다. 이때 메모리 회수가 일어나고 필요하다면 "abc"는 시스템에 의해 상수 풀에서 정리됩니다.

### 클래스가 쓸모없는 클래스인지 어떻게 판단할까?

메서드 영역에서 주로 회수되는 것은 쓸모없는 클래스입니다. 그렇다면 어떤 클래스가 쓸모없는 클래스인지 어떻게 판단할까요?

상수가 "폐기 상수"인지 판정하는 것은 비교적 간단하지만, 클래스가 "쓸모없는 클래스"인지 판정하는 조건은 훨씬 까다롭습니다. 클래스는 아래 3가지 조건을 동시에 만족해야 **"쓸모없는 클래스"** 로 인정됩니다.

- 해당 클래스의 모든 인스턴스가 이미 회수되었습니다. 즉, Java 힙에 이 클래스의 인스턴스가 하나도 존재하지 않습니다.
- 해당 클래스를 로드한 `ClassLoader`가 이미 회수되었습니다.
- 해당 클래스에 대응하는 `java.lang.Class` 객체가 어디에서도 참조되지 않으며, 어디에서도 리플렉션으로 이 클래스의 메서드에 접근할 수 없습니다.

> JNI 시나리오에서는 세 번째 조건에 특히 주의해야 합니다. `NewGlobalRef`로 만든 `jclass` 전역 참조도 클래스가 언로드되는 것을 막습니다. 흔한 함정 중 하나는 JNI 계층이 리플렉션 결과를 캐시하는 경우입니다. `jmethodID`/`jfieldID`는 클래스가 로드된 상태로 유지될 때에만 유효함이 보장되므로, 장시간 실행되는 프로그램은 보통 `jclass`에 대한 전역 참조를 만들어 클래스를 살려 둡니다. 이는 이 전역 참조가 해제되지 않는 한 해당 클래스를 영원히 언로드할 수 없다는 뜻이기도 합니다([issue#2908](https://github.com/Snailclimb/JavaGuide/issues/2908) 참고).

가상 머신은 위 3가지 조건을 만족하는 쓸모없는 클래스를 회수할 수 있습니다. 여기서 말하는 것은 어디까지나 "할 수 있다"일 뿐이며, 객체처럼 사용되지 않으면 반드시 회수된다는 뜻이 아닙니다.

## 가비지 컬렉션 알고리즘

### Mark-Sweep 알고리즘

Mark-Sweep(Mark-and-Sweep) 알고리즘은 "표시(Mark)"와 "청소(Sweep)" 단계로 나뉩니다. 먼저 회수할 필요가 없는 모든 객체를 표시하고, 표시가 끝난 뒤 표시되지 않은 모든 객체를 한꺼번에 회수합니다.

이것은 가장 기본적인 컬렉션 알고리즘이며, 이후의 알고리즘들은 모두 이 알고리즘의 단점을 개선해서 얻은 것입니다. 이 가비지 컬렉션 알고리즘은 두 가지 뚜렷한 문제를 일으킵니다.

1. **효율 문제**: 표시와 청소 두 과정의 효율이 모두 높지 않습니다.
2. **공간 문제**: 표시·청소 후 불연속적인 메모리 단편화가 대량으로 발생합니다.

![Mark-Sweep 알고리즘](https://oss.javaguide.cn/github/javaguide/java/jvm/mark-and-sweep-garbage-collection-algorithm.png)

회수 가능한 객체(도달 불가능한 객체)를 표시하는지, 회수 불가능한 객체(도달 가능한 객체)를 표시하는지에 대해서는 의견이 분분합니다. 두 설명 모두 문제는 없으며, 저는 개인적으로 후자에 더 기웁니다.

전자의 이해를 따른다면 전체 Mark-Sweep 과정은 대략 다음과 같습니다.

1. 객체가 생성될 때 표시 비트를 부여하며, 이를 0(false)이라고 가정합니다.
2. 표시 단계에서 모든 도달 가능한 객체(또는 사용자가 참조할 수 있는 객체)의 표시 비트를 1(true)로 설정합니다.
3. 스캔 단계에서 청소되는 것은 표시 비트가 0(false)인 객체입니다.

### Copying 알고리즘

Mark-Sweep 알고리즘의 효율 문제와 메모리 단편화 문제를 해결하기 위해 Copying(복사) 컬렉션 알고리즘이 등장했습니다. 이 알고리즘은 메모리를 같은 크기의 두 블록으로 나누어 매번 그중 한 블록만 사용합니다. 이 블록의 메모리를 다 쓰면 살아남은 객체를 다른 블록으로 복사한 다음, 사용했던 공간을 한꺼번에 정리합니다. 이렇게 하면 매번 메모리 회수가 메모리 구간의 절반에 대해 이루어집니다.

![Copying 알고리즘](https://oss.javaguide.cn/github/javaguide/java/jvm/copying-garbage-collection-algorithm.png)

Mark-Sweep 알고리즘을 개선했지만 여전히 다음과 같은 문제가 있습니다.

- **가용 메모리 감소**: 가용 메모리가 원래의 절반으로 줄어듭니다.
- **올드 세대에 부적합**: 살아남은 객체의 수가 많으면 복사 성능이 매우 나빠집니다.

### Mark-Compact 알고리즘

Mark-Compact(Mark-and-Compact) 알고리즘은 올드 세대의 특성에 맞게 제안된 표시 알고리즘입니다. 표시 과정은 여전히 "Mark-Sweep" 알고리즘과 같지만, 이후 단계에서는 회수 가능한 객체를 직접 회수하지 않고 살아 있는 모든 객체를 한쪽 끝으로 이동시킨 다음 끝 경계 밖의 메모리를 곧바로 정리합니다.

![Mark-Compact 알고리즘](https://oss.javaguide.cn/github/javaguide/java/jvm/mark-and-compact-garbage-collection-algorithm.png)

정리(compact) 단계가 추가되므로 효율도 높지 않아, 올드 세대처럼 가비지 컬렉션 빈도가 그리 높지 않은 시나리오에 적합합니다.

### 세대별 컬렉션 알고리즘

전통적인 세대별 가비지 컬렉터는 객체의 생존 주기에 따라 메모리를 여러 블록으로 나눕니다. 보통 Java 힙을 새 세대와 올드 세대로 나누며, 이렇게 하면 각 세대의 특성에 맞는 가비지 컬렉션 알고리즘을 선택할 수 있습니다. 다만 가비지 컬렉터가 항상 세대별 설계를 쓰는 것은 아니라는 점에 유의해야 합니다. 예를 들어 초기의 ZGC는 비세대형 컬렉터였습니다.

예를 들어 새 세대에서는 매번 컬렉션할 때마다 대량의 객체가 죽으므로 "Copying" 알고리즘을 선택할 수 있으며, 적은 수의 객체를 복사하는 비용만 치르면 매번 가비지 컬렉션을 끝낼 수 있습니다. 반면 올드 세대의 객체는 생존 확률이 비교적 높고 이를 위한 추가 할당 보증 공간도 없으므로, "Mark-Sweep" 또는 "Mark-Compact" 알고리즘으로 가비지 컬렉션을 해야 합니다.

**꼬리 질문:** HotSpot은 왜 새 세대와 올드 세대로 나누나요?

위의 세대별 컬렉션 알고리즘 소개를 바탕으로 답하면 됩니다.

## 가비지 컬렉터

**컬렉션 알고리즘이 메모리 회수의 방법론이라면, 가비지 컬렉터는 메모리 회수의 구체적인 구현입니다.**

각 컬렉터를 비교하긴 하지만, 가장 좋은 컬렉터 하나를 골라내려는 것은 아닙니다. 지금까지 가장 좋은 가비지 컬렉터는 등장한 적이 없고, 만능 가비지 컬렉터는 더더욱 없기 때문입니다. **우리가 할 수 있는 일은 구체적인 애플리케이션 시나리오에 맞는 가비지 컬렉터를 선택하는 것입니다.** 생각해 보세요. 어떤 시나리오에서든 두루 적합한 완벽한 컬렉터가 존재한다면 HotSpot 가상 머신이 그렇게 많은 서로 다른 가비지 컬렉터를 구현하지 않았을 것입니다.

Oracle/OpenJDK HotSpot의 일반적인 Server VM 환경에서의 기본 가비지 컬렉터는 다음과 같습니다(실제 선택은 플랫폼과 실행 환경의 영향도 받으며 `java -XX:+PrintCommandLineFlags -version` 명령으로 확인할 수 있습니다).

- JDK 8: Parallel Scavenge(새 세대) + Parallel Old(올드 세대)
- JDK 9 이후: G1

### Serial 컬렉터

Serial(직렬) 컬렉터는 가장 기본적이고 역사가 가장 오래된 가비지 컬렉터입니다. 이름만 봐도 단일 스레드 컬렉터라는 것을 알 수 있습니다. 이 컬렉터의 **"단일 스레드"** 라는 의미는 하나의 가비지 컬렉션 스레드만 사용해 가비지 컬렉션 작업을 수행한다는 뜻일 뿐 아니라, 더 중요하게는 가비지 컬렉션 작업을 수행하는 동안 다른 모든 작업 스레드를 일시 정지(**"Stop The World"**)해야 하며 컬렉션이 끝날 때까지 이어진다는 뜻입니다.

**새 세대는 Mark-Copy 알고리즘을, 올드 세대는 Mark-Compact 알고리즘을 사용합니다.**

![Serial 컬렉터](https://oss.javaguide.cn/github/javaguide/java/jvm/serial-garbage-collector.png)

가상 머신 설계자들은 물론 Stop The World가 사용자 경험에 나쁜 영향을 준다는 것을 알고 있으므로, 이후의 가비지 컬렉터 설계에서는 중단 시간이 계속 짧아지고 있습니다(여전히 중단은 있으며, 가장 뛰어난 가비지 컬렉터를 찾는 과정은 계속되고 있습니다).

그렇다면 Serial 컬렉터가 다른 가비지 컬렉터보다 나은 점은 없을까요? 물론 있습니다. **단순하고 효율적**이라는 점입니다(다른 컬렉터의 단일 스레드 방식과 비교했을 때). Serial 컬렉터는 스레드 간 상호작용 오버헤드가 없으므로 자연스럽게 높은 단일 스레드 컬렉션 효율을 얻을 수 있습니다. Serial 컬렉터는 Client 모드에서 실행되는 가상 머신에게는 괜찮은 선택입니다.

### ParNew 컬렉터

ParNew 컬렉터는 사실상 Serial 컬렉터의 멀티스레드 버전입니다. 멀티스레드로 가비지 컬렉션을 수행한다는 점을 제외하면 나머지 동작(제어 인자, 컬렉션 알고리즘, 회수 전략 등)은 Serial 컬렉터와 완전히 같습니다.

ParNew는 새 세대만 담당하며 Mark-Copy 알고리즘을 사용합니다. 보통 올드 세대를 담당하는 CMS 컬렉터와 함께 사용합니다.

![ParNew 컬렉터 ](https://oss.javaguide.cn/github/javaguide/java/jvm/parnew-garbage-collector.png)

CMS를 여전히 지원하는 JDK 버전에서 ParNew는 CMS의 새 세대 파트너입니다. CMS는 JDK 14에서 제거되었으므로 이 조합은 구버전 HotSpot에만 적용됩니다.

**병렬과 동시 개념 보충:**

- **병렬(Parallel)**: 여러 가비지 컬렉션 스레드가 병렬로 동작하지만, 이때 사용자 스레드는 여전히 대기 상태에 있음을 뜻합니다.

- **동시(Concurrent)**: 사용자 스레드와 가비지 컬렉션 스레드가 동시에 실행됨을 뜻합니다(하지만 반드시 병렬인 것은 아니며 번갈아 실행될 수도 있습니다). 사용자 프로그램은 계속 실행되고, 가비지 컬렉터는 다른 CPU에서 실행됩니다.

### Parallel Scavenge 컬렉터

Parallel Scavenge 컬렉터도 Mark-Copy 알고리즘을 사용하는 멀티스레드 컬렉터로, 겉보기에는 ParNew와 거의 똑같습니다. **그렇다면 어떤 특별한 점이 있을까요?**

```bash
-XX:+UseParallelGC

    Parallel 컬렉터 사용(JDK 8에서는 기본적으로 Parallel Old와 함께 사용)

-XX:+UseParallelOldGC

    Parallel 컬렉터 + 올드 세대 병렬 사용
```

Parallel Scavenge 컬렉터의 관심사는 처리량(Throughput, CPU를 효율적으로 이용하는 것)입니다. CMS 같은 가비지 컬렉터의 관심사는 주로 사용자 스레드의 중단 시간(사용자 경험 향상)입니다. 처리량이란 CPU가 사용자 코드를 실행하는 데 쓴 시간과 CPU 총 소비 시간의 비율입니다. Parallel Scavenge 컬렉터는 사용자가 가장 적합한 중단 시간이나 최대 처리량을 찾을 수 있도록 많은 인자를 제공합니다. 컬렉터의 동작을 잘 모르거나 수동 최적화가 어렵다면, Parallel Scavenge 컬렉터와 적응형 조절 전략(adaptive tuning)을 함께 사용해 메모리 관리 최적화를 가상 머신에 맡기는 것도 좋은 선택입니다.

**새 세대는 Mark-Copy 알고리즘을, 올드 세대는 Mark-Compact 알고리즘을 사용합니다.**

![Parallel Old 컬렉터 동작 개념도](https://oss.javaguide.cn/github/javaguide/java/jvm/parallel-scavenge-garbage-collector.png)

**이것이 JDK 1.8의 기본 컬렉터입니다.**

`java -XX:+PrintCommandLineFlags -version` 명령으로 확인합니다.

```bash
-XX:InitialHeapSize=262921408 -XX:MaxHeapSize=4206742528 -XX:+PrintCommandLineFlags -XX:+UseCompressedClassPointers -XX:+UseCompressedOops -XX:+UseParallelGC
java version "1.8.0_211"
Java(TM) SE Runtime Environment (build 1.8.0_211-b12)
Java HotSpot(TM) 64-Bit Server VM (build 25.211-b12, mixed mode)
```

JDK 1.8은 기본적으로 Parallel Scavenge + Parallel Old를 사용하며, -XX:+UseParallelGC 인자를 지정하면 기본적으로 -XX:+UseParallelOldGC도 지정한 것이 되고, -XX:-UseParallelOldGC로 이 기능을 비활성화할 수 있습니다.

### Serial Old 컬렉터

**Serial 컬렉터의 올드 세대 버전**으로, 마찬가지로 단일 스레드 컬렉터입니다. 주된 용도는 두 가지입니다. 하나는 JDK 1.5 및 그 이전 버전에서 Parallel Scavenge 컬렉터와 함께 사용하는 것이고, 다른 하나는 CMS 컬렉터의 예비 방안(fallback)으로 사용하는 것입니다.

![Serial 컬렉터](https://oss.javaguide.cn/github/javaguide/java/jvm/serial-garbage-collector.png)

### Parallel Old 컬렉터

**Parallel Scavenge 컬렉터의 올드 세대 버전**입니다. 멀티스레드와 "Mark-Compact" 알고리즘을 사용합니다. 처리량과 CPU 리소스를 중시하는 환경에서는 Parallel Scavenge 컬렉터와 Parallel Old 컬렉터를 우선 고려할 수 있습니다.

![Parallel Old 컬렉터 동작 개념도](https://oss.javaguide.cn/github/javaguide/java/jvm/parallel-scavenge-garbage-collector.png)

### CMS 컬렉터

**CMS(Concurrent Mark Sweep) 컬렉터는 최단 회수 중단 시간을 목표로 하는 컬렉터입니다. 사용자 경험을 중시하는 애플리케이션에서 사용하기에 매우 적합합니다.**

**CMS(Concurrent Mark Sweep) 컬렉터는 HotSpot 가상 머신 최초의 진정한 의미의 동시(Concurrent) 컬렉터로, 가비지 컬렉션 스레드와 사용자 스레드가 (기본적으로) 동시에 일하도록 처음으로 구현했습니다.**

이름의 **Mark Sweep**이라는 두 단어에서 알 수 있듯 CMS 컬렉터는 **"Mark-Sweep" 알고리즘**으로 구현되며, 앞의 여러 가비지 컬렉터에 비해 동작 과정이 좀 더 복잡합니다. 전체 과정은 네 단계로 나뉩니다.

- **초기 표시(Initial Mark):** 짧은 중단이 있으며, root와 직접 연결된 객체(루트 객체)를 표시합니다.
- **동시 표시(Concurrent Mark):** GC 스레드와 사용자 스레드를 동시에 가동하고, 클로저 구조를 사용해 도달 가능한 객체를 기록합니다. 하지만 이 단계가 끝날 때 이 클로저 구조가 현재의 모든 도달 가능 객체를 포함한다고 보장하지는 못합니다. 사용자 스레드가 참조 필드를 계속 갱신할 수 있어서 GC 스레드가 도달 가능성 분석의 실시간성을 보장할 수 없기 때문입니다. 그래서 이 알고리즘은 이렇게 참조가 갱신된 위치들을 추적하고 기록합니다.
- **재표시(Remark):** 재표시 단계는 동시 표시 중 사용자 프로그램이 계속 실행되면서 표시 결과가 바뀐 객체들의 표시 기록을 수정하기 위한 것입니다. 이 단계의 중단 시간은 일반적으로 초기 표시 단계보다 약간 길고, 동시 표시 단계보다는 훨씬 짧습니다.
- **동시 청소(Concurrent Sweep):** 사용자 스레드를 가동한 채로 GC 스레드가 표시되지 않은 영역을 청소하기 시작합니다.

![CMS 컬렉터](https://oss.javaguide.cn/github/javaguide/java/jvm/cms-garbage-collector.png)

이름에서 알 수 있듯 우수한 가비지 컬렉터이며, 주요 장점은 **동시 컬렉션, 낮은 중단**입니다. 하지만 다음 세 가지 뚜렷한 단점이 있습니다.

- **CPU 리소스에 민감합니다.**
- **부유 가비지(floating garbage)를 처리할 수 없습니다.**
- **사용하는 회수 알고리즘인 "Mark-Sweep" 알고리즘 때문에 컬렉션이 끝났을 때 대량의 공간 단편화가 발생합니다.**

**CMS 가비지 컬렉터는 Java 9에서 deprecated로 표시되었고 Java 14에서 제거되었습니다.**

### G1 컬렉터

**G1(Garbage-First)은 서버 지향 가비지 컬렉터로, 주로 다중 프로세서와 대용량 메모리를 갖춘 머신을 대상으로 합니다. 매우 높은 확률로 GC 중단 시간 요구 사항을 만족시키면서도 높은 처리량 성능 특성을 갖추고 있습니다.**

JDK 1.7에서 HotSpot 가상 머신의 중요한 진화 특징으로 여겨졌습니다. 다음과 같은 특징을 갖습니다.

- **병렬과 동시**: G1은 CPU와 멀티코어 환경의 하드웨어 이점을 충분히 활용하여 여러 CPU(CPU 또는 CPU 코어)로 Stop-The-World 중단 시간을 단축합니다. 다른 컬렉터라면 원래 Java 스레드를 멈추고 수행해야 했을 일부 GC 동작도, G1 컬렉터는 동시 방식으로 java 프로그램이 계속 실행되게 할 수 있습니다.
- **세대별 컬렉션**: G1은 다른 컬렉터의 도움 없이도 독립적으로 GC 힙 전체를 관리할 수 있지만, 그래도 세대 개념은 유지합니다.
- **공간 통합**: CMS의 "Mark-Sweep" 알고리즘과 달리 G1은 전체적으로 보면 "Mark-Compact" 알고리즘 기반의 컬렉터이고, 국소적으로 보면 "Mark-Copy" 알고리즘 기반으로 구현되었습니다.
- **예측 가능한 중단**: 이것은 G1이 CMS보다 우위에 있는 또 하나의 큰 장점입니다. 중단 시간을 줄이는 것은 G1과 CMS 모두의 공통 관심사입니다. G1은 사용자가 설정한 중단 시간 목표에 따라 예측 모델을 세우고 회수 집합을 선택하지만, 이 목표는 소프트 목표(soft goal)이며 매번의 중단이 지정한 값을 넘지 않는다고 보장하지는 않습니다.

G1 컬렉터의 동작은 대략 다음 단계로 나뉩니다.

- **초기 표시**: 짧은 중단(Stop-The-World, STW)이 있으며, GC Roots가 직접 참조할 수 있는 객체를 표시합니다. 즉, 직접 도달 가능한 모든 살아 있는 객체를 표시합니다.
- **동시 표시**: 애플리케이션과 동시에 실행되며 도달 가능한 모든 객체를 표시합니다. 이 단계는 힙 크기와 객체 수에 따라 오래 걸릴 수 있습니다.
- **최종 표시**: 짧은 중단(STW)이 있으며, 동시 표시 단계가 끝난 뒤에 남은 소량의 미처리 참조 변경을 처리합니다.
- **선별 회수**: 표시 결과에 따라 회수 가치가 높은 영역을 선택하고, 살아 있는 객체를 새 영역으로 복사하며 이전 영역의 메모리를 회수합니다. 이 단계에는 하나 이상의 중단(STW)이 포함되며, 구체적인 횟수는 회수의 복잡도에 따라 달라집니다.

![G1 컬렉터](https://oss.javaguide.cn/github/javaguide/java/jvm/g1-garbage-collector.png)

**G1 컬렉터는 백그라운드에서 우선순위 목록을 유지하며, 매번 허용된 컬렉션 시간에 맞춰 회수 가치가 가장 큰 Region을 우선 선택합니다(이것이 Garbage-First라는 이름의 유래입니다).** 이렇게 Region으로 메모리 공간을 나누고 우선순위에 따라 영역을 회수하는 방식은, 제한된 시간 안에 G1 컬렉터가 최대한 높은 컬렉션 효율을 낼 수 있도록 보장합니다(메모리를 잘게 쪼개서 다루는 셈입니다).

**JDK 9부터 G1 가비지 컬렉터가 기본 가비지 컬렉터가 되었습니다.**

### ZGC 컬렉터

ZGC는 낮은 지연 시간을 목표로 하는 가비지 컬렉터입니다. 표시, 객체 이동 같은 주요 작업을 애플리케이션 스레드와 동시에 실행하고, 컬러드 포인터(colored pointer)와 배리어 메커니즘으로 객체가 이동한 뒤에도 올바르게 접근할 수 있도록 보장합니다. 여전히 STW 단계가 있지만, 설계 목표는 중단을 매우 짧게 유지하고 힙 크기, 살아 있는 객체 수, 스레드 수에 따라 눈에 띄게 늘어나지 않게 하는 것입니다.

여기서 JDK 버전을 구분해야 합니다. 초기 ZGC의 스레드 스택 처리는 여전히 중단 시간에 영향을 주었습니다. JDK 16의 [JEP 376](https://openjdk.org/jeps/376)이 스레드 스택 처리 등의 작업을 동시 단계로 옮겼으므로, JDK 17 ZGC를 소개할 때 초기 버전의 중단 모델을 그대로 적용해서는 안 됩니다.

#### ZGC의 버전과 활성화 방법

| JDK 버전   | ZGC의 변화                                                                | 활성화 인자                                    |
| ---------- | ------------------------------------------------------------------------- | ---------------------------------------------- |
| JDK 11~14  | 실험적 기능으로 도입([JEP 333](https://openjdk.org/jeps/333))             | `-XX:+UnlockExperimentalVMOptions -XX:+UseZGC` |
| JDK 15~20  | 정식 기능이 되었으며 비세대형 모드 사용([JEP 377](https://openjdk.org/jeps/377)) | `-XX:+UseZGC`                           |
| JDK 21, 22 | 세대형 모드 추가, 기본값은 여전히 비세대형 모드                           | 세대형 모드는 `-XX:+UseZGC -XX:+ZGenerational` 사용 |
| JDK 23     | ZGC를 선택하면 기본적으로 세대형 모드 사용                                | `-XX:+UseZGC`                                  |
| JDK 24 이후 | 비세대형 모드 제거                                                        | `-XX:+UseZGC`                                  |

**ZGC가 기본적으로 세대형 모드를 사용한다고 해서 JVM이 기본적으로 ZGC를 사용한다는 뜻은 아닙니다.** 일반적인 Server-class 환경에서 HotSpot의 기본 선택은 여전히 G1이며, ZGC를 사용하려면 명시적으로 설정해야 합니다. 예를 들어 JDK 17에서 실행하려면 다음과 같이 합니다.

```bash
java -XX:+UseZGC -jar app.jar
```

JDK 17은 `-XX:+ZGenerational`을 지원하지 않으며, 세대형 ZGC의 튜닝 경험을 그대로 가져와 적용해서도 안 됩니다. 세대형 모드의 발전 과정은 [JEP 439](https://openjdk.org/jeps/439), [JEP 474](https://openjdk.org/jeps/474), [JEP 490](https://openjdk.org/jeps/490)을 참고하세요.

#### 중단 시간이 매우 짧으면 API 응답이 반드시 더 빨라질까?

그렇지 않습니다. GC 중단은 요청 소요 시간의 일부일 뿐입니다. 느린 요청의 원인이 주로 데이터베이스, 락 경합, 다운스트림 서비스 또는 CPU 포화라면, ZGC로 바꿔도 API의 P99 지연 시간은 크게 변하지 않을 수 있습니다. 동시 GC는 CPU도 소비하므로, CPU 할당량이 빠듯한 서비스에서는 이 경합이 처리량과 요청 지연 시간에 영향을 줄 수 있습니다.

또한 **낮은 STW 중단이 애플리케이션 스레드가 메모리 부족 때문에 영원히 대기하지 않는다는 뜻은 아닙니다.** 객체 할당이 너무 빠르거나, 힙 공간이 부족하거나, 동시 회수가 할당 속도를 따라가지 못하면 ZGC에서 Allocation Stall(할당 중단)이 발생할 수 있습니다. 힙 용량은 살아 있는 객체를 담는 것 외에도 동시 회수 중에 새로 할당되는 객체를 위한 공간을 남겨 두어야 합니다.

컬렉터의 실제 이점을 평가할 때는 먼저 같은 JDK에서 G1과 ZGC를 비교하고, JDK 업그레이드의 이점은 별도로 평가하여 버전 업그레이드, 코드 변경, 컬렉터 전환의 효과가 뒤섞이지 않도록 하길 권장합니다. 카나리 배포 기간에는 다음을 함께 관찰합니다.

- **비즈니스 지표**: 같은 부하에서의 처리량, P99/P999 지연 시간, 타임아웃 비율, 에러율.
- **GC 지표**: 중단 분포, 회수 주기, 할당 속도, 회수 후 생존량, 그리고 할당 중단이 발생하는지 여부.
- **리소스 지표**: CPU 사용률과 컨테이너 스로틀링, 프로세스 메모리, 힙 외 메모리, 피크 부하에서의 여유.

인자 설정과 흔한 오해는 [JVM 인자 상세 해설의 JDK 17 ZGC 인자](java--jvm--jvm-parameters-intro.md#jdk-17-zgc-파라미터)를 참고하세요. 운영 환경에서 전환하기 전에는 검증된 기존 컬렉터 설정과 애플리케이션 버전을 보관해 두고, 롤백을 촉발하는 비즈니스 지표를 명확히 해야 합니다.

ZGC 컬렉터에 대한 자세한 소개로는 다음 글들을 읽어 보시길 추천합니다.

- [역대 GC 알고리즘의 관점에서 ZGC 분석하기 - 징둥 기술](https://mp.weixin.qq.com/s/ExkB40cq1_Z0ooDzXn7CVw) (중국어 글)
- [차세대 가비지 컬렉터 ZGC의 탐구와 실전 - 메이퇀 기술팀](https://tech.meituan.com/2020/08/06/ZGC-in-Meituan.html) (중국어 글)
- [궁극의 면접 단골 지식: JVM 가비지 컬렉터 G1&ZGC 상세 해설 - 알리윈 개발자](https://mp.weixin.qq.com/s/Ywj3XMws0IIK-kiUllN87Q) (중국어 글)

### Shenandoah 컬렉터

ZGC와 비슷하게 Shenandoah도 낮은 지연 시간을 지향하는 컬렉터로, Red Hat이 주도해 개발했으며 Java 12에서 [JEP 189](https://openjdk.org/jeps/189)를 통해 실험적 기능으로 도입되었고 Java 15부터 정식 기능이 되었습니다([JEP 379](https://openjdk.org/jeps/379)).

Shenandoah의 핵심 아이디어는 **동시 컴팩션(concurrent compaction)** 입니다. 힙 정리 작업의 대부분이 애플리케이션 스레드와 동시에 진행되며, 중단 시간을 서브밀리초 수준으로 제어할 수 있고 힙 크기의 영향을 받지 않습니다. 주로 **포워딩 포인터(Brooks Pointer)** 와 **읽기 배리어(read barrier)** 를 통해, 동시 컴팩션 중 객체가 이동하더라도 애플리케이션 스레드에게는 투명하게 보이도록 구현합니다.

주의할 점은, 초기 Shenandoah는 초기 ZGC와 마찬가지로 비세대형 컬렉터였고 처리량 면에서 어느 정도 대가가 있었다는 것입니다. 세대형 Shenandoah는 여전히 발전 중이며([JEP 535](https://openjdk.org/jeps/535), [JEP 521](https://openjdk.org/jeps/521) 등) 계속 지켜볼 만합니다.

다음 인자로 Shenandoah를 활성화할 수 있습니다.

```bash
java -XX:+UseShenandoahGC className
```

> 참고: Shenandoah는 Oracle JDK의 기본 지원 목록에 없으며, 주로 OpenJDK(Red Hat, Amazon Corretto 등의 배포판)와 함께 제공됩니다. 사용 전에 사용 중인 JDK 배포판이 Shenandoah를 포함하고 기본적으로 활성화하는지 확인해야 합니다(`-XX:+PrintFlagsFinal -version | grep UseShenandoahGC`).

## 참고 자료

- 『Java 가상 머신 심층 이해: JVM 고급 특성과 모범 사례(제2판)』 (중국어 도서)
- The Java® Virtual Machine Specification - Java SE 8 Edition：<https://docs.oracle.com/javase/specs/jvms/se8/html/index.html>
