---
title: "AI 워크플로의 Workflow, Graph, Loop: 개념부터 구현까지"
description: AI 워크플로의 Workflow, Graph, Loop 세 가지 개념을 해설하고, 전통적인 워크플로와 AI 워크플로의 차이를 비교하며, Spring AI Alibaba Graph로 State, 조건부 Edge, 루프의 구현 방식을 보여 줍니다.
category: AI 애플리케이션 개발
icon: "mdi:robot-outline"
head:
  - - meta
    - name: keywords
      content: AI Workflow,Graph,Loop,AI 워크플로,Spring AI Alibaba,LangGraph,상태 머신,Agent,워크플로 엔진
---

모델이 초안을 내놓았는데 검수에서 "참고 자료가 부족하다"는 의견이 나왔습니다. 그렇다면 검수 의견을 모델에게 그대로 전달하면 될까요? 수정이 필요한 원고도 함께 보내야 합니다. 그렇지 않으면 모델이 처음부터 다시 새 글을 쓸 수 있습니다. 수정이 끝난 뒤에는 다시 검수해야 하며, 이번 출력을 곧바로 완성본으로 취급해서는 안 됩니다.

이런 작업에는 여러 번의 호출이 포함됩니다. Workflow, Graph, Loop는 이 호출들을 어떻게 조직할지를 설명하는 개념이며, 아래에서는 글 검수 흐름을 예로 들어 설명합니다.

## AI 시스템에는 왜 워크플로가 필요한가?

워크플로로 여러 번의 모델 호출을 구성하면, 프로그램은 각 단계의 결과에 따라 다음에 무엇을 할지, 언제 멈출지 결정할 수 있습니다. 예를 들어 글은 "초안 생성 → 검수 → 수정 → 재검수" 순서로 처리할 수 있습니다. 검수가 끝날 때마다 프로그램은 점수와 의견을 저장하고, 계속 수정할지 판단합니다.

점수 80점 이상을 요구하고, 검수는 최대 3회까지 한다고 가정해 봅시다. 첫 검수에서 65점을 받으면 피드백을 반영해 수정하고, 두 번째에 82점을 받으면 곧바로 종료합니다. 계속 기준에 미치지 못해 세 번째에도 70점에 그쳤다면 역시 멈추고, 현재 원고와 해결되지 않은 문제를 호출자에게 넘겨야 합니다. **검수 통과와 횟수 소진은 서로 다른 종료 사유입니다.**

여기서 3회는 검수 횟수를 뜻하며 초안에 대한 첫 검수를 포함하므로, 수정은 최대 2회입니다. 뒤에 나오는 Java 코드도 같은 기준으로 횟수를 셉니다. 워크플로는 프로그램이 이런 규칙대로 실행되게 해 줄 뿐이며, 모델이 준 점수가 신뢰할 만한지는 따로 검증해야 합니다.

## 전통적인 워크플로와 AI 워크플로는 어떻게 다른가?

두 종류의 워크플로 모두 분기, 루프, 사람의 확인 대기가 가능합니다. 모델이 들어오면 프로그램은 모델의 출력을 사용할 수 있는지도 판단한 뒤, 어느 분기로 갈지 결정해야 합니다.

![전통적인 Workflow와 AI Workflow 비교](../../images/oss/github/javaguide/ai/workflow/traditional-vs-ai-workflow.svg)

예를 들어 그림의 회귀 Edge는 앞 단계로 되돌아가는 것을 나타냅니다. 주문이 반려된 뒤 다시 제출할 때도 이런 회귀 Edge를 거칩니다.

### 전통적인 워크플로의 특징

**Workflow(워크플로)** 는 작업에 어떤 단계가 있는지, 선후 의존 관계와 분기 조건이 무엇인지를 규정합니다. 글 검수도 워크플로이고, 주문 승인도 워크플로입니다.

전통적인 워크플로는 보통 먼저 액티비티와 후보 분기를 정의한 다음, 비즈니스 데이터에 따라 어느 경로로 갈지 결정합니다. 사람의 승인을 기다리거나 외부 API를 호출할 수도 있으며, 노드의 결과가 반드시 완전히 확정적인 것은 아닙니다. BPMN 2.0, Camunda, Temporal, Apache Airflow는 모두 순차 실행보다 복잡한 흐름을 지원하므로, 전통적인 워크플로를 고정된 함수 호출의 나열로 이해해서는 안 됩니다.

주문 금액이 10000을 넘으면 고급 승인으로 넘어가는 조건은 코드로 바로 판단할 수 있습니다. 반면 "글의 품질이 80점에 도달했는가"로 바꾸면, 점수 평가는 대개 모델이나 사람에게 의존해야 합니다. 같은 글이라도 두 번 채점하면 점수가 다를 수 있으므로, 프로그램이 숫자 하나를 받았다고 해서 그것이 품질을 정확히 측정했다고 단정해서는 안 됩니다.

### AI 워크플로의 특징

글 검수에서 초안, 점수, 피드백, 라운드는 모두 실행과 함께 저장되어야 합니다. 모델이 반환한 점수가 숫자가 아니라면 먼저 형식 오류를 처리해야 하며, 유효한 점수를 얻은 뒤에야 수정이 필요한지 판단할 수 있습니다.

형식이 올바른 점수라도 정확하다고는 할 수 없습니다. 먼저 코드로 글자 수와 필수 항목을 검사하고, 그다음에 모델로 내용을 평가하며, 사람이 표본 점검을 하도록 남겨 둘 수 있습니다. 재시도, 서비스 저하(Fallback), 상태 관리는 워크플로에 이미 있는 메커니즘을 그대로 쓰고, 평가 규칙은 모델 출력을 중심으로 설계해야 합니다.

"다음 단계가 하나가 아니다" 또는 "마음에 들지 않으면 한 번 더 한다"를 표현해야 할 때는 Graph로 분기를, Loop로 반복 실행을 나타낼 수 있습니다. 이런 구조는 LLM이 없는 흐름에도 적용됩니다.

