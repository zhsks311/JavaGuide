---
title: "JavaGuide 전용 draw.io 다이어그램 Skill 오픈소스 공개: Agent로 편집 가능한 draw.io 기술 다이어그램 자동 생성"
description: drawio-chart Skill의 설계 아이디어, 설치 방법, 사용 흐름을 소개하고, 기술 문서의 그림은 왜 draw.io 원본 파일로 남겨 두는 편이 좋은지, 그리고 Agent로 유지보수하기 쉬운 순서도·아키텍처도·모듈 관계도를 어떻게 생성하는지 설명합니다.
category: AI 코딩 실전
tag:
  - AI 코딩
  - Skills
  - draw.io
  - Codex
  - 기술 글쓰기
head:
  - - meta
    - name: keywords
      content: draw.io,drawio-chart,Agent Skills,AI 코딩,기술 문서 다이어그램,Codex,diagrams.net
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/drawio-chart-skill.md

안녕하세요, 샤오 G입니다. AI 시대가 가져온 충격을 실감하게 되는 계기는 의외로 사소한 일에서 시작될 때가 많습니다.

예전에는 기술 문서 한 편을 쓰는 데 최소 일주일, 길면 한 달까지 걸렸습니다. 그 가운데 1/3은 지루한 그림 작업에 들어갔습니다.

