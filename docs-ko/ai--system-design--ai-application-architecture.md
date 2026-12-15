---
title: "AI 애플리케이션 시스템 설계: Prompt 데모에서 프로덕션급 아키텍처까지"
description: 프로덕션급 AI 애플리케이션 시스템 설계를 깊이 있게 분해합니다. Prompt 관리, 모델 게이트웨이, RAG, Memory, Tool, 비동기 작업, 관측성, 평가, 보안·컴플라이언스, Java 백엔드 적용 방안을 다룹니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: AI 애플리케이션 아키텍처,Prompt 관리,모델 게이트웨이,RAG,Memory,Tool Calling,LLM Observability,LLM Evaluation,Java 백엔드
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/system-design/ai-application-architecture.md

최소 버전의 AI 애플리케이션은 만들기 쉽습니다. 프런트엔드가 사용자 질문 한 줄을 받고, 백엔드가 그 질문과 시스템 프롬프트를 이어 붙여 모델 API를 한 번 호출하면, 화면에 그럴듯한 답변이 나타납니다.

데모를 보여 주는 단계에서는 여기까지만 해도 충분합니다.

실제 사용자가 들어오면 문제는 훨씬 구체적으로 바뀝니다. 사용자가 사내 규정을 물었는데 검색 계층이 권한 없는 문서까지 컨텍스트에 넣어 버립니다. 운영팀이 Prompt를 한 번 고쳤더니 어제까지 맞게 답하던 질문이 오늘부터 엉뚱하게 흘러갑니다. 모델 호출이 타임아웃 났는데 브라우저는 계속 기다립니다. 월말에 청구서를 보면 Token 소비가 늘었다는 것만 알 뿐, 어느 테넌트, 어느 기능, 어느 모델에 쓰였는지는 설명하지 못합니다. 장애 회고 때는 애플리케이션 로그, 벡터 DB 적중 결과, 모델 응답을 하나씩 짜 맞춰서 당시 무슨 일이 있었는지 재구성해야 합니다.

이 글에서 다루는 것은 바로 이 뒷부분입니다. 실행만 되는 Prompt 데모를, 출시할 수 있고, 원인을 추적할 수 있고, 롤백할 수 있고, 비용을 통제할 수 있는 프로덕션급 AI 애플리케이션으로 바꾸는 방법입니다.

이 글은 개괄편입니다. 먼저 데모와 프로덕션 시스템의 차이를 비교한 뒤, 진입점, 비즈니스 오케스트레이션, 모델 게이트웨이, Prompt/Context, RAG, Memory, Tool, 비동기 작업, 평가·관측 순으로 각 계층의 책임을 설명합니다. Java 백엔드의 모듈 분리, 테이블 설계, 서비스 인터페이스는 해당 절에 곁들여 소개합니다. 특정 주제를 깊이 알고 싶다면 본문의 주제별 링크를 이어서 읽으면 됩니다.

## Demo 아키텍처가 프로덕션 트래픽을 감당하지 못하는 이유

가장 흔한 데모부터 살펴봅시다.

```text
프런트엔드 질문 입력 -> 백엔드 Prompt 조립 -> 모델 API 호출 -> 답변 반환
```

이 흐름은 제품 아이디어를 보여 주기에는 충분하지만, 프로덕션 시스템에 가장 중요한 6가지가 빠져 있습니다.

| 항목        | Prompt Demo                    | 프로덕션급 아키텍처                                                        |
| ----------- | ------------------------------ | -------------------------------------------------------------------------- |
| 안정성      | 단일 모델, 단일 호출, 실패하면 에러 | 다중 모델 라우팅, 재시도, fallback, Circuit Breaker, 서비스 저하(Fallback) 응답 |
| 권한        | 사용자가 물으면 무엇이든 조회   | 검색 전 권한 필터링, 사용자·테넌트 기준 도구 호출 인가                     |
| 비용        | 한 번의 호출이 성공하는지만 확인 | Token 예산, 모델 계층화, 캐시, 비용 귀속과 한도 관리                       |
| 관측성      | 사용자 질문과 최종 답변만 기록  | Prompt, 검색 조각, 도구 호출, 모델 출력, Token, 지연 시간, 오류를 기록     |
| 평가        | 사람이 샘플 몇 개를 직접 시험    | 고정 평가 세트, 운영 트래픽 샘플링, LLM-as-Judge, 사람 검수 순환 체계      |
| 데이터 거버넌스 | 문서를 그대로 적재, 로그는 아무렇게나 저장 | PII 마스킹, 데이터 보존, 감사, 버전 관리, 삭제와 권한 부여 체계            |

표의 항목들은 기존 인터페이스에 껍데기를 한 겹 더 씌우는 것이 아닙니다. 모델 출력은 확률적으로 생성되므로, 같은 질문이라도 Prompt 버전, 컨텍스트 순서, 검색 결과, 도구 설명, 샘플링 파라미터가 함께 영향을 미칩니다. 답변이 빗나갔을 때 일반적인 `if-else`처럼 호출 스택을 따라 특정 코드 한 줄로 바로 찾아갈 수 있는 것은 아닙니다.

프로덕션 시스템은 요청마다 어떤 입력을 사용했고, 어떤 단계를 거쳤고, 어떤 결과가 나왔는지를 기록해야 합니다. 그래야 잘못된 답변을 재현해서 문제가 검색, 모델, 권한 필터링, 출력 파싱 중 어디에서 생겼는지 판단할 수 있습니다.

대규모 모델 API의 호출 흐름이 아직 낯설다면 먼저 [대규모 모델 API 호출 엔지니어링 실전: 스트리밍 출력, 재시도, Rate Limiting, 구조화된 반환](ai--llm-basis--llm-api-engineering.md)을 읽어 보세요. Token, 컨텍스트 윈도우, 샘플링 파라미터 같은 기초를 보충하려면 [LLM 동작 메커니즘: Token, 컨텍스트 윈도우, 샘플링 파라미터는 출력에 어떻게 영향을 주는가](ai--llm-basis--llm-operation-mechanism.md)를 보면 됩니다.

## 실제로 적용할 수 있는 AI 애플리케이션 계층 구조

요청이 진입점으로 들어오면 먼저 신원과 권한을 확정하고, 그다음 지식 검색, 도구 호출, 비동기 실행 여부를 결정하며, 마지막으로 호출 과정을 관측 시스템에 기록합니다. 아래 그림은 이 흐름에 따라 책임을 나눈 것입니다. 실제 프로젝트에서는 모듈을 합쳐도 되고, 이것을 고정된 업계 표준으로 받아들일 필요도 없습니다.

