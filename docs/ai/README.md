---
title: "AI 애플리케이션 개발 지식 체계: 대규모 언어 모델, Agent, RAG, MCP, Prompt 엔지니어링, 시스템 설계"
description: AI 애플리케이션 개발 면접과 학습 로드맵으로, 백엔드 개발자를 위해 대규모 언어 모델 호출, Agent, RAG, Skills, MCP, Prompt 엔지니어링, 벡터 데이터베이스, 평가, 시스템 설계를 정리했습니다.
category: AI
tag:
  - AI
  - 대규모 언어 모델
  - AI 애플리케이션 개발
  - 백엔드 면접
icon: mdi:robot-outline
sitemap:
  changefreq: weekly
  priority: 1
head:
  - - meta
    - name: keywords
      content: AI 애플리케이션 개발,AI 애플리케이션 개발 면접,AI 엔지니어 면접,대규모 언어 모델,대규모 언어 모델 면접,LLM,LLM 면접,Agent,Agent 면접,RAG,RAG 면접,MCP,Prompt 엔지니어링,벡터 데이터베이스,AI 시스템 설계,AI 코딩 면접
  - - meta
    - property: og:title
      content: "AI 애플리케이션 개발 지식 체계: 대규모 언어 모델, Agent, RAG, MCP, Prompt 엔지니어링, 시스템 설계"
  - - meta
    - property: og:description
      content: 대규모 언어 모델 호출, Agent, RAG, MCP, Prompt 엔지니어링부터 평가와 시스템 설계까지, 백엔드 개발자가 AI 애플리케이션 개발에 진입하기 위해 보충해야 할 핵심 지식을 정리했습니다.
---

기존 Java 쇼핑몰에 스마트 고객 상담을 붙인다고 가정해 봅시다. 사용자가 다음 세 가지를 물었습니다.

