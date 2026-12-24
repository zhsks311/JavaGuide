---
title: Model Context Protocol(MCP)란 무엇인가? Function Calling, Agent와는 어떤 관계인가?
description: Git 커밋 기록을 읽는 예시를 통해 MCP의 Host, Client, Server를 구분하고, 도구 발견, JSON-RPC 메시지, 전송 방식, MCP Server 디버깅 방법을 소개합니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: MCP,Model Context Protocol,JSON-RPC,Function Calling,AI Agent,도구 연동,Anthropic
---

Git 커밋 기록을 조회하는 메서드를 이미 작성해 두었고, 이를 Claude Desktop, Cursor, 그리고 직접 개발한 Agent에서 모두 쓰게 하고 싶다고 가정해 봅시다. 그 애플리케이션마다 따로 인터페이스를 작성해야 할까요?

이 애플리케이션들이 모두 MCP를 지원한다면, 조회 기능을 하나의 MCP Server로 감쌀 수 있습니다. 각 애플리케이션은 같은 규칙에 따라 어떤 도구가 있는지 조회하고, 파라미터를 전달하고, 결과를 받아 옵니다.

![MCP 도해](../../images/oss/github/javaguide/ai/skills/mcp-simple-diagram.png)

> 이 글은 [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28)을 기준으로 설명합니다(2026-12-15 확인). 예제가 처음부터 `initialize`를 호출한다면 그 예제가 사용하는 프로토콜 버전부터 확인해 보세요. 구버전 `2025-11-25`에는 초기화 핸드셰이크가 있었고, 새 버전은 요청마다 프로토콜 버전과 Client 기능을 함께 보냅니다.

## MCP는 정확히 무엇인가?

MCP의 정식 명칭은 Model Context Protocol이며, 보통 "모델 컨텍스트 프로토콜"로 옮깁니다. 이 프로토콜은 Client와 Server가 메시지를 어떻게 주고받는지 규정하며, 도구 발견, 리소스 읽기, 도구 호출, 프롬프트 템플릿 가져오기가 여기에 포함됩니다.

다만 MCP를 모델에 플러그인을 달아 주는 정도로만 이해해서는 안 됩니다. 이렇게 생각하는 분이 적지 않습니다.

여기서 세 가지 역할을 구분해야 합니다. 사용자가 마주하는 것은 데스크톱 앱이나 IDE 같은 **Host**이고, Host 안의 **Client**가 프로토콜 요청을 보내며, **Server**는 요청을 받아 조회 같은 작업을 수행합니다. 모델은 보통 Host가 호출하며, Server와 직접 연결을 맺지 않습니다.

예를 들어 독자가 "이 프로젝트의 가장 최근 커밋에서 무엇이 바뀌었는지 봐 줘"라고 묻는다고 해 봅시다. 모델에게는 로컬 커밋 기록이 없습니다. 애플리케이션은 로컬 함수를 직접 호출할 수도 있고, MCP Client를 통해 Git Server의 도구를 호출할 수도 있습니다. 어느 방식을 쓸지는 애플리케이션이 이 도구를 어떻게 연동하느냐에 달려 있습니다.

## MCP, Function Calling, Agent는 어떤 관계인가?

모델이 커밋 기록을 분석하다가 프로젝트 배경이 부족하다고 판단하면 README를 읽어 달라고 요청할 수 있습니다. Function Calling이 반환하는 호출 정보에는 다음과 같은 필드가 들어갈 수 있습니다.

```json
{
  "name": "read_file",
  "arguments": {
    "path": "/repo/README.md"
  }
}
```

OpenAI는 이런 메커니즘을 Function Calling, Anthropic은 Tool Use라고 부릅니다. 모델이 출력하는 것은 도구 이름과 파라미터뿐이며, 이 시점에는 파일이 아직 읽히지 않았습니다.

`read_file`이 MCP Server에서 온 것이라면 Host는 호출을 해당 Client에 넘기고, Client가 MCP 프로토콜로 Server에 요청합니다. Server는 경로 권한을 확인하고 파일을 읽어 내용을 반환합니다. 도구가 로컬 함수라면 MCP를 거치지 않고 바로 호출해도 됩니다.

README가 반환된 뒤 모델이 설정 파일이 하나 더 필요하다고 판단하면 다시 읽기 요청을 보냅니다. 애플리케이션이 이를 계속 실행하고 결과를 돌려주는 과정이 이어지는 것이 Agent Loop입니다. MCP는 그중 Client와 Server 사이의 메시지 전달을 맡을 뿐, 어떤 자료가 더 필요한지 판단하지는 않습니다.

![FC/MCP/Agent 3계층 관계도](../../images/oss/github/javaguide/ai/skills/mcp-fc-agent-layer.png)

시나리오별로 중요하게 봐야 할 점은 다음과 같습니다.

