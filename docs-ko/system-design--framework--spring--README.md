---
title: "Spring & Spring Boot 주제: IoC, AOP, 트랜잭션, 자동 구성, 자주 쓰는 애너테이션과 소스 코드"
description: Spring과 Spring Boot 면접 학습 로드맵. IoC, AOP, Bean 생명주기, 트랜잭션, 자동 구성, 자주 쓰는 애너테이션, 디자인 패턴, @Async, 소스 코드, 자주 나오는 면접 질문을 다룹니다.
category: 프레임워크
tag:
  - Spring
  - Spring Boot
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: Spring,Spring Boot,Spring 면접 질문,SpringBoot 면접 질문,IoC,AOP,Bean 생명주기,Spring 트랜잭션,Spring 자동 구성,Spring 자주 쓰는 애너테이션,Spring 소스 코드,@Async,Java 백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/README.md

Spring은 Java 백엔드에서 가장 핵심적인 기반 인프라 중 하나입니다. Spring을 학습할 때는 애너테이션을 외우는 데 그치지 말고 IoC, AOP, Bean 생명주기, 트랜잭션, 자동 구성, 디자인 패턴, 그리고 흔히 쓰는 확장 지점까지 이해해야 합니다.

Spring Boot는 여기서 한 걸음 더 나아가 설정, 의존성 관리, 자동 구성, 운영 환경 관측 기능을 하나로 통합하여 애플리케이션 개발 속도를 높여 줍니다. 다만 그만큼 내부 원리를 놓치기도 쉽습니다.

