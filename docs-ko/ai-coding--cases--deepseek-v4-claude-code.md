---
title: "DeepSeek V4 + Claude Code 실전: 코드 능력 심층 평가"
description: DeepSeek V4와 Claude Code의 통합을 깊이 있게 체험하며 코드 감사, 데이터베이스 마이그레이션, 모델 업그레이드 등 여러 시나리오를 실측하고, V4-Pro와 V4-Flash의 실제 코드 능력을 평가합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: DeepSeek V4,Claude Code,AI 코딩,코드 감사,Agent Coding,V4-Pro,V4-Flash
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/cases/deepseek-v4-claude-code.md

2026년 4월 24일, DeepSeek이 V4 Preview를 발표하고 오픈소스로 공개했습니다. 기술 보고서와 커뮤니티 테스트가 많이 나와 있지만, 저는 이 모델을 실제 코드베이스에 넣었을 때의 성능에 더 관심이 있습니다.

오픈소스 모델은 대화와 글쓰기에서 이미 상당히 성숙해졌고, 각 회사가 서로 앞서거니 뒤서거니 하며 반복 속도가 눈에 띄게 빠릅니다. 하지만 Agent Coding은 또 다른 문제입니다.

모델이 스스로 프로젝트 구조를 분석하고, 여러 파일의 의존 관계를 이해하고, 실제로 적용 가능한 엔지니어링 방안을 내놓으려면 코드 능력과 도구 호출의 안정성이 모두 필요합니다.

이전에도 각 회사의 모델이 이 방향에서 계속 발전해 왔지만, 실제로 써 보면 "안심하고 독립적으로 맡길 수 있다"까지는 항상 조금 부족했습니다.

그래서 이번 V4 발표 때 샤오 G의 첫 반응은 곧바로 Claude Code에 연동해서 실제 작업을 시켜 보는 것이었습니다.

이 글은 네 부분으로 구성됩니다.

1. **Claude Code에 DeepSeek V4를 연동하는 두 가지 방법**: 설정 파일 방식 + CC Switch 시각적 전환
2. **실제 개발 작업 다섯 가지의 실전 기록**: V4-Pro가 실제로 일을 얼마나 잘하는가
3. **DeepSeek V4-Pro와 Flash의 핵심 파라미터와 가격**: 바꿀 가치가 있는가
4. **시나리오별 제안**: 언제 쓰고 언제 지켜볼 것인가

## Claude Code에 DeepSeek V4 연동하기

Claude Code의 도구 체인은 비교적 성숙했지만 공식 모델의 API 비용은 낮지 않습니다. DeepSeek V4는 **Anthropic 호환 인터페이스**를 제공해서 Claude Code가 별도의 프로토콜 변환 서비스 없이 바로 연결할 수 있습니다. 다만 호환 인터페이스가 Anthropic 모델 능력의 완전한 복제를 의미하는 것은 아니므로, 도구 호출, 컨텍스트, 신기능은 실제 작업으로 검증해야 합니다.

### 방법 1: 설정 파일 방식(권장)

로컬에 Claude Code가 설치되어 있지 않다면 먼저 아래 명령으로 설치합니다(Node.js 18+).

```bash
npm install -g @anthropic-ai/claude-code
```

Claude Code 설정 파일 `~/.claude/settings.json`을 편집하거나 새로 만들고, `env` 필드를 추가해 백엔드 주소, 모델, API Key를 모두 적어 넣습니다.

```json
{
  "env": {
    "ANTHROPIC_AUTH_TOKEN": "your_deepseek_api_key",
    "ANTHROPIC_BASE_URL": "https://api.deepseek.com/anthropic",
    "ANTHROPIC_MODEL": "deepseek-v4-pro[1m]",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "deepseek-v4-pro[1m]",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "deepseek-v4-pro[1m]",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "deepseek-v4-flash",
    "CLAUDE_CODE_SUBAGENT_MODEL": "deepseek-v4-flash",
    "CLAUDE_CODE_EFFORT_LEVEL": "max",
    "API_TIMEOUT_MS": "3000000",
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"
  }
}
```

`your_deepseek_api_key`를 본인의 DeepSeek API Key로 바꿔야 합니다.

API Key 생성 주소: <https://platform.deepseek.com/> .

![DeepSeek API Key 생성](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-api-keys.png)

