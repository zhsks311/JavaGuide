---
title: "Java 기초 주제: 문법, 객체 지향, 제네릭, 리플렉션, 프록시, 직렬화"
description: Java 기초 면접과 학습 로드맵으로, 기초 문법, 객체 지향, 키워드, 값 전달, 제네릭, 리플렉션, 프록시, 직렬화, SPI, Unsafe, 문법적 설탕(Syntactic Sugar)을 다룹니다.
category: Java
tag:
  - Java
  - Java 기초
  - Java 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: Java 기초,Java 기초 면접 문제,Java 키워드,Java 값 전달,Java 제네릭,Java 리플렉션,Java 프록시,Java 직렬화,Java SPI,Java Unsafe,Java 문법적 설탕
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/README.md

Java 기초는 이후 컬렉션, 동시성, JVM, Spring, 각종 미들웨어를 학습하기 위한 선행 역량입니다. 이 부분은 단순히 문법을 외우는 것이 아니라, Java의 객체 모델, 인자 전달 방식, 제네릭 소거, 리플렉션 호출, 동적 프록시, 직렬화의 경계, 프레임워크 확장 메커니즘을 이해하는 것이 더 중요합니다.

## 이런 분에게 적합합니다

- Java를 막 체계적으로 공부하기 시작해 기초 문법과 핵심 메커니즘을 하나로 엮고 싶은 독자.
- Java 기초 면접 문제를 준비하며 부족한 부분을 빠르게 점검하고 싶은 분.
- 이미 Java 프로젝트를 작성해 봤지만 리플렉션, 프록시, 제네릭, SPI, 직렬화 등의 메커니즘에 대한 이해가 깊지 않은 개발자.
- 컬렉션, 동시성, JVM, Spring 소스 코드를 계속 학습하기 전에 선행 지식을 보충해야 하는 엔지니어.

## 학습 핵심

- Java 기본 문법, 객체 지향, 예외, 자주 쓰는 클래스, 키워드, 코딩 세부 사항.
- 값 전달, 참조 변수, 객체 가변성, 메서드 호출 사이의 관계.
- 제네릭, 와일드카드, 타입 소거와 그것이 컬렉션, API 설계, 리플렉션에 미치는 영향.
- 리플렉션, 동적 프록시, SPI 등 프레임워크 내부에서 자주 쓰이는 메커니즘.
- 직렬화, `BigDecimal`, `Unsafe`, 문법적 설탕 등 프로젝트와 면접에서 자주 함정이 되는 지식 포인트.

## 권장 읽기 순서

1. [Java 기초 자주 나오는 면접 문제 정리(상)](java--basis--java-basic-questions-01.md): 먼저 Java 기초 문법, 객체 지향, 자주 쓰는 클래스를 훑어봅니다.
2. [Java 기초 자주 나오는 면접 문제 정리(중)](java--basis--java-basic-questions-02.md)와 [Java 기초 자주 나오는 면접 문제 정리(하)](java--basis--java-basic-questions-03.md): 예외, 제네릭, 리플렉션, 애너테이션, 자주 틀리는 부분을 보충합니다.
3. [Java 키워드 정리](java--basis--java-keyword-summary.md)와 [Java 값 전달 상세 설명](java--basis--why-there-only-value-passing-in-java.md): 기초 개념 중 자주 생기는 오해를 바로잡습니다.
4. [제네릭&와일드카드 상세 설명](java--basis--generics-and-wildcards.md), [Java 리플렉션 메커니즘 상세 설명](java--basis--reflection.md), [Java 프록시 패턴 상세 설명](java--basis--proxy.md): 프레임워크 내부에서 자주 쓰이는 기능을 이해합니다.
5. [Java 직렬화 상세 설명](java--basis--serialization.md), [Java SPI 메커니즘 상세 설명](java--basis--spi.md), [Java 매직 클래스 Unsafe 상세 설명](java--basis--unsafe.md): 엔지니어링 실무와 소스 코드 읽기에서 필요한 확장 지식을 계속 보충합니다.

## 핵심 글

### 기초 면접 문제

