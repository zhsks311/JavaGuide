---
title: Java 16 새로운 기능 개요
description: JDK 16의 언어 및 플랫폼 업데이트를 소개하며, 레코드 클래스와 기타 JEP 변경 사항을 다룹니다.
category: Java
tag:
  - Java 새로운 기능
head:
  - - meta
    - name: keywords
      content: Java 16,JDK16,레코드 클래스 개선,새 API,JEP,성능
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/java16.md

Java 16은 2021년 3월 16일에 정식 출시되었으며 장기 지원(LTS) 버전이 아닙니다.

JDK 16에는 총 17개의 새로운 기능이 있으며, 이 글에서는 그중 비교적 중요한 기능을 골라 자세히 소개합니다.

- [JEP 338: Vector API (Incubator) (벡터 API, 첫 번째 인큐베이션)](https://openjdk.java.net/jeps/338)
- [JEP 376: ZGC: Concurrent Thread-Stack Processing (ZGC 동시 스레드 스택 처리)](https://openjdk.java.net/jeps/376)
- [JEP 387: Elastic Metaspace (탄력적 메타스페이스)](https://openjdk.java.net/jeps/387)
- [JEP 390: Warnings for Value-Based Classes (값 기반 클래스에 대한 경고)](https://openjdk.java.net/jeps/390)
- [JEP 394: Pattern Matching for instanceof (instanceof 패턴 매칭, 정식 전환)](https://openjdk.java.net/jeps/394)
- [JEP 395: Records (record 클래스, 정식 전환)](https://openjdk.java.net/jeps/395)
- [JEP 396: Strongly Encapsulate JDK Internals by Default (JDK 내부 요소를 기본적으로 강하게 캡슐화)](https://openjdk.java.net/jeps/396)
- [JEP 397: Sealed Classes (Second Preview) (실드 클래스, 두 번째 프리뷰)](https://openjdk.java.net/jeps/397)

아래 그림은 JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점입니다.

![JDK 8부터 JDK 25까지 각 버전의 업데이트에서 추가된 새로운 기능의 수와 출시 시점](https://oss.javaguide.cn/github/javaguide/java/new-features/jdk8~jdk24.png)

관련 자료: [OpenJDK Java 16 문서](https://openjdk.java.net/projects/jdk/16/)

## JEP 338: Vector API (벡터 API, 첫 번째 인큐베이션)

벡터(Vector) API는 [JEP 338](https://openjdk.java.net/jeps/338)에서 처음 제안되어 [인큐베이터 API](http://openjdk.java.net/jeps/11)로 Java 16에 통합되었습니다. 두 번째 인큐베이션은 [JEP 414](https://openjdk.java.net/jeps/414)로 제안되어 Java 17에, 세 번째 인큐베이션은 [JEP 417](https://openjdk.java.net/jeps/417)로 제안되어 Java 18에, 네 번째는 [JEP 426](https://openjdk.java.net/jeps/426)으로 제안되어 Java 19에 통합되었습니다.

이 인큐베이터 API는 벡터 연산을 표현하기 위한 API의 초기 버전을 제공합니다. 이 연산은 런타임에 지원되는 CPU 아키텍처의 최적 벡터 하드웨어 명령어로 안정적으로 컴파일되어, 동등한 스칼라 연산보다 뛰어난 성능을 내며 단일 명령어 다중 데이터(SIMD) 기술(대부분의 현대 CPU에서 사용할 수 있는 명령어의 한 종류)을 충분히 활용합니다. HotSpot도 자동 벡터화를 지원하지만, 변환 가능한 스칼라 연산의 집합이 제한적이고 코드 변경에 취약합니다. 이 API를 사용하면 개발자가 Java로 이식성 높은 고성능 벡터 알고리즘을 쉽게 작성할 수 있습니다.

[Java 18 새로운 기능 개요](java--new-features--java18.md)에서 벡터 API를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.

## JEP 347: Enable C++ 14 Language Features (C++ 14 언어 기능 활성화)

Java 16은 JDK의 C++ 소스 코드에서 C++ 14 언어 기능을 사용할 수 있게 하고, HotSpot 코드에서 어떤 기능을 쓸 수 있는지에 대한 구체적인 지침을 제공합니다.

Java 15에서 JDK의 C++ 코드가 사용할 수 있는 언어 기능은 C++98/03 언어 표준으로 제한되었습니다. 이를 위해 각 플랫폼 컴파일러의 최소 허용 버전을 올려야 했습니다.

## JEP 376: ZGC: Concurrent Thread-Stack Processing (ZGC 동시 스레드 스택 처리)

Java 16은 ZGC의 스레드 스택 처리를 세이프포인트에서 동시(concurrent) 단계로 옮겨, 큰 힙에서도 GC 세이프포인트 정지를 밀리초 단위로 줄일 수 있게 했습니다. ZGC 가비지 컬렉터의 마지막 지연 원인을 제거하면 애플리케이션의 성능과 효율이 크게 향상됩니다.

## JEP 387: Elastic Metaspace (탄력적 메타스페이스)

Metaspace가 도입된 이후 피드백에 따르면 Metaspace가 힙 외부 메모리를 지나치게 많이 차지해 메모리 낭비가 자주 발생했습니다. 탄력적 메타스페이스 기능은 사용하지 않는 HotSpot 클래스 메타데이터(즉 메타스페이스, metaspace) 메모리를 운영체제에 더 빠르게 반환하여 메타스페이스의 점유 공간을 줄입니다.

또한 이 제안은 메타스페이스 코드를 단순화하여 유지보수 비용도 낮춥니다.

## JEP 390: Warnings for Value-Based Classes (값 기반 클래스에 대한 경고)

> 아래 설명은 [실전 | Java 16 새로운 문법 기능 분석(중국어 글)](https://xie.infoq.cn/article/8304c894c4e38318d38ceb116)에서 발췌했습니다. 원문이 매우 잘 쓰여 있어 읽어 볼 만합니다.

Java 9 시절에 이미 Java 설계자들은 `@Deprecated` 어노테이션을 업그레이드하여 `since`와 `forRemoval`이라는 두 가지 새 요소를 추가했습니다. since 요소는 `@Deprecated` 어노테이션이 붙은 API가 deprecated된 버전을 지정하고, `forRemoval`은 API에 @Deprecated 어노테이션을 붙일 때의 의미를 더 명확히 합니다. `forRemoval=true`이면 해당 API가 앞으로 반드시 삭제된다는 뜻이므로 개발자는 새 API로 대체해야 하며, 더 이상 모호하지 않습니다(Java 9 이전에는 @Deprecated가 붙은 API의 의미에 여러 가능성이 있었습니다. 예를 들어 사용 위험이 있음, 앞으로 호환성 오류가 생길 수 있음, 이후 버전에서 삭제될 수 있음, 더 나은 대안을 써야 함 등입니다).

원시 타입의 래퍼 클래스(예: `java.lang.Integer`, `java.lang.Double`)를 자세히 보면 생성자에 이미 `@Deprecated(since="9", forRemoval = true)` 어노테이션이 붙어 있음을 알 수 있습니다. 이는 이 생성자들이 앞으로 제거될 예정이며 `new Integer(10)` 같은 코딩 방식을 프로그램에서 계속 사용하면 안 된다는 뜻입니다(`Integer a = 10` 또는 `Integer.valueOf()` 메서드를 사용하길 권장합니다). 계속 사용하면 컴파일 시점에 `'Integer(int)' is deprecated and marked for removal` 경고가 발생합니다. 또한 이 래퍼 타입들은 `java.util.Optional`, `java.time.LocalDateTime`과 마찬가지로 값 기반 클래스(value-based class)로 지정되었으며, Project Valhalla의 값 타입(value type)과 혼동하면 안 됩니다.

다음으로, `synchronized` 동기화 블록에서 값 기반 클래스의 인스턴스를 사용하면 JDK 16 컴파일러가 경고를 발생시킵니다. HotSpot은 진단 파라미터를 통해 런타임에 이러한 동기화를 기록하거나 막을 수도 있습니다. 런타임 진단을 켜지 않았더라도 값 기반 클래스의 인스턴스를 락으로 사용해서는 안 됩니다. 예를 들면 다음과 같습니다.

```java
private Integer count = 0;

public void inc() {
    synchronized (count) {
        count++;
    }
}
```

`Integer`는 불변 객체이며, `count++`는 언박싱, 1 증가, 다시 박싱을 거쳐 필드 참조를 다른 `Integer` 인스턴스로 바꿉니다. 따라서 서로 다른 스레드가 서로 다른 객체에 락을 걸 수 있어, 이 복합 연산에 대해 안정적인 상호 배제를 제공하지 못합니다. 동시에 값을 증가시켜야 한다면 고정된 락 객체나 `AtomicInteger`를 사용해야 합니다.

## JEP 392: Packaging Tool (패키징 도구, 정식 전환)

Java 14에서 JEP 343으로 패키징 도구가 도입되었으며 명령어는 `jpackage`입니다. Java 15에서도 계속 인큐베이션되었고, 이제 Java 16에서 마침내 정식 기능이 되었습니다.

이 패키징 도구를 사용하면 자체 완결형 Java 애플리케이션을 패키징할 수 있습니다. 최종 사용자에게 자연스러운 설치 경험을 제공하는 네이티브 패키징 형식을 지원하며, 여기에는 Windows의 msi와 exe, macOS의 pkg와 dmg, Linux의 deb와 rpm이 포함됩니다. 패키징 시 시작 시점 파라미터를 지정할 수도 있고, 명령줄에서 직접 호출하거나 ToolProvider API를 통해 프로그래밍 방식으로 호출할 수도 있습니다. jpackage 모듈 이름이 jdk.incubator.jpackage에서 jdk.jpackage로 바뀌었다는 점에 유의하세요. 이로써 애플리케이션을 설치하는 최종 사용자의 경험이 개선되고 "앱 스토어" 모델의 배포가 단순해집니다.

이 패키징 도구의 실제 사용법은 [Playing with Java 16 jpackage](https://www.youtube.com/watch?v=KahYIVzRIkQ) 영상을 참고하세요(VPN 필요).

## JEP 393: Foreign Memory Access API (외부 메모리 접근 API, 세 번째 인큐베이션)

Java 프로그램이 Java 힙 외부의 외부 메모리에 안전하고 효율적으로 접근할 수 있도록 외부 메모리 접근 API를 도입합니다.

Java 14([JEP 370](https://openjdk.org/jeps/370))에서 외부 메모리 접근 API를 처음 인큐베이션했고, Java 15에서 두 번째 인큐베이션([JEP 383](https://openjdk.org/jeps/383))을 거쳐, Java 16에서 세 번째 인큐베이션을 했습니다.

외부 메모리 접근 API를 도입하는 목적은 다음과 같습니다.

- 범용성: 하나의 API로 다양한 외부 메모리(네이티브 메모리, 영속 메모리, 힙 메모리 등)를 다룰 수 있어야 합니다.
- 안전성: 어떤 메모리를 다루든 API가 JVM의 안전성을 해치면 안 됩니다.
- 제어: 메모리를 해제하는 방식(명시적, 암묵적 등)을 자유롭게 선택할 수 있습니다.
- 사용성: 외부 메모리에 접근해야 하는 프로그램에 `sun.misc.Unsafe`를 대체할 수 있을 만큼 사용하기 쉬운 방안을 제공해야 합니다.

## JEP 394: Pattern Matching for instanceof (instanceof 패턴 매칭, 정식 전환)

| JDK 버전   | 업데이트 유형     | JEP                                     | 업데이트 내용                                  |
| ---------- | ----------------- | --------------------------------------- | ---------------------------------------------- |
| Java SE 14 | preview           | [JEP 305](https://openjdk.org/jeps/305) | instanceof 패턴 매칭을 처음 도입했습니다.      |
| Java SE 15 | Second Preview    | [JEP 375](https://openjdk.org/jeps/375) | 이전 버전과 변화 없이 계속 피드백을 수집했습니다. |
| Java SE 16 | Permanent Release | [JEP 394](https://openjdk.org/jeps/394) | 패턴 변수가 더 이상 암묵적으로 final이 아닙니다. |

Java 16부터는 `instanceof`의 변수 값을 수정할 수 있습니다.

```java
// Old code
if (o instanceof String) {
    String s = (String)o;
    ... use s ...
}

// New code
if (o instanceof String s) {
    ... use s ...
}
```

## JEP 395: Records (record 클래스, 정식 전환)

레코드 타입 변경 이력:

| JDK 버전   | 업데이트 유형     | JEP                                          | 업데이트 내용                                                                                     |
| ---------- | ----------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Java SE 14 | Preview           | [JEP 359](https://openjdk.java.net/jeps/359) | `record` 키워드를 도입했으며, `record`는 클래스의 불변 데이터를 정의하는 간결한 문법을 제공합니다. |
| Java SE 15 | Second Preview    | [JEP 384](https://openjdk.org/jeps/384)      | 로컬 메서드와 인터페이스에서 `record`를 사용할 수 있습니다.                                       |
| Java SE 16 | Permanent Release | [JEP 395](https://openjdk.org/jeps/395)      | 정적이 아닌 내부 클래스가 상수가 아닌 static 멤버를 정의할 수 있습니다.                           |

Java SE 16부터 정적이 아닌 내부 클래스는 상수가 아닌 static 멤버를 정의할 수 있습니다.

```java
public class Outer {
  class Inner {
    static int age;
  }
}
```

> JDK 16 이전에 위와 같은 코드를 작성하면 IDE가 상수 표현식으로 초기화하지 않는 한 정적 필드 age를 정적이 아닌 내부 클래스에 정의할 수 없다고 알려 줍니다. (The field age cannot be declared static in a non-static inner type, unless initialized with a constant expression)

## JEP 396: Strongly Encapsulate JDK Internals by Default (JDK 내부 요소를 기본적으로 강하게 캡슐화)

이 기능은 `sun.misc.Unsafe` 같은 핵심 내부 API를 제외한 JDK의 모든 내부 요소를 기본적으로 강하게 캡슐화합니다. 기본적으로, 이전 버전에서 성공적으로 컴파일되던 JDK 내부 API 접근 코드가 더 이상 동작하지 않을 수 있습니다. 개발자는 내부 요소를 사용하던 방식에서 표준 API를 사용하는 방식으로 마이그레이션하여, 자신과 사용자 모두 향후 Java 버전으로 매끄럽게 업그레이드할 수 있도록 권장됩니다. 강한 캡슐화는 JDK 9의 런처 옵션 –illegal-access로 제어되었고, JDK 15에서 기본값이 warning으로 바뀌었으며 JDK 16부터 기본값이 deny입니다. (현재로서는) 단일 명령줄 옵션으로 모든 패키지의 캡슐화를 완화할 수 있지만, 앞으로는 –add-opens로 특정 패키지를 열어야만 가능해집니다.

## JEP 397: Sealed Classes (실드 클래스, 두 번째 프리뷰)

실드 클래스는 [JEP 360](https://openjdk.java.net/jeps/360)에서 프리뷰로 제안되어 Java 15에 통합되었습니다. JDK 16에서는 실드 클래스가 개선되었고(더 엄격한 참조 검사와 실드 클래스의 상속 관계), [JEP 397](https://openjdk.java.net/jeps/397)에서 다시 프리뷰로 제안되었습니다.

[Java 14 & 15 새로운 기능 개요](java--new-features--java14-15.md)에서 실드 클래스를 자세히 소개했으므로 여기서는 추가로 다루지 않습니다.

## 기타 최적화와 개선

- **JEP 380: Unix-Domain 소켓 채널**: Unix-domain 소켓은 대부분의 Unix 플랫폼에서 오래전부터 제공되던 기능이며, 이제 Windows 10과 Windows Server 2019에서도 지원합니다. 이 기능은 java.nio.channels 패키지의 소켓 채널 및 서버 소켓 채널 API에 Unix-domain(AF_UNIX) 소켓 지원을 추가합니다. 상속된 채널 메커니즘을 확장하여 Unix-domain 소켓 채널과 서버 소켓 채널을 지원합니다. Unix-domain 소켓은 같은 호스트의 프로세스 간 통신(IPC)에 사용됩니다. TCP/IP와 매우 비슷하지만, 소켓을 인터넷 프로토콜(IP) 주소와 포트 번호가 아니라 파일 시스템 경로 이름으로 지정한다는 차이가 있습니다. 로컬 프로세스 간 통신에서 Unix-domain 소켓은 TCP/IP 루프백 연결보다 더 안전하고 효율적입니다.
- **JEP 389: 외부 링커 API (인큐베이션)**: 이 인큐베이터 API는 정적 타입의 순수 Java로 네이티브 코드에 접근하는 기능을 제공하며, 네이티브 라이브러리를 바인딩하는 원래 복잡하고 오류가 나기 쉬운 과정을 크게 단순화합니다. Java 1.1부터 Java Native Interface(JNI)로 네이티브 메서드 호출을 지원했지만 쓰기 편하지 않았습니다. Java 개발자는 특정 작업을 위해 특정 네이티브 라이브러리를 바인딩할 수 있어야 합니다. 또한 중간 JNI 글루 코드 없이 외부 함수를 지원합니다.
- **JEP 357: Mercurial에서 Git으로 마이그레이션**: 이전에는 OpenJDK 소스 코드를 버전 관리 도구 Mercurial로 관리했으나 이제 Git으로 마이그레이션했습니다.
- **JEP 369: GitHub로 마이그레이션**: JEP 357의 Mercurial에서 Git으로의 변경과 맥락이 같으며, 버전 관리를 Git으로 옮긴 뒤 OpenJDK 커뮤니티의 Git 저장소를 GitHub에서 호스팅하기로 했습니다. 다만 JDK 11 이상의 JDK만 마이그레이션되었습니다.
- **JEP 386: Alpine Linux 포팅**: Alpine Linux는 독립적인 비상업적 Linux 배포판으로, 매우 작아서 컨테이너 하나에 8MB 이하의 공간이면 되고, 디스크에 최소 설치하면 약 130MB의 저장 공간만 필요하며, 매우 단순하면서도 보안성을 함께 고려했습니다. 이 제안은 JDK를 Alpine Linux로 포팅했으며, Alpine Linux가 musl lib 기반의 경량 Linux 배포판이므로 musl lib를 사용하는 다른 x64 및 AArch64 아키텍처의 Linux 배포판에도 적용됩니다.
- **JEP 388: Windows/AArch64 포팅**: 이 JEP들의 핵심은 포팅 작업 자체가 아니라 이를 JDK 메인라인 저장소에 통합하는 것입니다. JEP 386은 JDK를 Alpine Linux와 x64에서 musl을 주요 C 라이브러리로 사용하는 다른 배포판으로 포팅하며, JEP 388은 JDK를 Windows AArch64(ARM64)로 포팅합니다.

## 참고 문헌

- [Java Language Changes](https://docs.oracle.com/en/java/javase/16/language/java-language-changes.html)
- [Consolidated JDK 16 Release Notes](https://www.oracle.com/java/technologies/javase/16all-relnotes.html)
- [Java 16 정식 출시, 새로운 기능 하나하나 분석 (중국어 글)](https://www.infoq.cn/article/IAkwhx7i9V7G8zLVEd4L)
- [실전 | Java 16 새로운 문법 기능 분석 (중국어 글)](https://xie.infoq.cn/article/8304c894c4e38318d38ceb116) (매우 잘 쓴 글입니다)
