---
title: Spring Boot의 JAR은 왜 바로 실행될 수 있을까?
description: java -jar, Main-Class, Start-Class, BOOT-INF, Spring Boot Loader를 통해 실행 가능한 JAR의 패키징과 시작 메커니즘을 설명하고, 내장 컨테이너와 자동 구성의 역할을 구분합니다.
category: 프레임워크
tag:
  - Spring Boot
  - Java
head:
  - - meta
    - name: keywords
      content: Spring Boot,실행 가능한 JAR,java -jar,JarLauncher,Main-Class,Start-Class,BOOT-INF,repackage
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/spring-boot-executable-jar.md

**Spring Boot 실행 가능한 JAR의 핵심은 매니페스트에 지정된 시작 진입점과, 중첩된 의존성을 로드할 수 있는 Boot Loader입니다.** 내장 Tomcat은 HTTP 서비스를 제공하며 Web 애플리케이션이 시작된 이후의 구성 요소 중 하나일 뿐입니다. Web 컨테이너가 없는 커맨드라인 애플리케이션도 똑같이 패키징해서 실행할 수 있습니다.

## 일반 JAR도 java -jar로 실행할 수 있을까?

가능합니다. JAR은 아카이브 형식일 뿐, Spring Boot 전용 형식이 아닙니다. `java -jar app.jar`를 사용하면 Java 런처가 `META-INF/MANIFEST.MF`의 `Main-Class`를 읽어 해당 진입점을 호출합니다. 일반 애플리케이션도 대상 JDK 요구 사항에 맞는 진입점을 제공하고 의존성을 로드할 수 있게 해 두면 이렇게 시작할 수 있습니다. 자세한 내용은 [Java 17의 java 명령 문서](https://docs.oracle.com/en/java/javase/17/docs/specs/man/java.html)를 참고하세요.

Boot가 추가로 해결하는 것은 의존성을 애플리케이션과 함께 배포하는 방법과, 바깥쪽 JAR 안에서 의존성을 로드하는 방법입니다. 표준 Java 클래스 로딩 메커니즘은 JAR 내부에 있는 다른 JAR을 자동으로 재귀 로드하지 않으므로, 의존성 파일을 압축 파일 안에 복사해 넣는 것만으로는 충분하지 않습니다.

## Boot 실행 가능한 JAR 안에는 무엇이 있을까?

다음은 일반적인 Boot Loader 레이아웃이며, 일부 파일은 생략했습니다.

```text
app.jar
├── META-INF/MANIFEST.MF
├── org/springframework/boot/loader/...
└── BOOT-INF/
    ├── classes/
    │   ├── com/example/Application.class
    │   ├── application.yml
    │   └── static/...
    └── lib/
        ├── spring-context-*.jar
        └── other-dependency-*.jar
```

애플리케이션 클래스와 클래스패스 리소스는 `BOOT-INF/classes/`에 있고, 의존성은 여전히 독립된 JAR 형태로 `BOOT-INF/lib/`에 들어 있으며, Loader 클래스는 바깥쪽 JAR에서 바로 로드할 수 있는 위치에 놓입니다. 의존성을 모두 풀어서 하나의 클래스 파일 집합으로 합치지 않는다는 점이 흔히 쓰는 shaded JAR 방식과 다릅니다. 자세한 내용은 [Spring Boot 중첩 JAR 명세](https://docs.spring.io/spring-boot/specification/executable-jar/nested-jars.html)를 참고하세요.

## Main-Class와 Start-Class는 어떻게 다를까?

Spring Boot 3.2에서 기본으로 도입된 새 Loader를 사용하면, 매니페스트의 두 필드는 다음과 같습니다.

```text
Main-Class: org.springframework.boot.loader.launch.JarLauncher
Start-Class: com.example.Application
```

- **Main-Class**: Java 런처가 가장 먼저 호출하는 부트스트랩 클래스입니다.
- **Start-Class**: Boot Launcher가 최종적으로 호출할 애플리케이션 메인 클래스입니다.

이전 버전 Loader의 일반적인 진입점은 `org.springframework.boot.loader.JarLauncher`로, 중간에 `launch` 패키지가 없습니다. Spring Boot 3.2에서 Loader를 다시 작성하면서 기본 진입 클래스 이름이 바뀌었으므로, 문제를 조사할 때는 실제 빌드 산출물의 매니페스트를 기준으로 삼아야 합니다. 자세한 내용은 [Spring Boot 3.2 릴리스 노트](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.2-Release-Notes)를 참고하세요.

`Start-Class`는 Boot가 사용하는 메타데이터이며, Java 런처가 자동으로 인식하는 애플리케이션 진입점이 아닙니다. `@SpringBootApplication`도 매니페스트의 진입점 설정을 대신할 수 없습니다.

## java -jar에서 애플리케이션 시작까지 어떤 과정을 거칠까?

1. Java 런처가 `Main-Class`를 읽고 `JarLauncher`를 실행합니다.
2. Launcher가 Boot 레이아웃에 따라 애플리케이션 클래스와 중첩 의존성의 로드 경로를 구성하고, 그에 맞는 클래스 로더를 생성합니다.
3. Launcher가 `Start-Class`를 읽어 애플리케이션 메인 클래스를 로드하고 그 `main` 메서드를 호출합니다.
4. 애플리케이션 메인 클래스는 보통 `SpringApplication.run(...)`을 호출하여 애플리케이션 컨텍스트를 만들고 Bean 등록과 자동 구성을 수행합니다.
5. 애플리케이션이 Web 애플리케이션 및 해당 서버의 구성 조건을 만족하면, 내장 서버를 생성하고 시작합니다.

따라서 `JarLauncher`는 부트스트랩 클래스일 뿐 클래스 로더와 같은 것이 아니며, 자동 구성이나 Web 서버가 JVM이 실행 가능한 JAR을 인식하는 이유도 아닙니다. 진입 메커니즘은 [Launching Executable Jars](https://docs.spring.io/spring-boot/specification/executable-jar/launching.html)를, 자동 구성의 세부 사항은 [Spring Boot 자동 구성 원리](system-design--framework--spring--spring-boot-auto-assembly-principles.md)를 참고하세요.

Boot Loader는 바깥쪽 아카이브 안의 위치를 기준으로 중첩된 엔트리를 읽을 수 있으므로, 보통 JAR 전체를 먼저 디스크에 풀 필요도 없고 모든 의존성을 한 번에 메모리로 읽어 들일 필요도 없습니다. 일부 의존성을 풀어야 하는 경우는 추가적인 대응이며, "Boot 시작이란 모든 JAR을 먼저 압축 해제하는 것"이라고 일반화해서는 안 됩니다. 자세한 내용은 [NestedJarFile 설명](https://docs.spring.io/spring-boot/specification/executable-jar/jarfile-class.html)을 참고하세요.

## 패키징 결과가 실행 가능한 JAR인지 어떻게 확인할까?

Maven 프로젝트에서는 일반적으로 `spring-boot-maven-plugin`의 `repackage` 골이 일반 JAR을 재구성합니다. `spring-boot-starter-parent`를 사용하면 관련 실행(execution)이 미리 설정되어 있지만 플러그인은 여전히 선언해야 하며, 의존성 BOM만 import하면 이 패키징 골이 자동으로 바인딩되지는 않습니다. Gradle 프로젝트에서는 Spring Boot 플러그인이 제공하는 `bootJar` 태스크를 사용합니다.

예를 들어 Maven 플러그인이 올바르게 설정된 프로젝트에서 빌드한 뒤 실제 산출물을 확인합니다.

```bash
mvn package
jar tf target/app.jar
unzip -p target/app.jar META-INF/MANIFEST.MF
java -jar target/app.jar
```

여기서 `app.jar`는 프로젝트가 실제로 생성한 파일 이름으로 바꿔야 합니다. Maven 플러그인은 기본적으로 `.original` 원본 아카이브를 남길 수 있고, Gradle 프로젝트도 일반 JAR을 함께 생성할 수 있으므로, 배포 전에 Boot로 재패키징된 산출물을 골랐는지 확인해야 합니다. 패키징 동작은 [Maven 플러그인 문서](https://docs.spring.io/spring-boot/maven-plugin/packaging.html)와 [Gradle 플러그인 문서](https://docs.spring.io/spring-boot/gradle-plugin/packaging.html)를 참고하세요.

시작에 실패했다면 같은 경로를 따라 점검할 수 있습니다.

| 증상                         | 우선 확인할 것                                     |
| ---------------------------- | -------------------------------------------------- |
| 메인 매니페스트 속성 없음(no main manifest attribute) | 일반 JAR을 실행한 것은 아닌지, 재패키징을 수행했는지 |
| JarLauncher를 찾을 수 없음   | 매니페스트의 클래스 이름이 실제 Loader 버전 및 패키지 내용과 일치하는지 |
| 애플리케이션 클래스나 의존성 클래스를 찾을 수 없음 | `Start-Class`, 애플리케이션 디렉터리, 런타임 의존성이 올바르게 패키징되었는지 |
| 애플리케이션은 시작되지만 HTTP 포트가 없음 | Web 애플리케이션인지, 해당 서버를 포함하고 활성화했는지 |
| UnsupportedClassVersionError | 런타임 JDK 버전이 클래스 파일이 요구하는 버전보다 낮지 않은지 |

실행 가능한 JAR에는 애플리케이션과 그에 포함된 Java 의존성이 패키징되어 있지만, 호환되는 Java 런타임은 여전히 필요합니다. 데이터베이스, 외부 설정, 운영체제 네이티브 라이브러리 같은 환경 의존성도 이로 인해 자동으로 사라지지 않습니다.