- [Java 기초 자주 나오는 면접 문제 정리(상)](java--basis--java-basic-questions-01.md): Java 언어의 특징, 기초 문법, 객체 지향, 자주 쓰는 클래스, 자주 틀리는 부분을 다룹니다.
- [Java 기초 자주 나오는 면접 문제 정리(중)](java--basis--java-basic-questions-02.md): 이어서 예외, 제네릭, 리플렉션, 애너테이션 등 기초 역량을 정리합니다.
- [Java 기초 자주 나오는 면접 문제 정리(하)](java--basis--java-basic-questions-03.md): 더 세부적이고 심화된 기초 면접 문제를 보충합니다.

### 언어 메커니즘

- [Java 키워드 정리](java--basis--java-keyword-summary.md): `final`, `static`, `this`, `super` 등의 키워드를 명확히 설명합니다.
- [Java 값 전달 상세 설명](java--basis--why-there-only-value-passing-in-java.md): Java에 왜 값 전달만 있는지, 참조 변수를 인자로 넘길 때의 실제 의미를 설명합니다.
- [제네릭&와일드카드 상세 설명](java--basis--generics-and-wildcards.md): 제네릭 문법, 상한/하한 와일드카드, 타입 소거, 자주 쓰는 사용 시나리오를 이해합니다.
- [Java 문법적 설탕 상세 설명](java--basis--syntactic-sugar.md): 컴파일러가 향상된 for, 오토박싱/언박싱, 열거형, Lambda 등의 문법적 설탕을 어떻게 처리하는지 알아봅니다.

### 프레임워크 내부 메커니즘

- [Java 리플렉션 메커니즘 상세 설명](java--basis--reflection.md): Class 객체, 리플렉션 호출, 성능 오버헤드, 사용 시나리오를 이해합니다.
- [Java 프록시 패턴 상세 설명](java--basis--proxy.md): 정적 프록시, JDK 동적 프록시, CGLIB 프록시를 익힙니다.
- [Java SPI 메커니즘 상세 설명](java--basis--spi.md): 서비스 탐색과 플러그인식 확장 메커니즘을 이해합니다.
- [Java 직렬화 상세 설명](java--basis--serialization.md): 직렬화 과정, serialVersionUID, 보안 위험, 대안을 이해합니다.

### 실용 세부 사항

- [BigDecimal 상세 설명](java--basis--bigdecimal.md): 금액 계산, 정밀도, 반올림 모드, 생성 방식의 주의점을 익힙니다.
- [Java에서 금액은 long으로 할까, BigDecimal로 할까?](java--basis--money-long-vs-bigdecimal.md): 금액 저장과 계산 시나리오를 구분하고, 최소 단위, 반올림, 오버플로, 데이터베이스 필드 설계를 익힙니다.
- [Java 매직 클래스 Unsafe 상세 설명](java--basis--unsafe.md): 오프힙 메모리, CAS, 객체 필드 오프셋, 소스 코드 속 저수준 기능을 알아봅니다.

## 빈출 질문

- Java는 값 전달일까요, 참조 전달일까요? 객체를 인자로 전달하면 왜 필드를 수정할 수 있을까요?
- `==`와 `equals()`는 어떻게 다른가요? `equals()`를 재정의하면 왜 `hashCode()`도 반드시 재정의해야 하나요?
- `String`, `StringBuilder`, `StringBuffer`는 어떻게 선택하나요?
- `final`, `static`, `this`, `super`는 각각 어떤 역할을 하나요?
- 제네릭 소거란 무엇인가요? `List<String>`과 `List<Integer>`는 런타임에 어떤 차이가 있나요?
- 리플렉션은 왜 느린가요? 대표적인 사용 시나리오는 무엇인가요?
- JDK 동적 프록시와 CGLIB 동적 프록시는 어떻게 다른가요?
- 왜 Java 기본 직렬화를 직접 사용하는 것을 권장하지 않나요?
- `BigDecimal`은 왜 문자열로 생성하는 것을 권장하나요?
- 금액은 `long`으로 최소 단위를 저장해야 할까요, 아니면 `BigDecimal`을 써야 할까요?

## 관련 주제

- [Java 지식 체계](java--README.md)
- [Java 컬렉션 주제](java--collection--README.md)
- [Java 동시성 프로그래밍 주제](java--concurrent--README.md)
- [JVM 주제](java--jvm--README.md)
- [Spring](system-design--framework--spring--README.md)
