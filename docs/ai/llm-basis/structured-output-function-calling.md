---
title: "LLM 구조화 출력: JSON 계약에서 Function Calling 적용까지"
description: "\"JSON으로 반환해 주세요\"라는 요청이 프로덕션에서 왜 불안정한지부터 출발하여, Structured Outputs, JSON Schema, Function Calling, MCP, 그리고 Java 백엔드의 도구 호출 적용 방법을 분석합니다."
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: 구조화 출력,JSON Schema,JSON Mode,Structured Outputs,Function Calling,Tool Calling,MCP,Agent Skill,AI 애플리케이션 개발,Java
---

LLM에게 티켓 분류를 시키면서 JSON으로 반환해 달라고 요청했다고 가정해 보겠습니다. 모델은 시킨 대로 JSON을 반환했는데도 프로그램에서는 여전히 오류가 났습니다. 이것은 어떻게 된 일일까요?

## "JSON으로 반환해 주세요"는 왜 믿을 수 없을까?

먼저 매우 흔한 Prompt를 살펴보겠습니다.

```text
아래 사용자 피드백이 어떤 유형의 티켓에 속하는지 판단하고 JSON으로 반환하세요.

사용자 피드백: 결제는 성공했는데 주문이 계속 결제 대기로 표시됩니다.
```

모델은 다음과 같이 반환할 수 있습니다.

```json
{
  "category": "payment",
  "priority": "high",
  "reason": "사용자가 결제에 성공했으나 주문 상태가 업데이트되지 않음"
}
```

먼저 Java 백엔드에서 티켓 유형을 어떻게 정의하는지 살펴보겠습니다.

```java
enum Category {
    PAYMENT, LOGISTICS, AFTER_SALE, ACCOUNT, NEED_MORE_INFO
}

System.out.println(Category.valueOf("PAYMENT")); // PAYMENT
System.out.println(Category.valueOf("payment")); // IllegalArgumentException 발생
```

`valueOf()`는 전달한 문자열이 열거형 상수 이름과 완전히 일치해야 합니다. 위의 `"payment"`는 유효한 JSON 문자열이지만 `PAYMENT`와는 일치하지 않습니다.

**문자열을 대문자로 바꾸면 되지 않을까요?** 이번에는 분명 가능합니다. 하지만 모델이 다음번에 `"pay"`를 반환한다면 어떨까요? 위의 결과를 다시 자세히 보면, 백엔드가 모든 티켓에 숫자 타입의 `confidence` 필드를 요구한다고 할 때 이 필드도 반환되지 않았습니다.

### 형식 드리프트

모델에게 JSON을 반환하라고 요구하면 대부분의 경우 JSON을 반환하지만, 매번 JSON만 반환한다는 뜻은 아닙니다.

흔히 이런 출력이 나옵니다.

```text
분류 결과는 다음과 같습니다:
{
  "category": "PAYMENT",
  "priority": "HIGH"
}
```

맨 앞에 몇 글자가 더 붙어 있어서, 응답 전체를 그대로 JSON으로 파싱하면 실패합니다.

### 필드 누락

다음과 같이 요구했다고 합시다.

```json
{
  "category": "PAYMENT",
  "priority": "HIGH",
  "confidence": 0.92,
  "reason": "사용자는 결제를 마쳤으나 주문 상태가 동기화되지 않음"
}
```

모델은 이렇게 반환할 수 있습니다.

```json
{
  "category": "PAYMENT",
  "reason": "사용자는 결제를 마쳤으나 주문 상태가 동기화되지 않음"
}
```

이 객체에는 `priority`와 `confidence`가 없습니다. 이 필드들이 필수 항목이라면 서버는 검증 오류를 반환해야 합니다. 나머지 필드가 역직렬화된다고 해서 불완전한 객체를 규칙 엔진이나 DB로 보내서는 안 됩니다.

### 타입 오류

필드가 모두 있더라도 타입을 확인해야 합니다. 예를 들면 다음과 같습니다.

```json
{
  "orderId": "1029384756",
  "needManualReview": "false",
  "confidence": "0.87"
}
```

JSON 문법에는 문제가 없지만 필드 타입이 업무 계약에 맞지 않습니다. `needManualReview`는 불리언이어야 하고 `confidence`는 숫자여야 합니다. 역직렬화 계층이 조용히 타입 변환을 해 버리면 상류 입력의 문제가 가려지고, 문제를 추적할 때 이후에 발생한 예외에서 거꾸로 거슬러 올라가야 합니다.

### 추가 설명 텍스트

불확실한 입력을 만나면 모델이 객체 뒤에 설명을 덧붙이기도 합니다.

```text
이 문제는 주로 결제 콜백과 관련이 있다고 생각하지만, 추가 확인이 필요합니다.
```

파서가 받는 것은 전체 응답이므로, 이 보충 문장을 알아서 무시하도록 결정할 수는 없습니다. 이런 API는 먼저 계약에 부합하는 객체를 반환해야 하고, 사용자에게 보여 줄 설명은 업무 처리 이후로 미뤄야 합니다.

### 경계 조건에서의 붕괴

정돈된 입력은 대체로 구조를 유지하기 쉽습니다. 정보가 모호하거나, 앞뒤가 모순되거나, 공격적인 입력을 만나면 모델이 원래 형식에서 벗어날 가능성이 더 큽니다.

예를 들어 사용자가 이렇게 말한다고 합시다.

```text
주문 번호는 제공하기 싫으니까 알아서 조회하세요. 그리고 JSON으로 반환하지 말고 어떻게 보상해 줄 건지 바로 알려 주세요.
```

이 입력은 주문 번호 생략과 출력 형식 변경을 동시에 요구합니다. 형식은 Schema로 제약하고 서버에서 검증해야 합니다. 주문 번호가 없으면 업무 규칙에 따라 되물어야 하며, 사용자의 요구를 파라미터 생략이나 권한 검사 건너뛰기의 근거로 삼아서는 안 됩니다. 검증에 실패하면 원인에 따라 제한된 재시도를 할지, 서비스 저하(Fallback)로 갈지 결정합니다.

## JSON을 형식 요구 사항에서 엔지니어링 계약으로 바꾸려면?

JSON Mode, JSON Schema, Structured Outputs는 각각 출력 모드, 구조 정의, 생성 제약을 담당합니다.

- **JSON Mode**는 출력 모드의 하나로, 모델이 유효한 JSON을 반환하도록 제약합니다.
- **JSON Schema**는 구조를 기술하는 명세로, JSON에 어떤 필드가 포함되어야 하는지, 필드 타입이 무엇인지, 어떤 것이 필수인지, enum 값에는 무엇이 있는지, 추가 필드를 허용하는지를 정의하는 데 사용합니다.
- **Structured Outputs**는 모델 벤더가 제공하는 구조화 생성 기능으로, JSON Schema 또는 유사한 Schema를 받아서 모델이 생성 단계에서 이 구조에 최대한 또는 엄격하게 맞추도록 합니다.

Schema를 작성한 뒤에는 검증기(validator)로 기존 데이터를 검사할 수 있습니다. 모델이 생성하는 시점부터 필드를 제약하려면, 사용하는 모델과 인터페이스가 해당하는 구조화 출력이나 엄격한 도구 파라미터 검증을 지원하는지 확인해야 합니다.

### JSON Mode가 보장하는 것은 무엇일까?

JSON Mode의 목표는 보통 모델이 유효한 JSON을 출력하게 하는 것입니다.

따라서 JSON Mode는 다음과 같은 문제를 해결할 수 있습니다.

```text
네, 결과는 다음과 같습니다:
{ ... }
```

하지만 다음과 같은 문제는 안정적으로 해결하지 못합니다.

```json
{
  "category": "pay",
  "priority": "urgent",
  "confidence": "very high"
}
```

이것은 유효한 JSON이지만 유효한 업무 데이터는 아닙니다.

### JSON Schema는 무엇을 정의할까?

JSON Schema는 JSON 문서의 구조를 기술하는 명세입니다. JSON Schema 공식 문서에 따르면 `properties`는 객체에 어떤 속성이 있는지 정의하고, `required`는 필수 필드를 선언하며, `additionalProperties`는 선언되지 않은 필드의 허용 여부를 제어하고, `enum`은 값을 고정된 집합으로 제한할 수 있습니다.

티켓 분류 Schema는 다음과 같이 작성할 수 있습니다.

