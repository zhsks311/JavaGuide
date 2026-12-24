---
title: "AI 관측성과 Trace: Agent의 전체 실행 과정을 복원하는 방법"
description: API는 성공했지만 답변이 틀린 요청에서 출발해, AI 애플리케이션의 Trace 설계, Span 분리, 컨텍스트 전파, 샘플링, 민감 데이터 처리와 Spring AI 프로젝트에서의 적용 방식을 설명합니다.
category: AI 애플리케이션 개발
tag:
  - AI 관측성
  - OpenTelemetry
  - AI Agent
  - Spring AI
  - AI 시스템 설계
head:
  - - meta
    - name: keywords
      content: AI 관측성,AI Observability,Agent Trace,OpenTelemetry,Spring AI,LLM Observability,RAG 관측성,대규모 모델 관측성
---

어떤 상품의 환불 기간이 수령 후 7일에서 15일로 늘어났다고 가정해 봅시다. 새 규칙이 적용되는 사용자가 스마트 고객 상담 봇에게 "수령한 지 10일 됐는데 아직 환불 신청할 수 있나요?"라고 물었습니다. 그런데 상담 봇은 7일이 지났으니 환불 신청이 불가능하다고 답했습니다.

API 로그를 확인하면 HTTP 상태 코드는 200이고 소요 시간도 정상입니다. 그렇다면 다음에는 어디를 확인해야 할까요?

- 지식 베이스에 최신 A/S 규정이 들어 있는가?
- 새 규정이 지식 베이스에 등록되었다면, 이번 검색에서 그 규정이 조회되었는가?
- 조회되었다면, 대규모 모델에 최종적으로 전달된 내용에 이 규정이 들어 있는가?

이 세 질문은 서로 다른 처리 단계에 해당합니다. 이런 단계와 그 선후 관계를 기록해 두면 요청 하나의 호출 체인(**Trace**)을 따라 문제를 추적할 수 있습니다. 아래에서는 이 예시를 바탕으로 AI 애플리케이션의 관측성을 이야기해 보겠습니다.

## AI 애플리케이션은 왜 API 성공 여부만 봐서는 안 될까?

HTTP 200은 이번 API 호출이 성공적으로 반환되었다는 사실만 말해 줍니다. 고객 상담이 15일을 7일로 잘못 답했더라도 QPS, 오류율, P99 지연 시간, CPU, 메모리, 데이터베이스 슬로우 쿼리는 모두 정상일 수 있습니다.

RAG를 예로 들면, 질문 재작성이 빗나가면 이후 회수 결과도 대개 함께 빗나갑니다. 올바른 문서가 회수되었더라도 재순위 과정에서 `topK` 밖으로 밀려날 수 있습니다. 문서 순서에 문제가 없더라도 Prompt가 너무 길어 잘려 나갈 수도 있습니다. 이 모든 과정에서 예외가 발생하지 않으므로 API는 그대로 200을 반환합니다.

Agent 시나리오에는 도구와 실행 상태 문제가 더해집니다. 도구 API 호출이 성공했어도 가져온 업무 데이터가 이미 만료되었을 수 있습니다. 타임아웃 후 재시도 때문에 부수 효과가 있는 작업이 중복 실행될 수 있습니다. 여러 Agent의 결과를 취합할 때 이미 끝난 결과 하나가 누락될 수도 있습니다.

문제를 구체적인 단계까지 추적하려면 Trace가 최소한 모델, 검색, 도구, Agent, 최종 결과를 모두 포괄해야 합니다. 확인된 실패 Trace는 Badcase로 축적해 이후 회귀 평가에 쓸 수도 있습니다.

Trace는 시스템이 실제로 실행한 단계를 복원할 수 있을 뿐, 모델 내부의 실제 추론 메커니즘까지는 읽을 수 없습니다. 모델이 반환한 사고 텍스트도 하나의 출력일 뿐이므로, 이를 완전한 의사결정 설명으로 그대로 받아들여서는 안 됩니다.

## Metrics, Logs, Trace, Evaluation, Audit은 어떻게 다를까?

전체 추세를 볼 때는 지표(Metrics)를, 요청 하나가 어떤 단계를 거쳤는지 볼 때는 Trace를, 특정 단계에서 발생한 구체적인 이벤트를 볼 때는 로그를 사용합니다. 응답이 합격 수준인지는 평가로 판단해야 하고, 누가 환불을 승인하고 실행했는지는 감사 기록을 조회해야 합니다.

| 신호       | 주로 답하는 질문                  | 대표적인 내용                                          |
| ---------- | --------------------------------- | ------------------------------------------------------ |
| Metrics    | 시스템 전체에 이상이 있는가?      | 요청량, 오류율, P95 지연 시간, Token 사용량, 도구 실패율 |
| Logs       | 특정 시점에 어떤 이벤트가 있었는가? | 예외 스택, 상태 변경, 재시도 사유, 업무 알림         |
| Trace      | 요청 하나가 무엇을 거쳤는가?      | 모델 호출, 검색, 도구 호출, Agent 실행과 상하류 관계   |
| Evaluation | 출력 품질이 합격 수준인가?        | 정확성, 충실도, 도구 선택, 작업 완료도, 안전성         |
| Audit      | 누가 어떤 권한으로 무엇을 실행했는가? | 사용자 신원, 승인 기록, 권한 결정, 외부 쓰기 작업  |

![AI 관측 신호가 각각 해결하는 문제](../../images/oss/github/javaguide/ai/llm/ai-observability-signals-overview.webp)

예를 들어 Token 소비가 갑자기 늘어나서 모니터링 지표(Metrics)가 알림을 발생시켰다고 해 보겠습니다. 이상 시간대를 따라가 소비량이 유난히 큰 Trace를 찾아보니, 고객 상담 Agent가 모델을 연속으로 12번 호출했음을 알 수 있습니다. 왜 이렇게 여러 번 호출했을까요? 로그에서 매번 재시도한 사유를 더 찾아볼 수 있습니다.

최종적으로 정답을 맞혔는지는 당시 적용되던 환불 규칙에 따라 평가(Evaluation)해야 합니다. 실제 환불까지 이루어졌다면, 감사 기록(Audit)에서 누가 승인했고 어떤 주문을 환불했는지 확인해야 합니다.

Logs 역시 Trace로 완전히 대체할 수 없습니다. Trace는 호출 관계와 소요 시간을 보여 주는 데 적합하고, 로그는 개별 이벤트와 상세 예외를 기록하는 데 더 적합합니다. 실용적인 방법은 로그에 `traceId`와 `spanId`를 자동으로 붙이는 것입니다. 그러면 Trace 하나에서 관련 로그로 이동할 수 있고, 오류 로그에서 전체 호출 체인을 역으로 조회할 수도 있습니다.

## Trace, Span, Session, Run, Attempt는 어떻게 구분할까?

한 번의 대화를 조회할 때는 Session을, 그 안의 특정 작업을 조회할 때는 Run을 사용합니다. 작업이 실행되는 동안 Trace는 하나의 호출 체인 위에 있는 작업들을 묶고, 각 작업은 하나의 Span에 대응합니다. 어떤 단계가 재시도되었다면 Attempt로 몇 번째 시도인지 구분합니다. OpenTelemetry는 Trace와 Span을 정의하고, 나머지 세 개념의 범위는 보통 애플리케이션이 약속해 정합니다.

| 개념    | 의미                  | 예시                                       |
| ------- | --------------------- | ------------------------------------------ |
| Session | 연속된 하나의 대화    | 사용자와 고객 상담 Agent 간의 8턴 대화     |
| Run     | 작업 한 번의 실행     | 사용자가 5턴째에 "환불 신청해 줘"라고 요청 |
| Trace   | 엔드투엔드 호출 체인 하나 | API가 요청을 받아 처리 결과를 반환하기까지 |
| Span    | Trace 안의 하나의 작업 | 지식 베이스 검색, 모델 호출, 환불 도구 실행 |
| Attempt | 특정 단계의 한 번의 시도 | 2번째 시도는 1번째 재시도에 해당 |

동기 요청은 이해하기 쉽습니다. 작업이 시작될 때 Trace를 만들고 응답이 반환될 때 끝내며, Run 하나는 보통 Trace 하나 안에 그대로 들어갑니다.