## Graph와 Loop란 무엇인가?

### Graph: 워크플로의 구조

앞의 검수 흐름을 그려 보면 몇 개의 실행 단계와 단계 사이의 연결선이 보입니다. 그래프 프레임워크에서는 이를 각각 **Node(노드)** 와 **Edge(엣지)** 라고 부릅니다. 초안, 점수처럼 이후 단계에 전달해야 하는 데이터는 **State(상태)** 에 저장됩니다.

![수정본은 다시 검수 노드로 돌아갑니다. 80점에 도달하면 통과하고, 세 번째 검수에서도 기준에 못 미치면 종료합니다](./images/workflow-graph-loop/article-review-loop.svg)

노드는 평범한 함수일 수 있습니다. 예를 들어 검수 노드는 현재 원고를 읽고, 모델을 호출하고, 점수와 피드백을 반환합니다. 노드가 모두 LLM을 호출할 필요는 없습니다. 제목 길이 검사, 주문 조회, 사람의 승인 대기도 각각 하나의 노드가 될 수 있습니다.

Edge는 이 노드를 실행한 뒤 어디로 갈지를 결정합니다. 초안이 생성되면 반드시 검수로 들어가므로 순차 Edge로 충분합니다. 검수 후에는 수정할 수도, 종료할 수도 있으므로 조건부 Edge가 필요합니다. Spring AI Alibaba의 `addConditionalEdges()`는 라우팅 함수를 받으며, 이 함수가 상태에 따라 미리 설정된 다음 경로를 선택합니다.

이 밖에도 다음과 같은 연결 방식이 있습니다.

- 한 노드가 여러 후속 노드를 동시에 시작합니다. 병렬 처리에 쓰입니다.
- 검수 후 수정 노드로 돌아가고, 다시 검수로 돌아와 루프를 이룹니다.
- 현재 분기에 후속 작업이 없으면 종료 지점에 연결합니다.
- 입력에 처리할 항목이 몇 개 있는지에 따라 그 횟수만큼 노드 호출을 분배합니다. LangGraph의 `Send` API로 이런 동적 분배를 표현할 수 있습니다.

