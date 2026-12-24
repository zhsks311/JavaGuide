---
title: "AgentScope Java 핵심 개념과 아키텍처"
description: AgentScope Java가 ReActAgent로 모델 호출과 도구 실행을 어떻게 조직하는지 소개하고, 메시지·세션 상태·실행 이벤트를 통해 메모리, 중단, 멀티 Agent 협업의 동작 원리를 설명합니다.
category: AI 애플리케이션 개발
tag:
  - AgentScope Java
  - AI Agent
  - Java
head:
  - - meta
    - name: keywords
      content: AgentScope Java,ReActAgent,HarnessAgent,Toolkit,AgentState,RuntimeContext,AgentRun,멀티 에이전트 협업,Agent 중단
---

[AI Agent](../agent/agent-basis.md#ai-agent란-무엇인가요)의 구성은 흔히 다음 공식으로 요약됩니다.

**Agent = LLM + Planning + Memory + Tools**

Java로 Agent를 개발할 때 대규모 모델은 API로 호출할 수 있고, 이전 메시지는 데이터베이스에 저장할 수 있으며, 기존 Java 메서드는 도구로 감쌀 수 있습니다. 그렇다면 Planning(계획) 부분의 코드는 어디에 작성해야 할까요?

[ReAct](../agent/agent-basis.md#react)를 예로 들면, 모델이 먼저 첫 번째 단계에서 무엇을 할지 결정하고, 프로그램이 실행 결과를 모델에 돌려주면 모델이 두 번째 단계를 결정합니다. 이렇게 하면 계획이 여러 차례의 모델 호출에 걸쳐 분산됩니다.

## AgentScope Java란 무엇입니까?

**[AgentScope Java](https://github.com/agentscope-ai/agentscope-java/tree/v2.0.5)는 Java로 에이전트 애플리케이션을 개발하기 위한 오픈소스 프레임워크입니다.** 이 루프를 조직하기 위해 `ReActAgent`를 제공합니다. 모델이 어떤 요청을 보냈고 도구가 어떤 결과를 반환했는지를 프레임워크가 메시지(`Msg`)로 기록하여 해당 세션 상태(`AgentState`)에 저장합니다.

이 글은 [AgentScope Java 2.0.5](https://github.com/agentscope-ai/agentscope-java/releases/tag/v2.0.5)를 기준으로 하며, 관련 코드는 2026년 12월 19일에 확인했습니다.

### ReActAgent와 HarnessAgent는 어떤 관계입니까?

`ReActAgent`는 모델과 도구가 번갈아 일하도록 만드는 역할을 합니다. `HarnessAgent`는 그 위에 작업 디렉터리, 대화 이력 압축, 하위 Agent 같은 기능을 더한 것입니다. 고객센터가 확인서에 따라 재발송 신청만 제출하면 된다면 `ReActAgent`만으로 충분합니다.

여기서 `model`은 이미 설정된 모델이고, `partsTools`는 쇼핑몰의 재발송 서비스를 감싼 Java 객체입니다.

```java
Toolkit toolkit = new Toolkit();
toolkit.registration().tool(partsTools).apply();

ReActAgent agent = ReActAgent.builder()
    .name("parts")
    .sysPrompt("확인서에 따라 재발송 신청을 제출하고 번호를 반환하세요.")
    .model(model)
    .toolkit(toolkit)
    .build();
```

`Model`은 대규모 모델과의 상호작용을 담당하고, `Toolkit`은 도구 관리를 담당합니다. 모델은 도구 이름과 파라미터만 내놓으며, Java 메서드를 실행하는 것은 프레임워크입니다.

[ReActAgent의 실행 과정](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/docs/v2/en/docs/building-blocks/agent.md#main-loop)을 살펴보겠습니다. 추론(Reasoning) 단계에서 모델은 받은 메시지와 도구 설명을 바탕으로 호출 요청을 냅니다. 행동(Acting) 단계에서는 프레임워크가 해당 Java 메서드를 찾아 실행하고, 그 결과를 다음 라운드에서 모델에 보낼 메시지에 넣습니다.

![Agent가 이전 단계의 실행 결과를 보고 도구를 계속 호출할지 답변을 줄지 결정합니다](../../images/oss/github/javaguide/ai/agent/agent-loop-flow.png)

### Agent, 모델, 세션은 일대일로 대응합니까?

같은 `ReActAgent` 인스턴스가 설정된 모델과 도구를 재사용하면서 여러 사용자를 처리할 수 있습니다. 이번 호출이 누구의 것이고 어느 대화를 이어가는지 구분하려면, 프로그램이 `RuntimeContext`로 사용자와 세션을 지정해야 합니다.

예를 들어 사용자 u1이 세션 s1에서 이어플러그 팁 한 쌍의 재발송을 신청했고, 사이즈와 주소 확인을 마쳤으며 확인 번호가 D17이라고 해 봅시다.

```java
RuntimeContext ctx = RuntimeContext.builder()
    .userId("u1")
    .sessionId("s1")
    .build();

Mono<Msg> replyMono = agent.call("확인서 D17로 재발송 신청을 제출해 주세요.", ctx);
```

여기서는 [Reactor](https://projectreactor.io/docs/core/release/reference/coreFeatures/mono.html)의 `Mono`를 사용했습니다. 이 예에서는 먼저 비동기 실행 결과를 나타내는 객체를 얻고, 구독한 뒤에야 이 메시지의 처리가 시작됩니다. 호출이 정상적으로 끝나면 그 안에서 `Msg` 하나를 얻을 수 있습니다.

**응답이 하나만 왔다고 해서 모델이 한 번만 호출된 것일까요?** 이 요청을 나누어 살펴보겠습니다.

## 메시지 하나가 어떻게 Java 메서드 호출을 일으킵니까?

### 모델은 Java 메서드의 어떤 정보를 볼 수 있습니까?

모델은 도구 이름, 용도, 그리고 모델이 채워 넣어야 하는 파라미터를 볼 수 있습니다. 재발송 신청을 제출하려면 확인 번호와 사용자 ID가 필요한데, 이 중 앞의 것만 모델이 채우도록 맡기고 뒤의 것은 서버가 제공합니다. `submit` 메서드의 두 파라미터를 살펴봅시다.

```java
@Tool(name = "submit", description = "확인된 재발송 신청을 제출합니다")
public String submit(
        @ToolParam(name = "draftId", description = "확인 번호")
        String draftId,
        RuntimeContext ctx) {
    return partsService.submit(ctx.getUserId(), draftId);
}
```

메서드에는 파라미터가 두 개 있습니다. 로컬 메서드로 재발송 서비스를 흉내 내고 도구를 등록한 뒤 모델에 전달되는 파라미터 정의를 출력해 보면, 필수 문자열 필드 `draftId` 하나만 들어 있습니다. 그렇다면 `ctx`는 어디서 온 것일까요?

`@Tool`과 `@ToolParam`은 도구 설명을 생성하는 데 필요한 정보를 제공합니다. 모델은 이 설명을 바탕으로 `"D17"`을 채워 넣을 수 있습니다. 다른 파라미터인 `RuntimeContext`는 프레임워크가 [도구를 실행할 때 주입](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/docs/v2/en/docs/building-blocks/tool.md#receiving-context)하며, 그 안의 사용자 ID는 앞서 Agent를 호출할 때 전달한 컨텍스트에서 옵니다.

사용자 ID는 서버가 로그인 정보를 바탕으로 결정해야 합니다. 만약 사용자 u1이 대화에서 D17을 다른 사람의 확인 번호 D18로 바꿔 말하더라도, 파라미터 타입은 여전히 문자열이지만 재발송 서비스는 이 제출을 거부해야 합니다.

### 도구 호출 요청과 도구 실행 결과는 어떻게 서로 대응됩니까?

**프레임워크는 도구 호출 ID로 요청과 결과를 한 쌍으로 묶습니다.** 모델이 한 번에 두 개의 확인 번호를 조회하라고 요구하고 두 호출의 도구 이름이 같더라도, 프로그램은 [먼저 반환된 결과가 어느 조회에 속하는지](./langchain.md#같은-도구를-두-번-호출하면-결과를-어떻게-대응시킬까) 구분할 수 있습니다.

AgentScope Java는 **Msg로 메시지 한 건을 표현**합니다. 메시지에는 역할이 있고, 여러 콘텐츠 블록(ContentBlock)을 포함할 수 있습니다. 일반 텍스트는 `TextBlock`에 넣을 수 있고, 어떤 도구를 호출할지와 어떤 파라미터를 넘길지에도 전용 콘텐츠 블록이 있습니다.

모의 모델을 하나 사용하여, 첫 번째에는 `submit` 호출을 요청하고 두 번째에는 미리 작성한 답변을 반환하도록 고정했습니다. 도구는 로컬 Java 메서드로 바꾸고, 실행될 때마다 카운터를 1씩 올리며 "재발송 건 B26"을 반환합니다. 다음은 정상 실행 후 세션에서 읽은 4개의 메시지입니다.

| 메시지                   | 주요 내용                                               |
| ------------------------ | ------------------------------------------------------- |
| 사용자의 `TextBlock`     | 확인 번호 D17로 재발송 신청 제출                        |
| 어시스턴트의 `ToolUseBlock` | `submit` 호출, 파라미터는 D17, 호출 ID는 t1          |
| 도구의 `ToolResultBlock` | 호출 t1이 재발송 건 B26을 반환                          |
| 어시스턴트의 `TextBlock` | 제출되었습니다. 재발송 번호는 B26입니다              |

모델을 처음 호출할 때 모델은 시스템 지침, 사용자 메시지, 사용 가능한 도구의 설명을 볼 수 있습니다. 두 번째 호출에서는 중간의 두 메시지가 추가됩니다. 이 단계에 와서야 모델은 재발송 번호가 B26임을 알게 됩니다.

여기서 `ToolUseBlock`과 `ToolResultBlock`의 t1은 같은 호출을 가리킵니다.

D17과 B26은 비즈니스상의 번호입니다. 전자는 사용자가 확인한 신청 내용을 식별하고, 후자는 재발송 서비스가 생성한 재발송 번호입니다. 다음 라운드에서 모델이 D17을 다시 제출하면 도구 호출 ID는 t2로 바뀔 수 있지만, 신청은 여전히 같은 건입니다.

### maxIters를 1로 설정하면 모델은 최대 한 번만 호출됩니까?

한 번 더 호출될 수 있습니다. `maxIters`가 제한하는 것은 ReAct 루프의 반복 횟수이며, 상한에 도달한 뒤에도 프레임워크는 모델이 기존 결과를 바탕으로 요약하게 할 수 있습니다.

Agent를 만들 때 `.maxIters(1)`을 추가하고 같은 모의 모델로 다시 실행해 보겠습니다. 이번에는 모델을 호출할 때마다 제공된 도구 목록도 함께 출력합니다.

| 확인 항목                | 기존 설정 | `maxIters(1)` |
| ------------------------ | --------- | ------------- |
| 첫 번째에 사용 가능한 도구 | `submit`  | `submit`      |
| 제출 도구 실행 횟수      | 1         | 1             |
| 두 번째에 사용 가능한 도구 | `submit`  | 없음          |

두 경우 모두 모델을 두 번 호출했지만, 최종 메시지의 생성 사유는 `MODEL_STOP`에서 `MAX_ITERATIONS`로 바뀌었습니다. 상한을 둔 실행을 다시 보면, 두 번째 모델 입력에 현재 상황을 바탕으로 곧바로 요약하라고 모델에 지시하는 프롬프트가 하나 더 들어 있습니다.

이 버전의 [ReActAgent 구현](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/agentscope-core/src/main/java/io/agentscope/core/ReActAgent.java#L4185-L4223)에서는, 첫 번째 라운드에 모델이 도구 호출을 요구하고 도구 실행이 끝나면 이 루프의 반복 횟수를 모두 소진합니다. 이때 손에 있는 것은 도구 결과뿐이고 사용자에게 줄 답변은 아직 없습니다. 프레임워크는 모델을 한 번 더 호출해 요약을 하게 하며, 이번에는 도구를 제공하지 않습니다.

![maxIters를 1로 설정하면 D17을 제출해 재발송 건 B26을 얻은 뒤에도 프레임워크가 요약을 위해 모델을 한 번 더 호출하며, 이번에는 도구를 제공하지 않습니다](../../images/oss/github/javaguide/ai/framework/max-iters-summary.webp)

따라서 `maxIters`는 루프가 몇 라운드 돌지를 제한할 수 있습니다. 모델이 한 라운드에서 두 건의 주문을 조회하라고 요구하면 도구는 여전히 두 번 실행될 수 있습니다. 이 요청에 실제로 비용이 얼마나 들었는지 계산하려면 실제로 모델에 보낸 요청을 모두 합산해야 합니다. [다른 프레임워크의 실행 횟수 제한](./ai-framework-selection.md#상한을-3으로-설정하면-정확히-무엇이-제한되나요)과 비교해 볼 수도 있습니다.

## Agent가 어느 단계까지 실행되었는지 어떻게 알 수 있습니까?

`streamEvents`로 실행 중에 발생하는 이벤트를 구독할 수 있습니다. 예를 들어 프런트엔드에서 고객센터가 답변하기 전에 "재발송 신청을 제출하는 중입니다"를 보여 주고 싶다면, 어느 이벤트까지 기다려야 할까요?

제출 도구의 첫 줄에 로그를 추가하고, 재발송 신청을 한 번 더 실행해 봅시다. 일부 이벤트는 생략하고 수신한 순서대로 살펴보겠습니다.

```text
ToolCallEndEvent
ModelCallEndEvent
ToolResultStartEvent
Java 메서드 submit 진입
ToolResultTextDeltaEvent
ToolResultEndEvent
```

**어째서 `ToolCallEndEvent`를 이미 받았는데 프로그램은 이제 막 `submit` 메서드에 진입하려는 걸까요?**

여기서 끝난 것은 이 도구 호출 요청에 대한 모델의 출력입니다. 그다음에야 프레임워크가 완전한 도구 이름과 파라미터를 들고 실행할 수 있습니다. 이 이벤트를 받자마자 사용자에게 "제출 성공"을 띄우면, 재발송 서비스는 아직 호출되지도 않은 것입니다.

![ToolCallEndEvent는 모델이 도구 요청을 출력했음을 나타내고, 그 뒤에야 프로그램이 submit에 진입합니다. ToolResultEndEvent는 결과 출력이 끝났음만 뜻하므로 결과에 재발송 번호가 있는지 확인해야 합니다](./images/agentscope-java/tool-event-timeline.svg)

`ToolResultEndEvent`는 도구 결과의 출력이 끝났음을 나타냅니다. 도구가 "확인서가 만료되었습니다"를 반환해도 이 이벤트는 발생합니다. 방금 사용자에게 신청 성공을 안내할 수 있었던 것은 재발송 서비스가 새 재발송 번호 B26을 반환했기 때문입니다.

모든 요청의 소요 시간을 집계하고 싶다면 [미들웨어(Middleware)](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/docs/v2/en/docs/building-blocks/middleware.md#overview)로 실행 전후에 시간을 기록하면 됩니다. 예를 들어 `onAgent`는 전체 응답 과정을 집계하고, `onModelCall`은 단일 모델 호출을 관찰하며, `onActing`은 [이번 라운드의 도구 실행 과정](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/agentscope-core/src/main/java/io/agentscope/core/ReActAgent.java#L3129-L3142)을 관찰할 수 있습니다. 한 라운드에 여러 도구 호출이 있을 수 있습니다.

한 번의 응답에 5초가 걸렸고 그중 제출 도구가 4초를 차지했다면, 이때 생성 속도가 더 빠른 모델로 바꿔도 줄일 수 있는 시간은 제한적입니다.

## Agent 하나를 공유하면 다른 사용자의 대화 기록을 읽게 되지 않습니까?

### AgentState에는 무엇이 저장됩니까?

AgentScope Java 2.0에서는 **`RuntimeContext`가 이번 호출에 필요한 정보를 전달하고, `AgentState`가 세션 상태를 저장합니다.** 앞에서 본 4개의 메시지는 `AgentState`의 컨텍스트에 저장되어 있습니다. 필요에 따라 해당 기능을 활성화하면 세션 상태에 이력 요약, 할 일 목록, 도구 권한 같은 정보도 담을 수 있습니다.

사용자가 이어서 "방금 그 번호가 뭐였죠?"라고 묻습니다. 두 번째 호출에서 이 문장만 모델에 보내면, 모델은 우리가 주문 번호를 묻는 것인지 재발송 번호를 묻는 것인지조차 알 수 없습니다.

이번에는 Agent를 만들 때 `.stateStore(new InMemoryAgentStateStore())`로 메모리 저장소를 설정했습니다. 먼저 u1이 s1 세션에서 정상 제출을 한 번 완료하게 한 뒤, 사용자 ID와 세션 ID 조합을 몇 가지 바꿔 가며 모두 "번호가 뭐죠?"라고 물어 보겠습니다.

**실제로 모델에 보낸 메시지**를 확인해 봅시다.

| 사용자 | 세션 | 이번 질문 전에 볼 수 있는 것                               |
| ------ | ---- | ---------------------------------------------------------- |
| u1     | s1   | 시스템 지침과 방금 전의 4개 메시지(재발송 번호 B26 포함) |
| u1     | s2   | 시스템 지침뿐                                              |
| u2     | s1   | 시스템 지침뿐                                              |

여기서는 일부러 모델에 보낸 메시지를 검사했습니다. 모의 모델은 두 번째 호출부터 매번 "제출되었습니다. 재발송 번호는 B26입니다"라고 고정해서 답합니다. 최종 답변만 보면 이 세 번 모두 이전 신청을 읽은 것으로 착각하게 됩니다.

반대의 경우도 마찬가지입니다. 대규모 모델이 답하지 못하는 것은 이전 기록을 읽어 오지 못해서일 수도 있고, 컨텍스트에 들어간 메시지가 너무 많아 모델이 그 안의 재발송 번호를 놓쳐서일 수도 있습니다. [메모리 문제](../agent/agent-memory.md#메모리-문제를-조사할-때는-먼저-검색-trace를-확인하세요)를 점검할 때는 이 두 경우를 나누어 봐야 합니다.

### 애플리케이션을 재시작해도 기억합니까?

상태가 어디에 저장되어 있는지에 달려 있습니다. [ReActAgent가 상태를 로드하는 코드](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/agentscope-core/src/main/java/io/agentscope/core/ReActAgent.java#L657-L707)를 읽어 보면 차이를 알 수 있습니다.

- `AgentStateStore`를 설정하지 않으면 `ReActAgent`는 사용자 ID와 세션 ID에 따라 현재 인스턴스가 캐시한 상태를 재사용할 수 있습니다. 새 인스턴스로 바꾸면 원래의 캐시는 쓸 수 없습니다.
- `AgentStateStore`를 설정하면 호출을 시작할 때마다 저장소에서 해당 상태를 로드하고, 정상적으로 끝날 때 다시 저장합니다. 새 인스턴스가 같은 저장소에 접근할 수 있다면 원래의 대화도 읽을 수 있습니다.

![ReActAgent는 RuntimeContext의 사용자·세션 정보로 AgentState를 찾으며, AgentStateStore를 설정하면 세션 상태를 로드하고 저장할 수 있습니다](../../images/oss/github/javaguide/ai/framework/runtime-context-agent-state.webp)

여기서는 **Agent 인스턴스를 바꾸는 것**과 **애플리케이션 전체를 재시작하는 것**을 구분해야 합니다. 앞에서 사용한 `InMemoryAgentStateStore`는 같은 프로세스 안에서 여러 인스턴스가 공유할 수 있지만, 프로세스가 종료되면 저장해 둔 세션 상태도 사라집니다. 실제 프로젝트에서는 배포 방식에 따라 [파일, Redis, MySQL 등의 저장소](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/docs/v2/en/docs/building-blocks/context.md)를 선택할 수 있습니다.

세션과 재발송 건이 모두 MySQL에 저장되어 있더라도, 세션 저장과 재발송 건 생성이 반드시 같은 트랜잭션 안에 있는 것은 아닙니다. 재발송 서비스가 이미 재발송 건을 만들었는데 애플리케이션이 세션을 저장하기 전에 재시작되면, 채팅 기록에서 B26을 찾지 못할 수 있습니다. 제출 결과를 확인하려면 확인 번호로 재발송 서비스에 조회하는 편이 더 신뢰할 수 있습니다.

## "생성 중지"를 누르면 Agent는 어떻게 멈춥니까?

사용자가 고객센터에 재발송 신청 제출을 막 요청했는데, 배송 주소를 잘못 선택했다는 것을 알아채고 서둘러 "생성 중지"를 눌렀습니다. 이때 이미 재발송 서비스로 보낸 요청은 어떻게 될까요?

### 정지되는 것은 어느 호출일까요?

사용자가 답변을 기다리는 사이 "발송 전에 주소를 바꿀 수 있나요?"라고 한 번 더 물었습니다. 같은 사용자 u1, 같은 세션 s1에 호출이 두 번 생겼습니다. 이 두 ID만으로는 백엔드가 사용자가 어느 호출을 멈추려는 것인지 알 수 없습니다.

호출 하나만 따로 제어해야 한다면 `prepareCall`로 [AgentRun](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/docs/v2/en/docs/building-blocks/agent.md#control-one-execution) 객체를 얻을 수 있습니다. 여기서 `text`는 사용자가 보낸 메시지입니다.

```java
AgentRun<Msg> run = agent.prepareCall(
    List.of(new UserMessage(text)), ctx);

String runId = run.runId();
CompletableFuture<Msg> replyFuture = run.stream()
    .single()
    .toFuture();
```

`prepareCall`을 실행한 시점의 상태는 아직 `CREATED`입니다. 애플리케이션은 먼저 `runId`와 해당 `run`을 기록해 두고, `toFuture()`로 구독하면서 이 호출을 시작하면 됩니다. 같은 `AgentRun`은 한 번만 구독할 수 있습니다. 앞에서처럼 과정 이벤트를 받고 싶다면 처음부터 `prepareRun`을 사용해 그 반환값의 이벤트 스트림을 구독하면 됩니다.

같은 `ReActAgent` 인스턴스에서 같은 사용자, 같은 세션의 호출은 [순서대로 대기열에서 실행](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/agentscope-core/src/main/java/io/agentscope/core/ReActAgent.java#L745-L757)됩니다. 첫 번째 호출을 모델 응답을 기다리는 지점에 잠시 멈춰 둔 채 두 번째 호출을 시작하고, 두 호출의 상태를 확인해 보겠습니다.

| 동작                         | 첫 번째 호출 | 두 번째 호출 |
| ---------------------------- | ------------ | ------------ |
| 두 호출 모두 구독한 상태     | 실행 중      | 대기 중      |
| 두 번째 호출 중단            | 실행 중      | 취소됨       |
| 첫 번째 호출을 끝까지 실행   | 완료됨       | 취소됨       |

두 번째 호출이 아직 대기 중일 때 `interrupt()`를 실행하면 상태가 `QUEUED`에서 `CANCELLED`로 바뀌고, 첫 번째 호출은 영향을 받지 않습니다.

다시 표의 첫 번째 행으로 돌아가 보겠습니다. 이때 세션 기준으로 `agent.interrupt("u1", "s1")`을 호출하면 통지를 받는 것은 현재 실행 중인 호출입니다. 뒤에 대기 중인 문장을 취소하려면 그 호출 자신의 `AgentRun`을 찾아야 합니다.

이 대기열 메커니즘은 현재 인스턴스만 관리합니다. 서비스를 여러 레플리카로 배포했을 때, 세션 히스토리를 Redis에 넣는다고 해서 모든 머신의 실행이 자동으로 순서대로 정렬되기를 기대해서는 안 됩니다.

### 왜 한 호출이 COMPLETED이면서 INTERRUPTED일까요?

`COMPLETED`는 호출이 메시지를 정상적으로 반환했다는 뜻이고, `INTERRUPTED`는 프레임워크가 이 메시지를 왜 생성했는지를 나타냅니다.

이번에 중단할 대상은 실행 중인 첫 번째 호출입니다. 백엔드는 `runId`로 상태가 `RUNNING`인 호출을 찾아 `run.interrupt()`를 실행합니다. 호출이 끝난 뒤 `replyFuture`에서 답변 `reply`를 얻으면 다음 두 기록을 보게 될 수 있습니다.

```text
run.status()              = COMPLETED
reply.getGenerateReason() = INTERRUPTED
```

**이때 사용되는 것은 협력적 중단입니다.** 프레임워크가 먼저 중단 요청을 기록해 두고, 실행 과정이 그 신호를 확인한 시점에 해당 처리를 합니다. 그래서 `interrupt()`가 이미 `true`를 반환했더라도, 곧바로 `run.status()`를 읽으면 여전히 `RUNNING`일 수 있습니다.

[ReActAgent가 사용자 중단을 처리하는 코드](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/agentscope-core/src/main/java/io/agentscope/core/ReActAgent.java#L4642-L4677)를 보겠습니다. 히스토리에 결과가 아직 없는 도구 호출 요청이 있으면 프레임워크가 그 요청에 대한 오류 결과를 한 건 채워 넣습니다. 이어서 생성 사유가 `INTERRUPTED`인 어시스턴트 메시지를 덧붙이고, 세션 저장을 시도한 뒤 이 메시지를 반환합니다.

호출자 입장에서는 구독한 스트림이 메시지 하나를 정상적으로 내보내고 종료되었으므로, [AgentRun은 상태를 `COMPLETED`로 기록](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/agentscope-core/src/main/java/io/agentscope/core/agent/AgentRun.java#L65-L92)합니다. 이 메시지를 왜 받았는지는 `getGenerateReason()`을 봐야 알 수 있습니다. 이 두 값은 동시에 나타날 수 있으며, 프레임워크의 [단위 테스트](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/agentscope-core/src/test/java/io/agentscope/core/agent/AgentRunTest.java#L250-L265)도 이 경우를 검증합니다.

**그렇다면 방금 그 재발송 신청서는 제출된 걸까요?** 같은 "확인서 D17 기준으로 재발송 신청 제출" 요청을 두 번 대조 실험했습니다. 한 번은 모의 모델이 도구 호출 요청을 조금 늦게 반환하도록 했고, 다른 한 번은 최종 답변을 조금 늦게 반환하도록 했습니다. 두 번 모두 대기하는 동안 `run.interrupt()`를 호출한 뒤 모의 모델이 계속 응답하게 했습니다.

| 중단 요청을 보낸 시점          | 세션에 도구 결과가 있는가? | 제출 횟수 |
| ------------------------------ | -------------------------- | --------- |
| 첫 번째 모델 응답을 기다릴 때  | 없음                       | 0         |
| 두 번째 모델 응답을 기다릴 때  | 있음, 재발송 건 B26        | 1         |

두 번 모두 `run.status()`는 `COMPLETED`였고, `replyFuture`에서 받은 메시지도 모두 `INTERRUPTED`로 표시되었습니다. 하지만 두 번째 경우는 사용자에게 번호를 알려 주는 일만 남았을 뿐, 제출 도구는 이미 실행을 마친 상태였습니다.

![첫 번째 대기 중 모델 단계에서 중단하면 재발송 신청이 제출되지 않고, 두 번째 대기 중에 중단하면 제출 도구가 이미 번호 B26을 반환한 상태](./images/agentscope-java/interrupt-timing.svg)

더 골치 아픈 경우도 있습니다. 재발송 서비스가 이미 건을 생성했는데 도구가 응답을 계속 받지 못하는 경우입니다. 메시지를 채우기 위해 프레임워크가 기록한 오류 결과도 재발송 서비스에서 건 생성이 실패했다는 증거가 되지는 못합니다.

### cancel()로 바꾸면 재발송 신청을 되돌릴 수 있을까요?

`run.cancel()`은 이 리액티브 실행을 직접 취소할 수 있으며, 호출자는 취소 예외를 받습니다. 실행 중의 `interrupt()`와는 종료 방식이 다릅니다. 클라이언트가 더 이상 어떤 메시지도 받지 않더라도, 이미 재발송 서비스로 보낸 요청은 계속 실행될 수 있습니다.

사용자가 걱정하는 것은 이어폰 팁이 엉뚱한 주소로 가지 않을까 하는 점입니다. 확인서 번호 D17로 재발송 서비스를 조회해서 이미 B26이 생성되었다면, 이어서 창고가 발송했는지, 주소를 바꿀 수 있는지를 확인해야 합니다.

결과를 당장 조회할 수 없다고 해서 재시도를 누를 때마다 새 건을 만들어서는 안 됩니다. 예를 들어 쇼핑몰 규칙상 한 확인서에는 재발송 신청을 한 건만 만들 수 있다면, 재발송 서비스가 확인서 번호를 기준으로 [멱등 처리](../llm-basis/structured-output-function-calling.md#4-멱등성-재시도가-중복-결제-차감으로-이어지게-하지-마라)를 하도록 할 수 있습니다.

방금 두 번의 중단을 돌아보겠습니다. 사용자가 "생성 중지"를 누른 뒤 프로그램이 답해야 하는 것은 사실 서로 다른 몇 가지 질문입니다.

| 알고 싶은 것                    | 어디서 확인하나?               |
| ------------------------------- | ------------------------------ |
| 이 호출이 어떻게 끝났는가?      | `run.status()`                 |
| 이 어시스턴트 메시지를 왜 받았는가? | `reply.getGenerateReason()` |
| 제출 도구가 어디까지 실행되었는가? | 도구 호출 이벤트와 도구 결과 |
| 재발송 건이 생성되었는가?       | 확인서 번호로 재발송 서비스 조회 |

제출하기 전에 사용자 확인을 먼저 기다리게 하고 싶다면, 권한 검사에서 사용자 승인을 요구하도록 할 수 있습니다. `PERMISSION_ASKING`을 받으면 프로그램은 확인을 기다리는 도구 요청을 찾아낼 수 있고, 이후 승인 결과를 다시 전달하면 됩니다. 사용자가 중단한 뒤 "계속해"라고 말하는 것과 특정 도구 호출 하나를 승인하는 것은 별개의 일입니다.

승인할 때 사용자의 결정을 도구 요청과 어떻게 대응시키는지는 [Spring AI Alibaba의 방식](./spring-ai-alibaba.md#사용자가-내일에야-동의를-누르면-어떻게-이어서-실행할까)과 비교해 보시면 됩니다.

## 여러 Agent는 어떻게 협업할까요?

사용자가 새 이어폰 팁이 구형 이어폰에 맞는지, 재고가 아직 있는지 알고 싶어 합니다. 모델 대조표 하나만 조회하면 확정되는 일이라면 재발송 Agent가 도구를 바로 호출하면 됩니다. 배치별 설명서를 뒤지고 인터페이스 규격과 부품 번호를 대조해야 한다면, 부품 호환성을 전담하는 Agent에게 도움을 요청할 수 있습니다.

### 같은 전담자에게 다시 부탁하는데, 왜 모델 번호를 다시 말해야 할까요?

`HarnessAgent`로 [서브 Agent](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/docs/v2/en/docs/harness/subagent.md)를 설정해 두면, 메인 Agent는 `agent_spawn`으로 작업을 넘길 수 있습니다. 전담자는 자신의 도구로 설명서를 조회하고, 결론과 근거를 메인 Agent에게 돌려줍니다. 메인 Agent는 호환되는 부품 번호를 받은 뒤 재고를 조회합니다.

이때 사용자가 "제가 산 건 작년 6월 배치인데, 다시 봐 주세요"라고 덧붙였습니다.

`agent_spawn`을 다시 호출하면서 지정한 `agent_id`가 지난번과 같다고 가정해 보겠습니다. 새로 작업을 맡은 전담자는 방금 어떤 이어폰을 조회했는지 기억할까요?

기본적으로 `agent_spawn`을 호출할 때마다 새 서브 Agent와 새 세션이 만들어집니다. **`agent_id`는 어떤 종류의 전담자를 찾을지 지정하고, `agent_key`가 방금 그 전담자를 가리킵니다.** 원래 전담자가 이어서 조회하게 하려면, 반환된 `agent_key`로 `agent_send`를 호출해 생산 배치를 추가로 전달하면 됩니다.

### 메인 Agent가 기다리다 타임아웃되면, 전담자는 계속 조회하고 있을까요?

그럴 수 있습니다. 이 버전에서 서브 Agent는 결과를 동기로 반환할 수도 있고 백그라운드에서 처리할 수도 있습니다. 기본 [동기 대기 방식](https://github.com/agentscope-ai/agentscope-java/blob/v2.0.5/docs/v2/en/docs/harness/subagent.md#sync-or-background)에서는 대기가 타임아웃된 뒤에도 실행 중인 작업이 백그라운드로 넘어가며 `timeout_promoted`와 `task_id`를 반환합니다.

![대기 타임아웃 후 원래 작업이 백그라운드로 넘어가고, task_id로 원래 작업의 진행 상황을 볼 수 있으며, 다시 위임하면 두 전담자가 같은 설명서를 동시에 대조할 수 있다](../../images/oss/github/javaguide/ai/framework/agent-timeout-background-task.webp)

이때 `agent_spawn`을 한 번 더 호출하면, 두 전담자가 같은 설명서를 뒤지고 있을 수 있습니다. **방금 그 작업이 끝났는지 알고 싶다면 `task_id`로 진행 상황을 조회하세요.** 사용자가 모델 번호를 하나 더 알려 주어 원래 전담자가 이어서 조회하게 하고 싶다면 `agent_key`로 그 전담자를 찾으면 됩니다.

## 이미 Spring 서비스와 워크플로가 있는데, AgentScope Java가 또 필요할까요?

기존 서비스가 정해진 단계로 처리할 수 있는 요청은 원래 프로그램에 맡기면 됩니다. 단계마다 무엇을 조회할지가 이전 단계의 결과에 달려 있고, 이번 실행을 추적하거나 중단할 수도 있어야 한다면 AgentScope Java를 살펴볼 만합니다.

쇼핑몰에 주문, 재고, 재발송 같은 Spring 서비스가 이미 있다고 가정해 보겠습니다. 사용자가 재고 페이지에서 소형 이어폰 팁을 고르고 "조회"를 누르면 재고 서비스를 바로 호출하면 됩니다. 조회 결과를 사용자가 이해하기 쉬운 문장으로 다듬고 싶을 뿐이라면, [Spring AI](./spring-ai.md)로 모델을 한 번 호출하면 됩니다.

고객센터 대화창이라면 사용자가 "지난번에 신청한 한 쌍은 발송됐나요? 안 됐다면 주소를 바꿀 수 있나요?"라고 물을 수 있습니다. 이때는 먼저 발송 상태를 조회하고, 그다음 주소 변경 조건을 계속 조회할지 결정해야 합니다. 이처럼 다음에 무엇을 조회할지가 앞 단계에서 얻은 결과에 달려 있다면 `ReActAgent`를 고려해 볼 수 있습니다. 응답 한 번을 모델 호출, 도구 실행 같은 이벤트로 나누어 사용자에게 보여 주고 싶거나, 실행 하나를 따로 중단해야 한다면 앞에서 소개한 인터페이스가 쓸모 있습니다.

일부 비즈니스 프로세스는 이미 정해져 있습니다. 사용자 확인, 재발송 건 생성, 창고 출고, 운송장 번호 기록 같은 것들입니다. 창고가 내일에야 출고한다고 해서 Agent가 내일까지 계속 기다리게 할 필요는 없습니다. 기존 주문 시스템이나 [워크플로](../agent/workflow-graph-loop.md)가 이런 상태를 계속 추적하게 하고, Agent는 사용자가 물을 때 최신 진행 상황을 조회하면 됩니다.

## 정리

처음에 언급한 Planning은 `ReActAgent`에서는 여러 차례의 모델 호출로 나뉘어 이루어집니다. 모델이 어떤 도구를 쓸지 결정하고, `Toolkit`이 해당 Java 메서드를 실행하며, 모델이 결과를 받아 다음 단계를 결정합니다.

지난번 대화를 이어서 하려면 사용자와 세션으로 `AgentState`를 찾습니다. 특정 호출 하나를 멈추려면 해당 `AgentRun`을 찾습니다.

사용자가 "생성 중지"를 누른 두 번의 실험을 다시 보겠습니다. 두 답변의 생성 사유는 모두 `INTERRUPTED`였지만, 한 번은 제출되지 않았고 다른 한 번은 이미 건이 생성되어 있었습니다. **중단은 이후의 실행에는 영향을 줄 수 있지만, 이미 일어난 비즈니스 작업은 비즈니스 서비스에서 직접 확인해야 합니다.**
