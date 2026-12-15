---
title: "Claude Code 메모리 시스템 상세 해설: Markdown, Auto Memory, 벡터 검색 중 무엇을 고를까"
description: Claude Code의 메모리 메커니즘을 출발점으로 CLAUDE.md, .claude/rules, Auto Memory, Subagent Memory, Agent Teams, 서드파티 메모리 플러그인의 역할 분담을 분해하고, 어떤 정보를 장기 보관할 가치가 있는지, 그리고 Markdown, claude-mem, memsearch, 벡터 검색이 각각 어떤 상황에 적합한지 설명합니다.
category: AI 코딩 원리
tag:
  - Claude Code
  - Auto Memory
  - Agent Memory
  - AI 코딩
head:
  - - meta
    - name: keywords
      content: Claude Code,Auto Memory,CLAUDE.md,MEMORY.md,Agent Memory,Subagent Memory,Agent Teams,claude-mem,memsearch,벡터 검색
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/principles/claude-code-memory.md

Claude Code 세션을 새로 열었는데, 이 프로젝트에서 테스트를 어떻게 돌리는지, 코드 스타일이 어떤지, 어떤 디렉터리는 건드리면 안 되는지 알고 있습니다. 심지어 이전에 "통합 테스트에서는 H2를 쓰지 말고 실제 MySQL에 연결해라"라고 정정해 준 것까지 기억하고 있습니다.

모델이 지난 대화를 전부 기억하고 있는 걸까요?

그럴 가능성은 낮습니다. LLM이 매번 추론할 때 보는 것은 이번 턴의 입력뿐입니다. Claude Code가 세션을 넘나들며 이어지는 것은 모델 바깥에 있는 파일과 로딩 로직 덕분입니다. 어떤 규칙은 항상 올려 두고, 어떤 경험은 먼저 인덱스에 넣어 두고, 어떤 내용은 작업과 관련될 때 비로소 읽어 들이는 식입니다.

