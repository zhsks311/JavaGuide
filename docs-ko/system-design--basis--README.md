---
title: "시스템 설계 기초 주제: RESTful API, 소프트웨어 공학, 코드 네이밍, 리팩터링, 단위 테스트"
description: 시스템 설계 기초 면접과 백엔드 엔지니어링 학습 로드맵으로, RESTful API, 소프트웨어 공학, 코드 네이밍, 코드 리팩터링, 단위 테스트 등 기초 지식을 다룹니다.
category: 시스템 설계
tag:
  - 시스템 설계
  - 엔지니어링 기초
  - RESTful API
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 시스템 설계 기초,RESTful API,소프트웨어 공학,코드 네이밍,코드 리팩터링,단위 테스트,JUnit,백엔드 엔지니어링 기초,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/basis/README.md

시스템 설계 기초 주제는 백엔드 개발에서 가장 간과하기 쉽지만 장기적으로 가장 큰 영향을 미치는 엔지니어링 역량을 다룹니다. API를 어떻게 설계할지, 코드에 어떻게 이름을 붙일지, 코드 스멜을 어떻게 식별할지, 테스트를 어떻게 작성할지, 요구 사항에서 인도까지의 과정을 어떻게 조직할지가 그 내용입니다.

이런 내용은 캐시, 메시지 큐, 샤딩(분할)처럼 "하드코어"해 보이지는 않지만, 시스템을 팀이 장기적으로 유지보수할 수 있는지를 좌우합니다.

## 이런 분께 적합합니다

- 백엔드 엔지니어링 기초를 체계적으로 보완하고 싶은 개발자.
- RESTful API, 코드 품질, 단위 테스트 관련 면접 질문을 준비하는 분.
- 이미 비즈니스 개발은 할 수 있지만 API 설계 역량과 코드 유지보수성을 높이고 싶은 독자.
- 팀의 API 규약, 네이밍 규약, 테스트 규약을 만들어야 하는 엔지니어.

## 학습 포인트

- RESTful API의 핵심은 고정된 URL 템플릿이 아니라, 리소스를 중심으로 명확하고 일관되며 발전 가능한 API를 설계하는 것입니다.
- 소프트웨어 공학은 요구 사항, 설계, 개발, 테스트, 인도, 유지보수의 전 과정을 다룹니다.
- 좋은 네이밍은 소통 비용을 줄이고, 나쁜 네이밍은 시스템을 점점 고치기 어렵게 만듭니다.
- 리팩터링은 "재작성"이 아니라, 외부 동작을 유지한 채 내부 구조를 개선하는 것입니다.
- 단위 테스트는 코드 품질과 변경에 대한 자신감에 기여해야 하며, 커버리지 수치만 쫓아서는 안 됩니다.

## 추천 읽기 순서

1. [소프트웨어 공학 간단 튜토리얼](system-design--basis--software-engineering.md): 먼저 소프트웨어 개발 과정, 개발 모델, 엔지니어링의 기본 개념을 이해합니다.
2. [RESTful API 간단 튜토리얼](system-design--basis--RESTfulAPI.md): 리소스 경로, HTTP 메서드, 상태 코드, API 설계 규약을 학습합니다.
3. [코드 네이밍 가이드](system-design--basis--naming.md): 명확하고 일관되며 읽기 쉬운 네이밍 습관을 기릅니다.
4. [코드 리팩터링 가이드](system-design--basis--refactoring.md): 코드 스멜을 식별하고, 일반적인 리팩터링 원칙과 기법을 이해합니다.
5. [단위 테스트란 무엇이며 어떻게 해야 할까?](system-design--basis--unit-test.md): 마지막으로 테스트를 통해 코드 변경의 안정감을 높입니다.

## 핵심 글

- [소프트웨어 공학 간단 튜토리얼](system-design--basis--software-engineering.md): 소프트웨어 위기, 소프트웨어 개발 프로세스 모델, 폭포수 모델, 애자일 개발 등 기본 개념을 정리합니다.
- [RESTful API 간단 튜토리얼](system-design--basis--RESTfulAPI.md): REST 아키텍처 원칙, 리소스 경로 설계, HTTP 메서드 사용, 상태 코드 규약을 설명합니다.
- [코드 네이밍 가이드](system-design--basis--naming.md): 변수, 메서드, 클래스의 네이밍 원칙과 요령을 정리해 코드의 가독성과 유지보수성을 높입니다.
- [코드 리팩터링 가이드](system-design--basis--refactoring.md): 리팩터링의 정의, 리팩터링 원칙, 코드 스멜 식별, 자주 쓰는 리팩터링 기법을 설명합니다.
- [단위 테스트란 무엇이며 어떻게 해야 할까?](system-design--basis--unit-test.md): 단위 테스트의 개념, Mock과 Stub, 테스트 피라미드, JUnit 기초를 다룹니다.

## 자주 나오는 질문

- REST와 RESTful API는 어떻게 다른가요?
- RESTful API에서 리소스 경로는 어떻게 이름 붙여야 하나요?
- GET, POST, PUT, PATCH, DELETE는 각각 어떤 상황에 적합한가요?
- 소프트웨어 공학은 왜 코드를 작성하는 것만이 아닌가요?
- 좋은 코드 네이밍은 어떤 원칙을 따라야 하나요?
- 코드 스멜이란 무엇인가요? 언제 리팩터링해야 하나요?
- 리팩터링과 재작성은 어떻게 다른가요?
- 단위 테스트, 통합 테스트, 엔드 투 엔드 테스트는 어떻게 다른가요?
- Mock과 Stub은 각각 어떤 문제를 해결하나요?
- 단위 테스트 커버리지는 높을수록 좋은가요?

## 관련 주제

- [시스템 설계 지식 체계](system-design--README.md)
- [디자인 패턴 면접 단골 질문 정리](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/design-pattern.md)
- [Spring & Spring Boot 주제](system-design--framework--spring--README.md)
- [고품질 기술 글](high-quality-technical-articles--README.md)
