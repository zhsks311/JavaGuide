---
title: "AI 코딩 Skills 선택 가이드: 요구 사항 명확화, TDD, 코드 리뷰, UI 디자인"
description: 작업 시나리오별로 AI 코딩 Skills 선택 가이드를 정리했습니다. 요구 사항 명확화, TDD, 코드 리뷰, UI 디자인, React 성능 최적화, PostgreSQL, Claude API, Skill 개발을 다루며, 어떤 도구를 필요할 때 설치하면 좋은지 설명합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: AI 코딩,Skills,Superpowers,mattpocock,grilling,Claude Code,Cursor,코드 리뷰,TDD,UI 디자인,React,Next.js,PostgreSQL,Claude API,Skill 개발
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/programmer-essential-skills.md

안녕하세요, 샤오 G입니다. 최근 한 분이 이렇게 물어보셨습니다. "평소에 자주 쓰시는 Skills가 뭔가요? 다른 분들께도 한번 공유해 주실 수 있나요?"

물론 가능합니다! Skill이 막 나왔을 때부터 저는 쓰기 시작했고, 나중에는 회사 내부용으로도 꽤 많은 Skill을 커스터마이징했는데 동료와 지인들이 써 보고 모두 좋다고 했습니다.

이치대로라면 목록을 만드는 것쯤은 간단해야 합니다. 그런데 막상 정리를 시작해 보니 목록에 올릴 만한 Skill은 사실 많지 않았습니다. 또 Skill을 정리하는 과정에서 AI 시대의 기술 발전이 너무 빠르다는 것을 다시 한번 실감했습니다! 따라가기가 버거울 정도입니다!

Skill이 막 나왔을 때는 모델 성능이 지금처럼 강하지 않았습니다. 프로젝트를 제대로 읽지 않은 채 작업부터 시작하거나, 코드를 다 쓰고도 테스트를 보충하지 않거나, 대화가 길어지면 앞의 요구 사항을 잊어버리는 일이 흔했습니다.

그래서 우리는 개발 단계를 하나하나 Skill에 집어넣었습니다. 먼저 요구 사항을 명확히 하고, 계획을 나누고, 테스트를 먼저 쓰고, 수정한 뒤에는 리뷰까지 하게 했습니다. 규칙이 세세할수록 마음이 놓였습니다.

그런데 모델이 너무 빨리 강해졌습니다.

지금은 같은 작업을 Codex나 Claude Code에 맡기면 대부분 스스로 프로젝트를 읽고, 호출 체인을 조사하고, 파일을 고치고, 테스트를 보충하고, 검증까지 실행합니다. 예전에는 `SKILL.md`에 반복해서 당부해야 했던 일들이 상당수 기본 동작이 되었습니다.

이런 상황에서 Skills를 닥치는 대로 잔뜩 설치하는 것은, 이미 일할 줄 아는 사람에게 조작 매뉴얼을 한 무더기 안겨 주는 것과 같습니다. 작은 수정에도 계획을 쓰고, 리뷰를 거치고, 전체 검증을 돌리다 보면 시간이 전부 프로세스에 들어가 버려서 다소 번거롭습니다.

그래서 이 목록은 비교적 절제해서 추렸습니다. 지금 제가 남겨 두고 싶은 것은 대개 모델이 추측할 수 없는 프로젝트 관례를 보완해 주거나, 전문적인 프로세스, 스크립트, 템플릿, 참고 자료를 자체적으로 갖춘 것들입니다. "먼저 코드를 읽고, 그다음 수정하고, 마지막에 테스트를 돌려라"라고 상기시키는 정도의 Skill은 이제 거의 추천하지 않습니다.

