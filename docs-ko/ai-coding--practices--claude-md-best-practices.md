---
title: "CLAUDE.md 모범 사례: 무엇을 쓰고, 무엇을 쓰지 말아야 하며, 프로젝트가 커지면 어떻게 나눌까"
description: CLAUDE.md에 어떤 프로젝트 규칙을 기록하면 좋은지, 그리고 .claude/rules, Auto Memory와 함께 이 규칙을 어떻게 관리하고 유지할지 설명합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: CLAUDE.md,Claude Code,AI 코딩,AI 프로젝트 규범,Agentic Coding,AI 지원 개발,CLAUDE.md 모범 사례,.claude/rules
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/claude-md-best-practices.md

안녕하세요, 샤오 G입니다. 며칠 전 [Claude Code 사용 팁](https://javaguide.cn/ai-coding/practices/claudecode-tips.html)을 공유하면서 `CLAUDE.md`를 간단히 소개했는데, 댓글에서 이 파일만 따로 한 편으로 써 달라는 G 독자분이 계셨습니다.

많은 분이 `CLAUDE.md`를 처음 보면 또 하나의 README로 생각합니다. README는 주로 사람에게 프로젝트를 소개하는 문서이고, `CLAUDE.md`는 Claude Code에게 작업 지침을 주는 파일입니다. 예를 들어 프로젝트를 어떻게 실행하는지, 어떤 파일은 수정하면 안 되는지, API 응답 형식은 무엇인지, 코드를 고친 뒤 어떤 검사를 돌려야 하는지 같은 내용입니다.

이런 내용을 새 세션을 열 때마다 다시 설명해도 되지만 빠뜨리기 쉽습니다. 오래 유효하면서 Claude가 코드만으로는 정확히 추론할 수 없는 규칙은 미리 `CLAUDE.md`에 적어 두는 편이 낫습니다.

이 글에서는 [Claude Code 공식 문서](https://code.claude.com/docs/en/best-practices)와 제 사용 경험을 바탕으로 `CLAUDE.md`에 무엇을 쓸지, 어떻게 나눌지, 이후 어떻게 유지할지 소개합니다.

> **버전 안내**: Claude Code는 업데이트가 매우 빠르고, 특히 `.claude/rules/`와 Auto Memory 부분은 버전에 따라 바뀌기 쉽습니다. 이 글은 2026-07-24 기준 공식 문서로 확인했습니다. 실제로 적용하기 전에 먼저 `claude --version`으로 버전을 확인하고, `/context`로 이번 세션에 실제로 로드된 지침을 확인하세요. `/memory`는 주로 규칙과 메모리의 설정 위치 및 파일을 보고 편집하는 데 씁니다.

## CLAUDE.md란?

`CLAUDE.md`는 Claude Code의 영속 지침 파일이며 사용자 수준, 프로젝트 수준 등 여러 위치에 둘 수 있습니다. Claude Code는 이 파일을 읽은 뒤 그 안의 명령어, 관례, 제약에 따라 현재 프로젝트를 처리합니다.

적어 둘 만한 내용은 다음과 같습니다.

- Claude가 잘못 짐작하기 쉬운 규칙
- 코드만 봐서는 알 수 없는 관례
- 팀이 반드시 지켜야 하는 규범
- 기술 스택 버전, 자주 쓰는 명령어, 아키텍처상의 선택, 프로젝트의 함정

어떤 내용을 남길지 판단할 때는 이렇게 물어보면 됩니다.

> 이 줄을 지우면 Claude가 더 쉽게 실수할까?

그렇다면 남기고, 아니라면 컨텍스트만 낭비하고 있을 가능성이 큽니다.

## CLAUDE.md와 다른 규칙 파일은 무엇이 다를까?

![CLAUDE.md와 다른 규칙 파일의 역할 분담](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-rule-files-relationship.png)

### CLAUDE.md vs AGENTS.md

| 구분         | CLAUDE.md                          | AGENTS.md                                                                    |
| ------------ | ---------------------------------- | ---------------------------------------------------------------------------- |
| **누가 읽나** | Claude Code 전용                   | 도구 간 공통 개방형 표준으로, OpenAI Codex, Cursor, Google Jules 등도 채택    |
| **위치**     | Claude Code의 프로젝트 규칙 파일   | 도구에 상관없이 쓰는 범용 Agent 지침 파일                                    |

![CLAUDE.md와 AGENTS.md](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-agents-md.png)

**AGENTS.md**는 여러 코딩 Agent를 대상으로 하고, **CLAUDE.md**는 Claude Code 전용 진입점입니다. 저장소에서 두 파일을 함께 쓴다면 같은 기본 지침을 재사용하도록 만들 수 있습니다.

`AGENTS.md`에도 팀 약속으로 "확인된 흔한 실수" 영역을 둘 수 있습니다. 다만 Agent는 파일이 있다고 해서 실수를 자동으로 기록하지 않으며, 규칙 하나를 적었다고 다음에 같은 실수를 하지 않는다고 보장할 수도 없습니다. 기록할지 여부, 누가 리뷰할지, 언제 삭제할지는 워크플로에서 명확히 정해야 합니다.

저장소가 이미 `AGENTS.md`로 다른 코딩 Agent에게 지침을 주고 있다면, `AGENTS.md`를 import하는 `CLAUDE.md`를 만들어 두 도구가 같은 기본 지침을 재사용하게 할 수 있어서 중복 관리가 필요 없습니다.

```markdown
@AGENTS.md

## Claude Code 전용 지침

- `src/billing/` 아래의 변경은 plan mode로 처리한다
```

제 글 [Harness Engineering 한 번에 이해하기](https://javaguide.cn/ai/agent/harness-engineering.html)에서도 예시를 하나 소개했습니다. OpenAI의 `AGENTS.md`는 약 100줄에 불과하며, 주로 `docs/` 디렉터리 아래의 더 구체적인 설계 문서, 아키텍처 다이어그램, 실행 계획, 품질 등급을 가리키는 용도로 쓰입니다. Agent는 먼저 진입 파일을 읽고, 관련 작업을 처리할 때 상세 자료를 로드하므로 처음부터 모든 내용을 컨텍스트에 넣지 않아도 됩니다.

### CLAUDE.md vs .claude/rules/

| 구분                 | CLAUDE.md                                                                                         | `.claude/rules/`                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **로드 방식**        | 루트/프로젝트 수준 파일은 보통 세션 시작 시 로드되고, 하위 디렉터리 파일은 해당 디렉터리를 읽을 때 필요에 따라 로드됨 | `paths`가 없는 규칙은 시작 시 로드되고, `paths`가 있는 규칙은 Claude가 일치하는 파일을 읽을 때 로드됨 |
| **적용 상황**        | 전역 공통 규칙                                                                                    | 특정 파일/디렉터리에만 해당하는 규칙                                                          |
| **컨텍스트 소모**    | 루트/프로젝트 수준 규칙은 계속 컨텍스트를 소모함                                                  | path-scoped rules만 필요할 때 소모하고, 전역 rules는 여전히 계속 컨텍스트를 소모함            |

백엔드 API 규범, 테스트 설정처럼 특정 디렉터리에서만 효력이 있는 규칙은 `.claude/rules/`에 두면 되고, 루트 `CLAUDE.md`에 계속 쓸 필요가 없습니다.

두 가지에 주의하세요.

1. `.claude/rules/`는 Claude Code를 설치하면 기본으로 반드시 생기는 디렉터리가 아니므로, 필요하면 직접 만들면 됩니다.
2. `paths` frontmatter가 있는 경로 규칙은 일치 결과에 따라 로드되지만, `paths`가 없는 규칙은 여전히 전역 규칙으로 컨텍스트에 들어갑니다. 따라서 `.claude/rules/` 디렉터리를 만든다고 해서 컨텍스트 점유가 줄어드는 것은 아닙니다.

### CLAUDE.md vs SPEC.md

| 구분         | CLAUDE.md                                         | SPEC.md                                              |
| ------------ | ------------------------------------------------- | ---------------------------------------------------- |
| **용도**     | 프로젝트 규칙(어떻게 일하는가)                    | 요구사항 명세(무엇을 만드는가)                       |
| **내용**     | 코딩 규범, 자주 쓰는 명령어, 함정 기록, 팀 관례   | 요구사항 범위, 기능 정의, 인수 기준. AI를 위한 PRD와 비슷함 |
| **누가 쓰나** | AI 코딩 어시스턴트(일상적인 코딩)                 | Spec Coding 프로세스(요구사항 기반 개발)             |

`SPEC.md`는 일부 팀이 **Spec Coding**에서 쓰는 파일명이며, `Specify → Design → Implement → Test`도 이 글에서 채택한 조직 방식 중 하나일 뿐입니다. 도구에 따라 requirements, design, tasks, plan 등의 파일과 단계를 쓸 수 있고, 통일된 필수 4단계 표준은 없습니다.

![Spec Coding 명세 기반 프로그래밍 파이프라인](https://oss.javaguide.cn/github/javaguide/ai/coding/spec-coding-pipeline-flow.png)

위 그림의 `requirements.md`는 이 워크플로의 `Specify` 단계에서 생성되는 요구사항 파일입니다. 다른 팀은 같은 성격의 작업 명세를 `SPEC.md` 하나에 모아 쓰기도 하는데, 둘은 범용적으로 고정된 별칭 관계가 아닙니다.

[Spec Coding 명세 기반 프로그래밍 실전: Vibe Coding에서 AI 코드 규범까지](https://javaguide.cn/ai-coding/practices/spec-coding.html)에서 자세히 소개했습니다.

이렇게 구분할 수 있습니다. **CLAUDE.md는 장기적인 행동 규범을, Spec은 이번 작업의 제약을 다룹니다.**

### 실제로는 어떻게 고를까?

- **Claude Code만 사용**: 프로젝트의 장기 관례를 루트 `CLAUDE.md`에 씁니다.
- **여러 도구를 함께 사용**: 공통 관례를 `AGENTS.md`에 쓰고 `CLAUDE.md`에서 import합니다.
- **특정 디렉터리만 관리**: `.claude/rules/` 아래에 규칙을 쓰고 `paths`로 적용 범위를 지정합니다.
- **이번 요구사항만 관리**: 무엇을 해야 하고 어떻게 되면 완료인지를 `SPEC.md`에 씁니다.

## CLAUDE.md에는 정확히 무엇을 써야 할까?

먼저 제가 자주 보는 작성 방식을 살펴보겠습니다. 많은 분이 `/init`을 실행한 뒤 Claude가 생성한 `CLAUDE.md`를 보고 "없는 것보다는 낫겠지" 하는 생각에 거의 수정하지 않고 그대로 커밋합니다.

```markdown
# 프로젝트 설명

이것은 Java 17과 Maven을 사용하는 Spring Boot 프로젝트입니다.

# 코드 스타일

- 깔끔한 코드를 작성한다
- 모범 사례를 따른다
- 코드 가독성을 보장한다

# 워크플로

- 커밋 전에 테스트를 실행한다
- 좋은 코드 구성을 유지한다
```

이 요구사항들 자체는 틀리지 않았지만 Claude의 행동을 바꾸기는 어렵습니다. "깔끔한 코드를 작성한다"를 예로 들면, 이 문장을 지워도 Claude는 여전히 읽기 좋은 코드를 생성하려 합니다. 이 문장은 파일에 남아 컨텍스트만 계속 차지할 뿐입니다.

`CLAUDE.md`는 시스템 지침, 대화 기록, 읽은 파일과 함께 컨텍스트를 차지합니다. Anthropic은 공식 문서에서 **컨텍스트 윈도우가 채워질수록 Claude의 전반적인 성능이 떨어진다**고 밝혔습니다.

![컨텍스트가 왜 실패하는가](https://oss.javaguide.cn/github/javaguide/ai/context-engineering/why-does-the-following-content-fail.png)

파일이 길수록 이후의 대화와 코드를 위한 공간이 줄어들고, 정말 중요한 규칙도 다른 내용에 묻히기 쉽습니다.

Anthropic은 `CLAUDE.md`를 200줄 이내로 간결하게 유지하고, Claude가 코드에서 쉽게 추론할 수 없는 정보만 남기라고 권장합니다. 내용이 계속 불어나면 `paths`가 있는 `.claude/rules/`로 나누거나, 매 세션에 필요하지 않은 참고 내용은 Skills에 넣을 수 있습니다.

![CLAUDE.md에 대한 Claude Code 공식 문서의 권장 사항](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claudemd-claude-docs.png)

`CLAUDE.md`를 점검할 때는 줄마다 "이 줄을 지우면 Claude가 같은 유형의 실수를 더 쉽게 할까?"라고 물어보세요. 뚜렷한 영향이 있는 규칙은 남기고, 행동 차이가 보이지 않는 내용은 먼저 삭제한 뒤 나중에 실제 문제가 생기면 다시 추가하면 됩니다.

### 써야 할 내용

`CLAUDE.md`에 쓸 만한 내용은 크게 다섯 가지입니다.

#### 1. 기술 스택과 버전 정보

프레임워크 버전 차이는 생성 결과에 직접 영향을 주는 경우가 많습니다. 예를 들어 Spring Boot 2와 3은 일부 설정 방식이 다르며, 버전이 명시되지 않으면 Claude가 현재 프로젝트와 맞지 않는 방식을 생성할 수 있습니다. MyBatis-Plus 같은 의존성은 `pom.xml`에서 읽을 수 있지만, JPA를 쓰지 않고 이것을 선택한 이유는 따로 설명해야 합니다.

#### 2. 자주 쓰는 명령어

`CLAUDE.md`에 프로젝트의 빌드, 테스트, lint, 실행 명령어를 직접 적어 두세요. 코드 블록이나 인라인 코드로 원래 파라미터를 그대로 보존하면, Claude가 실행할 때 자연어를 다시 명령어로 바꿀 필요가 없습니다.

```markdown
# Commands

- 빌드: `mvn clean package -DskipTests`
- 테스트: `mvn test -pl module-name`
- 실행: `mvn spring-boot:run -pl bootstrap`
- 코드 검사: `mvn checkstyle:check`
```

#### 3. 아키텍처 결정과 그 이유

규칙 뒤에 있는 이유는 Claude가 인접한 상황을 어떻게 처리할지에 영향을 줍니다. 예전에 제 프로젝트에는 "SQL을 직접 쓰지 말고 QueryWrapper를 사용한다"고만 적었는데도 Claude는 일부 쿼리에서 여전히 SQL을 썼습니다. 이후 "SQL 감사 시스템이 Wrapper의 파싱에 의존해 작업 로그를 기록한다"는 이유를 덧붙였더니 이 제약의 적용 범위가 분명해졌고, 다른 쿼리에도 Wrapper를 써야 한다는 점이 전달됐습니다.

#### 4. 팀 관례와 프로젝트 고유의 함정

커밋 메시지 형식(예: `feat(scope): message`), 브랜치 명명 규칙, 환경 변수 의존성은 코드를 읽는 것만으로는 확정하기 어렵습니다. 새 팀원이 프로젝트를 넘겨받을 때 물어봐야 하는 이런 정보도 `CLAUDE.md`에 적기에 적합합니다.

#### 5. 세션을 넘어 보존해야 하는 작업 정보

작업 설명, 인수 기준, 우선순위, 의존 관계, 막힌 문제를 세션을 넘어 보존해야 한다면 별도의 작업 파일을 만들고 `CLAUDE.md`나 `AGENTS.md`에서 그 파일을 가리키게 할 수 있습니다. 이렇게 하면 현재 작업의 진행 상황을 보존하면서도 자주 바뀌는 내용이 장기 규칙과 섞이지 않습니다.

### 쓰지 말아야 할 내용

#### 1. 코드 스타일 규칙

들여쓰기를 공백 몇 칸으로 할지, import를 어떻게 정렬할지, 끝에 세미콜론을 붙일지 같은 일은 포매터에 맡기세요.

프로젝트에 Checkstyle이나 Prettier가 설정되어 있지 않다면 먼저 도구를 설정하세요. 코드 포매팅이라는 일을 자연어로 시키면 안 됩니다.

#### 2. 언어나 프레임워크의 기본 동작

예를 들면 다음과 같습니다.

- "Vue는 `ref` / `reactive`로 반응형 상태를 관리한다."
- "JPA 엔티티 클래스는 데이터베이스 테이블에 대응한다."
- "SQL은 `WHERE`로 조건을 필터링한다."

이런 내용은 순전히 군더더기여서, 적어 두면 AI의 이해 부담만 늘어납니다.

#### 3. 방대한 참고 문서

외부 API 문서, SDK 파라미터 표 같은 내용은 통째로 넣지 마세요. 링크만 두면 충분하고, Claude가 정말 필요할 때 읽으면 됩니다.

### 좋은 CLAUDE.md 예시

#### 사용자 수준 예시: 먼저 공통적인 나쁜 습관부터 잡기

[andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills)는 제3자가 정리한 Claude Code 규칙/Skills 프로젝트로, Andrej Karpathy가 LLM의 코딩 문제에 대해 공개적으로 관찰한 내용에서 영감을 받았습니다. 이 안의 규칙은 특정 저장소에 의존하지 않으므로 사용자 수준에 두고 코딩 과정에서 흔히 벌어지는 탈선을 제한하는 용도로 쓰기에 더 알맞습니다.

아래 그림은 이 저장소의 `CLAUDE.md` 예시입니다.

![andrej-karpathy-claudemd](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/andrej-karpathy-claudemd.png)

이 파일은 빈도가 높은 몇 가지 문제만 다룹니다. 코딩 전에 가정을 점검하고, 과도한 추상화를 피하고, 수정을 작업 범위 안으로 제한하고, 완료 후 테스트를 실행해 인수 기준과 대조하는 것입니다. 규칙 수는 많지 않고, 각 규칙은 관찰 가능한 행동 하나에 대응합니다.

GitHub에서 원문을 직접 읽어 보시길 권하며, 여기서는 통째로 인용하지 않겠습니다.

#### 프로젝트 수준 예시: 저장소의 규칙을 치트 시트로 쓰기

제 [interview-guide](https://javaguide.cn/zhuanlan/interview-guide.html)는 프로젝트 수준 `CLAUDE.md`를 사용합니다. 루트 파일에는 기술 스택, 자주 쓰는 명령어, 계층 경계, 예외 처리, 트랜잭션 규칙, 금지 목록만 남기고 상세 규범은 `.claude/rules/`에 맡깁니다.

이 간소화된 버전을 읽을 때는 먼저 세 곳을 보세요. `Must Follow`는 각 계층의 코드를 어떻게 써야 하는지 규정하고, `Never Do`는 프로젝트에서 명시적으로 금지하는 작성 방식을 나열하며, `More Rules`는 더 자세한 규범을 가리킵니다.

```markdown
# AI Interview Platform Rules

Spring Boot 4.0 + Java 21 + Spring AI 2.0 + React 면접 플랫폼.

## Tech Stack

- Backend: Spring Boot 4.0 / Java 21 / Gradle / Spring AI 2.0
- Database: PostgreSQL + pgvector (1024차원 COSINE)
- Cache & MQ: Redis / Redisson / Redis Stream
- Frontend: React 18 + TypeScript + Vite + TailwindCSS 4 (`frontend/`)
- Mapping & Docs: MapStruct / OpenAPI / iText 8 / Apache Tika

## Commands

- 빌드: `./gradlew build`
- 테스트: `./gradlew test`
- 백엔드 실행: `./gradlew bootRun`
- 프론트엔드 실행: `cd frontend && npm run dev`
- 프론트엔드 검사: `cd frontend && npm run lint`

## Architecture

- 단일 모듈 Gradle 프로젝트이며 기능별로 패키지를 나눈다.
- 백엔드는 `Controller -> Service -> Repository` 계층을 따른다.
- 인프라 기능은 `common/`에 두며, Rate Limiting, AI 호출, 비동기 작업, 설정, 예외, 통합 응답을 포함한다.
- 프론트엔드 코드는 `frontend/`에 둔다.
- 상세한 프로젝트 구조는 `docs/architecture.md`를 참고한다.

## Must Follow

- Controller는 파라미터 검증과 응답 래핑만 하고 비즈니스 로직을 쓰지 않는다.
- Service가 비즈니스 오케스트레이션을 담당하며 `@Transactional`은 Service 계층에만 둔다.
- Repository는 데이터 접근만 담당하고 비즈니스 로직을 쓰지 않는다.
- 외부 응답은 통일해서 `Result<T>`를 사용한다.
- 비즈니스 예외는 반드시 `BusinessException(ErrorCode.XXX, "설명 메시지")`를 사용한다.
- Entity 매핑에는 MapStruct를 사용하며, 중복되는 변환 로직을 직접 작성하는 것을 금지한다.
- LLM, S3, 외부 HTTP 호출은 데이터베이스 트랜잭션 안에 두어서는 안 된다.
- `ChatClient`는 항상 `LlmProviderRegistry`를 통해 가져온다.
- 구조화된 출력은 항상 `StructuredOutputInvoker`로 재시도를 감싸서 사용한다.
- Redis Stream 생산/소비는 `AbstractStreamProducer` / `AbstractStreamConsumer` 템플릿을 사용한다.
- Rate Limiting은 `@RateLimit`을 사용하고, 흩어진 Redis Rate Limiting 로직을 직접 작성하지 않는다.
- 데이터베이스 벡터 검색은 PostgreSQL + pgvector를 사용하며, 차원은 1024, 거리 유형은 COSINE이다.

## Never Do

- `throw new RuntimeException(...)`을 하지 않는다. 반드시 `BusinessException`을 사용한다.
- Entity를 프론트엔드에 직접 반환하지 않는다.
- `@Value`를 Service 곳곳에 흩뿌리지 않고, 설정은 `@ConfigurationProperties`로 모은다.
- 정규화된 클래스명(FQCN)을 인라인으로 쓰지 않고 import를 사용한다.
- 트랜잭션 안에서 LLM, S3, 외부 HTTP를 호출하지 않는다.
- 같은 클래스 내부에서 `@Transactional` 메서드를 호출하지 않는다.
- `catch (Exception e) {}`로 조용히 무시하지 않는다.
- 반복문에서 DB를 호출하지 않고 배치 작업을 우선한다.
- 시크릿 키를 하드코딩하지 않는다.
- `Executors.newXxxThreadPool()`을 사용하지 않고, 명시적인 `ThreadPoolExecutor`를 사용한다.

## More Rules

- 에러 코드 규범: `.claude/rules/error-handling.md`
- Rate Limiting 규범: `.claude/rules/rate-limit.md`
- Redis Stream 규범: `.claude/rules/redis-stream.md`
- AI 서비스 호출 규범: `.claude/rules/ai-service.md`
- 데이터베이스 규범: `.claude/rules/database.md`
- 프론트엔드 규범: `.claude/rules/frontend.md`
```

## 어떻게 써야 Claude가 정말 따를까?

규칙에는 명확한 행동이 대응되어야 하고, 실행 결과를 확인할 수 있어야 합니다.

### 규칙은 구체적이고 검증 가능하게

"코드 가독성에 주의한다"는 확인할 수 있는 기준을 주지 않습니다. "함수 이름은 동사로 시작하고, 함수 하나는 40줄을 넘지 않는다"로 바꿔야 Claude가 구체적으로 무엇을 해야 하는지 알 수 있고, 코드 리뷰에서도 바로 대조할 수 있습니다.

### 금지에는 대안을 함께

금지 규칙은 대안도 함께 주는 것이 좋습니다. X를 하지 말고, 이런 상황에서는 Y를 사용하라는 식입니다.

제 프로젝트에서 있었던 예를 하나 들겠습니다. 이전에 Claude는 `@Autowired` 필드 주입을 자주 썼지만 팀 규범은 생성자 주입이었습니다.

처음에는 "`@Autowired` 필드 주입을 사용하지 않는다"라고만 썼는데 효과가 신통치 않았습니다. 확실히 필드 주입은 쓰지 않았지만, 어떤 때는 생성자를 직접 작성하고 어떤 때는 다른 주입 방식으로 우회했습니다. 그래서 규칙을 이렇게 보완했습니다.

```markdown
# 의존성 주입

- @Autowired 필드 주입을 사용하지 않는다
- 생성자 주입을 사용하고, Lombok의 @RequiredArgsConstructor와 함께 쓴다
- 참고 예시: UserController.java의 작성 방식
```

보완한 규칙은 권장 작성 방식과 프로젝트 내 참고 파일을 함께 제시하므로, Claude가 같은 유형의 코드를 처리할 때 곧바로 따라 할 수 있는 견본이 생겼습니다.

### 강조 표시는 쓰되 남용하지 않기

소수의 핵심 규칙 앞에는 `IMPORTANT:`나 `YOU MUST:`를 붙일 수 있습니다. 모든 줄에 표시가 있으면 강조가 구분력을 잃습니다.

### 제목은 일반적인 이름으로

Commands, Structure, Conventions, Testing 같은 흔한 제목은 이미 내용을 정확히 설명해 줍니다. Claude는 이런 제목을 보고 명령어, 디렉터리 구조, 테스트 요구사항을 더 쉽게 찾으며, 프로젝트 구성원도 읽을 때 새로운 명명 체계를 다시 이해하지 않아도 됩니다.

### Hooks

`CLAUDE.md`는 지침만 줄 수 있을 뿐 도구 호출을 강제로 막을 수는 없습니다. 민감한 파일 수정, 위험한 명령 실행 같은 작업은 Hook으로 검사하게 할 수 있습니다. 예를 들어 `PreToolUse`는 도구를 실행하기 전에 호출 정보를 받아, 권한과 위험도에 따라 통과시킬지 결정합니다.

Claude Code 공식 문서가 제시한 실행 과정은 다음과 같습니다.

![Claude Code PreToolUse Hook](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-runs-rm-rf-tmp-build-what-happens.svg)

기계적으로 검사할 수 있는 요구사항은 Linter, Hook, CI에 우선 맡기세요. 예를 들어 Claude가 `.env`를 수정하지 못하게 하려면 `PreToolUse` Hook이 대상 경로를 검사해 작업을 거부하게 할 수 있습니다. `CLAUDE.md`에서 알려 주기만 하면 여전히 놓칠 수 있습니다.

Hook으로 하기에 적합한 일은 다음과 같습니다.

- 편집 후 자동 포매팅.
- 세션 종료 전 테스트 실행.
- `migrations/`나 `.github/workflows/` 수정 금지.
- `curl | bash`, `rm -rf`, 외부 엔드포인트로 민감한 내용을 전송하는 동작 차단.
- Sub-Agent 시작 시 추가 컨텍스트 주입.

한 번만 놓쳐도 뚜렷한 위험이 생기는 요구사항은 Hook으로 강제 검사하는 것이 좋습니다. Claude가 프로젝트를 이해하도록 돕는 용도의 관례라면 계속 `CLAUDE.md`에 쓰세요.

## CLAUDE.md는 어디에 둘까?

Claude Code는 여러 위치에 `CLAUDE.md`를 둘 수 있으며, 각 위치의 영향 범위는 다음과 같습니다.

![CLAUDE.md 계층과 우선순위](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-file-hierarchy.png)

| 위치            | 경로                                                                                                                                                  | 용도                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **조직 수준**   | macOS: `/Library/Application Support/ClaudeCode/CLAUDE.md`, Linux/WSL: `/etc/claude-code/CLAUDE.md`, Windows: `C:\Program Files\ClaudeCode\CLAUDE.md` | IT/DevOps가 일괄 배포하는 코딩 규범, 컴플라이언스 요구사항, 데이터 처리 지침이며 개인 설정으로 제외할 수 없습니다. |
| **사용자 수준** | `~/.claude/CLAUDE.md`                                                                                                                                 | 개인 선호 사항으로, 모든 프로젝트에 적용됩니다                                        |
| **프로젝트 수준** | `./CLAUDE.md` 또는 `./.claude/CLAUDE.md`                                                                                                            | 팀이 공유하는 규범으로, Git에 커밋합니다                                              |
| **로컬 수준**   | `./CLAUDE.local.md`                                                                                                                                   | 개인의 프로젝트별 설정으로, `.gitignore`에 추가합니다                                 |
| **하위 디렉터리** | `./subdir/CLAUDE.md`                                                                                                                                | Claude가 해당 디렉터리의 파일에 접근할 때 필요에 따라 로드되며, 세션 시작 시에는 주입되지 않습니다 |

여러 계층의 `CLAUDE.md`는 함께 로드되며, 뒤에 오는 파일이 앞의 내용을 통째로 덮어쓰지는 않습니다. 현재 프로젝트에 가깝고 적용 범위가 구체적인 규칙일수록 현재 작업에 더 잘 들어맞습니다.

예를 들어 사용자 수준 규칙은 공백 들여쓰기로 통일하라고 하는데 프로젝트 수준 규칙은 Tab을 쓰라고 한다면, Claude는 그 프로젝트에서 프로젝트 규칙을 따를 가능성이 더 큽니다. 다만 충돌하는 지침은 불확실성을 높이므로, 발견하면 바로 정리해야 합니다.

제 방식은 비교적 단순합니다. 프로젝트 수준 `CLAUDE.md`는 Git에 커밋하여 팀 모두가 지켜야 하는 규칙을 넣고, 나에게만 해당하는 선호 사항, 예컨대 현재 프로젝트에서 커밋 메시지를 중국어로 쓰고 싶다는 것은 `CLAUDE.local.md`에 넣고 `.gitignore`에 추가합니다. 개인 습관을 팀 파일에 섞지 마세요.

## 프로젝트가 커지면 CLAUDE.md는 어떻게 관리할까?

중소 규모 프로젝트는 보통 `CLAUDE.md` 하나면 충분합니다. 모듈이 늘어나는데도 모든 규칙을 계속 루트 파일에 몰아넣으면, 세션마다 현재 작업과 무관한 내용이 잔뜩 로드됩니다.

![CLAUDE.md 구성 방식의 진화](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-scaling-evolution.png)

### 프로젝트가 크지 않을 때: 파일 하나만 유지

기술 스택, 자주 쓰는 명령어, 아키텍처 경계 같은 전역 정보는 루트 파일에 둡니다. 대부분의 중소 프로젝트는 이 단계로 충분하며, 제 `CLAUDE.md`도 보통 50줄을 넘지 않습니다.

### 내용이 많아질 때: 메인 파일이 라우팅을 담당

루트 `CLAUDE.md`에는 프로젝트 개요와 자주 쓰는 명령어만 남기고, 아키텍처 규범, API 관례, 테스트 요구사항은 별도 파일에 두어 `@path/to/file`로 참조합니다.

```markdown
## Project

Spring Boot 3.2 + MyBatis-Plus + MySQL 8.0 기반의 주문 관리 서비스.

## Commands

- 빌드: `mvn clean package`
- 테스트: `mvn test`

## Rules

- API 관례: @docs/api-conventions.md
- 데이터베이스 규범: @docs/database-rules.md
```

### 규칙이 일부 코드에만 적용될 때: 경로별로 로드

`.claude/rules/`에서 frontmatter로 파일 경로를 매칭합니다.

```markdown
---
paths:
  - "src/main/java/**/controller/**/*.java"
---

# Controller 규범

- 반환값은 항상 Result<T>로 감싼다
- 모든 API에 Swagger 어노테이션을 반드시 추가한다
```

이번에 Service만 수정하고 Claude가 일치하는 Controller 파일을 읽지 않았다면 위 규칙은 로드되지 않습니다. 경로별로 나누면 헷갈리기 쉬운 부분이 세 가지 있습니다.

1. **새 파일**: Claude가 Controller를 직접 생성할 때는 일치하는 파일을 아직 읽지 않았을 수 있어 경로 규칙도 아직 로드되지 않은 상태입니다. Claude는 도구를 호출할 때마다 경로 규칙을 확인하지 않습니다. "새 Controller에는 반드시 특정 파일 헤더를 붙인다" 같은 요구사항은 `paths`가 없는 전역 규칙이나 루트 `CLAUDE.md`에 쓰거나, Hook으로 검사하게 할 수 있습니다.
2. **컨텍스트 압축**: `/compact`를 실행하면 루트 `CLAUDE.md`는 다시 주입됩니다. 하위 디렉터리 `CLAUDE.md`와 경로 규칙은 Claude가 일치하는 파일을 다시 읽어야 로드됩니다.
3. **로드 상태 확인**: 파일을 계속 수정하기 전에 `/context`로 현재 세션에 실제로 어떤 `CLAUDE.md`, `CLAUDE.local.md`, 규칙 파일이 로드되었는지 확인하세요. `/memory`는 규칙과 메모리의 설정 위치 및 파일을 보고 편집하는 데 씁니다. 상세한 로드 과정을 기록하려면 `InstructionsLoaded` Hook을 설정할 수 있습니다.

저는 현재 메인 파일 + 경로별 매칭 규칙 파일이라는 계층을 사용하고 있습니다. 더 고급 방식(예: Skills와 MCP를 도입한 동적 기능 로딩)은 아직 탐색 중입니다.

> **엔지니어링 팁**: `@path/to/file`은 파일 전체를 컨텍스트에 삽입합니다. 수백 줄짜리 파일을 참조하면 모든 세션이 시작부터 지침 공간을 많이 차지합니다. 공식 문서는 현재 재귀 import를 최대 4단계로 제한합니다. 큰 파일은 "아키텍처 세부 사항은 `docs/architecture.md` 참고"처럼 바꿔 써서 Claude가 필요할 때 읽도록 할 수 있습니다.

## 어떻게 유지할까?

프로젝트 구조, 명령어, 워크플로가 바뀌면 `CLAUDE.md`를 한 번 훑어보고 영향받는 규칙을 함께 고치세요.

![CLAUDE.md 유지 보수 의사결정 흐름](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-maintenance-flow.png)

### 추가: 무엇을 써 넣을 만할까?

같은 유형의 실수가 반복되면, 먼저 그것이 팀이 앞으로도 겪을 문제인지 봅니다. 다음에 어떻게 해야 하는지 한마디로 설명할 수 있다면 그 장기 관례를 `CLAUDE.md`에 씁니다. 기계적으로 검증할 수 있는 요구사항은 테스트, Linter, Hook, CI에 맡기세요.

예를 들어 "모든 API는 `Result<T>`를 반환한다"는 팀 관례이므로 `CLAUDE.md`와 함께 저장소에 커밋해야 합니다. "이 프로젝트의 Redis Stream 테스트는 로컬에서 먼저 Redis를 띄워야 한다" 같은 디버깅 중 발견한 사항은 Auto Memory에 맡깁니다. 평소 Claude를 쓸 때의 개인 선호와 작업 습관도 여기에 둘 수 있습니다.

Auto Memory는 Claude Code v2.1.59+에 내장된 자동 메모리 기능으로 기본적으로 켜져 있으며, 프로젝트마다 독립된 메모리 디렉터리가 있습니다. `/memory`에서 확인, 편집하거나 끌 수 있습니다. 팀이 공유하는 규칙은 여전히 저장소에 두어야 합니다.

### 삭제: 어떤 규칙을 뺄 수 있을까?

프로젝트 제약이 이미 효력을 잃었거나 코드에서 그 정보를 바로 읽을 수 있다면 지워도 됩니다. 규칙 하나를 뺐는데도 Claude의 행동이 바뀌지 않았다면 그 규칙도 지워도 됩니다.

### 수정: Claude가 규칙 하나를 놓쳤다면?

Claude가 "죄송합니다, 방금 XX 규칙을 무시했습니다"라고 하면, 먼저 `/context`로 파일이 로드되었는지 확인한 다음 규칙에 무엇을 해야 하는지가 분명하게 적혀 있는지 봅니다. "주의한다", "가능하면" 같은 표현이 보이면 동작과 점검 기준을 구체적으로 고쳐 쓰세요.

여러 세션을 바꿔도 같은 규칙을 계속 놓친다면, 파일이 너무 길지는 않은지, 규칙을 엉뚱한 디렉터리에 두지는 않았는지, 다른 계층의 요구사항과 충돌하지는 않는지 살펴보세요.

### 점검: 규칙이 아직 쓸모 있는지 어떻게 알까?

주기적으로 확신이 안 서는 규칙 몇 개를 골라 Claude에게 "이 규칙을 삭제하면 어떤 행동이 바뀌나요?"라고 물어보세요. Claude가 자기 행동을 예측한 답은 1차 선별용으로만 적합합니다. 검증하고 싶다면 병렬 세션 두 개를 열어 하나는 이 규칙을 유지하고 하나는 삭제한 뒤, 같은 프롬프트를 주고 결과를 비교하면 됩니다.

## 흔한 함정

- **규칙이 늘기만 하고 줄지 않는다.** 우발적인 실수 한 번에 규칙 하나씩 추가하면 이후 모든 세션이 그것을 로드해야 합니다.
- **`@`로 사용 빈도가 낮은 대용량 문서를 import한다.** 일부 작업에서만 쓰는 자료는 경로만 남겨 두면 충분합니다.
- **새 파일 관련 요구사항을 전부 경로 규칙에 쓴다.** 파일을 직접 생성할 때는 이 규칙이 아직 로드되지 않았을 수 있습니다.
- **여러 계층의 규칙이 서로 충돌한다.** Claude가 알려 주지 않을 수도 있고, 세션마다 선택이 다를 수도 있습니다. 프로젝트 규칙을 고친 뒤에는 사용자 수준과 하위 디렉터리의 관례도 함께 대조해 보세요.

## 정리

`CLAUDE.md`를 쓸 때 프로젝트의 모든 규칙을 욱여넣으려 할 필요는 없습니다. 그렇게 하면 전혀 의미가 없습니다.

제가 평소 자주 쓰는 판단 기준은 이것입니다. 이 정보를 Claude가 코드만 보고 정확히 짐작할 수 있는가? 알 수 없고, 잘못 짐작하면 작업이 엇나가기 쉬운 정보라면 써야 합니다.

기술 스택 버전, 실행과 테스트 명령어, 아키텍처 경계, 프로젝트에 있는 눈에 잘 띄지 않는 제약은 대체로 남겨 둘 만합니다. 들여쓰기나 import 정렬 같은 것은 포매터에 맡기는 편이 더 편합니다.

프로젝트가 아직 작을 때는 복잡한 규칙 체계를 서둘러 만들 필요도 없습니다. 먼저 루트에 짧은 `CLAUDE.md` 하나를 두고, 그것으로 충분하면 그대로 쓰세요. 내용이 정말 많아지면 그때 국소적인 규칙을 `.claude/rules/`나 별도 문서로 나누면 됩니다. 나눈 뒤에는 `/context`로 한 번 확인하세요. 파일을 제대로 놓았으니 Claude도 틀림없이 읽었으리라 생각하면 안 됩니다.

`CLAUDE.md`도 한 번 쓰고 봉인해 두는 설명서가 아닙니다. Claude가 같은 실수를 반복하면 규칙을 하나 보태고, 프로젝트가 바뀌면 낡은 규칙을 지우고, 테스트, Linter, Hook, CI로 막을 수 있는 것은 도구에 맡기세요. 파일은 짧고 규칙은 정확한 쪽이 모든 것을 갖춘 쪽보다 더 쓸모 있는 경우가 많습니다.
