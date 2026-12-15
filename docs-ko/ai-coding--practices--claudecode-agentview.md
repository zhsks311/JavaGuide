---
title: "Claude Code Agent View: 멀티 세션 병렬 관리 실전"
description: Anthropic이 발표한 Agent View는 Claude Code에 터미널 안에서 여러 세션을 관리하는 기능을 제공하며, Agent 상태를 한곳에서 확인하고 입력을 처리하고 백그라운드 세션을 관리할 수 있습니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: Claude Code,Agent View,멀티 세션 관리,Agent 병렬,AI 코딩,CLI 도구,세션 오케스트레이션
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/claudecode-agentview.md

안녕하세요, 샤오 G입니다.

저는 Claude Code를 쓸 때 세션을 여러 개 동시에 여는 일이 많습니다. 하나는 새 기능을 개발하고, 하나는 리팩터링하고, 하나는 테스트를 돌리고, 하나는 에러를 확인하고, 또 하나는 PR 코멘트를 정리하거나 문서를 보충합니다.

![여러 개의 명령줄 창을 열어 여러 Agent를 서로 다른 세션에서 병렬로 실행](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/multi-agent-parallel-sessions.png)

예전에는 이렇게 쓰는 것이 꽤 피곤했습니다. 보통 Ghostty에서 화면을 여러 개로 분할하고 터미널 탭도 몇 개 더 열었습니다. 창이 빽빽하게 깔려 있어 병렬 효율을 극대화한 것처럼 보이지만, 머릿속으로는 계속 기억해야 했습니다. 어느 세션이 아직 돌고 있는지, 어느 세션이 끝났는지, 어느 세션이 권한 확인에서 멈췄는지, 어느 세션이 에러를 냈는지를 말입니다.

가장 짜증스러운 점은 어떤 Agent는 이미 한참 전부터 제 확인을 기다리고 있는데 전혀 눈치채지 못한다는 것입니다. 다시 돌아가 보면 십여 분째 멈춰 있곤 했습니다.

Anthropic이 얼마 전 내놓은 **Agent View**가 바로 이 번거로운 일을 맡아 줍니다. 백그라운드 세션을 하나의 목록에 모아 주어, 작업 중인지, 입력을 기다리는지, 이미 완료됐는지, 실행에 실패했는지 한눈에 알 수 있습니다. Claude는 여전히 그 Claude이지만, 이제 머리로 "세션 상태표"를 관리하지 않아도 됩니다.