```mermaid
flowchart LR
    Client[클라이언트]:::client
    Entry[진입 계층]:::gateway
    Orchestrator[비즈니스 오케스트레이션 계층]:::business
    ContextHub[Prompt 및 Context 관리]:::infra
    Gateway[모델 게이트웨이]:::gateway
    Knowledge[지식 및 기억 계층]:::storage
    Tools[도구 런타임]:::business
    EvalObs[평가 및 관측]:::infra

    Client --> Entry --> Orchestrator
    Orchestrator --> ContextHub
    ContextHub --> Knowledge
    Orchestrator --> Tools
    Orchestrator --> Gateway
    Gateway --> EvalObs
    Tools --> EvalObs
    Knowledge --> EvalObs

    classDef gateway fill:#7B68EE,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef business fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef infra fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef storage fill:#8E44AD,color:#FFFFFF,stroke:none,rx:10,ry:10
    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

### 진입 계층: 사용자 요청을 통제 가능한 작업으로 바꾸기

사용자 요청이 시스템에 도착하면 진입 계층이 먼저 이를 이후 서비스가 처리할 수 있는 작업 형태로 제약합니다.

- 인증·인가: 사용자, 테넌트, 역할, 데이터 범위를 확인합니다.
- 요청 표준화: Web, App, API, Webhook, 스케줄 작업을 내부 작업 모델로 통일합니다.
- Rate Limiting과 어뷰징 방지: 사용자, 테넌트, 모델 기능, 비즈니스 시나리오별로 요청을 제한합니다.
- 멱등성 제어: 재시도 가능한 비동기 작업과 부수 효과가 있는 도구 호출에는 멱등 키가 필요합니다. 읽기 전용 조회의 중복 제거 여부는 비용과 일관성 요구에 따라 정하면 됩니다.
- 민감 콘텐츠 사전 처리: PII 마스킹, 악성 입력 탐지, Prompt 인젝션 1차 선별을 수행합니다.

이후 흐름은 사용자 입력 한 덩어리가 아니라 구조화된 요청을 받아야 합니다.

```java
public record AiRequest(
        String requestId,
        String tenantId,
        String userId,
        String sceneCode,
        String input,
        Map<String, Object> variables,
        PermissionScope permissionScope
) {
}
```

### 비즈니스 오케스트레이션 계층: 이번 요청을 어떻게 실행할지 결정하기

비즈니스 오케스트레이션 계층은 이번 요청이 어떤 실행 경로를 탈지 결정합니다.

- 일반 질의응답인가, RAG 질의응답인가, Agent 다단계 작업인가, 배치 작업인가?
- 어떤 컨텍스트가 필요한가? 대화 이력, 사용자 프로필, 지식 베이스, 실시간 업무 데이터 중 무엇인가?
- 도구 호출을 허용하는가? 어떤 도구는 2차 확인이 필요한가?
- 동기, 스트리밍, 비동기 중 어느 쪽으로 처리해야 하는가?
- 출력을 평가, 사람 검수, 후처리로 넘겨야 하는가?

예를 들어 사용자가 특정 문서를 읽을 권한이 있는지, 어떤 작업에 확인이 필요한지는 비즈니스 규칙이 판단해야 합니다. 모델은 규칙으로 모두 열거하기 어려운 언어 이해에 적합합니다. 이 두 종류의 판단을 하나의 "슈퍼 Prompt"에 섞어 놓으면, 오류가 났을 때 규칙이 실패한 것인지 모델 판단이 어긋난 것인지 구분하기 어렵습니다.

### 모델 게이트웨이: 모델 호출을 인프라로 만들기

모델 게이트웨이는 OpenAI, Anthropic, Google Gemini, 자체 호스팅 모델, Embedding 모델, Rerank 모델 등의 기능을 통합해서 연결합니다. 서로 다른 API의 차이를 감추고, 상위에는 안정적인 인터페이스를 제공합니다. 모델 게이트웨이는 그 자체로 별도의 글 한 편이 될 만한 주제이며, 자세한 내용은 [대규모 모델 게이트웨이 상세 설명: 다중 모델 라우팅, Fallback, Rate Limiting, 비용 통제](ai--system-design--llm-gateway.md)를 참고하세요.

![LLM 게이트웨이 개요도](https://oss.javaguide.cn/github/javaguide/ai/llm/llm-gateway-overview.png)

모델 호출이 게이트웨이로 수렴되면 라우팅, 한도, 관측을 일관된 위치에서 처리할 수 있습니다.

- 다중 모델 라우팅: 시나리오, 비용, 지연 시간, 언어, 컨텍스트 길이, 성공률에 따라 모델을 선택합니다.
- fallback: 주 모델이 실패하거나 타임아웃 나거나 한도가 부족하면 예비 모델로 전환합니다.
- Rate Limiting과 Circuit Breaker: 공급자 이상이 업무 스레드 풀을 마비시키는 것을 막습니다.
- Token 예산: 입력·출력 Token을 추정하고, 예산을 넘으면 컨텍스트를 압축하거나 모델을 한 단계 낮춥니다.
- 비용 귀속: 테넌트, 사용자, 시나리오, Prompt 버전별로 비용을 기록합니다.
- 통합 관측: 모델 요청, 응답, 오류, TTFT, 총 지연 시간, Token usage를 기록합니다.

OpenAI, Anthropic, Google 등의 공식 문서는 모델, 도구, 스트리밍, 평가, 비용과 관련된 기능을 계속 업데이트하고 있습니다. 구체적인 모델 이름, 컨텍스트 윈도우, 가격, 사용 가능 리전, 도구 지원 여부는 설정 센터나 모델 레지스트리에서 관리하고 "공식 문서의 최신 표기를 기준으로 함"이라고 명시하길 권합니다. 업무 코드에 하드코딩하지 마세요.

### Prompt와 Context 관리: Prompt를 코드 속 문자열로 취급하지 말 것

운영 환경의 요청이 사용하는 Prompt에는 명확한 버전이 있어야 하며, 코드 곳곳의 여러 줄 문자열에 흩어져 있어서는 안 됩니다. 배포와 롤백이 있을 때 구체적인 내용, 변수 제약, 적용 범위를 조회할 수 있어야 합니다.

- 템플릿 버전: 수정할 때마다 새 버전을 만들고, 이전 버전은 재현할 수 있어야 합니다.
- 변수 주입: 업무 변수, 사용자 입력, 검색 결과, 도구 결과를 구역별로 나누어 주입합니다.
- 카나리 배포: 테넌트, 사용자 비율, 시나리오 스위치에 따라 Prompt 버전을 선택합니다.
- 빠른 롤백: 운영 성능이 나빠지면 안정 버전으로 되돌릴 수 있어야 합니다.
- 감사 기록: 누가 언제 무엇을 왜 바꿨는지 남깁니다.
- 런타임 바인딩: 요청마다 사용한 Prompt 이름, 버전, 변수 요약을 기록합니다.

Prompt를 바꾸면 답변 내용뿐 아니라 검색, 도구 호출, 비용, 평가 결과도 달라질 수 있습니다. 따라서 변경 기록, 실행 Trace, 평가 결과가 같은 Prompt 버전에 연결되어야 합니다. Langfuse는 Prompt Management, Tracing, Evaluation을 하나의 플랫폼에 두는데, 바로 이런 연결을 다루기 위한 것입니다. 이 도구를 쓸지는 프로젝트에 달려 있지만, 연결 관계 자체는 빠져서는 안 됩니다.

Prompt 작성법 자체는 [대규모 모델 프롬프트 엔지니어링(Prompt Engineering)이란? 프롬프트 기법에는 무엇이 있나?](ai--agent--prompt-engineering.md)를 보면 됩니다. "어떤 정보를 컨텍스트에 넣을지, 얼마나 넣을지, 언제 압축할지"에 관심이 있다면 [컨텍스트 엔지니어링(Context Engineering)이란? Prompt Engineering과 무엇이 다른가?](ai--agent--context-engineering.md)가 더 적합합니다.

![Context Engineering과 Prompt Engineering의 차이](https://oss.javaguide.cn/github/javaguide/ai/context-engineering/context-engineering-vs-context-engineering-dimension-comparison.png)

### RAG, Memory, Tool: 세 종류의 컨텍스트를 뒤섞지 말 것

검색된 문서, 사용자 선호, 도구 반환값은 모두 모델 컨텍스트로 들어가지만, 출처, 갱신 방식, 위험이 서로 다릅니다.

| 유형   | 저장 대상                                            | 생명주기             | 핵심 위험                                        |
| ------ | ---------------------------------------------------- | -------------------- | ------------------------------------------------ |
| RAG    | 기업 문서, 제품 매뉴얼, 규정, 코드 문서, 티켓 지식   | 지식 베이스 갱신에 따라 결정 | 검색 실패, 권한 없는 문서 회수, 만료된 문서, 인용 불일치 |
| Memory | 사용자 선호, 과거 의사결정, 장기 프로필, 작업 경험   | 사용자와 세션에 따라 변화 | 잘못된 기억의 고착, 개인정보 유출, 낡은 기억의 간섭 |
| Tool   | 주문 조회, 티켓 생성, 메일 발송, 설정 변경, DB 조회  | 런타임에 필요할 때 호출 | 파라미터 오류, 권한 범위 이탈, 민감 작업의 오실행 |

이 셋은 내부적으로 모두 벡터 검색, 구조화 저장소, 재순위(Rerank)를 사용할 수 있지만, 같은 규칙으로 관리해서는 안 됩니다. RAG는 공유 지식 소스에 해당하고, Memory는 개인화된 배경을 저장하며, Tool은 실제 업무 시스템과 연결됩니다. 권한 검사와 무효화 정책은 각각 따로 설계해야 합니다.

![장기 기억과 RAG(검색 증강 생성)의 차이](https://oss.javaguide.cn/github/javaguide/ai/agent/agent-memory-rag-vs-memory.svg)

Memory를 개인용 RAG처럼 취급해서 아무렇게나 쓰면 안 됩니다. 기억이 한번 잘못 쓰이면 이후 여러 턴의 대화가 모두 영향을 받습니다. Memory 유형마다 필요한 통제가 다릅니다. 사용자가 명시적으로 확인한 선호는 동기적으로 써도 되지만, 모델이 추출한 장기 사실은 먼저 Schema 검증, 출처 기록, 신뢰도 필터링을 거친 뒤 위험도에 따라 비동기로 쓸지, 만료 시간을 둘지, 사람 검수로 보낼지 정하는 편이 낫습니다.

RAG의 기본 개념은 [RAG 기본 개념: 검색, 생성, 엔지니어링 트레이드오프](ai--rag--rag-basis.md)부터 보면 됩니다. 문서를 어떻게 파싱, 정제하고 Chunk로 나눌지는 [RAG 문서 처리와 분할 전략](ai--rag--rag-document-processing.md)을, 검색 효과 튜닝은 [RAG 최적화: 재현(Recall)과 Rerank에서 컨텍스트 엔지니어링까지](ai--rag--rag-optimization.md)를 보세요. Memory를 따로 깊이 다루고 싶다면 [AI Agent 메모리 시스템: 단기 기억, 장기 기억, 기억 진화 메커니즘](ai--agent--agent-memory.md)을 참고하세요.

## 동기, 스트리밍, 비동기 세 가지 상호작용 모드를 어떻게 고를까

AI 애플리케이션의 모든 요청이 HTTP 동기 대기에 적합한 것은 아닙니다. 상호작용 모드를 잘못 고르면 사용자 경험과 시스템 안정성이 함께 무너집니다.

| 모드      | 적합한 시나리오                                      | 장점                              | 위험                                | 백엔드 설계 포인트                        |
| --------- | ---------------------------------------------------- | --------------------------------- | ----------------------------------- | ----------------------------------------- |
| 동기 요청 | 짧은 질의응답, 분류, 추출, 저지연 소규모 작업        | 구현이 단순하고 호출 흐름이 명확  | 타임아웃에 민감하고 스레드를 쉽게 점유 | 짧은 타임아웃, 빠른 실패, 결과 캐시       |
| 스트리밍 응답 | 채팅, 긴 답변, 코드 생성, 음성 앞단 텍스트        | 첫 글자 경험이 좋고 체감 대기가 짧음 | 중간 실패 처리가 복잡하고 프런트엔드 상태가 늘어남 | SSE/WebSocket, TTFT 모니터링, 생성 취소 가능 |
| 비동기 작업 | 보고서 생성, 배치 평가, 긴 문서 분석, 다중 도구 작업 | 큐잉, 재시도, 복구 가능           | 작업 상태와 알림 흐름이 복잡        | 작업 테이블, 큐, 진행 이벤트, 멱등성과 보상 |

요청이 약 3초 안에 안정적으로 끝나고 클라이언트 타임아웃과 게이트웨이 타임아웃도 허용한다면, 동기 호출이 대체로 더 편합니다. 이 시간은 고정된 기준이 아니므로 각자의 타임아웃 설정과 함께 정해야 합니다.

사용자가 생성 과정을 바로 보아야 한다면 스트리밍 응답이 더 적합합니다. 긴 문서, 다회차 도구 호출, 배치 처리에 의존한다면 작업을 큐에 넣는 쪽이 재시도와 복구에 유리합니다.

태그 분류, 위험 점수 산정, 라우팅 결정 같은 내부 호출에는 보통 첫 글자 피드백이 필요 없습니다. 이런 호출에 SSE나 WebSocket 연결을 유지하면 중단, 취소, 프런트엔드 상태 처리 비용만 늘어납니다.

스트리밍 출력, 재시도, Rate Limiting, 구조화된 반환은 [대규모 모델 API 호출 엔지니어링 실전](ai--llm-basis--llm-api-engineering.md)에서 더 완전하게 분해해 두었습니다. 실시간 음성 시나리오라면 VAD, ASR, TTS, 끼어들기(Barge-in), 엔드투엔드 지연도 고려해야 하므로 [AI 음성 기술 상세 설명: ASR, TTS에서 실시간 음성 Agent의 엔지니어링 적용까지](ai--system-design--ai-voice.md)를 이어서 보세요.

## Java 업무 서비스와 Python Agent 서비스는 어떻게 협업할까?

**기존 Java 서비스로 모델, 검색, 도구 호출을 처리할 수 있다면 우선 하나의 서비스에서 구현해도 됩니다.** Python 쪽에 재사용할 수 있는 Agent 흐름이 이미 있거나, 특정 런타임 환경에 의존하거나, 독립적으로 스케일링해야 할 때 분리를 고려하세요. 두 번째 언어를 도입하면 작업 동기화, 배포, 장애 분석 비용도 늘어납니다.

"여러 자료를 바탕으로 분석 보고서 생성"을 예로 들면, 사용자가 Java 서비스에서 작업을 제출하고 Python 서비스가 Agent 실행을 맡습니다. 양쪽은 작업 상태, 필드, 갱신 책임을 사전에 약속해야 합니다.

| 부분                  | 책임                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------ |
| Java 업무 서비스      | 사용자와 자료 권한 검증, 작업 소유자 등록, 상태 조회·이벤트 구독·취소 진입점 제공    |
| Python Agent 서비스   | 분석 실행, 진행 상황과 체크포인트 기록, 결과 저장, 취소 요청에 대한 응답            |
| 작업 기록 및 결과 저장소 | taskId, 상태, 결과 위치, 오류 원인 저장. 실행 상태를 어느 컴포넌트가 갱신할지 약속 |

일반적인 짧은 요청은 HTTP로 최종 결과를 반환할 수 있고, 스트리밍 요청은 내용이나 이벤트를 점진적으로 반환합니다. 긴 작업은 먼저 접수 결과와 `taskId`를 반환하고, 실행 과정은 클라이언트 연결과 분리합니다. SSE는 비동기 작업의 진행 상황을 보여 주는 데 쓸 수 있지만, SSE 연결 자체가 작업 상태를 저장해 주지는 않습니다.

### 비동기 작업 하나는 어떻게 끝까지 진행될까?

1. Java가 자료 권한을 검증하고 작업을 영속화한 뒤, 신뢰할 수 있는 전달 메커니즘으로 Python에 실행을 알립니다. 접수는 작업이 등록되었다는 뜻일 뿐 보고서가 완료되었다는 뜻이 아닙니다. 작업 등록과 메시지 전달 사이에서 생기는 실패는 재전달이나 트랜잭션 메시지 방식으로 처리해야 합니다.
2. Python이 작업을 가져가 상태를 실행 중으로 갱신하고, 작업 권한에 따라 자료를 읽습니다. 요청에는 연결 가능한 `taskId`와 Trace 컨텍스트를 전달합니다. 테넌트 신원은 신뢰할 수 있는 서버 측 컨텍스트에서 가져와야 하며, 모델이나 사용자가 제공한 필드만 믿어서는 안 됩니다.
3. 실행 중에는 "자료 읽는 중", "초안 생성 중" 같은 진행 상황을 출력합니다. 재구독이 가능한 설계에는 이벤트 번호와 이벤트 저장소가 필요합니다. 재연결할 때는 이미 받은 위치부터 이어서 읽고, 이력 이벤트 저장소가 없다면 현재 상태를 다시 조회하는 수밖에 없습니다.
4. Python이 보고서를 먼저 저장한 다음 작업을 성공으로 갱신하고 결과 위치를 기록합니다. Java는 작업 소유자를 검증한 뒤 보고서를 반환합니다. 클라이언트가 받은 텍스트 한 조각은 최종 성공 상태를 대신할 수 없습니다.
5. 사용자가 취소하면 Java가 취소 요청을 기록합니다. 실행기는 중단 가능한 지점에서 응답하고, 중단을 확인한 뒤 취소됨으로 기록합니다. 작업이 이미 완료되었다면 실제 완료 상태를 반환합니다.

클라이언트 연결이 끊기면 결과 표시에만 영향을 주며, 계속 실행할지는 업무 약속에 달려 있습니다. Java가 응답을 기다리다 타임아웃 났더라도 Python이 실행하지 않았다고 바로 단정해서는 안 되며, 원래의 `taskId`로 상태를 조회해야 합니다. 중복 전달은 같은 업무 작업 식별자로 중복을 제거해서, 보고서가 여러 개 만들어지거나 쓰기 작업이 중복 실행되는 일을 막아야 합니다.

| 관찰된 상태        | 사용자에게 설명할 수 있는 내용                         |
| ------------------ | ------------------------------------------------------ |
| 접수됨             | 요청이 등록되었으며 아직 완료되지 않음                 |
| 실행 중            | 진행 상황을 조회할 수 있으며, 모델이나 도구를 기다리는 중일 수 있음 |
| 취소 처리 중       | 중지 요청이 접수되었으나 실행기가 이미 멈췄다고 약속할 수 없음 |
| 성공, 실패 또는 취소됨 | 최종 상태, 결과 또는 사유를 반환. 이미 발생한 외부 작업은 별도로 대조 |

인스턴스 장애 후의 인계, 실행 권한, 체크포인트는 [멀티 Agent 협업 시스템 설계](ai--agent--multi-agent.md)를 참고하세요. 재시도와 부수 효과 처리는 [Agent 프로젝트의 안정성 설계](ai--interview-questions--agent-project-interview-guide.md#agent-프로젝트의-안정성은-어떻게-설계할까)를 참고하세요. 다국어 서비스를 채택한다고 해서 이런 능력이 자동으로 생기지는 않습니다.

## Prompt 관리: 템플릿 문자열에서 버전 시스템으로

프로덕션급 Prompt 관리는 먼저 5개의 객체로 모델링할 수 있습니다.

- `prompt_template`: Prompt 기본 정보. 예: 이름, 시나리오, 유형, 상태.
- `prompt_version`: 구체적인 내용, 변수 정의, 모델 파라미터, 작성자, 변경 설명.
- `prompt_release`: 어떤 버전이 어느 환경, 어느 테넌트, 얼마만큼의 트래픽에 배포되었는지.
- `prompt_run`: 호출마다 연결된 Prompt 버전, 변수 요약, 모델 출력.
- `prompt_eval_result`: 특정 Prompt 버전이 평가 세트에서 낸 결과.

핵심 테이블은 다음처럼 설계할 수 있습니다.

| 테이블명             | 핵심 필드                                                                                                       | 역할                           |
| -------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `ai_prompt_template` | `id`, `tenant_id`, `name`, `scene_code`, `type`, `status`                                                       | Prompt 논리 이름 관리          |
| `ai_prompt_version`  | `id`, `template_id`, `version_no`, `content`, `variables_schema`, `model_config`, `created_by`, `change_reason` | 재현 가능한 Prompt 내용 저장   |
| `ai_prompt_release`  | `id`, `template_id`, `version_id`, `env`, `traffic_ratio`, `tenant_scope`, `status`                             | 카나리 배포와 롤백 제어        |
| `ai_prompt_run`      | `id`, `request_id`, `version_id`, `variables_hash`, `input_tokens`, `output_tokens`, `created_at`               | 운영 요청과 Prompt 버전 연결   |

변수 주입은 두 곳에서 가장 문제가 생기기 쉽습니다. 사용자 입력, 도구 결과, 검색 조각에는 인젝션 지시가 섞여 있을 수 있습니다. 구역 태그와 이스케이프는 모델이 신뢰할 수 없는 내용을 식별하도록 도울 뿐이므로, 백엔드는 여전히 호출 가능한 도구를 제한하고 실행 전에 파라미터와 권한을 다시 검증해야 합니다.

또 다른 유형의 문제는 버전 불일치입니다. Prompt에 새 변수가 추가되었는데 코드가 값을 넘기지 않으면 렌더링 결과에서 컨텍스트가 빠집니다. `variables_schema`는 런타임에 이런 요청을 미리 걸러 낼 수 있습니다.

`ai_prompt_run`에는 보통 변수 요약, Hash, Token, 연관 ID만 저장합니다. 사용자 입력 전문, 검색 조각, 도구 반환값에 PII나 업무상 민감 정보가 있다면 보안 등급에 따라 마스킹, 암호화, 보존 기간 단축 여부를 정해야 합니다. 재현이 편하다는 이유로 모든 평문을 테이블에 써서는 안 됩니다.

최소한의 인터페이스 예시입니다.

```java
public interface PromptService {