사람의 승인이나 비동기 복구가 있는 장기 작업에서는 이런 대응 관계가 성립하지 않습니다. 예를 들어 Agent가 신청서를 제출한 뒤 승인 결과를 받기까지 몇 시간을 기다려야 할 수 있는데, 기존 Span을 계속 열어 둘 이유가 없습니다. 대기 상태에 들어가면 현재 Trace를 종료하면서 `runId`를 저장해 두고, 승인이 나면 새 Trace를 만들어 기존 `runId`를 계속 사용합니다. 이렇게 하면 앞뒤 두 실행 구간을 연결할 수 있고, 몇 시간씩 이어지는 Trace도 생기지 않습니다.

Session은 범위가 한 단계 더 큽니다. 여러 턴의 대화를 묶는 역할을 하며, 각 턴이나 각 작업 실행이 자기만의 Trace를 만들 수 있습니다. 이 ID들은 각자 한 계층을 맡습니다.

```text
sessionId: 같은 여러 턴 대화를 묶음
runId: 일시 중지와 재개 후의 실행을 포함해 하나의 작업을 묶음
traceId: 실제로 한 번 실행되어 생긴 호출 체인을 식별
spanId: 호출 체인 안의 특정 작업을 식별
attempt: 같은 단계의 몇 번째 시도인지 식별
```

![Session, Run, Trace, Span, Attempt의 계층 관계](../../images/oss/github/javaguide/ai/llm/ai-observability-id-hierarchy.webp)

재시도도 별도로 처리해야 합니다. 시도마다 새 Span을 만들고 `attempt`로 횟수를 표시하세요. 그렇지 않으면 첫 번째 타임아웃과 두 번째 성공이 같은 기록에 섞여, 나중에 실제 실행 과정을 복원하기 어렵습니다.

## Agent 요청 하나는 Span을 어떻게 나눠야 할까?

저는 먼저 검색, 모델 호출, 도구 실행, 재시도를 구분해서 기록합니다. "Agent가 8초 동안 실행되었다"는 정보만으로는 시간이 어디에 쓰였는지 판단하기 어렵습니다. 반대로 일반 메서드마다 Span을 만들면 정작 분석이 필요한 단계가 묻히기 쉽습니다.

주문을 조회하고 환불을 신청할 수 있는 Agent를 예로 들면, Trace 하나는 다음과 같이 나눌 수 있습니다.

```text
agent.run
├── ai.intent.classify
│   └── gen_ai.client.operation
├── ai.rag.retrieve
│   ├── gen_ai.client.operation        # 쿼리 벡터 생성
│   ├── db.vector.client.operation     # 벡터 검색
│   └── ai.rag.rerank
├── invoke_agent                       # 고객 상담 Agent 실행
│   ├── gen_ai.client.operation        # 첫 번째 모델 호출
│   ├── execute_tool                   # 주문 조회
│   │   └── HTTP GET /orders/{id}
│   ├── gen_ai.client.operation        # 도구 결과를 바탕으로 계속 판단
│   └── execute_tool                   # 환불 신청 생성
│       └── POST /refunds
└── ai.output.validate
```

![Agent 요청 하나의 Span 분리 예시도](../../images/oss/github/javaguide/ai/llm/ai-observability-agent-span-trace.webp)

여기서는 Prompt 템플릿 렌더링이나 문자열 조립 같은 일반 메서드에는 별도의 Span을 만들지 않았습니다. 보통 다음 조건 중 하나라도 만족해야 독립적으로 기록할 가치가 있습니다.

- 모델 서비스, 벡터 데이터베이스, 업무 API 같은 외부 시스템을 호출한 경우
- 검색, 재순위, 계획 수립, 결과 검증처럼 그 자체로 중요한 업무 단계인 경우
- 독립적인 타임아웃, 재시도, 서비스 저하(Fallback) 정책이 있는 경우
- 소요 시간, 비용, 오류율, 품질을 따로 집계해야 하는 경우
- 문제가 생겼을 때 개발자가 그것이 실행되었는지, 몇 번 실행되었는지 실제로 판단해야 하는 경우

Span은 최소한 네 가지 질문에 답할 수 있어야 합니다. 무엇을 실행했는지, 언제 시작하고 끝났는지, 결과가 성공했는지, 다른 단계와 어떤 관계인지입니다.

### 부모-자식 관계는 어떻게 설계해야 할까?

동기 호출은 일반적으로 부모-자식 Span을 그대로 사용합니다. 부모 Span은 비교적 큰 단계를, 자식 Span은 그 단계 내부의 작업을 나타냅니다.

Agent가 여러 전문가를 병렬로 호출할 때는 각 전문가 Span을 같은 오케스트레이션 Span 아래에 둘 수 있습니다. 이들의 시간 구간이 겹치므로 Trace 화면에서 병렬 관계가 자연스럽게 드러납니다.

```text
invoke_workflow
├── invoke_agent: order-lookup     ────────┐
├── invoke_agent: policy-lookup    ─────┐  │ 병렬
└── invoke_agent: refund-review         └──┴── 취합
```

Span은 부모 Span을 하나만 가질 수 있습니다. 어떤 집계 작업이 여러 개의 독립된 메시지로 함께 트리거된다면, 현재 소비 작업을 부모 Span으로 정하고 나머지 상류 컨텍스트는 Span Link로 연결하면 됩니다. "여러 부모 노드"를 표현하려고 Trace 모델에 맞지 않는 트리를 수작업으로 이어 붙이지 마세요.

### Span 이름은 어떻게 정해야 할까?

Span 이름은 안정적이고 카디널리티가 낮아야 하며, 사용자 질문, 주문 번호, 전체 URL을 넣어서는 안 됩니다.

권장:

```text
invoke_agent customer-service
execute_tool query_order
ai.rag.retrieve
POST /refunds
```

비권장:

```text
사용자 질문에 답변: 내 주문 202608160001은 왜 아직 환불이 안 되나요
주문 202608160001 조회
```

후자는 사용자 입력에 따라 Span 이름의 종류가 계속 늘어나므로 집계하기 어렵고, 저장과 인덱스 비용도 눈에 띄게 늘립니다. 주문 번호는 통제된 속성으로 저장하거나 해시값만 저장하면 되고, Span 이름에 들어갈 필요가 없습니다.

### OpenTelemetry는 이미 Agent Span을 표준화했을까?

OpenTelemetry는 이미 GenAI 시맨틱 컨벤션을 제공하며, 모델, Agent, 일부 워크플로 작업을 다룹니다. 현재 Agent Span 문서에는 `invoke_agent`, `invoke_workflow`, `plan`, `execute_tool` 등의 작업 이름이 들어 있습니다.

다만 이 글을 쓰는 시점 기준으로 [OpenTelemetry GenAI 시맨틱 컨벤션](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md)과 [Agent Span 컨벤션](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/invoke-agent.md)은 여전히 `Development`로 표시되어 있습니다. 속성과 명명이 조정될 가능성이 있다는 뜻입니다.

엔지니어링 측면에서는 이미 정의된 범용 필드를 우선 재사용하고, 업무 단계에는 `ai.rag.*`, `ai.guardrail.*`처럼 자체 네임스페이스를 추가하는 것이 좋습니다. 또한 컨벤션 버전을 계측 라이브러리에 명시해 두어 업그레이드 때 한꺼번에 대응하고, 벤더 전용 필드를 안정적인 표준인 양 업무 코드 곳곳에 흩어 놓지 마세요.

## Trace 하나에는 어떤 정보를 기록해야 할까?

먼저 요청, 버전, 실행 결과를 서로 연결할 수 있는 필드를 기록해 둡니다. 고객센터의 환불 기한을 조사할 때는 적중한 약관 ID와 버전만 알아도 낡은 규칙이 섞여 들어왔다는 사실을 발견할 수 있는 경우가 많으므로, 대화 전체를 저장할 필요는 없습니다.

### 요청 및 버전 정보

AI 요청 하나는 최소한 당시 실행된 코드와 설정까지 특정할 수 있어야 합니다.

- `service.name`, 환경, 서비스 버전
- `sessionId`, `runId`, 테넌트 식별자
- Agent, Workflow, Prompt, 지식 베이스 버전
- 카나리 그룹, 실험 그룹, 기능 스위치
- 요청 진입점, 호출자, 리전

Prompt는 템플릿 내용만 기록해서는 부족합니다. 템플릿이 그대로여도 시스템 Prompt, Few-shot 예시, 검색 컨텍스트, 모델 파라미터가 바뀌면 출력이 완전히 달라질 수 있습니다. 따라서 최종적으로 적용된 설정의 버전이나 해시를 함께 저장하는 것이 좋습니다.

### 모델 호출 정보

