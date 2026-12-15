---
title: "개발 도구 지식 체계: Maven, Gradle, Git, GitHub, Docker, IDEA"
description: 백엔드 개발 도구 학습 로드맵. Maven, Gradle, Git, GitHub, Docker, IDEA, 프로젝트 빌드, 의존성 관리, 버전 관리, 코드 협업, 컨테이너 기반 배포를 다룹니다.
category: 개발 도구
tag:
  - 개발 도구
  - Maven
  - Git
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 개발 도구,Maven,Gradle,Git,GitHub,Docker,IDEA,의존성 관리,프로젝트 빌드,버전 관리,컨테이너 기반 배포,백엔드 개발
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/README.md

이 **개발 도구 지식 체계**는 백엔드 학습과 일상적인 개발을 위해 "프로젝트 빌드 -> 의존성 관리 -> 버전 관리 -> 협업 효율화 -> 컨테이너 기반 전달" 순서로 이 사이트의 개발 도구 관련 글을 정리한 것입니다.

개발 도구는 명령어 몇 개를 칠 줄 아는 것만으로는 부족합니다. 팀 협업, 엔지니어링 규범, 환경 일관성, 전달 효율에서 도구가 어떤 역할을 하는지 이해하는 것이 더 중요합니다.

## 이런 분께 추천합니다

- 백엔드 개발을 공부하면서 자주 쓰는 엔지니어링 도구를 보강해야 하는 분.
- 신입·경력 채용을 준비하며 Maven, Git, Docker 같은 도구 관련 질문에 더 탄탄하게 답하고 싶은 독자.
- 이미 비즈니스 코드는 작성할 수 있지만 의존성 충돌, Git 브랜치 협업, Docker 이미지와 컨테이너 관리에 익숙하지 않은 개발자.
- 프로젝트 빌드, 코드 협업, 환경 전달, 일상 개발 효율을 높이고 싶은 엔지니어.

## 학습 포인트

- Maven과 Gradle은 프로젝트 빌드, 의존성 관리, 라이프사이클, Wrapper, 플러그인 확장 문제를 해결합니다.
- Git은 팀 협업의 기본 역량입니다. 명령어를 외우기보다 작업 디렉터리, 스테이징 영역, 커밋, 브랜치, 병합, 충돌 처리를 이해하는 것이 핵심입니다.
- GitHub은 단순한 코드 호스팅 플랫폼이 아니라 오픈소스 협업, 개인 포트폴리오, 코드 읽기, Actions 자동화, 프로젝트 관리까지 담당합니다.
- Docker는 주로 환경 일관성, 배포 격리, 이미지 배포, 의존 서비스의 로컬 빠른 구축, 멀티 컨테이너 애플리케이션 오케스트레이션 문제를 해결합니다.
- 도구 관련 지식은 실제 프로젝트와 함께 연습하는 것이 가장 좋습니다. 개념만 보면 알기만 하고 쓰지는 못하게 되기 쉽습니다.

## 추천 읽기 순서

1. [Git 핵심 개념 정리](tools--git--git-intro.md): 먼저 버전 관리, 커밋, 브랜치, 병합, 협업 흐름을 익힙니다.
2. [Maven 핵심 개념 정리](tools--maven--maven-core-concepts.md): Java 프로젝트 빌드, POM, 좌표, 저장소, 의존성, 라이프사이클을 이해합니다.
3. [Maven 모범 사례](tools--maven--maven-best-practices.md): 의존성 버전 관리, BOM, Maven Wrapper, CI, 일상적인 사용 규범을 보강합니다.
4. [Docker 핵심 개념 정리](tools--docker--docker-intro.md): 이미지, 컨테이너, 레지스트리, Docker 엔진에 대한 기본 인식을 세웁니다.
5. [Docker 실전](tools--docker--docker-in-action.md): 명령어와 시나리오를 통해 컨테이너 관리, 이미지 빌드, 볼륨, 일반적인 문제 해결을 연습합니다.
6. [Gradle 핵심 개념 정리](tools--gradle--gradle-core-concepts.md)와 [GitHub 실용 팁 정리](tools--git--github-tips.md): 프로젝트에 필요한 만큼 Gradle Wrapper, GitHub Actions, 코드 읽기 팁을 보충합니다.