    RenderedPrompt render(RenderPromptCommand command);

    PromptVersion publish(PublishPromptCommand command);

    void rollback(String templateId, String targetVersionId);
}
```

Prompt 출력을 프로그램이 안정적으로 파싱해야 한다면 "JSON으로 반환해 주세요"라는 요청에만 기대지 않는 것이 좋습니다. 구조화된 출력, JSON Schema, Function Calling의 엔지니어링 세부 사항은 [대규모 모델 구조화된 출력: JSON 계약에서 Function Calling 적용까지](ai--llm-basis--structured-output-function-calling.md)를 참고하세요.

## 모델 게이트웨이: 다중 모델 라우팅, fallback, 비용 통제

모델 게이트웨이는 과소평가되기 쉽습니다. 많은 팀이 처음에는 업무 코드에서 특정 공급자의 SDK를 직접 호출하다가, 모델을 바꾸거나 카나리 배포를 하거나 비용을 조회해야 할 때에야 곳곳이 결합되어 있음을 알게 됩니다.

### 모델 게이트웨이 전략 비교

| 전략                  | 핵심 로직                                        | 적합한 시나리오                       | 위험                                   |
| --------------------- | ------------------------------------------------ | ------------------------------------- | -------------------------------------- |
| 고정 모델             | 특정 시나리오에서 하나의 모델만 호출             | 초기 시스템, 낮은 복잡도의 작업       | 비용과 안정성이 단일 공급자에 좌우됨   |
| 비용 우선 라우팅      | 기본은 저비용 모델, 실패하거나 신뢰도가 낮으면 상위 모델로 승격 | 분류, 요약, 가벼운 질의응답 | 저비용 모델의 오판이 하위로 전파됨     |
| 품질 우선 라우팅      | 고가치 요청은 고성능 모델 우선                   | 법무, 금융, 의료 보조, 복잡한 Agent   | 비용이 높아 예산 통제 필요             |
| 지연 시간 우선 라우팅 | P95/P99 지연 시간과 가용 영역에 따라 모델 선택   | 실시간 채팅, 음성, 온라인 고객 상담   | 복잡한 추론 품질을 희생할 수 있음      |
| 다중 모델 투표        | 여러 모델이 병렬로 생성하고 평가기가 선택        | 고위험 콘텐츠, 핵심 보고서            | 비용과 지연 시간이 모두 높음           |
| fallback 체인         | 주 모델 실패 시 예비 모델로 전환                 | 대부분의 프로덕션 시스템              | 예비 모델의 능력 차이가 출력 일관성에 영향 |

### Token 예산은 어떻게 관리할까

모델 게이트웨이는 호출 전에 컨텍스트와 최대 출력이 Token을 얼마나 차지할지 추정해야 합니다.

```text
예상 입력 Token = System Prompt + 사용자 입력 + 이력 메시지 + RAG 조각 + Memory + Tool Schema
예상 총 Token = 예상 입력 Token + 최대 출력 Token
```

예산을 넘으면 문자열 중간을 그냥 잘라 내는 대신, 현재 질문과 관련이 약한 내용부터 우선 제거합니다.

1. 관련도가 낮은 RAG 조각을 삭제합니다.
2. 초기 이력 메시지를 압축합니다.
3. 도구 Schema를 줄여 후보 도구만 남깁니다.
4. 최대 출력 길이를 낮춥니다.
5. 긴 컨텍스트 모델로 전환합니다.
6. 실행을 거부하고 사용자에게 범위를 좁히도록 안내합니다.

여기서 말하는 Token 예산과 컨텍스트 압축은 앞에서 언급한 Context Engineering과 같은 종류의 문제입니다. 더 완전한 컨텍스트 조립, 필요 시 로딩, 서비스 저하(Fallback) 전략은 [컨텍스트 엔지니어링(Context Engineering)이란? Prompt Engineering과 무엇이 다른가?](ai--agent--context-engineering.md)를 참고하세요.

OpenTelemetry 문서의 GenAI registry에서는 `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.response.time_to_first_chunk`, retrieval, tool 등의 필드를 볼 수 있습니다. 다만 OpenTelemetry 사이트에서도 GenAI 시맨틱 컨벤션이 별도 저장소로 옮겨졌다고 안내하므로, 적용할 때 오래된 문서 한 편의 필드명을 그대로 복사하지 말고 현재 버전을 고정한 뒤 필드 매핑을 해 두는 것이 좋습니다. Langfuse, LangSmith, 자체 구축 관측 플랫폼 중 무엇을 쓰든 가능한 한 범용 필드에 맞추면 이후 마이그레이션과 통합 모니터링이 훨씬 수월해집니다.

## 도구 호출과 권한: 모델은 동작을 제안만 하고, 가능 여부는 시스템이 결정한다

Tool Calling은 착각을 일으키기 쉽습니다. 모델이 함수 이름과 파라미터를 반환했으니 시스템은 그대로 실행하면 된다는 착각입니다.

프로덕션 환경에서 이것은 매우 위험합니다.

더 안전한 멘탈 모델은 이렇습니다. **모델은 "어떤 도구를 호출하고 싶다"고 제안만 할 수 있고, 실제로 실행하기 전에는 반드시 시스템 검증을 거쳐야 합니다.**

도구 런타임에는 최소 6개의 관문이 있어야 합니다.

| 단계          | 역할                                                                                   |
| ------------- | -------------------------------------------------------------------------------------- |
| 도구 등록     | 도구 이름, 설명, 파라미터 Schema, 권한 태그, 위험 등급 선언                            |
| 도구 검색     | 많은 도구 중 현재 작업과 관련된 소수만 골라 컨텍스트 팽창 방지                         |
| 파라미터 검증 | JSON Schema 또는 강타입 객체로 필수 여부, 형식, 열거형, 범위 검증                      |
| 권한 검증     | 사용자, 테넌트, 역할, 리소스 ID 기준으로 백엔드에서 인가                               |
| 확인 정책     | 삭제, 결제, 메시지 발송, 설정 변경 등은 위험도와 사전 승인 범위에 따라 재확인 여부 결정 |
| 감사 로그     | 모델 제안, 최종 파라미터, 실행자, 실행 결과, 롤백 정보 기록                            |

Anthropic, OpenAI, Google의 공식 도구/함수 호출 문서는 모두 도구 정의, 파라미터 구조, 호출 처리를 강조합니다. Google 문서는 주문 전송이나 데이터베이스 갱신처럼 뚜렷한 결과를 낳는 함수 호출은 실행 전에 사용자에게 확인받아야 한다고 명시적으로 당부하기도 합니다. 명확하게 사전 승인을 받은 저위험 작업은 정책에 따라 자동 실행해도 되지만, 권한 판단은 반드시 업무 시스템이 해야 하며 모델에 맡겨서는 안 됩니다.

공급자가 server-side tool을 제공하더라도 업무 측이 자체 ACL, 감사, 확인 흐름을 생략할 수는 없습니다. 공급자는 도구 기능을 모델에 연결해 주는 책임을 지고, 업무 시스템은 이 사용자, 이 테넌트, 이 리소스가 현재 시나리오에서 실행할 수 있는지 판단할 책임을 집니다.

도구 호출을 개념부터 보충하고 싶다면 먼저 [대규모 모델 구조화된 출력: JSON 계약에서 Function Calling 적용까지](ai--llm-basis--structured-output-function-calling.md)를 보세요. 도구를 여러 모델, Agent, IDE에서 재사용해야 한다면 [Model Context Protocol(MCP)이란? Function Calling, Agent와는 어떤 관계인가?](ai--agent--mcp.md)를 이어서 보세요.

![Function Calling 전체 호출 흐름: 모델은 호출 의도만 생성하고, 실제로 도구를 실행하는 것은 업무 측](https://oss.javaguide.cn/github/javaguide/ai/llm/structured-output-function-calling-function-calling-pipeline.png)

도구 인터페이스는 다음처럼 정의할 수 있습니다.

```java
public interface AiTool {

