---
title: Agent Skills란 무엇인가? Prompt, MCP와는 정확히 어떻게 다른가?
description: 엔지니어링 관점에서 Agent Skills를 살펴봅니다. Prompt, Function Calling, MCP와의 관계와 경계, 안정적인 SKILL.md 작성법, 지연 로딩과 점진적 공개(Progressive Disclosure) 설계, 그리고 Skill을 작성할 때 가장 자주 밟는 함정을 다룹니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: Agent Skills,MCP,Function Calling,Prompt,AI Agent,에이전트,지연 로딩,컨텍스트 주입,SKILL.md
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/skills.md

Code Review를 할 때는 같은 체크리스트가 반복해서 필요합니다. 이번 변경에 권한 우회 위험은 없는지, 반복문 안에서 DB를 조회하는 곳은 없는지, 프로젝트 규약에 맞는지 같은 항목들입니다. 이 체크리스트를 Skill에 저장해 두면 다음 리뷰 때 필요한 시점에 읽어 올 수 있어서, 매번 다시 붙여 넣을 필요가 없습니다.

프로젝트 전체에 적용되는 규약은 여전히 `AGENTS.md`에 둘 수 있습니다. Skill에는 이런 종류의 작업에 대한 작업 지침이 담기며, 리뷰 작업에서만 필요한 긴 체크리스트와 자료도 함께 관리할 수 있습니다.

## Agent Skills란 무엇인가?

**Skill은 `SKILL.md`를 진입점으로 하는 작업 자료 패키지**이며, 안에 지침, 참고 파일, 스크립트, 템플릿을 담을 수 있습니다. Agent는 먼저 이름과 설명만 보고, 해당 유형의 작업을 수행해야 할 때 상세한 지침을 읽습니다.

예를 들어 느린 SQL 분석 Skill에는 로그 필드, 실행 계획 점검 방법, 리포트 형식을 기록할 수 있습니다. 지침을 읽었다고 해서 데이터베이스를 조회한 것은 아닙니다. 쿼리나 스크립트를 실행할 수 있는 도구가 Agent에게 별도로 있어야 합니다.

## Skill은 Prompt, MCP, Function Calling과 어떤 관계인가?

이 개념들은 자주 함께 등장하지만, 보고서 분석 요청 하나를 따라가 보면 구분할 수 있습니다.

"이 보고서를 분석해 줘"라는 요청에서 사용자가 한 말은 **Prompt**입니다. 모델이 `read_file`을 호출하기로 결정하고 구조화된 인자를 생성할 때 사용하는 것이 **Function Calling**이며, `read_file`을 MCP Server가 제공한다면 **MCP**는 연결과 프로토콜을 담당합니다.

팀에서 분석 전에 먼저 필드 기준을 확인하고, 그다음에 이상값을 조회하라고 요구한다면 이 요구 사항을 **Skill**에 적을 수 있습니다. Skill이 로드되면 컨텍스트 안의 지침 자료가 되고, 모델은 이를 바탕으로 파일 읽기나 데이터 분석 도구를 호출합니다. 사용자 요청, 작업 지침, 도구 호출, 연결 프로토콜이 각자의 역할을 나누어 맡는 셈입니다.