- **"여기서 산 이어폰, 개봉했는데도 환불되나요?"** 쇼핑몰의 반품 규정을 조회해야 합니다. 관련 조항을 찾아서 대규모 언어 모델에 넘겨 답변을 구성하게 할 수 있는데, 여기에 쓰이는 것이 [RAG](./rag/rag-basis.md)입니다.
- **"지난주에 산 이어폰, 수령한 지 며칠 됐죠?"** 사용자 본인의 주문을 조회해야 합니다. 주문 서비스를 직접 호출해도 되고, 조회 인터페이스를 [도구](./llm-basis/structured-output-function-calling.md#function-calling은-실제로-무엇을-호출할까)로 감싸 모델이 필요에 따라 고르게 할 수도 있습니다.
- **"그럼 반품 신청해 주세요."** 이번에는 데이터베이스에 데이터를 써야 합니다. 어떤 주문을 반품할지, 반품 조건에 맞는지, 중복 제출은 아닌지는 모두 업무 시스템이 검사해야 합니다.

**이런 스마트 고객 상담을 만들 때 반드시 Agent를 써야 할까요?** 사용자가 이미 주문을 선택했고 반품 절차도 명확하다면 기존 업무 코드로 충분합니다. 조회 결과에 따라 다음에 배송을 조회할지, 결제 내역을 조회할지, 사용자에게 정보를 더 요청할지 정해야 한다면, 이 판단 부분을 [Agent](./agent/agent-basis.md)에 맡기는 것을 고려해 볼 수 있습니다.

![AIGuide 콘텐츠 개요, 다수의 도표 포함](../images/oss/github/aiguide/aiguide-overview.png)

이 칼럼은 오픈소스 프로젝트 [AIGuide](https://github.com/Snailclimb/AIGuide)에도 함께 수록되어 있으며, 한국어판 온라인 읽기 주소는 <https://zhsks311.github.io/JavaGuide/ai/>입니다.

## 누구에게 적합한가

- 대규모 언어 모델을 처음 접해서 LLM, RAG, MCP 같은 약어가 헷갈리는 분은 먼저 [AI 핵심 개념 총정리](./ai-core-concepts.md)를 보면 좋습니다.
- 이미 Java 백엔드 개발을 해 봤고 프로젝트에 대규모 언어 모델을 연동하고 싶다면 [Spring AI 애프터서비스 Q&A 예제](./framework/spring-ai.md)부터 보면 됩니다.
- 면접을 준비하는 분은 [AI 애플리케이션 개발 면접 가이드](./interview-questions/ai-interview-guide.md) 또는 [Agent 프로젝트 면접에서는 어떻게 설명할까?](./interview-questions/agent-project-interview-guide.md)를 바로 보면 됩니다.

## 몇 가지 흔히 빠지는 함정

| 겪는 문제 | 먼저 무엇을 점검해야 할까요? |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 모델이 반환한 JSON에 닫는 중괄호가 하나 빠져 있습니다 | [출력이 잘린 것은 아닌가요?](./llm-basis/llm-operation-mechanism.md#중지-조건과-잘림-위험) |
| 지식 베이스에 분명히 답이 있는데 고객 상담이 틀린 답을 했습니다 | [관련 조항이 최종적으로 모델에 보낸 요청에 들어 있었나요?](./system-design/ai-observability.md#rag가-잘못된-답변을-반환했다면-어디부터-봐야-할까) |
| 사용자는 환불 버튼을 한 번만 눌렀는데 백엔드에는 요청이 두 번 들어왔습니다 | [두 번의 호출은 어느 계층에서 발생했나요? 같은 멱등 키를 사용했나요?](./system-design/ai-observability.md#환불-도구는-왜-두-번-실행되었을까) |
| Agent가 코드를 여러 번 고쳤는데도 테스트가 통과하지 않습니다 | [수정할 때마다 실패한 케이스와 오류 메시지가 달라졌나요?](./agent/loop-engineering.md#coding-agent가-계속-못-고친다면-다음-라운드를-이어-가야-할까) |

## 권장 읽기 순서

1. 먼저 [LLM 동작 메커니즘](./llm-basis/llm-operation-mechanism.md)과 [대규모 언어 모델 API 호출](./llm-basis/llm-api-engineering.md)을 보면서, 요청 한 번에 어떤 내용이 담겨 나가는지, 어떻게 완전한 답변을 받아 오는지 파악합니다.
2. 반품 정책을 답변할 수 있는 고객센터를 만들어 봅니다. 먼저 [RAG 기초](./rag/rag-basis.md)를 본 다음, [문서를 어떻게 분할할지](./rag/rag-document-processing.md), [검색 결과를 어떻게 최적화할지](./rag/rag-optimization.md)를 봅니다.
3. 고객센터에 주문 조회 기능을 추가합니다. [Function Calling](./llm-basis/structured-output-function-calling.md)을 이해한 뒤, [Agent](./agent/)가 도구의 반환 결과에 따라 다음에 할 일을 어떻게 결정하는지 봅니다.
4. [평가 세트](./llm-basis/llm-evaluation.md)로 수정 전후의 답변을 비교하고, [AI 시스템 설계](./system-design/)와 함께 권한 검증, 요청 제한, 재시도, 장애 원인 분석을 알아봅니다.

백엔드 개발에서 AI 애플리케이션 개발로 어떻게 전환할지 고민 중이라면 [Java/Go 개발자 AI 학습 로드맵](../roadmap/java-to-ai-roadmap.md)과 [백엔드 개발자의 AI Agent 전환 학습 제안](../roadmap/backend-to-ai-agent-roadmap.md)도 참고하세요.

## 핵심 글

### 면접과 복습 로드맵

- [Java/Go 개발자를 위한 AI 애플리케이션 개발과 Agent 학습 로드맵(2026 최신판)](../roadmap/java-to-ai-roadmap.md): 대규모 언어 모델 기초, LLM API, Prompt, RAG, Agent, 엔지니어링, 프로젝트 실전으로 학습 경로를 분해합니다.
- [백엔드 개발자의 AI Agent 전환 학습 제안(2026 최신판)](../roadmap/backend-to-ai-agent-roadmap.md): 전환이 적합한지 먼저 판단한 뒤, Java AI와 Python AI 중 무엇을 고를지, 어떤 직무에 지원할 수 있는지, 어떻게 학습해야 하는지를 다룹니다.
- [AI 핵심 개념 총람](./ai-core-concepts.md): 대규모 언어 모델 기초, Agent, RAG, 시스템 설계별로 자주 쓰는 용어를 찾아볼 수 있습니다.
- [AI 애플리케이션 개발 면접 문제 주제](./interview-questions/README.md): 대규모 언어 모델 기초, AI Agent, RAG, AI 시스템 설계로 복습 로드맵을 구성했습니다.
- [AI 애플리케이션 개발 면접 가이드](./interview-questions/ai-interview-guide.md): 판매 후 문의 응답을 예로 들어, 같은 프로젝트에서 어떤 질문들이 이어질 수 있는지 살펴봅니다.
- [대규모 언어 모델 기초 면접 문제 총정리](./interview-questions/llm-interview-questions.md): Token, 컨텍스트 윈도우, 샘플링 파라미터, API 호출, 구조화된 출력, 평가 체계를 다룹니다.
- [AI Agent 면접 문제 총정리](./interview-questions/agent-interview-questions.md): Agent Loop, Memory, Prompt, Context, MCP, Skills, Harness Engineering, 워크플로를 다룹니다.
- [Agent 프로젝트 면접에서 어떻게 설명할까?](./interview-questions/agent-project-interview-guide.md): 시스템 아키텍처, 기술 선택, 효과 증거부터 Badcase 회고까지 설명하며, 실제 프로젝트를 완성된 면접 답변으로 정리하기에 적합합니다.
- [RAG 면접 문제 총정리](./interview-questions/rag-interview-questions.md): RAG 기초, 벡터 데이터베이스, 문서 처리, 검색 최적화, GraphRAG, 지식 베이스 업데이트, 평가를 다룹니다.
- [AI 시스템 설계 면접 문제 총정리](./interview-questions/ai-system-design-interview-questions.md): 프로덕션급 AI 애플리케이션 아키텍처, 모델 게이트웨이, 관측 가능성, 평가, 보안 거버넌스, 실시간 음성 Agent를 다룹니다.

### 대규모 언어 모델 기초

- [대규모 언어 모델 기초 주제](./llm-basis/README.md): 모델 동작 메커니즘, API 호출, 구조화된 출력부터 AI 애플리케이션 평가까지, 먼저 호출 경로를 분명히 봅니다.
- [LLM 동작 메커니즘: Token, 컨텍스트 윈도우, 샘플링 파라미터는 출력에 어떤 영향을 주는가](./llm-basis/llm-operation-mechanism.md): Token 사용량을 추정하는 방법을 익히고, 모델이 다음 Token을 어떻게 골라내는지 알아봅니다.
- [대규모 언어 모델 API 호출 엔지니어링 실무](./llm-basis/llm-api-engineering.md): Prompt 조립, 모델 게이트웨이, 스트리밍 응답, 재시도와 Rate Limiting(요청 제한), 구조화된 반환을 분해합니다.
- [대규모 언어 모델 구조화된 출력 상세 해설](./llm-basis/structured-output-function-calling.md): JSON Schema, Function Calling, Tool Calling, MCP의 밑바닥 경로를 설명합니다.
- [AI 애플리케이션 평가 체계](./llm-basis/llm-evaluation.md): Golden Set, LLM-as-Judge, RAG/Agent 지표, Trace 리플레이, 운영 환경 카나리 배포 루프를 다룹니다.

### AI Agent

- [AI Agent 주제](./agent/README.md): Agent 기본 개념, Memory, Prompt, Context부터 MCP, Skills, Harness Engineering까지 다룹니다.
- [AI Agent 핵심 개념](./agent/agent-basis.md): Agent와 전통적인 프로그래밍, Workflow의 차이, 그리고 Agent Loop, Tools 등록 같은 핵심 개념을 이해합니다.
- [AI Agent 메모리 시스템](./agent/agent-memory.md): 단기 메모리, 장기 메모리, 메모리 라이프사이클, 프로덕션급 최적화 전략을 깊이 이해합니다.
- [멀티 Agent 협업 시스템 설계](./agent/multi-agent.md): 언제 멀티 Agent가 필요한지, 그리고 작업 분할, 상태 공유, 충돌 처리, 실패 복구를 어떻게 구현하는지 설명합니다.
- [대규모 언어 모델 프롬프트 엔지니어링](./agent/prompt-engineering.md): Prompt의 네 가지 요소, 흔한 기법, Prompt 인젝션 방어를 익힙니다.
- [컨텍스트 엔지니어링](./agent/context-engineering.md): 정적 규칙 오케스트레이션, 동적 정보 마운트, Token 예산 기반 서비스 저하(Fallback), 컨텍스트 영속화를 이해합니다.
- [수만 자로 해부하는 MCP 프로토콜](./agent/mcp.md): MCP의 계층형 아키텍처, 핵심 기능, MCP Server 프로덕션 실무를 이해합니다.
- [수만 자로 상세히 해설하는 Agent Skills](./agent/skills.md): Skills와 Prompt, MCP, Function Calling의 본질적인 차이를 이해합니다.
- [Harness Engineering: 6계층 점검 프레임워크, 컨텍스트 관리, 엔지니어링 실무](./agent/harness-engineering.md): Model + Harness의 엔지니어링 아키텍처와 팀 실무를 분해합니다.
- [AI 워크플로의 Workflow, Graph, Loop](./agent/workflow-graph-loop.md): AI 워크플로의 노드, 엣지, 상태, 보안 경계, 구현 방식을 이해합니다.
- [Loop Engineering이란? 왜 새 병에 담은 옛 술이라고 할까?](./agent/loop-engineering.md): 코드 Agent 외곽 루프의 트리거, 컨텍스트, 검증, 상태, 중지 조건을 설명합니다.

### RAG 검색 증강 생성

- [RAG 주제](./rag/README.md): 기업 지식 베이스 질의응답을 중심으로 문서 처리, 벡터 데이터베이스, GraphRAG, 검색 최적화, 지식 베이스 업데이트를 정리합니다.
- [RAG 기본 개념](./rag/rag-basis.md): RAG가 무엇인지, 왜 필요한지, 핵심 장점과 한계를 이해합니다.
- [RAG 문서 처리와 분할 전략](./rag/rag-document-processing.md): 문서 파싱, 정제, 구조화, Chunking, 멀티모달 콘텐츠 처리를 다룹니다.
- [RAG 벡터 인덱스 알고리즘과 벡터 데이터베이스](./rag/rag-vector-store.md): HNSW, IVFFLAT 등 인덱스 알고리즘과 벡터 데이터베이스 선정을 익힙니다.
- [RAG 검색 최적화](./rag/rag-optimization.md): Chunk 전략, Hybrid Search, Query Rewrite, Rerank, 컨텍스트 압축을 다룹니다.
- [GraphRAG](./rag/graphrag.md): 엔티티, 관계, 커뮤니티 탐지, 글로벌 검색과 로컬 검색을 이해합니다.
- [RAG 지식 베이스 문서 업데이트 전략](./rag/rag-knowledge-update.md): 증분 업데이트, 버전 관리, 중복 제거, 전체 재구축을 익힙니다.
- [RAG 평가](./rag/rag-evaluation.md): 검색, 생성, 답변 거부 품질을 각각 점검하고 고정 샘플로 버전을 비교합니다.
- [Embedding과 Reranker 선정](./rag/embedding-reranker.md): 후보 모델을 선별하고, 각각 대조 실험을 설계하며 문항별 결과를 해석합니다.

### Java AI 프레임워크

- [Java AI 프레임워크 주제](./framework/README.md): 어떤 작업은 프레임워크에 맡길 수 있고, 어떤 작업은 비즈니스 코드가 직접 처리해야 하는지 이해합니다.
- [Spring AI 애플리케이션 실무](./framework/spring-ai.md): 애프터서비스 질의응답을 예로 ChatClient, Advisor, 세션 메모리, 검색, 도구 호출을 설명합니다.

### AI 시스템 설계

- [AI 시스템 설계 주제](./system-design/README.md): 아키텍처, 게이트웨이, 보안, 관측 가능성, 실시간 음성이라는 몇 가지 측면에서 AI 애플리케이션의 설계를 살펴봅니다.
- [AI 애플리케이션 시스템 설계](./system-design/ai-application-architecture.md): 요청 한 건을 예로 들어, 서비스를 어떻게 나누는지와 동기, 스트리밍, 비동기 인터페이스를 언제 쓰는지 소개합니다.
- [LLM/Agent 보안 실전](./system-design/llm-security.md): 직접/간접 Prompt Injection, 도구 권한 남용, MCP 인가, 민감 데이터, 코드 샌드박스, 공급망, 보안 회귀를 다룹니다.
- [AI 관측 가능성과 Trace](./system-design/ai-observability.md): 모델, 검색, 도구, 비동기 작업의 실행 과정을 복원합니다.
- [대규모 언어 모델 게이트웨이 상세 해설](./system-design/llm-gateway.md): LLM Gateway의 멀티 모델 라우팅, fallback, Rate Limiting(요청 제한)과 쿼터, 비용 귀속, 관측 감사, 캐시 전략을 이해합니다.
- [AI 음성 기술 상세 해설](./system-design/ai-voice.md): VAD, ASR, LLM, TTS, 스트리밍 재생, 끼어들기(interrupt) 처리, 엣지-클라우드 하이브리드 선정을 분해합니다.

## 빈출 질문

- [Temperature를 0으로 설정해도 답변이 달라질 수 있는 이유는?](./llm-basis/llm-operation-mechanism.md#temperature의-모험-정도)
- [모델이 JSON을 반환할 수 있는데 JSON Schema가 왜 또 필요한가?](./ai-core-concepts.md#구조화된-출력)
- [Agent와 Workflow는 어떻게 다른가?](./interview-questions/agent-interview-questions.md#agent-기초)
- [Prompt Engineering과 Context Engineering은 어떻게 다른가?](./interview-questions/agent-interview-questions.md#prompt와-context-engineering)
- [MCP와 Function Calling은 어떤 관계인가?](./agent/mcp.md#mcp-function-calling-agent는-어떤-관계인가)
- [RAG가 동문서답을 할 때 문제가 어느 단계에 있는지 어떻게 판단하는가?](./interview-questions/rag-interview-questions.md#rag-검색-최적화)
- [RAG를 구축할 때 반드시 벡터 데이터베이스를 별도로 배포해야 하는가?](./interview-questions/rag-interview-questions.md#벡터-데이터베이스와-인덱스)
- [Prompt를 수정한 뒤 답변 품질이 좋아졌는지 어떻게 판단하는가?](./interview-questions/llm-interview-questions.md#ai-애플리케이션-평가)
- [언제 모델 게이트웨이를 도입해야 하는가?](./system-design/llm-gateway.md#정말로-llm-gateway가-필요한가)

## 관련 주제

- [AI 코딩 실전 가이드](../ai-coding/README.md)
- [시스템 설계](../system-design/README.md)
- [고가용성 시스템 지식 체계](../high-availability/README.md)
- [고성능 시스템 지식 체계](../high-performance/README.md)
- [분산 시스템 지식 체계](../distributed-system/README.md)
