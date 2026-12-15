---
title: Java AI 프레임워크 특집
description: Spring AI의 비즈니스 요청 하나에서 출발해 모델 상호작용, 검색, 세션 메모리, 도구 호출과 애플리케이션의 책임을 이해하고, Java 백엔드와 AI 애플리케이션 설계를 연결합니다.
category: AI
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/framework/README.md

모델, RAG, 도구 호출의 기초를 갖췄다면, 이런 기능을 기존 Java 애플리케이션에 어떻게 연결하는지도 이해해야 합니다. 이 특집에서는 먼저 비즈니스 요청 하나의 흐름을 따라 Spring AI를 살펴보며, 컴포넌트별 책임, 실행 순서, 제약 사항을 중점적으로 설명합니다.

## 읽는 순서

1. [대규모 언어 모델 API 호출 엔지니어링 실무](ai--llm-basis--llm-api-engineering.md): 요청, 스트리밍 응답, 오류 처리를 이해합니다.
2. [Spring AI 애플리케이션 실무: 지식 베이스 Q&A에서 도구 호출까지](ai--framework--spring-ai.md): 애프터서비스 어시스턴트를 예로 ChatClient, Advisor, Memory, RAG, 도구 호출을 이해합니다.
3. [AI 애플리케이션 시스템 설계](ai--system-design--ai-application-architecture.md): 비즈니스 권한, 작업 상태, 서비스 간 협업을 전체 흐름에 연결합니다.

## 자주 나오는 질문

- ChatClient, ChatModel, Advisor는 각각 어떤 역할을 담당합니까?
- 검색, 세션 메모리, 도구 호출의 순서가 왜 결과에 영향을 줍니까?
- ChatMemory가 전체 채팅 기록과 감사 기록을 대체할 수 없는 이유는 무엇입니까?
- 스트리밍 출력을 지원한다고 해서 모든 도구가 논블로킹 방식으로 실행된다는 뜻입니까?

워크플로 선택과 Spring AI Alibaba Graph 예제는 [Workflow, Graph, Loop](ai--agent--workflow-graph-loop.md)를 참고하세요. 이 프로젝트와 Spring AI는 API와 버전을 각각 따로 확인해야 합니다.
