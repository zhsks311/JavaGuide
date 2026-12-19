---
title: "AI Agent 주제: Agent Loop, Memory, Prompt, Context, MCP, Skills"
description: AI Agent 면접과 학습 로드맵. Agent Loop, Memory, Prompt Engineering, Context Engineering, MCP, Agent Skills, Harness Engineering, AI 워크플로를 다룹니다.
category: AI
tag:
  - AI Agent
  - 대규모 언어 모델
  - AI 애플리케이션 개발
sidebar: false
---

"오늘 아침 `user-service` 인터페이스가 왜 이렇게 느린지 좀 봐줘."

직접 원인을 찾는다고 해 봅시다. 슬로우 SQL 알림이 보이면 실행 계획을 확인하러 갈 것입니다. 같은 시간대에 Full GC가 자주 발생했다면 먼저 GC 로그부터 열어 볼 가능성이 큽니다. **다음에 무엇을 볼지는 직전 단계에서 무엇을 확인했느냐에 달려 있습니다.**

이 판단을 대규모 언어 모델에 맡길 수도 있습니다. 프로그램은 모니터링을 조회하고 로그를 읽어 그 결과를 모델에 넘기고, 모델은 다음에 어떻게 조사할지 결정합니다. 이것이 아래에서 소개할 **Agent Loop**입니다.

<!-- markdownlint-configure-file {"MD033":{"allowed_elements":["span"]}} -->
<!-- 기존 버전 소절의 앵커를 유지해 이미 공유된 링크와 호환되도록 합니다. -->

<span id="适合谁看"></span>

## 권장 읽기 순서

Agent를 처음 접한다면 먼저 [AI Agent 핵심 개념](./agent-basis.md)을 읽은 뒤, [구조화된 출력과 Function Calling](../llm-basis/structured-output-function-calling.md)의 Java 예제를 보시길 권합니다.

첫 번째 글에 나온 슬로우 SQL 조회 도구를 예로 들어 보겠습니다. **모델이 `query_slow_sql`과 일련의 파라미터를 반환했을 때, 슬로우 SQL 로그를 이미 조회한 것일까요?** 아직 아닙니다. 애플리케이션이 파라미터를 받아 검증을 통과시킨 뒤에야 해당 조회 도구를 호출합니다.

## 핵심 글

이어서 자신이 맞닥뜨린 문제에 따라 골라 읽으면 됩니다.

| 마주한 문제 | 추천 글 |
| ---------------------------------------------------- | --------------------------------------------------- |
| 모델에게 Java 코드 안의 반복문 DB 조회 문제를 점검해 달라고 하려면 어떻게 해야 할까요? | [프롬프트 엔지니어링](./prompt-engineering.md) |
| 로그가 만 줄이 넘는데, 전부 모델에게 보내야 할까요? | [컨텍스트 엔지니어링](./context-engineering.md) |
| 세션을 바꿔도 Agent가 프로젝트가 Java 21로 업그레이드되었다는 사실을 기억하게 하려면 어떻게 해야 할까요? | [Agent 메모리 시스템](./agent-memory.md) |
| IDE와 직접 만든 Agent가 하나의 조회 도구를 함께 쓰게 하려면 어떻게 연결해야 할까요? | [MCP 프로토콜](./mcp.md) |
| 장애를 조사할 때마다 팀의 점검 체크리스트를 붙여 넣어야 할까요? | [Agent Skills](./skills.md) |
| 조사 과정은 유연하게 조정하되, 승인과 알림의 순서는 어떻게 고정할까요? | [Workflow, Graph, Loop](./workflow-graph-loop.md) |
| 여러 Agent에게 나누어 조사시켰는데 그중 하나가 타임아웃되면 어떻게 해야 할까요? | [멀티 Agent 협업 시스템 설계](./multi-agent.md) |
| 모델이 테스트가 통과했다고 말하는데, 테스트가 정말 실행되었는지 어떻게 확인할까요? | [Harness Engineering](./harness-engineering.md) |
| 테스트가 통과하지 못했다면, Agent에게 한 번 더 수정시켜야 할까요? | [Loop Engineering](./loop-engineering.md) |

도구 호출과 평가에 관한 전체 내용은 기존 글에 있습니다.

- [구조화된 출력과 Function Calling](../llm-basis/structured-output-function-calling.md): 도구 호출의 전체 경로, 권한, 2차 확인, 멱등성, 감사, 타임아웃, Java 예제를 다룹니다.
- [Agent 애플리케이션은 어떻게 평가하나](../llm-basis/llm-evaluation.md#agent-애플리케이션은-어떻게-평가할까): 작업 완료율, 도구 호출, 실행 궤적, 오류 복구, 여러 번 실행했을 때의 일관성 등의 지표를 다룹니다.

## 학습 포인트

이 글들에서는 Loop가 여러 번 언급됩니다. 아래 예시와 함께 보면서, 매번 반복 실행되는 부분이 어디인지 살펴보세요.

| 계층                  | 담당하는 일                                                                       | 해당 문서                                                               |
| --------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 내부 Agent Loop       | 하나의 작업 안에서 추론, 도구 호출, 결과 읽기를 반복하다가 완료되거나 중단 조건이 발동하면 끝납니다. | [Agent 핵심 개념](./agent-basis.md#agent-loop란-무엇인가요)                   |
| 워크플로 그래프의 백 에지 | 상태와 조건에 따라 앞선 노드로 되돌아가 부분 흐름을 계속 반복합니다.              | [Workflow, Graph와 Loop](./workflow-graph-loop.md#loop-graph-위에서의-되돌아가기)  |
| 외부 Loop Engineering | 기존 루프를 CI, 예약 작업, 중단 조건에 연결해 다음 작업 라운드를 언제 시작할지 결정합니다. | [Loop Engineering](./loop-engineering.md)                               |

<span id="总结"></span>

## 자주 나오는 질문

- [워크플로로도 조건 판단을 할 수 있는데, 언제 Agent가 필요한가요?](./agent-basis.md#언제-agent를-쓰고-언제-workflow를-쓰나요)
- [장기 기억과 RAG 모두 벡터 데이터베이스를 쓸 수 있는데, 무엇이 다른가요?](./agent-memory.md#장기-메모리와-rag는-어떻게-다른가요)
- [컨텍스트를 압축한 뒤, 핵심 정보가 빠지지 않았는지 어떻게 확인하나요?](./context-engineering.md#컨텍스트-압축-후-정보가-손실되지-않았는지-어떻게-확인할까)
- [Function Calling이 있는데 왜 MCP가 또 필요한가요?](./mcp.md#mcp-function-calling-agent는-어떤-관계인가)
- [Agent가 작업을 완료했는지 어떻게 평가하나요?](../llm-basis/llm-evaluation.md#agent-애플리케이션은-어떻게-평가할까)

더 많은 질문은 [Agent 자주 나오는 면접 질문](../interview-questions/agent-interview-questions.md)을 참고하세요.

## 관련 주제

- [AI 애플리케이션 개발 지식 체계](../README.md)
- [대규모 언어 모델 기초 주제](../llm-basis/README.md)
- [RAG 주제](../rag/README.md)
- [AI 애플리케이션 개발 면접 질문 주제](../interview-questions/README.md)
- [Agent 프로젝트 면접에서는 어떻게 설명할까?](../interview-questions/agent-project-interview-guide.md)

<!-- @include: @article-footer.snippet.md -->
