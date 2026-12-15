---
title: "Claude Code Hooks 상세 해설: 라이프사이클 훅과 자동화 워크플로"
description: Claude Code 라이프사이클에서 출발해 Hooks의 트리거 시점, handler 유형, 입출력, 보안 차단, 자동 포매팅, 알림을 설명하고, 프롬프트 속 느슨한 제약을 감사 가능하고 재사용 가능한 자동화 동작으로 바꾸는 방법을 다룹니다.
category: AI 코딩 원리
tag:
  - Claude Code
  - Hooks
  - AI Agent
  - AI 코딩
head:
  - - meta
    - name: keywords
      content: Claude Code,Hooks,라이프사이클 훅,AI 코딩,자동화 워크플로,PreToolUse,PostToolUse,UserPromptSubmit,SessionStart,권한 제어
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/principles/claude-code-hooks.md

Claude Code/Codex로 코드를 작성하다 보면 어느 단계부터 많은 사람이 같은 문제에 부딪힙니다.

문제는 보통 모델 능력에 있지 않습니다.

오히려 반대로, 너무 일을 잘한다는 데 있습니다. 파일을 고치고, 명령을 실행하고, 프로젝트 구조를 조회하고, 스크립트를 생성하고, 아주 긴 작업을 한 번에 처리하기도 합니다. 그러다 보니 자연스럽게 더 많은 동작을 맡기게 됩니다.

그러면 이런 걱정이 생깁니다. 파일을 고친 뒤 이번에는 포매팅을 깜빡하지 않을까? Bash 명령을 실행하려 할 때 실수로 `rm -rf`를 붙이지 않을까? 슬쩍 `.env`, `.git/`, 운영 설정을 건드리지 않을까? 권한 팝업에서 멈췄을 때 터미널을 계속 지켜보지 않아도 될까? ......

이런 문제는 모두 프롬프트만으로 해결하기에 적합하지 않습니다. 프롬프트의 제약은 힘이 약해서 완전히 보장할 수 없기 때문입니다.

이럴 때 필요한 것이 Hooks입니다. Hooks는 바로 이런 문제를 해결하며, 자동으로 트리거되어 실행됩니다.

두 방식의 차이는 그림 한 장으로 먼저 정리할 수 있습니다.

![Prompt 알림은 컨텍스트와 모델의 기억에 의존하지만, Hooks 검문소는 자동 트리거, 스크립트 감사, 위험 차단을 통해 동작이 반드시 일어나도록 보장한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hooks-vs-prompts-guarantee.webp)

저는 Hooks를 Claude Code 워크플로에 놓인 고정 검문소로 이해하는 편이 좋다고 생각합니다. 세션 시작, 사용자의 Prompt 제출, 도구 호출 전후, 컨텍스트 압축 전후에 각각 처리 동작을 걸 수 있습니다.

## Hooks란 무엇인가

Hook 설정에서 중요한 것은 이벤트와 handler입니다. 이벤트는 언제 트리거할지를 결정하고, handler는 그 시점의 입력을 받아 구체적인 동작을 수행합니다.

예를 들어 `command` handler를 `PostToolUse`에 걸어 두면, Claude가 파일을 성공적으로 수정한 뒤 Claude Code가 이번 도구 호출의 JSON을 스크립트에 넘기고, 스크립트가 formatter를 실행할지 결정합니다. 이 과정에서 Claude가 프롬프트를 다시 읽을 필요가 없고, 스크립트를 따로 꺼내 단독으로 테스트할 수도 있습니다.

