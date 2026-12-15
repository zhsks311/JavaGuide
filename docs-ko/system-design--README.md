---
title: "시스템 설계 지식 체계: 디자인 패턴, 엔지니어링 기초, 인증·인가, 데이터 보안, 주요 프레임워크"
description: 시스템 설계 면접과 지식 체계 학습 로드맵으로, 디자인 패턴, RESTful API, 소프트웨어 공학, 코드 리팩터링, 단위 테스트, 인증·인가, 데이터 보안, Spring, 실시간 메시지 푸시를 다룹니다.
category: 시스템 설계
tag:
  - 시스템 설계
  - 디자인 패턴
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.95
head:
  - - meta
    - name: keywords
      content: 시스템 설계,시스템 설계 면접 질문,디자인 패턴,RESTful API,소프트웨어 공학,코드 리팩터링,단위 테스트,인증·인가,JWT,SSO,권한 시스템,데이터 보안,Spring,Spring Boot,MyBatis,Netty,스케줄링 작업,실시간 메시지 푸시,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/README.md

이 **시스템 설계 지식 체계**는 백엔드 학습, 엔지니어링 실무, 면접 준비를 대상으로 하며, "비즈니스 요구 사항을 안정적이고 유지보수 가능하며 확장 가능한 엔지니어링 방안으로 풀어내는 것"을 중심으로 이 사이트의 시스템 설계 관련 글을 정리했습니다.

시스템 설계는 선착순 이벤트(Flash Sale), 단축 URL, Feed 스트림 같은 시나리오 문제를 외우는 것만이 아닙니다. 실제 백엔드 개발에서는 API 설계, 코드 품질, 디자인 패턴, 프레임워크 원리, 인증·인가, 데이터 보안, 스케줄링 작업, 실시간 메시지 푸시 같은 기초 역량도 이해해야 합니다.

시간이 부족하다면 먼저 [시스템 설계 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/system-design-questions.md)를 보고 자주 나오는 질문 목록을 빠르게 만든 다음, 기초를 체계적으로 보완하고 싶다면 아래 읽기 순서대로 진행하세요.

## 이런 분께 적합합니다

- 백엔드 시스템 설계를 체계적으로 학습하는 개발자.
- 신입 공채, 경력 채용, 중대형 기업 백엔드 면접을 준비하는 분.
- "비즈니스 코드를 작성할 수 있는" 수준에서 "모듈과 방안을 설계할 수 있는" 수준으로 올라서고 싶은 엔지니어.
- 이미 Spring, MyBatis, 권한 시스템, 스케줄링 작업 등을 접했지만 체계적인 정리가 부족한 독자.

## 학습 포인트

- 시스템 설계 면접에서 요구 사항 명확화, 핵심 흐름, 데이터 모델, API 설계, 확장성, 리스크 포인트를 어떻게 조직해 답변할까요?
- RESTful API, 네이밍, 리팩터링, 단위 테스트 같은 엔지니어링 기초는 장기 유지보수 비용에 어떤 영향을 줄까요?
- 디자인 패턴은 UML 다이어그램을 외우는 것이 아니라, 흔한 변경 지점을 어떻게 캡슐화하는지 이해하는 것입니다.
- Spring, MyBatis, Netty 등 프레임워크는 각각 어떤 엔지니어링 복잡도를 해결할까요?
- 인증·인가, JWT, SSO, 권한 시스템, 데이터 보안은 각각 보안 체인의 어느 부분을 담당할까요?
- 스케줄링 작업과 실시간 메시지 푸시는 운영 환경에서 어떤 선택지와 안정성 문제가 있을까요?

## 추천 읽기 순서

1. [시스템 설계 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/system-design-questions.md): 먼저 시스템 설계 시나리오 문제와 자주 나오는 질문 목록을 만듭니다.
2. [시스템 설계 기초 주제](system-design--basis--README.md): RESTful API, 소프트웨어 공학, 코드 네이밍, 코드 리팩터링, 단위 테스트를 보완합니다.
3. [디자인 패턴 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/design-pattern.md): 흔한 디자인 패턴이 어떤 변경 지점을 해결하는 데 적합한지 이해합니다.
4. [Spring & Spring Boot 주제](system-design--framework--spring--README.md): IoC, AOP, 트랜잭션, 자동 구성, 자주 쓰는 애너테이션, 프레임워크의 디자인 패턴을 익힙니다.
5. [인증·인가와 데이터 보안 주제](system-design--security--README.md): 인증·인가, JWT, SSO, 권한 시스템, 암호화, 마스킹, 데이터 검증을 체계적으로 이해합니다.
6. 이후 프로젝트 필요에 따라 [Java 스케줄링 작업 상세 설명](system-design--schedule-task.md)과 [Web 실시간 메시지 푸시 상세 설명](system-design--web-real-time-message-push.md)을 읽습니다.

## 핵심 글

### 시스템 설계와 엔지니어링 기초

