---
title: "Spring AI 핵심 개념과 동작 원리"
description: Spring 생태계의 인터페이스 추상화에서 출발해, Spring AI가 ChatModel로 여러 벤더의 모델을 어떻게 적응시키고, ChatClient와 Advisor가 요청 구성, 도구 실행, RAG 연동, 세션 메모리 관리를 어떻게 수행하는지 소개합니다.
category: AI 애플리케이션 개발
tag:
  - Spring AI
  - Java AI
  - RAG
head:
  - - meta
    - name: keywords
      content: Spring AI,ChatClient,ChatModel,Advisor,Tool Calling,ChatMemory,Session Memory,VectorStore,RAG,Spring AI Alibaba,LangChain4j,LangChain
---

Spring Data를 사용해 본 분이라면 `findById`, `save` 두 메서드가 익숙할 것입니다. 이 메서드들은 모두 [`CrudRepository` 인터페이스](https://docs.spring.io/spring-data/commons/reference/repositories/core-concepts.html)에 정의되어 있습니다. ID로 레코드 하나를 조회할 때 내부적으로 구체적으로 어떻게 조회하는지는 어떤 데이터 저장소와 구현체를 사용하는지에 달려 있습니다.

만약 Spring Boot 프로젝트에 여러 벤더의 대규모 모델을 연동해야 한다면, 이들을 하나의 인터페이스로 호출할 수는 없을까요?

## Spring AI란 무엇인가요?

**[Spring AI](https://docs.spring.io/spring-ai/reference/index.html)는 Spring 생태계에서 AI 애플리케이션을 개발하기 위한 프레임워크입니다.** 채팅 모델을 예로 들면, 각 업체의 API마다 받는 파라미터와 반환하는 메시지 형식이 다릅니다. Spring AI는 이런 차이를 `ChatModel` 인터페이스의 여러 구현체 안에 캡슐화합니다. 그래서 비즈니스 코드는 같은 방식으로 메시지를 보내고 답변을 받을 수 있습니다.

모델 호출 외에도 Spring AI는 도구 호출(Tool Calling), 벡터 저장소, 검색 증강(RAG), 세션 메모리 같은 컴포넌트를 제공합니다.

하나의 프로젝트에서 Spring Boot, 모델 업체의 SDK, Spring AI를 함께 보는 경우가 많습니다. 채팅 요청 한 번을 기준으로 보면 세 가지는 각자 역할이 나뉩니다.

- **Spring Boot**는 애플리케이션의 자동 설정을 담당합니다. 채팅 모델을 예로 들면, 해당 Starter를 추가하고 필요한 설정을 제공한 뒤 비즈니스 코드에서 [`ChatClient.Builder`](https://docs.spring.io/spring-ai/reference/chatclient/basics.html)를 주입받을 수 있습니다.
- **모델 업체의 SDK**는 각 업체 모델 API를 호출하는 세부 사항을 캡슐화합니다. 일부 Spring AI 모델 어댑터는 내부적으로 업체의 SDK를 사용합니다.
- **Spring AI**는 `ChatModel` 등의 인터페이스로 서로 다른 모델을 어댑팅합니다. 비즈니스 코드는 `ChatClient`를 통해 메시지를 구성하고, 도구를 지정하고, 검색과 메모리를 설정할 수 있습니다.

**Spring AI와 Spring AI Alibaba는 어떤 관계인가요?** [Spring AI Alibaba](https://github.com/alibaba/spring-ai-alibaba)는 Spring AI 위에 구축되어 Agent Framework와 Graph 등의 기능을 제공합니다. 모델에 주문 조회 도구를 제공하는 정도라면 Spring AI만으로 충분합니다. 자료 수집, 병렬 심사, 증빙 보완 대기 같은 단계를 그래프로 오케스트레이션해야 한다면 [Spring AI Alibaba의 그래프 오케스트레이션 메커니즘](./spring-ai-alibaba.md)을 살펴보시면 됩니다. 두 프로젝트는 각자 별도의 버전 번호를 가지므로, 의존성을 선택할 때 서로의 대응 관계를 확인해야 합니다.

> 아래에서는 Spring AI 2.1.1을 기준으로 설명합니다. 1.x 프로젝트를 유지보수한다면 도구 호출 루프의 변화에 유의해야 하고, `ChatMemory`를 사용해 본 적이 있다면 2.1에서 도입된 세션 메모리 API도 함께 확인해야 합니다.

## 이번 요청에서 Spring AI는 무엇을 담당합니까?

쇼핑몰 고객센터에 다음과 같은 질문이 들어왔다고 가정해 보겠습니다.

> 지난주에 산 이어폰을 아직 개봉하지 않았는데, 지금도 환불할 수 있나요?

`ChatClient.Builder`를 통해 `chatClient`는 이미 만들어 두었습니다. 검색, 메모리, 도구는 일단 추가하지 않고, 사용자의 질문 `question`을 모델에 보내는 방법을 살펴보겠습니다.

```java
String answer = chatClient
    .prompt()
    .user(question)
    .call()
    .content();
```

**어느 줄까지 실행되어야 대규모 모델이 호출될까요?**

이 예제에서 `call()`은 동기 호출을 지정하며, `content()`까지 실행되어야 호출이 시작되고 응답을 가져옵니다. 자세한 내용은 [ChatClient의 반환값 설명](https://docs.spring.io/spring-ai/reference/chatclient/responses.html)을 참고하세요.

### ChatClient와 ChatModel은 무엇이 다릅니까?

Prompt 하나를 채팅 모델에 보내기만 하면 된다면 `chatModel.call(prompt)`를 직접 호출하면 됩니다. 이 메서드는 `Prompt`를 받아 `ChatResponse`를 반환합니다.

앞에서 본 `ChatClient`의 `call()`은 이어서 `content()`를 호출해야 했는데, 여기서 `ChatModel.call(prompt)`는 이미 응답을 받아 옵니다. **두 메서드는 이름이 같지만 속한 인터페이스와 반환값이 다릅니다.**

| 컴포넌트       | 이번 문의에서 하는 일                                                                  |
| -------------- | -------------------------------------------------------------------------------------- |
| `Prompt`       | 시스템 메시지, 사용자 질문 등의 메시지와 모델 호출 옵션을 한데 묶습니다                |
| `ChatModel`    | 구체적인 구현체가 Prompt를 해당 벤더의 요청으로 변환하고, 반환 결과를 `ChatResponse`로 변환합니다 |
| `ChatResponse` | 모델이 생성한 결과와 응답 메타데이터를 담고 있으며, 결과에는 텍스트가 있을 수도 있고 도구 호출 요청이 있을 수도 있습니다 |
| `ChatClient`   | 모델 호출 전후로 메시지를 구성하고 Advisor를 실행하며, 호출자가 필요로 하는 형태로 결과를 반환합니다 |

예를 들어 모든 애프터서비스 문의에 쇼핑몰의 고객 응대 규칙을 붙이고, 사용자가 추가로 질문하면 이전 대화도 보충해야 한다고 해 보겠습니다. 모든 Service가 [ChatModel](https://docs.spring.io/spring-ai/reference/models/chat.html)을 직접 호출한다면 이런 메시지를 애플리케이션이 직접 구성해야 합니다. `ChatClient`를 사용하면 기본 시스템 메시지를 설정하고, Advisor를 통해 세션 메모리를 일괄 처리할 수 있습니다.

이전 메시지를 보충하고 나면 모델이 이번 추가 질문에 바로 답할 수 있다고 가정해 보겠습니다. 요청과 응답을 각각 따라가 보면, 같은 Advisor 묶음이 오가는 두 방향에서 실행 순서가 정반대라는 것을 알 수 있습니다.

![ChatClient는 Advisor 체인을 통해 요청을 ChatModel에 전달하고, 모델 응답은 반대 방향으로 돌아와 최종적으로 content()가 텍스트를 추출합니다](./images/spring-ai/chat-client-round-trip.svg)

### 문자열 외에 무엇을 반환할 수 있습니까?

답변을 사용자에게 보여 주기만 한다면 `content()`로 충분합니다. 모델이 보고하는 Token 사용량이나 종료 사유를 알고 싶다면 `chatResponse()`를 대신 사용할 수 있습니다. 사용자 의도에 따라 질문을 서로 다른 상담원에게 분배해야 한다면 구조화된 출력을 고려해 볼 수 있습니다.

반품 조건을 문의하는 사용자와 반품 신청을 제출하는 사용자를 구분하고, 그 밖의 질문은 우선 `OTHER`로 분류하려 한다고 가정해 보겠습니다.

```java
enum Intent {
    ASK_POLICY,
    APPLY_RETURN,
    OTHER
}

record Label(Intent type) {}

var result = chatClient
    .prompt()
    .system("문의와 신청을 구분하세요")
    .user(question)
    .call()
    .entity(Label.class);
```

`entity()`는 어떤 JSON을 반환해야 하는지 어떻게 알까요?

기본적으로 Spring AI는 대상 타입에 따라 형식 설명을 생성해 질문과 함께 모델에 보내고, 모델이 반환한 텍스트를 Java 객체로 변환합니다. 모델이 필드를 빠뜨리거나 군더더기 설명을 덧붙이면 변환이 실패할 수 있습니다. 모델과 어댑터가 지원한다면 `useProviderStructuredOutput()`으로 벤더가 Schema에 맞게 출력하도록 제약할 수 있습니다. `validateSchema()`를 활성화하면 검증 실패 시 오류 메시지를 담아 모델에 다시 요청합니다. 두 방식은 함께 사용할 수 있으며, 자세한 내용은 [Spring AI 구조화된 출력](https://docs.spring.io/spring-ai/reference/structured-output/index.html)을 참고하십시오.

검증 재시도를 활성화하면 `entity()` 한 번이 여러 번의 모델 요청에 해당할 수 있습니다. 검증을 통과했다면 이번 분류가 올바르게 되었다고 할 수 있을까요?

모델이 "지난주에 산 이어폰도 반품할 수 있나요?"를 `APPLY_RETURN`으로 분류했다고 가정해 보겠습니다. 이 값은 `Intent`의 정의에 완전히 부합하므로 검증은 그대로 통과합니다. 하지만 사용자는 "반품할 수 있나요?"라고 물었을 뿐인데, 어째서 반품 신청이 제출되어야 할까요? **필드 타입이 맞는 것, 의도 인식이 맞는 것, 사용자가 작업을 확인한 것은 서로 다른 세 가지 문제입니다.**

[LangChain4j로 답변을 enum으로 파싱](./langchain4j.md#모델이-영수증이라고-답하면-invoice로-변환되나요)하거나 [LangChain에서 Pydantic으로 결과를 검증](./langchain.md#구조화된-출력은-모델이-정확하게-답하도록-보장할-수-있을까)할 때도 같은 문제를 만나게 됩니다.

## Advisor란 무엇입니까?

Spring AI의 [Advisor](https://docs.spring.io/spring-ai/reference/advisors/index.html)는 요청이 모델에 전달되기 전에 메시지를 보충하고, 답변을 받은 뒤에 기록을 저장할 수 있습니다. 여러 Advisor가 하나의 체인으로 연결되며, 각 Advisor는 다음 Advisor를 계속 호출할지 여부를 직접 결정할 수 있습니다.

이는 Servlet Filter와 매우 비슷합니다. Filter는 `chain.doFilter()`를 호출한 뒤 하위 처리가 끝나 돌아오면 응답도 처리할 수 있습니다. Advisor 역시 결과를 직접 반환하거나, 뒤에 있는 Advisor를 여러 번 호출할 수도 있습니다.

### Advisor 순서는 왜 결과에 영향을 줍니까?

**`getOrder()` 값이 작을수록 요청을 더 먼저 처리하고 응답은 더 늦게 처리합니다.** B가 검색할 때 A가 덧붙인 메시지가 필요하다면, A를 B보다 앞에 두어야 합니다.

A, B 두 개의 [Advisor](https://docs.spring.io/spring-ai/reference/api/advisors.html)가 있고, A의 `getOrder()`는 10을, B는 20을 반환한다고 가정해 보겠습니다. 둘 다 요청을 아래로 전달하고 모델은 한 번만 호출된다면, 실행 순서는 다음과 같습니다.

```text
A 요청 처리
  → B 요청 처리
    → 모델 호출
  ← B 응답 처리
← A 응답 처리
```

A와 B를 이전 메시지 읽기와 정책 검색으로 바꿔 보면 순서가 왜 중요한지 알 수 있습니다.

사용자가 첫 번째 문장에서 "제가 산 건 인이어 이어폰입니다"라고 말하고, 두 번째 문장에서 "개봉했는데도 환불되나요"라고 물었다고 가정해 보겠습니다. 두 번째 문장으로 먼저 검색한 다음 첫 번째 턴의 대화를 덧붙이면, 모델은 결국 사용자가 무엇을 샀는지 알게 되더라도 검색으로 가져온 것은 휴대폰의 환불 정책일 수 있습니다.

**메모리 Advisor를 검색 Advisor 앞에 두면 해결됩니까?** 메모리 Advisor가 이미 첫 번째 턴의 대화를 덧붙였다고 가정해 보겠습니다. 아래 두 가지 방식에서 검색기가 실제로 받는 질의어는 같을까요?

![마지막 문장만 사용하면 질의에 상품명이 없고, 이전 메시지를 반영해 다시 쓰면 질의에 인이어 이어폰이라는 조건이 추가됩니다](../../images/oss/github/javaguide/ai/framework/history-query-rewrite.webp)

왼쪽의 검색 컴포넌트는 마지막 사용자 메시지만 사용하므로 순서를 바꿔도 조회하는 것은 여전히 "개봉했는데도 환불되나요"입니다. 오른쪽은 먼저 이전 메시지를 반영해 질문을 "인이어 이어폰 개봉 후 환불 조건"으로 다시 씁니다. 문제를 추적할 때는 먼저 **실제로 검색에 보낸 문장**에 상품명이 들어 있는지 확인해 보세요.

### 정책 검색은 어떻게 연결합니까?

벡터 검색을 사용한다면 먼저 반품 규정을 조각으로 나누고, 해당 벡터 등의 정보와 함께 벡터 저장소에 저장합니다. Spring AI는 `EmbeddingModel`로 텍스트 등의 입력을 벡터로 변환하는 모델을 표현하고, `VectorStore`로 문서 저장, 유사도 검색 등의 작업을 제공합니다. 구체적인 원리는 [RAG 기본 개념](../rag/rag-basis.md)을 참고하세요.

![인덱스를 만들 때 원문을 청크로 나누어 벡터화하고, 질문에 답할 때 관련 조각을 검색해 모델에 전달합니다](../../images/oss/github/javaguide/ai/rag/rag-index-and-retrieval-explainer.webp)

검색한 반품 규정을 모델 요청에 보태 넣을 때 자주 쓰는 Advisor는 두 가지입니다.

- **`QuestionAnswerAdvisor`**는 사용자 질문을 바탕으로 `VectorStore`에서 관련 문서를 검색하고, 찾은 내용을 모델에 보내는 메시지에 보태 줍니다.
- **`RetrievalAugmentationAdvisor`**는 질의 변환, 문서 검색, 컨텍스트 보강 같은 단계를 각각 설정할 수 있습니다. 예를 들어 위의 질문처럼 앞선 대화를 반영해 검색어를 재작성해야 한다면, 검색 전에 질의 변환 단계를 추가하면 됩니다.

쇼핑몰이 직영점과 서드파티 입점 점포를 함께 운영하고, 두 곳의 이어폰 반품 규정이 서로 다르다고 가정해 봅시다. "이어폰 반품"만 검색하면 유사도가 가장 높은 조항이 다른 점포의 것일 수 있습니다. 애플리케이션은 주문을 근거로 점포, 상품 유형, 적용되는 정책 버전을 확정해 검색 범위를 제한해야 합니다.

## 도구 호출은 어떻게 구현됩니까?

사용자는 "지난주에 산 거예요"라고만 말했습니다. 반품 기한이 수령일부터 계산된다면, 모델은 규정을 읽은 뒤에도 이 주문을 언제 수령했는지 알아야 합니다. `OrderService`의 주문 조회 메서드를 도구로 감쌀 수 있습니다.

`orderTools` 객체에 `@Tool`이 붙은 `getOrder` 메서드가 있다고 가정하겠습니다. `.tools(orderTools)`를 통해 이 메서드를 현재 요청에 제공할 수 있습니다. 여기서는 도구 호출만 따로 살펴보기 위해 검색은 추가하지 않았습니다.

```java
String answer = chatClient
    .prompt()
    .user("주문 A는 수령한 지 며칠 됐나요?")
    .tools(orderTools)
    .call()
    .content();
```

### 도구 호출은 모델이 데이터베이스를 직접 조작하는 것입니까?

**아닙니다.** 모델에게 전달되는 것은 도구 이름, 용도, 파라미터 설명입니다. 모델이 `getOrder`를 선택하면 도구 이름과 주문 번호를 반환합니다. 실제로 어떤 Java 메서드를 실행할지는 애플리케이션 쪽에서 처리합니다.

Spring AI 2.x에서는 `ChatClient`에 기본 등록된 `ToolCallingAdvisor`가 [도구 호출 루프](https://docs.spring.io/spring-ai/reference/tools/loop.html)를 구성합니다. `ToolCallingManager`가 해당하는 `ToolCallback`을 찾아 조회를 실행합니다. 기본적으로 도구 결과는 모델에게 다시 전달되며, 모델은 답변을 생성할 수도 있고 도구 호출을 계속 요청할 수도 있습니다.

주문 번호는 사용자 질문에서 추출할 수 있는데, 현재 사용자의 신원은 어떻게 전달해야 할까요? `userId`까지 모델이 채우도록 맡기고 주문 서비스가 이 값을 그대로 신뢰한다면, 사용자가 다른 사람의 주문을 조회할 수도 있습니다.

Spring AI는 [ToolContext](https://docs.spring.io/spring-ai/reference/tools/reference.html)를 제공합니다. 서버가 로그인 상태에서 사용자 신원을 가져와 도구 실행 시 사용하는 컨텍스트에 넣습니다. 이 데이터는 도구 파라미터로 모델에게 전송되지 않습니다. Python의 LangChain에서도 신원을 런타임 컨텍스트에 넣어 두고, 도구가 [`runtime.context`](https://docs.langchain.com/oss/python/langchain/tools)로 읽게 할 수 있습니다. 두 방식 모두 조회 시점에 현재 사용자가 주문 A를 볼 수 있는지 검사해야 합니다.

### ChatModel을 직접 호출해도 도구가 실행됩니까?

Spring AI 2.x에서 [ChatModel](https://docs.spring.io/spring-ai/reference/tools/chatmodel.html)을 직접 호출해 도구 호출 요청을 받으면, 이후 처리는 호출한 쪽에서 이어서 해야 합니다. 1.x 프로젝트를 유지보수할 때는, 원래 각 `ChatModel` 구현체 안에 있던 도구 호출 루프가 2.x에서는 `ChatClient`의 Advisor로 넘어갔다는 점에 유의해야 합니다.

주문 상세 페이지에서는 이미 주문이 선택되어 있고, 반품 자격을 판단할 때마다 수령 시간을 조회해야 하므로, 백엔드에서 `orderService`를 직접 호출하면 모델 호출을 한 번 줄일 수 있습니다. 반면 홈 화면의 범용 고객센터에서는 사용자가 반품 정책만 알고 싶을 수도 있으므로, 이때는 모델이 필요에 따라 도구를 선택하게 하는 편이 낫습니다.

## 사용자는 한 번만 질문했는데 벡터 DB는 왜 두 번 조회됩니까?

이 예시에서 검색 Advisor는 기본적으로 도구 호출 Advisor보다 뒤에 놓입니다. 프로그램이 주문 조회 결과를 모델에 다시 넘길 때 검색 로직을 한 번 더 거치기 때문에, 벡터 DB도 두 번 조회됩니다.

이어폰을 반품할 수 있는지 판단하는 상황을 계속 살펴보겠습니다. `ChatClient`에 수령 시간을 조회하는 도구를 제공하고 `QuestionAnswerAdvisor`로 반품 규정을 검색하며, 두 Advisor 모두 기본 순서를 사용한다고 가정하겠습니다. 캐시, 재시도, 쿼리 재작성은 일단 고려하지 않습니다. 한 번의 질의응답에서는 다음과 같은 호출 기록이 남을 수 있습니다.

| 무엇을 호출했는지         | 호출 횟수 |
| ------------------------- | --------- |
| 고객센터 API              | 1회       |
| 대규모 언어 모델          | 2회       |
| 주문 조회 API             | 1회       |
| 벡터 데이터베이스 검색 API | 2회       |

처음 모델을 호출하면 모델이 주문 조회를 요청합니다. 주문 데이터를 받은 뒤 모델을 한 번 더 호출해 답변을 생성합니다. 두 Advisor의 실행 순서를 펼쳐 보면 이 두 번의 검색이 각각 어디에서 일어나는지 알 수 있습니다.

```text
ChatClient
└─ ToolCallingAdvisor
   ├─ 1라운드
   │  ├─ 반품 정책 검색
   │  └─ 모델이 주문 조회를 요청
   ├─ 주문 조회 도구 실행
   └─ 2라운드 (조회된 주문 포함)
      ├─ 반품 정책 재검색
      └─ 모델이 답변 생성
```

`ToolCallingAdvisor`는 도구 실행 결과를 받으면, 자신보다 뒤에 있는 Advisor를 다시 한 번 호출합니다. **검색 Advisor가 마침 그 뒤에 있으므로 함께 두 번 실행됩니다.**

두 Advisor의 기본 순서 값을 확인해 보면 검색 Advisor는 0이고 `ToolCallingAdvisor`는 `Ordered.HIGHEST_PRECEDENCE + 300`입니다. 0이 어떻게 뒤에 놓일까요?

여기서 300을 더하는 기준점은 `Integer.MIN_VALUE`입니다. 더한 뒤에도 매우 작은 음수이므로 당연히 0보다 앞에 놓입니다. 자주 쓰는 두 가지 검색 Advisor는 기본적으로 모두 도구 루프 안쪽에 위치하며, 자세한 내용은 [Spring AI의 RAG 문서](https://docs.spring.io/spring-ai/reference/rag/index.html)를 참고하세요.

그렇다면 검색 Advisor의 순서 값을 `ToolCallingAdvisor.DEFAULT_ORDER`보다 작게 설정해 도구 루프 바깥으로 빼면 검색이 한 번이면 되지 않을까요?

![모델이 두 라운드로 호출될 때, 도구 루프 안에 둔 검색은 두 번 실행되고 루프 밖에 둔 검색은 한 번만 실행됩니다](./images/spring-ai/advisor-retrieval-loop.svg)

이는 **두 번째 검색 시점에 질의 조건이 달라지는지**에 따라 결정됩니다.

- 사용자가 이미 상품을 선택해 매장과 정책 버전이 확정되었다면 두 라운드에서 필요한 조항이 같으므로, 검색을 루프 바깥으로 빼는 것을 고려할 수 있습니다.
- 처음에는 사용자가 이어폰을 샀다는 것만 알고, 주문을 조회한 뒤에야 어느 매장인지 알게 됩니다. 이 경우에는 먼저 주문을 조회하고 매장 기준으로 검색하는 방식이 더 적합할 수 있습니다. 검색을 두 번 유지하더라도 두 번째 검색에는 새로 조회된 매장 정보가 반영되어야 합니다.

모델은 도구가 반환한 매장 정보를 볼 수 있지만, 검색기가 사용하는 매장 필터 조건은 여전히 애플리케이션이 생성해야 합니다. 문제를 추적할 때는 두 번째 검색이 실제로 어떤 조건을 사용했는지 확인해야 합니다.

[LangChain4j의 동기 방식 AI Services 호출](./langchain4j.md#도구-실행이-끝나면-다시-검색해야-할까)과 비교해 보겠습니다. 마찬가지로 주문을 한 번 조회하고 모델을 두 번 호출하지만, 프록시가 도구 루프에 들어가기 전에 자료를 사용자 메시지에 미리 채워 넣기 때문에 검색 증강이 한 번만 일어납니다.

## ChatMemory를 완전한 채팅 기록으로 써도 됩니까?

안 됩니다. 예를 들어 세션 윈도에 최근 10개 메시지만 남겨 두면 더 오래된 메시지는 이미 제거된 상태이고, 사용자가 위로 스크롤했을 때 그 메시지를 다시 보고 싶어 할 수 있습니다.

기존 `ChatMemory`는 이후 모델 호출에 필요한 메시지를 골라 보관하는 역할을 하고, `ChatMemoryRepository`가 이 메시지의 저장과 조회를 담당합니다. 사용자가 완전한 채팅 기록을 넘겨 볼 수 있게 하려면 애플리케이션에서 별도로 저장해야 합니다.

Spring AI 2.1.0부터 [`ChatMemory`와 `MessageChatMemoryAdvisor` 등이 deprecated로 표시](https://docs.spring.io/spring-ai/reference/memory/chat-memory.html)되었고, 3.0.0에서 제거될 계획입니다. 새 프로젝트라면 Session Memory를 살펴볼 만합니다. Session Memory는 이벤트 로그로 세션을 저장하고, 그 안에서 이번 턴에 모델로 보낼 내용을 골라냅니다. JDBC 저장소를 쓰는 기존 프로젝트를 마이그레이션할 때는 새 컴포넌트가 기존 테이블의 채팅 기록을 자동으로 읽지 않는다는 점에 주의해야 하며, 자세한 내용은 [마이그레이션 설명](https://docs.spring.io/spring-ai/reference/upgrading/session-memory.html)을 참고하세요.

**방금 조회한 주문을 다음 대화에서도 읽을 수 있습니까?**

메모리 컴포넌트가 도구 루프의 어느 위치에 놓이는지에 따라 달라집니다. 앞에서 든 모델 호출 두 번, 주문 조회 한 번의 예를 이어서, 두 설정이 각각 기본 순서에서 어떻게 동작하는지 비교해 봅시다.

- 기존 `MessageChatMemoryAdvisor`는 기본적으로 **도구 루프 바깥**에 있어서 사용자의 질문과 최종 응답만 봅니다. 루프 안쪽으로 조정할 수도 있지만, 이 경우 사용하는 저장소가 도구 메시지를 저장할 수 있는지도 확인해야 합니다.
- 새 [SessionAdvisors](https://docs.spring.io/spring-ai/reference/memory/session/chat-client.html)는 작업을 두 개의 Advisor로 나눕니다. `SessionTurnAdvisor`는 **도구 루프 바깥**에서 한 턴 전체의 시작과 마무리를 맡습니다. `SessionMemoryAdvisor`는 **도구 루프 안쪽**에서 모델을 호출할 때마다 세션 내용을 읽고 메시지를 기록하므로, 중간의 도구 요청과 결과도 저장됩니다.

주문 API가 수령 시각과 택배사를 반환했고, 모델이 최종적으로 "이틀 전에 수령 완료되었습니다"라고만 답했다고 가정해 봅시다. 사용자가 이어서 "어느 택배사가 배송했어요?"라고 물으면, 지난 턴의 어떤 메시지를 봐야 할까요?

![기본 순서에서 MessageChatMemoryAdvisor는 사용자 질문과 최종 응답만 기록하고, SessionMemoryAdvisor는 조회 요청과 택배사가 담긴 도구 결과까지 기록할 수 있습니다](./images/spring-ai/session-memory-messages.svg)

택배사 이름은 도구 결과에만 나타납니다. 기존 컴포넌트의 기본 순서에서는 지난번 답변 때 모델이 분명히 이 이름을 보았는데도, 이번에 메모리에서 읽어 오는 것은 질문 하나와 답변 하나뿐입니다.

"이틀 전에 수령 완료되었습니다"라는 응답조차 찾을 수 없다면, 먼저 두 요청이 같은 세션 ID를 쓰고 있는지 확인하세요. 세션 ID는 대화를 찾는 데 쓰이며, 현재 사용자가 해당 대화에 접근할 수 있는지는 서버 측에서 여전히 검증해야 합니다.

지난번 도구 결과가 남아 있더라도, 사용자가 "제 반품 신청이 지금 승인되었나요?"라고 물으면 AS 시스템을 다시 조회해야 합니다. 어제 저장된 "심사 중"이라는 답변으로는 오늘의 진행 상황을 알 수 없기 때문입니다.

### 검색을 도구 루프 밖으로 옮겼는데, 왜 옛 규정까지 함께 돌아올까요?

어제의 반품 규정은 수령 후 7일 이내에 신청할 수 있었는데, 오늘 쇼핑몰이 기한을 15일로 늘렸다고 가정해 보겠습니다. 지식베이스에는 새 버전만 남아 있는데, 이번에는 왜 모델에 보내는 메시지에 두 버전의 규정이 모두 들어 있을까요?

`QuestionAnswerAdvisor`와 앞에서 소개한 `SessionAdvisors`를 함께 놓고, 모델을 처음 호출하는 라운드에서 `SessionMemoryAdvisor`가 읽는 사용자 메시지가 무엇인지만 살펴보겠습니다.

| 검색 Advisor의 순서                     | 먼저 실행되는 쪽           | 메모리 컴포넌트가 읽는 사용자 메시지 |
| --------------------------------------- | -------------------------- | ------------------------------------ |
| 기본값 0                                | 세션을 먼저 읽고, 그다음 검색 | 사용자의 원래 질문                   |
| `ToolCallingAdvisor.DEFAULT_ORDER - 50` | 검색을 먼저 하고, 그다음 세션을 읽음 | 반품 규정이 보충된 질문              |

`SessionMemoryAdvisor`의 기본 순서는 `Ordered.HIGHEST_PRECEDENCE + 1000`입니다. [검색을 도구 루프 밖으로 앞당기면](https://docs.spring.io/spring-ai/reference/rag/index.html) 검색 Advisor도 메모리 컴포넌트보다 앞에 놓이게 됩니다. 메모리 컴포넌트가 이 사용자 메시지를 평소처럼 저장하면, 어제 검색된 규정이 히스토리 메시지와 함께 다시 돌아올 수 있습니다. 오늘 지식베이스의 원문을 교체하더라도, 어제 저장된 메시지는 바뀌지 않습니다.

[LangChain4j에도 비슷한 상황이 있습니다](./langchain4j.md#검색된-문서는-어디에-저장될까). 문제를 추적할 때는 오늘 무엇이 검색되었는지만 볼 것이 아니라, 어제 저장된 사용자 메시지와 모델 응답도 살펴보면서 옛 규정이 어디서 딸려 들어왔는지 확인해 보시기 바랍니다.

## 스트리밍 응답과 작업 완료는 어떻게 다릅니까?

`chatClient.prompt().user(question).stream().content()`는 `Flux<String>`을 반환합니다. 애플리케이션은 순차적으로 받은 텍스트를 페이지로 전달할 수 있습니다. 일반 텍스트는 생성되는 대로 표시할 수 있지만, JSON 전체를 Java 객체로 변환하려면 내용을 모두 받은 뒤에 변환과 검증을 해야 합니다.

**`stream()`으로 바꾸면 주문을 조회하는 메서드도 논블로킹이 될까요?** 그렇지 않습니다. [ChatClient 구현 노트](https://docs.spring.io/spring-ai/reference/chatclient/index.html)에 따르면, 스트리밍 호출에서 블로킹 도구를 실행할 때 Spring AI는 이 작업을 Reactor의 `boundedElastic` 스케줄러에 배정합니다. 주문 인터페이스가 응답하는 데 2초가 걸린다면, 이 결과에 의존하는 답변은 여전히 기다려야 합니다.

또 다른 경우로, 페이지에 "반품 신청을 제출하고 있습니다"가 이미 표시되었는데 사용자가 그 뒤에 페이지를 닫았다고 해 보겠습니다. 신청은 과연 제출에 성공했을까요? 신청 번호로 업무 기록을 조회해서 확인해야 합니다. 백그라운드에서 계속 실행해야 하는 장시간 작업은 작업 번호를 클라이언트에 넘겨 이후에 진행 상황을 조회하게 할 수 있으며, 구체적인 내용은 [AI 애플리케이션 시스템 설계](../system-design/ai-application-architecture.md#동기-스트리밍-비동기-세-가지-상호작용-모드를-어떻게-고를까)를 참고하세요.

## 답변이 틀렸을 때 어떤 기록부터 봐야 합니까?

어시스턴트가 반품이 불가능한 주문을 "반품할 수 있습니다"라고 답했다고 가정해 보겠습니다. 이 한 문장만 봐서는 어디가 잘못되었는지 알기 어렵습니다. 이번 요청을 거슬러 올라가며 확인할 수 있습니다.

- 주문 조회가 반환한 것은 주문 시각입니까, 수령 시각입니까? 사용자가 선택한 그 주문을 제대로 조회했습니까?
- 두 번의 검색에서 각각 어떤 검색어, 매장, 정책 버전을 사용했습니까? 모델에 전달된 조항은 어느 문서입니까?
- 주문과 조항이 모두 맞다면, 업무 시스템의 자격 판단은 무엇이었습니까? 모델이 설명하면서 예외 조건을 빠뜨리지는 않았습니까?

[Spring AI의 관측 가능성 컴포넌트](https://docs.spring.io/spring-ai/reference/observability/index.html)는 `ChatClient`, Advisor, 모델, 벡터 스토어 등의 작업을 기록할 수 있습니다. 기본적으로 Prompt, 답변 본문, 도구 파라미터와 결과는 관측 데이터와 함께 내보내지지 않습니다. 위와 같은 문제를 분석할 때는 애플리케이션이 마스킹한 주문 식별자, 정책 번호, 업무 판단 결과를 따로 기록해 두고, 같은 [Trace](../system-design/ai-observability.md)를 기준으로 찾아볼 수 있습니다.

## Spring AI, LangChain4j, 모델 SDK 중 무엇을 선택해야 할까요?

티켓을 한 번 분류하는 작업만 필요하다면 모델 SDK만으로 충분하며, 저는 먼저 SDK를 사용하겠습니다. 이미 운영 중인 Spring Boot 프로젝트에서 질의응답, 요약, 고객 상담 등 여러 진입점이 메시지 처리, 검색, 도구 관리를 재사용해야 한다면 Spring AI를 고려할 수 있습니다. Java 인터페이스로 입력과 반환값을 선언하고, 프레임워크가 프록시 객체를 생성해 주기를 원한다면 [LangChain4j의 AI Services](https://docs.langchain4j.dev/tutorials/ai-services/)도 살펴볼 만합니다.

두 프레임워크 모두 기존 Java 서비스를 재사용할 수 있지만, 호출하는 쪽에서 보이는 인터페이스는 상당히 다릅니다. 자세한 내용은 [LangChain4j가 인터페이스 프록시를 생성하는 방식](./langchain4j.md#구현-클래스를-작성하지-않았는데-인터페이스의-메서드는-누가-실행하나요)과 [Java, Python 프로젝트의 프레임워크 선택](./ai-framework-selection.md#java와-python-프로젝트에서-프레임워크를-어떻게-선택할까요)을 참고하시기 바랍니다.

## 정리

Spring AI는 `ChatModel`로 여러 벤더의 채팅 모델 인터페이스를 통일했습니다. 그 위에서 `ChatClient`는 Advisor를 통해 이전 메시지, 지식 베이스 검색, 도구 호출을 한 번의 질의응답으로 엮어 냅니다.

사용자는 한 번만 질문했는데 벡터 저장소는 두 번 조회되는 원인이 바로 **Advisor의 실행 순서**에 있습니다. 검색 Advisor가 도구 루프 안쪽에 있으면, 모델을 호출하기 전마다 매번 검색 Advisor를 거치게 됩니다. 이를 루프 바깥으로 옮기면 여러 번의 모델 호출이 같은 자료를 재사용할 수 있습니다.

순서를 조정하기 전에 저는 두 가지를 먼저 확인합니다. 주문 조회가 끝난 뒤에 검색 조건이 달라지는가? 이번에 조회된 약관이 사용자 메시지와 함께 세션에 저장되는가?
