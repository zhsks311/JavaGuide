---
title: "Claude Code Multi-Agent 메커니즘 상세 해설: Subagent, Subtask, Fork, Agent Teams"
description: Claude Code 공식 문서와 커뮤니티 소스 코드 분석을 바탕으로 Subagent, Subtask, Fork Session, Agent Teams, 작업 협업, 권한 환류, 비용 통제를 정리하여 Claude Code의 멀티 Agent 메커니즘이 작업을 어떻게 쪼개고, 컨텍스트를 격리하고, 협업을 관리하는지 이해할 수 있도록 돕습니다.
category: AI 코딩 원리
tag:
  - Claude Code
  - Multi-Agent
  - AI Agent
  - AI 코딩
head:
  - - meta
    - name: keywords
      content: Claude Code,Multi-Agent,Subagent,Subtask,Fork Session,Agent Teams,AI Agent,컨텍스트 격리,작업 협업,AI 코딩
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/principles/claude-code-multi-agent.md

안녕하세요, 샤오 G입니다. 최근 한 G 친구가 이런 질문을 했습니다. Claude Code의 Subagent, Fork, Agent Teams는 결국 같은 것인가요? 면접에서 Claude Code Multi-Agent 메커니즘에 대해 질문받으면 어떻게 답해야 할까요?

저도 처음에는 이름만 몇 개 빙빙 도는 문제라고 생각했습니다. 그런데 공식 문서, changelog, 커뮤니티 소스 코드 분석을 한자리에 놓고 보니 차이가 꽤 컸습니다.

Claude Code는 단일 Agent만으로도 이미 많은 일을 할 수 있습니다. 평소에 코드를 고치고, 문제를 조사하고, 테스트를 보충하는 일은 대부분 충분합니다.

문제는 실제 프로젝트의 작업이 그렇게 깔끔하지 않다는 점입니다. 하나의 세션에서 검색하고, 읽고, 시행착오를 겪고, 마지막에 수정까지 만들어 내다 보면 대화를 이어 가는 사이에 컨텍스트가 더러워집니다.

예를 들어 API 성능 문제를 조사한다고 해 봅시다. 먼저 API를 검색하고, Mapper를 읽고, 로그를 보고, 인덱스를 확인하고, 중간에 SQL도 몇 개 시험해 봅니다. 정작 코드를 고쳐야 할 때가 되면 대화 기록에는 관련 없는 파일, 오래된 추측, 뒤집힌 방안이 가득 쌓여 있습니다.

사람이 봐도 피곤한데, 모델도 이런 과정 정보에 쉽게 휘둘립니다.

Claude Code Multi-Agent가 노리는 것이 바로 이런 **컨텍스트와 작업 분할 문제**입니다.

모든 일을 하나의 세션에 몰아넣지 않고 작업의 성격에 따라 나눕니다.

- 일회성 검색은 Subagent에게 맡기고,
- 이미 컨텍스트가 있는 곁가지 탐색은 `/subtask`에 맡기며, 독립적으로 이어 가야 할 때는 `/fork`를 쓰고,
- 여러 주체의 협업이 필요한 작업은 그때 Agent Teams를 씁니다.

그래서 Claude Code에서 Multi-Agent와 관련된 부분을 한데 모아 정리해 보았습니다. 이 글은 커뮤니티가 정리한 Claude Code 소스 코드 분석을 참고하여 원리 수준까지 들어가지만, 현재 사용법은 공식 문서와 changelog를 기준으로 합니다.

이 기능들은 빠르게 바뀝니다. 이 글의 버전 정보는 Claude Code v2.1.218(2026-07-24)까지 확인했습니다. v2.1.212부터 일반적인 경우 현재 세션 안의 forked subagent는 `/subtask`를 사용하고, `/fork`는 현재 대화를 복제해 독립적인 백그라운드 Session을 만듭니다. Agent View를 끄면 예외가 있습니다. `/subtask`를 쓸 수 없고 `/fork`가 계속 forked subagent를 시작합니다. 예전 글에서는 이 두 동작을 모두 Fork라고 불러서 혼동하기 쉽습니다.

## Claude Code에는 왜 여러 Agent가 필요할까?

작은 함수 하나를 쓰거나, 설정 하나를 고치거나, 테스트 한 조각을 보충하는 정도라면 보통 단일 Agent로 충분합니다.

하지만 여러 모듈에 걸친 작업을 실행할 때는 부족할 수 있습니다. 예를 들어 Claude Code에게 운영 환경의 슬로우 쿼리를 조사하라고 시키면 다음 작업을 연달아 해야 할 수 있습니다.

- 관련 API와 SQL 검색
- ORM / Mapper 계층 코드 읽기
- 인덱스와 실행 계획 확인
- 쿼리 로직 수정
- 테스트나 부하 테스트 스크립트 보충
- 마지막으로 원인과 변경 사항 요약

이 단계를 하나의 Agent가 모두 맡아 메인 세션에 전부 쌓으면 문제는 주로 두 곳에서 생깁니다.

- 과정 정보가 너무 많습니다. 검색에 걸린 관련 없는 파일, 오래된 로그, 실패한 방안, 임시 추측이 모두 컨텍스트에 남습니다. 이후 코드를 계속 쓸 때 모델은 이런 낡은 자료 속에서 현재 핵심을 건져 내야 합니다.
- 작업 관성입니다. 방금 데이터베이스 문제를 조사한 직후 다음 턴에서 프론트엔드 컴포넌트를 리뷰하라고 하면, 이전 턴의 판단 방식을 그대로 끌고 와서 볼 수 있습니다.

