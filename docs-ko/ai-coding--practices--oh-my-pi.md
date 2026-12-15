---
title: oh-my-pi 오픈소스 터미널 AI 코딩 에이전트 사용기
description: oh-my-pi의 핵심 기능인 Hashline 패치 방식, LSP 및 DAP 통합, 내장 도구, 멀티 모델 라우팅, 설치와 설정, 사용 팁을 소개합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: oh-my-pi,omp,AI 코딩,터미널 AI 코딩 에이전트,Claude Code 대안,OpenCode,Codex CLI,Hashline,LSP,DAP,멀티 모델 라우팅
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/oh-my-pi.md

알리바바에 다니는 지인에게 확인해 보니, 7월 10일부터 알리바바가 Claude Code를 고위험 소프트웨어 목록에 올리고, 내부 직원에게는 대체재로 Qoder를 쓰도록 권장한다고 합니다.

이 이야기는 더 길게 하지 않겠습니다.

A사가 종종 못된 짓을 하긴 하지만, Claude 모델과 Claude Code가 잘 만들어진 것은 사실입니다. 비슷한 제품과 비교해도 여전히 가장 안정적입니다. 어쨌든 상업 프로젝트이고 팀원 모두가 실력자들이라 제품 출시 속도도 매우 빠릅니다.

비슷한 유형의 프로젝트 중 이름이 알려진 것으로는 OpenCode, Codex CLI, Cline, Trae, Qoder가 있고, 예전의 DeepSeek TUI는 나중에 CodeWhale로 이름이 바뀌기도 했습니다.

며칠 전 단톡방에서 한 분이 **oh-my-pi**의 GitHub 링크를 던져 주면서, 요즘 써 보니 꽤 편하다고 했습니다.

저도 처음에는 크게 신경 쓰지 않았습니다. 속으로는 이런 생각이었습니다. **또 하나의 터미널 Agent? Claude Code, OpenCode, Codex CLI와 뭐가 다르지?**

며칠 써 보고 나니 생각이 바뀌었습니다.

## 어떤 도구인가요

oh-my-pi는 오픈소스 터미널 AI 코딩 에이전트입니다.

설치에 성공한 뒤 프로젝트 디렉터리에서 `omp` 명령을 실행하면, 코드를 읽고, 코드를 고치고, 명령을 실행하고, 에러를 설명하고, 커밋 메시지를 생성하게 할 수 있습니다.

이 점은 Claude Code, Codex CLI 같은 도구들과 비슷합니다.

차이는 주로 **도구 계층**에 있습니다.

LSP, DAP, Hashline, browser, GitHub, 하위 Agent, 멀티 모델 라우팅 같은 것들을 모두 터미널 안에 넣어 두었습니다.

예를 들어 함수 이름을 바꿀 때 언어 서버로 참조를 조회할 수 있어 `grep`으로 억지 추측하는 일이 줄어듭니다. 크래시를 디버깅할 때는 디버거에 들어가 스택 프레임과 변수를 볼 수 있습니다. PR을 볼 때도 PR을 읽을 수 있는 리소스의 한 종류로 취급할 수 있습니다.

아주 주관적인 소소한 점도 있는데, 터미널 UI가 제 취향에 꽤 잘 맞습니다.

핵심 기능이라고 할 수는 없지만, 하루 종일 터미널을 보며 일하는 사람이라면 화면이 눈에 편한 것이 기분에 정말 영향을 준다는 것을 아실 겁니다.

## Hashline

많은 Agent가 파일을 수정하는 방식은 여전히 `old_string -> new_string`입니다.

먼저 파일의 일부를 읽고, 모델이 그 원문을 그대로 다시 써서 보여 주면, 도구가 그 원문으로 매칭해서 치환합니다.

이 방식의 문제는 다들 겪어 보셨을 겁니다.