handler는 shell command에 국한되지 않습니다. 공식적으로 HTTP endpoint, MCP 도구, LLM prompt 같은 형태도 지원합니다(공식 문서 [Hooks reference](https://code.claude.com/docs/en/hooks)의 "Hook handler fields" 절 참고).

![Claude Code 공식 문서 Hooks reference 페이지에 나열된 다섯 가지 handler: command, http, mcp_tool, prompt, agent](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hooks-handler-types-official-docs.png)

아래 그림은 자주 쓰는 트리거 지점을 표시한 것입니다.

![Claude Code Hooks는 SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, PermissionRequest, PreCompact 등 라이프사이클 지점을 중심으로 자동 실행된다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-code-hooks-lifecycle-map.webp)

Hook handler는 크게 다섯 종류입니다.

| 유형       | 하는 일                                  | 적합한 시나리오                                   |
| ---------- | ---------------------------------------- | ------------------------------------------------- |
| `command`  | shell command 실행                       | 포매팅, 로그, 보안 차단, 알림                     |
| `http`     | 이벤트 JSON을 URL로 POST                 | 팀 감사 서비스, 원격 알림, 중앙 집중식 정책       |
| `mcp_tool` | 연결된 MCP server의 도구 호출            | 기존 MCP 기능 재사용                              |
| `prompt`   | 모델 판단을 한 번 거쳐 yes/no 스타일 JSON 반환 | 가벼운 판단, 예: Stop 전에 작업 완료 여부 확인 |
| `agent`    | 도구 접근 권한을 가진 subagent를 띄워 검증 | 파일 읽기, 코드 검색, 명령 실행이 필요한 검증   |

다만 이 다섯 가지 handler를 모든 이벤트에서 쓸 수 있는 것은 아닙니다.

- `PreToolUse`, `PostToolUse`, `PermissionRequest`, `Stop` 등의 이벤트는 다섯 가지 유형을 모두 지원합니다.
- `Notification`, `PreCompact`, `ConfigChange` 등의 이벤트는 `prompt`와 `agent`를 지원하지 않습니다.
- `SessionStart`, `Setup`은 `command`와 `mcp_tool`만 지원합니다.

command가 아닌 handler를 사용할 계획이라면, 먼저 해당 이벤트의 호환 범위를 확인하는 것이 좋습니다.

이 단계는 AI에게 맡기면 됩니다. 제가 쓴 이 글이나 공식 문서 링크를 사용 중인 Coding Agent에게 건네주기만 하면 됩니다.

확정적으로 스크립트로 작성할 수 있는 규칙은 `command`에 우선적으로 맡기세요. 스크립트는 Claude Code와 분리해서 단독으로 실행할 수 있고, 실패 원인도 재현하기 더 쉽습니다.

검증 과정에서 코드를 읽고, 테스트를 실행하고, 종합적으로 판단해야 할 때만 `prompt`나 `agent`를 고려하세요. 그중 `agent` hooks는 공식 문서에서 여전히 experimental로 표시되어 있으므로, 도입 전에 추가 디버깅 비용을 계산에 넣어야 합니다.

다섯 가지 handler의 관계는 다음과 같습니다.

![Hook handler에는 command, http, mcp_tool, prompt, agent가 있으며, 안정적이고 감사 가능한 command 스크립트를 우선 사용한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hook-handler-types.webp)

## Hooks는 어떤 문제를 해결하는가

`CLAUDE.md`에 "코드를 수정한 뒤 Prettier를 실행해 주세요"라고 적어 두었다고 해 봅시다. 이 설명은 컨텍스트에 들어가고 Claude는 보통 그대로 따르지만, 작업이 길어지거나 그 사이에 새 요구가 끼어들면 빠뜨릴 수도 있습니다. 프로젝트 규칙이 아직 정리되지 않았다면 먼저 [CLAUDE.md 모범 사례](https://javaguide.cn/ai-coding/practices/claude-md-best-practices.html)를 살펴보세요.

"`.env`를 수정하지 마라"도 같은 문제가 있습니다. 자연어는 의도를 설명할 수는 있어도 파일을 쓸 때마다 경로를 강제로 검사할 수는 없습니다. 규칙을 `PreToolUse`에 연결하면 스크립트가 대상 파일을 읽고 민감한 경로에 해당할 때 곧바로 차단할 수 있습니다. 포매팅은 `PostToolUse`에 두어 방금 수정한 파일만 처리하게 할 수 있습니다.

이런 메커니즘은 pre-commit, CI, lint-staged, CODEOWNERS, branch protection과 역할이 비슷합니다. 포매팅, 위험 명령 검사, 권한 알림 같은 고정된 동작을 프로세스에 넣고, 점검 가능한 실행 결과를 남기는 것입니다. Hooks는 Claude Code 라이프사이클에서 바로 이 부분을 채워 줍니다.

## Hooks 최소 설정

Hook은 Claude Code의 settings 파일에 설정합니다. 자주 쓰는 위치는 세 곳입니다.

| 위치                          | 적용 범위                     | 넣기 적합한 것                    |
| ----------------------------- | ----------------------------- | --------------------------------- |
| `~/.claude/settings.json`     | 현재 사용자의 모든 프로젝트   | 개인 알림, 개인 습관              |
| `.claude/settings.json`       | 현재 프로젝트, 저장소에 커밋 가능 | 팀 공유 규칙, 프로젝트 수준 보안 제한 |
| `.claude/settings.local.json` | 현재 프로젝트, 로컬 머신 전용 | 커밋하기에 적합하지 않은 개인 설정 |

공식적으로는 managed policy, 플러그인의 `hooks/hooks.json`, skill이나 agent frontmatter 안의 hooks도 지원합니다.

평소 프로젝트를 작성할 때는 위의 세 가지만 기억하면 충분합니다.

최소 설정은 다음과 같습니다.

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "jq -r '.tool_input.file_path' | xargs npx prettier --write"
          }
        ]
      }
    ]
  }
}
```

풀어 보면 사실 세 계층입니다.

- `PostToolUse`는 이벤트 이름으로, 도구 호출이 성공한 뒤에 트리거된다는 뜻입니다.
- `matcher`는 필터 조건입니다. 여기에 `Edit|Write`라고 쓰면 Claude Code가 `Edit`이나 `Write`로 파일을 수정한 뒤에만 트리거됩니다. 도구 이름 matcher는 `|`로 구분할 수 있고, Claude Code v2.1.191부터는 `,`로 구분하면서 양쪽에 공백을 두는 것도 가능합니다. 하이픈이 들어간 정확한 matcher는 v2.1.195 이상이 필요하며, 이전 버전에서는 `^...$`로 전체 일치를 한정할 수 있습니다.
- `hooks` 배열 안에 실제로 실행되는 handler가 들어 있습니다. 여기서는 `command` 하나이며, stdin의 JSON에서 방금 편집한 파일 경로를 꺼내 Prettier에 넘깁니다.

예시는 짧게 보이려고 명령을 JSON에 바로 적었습니다. 실제 프로젝트에서는 명령이 길어지기 시작하거나 프로젝트 안의 스크립트를 참조해야 한다면, 독립된 파일로 작성하고 `${CLAUDE_PROJECT_DIR}`로 가리키는 방식을 더 권장합니다.

```json
{
  "type": "command",
  "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/format-after-edit.sh",
  "args": []
}
```

공식 문서는 프로젝트 경로나 플러그인 경로 같은 플레이스홀더를 참조할 때 exec form을 우선 사용하라고 권장합니다. `args`의 각 요소는 독립된 인자 하나로 스크립트에 전달되며 shell의 단어 분리를 거치지 않으므로, 경로에 공백, 괄호, 특수 문자가 있어도 다시 쪼개지지 않습니다.

`matcher`를 생략하거나, 빈 문자열을 쓰거나, `.*`를 쓰면 이 hook group은 해당 이벤트가 트리거될 때마다 모두 일치합니다. 포매팅 작업이라면 도구를 호출할 때마다 formatter가 실행된다는 뜻일 수 있고, 권한 이벤트에 걸면 모든 권한 팝업이 같은 자동 처리 로직으로 넘어갈 수 있습니다.

matcher는 실제 입력에 맞춰 쓰는 것이 좋습니다. 파일 포매팅에는 `Edit|Write`를, shell 위험 검사에는 `Bash`를 매칭하면 불필요한 호출이 줄고, 로그에서 어떤 규칙이 결과를 만들었는지 찾아내기도 쉽습니다.

## Hook 입출력은 어떻게 동작하는가

Hook이 트리거되면 Claude Code는 이벤트 컨텍스트를 JSON으로 handler에 전달합니다.

- `command` hook이라면 이 JSON은 stdin으로 들어갑니다.
- `http` hook이라면 이 JSON이 POST body로 서버에 전송됩니다.

모든 이벤트에는 다음과 같은 공통 필드가 있습니다.

| 필드              | 의미                              |
| ----------------- | --------------------------------- |
| `session_id`      | 현재 세션 ID                      |
| `transcript_path` | 세션 JSONL 파일 경로              |
| `cwd`             | hook이 트리거된 시점의 작업 디렉터리 |
| `permission_mode` | 현재 권한 모드, 일부 이벤트에만 있음 |
| `hook_event_name` | 트리거된 이벤트 이름              |

도구 관련 이벤트에는 `tool_name`과 `tool_input`도 포함됩니다.

예를 들어 Claude Code가 `npm test`를 실행하려 할 때, `PreToolUse`는 다음과 같은 입력을 받을 수 있습니다.

```json
{
  "session_id": "abc123",
  "cwd": "/Users/example/project",
  "hook_event_name": "PreToolUse",
  "tool_name": "Bash",
  "tool_input": {
    "command": "npm test"
  }
}
```

그래서 Hook 스크립트에서 매우 흔히 보이는 부분은 다음과 같습니다.

```bash
INPUT="$(cat)"
TOOL_NAME="$(echo "$INPUT" | jq -r '.tool_name // empty')"
COMMAND="$(echo "$INPUT" | jq -r '.tool_input.command // empty')"
```

JSON은 `jq`로 파싱하시길 권합니다. grep으로 직접 필드를 조합하지 마세요.

여기서는 일반 스크립트 습관대로 아무렇게나 쓰면 안 됩니다.

Claude Code는 모든 종료 코드에서 stdout을 검사합니다. 앞쪽 공백을 제거한 뒤 첫 문자가 `{`이면 JSON으로 파싱을 시도합니다. 구조화된 결정을 반환하려면 `exit 0`을 쓰고 stdout에 디버그 로그를 섞지 않는 것이 좋습니다. 오류 원인과 디버그 정보는 `stderr`에 씁니다. 차단하고 싶다면 대부분의 이벤트에서 `exit 2`를 사용합니다. 일반적인 0이 아닌 오류는 많은 경우 hook 오류일 뿐이고 흐름은 계속됩니다.

가장 밟기 쉬운 함정은 `exit 1`입니다.

일반 shell 스크립트에서 `exit 1`은 흔히 실패를 뜻합니다. 하지만 Claude Code Hooks에서는 stdout이 비어 있거나, 일반 텍스트이거나, JSON이 검증을 통과하지 못하면 `exit 1`은 대부분의 hook event에서 차단하지 않는 오류일 뿐이며 흐름이 계속됩니다. stdout이 이벤트 schema에 맞는 JSON이라면, 표준 결정 모델을 쓰는 이벤트는 이 종료 코드를 무시하고 JSON의 필드에 따라 결과를 처리합니다.

이어서 JSON 출력입니다.

더 세밀하게 제어하고 싶다면, 예를 들어 `PreToolUse`에서 `allow`, `deny`, `ask`, `defer`를 반환하려면 `exit 0`을 쓰고 stdout에는 JSON 객체 하나만 출력하는 것을 권장합니다.

예를 들어 도구 호출 한 번을 거부하는 경우는 다음과 같습니다.

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "Database writes are not allowed"
  }
}
```

`PermissionRequest`라면 구조가 또 다르며, 핵심은 `decision.behavior`입니다.

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PermissionRequest",
    "decision": {
      "behavior": "allow"
    }
  }
}
```

stdout을 로그 출력용으로 쓰지 마세요.

JSON을 출력할 거라면 stdout에는 JSON만 두세요. 디버그 정보는 stderr나 로그 파일에 씁니다. 그렇지 않으면 `JSON validation failed`를 만나기 쉽고, 설정만 들여다보며 자신을 의심하게 됩니다.

스크립트가 `exit 2`를 반환해도 Claude Code는 stdout에 있는 schema에 맞는 JSON을 여전히 읽습니다. 차단을 지원하는 이벤트에서 `exit 2`의 차단 결과는 JSON으로 덮어쓸 수 없고, 유효한 JSON 차단 사유가 없을 때에야 Claude Code가 stderr를 사용합니다. `PermissionRequest`는 예외로, `exit 2` 차단을 받지 않으며 승인이든 거부든 `decision` 객체로 반환해야 합니다.

같은 이벤트에서 여러 Hook이 동시에 일치하면 Claude Code는 모두 끝까지 실행한 다음 결과를 병합합니다. 한 Hook이 deny를 반환해도 옆의 다른 Hook이 로그를 쓰거나, HTTP 요청을 보내거나, 파일을 수정하는 것을 막지 못합니다. `PreToolUse`에서 여러 결정을 병합할 때는 더 엄격한 결과를 채택합니다.

따라서 Hook이 로그를 쓰거나, 요청을 보내거나, 파일을 수정한다면 실행할지 여부를 스스로 판단해야 합니다. 다른 보안 Hook이 먼저 실행되어 위험을 먼저 막아 주리라고 가정해서는 안 됩니다.

도구 입력을 수정할 때도 절제가 필요합니다. 공식 문서는 특별히 이렇게 경고합니다. **여러 Hook이 같은 도구 입력을 수정하려 하면 마지막에 완료된 것이 적용되는데, Hook은 병렬로 실행되므로 어느 것이 마지막에 끝날지는 안정적이지 않습니다.**

또한 `command` Hook은 현재 사용자의 권한으로 shell 명령을 직접 실행합니다. 현재 사용자가 조작할 권한이 있는 파일에 접근하고, 수정하고, 삭제까지 할 수 있으므로, 서드파티 스크립트를 연결하기 전에는 반드시 내용을 이해하고 단독으로 테스트해야 합니다.

![Claude Code 공식 문서는 command Hook이 현재 사용자 권한으로 shell 명령을 실행하며 파일에 접근, 수정, 삭제할 수 있다고 경고한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hooks-security-warning-official-docs.png)

## 자주 쓰는 라이프사이클 이벤트 이해하기

공식 문서에 나열된 이벤트는 꽤 많아서 세션, 도구, 권한, 서브 agent, 작업, 설정 변경, 작업 트리, MCP elicitation까지 다양합니다.

이벤트 이름은 많지만 처음에 실제로 자주 쓰는 것은 몇 가지뿐입니다. 세션 시작, 사용자의 Prompt 제출, 도구 실행 전, 도구 실행 후, 권한 결정, 응답 중지, 컨텍스트 압축입니다.

| 이벤트              | 트리거 시점                           | 적합한 용도                                      |
| ------------------- | ------------------------------------- | ------------------------------------------------ |
| `SessionStart`      | 세션 시작 또는 재개 시                | 동적 컨텍스트 주입, 환경 로드, 압축 후 규칙 보충 |
| `UserPromptSubmit`  | 사용자가 Prompt를 제출한 뒤, Claude가 처리하기 전 | Prompt 감사, 가벼운 차단, 동적 컨텍스트 보충 |
| `PreToolUse`        | 도구 호출 실행 전                     | 위험 명령 차단, 민감 파일 보호, 도구 입력 수정   |
| `PermissionRequest` | 도구 호출에 권한 결정이 필요할 때     | 권한 감사, 또는 아주 좁은 범위의 자동 승인       |
| `PostToolUse`       | 도구 호출 성공 후                     | 포매팅, 로그 기록, lint, 컨텍스트 보충           |
| `Notification`      | Claude Code가 알림을 보낼 때          | 데스크톱 알림, 모바일 푸시                       |
| `Stop`              | Claude가 한 턴의 응답을 마칠 때       | 완료 알림, 품질 게이트, 계속 처리하도록 알림     |
| `PreCompact`        | 컨텍스트 압축 전                      | 상태 백업, 부적절한 압축 차단                    |
| `PostCompact`       | 컨텍스트 압축 후                      | 요약 기록, 외부 상태 동기화                      |

그 아래에는 고급 이벤트들이 있습니다. 존재한다는 것만 알아 두고, 필요할 때 공식 Reference를 찾아보거나 AI에게 바로 물어보면 됩니다.

| 분류                | 이벤트                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------- |
| 세션과 설정         | `Setup`, `InstructionsLoaded`, `ConfigChange`, `CwdChanged`, `DirectoryAdded`, `FileChanged`, `SessionEnd` |
| 프롬프트와 표시     | `UserPromptExpansion`, `MessageDisplay`, `TeammateIdle`                                                    |
| 도구와 권한         | `PermissionDenied`, `PostToolUseFailure`, `PostToolBatch`                                                  |
| 서브 agent와 작업   | `SubagentStart`, `SubagentStop`, `TaskCreated`, `TaskCompleted`                                            |
| 작업 트리와 MCP 양식 | `WorktreeCreate`, `WorktreeRemove`, `Elicitation`, `ElicitationResult`                                    |
| 중지 보충           | `StopFailure`                                                                                              |

헷갈리기 쉬운 이벤트 몇 가지는 실제 트리거 순서에 따라 구분해야 합니다.

`PreToolUse`는 도구가 실행되기 전에 발생합니다. Bash 명령 검사, `.env` 보호, 운영 설정 쓰기 제한은 모두 이 단계에 두어야 부작용이 생기기 전에 스크립트가 거부 결과를 반환할 기회가 있습니다.

`PostToolUse`는 도구가 성공한 뒤에 발생하므로 마무리 작업에 적합하고, 첫 번째 보안 관문으로는 적합하지 않습니다. 예를 들어 포매팅은 여기에 둘 수 있지만, 민감 파일 보호를 이것에만 맡기면 안 됩니다. 파일이 이미 수정된 뒤이기 때문입니다. 여전히 JSON으로 Claude에게 피드백을 주거나 도구 출력을 교체할 수는 있지만, 방금 일어난 도구 호출을 되돌릴 수는 없습니다.

`PermissionRequest`는 도구 호출에 권한 결정이 필요해 Claude Code가 권한을 요청하려 할 때 트리거되며, 이번 요청을 승인하거나 거부할 수 있습니다. 인터랙티브 모드에서는 보통 권한 확인 창이 표시됩니다. 확인 창을 표시할 수 없는 백그라운드 비인터랙티브 subagent도 이 Hook을 실행하며, 결정을 반환하는 Hook이 없으면 도구 호출은 거부됩니다. `-p` 비인터랙티브 모드에서는 Agent SDK의 `canUseTool` 콜백만 이 권한 요청 흐름을 제공하므로, 일반적인 `claude -p`는 `PreToolUse`로 자동 권한 결정을 내려야 합니다. 반드시 안정적으로 실행되어야 하는 위험 검사는 여전히 `PreToolUse`에 두어야 하며, 자동 승인도 matcher와 입력 조건을 함께 좁혀서 전역 허용이 되지 않도록 해야 합니다.

`Stop`은 "작업 완료"와 같지 않습니다. Claude가 이번 턴의 응답을 끝내려 할 때 트리거될 뿐입니다. Stop hook으로 품질 게이트를 만든다면 루프를 방지해야 합니다. 공식적으로 `stop_hook_active` 필드를 제공해, 현재 이미 Stop hook에 의해 계속 진행 중인지 판단할 수 있게 합니다. 연속 차단이 8회에 이르면 Claude Code는 Hook의 차단을 무시하고 이번 턴의 응답을 종료합니다.

`PreCompact`는 압축을 막을 수 있지만, `PostCompact`는 이미 완료된 압축 결과를 바꿀 수 없습니다. 압축 후에 규칙을 다시 주입하는 더 흔한 방법은 `SessionStart`에 `compact` matcher를 조합하는 것입니다. 컨텍스트 압축과 규칙 복원은 Context Engineering의 일부이며, 더 알고 싶다면 [컨텍스트 엔지니어링 실전 가이드](https://javaguide.cn/ai/agent/context-engineering.html)를 참고하세요.

## 바로 쓸 수 있는 최소 예시 세 가지

실제로 시작한다면 세 가지 예시부터 해 보시길 권합니다. 하나는 알림만 담당하고, 하나는 파일 수정 후의 마무리를 담당하며, 하나는 도구 실행 전에 차단하는 역할입니다.

이 예시들은 저위험, 자동화 이익, 보안 마지노선이라는 세 가지 시나리오를 정확히 포괄합니다.

### Notification, Claude가 당신을 필요로 할 때 알림 띄우기

코드를 거의 건드리지 않아 위험이 가장 낮으므로 첫 번째로 설정하기에 적합합니다.

macOS에서는 `~/.claude/settings.json`에 다음과 같이 쓸 수 있습니다.

```json
{
  "hooks": {
    "Notification": [
      {
        "matcher": "permission_prompt",
        "hooks": [
          {
            "type": "command",
            "command": "osascript -e 'display notification \"Claude Code needs your attention\" with title \"Claude Code\"'"
          }
        ]
      }
    ]
  }
}
```

여기서 `matcher`에 `permission_prompt`를 쓰면 Claude가 도구 호출 승인을 필요로 할 때만 알림이 갑니다. 이 알림은 보통 권한 요청이 약 6초 동안 대기한 뒤에야 트리거되며, 확인 절차가 시작되자마자 즉시 전송되는 것은 아닙니다. 모든 알림을 트리거하고 싶다면 matcher를 생략하거나 빈 문자열로 쓰면 됩니다. 공식 문서에 나열된 Notification matcher에는 `idle_prompt`, `auth_success`, `elicitation_dialog` 등도 있습니다.

macOS에서 알림이 뜨지 않는다면 먼저 터미널에서 직접 실행해 보세요.

```bash
osascript -e 'display notification "test"'
```

그런 다음 시스템 설정에서 Script Editor의 알림 권한을 켜 주세요. 이 함정은 매우 흔합니다. Hook은 이미 트리거되었는데 시스템이 알림을 표시하지 못하게 했을 수 있습니다.

### PostToolUse, 파일 수정 후 자동 포매팅

프런트엔드 프로젝트에서 가장 흔한 것은 `Edit`이나 `Write`로 수정한 뒤 Prettier를 실행하는 것입니다.

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "jq -r '.tool_input.file_path' | xargs npx prettier --write"
          }
        ]
      }
    ]
  }
}
```

