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

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/README.md

AI 애플리케이션을 만드는 일은 Prompt를 API에 끼워 넣는다고 끝나지 않습니다. 실제 프로젝트에 들어가면 곧바로 컨텍스트 길이, 구조화된 출력, RAG 검색(recall), 도구 권한, 평가 회귀, 비용과 안정성 같은 문제를 만나게 됩니다.

이 문제들은 각각 따로 풀 수 없습니다. 대규모 언어 모델의 기초, Agent, RAG, 도구 호출, 시스템 설계는 연결해서 이해해야 합니다. API 호출만 알면 아키텍처 리뷰에서 막히고, RAG 논문만 잘 알면 지식 베이스를 운영할 때 증분 업데이트와 버전 중복 제거를 어떻게 처리할지 여전히 모릅니다.

시간이 한정되어 있다면 먼저 [AI 애플리케이션 개발 면접 가이드](ai--interview-questions--ai-interview-guide.md)를 보면서 대규모 언어 모델, Agent, RAG, Skills, MCP, AI 시스템 설계에서 가장 추가 질문을 받기 쉬운 문제를 훑어 보세요. 아직 학습 순서를 정하지 못했거나 백엔드 개발에서 AI 애플리케이션 개발로 전환하는 중이라면 [Java/Go 개발자를 위한 AI 애플리케이션 개발과 Agent 학습 로드맵(2026 최신판)](roadmap--java-to-ai-roadmap.md)과 [백엔드 개발자의 AI Agent 전환 학습 제안(2026 최신판)](roadmap--backend-to-ai-agent-roadmap.md)을 먼저 보시면 됩니다. 좀 더 탄탄하게 보충하고 싶다면 아래의 읽기 순서에 따라 진행하세요.

주제별 콘텐츠는 대규모 언어 모델 기초, Agent, RAG, 시스템 설계로 구성되어 있으며, 글들은 읽기 순서와 관련 링크로 서로 연결됩니다.