공백 하나가 모자라거나, 줄바꿈이 하나 더 있거나, 들여쓰기가 조금만 달라도 패치가 위치를 찾지 못합니다. 더 골치 아픈 것은 방금 파일을 직접 수정했는데 모델이 옛 컨텍스트로 계속 수정하는 경우입니다. 새 내용과 옛 내용이 섞이면 파일이 그대로 엉망이 됩니다.

oh-my-pi의 `edit` 도구에는 **Hashline**이라는 것이 있습니다.

`@oh-my-pi/hashline`은 이것을 compact, line-anchored patch language라고 설명합니다. 대략 파일을 읽을 때 각 줄에 내용 hash가 붙고, 모델이 파일을 수정할 때는 이 hash를 기준으로 수정하므로 원문 전체를 다시 쓰는 일이 줄어든다는 뜻입니다.

![oh-my-pi Hashline 공식 설명 스크린샷](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-hashline-doc.png)

파일이 중간에 바뀌어 hash가 맞지 않으면 패치는 먼저 거부됩니다.

이것은 단지 patch를 짧게 쓰기 위한 것이 아니라, 안정적인 위치 지정과 검증이라는 한 겹이 더해진다는 점이 더 중요합니다. 모델이 원문을 한 글자도 틀리지 않고 영원히 외울 수는 없으므로, 도구 계층에서 먼저 안전장치를 하나 두는 것입니다.

공식 benchmark에서는 Grok 4 Fast가 같은 유형의 작업에서 출력 토큰이 61% 줄었다고 언급합니다. 이 수치는 제가 재현해 보지 않았으므로 프로젝트 측 주장으로만 받아들이고 추세만 참고하면 됩니다.

토큰을 아끼는 것보다 저는 잘못된 패치를 빨리 차단할 수 있는지가 더 중요합니다. 실제 프로젝트에서 쓸 때는 엉뚱한 수정이 한 번 줄어드는 것이 수백 토큰이 줄어드는 것보다 중요합니다.

## IDE와 가장 닮은 부분

oh-my-pi가 IDE와 가장 닮은 부분은 LSP와 DAP라는 IDE의 대표 기능 두 가지를 Agent의 도구 표면에 직접 연결했다는 점입니다.

공식 문서는 이를 두 종류로 나눕니다.

- `lsp`는 diagnostics, navigation, symbols, renames, code actions, raw requests를 담당합니다.
- `debug`는 DAP 세션의 breakpoints, stepping, threads, stack, variables를 담당합니다.

이 두 용어는 다소 저수준으로 들리지만, 일상적인 코딩에 대입해 보면 이해하기 쉽습니다.

**LSP는 코드 구조가 무엇인지에 답합니다.** 예를 들어 함수가 어디에 정의되어 있는지, 어디에서 참조되는지, 현재 파일에 어떤 진단이 있는지, 어떤 이름 변경이 어떤 import와 re-export에 영향을 주는지 같은 것들입니다.

예전에 Agent가 함수 이름을 바꾸려면 대개 먼저 `grep`을 하고, 모델이 그 결과가 같은 심볼인지 판단하게 해야 했습니다. 이 과정에서는 주석, 문자열, 같은 이름의 변수가 섞여 들어가기 쉽고, 특히 TypeScript 프로젝트에서는 barrel export, 경로 별칭, 재export가 많아지면 단순 텍스트 검색으로는 부족해지기 시작합니다.

LSP의 rename, references, diagnostics를 거칠 수 있다면, 적어도 언어 서버가 보는 코드 관계를 얻게 됩니다. 모델이 여전히 잘못 판단할 수는 있지만, 완전히 텍스트 밖에서 추측하는 것은 아니게 됩니다.

저에게는 이 점이 꽤 중요합니다.

Agent에게 코드를 쓰게 할 때 가장 걱정되는 것은 호출 관계를 그럴듯하게 추측하고, 틀렸는데도 계속 아래로 코드를 써 내려가는 일입니다. LSP는 적어도 IDE에 더 가까운 지도를 쥐여 줍니다.

