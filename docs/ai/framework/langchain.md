---
title: "LangChain 핵심 개념과 동작 원리"
description: LangChain이 Runnable로 프롬프트, 모델, 출력 파서를 조합하는 방식을 소개하고, Chain과 Agent의 차이, 도구 호출 루프와 미들웨어의 동작 원리, 그리고 세션 메모리·검색·구조화된 출력의 역할을 설명합니다.
category: AI 애플리케이션 개발
tag:
  - LangChain
  - Python
  - AI Agent
head:
  - - meta
    - name: keywords
      content: LangChain,LangGraph,create_agent,Runnable,LCEL,ToolMessage,ToolRuntime,Agent Loop,Middleware,Pydantic,구조화된 출력,RAG
---

Python 버전 LangChain의 코드를 보다 보면 이런 코드를 본 적이 있을 것입니다.

```python
chain = prompt | model | parser
```

Linux 파이프를 써 본 분이라면 `|`가 익숙할 것입니다. 앞 명령의 출력을 파이프를 통해 뒤 명령에 넘겨 처리할 수 있습니다. 위 코드의 `|`도 비슷한 역할을 합니다.

다만 LangChain으로 Agent를 개발할 때는 보통 모델과 도구를 `create_agent`에 넘깁니다. 어떤 도구를 먼저 쓸지, 쓰고 나서 계속 조회할지는 코드를 작성하는 시점에 정해 둘 수 없는 경우가 많습니다.

**LangChain이라는 이름의 Chain(체인)은 무엇을 가리킬까요? Agent와는 어떤 차이가 있을까요?**

## LangChain이란?