저는 [AI 코딩, CLI와 IDE 중 무엇을 고를까?](https://mp.weixin.qq.com/s/6a3f2U6ZAJa2N7Cp10S01Q)(중국어 글)에서 AI Coding의 새로운 워크플로가 CLI에서 먼저 시험되는 경우가 많다고 언급한 적이 있습니다. Agent View도 그 예입니다. 다만 이것은 "백그라운드 세션 관리자"에 가깝고, 작업을 자동으로 쪼개고 분담하고 충돌을 조율하는 멀티 Agent 오케스트레이션 플랫폼은 아직 아닙니다.

Claude Code가 아직 낯설다면 먼저 아래 두 편을 보세요.

- [《Claude Code 사용 가이드》](https://javaguide.cn/ai-coding/practices/claudecode-tips.html): Sub-Agent 서브 에이전트, 멀티 인스턴스 협업(Multi-Claude), CLAUDE.md 설정 등
- [《Claude Code 핵심 명령어 상세 해설》](https://javaguide.cn/ai-coding/practices/claudecode-commands.html): `/simplify`, `/loop`, `/batch` 등 명령어의 실전 사용법

## Agent View를 여는 방법

Agent View는 현재 Research Preview(연구 프리뷰) 단계이며 Claude Code `v2.1.139` 이상이 필요합니다. 먼저 버전을 확인해 보세요.

```bash
claude --version
```

가장 직접적인 방법은 터미널에서 다음을 실행하는 것입니다.

```bash
claude agents
```

![터미널에서 claude agents를 바로 실행하면 진입할 수 있음](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-agents-list-view.png)

열면 백그라운드 세션마다 한 줄씩 차지합니다. 왼쪽은 상태 아이콘, 가운데는 세션 이름과 최근 실행 요약, 오른쪽은 실행 시간입니다. 세션은 기본적으로 상태별로 묶이며, 사용자가 처리해야 하는 세션이 앞에 놓입니다.

이미 열려 있는 일반 Claude Code 세션은 자동으로 여기에 나타나지 않습니다. 현재 세션을 백그라운드로 보내려면 다음을 입력하면 됩니다.

```text
/bg
```

입력창이 비어 있을 때 왼쪽 방향키 `←`를 눌러도 됩니다. 두 방법 모두 세션을 백그라운드로 분리할 뿐 작업을 끝내지는 않습니다. 이후 방향키로 세션을 선택하고 `Enter`나 `→`를 누르면 전체 대화로 다시 들어갈 수 있습니다.

![지정한 Agent 세션으로 진입](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/enter-agent-session.png)

## 노란색을 먼저, 빨간색은 그다음

Agent View를 열면 저는 보통 먼저 왼쪽의 상태 아이콘을 쭉 훑어봅니다. 세션 이름보다 이쪽이 더 볼 가치가 있는데, 어디에 개입해야 하는지를 바로 알려 주기 때문입니다.

![Claude Code Agent View](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-agents-list-view-20260518102539932.png)

| 상태          | 화면 표시 | 처리 방법                                              |
| ------------- | --------- | ------------------------------------------------------ |
| `Needs Input` | 노란색    | 답변, 권한 확인, 로그인 작업을 기다리는 중이므로 우선 처리 |
| `Working`     | 애니메이션 | 아직 도구를 호출하거나 응답을 생성하는 중이므로 두어도 됨  |
| `Completed`   | 초록색    | 작업이 정상 종료됨. 이어서 Diff, 테스트, 실행 결과를 확인  |
| `Failed`      | 빨간색    | 실행 중 오류 발생. 요약이나 로그를 열어 원인을 찾음        |
| `Idle`        | 어두워짐  | 현재 작업이 없으며 계속 메시지를 보낼 수 있음              |
| `Stopped`     | 회색      | 세션이 수동으로 중지되었거나 프로세스가 외부에서 종료됨    |

오해하기 쉬운 부분이 하나 있습니다. 화면의 `Completed` 그룹은 실패했거나 중지된 세션도 함께 담기 때문에, 그룹 이름이 모든 작업이 성공했다는 뜻은 아닙니다. 정말 완료되었는지는 아이콘 색과 실행 결과를 봐야 합니다.

가장 유용한 것은 노란색입니다. 예전에는 어떤 세션이 아직 돌고 있다고 생각했는데, 돌아가 보니 "이 명령을 실행해도 될까요?" 하는 질문에서 한참 전부터 저를 기다리고 있었던 적이 있습니다. 이제는 노란색이 보이면 처리하고, 노란색이 없으면 다른 일을 먼저 합니다.

## 전환하지 않고도 답할 수 있다

세션을 선택하고 스페이스 키 `Space`를 누르면 하단에 Peek Panel이 떠서 가장 최근 출력이나 Claude가 기다리고 있는 질문을 보여 줍니다.

![Agent View에서 세션을 선택하고 스페이스 키를 누르면 Peek Panel이 표시됨](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/peek-panel-reply.png)

"이 파일을 수정해도 될까요?"나 "테스트를 계속 돌릴까요?" 같은 질문을 확인하는 정도라면 패널에서 바로 답하면 됩니다. 세션은 메시지를 받으면 계속 실행되므로 전체 대화로 들어갈 필요가 없습니다.

예전에는 먼저 해당 터미널 탭을 찾아 무엇을 기다리는지 보고, 답한 뒤 다시 돌아와야 했습니다. 이제는 스페이스 한 번으로 처리할 수 있어서, 이런 작은 부분이 오래 쓸수록 편합니다.

전체 컨텍스트를 보려면 `Enter`나 `→`로 세션에 들어가고, 다 본 뒤에는 `←`로 Agent View로 돌아옵니다.

단축키는 따로 외울 필요가 없습니다. 화면 하단에 안내가 표시되고, `?`를 누르면 전체 목록도 볼 수 있습니다. 일상적으로 자주 쓰는 것은 주로 다음과 같습니다.

| 단축키            | 기능                                                  |
| ----------------- | ----------------------------------------------------- |
| `↑` / `↓`         | 세션 목록에서 이동                                    |
| `Space`           | Peek Panel 열기 또는 닫기                             |
| `Enter`           | 세션에 진입하거나, 입력창에 내용이 있으면 작업을 디스패치 |
| `Shift+Enter`     | 작업을 디스패치하고 즉시 새 세션으로 진입             |
| `Alt+1` ~ `Alt+9` | N번째 세션으로 바로 진입                              |
| `Ctrl+T`          | 현재 세션을 상단에 고정하거나 고정 해제               |
| `Ctrl+R`          | 현재 세션 이름 변경                                   |
| `Ctrl+X`          | 세션 중지. 2초 안에 한 번 더 누르면 삭제              |

`Ctrl+X`를 연속으로 두 번 누르는 것은 신중해야 합니다. 세션이 Claude Code가 자동으로 만든 Worktree를 사용 중이라면, 세션을 삭제할 때 안에 있는 아직 커밋하지 않은 수정 사항도 함께 삭제될 수 있습니다.

## 작업을 백그라운드로 던져 두기

기존 세션에서 `/bg`를 입력하면 현재 작업을 바로 백그라운드로 보낼 수 있습니다.

```text
/bg
```

현재 세션을 백그라운드화한 뒤 Agent View로 돌아갑니다.

![/bg로 작업을 백그라운드에서 실행](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/bg-background-session.png)

지시를 하나 덧붙인 다음 백그라운드로 보낼 수도 있습니다.

```text
/bg 테스트를 끝까지 돌리고 실패한 케이스를 수정해 줘
```

작업이 아직 시작되지 않았다면 Shell에서 바로 백그라운드 세션을 만드는 편이 더 간편합니다.

```bash
claude --bg "auth 모듈의 실패하는 단위 테스트를 모두 통과할 때까지 수정해 줘"
```

이렇게 "시간은 걸리지만 내내 지켜볼 필요는 없는" 작업은 백그라운드에 맡기기에 좋습니다.

- 실패한 테스트 묶음 전체를 돌리고 수정 시도하기
- 특정 모듈의 타입 오류 점검하기
- 문서 일괄 정리하기
- PR 코멘트를 분석하고 수정 제안하기
- 여러 저장소에 동시에 소규모 변경 적용하기

Mitchell Hashimoto(HashiCorp 공동 창업자, Ghostty 작성자)는 [My AI Adoption Journey](https://mitchellh.com/writing/my-ai-adoption-journey)에서 꽤 흥미로운 습관을 공유했습니다. 매일 마지막 30분 동안 심층 조사, 모호한 아이디어 탐색, Issue와 PR 분류를 Agent에게 맡기고, 다음 날 출근해서 곧바로 결과를 확인한다는 것입니다.

그의 서술도 꽤 절제되어 있습니다. 이상적인 상태는 항상 Agent가 유용한 일을 처리하고 있는 것이지만, 실제로는 근무 시간의 약 10%~20%만 그렇게 할 수 있고 보통은 Agent를 하나만 돌린다고 합니다. 이 비율이 오히려 일상적인 개발에 더 가까우며, "병렬"을 위해 억지로 작업을 한 줄 만들어 낼 필요는 없습니다.

## Shell 명령어

Agent View를 열고 싶지 않다면 Shell에서 직접 백그라운드 세션을 관리할 수도 있습니다.

```bash
claude agents          # Agent View 열기

claude attach <id>     # 지정한 세션으로 전환

claude logs <id>       # 지정한 세션의 최근 출력 표시

claude stop <id>       # 세션 중지. claude kill도 사용 가능

claude respawn <id>    # 지정한 세션 재시작(대화 기록 유지)

claude respawn --all   # 실행 중인 모든 백그라운드 세션 재시작

claude rm <id>         # 목록에서 세션 제거
```

이 중 제가 비교적 적게 쓰지만 오해하기 쉬운 것이 `respawn`입니다.

```bash
claude respawn <id>
```

지정한 Session을 재시작하며 기존 대화 기록은 그대로 남습니다. Claude Code를 업데이트한 뒤 어떤 백그라운드 세션이 새 버전을 쓰게 하고 싶을 때나 세션 프로세스가 비정상 종료됐을 때 사용할 수 있습니다.

`respawn`은 Context Reset이 아니며, 깨끗한 컨텍스트를 만들어 주지도 않습니다. 기존 세션이 이미 관련 없는 로그와 낡은 방안으로 가득 찼다면 프로세스를 재시작해도 컨텍스트 오염은 해결되지 않습니다. 이럴 때는 세션을 새로 열고 검토를 마친 작업 요약을 가져가는 편이 더 안전합니다.

또한 `claude rm <id>`는 주로 백그라운드 목록에서 세션을 제거하는 명령입니다. 대화 기록은 로컬에 그대로 남아 있어 `claude --resume`으로 찾을 수 있고, Claude Code가 자동으로 만든 Worktree는 안전하다고 확인된 경우에만 함께 정리됩니다.

## Agent View에서 바로 작업 디스패치하기

Agent View 하단에는 입력창이 있습니다. 작업을 입력하고 `Enter`를 누르면 새 백그라운드 Session이 만들어지고, 작업을 하나 더 입력하면 이전 세션에 질문을 덧붙이는 것이 아니라 또 새 Session이 만들어집니다. 기존 세션에 정보를 보충하려면 Peek Panel로 답하거나 먼저 그 세션에 들어가야 합니다.

입력창은 몇 가지 특수한 작성 방식도 지원합니다.

| 입력 형식               | 효과                                                         |
| ----------------------- | ------------------------------------------------------------ |
| `<agent-name> <prompt>` | 첫 단어가 사용자 정의 Subagent와 일치하면 그것을 메인 Agent로 사용 |
| `@<agent-name>`         | Prompt 안에서 사용자 정의 Subagent를 지정                    |
| `@<repo>`               | 다른 저장소나 디렉터리를 선택해 그곳에서 세션을 시작         |
| `/<command>`            | 디스패치 가능한 Skill이나 명령어를 검색해 사용               |
| `! <command>`           | 모델을 호출하지 않고 백그라운드 Shell 작업을 바로 시작       |
| `#<number>` 또는 PR URL | 기존 세션이 해당 PR을 처리 중이면 원래 세션을 바로 선택      |

사용자 정의 Subagent는 보통 프로젝트의 `.claude/agents/`나 사용자 디렉터리의 `~/.claude/agents/` 아래에 둡니다. 코드 리뷰, 테스트 분석처럼 반복되는 작업에 전용 Agent를 준비해 두면 디스패치할 때마다 도구와 경계를 다시 설명하지 않아도 됩니다.

`#<number>`와 PR URL도 꽤 실용적입니다. 이미 같은 PR을 처리하는 Session이 있으면 Agent View가 원래 세션을 선택해 주므로 두 세션이 중복으로 수정하는 일을 피할 수 있습니다.

Skills 사용법은 [추천 Skills 6가지](https://mp.weixin.qq.com/s/55YhKrMAHsbrAgf4P2ezRA)(중국어 글)와 [Agent Skills 만 자 상세 해설](https://mp.weixin.qq.com/s/5iaTBH12VTH55jYwo4wmwA)(중국어 글)을 이어서 보세요.

## 어떤 상황에 쓰기 좋을까

작업을 Agent View에 넣을지 판단할 때 저는 주로 두 가지를 봅니다. 나를 떠나 독립적으로 잠시 진행할 수 있는지, 그리고 돌아온 뒤 Diff, 테스트, 로그로 검수할 수 있는지입니다. 두 가지를 모두 만족하면 백그라운드에 두는 편이 보통 마음이 편합니다.

### 서로 의존하지 않는 작은 일 여러 개를 동시에 처리

예를 들어 작은 요구사항이 5개 있다면 각각 5개의 Session에 맡길 수 있습니다. 하나는 테스트를 고치고, 하나는 타입 오류를 찾고, 하나는 문서를 정리하고, 나머지 둘은 서로 무관한 버그를 처리하는 식입니다. 작업을 내보낸 뒤에는 먼저 제 일을 하다가, 돌아와서 상태를 봅니다. 노란색은 먼저 답하고, 빨간색은 로그를 확인하고, 초록색은 모아서 검수합니다.

전제는 이 작업들이 정말로 분리될 수 있어야 한다는 것입니다. 다섯 개의 Session이 같은 파일들을 동시에 수정하면 Worktree로 격리하더라도 결국 구현 충돌과 중복 수정을 처리해야 합니다. 아낀 시간을 코드 병합에 다시 쓰게 될 가능성이 큽니다.

[Nicholas Carlini의 C 컴파일러 실험](https://www.anthropic.com/engineering/building-c-compiler)은 병렬 규모를 완전히 다른 수준으로 끌어올렸습니다. Claude Opus 4.6 인스턴스 16개가 2주 동안 거의 2000개의 Claude Code Session을 돌려 약 10만 줄의 코드를 만들었고, 비용은 2만 달러에 가까웠습니다. 이 실험은 Agent Teams와 사용자 정의 실행 프레임워크를 사용했으며 Agent View의 기능을 보여 주는 사례는 아닙니다.

일상 개발에 가져올 만한 것은 작업 분할, 역할 분담, 테스트 제약입니다. 이런 준비 없이 Session을 더 많이 여는 것은 충돌을 더 빨리 만들어 낼 뿐입니다. `/simplify`와 `/batch` 등 병렬 워크플로의 구체적인 사용법은 [《Claude Code 핵심 명령어 상세 해설》](https://javaguide.cn/ai-coding/practices/claudecode-commands.html)에서 볼 수 있습니다.

### 기다려야 하는 CI, 테스트, PR

CI, 통합 테스트, PR Review는 외부 결과를 기다려야 하는 경우가 많습니다. Session을 계속 전면에 두면 몇 분마다 자꾸 들여다보게 되지만, 백그라운드에 두면 상태가 노란색이나 빨간색으로 바뀌거나 완료된 뒤에 돌아와서 처리하면 됩니다.

일정 간격으로 CI를 확인하려면 `/loop`를 쓸 수 있고, "테스트가 모두 통과할 때까지 계속 수정"처럼 작업에 명확한 종료 조건이 있다면 `/goal`이 더 적합합니다. Agent View는 Session 상태를 보여 주는 역할만 하며, 실제 주기적 점검과 지속 실행은 여전히 이 명령어들이 수행합니다.

[Stripe의 Minions](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents)는 이 흐름을 이미 내부 시스템으로 만들었습니다. 개발자가 Slack에서 작업을 디스패치하면 Agent가 코딩, 검증, PR 생성을 맡고, 매주 1000개가 넘는 이런 PR이 머지되며, 코드는 여전히 사람이 리뷰합니다. Minions와 Agent View는 별개의 시스템이지만 둘 다 테스트, CI, Code Review를 피해 갈 수 없습니다. 이런 단계가 빠지면 목록에 초록색이 표시되어도 코드를 바로 머지해도 된다는 뜻은 아닙니다.

### 멀티 저장소 병렬

`@<repo>`로 작업을 다른 저장소나 디렉터리에 디스패치할 수 있습니다. 한 Session은 백엔드 API를 고치고, 하나는 프론트엔드 페이지를 고치고, 또 하나는 문서를 업데이트하더라도 상태가 한 목록에 있어서 터미널 창 여러 묶음을 따로 관리하지 않아도 됩니다.

Git 저장소에서는 백그라운드 Session이 처음 파일을 수정하려 할 때 Claude Code가 기본적으로 이를 `.claude/worktrees/` 아래의 독립된 Worktree로 옮겨, 여러 Session이 같은 작업 영역에 직접 쓰는 것을 막습니다. Git이 아닌 디렉터리이거나, 이미 Worktree 안에 있거나, 프로젝트에서 백그라운드 Worktree 격리를 껐다면 동작이 달라집니다.

프론트엔드와 백엔드 작업이 같은 API 약속에 의존한다면, 먼저 요청 파라미터, 응답 구조, 인수 기준을 정해 두는 것이 좋습니다. Agent View는 두 Session 사이에서 이런 변경 사항을 대신 동기화해 주지 않습니다.

## 억지로 쓰지 말아야 할 상황

### 여러 작업이 자주 동기화되어야 할 때

각 Session은 자신만의 컨텍스트를 가지며 사용자에게만 진행 상황을 보고합니다. 한 Session이 방금 API를 고쳐도 다른 Session은 자동으로 알지 못하고, 두 Session이 같은 핵심 모듈을 동시에 조정해도 누가 맡을지 알아서 상의하지 않습니다.

임시 자료 조사나 테스트 실행 같은 곁가지 작업은 Subagent에게 맡길 수 있고, 여러 Agent가 작업 목록을 공유하며 서로 통신해야 한다면 Agent Teams를 고려할 수 있습니다. Agent View는 사람이 독립적인 작업을 배분하고 결과를 한꺼번에 점검하는 경우에 더 적합합니다.

병렬 Session은 구독 한도도 각각 소모합니다. 작업을 많이 열수록 Token 소모와 한도 도달 속도도 빨라집니다. 몇 가지 일이 원래 서로를 기다려야 한다면 직렬로 처리하는 편이 더 간단할 수 있습니다.

### 작업이 로컬 머신을 벗어나 계속 실행되어야 할 때

백그라운드 Session은 로컬의 Supervisor 프로세스가 관리합니다. Agent View, Shell, 터미널 창을 닫아도 작업은 계속될 수 있고, 머신이 절전 상태가 되면 Session이 보존되었다가 깨어난 뒤 다시 연결됩니다.

종료나 재부팅을 하면 실행 중이던 작업은 멈춥니다. 다음에 Agent View를 열면 이런 Session은 실패로 표시되며, 진입하거나 미리 보거나 답한 뒤에는 원래 대화를 이어서 진행할 수 있습니다. 머신이 오프라인이 된 뒤에도 평소처럼 실행되어야 하는 작업은 클라우드 환경에 두어야 합니다. 자세한 내용은 [Agent View 공식 문서](https://code.claude.com/docs/en/agent-view)를 참고하세요.

여러 병렬 방식의 차이를 더 알고 싶다면 [Claude Code 병렬 Agent 공식 설명](https://code.claude.com/docs/en/agents), [《컨텍스트 엔지니어링 실전 가이드》](https://javaguide.cn/ai/agent/context-engineering.html), [《Harness Engineering》](https://javaguide.cn/ai/agent/harness-engineering.html)을 보세요.

## Research Preview 기간에는 프로세스를 못 박지 말자

Agent View는 아직 Research Preview 단계여서 화면, 상태 그룹, 단축키가 모두 바뀔 수 있습니다. 팀 프로세스에 연결하려 한다면 Claude Code를 업그레이드한 뒤 공식 문서를 한 번 확인하고, 현재의 단축키를 장기 규범에 못 박지 않는 것이 좋습니다.

당분간 쓰고 싶지 않다면 `.claude/settings.json`에서 끌 수 있습니다.

```json
{
  "disableAgentView": true
}
```

## 정리

저는 Agent View를 Claude Code의 작업 패널로 이해하고 싶습니다. 터미널 곳곳에 흩어진 백그라운드 Session을 한 목록에 모아 어느 것이 아직 실행 중이고, 어느 것이 답을 기다리고 있고, 어느 것이 검수할 준비가 되었는지 알려 줍니다.

작업을 어떻게 나눌지, 여러 Agent를 어떻게 동기화할지, 최종 결과를 믿을 수 있는지는 여전히 Worktree, 테스트, CI, 그리고 사람이 처리해야 합니다.

저에게 가장 실용적인 변화는 역시 글 첫머리의 그 작은 문제입니다. 더 이상 대여섯 개의 터미널 탭을 뒤져 가며 십여 분째 기다리고 있는 권한 확인을 찾지 않아도 됩니다.
