---
title: Gradle 핵심 개념 정리
description: Gradle은 JVM에서 동작하는 자동화 빌드 도구로, 유연한 Task 구성, 의존성 관리, 플러그인 확장, 멀티 프로젝트 빌드를 지원합니다.
category: 개발 도구
head:
  - - meta
    - name: keywords
      content: Gradle,Groovy,Gradle Wrapper,Gradle 래퍼,Gradle 플러그인
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/gradle/gradle-core-concepts.md

> 이 부분은 주로 Gradle 공식 문서를 바탕으로 정리하되 일부를 덜어내고 비교적 중요한 부분만 남겼습니다. 실전 내용은 다루지 않고 중요한 개념 위주로 소개합니다.

Gradle 부분은 선택 학습 내용이므로 필요에 따라 학습 여부를 정하면 됩니다. 중국 내 Java 백엔드 프로젝트에서는 아직 Maven이 더 흔하지만, Android, 일부 Spring Boot 프로젝트, 그리고 빌드 과정을 세밀하게 커스터마이징해야 하는 프로젝트에서도 Gradle을 많이 사용합니다.

## Gradle 소개

Gradle 공식 문서는 Gradle을 다음과 같이 소개합니다.

> Gradle is an open-source [build automation](https://en.wikipedia.org/wiki/Build_automation) tool flexible enough to build almost any type of software. Gradle makes few assumptions about what you’re trying to build or how to build it. This makes Gradle particularly flexible.
>
> Gradle은 오픈소스 빌드 자동화 도구로, 거의 모든 유형의 소프트웨어를 빌드할 수 있을 만큼 유연합니다. Gradle은 무엇을 빌드하려는지, 어떻게 빌드하려는지에 대해 가정을 거의 하지 않습니다. 덕분에 Gradle은 특히 유연합니다.

간단히 말해 Gradle은 JVM에서 동작하는 자동화 프로젝트 빌드 도구로, 컴파일, 테스트, 패키징, 배포 같은 빌드 작업을 도와줍니다.

개발자에게 Gradle의 주된 역할은 다음 3가지입니다.

1. **프로젝트 빌드**: 표준적이고 크로스 플랫폼인 자동화 프로젝트 빌드 방식을 제공합니다.
2. **의존성 관리**: 프로젝트가 의존하는 리소스(jar 파일)를 편리하고 빠르게 관리하고, 리소스 간 버전 충돌 문제를 피할 수 있게 합니다.
3. **통일된 개발 구조**: 표준적이고 통일된 프로젝트 구조를 제공합니다.

Gradle 빌드 스크립트는 Groovy DSL 또는 Kotlin DSL로 작성할 수 있습니다. 요즘 새 프로젝트에서는 Kotlin DSL도 흔한데, 타입 힌트와 IDE 지원이 보통 더 좋습니다.

## Groovy 소개

Gradle은 JVM에서 실행되는 프로그램이며, 빌드 스크립트는 Groovy 또는 Kotlin으로 작성할 수 있습니다. 과거에는 많은 Gradle 예제가 Groovy DSL을 사용했기 때문에, Groovy 문법을 조금 알아 두면 오래된 프로젝트를 읽는 데 도움이 됩니다.

Groovy는 JVM에서 실행되는 스크립트 언어로, Java를 확장한 동적 언어입니다. 문법이 Java와 매우 비슷하고 Java의 클래스 라이브러리를 사용할 수 있습니다. Groovy는 객체 지향 프로그래밍에도 쓸 수 있고 순수한 스크립트 언어로도 쓸 수 있습니다. 언어 설계에서 Java, Python, Ruby, Smalltalk의 우수한 특성(동적 타입 변환, 클로저, 메타프로그래밍 지원 등)을 받아들였습니다.

Java를 배우는 방식으로 Groovy를 배우면 되므로 학습 비용이 비교적 낮습니다. 개발 중에 Groovy 문법이 기억나지 않더라도 Java 문법으로 계속 코딩할 수 있습니다.

JVM 기반 언어에는 Groovy, Kotlin, Java, Scala 등 여러 가지가 있으며, 모두 최종적으로 Java 바이트코드 파일로 컴파일되어 JVM에서 실행됩니다.

## Gradle의 장점

Gradle은 차세대 빌드 시스템으로, 효율성과 유연성 등 여러 장점이 있어 Java 개발에서 널리 쓰입니다. Android가 공식 빌드 시스템으로 채택했을 뿐 아니라, Spring Boot 같은 Java 프로젝트도 점차 Gradle로 옮겨 가고 있습니다.

- 유연성 면에서, Gradle은 Groovy 언어 기반의 스크립트 작성을 지원하며 빌드 과정의 유연성에 중점을 둡니다. 복잡도가 높은 프로젝트의 빌드에 적합하고 매우 복잡한 빌드도 수행할 수 있습니다.
- 세분성 면에서, Gradle 빌드는 각각의 Task 단위까지 세분화되어 있습니다. 또한 모든 Task의 소스 코드가 공개되어 있어서, 전체 패키징 흐름을 파악한 뒤에는 Task를 수정해 실행 흐름을 동적으로 바꿀 수 있습니다.
- 확장성 면에서, Gradle은 플러그인 메커니즘을 지원하므로 플러그인을 라이브러리처럼 간편하게 재사용할 수 있습니다.

## Gradle Wrapper 소개

Gradle 공식 문서는 Gradle Wrapper를 다음과 같이 소개합니다.

> The recommended way to execute any Gradle build is with the help of the Gradle Wrapper (in short just “Wrapper”). The Wrapper is a script that invokes a declared version of Gradle, downloading it beforehand if necessary. As a result, developers can get up and running with a Gradle project quickly without having to follow manual installation processes saving your company time and money.
>
> Gradle 빌드를 실행하는 권장 방법은 Gradle Wrapper(줄여서 "Wrapper")를 이용하는 것입니다. Wrapper는 선언된 버전의 Gradle을 호출하는 스크립트이며, 필요하면 해당 버전을 미리 다운로드합니다. 따라서 개발자는 수동 설치 과정을 거치지 않고도 Gradle 프로젝트를 빠르게 시작하고 실행할 수 있어 회사의 시간과 비용을 절약할 수 있습니다.

Gradle Wrapper는 Gradle을 한 번 더 감싼 것으로, 모든 Gradle 빌드 방법이 Wrapper의 도움을 받아 실행되도록 합니다.

Gradle Wrapper의 동작 흐름도는 다음과 같습니다(그림 출처: [Gradle Wrapper 공식 문서](https://docs.gradle.org/current/userguide/gradle_wrapper.html)).

![Wrapper 동작 흐름](https://oss.javaguide.cn/github/javaguide/csdn/efa7a0006b04051e2b84cd116c6ccdfc.png)

전체 흐름은 크게 다음 3단계입니다.

1. 처음 프로젝트를 만들었을 때 지정한 버전이 다운로드되어 있지 않다면, 먼저 Gradle 서버에서 해당 버전의 압축 파일을 다운로드합니다.
2. 다운로드가 끝나면 압축을 풀고 배치 파일을 실행합니다.
3. 이후 프로젝트를 빌드할 때마다 압축을 푼 Gradle 버전을 재사용합니다.

Gradle Wrapper를 사용하면 다음과 같은 이점이 있습니다.

1. 지정한 Gradle 버전으로 프로젝트를 표준화하여 더 안정적이고 견고한 빌드를 할 수 있습니다.
2. 컴퓨터에 Gradle 환경을 설치하지 않아도 Gradle 프로젝트를 실행할 수 있습니다.
3. 서로 다른 사용자와 실행 환경(예: IDE나 CI 서버)에 새 Gradle 버전을 제공하는 일이 Wrapper 정의를 바꾸는 것만큼 간단해집니다.

### Gradle Wrapper 생성하기

Gradle Wrapper를 처음 생성하려면 로컬에 사용할 수 있는 Gradle이 먼저 있어야 합니다. Gradle에는 Wrapper Task가 내장되어 있으므로 프로젝트 루트 디렉터리에서 `gradle wrapper` 명령을 실행하면 Gradle Wrapper가 생성됩니다.

`gradle wrapper` 명령을 실행할 때 몇 가지 파라미터를 지정해 wrapper 생성을 제어할 수 있습니다. 설정 파라미터는 다음과 같습니다.

- `--gradle-version`: 사용할 Gradle 버전을 지정합니다.
- `--gradle-distribution-url`: Gradle 배포판을 다운로드할 URL을 지정합니다. 값은 보통 `https://services.gradle.org/distributions/gradle-${gradleVersion}-bin.zip` 와 비슷한 형태입니다.
- `--gradle-distribution-sha256-sum`: 배포판 압축 파일의 SHA-256 체크섬을 지정합니다. 다운로드한 파일이 변조될 위험을 줄일 수 있습니다.

`gradle wrapper` 명령을 실행하면 Gradle Wrapper 생성이 끝나며, 프로젝트 루트 디렉터리에 다음 파일들이 생성됩니다.

```plain
├── gradle
│   └── wrapper
│       ├── gradle-wrapper.jar
│       └── gradle-wrapper.properties
├── gradlew
└── gradlew.bat
```

각 파일의 의미는 다음과 같습니다.

- `gradle-wrapper.jar`: Gradle 실행에 필요한 로직 코드를 담고 있습니다.
- `gradle-wrapper.properties`: Gradle 버전 번호와 Gradle 실행 시의 동작 속성을 정의합니다.
- `gradlew`: Linux/macOS 플랫폼에서 Gradle 명령을 실행하는 래퍼 스크립트입니다.
- `gradlew.bat`: Windows 플랫폼에서 Gradle 명령을 실행하는 래퍼 스크립트입니다.

`gradle-wrapper.properties` 파일의 내용은 다음과 같습니다.

```properties
distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\://services.gradle.org/distributions/gradle-6.0.1-bin.zip
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
```

- `distributionBase`: Gradle 압축을 푼 뒤 저장되는 상위 디렉터리입니다.
- `distributionPath`: `distributionBase`가 지정한 디렉터리의 하위 디렉터리입니다. `distributionBase+distributionPath`가 Gradle 압축 해제 후 저장되는 실제 디렉터리입니다.
- `distributionUrl`: 지정한 버전의 Gradle 압축 파일 다운로드 주소입니다.
- `zipStoreBase`: Gradle 압축 파일을 다운로드한 뒤 저장하는 상위 디렉터리입니다.
- `zipStorePath`: `zipStoreBase`가 지정한 디렉터리의 하위 디렉터리입니다. `zipStoreBase+zipStorePath`가 Gradle 압축 파일의 저장 위치입니다.

### Gradle Wrapper 업데이트하기

Gradle Wrapper를 업데이트하는 방법은 2가지입니다.

1. `distributionUrl` 필드를 직접 수정한 뒤 Gradle 명령을 실행합니다.
2. `./gradlew wrapper --gradle-version [version]` 을 실행합니다.

다음 명령은 Gradle 버전을 9.5.1로 업그레이드합니다.

```shell
./gradlew wrapper --gradle-version 9.5.1
```

`gradle-wrapper.properties` 파일의 `distributionUrl` 속성도 함께 바뀝니다.

```properties
distributionUrl=https\://services.gradle.org/distributions/gradle-9.5.1-bin.zip
```

프로젝트에 Wrapper가 이미 생성되어 있다면, 일상적인 빌드에서는 로컬에 설치된 `gradle build`를 직접 쓰는 대신 `./gradlew build`를 우선 사용하세요. 그래야 팀원과 CI가 같은 Gradle 버전을 사용하게 됩니다.

### Gradle Wrapper 커스터마이징

Gradle에는 Wrapper Task가 이미 내장되어 있어서, Gradle Wrapper를 만들면 Gradle Wrapper의 속성 파일이 생성됩니다. 이 속성 파일은 Wrapper Task를 직접 설정해 조정할 수 있습니다. 예를 들어 다운로드할 Gradle 버전을 9.5.1로 바꾸고 싶다면 다음과 같이 설정합니다.

```groovy
tasks.wrapper {
    gradleVersion = '9.5.1'
}
```

Gradle 배포판 압축 파일의 다운로드 주소와 압축 해제 후 로컬 저장 경로 등도 설정할 수 있습니다.

```groovy
tasks.wrapper {
    gradleVersion = '9.5.1'
    distributionUrl = '../../gradle-9.5.1-bin.zip'
    distributionPath = 'wrapper/dists'
}
```

`distributionUrl` 속성은 로컬 프로젝트 디렉터리로 설정할 수도 있고 네트워크 주소로 설정할 수도 있습니다.

## Gradle Task

Gradle에서 Task는 빌드가 실행하는 하나의 작업 단위입니다.

Gradle 빌드는 Task를 기반으로 이루어집니다. 프로젝트를 실행하면 실제로는 Java 소스를 컴파일하는 Task, jar 파일을 생성하는 Task 같은 일련의 Task를 실행하는 것입니다.

Task는 다음과 같이 선언합니다(이 밖에도 몇 가지 선언 방식이 있습니다).

```groovy
// helloTask라는 이름의 Task 선언
task helloTask{
     doLast{
       println "Hello"
     }
}
```

Task를 만든 뒤에는 필요에 따라 Task에 서로 다른 Action을 추가할 수 있습니다. 위의 "doLast"는 큐의 끝에 Action을 추가합니다.

```groovy
 //Action 큐의 앞에 Action 추가
 Task doFirst(Action<? super Task> action);
 Task doFirst(Closure action);

 //Action 큐의 끝에 Action 추가
 Task doLast(Action<? super Task> action);
 Task doLast(Closure action);

 //모든 Action 삭제
 Task deleteAllActions();
```

하나의 Task에는 여러 Action이 있을 수 있으며, 큐의 앞에서부터 끝 방향으로 Action이 실행됩니다.

Action은 하나하나의 함수, 메서드를 나타내며, 각 Task는 여러 Action이 순서대로 이어진 실행 그래프입니다.

Task의 의존성을 선언하는 키워드는 `dependsOn`이며, 하나 이상의 의존성을 선언할 수 있습니다.

```groovy
task first {
 doLast {
        println "+++++first+++++"
    }
}
task second {
 doLast {
        println "+++++second+++++"
    }
}

// 여러 task 의존성 지정
task print(dependsOn :[second,first]) {
 doLast {
      logger.quiet "여러 task 의존성 지정"
    }
}

// 하나의 task 의존성 지정
task third(dependsOn : print) {
 doLast {
      println '+++++third+++++'
    }
}
```

Task를 실행하기 전에 그 Task가 의존하는 Task가 먼저 실행됩니다.

기본 Task를 설정할 수도 있습니다. 기본 Task는 스크립트에서 호출하지 않아도 실행됩니다.

```groovy
defaultTasks 'clean', 'run'

task clean {
    doLast {
        println 'Default Cleaning!'
    }
}

task run {
    doLast {
        println 'Default Running!'
    }
}
```

Gradle에는 copy(파일 복사), delete(파일 삭제) 같은 Task도 많이 내장되어 있습니다.

```groovy
task deleteFile(type: Delete) {
    delete "C:\\Users\\guide\\Desktop\\test"
}
```

## Gradle 플러그인

Gradle이 제공하는 것은 핵심 빌드 메커니즘이고, Gradle 플러그인은 이 메커니즘 위에서 동작하는 구체적인 빌드 로직입니다. 본질적으로는 `.gradle` 파일과 같습니다. Gradle 플러그인은 일련의 Task를 캡슐화해 실행하는 도구로 볼 수 있습니다.

Gradle 플러그인은 크게 두 가지로 나뉩니다.

- 스크립트 플러그인: 스크립트 플러그인은 일반 스크립트 파일이며, 다른 빌드 스크립트로 가져와 사용할 수 있습니다.
- 바이너리 플러그인 / 오브젝트 플러그인: 별도의 플러그인 모듈에 정의되며, 다른 모듈은 Plugin ID로 플러그인을 적용합니다. 이 방식이 배포와 재사용 측면에서 더 친화적이므로, 보통 접하는 Gradle 플러그인은 바이너리 플러그인 형태를 가리킵니다.

Gradle 플러그인과 .gradle 파일은 본질적으로 차이가 없고 `.gradle` 파일로도 Gradle 플러그인과 비슷한 기능을 구현할 수 있습니다. 하지만 Gradle 플러그인은 독립 모듈로 빌드 로직을 캡슐화하므로, 개발을 시작하는 단계에서나 사용하는 단계에서나 전반적인 경험이 더 좋습니다.

- **로직 재사용:** 같은 로직을 여러 유사한 프로젝트에 제공해 재사용하게 하여 비슷한 로직을 반복해서 유지보수하는 비용을 줄입니다. 물론 .gradle 파일로도 로직 재사용은 가능하지만 Gradle 플러그인이 캡슐화에 더 유리합니다.
- **컴포넌트 배포:** 플러그인을 Maven 저장소에 배포해 관리할 수 있으며, 다른 프로젝트는 플러그인 ID로 의존할 수 있습니다. 물론 .gradle 파일도 원격 경로에 두고 다른 프로젝트에서 참조할 수 있습니다.
- **빌드 설정:** Gradle 플러그인은 플러그인 확장(extension)을 선언해 설정 가능한 속성을 노출하고 커스터마이징 기능을 제공할 수 있습니다. 물론 .gradle 파일로도 가능하지만 구현이 더 번거롭습니다.

## Gradle 빌드 생명주기

Gradle 빌드의 생명주기는 **초기화 단계, 구성 단계**, **실행 단계**의 세 단계로 이루어집니다.

![](https://oss.javaguide.cn/github/javaguide/csdn/dadbdf59fccd9a2ebf60a2d018541e52.png)

초기화 단계와 구성 단계 사이, 구성 단계가 끝난 뒤, 실행 단계가 끝난 뒤에 각각 커스터마이징한 Hook을 추가할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/csdn/5c297ccc4dac83229ff3e19caee9d1d2.png)

### 초기화 단계

Gradle은 단일 프로젝트와 멀티 프로젝트 빌드를 모두 지원합니다. 초기화 단계에서 Gradle은 어떤 프로젝트가 빌드에 참여할지 결정하고, 각 프로젝트마다 [Project 인스턴스](https://docs.gradle.org/current/dsl/org.gradle.api.Project.html)를 생성합니다. 본질적으로는 `settings.gradle` 스크립트를 실행하여 전체 프로젝트에 Project 인스턴스가 몇 개 있는지 읽어 들이는 과정입니다.

### 구성 단계

구성 단계에서 Gradle은 각 프로젝트의 `build.gradle` 파일을 파싱하여, 실행할 Task의 부분집합을 만들고 Task 간의 관계를 결정합니다. 이는 실행 단계에서 순서대로 실행하기 위한 것이며, Task에 대한 초기 설정도 이때 수행합니다.

각 `build.gradle`은 하나의 Project 객체에 대응하며, 구성 단계에서 실행되는 코드에는 `build.gradle`의 각종 구문, 클로저, Task 안의 설정 구문이 포함됩니다.

구성 단계가 끝나면 Gradle은 Task의 의존 관계에 따라 **방향성 비순환 그래프(DAG)** 를 만듭니다.

### 실행 단계

실행 단계에서 Gradle은 구성 단계에서 만들고 설정한 실행할 Task의 부분집합에 따라 Task를 실행합니다.

## 참고 자료

- Gradle 공식 문서: <https://docs.gradle.org/current/userguide/userguide.html>
- Gradle 입문 튜토리얼(중국어 글): <https://www.imooc.com/wiki/gradlebase>
- Groovy 빠른 입문은 이 글 하나면 충분합니다(중국어 글): <https://cloud.tencent.com/developer/article/1358357>
- 【Gradle】Gradle 생명주기 상세 설명(중국어 글): <https://juejin.cn/post/7067719629874921508>
- 손에 잡히게 알려 주는 Gradle 플러그인 직접 만들기 — Gradle 시리즈(2)(중국어 글): <https://www.cnblogs.com/pengxurui/p/16281537.html>
- Gradle 삽질 가이드 -- Plugin, Task, 빌드 흐름 이해하기(중국어 글): <https://juejin.cn/post/6889090530593112077>