그래서 제가 이해하는 Multi-Agent는 **먼저 메인 세션을 보호하는 것입니다. 메인 세션은 판단과 반영을 맡고, 궂은일, 잡일, 곁가지 일은 나눌 수 있으면 나눕니다. 병렬 처리로 빨라지는 것은 분할이 합리적일 때 따라오는 부산물일 뿐입니다.**

이 발상은 컨텍스트 엔지니어링에서 흔히 말하는 "곁가지 과정의 격리"와 같은 이야기입니다. 메인 세션은 판단, 계획, 최종 결정을 남기고, 검색, 검증, 리뷰처럼 쉽게 부풀어 오르는 과정은 독립된 worker에게 맡깁니다.

![Sub-agent가 작업을 나누어 컨텍스트를 격리한다](https://oss.javaguide.cn/github/javaguide/ai/context-engineering/sub-agent-task-splitting-context-isolation%20.png)

먼저 제가 직접 정리한 표를 하나 보여 드리겠습니다. Claude Code의 멀티 Agent는 몇 가지 문제 유형으로 먼저 구분해 볼 수 있습니다.

| 문제                                       | 적합한 메커니즘 | 설명                                                                         |
| ------------------------------------------ | --------------- | ---------------------------------------------------------------------------- |
| 곁가지 검색이 너무 많아 메인 세션을 오염시킴 | Subagent        | 서브 에이전트가 직접 파일을 읽고 자료를 찾으며, 메인 세션은 결과만 받음      |
| 현재 컨텍스트를 상속해 곁가지 탐색을 해야 함 | `/subtask`      | 현재 세션 안의 forked subagent가 컨텍스트를 상속하고 결과를 반환            |
| 대화를 복제해 독립적으로 이어 가야 함      | `/fork`         | 독립적으로 재개하고 관리할 수 있는 백그라운드 Session을 생성                 |
| 여러 역할이 협업, 통신, 작업 가져가기를 해야 함 | Agent Teams     | 각 teammate는 독립적인 Claude Code 인스턴스이며, 공유 작업 목록과 메시지 메커니즘이 있음 |

> **환경 차이**: 이 표는 Agent View가 활성화된 기본 상황을 기준으로 정리했습니다. Agent View를 끄면 `/subtask`는 사용할 수 없고, `/fork`는 현재 세션 안의 forked subagent를 시작합니다.

이름에 모두 Agent가 들어가지만 하는 일은 꽤 다릅니다.

- Subagent의 사용법은 "가서 좀 알아보고, 다 알아보면 알려 줘"에 가깝습니다.
- `/subtask`는 현재 세션 안에서 컨텍스트를 복제해 곁가지 작업을 하고, `/fork`는 독립적인 백그라운드 Session을 만듭니다.
- Agent Teams는 독립된 인스턴스 여러 개가 함께 프로젝트를 진행하게 하며, 메시지를 보내고, 작업을 가져가고, 마지막에 취합할 수 있습니다.

![Subagents와 Agent Teams 비교](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-subagents-vs-agent-teams.png)

여기에는 세부 사항이 하나 더 있습니다. Subagent를 꼭 직접 지명해야 하는 것은 아닙니다. 공식 문서에 따르면 Claude는 Subagent의 `description`을 보고 언제 위임할지 판단합니다. 내장된 Explore, Plan, general-purpose 같은 Subagent도 적절한 작업에서는 자동으로 사용됩니다.

이 표를 보고 나면 더 현실적인 질문이 생깁니다. Subagent를 명시적으로 지정해야 할까, 그리고 언제 Agent Teams로 올려야 할까.

고를 때는 먼저 이렇게 물어보세요. **이 worker들끼리 서로 소통해야 하는가?**

조사해서 보고하기만 하면 된다면 Subagent로 충분합니다. 코드 리뷰, 로그 분석, 단일 지점 조사가 모두 여기에 속합니다.

여러 worker가 서로 메시지를 보내고, 작업을 가져가고, 중간 결과를 교환해야 할 때 비로소 Agent Teams를 고려합니다. 예를 들어 한 teammate는 백엔드 API를, 한 teammate는 프론트엔드 페이지를, 한 teammate는 테스트와 검수를 전담하는 경우입니다.

비용 측면도 현실적입니다. 각 teammate는 자신만의 컨텍스트 윈도우를 갖기 때문에 token 사용량이 활성 teammate 수와 함께 늘어납니다. 연구, 리뷰, 신규 기능 분할 같은 작업은 대체로 그만한 가치가 있지만, 일상적인 작은 수정은 단일 세션이 오히려 더 경제적입니다.

## Subagent: 메인 세션 안의 가벼운 위임

### Subagent란?

Subagent는 Claude Code에서 가장 자주 쓰이면서도 가장 과하게 쓰기 어려운 위임 메커니즘입니다.

메인 세션이 임시로 내보낸 worker라고 이해하면 됩니다. 자신만의 컨텍스트 윈도우가 있고, 지정된 도구를 사용할 수 있습니다. 작업이 끝나면 결과를 메인 세션에 돌려주며, 전체 검색 과정을 통째로 쏟아붓지는 않습니다.

많은 경우 Agent가 파일을 몇 개 더 읽는 것은 문제가 아닙니다. 골치 아픈 것은 검색 과정, 임시 판단, 결국 뒤집힌 추측까지 메인 세션으로 가져온다는 점입니다. Subagent의 장점이 바로 여기에 있습니다. 직접 조사하게 하고, 메인 세션은 정리된 결과만 받습니다.

저는 이 부분이 꽤 마음에 듭니다. 메인 세션이 함께 소모될 필요가 없습니다.

![Claude Code Explore Subagent: 곁가지 검색이 백그라운드에서 실행된다](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-explore-subagent-demo.png)

위 그림에서 메인 세션은 로그인, 인증, 권한 검증과 관련된 검색만 Explore subagent에게 넘겼습니다. 검색 과정은 백그라운드에서 돌아가고 메인 라인은 계속 깨끗하게 유지되며, 서브 에이전트가 끝나면 정리된 파일 목록, 호출 체인, 이후 주목할 점을 받습니다.

![Claude Code Sub-Agent: 메인 대화를 깨끗하게 유지한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode-sub-agent.png)

커스텀 Subagent는 언제 필요할까요?

제 판단은 이렇습니다. 같은 종류의 worker가 반복해서 나타나고 매번 같은 지침을 줘야 할 때 비로소 커스텀 Subagent로 정착시킵니다. 예를 들어 읽기 전용 코드 리뷰, 데이터베이스 쿼리 점검, 보안 스캔, 로그 원인 분석을 자주 시킨다면, 이런 작업은 역할, 도구 권한, 출력 형식이 비교적 안정적이므로 따로 하나 구성할 가치가 있습니다.

가끔 파일을 한 번 조사하거나 로그를 잠깐 보는 정도라면 Claude Code가 내장 Subagent를 쓰게 하거나 직접 위임하면 충분하고, "전문가처럼 보이려고" 굳이 파일을 만들 필요는 없습니다.

커스텀 파일은 보통 다음 위치에 둡니다.

```text
~/.claude/agents/
.claude/agents/
```

이 두 디렉터리가 기본적으로 존재하는 것은 아닙니다. 보이지 않는 것이 정상이며, 로컬 머신이나 현재 프로젝트에 아직 커스텀 Subagent를 만든 적이 없다는 뜻입니다.

새 버전 문서의 생성 방식은 더 직접적입니다. Claude에게 대신 써 달라고 하거나, 직접 디렉터리를 만들고 Markdown 파일을 쓰면 됩니다. `/agents`는 v2.1.198부터 더 이상 대화형 생성 마법사를 열지 않고, Claude에게 만들어 달라고 하거나 `.claude/agents/`를 직접 편집하라고 안내만 합니다. 이번 세션에서 `agents` 디렉터리를 처음 새로 만들었다면 Claude Code를 재시작해야 발견할 수 있을 수 있습니다.

사용자 수준 Subagent는 모든 프로젝트에 적용되고, 프로젝트 수준 Subagent는 팀과 공유하기에 적합합니다.

Subagent 파일은 Markdown + YAML frontmatter이며, 이름, 설명, 도구, 모델, 권한 모드, hooks, skills를 설정할 수 있습니다. `name`과 `description`은 필수이고, 그중 `description`이 매우 중요합니다. Claude가 이것을 보고 언제 자동으로 위임할지 판단하기 때문입니다.

### Subagent는 어떻게 실행될까?

실행 로그나 커뮤니티 소스 코드 분석을 보면 `Agent` 도구의 1회 호출 파라미터 중 특히 눈여겨볼 것은 다음과 같습니다.

| 파라미터            | 역할                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `description`       | 메인 세션에 보여 주는 작업 간단 설명                                                              |
| `prompt`            | 서브 에이전트에게 맡길 구체적인 작업                                                              |
| `subagent_type`     | 어떤 종류의 Subagent를 쓸지 지정. 생략하면 여전히 `general-purpose`이며 자동으로 fork가 되지는 않음 |
| `model`             | 서브 에이전트가 사용할 모델 별칭을 지정                                                           |
| `run_in_background` | 백그라운드 실행 여부. 새 버전에서 명시적으로 설정하지 않으면 Claude가 스스로 선택하며, v2.1.198부터 기본이 백그라운드 실행 |
| `name`              | 백그라운드 Subagent 또는 Agent Teams teammate에 지정 가능한 이름을 부여                           |
| `team_name`         | 구버전 Agent Teams에서 사용하던 필드. 새 버전에서도 받아들이지만 무시됨                           |

이 표는 `Agent` 도구의 호출 파라미터이지 `.claude/agents/*.md`의 YAML frontmatter가 아닙니다. Subagent 파일에서 이에 해당하는 백그라운드 및 작업 공간 설정은 `background`, `isolation` 등의 필드입니다.

이 표를 외울 필요는 없습니다. 핵심은 "`subagent_type`을 생략하면 암묵적으로 fork된다"는 구버전 구현 설명에 의존하지 말라는 것입니다. 일반 Agent 호출은 타입을 지정하지 않으면 `general-purpose`를 사용합니다. 컨텍스트를 상속해야 한다면 현재 버전이 제공하는 `/subtask`나 해당 fork 설정을 명시적으로 사용해야 합니다.

내부 구현에서 `AgentTool`은 진입점과 라우팅을 맡고, 서브 에이전트를 실제로 실행하는 것은 `runAgent()`입니다.

`runAgent()`는 먼저 일련의 런타임 준비를 합니다.

- agent 자신에게 필요한 MCP Server 초기화
- 서브 에이전트 전용 `ToolUseContext` 생성
- `SubagentStart` 관련 hooks 실행
- sidechain transcript와 agent metadata 기록
- `query()` 메인 루프 진입

이런 세부 사항은 한 가지를 말해 줍니다. Subagent는 메인 세션 안의 평범한 함수 호출이 아닙니다. Claude Code의 Agent runtime을 재사용하며, 도구, 권한, 컨텍스트, 메시지 스트림, transcript가 있습니다.

그래서 좀 더 온전한 곁가지 작업을 맡기기에 적합합니다. 파일 한 묶음을 읽게 하거나, 리뷰 한 라운드를 돌리거나, 결론을 내게 하는 것이 이런 과정을 메인 세션에 쌓는 것보다 깔끔합니다.

### 어떤 작업을 Subagent에게 맡기면 좋을까?

저는 보통 다음과 같은 작업을 Subagent에게 맡깁니다.

- 특정 모듈을 읽기 전용으로 리뷰하고 마지막에 문제 목록을 제시
- 특정 종류의 오류 로그를 검색하고 메인 세션은 결론만 받기
- 외부 라이브러리의 사용법을 요약하되 검색 과정은 가져오지 않기
- 변경 사항 하나에 대해 독립적으로 검증하고, 실패하면 다시 한 번 보내기

메인 세션이 계속 판단에 참여해야 하는 작업은 분리하지 않는 편이 좋습니다.

예를 들어 핵심 파일을 고치는 중에 메인 세션과 서브 에이전트가 동시에 손을 대면, 결국 빨라지지는 않고 오히려 충돌만 만들기 쉽습니다. 제 습관은 Subagent에게 읽기 전용 작업과 검증을 많이 시키고, 메인 라인 수정에는 직접 참여시키지 않는 것입니다.

## `/subtask`, `/fork`, 백그라운드 Agent: 언제 컨텍스트를 상속할까?

### `/subtask`와 일반 Subagent의 차이

일반 Subagent는 보통 메인 세션이 명확한 prompt 하나를 주면서 작업을 시작합니다. 기본적으로 메인 세션의 전체 이력을 상속하지 않습니다. 그렇지 않으면 "과정 정보 격리"의 의미가 사라지기 때문입니다.

`/subtask`는 다른 길을 갑니다. 현재 세션 안에서 forked subagent를 시작하고, 부모 세션에 이미 형성된 대화 컨텍스트를 상속한 뒤 결과를 현재 메인 라인에 돌려줍니다. 이 경로는 명시적으로 선택해야 하며, `subagent_type`을 생략한다고 implicit fork가 트리거되지는 않습니다.

이것은 다소 특별한 순간에 적합합니다. 메인 세션에 마침 품질 좋은 컨텍스트가 있고, 이를 낭비하고 싶지 않으면서 몇 가지 방향으로 시도해 보고 싶을 때입니다.

예를 들어 메인 세션에서 결제 모듈 전체를 다 읽은 상태에서, 이제 몇 가지 방향으로 나누어 조사하고 싶다고 합시다.

- 상태 머신 설계 문제 조사
- 멱등성 로직 문제 조사
- 테스트 커버리지 공백 조사

이럴 때는 `/subtask`가 일반 Subagent보다 더 적합합니다. 각 child가 부모 세션이 방금 쌓아 둔 컨텍스트를 받을 수 있어 프로젝트를 다시 읽을 필요가 없습니다.

![Claude Code Fork: 현재 컨텍스트를 기반으로 백그라운드 분기를 시작한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-fork-subagent-demo.png)

위 그림은 구버전 `/fork`의 동작을 기록한 것입니다. v2.1.212 이후의 명칭을 따르면, Agent View가 활성화되어 있을 때 현재 세션 안에서 이런 컨텍스트 분기를 하려면 `/subtask`를 써야 합니다. 지금의 `/fork`는 전체 대화를 독립적인 백그라운드 Session으로 복제하며, 따로 보고, 재개하고, 이어 갈 수 있습니다. Agent View를 끄면 `/subtask`는 사용할 수 없고 `/fork`는 여전히 예전의 forked subagent 동작을 유지합니다.

### 두 가지 복제 방식의 적용 시점과 제약

커뮤니티의 내부 구현 분석에 따르면, 현재 세션 안의 forked subagent는 부모 세션에서 이미 렌더링된 system prompt와 메시지 이력을 재사용합니다. 이는 prompt cache 재사용에 유리하지만, 구현상의 관찰일 뿐이며 외부에 안정적인 API로 간주해서는 안 됩니다.

이렇게 하는 주된 이유는 prompt cache입니다.

fork child마다 system prompt 생성 로직을 다시 호출하면, 내용이 같아 보여도 동적 설정, 도구 목록, 실험 스위치 같은 세부 사항 때문에 바이트가 일치하지 않을 수 있습니다.

바이트가 일치하지 않으면 prompt cache 적중에 영향이 갑니다.

부모 세션의 컨텍스트를 재사용하는 것은 prompt cache에 영향을 주며, Multi-Agent를 컨텍스트와 도구 등록 같은 하위 메커니즘에 묶어 놓기도 합니다.

이것이 `/subtask`가 "컨텍스트가 막 준비된 직후 곧바로 곁가지 하나를 보충하는" 용도에 적합한 이유이기도 합니다. 곁가지를 독립적으로 관리하거나, 나중에 이어 가거나, 따로 재개해야 한다면 지금의 `/fork`가 더 적합합니다. 파일 수정이 서로 영향을 줄까 걱정된다면 Agent에 `isolation: "worktree"`를 설정해 변경 사항을 독립된 Git Worktree에 둘 수 있습니다.

**백그라운드 Agent가 해결하는 것은 대기 문제입니다.**

예를 들어 한 Agent에게 전체 코드 리뷰를 돌리게 하고 다른 Agent에게는 로그를 분석하게 하면, 메인 세션은 설계와 작업 분할을 계속할 수 있습니다. 백그라운드 Agent가 끝나면 결과를 다시 돌려받습니다.

백그라운드 작업을 너무 많이 열면 관리 비용이 바로 올라갑니다. 현재 세션의 `/subtask`와 다른 백그라운드 Subagent는 `/tasks`로 확인, 인수, 중지하고, `/fork`가 만든 독립 백그라운드 Session은 `claude agents`로 Agent View를 열어 통합 관리합니다. 둘 다 백그라운드에서 실행되지만 같은 계층의 작업은 아닙니다.

![Claude Code Agent View](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claude-agents-list-view-20260518102539932.png)

하지만 백그라운드라고 공짜는 아닙니다. 백그라운드 Agent도 여전히 token을 소비하고, 컨텍스트와 작업 상태를 차지합니다. 너무 많이 열면 메인 세션은 막히지 않아도 사람이 오히려 작업 더미를 관리해야 합니다.

Claude Code는 기본 상한도 두었습니다. Claude가 `Agent` 도구로 생성할 수 있는 Subagent는 Session당 최대 200개이고, 기본적으로 동시에 최대 20개까지 실행됩니다. 전자는 `CLAUDE_CODE_MAX_SUBAGENTS_PER_SESSION`으로, 후자는 `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`로 조정할 수 있으며, Ultracode Session에는 기본 동시 실행 상한이 적용되지 않습니다.

이 두 상한은 주로 `Agent` 도구가 새 Subagent를 계속 생성하는 것을 막습니다. 수동으로 실행한 `/subtask`도 쿼터에 계산되고 동시 실행 슬롯을 차지하지만, 상한에 도달한 뒤에도 시작할 수는 있습니다. `/fork`가 만드는 것은 독립 Session이므로 현재 세션의 200개 쿼터에 포함되지 않으며 자체 예산을 가집니다.

Subagent는 기본적으로 다시 Subagent를 만들 수 없습니다. 중첩 위임이 필요하면 `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`로 계층을 설정할 수 있습니다. Agent Teams에서 in-process teammate는 teammate를 계속 생성할 수 없고, 그 teammate 자신의 Subagent도 포그라운드에서만 실행할 수 있습니다. 이런 제한은 보호 장치이지 권장 목표가 아니며, 일상 작업에서는 보통 한참 못 미치게 사용합니다.

`/subtask`와 `/fork`의 공통 대가는 둘 다 부모 세션 이력을 복제한다는 것입니다.

부모 세션이 깨끗할수록 컨텍스트 복제의 가치가 큽니다. 모듈을 막 읽었거나, 작업 계획을 정리했거나, 핵심 파일과 제약을 설명해 둔 상태에서 `/subtask`나 `/fork`를 열면 반복 읽기 비용을 아낄 수 있습니다.

반대로 메인 세션에서 이미 오래 대화해서 관련 없는 파일, 오래된 추측, 실패한 방안, 임시 판단이 가득 쌓여 있는 상태에서 또 fork를 하면, 이 엉킨 실타래를 각 child에게 복사해 주는 셈입니다.

이런 경우 세션을 복제하는 것은 작업을 분담하는 것이 아니라 혼란을 복제하는 것입니다.

## Agent Teams: 독립적인 Claude Code 인스턴스의 묶음

### Agent Teams와 Subagent의 차이

Agent Teams는 Claude Code에서 더 무거운 멀티 Agent 메커니즘이므로 Subagent의 강화판으로 생각하지 마세요.

하나의 session이 team lead(이하 lead)가 되어 작업 조율, 작업 분배, 결과 종합을 맡고, teammates는 독립적으로 일합니다. 각 teammate는 자신만의 context window가 있고 서로 통신할 수 있습니다.

이 부분은 착각하기 쉽습니다. teammate는 lead의 채팅 이력을 상속하지 않습니다. 새로 연 Claude Code session처럼 현재 프로젝트의 `CLAUDE.md`, MCP servers, Skills를 로드하고 lead가 보낸 spawn prompt도 받지만, 앞서 오갔던 논의, 임시 추측, 뒤집힌 방안은 자동으로 넘어가지 않습니다.

그래서 spawn prompt에 "가서 백엔드 좀 봐"라고만 써서는 안 됩니다. 핵심 경로, 이미 알려진 제약, 원하는 출력을 모두 써야 합니다. 그렇지 않으면 teammate는 깨끗한 윈도우를 받지만, 방금 무엇을 논의했는지 모를 만큼 깨끗할 수도 있습니다.

Subagent는 보통 "다 하고 돌아와서 보고"합니다. 반면 teammate는 shared task list와 mailbox를 통해 협업합니다. 누군가 작업을 가져가고, 누군가 정보를 보충하고, lead가 마지막에 취합합니다.

teammate는 기존 Subagent 정의를 재사용할 수도 있습니다. 예를 들어 이미 `security-reviewer`를 작성해 두었다면 teammate를 spawn할 때 이 agent type을 지정할 수 있습니다. 이 정의의 `tools`와 `model`을 그대로 쓰고, 정의 본문을 teammate의 system prompt에 덧붙입니다. 다만 `skills`와 `mcpServers` 두 frontmatter 필드는 이 경로로는 적용되지 않으며, teammate는 일반 session의 프로젝트 및 사용자 설정에 따라 Skills / MCP servers를 로드합니다.

사용하기 전에 실험 스위치도 먼저 켜야 합니다. 현재 Agent Teams는 여전히 experimental이고 기본적으로 꺼져 있으므로 다음을 설정해야 합니다.

```json
{
  "env": {
    "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"
  }
}
```

또는 shell에서 같은 이름의 환경 변수를 설정합니다.

### shared task list, mailbox, teammate mode

Agent Teams는 teammate 몇 명이 하나의 큰 채팅창에서 메시지를 주고받게 하는 것이 아닙니다. 주로 두 가지 장치로 협업합니다.

| 구성 요소        | 역할                                                    |
| ---------------- | ------------------------------------------------------- |
| shared task list | 팀 작업을 기록하며, teammate가 작업을 가져가고 완료할 수 있음 |
| mailbox          | teammate 간에 메시지를 보내고, 정보를 요청하고, 상태를 동기화 |

여기서 추가된 것은 결과 보고만이 아닙니다. Agent Teams는 shared task list와 mailbox를 유지하여 teammate가 작업을 가져가고, 상태를 동기화하고, 서로 정보를 보충할 수 있게 합니다.

shared task list를 평범한 TODO로 보면 이 메커니즘을 과소평가하게 됩니다. 작업에는 `pending`, `in progress`, `completed` 세 가지 상태가 있고 의존 관계도 설정할 수 있습니다. 의존 작업이 끝나지 않으면 뒤의 작업은 가져갈 수 없습니다. 여러 teammate가 같은 작업을 두고 경쟁하면 Claude Code는 파일 잠금으로 동시 점유 충돌을 막습니다.

메시지도 마찬가지입니다. lead는 각 teammate에게 이름을 부여하고, 이후에는 이름으로 메시지를 보낼 수 있습니다. teammate가 유휴 상태가 되거나 실패하면 lead에게 자동으로 알리므로 lead가 계속 폴링할 필요가 없습니다.

소스 코드 분석에서는 더 밑바닥의 구현을 볼 수 있습니다. mailbox는 파일 기반 inbox이고 쓸 때 동시성 잠금을 고려합니다. task list는 teammate가 prompt를 받기만 하는 것이 아니라 work item을 claim할 수 있게 합니다.

일반 Subagent는 일회성 위임에 가깝습니다. Agent Teams는 공유 작업과 메시지를 유지하므로 느낌이 작은 워크 큐에 더 가깝습니다.

prompt를 쓰는 방식도 달라집니다. Subagent를 쓸 때는 작업을 한 번에 분명히 설명하는 것이 좋고, Agent Teams를 쓸 때는 lead가 먼저 큰 작업을 shared task list로 쪼개 놓고, teammate가 작업 목록과 메시지를 중심으로 앞으로 밀고 나갈 수 있습니다.

![Claude Code Agent Teams: 여러 teammate가 전체 분석 체인을 두고 협업하여 리뷰한다](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-agent-teams-agentinvest-review.png)

위 그림은 실제 프로젝트에 더 가까운 예시입니다. team lead가 먼저 AgentInvest의 전체 분석 체인을 백엔드 SSE, Agent 오케스트레이션, 프론트엔드 렌더링, 테스트와 복원력 리스크의 네 갈래로 나눈 뒤 teammate 4개를 spawn해서 각각 가져가게 했습니다. 여기서 핵심은 검색 작업을 몇 개 더 여는 것이 아니라, teammate들이 같은 shared task list를 두고 분업하며 진행하고 마지막에 lead가 모듈 간 문제를 취합한다는 점입니다.

`--teammate-mode`는 teammate를 어떻게 표시할지 제어합니다.

| 모드         | 의미                                                                  |
| ------------ | --------------------------------------------------------------------- |
| `in-process` | 기본 모드. 현재 프로세스 안에서 teammates를 표시                      |
| `auto`       | tmux / iTerm2를 사용할 수 있으면 분할 화면을 쓰고, 아니면 in-process로 되돌아감 |
| `tmux`       | tmux 또는 iTerm2 분할 화면 사용                                       |
| `iterm2`     | iTerm2 native split panes 사용. v2.1.186에서 추가                     |

`teammateMode`의 기본값은 v2.1.179에서 `auto`에서 `in-process`로 바뀌었습니다.

이런 버전 변화는 스크립트나 팀 문서를 쓸 때 유의해야 합니다. 인터넷의 많은 튜토리얼이 여전히 tmux를 기본으로 추천하거나 예전의 team 생성 절차를 그대로 쓰기 때문에, 그대로 베끼면 현재 버전과 맞지 않을 수 있습니다.

### v2.1.178 이후의 버전 변화

구버전 구현에서는 `TeamCreate` / `TeamDelete`, `team file`, `team_name` 같은 세부 사항을 볼 수 있습니다. 이런 내용은 Agent Teams의 진화를 이해하는 데는 도움이 되지만, 현재의 안정적인 사용법으로 그대로 쓸 수는 없습니다.

v2.1.178 이후에는 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`를 켜면 첫 teammate가 생성될 때 현재 Session의 Agent Team이 자동으로 구성되며, 별도의 생성 단계가 필요하지 않습니다. 하나의 Session에는 동시에 하나의 Team만 있고, 이름 붙은 다른 Team을 더 만들 수 없습니다.

`TeamCreate`와 `TeamDelete` 도구는 제거되었고, 런타임 Team 설정은 Session이 끝날 때 자동으로 정리됩니다.

`Agent` 도구의 `team_name` 파라미터는 여전히 받아들여지지만 무시됩니다. `TaskCreated`, `TaskCompleted`, `TeammateIdle` hook payload의 `team_name`도 호환용 필드입니다.

Agent Team이 실행되는 동안에는 두 종류의 로컬 디렉터리를 사용합니다. Team runtime config는 `~/.claude/teams/{team-name}/config.json`에, Task list는 `~/.claude/tasks/{team-name}/`에 있습니다.

이 두 디렉터리는 Claude Code가 자동으로 생성하고 갱신합니다. Config에는 Session ID, Pane ID, Members 같은 런타임 정보가 들어 있고 Session이 끝나면 삭제됩니다. Task list는 로컬에 남아 Session을 재개한 뒤에도 계속 쓸 수 있으며 정리 주기는 `cleanupPeriodDays`로 제어합니다. 이 파일들을 직접 수정하지 말고, 프로젝트에 `.claude/teams/teams.json`을 써 놓고 효과를 기대하지도 마세요.

그래서 구버전 소스를 읽을 때는 나누어 봅니다.

- 구버전 구현은 Agent Teams에 왜 task list, mailbox, team 디렉터리가 있는지 이해하는 데 도움이 되고,
- 현재 사용 방식은 공식 문서를 기준으로 해야 하며, 더 이상 사용자에게 `TeamCreate`를 호출하라고 가르치면 안 됩니다.

## 권한, 비용, 버전 변화

**권한 요청은 먼저 lead로 돌아간다**

멀티 Agent에서 가장 두려운 것 중 하나는 worker가 메인 세션의 권한을 우회해서 직접 파일을 고치고 명령을 실행하는 일입니다.

Claude Code는 teammate가 스스로 결정하게 두지 않습니다. 사용자의 확인이 필요한 권한 요청은 여전히 lead로 돌아갑니다.

소스 코드 분석에서 leader permission bridge를 볼 수 있습니다. in-process teammate가 사용자 확인이 필요하면 요청을 우선 leader의 ToolUseConfirmQueue에 밀어 넣고, UI에는 worker 표시가 붙습니다. bridge를 쓸 수 없을 때는 mailbox 경로로 후퇴합니다.

사용자는 여전히 한 곳에서 권한을 판단하며, 여러 teammate에서 각각 확인 팝업을 지켜볼 필요가 없습니다.

Subagent도 자신만의 도구 범위와 hooks를 설정할 수 있습니다.

공식 Subagent 문서에는 읽기 전용 데이터베이스 쿼리만 허용하는 예시가 있습니다. `PreToolUse` hook으로 Bash 명령을 검사하다가 `INSERT`, `UPDATE`, `DELETE` 같은 쓰기 작업이 발견되면 종료하여 실행을 막는 방식입니다.

이런 설계는 도구 호출 보안 계층화와 같은 방향입니다. 위험이 낮은 작업은 완화하고, 위험이 높은 작업은 확인을 받아야 하며, 파일 삭제, 커밋, 배포, 데이터베이스 쓰기가 걸린 경우에는 prompt 한 줄의 제약에만 의존해서는 안 됩니다.

![도구 호출 보안 위험 계층화: 위험 등급에 따라 서로 다른 통제 전략을 적용한다](https://oss.javaguide.cn/github/javaguide/ai/llm/structured-output-function-calling-tool-call-security.png)

**비용은 주로 여러 개의 독립 컨텍스트에 든다**

Agent Teams가 비싼 것은 주로 각 teammate가 독립적인 Claude Code 인스턴스이기 때문입니다.

저는 비용 통제를 몇 가지 사용 습관으로 압축합니다.

- teammate의 모델은 명시적으로 지정하거나 `/config`에서 `Default teammate model`을 설정하세요. 반드시 lead의 `/model`을 자동으로 따라가는 것은 아닙니다.
- 대부분의 워크플로는 먼저 teammate 3~5명으로 시작하세요. 집중된 teammate 셋이 흩어진 teammate 다섯보다 더 잘 맞는 경우가 많습니다.
- task는 너무 잘게 쪼개지도, 오랫동안 check-in이 없을 만큼 크게 만들지도 마세요. 함수 하나, 테스트 파일 하나, 리뷰 한 번처럼 자기완결적인 산출물이 좋습니다.
- 처음에는 연구, 리뷰, 버그 조사처럼 코드를 쓰지 않는 작업으로 시도하세요.
- 병렬로 코드를 고쳐야 한다면 가능한 한 teammate마다 다른 파일을 맡게 하여 두 teammate가 같은 파일을 동시에 고치는 일을 피하세요.

결국 이것도 컨텍스트 관리입니다.

teammate를 셋 여는 것은 여러 윈도우를 동시에 유지하는 것이지, 윈도우 하나를 셋으로 쪼개는 것이 아닙니다. 작업을 정말 병렬화할 수 있다면 이 비용은 가치가 있지만, 작업 자체가 강하게 의존적이어서 상대의 결과를 반복해서 기다려야 한다면 꼭 이득은 아니며, 결국 스스로 오버헤드를 만드는 꼴이 되기 쉽습니다.

**버전 정보는 스냅샷으로만 봐야 한다**

이 글은 Claude Code v2.1.218(2026-07-24) 기준으로 확인했습니다. 버전 정보는 바뀌므로 구체적인 기능은 여전히 공식 문서와 changelog를 따르세요. 특히 Agent Teams, Subagent, Skills처럼 빠르게 바뀌는 기능은 예전 글의 명령과 도구 이름이 계속 유효하다고 할 수 없습니다.

## 실제로 쓸 때는 어떻게 고를까?

**작은 작업은 단일 Agent**

작업이 명확하고, 변경 범위가 작고, 컨텍스트가 복잡하지 않다면 단일 Agent를 쓰고 너무 복잡하게 생각하지 마세요.

예를 들면 다음과 같습니다.

- 함수 하나 수정
- 단위 테스트 하나 보충
- 설정 하나 조정
- 코드 한 부분 설명

이런 작업에서 처음부터 Subagent나 Agent Teams를 열면 스케줄링 비용만 늘어납니다. 작은 수정은 세션 하나로 끝내는 것이 오히려 가장 안정적입니다.

**곁가지 작업은 Subagent**

저는 Subagent를 "한 번 뛰고 오는" 사람으로 봅니다.

예를 들어 모듈 하나를 읽기 전용으로 리뷰하게 하거나, 오류 로그 묶음을 검색하게 하거나, 어떤 모듈의 컨텍스트를 정리하게 하거나, 방금 수정한 코드를 독립적으로 검증하게 합니다.

이런 일에는 공통점이 있습니다. 과정은 중요하지 않을 수 있고 결론이 중요합니다. 메인 세션은 어디에 문제가 있는지, 증거가 어디 있는지, 다음에 어떻게 고칠지만 알면 되며, 모든 검색 결과와 임시 추측과 실패한 경로를 들여올 필요가 없습니다.

핵심 코드를 정말 건드려야 한다면 저는 여전히 메인 세션에서 하는 편을 선호합니다. Subagent는 단서를 찾고 결과를 검증하고, 메인 세션은 판단과 반영을 맡습니다.

**협업이 필요할 때 Agent Teams**

Agent Teams는 좀 더 신중하게 씁니다. "조사하고 돌아와서 보고"만으로는 부족한 작업에 적합합니다.

예를 들어 신규 기능 하나가 백엔드 API, 프론트엔드 인터랙션, 테스트 전략, 반대 방향 리뷰에 동시에 걸쳐 있는 경우입니다. 여러 teammate가 각자 자기 것만 보는 것이 아니라 서로 물어봐야 합니다. 이 API 필드가 바뀌었는데 프론트엔드도 따라가야 하나? 테스트를 보충해야 하나? 지금 누가 여유가 있어서 다음 덩어리를 가져갈 수 있나?

이럴 때 shared task list와 메시지 메커니즘이 가치를 가집니다. 그렇지 않고 worker를 몇 개 더 열어 각자 한 구간씩 요약해 오는 정도라면 Subagent로 충분합니다.

다음과 같은 상황은 억지로 나누지 마세요. 같은 파일 안의 연속적인 수정, 순서 의존성이 강한 작업, 한 사람이 전체 컨텍스트를 계속 쥐고 있어야 하는 작업입니다. 억지로 나누면 조율 오버헤드만 늘어납니다.

여러 Agent가 모두 코드를 고쳐야 한다면 먼저 작업 공간을 분리하는 것이 좋습니다. 비교적 안정적인 방법은 Agent마다 Git Worktree 하나를 쓰고, 브랜치 하나에는 명확한 작업 하나만 담은 다음, 마지막에 사람이나 lead가 머지와 검수를 하는 것입니다.

![Claude Code Git Worktree](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-git-worktree.png)

**먼저 작업을 명확히 나누고, 그다음에 Agent를 늘린다**

작업 경계가 불분명하면 여러 Agent는 방향이 어긋난 중간 결과만 더 많이 만들어 냅니다. 먼저 단일 Agent로 목표와 의존 관계를 명확히 하고, 독립적으로 검증할 수 있는 것은 Subagent에게 맡기며, 현재 컨텍스트를 재사용할 가치가 있으면 `/subtask`나 `/fork`를 선택하고, 역할 간 통신이 정말 필요할 때 Agent Teams를 활성화하세요.

더 구체적으로는 먼저 직렬 파이프라인으로 돌려 볼 수 있습니다. Plan은 읽기 전용 방안, Code는 단일 작업 수행, Test는 검증 보충, Review는 diff만 보는 식입니다. 이 흐름이 안정된 뒤에 그중 독립적으로 실행할 수 있는 단계를 다른 Agent에게 나누어 줍니다.

![Multi-Agent 3 에이전트 협업 파이프라인](https://oss.javaguide.cn/github/javaguide/ai/coding/spec-coding-multi-agent-pipeline.png)

## 정리

여기까지 썼으니 처음의 질문으로 돌아가 봅시다. Claude Code의 Subagent, Fork, Agent Teams는 결국 어떻게 골라야 할까요?

먼저 "멀티 Agent가 더 빠른가"에 매달리지 마세요. 저는 이것을 컨텍스트를 다스리는 방식으로 보고 싶습니다. 메인 세션은 판단, 계획, 반영을 맡고, 곁가지 검색, 리뷰, 검증처럼 컨텍스트를 더럽히기 쉬운 일은 분리할 수 있으면 분리합니다.

Subagent는 과정을 격리하는 데 적합합니다. 직접 파일을 읽고, 로그를 조사하고, 읽기 전용 리뷰를 하게 하면 메인 세션은 결론과 증거만 받습니다.

`/subtask`는 현재 세션 안에서 이미 정리된 컨텍스트를 재사용해 곁가지를 한 번 완료하고 결과를 돌려보내는 데 적합합니다. Agent View가 활성화되어 있을 때 `/fork`는 대화 전체를 독립적인 백그라운드 Session으로 복제하여 이후 따로 관리하는 데 적합합니다. 메인 세션이 이미 어지러울 때는 둘 다 혼란을 복제할 뿐입니다.

Agent Teams는 한 단계 더 무겁습니다. 작업에 정말로 여러 teammate가 작업을 가져가고, 서로 통신하고, shared task list를 공유하는 것이 필요할 때만 쓸 가치가 있습니다. 여러 개의 독립 컨텍스트 값을 치러야 하고 조율 비용도 따릅니다.

제 사용 순서는 이렇습니다. 작은 작업은 단일 Agent, 깨끗한 곁가지는 일반 Subagent, 컨텍스트를 재사용해야 하면 `/subtask`와 `/fork` 중에서 선택, 정말 모듈을 넘나드는 협업이면 그때 Agent Teams를 엽니다. 이것의 주된 가치는 과정을 격리하고 책임을 분명히 하는 것이며, 병렬은 작업을 독립적으로 쪼갤 수 있을 때 따라오는 결과일 뿐입니다.

더 읽을거리로는 [컨텍스트 엔지니어링 실전 가이드](https://javaguide.cn/ai/agent/context-engineering.html)와 [Spec Coding 규격 주도 프로그래밍](https://javaguide.cn/ai-coding/practices/spec-coding.html)을 추천합니다. 전자는 컨텍스트 격리에, 후자는 멀티 에이전트 협업 파이프라인에 더 초점을 둡니다.

## 참고 자료

- [Claude Code Commands](https://code.claude.com/docs/en/commands)
- [Create custom subagents](https://code.claude.com/docs/en/sub-agents)
- [Run agents in parallel](https://code.claude.com/docs/en/agents)
- [Orchestrate teams of Claude Code sessions](https://code.claude.com/docs/en/agent-teams)
- [Claude Code Changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md)
- [Claude Code Source Code Deep Research Report(커뮤니티 소스 코드 분석, 비공식)](https://claudeai.dev/docs/mechanics/development/claude-code-source-deep-research/)