| 시나리오                       | 더 중요한 것     | 이유                                              |
| ------------------------------ | ---------------- | ------------------------------------------------- |
| 모델이 날씨를 조회할지 판단하게 함 | Function Calling | 핵심은 모델이 의도를 구조화된 파라미터로 바꾸는 것 |
| Claude Desktop이 로컬 파일을 읽게 함 | MCP              | 핵심은 Host와 로컬 파일 시스템 사이의 표준 인터페이스 |
| AI가 운영 장애를 자동으로 분석하게 함 | Agent            | 핵심은 다단계 의사 결정, 도구 호출, 결과 피드백    |

Agent는 로컬 도구를 직접 호출할 수 있고, MCP는 고정된 워크플로에 데이터를 제공할 수도 있습니다. 세 가지를 반드시 함께 써야 하는 것은 아닙니다.

## MCP에는 어떤 구성 요소가 있는가?

MCP의 통신 경로는 Host, Client, Server로 이루어집니다.

![MCP 4계층 아키텍처](../../images/oss/github/javaguide/ai/skills/mcp-four-layer-architecture.png)

Host는 사용자가 쓰는 AI 애플리케이션입니다. Claude Desktop, Cursor, VS Code의 AI 플러그인, 직접 만든 Agent 플랫폼 등이 해당합니다.

하나의 Host가 Git, 파일, 데이터베이스 Server에 동시에 연결할 수 있으며, 보통 Server마다 Client를 하나씩 유지합니다. Client는 해당 revision에 맞춰 메시지를 보냅니다. 구버전 `2025-11-25`에는 초기화 핸드셰이크가 있고, 신버전 `2026-07-28`은 무상태 요청으로 바뀌었습니다. 여기서 무상태란 MCP 전송이 그렇다는 뜻이며, 애플리케이션이 사용자 작업이나 업무 데이터를 저장할 수 없다는 뜻이 아닙니다.

개발자가 주로 작성하는 것은 Server입니다. 파일 읽기, SQL 조회, GitHub Issue 조회, 사내 티켓 조회 같은 기능을 Server가 Host에 노출할 수 있습니다.

그림에서 Server 뒤에 있는 데이터베이스, 파일, 서드파티 API는 기능의 실제 출처일 뿐 새로 추가된 MCP 역할이 아닙니다. 예를 들어 같은 주문 조회 도구가 내부적으로 데이터베이스를 조회할 수도 있고 기존 업무 서비스에 요청할 수도 있지만, Host는 동일한 도구 정의대로 호출합니다.

## MCP 호출은 대략 어떻게 진행되는가?

Host는 Client를 통해 Server에 어떤 도구가 있는지 조회합니다. 모델이 도구를 고르면, Host는 검사를 통과한 뒤에야 호출을 보냅니다. 다시 "이 저장소의 최신 커밋을 분석해 줘"를 예로 들어 보겠습니다.

![MCP 호출 시퀀스 다이어그램](../../images/oss/github/javaguide/ai/skills/mcp-call-seq.png)

