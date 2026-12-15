---
title: Java 기초 면접 단골 질문 정리(상)
category: Java
description: Java 기초 면접 단골 질문 정리：Java 언어의 특징, JVM/JDK/JRE의 차이, 바이트코드 상세 설명, 기본 데이터 타입, 오토박싱/언박싱, 메서드 오버로딩과 오버라이딩 등 핵심 지식을 다루어 Java 개발자의 면접 합격을 돕습니다.
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 기초,JVM,JDK,JRE,Java SE,바이트코드,Java 컴파일,오토박싱,기본 데이터 타입,메서드 오버로딩,Java 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/java-basic-questions-01.md

## 기본 개념과 상식

### Java 언어에는 어떤 특징이 있나요?

1. 배우기 쉽다(문법이 단순하고 시작하기 쉽습니다);
2. 객체 지향(캡슐화, 상속, 다형성);
3. 플랫폼 독립성(Java 가상 머신이 플랫폼 독립성을 구현합니다);
4. 멀티스레드 지원(C++ 언어에는 내장 멀티스레드 메커니즘이 없어서 멀티스레드 프로그램을 설계하려면 운영 체제의 멀티스레드 기능을 호출해야 하지만, Java 언어는 멀티스레드를 자체적으로 지원합니다);
5. 안정성(예외 처리와 자동 메모리 관리 메커니즘을 갖추고 있습니다);
6. 보안성(Java 언어 자체의 설계가 접근 제어 수정자, 프로그램이 운영 체제 자원에 직접 접근하는 것을 제한하는 것 등 여러 겹의 보안 방어 메커니즘을 제공합니다);
7. 높은 효율(Just In Time 컴파일러 등 기술의 최적화를 통해 Java 언어의 실행 효율은 매우 훌륭합니다);
8. 네트워크 프로그래밍을 지원하며 매우 편리합니다;
9. 컴파일과 인터프리트가 공존합니다;
10. ……

