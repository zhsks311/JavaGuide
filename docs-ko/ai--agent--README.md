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

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/README.md

Agent는 "도구를 호출할 줄 아는 챗봇"이 아닙니다. 작업이 길어지면 상태, 메모리, 권한, 실패 재시도, 컨텍스트 정리, 실행 경계를 모두 다뤄야 합니다.

이 **AI Agent 주제**는 Agent 애플리케이션을 이해하고 실제로 도입하려는 개발자를 위해, Agent Loop, Memory, Prompt, Context, Tools, MCP, Skills, Harness Engineering, Workflow를 하나의 엔지니어링 흐름 안에서 살펴봅니다.

## 이런 분께 추천합니다

- AI Agent의 원리와 엔지니어링 적용 방식을 이해하고 싶은 개발자.
- 도구 호출, 자동화 작업, 다단계 추론, 장기 작업 실행과 관련된 AI 애플리케이션을 만드는 엔지니어.
- Agent, MCP, Prompt, Context, Skills, 워크플로 관련 면접 질문을 준비하는 분.

## 학습 포인트

- Agent와 Workflow의 차이는 대규모 언어 모델을 호출하느냐가 아니라, 관찰, 계획, 행동, 피드백의 폐쇄 루프를 갖추었느냐에 있습니다.
- Memory는 여러 턴과 여러 작업에 걸친 정보 보존 문제를 해결하지만, 수명 주기, 저장 경계, 프라이버시 거버넌스를 반드시 설계해야 합니다.
- Prompt Engineering은 지시문의 표현에 더 초점을 두고, Context Engineering은 올바른 정보를 올바른 시점에 컨텍스트에 넣는 일에 더 초점을 둡니다.
- MCP, Skills, Harness Engineering은 Agent가 실제 도구와 환경에 안정적이고 안전하며 확장 가능하게 연결될 수 있는지를 좌우합니다.

## 권장 읽기 순서

1. [AI Agent 핵심 개념](ai--agent--agent-basis.md): 먼저 Agent에 대한 전체적인 인식을 만듭니다.
2. [대규모 언어 모델 프롬프트 엔지니어링](ai--agent--prompt-engineering.md), [컨텍스트 엔지니어링](ai--agent--context-engineering.md): 지시문과 컨텍스트가 함께 출력에 어떤 영향을 주는지 이해합니다.
3. [AI Agent 메모리 시스템](ai--agent--agent-memory.md): 단기 메모리, 장기 메모리, 메모리 수명 주기를 보완합니다.
4. [1만 자로 파헤치는 MCP 프로토콜](ai--agent--mcp.md), [1만 자로 상세히 풀어보는 Agent Skills](ai--agent--skills.md): 도구 연결과 기능 확장을 이해합니다.
5. [멀티 Agent 협업 시스템 설계](ai--agent--multi-agent.md): 작업 분할, 상태 공유, 동시성 충돌, 실패 복구를 이해합니다.
6. [Harness Engineering: 6계층 점검 프레임워크, 컨텍스트 관리와 엔지니어링 실천](ai--agent--harness-engineering.md), [AI 워크플로의 Workflow, Graph, Loop](ai--agent--workflow-graph-loop.md), [Loop Engineering이란 무엇인가](ai--agent--loop-engineering.md): 프로덕션 수준의 Agent 엔지니어링으로 들어갑니다.

읽을 때는 세 가지 루프를 구분해야 합니다.