**DAP는 다른 일을 담당합니다. 바로 런타임입니다.**

예전에 Agent에게 디버깅을 시키면 로그 추가, 실행, 출력 확인, 다시 로그 추가라는 패턴으로 빠지기 쉬웠습니다. 이 방법도 물론 쓸모가 있지만, native 크래시, Go 서비스 hang, Python 프로세스 정지 같은 문제에서는 로그만으로는 매우 느립니다.

DAP가 있으면 적어도 중단점을 걸고, 한 단계씩 실행하고, 스레드와 호출 스택을 보고, 변수를 읽을 수 있습니다. 여기서 얻는 것은 텍스트 매칭 결과가 아니라 런타임 상태입니다.

물론 그렇다고 해서 버그를 반드시 고칠 수 있다는 뜻은 아닙니다. 다만 디버깅할 때 보는 대상이 실제 개발자가 볼 것에 가까워지기 시작했습니다. 먼저 어디서 멈췄는지 보고, 그다음 변수가 어떻게 변하는지 보고, 마지막에 패치를 어떻게 쓸지 정하는 것입니다.

그래서 저는 이 부분을 "터미널 안의 IDE 기능"으로 이해하고 싶습니다. 뒤에 나오는 도구의 개수와는 같은 차원이 아닙니다.

뒤에 나오는 `eval`, `task`, `browser`, `github` 등은 Agent 작업대에 가깝고, LSP와 DAP야말로 IDE와 가장 닮은 핵심입니다.

## 도구가 매우 풍부합니다

대부분의 Agent는 내장 도구가 비교적 절제되어 있습니다. 파일 읽기, 텍스트 검색, 파일 수정, 명령 실행 정도입니다. 더 무거운 일은 보통 MCP server에 맡깁니다.

omp는 다른 길을 갑니다. 내장 도구가 총 32개로, 조금 무거워 보이지만 꽤 대표적인 도구도 몇 개 있습니다.

먼저 `eval`입니다. 상주하는 Python 커널과 Bun JS 커널을 내장하고 있으며, 한 번 실행하고 버리는 일회성 샌드박스가 아닙니다. 더 중요한 것은 이 두 커널이 거꾸로 omp 자신의 도구, 예를 들어 `read`, `search`, `task`를 호출할 수 있다는 점입니다. Agent는 Python cell에서 CSV를 읽고, JavaScript cell로 넘어가 데이터를 처리할 수 있으며, 그 과정에서 세션을 떠날 필요가 없습니다.

현재의 멀티 Agent 조율 도구는 `task`, `hub`, `todo`, `ask`이고, 옛 자료에 나오는 `task` / `irc`가 아닙니다. `task`는 하위 Agent를 fan-out하는 역할로, 각 worker는 자신만의 도구 표면을 쓰거나 별도의 worktree로 격리될 수 있습니다. `hub`는 live Agent 간의 협업과 메시지에, `todo`는 작업 상태 관리에, `ask`는 구조화된 질문을 던지는 데 쓰입니다. 구체적인 필드는 변화가 빠르므로 현재의 도구 설명을 기준으로 하세요.

`browser`는 Puppeteer 기반이고 stealth 관련 처리도 제공하며, CDP를 통해 Electron 앱을 구동할 수 있습니다. Stealth는 흔한 자동화 특징 일부를 줄일 뿐이며, 웹사이트가 이를 일반 사용자로 인식한다는 보장은 없고, 웹사이트 약관, 로그인 제한, 자동화 방지 정책을 우회할 수는 더더욱 없습니다.

