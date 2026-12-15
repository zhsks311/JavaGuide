---
title: iTerm2보다 Claude Code/Codex에 잘 맞는 터미널, 저는 Ghostty로 갈아탔습니다
description: Ghostty 터미널의 설치, 설정 파일 위치, 폰트와 테마, Starship, 분할 화면 단축키, Quick Terminal, Shell Integration, SSH, 자주 겪는 문제를 소개합니다. Claude Code와 Codex CLI 사용자가 손에 익는 터미널 작업 환경을 구성하는 데 적합합니다.
category: AI 코딩 팁
tag:
  - Ghostty
  - Claude Code
  - Codex
  - 터미널 도구
head:
  - - meta
    - name: keywords
      content: Ghostty,Ghostty 설치,Ghostty 설정,Ghostty 튜토리얼,Claude Code 터미널,Codex CLI,AI 코딩 터미널,터미널 도구,Starship,Shell Integration
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/ghostty.md

안녕하세요, 샤오 G입니다. 터미널을 iTerm2에서 Ghostty로 바꾼 지 어느새 석 달이 되었습니다.

전반적인 사용감이 꽤 좋아서, 이 글로 공유해 보려 합니다.

Ghostty는 Claude Code가 공식 지정한 터미널은 아니지만, Claude Code 덕분에 크게 유명해진 것은 사실입니다. Claude Code 창시자 Boris Cherny는 팀의 사용 습관을 이야기하면서, 개발팀 프로그래머들이 Ghostty를 매우 좋아한다고 언급했습니다.