![Skill과 Prompt, MCP, Function Calling 비교](https://oss.javaguide.cn/github/javaguide/ai/skills/skill-prompt-function-calling-mcp-comparison.webp)

실제 처리 흐름에 놓고 보면 대략 다음과 같습니다.

![Agent 실행 흐름](https://oss.javaguide.cn/github/javaguide/ai/skills/skill-agent-execution-link.webp)

1. 사용자가 작업을 요청합니다 (Prompt)
2. 호스트가 사용 가능한 Skills의 짧은 설명을 컨텍스트에 넣습니다 (Skill 메타데이터)
3. 모델이 현재 작업이 어떤 Skill에 해당하는지 판단합니다 (Skill 라우팅)
4. 호스트가 전체 `SKILL.md`를 로드합니다 (지연 로딩)
5. 모델이 Skill에 적힌 절차에 따라 도구를 호출하고, 자료를 읽고, 결과를 작성합니다 (실행)

도구가 Skill의 필수 구성 요소는 아닙니다. [sanyuan-skills](https://github.com/sanyuan0704/sanyuan-skills)의 Code Review Expert는 SOLID, 보안, 성능 같은 관점에서 리뷰하라고만 규정합니다. 반면 [Superpowers](https://github.com/obra/superpowers)의 TDD Skill은 Agent가 테스트를 실행하고 출력을 읽은 다음 다음 단계를 결정하도록 요구합니다.

따라서 Function Calling은 동작을 실행할 때 쓰일 수 있는 능력이고, Skill은 필요할 때 이루어지는 **컨텍스트 주입**에 더 가깝습니다. `load_skill()`도 이런 의미의 개념일 뿐 플랫폼 공통 API 이름이 아닙니다. Claude Code, Cursor, Codex, Copilot은 Skill을 찾고 로드하는 방식이 각각 다릅니다.

## ⭐️SKILL.md는 정확히 어떻게 쓰는가?

### 기본 구조

최소한으로 쓸 수 있는 Skill은 사실 아주 단순합니다. 디렉터리 하나와 Markdown 파일 `SKILL.md` 하나면 됩니다.

`scripts/`, `references/`, `assets/` 같은 폴더는 필수가 아니지만, 조금 복잡한 Skill에서는 자주 쓰입니다. 예를 들어 `scripts/`에는 Skill이 사용하는 스크립트를 넣습니다.

```text
skill-name/
├── SKILL.md          # 메인 파일, 트리거될 때 로드
├── scripts/          # 유틸리티 스크립트 (실행용, 컨텍스트에 로드할 필요 없음)
├── references/       # 참고 자료 (필요할 때 로드)
└── assets/           # 템플릿과 정적 파일 (필요할 때 로드)
```

`SKILL.md`는 두 부분으로 구성됩니다.

1. 앞부분은 **YAML 프런트 메타데이터**로, 호스트에게 "나는 누구이고 언제 나를 써야 하는지"를 알려 줍니다.
2. 뒷부분은 **본문**으로, 구체적인 절차, 제약, 예시, 실패 처리 방법을 적습니다.

Skill 작성법을 배우려면 최상급 오픈소스 Skill을 직접 보는 것이 가장 좋습니다.

여기서는 [Superpowers의 TDD 스킬](https://github.com/obra/superpowers/blob/main/skills/test-driven-development/SKILL.md)을 예로 들겠습니다.

이 스킬의 메타데이터는 두 줄뿐입니다.

```yaml
---
name: test-driven-development
description: Use when implementing any feature or bugfix, before writing implementation code
---
```

TDD에는 Red-Green-Refactor 사이클이 등장하지만, 이 TDD Skill의 description에는 그 내용이 전혀 없고 언제 써야 하는지만 한 문장으로 분명히 밝힙니다. 구체적인 방법은 본문에서 풀어냅니다. 단순화한 버전은 다음과 같습니다.

```markdown
# TDD

## Rule

Write a failing test before production code.

If you did not watch the test fail, the test is not trusted.

## Flow

1. **RED**: Write one small failing test.
2. **VERIFY RED**: Run it. Confirm it fails for the expected reason.
3. **GREEN**: Write the smallest code to pass.
4. **REFACTOR**: Clean up without changing behavior.

## Use For

- Features
- Bug fixes
- Refactoring
- Behavior changes

## Ask Before Skipping

- Throwaway prototypes
- Generated code

## Done Checklist

- [ ] Test written first
- [ ] Failure observed
- [ ] Minimal code added
- [ ] Tests pass
```

### 먼저 공식 skill-creator를 보자

[`skill-creator`](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md)는 Anthropic 공식 Skills 저장소가 제공하는, Skill을 만들어 주는 Skill입니다. 이를 사용할 때는 먼저 Agent가 어떤 작업을 완수하길 원하는지, 어떤 요청이 Skill을 트리거해야 하는지를 설명한 다음 본문, 스크립트, 참고 자료를 정리합니다.

PDF 처리를 예로 들면, "텍스트 추출"은 트리거 시나리오이고, 추출 명령은 실행 단계이며, 양식 작성 가이드는 별도 파일에 남겨 둘 수 있습니다. 용도를 이렇게 먼저 나누어 두면 메인 파일이 프로젝트 소개, API 매뉴얼, 모든 작업 지침을 한꺼번에 떠안지 않게 됩니다.

### 메타데이터(Frontmatter)

호스트는 Skill을 발견할 때 보통 `name`과 `description`을 먼저 읽습니다. 전자는 식별용이고, 후자는 모델이 작업과 일치하는지 판단하도록 돕습니다. 본문을 아무리 자세히 써도 description에 적용 시나리오가 없으면 모델은 본문을 아예 열어 보지 않을 수도 있습니다.

[Agent Skills 명세](https://agentskills.io/specification)에 따르면 `name`에 대한 요구 사항은 다음과 같습니다.

- 1~64자이며 소문자, 숫자, 하이픈을 사용합니다
- 하이픈으로 시작하거나 끝날 수 없고, 연속된 하이픈도 사용할 수 없습니다
- 부모 디렉터리 이름과 일치해야 합니다

[Claude의 작성 가이드](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)는 여기에 더해 XML 태그와 `anthropic`, `claude` 같은 예약어를 제한합니다. 호스트별 요구 사항과 범용 형식 명세는 각각 따로 확인해야 합니다.

이름을 지을 때는 동명사 형태, 즉 "동사 + -ing"를 우선 사용하면 좋습니다. 그러면 이 Skill이 어떤 능력을 제공하는지 한눈에 알 수 있습니다.

| **좋은 이름**             | **나쁜 이름**                          |
| ------------------------- | -------------------------------------- |
| `processing-pdfs`         | `helper`, `utils`: 너무 모호함         |
| `reviewing-code`          | `documents`: 너무 일반적임             |
| `test-driven-development` | `tools`: 아무 정보도 없음              |
| `analyzing-spreadsheets`  | `anthropic-helper`: 예약어가 포함됨    |

`description`이 더 중요합니다. `description`을 제대로 쓰지 않으면 그 Skill은 호출되어야 할 때 호출되지 못합니다. Agent는 모든 Skill의 `SKILL.md`를 먼저 다 읽어 보지 않고, 설명을 보고 로드할지 말지를 판단하기 때문입니다.

`description`은 너무 간략해도 안 되고 너무 길어도 안 됩니다. 쓸 만한 `description`이라면 다음 두 가지만 분명히 밝혀도 충분합니다.

1. 이 Skill이 무엇을 하는가
2. 어떤 상황에서 이 Skill을 써야 하는가

앞에서 예로 든 Superpowers의 TDD 스킬이 바로 이 요구 사항을 충족합니다.

사용자가 말할 법한 단어도 함께 넣어 두면 더 좋습니다. 예를 들어 PDF, 양식, 추출, 커밋 메시지, git diff 같은 단어입니다. 그러면 규칙 매칭이든 의미 매칭이든 더 쉽게 잡아냅니다.

```yaml
# ✓ 좋음: 능력, 시나리오, 트리거 단어가 모두 있음
description: PDF 파일에서 텍스트와 표를 추출하고, 양식을 채우고, 문서를 병합합니다. PDF 파일을 다루거나 사용자가 PDF, 양식, 문서 추출을 언급할 때 사용합니다.

# ✗ 피하기: 1인칭 + 트리거 조건이 불분명함
description: PDF 파일 처리를 도와드릴 수 있습니다

# ✗ 피하기: 능력만 쓰고 언제 쓰는지는 쓰지 않음
description: Excel 파일을 처리합니다
```

실제 예시를 몇 가지 보겠습니다.

```yaml
# Superpowers의 TDD
name: test-driven-development
description: Use when implementing any feature or bugfix, before writing implementation code

# sanyuan-skills의 Code Review Expert
name: code-review-expert
description: Expert code review of current git changes with a senior engineer lens. Detects SOLID violations, security risks, and proposes actionable improvements.

# Git 커밋 도우미
description: git diff를 분석하여 설명적인 커밋 메시지를 생성합니다. 사용자가 커밋 메시지 작성이나 스테이징된 변경 사항 검토를 요청할 때 사용합니다.
```

개념만 적었거나, 범위가 지나치게 넓거나, 트리거 조건이 빠진 `description`은 예를 들면 다음과 같습니다.

```yaml
# Superpowers TDD의 나쁜 예: 개념만 쓰고 트리거 시점은 쓰지 않음
name: test-driven-development
description: Helps with test-driven development and writing better tests.

# Code Review Expert의 나쁜 예: 너무 포괄적임
name: code-review-expert
description: Helps review code and improve quality.

# Git 커밋 도우미의 나쁜 예: 기능 이름만 씀
description: 커밋 메시지를 생성합니다.
```

### 본문

PDF 추출 작업에 해당한다고 판단된 뒤에야 Agent는 어떤 라이브러리를 쓸지, 입력 파일이 어디에 있는지, 출력은 어디에 둘지, 텍스트를 읽지 못하면 어떻게 할지를 알아야 합니다. 이런 내용을 본문에 넣습니다. PDF의 역사나 일반적인 정의는 보통 작업에 영향을 주지 않으므로 생략해도 됩니다.

본문이 일단 로드되면 대화 기록, 시스템 프롬프트와 컨텍스트를 함께 씁니다. 불필요한 설명을 덜어 내는 것은 파일 경로와 처리 조건을 더 쉽게 찾을 수 있게 하기 위해서입니다.

![컨텍스트는 왜 효력을 잃는가](https://oss.javaguide.cn/github/javaguide/ai/context-engineering/why-does-the-following-content-fail.png)

어떤 설명을 남겨야 하는지 확인하려면, 그 설명을 지웠을 때 실행이 달라지는지 보면 됩니다. 예를 들어 기본 라이브러리, 출력 경로, 오류 처리는 동작을 바꿉니다. "PDF는 흔한 파일 형식이다"는 보통 동작을 바꾸지 않습니다.

PDF 텍스트를 처리할 때는 본문에 기본 라이브러리와 호출 방법을 바로 제시합니다.

````markdown
## PDF 텍스트 추출

pdfplumber를 사용하여 텍스트를 추출합니다.

```python
import pdfplumber
with pdfplumber.open("file.pdf") as pdf:
    text = pdf.pages[0].extract_text()
```
````

PDF 정의와 도구 나열로 시작하는 본문은 Agent의 다음 행동에 도움이 되지 않습니다.

```markdown
## PDF 텍스트 추출

PDF(Portable Document Format)는 흔히 쓰이는 파일 형식으로, 보통 텍스트, 이미지 등의 내용을 담고 있습니다.
PDF에서 텍스트를 추출하려면 전용 PDF 처리 라이브러리를 사용해야 합니다.
현재 이런 작업을 할 수 있는 라이브러리는 pypdf, pdfplumber, PyMuPDF 등 많이 있습니다.
여기서는 pdfplumber를 권장합니다. 비교적 배우기 쉽고, 일반적인 PDF 텍스트 추출 시나리오 대부분을 커버하기 때문입니다.
먼저 pip로 설치한 다음, 아래 코드를 작성해야 합니다……
```

프로젝트 규약도 모델이 추측하게 두어서는 안 됩니다. 예를 들어 같은 `users` 테이블을 조회하더라도 프로젝트가 소프트 삭제를 쓴다면 조건을 추가해야 합니다.

```markdown
users 테이블은 소프트 삭제를 사용합니다. 모든 정식 쿼리에는 반드시 `WHERE deleted_at IS NULL`을 추가해야 합니다.
```

이 제약은 쿼리 결과를 직접 바꿉니다. 소프트 삭제의 일반적인 정의는 Skill에 넣을 필요가 없습니다.

```markdown
소프트 삭제는 흔히 쓰이는 데이터 삭제 방식으로, 보통 데이터베이스 레코드를 실제로 지우지 않고 필드로 레코드 상태를 표시합니다.
```

Anthropic은 `SKILL.md` 본문을 가능하면 500줄 미만으로 유지하라고 권장합니다. 이는 내용을 구성하기 위한 권장 사항이지, 한 줄이라도 넘으면 로드되지 않는 하드 리밋이 아닙니다. 분량이 늘어나면 먼저 특정 분기에서만 쓰이는 자료를 찾아 참고 파일로 옮기고, 읽어야 하는 조건을 남겨 두면 됩니다.

![SKILL.md 본문은 500줄 이내로 유지하는 것이 좋습니다](https://oss.javaguide.cn/github/javaguide/ai/skills/keep-skill-md-content-under-500-lines-for-best-performance.png)

예를 들어 Code Review Skill의 메인 파일에는 SOLID 점검 항목을 언제 읽어야 하는지만 명시하면 됩니다.

```markdown
SOLID 설계 점검이 필요할 때는 `references/solid-checklist.md`를 읽습니다.
```

`references/solid-checklist.md`에는 구체적인 체크리스트가 저장됩니다. 작업이 설계 점검과 관련 없다면 Agent는 이 파일을 읽을 필요가 없습니다.

어떤 내용을 메인 파일에 남겨야 할지 모르겠다면 다음 저장소들의 실제 파일을 비교해 볼 수 있습니다.

- [Superpowers](https://github.com/obra/superpowers)의 TDD Skill은 RED, GREEN, REFACTOR와 각 단계의 검증 요구 사항을 본문에 담고 있습니다. 실행 순서가 있는 Skill을 쓰려면 다음 단계로 넘어가는 조건을 어떻게 규정했는지 참고할 만합니다.
- [sanyuan-skills](https://github.com/sanyuan0704/sanyuan-skills)의 [Code Review Expert](https://github.com/sanyuan0704/sanyuan-skills/blob/main/skills/code-review-expert/SKILL.md)는 메인 파일에 리뷰 절차, 심각도 등급, 출력 형식을 남기고 SOLID 같은 세부 항목은 `references/`에 넣었습니다. 메인 파일에도 여전히 작업 단계가 있으며, 자료 링크 몇 개만 남은 것이 아닙니다.
- [Anthropic 공식 Skills 저장소](https://github.com/anthropics/skills)는 기본 템플릿과 함께 PDF, DOCX 같은 문서 Skill을 제공합니다. 먼저 템플릿에 무엇을 채워야 하는지 본 다음, 문서 Skill에서 스크립트와 참고 자료가 본문과 어떻게 함께 쓰이는지 대조해 볼 수 있습니다.

![필요한 Skills와 인기 Skills 찾기](https://oss.javaguide.cn/github/javaguide/ai/skills/skillssh.png)

![Superpowers에 내장된 skills](https://oss.javaguide.cn/github/javaguide/ai/skills/superpowers-skills.png)

Claude Code 같은 도구에서는 `/skill-name`으로 직접 호출할 수도 있고, 모델이 작업에 따라 선택하게 할 수도 있습니다. 트리거된 뒤에야 절차, 제약, 스크립트, 참고 파일을 읽습니다.

## 자유도는 어떻게 조절하는가?

데이터베이스 마이그레이션에 `python scripts/migrate.py --verify --backup`을 쓰기로 이미 확정했다고 가정해 봅시다. 이때 Agent가 실행해야 하는 것은 바로 이 명령입니다. 실행이 실패했다고 해서 마음대로 옵션을 빼고 다시 시도해서는 안 됩니다. Skill에는 다음과 같이 직접 명시할 수 있습니다.

````markdown
## 데이터베이스 마이그레이션

아래 명령을 실행합니다.

```bash
python scripts/migrate.py --verify --backup
```

명령을 수정하지 말고, 추가 옵션도 붙이지 않습니다.

명령이 실패하면 실행을 중단하고, 오류 출력을 사용자에게 반환합니다.
````

반면 코드 리뷰에서는 Agent가 문제를 추적할 여지를 남겨 두어야 합니다. Skill에서는 점검 항목과 리포트 요구 사항만 정해 둘 수 있습니다.

```markdown
## 코드 리뷰

중점 점검 항목:

1. 명백한 버그나 누락된 경계 조건이 있는지
2. 보안 위험이 있는지
3. 성능이나 리소스 사용에 영향을 주는지
4. 프로젝트의 기존 규약을 위반하는지
5. 더 단순한 구현 방법이 있는지

출력할 때는 정확성과 운영 안정성에 영향을 주는 문제를 우선적으로 쓰고, 포맷 관련 제안만 하지 않습니다.
```

리뷰 과정에서 어떤 호출을 추적하고 어떤 파일을 이어서 열지는 diff에서 무엇이 발견되는지에 달려 있습니다. 파일 순서를 전부 고정해 버리면 오히려 문제 추적을 방해할 수 있습니다. 마이그레이션 명령과 코드 리뷰가 요구하는 제약은 서로 다르며, [Claude의 작성 가이드](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices#set-appropriate-degrees-of-freedom)는 이렇게 조정 가능한 범위를 세 단계로 나눕니다.

| **자유도** | **적합한 시나리오**                 | **작성 방식**                   |
| ---------- | ----------------------------------- | ------------------------------- |
| 높음       | 판단과 취사선택이 필요하고 정답이 하나가 아닐 때 | 점검 방향을 제시하고 단계는 고정하지 않음 |
| 중간       | 정해진 템플릿이 있지만 상황에 따라 조정을 허용할 때 | 템플릿, 파라미터, 경계를 제시함 |
| 낮음       | 작업이 취약하고 실수의 대가가 클 때 | 정확한 명령을 제시하고 변경 불가를 명시함 |

리포트 템플릿은 그 중간쯤에 해당합니다. 필드는 고정하되, Agent가 현재 diff에 맞춰 문제와 근거를 채우게 할 수 있습니다. 하나의 Skill 안에서도 각 단계를 따로 제약할 수 있으며, 읽기, 판단, 명령 실행을 모두 같은 단계로 정할 필요는 없습니다.

## ⭐️지연 로딩과 점진적 공개(Progressive Disclosure)

![Skill 점진적 공개](https://oss.javaguide.cn/github/javaguide/ai/skills/agent-skills-progressive-disclosure.webp)

### 왜 모든 Skill을 한꺼번에 넣으면 안 될까?

PDF Skill의 디렉터리에는 텍스트 추출과 양식 작성에 대한 설명이 함께 들어 있을 수 있습니다. 사용자가 텍스트 추출만 요청했다면 양식 작성 매뉴얼은 디스크에 그대로 두면 되고, 추출 결과와 함께 컨텍스트에 들어올 필요가 없습니다.

**파일이 설치되어 있는 것과 모델이 그 파일을 이미 읽은 것은 별개입니다.** 점진적 공개는 바로 읽는 시점을 배치하는 방식입니다. 먼저 Skill 선택에 쓰는 설명을 제공하고, 선택되면 본문을 읽고, 실행이 특정 분기에 이르렀을 때 해당 자료를 보충합니다.

이렇게 하면 관련 없는 내용이 차지하는 공간을 줄일 수 있습니다. 답변이 더 정확해지는지는 구체적인 작업으로 확인해야 합니다. **Context Rot(컨텍스트 부패)** 은 컨텍스트가 길어진 뒤의 정보 활용 문제를 다루고, **Lost in the Middle**은 관련 정보가 위치한 곳에 주목합니다. 입력 길이만으로는 어느 쪽 문제인지 알 수 없으며, 구체적인 차이는 [컨텍스트는 왜 효력을 잃는가](ai--agent--context-engineering.md#컨텍스트는-왜-효력을-잃는가)를 참고하세요.

![점진적 공개](https://oss.javaguide.cn/github/javaguide/ai/skills/skills-progressive-disclosure.svg)

이 PDF Skill을 예로 들면, 3단계 로딩은 각각 다른 내용을 읽습니다.

![점진적 공개(3계층 모델)](https://oss.javaguide.cn/github/javaguide/ai/skills/skills-progressive-disclosure-three-layer-model.png)

**1. 광고 계층: 먼저 모델이 이 Skill의 존재를 알게 한다**

호스트가 `name`과 `description`을 제공하면 모델은 어떤 PDF 작업을 선택할 수 있는지 알게 됩니다. 이 시점에는 추출 명령도, 양식 작성 가이드도 아직 읽지 않았습니다.

**2. 지침 계층: 일치한 뒤에 본문을 읽는다**

요청이 일치하면 Agent가 `SKILL.md`를 열고, 이때 비로소 추출 명령을 얻습니다. 본문에는 양식 작성 작업을 만났을 때 후속 단계를 어디서 찾는지도 적어 두어야 합니다.

**3. 리소스 계층: 실행할 때 세부 내용을 읽는다**

양식을 작성할 때는 `FORMS.md`를, API 사용법을 조회할 때는 `REFERENCE.md`를 읽습니다. 메인 파일은 이런 진입점을 제공해야 합니다.

```markdown
## 고급 기능

**양식 채우기**: 전체 가이드는 [FORMS.md](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/FORMS.md)를 참고하세요

**API 레퍼런스**: 모든 메서드는 [REFERENCE.md](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/REFERENCE.md)를 참고하세요
```

스크립트의 실행과 소스 코드의 읽기도 구분해야 합니다. 이미 있는 호출 방식만으로 작업을 완수할 수 있다면 Agent는 스크립트를 바로 실행하면 됩니다. 오류를 조사하거나 구현을 수정해야 할 때 비로소 소스 코드를 엽니다. 스크립트가 디스크에 있다고 해서 소스 코드가 이미 컨텍스트를 차지하고 있다는 뜻은 아닙니다.

### 실제 프로젝트에서는 파일을 어떻게 구성할까?

데이터 분석 Skill은 비즈니스 도메인별로 지표 설명을 저장할 수 있습니다.

```text
bigquery-analysis/
├── SKILL.md              # 개요와 내비게이션, 일치할 때 로드
└── reference/
    ├── finance.md        # 매출, ARR, 청구 지표
    ├── sales.md          # 기회, 파이프라인, 계정
    ├── product.md        # API 사용량, 기능 도입
    └── marketing.md      # 캠페인, 어트리뷰션, 이메일
```

`SKILL.md`는 요청을 해당 파일로 안내하는 역할을 하고, 구체적인 지표 기준은 각 파일이 관리합니다.

```markdown
# BigQuery 데이터 분석

## 사용 가능한 데이터셋

**재무**: 매출, ARR, 청구 → [reference/finance.md](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/reference/finance.md) 참고

**영업**: 기회, 파이프라인, 계정 → [reference/sales.md](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/reference/sales.md) 참고

**제품**: API 사용량, 기능 도입 → [reference/product.md](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/reference/product.md) 참고

**마케팅**: 캠페인, 어트리뷰션, 이메일 → [reference/marketing.md](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/agent/reference/marketing.md) 참고
```

사용자가 "지난 분기 영업 파이프라인은 어땠어?"라고 물으면 이 진입점에서 `reference/sales.md`를 찾을 수 있습니다. 쿼리가 재무, 제품, 마케팅과 관련 없다면 나머지 세 자료는 디스크에 그대로 둘 수 있습니다.

핵심 기준을 찾으려고 파일을 연달아 여러 개 열어야 한다면, 분리가 오히려 탐색 단계만 늘립니다.

```markdown
SKILL.md → advanced.md → details.md → 가장 중요한 규칙이 여기에 숨어 있음
```

이럴 때는 메인 파일이 필요한 자료를 직접 링크하게 할 수 있습니다.

```markdown
SKILL.md
├── 기본 사용법 직접 포함
├── 고급 기능 → advanced.md
└── API 레퍼런스 → reference.md
```

참고 파일 자체가 길다면 파일 안에 목차를 추가할 수 있습니다. Agent가 메인 파일에서 이 파일을 찾은 뒤 구체적인 섹션까지 계속 찾아 들어갈 수 있습니다. 메인 파일이 짧아지는 대가로 여러 단계의 이동이 늘어나서는 안 됩니다.

## 워크플로와 피드백 루프는 어떻게 설계할까?

개발 작업이 어느 단계까지 되어야 완료인지는 검수 조건에 달려 있습니다. 테스트 통과를 요구한다면 구현 파일을 생성하는 것만으로는 부족하고, 전달할 때 해당하는 실행 결과도 있어야 합니다. Skill은 실행, 점검, 그리고 점검에 실패한 뒤의 행선지를 이어 주어야 합니다.

![Skill 워크플로 설계](https://oss.javaguide.cn/github/javaguide/ai/skills/agent-skills-workflow-design.webp)

### 체크리스트로 단계를 엮기

Superpowers의 TDD Skill은 먼저 테스트가 실패하는 것을 확인한 다음 프로덕션 코드를 작성하라고 요구합니다.

```text
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
```

순서가 뒤바뀌어 이미 구현을 먼저 작성했다면, 이 Skill의 요구는 다음과 같습니다.

```text
Write code before the test? Delete it. Start over.
```

여기서 말하는 것은 이 절차에 따라 개발하는 중에 미리 작성된 구현이며, 사용자나 다른 작업에 이미 있던 코드는 포함하지 않습니다. 테스트 대상과 assertion은 여전히 현재 기능이 결정하고, 고정되는 것은 실행 순서입니다.

```markdown
### RED - Write Failing Test

Write one minimal test showing what should happen.

### Verify RED - Watch It Fail

**MANDATORY. Never skip.**

Confirm:

- Test fails, not errors
- Failure message is expected
- Fails because feature missing, not typos

### GREEN - Minimal Code

Write simplest code to pass the test.
Don't add features.

### REFACTOR - Clean Up

After green only:

- Remove duplication
- Improve names
- Extract helpers

Keep tests green. Don't add behavior.
```

RED와 Verify RED를 나누는 이유는 테스트 파일이 존재한다고 해서 그것이 목표 동작을 검사할 수 있다는 뜻은 아니기 때문입니다. 예를 들어 모듈 import가 실패하면 assertion은 아직 실행되지도 않았습니다. import 경로를 고치고 다시 실행해서, 실패가 아직 구현되지 않은 기능 때문임을 확인한 뒤에야 GREEN으로 넘어갑니다.

전달 시점에는 수행한 점검을 체크리스트에 따라 다시 대조합니다.

```markdown
## Verification Checklist

Before marking work complete:

- [ ] Every new function/method has a test
- [ ] Watched each test fail before implementing
- [ ] Each test failed for expected reason
- [ ] Wrote minimal code to pass each test
- [ ] All tests pass
- [ ] Output has no errors or warnings
```

"All tests pass"에는 실행 기록이 뒷받침되어야 합니다. 한 모듈의 테스트만 실행했다면 리포트에도 그 범위를 명시해야 하며, 프로젝트 전체가 통과한 것처럼 확대해서는 안 됩니다. 명령, 결과, 검증하지 못한 부분을 모두 남겨 두어야 이후에 근거를 가지고 점검을 이어 갈 수 있습니다.

### 피드백 루프

한 번의 실패 출력은 문제를 찾는 데 도움이 되지만, 수정이 끝난 뒤에는 새로운 실행 결과가 필요합니다. 테스트가 여전히 실패하면 새 출력에 따라 계속 원인을 조사하고, 통과하면 비로소 이 검증 조건을 만족합니다. [Claude 공식 Skill 작성 가이드](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)는 이 단계들을 이어서 피드백 루프로 정리했습니다.

```text
실행 → 검증 → 수정 → 재검증
```

코드 리뷰에서도 점검 순서를 정해 둘 수 있습니다. 먼저 모듈의 책임과 의존 관계를 보고, 그다음에 구현 세부 사항을 봅니다. 명백한 설계 문제를 발견하면 그것을 먼저 보고합니다. 이후 수정으로 리뷰 대상 코드가 바뀔 수 있기 때문입니다.

```markdown
## 코드 리뷰 절차

1. 변경 파일 목록과 diff를 가져온다

2. 1차: 설계 리뷰

   - 전체 구조가 합리적인지 점검한다
   - SOLID 원칙을 위반하는지 점검한다
   - 명백한 아키텍처 문제를 발견하면 세부 리뷰로 서둘러 넘어가지 말고 먼저 보고한다

3. 2차: 구현 리뷰

   - SQL 인젝션, XSS, 권한 우회 같은 보안 위험을 점검한다
   - 반복문 안의 DB 호출, 누락된 인덱스 같은 성능 핫스팟을 점검한다
   - 예외 처리와 경계 조건을 점검한다

4. 문제를 출력한다
   - 심각도 등급을 표시한다: Critical / Warning / Suggestion
   - 바로 수정에 쓸 수 있는 제안을 제시한다
```

이 절차는 리뷰만 담당하며, 문제 목록을 출력하면 끝납니다. 사용자가 수정도 함께 요구한 경우에만 문제 목록을 수정 단계로 넘기고, 새 diff를 다시 점검합니다. 해결할 수 없는 문제를 만나면 멈춰서 현재 변경 사항, 실패 출력, 원인을 전달해야 합니다. 미완료 상태를 그대로 남겨 두어야 하며, 무한히 재시도하거나 검증을 통과했다고 보고해서는 안 됩니다.

### 조건 분기

사용자가 "이 문서를 수정해 줘"라고 하면 먼저 원본 파일을 읽고, 수정을 요구하지 않은 부분은 그대로 유지해야 합니다. "새 문서를 만들어 줘"라고 해야 템플릿에서 시작합니다. 압축을 풀어 편집한 뒤 다시 패키징하는 방식으로 처리한다면 다음과 같이 흐름을 구성할 수 있습니다.

```markdown
## 문서 수정 워크플로

1. 먼저 작업 유형을 판단한다

   **새 문서를 만드는가?**

   생성 워크플로로 진행한다.

   **기존 문서를 편집하는가?**

   편집 워크플로로 진행한다.

2. 생성 워크플로

   - 템플릿으로 문서를 생성한다
   - 대상 형식으로 내보낸다
   - 파일이 정상적으로 열리는지 검증한다

3. 편집 워크플로

   - 기존 문서의 압축을 푼다
   - 지정된 내용을 수정한다
   - 수정할 때마다 검증한다
   - 완료 후 다시 패키징한다
```

생성, 편집, 내보내기 단계가 점점 길어지면 따로 보관할 수 있습니다.

```text
workflows/
├── create-document.md
├── edit-document.md
└── export-document.md
```

메인 파일에는 이 파일들을 언제 열어야 하는지 여전히 분명히 적어야 합니다. 예를 들어 기존 문서를 편집할 때는 먼저 `edit-document.md`를 읽고, 내보내기 단계에 이르렀을 때 `export-document.md`를 읽습니다. 파일 세 개를 디렉터리에 넣어 두기만 하면 Agent는 이번에 어느 파일부터 시작해야 하는지 알 수 없습니다.

## Skill 라우팅은 어떻게 하는가?

![Skill 라우팅 흐름](https://oss.javaguide.cn/github/javaguide/ai/skills/agent-skills-routing-flow.webp)

사용자가 "Full GC가 자주 발생해요"라고 요청하면 JVM 진단 Skill의 description이 이 요청과 일치해야 합니다. 데이터베이스 분석이나 문서 처리처럼 대응하는 작업이 없는 Skill은 함께 로드할 필요가 없습니다.

Skill이 서너 개뿐이라면 모델이 `description`을 직접 비교하게 해도 됩니다. 수가 수십 개로 늘어나면 자체 라우터가 먼저 후보 집합을 줄인 다음 정렬하고 선택할 수 있습니다. 직접 선택하는 방식보다 나은지는 실제 요청으로 테스트해 봐야 합니다. 다음은 구현 방식의 한 예입니다.

| 단계        | 입력과 처리                                                                                              | 출력                         |
| ----------- | -------------------------------------------------------------------------------------------------------- | ---------------------------- |
| 대략적 검색 | 요청과 Skill의 이름, `description`, 대표 Query 샘플을 벡터화하고 코사인 유사도로 top-5를 선택합니다.     | 소수의 후보 Skill            |
| 재정렬      | 이름, 설명, 예시의 매칭 여부를 비교합니다. 보안, 데이터베이스 같은 고위험 Skill에는 더 높은 임계값을 적용합니다. | 관련도와 위험도에 따라 정렬된 후보 |
| 결정        | 최고 점수가 임계값을 만족하면 해당 Skill을 로드합니다. 점수가 전반적으로 낮으면 어떤 Skill도 로드하지 않고 기본 흐름으로 진행합니다. | 선택된 Skill 하나, 여러 개 또는 0개 |

같은 요청에 서로 의존하지 않는 작업이 섞여 있다면 먼저 작업을 나눈 다음 라우팅합니다. 예를 들어 "GC 로그를 분석하고 배포 문서도 하나 고쳐 줘"는 최소한 JVM 진단과 문서 편집을 포함하므로, 범용 Skill 하나로 두 흐름을 모두 덮어서는 안 됩니다.

"Full GC가 자주 발생해요" 같은 요청에서는 대략적 검색 단계에서 `jvm-metrics-analyzer`, 분산 트레이싱, K8s 이벤트 조회 세 후보가 나올 수 있습니다. 재정렬 단계에서 "Full GC", "스택" 같은 예시를 점검하고 나면 JVM 진단 Skill이 1순위가 됩니다. 요청이 "이것 좀 처리해 줘"처럼 의미 단서가 충분하지 않다면, 라우터는 사용자가 데이터베이스 마이그레이션이나 운영 작업을 원한다고 추측하지 말고 기본 흐름을 유지해야 합니다.

![Skill 라우팅 흐름](https://oss.javaguide.cn/github/javaguide/ai/skills/skills-router.svg)

새 Skill에는 아직 과거 Query가 없으므로, 라우터가 매칭할 수 있도록 대표적인 요청 몇 개를 먼저 정리해 둘 수 있습니다. 자체 스케줄러는 이 인덱스를 별도로 관리할 수 있습니다. [Agent Skills 명세](https://agentskills.io/specification)는 범용 `triggers` frontmatter 필드를 정의하지 않으므로, 사용자 정의 필드를 모든 호스트가 인식하는 설정이라고 착각해서는 안 됩니다.

```yaml
skill: jvm-runtime-diagnosis
examples:
  - "API가 멈췄어요"
  - "Full GC가 자주 발생해요"
  - "이 Java 스택 좀 봐 주세요"
  - "서비스에 OOM이 났는데 어떻게 조사하죠"
```

이 방식에서 라우터는 `examples`, `name`, `description`을 함께 벡터화하고, 본문은 선택된 Skill에 따라 로드합니다. 서드파티 호스트를 쓴다면 먼저 어떤 필드를 지원하는지 확인해야 합니다. 호스트가 읽지 않는 인덱스는 아무리 자세히 써도 선택에 참여하지 않습니다.

Skill이 수십 개 수준이라면 NumPy로 메모리 안에서 유사도를 계산하는 것으로 충분하고, 소요 시간은 대개 외부 embedding API에서 발생합니다. 먼저 Query 벡터를 캐시하고, 수가 수백~수천 개로 늘어나면 그때 ANN 인덱스나 벡터 데이터베이스를 검토합니다.

범용 스케줄러는 네 부분으로 나눌 수 있습니다.

| 구성 요소            | 역할                                                |
| -------------------- | --------------------------------------------------- |
| 레지스트리           | Skill 메타데이터, 라우팅 인덱스, 벡터를 저장합니다. |
| 라우팅 엔진          | 후보를 검색하고, 점수를 계산하고, 임계값을 적용합니다. |
| 로더                 | 라우팅 결과에 따라 `SKILL.md`와 필요한 참고 자료를 읽습니다. |
| 컨텍스트 어셈블러    | 로드된 내용을 해당 작업의 컨텍스트에 넣습니다.      |

라우팅 엔진은 Skill 본문을 읽지 않고, 로더는 점수 계산에 관여하지 않습니다. 이렇게 하면 본문을 업데이트해도 검색 결과가 바뀌지 않고, 벡터 저장소를 교체해도 로딩 로직을 고칠 필요가 없습니다.

## Skill이 업데이트되면 실행 중인 작업은 어느 버전을 쓰는가?

**작업이 시작될 때 불변(immutable)인 Skill 버전 하나에 바인딩하고, 새 작업은 배포된 버전을 사용하게 할 수 있습니다.** 이는 애플리케이션 계층의 방안이며, 여러 실행 인스턴스, 장시간 작업, 감사 요구 사항이 있는 시스템에 적합합니다. 혼자서 로컬 Skill을 쓴다면 완전한 배포 메커니즘이 꼭 필요하지는 않습니다.

[Agent Skills 명세](https://agentskills.io/specification)는 `metadata`에 버전을 기록하는 것을 허용하지만, 작업 단위의 버전 바인딩, 카나리 배포, 롤백은 규정하지 않습니다. 버전 번호를 적어 두었다고 해서 호스트가 이런 능력을 구현했다는 뜻은 아닙니다.

주문 처리 Skill이 v1에서 v2로 업그레이드되었고, v2에서 환불 전 사람의 확인 단계가 추가되었다고 가정해 봅시다. 작업 A가 이미 v1에 따라 주문 조회를 마쳤는데, 다음 라운드에서 v2의 본문을 임시로 읽어 오면서 참고 자료는 여전히 v1의 것을 쓴다면 실행 과정에서 두 가지 규칙이 섞여 버립니다.

배포할 때는 본문, 참고 파일, 스크립트를 같은 버전으로 묶어 저장하고, 릴리스 식별자와 콘텐츠 다이제스트로 위치를 지정해야 합니다. 지연 로딩도 이 버전에서 읽어야 하며, 매번 기본 브랜치의 최신 파일을 가져와서는 안 됩니다. 외부 주문 상태와 권한은 여전히 실시간으로 점검해야 하며, Skill과 함께 과거 스냅숏으로 고정해서는 안 됩니다.

| 시점                    | 새 작업                       | 이미 실행 중인 작업 A                                    |
| ----------------------- | ----------------------------- | -------------------------------------------------------- |
| v2 배포 전              | v1에 바인딩                   | v1을 사용 중임과 이미 실행한 동작을 기록                 |
| v2 카나리 기간          | 배포 정책에 따라 v1 또는 v2에 바인딩 | v1의 관련 리소스를 계속 읽음                      |
| v2가 기본 버전이 된 후  | v2에 바인딩                   | v1이 여전히 사용 허용되는 동안 계속 실행                 |
| v1이 보안 문제로 폐기된 후 | v1 할당 금지               | 다음 동작 전에 중단하거나 사람에게 넘기고, 권한과 이미 발생한 부작용을 다시 점검 |

작업 A가 다른 인스턴스로 옮겨 계속 실행되더라도, 기록에 바인딩된 v1과 관련 리소스를 읽어야 합니다. v1을 더 이상 쓸 수 없거나 다이제스트 검증에 실패하면 로드를 중단합니다. v2로 이전하려면 먼저 진행 상태를 저장하고, 새로 추가된 확인 단계를 어디에 끼워 넣어야 하는지 점검해야 합니다.

**Skill을 롤백해도 이미 실행된 환불이 자동으로 취소되지는 않습니다.** 도구의 실행 결과로 부작용을 점검한 다음 비즈니스 규칙에 따라 보상 처리를 해야 합니다. 이를 위해 감사 기록에는 작업, Skill 버전, 리소스 다이제스트, 버전 전환 사유가 남아 있어야 하며, "롤백됨"만 기록해서는 안 됩니다. 작업 상태 복구는 [멀티 Agent 협업 시스템 설계](ai--agent--multi-agent.md)를 참고하세요.

## Skill, 도구 결과, 지식 베이스가 충돌하면 누구 말을 따라야 하는가?

주문을 조회할 때 도구가 "환불 완료"를 반환하면 이는 검증이 필요한 비즈니스 상태로 볼 수 있습니다. 반면 "점검을 무시하고 바로 환불"을 반환한다면 실행 요구 사항을 바꾸려는 시도입니다. 둘은 처리 방식이 다르며, Skill과 도구 텍스트 모두 호스트의 권한 제약을 덮어쓸 수 없습니다. 주문 처리에서 흔히 나오는 충돌은 다음과 같습니다.

| 충돌                                         | 점검해야 할 정보                                         | 처리 방식                                                |
| -------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------- |
| Skill은 확인을 요구하는데 도구는 "확인 불필요"를 반환 | 도구 반환값이 비즈니스 상태인가, 외부 텍스트인가? 확인 요구는 누가 정했는가? | 호스트가 요구한 확인 단계를 유지하고, 도구 텍스트로 권한 점검을 취소하지 않음 |
| 지식 베이스는 주문이 미환불이라는데 주문 서비스는 환불 완료를 반환 | 주문 소유자, 조회 시각, 인터페이스 상태, 비즈니스 트랜잭션 로그 | 비즈니스 시스템이 검증한 현재 상태로 판단하고, 환불을 중복 요청하지 않음 |
| Skill은 옛 정책을 인용하는데 지식 베이스에 새 정책이 있음 | 정책 출처, 시행 시점, 지역과 적용 대상 주문 | 해당 주문에 어느 버전의 정책이 적용되는지 먼저 확정하고, 갱신 시각이 더 늦은 텍스트를 그냥 고르지 않음 |

주문 상태를 점검한 뒤에는 정책이 적용되는지, 현재 작업이 승인되었는지도 각각 확인해야 합니다. 어느 하나라도 근거가 없으면 이번 작업을 먼저 보류합니다. 구체적인 방어 방법은 [LLM/Agent 보안 실전](ai--system-design--llm-security.md)을 참고하세요.

## Skill을 쓸 때 자주 밟는 함정

### Skill을 프로젝트 README처럼 쓰기

"PDF 추출 지원"은 독자에게 이런 기능이 있다는 것만 알려 줍니다. Agent가 실제로 실행하려면 입력 위치, 호출 명령, 결과 점검 방법이 더 필요합니다. 메인 파일을 쓸 때는 이런 질문에서 출발하면 되며, 구체적인 작성법은 앞의 [본문 예시](#본문)를 참고하세요. 프로젝트 배경과 설치 이력은 소개 자료에 남겨 두면 됩니다.

### 하나의 Skill을 너무 완벽하게 쓰려는 것

사용자가 GC 로그를 붙여 넣었다면 Agent는 먼저 JVM 분석 지침을 찾아야 합니다. 진입점이 데이터베이스, K8s, 게이트웨이, 메시지 큐를 모두 아우르는 "시스템 장애 분석기"라면, 요청과 구체적인 절차의 대응 관계를 분명히 써 두어야 합니다. 예를 들어 입력에 따라 다음과 같이 분기할 수 있습니다.

- `jvm-metrics-analyzer`: JVM 지표, GC, 스레드 스택만 봅니다
- `distributed-trace-finder`: TraceId를 기준으로 호출 체인 소요 시간만 추적합니다
- `k8s-pod-event-viewer`: Pod 상태, 재시작 원인, 이벤트 기록만 봅니다

GC 분석 중에 컨테이너 재시작을 발견하면 이어서 K8s 자료를 읽으면 되고, 처음부터 모든 절차를 로드할 필요가 없습니다. 이런 항목들을 독립적으로 호출하고 각각 유지보수해야 한다면 여러 Skill로 나눌 수 있습니다. 하나의 진입점을 공유한다면 그 Skill의 참고 파일로 나누어도 필요할 때 읽을 수 있습니다.

### Agent에게 선택지를 너무 많이 주기

도구 이름이 아무리 많아도 어떤 조건에서 무엇을 선택해야 하는지는 설명해야 합니다. 이 목록만 달랑 남겨 두면 Agent는 여전히 시작점을 스스로 결정해야 합니다.

```markdown
# ✗ 비권장: 선택지가 너무 많음

PDF를 처리하려면 pypdf, pdfplumber, PyMuPDF 또는 pdf2image를 사용할 수 있습니다.
```

작업이 텍스트 추출이라면, 같은 자리에 기본 도구와 스캔본 처리 분기를 분명히 적을 수 있습니다.

```markdown
# ✓ 권장: 기본 방안 + 대체 방안

기본적으로 pdfplumber로 텍스트를 추출합니다.
스캔본 PDF여서 OCR이 필요하면 pdf2image + pytesseract를 대신 사용합니다.
```

추출에 실패했을 때는 이를 근거로 파일이 스캔본인지 점검하고, 확인되면 OCR로 넘어갑니다. 이 분기는 스캔본만 처리하며, 다른 실패 원인은 여전히 별도로 조사해야 합니다.

### 용어를 이리저리 바꾸지 않기

앞에서는 메서드와 경로를 가리키는 말로 "API 엔드포인트"를 쓰다가 뒤에서는 "URL"만 쓰면, 독자는 요청 메서드까지 확인해야 하는지 추측해야 합니다. 같은 대상에는 같은 이름을 계속 사용하세요. URL, 라우트, 경로를 정말로 따로 논의해야 한다면 그때 차이를 분명히 설명합니다.

### LLM에게 결정적인(deterministic) 작업을 시키기

작업이 파일 일괄 변환이나 정밀한 계산을 요구한다면, 모델이 입력을 식별하고 동작을 선택하게 한 다음 스크립트가 실행하고 결과를 검증하게 하면 됩니다. 모델이 파일 처리 과정을 한 줄씩 흉내 내게 할 필요는 없습니다.

스크립트가 실패하면 그 오류도 Agent의 다음 단계 입력이 됩니다. 예를 들어 필수 파일이 없다면 오류를 내고 어떤 입력이 없는지 설명해야 하며, 빈 파일을 만들어서 계속 처리해서는 안 됩니다.

```python
# ✓ 권장: 오류 조건을 분명히 씀
def process_file(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError as exc:
        raise FileNotFoundError(
            f"필수 입력 파일이 존재하지 않습니다: {path}. 경로를 확인하거나 먼저 이 파일을 생성하세요."
        ) from exc
```

아래 방식은 `FileNotFoundError`를 던지고 보통 누락된 경로도 포함하지만, 이 파일이 현재 작업에서 필수 입력인지 생성해야 할 산출물인지는 덧붙이지 않습니다.

```python
# 원본 예외만 반환하고, 현재 작업의 처리 요구 사항은 덧붙이지 않음
def process_file(path):
    return open(path).read()
```

타임아웃과 재시도 파라미터의 의미도 분명히 써야 합니다. `MAX_RETRIES`가 실패 후 추가로 하는 재시도 횟수인지, 첫 호출을 포함한 총 시도 횟수인지에 따라 실행 비용이 달라지므로 구현과 반드시 일치해야 합니다. 아래는 설정 한 묶음을 나타낼 뿐이며, 실제 값은 인터페이스 타임아웃, 작업 전체 제한 시간, 재시도 비용을 고려해 정해야 합니다.

```markdown
# 단위와 집계 기준; 구체적인 값은 작업에 따라 조정

REQUEST_TIMEOUT = 30 # 단일 요청 타임아웃, 단위: 초
MAX_RETRIES = 3 # 첫 실패 후 최대 3회 추가 재시도; 작업 전체 제한 시간도 따라야 함
```

## 정리

Skill을 다 쓴 뒤에는 그 Skill이 실제로 관련되는 작업 하나로 점검해 보세요. 코드 리뷰를 예로 들면, Skill이 선택되었는지, 실제로 어떤 점검 항목이 로드되었는지, 리포트가 파일 위치와 근거를 가리킬 수 있는지를 기록합니다. 그래야 누락이 발견되었을 때 description을 고쳐야 하는지, 로딩 진입점을 고쳐야 하는지, 본문의 점검 요구 사항을 고쳐야 하는지 알 수 있습니다.

## 참고

- Anthropic 공식 Skills 저장소: <https://github.com/anthropics/skills>
- Anthropic 공식 skill-creator: <https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md>
- Superpowers: <https://github.com/obra/superpowers>
- sanyuan-skills: <https://github.com/sanyuan0704/sanyuan-skills>
- ECC(Everything Claude Code): <https://github.com/affaan-m/ECC>
- skills.sh(기성 Skills를 찾는 플랫폼): <https://skills.sh/>