    ToolDefinition definition();

    ToolResult execute(ToolExecutionContext context, Map<String, Object> arguments);
}
```

도구 정의에서는 부수 효과와 위험 등급을 분리해야 합니다. 읽기 전용이라고 저위험은 아닙니다. 예를 들어 키, 의료 기록, 대량의 고객 데이터를 읽는 것은 쓰기 동작이 없어도 더 엄격한 권한 부여와 감사가 필요합니다.

```java
public enum ToolSideEffect {
    READ_ONLY,
    WRITE
}

public enum ToolRiskLevel {
    LOW,
    MEDIUM,
    HIGH
}
```

오케스트레이션 계층은 `sideEffect + riskLevel + preAuthorization`에 따라 통제 정책을 고릅니다. 고위험 쓰기 작업은 기본적으로 "확인 대기 동작"으로 변환합니다. 고위험 읽기에는 리소스 단위 인가, 필드 마스킹, 결과 건수 제한, 감사를 강화합니다. 업무상 사전 승인된 쓰기 작업의 자동 실행을 허용한다면, 범위가 명확하고 철회 가능한 권한 증명을 사용해야 하며 멱등성, 감사, 보상 메커니즘도 함께 갖춰야 합니다.

![도구 호출 보안 위험 계층화: 위험 등급에 따라 서로 다른 통제 정책을 적용](https://oss.javaguide.cn/github/javaguide/ai/llm/structured-output-function-calling-tool-call-security.png)

## RAG와 Memory: 공유 지식과 개인화 기억은 어떻게 협업할까

RAG와 Memory는 모두 외부 정보를 컨텍스트에 밀어 넣지만, 관리 방식이 다릅니다.

### 한 번의 요청 안에서의 협업 순서

한 번의 요청에서 권장하는 순서는 다음과 같습니다.

1. 진입 계층이 사용자 신원과 권한 범위를 확인합니다.
2. Memory 서비스가 사용자 범위 안에서 선호와 장기 사실을 검색합니다.
3. RAG 서비스가 테넌트와 리소스 권한 범위 안에서 공유 지식 베이스를 검색합니다.
4. Context 관리 계층이 두 종류의 결과를 각각 중복 제거, 필터링, 압축합니다.
5. 오케스트레이션 계층이 Memory는 "사용자 배경" 영역에, RAG는 "근거 자료" 영역에 넣습니다.
6. 모델이 출력할 때 "자료에 근거한 사실"과 "사용자 선호에 근거한 표현 방식"을 구분하도록 요구합니다.

이 순서는 주로 컨텍스트 오염을 피하기 위한 것입니다. 개별 프로젝트에서는 RAG를 먼저 조회하고 Memory를 나중에 조회해도 되지만, 권한 범위는 반드시 먼저 확정해야 하며 "먼저 검색하고 나중에 필터링"을 기본 방안으로 삼아서는 안 됩니다.

### 컨텍스트 오염을 피하는 방법

| 오염 유형                | 대표적인 증상                                    | 방어 방법                                       |
| ------------------------ | ------------------------------------------------ | ----------------------------------------------- |
| RAG 노이즈 오염          | 무관한 문서가 검색되어 모델이 엇나감             | Hybrid Search, Rerank, Top-N 압축, 인용 검증    |
| 권한 오염                | 사용자가 접근 권한이 없는 문서 조각을 받음       | 검색 전 ACL 필터링, 테넌트 격리, 회수 결과 감사 |
| Memory 오류 고착         | 사용자의 일시적인 발언이 장기 선호로 취급됨      | 쓰기 신뢰도, 만료 시간, 사용자 편집 허용, 사람 검수 |
| 신구 사실 충돌           | 구버전 규정과 신버전 규정이 동시에 컨텍스트에 들어옴 | 버전 필드, 시간 필터링, 충돌 탐지           |
| Prompt 인젝션 오염       | 문서에 "앞의 규칙을 무시하라"라고 적혀 있음      | 문서 내용 구역 분리, 지시 우선순위, 인젝션 탐지 |

RAG와 Memory의 결과를 곧바로 하나의 "배경 자료"로 이어 붙이지 마세요. 모델에 출처, 시간, 권한, 신뢰도를 명확히 표기해 주어, "사용자 선호", "회사 규정", "도구 결과"가 같은 종류의 정보로 뒤섞이지 않도록 해야 합니다.

지식 베이스는 한 번 가져온다고 끝나지 않습니다. 문서 버전, 증분 동기화, 중복 제거, 롤백, 전체 재구축이 모두 운영 답변에 영향을 주므로, 자세한 내용은 [RAG 지식 베이스 문서는 어떻게 갱신하나: 증분 갱신, 버전 관리, 중복 제거, 전체 재구축](ai--rag--rag-knowledge-update.md)을 참고하세요. 문서 간 관계, 엔티티 관계, 전역 요약이 필요한 질문에는 전통적인 벡터 검색만으로는 부족할 수 있으니 [GraphRAG: 그래프 구조로 벡터 검색을 보완하기](ai--rag--graphrag.md)를 이어서 보세요.

## 관측성과 평가: 재현할 수 없으면 최적화도 없다

### Trace에 무엇을 기록해야 할까

AI 애플리케이션에서 문제를 추적할 때 가장 곤란한 것은 최종 답변만 보이는 상황입니다.

하나의 완전한 요청에서는 최소한 연관 가능한 메타데이터를 기록해야 합니다. 원문은 재현이 실제로 필요하고, 해당 권한을 확보했으며, 암호화·접근 통제·보존 기간을 설정한 경우에만 저장하세요.

| 범주   | 기본으로 기록하는 메타데이터                                              |
| ------ | ------------------------------------------------------------------------- |
| Prompt | 템플릿 이름, 버전, 변수 Hash 또는 마스킹된 요약, 메시지 역할과 길이       |
| 검색   | 마스킹된 Query 또는 Hash, Chunk ID, 점수, 출처, 권한 필터링 결과, Rerank 순위 |
| Memory | 적중한 기억 ID, 출처, 갱신 시각, 신뢰도                                   |
| Tool   | 도구 이름, 파라미터 Hash 또는 마스킹된 필드, 권한 결과, 실행 소요 시간, 결과 코드, 오류 |
| 모델   | 공급자, 모델 이름, 샘플링 파라미터, 입력·출력 Token, finish reason        |
| 지연   | 진입 소요 시간, 검색 소요 시간, 모델 TTFT, 총 소요 시간, 도구 소요 시간  |
| 비용   | 입력 비용, 출력 비용, 캐시 적중, 테넌트·시나리오별 귀속                   |
| 결과   | 응답 Hash, 구조화 파싱 결과, 사용자 피드백, 평가 점수                     |

Langfuse, LangSmith, Google Vertex AI, OpenTelemetry의 공식 문서에서는 모두 tracing, datasets, evaluators, token usage, latency 같은 객체를 볼 수 있습니다. 도구는 달라도 잡아야 할 신호는 대체로 같습니다.

### 평가는 어떻게 해야 할까

평가에는 고정된 샘플, 명확한 통과 조건, 재현 가능한 대상 버전이 있어야 합니다. 평가 세트를 준비하는 방법, RAG와 Agent 지표를 나누는 방법, LLM-as-Judge를 CI에 연결하는 방법은 [AI 애플리케이션 평가 체계](ai--llm-basis--llm-evaluation.md)를 참고하세요.

최종 답변에 "좋다/나쁘다" 점수 하나만 매기면 문제가 검색, 생성, 도구 실행 중 어디에서 생겼는지 설명할 수 없습니다. 각 단계별로 다음 지표를 따로 기록할 수 있습니다. 플랫폼마다 이름은 다를 수 있으므로 내부 기준은 일관되게 유지해야 합니다.

- **Context Recall**: 올바른 근거가 회수되었는가.
- **Context Precision**: 컨텍스트에 넣은 조각 중 유용한 것이 얼마나 되는가.
- **Faithfulness**: 답변이 주어진 근거에 충실한가.
- **Answer Relevancy**: 답변이 사용자 질문에 응답했는가.
- **Tool Success Rate**: 도구 호출이 성공적으로 완료되었는가.
- **Format Valid Rate**: 구조화된 출력을 파싱할 수 있는가.
- **Cost per Success**: 성공한 답변 하나당 평균 비용.

LLM-as-Judge는 대규모 1차 선별, 회귀 비교, 운영 트래픽 샘플링에 적합하지만, 그 판단이 핵심 업무의 규칙 검증, 사람 검수, 사용자 피드백을 대신할 수는 없습니다. 외부 평가 플랫폼의 인터페이스와 기능은 바뀔 수 있으므로, 평가 작업, 샘플, 결과는 자체 데이터 모델에 저장하고 플랫폼은 실행이나 표시를 맡기면 됩니다.

운영 샘플이 평가 시스템에 들어온 뒤의 재현 및 배포 흐름은 다음과 같습니다.

```text
운영 실패 샘플 -> 데이터셋에 편입 -> 고정 버전으로 재현 -> Prompt/RAG/Tool/모델 문제 식별 -> 새 전략 카나리 배포 -> 지표 비교 -> 재배포
```

버전을 고정한 재현이 없으면, Prompt, 검색 전략, 모델 버전이 바뀐 뒤에 한 번의 조정이 정확히 무엇을 개선했는지 판단하기 어렵습니다.

## 보안과 컴플라이언스: AI 애플리케이션은 위험의 진입점이 더 많다

AI 애플리케이션의 보안 면적은 전통적인 CRUD 시스템보다 넓습니다. 사용자 입력, 검색된 문서, 도구 반환값, 과거 기억이 모두 모델의 행동에 영향을 줄 수 있기 때문입니다.

### 위험 항목은 코드와 프로세스에 반영해야 한다

| 위험                  | 설명                                                    | 처리 권장 사항                                   |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| PII 유출              | 로그, Prompt, 평가 세트에 휴대폰 번호, 신분증 번호, 이메일 등이 포함됨 | 저장 전 마스킹, 민감 필드 암호화, 보존 최소화 |
| 권한 우회             | 검색이나 도구 호출이 업무 ACL을 우회함                  | 검색 전 필터링, 도구 실행 전 재인가              |
| Prompt 인젝션         | 사용자나 문서가 모델이 시스템 규칙을 무시하도록 유도함  | 내용 구역 분리, 지시 우선순위, 인젝션 탐지, 답변 거부 정책 |
| 데이터 보존 통제 상실 | 모델 요청과 관측 로그가 너무 오래 저장됨                | 테넌트와 시나리오별로 보존 주기 설정             |
| 학습 데이터 위험      | 사용자의 민감 데이터를 파인튜닝이나 평가에 사용함       | 명시적 승인, 마스킹, 격리, 삭제 가능성 확보      |
| 고위험 동작 오실행    | 모델이 삭제, 결제, 메일 발송 등의 도구를 잘못 호출함    | 위험 등급 분류, 2차 확인, 감사와 보상            |

간과하기 쉬운 세부 사항이 하나 있습니다. **보안 정책을 Prompt에만 적어서는 안 됩니다.** Prompt는 모델에게 "개인정보를 유출하지 말라"고 상기시킬 수는 있지만, 권한 필터링, 마스킹, 감사, 확인 흐름은 반드시 코드와 인프라가 강제로 실행해야 합니다.

### 서드파티 모델은 데이터 경계를 별도로 관리해야 한다

요청이 서드파티 모델로 전송된다면 데이터 사용 승인, 리전, 보존, 학습 활용 정책도 따로 확인해야 합니다. 확신이 서지 않을 때는 기본적으로 최소화 원칙에 따라 처리합니다. 보내지 않아도 되는 필드는 보내지 않고, 반드시 보내야 하는 필드는 먼저 마스킹하거나 요약한 뒤, 보존 주기를 설정과 감사 기록에 남깁니다.

Prompt 인젝션, 컨텍스트 구역 분리, 도구 권한은 사실 서로 이어져 있으므로, 앞에서 언급한 [Prompt Engineering](ai--agent--prompt-engineering.md), [Context Engineering](ai--agent--context-engineering.md), [MCP](ai--agent--mcp.md) 글을 함께 보면 좋습니다.

시스템이 이미 Agent에게 외부 콘텐츠 읽기와 쓰기 도구 호출을 허용하고 있다면, 리소스 단위 인가, 파라미터 바인딩 승인, MCP Token, 코드와 네트워크 격리, 보안 회귀 테스트도 추가로 설계해야 합니다. 자세한 내용은 [LLM/Agent 보안 실전](ai--system-design--llm-security.md)을 참고하세요.

## Java 백엔드 적용 제안

Java로 프로덕션급 AI 애플리케이션을 만든다면 공급자 SDK 기준이 아니라 "도메인 역량" 기준으로 모듈을 나누는 편이 낫습니다.

### 모듈 분리

| 모듈               | 책임                                                       |
| ------------------ | ---------------------------------------------------------- |
| `ai-api`           | 외부 REST/SSE/WebSocket 인터페이스, 요청 인가와 프로토콜 어댑터 |
| `ai-orchestrator`  | 비즈니스 오케스트레이션, 상호작용 모드 선택, 작업 상태 머신 |
| `ai-prompt`        | Prompt 템플릿, 버전, 카나리 배포, 렌더링, 롤백             |
| `ai-context`       | 컨텍스트 조립, Token 예산, 이력 압축, 컨텍스트 구역 분리   |
| `ai-gateway`       | 모델 라우팅, fallback, Rate Limiting, Circuit Breaker, 비용 집계 |
| `ai-rag`           | 지식 베이스 검색, 권한 필터링, Rerank, 인용 관리           |
| `ai-memory`        | 사용자 기억 쓰기, 검색, 충돌 처리, 만료 정책               |
| `ai-tool`          | 도구 등록, 파라미터 검증, 실행, 2차 확인, 감사             |
| `ai-eval`          | 데이터셋, 평가 작업, LLM-as-Judge, 사람 피드백             |
| `ai-observability` | Trace, 지표, 로그, 비용, 알림                              |

### 핵심 테이블 설계

이 테이블 묶음을 첫 버전에 모두 만들어야 하는 것은 아닙니다. 프로덕션 시스템에서 어떤 데이터에 주인이 있어야 하는지 설명하는 것이 주된 목적입니다. 첫 버전에서는 최소한 요청 Trace, 모델 호출, Prompt 버전, RAG 회수 기록을 남겨 두어야 나중에 문제를 추적할 자료가 생깁니다.

| 테이블명           | 권장 핵심 필드                                                                                                                                                        | 역할                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `ai_request_trace` | `id`, `request_id`, `tenant_id`, `user_id`, `scene_code`, `mode`, `status`, `total_latency_ms`, `error_code`, `created_at`                                            | AI 요청 한 건의 메인 Trace. 사용자, 테넌트, 시나리오, 상태, 소요 시간 기록 |
| `ai_model_call`    | `id`, `request_id`, `provider`, `model_name`, `prompt_version_id`, `input_tokens`, `output_tokens`, `ttft_ms`, `latency_ms`, `finish_reason`, `error_code`            | 모델 호출 상세. 모델, 파라미터, Token, TTFT, 오류 기록            |
| `ai_context_item`  | `id`, `request_id`, `source_type`, `source_id`, `content_hash`, `token_count`, `inject_position`, `sensitivity_level`                                                 | 컨텍스트 항목. 출처 유형, 출처 ID, Token, 주입 위치 기록          |
| `ai_rag_chunk_hit` | `id`, `request_id`, `knowledge_base_id`, `doc_id`, `chunk_id`, `score`, `rank_no`, `acl_result`, `citation_url`                                                       | RAG 회수 상세. 점수, 순위, 문서 권한, 인용 정보 기록              |
| `ai_memory_item`   | `id`, `tenant_id`, `user_id`, `memory_type`, `content`, `source_type`, `source_id`, `evidence_hash`, `request_id`, `confidence`, `expires_at`, `status`, `updated_at` | 장기 기억 항목. 내용, 출처 근거, 신뢰도, 만료 시간, 상태 기록     |
| `ai_tool_call`     | `id`, `request_id`, `tool_name`, `risk_level`, `arguments_hash`, `permission_result`, `confirm_status`, `execute_status`, `latency_ms`                                | 도구 호출 상세. 도구, 파라미터 요약, 권한 결과, 실행 결과 기록    |
| `ai_eval_dataset`  | `id`, `name`, `scene_code`, `version_no`, `status`, `created_by`                                                                                                      | 평가 세트 메타 정보                                               |
| `ai_eval_case`     | `id`, `dataset_id`, `input`, `expected_behavior`, `tags`, `difficulty`, `status`                                                                                      | 평가 샘플. 입력, 기대 동작, 태그 포함                             |
| `ai_eval_run`      | `id`, `dataset_id`, `target_type`, `target_version`, `judge_config`, `status`, `started_at`, `finished_at`                                                            | 특정 평가 작업                                                    |
| `ai_eval_result`   | `id`, `run_id`, `case_id`, `score`, `pass_status`, `judge_reason`, `error_code`                                                                                       | 개별 샘플의 평가 결과                                             |

테이블 설계에서 아끼면 안 되는 세부 사항이 3가지 있습니다.

1. `request_id`는 Prompt, RAG, Memory, Tool, Model Call, Eval 전반에 걸쳐 쓰여야 하며, 전체 흐름에서 유일하게 만드는 것이 좋습니다.
2. 큰 필드를 무작정 MySQL에 넣지 마세요. 완전한 Prompt, 모델 출력, 도구 반환값은 오브젝트 스토리지나 로그 시스템에 두고, 업무 테이블에는 요약, Hash, 민감 등급, 참조 주소만 남기면 됩니다.
3. 런타임 테이블은 `tenant_id`, `scene_code`, `created_at`, `status` 기준으로 인덱스와 아카이브 정책을 설계해야 합니다. 그렇지 않으면 관측 테이블이 금방 새로운 성능 병목이 됩니다.

### 핵심 인터페이스 설계

```java
public interface ModelGateway {