![Claude Code 팀이 Ghostty를 좋아한다고 언급한 Boris Cherny](https://oss.javaguide.cn/github/javaguide/ai/coding/boris-ghostty-x.png)

저도 이 이야기를 보았고, 나중에 iTerm2에 질려서 넘어가게 되었습니다.

Claude Code나 Codex CLI를 오래 쓰다 보면 터미널은 작은 작업대가 됩니다. 한쪽에서는 Agent의 출력을 보고, 다른 쪽에서는 테스트를 돌리고, 로그를 보고, Git을 처리합니다. iTerm2로도 물론 가능하지만, 손에 익게 만들려면 폰트, 테마, 단축키, 분할 화면을 설정하는 데 보통 꽤 많은 시간이 듭니다. Ghostty의 장점은 내려받은 상태에서 이미 쓸 만하다는 점이고, 이후에는 자기 습관에 맞게 조금만 미세 조정하면 됩니다.

Ghostty가 하는 일은 터미널 에뮬레이터를 제대로 만드는 것이고, 화려한 기능은 없습니다. AI가 내장되어 있지도 않고, 서버 관리 도구도 아닙니다.

물론 iTerm2, Warp, Kitty 등도 모두 훌륭합니다. 이 글을 보시는 분들이 이런 것으로 논쟁하지 않으셨으면 합니다. 자기가 쓰기에 편한 것이 가장 중요합니다!

![Ghostty 공식 홈페이지](https://oss.javaguide.cn/github/javaguide/ai/coding/ghostty-homepage.png)

## 설치

macOS에서는 Homebrew를 바로 쓰면 됩니다.

```bash
brew install --cask ghostty
```

공식 사이트에서 `.dmg`를 내려받아 Applications로 드래그해도 됩니다. 공식 macOS 패키지는 Ghostty 프로젝트가 서명하고 notarize를 거친 것이며, Homebrew cask도 공식 `.dmg`를 사용합니다.

설치 후 버전을 확인합니다.

```bash
/Applications/Ghostty.app/Contents/MacOS/ghostty +version
```

CLI가 이미 PATH에 들어 있다면 다음과 같이 합니다.

```bash
ghostty +version
```

![Ghostty 버전 확인 출력](https://oss.javaguide.cn/github/javaguide/ai/coding/ghostty-version.png)

> 버전 안내: 이 글의 설정은 제 로컬의 Ghostty 1.3.1(1.3.x 시리즈)을 기준으로 검증했습니다. Ghostty는 업데이트가 꽤 빠르므로, 설정 항목은 로컬에서 `ghostty +show-config --default --docs`로 확인한 내용을 기준으로 하세요. Ghostty 1.4.0에서는 `ghostty +ssh`를 제공할 예정입니다. 아래에서는 1.3.x의 SSH 처리 방식을 그대로 남겨 두었으니, 1.4 사용자는 먼저 [Ghostty SSH 문서](https://ghostty.org/docs/features/ssh)를 보시고 예전 설정을 그대로 베끼지 마세요.

Linux 설치 방법은 배포판에 따라 다릅니다. Arch Linux에서는 바로 다음과 같이 하면 됩니다.

```bash
sudo pacman -S ghostty
```

다른 배포판은 공식 설치 페이지를 먼저 보시기 바랍니다. Ghostty가 공식적으로 직접 배포하는 것은 macOS 사전 빌드 패키지이고, Linux 패키지는 대개 배포판 메인테이너나 커뮤니티가 관리합니다. 업무용 PC나 회사 PC에서는 출처가 불분명한 설치 스크립트를 함부로 실행하지 마세요.

## 먼저 기본값으로 하루 써 보기

사실 아무 설정을 하지 않아도 쓸 수 있고, 대부분의 사용자 요구는 이미 충족합니다.

Ghostty는 기본적으로 JetBrains Mono를 내장하고 있고 Nerd Fonts 기능도 갖추고 있습니다. 대부분의 사람은 폰트를 따로 설정하지 않아도 바로 쓸 수 있습니다.

처음 쓸 때는 수백 줄짜리 설정을 대뜸 복사하지 마세요. 먼저 열어서 하루 써 본 다음, 폰트, 테마, 창 내부 여백, 투명도, 클립보드, Shell Integration, 분할 화면 단축키를 바꿔 나가세요. 터미널 설정이 길어질수록 문제가 생겼을 때 원인을 찾기 어렵습니다. Ghostty를 쓸 만한 이유 중 하나가 바로 설정을 적게 해도 된다는 점입니다.

## 설정 파일은 어디에 있나요?

Ghostty 설정은 그냥 `key = value` 형식입니다. 현재 권장하는 파일 이름은 `config.ghostty`이고, 예전 파일 이름인 `config`도 여전히 읽힙니다. 흔한 경로는 다음과 같습니다.

```text
~/.config/ghostty/config.ghostty
~/.config/ghostty/config
```

macOS에서는 다음 경로도 읽습니다.

```text
~/Library/Application Support/com.mitchellh.ghostty/config.ghostty
~/Library/Application Support/com.mitchellh.ghostty/config
```

두 곳 모두에 설정이 있으면 macOS의 Application Support 경로가 나중에 로드되어, 충돌하는 항목은 앞의 값을 덮어씁니다. 설정이 적용되지 않으면 이것부터 확인하세요.

자주 쓰는 점검 명령은 다음과 같습니다.

```bash
ghostty +list-fonts
ghostty +list-themes
ghostty +list-keybinds --default
ghostty +validate-config
```

설정을 바꾼 뒤에는 macOS에서 `Cmd + Shift + ,`, Linux에서 `Ctrl + Shift + ,`로 다시 로드합니다. 투명도 같은 창 관련 항목은 즉시 반영되지 않을 수 있으니, 변화가 없으면 Ghostty를 재시작하세요.

## 제가 쓰는 최소 설정

먼저 디렉터리를 만듭니다.

```bash
mkdir -p ~/.config/ghostty
```

설정을 편집합니다.

```bash
nano ~/.config/ghostty/config.ghostty
```

다음 내용을 그대로 쓰셔도 됩니다.

```ini
# 폰트
font-family = "JetBrainsMono Nerd Font Mono"
font-size = 14
font-thicken = true
font-thicken-strength = 80
font-codepoint-map = U+2E80-U+9FFF,U+F900-U+FAFF,U+FF00-U+FFEF=PingFang SC

# 테마
theme = Catppuccin Mocha

# 창
window-padding-x = 12
window-padding-y = 10
window-save-state = always
background-opacity = 0.95
background-blur = 20

# 커서와 스크롤
cursor-style = bar
cursor-style-blink = true
scrollback-limit = 10000000
scrollbar = never

# Shell Integration
shell-integration = detect
shell-integration-features = cursor,sudo,title

# macOS
macos-option-as-alt = left
macos-titlebar-style = transparent
macos-titlebar-proxy-icon = hidden

# 분할 화면
split-divider-color = #45475a
unfocused-split-opacity = 0.92

# 클립보드
copy-on-select = false
clipboard-paste-protection = true
clipboard-paste-bracketed-safe = true
```

폰트는 JetBrainsMono Nerd Font Mono를 쓰는데, 주된 이유는 Git 브랜치 기호, Starship prompt, Powerline 아이콘이 네모 칸으로 깨지지 않게 하기 위해서입니다. 설치되어 있지 않다면 다음과 같이 설치합니다.

```bash
brew install --cask font-jetbrains-mono-nerd-font
```

중국어 폰트로 쓰는 `PingFang SC`를 두 번째 `font-family`로 아무렇게나 끼워 넣지 마세요. 주 폰트가 매칭되지 않으면 영문도 중국어 폰트로 떨어져서 자간이 이상해질 수 있습니다. `font-codepoint-map`은 중국어 코드포인트만 `PingFang SC`에 넘기므로 더 안정적입니다.

`copy-on-select = false`는 제 습관입니다. Ghostty는 기본적으로 텍스트를 선택하면 복사되는데, Linux 사용자는 이것을 좋아할 수도 있습니다. macOS에서는 직접 `Cmd + C`를 누르는 쪽이 클립보드가 실수로 덮어쓰이는 것을 막아 주어 더 좋습니다.

`clipboard-paste-protection = true`는 켜 두기를 권합니다. 웹 페이지에서 복사한 여러 줄짜리 명령을 터미널에 붙여 넣을 때는 원래 한 번 더 경고가 나오는 편이 맞습니다.

`scrollback-limit`의 단위는 줄 수가 아니라 바이트입니다. `10000000`은 약 10 MB이며, 분할 화면과 탭마다 따로 계산됩니다.

![Ghostty에 Catppuccin Mocha, JetBrainsMono Nerd Font, Starship을 조합한 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/ghostty-terminal-demo.png)

## 테마

내장 테마를 나열합니다.

```bash
ghostty +list-themes
```

테마를 바꾸는 데는 한 줄이면 충분합니다.

```ini
theme = TokyoNight
```

저는 보통 다음을 씁니다.

```ini
theme = Catppuccin Mocha
```

시스템의 라이트/다크 모드를 따라가게 하려면 다음과 같이 합니다.

```ini
theme = dark:Catppuccin Mocha,light:Catppuccin Latte
```

Ghostty 내장 테마만으로도 충분히 많습니다. 커스텀 테마도 본질적으로는 Ghostty가 로드하는 설정 조각이고 대부분 색만 바꿉니다. 출처가 불분명한 곳에서 내려받았다면 열어서 한 번 훑어보고, 슬쩍 폰트나 투명도, keybind를 바꿔 놓지 않았는지 확인하세요.

## Starship은 선택 사항

Ghostty는 터미널 창, 폰트, 테마, 프로토콜을 담당하고, Starship은 shell prompt를 담당합니다.

prompt를 Catppuccin 스타일과 맞추고 싶다면 다음과 같이 설치할 수 있습니다.

```bash
brew install starship
```

`~/.zshrc` 끝에 다음을 추가합니다.

```bash
command -v starship >/dev/null && eval "$(starship init zsh)"
```

Starship이 실제로 어떤 모듈을 표시하는지 확인하고 싶다면 Git 저장소 안에서 다음을 실행하면 됩니다.

```bash
starship explain
```

![Starship explain이 prompt의 경로, 브랜치, Git 상태를 보여 주는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/starship-explain.png)

처음부터 Starship 모듈을 전부 켜는 것은 권하지 않습니다. 디렉터리, Git 브랜치, Git 상태, 소요 시간이면 충분합니다. Kubernetes, 클라우드 계정, 컨테이너 같은 것은 필요할 때 추가하세요. prompt는 Enter를 칠 때마다 계산해야 하므로 정보가 너무 많으면 오히려 느려집니다.

## 분할 화면과 자주 쓰는 단축키

macOS에서는 먼저 다음을 기억해 두세요.

| 단축키                  | 기능                       |
| ----------------------- | -------------------------- |
| `Cmd + T`               | 새 탭                      |
| `Cmd + W`               | 현재 터미널 또는 분할 화면 닫기 |
| `Cmd + D`               | 오른쪽으로 분할            |
| `Cmd + Shift + D`       | 아래쪽으로 분할            |
| `Cmd + [` / `Cmd + ]`   | 이전/다음 분할 화면으로 이동 |
| `Cmd + Option + 방향키` | 방향에 따라 분할 화면 이동 |
| `Cmd + Shift + Enter`   | 현재 분할 화면 확대/복원   |
| `Cmd + F`               | 이전 출력 검색             |
| `Cmd + Shift + ,`       | 설정 다시 로드             |
| `Cmd + Shift + P`       | 명령 팔레트                |

Claude Code를 실행할 때는 3분할 레이아웃이 가장 편합니다.

1. `Cmd + D`로 좌우 분할합니다.
2. 커서를 오른쪽에 두고 `Cmd + Shift + D`로 다시 상하 분할합니다.
3. 왼쪽에서는 Claude Code를, 오른쪽 위에서는 테스트를, 오른쪽 아래에서는 로그나 Git을 봅니다.
4. Claude의 출력이 너무 길면 `Cmd + Shift + Enter`로 잠시 확대합니다.

이 레이아웃은 tmux도, 여러 창을 오가며 배치하는 일도 필요하지 않습니다.

![Ghostty 분할 화면에서 Claude Code, 개발 서버, 로그를 실행하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/ghostty-split-claude-code.png)

단축키를 직접 지정하고 싶다면 다음 형식을 씁니다.

```ini
keybind = trigger=action
```

예를 들면 다음과 같습니다.

```ini
keybind = cmd+shift+e=equalize_splits
keybind = cmd+shift+f=toggle_split_zoom
```

## Quick Terminal

Quick Terminal은 화면 위쪽에서 슬라이드로 내려오는 임시 터미널입니다. 잠깐 명령을 실행하는 데 적합하고, 하루 종일 쓰는 주 작업 흐름을 맡기기에는 맞지 않습니다.

설정은 다음과 같습니다.

```ini
quick-terminal-position = top
quick-terminal-screen = main
quick-terminal-autohide = true
quick-terminal-animation-duration = 0.15
keybind = global:ctrl+grave_accent=toggle_quick_terminal
```

Quick Terminal에는 기본 단축키가 없으므로 `toggle_quick_terminal`을 직접 바인딩해야 합니다. `global:`은 모든 플랫폼에서 쓸 수 있는 것은 아닙니다. macOS에서는 Ghostty에 손쉬운 사용(Accessibility) 권한을 주어야 합니다. Linux의 Quick Terminal은 Wayland만 지원하고, compositor가 `wlr-layer-shell-v1`을 제공해야 하며, X11은 지원하지 않습니다. Linux의 슬라이드 애니메이션은 현재 KDE에서만 지원되고, KWin의 "Sliding Popups" 플러그인을 켠 뒤 Ghostty를 완전히 재시작해야 합니다. GNOME 등의 환경에서는 `quick-terminal-animation-duration`을 설정해도 이 애니메이션이 나타나지 않습니다. 설정에 문제가 없는데 단축키가 반응하지 않는다면, 먼저 디스플레이 프로토콜, 데스크톱 환경의 기능, 시스템 권한, 단축키 충돌 여부를 확인하세요.

또한 macOS에서 `quick-terminal-position`을 바꾼 뒤에는 Ghostty를 완전히 재시작해야 합니다.

## Shell Integration

이 항목은 켜 두겠습니다.

```ini
shell-integration = detect
```

Ghostty는 zsh, fish, bash, nushell, elvish에 통합 스크립트를 추가합니다. 켜 두면 새 분할 화면이 현재 디렉터리를 따라갑니다. 예를 들어 프로젝트 루트에서 오른쪽 분할 화면을 열면 오른쪽이 다시 홈 디렉터리로 돌아가지 않습니다. 복잡한 prompt의 줄바꿈이나 resize 때 어긋나는 일도 줄고, 이전 출력을 prompt 단위로 건너뛸 수도 있습니다.

작은 함정이 두 가지 있습니다.

macOS에 기본 포함된 `/bin/bash`는 너무 오래되어 공식 문서에 따르면 자동 주입을 지원하지 않습니다. 기본 zsh 사용자는 보통 신경 쓰지 않아도 됩니다. 다른 하나는 Ghostty 안에서 `nix-shell`처럼 shell을 수동으로 바꾸면 통합 기능이 사라질 수 있어서, 해당 스크립트를 수동으로 로드해야 한다는 점입니다.

## SSH는 서둘러 설정하지 않아도 됩니다

Ghostty 1.3.x에는 자체 terminfo와 프로토콜 기능이 있습니다. 원격 호스트가 이를 인식하지 못하면 Neovim, htop 같은 TUI가 비정상적으로 표시될 수 있습니다.

가끔 SSH를 쓰는 정도라면 먼저 건드리지 마세요. 정말 원격 화면 문제를 겪고 나서 다음을 고려하면 됩니다.

```ini
shell-integration-features = cursor,title,ssh-env,ssh-terminfo
```

SSH 환경은 원래 복잡하므로, 문제가 없을 때는 래핑 계층을 하나 덜 얹는 편이 낫습니다.

Ghostty 1.4.0이 나오면 `ghostty +ssh`가 제공하는 통합 방식을 우선 평가한 다음, 위의 1.3.x 설정을 유지할지 결정하세요.

## 자주 겪는 문제

설정이 적용되지 않으면 먼저 두 디렉터리를 확인한 뒤 검증을 실행하세요.

```bash
ls -la ~/.config/ghostty
ls -la "$HOME/Library/Application Support/com.mitchellh.ghostty"
ghostty +validate-config
```

인터넷의 일부 설정에는 `=== 폰트 ===` 같은 구분자가 쓰여 있는데, Ghostty는 이를 인식하지 못합니다. 주석은 `# 폰트`처럼 써야 합니다.

영문 자간이 이상하다면 먼저 폰트 이름이 매칭되었는지 확인합니다.

```bash
ghostty +list-fonts | rg -i "JetBrains|Mono|Nerd"
```

`font-family = JetBrains Mono`라고 썼는데 로컬에 이 폰트가 없으면 Ghostty는 fallback합니다. 중국어 폰트로 fallback되면 영문이 보기 흉해지기 쉽습니다. 폰트를 설치하거나, Ghostty가 실제로 인식하는 family 이름으로 바꾸세요.

테마 이름은 `ghostty +list-themes`의 출력을 기준으로 합니다. `Catppuccin Mocha`가 보이면 설정에도 그대로 쓰세요.

```ini
theme = Catppuccin Mocha
```

투명도에 변화가 없다면 먼저 Ghostty를 완전히 재시작하세요. 다른 경우로는 Neovim이나 tmux가 직접 배경색을 그리는 경우가 있습니다. Ghostty는 기본적으로 창 배경만 투명하게 하며, 명시적인 배경색이 있는 모든 셀이 투명해지는 것은 보장하지 않습니다. 이런 셀까지 함께 투명하게 하고 싶다면 `background-opacity-cells`를 살펴보세요.

텍스트를 선택하면 클립보드가 덮어쓰이는 것이 싫다면 끄세요.

```ini
copy-on-select = false
```

Quick Terminal의 전역 단축키가 반응하지 않으면 세 가지를 확인하세요. 설정에 `global:`이 있는지, 시스템 권한이나 데스크톱 환경이 이를 지원하는지, 단축키를 다른 소프트웨어가 선점하고 있지 않은지입니다.

## 정리

그저 예쁜 터미널로 바꾸고 싶은 것이라면 iTerm2에서도 테마와 투명도를 조정할 수 있습니다. 저에게는 네이티브 창, 기본 분할 화면, 읽기 쉬운 설정, 긴 출력에서의 체감이 Ghostty 쪽이 더 가볍게 느껴졌습니다. 이것은 개인 PC와 사용 방식에서 느낀 점이지, 통일된 성능 결론은 아닙니다.

먼저 기본값으로 하루 써 본 다음, 실제 문제에 맞춰 폰트, 테마, 단축키를 조정하시길 권합니다. 분할 화면이 손에 익은 뒤에 Quick Terminal을 켤지 결정하면 됩니다. Coding Agent에게 이 글을 바탕으로 설정 후보를 생성하게 할 수도 있지만, 파일에 쓰기 전에 로컬 Ghostty 버전, 플랫폼, 기존 설정을 먼저 확인해서 개인 단축키를 덮어쓰지 않도록 하세요.