## 핵심 글

### 프로젝트 빌드와 의존성 관리

- [Maven 주제](tools--maven--README.md): Maven의 핵심 개념과 모범 사례를 정리했으며, Java 백엔드 프로젝트 빌드에서 가장 많이 쓰이는 도구 주제입니다.
- [Maven 핵심 개념 정리](tools--maven--maven-core-concepts.md): POM, 좌표, 저장소, 의존성 범위, 라이프사이클, 플러그인, 멀티 모듈 프로젝트를 이해합니다.
- [Maven 모범 사례](tools--maven--maven-best-practices.md): 표준 디렉터리 구조, 컴파일 버전, 의존성 관리, Maven Wrapper, CI, 자주 쓰는 실천 권장 사항을 정리했습니다.
- [Gradle 핵심 개념 정리](tools--gradle--gradle-core-concepts.md): Gradle, Groovy/Kotlin DSL, Gradle Wrapper, 플러그인, Task 등 핵심 개념을 알아봅니다.

### 버전 관리와 코드 협업

- [Git 주제](tools--git--README.md): Git 핵심 개념, 워크플로, GitHub 효율화 팁을 중심으로 다룹니다.
- [Git 핵심 개념 정리](tools--git--git-intro.md): 버전 관리, 작업 디렉터리, 스테이징 영역, 커밋, 브랜치, 병합, 충돌, 원격 저장소를 이해합니다.
- [GitHub 실용 팁 정리](tools--git--github-tips.md): 개인 프로필, 프로젝트 배지, 코드 읽기, Actions, Explore/Trending, 오픈소스 협업 관련 팁을 정리했습니다.

### 컨테이너화와 로컬 환경

- [Docker 주제](tools--docker--README.md): 핵심 개념부터 실전 조작까지 다루며, 컨테이너 기반 전달과 환경 일관성을 이해하도록 돕습니다.
- [Docker 핵심 개념 정리](tools--docker--docker-intro.md): 컨테이너, 이미지, 레지스트리, Docker 엔진, 그리고 컨테이너와 가상 머신의 차이를 이해합니다.
- [Docker 실전](tools--docker--docker-in-action.md): 이미지, 컨테이너, 네트워크, 볼륨, 로그, 문제 해결 명령어를 통해 Docker 입문 실습을 마칩니다.

### IDE와 생산성 도구

- [IDEA 튜토리얼](https://gitee.com/SnailClimb/awesome-idea-tutorial): IntelliJ IDEA의 자주 쓰는 설정, 플러그인, 단축키, 생산성 팁을 정리했습니다.

## 자주 묻는 질문

- Maven의 POM, 좌표, 저장소, 의존성 범위는 각각 무엇인가요?
- Maven 라이프사이클과 플러그인은 어떤 관계인가요?
- Maven 멀티 모듈 프로젝트에서 BOM, `dependencyManagement`, Maven Wrapper로 공통 의존성과 빌드 버전을 어떻게 관리하나요?
- Gradle과 Maven은 무엇이 다른가요? Gradle은 언제 알아둘 필요가 있나요?
- Git의 작업 디렉터리, 스테이징 영역, 로컬 저장소, 원격 저장소는 각각 무엇인가요?
- Git merge와 rebase는 무엇이 다른가요? 충돌은 어떻게 처리해야 하나요?
- GitHub은 코드 호스팅 외에 Profile README, Actions, Codespaces, Explore/Trending으로 개발자에게 어떤 도움을 줄 수 있나요?
- Docker 이미지와 컨테이너는 어떤 관계인가요? 컨테이너와 가상 머신은 무엇이 다른가요?
- Docker는 왜 개발, 테스트, 배포 환경이 일치하지 않는 문제를 해결할 수 있나요? Compose는 어떤 문제를 해결하는 데 적합한가요?

## 관련 주제

- [면접 준비](interview-preparation--README.md)
- [Java 기초](java--basis--java-basic-questions-01.md)
- [Spring&Spring Boot](system-design--framework--spring--README.md)
- [오픈소스 프로젝트](open-source-project--README.md)