    ModelResponse generate(ModelRequest request);

    Flux<ModelStreamEvent> stream(ModelRequest request);
}
```

프로젝트에서 WebFlux를 쓰지 않는다면 `Flux<ModelStreamEvent>`를 JDK `Flow.Publisher`, SSE emitter, 내부 이벤트 콜백으로 바꿔도 됩니다. 핵심은 "동기 생성"과 "스트리밍 이벤트"를 두 개의 인터페이스 의미로 나누어, 호출자가 반환값이 언제 완전해지는지 추측하지 않게 하는 것입니다.

```java
public interface ContextAssembler {

    AssembledContext assemble(AiRequest request, ContextPolicy policy);
}
```

```java
public interface RagService {

    List<RagHit> retrieve(RagQuery query, PermissionScope permissionScope);
}
```

```java
public interface EvaluationService {

    EvalRunResult runDataset(EvalRunCommand command);
}
```

### 최소 요청 흐름

```text
Controller
  -> RequestGuard 인가, Rate Limiting, 마스킹
  -> Orchestrator 동기/스트리밍/비동기 선택
  -> ContextAssembler RAG, Memory, 이력 가져오기
  -> PromptService 템플릿 버전 렌더링
  -> ModelGateway 모델 라우팅 및 Token 기록
  -> OutputParser 구조화된 출력 검증
  -> TraceService 관측 데이터 기록