이 설정에는 세 가지 핵심 정보가 있습니다.

`matcher`는 `Edit|Write`만 매칭하므로, 파일 읽기, Bash 실행, MCP 도구 호출은 포매팅을 트리거하지 않습니다.

`command`는 stdin JSON에서 `.tool_input.file_path`를 가져와 `npx prettier --write`에 넘깁니다.

이 Hook은 `PostToolUse`에 있으므로 "도구 실행 후 마무리" 역할을 합니다. formatter가 실패했을 때는 오류가 그대로 드러나게 할 수도 있고, 스크립트로 바꿔 파일 확장자에 따라 다른 formatter를 선택하게 할 수도 있습니다.

예를 들어 조금 더 안정적인 스크립트는 다음과 같습니다.

```bash
#!/usr/bin/env bash
set -euo pipefail

file="$(jq -r '.tool_input.file_path // empty')"

case "$file" in
  *.js|*.jsx|*.ts|*.tsx|*.json|*.md)
    npx prettier --write "$file"
    ;;
esac
```

Hook에는 마법이 없습니다. Java 프로젝트라면 `spotlessApply`, `google-java-format` 또는 프로젝트에 이미 있는 포매팅 명령으로 바꿔야 합니다. Python 프로젝트라면 `ruff format`일 수 있습니다. 먼저 프로젝트에 이미 있는 도구에 맞추고, Hook을 쓰겠다고 새로운 포매팅 체계를 만들지 마세요.

