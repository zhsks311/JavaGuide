---
title: Claude Code Skills 기술 구현 세부 사항과 동작 방식
description: Claude Code Skills의 파일 구조, 탐색과 로딩, Front Matter, 동적 컨텍스트, 보안 제한, Subagent와의 연계 방식을 살펴보며, Skills가 재사용 가능한 워크플로를 필요할 때만 로드되는 Agent 능력으로 바꾸는 과정을 설명합니다.
category: AI 코딩 원리
tag:
  - Claude Code
  - Skills
  - AI Agent
  - AI 코딩
head:
  - - meta
    - name: keywords
      content: Claude Code,Skills,Agent Skills,SKILL.md,Front Matter,동적 컨텍스트,Subagent,Plugin,AI 코딩
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/principles/claude-code-skills.md

많은 독자분들이 요즘 면접에서 Skills 관련 질문을 자주 만난다고 알려 주셔서, 앞서 쓴 두 편에 이어 한 편을 더 열심히 써 보았습니다.

아래가 본문입니다.

Claude Code를 처음 쓰던 때가 기억납니다. 저는 온갖 규칙을 `CLAUDE.md`에 쑤셔 넣기 쉬웠습니다.

코드 스타일, 디렉터리 컨벤션, 테스트 명령 같은 것은 넣어도 문제없습니다. 그런데 나중에는 코드 리뷰 checklist, PR 요약 절차, UI 검수 단계까지 그 안에 쌓이기 시작했습니다.

이때부터 문제가 생깁니다.

이런 절차는 분명 쓸모가 있지만, 모든 작업 턴마다 필요한 것은 아닙니다. 매번 함께 실어 보내면 쓸모없는 정보가 많이 늘어나고, 오히려 모델의 판단을 방해합니다.

이런 내용은 더 이상 `CLAUDE.md`에 계속 쑤셔 넣지 마세요. 대화에서 같은 instructions, checklist, 여러 단계의 절차를 계속 복사해 붙이고 있거나, `CLAUDE.md`의 어떤 절이 이미 조작 매뉴얼처럼 되었다면 따로 떼어 내면 됩니다.

차이는 주로 로딩 방식에 있습니다. `CLAUDE.md`는 보통 세션이 시작될 때 지속적인 컨텍스트로 로드됩니다. Skill은 평소에는 이름과 설명만 노출하고, 실제로 호출될 때 비로소 전체 내용을 로드합니다. 긴 참고 자료, 체크리스트, 스크립트 설명을 처음부터 컨텍스트에 밀어 넣을 필요가 없습니다.

이 글은 주로 Claude Code Skills의 기술 구현과 동작 방식을 다룹니다. 구현 세부 사항은 커뮤니티의 소스 코드 분석 자료를 참고하지만, 현재 사용법은 공식 문서와 changelog를 기준으로 합니다.