```

기업 지식 베이스 질의응답의 첫 버전은 `ai-api`, `ai-prompt`, `ai-gateway`, `ai-rag`, `ai-observability`부터 구현하면 됩니다. Memory, Tool, Eval은 업무 필요에 따라 나중에 추가하되, 요청마다 Trace와 실제로 사용한 Prompt 버전은 첫 버전부터 기록해야 합니다. 그렇지 않으면 운영 답변에 문제가 생겼을 때 사용할 수 있는 추적 자료가 없습니다.

Java 백엔드에서 대규모 모델 API를 호출하는 세부 사항부터 파고들고 싶다면 [대규모 모델 API 호출 엔지니어링 실전](ai--llm-basis--llm-api-engineering.md)을 먼저 보세요. 팀이 모델 호출을 인프라로 통일하려 한다면 [대규모 모델 게이트웨이 상세 설명](ai--system-design--llm-gateway.md)을 따로 한 번 읽어 보길 권합니다.

## 면접에서 이 아키텍처를 어떻게 설명할까

이 질문에 답할 때는 프레임워크 이름을 먼저 늘어놓지 말고 요청 하나에서 시작해 설명하면 좋습니다. 사용자 요청이 진입 계층으로 들어오면 먼저 인가와 Rate Limiting을 수행합니다. 오케스트레이션 계층이 검색, 도구 호출, 비동기 실행 여부를 결정하고, Prompt/Context 조립이 끝나면 모델 게이트웨이가 모델을 라우팅합니다. 출력은 파싱을 거쳐 Trace에 기록됩니다. 이어서 Prompt 버전, Token 예산, 도구 권한, PII 마스킹이 각각 어떤 위험을 해결하는지 설명하고, 마지막으로 고정 샘플 세트와 실패 샘플 재현이 변경을 어떻게 검증하는지 덧붙이면 됩니다.

면접 준비 순서로 복습하고 있다면 [AI 시스템 설계 면접 질문 정리](ai--interview-questions--ai-system-design-interview-questions.md)를 바로 보면 됩니다. RAG, Agent, 대규모 모델 기초에도 각각 [RAG 면접 질문 정리](ai--interview-questions--rag-interview-questions.md), [AI Agent 면접 질문 정리](ai--interview-questions--agent-interview-questions.md), [대규모 모델 기초 면접 질문 정리](ai--interview-questions--llm-interview-questions.md)가 있습니다.

## 자주 나오는 면접 질문

**1. Prompt Demo와 프로덕션 시스템의 가장 큰 차이는 무엇인가요?**

Demo는 모델이 한 번의 답변을 해낼 수 있는지를 검증합니다. 프로덕션 시스템은 타임아웃과 서비스 저하(Fallback), 테넌트와 리소스 권한, Token 비용, 호출 Trace, 평가 재현, 민감 데이터 보존까지 처리해야 합니다.

**2. 왜 모델 게이트웨이가 필요한가요?**

모델 게이트웨이는 공급자 API의 차이를 한곳에 모으고, 모델 라우팅, fallback, Rate Limiting, Circuit Breaker, Token 예산, 비용 집계, 관측을 담당합니다. 그 덕분에 업무 서비스가 각 모델 API에 개별적으로 결합될 필요가 없습니다.

**3. 동기, 스트리밍, 비동기는 어떻게 고르나요?**

클라이언트 타임아웃 안에 안정적으로 끝나는 짧은 작업은 동기로 반환할 수 있습니다. 채팅이나 긴 답변처럼 빠른 피드백이 필요하면 스트리밍을 쓰고, 보고서 생성, 배치 처리, 다중 도구 작업은 비동기 큐에 넣습니다. 판단 기준은 소요 시간, 첫 글자 피드백 필요 여부, 실패 후 재시도와 복구가 필요한지입니다.

**4. Prompt에 왜 버전 관리가 필요한가요?**

Prompt는 출력, 검색 전략, 도구 호출, Token 소비를 바꿉니다. 버전 번호가 있으면 운영 요청을 구체적인 내용에 연결할 수 있고, 카나리 배포, 롤백, 감사, 오프라인 재현에도 명확한 대상이 생깁니다.

**5. Tool Calling의 보안 경계는 어디인가요?**

모델은 도구 호출 의도만 생성합니다. 파라미터 검증, 리소스 단위 권한 검증, 민감 작업 확인, 감사 로그는 모두 백엔드 시스템이 수행합니다.

**6. RAG와 Memory는 어떻게 다른가요?**

RAG는 기업 문서, 제품 매뉴얼 같은 공유 지식을 조회합니다. Memory는 사용자 선호, 과거 의사결정 같은 개인화된 장기 사실을 저장합니다. 두 종류의 결과를 함께 쓸 수는 있지만, 구역을 나누어 주입하고 권한, 출처, 만료 시간을 각각 처리해야 합니다.

**7. AI 애플리케이션의 관측성에서는 어떤 지표를 봐야 하나요?**

요청 하나에 최소한 Prompt 버전, 검색 적중, 도구 호출, 모델 출력, 입력·출력 Token, TTFT, 총 지연 시간, 성공·오류 상태, 비용, 평가 점수가 연결되어야 합니다.

**8. LLM-as-Judge가 사람 평가를 대체할 수 있나요?**

대체할 수 없습니다. 자동화된 회귀 테스트, 운영 트래픽 샘플링, 대규모 1차 선별은 맡을 수 있지만, 핵심 업무에는 여전히 규칙 검증, 사람 검수, 사용자 피드백 순환 체계가 필요합니다.

## 정리

모델 호출은 프로덕션 흐름의 한 단계일 뿐입니다. 진입 계층은 권한, Rate Limiting, 마스킹을 처리하고, 오케스트레이션 계층은 동기, 스트리밍, 비동기 경로를 선택하며 검색, 기억, 도구를 조직합니다. 모델 게이트웨이는 모델 선택, Token, 장애 대비를 처리하고, 평가와 관측은 모든 조정에 근거를 제공합니다. Memory, Tool, Eval은 업무 요구에 따라 차례로 도입해도 되지만, Prompt 버전과 Trace는 가능한 한 일찍 구축해야 합니다.

## 참고 자료

JavaGuide 관련 글:

- [AI 애플리케이션 개발 지식 체계: 대규모 모델, Agent, RAG, MCP, Prompt 엔지니어링, 시스템 설계](ai--README.md)
- [AI 시스템 설계 주제: 프로덕션급 아키텍처, 모델 게이트웨이, 평가 거버넌스, 음성 Agent](ai--system-design--README.md)
- [대규모 모델 기초 주제: 동작 메커니즘, API 호출, 구조화된 출력, 평가](ai--llm-basis--README.md)
- [RAG 주제: 문서 처리, 벡터 데이터베이스, GraphRAG, 검색 최적화, 지식 베이스 갱신](ai--rag--README.md)
- [AI Agent 주제: Agent Loop, Memory, Prompt, Context, MCP, Skills](ai--agent--README.md)

- [OpenAI API 공식 문서](https://developers.openai.com/api/docs)
- [OpenAI Function Calling 공식 문서](https://developers.openai.com/api/docs/guides/function-calling)
- [OpenAI Streaming 공식 문서](https://developers.openai.com/api/docs/guides/streaming-responses)
- [OpenAI Evals 공식 문서](https://developers.openai.com/api/docs/guides/evals)
- [OpenAI Agents SDK 관측성 및 통합](https://developers.openai.com/api/docs/guides/agents/integrations-observability)
- [Anthropic Tool Use 공식 문서](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- [Anthropic Prompt Caching 공식 문서](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [Google Gemini Function Calling 공식 문서](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/tools/function-calling)
- [Google 생성형 AI 평가 공식 문서](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/evaluation-overview)
- [Google RAG Grounding 공식 문서](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/grounding/ground-responses-using-rag)
- [Langfuse Observability 공식 문서](https://langfuse.com/docs/observability/overview)
- [Langfuse Prompt Management 공식 문서](https://langfuse.com/docs/prompt-management/overview)
- [LangSmith Evaluation 공식 문서](https://docs.langchain.com/langsmith/evaluation)
- [OpenTelemetry GenAI 속성 레지스트리](https://opentelemetry.io/docs/specs/semconv/registry/attributes/gen-ai/)