`github`는 제가 더 마음에 들어 하는 부분입니다. 모델에게 `gh_issue_view`, `gh_pr_view`, `gh_search` 같은 것들을 더 학습시키지 않고, PR을 파일 시스템 경로처럼 읽게 합니다. `read pr://1428`로 얻는 구조는 `read src/foo.ts`와 같은 발상이고, `search`도 디렉터리를 순회하듯 diff를 순회할 수 있습니다. 이 추상화는 `pr://`, `issue://`, `agent://`, `skill://`, `rule://`, `conflict://` 등의 내부 scheme으로도 확장됩니다.

JavaGuide의 issue 하나로 시험해 봤습니다. 먼저 issue를 읽고, 저장소에서 해당 Markdown을 찾은 다음, 이미지 링크를 따라 계속 읽어 나갔습니다.

![oh-my-pi가 GitHub issue를 읽고 저장소 파일을 추적하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-github-issue-read.png)

`advisor`라는 것도 있는데, reviewer 모델을 하나 붙일 수 있습니다. 매 턴마다 주 Agent의 출력을 보고, 알림을 inline으로 주입해 줍니다. 자신만의 컨텍스트와 자신만의 모델로 돌아가며, 주 Agent가 놓친 것을 찾아내는 데 특화되어 있습니다. 옆에 트집만 잡는 사람이 앉아 있는 것 같은 설계입니다.

이 도구들은 하나하나 보면 모두 새롭지는 않을 수 있지만, 같은 도구 표면에 놓이니 조금 다릅니다. 로컬 파일을 읽는 것, PR을 읽는 것, 하위 Agent의 결과를 읽는 것을 가능한 한 "리소스 읽기"라는 하나의 동작으로 수렴시켜서, 모델이 이상한 인터페이스를 잔뜩 배울 필요가 없습니다.

하지만 도구가 많다는 것은 반대편의 면도 있습니다. 라우팅 계층이 더 복잡해지고 도구를 잘못 호출할 가능성도 커집니다. 그래서 처음부터 전부 설정하는 것은 권하지 않습니다.

멀티 모델, 멀티 도구, 멀티 메모리는 듣기엔 신나지만 설정, 비용, 권한도 함께 따라옵니다. 특히 `bash`, `write`, `edit`, `browser`, `github`, `ssh` 같은 도구는 켜기 전에 그것이 무엇에 접근할 수 있는지 잘 생각해 보는 것이 좋습니다.

일부 도구는 기본적으로 꺼져 있고 목록은 버전에 따라 바뀌므로, 글에서 고정된 목록을 관리하지 말고 현재의 `/tools`나 도움말 정보를 직접 확인하길 권합니다.

도구 표면을 정말 좁히고 싶다면 `--tools read,edit,bash,...`로 일부만 노출할 수 있습니다. 현재 숨겨진 기능은 `xd://` 리소스 탐색 메커니즘을 통해 필요할 때 노출되며, 옛 자료에 나오는 `search_tool_bm25`는 더 이상 쓰지 않습니다.

이 기본 정책은 옳습니다. 터미널 Agent에서 가장 골치 아픈 점은 기능이 부족한 것이 아니라, 권한을 너무 많이 준 뒤 자신도 어디까지 접근할 수 있는지 기억하지 못하게 되는 경우인 때가 많습니다.

## 멀티 모델 제공자와 역할 라우팅

모델 목록이 이렇게 많을 줄은 처음에는 생각하지 못했습니다.

OpenAI, Anthropic, Gemini처럼 해외에서 유명한 세 곳뿐 아니라, Cursor, Copilot, Kimi Code, Moonshot, Tongyi, Qwen Portal, GLM, 샤오미 MiMo, Qianfan 같은 코딩 구독도 보이고, 로컬 모델 쪽으로는 Ollama, LM Studio, llama.cpp, vLLM, LiteLLM 등도 있습니다.

또한 5가지 역할 라우팅 `default`, `smol`, `slow`, `plan`, `commit`을 지원합니다.

