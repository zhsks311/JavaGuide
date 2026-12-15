---
title: "IDEA에서 Claude Code와 Codex 사용하기: CC GUI 시작 가이드"
description: CC GUI는 Claude Code와 OpenAI Codex에 시각적 인터페이스를 제공하는 오픈소스 JetBrains 플러그인입니다. 이 글은 v0.4.7을 스냅샷으로 삼아 설치, 인증, Diff, Agent, MCP 등 주요 기능과 그 한계를 소개합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: CC GUI,Claude Code,Codex,IDEA 플러그인,JetBrains,AI 코딩,Agent,MCP,시각적 프로그래밍
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/project/cc-guide.md

안녕하세요, 샤오 G입니다. 앞서 [IDEA와 Qoder 플러그인 실전](https://mp.weixin.qq.com/s/vz5A7fQh8WxqVBHscqHzQA)을 공유한 적이 있는데, 이번 글에서는 또 다른 JetBrains 플러그인 **CC GUI**를 살펴보겠습니다.

> **버전 안내**: 아래의 기능과 스크린샷은 CC GUI v0.4.7(2026-07-24) 기준으로 정리했습니다. 플러그인이 빠르게 업데이트되므로 설치와 인증 방식은 프로젝트 README와 현재 화면을 기준으로 하세요.

## CC GUI란

**CC GUI**(원래 이름은 Claude Code GUI)는 MIT 라이선스를 사용하는 오픈소스 JetBrains 플러그인으로, Claude Code와 OpenAI Codex에 GUI 인터페이스를 제공합니다.

![CC GUI Github 프로젝트 화면](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/cc-gui-github-project.png)

프로젝트 주소: [zhukunpenglinyutong/jetbrains-cc-gui](https://github.com/zhukunpenglinyutong/jetbrains-cc-gui).

제가 이전에 쓴 글을 보셨다면 **ACP(Agent Client Protocol)** 프로토콜에 어느 정도 익숙하실 것입니다. Agent와 IDE 사이의 상호작용 인터페이스를 정의한 것으로, 실제로 연동이 되는지는 양측이 구현한 프로토콜 버전, 기능, 인증 방식에 달려 있습니다.

JetBrains 내장 Agent 통합, ACP Registry의 Agent, 사용자가 수동으로 설정한 ACP Agent는 서로 다른 계층의 기능이므로 한데 묶어 "공식 플러그인"이라고 부를 수 없습니다. 사용 가능한 Agent도 IDE 버전, 플러그인, 계정에 따라 달라집니다.

CC GUI와 ACP는 서로 다른 노선입니다.

- **JetBrains/ACP 노선**: IDE 내장 통합, Registry Agent, 또는 커스텀 ACP Agent를 사용합니다. JetBrains의 AI Chat, Diff, 컨텍스트 기능을 재사용하는 것이 핵심이며, 기능은 구체적인 Agent 구현에 따라 달라집니다.
- **CC GUI 노선**: 독립적인 커뮤니티 플러그인으로 Claude Code와 Codex에 세션 관리, 이미지 입력, Agent, MCP 같은 GUI 기능을 추가합니다. 지원 범위는 CC GUI의 현재 버전을 기준으로 합니다.

둘은 충돌하지 않으므로 취향에 따라 고르면 됩니다.

v0.4.7을 스냅샷으로 삼았을 때 이 글에서 사용하는 기능은 다음과 같습니다.

- **듀얼 엔진 지원**: Claude Code와 OpenAI Codex를 동시에 연결하며, 공급자 설정에서 필요에 따라 전환합니다.
- **시각적 대화**: `@file` 참조, 이미지 전송, 대화 되돌리기를 지원하여 CLI보다 훨씬 직관적입니다.
- **Agent + MCP**: 내장 Agent 시스템과 Slash 명령(예: [/loop 스케줄링](https://mp.weixin.qq.com/s/apkuuxHmC1c6bR0kWhgmUA), [/simplify 코드 리뷰](https://mp.weixin.qq.com/s/Np3oaBmdJAE319wuT7zHBw))을 갖추고 있으며 MCP 확장을 지원합니다.
- **Diff 비교**: 코드 수정 사항을 IDEA 안에서 바로 Diff로 보여 주며, 파일 탐색과 코드 이동을 지원합니다.
- **세션 관리**: 이력, 검색, 즐겨찾기, 내보내기.

## 설치와 설정

### 1단계: 플러그인과 SDK 설치

IDEA를 열고 **Settings → Plugins**(단축키 `Cmd + ,`)로 들어가 **CC GUI**를 검색해 설치하면 됩니다.

![IDEA 플러그인 CC GUI](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/idea-plugin-cc-gui.png)

설치가 끝나면 IDEA 오른쪽 도구 모음에서 CC GUI 진입점을 찾을 수 있으며, 아이콘을 클릭하면 열립니다.

![IDEA CC GUI 진입점](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/idea-cc-gui-entry.png)

처음 사용할 때 Claude Code/Codex SDK를 설치하라는 안내가 나옵니다. Agent가 실행되기 위한 기반이므로 클릭한 뒤 화면 안내에 따라 설치를 마치세요. 소요 시간은 네트워크와 로컬 환경에 따라 다릅니다.

![Claude Code/Codex SDK 설치 성공](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/sdk-installed-success.png)

**화면이 까맣게 나오나요?** 일부 사용자는 IDEA 2026.1에서 CC GUI 패널을 열 때 검은 화면이 나타납니다.

먼저 IDE 내장 브라우저 캐시를 지워 보세요. 그래도 소용없다면 프로젝트 Issue에서 어떤 사용자가 Help → Edit Custom VM Options에 다음 파라미터를 추가해 우회했다고 합니다.

```bash
-Dide.browser.jcef.out-of-process.enabled=false
-Dide.browser.jcef.gpu.disable=true
```

추가한 뒤 IDEA를 재시작하고 확인하세요. 이 파라미터는 일부 JCEF/그래픽 카드 환경에서만 유효한 workaround일 뿐이며, 관련 Issue는 2026-07-24 기준으로 아직 닫히지 않았으므로 확정적인 해결책으로 간주해서는 안 됩니다. 이 파라미터가 JCEF 격리나 하드웨어 가속에 영향을 줄 수도 있습니다. 자세한 내용은 <https://github.com/zhukunpenglinyutong/jetbrains-cc-gui/issues/813>을 참고하세요.

### 2단계: 모델 공급자 설정

공급자 설정을 클릭하고 플러그인이 현재 지원하는 인증 방식에 따라 설정합니다.

- **Claude.ai OAuth 로그인**: Claude 구독이 Claude.ai 계정 인증을 통해 Claude Code를 사용하게 해 줍니다.
- **Anthropic API Key**: API Key는 Anthropic Console에서 발급받으며 API 사용량에 따라 별도로 과금됩니다. Claude.ai 구독이 API Key를 자동으로 제공하지는 않습니다.
- **Claude Code CLI 로그인 상태 재사용**: 플러그인의 현재 버전이 지원한다면 기존 Claude.ai OAuth 로그인 상태를 재사용할 수 있습니다. 이것은 `settings.json`에서 인증 정보를 읽는 것과는 다릅니다.
- **로컬 Provider 설정 가져오기**: `settings.json`은 설정을 담는 파일이며 모델, 엔드포인트, API 관련 설정이 들어 있을 수 있습니다. 가져오기 전에 플러그인이 실제로 읽는 필드와 키 저장 방식을 확인해야 합니다.
- **cc-switch 설정 가져오기**: cc-switch는 커뮤니티에서 많이 쓰는 Claude Code 공급자 관리 도구이며, CC GUI가 그 설정과 호환되어 가져오면 바로 사용할 수 있습니다.
- **서드파티 프록시 엔드포인트**: 커스텀 엔드포인트를 설정할 수 있지만 호환성, 데이터 처리, 키 보안은 프록시 서비스에 달려 있습니다.

Claude Code의 인증 방식은 [공식 인증 문서](https://code.claude.com/docs/en/authentication)를 참고하세요. Codex는 공식적으로 ChatGPT 로그인과 API Key를 모두 지원하며 두 방식의 요금제와 과금이 다릅니다. CC GUI가 해당 로그인 흐름을 지원하는지는 현재 플러그인 버전을 기준으로 하며, 자세한 내용은 [Codex 인증 문서](https://developers.openai.com/codex/auth)를 보세요.

이 글의 스크린샷은 cc-switch 설정을 가져오는 방식을 사용했습니다.

![cc-switch 설정 바로 가져오기](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/cc-switch-config-import.png)

### 3단계: 사용 시작

설정이 끝나면 오른쪽 패널에서 바로 대화를 시작하면 됩니다. 먼저 "현재 프로젝트의 디렉터리 구조를 분석해 줘" 같은 간단한 작업을 시험해 보고 컨텍스트 인식 능력을 느껴 보시길 권합니다.

여기서는 일상 개발에서 빈번한 시나리오를 예로 들겠습니다. **기존 코드가 규범에 맞는지 검토하고 문제를 일괄 수정하는 것**입니다. 이런 일은 수작업으로 하면 몹시 지루합니다. 파일을 열고, 한 줄씩 규범과 대조하고, 문제를 발견하고, 손으로 고치고, 다음 파일로 넘어가고……

CC GUI는 **Skill(슬래시 명령)**을 지원하므로 특정 리뷰 절차를 재사용 가능한 설명으로 정리할 수 있습니다. 예를 들어 저는 Java와 Spring Boot의 프로젝트 리뷰 규칙을 담은 `java-coding-standards` Skill을 설정해 두었습니다.

여기서는 [AI 스마트 면접 플랫폼](https://javaguide.cn/zhuanlan/interview-guide.html) 프로젝트를 예로 들어, 사용할 때 대화창에 이렇게 바로 입력합니다.

```
/java-coding-standards @infrastructure 아래의 코드를 점검해 줘
```

`/java-coding-standards`가 리뷰 규칙을 로드하고, `@infrastructure`가 점검 범위를 지정합니다. 이번 시연에서 Agent는 해당 디렉터리의 Java 파일 14개를 읽고 구조화된 보고서를 출력했습니다.

| 심각도 | 문제                                                          | 관련 파일                     | 개수  |
| ------ | ------------------------------------------------------------- | ----------------------------- | ----- |
| 높음   | 로그 `log.error("xxx: {}", e.getMessage())`가 스택 트레이스를 잃음 | FileHashService          | 3곳   |
| 높음   | BusinessException에 ErrorCode가 없음                          | RedisService                  | 1곳   |
| 중간   | 인라인 정규화 클래스명(`java.util.function.Function`)         | InterviewMapper, ResumeMapper | 7곳   |
| 중간   | 전용 DTO 대신 `Map<String, Object>`를 반환                    | InterviewMapper               | 2곳   |
| 낮음   | 폰트 리소스에 try-with-resources를 쓰지 않음                  | PdfExportService              | 1곳   |
| 낮음   | DateTimeFormatter를 호출할 때마다 반복 생성                   | FileStorageService            | 1곳   |

![java-coding-standards의 구조화된 리뷰 보고서](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/java-coding-standards-structured-review-report.png)

보고서를 받은 뒤에는 AI가 파일별로 수정 후보를 생성하게 하고, Diff 패널에서 변경 사항과 이유를 항목별로 검토할 수 있습니다.

이번 시연은 파일 9개, 20여 곳의 변경을 다루었고, 리뷰부터 수정 생성과 한 차례의 컴파일 검증까지 5분이 채 걸리지 않았습니다. 이 소요 시간은 이번 샘플에만 해당합니다. 코드 규모, 모델, 캐시 상태, 검수 요구 사항이 다르면 결과도 달라집니다.

**Skill의 가치**: "무엇을 검토하고 어떤 단계로 검토할지"를 재사용 가능한 진입점으로 정리해 매번 반복 설명하는 수고를 줄여 줍니다. 점검 기준의 일관성을 높일 수는 있지만, 모델이나 컨텍스트가 다를 때 결과가 완전히 같다고 보장하지는 못합니다. 팀의 기준은 여전히 버전 관리가 가능한 규칙, 정적 분석, Review 프로세스에 두어야 합니다.

쓸 만한 Vibe Coding Skills 추천과 Skills 관련 자주 묻는 질문은 제가 쓴 다음 두 글에서 볼 수 있습니다.

1. [AI 코딩 Skills 선택 목록: 요구 사항 명확화, TDD, 코드 리뷰, UI 디자인](https://javaguide.cn/ai-coding/practices/programmer-essential-skills.html)
2. [Agent Skills란? Prompt, MCP와 정확히 무엇이 다를까?](https://mp.weixin.qq.com/s/5iaTBH12VTH55jYwo4wmwA)

## CC GUI 내장 기능

CC GUI에는 사용 통계 기능도 내장되어 있어 Token 소비량, 비용 통계, 사용 추세 분석을 한눈에 볼 수 있습니다.

![CC GUI 사용 통계](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/cc-gui-usage-stats.png)

Commit AI, 커스텀 에이전트, 프롬프트 라이브러리 관리, MCP 서버 추가 같은 기능도 지원합니다.

![CC GUI Commit AI](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/cc-gui-commit-ai.png)

또한 이력 메시지를 볼 수 있으며 검색과 삭제를 지원합니다.

![Claude Code 이력 메시지](https://oss.javaguide.cn/github/javaguide/ai/cc-guide/claude-code-history.png)

## CC GUI와 Qoder 중 무엇을 고를까?

두 플러그인은 포지셔닝이 다르므로 간단히 비교해 보겠습니다.

| 항목          | CC GUI                                            | Qoder                      |
| ------------- | ------------------------------------------------- | -------------------------- |
| **포지셔닝**  | Claude Code / Codex의 GUI 껍데기                  | 독립적인 AI 코딩 Agent     |
| **오픈소스**  | MIT 라이선스, 완전 오픈소스                       | 비공개 소스, 알리바바 제작 |
| **모델**      | Claude Code + Codex, 지원 범위는 버전에 따라 다름 | 내장 및 현재 선택 가능한 모델 |
| **컨텍스트**  | `@file` 참조 + 이미지 입력                        | `@database` + `@file`      |
| **적합한 상황** | JetBrains에서 기존 CLI 워크플로를 쓰고 싶을 때  | 일체형 Agent를 쓰고 싶을 때 |
| **Java 최적화** | 범용                                            | Java 생태계 최적화가 비교적 좋음 |

**제 제안:**

- **이미 Claude Code나 Codex 워크플로가 있다** → CC GUI를 평가해 볼 수 있지만, 먼저 플러그인이 지원하는 인증 방식과 기능 매핑을 확인하세요. GUI가 CLI의 모든 기능을 온전히 물려받는다고 보장하지는 않습니다.
- **바로 쓸 수 있길 원하고 API 설정으로 고생하기 싫다** → Qoder를 고르세요. 가입만 하면 바로 쓸 수 있습니다.
- **둘 다 설치해도 괜찮다** → 서로 충돌하지 않으므로 상황에 따라 전환해서 쓰면 됩니다.

## 정리

CC GUI의 핵심 가치는 **JetBrains 사용자의 시각적 워크플로를 보완**한다는 것입니다. 원래 터미널, 에디터, 스크린샷 도구, 파일 관리자에 흩어져 있던 작업을 가능한 한 IDE 안의 한 곳으로 모아 줍니다.

주로 JetBrains를 쓰면서 IDE 안에서 Claude Code나 Codex 세션을 관리하고 싶다면, 테스트 프로젝트에서 CC GUI를 먼저 써 본 뒤 인증, 기능 호환성, 팀의 보안 요구 사항에 따라 일상 흐름에 넣을지 결정하세요.
