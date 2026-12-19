---
title: Java AI 프레임워크 특집
description: Spring AI의 비즈니스 요청 하나에서 출발해 모델 상호작용, 검색, 세션 메모리, 도구 호출과 애플리케이션의 책임을 이해하고, Java 백엔드와 AI 애플리케이션 설계를 연결합니다.
category: AI
---

이미 `OrderService`가 있고, 이제 사용자가 자연어로 자기 주문을 조회할 수 있게 하려고 한다고 가정해 보겠습니다. Controller에서 `orderService`를 바로 호출해야 할까요, 아니면 조회 메서드에 `@Tool`을 붙여 모델이 언제 조회할지 결정하게 해야 할까요?

화면에서 이미 주문을 선택했고 매번 조회해야 한다면 직접 호출하면 됩니다. 사용자가 어떤 때는 반품 정책을 묻고 어떤 때는 주문 진행 상황을 조회하는 범용 고객 상담 창이라면, 주문 조회 메서드를 모델에 도구로 제공하는 방식을 고려할 수 있습니다. 두 방식 모두 현재 사용자가 해당 주문을 조회할 권한이 있는지 확인해야 합니다.

## 읽는 순서

1. [대규모 언어 모델 API 호출 엔지니어링 실무](../llm-basis/llm-api-engineering.md): 요청, 스트리밍 응답, 오류 처리를 이해합니다.
2. [Spring AI 애플리케이션 실무: 지식 베이스 Q&A에서 도구 호출까지](./spring-ai.md): 애프터서비스 어시스턴트를 예로 ChatClient, Advisor, Memory, RAG, 도구 호출을 이해합니다.
3. [AI 애플리케이션 시스템 설계](../system-design/ai-application-architecture.md): 비즈니스 권한, 작업 상태, 서비스 간 협업을 전체 흐름에 연결합니다.

## 자주 나오는 질문

- [`ChatClient.call()`을 호출하면 바로 요청이 나갑니까?](./spring-ai.md#이번-요청에서-spring-ai는-무엇을-담당합니까)
- [Advisor의 실행 순서가 왜 검색 결과에 영향을 줍니까?](./spring-ai.md#advisor-순서는-왜-결과에-영향을-줍니까)
- [ChatMemory를 전체 채팅 기록으로 써도 됩니까?](./spring-ai.md#chatmemory를-완전한-채팅-기록으로-써도-됩니까)
- [스트리밍 출력일 때 도구 호출은 블로킹됩니까?](./spring-ai.md#스트리밍-응답과-작업-완료는-어떻게-다릅니까)

워크플로 선택과 Spring AI Alibaba Graph 예제는 [Workflow, Graph, Loop](../agent/workflow-graph-loop.md)를 참고하세요. 이 프로젝트와 Spring AI는 API와 버전을 각각 따로 확인해야 합니다.