저는 `default`를 주력 모델로 두고, 평소 코드를 읽고, 고치고, 질문하는 것은 우선 이것으로 처리합니다. `smol`은 하위 Agent에게 파일을 일괄 조회하거나 정보를 훑는 것 같은 잔일을 맡기는 데 더 적합하며, 더 저렴하고 빠르기만 하면 되고 복잡한 판단은 기대하지 않습니다.

정말 아키텍처 판단, 어려운 버그, 긴 컨텍스트 추론을 만나면 그때 `slow`에 더 강하고 더 비싼 모델을 올립니다. `plan`은 어떤 파일 몇 개를 고칠지, 단계를 어떻게 나눌지 먼저 생각하는 데 쓰고, `commit`은 changelog, 커밋 메시지처럼 정해진 형식의 글쓰기 작업에 남겨 둡니다.

![oh-my-pi 모델 패널에서 같은 모델을 서로 다른 역할로 설정하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-model-role-actions.png)

이렇게 하면 일상 대화, 하위 Agent, 심층 추론, 계획, 커밋 메시지를 하나의 모델에 몰아넣지 않아도 됩니다. 이것은 비용과 품질을 분리하는 방식에 가깝고, 모델 자체가 없던 힘이 생기는 것은 아닙니다. 메인 세션에서 `Ctrl+P`를 누르면 돌아가며 전환되고, `/model`로 수동 전환할 수도 있습니다.

저는 처음부터 이것들을 전부 설정하지는 않을 것입니다. 먼저 `default`를 안정적으로 돌리고 나서 `smol`과 `slow`를 고려하세요. fallback chain, 경로별 모델 scope 지정, 다중 key 순환 같은 것들은 좋아 보이지만, 첫날부터 전부 켜면 문제가 생겼을 때 어느 계층이 이상한지 판단하기 어렵습니다.

## 시작하는 방법

설치는 명령 한 줄이면 되어서 아주 간단합니다.

macOS / Linux:

```sh
curl -fsSL https://omp.sh/install | sh
```

Homebrew:

```sh
brew install can1357/tap/omp
```

Bun:

```sh
bun install -g @oh-my-pi/pi-coding-agent
```

Windows PowerShell:

```powershell
irm https://omp.sh/install.ps1 | iex
```

프로젝트는 `bun >= 1.3.14`를 요구하며, 저장소 루트의 `package.json`에도 `packageManager: bun@1.3.14`라고 적혀 있습니다. Bun으로 설치한다면 먼저 버전을 확인해서 환경 문제로 막히지 않게 하세요.

설치한 뒤에는 그다지 중요하지 않은 프로젝트에서 시험해 보면 됩니다.

```sh
cd your-project
omp
```

처음 들어가면 바로 채팅이 시작되지 않고, 먼저 setup을 하게 합니다.

우선 로그인할 provider를 고릅니다. 여러 개를 연결할 수 있고, ChatGPT Plus/Pro, Anthropic, Z.AI, Kimi Code, OpenRouter, Copilot, Cursor 등이 모두 나열됩니다. 이미 환경 변수를 설정해 둔 provider는 바로 logged in으로 표시됩니다.

![oh-my-pi 첫 실행 시 모델 provider 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-setup-provider-login-kimi.png)

![Kimi Code 멤버십 혜택 페이지](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-kimi-code-home.png)

그다음 Web search로 넘어가, `web_search` 도구가 우선적으로 사용할 검색 백엔드를 고릅니다. 현재 프로젝트는 약 25개의 백엔드로 확장되어 있어서 이름을 고정 목록으로 적으면 금방 낡습니다. `Auto`를 고르면 이미 설정된 백엔드 중에서 선택되고, 수동 모드는 현재 Setup 페이지를 기준으로 하세요.

![oh-my-pi 첫 실행 시 Web search provider 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-setup-web-search.png)

이 단계는 오래 고민하지 않아도 됩니다. 처음부터 모든 계정을 연결하는 것보다, 주 모델 하나와 검색 provider 하나를 먼저 동작시키는 편이 더 안정적입니다.