모델 Span에는 보통 다음을 기록해야 합니다.

- 모델 제공자, 요청 모델, 실제 응답 모델
- temperature, 최대 출력 Token, 스트리밍 반환 여부
- 입력 Token, 출력 Token, 캐시 적중 Token
- 첫 Token 지연 시간과 총 소요 시간
- Finish Reason, Rate Limiting, 타임아웃, 재시도 횟수
- 추정 비용 또는 청구서 연관 ID

모델 별칭은 서로 다른 버전을 가리킬 수 있습니다. 업무 설정에 있는 `model=smart-model`만 기록하면, 나중에 실제로 어떤 모델이 실행되었는지 확인하기 어렵습니다. 공급자 응답에 모델 버전이나 응답 ID가 있다면 함께 보관해야 합니다.

### RAG 검색 정보

검색 단계에서 가치가 있는 필드는 다음과 같습니다.

- 지식 베이스와 인덱스 버전
- 원본 질문과 재작성된 질문의 해시 또는 통제된 내용
- 검색 전략, 필터 조건, `topK`, 유사도 임계값
- 회수된 문서 ID, 점수, 순위, 데이터 버전
- 재순위 모델, 재순위 전후의 순서
- 최종적으로 Prompt에 투입된 문서 ID
- 조회 소요 시간, 반환 건수, 빈 회수 표시

"벡터 데이터베이스 조회 성공"만 기록하면, 잘못된 답변이 나온 뒤에도 올바른 자료가 회수되었는지 판단할 수 없습니다. 적어도 문서 식별자, 버전, 점수는 저장해야 합니다. 문서 전문을 Trace에 넣을지는 데이터 등급에 따라 별도로 결정하세요.

### 도구 호출 정보

도구는 Agent가 실제 업무 시스템과 연결되는 관문이므로 다음을 기록하길 권합니다.

- 도구 이름, 버전, 호출 ID
- 파라미터 요약 또는 파라미터 해시
- 권한 검증과 사람 승인 결과
- 타임아웃, 재시도, 멱등 키, 실행 상태
- 결과 요약, 업무 오류 코드, 부수 효과 식별자
- 하위 서비스의 Trace 컨텍스트

"도구 호출 성공"이 반드시 업무 성공을 뜻하지는 않습니다. HTTP 200 응답 본문에 `stock=0`이 들어 있을 수 있고, 환불 API가 "중복 신청"을 반환할 수도 있습니다. Span 상태, HTTP 상태, 업무 결과는 따로 기록해야 합니다.

### Agent 및 워크플로 정보

Agent나 워크플로 Span에는 다음도 추가로 필요합니다.

- Agent 역할, 버전, 사용이 허용된 도구 집합
- 현재 단계, 반복 횟수, 최대 반복 횟수
- 라우팅 결과, 중지 사유, 서비스 저하(Fallback) 사유
- 병렬 분기가 완료되었는지, 타임아웃 났는지, 취소되었는지
- 취합 시 실제로 사용한 상류 결과
- 최종 출력의 구조화 검증 결과

이 필드들이 답해야 하는 질문은 구체적입니다. 최종 답변이 정확히 어떤 정보를 바탕으로 생성되었는가입니다. 특히 멀티 Agent 시스템에서는 "어떤 전문가가 완료했다"와 "취합 Agent가 그 결과를 사용했다"가 별개의 일이므로, 각각 따로 기록하는 것이 좋습니다.

## 저카디널리티 필드와 고카디널리티 필드는 어떻게 구분할까?

**카디널리티(Cardinality)란 무엇일까요?** 간단히 말해, 하나의 필드가 가질 수 있는 서로 다른 값의 개수입니다.

`model`과 `status` 두 레이블로 요청 횟수를 집계한다고 가정해 보겠습니다. 모델이 3종, 상태가 2종이면 이 두 레이블이 만들어 내는 조합은 최대 `3 × 2 = 6`가지입니다. 여기에 값이 10만 가지인 `userId`를 하나 더 추가하면 조합이 최대 60만 가지까지 늘어날 수 있습니다. 실제로 나타나는 조합마다 시계열이 하나씩 따로 기록되어야 합니다.

저카디널리티 필드는 값의 범위가 제한적이어서 지표와 Trace에 넣기에 적합합니다.

```text
model.provider = openai
model.name = gpt-x
agent.role = customer-service
tool.name = query_order
result.status = success
environment = production
```

고카디널리티 필드는 값의 종류가 매우 많아 보통 Trace에만 넣기 적합하며, 일부 필드는 인덱싱도 피해야 합니다.

```text
user.id
session.id
document.id
model.response.id
tool.call.id
```

Prompt, Completion, 도구 파라미터, 문서 본문은 카디널리티가 높을 뿐 아니라 내용이 길고 민감 정보를 포함할 수 있으므로, 통제된 이벤트나 별도의 콘텐츠 저장소에 두거나 해시와 오브젝트 주소만 저장하는 편이 더 적합합니다.

