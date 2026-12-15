---
title: AI Agent 면접 질문 정리
description: AI Agent 빈출 면접 질문을 체계적으로 정리했습니다. Agent 핵심 개념, Agent Loop, Memory, Prompt Engineering, Context Engineering, MCP, Agent Skills, Harness Engineering, Workflow, Graph는 물론 외부 Loop의 트리거, 중단, 사람 개입 같은 엔지니어링 포인트를 다루며 관련 참고 문서를 함께 제공합니다.
category: AI
tag:
  - Agent 면접
  - AI Agent
  - AI 면접
head:
  - - meta
    - name: keywords
      content: AI Agent 면접 질문,Agent 면접 질문,AI Agent 면접,Agent Loop 면접,Agent Memory 면접 질문,MCP 면접 질문,Prompt 엔지니어링 면접 질문,Context Engineering 면접,Harness Engineering 면접,Agent Skills 면접 질문,Workflow 면접,Graph Loop 면접,외부 Loop,Loop Engineering,중단 조건,사람 개입
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/interview-questions/agent-interview-questions.md

Agent는 작업을 받으면 컨텍스트를 읽고, 다음 동작을 결정하고, 도구를 호출하고, 결과를 관찰한 다음, 계속할지 끝낼지 사람에게 넘길지를 판단해야 합니다. AI Agent 면접 질문은 대체로 이 실행 흐름을 따라 전개되며, Memory, MCP, Skills, Harness, Workflow도 모두 이 흐름 안에 놓고 이해할 수 있습니다.

질문은 JavaGuide AI Agent 특집의 장 구성에 따라 묶었습니다. 각 그룹마다 상세 문서를 첨부했으며, 여기서는 출제 포인트와 질문만 정리하고 답변은 반복해서 풀어 쓰지 않습니다.

## Agent 기초

관련 내용: [《AI Agent 핵심 개념: Agent Loop, Plan-and-Execute, 구조화된 작업 계약, Agentic Workflows, Tools 등록》](ai--agent--agent-basis.md), [《멀티 Agent 협업 시스템 설계: 작업 분할, 상태 공유, 충돌 처리, 실패 복구》](ai--agent--multi-agent.md)

