---
title: Maven 모범 사례
description: Java 프로젝트에서 Maven을 사용할 때의 일반적인 모범 사례를 정리합니다. 표준 디렉터리 구조, 컴파일 버전, 의존성 관리, Profile, Maven Wrapper, CI 빌드, 플러그인 사용을 다룹니다.
category: 개발 도구
head:
  - - meta
    - name: keywords
      content: Maven 좌표,Maven 저장소,Maven 생명주기,Maven 멀티 모듈 관리,Maven Wrapper,의존성 관리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/maven/maven-best-practices.md

> 이 글은 JavaGuide가 번역하고 보완했으며, 원문 주소는 <https://medium.com/@AlexanderObregon/maven-best-practices-tips-and-tricks-for-java-developers-438eca03f72b> 입니다.

Maven은 널리 사용되는 Java 프로젝트 빌드 자동화 도구입니다. 빌드 과정을 단순화하고 의존성 관리를 도와줍니다. Maven에 대한 자세한 소개는 [Maven 핵심 개념 정리](tools--maven--maven-core-concepts.md) 글을 참고하세요.

이 글에서는 Maven의 기초 개념은 다루지 않고, 프로젝트에서 실수하기 쉬운 실천 문제인 디렉터리 구조, 컴파일 버전, 의존성 버전, 환경 설정, Wrapper, CI, 플러그인 관리를 중심으로 이야기합니다.

## Maven 표준 디렉터리 구조

Maven은 프로젝트 간 일관성을 유지하기 위해 표준 디렉터리 구조를 따릅니다. 이 구조를 따르면 다른 개발자가 우리 프로젝트를 더 쉽게 이해할 수 있습니다.

Maven 프로젝트의 표준 디렉터리 구조는 다음과 같습니다.

```groovy
src/
  main/
    java/
    resources/
  test/
    java/
    resources/
pom.xml
```

- `src/main/java`: 소스 코드 디렉터리
- `src/main/resources`: 리소스 파일 디렉터리
- `src/test/java`: 테스트 코드 디렉터리
- `src/test/resources`: 테스트 리소스 파일 디렉터리

이는 가장 단순한 Maven 프로젝트 디렉터리 예시일 뿐입니다. 실제 프로젝트에서는 프로젝트 규약에 따라 더 세분화하기도 합니다.

## Java 컴파일 버전을 명시적으로 지정하기

Maven이나 플러그인의 기본 컴파일 버전에 의존하지 말고, 프로젝트의 `pom.xml`에 대상 Java 버전을 명시적으로 선언해야 합니다. 최신 Java 프로젝트에서는 `maven.compiler.release`를 우선 사용하세요. 이는 `javac --release`에 대응하며, `source`와 `target`을 따로 설정하는 것보다 안전합니다.

참고로 `javac --release`는 JDK 9부터 제공됩니다. Maven Compiler Plugin 3.13.0 이상 버전에서는 JDK 8에서도 `maven.compiler.release`를 지원하며, 이를 `source`와 `target`으로 자동 변환합니다. 프로젝트가 아직 더 오래된 플러그인이나 빌드 환경을 사용한다면 `source`와 `target`을 명시적으로 설정하세요.

예를 들어 프로젝트를 Java 17로 컴파일해야 한다면 다음과 같이 작성합니다.

```xml
<properties>
  <maven.compiler.release>17</maven.compiler.release>
</properties>
```

Maven Compiler Plugin을 직접 설정해야 한다면 다음과 같이 쓸 수도 있습니다.

```xml
<build>
  <plugins>
    <plugin>
      <groupId>org.apache.maven.plugins</groupId>
      <artifactId>maven-compiler-plugin</artifactId>
      <version>3.15.0</version>
      <configuration>
        <release>17</release>
      </configuration>
    </plugin>
  </plugins>
</build>
```

`release` 값을 `1.8` 같은 예전 형식으로 쓰지 마세요. 예를 들어 Java 8은 `8`, Java 17은 `17`, Java 21은 `21`로 씁니다.

