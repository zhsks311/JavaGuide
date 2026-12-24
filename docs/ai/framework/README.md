---
title: AI 애플리케이션 프레임워크 특집
description: Java와 Python 개발자는 AI 애플리케이션 프레임워크를 어떻게 선택해야 할까요? 모델 호출, 지식 베이스 질의응답부터 Agent와 워크플로까지, Spring AI, LangChain4j, LangChain, LangGraph 등 프레임워크의 핵심 개념과 동작 원리를 살펴봅니다.
category: AI
---

Spring AI, LangChain4j, LangChain은 모두 도구 호출을 지원합니다. 똑같이 모델에 주문 조회 도구를 제공했는데, 어떤 인터페이스는 도구 호출 요청 하나만 반환하고, 어떤 인터페이스는 이미 주문 조회를 마치고 답변까지 생성하는 이유는 무엇일까요?

이 특집은 Java와 Python 개발자가 자주 쓰는 인터페이스에서 출발해, 요청 하나의 흐름을 따라가며 프레임워크가 메시지를 구성하고, 자료를 검색하고, 도구를 실행하고, 작업이 중단된 뒤 어떻게 이어서 진행하는지 살펴봅니다.

## 읽는 순서

AI 애플리케이션 개발을 처음 접한다면 먼저 [AI 애플리케이션 프레임워크 핵심 개념과 선택 가이드](./ai-framework-selection.md)를 읽어 보시기 바랍니다. 모델 SDK, 애플리케이션 프레임워크, Agent, 워크플로가 각각 어떤 문제를 해결하는지 정리할 수 있습니다. 이미 그중 하나의 프레임워크를 사용하고 있다면 해당 문서를 바로 골라 읽어도 됩니다.

### Java 개발자는 어떤 글부터 읽으면 좋을까요?

- [Spring AI](./spring-ai.md)는 Spring Boot에 익숙한 분께 적합합니다. 먼저 `ChatClient`가 모델 요청 한 건을 어떻게 구성하는지 살펴본 뒤, Advisor가 세션 메모리, 검색, 도구 호출을 어떻게 연결하는지 확인해 보세요.
- [LangChain4j](./langchain4j.md)는 Java 인터페이스 하나에서 출발합니다. AI Services가 동적 프록시를 통해 메서드 인자를 메시지로 바꾸고, 모델의 응답을 다시 메서드의 반환값으로 변환하는 과정을 살펴봅니다.
- [Spring AI Alibaba](./spring-ai-alibaba.md)는 Agent와 그래프 오케스트레이션의 역할 분담을 소개합니다. 여러 Agent가 작업을 병렬로 처리하거나, 결과를 병합하거나, 중간에 사용자 확인을 기다려야 한다면 이 글을 중점적으로 읽어 보세요.
- [AgentScope Java](./agentscope-java.md)는 `ReActAgent`의 실행 과정을 소개하고, 하나의 Agent가 여러 세션을 어떻게 처리하는지, 프로그램이 그중 한 번의 호출을 어떻게 추적하고 중단하는지 설명합니다.

### Python 개발자는 어떤 글부터 읽으면 좋을까요?

- [LangChain](./langchain.md)은 프롬프트 템플릿, 모델, 출력 파서가 어떻게 조합되어 Chain이 되는지, 그리고 Agent가 도구 실행 결과를 바탕으로 다음 행동을 어떻게 결정하는지 소개합니다.
- [LangGraph](./langgraph.md)는 작업 실행 과정을 직접 제어하고 싶은 분께 적합합니다. 노드가 상태를 어떻게 읽고 쓰는지, 병렬 실행 결과를 어떻게 병합하는지, 작업이 실패했을 때 어디서부터 이어서 실행하는지를 중점적으로 보세요.
- [LlamaIndex](./llamaindex.md)는 문서 로딩과 인덱스 구축부터 검색, 답변 합성, 원문 인용까지 다룹니다. 주로 지식 베이스 Q&A를 만든다면 이 글부터 읽어 보세요.
- [OpenAI Agents SDK](./openai-agents-sdk.md)는 `Runner`의 실행 루프, Agent 간 작업 핸드오프(handoff), 그리고 승인 후 실행을 재개하는 방법을 설명합니다.