> 조건부 Edge만으로도 동적 라우팅을 구현할 수 있으므로, 두 가지를 서로 배타적인 Edge 유형으로 볼 필요는 없습니다. [LangGraph의 `Send`](https://docs.langchain.com/oss/python/langgraph/graph-api#send)는 조건부 Edge에서 반환할 수 있으며, 이미 등록된 노드에 대한 여러 번의 호출을 만들고 각각에 상태를 전달합니다. 동적으로 바뀌는 것은 호출 횟수와 입력이며, 런타임에 없던 노드 정의가 새로 생기는 것은 아닙니다. map-reduce 같은 작업에서는 이를 이용해 데이터 양에 따라 병렬 분기를 펼칠 수 있습니다.

**State는 우선 노드들이 함께 쓰는 하나의 데이터로 이해하면 됩니다.** Java에서는 흔히 `Map<String, Object>` 같은 형태이고, Python에서는 `dict`와 비슷하며, TypeScript에서는 `Record<string, any>`로 이런 폭넓은 구조를 나타낼 수 있습니다. 실제 애플리케이션에서는 필드 타입을 더 엄격히 제한해야 합니다. 노드는 자신에게 필요한 필드를 읽고 갱신할 부분만 반환하며, 전체 상태를 모델에 넘길 필요는 없습니다.

글을 수정하고 나면 `current_draft`는 새 원고로 교체되어야 하고, 보존해야 하는 검수 기록은 리스트에 추가할 수 있습니다. 필드의 용도가 다르면 갱신 방식도 다릅니다.

- **덮어쓰기(Replace)**: 새 값이 이전 값을 그대로 대체합니다. 분류 결과, 현재 상태 같은 단일 값 필드에 적합합니다. Spring AI Alibaba에서는 `ReplaceStrategy`, LangGraph에서는 reducer가 없을 때의 기본 동작에 해당합니다.
- **추가(Append)**: 새 값이 기존 리스트에 추가됩니다. 대화 기록(messages) 같은 누적형 필드에 적합합니다. Spring AI Alibaba에서는 `AppendStrategy`, LangGraph에서는 `Annotated[list, operator.add]`에 해당합니다.
- **사용자 정의 병합(Custom Reducer)**: 사용자 정의 함수로 병합 로직을 결정합니다. 예를 들어 LangGraph의 `add_messages`는 메시지 ID에 따라 추가하거나 갱신합니다.

병렬 검수 노드가 모두 `review_feedback`에 쓴다면, 단순 덮어쓰기로는 어느 의견을 남겨야 하는지 알 수 없습니다. LangGraph는 같은 실행 단계에서 병합 전략이 없는 필드에 대한 여러 갱신을 받으면 `INVALID_CONCURRENT_GRAPH_UPDATE`를 던집니다. 피드백을 출처가 있는 컬렉션으로 설계하고 병합 규칙을 정의하거나, 노드마다 다른 필드에 쓰게 할 수 있습니다.

실제 프로젝트에서 자주 쓰는 상태 필드는 다음과 같습니다(비즈니스 요구에 따라 조정할 수 있습니다).

- `input`: 사용자 입력, 전체 흐름에서 유지
- `messages`: 대화 기록, 추가 전략 사용
- `retrieval_result`: RAG 검색 결과, 중간 상태
- `tool_result`: 도구 호출 결과, 중간 상태
- `llm_response`: LLM 원본 출력, 중간 상태
- `intermediate_steps`: 중간 실행 단계 기록, 전체 흐름에서 유지
- `next_step`: 선택적인 라우팅 결과 필드로, 조건부 Edge가 읽습니다. 필드 이름은 애플리케이션이 정의하며, 조건부 Edge 함수 안에서 다음 경로를 직접 계산해도 됩니다
- `output`: 최종 출력 결과

노드가 쓴 상태는 다음 Edge에도 영향을 줍니다. 예를 들어 검수 노드가 `review_score`를 갱신하면, 조건부 Edge가 이를 읽고 수정 또는 종료를 선택합니다. 일반적인 `if-else`로도 이런 판단을 표현할 수 있지만, Graph는 노드, 전이, 상태를 한데 묶어서 조직하므로 복잡한 실행 경로를 확인하고 관리하기 쉽습니다.

### Loop: Graph 위에서의 되돌아가기

점수가 80점 미만이고 검수 횟수가 아직 3회에 이르지 않았다면, 프로그램은 수정 노드가 피드백을 처리하게 한 뒤 수정본을 다시 검수 노드로 넘깁니다. 이전 노드로 돌아가는 이 경로가 **Loop**를 이루며, 그림에서는 보통 회귀 Edge로 나타냅니다.

> **Agent Loop**는 "추론 → 행동 → 관찰"의 실행 과정을 가리키고, 이 글의 **Graph Loop**는 노드가 회귀 Edge를 통해 반복 실행되는 제어 구조를 가리킵니다. 둘 사이에는 고정된 안팎 관계가 없습니다. Graph로 Agent Loop를 구현할 수도 있고, 그래프 노드 하나가 완전한 Agent를 실행하게 할 수도 있으며, Agent가 루프를 포함한 서브그래프를 호출하게 할 수도 있습니다. [LangGraph 공식 예제](https://docs.langchain.com/oss/python/langgraph/workflows-agents)는 모델 노드, 도구 노드, 조건부 Edge로 Agent를 구성합니다.

이 회귀 Edge는 수정 노드와 검수 노드, 두 노드만 거칩니다. 초안은 한 번만 생성됩니다. 배치 프로그램이 목록을 모두 처리했는지 검사하거나, 배포 스크립트가 외부 작업이 끝났는지 확인하는 것도 조건 판단을 사용합니다.

**그래프 프레임워크 없이 그냥 `for` 루프를 써도 될까요?** 물론 됩니다. 먼저 Java 코드를 보겠습니다. `review()`는 검증을 마친 점수와 피드백을 반환하고, `revise()`는 원고를 수정한다고 가정합니다.

```java
for (int count = 1; count <= 3; count++) {
    ReviewResult result = review(draft);
    if (result.score() >= 80) {
        return "passed";
    }
    if (count == 3) {
        break;
    }
    draft = revise(draft, result.feedback());
}
return "review_limit_reached";
```

`if (count == 3)` 부분을 빼면 어떤 문제가 생길지 한번 생각해 보세요.

3번째 검수에서도 통과하지 못했는데 프로그램이 원고를 한 번 더 수정하고, 곧바로 루프를 빠져나가게 됩니다. 그러면 **최종적으로 내보내는 원고는 검수를 한 번도 거치지 않은 것**이고, 직전의 점수와 피드백도 이 원고와 맞지 않습니다.

놓치기 쉬운 상황이 하나 더 있습니다. 수정 노드가 API를 호출했는데 네트워크 타임아웃이 발생해 노드 안에서 재시도하는 경우입니다. 바깥에서는 수정 라운드를 세고 있고, 안쪽에는 또 요청 재시도 카운터가 있어서 중첩 루프가 만들어집니다.

**내부 재시도도 작업 전체의 예산을 소모합니다.** 전체 제한 시간을 이미 다 썼다면, 도구에 재시도 기회가 두 번 남아 있다는 이유로 계속 기다려서는 안 됩니다. 취소 신호를 받았을 때도 마찬가지입니다. 내부 재시도 한도를 다 쓰면 실패를 바깥으로 반환하고, 바깥에서 오류 처리나 인계를 선택해야 합니다. 노드에 다시 진입했을 때 재시도를 허용할지도 같은 전체 예산을 따라야 합니다.

따라서 낮은 점수는 회귀 Edge를 탈 수 있지만, 파싱 실패와 타임아웃을 자동으로 낮은 점수로 취급해서는 안 됩니다. `ReviseNode`에 진입하는 전제는 유효한 점수를 받았고, 점수가 기준에 미달하며, 수정 횟수가 남아 있다는 것입니다. 기준 달성과 횟수 소진은 모두 흐름을 종료시킬 수 있지만, 각각 사유를 구분해서 반환해야 합니다.

## Workflow, Graph, Loop는 어떤 관계인가?

**Workflow는 처리 흐름을 설명하고, Graph는 노드와 Edge로 흐름을 표현하며, Loop는 그 안에서 반복 실행되는 경로를 나타냅니다.**

앞의 예에서 "먼저 쓰고, 검수하고, 통과하지 못하면 고친다"는 워크플로의 요구 사항입니다. 생성, 검수, 수정을 연결하고 이들이 어떤 상태를 읽고 쓸지 정하면 Graph가 됩니다. 검수와 수정 사이에서 반복 실행되는 부분이 Loop입니다.

이 세 단어는 같은 작업의 서로 다른 측면을 가리키는 것이지, 함께 설치해야 하는 세 개의 컴포넌트가 아닙니다. 순차 호출이 두 번뿐인 워크플로라면 서비스 메서드에 직접 작성해도 되고, 반복 실행이 필요 없는 흐름에는 당연히 Loop도 없습니다.

## 프로젝트에서는 왜 Graph 오케스트레이션을 선택하는가?

흐름에 여러 분기가 있고, 외부 입력을 기다려야 하며, 중단된 지점에서 이어서 실행해야 할 때, **그래프를 쓰면 어느 단계에서 일시 중지하고 어떤 조건이 충족되어야 계속 진행할 수 있는지를 분명하게 표시할 수 있습니다.** 자료를 검색한 뒤 답변을 생성하기만 하면 된다면, 일반 서비스 메서드를 순서대로 호출하는 것으로 충분합니다.

A/S 신청을 예로 들어 보겠습니다. 먼저 서류를 점검하고, 증빙이 없으면 사용자가 보완하기를 기다립니다. 서류가 갖춰지면 사람의 검토가 필요한지 판단하고, 검토를 통과하면 비즈니스 서비스를 호출해 A/S 접수 건을 생성하며, 마지막으로 사용자에게 알립니다.

| 노드           | 읽거나 갱신하는 State                  | 이후 경로                                                    |
| -------------- | -------------------------------------- | ------------------------------------------------------------ |
| 서류 점검      | 신청 식별자, 서류 버전, 누락 항목      | 서류가 갖춰지면 검토, 아니면 보완 대기                       |
| 신청 검토      | 현재 정책 버전, 검토 결론, 사유        | 통과 시 A/S 접수 건 생성, 거절 시 종료, 사람의 판단이 필요하면 일시 중지 |
| A/S 접수 건 생성 | 비즈니스 작업 식별자, 생성된 A/S 접수 번호 | 성공 시 알림, 결과가 불확실하면 먼저 조회                    |
| 결과 알림      | A/S 접수 번호, 알림 상태               | 완료 또는 재시도 대기 알림 기록                              |

사용자는 이튿날에야 서류를 보완해서 제출할 수도 있고, 검토자도 바로 처리하지 못할 수 있습니다. 그래서 현재 신청과 실행 위치를 영속화된 State와 체크포인트에 저장해야 합니다. 예를 들어 검토자가 승인한 것은 첫 번째 버전의 신청서인데, 사용자가 기다리는 동안 환불 금액을 수정했다고 해 봅시다. 이때는 프로그램이 원래의 실행 위치를 찾았더라도 이전 승인으로 새 금액의 A/S 접수 건을 계속 생성해서는 안 됩니다. 흐름을 복구할 때는 서류 버전과 권한도 다시 확인해야 합니다.

프로그램이 신청 번호 R1로 A/S 접수 건 생성을 요청했는데, 타임아웃이 날 때까지 응답을 받지 못했다고 가정해 봅시다. A/S 서비스는 이미 접수 건을 만들었지만 반환된 번호가 전달되지 않았을 수 있습니다. 복구할 때는 먼저 R1로 결과를 조회해야 합니다. 번호를 R2로 바꿔 그대로 다시 제출하면 사용자에게 접수 건이 하나 더 생길 수 있습니다. 정말 재시도해야 한다면 계속 R1을 사용하고, 생성 인터페이스도 이 번호로 중복 제출을 식별할 수 있어야 합니다.

![A/S 서비스는 R1로 접수 건을 이미 생성했지만 응답이 유실된 경우, R1로 조회하면 기존 접수 건을 찾을 수 있고, R2로 다시 제출하면 접수 건이 하나 더 생길 수 있음](../../images/oss/projects/shared/timeout-retry-application-id.webp)

LangGraph를 예로 들면, [Interrupts 공식 문서](https://docs.langchain.com/oss/python/langgraph/interrupts)는 일시 중지, 상태 저장, 복구의 사용 방법을 설명하며, 복구 시 노드가 처음부터 다시 실행된다는 점도 상기시킵니다. 따라서 "Checkpoint가 있다"를 노드 안의 모든 작업이 정확히 한 번씩만 실행된다는 뜻으로 이해해서는 안 됩니다.

이 예에서 Graph의 가치는 대기, 분기, 복구 위치를 조직해 준다는 데 있습니다. 프레임워크를 고를 때는 이런 요구 사항을 따라 API를 점검해야 합니다. 환불 금액이 여전히 유효한지, 접수 건이 이미 생성되었는지는 프레임워크가 비즈니스를 알지 못하므로 애플리케이션이 직접 조회하고 판단해야 합니다.

## 코드 구현

Spring AI Alibaba Graph와 LangGraph는 모두 노드, 상태, Edge API를 제공합니다. 여기서는 먼저 이름을 대조한 다음, Java로 글 검수 흐름을 구현합니다.

### 프레임워크 개념 대조

Spring AI Alibaba와 LangGraph에서 주요 개념의 대응 관계는 다음과 같습니다.

- **상태**: Spring AI Alibaba는 `OverAllState` + `KeyStrategyFactory`를, LangGraph는 `TypedDict` + `Annotated[type, reducer]`를 사용합니다
- **덮어쓰기 시맨틱**: Spring AI Alibaba는 `ReplaceStrategy`이고, LangGraph는 기본 동작이 이렇습니다
- **추가 시맨틱**: Spring AI Alibaba는 `AppendStrategy`를, LangGraph는 `Annotated[list, operator.add]`를 사용합니다
- **노드**: Spring AI Alibaba는 `NodeAction` 인터페이스이고, LangGraph는 평범한 함수입니다
- **순차 Edge**: Spring AI Alibaba의 `addEdge(source, target)`는 LangGraph의 `add_edge(source, target)`에 대응합니다
- **조건부 Edge**: Spring AI Alibaba의 `addConditionalEdges(source, fn, map)`는 LangGraph의 `add_conditional_edges(source, fn)`에 대응합니다
- **루프**: 둘 다 조건부 Edge로 이전 노드로 돌아갈 수 있고, 조건 함수는 횟수, 점수, 오류 상태를 읽을 수 있습니다. Spring AI Alibaba는 `LoopAgent`도 제공합니다
- **컴파일 및 실행**: Spring AI Alibaba는 `StateGraph.compile(CompileConfig)`를, LangGraph는 `StateGraph.compile()`을 사용하며, 체크포인트가 필요하면 해당 설정을 전달합니다

체크포인트와 사람의 중단은 따로 살펴볼 만합니다. 메서드 이름만 대조하면 잘못 쓰기 쉽습니다.

Spring AI Alibaba의 `MemorySaver`와 LangGraph의 `InMemorySaver`(`MemorySaver`라는 이름도 있음)는 모두 기록을 메모리에 둡니다. 프로세스가 살아 있을 때는 복구할 수 있지만, 재시작 후에도 된다는 뜻은 아닙니다. 디스크에 저장해야 한다면 전자는 `RedisSaver`를, 후자는 `SqliteSaver`, `PostgresSaver` 등의 구현을 선택할 수 있으며, 실제 배포에서는 해당 스토리지도 설정해야 합니다. [LangGraph의 영속성 문서](https://docs.langchain.com/oss/python/langgraph/persistence)에서 인메모리 Saver가 재시작 후 기록을 잃는 문제를 별도로 설명합니다.

사람의 중단도 사용법이 다양합니다. Spring AI Alibaba의 `interruptBefore()`는 지정한 노드 앞에서 일시 중지하며, 노드 안에서 상태에 따라 중단 여부를 결정해야 할 때는 `InterruptableAction`을 구현하고 `InterruptionMetadata`를 반환할 수 있습니다. [휴먼 피드백 문서](https://java2ai.com/docs/frameworks/graph-core/examples/human-in-the-loop/)를 참고하세요. LangGraph에서 `interrupt_before`도 정적 브레이크포인트에 속하고, 사용자의 답변을 동적으로 기다릴 때는 `interrupt()`를 쓰며, 복구할 때 `Command(resume=...)`를 전달합니다. `update_state()`는 상태만 바꾸는 용도이므로 이 답변을 대신할 수 없습니다.

### 구현 예제: Spring AI Alibaba로 글 검수 워크플로 만들기

아래에서는 Spring AI Alibaba Graph로 앞의 글 검수를 엮어 보겠습니다. 생성, 검수, 수정, 출력 노드를 각각 하나씩 작성한 다음 이를 연결합니다. import, 의존성 주입, 모델 공급자 설정은 여기서 생략했으므로, 프로젝트에 적용할 때는 사용하는 버전에 맞게 채워야 합니다.

**1단계: 상태와 갱신 전략 정의**

```java
// 상태 키 전략 설정: 각 필드를 어떻게 갱신할지 제어
public static KeyStrategyFactory createKeyStrategyFactory() {
    return () -> {
        HashMap<String, KeyStrategy> strategies = new HashMap<>();
        strategies.put("input", new ReplaceStrategy());          // 사용자 입력
        strategies.put("current_draft", new ReplaceStrategy());  // 현재 초안(덮어쓰기)
        strategies.put("review_score", new ReplaceStrategy());   // 검수 점수(덮어쓰기)
        strategies.put("review_feedback", new ReplaceStrategy()); // 검수 피드백
        strategies.put("iteration_count", new ReplaceStrategy()); // 반복 횟수
        strategies.put("output", new ReplaceStrategy());         // 최종 출력
        strategies.put("exit_reason", new ReplaceStrategy());    // 종료 사유
        strategies.put("next_node", new ReplaceStrategy());      // 라우팅 제어
        return strategies;
    };
}
```

여기서 가장 잘못 고르기 쉬운 것은 `current_draft`입니다. 이 필드는 현재 원고를 저장하므로 덮어써야 하며, 새 원고와 옛 원고를 함께 추가해서는 안 됩니다. 매 라운드의 검수 의견을 남기고 싶다면, 별도의 리스트 필드를 추가하고 추가 전략을 쓰면 됩니다.

**2단계: 노드 구현**

```java
// 초안 생성 노드
public static class DraftNode implements NodeAction {
    private final ChatClient chatClient;

    public DraftNode(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    @Override
    public Map<String, Object> apply(OverAllState state) throws Exception {
        String input = state.value("input").map(v -> (String) v).orElseThrow();

        String draft = chatClient.prompt()
            .user(String.format("다음 요구 사항에 따라 글을 작성해 주세요: %s", input))
            .call().content();

        if (draft == null || draft.isBlank()) {
            throw new IllegalStateException("초안이 비어 있습니다");
        }
        return Map.of("current_draft", draft);
    }
}

// 품질 검수 노드
public static class ReviewNode implements NodeAction {
    private final ChatClient chatClient;

    public ReviewNode(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    private record ReviewResult(Double score, String feedback) {}

    @Override
    public Map<String, Object> apply(OverAllState state) throws Exception {
        String draft = state.value("current_draft").map(v -> (String) v).orElse("");
        int count = state.value("iteration_count").map(v -> (Integer) v).orElse(0);

        String prompt = String.format(
            "다음 글의 품질을 평가하여 0-100점의 점수와 개선 제안을 주세요.\n" +
            "JSON 형식으로 반환하세요: {\"score\": 85, \"feedback\": \"...\"}\n\n%s", draft);

        ReviewResult result = chatClient.prompt()
            .user(prompt)
            .call()
            .entity(ReviewResult.class);

        if (result == null || result.score() == null
                || !Double.isFinite(result.score())
                || result.score() < 0 || result.score() > 100
                || result.feedback() == null
                || (result.score() < 80 && result.feedback().isBlank())) {
            throw new IllegalStateException("검수 응답에 필드가 없거나 점수가 올바르지 않습니다");
        }

        int nextCount = count + 1;
        String nextNode =
            (result.score() >= 80 || nextCount >= 3) ? "exit" : "revise";
        return Map.of(
            "review_score", result.score(),
            "review_feedback", result.feedback(),
            "iteration_count", nextCount,
            "next_node", nextNode
        );
    }
}

// 수정 노드: 검수 피드백에 따라 내용을 수정
public static class ReviseNode implements NodeAction {
    private final ChatClient chatClient;

    public ReviseNode(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    @Override
    public Map<String, Object> apply(OverAllState state) throws Exception {
        String draft = state.value("current_draft").map(v -> (String) v).orElse("");
        String feedback = state.value("review_feedback").map(v -> (String) v).orElse("");

        String revised = chatClient.prompt()
            .user(String.format("피드백에 따라 글을 수정해 주세요.\n\n원문: %s\n\n피드백 의견: %s", draft, feedback))
            .call().content();

        if (revised == null || revised.isBlank()) {
            throw new IllegalStateException("수정한 원고가 비어 있습니다");
        }
        return Map.of("current_draft", revised);
    }
}

// 출력 노드
public static class ExitNode implements NodeAction {
    @Override
    public Map<String, Object> apply(OverAllState state) throws Exception {
        String draft = state.value("current_draft").map(v -> (String) v).orElse("");
        double score = state.value("review_score")
            .map(v -> ((Number) v).doubleValue()).orElseThrow();
        return Map.of(
            "output", draft,
            "exit_reason", score >= 80 ? "passed" : "review_limit_reached"
        );
    }
}
```

**3단계: Graph 조립**

```java
public static CompiledGraph buildWorkflow(ChatModel chatModel) throws GraphStateException {
    ChatClient.Builder builder = ChatClient.builder(chatModel);

    var draft = node_async(new DraftNode(builder));
    var review = node_async(new ReviewNode(builder));
    var revise = node_async(new ReviseNode(builder));
    var exit = node_async(new ExitNode());

    StateGraph workflow = new StateGraph(createKeyStrategyFactory())
        .addNode("draft", draft)
        .addNode("review", review)
        .addNode("revise", revise)
        .addNode("exit", exit);

    // 순차 Edge
    workflow.addEdge(START, "draft");

    workflow.addEdge("draft", "review");

    // 검수 노드만 다음 단계가 수정인지 종료인지 판단하면 됨
    workflow.addConditionalEdges("review",
        edge_async(state ->
            (String) state.value("next_node").orElseThrow()),
        Map.of(
            "revise", "revise",   // 검수 미통과 → 수정
            "exit", "exit"        // 검수 통과 또는 한도 도달 → 출력
        ));

    // 수정 후 검수 노드로 돌아가 루프 형성
    workflow.addEdge("revise", "review");
    workflow.addEdge("exit", END);

    // MemorySaver는 현재 프로세스 안의 checkpoint만 저장
    var saver = new MemorySaver();
    var compileConfig = CompileConfig.builder()
        .saverConfig(SaverConfig.builder().register(saver).build())
        .build();

    return workflow.compile(compileConfig);
}
```

초안이 생성되면 반드시 검수로 들어가고, 수정 후에도 반드시 검수로 돌아가므로, 이 두 곳은 `addEdge()`를 바로 사용합니다. `review` 노드만 검수 결과에 따라 다음 단계를 선택해야 하므로 `addConditionalEdges()`를 사용했습니다.

앞의 `for` 루프와 대조하면서, 아래 몇 가지 점수 조합으로 실행 결과를 확인해 보세요.

| 차례로 받은 점수 | 검수 횟수 | 수정 횟수 | `exit_reason`          |
| -------------- | -------- | -------- | ---------------------- |
| 80             | 1        | 0        | `passed`               |
| 65, 82         | 2        | 1        | `passed`               |
| 65, 70, 80     | 3        | 2        | `passed`               |
| 65, 70, 79     | 3        | 2        | `review_limit_reached` |

마지막 두 행에 주목하세요. 둘 다 검수를 3번 거친 뒤 종료하지만, 하나는 통과했고 하나는 통과하지 못했습니다. 따라서 호출자는 `exit_reason`을 확인해야 검수 결과를 알 수 있습니다.

`ReviewResult`의 점수에는 누락 값을 식별하기 쉽도록 `Double`을 사용했습니다. 객체를 파싱한 뒤에는 점수가 유한한 값인지, 0~100 범위 안에 있는지, 피드백 필드가 있는지도 검사해야 합니다. 파싱할 수 없는 응답은 예외를 던지고, 필드 검증에 실패해도 중단되므로, 낮은 점수로 취급되어 계속 수정이 이어지지 않습니다.

예제의 `MemorySaver`는 현재 프로세스와 같은 Saver 인스턴스 안에서만 checkpoint를 유지할 수 있습니다. 복구할 때는 안정적인 스레드 또는 세션 식별자로 기록을 찾아야 합니다. 프로세스 재시작 후에도 복구해야 한다면 Redis나 데이터베이스 Saver로 바꾸고, checkpoint의 직렬화, 만료, 동시 갱신 동작을 검증해야 합니다.

> 휴먼 인 더 루프, 영속화, 스트리밍 출력을 포함한 더 완전한 예제는 [Spring AI Alibaba Graph 공식 문서](https://java2ai.com/docs/frameworks/graph-core/quick-start/)를 참고하세요.

## 워크플로의 추상화 능력

노드를 나눌 때 저는 먼저 스스로에게 이렇게 묻습니다. **이 단계가 실패한다면 어느 구간만 따로 다시 실행하고 싶은가?**

글 검수는 제목 확인, 자료 대조, 표현 검토 등 여러 노드로 나눌 수도 있고, 이런 검사를 모두 하나의 검수 노드에 넣을 수도 있습니다. 하나로 합치면 검수 규칙을 바꿀 때 한 곳만 수정하면 됩니다. 하지만 마지막 단계가 실패하면 앞서 끝낸 검사까지 다시 해야 할 수 있습니다.

예를 들어 제목 길이 검사는 로컬 함수일 뿐이므로 `ReviewNode` 안에 넣을 수 있습니다. 반면 외부 자료 검증처럼 시간이 오래 걸리고 독립적인 재시도가 필요하다면 다른 노드로 분리할 수 있습니다. 나눌 때는 세 부분을 각각 살펴봅니다.

1. **Node**: 한 번의 실행이 어떤 결과를 전달하는지, 실패 후 따로 재시도해야 하는지.
2. **Edge**: 어떤 상태를 읽어 다음 단계를 선택하는지, 어떤 분기는 발생해서는 안 되는지.
3. **State**: 후속 노드와 복구 흐름에 어떤 필드가 더 필요한지. 예를 들어 검수 결론, 원고 버전, 오류 코드가 있습니다.

생성, 검수, 수정, 출력이 코드에서 각각 하나의 클래스로 존재하는 것만으로도 책임이 드러나므로, 검증 조건마다 노드를 따로 만들 필요는 없습니다.

## 워크플로를 실제로 적용할 때 겪은 함정이 있는가?

위 코드는 이미 빈 원고와 올바르지 않은 점수를 검사했습니다. 실제로 적용할 때는 호출 타임아웃, 검수 응답을 파싱할 수 없는 경우, 수정 실패 등도 고려해야 하며, 아래에서 하나씩 소개합니다.

### State 설계의 입도

State에 `text` 필드 하나만 있고 초안, 피드백, 라운드를 모두 그 안에 넣었다고 해 봅시다. 수정 노드는 매번 텍스트에서 원고를 찾아내야 하고, 검수 노드도 어디가 이전 피드백인지 추측해야 합니다. `current_draft`, `review_feedback`, `iteration_count`를 분리하면 필드의 읽기/쓰기 관계가 분명해집니다.

전체 요청 로그는 로그 시스템에 두고, State에는 조회 식별자만 남기면 됩니다. 다음 노드에 넘겨야 하는 초안과 점수는 반드시 상태에 저장해야 합니다. 노드의 지역 변수는 이번 실행 중에만 존재하므로, 복구할 때 읽을 수 있기를 기대해서는 안 됩니다.

### 루프 종료 조건

코드의 `review_score >= 80`과 `iteration_count >= 3`은 모두 흐름을 종료시키지만 의미는 다릅니다. 호출자가 "검수 통과"를 표시하기 전에는 `exit_reason`을 읽어야 하며, Graph가 정상적으로 반환되었는지만 판단해서는 안 됩니다.

프레임워크마다 카운트 단위도 다를 수 있습니다. [OpenAI Agents SDK의 `max_turns`](https://openai.github.io/openai-agents-python/running_agents/#the-agent-loop)는 Agent Loop에서 모델 호출 라운드를 기준으로 세며, 초과하면 기본적으로 `MaxTurnsExceeded`를 던집니다. 모델 출력 한 번에 여러 도구를 요청할 수 있으므로, `max_turns=3`을 "도구를 최대 3번 호출한다"로 이해해서는 안 됩니다. 이 글에서 직접 관리하는 `iteration_count`는 검수만 세며, 생성과 수정도 모델을 호출하지만 이 검수 카운트는 증가시키지 않습니다.

### 오류 처리와 서비스 저하(Fallback)

검수 요청이 타임아웃되는 것과 글이 낮은 점수를 받는 것은 필요한 처리가 완전히 다릅니다. 타임아웃이 발생하면 검수 요청을 다시 보내 볼 수 있고, 낮은 점수일 때만 현재 원고를 수정으로 보내야 합니다. 모든 예외가 `ReviseNode`로 향한다면, 프로그램은 검수 의견조차 없는 상태에서 원고를 고치기 시작할 것입니다.

[LangGraph의 설계 가이드](https://docs.langchain.com/oss/python/langgraph/thinking-in-langgraph)는 오류를 누가 처리하는지에 따라 복구 방식을 구분합니다. 네트워크 일시 장애나 일시적인 Rate Limiting은 보통 프로그램이 재시도하고, 모델이 점수 필드를 빠뜨렸다면 어떤 필드가 없는지 알려 주고 횟수를 제한해 출력을 고치게 할 수 있습니다. 사용자 자료가 없으면 일시 중지하고 입력을 기다리며, 알 수 없는 예외는 스택을 남겨 개발자에게 넘깁니다. 인증 실패는 특히 모델에게 반복해서 시도하게 하기에 적합하지 않으므로, 관련 분기를 중단하고 재인증하거나 사람에게 넘겨야 합니다.

재시도는 프레임워크 정책을 쓸 수도 있고, 노드나 미들웨어 안에 캡슐화할 수도 있습니다. 예를 들어 1초, 2초, 4초로 간격을 늘리는 백오프를 적용하면서 횟수와 전체 시간을 함께 제한합니다. 중단을 넘어 복구해야 하는 재시도 카운트와 실패 원인은 상태와 함께 저장해야, 복구 후 다시 0부터 세는 일이 없습니다. 부작용이 있는 호출은 재시도 전에 멱등성 메커니즘도 확인해야 합니다.

서비스가 계속 이용 불가능한 상태라면 **Circuit Breaker**로 호출을 잠시 중단하고, 서비스 저하(Fallback) 결과를 반환하거나 사람에게 넘길 수 있습니다. 모델을 바꾸는 것이 무조건적인 서비스 저하(Fallback) 방안은 아니며, 필요한 기능과 출력 Schema를 지원하는지도 확인해야 합니다.

느린 서비스가 스레드 풀 전체를 붙잡는 것은 또 다른 종류의 문제입니다. **벌크헤드 격리**로 API마다 동시 실행 할당량을 나눌 수 있으며, Java에서는 `Semaphore`나 Resilience4j를 쓸 수 있습니다. 그러면 어떤 서비스가 자기 몫을 모두 차지하더라도 다른 호출은 계속 실행될 기회를 얻습니다.

여러 단계로 이루어진 비즈니스에서는 **보상 트랜잭션(Saga)** 이 필요할 수도 있습니다. 예를 들어 앞선 비즈니스 쓰기는 이미 성공했는데 후속 단계가 실패했다면, 그래프를 단순히 되돌려 보내는 것만으로는 이전의 쓰기가 취소되지 않습니다. 애플리케이션은 완료된 작업을 기록하고, 비즈니스 의존 관계에 따라 보상을 실행하며, 보상 결과를 저장해야 합니다. 일부 부작용은 원래대로 되돌릴 수 없으므로, 보상을 데이터베이스 트랜잭션의 롤백처럼 이해해서는 안 됩니다.

### Token과 비용 제어

수정 한 번에 새 원고를 생성해야 하고 이어서 다시 검수해야 하므로, 두 단계 모두 Token을 소비합니다. 제목이 너무 길거나 필수 항목이 빠진 것처럼 코드로 확정할 수 있는 문제는 먼저 검사하고, 내용 품질은 모델에게 맡길 수 있습니다. 비용을 기록할 때는 실패한 요청과 재시도를 포함해 작업 전체의 소모량을 누적해야 하며, 수정 노드에 진입할 때 예산을 다시 0으로 되돌려서는 안 됩니다.

### 노드 간 데이터 전달

검수 노드는 `current_draft`를 읽고 수정 노드는 `review_feedback`을 읽는데, 이 두 필드의 타입과 의미는 노드 계약으로 약속해야 합니다. Java 프로젝트에서는 DTO와 검증 규칙을, Python 프로젝트에서는 Pydantic을, 인터페이스 간에는 JSON Schema를 사용할 수 있습니다. 각 노드가 이전 노드가 반환한 필드 이름을 그때그때 추측하게 해서는 안 됩니다.

## 배포 전 State와 Loop 점검

워크플로 안의 LLM 출력은 여전히 신뢰할 수 없는 데이터입니다. 데이터베이스, 프런트엔드 템플릿, Shell 명령, 하위 도구에 들어가기 전에 해당 타입에 맞는 검증과 인코딩을 해야 합니다. 각 노드에는 현재 작업에 필요한 도구 권한만 주고, 삭제, 전송, 결제 같은 고위험 작업은 승인 노드로 제어합니다.

Graph에서는 다음 두 가지 문제도 추가로 점검해야 합니다.

- **State 오염**: 모델이 반환한 JSON을 State에 그대로 병합하면, 그 안의 `next_node`가 프로그램이 설정한 라우팅을 덮어쓸 수 있습니다. 유효한 노드 이름인지만 검사하는 것으로는 부족합니다. `exit`이라는 이름이 유효하다고 해서 현재 단계가 그곳으로 점프할 권한이 있다는 뜻은 아닙니다. 모델이 갱신할 수 있는 비즈니스 필드를 제한하고, 신뢰할 수 있는 코드가 검증 결과에 따라 라우팅을 계산하게 하며, 현재 노드에서 허용되는 전이인지 검사해야 합니다. 이 글의 `next_node`는 노드 코드가 직접 씁니다.
- **Loop 증폭 공격**: 악의적인 입력으로 ReviewNode가 계속 낮은 점수만 반환하게 만들면, Loop가 최대 라운드에 도달해서야 종료하면서 대량의 Token을 소모합니다. 방어책: `iteration_count` 상한 외에, Token 소모 예산을 독립적인 안전 경계로 추가합니다.

테스트도 예외 경로를 다뤄야 합니다. 정상 통과 외에도 횟수 소진, 도구 타임아웃, 인증 실패 이후에 어디서 멈추는지, 그리고 사람의 중단과 checkpoint 복구 후 어떤 노드가 다시 실행되는지 점검해야 합니다. 프레임워크를 업그레이드할 때는 같은 입력 묶음으로 재생해 보고, 노드의 책임, 허용되는 전이, 상태 갱신이 여전히 기대와 일치하는지 확인할 수 있습니다.

## 면접 준비 포인트

**워크플로를 `for` 루프와 `if-else`로 구현할 수 있는데, 왜 Graph를 도입해야 하는가?**

위에서 본 몇 가지 단계만 있다면 일반적인 Java 메서드로도 충분히 명확하게 쓸 수 있습니다. 이를 A/S 승인으로 바꾸면, 사용자가 내일에야 자료를 보완할 수도 있고 사람의 심사에서 신청이 반려될 수도 있습니다. 이때는 어느 노드에서 멈췄는지, 자료를 다 채운 뒤 어디서부터 이어 가야 하는지, 어떤 노드를 재시도할 수 있는지를 기록해야 합니다. [앞에서 본 A/S 신청](#프로젝트에서는-왜-graph-오케스트레이션을-선택하는가)과 연결해 Graph를 도입하는 이유를 설명할 수 있습니다.

**최대 3번 심사한다는 것은 대형 모델을 최대 3번 호출한다는 뜻인가?**

생성, 심사, 수정이 각각 모델을 한 번씩 호출하고 재시도는 없다고 가정합니다. 최악의 경우 생성 1번, 심사 3번, 수정 2번으로 모델을 모두 6번 호출합니다. 노드 내부에 재시도까지 있다면 실제 호출 횟수는 더 많아질 수 있습니다.

**체크포인트가 있으면 노드 안의 작업은 딱 한 번만 실행되는가?**

A/S 접수 건 생성은 성공했는데 체크포인트를 저장하기 전에 프로세스가 종료되었다고 가정합니다. 복구한 뒤 이 노드를 다시 실행하면 A/S 접수 건이 또 하나 만들어질 수 있습니다. 중복 생성을 막으려면 이 비즈니스 작업에 안정적인 식별자를 부여하고, A/S 서비스에서 멱등 처리를 해야 합니다.

## 정리

Workflow는 작업을 어떻게 처리할지 규정하고, Graph는 단계와 전이를 조직하며, Loop는 그중 한 구간을 반복 실행할 수 있게 합니다. 이 글의 `review → revise → review`가 바로 횟수 제한이 있는 루프입니다.

루프가 가능하다는 것만으로는 부족하며, 호출자는 왜 종료되었는지도 알아야 합니다. `exit_reason`은 검수 통과와 횟수 소진을 구분합니다. 외부 쓰기 작업에는 멱등성이나 결과 조회가 필요해서, 노드를 복구할 때 중복 쓰기가 일어나지 않게 해야 합니다. 이런 처리는 모두 비즈니스에 맞게 구현해야 하며, 그래프 하나를 그렸다고 해서 자동으로 얻어지지는 않습니다.