이 글은 [《AI Agent 메모리 시스템》](https://javaguide.cn/ai/agent/agent-memory.html)과 서로 보완하는 관계입니다. 그 글은 범용 Agent 메모리, 즉 단기 메모리, 장기 메모리, 메모리 진화 메커니즘을 다뤘습니다. Claude Code로 옮겨 오면 문제가 더 구체적이 됩니다. `CLAUDE.md`에는 정확히 무엇을 써야 할까? Auto Memory가 기록하는 것은 무엇일까? `.claude/rules/`와 서드파티 `claude-mem`, `memsearch`는 어떻게 역할을 나눠야 할까?

![AI Agent 메모리 시스템 아키텍처](https://oss.javaguide.cn/github/javaguide/ai/agent/agent-memory-arch.png)

## LLM은 세션 간 상태를 스스로 저장하지 않는다

먼저 이 점부터 분명히 해 둡시다. 모델 자체는 두 요청 사이에 몰래 상태를 저장하지 않습니다.

한 번의 호출에서 클라이언트는 시스템 프롬프트, 대화 이력, 도구 반환값, 사용자의 새 질문을 이어 붙여 모델에 넘기고, 모델은 이 내용을 바탕으로 다음 출력을 생성합니다. 다음 턴에서도 기억이 나는 것처럼 보이는 것은 애플리케이션 계층이 관련 내용을 다시 가져다 주었기 때문입니다.

일반 채팅에서는 이 문제가 잘 드러나지 않습니다. 수십 턴을 연속으로 대화해도 클라이언트가 앞의 내용을 계속 실어 보내 주니 모델이 자연스럽게 이어 갑니다. Agent 시나리오에서는 훨씬 골치 아파집니다. 파일을 읽고, 명령을 실행하고, 도구를 호출하고, 로그를 가져오는 매 단계의 결과가 컨텍스트를 잡아먹습니다. 몇 턴만 지나도 윈도우에는 임시 자료가 가득 차고, 장기 규칙은 그 속에 묻혀 버립니다.

![LLM은 세션 간 상태를 스스로 저장하지 않는다](https://oss.javaguide.cn/github/javaguide/ai/skills/llm-no-cross-session-state.webp)

엔지니어링 관점에서 비유하자면 Context Engineering은 LLM을 위한 "메모리 관리"와 비슷합니다. 컨텍스트 윈도우의 용량은 한정되어 있으므로, 어떤 정보를 상주시키고, 어떤 정보를 필요할 때 읽고, 어떤 정보를 오래되면 내보낼지를 관리해야 합니다. Token이 부족할 때의 요약, 압축, 검색, 우선순위 결정은 본질적으로 모두 같은 문제를 다룹니다. **가치가 낮은 내용이 현재 작업에 정말 필요한 컨텍스트를 밀어내지 않게 하라는 것입니다.**

컨텍스트를 어떻게 구성할지, 언제 필요에 따라 로드할지, 언제 압축할지는 [《컨텍스트 엔지니어링(Context Engineering)이란? Prompt Engineering과 무엇이 다를까?》](https://javaguide.cn/ai/agent/context-engineering.html)에서 따로 다뤘으니, 분량 문제로 여기서는 반복하지 않겠습니다.

Claude Code로 돌아와서, 장기 메모리는 먼저 다음 질문에 답해야 합니다.

1. 어떤 정보를 장기 보관할 가치가 있는가?
2. 어디에 저장하고, 누가 볼 수 있는가?
3. 시작할 때 얼마나 로드하고, 작업 중에는 어떻게 보충하는가?
4. 메모리가 오래되거나, 충돌하거나, 코드베이스에 의해 뒤집힐 때 어떻게 발견하고 정리하는가?

많은 문제가 첫 번째 항목에서 막힙니다. **도대체 무엇을 기록할 가치가 있는가** 하는 점입니다.

![Claude Code 메모리 계층](https://oss.javaguide.cn/github/javaguide/ai/skills/claude-code-memory-layers.webp)

## 규칙과 경험을 헷갈리지 말자

Claude Code의 장기 컨텍스트는 먼저 두 종류로 나눌 수 있습니다. **사람이 Claude에게 써 주는 규칙과, Claude가 일하면서 스스로 쌓은 경험입니다.**

`CLAUDE.md`는 첫 번째 종류입니다. 세션이 시작되기 전에 읽는 작업 설명서에 가깝습니다. 코딩 규칙, 자주 쓰는 명령, 디렉터리 제약, 팀 프로세스, 건드리면 안 되는 영역은 모두 여기에 써야 합니다. 공식 문서는 이것을 instructions and rules로 분류합니다.

![CLAUDE.md와 AGENTS.md](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-agents-md.png)

Auto Memory는 두 번째 종류입니다. Claude가 프로젝트에서 마주친 패턴, 예를 들어 build 명령, 디버깅 경험, 사용자 선호, 반복해서 나타나는 함정 같은 것을 기록합니다. 공식 문서는 이것을 learnings and patterns로 분류합니다.

둘 다 세션에 들어오지만 역할은 다릅니다.

| 메커니즘    | 작성 주체 | 저장에 적합한 내용                    | 기본 로드 방식                                  |
| ----------- | --------- | ------------------------------------- | ----------------------------------------------- |
| `CLAUDE.md` | 사람      | 안정적인 규칙, 프로젝트 컨벤션, 협업 프로세스 | 매 세션 로드                                    |
| Auto Memory | Claude    | 작업 중 발견한 경험, 선호, 패턴       | 매 세션 `MEMORY.md`의 앞 200줄 또는 25KB를 로드 |

이 두 종류는 구분해 두는 것이 좋습니다. 규칙은 팀의 약속에 가까우니 가능하면 사람이 관리하고, 경험은 Claude가 기록하게 해도 되지만 사용하기 전에 현재 코드와 대조해 보는 것이 좋습니다.

### `CLAUDE.md`: 매번 봐야 하는 규칙을 넣는다

`CLAUDE.md`의 구체적인 작성법은 이전에 [《CLAUDE.md 모범 사례: 무엇을 쓰고, 무엇을 쓰지 말고, 프로젝트가 커지면 어떻게 나눌까》](https://javaguide.cn/ai-coding/practices/claude-md-best-practices.html)에서 따로 다뤘습니다. 이 글에서는 템플릿과 예시를 반복하지 않고, memory 체계 안에서의 위치만 살펴봅니다.

공식 문서에서는 이런 위치가 여러 단락에 흩어져 있는데, 저는 아예 다섯 계층으로 외우는 것을 권합니다.

![CLAUDE.md 계층과 우선순위](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-file-hierarchy.png)

| 위치        | 경로                                                                                                                                                  | 적합한 내용                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 조직 수준   | macOS: `/Library/Application Support/ClaudeCode/CLAUDE.md`；Linux/WSL: `/etc/claude-code/CLAUDE.md`；Windows: `C:\Program Files\ClaudeCode\CLAUDE.md` | IT/DevOps가 일괄 배포하는 코딩 규칙, 보안 정책, 컴플라이언스 요구 사항 |
| 사용자 수준 | `~/.claude/CLAUDE.md`                                                                                                                                 | 개인의 모든 프로젝트에 공통으로 적용되는 선호와 도구 습관            |
| 프로젝트 수준 | `./CLAUDE.md` 또는 `./.claude/CLAUDE.md`                                                                                                            | 팀이 공유하는 프로젝트 아키텍처, 명령, 코드 표준                     |
| 로컬 수준   | `./CLAUDE.local.md`                                                                                                                                   | 현재 프로젝트 안의 개인 설정, 예: 샌드박스 URL, 테스트 데이터 선호   |
| 하위 디렉터리 수준 | `./subdir/CLAUDE.md`, 그리고 같은 디렉터리의 `CLAUDE.local.md`                                                                                | 특정 모듈이나 하위 디렉터리의 규칙. Claude가 해당 디렉터리의 파일을 읽을 때 필요에 따라 로드됨 |

이 파일들은 서로 덮어쓰는 관계가 아닙니다. Claude는 시작 경로에서 보이는 `CLAUDE.md`와 `CLAUDE.local.md`를 컨텍스트에 이어 붙입니다. 범위가 넓을수록 먼저 로드되고, 현재 디렉터리에 가까울수록 나중에 로드됩니다. 하위 디렉터리의 파일은 시작할 때 로드되지 않고, Claude가 그 디렉터리 아래의 파일을 읽을 때에야 보충됩니다. 조직 수준의 managed policy는 개인 설정으로 제외할 수 없습니다.

각 `CLAUDE.md`는 200줄 이내로 유지하는 것이 좋습니다. 파일이 길어지면 모델이 일부만 기억하기 쉽습니다.

![Claude Code 공식 문서의 CLAUDE.md 권장 사항](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claudemd-claude-docs.png)

이것이 흔히 말하는 컨텍스트 부패(Context Rot) 문제입니다. **컨텍스트가 길어지고 정보가 잡다해질수록 모델이 컨텍스트를 활용하는 안정성이 나빠질 가능성이 높아집니다.**

![컨텍스트 부패](https://oss.javaguide.cn/github/javaguide/ai/harness/context-rot-diagram.png)

`CLAUDE.md`는 오용되기 쉽습니다. 특히 다음과 같은 경우입니다.

1. `CLAUDE.md`는 강제 설정이 아닙니다.

`CLAUDE.md`는 시스템 프롬프트 뒤에 user message로 주입됩니다. 유용하긴 하지만, 규칙이 모호하거나 오래되었거나 파일끼리 서로 충돌하면 모델은 여전히 잘못 선택할 수 있습니다.

1. 블록 수준 HTML 주석은 컨텍스트에 주입하기 전에 제거될 뿐입니다.

`CLAUDE.md`에 유지보수용 설명을 쓸 수 있습니다.

```markdown
<!-- 이 부분은 유지보수자용이며, 컨텍스트에 주입될 때 제거됩니다 -->
```

하지만 Claude가 파일 읽기 도구로 직접 열면 주석은 여전히 보입니다.

1. `@path/to/file`로 외부 파일을 가져올 수 있지만 token을 아껴 주지는 않습니다.

참조된 파일은 시작할 때 컨텍스트로 펼쳐지고, 재귀는 최대 4단계까지이며, 외부 파일을 처음 참조할 때는 승인이 필요할 수도 있습니다. 긴 규칙을 `@`로 파일을 쪼개서 "윈도우를 절약"하겠다는 기대는 하지 마세요.

규칙을 필요할 때만 로드하는 데 정말 적합한 것은 `.claude/rules/`입니다.

![CLAUDE.md와 다른 규칙 파일의 역할 분담](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-rule-files-relationship.png)

### `.claude/rules/`: 파일에 따라 트리거되는 규칙을 넣는다

프론트엔드 규칙이 있는데 `src/**/*.tsx`를 다룰 때만 필요하다고 합시다. 백엔드 작업 때마다 이 규칙을 로드한다면 컨텍스트 낭비입니다.

`.claude/rules/`는 이런 조건부 규칙을 넣기에 적합합니다. 각 규칙은 Markdown 파일 하나이고, frontmatter에 `paths`를 쓸 수 있습니다.

```markdown
---
paths:
  - "src/**/*.{ts,tsx}"
  - "tests/**/*.test.ts"
---

# TypeScript Rules

- API 입력 파라미터는 반드시 검증해야 한다.
- 테스트 파일은 기존 fixture를 우선 재사용한다.
```

`paths`가 있는 규칙은 시작할 때 전부 주입되지 않습니다. Claude가 일치하는 glob의 파일을 읽을 때 해당 규칙이 트리거됩니다. 그러면 장기적으로 유효하지만 특정 유형의 작업에서만 쓸모 있는 내용을 `CLAUDE.md`에 전부 넣지 않아도 됩니다.

프로젝트에 적용할 때 저는 보통 용도에 따라 이렇게 나눕니다.

- 매 세션마다 봐야 하는 규칙은 `CLAUDE.md`에 둔다.
- 특정 유형의 파일이나 디렉터리에서만 유용한 규칙은 `.claude/rules/`에 둔다.
- 여러 단계로 이루어진 재사용 가능한 작업 절차는 skill로 만들어 필요할 때 트리거한다.
- 반드시 막아야 하는 행동은 hook이나 권한 설정을 쓰고, Markdown에만 써 두지 않는다.

"`rm -rf` 실행 금지", "커밋 전에 반드시 특정 스크립트 실행" 같은 요구는 `CLAUDE.md`에 써 두면 알림 정도에 불과합니다. 도구 호출을 정말 막으려면 hook, permissions, 또는 바깥쪽 CI에 의존해야 합니다.

### Auto Memory: Claude가 작업 중 기록한 경험을 넣는다

Auto Memory는 Claude Code가 공식적으로 제공하는 자동 메모리 메커니즘입니다. 자동이라는 것은 주로 Claude가 작업 중에 스스로 notes를 쓴다는 뜻입니다. 예를 들면 빌드 명령, 디버깅 경험, 아키텍처 정보, 코드 스타일 선호, 작업 습관 등입니다.

다만 매 세션마다 쓰는 것은 아니고, 어떤 내용이 나중에 다시 쓰일지를 Claude가 판단합니다. `/memory`로 해당 폴더를 바로 열 수 있습니다.

![Claude Code  /memory](https://oss.javaguide.cn/github/javaguide/ai/skills/claudecode-memory-command.png)

공식 문서에 따르면 Auto Memory는 Claude Code v2.1.59부터 사용할 수 있고 기본적으로 켜져 있습니다. 프로젝트 메모리는 `~/.claude/projects/<project>/memory/`에 저장되며, 시작할 때 `MEMORY.md`의 앞 200줄 또는 25KB를 먼저 읽습니다. 더 세부적인 내용은 한꺼번에 밀어 넣지 않고 topic files에 두었다가 필요할 때 엽니다. `/memory`로 조회하고 편집할 수 있습니다.

![Claude Code Auto Memory](https://oss.javaguide.cn/github/javaguide/ai/skills/claude-code-auto-memory.png)

직접 끌 수도 있습니다.

```json
{
  "autoMemoryEnabled": false
}
```

또는 환경 변수를 사용합니다.

```bash
CLAUDE_CODE_DISABLE_AUTO_MEMORY=1
```

기본 저장 디렉터리는 다음과 같습니다.

```text
~/.claude/projects/<project>/memory/
```

공식 문서가 제시하는 전형적인 구조는 다음과 같습니다.

```text
~/.claude/projects/<project>/memory/
├── MEMORY.md
├── debugging.md
├── api-conventions.md
└── ...
```

`MEMORY.md`는 진입점 인덱스 역할만 하며, 시작할 때 앞 200줄 또는 25KB를 자동으로 로드하고 먼저 도달하는 쪽에서 멈춥니다. 더 세부적인 설명은 topic files에 두고, Claude가 필요할 때 읽습니다.

이 설계는 제가 앞서 썼던 Skill의 점진적 공개(progressive disclosure)와 매우 비슷합니다. 모델에게 먼저 "무엇이 있는지"를 알려 주고, 처음부터 "전체 내용"을 컨텍스트에 가득 채우지 않는 것입니다.

![Skill 점진적 공개](https://oss.javaguide.cn/github/javaguide/ai/skills/agent-skills-progressive-disclosure.webp)

공식 문서는 topic file이 반드시 특정 schema를 써야 한다고 요구하지 않으며, "메모리 유형은 반드시 user / feedback / project / reference여야 한다"고 공개적으로 약속한 적도 없습니다.

아래 네 가지 유형은 이전의 소스 코드 유출 분석에서 도출한 것입니다.

| 유형        | 저장하기 적합한 것                      | 저장하기 부적합한 것                         |
| ----------- | --------------------------------------- | -------------------------------------------- |
| `user`      | 사용자의 장기 선호, 기술 배경, 소통 습관 | 사용자가 방금 말한 일회성 임시 생각          |
| `feedback`  | 사용자가 명확히 정정해 준 방식          | Agent가 스스로 추측해 낸 선호                |
| `project`   | 프로젝트 단계, 결정의 이유, 단기 동결 규칙 | 현재 코드 구조, 파일 줄 번호처럼 변하는 사실 |
| `reference` | 정보를 어디서 찾는지, 어떤 문서가 권위 있는 출처인지 | 문서 본문을 길게 복사한 것       |

Auto Memory가 notes를 자동으로 쓴다고 해서 완전히 신경 쓰지 않아도 되는 것은 아닙니다. Claude에게 "이걸 기억해 줘"라고 시킬 때, 나중에 `/memory`로 자동 기록된 내용을 검토할 때, 혹은 직접 비슷한 시스템을 만들 때 모두 선별 기준이 있어야 합니다. 제 원칙은 쓸모없는 내용을 쌓느니 차라리 몇 개 덜 기록하는 것입니다.

특히 다음 세 가지를 살펴보세요.

1. 다음에 결정을 내릴 때 쓰일까?
2. 사용자가 명확히 확인해 준 것인가?
3. 오래되었을 때 누군가 알아챌 수 있는가?

답하지 못하겠다면 현재 세션에만 남겨 두고 장기 메모리에 쓸 필요가 없습니다.

정말 남기기로 했다면 topic file에 결론 한 줄만 던져 넣지 마세요. 최소한 사실, 당시 그렇게 정한 이유, 기록 시각/만료 시각, 사용 전에 대조가 필요한지 여부를 함께 적어야 합니다. 나중에 Agent가 이 메모리를 다시 읽었을 때 보게 되는 것이 죽은 규칙이 아니라 경계가 있는 기록이 됩니다.

![메모리 쓰기 거버넌스](https://oss.javaguide.cn/github/javaguide/ai/skills/claude-code-memory-write-governance.webp)

예를 들면 이렇습니다.

```markdown
---
type: feedback
created_at: 2026-06-17
updated_at: 2026-06-17
---

# 통합 테스트는 실제 MySQL에 연결한다

통합 테스트에서 데이터베이스 동작을 검증해야 한다면 실제 MySQL에 연결하고, H2 인메모리 DB로 대체하지 않는다.

이유: 이전에 H2에서는 통과하던 테스트 케이스가 배포 후 MySQL의 트랜잭션 및 SQL 방언 차이 때문에 문제를 드러냈다.

적용 범위: 파라미터 검증, 순수 분기 로직 테스트는 계속 더 가벼운 대체 수단을 써도 된다. 트랜잭션, 인덱스, SQL 방언, 동시성 동작과 관련된 경우에는 반드시 MySQL로 돌아가야 한다.
```

"통합 테스트에서 H2를 쓰지 않는다"라고만 써도 물론 효과는 있지만, Agent가 기계적으로 실행하기 쉽습니다. 이유와 적용 범위를 덧붙여 두면 이후 파라미터 검증이나 순수 분기 로직 같은 시나리오를 만났을 때 올바른 판단을 내릴 기회가 생깁니다.

## 장기 메모리에 넣지 말아야 할 것들

앞에서는 무엇이 기록할 가치가 있는지를 이야기했습니다. 반대로 이번 세션에만 남겨 두는 것이 좋은 내용도 있습니다.

아래 항목들은 저라면 Auto Memory에 넣으라고 권하지 않습니다.

- 어떤 파일이 지금 몇 줄인지, 어떤 함수가 지금 어디에 있는지
- 이번 턴의 명령 출력, 임시 로그, 일회성 오류, 원인 분석 중간 상태
- Git에서 조회할 수 있는 수정 이력, README나 API 문서에 이미 있는 안정적인 내용
- Agent가 스스로 추론했지만 사용자가 확인하지 않은 선호나 판단

이런 것들은 현재 컨텍스트에 있으면 유용하지만 memory에 넣으면 아무 의미가 없고, 오히려 Agent의 판단에 영향을 줍니다.

시간도 구체적인 날짜로 적는 것이 좋습니다. 사용자가 "월말 전까지 주문 모듈은 건드리지 마"라고 했을 때 이 말을 memory에 넣어야 한다면 "2026-06-30 전까지 주문 모듈을 수정하지 않는다"라고 써야 합니다. "월말", "다음 주", "어제" 같은 표현은 그 자리에서만 성립하고, 며칠 뒤에 읽으면 Claude는 그것이 어느 날인지 알기 어렵습니다.

memory 한 건이 들어가면 비용은 수십 token에 그치지 않습니다. 재검토하고, 고치고, 삭제해야 하며, 아무도 관리하지 않으면 Agent가 이 낡은 전제를 들고 계속 결정을 내릴 수 있습니다.

## Auto Memory를 어떻게 다시 읽어 올지는 고정해 두지 말자

공식 문서에서 언급하는 것은 `MEMORY.md`와 topic files 계층까지입니다. 시작할 때 인덱스를 먼저 로드하고, 더 세부적인 내용은 필요에 따라 읽습니다.

그보다 안쪽, 즉 Auto Memory가 실제로 grep을 쓰는지, LLM picker를 쓰는지, 벡터 검색을 쓰는지, 아니면 다른 전략을 쓰는지는 공식적으로 설명하지 않았습니다.

![Auto Memory 회상 흐름](https://oss.javaguide.cn/github/javaguide/ai/skills/claude-code-memory-recall-flow.webp)

인터넷에 유출된 소스 코드 조각과 디컴파일 분석을 보면, Claude가 먼저 `MEMORY.md`와 각 파일의 요약을 읽고 현재 작업에 맞는 관련 파일을 고르는 것일 수도 있고, 키워드 매칭에 더 가깝다고 보는 사람도 있습니다.

실제로 적용할 때는 몇 가지만 챙기면 충분합니다. 인덱스는 짧게, 본문은 따로 빼고, 같은 턴에서 이미 주입한 메모리는 중복해서 넣지 않습니다. 읽어 오는 것도 많을수록 좋은 것이 아닙니다. 오래된 메모리를 잘못 넣는 것이 하나 덜 넣는 것보다 Agent를 엉뚱한 방향으로 이끌기 쉽습니다.

## memory를 읽은 뒤에는 먼저 어떤 종류의 정보인지 판단하자

Auto Memory가 컨텍스트로 다시 읽혀 오면, 먼저 타임스탬프가 달린 단서로 취급합니다. 예전에 왜 그렇게 했는지, 어디서부터 조사를 시작할 수 있는지는 알려 주지만, 지금도 여전히 그렇다는 것을 증명하지는 못합니다.

예를 들어 memory에 "주문 타임아웃 작업은 `order-job` 모듈에 있다"라고 적혀 있다고 합시다. 이 기록은 작성한 날에는 맞았을 수 있지만, 이후 코드가 모듈로 쪼개지면서 작업이 옮겨졌거나 이름이 바뀌었을 수도 있습니다. Agent가 옛 메모리만 믿고 파일을 수정하면 빗나갈 가능성이 큽니다. 더 안정적인 순서는 먼저 memory로 방향을 잡고, 그다음 현재 저장소, 현재 문서, 명령 출력으로 돌아가 확인하는 것입니다.

읽은 memory의 유형에 따라 신뢰하는 방식도 다릅니다.

사용자의 장기 선호는 우선 채택할 수 있지만, 이번 턴의 명시적 지시가 항상 더 최신입니다. 과거 결정의 이유는 참고할 수 있지만, 그것은 당시 왜 그렇게 선택했는지를 설명할 뿐 지금도 반드시 그래야 한다는 뜻은 아닙니다. 파일 경로, 모듈 위치, 명령 파라미터 같은 내용은 단서로만 쓰고, 사용하기 전에 반드시 현재 저장소에서 대조해야 합니다. 프로젝트 동결, 릴리스 윈도우, 일정은 절대 날짜를 봐야 하고, 지났다면 갱신하거나 삭제합니다. 서드파티 문서의 결론도 마찬가지로, 결국 현재 공식 문서나 실제 버전으로 돌아가 확인해야 합니다.

Auto Memory의 가치는 반복 설명을 줄이고 Agent가 처음부터 더듬어 찾는 일을 줄이는 데 있습니다. 실제로 손을 대기 전에는 현재 코드, 현재 문서, 현재 명령 출력의 우선순위가 여전히 가장 높습니다.

## Subagent Memory와 Agent Teams는 각각 어떤 문제를 해결하는가

멀티 Agent 관련 문서에서 Subagent Memory와 Agent Teams는 함께 묶어 보기 쉽습니다. 전자는 특정 subagent 자신의 장기 경험을 관리하고, 후자는 한 번의 작업에서 여러 Claude Code session이 어떻게 협력하는지를 관리합니다.

Subagent Memory는 여전히 파일 기반 장기 메모리이며, 메모리의 주체가 메인 세션에서 특정 subagent로 바뀐 것일 뿐입니다. 공식 subagent 문서의 `memory` 필드는 `user`, `project`, `local` 세 가지 scope를 지원합니다.

scope에 따라 Claude Code는 다음 디렉터리를 사용합니다.

```text
~/.claude/agent-memory/<agent-name>/
.claude/agent-memory/<agent-name>/
.claude/agent-memory-local/<agent-name>/
```

이 디렉터리들은 필요할 때 생성되거나 사용됩니다. subagent에 `memory`를 설정하지 않았다면 `~/.claude/`에서 `agent-memory/`가 보이지 않는 것이 정상입니다.

활성화하면 subagent는 시작할 때 해당 디렉터리의 `MEMORY.md` 앞 200줄 또는 25KB를 읽으며, 먼저 도달하는 쪽에서 멈춥니다. 또한 memory 디렉터리를 읽고 쓰는 데 필요한 파일 도구도 받아서 자신의 경험을 관리합니다.

이런 memory는 전용 worker의 경험을 담기에 적합합니다. 예를 들어 데이터베이스 마이그레이션만 담당하는 subagent라면 마이그레이션 스크립트 규칙, 흔한 실패 원인, 프로젝트의 과거 트레이드오프를 쌓아 둘 수 있습니다. 다음에 같은 유형의 작업을 처리할 때 최소한 어디부터 확인해야 하는지, 어떤 함정을 반복하지 말아야 하는지 알게 됩니다.

Agent Teams는 협업 스케줄링 노선입니다. 공식 문서에 나오는 team lead, teammates, shared task list, mailbox는 독립적인 여러 Claude Code session이 어떻게 업무를 나누고, 통신하고, 작업 상태를 동기화하는지를 해결하는 것이며, 장기 메모리를 공유하는 것과는 다른 문제입니다.

Agent Teams는 subagent definition을 참조해 teammate를 생성할 수 있지만, 이는 teammate가 definition의 일부 설정을 재사용한다는 뜻일 뿐입니다. 공식 문서에 명확히 적힌 것은 `tools`, `model`이 사용되고 본문이 teammate의 system prompt에 추가된다는 점이며, `skills`, `mcpServers`는 이 경로로는 적용되지 않습니다. `memory`가 teammate 시나리오에서 어떻게 처리되는지는 현재 버전에서 따로 검증하는 것이 좋으며, 팀 공유 장기 메모리로 섣불리 확대 해석하지 마세요.

그래서 저는 둘을 분리해서 씁니다. Subagent Memory는 전용 worker의 장기 경험을 쌓는 데 쓰고, Agent Teams는 한 번의 작업 안에서 병렬 협업을 하는 데 씁니다. 팀 역할에 장기 경험을 정말 실어 주고 싶다면, 시작할 때 무엇을 로드하는지, 어디에 쓰는지, session을 넘어 보존되는지를 먼저 검증한 뒤 정식 프로세스에 넣으세요.

## 서드파티 메모리 플러그인은 어떤 문제를 해결하는가

내장 Auto Memory는 Claude Code가 이후에 쓸 수 있는 선호, 명령, 프로젝트 경험을 로컬 파일에 기억하게 해 줍니다. 손이 덜 가지만, 매 세션의 과정을 완전히 저장하려는 것은 아니며, 여러 머신, 여러 개발자, 여러 종류의 Agent의 이력을 하나의 검색 진입점으로 통합하지도 않습니다.

서드파티 플러그인이 주로 해결하는 것이 바로 이 두 가지 문제입니다.

**[`claude-mem`](https://github.com/thedotmack/claude-mem)이 신경 쓰는 것은 세션 과정입니다.** Lifecycle Hooks를 통해 세션과 도구 관찰(observation)을 기록하고, 이를 로컬 Worker에게 넘겨 처리합니다.

핵심 구성 요소가 몇 가지 있습니다. 기본 포트 `37777`의 Worker Service, SQLite 안의 sessions / observations / summaries, Chroma 벡터 DB, `mem-search` skill, 그리고 MCP Tools입니다.

이 방식은 이력 과정을 되돌아보는 데 적합합니다. 예를 들면 "지난번에 결제 모듈 머지를 왜 보류했지?", "이전에 어떤 명령으로 슬로우 쿼리를 조회했지?" 같은 것입니다.

대가도 따라옵니다. worker, 데이터베이스, 인덱스, 권한을 모두 유지보수해야 합니다.

**[`memsearch`](https://github.com/zilliztech/memsearch)는 외부 Memory Store에 가깝습니다.** 일별 Markdown으로 원본 내용을 저장하고, Milvus가 벡터 인덱스 캐시를 맡으며, 검색할 때는 시맨틱 벡터, BM25, RRF를 결합합니다.

여러 도구, 여러 구성원, 장기 프로젝트에 적합합니다. 예를 들어 Claude Code, OpenClaw, OpenCode, Codex CLI가 하나의 메모리를 공유하는 경우입니다.

이런 방식은 로컬 Markdown보다 훨씬 무겁습니다. 인덱스, 임베딩 모델, Milvus Lite 또는 클라우드 Zilliz, 동기화 전략, 데이터 권한을 모두 누군가 책임져야 합니다. 메모리가 아직 수십 건뿐이라면 보통 이 단계까지 갈 필요가 없습니다.

**어떻게 선택할까요?**

1인 프로젝트에서 Claude가 테스트 명령, 커밋 습관, 프로젝트 선호를 기억하게 하고 싶다면 먼저 `CLAUDE.md`에 Auto Memory를 더해 쓰세요. 팀이 안정적인 규칙을 공유한다면 저장소 안의 `CLAUDE.md`, `.claude/rules/`, 또는 정식 문서에 넣고 변경이 review를 거치게 하세요.

세션 과정을 자동으로 저장해야 한다면 그때 `claude-mem`처럼 Hooks에 로컬 데이터베이스를 더한 방식을 살펴보세요.

여러 Agent, 여러 머신, 여러 개발자가 장기 메모리를 공유해야 할 때 비로소 `memsearch`, Mem0, 또는 자체 구축 데이터베이스를 고려합니다.

BM25, 벡터 검색, reranker는 수만 건의 문서, 티켓, Wiki가 뒤섞인 상태에서 검색하는 시나리오에 더 적합합니다.

## 경량 메모리 시스템을 만드는 방법

팀을 위한 경량 메모리 시스템을 만들고 싶다면 먼저 파일 구조와 쓰기 규칙을 정하면 됩니다.

`CLAUDE.md`에는 테스트 명령, 커밋 규칙, 수정 금지 디렉터리처럼 매 세션마다 반드시 알아야 하는 내용만 넣습니다. 디렉터리나 파일 유형과 관련된 규칙은 이 파일에 계속 쑤셔 넣지 말고 `.claude/rules/`에 넣은 뒤 `paths`로 로드 범위를 제어하세요.

장기 메모리는 `memory/` 디렉터리에 따로 둡니다. 처음에는 너무 잘게 나누지 말고 네 가지면 충분합니다. `user`에는 사용자의 장기 선호, `feedback`에는 사용자가 명확히 정정한 방식, `project`에는 단계적 결정과 단기 동결 규칙, `reference`에는 자료 진입점을 둡니다. 각 topic file에는 `created_at`, `updated_at`, 기록 이유와 적용 범위를 쓰고, 현재 코드 상태에 의존하는 내용은 열어 본 뒤 먼저 대조하고 사용합니다.

![경량 메모리 시스템 적용](https://oss.javaguide.cn/github/javaguide/ai/skills/claude-code-lightweight-memory-system.webp)

이 버전은 먼저 수작업으로 관리해도 됩니다. 멋있지는 않지만 더러운 데이터가 적고, 팀이 검토할 수 있고, 잘못 지워도 Git에서 되찾을 수 있습니다. 수동 인덱스가 정말로 사용을 늦추기 시작한 뒤에 자동 요약, 전문 검색, 벡터 검색을 추가해도 늦지 않습니다.

디렉터리를 처음부터 복잡하게 설계할 필요는 없습니다. 인덱스, 사용자 선호, 명확한 피드백, 프로젝트 결정, 자료 진입점이 각각 자리를 갖게 하는 정도면 충분합니다.

```text
memory/
├── MEMORY.md
├── feedback/
│   └── integration-test-real-mysql.md
├── project/
│   └── payment-freeze-before-2026-06-30.md
├── reference/
│   └── slow-query-wiki.md
└── user/
    └── backend-preferences.md
```

`MEMORY.md`는 경위를 설명하지 않고 진입점 역할만 합니다. 지금 어떤 메모리가 있는지, 자세히 봐야 할 때 어떤 파일을 열어야 하는지를 Claude에게 알려 줍니다.

```markdown
# Memory Index

- [Integration tests use real MySQL](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/principles/feedback/integration-test-real-mysql.md): 데이터베이스 동작 관련 통합 테스트는 반드시 실제 MySQL에 연결한다.
- [Payment freeze before 2026-06-30](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/principles/project/payment-freeze-before-2026-06-30.md): 2026-06-30 전까지 결제 모듈은 새 요구 사항 머지를 보류한다.
- [Slow query wiki](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/principles/reference/slow-query-wiki.md): 운영 환경 슬로우 쿼리 조사 진입점은 사내 Wiki의 db-slow-log 페이지에 있다.
```

설명, 배경, 적용 범위는 topic file에 둡니다. 그러면 `MEMORY.md`는 계속 짧게 유지할 수 있어 상주시키기에 적합하고, 이후 수정, 삭제, review가 필요할 때도 해당 파일의 diff를 바로 볼 수 있습니다.

## 정리

Claude Code의 메모리는 외부 파일, 인덱스, 로딩 규칙으로 작동하며, 모델이 스스로 이력을 머릿속에 저장하는 것이 아닙니다.

`CLAUDE.md`는 안정적인 규칙을, `.claude/rules/`는 경로에 따라 트리거되는 규칙을, Auto Memory는 Claude가 작업 중 발견한 선호와 경험을 남기는 데 적합합니다. `MEMORY.md`는 장문의 글처럼 쓰지 말고 인덱스 역할만 하면 충분합니다. 이유, 적용 범위, 만료 시점 같은 세부 사항은 topic file에 두세요.

얼마나 정확하게 검색하느냐보다, 저는 무엇을 쓰지 말아야 하느냐를 더 중요하게 봅니다. 임시 로그, 현재 파일의 줄 수, 일회성 오류, Agent가 스스로 추측한 선호는 이번 턴의 컨텍스트에만 남기면 됩니다. 장기 메모리는 한번 쓰고 나면 이후에 누군가 대조하고, 갱신하고, 삭제해야 합니다.

서드파티 도구는 필요에 따라 추가하되, 쓰기 위해 쓰는 일은 절대 없어야 하며, 단순하게 유지할 수 있다면 그것이 최선입니다. 세션 과정을 저장하고 싶다면 `claude-mem`이 더 가깝고, 여러 도구와 여러 구성원이 하나의 메모리를 공유하게 하려면 그때 `memsearch`, Mem0, 또는 자체 구축 DB를 살펴보세요. 메모리가 수십 건뿐일 때는 벡터 DB를 서둘러 도입하지 말고, 파일 인덱스로 보통 충분합니다.

제 제안은 간단합니다. 먼저 `CLAUDE.md`와 `.claude/rules/`를 명확하게 쓰고, Auto Memory나 수작업 `memory/`에는 소수의 가치 높은 경험만 남기세요. 메모리가 정말 많아져서 수동 인덱스로 감당이 안 되고 협업 역할도 복잡해지면 그때 데이터베이스, BM25, 벡터 검색, reranker를 고려하면 됩니다.

Agent가 모든 것을 기억하게 하는 것은 의미가 크지 않습니다. 더 믿을 만한 방법은 다음 단계에서 어디를 확인해야 하는지 알게 해 주는 것입니다.

## 참고 자료

- Claude Code 공식 문서: [How Claude remembers your project](https://code.claude.com/docs/en/memory)
- Claude Code 공식 문서: [Subagents](https://code.claude.com/docs/en/sub-agents)
- Claude Code 공식 문서: [Agent Teams](https://code.claude.com/docs/en/agent-teams)
- Claude Code 공식 문서: [Hooks guide](https://code.claude.com/docs/en/hooks-guide)
- GitHub: [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem)
- MindStudio: [Claude Code Memory Systems Explained](https://www.mindstudio.ai/blog/claude-code-memory-systems-compared)
- Milvus: [Claude Code Memory System Explained: 4 Layers, 5 Limits, and a Fix](https://milvus.io/zh/blog/claude-code-memory-memsearch.md)