![AIGuide 콘텐츠 개요, 다수의 도표 포함](https://oss.javaguide.cn/github/aiguide/aiguide-overview.png)

이 칼럼의 내용은 오픈소스 AIGuide 프로젝트에도 함께 수록되어 있습니다.

- **프로젝트 주소**: [https://github.com/Snailclimb/AIGuide](https://github.com/Snailclimb/AIGuide)
- **온라인 읽기**: [https://javaguide.cn/ai/](https://javaguide.cn/ai/)

글은 API, 프레임워크, 모델 능력이 바뀜에 따라 계속 교정됩니다. 버전, 가격, 제품 기능과 관련된 내용은 해당 공식 문서도 함께 확인해 주세요.

## 누구에게 적합한가

- 백엔드 개발에서 AI 애플리케이션 개발로 전환하는 중이며, 대규모 언어 모델, Agent, RAG, 시스템 설계라는 큰 줄기를 보충하고 싶은 엔지니어.
- AI 엔지니어, AI 애플리케이션 개발, 백엔드에서 AI로 전환하는 관련 직무의 면접을 준비하는 분.
- Prompt 데모는 만들어 봤지만 모델 호출 경로, 구조화된 출력, RAG 검색 최적화, 평가 루프에는 아직 익숙하지 않은 개발자.
- MCP, Function Calling, Tool Calling, 벡터 데이터베이스, 모델 게이트웨이 같은 개념을 실제 프로젝트 속에서 이해하고 싶은 독자.
- 이미 프로젝트에 대규모 언어 모델을 연동했지만 안정성, 비용, 보안 거버넌스, 품질 회귀 문제를 마주하기 시작한 팀원.

## 몇 가지 흔히 빠지는 함정

대규모 언어 모델을 블랙박스 API로만 호출해서는 정말 안 됩니다. Token이 잘리거나, 샘플링 파라미터가 바뀌면 출력이 흔들리거나, JSON을 반환하기로 했는데 결과가 엉망이 되는 문제는 Prompt만으로는 완전히 막기 어렵습니다. 프롬프트에 "JSON 형식을 엄격히 지켜 출력하세요"라는 한 줄을 추가하는 것은 첫 번째 계층의 제약일 뿐이며, 실제로 운영에 올릴 때는 호출 경로에서 형식 검증, 재시도, 폴백, 예외 처리를 해야 합니다.

Agent도 도구를 자동으로 호출할 수 있다고 끝나는 것이 아닙니다. 정말 어려운 것은 Memory와 Context Engineering입니다. 컨텍스트를 잘 관리하지 못하면 Agent는 몇 라운드 돌고 나서 쉽게 주제에서 벗어나고, 앞에서 무슨 말을 했는지, 현재 작업이 어디까지 진행되었는지, 어떤 도구 결과를 아직 쓸 수 있는지가 모두 뒤엉킬 수 있습니다. 긴 작업에서 더 두드러지는데, 못 하는 것이 아니라 몇 번 순환하다가 스스로 헤매서 token이 거의 바닥날 때까지 계속 돌다가 멈추는 경우도 있습니다.

RAG가 동문서답을 할 때도 서둘러 모델 탓을 하지 마세요. 대부분의 문제는 사실 검색(recall) 단계에서 생깁니다. Chunk를 너무 크게 잘랐거나, Query를 재작성하지 않았거나, 키워드 검색과 벡터 검색을 결합하지 않았거나, 재순위화를 제대로 하지 못한 경우입니다. 이럴 때는 검색 경로를 하나씩 점검하는 편이 더 비싼 모델로 바로 바꾸는 것보다 효과가 큰 경우가 많습니다.

MCP, Function Calling, Tool Calling 같은 것들이 해결하는 것은 도구를 어떻게 연결하느냐는 문제입니다. 프로토콜이 통일된 뒤로 도구 연동이 정말 편해졌지만, 실제 운영 환경에서는 오히려 그 뒤의 문제가 골치입니다. 누가 이 도구를 호출할 수 있는지, 어떤 데이터를 조작할 수 있는지, 호출 기록을 어떻게 감사할지, 실패하면 어떻게 롤백할지입니다. 이런 것이 제대로 설계되지 않으면 프로토콜이 아무리 표준적이어도 부족합니다.

AI 애플리케이션은 일단 배포되면 안정성, 관측 가능성, 비용 통제, 품질 회귀 같은 문제가 모두 불거집니다. 데모 단계에서는 보통 느끼기 어렵습니다. 호출량이 적고 시나리오도 깨끗하기 때문입니다. 실제 비즈니스 트래픽에 연결되고 나면, 프로덕션급 AI 애플리케이션을 처음 만드는 팀은 거의 예외 없이 이런 문제들에게 한 번씩 교훈을 얻습니다.

## 권장 읽기 순서

1. [AI 핵심 개념 총람](ai--ai-core-concepts.md): 먼저 LLM, Token, Agent, RAG, MCP, Skills, ReAct 같은 개념을 하나의 흐름 위에 놓습니다.
2. [AI 애플리케이션 개발 면접 가이드](ai--interview-questions--ai-interview-guide.md): 빈출 질문 목록을 만들어, 면접과 프로젝트 회고에서 가장 자주 추가 질문을 받는 지점이 무엇인지 파악합니다.
3. [LLM 동작 메커니즘](ai--llm-basis--llm-operation-mechanism.md), [대규모 언어 모델 API 호출 엔지니어링 실무](ai--llm-basis--llm-api-engineering.md): 모델 호출 경로, 컨텍스트, 구조화된 반환을 이해합니다.
4. [AI Agent 핵심 개념](ai--agent--agent-basis.md), [대규모 언어 모델 프롬프트 엔지니어링](ai--agent--prompt-engineering.md), [컨텍스트 엔지니어링](ai--agent--context-engineering.md): Agent와 Prompt/Context에 대한 기초 인식을 세웁니다.
5. [멀티 Agent 협업 시스템 설계](ai--agent--multi-agent.md): 작업 분할, 상태 공유, 충돌 처리, 실패 복구를 이어서 학습합니다.

   Memory, MCP, Skills, Harness, Workflow, Loop의 전체 순서는 [Agent 주제 README](ai--agent--README.md)를 보세요.

6. [RAG 기본 개념](ai--rag--rag-basis.md), [RAG 문서 처리와 분할 전략](ai--rag--rag-document-processing.md), [RAG 검색 최적화](ai--rag--rag-optimization.md): 기업 지식 베이스 질의응답의 큰 줄기를 보충합니다.
7. [AI 애플리케이션 시스템 설계](ai--system-design--ai-application-architecture.md), [LLM/Agent 보안 실전](ai--system-design--llm-security.md), [대규모 언어 모델 게이트웨이 상세 해설](ai--system-design--llm-gateway.md), [AI 애플리케이션 평가 체계](ai--llm-basis--llm-evaluation.md): 데모를 실제 백엔드 시스템에 넣어 보면서 권한, 보안, 게이트웨이, 평가, 거버넌스를 보충합니다.

## 핵심 글

### 면접과 복습 로드맵

- [Java/Go 개발자를 위한 AI 애플리케이션 개발과 Agent 학습 로드맵(2026 최신판)](roadmap--java-to-ai-roadmap.md): 대규모 언어 모델 기초, LLM API, Prompt, RAG, Agent, 엔지니어링, 프로젝트 실전으로 학습 경로를 분해합니다.
- [백엔드 개발자의 AI Agent 전환 학습 제안(2026 최신판)](roadmap--backend-to-ai-agent-roadmap.md): 전환이 적합한지 먼저 판단한 뒤, Java AI와 Python AI 중 무엇을 고를지, 어떤 직무에 지원할 수 있는지, 어떻게 학습해야 하는지를 다룹니다.
- [AI 핵심 개념 총람](ai--ai-core-concepts.md): 대규모 언어 모델 기초, Agent, RAG의 세 갈래 줄기로 LLM, Token, MCP, Skills, ReAct, Embedding, GraphRAG 등 핵심 개념을 엮습니다.
- [AI 애플리케이션 개발 면접 문제 주제](ai--interview-questions--README.md): 대규모 언어 모델 기초, AI Agent, RAG, AI 시스템 설계로 복습 로드맵을 구성했습니다.
- [AI 애플리케이션 개발 면접 가이드](ai--interview-questions--ai-interview-guide.md): AI 애플리케이션 개발에서 흔한 추가 질문을 하나의 복습 로드맵에 담았으며, 먼저 보기에 적합합니다.
- [대규모 언어 모델 기초 면접 문제 총정리](ai--interview-questions--llm-interview-questions.md): Token, 컨텍스트 윈도우, 샘플링 파라미터, API 호출, 구조화된 출력, 평가 체계를 다룹니다.
- [AI Agent 면접 문제 총정리](ai--interview-questions--agent-interview-questions.md): Agent Loop, Memory, Prompt, Context, MCP, Skills, Harness Engineering, 워크플로를 다룹니다.
- [Agent 프로젝트 면접에서 어떻게 설명할까?](ai--interview-questions--agent-project-interview-guide.md): 시스템 아키텍처, 기술 선택, 효과 증거부터 Badcase 회고까지 설명하며, 실제 프로젝트를 완성된 면접 답변으로 정리하기에 적합합니다.
- [RAG 면접 문제 총정리](ai--interview-questions--rag-interview-questions.md): RAG 기초, 벡터 데이터베이스, 문서 처리, 검색 최적화, GraphRAG, 지식 베이스 업데이트, 평가를 다룹니다.
- [AI 시스템 설계 면접 문제 총정리](ai--interview-questions--ai-system-design-interview-questions.md): 프로덕션급 AI 애플리케이션 아키텍처, 모델 게이트웨이, 관측 가능성, 평가, 보안 거버넌스, 실시간 음성 Agent를 다룹니다.

### 대규모 언어 모델 기초

- [대규모 언어 모델 기초 주제](ai--llm-basis--README.md): 모델 동작 메커니즘, API 호출, 구조화된 출력부터 AI 애플리케이션 평가까지, 먼저 호출 경로를 분명히 봅니다.
- [LLM 동작 메커니즘: Token, 컨텍스트 윈도우, 샘플링 파라미터는 출력에 어떤 영향을 주는가](ai--llm-basis--llm-operation-mechanism.md): Token, 컨텍스트 윈도우, Temperature 등의 개념을 명확하고 통제 가능한 엔지니어링 파라미터로 되돌려 놓습니다.
- [대규모 언어 모델 API 호출 엔지니어링 실무](ai--llm-basis--llm-api-engineering.md): Prompt 조립, 모델 게이트웨이, 스트리밍 응답, 재시도와 Rate Limiting(요청 제한), 구조화된 반환을 분해합니다.
- [대규모 언어 모델 구조화된 출력 상세 해설](ai--llm-basis--structured-output-function-calling.md): JSON Schema, Function Calling, Tool Calling, MCP의 밑바닥 경로를 설명합니다.
- [AI 애플리케이션 평가 체계](ai--llm-basis--llm-evaluation.md): Golden Set, LLM-as-Judge, RAG/Agent 지표, Trace 리플레이, 운영 환경 카나리 배포 루프를 다룹니다.

### AI Agent

- [AI Agent 주제](ai--agent--README.md): Agent 기본 개념, Memory, Prompt, Context부터 MCP, Skills, Harness Engineering까지 다룹니다.
- [AI Agent 핵심 개념](ai--agent--agent-basis.md): Agent와 전통적인 프로그래밍, Workflow의 차이, 그리고 Agent Loop, Tools 등록 같은 핵심 개념을 이해합니다.
- [AI Agent 메모리 시스템](ai--agent--agent-memory.md): 단기 메모리, 장기 메모리, 메모리 라이프사이클, 프로덕션급 최적화 전략을 깊이 이해합니다.
- [멀티 Agent 협업 시스템 설계](ai--agent--multi-agent.md): 언제 멀티 Agent가 필요한지, 그리고 작업 분할, 상태 공유, 충돌 처리, 실패 복구를 어떻게 구현하는지 설명합니다.
- [대규모 언어 모델 프롬프트 엔지니어링](ai--agent--prompt-engineering.md): Prompt의 네 가지 요소, 흔한 기법, Prompt 인젝션 방어를 익힙니다.
- [컨텍스트 엔지니어링](ai--agent--context-engineering.md): 정적 규칙 오케스트레이션, 동적 정보 마운트, Token 예산 기반 서비스 저하(Fallback), 컨텍스트 영속화를 이해합니다.
- [수만 자로 해부하는 MCP 프로토콜](ai--agent--mcp.md): MCP의 계층형 아키텍처, 핵심 기능, MCP Server 프로덕션 실무를 이해합니다.
- [수만 자로 상세히 해설하는 Agent Skills](ai--agent--skills.md): Skills와 Prompt, MCP, Function Calling의 본질적인 차이를 이해합니다.
- [Harness Engineering: 6계층 점검 프레임워크, 컨텍스트 관리, 엔지니어링 실무](ai--agent--harness-engineering.md): Model + Harness의 엔지니어링 아키텍처와 팀 실무를 분해합니다.
- [AI 워크플로의 Workflow, Graph, Loop](ai--agent--workflow-graph-loop.md): AI 워크플로의 노드, 엣지, 상태, 보안 경계, 구현 방식을 이해합니다.
- [Loop Engineering이란? 왜 새 병에 담은 옛 술이라고 할까?](ai--agent--loop-engineering.md): 코드 Agent 외곽 루프의 트리거, 컨텍스트, 검증, 상태, 중지 조건을 설명합니다.

### RAG 검색 증강 생성

- [RAG 주제](ai--rag--README.md): 기업 지식 베이스 질의응답을 중심으로 문서 처리, 벡터 데이터베이스, GraphRAG, 검색 최적화, 지식 베이스 업데이트를 정리합니다.
- [RAG 기본 개념](ai--rag--rag-basis.md): RAG가 무엇인지, 왜 필요한지, 핵심 장점과 한계를 이해합니다.
- [RAG 문서 처리와 분할 전략](ai--rag--rag-document-processing.md): 문서 파싱, 정제, 구조화, Chunking, 멀티모달 콘텐츠 처리를 다룹니다.
- [RAG 벡터 인덱스 알고리즘과 벡터 데이터베이스](ai--rag--rag-vector-store.md): HNSW, IVFFLAT 등 인덱스 알고리즘과 벡터 데이터베이스 선정을 익힙니다.
- [RAG 검색 최적화](ai--rag--rag-optimization.md): Chunk 전략, Hybrid Search, Query Rewrite, Rerank, 컨텍스트 압축을 다룹니다.
- [GraphRAG](ai--rag--graphrag.md): 엔티티, 관계, 커뮤니티 탐지, 글로벌 검색과 로컬 검색을 이해합니다.
- [RAG 지식 베이스 문서 업데이트 전략](ai--rag--rag-knowledge-update.md): 증분 업데이트, 버전 관리, 중복 제거, 전체 재구축을 익힙니다.
- [RAG 평가](ai--rag--rag-evaluation.md): 검색, 생성, 답변 거부 품질을 각각 점검하고 고정 샘플로 버전을 비교합니다.
- [Embedding과 Reranker 선정](ai--rag--embedding-reranker.md): 후보 모델을 선별하고, 각각 대조 실험을 설계하며 문항별 결과를 해석합니다.

### Java AI 프레임워크

- [Java AI 프레임워크 주제](ai--framework--README.md): 비즈니스 요청의 흐름을 따라 Java AI 컴포넌트와 애플리케이션의 역할을 이해합니다.
- [Spring AI 애플리케이션 실무](ai--framework--spring-ai.md): 애프터서비스 질의응답을 예로 ChatClient, Advisor, 세션 메모리, 검색, 도구 호출을 설명합니다.

### AI 시스템 설계

- [AI 시스템 설계 주제](ai--system-design--README.md): Prompt 데모를 실제 백엔드 시스템에 넣어 보며, 아키텍처, 모델 게이트웨이, 음성 경로, 관측 가능성, 평가, 보안 거버넌스를 중점적으로 다룹니다.
- [AI 애플리케이션 시스템 설계](ai--system-design--ai-application-architecture.md): Prompt 데모를 프로덕션 경로에 넣어 Prompt 관리, 모델 게이트웨이, RAG, Memory, Tool 호출, 관측 가능성, 평가, 보안 컴플라이언스를 다룹니다.
- [LLM/Agent 보안 실전](ai--system-design--llm-security.md): 직접/간접 Prompt Injection, 도구 권한 남용, MCP 인가, 민감 데이터, 코드 샌드박스, 공급망, 보안 회귀를 다룹니다.
- [AI 관측 가능성과 Trace](ai--system-design--ai-observability.md): 모델, 검색, 도구, 비동기 작업의 실행 과정을 복원합니다.
- [대규모 언어 모델 게이트웨이 상세 해설](ai--system-design--llm-gateway.md): LLM Gateway의 멀티 모델 라우팅, fallback, Rate Limiting(요청 제한)과 쿼터, 비용 귀속, 관측 감사, 캐시 전략을 이해합니다.
- [AI 음성 기술 상세 해설](ai--system-design--ai-voice.md): VAD, ASR, LLM, TTS, 스트리밍 재생, 끼어들기(interrupt) 처리, 엣지-클라우드 하이브리드 선정을 분해합니다.

## 빈출 질문

- 대규모 언어 모델의 Token, 컨텍스트 윈도우, Temperature, Top P는 각각 무엇에 영향을 주는가?
- 구조화된 출력이 Prompt에만 의존해서는 안 되는 이유는? JSON Schema, Function Calling, 서버 측 검증은 각각 어떤 문제를 해결하는가?
- Agent와 Workflow는 어떻게 다른가? Agent Loop에서 관찰, 계획, 행동, 반성은 어떻게 협력하는가?
- Prompt Engineering과 Context Engineering은 어떻게 다른가?
- MCP는 어떤 문제를 해결하는가? Function Calling, Tool Calling과는 어떤 관계인가?
- RAG는 왜 동문서답을 하는가? 검색, 정렬, 컨텍스트 압축, 생성 중 어느 단계부터 점검해야 하는가?
- 벡터 데이터베이스는 어떻게 선정하는가? HNSW, IVFFLAT 같은 인덱스는 어떤 시나리오에 적합한가?
- AI 애플리케이션은 어떻게 평가하는가? Golden Set, LLM-as-Judge, 운영 환경 카나리 배포, Trace 리플레이는 어떻게 엮이는가?
- 프로덕션급 AI 애플리케이션에는 왜 모델 게이트웨이가 필요한가? Rate Limiting(요청 제한), fallback, 비용 통제, 감사는 어떻게 하는가?

## 관련 주제

- [AI 코딩 실전 가이드](ai-coding--README.md)
- [시스템 설계](system-design--README.md)
- [고가용성 시스템 지식 체계](high-availability--README.md)
- [고성능 시스템 지식 체계](high-performance--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