| 계층                  | 담당하는 일                                                                  | 관련 글                                                                 |
| --------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 내부 Agent Loop       | 한 번의 작업 안에서 추론, 도구 호출, 결과 읽기를 반복하다가 완료되거나 중단 조건이 충족되면 끝납니다. | [Agent 핵심 개념](ai--agent--agent-basis.md#agent-loop란-무엇인가요)                    |
| 워크플로 그래프의 백 에지 | 상태와 조건에 따라 앞선 노드로 돌아가 부분 흐름을 계속 반복하게 합니다.      | [Workflow, Graph, Loop](ai--agent--workflow-graph-loop.md#loop-graph-위에서의-되돌아가기) |
| 외부 Loop Engineering | 기존 루프를 CI, 예약 작업, 중단 조건에 연결해 다음 작업 라운드를 언제 시작할지 결정합니다. | [Loop Engineering](ai--agent--loop-engineering.md)                               |

## 핵심 글

- [AI Agent 핵심 개념](ai--agent--agent-basis.md): AI Agent의 발전 흐름을 정리하고, Agent Loop, Context Engineering, Tools 등록 같은 기본 개념을 설명합니다.
- [AI Agent 메모리 시스템](ai--agent--agent-memory.md): 단기 메모리와 장기 메모리 설계를 깊이 있게 이해하고, 메모리 저장 형태, 수명 주기 연산, 프로덕션 수준의 엔지니어링 최적화 전략을 익힙니다.
- [멀티 Agent 협업 시스템 설계](ai--agent--multi-agent.md): 작업 계약, 공유 상태, 충돌 처리부터 체크포인트, 인수인계, 보상, 사람 개입까지 다룹니다.
- [대규모 언어 모델 프롬프트 엔지니어링](ai--agent--prompt-engineering.md): Prompt의 네 가지 요소와 일반적인 기법부터 기업 수준의 보안 실천까지 다룹니다.
- [컨텍스트 엔지니어링](ai--agent--context-engineering.md): 정적 규칙 구성, 동적 정보 연결, Token 예산 기반 서비스 저하(Fallback) 등 핵심 기술을 익힙니다.
- [1만 자로 상세히 풀어보는 Agent Skills](ai--agent--skills.md): Skills의 설계 철학과, Skills가 Prompt, MCP, Function Calling과 본질적으로 어떻게 다른지 이해합니다.
- [1만 자로 파헤치는 MCP 프로토콜](ai--agent--mcp.md): MCP 프로토콜의 핵심 개념, 아키텍처 설계, 프로덕션 수준의 모범 사례를 이해합니다.
- [Harness Engineering: 6계층 점검 프레임워크, 컨텍스트 관리와 엔지니어링 실천](ai--agent--harness-engineering.md): OpenAI, Anthropic, Stripe 등 팀이 Agent 엔지니어링에서 취한 실천 방식을 분석합니다.
- [AI 워크플로의 Workflow, Graph, Loop](ai--agent--workflow-graph-loop.md): 전통적인 워크플로와 AI 워크플로의 차이를 비교하고, Spring AI Alibaba와 LangGraph 구현을 다룹니다.
- [Loop Engineering이란 무엇인가? 왜 새 병에 담은 옛 술이라고 할까?](ai--agent--loop-engineering.md): Loop Engineering을 Agent Loop, Context, Harness, Skills, MCP, 검증 폐쇄 루프 안에 다시 놓고, 무엇이 정말 새로운지 이해합니다.

도구 호출과 평가에 관한 전체 내용은 기존 글에 있습니다.

- [구조화된 출력과 Function Calling](ai--llm-basis--structured-output-function-calling.md): 도구 호출의 전체 경로, 권한, 2차 확인, 멱등성, 감사, 타임아웃, Java 예제를 다룹니다.
- [Agent 애플리케이션은 어떻게 평가하나](ai--llm-basis--llm-evaluation.md#agent-애플리케이션은-어떻게-평가할까): 작업 완료율, 도구 호출, 실행 궤적, 오류 복구, 여러 번 실행했을 때의 일관성 등의 지표를 다룹니다.

## 자주 나오는 질문

- Agent와 Workflow, Chatbot, 일반적인 도구 호출은 무엇이 다른가요?
- Agent Loop에서 관찰, 계획, 행동, 반성은 각각 어떤 역할을 하나요?
- Memory에는 무엇을 저장하고 무엇을 저장하지 말아야 하나요? 오염과 프라이버시 위험은 어떻게 피하나요?
- Prompt Engineering과 Context Engineering을 왜 같은 것으로 봐서는 안 되나요?
- MCP, Skills, Function Calling의 경계는 각각 어디에 있나요?
- 장기 작업 Agent는 컨텍스트, 권한, 실패 재시도, 관측 가능성을 어떻게 제어하나요?

## 관련 주제

- [AI 애플리케이션 개발 지식 체계](ai--README.md)
- [대규모 언어 모델 기초 주제](ai--llm-basis--README.md)
- [RAG 주제](ai--rag--README.md)
- [AI 애플리케이션 개발 면접 질문 주제](ai--interview-questions--README.md)
- [Agent 프로젝트 면접에서는 어떻게 설명할까?](ai--interview-questions--agent-project-interview-guide.md)

## 정리

Agent의 엔지니어링 문제는 작업이 길어질수록 하나씩 드러납니다. 모델은 루프 안에서 상태를 바탕으로 의사결정을 해야 하고, 과거 정보는 저장하고 검색할 수 있어야 하며, 외부 도구에는 명확한 연결, 권한, 감사 규칙이 필요하고, 실패는 재현하고 처리할 수 있어야 합니다.

읽을 때는 먼저 Agent, Workflow, 일반적인 도구 호출의 역할을 구분한 다음, Prompt, Context, Memory, MCP, Skills, Harness로 이어지는 흐름을 따라 구현 세부 사항을 채워 나가면 좋습니다. 실제 프로젝트에서는 검증 가능한 최소한의 폐쇄 루프에서 시작해, 실제로 나타나는 컨텍스트, 비용, 권한, 안정성 문제에 따라 메커니즘을 추가하면 됩니다.