### PreToolUse, 위험한 명령과 민감한 파일 차단

`PreToolUse`는 도구 실행 전에 `tool_name`과 `tool_input`을 제공합니다. 스크립트가 먼저 명령과 파일 경로를 검사하고, 위험에 해당하면 이번 호출을 곧바로 거부할 수 있습니다.

먼저 `.claude/hooks/guard.sh` 같은 스크립트를 작성합니다.

```bash
#!/usr/bin/env bash
set -euo pipefail

input="$(cat)"
tool="$(jq -r '.tool_name // empty' <<<"$input")"
command="$(jq -r '.tool_input.command // empty' <<<"$input")"
file="$(jq -r '.tool_input.file_path // empty' <<<"$input")"

if [[ "$tool" == "Bash" ]] && [[ "$command" =~ rm[[:space:]]+-rf|chmod[[:space:]]+-R[[:space:]]+777 ]]; then
  echo "Blocked risky shell command: $command" >&2
  exit 2
fi

if [[ "$tool" == "Edit" || "$tool" == "Write" ]]; then
  case "$file" in
    *.env|*.env.*|*/.env|*/.git/*|*id_rsa*|*id_ed25519*)
      echo "Blocked sensitive file edit: $file" >&2
      exit 2
      ;;
  esac
fi

exit 0
```