1. **도구 발견**. Host가 MCP Client를 통해 [`tools/list`](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#listing-tools)를 보내 도구 이름, 용도, 파라미터 정의를 받아 옵니다. 그중에 최근 커밋을 조회하는 도구 `git_log`가 있다고 가정하겠습니다.
2. **도구 선택**. Host는 사용을 허용한 도구를 모델에 소개합니다. 모델은 사용자의 질문에 따라 `git_log`를 선택하고, 가장 최근 커밋 하나만 조회하는 식으로 파라미터를 지정합니다.
3. **도구 실행**. Host가 이번 호출을 검사한 뒤 Client를 통해 `tools/call`을 보냅니다. Server는 저장소 접근 권한과 파라미터를 검증하고, Git을 조회해 결과를 반환합니다.
4. **결과 활용**. Host가 결과를 모델에 넘깁니다. 받은 것이 커밋 메시지뿐이라면, 어떤 코드가 구체적으로 바뀌었는지 설명하기 위해 모델이 이번 커밋의 diff를 더 확인해야 할 수도 있습니다.

**사용자가 2단계 이후에 권한을 철회하면 어떻게 될까요?** 권한을 Host가 관리한다고 가정하면, 철회가 현재 세션에 적용되게 하려면 Host가 3단계에서 `tools/call`을 보내기 전에 현재 사용자, Server, 도구 이름을 기준으로 권한을 다시 확인해야 합니다. `tools/list`가 `git_log`를 보여 주거나 Server가 읽기 전용이라고 밝혔다는 사실은 이 확인을 대신할 수 없습니다.

같은 세션에서 같은 파라미터로 `git_log`를 두 번 요청하고, 그 사이에 권한을 철회해 볼 수 있습니다. Host에서는 두 번째 요청이 거부되고, Server는 첫 번째 호출만 받은 것을 확인할 수 있어야 합니다. 참고로 권한 철회는 다음 호출을 막을 뿐이며, 이미 전송된 요청은 여전히 결과를 반환할 수 있습니다.

도구의 이름, `description`, 파라미터 설명, 사용 금지 상황은 모델의 선택에 직접 영향을 줍니다. Server가 받는 파라미터도 신뢰할 수 없는 입력으로 취급해야 합니다. 파일 읽기는 디렉터리를 제한하고, SQL은 파라미터화하고, 위험한 작업은 승인을 받고, 반환 데이터는 마스킹해야 합니다.

`2026-07-28` revision에서 MCP는 더 이상 `initialize`/`initialized` 핸드셰이크나 `Mcp-Session-Id`를 요구하지 않습니다. 모든 요청이 프로토콜 버전과 Client 기능을 스스로 담고 있습니다. [규격](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)은 Server가 `server/discover`를 반드시 구현하도록 요구하지만, Client는 이를 호출하지 않고 바로 다른 요청을 보내도 됩니다. `2025-11-25` 이하 revision을 쓰는 호환 Client는 여전히 초기화 핸드셰이크를 수행합니다. 도구가 나타나지 않는 문제를 조사할 때는 먼저 Client와 Server가 선택한 revision을 확인하고, 그다음 최신 방식 요청의 기능 메타데이터나 구버전 핸드셰이크 결과를 확인하세요.

## MCP가 노출하는 기능은 Tools뿐인가?

Server는 도구 실행 외에도 읽을 수 있는 리소스와 재사용할 수 있는 프롬프트 템플릿을 제공할 수 있습니다.

### Resources, Tools, Prompts

Server는 Resources, Tools, Prompts 세 종류의 기능을 제공할 수 있습니다.

Resources는 로컬 파일, 로그 조각, 데이터베이스 Schema, 설정 기록처럼 읽기 전용 컨텍스트를 제공하는 데 쓰입니다.

Tools는 호출할 수 있는 함수를 노출합니다. 데이터베이스 조회, 메시지 전송, 티켓 생성, 업무 인터페이스 호출 등이 예입니다. 도구는 읽기 전용일 수도 있고 부작용을 일으킬 수도 있으므로 Server가 각각 권한을 검증해야 합니다.

Prompts는 "팀 규칙에 따라 코드 리뷰하기", "API 문서를 테스트 케이스로 정리하기" 같은 재사용 가능한 프롬프트 템플릿입니다.

Tools는 보통 모델이 선택하고, 호출은 호스트 프로그램이 시작합니다. Resources와 Prompts의 표시 및 선택 방식은 호스트 프로그램이나 사용자가 정할 수 있습니다.

저장소 분석 시나리오로 돌아가 보면, 프로젝트 설명은 Resource로 두어 애플리케이션이 읽게 하고, 특정 커밋 조회는 Tool로 노출하며, "팀 규칙에 따라 이번 Diff를 리뷰하기"는 Prompt 템플릿으로 만들 수 있습니다. 세 가지는 각각 자료, 작업, 업무 진입점을 제공합니다.

Resource는 URI로 식별되고, 언제 컨텍스트에 넣을지는 Host가 결정합니다. 자세한 내용은 [규격 설명](https://modelcontextprotocol.io/specification/2026-07-28/server/resources)을 참고하세요. Prompt 템플릿도 장기적인 사용자 선호와 같지 않으며, 선택되어 이번 상호작용에 추가된 뒤에야 모델 호출에 반영됩니다.

### Roots, Sampling, Elicitation

Server 쪽 기능 외에 Client 쪽에서도 Server가 사용할 수 있는 기능을 제공할 수 있으며, Roots, Sampling, Elicitation이 그 예입니다. `2026-07-28`은 Roots, Sampling, Logging을 deprecated로 표시했고(최소 12개월은 유지됩니다), Tasks는 `io.modelcontextprotocol/tasks` 확장으로 옮겼습니다. 새로 구현할 때는 대상 Client/Host가 이런 기능이나 확장을 지원하는지 먼저 확인해야 합니다.

Roots는 예상되는 파일 작업 범위를 전달합니다. 예를 들어 Host가 프로젝트 디렉터리만 공개하면 Server는 작업이 어느 저장소를 중심으로 진행되는지 알 수 있습니다. 하지만 이 디렉터리 목록이 운영 체제 권한을 바꾸지는 않습니다. Server는 파일을 읽기 전에 경로를 정규화하고 범위를 벗어났는지 검사해야 하며, 강한 격리가 필요하면 샌드박스를 추가로 사용해야 합니다.

**Server가 사용자에게 정보를 보충해 달라고 요청하려 할 때, Client에 JSON-RPC 요청을 먼저 보낼 수 있을까요?**

이 글에서 사용하는 `2026-07-28` 버전에서는 보낼 수 없습니다. [MCP의 메시지 방향](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports#messages)에는 명확한 규정이 있습니다. 예를 들어 로그를 조회하다가 Server가 사용자에게 환경을 선택받아야 한다는 것을 알게 되었고, Client가 양식 형태의 [Elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation) 지원을 선언했다면 다음과 같이 처리할 수 있습니다.

1. Server가 이번 응답의 `InputRequiredResult`에 `elicitation/create`를 담아, 사용자에게 테스트 환경과 운영 환경 중 하나를 선택해 달라고 요청합니다.
2. Host가 선택지를 보여 주고, 사용자가 선택합니다.
3. Client가 원래 요청을 다시 제출하면서 `inputResponses`에 선택 결과를 담습니다. Server는 이 환경의 로그를 볼 권한이 사용자에게 있는지 여전히 검증해야 합니다.

[Sampling](https://modelcontextprotocol.io/specification/2026-07-28/client/sampling)도 비슷한 상호작용입니다. 예를 들어 로그 Server가 Host의 모델을 빌려 요약을 만들고 싶다면 응답에 `sampling/createMessage`를 담을 수 있습니다. 이 기능은 이미 deprecated로 표시되었으므로, 새 프로젝트에서 도입하기 전에 특히 유의해야 합니다.

따라서 SDK에서 어떤 메서드를 호출할 수 있다고 해서 대상 Host가 그 기능을 지원한다는 뜻은 아닙니다. 먼저 도구 요구 사항에 맞춰 Tools를 구현하고, 읽기 전용 자료나 작업 템플릿을 제공해야 할 때 Resources와 Prompts를 추가하세요. Roots, Sampling, Elicitation, Tasks 확장은 양쪽의 지원 여부를 따로 확인해야 합니다.

## MCP는 왜 JSON-RPC를 쓰는가?

MCP의 하위 통신은 JSON-RPC 2.0을 사용합니다.

JSON-RPC는 `method`로 메서드를 나타내고, `params`로 파라미터를 전달하며, `id`로 요청과 응답을 연결합니다. MCP의 `tools/call`, `resources/read`가 이런 메서드 이름입니다. `/users/1` 같은 REST 리소스 경로와 비교하면, 이 메시지는 어떤 작업을 호출할지를 직접 표현합니다.

[2026-07-28 규격의 요청 메타데이터 필드](https://modelcontextprotocol.io/specification/2026-07-28/basic/index)에 따르면 도구 호출 요청은 다음과 같이 쓸 수 있습니다. `_meta`는 `params` 안에서 `name`, `arguments`와 같은 수준에 위치합니다. 여기서 `my-app`과 `1.0`은 예시 Client의 이름과 버전이며, 빈 기능 객체는 이번 요청에서 선택적 Client 기능을 선언하지 않는다는 뜻입니다.

```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "read_file",
    "arguments": {
      "path": "/path/to/file.txt"
    },
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": {
        "name": "my-app",
        "version": "1.0"
      },
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  },
  "id": 1
}
```

응답은 다음과 같을 수 있습니다.

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "complete",
    "content": [
      {
        "type": "text",
        "text": "파일 내용..."
      }
    ]
  }
}
```

JSON-RPC 프로토콜 계층의 오류는 `error`로 반환됩니다. 예를 들어 요청 파라미터가 프로토콜 요구 사항에 맞지 않는 경우입니다.

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32602,
    "message": "Invalid params"
  }
}
```

JSON-RPC 응답에서 `result`와 `error`는 동시에 나타날 수 없으며, `error: null`을 덧붙여서도 안 됩니다. 그렇지만 `result`를 받았다고 해서 업무 작업이 성공했다는 뜻은 아닙니다. [MCP 도구 실행 오류](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#error-handling)는 `result.isError: true`와 오류 내용으로 반환되며, 업무 검증 실패나 하위 API 호출 실패가 그 예입니다. Client는 프로토콜 오류와 도구 실행 오류를 모두 구분해서 처리해야 합니다.

`id: 1`은 Client가 응답을 요청과 대응시킬 수 있게 해 주고, `result` 또는 `error`는 이번 프로토콜 호출의 결과를 알려 줍니다. JSON-RPC 자체는 `read_file`의 경로 타입이나 접근 권한을 검사하지 않으며, 이런 규칙은 도구 Schema와 Server 구현에서 나옵니다. 로그에는 메시지 요약을 기록할 수 있지만, 그 안의 키나 업무 데이터는 마스킹해야 합니다.

## stdio와 Streamable HTTP는 어떻게 고르는가?

로컬 Server는 보통 stdio를 사용합니다. Host가 Server를 자식 프로세스로 실행하고 stdin/stdout으로 메시지를 교환하며, Claude Desktop의 많은 로컬 Server가 이 방식을 씁니다. 별도의 네트워크 배포 비용이 없지만 Server가 로컬에서 실행되므로 파일, Shell, 데이터베이스 권한은 따로 좁혀야 합니다.

특히 실행된 프로세스가 어떤 권한을 상속하는지 봐야 합니다. 서드파티 Server가 현재 사용자 권한으로 실행되면 그 사용자가 접근할 수 있는 파일을 읽을 수도 있습니다. 소스 코드와 의존성을 검토하는 것 외에도 마운트 디렉터리, 환경 변수, 네트워크 접근을 제한해야 합니다. Linux에서는 namespace, cgroups, 컨테이너 설정을 조합해 격리할 수 있으며, 컨테이너 하나를 띄웠다고 해서 권한이 좁혀졌다고 생각해서는 안 됩니다.

stdio 모드에서 stdout은 JSON-RPC 메시지 채널이므로 디버그 로그를 출력하는 데 쓰면 안 됩니다. `print()` 한 줄만으로도 메시지 형식이 깨져 Host가 파싱에 실패하거나 Server 연결이 끊어질 수 있습니다. 디버그 로그는 stderr나 파일에 기록해야 하며, "Server 시작 실패"를 조사할 때도 stdout에 로그가 섞여 있지 않은지 확인해야 합니다.

원격 Server는 Streamable HTTP를 쓰는 편이 적합합니다. 초기 MCP의 원격 전송은 HTTP + SSE가 흔했지만 이후 Streamable HTTP로 옮겨 갔고, 구버전 HTTP+SSE는 deprecated로 표시되었습니다. [`2026-07-28`의 요청 헤더 규격](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http#standard-request-headers)에 따르면 모든 요청에 `Mcp-Method`가 있어야 합니다. `tools/call`, `resources/read`, `prompts/get`에는 `Mcp-Name`도 있어야 하며, 그 값은 요청 본문의 `params.name` 또는 `params.uri`에서 가져옵니다. 예를 들어 도구를 나열할 때는 `tools/list`를 쓰고 도구 이름을 지정할 필요가 없지만, `read_file`을 호출할 때는 이름을 명시해야 합니다.

```http
POST /mcp HTTP/1.1
Host: example.com
Authorization: Bearer xxx
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: read_file
```

위는 앞의 `read_file` 호출에 해당하는 HTTP 요청 헤더이며, 요청 본문은 앞의 JSON을 사용합니다. `Mcp-Method`는 메서드 이름과, `Mcp-Name`은 도구 이름과 일치시켜야 합니다. [공식 버전 설명](https://blog.modelcontextprotocol.io/posts/2026-07-28/)을 참고하세요. 응답은 요청 유형에 따라 일반 JSON일 수도 있고 SSE 스트림일 수도 있습니다.

개인이 쓰는 로컬 파일 도구는 보통 stdio로 시작하면 네트워크 서비스 배포를 생략할 수 있습니다. 여러 사용자가 하나의 원격 업무 인터페이스를 공유한다면 그때 Streamable HTTP를 사용하세요. 전송 방식이 바꾸는 것은 메시지가 어떻게 전달되는지일 뿐이며, 읽기/쓰기 권한, Rate Limiting(요청 제한), 감사는 여전히 양쪽 구현이 책임집니다.

![MCP 전송 방식 선택](../../images/oss/github/javaguide/ai/skills/mcp-transport-decision.png)

## MCP의 의미는 모델이 인터페이스를 호출하게 하는 것뿐인가?

팀이 티켓 조회를 MCP Server로 연결했다고 가정해 봅시다. 데스크톱 애플리케이션도 이를 쓸 수 있고, 직접 만든 당직 Agent도 쓸 수 있으며, 티켓 백엔드는 도구 발견 프로토콜을 두 벌 구현할 필요가 없습니다. 이것이 MCP가 줄여 주는 연동 작업입니다.

하지만 Server는 이미 구현된 기능만 제공할 수 있습니다. 당직 문서가 아직 Wiki에 있고 분석 스크립트가 인터페이스로 캡슐화되어 있지 않다면, MCP를 연결해도 Agent가 이런 자료를 자동으로 얻지는 못합니다. 어떤 리소스나 도구를 노출할지, 호출 신원과 데이터 범위를 어떻게 설정할지는 여전히 개발자가 정해야 합니다.

## MCP를 연결하면 바로 프로덕션에 올려도 되는가?

주문 조회 도구가 테스트를 통과했고, 자기 주문 번호를 넣으면 금액이 올바르게 반환된다고 가정해 보겠습니다. 이제 아래 몇 가지 경우를 시험해 보겠습니다.

- 같은 주문 번호를 다른 사용자가 조회하면 남의 주문을 읽게 되지 않는가?
- 인터페이스가 `1999`를 반환했을 때 모델은 1999원이라고 답할까, 19.99원이라고 답할까? 도구 설명에 단위가 분명히 적혀 있는가?
- 하위 주문 서비스가 타임아웃되면 모델은 사용자에게 "지금은 조회할 수 없습니다"라고 알릴까, 아니면 "주문이 존재하지 않는다"고 오해할까?

정상 호출 한 번으로는 이런 경우를 모두 확인할 수 없습니다. 아래 체크리스트로 항목별로 점검할 수 있습니다.

## 기업이 MCP를 도입하기 전에 먼저 점검해야 할 문제는?

### Schema와 버전

- 각 도구에 명확한 입력/출력 Schema가 있는가?
- 필드 단위, 시간 형식, 열거값, 기본값이 명확히 적혀 있는가?
- 도구 인터페이스에 버전 번호가 있는가?
- 호환되지 않는 변경에 대한 점진적 배포와 롤백 방안이 있는가?
- Schema를 기반으로 자동 검증할 수 있는가?

### 권한과 보안

- Server가 접근할 수 있는 파일, 디렉터리, 데이터베이스, API는 무엇인가?
- 읽기 전용 도구와 쓰기 작업 도구를 구분하는가?
- 위험한 작업에 사람의 확인이 필요한가?
- 반환 결과를 마스킹했는가?
- 경로 탐색(path traversal), SQL 인젝션, 명령어 인젝션을 방어하는가?
- 서드파티 MCP Server의 소스, 의존성, 권한을 검토했는가?

### 관측 가능성

여러 도구를 거치는 요청 하나를 골라, Trace ID를 따라 각 호출을 찾을 수 있는지 확인하세요. 기록에는 도구 이름, 파라미터와 결과 요약, 소요 시간, 오류 코드가 있어야 합니다. 그다음 타임아웃을 한 번 시뮬레이션해서, 로그에서 "요청이 Server에 도달하지 못함"과 "하위 처리가 느림"을 구분할 수 있는지, 재시도가 전체 시간 제한을 우회하지 않는지 확인하세요.

### 비용 귀속

청구액이 오를 때는 어떤 작업, 어떤 도구에서 호출이 늘었는지 찾을 수 있어야 합니다. 사용자, 사업 라인, 세션, 도구를 기록하면 모델 Token, 외부 API, 클라우드 리소스 비용을 따로 집계하고, 해당 작업에 쿼터와 알람을 설정할 수 있습니다. 그렇지 않으면 총비용이 늘었다는 것만 보이고 반복 실행되는 Loop가 어디인지 찾지 못합니다.

### 의존성 관리

Server를 업그레이드하면 원래 동작하던 파라미터가 더 이상 받아들여지지 않거나 반환 필드나 오류 코드가 바뀔 수 있습니다. 이전 버전의 호출을 모아 두고 재생(replay)해 보면 전환 전에 이런 차이를 발견할 수 있으며, 그런 다음 Client를 함께 수정할지, 업그레이드를 미루거나 Server를 롤백할지 결정할 수 있습니다.

SDK, 서드파티 라이브러리, Server 자체에 대해 버전, 유지 관리자, 업데이트 출처를 기록해야 합니다. 어떤 확장이 더 이상 유지되지 않는다면 지금은 호출이 정상이라도 이후 취약점을 누가 고칠지 담당자가 있어야 합니다.

## MCP Server를 작성할 때 주의할 점은?

### 처음부터 크고 완벽하게 만들려고 하지 말 것

주문 조회를 예로 들어 보겠습니다. Server가 SQL과 범용 HTTP 인터페이스만 제공한다면 모델은 먼저 데이터 테이블이나 URL을 고른 다음 요청을 조립해야 합니다. 인터페이스 수는 적어 보이지만 호출할 때마다 내려야 할 판단은 더 많아집니다.

```text
execute_sql(sql)
file_operation(op, path, data)
call_api(url, method, body)
```

업무에서 사용자 조회, 주문 목록, 보고서 작성만 필요하다면 고정된 조회를 Server에 캡슐화할 수 있습니다. 모델은 사용자 ID만 제출하고 Server는 미리 정의된 쿼리를 실행하므로 매번 SQL을 새로 생성할 필요가 없습니다. 범용 파일 인터페이스도 남겨 둘 수 있지만, 접근을 허용할 디렉터리는 Server가 검사해야 합니다.

```text
get_user_by_id(id)
list_active_orders(user_id)
read_file(path)
write_report(path, content)
```

[Anthropic의 도구 설계 실무](https://www.anthropic.com/research/writing-tools-for-agents)는 실제 작업에서 인터페이스를 고르고, 하나의 도구가 관련 작업을 묶어 처리하도록 허용하라고 권합니다. 입자도(granularity)가 무조건 작을수록 좋은 것은 아닙니다. 주문을 조회할 때 이후 판단에 필요한 상태와 시간을 함께 반환하면 모델이 조회를 여러 번 보내는 일을 줄일 수 있습니다. 다만 반환 필드는 현재 작업에 필요한 범위로 제한해야 합니다.

`description`은 모델이 도구를 구분하도록 도와야 합니다. 예를 들어 `list_active_orders`에는 "활성"이 어떤 상태를 포함하는지, 페이지네이션이 되는지, 주문을 찾지 못했을 때 빈 목록을 반환하는지 오류를 반환하는지를 설명해야 합니다. 이름이 비슷한 도구일수록 차이점을 분명히 적어야 합니다.

예를 들어 슬로우 SQL을 조회하는 도구라면 "슬로우 SQL 로그 조회"뿐 아니라, 서비스 응답이 느리거나, 데이터베이스가 타임아웃되거나, CPU가 급등하면서 데이터베이스와 관련이 있다고 의심될 때 사용하고, 사용자가 네트워크나 메모리 문제를 물을 때는 호출하지 말라고 명시해야 합니다. 이런 제약은 모델이 비슷한 문제를 엉뚱한 도구로 보내는 경우를 줄여 줍니다.

### 큰 파일과 긴 텍스트는 조심할 것

CSV를 읽는다고 해서 파일 전체를 먼저 모델에 넘길 필요는 없습니다. 인터페이스가 먼저 파일명, 크기, 수정 시간, 요약, 읽을 수 있는 범위를 반환하고, 모델이 볼 부분을 정하면 그 chunk를 요청하게 할 수 있습니다. 로그, Markdown, 웹 페이지 HTML도 같은 방식으로 처리할 수 있습니다.

한 번에 얼마나 반환할지는 Host의 남은 컨텍스트, 응답 크기 제한, Server의 메모리와 네트워크 예산을 함께 봐야 합니다. Server는 특정 모델의 tokenizer에 묶이지 않도록 문자 수나 바이트 수로 단일 읽기를 제한할 수 있고, Host는 실제 모델에 맞춰 Token을 계산해 컨텍스트를 구성합니다. 분할한 뒤에도 매번 반환량을 제한해야 하며, 그렇지 않으면 초대형 응답 한 번을 다른 초대형 응답 한 번으로 바꾼 것에 불과합니다.

### 보안 문제를 모델에 대한 신뢰로 해결할 수는 없다

`read_file(path)`가 받는 경로는 외부 입력입니다. Server는 경로를 정규화한 뒤 여전히 접근이 허용된 디렉터리 안에 있는지 검사해야 하며, 모델이 "이건 프로젝트 파일입니다"라고 말했다는 이유만으로 읽어서는 안 됩니다. 데이터베이스 도구 역시 파라미터를 값으로 바인딩해 미리 정의된 SQL에 넣어야 하고, 모델이 조립한 문장을 그대로 실행해서는 안 됩니다. 도구를 발견할 수 있다고 해서 호출자가 그 도구 뒤의 모든 데이터에 접근할 권한이 있는 것은 아닙니다.

주문 조회에 상태와 금액만 필요하다면 반환 객체에서 휴대폰 번호, 이메일, 내부 링크를 빼면 됩니다. 민감한 필드가 정말 필요하다면 호출자 권한에 따라 반환하거나 마스킹하세요. Token과 키는 모델 컨텍스트에 들어가서는 안 됩니다.

쓰기 작업은 구체적인 동작을 따로 확인해야 합니다. 주문 읽기를 허용한다고 환불을 허용하는 것은 아니며, 메일 초안 생성을 허용한다고 발송을 허용하는 것도 아닙니다. Server는 실행 전에 권한을 확인하고 감사를 기록하며, Host는 필요한 확인 상호작용을 제공합니다. 호출 빈도도 Server가 제한해야 정당한 도구 하나가 반복 호출되어 리소스를 소진하는 일을 막을 수 있습니다.

Prompt Injection, Token Passthrough, 리소스 수준 인증, 로컬 Server 격리, 서드파티 Skill/MCP 공급망의 전체 경로는 [LLM/Agent 보안 실전](../system-design/llm-security.md)에서 이어서 볼 수 있습니다.

### MCP Server 최소 예제: 도구 하나부터 동작시키기

Python SDK의 FastMCP 스타일로 날씨 Server를 작성하면 대략 다음과 같습니다. 아래의 import 경로와 실행 방식은 프로젝트에 고정된 SDK 버전에 맞춰 확인해야 하며, 여기서는 `2026-07-28`을 지원하는 SDK 버전과 일치하는지 검증하지 않았습니다.

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("weather-server")

@mcp.tool()
def get_weather(city: str) -> str:
    """지정한 도시의 날씨 정보를 가져옵니다"""
    return f"{city} 오늘은 맑음, 기온 25°C"

@mcp.resource("weather://forecast")
def weather_forecast() -> str:
    """향후 일주일 날씨 예보를 반환합니다"""
    return "향후 7일 날씨 예보..."

if __name__ == "__main__":
    mcp.run()
```

Claude Desktop에서는 다음과 같이 설정할 수 있습니다.

```json
{
  "mcpServers": {
    "weather-server": {
      "command": "uv",
      "args": ["run", "--with", "mcp", "/path/to/weather_server.py"]
    }
  }
}
```

먼저 MCP Inspector로 프로세스가 시작되는지, 도구가 발견되는지 확인할 수 있습니다.

```bash
# Python Server
npx @modelcontextprotocol/inspector uv run --with mcp /path/to/weather_server.py

# Node Server
npx @modelcontextprotocol/inspector node build/index.js
```

Inspector에서 `get_weather`가 목록에 나오는지 먼저 확인한 다음, `city`를 넘겨 호출해 보세요. 이 함수는 현재 고정된 날씨 문자열을 반환하므로 호출 체인을 관찰하는 용도일 뿐이며, 실제 날씨를 조회하려면 날씨 데이터 소스를 연동해야 합니다.

Inspector는 실행되는데 Claude Desktop에서 시작에 실패한다면 먼저 `mcp.log`에서 명령 경로, 작업 디렉터리, 의존성 오류를 확인하세요. 가상 환경 인터프리터를 쓰거나 `uv run --with mcp ...`로 의존성을 선언하면 전역 Python 환경에 대한 의존을 줄일 수 있습니다. 프로덕션 배포에서는 SDK 버전도 고정해야 하며, 버전을 지정하지 않은 명령을 재현 가능한 환경으로 간주해서는 안 됩니다.

## Inspector로 원격 Server 검증하기

위 예제는 stdio로 로컬 프로세스를 실행했습니다. 원격 Server의 연결 협상, 도구 발견, 호출을 관찰하려면 계속 [MCP Inspector](https://github.com/modelcontextprotocol/inspector)를 쓰되 Streamable HTTP 연결로 바꾸면 됩니다.

여기서는 [Parallel Search MCP](https://docs.parallel.ai/integrations/mcp/search-mcp)를 예로 듭니다. 웹 검색 `web_search`와 웹 페이지 내용 추출 `web_fetch`를 제공하며, 익명 진입점은 `https://search.parallel.ai/mcp`입니다. Parallel 계정이나 API Key가 필요 없고, 무료 접근에는 속도 제한이 있습니다.

아래에서는 Inspector 2.5.0을 사용하며 Node.js 22.19.0 이상이 필요합니다. 터미널에서 먼저 도구 목록을 조회합니다.

```bash
npx --yes @modelcontextprotocol/inspector@2.5.0 --cli \
  https://search.parallel.ai/mcp --transport http --method tools/list
```

`--transport http`는 Streamable HTTP를 지정합니다. Inspector는 Server가 지원하는 프로토콜 revision에 따라 최신 무상태 흐름이나 호환되는 구버전 초기화 흐름을 선택한 뒤 `tools/list`를 보냅니다. 반환 결과에서 `web_search`, `web_fetch`와 각 파라미터 Schema를 볼 수 있어야 합니다. 이 익명 예제에서는 `Authorization` 요청 헤더를 보내지 않습니다.

이어서 검색 도구를 한 번 호출해 Java 가상 스레드에 관한 공식 자료를 찾아 봅니다.

```bash
npx --yes @modelcontextprotocol/inspector@2.5.0 --cli \
  https://search.parallel.ai/mcp --transport http \
  --method tools/call --tool-name web_search \
  --tool-arg 'objective=OpenJDK의 Java 가상 스레드 관련 공식 설명 찾기' \
  --tool-arg 'search_queries=["OpenJDK JEP 444 virtual threads"]'
```

`objective`와 `search_queries`는 모두 필수 파라미터이며, 후자는 JSON 배열입니다. 도구 결과에는 출처 URL과 내용 발췌가 포함되므로 링크를 따라가 답변을 검증할 수 있습니다. 문제를 조사할 때는 연결 실패, JSON-RPC 오류, 도구가 반환한 `isError: true`를 구분해야 합니다. HTTP 200을 받았다고 해서 도구 실행이 성공했다는 뜻은 아닙니다.

검색이나 추출을 실행하면 검색어, 대상 URL, 전달한 목표 설명 등의 컨텍스트가 Parallel로 전송되므로, 제3자에게 맡겨도 되는 내용만 사용하세요. 여기 CLI 명령은 실행이 끝나면 연결이 끊어지며 다른 Host에 서비스를 설치하지 않습니다. 이후 Agent에서 이 도구를 활성화하면 Agent가 작업에 필요하다고 판단할 때 스스로 호출할 수도 있으므로, 사용이 끝나면 해당 Host에서 비활성화하거나 연결을 제거할 수 있습니다.

## 연동 시 프로토콜 revision 기록하기

같은 Server가 Inspector에서는 호출되는데 IDE로 옮기면 도구를 찾지 못한다면, 어떻게 원인을 찾아야 할까요?

먼저 두 요청에 사용된 프로토콜 버전, SDK 버전, 호출 신원을 대조합니다. 예를 들어 이전 클라이언트가 초기화 핸드셰이크를 사용한다면 핸드셰이크 때 선언한 기능을 확인합니다. 새 버전 클라이언트라면 이번 요청의 `_meta`와 `tools/list` 결과를 확인합니다. 같은 Server에 연결하더라도 사용자에 따라 보이는 도구가 다를 수 있습니다.

`tools/list`에 목표 도구가 이미 있다면, Host가 그 도구를 모델에 제공했는지 확인합니다. 모델이 도구를 봤는데도 선택하지 않았을 때 비로소 도구 이름, 설명, 사용자 질문이 서로 맞는지 추가로 살펴봐야 합니다.

## 정리

처음에 든 예시로 돌아가 보겠습니다. Git 커밋 기록을 조회하는 메서드는 한 번만 구현하면 되고, MCP 덕분에 서로 다른 애플리케이션이 같은 프로토콜로 이를 발견하고 호출할 수 있습니다. 커밋 설명을 확인한 뒤 diff를 더 조회할지는 모델이 판단하게 할 수도 있고, 워크플로에 직접 정해 둘 수도 있습니다. 어느 저장소를 읽을 수 있는지는 여전히 서버 측에서 검증해야 합니다.