설정을 마치고 메인 화면으로 돌아오니, 제 환경에서는 모델이 이미 선택되어 있었고 왼쪽에 `DeepSeek V4 Flash`가 표시되어 있었습니다.

![oh-my-pi 시작 후 기본 모델이 자동으로 선택된 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-welcome-default-model.png)

처음에는 잠깐 어리둥절했습니다. 방금 DeepSeek을 직접 고르지 않은 것 같은데, 왜 저절로 설정되어 있을까요?

그래서 그냥 물어봤습니다. 설명은 대략 이렇습니다. oh-my-pi에는 내장 모델 카탈로그가 있고, 시작할 때 사용 가능한 자격 증명을 순서대로 찾습니다. 명령줄 인자, `models.yml`, 이전에 `/login`으로 저장한 key / OAuth, 환경 변수, 그리고 몇몇 `.env` 파일이 그 대상입니다. `DEEPSEEK_API_KEY` 같은 변수가 매칭되는 것을 발견하면 해당 provider 아래의 모델을 사용 가능으로 표시하고, 초기 모델을 자동으로 고릅니다.

![oh-my-pi가 모델이 왜 자동으로 설정되는지 설명하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-model-auto-config-reason.png)

나중에 모델을 바꾸고 싶을 때도 재시작할 필요 없이 `/model`을 쓰면 됩니다. 사용 가능한 자격 증명이 있는 모델만 보여 주며, 위쪽에서 provider별로 탭을 전환할 수도 있습니다. 제 환경에서는 DeepSeek, Z.AI, Ollama, LM Studio, llama.cpp 등의 항목이 보였습니다.

![oh-my-pi에서 model 명령으로 모델을 전환하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/oh-my-pi/oh-my-pi-model-switch.png)

현재 버전에 어떤 명령과 인자가 있는지 보려면 바로 다음을 실행하세요.

```sh
omp --help
```

이전에 Claude Code, Codex CLI, Cursor, Windsurf, Gemini, Cline 같은 도구를 써 봤다면, 디스크에 이미 있는 rules, skills, MCP servers도 읽어 옵니다. `.claude`, `.cursor`, `.windsurf`, `.gemini`, `.codex`, `.cline`, `.github/copilot`, `.vscode` 같은 디렉터리가 모두 확인 대상에 들어갑니다.

## 정리

oh-my-pi의 특징은 주로 도구 계층에 집중되어 있습니다. Hashline은 패치 위치 지정의 안정성을 높이고, LSP와 DAP는 코드 구조와 런타임 상태를 제공하며, `github`, `browser`, `task`, `eval` 등의 도구는 서로 다른 리소스를 같은 세션에 연결합니다.

도구가 많다는 것은 권한의 범위도 더 넓다는 뜻입니다. `github`, `browser`, `memory`, `ssh` 등의 기능은 작업별로 하나씩 켜기를 권합니다. 계정, 비공개 메시지, 저장소 쓰기 작업, 원격 호스트가 관련될 때는 먼저 권한 범위, 감사 기록, 서비스 약관을 확인하세요.

이미 터미널 워크플로에 익숙하고 모델, 도구, 권한을 만져 보는 일을 즐기는 사람이라면, 개인 프로젝트 하나로 가지고 놀아 볼 만합니다. 설정이 적고 열자마자 쓸 수 있는 안정적인 도구를 원할 뿐이라면, Claude Code가 여전히 더 마음 편합니다.

oh-my-pi에서 지금 가장 눈길을 끄는 부분은 오픈소스 Agent의 도구 계층을 한 걸음 앞으로 밀어 놓았다는 점입니다. 기능이 많고 야심도 크며 장점도 분명하지만, 신뢰는 조금씩 시험해 가며 쌓아야 합니다.

프로젝트 주소: [https://github.com/can1357/oh-my-pi](https://github.com/can1357/oh-my-pi)

공식 사이트: [https://omp.sh](https://omp.sh)