실행 권한을 줍니다.

```bash
chmod +x .claude/hooks/guard.sh
```

그런 다음 프로젝트 수준 `.claude/settings.json`에 연결합니다.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/guard.sh"
          }
        ]
      }
    ]
  }
}
```

이 스크립트는 도구 실행 전에 놓이며, 반환 값으로 처리 결과를 표현합니다. 위험에 해당하면 원인을 stderr에 쓰고 `exit 2`를 실행합니다. Claude Code는 이번 도구 호출을 막고 그 원인을 Claude에게 피드백합니다.

실제 프로젝트에서는 민감 목록을 자신의 상황에 맞게 고쳐야 합니다. 운영 설정, 자격 증명 파일, 마이그레이션 스크립트, 락 파일, CI 설정을 차근차근 추가해 나갈 수 있습니다.

여기서 명령 블랙리스트 하나에만 기대서는 안 됩니다. 예를 들어 `rm *`만 막는다고 해서 `/bin/rm`이나 `find -delete` 같은 변형까지 막을 수 있는 것은 아닙니다. 위험도가 높은 작업은 경로 제한, 권한 설정, Hooks, Sandbox, CI, 사람의 Review를 함께 결합하는 것이 좋습니다.

## command가 아닌 Hook은 어떻게 고를까

`command`는 로컬 머신에서 완결되는 확정적 작업에 적합하며, 앞서 본 포매팅, 알림, 명령 차단이 모두 여기에 속합니다. 스크립트를 독립적으로 디버깅할 수 있고 코드 리뷰 대상에 넣기도 쉽습니다.

팀에서 감사 기록을 중앙에서 수집하거나 원격 정책을 실행해야 한다면 `http`를 쓸 수 있습니다. 서버가 반환하는 JSON body는 command hook의 JSON 출력 형식에 따라 처리됩니다. HTTP 상태 코드 자체는 도구 호출을 차단하지 않습니다. 서버는 2xx를 반환하고 response body에 schema에 맞는 결정 필드를 제공해야 합니다.

`mcp_tool`은 이미 연결된 MCP server를 호출하는 데 씁니다. OAuth를 트리거하지 않으며 연결을 대신 만들어 주지도 않습니다. `SessionStart`, `Setup` 같은 이벤트는 비교적 일찍 발생하므로, 이 시점에 MCP server가 아직 준비되지 않았다면 호출은 바로 실패합니다.

`prompt`는 Hook 입력을 바탕으로 모델 판단을 한 번 수행하며, 예를 들어 Stop 전에 작업 완료 여부를 확인할 때 씁니다. 검증에 파일 읽기, 코드 검색, 명령 실행이 더 필요하다면 `agent`를 쓸 수 있지만, 현재로서는 여전히 experimental 기능입니다.

선택할 때는 먼저 판단 근거가 어디에 있는지 보세요. 규칙이 전적으로 입력 필드와 스크립트로 결정된다면 `command`를, 결과가 팀 서비스로 들어가야 한다면 `http`를, 이미 쓸 수 있는 MCP 도구가 있다면 `mcp_tool`을 고릅니다. 의미 기반 판단을 확정적인 규칙으로 쓸 수 없을 때에만 `prompt`나 `agent`를 도입하세요.

## Hooks와 Skills는 어떻게 구분하는가

이 두 개념도 특히 헷갈리기 쉽습니다.

Skills는 `SKILL.md`를 통해 Coding Agent의 능력을 확장합니다. Coding Agent는 작업을 수행할 때 관련 skill을 쓸지 스스로 결정하며, 사용자가 `/skill-name`으로 명시적으로 호출할 수도 있습니다.

Skill의 본문은 사용할 때만 컨텍스트에 로드되므로(점진적 로딩), 긴 절차, 체크리스트, 프로젝트 지식, 스크립트, 참고 자료를 축적하는 데 매우 적합합니다.

![Skill 점진적 공개](https://oss.javaguide.cn/github/javaguide/ai/skills/agent-skills-progressive-disclosure.webp)

Skills와 Prompt, MCP, Function Calling의 역할 분담을 체계적으로 이해하고 싶다면 [Agent Skills란? Prompt, MCP와 정확히 무엇이 다른가?](https://javaguide.cn/ai/agent/skills.html)를 보세요.

![Agent 실행 경로](https://oss.javaguide.cn/github/javaguide/ai/skills/skill-agent-execution-link.webp)

Hooks는 라이프사이클 지점에서 동작을 자동으로 실행하고, Skills는 특정 유형의 작업을 완수하는 데 필요한 설명, 스크립트, 참고 자료를 Claude에게 건넵니다. 둘은 아래 표처럼 구분할 수 있습니다.

![Hooks는 자동 트리거, 고정 동작, 보안 차단에 적합하고, Skills는 필요 시 로딩, 컨텍스트 판단, 복잡한 절차에 적합하다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hooks-vs-skills-responsibilities.webp)

| 항목               | Hooks                                                          | Skills                                                      |
| ------------------ | -------------------------------------------------------------- | ----------------------------------------------------------- |
| 트리거 방식        | Claude Code 라이프사이클 이벤트로 자동 트리거                  | Claude가 관련 있다고 판단하면 로드하거나, 사용자가 수동으로 `/skill-name` 호출 |
| 핵심 가치          | 고정된 동작이 안정적으로 일어나게 함                           | Claude에게 특정 유형의 능력이나 절차 지식을 추가            |
| 적합한 시나리오    | 포매팅, 위험 명령 차단, 권한 감사, 알림, 로그, 품질 게이트     | 코드 리뷰 절차, 배포 SOP, 장애 분석, 자료 검색, 복잡한 작업 처리 |
| 모델 판단 의존도   | 낮음, 특히 `command` hook                                      | 더 높음, Claude가 skill 지침을 이해하고 실행해야 함         |
| 차단에 적합한가    | 적합, 특히 `PreToolUse`, `UserPromptSubmit`, `Stop` 등의 이벤트 | 강제 차단 메커니즘으로는 부적합                            |
| 흔한 위험          | matcher를 너무 넓게 작성, 스크립트가 느림, 과도한 자동 승인    | 설명이 불명확, 트리거가 부정확, 절차가 너무 김              |

실제 작업에 대입해 보면 이해하기 쉽습니다. 파일이 `Edit`이나 `Write`로 방금 수정되었다면 경로를 바로 Prettier에 넘기면 됩니다. 도구가 `.env`에 쓰려 한다면 실행 전에 경로를 검사해 거부할 수도 있습니다. 이런 정보는 모두 이벤트 입력에서 얻을 수 있으므로 스크립트가 추측할 필요가 없습니다.

코드 리뷰나 API 타임아웃 분석은 이만큼 고정적이지 않습니다. Claude가 먼저 코드, 로그, 작업 요구 사항을 읽고 나서 어떤 파일을 점검하고 어떤 명령을 실행할지 결정해야 하므로, 이런 절차는 Skill에 두는 편이 더 적합합니다.

둘은 같은 워크플로에 이어서 쓸 수도 있습니다. **Skill은 코드 리뷰에서 무엇을 점검할지 규정하고, Hook은 파일 수정 후 formatter를 실행하고, 위험한 명령이 실행되기 전에 차단하며, 응답이 끝나기 전에 테스트 결과가 남아 있는지 확인하는 일을 맡습니다.**

## 실제 적용: 먼저 세 가지 Hook을 안정적으로 돌리기

첫 버전부터 모든 라이프사이클 이벤트를 다룰 필요는 없으며, `Notification`, `PostToolUse`, `PreToolUse` 순서로 도입하면 충분합니다.

![Claude Code Hooks는 Notification, PostToolUse, PreToolUse 순서로 점진적으로 도입하는 것이 좋다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hooks-progressive-rollout.webp)

Hook을 많이 설정할수록 문제가 생겼을 때 위치를 찾기 어려워집니다. 예를 들어 Claude가 갑자기 응답하지 않는다면, `PreToolUse`가 deny를 반환했는지, `PermissionRequest`가 권한 결정을 내렸는지, `Stop`이 반복해서 트리거되는지, 어떤 `PostToolUse` 스크립트가 시간 초과로 실행되었는지를 하나씩 확인해야 합니다. 이런 문제는 겉보기에는 비슷하지만 분석 방법은 완전히 다릅니다.

먼저 `Notification`을 연결하세요. 앞의 예시는 권한을 기다릴 때만 알림을 보내며 프로젝트 파일을 수정하지 않습니다. 알림을 받으면 적어도 설정이 로드되었고 이벤트와 matcher가 성공적으로 일치했음을 확인할 수 있습니다. 잘못 썼더라도 영향은 보통 비교적 작습니다.

알림이 정상이면 `PostToolUse`를 프로젝트에 이미 있는 포매팅 도구에 연결합니다. 프런트엔드 프로젝트는 Prettier, Python 프로젝트는 Ruff, Java 프로젝트는 기존 포매팅 명령을 그대로 씁니다. matcher는 도구 이름을 제한하고, 스크립트는 다시 파일 유형으로 걸러서, 관련 없는 Bash 명령이나 읽기 작업이 formatter를 실행하지 않게 하세요.

마지막으로 `PreToolUse`를 테스트합니다. 도구 호출을 직접 차단하기 때문입니다. 처음에는 삭제 명령, 재귀적 권한 상승, `.env`, `.git/`, 개인 키, 운영 설정에 대한 접근처럼 명확하게 위험한 몇 가지 작업만 막으세요. 먼저 로그로 차단 결과를 관찰한 뒤, 오차단 기록을 바탕으로 규칙을 조정합니다.

명령 블랙리스트는 이미 적어 둔 명령 형태만 식별할 수 있으므로, 표현을 바꾸면 우회될 수 있습니다. 경로 제한, 권한 설정, 샌드박스, 사람의 Review는 여전히 유지해야 하며, `PreToolUse`를 추가했다고 해서 없애면 안 됩니다.

이 세 가지 Hook이 안정적으로 돌아간 뒤에는 프로젝트에서 실제로 발생한 문제에 따라 이벤트를 보충하세요. 컨텍스트 압축 후 규칙이 자주 사라진다면 `SessionStart`의 `compact` matcher로 다시 주입할 수 있고, 필요하면 `PreCompact`로 현재 상태를 저장합니다. 설정 변경을 추적해야 한다면 `ConfigChange`를 연결하고, 작업 디렉터리나 파일 변화가 환경에 영향을 준다면 `CwdChanged`, `FileChanged`를 `CLAUDE_ENV_FILE`과 함께 쓰는 것을 고려하세요.

`Stop`으로 완료 점검을 한다면 스크립트에 종료 조건도 반드시 함께 작성해야 합니다. 그렇지 않으면 Hook이 Claude에게 계속 처리하게 한 뒤 다음 턴이 끝날 때 같은 규칙에 다시 걸려 왔다 갔다 반복합니다. Claude Code는 연속으로 8번 차단하면 이번 턴을 강제로 종료하지만, 그 앞의 반복 처리로 시간과 token은 그대로 낭비됩니다.

`PermissionRequest`도 잘못 쓰기 쉽습니다. 이 이벤트는 도구 호출이 권한 결정 흐름에 들어갈 때 트리거되며, 확인 창이 이미 표시되었다는 뜻이 아닙니다. 확인 창을 표시할 수 없는 백그라운드 비인터랙티브 subagent에서도 이 Hook이 실행될 수 있습니다.

일반적인 `claude -p`에는 이 권한 요청 흐름이 없으므로, 자동으로 권한을 결정해야 한다면 규칙을 `PreToolUse`에 두어야 합니다. 공식 예시는 `ExitPlanMode`만 자동 승인합니다. 예시를 그대로 가져올 때는 matcher와 이벤트 입력도 함께 유지해야 하며, 폭넓은 allow 규칙 하나로 모든 권한 요청을 넘겨받게 해서는 안 됩니다. 파일 삭제, 운영 환경 조작, 자격 증명 읽기, 외부 API에 데이터 쓰기는 계속 사람이 확인하게 하는 편이 더 안전합니다.

## Hook이 예상대로 동작하지 않을 때 어떻게 점검하는가

설정은 써 넣었는데 Claude Code가 아무 반응이 없거나, Hook이 분명히 실행되었는데도 위험한 명령이 계속 실행되기도 합니다. 이벤트에 어떤 필드가 있는지, 특정 `handler`가 어떤 이벤트를 지원하는지, `stdout`이 컨텍스트에 들어가는지 같은 세부 사항은 버전에 따라 다르므로, 필요할 때 AI에게 현재 공식 문서와 대조해서 확인하게 하면 됩니다.

실제로 문제가 생기면 아래 순서로 점검하시길 권합니다.

![Claude Code Hook이 적용되지 않을 때 설정 로드, 스크립트 단독 실행, matcher까지 단계별로 점검한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hooks-troubleshooting-flow.webp)

1. 먼저 `/hooks`를 실행해 설정이 로드되었고 의도한 이벤트에 걸려 있는지 확인합니다. 여기서 보이지 않으면 스크립트 로직은 잠시 접어 두고 settings 파일의 위치와 JSON 형식부터 확인하세요.

   ![Claude Code 공식 문서는 /hooks 메뉴에서 이벤트, matcher, handler 상세 정보, 설정 출처를 볼 수 있다고 설명한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/hooks-menu-official-docs.png)

2. 스크립트를 Claude Code에서 꺼내 단독으로 실행합니다. Hook 스크립트는 `stdin`에서 JSON을 읽으므로, 필드를 읽을 수 있고 예상한 종료 코드를 내는지 먼저 확인한 뒤 설정에 다시 연결하세요.

   ```bash
   printf '%s\n' '{"tool_name":"Bash","tool_input":{"command":"rm -rf /tmp/demo"}}' \
     | .claude/hooks/guard.sh

   echo $?
   # 예상 출력 2
   ```

3. 스크립트가 단독으로 정상 동작하면, Claude Code가 실제로 전달한 이벤트 데이터를 기록합니다. 디버그 정보는 `stderr`나 임시 로그에 쓰고, JSON을 반환할 `stdout`에는 섞지 마세요.

   ```bash
   input="$(cat)"
   printf '%s\n' "$input" >> /tmp/claude-hook-debug.log
   ```

   로그에는 파일 경로, 명령, Prompt 내용이 포함될 수 있으므로 점검이 끝나면 삭제하고 저장소에 커밋하지 마세요.

4. 한 번에 Hook 하나만 활성화합니다. 여러 Hook이 동시에 일치하면 병렬로 실행되므로, 최종 결과만 봐서는 어느 것이 문제인지 판단하기 어렵습니다. 스크립트 하나가 정상 동작하면 나머지 규칙을 하나씩 복원하세요.

이미 뚜렷한 증상이 있다면 아래 항목부터 확인할 수 있습니다.

| 증상                                 | 우선 확인할 것                                                          |
| ------------------------------------ | ----------------------------------------------------------------------- |
| `/hooks`에 설정이 보이지 않음        | settings 파일 위치, JSON 형식                                           |
| 등록은 되었지만 계속 트리거되지 않음 | 이벤트를 올바르게 골랐는지, matcher가 실제 입력과 일치하는지            |
| 스크립트는 오류가 났는데 도구 호출은 계속됨 | `exit 1`을 잘못 사용했는지, 보안 차단이 `PreToolUse`에 있는지      |
| Claude가 계속 처리하며 끝나지 않음   | `Stop` Hook에 종료 조건이 빠져 있는지                                   |
| 작업할 때마다 formatter가 실행됨     | matcher를 생략했거나 너무 넓게 썼는지                                   |
| 알림 스크립트는 실행됐지만 팝업이 안 뜸 | 먼저 알림 명령을 수동으로 실행하고, 운영 체제의 알림 권한 확인       |
| 인터랙티브 모드는 정상이고 `claude -p`는 이상함 | `PermissionRequest`에 의존하지 말고 자동 결정이 필요하면 `PreToolUse` 사용 |

그래도 원인을 찾지 못하면 `claude --version` 출력, Hook 설정, 스크립트, 실제 증상을 함께 AI에게 넘겨 현재 공식 문서와 대조해 점검하게 하세요. 붙여 넣기 전에 키, Token, 업무상 민감한 정보는 지우는 것을 잊지 마세요. 프롬프트는 복잡하게 쓸 필요가 없습니다.

```text
저는 Claude Code <버전 번호>에서 아래 Hook을 설정했습니다.