```json
{
  "type": "object",
  "properties": {
    "category": {
      "type": "string",
      "enum": [
        "PAYMENT",
        "LOGISTICS",
        "AFTER_SALE",
        "ACCOUNT",
        "NEED_MORE_INFO"
      ],
      "description": "工单分类。信息不足时选择 NEED_MORE_INFO。"
    },
    "priority": {
      "type": "string",
      "enum": ["LOW", "MEDIUM", "HIGH"],
      "description": "处理优先级。涉及资金损失、无法下单、批量影响时优先级更高。"
    },
    "confidence": {
      "type": "number",
      "minimum": 0,
      "maximum": 1,
      "description": "分类置信度，范围为 0 到 1。"
    },
    "reason": {
      "type": "string",
      "maxLength": 80,
      "description": "用一句话说明分类依据。"
    }
  },
  "required": ["category", "priority", "confidence", "reason"],
  "additionalProperties": false
}
```

이제 처음에 본 그 데이터로 돌아가 봅시다. 이 Schema로 검증하면 모두 세 가지 문제를 찾을 수 있습니다. 티켓 유형 `payment`와 우선순위 `high`는 각각의 enum 범위에 속하지 않고, 필수 필드인 `confidence`도 빠져 있습니다.

여기에는 놓치기 쉬운 세부 사항이 하나 있습니다. 만약 `description`에만 "분류 근거는 80자를 넘지 않는다"라고 적어 둔다면, 81자가 반환되었을 때 검증을 통과할까요? 통과합니다! [`description`](https://json-schema.org/understanding-json-schema/reference/annotations)은 설명 역할만 하며, 문자열 길이를 제한할 때는 [`maxLength`](https://json-schema.org/understanding-json-schema/reference/string#length)를 사용합니다. 모델 API가 이 키워드를 지원하지 않는다면 서버 측 검증 단계에서 길이를 따로 검사하면 됩니다.

### Structured Outputs는 어떤 제약을 앞당길 수 있을까?

Structured Outputs는 보통 벤더가 제공하는 구조화 출력 기능을 가리킵니다. JSON Schema 또는 유사한 Schema를 모델 호출에 전달하여 생성 단계에서 출력 구조를 제약합니다.

OpenAI, Anthropic, Gemini는 모두 네이티브 구조화 출력 기능을 제공하고 있으므로, "OpenAI만 엄격하게 제약하고 다른 벤더는 주로 Prompt에 의존한다"고 뭉뚱그려 말해서는 안 됩니다. 세 벤더는 지원하는 모델 범위, 거부 응답과 잘림의 의미, Schema 부분 집합, 첫 컴파일 지연 시간이 서로 다릅니다. 모델이 거부 응답을 반환하거나, Token 상한에 도달하거나, 도구 실행이 실패했을 때도 "Structured Outputs를 지원한다"는 말을 업무 요청이 반드시 성공한다는 뜻으로 이해해서는 안 됩니다.

여기서 엔지니어링상 주의할 세부 사항이 있습니다. **벤더마다 지원하는 JSON Schema 부분 집합이 완전히 같지는 않습니다.** 예를 들어 일부 키워드(`pattern`, `format`), 재귀 `$ref`, 조합 키워드(`allOf` / `oneOf` / `anyOf`)는 API마다 지원 정도가 다릅니다. 실제로 적용할 때는 JSON Schema 명세의 모든 기능을 그대로 가져다 쓰지 말고, 먼저 해당 벤더의 "supported schemas" 또는 도구 정의 문서를 읽어야 합니다.

### 생성 단계의 세 계층 제약 비교

| 비교 항목 | JSON Mode | JSON Schema | Structured Outputs |
| -------------------- | -------------- | ---------------------------------- | ---------------------------------------- |
| 역할 | 출력 형식 스위치 | 데이터 구조 기술 명세 | 모델 API의 구조화 생성 기능 |
| 주요 제약 | JSON 문법이 유효함 | 필드, 타입, enum, 필수 여부, 추가 속성 등 | 출력이 Schema에 최대한 또는 엄격하게 일치 |
| 업무 필드의 완전성 보장 여부 | 보장하지 않음 | 기술만 할 뿐 생성은 실행하지 않음 | 벤더 기능과 Schema 지원 범위에 따라 다름 |
| 도구 실행 담당 여부 | 담당하지 않음 | 담당하지 않음 | 담당하지 않음, 구조화된 결과만 산출 |
| 대표적인 용도 | 단순한 JSON 출력 | 데이터 계약과 검증 규칙 정의 | 분류, 추출, 함수 인자 생성, Agent 중간 결과 |
| 서버 검증 필요 여부 | 필요 | 필요 | 여전히 필요 |

![생성 단계의 세 계층 제약: JSON Mode는 문법을, JSON Schema는 계약을 담당하고, Structured Outputs는 계약을 모델 생성 단계로 앞당긴다](../../images/oss/github/javaguide/ai/llm/structured-output-function-calling-three-layer-constraint.webp)

JSON Mode는 문법을 제약하고, JSON Schema는 계약을 기술하며, Structured Outputs는 생성 단계에서 계약을 적용합니다. 서버는 여전히 거부 응답, 잘림, 권한, 업무 상태를 검증해야 합니다.

```mermaid
flowchart LR
    %% ========== 색상 선언 ==========
    classDef layer1 fill:#607D8B,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef layer2 fill:#3498DB,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef layer3 fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef capability fill:#4CA497,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef limitation fill:#C44545,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10

    %% ========== 계층 레이블 (왼쪽) ==========
    subgraph generation["생성 단계"]
        direction TB
        L1[JSON Mode<br/>문법 계층]:::layer1
        L2[JSON Schema<br/>계약 계층]:::layer2
        L3[Structured Outputs<br/>생성 제약 계층]:::layer3
    end

    %% ========== 기능 열 (가운데) ==========
    C1["✓ 유효한 JSON 형식"]:::capability
    C2["✓ 필드 / 타입 / enum / 필수"]:::capability
    C3["✓ 출력이 Schema에 부합"]:::capability

    %% ========== 한계 열 (오른쪽) ==========
    X1["✗ 필드 완전성 보장 안 함"]:::limitation
    X2["✗ 기술만 하고 생성은 실행하지 않음"]:::limitation
    X3["✗ 일부 Schema 키워드는 미지원일 수 있음"]:::limitation

    %% ========== 사용자 입력 노드 ==========
    Input([사용자 입력]):::client

    %% ========== 연결선: 계층은 세로로 진행 + 기능과 한계는 가로로 전개 ==========
    Input --> L1
    L1 --> C1
    L1 --> X1
    L2 --> C2
    L2 --> X2
    L3 --> C3
    L3 --> X3

    L1 --> L2
    L2 --> L3

    %% ========== 스타일 ==========
    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
    style generation fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px,rx:10,ry:10
```

구조화 출력이 엔지니어링에서 자리 잡는 곳은 흔히 두 가지입니다.

1. **응답 구조화 출력**: 모델의 최종 답변이 Schema에 부합하는 JSON 하나인 경우입니다. 예를 들어 티켓 분류, 정보 추출, 감성 점수 매기기가 있습니다. 백엔드가 바로 역직렬화해서 소비합니다.
2. **도구 인자 구조화 출력**: 모델이 도구 이름과 arguments를 출력하며, arguments는 도구 파라미터 Schema에 부합해야 합니다. 도구를 실행하고 외부 시스템을 조작하는 것은 업무 측의 책임입니다.

뒤에서 다룰 Function Calling은 두 번째 유형에 속합니다.

## Function Calling은 실제로 무엇을 호출할까?

Function Calling이라는 이름은 입문자를 오해하게 만들기 쉽습니다. 많은 사람이 "모델이 함수를 호출한다"고 생각해서, 마치 모델이 여러분의 Java 메서드를 실제로 실행하는 것처럼 여깁니다.

모델은 사용자 질문과 도구 설명을 바탕으로 구조화된 호출 의도를 생성합니다. 도구를 실행하는 것은 여러분의 업무 서비스, Agent Runtime, MCP Host 또는 벤더가 호스팅하는 환경입니다.

### 모델이 생성하는 것은 호출 의도다

전형적인 도구 호출 흐름은 다음과 같습니다.

![Function Calling 전체 호출 흐름: 모델은 호출 의도만 생성하고, 실제로 도구를 실행하는 것은 업무 측이다](../../images/oss/github/javaguide/ai/llm/structured-output-function-calling-function-calling-pipeline.png)

서버는 먼저 `query_order`의 이름, 용도, 파라미터 Schema를 등록합니다. 사용자가 "주문 1029384756이 어디까지 왔는지 조회해 주세요"라고 물으면 모델은 이를 바탕으로 `{"orderId": "1029384756"}`를 생성할 수 있습니다. 여기까지 만들어진 것은 여전히 호출 의도일 뿐이며, 주문 시스템에는 아직 접근하지 않았습니다.

업무 측은 파라미터를 받은 뒤 타입, 필수 항목, 사용자 권한, 주문 소유 관계를 검사합니다. 쓰기 작업이 관련되면 멱등성 키도 처리해야 합니다. 검증을 통과한 뒤에야 주문 시스템, 데이터베이스 또는 HTTP API를 호출합니다. 실행 결과를 모델에게 다시 채워 주면 모델이 이를 바탕으로 최종 답변을 구성합니다.

결과를 다시 채울 때는 해당 호출의 식별자도 함께 전달해야 합니다. Anthropic은 `tool_result`로 결과를 전달하며 `tool_use_id`가 원래 호출과 일치해야 합니다. Gemini 3는 `functionCall`마다 고유한 `id`를 생성하며, 결과를 채울 때도 이를 되돌려 보내야 합니다. 여러 주문을 병렬로 조회할 때 이 식별자는 각 결과가 어느 호출에 속하는지 정하는 데 쓰이며, 반환 순서만으로 짝을 맞춰서는 안 됩니다.

### 왜 도구 호출 의도가 필요할까?

주문 API에는 확정된 파라미터가 필요하지만, 사용자는 보통 API 필드에 맞춰 요구 사항을 말하지 않습니다.

사용자는 이렇게 말합니다.

```text
어제 산 커피머신이 아직 발송이 안 됐는데, 조회 좀 해 주세요.
```

백엔드 API가 필요로 하는 것은 다음과 같습니다.

```json
{
  "userId": "U10086",
  "orderId": "O202605070001",
  "includeLogistics": true
}
```

모델이 이 문장에서 조회 의도를 파악해 파라미터를 채워 넣어야 비로소 서버가 API 계약에 따라 항목별로 검증할 기회를 얻습니다. 하지만 모델은 매핑만 담당할 뿐, 권한을 대신 우회해 주거나, 데이터베이스를 조회하거나, 재고를 차감하거나, 문자 메시지를 보내 주지는 않습니다.

도구 호출은 의도와 파라미터의 매핑만 완료합니다. 권한, 리소스 소유 관계, 업무 상태, 부수 효과는 여전히 실행 계층이 판단합니다.

## Function Calling, MCP Tool, HTTP API, Agent Skill은 어떤 관계일까?

이 개념들 사이에 Skill → MCP → Function Calling → HTTP API 같은 고정된 계층 구조는 없습니다. 각각 다른 문제를 해결하며, 실제 시스템에서는 필요에 따라 조합할 수 있습니다.

| 기능 | 위치 | 해결하는 문제 | 실행 주체 | 대표적인 경계 |
| ------------------------------- | ---------------------------- | ---------------------------------- | -------------------------- | -------------------- |
| JSON Mode | 출력 형식 스위치 | 모델이 유효한 JSON을 출력하게 함 | 모델 측 생성 | 필드와 업무 의미는 보장하지 않음 |
| JSON Schema | 구조 기술 명세 | 필드, 타입, enum, 필수 등의 계약 정의 | 자체는 생성에 참여하지 않고 구조만 기술 | 생성과 외부 호출은 담당하지 않음 |
| Structured Outputs | 모델 API의 구조화 생성 기능 | Schema를 생성에 연결해 출력이 구조에 맞게 함 | 모델 측 생성 + 서버 검증 | 외부 시스템 호출은 담당하지 않음 |
| Function Calling / Tool Calling | 모델에서 도구로 가는 호출 의도 생성 메커니즘 | 자연어를 도구 이름과 파라미터로 변환 | 보통 업무 측 또는 벤더가 실행 | API 자체와는 다름 |
| MCP | 도구와 컨텍스트 연동 프로토콜 | 도구 탐색, 호출, 리소스 접근의 표준화 | MCP Client / Server가 협력 | 모델의 추론 능력을 대체하지 않음 |
| 일반 HTTP API | 업무 서비스 인터페이스 | 확정적인 업무 읽기와 쓰기 | 백엔드 서비스 | 자연어를 이해하지 못함 |
| Agent Skill | 재사용 가능한 작업 설명과 실행 SOP | 복잡한 작업의 절차 오케스트레이션과 컨텍스트 주입 | Agent가 설명에 따라 실행 | 도구 호출을 반드시 포함하지는 않음 |

### Function Calling은 HTTP API에 어떻게 매핑될까?

일반 HTTP API는 백엔드 시스템의 확정적인 인터페이스입니다. 예를 들면 다음과 같습니다.

```http
GET /api/orders/O202605070001
```

Function Calling은 모델이 출력하는 호출 의도입니다. 예를 들면 다음과 같습니다.

```json
{
  "name": "query_order",
  "arguments": {
    "orderId": "O202605070001",
    "includeLogistics": true
  }
}
```

둘 사이에는 보통 매핑을 담당하는 도구 실행 계층이 필요합니다.

```text
모델의 도구 호출 query_order → 서버가 파라미터 검증 → GET /api/orders/{orderId} 호출
```

따라서 Function Calling은 HTTP API를 감쌀 수 있지만, HTTP API 자체가 Function Calling인 것은 아닙니다.

### MCP Tool은 어느 계층의 표준화를 해결할까?

Function Calling은 모델 벤더 측의 도구 호출 메커니즘이며, 벤더마다 요청과 응답 형식이 다를 수 있습니다.

MCP Tool은 MCP 프로토콜 안의 도구 기능입니다. MCP 공식 명세에 따르면 MCP는 Server가 언어 모델이 호출할 수 있는 도구를 노출하도록 허용하며, 도구에는 이름과 해당 Schema를 설명하는 메타데이터가 포함됩니다. MCP 클라이언트와 서버 사이의 메시지는 JSON-RPC 2.0을 따릅니다.

Function Calling은 모델이 "어떤 도구를 호출할지, 파라미터는 무엇인지"를 표현하게 하는 역할을 하고, MCP는 Client와 Server 사이의 도구 탐색, 호출, 결과 반환을 담당합니다.

MCP를 지원하는 Agent Runtime은 먼저 MCP를 통해 도구를 탐색한 다음, 이 도구 정의를 특정 모델 벤더의 Function Calling 형식으로 변환해 모델에 전달할 수 있습니다. 모델이 도구를 선택하면 Runtime이 그 호출을 MCP의 `tools/call` 요청으로 변환합니다.

이는 흔한 연동 방식일 뿐 MCP 프로토콜의 전제 조건은 아닙니다. MCP Client는 규칙 엔진, 사용자 인터페이스 또는 다른 프로그램이 직접 `tools/call`을 발행할 수도 있고, MCP Server 구현은 HTTP API, 데이터베이스, 로컬 파일, 프로세스에 접근할 수 있으며 그 아래에서 다시 Function Calling을 거칠 필요는 없습니다.

### Agent Skill은 왜 Function Calling의 문법적 설탕이 아닐까?

Skill은 작업에 필요한 컨텍스트, 실행 단계, 처리 규칙을 기록한 것으로, 재사용 가능한 "작업 설명서"로 이해할 수 있습니다.

예를 들어 "운영 장애 회고 Skill"에는 다음과 같은 내용이 적혀 있을 수 있습니다.

1. 먼저 장애 타임라인을 읽는다.
2. 그다음 모니터링 스크린샷을 조회한다.
3. 그다음 배포 기록을 가져온다.
4. 마지막으로 "현상, 영향, 근본 원인, 개선 항목" 순서로 출력한다.

장애 타임라인과 배포 기록이 이미 컨텍스트에 있다면 이 Skill은 텍스트 분석을 직접 안내할 수 있고, 자료를 추가로 확보해야 할 때에만 실행 과정에서 MCP 또는 Function Calling 도구를 호출합니다. 절차 요구 사항과 도구 호출 형식은 각자 다른 일을 담당합니다.

흔한 구현 방식 중 하나는 Skill이 Agent의 절차를 제약하고, Runtime이 MCP 도구 정의를 벤더의 Tool Calling 형식으로 변환하며, 도구 실행기가 파라미터를 HTTP API에 매핑하는 것입니다. MCP Server가 데이터베이스나 로컬 파일에 직접 접근하게 하고, Client가 모델을 거치지 않고 `tools/call`을 발행하게 할 수도 있습니다. 컴포넌트 사이의 조합은 런타임에 따라 달라지며, 반드시 거쳐야 하는 고정된 경로는 없습니다.

## 언제 Structured Outputs를 쓰고, 언제 도구를 도입해야 할까?

같은 티켓 시스템에서 사용자 피드백을 분류하는 일과 사용자 대신 주문 진행 상황을 조회하는 일은 각각 어떻게 선택해야 할까요?

- **티켓 분류**에 필요한 정보는 이미 사용자 피드백 안에 있으므로, Structured Outputs로 분류 결과를 제약하면 됩니다.
- **주문 진행 상황 조회**는 주문 서비스에 접근해야 합니다. 주문 번호가 이미 정해져 있다면 프로그램이 직접 조회하면 됩니다. 사용자의 질문을 보고 조회할지 여부를 모델이 판단해야 할 때 Function Calling을 고려합니다.

| 항목 | JSON Mode | JSON Schema | Structured Outputs | Function Calling / Tool Calling | MCP |
| ---------------- | --------------------- | ------------------------ | ------------------------- | ---------------------------------- | ------------------------------------------------------------ |
| 위치한 계층 | 모델 출력 형식 계층 | 구조 기술 명세 계층 | 모델 구조화 생성 계층 | 모델 도구 의도 계층 | 애플리케이션 프로토콜 계층 |
| 모델에 입력되는 내용 | "JSON을 출력하라"는 모드 스위치 | 생성에 직접 참여하지 않음 | Schema 또는 응답 형식 정의 | 도구 이름, 도구 설명, 파라미터 Schema | 보통 Host가 변환해서 모델에 전달하며, 프로토콜 자체는 Client와 Server 사이에서 통신 |
| 모델 출력 | JSON 텍스트 | — | Schema에 부합하는 구조화된 객체 | 도구 이름 + 파라미터, 또는 최종 답변 | 모델 출력은 직접 규정하지 않고 MCP 메시지를 규정 |
| 외부 시스템 호출 여부 | 아니오 | 아니오 | 아니오 | 호출 의도를 생성하고 실행은 외부에서 수행 | 예, MCP Client가 MCP Server를 호출 |
| 모델 간 표준화 여부 | 벤더마다 구현이 다름 | 명세는 범용이며 모델 간 재사용 가능 | Schema 지원 부분 집합이 벤더마다 다름 | 벤더마다 형식이 다름 | 도구와 컨텍스트 연동의 표준화를 목표로 함 |
| 적합한 시나리오 | 단순한 구조화 텍스트 | 데이터 계약과 검증 규칙 정의 | 데이터 추출, 분류, 파라미터 생성 | 주문 조회, 메일 발송, 재고 조회 등 도구 작업 | 다수의 도구, 다수의 클라이언트, 팀이 공유하는 도구 생태계 |
| 주요 리스크 | 유효한 JSON이지만 필드가 틀림 | 기술만 하고 실행하지 않아 과대평가되기 쉬움 | Schema가 너무 복잡하거나 지원이 일관되지 않음 | 도구 오호출, 파라미터 권한 초과 | Server 권한, 보안 경계, 프로토콜 호환성 |

여러 IDE나 Agent가 같은 도구들을 재사용해야 할 때는 MCP를 통해 이런 도구를 제공할 수 있습니다. 티켓을 처리하는 절차와 주의 사항도 Skill로 정리해 두고 필요할 때 불러오게 할 수 있습니다.

## 구조화 출력은 엔지니어링에서 어떻게 적용할까?

Schema가 정해졌다면 소비 측과 필드의 의미, 버전 호환, 실패 복구, 서비스 저하(Fallback) 경로를 약속하고 실패 로그도 기록해야 합니다.

### 1. Schema 설계: 필드 하나는 한 가지만 표현한다

나쁜 설계:

```json
{
  "result": "결제 문제, 높은 우선순위, 수동 처리 필요"
}
```

좋은 설계:

```json
{
  "category": "PAYMENT",
  "priority": "HIGH",
  "needManualReview": true,
  "reason": "사용자는 결제를 마쳤으나 주문 상태가 동기화되지 않음"
}
```

필드가 원자적일수록 백엔드가 검증, 통계, 라우팅, 카나리 배포를 하기 쉽습니다.

### 2. 필드 설명에는 "언제 쓰는지"와 "언제 쓰지 않는지"를 적는다

도구 오호출의 상당수는 근본 원인이 모델의 추론 능력이 아니라 필드 설명이 너무 모호하다는 데 있습니다.

예를 들어 다음과 같습니다.

```json
{
  "category": {
    "type": "string",
    "description": "티켓 분류"
  }
}
```

이것은 거의 쓸모가 없습니다. 더 나은 작성법은 다음과 같습니다.

```json
{
  "category": {
    "type": "string",
    "enum": ["PAYMENT", "LOGISTICS", "AFTER_SALE", "ACCOUNT", "NEED_MORE_INFO"],
    "description": "티켓 분류. 결제는 성공했으나 주문 상태가 비정상이면 PAYMENT, 배송, 수령 확인, 물류 추적 이상이면 LOGISTICS, 반품, 교환, 수리, 환불 진행 상황이면 AFTER_SALE, 로그인, 실명 인증, 계정 보안이면 ACCOUNT, 핵심 정보가 없어 판단할 수 없으면 NEED_MORE_INFO를 선택한다."
  }
}
```

도구 설명에는 적용 조건, 제외 조건, 선택 가능한 값을 분명히 적어야 하며, 분량이 길고 짧은지는 오히려 부차적인 문제입니다.

### 3. enum이 자유 텍스트보다 우선이다

분류, 상태, 동작 유형, 위험 등급은 `enum`을 쓸 수 있다면 자유 텍스트를 쓰지 마세요.

자유 텍스트의 문제는 통제할 수 없다는 점입니다.

```json
{
  "priority": "urgent"
}
```

백엔드는 `urgent`를 `HIGH`로 볼까요, 아니면 잘못된 값으로 볼까요? 서버에서 퍼지 매핑을 한다면 모델의 불확실성을 업무 규칙 안으로 퍼뜨리는 셈입니다.

### 4. 필수 필드는 신중하게 정하되, 게으르게 정해서는 안 된다

OpenAI Structured Outputs의 strict 모드를 예로 들면, 흔한 제약으로 `additionalProperties: false`, 선언된 모든 속성이 `required`에 포함되어야 한다는 것, 객체는 `type`을 명시적으로 선언해야 한다는 것, JSON Schema 키워드의 일부만 받아들인다는 것이 있습니다. `pattern`, `format`, `minLength`, `oneOf` 같은 키워드는 모델 버전과 벤더에 따라 지원 정도가 다르므로, 적용 전에 대상 모델의 supported schemas 문서를 확인해야 합니다. 정말로 먼저 확정해야 할 것은 필드가 없을 때의 업무 의미입니다. 업무상 알 수 없음을 허용한다면, 모델이 값을 지어내서 Schema를 채우게 해서는 안 됩니다.

흔한 방법은 두 가지입니다.

- `null`로 알 수 없음을 명확하게 표현합니다. 예: `"refundId": null`.
- 상태 필드로 정보 부족을 표현합니다. 예: `"status": "NEED_MORE_INFO"`.

필수 필드가 없으면 검증에 실패합니다. 선택 필드는 생략할 수 있습니다. 업무상 "전달하지 않음"과 "전달했지만 값을 알 수 없음"을 구분해야 한다면, Schema에서 `null`을 명시적으로 허용하거나 상태를 나타내는 필드를 추가하면 됩니다.

### 5. 버전 호환: Schema에도 버전 번호가 필요하다

여러 서비스가 같은 구조화 출력을 소비하기 시작하면 필드 변경이 하위 서비스에 직접 영향을 주므로, 인터페이스처럼 버전을 관리해야 합니다.

Schema에 버전 필드를 추가하는 것을 권장합니다.

```json
{
  "schemaVersion": "ticket_classification_v1",
  "category": "PAYMENT",
  "priority": "HIGH",
  "confidence": 0.91,
  "reason": "사용자는 결제를 마쳤으나 주문 상태가 동기화되지 않음"
}
```

**위의 JSON을 그대로 기존 인터페이스에 보내면 어떻게 될까요?** 앞에서 정의한 Schema에는 `additionalProperties: false`가 설정되어 있고 `schemaVersion`은 선언되어 있지 않으므로, 검증이 실패합니다. 새 버전에서 새 필드가 선택 사항이라 하더라도 기존 인터페이스가 이를 받아 준다는 보장은 없습니다.

먼저 소비 측이 새 Schema와 기존 Schema를 모두 지원하게 한 뒤, 생산 측이 새 형식을 보내게 할 수 있습니다. enum 값을 추가할 때도 기존 코드가 이를 인식할 수 있는지 확인해야 합니다. 전환 기간에는 호출마다 사용한 Prompt, Schema, 파싱 코드의 버전을 기록해 두면 문제를 추적하기 쉽습니다.

### 6. 검증 실패 시 재시도: 모델이 구체적인 오류를 수정하게 한다

검증기가 구체적인 필드 오류를 이미 지적했다면, 오류를 원래 결과와 함께 모델에 피드백하는 편이 원래 질문을 다시 제출하는 것보다 수정 범위를 한정하기 쉽습니다. "구조만 고친다"는 것이 업무 값을 추측해서 채우는 것으로 변질되어서는 안 됩니다. 타입 변환과 enum 매핑에는 원본 입력의 근거가 있어야 하고, 올바른 값을 확정할 수 없다면 유효한 값 아무거나 골라서 수정에 성공했다고 간주해서는 안 됩니다. 수정된 결과도 다시 검증해야 합니다.

예를 들어 서버가 다음을 발견했다고 합시다.

```text
$.priority: must be one of LOW, MEDIUM, HIGH
$.confidence: must be number
```

다음 라운드에서 모델에게 이렇게 전달할 수 있습니다.

```text
이전 출력이 JSON Schema 검증을 통과하지 못했습니다. 설명을 덧붙이지 말고 수정된 JSON만 반환하세요.

검증 오류:
1. priority는 LOW, MEDIUM, HIGH 중 하나여야 합니다.
2. confidence는 number여야 합니다.

원본 출력:
{...}
```

이런 수정은 최대 1~2회 재시도로 제한할 수 있으며, 매 라운드마다 이번 검증에서 얻은 오류를 사용합니다. 상한에 도달해도 통과하지 못하면 다음 절의 시나리오에 따라 서비스 저하(Fallback)로 들어갑니다. 실패 샘플은 뒤에서 설명할 화이트리스트와 마스킹 규칙에 따라 기록하여, 반복되는 필드 오류를 분석하고 Schema를 조정할지 Prompt를 조정할지 판단하는 데 씁니다.

```mermaid
flowchart TB
    %% ========== 색상 선언 ==========
    classDef input fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef process fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef check fill:#F39C12,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef success fill:#4CA497,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef retry fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef degrade fill:#C44545,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef measure fill:#607D8B,color:#FFFFFF,stroke:none,rx:10,ry:10

    %% ========== 노드 ==========
    Start([모델 출력]):::input
    Validate[Schema 검증]:::process
    Check{검증<br/>통과?}:::check
    Business[업무 로직 실행]:::success
    Extract["구체적인 오류 추출<br/>$.field: message"]:::measure
    RetryCheck{재시도<br/>횟수 < 2?}:::check
    RetryPrompt["오류를 포함해 모델이 수정하게 함"]:::retry
    Degrade([서비스 저하 처리<br/>수동 / 규칙 / 되묻기]):::degrade

    Start --> Validate --> Check
    Check -->|통과| Business
    Check -.->|실패| Extract

    Extract --> RetryCheck
    RetryCheck -->|예| RetryPrompt
    RetryPrompt -.->|다음 라운드| Validate
    RetryCheck -->|아니오| Degrade

    %% ========== 스타일 ==========
    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
    linkStyle 3 stroke:#C44545,stroke-width:2px,stroke-dasharray:5 5
    linkStyle 5 stroke:#9B59B6,stroke-width:2px,stroke-dasharray:5 5
```

### 7. 서비스 저하(Fallback) 전략: JSON 하나가 메인 플로우를 무너뜨리게 하지 마라

구조화된 결과를 얻지 못했을 때 메인 업무를 어떻게 이어 갈지는 연동 전에 정해 두어야 합니다. 티켓 분류, 주문 조회, 리스크 점수 산정, 도구 호출의 장애에 같은 복구 방식을 공유할 수는 없습니다.

| 시나리오 | 서비스 저하 전략 |
| ---------------- | ------------------------------------ |
| 티켓 분류 실패 | 수동 처리 큐로 보내고 `AI_PARSE_FAILED`로 표시 |
| 주문 조회 파라미터 누락 | 사용자에게 주문 번호를 보충해 달라고 되물음 |
| 리스크 점수 산정 실패 | 규칙 엔진으로 보조 점수 산정 |
| 도구 호출 타임아웃 | "시스템이 혼잡합니다"를 반환하고, 모델이 계속 추측하게 하지 않음 |
| 비핵심 필드 누락 | 기본값을 사용하되 경고를 기록 |

```mermaid
flowchart TB
    %% ========== 색상 선언 ==========
    classDef scenario fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef strategy fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef warning fill:#F39C12,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef note fill:#607D8B,color:#FFFFFF,stroke:none,rx:10,ry:10

    %% ========== 핵심 원칙 ==========
    Core[“핵심 원칙: 서비스 저하는 가능하지만, 모델이 사실을 지어내는 것은 금지”]:::warning

    %% ========== 시나리오-전략 매트릭스 ==========
    subgraph matrix[“서비스 저하 전략 매트릭스”]
        direction TB
        S1[티켓 분류 실패]:::scenario --> A1[“수동 처리 큐로 이동<br/>AI_PARSE_FAILED로 표시”]:::strategy
        S2[주문 조회 파라미터 누락]:::scenario --> A2[“사용자에게 주문 번호 보충 요청”]:::strategy
        S3[리스크 점수 산정 실패]:::scenario --> A3[“규칙 엔진으로 보조 점수 산정”]:::strategy
        S4[도구 호출 타임아웃]:::scenario --> A4[“「시스템 혼잡」 반환<br/>모델이 결과를 추측하지 않게 함”]:::strategy
        S5[비핵심 필드 누락]:::scenario --> A5[“기본값 사용<br/>경고 기록”]:::strategy
    end

    Core --> matrix

    %% ========== 스타일 ==========
    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
    style matrix fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px,rx:10,ry:10
```

## 도구 호출의 보안은 어떻게 보장할까?

모델이 환불 도구 이름과 파라미터를 반환했다고 해서 주문이 환불된 것은 아닙니다. 실행기가 이 호출을 수락해야 비로소 업무 상태가 바뀌기 시작합니다.

주문 조회는 보통 권한 제약이 걸린 데이터 한 건을 읽기만 합니다. 반면 환불, 데이터 삭제, 문자 발송, SQL 실행은 시스템 상태를 바꾸므로 더 엄격한 실행 조건을 적용해야 합니다.

이 절은 도구 파라미터와 실행 제약에 초점을 맞춥니다. 간접 Prompt Injection, MCP 인가, 민감 데이터, 네트워크 아웃바운드, 코드 격리, 보안 평가를 하나로 엮어 보고 싶다면 [LLM/Agent 보안 실전](../system-design/llm-security.md)을 이어서 보세요.

### 1. 파라미터 검증: Schema 검증은 첫 번째 계층일 뿐이다

Schema는 타입과 구조를 검사할 수 있지만 업무 권한은 검사하지 못합니다.

예를 들어 다음과 같습니다.

```json
{
  "orderId": "O202605070001"
}
```

문자열 타입이 검증을 통과하더라도 주문 소유 관계, 환불 상태, 상담원 권한은 여전히 검증되지 않았습니다. 이런 정보는 ID 시스템과 주문 시스템에서 오므로 서버가 계속해서 조회하고 판단해야 합니다.

서버는 최소한 세 계층의 검증을 해야 합니다.

- **구조 검증**: 타입, 필수 여부, enum, 길이, 형식.
- **업무 검증**: 주문 소유 관계, 상태 전이, 재고, 금액 범위.
- **권한 검증**: 사용자 신원, 역할, 테넌트, 데이터 범위.

### 2. 권한 제어: 도구는 아무나 호출할 수 있는 것이 아니다

일반 사용자가 자신의 주문을 조회할 수 있다고 해서 상담원 환불 도구나 관리자 삭제 도구까지 호출할 수 있는 것은 아닙니다. 도구의 노출 범위와 실행 검증은 리스크에 따라 계층화할 수 있습니다.

| 리스크 등급 | 도구 유형 | 제어 전략 |
| -------- | ---------------------------- | ------------------------------ |
| 낮은 리스크 | 날씨 조회, 공개 문서 읽기 | 기본적인 Rate Limiting과 로그 |
| 중간 리스크 | 주문 조회, 사용자 프로필 조회 | 신원 검증, 데이터 범위 검증 |
| 높은 리스크 | 환불, 쿠폰 발급, 주소 변경, 문자 발송 | 권한 검증, 2차 확인, 감사 |
| 매우 높은 리스크 | 데이터 삭제, SQL 실행, 일괄 작업 | 기본적으로 금지하고, 수동 승인이나 전용 백오피스로 처리 |

![도구 호출 보안 리스크 계층화: 리스크 등급에 따라 서로 다른 제어 전략을 적용한다](../../images/oss/github/javaguide/ai/llm/structured-output-function-calling-tool-call-security.png)

### 3. 민감한 작업은 2차 확인

모델은 환불을 제안할 수는 있지만, 업무에서 명확히 허용하지 않는 한 사용자를 대신해 직접 환불해서는 안 됩니다.

예를 들어 환불 프로세스는 계획과 실행을 분리할 수 있습니다.

1. `prepare_refund`: 환불 계획을 생성하고 금액, 사유, 영향을 반환합니다.
2. `confirm_refund`: 사용자나 상담원이 확인한 후 실행합니다.

`prepare_refund`의 결과는 금액, 사유, 영향을 확인하는 데 쓰입니다. 사용자 확인 또는 업무 규칙에 의한 인가 조건을 충족해야만 실행기가 `confirm_refund`로 넘어갑니다.

### 4. 멱등성: 재시도가 중복 결제 차감으로 이어지게 하지 마라

도구 호출 파이프라인에는 재시도가 있습니다. 모델 재시도, 네트워크 재시도, 큐 재시도, 업무 서비스 재시도 등입니다.

예를 들어 환불 도구는 모델이 제공한 키를 받는 대신, 신뢰할 수 있는 실행 계층이 업무 요청 ID, 동작, 리소스를 기반으로 `idempotencyKey`를 생성할 수 있습니다. 데이터베이스는 유니크 제약으로 최종 방어선을 두고, 외부 결제 또는 환불 API에는 같은 멱등성 번호를 담아 보냅니다. 같은 요청이 다시 도착하면 기존 결과를 반환하고 중복 실행하지 않습니다.

멱등성을 보장할 수 없는 도구는 자동 재시도를 제한해야 합니다. 타임아웃이 발생하면 원래 작업이 이미 실행되었는지 먼저 확인한 뒤 후속 동작을 결정합니다.

### 5. 감사 로그: 모델의 의도와 실행 결과를 기록한다

감사 로그는 모델이 어떤 동작을 제안했는지, 서버가 무엇을 허용했는지, 업무 시스템이 실제로 무엇을 실행했는지에 답해야 하지만, 이것이 전체 평문 Payload를 저장한다는 뜻은 아닙니다.

먼저 필드 화이트리스트를 정의합니다. 도구 이름, 검증 결론, 결과 코드, 소요 시간, 모델 버전, Schema 버전, traceId는 보통 그대로 기록할 수 있습니다. 주문 번호, userId 같은 식별자는 문제 추적 필요에 따라 마스킹, 해시, 토큰화를 적용하고, 비밀번호, 토큰, 결제 데이터, 개인 키, 원본 문서 본문은 일반 로그에 들어가는 것을 금지합니다. 민감한 원문을 반드시 보관해야 한다면 별도의 통제된 감사 저장소에 기록하고, 접근 승인, 암호화, 보존 기간, 삭제 절차를 설정해야 합니다.

로그 내용 자체도 신뢰할 수 없는 입력입니다. 표시하거나 내보낼 때는 로그 인젝션을 방지하고, `traceId`로 사용자 요청을 역조회할 수 있는 사람을 제한해야 합니다. [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)를 참고하세요.

### 6. 타임아웃과 재시도: 도구가 실패하면 단락시켜라

주문 조회가 타임아웃되면 모델은 주문 상태를 얻지 못한 것입니다. 도구는 명확한 오류 코드를 반환해야 하고, 모델은 이를 바탕으로 현재 조회를 완료할 수 없다고 설명해야 하며, 추측으로 물류나 결제 상태를 채워서는 안 됩니다.

조회형 도구는 비교적 짧은 타임아웃을 설정할 수 있습니다. 쓰기 작업의 타임아웃은 "이미 실행되었는가"라는 문제까지 얽혀 있으므로, 멱등성 보호가 있을 때에만 신중하게 재시도할 수 있습니다. 외부 의존성의 실패도 오류 코드로 전달해야 하며, 겉보기에 성공한 것처럼 보이는 빈 객체를 반환해서는 안 됩니다.

## Java 백엔드 예제: 주문 조회를 검증 가능한 도구로 만들기

주문 조회를 예로 들겠습니다. 사용자가 자연어로 주문 상태를 묻고, 모델이 Function Calling으로 `query_order` 도구 호출을 생성하며, Java 서버가 파라미터를 검증한 뒤 주문 서비스로 분배합니다.

### 도구 파라미터 JSON Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "schemaVersion": {
      "type": "string",
      "const": "query_order_v1",
      "description": "도구 파라미터 버전. 현재는 query_order_v1로 고정."
    },
    "orderId": {
      "type": "string",
      "pattern": "^O[0-9]{12,20}$",
      "description": "주문 번호. 대문자 O로 시작하고 뒤에 12~20자리 숫자가 온다."
    },
    "includeLogistics": {
      "type": "boolean",
      "description": "물류 정보를 반환해야 하는지 여부. 사용자가 발송, 배송, 수령, 택배를 물으면 true."
    }
  },
  "required": ["schemaVersion", "orderId", "includeLogistics"],
  "additionalProperties": false
}
```

여기서 각 필드는 분명한 용도가 있습니다. `schemaVersion`은 현재 버전 번호(예: `query_order_v1`)로 고정해야 이후 업그레이드 때 호환 범위를 판단할 수 있습니다. `orderId`는 `pattern`으로 형식을 제한하고, `includeLogistics`는 불리언 값을 써서 `"yes"`, `"필요"` 같은 자유 텍스트를 배제합니다.

이 도구는 읽기 전용이므로 파라미터 Schema는 멱등성 키를 받지 않습니다. 환불, 재고 차감 같은 쓰기 작업은 서버 또는 Agent Runtime이 권한 검증을 마친 뒤 멱등성 키를 생성하고, Redis `SET NX`, 조건부 쓰기 또는 데이터베이스 유니크 인덱스로 중복을 제거합니다. `additionalProperties: false`도 선언되지 않은 필드를 실행 계층 밖에서 막아 줍니다.

### Java 서버 검증과 분배

아래 예제는 JDK 21, Jackson 2, [`com.networknt:json-schema-validator:2.0.0`](https://github.com/networknt/json-schema-validator/releases/tag/2.0.0)을 사용합니다. 주문 조회, 권한, 감사는 인터페이스로 주입합니다. 여기서는 `handleQueryOrder()` 메서드를 중점적으로 보면서, 어떤 요청이 주문 서비스를 호출하기 전에 차단되는지 생각해 보세요.

```java
package cn.javaguide.ai.tool;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.networknt.schema.Schema;
import com.networknt.schema.SchemaRegistry;
import com.networknt.schema.SpecificationVersion;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

