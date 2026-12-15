---
title: Java 우수 오픈소스 개발 도구
description: Java 우수 오픈소스 개발 도구 추천. 코드 품질 검사, 코드 보안 분석, 프로젝트 빌드, 테스트 프레임워크, 컨테이너 배포 등 개발에 필수적인 도구를 엄선했습니다.
category: 오픈소스 프로젝트
icon: "mdi:tools"
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/open-source-project/tools.md

이 페이지에는 독립적으로 실행되는 GUI, CLI, 플랫폼과 빌드 프로세스에 연결하는 검사 도구를 모았습니다. 업무 코드의 의존성으로 바로 사용할 수 있는 범용 라이브러리는 [유틸리티 라이브러리](open-source-project--tool-library.md)에 정리했습니다.

## 코드 품질

- [SonarQube](https://github.com/SonarSource/sonarqube "sonarqube"): 지속적인 코드 품질 검사 플랫폼으로, 결함, 보안 핫스팟, 중복 코드, 유지보수성 문제를 찾아냅니다.
- [Spotless](https://github.com/diffplug/spotless): 여러 언어를 지원하는 코드 포매팅 도구로, Maven과 Gradle에서 Plugin 형태로 사용할 수 있습니다.
- [Checkstyle](https://github.com/checkstyle/checkstyle "checkstyle"): Java 소스 코드가 코딩 규약을 따르는지 검사하며, Maven, Gradle, CI 프로세스에 연결할 수 있습니다.
- [PMD](https://github.com/pmd/pmd "pmd"): 확장 가능한 다중 언어 정적 코드 분석기입니다.
- [SpotBugs](https://github.com/spotbugs/spotbugs "spotbugs"): FindBugs의 후속 프로젝트로, 바이트코드 정적 분석을 통해 Java 코드의 결함을 찾아냅니다.
- [Error Prone](https://github.com/google/error-prone): 컴파일 단계에서 흔히 발생하는 Java 코딩 오류를 잡아내며, `javac`, Maven, Gradle 빌드 프로세스에 연결할 수 있습니다.
- [NullAway](https://github.com/uber/NullAway): 빌드 오버헤드가 낮은 Java Null Pointer 정적 검사 도구로, 보통 Error Prone과 함께 사용합니다. null 관련 애너테이션과 점진적 도입에 의존하므로 런타임 테스트를 대체할 수는 없습니다.
- [ArchUnit](https://github.com/TNG/ArchUnit): Java 테스트 코드로 계층 구조, 의존 방향, 패키지 구조 등의 아키텍처 규칙을 선언하고 검사합니다. 팀의 약속을 자동화된 테스트로 만드는 데 적합합니다.

## 코드 보안

- [OpenTaint](https://github.com/seqra/opentaint/blob/main/docs/translations/README.zh.md "opentaint"): Java, Kotlin, Spring Boot 애플리케이션을 대상으로 하는 오픈소스 Taint 분석/SAST 도구로, SQL Injection, XSS, SSRF 등의 보안 위험을 탐지하는 데 사용할 수 있습니다.

## 프로젝트 빌드

- [Maven](https://maven.apache.org/): 소프트웨어 프로젝트 관리 및 이해 도구입니다. 프로젝트 객체 모델(Project Object Model, POM) 개념을 기반으로, Maven은 하나의 중심 정보로부터 프로젝트의 빌드, 리포트, 문서를 관리할 수 있습니다. 자세한 소개: [Maven 핵심 개념 정리](https://javaguide.cn/tools/maven/maven-core-concepts.html)(중국어 글).
- [Gradle](https://gradle.org/): 거의 모든 종류의 소프트웨어를 빌드할 수 있을 만큼 유연한 오픈소스 빌드 자동화 도구입니다. Gradle은 무엇을 어떻게 빌드할지에 대해 가정을 거의 하지 않으며, 이 덕분에 특히 유연합니다. 자세한 소개: [Gradle 핵심 개념 정리](https://javaguide.cn/tools/gradle/gradle-core-concepts.html)(중국어 글).

## 디컴파일

- [JADX](https://github.com/skylot/jadx): Android Dex 및 Apk 파일에서 Java 소스 코드를 생성하는 명령줄 및 GUI 도구입니다.

## 데이터베이스

### 데이터베이스 관리

- [Chat2DB](https://github.com/OtterMind/Chat2DB): 크로스 플랫폼 데이터베이스 클라이언트이자 SQL 워크벤치로, 다양한 데이터베이스를 지원하며 SQL 생성, 설명, 최적화 등 AI 보조 기능을 제공합니다.
- [Beekeeper Studio](https://github.com/beekeeper-studio/beekeeper-studio): 디자인이 세련된 크로스 플랫폼 데이터베이스 관리 도구로, SQLite, MySQL, MariaDB, Postgres, CockroachDB, SQL Server, Amazon Redshift를 지원합니다.
- [DBeaver](https://github.com/dbeaver/dbeaver): Java 기반의 크로스 플랫폼 데이터베이스 관리 도구입니다. 커뮤니티 버전은 MySQL, PostgreSQL, MariaDB, SQLite, Oracle, Db2, SQL Server 등 다양한 데이터베이스를 지원합니다.
- [Kangaroo](https://gitee.com/dbkangaroo/kangaroo): 크로스 플랫폼 데이터베이스 관리 클라이언트로, SQLite, MySQL, PostgreSQL 등의 데이터베이스를 지원하며 쿼리, 모델링, 동기화, 가져오기/내보내기 등의 작업을 할 수 있습니다.

### Redis

- [Another Redis Desktop Manager](https://github.com/qishibo/AnotherRedisDesktopManager/blob/master/README.zh-CN.md): 크로스 플랫폼 Redis 데스크톱 클라이언트로, Windows, macOS, Linux와 호환됩니다.
- [Tiny RDM](https://github.com/tiny-craft/tiny-rdm): WebView2 기반의 크로스 플랫폼 Redis 데스크톱 클라이언트로, Windows, macOS, Linux와 호환됩니다.
- [RedisInsight](https://github.com/RedisInsight/RedisInsight): Redis 공식 GUI로, 키-값 탐색, 명령 실행, 메모리 사용량 분석, 슬로우 쿼리 진단에 사용할 수 있습니다.
- [CacheCloud](https://github.com/sohutv/cachecloud): Redis 클라우드 관리 플랫폼으로, Redis의 여러 아키텍처(Standalone, Sentinel, Cluster)를 효율적으로 관리할 수 있도록 지원합니다. 대규모 Redis 운영 비용을 효과적으로 낮추고 리소스 관리 능력과 활용률을 높여 줍니다.
- [RedisShake](https://github.com/tair-opensource/RedisShake): Redis 데이터를 처리하고 마이그레이션하는 도구입니다.

## Docker

- [Portainer](https://github.com/portainer/portainer): 웹 인터페이스를 통해 컨테이너, 이미지, 네트워크, 스토리지 등의 리소스를 관리합니다.

## Kafka

- [Kafbat UI](https://github.com/kafbat/kafka-ui): Apache Kafka 클러스터를 모니터링하고 관리하기 위한 오픈소스 Web UI입니다.
- [Kafdrop](https://github.com/obsidiandynamics/kafdrop): Kafka Topic, 메시지, Consumer Group을 조회하기 위한 Web UI입니다.
- [Redpanda Console](https://github.com/redpanda-data/console): Kafka와 Redpanda를 위한 Web 관리 인터페이스로, Topic, Consumer Group, Schema, 실시간 메시지를 탐색할 수 있습니다.
