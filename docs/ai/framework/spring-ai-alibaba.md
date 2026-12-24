---
title: "Spring AI Alibaba 핵심 개념과 아키텍처"
description: Spring AI Alibaba가 Spring AI 위에서 제공하는 Agent Framework와 Graph Core를 소개하고, ReactAgent의 도구 호출 루프, 그래프의 상태 관리, Hook과 인터셉터, 멀티 Agent 협업과 사람 승인 메커니즘을 설명합니다.
category: AI 애플리케이션 개발
tag:
  - Spring AI Alibaba
  - Java AI
  - AI Agent
head:
  - - meta
    - name: keywords
      content: Spring AI Alibaba,Spring AI,ReactAgent,Agent Framework,Graph Core,StateGraph,OverAllState,KeyStrategy,멀티 Agent,LlmRoutingAgent,사람 승인
---

이미 Spring AI로 대규모 모델을 연동해 두었는데, Spring AI Alibaba로 Agent를 개발할 때 기존에 설정해 둔 모델과 도구를 그대로 이어서 쓸 수 있을까요?

가능합니다. **[Spring AI Alibaba](https://github.com/alibaba/spring-ai-alibaba)는 [Spring AI](./spring-ai.md) 위에 구축된 오픈소스 Java AI 애플리케이션 개발 프레임워크입니다.** Spring AI의 모델, 메시지, 도구 등의 인터페이스를 재사용하면서, 그 위에 Agent 개발, 여러 Agent의 협업 구성, 워크플로 오케스트레이션 기능을 제공합니다.

## Spring AI가 있는데 왜 Spring AI Alibaba가 필요할까요?

Spring AI의 [ChatClient](./spring-ai.md#chatclient와-chatmodel은-무엇이-다릅니까)를 사용하면 대규모 모델에 도구를 제공할 수 있습니다. 모델이 주문 조회를 요청하면 프로그램이 기존 주문 서비스를 호출하고, 그 결과를 모델에 돌려주어 사용자의 질문에 이어서 답하게 합니다.

그런데 모델이 다음 단계로 교환 신청 제출을 요청한다면 어떨까요? 신청 내용을 먼저 사용자에게 보여 주고, 사용자가 확인한 뒤에야 제출해야 합니다. 사용자는 내일에야 확인 버튼을 누를 수도 있으므로, 프로그램은 지난번에 어디까지 실행했는지, 어떤 작업이 대기 중인지를 기억하고 있어야 합니다.

주문 조회, 신청서 생성, 확인 대기, 신청 제출을 각각 하나의 단계로 본다면, 이들 사이의 실행 관계를 하나의 그래프로 표현할 수 있습니다. Spring AI Alibaba는 이 그래프를 실행하는 능력을 제공하며, 모델이 도구를 선택하고 프로그램이 도구를 실행하는 일반적인 흐름을 `ReactAgent`로 캡슐화해 두었습니다.

**Spring AI Alibaba를 사용하면 통이첸원(通义千问)만 연동할 수 있나요?**

Agent를 생성하는 코드를 보면 바로 알 수 있습니다. `model`은 이미 설정된 모델이고, `orderTool`은 주문을 조회하는 도구라고 가정합니다.

```java
var agent = ReactAgent.builder()
    .name("returns")
    .model(model)
    .tools(orderTool)
    .build();
```

`model` 메서드에 전달하는 것은 Spring AI의 `ChatModel`이고, 여기서 `orderTool`도 Spring AI의 `ToolCallback`입니다. 어떤 모델을 쓸지는 전달하는 구현체에 달려 있습니다. 물론 모델이 조회 도구를 선택하게 하려면 해당 모델이 도구 호출을 지원하는지 확인해야 합니다.

## Agent Framework와 Graph Core는 어떤 관계일까요?

**Agent Framework 자체가 Graph Core 위에서 동작합니다.** `ReactAgent`를 생성하는 시점에 프레임워크가 이미 노드와 엣지를 구성해 둡니다. 우리가 직접 `StateGraph`로 워크플로를 정의해서 같은 그래프 실행 엔진에 맡길 수도 있습니다.

| 컴포넌트        | 고객 응대 Q&A에서 맡는 역할                                                 |
| --------------- | --------------------------------------------------------------------------- |
| Spring AI       | 메시지와 도구 설명을 모델에 전달하고, `ToolCallback`으로 기존 Java 메서드를 호출합니다 |
| Agent Framework | 모델과 도구 사이의 다회차 상호작용을 구성하고, 라우팅·순차 실행·병렬 실행 등의 조합 방식을 제공합니다 |
| Graph Core      | 노드 간 의존 관계에 따라 작업을 실행하고, 상태 업데이트와 체크포인트를 관리합니다 |

![캡슐화된 Agent와 직접 정의한 워크플로 모두 Graph Core가 실행하며, Spring AI는 모델 호출과 도구 지원을 제공합니다](../../images/oss/github/javaguide/ai/framework/agent-framework-graph-core.webp)

이는 Python에서 [LangChain의 Agent가 LangGraph 위에 구축되는 것](./langchain.md#langchain이-있는데-언제-langgraph가-더-필요할까)과 비슷한 면이 있습니다. Spring AI Alibaba에서는 두 가지 방식을 조합해서 쓸 수도 있습니다. 전체 워크플로는 직접 오케스트레이션하고, 그중 한 노드에서만 `ReactAgent`를 사용하는 식입니다.

아래에서는 [Spring AI Alibaba 2.1.0.1](https://github.com/alibaba/spring-ai-alibaba/releases/tag/v2.1.0.1)을 예로 설명합니다. 이 버전은 Spring AI 2.1.0에 대응합니다. 두 프로젝트의 버전 번호는 각자 따로 관리되므로, 소스 코드를 읽을 때는 [버전 대응 관계](https://java2ai.com/docs/versions/)에 유의하세요.

## ReactAgent는 어떻게 동작할까요?

`ReactAgent`라는 이름의 ReAct는 [Reasoning과 Acting](../agent/agent-basis.md)을 가리킵니다. 모델이 현재 정보를 바탕으로 다음에 무엇을 할지 결정하고, 프로그램이 실행한 뒤 그 결과를 모델에 돌려줍니다. 새로운 정보를 받은 모델은 도구를 계속 호출해야 하는지 다시 판단합니다.

사용자가 "주문 A의 이어폰 왼쪽에서 소리가 안 나는데 교환되나요?"라고 물었다고 해 봅시다. 그래프를 따라가며 모델과 주문 조회 도구가 어떻게 협력하는지 살펴보겠습니다.

### 하나의 Agent에는 어떤 노드가 있을까요?

[ReactAgent의 소스 코드](https://github.com/alibaba/spring-ai-alibaba/blob/v2.1.0.1/spring-ai-alibaba-agent-framework/src/main/java/com/alibaba/cloud/ai/graph/agent/ReactAgent.java#L361-L439)를 열어 보면, `StateGraph`를 생성할 때 모델을 호출하는 `AgentLlmNode`를 추가합니다. 사용 가능한 도구가 있으면 도구를 실행하는 `AgentToolNode`도 추가합니다.

쇼핑몰의 교환 규정이 이미 모델에 제공되어 있고, 주문을 한 번 조회하면 답할 수 있다고 가정합니다. 이번 실행 과정은 다음과 같이 단순화할 수 있습니다.

| 거치는 노드 | 실행 결과                                  |
| ----------- | ------------------------------------------ |
| 모델 노드   | 주문 A 조회를 요청                         |
| 도구 노드   | 조회를 실행하고 수령 시각 등의 정보를 반환 |
| 모델 노드   | 교환 규정을 종합해 필요한 증빙을 사용자에게 안내 |

첫 번째 행과 세 번째 행은 같은 모델 노드를 거칩니다. 처음 실행할 때 모델은 쇼핑몰의 교환 규정을 알고 있고 사용자가 이어폰에 어떤 문제가 있는지도 말했지만, 주문의 수령 시각은 아직 모릅니다. 두 번째 실행 시점에는 메시지 목록에 조회 요청이 담긴 `AssistantMessage`와 조회 결과가 저장된 `ToolResponseMessage`가 추가되어 있습니다.

일반적인 도구 호출 흐름에서는 모델 응답에 도구 호출 요청이 있으면 도구 노드로 이동합니다. 도구 결과를 모델이 처리해야 하면 다시 모델 노드로 돌아갑니다. 모델이 최종 답변을 바로 내놓으면 이번 루프는 종료할 수 있습니다. 도구에 결과를 바로 반환하도록 설정했다면, 그 뒤의 모델 호출 한 번을 생략할 수도 있습니다.

![모델 노드가 도구 요청을 내면 그래프가 도구 노드를 스케줄링해 실행하고, 조회 결과가 메시지에 기록된 뒤 같은 모델 노드로 돌아가 최종 답변을 얻으면 종료됩니다](./images/spring-ai-alibaba/react-agent-graph.svg)

최종 응답만 필요하다면 `agent.call(...)`을 사용하면 되며, `AssistantMessage`가 반환됩니다. 실행이 끝난 뒤 상태에 어떤 데이터가 있는지 보고 싶다면 `agent.invoke(...)`를 사용하며, `Optional<OverAllState>`가 반환됩니다. 예를 들어 고객 응대가 엉뚱한 주문을 조회했다고 사용자가 말한다면, 상태에 저장된 메시지를 확인해 모델이 어떤 주문의 조회를 요청했는지, 도구가 무엇을 반환했는지 대조해 볼 수 있습니다.

### ChatClient도 이미 도구를 호출할 수 있는데, 왜 도구 노드가 따로 있을까요?

Spring AI 2.x의 `ChatClient`를 단독으로 사용할 때는, 기본으로 등록되는 [ToolCallingAdvisor](./spring-ai.md#도구-호출은-어떻게-구현됩니까)가 도구를 실행하고 그 결과를 모델에 돌려줍니다.

주문 조회는 바로 실행해도 되지만, 교환 신청 제출은 먼저 사용자의 확인을 받아야 합니다. 모델 노드 안의 `ChatClient`가 이미 "교환 신청이 완료되었습니다"를 반환해 버렸다면, 다음 노드가 사용자에게 "제출하시겠습니까?"라고 묻는 것은 너무 늦습니다.

[AgentLlmNode가 요청을 구성하는 코드](https://github.com/alibaba/spring-ai-alibaba/blob/v2.1.0.1/spring-ai-alibaba-agent-framework/src/main/java/com/alibaba/cloud/ai/graph/agent/node/AgentLlmNode.java#L562-L582)를 보면, 도구 호출 Advisor의 자동 등록을 끄고 기본 요청 구현에서는 `ToolAdvisor`를 제거합니다. 모델은 도구 설명을 정상적으로 받고 호출을 요청할 수 있습니다. **요청을 받은 뒤 언제 도구를 실행할지는 그래프가 제어합니다.**

예를 들어 특정 라운드에서는 주문 조회만 허용하고 싶다면, 애플리케이션이 이번에 모델에 제공하는 도구를 조회 범위로 제한할 수 있습니다. 이 버전의 `ReactAgent`는 [Advisor가 처리한 실제 요청](https://github.com/alibaba/spring-ai-alibaba/releases/tag/v2.1.0.0)을 기준으로 이번에 사용 가능한 도구를 결정합니다. Agent를 생성할 때 신청 제출 도구를 등록했다고 해서 매 라운드마다 그 도구를 호출할 수 있는 것은 아닙니다.

### Hook과 Interceptor는 어떻게 다를까요?

Agent가 특정 단계까지 실행되었을 때 상태를 점검하려면 Hook을 사용할 수 있습니다. 호출 한 번을 실행할지 여부나 실패한 뒤 재시도할지 여부를 제어하려면 Interceptor를 사용할 수 있습니다.

**Hook(훅)은 Agent나 모델의 실행 전후에 그래프 실행에 참여할 수 있습니다.** 예를 들어 `AgentHook`은 Agent에 진입할 때 자료를 준비하고 종료할 때 결과를 검사할 수 있습니다. `ModelHook`은 모델을 호출하기 전후마다 상태를 점검할 수 있습니다. 앞의 Q&A에서는 애프터서비스 Agent에 한 번만 진입했지만 모델 노드는 두 번 거쳤습니다. 전체 작업에서 모델을 최대 5번까지만 호출하도록 허용하려면 `ModelCallLimitHook`으로 제한할 수 있습니다.

**Interceptor(인터셉터)는 구체적인 호출 한 번을 감쌀 수 있습니다.** 예를 들어 `ToolInterceptor`는 조회 요청을 받아 `handler.call(request)`로 도구를 실행합니다. 조회가 타임아웃되었다면 여기서 재시도 여부를 판단할 수 있습니다. 또 다른 자주 쓰는 `ModelInterceptor`는 모델을 호출하기 전에 이번 요청을 조정하고, 결과를 받은 뒤 후처리를 할 수 있습니다.

모델이 같은 주문을 반복해서 조회하려 하는 것이 걱정된다면, Agent를 생성할 때 `toolCallLimits(3, 10)`으로 [한 라운드 안의 도구 호출 횟수](https://java2ai.com/docs/frameworks/agent-framework/tutorials/agents/)를 제한할 수 있습니다. 여기서 3은 도구별 호출 상한이고, 10은 모든 도구를 합친 호출 상한입니다. 모델이 한 번의 응답으로 여러 도구 요청을 낼 수 있으므로, 이 두 숫자를 모델의 호출 횟수로 여기면 안 됩니다.

## 그래프의 노드들은 어떻게 데이터를 공유할까요?

주문 조회 노드는 수령 시각을 반환하고, 규정 조회 노드는 정책 원문을 반환합니다. 다음 노드가 이 두 자료로 교환 가능 여부를 판단하려면, 바로 앞 노드의 반환값만으로는 부족합니다.

### StateGraph와 OverAllState는 어떻게 다를까요?

**`StateGraph`는 그래프에 어떤 노드가 있는지, 노드 사이를 어떻게 이동하는지, 각 필드의 업데이트를 어떻게 병합하는지를 기술합니다. `OverAllState`는 실행 과정에서 각 노드가 사용할 데이터를 저장합니다.**

예를 들어 주문 조회 노드는 주문 번호를 받아 수령 시각을 조회한 뒤, 이 항목 하나만 업데이트로 반환할 수 있습니다.

```java
return Map.of("signedAt", signedAt);
```

정책 검색 노드도 자신이 찾은 내용만 반환합니다.

```java
return Map.of("policy", policy);
```

프로그램은 `addNode`로 노드를 등록하고, `addEdge`로 고정된 실행 순서를 선언하며, 상태에 따라 다음 단계를 선택해야 할 때는 조건 엣지를 추가할 수 있습니다. `compile()`을 호출하면 `CompiledGraph`를 얻습니다. 그래프가 실제로 실행되면 두 노드의 업데이트가 상태로 병합되고, 이후 노드는 `signedAt`과 `policy`를 모두 읽을 수 있습니다.

### 두 노드가 모두 answer를 반환하면 어떻게 될까요?

집계 노드가 교환 답변과 영수증 답변을 모두 받게 하는 가장 간단한 방법은 두 노드가 서로 다른 필드에 쓰게 하는 것입니다. 둘 다 `Map.of("answer", ...)`를 반환한다면, 두 답변이 모두 남을지는 `answer`의 병합 규칙에 달려 있습니다.

Spring AI Alibaba에서는 [KeyStrategy](https://java2ai.com/docs/frameworks/graph-core/core/core-library/)로 상태 필드마다 서로 다른 병합 규칙을 지정할 수 있습니다.

- **ReplaceStrategy**는 새 값으로 기존 값을 대체합니다. 사용자가 이번 교환의 수령 주소를 수정했다면, 이후 제출할 때는 새 주소를 써야 합니다.
- **AppendStrategy**는 새로 추가된 내용을 리스트에 덧붙입니다. 사용자가 고장 사진을 한 장 더 제출했다면, 그 사진 정보만 돌려주면 됩니다.
- 이미 신청 번호가 있어서 같은 번호의 진행 상황 업데이트는 병합하고 다른 번호의 신청은 분리해야 한다면, `KeyStrategy`를 직접 구현할 수 있습니다.

`ReactAgent`를 예로 들면, 그 [`messages` 필드](https://github.com/alibaba/spring-ai-alibaba/blob/v2.1.0.1/spring-ai-alibaba-agent-framework/src/main/java/com/alibaba/cloud/ai/graph/agent/ReactAgent.java#L816-L828)는 `MessageIdStrategy`를 사용합니다. 메시지 ID가 없는 메시지는 추가되고, 같은 메시지 ID를 가진 메시지는 원래 위치에서 갱신됩니다. 우리가 직접 지정한 `outputKey`에 대응하는 필드는 기본적으로 대체 전략을 사용합니다.

먼저 교환 답변을 쓰고 그다음 영수증 답변을 쓴다고 가정해 봅시다. 아래 세 가지 방식에서는 집계 노드가 읽는 내용이 각각 다릅니다.

![교환 후 영수증 순으로 쓸 때, answer를 대체하면 영수증 답변만 남고, 리스트에 추가하면 두 답변이 모두 보존되며, 따로 기록하면 필드별로 각자의 답변을 꺼낼 수 있습니다](../../images/oss/github/javaguide/ai/framework/state-answer-write-strategies.webp)

왼쪽은 대체 전략으로, 나중에 쓴 영수증 답변이 교환 답변을 덮어썼습니다. 쓰는 순서가 반대였다면 남는 것은 교환 답변입니다. 가운데 리스트는 두 답변을 모두 보존하지만, 집계할 때 각각의 출처를 구분해야 합니다. 이때 가장 간단한 방법은 오른쪽처럼 두 Agent에 각각 `outputKey`를 설정하는 것입니다. 집계할 때 `returnAnswer`와 `invoiceAnswer`로 꺼내면 됩니다.

Python의 LangGraph를 써 본 적이 있다면 [Reducer](./langgraph.md#reducer는-상태를-어떻게-병합하나요)가 떠오를 수 있습니다. 둘 다 어떤 필드가 업데이트를 받았을 때 어떻게 병합할지 지정할 수 있습니다. 다만 위에서 말한 덮어쓰기에는 두 업데이트가 순서대로 기록된다는 전제가 있습니다. LangGraph에서는 같은 실행 스텝 안에서 두 노드가 병합 규칙이 지정되지 않은 일반 필드를 동시에 업데이트하면 프레임워크가 곧바로 오류를 냅니다.

### 상태에 기록된 데이터를 모델이 모두 볼 수 있을까요?

그렇지 않습니다. 그래프에 사용자의 배송 주소, 주문 번호, 고장 사진, 영수증 항목명이 들어 있다고 합시다. 영수증 문의에 답하는 모델은 보통 이어폰의 고장 사진이 필요하지 않습니다.

모델에 보낼 요청을 구성할 때는 `instruction`에서 필요한 필드를 참조할 수 있습니다. 예를 들어 앞선 노드가 교환 규정을 `policy`에 저장했다면, 뒤의 Agent는 `"请根据以下规定回答换货问题：{policy}"`(다음 규정에 따라 교환 문의에 답해 주세요: {policy})를 작업 지시로 사용할 수 있습니다. 프레임워크는 이 지점까지 실행되었을 때 비로소 상태의 값을 가져와 채워 넣습니다.

여기서는 하위 Agent가 상위 흐름의 메시지를 상속하는지도 확인해야 합니다. "영수증 문제를 처리해 주세요"라는 한 문장만 써 주었더라도, 원래 대화에 배송 주소가 들어 있다면 모델이 여전히 볼 수 있습니다. 모델이 읽을 수 있는 내용을 제한해야 한다면, 실제로 전달되는 메시지와 도구 권한을 점검해야 합니다. 더 자세한 내용은 [멀티 Agent 간의 통신과 상태 공유 방법](../agent/multi-agent.md#agent-사이에서는-어떻게-통신하고-상태를-공유해야-하는가)을 참고하세요.

## 여러 Agent는 어떻게 협업할까요?

쇼핑몰의 애프터서비스와 영수증 업무에는 각각 고유한 지식 베이스와 도구가 있어서, 애프터서비스 Agent와 영수증 Agent를 따로 구성했습니다. 사용자가 고객 응대에 다음과 같은 메시지를 남겼다고 해 봅시다.

> 이어폰 왼쪽에서 소리가 안 나는데 교환되나요? 그리고 영수증의 구매자 명의도 잘못 적혀 있는데, 어떻게 고치나요?

Agent를 하나만 고르면 사용자의 두 질문 중 하나가 누락됩니다. 그렇다고 사용자가 다음에 영수증만 물었을 때 애프터서비스 Agent를 또 한 번 돌릴 필요도 없습니다. 이번 메시지의 내용에 따라 작업을 누구에게 나눠 줄지 결정할 수 있습니다.

![고정된 흐름과 런타임에 작업을 동적으로 분배하는 방식의 차이](../../images/oss/github/javaguide/ai/agent/multi-agent-static-vs-dynamic-orchestration.webp)

### 한 번 라우팅하면 Agent를 하나만 고를 수 있나요?

반드시 그렇지는 않습니다. `LlmRoutingAgent`로 작업을 분배하고, 두 하위 Agent의 이름이 각각 `returns`와 `invoice`라고 가정합니다. 이들의 `description`에는 각자 어떤 문제를 처리할 수 있는지 설명되어 있습니다.

```java
var router = LlmRoutingAgent.builder()
    .name("support")
    .model(model)
    .subAgents(List.of(returns, invoice))
    .build();
```

사용자 메시지를 받으면 기본 라우팅 노드는 선택 가능한 Agent의 이름과 역할을 모델에 알려 주고, 관련 있는 Agent를 고르게 하면서 각 Agent에 구체적인 질문을 배정하게 합니다. 예를 들어 모델은 다음과 같은 결과를 반환할 수 있습니다.

```json
{
  "agents": [
    {
      "agent": "returns",
      "query": "이어폰 왼쪽에서 소리가 안 나는데 교환되나요?"
    },
    {
      "agent": "invoice",
      "query": "영수증의 구매자 명의가 잘못 적혀 있는데, 어떻게 고치나요?"
    }
  ]
}
```

[RoutingNode](https://github.com/alibaba/spring-ai-alibaba/blob/v2.1.0.1/spring-ai-alibaba-agent-framework/src/main/java/com/alibaba/cloud/ai/graph/agent/flow/node/RoutingNode.java#L124-L145)는 모델이 고른 이름이 등록된 하위 Agent와 대응되는지 검사합니다. 위의 두 이름은 모두 찾을 수 있으므로, 쪼개진 두 질문을 각각 `returns_input`과 `invoice_input`에 넣고 `MultiCommand`로 다음에 실행할 노드를 지정합니다.

예를 들어 영수증 Agent는 다음과 같이 선언할 수 있습니다.

```java
var invoice = ReactAgent.builder()
    .name("invoice")
    .description("영수증 관련 문제를 처리합니다")
    .instruction("{invoice_input}을(를) 처리해 주세요")
    .model(model)
    .outputKey("invoiceAnswer")
    .build();
```

`description`은 라우팅 모델이 보고 Agent를 고르라고 있는 것입니다. `instruction`은 영수증 Agent가 실행될 때 사용하는 것으로, 안의 플레이스홀더가 자신에게 배정된 질문으로 치환됩니다. `outputKey`는 Agent가 답변을 마친 뒤에야 쓰이며, 후속 노드는 이 이름으로 답변을 찾습니다.

### 두 Agent 모두 실행됐는데, 답변이 하나 빠진 이유는?

사용자에게는 교환 안내만 전달되었습니다. 호출 기록을 열어 보면 영수증 Agent도 분명히 영수증 수신 정보(抬头) 수정 경로를 안내하는 답변을 만들었습니다. 이 답변은 어느 단계에서 사라진 것일까요?

여기서는 모의 `ChatModel`로 라우팅 결과와 두 하위 Agent의 답변을 고정했습니다. 호출 횟수를 정확히 세기 위해 두 하위 Agent 모두 모델을 한 번만 호출해서 답변하도록 했고, 전체 과정에서 도구 호출이나 재시도는 없습니다.

먼저 A/S Agent에 `outputKey("returnAnswer")`를 설정한 뒤, 몇 가지 경우로 나누어 `router.invoke(...)`의 실행 결과를 살펴보겠습니다.

| 라우팅 및 출력 설정                                 | 모델 호출 횟수 | 최종 답변           |
| --------------------------------------------------- | -------------- | ------------------- |
| A/S만 선택                                          | 2회            | 교환 안내만 있음    |
| 둘 다 선택, 영수증 Agent에 `outputKey` 미설정         | 3회            | 교환 안내만 있음    |
| 둘 다 선택, 각각 서로 다른 `outputKey` 설정         | 4회            | 교환·영수증 안내 모두 |

**양쪽에서 각각 모델을 한 번씩 호출하고 라우팅에 한 번 썼으니 총 3회입니다. 마지막 줄의 4번째 호출은 어디서 나온 것일까요?**

[RoutingMergeNode의 구현](https://github.com/alibaba/spring-ai-alibaba/blob/v2.1.0.1/spring-ai-alibaba-agent-framework/src/main/java/com/alibaba/cloud/ai/graph/agent/flow/node/RoutingMergeNode.java#L88-L135)을 보면 바로 이해됩니다. 라우팅 분기 실행이 끝나면 취합 노드가 하나 더 있습니다. 이 노드는 이번에 선택된 하위 Agent를 순회하면서 각자의 `outputKey`를 꺼내고, 상태에서 해당 답변을 찾습니다.

유효한 답변이 하나만 들어오면 그 답변을 그대로 결과로 반환합니다. 여러 개가 들어오면 사용자의 원래 질문과 각 Agent의 답변을 함께 모델에 보내 하나의 답변으로 정리하게 합니다. 여기서 추가되는 것이 4번째 호출입니다.

두 번째 행에서는 영수증 Agent가 분명히 답변했는데도 취합 노드가 그 `outputKey`를 찾지 못해 순회 중에 건너뜁니다. 손에 남는 답변은 교환 안내 하나뿐이므로, 마지막 모델 호출도 생략됩니다.

![A/S와 영수증이 모두 실행된 뒤, 취합 노드가 outputKey로 답변을 읽는 과정. 영수증 출력 키가 없으면 교환 답변만 가져옴](./images/spring-ai-alibaba/routing-output-keys.svg)

따라서 답변이 하나 빠졌을 때는 `OverAllState`의 세 필드를 따라가며 확인하면 됩니다. 먼저 `invoice_input`에 영수증 Agent에게 분배된 질문이 있는지 보고, 다음으로 `invoiceAnswer`에 그 Agent가 생성한 답변이 있는지 보고, 마지막으로 `merged_result`에 그 답변이 합쳐졌는지 봅니다.

앞의 두 항목이 모두 있고 취합 모델에 보낸 메시지에도 두 자료가 실제로 들어 있었는데도 최종 결과에 하나가 빠졌다면, 그때 취합 모델이 내용을 누락했는지 점검하면 됩니다.

### LlmRoutingAgent와 ParallelAgent는 무엇이 다른가?

두 방식 모두 병렬로 실행할 수 있지만, 차이는 **어떤 작업을 실행할지 누가 결정하느냐**에 있습니다. `LlmRoutingAgent`는 사용자의 질문을 보고 모델이 하나 이상의 하위 Agent를 고릅니다.

쇼핑몰 규정상 모든 교환 신청에서 두 가지를 반드시 확인한다고 해 봅시다. 상품이 교환 조건에 맞는지, 수령 주소가 배송 가능 지역인지입니다. 두 검사를 모두 해야 한다면 모델을 한 번 호출해서 고를 필요가 없습니다. `ParallelAgent`로 고정된 병렬 작업을 구성하면 됩니다. 두 검사가 이미 만들어진 Java 메서드라면 비즈니스 코드에서 직접 병렬 조회해도 됩니다.

또 다른 차이가 있습니다. `ParallelAgent`에 취합 결과용 `outputKey`를 설정하면, [기본 병합 전략](https://github.com/alibaba/spring-ai-alibaba/blob/v2.1.0.1/spring-ai-alibaba-agent-framework/src/main/java/com/alibaba/cloud/ai/graph/agent/flow/agent/ParallelAgent.java#L343-L354)이 하위 Agent들의 결과를 하나의 Map으로 정리합니다. 두 결과를 받은 뒤 모델을 다시 호출해 문장을 다듬을지는 우리가 정할 수 있습니다. 앞에서 계산한 4회 호출은 다른 오케스트레이션 방식으로 바꾸면 성립하지 않을 수 있습니다.

앞서 일반 그래프 노드들이 모두 `answer` 필드에 쓰면 어떻게 되는지 다뤘습니다. 두 `ReactAgent`를 `ParallelAgent`에 넘기면서 둘 다 `outputKey("answer")`를 명시하면 실행 단계까지 가지도 못합니다. `ParallelAgent`는 빌드 시점에 [출력 키 중복을 검사](https://github.com/alibaba/spring-ai-alibaba/blob/v2.1.0.1/spring-ai-alibaba-agent-framework/src/main/java/com/alibaba/cloud/ai/graph/agent/flow/agent/ParallelAgent.java#L275-L297)하고, 충돌이 있으면 곧바로 예외를 던집니다.

### 병렬로 처리할 수 있는 질문도, 질문 방식이 바뀌면 여전히 병렬일까?

한 작업이 다른 작업의 결과를 필요로 하는지 살펴봐야 합니다. 두 Agent가 각자 자료를 조회할 수 있더라도, 둘 중 하나가 먼저 판단을 끝내야 하는 경우가 있습니다.

사용자가 "이 이어폰이 반품만 가능하다면 이미 발행한 영수증은 어떻게 되나요? 교환이 가능하다면 영수증을 다시 발행해야 하나요?"라고 물었다고 해 봅시다.

두 경우 각각의 규정만 설명하면 된다면 두 Agent가 나뉘어 조회할 수 있습니다. 하지만 사용자가 알고 싶은 것이 **내 주문은 이제 어떻게 해야 하는가**라면, 영수증 Agent는 최종적으로 반품으로 갈지 교환으로 갈지를 먼저 알아야 합니다.

이때는 `SequentialAgent`로 순서대로 실행해서, A/S Agent가 먼저 처리 방안을 상태에 쓰고 영수증 Agent가 작업 지시를 통해 그 방안을 참조하게 할 수 있습니다. 방안이 아직 정해지지 않았다면 상담원은 두 경우를 나누어 설명해야 합니다.

고정된 규칙이 "먼저 처리 방안을 확정해야 한다"이고 이후 어느 경로로 갈지가 방안의 내용에 달려 있다면, 그래프의 조건부 엣지를 직접 사용해도 됩니다. 더 많은 조합 방식은 [공식 멀티 Agent 문서](https://java2ai.com/docs/frameworks/agent-framework/advanced/multi-agent/)와 [《멀티 Agent에는 어떤 오케스트레이션 패턴을 선택해야 할까》](../agent/multi-agent.md#멀티-agent에는-어떤-오케스트레이션-패턴을-선택해야-하는가)를 참고하세요.

## Agent를 멈추고 사용자 확인을 기다리게 하려면?

도구를 실행하기 전에 [HumanInTheLoopHook](https://java2ai.com/docs/frameworks/agent-framework/advanced/human-in-the-loop/)으로 어떤 작업에 확인이 필요한지 검사하고, 체크포인트로 일시 중지된 시점의 진행 상황을 저장할 수 있습니다.

사용자가 상담원의 답변을 읽고 이어서 말합니다. "그럼 교환 신청을 제출해 주시고, 영수증이 지금 어떤 상태인지도 확인해 주세요."

이번에는 하나의 `ReactAgent`로 처리합니다. 모델이 같은 응답 안에서 영수증 조회와 교환 신청 제출을 요청하며, 승인이 필요한 것은 신청 제출뿐입니다.

### 신청 제출만 막았는데, 왜 영수증 조회까지 되지 않았을까?

이 Hook이 검사하는 대상은 같은 모델 응답에 담긴 요청 전체입니다. 도구 노드는 아직 실행 차례가 오지 않았으니 영수증 조회도 당연히 시작되지 않았습니다.

체크포인트 저장소와 이 Hook을 설정하고, 모의 모델이 이 두 도구 요청을 한 번에 내도록 한 뒤 두 Java 메서드의 호출 횟수를 각각 집계합니다.

| 관찰 시점                                 | 영수증 조회 | 교환 신청 제출 |
| ----------------------------------------- | --------- | -------------- |
| 애플리케이션이 확인 대기 요청을 받았을 때 | 0회       | 0회            |
| 사용자가 동의하고 Agent가 재개해 이번 호출을 마쳤을 때 | 1회       | 1회            |

앞서 언급했듯이, 모델 노드가 도구 호출 요청이 담긴 `AssistantMessage`를 받으면 그래프가 도구 노드 실행을 예약합니다. 이 Hook은 그 사이에서 승인 요건을 검사합니다. **같은 도구 호출 배치 안에 사람의 확인이 필요한 항목이 하나라도 있으면 배치 전체가 일시 중지됩니다.**

여기서 "한 배치"란 같은 Agent가 모델의 한 번의 응답에서 받은 도구 요청을 가리킵니다. 앞에서처럼 교환 문의와 영수증 문의를 두 하위 Agent에 따로 맡겼다면, 두 Agent는 각자의 실행 과정을 가지므로 이 표만 보고 한쪽이 일시 중지되었으니 다른 쪽도 시작하지 않았을 것이라고 추론할 수는 없습니다.

모델이 한 번에 두 요청을 내더라도 프레임워크가 다르면 실행 결과가 달라질 수 있습니다. [OpenAI Agents SDK의 예시](./openai-agents-sdk.md#같은-턴의-다른-도구는-승인이-필요-없는데-실행되었을까요)에서는 신청 제출이 아직 승인을 기다리는 중인데 조회 함수는 이미 실행이 끝나 있습니다.

사용자가 확인 버튼을 누르기 전에 영수증 상태를 보여 주고 싶다면, 영수증 조회를 이 배치의 첫 번째로 옮기는 것만으로 충분할까요?

![교환 확인 전에는 같은 배치의 영수증 조회와 교환 제출이 모두 실행되지 않았고, 미리 따로 조회하면 영수증 상태를 이미 받아 올 수 있음](../../images/oss/github/javaguide/ai/framework/approval-tool-batch.webp)

왼쪽은 같은 배치 안의 요청 순서만 바꾼 경우로, 승인 시점에 도구 노드가 아직 실행을 시작하지 않았습니다. 오른쪽은 조회를 앞 단계로 따로 분리한 경우로, 사용자가 교환을 확인할 때는 영수증 상태가 이미 조회되어 있습니다.

### 사용자가 내일에야 동의를 누르면, 어떻게 이어서 실행할까?

실행할 때마다 `RunnableConfig`에 안정적인 `threadId`를 전달할 수 있습니다. 그래프는 [Saver로 체크포인트를 저장](https://java2ai.com/docs/frameworks/graph-core/core/persistence/)해 그 시점의 상태와 실행 진행 상황을 기록합니다. 애플리케이션이 재시작된 뒤에도 이어서 실행하려면 영속화된 저장소를 써야 합니다. `MemorySaver`의 기록은 프로세스가 종료되면 사라집니다.

애플리케이션이 `invokeAndGetOutput`으로 `InterruptionMetadata`를 받으면, 이번 실행이 사람의 확인을 기다리며 멈췄다는 것을 알 수 있습니다. 세션의 `threadId` 외에도 이번 중단의 ID와 승인 대기 중인 각 호출의 ID를 저장해야 합니다. 사용자가 동시에 두 주문에 대해 교환 신청을 제출했다고 가정하면, 도구 이름만으로는 어느 건에 동의한 것인지 구분할 수 없습니다.

사용자가 결정을 내리면 애플리케이션은 그의 신원, 주문, 신청 내용을 확인한 뒤 승인 대기 중인 각 호출에 해당하는 결정을 제공합니다. 원래의 `threadId`를 그대로 사용해 `addHumanFeedback`으로 이 결정들을 담고, 빈 입력으로 실행을 재개합니다. 승인된 호출은 계속 실행되고, 거부된 호출은 건너뛰며, 거부 사유는 결과로 모델에 돌려줄 수 있습니다.

**그래프의 특정 노드 앞에 직접 중단점을 설정한 경우에도 도구 승인 결과를 제출해야 할까요?**

그렇지 않습니다. 예를 들어 그래프가 교환 주문서를 생성하기 전에 멈추고 사용자가 수령 주소를 보충하기를 기다린다고 합시다. Graph Core의 `updateState`로 새 주소를 쓴 뒤, 그것이 반환한 설정에서 `withResume()`을 호출하면 그래프가 중단된 지점부터 이어서 실행됩니다. 같은 `threadId`를 유지한 채 새 메시지를 바로 전달하면 입구에서부터 새로운 실행이 시작됩니다.

똑같이 `threadId`로 체크포인트를 찾더라도, 프레임워크에 무엇을 전달해야 하는지는 지난번에 어디서 멈췄느냐에 달려 있습니다.

| 지난번에 어디서 멈췄나?                          | 이번에 해야 할 일                                                  |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| `HumanInTheLoopHook`이 도구 요청을 막았다        | `addHumanFeedback`으로 해당 승인 결정을 제출하고 빈 입력으로 재개  |
| 그래프가 교환 주문서 생성 전에 멈춰 주소 보충을 기다린다 | `updateState`로 주소를 쓰고, 반환된 설정에서 `withResume()` 호출 |
| 지난 문답은 이미 끝났고 사용자가 새 질문을 했다  | 새 메시지를 전달하고 입구부터 새로운 실행 시작                     |

이 세 가지 방식은 마음대로 바꿔 쓸 수 없습니다. 도구가 아직 승인을 기다리는 동안 `withResume()`만 단독으로 호출하면 얻는 것은 여전히 원래의 승인 대기 배치이고, 곧바로 새 대화를 시작하는 것도 거부됩니다.

**사용자가 동의를 눌렀다면 교환 신청은 반드시 성공적으로 생성된 것일까요?** 교환 서비스가 신청 번호를 반환했는지 확인해야 합니다. 신청이 이미 생성되었는데 프로그램이 결과를 저장하기 전에 종료되면, 재개할 때 교환 인터페이스를 다시 호출할 수 있습니다. 첫 제출 전에 비즈니스 신청 번호를 확정해 두고, 교환 서비스가 이 번호로 중복 제출을 식별하게 할 수 있습니다.

Java와 Python 모두 그래프로 진행 상황을 저장하고 사람의 입력을 기다릴 수 있습니다. 재개할 때 프레임워크에 무엇을 전달하는지는 [Spring AI Alibaba Graph와 LangGraph의 API](../agent/workflow-graph-loop.md#프레임워크-개념-대조) 및 [LangGraph의 중단 재개 과정](./langgraph.md#같은-thread_id인데-어디서부터-이어서-실행해야-하는지-어떻게-알까요)을 비교해 보세요.

## 정리

Spring AI 프로젝트에 Spring AI Alibaba를 도입해도 기존의 `ChatModel`과 도구는 그대로 재사용할 수 있습니다. 달라지는 것은 **모델이 도구 요청을 낸 뒤 다음 단계를 누가 조율하느냐**입니다. `ChatClient`에서는 `ToolCallingAdvisor`가 이어서 도구를 실행하게 할 수 있고, `ReactAgent`는 이 단계를 그래프가 제어하므로 도구 노드에 들어가기 전에 멈추고 사용자 확인을 기다릴 수 있습니다.

여러 Agent가 협업할 때 저는 먼저 작업을 누가 분배하는지를 보고, 그다음 결과가 어디에 기록되는지를 봅니다. 앞의 영수증 문제에서는 라우팅이 올바른 대상을 골랐고 영수증 Agent도 답변했지만, 취합 노드가 그 답변을 가져오지 못하면 사용자가 최종적으로 보는 것은 여전히 교환 안내뿐이었습니다.