도구 호출의 전체 흐름, 권한, 2차 확인, 멱등성, 감사, 타임아웃과 Java 예제는 [구조화된 출력과 Function Calling](ai--llm-basis--structured-output-function-calling.md)을 참고하세요. 작업 완료율, 도구 호출, 실행 궤적 같은 평가 지표는 [Agent 애플리케이션은 어떻게 평가합니까](ai--llm-basis--llm-evaluation.md#agent-애플리케이션은-어떻게-평가할까)를 참고하세요.

이 파트는 보통 Agent의 정의에서 시작해, 이어서 실행 루프와 오케스트레이션 방식을 꼬리 질문으로 묻습니다. 준비할 때는 Chatbot, Workflow, Agent가 작업 경로, 상태, 도구 사용에서 어떻게 다른지 구분할 수 있어야 합니다.

자주 나오는 면접 질문:

- AI Agent란 무엇입니까? 일반 Chatbot과 어떻게 다릅니까?
- Agent = LLM + Planning + Memory + Tools 라는 공식은 어떻게 이해해야 합니까?
- Agent Loop의 전체 흐름은 어떻게 됩니까?
- Agent와 전통적인 프로그래밍, Workflow의 핵심적인 차이는 무엇입니까?
- ReAct, Plan-and-Execute, Reflection, Multi-Agent는 각각 어떤 시나리오에 적합합니까?
- Tools를 등록할 때 도구의 description이 왜 중요합니까?
- 언제 순수 Agent를 쓰고, 언제 Workflow나 Agentic Workflow를 씁니까?
- Multi-Agent 협업의 주요 문제는 무엇입니까? 프로덕션에서 왜 무작정 Multi-Agent를 도입하면 안 됩니까?

![AI Agent 핵심 아키텍처](https://oss.javaguide.cn/github/javaguide/ai/agent/agent-core-arch.png)

![Agent Loop 작업 흐름](https://oss.javaguide.cn/github/javaguide/ai/agent/agent-loop-flow.png)

## Agent Memory

관련 내용: [《AI Agent 메모리 시스템: 단기 기억, 장기 기억, 기억 진화 메커니즘》](ai--agent--agent-memory.md)

Memory 질문은 정보가 어디서 오는지, 얼마나 오래 보관하는지, 언제 읽어 오는지, 그리고 만료나 충돌이 생기면 어떻게 처리하는지까지 이어집니다. 채팅 기록, 현재 작업 상태, 세션 간 기억은 각각 나누어 논의해야 합니다.

자주 나오는 면접 질문:

- Agent의 단기 기억과 장기 기억은 어떻게 다릅니까?
- Agent 메모리 시스템은 어떤 핵심 문제를 해결해야 합니까?
- 벡터 메모리와 Markdown 메모리는 각각 어떤 시나리오에 적합합니까?
- Auto Memory란 무엇입니까? 왜 무한정 자동으로 기록하게 둘 수 없습니까?
- 팀이 공유하는 기억 중 어떤 것은 Git과 Code Review로 관리하는 것이 맞고, 어떤 것은 데이터베이스가 더 적합합니까?
- 기억 압축, 기억 만료, 기억 충돌은 어떻게 처리해야 합니까?
- 장기 기억이 컨텍스트를 오염시키는 것을 어떻게 막습니까?
- 면접에서 "기억이 있다"는 것이 단순히 채팅 기록을 저장하는 것이 아니라는 점을 어떻게 설명합니까?

![Agent 기억 분류 전체 지도](https://oss.javaguide.cn/github/javaguide/ai/agent/agent-memory-memory-taxonomy.svg)

## Prompt와 Context Engineering

관련 내용: [《대규모 언어 모델 프롬프트 엔지니어링(Prompt Engineering)이란 무엇인가? 프롬프트 기법에는 어떤 것이 있는가?》](ai--agent--prompt-engineering.md), [《컨텍스트 엔지니어링(Context Engineering)이란 무엇인가? Prompt Engineering과 어떻게 다른가?》](ai--agent--context-engineering.md)

Prompt 질문은 지시를 어떻게 표현하는가에 주목하고, Context 질문은 여기에 더해 이력 상태, 도구 결과, 검색 근거, 작업 계획을 어떻게 적재하는가까지 다룹니다. 장기 작업에서의 잘라내기, 압축, 격리도 자주 나오는 꼬리 질문입니다.

자주 나오는 면접 질문:

- Prompt Engineering과 Context Engineering은 어떻게 다릅니까?
- Prompt의 네 가지 요소인 Role, Task, Context, Format은 각각 어떤 문제를 해결합니까?
- Few-Shot, CoT, 작업 분해, 구조화된 출력은 각각 어떤 시나리오에 적합합니까?
- Prompt 주입 공격이란 무엇입니까? 일반적인 방어 방법에는 무엇이 있습니까?
- Agent 시나리오에서는 왜 Prompt만 최적화해서는 부족합니까?
- Context Engineering은 어떤 문제를 해결해야 합니까?
- 정적 규칙, 동적 정보, 도구 결과, 메모리는 어떻게 컨텍스트에 들어가야 합니까?
- 장기 작업에서 컨텍스트가 넘칠 때 Compaction, 구조화된 노트, Sub-agent는 각각 어떻게 활용합니까?
- 컨텍스트를 압축할 때 반드시 보존해야 하는 정보는 무엇입니까? 요약이 작업 제약, 핵심 사실, 미완료 사항을 빠뜨리지 않았는지 어떻게 점검합니까? 참고: [압축 후 정보 검증](ai--agent--context-engineering.md#컨텍스트-압축-후-정보가-손실되지-않았는지-어떻게-확인할까).
- 도구가 대량의 로그나 긴 문서를 반환할 때 Token 비용을 어떻게 통제합니까? 잘라내거나 요약한 뒤에도 장애 분석에 필요한 원본 근거를 어떻게 남깁니까? 참고: [압축 후 인수인계 기록](ai--agent--context-engineering.md#압축-후-인수인계-기록에는-무엇이-남는가).

![Prompt engineering vs. context engineering](https://oss.javaguide.cn/github/javaguide/ai/context-engineering/context-engineering-vs-prompt-engineering.png)

## MCP와 Agent Skills

관련 내용: [《Model Context Protocol (MCP)이란 무엇인가? Function Calling, Agent와는 어떤 관계인가?》](ai--agent--mcp.md), [《Agent Skills란 무엇인가? Prompt, MCP와는 정확히 무엇이 다른가?》](ai--agent--skills.md)

Function Calling, MCP, Skills는 서로 다른 단계에 위치합니다. 모델은 호출 의도를 표현해야 하고, 호스트는 도구를 연결해야 하며, Agent는 작업을 완수하는 데 필요한 절차와 자료를 로드해야 합니다. 이 묶음의 질문은 권한, 파라미터 검증, 타임아웃, 감사로 이어지는 경우가 많습니다.

자주 나오는 면접 질문:

- MCP는 어떤 문제를 해결합니까? 왜 흔히 AI 분야의 USB-C에 비유됩니까?
- MCP Client, MCP Server, Host는 각각 무엇입니까?
- MCP의 Tools, Resources, Prompts는 각각 어떤 문제를 해결합니까?
- MCP와 Function Calling은 어떻게 다릅니까?
- 프로덕션 수준의 MCP Server에는 어떤 보안 거버넌스가 필요합니까?
- Agent Skills란 무엇입니까? Prompt, MCP, Function Calling과의 경계는 어디입니까?
- Skills는 왜 지연 로딩해야 합니까? Skill 수가 늘어났을 때 관련 없는 지시와 참고 자료가 컨텍스트를 가득 채우는 것을 어떻게 막습니까? 참고: [지연 로딩과 점진적 공개](ai--agent--skills.md#지연-로딩과-점진적-공개progressive-disclosure).
- Skill 라우팅은 어떻게 합니까? 왜 RAG와 비슷하지만 목표는 다릅니까?
- 구체적인 작업 하나를 위한 Skill은 어떻게 설계합니까? 어떤 내용은 `SKILL.md`에 넣고, 어떤 내용은 참고 파일로 분리하며, 어떤 내용은 스크립트 실행에 맡깁니까? 참고: [Skill 파일 구성](ai--agent--skills.md#실제-프로젝트에서는-파일을-어떻게-구성할까).
- Skill의 버전 관리는 어떻게 합니까? 업데이트 후 서로 다른 서비스 인스턴스와 실행 중인 작업은 버전을 어떻게 선택합니까? 참고: [Skill 버전과 작업 바인딩](ai--agent--skills.md#skill이-업데이트되면-실행-중인-작업은-어느-버전을-쓰는가).
- Skill 지시, MCP 도구 반환값, 지식 베이스 자료가 충돌할 때 출처, 유효한 버전, 업무 규칙을 어떻게 대조합니까? 참고: [출처 충돌 처리](ai--agent--skills.md#skill-도구-결과-지식-베이스가-충돌하면-누구-말을-따라야-하는가).

## Harness Engineering

관련 내용: [《Harness Engineering: 6계층 점검 프레임워크, 컨텍스트 관리와 엔지니어링 실무》](ai--agent--harness-engineering.md)

Harness Engineering은 모델 바깥의 실행 환경, 즉 작업 관리, 컨텍스트 공급, 도구 피드백, 검증, 오류 복구에 주목합니다. 관련 질문은 대개 이런 추상적인 개념을 구체적인 컴포넌트로 풀어 설명하도록 요구합니다.

자주 나오는 면접 질문:

- Harness Engineering이란 무엇입니까? Prompt Engineering, Context Engineering과는 어떤 관계입니까?
- 왜 Agent = Model + Harness라고 합니까?
- JavaGuide AI Agent 특집이 정리한 Harness 6계층 점검 프레임워크는 각각 어떤 문제를 해결합니까?
- 모델 성능이 업그레이드되면 Harness의 일부 메커니즘을 왜 다시 검증해야 합니까?
- 컨텍스트 오염, 코드 엔트로피 누적, 도구 호출 신뢰성은 각각 어떻게 관리합니까?
- Agent 엔지니어링에서 평가기, 검증기, 작업 상태 관리가 왜 필요합니까?
- 일선 팀이 Agent 엔지니어링을 할 때 공통적으로 겪는 어려움은 무엇입니까?

![Harness와 Prompt/Context Engineering의 관계](https://oss.javaguide.cn/github/javaguide/ai/harness/harness-engineering-layers-arch.png)

## Workflow, Graph, Loop

관련 내용: [《AI 워크플로의 Workflow, Graph, Loop: 개념에서 구현까지》](ai--agent--workflow-graph-loop.md), [《Loop Engineering이란 무엇인가? 왜 새 병에 담은 옛 술이라고 하는가?》](ai--agent--loop-engineering.md)

워크플로 질문은 주로 흐름 구조, 상태 저장, 루프 제어를 점검합니다. Node, Edge, State를 설명하는 것 외에도 중단 후 재개, 병렬 업데이트, 중단 조건 같은 엔지니어링 문제를 준비해야 합니다. 여기서 외부 Loop Engineering이란 이미 있는 루프를 CI, 스케줄 작업, 중단 조건에 연결하는 엔지니어링 실무를 뜻하며, 핵심은 어떻게 스케줄링하고, 검증하고, 멈추는가입니다.

자주 나오는 면접 질문:

- AI 시스템에 워크플로가 왜 필요합니까?
- Workflow, Graph, Loop는 서로 어떤 관계입니까?
- Graph Loop와 Agent Loop는 어떻게 다릅니까?
- 외부 Loop는 누가 다음 라운드를 트리거합니까? CI 이벤트, 스케줄 작업, 목표 점검, 사람의 승인 중 무엇입니까?
- 외부 Loop와 작업 하나 내부의 Agent Loop는 어떻게 다르며, 상태와 검증 결과는 어떻게 인계됩니까?
- 어떤 작업은 무인 실행에 적합하지 않습니까? 믿을 만한 검수 신호가 없거나, 위험도가 높은 쓰기 작업이 포함되거나, 업무 판단이 필요할 때 어떻게 멈추고 사람에게 넘깁니까?
- Loop가 무한 루프에 빠지는 것을 어떻게 막습니까?
- State의 업데이트 전략은 어떻게 선택합니까? Replace, Append, Reducer는 각각 어떤 필드에 적합합니까?
- 조건 엣지와 동적 라우팅은 어떻게 다릅니까?
- 프로젝트에서 왜 LangGraph 같은 오케스트레이션 프레임워크를 선택했습니까? 실제 업무 흐름 하나를 예로 들어 노드, 조건 엣지, State를 각각 어떻게 설계합니까? 참고: [Graph 오케스트레이션 선택 사례](ai--agent--workflow-graph-loop.md#프로젝트에서는-왜-graph-오케스트레이션을-선택하는가).
- 도구 호출이 실패했을 때 어떤 오류는 재시도하는 것이 맞습니까? 인증 실패와 멱등하지 않은 쓰기 작업은 어떻게 처리합니까?
- 워크플로가 중단되면 어떻게 복구합니까?
- 워크플로에는 어떤 고유한 보안 위험이 있습니까?

## 종합 설계 질문

프로젝트 면접에서는 개념뿐 아니라 아키텍처, 선택 근거, 효과 증거, 실서비스 실패 사례까지 이어서 묻습니다. 답변을 구성하는 전체 방법은 [《Agent 프로젝트 면접에서는 어떻게 설명할까? 시스템 아키텍처, 기술 선택부터 Badcase 회고까지》](ai--interview-questions--agent-project-interview-guide.md)를 참고하세요.

종합 질문은 앞서 다룬 컴포넌트를 하나의 작업 안에 넣고, 기술 선택과 장애 처리를 중점적으로 점검합니다.

- Agent가 여러 도구를 호출해야 하는 장기 작업을 수행하게 한다면 실행 단계를 어떻게 나누겠습니까?
- 어떤 노드는 모델의 판단에 맡기는 것이 맞고, 어떤 노드는 규칙이나 코드로 제어해야 합니까?
- Agent의 계획, 도구 결과, 중간 상태는 어떻게 저장합니까? 중단되면 어떻게 복구합니까?
- 도구에 쓰기 작업이 포함될 때 권한, 파라미터 검증, 2차 확인, 감사는 어떻게 설계합니까?
- 어떤 경우에 Multi-Agent가 필요합니까? 통신 비용과 상태 일관성은 어떻게 통제합니까?
- 어떤 Trace를 기록하고, 어떤 지표로 작업 완료율, 도구 호출, 실행 궤적을 평가하겠습니까?
- Coding Agent가 코드를 반복해서 수정하는데도 문제가 끝내 해결되지 않는다면 어떤 코드 diff와 테스트 결과를 확인해야 합니까? 언제 계속 시도하고, 언제 되돌리거나 사람에게 넘깁니까? 참고: [Coding Agent의 실패 처리](ai--agent--loop-engineering.md#coding-agent가-계속-못-고친다면-다음-라운드를-이어-가야-할까).