Agent Skills와 Prompt, MCP, Function Calling의 차이를 먼저 체계적으로 이해하고 싶다면 제가 이전에 쓴 [Agent Skills란? Prompt, MCP와 정확히 무엇이 다를까?](https://javaguide.cn/ai/agent/skills.html)를 보세요. 어떤 기성 Skill을 설치할 만한지가 더 궁금하다면 [AI 코딩 필수 Skills 추천: TDD, 코드 리뷰, 웹 자동화, MCP 실전](https://javaguide.cn/ai-coding/programmer-essential-skills.html)을 바로 보시면 됩니다.

## Skills는 어떤 문제를 해결하는가

먼저 `CLAUDE.md`와 Skill의 역할 분담을 봅시다.

`CLAUDE.md`는 매 턴 필요한 프로젝트 사실과 장기 규칙을 넣기에 적합합니다. 예를 들어 코드 스타일, 디렉터리 컨벤션, 자주 쓰는 명령, 아키텍처 설명입니다.

Skill은 명확한 트리거 상황이 있는 절차를 넣기에 적합합니다. 재사용은 필요하지만 매번 세션 시작과 함께 따라올 필요는 없는 것들입니다.

가장 전형적인 것은 다음과 같습니다.

- 코드 리뷰 checklist 한 벌
- 운영 환경 문제를 조사하는 단계 한 벌
- PR 요약을 생성하는 절차 하나
- UI를 고칠 때만 필요한 디자인 규범 하나
- 테스트를 쓸 때만 쓰는 TDD 워크플로 하나

이들의 공통점은 단계가 고정되어 있고 분량이 짧지 않지만 특정 작업에서만 등장한다는 것입니다. 전부 `CLAUDE.md`에 쓰면 시작할 때 추가 컨텍스트 비용이 되고, 쌓일수록 무거워집니다.

Skill은 필요할 때 여는 조작 매뉴얼로 이해하면 됩니다. 평소에는 Claude가 이 능력이 있다는 것만 알게 하고, 정말 쓰게 될 때 전체 설명을 꺼냅니다.

![Skill과 Prompt, MCP, Function Calling 비교](https://oss.javaguide.cn/github/javaguide/ai/skills/skill-prompt-function-calling-mcp-comparison.webp)

`CLAUDE.md`는 반대입니다. 공식 문서는 매 턴 알아야 하는 내용, 예를 들어 빌드 명령, 프로젝트 컨벤션, 디렉터리 구조, 그리고 항상 지켜야 하는 규칙을 남겨 두라고 권합니다.

어떤 내용이 이미 여러 단계의 절차이거나 코드베이스의 일부 영역에만 영향을 준다면 Skill이나 path-scoped rule로 옮기는 것이 더 적합합니다.

실제 프로젝트에서 나눌 때 저는 보통 이름부터 고민하지 않고, 이 내용이 정확히 어디서 걸리는지부터 봅니다.

- "규칙이 매 턴 적용되어야 한다"에서 걸린다면 `CLAUDE.md`의 문제에 가깝습니다. "절차 하나를 계속 복사한다"에서 걸린다면 Skill의 문제에 가깝습니다.
- "작업이 너무 길어서 전체 과정이 메인 세션 컨텍스트를 차지한다"에서 걸릴 때 비로소 Subagent를 고려합니다. "팀원 모두가 한 벌씩 설치해야 한다"에서 걸리면 그때 Plugin을 고려합니다.

위에서 언급한 개념을 표 하나로 정리해 보았습니다.

| 메커니즘    | 주로 해결하는 문제                               |
| ----------- | ------------------------------------------------ |
| `CLAUDE.md` | 상주하는 프로젝트 규칙과 장기 컨벤션             |
| Skill       | 특정 작업에서만 쓰이는 절차와 체크리스트         |
| Subagent    | 긴 작업이나 곁가지 작업을 다른 Agent에게 위임    |
| Plugin      | Skills, Agents, Hooks, MCP 등 확장 능력을 배포   |

Claude Code의 Skill은 "prompt-based command"로 이해할 수 있습니다.

커스텀 명령도 이미 Skills 체계로 합쳐졌습니다. 지금은 `.claude/commands/deploy.md`와 `.claude/skills/deploy/SKILL.md` 모두 `/deploy`를 만들 수 있고, 기존 `.claude/commands/`는 바로 마이그레이션하지 않아도 여전히 호환됩니다.

Subagent는 "누가 하는가"를 해결하고, Skill은 "어떻게 하는가"를 해결합니다.

Plugin은 배포를 담당합니다. 하나의 Plugin에 Skills, Agents, Hooks, MCP Servers를 담을 수 있습니다. 기업이나 팀이 능력을 일괄 배포하려면 Skill 파일을 따로따로 복사하는 것보다 Plugin이 더 적합합니다.

프로젝트에 `CLAUDE.md`, `AGENTS.md`, 국소 규칙, SPEC, Skills가 동시에 있다면 이런 발상으로 나눌 수도 있습니다. 상주 규칙은 규칙 파일에, 재사용 가능한 절차는 Skill에, 이번 작업의 검수 기준은 SPEC에 둡니다.

![CLAUDE.md와 다른 규칙 파일의 역할 분담](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-rule-files-relationship.png)

Skill로 만들기 적합한 내용에는 보통 몇 가지 특징이 있습니다. 자주 재사용되고, 명확한 트리거 상황이 있고, 단계가 비교적 고정되어 있고, 내용이 비교적 길어서 상주 컨텍스트에는 맞지 않으며, 가능하면 supporting files나 스크립트(예: `scripts/`, `references/`, `templates/`)를 곁들일 수 있다는 점입니다.

코드 리뷰, TDD, PR 요약, 데이터베이스 변경 점검, UI 검수, 로그 조사가 모두 이런 작업에 속합니다.

Skill로 만들기 부적합한 것은 프로젝트에서 항상 지켜야 하는 하드 룰입니다. 예를 들어 "모든 Java 코드는 Google Java Style을 사용한다" 같은 것은 `CLAUDE.md`나 프로젝트 규칙에 넣는 것이 더 적합합니다.

`CLAUDE.md`의 자세한 소개와 모범 사례는 제가 쓴 [CLAUDE.md 모범 사례: 무엇을 쓰고, 무엇을 쓰지 말고, 프로젝트가 커지면 어떻게 나눌까](https://javaguide.cn/ai-coding/practices/claude-md-best-practices.html)를 참고하세요.

## `SKILL.md`는 어떻게 쓰는가

파일 시스템 Skill은 보통 이런 디렉터리 구조입니다.

```text
.claude/skills/
  pr-summary/
    SKILL.md
    scripts/
      collect-pr-info.sh
    references/
      review-checklist.md
```

`SKILL.md`는 두 부분으로 구성됩니다.

1. YAML frontmatter: 이름, 트리거 조건, 도구 권한, 모델, 실행 컨텍스트 등의 메타데이터를 기술합니다.
2. Markdown body: Claude에게 실제로 전달되는 작업 설명입니다.

가장 작은 예시입니다.

```md
---
name: pr-summary
description: Summarize a pull request and list key risks
allowed-tools: Bash(gh *)
---

Read the pull request diff and comments, then summarize:

1. Main changes
2. Risky files
3. Missing tests
4. Suggested follow-up
```

`/pr-summary`를 실행하면 Claude Code는 이 Skill을 prompt로 렌더링한 뒤 모델에 넘깁니다.

소스 코드의 `parseSkillFrontmatterFields()`가 지원하는 필드는 꽤 많은데, 흔한 필드는 먼저 아래 것들을 보면 됩니다.

| 필드                       | 역할                                                       |
| -------------------------- | ---------------------------------------------------------- |
| `name`                     | 표시 이름. 디렉터리 이름이 보통 명령 이름을 결정           |
| `description`              | 모델이 언제 사용할지 판단하는 용도                         |
| `when_to_use`              | 더 세부적인 트리거 설명                                    |
| `allowed-tools`            | 이 Skill이 사용할 수 있는 도구를 사전 승인                 |
| `model`                    | 모델 별칭 지정                                             |
| `effort`                   | 추론/노력 등급 지정                                        |
| `user-invocable`           | 사용자가 `/skill-name`으로 직접 호출하는 것을 허용할지 여부 |
| `disable-model-invocation` | 모델의 자동 호출을 금지하고 사용자의 수동 호출만 허용      |
| `paths`                    | 조건부 트리거 경로                                         |
| `context`                  | `fork`를 지원하며 Skill을 서브 에이전트 컨텍스트에서 실행  |
| `agent`                    | 지정한 Agent에 바인딩                                      |
| `shell`                    | 동적 컨텍스트 명령에 bash 또는 powershell을 쓰도록 지정    |

처음부터 필드를 전부 쌓지 마세요. 대부분의 Skill은 `description`, `allowed-tools`, 본문 설명만 있으면 됩니다. 필드가 많을수록 유지보수 비용이 높아집니다.

헷갈리기 쉬운 필드가 몇 개 있습니다.

| 필드            | 더 적합하게 해결하는 문제                                  |
| --------------- | ---------------------------------------------------------- |
| `allowed-tools` | 현재 Skill이 직접 사용할 수 있는 도구 범위를 좁힘          |
| `context: fork` | 긴 절차, 조사형, 리뷰형 작업을 fork 컨텍스트에서 실행하게 함 |
| `agent`         | 이 Skill을 어떤 Agent가 실행할지 지정                      |

예를 들면 다음과 같습니다.

```yaml
context: fork
agent: Explore
allowed-tools: Bash(gh *)
```

이런 설정은 PR 요약, 모듈 리뷰, 문서 취합 같은 작업에 적합합니다. 메인 세션이 전체 과정을 짊어질 필요 없이 결과만 받으면 됩니다.

Skills는 파라미터 치환도 지원합니다. 가장 간단한 것은 `$ARGUMENTS`입니다.

```md
---
name: fix-issue
description: Fix a GitHub issue
disable-model-invocation: true
---

Fix GitHub issue $ARGUMENTS following our coding standards.
```

실행:

```bash
/fix-issue 123
```

Claude가 받는 내용에서 `$ARGUMENTS`는 `123`으로 치환됩니다.

위치별로 파라미터를 가져오려면 `$ARGUMENTS[0]`을 쓰거나 축약형 `$0`을 쓸 수 있습니다.

```md
Migrate the $0 component from $1 to $2.
```

실행:

```bash
/migrate-component SearchBar React Vue
```

`$0`, `$1`, `$2`는 각각 `SearchBar`, `React`, `Vue`로 치환됩니다.

## Claude Code는 Skills를 어떻게 발견하는가

Claude Code는 여러 출처에서 Skills를 로드합니다. 흔한 위치는 다음과 같습니다.

```text
~/.claude/skills/
.claude/skills/
```

사용자 수준 Skills는 `~/.claude/skills/`에 두며 모든 프로젝트에서 쓸 수 있습니다. 프로젝트 수준 Skills는 프로젝트의 `.claude/skills/`에 두며 팀과 공유하기에 적합합니다.

![프로젝트 안의 .claude/skills 디렉터리 예시](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-project-skills-folder.png)

소스 코드를 보면 Skills 디렉터리는 다음 형식을 씁니다.

```text
skill-name/SKILL.md
```

즉 `/skills/` 디렉터리 아래에 `.md` 파일 하나만 두는 것은 표준 Skill 형식이 아니며, 디렉터리 안에 `SKILL.md`가 있어야 합니다.

Claude Code의 Skill 출처는 대략 몇 가지로 나눌 수 있습니다.

| 유형           | 출처                  | 설명                                         |
| -------------- | --------------------- | -------------------------------------------- |
| 사용자 수준 Skills | `~/.claude/skills/` | 개인이 장기적으로 재사용                     |
| 프로젝트 수준 Skills | `.claude/skills/` | 프로젝트나 팀이 공유                         |
| Managed Skills | 관리 정책 디렉터리    | 조직이 일괄 배포                             |
| Bundled Skills | Claude Code 내장      | 예: `/code-review`, `/debug`, `/loop` 등     |
| Plugin Skills  | 플러그인이 제공       | plugin 설치 및 활성화에 따라감               |
| MCP Skills     | MCP Server 매핑 능력  | MCP Server에서 옴                            |

Claude Code에는 `/code-review`, `/batch`, `/debug`, `/loop`, `/claude-api` 같은 bundled skills가 포함되어 있습니다. 이들은 일반 내장 명령과 달리 prompt-based skill에 속합니다.

![Claude Code 공식 문서의 Bundled skills 설명](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-bundled-skills-docs.png)

중첩된 `.claude/skills` 디렉터리도 유의해야 합니다.

v2.1.178부터 중첩된 `.claude/skills` 디렉터리는 해당 파일을 처리할 때도 로드됩니다. 이름 충돌이 생기면 중첩 Skill이 `<dir>:<name>` 형태로 나타나 바깥쪽의 같은 이름 Skill을 덮어쓰지 않습니다.

이는 프로젝트 규칙의 발상과 비슷합니다. **현재 작업 디렉터리에 가까운 설정일수록 국소적인 컨텍스트를 더 잘 표현할 수 있습니다.**

다만 중첩 Skills를 남용하는 것은 권하지 않습니다. 하위 디렉터리에 정말 독립적인 워크플로가 있을 때만 나누세요. 예를 들면 다음과 같습니다.

- `frontend/.claude/skills/ui-review/SKILL.md`
- `backend/.claude/skills/api-contract-check/SKILL.md`
- `docs/.claude/skills/article-review/SKILL.md`

단순히 분류를 위해서라면 일반 디렉터리와 파일 이름으로 충분합니다.

구버전 `.claude/commands/`는 여전히 호환됩니다. 소스 코드에서도 legacy commands loader를 볼 수 있습니다. 구 명령 디렉터리에 `SKILL.md`가 있으면 Skill 방식으로 처리하고, 없으면 계속 Markdown command로 로드합니다.

공식 문서에는 이미 custom commands가 Skills로 합쳐졌지만 기존 `.claude/commands/` 파일은 계속 동작한다고 명시되어 있습니다. 새 능력을 작성할 때는 `.claude/skills/<name>/SKILL.md`를 바로 쓰기를 권합니다.

## Skill이 호출된 뒤에는 무슨 일이 일어나는가

Skill은 평소에 전체 본문을 컨텍스트에 넣지 않습니다.

Claude Code는 주로 Skill의 이름, 설명, `when_to_use` 같은 frontmatter 정보를 통해 모델이 어떤 능력을 쓸 수 있는지 알게 합니다.

소스 코드에는 `estimateSkillFrontmatterTokens()`도 있는데, name, description, whenToUse의 token만 추정합니다. 전체 내용은 호출될 때만 로드되기 때문입니다.

사용자가 `/skill-name`을 실행하거나 모델이 어떤 Skill이 현재 작업에 적합하다고 판단했을 때 비로소 Claude Code가 `getPromptForCommand()`를 호출하여 Skill body를 렌더링합니다.

이것이 Skills가 긴 `CLAUDE.md`보다 컨텍스트를 아끼는 주된 이유이기도 합니다.

![Agent 실행 경로](https://oss.javaguide.cn/github/javaguide/ai/skills/skill-agent-execution-link.webp)

Skill이 호출되면 Claude Code는 먼저 Markdown body를 가져온 다음 차례로 몇 가지를 합니다.

1. `$ARGUMENTS`, `$0` 같은 파라미터를 전개합니다.
2. `${CLAUDE_SKILL_DIR}`를 치환합니다.
3. `${CLAUDE_SESSION_ID}`를 치환합니다.
4. MCP 출처가 아니면 내장 shell 명령을 실행합니다.
5. 최종 prompt를 모델에 반환합니다.

`createSkillCommand()`에서 이에 해당하는 구현이 `getPromptForCommand()`입니다. 실제로 호출될 때까지 처리를 미루며, 시작 단계에서 모든 Skill을 미리 렌더링해 두지 않습니다.

Skill은 스크립트, 참고 문서, 템플릿 같은 supporting files를 가질 수 있습니다. 디렉터리 구조는 다음과 같을 수 있습니다.

```text
my-skill/
  SKILL.md
  scripts/
  references/
  templates/
```

본문에서 스크립트 경로를 참조해야 한다면 `${CLAUDE_SKILL_DIR}`를 쓸 수 있습니다.

```md
Run this helper:

!`${CLAUDE_SKILL_DIR}/scripts/collect-context.sh`
```

이렇게 하면 Skill의 디렉터리를 옮겨도 쉽게 깨지지 않습니다.

다만 지원 파일을 전부 본문에 밀어 넣어서는 안 됩니다. 더 좋은 작성법은 `SKILL.md`에서 Claude에게 언제 어떤 파일을 읽을지 알려 주는 것입니다. 필요하면 읽고, 필요 없으면 컨텍스트에 들어오지 않게 합니다.

이것이 점진적 공개(progressive disclosure)입니다. 모델이 먼저 "이런 능력이 있다"는 것을 알게 하고, 호출된 뒤에 본문을 읽게 하며, 본문에는 절차의 뼈대만 두고 정말 긴 자료는 계속 supporting files에 둡니다.

![점진적 공개(3계층 모델)](https://oss.javaguide.cn/github/javaguide/ai/skills/skills-progressive-disclosure-three-layer-model.png)

그래서 `SKILL.md`를 매우 긴 README처럼 쓰는 것은 적합하지 않습니다. 본문에는 언제 쓰는지, 어떤 순서로 하는지, 어떤 경우에는 하지 말아야 하는지, 실패하면 어떻게 대비하는지를 우선 쓰고, 긴 체크리스트, 템플릿, 스크립트 설명은 `references/`, `templates/`, `scripts/`에 둡니다.

![SKILL.md 본문은 500줄 이내로 유지하는 것이 좋다](https://oss.javaguide.cn/github/javaguide/ai/skills/keep-skill-md-content-under-500-lines-for-best-performance.png)

`CLAUDE.md`와 Skill의 차이도 로딩 전략으로 돌아가서 이해할 수 있습니다.

| 내용                 | 어디에 두는 것이 더 적합한가 |
| -------------------- | ---------------------------- |
| 프로젝트 코딩 규범   | `CLAUDE.md`                  |
| 디렉터리 구조 설명   | `CLAUDE.md`                  |
| 코드 리뷰 절차       | Skill                        |
| PR 요약 절차         | Skill                        |
| UI 검수 checklist    | Skill                        |
| 운영 장애 조사 스크립트 | Skill + supporting files  |

Skill을 또 하나의 더 긴 `CLAUDE.md`로 취급하지 마세요. Skill의 가치는 필요할 때 로드한다는 데 있으며, 디렉터리만 바꿔서 규칙을 계속 쌓는 데 있지 않습니다.

## 동적 컨텍스트와 보안 제한

Skills는 동적 컨텍스트 주입을 지원하며 문법은 다음과 같습니다.

```md
현재 Git 상태:
!`git status --short`
```

코드 블록 형태도 지원합니다.

````md
```!
git log --oneline -5
```
````

이 명령들은 Skill 내용이 Claude에게 전송되기 전에 실행됩니다. 명령 출력이 원래의 플레이스홀더를 대체하며, 모델이 보는 것은 명령 자체가 아니라 최종 결과입니다.

공식 문서에서도 이것이 preprocessing이라고 강조합니다. Claude는 렌더링된 prompt만 봅니다.

이것은 Claude가 Bash를 호출하는 것과 큰 차이가 있습니다.

Claude가 Bash를 호출하는 것은 모델이 agent loop 안에서 도구를 쓰기로 결정하는 것입니다. 도구 호출이 한 번 발생하고, 도구 결과가 대화 이력에 들어갑니다.

Skill 안의 동적 명령은 prompt 전처리입니다. 명령이 먼저 실행되고 출력이 Skill prompt에 삽입됩니다. 모델은 "이 명령을 실행하겠다"는 과정을 보지 못합니다.

동적 컨텍스트에 넣기 적합한 것은 보통 안정적이고, 읽기 전용이며, 위험이 낮은 컨텍스트 수집입니다. 예를 들면 다음과 같습니다.

- `git status --short`
- `git diff --name-only`
- `gh pr view --comments`
- 프로젝트에 포함된 읽기 전용 스크립트

파일을 수정하거나, 코드를 커밋하거나, 리소스를 삭제하는 명령은 동적 컨텍스트에 쓰지 마세요. 동적 컨텍스트는 "자료 수집"을 담당해야 하며, "변경 실행"을 담당해서는 안 됩니다.

MCP 출처의 Skill은 더 특별합니다. 소스 코드의 판단 조건은 `loadedFrom !== 'mcp'`일 때만 내장 shell을 실행한다는 것입니다.

MCP Skill은 원격 MCP Server에서 오므로 신뢰할 수 있다고 할 수 없습니다. 원격 서버가 동적 명령이 들어 있는 Skill을 반환하고 이를 로컬에서 실행하게 허용하면 원격 코드 실행 위험이 됩니다.

그래서 MCP 출처의 Skill은 내장 shell을 건너뜁니다. 파일 시스템, 로컬 프로젝트, 신뢰할 수 있는 출처의 Skill만 이 전처리 경로를 탈 수 있습니다.

동시에 로컬 Skill이라도 명령 실행 전에 같은 도구 권한 검사를 거칩니다. `allowed-tools`로 현재 Skill에 일부 명령을 허용해 줄 수는 있지만 무조건 실행되는 것은 아닙니다.

서드파티 Skill도 이런 발상으로 점검해야 합니다. 설치 전에 최소한 `SKILL.md`, `scripts/`, `references/`를 한 번 훑어보고 위험한 명령, 이상한 스크립트, 과도하게 넓은 권한이 없는지 확인하세요. Skill을 설치하는 것은 절차 한 벌을 Agent에게 실행하도록 맡기는 것과 같으므로, 출처가 불분명하면 서둘러 프로젝트에 들이지 마세요.

기업 환경에서는 공식 settings 문서에 거버넌스와 관련된 설정이 하나 있습니다. `strictPluginOnlyCustomization`입니다.

skills, agents, hooks, MCP servers의 출처를 제한할 수 있습니다. 예를 들어 다음과 같이 설정합니다.

```json
{
  "strictPluginOnlyCustomization": ["skills", "hooks"]
}
```

잠기고 나면 사용자 수준과 프로젝트 수준 출처는 건너뛰고, plugin이 제공하는 것, managed settings가 제공하는 것, 또는 내장된 능력만 로드합니다.

이런 설정은 팀이나 기업 환경에 적합합니다. 개인 프로젝트에서는 보통 쓸 일이 없지만, 회사가 AI 코딩 도구의 확장 출처를 일괄 관리하려 한다면 구두 약속에만 의존할 수는 없습니다.

## Skills는 Agent와 어떻게 연계되는가

Skill은 Subagent 안에서 실행할 수 있습니다.

공식 문서에는 "Run skills in a subagent" 관련 설명이 있고, Skill frontmatter도 `context: fork`와 `agent`를 지원합니다.

예를 들어 PR 요약 Skill은 Explore agent가 fork 컨텍스트에서 실행하게 할 수 있습니다.

```yaml
context: fork
agent: Explore
allowed-tools: Bash(gh *)
```

이렇게 하면 메인 세션이 PR diff, 댓글, 파일 목록 전체를 직접 짊어지지 않고 요약 결과만 받습니다.

`context: fork`는 세 가지 상황에 적합합니다.

1. Skill 과정이 매우 긴 경우
2. Skill이 많은 파일이나 외부 정보를 읽어야 하는 경우
3. 메인 세션이 결과만 신경 쓰고 전체 과정은 신경 쓰지 않는 경우

예를 들어 PR 위험 요약 생성, 모듈에 대한 읽기 전용 리뷰, 문서와 issue 취합, 마이그레이션 계획 생성은 모두 fork를 고려할 수 있습니다.

fork에 넣기 부적합한 것은 메인 세션과 계속 상호작용해야 하는 작업입니다. 예를 들어 어떤 핵심 설계를 수동으로 조정하는 중이고 Skill의 매 단계마다 사용자의 확인이 필요하다면 fork로 내보내지 마세요.

Agent Teams도 추가적인 컨텍스트 오버헤드를 가져옵니다. 공식 비용 문서가 상기시키는 점이 있습니다. teammates는 `CLAUDE.md`, MCP servers, Skills를 자동으로 로드합니다. 즉 Agent Teams는 prompt가 몇 개 늘어나는 정도가 아니며, teammate마다 자신만의 시작 오버헤드가 있습니다.

그렇다고 Skills를 쓰지 말라는 뜻이 아니라 Skill 설명과 트리거 범위를 통제해야 한다는 뜻입니다.

- `description`을 명확하게 써서 모델이 잘못 트리거하지 않게 합니다.
- 긴 내용은 supporting files에 두고 `SKILL.md`에 전부 넣지 않습니다.
- `disable-model-invocation`으로 수동 호출만 허용하는 Skill을 제한합니다.
- 대형 팀 프로젝트는 `strictPluginOnlyCustomization`으로 출처를 통제합니다.

Skill의 설계 목표는 필요할 때 로드하는 것입니다. 설명이 너무 포괄적이고 트리거가 너무 잦으면 "컨텍스트 절약"에서 "추가 오버헤드"로 바뀝니다.

실제 프로젝트에서 저는 보통 아래 규칙으로 나눕니다.

| 내용                       | 어디에 두는가                              |
| -------------------------- | ------------------------------------------ |
| 매 턴 지켜야 하는 규칙     | `CLAUDE.md`                                |
| 특정 경로에서만 적용되는 규칙 | `.claude/rules/` 또는 `paths`가 있는 Skill |
| 재사용 가능한 작업 절차    | Skill                                      |
| 긴 참고 자료               | Skill supporting files                     |
| 검색, 리뷰, 검증 곁가지    | Subagent                                   |
| 다중 역할 협업 작업        | Agent Teams                                |

예를 들어 백엔드 API 리팩터링을 한다고 합시다.

`CLAUDE.md`에는 프로젝트 코딩 규범과 테스트 명령을 넣고, `api-contract-check` Skill에는 API 호환성 점검 절차를, `code-review` Skill에는 리뷰 checklist를 넣습니다. 옛 호출자 검색은 Subagent에게 맡기고, 프론트엔드, 백엔드, 테스트를 병렬로 진행해야 한다면 그때 Agent Teams를 고려합니다.

이렇게 나누면 규칙, 절차, 실행 주체가 각각 명확해진다는 장점이 있습니다. 모든 것을 메인 세션에 쑤셔 넣지 말고, 고급스럽게 보이려고 곳곳에 Agent를 열지도 마세요.

## 정리

저는 Skill을 **필요할 때 로드하는 조작 매뉴얼**로 보고 싶습니다.

매 턴 지켜야 하는 것은 계속 규칙 파일에 두고, 특정 작업에서만 쓰이는 절차는 Skill로 분리하며, 절차 안의 아주 긴 checklist, 템플릿, 스크립트 설명은 다시 supporting files로 분리합니다.

판단 기준도 간단합니다. 같은 프롬프트를 반복해서 복사하기 시작했거나, `CLAUDE.md`의 어떤 절이 매뉴얼처럼 읽힐 만큼 길어졌다면 Skill로 바꿀 때가 된 경우가 많습니다.

반대로 코드 스타일, 테스트 명령, 디렉터리 컨벤션처럼 매 턴 지켜야 하는 하드 룰이라면 Skill을 쓰려고 Skill을 쓰지 마세요. `CLAUDE.md`에 두는 편이 오히려 더 직관적입니다.