**[LangChain](https://docs.langchain.com/oss/python/langchain/overview)은 오픈소스 대규모 언어 모델 애플리케이션 개발 프레임워크입니다.** 여러 벤더의 모델에 대해 통일된 호출 인터페이스를 제공하고, 프롬프트 템플릿, 메시지, 도구, 검색기(retriever) 같은 자주 쓰는 컴포넌트를 함께 캡슐화해 둡니다.

여러 컴포넌트를 연결해 앞 컴포넌트의 출력을 뒤 컴포넌트의 입력으로 쓰면 간단한 Chain이 됩니다. 첫머리의 코드는 프롬프트 템플릿, 채팅 모델, 출력 파서를 차례로 연결한 것입니다.

**이 코드를 실행하면 모델이 이미 요청을 받은 걸까요?** 아직 아닙니다. 이 체인을 조립해 두었을 뿐입니다.

### Chain은 어떻게 여러 컴포넌트를 엮을까?

`|`는 먼저 여러 컴포넌트를 순서대로 연결해 두고, `invoke`를 호출할 때 앞 컴포넌트의 출력이 뒤 컴포넌트로 전달됩니다. 아래에서는 Python 버전 LangChain 1.7.0을 기준으로 하며, `langchain-core` 1.9.5와 LangGraph 1.3.5를 함께 사용합니다.

쇼핑몰 주문 서비스가 사용자의 주문 정보를 조회해 `order_info`에 저장해 두었다고 해 봅시다. 대규모 언어 모델이 조회 결과를 사용자가 이해할 수 있는 문장으로 정리하게 하려면, 방금 만든 체인에 주문 정보를 넘기면 됩니다.

```python
data = {"orders": order_info}
reply = chain.invoke(data)
```

첫머리 체인의 `prompt`는 `{orders}` 플레이스홀더가 있는 채팅 프롬프트 템플릿이고, `model`은 채팅 모델이며, `parser`는 `StrOutputParser`를 쓴다고 가정합니다. `chain.invoke(data)`를 한 번 호출하면 이 세 컴포넌트가 차례로 실행됩니다.

- `prompt`는 주문 정보를 템플릿에 채워 넣어 채팅 모델에 넘길 수 있는 입력을 만듭니다.
- `model`은 이 메시지를 바탕으로 응답 하나를 생성합니다. 응답에는 본문 외에 Token 사용량 같은 정보도 들어 있을 수 있습니다.
- `parser`는 응답에서 텍스트를 추출하므로, 최종적으로 얻는 `reply`는 문자열입니다.

타입이 서로 다른 이 객체들을 왜 `|`로 연결할 수 있을까요? 모두 [Runnable](https://reference.langchain.com/python/langchain-core/runnables/base/Runnable) 인터페이스를 구현했기 때문입니다. `|`는 이들을 하나의 `RunnableSequence`로 조합합니다. 조합된 객체 자체도 Runnable이므로 계속 다른 것과 조합할 수 있습니다. 이런 작성 방식을 **LangChain Expression Language(LCEL)**라고 합니다.

Runnable은 단일 호출, 배치 처리, 스트리밍 반환에 각각 쓰는 `invoke`, `batch`, `stream` 등의 메서드를 제공합니다. 열 명의 사용자에게 각각 주문 설명을 만들어 주려면 열 개의 입력을 `chain.batch`에 넘기면 됩니다. 그러면 각 입력이 이 체인을 따로따로 한 번씩 거칩니다. 한 사용자의 주문 두 건을 비교하려면 두 주문을 같은 입력에 넣어야 모델이 둘을 동시에 볼 수 있습니다.

### 벤더가 다른 모델을 어떻게 같은 인터페이스로 호출할까?

`model.invoke(messages)`를 단독으로 호출하면, LangChain의 해당 모델 어댑터가 이 [메시지](https://docs.langchain.com/oss/python/langchain/messages)들을 벤더 API가 받아들이는 형식으로 변환하고, 반환 결과를 `AIMessage`로 정리합니다. 덕분에 모델을 바꿔도 애플리케이션은 여전히 `AIMessage.tool_calls`에서 도구 호출 요청을 꺼낼 수 있습니다.

예를 들어 애플리케이션이 모델에게 "조회된 주문 정보만 근거로 답변하라"고 요구하고, 사용자가 "이 두 주문 중 어느 것이 아직 발송되지 않았나요"라고 묻는다고 해 봅시다. 두 문장을 하나의 문자열로 이어 붙이면, 어느 문장이 애플리케이션의 요구인지는 모델이 스스로 구분해야 합니다. 채팅 모델을 쓸 때는 앞 문장을 `SystemMessage`에, 뒤 문장을 `HumanMessage`에 넣을 수 있습니다.

호출 방식이 통일되었더라도 모델의 능력에는 차이가 있습니다. 예를 들어 어떤 모델은 한 응답에서 여러 도구 호출 요청을 낼 수 있지만, 어떤 모델은 한 번에 하나만 낼 수 있습니다.

### Chain과 Agent는 무엇이 다를까?

앞의 Chain과 `create_agent`로 만든 [Agent](../agent/agent-basis.md)는 모두 모델을 호출할 수 있습니다. 차이는 **다음에 무엇을 할지 누가 결정하느냐**에 있습니다.

![순차 체인은 미리 정의된 단계대로 입력을 처리하고, Agent의 모델은 직접 답하거나 도구 실행을 요청할 수 있으며 결과를 받은 뒤 다시 판단합니다](../../images/oss/github/javaguide/ai/framework/chain-and-agent.webp)

왼쪽은 순차 체인입니다. 조건 분기를 추가하더라도 어떤 조건에서 어느 경로로 갈지는 프로그램이 미리 정해 둘 수 있습니다. 오른쪽 Agent는 도구 결과를 받을 때마다 모델이 이를 바탕으로 도구를 계속 호출할지, 바로 답할지 결정할 수 있습니다.

앞의 `prompt | model | parser`에는 전제가 있었습니다. **주문이 이미 조회되어 있다**는 것입니다. 범용 고객 응대는 먼저 사용자가 무엇을 묻는지부터 파악해야 합니다. "보통 며칠 만에 발송되나요"는 규정을 찾아보면 되지만, "제 이어폰은 왜 아직 발송이 안 됐나요"는 주문을 조회해야 할 수 있습니다. 조회해 보니 이미 발송되었다면, 이어서 배송 정보를 조회할 수도 있습니다.

`create_agent`로 Agent를 만들면 LangChain이 "모델 호출 → 도구 실행 → 결과를 모델에 돌려주기"라는 루프를 구성해 줍니다.

## LangChain은 도구를 어떻게 호출할까?

주문 조회 함수를 예로 들면, 먼저 모델이 이 함수를 어떻게 호출하는지 알려 주고, 그다음 프로그램이 호출 요청을 받아 조회를 실행해야 합니다.

### 대규모 언어 모델은 어떤 도구를 쓸 수 있는지 어떻게 알까?

주문을 조회하는 Python 함수를 [Tool(도구)](https://docs.langchain.com/oss/python/langchain/tools)로 선언합니다. `Context`에는 현재 로그인한 사용자의 ID가 있고, `orders`는 쇼핑몰의 주문 서비스라고 가정합니다.

```python
from langchain.tools import ToolRuntime, tool

@tool
def get_order(
    order_id: str,
    runtime: ToolRuntime[Context],
) -> dict:
    """지정한 주문의 발송 상태를 조회합니다."""
    user_id = runtime.context.user_id
    return orders.get(user_id, order_id)
```

LangChain은 함수 이름, docstring, 매개변수 타입 어노테이션으로 도구 설명을 생성할 수 있습니다. 모델이 보는 도구 이름은 `get_order`이고, 용도는 지정한 주문의 발송 상태 조회이며, 문자열 타입의 `order_id`를 제공해야 합니다.

**함수에는 매개변수가 두 개인데, 모델은 왜 하나만 전달하면 될까요?**

`runtime`은 프레임워크가 도구를 실행할 때 주입합니다. 애플리케이션이 로그인 상태에서 얻은 사용자 ID를 이번 호출의 [Context](https://docs.langchain.com/oss/python/langchain/runtime)에 넣어 두면, 도구는 `runtime.context`로 이를 읽습니다. 그러면 사용자가 대화에서 "저는 사용자 10086입니다"라고 말해도 주문 서비스에 전달되는 사용자 ID는 바뀌지 않습니다. 주문 서비스는 이 주문이 현재 사용자의 것인지도 검사해야 합니다.

Java 프로젝트에서 [Spring AI](./spring-ai.md)의 `@Tool`과 `ToolContext`를 쓰는 경우에도 이 두 종류의 매개변수를 나눌 수 있습니다. 주문 번호는 사용자의 질문에서 추출할 수 있지만, 누가 이 주문을 조회할 권한이 있는지는 서버가 확인해야 합니다.

### 모델이 도구 이름을 반환하면 함수가 실행될까?

**모델이 도구 이름과 인자를 내놓았다는 것은 함수 호출을 요청했다는 뜻일 뿐입니다.** 함수가 실제로 실행되는지는 이 메시지를 누가 받느냐에 달려 있습니다. 예를 들어, 한 사용자가 주문 두 건을 함께 조회하려고 합니다.

> 주문 A와 B 중 어느 것이 아직 발송되지 않았나요?

[`bind_tools`](https://docs.langchain.com/oss/python/langchain/models#tool-calling)로 채팅 모델에 도구만 바인딩한 뒤 `invoke`를 호출하면, 모델이 A와 B를 조회하라고 요청하더라도 돌아오는 것은 호출 요청 두 개가 담긴 `AIMessage` 하나뿐입니다. 로컬의 `get_order`는 여전히 프로그램이 직접 실행해야 합니다. 조회가 끝나면 프로그램은 결과를 대응하는 요청과 함께 다시 모델에 보내야 합니다.

도구가 하나뿐이라면 이 몇 단계를 직접 작성하는 것도 어렵지 않습니다. 하지만 배송 조회, 재고 조회, A/S 진행 상황 조회 같은 도구가 더해지면, 요청 파싱, 함수 실행, 결과 반환 코드를 반복해서 쓰게 됩니다. 이 작업은 `create_agent`로 만든 Agent에 맡길 수 있습니다.

아래의 `model`은 도구 호출을 지원하는 원본 채팅 모델이고, `user_id`는 서버가 얻은 현재 사용자 ID입니다.

```python
from langchain.agents import create_agent
from langchain.messages import HumanMessage

question = "주문 A와 B 중 어느 것이 아직 발송되지 않았나요?"
agent = create_agent(
    model,
    tools=[get_order],
    context_schema=Context,
)
result = agent.invoke(
    {"messages": [HumanMessage(question)]},
    context=Context(user_id=user_id),
)
```

주의할 점이 있습니다. `model.invoke`와 `agent.invoke`는 둘 다 `invoke`라는 이름이지만 반환 내용은 다릅니다. 채팅 모델을 직접 호출하면 보통 `AIMessage` 하나를 얻습니다. 위의 Agent는 실행이 끝나면 `messages`가 포함된 상태를 돌려줍니다. `result["messages"]`를 살펴보면 이번 문답이 어떤 단계를 거쳤는지 볼 수 있습니다.

### 같은 도구를 두 번 호출하면 결과를 어떻게 대응시킬까?

호출마다 부여되는 ID로 대응시킵니다. 모델이 한 응답에서 `get_order` 호출을 두 번 요청했다고 가정합니다. 첫 번째 요청은 A를, 두 번째 요청은 B를 조회합니다. 프로그램은 이 두 조회를 병렬로 실행하고, B가 먼저 끝나서 "발송 대기"를 반환합니다. 잠시 뒤 A도 끝나서 "발송 완료"를 반환합니다.

조회 인터페이스가 `status` 필드만 반환하고 주문 번호는 반환하지 않는다면, 프로그램은 각 조회의 ID를 결과와 함께 모델에 돌려주어야 합니다.

먼저 첫 번째 `AIMessage`의 `tool_calls`를 봅시다. 조회와 관련된 필드만 남겼습니다.

```json
[
  {
    "name": "get_order",
    "args": { "order_id": "A" },
    "id": "call_7"
  },
  {
    "name": "get_order",
    "args": { "order_id": "B" },
    "id": "call_8"
  }
]
```

두 요청의 도구 이름은 같지만 호출마다 고유한 ID가 있습니다. 프레임워크는 도구를 실행한 뒤 결과를 [ToolMessage](https://docs.langchain.com/oss/python/langchain/messages#tool-message)로 감싸는데, 여기의 `tool_call_id`가 방금 그 도구 호출의 `id`에 대응합니다.

모의 채팅 모델로 위의 두 요청을 내보내고, 일부러 B가 먼저 끝나게 했습니다. 다음은 이번 실행의 메시지 기록이며, 주문 조회와 무관한 필드는 생략했습니다.

| 메시지 타입  | 메시지 내용                                      |
| ------------ | ------------------------------------------------ |
| HumanMessage | 주문 A와 B 중 어느 것이 아직 발송되지 않았나요?  |
| AIMessage    | `call_7`로 A 조회, `call_8`로 B 조회             |
| ToolMessage  | `call_7` 결과: 발송 완료                         |
| ToolMessage  | `call_8` 결과: 발송 대기                         |
| AIMessage    | B가 아직 발송되지 않았습니다.                    |

보시다시피 B가 먼저 끝났는데도 이번 메시지 목록에서 앞에 놓인 것은 A의 결과입니다. **요청과 결과를 대응시키는 것은 도구 호출 ID이며, 어느 인터페이스가 먼저 반환했는지는 상관이 없습니다.** 이 두 번의 조회가 모두 A를 대상으로 한 것이라 해도, 각각 자신의 호출 요청에 대응시켜야 합니다.

![주문 B가 먼저 끝나 결과가 call_8을 달고, 주문 A가 나중에 끝나 결과가 call_7을 달아, 각각 원래 요청의 ID와 일치함](./images/langchain/tool-call-matching.svg)

이제 두 번째로 모델을 호출할 때 어떤 메시지를 함께 보내야 하는지 봅시다. "발송 완료"와 "발송 대기"만 보내서는 당연히 부족하고, ID가 달린 도구 결과 두 개만 줘도 부족합니다. 앞의 그 `AIMessage`도 있어야 모델이 `call_8`이 당시 어느 주문 번호를 전달했는지(B였다는 것)를 볼 수 있습니다.

만약 고객 응대가 최종적으로 "A는 아직 발송되지 않았습니다"라고 답했다면, 저는 먼저 내용이 "발송 대기"인 그 `ToolMessage`를 확인할 것입니다. 그 `tool_call_id`가 `call_8`인가요? 프로그램이 두 호출의 ID를 반대로 채웠다면, 모델이 받은 메시지를 그대로 따라 답하더라도 주문을 뒤바꾸게 됩니다.

그래서 대화 기록을 직접 관리할 때 최근 메시지 몇 개만 남기다가 하필 도구 호출을 시작한 그 메시지를 삭제하면, 남은 도구 결과는 대응하는 요청을 찾을 수 없게 됩니다. 일부 모델 인터페이스는 이런 요청을 아예 거부합니다. 기록을 잘라낼 때는 [도구 요청과 그에 대응하는 결과를 함께 고려](https://docs.langchain.com/oss/python/langchain/short-term-memory#delete-messages)해야 합니다.

### 도구가 반환한 딕셔너리는 Agent의 상태에 자동으로 기록될까?

기본적으로는 기록되지 않습니다. `get_order`가 반환하는 딕셔너리에 `status`가 들어 있기는 하지만, 주문 조회가 끝난 뒤 `result["status"]`를 바로 읽을 수는 없습니다.

A와 B를 조회해 각각 `ToolMessage` 하나씩을 얻었고, 두 주문의 상태는 이 두 메시지의 `content`에 들어 있습니다. Agent의 상태에서 갱신되는 것은 `messages`입니다. [도구가 반환한 딕셔너리](https://docs.langchain.com/oss/python/langchain/tools#return-an-object)에 `status`가 있다고 해서 같은 이름의 필드가 추가로 생기지는 않습니다.

사용자가 주문 B를 선택했고 이후 노드가 모두 이 주문 번호를 써야 한다면, Agent의 상태에 `selected_order_id` 필드를 정의하고 도구가 [`Command(update=...)`](https://docs.langchain.com/oss/python/langchain/tools#return-a-command)를 반환해 이를 갱신하게 할 수 있습니다. 현재 그래프를 갱신할 때는 `messages`에 이번 호출에 대응하는 `ToolMessage`도 함께 담아야 합니다.

같은 `return {"selected_order_id": "B"}`라도, 이 코드가 [LangGraph의 일반 노드](./langgraph.md#node는-state-전체를-반환해야-하나요)에 있다면 노드가 이 상태 필드에 대한 갱신을 곧바로 커밋합니다.

프로그램은 써야 하지만 모델에게는 필요 없는 정보도 있습니다. 예를 들어 쇼핑몰 규정을 조회할 때 모델은 약관을 읽어야 하고, 페이지는 문서 번호와 페이지 번호로 원문을 열어야 합니다. 약관은 `ToolMessage.content`에, 문서 번호와 페이지 번호는 [`artifact`](https://docs.langchain.com/oss/python/langchain/messages#artifact)에 넣을 수 있습니다. 애플리케이션은 도구 메시지에서 이 두 부분을 모두 읽을 수 있고, `artifact`는 메시지 본문과 함께 모델에 전송되지 않습니다. 구체적인 작성법은 [LlamaIndex에서 인용을 페이지에 전달하는 방법](./llamaindex.md#langchain으로-쿼리-엔진을-호출할-때-인용은-어떻게-페이지에-전달할까요)을 참고하세요.

### 한 번의 질문에 모델은 실제로 몇 번 호출될까?

A와 B를 조회할 때 모델은 첫 라운드에서 조회 요청 두 개를 냈습니다. 두 도구 결과가 모두 돌아온 뒤 두 번째로 모델을 호출해 답변을 냈습니다. 전체 과정에서 **사용자 질문은 1번, 모델 호출은 2번, 도구 실행은 2번**입니다.

이제 `get_order`에 반환 필드를 하나 더 추가해서, 이미 발송된 주문은 운송장 번호를 함께 반환한다고 합시다. 사용자가 묻습니다. "주문 A의 택배가 어디쯤 왔는지 조회해 주세요."

배송 조회 도구는 운송장 번호만 받는다고 가정합니다. 주문 조회와 배송 조회, 도구는 역시 두 번 실행됩니다. 아래 두 경우에서 모델은 각각 몇 번 호출될까요?

![두 주문을 조회할 때 모델은 한 라운드에 요청 두 개를 낼 수 있고, 배송을 조회할 때는 먼저 운송장 번호를 얻어야 하므로 모델 호출이 두 번에서 세 번으로 늘어납니다](../../images/oss/github/javaguide/ai/framework/tool-dependency-rounds.webp)

위의 A와 B 조회에서는 모델이 첫 호출에서 두 세트의 매개변수를 줄 수 있었습니다. 이번에는 아래의 노란색 운송장 번호 라벨을 보세요. 주문을 조회하고 나서야 모델이 두 번째 호출에서 운송장 번호를 얻고 이어서 배송 조회를 요청할 수 있습니다. 배송 정보가 돌아오면 사용자에게 줄 답변을 얻기 위해 **세 번째로 모델을 호출**합니다.

배송을 조회할 때마다 반드시 먼저 주문을 조회해야 한다면, 주문 번호로 배송을 조회하는 도구를 모델에 제공해 두 번의 인터페이스 호출을 도구 내부에서 처리하게 할 수도 있습니다. 업무 인터페이스의 호출 횟수는 그대로인데, 모델 호출은 한 번 줄어듭니다.

## 미들웨어는 어떻게 동작할까?

모델 호출 전후에만 시간을 재면 주문 조회에 걸린 시간이 빠집니다. `agent.invoke` 전후에만 재면, 주문 조회가 느린 건지 모델 응답이 느린 건지 구분할 수 없습니다.

LangChain은 [Middleware(미들웨어)](https://docs.langchain.com/oss/python/langchain/middleware/custom)를 제공해, Agent 실행, 모델 호출, 도구 실행 같은 단계에 자신의 처리 로직을 끼워 넣을 수 있게 합니다.

주문 A, B를 병렬로 조회하는 예로 돌아갑시다. 재시도와 중단이 없다고 가정하고 아래 몇 가지 메서드에 카운터를 달면, 각각 몇 번 실행되는지 볼 수 있습니다.

| 미들웨어 메서드               | 이번 주문 조회에서 무엇을 했나?                  |
| ----------------------------- | ------------------------------------------------ |
| `before_agent`, `after_agent` | 각각 1번 실행, 문답의 시작·종료 시간 기록        |
| `before_model`, `after_model` | 각각 2번 실행, 라운드마다 입력과 응답을 검사     |
| `wrap_model_call`             | 2번 실행, 두 라운드의 모델 호출 시간을 각각 측정 |
| `wrap_tool_call`              | 2번 실행, A와 B의 조회 소요 시간을 각각 기록     |

똑같이 2번 실행되는데, `wrap_model_call`과 `wrap_tool_call`의 시간 측정 결과를 그대로 더해도 될까요? 모델이 먼저 주문 조회 요청을 내고, 두 주문의 조회가 모두 끝나면 답변합니다. 두 번의 모델 호출은 앞뒤로 일어나지만, 그 사이의 두 번의 주문 조회 시간은 겹칠 수 있습니다.

![before_agent와 after_agent가 전체 실행을 감싸고, 두 번의 모델 호출은 각각 모델 미들웨어 한 세트를 거치며, 그 사이에 A와 B를 병렬로 조회할 때 각 도구 호출이 wrap_tool_call을 한 번씩 거칩니다](./images/langchain/middleware-scope.svg)

`before_model`과 `wrap_model_call`은 둘 다 모델을 호출하기 전에 무언가를 할 수 있는데, 무슨 차이가 있을까요?

`before_model`은 모델 노드에 들어가기 전에 상태를 갱신할 수 있습니다. 예를 들어 너무 긴 대화 기록을 요약으로 정리하는 식입니다. `wrap_model_call`은 이번 라운드의 요청과 `handler` 하나를 받아, 이 호출을 어떻게 실행할지 결정할 수 있습니다. 재사용할 수 있는 캐시를 찾았다면 `handler`를 호출하지 않고 바로 반환하면 됩니다. 일시적인 오류가 나서 재시도해야 하면 `handler`를 여러 번 호출할 수도 있습니다.

따라서 `wrap_model_call`이 두 번 실행되었다는 것만으로 모델 벤더가 요청을 두 번 받았다고 단정할 수는 없습니다. 또 다른 예로, 이번 한 번만 모델이 조회된 쇼핑몰 규정을 보게 하고 싶다면, 규정 전문을 채팅 기록에 써 넣을 필요 없이 래핑 메서드에서 이번 라운드의 요청을 수정하면 됩니다.

## 모델은 지난번에 조회한 주문을 기억할까?

사용자가 "B는 아직 발송되지 않았다"는 답변을 듣고 이어서 묻습니다. "그럼 이 주문은 배송지를 변경할 수 있나요?"

이 질문에 답하려면 먼저 "이 주문"이 어느 주문을 가리키는지 파악해야 합니다. 이어서 쇼핑몰이 어떤 경우에 배송지 변경을 허용하는지, 그리고 이 주문이 지금 어느 단계에 있는지도 알아야 합니다.

### 단기 메모리와 장기 메모리는 어떻게 다를까?

단기 메모리는 Agent가 같은 세션 안에서 대화를 이어가게 해 줍니다. 사용자가 세션을 바꿔도 기존 선호를 활용하게 하려면 해당 정보를 따로 저장해 두었다가 필요할 때 다시 읽어 와야 합니다. 이것이 장기 메모리의 한 가지 활용 방식입니다.

`create_agent`로 만든 Agent는 **State(상태)** 에 실행 중 생성된 데이터를 저장합니다. 앞에서 살펴본 `messages`가 상태의 필드 중 하나입니다. 처음 모델을 호출해 받은 도구 요청과 이어서 조회한 발송 상태는 같은 Agent 실행 안에서 모델이 계속 사용할 수 있습니다.

사용자가 메시지를 한 번 더 보내면 프로그램은 `agent.invoke`를 다시 호출합니다. 앞의 코드에는 메모리 설정이 없습니다. 이번에 "그럼 이 주문은 배송지를 변경할 수 있나요"만 전달하면 Agent는 방금 전의 대화를 받을 수 없습니다. 애플리케이션이 이전 메시지를 직접 함께 전달할 수도 있고, Agent에 [체크포인트 저장기 `checkpointer`](./langgraph.md#체크포인트에는-무엇이-저장되나요)를 설정해 같은 `thread_id`로 대화를 이어갈 수도 있습니다. 그러면 프레임워크가 저장된 상태에서 이전 메시지를 찾아옵니다. 이것이 LangChain이 [단기 메모리](https://docs.langchain.com/oss/python/langchain/short-term-memory)를 구현하는 방식 중 하나입니다.

사용자가 새 세션을 열었는데도 상담원이 "한국어로 답변해 주세요"라는 요청을 기억하기를 원한다면, [Store](https://docs.langchain.com/oss/python/langchain/long-term-memory#memory-storage)로 사용자별 선호를 저장해 두고 필요할 때 프로그램이 읽어 오게 할 수 있습니다. 두 세션이 언어 선호는 공유하지만 각자 논의하는 주문은 서로 영향을 주지 않습니다. 이것이 [장기 메모리](../agent/agent-memory.md)의 한 가지 활용 방식입니다.

### 세션 메모리가 있는데 왜 검색이 필요할까?

방금 전의 대화를 보면 "이 주문"이 B를 가리킨다고 추론할 수 있습니다. 하지만 "발송 대기 중인 주문은 배송지를 변경할 수 있는가"는 대화에서 언급된 적이 없습니다.

쇼핑몰에 이런 규정이 있다고 가정해 봅시다. 창고에서 피킹을 시작한 뒤에는 페이지에 여전히 "발송 대기"로 표시되더라도 사용자가 직접 배송지를 수정할 수 없습니다.

이런 질문에는 [RAG(검색 증강 생성)](../rag/rag-basis.md)를 쓸 수 있습니다. 먼저 "그럼 이 주문은 배송지를 변경할 수 있나요"를 "발송 대기 중인 주문은 어떤 경우에 배송지를 수정할 수 있는가"로 보완한 다음 검색기에 넘깁니다. LangChain의 [Retriever](https://docs.langchain.com/oss/python/langchain/retrieval)는 쿼리를 받아 관련 문서 목록을 반환합니다. 문서 본문은 모델이 답변할 때 근거로 삼을 수 있고, 문서의 출처나 시행일 같은 메타데이터는 어느 버전의 규정을 인용했는지 확인하는 데 쓸 수 있습니다.

검색은 배치하는 위치를 달리할 수도 있습니다. 쇼핑몰 규정만 전담해 답하는 어시스턴트라면 매번 먼저 검색한 뒤 답하면 됩니다. 범용 상담 Agent라면 검색을 도구로 감싸서, 발송 상태를 물을 때는 주문만 조회하고 배송지 변경 조건을 물을 때만 규정을 조회하게 할 수 있습니다. 후자의 방식은 검색을 빠뜨릴 수 있으므로, 업무상 반드시 확인해야 하는 조항은 프로그램이 검색을 수행하도록 구성하는 것이 좋습니다.

이제 주문 번호와 규정은 확보했습니다. 하지만 **B의 피킹 상태는 아직 없습니다**. 방금 조회했더라도 사용자가 "주소 수정"을 누르는 시점에는 창고가 이미 피킹을 시작했을 수 있습니다. 최종적으로 변경 가능한지는 주문 서비스가 이번 수정 요청을 처리하면서 판단해야 합니다.

## 구조화된 출력은 모델이 정확하게 답하도록 보장할 수 있을까?

보장할 수 없습니다. 프로그램은 주문 상태가 약속된 몇 가지 값 중 하나인지는 검사할 수 있지만, 상태가 잘못 채워졌는지는 원본 주문을 조회해야 판단할 수 있습니다.

상담 페이지에서 각 주문마다 상태 라벨을 보여 줘야 한다고 가정해 봅시다. 원하는 데이터를 Python의 Pydantic으로 기술할 수 있습니다. 설명을 쉽게 하기 위해 여기서는 발송 상태를 두 가지만 다룹니다.

```python
from typing import Literal
from pydantic import BaseModel

class OrderStatus(BaseModel):
    order_id: str
    status: Literal["발송 대기", "발송 완료"]

class OrderReport(BaseModel):
    orders: list[OrderStatus]
```

채팅 모델을 직접 쓸 때는 먼저 `model.with_structured_output(OrderReport)`로 모델을 감싼 뒤, 반환된 객체의 `invoke` 메서드를 호출하면 됩니다. 파싱에 성공하면 `OrderReport` 객체를 얻습니다.

Agent를 쓸 때는 `create_agent`에 `response_format=OrderReport`를 전달하면 됩니다. 구조화된 결과를 성공적으로 얻은 뒤에는 `result["structured_response"]`에서 이 객체를 꺼냅니다. 여기서는 Pydantic 타입을 직접 전달했으며, LangChain이 모델의 능력에 따라 [구조화된 출력 전략](https://docs.langchain.com/oss/python/langchain/structured-output)을 선택합니다.

- **ProviderStrategy** 는 모델 제공사의 네이티브 구조화 출력 기능을 사용해, 주어진 Schema에 맞춰 데이터를 반환합니다.
- **ToolStrategy** 는 도구 호출 메커니즘을 빌려, 반환할 필드를 도구 파라미터로 기술합니다. 모델이 이 파라미터를 채우면 프레임워크가 파싱하고 검증해 구조화된 결과를 만듭니다.

그래서 호출 기록에서 `OrderReport`라는 이름의 도구 요청이 보이는데도 그런 함수를 작성한 적이 없는 경우가 생깁니다. 이는 도구 호출로 최종 답변을 수집한 것일 뿐, 주문을 다시 조회한 것이 아닙니다.

이 Agent에 주문 조회 도구도 함께 설정했다면 [모델을 바꿀 때 놓치기 쉬운 문제](./ai-framework-selection.md#통일된-모델-인터페이스가-있으면-모델-교체가-쉬워지나요)도 주의해야 합니다. 도구 호출과 구조화된 출력을 각각 테스트하면 통과하는데, 함께 쓰면 실패할 수 있습니다. 네이티브 구조화 출력을 사용할 때는 [모델과 API가 하나의 요청에서 도구와 구조화된 출력을 동시에 사용하는 것을 지원하는지](https://docs.langchain.com/oss/python/langchain/structured-output#provider-strategy) 확인해야 합니다.

A와 B의 발송 상태를 서로 바꿔 보겠습니다.

```json
{
  "orders": [
    { "order_id": "A", "status": "발송 대기" },
    { "order_id": "B", "status": "발송 완료" }
  ]
}
```

이 결과는 위의 Pydantic 검증을 통과할까요? **통과합니다.** A를 두 번 쓰고 B를 빠뜨려도 우리가 정의한 타입에는 부합합니다. 주문 번호가 중복되는지는 검증 규칙을 추가로 걸 수 있습니다. 그러나 A가 정말 발송되었는지는 주문 서비스의 결과와 대조해 확인해야 합니다.

![주문 A와 B의 발송 상태가 뒤바뀌어도 두 값 모두 허용 범위 안이라 Pydantic 검증을 통과한다](../../images/oss/github/javaguide/ai/framework/order-report-validation.webp)

이미 정확한 주문 데이터가 있다면 페이지의 상태 라벨은 조회 결과를 그대로 쓰면 됩니다. "물건이 발송됐다는데 주소를 바꿀 수 있나요?" 같은 문의에서 사용자의 요구를 추출해야 할 때가 모델에 [구조화된 출력](../llm-basis/structured-output-function-calling.md)을 맡기기에 더 적합합니다.

## LangChain이 있는데 언제 LangGraph가 더 필요할까?

사실 [`create_agent`](https://reference.langchain.com/python/langchain/agents/factory/create_agent)로 Agent를 만들 때 이미 LangGraph를 사용하고 있습니다. 이 함수가 반환하는 것은 컴파일된 그래프입니다. 모델 노드가 도구 요청을 내면 도구 노드가 조회를 실행하고, 조회 결과가 상태에 기록된 뒤 다시 모델 노드로 돌아갑니다. 모델이 최종 답변을 바로 내놓으면 이 순환은 끝날 수 있습니다.

물류 조회 도구를 하나 더 추가하거나 도구 호출에 시간 측정을 붙이고 싶을 뿐이라면, 도구를 등록하고 미들웨어를 설정하는 것으로 충분합니다.

배송지를 변경하기 전에 쇼핑몰이 피킹 상태 확인과 새 주소의 배송 가능 지역 확인을 병렬로 수행하고, 두 항목이 모두 통과하면 사용자에게 확인을 요청하도록 요구한다고 해 봅시다. 주소가 배송 가능 지역을 벗어나면 사용자에게 주소를 다시 입력하게 하면 됩니다. 이런 의존 관계를 명확히 표현하려면 [LangGraph의 노드와 엣지](./langgraph.md#state-node-edge는-각각-무엇인가요)로 점검 순서를 구성할 수 있고, 기존 상담 Agent를 그중 한 노드에 넣을 수도 있습니다.

쇼핑몰에 원래부터 이런 수정 절차가 있다면, 상담 Agent는 사용자를 수정 페이지로 안내하기만 하면 됩니다. 프레임워크 간의 더 자세한 비교는 [《AI 애플리케이션 프레임워크 핵심 개념과 선택》](./ai-framework-selection.md)을 참고하세요.

## 정리

처음에 나온 `prompt | model | parser`는 다음 단계를 코드에 고정해 두었고, 모델이 응답하면 `parser`가 텍스트를 추출합니다. 이를 Agent로 바꾸면 모델이 주문 정보를 받은 뒤 바로 답할 수도 있고, 운송장 번호로 물류를 이어서 조회할 수도 있습니다.

**같은 `invoke`라도 호출하는 대상에 따라 얻는 결과가 다릅니다.** 앞의 `model.invoke`는 모델 메시지 하나를, `chain.invoke`는 문자열 하나를, `agent.invoke`는 이번 실행의 상태를 반환합니다. 어떤 주문을 조회했는지 알고 싶다면 `messages`에서 `tool_call_id`로 각 요청과 결과를 짝지어 확인할 수 있습니다.
