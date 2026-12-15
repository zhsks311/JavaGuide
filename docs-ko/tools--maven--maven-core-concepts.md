---
title: Maven 핵심 개념 정리
description: Apache Maven은 본질적으로 소프트웨어 프로젝트 관리 및 이해 도구입니다. 프로젝트 객체 모델(Project Object Model, POM)이라는 개념을 바탕으로, 하나의 중심 정보로부터 프로젝트의 빌드, 리포트, 문서를 관리할 수 있습니다.
category: 개발 도구
head:
  - - meta
    - name: keywords
      content: Maven 좌표,Maven 저장소,Maven 생명주기,Maven 멀티 모듈 관리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/maven/maven-core-concepts.md

> 이 부분은 주로 Maven 공식 문서를 바탕으로 정리하되 일부를 덜어내고 비교적 중요한 부분만 남겼습니다. 실전 내용은 다루지 않고 중요한 개념 위주로 소개합니다.

## Maven 소개

[Maven](https://github.com/apache/maven) 공식 문서는 Maven을 다음과 같이 소개합니다.

> Apache Maven is a software project management and comprehension tool. Based on the concept of a project object model (POM), Maven can manage a project's build, reporting and documentation from a central piece of information.
>
> Apache Maven은 본질적으로 소프트웨어 프로젝트 관리 및 이해 도구입니다. 프로젝트 객체 모델(Project Object Model, POM)이라는 개념을 바탕으로, Maven은 하나의 중심 정보로부터 프로젝트의 빌드, 리포트, 문서를 관리할 수 있습니다.

**POM이란 무엇일까요?** 모든 Maven 프로젝트에는 루트 디렉터리에 `pom.xml` 파일이 있으며, 여기에는 프로젝트 빌드 생명주기에 대한 상세 정보가 담겨 있습니다. `pom.xml` 파일을 통해 프로젝트의 좌표, 프로젝트 의존성, 프로젝트 정보, 플러그인 정보 등의 설정을 정의할 수 있습니다.

개발자에게 Maven의 주된 역할은 다음 3가지입니다.

1. **프로젝트 빌드**: 표준적이고 크로스 플랫폼인 자동화 프로젝트 빌드 방식을 제공합니다.
2. **의존성 관리**: 프로젝트가 의존하는 리소스(jar 파일)를 편리하고 빠르게 관리하고, 리소스 간 버전 충돌 문제를 피할 수 있게 합니다.
3. **통일된 개발 구조**: 표준적이고 통일된 프로젝트 구조를 제공합니다.

Maven의 기본 사용법은 여기서 소개하지 않습니다. 공식 사이트의 5분 만에 시작하는 Maven 튜토리얼인 [Maven in 5 Minutes](https://maven.apache.org/guides/getting-started/maven-in-five-minutes.html)를 읽어 보시길 권합니다.

## Maven 좌표

프로젝트에서 의존하는 서드파티 라이브러리와 플러그인을 통틀어 아티팩트(구성 요소)라고 합니다. 각 아티팩트는 Maven 좌표로 고유하게 식별할 수 있으며, 좌표 요소는 다음과 같습니다.

- **groupId**(필수): 현재 Maven 프로젝트가 속한 조직 또는 회사를 정의합니다. groupId는 보통 여러 구간으로 나뉘며, 일반적으로 첫 번째 구간은 도메인, 두 번째 구간은 회사 이름입니다. 도메인은 다시 org, com, cn 등으로 나뉘는데, org는 비영리 조직, com은 상업 조직, cn은 중국을 뜻합니다. apache 오픈소스 커뮤니티의 tomcat 프로젝트를 예로 들면, 이 프로젝트의 groupId는 org.apache이고, 도메인은 org(tomcat이 비영리 프로젝트이므로), 회사 이름은 apache이며, artifactId는 tomcat입니다.
- **artifactId**(필수): 현재 Maven 프로젝트의 이름을 정의하며, 프로젝트의 고유 식별자로서 프로젝트 루트 디렉터리의 이름에 대응합니다.
- **version**(필수): Maven 프로젝트의 현재 버전을 정의합니다.
- **packaging**(선택): Maven 프로젝트의 패키징 방식(예: jar, war...)을 정의하며, 기본값은 jar입니다.
- **classifier**(선택): 같은 POM에서 빌드했지만 내용이 다른 아티팩트를 구분하는 데 흔히 쓰입니다. 임의의 문자열이 될 수 있으며 버전 번호 뒤에 붙습니다.

올바른 좌표만 제공하면 Maven 저장소에서 해당 아티팩트를 찾아 사용할 수 있습니다.

예를 들어 알리바바가 오픈소스로 공개한 EasyExcel을 추가하는 경우는 다음과 같습니다.

```xml
<dependency>
    <groupId>com.alibaba</groupId>
    <artifactId>easyexcel</artifactId>
    <version>3.1.1</version>
</dependency>
```

<https://mvnrepository.com/> 사이트에서 사용 가능한 거의 모든 아티팩트를 찾을 수 있습니다. 프로젝트가 Maven을 빌드 도구로 사용한다면 이 사이트를 자주 접하게 될 것입니다.

![Maven 저장소](https://oss.javaguide.cn/github/javaguide/tools/maven/mvnrepository.com.png)

## Maven 의존성

Maven으로 빌드해서 만들어진 아티팩트(예: Jar 파일)를 다른 프로젝트가 참조한다면, 그 아티팩트는 다른 프로젝트의 의존성이 됩니다.

### 의존성 설정

**설정 예시**:

```xml
<project>
    <dependencies>
        <dependency>
            <groupId></groupId>
            <artifactId></artifactId>
            <version></version>
            <type>...</type>
            <scope>...</scope>
            <optional>...</optional>
            <exclusions>
                <exclusion>
                  <groupId>...</groupId>
                  <artifactId>...</artifactId>
                </exclusion>
          </exclusions>
        </dependency>
      </dependencies>
</project>
```

**설정 설명**:

- dependencies: 하나의 pom.xml 파일에는 이 태그가 하나만 존재할 수 있으며, 의존성을 관리하는 최상위 태그입니다.
- dependency: dependencies 태그 안에 들어가며 여러 개를 둘 수 있습니다. 각각 프로젝트의 의존성 하나를 나타냅니다.
- groupId, artifactId, version(필수): 의존성의 기본 좌표입니다. 어떤 의존성이든 기본 좌표가 가장 중요하며, Maven은 좌표를 가지고 필요한 의존성을 찾습니다. 이 요소들의 구체적인 의미는 위에서 설명했으므로 여기서는 반복하지 않습니다.
- type(선택): 의존성의 유형으로, 프로젝트 좌표에서 정의한 packaging에 대응합니다. 대부분의 경우 이 요소를 선언할 필요가 없으며 기본값은 jar입니다.
- scope(선택): 의존성의 범위이며 기본값은 compile입니다.
- optional(선택): 의존성이 선택적인지 표시합니다.
- exclusions(선택): 전이 의존성을 제외하는 데 쓰이며, 예를 들어 jar 충돌을 해결할 때 사용합니다.

### 의존성 범위

**classpath**는 `.class` 파일이 위치한 경로를 지정하는 데 쓰이며, 클래스 로더는 이 경로에서 필요한 `.class` 파일을 메모리로 로딩합니다.

Maven에는 컴파일, 테스트 실행, 실제 실행에 대해 세 가지 서로 다른 classpath가 있습니다.

- **컴파일 classpath**: 메인 코드를 컴파일할 때 유효합니다.
- **테스트 classpath**: 테스트 코드를 컴파일하고 실행할 때 유효합니다.
- **실행 classpath**: 프로젝트가 실행될 때 유효합니다.

Maven의 의존성 범위는 다음과 같습니다.

- **compile**: 컴파일 의존성 범위(기본값)입니다. 이 범위를 사용하면 컴파일, 테스트, 실행 모두에서 유효하며, 즉 컴파일, 테스트, 실행 시에 해당 의존성 Jar가 모두 필요합니다.
- **test**: 테스트 의존성 범위입니다. 이름 그대로 테스트에만 사용할 수 있고, 프로젝트를 컴파일하거나 실행할 때는 이런 의존성을 사용할 수 없습니다. 대표적인 예가 JUnit으로, 테스트 코드를 컴파일하고 실행할 때만 필요합니다.
- **provided**: 이 의존성 범위는 컴파일과 테스트에는 유효하지만 실행 시에는 유효하지 않습니다. 예를 들어 `servlet-api.jar`는 Tomcat에서 이미 제공하므로 컴파일 시점에만 제공되면 됩니다.
- **runtime**: 런타임 의존성 범위입니다. 테스트와 실행에는 유효하지만 메인 코드를 컴파일할 때는 유효하지 않습니다. 대표적인 예가 JDBC 드라이버 구현체입니다.
- **system**: 시스템 의존성 범위입니다. system 범위의 의존성을 사용할 때는 반드시 systemPath 요소로 의존성 파일의 경로를 명시적으로 지정해야 하며, Maven 저장소를 통한 해석에 의존하지 않기 때문에 빌드의 이식성이 떨어질 수 있습니다.

### 전이 의존성

### 의존성 충돌

**1. Maven에서는 같은 groupId와 같은 artifactId 아래에서 하나의 version만 사용할 수 있습니다.**

```xml
<dependency>
    <groupId>in.hocg.boot</groupId>
    <artifactId>mybatis-plus-spring-boot-starter</artifactId>
    <version>1.0.48</version>
</dependency>
<!-- 1.0.49 버전의 의존성만 사용됩니다 -->
<dependency>
    <groupId>in.hocg.boot</groupId>
    <artifactId>mybatis-plus-spring-boot-starter</artifactId>
    <version>1.0.49</version>
</dependency>
```

같은 종류이지만 버전이 다른 의존성이 하나의 pom 파일에 존재하면, 나중에 선언한 의존성만 추가됩니다.

**2. 프로젝트의 두 의존성이 어떤 의존성을 동시에 가져오는 경우.**

예를 들어 프로젝트에 다음과 같은 의존 관계가 있다고 해 보겠습니다.

```plain
의존 경로 1: A -> B -> C -> X(1.0)
의존 경로 2: A -> D -> X(2.0)
```

이 두 의존 경로에는 서로 다른 두 버전의 X가 있습니다. 의존성 중복을 피하기 위해 Maven은 그중 하나만 골라 해석합니다.

**Maven은 어느 버전의 X를 해석해서 사용할까요?**

Maven은 이런 문제를 만나면 **경로가 가장 짧은 쪽 우선**과 **선언 순서 우선**이라는 두 가지 원칙을 따릅니다. 이 문제를 해결하는 과정을 **Maven 의존성 조정(dependency mediation)** 이라고도 합니다.

**경로가 가장 짧은 쪽 우선**

```plain
의존 경로 1: A -> B -> C -> X(1.0) // dist = 3
의존 경로 2: A -> D -> X(2.0) // dist = 2
```

의존 경로 2의 경로가 가장 짧으므로 X(2.0)이 해석되어 사용됩니다.

하지만 보시다시피 경로가 가장 짧은 쪽 우선 원칙은 만능이 아닙니다. 아래처럼 경로 길이가 같은 경우에는 이 원칙만으로 해결할 수 없습니다.

```plain
의존 경로 1: A -> B -> X(1.0) // dist = 2
의존 경로 2: A -> D -> X(2.0) // dist = 2
```

그래서 Maven은 선언 순서 우선 원칙도 정의해 두었습니다.

의존성 조정의 첫 번째 원칙으로는 모든 문제를 해결할 수 없습니다. 예를 들어 A->B->Y(1.0), A->C->Y(2.0) 같은 의존 관계에서는 Y(1.0)과 Y(2.0)의 의존 경로 길이가 둘 다 2로 같습니다. Maven은 의존성 조정의 두 번째 원칙을 정의했습니다.

**선언 순서 우선**

의존 경로 길이가 같다는 전제에서는 `pom.xml`에 의존성을 선언한 순서가 어느 쪽이 해석되어 사용될지를 결정하며, 가장 앞에 있는 의존성이 이깁니다. 이 예에서 B의 의존성이 D보다 먼저 선언되었다면 X(1.0)이 해석되어 사용됩니다.

```xml
<!-- A pom.xml -->
<dependencies>
    ...
    dependency B
    ...
    dependency D
</dependencies>
```

### 의존성 제외

Maven만으로 의존성 조정을 하는 방식은 많은 경우에 적합하지 않아서, 직접 의존성을 제외해야 합니다.

예를 들어 현재 프로젝트에 다음과 같은 의존 관계가 있다고 해 보겠습니다.

```plain
의존 경로 1: A -> B -> C -> X(1.5) // dist = 3
의존 경로 2: A -> D -> X(1.0) // dist = 2
```

경로가 가장 짧은 쪽 우선 원칙에 따라 X(1.0)이 해석되어 사용됩니다. 즉 실제로는 1.0 버전의 X를 쓰게 됩니다.

하지만!!! 이렇게 되면 문제가 생깁니다. C 의존성이 1.5 버전의 X에만 있는 클래스를 사용한다면 프로젝트를 실행할 때 `NoClassDefFoundError` 오류가 발생합니다. C 의존성이 1.5 버전의 X에만 있는 메서드를 사용한다면 프로젝트를 실행할 때 `NoSuchMethodError` 오류가 발생합니다.

이제 Maven 프로젝트에서 왜 `NoClassDefFoundError`와 `NoSuchMethodError` 오류가 자주 나는지 아시겠죠?

**어떻게 해결할까요?** `exclusion` 태그로 X(1.0)을 직접 제외할 수 있습니다.

```xml
<dependency>
    ......
    <exclusions>
      <exclusion>
        <artifactId>x</artifactId>
        <groupId>org.apache.x</groupId>
      </exclusion>
    </exclusions>
</dependency>
```

일반적으로 의존성 충돌을 해결할 때는 버전이 더 높은 쪽을 우선 남깁니다. 대부분의 jar는 업그레이드할 때 하위 호환성을 지키기 때문입니다.

만약 높은 버전이 낮은 버전의 일부 클래스나 메서드를 수정했다면 높은 버전을 그대로 남겨서는 안 되고, 상위 의존성을 개선하는 방법, 예를 들어 상위 의존성의 버전을 올리는 방법을 고려해야 합니다.

위의 예를 다시 보겠습니다.

```plain
의존 경로 1: A -> B -> C -> X(1.5) // dist = 3
의존 경로 2: A -> D -> X(1.0) // dist = 2
```

1.5 버전의 X를 남겼는데 이 버전의 X가 1.0 버전에 있던 일부 클래스를 삭제했다고 해 보겠습니다. 이럴 때는 D의 버전을 X와 호환되는 버전으로 올리는 것을 고려할 수 있습니다.

## Maven 저장소

Maven 세계에서는 의존성, 플러그인, 프로젝트 빌드의 산출물 등 모든 것을 **아티팩트**라고 부를 수 있습니다.

좌표와 의존성은 Maven 세계에서 아티팩트를 논리적으로 표현하는 방식이고, 아티팩트의 물리적 표현은 파일입니다. Maven은 저장소를 통해 이러한 파일을 일괄 관리합니다. 모든 아티팩트는 좌표 한 세트로 고유하게 식별됩니다. 저장소가 있으므로 아티팩트를 수동으로 추가할 필요 없이, 아티팩트의 좌표만 주면 Maven 저장소에서 해당 아티팩트를 찾을 수 있습니다.

Maven 저장소는 다음과 같이 나뉩니다.

- **로컬 저장소**: Maven을 실행하는 컴퓨터의 디렉터리로, 원격에서 다운로드한 아티팩트를 캐시하고 아직 배포되지 않은 임시 아티팩트를 포함합니다. `settings.xml` 파일에서 Maven의 로컬 저장소 경로 설정을 볼 수 있으며, 기본 로컬 저장소 경로는 `${user.home}/.m2/repository`입니다.
- **원격 저장소**: 공식 또는 다른 조직이 운영하는 Maven 저장소입니다.

Maven 원격 저장소는 다음과 같이 나눌 수 있습니다.

- **중앙 저장소**: Maven 커뮤니티가 운영하는 저장소로, 대부분의 오픈소스 소프트웨어 패키지가 들어 있으며 Maven의 기본 설정이라 개발자가 따로 설정할 필요가 없습니다. 또한 검색의 편의를 위해 [검색 주소](https://central.sonatype.com/)도 제공하므로, 개발자는 이 주소에서 필요한 아티팩트의 좌표를 더 빠르게 검색할 수 있습니다.
- **사설 저장소(Private Server)**: 사설 저장소는 특수한 원격 Maven 저장소로, 사내 네트워크(LAN)에 구축한 저장소 서비스입니다. 보통 인터넷 원격 저장소의 미러로 설정되어 LAN 안의 Maven 사용자들이 사용합니다.
- **기타 공개 저장소**: 접근 속도를 높이기 위해(예: 알리바바 클라우드 Maven 미러 저장소) 또는 일부 아티팩트가 중앙 저장소에 없어서 운영되는 공개 저장소도 있습니다.

Maven 의존성 패키지를 찾는 순서는 다음과 같습니다.

1. 먼저 로컬 저장소에서 찾고, 있으면 바로 사용합니다.
2. 로컬 저장소에 없으면 원격 저장소에서 찾아 패키지를 로컬 저장소로 다운로드합니다.
3. 원격 저장소에서도 찾지 못하면 오류가 발생합니다.

## Maven 생명주기

Maven의 생명주기는 모든 빌드 과정을 추상화하고 통일하기 위한 것으로, 프로젝트의 정리, 초기화, 컴파일, 테스트, 패키징, 통합 테스트, 검증, 배포, 사이트 생성 등 거의 모든 빌드 단계를 포함합니다.

Maven은 `META-INF/plexus/components.xml`에 3개의 생명주기를 정의합니다.

- `default` 생명주기
- `clean` 생명주기
- `site` 생명주기

이 생명주기들은 서로 독립적이며, 각 생명주기는 여러 단계(phase)를 포함합니다. 그리고 이 단계들은 순서가 있어서, 뒤쪽 단계는 앞쪽 단계에 의존합니다. 어떤 단계를 실행하면 그 앞의 단계들이 먼저 실행됩니다.

Maven 생명주기를 실행하는 명령 형식은 다음과 같습니다.

```bash
mvn 단계 [단계2] ...[단계n]
```

### default 생명주기

`default` 생명주기는 어떤 플러그인과도 연결되지 않은 상태로 정의되며, 애플리케이션을 빌드하는 Maven의 주요 생명주기로서 총 23개의 단계를 포함합니다.

```xml
<phases>
  <!-- 프로젝트가 올바른지, 빌드 과정을 완료하는 데 필요한 모든 정보가 있는지 검증 -->
  <phase>validate</phase>
  <!-- 속성 설정 등 초기 상태를 구성 -->
  <phase>initialize</phase>
  <!-- 컴파일 단계에 포함할 소스 코드를 생성 -->
  <phase>generate-sources</phase>
  <!-- 소스 코드를 처리 -->
  <phase>process-sources</phase>
  <!-- 패키지에 포함할 리소스를 생성 -->
  <phase>generate-resources</phase>
  <!-- 리소스를 대상 디렉터리로 복사하고 처리하여 패키징 단계를 준비 -->
  <phase>process-resources</phase>
  <!-- 프로젝트의 소스 코드를 컴파일  -->
  <phase>compile</phase>
  <!-- 컴파일로 생성된 파일을 후처리. 예: Java 클래스의 바이트코드 향상/최적화 -->
  <phase>process-classes</phase>
  <!-- 컴파일 단계에 포함할 테스트 소스 코드를 생성 -->
  <phase>generate-test-sources</phase>
  <!-- 테스트 소스 코드를 처리 -->
  <phase>process-test-sources</phase>
  <!-- 컴파일 단계에 포함할 테스트 리소스를 생성 -->
  <phase>generate-test-resources</phase>
  <!-- 테스트 리소스 파일을 처리 -->
  <phase>process-test-resources</phase>
  <!-- 테스트 소스 코드를 컴파일 -->
  <phase>test-compile</phase>
  <!-- 테스트 코드 파일에서 컴파일되어 생성된 파일을 처리 -->
  <phase>process-test-classes</phase>
  <!-- 적절한 단위 테스트 프레임워크(JUnit 등)를 사용해 테스트를 실행 -->
  <phase>test</phase>
  <!-- 실제 패키징 전에 패키징을 준비하기 위해 필요한 작업을 수행 -->
  <phase>prepare-package</phase>
  <!-- 컴파일된 코드를 JAR, WAR, EAR 파일 같은 배포 가능한 형식으로 패키징 -->
  <phase>package</phase>
  <!-- 통합 테스트를 실행하기 전에 필요한 작업을 수행. 예: 필요한 환경 설정 -->
  <phase>pre-integration-test</phase>
  <!-- 필요하면 패키지를 통합 테스트를 실행할 수 있는 환경에 배포하고 처리 -->
  <phase>integration-test</phase>
  <!-- 통합 테스트 실행 후 필요한 작업을 수행. 예: 환경 정리  -->
  <phase>post-integration-test</phase>
  <!-- 패키지가 유효하고 품질 기준을 충족하는지 검증하는 검사를 실행 -->
  <phase>verify</phase>
  <!-- 패키지를 로컬 저장소에 설치하여 로컬의 다른 프로젝트가 의존성으로 사용할 수 있게 함 -->
  <phase>install</phase>
  <!-- 최종 프로젝트 패키지를 원격 저장소로 복사하여 다른 개발자 및 프로젝트와 공유 -->
  <phase>deploy</phase>
</phases>
```

앞에서 말한 단계 간 의존 관계 원리에 따라, `mvn test` 명령을 실행하면 validate부터 test까지 모든 단계가 실행됩니다. 테스트를 실행할 때 프로젝트 코드가 자동으로 컴파일되는 이유가 바로 이것입니다.

### clean 생명주기

clean 생명주기의 목적은 프로젝트를 정리하는 것이며, 총 3개의 단계를 포함합니다.

1. pre-clean
2. clean
3. post-clean

```xml
<phases>
  <!--  clean 전에 완료해야 하는 작업을 실행 -->
  <phase>pre-clean</phase>
  <!--  이전 빌드에서 생성된 모든 파일을 제거 -->
  <phase>clean</phase>
  <!--  clean 직후에 완료해야 하는 작업을 실행 -->
  <phase>post-clean</phase>
</phases>
<default-phases>
  <clean>
    org.apache.maven.plugins:maven-clean-plugin:2.5:clean
  </clean>
</default-phases>
```

앞에서 말한 단계 간 의존 관계 원리에 따라, `mvn clean`을 실행하면 clean 생명주기의 pre-clean과 clean 단계가 실행됩니다.

### site 생명주기

site 생명주기의 목적은 프로젝트 사이트를 만들고 배포하는 것이며, 총 4개의 단계를 포함합니다.

1. pre-site
2. site
3. post-site
4. site-deploy

```xml
<phases>
  <!--  사이트 문서를 생성하기 전에 완료해야 하는 작업을 실행 -->
  <phase>pre-site</phase>
  <!--  프로젝트의 사이트 문서를 생성 -->
  <phase>site</phase>
  <!--  사이트 문서를 생성한 뒤 완료해야 하는 작업을 실행하고 배포를 준비 -->
  <phase>post-site</phase>
  <!--  생성된 사이트 문서를 특정 서버에 배포 -->
  <phase>site-deploy</phase>
</phases>
<default-phases>
  <site>
    org.apache.maven.plugins:maven-site-plugin:3.3:site
  </site>
  <site-deploy>
    org.apache.maven.plugins:maven-site-plugin:3.3:deploy
  </site-deploy>
</default-phases>
```

Maven은 `pom.xml`에 담긴 정보를 바탕으로 보기 좋은 사이트를 자동으로 생성할 수 있어, 팀 내 소통과 프로젝트 정보 공개에 편리합니다.

## Maven 플러그인

Maven은 본질적으로 플러그인 실행 프레임워크이며, 모든 실행 과정은 플러그인이 하나하나 독립적으로 수행합니다. 우리가 일상적으로 사용하는 install, clean, deploy 같은 명령도 내부적으로는 각각 하나의 Maven 플러그인입니다. Maven의 핵심 플러그인은 공식 문서 <https://maven.apache.org/plugins/index.html> 를 참고하세요.

로컬 기본 플러그인 경로: `${user.home}/.m2/repository/org/apache/maven/plugins`

![](https://oss.javaguide.cn/github/javaguide/tools/maven/maven-plugins.png)

Maven에 포함된 플러그인 외에도 서드파티가 제공하는 플러그인이 있습니다. 예를 들어 단위 테스트 커버리지 플러그인 jacoco-maven-plugin, 개발 중 코드에서 규범에 맞지 않는 부분을 찾아 주는 maven-checkstyle-plugin, 코드 품질을 분석하는 sonar-maven-plugin 등이 있습니다. 또한 필요에 따라 플러그인을 직접 만들 수도 있습니다.

jacoco-maven-plugin 사용 예시:

```xml
<build>
  <plugins>
    <plugin>
      <groupId>org.jacoco</groupId>
      <artifactId>jacoco-maven-plugin</artifactId>
      <version>0.8.8</version>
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

Maven 플러그인은 작업(task)의 모음으로 이해할 수 있습니다. 사용자는 명령줄에서 특정 플러그인의 작업을 직접 실행할 수도 있고, 플러그인 작업을 빌드 생명주기에 연결해 생명주기와 함께 실행되게 할 수도 있습니다.

Maven 플러그인은 다음 두 가지 유형으로 나뉩니다.

- **Build plugins**: 빌드 시에 실행됩니다.
- **Reporting plugins**: 사이트 생성 과정에서 실행됩니다.

## Maven 멀티 모듈 관리

멀티 모듈 관리란 간단히 말해 하나의 프로젝트를 여러 모듈로 나누고, 각 모듈이 단일 기능의 구현만 담당하게 하는 것입니다. 눈에 보이는 모습은 하나의 Maven 프로젝트 안에 `pom.xml` 파일이 하나만 있는 것이 아니라 여러 디렉터리에 여러 `pom.xml` 파일이 있고, 이를 통해 멀티 모듈 관리를 구현하는 것입니다.

멀티 모듈 관리는 프로젝트 개발과 관리를 더 편하게 해 줄 뿐 아니라 다음과 같은 장점도 있습니다.

1. 코드 간 결합도를 낮춥니다(클래스 수준의 결합에서 jar 수준의 결합으로 끌어올림).
2. 중복을 줄이고 재사용성을 높입니다.
3. 각 모듈은 스스로를 설명할 수 있습니다(모듈 이름이나 모듈 문서를 통해).
4. 모듈이 코드 경계의 구분도 규범화해 주므로, 개발자는 모듈을 통해 자신이 담당하는 내용을 쉽게 파악할 수 있습니다.

멀티 모듈 관리에서는 하나의 부모 모듈이 있고 나머지는 모두 하위 모듈입니다. 부모 모듈에는 보통 `pom.xml` 하나만 있고 다른 내용은 없습니다. 부모 모듈의 `pom.xml`에서는 일반적으로 각 의존성의 버전 번호, 포함하는 하위 모듈, 플러그인 목록만 정의합니다. 다만 의존성이 특정 하위 프로젝트에서만 사용된다면 그 하위 프로젝트의 pom.xml에 직접 추가하여 부모 pom이 지나치게 비대해지는 것을 막을 수 있다는 점에 유의하세요.

아래 그림처럼 Dubbo 프로젝트는 dubbo-common(공통 로직 모듈), dubbo-remoting(원격 통신 모듈), dubbo-rpc(원격 호출 모듈) 같은 여러 하위 모듈로 나뉘어 있습니다.

![](https://oss.javaguide.cn/github/javaguide/tools/maven/dubbo-maven-multi-module.png)

## 추천 글

- [보안 담당자가 설명하는 Maven 간접 의존성 시나리오의 중재 메커니즘 - 알리바바 개발자 - 2022](https://mp.weixin.qq.com/s/flniMiP-eu3JSBnswfd_Ew) (중국어 글)
- [Java 빌드 도구를 효율적으로 사용하기 | Maven 편 - 알리바바 개발자 - 2022](https://mp.weixin.qq.com/s/Wvq7t2FC58jaCh4UFJ6GGQ) (중국어 글)
- [보안 담당자가 들려주는 Maven 리패키징 이야기 - 알리바바 개발자 - 2022](https://mp.weixin.qq.com/s/xsJkB0onUkakrVH0wejcIg) (중국어 글)

## 참고 자료

- 《Maven 실전》(중국어 도서)
- Introduction to Repositories - Maven 공식 문서: <https://maven.apache.org/guides/introduction/introduction-to-repositories.html>
- Introduction to the Build Lifecycle - Maven 공식 문서: <https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html#Lifecycle_Reference>
- Maven 의존성 범위(중국어 글): <https://www.mvnbook.com/maven-dependency.html>
- Maven 의존성 충돌 해결은 이 글 하나면 충분합니다!(중국어 글): <https://www.cnblogs.com/qdhxhz/p/16363532.html>
- Multi-Module Project with Maven: <https://www.baeldung.com/maven-multi-module>