시간이 빠듯하다면 먼저 면접 대비 요약판의 [Spring 자주 나오는 면접 질문 정리](https://interview.javaguide.cn/system-design/spring.html)를 본 뒤, 이 주제로 돌아와 IoC, AOP, 트랜잭션, 자동 구성의 자세한 내용을 보충하세요.

## 이런 분께 추천합니다

- Spring, Spring MVC, Spring Boot를 체계적으로 학습하고 있는 Java 백엔드 개발자.
- Spring, Spring Boot의 빈출 면접 질문을 준비하는 분.
- Spring Boot로 프로젝트를 개발해 보았지만 IoC, AOP, 트랜잭션, 자동 구성에 대한 이해가 아직 깊지 않은 독자.
- 프레임워크 원리의 관점에서 백엔드 엔지니어링 인프라를 이해하고 싶은 엔지니어.

## 학습 핵심

- Spring IoC는 객체 생성과 의존성 관리 문제를 해결하고, AOP는 횡단 관심사 로직의 재사용 문제를 해결합니다.
- Bean 생명주기, 스코프, 순환 의존성, 확장 지점은 Spring 컨테이너를 이해하는 핵심입니다.
- Spring 트랜잭션은 전파 속성, 격리 수준, 롤백 규칙, 적용되지 않는 상황을 중점적으로 익혀야 합니다.
- Spring Boot 자동 구성의 핵심은 조건부 구성, 설정 바인딩, Starter 체계에 있습니다.
- 애너테이션은 용도만 외우지 말고 그 뒤에 대응하는 컨테이너 기능까지 알아야 합니다.
- Spring 소스 코드와 디자인 패턴은 이해를 심화하는 데 적합하지만, 처음부터 소스 코드의 세부 사항을 억지로 파고드는 것은 권장하지 않습니다.

## 권장 읽기 순서

1. [Spring 자주 나오는 면접 질문 정리](system-design--framework--spring--spring-knowledge-and-questions-summary.md): 먼저 Spring 빈출 질문 목록을 파악합니다.
2. [IoC & AOP 상세 해설(빠르게 이해하기)](system-design--framework--spring--ioc-and-aop.md): Spring의 가장 핵심적인 두 가지 기본 개념을 이해합니다.
3. [Spring&SpringMVC&SpringBoot 자주 쓰는 애너테이션 정리](system-design--framework--spring--spring-common-annotations.md): 자주 쓰는 애너테이션을 컨테이너 기능과 연결해 봅니다.
4. [Spring 트랜잭션 상세 해설](system-design--framework--spring--spring-transaction.md): 트랜잭션 전파, 격리 수준, 롤백 규칙, 적용되지 않는 상황을 중점적으로 익힙니다.
5. [SpringBoot 자동 구성 원리 상세 해설](system-design--framework--spring--spring-boot-auto-assembly-principles.md): Spring Boot가 왜 별도 설정 없이 바로 쓸 수 있는지 이해합니다.
6. 이후 필요에 따라 [Spring의 디자인 패턴 상세 해설](system-design--framework--spring--spring-design-patterns-summary.md), [Async 애너테이션 원리 분석](system-design--framework--spring--async.md), [Spring Boot 핵심 소스 코드 해설](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/springboot-source-code.md)을 읽습니다.

## 핵심 글

- [Spring 자주 나오는 면접 질문 정리](system-design--framework--spring--spring-knowledge-and-questions-summary.md): IoC 컨테이너, AOP 원리, Bean 생명주기, 의존성 주입 등 Spring 핵심 지식을 다룹니다.
- [SpringBoot 자주 나오는 면접 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/springboot-knowledge-and-questions-summary.md): 자동 구성 원리, Starter 메커니즘, 설정 파일 로딩, Actuator 모니터링 등을 다룹니다.
- [IoC & AOP 상세 해설(빠르게 이해하기)](system-design--framework--spring--ioc-and-aop.md): 제어의 역전, 의존성 주입, 관점 지향 프로그래밍, 동적 프록시 구현 메커니즘을 설명합니다.
- [Spring&SpringMVC&SpringBoot 자주 쓰는 애너테이션 정리](system-design--framework--spring--spring-common-annotations.md): `@Autowired`, `@Component`, `@RequestMapping` 등 자주 쓰는 애너테이션을 정리합니다.
- [Spring 트랜잭션 상세 해설](system-design--framework--spring--spring-transaction.md): `@Transactional`, 트랜잭션 전파 속성, 격리 수준, 트랜잭션이 적용되지 않는 상황, 롤백 규칙을 다룹니다.
- [SpringBoot 자동 구성 원리 상세 해설](system-design--framework--spring--spring-boot-auto-assembly-principles.md): `@EnableAutoConfiguration`, SpringFactories 로딩 메커니즘, 조건부 애너테이션을 분석합니다.
- [Spring Boot의 JAR은 왜 바로 실행될까?](system-design--framework--spring--spring-boot-executable-jar.md): Manifest, Boot Loader, 중첩 의존성 로딩, 실행 가능한 JAR의 패키징 과정을 이해합니다.
- [Spring의 디자인 패턴 상세 해설](system-design--framework--spring--spring-design-patterns-summary.md): 팩토리 패턴, 프록시 패턴, 싱글톤 패턴, 템플릿 메서드 등이 Spring에서 어떻게 쓰이는지 이해합니다.
- [Async 애너테이션 원리 분석](system-design--framework--spring--async.md): 비동기 작업 설정, 스레드 풀 설정, `@EnableAsync` 메커니즘을 이해합니다.
- [Spring Boot 핵심 소스 코드 해설](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/springboot-source-code.md): 소스 코드 관점에서 시작 흐름, 자동 구성 메커니즘, SpringApplication을 이해합니다.

## 빈출 질문

- IoC란 무엇인가? DI란 무엇인가?
- Spring AOP와 동적 프록시는 어떤 관계인가?
- Spring Bean의 생명주기는 어떻게 되는가?
- Spring은 순환 의존성을 어떻게 해결하는가? 해결할 수 없는 순환 의존성은 무엇인가?
- `@Autowired`와 `@Resource`는 어떻게 다른가?
- Spring 트랜잭션의 전파 속성에는 어떤 것들이 있는가?
- `@Transactional`이 적용되지 않는 대표적인 상황은 무엇인가?
- Spring Boot 자동 구성의 흐름은 어떻게 되는가?
- Spring Boot의 JAR은 왜 바로 실행될 수 있는가? Boot Loader와 내장 Web 서버는 각각 어떤 역할을 하는가?
- Starter의 역할은 무엇인가? 커스텀 Starter는 어떻게 만드는가?
- Spring에서는 어떤 디자인 패턴이 사용되는가?
- `@Async`가 왜 가끔 동작하지 않는가?
- Spring 소스 코드는 어떤 진입점부터 보아야 하는가?

## 관련 주제

- [시스템 설계 지식 체계](system-design--README.md)
- [시스템 설계 기초 주제](system-design--basis--README.md)
- [디자인 패턴 자주 나오는 면접 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/design-pattern.md)
- [MyBatis 자주 나오는 면접 질문 정리](system-design--framework--mybatis--mybatis-interview.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
