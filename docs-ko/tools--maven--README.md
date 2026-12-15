---
title: "Maven 특집: POM, 좌표, 저장소, 의존성 관리, 생명주기, 플러그인, 멀티 모듈 프로젝트"
description: Maven 면접과 프로젝트 빌드 학습 로드맵입니다. POM, 좌표, 저장소, 의존성 범위, 생명주기, 플러그인, 멀티 모듈 프로젝트, Maven Wrapper, 모범 사례를 다루며 Java 백엔드 개발자에게 적합합니다.
category: 개발 도구
tag:
  - Maven
  - 프로젝트 빌드
  - 의존성 관리
sitemap:
  changefreq: weekly
  priority: 0.85
head:
  - - meta
    - name: keywords
      content: Maven,POM,Maven 좌표,Maven 저장소,의존성 관리,의존성 범위,Maven 생명주기,Maven 플러그인,멀티 모듈 프로젝트,Java 프로젝트 빌드
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/maven/README.md

Maven은 Java 백엔드 프로젝트에서 가장 흔히 쓰이는 빌드 및 의존성 관리 도구입니다. Maven을 공부할 때는 `pom.xml`을 복사해서 쓰는 데 그치지 말고, 좌표, 저장소, 의존성 전이, 생명주기, 플러그인, 멀티 모듈 관리 같은 기초 개념을 이해해야 합니다.

## 이런 분께 추천합니다

- Java 프로젝트 빌드와 의존성 관리를 공부하고 있는 분.
- Maven으로 프로젝트를 만들고 있지만 의존성 충돌, 버전 불일치, 멀티 모듈 관리, CI 빌드에서 자주 막히는 개발자.
- 면접을 준비하며 Maven의 핵심 개념과 모범 사례를 명확하게 설명해야 하는 독자.
- Spring Boot, 마이크로서비스 또는 멀티 모듈 Java 프로젝트를 유지보수해야 하는 엔지니어.

## 학습 포인트

- POM은 Maven 프로젝트의 핵심 설정이며, 좌표는 하나의 아티팩트를 고유하게 식별하는 데 쓰입니다.
- Maven 저장소는 로컬 저장소, 사설 저장소, 중앙 저장소로 나뉘며, 의존성 해석은 정해진 순서대로 찾습니다.
- 의존성 범위, 의존성 전이, 의존성 제외, 버전 관리가 프로젝트가 최종적으로 어떤 Jar를 사용할지 결정합니다.
- 생명주기는 빌드 단계를 정의하고, 플러그인은 컴파일, 테스트, 패키징 같은 작업을 실제로 수행합니다.
- Maven Wrapper는 프로젝트가 사용하는 Maven 버전을 고정할 수 있어 팀 협업과 CI 환경에 적합합니다.
- 멀티 모듈 프로젝트에서는 부모 POM, `dependencyManagement`, `pluginManagement`, 모듈 경계에 특히 주의해야 합니다.

## 권장 읽기 순서

1. [Maven 핵심 개념 정리](tools--maven--maven-core-concepts.md): 먼저 POM, 좌표, 저장소, 의존성, 생명주기, 플러그인, 멀티 모듈 프로젝트를 이해합니다.
2. [Maven 모범 사례](tools--maven--maven-best-practices.md): 이어서 표준 디렉터리 구조, 컴파일 버전, BOM, 의존성 버전 관리, Maven Wrapper, CI 및 일반적인 실천 방법을 학습합니다.
3. Spring Boot 프로젝트의 `pom.xml`을 직접 열어 확인합니다. 부모 프로젝트, 의존성 범위, 플러그인 설정, 최종 의존성 트리를 중점적으로 살펴보세요.

## 핵심 글

- [Maven 핵심 개념 정리](tools--maven--maven-core-concepts.md): Maven의 위치, POM, 좌표, 저장소, 의존성, 생명주기, 플러그인, 멀티 모듈 프로젝트를 체계적으로 소개합니다.
- [Maven 모범 사례](tools--maven--maven-best-practices.md): 표준 디렉터리 구조, 컴파일 버전, 의존성 버전 통일, Maven Wrapper, CI 및 일상적인 사용 팁을 정리합니다.

## 자주 나오는 질문

- Maven이란 무엇이며 주로 어떤 문제를 해결하나요?
- POM, groupId, artifactId, version은 각각 무엇인가요?
- 로컬 저장소, 사설 저장소, 중앙 저장소는 어떻게 다른가요?
- Maven 의존성 전이란 무엇이며 의존성 충돌은 어떻게 추적하나요?
- `dependencyManagement`와 `dependencies`는 어떻게 다른가요?
- Maven 생명주기와 플러그인은 어떤 관계인가요?
- 팀 프로젝트에서 Maven Wrapper를 커밋하라고 권장하는 이유는 무엇인가요?
- `compile`, `provided`, `runtime`, `test` 등의 의존성 범위는 어떻게 다른가요?
- 멀티 모듈 프로젝트에는 왜 보통 부모 POM이 필요한가요?

## 관련 특집

- [개발 도구 지식 체계](tools--README.md)
- [Gradle 핵심 개념 정리](tools--gradle--gradle-core-concepts.md)
- [Git 특집](tools--git--README.md)
- [Java 기초](java--basis--java-basic-questions-01.md)