- [시스템 설계 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/system-design-questions.md): 단축 URL 시스템, 선착순 이벤트(Flash Sale) 시스템, 대용량 데이터 처리 등 시스템 설계 시나리오 문제를 다룹니다.
- [시스템 설계 기초 주제](system-design--basis--README.md): RESTful API, 소프트웨어 공학부터 코드 네이밍, 코드 리팩터링, 단위 테스트까지 다룹니다.
- [RESTful API 간단 튜토리얼](system-design--basis--RESTfulAPI.md): 리소스 모델링, HTTP 메서드, 상태 코드, API 설계 규약을 이해합니다.
- [코드 리팩터링 가이드](system-design--basis--refactoring.md): 코드 스멜, 리팩터링 원칙, 자주 쓰는 리팩터링 기법을 이해합니다.
- [단위 테스트란 무엇이며 어떻게 해야 할까?](system-design--basis--unit-test.md): 단위 테스트, Mock, Stub, 테스트 피라미드, JUnit 기초를 이해합니다.
- [디자인 패턴 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/design-pattern.md): 싱글톤, 팩토리, 프록시, 책임 연쇄, 전략, 옵저버 등 흔한 디자인 패턴을 정리합니다.
- [상태 머신과 워크플로 오케스트레이션](system-design--state-machine-and-workflow.md): 조건부 전이, 병렬 합류, 작업 재시도, 멱등성, 워크플로 버전 관리를 이해합니다.

### 주요 프레임워크

- [Spring & Spring Boot 주제](system-design--framework--spring--README.md): Spring, Spring MVC, Spring Boot의 자주 나오는 질문을 하나로 엮었습니다.
- [Spring 면접 단골 질문 정리](system-design--framework--spring--spring-knowledge-and-questions-summary.md): IoC, AOP, Bean 생명주기, 의존성 주입 등 핵심 질문을 다룹니다.
- [SpringBoot 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/springboot-knowledge-and-questions-summary.md): 자동 구성, Starter, 설정 로딩, Actuator 등의 질문을 다룹니다.
- [MyBatis 면접 단골 질문 정리](system-design--framework--mybatis--mybatis-interview.md): `#{}`, `${}`, 동적 SQL, 캐시, 페이징 플러그인, Mapper 매핑을 이해합니다.
- [Netty 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/netty.md): 고성능 네트워크 프로그래밍, Reactor 모델, 이벤트 루프, ChannelPipeline을 알아봅니다.

### 인증·인가와 데이터 보안

- [인증·인가와 데이터 보안 주제](system-design--security--README.md): 인증·인가, JWT, SSO, 권한 시스템, 암호화, 마스킹, 데이터 검증을 중심으로 전개합니다.
- [인증·인가 기본 개념 상세 설명](system-design--security--basis-of-authority-certification.md): 인증, 인가, Session, Token, OAuth2 등 기본 개념을 이해합니다.
- [JWT 기본 개념 상세 설명](system-design--security--jwt-intro.md): JWT의 구성, 서명, 동작 흐름, 로그인 인증 시나리오를 이해합니다.
- [권한 시스템 설계 상세 설명](system-design--security--design-of-authority-system.md): RBAC 권한 모델과 권한 시스템 설계를 이해합니다.
- [주요 암호화 알고리즘 정리](system-design--security--encryption-algorithms.md): 대칭 암호화, 비대칭 암호화, 해시 알고리즘과 주요 활용 시나리오를 이해합니다.
- [데이터 마스킹 방안 정리](system-design--security--data-desensitization.md): 일반적인 민감 데이터 마스킹 규칙과 엔지니어링 구현을 이해합니다.

### 작업 스케줄링과 메시지 푸시

- [Java 스케줄링 작업 상세 설명](system-design--schedule-task.md): Timer, ScheduledThreadPoolExecutor, DelayQueue, 타이밍 휠, Spring @Scheduled, 분산 작업 스케줄링 프레임워크를 정리합니다.
- [Web 실시간 메시지 푸시 상세 설명](system-design--web-real-time-message-push.md): 짧은 폴링, 롱 폴링, SSE, WebSocket과 메시지 푸시 방식 선택을 이해합니다.
- [J2EE 기초 지식](system-design--J2EE基础知识.md): Servlet, 요청 포워드와 리다이렉트, Session과 Cookie 등 Java Web 기초를 복습합니다.

## 자주 나오는 질문

- 시스템 설계 문제는 어떤 구조로 답변해야 하나요?
- RESTful API 설계에서 리소스 경로, HTTP 메서드, 상태 코드는 어떻게 사용해야 하나요?
- 코드 네이밍, 리팩터링, 단위 테스트는 왜 시스템 유지보수성에 영향을 주나요?
- 흔한 디자인 패턴은 각각 어떤 문제를 해결하나요? Spring에서는 어떻게 활용되나요?
- 상태 머신과 워크플로 오케스트레이션은 각각 어떤 상황에 적합한가요? 병렬 작업은 어떻게 안정적으로 합류시키나요?
- Spring IoC, AOP, Bean 생명주기, 트랜잭션 메커니즘은 어떻게 이해해야 하나요?
- Spring Boot 자동 구성의 핵심 흐름은 무엇인가요?
- MyBatis의 `#{}`와 `${}`는 어떻게 다른가요? 1차 캐시와 2차 캐시는 어떻게 동작하나요?
- 인증과 인가는 어떻게 다른가요? Session, Token, JWT, OAuth2는 각각 어떤 상황에 적합한가요?
- RBAC 권한 시스템은 어떻게 설계해야 하나요?
- 데이터 마스킹, 데이터 검증, 암호화 알고리즘은 각각 어떤 보안 문제를 해결하나요?
- 스케줄링 작업 프레임워크는 어떻게 선택해야 하나요? 분산 작업 스케줄링에서는 무엇을 주의해야 하나요?
- Web 실시간 메시지 푸시에는 어떤 방안이 있나요? 짧은 폴링, SSE, WebSocket은 어떻게 취사선택하나요?

## 관련 주제

- [고성능 시스템 지식 체계](high-performance--README.md)
- [고가용성 시스템 지식 체계](high-availability--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [데이터베이스](database--README.md)
- [컴퓨터 네트워크](cs-basics--network--other-network-questions.md)