## 자주 나오는 질문

몇몇 질문은 여러 프레임워크의 실행 과정을 나란히 놓고 보면 이해하기 더 쉽습니다.

- **주문을 한 번 조회하는 동안 모델이 두 번 호출되면, 지식 베이스는 몇 번 조회됩니까?** [Spring AI의 Advisor 순서](./spring-ai.md#사용자는-한-번만-질문했는데-벡터-db는-왜-두-번-조회됩니까)와 [LangChain4j의 검색 증강](./langchain4j.md#도구-실행이-끝나면-다시-검색해야-할까)을 비교하며, 검색이 도구 루프의 어느 단계에서 일어나는지 확인해 보세요.
- **같은 딕셔너리를 반환하는데, 어떤 때는 메시지가 하나 추가되고 어떤 때는 상태 필드가 업데이트되는 이유는 무엇입니까?** [LangChain의 도구 반환값](./langchain.md#도구가-반환한-딕셔너리는-agent의-상태에-자동으로-기록될까)과 [LangGraph의 노드 반환값](./langgraph.md#node는-state-전체를-반환해야-하나요)을 비교해 보세요.
- **같은 묶음의 도구 중 하나만 승인이 필요하다면, 나머지 도구는 실행됩니까?** [Spring AI Alibaba의 도구 노드](./spring-ai-alibaba.md#신청-제출만-막았는데-왜-영수증-조회까지-되지-않았을까)와 [OpenAI Agents SDK의 함수 도구](./openai-agents-sdk.md#같은-턴의-다른-도구는-승인이-필요-없는데-실행되었을까요)를 비교해 보세요.

### 문제별로 글 찾기

- [모델 SDK와 AI 애플리케이션 프레임워크는 무엇이 다른가요?](./ai-framework-selection.md#모델-sdk와-ai-애플리케이션-프레임워크는-어떻게-다른가요)
- [Spring AI가 검색을 도구 루프 밖으로 옮기면 왜 세션 메모리에 영향을 주나요?](./spring-ai.md#검색을-도구-루프-밖으로-옮겼는데-왜-옛-규정까지-함께-돌아올까요)
- [LangChain4j의 인터페이스에는 구현 클래스가 없는데, 메서드는 누가 실행하나요?](./langchain4j.md#구현-클래스를-작성하지-않았는데-인터페이스의-메서드는-누가-실행하나요)
- [Spring AI Alibaba에서 두 Agent가 모두 실행되었는데 왜 응답이 하나 빠지나요?](./spring-ai-alibaba.md#두-agent-모두-실행됐는데-답변이-하나-빠진-이유는)
- [AgentScope Java에서 특정 호출만 중단하려면 어떻게 하나요?](./agentscope-java.md#정지되는-것은-어느-호출일까요)
- [LangChain으로 모델에 도구를 바인딩하면 함수가 실행되나요?](./langchain.md#모델이-도구-이름을-반환하면-함수가-실행될까)
- [LlamaIndex는 노드를 두 개만 검색했는데 왜 답변에는 인용이 세 개 있나요?](./llamaindex.md#노드를-두-개만-검색했는데-왜-인용이-세-개일까요)
- [Agent 간에 작업을 넘기는 것과 다른 Agent를 도구로 사용하는 것은 무엇이 다른가요?](./openai-agents-sdk.md#handoff와-agent를-도구로-사용하는-것은-어떻게-다른가요)
- [LangGraph는 진행 상태를 어떻게 저장하고, 작업을 어떻게 일시 중지하고 재개하나요?](./langgraph.md#langgraph는-진행-상황을-어떻게-저장하고-작업을-일시-중지하고-재개하나요)

## 관련 주제

- [대규모 모델 API 호출 엔지니어링 실전](../llm-basis/llm-api-engineering.md)
- [AI Agent 핵심 개념](../agent/agent-basis.md)
- [AI 워크플로우의 Workflow, Graph, Loop](../agent/workflow-graph-loop.md)
- [AI 애플리케이션 시스템 설계](../system-design/ai-application-architecture.md)