앞서 쓴 [Agent Skills 상세 해설](https://javaguide.cn/ai/agent/skills.html)(중국어 글)에서 Skill과 Prompt, MCP의 차이를 다뤘습니다. 제가 왜 Skills를 줄이기 시작했는지 궁금하시다면 가장 최근에 쓴 [강력한 모델 시대에 AI 코딩 Skills를 아직도 설치할 필요가 있을까?](ai-coding--practices--skill-selection-and-pruning.md)(중국어 글)를 이어서 보시기 바랍니다.

## xg-dev-skills

xg-dev-skills는 제가 AI 코딩 어시스턴트용으로 정리한 중국어 개발 Skill 모음입니다. 작업에 따라 골라 쓸 수 있으며, 어시스턴트가 요구 사항을 명확히 하고, Java 코드를 수정하고, 장애를 조사하고, PR을 리뷰하고, 웹 기능을 출시해도 되는지 점검하게 해 줍니다.

그중 `xg-review-code`는 흔한 리뷰 작업 두 가지를 지원합니다. PR을 머지하기 전에는 이번 변경이 기존 동작을 깨뜨리지 않는지 점검하게 할 수 있습니다. 이미 리뷰 의견을 받았다면 코멘트를 넘겨 하나씩 코드와 대조하게 하고, 문제가 어떤 조건에서 발생하는지 설명하게 할 수도 있습니다.

`xg-diagnose-bug`는 이미 발생한 장애에서 출발합니다. 예를 들어 페이지네이션 내보내기에서 가끔 레코드가 한 건 빠진다면, 오류가 나는 데이터를 주고 레코드가 어느 단계에서 사라지는지 밝혀내게 한 다음, 같은 데이터로 수정을 검증할 수 있습니다.

프로젝트 루트에서 아래 명령을 실행하면 Codex에만 코드 리뷰 Skill을 설치할 수 있습니다.

```bash
npx skills add https://github.com/Snailclimb/xg-dev-skills --agent codex --skill xg-review-code
```

프로젝트 주소: <https://github.com/Snailclimb/xg-dev-skills>

## Superpowers

Superpowers는 코딩 Agent를 위한 개발 워크플로로, 기능 요구 사항을 확인을 거친 설계와 구현 작업으로 쪼갠 다음, 테스트 주도 개발(TDD) 방식으로 하나씩 구현, 리뷰, 검증하게 해 줍니다.

작업을 시작하기 전에 Agent는 먼저 해결하려는 문제를 함께 논의하고, 설계를 구간별로 나누어 보내 확인을 받습니다. 설계가 확정된 뒤에야 작업을 쪼개고, 각 작업에 어떤 파일을 고쳐야 하는지, 결과를 어떻게 검증하는지를 분명히 적습니다.

구현할 때 Agent는 먼저 문제를 드러내는 테스트를 하나 쓰고, 테스트가 실패하는 것을 확인한 뒤에 구현을 채웁니다. 하위 Agent로 역할을 나누는 경우에는 작업이 끝날 때마다 두 번에 걸쳐 리뷰하는데, 먼저 요구 사항을 충족하는지 대조하고 그다음 코드 품질을 점검합니다.

Claude Code에서는 공식 플러그인 마켓에서 설치할 수 있습니다.

```text
/plugin install superpowers@claude-plugins-official
```

![Claude Code에서 Superpowers의 설치 범위를 선택하는 모습](https://oss.javaguide.cn/github/javaguide/ai/superpowers/superpowers-download.png)

프로젝트 주소: <https://github.com/obra/superpowers>

## mattpocock/skills

mattpocock/skills는 필요에 따라 조합해 쓸 수 있는 엔지니어링 Skill 모음으로, 요구 사항 논의, 장애 진단, 테스트, 코드 리뷰 과정에서 Agent가 구체적인 한 단계를 맡아 주게 합니다.

요구 사항에 모호한 용어가 있을 때는 `grill-with-docs`를 쓸 수 있습니다. 방안을 둘러싸고 항목별로 질문하면서, 정리된 비즈니스 용어는 `GLOSSARY.md`에 쓰고, 선택의 이유를 설명해야 하는 결정은 아키텍처 결정 기록(ADR)에 남겨 이후 개발자가 참고할 수 있게 합니다.

`diagnosing-bugs`는 버그가 고쳐졌음을 어떻게 증명할지에 초점을 둡니다. 먼저 장애를 관찰할 수 있는 검증 방법을 찾고, 재현 범위를 좁히고, 원인을 검증한 다음, 마지막에 재현용 케이스를 남겨 회귀 테스트로 씁니다.

아래 명령을 실행하면 설치할 Skill을 고를 수 있습니다. 엔지니어링 Skill을 쓸 때는 `setup-matt-pocock-skills`를 함께 선택하고, 대상 저장소에서 `/setup-matt-pocock-skills`를 한 번 실행해 작업 추적 도구와 문서 위치를 설정하세요.

```bash
npx skills@latest add mattpocock/skills
```

이 Skill들의 실제 사용법은 따로 써 둔 글이 있습니다: [mattpocock/skills 중에서 제가 가장 추천하는 AI 코딩 Skill 4가지](https://javaguide.cn/ai-coding/practices/mattpocock-skills.html)(중국어 글)

프로젝트 주소: <https://github.com/mattpocock/skills>

## ECC (구 Everything Claude Code)

ECC는 여러 코딩 Agent를 위한 설정 도구로, 개발 규칙, 전용 Agent, Skills, 자동 실행 훅을 한곳에 모아 팀이 같은 엔지니어링 관례를 재사용하기 쉽게 해 줍니다.

범용 규칙과 언어별 규칙을 나누어 관리합니다. 예를 들어 팀에서 Java 서비스와 TypeScript 프런트엔드를 함께 유지보수한다면, 코드 리뷰 관례는 하나를 공유하고 두 프로젝트에 각각의 언어 규칙을 추가할 수 있습니다.

ECC는 세션 간에 컨텍스트를 저장하고 불러오는 훅도 제공합니다. 이 훅을 지원하는 클라이언트에서 활성화하면, 새 세션이 지난번에 저장한 진행 상황을 이어서 작업할 수 있습니다.

프로젝트 주소: <https://github.com/affaan-m/ECC>

## Doc Co-Authoring

Doc Co-Authoring은 Anthropic의 공동 문서 작성 Skill로, 흩어져 있는 배경 자료를 PRD, 기술 방안, 의사결정 문서로 정리하고, 독자가 문서만으로 방안을 이해할 수 있는지 점검해 줍니다.

초안을 쓸 때 Agent는 먼저 문서를 누가 볼지, 독자가 이를 바탕으로 무엇을 해야 하는지를 분명히 묻고, 이어서 섹션별로 함께 내용을 채웁니다. 검토 단계에서는 앞선 논의에 참여하지 않은 Claude가 문서만 보고 질문에 답하게 하여, 저자만 알고 있는 전제를 찾아냅니다.

예를 들어 환불 방안을 쓸 때 이 "새 독자"에게 "환불 요청이 중복으로 도착하면 어떻게 처리하나요?"에 답하게 해서, 본문에 이 규칙이 이미 분명히 적혀 있는지 확인할 수 있습니다.

Claude Code에서 Anthropic의 예제 Skill 패키지를 설치하면 Doc Co-Authoring을 쓸 수 있습니다.

```text
/plugin marketplace add anthropics/skills
/plugin install example-skills@anthropic-agent-skills
```

프로젝트 주소: <https://github.com/anthropics/skills/tree/main/skills/doc-coauthoring>

## UI UX Pro Max

UI UX Pro Max는 디자인 시스템 생성 Skill로, 제품 유형에 따라 색 조합, 폰트, 레이아웃, 인터랙션 규범을 추천해 주며, Agent가 같은 제품의 여러 페이지에서 일관된 디자인을 이어 가게 합니다.

검색할 수 있는 디자인 자료와 업종별 규칙을 자체적으로 갖추고 있습니다. 예를 들어 뷰티 스파의 예약 페이지를 만든다면, Agent는 이 업종에 어울리는 색상 팔레트, 폰트 조합, 피해야 할 시각 효과를 함께 찾아볼 수 있습니다.

생성된 규범은 프로젝트의 `MASTER.md`에 저장할 수 있습니다. 대시보드에 다른 페이지보다 촘촘한 간격이 필요하다면 이 페이지의 예외만 따로 기록하고, 나머지 디자인은 사이트 전체 규범을 계속 따르게 할 수 있습니다.

![UI UX Pro Max](https://oss.javaguide.cn/github/javaguide/ai/harness/ui-ux-pro-max-skill.png)

검색 스크립트에는 Python 3이 필요합니다. Codex를 예로 들면, 프로젝트에서 아래 명령을 실행하면 설치됩니다. Cursor를 쓴다면 `codex`를 `cursor`로 바꾸세요.

```bash
npx ui-ux-pro-max-cli init --ai codex
```

프로젝트 주소: <https://github.com/nextlevelbuilder/ui-ux-pro-max-skill>

## frontend-design

frontend-design은 Anthropic의 프런트엔드 비주얼 디자인 Skill로, 제품 내용과 타깃 사용자에 맞춰 새 화면이나 기존 페이지의 시각적 방향을 정하고, 이를 폰트, 색 조합, 레이아웃으로 구체화해 줍니다.

첫 화면에서 독자에게 무엇을 보여 줄지에 특히 신경을 씁니다. 예를 들어 폰트 미리보기 도구를 만든다면, 글자를 입력하고 굵기를 바꿀 수 있는 샘플을 첫 화면에 바로 넣어, 방문자가 페이지를 열자마자 제품을 써 볼 수 있게 할 수 있습니다.

프로젝트 주소: <https://github.com/anthropics/skills/tree/main/skills/frontend-design>

## Taste Skill

Taste Skill은 기업 공식 사이트를 만들거나 리뉴얼하는 프런트엔드 Skill로, 업종에 따라 레이아웃과 소재를 고르고, 브라우저에서 페이지가 다양한 화면 너비에서 실제로 어떻게 보이는지 점검해 줍니다.

방문자가 알고 싶어 하는 내용에 맞춰 첫 화면을 구성합니다. 예를 들어 커피숍이라면 매장 실제 사진으로 분위기를 보여 줄 수 있고, 개발자 도구라면 제품 화면으로 요청 하나가 추적되는 과정을 보여 줄 수 있습니다.

페이지를 다 쓰고 나면, 함께 제공되는 스크립트가 브라우저로 데스크톱, 태블릿, 모바일 너비에서 페이지를 렌더링하여 글자 대비, 컬럼 정렬, 느린 네트워크에서의 이미지 로딩을 점검합니다. 스크립트를 실행하려면 Node.js 22 이상과 Chrome, Edge 또는 Chromium이 필요합니다.

```bash
npx skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend
```

프로젝트 주소: <https://github.com/Leonxlnx/taste-skill>

## Vercel React Best Practices

Vercel React Best Practices는 Vercel 엔지니어링 팀이 정리한 React 및 Next.js 성능 최적화 Skill로, 컴포넌트를 작성하거나 코드를 리뷰할 때 요청의 직렬 실행, 과도하게 큰 클라이언트 번들, 컴포넌트 중복 렌더링 같은 문제를 찾아 줍니다.

규칙은 영향도 순으로 나열되어 있고 수정 전후의 코드도 제시하므로, 어디부터 고쳐야 할지 판단하기 쉽습니다. 예를 들어 페이지가 사용자 프로필과 알림 목록을 차례로 기다리는데 두 요청이 서로 의존하지 않는다면, Agent는 이를 병렬로 시작하도록 바꿔서 두 번째 요청이 첫 번째 요청의 완료를 기다리는 시간을 없앨 수 있습니다.

```bash
npx skills add https://github.com/vercel-labs/agent-skills --skill vercel-react-best-practices
```

프로젝트 주소: <https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices>

## sanyuan-skills

sanyuan-skills는 개별적으로 설치할 수 있는 Agent Skill 모음으로, 코드와 Skill을 리뷰할 수 있을 뿐 아니라 글, 노트, 책을 찾아보거나 복습하기 편한 자료로 정리해 줍니다.

개발할 때는 Code Review Expert로 현재 Git 변경 사항을 리뷰할 수 있습니다. 코드의 책임, 보안, 성능, 오류 처리 등의 관점에서 구현을 점검하며, 예를 들어 원격 호출이 한 번 실패했는데도 성공을 반환하는 분기를 찾아 줍니다.

기술 자료를 정리할 때는 Wiki Ingest를 쓸 수 있습니다. 글과 노트를 구조화된 Wiki로 엮고 관련 주제에 상호 참조를 달아 주어, 한 노트에서 다른 노트에 있는 같은 개념의 설명을 쉽게 찾을 수 있습니다.

아래 명령은 코드 리뷰 Skill만 설치하며, 설치한 뒤에는 `/code-review-expert`로 현재 변경 사항을 리뷰할 수 있습니다.

```bash
npx skills add sanyuan0704/sanyuan-skills --skill code-review-expert
```

프로젝트 주소: <https://github.com/sanyuan0704/sanyuan-skills>

## Supabase Postgres Best Practices

Supabase Postgres Best Practices는 Supabase가 관리하는 PostgreSQL 최적화 Skill로, SQL과 테이블 구조를 리뷰하고 슬로우 쿼리, 인덱스 선택, 커넥션 풀 설정 문제를 조사하는 것을 도와줍니다.

영향도에 따라 규칙을 정리하고, 수정 전후의 SQL로 서로 다른 작성 방식의 비용을 설명하며, 일부 규칙에는 실행 계획이나 성능 데이터도 첨부되어 있습니다. 예를 들어 주문 테이블을 사용자와 날짜로 자주 필터링한다면, Agent에게 쿼리 조건에 맞춰 복합 인덱스를 점검하게 하고, `EXPLAIN`으로 데이터베이스가 실제로 어떤 접근 경로를 선택했는지 보게 할 수 있습니다.

이 규칙들은 직접 배포한 PostgreSQL에도 적용됩니다. 설치할 때 이 Skill만 따로 선택할 수 있습니다.

```bash
npx skills add supabase/agent-skills --skill supabase-postgres-best-practices
```

프로젝트 주소: <https://github.com/supabase/agent-skills/tree/main/skills/supabase-postgres-best-practices>

## Claude API

Claude API는 Anthropic이 제공하는 애플리케이션 개발 Skill로, Agent가 프로젝트 언어에 맞춰 공식 SDK 사용법을 찾아보게 하여, 개발자가 Claude의 스트리밍 출력, 도구 호출, 프롬프트 캐싱 등의 기능을 연동하는 것을 도와줍니다.

먼저 프로젝트가 사용하는 언어를 파악한 다음, 해당 언어의 타입, 메서드, 호출 예제를 찾아봅니다. 예를 들어 Java 고객 지원 서비스에 스트리밍 응답을 추가할 때, Agent는 Java SDK의 이벤트 타입에 맞춰 처리 로직을 작성하며 다른 언어의 인터페이스를 섞어 쓰는 일을 피합니다.

프로젝트 주소: <https://github.com/anthropics/skills/tree/main/skills/claude-api>

## skill-creator

skill-creator는 Anthropic이 Skill을 만들고 평가하기 위해 제공하는 도구로, 반복되는 작업을 `SKILL.md`로 작성한 뒤 테스트 작업으로 그것이 결과를 개선했는지 검증해 줍니다.

같은 입력으로 Skill을 켠 작업과 켜지 않은 작업을 각각 실행하고, 두 그룹의 출력을 나란히 비교할 수 있습니다. 예를 들어 팀에서 PR 리뷰 Skill을 만들었다면 이미 알려진 회귀가 있는 변경 사항 몇 개를 골라, 이 Skill이 어떤 문제를 더 찾아냈는지, 시간과 토큰이 얼마나 더 들었는지 볼 수 있습니다.

Skill의 description만 따로 최적화할 수도 있습니다. 트리거되어야 하는 요청과 오작동하기 쉬운 요청으로 문구를 테스트해서, Agent가 적절한 때에 이를 호출하도록 도와줍니다.

프로젝트 주소: <https://github.com/anthropics/skills/tree/main/skills/skill-creator>

## 어떻게 고를까요

| 반복해서 겪는 문제                                            | 우선 고려할 것                   | 설치를 권하지 않는 경우                    |
| ------------------------------------------------------------- | -------------------------------- | ------------------------------------------ |
| Java 프로젝트에서 API를 고칠 때 기존 호출자를 놓치기 쉽거나, PR 리뷰 의견을 하나씩 검증해야 할 때 | xg-dev-skills                    | 프로젝트에 이런 시나리오를 다루는 개발 및 리뷰 프로세스가 이미 있을 때 |
| 복잡한 기능에서 요구 사항이나 테스트를 자주 빠뜨릴 때         | Superpowers                      | 주로 작은 수정을 처리하고, 현재 Agent가 이미 안정적으로 해낼 때 |
| 요구 사항 명확화, 버그 진단, TDD, 코드 리뷰만 보완하고 싶을 때 | mattpocock/skills                | 프로젝트에 안정적인 동등한 프로세스가 이미 있을 때 |
| 팀에서 Agents, Hooks, 메모리, 보안 정책을 통일해야 할 때      | ECC                              | 코드 리뷰나 TDD 프로세스 하나만 부족할 때  |
| PRD, 기술 방안이 자주 불분명하게 써질 때                      | Doc Co-Authoring                 | 기존 문서의 작은 부분만 고칠 때            |
| 디자인 시스템이 없어서 AI가 생성한 페이지가 자주 천편일률일 때 | UI UX Pro Max                    | 프로젝트에 이미 성숙한 컴포넌트 라이브러리와 디자인 규범이 있을 때 |
| 새 페이지에서 제품 내용에 맞춰 시각적 방향을 정해야 할 때     | frontend-design                  | 페이지에 이미 명확한 시안이 있을 때        |
| 제품 공식 사이트를 만들 때 첫 화면에서 제품의 특징이 드러나지 않을 때 | Taste Skill                      | 주로 어드민 폼과 비즈니스 흐름을 유지보수할 때 |
| React / Next.js 페이지가 동작은 하지만 성능 문제가 많을 때    | Vercel React Best Practices      | 프로젝트가 React를 쓰지 않을 때            |
| 제출 전에 범용 코드 리뷰를 한 번 더 하고 싶을 때              | Code Review Expert               | 프로젝트의 위험이 주로 내부 규칙에서 오고, 범용 점검이 도움이 되지 않을 때 |
| PostgreSQL 쿼리와 테이블 구조를 자주 다시 고쳐야 할 때        | Supabase Postgres Best Practices | 프로젝트가 MySQL이나 다른 데이터베이스를 쓸 때 |
| Claude API 애플리케이션을 개발 중일 때                        | Claude API                       | IDE에서 Coding Agent만 사용할 때           |
| 반복해서 실패하는 작업을 Skill로 정착시키고 싶을 때           | skill-creator                    | Skill이 없는 상태의 기준선 테스트를 해 보지 않았을 때 |

제가 하는 방식은 먼저 Skill 없이 같은 유형의 작업을 한 번 돌려 보는 것입니다. 모델이 원래 안정적으로 해낸다면 설치하지 않습니다. 같은 문제가 반복해서 나타날 때 후보 프로젝트의 `SKILL.md`, `scripts/`, `references/`를 살펴보고, 그것이 정말 빈틈을 메워 주는지, 위험한 명령이나 과도하게 넓은 권한이 없는지 확인합니다.

처음 설치할 때는 가능하면 현재 저장소로 한정하세요. 실제 작업을 두세 번 연달아 돌려 본 뒤 재작업 횟수, 실행 시간, 결과의 안정성을 비교합니다. 뚜렷한 개선이 없다면 삭제하고, 장기적으로 유용하다고 확인된 뒤에 전역 활성화를 고려하세요.

어느 것부터 시작할지는 최근 어떤 종류의 문제로 재작업이 가장 많았는지에 달려 있습니다. 코드 리뷰에서 항상 같은 종류의 위험을 놓친다면 Code Review Expert를 써 볼 수 있고, 요구 사항이 아직 확정되지 않았는데 Agent가 작업부터 시작한다면 Doc Co-Authoring이나 더 가벼운 [`grilling`](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md)을 써 볼 수 있습니다.

이 목록에는 기본으로 반드시 설치해야 하는 항목이 없습니다. Skill이 어떤 문제를 해결하는지, 언제 트리거되는지, 효과가 없을 때 어떻게 삭제하는지를 분명히 말할 수 있어야 목록에 남을 가치가 있습니다.
