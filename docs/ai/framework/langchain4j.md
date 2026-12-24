---
title: "LangChain4j 핵심 개념과 동작 원리"
description: LangChain4j와 LangChain의 관계를 소개하고, AI Services의 동적 프록시 메커니즘을 바탕으로 Java 인터페이스가 어떻게 모델 요청을 생성하고 구조화된 출력을 파싱하는지, 그리고 세션 메모리, RAG, 도구 호출, 예외 처리가 어떻게 함께 동작하는지 설명합니다.
category: AI 애플리케이션 개발
tag:
  - LangChain4j
  - Java AI
  - AI Services
head:
  - - meta
    - name: keywords
      content: LangChain4j,AI Services,AiServices,ChatModel,Java 동적 프록시,구조화된 출력,ChatMemory,MemoryId,RAG,Tool Calling,Spring AI
---

**LangChain4j는 LangChain에서 공식 제공하는 Java 버전인가요?**

[LangChain4j](https://docs.langchain4j.dev/intro/)와 [LangChain](./langchain.md)은 각각 독립적으로 유지보수되는 오픈소스 프로젝트입니다. 두 프로젝트 모두 대규모 모델 호출, 세션 메모리 관리, 문서 검색, 도구 실행 등의 기능을 제공합니다. LangChain4j는 Java 개발자를 위해 설계되어, 많은 기능을 인터페이스와 어노테이션으로 선언할 수 있습니다.

예를 들어 LangChain4j의 **AI Services**로 대규모 모델과 대화하려면, 먼저 다음과 같은 인터페이스를 정의하면 됩니다.

```java
interface Assistant {
    String chat(String message);
}
```

MyBatis를 써 보셨다면 이런 방식이 익숙할 것입니다. Mapper 인터페이스의 메서드에 SQL을 설정해 두면 그 메서드를 호출해 데이터베이스를 조회할 수 있습니다. `Assistant` 인터페이스에 대규모 모델을 설정해 두면 `chat` 메서드를 호출해 모델과 대화할 수 있습니다. 두 경우 모두 인터페이스의 구현 클래스를 직접 작성할 필요가 없습니다.

## ChatModel과 AI Services는 어떻게 다른가요?

모델에 문장 하나만 보내고 싶다면 [ChatModel](https://docs.langchain4j.dev/tutorials/chat-and-language-models/)을 바로 쓰면 충분합니다. `model`은 이미 설정된 `ChatModel`이고, `message`는 사용자의 질문이라고 가정하겠습니다.

```java
String reply = model.chat(message);
```

`chat(String)`은 편리하지만, 모델이 왜 생성을 멈췄는지, 이번에 토큰을 얼마나 썼는지 알고 싶다면 반환된 문자열만으로는 부족합니다.

`chat(ChatRequest)` 오버로드 메서드를 사용하면 메시지 목록, 사용 가능한 도구, 기대하는 출력 형식 등을 하나의 요청으로 묶을 수 있습니다. 받아온 `ChatResponse`에는 모델이 반환한 `AiMessage`가 들어 있고, 응답 메타데이터에서 모델 제공사가 알려 주는 토큰 사용량, 종료 이유 등의 정보도 읽을 수 있습니다.

`model.chat(message)`가 있는데 왜 굳이 `Assistant` 인터페이스를 정의해야 할까요?

파라미터와 반환값이 모두 `String`이라면 확실히 얼마나 수고를 덜 수 있는지 잘 보이지 않습니다. 하지만 호출자가 텍스트를 넘기고 열거형 값이나 Java 객체 리스트를 받고 싶다면 어떨까요? 그러면 모델에게 어떤 형식으로 답할지 알려 주고, 모델의 답변을 해당 Java 타입으로 변환해야 합니다.

이런 작업은 [AI Services](https://docs.langchain4j.dev/tutorials/ai-services/)에 맡길 수 있습니다. **AI Services도 내부적으로는 ChatModel을 호출합니다.** Java 메서드의 선언과 전달된 인자를 바탕으로 요청을 조립하고, 모델의 응답을 메서드에 선언된 반환값으로 변환해 줍니다.

![ChatModel을 직접 호출하면 애플리케이션이 요청을 직접 조립할 수 있고, AI Services는 Java 메서드 호출을 모델 요청으로 변환한 뒤 응답을 메서드의 반환값으로 파싱합니다](../../images/oss/github/javaguide/ai/framework/chat-model-ai-services.webp)

왼쪽의 `chat(ChatRequest)`는 `ChatResponse`를 호출자가 직접 처리하도록 넘깁니다. 오른쪽에서는 호출자가 받는 값이 곧바로 열거형 값이나 객체 리스트일 수 있습니다.

## 구현 클래스를 작성하지 않았는데, 인터페이스의 메서드는 누가 실행하나요?

LangChain4j는 `Assistant` 인터페이스를 구현한 프록시 객체를 생성합니다. `assistant.chat(message)`를 호출하면 프록시가 이 메서드 호출을 모델 요청으로 변환합니다.

```java
Assistant assistant = AiServices.builder(Assistant.class)
    .chatModel(model)
    .build();

String reply = assistant.chat(message);
```

이 `assistant`는 MyBatis의 Mapper와 마찬가지로 [동적 프록시](../../java/basis/proxy.md#31-jdk-동적-프록시-메커니즘)를 사용합니다. LangChain4j 1.25.0의 기본 구현을 예로 들면, [DefaultAiServices](https://github.com/langchain4j/langchain4j/blob/1.25.0/langchain4j/src/main/java/dev/langchain4j/service/DefaultAiServices.java#L227-L258)에서 익숙한 `Proxy.newProxyInstance`를 볼 수 있습니다.

`build()`가 반환하는 것이 바로 이 프록시 객체입니다. `assistant.chat(message)`를 호출하면 프록시의 `InvocationHandler`가 이번 호출에 해당하는 `Method`와 실제 인자 배열 `args`를 받게 됩니다.

- `Method`를 통해 메서드와 파라미터에 붙은 어노테이션을 얻어, 프롬프트의 어느 위치에 데이터를 채워야 하는지 알 수 있습니다.
- `args`를 통해 사용자가 전달한 메시지를 얻을 수 있습니다.
- `Method.getGenericReturnType()`을 통해 반환 타입을 얻을 수 있습니다. 메서드가 `List<String>`을 반환하더라도 리스트의 요소 타입까지 읽을 수 있습니다.

보시다시피 **아직 대규모 모델을 호출하기도 전에 프록시는 최종적으로 호출자에게 어떤 타입을 돌려줘야 하는지 이미 알고 있습니다**. 그러니 요청을 준비할 때 이 정보를 활용할 수 있는 것은 당연합니다.

## Java 메서드의 파라미터는 어떻게 메시지가 되나요?

`Assistant.chat`에는 문자열 파라미터가 하나뿐이므로, 그대로 사용자 메시지로 쓰면 됩니다. 티켓을 분류할 때는 매번 모델에게 어떤 규칙으로 분류할지 알려 줘야 합니다. 이 고정된 지시문은 인터페이스에 써 두고, 호출할 때는 사용자의 메시지만 넘기면 됩니다.

```java
interface TicketRouter {

    @SystemMessage("사용자의 주요 요구 사항을 판단하세요.")
    @UserMessage("사용자 문의: {{text}}")
    String classify(@V("text") String text);
}
```

`@SystemMessage`는 모델이 따라야 할 요구 사항을 제시합니다. `@UserMessage`는 사용자 메시지의 템플릿을 정의합니다. 파라미터의 `@V("text")`는 이 파라미터를 템플릿의 `{{text}}`와 대응시킵니다.

`Assistant`를 만들 때와 마찬가지로 `TicketRouter.class`와 `model`을 `AiServices`에 넘기면 프록시 객체 `router`를 얻을 수 있습니다. `router.classify("영수증 상호가 잘못됐는데, 다시 발행할 수 있나요?")`를 호출하면 프록시가 변수를 치환한 뒤 모델은 다음 두 메시지를 받습니다.

| 메시지 유형   | 메시지 내용                              |
| ------------- | ---------------------------------------- |
| SystemMessage | 사용자의 주요 요구 사항을 판단하세요.     |
| UserMessage   | 사용자 문의: 영수증 상호가 잘못됐는데, 다시 발행할 수 있나요?  |

메서드 파라미터를 그대로 사용자 메시지로 쓰는 경우에는 "사용자 문의"라는 글자를 따로 붙일 필요가 없으며, `@UserMessage`를 파라미터에 붙일 수도 있습니다.

헷갈리기 쉬운 부분이 있습니다. Java 코드에서 `@`가 붙은 `@UserMessage`는 `dev.langchain4j.service` 패키지의 어노테이션입니다. 최종적으로 요청에 들어가는 `UserMessage`는 `dev.langchain4j.data.message` 패키지의 메시지 객체입니다. 전자는 프록시에게 후자를 어떻게 조립할지 알려 주는 역할을 합니다.

메서드에 세션 ID도 있다면, 이것도 프롬프트에 채워 넣어야 할까요? 이 파라미터는 프레임워크가 대화 기록을 찾는 데 쓰는 것이므로, 뒤에서 소개할 `@MemoryId`로 따로 표시하면 됩니다.

## 반환 타입을 바꿨는데 모델 요청도 함께 바뀌는 이유는 무엇인가요?

**프록시는 요청을 보내기 전에 메서드의 반환 타입을 읽을 수 있으므로, 모델에게 어떤 형식으로 답해야 하는지 알려 줄 수 있습니다.** 예를 들어 `classify`는 문자열을 반환합니다. 모델이 어떤 때는 "영수증"이라고 답하고, 어떤 때는 "영수증 문제"라고 답하고, 한 번은 "영수증 담당 동료에게 넘기는 것을 권장합니다"라고 답했다고 해 보겠습니다. 사람은 누구에게 넘겨야 하는지 바로 알지만, `switch`를 작성하는 개발자는 난감합니다.

분류가 고정되어 있으니 아예 열거형을 정의하고, `TicketRouter`의 `classify` 반환 타입을 `String`에서 `Category`로 바꿔 보겠습니다.

```java
enum Category {
    AFTER_SALES, INVOICE, OTHER
}
```

이렇게 하면 호출자는 열거형 값을 받게 됩니다.

```java
TicketRouter router = AiServices.builder(TicketRouter.class)
    .chatModel(model)
    .build();

Category category = router.classify("영수증 상호가 잘못됐는데, 다시 발행할 수 있나요?");
```

메서드의 어노테이션도, 전달한 사용자 메시지도 바뀌지 않았습니다. 대규모 모델은 Java 인터페이스를 볼 수 없는데, 반환 타입만 바꿨다고 해서 이 세 가지 분류 중에서만 골라야 한다는 것을 어떻게 알 수 있을까요?

프록시는 `Method`를 받는 시점에 반환 타입 `Category`를 읽을 수 있습니다. 요청을 보내기 전에 모델에게 선택 가능한 분류가 무엇인지 알려 줄 수 있고, 응답이 돌아오면 이 타입으로 결과를 열거형 값으로 변환해야 합니다.

![프록시는 어노테이션과 실제 인자로 메시지를 구성하고, Category로 응답 형식을 지정하며, 모델이 반환한 텍스트를 열거형 값으로 파싱합니다](./images/langchain4j/ai-services-proxy.svg)

모의 `ChatModel`로 프록시가 구성한 `ChatRequest`를 받아서, 수정 전후의 요청을 비교해 보겠습니다. 아래는 모두 동기 방식, 비스트리밍 호출을 기준으로 합니다.

### 모델은 어떤 분류를 고를 수 있는지 어떻게 알까요?

먼저 모의 모델이 JSON Schema를 지원한다고 선언하지 않은 상태로 두겠습니다.

반환 타입이 `String`일 때는 위의 두 메시지를 받습니다. `Category`로 바꾸면 시스템 메시지는 그대로이지만 사용자 메시지 끝에 형식 요구 사항이 추가됩니다. 이 문구를 한국어로 옮기면 대략 다음과 같습니다.

```text
사용자 문의: 영수증 상호가 잘못됐는데, 다시 발행할 수 있나요?

반드시 아래 열거형 값 중에서 하나를 골라 답하세요.
AFTER_SALES
INVOICE
OTHER
```

이 요구 사항은 [EnumOutputParser](https://github.com/langchain4j/langchain4j/blob/1.25.0/langchain4j/src/main/java/dev/langchain4j/service/output/EnumOutputParser.java#L28-L78)가 열거형 타입을 바탕으로 생성한 것입니다. 나중에 비즈니스에서 물류 문제를 따로 분리해야 해서 `SHIPPING`을 추가하면 이 후보 목록도 함께 바뀝니다.

그런데 모델이 열거형 이름만 보고 "택배 때문에 이어폰이 부서졌어요, 새것으로 교환해 주세요"가 어디에 해당하는지 구분할 수 있을까요? 물류와 A/S 모두 조금씩 걸쳐 있습니다. 쇼핑몰이 사용자가 해결하고 싶은 문제를 기준으로 분류한다면, 교환 요청은 A/S로 가야 합니다. 이런 분류 규칙은 모델에게 따로 알려 줘야 합니다.

### JSON Schema를 지원하는 모델도 이 프롬프트를 추가해야 하나요?

꼭 그렇지는 않습니다. 모델의 JSON Schema 기능을 켠 뒤, 똑같이 `Category`를 반환하는 메서드를 호출했다고 가정해 보겠습니다. 이번에 `UserMessage`를 확인해 보면 앞에서 본 열거형 값들이 사라져 있습니다.

이번에는 형식 요구 사항이 `ChatRequest`의 `responseFormat`에 들어갑니다. 이 예에서 LangChain4j는 JSON 객체 Schema를 생성했고, 그 안에 필수 필드 `value`가 있으며 선택 가능한 값은 위의 세 열거형 상수입니다. 이 요구 사항을 만족하는 응답 예시는 다음과 같습니다.

```json
{ "value": "INVOICE" }
```

LangChain4j는 모델이 선언한 기능과 메서드의 반환 타입을 바탕으로 [요청을 어떻게 구성할지 결정](https://github.com/langchain4j/langchain4j/blob/1.25.0/langchain4j/src/main/java/dev/langchain4j/service/DefaultAiServices.java#L430-L448)합니다. 모델이 이 기능을 지원하고 활성화되어 있으며, 프레임워크가 반환 타입에 맞는 Schema를 생성할 수 있다면 형식 요구 사항을 요청 파라미터에 따로 넣을 수 있습니다. 그렇지 않으면 위의 열거형처럼 프롬프트를 통해 모델에게 답변 방식을 알려 줄 수 있습니다.

![JSON 문법, 필드 타입, 생성 시 제약이 각각 어떤 역할을 하는지](../../images/oss/github/javaguide/ai/llm/structured-output-function-calling-three-layer-constraint.webp)

유효한 JSON을 반환하는 것과 반드시 `value`가 포함된 객체를 반환하는 것 사이에는 아직 간극이 있습니다. 자세한 내용은 [《구조화된 출력과 Function Calling》](../llm-basis/structured-output-function-calling.md#생성-단계의-세-계층-제약-비교)을 참고하세요.

### 모델이 "영수증"이라고 답하면 INVOICE로 변환되나요?

변환되지 않습니다. 기본 파서는 `invoice`를 `INVOICE`로 인식할 수 있지만, "영수증"을 열거형 상수 이름으로 자동 번역해 주지는 않습니다.

모의 모델이 몇 가지 서로 다른 내용을 반환하도록 해서 같은 `classify` 메서드가 어떤 결과를 얻는지 살펴보겠습니다. 앞의 몇 행은 텍스트 방식이고, 마지막 행은 위의 JSON Schema 방식입니다.

| 모델이 반환한 내용    | 파싱 결과   |
| --------------------- | ----------- |
| `INVOICE`             | `INVOICE`   |
| `invoice`             | `INVOICE`   |
| 영수증            | 파싱 실패   |
| INVOICE로 보내야 함   | 파싱 실패   |
| `OTHER`               | `OTHER`     |
| `{"value":"INVOICE"}` | `INVOICE`   |

LangChain4j의 열거형 파서는 열거형 상수 이름으로 매칭하며, 비교할 때 대소문자를 무시합니다. 그래서 소문자 `invoice`도 여기서는 통과합니다. 직접 `Category.valueOf("invoice")`로 변환하면 Java는 `IllegalArgumentException`을 던집니다.

**그렇다면 "영수증"은 왜 `OTHER`로조차 매칭되지 않았을까요?**

`OTHER`도 모델이 명시적으로 골라야 하는 하나의 분류이기 때문입니다. 파서가 일치하는 상수를 찾지 못하면 `OutputParsingException`을 던집니다. 호출자가 이 예외를 일괄적으로 `OTHER`로 처리해 버리면, 나중에 "기타" 분류의 티켓이 갑자기 늘어났을 때 사용자가 새로운 질문을 많이 한 것인지, 모델이 답변 형식을 바꾼 것인지 구분하기 어려워집니다.

**그렇다면 모델이 유효한 열거형 값을 반환하기만 하면 티켓이 제대로 분류된 걸까요?** 예를 들어 사용자가 "이어폰 왼쪽에서 소리가 안 나요, 교환되나요? 그리고 영수증의 상호도 잘못 적혔는데 어떻게 고치나요?"라고 말한 경우입니다.

모델이 `AFTER_SALES`를 반환하면 파싱은 통과하고, 교환도 실제로 A/S 소관입니다. 하지만 `Category classify(String text)`는 분류를 하나만 반환할 수 있으므로 영수증 문제는 누락됩니다. 두 가지 일을 모두 처리해야 한다면 인터페이스가 여러 분류를 반환하도록 하는 것과, [여러 요구 사항을 받은 뒤 후속 작업을 어떻게 배치할지](./spring-ai-alibaba.md#여러-agent는-어떻게-협업할까요)도 고려해야 합니다.

## AI Services는 앞선 대화를 어떻게 기억하나요?

사용자가 주문 A의 영수증을 어떻게 고치는지 묻고 나서 이어서 "그럼 다른 주문은요?"라고 묻는다고 해 보겠습니다.

앞에서 A만 언급했다면, 전체 채팅 기록을 모델에게 보내더라도 "다른 주문"이 어느 주문인지 모델은 알 수 없습니다. 사용자가 앞서 "주문이 A와 B 두 건 있어요"라고 말했어야 이 기록이 도움이 됩니다.

### 세션마다 AI Service를 만들어야 하나요?

그렇지 않습니다. 고객 서비스용으로 다음과 같은 인터페이스를 정의했다고 가정해 보겠습니다.

```java
interface Support {

    String reply(
        @MemoryId String id,
        @UserMessage String text
    );
}
```

앞의 `@V`와 달리, `@MemoryId`로 표시한 파라미터는 이번 대화의 메모리를 찾는 데 사용할 수 있습니다. `chatMemoryProvider`를 설정하면, 어떤 ID를 처음 만났을 때 프레임워크가 이를 통해 `ChatMemory`를 만들 수 있습니다. 이후 같은 ID로 메서드를 호출하면 해당 메모리를 다시 가져옵니다.

```java
Support support = AiServices.builder(Support.class)
    .chatModel(model)
    .chatMemoryProvider(id ->
        MessageWindowChatMemory.withMaxMessages(12))
    .build();
```

같은 사용자가 동시에 두 개의 고객 서비스 창을 열어서, 왼쪽에서는 주문 A의 영수증을 묻고 오른쪽에서는 주문 B의 교환을 묻고 있다고 가정해 보겠습니다. 여기서 사용자 ID를 그대로 `id`로 쓰시겠습니까?

그렇게 하면 두 창이 하나의 메모리를 공유하게 됩니다. 오른쪽에서 교환을 막 물은 뒤 왼쪽에서 "그럼 어떤 서류를 제출해야 하나요?"라고 이어서 물으면, 모델이 이어폰 고장 사진을 올리라고 안내할 가능성이 충분히 있습니다. 두 창이 각자 독립적으로 대화하게 하려면 매 세션마다 독립적인 ID를 부여하고, 서버 측에서 이 세션이 누구의 것인지 검증하면 됩니다.

![같은 사용자의 두 창에서 사용자 ID를 쓰면 메모리를 공유하고, 각각 세션 ID를 쓰면 영수증 기록과 교환 기록이 따로 유지됩니다](./images/langchain4j/chat-memory-identity.svg)

주의할 만한 세부 사항이 두 가지 더 있습니다.

- `chatMemory(...)`에 메모리 인스턴스를 직접 전달하면 공유 메모리 하나를 쓰는 것입니다. `chatMemoryProvider`를 설정했는데 메서드에서 `@MemoryId`로 ID를 지정하지 않으면 기본적으로 `"default"`가 사용됩니다. 같은 메서드의 서로 다른 호출이 여전히 메모리를 공유할 수 있습니다.
- 세션마다 ID를 부여하면 메모리 격리 문제는 해결됩니다. 하지만 같은 세션에서 사용자의 이전 메시지가 아직 처리되지 않았는데 또 메시지를 보내는 경우, AI Services는 [두 호출을 자동으로 순서대로 줄 세우지 않습니다](https://github.com/langchain4j/langchain4j/blob/1.25.0/langchain4j/src/main/java/dev/langchain4j/service/AiServices.java#L87-L110). 뒤의 메시지가 앞선 답변에 의존한다면 애플리케이션이 세션별로 직렬 처리할 수 있습니다.

### 최대 12개 메시지를 유지하면 6번의 문답을 기억할 수 있나요?

시스템 메시지는 일단 계산하지 않겠습니다. 사용자가 한 번 묻고 모델이 바로 한 번 답한다면 한 번의 문답이 메시지 두 개를 차지하므로, 12개면 딱 6번의 문답을 담을 수 있습니다. 그런데 답변하기 전에 매번 주문을 조회해야 한다면 어떻게 될까요?

![시스템 메시지를 제외하면 일반 문답은 한 번에 메시지 2개를 차지하고, 한 번 문답마다 주문을 조회하면 도구 요청과 결과까지 기록해야 하므로 12개 메시지로는 이런 문답을 3번만 담을 수 있습니다](../../images/oss/projects/shared/message-window-tool-rounds.webp)

사용자가 채팅 창에서 보는 것은 여전히 한 번 묻고 한 번 답하는 모습입니다. 세션 메모리를 열어 보면 질문과 답변 사이에 메시지가 두 개 더 있습니다. 하나는 모델이 보낸 주문 조회 요청이고, 다른 하나는 도구가 반환한 조회 결과입니다. 이렇게 되면 한 번의 문답이 메시지 4개를 차지하므로 **12개로는 3번만 담을 수 있습니다**. 창에 시스템 메시지가 있다면 그것도 자리를 차지합니다.

[MessageWindowChatMemory](https://docs.langchain4j.dev/tutorials/chat-memory/)는 메시지 개수로 윈도우를 관리하며, 제한을 넘으면 오래된 메시지를 제거해야 합니다. 어떤 모델 메시지가 윈도우 제한 때문에 제거되었다면, 그와 짝을 이루는 도구 결과도 함께 처리해야 합니다. 그렇지 않으면 모델은 도구가 "발행 완료"를 반환했다는 것만 보고, 당시 어떤 주문을 조회했는지조차 알 수 없게 됩니다.

메시지 하나에는 "네"라는 한마디만 있을 수도, 영수증 설명이 여러 페이지 있을 수도 있습니다. 이런 내용이 차지하는 토큰 양이 더 신경 쓰인다면 `TokenWindowChatMemory`를 사용해 토큰 추정기와 함께 윈도우를 관리할 수 있습니다. 사용자가 페이지에서 몇 달 전 대화까지 넘겨 보게 하려면 [채팅 기록](../agent/agent-memory.md)을 별도로 보관해야 합니다.

## RAG와 도구 호출은 어떻게 함께 동작하나요?

다시 주문 A의 영수증 이야기로 돌아가 보겠습니다. 전자 영수증과 종이 영수증은 정정 절차가 다르므로, 고객 서비스는 지식베이스에서 정정 규정을 찾고, 영수증 서비스에서 A가 어떤 종류로 발행되었는지 조회해야 합니다. 이 두 가지 정보를 각각 언제 모델에게 전달하는지 살펴보겠습니다.

### 검색된 문서는 어디에 저장될까?

기본 콘텐츠 주입 방식을 쓰면 검색된 문서 조각이 사용자 메시지에 추가됩니다. AI Service에 `ContentRetriever`를 설정하면 질문에 맞는 관련 자료를 검색할 수 있습니다. 대화 기록을 바탕으로 질문을 재작성하거나, 여러 지식베이스에서 검색하거나, 결과를 재정렬해야 한다면 [RetrievalAugmentor](https://docs.langchain4j.dev/tutorials/rag/)를 추가로 설정하면 됩니다.

전자 영수증과 종이 영수증에 대한 정정 규정이 검색되었다고 가정해 보겠습니다. 모델을 처음 호출할 때 모델은 사용자의 질문과 이 두 단락의 규정을 함께 볼 수 있습니다.

**사용자가 다음에 "그럼 다른 주문은요?"라고 물으면, 지난번에 조회한 규정은 아직 남아 있을까요?**

세션 메모리도 함께 설정했다면, LangChain4j 1.25.0의 AI Services는 기본적으로 증강된 사용자 메시지를 메모리에 저장합니다. 이 메시지가 윈도우 안에 남아 있는 한, 다시 호출할 때 지난번에 검색된 자료가 함께 전달될 수 있습니다.

지난 턴에 조회한 영수증 정정 규정이 V1이었고, 이후 쇼핑몰이 규정을 V2로 갱신했다고 가정해 보겠습니다. 이번에는 분명히 V2가 검색되었는데, 모델은 왜 여전히 V1을 인용할까요?

![지식베이스가 V2로 갱신된 뒤에도 지난 턴의 사용자 메시지에 V1이 남아 있을 수 있어, 이번 모델 호출 시 두 버전이 함께 나타날 수 있다](../../images/oss/github/javaguide/ai/framework/retrieved-content-in-memory.webp)

첫 번째 질문 이후 그림의 파란색 V1은 두 벌이 됩니다. 지식베이스의 사본은 V2로 바뀌었지만, 세션 메모리의 사본은 그대로 남아 있습니다. 문제를 추적할 때는 지난 턴의 `UserMessage`를 열어 보고, 옛 규정이 히스토리 메시지와 함께 모델에 전달되었는지 확인해 보면 됩니다.

[`storeRetrievedContentInChatMemory`](https://github.com/langchain4j/langchain4j/blob/1.25.0/langchain4j/src/main/java/dev/langchain4j/service/AiServices.java#L1699-L1718)를 `false`로 설정하면, 현재 요청은 여전히 검색 결과를 사용할 수 있고 메모리에는 원래의 사용자 메시지가 기록됩니다. 이 스위치는 이후에 기록되는 메시지에만 영향을 줍니다. 이미 저장된 V1은 예전 사용자 메시지나 모델의 답변에 여전히 남아 있을 수 있습니다. Spring AI를 사용하는 분은 [검색과 세션 메모리의 실행 순서](./spring-ai.md#검색을-도구-루프-밖으로-옮겼는데-왜-옛-규정까지-함께-돌아올까요)를 비교해 보시기 바랍니다.

### 도구 실행이 끝나면 다시 검색해야 할까?

여기서 AI Services는 도구 호출 루프에 들어가기 전에 검색 증강을 한 번만 수행합니다. 도구 실행이 끝나면 프레임워크는 그 결과를 기존 메시지에 추가한 뒤 모델에 넘깁니다.

영수증을 조회하는 Java 메서드에 `@Tool`을 붙이고, 이 메서드가 들어 있는 객체를 AI Services에 등록하면 프레임워크가 도구의 이름, 용도, 파라미터 요구 사항을 모델에 전달합니다.

모델이 첫 번째 라운드에서 주문 A의 영수증 조회를 요청하고, 도구가 전자 영수증임을 확인한 뒤, 두 번째 라운드에서 모델이 바로 답변한다고 가정해 보겠습니다. 이 `reply` 호출을 단계별로 나누어 보겠습니다.

| 실행 단계          | 무슨 일이 일어나는가?                                |
| ------------------ | ---------------------------------------------------- |
| 검색 증강          | 두 종류 영수증의 정정 규정을 사용자 메시지에 보충한다  |
| 첫 번째 모델 호출  | 모델이 주문 A의 영수증 유형 조회를 요청한다            |
| 도구 실행          | 프로그램이 권한을 검증하고, A가 전자 영수증임을 조회한다 |
| 두 번째 모델 호출  | 모델이 전자 영수증의 정정 규정에 따라 사용자에게 답한다 |

이번에는 `support.reply`를 1번만 호출했고, **검색 증강은 1번 실행되었으며 모델은 2번 호출되었습니다**.

동기 호출의 순서를 보면 바로 이해됩니다. 프록시는 먼저 사용자 메시지에 [검색 증강](https://github.com/langchain4j/langchain4j/blob/1.25.0/langchain4j/src/main/java/dev/langchain4j/service/DefaultAiServices.java#L812-L863)을 수행한 다음 [도구 호출 루프](https://docs.langchain4j.dev/tutorials/tools/)로 진입합니다.

모델이 반환한 `AiMessage`에는 `ToolExecutionRequest`가 하나 들어 있어, 어떤 도구를 호출하고 어떤 주문을 조회할지 알려 줍니다. 프로그램이 결과를 조회하면 이를 `ToolExecutionResultMessage`로 감쌉니다. 이 두 메시지를 기존 메시지 목록 뒤에 추가하면 모델을 계속 호출할 수 있습니다. 첫 번째 라운드에서 검색된 자료는 그대로 남아 있습니다.

첫 번째 검색에서 종이 영수증 규정만 찾았고, 주문을 조회하고 나서야 사용자가 전자 영수증을 발행했음을 알았다면 어떻게 해야 할까요? 영수증 유형별 규정 조회도 도구로 만들어 모델이 이어서 조회하게 할 수 있습니다. 매번 영수증 유형에 맞는 규정을 반드시 조회해야 한다면, 프로그램이 먼저 영수증 유형을 조회한 다음 유형별로 검색하는 편이 간단합니다.

여기서 말하는 검색 증강 1회는 내부적으로 여러 지식베이스를 조회할 수도 있습니다. 소요 시간을 점검할 때는 `RetrievalAugmentor`의 실행 횟수와 검색 인터페이스가 받은 요청 수를 따로 집계해야 합니다.

[Spring AI에서 검색이 두 번 일어나는 예](./spring-ai.md#사용자는-한-번만-질문했는데-벡터-db는-왜-두-번-조회됩니까)도 살펴보겠습니다. 모델을 두 번 호출하고 도구를 한 번 실행하는 것은 같지만, 그쪽의 검색 Advisor는 기본적으로 도구 루프 안에 있어 모델을 호출할 때마다 거쳐야 합니다. 여기서는 검색 증강이 루프에 들어가기 전에 끝납니다.

## 인터페이스 호출에서 예외가 발생하면, 도구는 실행에 성공한 걸까?

**예외만 봐서는 판단할 수 없습니다.** 도구가 이미 실행을 마쳤는데 프록시가 마지막 모델 응답을 파싱하다 오류가 나더라도, 호출자는 똑같이 예외를 받습니다. 원인을 추적할 때는 먼저 도구의 실행 기록과 인터페이스의 반환값을 따로 나누어 봐야 합니다.

고객 응대가 `String`만 반환하면, 호출자는 답변은 볼 수 있어도 어떤 자료를 참고했고 어떤 주문을 조회했는지 알기 어렵습니다. 앞의 반환 타입을 `Result<String>`으로 바꾸면, 성공한 호출 한 번에서 더 많은 정보를 얻을 수 있습니다.

- `content()`는 최종 답변입니다.
- `sources()`로 이번 검색 증강이 반환한 자료를 확인할 수 있습니다.
- `toolExecutions()`로 도구 호출과 실행 결과를 확인할 수 있습니다.
- `tokenUsage()`로 모델이 반환한 Token 사용량 통계를 확인할 수 있습니다.

`sources()`에 전자 영수증과 종이 영수증의 규정이 모두 들어 있더라도, 모델이 조항을 잘못 적용할 수 있습니다. 답변에 근거가 있는지 판단하려면 결론과 원문을 항목별로 대조해야 합니다. 이 점은 [LlamaIndex의 `source_nodes`](./llamaindex.md#source_nodes를-받으면-답변에-근거가-있다는-것을-증명할-수-있을까요)와 매우 비슷합니다.

**분류 메서드를 `Result<Category>`를 반환하도록 바꿨는데 모델이 "영수증"이라고 답했다면, 먼저 Result를 받아 어디서 오류가 났는지 볼 수 있을까요?**

받을 수 없습니다. [반환값을 감싸는 코드](https://github.com/langchain4j/langchain4j/blob/1.25.0/langchain4j/src/main/java/dev/langchain4j/service/DefaultAiServices.java#L2045-L2058)를 보면, 프록시는 먼저 최종 응답을 `Category`로 파싱한 뒤 도구 기록 등의 정보와 함께 `Result`에 담습니다. 첫 단계에서 `OutputParsingException`이 던져지면 호출자는 이 반환 객체를 받지 못합니다.

`Result<Category>`를 반환하는 분류 인터페이스에 주문 조회 도구를 등록하고, 모의 모델로 간단히 검증해 보겠습니다. 첫 번째 라운드에서는 주문 조회를 요청하게 하고, 두 번째 라운드에서는 "영수증"이라고 고정 답변하게 합니다. 호출자가 파싱 예외를 잡았을 때, 조회 메서드의 카운터는 이미 1이 되어 있습니다.

여기서는 몇 가지 실패 유형을 구분해야 합니다.

- 모델 호출 시 요청 타임아웃이 발생하고 재시도 후에도 실패하면, 호출자는 모델 호출 예외를 처리해야 합니다.
- 도구 안의 Java 메서드가 예외를 던지면, `toolExecutionErrorHandler`로 호출을 실패시킬지, 처리한 오류 정보를 모델에 넘겨 계속 답변하게 할지 정할 수 있습니다. 예를 들어 영수증 서비스가 일시적으로 사용 불가일 때 "미발행"을 반환해서는 안 됩니다.
- 모델이 정상적으로 내용을 반환했지만 마지막에 Java 객체로 변환하다 실패했다면, 원본 응답과 반환 타입의 요구 사항을 점검해야 합니다.

도구가 주문만 조회한다면 다시 호출해도 한 번 더 조회하는 것에 그칩니다. 하지만 다른 AI Service가 도구로 영수증 재발행 신청을 제출하고 모델의 답변을 Java 객체로 변환한다면, 파싱 예외가 발생한 시점에 신청은 이미 성공적으로 제출되었을 수 있습니다. 메서드 전체를 그대로 재시도하면 신청이 한 건 더 제출될 수 있습니다. 먼저 업무 신청 번호로 처리 결과를 확인하고, 중복 제출 시에도 영수증 서비스가 신청 건을 추가로 만들지 않도록 보장해야 합니다.

## LangChain4j와 Spring AI, 어떻게 고를까?

프로젝트 여러 곳에서 고객 문의를 분류해야 하고, 호출자는 `Category classify(String text)`만 신경 쓰고 프롬프트와 출력 변환은 모두 이 인터페이스 뒤에 두고 싶다고 해 보겠습니다. 이런 요구에는 LangChain4j의 AI Services가 쓰기 편합니다.

프로젝트가 이미 Spring Boot를 쓰고 있고, 요청마다 진입점에 따라 다른 모델, 도구, 검색 전략을 선택해야 한다면 [Spring AI의 ChatClient](./spring-ai.md#chatclient와-chatmodel은-무엇이-다릅니까)를 살펴보겠습니다. 체이닝 API와 Advisor를 이용하면 요청을 구성하는 시점에 이번에 어떤 처리를 추가할지 정할 수 있습니다.

LangChain4j도 Spring Boot에서 쓸 수 있고, Spring AI의 `ChatClient`도 Java 서비스 하나로 감쌀 수 있습니다. 두 방식을 비교할 때는 기존 업무 메서드 하나로 직접 시험해 보면 됩니다. 인터페이스를 선언할 때 확정할 수 있는 정보는 무엇이고, 요청마다 바뀌어야 하는 정보는 무엇일까요? 그리고 어느 쪽이 더 읽기 쉽고 문제를 추적하기 쉬운지 살펴보면 됩니다.

## 정리

같은 `classify` 메서드라도 반환 타입을 `String`에서 `Category`로 바꾸면 모델이 받는 요청도 함께 바뀝니다. 이유는 **AI Services의 프록시가 모델을 호출하기 전에 이미 메서드 선언을 읽을 수 있기 때문**입니다. 프록시는 어노테이션과 실제 인자에 따라 메시지를 구성하고, 반환 타입으로 출력을 제약하며, 마지막에 응답을 Java 객체로 파싱합니다.

한 번의 인터페이스 호출 안에서 검색과 도구 호출이 일어날 수도 있습니다. `OutputParsingException`이 발생했을 때 확실히 말할 수 있는 것은 마지막 응답을 요구대로 파싱하지 못했다는 점뿐입니다. 메서드 전체를 재시도할지는 앞선 도구 실행이 어디까지 진행되었는지부터 파악해야 판단할 수 있습니다.