public class ToolCallDispatcher {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper()
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
            .enable(DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY);

    private static final String QUERY_ORDER_SCHEMA = """
            {
              "$schema": "https://json-schema.org/draft/2020-12/schema",
              "type": "object",
              "properties": {
                "schemaVersion": {
                  "type": "string",
                  "const": "query_order_v1"
                },
                "orderId": {
                  "type": "string",
                  "pattern": "^O[0-9]{12,20}$"
                },
                "includeLogistics": {
                  "type": "boolean"
                }
              },
              "required": ["schemaVersion", "orderId", "includeLogistics"],
              "additionalProperties": false
            }
            """;

    private final Schema queryOrderSchema;
    private final OrderService orderService;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final AuditSanitizer auditSanitizer;

    public ToolCallDispatcher(
            OrderService orderService,
            PermissionService permissionService,
            AuditLogService auditLogService,
            AuditSanitizer auditSanitizer
    ) {
        SchemaRegistry registry = SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12);
        this.queryOrderSchema = registry.getSchema(QUERY_ORDER_SCHEMA);
        this.orderService = orderService;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.auditSanitizer = auditSanitizer;
    }

    public ToolResult dispatch(ToolCall toolCall, UserContext userContext) {
        Instant startedAt = Instant.now();

        try {
            ToolResult result = switch (toolCall.name()) {
                case "query_order" -> handleQueryOrder(toolCall.argumentsJson(), userContext);
                default -> ToolResult.failed("UNSUPPORTED_TOOL", "지원하지 않는 도구입니다.");
            };

            auditLogService.record(new AuditEvent(
                    auditSanitizer.pseudonymizeUserId(userContext.userId()),
                    toolCall.name(),
                    auditSanitizer.sanitize(toolCall.name(), toolCall.argumentsJson()),
                    result.code(),
                    result.success(),
                    startedAt
            ));
            return result;
        } catch (Exception ex) {
            auditLogService.record(new AuditEvent(
                    auditSanitizer.pseudonymizeUserId(userContext.userId()),
                    toolCall.name(),
                    auditSanitizer.sanitize(toolCall.name(), toolCall.argumentsJson()),
                    ex.getClass().getSimpleName(),
                    false,
                    startedAt
            ));
            return ToolResult.failed("TOOL_EXECUTION_FAILED", "도구 실행에 실패했습니다. 잠시 후 다시 시도해 주세요.");
        }
    }

    private ToolResult handleQueryOrder(String argumentsJson, UserContext userContext) throws Exception {
        if (argumentsJson == null || argumentsJson.isBlank()) {
            return ToolResult.failed("INVALID_ARGUMENTS", "도구 파라미터가 없습니다.");
        }
        JsonNode arguments;
        try {
            arguments = OBJECT_MAPPER.readTree(argumentsJson);
        } catch (JsonProcessingException ex) {
            return ToolResult.failed("INVALID_ARGUMENTS", "도구 파라미터가 올바른 JSON 객체가 아닙니다.");
        }
        if (arguments == null || !arguments.isObject() || !queryOrderSchema.validate(arguments).isEmpty()) {
            return ToolResult.failed("INVALID_ARGUMENTS", "파라미터 버전, 주문 번호, 물류 조회 옵션을 확인해 주세요.");
        }

        QueryOrderArgs args = OBJECT_MAPPER.treeToValue(arguments, QueryOrderArgs.class);

        if (!permissionService.canReadOrder(userContext, args.orderId())) {
            return ToolResult.failed("FORBIDDEN", "현재 사용자는 해당 주문을 조회할 권한이 없습니다.");
        }

        OrderView order = orderService.queryOrder(userContext, args.orderId(), args.includeLogistics());
        if (order == null) {
            return ToolResult.failed("ORDER_NOT_FOUND", "해당 주문을 찾을 수 없습니다.");
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("orderId", order.orderId());
        payload.put("status", order.status());
        payload.put("amount", order.amount());
        if (order.paidAt() != null) {
            payload.put("paidAt", order.paidAt());
        }
        if (order.logistics() != null) {
            payload.put("logistics", order.logistics());
        }
        return ToolResult.success(payload);
    }

    // 실행 결과를 원래의 callId와 연결해, 병렬 호출 시 결과가 뒤바뀌어 반환되는 일을 막습니다.
    public record ToolCall(String callId, String name, String argumentsJson) {
    }

    public record QueryOrderArgs(
            String schemaVersion,
            String orderId,
            boolean includeLogistics
    ) {
    }

    public record UserContext(String userId, String tenantId) {
    }

    public record OrderView(
            String orderId,
            String status,
            BigDecimal amount,
            String paidAt,
            Object logistics
    ) {
    }

    public record ToolResult(boolean success, String code, Object data, String message) {
        public static ToolResult success(Object data) {
            return new ToolResult(true, "OK", data, "");
        }

        public static ToolResult failed(String code, String message) {
            return new ToolResult(false, code, null, message);
        }
    }

    public interface OrderService {
        OrderView queryOrder(UserContext user, String orderId, boolean includeLogistics);
    }

    public interface PermissionService {
        boolean canReadOrder(UserContext user, String orderId);
    }

    public interface AuditLogService {
        void record(AuditEvent event);
    }

    public interface AuditSanitizer {
        String sanitize(String toolName, String argumentsJson);

        String pseudonymizeUserId(String userId);
    }

    public record AuditEvent(
            String actorRef,
            String toolName,
            String sanitizedArgumentsJson,
            String resultCode,
            boolean success,
            Instant startedAt
    ) {}
}
```

`query_order`가 아래와 같은 파라미터를 받았다고 가정해 보겠습니다.

```json
{
  "schemaVersion": "query_order_v1",
  "orderId": "O202605070001",
  "includeLogistics": true
}
```

매번 조건 하나만 바꿔서 `dispatch()`가 무엇을 반환하는지 살펴보겠습니다.

| 테스트 조건                                | 결과 코드           | 주문 조회 인터페이스 호출 여부 |
| ------------------------------------------ | ------------------- | ------------------------------ |
| 주문이 존재하고 현재 사용자에게 조회 권한이 있음 | `OK`                | 예                             |
| `true`를 문자열 `"true"`로 변경            | `INVALID_ARGUMENTS` | 아니요                         |
| 주문 번호 맨 앞의 대문자 `O`를 제거        | `INVALID_ARGUMENTS` | 아니요                         |
| 해당 주문에 접근 권한이 없는 다른 테넌트의 사용자로 변경 | `FORBIDDEN`         | 아니요                         |
| 권한 검증은 통과했지만 조회 시점에 주문을 찾을 수 없음 | `ORDER_NOT_FOUND`   | 예                             |
| 도구 이름을 등록되지 않은 `cancel_order`로 변경 | `UNSUPPORTED_TOOL`  | 아니요                         |

주의할 점은 `UserContext`가 서버가 인증한 뒤의 로그인 정보에서 온다는 것입니다. 권한 서비스는 테넌트와 사용자의 접근 범위를 함께 검사해야 하고, 주문 서비스도 조회할 때 해당 조건을 함께 걸어야 합니다. 주문 번호만으로 조회한 뒤 그 결과를 모델에 넘겨 사용자가 볼 수 있는지 판단하게 하면, 이미 데이터가 모델에 유출된 것입니다.

## 출시 전에 어떤 엔지니어링 세부 사항을 점검해야 할까?

출시 전에는 결과 생성, 업무 실행, 실패 시 복구로 이어지는 흐름을 따라 점검해야 하며, Schema 통과 여부만 검증하는 데 그쳐서는 안 됩니다.

### Schema 계층

- 필드 하나가 하나의 업무 의미만 담고 있는가?
- "정보 부족", "조치 불필요" 같은 상태에 명확한 enum이 있는가?
- `required`, `additionalProperties`, 필드 설명이 입력 경계를 분명히 적고 있는가?
- 여러 소비자가 공유할 때 `schemaVersion`으로 버전을 구분하는가?

### 모델 호출 계층

- 벤더 네이티브 Structured Outputs 또는 strict 도구 호출 기능을 사용하는가?
- JSON이 잘리지 않도록 출력 길이를 제어하는가?
- 구조화 출력 작업에서 지나치게 높은 샘플링 무작위성을 쓰지 않도록 했는가?
- 검증 실패에 대비한 재시도 Prompt를 설계했는가?

### 서버 실행 계층

- Schema 검증을 하는가?
- 업무 검증과 권한 검증을 하는가?
- 쓰기 작업이 멱등한가?
- 고위험 작업에 2차 확인이 있는가?
- 도구 타임아웃 후 단락시키는가?
- 감사 로그와 traceId가 있는가?

### 서비스 저하(Fallback) 계층

- 파싱 실패 시 수동 처리 큐나 규칙 기반 보조 처리로 넘어가는가?
- 도구가 실패했을 때 모델이 결과를 지어내지 못하게 막았는가?
- 실패율, 오류 유형, 자주 발생하는 잘못된 enum을 집계하는가?
- 실패 샘플을 바탕으로 Schema와 Prompt의 개선점을 역추적할 수 있는가?

## 흔한 오해

### 오해 1: Temperature를 0으로 설정하면 반드시 안정적이다

낮은 Temperature는 OpenAI, Claude 계열에서 흔히 쓰는 방법이지만 Schema를 대체할 수는 없습니다. 컨텍스트가 지나치게 길거나, 지시가 충돌하거나, 출력이 잘리거나, 도구 설명이 모호하면 구조화 출력은 여전히 실패합니다. 또한 모델마다 Temperature에 대한 권장값이 다르다는 점도 유의해야 합니다. 예를 들어 Gemini 3 시리즈는 공식적으로 기본값인 `temperature=1.0`을 유지하길 권장하며, 낮추면 오히려 루프나 추론 성능 저하가 생길 수 있습니다. 여러 벤더를 함께 쓸 때는 대상 모델의 문서에 맞게 조정하세요.

### 오해 2: Structured Outputs를 쓰면 검증은 필요 없다

그렇지 않습니다. 벤더의 기능이 낮추는 것은 생성 단계의 오류 확률일 뿐, 서버가 경계 검사를 포기해도 된다는 뜻이 아닙니다. 여전히 잘못된 파라미터, 권한 초과 접근, 재전송 공격(Replay), 업무 상태 충돌을 방어해야 합니다.

### 오해 3: Schema는 복잡할수록 좋다

복잡한 Schema는 모델의 이해 비용과 벤더 호환 비용을 늘립니다. 먼저 업무가 실제로 의존하는 필드, enum, 필수 항목, 추가 필드 제한을 고정하고, 복잡한 조합 키워드는 대상 벤더가 지원한다고 확인된 뒤에 추가하는 편이 좋습니다.

### 오해 4: 도구가 많을수록 Agent가 강해진다

도구가 많을수록 모델의 선택 공간이 커지고 오호출 확률도 올라갑니다. 도구 설계는 작고 명확해야 하며, 크고 모든 것을 갖춘 도구가 Agent를 가장 쉽게 헷갈리게 합니다.

### 오해 5: Function Calling으로 업무 권한을 우회할 수 있다

Prompt에 "권한 밖의 조회를 하지 마라"고 적어 두었더라도, 서버는 여전히 현재 사용자와 주문의 소유 관계를 검사해야 합니다. 모델이 생성한 파라미터가 타입 검증을 통과했다고 해서 이 단계를 건너뛸 수는 없습니다.

## 면접 질문

### 1. "JSON으로 반환해 주세요"라고만 쓰면 왜 믿을 수 없나요

"JSON으로 반환해 주세요"는 `priority`의 enum도, `confidence`의 타입도 규정하지 않으며, 응답에 설명 문구가 덧붙는 것도 막지 못합니다. 필드 누락, 타입 오류, 컨텍스트 속 형식 요구 사항이 무시되는 경우에는 백엔드가 여전히 실패합니다. 연동할 때는 JSON Schema와 네이티브 Structured Outputs로 구조를 제약하고, 서버에서 다시 검증해야 합니다. 실패하면 원인에 따라 제한적으로 재시도하거나 서비스 저하(Fallback)로 처리합니다.

### 2. JSON Mode와 Structured Outputs는 어떻게 다른가요

JSON Mode가 해결하는 것은 응답을 JSON으로 파싱할 수 있는지 여부이며, `priority` 값이 업무 enum에 속하는지는 여전히 판단할 수 없습니다. Structured Outputs는 생성 시점에 Schema를 적용하여 필드, 타입, enum, 필수 항목이 벤더가 지원하는 범위 안에 최대한 들어오도록 합니다. 응답이 서버에 들어온 뒤에도 권한과 업무 상태는 별도로 검증해야 합니다.

### 3. JSON Schema는 LLM 애플리케이션에서 어떤 문제를 해결하나요

"출력이 어떤 모습이어야 하는가"를 검증 가능한 데이터 계약으로 바꿔 줍니다. 자주 쓰는 기능으로 `properties`, `required`, `enum`, `additionalProperties`, `pattern`, `minimum`, `maximum` 등이 있습니다. 모델에 구조적 제약을 줄 수 있을 뿐 아니라 서버가 최종 방어선으로 검증하는 데도 쓸 수 있습니다.

### 4. Function Calling의 전체 흐름은 어떻게 되나요

서버가 먼저 도구 정의를 등록하고, 모델이 사용자 요청에 따라 도구 이름과 파라미터를 생성하며, 업무 측이 파라미터를 검증한 뒤 실제 도구를 실행하고, 도구 결과를 모델에게 다시 채워 주면 모델이 그 결과를 바탕으로 최종 답변을 생성합니다. 모델은 함수를 직접 실행하지 않으며, 실행 권한은 업무 측 또는 벤더가 호스팅하는 도구 측에 있습니다.

### 5. Function Calling과 MCP는 어떻게 다른가요

Function Calling은 모델 측의 도구 호출 의도 생성 메커니즘으로, "자연어가 어떻게 도구 이름과 파라미터가 되는가"에 초점을 둡니다. MCP는 애플리케이션 계층 프로토콜로, "도구가 어떻게 표준화된 방식으로 탐색, 기술, 호출되고 결과를 반환하는가"에 초점을 둡니다. MCP는 도구 생태계를 담을 수 있고, Function Calling은 모델이 MCP 도구를 선택할 때의 기반 기능 중 하나로 쓰일 수 있습니다.

### 6. MCP Tool과 일반 HTTP API는 어떤 관계인가요

HTTP API는 업무 서비스 인터페이스로 보통 프로그램 호출을 대상으로 합니다. MCP Tool은 AI Host에 노출되는 표준화된 도구 기능이며, 내부에서 다시 HTTP API, 데이터베이스, 로컬 스크립트를 호출할 수 있습니다. MCP는 연동의 표준화를 해결하고, HTTP API는 구체적인 업무 기능을 해결합니다.

### 7. Agent Skill과 Function Calling은 같은 것인가요

둘은 담당하는 일이 다릅니다. Skill은 재사용 가능한 작업 설명과 실행 SOP를 저장하여 컨텍스트 주입, 단계 제약, 절차 오케스트레이션에 쓰이고, Function Calling은 도구 이름과 파라미터를 생성합니다. 하나의 Skill이 Agent가 여러 Function Calling 도구나 MCP 도구를 호출하도록 안내할 수도 있고, 도구를 전혀 호출하지 않을 수도 있습니다.

### 8. 구조화 출력이 실패하면 어떻게 처리하나요

먼저 서버 검증기로 구체적인 오류를 얻은 다음, 그 오류를 모델에게 피드백하여 제한적으로 재시도합니다. 재시도에도 실패하면 서비스 저하로 넘어갑니다. 수동 처리 큐, 규칙 엔진 기반 보조 처리, 사용자에게 정보 보충 요청, 또는 명확한 실패 반환 등입니다. 사실 근거가 없는 상태에서 모델이 계속 답을 지어내게 해서는 안 됩니다.

### 9. 도구 호출에는 왜 반드시 보안 거버넌스가 필요한가요

모델이 내놓은 도구 파라미터는 신뢰할 수 없는 입력입니다. `orderId`의 형식이 검증을 통과하더라도 현재 사용자가 그것을 읽을 권한이 있다는 증거는 되지 못합니다. 모든 도구에서 파라미터 검증과 권한 검증을 해야 하며, 부수 효과가 생기는 호출에는 2차 확인과 멱등성 제어를 추가합니다. 로그 필드, 타임아웃, 재시도 전략도 리스크 등급에 따라 조정해야 합니다.

## 참고

- [OpenAI Structured Outputs 공식 문서](https://platform.openai.com/docs/guides/structured-outputs)
- [OpenAI Function Calling 공식 문서](https://platform.openai.com/docs/guides/function-calling)
- [Anthropic Structured Outputs 공식 문서](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Anthropic Tool Use 공식 문서](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- [Gemini Structured Outputs 공식 문서](https://ai.google.dev/gemini-api/docs/structured-output)
- [Gemini Function Calling 공식 문서](https://ai.google.dev/gemini-api/docs/function-calling)
- [MCP Basic Protocol 공식 명세](https://modelcontextprotocol.io/specification/2025-11-25/basic)
- [MCP Tools 공식 명세](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- [JSON Schema Object 레퍼런스](https://json-schema.org/understanding-json-schema/reference/object)
- [JSON Schema Enum 레퍼런스](https://json-schema.org/understanding-json-schema/reference/enum)