Spring AI의 관측 설계도 비슷한 원칙을 따릅니다. [저카디널리티 키는 Metrics와 Trace에 들어가고, 고카디널리티 키는 Trace에만 들어갑니다](https://docs.spring.io/spring-ai/reference/observability/index.html). 우리가 직접 업무 계측을 추가할 때도 이 경계를 지켜야 합니다.

## AI 애플리케이션에서 중점적으로 모니터링할 지표는 무엇일까?

지표는 사용자 경험, 안정성, 비용, 품질을 중심으로 설계해야 합니다. 아래 지표들은 대부분의 AI 애플리케이션에서 비교적 실용적입니다.

### 요청 계층 지표

- 요청량, 성공률, 동시 요청 수
- 엔드투엔드 P50, P95, P99 지연 시간
- 타임아웃률, 취소율, 서비스 저하(Fallback)율
- 첫 Token 지연 시간과 전체 응답 시간
- 진입점, 테넌트, 버전별 트래픽 분포

스트리밍 API는 첫 Token 지연 시간과 총 소요 시간을 구분해야 합니다. 사용자는 보통 첫 내용이 얼마나 빨리 보이는지를 더 신경 쓰고, 배치 작업은 전체 작업이 언제 끝나는지를 더 신경 씁니다.

### 모델 계층 지표

- 모델 호출 횟수, 오류율, Rate Limiting 발생률
- 입력, 출력, 총 Token
- 요청당 Token 분포
- 캐시 적중 Token
- 모델 재시도 및 fallback 횟수
- 모델, 시나리오, 테넌트별 비용

평균 Token 사용량은 롱테일을 쉽게 가립니다. 최소한 P95와 최댓값도 함께 봐야 합니다. 어떤 Agent가 가끔 루프에 빠질 때 평균값은 크게 변하지 않을 수 있지만, 높은 분위수에서는 문제가 먼저 드러납니다.

### RAG 계층 지표

- 빈 회수율과 유효 문서 수
- 검색, 재순위, 컨텍스트 구성 소요 시간
- 유사도 점수 분포
- 문서 잘림 비율과 컨텍스트 Token
- 인용 커버리지, 충실도 등 오프라인 또는 온라인 평가 지표

유사도가 높다고 해서 답변이 반드시 옳은 것은 아니며, 벡터 공간에서의 관련도가 높다는 뜻일 뿐입니다. 검색 품질은 결국 레이블링된 데이터와 답변 평가를 결합해서 봐야 합니다.

### Agent 및 도구 계층 지표

- Run별 모델 호출 횟수, 도구 호출 횟수, 반복 횟수
- 도구 성공률, 업무 실패율, 타임아웃률
- 무효한 도구 호출, 중복 호출, 거부된 호출
- 사람 인계율, 승인 대기 시간
- 작업 완료율, 부분 성공률, 실패 사유 분포
- 멀티 Agent 분기 소요 시간, 누락된 결과, 취합 서비스 저하 비율

지표 임계값을 다른 프로젝트에서 그대로 가져와서는 안 됩니다. 간단한 질의응답이 모델을 6번 호출했다면 분명 이상하지만, 복잡한 기술 조사 작업이 모델을 6번 호출하는 것은 오히려 정상입니다. 시나리오와 버전별로 먼저 기준선을 세우고, 기준선에서 벗어난 변화에 알림을 설정하는 편이 모든 Agent에 같은 고정 임계값을 두는 것보다 훨씬 신뢰할 수 있습니다.

## Trace로 흔한 AI Badcase를 어떻게 추적할까?

먼저 이번 요청에서 어떤 결과가 나와야 하는지를 분명히 한 다음, Trace를 따라가며 실제 실행이 기대와 처음으로 달라지는 지점을 찾습니다. 환불 기한을 잘못 답했다면 약관을 확인하고, 환불이 두 번 실행됐다면 도구 호출과 재시도 기록을 확인합니다.

### RAG가 잘못된 답변을 반환했다면 어디부터 봐야 할까?

질문 재작성, 회수, 재순위, 컨텍스트 조립 순서로 따라 내려가며 **올바른 조항이 처음 사라지는 지점**을 찾습니다. 올바른 조항이 이미 모델에 전달되었다면, 답변이 원문에 근거하고 있는지 확인합니다.

1. 질문 재작성 Span을 보고 검색 질문이 사용자의 원래 의도에서 벗어나지 않았는지 확인합니다.
2. 검색 Span을 보고 올바른 문서가 회수되었는지 확인합니다.
3. 재순위 결과를 보고 올바른 문서가 `topK` 밖으로 밀려나지 않았는지 확인합니다.
4. 컨텍스트 구성 기록을 보고 문서가 Token 제한 때문에 잘리지 않았는지 확인합니다.
5. 최종 모델 Span을 보고 어떤 Prompt 버전과 어떤 문서 ID가 전송되었는지 확인합니다.
6. 마지막으로 인용 검사와 충실도 평가를 결합해, 모델이 자료를 벗어나 답변했는지 판단합니다.

처음의 예시로 돌아가 보겠습니다. `v1`이 예전 규칙이고 `v2`가 새 규칙이라고 가정하면, 이번 요청의 기록 중 일부는 다음과 같습니다.

```text
ai.rag.retrieve      적중 [v1, v2, faq]
ai.rag.rerank        정렬 [v2, v1, faq]
ai.context.assemble  최종 유지 [v1, faq], v2는 남은 Token 예산 초과
```

새 규칙이 분명히 1순위인데, 모델은 왜 여전히 "7일"이라고 답했을까요? 여기서는 프로그램이 컨텍스트를 조립할 때 들어가지 않는 조각은 건너뛰고, 뒤에 있는 더 짧은 조각을 넣어 보도록 구현되어 있다고 가정합니다. 그 결과 새 규칙은 건너뛰어지고 예전 규칙이 오히려 남았습니다.

이럴 때는 검색 개수를 늘려도 문제가 해결되지 않습니다. 적용 시점을 기준으로 효력이 끝난 규칙을 걸러 내고, 환불 기한과 적용 조건이 담긴 조항을 컨텍스트에 온전히 넣을 수 있는지 점검하면 됩니다.

### 환불 도구는 왜 두 번 실행되었을까?

먼저 `execute_tool` Span의 개수와 `attempt`를 봅니다. 첫 번째 호출이 타임아웃 났고 Agent가 두 번째 호출을 보냈다면, 다음도 계속 확인해야 합니다.

- 두 요청이 같은 안정적인 멱등 키를 사용했는가
- 첫 번째 타임아웃 후에도 하위 시스템이 환불을 끝까지 처리했는가
- 재시도 정책이 모델, Agent 프레임워크, HTTP 클라이언트 중 어디에서 비롯되었는가
- 도구 결과가 유실된 뒤 Agent가 "알 수 없음"을 "실패"로 잘못 판단하지 않았는가
- 하위 업무 기록과 감사 로그에서 부수 효과가 두 번 발생했음을 확인할 수 있는가

Trace는 애플리케이션이 어떤 호출을 보냈는지는 증명할 수 있지만, 환불 시스템의 업무 기록을 대신할 수는 없습니다. 호출이 타임아웃 났다면, Span 상태가 `ERROR`이거나 애플리케이션 속성이 작업을 `CANCELED`로 기록했더라도 원격 작업이 이미 중단되었다고 단정해서는 안 됩니다.

### 같은 유형의 Agent 작업이 왜 갑자기 느려졌을까?

두 하위 Agent가 동시에 실행을 시작했다고 가정해 보겠습니다. 하나는 2초, 다른 하나는 3초가 걸렸습니다. 둘 다 끝난 뒤 결과를 취합하는 데 1초가 더 걸렸습니다. 사용자는 모두 얼마나 기다렸을까요?

다른 오버헤드를 무시하면 사용자는 `max(2, 3) + 1 = 4`초를 기다렸습니다. 첫 번째 하위 Agent의 소요 시간을 2초에서 1초로 최적화해도 사용자는 여전히 4초를 기다려야 합니다.

슬로 요청을 조사할 때 **크리티컬 패스**를 봐야 하는 이유가 바로 여기에 있습니다. 먼저 입력 규모가 비슷하고 업무 흐름이 같은 Trace 두 개를 찾습니다. 하나는 정상, 하나는 느린 것으로 골라 서로 대조해 봅니다.

| 관찰된 변화                                | 다음에 대조할 것                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| 모델 호출 1회가 느려지고 입력 Token이 증가 | 이력 메시지, 도구 결과, 검색 조각이 계속 누적되는지, 캐시 적중이 달라졌는지 |
| 호출 1회 소요 시간은 비슷한데 호출 횟수가 증가 | 도구 루프, 검증 실패, 재계획이 늘었는지, 같은 근거를 반복해서 읽었는지 |
| 도구 Span이 길어짐                         | 모델 소요 시간만 보지 말고 도구 서비스의 대기열, 커넥션 풀, 하위 요청, Rate Limiting 대기 확인 |
| 같은 작업에 여러 Attempt가 나타남          | SDK, 게이트웨이, 업무 계층에서 동시에 재시도하는지, 백오프 대기가 기록되었는지 |
| 자식 호출은 짧은데 전체 작업은 김          | 오케스트레이션 대기열, 사람 대기, 이벤트 소비 지연 또는 계측되지 않은 구간 |

모델, Prompt, 검색 설정, 도구 버전은 Trace와 함께 보관해야 합니다. 그렇지 않으면 두 작업이 서로 다른 흐름을 실행했을 수도 있습니다. 소요 시간의 출처를 찾은 뒤에 해당 설정을 비교해야 하며, 총 소요 시간이 늘었다는 사실만으로 모델이 퇴화했다고 판단해서는 안 됩니다.

### 멀티 Agent 취합에서 결과 하나가 왜 빠졌을까?

먼저 워크플로 Span을 찾은 다음, 각 하위 Agent의 상태와 시간 구간을 확인합니다.

- 하위 Agent가 실제로 시작되었는가
- 성공, 실패, 타임아웃, 취소 중 무엇인가
- 결과가 메시지나 공유 상태를 통해 다시 기록되었는가
- 취합 Agent가 시작될 때 의존하는 결과가 이미 준비되어 있었는가
- 취합 입력에 실제로 어떤 Agent의 결과 ID가 포함되었는가
- 결과가 없을 때 시스템이 실패, 대기, 서비스 저하(Fallback) 중 어느 분기를 탔는가

많은 조사가 "취합 입력"을 놓칩니다. 하위 Agent의 완료 Span만 있고 집계 단계의 입력 목록이 없다면, 결과가 전달 중에 유실된 것인지 취합 Agent가 아예 채택하지 않은 것인지 여전히 판단할 수 없습니다.

## 멀티 Agent, 비동기 작업, 메시지 큐에서 Trace를 어떻게 유지할까?

단일 스레드의 동기 코드에서는 Trace 컨텍스트가 보통 호출 스택을 따라 자동으로 전달됩니다. 스레드, 프로세스, 메시지 큐를 넘어가는 순간에는 전파 문제를 명시적으로 처리해야 합니다.

![Trace 컨텍스트가 스레드, 프로세스, 메시지 경계를 넘어 전파되는 방식](../../images/oss/github/javaguide/ai/llm/ai-observability-context-propagation.webp)

### 서비스 간에는 어떻게 전파할까?

[W3C Trace Context](https://www.w3.org/TR/trace-context/)는 범용 `traceparent`와 `tracestate` 요청 헤더를 정의합니다. `traceparent`는 Trace ID, 부모 Span ID, 샘플링 플래그를 전달하는 데 쓰이고, `tracestate`는 벤더 관련 부가 정보를 실을 수 있습니다.

HTTP, RPC, 메시지 큐로 하위 서비스를 호출할 때 발신자는 컨텍스트를 주입(inject)하고, 수신자는 컨텍스트를 추출(extract)해서 자식 Span을 만들어야 합니다. 메시지 큐에서는 보통 이 필드들을 업무 메시지 본문이 아니라 메시지 Header에 넣습니다.

`traceparent`와 `tracestate`에도 사용자 신원, 주문 번호 같은 업무 데이터를 실어서는 안 됩니다. W3C 규격은 이 필드들에 개인 식별 정보를 넣지 말 것을 명시적으로 요구합니다.

### 스레드를 바꾸면 왜 체인이 끊길까?

OpenTelemetry Java의 현재 컨텍스트는 기본적으로 `ThreadLocal`에 저장됩니다. 작업을 일반 스레드 풀에 제출하면, 자동 계측이나 명시적 래핑이 없는 한 자식 스레드는 호출 스레드의 컨텍스트를 볼 수 없습니다.

OpenTelemetry API를 쓸 때는 작업을 제출하기 전에 컨텍스트를 캡처할 수 있습니다.

```java
Context context = Context.current();

executorService.submit(context.wrap(() -> {
    supplementalAgent.run(task);
}));
```

`Runnable`, `Callable`, `ExecutorService`에는 각각 대응하는 컨텍스트 래핑 방식이 있으며, 자세한 내용은 [OpenTelemetry Java API](https://opentelemetry.io/docs/languages/java/api/)를 참고하세요.

프로젝트에서 Spring Boot를 쓴다면, 프레임워크가 자동 구성하는 HTTP 클라이언트, TaskExecutor, Micrometer Context Propagation 기능을 우선 사용하세요. 클라이언트나 스레드 풀을 직접 `new`로 만들면 자동 전파가 동작하지 않는 경우가 많습니다.

가상 스레드도 Trace 컨텍스트 전파의 기본 요구 사항을 바꾸지 않습니다. 가상 스레드가 해결하는 것은 스레드 비용과 블로킹 동시성 문제이며, 작업 간의 인과 관계를 대신 정의해 주지는 않습니다. 수동 전파가 필요한지는 여전히 사용하는 계측 라이브러리, 실행기, 컨텍스트 메커니즘에 달려 있습니다.

### 스트리밍 호출은 반드시 자동으로 연관될까?

그렇게 단정해서는 안 됩니다.

2026-11-06에 확인한 Spring AI 2.0.2 문서를 예로 들면, 동기 방식의 OpenAI, Anthropic 호출과 Anthropic 스트리밍 호출은 HTTP Span을 모델 Span에 연결할 수 있습니다. 공식 문서에 기록된 제한 사항은 OpenAI 스트리밍 호출에 해당합니다. SDK의 비동기 경로가 `ForkJoinPool.commonPool()`로 전환되면서 호출 스레드의 관측 컨텍스트를 잃어버려, HTTP Span은 기록되지만 모델 Span의 자식 노드가 되지 못합니다. 이 제한을 모든 공급자의 스트리밍 호출로 일반화해서는 안 되며, 자세한 내용은 [Spring AI 공식 Observability 문서](https://docs.spring.io/spring-ai/reference/observability/index.html#_chat_model)를 참고하세요.

이 예는 프레임워크가 자동 계측을 제공하더라도 실제 토폴로지는 통합 테스트로 확인해야 함을 보여 줍니다. 동기 호출, 스트리밍 호출, 스레드 풀, 가상 스레드, 메시지 큐, 서비스 간 도구 호출을 최소한 포괄하여 경계에서 `traceId`가 끊기지 않는지 확인하세요.

### 작업 하나가 여러 Trace에 걸칠 때는 어떻게 연관시킬까?

비동기 Agent 작업은 오래 실행될 수 있고, 중간에 사람의 입력을 기다리기도 합니다. Span 하나를 계속 열어 둘 필요는 없습니다.

다음과 같이 처리할 수 있습니다.

- `runId`로 업무 작업 전체를 연결합니다.
- 실제 실행이 일어날 때마다 새 Trace를 만듭니다.
- 작업 상태에 직전 Trace ID를 저장합니다.
- 실행을 재개할 때 속성이나 Span Link로 이전 Trace를 연결합니다.
- 이벤트 시각과 상태 버전으로 작업 순서를 복원합니다.

이렇게 하면 업무 연속성을 유지하면서도, 지나치게 긴 Span이 샘플링과 백엔드 저장소에 부담을 주는 일을 피할 수 있습니다.

## Trace에 전체 Prompt와 도구 결과를 저장해도 될까?

문제를 추적하는 관점에서는 전체 내용을 저장하는 것이 가장 편합니다. 보안과 컴플라이언스 관점에서는 이것이 대개 위험이 가장 큰 방식이기도 합니다.

Prompt, 모델 답변, 도구 결과에는 다음이 포함될 수 있습니다.

- 사용자 이름, 전화번호, 주소, 신분 증명 정보
- 기업 내부 코드, 계약서, 재무 데이터
- 시스템 Prompt, 도구 정의, 보안 정책
- Access Token, Cookie, 데이터베이스 연결 정보
- 서드파티 지식 베이스의 저작권 또는 권한으로 보호되는 콘텐츠

따라서 운영 환경에서는 기본적으로 메타데이터와 요약을 기록하고, 내용 필드는 필요할 때만 켜야 합니다. 다음 계층으로 처리할 수 있습니다.

1. **기본 계층**: 버전, Token, 소요 시간, 상태, 문서 ID, 파라미터 해시 같은 구조화된 정보를 저장합니다.
2. **마스킹 계층**: 휴대폰 번호, 이메일, Token 등의 규칙으로 마스킹한 Prompt와 결과를 저장합니다.
3. **제한적 디버깅 계층**: 지정한 환경, 테넌트, Trace에 대해서만 전체 내용을 일시적으로 켜고, 보존 기간을 더 짧게 설정합니다.
4. **감사 계층**: 누가 신청했고, 누가 승인했으며, 누가 민감한 Trace 내용을 읽었는지 기록합니다.

Spring AI는 기본적으로 Prompt, Completion, 도구 파라미터, 도구 결과, 벡터 쿼리 결과를 내보내지 않습니다. 이런 내용이 클 수 있고 민감 정보를 포함할 수 있기 때문입니다. OpenTelemetry GenAI의 `gen_ai.input.messages`, `gen_ai.output.messages`, `gen_ai.system_instructions` 같은 내용 속성도 적극적으로 켜야 하는 필드에 속합니다.

마스킹 외에도 접근 통제, 전송 및 저장 암호화, 보존 주기, 테넌트 격리, 삭제 메커니즘을 함께 처리해야 합니다. Microsoft의 [GenAI 및 Agent 시스템 관측성 가이드](https://learn.microsoft.com/en-us/security/zero-trust/sfi/observability-ai-systems)도 수집·보존 범위를 포렌식 요구, 데이터 최소화, 데이터 거주 요건, 컴플라이언스, 권한 사이에서 명확히 합의해야 한다고 강조합니다.

어떤 데이터는 애초에 Trace에 들어가서는 안 됩니다. 평문 비밀번호, 장기 키, 전체 인증 Token이 그렇습니다. "관리자에게만 보임"으로 설정했더라도 추가 위험을 감수할 가치가 없습니다.

## Trace 샘플링은 어떻게 설계해야 할까?

테스트 환경에서는 단기간 전량 Trace를 켜도 되지만, 운영 환경에서 장기간 전량 기록하는 것은 보통 비용이 큽니다. AI 요청은 Span 수, 속성 크기, 실행 시간이 일반 API보다 훨씬 클 수 있으므로 샘플링 전략을 별도로 설계해야 합니다.

### 헤드 샘플링과 테일 샘플링은 무엇이 다를까?

헤드 샘플링은 요청이 시스템에 막 들어왔을 때 결정을 내립니다. 예를 들어 Trace ID 기준으로 무작위 10%를 남기는 식입니다. 구현이 간단하고 오버헤드를 통제할 수 있다는 것이 장점이고, 결정 시점에는 이 요청이 결국 실패할지, 특별히 느릴지 아직 모른다는 것이 단점입니다.

테일 샘플링은 Trace의 Span이 더 많이 도착할 때까지 기다린 뒤 판단합니다. 다음을 우선해서 남길 수 있습니다.

- 오류나 타임아웃이 발생한 Trace
- 시나리오 임계값을 넘은 느린 요청
- Token이나 비용이 비정상적으로 높은 요청
- 서비스 저하(Fallback), 모델 전환(fallback), 사람 인계가 발생한 요청
- 보안 정책에 걸렸거나 고위험 도구를 실행한 요청
- 신규 버전과 카나리 실험의 요청

테일 샘플링은 Collector가 Trace를 임시 보관해야 하므로 메모리와 대기 비용이 늘어나며, 분산 Collector에서 같은 Trace가 같은 결정 노드에 도착하게 만드는 방법도 고려해야 합니다. OpenTelemetry Collector의 [Tail Sampling Processor](https://explorer.opentelemetry.io/collector/components/contrib-tailsamplingprocessor?type=processor)는 현재 Trace에 대해 Beta로 표시되어 있으므로, 운영에 쓰기 전에 용량과 폐기 동작을 부하 테스트해야 합니다.

![Trace 헤드 샘플링과 테일 샘플링의 차이](../../images/oss/github/javaguide/ai/llm/ai-observability-head-tail-sampling.webp)

### 비교적 실용적인 조합 전략은 무엇일까?

Collector가 특정 유형의 오류 요청을 보존하게 하려면, 먼저 그 요청들의 Span이 Collector에 도달하는지 확인해야 합니다. 애플리케이션이 요청을 시작할 때 Trace의 10%만 보고하고, 그중에서 오류가 난 Trace를 꼬리 기반 샘플링(tail sampling)으로 모두 남긴다면, 결국 모든 오류 요청을 조회할 수 있을까요?

**그렇지 않습니다.** Collector는 이미 받은 데이터만 처리할 수 있습니다. 어떤 요청이 애플리케이션 쪽에서 샘플링되어 버려졌다면, 이후에 타임아웃이 발생하더라도 Collector가 그 요청을 되찾을 방법이 없습니다.

특정 API의 이상 요청을 가능한 한 보존하고 싶다면, 용량이 허용하는 범위에서 해당 API의 Trace를 Collector에 전량 보고한 뒤, 아래 규칙에 따라 [꼬리 기반 샘플링](https://opentelemetry.io/docs/concepts/sampling/)을 적용할 수 있습니다.

```text
일반 성공 요청: 낮은 비율로 샘플링
오류, 타임아웃, 고지연 요청: 가능한 한 보존
높은 Token, 높은 비용, 비정상적인 루프 횟수: 가능한 한 보존
고위험 쓰기 도구, 사람 승인, 보안 이벤트: 독립된 감사 경로로 이동
카나리 버전과 주요 테넌트: 통제된 기간 동안 비율 상향
```

샘플링 결정이 Trace 하나 안에서 가능한 한 일관되도록 보장해야 합니다. 루트 Span은 남겼는데 핵심 자식 Span만 따로 버려지면, 결국 일부가 빠진 호출 체인만 얻게 됩니다.

감사 데이터는 Trace 샘플링에 전적으로 의존해서는 안 됩니다. 환불, 송금, 리소스 삭제 같은 고위험 작업은 업무 Trace가 샘플링되지 않았더라도, 감사 기록을 업무 및 컴플라이언스 요구에 맞춰 독립적으로 보관해야 합니다.

## 운영 Trace는 어떻게 평가 체계로 환류시킬까?

같은 오류가 다음 버전에서 다시 나타나지 않게 하려면, 오류가 난 요청을 반복해서 검사할 수 있는 문제로 바꿔야 합니다. 예를 들어 마스킹한 환불 질문, 당시 적용된 약관 버전, 올바른 환불 기한을 저장해 두면, 다음에 검색 로직을 고친 뒤 다시 실행해 볼 수 있습니다.

알림이나 사용자 피드백을 받으면 먼저 Trace를 조회해서 오류가 어느 단계에서 발생했는지 확인합니다. 그다음 마스킹한 샘플과 사람이 레이블링한 기대 결과를 평가 세트에 추가합니다. 수정한 뒤에는 먼저 오프라인 평가를 실행하고 운영 샘플을 재현해 보며, 통과하면 점진적으로 트래픽을 늘립니다. 그림의 카나리 비율은 예시일 뿐입니다.

![오프라인 평가와 운영 샘플 재현이 모두 기준을 충족해야 카나리 배포를 시작하며, 어느 한 단계라도 기준에 미달하면 배포를 중단합니다](../llm-basis/images/llm-evaluation/evaluation-gates.svg)

재현할 때는 두 가지 목적을 구분해야 합니다.

첫 번째는 **당시의 문제를 재현**하는 것입니다. 이 재현에서는 모델 버전, Prompt, 문서 스냅샷, 도구 응답, 무작위 파라미터, 타임아웃 설정을 고정해서 원래 조건을 최대한 복원해야 합니다.

두 번째는 **새 버전의 효과를 검증**하는 것입니다. 이때는 같은 입력 묶음을 새 Prompt, 새 모델, 새 지식 베이스에 넘겨 정확성, 작업 완료율, 지연 시간, 비용을 비교할 수 있습니다.

환불을 예로 들면, 며칠 뒤에 같은 주문을 다시 조회했을 때 주문 상태가 이미 바뀌어 있을 가능성이 큽니다. 재현할 때는 당시 마스킹해 둔 조회 결과를 사용할 수 있습니다. 환불 요청처럼 쓰기 작업이 관련된 경우에는 테스트 대역(Mock)으로 호출 파라미터를 기록해서, 재현 중에 실제로 환불이 한 번 더 일어나지 않도록 해야 합니다.

Golden Set, Agent 평가, 운영 Badcase 환류, 회귀 게이트에 대해서는 [《대규모 모델 애플리케이션은 어떻게 평가할까?》(중국어 글)](../llm-basis/llm-evaluation.md)를 이어서 읽어 보세요.

## Java/Spring AI 프로젝트에서 관측성을 어떻게 연결할까?

Spring AI는 이미 `ChatClient`, Advisor, `ChatModel`, `EmbeddingModel`, `ImageModel`, 도구 호출, `VectorStore`에 대한 관측 기능을 제공합니다. 프로젝트에 적용할 때는 먼저 기본 Trace를 연결하고, 그다음 업무 Span을 보강하며, 평가와 감사는 이후에 연결하면 됩니다.

아래 설정은 **Spring AI 2.0.0과 현재 Spring Boot 4.x 설정 항목**을 예로 든 것입니다. 버전에 따라 의존성과 속성이 달라질 수 있으므로, 업그레이드할 때는 해당 버전의 공식 문서를 기준으로 삼으세요.

### Spring AI 자체 Trace는 어떻게 연결할까?

Spring Boot 4에서는 `spring-boot-starter-opentelemetry`를 사용해 OTLP로 Trace를 OpenTelemetry Collector나 호환 백엔드에 보낼 수 있습니다. 애플리케이션 측의 핵심 설정 예시는 다음과 같습니다.

```yaml

management:
  tracing:
    sampling:
      probability: 0.1
    export:
      otlp:
        enabled: true
  opentelemetry:
    tracing:
      export:
        otlp:
          endpoint: http://otel-collector:4318/v1/traces

spring:
  ai:
    chat:
      client:
        observations:
          log-prompt: false
          log-completion: false
      observations:
        log-prompt: false
        log-completion: false
        include-error-logging: false
    tools:
      observations:
        include-content: false
    vectorstore:
      observations:
        log-query-response: false
```

여기서는 `management.tracing.sampling.probability`를 `0.1`로 설정했으며, 이는 [Spring Boot 문서](https://docs.spring.io/spring-boot/reference/actuator/tracing.html)에서 제시하는 기본 샘플링 확률과 같습니다. 개발 환경에서 호출 체인을 확인하거나 Collector에서 tail sampling을 적용할 계획이라면, 상위 샘플링 전략과 Collector의 처리 능력을 함께 고려해 이 값을 `1.0`으로 올릴 수 있습니다.

위 설정에서 내용 기록 스위치는 모두 꺼 두었습니다. 먼저 메타데이터와 호출 체인만으로 문제를 추적하기에 충분한지 확인하고, 이후 데이터 등급에 따라 하나씩 켜는 편이 처음부터 모든 Prompt와 결과를 관측 플랫폼으로 보내는 것보다 안전합니다.

### 어떤 Span은 직접 보강해야 할까?

프레임워크의 자동 계측은 주로 AI 기본 컴포넌트를 다루며, 업무 오케스트레이션은 여전히 직접 기록해야 합니다. 예를 들면 다음과 같습니다.

- 완전한 Agent Run 하나
- 질문 재작성, 재순위, 컨텍스트 잘라내기
- 워크플로 라우팅, 병렬 취합, 서비스 저하(Fallback)
- 출력 구조화 검증과 보안 검사
- 사람 승인, 작업 일시 중지와 재개
- 환불 신청이 실제로 성공적으로 생성되었는지 같은 업무 결과

Spring Boot 프로젝트에서는 Micrometer Observation API로 업무 단계를 바로 감쌀 수 있습니다.

```java
@Component
public class RagObservationService {

    private final ObservationRegistry observationRegistry;
    private final DocumentRetriever documentRetriever;

    public RagObservationService(ObservationRegistry observationRegistry,
                                 DocumentRetriever documentRetriever) {
        this.observationRegistry = observationRegistry;
        this.documentRetriever = documentRetriever;
    }

    public List<DocumentHit> retrieve(RagQuery query) {
        Observation observation = Observation
                .createNotStarted("ai.rag.retrieve", observationRegistry)
                .lowCardinalityKeyValue(
                        "ai.rag.strategy",
                        query.strategy().name()
                )
                .highCardinalityKeyValue(
                        "ai.rag.knowledge_base_id",
                        query.knowledgeBaseId().toString()
                );

        return observation.observe(() -> {
            List<DocumentHit> hits = documentRetriever.retrieve(query);
            observation.lowCardinalityKeyValue(
                    "ai.rag.result",
                    hits.isEmpty() ? "empty" : "hit"
            );
            observation.highCardinalityKeyValue(
                    "ai.rag.result_count",
                    Integer.toString(hits.size())
            );
            return hits;
        });
    }
}
```

이 코드는 Span 경계와 카디널리티 필드의 차이만 보여 줍니다. `ai.rag.result`는 `empty`와 `hit` 두 가지 값뿐이므로 지표 집계에 참여할 수 있고, 회수 건수는 Trace에만 넣습니다. 실제 프로젝트에서는 오류 유형과 태그 이름도 통일해야 하며, 원본 쿼리와 문서 본문을 기본 Tag로 지정해서는 안 됩니다.

안정적인 메서드 하나에 Span만 추가하고 싶다면 [OpenTelemetry Java Agent가 제공하는 `@WithSpan`](https://opentelemetry.io/docs/zero-code/java/agent/annotations/)을 쓸 수도 있습니다.

```java
@WithSpan("ai.output.validate")
public ValidationResult validate(AgentResponse response) {
    return outputValidator.validate(response);
}
```

업무 코드가 이미 Micrometer Observation을 쓰고 있다면, 같은 작업에 OpenTelemetry Span을 한 겹 더 수동으로 만드는 것은 권장하지 않습니다. 먼저 프로젝트의 계측 진입점을 통일해서, Trace에 이름만 다르고 내용은 같은 두 겹의 노드가 나타나지 않도록 하세요.

### 연결 결과는 어떻게 검증할까?

최소한 다음 통합 테스트 시나리오를 준비하세요.

1. 정상적인 RAG 질의응답
2. 모델 타임아웃 후 재시도
3. 도구가 업무 실패를 반환
4. 스레드 풀 또는 가상 스레드에서 병렬 실행
5. 스트리밍 모델 응답
6. HTTP 또는 메시지 큐로 하위 서비스 호출
7. Agent 일시 중지 후 재개
8. Prompt와 도구 결과에 민감 정보가 포함된 경우

검증할 때는 "플랫폼에 Trace가 있다"는 것만 확인하지 말고 다음도 확인해야 합니다.

- 부모-자식 관계와 병렬 타임라인이 올바른가
- 재시도마다 독립된 Attempt가 있는가
- 오류 상태, 업무 결과, 취소 상태가 정확한가
- Token, 모델 버전, 문서 ID를 조회할 수 있는가
- 스레드와 서비스를 넘어간 뒤에도 `traceId`가 유지되는가
- 민감 필드가 마스킹되었거나 아예 보고되지 않았는가
- 샘플링 후에도 핵심 체인이 온전히 남는가

Spring Boot 현재 문서는 `@SpringBootTest`가 데이터 보고를 담당하는 Tracing 컴포넌트를 자동으로 구성하지 않는다는 점도 특별히 설명합니다. 테스트 환경에서 내보낸 결과가 보이지 않는다면, 먼저 보고 컴포넌트를 명시적으로 구성했는지 확인하세요. 곧바로 컨텍스트 전파 문제로 판단해서는 안 됩니다.

## AI 관측성 플랫폼은 어떻게 골라야 할까?

선택에 앞서 프로젝트에 정말로 부족한 것이 무엇인지 분명히 해야 합니다. 흔한 기능은 네 가지로 나눌 수 있습니다.

1. **범용 APM 기능**: 서비스 호출 체인, 로그 연계, 지표 알림, 인프라 모니터링
2. **LLM Trace 기능**: Prompt, 모델, Token, 비용, 검색, 도구 호출 표시
3. **평가 기능**: 데이터셋, 채점기, 실험 비교, Badcase 관리, 배포 게이트
4. **거버넌스 기능**: 마스킹, 테넌트 격리, 권한, 보존 주기, 감사

회사에 이미 성숙한 OpenTelemetry와 APM 체계가 있다면, 애플리케이션이 OTLP를 통일해서 내보내게 하고 필요에 따라 전용 LLM 관측·평가 화면을 연결하면 됩니다. 그러면 네트워크, 데이터베이스, AI 호출이 하나의 분산 Trace 안에 남습니다.

프로젝트가 아직 검증 단계라면 프레임워크 자체 관측 기능과 OpenTelemetry를 지원하는 백엔드 하나로 시작해, 필요한 Span 계층을 먼저 완성해도 됩니다. 플랫폼 전용 필드에 너무 일찍 묶이면 나중에 마이그레이션이 번거로워집니다.

여기서는 중국 내의 기성 서비스나 미들웨어를 예로 들어 보겠습니다.

- [알리바바 클라우드 ARMS(중국어 글)](https://help.aliyun.com/zh/arms/application-monitoring/developer-reference/llm-trace-field-definition-description)는 Completion, RAG, Agent, Tool의 필드를 보여 주며, 그중에 OpenTelemetry GenAI 컨벤션을 바탕으로 추가한 확장이 포함되어 있다고 명시합니다.
- [텐센트 클라우드 로그 서비스(중국어 글)](https://cloud.tencent.com/document/product/614/133517)는 지표, Trace 호출 트리, Session 뷰를 하나의 Agent 관측 화면에 모아 둡니다.
- [SkyWalking 10.4 글(중국어 글)](https://skywalking.apache.org/zh/2026-04-05-virtual-genai-monitoring/)은 Java 클라이언트 수집, TTFT, Token, 비용에 초점을 맞춥니다. 이런 자료는 구체적인 제품이 어떻게 적용되는지 보여 주지만, 그 안의 Span 유형과 확장 필드는 각자의 구현에 속하므로 OpenTelemetry 범용 컨벤션으로 그대로 받아들여서는 안 됩니다.

선택할 때는 다음 질문도 확인해야 합니다.

- OpenTelemetry를 지원하는가, 어떤 필드가 전용 확장인가
- 일반 HTTP, 데이터베이스, 메시지 큐 Span과 연관시킬 수 있는가
- Prompt와 도구 파라미터에 대해 마스킹, 암호화, 세분화된 권한을 지원하는가
- 샘플링 규칙을 오류, 지연 시간, Token, 업무 속성에 따라 설정할 수 있는가
- Trace를 데이터셋에 추가해 오프라인 평가에 쓸 수 있는가
- 데이터를 테넌트별로 격리하고, 삭제하고, 보존 기간을 설정할 수 있는가
- 플랫폼 자체에 장애가 났을 때 주 업무 요청에 영향을 주지 않는가

텔레메트리 내보내기는 비동기로, 시간 제한을 두고, 큐 상한을 설정해서 처리해야 합니다. 관측 백엔드를 쓸 수 없을 때는 일부 일반 텔레메트리를 잃어도 되지만, 거꾸로 Agent 주 흐름을 끌어내려서는 안 됩니다. 감사 데이터에 더 강한 신뢰성이 필요하다면 독립된 영속화 경로를 사용해야 합니다.

## AI 관측성을 도입할 때 가장 흔히 하는 실수는 무엇일까?

### 모델 호출을 한 번만 기록한다

Agent Run 하나에는 보통 여러 번의 모델, 검색, 도구 호출이 들어 있습니다. 가장 바깥에서 "모델 호출 성공"이라는 기록 한 줄만 남기면 문제를 특정할 수 없고, 루프와 재시도도 볼 수 없습니다.

### HTTP 성공을 작업 성공으로 착각한다

도구가 200을 반환해도 업무적으로는 이미 거부했을 수 있고, 모델이 정상적으로 출력해도 답변이 불합격일 수 있습니다. 전송 상태, 실행 상태, 업무 상태, 품질 결과는 따로 기록해야 합니다.

### 모든 내용을 기본으로 보고한다

전체 Prompt와 도구 결과는 디버깅에 분명 편리하지만, 민감 정보 유출, 인덱스 팽창, 저장 비용을 불러옵니다. 운영 환경에서는 기본적으로 메타데이터를 기록하고, 내용은 시나리오, 권한, 기한에 따라 켜야 합니다.

### 사용자 입력을 지표 레이블에 넣는다

사용자 ID, Session ID, 질문 텍스트, 주문 번호는 고카디널리티 시계열을 만듭니다. 이들은 Trace나 통제된 로그에 들어가야 하며, 범용 Metrics 레이블이 되어서는 안 됩니다.

### 자동 계측에 의존하면서 컨텍스트를 확인하지 않는다

스레드 풀, 비동기 스트림, 메시지 큐, 직접 만든 HTTP 클라이언트는 모두 체인이 끊기는 원인이 될 수 있습니다. 자동 계측은 수작업을 줄여 줄 뿐이며, 최종적으로는 통합 테스트로 호출 토폴로지를 확인해야 합니다.

### Trace가 샘플링되면서 감사도 함께 사라진다

Trace는 장애 분석용이므로 샘플링해도 됩니다. 고위험 업무 작업의 감사 기록은 책임 추적을 담당하므로, 일반 Trace의 무작위 샘플링이 보존 여부를 결정해서는 안 됩니다.

### Trace를 많이 모았지만 Badcase를 환류시키지 않는다

Badcase가 데이터셋에 들어가지 않고 수정 후에도 회귀 평가가 없다면, 팀은 비슷한 문제를 끝없이 반복해서 처리할 수밖에 없습니다. 적어도 이상 Trace, 평가 세트, 배포 게이트는 연결해야 합니다.

## 면접에서 AI 관측성 관련 질문에는 어떻게 답할까?

### AI 관측성과 전통적인 관측성의 가장 큰 차이는 무엇인가요?

전통적인 관측성은 서비스, 요청, 리소스에 더 집중하고, AI 관측성은 모델, Prompt, Token, 검색, 도구, Agent 실행 과정까지 포괄해야 합니다. AI 출력은 확률적이어서 API가 성공했다는 사실만으로 결과가 옳다는 것을 증명할 수 없으므로, Trace와 Evaluation을 함께 결합해야 합니다.

### 왜 Metrics와 로그만으로는 부족한가요?

Metrics는 전체적인 이상을 발견하는 데 적합하고, 로그는 개별 이벤트를 기록하는 데 적합합니다. Agent 요청 하나에는 여러 번의 모델 호출과 도구 호출이 들어 있을 수 있는데, Trace만이 그 순서, 병렬 관계, 소요 시간, 상하류 의존 관계를 비교적 직관적으로 복원할 수 있습니다.

### Agent Trace는 Span을 어떻게 나눠야 하나요?

먼저 Run 한 번의 루트 Span을 만들고, 이어서 모델 호출, 검색, 재순위, 도구 호출, 하위 Agent, 결과 검증 같은 핵심 단계별로 자식 Span을 나눕니다. 독립적인 집계, 재시도, 타임아웃, 문제 추적이 필요한 경우에만 별도 Span을 만들면 되며, 일반 메서드를 전부 기록할 필요는 없습니다.

### RAG의 잘못된 답변은 어떻게 추적하나요?

Trace를 따라 질문 재작성, 회수 문서, 재순위 순서, 컨텍스트 잘라내기, Prompt 버전, 모델 출력을 점검하고, 인용 검사와 충실도 같은 평가로 답변이 자료에 근거했는지 판단합니다. 이렇게 하면 검색 문제와 생성 문제를 구분할 수 있습니다.

### 멀티 Agent가 병렬 실행될 때 호출 체인은 어떻게 유지하나요?

각 하위 Agent Span이 같은 워크플로 부모 컨텍스트를 상속하게 합니다. 스레드를 넘을 때는 Context를 명시적으로 전파하거나 프레임워크가 제공하는 컨텍스트 전파 기능을 쓰고, 서비스와 메시지 큐를 넘을 때는 W3C Trace Context를 주입·추출합니다. 취합 단계에서는 실제로 어떤 하위 Agent 결과를 사용했는지도 기록해야 합니다.

### Prompt와 모델 답변을 모두 Trace에 써야 하나요?

운영 환경에서는 기본적으로 전량 저장하지 않는 것을 권장합니다. 먼저 버전, Token, 소요 시간, 해시, 결과 상태를 기록하고, 내용으로 추적해야 할 때 통제된 환경이나 지정한 요청에 대해서만 임시로 켜며, 마스킹, 권한, 암호화, 보존 기간, 감사를 함께 적용합니다.

### 헤드 샘플링과 테일 샘플링은 어떻게 고르나요?

헤드 샘플링은 오버헤드가 작아 요청이 시작되는 시점에 보고량을 통제하기에 적합합니다. 최종 소요 시간, 오류 상태, Token 사용량을 기준으로 Trace를 남길지 정하려면 테일 샘플링을 쓸 수 있습니다. 다만 애플리케이션 쪽에서 이미 버린 Trace는 뒤쪽 Collector가 복구할 수 없다는 점에 주의해야 합니다.

### Trace와 Evaluation은 어떤 관계인가요?

Trace는 "시스템이 무엇을 했는가"를 복원하고, Evaluation은 "얼마나 잘했는가"를 판단합니다. 운영 실패 Trace는 마스킹한 뒤 Badcase로 축적해, 오프라인 재현, 버전 비교, 배포 회귀에 사용할 수 있습니다.

## 정리

앞서 든 예시로 돌아가 봅시다. "새 규정이 검색되었다"는 사실만 알면 모델이 답을 틀렸다고 의심하기 쉽습니다. 그러나 recall 결과, 재순위(rerank) 결과, 최종적으로 컨텍스트에 넣은 조각을 대조해 보면 모델이 새 규정을 아예 보지 못했다는 사실이 드러납니다.

수정한 뒤에는 "수령 후 10일이 지나도 환불을 신청할 수 있는가"를 회귀 테스트에 추가하고, 두 가지를 함께 확인할 수 있습니다. 첫째, 모델이 이 주문에 적용되는 규정을 보았는가. 둘째, 답변 속 환불 기한과 판단 결과가 올바른가.

## 참고 자료

- [OpenTelemetry: Generative AI Semantic Conventions](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md)
- [OpenTelemetry: Semantic Conventions for GenAI Agent Spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/invoke-agent.md)
- [OpenTelemetry: Semantic Conventions for GenAI Metrics](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai/registry/metrics)
- [OpenTelemetry: Java API와 Context 전파](https://opentelemetry.io/docs/languages/java/api/)
- [OpenTelemetry: Java Agent Instrumentation Annotations](https://opentelemetry.io/docs/zero-code/java/agent/annotations/)
- [OpenTelemetry Collector: Tail Sampling Processor](https://explorer.opentelemetry.io/collector/components/contrib-tailsamplingprocessor?type=processor)
- [W3C: Trace Context](https://www.w3.org/TR/trace-context/)
- [Spring AI: Observability](https://docs.spring.io/spring-ai/reference/observability/index.html)
- [Spring Boot: Tracing](https://docs.spring.io/spring-boot/reference/actuator/tracing.html)
- [OpenAI Agents SDK: 트레이싱(간체 중국어)](https://openai.github.io/openai-agents-python/zh/tracing/)
- [Microsoft: Observability for Generative AI and agentic AI systems](https://learn.microsoft.com/en-us/security/zero-trust/sfi/observability-ai-systems)
- [Microsoft Foundry: Microsoft Foundry에서 트레이싱 설정하기(중국어 글)](https://learn.microsoft.com/zh-cn/azure/foundry/observability/how-to/trace-agent-setup)
- [알리바바 클라우드 ARMS: LLM Trace 필드 정의 설명(중국어 글)](https://help.aliyun.com/zh/arms/application-monitoring/developer-reference/llm-trace-field-definition-description)
- [텐센트 클라우드 로그 서비스: Agent 관측 애플리케이션 상세(중국어 글)](https://cloud.tencent.com/document/product/614/133517)
- [Apache SkyWalking: SkyWalking 10.4 기반 대규모 모델 애플리케이션 모니터링(중국어 글)](https://skywalking.apache.org/zh/2026-04-05-virtual-genai-monitoring/)
