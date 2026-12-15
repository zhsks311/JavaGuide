---
title: 쉬운 말로 알아보는 JVM
description: JVM의 기본 구성과 클래스 로딩 및 실행 흐름을 쉬운 방식으로 소개하여, 가상 머신 원리를 빠르게 입문할 수 있도록 돕습니다.
category: Java
tag:
  - JVM
head:
  - - meta
    - name: keywords
      content: JVM 기초,클래스 로딩,메서드 영역,힙 스택,프로그램 카운터,런타임 데이터 영역
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/jvm-intro.md

> [소원을 말해 보세요](https://juejin.im/user/5c2400afe51d45451758aa96)님의 기고문입니다. 원문 주소: <https://juejin.im/post/5e1505d0f265da5d5d744050>.

## 들어가며

글에서 용어 사용이나 이해에 문제가 있다면 지적해 주세요. 이 글은 깊이 파고들기보다 핵심 개념을 짚어 주는 데 목적이 있으며, 가능한 한 효율적으로 지식 포인트를 모두 던져 보려 합니다.

## 1. JVM 기본 소개

JVM은 Java Virtual Machine의 약자로, 가상으로 만들어진 컴퓨터이자 하나의 사양(Specification)입니다. 실제 컴퓨터 위에서 각종 컴퓨터 기능을 에뮬레이션하여 구현합니다···

이렇게 전문적인 문장은 제쳐 두고, JVM은 사실상 Windows나 Linux 같은 운영체제 환경 위에서 돌아가는 작은 컴퓨터와 비슷하다고 보면 됩니다. JVM은 운영체제와 직접 상호작용하고 하드웨어와는 직접 상호작용하지 않으며, 하드웨어와의 상호작용은 운영체제가 대신 처리해 줍니다.

![](https://static001.geekbang.org/infoq/da/da0380a04d9c04facd2add5f6dba06fa.png)

### 1.1 Java 파일은 어떻게 실행되는가

예를 들어 HelloWorld.java를 작성했다고 합시다. 다른 모든 것을 제쳐 두면 이 HelloWorld.java는 텍스트 파일과 비슷합니다. 다만 이 텍스트 파일에 영어로 쓰여 있고 일정한 들여쓰기가 있을 뿐입니다.

그런데 **JVM**은 텍스트 파일을 알아보지 못하므로 **컴파일**을 거쳐 JVM이 읽을 수 있는 바이너리 파일인 **HelloWorld.class**로 만들어야 합니다.

#### ① 클래스 로더

**JVM**이 이 **.class** 파일을 실행하려면 **클래스 로더**에 넣어야 합니다. 클래스 로더는 짐꾼처럼 모든 **.class** 파일을 JVM 안으로 옮겨 옵니다.

![](https://static001.geekbang.org/infoq/2f/2f012fde94376f43a25dbe1dd07e0dd8.png)

#### ② 메서드 영역

**메서드 영역**은 메타데이터 성격의 데이터를 저장하는 곳으로, 클래스 정보, 상수, 정적 변수, 컴파일된 코드 등이 여기에 들어갑니다.

클래스 로더가 .class 파일을 옮겨 오면 먼저 이 영역에 올려 둡니다.

#### ③ 힙

**힙**은 주로 객체 인스턴스와 배열 등의 데이터를 저장하며, 메서드 영역과 함께 **스레드 공유 영역**에 속합니다. 스레드 공유란 여러 스레드가 이 영역에 접근할 수 있다는 의미일 뿐이며, 영역 자체가 "스레드에 안전하지 않다"는 뜻은 아닙니다. 데이터 경합이 생기는지는 프로그램이 그 안의 데이터에 어떻게 접근하느냐에 달려 있습니다.

#### ④ 스택

**스택**은 우리 코드가 실행되는 공간입니다. 우리가 작성한 모든 메서드는 **스택** 안에서 실행됩니다.

네이티브 메서드 스택이나 Java Native Interface(JNI)라는 용어를 들어 보셨을 겁니다. 네이티브 메서드는 Java 이외의 네이티브 코드로 구현되며, 흔히 C 또는 C++로 구현됩니다. 구체적인 구현은 가상 머신과 네이티브 라이브러리에 따라 다릅니다.

#### ⑤ 프로그램 카운터

프로그램 카운터는 현재 스레드가 실행 중인 JVM 명령어의 주소를 기록합니다. 분기, 반복, 예외 처리, 스레드 전환 후에 가상 머신은 이를 이용해 실행을 이어 갑니다. 스택과 마찬가지로 **스레드 전용** 영역입니다. native 메서드를 실행할 때의 값은 사양에서 정하지 않습니다.

![](https://static001.geekbang.org/infoq/c6/c602f57ea9297f50bbc265f1821d6263.png)

#### 간단 정리

1. Java 파일은 컴파일되어 .class 바이트코드 파일이 됩니다.
2. 바이트코드 파일은 클래스 로더를 통해 JVM 가상 머신으로 옮겨집니다.
3. 가상 머신 런타임 데이터 영역 중 메서드 영역과 힙은 스레드 공유 영역이고, 가상 머신 스택, 네이티브 메서드 스택, 프로그램 카운터는 스레드 전용 영역입니다. 공유 여부는 메모리 영역의 가시 범위를 뜻하며, 곧바로 스레드 안전 여부와 같은 의미는 아닙니다.

### 1.2 간단한 코드 예제

간단한 학생 클래스

![](https://static001.geekbang.org/infoq/12/12f0b239db65b8a95f0ce90e9a580e4d.png)

main 메서드

![](https://static001.geekbang.org/infoq/0c/0c6d94ab88a9f2b923f5fea3f95bc2eb.png)

main 메서드를 실행하는 단계는 다음과 같습니다.

1. App.java를 컴파일해 App.class를 얻은 뒤 App.class를 실행하면 시스템이 JVM 프로세스를 시작하고, classpath 경로에서 App.class라는 이름의 바이너리 파일을 찾아 App의 클래스 정보를 런타임 데이터 영역의 메서드 영역에 로드합니다. 이 과정을 App 클래스의 로딩이라고 합니다.
2. JVM은 App의 메인 프로그램 진입점을 찾아 main 메서드를 실행합니다.
3. 이 main의 첫 번째 문장은 Student student = new Student("tellUrDream")으로, JVM에게 Student 객체를 생성하라는 의미입니다. 그런데 이 시점에는 메서드 영역에 Student 클래스 정보가 없으므로 JVM은 즉시 Student 클래스를 로드하여 Student 클래스 정보를 메서드 영역에 넣습니다.
4. Student 클래스 로딩이 끝나면 JVM은 힙에 새로운 Student 인스턴스를 위한 메모리를 할당하고 생성자를 호출하여 Student 인스턴스를 초기화합니다. 이 Student 인스턴스는 **메서드 영역에 있는 Student 클래스의 타입 정보를 가리키는** 참조를 가집니다.
5. student.sayName();을 실행할 때 JVM은 student의 참조로 student 객체를 찾고, student 객체가 가진 참조를 통해 메서드 영역에 있는 student 클래스 타입 정보의 메서드 테이블을 찾아 sayName()의 바이트코드 주소를 얻습니다.
6. sayName()을 실행합니다.

사실 너무 깊이 신경 쓸 필요는 없고, 객체 인스턴스를 초기화할 때 메서드 영역에서 클래스 정보를 찾고, 끝나면 스택에서 메서드를 실행한다는 점만 알면 됩니다. 메서드는 메서드 테이블에서 찾습니다.

## 2. 클래스 로더 소개

앞에서 클래스 로더가 .class 파일을 로드한다고 말씀드렸습니다. class 파일 앞부분에는 특정한 파일 식별자가 있으며, 클래스 로더는 class 파일의 바이트코드 내용을 메모리에 로드하고 이를 메서드 영역의 런타임 데이터 구조로 변환합니다. ClassLoader는 class 파일 로딩만 담당하며, 실행 가능 여부는 Execution Engine이 결정합니다.

### 2.1 클래스 로딩 과정

클래스가 가상 머신 메모리에 로드되는 순간부터 메모리가 해제될 때까지 총 7단계가 있습니다. 로딩, 검증, 준비, 해석, 초기화, 사용, 언로딩입니다. 이 중 **검증, 준비, 해석 세 부분을 통틀어 링크(Linking)라고 부릅니다.**

#### 2.1.1 로딩

1. class 파일을 메모리에 로드합니다.
2. 정적 데이터 구조를 메서드 영역의 런타임 데이터 구조로 변환합니다.
3. 힙에 이 클래스를 나타내는 java.lang.Class 객체를 생성하여 데이터 접근의 진입점으로 삼습니다.

#### 2.1.2 링크

1. 검증: 로드된 클래스가 JVM 사양과 보안에 부합하는지 확인하고, 검증 대상 클래스의 메서드가 런타임에 가상 머신을 해치는 동작을 하지 않도록 보장합니다. 사실상 보안 검사입니다.
2. 준비: 클래스 변수(`static` 필드)에 저장 공간을 할당하고 기본 초기값을 설정합니다. 예를 들어 `static int a = 3`은 준비 단계에서 보통 먼저 기본값 0을 가지며, 초기화 단계에서 3이 대입됩니다. 구체적인 저장 위치는 가상 머신 구현의 세부 사항입니다.
3. 해석: 가상 머신이 런타임 상수 풀의 심볼릭 참조를 직접 참조로 변환합니다. 소스 코드의 `import`는 컴파일 시점의 이름 해석 메커니즘일 뿐 상수 풀의 심볼릭 참조가 아닙니다. 또한 직접 참조의 구체적인 표현이 반드시 객체 주소인 것도 아닙니다.

#### 2.1.3 초기화

초기화는 사실 클래스 생성자 메서드인 `<clinit>()`을 실행하는 과정이며, 실행 전에 부모 클래스의 `<clinit>()` 메서드가 먼저 실행 완료되도록 보장해야 합니다. 이 메서드는 컴파일러가 수집하며, 모든 클래스 변수(static으로 수식된 멤버 변수)의 명시적 초기화와 정적 코드 블록 안의 문장을 순서대로 실행합니다. 이때 준비 단계에서 기본 초기화로 0이었던 `static int a`가 명시적 초기화인 3으로 바뀝니다. 실행 순서 때문에, 초기화 단계에서 클래스 변수를 정적 코드 블록에서 다시 변경하면 클래스 변수의 명시적 초기화를 덮어쓰게 되어 최종 값은 정적 코드 블록에서 대입한 값이 됩니다.

> 참고: 바이트코드 파일의 초기화 메서드에는 두 가지가 있습니다. 비정적 리소스를 초기화하는 `<init>`과 정적 리소스를 초기화하는 `<clinit>`입니다. 클래스 생성자 메서드 `<clinit>()`은 클래스의 생성자와 다릅니다. 이 메서드들은 모두 바이트코드 파일 안에서 JVM만 인식할 수 있는 특수한 메서드입니다.

#### 2.1.4 언로딩

클래스 언로딩이란 가상 머신이 더 이상 도달할 수 없는 클래스 메타데이터와 관련 리소스를 회수하는 것을 말하며, 보통 해당 클래스를 정의한 클래스 로더도 더 이상 도달할 수 없어야 합니다. 일반 객체의 가비지 컬렉션과는 다르며, 언로딩 여부와 시점은 가상 머신 구현과 가비지 컬렉터가 결정합니다.

### 2.2 클래스 로더의 로딩 순서

JDK 8의 HotSpot을 예로 들면 일반적인 클래스 로더 계층은 다음과 같습니다. JDK 9에서 모듈화된 후 Extension ClassLoader는 Platform ClassLoader로 대체되었고 `rt.jar`도 더 이상 존재하지 않습니다.

1. BootStrap ClassLoader: rt.jar
2. Extension ClassLoader: 확장 jar 패키지를 로드
3. App ClassLoader: 지정된 classpath 아래의 jar 패키지
4. Custom ClassLoader: 사용자 정의 클래스 로더

### 2.3 부모 위임 모델

클래스가 로딩 요청을 받으면 먼저 스스로 로드하려 하지 않고 부모에게 위임하여 처리합니다. 예를 들어 Person을 new 하려고 하는데 이 Person이 우리가 직접 정의한 클래스라면, 로드할 때 먼저 App ClassLoader에 위임합니다. 부모 로더들이 모두 이 요청을 처리할 수 없다고 응답할 때(즉 부모 로더들이 로딩에 필요한 Class를 찾지 못했을 때)에만 자식 로더가 직접 로드를 시도합니다.

이렇게 하면 rt.jar 패키지 안의 클래스를 로드할 때 어떤 로더가 로드하든 결국 BootStrap ClassLoader에 위임되어 로드되므로, 서로 다른 클래스 로더를 사용해도 같은 결과를 얻는다는 점이 보장됩니다.

이는 격리 효과이기도 합니다. 우리 코드가 JDK의 코드에 영향을 주는 것을 막아 줍니다. 예를 들어 직접 `java.lang.String`을 정의해 보겠습니다.

```java
package java.lang;
public class String {
    public static void main(String[] args) {
        System.out.println();
    }
}
```

현재 클래스의 `main` 함수를 실행하려고 하면 우리 코드는 분명 오류를 냅니다. 로딩 시 실제로는 rt.jar에 있는 `java.lang.String`을 찾았는데, 그 안에는 `main` 메서드가 없기 때문입니다.

## 3. 런타임 데이터 영역

### 3.1 네이티브 메서드 스택과 프로그램 카운터

예를 들어 Thread 클래스의 소스 코드를 열어 보면 `start0` 메서드에 `native` 키워드가 붙어 있고 Java 메서드 본문이 없는 것을 볼 수 있습니다. 이런 메서드는 Java 이외의 네이티브 코드로 구현되며 흔히 C 또는 C++로 구현됩니다. 가상 머신은 네이티브 메서드 스택으로 native 메서드의 실행을 지원합니다.

프로그램 카운터는 현재 스레드가 실행 중인 JVM 명령어의 주소를 기록합니다. 또한 《Java 가상 머신 사양》에서 어떤 `OutOfMemoryError` 상황도 규정하지 않은 유일한 런타임 데이터 영역이기도 합니다. 바이트코드 인터프리터는 프로그램 카운터의 값을 바꿔 다음에 실행할 바이트코드 명령어를 선택합니다.

native 메서드를 실행하는 경우 프로그램 카운터의 값은 사양에서 정하지 않습니다.

### 3.2 메서드 영역

메서드 영역의 주된 역할은 클래스의 메타데이터 정보, 상수, 정적 변수 등을 저장하는 것입니다. 저장하는 정보가 너무 커서 메모리 할당을 만족시키지 못하면 오류가 발생합니다.

### 3.3 가상 머신 스택과 가상 머신 힙

한마디로 스택은 실행을 담당하고 힙은 저장을 담당합니다. 즉 가상 머신 스택은 코드를 실행하고, 가상 머신 힙은 데이터를 저장합니다.

#### 3.3.1 가상 머신 스택의 개념

가상 머신 스택은 Java 메서드 실행의 메모리 모델입니다. 메서드를 호출할 때마다 스택 프레임이 생성되며, 스택 프레임에는 지역 변수 테이블, 피연산자 스택, 동적 링크, 메서드 반환 주소 등의 정보가 들어 있고 스레드가 독점합니다. 지역 변수 테이블은 스택 프레임의 일부입니다.

```java
public class Person{
    int a = 1;

    public void doSomething(){
        int b = 2;
    }
}
```

#### 3.3.2 가상 머신 스택에서 발생하는 예외

스레드가 요청한 스택 깊이가 가상 머신 스택의 최대 깊이보다 크면 **StackOverflowError**가 발생합니다(이 오류는 재귀에서 자주 나타납니다). Java 가상 머신은 동적으로 확장할 수도 있지만, 확장할수록 계속 메모리를 요청하게 되어 충분한 메모리를 확보하지 못하면 **OutOfMemoryError**가 발생합니다.

#### 3.3.3 가상 머신 스택의 생명주기

스택에는 가비지 컬렉션이 없습니다. 프로그램 실행이 끝나기만 하면 스택 공간은 자연스럽게 해제됩니다. 스택의 생명주기는 해당 스레드의 생명주기와 같습니다.

한 가지 덧붙이면, 메서드 매개변수와 메서드 안에서 정의한 기본 타입 변수 및 객체 참조는 보통 현재 스택 프레임의 지역 변수 테이블에 저장되고, 객체 인스턴스는 보통 힙에 할당됩니다. 메서드의 바이트코드는 클래스 메타데이터에 속하며, "인스턴스 메서드"로서 스택에 할당되지 않습니다.

#### 3.3.4 가상 머신 스택의 실행

스택 프레임은 메서드 자체가 아니라 한 번의 메서드 호출에 대응하는 런타임 데이터 구조이며, 지역 변수 테이블, 피연산자 스택, 동적 링크 등의 정보를 저장합니다. 메서드의 바이트코드와 메타데이터는 가상 머신 스택에 저장되지 않습니다.

스택의 데이터는 모두 스택 프레임 형식으로 존재하며, 메서드와 런타임 데이터에 관한 데이터 집합입니다. 예를 들어 메서드 a를 실행하면 대응하는 스택 프레임 A1이 생성되고 A1이 스택에 푸시됩니다. 마찬가지로 메서드 b에는 B1, 메서드 c에는 C1이 생기며, 이 스레드의 실행이 끝나면 스택은 먼저 C1을 팝하고 그다음 B1, A1을 팝합니다. 후입선출(LIFO) 원칙입니다.

#### 3.3.5 지역 변수의 재사용

지역 변수 테이블은 메서드 매개변수와 메서드 내부에서 정의한 지역 변수를 저장하는 곳입니다. 용량의 최소 단위는 Slot이며, 하나의 Slot에는 32비트 이내의 데이터 타입을 저장할 수 있습니다.

가상 머신은 인덱스로 지역 변수 테이블의 Slot을 찾습니다. 지역 변수 테이블의 용량이 n이면 유효한 인덱스 범위는 `[0, n)`이며, `long`과 `double`은 연속된 두 Slot을 차지합니다. 메서드 매개변수는 사양이 정한 순서대로 지역 변수 테이블에 배치됩니다. 스택 프레임 공간을 아끼기 위해 실행 위치가 어떤 지역 변수의 유효 범위를 벗어나면 그 Slot은 다른 변수가 재사용할 수 있습니다. 지역 변수 테이블에서 여전히 유효하다고 간주되는 객체 참조는 GC Roots 스캔에 참여합니다.

#### 3.3.6 가상 머신 힙의 개념

HotSpot의 세대별 가비지 컬렉터를 예로 들면, 힙은 보통 **Young Generation**과 **Old Generation**으로 나뉘고 Young Generation은 다시 **Eden**과 두 개의 **Survivor** 영역으로 나뉩니다. 한 번의 복사 과정에서 한 Survivor 영역은 from, 다른 하나는 to가 됩니다. Eden과 개별 Survivor 영역의 기본 비율은 보통 **8:1:1**이지만, 실제 크기는 사용하는 컬렉터와 적응형 정책의 영향을 받을 수 있습니다. Permanent Generation은 JDK 7 이전의 HotSpot이 메서드 영역을 구현한 방식 중 하나이며, 모든 "비힙 메모리"와 같은 것은 아닙니다.

힙 메모리에는 주로 객체가 저장되며, 가비지 컬렉터는 그중 도달할 수 없는 객체를 판단하여 회수합니다. HotSpot이 말하는 비힙 메모리에는 메서드 영역의 구현뿐 아니라 Code Cache 등의 영역도 포함됩니다. JDK 8에서 Permanent Generation이 제거된 후 클래스 메타데이터는 JVM이 관리하는 Metaspace에 저장됩니다. Metaspace는 Java 힙이 아니라 네이티브 메모리를 사용합니다. 관련 파라미터는 다음과 같습니다.

```plain
MetaspaceSize: 메타데이터 GC를 트리거하는 초기 High-Water Mark 임계값이며, 이후 JVM이 동적으로 조정
MaxMetaspaceSize: Metaspace 크기의 상한을 제한
```

Permanent Generation이 제거된 후에는 Permanent Generation 고갈로 인한 `java.lang.OutOfMemoryError: PermGen space`가 더 이상 발생하지 않습니다. 그러나 Metaspace도 클래스 메타데이터가 너무 많거나 `MaxMetaspaceSize` 등의 제한에 도달하면 `OutOfMemoryError: Metaspace`를 던질 수 있습니다.

#### 3.3.7 Eden Young Generation 소개

객체를 new 하면 먼저 Eden에서 분할해 둔, 저장 공간으로 쓰는 메모리 블록에 놓입니다. 그런데 힙 메모리는 스레드가 공유하므로 두 객체가 하나의 메모리를 같이 쓰게 될 수도 있습니다. 이에 대해 JVM은 각 스레드마다 연속된 메모리 공간을 미리 확보해 두고 객체를 놓을 위치를 정해 두며, 공간이 부족하면 여러 메모리 블록을 추가로 요청합니다. 이 작업을 TLAB이라고 하니 관심 있으면 찾아보세요.

Eden 공간이 객체를 계속 할당하기에 부족해지면 보통 Minor GC(Young Generation에서 발생하는 GC)가 트리거되고, 살아남은 객체는 Survivor 영역으로 복사되거나 곧바로 Old Generation으로 승격될 수 있습니다. 복사가 끝나면 from과 to 두 Survivor 영역은 역할을 맞바꿉니다. 객체 나이가 승격 임계값에 도달하면 Old Generation으로 들어갈 수 있습니다. 일반적인 HotSpot 세대별 컬렉터에서 `-XX:MaxTenuringThreshold`의 기본값은 보통 15이지만, 실제 승격 나이는 동적 나이 판단, Survivor 공간 용량, 컬렉터 정책의 영향도 받으므로 모든 객체가 반드시 Minor GC를 15번 거치는 것은 아닙니다.

> 🐛 정정: Eden 영역의 메모리 공간이 가득 차면 Minor GC가 트리거되며, Survivor0 영역이 가득 찬다고 Minor GC가 트리거되지는 않습니다.
>
> **그렇다면 Survivor0 영역의 객체는 언제 가비지 컬렉션될까요?**
>
> Survivor0 영역이 지금 가득 찬 상태에서 Minor GC가 다시 트리거되었는데 Survivor0 영역이 여전히 가득 차 있어 더 담을 수 없다고 가정해 봅시다. 이때는 S0 영역과 Eden 영역의 객체를 함께 도달 가능성 분석하여 살아 있는 객체를 찾고, 이를 S1 영역으로 복사한 다음 S0 영역과 Eden 영역의 객체를 비웁니다. 이렇게 도달할 수 없는 객체가 제거되고, S0 영역과 S1 영역이 서로 교체됩니다.

Old Generation에는 주로 오래 살아남은 객체나 곧바로 승격된 객체가 저장됩니다. Old Generation 공간이 부족하면 Old Generation 수집이나 Full GC가 트리거될 수 있으며, 구체적인 동작은 가비지 컬렉터에 따라 다릅니다. 컬렉터마다 정지 범위도 다르므로, 일률적으로 전 과정에서 모든 애플리케이션 스레드가 멈춘다고 말할 수는 없습니다.

또한 Old Generation에서 Full GC를 실행한 뒤에도 객체를 저장할 수 없으면 OOM이 발생합니다. 이때는 가상 머신의 힙 메모리가 부족한 것으로, 힙 메모리 크기를 너무 작게 설정했을 수 있으며 이는 -Xms, -Xmx 파라미터로 조정할 수 있습니다. 또는 코드에서 생성한 객체가 크고 많은데 계속 참조되고 있어서 오랫동안 가비지 컬렉션으로 회수되지 못하는 경우일 수도 있습니다.

![](https://static001.geekbang.org/infoq/39/398255141fde8ba208f6c99f4edaa9fe.png)

보충 설명: -XX:TargetSurvivorRatio 파라미터에 관한 내용입니다. 사실 반드시 -XX:MaxTenuringThreshold를 만족해야만 Old Generation으로 이동하는 것은 아닙니다. 예를 들어 나이 5인 객체가 30%, 나이 6인 객체가 36%, 나이 7인 객체가 34%라고 합시다. 어떤 나이대(예시에서는 나이 6)를 더했을 때 총 점유량이 Survivor 공간\*TargetSurvivorRatio를 넘으면, 그 나이대부터 그 이상 나이의 객체는 Old Generation으로 가야 합니다(즉 예시에서는 나이 6과 나이 7 객체가 Old Generation으로 승격됩니다). 이 경우 MaxTenuringThreshold가 요구하는 15에 도달할 때까지 기다릴 필요가 없습니다.

#### 3.3.8 어떤 객체를 제거해야 하는지 판단하는 방법

![](https://static001.geekbang.org/infoq/1b/1ba7f3cff6e07c6e9c6765cc4ef74997.png)

그림에서 프로그램 카운터, 가상 머신 스택, 네이티브 메서드 스택 세 영역은 스레드의 생존과 함께합니다. 메모리 할당과 회수가 확정적이며 스레드가 끝나면 메모리가 자연스럽게 회수되므로 가비지 컬렉션을 고려할 필요가 없습니다. 반면 Java 힙과 메서드 영역은 다릅니다. 각 스레드가 공유하며 메모리 할당과 회수가 동적입니다. 따라서 가비지 컬렉터가 주목하는 것은 힙과 메서드 영역 부분의 메모리입니다.

회수하기 전에 어떤 객체가 아직 살아 있고 어떤 객체가 이미 죽었는지 판단해야 합니다. 아래에서 두 가지 기본 계산 방법을 소개합니다.

1. 참조 카운팅: 객체에 참조 카운터를 추가하여, 이 객체를 참조할 때마다 카운터를 1 증가시키고 참조가 무효화되면 1 감소시킵니다. 카운터가 0이면 더 이상 사용되지 않는 객체입니다. 다만 이 방법은 객체가 순환 참조되는 경우 GC가 회수하지 못한다는 문제가 있습니다.

2. 도달 가능성 분석: 일련의 GC Roots에서 출발하여 객체 간의 참조 관계를 따라 탐색하며, 탐색이 지나간 경로를 참조 체인이라고 합니다. 객체 간의 참조 관계는 그래프를 이루며 이진 트리가 아닙니다. 어떤 객체와 GC Roots 사이에 참조 체인이 전혀 없으면 그 객체는 도달할 수 없다는 뜻입니다. Java, C# 같은 주류 상용 프로그래밍 언어는 모두 이런 방식으로 객체의 생존 여부를 판단합니다.

(참고로만 알아 두세요) Java 언어에서 GC Roots가 될 수 있는 객체는 다음과 같습니다.

1. 가상 머신 스택(스택 프레임의 지역 변수 테이블)에서 참조하는 객체(지역 변수)
2. 메서드 영역에서 정적 변수가 참조하는 객체(정적 변수)
3. 메서드 영역에서 상수가 참조하는 객체
4. 네이티브 메서드 스택(즉 native로 수식된 메서드)에서 JNI가 참조하는 객체(JNI는 Java 가상 머신이 대응하는 C 함수를 호출하는 방식이며, JNI 함수로 새로운 Java 객체를 생성할 수도 있습니다. 또한 JNI는 객체에 대한 로컬 참조나 전역 참조가 가리키는 객체를 모두 회수 불가로 표시합니다)
5. 시작되었고 아직 종료되지 않은 Java 스레드

이 방법의 장점은 순환 참조 문제를 해결할 수 있다는 점입니다. 컬렉터는 일부 단계에서 일관된 객체 참조 관계를 얻어야 하므로 보통 Stop-The-World 정지가 발생합니다. 최신 동시 컬렉터는 많은 마킹 작업을 애플리케이션 스레드와 동시에 실행할 수 있으므로, 도달 가능성 분석 전체 과정에서 "모든 프로세스를 멈춰야" 하는 것은 아닙니다.

#### 3.3.9 객체의 진짜 죽음을 선고하는 방법

가장 먼저 언급해야 할 것은 **finalize()**라는 메서드입니다.

`finalize()`는 `Object` 클래스의 메서드입니다. 한 객체의 `finalize()` 메서드는 시스템이 자동으로 최대 한 번만 호출합니다. 객체가 이 메서드를 통해 도달 가능 관계를 다시 맺었다면, 다음에 도달 불가로 판정될 때는 다시 호출되지 않습니다.

한 가지 덧붙이면, 프로그램에서 `finalize()`를 호출하여 자구책을 쓰는 것은 권장하지 않습니다. 실행 시점이 불확실하고 실행이 보장되지도 않으며, 실행 비용이 크고 각 객체의 호출 순서를 보장할 수도 없습니다. `finalize()`는 Java 9에서 Deprecated되었고 Java 18에서 제거 예정으로 표시되었습니다. 힙 외부 리소스를 관리해야 한다면 상황에 따라 `try-with-resources` 또는 `java.lang.ref.Cleaner`를 사용할 수 있습니다. `Cleaner` 자체는 Strong, Soft, Weak, Phantom 참조를 통칭하는 용어가 아닙니다.

![](https://static001.geekbang.org/infoq/8d/8d7f0381c7d857c7ceb8ae5a5fef0f4a.png)

`finalize()` 메서드를 오버라이드했고 이 메서드가 아직 실행된 적 없는 객체의 처리 과정은 보통 두 번의 마킹으로 요약됩니다.

1. 객체가 도달 가능성 분석을 거친 뒤 GC Roots와 연결된 참조 체인이 발견되지 않으면 처음으로 마킹되어 선별 대상이 됩니다. `finalize()` 메서드를 실행할 필요가 있는 객체에 대해서는 HotSpot이 해당 Finalizer 참조를 처리 대기 큐에 추가하여 Finalizer 스레드가 비동기로 처리하게 할 수 있습니다.
2. 객체가 `finalize()` 메서드 안에서 참조 체인 위의 객체와 다시 연결되면 이후 가비지 컬렉션은 그 객체를 "곧 회수될" 집합에서 제외합니다. 그렇지 않으면 객체는 여전히 회수될 수 있습니다. 이 과정은 가비지 컬렉터가 `finalize()` 메서드 실행을 동기적으로 기다린다는 뜻도, 이 메서드가 반드시 호출된다는 보장도 아닙니다.

객체가 이미 죽었다고 확정했다면, 이 가비지들은 어떻게 회수할까요?

### 3.4 가비지 컬렉션 알고리즘

자주 쓰는 가비지 컬렉션 알고리즘의 자세한 설명은 [JVM 가비지 컬렉션 상세 설명(핵심)](https://javaguide.cn/java/jvm/jvm-garbage-collection.html)을 읽어 보시길 권합니다.

### 3.5 (참고) 다양한 가비지 컬렉터

HotSpot VM의 가비지 컬렉터와 적합한 상황

![](https://static001.geekbang.org/infoq/9f/9ff72176ab0bf58bc43e142f69427379.png)

일반적인 JDK 8 Server HotSpot 설정에서 기본 조합은 보통 Parallel Scavenge와 Parallel Old입니다. 실제 기본값은 가상 머신 구현, 실행 모드, 플랫폼의 영향을 받을 수 있습니다.

JDK 9는 G1을 Server HotSpot의 기본 가비지 컬렉터로 지정했습니다. 컬렉터마다 처리량, 지연 시간, 메모리 사용량, CPU 오버헤드 사이의 트레이드오프가 다르므로, 애플리케이션 부하와 JVM 설정을 떠나 특정 컬렉터의 정지 시간이 반드시 가장 짧다고 단정할 수는 없습니다.

### 3.6 (참고) JVM 주요 파라미터

JVM 파라미터는 매우 많으므로 여기서는 비교적 중요한 몇 가지만 나열합니다. 이 정보는 각종 검색 엔진으로도 알 수 있습니다.

| 파라미터 이름                | 의미                                          | 설명                                                                                      |
| ---------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `-Xms`                       | 초기 힙 크기                                  | 기본값은 HotSpot의 적응형 정책이 실행 환경에 따라 계산하므로, 고정된 물리 메모리 비율로 쓰면 안 됨 |
| `-Xmx`                       | 최대 힙 크기                                  | 기본값은 HotSpot의 적응형 정책이 실행 환경에 따라 계산함                                  |
| `-Xmn`                       | Young Generation 크기                         | 고정된 Young Generation 개념이 있는 컬렉터에만 적용되며, 명시적으로 설정하면 적응형 조정이 제한됨 |
| `-XX:NewSize`                | Young Generation 초기 크기                    | 이 파라미터를 지원하는 세대별 컬렉터에서만 유효                                           |
| `-XX:MaxNewSize`             | Young Generation 최댓값                       | 이 파라미터를 지원하는 세대별 컬렉터에서만 유효                                           |
| `-XX:PermSize`               | Permanent Generation 초기 크기                | JDK 7 이전의 HotSpot에만 적용되며 JDK 8에서는 Permanent Generation이 제거됨               |
| `-XX:MaxPermSize`            | Permanent Generation 최댓값                   | JDK 7 이전의 HotSpot에만 적용되며 JDK 8에서는 Permanent Generation이 제거됨               |
| `-Xss`                       | 스레드별 스택 크기                            | 기본값은 플랫폼과 JVM 버전에 따라 다르므로 스레드 수, 호출 깊이, 테스트 결과를 고려해 설정 |
| `-XX:NewRatio`               | Old Generation과 Young Generation의 용량 비율 | 예: 값이 4이면 Old Generation:Young Generation은 4:1. 적용 여부는 컬렉터에 따라 다름      |
| `-XX:SurvivorRatio`          | Eden과 개별 Survivor 영역의 용량 비율         | 예: 값이 8이면 Eden:From:To는 보통 8:1:1. 적응형 정책이 실제 크기를 조정할 수 있음        |
| `-XX:+DisableExplicitGC`     | `System.gc()`가 보내는 명시적 GC 요청을 무시  | JVM의 자동 가비지 컬렉션을 끄는 것과는 다르며, 사용 전에 Direct Memory 등의 상황을 평가해야 함 |
| `-XX:PretenureSizeThreshold` | 큰 객체를 곧바로 Old Generation에 넣는 임계값 | 지원 여부와 적용 방식은 가비지 컬렉터에 따라 다름                                         |
| `-XX:ParallelGCThreads`      | Stop-The-World 병렬 단계의 GC 스레드 수       | 기본값은 JVM이 사용 가능한 프로세서 수 등을 바탕으로 계산                                 |
| `-XX:MaxGCPauseMillis`       | 최대 GC 정지 시간 목표                        | 하드한 보장이 아닌 소프트 목표이며, 실제 효과는 사용하는 가비지 컬렉터에 따라 다름        |

그 밖에 출력 관련이나 CMS 관련 파라미터도 있지만 여기서는 하나하나 나열하지 않겠습니다.

## 4. JVM 튜닝의 몇 가지 측면

방금 다룬 JVM 지식을 바탕으로 JVM 튜닝을 시도해 볼 수 있으며, 주로 힙 메모리 부분입니다.

고정된 세대 레이아웃을 쓰는 컬렉터에서 Java 힙은 대략 Young Generation과 Old Generation의 합으로 볼 수 있으며, Permanent Generation이나 Metaspace는 Java 힙에 속하지 않습니다. 힙 전체 크기가 고정되어 있을 때 Young Generation을 키우면 Old Generation 공간이 줄어듭니다. 다만 구체적인 비율에는 모든 애플리케이션에 적용되는 "공식 최적값"이 없으며, 객체 할당, 생존 상황, 사용하는 컬렉터에 따라 테스트해 보아야 합니다.

### 4.1 최대 힙 메모리와 최소 힙 메모리 조정

`-Xmx`와 `-Xms`는 각각 Java 힙의 최댓값과 초기값을 지정합니다. 명시적으로 설정하지 않으면 기본값은 HotSpot이 JVM 버전, 사용 가능한 메모리, 컨테이너 제한, 실행 환경에 따라 적응적으로 계산하므로 고정된 물리 메모리 비율로 추정해서는 안 됩니다.

HotSpot은 `-Xms`와 `-Xmx` 사이에서 커밋된 힙 공간을 조정할 수 있으며, `MinHeapFreeRatio`와 `MaxHeapFreeRatio`는 일부 컬렉터가 GC 후 여유 비율을 제어하는 데 사용하는 파라미터입니다. 실제 확장 및 축소 동작과 기본 비율은 사용하는 컬렉터, JDK 버전, 적응형 정책에 따라 다르며, 고정된 40%와 70%로 일괄 요약할 수 없습니다.

`-Xms`와 `-Xmx`를 같은 값으로 설정하면 실행 중에 커밋된 힙 크기를 조정하는 일을 피할 수 있지만, 시작 시점부터 큰 힙 용량을 확보해 두게 됩니다. 채택 여부는 배포 환경과 부하를 고려해 평가해야 합니다.

다음 코드를 실행해 봅시다.

```java
System.out.println("Xmx=" + Runtime.getRuntime().maxMemory() / 1024.0 / 1024 + "M");    //시스템의 최대 공간
System.out.println("free mem=" + Runtime.getRuntime().freeMemory() / 1024.0 / 1024 + "M");  //시스템의 여유 공간
System.out.println("total mem=" + Runtime.getRuntime().totalMemory() / 1024.0 / 1024 + "M");  //현재 사용 가능한 전체 공간
```

주의: 여기서 설정하는 것은 Java 힙 크기, 즉 Young Generation 크기 + Old Generation 크기입니다.

![](https://static001.geekbang.org/infoq/11/114f32ddd295b2e30444f42f6180538c.png)

VM options 파라미터를 하나 설정합니다.

```plain
-Xmx20m -Xms5m -XX:+PrintGCDetails
```

![](https://static001.geekbang.org/infoq/7e/7ea0bf0dec20e44bf95128c571d6ef0e.png)

main 메서드를 다시 시작합니다.

![](https://static001.geekbang.org/infoq/c8/c89edbd0a147a791cfabdc37923c6836.png)

여기서 GC가 Allocation Failure(할당 실패)를 띄웠는데, 이 일은 PSYoungGen, 즉 Young Generation에서 발생했습니다.

이때 확보된 메모리는 18M이고 여유 메모리는 4.214195251464844M입니다.

이제 바이트 배열을 하나 생성해 보겠습니다. 다음 코드를 실행합니다.

```java
byte[] b = new byte[1 * 1024 * 1024];
System.out.println("배열에 1M 공간을 할당했습니다");
System.out.println("Xmx=" + Runtime.getRuntime().maxMemory() / 1024.0 / 1024 + "M");  //시스템의 최대 공간
System.out.println("free mem=" + Runtime.getRuntime().freeMemory() / 1024.0 / 1024 + "M");  //시스템의 여유 공간
System.out.println("total mem=" + Runtime.getRuntime().totalMemory() / 1024.0 / 1024 + "M");
```

![](https://static001.geekbang.org/infoq/db/dbeb6aea0a90949f7d7fe4746ddb11a3.png)

이제 free memory가 또 줄어들었지만 total memory는 변하지 않았습니다. Java는 가능한 한 total mem 값을 최소 힙 메모리 크기로 유지합니다.

```java
byte[] b = new byte[10 * 1024 * 1024];
System.out.println("배열에 10M 공간을 할당했습니다");
System.out.println("Xmx=" + Runtime.getRuntime().maxMemory() / 1024.0 / 1024 + "M");  //시스템의 최대 공간
System.out.println("free mem=" + Runtime.getRuntime().freeMemory() / 1024.0 / 1024 + "M");  //시스템의 여유 공간
System.out.println("total mem=" + Runtime.getRuntime().totalMemory() / 1024.0 / 1024 + "M");  //현재 사용 가능한 전체 공간
```

![](https://static001.geekbang.org/infoq/b6/b6a7c522166dbd425dbb06eb56c9b071.png)

이번에는 10M 바이트 데이터를 생성했는데, 최소 힙 메모리로는 감당할 수 없습니다. 현재 total memory가 15M로 바뀐 것을 볼 수 있는데, 이는 메모리를 한 번 추가로 요청한 결과입니다.

이제 이 코드를 다시 실행해 보겠습니다.

```java
System.gc();
System.out.println("Xmx=" + Runtime.getRuntime().maxMemory() / 1024.0 / 1024 + "M");    //시스템의 최대 공간
System.out.println("free mem=" + Runtime.getRuntime().freeMemory() / 1024.0 / 1024 + "M");  //시스템의 여유 공간
System.out.println("total mem=" + Runtime.getRuntime().totalMemory() / 1024.0 / 1024 + "M");  //현재 사용 가능한 전체 공간
```

![](https://static001.geekbang.org/infoq/8d/8dd6e8fccfd1394b83251c136ee44ceb.png)

여기서 `System.gc()`를 호출하는 것은 JVM에 가비지 컬렉션을 한 번 해 달라고 제안하는 것일 뿐이며 Full GC 실행을 보장하지 않습니다. 스크린샷의 이번 실행에서는 실제로 해당 컬렉션이 트리거되어 커밋된 힙 공간이 줄어들었지만, JVM 파라미터와 컬렉터에 따라 결과가 다를 수 있습니다.

### 4.2 Young Generation과 Old Generation의 비율 조정

```plain
-XX:NewRatio --- Young Generation(eden+2\*Survivor)과 Old Generation(Permanent 영역 제외)의 비율

예: -XX:NewRatio=4는 Young Generation:Old Generation=1:4를 의미하며, 즉 Young Generation이 전체 힙의 1/5을 차지합니다. Xms=Xmx이고 Xmn이 설정된 경우에는 이 파라미터를 설정할 필요가 없습니다.
```

### 4.3 Survivor 영역과 Eden 영역의 비율 조정

```plain
-XX:SurvivorRatio(Survivor) --- 두 Survivor 영역과 eden의 비율을 설정

예: 8이면 두 Survivor:eden=2:8을 의미하며, 즉 Survivor 하나가 Young Generation의 1/10을 차지합니다.
```

### 4.4 Young Generation과 Old Generation의 크기 설정

```plain
-XX:NewSize --- Young Generation 크기 설정
-XX:MaxNewSize --- Young Generation 최댓값 설정
```

파라미터를 다르게 설정하여 다양한 상황을 테스트해 볼 수 있습니다. Eden과 두 Survivor 영역의 일반적인 초기 비율은 8:1:1이지만, 이것이 모든 애플리케이션과 컬렉터에 적용되는 최적해는 아닙니다. 또한 `-Xms`와 `-Xmx`가 다르다고 해서 반드시 GC가 여러 번 발생하는 것도 아닙니다.

### 4.5 간단 정리

실제 부하, 사용하는 가비지 컬렉터, GC 로그를 바탕으로 Young Generation과 Survivor 영역의 크기를 조정해야 하며, 모든 애플리케이션에 적용되는 고정된 권장 비율은 존재하지 않습니다.

OOM이 발생했을 때는 힙을 Dump하여 현장 문제를 조사할 수 있도록 해 두세요. 아래 명령으로 `.dump` 파일을 출력할 수 있으며, 이 파일은 VisualVM 같은 도구로 분석할 수 있습니다. VisualVM은 JDK 9부터 Oracle JDK에 함께 제공되지 않으므로 별도로 설치해야 합니다.

```plain
-Xmx20m -Xms5m -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=출력할 로그 경로
```

일반적으로 스크립트를 작성해 OOM이 발생했을 때 알림을 보내게 할 수도 있으며, 이메일 전송이나 프로그램 재시작 등으로 대응할 수 있습니다.

### 4.6 Permanent 영역 설정 (JDK 7 이전의 HotSpot에만 적용)

```plain
-XX:PermSize -XX:MaxPermSize
```

`PermSize`는 Permanent Generation의 초기 크기를, `MaxPermSize`는 그 상한을 설정합니다. 구체적인 기본값은 JVM 버전과 플랫폼에 따라 다르며, 고정된 물리 메모리 비율로 일괄 표기할 수 없습니다. JDK 8 이후에는 이 두 Permanent Generation 파라미터가 아니라 Metaspace 관련 파라미터에 주목해야 합니다.

팁: 힙 공간을 다 쓰지 않았는데도 OOM이 발생했다면 Permanent 영역 때문일 수 있습니다. 힙 공간의 실제 사용량이 매우 적어도 Permanent 영역이 넘치면 똑같이 OOM이 발생합니다.

### 4.7 JVM 스택 파라미터 튜닝

#### 4.7.1 스레드별 스택 공간 크기 조정

-Xss로 스레드별 스택 공간 크기를 조정할 수 있습니다.

스레드 스택의 기본 크기는 JVM 버전, 플랫폼, 실행 모드에 따라 다르며, JDK 5 이후 일률적으로 1 MB가 된 것이 아닙니다. 다른 조건이 같다면 스레드 스택을 줄여 더 많은 플랫폼 스레드를 위한 주소 공간을 확보할 수 있지만, 스레드 수는 운영체제 제한도 받으며 스택이 너무 작으면 `StackOverflowError` 위험이 커집니다.

#### 4.7.2 스레드 스택 크기 설정

```plain
-XX:ThreadStackSize=<size>:
스레드 스택 크기 설정 (0 means use default stack size)
```

이 파라미터들은 직접 프로그램을 작성해 간단히 테스트해 볼 수 있으며, 여기서는 지면 관계상 데모를 따로 제공하지 않겠습니다.

### 4.8 (건너뛰어도 됩니다) JVM 기타 파라미터 소개

파라미터가 워낙 다양해서 전부 다루지는 않겠습니다. 어차피 모든 것을 반드시 깊이 파고들 필요는 없으니까요.

#### 4.8.1 대용량 메모리 페이지 크기 설정

```plain
-XX:LargePageSizeInBytes=<size>
```

이 파라미터는 대용량 메모리 페이지 크기를 설정하는 데 사용하며, 적용 여부는 운영체제, JVM 빌드, 대용량 페이지 설정에 따라 다릅니다.

#### 4.8.2 과거 파라미터 `UseFastAccessorMethods`

```plain
-XX:+UseFastAccessorMethods
```

이 구버전 HotSpot 파라미터는 리플렉션 접근자 최적화를 위한 것이며, "원시 타입의 빠른 최적화"가 아닙니다. 최신 JDK에서는 더 이상 이 파라미터를 제공하지 않습니다.

#### 4.8.3 수동 GC 끄기 설정

```plain
-XX:+DisableExplicitGC:
System.gc()를 끄도록 설정 (이 파라미터는 엄격한 테스트가 필요함)
```

#### 4.8.4 가비지 최대 나이 설정

```plain
-XX:MaxTenuringThreshold
객체 승격 나이의 상한을 설정합니다. 0으로 설정하면 이 파라미터를 지원하는 세대별 컬렉터는 Young Generation의 살아남은 객체를 Survivor 영역을 거치지 않고 곧바로 승격시킵니다. 이 값을 키우면 객체가 Survivor 영역에서 더 많은 복사를 거칠 수 있지만, 실제 승격은 동적 나이 판단, Survivor 용량, 컬렉터 정책의 영향도 받습니다.
```

모든 가비지 컬렉터가 같은 세대 구분 및 나이 승격 메커니즘을 사용하는 것은 아니며, 적용 여부는 현재 컬렉터의 문서를 기준으로 확인해야 합니다.

#### 4.8.5 과거 파라미터 `AggressiveOpts`

```plain
-XX:+AggressiveOpts
```

이는 구버전 HotSpot에서 실험적인 성능 최적화를 켜기 위한 파라미터로, 단순히 "컴파일 속도를 높인다"고 이해해서는 안 되며 JDK 12에서 이미 제거되었습니다.

#### 4.8.6 과거 파라미터 `UseBiasedLocking`

```plain
-XX:+UseBiasedLocking
```

Biased Locking은 JDK 15에서 기본적으로 비활성화되고 Deprecated되었으며, 관련 구현은 이후 HotSpot에서 제거되었으므로 최신 JDK의 범용 튜닝 파라미터로 사용해서는 안 됩니다.

#### 4.8.7 클래스 언로딩 비활성화

```plain
-Xnoclassgc
```

이 파라미터가 비활성화하는 것은 객체 가비지 컬렉션이 아니라 클래스의 가비지 컬렉션입니다.

#### 4.8.8 힙 공간 생존 시간 설정

```plain
-XX:SoftRefLRUPolicyMSPerMB
힙 여유 공간 1MB당 SoftReference의 생존 시간을 설정하며, 기본값은 1s입니다.
```

#### 4.8.9 객체를 Old Generation에 직접 할당하도록 설정

```plain
-XX:PretenureSizeThreshold
객체가 얼마 이상 클 때 Old Generation에 직접 할당할지 설정하며, 기본값은 0입니다.
```

#### 4.8.10 TLAB이 eden 영역에서 차지하는 비율 설정

```plain
-XX:TLABWasteTargetPercent
TLAB이 eden 영역에서 차지하는 백분율을 설정하며, 기본값은 1%입니다.
```

## finally

이 주제로 정말 오랫동안 이야기를 늘어놓았습니다. 여러 자료를 참고했는데, Geek Time의 《깊이 있게 파헤치는 가상 머신》(중국어 강좌)과 《Java 핵심 기술 면접 정복》(중국어 강좌), 그리고 Baidu, 제가 공부하고 있는 온라인 강의를 정리한 내용도 있습니다. 도움이 되었으면 좋겠습니다. 감사합니다.