> **🐛 수정(참고: [issue#544](https://github.com/Snailclimb/JavaGuide/issues/544))**：C++11부터(2011년), C++은 멀티스레드 라이브러리를 도입했으며, Windows, Linux, macOS 어디서든 `std::thread`와 `std::async`로 스레드를 만들 수 있습니다. 참고 링크: <http://www.cplusplus.com/reference/thread/thread/?kw=thread>

🌈 덧붙여 말씀드리면:

“Write Once, Run Anywhere(한 번 작성하면 어디서나 실행)”라는 홍보 문구는 정말 고전이고 수년간 널리 회자되었습니다! 그래서 오늘날까지도 크로스 플랫폼이 Java 언어의 가장 큰 장점이라고 생각하는 사람이 많습니다. 하지만 실제로는 크로스 플랫폼은 더 이상 Java의 가장 큰 셀링 포인트가 아니고, 각종 JDK 신기능도 마찬가지입니다. 지금은 가상화 기술이 매우 성숙해서, 예를 들어 Docker만 써도 크로스 플랫폼을 쉽게 구현할 수 있습니다. 제 생각에는 Java의 강력한 생태계가 진짜 장점입니다!

### Java SE vs Java EE

- Java SE(Java Platform, Standard Edition): Java 플랫폼 표준판으로, Java 프로그래밍 언어의 기반입니다. Java 애플리케이션의 개발과 실행을 지원하는 핵심 클래스 라이브러리와 가상 머신 등의 핵심 컴포넌트를 포함합니다. Java SE는 데스크톱 애플리케이션이나 간단한 서버 애플리케이션을 만드는 데 쓸 수 있습니다.
- Java EE(Java Platform, Enterprise Edition)：Java 플랫폼 엔터프라이즈판으로, Java SE를 기반으로 하며 엔터프라이즈급 애플리케이션 개발과 배포를 지원하는 표준과 규격(예: Servlet, JSP, EJB, JDBC, JPA, JTA, JavaMail, JMS)을 포함합니다. Java EE는 분산, 이식 가능, 견고하고 확장 가능하며 안전한 서버 측 Java 애플리케이션(예: Web 애플리케이션)을 만드는 데 쓸 수 있습니다.

간단히 말해 Java SE는 Java의 기본 버전이고 Java EE는 Java의 고급 버전입니다. Java SE는 데스크톱 애플리케이션이나 간단한 서버 애플리케이션 개발에 더 적합하고, Java EE는 복잡한 엔터프라이즈급 애플리케이션이나 Web 애플리케이션 개발에 더 적합합니다.

Java SE와 Java EE 외에 Java ME(Java Platform, Micro Edition)도 있습니다. Java ME는 Java의 마이크로 버전으로, 휴대폰, PDA, 셋톱박스, 냉장고, 에어컨 같은 임베디드 가전 기기용 애플리케이션을 개발하는 데 주로 쓰입니다. Java ME는 따로 신경 쓸 필요 없이 이런 것이 있다는 정도만 알면 되고, 지금은 거의 쓰이지 않습니다.

### ⭐️ JVM vs JDK vs JRE

#### JVM

Java 가상 머신(Java Virtual Machine, JVM)은 Java 바이트코드를 실행하는 가상 머신입니다. JVM에는 시스템별(Windows, Linux, macOS) 구현체가 있으며, 같은 바이트코드를 사용하면 어느 JVM이든 같은 결과를 내도록 하는 것이 목적입니다. 바이트코드와 시스템별 JVM 구현이 Java 언어의 “한 번 컴파일하면 어디서나 실행”을 가능하게 하는 핵심입니다.

아래 그림과 같이, 서로 다른 프로그래밍 언어(Java, Groovy, Kotlin, JRuby, Clojure ...)는 각자의 컴파일러로 `.class` 파일로 컴파일되고, 최종적으로 JVM을 통해 여러 플랫폼(Windows, Mac, Linux)에서 실행됩니다.

![Java 가상 머신 위에서 실행되는 프로그래밍 언어](https://oss.javaguide.cn/github/javaguide/java/basis/java-virtual-machine-program-language-os.png)

**JVM은 한 가지만 있는 것이 아닙니다! JVM 규격만 만족하면 어떤 회사, 조직, 개인이든 자신만의 JVM을 개발할 수 있습니다.** 즉, 우리가 평소 접하는 HotSpot VM은 JVM 규격의 구현체 중 하나일 뿐입니다.

평소 가장 많이 쓰는 HotSpot VM 외에도 J9 VM, Zing VM, JRockit VM 등 여러 JVM이 있습니다. 위키백과에 주요 JVM의 비교 표가 있으니 관심 있으면 보세요: [Comparison of Java virtual machines](https://en.wikipedia.org/wiki/Comparison_of_Java_virtual_machines). 또한 [Java SE Specifications](https://docs.oracle.com/javase/specs/index.html)에서 각 JDK 버전에 대응하는 JVM 규격을 찾을 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/JavaSeSpecifications.jpg)

#### JDK와 JRE

JDK(Java Development Kit)는 기능이 완비된 Java 개발 도구 키트로, 개발자가 Java 프로그램을 만들고 컴파일하는 데 사용합니다. JRE(Java Runtime Environment)를 포함하며, 컴파일러 javac와 javadoc(문서 생성기), jdb(디버거), jconsole(모니터링 도구), javap(디컴파일 도구) 등 기타 도구도 포함합니다.

JRE는 컴파일된 Java 프로그램을 실행하는 데 필요한 환경으로, 주로 다음 두 부분으로 구성됩니다.

1. **JVM** : 위에서 언급한 Java 가상 머신입니다.
2. **Java 기본 클래스 라이브러리(Class Library)**：I/O 작업, 네트워크 통신, 자료 구조 등 자주 쓰는 기능과 API를 제공하는 표준 클래스 라이브러리 모음입니다.

간단히 말해 JRE는 Java 프로그램을 실행하는 데 필요한 환경과 클래스 라이브러리만 포함하고, JDK는 JRE뿐 아니라 Java 프로그램을 개발하고 디버깅하는 도구까지 포함합니다.

Java 프로그램을 작성하고 컴파일하거나 JDK에 포함된 개발 도구를 사용하려면 JDK를 설치해야 합니다. 실행 시점에 Java 소스 코드를 컴파일하는 일부 애플리케이션(예: JSP를 Servlet으로 변환)도 JDK가 필요할 수 있습니다. Java 핵심 리플렉션 API는 런타임 클래스 라이브러리에 속하므로, 리플렉션 자체를 사용하는 데 완전한 JDK가 필요한 것은 아닙니다.

아래 그림은 JDK, JRE, JVM의 관계를 명확하게 보여줍니다.

![jdk-include-jre](https://oss.javaguide.cn/github/javaguide/java/basis/jdk-include-jre.png)

그런데 JDK 9부터는 JDK와 JRE의 관계를 구분할 필요가 없어졌고, 그 대신 모듈 시스템(JDK가 94개 모듈로 재구성됨) + [jlink](http://openjdk.java.net/jeps/282) 도구(Java 9와 함께 발표된 새 커맨드라인 도구로, 주어진 애플리케이션에 필요한 모듈만 포함하는 커스텀 Java 런타임 이미지를 생성합니다)가 이를 대신합니다. 또한 JDK 11부터 Oracle은 별도의 JRE 다운로드를 더 이상 제공하지 않습니다.

[Java 9 새 기능 개요](https://javaguide.cn/java/new-features/java9.html)라는 글에서 모듈 시스템을 소개할 때 저는 이렇게 말했습니다.

> 모듈 시스템이 도입된 후 JDK는 94개 모듈로 재구성되었습니다. Java 애플리케이션은 새로 추가된 jlink 도구로, 의존하는 JDK 모듈만 포함하는 커스텀 런타임 이미지를 만들 수 있습니다. 이렇게 하면 Java 런타임 환경의 크기를 크게 줄일 수 있습니다.

즉, 어떤 애플리케이션이든 똑같은 JRE를 쓰는 대신, jlink로 필요에 맞게 더 작은 runtime(런타임)을 만들 수 있다는 뜻입니다.

맞춤형 모듈식 Java 런타임 이미지는 Java 애플리케이션 배포를 단순화하고 메모리를 절약하며 보안성과 유지보수성을 높이는 데 도움이 됩니다. 이는 가상화, 컨테이너화, 마이크로서비스, 클라우드 네이티브 개발 같은 현대 애플리케이션 아키텍처의 요구를 충족하는 데 매우 중요합니다.

### ⭐️ 바이트코드란 무엇인가요? 바이트코드를 사용하면 어떤 장점이 있나요?

Java에서 JVM이 이해할 수 있는 코드를 바이트코드(확장자가 `.class`인 파일)라고 하며, 바이트코드는 특정 프로세서를 대상으로 하지 않고 가상 머신만을 대상으로 합니다. Java 언어는 바이트코드 방식을 통해 전통적인 인터프리터 언어의 낮은 실행 효율 문제를 어느 정도 해결하면서도 인터프리터 언어의 이식성이라는 특징은 유지합니다. 그래서 Java 프로그램은 실행 시 상대적으로 효율적이며(다만 C, C++, Rust, Go 등의 언어와는 여전히 어느 정도 차이가 있습니다), 바이트코드는 특정 기계를 대상으로 하지 않으므로 Java 프로그램은 다시 컴파일하지 않고도 여러 운영 체제의 컴퓨터에서 실행할 수 있습니다.

**Java 프로그램이 소스 코드에서 실행되기까지의 과정은 아래 그림과 같습니다**：

![Java 프로그램이 기계어 코드로 변환되는 과정](https://oss.javaguide.cn/github/javaguide/java/basis/java-code-to-machine-code.png)

특히 주의해야 할 부분은 `.class->기계어 코드` 단계입니다. HotSpot을 예로 들면, JVM은 바이트코드를 로드한 뒤 먼저 인터프리트 방식으로 실행하면서 자주 호출되는 메서드와 코드 블록(즉 핫스팟 코드)을 식별하고, 이후 **JIT(Just in Time Compilation)** 컴파일러가 핫스팟 바이트코드를 기계어 코드로 컴파일합니다. 현재 JVM 프로세스가 이후 이 코드들을 실행할 때는 이미 컴파일된 기계어 코드를 바로 사용할 수 있습니다. 이것이 우리가 흔히 **Java는 컴파일과 인터프리트가 공존하는 언어**라고 말하는 이유입니다. 다만 JVM 규격은 구현체가 반드시 인터프리터나 JIT 컴파일러를 포함해야 한다고 요구하지는 않습니다.

> 🌈 더 읽어볼 글:
>
> - [기본기 | Java 즉시 컴파일러 원리 분석과 실전 - 메이퇀 기술팀(중국어 글)](https://mp.weixin.qq.com/s/7PH8o1tbjLsM4-nOnjbwLw)
> - [정적 컴파일 기반 마이크로서비스 애플리케이션 구축 - 알리바바 미들웨어(중국어 글)](https://mp.weixin.qq.com/s/4haTyXUmh8m-dBQaEzwDJw)

![Java 프로그램이 기계어 코드로 변환되는 과정](https://oss.javaguide.cn/github/javaguide/java/basis/java-code-to-machine-code-with-jit.png)

> HotSpot은 지연 평가(Lazy Evaluation) 방식을 사용합니다. 80/20 법칙에 따라 시스템 자원의 대부분을 소모하는 것은 전체 코드 중 일부(핫스팟 코드)뿐이며, 이것이 바로 JIT가 컴파일해야 할 부분입니다. JVM은 코드가 매번 실행되는 상황에 따라 정보를 수집하고 그에 맞춰 일부 최적화를 수행하므로, 실행 횟수가 많을수록 속도가 더 빨라집니다.

JDK, JRE, JVM, JIT 네 가지의 관계는 아래 그림과 같습니다.

![JDK, JRE, JVM, JIT 네 가지의 관계](https://oss.javaguide.cn/github/javaguide/java/basis/jdk-jre-jvm-jit.png)

아래 그림은 JVM의 대략적인 구조 모델입니다.

![JVM의 대략적인 구조 모델](https://oss.javaguide.cn/github/javaguide/java/basis/jvm-rough-structure-model.png)

### ⭐️ 왜 Java 언어를 “컴파일과 인터프리트가 공존한다”고 하나요?

사실 이 질문은 바이트코드를 설명할 때 이미 언급했지만, 중요하기 때문에 여기서 다시 짚고 넘어가겠습니다.

고급 프로그래밍 언어는 프로그램 실행 방식에 따라 두 가지로 나눌 수 있습니다.

- **컴파일형**：[컴파일 언어](https://zh.wikipedia.org/wiki/%E7%B7%A8%E8%AD%AF%E8%AA%9E%E8%A8%80)는 [컴파일러](https://zh.wikipedia.org/wiki/%E7%B7%A8%E8%AD%AF%E5%99%A8)를 통해 소스 코드를 해당 플랫폼에서 실행 가능한 기계어 코드로 한 번에 번역합니다. 일반적으로 컴파일 언어는 실행 속도가 빠르고 개발 효율은 낮은 편입니다. 대표적인 컴파일형 언어로는 C, C++, Go, Rust 등이 있습니다.
- **인터프리트형**：[인터프리터 언어](https://zh.wikipedia.org/wiki/%E7%9B%B4%E8%AD%AF%E8%AA%9E%E8%A8%80)는 [인터프리터](https://zh.wikipedia.org/wiki/直譯器)를 통해 코드를 한 줄씩 기계어 코드로 해석(interpret)한 뒤 실행합니다. 인터프리터 언어는 개발 효율이 높고 실행 속도는 느린 편입니다. 대표적인 인터프리트형 언어로는 Python, JavaScript, PHP 등이 있습니다.

![컴파일형 언어와 인터프리트형 언어](https://oss.javaguide.cn/github/javaguide/java/basis/compiled-and-interpreted-languages.png)

위키백과의 설명에 따르면:

> 인터프리터 언어의 효율을 개선하기 위해 발전한 [즉시 컴파일](https://zh.wikipedia.org/wiki/即時編譯) 기술은 이 두 종류의 언어 사이의 격차를 좁혔습니다. 이 기술은 컴파일 언어와 인터프리터 언어의 장점을 섞은 것으로, 컴파일 언어처럼 먼저 프로그램 소스 코드를 [바이트코드](https://zh.wikipedia.org/wiki/字节码)로 컴파일합니다. 그리고 실행 시점에 바이트코드를 직접 해석한 뒤 실행합니다. [Java](https://zh.wikipedia.org/wiki/Java)와 [LLVM](https://zh.wikipedia.org/wiki/LLVM)이 이 기술의 대표적인 산물입니다.
>
> 관련 글: [기본기 | Java 즉시 컴파일러 원리 분석과 실전(중국어 글)](https://mp.weixin.qq.com/s/7PH8o1tbjLsM4-nOnjbwLw)

**왜 Java 언어를 “컴파일과 인터프리트가 공존한다”고 할까요?**

흔히 쓰이는 Java 구현체가 컴파일과 인터프리트 기술을 함께 사용하기 때문입니다. Java 소스 코드는 먼저 컴파일러가 바이트코드(`.class` 파일)로 만들고, 바이트코드는 JVM이 인터프리트 방식으로 실행할 수도 있고 런타임에 JIT가 기계어 코드로 컴파일할 수도 있습니다. 바이트코드를 반드시 인터프리터가 실행해야 하는 것은 아니며, 구체적인 실행 전략은 JVM 구현체가 결정합니다.

### AOT의 장점은 무엇인가요? 왜 전부 AOT로 하지 않나요?

JDK 9는 JEP 295를 통해 실험적인 AOT(Ahead of Time Compilation) 도구 `jaotc`를 도입했지만, 이 도구는 JDK 17에서 제거되었습니다. 따라서 JDK 17 이후의 표준 JDK에는 이 내장 AOT 컴파일러가 더 이상 포함되지 않습니다. 아래에서 다루는 내용은 일반적인 의미의 AOT와 GraalVM Native Image 같은 독립 툴체인입니다(Native Image는 GraalVM이 제공하는 AOT 기술이며, 뒤에서 GraalVM을 더 소개합니다). JIT와 달리 AOT는 프로그램을 실행하기 전에 코드를 기계어 코드로 컴파일하므로 런타임 워밍업 비용을 줄이고 시작 속도를 개선할 수 있지만, 구체적인 메모리 사용량, 최대 성능, 적합한 시나리오는 사용하는 AOT 구현과 애플리케이션 부하에 따라 달라집니다.

아래 비교는 흔히 쓰이는 HotSpot JIT와 GraalVM Native Image를 예로 든 것입니다. AOT 도구마다 구현 방식이 완전히 같지는 않으며, 실제 성능은 빌드 옵션, 애플리케이션 부하, 그리고 PGO(Profile-Guided Optimization, 프로그램이 실제로 실행되는 동안 수집한 성능 정보를 최적화에 활용하는 기법) 사용 여부 같은 요소의 영향도 받습니다.

| 비교 항목          | JIT(즉시 컴파일)                                  | AOT(사전 컴파일)                                          |
| ------------------ | ------------------------------------------------- | --------------------------------------------------------- |
| **컴파일 시점**    | 런타임에 코드 실행 상황에 따라 컴파일             | 빌드 단계에서 미리 컴파일                                 |
| **시작과 워밍업**  | 시작 후 보통 인터프리트 실행과 핫스팟 코드 컴파일이 필요 | 보통 시작이 더 빠르고 JIT 워밍업을 기다릴 필요 없음 |
| **장기 실행 성능** | 런타임에 수집한 정보로 핫스팟 코드를 계속 최적화 가능 | 완전한 런타임 정보가 없어 구체적인 성능은 구현과 빌드 설정에 따라 다름 |
| **런타임 메모리**  | 컴파일러, 성능 데이터, 생성된 기계어 코드를 보관해야 함 | Native Image 등의 구현은 보통 런타임 메모리를 더 적게 사용 |
| **실행 의존성**    | JVM과 해당 런타임 필요                            | Native Image는 독립적인 네이티브 실행 파일을 생성 가능    |
| **동적 기능**      | 런타임 로딩, 리플렉션, 바이트코드 생성 지원       | 폐쇄 세계 분석 도구는 보통 메타데이터나 빌드 시점 처리가 필요 |
| **주요 시나리오**  | 오래 실행되며 지속적인 처리량이 중요한 서비스     | CLI, Serverless, 탄력적 확장, 콜드 스타트에 민감한 서비스 |

<img src="https://oss.javaguide.cn/github/javaguide/java/basis/jit-vs-aot.png" alt="JIT vs AOT" style="zoom: 25%;" />

AOT의 장점은 주로 시작 속도와 런타임 메모리 사용량에서 나타나며, 콜드 스타트가 잦거나 인스턴스 생명 주기가 짧거나 빠른 확장이 필요한 애플리케이션에 적합합니다. 반면 JIT는 프로그램이 실행되는 동안 수집한 정보로 핫스팟 코드를 최적화할 수 있어서, 오래 실행되는 서비스에서 이 장점이 더 잘 드러나는 경우가 많습니다. 둘의 처리량과 지연 시간 성능은 컴파일 방식만으로 결론을 내릴 수 없고, 구체적인 툴체인과 실제 부하 테스트를 함께 봐야 합니다.

AOT를 이야기하면 [GraalVM](https://www.graalvm.org/)을 빼놓을 수 없습니다! GraalVM은 고성능 JDK(완전한 JDK 배포판)로, Java와 기타 JVM 언어는 물론 JavaScript, Python 등 비 JVM 언어도 실행할 수 있습니다. GraalVM은 AOT 컴파일뿐 아니라 JIT 컴파일도 제공합니다. 관심 있는 분은 GraalVM 공식 문서를 살펴보세요: <https://www.graalvm.org/latest/docs/>. 공식 문서가 어렵게 느껴진다면 다음과 같은 글을 찾아보셔도 좋습니다.

- [정적 컴파일 기반 마이크로서비스 애플리케이션 구축(중국어 글)](https://mp.weixin.qq.com/s/4haTyXUmh8m-dBQaEzwDJw)
- [Native화를 향해: Spring&Dubbo AOT 기술 예제와 원리 설명(중국어 글)](https://cn.dubbo.apache.org/zh-cn/blog/2023/06/28/%e8%b5%b0%e5%90%91-native-%e5%8c%96springdubbo-aot-%e6%8a%80%e6%9c%af%e7%a4%ba%e4%be%8b%e4%b8%8e%e5%8e%9f%e7%90%86%e8%ae%b2%e8%a7%a3/)

**AOT에 이렇게 장점이 많은데, 왜 전부 이 컴파일 방식을 쓰지 않을까요?**

GraalVM Native Image를 예로 들면, 네이티브 실행 파일을 빌드할 때 폐쇄 세계 분석(closed-world analysis)을 수행합니다. 빌더는 프로그램 진입점에서 출발해 런타임에 접근될 가능성이 있는 클래스, 메서드, 필드를 분석하고, 도달 가능한 코드와 필요한 메타데이터만 최종 산출물에 넣습니다. 프로그램은 여전히 동적 입력을 받고 객체를 생성할 수 있지만, 빌드 단계에서 전혀 알 수 없는 코드는 분석 결과에 자동으로 포함되지 않습니다.

아래 코드의 클래스 이름은 런타임 인자에서 오기 때문에, 빌더는 정적 호출 관계만으로는 어떤 클래스를 유지해야 하는지 판단할 수 없습니다.

```java
String className = args[0];
Class<?> clazz = Class.forName(className);
Object instance = clazz.getDeclaredConstructor().newInstance();
```

리플렉션, 동적 프록시, JNI는 Native Image에서도 여전히 사용할 수 있습니다. 정적 분석으로 추론할 수 없는 동적 접근에 대해서는 보통 [도달 가능성 메타데이터](https://www.graalvm.org/latest/reference-manual/native-image/metadata/)가 필요하며, 런타임에 접근할 수 있는 클래스, 메서드, 필드, 프록시 인터페이스, JNI 요소를 미리 선언해야 합니다. 런타임에 알 수 없는 클래스를 동적으로 로드하거나 새 바이트코드를 생성해 로드하는 것은 해당 코드가 빌드 단계에 존재하지 않으므로 제약이 더 엄격합니다.

Spring은 AOT 처리를 통해 이런 실행 방식에 적응합니다. 빌드 단계에서 애플리케이션 컨텍스트를 분석해 Java 소스 코드, 프록시 바이트코드, 그리고 리플렉션, 리소스, 프록시에 필요한 `RuntimeHints`를 생성합니다. CGLIB는 보통 ASM을 이용해 런타임에 프록시 클래스를 생성하는데, Native Image 환경에서는 이런 작업을 빌드 단계로 앞당겨 완료할 수 있습니다. 프레임워크나 애플리케이션이 그에 맞는 빌드 시점 적응을 제공하면 Spring, CGLIB, ASM도 AOT 애플리케이션의 빌드와 실행에 참여할 수 있습니다. 구체적인 메커니즘은 [Spring AOT 공식 문서](https://docs.spring.io/spring-framework/reference/core/aot.html)를 참고하세요.

AOT는 런타임에 하던 작업과 정보 일부를 빌드 단계로 옮기는 대신 빌드 시간, 메타데이터 관리, 호환성 적응 비용을 늘립니다. 런타임 동적 로딩, Java Agent, 대량의 동적 바이트코드 생성에 의존하는 애플리케이션이라면 JIT 모드가 보통 더 편하고, 콜드 스타트와 메모리 사용량에 민감한 애플리케이션이라면 AOT가 더 매력적입니다.

### Oracle JDK vs OpenJDK

이 질문을 보기 전까지는 많은 분이 저처럼 OpenJDK를 접하거나 사용해 본 적이 없을 수 있습니다. 그렇다면 Oracle JDK와 OpenJDK 사이에 큰 차이가 있을까요? 제가 수집한 자료를 바탕으로, 많은 사람이 간과하는 이 문제에 답해 보겠습니다.

우선, 2006년에 SUN이 Java를 오픈 소스로 공개하면서 OpenJDK가 생겼습니다. 2009년 Oracle이 Sun을 인수했고, OpenJDK를 기반으로 Oracle JDK를 만들었습니다. Oracle JDK는 오픈 소스가 아니며, 초기 몇몇 버전(Java 8 ~ Java 11)에는 OpenJDK에 없는 고유 기능과 도구가 추가되어 있었습니다.

다음으로, Java 7의 경우 OpenJDK와 Oracle JDK는 매우 비슷했습니다. Oracle JDK는 OpenJDK 7을 기반으로 빌드되었고 작은 기능 몇 가지만 추가되었으며, Oracle 엔지니어가 유지보수에 참여했습니다.

아래 글은 Oracle 공식이 2012년에 발표한 블로그에서 발췌한 것입니다.

> 질문: OpenJDK 저장소의 소스 코드와 Oracle JDK를 빌드하는 데 사용된 코드 사이에는 어떤 차이가 있나요?
>
> 답변: 매우 가깝습니다. Oracle JDK 릴리스 빌드 과정은 OpenJDK 7을 기반으로 하며, Oracle의 Java 플러그인과 Java WebStart 구현을 포함한 배포 코드, 그래픽 래스터라이저 같은 일부 비공개 소스 서드파티 컴포넌트, Rhino 같은 일부 오픈 소스 서드파티 컴포넌트, 추가 문서나 서드파티 폰트 같은 잡다한 것들만 더해졌습니다. 앞으로는 상용 기능으로 간주하는 부분을 제외하고 Oracle JDK의 모든 부분을 오픈 소스로 만드는 것이 우리의 목표입니다.

마지막으로 Oracle JDK와 OpenJDK의 차이를 간단히 정리하겠습니다.

1. **오픈 소스 여부**：OpenJDK는 참조 모델이며 완전한 오픈 소스인 반면, Oracle JDK는 OpenJDK를 기반으로 구현되었고 완전한 오픈 소스는 아닙니다(개인 의견: 다들 아시다시피 JDK는 원래 SUN이 개발했고, 나중에 SUN이 Oracle에 팔렸습니다. Oracle은 Oracle 데이터베이스로 유명한데 Oracle 데이터베이스는 비공개 소스입니다. 이때 Oracle은 완전한 오픈 소스를 원하지 않았지만, 원래 SUN이 JDK를 오픈 소스로 공개해 둔 상태에서 Oracle이 인수한 뒤 이를 비공개로 돌리면 많은 Java 개발자의 불만을 사고 Java에 대한 신뢰를 잃게 만들 테니, 그러면 Oracle이 인수하고도 Java를 망쳐 버린 셈이 되지 않겠습니까! 그래서 Oracle은 꼼수를 하나 생각해 냈습니다. 핵심 코드 일부를 오픈 소스로 공개해서 여러분이 가지고 놀게 하되, 여러분이 만드는 JDK와 구분하기 위해 여러분은 OpenJDK, 저는 Oracle JDK라고 부르자, 저는 제 걸 릴리스하고 여러분은 계속 놀아라, 여러분이 재미있는 걸 만들어 내면 나중에 Oracle JDK를 릴리스할 때 가져다 쓰겠다, 일거양득이다! 라고요.) OpenJDK 오픈 소스 프로젝트: [https://github.com/openjdk/jdk](https://github.com/openjdk/jdk).
2. **무료 여부**：Oracle JDK의 라이선스는 구체적인 버전과 업데이트 버전에 따라 다릅니다. Oracle JDK 21 이후의 특정 업데이트는 NFTC 유효 기간 동안 상업적 프로덕션 사용을 포함한 무료 사용을 허용합니다. 예를 들어 Oracle은 JDK 21 업데이트에 2026년 9월까지, JDK 25 업데이트에 2028년 9월까지 NFTC를 적용할 계획입니다. 무료 기간이 끝나면 바뀌는 것은 이후 업데이트의 라이선스이며, 이미 다운로드한 버전은 다운로드 당시의 라이선스로 계속 사용합니다. Oracle의 OpenJDK 빌드는 GPLv2 + Classpath Exception을 사용합니다.
3. **기능성**：Oracle JDK는 OpenJDK를 기반으로 Java Flight Recorder(JFR, 모니터링 도구), Java Mission Control(JMC, 모니터링 도구) 같은 고유 기능과 도구를 추가했습니다. 다만 Java 11 이후에는 OracleJDK와 OpenJDK의 기능이 거의 같고, 이전에 OracleJDK에 있던 비공개 컴포넌트 대부분도 오픈 소스 조직에 기부되었습니다.
4. **장기 지원**：OpenJDK 프로젝트 자체는 상용 LTS 서비스를 약속하지 않습니다. Oracle과 여러 OpenJDK 배포판 벤더가 특정 버전에 대해 장기 지원을 제공합니다. Java 8, 11, 17, 21, 25가 Oracle LTS 버전이며, Oracle은 앞으로 2년마다 LTS 버전을 릴리스할 계획입니다.
5. **라이선스**：Oracle JDK의 라이선스는 버전과 업데이트 버전에 따라 다르며 NFTC 또는 OTN일 수 있습니다. BCL은 2019년 4월 16일 이전에 릴리스된 버전에만 사용됩니다. Oracle OpenJDK는 GPLv2 + Classpath Exception을 사용합니다.

> Oracle JDK가 이렇게 좋은데 왜 OpenJDK도 있어야 할까요?
>
> 답변:
>
> 1. OpenJDK는 오픈 소스이므로 자신의 필요에 따라 수정하고 최적화할 수 있습니다. 예를 들어 Alibaba는 OpenJDK를 기반으로 Dragonwell8을 개발했습니다: [https://github.com/alibaba/dragonwell8](https://github.com/alibaba/dragonwell8)
> 2. OpenJDK는 상업적으로 무료입니다(이것이 yum 패키지 관리자로 기본 설치되는 JDK가 Oracle JDK가 아니라 OpenJDK인 이유이기도 합니다). Oracle JDK도 상업적으로 무료인 경우가 있지만(예: JDK 8) 모든 버전이 무료는 아닙니다.
> 3. OpenJDK와 Oracle JDK의 기능 버전은 모두 6개월 릴리스 주기를 따릅니다. 각 배포판의 업데이트와 지원 주기는 다를 수 있습니다.
>
> 이러한 이유들로 OpenJDK는 존재할 필요가 있습니다!

![oracle jdk release cadence](https://oss.javaguide.cn/github/javaguide/java/basis/oracle-jdk-release-cadence.jpg)

**Oracle JDK와 OpenJDK 중 무엇을 선택해야 할까요?**

OpenJDK 또는 OpenJDK 기반 배포판, 예를 들어 AWS의 Amazon Corretto나 알리바바의 Alibaba Dragonwell을 선택하시길 권합니다.

🌈 덧붙여 말씀드리면:

- BCL 라이선스(Oracle Binary Code License Agreement)：JDK를 사용할 수 있고(상업적 사용 지원) 수정은 할 수 없습니다.
- OTN 라이선스(Oracle Technology Network License Agreement)：11 이후에 새로 릴리스된 JDK는 모두 이 라이선스를 사용하며, 개인적으로 사용하는 것은 괜찮지만 상업적으로 사용하려면 비용을 내야 합니다.

### Java와 C++의 차이점은?

C++을 배운 적이 없는 분이 많다는 건 알지만, 면접관은 Java와 C++을 비교하기를 좋아합니다! 어쩔 수 없습니다!!! C++을 배우지 않았더라도 외워 두세요.

Java와 C++ 모두 객체 지향 언어이고 캡슐화, 상속, 다형성을 지원하지만, 서로 다른 점도 꽤 많습니다.

- Java는 메모리에 직접 접근하는 포인터를 제공하지 않아 프로그램 메모리가 더 안전합니다
- Java의 클래스는 단일 상속이고 C++은 다중 상속을 지원합니다. Java 클래스는 다중 상속이 불가능하지만 인터페이스는 다중 상속이 가능합니다.
- Java에는 자동 메모리 관리 가비지 컬렉션 메커니즘(GC)이 있어서 프로그래머가 쓸모없는 메모리를 직접 해제할 필요가 없습니다.
- C++은 메서드 오버로딩과 연산자 오버로딩을 모두 지원하지만 Java는 메서드 오버로딩만 지원합니다(연산자 오버로딩은 복잡성을 높이므로 Java의 초기 설계 사상에 맞지 않습니다).
- ……

## 기본 문법

### 주석에는 어떤 형태가 있나요?

Java의 주석은 세 가지입니다.

1. **한 줄 주석**：보통 메서드 안의 특정 한 줄 코드의 역할을 설명하는 데 사용합니다.

2. **여러 줄 주석**：보통 한 덩어리 코드의 역할을 설명하는 데 사용합니다.

3. **문서 주석**：보통 Java 개발 문서를 생성하는 데 사용합니다.

한 줄 주석과 문서 주석이 더 많이 쓰이고, 여러 줄 주석은 실제 개발에서 상대적으로 적게 쓰입니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/image-20220714112336911.png)

코드를 작성할 때 코드양이 적으면 본인이나 팀의 다른 구성원이 코드를 쉽게 이해할 수 있지만, 프로젝트 구조가 복잡해지면 주석이 필요해집니다. 주석은 실행되지 않으며(컴파일러는 코드를 컴파일하기 전에 코드 안의 모든 주석을 지우고, 바이트코드에는 주석이 남지 않습니다), 프로그래머가 자신을 위해 적어 두는 것입니다. 주석은 코드의 설명서이며, 코드를 읽는 사람이 코드 간의 논리 관계를 빠르게 파악하도록 도와줍니다. 따라서 프로그램을 작성할 때 틈틈이 주석을 다는 것은 아주 좋은 습관입니다.

《Clean Code》라는 책은 다음과 같이 분명하게 말합니다.

> **코드의 주석은 자세할수록 좋은 것이 아닙니다. 사실 좋은 코드는 그 자체가 주석이며, 불필요한 주석을 줄이도록 코드를 최대한 규범에 맞게 다듬어야 합니다.**
>
> **프로그래밍 언어의 표현력이 충분하다면 주석이 필요 없으며, 가능한 한 코드로 설명해야 합니다.**
>
> 예를 들어:
>
> 아래의 복잡한 주석을 없애고, 주석이 말하는 것과 같은 일을 하는 함수를 만들기만 하면 됩니다
>
> ```java
> // check to see if the employee is eligible for full benefits
> if ((employee.flags & HOURLY_FLAG) && (employee.age > 65))
> ```
>
> 다음과 같이 바꿔야 합니다
>
> ```java
> if (employee.isEligibleForFullBenefits())
> ```

### 식별자와 키워드의 차이는 무엇인가요?

프로그램을 작성할 때는 프로그램, 클래스, 변수, 메서드 등에 많은 이름을 붙여야 하는데, 여기서 **식별자**가 생겼습니다. 간단히 말해 **식별자는 하나의 이름**입니다.

일부 식별자는 Java 언어가 이미 특별한 의미를 부여해 두어 특정한 곳에서만 쓸 수 있는데, 이런 특별한 식별자가 **키워드**입니다. 간단히 말해 **키워드는 특별한 의미가 부여된 식별자**입니다. 예를 들어 일상생활에서 가게를 열려면 가게에 이름을 붙여야 하는데, 이 “이름”이 식별자입니다. 하지만 가게 이름을 “경찰서”라고 지을 수는 없습니다. “경찰서”라는 이름에는 이미 특별한 의미가 부여되어 있기 때문이고, “경찰서”가 바로 일상생활에서의 키워드입니다.

### Java 언어의 키워드에는 어떤 것이 있나요?

| 분류                         | 키워드   |            |          |              |            |           |        |
| :--------------------------- | -------- | ---------- | -------- | ------------ | ---------- | --------- | ------ |
| 접근 제어                    | private  | protected  | public   |              |            |           |        |
| 클래스, 메서드, 변수 수정자  | abstract | class      | extends  | final        | implements | interface | native |
|                              | new      | static     | strictfp | synchronized | transient  | volatile  | enum   |
| 프로그램 제어                | break    | continue   | return   | do           | while      | if        | else   |
|                              | for      | instanceof | switch   | case         | default    | assert    |        |
| 오류 처리                    | try      | catch      | throw    | throws       | finally    |           |        |
| 패키지 관련                  | import   | package    |          |              |            |           |        |
| 기본 타입                    | boolean  | byte       | char     | double       | float      | int       | long   |
|                              | short    |            |          |              |            |           |        |
| 변수 참조                    | super    | this       | void     |              |            |           |        |
| 예약어                       | goto     | const      |          |              |            |           |        |

> Tips：모든 키워드는 소문자이며, IDE에서 특별한 색으로 표시됩니다.
>
> `default` 키워드는 매우 특별해서 프로그램 제어에도, 클래스·메서드·변수 수정자에도, 접근 제어에도 속합니다.
>
> - 프로그램 제어에서는 `switch`에서 어떤 경우와도 일치하지 않을 때 `default`로 기본 매칭 경우를 작성할 수 있습니다.
> - 클래스, 메서드, 변수 수정자에서는 JDK8부터 기본 메서드가 도입되어 `default` 키워드로 메서드의 기본 구현을 정의할 수 있습니다.
> - 접근 제어에서는 메서드 앞에 아무 수정자도 없으면 기본적으로 `default`라는 수정자가 있는 것으로 보지만, 이 수정자를 직접 붙이면 오류가 발생합니다.

⚠️ 주의: `true`, `false`, `null`은 키워드처럼 보이지만 실제로는 리터럴 값이며, 식별자로도 사용할 수 없습니다.

공식 문서: [https://docs.oracle.com/javase/tutorial/java/nutsandbolts/\_keywords.html](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/_keywords.html)

### ⭐️ 증감 연산자

코드를 작성하다 보면 어떤 정수 타입 변수를 1 증가시키거나 1 감소시켜야 하는 경우가 흔합니다. Java는 이런 작업을 단순화하기 위해 증가 연산자(`++`)와 감소 연산자(`--`)를 제공합니다.

`++`와 `--` 연산자는 변수 앞에도, 뒤에도 놓을 수 있습니다.

- **전위 형태**(예: `++a` 또는 `--a`)：변수의 값을 먼저 증가/감소시킨 다음 그 변수를 사용합니다. 예를 들어 `b = ++a`는 먼저 `a`를 1 증가시키고, 증가된 값을 `b`에 대입합니다.
- **후위 형태**(예: `a++` 또는 `a--`)：변수의 현재 값을 먼저 사용한 다음 변수의 값을 증가/감소시킵니다. 예를 들어 `b = a++`는 먼저 `a`의 현재 값을 `b`에 대입하고, 그런 다음 `a`를 1 증가시킵니다.

외우기 쉽도록 다음 요령을 쓸 수 있습니다: **기호가 앞에 있으면 먼저 증가/감소, 기호가 뒤에 있으면 나중에 증가/감소**.

```mermaid
flowchart LR
    %% 전역 스타일 정의
    classDef step fill:#4CA497,color:#fff,rx:10,ry:10
    classDef example fill:#E99151,color:#fff,rx:10,ry:10

    subgraph Prefix["전위 형태 ++a / --a"]
        direction TB
        style Prefix fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        P1["1단계：변수 증가/감소"]:::step --> P2["2단계：새 값으로 연산에 참여"]:::step
        P3["예시：b = ++a<br먼저 a=a+1，그다음 b=a"]:::example
    end

    subgraph Suffix["후위 형태 a++ / a--"]
        direction TB
        style Suffix fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        S1["1단계：현재 값으로 연산에 참여"]:::step --> S2["2단계：변수 증가/감소"]:::step
        S3["예시：b = a++<br먼저 b=a，그다음 a=a+1"]:::example
    end

    linkStyle default stroke-width:1.5px,opacity:0.8
```

이제 증감 연산자를 묻는 빈출 필기 시험 문제를 하나 보겠습니다. 아래 코드를 실행한 후 `a`, `b`, `c`, `d`, `e`의 값은 얼마일까요?

```java
int a = 9;
int b = a++;
int c = ++a;
int d = c--;
int e = --d;
```

정답: `a = 11`, `b = 9`, `c = 10`, `d = 10`, `e = 10`.

### ⭐️ 시프트 연산자

시프트 연산자는 가장 기본적인 연산자 중 하나로, 거의 모든 프로그래밍 언어에 이 연산자가 있습니다. 시프트 연산에서는 대상 데이터를 이진수로 간주하고, 이를 왼쪽 또는 오른쪽으로 몇 비트 이동시킵니다.

시프트 연산자는 각종 프레임워크와 JDK 자체 소스 코드에서도 꽤 널리 쓰입니다. `HashMap`(JDK1.8)의 `hash` 메서드 소스 코드에도 시프트 연산자가 쓰입니다.

```java
static final int hash(Object key) {
    int h;
    // key.hashCode()：해시 값, 즉 hashcode를 반환
    // ^：비트 XOR
    // >>>:부호 없는 오른쪽 시프트, 부호 비트를 무시하고 빈 자리는 모두 0으로 채움
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
  }

```

**시프트 연산자를 사용하는 주된 이유**:

1. **효율성**：시프트 연산자는 프로세서의 시프트 명령에 직접 대응합니다. 현대 프로세서에는 이런 시프트 연산을 수행하는 전용 하드웨어 명령이 있고, 이 명령은 보통 한 클록 사이클 안에 완료됩니다. 반면 곱셈이나 나눗셈 같은 산술 연산은 하드웨어 수준에서 더 많은 클록 사이클이 필요합니다.
2. **메모리 절약**：시프트 연산을 통해 정수 하나(예: `int` 또는 `long`)에 여러 개의 boolean 값이나 플래그 비트를 저장할 수 있어 메모리를 절약할 수 있습니다.

시프트 연산자는 2의 거듭제곱을 빠르게 곱하거나 나눌 때 가장 흔히 쓰입니다. 그 밖에도 다음과 같은 분야에서 중요한 역할을 합니다.

- **비트 필드 관리**：예를 들어 여러 boolean 값을 저장하고 조작하는 경우.
- **해시 알고리즘과 암호화/복호화**：시프트와 AND, OR 등의 연산으로 데이터를 뒤섞습니다.
- **데이터 압축**：예를 들어 허프만 부호화는 시프트 연산자로 이진 데이터를 빠르게 처리하고 조작하여 간결한 압축 형식을 생성합니다.
- **데이터 검증**：예를 들어 CRC(순환 중복 검사)는 시프트와 다항식 나눗셈으로 데이터 무결성을 생성하고 검증합니다.
- **메모리 정렬**：시프트 연산으로 데이터의 정렬 주소를 쉽게 계산하고 조정할 수 있습니다.

가장 기본적인 시프트 연산자 지식은 익혀 둘 필요가 있습니다. 코드에서 사용하는 데 도움이 될 뿐 아니라, 소스 코드에서 시프트 연산자가 나오는 부분을 이해하는 데도 도움이 됩니다.

```mermaid
flowchart TB
    %% 전역 스타일 정의, 통일된 스타일 유지
    classDef left fill:#4CA497,color:#fff,rx:10,ry:10
    classDef right fill:#00838F,color:#fff,rx:10,ry:10
    classDef uright fill:#E99151,color:#fff,rx:10,ry:10

    subgraph ShiftOps["Java의 세 가지 시프트 연산자"]
        direction TB
        style ShiftOps fill:#F0F2F5,stroke:#E0E6ED,stroke-width:1.5px

        subgraph Left["왼쪽 시프트 <<"]
            style Left fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            L1["동작：왼쪽으로 n 비트 이동"]:::left
            L2["규칙：상위 비트 버림, 하위 비트는 0으로 채움"]:::left
            L3["효과：× 2^n 과 같음"]:::left
            L4["예시：8 << 2 = 32"]:::left
        end

        subgraph Right["부호 있는 오른쪽 시프트 >>"]
            style Right fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            R1["동작：오른쪽으로 n 비트 이동"]:::right
            R2["규칙：하위 비트 버림, 상위 비트는 부호 비트로 채움"]:::right
            R3["효과：÷ 2^n 과 같음"]:::right
            R4["예시：-8 >> 2 = -2"]:::right
        end

        subgraph URight["부호 없는 오른쪽 시프트 >>>"]
            style URight fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
            U1["동작：오른쪽으로 n 비트 이동"]:::uright
            U2["규칙：하위 비트 버림, 상위 비트는 0으로 채움"]:::uright
            U3["효과：논리 오른쪽 시프트"]:::uright
            U4["예시：-8 >>> 2 = 1073741822"]:::uright
        end
    end

    linkStyle default stroke-width:1.5px,opacity:0.8
```

Java에는 세 가지 시프트 연산자가 있습니다.

- `<<` :왼쪽 시프트 연산자로, 왼쪽으로 몇 비트 이동하며 상위 비트는 버리고 하위 비트는 0으로 채웁니다. `x << n`은 (오버플로가 없다면) x에 2의 n제곱을 곱한 것과 같습니다.
- `>>` :부호 있는 오른쪽 시프트로, 오른쪽으로 몇 비트 이동하며 상위 비트는 부호 비트로 채우고 하위 비트는 버립니다. 양수는 상위 비트를 0으로, 음수는 1로 채웁니다. `x >> n`은 x를 2의 n제곱으로 나눈 것과 같습니다.
- `>>>` :부호 없는 오른쪽 시프트로, 부호 비트를 무시하고 빈 자리를 모두 0으로 채웁니다.

시프트 연산은 본질적으로 왼쪽 시프트와 오른쪽 시프트로 나눌 수 있지만, 실제 응용에서 오른쪽 시프트는 부호 비트를 어떻게 처리하는지 고려해야 합니다.

`double`, `float`는 이진수 표현이 특수하기 때문에 시프트 연산을 할 수 없습니다.

시프트 연산자가 실제로 지원하는 타입은 `int`와 `long`뿐이며, 컴파일러는 `short`, `byte`, `char` 타입을 시프트하기 전에 먼저 `int` 타입으로 변환한 뒤 연산합니다.

**시프트하는 비트 수가 값이 차지하는 비트 수를 넘으면 어떻게 되나요?**

int 타입을 32비트 이상 왼쪽/오른쪽 시프트하면 먼저 나머지(%)를 구한 뒤 왼쪽/오른쪽 시프트 연산을 수행합니다. 즉 32비트 왼쪽/오른쪽 시프트는 시프트하지 않는 것과 같고(32%32=0), 42비트 왼쪽/오른쪽 시프트는 10비트 왼쪽/오른쪽 시프트와 같습니다(42%32=10). long 타입을 왼쪽/오른쪽 시프트할 때는 long에 해당하는 이진수가 64비트이므로 나머지 연산의 기준이 64가 됩니다.

다시 말해 `x<<42`는 `x<<10`과 같고, `x>>42`는 `x>>10`과 같고, `x >>>42`는 `x >>> 10`과 같습니다.

**왼쪽 시프트 연산자 코드 예시**:

```java
int i = -1;
System.out.println("초기 데이터：" + i);
System.out.println("초기 데이터에 대응하는 이진 문자열：" + Integer.toBinaryString(i));
i <<= 10;
System.out.println("10비트 왼쪽 시프트 후의 데이터 " + i);
System.out.println("10비트 왼쪽 시프트 후의 데이터에 대응하는 이진 문자열 " + Integer.toBinaryString(i));
```

출력:

```plain
초기 데이터：-1
초기 데이터에 대응하는 이진 문자열：11111111111111111111111111111111
10비트 왼쪽 시프트 후의 데이터 -1024
10비트 왼쪽 시프트 후의 데이터에 대응하는 이진 문자열 11111111111111111111110000000000
```

왼쪽 시프트 비트 수가 32 이상이면 먼저 나머지(%)를 구한 뒤 왼쪽 시프트를 수행하므로, 아래 코드의 42비트 왼쪽 시프트는 10비트 왼쪽 시프트(42%32=10)와 같고 출력 결과도 앞의 코드와 같습니다.

```java
int i = -1;
System.out.println("초기 데이터：" + i);
System.out.println("초기 데이터에 대응하는 이진 문자열：" + Integer.toBinaryString(i));
i <<= 42;
System.out.println("10비트 왼쪽 시프트 후의 데이터 " + i);
System.out.println("10비트 왼쪽 시프트 후의 데이터에 대응하는 이진 문자열 " + Integer.toBinaryString(i));
```

오른쪽 시프트 연산자도 사용법이 비슷하므로 지면 관계상 여기서는 시연하지 않겠습니다.

### continue, break, return의 차이는 무엇인가요?

반복문에서는 반복 조건이 만족되지 않거나 반복 횟수가 요구에 도달하면 반복이 정상적으로 끝납니다. 하지만 때로는 반복 도중 어떤 조건이 발생했을 때 반복을 일찍 끝내야 할 수 있는데, 이때 아래 키워드들이 필요합니다.

1. `continue`：현재 이번 반복만 건너뛰고 다음 반복을 계속합니다.
2. `break`：반복문 전체를 빠져나와 반복문 다음의 문장을 계속 실행합니다.

`return`은 해당 메서드를 빠져나가 그 메서드의 실행을 끝냅니다. return에는 보통 두 가지 용법이 있습니다.

1. `return;`：return만 사용해 메서드 실행을 끝내며, 반환 값이 없는 메서드에 사용합니다
2. `return value;`：특정 값을 return하며, 반환 값이 있는 메서드에 사용합니다

```mermaid
flowchart TB
    subgraph Method["메서드 본문"]
        direction TB
        style Method fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
        Start["메서드 시작"] --> Loop

        subgraph Loop["반복문 for/while"]
            direction TB
            style Loop fill:#F0F2F5,stroke:#E0E6ED,stroke-width:1.5px
            L1["반복 조건 판단"] -->|"만족"| L2["반복문 본문 실행"]
            L2 --> L3{{"키워드를 만났는가？"}}
            L3 -->|"continue"| Continue["이번 반복 건너뛰고<br/>다음 반복 계속"]
            L3 -->|"break"| Break["반복문 전체 탈출"]
            L3 -->|"없음"| L1
            Continue --> L1
        end

        Break --> AfterLoop["반복문 이후의 코드"]
        L1 -->|"불만족"| AfterLoop
        AfterLoop --> L4{{"return을 만났는가？"}}
        L4 -->|"예"| Return["메서드 전체 종료"]
        L4 -->|"아니오"| End["메서드 정상 종료"]
    end

    classDef start fill:#E99151,color:#fff,rx:10,ry:10
    classDef loop fill:#4CA497,color:#fff,rx:10,ry:10
    classDef decision fill:#00838F,color:#fff,rx:10,ry:10
    classDef alert fill:#C44545,color:#fff,rx:10,ry:10

    class Start,End start
    class L1,L2,AfterLoop loop
    class L3,L4 decision
    class Continue,Break,Return alert

    linkStyle default stroke-width:1.5px,opacity:0.8
```

생각해 보세요: 아래 문장들의 실행 결과는 무엇일까요?

```java
public static void main(String[] args) {
    boolean flag = false;
    for (int i = 0; i <= 3; i++) {
        if (i == 0) {
            System.out.println("0");
        } else if (i == 1) {
            System.out.println("1");
            continue;
        } else if (i == 2) {
            System.out.println("2");
            flag = true;
        } else if (i == 3) {
            System.out.println("3");
            break;
        } else if (i == 4) {
            System.out.println("4");
        }
        System.out.println("xixi");
    }
    if (flag) {
        System.out.println("haha");
        return;
    }
    System.out.println("heihei");
}
```

실행 결과:

```plain
0
xixi
1
2
xixi
3
haha
```

## ⭐️ 기본 데이터 타입

### Java의 기본 데이터 타입에는 어떤 것이 있는지 아시나요?

Java에는 8가지 기본 데이터 타입이 있으며, 다음과 같습니다.

- 6가지 숫자 타입:
  - 4가지 정수형: `byte`, `short`, `int`, `long`
  - 2가지 부동 소수점형: `float`, `double`
- 1가지 문자 타입: `char`
- 1가지 불리언 타입: `boolean`.

```mermaid
flowchart TB
    Root["Java 8가지 기본 데이터 타입"] --> Numeric["숫자 타입(6가지)"]
    Root --> Char["문자 타입"]
    Root --> Bool["불리언 타입"]

    Numeric --> IntType["정수형(4가지)"]
    Numeric --> FloatType["부동 소수점형(2가지)"]

    IntType --> byte["byte<br/>8비트"]
    IntType --> short["short<br/>16비트"]
    IntType --> int["int<br/>32비트"]
    IntType --> long["long<br/>64비트"]

    FloatType --> float["float<br/>32비트"]
    FloatType --> double["double<br/>64비트"]

    Char --> char["char<br/>16비트"]
    Bool --> boolean["boolean<br/>저장 크기 규정 없음"]

    classDef root fill:#E99151,color:#fff,rx:10,ry:10
    classDef category fill:#00838F,color:#fff,rx:10,ry:10
    classDef type fill:#4CA497,color:#fff,rx:10,ry:10

    class Root root
    class Numeric,Char,Bool,IntType,FloatType category
    class byte,short,int,long,float,double,char,boolean type

    linkStyle default stroke-width:1.5px,opacity:0.8
```

이 8가지 기본 데이터 타입의 기본값과 차지하는 공간의 크기는 다음과 같습니다.

| 기본 타입 | 비트 수 | 바이트 | 기본값   | 값의 범위                                                                                      |
| :-------- | :------ | :----- | :------- | ---------------------------------------------------------------------------------------------- |
| `byte`    | 8       | 1      | 0        | -128 ~ 127                                                                                     |
| `short`   | 16      | 2      | 0        | -32768（-2^15） ~ 32767（2^15 - 1）                                                            |
| `int`     | 32      | 4      | 0        | -2147483648 ~ 2147483647                                                                       |
| `long`    | 64      | 8      | 0L       | -9223372036854775808（-2^63） ~ 9223372036854775807（2^63 -1）                                 |
| `char`    | 16      | 2      | '\u0000' | 0 ~ 65535（2^16 - 1）                                                                          |
| `float`   | 32      | 4      | 0f       | 약 -3.4028235E38 ~ 3.4028235E38, 최소 양의 0이 아닌 값은 약 1.4E-45, ±0, ±∞, NaN도 포함         |
| `double`  | 64      | 8      | 0d       | 약 -1.7976931348623157E308 ~ 1.7976931348623157E308, 최소 양의 0이 아닌 값은 약 4.9E-324, ±0, ±∞, NaN도 포함 |
| `boolean` | 규정 없음 | 규정 없음 | false  | true, false                                                                                    |

보다시피 `byte`, `short`, `int`, `long`이 나타낼 수 있는 최대 양수는 모두 1을 뺀 값입니다. 왜 그럴까요? 2의 보수 표현에서는 최상위 비트가 부호를 나타내고(0은 양수, 1은 음수), 나머지 비트가 수치 부분을 나타내기 때문입니다. 따라서 가장 큰 양수를 표현하려면 최상위 비트를 제외한 모든 비트를 1로 설정해야 합니다. 여기에 1을 더하면 오버플로가 발생해 음수가 됩니다.

`boolean`에 대해서는 공식 문서가 명확하게 정의하지 않았으며, JVM 벤더의 구체적인 구현에 달려 있습니다. 논리적으로는 1비트를 차지한다고 이해할 수 있지만, 실제로는 컴퓨터의 효율적인 저장 요소를 고려합니다.

또한 Java의 각 기본 타입이 차지하는 저장 공간의 크기는 다른 대부분의 언어처럼 머신 하드웨어 아키텍처에 따라 달라지지 않습니다. 이렇게 저장 공간 크기가 변하지 않는다는 점은 Java 프로그램이 다른 대부분의 언어로 작성한 프로그램보다 이식성이 높은 이유 중 하나입니다(《Java 프로그래밍 사상》(중국어 도서) 2.2절에서 언급합니다).

**주의:**

1. 정수 리터럴은 기본적으로 `int`로 해석됩니다. `int` 범위를 벗어나거나 명시적으로 `long` 리터럴로 쓰고 싶다면 숫자 뒤에 **L**을 붙여야 합니다. 대입 변환으로 표현할 수 있는 `int` 리터럴은 `long`에 바로 대입할 수 있습니다. 예: `long n = 1;`.
2. 소수점이나 지수가 있는 부동 소수점 리터럴은 기본적으로 `double`이며, `float`에 대입할 때는 보통 **f 또는 F**를 붙여야 합니다. 정수 리터럴은 변환 가능한 경우 `float`에 바로 대입할 수 있습니다. 예: `float n = 1;`.
3. `char a = 'h'`char :작은따옴표, `String a = "hello"` :큰따옴표.

이 8가지 기본 타입에는 각각 대응하는 래퍼 클래스가 있으며 `Byte`, `Short`, `Integer`, `Long`, `Float`, `Double`, `Character`, `Boolean`입니다.

### 기본 타입과 래퍼 타입의 차이는?

- **용도**：상수와 지역 변수를 정의하는 경우를 제외하면, 메서드 매개변수나 객체 속성처럼 다른 곳에서는 기본 타입으로 변수를 정의하는 일이 드뭅니다. 또한 래퍼 타입은 제네릭에 사용할 수 있지만 기본 타입은 불가능합니다.
- **저장 방식**：기본 데이터 타입의 지역 변수는 현재 스택 프레임의 지역 변수 테이블에 저장되고, 기본 데이터 타입의 인스턴스 필드는 객체 상태의 일부입니다. 래퍼 타입은 객체 타입이며 그 인스턴스는 보통 힙에 할당되지만, JIT가 탈출 분석(escape analysis)과 스칼라 치환(scalar replacement)을 통해 실제 할당을 없앨 수도 있습니다.
- **차지하는 공간**：래퍼 타입(객체 타입)에 비해 기본 데이터 타입이 차지하는 공간은 대체로 매우 작습니다.
- **기본값**：멤버 변수의 래퍼 타입은 값을 대입하지 않으면 `null`이지만, 기본 타입에는 `null`이 아닌 기본값이 있습니다.
- **비교 방식**：기본 데이터 타입에서 `==`는 값을 비교합니다. 래퍼 데이터 타입에서 `==`는 두 참조가 같은 객체를 가리키는지(또는 둘 다 `null`인지)를 비교합니다. 래퍼 객체가 나타내는 수치를 비교할 때는 보통 `equals()` 또는 해당하는 `compare()`/`compareTo()` 메서드를 사용합니다.

**왜 객체 인스턴스가 보통 힙에 존재한다고 하나요?** JVM 규격은 힙을 클래스 인스턴스와 배열이 할당되는 런타임 데이터 영역으로 정의합니다. 다만 JIT는 탈출 분석과 스칼라 치환을 통해 일부 객체의 실제 할당을 없앨 수 있으며, 이는 완전한 객체를 반드시 스택에 할당한다는 뜻과는 다릅니다.

⚠️ 주의: **기본 데이터 타입이 스택에 저장된다는 것은 흔한 오해입니다!** 기본 데이터 타입의 저장 위치는 변수의 종류에 따라 다릅니다. 지역 변수는 스택 프레임의 지역 변수 테이블에 저장되고, 인스턴스 필드는 힙에 있는 객체의 일부입니다. 정적 필드는 클래스에 속하며 구체적인 저장 방식은 JVM 구현이 결정하므로, 메서드 영역이나 메타스페이스에 있다고 뭉뚱그려 말해서는 안 됩니다.

```java
public class Test {
    // 멤버 변수, 힙에 저장됨
    int a = 10;
    // 정적 필드의 저장 방식은 JVM 구현 세부 사항입니다. JDK 8 이후의 HotSpot에서는 Java 힙에 위치합니다.
    // 변수는 클래스에 속하며 객체에 속하지 않습니다.
    static int b = 20;

    public void method() {
        // 지역 변수, 스택에 저장됨
        int c = 30;
        static int d = 40; // 컴파일 오류, 메서드 안에서 지역 변수를 static으로 수식할 수 없음
    }
}
```

### 래퍼 타입의 캐시 메커니즘을 아시나요?

Java 기본 데이터 타입의 래퍼 타입 대부분은 성능 향상을 위해 캐시 메커니즘을 사용합니다.

`Byte`, `Short`, `Integer`, `Long` 이 4가지 래퍼 클래스는 기본적으로 값이 **[-128, 127]**인 해당 타입의 캐시 데이터를 생성해 둡니다. `Character`는 값이 **[0,127]** 범위인 캐시 데이터를 생성하며, `Boolean`은 `TRUE` 또는 `FALSE`를 바로 반환합니다.

`Integer`의 경우 JVM 매개변수 `-XX:AutoBoxCacheMax=<size>`로 캐시 상한을 수정할 수 있지만, 하한 -128은 수정할 수 없습니다. 실제로 사용할 때는 너무 큰 값을 설정하는 것은 권장하지 않으며, 메모리 낭비나 심지어 OOM을 피해야 합니다.

`Byte`, `Short`, `Long`, `Character`에는 `-XX:AutoBoxCacheMax` 같은 매개변수가 없어 캐시 범위가 고정되어 있으며 JVM 매개변수로 조정할 수 없습니다. `Boolean`은 미리 정의된 `TRUE`와 `FALSE` 인스턴스를 바로 반환하므로 캐시 범위라는 개념이 없습니다.

**Integer 캐시 소스 코드:**

```java
public static Integer valueOf(int i) {
    if (i >= IntegerCache.low && i <= IntegerCache.high)
        return IntegerCache.cache[i + (-IntegerCache.low)];
    return new Integer(i);
}
private static class IntegerCache {
    static final int low = -128;
    static final int high;
    static {
        // high value may be configured by property
        int h = 127;
    }
}
```

**`Character` 캐시 소스 코드:**

```java
public static Character valueOf(char c) {
    if (c <= 127) { // must cache
      return CharacterCache.cache[(int)c];
    }
    return new Character(c);
}

private static class CharacterCache {
    private CharacterCache(){}
    static final Character cache[] = new Character[127 + 1];
    static {
        for (int i = 0; i < cache.length; i++)
            cache[i] = new Character((char)i);
    }

}
```

**`Boolean` 캐시 소스 코드:**

```java
public static Boolean valueOf(boolean b) {
    return (b ? TRUE : FALSE);
}
```

해당 범위를 벗어나면 여전히 새 객체를 생성하며, 캐시 범위 구간의 크기는 성능과 자원 사이의 절충일 뿐입니다.

두 가지 부동 소수점 타입의 래퍼 클래스인 `Float`, `Double`에는 캐시 메커니즘이 구현되어 있지 않습니다.

```java
Integer i1 = 33;
Integer i2 = 33;
System.out.println(i1 == i2);// true 출력

Float i11 = 333f;
Float i22 = 333f;
System.out.println(i11 == i22);// false 출력

Double i3 = 1.2;
Double i4 = 1.2;
System.out.println(i3 == i4);// false 출력
```

이제 문제를 하나 보겠습니다. 아래 코드의 출력 결과는 `true`일까요, `false`일까요?

```java
Integer i1 = 40;
Integer i2 = new Integer(40);
System.out.println(i1==i2);
```

`Integer i1=40` 이 줄의 코드에서는 박싱이 일어납니다. 즉 이 코드는 `Integer i1=Integer.valueOf(40)`과 같습니다. 따라서 `i1`은 캐시에 있는 객체를 그대로 사용합니다. 반면 `Integer i2 = new Integer(40)`은 새 객체를 직접 생성합니다.

따라서 정답은 `false`입니다. 맞히셨나요?

기억하세요: **모든 정수형 래퍼 클래스 객체 간의 값 비교는 전부 equals 메서드로 해야 합니다**.

![](https://oss.javaguide.cn/github/javaguide/up-1ae0425ce8646adfb768b5374951eeb820d.png)

### 오토박싱과 언박싱을 아시나요? 원리는 무엇인가요?

**오토박싱/언박싱이란 무엇인가요?**

- **박싱(Boxing)**：기본 타입을 그에 대응하는 참조 타입으로 감싸는 것;
- **언박싱(Unboxing)**：래퍼 타입을 기본 데이터 타입으로 변환하는 것;

```mermaid
flowchart LR
  subgraph Row["박싱과 언박싱 비교"]
    direction LR
    style Row fill:#F0F2F5,stroke:#E0E6ED,stroke-width:1.5px

    subgraph Unboxing["언박싱 과정"]
      direction LR
      style Unboxing fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
      D["Integer obj"] -->|"오토 언박싱"| E["obj.intValue()"]
      E --> F["int 기본 타입"]
    end

    subgraph Boxing["박싱 과정"]
      direction LR
      style Boxing fill:#F5F7FA,stroke:#E0E6ED,stroke-width:1.5px
      A["int i = 10"] -->|"오토 박싱"| B["Integer.valueOf(10)"]
      B --> C["Integer 객체"]
    end
  end

  classDef core fill:#4CA497,color:#fff,rx:10,ry:10
  classDef highlight fill:#E99151,color:#fff,rx:10,ry:10

  class A,D core
  class C,F highlight

  linkStyle default stroke-width:1.5px,opacity:0.8
```

예시:

```java
Integer i = 10;  //박싱
int n = i;   //언박싱
```

위 두 줄 코드에 대응하는 바이트코드는 다음과 같습니다.

```java
   L1

    LINENUMBER 8 L1

    ALOAD 0

    BIPUSH 10

    INVOKESTATIC java/lang/Integer.valueOf (I)Ljava/lang/Integer;

    PUTFIELD AutoBoxTest.i : Ljava/lang/Integer;

   L2

    LINENUMBER 9 L2

    ALOAD 0

    ALOAD 0

    GETFIELD AutoBoxTest.i : Ljava/lang/Integer;

    INVOKEVIRTUAL java/lang/Integer.intValue ()I

    PUTFIELD AutoBoxTest.n : I

    RETURN
```

바이트코드를 보면 박싱은 사실 래퍼 클래스의 `valueOf()` 메서드를 호출하는 것이고, 언박싱은 `xxxValue()` 메서드를 호출하는 것임을 알 수 있습니다.

따라서,

- `Integer i = 10`은 `Integer i = Integer.valueOf(10)`과 같습니다
- `int n = i`는 `int n = i.intValue()`와 같습니다;

주의: **박싱/언박싱을 빈번하게 하면 시스템 성능에 심각한 영향을 줄 수도 있습니다. 불필요한 박싱/언박싱 작업은 최대한 피해야 합니다.**

```java
private static long sum() {
    // Long이 아니라 long을 사용해야 합니다
    Long sum = 0L;
    for (long i = 0; i <= Integer.MAX_VALUE; i++)
        sum += i;
    return sum;
}
```

### 부동 소수점 연산에서 왜 정밀도 손실 위험이 있나요?

부동 소수점 연산 정밀도 손실 코드 시연:

```java
float a = 2.0f - 1.9f;
float b = 1.8f - 1.7f;
System.out.printf("%.9f",a);// 0.100000024
System.out.println(b);// 0.099999905
System.out.println(a == b);// false
```

**왜 이런 문제가 생길까요?**

이는 컴퓨터가 부동 소수점 수를 저장하는 메커니즘과 큰 관련이 있습니다. 컴퓨터는 유한한 비트 폭의 이진 형식으로 `float`와 `double`을 표현하는데, 많은 십진 소수는 이진수로 변환하면 무한히 순환하므로 유한한 자릿수로 반올림될 수밖에 없고, 그래서 정밀도 손실 위험이 있습니다. 다만 0.5, 0.25처럼 유한한 이진 소수로 표현할 수 있는 값은 정확하게 표현할 수 있습니다.

예를 들어 십진수 0.2는 이진 소수로 정확하게 변환할 방법이 없습니다.

```java
// 0.2를 이진수로 변환하는 과정은 소수 부분이 없어질 때까지 계속 2를 곱하는 것이며,
// 이 계산 과정에서 얻은 정수 부분을 위에서 아래로 나열한 것이 이진수 결과입니다.
0.2 * 2 = 0.4 -> 0
0.4 * 2 = 0.8 -> 0
0.8 * 2 = 1.6 -> 1
0.6 * 2 = 1.2 -> 1
0.2 * 2 = 0.4 -> 0（순환 발생）
...
```

부동 소수점 수에 대한 더 많은 내용은 [컴퓨터 시스템 기초(4) 부동 소수점(중국어 글)](http://kaito-kidd.com/2018/08/08/computer-system-float-point/)이라는 글을 참고하시길 권합니다.

### 부동 소수점 연산의 정밀도 손실 문제는 어떻게 해결하나요?

`BigDecimal`은 십진수를 정확하게 표현할 수 있고, 정밀도와 반올림 규칙을 명시적으로 지정할 수 있는 연산을 제공합니다. 유한 정밀도를 사용하거나, 나눗셈에서 반올림하거나, `float`, `double`로 변환하면 여전히 반올림이 발생할 수 있습니다. 보통 십진수의 정확한 연산 결과가 필요한 대부분의 비즈니스 시나리오(예: 돈과 관련된 시나리오)에서는 `BigDecimal`을 사용합니다.

```java
BigDecimal a = new BigDecimal("1.0");
BigDecimal b = new BigDecimal("1.00");
BigDecimal c = new BigDecimal("0.8");

BigDecimal x = a.subtract(c);
BigDecimal y = b.subtract(c);

System.out.println(x); /* 0.2 */
System.out.println(y); /* 0.20 */
// 내용을 비교하는 것이지 값을 비교하는 것이 아님
System.out.println(Objects.equals(x, y)); /* false */
// 값이 같은지 비교하려면 compareTo를 사용하며, 같으면 0을 반환
System.out.println(0 == x.compareTo(y)); /* true */
```

`BigDecimal`에 대한 자세한 소개는 제가 쓴 이 글을 참고하세요: [BigDecimal 상세 설명](https://javaguide.cn/java/basis/bigdecimal.html).

### long 정수형을 넘어서는 데이터는 어떻게 표현해야 하나요?

기본 숫자 타입에는 모두 표현 범위가 있으며, 이 범위를 넘으면 값 오버플로 위험이 있습니다.

Java에서 64비트 long 정수형이 가장 큰 정수 타입입니다.

```java
long l = Long.MAX_VALUE;
System.out.println(l + 1); // -9223372036854775808
System.out.println(l + 1 == Long.MIN_VALUE); // true
```

`BigInteger`는 내부적으로 `int[]` 배열을 사용해 임의 크기의 정수 데이터를 저장합니다.

일반 정수 타입의 연산에 비해 `BigInteger` 연산의 효율은 상대적으로 낮습니다.

## 변수

### ⭐️ 멤버 변수와 지역 변수의 차이는?

| 비교 항목 | 멤버 변수(필드)                                                                 | 지역 변수                                                |
| --------- | ------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 정의 위치 | 클래스 안, 메서드 밖에 정의. 인스턴스 변수와 정적 변수로 나뉨                   | 메서드, 생성자 또는 코드 블록 안에 정의                  |
| 수정자    | 접근 제어 수정자, `static`, `final` 등 사용 가능                                | 접근 제어 수정자와 `static`은 사용 불가, `final`은 사용 가능 |
| 저장 방식 | 인스턴스 필드는 객체 상태에 속함. 정적 필드는 클래스에 속하며 구체적인 저장은 JVM 구현이 결정 | JVM의 실행 모델에서 스택 프레임의 지역 변수 테이블에 저장 |
| 생존 시간 | 인스턴스 변수는 객체와 함께 존재, 정적 변수는 클래스 언로드 전까지 클래스와 함께 존재 | 속한 코드 블록의 실행 및 스코프와 관련되며, 메서드가 끝나면 해당 스택 프레임이 소멸 |
| 기본값    | 타입에 대응하는 기본값(`0`, `false`, `null` 등)이 있음. `final` 필드는 명확한 대입 규칙도 만족해야 함 | 기본값 없음. 먼저 선언만 하고 대입하지 않아도 되지만, 읽기 전에 반드시 명확하게 대입해야 함 |

메서드 매개변수와 생성자 매개변수는 JLS에서 별도의 변수 범주에 속하며, 호출 시 실제 인자로 초기화됩니다. 따라서 메서드 본문 안에서 아직 값이 대입되지 않은 지역 변수와 혼동해서는 안 됩니다. 또한 지역 참조 변수와 그것이 가리키는 객체도 구분해야 합니다. 참조는 지역 변수 테이블에 저장되고, 객체는 보통 힙에 할당됩니다. JIT 최적화로 일부 실제 저장이 없어질 수도 있습니다.

**멤버 변수에는 왜 기본값이 있나요?**

JLS는 클래스 변수, 인스턴스 변수, 배열 요소가 생성될 때 각 타입의 기본값으로 초기화된다고 규정합니다. 예를 들어 숫자 타입은 0, `boolean`은 `false`, 참조 타입은 `null`입니다. 지역 변수는 기본 초기화를 하지 않으며 “명확한 대입”(definite assignment) 규칙의 제약을 받습니다. 지역 변수를 읽기 전에 컴파일러가 그 변수에 값이 대입되었음을 확인할 수 있어야 합니다. 이는 언어 규격이 직접 규정한 두 가지 초기화 규칙이며, 컴파일러가 멤버 변수에 언제 값이 대입될지 예측하지 못해서가 아닙니다.

**`final` 멤버 변수는 기본 초기화의 예외가 아닙니다.** 기본 초기화와 컴파일러의 명확한 대입 검사는 별개의 문제입니다. `final` 필드도 프로그램이 한 번은 명확하게 값을 대입해야 하며, 선언할 때 초기화할 수 있습니다. 선언 시 초기화하지 않은 인스턴스 `final` 필드는 모든 생성자가 정상적으로 끝나기 전에 대입을 완료해야 하고(인스턴스 초기화 블록으로 완료해도 됩니다), 정적 `final` 필드는 정적 초기화 블록에서 대입을 완료해야 합니다.

지역 변수는 먼저 선언한 뒤 대입해도 되고, 끝까지 읽지 않아도 됩니다.

```java
int unused; // 합법: 선언만 하고 읽지 않으므로 대입이 요구되지 않음
int count;
// System.out.println(count); // 컴파일 오류: 읽기 전에 명확한 대입이 없음
count = 10;
System.out.println(count); // 합법
```

참고: [JLS §4.12.5 변수의 초기값](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.5), [JLS §8.3.1.2 final 필드](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.3.1.2).

멤버 변수와 지역 변수 코드 예시:

```java
public class VariableExample {

    // 멤버 변수
    private String name;
    private int age;

    // 메서드 안의 지역 변수
    public void method() {
        int num1 = 10; // 스택에 할당되는 지역 변수
        String str = "Hello, world!"; // 스택에 할당되는 지역 변수
        System.out.println(num1);
        System.out.println(str);
    }

    // 매개변수가 있는 메서드 안의 지역 변수
    public void method2(int num2) {
        int sum = num2 + 10; // 스택에 할당되는 지역 변수
        System.out.println(sum);
    }

    // 생성자 안의 지역 변수
    public VariableExample(String name, int age) {
        this.name = name; // 멤버 변수에 값을 대입
        this.age = age; // 멤버 변수에 값을 대입
        int num3 = 20; // 스택에 할당되는 지역 변수
        String str2 = "Hello, " + this.name + "!"; // 스택에 할당되는 지역 변수
        System.out.println(num3);
        System.out.println(str2);
    }
}

```

### 정적 변수는 어떤 역할을 하나요?

정적 변수는 `static` 키워드로 수식된 변수입니다. 클래스의 모든 인스턴스가 공유할 수 있으며, 한 클래스가 객체를 몇 개 만들든 모두 같은 정적 변수 하나를 공유합니다. 즉 정적 변수는 메모리가 한 번만 할당되므로 여러 객체를 만들어도 메모리를 절약할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/java-basis-variables-static-variable.png)

정적 변수는 클래스 이름으로 접근합니다. 예를 들어 `StaticVariableExample.staticVar`처럼 접근합니다(`private` 키워드로 수식되어 있으면 이렇게 접근할 수 없습니다).

```java
public class StaticVariableExample {
    // 정적 변수
    public static int staticVar = 0;
}
```

보통 정적 변수는 `final` 키워드로 수식해 상수로 만듭니다.

```java
public class ConstantVariableExample {
    // 상수
    public static final int constantVar = 0;
}
```

### 문자 상수와 문자열 상수의 차이는?

- **형태** : 문자 상수는 작은따옴표로 감싼 문자 하나이고, 문자열 상수는 큰따옴표로 감싼 0개 또는 여러 개의 문자입니다.
- **의미** : 문자 상수는 UTF-16 코드 단위를 나타내는 `char` 값이며 수치 연산에 참여할 수 있습니다. 문자열 상수는 `String` 객체에 대한 참조이며, 언어 차원에서 노출되는 메모리 주소가 아닙니다.
- **차지하는 공간**：`char` 값은 16비트 부호 없는 정수입니다. `String` 객체의 메모리 사용량은 JVM 구현 세부 사항이며, 문자열을 인코딩한 후의 바이트 수로 바로 알 수는 없습니다.

⚠️ 주의: `char`는 Java에서 2바이트를 차지합니다.

문자 상수와 문자열 상수 코드 예시:

```java
public class StringExample {
    // 문자 상수
    public static final char LETTER_A = 'A';

    // 문자열 상수
    public static final String GREETING_MESSAGE = "Hello, world!";
    public static void main(String[] args) {
        System.out.println("문자 상수가 차지하는 바이트 수："+Character.BYTES);
        System.out.println("문자열을 UTF-8로 인코딩한 후의 바이트 수："+GREETING_MESSAGE.getBytes(java.nio.charset.StandardCharsets.UTF_8).length);
    }
}
```

출력:

```plain
문자 상수가 차지하는 바이트 수：2
문자열을 UTF-8로 인코딩한 후의 바이트 수：13
```

## 메서드

### 메서드의 반환 값이란 무엇인가요? 메서드에는 어떤 종류가 있나요?

**메서드의 반환 값**은 어떤 메서드 본문의 코드를 실행한 뒤 얻게 되는 결과를 말합니다!(해당 메서드가 결과를 만들 수 있는 경우에 한합니다.) 반환 값의 역할은 결과를 받아서 다른 작업에 사용할 수 있게 하는 것입니다!

메서드는 반환 값과 매개변수 타입에 따라 다음과 같은 종류로 나눌 수 있습니다.

**1. 매개변수 없고 반환 값 없는 메서드**

```java
public void f1() {
    //......
}
// 아래 메서드도 반환 값이 없습니다. return을 사용하고 있지만요
public void f(int a) {
    if (...) {
        // 메서드 실행을 끝낸다는 뜻이며, 아래의 출력 문장은 실행되지 않습니다
        return;
    }
    System.out.println(a);
}
```

**2. 매개변수 있고 반환 값 없는 메서드**

```java
public void f2(Parameter 1, ..., Parameter n) {
    //......
}
```

**3. 반환 값 있고 매개변수 없는 메서드**

```java
public int f3() {
    //......
    return x;
}
```

**4. 반환 값 있고 매개변수 있는 메서드**

```java
public int f4(int a, int b) {
    return a * b;
}
```

### 정적 메서드는 왜 비정적 멤버를 호출할 수 없나요?

정적 메서드는 정적 컨텍스트에서 실행되며 암묵적인 현재 인스턴스 `this`가 없으므로 인스턴스 멤버에 직접 접근할 수 없습니다. 정적 메서드도 명시적인 객체 참조를 통해 그 객체의 인스턴스 멤버에 접근할 수는 있으며, 이는 클래스 로딩이나 멤버에 “메모리가 할당되었는지”와는 무관합니다.

```java
public class Example {
    // 문자 상수 정의
    public static final char LETTER_A = 'A';

    // 문자열 상수 정의
    public static final String GREETING_MESSAGE = "Hello, world!";

    public static void main(String[] args) {
        // 문자 상수의 값 출력
        System.out.println("문자 상수의 값：" + LETTER_A);

        // 문자열 상수의 값 출력
        System.out.println("문자열 상수의 값：" + GREETING_MESSAGE);
    }
}
```

### ⭐️ 정적 메서드와 인스턴스 메서드는 어떻게 다른가요?

**1. 호출 방식**

외부에서 정적 메서드를 호출할 때는 `클래스명.메서드명` 방식을 쓸 수도 있고 `객체.메서드명` 방식을 쓸 수도 있으며, 인스턴스 메서드는 후자만 가능합니다. 즉 **정적 메서드는 객체를 만들지 않고도 호출할 수 있습니다**.

다만 정적 메서드를 `객체.메서드명` 방식으로 호출하는 것은 일반적으로 권장하지 않습니다. 이런 방식은 혼동을 일으키기 매우 쉬운데, 정적 메서드는 클래스의 특정 객체에 속하는 것이 아니라 그 클래스에 속하기 때문입니다.

따라서 보통은 `클래스명.메서드명` 방식으로 정적 메서드를 호출하길 권장합니다.

```java
public class Person {
    public void method() {
      //......
    }

    public static void staicMethod(){
      //......
    }
    public static void main(String[] args) {
        Person person = new Person();
        // 인스턴스 메서드 호출
        person.method();
        // 정적 메서드 호출
        Person.staicMethod()
    }
}
```

**2. 클래스 멤버 접근에 제약이 있는지**

정적 메서드가 해당 클래스의 멤버에 접근할 때는 정적 멤버(즉 정적 멤버 변수와 정적 메서드)만 접근할 수 있고, 인스턴스 멤버(즉 인스턴스 멤버 변수와 인스턴스 메서드)에는 접근할 수 없습니다. 인스턴스 메서드에는 이런 제약이 없습니다.

### ⭐️ 오버로딩과 오버라이딩은 어떻게 다른가요?

> 오버로딩은 같은 메서드가 입력 데이터에 따라 서로 다른 처리를 할 수 있게 하는 것입니다
>
> 오버라이딩은 자식 클래스가 부모 클래스로부터 같은 메서드를 상속받았는데, 입력 데이터는 같지만 부모 클래스와 다르게 응답해야 할 때 부모 클래스의 메서드를 덮어쓰는 것입니다

#### 오버로딩

같은 클래스 안(또는 부모 클래스와 자식 클래스 사이)에서 발생하며, 메서드 이름은 반드시 같아야 하고 매개변수의 타입, 개수, 순서가 달라야 합니다. 메서드 반환 값과 접근 수정자는 달라도 됩니다.

《Java 핵심 기술》(중국어 도서)라는 책은 오버로딩을 이렇게 소개합니다.

> 여러 메서드(예: `StringBuilder`의 생성자)가 이름은 같고 매개변수가 다르면 오버로딩이 발생합니다.
>
> ```java
> StringBuilder sb = new StringBuilder();
> StringBuilder sb2 = new StringBuilder("HelloWorld");
> ```
>
> 컴파일러는 구체적으로 어떤 메서드를 실행할지 골라내야 하는데, 각 메서드가 제시하는 매개변수 타입과 특정 메서드 호출에 사용된 값의 타입을 대조해 해당하는 메서드를 고릅니다. 컴파일러가 일치하는 매개변수를 찾지 못하면, 일치하는 것이 아예 없거나 다른 것보다 더 나은 것이 하나도 없기 때문에 컴파일 타임 오류가 발생합니다(이 과정을 오버로딩 해결(overloading resolution)이라고 합니다).
>
> Java는 생성자뿐 아니라 모든 메서드를 오버로딩할 수 있습니다.

정리하면, 오버로딩은 같은 클래스 안의 같은 이름을 가진 여러 메서드가 전달되는 인자에 따라 서로 다른 논리를 처리하는 것입니다.

#### 오버라이딩

오버라이딩은 자식 클래스의 인스턴스 메서드와 부모 클래스의 접근 가능한 인스턴스 메서드 사이의 선언 관계이며 컴파일러가 규칙에 따라 검사합니다. 런타임에 일어나는 것은 오버라이딩된 메서드에 대한 동적 디스패치입니다.

1. 메서드 이름과 매개변수 목록이 같아야 하고, 자식 클래스 메서드의 반환 타입은 부모 클래스 메서드의 반환 타입보다 작거나 같아야 하며, 던지는 예외의 범위는 부모 클래스보다 작거나 같아야 하고, 접근 수정자의 범위는 부모 클래스보다 크거나 같아야 합니다.
2. 부모 클래스 메서드의 접근 수정자가 `private/final/static`이면 자식 클래스는 그 메서드를 오버라이딩할 수 없습니다. 다만 `static`으로 수식된 메서드는 다시 선언할 수 있습니다.
3. 생성자는 오버라이딩할 수 없습니다

#### 정리

정리하면: **오버라이딩은 자식 클래스가 부모 클래스의 메서드를 다시 개조하는 것으로, 겉모양은 바꿀 수 없고 내부 로직은 바꿀 수 있습니다.**

| 구분           | 오버로딩 (Overloading)                                                               | 오버라이딩 (Overriding)                                                                      |
| -------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| **발생 범위**  | 같은 클래스 안.                                                                      | 부모 클래스와 자식 클래스 사이(상속 관계가 존재).                                            |
| **메서드 시그니처** | 메서드 이름이 **반드시 같아야** 하고, **매개변수 목록은 반드시 달라야** 합니다(매개변수의 타입, 개수, 순서 중 적어도 하나가 다름). | 메서드 이름과 매개변수 목록이 **완전히 같아야** 합니다. |
| **반환 타입**  | 반환 값 타입과 **무관**하며 자유롭게 바꿀 수 있습니다.                               | 자식 클래스 메서드의 반환 타입은 부모 클래스 메서드의 반환 타입과 **같거나** 그 **하위 클래스**여야 합니다. |
| **접근 수정자** | 접근 수정자와 **무관**하며 자유롭게 바꿀 수 있습니다.                               | 자식 클래스 메서드의 접근 권한은 부모 클래스 메서드의 접근 권한보다 **낮을 수 없습니다**.(public > protected > default > private) |
| **바인딩 시기** | 컴파일 타임 바인딩 또는 정적 바인딩                                                 | 런타임 바인딩(Run-time Binding) 또는 동적 바인딩                                             |

**메서드 오버라이딩은 “두 가지는 같게, 두 가지는 작게, 한 가지는 크게” 원칙을 따라야 합니다**(아래 내용은 《미친 Java 강의》(중국어 도서)에서 발췌했습니다. [issue#892](https://github.com/Snailclimb/JavaGuide/issues/892)):

- “두 가지는 같게”란 메서드 이름이 같고 매개변수 목록이 같다는 것입니다;
- “두 가지는 작게”란 자식 클래스 메서드의 반환 타입이 부모 클래스 메서드의 반환 타입보다 작거나 같아야 하고, 자식 클래스 메서드가 선언한 던지는 예외 클래스가 부모 클래스 메서드가 선언한 예외 클래스보다 작거나 같아야 한다는 것입니다;
- “한 가지는 크게”란 자식 클래스 메서드의 접근 권한이 부모 클래스 메서드의 접근 권한보다 크거나 같아야 한다는 것입니다.

⭐️ **오버라이딩의 반환 타입**에 대해서는 위의 설명이 다소 명확하고 정확하지 않으므로 추가 설명이 필요합니다. 메서드의 반환 타입이 void나 기본 데이터 타입이면 오버라이딩할 때 반환 타입을 수정할 수 없습니다. 하지만 메서드의 반환 타입이 참조 타입이면 오버라이딩할 때 그 참조 타입의 하위 클래스를 반환할 수 있습니다.

```java
public class Hero {
    public String name() {
        return "슈퍼 히어로";
    }
}
public class SuperMan extends Hero{
    @Override
    public String name() {
        return "슈퍼맨";
    }
    public Hero hero() {
        return new Hero();
    }
}

public class SuperSuperMan extends SuperMan {
    @Override
    public String name() {
        return "슈퍼 슈퍼 히어로";
    }

    @Override
    public SuperMan hero() {
        return new SuperMan();
    }
}
```

### 가변 길이 매개변수란 무엇인가요?

Java 5부터 Java는 가변 길이 매개변수 정의를 지원합니다. 가변 길이 매개변수란 메서드를 호출할 때 길이가 정해지지 않은 매개변수를 전달할 수 있게 하는 것입니다. 예를 들어 아래 메서드는 매개변수를 0개 또는 여러 개 받을 수 있습니다.

```java
public static void method1(String... args) {
   //......
}
```

또한 가변 매개변수는 함수의 마지막 매개변수로만 사용할 수 있지만, 그 앞에 다른 매개변수가 있어도 되고 없어도 됩니다.

```java
public static void method2(String arg1, String... args) {
   //......
}
```

**메서드 오버로딩 상황을 만나면 어떻게 될까요? 고정 매개변수 메서드와 가변 매개변수 메서드 중 어느 쪽이 우선 매칭될까요?**

정답은 고정 매개변수 메서드가 우선 매칭된다는 것입니다. 고정 매개변수 메서드의 매칭 정도가 더 높기 때문입니다.

아래 예제로 증명해 보겠습니다.

```java
/**
 * @author Guide 형
 * @date 2021/12/13 16:52
 **/
public class VariableLengthArgument {

    public static void printVariable(String... args) {
        for (String s : args) {
            System.out.println(s);
        }
    }

    public static void printVariable(String arg1, String arg2) {
        System.out.println(arg1 + arg2);
    }

    public static void main(String[] args) {
        printVariable("a", "b");
        printVariable("a", "b", "c", "d");
    }
}
```

출력:

```plain
ab
a
b
c
d
```

또한 Java의 가변 매개변수는 컴파일 후 실제로는 배열로 변환됩니다. 컴파일 후 생성된 `class` 파일을 보면 알 수 있습니다.

```java
public class VariableLengthArgument {

    public static void printVariable(String... args) {
        String[] var1 = args;
        int var2 = args.length;

        for(int var3 = 0; var3 < var2; ++var3) {
            String s = var1[var3];
            System.out.println(s);
        }

    }
    // ......
}
```

## 참고 자료

- What is the difference between JDK and JRE?：<https://stackoverflow.com/questions/1906445/what-is-the-difference-between-jdk-and-jre>
- Oracle vs OpenJDK：<https://www.educba.com/oracle-vs-openjdk/>
- Differences between Oracle JDK and OpenJDK：<https://stackoverflow.com/questions/22358071/differences-between-oracle-jdk-and-openjdk>
- Java 시프트 연산자 완전 정복(중국어 글)：<https://juejin.cn/post/6844904025880526861>
