---
title: Java 메모리 영역 상세 설명(핵심)
description: JVM 메모리 영역 상세 설명. Java 런타임 데이터 영역(힙, 메서드 영역, 가상 머신 스택, 네이티브 메서드 스택, 프로그램 카운터), 객체 생성 과정, 메모리 할당 전략, 객체 접근 위치 지정 방식을 깊이 있게 분석합니다.
category: Java
tag:
  - JVM
head:
  - - meta
    - name: keywords
      content: JVM 메모리 영역,런타임 데이터 영역,힙 메모리,메서드 영역,가상 머신 스택,프로그램 카운터,객체 생성,Java 메모리 모델
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/memory-area.md

> 별도로 언급하지 않는 한 모두 HotSpot 가상 머신을 기준으로 합니다.
>
> 이 글은 《깊이 있게 이해하는 Java 가상 머신: JVM 고급 특성과 모범 사례》(중국어 도서)를 바탕으로 정리하고 보충했습니다.
>
> 자주 나오는 면접 질문:
>
> - Java 메모리 영역(런타임 데이터 영역)을 소개해 주세요
> - Java 객체의 생성 과정(5단계이며, 외워서 쓸 수 있고 각 단계에서 가상 머신이 무엇을 하는지 알아야 합니다)
> - 객체 접근 위치를 지정하는 두 가지 방식(핸들과 직접 포인터 방식)

## 들어가며

Java 프로그래머는 가상 머신의 자동 메모리 관리 메커니즘 덕분에 C/C++ 개발자처럼 모든 new 연산마다 대응하는 delete/free 연산을 작성할 필요가 없으며, 메모리 누수와 메모리 오버플로 문제도 잘 발생하지 않습니다. 하지만 Java 프로그래머가 메모리 제어권을 Java 가상 머신에 맡긴 만큼, 메모리 누수나 오버플로 문제가 발생했을 때 가상 머신이 메모리를 어떻게 사용하는지 모르면 오류를 조사하는 일이 매우 어려운 작업이 됩니다.

## 런타임 데이터 영역

Java 가상 머신은 Java 프로그램을 실행하는 동안 자신이 관리하는 메모리를 여러 개의 서로 다른 데이터 영역으로 나눕니다.

JDK 1.8과 그 이전 버전은 약간 다르므로, 여기서는 JDK 1.7과 JDK 1.8 두 버전을 예로 들어 소개합니다.

**JDK 1.7**:

![Java 런타임 데이터 영역(JDK1.7)](https://oss.javaguide.cn/github/javaguide/java/jvm/java-runtime-data-areas-jdk1.7.png)

**JDK 1.8**:

![Java 런타임 데이터 영역(JDK1.8 )](https://oss.javaguide.cn/github/javaguide/java/jvm/java-runtime-data-areas-jdk1.8.png)

**스레드 전용 영역:**

- 프로그램 카운터
- 가상 머신 스택
- 네이티브 메서드 스택

**스레드 공유 영역:**

- 힙
- 메서드 영역

Direct Memory는 이러한 영역과 함께 자주 논의되지만 《Java 가상 머신 사양》이 정의하는 런타임 데이터 영역이 아니며, 사양에서 말하는 "스레드 공유 런타임 데이터 영역"으로 취급해서도 안 됩니다.

Java 가상 머신 사양이 런타임 데이터 영역에 대해 정한 규정은 상당히 느슨합니다. 힙을 예로 들면, 힙은 연속된 공간일 수도 있고 연속되지 않을 수도 있습니다. 힙의 크기는 고정일 수도 있고 런타임에 필요에 따라 확장될 수도 있습니다. 가상 머신 구현자는 어떤 가비지 컬렉션 알고리즘으로든 힙을 관리할 수 있으며, 가비지 컬렉션을 전혀 하지 않아도 무방합니다.

### 프로그램 카운터

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef feature fill:#00838F,color:#fff,rx:10,ry:10;
    classDef function fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef state fill:#E99151,color:#fff,rx:10,ry:10;
    classDef lifecycle fill:#E4C189,color:#333,rx:10,ry:10;
    classDef warning fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(JVM 프로그램 카운터):::main

    %% 분기1: 기본 특성
    Root --> Attr[핵심 특성]:::feature
    Attr --> Attr1[스레드 전용/독립 저장]:::feature
    Attr --> Attr2[작은 메모리 공간]:::feature

    %% 분기2: 핵심 기능
    Root --> Func[주요 기능]:::function
    Func --> Func1[코드 흐름 제어: 분기/반복/예외]:::function
    Func --> Func2[스레드 복구: 전환 위치 기록]:::function

    %% 분기3: 실행 상태
    Root --> Run[실행 상태]:::state
    Run --> Run1[Java 메서드: 바이트코드 명령어 주소 기록]:::state
    Run --> Run2[Native 메서드: Undefined]:::state

    %% 분기4: 생명주기와 예외
    Root --> Life[생명주기와 예외]:::lifecycle
    Life --> Life1[스레드 생성 시 생성/소멸]:::lifecycle
    Life --> Life2[OutOfMemoryError가 없는 유일한 영역]:::warning

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

프로그램 카운터는 비교적 작은 메모리 공간으로, 현재 스레드가 실행하는 바이트코드의 줄 번호 표시기로 볼 수 있습니다. 바이트코드 인터프리터는 동작할 때 이 카운터의 값을 바꿔서 다음에 실행할 바이트코드 명령어를 선택하며, 분기, 반복, 점프, 예외 처리, 스레드 복구 같은 기능이 모두 이 카운터에 의존합니다.

또한 스레드가 전환된 뒤 올바른 실행 위치로 복구하려면 각 스레드마다 독립된 프로그램 카운터가 있어야 합니다. 스레드 간 카운터는 서로 영향을 주지 않고 독립적으로 저장되며, 이런 유형의 메모리 영역을 "스레드 전용" 메모리라고 부릅니다.

위 설명으로 프로그램 카운터에는 주로 두 가지 역할이 있음을 알 수 있습니다.

- 바이트코드 인터프리터가 프로그램 카운터를 바꿔 가며 명령어를 차례로 읽음으로써 순차 실행, 선택, 반복, 예외 처리 같은 코드 흐름 제어를 구현합니다.
- 멀티스레드 환경에서 프로그램 카운터는 현재 스레드의 실행 위치를 기록하여, 스레드가 다시 전환되어 돌아왔을 때 그 스레드가 지난번에 어디까지 실행했는지 알 수 있게 합니다.

프로그램 카운터의 생명주기는 스레드와 완전히 동기화됩니다.

- **생성**: 스레드의 생성과 함께 생성됩니다.
- **소멸**: 스레드의 종료와 함께 소멸됩니다.

**Java 메서드**(native가 아닌 메서드)를 실행할 때 프로그램 카운터에는 **현재 실행 중인 JVM 바이트코드 명령어의 주소**가 기록됩니다. 스레드가 **native 메서드**(네이티브 메서드)를 실행할 때는 JVM 바이트코드 명령어를 실행하는 것이 아니므로 프로그램 카운터의 값이 **Undefined(정의되지 않음)**입니다.

⚠️ 주의: 프로그램 카운터는 JVM 사양에서 어떤 `OutOfMemoryError` 상황도 규정하지 않은 유일한 메모리 영역입니다. 사양은 이 결론만 규정했을 뿐, 모든 구현이 어떤 고정 크기의 구체적인 표현을 사용해야 한다고 요구하지는 않습니다.

### Java 가상 머신 스택

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef compare fill:#00838F,color:#fff,rx:10,ry:10;
    classDef structure fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef error fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(가상 머신 스택<br/>Java Stack):::main

    %% 분기1: 정의와 비교
    Root --> Comp[기본 특징]:::compare
    Comp --> Comp1[스레드 전용, 스레드 생성/소멸과 함께함]:::compare
    Comp --> Comp2[서비스 대상: Java 메서드]:::compare
    Comp --> Comp3[스택 프레임 후입선출]:::compare

    %% 분기2: 스택 프레임 구조
    Root --> Struct[스택 프레임 구조]:::structure
    Struct --> S1[지역 변수 테이블, 피연산자 스택, 동적 링크, 반환 정보]:::structure

    %% 분기3: 예외 상황
    Root --> Err[예외 상황]:::error
    Err --> Err1[StackOverflowError: 스택 깊이 초과]:::error
    Err --> Err2[OutOfMemoryError: 메모리 확장 실패]:::error

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

프로그램 카운터와 마찬가지로 Java 가상 머신 스택(이하 스택)도 스레드 전용이며, 생명주기가 스레드와 같아서 스레드가 생성될 때 생성되고 스레드가 종료될 때 사라집니다.

스택은 JVM 런타임 데이터 영역의 핵심이라고 할 수 있습니다. 일부 Native 메서드 호출은 네이티브 메서드 스택으로 구현되지만(뒤에서 설명합니다), 그 밖의 모든 Java 메서드 호출은 스택으로 구현됩니다(프로그램 카운터 같은 다른 런타임 데이터 영역과의 협력도 필요합니다).

메서드 호출 데이터는 스택을 통해 전달되어야 합니다. 메서드를 한 번 호출할 때마다 대응하는 스택 프레임이 스택에 푸시되고, 메서드 호출이 끝날 때마다 스택 프레임이 하나씩 팝됩니다.

스택은 여러 스택 프레임으로 구성되며, 각 스택 프레임에는 지역 변수 테이블, 피연산자 스택, 동적 링크, 메서드 반환 주소가 있습니다. 자료구조의 스택과 마찬가지로 둘 다 후입선출 자료구조이며 푸시와 팝 두 가지 연산만 지원합니다.

![Java 가상 머신 스택](https://oss.javaguide.cn/github/javaguide/java/jvm/stack-area.png)

**지역 변수 테이블**에는 주로 컴파일 시점에 알 수 있는 각종 데이터 타입(boolean, byte, char, short, int, float, long, double)과 객체 참조(reference 타입. 객체 자체와는 다르며, 객체의 시작 주소를 가리키는 참조 포인터일 수도 있고, 객체를 나타내는 핸들이나 이 객체와 관련된 다른 위치를 가리킬 수도 있습니다)가 저장됩니다.

![지역 변수 테이블](https://oss.javaguide.cn/github/javaguide/java/jvm/local-variables-table.png)

**피연산자 스택**은 주로 메서드 호출의 중간 경유지로 사용되며, 메서드 실행 중에 생기는 중간 계산 결과를 저장합니다. 또한 계산 과정에서 생기는 임시 변수도 피연산자 스택에 놓입니다.

**동적 링크**는 스택 프레임의 한 기능입니다. 각 스택 프레임은 현재 메서드가 속한 타입의 런타임 상수 풀에 대한 참조를 가지고 있으며, 메서드 코드 안의 메서드 심볼릭 참조를 구체적인 메서드 참조로 변환하고 변수 접근을 해당 런타임 저장 구조의 오프셋으로 변환하는 데 사용합니다. 아직 확정되지 않은 심볼을 해석할 때는 클래스 로딩이 트리거될 수도 있습니다. 수신자의 실제 타입에 따라 가상 메서드 구현을 선택하는 과정은 메서드 호출 명령어의 동적 디스패치에 속하며, 여기서 말하는 동적 링크와 단순히 같다고 볼 수 없습니다.

![](https://oss.javaguide.cn/github/javaguide/jvmimage-20220331175738692.png)

스택 공간은 무한하지 않지만 일반적으로 정상 호출에서는 문제가 생기지 않습니다. 다만 함수 호출이 무한 재귀에 빠지면 스택에 너무 많은 스택 프레임이 푸시되어 공간을 너무 많이 차지하게 되고 스택이 지나치게 깊어집니다. 그러면 스레드가 요청한 스택 깊이가 현재 Java 가상 머신 스택의 최대 깊이를 넘을 때 `StackOverflowError` 오류가 발생합니다.

**Java 메서드가 반환되는 방식은 두 가지입니다**:

- **정상 반환**: return 문을 실행하여 반환값을 호출자에게 전달합니다.
- **예외 반환**: 메서드 실행 중 예외가 발생했는데 잡히지 않은 경우입니다.

어느 방식으로 반환하든 스택 프레임이 팝됩니다. 즉 **스택 프레임은 메서드 호출과 함께 생성되고 메서드가 끝나면 소멸됩니다. 메서드가 정상 완료되든 예외로 완료되든 모두 메서드 종료로 봅니다.**

`StackOverflowError` 외에도 스택에서는 `OutOfMemoryError`가 발생할 수 있습니다. 스택의 메모리 크기를 동적으로 확장할 수 있는 경우, 가상 머신이 스택을 동적으로 확장하다가 충분한 메모리 공간을 확보하지 못하면 `OutOfMemoryError` 예외가 발생하기 때문입니다.

프로그램 실행 중 스택에서 발생할 수 있는 두 가지 오류를 간단히 정리하면 다음과 같습니다.

- **`StackOverflowError`:** 스레드 실행에 필요한 스택 공간이 JVM이 허용하는 크기를 넘으면 `StackOverflowError` 오류가 발생합니다.
- **`OutOfMemoryError`:** 스택의 메모리 크기를 동적으로 확장할 수 있는 경우, 가상 머신이 스택을 동적으로 확장하다가 충분한 메모리 공간을 확보하지 못하면 `OutOfMemoryError` 예외가 발생합니다.

![](https://oss.javaguide.cn/github/javaguide/java/jvm/%E3%80%8A%E6%B7%B1%E5%85%A5%E7%90%86%E8%A7%A3%E8%99%9A%E6%8B%9F%E6%9C%BA%E3%80%8B%E7%AC%AC%E4%B8%89%E7%89%88%E7%9A%84%E7%AC%AC2%E7%AB%A0-%E8%99%9A%E6%8B%9F%E6%9C%BA%E6%A0%88.png)

### 네이티브 메서드 스택

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef compare fill:#00838F,color:#fff,rx:10,ry:10;
    classDef structure fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef implement fill:#E99151,color:#fff,rx:10,ry:10;
    classDef error fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(네이티브 메서드 스택):::main

    %% 분기1: 정의와 비교
    Root --> Comp[정의와 비교]:::compare
    Comp --> Comp1[가상 머신 스택과 역할이 유사]:::compare
    Comp --> Comp2[서비스 대상: Native 메서드]:::compare

    %% 분기2: HotSpot 구현
    Root --> Imp[가상 머신 구현]:::implement
    Imp --> Imp1[HotSpot은 가상 머신 스택과 하나로 통합]:::implement

    %% 분기3: 스택 프레임 구조
    Root --> Struct[스택 프레임 내용]:::structure
    Struct --> S1[지역 변수 테이블, 피연산자 스택, 동적 링크]:::structure

    %% 분기4: 예외 상황
    Root --> Err[예외와 메모리]:::error
    Err --> Err1[StackOverflowError: 스택 깊이 초과]:::error
    Err --> Err2[OutOfMemoryError: 메모리 확장 실패]:::error

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

가상 머신 스택이 하는 역할과 매우 비슷하며, 차이점은 다음과 같습니다. **가상 머신 스택은 가상 머신이 Java 메서드(즉 바이트코드)를 실행하는 것을 위해 존재하고, 네이티브 메서드 스택은 가상 머신이 사용하는 Native 메서드를 위해 존재합니다.** HotSpot 가상 머신에서는 Java 가상 머신 스택과 하나로 통합되어 있습니다.

네이티브 메서드를 실행할 때 가상 머신 구현은 전통적인 네이티브 스택(보통 C 스택이라고 부릅니다)을 사용할 수 있습니다. 《Java 가상 머신 사양》은 네이티브 메서드 스택이 JVM 스택 프레임과 같은 지역 변수 테이블, 피연산자 스택, 동적 링크 구조를 반드시 사용해야 한다고 규정하지 않습니다.

네이티브 메서드 실행이 끝나면 그에 해당하는 구현 의존적인 스택 데이터가 해제됩니다. 네이티브 메서드 스택에서도 `StackOverflowError`와 `OutOfMemoryError` 두 가지 오류가 발생할 수 있습니다.

### 힙

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef compare fill:#00838F,color:#fff,rx:10,ry:10;
    classDef structure fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef implement fill:#E99151,color:#fff,rx:10,ry:10;
    classDef error fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(Java 힙):::main

    %% 분기1: 기본 정의와 위상
    Root --> Def[정의와 위상]:::compare
    Def --> Def1[JVM 메모리에서 가장 큰 영역]:::compare
    Def --> Def2[모든 스레드가 공유]:::compare
    Def --> Def3[가상 머신 시작 시 생성, 긴 생명주기]:::compare

    %% 분기2: 핵심 용도
    Root --> Use[핵심 용도]:::structure
    Use --> Use1[객체 인스턴스 저장（비정적 필드）]:::structure
    Use --> Use2[배열 데이터 저장]:::structure
    Use --> Use3[객체 메모리 통합 관리]:::structure

    %% 분기3: 세대 구조 (GC 힙)
    Root --> GC[세대 구조]:::implement
    GC --> GC1[Young Generation: Eden 영역 + 두 개의 Survivor 영역]:::implement
    GC --> GC2[Old Generation]:::implement
    GC --> GC3[목적: 가비지 컬렉션 효율 최적화]:::implement

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

Java 힙은 Java 가상 머신이 관리하는 메모리 중 가장 큰 영역으로, 모든 스레드가 공유하는 메모리 영역이며 가상 머신이 시작될 때 생성됩니다. **이 메모리 영역의 유일한 목적은 객체 인스턴스를 저장하는 것이며, 거의 모든 객체 인스턴스와 배열이 여기에 메모리를 할당합니다.**

Java 세계에서 "거의" 모든 객체는 힙에 할당됩니다. 다만 JIT 컴파일러는 Escape Analysis를 기반으로 Scalar Replacement를 수행하여 일부 객체의 실제 할당을 제거할 수 있습니다. HotSpot의 이런 최적화를 "객체가 Java 가상 머신 스택에 직접 할당된다"고 단순하게 표현해서는 안 됩니다.

Java 힙은 가비지 컬렉터가 관리하는 주요 영역이므로 **GC 힙(Garbage Collected Heap)**이라고도 합니다. 가비지 컬렉션 관점에서 보면, 현재 컬렉터는 대부분 세대별 가비지 컬렉션 알고리즘을 사용하므로 Java 힙은 Young Generation과 Old Generation으로 나눌 수 있고, 더 세분하면 Eden, Survivor, Old 등의 공간이 있습니다. 더 세분하는 목적은 메모리를 더 잘 회수하거나 더 빠르게 할당하기 위해서입니다.

JDK 7 및 그 이전 버전의 HotSpot에서 GC는 보통 아래 세 부분으로 소개하는데, 이 중 Permanent Generation은 메서드 영역의 구현이며 Java 힙에 속하지 않습니다.

1. Young Generation 메모리
2. Old Generation
3. Permanent Generation

아래 그림에서 Eden 영역과 두 Survivor 영역 S0, S1은 모두 Young Generation에 속하고, 중간 층은 Old Generation, 맨 아래 층은 Permanent Generation에 속합니다.

![힙 메모리 구조](https://oss.javaguide.cn/github/javaguide/java/jvm/hotspot-heap-structure.png)

**JDK 8 버전 이후 PermGen(Permanent Generation)은 Metaspace로 대체되었으며, Metaspace는 네이티브 메모리를 사용합니다.** (메서드 영역 부분에서 자세히 소개하겠습니다.)

대부분의 경우 객체는 먼저 Eden 영역에 할당되고, 한 번의 Young Generation 가비지 컬렉션 후에도 객체가 살아 있으면 S0 또는 S1으로 들어가며 객체의 나이가 1 증가합니다(Eden 영역 -> Survivor 영역으로 이동한 후 객체의 초기 나이는 1이 됩니다). 객체가 승격 나이 임계값에 도달하면 Old Generation으로 들어가는데, 이 임계값은 컬렉터, 적응형 정책, `-XX:MaxTenuringThreshold` 파라미터의 영향을 함께 받으며 모든 컬렉터의 기본값이 15인 것은 아닙니다. 4비트 나이 필드를 사용하는 고전적인 세대별 컬렉터에서 이 파라미터의 상한은 15입니다.

```bash
MaxTenuringThreshold of 20 is invalid; must be between 0 and 15
```

**나이는 왜 0~15만 가능할까요?**

나이를 기록하는 영역은 객체 헤더에 있고, 이 영역의 크기는 보통 4비트이기 때문입니다. 이 4비트로 표현할 수 있는 가장 큰 이진수는 1111, 즉 십진수 15입니다. 따라서 객체의 나이는 0에서 15로 제한됩니다.

여기서 객체 레이아웃과 연결해 간단히 자세히 설명하겠습니다.

HotSpot 가상 머신에서 객체의 메모리 저장 레이아웃은 객체 헤더(Header), 인스턴스 데이터(Instance Data), 정렬 패딩(Padding)의 3개 영역으로 나뉩니다. 객체 헤더는 다시 마크 필드(Mark Word)와 타입 포인터(Klass Word) 두 부분으로 구성됩니다. 객체 메모리 레이아웃에 대한 자세한 설명은 뒤에서 다루므로 여기서는 반복하지 않겠습니다.

이 나이 정보는 마크 필드에 저장됩니다(마크 필드에는 해시 코드, 락 상태 정보 등 객체 자체의 다른 정보도 저장됩니다). 아래는 구버전 HotSpot 소스 코드의 `markOop.hpp`로, 당시 마크 워드(Mark Word)의 구조를 보여 줍니다. 최신 JDK의 해당 구현과 객체 헤더 레이아웃은 이미 달라졌습니다.

![마크 필드 구조](https://oss.javaguide.cn/github/javaguide/java/jvm/hotspot-markOop.hpp..png)

객체 나이가 차지하는 크기가 실제로 4비트임을 볼 수 있습니다.

> **🐛 정정(참고: [issue552](https://github.com/Snailclimb/JavaGuide/issues/552))**: "HotSpot은 모든 객체를 순회하면서 나이가 작은 순서대로 객체가 차지하는 크기를 누적하는데, 어떤 나이까지 누적했을 때 누적 크기가 Survivor 영역의 절반을 넘으면 이 나이와 `MaxTenuringThreshold` 중 더 작은 값을 새로운 승격 나이 임계값으로 삼는다."
>
> **동적 나이 계산 코드는 다음과 같습니다**
>
> ```c++
> uint ageTable::compute_tenuring_threshold(size_t survivor_capacity) {
>  //survivor_capacity는 survivor 공간의 크기
> size_t desired_survivor_size = (size_t)((((double) survivor_capacity)*TargetSurvivorRatio)/100);//TargetSurvivorRatio는 50
> size_t total = 0;
> uint age = 1;
> while (age < table_size) {
> total += sizes[age];//sizes 배열은 나이대별 객체 크기
> if (total > desired_survivor_size) break;
> age++;
> }
> uint result = age < MaxTenuringThreshold ? age : MaxTenuringThreshold;
>   ...
> }
> ```

힙에서 가장 흔하게 발생하는 것은 `OutOfMemoryError` 오류이며, 이 오류가 발생한 뒤의 표현 형태도 몇 가지가 있습니다. 예를 들면 다음과 같습니다.

1. **`java.lang.OutOfMemoryError: GC Overhead Limit Exceeded`**: JVM이 가비지 컬렉션을 수행하는 데 너무 많은 시간을 쓰는데도 힙 공간을 아주 조금밖에 회수하지 못할 때 발생합니다.
2. **`java.lang.OutOfMemoryError: Java heap space`**: 새 객체를 생성할 때 힙 메모리의 공간이 새로 생성한 객체를 저장하기에 부족하면 이 오류가 발생합니다. (설정한 최대 힙 메모리와 관련 있으며 물리 메모리 크기의 제약도 받습니다. 최대 힙 메모리는 `-Xmx` 파라미터로 설정할 수 있고, 별도로 설정하지 않으면 기본값이 사용됩니다. 자세한 내용은 [Default Java 8 max heap size](https://stackoverflow.com/questions/28272923/default-xmxsize-in-java-8-max-heap-size)를 참고하세요.)
3. ……

### 메서드 영역

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef compare fill:#00838F,color:#fff,rx:10,ry:10;
    classDef structure fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef implement fill:#E99151,color:#fff,rx:10,ry:10;
    classDef error fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(메서드 영역):::main

    %% 분기1: 기본 정의와 위상
    Root --> Def[정의와 위상]:::compare
    Def --> Def1[스레드가 공유하는 메모리 영역]:::compare
    Def --> Def2[JVM 사양이 정의한 논리적 영역]:::compare
    Def --> Def3[구체적인 구현은 가상 머신마다 다름]:::compare

    %% 분기2: 핵심 저장 내용
    Root --> Store[핵심 저장 내용]:::structure
    Store --> Store1[클래스 메타데이터: 구조/필드/메서드 정보]:::structure
    Store --> Store2[메서드 바이트코드: 원시 명령어 시퀀스]:::structure
    Store --> Store3[런타임 상수 풀: 리터럴과 심볼릭 참조]:::structure

    %% 분기3: HotSpot 위치 변화 (JDK 7+)
    Root --> Change[위치 변화와 예외]:::implement
    Change --> Change1[정적 변수: Java 힙으로 이동（JDK 7）]:::implement
    Change --> Change2[문자열 상수 풀: Java 힙으로 이동（JDK 7）]:::implement
    Change --> Change3[JIT 코드 캐시: 독립된 Code Cache 영역]:::implement

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

메서드 영역은 JVM 런타임 데이터 영역에 속하는 논리적 영역이며, 각 스레드가 공유하는 메모리 영역입니다.

《Java 가상 머신 사양》은 메서드 영역이라는 개념과 그 역할만 규정했을 뿐, 메서드 영역을 실제로 어떻게 구현할지는 가상 머신이 스스로 고민해야 할 일입니다. 즉 가상 머신 구현마다 메서드 영역의 구현이 다릅니다.

가상 머신이 클래스를 로드할 때는 Class 파일에서 해당 정보를 파싱하여 이 **메타데이터**를 메서드 영역에 저장합니다. 구체적으로 메서드 영역에는 주로 다음과 같은 핵심 데이터가 저장됩니다.

1. **클래스 메타데이터**: 클래스 이름, 부모 클래스, 구현한 인터페이스, 접근 제어자 같은 클래스의 전체 구조와 필드 및 메서드의 상세 정보(이름, 타입, 제어자 등)를 포함합니다.
2. **메서드 바이트코드**: 각 메서드의 원시 명령어 시퀀스입니다.
3. **런타임 상수 풀**: 클래스마다 고유하며 Class 파일의 상수 풀에서 변환된 것으로, 컴파일 시점에 생성된 각종 리터럴과 타입, 필드, 메서드에 대한 심볼릭 참조를 저장합니다.

특히 주의할 점은, 다음 몇 가지 데이터는 논리적으로는 클래스와 관련되지만 HotSpot 가상 머신에서는 메서드 영역에 저장되지 않는다는 것입니다.

- **정적 변수(Static Variables)**: JDK 7부터 클래스 정적 변수는 해당 `java.lang.Class` 객체와 함께 Java 힙에 저장됩니다.
- **문자열 상수 풀(String Pool)**: 마찬가지로 JDK 7부터 문자열 상수 풀도 **Java 힙으로 이동**했습니다.
- **JIT 컴파일러가 컴파일한 코드 캐시(JIT Code Cache)**: JIT 컴파일러가 핫스팟 메서드의 바이트코드를 컴파일해 만든 네이티브 머신 코드는 메서드 영역 자체가 아니라 **"Code Cache"라는 독립된 메모리 영역**에 저장됩니다. 이는 더 효율적인 실행과 메모리 관리를 위한 것입니다.

![method-area-jdk1.7](https://oss.javaguide.cn/github/javaguide/java/jvm/method-area-jdk1.7.png)

**메서드 영역과 Permanent Generation, Metaspace는 어떤 관계일까요?** 메서드 영역과 Permanent Generation, Metaspace의 관계는 Java의 인터페이스와 클래스의 관계와 비슷합니다. 클래스가 인터페이스를 구현하는 것처럼, 여기서 클래스는 Permanent Generation과 Metaspace에 해당하고 인터페이스는 메서드 영역에 해당합니다. 즉 Permanent Generation과 Metaspace는 HotSpot 가상 머신이 가상 머신 사양의 메서드 영역을 구현한 두 가지 방식입니다. 그리고 Permanent Generation은 JDK 1.8 이전의 메서드 영역 구현이고, JDK 1.8 이후에는 메서드 영역의 구현이 Metaspace로 바뀌었습니다.

![HotSpot 가상 머신 메서드 영역의 두 가지 구현](https://oss.javaguide.cn/github/javaguide/java/jvm/method-area-implementation.png)

**왜 Permanent Generation(PermGen)을 Metaspace(MetaSpace)로 교체했을까요?**

아래 그림은 《깊이 있게 이해하는 Java 가상 머신》(중국어 도서) 3판 2.2.5절에서 가져왔습니다.

![](https://oss.javaguide.cn/github/javaguide/java/jvm/20210425134508117.png)

1. Permanent Generation의 용량은 `-XX:MaxPermSize` 상한의 제약을 받으며 이 상한은 설정할 수 있습니다. Metaspace는 네이티브 메모리를 사용하며 `-XX:MaxMetaspaceSize`로 제한할 수 있습니다. 둘 다 넘칠 수 있으며, 실제 위험은 설정과 클래스 메타데이터의 증가 정도에 달려 있습니다.

> Metaspace가 넘치면 다음과 같은 오류가 발생합니다: `java.lang.OutOfMemoryError: Metaspace`

`-XX:MaxMetaspaceSize`로 최대 Metaspace 크기를 설정할 수 있습니다. 설정하지 않으면 클래스 메타데이터 공간은 사용 가능한 네이티브 메모리 등의 조건에 제한될 때까지 계속 커질 수 있습니다. `-XX:MetaspaceSize`는 Metaspace의 초기 용량이 아니라 메타데이터 GC를 트리거하는 초기 High-Water Mark 임계값이며, 이후 JVM이 이 임계값을 동적으로 조정합니다.

2. Metaspace에는 클래스 메타데이터가 저장되므로, 얼마나 많은 클래스의 메타데이터를 로드할 수 있는지는 더 이상 `MaxPermSize`가 아니라 시스템의 실제 사용 가능 공간이 결정합니다. 그 덕분에 더 많은 클래스를 로드할 수 있습니다.

3. JDK 8에서 HotSpot과 JRockit의 코드를 합칠 때, JRockit에는 Permanent Generation이라는 것이 원래 없었습니다. 합친 후에는 Permanent Generation이라는 곳을 따로 설정할 필요가 없어졌습니다.

4. Permanent Generation은 GC에 불필요한 복잡성을 가져오며 회수 효율도 낮은 편입니다.

**메서드 영역의 주요 파라미터에는 무엇이 있나요?**

JDK 1.8 이전, Permanent Generation이 아직 완전히 제거되지 않았을 때는 보통 다음 파라미터로 메서드 영역 크기를 조절했습니다.

```java
-XX:PermSize=N //메서드 영역(Permanent Generation) 초기 크기
-XX:MaxPermSize=N //메서드 영역(Permanent Generation) 최대 크기. 이 값을 넘으면 OutOfMemoryError 예외가 발생합니다: java.lang.OutOfMemoryError: PermGen
```

상대적으로 이 영역에서는 가비지 컬렉션이 자주 일어나지 않지만, 데이터가 메서드 영역에 들어갔다고 해서 "영원히 존재"하는 것은 아닙니다.

JDK 1.8에서 메서드 영역(HotSpot의 Permanent Generation)은 완전히 제거되었고(JDK 1.7부터 이미 시작되었습니다), 그 자리를 Metaspace가 대신하게 되었습니다. Metaspace는 네이티브 메모리를 사용합니다. 다음은 자주 쓰는 파라미터입니다.

```java
-XX:MetaspaceSize=N //메타데이터 GC를 트리거하는 초기 High-Water Mark 임계값 설정
-XX:MaxMetaspaceSize=N //Metaspace의 최대 크기 설정
```

Permanent Generation과의 큰 차이는, `MaxMetaspaceSize`를 지정하지 않으면 Metaspace에는 이 파라미터로 정해지는 고정 상한이 없으며 계속 늘어나는 클래스 메타데이터가 네이티브 메모리를 많이 소비할 수 있다는 점입니다.

### 런타임 상수 풀

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef compare fill:#00838F,color:#fff,rx:10,ry:10;
    classDef structure fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef implement fill:#E99151,color:#fff,rx:10,ry:10;
    classDef error fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(런타임 상수 풀):::main

    %% 분기1: 출처와 위상
    Root --> Source[정의와 위상]:::compare
    Source --> Source1[Class 파일의 상수 풀 테이블에서 유래]:::compare
    Source --> Source2[클래스 로딩 후 메서드 영역에 저장]:::compare
    Source --> Source3[고급 심볼 테이블과 유사한 기능]:::compare

    %% 분기2: 저장 내용 분류
    Root --> Content[저장 내용]:::structure
    Content --> Content1[리터럴: 텍스트 문자열/상수 값 등]:::structure
    Content --> Content2[심볼릭 참조: 클래스/필드/메서드 설명]:::structure

    %% 분기3: 예외 처리
    Root --> Error[예외 상황]:::error
    Error --> Error2[메모리를 확보할 수 없으면 OutOfMemoryError 발생]:::error

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

Class 파일에는 클래스의 버전, 필드, 메서드, 인터페이스 등의 설명 정보 외에도, 컴파일 시점에 생성된 각종 리터럴(Literal)과 심볼릭 참조(Symbolic Reference)를 저장하는 **상수 풀 테이블(Constant Pool Table)**이 있습니다.

리터럴은 소스 코드에서 고정된 값을 표기하는 방식으로, 글자 그대로 그 값의 의미를 알 수 있습니다. 리터럴에는 정수, 부동 소수점 수, 문자열 리터럴이 있습니다. 흔한 심볼릭 참조에는 클래스 심볼릭 참조, 필드 심볼릭 참조, 메서드 심볼릭 참조, 인터페이스 메서드 심볼이 있습니다.

《깊이 있게 이해하는 Java 가상 머신》(중국어 도서) 3판 7.34절은 심볼릭 참조와 직접 참조를 다음과 같이 설명합니다.

![심볼릭 참조와 직접 참조](https://oss.javaguide.cn/github/javaguide/java/jvm/symbol-reference-and-direct-reference.png)

상수 풀 테이블은 클래스 로딩 후 메서드 영역의 런타임 상수 풀에 저장됩니다.

런타임 상수 풀의 기능은 전통적인 프로그래밍 언어의 심볼 테이블과 비슷하지만, 일반적인 심볼 테이블보다 더 폭넓은 데이터를 포함합니다.

런타임 상수 풀은 메서드 영역의 일부이므로 당연히 메서드 영역 메모리의 제한을 받으며, 상수 풀이 더 이상 메모리를 확보하지 못하면 `OutOfMemoryError` 오류가 발생합니다.

### 문자열 상수 풀

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef compare fill:#00838F,color:#fff,rx:10,ry:10;
    classDef structure fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef implement fill:#E99151,color:#fff,rx:10,ry:10;
    classDef error fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(문자열 상수 풀):::main

    %% 분기1: 메모리 위치 변천
    Root --> History[메모리 위치 변천]:::compare
    History --> Hist1[JDK 1.6: Permanent Generation PermGen에 존재]:::compare
    History --> Hist2[JDK 1.7+: 힙 Heap으로 이동]:::compare
    History --> Hist3[목적: Permanent Generation OOM 방지 및 GC 용이]:::compare

    %% 분기2: 하위 구현 구조
    Root --> Impl[하위 구현 메커니즘]:::structure
    Impl --> Impl1[최신 HotSpot: ConcurrentHashTable]:::structure
    Impl --> Impl2[약한 핸들로 문자열 객체 보관]:::structure
    Impl --> Impl3[확장, 리해시, 정리 지원]:::structure

    %% 분기3: 위험과 튜닝
    Root --> Tuning[위험과 튜닝]:::error
    Tuning --> Risk1[StringTable이 너무 작아 Hash 충돌 심각]:::error
    Tuning --> Risk2[intern 남용으로 성능 저하]:::error
    Tuning --> Param[-XX:StringTableSize 튜닝 파라미터]:::error

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

**문자열 상수 풀**은 JVM이 성능을 높이고 메모리 소비를 줄이기 위해 문자열(String 클래스) 전용으로 마련한 영역으로, 주 목적은 문자열이 중복 생성되는 것을 피하는 것입니다.

```java
// 1. 문자열 상수 풀에서 문자열 객체 "ab"를 조회하고, 없으면 "ab"를 생성해 문자열 상수 풀에 넣음
// 2. 문자열 객체 "ab"의 참조를 aa에 대입
String aa = "ab";
// 문자열 상수 풀에 있는 문자열 객체 "ab"를 그대로 반환하여 참조 bb에 대입
String bb = "ab";
System.out.println(aa==bb); // true
```

HotSpot 가상 머신의 문자열 상수 풀 구현은 `src/hotspot/share/classfile/stringTable.cpp`에서 볼 수 있습니다. 최신 HotSpot의 네이티브 `StringTable`은 동시 해시 테이블을 사용하며 약한 핸들로 힙의 문자열 객체를 보관하고, 확장, 리해시, 무효 항목 정리를 지원합니다. `-XX:StringTableSize`는 초기 버킷 수를 설정하는 데 사용합니다. 따라서 "고정 길이 배열 + 연결 리스트"라는 설명은 일부 구버전 구현에만 해당하며 현재 HotSpot을 요약하는 데 쓸 수 없습니다.

JDK 1.7 이전에는 문자열 상수 풀이 Permanent Generation에 저장되었습니다. JDK 1.7은 문자열 상수 풀과 클래스 정적 변수를 Java 힙으로 옮겼습니다.

![method-area-jdk1.6](https://oss.javaguide.cn/github/javaguide/java/jvm/method-area-jdk1.6.png)

![method-area-jdk1.7](https://oss.javaguide.cn/github/javaguide/java/jvm/method-area-jdk1.7.png)

**JDK 1.7에서는 왜 문자열 상수 풀을 힙으로 옮겼나요?**

주된 이유는 Permanent Generation(메서드 영역 구현)의 GC 회수 효율이 너무 낮아서, 힙 전체 수집(Full GC)을 할 때만 GC가 실행되기 때문입니다. Java 프로그램에서는 보통 회수를 기다리는 문자열이 대량으로 생성되는데, 문자열 상수 풀을 힙에 두면 문자열 메모리를 더 효율적이고 시의적절하게 회수할 수 있습니다.

관련 질문: [JVM 상수 풀에 저장되는 것은 객체일까 참조일까? - RednaxelaFX - 즈후(중국어 글)](https://www.zhihu.com/question/57109429/answer/151717241)

마지막으로 저우즈밍 선생님이 [《깊이 있게 이해하는 Java 가상 머신(3판)》 예제 코드 & 정오표(중국어 도서)](https://github.com/fenixsoft/jvm_book) GitHub 저장소의 [issue#112](https://github.com/fenixsoft/jvm_book/issues/112)에서 하신 말씀을 공유합니다.

> **런타임 상수 풀, 메서드 영역, 문자열 상수 풀은 모두 가상 머신 구현에 따라 바뀌지 않는 논리적 개념으로 공통적이고 추상적입니다. 반면 Metaspace와 Heap은 특정 가상 머신 구현과 관련된 물리적 개념으로 비공개적이고 구체적입니다.**

### Direct Memory

```mermaid
graph LR
    %% 색상 정의
    classDef main fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef compare fill:#00838F,color:#fff,rx:10,ry:10;
    classDef structure fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef implement fill:#E99151,color:#fff,rx:10,ry:10;
    classDef error fill:#C44545,color:#fff,rx:10,ry:10;

    %% 핵심 노드
    Root(Direct Memory):::main

    %% 분기1: 정의와 위상
    Root --> Source[정의와 위상]:::compare
    Source --> Source1[런타임 데이터 영역의 일부가 아님]:::compare
    Source --> Source2[JVM 사양이 정의한 메모리 영역이 아님]:::compare
    Source --> Source3[네이티브 메모리에 할당]:::compare

    %% 분기2: 핵심 장점
    Root --> Advantage[핵심 장점]:::implement
    Advantage --> Adv1[일부 I/O 상황에서 중간 복사 감소]:::implement
    Advantage --> Adv2[일부 상황에서 I/O 성능 향상]:::implement
    Advantage --> Adv3[가비지 컬렉션이 애플리케이션에 주는 영향 감소]:::implement

    %% 분기3: 제한과 예외
    Root --> Error[제한과 예외]:::error
    Error --> Error1[Java 힙에 포함되지 않음]:::error
    Error --> Error2[Direct Memory 상한 및 호스트 메모리 제한을 받음]:::error
    Error --> Error3[메모리 부족 시 OutOfMemoryError 발생]:::error

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

Direct Memory는 특수한 메모리 버퍼로, Java 힙이나 메서드 영역이 아니라 네이티브 메모리에 할당됩니다. 구체적인 할당 메커니즘은 가상 머신 구현의 세부 사항이며, 반드시 JNI를 통해 할당해야 하는 것은 아닙니다.

Direct Memory는 가상 머신 런타임 데이터 영역의 일부도, 가상 머신 사양이 정의한 메모리 영역도 아니지만 이 메모리도 자주 사용됩니다. 또한 `OutOfMemoryError` 오류를 일으킬 수도 있습니다.

JDK 1.4에 새로 추가된 **NIO(New I/O)**는 **채널(Channel)**과 **버퍼(Buffer)** 기반의 I/O 방식을 도입했습니다. Direct Byte Buffer는 Java 힙 밖에 내용을 할당할 수 있으며, Java 힙에 있는 `DirectByteBuffer` 객체를 통해 조작합니다. JVM은 이런 버퍼에서 직접 네이티브 I/O를 수행하려고 최대한 노력하며, 이를 통해 일부 상황에서 중간 버퍼 사이의 데이터 복사를 줄입니다. NIO에서는 선택 가능한 채널과 Selector 등 일부만 논블로킹 I/O 기능을 제공하므로, NIO 전체를 Non-Blocking I/O로 풀이해서는 안 됩니다.

Direct Memory는 Java 힙에 포함되지 않지만 호스트의 전체 메모리, 프로세서의 주소 공간 등의 조건에 여전히 제한을 받습니다. NIO Direct Buffer에 대해서는 [`-XX:MaxDirectMemorySize`](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html#extra-options-for-java)로 총 할당량을 제한할 수도 있습니다.

비슷한 개념으로 **오프힙 메모리(Off-Heap Memory)**가 있습니다. 일부 글에서는 Direct Memory를 오프힙 메모리와 동일시하는데, 개인적으로는 그다지 정확하지 않다고 생각합니다.

오프힙 메모리는 Java 힙 바깥에 할당된 메모리의 통칭이며, 하위에서는 보통 운영체제가 제공하는 네이티브 메모리를 사용합니다. JVM이나 JDK가 이를 관리하는지, 어떻게 관리하는지는 구체적인 할당 방식에 따라 다릅니다. 예를 들어 OpenJDK/HotSpot에서 `DirectByteBuffer`에 대응하는 네이티브 메모리는 Java 힙의 버퍼 객체와 연결되어 있으며, 객체가 도달 불가 상태가 된 뒤 `Cleaner` 등의 메커니즘을 통해 정리 과정에 참여합니다. 정리 시점을 애플리케이션이 직접 제어할 수 없으므로, 오프힙 메모리를 사용하면 Java 힙의 부담은 줄일 수 있지만 네이티브 메모리 누수와 `OutOfMemoryError`에는 여전히 주의해야 합니다.

## HotSpot 가상 머신의 객체 파헤치기

지금까지의 설명으로 가상 머신의 메모리 구조를 대략 알게 되었습니다. 이제 HotSpot 가상 머신이 Java 힙에서 객체를 할당하고, 배치하고, 접근하는 전체 과정을 자세히 살펴보겠습니다.

### 객체의 생성

Java 객체의 생성 과정은 외워서 쓸 수 있을 정도로 익히고, 각 단계에서 무엇을 하는지 파악해 두기를 권합니다.

```mermaid
graph TD
    %% 색상 정의
    classDef root fill:#004D61,color:#fff,rx:10,ry:10;
    classDef step fill:#005D7B,color:#fff,rx:10,ry:10;
    classDef detail fill:#4CA497,color:#fff,rx:10,ry:10;
    classDef logic fill:#E99151,color:#fff,rx:10,ry:10;

    %% 핵심 흐름
    Start(new 명령어 발생):::root

    Start --> S1[Step 1: 클래스 로딩 검사]:::step
    S1 --> S1_1[상수 풀에 클래스 심볼릭 참조가 있는지 확인]:::detail
    S1_1 --> S1_2[클래스가 이미 로드/해석/초기화되었는지 확인]:::detail

    S1_2 --> S2[Step 2: 메모리 할당]:::step
    S2 --> S2_Method{할당 방식}:::logic
    S2_Method -->|힙 메모리가 규칙적| S2_A[Bump the Pointer]:::logic
    S2_Method -->|힙 메모리가 불규칙| S2_B[Free List]:::logic
    S2_A & S2_B --> S2_Safe[동시성 안전: TLAB 또는 CAS 재시도]:::detail

    S2_Safe --> S3[Step 3: 제로 값 초기화]:::step
    S3 --> S3_1[할당받은 메모리 공간을 0으로 초기화]:::detail
    S3_1 --> S3_2[인스턴스 필드에 초기값을 대입하지 않아도 바로 사용할 수 있도록 보장]:::detail

    S3_2 --> S4[Step 4: 객체 헤더 설정]:::step
    S4 --> S4_1[Mark Word: 해시 코드/GC 세대 나이/락 상태]:::detail
    S4_1 --> S4_2[Klass Pointer: 클래스를 가리키는 메타데이터 포인터]:::detail

    S4_2 --> S5[Step 5: init 메서드 실행]:::step
    S5 --> S5_1[프로그래머의 의도대로 초기화]:::detail
    S5_1 --> S5_2[생성자 실행]:::detail

    S5_2 --> End((객체 생성 완료)):::root

    %% 선 스타일
    linkStyle default stroke:#005D7B,stroke-width:1.5px,opacity:0.8
```

#### Step1: 클래스 로딩 검사

가상 머신이 new 명령어를 만나면 먼저 이 명령어의 인자가 상수 풀에서 클래스의 심볼릭 참조를 가리키는지 확인하고, 이 심볼릭 참조가 나타내는 클래스가 이미 로드, 해석, 초기화되었는지 검사합니다. 그렇지 않다면 먼저 해당 클래스 로딩 과정을 실행해야 합니다.

#### Step2: 메모리 할당

**클래스 로딩 검사**를 통과하면 가상 머신은 새 객체에 **메모리를 할당**합니다. 객체에 필요한 메모리 크기는 클래스 로딩이 끝난 뒤에 확정할 수 있으며, 객체에 공간을 할당하는 일은 크기가 정해진 메모리 블록 하나를 Java 힙에서 떼어 내는 일과 같습니다. **할당 방식**에는 **"Bump the Pointer(포인터 충돌)"**와 **"Free List(프리 리스트)"** 두 가지가 있으며, **어떤 할당 방식을 쓸지는 Java 힙이 규칙적인지에 따라 결정되고, Java 힙이 규칙적인지는 사용하는 가비지 컬렉터가 압축 정리 기능을 갖췄는지에 따라 결정됩니다.**

**메모리 할당의 두 가지 방식**(보충 내용이며 알아 두어야 합니다):

- Bump the Pointer:
  - 적용 상황: 힙 메모리가 규칙적인 경우(즉 메모리 단편화가 없는 경우).
  - 원리: 사용한 메모리는 모두 한쪽으로 모으고 사용하지 않은 메모리는 반대쪽에 두며, 가운데에 경계 포인터가 하나 있습니다. 이 포인터를 사용하지 않은 메모리 방향으로 객체 메모리 크기만큼 옮기기만 하면 됩니다.
  - 이 할당 방식을 사용하는 GC 컬렉터: Serial, ParNew
- Free List:
  - 적용 상황: 힙 메모리가 불규칙한 경우.
  - 원리: 가상 머신이 리스트를 유지하며, 이 리스트에 사용 가능한 메모리 블록이 어떤 것인지 기록합니다. 할당할 때 충분히 큰 메모리 블록을 찾아 객체 인스턴스에 나눠 주고 마지막에 리스트 기록을 갱신합니다.
  - 이 할당 방식을 사용하는 GC 컬렉터: CMS

위 두 방식 중 무엇을 선택하는지는 Java 힙 메모리가 규칙적인지에 달려 있습니다. 그리고 Java 힙 메모리가 규칙적인지는 GC 컬렉터의 알고리즘이 "Mark-Sweep"인지 "Mark-Compact"(Mark-Compression이라고도 합니다)인지에 달려 있습니다. 참고로 Copying 알고리즘의 메모리도 규칙적입니다.

**메모리 할당의 동시성 문제**(보충 내용이며 알아 두어야 합니다)

객체를 생성할 때 매우 중요한 문제 중 하나는 스레드 안전성입니다. 실제 개발에서 객체 생성은 매우 빈번하게 일어나므로, 가상 머신은 스레드 안전성을 반드시 보장해야 합니다. 보통 가상 머신은 두 가지 방식으로 스레드 안전성을 보장합니다.

- **CAS + 실패 시 재시도:** CAS는 낙관적 락의 한 구현 방식입니다. 낙관적 락은 매번 락을 걸지 않고 충돌이 없다고 가정하고 작업을 수행하며, 충돌로 실패하면 성공할 때까지 재시도하는 방식입니다. **가상 머신은 CAS에 실패 시 재시도를 결합하여 갱신 작업의 원자성을 보장합니다.**
- **TLAB:** 각 스레드마다 Eden 영역에 메모리 블록을 미리 할당해 둡니다. JVM이 스레드 안의 객체에 메모리를 할당할 때 먼저 TLAB에서 할당하고, 객체가 TLAB의 남은 메모리보다 크거나 TLAB의 메모리를 모두 사용했을 때 앞서 말한 CAS로 메모리를 할당합니다.

#### Step3: 제로 값 초기화

메모리 할당이 끝나면 가상 머신은 할당받은 메모리 공간을 모두 제로 값으로 초기화해야 합니다(객체 헤더는 제외). 이 단계 덕분에 객체의 인스턴스 필드는 Java 코드에서 초기값을 대입하지 않아도 바로 사용할 수 있고, 프로그램은 이 필드들의 데이터 타입에 해당하는 제로 값에 접근할 수 있습니다.

#### Step4: 객체 헤더 설정

제로 값 초기화가 끝나면 **가상 머신은 객체에 필요한 설정을 해야 합니다.** 예를 들어 이 객체가 어느 클래스의 인스턴스인지, 클래스의 메타데이터 정보를 어떻게 찾는지, 객체의 해시 코드, 객체의 GC 세대 나이 등의 정보입니다. **이 정보들은 객체 헤더에 저장됩니다.** 또한 객체 헤더의 구체적인 레이아웃은 JDK 버전과 가상 머신 설정에 따라 다릅니다. 예를 들어 Biased Locking은 JDK 15부터 기본적으로 비활성화되었고 관련 구현은 나중에 제거되었습니다.

#### Step5: init 메서드 실행

위 작업이 모두 끝나면 가상 머신 관점에서는 새 객체가 이미 만들어진 것이지만, Java 프로그램 관점에서는 객체 생성이 이제 막 시작된 것입니다. `<init>` 메서드가 아직 실행되지 않았고 모든 필드가 여전히 0이기 때문입니다. 그래서 일반적으로 new 명령어를 실행한 다음에는 `<init>` 메서드를 이어서 실행하여 객체를 프로그래머의 의도대로 초기화하며, 이렇게 해야 실제로 사용할 수 있는 객체가 완전히 만들어집니다.

### 객체의 메모리 레이아웃

HotSpot 가상 머신에서 객체의 메모리 레이아웃은 3개 영역으로 나눌 수 있습니다. **객체 헤더(Header)**, **인스턴스 데이터(Instance Data)**, **정렬 패딩(Padding)**입니다.

객체 헤더는 두 가지 정보로 구성됩니다.

1. 마크 필드(Mark Word): 해시 코드(HashCode), GC 세대 나이, 락 상태 등 객체 자신의 런타임 데이터를 저장합니다. 편향된 스레드 ID와 편향 타임스탬프는 Biased Locking을 여전히 구현하고 활성화한 구버전 HotSpot에만 해당합니다.
2. 타입 포인터(Klass pointer): 객체가 자신의 클래스 메타데이터를 가리키는 포인터로, 가상 머신은 이 포인터로 이 객체가 어느 클래스의 인스턴스인지 판단합니다.

**인스턴스 데이터 부분은 객체가 실제로 저장하는 유효한 정보**로, 프로그램에서 정의한 각종 타입의 필드 내용입니다.

**정렬 패딩 부분은 반드시 존재하는 것도 아니고 특별한 의미도 없으며 단순히 자리를 채우는 역할만 합니다.** HotSpot은 객체 정렬 경계에 맞춰 객체를 할당하며, 기본 정렬은 보통 8바이트이고 `-XX:ObjectAlignmentInBytes` 등의 설정에 따라 달라질 수 있습니다. 따라서 객체의 전체 크기는 정렬 경계에 맞게 채워져야 합니다. 객체 헤더 자체가 항상 8바이트의 배수라고 보장되지는 않으며, 예를 들어 압축 클래스 포인터를 활성화하면 흔히 객체 헤더 크기는 12바이트입니다.

### 객체 접근 위치 지정

객체를 만드는 것은 사용하기 위해서이며, Java 프로그램은 스택에 있는 reference 데이터를 통해 힙의 구체적인 객체를 조작합니다. 객체 접근 방식은 가상 머신 구현에 따라 다르며, 현재 주류 접근 방식은 **핸들 사용**과 **직접 포인터** 두 가지입니다.

#### 핸들

핸들을 사용하면 Java 힙에서 메모리 블록 하나를 핸들 풀로 따로 떼어 두고, reference에는 객체의 핸들 주소가 저장됩니다. 핸들에는 객체 인스턴스 데이터와 객체 타입 데이터 각각의 구체적인 주소 정보가 들어 있습니다.

![객체 접근 위치 지정 - 핸들 사용](https://oss.javaguide.cn/github/javaguide/java/jvm/access-location-of-object-handle.png)

#### 직접 포인터

직접 포인터로 접근하면 reference에 객체의 주소가 곧바로 저장됩니다.

![객체 접근 위치 지정 - 직접 포인터](https://oss.javaguide.cn/github/javaguide/java/jvm/access-location-of-object-handle-direct-pointer.png)

이 두 가지 객체 접근 방식은 각각 장점이 있습니다. 핸들로 접근할 때의 가장 큰 장점은 reference에 안정적인 핸들 주소가 저장되므로, 객체가 이동할 때 핸들 안의 인스턴스 데이터 포인터만 바뀌고 reference 자체는 수정할 필요가 없다는 점입니다. 직접 포인터로 접근하는 방식의 가장 큰 장점은 속도가 빠르다는 점으로, 포인터로 위치를 한 번 찾는 시간 비용을 절약합니다.

HotSpot 가상 머신이 객체에 접근할 때 주로 사용하는 방식이 바로 이 방식입니다.

## 참고

- 《깊이 있게 이해하는 Java 가상 머신: JVM 고급 특성과 모범 사례(2판)》(중국어 도서)
- 《직접 만들어 보는 Java 가상 머신》(중국어 도서)
- Chapter 2. The Structure of the Java Virtual Machine：<https://docs.oracle.com/javase/specs/jvms/se8/html/jvms-2.html>
- JVM 스택 프레임 내부 구조 - 동적 링크(중국어 글)：<https://chenxitag.com/archives/368>
- Java에서 new String("리터럴")의 "리터럴"은 언제 문자열 상수 풀에 들어가는가? - 무뉘하이의 답변 - 즈후(중국어 글)：<https://www.zhihu.com/question/55994121/answer/147296098>
- JVM 상수 풀에 저장되는 것은 객체일까 참조일까? - RednaxelaFX의 답변 - 즈후(중국어 글)：<https://www.zhihu.com/question/57109429/answer/151717241>
- <http://www.pointsoftware.ch/en/under-the-hood-runtime-data-areas-javas-memory-model/>
- <https://dzone.com/articles/jvm-permgen-%E2%80%93-where-art-thou>
- <https://stackoverflow.com/questions/9095748/method-area-and-permgen>