## 의존성 관계를 효과적으로 관리하기

Maven의 의존성 관리 시스템은 가장 강력한 기능 중 하나입니다. 부모 POM에서 `dependencyManagement`로 공통 의존성 버전을 정의하면, 여러 모듈이 각자 버전 번호를 따로 적는 일을 피할 수 있어 의존성 충돌 가능성이 줄어듭니다.

예를 들어 부모 모듈과 두 개의 하위 모듈 A, B가 있고 모든 모듈에서 JUnit 5를 사용하고 싶다면, 부모 모듈의 `pom.xml` 파일에서 `<dependencyManagement>`로 JUnit 버전을 정의할 수 있습니다.

```xml
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>5.10.2</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</dependencyManagement>
```

하위 모듈 A와 B의 `pom.xml` 파일에서는 JUnit의 `groupId`와 `artifactId`만 참조하면 됩니다.

```xml
<dependencies>
  <dependency>
    <groupId>org.junit.jupiter</groupId>
    <artifactId>junit-jupiter</artifactId>
  </dependency>
</dependencies>
```

Spring Boot, Spring Cloud처럼 이미 BOM을 제공하는 생태계에서는 공식 BOM을 먼저 import한 다음 업무 모듈에서는 구체적인 의존성 버전을 생략하세요. 이렇게 하면 "수작업으로 버전을 조합"하면서 생기는 호환성 문제를 줄일 수 있습니다.

## 환경별로 프로파일 사용하기

Maven 프로파일(Profile)을 사용하면 개발, 테스트, 운영 같은 환경별로 빌드 설정을 다르게 할 수 있습니다. `pom.xml` 파일에 프로파일을 정의하고 명령줄 파라미터로 활성화합니다.

```xml
<profiles>
  <profile>
    <id>development</id>
    <activation>
      <activeByDefault>true</activeByDefault>
    </activation>
    <properties>
      <environment>dev</environment>
    </properties>
  </profile>
  <profile>
    <id>production</id>
    <properties>
      <environment>prod</environment>
    </properties>
  </profile>
</profiles>
```

명령줄로 프로파일을 활성화합니다.

```bash
mvn clean install -P production
```

## pom.xml을 깔끔하고 체계적으로 유지하기

잘 정리된 `pom.xml` 파일은 유지보수하고 이해하기가 더 쉽습니다. 다음은 `pom.xml`을 깔끔하게 유지하기 위한 몇 가지 팁입니다.

- 비슷한 의존성과 플러그인을 묶어서 모아 둡니다.
- 주석을 사용해 특정 의존성이나 플러그인의 용도를 설명합니다.
- 공통 버전 번호는 `<properties>` 태그 안에 두거나, 부모 POM의 `dependencyManagement` / `pluginManagement`에서 일괄 관리합니다.

```xml
<properties>
  <junit.version>5.10.2</junit.version>
  <mockito.version>5.12.0</mockito.version>
</properties>
```

플러그인 버전도 명시적으로 선언하는 것이 좋습니다. Maven의 기본 플러그인 버전에 의존하면 Maven 버전이나 빌드 환경에 따라 동작이 달라질 수 있습니다.

## Maven Wrapper 사용하기

Maven Wrapper는 Maven을 관리하고 사용하기 위한 도구로, Maven이 미리 설치되어 있지 않아도 Maven 프로젝트를 실행하고 빌드할 수 있게 해 줍니다.

Maven 공식 문서는 Maven Wrapper를 다음과 같이 소개합니다.

> The Maven Wrapper is an easy way to ensure a user of your Maven build has everything necessary to run your Maven build.
>
> Maven Wrapper는 Maven 빌드의 사용자가 해당 빌드를 실행하는 데 필요한 모든 것을 갖추도록 보장하는 간단한 방법입니다.

Maven Wrapper는 빌드 과정에서 올바른 Maven 버전이 사용되도록 보장해 주어 매우 편리합니다. Maven Wrapper를 사용하려면 프로젝트 디렉터리에서 다음 명령을 실행하세요.