저를 잘 아는 독자분들이라면 아시겠지만, [JavaGuide](https://mp.weixin.qq.com/s/MP8_Td9h72jAhTntVV4DxQ)의 많은 그림은 draw.io로 직접 그린 것입니다. 모든 글에 이해를 돕는 도해가 많이 들어 있습니다.

![Java 기초 자주 나오는 면접 질문](https://oss.javaguide.cn/github/javaguide/intro/java-basic-questions-01-overview.png)

![MySQL 자주 나오는 면접 질문 정리](https://oss.javaguide.cn/github/javaguide/intro/mysql-questions-01.png)

하지만 AI 시대가 되면서 상황이 완전히 바뀌었습니다. 특히 draw.io 그림에서는 더 그렇습니다.

작년에 Skill이 아직 유행하기 전에는 AI로 XML을 직접 생성한 다음 draw.io에 가져오는 방식을 썼습니다.

지금은 Skill 덕분에 draw.io 그림 생성이 훨씬 더 자동화되었습니다.

이 글에서는 제가 평소 쓰는 커스텀 draw.io 다이어그램 Skill인 [`drawio-chart`](https://github.com/Snailclimb/AIGuide/tree/main/skills/drawio-chart)를 소개합니다. 그리고 왜 이미지 생성 모델로 완전히 넘어가지 않고 `.drawio`라는 편집 가능한 원본 파일을 계속 남기는지도 함께 이야기하겠습니다.

## 왜 draw.io를 선택했나요?

그림은 생성했을 때 예쁜지만 볼 일이 아니라, 나중에 수정할 수 있는지도 중요합니다.

기술 문서를 발행한 뒤에는 제목, 노드, 화살표, 용어가 자주 조정됩니다. 손에 PNG 한 장만 남아 있다면 다시 생성하거나 이미지를 억지로 고쳐야 하는데, 결국 스타일이 맞지 않는 경우가 많습니다.

그래서 저는 지금 편집 가능한 원본 파일을 남겨 두는 쪽을 선호합니다.

예를 들어 로컬의 소재 디렉터리에 이런 `.drawio` 원본 파일을 따로 보관해 두면, 나중에 어떤 그림을 고치고 싶을 때 해당 파일을 바로 열면 됩니다.

![로컬에 보관 중인 draw.io 그림 원본 파일](https://oss.javaguide.cn/github/javaguide/ai/coding/local-drawio-source-files.png)

`draw.io`의 장점이 바로 여기에 있습니다. `.drawio` 파일은 diagrams.net이나 draw.io 데스크톱 버전에서 계속 수정할 수 있고, PNG·SVG·PDF로 내보내기도 편리합니다. 순서도, 아키텍처도, 상태도 같은 기술 다이어그램은 원본 파일이 보통 크지 않아서 저장소나 소재 디렉터리에 넣어 두어도 부담이 없습니다.

내보낼 때도 별도 작업이 필요 없습니다. 메뉴에서 PNG, JPEG, WebP, SVG, PDF 등 흔히 쓰는 형식을 바로 선택할 수 있습니다.

![draw.io 내보내기 형식 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/drawio-export-format-options.png)

Skill이 막 등장했을 무렵, 저는 이 흐름을 하나의 Skill로 정리했습니다. 그것이 [`drawio-chart`](https://github.com/Snailclimb/AIGuide/tree/main/skills/drawio-chart)입니다.

지금 [javaguide.cn](https://javaguide.cn/)에서 볼 수 있는 AI 코딩, Spec Coding, Claude Code 관련 글의 그림 상당수가 기본적으로 이 방식으로 만든 것입니다.

- 먼저 Agent가 구조를 추출하고 노드를 배치해 `.drawio`를 생성한 다음, 글에 필요한 대로 이미지를 내보냅니다.
- 더 강한 시각적 표현이 필요하면 GPT-IMG2를 함께 써서 추가로 가공합니다.

## 왜 이미지 생성만 쓰지 않나요?

저도 예전에 몇 가지 방향을 시도해 봤습니다.

[`tt-a1i/archify`](https://github.com/tt-a1i/archify)는 자연어로 자체 완결형 HTML 기술 다이어그램을 생성하는 쪽에 가깝습니다. 테마 전환과 다양한 형식 내보내기를 지원하고, 검증과 렌더링 흐름도 갖추고 있습니다.

[`coleam00/excalidraw-diagram-skill`](https://github.com/coleam00/excalidraw-diagram-skill)은 Excalidraw 스타일을 따릅니다. 화이트보드 느낌과 의견 표현에 적합하고, Playwright로 글자 겹침, 화살표 어긋남, 간격 불균형 같은 문제도 검사합니다.

[`DayuanJiang/next-ai-draw-io`](https://github.com/DayuanJiang/next-ai-draw-io)는 AI 다이어그램 제품에 가깝습니다. draw.io에 AI를 연결해 온라인 Demo, 데스크톱 앱, Docker, 로컬 설치, MCP Server, 다중 모델 설정을 지원합니다. 제가 당시 써 본 체감으로는 조금 버벅거렸고 그림 그리는 효율도 높지 않았습니다. 다만 이 프로젝트는 지금도 업데이트되고 있고 제가 다시 성능을 측정해 보지는 않았으므로, 현재 성능에 대한 평가는 하지 않겠습니다.

이 프로젝트들은 각각 강조점이 다릅니다. Archify는 결과물의 완성도가 높고, Excalidraw는 화이트보드식 표현에 더 적합하며, next-ai-draw-io는 독립 제품에 가깝습니다.

하지만 JavaGuide의 기술 문서에서 제가 더 자주 마주치는 요구는 다음과 같습니다.

- 그림에 중국어 용어가 많고, 이후에 자주 미세 조정해야 합니다.
- 같은 시리즈의 글에서는 색 조합, 폰트, 노드 스타일을 최대한 통일해야 합니다.
- 그림을 Markdown, 위챗 공식 계정, 웹 페이지, 저장소 문서에 모두 넣을 수 있어야 합니다.
- 글이 업데이트되었을 때 그림 전체를 다시 만들지 않고 몇 개의 노드만 고치는 편이 좋습니다.

이럴 때는 `.drawio` 원본 파일이 더 편합니다.

문서 그림 하나를 위해 별도의 드로잉 시스템을 여는 것은 좀 무겁습니다. Coding Agent는 원래 글을 읽고, 파일을 고치고, 명령을 실행하고, 소재를 정리하는 일을 하고 있으므로, 여기에 Skill을 호출해 `.drawio`를 생성하고 일괄 내보내기까지 시키면 흐름이 훨씬 짧아집니다.

이미지 생성 모델은 시각적 표현을 강화하는 데는 좋지만 장기 유지보수에는 적합하지 않습니다. 오늘 단어 하나를 바꾸고 내일 분기 하나를 추가하려 할 때, 그 작은 부분만 정확히 건드리면서 그림 전체의 형태를 유지하게 하기는 어렵습니다.

draw.io는 "생성하자마자 대작"이 나오는 도구는 아니지만, 노드, 연결선, 컨테이너, 텍스트를 모두 계속 수정할 수 있습니다. 기술 다이어그램에서는 이 점이 매우 값집니다.

## 제가 지금 쓰는 그림 작업 흐름

지금 가장 자주 쓰는 흐름은 대략 다음과 같습니다.

1. 먼저 글을 쓰거나, 최소한 글의 주제 흐름, 프로세스, 개념 관계를 정리합니다.
2. Agent에게 이 글에서 그림으로 그릴 만한 부분이 어디인지 판단하게 합니다.
3. `$drawio-chart`로 `.drawio` 원본 파일을 생성합니다.
4. 발행이 필요하면 PNG / SVG / PDF로 내보냅니다.
5. 어떤 그림에 더 강한 시각적 표현이 필요하면 GPT-IMG2를 함께 써서 추가로 가공합니다.

저는 구조와 표현을 분리하는 것을 더 중요하게 생각합니다.

`drawio-chart`는 구조화된 다이어그램을 담당합니다. 흐름이 어떻게 진행되는지, 모듈이 어떻게 연결되는지, 상태가 어떻게 전이되는지, 어떤 노드가 한 그룹에 속하는지를 다룹니다. GPT-IMG2는 비트맵 수준의 표현, 예를 들어 그림을 문서 삽화답게 만들거나 시각적 완성도를 높이는 작업에 더 적합합니다.

구조는 여전히 `.drawio`에 남아 있으므로 나중에 고치고 싶을 때 고칠 수 있습니다.

아래 그림은 실제로 `.drawio`를 생성한 과정입니다. Agent가 요구 사항을 읽은 뒤 원본 파일을 바로 작성하고, 마지막에 파일 경로와 구조 설명을 반환합니다.

![Codex가 drawio-chart로 draw.io 원본 파일을 생성하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/codex-generate-drawio-source.png)

파일을 열어 보면 여전히 표준 draw.io 파일입니다. 노드, 연결선, 텍스트를 계속 수동으로 조정할 수 있고, 한 장의 이미지에 갇히지 않습니다.

![draw.io에서 생성된 SKILL.md 구조도를 연 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/drawio-open-generated-source.png)

이것은 그린 뒤 아무것도 수정하지 않은 원본 그림입니다. 선에 수동으로 다듬어야 할 작은 부분이 조금 남아 있는 것을 볼 수 있습니다. 이 정도는 자연스러운 일입니다.

이제 이 Skill로 그린 그림 몇 가지를 살펴보겠습니다.

이 `CLAUDE.md` 유지보수 의사결정 순서도는 전형적인 흐름 판단형 그림입니다.

![CLAUDE.md 유지보수 의사결정 흐름](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-md-best-practices-maintenance-flow.png)

Multi-Agent 협업 같은 내용은 글로만 쓰면 독자가 역할 이름의 나열로 읽기 쉽습니다. 파이프라인으로 그리면 각 Agent가 무엇을 맡는지, 정보가 어떻게 흐르는지가 훨씬 직관적으로 보입니다.

![Multi-Agent 3개 에이전트 협업 파이프라인](https://oss.javaguide.cn/github/javaguide/ai/coding/spec-coding-multi-agent-pipeline.png)

Spec Coding 관련 글도 비슷합니다. 이것은 고립된 개념이 아니라 하나의 워크플로를 설명하는 주제입니다. 그림에서 요구 사항, Spec, 구현, 검증을 하나로 이어 주면 독자는 전체를 먼저 파악한 다음 본문으로 돌아가 세부 내용을 볼 수 있습니다.

![Spec Coding 명세 기반 프로그래밍 파이프라인](https://oss.javaguide.cn/github/javaguide/ai/coding/spec-coding-pipeline-flow.png)

Spec 관리 전략 같은 그림은 글로 설명하면 꽤 복잡해집니다. 계층별 필터링, 정밀한 검색(Recall), 컨텍스트 제어 같은 용어를 한 장의 그림에 담으면 오히려 이해하기 쉽습니다.

![Spec 관리 전략: 계층별 필터링 + 정밀 Recall](https://oss.javaguide.cn/github/javaguide/ai/coding/spec-coding-spec-management-strategy.png)

이런 그림을 모두 AI가 한 번에 끝내 줘야 하는 것은 아닙니다. 시간이 절약되는 부분은 주로 앞쪽 절반입니다. Agent가 먼저 구조를 짜 주고, 이후에 사람이 글의 맥락에 맞게 고치면 됩니다.

기술 문서의 그림이 글과 어긋나면 곤란해집니다. 그림 속 노드, 제목, 화살표가 본문과 맞지 않으면 아무리 예뻐도 소용이 없습니다.

## `drawio-chart` Skill은 무엇을 하나요?

저는 예전에 [《Agent Skills란 무엇인가? Prompt, MCP와는 정확히 무엇이 다른가?》(중국어 글)](https://javaguide.cn/ai/agent/skills.html)에서 Skill은 필요할 때 불러오는 작업 설명서에 가깝다고 설명한 적이 있습니다.

Skill은 새로운 도구를 만들어 내지도 않고, Function Calling이나 MCP와 같은 것도 아닙니다. Skill이 해결하는 것은 어떤 종류의 작업을 어떻게 하는지, 언제 하는지, 어떤 단계를 빠뜨리면 안 되는지, 어떤 참고 자료가 필요한지입니다.

`drawio-chart`는 "기술 문서에 draw.io 그림을 그리는 일"을 Skill로 정착시킨 것입니다.

주 파일은 [`SKILL.md`](https://github.com/Snailclimb/AIGuide/blob/main/skills/drawio-chart/SKILL.md)이며, 여기에는 다음과 같은 종류의 정보만 담았습니다.

- 언제 사용해야 하는지: 예를 들어 draw.io, diagrams.net, 순서도, 아키텍처도, 시퀀스 다이어그램, ER 다이어그램, 상태 머신 다이어그램, 마인드맵.
- 언제 사용하면 안 되는지: 예를 들어 사용자가 Mermaid 코드만 원하거나, 비트맵 일러스트·포스터·화이트보드풍 그림을 원하는 경우.
- 그리기 전에 수집할 정보: 예를 들어 주제, 다이어그램 유형, 핵심 노드, 노드 관계, 내보내기 여부.
- `.drawio`를 생성할 때 따를 순서: 예를 들어 제목, 컨테이너, 핵심 노드, 연결선, 레이블.
- 전달 전에 점검할 것: 예를 들어 노드가 모두 있는지, 관계가 제대로 그려졌는지, 연결선 레이블이 너무 길지 않은지, 파일 이름이 규칙에 맞는지.

더 세부적인 내용은 `SKILL.md`에 전부 넣지 않았습니다.

몇 개의 `references/` 파일로 나눠 두었습니다.

| 파일                  | 담고 있는 내용                                 |
| --------------------- | ---------------------------------------------- |
| `style-spec.md`       | 색 조합, 폰트, 노드 의미, 연결선 스타일        |
| `xml-and-layout.md`   | draw.io XML 구조, 노드 템플릿, 연결선 템플릿, 레이아웃 제안 |
| `export-and-files.md` | PNG / SVG / PDF 내보내기 명령, 파일 이름 규칙, 전달 규칙 |
| `use-cases.md`        | 자주 쓰는 prompt, 여러 그림이 들어가는 글의 그림 패턴, 페이지 이름 제안 |

이렇게 나누는 방식은 Skills의 설계 철학과 일치합니다.

주 파일을 아주 긴 README처럼 쓰지 않습니다. Agent는 먼저 이 Skill이 무엇을 할 수 있는지 알고, 작업이 매칭된 뒤에 현재 요구에 맞는 참고 파일을 읽습니다.

예를 들어 순서도 한 장만 생성한다면 내보내기 규칙 전체를 읽을 필요는 없습니다. 사용자가 PNG로 내보내기를 명시적으로 요구할 때 `export-and-files.md`를 보면 충분합니다. 스타일을 제어해야 할 때는 `style-spec.md`를 읽습니다.

이렇게 하면 컨텍스트가 관련 없는 세부 사항으로 가득 차지 않고 실행도 더 안정적입니다.

## 어떤 제약을 추가했나요?

그림 작업은 쉽게 통제를 벗어납니다.

Agent가 그림을 생성할 때 흔히 생기는 문제는 이렇습니다. 노드 텍스트가 너무 길고 연결선 레이블이 화살표 위에 겹칩니다. 한 그림 안에서 색을 아무렇게나 써서 무작위로 칠한 것처럼 보입니다. 순서도의 모든 선에 긴 설명이 붙습니다. XML에 HTML 태그가 섞여 들어가 나중에 렌더링이나 편집할 때 문제가 생기기 쉽습니다.

그래서 `drawio-chart`에는 꽤 구체적인 제약을 적어 두었습니다.

예를 들어 스타일 면에서는 Agent가 그 자리에서 아무 색이나 고르지 않아도 됩니다. 규칙은 의미에 따라 색을 배정합니다. 진입점, 비즈니스 서비스, 인프라, 클라이언트, 외부 의존성, 데이터베이스, 캐시, 메시지 큐, 예외 상태마다 각각 대응하는 색상 값이 있습니다. 그러면 같은 시리즈의 그림을 나란히 놓았을 때 독자가 그림마다 색의 의미를 다시 이해할 필요가 없습니다.

텍스트 면에서는 `mxCell.value`에 기본적으로 일반 텍스트를 사용하도록 요구하고, 줄바꿈이 필요할 때는 XML 줄바꿈 엔티티를 쓰며, 노드 값 안에 `<br>`, `<b>` 같은 HTML 태그를 넣지 않습니다.

연결선 레이블도 짧아야 합니다. 짧은 연결선에는 긴 설명을 두지 않고, 노드에 쓸 수 있으면 노드에 쓰고, 주석으로 둘 수 있으면 주석으로 둡니다. 기술 다이어그램이 어수선해 보이는 이유의 상당수는 "모든 선에 한마디씩 설명하고 싶다"는 데서 시작됩니다.

내보내기에서는 기본적으로 먼저 `.drawio`를 보존하고, 필요에 따라 내보냅니다. 내보내기에 실패하더라도 원본 파일을 삭제해서는 안 됩니다.

## 어떻게 설치하고 사용하나요?

저는 이 Skill을 [AIGuide: AI 애플리케이션 개발, AI 코딩 실전, 면접 가이드](https://github.com/Snailclimb/AIGuide) 저장소에 올려 두었습니다.

- 저장소 진입점: **<https://github.com/Snailclimb/AIGuide/tree/main/skills>**
- Skill 디렉터리: **<https://github.com/Snailclimb/AIGuide/tree/main/skills/drawio-chart>**

`npx skills` 생태계를 쓰신다면 다음과 같이 설치할 수 있습니다.

```bash
npx skills add Snailclimb/AIGuide/skills/drawio-chart
```

Codex에만 설치하고 싶다면 agent를 직접 지정해도 됩니다.

```bash
npx -y skills add Snailclimb/AIGuide/skills/drawio-chart --agent codex --yes
```

주로 Codex에서 쓰신다면 GitHub에서 설치할 수도 있습니다.

```bash
python3 ~/.codex/skills/.system/skill-installer/scripts/install-skill-from-github.py \
  --repo Snailclimb/AIGuide \
  --path skills/drawio-chart
```

여기서 한 가지 주의할 점이 있습니다. `skills@1.5.15` 같은 버전에서는 `npx skills add Snailclimb/AIGuide --path skills/drawio-chart`를 실행해도 여전히 저장소 안의 모든 Skill을 먼저 스캔할 수 있습니다. 더 안정적인 방법은 `skills/drawio-chart`를 source에 그대로 쓰는 것, 즉 위의 `Snailclimb/AIGuide/skills/drawio-chart` 형태입니다.

설치하면 저장소 출처를 인식하고 `drawio-chart`를 찾은 뒤, 어느 agent와 어떤 범위에 설치할지 선택하게 하는 화면이 나옵니다.

![Skills CLI로 drawio-chart 설치](https://oss.javaguide.cn/github/javaguide/ai/coding/skills-cli-install-drawio-chart.png)

Codex는 새로 설치한 Skill을 바로 다시 스캔하지 않는 경우가 있어서, 저는 보통 재시작한 뒤에 사용합니다.

처음에는 Agent가 추측하게 두지 마세요. `$drawio-chart`를 직접 지정하면 올바른 워크플로에 들어가기 쉽습니다. 예를 들어 로그인 순서도를 그린다면 저는 이렇게 씁니다.

```text
$drawio-chart를 사용해서 사용자 로그인 순서도를 그려 줘. 포함할 내용:
계정/비밀번호 입력 -> 계정/비밀번호 검증 -> 성공하면 홈으로 이동 -> 실패하면 오류 안내 후 재시도 허용.
PNG로 내보내기를 요청.
```

글 전체에 그림을 넣을 때는 보통 "반드시 몇 장을 그려라"라고 먼저 정하지 않습니다. 글 경로를 넘겨주고 글에서 정말 그릴 가치가 있는 구조를 먼저 고르게 한 다음, 형식 요구 사항을 덧붙이는 편이 더 자연스럽습니다.

```text
$drawio-chart를 사용해서 이 글을 읽고, 글에 어울리는 기술 그림 몇 장을 생성해 줘.
모든 그림은 하나의 draw.io 파일에 넣고, 각 하위 그림은 하나의 diagram page로 만들어 줘.
메인 파일 이름은 글 파일 이름과 같게 하고, 페이지 이름은 영문 소문자와 하이픈을 사용해 줘.
그림 스타일은 drawio-chart의 통일 규칙을 따라 줘.
```

여기서 "아키텍처도 하나 그려 줘" 같은 한마디만 던져서는 안 됩니다. 마이크로서비스 아키텍처도라면 최소한 어떤 서비스가 있는지, 어떤 스토리지가 있는지, 어떤 외부 의존성이 있는지, 요청이 어디로 들어오는지, 어떤 호출이 동기이고 어떤 경로가 비동기 메시지를 타는지는 설명해야 합니다.

명확한 다이어그램 요구 사항을 주어야 결과물이 실제로 쓸 만한 초안에 가까워집니다. 모호한 제목 하나만 주면 나중에 사람이 손으로 다시 고쳐야 할 가능성이 큽니다.

## 어떤 그림이 draw.io에 적합한가요?

저는 지금 주로 세 종류의 그림을 `drawio-chart`에 맡기고 있습니다.

첫 번째는 글 속의 순서도입니다. 예를 들어 Spec Coding, CLAUDE.md 유지보수 전략, Agent 협업 파이프라인처럼 단계와 분기가 분명한 그림은 draw.io로 나중에 미세 조정하기 좋습니다.

두 번째는 아키텍처도와 모듈 관계도입니다. 여기서 가장 골치 아픈 것은 스타일이 통일되지 않는 문제입니다. 같은 글 안에서 서비스 노드는 한 색, 스토리지 노드는 다른 색, 외부 의존성은 또 따로 구분하면 독자가 훨씬 편하게 볼 수 있습니다.

세 번째는 반복해서 고치게 되는 그림입니다. 글을 올린 뒤에 제목, 노드 이름, 화살표 방향, 내보내기 크기가 조정될 수 있습니다. `.drawio`만 남아 있다면 고치는 일이 번거롭지 않습니다.

커버 이미지, 포스터, 제품 분위기 이미지에는 제가 이 Skill을 잘 쓰지 않습니다. 그런 것은 GPT-IMG2에 맡기는 편이 더 낫습니다. 화이트보드 손그림 스타일을 원하면 Excalidraw 계열이 더 잘 맞고, 테마 전환과 자체 완결형 HTML, 웹 인터랙션이 필요하다면 Archify도 살펴볼 만합니다.