예상 동작: <무엇을 하길 바라는지>
실제 동작: <지금 무슨 일이 일어나는지>

Hook 설정:
<설정 붙여넣기>

스크립트:
<스크립트 붙여넣기>

먼저 Claude Code 현재 버전의 공식 문서를 확인한 다음, 이벤트, matcher, 입력 필드, 종료 코드, JSON 출력 형식을 차례로 점검해 주세요.
현재 문제를 일으키는 부분만 짚어 주고, 다른 설정으로 범위를 넓히지 마세요.
```

## 정리

여기까지 읽으셨다면 Hooks의 핵심을 파악하셨을 겁니다. Hooks는 Claude Code의 핵심 지점에서 고정된 동작을 자동으로 실행합니다. 예를 들면 포매팅, 위험 명령 검사, 권한 알림입니다.

자동 포매팅은 `PostToolUse`에, 위험 명령과 민감 파일 차단은 `PreToolUse`에 두고, 컴퓨터를 떠나 있을 때 제때 알림을 받고 싶다면 `Notification`을 사용하세요.

제 개인적인 사용 경험으로는 처음부터 너무 많이 설정하지 않기를 권합니다. 별 의미가 없고 오히려 어지러워지기 쉽습니다.

먼저 이 세 가지 Hook을 안정적으로 돌리세요. 특히 보안과 권한 규칙은 범위를 좁게 잡고 천천히 보충하는 편이 낫고, 처음부터 모든 작업을 자동 승인해서는 안 됩니다. Hooks는 고정된 절차를 지키는 데 도움이 되지만, 샌드박스, 권한 설정, CI, 사람의 Review는 여전히 유지해야 합니다.

헷갈리기 쉬운 점이 하나 더 있습니다. 확정적인 스크립트로 쓸 수 있는 규칙은 Hook에 맡기고, 코드 리뷰나 장애 분석처럼 컨텍스트를 종합해 판단해야 하는 작업은 계속 Skill에 두세요. 이 사고방식으로 역할을 나누면 설정이 훨씬 단순해지고, 이후 문제를 찾기도 더 쉬워집니다.
