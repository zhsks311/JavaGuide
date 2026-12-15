---
title: "Java 신기능 특집: Java 8부터 Java 26까지 주요 기능 정리"
description: Java 신기능 학습 로드맵. Java 8부터 Java 26까지의 언어 기능, 표준 라이브러리 개선, JVM 개선, LTS 버전, Lambda, Stream, Record, 가상 스레드를 정리합니다.
category: Java
tag:
  - Java
  - Java 신기능
  - Java 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: Java 신기능,Java8 신기능,Java11 신기능,Java17 신기능,Java21 신기능,Lambda,Stream,Optional,모듈화,var,Record,Switch,가상 스레드,패턴 매칭
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/new-features/README.md

Java 신기능은 버전별로 기계적으로 외우기보다 "언어 표현력, 표준 라이브러리 개선, 동시성 모델, JVM 개선, 장기 지원 버전"이라는 몇 가지 큰 흐름을 중심으로 파악하는 것이 좋습니다. 일상적인 개발에서는 Java 8, 11, 17, 21 같은 LTS 버전의 안정적인 기능을 우선 익히고, 이후 버전의 프리뷰 및 인큐베이팅 기능은 필요에 따라 살펴보면 됩니다.

## 누구에게 적합한가

- Java 8 이후 버전의 변화를 체계적으로 알고 싶은 Java 개발자.
- Java 신기능, LTS 버전 간 차이, 가상 스레드, Record, 패턴 매칭 등과 관련된 면접 질문을 준비하는 분.
- JDK 업그레이드를 담당하며 어떤 기능이 프로젝트 코드와 런타임 동작에 영향을 주는지 판단해야 하는 엔지니어.
- 이미 Java 8에는 익숙하지만 Java 11, 17, 21 이후의 변화는 잘 모르는 독자.

## 학습 포인트

- Java 8의 Lambda, Stream, Optional, 인터페이스 default 메서드, 새로운 날짜 API.
- Java 9의 모듈화, 그리고 이후 버전에서 이어진 언어 문법과 표준 라이브러리의 지속적인 개선.
- Java 11, 17, 21 등 LTS 버전에서 우선적으로 익혀 둘 만한 안정적인 기능.
- var, 텍스트 블록, Record, Switch 표현식, Sealed Class, 패턴 매칭 등 언어 차원의 변화.
- 가상 스레드, 구조적 동시성, 세대별 ZGC, Foreign Function & Memory API 등 런타임 및 동시성 관련 변화.
- 정식 기능, 프리뷰 기능, 인큐베이터 기능을 구분하여 운영 환경 업그레이드 시 위험을 잘못 판단하지 않도록 하기.

## 권장 읽기 순서

1. [Java8 신기능 실전](java--new-features--java8-common-new-features.md): 먼저 Lambda, Stream, Optional, 인터페이스 default 메서드, 새로운 날짜 API를 익힙니다.
2. [Java 9 신기능 개요](java--new-features--java9.md), [Java 10 신기능 개요](java--new-features--java10.md): 모듈화와 지역 변수 타입 추론 같은 기초적인 변화를 이해합니다.
3. [Java 11 신기능 개요(중요)](java--new-features--java11.md): Java 8 이후 처음으로 널리 채택된 LTS 버전에 주목합니다.
4. [Java 17 신기능 개요(중요)](java--new-features--java17.md): Record, Sealed Class, Switch, 패턴 매칭 등 현대 Java 문법의 발전을 익힙니다.
5. [Java 21 신기능 개요(중요)](java--new-features--java21.md): 가상 스레드, 세대별 ZGC, 패턴 매칭, 문자열 템플릿 등의 변화를 중점적으로 학습합니다.
6. 이후 필요에 따라 [Java 22 & 23 신기능 개요](java--new-features--java22-23.md), [Java 24 신기능 개요](java--new-features--java24.md), [Java 25 신기능 개요](java--new-features--java25.md), [Java 26 신기능 개요](java--new-features--java26.md)를 읽습니다.