```bash
mvn wrapper:wrapper
```

이 명령은 프로젝트에 Maven Wrapper 파일을 생성합니다. 이제 `mvn` 대신 `./mvnw`(Windows에서는 `./mvnw.cmd`)를 사용해 Maven 명령을 실행할 수 있습니다.

팀 프로젝트에서는 `mvnw`, `mvnw.cmd`, `.mvn/wrapper/` 디렉터리를 커밋하는 것을 권장합니다. 그러면 새로 합류한 팀원이나 CI 환경이 지정된 버전의 Maven을 미리 설치하지 않아도, 프로젝트에 선언된 Maven 버전으로 빌드를 수행할 수 있습니다.

## 지속적 통합으로 빌드 자동화하기

Maven 프로젝트를 Jenkins나 GitHub Actions 같은 지속적 통합(CI) 시스템과 연동하면 코드를 자동으로 빌드, 테스트, 배포할 수 있습니다. CI는 문제를 조기에 발견하고 팀 전체에 일관된 빌드 흐름을 제공하는 데 도움이 됩니다. 다음은 Maven 프로젝트용 간단한 GitHub Actions 워크플로 예시입니다.

```yaml
name: Java CI with Maven

on: [push]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: "17"
          distribution: "temurin"
          cache: "maven"

      - name: Build with Maven
        run: ./mvnw -B clean verify
```

CI에서는 `clean verify`를 사용하는 것을 권장합니다. 테스트와 필요한 검증 절차를 실행하기 때문입니다. `install`은 빌드 산출물을 로컬 저장소에 설치하므로, 이후 단계가 실제로 로컬 설치 결과에 의존할 때만 사용하면 됩니다.

## Maven 플러그인으로 추가 기능 활용하기

Maven의 기능을 확장할 수 있는 플러그인이 많이 있습니다. 인기 있는 플러그인으로는 다음과 같은 것들이 있습니다(앞의 3개는 Maven이 자체 제공하는 플러그인이고 뒤의 3개는 서드파티 플러그인입니다).

- maven-surefire-plugin: 단위 테스트를 설정하고 실행합니다.
- maven-failsafe-plugin: 통합 테스트를 설정하고 실행합니다.
- maven-javadoc-plugin: Javadoc 형식의 프로젝트 문서를 생성합니다.
- maven-checkstyle-plugin: 코딩 표준과 모범 사례를 강제합니다.
- jacoco-maven-plugin: 단위 테스트 커버리지를 측정합니다.
- sonar-maven-plugin: 코드 품질을 분석합니다.
- ……

jacoco-maven-plugin 사용 예시:

```xml
<build>
  <plugins>
    <plugin>
      <groupId>org.jacoco</groupId>
      <artifactId>jacoco-maven-plugin</artifactId>
      <version>0.8.12</version>
      <executions>
        <execution>
          <goals>
            <goal>prepare-agent</goal>
          </goals>
        </execution>
        <execution>
          <id>generate-code-coverage-report</id>
          <phase>test</phase>
          <goals>
            <goal>report</goal>
          </goals>
        </execution>
      </executions>
    </plugin>
  </plugins>
</build>
```

기존 플러그인으로 요구 사항을 충족할 수 없다면 플러그인을 직접 만들 수도 있습니다.

사용 가능한 플러그인을 찾아보고 `pom.xml` 파일에 설정하여 개발 과정을 개선해 보세요.

## 정리

Maven에서 가장 중요한 것은 "프로젝트가 돌아가느냐"가 아니라, 팀이 로컬, CI, 배포 환경에서 일관된 빌드 방식을 사용하게 하는 것입니다. 실제 프로젝트에서는 다음 몇 가지를 우선 챙기길 권장합니다. 표준 디렉터리 구조를 사용하고, Java와 플러그인 버전을 명시적으로 선언하고, 부모 POM, BOM, `dependencyManagement`로 의존성 버전을 관리하고, Maven Wrapper를 커밋하고, CI에서 JDK와 Maven 빌드 명령을 고정합니다.