여기서 `[1m]`은 V4 Pro의 1M 컨텍스트 버전을 요청하기 위한 것입니다. 일상 작업에서 Flash를 우선 쓰고 싶다면 `ANTHROPIC_MODEL`을 `deepseek-v4-flash`로 바꾸면 됩니다. 모델 ID와 매핑 방식은 [DeepSeek 공식 연동 문서](https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code/)를 기준으로 하세요.

설정이 끝나면 Claude Code를 실행합니다.

```bash
claude
```

처음 실행하면 현재 폴더를 신뢰할지 선택해야 합니다.

### 방법 2: CC Switch(시각적 전환)

DeepSeek, Claude, MiniMax 등 여러 Provider 사이를 유연하게 전환하고 싶다면 **CC Switch** 설치를 권합니다. Claude Code의 모델 전환을 전문적으로 관리하는 작은 도구로, 원클릭 전환을 지원하고 Skills, MCP, 프롬프트 관리도 지원합니다.

![CC Switch 메인 화면](https://oss.javaguide.cn/github/javaguide/ai/coding/cc-switch-main-interface.png)

CC Switch를 실행하고 오른쪽 위의 **"+"**를 클릭한 뒤 사용자 지정 공급자를 선택하고, Base URL에 `https://api.deepseek.com/anthropic`, API Key에 본인의 DeepSeek API Key를 입력합니다.

![CC Switch에 DeepSeek Provider 추가](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/cc-switch-add-deepseek-provider.png)

모델 이름을 `deepseek-v4-pro[1m]`(또는 `deepseek-v4-flash`)로 바꾸고, 완료되면 오른쪽 아래의 "추가"를 클릭합니다.

### 적용 여부 확인

명령줄에서 `claude`를 입력해 Claude Code에 들어간 뒤 `/status`를 입력해 확인합니다. model에 `deepseek-v4-pro[1m]` 또는 `deepseek-v4-flash`가 표시되면 라우팅이 적용된 것입니다.

![적용 여부 확인](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/verify-deepseek-v4-ready.png)

이후 Claude Code를 통해 DeepSeek V4를 호출할 수 있습니다. 서드파티 모델이 Claude Code의 특정 신기능을 지원하는지는 호환 인터페이스와 실제 테스트 결과를 기준으로 해야 합니다.

## 실전 1: LLM 멀티 Provider 프리셋 모델 목록 업그레이드

제게는 한 달 가까이 실행하지 않은 멀티 에이전트 주식 분석 프로젝트가 있습니다. 이번에 다시 가동하면서 가장 먼저 한 일은 오래된 모델 설정을 업데이트하는 것이었습니다.

프로젝트 Settings 페이지는 전에는 사용자가 모델 이름을 직접 입력하는 일반 텍스트 입력창뿐이라 그리 친절하지 않았습니다.

해야 할 일은 두 가지였습니다. **각 LLM의 최신 모델 버전을 검색**하고, **프런트엔드에 드롭다운 선택을 추가**하는 것입니다.

프롬프트는 간단합니다.

> /tavily-search 현재 deepseek, glm, openai의 최신 모델을 검색한 다음, 전역 설정의 기본 모델 추천과 예시를 조정해 줘. 그리고 지금 이 LLM 아이콘들이 너무 AI스러우니까 좀 고급스러운 걸로 바꿔 줘.

작업은 크지 않지만 짚을 만한 세부 사항이 하나 있습니다. `/tavily-search` Skill을 설정하지 않고 대형 모델의 학습 데이터 기준 시점에만 의존해 최신 버전을 추측하면 틀릴 가능성이 높습니다. 예전에 다른 모델에서 Tavily를 설정하지 않았을 때는 각 회사의 최신 모델 버전을 제대로 맞추기까지 여러 번 반복해서 지시해야 했습니다.

Tavily 사용법은 다음 글을 참고하세요: [Claude Code에 AI Agent 검색 엔진 Tavily를 연동해 고품질 검색 구현하기](https://mp.weixin.qq.com/s/kAk7lLVgYzZrD9xJs3AUkQ)(중국어 글).

이번에는 V4-Pro가 한 번에 수정을 완료했습니다.

![최신 LLM 모델 검색 및 업데이트](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/search-and-update-latest-models.png)

모델 설정이 모두 성공적으로 업데이트되어, 각 회사의 추천 모델 예시가 최신 버전으로 바뀌었습니다. 수정한 파일은 세 개입니다.

1. **`application.yml`** — DeepSeek 프리셋 Provider를 추가하고 GLM 기본 모델을 `glm-5`로 업그레이드
2. **`.env.example`** — DeepSeek 환경 변수를 보완하고 Kimi 기본값을 `kimi-k2.6`으로 변경
3. **`SettingsPage.tsx`** — `PROVIDER_PRESETS` 상수를 추가하고 Model과 Embedding Model을 combo box로 변경

최종 네 Provider의 추천 모델 목록(2026.04.25 기준)은 다음과 같습니다.

| Provider  | 추천 모델                                                        |
| --------- | --------------------------------------------------------------- |
| DashScope | `qwen3.6-flash`, `qwen3.5-plus`, `qwen3-max`, `qwq-32b` 등 8종 |
| DeepSeek  | `deepseek-v4-flash`, `deepseek-v4-pro`                          |
| GLM       | `glm-5.1`, `glm-5`, `glm-4.7-flash` 등 8종                     |
| Kimi      | `kimi-k2.6`, `kimi-k2.5`, `kimi-k2-thinking` 등 5종            |

![DeepSeek 모델 설정 편집](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/edit-deepseek-model-config.png)

## 실전 2: 데이터베이스 마이그레이션 방안 진단과 Flyway 통합

두 번째 작업은 더 도전적이었습니다.

새 컴퓨터로 바꾸면서 모든 환경을 새로 구성했습니다. 프로젝트에는 SQL 파일이 두 개 있는데, 하나는 프로젝트 기동 시 자동으로 실행되었고 다른 하나는 실행되지 않았습니다. 이 로직은 저도 잊어버렸기 때문에 모델에게 진단을 맡겨야 했습니다.

![스킬 관리 화면 오류](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/skill-management-error.png)

프롬프트:

> 현재 프로젝트에 SQL 파일이 두 개 있는데, `sql/init.sql`은 프로젝트 기동 시 자동 실행되었고 `sql/V2__knowledge_skill.sql`은 자동 실행되지 않았어. 어떤 원인인지 분석하고, 합리적인 방식으로 현재 문제를 개선해 줘.

V4-Pro가 찾은 직접적인 원인은 **`V2__knowledge_skill.sql`이 Docker 컨테이너에 마운트되지 않았고, 프로젝트에 데이터베이스 마이그레이션 도구도 도입되지 않았다**는 것입니다. 반면 `init.sql`의 실행은 Docker Compose의 고정 마운트에서 비롯됩니다.

![데이터베이스 테이블이 실행되지 않은 원인 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/database-table-analysis.png)

해결 방안으로 제시한 것은 **Flyway를 데이터베이스 마이그레이션 도구로 통합**하는 것입니다.

Flyway는 Java 생태계에서 가장 성숙한 데이터베이스 마이그레이션 방안 중 하나로, 파일 이름 규칙(예: `V1__init.sql`, `V2__knowledge_skill.sql`)으로 마이그레이션 순서를 자동 관리합니다.

전체 과정에서 DeepSeek V4-Pro는 다음 작업을 수행했습니다.

1. Docker Compose 설정에서 `init.sql`의 마운트 로직을 분석
2. `V2__knowledge_skill.sql`이 누락된 원인을 발견
3. Flyway 의존성을 도입하고 마이그레이션 설정을 작성
4. SQL 파일 이름을 재구성해 마이그레이션 순서가 올바르도록 보장

> 여기서 시행착오가 하나 있었습니다. 중간에 실수로 iTerm2 창 크기를 조정했더니 터미널 안의 대화 기록이 갑자기 뒤엉켜 버렸습니다.

첫 실행에서는 Flyway가 성공적으로 실행되지 않았습니다. 오류 로그를 붙여넣고 두 차례 조율한 끝에 수정에 성공했습니다.

![DeepSeek이 Flyway 통합을 완료한 뒤의 요약](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/deepseek-flyway-integration-summary.png)

이 문제는 따로 짚어 볼 가치가 있습니다. DeepSeek V4-Pro도 첫 통합 때 이 함정에 빠져 두 차례 디버깅을 거쳐서야 근본 원인을 찾았기 때문입니다.

**Spring Boot 4.x는 자동 설정 모듈을 대규모로 분리했습니다.** `FlywayAutoConfiguration`이 `spring-boot-autoconfigure`에서 제거되어 독립 모듈 `spring-boot-flyway`로 옮겨졌습니다.

서드파티 라이브러리인 `flyway-core`만 도입하면 Spring Boot는 **마이그레이션을 전혀 자동으로 실행하지 않습니다**. 가장 골치 아픈 점은 **기동 로그에도 Flyway 관련 출력이 전혀 없다**는 것입니다. 오류도 전혀 없이 조용히 아무것도 하지 않습니다. 이 함정은 사람을 특히 헷갈리게 해서, 설정을 잘못 쓴 건 아닌지 의심하며 `yml` 파일을 이리저리 만지작거리게 만듭니다.

공식 Starter를 사용하면 자동 설정 모듈이 함께 들어옵니다.

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-flyway</artifactId>
</dependency>
<!-- PostgreSQL 방언 지원은 여전히 별도로 도입해야 함 -->
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-database-postgresql</artifactId>
</dependency>
```

이 사례의 결론은 구체적입니다. Spring Boot 4.x에서 Flyway를 통합할 때는 해당 공식 Starter를 사용해야 하며, `flyway-core`만 도입하고 마이그레이션이 자동 실행되리라 가정해서는 안 됩니다. 다른 서드파티 라이브러리가 독립 Starter를 필요로 하는지는 각 버전의 Spring Boot 문서에서 따로 확인해야 하며, 이 사례를 일반화할 수 없습니다.

## 실전 3: AI 면접 플랫폼에 DeepSeek 연동

저희 AI 지능형 면접 보조 플랫폼에는 현재 멀티 모델 전환 및 설정 기능이 추가되었고, DeepSeek도 이미 지원합니다.

실전 1과 마찬가지로 최신 모델 연동 과정은 한 번에 끝났기 때문에 과정을 다시 붙이지는 않겠습니다. 바로 결과를 보겠습니다.

설정 화면에서 기본 모델을 DeepSeek으로 전환하고 **deepseek-v4-flash**를 선택합니다.

![면접 플랫폼의 모델을 deepseek-v4-flash로 전환](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/interview-guide-model-deepseek-v4-flash.png)

그런 다음 이력서를 업로드하고, 이 이력서를 바탕으로 모의 면접을 한 번 생성해 결과를 확인해 봅니다.

면접 질문은 deepseek-v4-flash가 생성했고, 답변도 DeepSeek이 빠른 비사고 모드로 제시한 것입니다(두 문항은 답변하지 않았습니다).

![모의 면접 평가 결과](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/interview-guide-model-deepseek-v4-flash-interview.png)

이번 이력서 기반 면접 질문 생성 작업에서 Flash의 비사고 모드는 주요 문제를 완료할 수 있었지만, 여전히 두 문항은 답변하지 않았습니다. 비용에 민감하고 사람이 점검할 수 있는 대량 생성 작업에 적합합니다.

## 실전 4: 프로젝트 코드 감사와 멀티 모델 협업

제 멀티 에이전트 주식 분석 프로젝트는 MVP 버전이 이미 돌아가고 있고, 주식 분석, 멀티 전략, 알림, 스킬, 멀티 모델, 통지 등의 기능을 지원합니다. 하지만 개발 과정에서 일정에 쫓겨 코드 품질은 제대로 챙기지 못했습니다.

이번에는 한 가지 아이디어를 시도해 봤습니다. **저렴한 모델로 감사하고, 비싼 모델로 결정과 수정을 한다**는 것입니다.

Claude Code에서 DeepSeek V4-Pro에게 직접 여러 Agent를 띄우게 해서, 보안성, 기능 정확성, 코드 품질 등 서로 다른 관점에서 프로젝트 전체를 스캔하고 발견한 문제를 문서에 모아 쓰게 했습니다.

![DeepSeek V4-Pro가 코드를 스캔하고 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/deepseek-v4-pro-scan-analyze-code.png)

V4-Pro는 실제로 꽤 많은 문제를 찾아냈고, 가장 시급한 TOP 5는 다음과 같습니다.

1. **API Key 평문 저장** — 암호화기가 구현되어 있지만 연결되지 않음
2. **시스템 관리 API에 권한 통제 없음** — 일반 사용자가 LLM 설정을 수정할 수 있음
3. **Redis 역직렬화 취약점** — `activateDefaultTyping`이 임의 클래스 인스턴스화를 허용
4. **하드코딩된 서드파티 API Key** — Bocha의 실제 키가 코드에 커밋됨
5. **기능 버그** — History 페이지의 "다시 분석" 버튼이 라우트 파라미터를 읽지 않아 동작하지 않음

대략 훑어봤는데 대체로 합리적이었습니다. 특히 보안 관련 문제는 중요하게 봐야 하며, 세 번째인 Redis 역직렬화 취약점은 악용될 경우 결과가 매우 심각합니다.

다음으로 V4-Pro가 찾아낸 문제를 당시 계정에서 쓸 수 있던 **GPT-5.5**에게 그대로 넘겨 검토하게 했습니다.

![GPT5.5가 DeepSeek V4-Pro가 찾은 문제를 수정](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/gpt5-5-fix-problems-found-by-deepseek-v4-pro.png)

**왜 V4-Pro가 직접 고치게 하지 않았을까요?** 코드 감사와 코드 수정은 서로 다른 능력이므로, 서로 다른 모델로 교차 검증하는 편이 더 믿을 만하기 때문입니다. 하나는 문제를 찾고, 다른 하나는 문제를 확인하고 수정을 실행합니다.

GPT-5.5는 검토 후 수정을 실행했습니다. 여기에 기록한 것은 사례가 발생했을 당시의 모델 선택이며 현재의 추천을 의미하지 않습니다. 최종적으로는 여전히 테스트, 코드 리뷰, 키 교체 결과를 기준으로 해야 하며, 두 번째 모델의 확인을 증거의 완결로 간주해서는 안 됩니다.

이 사례는 **저비용 모델의 1차 선별, 더 강한 모델의 검토, 마지막으로 테스트와 사람의 검수**라는 역할 분담을 채택했습니다. 구체적으로 얼마나 절약되는지는 입력 길이, 캐시 적중, 출력량, 당시의 모델 가격에 달려 있으며, 완전한 호출 기록이 없을 때는 "최소 두 자릿수 배"라는 결론을 내리는 것이 적절하지 않습니다.

## 실전 5: 전체 프로젝트 스캔 분석

이것은 간단합니다. 주로 V4-Pro의 분석 품질을 검증하고, 겸사겸사 최종 Token 소모량을 확인하려는 것이었습니다.

![V4-Pro에게 agent-invest 스캔 분석을 시킴](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/claudecode-deepseek-v4-pro%5B1m%5D.png)

![V4-Pro가 agent-invest를 스캔 분석한 결과](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/v4-pro-scan-analyze-result-of-agent-invest.png)

다음은 V4-Pro가 최종 출력한 문서로, 프로젝트 구조, 주요 모듈, 처리해야 할 문제를 포괄합니다.

![V4-Pro가 최종 출력한 agent-invest 문서](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/v4-pro-final-output-agent-invest-document.png)

## DeepSeek V4 한눈에 보기: 실전을 본 뒤 숫자를 보기

위의 몇 가지 실전 작업을 보고 나서 DeepSeek V4의 하드 스펙을 보충하면 더 체감이 됩니다.

V4 Preview는 두 가지 모델을 함께 제공합니다. 아래 표의 파라미터와 Benchmark는 DeepSeek 공식 보고서에서 가져온 것으로, 제조사가 발표한 결과이며 이 글의 작업에 대한 독립 평가와 같지 않습니다.

| 사양              | `deepseek-v4-pro`               | `deepseek-v4-flash`             |
| ----------------- | ------------------------------- | ------------------------------- |
| 총 파라미터            | **1.6T**                        | **284B**                        |
| 토큰당 활성 파라미터 | 49B                             | 13B                             |
| 컨텍스트 윈도우        | **1M tokens**                   | **1M tokens**                   |
| 추론 모드          | 비사고 / Think High / Think Max | 비사고 / Think High / Think Max |
| 오픈소스 라이선스          | MIT                             | MIT                             |

공식 보고서에 나열된 몇 가지 수치는 다음과 같습니다.

- **V4-Pro의 Codeforces 점수는 3206**으로, 보고서가 고른 비교 모델 중 1위입니다.
- **SWE-bench Verified 80.6%**이며, 보고서의 Claude Opus 4.6 비교 결과는 80.8%입니다. 이 점수만으로 두 모델이 구체적인 코드베이스에서 갖는 능력이나 비용이 동등하다고 추론할 수는 없습니다.
- **1M 컨텍스트 시나리오에서** V4-Pro의 토큰당 추론 FLOPs는 V3.2의 **27%**에 불과하고 KV 캐시 사용량은 **10%**에 불과합니다.

여기에 나온 경쟁 모델 이름과 점수는 V4 Preview 발표 보고서의 과거 시점 스냅샷이며, 이 글의 검증 기준일 시점의 모델 순위표가 아닙니다.

![V4 Benchmark 데이터](https://oss.javaguide.cn/github/javaguide/ai/coding/deepseek-v4/v4-benchmark.png)

이어서 가격을 보겠습니다.

| API 가격(100만 토큰당, 2026-08-24 기준) | `deepseek-v4-flash` | `deepseek-v4-pro` |
| ----------------------------------------- | ------------------- | ----------------- |
| 입력(캐시 미적중) 한가 / 피크             | $0.22 / $0.44       | $0.66 / $1.32     |
| 입력(캐시 적중) 한가 / 피크               | $0.007 / $0.014     | $0.022 / $0.044   |
| 출력 한가 / 피크                     | $0.66 / $1.32       | $1.98 / $3.96     |

> 피크 시간대는 베이징 시간 기준 월~금 9:00-12:00, 14:00-18:00이며, 나머지 시간대(주말 포함)는 한가 요금으로 단가가 피크 요금의 절반입니다.

실제 청구액은 캐시 적중률, 컨텍스트 길이, 출력 규모에 달려 있습니다. 회사 간 비용 비교는 입력, 출력, 캐시, 재시도의 기준도 통일해야 하는데, 이 글에는 완전한 호출 기록이 없으므로 고정된 배수는 더 이상 제시하지 않습니다. 가격은 바뀔 수 있으므로 사용 전에 [DeepSeek 공식 가격 페이지](https://api-docs.deepseek.com/quick_start/pricing/)를 다시 확인하세요.

이 가격표로 보면 Flash는 비용에 민감하고 결과를 검증하기 쉬운 작업에 더 적합합니다. 일상 대화, 콘텐츠 생성, 간단한 질의응답에 적합한지는 품질과 지연 시간을 실측해 봐야 합니다.

모델 이름 마이그레이션 자체는 변경이 크지 않지만, 컨텍스트 길이, 도구 호출, 오류 처리를 회귀 테스트해야 하므로 "비용 제로"로 취급해서는 안 됩니다. 공식이 밝힌 구 모델 중단 시점은 **2026-07-24 15:59 UTC(베이징 시간 23:59)**입니다. 이 글을 읽는 시점에 이미 그 시간이 지났다면 먼저 모델 목록으로 구 ID가 아직 사용 가능한지 확인해야 합니다.

## 시나리오별 제안

| 시나리오                               | 제안                                    | 검증 포인트                                   |
| ---------------------------------- | --------------------------------------- | ------------------------------------------ |
| 일상 대화, 콘텐츠 생성, 간단한 질의응답       | 먼저 `deepseek-v4-flash` 시도                | 품질, 지연 시간, 캐시 적중률                     |
| Agent Coding, 코드 리팩터링, 전체 프로젝트 분석 | 먼저 `deepseek-v4-pro` 시도                  | 도구 호출, 여러 파일에 걸친 수정, 테스트 통과율, 실제 비용 |
| 고위험 복잡 코딩과 독립 검토           | Claude Fable 5, GPT-5.6 등 현재 모델 계열과 비교 | 계정 사용 가능 여부, 작업 성공률, 보안 경계, 총비용   |

마지막 행은 2026-07-24 기준의 모델 계열 스냅샷이며, 구체적인 모델명과 사용 가능 여부는 계정과 공식 문서를 기준으로 하세요.

## 정리

이 글의 몇 가지 작업을 보면 V4-Pro는 모델 설정 업데이트, 마이그레이션 진단, 코드 감사 1차 선별까지는 해낼 수 있습니다. 공식 보고서의 SWE-bench Verified 80.6%와 Codeforces 3206은 참고할 수 있지만 팀 자체 코드베이스에 대한 평가를 대체할 수는 없습니다.

V4-Pro가 가성비가 좋은지는 캐시 적중률과 작업 길이에 달려 있습니다. V4-Flash는 더 저렴하지만 이 글의 면접 작업에서도 답변 누락이 나타났으므로, 점검 없이 개발의 주력으로 쓰기에는 적합하지 않습니다.

복잡한 코딩, 복잡한 질의응답, 최첨단 과학 추론은 여전히 작업별로 서로 다른 모델을 비교해야 합니다. 제 선택은 이렇습니다. 위험이 낮은 대량 작업은 먼저 Flash를 시도하고, 여러 파일에 걸친 변경과 핵심 수정은 더 강한 모델에 맡기되 테스트와 사람의 검수를 유지합니다.