## 핵심 문서

### Java 8 기초 역량

- [Java8 신기능 실전](java--new-features--java8-common-new-features.md): Lambda, 함수형 인터페이스, Stream, Optional, 인터페이스 default 메서드, 새로운 날짜 API를 익힙니다.
- [《Java8 가이드》 중국어 번역(중국어 글)](java--new-features--java8-tutorial-translate.md): 보다 체계적인 튜토리얼로 Java 8의 주요 기능을 이해합니다.

### 중요한 LTS 버전

- [Java 11 신기능 개요(중요)](java--new-features--java11.md): HTTP Client, 문자열 API, 컬렉션 API, ZGC 실험 기능 등의 변화에 주목합니다.
- [Java 17 신기능 개요(중요)](java--new-features--java17.md): Record, Sealed Class, Switch 표현식, 텍스트 블록, 패턴 매칭 관련 기능에 주목합니다.
- [Java 21 신기능 개요(중요)](java--new-features--java21.md): 가상 스레드, 세대별 ZGC, Record Pattern, Pattern Matching for switch 등의 기능에 주목합니다.

### 버전별 추적

- [Java 9 신기능 개요](java--new-features--java9.md): 모듈 시스템과 JShell을 이해합니다.
- [Java 10 신기능 개요](java--new-features--java10.md): 지역 변수 타입 추론과 런타임 개선을 살펴봅니다.
- [Java 12 & 13 신기능 개요](java--new-features--java12-13.md): Switch 표현식, 텍스트 블록 등의 변화를 살펴봅니다.
- [Java 14 & 15 신기능 개요](java--new-features--java14-15.md): Record, 텍스트 블록, Hidden Class 등의 기능을 살펴봅니다.
- [Java 16 신기능 개요](java--new-features--java16.md): Record 정식 도입, Pattern Matching for instanceof 등의 변화를 살펴봅니다.
- [Java 18 신기능 개요](java--new-features--java18.md), [Java 19 신기능 개요](java--new-features--java19.md), [Java 20 신기능 개요](java--new-features--java20.md): UTF-8 기본 문자셋, 가상 스레드 프리뷰, 구조적 동시성 등의 발전을 따라갑니다.
- [Java 22 & 23 신기능 개요](java--new-features--java22-23.md), [Java 24 신기능 개요](java--new-features--java24.md), [Java 25 신기능 개요](java--new-features--java25.md), [Java 26 신기능 개요](java--new-features--java26.md): 최신 버전의 프리뷰, 인큐베이터, 정식 기능을 살펴봅니다.

## 자주 나오는 질문

- Java 8은 왜 중요한가요? Lambda와 Stream은 각각 어떤 문제를 해결하나요?
- `Optional`은 어떤 상황에 적합한가요? 남용을 권장하지 않는 이유는 무엇인가요?
- Java 9 모듈화는 어떤 문제를 해결했나요?
- `var`는 동적 타입인가요? 어떤 상황에서 사용하기 적합한가요?
- Record와 일반 JavaBean은 어떤 차이가 있나요?
- Switch 표현식과 기존 switch는 어떤 차이가 있나요?
- Sealed Class는 어떤 문제를 해결하는 데 적합한가요?
- 패턴 매칭은 코드를 어떻게 간결하게 만들어 주나요?
- 가상 스레드는 어떤 상황에 적합한가요? 플랫폼 스레드와는 무엇이 다른가요?
- 운영 환경에서 JDK를 업그레이드할 때 정식 기능, 프리뷰 기능, 인큐베이터 기능을 어떻게 구분하나요?

## 관련 특집

- [Java 지식 체계](java--README.md)
- [Java 기초 특집](java--basis--README.md)
- [Java 동시성 프로그래밍 특집](java--concurrent--README.md)
- [JVM 특집](java--jvm--README.md)
- [Java IO 특집](java--io--README.md)
