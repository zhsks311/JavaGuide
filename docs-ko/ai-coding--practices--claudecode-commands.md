---
title: "Claude Code 핵심 명령어 상세 해설: code-review, loop, goal, batch, run, verify"
description: /simplify, /code-review, /review, /loop, /goal, /batch, /run, /verify, /debug 등 실용적인 Claude Code 핵심 명령어의 사용법과 실전 팁을 깊이 있게 분석합니다.
category: AI 코딩 팁
head:
  - - meta
    - name: keywords
      content: Claude Code,명령어,slash commands,/simplify,/code-review,/review,/loop,/goal,/batch,/run,/verify,/debug,AI 코딩,AI 지원 개발
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/claudecode-commands.md

안녕하세요, 샤오 G입니다. Claude Code에는 사실 쓸 만한 명령어가 꽤 많습니다. 코드를 리뷰하고, 중복 구현을 정리하고, PR 상태를 주기적으로 확인하는 것까지 할 수 있습니다.

많은 분이 Claude Code를 쓸 때 바로 대화하는 데 익숙합니다. 제가 써 본 바로는 이런 명령어를 억지로 외울 필요는 없고, 대략 이런 것이 있다는 정도만 알면 충분합니다. 정말 필요할 때 `/`를 입력하고 목록에서 고르면 됩니다.

MiniMax, GLM 같은 서드파티 모델을 쓰신다면 글 끝의 부록에 연동 절차와 검증 체크리스트가 있습니다.

> **버전 안내**: 이 글은 Claude Code v2.1.218(2026-07-25)의 공식 문서와 클라이언트 동작을 기준으로 정리했습니다. 명령어는 업데이트가 빠르므로 최종 기준은 `/help`, `/` 명령어 목록, 공식 Commands 페이지입니다.

## 핵심 명령어 요약표

| 명령어                  | 역할/용도                                              | 대표적인 사용 시점                                   |
| ----------------------- | ------------------------------------------------------ | ---------------------------------------------------- |
| `/code-review`          | 현재 diff나 지정한 PR을 리뷰해 논리 오류와 경계 문제를 찾음 | 커밋 전에 로컬 변경 사항 점검                        |
| `/review`               | GitHub PR을 읽기 전용으로 한 차례 리뷰                 | PR을 만들었고 머지 전에 빠르게 훑어보고 싶을 때      |
| `/simplify`             | 중복 구현, 지나치게 깊은 분기, 비효율적인 코드를 정리  | 리팩터링이 테스트를 통과했는데 여러 클래스에 비슷한 메서드가 남아 있을 때 |
| `/loop`                 | 현재 세션에서 일정 간격으로 작업을 반복 실행           | 30분마다 PR 상태 확인                                |
| `/goal`                 | 인수 조건을 만족할 때까지 계속 실행                    | 지금부터 실패한 테스트를 모두 통과할 때까지 수정     |
| `/debug`                | 로그를 바탕으로 Claude Code 자체의 문제를 조사         | MCP가 연결되지 않거나 Hook이 트리거되지 않을 때      |
| `/run`                  | 애플리케이션을 실행해 실제 동작을 관찰                 | 로그인 로직을 고친 뒤 로그인 흐름을 직접 따라가 보고 싶을 때 |
| `/verify`               | 빌드와 실행 검사를 수행                                | 커밋 전에 컴파일과 실행이 되는지 확인                |
| `/batch`                | 비교적 독립적인 변경을 쪼개 여러 Worker가 병렬로 처리  | 한 요구사항이 각각 따로 전달 가능한 여러 모듈에 걸쳐 있을 때 |
| `/permissions`, `/diff` | 권한 규칙 확인, 실제 변경 사항 대조                    | 자동화 작업 시작 전 권한 확인, 끝난 뒤 어느 줄이 바뀌었는지 확인 |
| `/context`, `/compact`  | 컨텍스트 사용량 확인, 필요에 따라 세션 압축            | 긴 세션에서 제약을 놓치기 시작했지만 계속 이어서 하고 싶을 때 |

## `/` 메뉴에는 내장 명령어만 있는 것이 아니다

Claude Code에서 `/`를 입력하면 현재 환경에서 바로 호출할 수 있는 모든 진입점이 보입니다. Claude Code에 기본 탑재된 내장 명령어 외에도 Bundled Skills, 사용자가 직접 작성한 Skills, 그리고 플러그인과 MCP Server가 제공하는 명령어가 여기에 나열됩니다. 구체적으로 어떤 항목이 보이는지는 버전, 플랫폼, 요금제, 현재 환경에 따라서도 달라집니다.

[공식 Commands 문서](https://code.claude.com/docs/en/commands)를 볼 때는 다음 세 가지 표현에 주목하세요.

- **내장 명령어**의 동작은 대부분 CLI 안에 직접 구현되어 있습니다. 예를 들어 `/clear`, `/compact`, `/model`, `/diff`, `/context`, `/permissions`가 있습니다.
- **Bundled Skills**는 Prompt로 구동됩니다. Claude가 지침을 로드한 뒤 도구를 호출하거나 서브 에이전트를 디스패치합니다. `/simplify`, `/batch`, `/debug`, `/loop`, `/run`, `/verify`, `/code-review`, `/claude-api`가 모두 여기에 속하며, 명령어 표에는 보통 `Skill`로 표시됩니다. 자세한 설명은 [Bundled Skills](https://code.claude.com/docs/en/slash-commands#bundled-skills)를 참고하세요.
- **Workflow**는 일부 항목에만 쓰이는 표시로, 여러 서브 에이전트를 병렬로 디스패치해 백그라운드에서 실행한다는 뜻입니다.

`/review`는 내장 명령어로, GitHub Pull Request를 빠르고 읽기 전용으로 한 차례 리뷰합니다. 인자 없이 실행하면 선택 가능한 Open PR 목록을 먼저 보여 줍니다. 현재 diff의 정확성 문제와 정리 기회를 점검하려면 `/code-review`를 쓰고, 강도를 조절할 수 있는 멀티 Agent PR 리뷰를 하려면 `/code-review <level> <PR 번호>`를 실행하면 됩니다. 클라우드에서 깊이 있는 리뷰가 필요하면 `/code-review ultra`를 사용하며, `/ultrareview`는 현재 그 별칭입니다.

## `/simplify`: 코드 단순화와 리팩터링

변경 사항이 이미 정상적으로 동작하지만, 중복된 helper, 지나치게 돌아가는 분기, 엉뚱한 계층에 놓인 비즈니스 로직이 남아 있을 수 있습니다. 그럴 때 `/simplify`를 실행합니다. 현재 변경 사항을 점검하고 정리성 수정을 적용해 봅니다.

Claude Code v2.1.154부터 공식 문서는 `/simplify`를 **cleanup-only review**로 규정했습니다. 재사용, 단순화, 효율, 추상화 수준은 이 명령어가 맡고, 논리 버그는 `/code-review`에 맡깁니다.

### 변경 사항을 어떻게 처리하나

인자 없이 실행하면 `/simplify`는 보통 `git diff`에서 증분 변경을 읽습니다. 작업 영역에 커밋하지 않은 수정이 없으면 가장 최근 commit을 대신 점검합니다. `MarketDataService`처럼 클래스 이름을 지정해 `/simplify MarketDataService`로 실행하면 파일 전체에 주의를 기울이게 할 수도 있습니다. 구체적인 대상 범위는 현재 버전의 클라이언트 동작을 기준으로 합니다.

변경 사항을 받으면 네 개의 Agent가 같은 diff를 병렬로 읽습니다.

```mermaid
flowchart TB
    Diff["git diff<br/>전체 차이"] --> A1["Agent 1: Code Reuse<br/>바퀴를 다시 발명하지 않았는지 확인"]
    Diff --> A2["Agent 2: Simplification<br/>복잡도를 줄일 수 있는지 확인"]
    Diff --> A3["Agent 3: Efficiency<br/>실행 시 느려지지 않는지 확인"]
    Diff --> A4["Agent 4: Abstraction Level<br/>변경이 올바른 위치에 있는지 확인"]
    A1 --> Fix["Phase 3: 발견 사항 취합<br/>정리성 수정 적용"]
    A2 --> Fix
    A3 --> Fix
    A4 --> Fix
```

Code Reuse Agent는 먼저 프로젝트에서 이미 있는 구현을 찾습니다. 예를 들어 새로 작성한 `requireNonBlank()`가 `InputValidator.requireNonBlank()`와 중복되면 후자를 재사용하라고 제안합니다. Simplification Agent는 비슷한 메서드, 불필요한 임시 상태, 지나치게 깊은 분기를 처리하고, Efficiency Agent는 반복문 안에서 객체를 반복 생성하는 것, 불필요한 동시성 컨테이너, 중복 계산을 눈여겨봅니다.

Abstraction Level Agent는 코드가 놓인 위치에 주목합니다. 비즈니스 규칙이 Controller에 들어가 있거나, 공통 검증이 여러 Service에 흩어져 있거나, 하위 유틸리티가 비즈니스 객체에 거꾸로 의존하는 경우가 모두 여기에 해당합니다. 네 가지 결과가 돌아오면 Claude Code는 오탐을 걸러 내고 안전하다고 판단한 정리 작업을 적용합니다.

> **위험 안내**: `/simplify`는 코드를 수정하지만 비즈니스 정확성을 보장하지는 않습니다. 트랜잭션, 보안, 동시성, 자금 관련 흐름은 먼저 `/code-review`나 `/security-review`를 돌리고, 그 뒤에도 diff를 확인하고 테스트를 실행해야 합니다.

### 집중할 방향 지정하기

인자에 집중할 방향을 바로 쓸 수 있습니다.

```bash
/simplify duplicate helpers
/simplify SQL performance
/simplify unnecessary abstraction
/simplify MarketDataService
```

문제가 대략 어느 파일이나 어떤 종류의 코드 스멜에 있는지 이미 안다면, 인자 없이 실행하는 것보다 인자를 주는 쪽이 목표에 맞는 결과를 얻기 쉽습니다.

### 사례: Spring 트랜잭션이 적용되지 않는 문제

이 사례는 초기 `/simplify` 동작에서 나온 것으로, 당시에는 correctness 버그를 더 적극적으로 찾았습니다. 현재 공식 규정에 따르면 이런 문제는 `/code-review`나 `/security-review`에 맡기고, `/simplify`는 정리와 리팩터링에 쓰는 것이 맞습니다.

한번은 사용자 인증 모듈을 작성하고 자체 테스트를 통과해 커밋하려던 참이었습니다. 습관적으로 먼저 리뷰 명령어를 돌렸더니 잠재적인 문제 6개를 바로 찾아 주었고, 확인해 보니 모두 실제로 존재하는 문제였습니다.

![/simplify 명령어를 바로 실행](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/simplify-command-run.png)

![스캔으로 발견된 문제](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/simplify-issues-found.png)

그중 하나는 **Spring 트랜잭션 미적용** 문제였고, 여러 리뷰 관점이 같은 코드를 가리켰습니다.

`WatchlistService`의 바깥 메서드는 먼저 Redis 분산 락을 획득하고 double-check를 한 뒤, `protected` 메서드를 호출해 데이터베이스에 씁니다.

```java
public void initializeDefaultWatchlist(Long userId) {
    // Redis 분산 락 + double-check (멱등성)
    // ...
    doInitializeDefaultWatchlist(userId);  // 같은 클래스 내부 호출
    // ...
}

@Transactional(rollbackFor = Exception.class)
protected void doInitializeDefaultWatchlist(Long userId) {
    groupService.save(defaultGroup);        // 그룹 INSERT
    stockService.saveBatch(initialStocks);  // 주식 5개 INSERT
}
```

이 메서드에 `@Transactional`을 붙여도 트랜잭션 문제는 해결되지 않았습니다. Spring은 기본적으로 프록시 기반 AOP를 사용하므로, 같은 클래스 내부에서 `doInitializeDefaultWatchlist()`를 직접 호출하면 프록시를 우회해 트랜잭션 인터셉터가 이 호출을 받지 못합니다.

`saveBatch` 도중 예외가 발생하면 `save`가 이미 기록한 그룹 레코드는 롤백되지 않아, 데이터베이스에 주식이 하나도 없는 그룹이 남게 됩니다.

> **전제 조건**: Spring 기본 프록시 기반 AOP에서는 같은 클래스 내부의 직접 호출이 프록시를 우회하므로 `@Transactional`이 적용되지 않습니다. AspectJ weaving을 쓰거나 프록시 객체를 통해 호출하면 결론이 달라집니다.

- **Quality / correctness 관점**은 자기 호출로 인해 `@Transactional`이 무효화된다는 점을 표시하고 심각도를 높음으로 평가했습니다.
- **Efficiency Agent**는 락 TTL이 부족할 가능성을 배제하고 문제를 트랜잭션 미적용으로 좁혔습니다.
- **Code Reuse Agent**는 직접 구현한 분산 락을 대체할 재사용 가능한 구현이 없어 구현이 합리적임을 확인했습니다.

당시 제시된 수정안은 선언적 트랜잭션을 **프로그래밍 방식 트랜잭션**으로 바꿔 `TransactionTemplate`으로 트랜잭션 경계를 직접 제어하는 것이었습니다. 다른 수정 방법으로는 트랜잭션 메서드를 다른 Spring Bean으로 옮기기, 프록시 객체를 통해 호출하기, 트랜잭션 경계를 바깥의 public 메서드로 조정하기가 있습니다.

```java
@RequiredArgsConstructor
public class WatchlistService {

    private final TransactionTemplate transactionTemplate;

    private void doInitializeDefaultWatchlist(Long userId) {
        transactionTemplate.executeWithoutResult(status -> {
            groupService.save(defaultGroup);
            stockService.saveBatch(initialStocks);
        });
    }
}
```

![최적화 시작](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/simplify-optimization-start.png)

![모든 수정 완료](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/simplify-all-fixes-done.png)

이번 스캔에서는 코드 재사용, 보안, 효율을 아우르는 다른 문제 5개도 발견되었습니다.

| 발견 사항                                                                                                           | Agent                | 수정 방법                                                          |
| ------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------ |
| 두 Controller가 각자 `requireNonBlank()`를 정의했으며 기존 `InputValidator`와 중복됨                                | Reuse                | private 메서드를 삭제하고 `InputValidator.requireNonBlank()`를 사용 |
| 예외 핸들러의 regex가 `replaceAll`을 호출할 때마다 다시 컴파일되고, 문자 클래스에 `+/=`가 없어 base64 token이 마스킹에서 누락됨 | Quality + Efficiency | `static final Pattern`으로 추출하고 base64를 포함하도록 문자 클래스를 확장 |
| `ConcurrentHashMap` + `@Scheduled`로 30초짜리 만료 Ticket을 수동으로 정리함                                         | Efficiency           | 프로젝트에 이미 있는 Caffeine 캐시(자체 TTL 만료 지원)로 교체       |
| `@Bean` 메서드 안의 지역 `Map`에 `ConcurrentHashMap`을 사용함                                                       | Efficiency           | `HashMap`으로 변경(단일 스레드에서 채우므로 동시성 안전성이 불필요) |
| 주석 오탈자: Fallback을 뜻하는 단어의 한 글자가 잘못 표기됨                                                         | Quality              | 수정                                                               |

최종 결과: 파일 5개 수정, 코드 순감 38줄, 문제 6개 수정, 컴파일은 한 번에 통과했습니다.

### 사례: 특정 모듈 리뷰

`/simplify`는 특정 클래스나 모듈을 지정해서 리뷰하게 할 수도 있습니다.

![특정 클래스를 바로 리뷰](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/simplify-class-review.png)

```bash
/simplify MarketDataService
```

예전에 프로젝트의 시세 데이터 서비스 `MarketDataService`(약 570줄)에 전용 리뷰를 한 번 돌려 본 적이 있습니다. 이 클래스는 여러 데이터 소스를 집계하며 Caffeine 로컬 캐시 + Redis 분산 캐시 + Circuit Breaker 서비스 저하(Fallback)를 제공합니다. 당시 리뷰에서 8개 문제를 찾았고, 그중 두 개는 심각도가 높은 correctness 버그였습니다. 현재의 명령어 규정에 따르면 이런 문제는 `/code-review`에 우선 맡겨야 합니다.

**버그: `year` 주기가 조용히 `month`로 격하됨.** `normalizePeriod` 메서드에는 switch가 하나 있습니다.

```java
case "year", "yearly", "y" -> "month";  // 버그! "year"여야 함
```

다른 주기는 모두 올바르게 매핑되는데(`day → "day"`, `week → "week"`, `month → "month"`) `year`만 `month`로 매핑되었습니다. 호출자가 연간 K선을 요청해도 실제로는 월간 K선을 받으며, 어떤 오류나 안내도 나오지 않습니다.

### `/simplify`를 쓰기 좋은 때

PR을 올리기 전이나 여러 파일에 걸친 리팩터링을 막 끝냈을 때, 먼저 `/code-review`로 논리를 점검한 뒤 `/simplify`로 중복 구현과 국소적인 복잡도를 정리하게 할 수 있습니다. 프로젝트의 기존 코드를 참고해 제안하는데, 예를 들어 기존 helper를 쓰도록 바꾸거나 Controller에 잘못 놓인 비즈니스 로직을 Service로 되돌립니다.

프로젝트 전체 감사를 대신하기에는 적합하지 않습니다. 인자 없이 실행하면 주로 현재 증분을 점검하며, 코드 스타일은 formatter에, 정확성과 보안 문제는 `/code-review`, `/security-review`, SAST 도구에 맡기세요.

## `/code-review`와 `/review`: 코드 리뷰

로컬 작업 영역에 아직 커밋하지 않은 diff가 있다면 먼저 `/code-review`로 정확성, 경계 조건, 잠재적 버그를 점검합니다. 이미 Pull Request로 올렸다면 `/review`로 PR을 선택하거나 지정합니다. 로그인, 결제, 권한, 업로드 같은 민감한 모듈이라면 `/security-review`도 필요합니다.

`/simplify`가 해결하는 것은 다른 종류의 문제입니다. 코드 논리는 이미 동작한다고 확인되었고, 중복, 비효율적인 구현, 추상화 수준을 계속 정리하고 싶을 때 씁니다. 흔한 순서는 먼저 `/code-review`, 그다음 `/simplify`입니다.

### `/code-review`는 보고서를 어떻게 만드나

`/code-review`는 먼저 `git diff`나 지정한 PR의 변경 사항을 읽고, 병렬로 분석한 뒤 신뢰도에 따라 결과를 걸러 냅니다. 보고서는 Critical, High, Medium, Low로 등급이 나뉘며 각 문제는 구체적인 줄 번호를 가리키고 원인과 수정 제안이 붙습니다. 기본적으로는 보고만 하고, `--fix`를 전달해야 그중 일부 문제를 수정하려 시도합니다.

### 사용법

```bash
/code-review high    # 심각도가 높은 문제만 보기
/code-review --fix   # 리뷰하고 일부 문제를 자동 수정
/code-review ultra   # 클라우드 심층 리뷰
```

특정 PR을 리뷰하려면 `/review`를 씁니다.

```bash
/review              # 현재 저장소의 Open PR을 나열해 선택하게 함
/review 123          # 지정한 PR 리뷰
```

파일 단위 리뷰는 자연어로 쓰는 것이 좋습니다. 예를 들어 "review src/auth/login.service.ts"처럼 씁니다.

보고서가 나온 뒤에는 "Critical 문제를 모두 수정해 줘"라고 이어서 입력해 Claude가 리뷰 결과에 따라 수정하게 할 수 있습니다.

### `/code-review`, `/review`, `/security-review` 중 무엇을 고를까

- 현재 diff나 로컬 변경 사항: `/code-review`
- 이미 만들어진 Pull Request: `/review 123`
- 로그인, 결제, 권한, 업로드, Webhook 같은 민감한 모듈: `/security-review`
- 핵심 PR을 머지하기 전에 더 무거운 클라우드 리뷰가 필요할 때: `/code-review ultra`

### `/code-review ultra`: 클라우드 심층 리뷰

`/code-review ultra`는 리뷰를 클라우드 샌드박스에서 수행하며, 여러 Agent가 같은 PR을 분석합니다. 핵심 PR을 머지하기 전에 한 번 더 점검할 때 적합합니다. 기존 명령어 `/ultrareview`는 여전히 별칭으로 남아 있지만, 현재 공식 문서는 `/code-review ultra`를 더 권장합니다.

```bash
/code-review ultra        # 현재 diff / PR 맥락을 심층 리뷰
/code-review ultra 123    # 지정한 대상을 심층 리뷰 (구체적인 지원 여부는 /help 기준)
```

클라우드 실행은 로컬 환경에 의존하지 않지만, 그 대가로 대기 시간과 Token 소모가 모두 늘어납니다. 공식 문서는 현재도 이를 research preview로 표시하고 있으며, 기능과 가격은 공식 문서와 로컬 `/help`를 기준으로 합니다.

### `/code-review`와 `/simplify`의 순서

정확성을 아직 확신할 수 없는 변경이라면 먼저 `/code-review`를 돌립니다. 논리 오류, 경계 조건, 보안 문제를 처리한 뒤 `/simplify`로 불필요한 코드를 삭제하세요. 막 프로토타입을 끝냈고 이미 테스트로 동작이 바뀌지 않았음이 증명되었다면 `/simplify`로 바로 한 차례 정리하게 해도 됩니다.

### 사례: 인증 모듈에서 자체 테스트가 놓친 문제

사용자 인증 모듈을 커밋하기 전에 `/code-review`를 돌렸습니다. 모듈은 이미 자체 테스트를 통과했는데도 리뷰 보고서에는 비밀번호 재설정, Token 설정, 로그에 대한 세 가지 지적이 있었습니다.

**Critical: 비밀번호 재설정 API에 속도 제한이 없음.** 공격자가 재설정 API를 무제한 호출해 사용자 이메일함을 폭격할 수 있습니다. 제가 직접 테스트할 때는 전혀 떠올리지 못한 부분입니다. 테스트 환경에는 사용자가 저 하나뿐이니 속도 제한이 필요하다는 생각이 들 수가 없었습니다.

**High: Token 만료 시간을 설정에서 읽지만 기본값이 없음.** 설정 항목이 지정되지 않으면 만료 시간이 0이 되어 Token이 생성되자마자 만료됩니다. `/code-review`는 `Math.max(config.tokenExpiry, 3600)`을 추가해 하한을 두라고 제안했습니다.

**Medium: 로그에 userId가 평문으로 출력됨.** 민감 정보는 아니지만 컴플라이언스 요구가 엄격한 환경에서는 마스킹하는 편이 낫습니다.

세 문제 중 둘은 보안과 관련이 있습니다. 당시 제 자체 테스트만으로는 비밀번호 재설정 빈도와 빈 설정이라는 두 경우를 모두 다루지 못했습니다.

### 정적 검사를 대체하려 하지 말 것

`/code-review`는 기본적으로 제안만 하며, `--fix`를 명시적으로 전달해야 코드를 수정합니다. 또한 `CLAUDE.md`를 읽으므로, 프로젝트의 코딩 규범, 기술 선택, 보안 요구사항을 구체적으로 적어 둘수록 리뷰할 때 활용할 수 있는 프로젝트 제약이 많아집니다.

SonarQube 같은 도구는 규칙에 따라 안정적으로 스캔하고, `/code-review`는 컨텍스트를 바탕으로 Spring 프록시, 트랜잭션 경계, 권한 흐름을 분석합니다. 둘이 다루는 문제가 달라서 서로를 대체할 수 없습니다.

## `/loop`와 `/goal`: 주기적 반복과 완료 조건

Boris Cherny는 `/loop`의 사용법을 여러 차례 공유했습니다.

![Claude Code가 loop 명령어 사용을 권장](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claudecode-father-loop.png)

30분마다 PR을 확인하는 것처럼 트리거 시간이 중요하다면 `/loop`를 씁니다. 지금부터 실패한 테스트를 고쳐서 전부 통과할 때까지 이어 가는 것처럼 인수 조건이 중요하다면 `/goal`을 씁니다.

`/loop`는 현재 세션에 반복 작업을 만들고, `/goal`은 즉시 작업을 시작해 완료 조건을 중심으로 계획, 실행, 검증을 연속해서 수행합니다. 마이그레이션 작업을 `/loop`에 잘못 맡기면 주기적으로 실행되지만 명확한 종료 지점이 없는 작업이 되기 쉽습니다.

### 세 가지 스케줄링 방식 중 무엇을 고를까

현재 사용할 수 있는 스케줄링 진입점은 Cloud 작업, Desktop 작업, `/loop`입니다.

|                       | **Cloud 작업**           | **Desktop 작업**         | **/loop**                                                                                                                       |
| --------------------- | ------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 실행 위치             | Anthropic 클라우드       | 내 머신                  | 내 머신                                                                                                                         |
| 전원이 켜져 있어야 하나 | 아니요                   | 예                       | 예                                                                                                                              |
| 살아 있는 세션이 필요한가 | 아니요                 | 아니요                   | **예. 전면에 유지하거나 supervisor에 백그라운드로 맡길 수 있음**                                                                |
| 재시작 후에도 남나    | 남음                     | 남음                     | 세션 단위. 닫혀 있는 동안에는 실행되지 않으며, `--resume` / `--continue`로 같은 세션을 복구하면 7일 안에 만료되지 않은 recurring task는 복구 가능 |
| 로컬 파일에 접근 가능한가 | 불가(다시 clone)       | 가능                     | 가능                                                                                                                            |
| MCP 서버              | 작업마다 별도로 설정     | 설정 파일과 커넥터       | 현재 세션을 상속                                                                                                                |
| 최소 간격             | 1시간                    | 1분                      | 1분                                                                                                                             |

머신을 계속 켜 둘 수 없다면 Cloud 작업을 고르세요. 로컬 파일과 MCP 설정이 반드시 관여해야 한다면 Desktop 작업이 더 적합합니다. `/loop`는 현재 세션에서의 임시 폴링용이며, 장기적으로 안정적인 실행이 필요한 작업에는 맞지 않습니다.

### `/loop`: 일정 간격으로 반복 실행

Prompt에 실행할 내용과 간격을 분명히 씁니다.

```bash
/loop 30m "현재 diff를 리뷰하고 정확성 문제를 나열해 줘"       # 30분마다 리뷰 Prompt 실행
/loop 1h "단위 테스트를 한 번 돌려서 실패한 것이 있는지 봐 줘"  # 1시간마다 테스트 점검
/loop 5m "GitHub에 열려 있는 PR 상태를 확인해 줘"    # 5분마다 PR 동향 확인
```

`/loop 30m /code-review`처럼 쓰지 마세요. `/code-review`는 모델이 호출하는 것이 금지되어 있어서, recurring task 안으로 들어가면 일반 텍스트로만 취급됩니다. 주기적인 리뷰가 필요하면 점검할 내용을 직접 설명하거나, 해당 환경에서 호출이 허용된 도구를 대신 쓰세요.

간격은 `/loop 30m 빌드 상태 확인`처럼 앞에 둘 수도 있고, `/loop 빌드 상태 확인 every 2 hours`처럼 Prompt 뒤에 쓸 수도 있습니다. 간격을 생략하면 Claude가 다음 실행 시간을 동적으로 고르며, 보통 1분에서 1시간 사이입니다. Bedrock, Vertex AI, Microsoft Foundry 환경에서는 10분으로 고정됩니다.

### `/goal`: 인수 조건이 충족될 때까지 계속 작업

"지금부터 테스트가 통과할 때까지 계속 고쳐 줘"가 필요할 때 `/goal`을 씁니다. 완료 조건을 중심으로 계속 계획, 실행, 검증을 수행합니다. 그래도 종료 조건, 권한 경계, 어떤 경우에 멈추고 사람에게 확인을 받아야 하는지는 분명히 적어야 합니다.

```bash
/goal "auth 모듈의 실패하는 단위 테스트를 모두 통과할 때까지 수정해 줘. 프로덕션 설정이 관련되면 멈추고 물어봐"
/goal "src/legacy 아래의 컴포넌트를 Tailwind CSS로 마이그레이션하고, 기존 시각 회귀 테스트 통과를 완료 조건으로 해 줘"
/goal "ESM 마이그레이션을 완료하되, 빌드와 테스트가 모두 통과하는 것을 완료 조건으로 해 줘"
```

실행 가능한 인수 기준이 `/goal`이 언제 끝나는지를 결정합니다. 결제, 배포, 데이터 삭제, 프로덕션 설정 변경 같은 고위험 동작은 기본 권한에 섞여 들어가면 안 되므로 Prompt에 "멈추고 물어볼 것"이라고 명시해야 합니다.

### 실제 작업에 적용하기

PR 상태, 테스트 결과, 문서 동기화는 모두 시간 기준으로 점검하기에 알맞습니다. 주기 작업은 먼저 읽기 전용으로 유지하고, 문제를 발견하면 보고하게 하는 것이 좋습니다.

```bash
/loop 5m "gh 명령어로 열려 있는 PR의 상태를 확인하고, 충돌이 있는 것과 안전하게 머지할 수 있는 것을 표시해 줘"
/loop 2h "테스트 스위트를 실행하고 새로 늘어난 실패와 관련 커밋을 보고해 줘. 코드는 수정하지 마"
/loop 2h "최근 코드 변경을 확인하고 그에 맞는 공개 문서를 업데이트해 줘"
```

테스트 실패를 발견한 뒤 Claude가 즉시 고치길 원한다면 `/goal`을 따로 시작하세요. 대규모 기술 마이그레이션도 같은 방식으로 처리하며, 빌드와 테스트 결과를 종료 조건으로 적어 둡니다.

```bash
/goal "프로젝트의 모든 CommonJS require/module.exports를 ESM import/export로 바꾸고, 빌드와 테스트가 모두 통과하는 것을 완료 조건으로 해 줘"
```

프로젝트에 고정된 점검이 여러 개 있다면 `/loop` 명령어를 사용자 정의 명령어 파일에 넣어 두고, 프로젝트를 시작할 때 한꺼번에 생성할 수 있습니다.

### 작업은 어떻게 관리하나

작업을 만든 뒤에는 자연어로 바로 조회하고 중지할 수 있습니다.

```bash
지금 어떤 예약 작업이 있어?
배포를 확인하는 그 작업은 멈춰 줘
```

내부적으로는 세 가지 도구에 대응합니다.

| 도구         | 하는 일                                                           |
| ------------ | ----------------------------------------------------------------- |
| `CronCreate` | 작업 생성. cron 표현식, 실행할 prompt, 반복 여부를 받음           |
| `CronList`   | 실행 중인 모든 작업을 나열하고 ID, 스케줄 시간, prompt를 표시     |
| `CronDelete` | ID로 작업 삭제                                                    |

### 실행 제한

- **대기열과 지터**. 스케줄러는 매초 만료된 작업을 확인하며, Claude가 현재 대화로 바쁘면 작업이 대기열에 들어갑니다. 반복 작업에는 스케줄링 지터(jitter)도 있어 최대 30분까지 늦어질 수 있습니다. 간격이 1시간보다 짧으면 지연 상한은 간격의 절반입니다. 분 단위로 정확해야 하는 작업은 `/loop`에 맡기지 마세요.
- **7일 유효 기간과 세션 의존성**. 반복 작업은 생성 7일 후 자동으로 만료되며, 삭제 전에 마지막으로 한 번 실행됩니다. 세션이 supervisor에 맡겨져 있으면 터미널을 닫아도 계속 실행됩니다. 그렇지 않으면 세션이 닫혀 있는 동안의 작업은 건너뛰며 나중에 보충 실행되지도 않습니다. `--resume`이나 `--continue`로 같은 세션을 복구하면 아직 만료되지 않은 작업을 되찾을 수 있습니다.
- **Token 소모와 안전 경계**. 빈도가 높은 `/loop`와 오래 실행되는 `/goal`은 모두 Token을 계속 소모합니다. 핵심 경로를 바꾸기 전에는 롤백할 수 있는 버전을 먼저 커밋해 두세요. 주기 점검은 기본적으로 보고만 하며, `/goal`에 주는 지시에는 인수 기준, 승인이 필요한 동작, 진행할 수 없을 때 어떻게 빠져나올지를 분명히 써야 합니다.

장기적으로 안정적인 스케줄링이 필요하면 Cloud나 Desktop Scheduled Tasks를 사용하세요. `/loop`는 세션 안에서의 임시 점검에 적합하며 CI/CD를 대체할 수 없습니다.

## `/debug`: Claude Code 런타임 문제 조사

MCP Server가 연결되지 않거나, Hook이 트리거되지 않거나, 도구 호출이 거부되는 문제는 보통 Claude Code의 설정이나 현재 세션에서 생깁니다. 먼저 해당 명령어로 실제 상태를 확인하세요. `/mcp`는 연결과 인증을, `/hooks`는 로드된 Hook을, `/permissions`는 적용 중인 권한 규칙과 그 출처를 보여 줍니다. 상태 정보만으로 문제를 설명할 수 없을 때 `/debug`를 실행합니다.

`/debug`는 Bundled Skill입니다. 현재 세션의 디버그 로그를 활성화하고, 로그와 관련 설정 경로를 읽은 뒤 사용자가 제공한 설명에 따라 원인을 분석합니다.

```bash
/debug MCP Server가 연결됨으로 표시되는데 사용 가능한 도구가 없어
/debug 이 도구 호출이 왜 권한 규칙에 의해 거부됐어
/debug Hook이 왜 트리거되지 않았어
```

디버그 로그는 기본적으로 미리 켜져 있지 않습니다. Claude Code를 시작할 때 `--debug`를 전달하지 않았다면 `/debug`를 실행한 뒤 문제를 다시 재현해야 새 로그에서 원인을 찾을 수 있으며, 실행 전에 이미 발생한 오류는 소급해서 기록되지 않습니다. MCP 초기화처럼 시작 단계에서 발생하는 문제는 종료한 뒤 `claude --debug "mcp"`로 다시 시작하면 더 완전한 로그를 얻을 수 있습니다.

`/debug`가 해결하는 것은 Claude Code 자체의 실행과 설정 문제입니다. 비즈니스 코드의 버그는 여전히 프로젝트의 디버거, 애플리케이션 로그, 테스트로 조사해야 합니다.

## `/run`과 `/verify`: 변경 사항을 실제로 실행해 보기

Claude Code v2.1.145+는 `/run`과 `/verify`라는 두 Bundled Skills를 제공합니다. 전자는 애플리케이션을 시작하고 결과를 관찰하며, 후자는 빌드와 실행 검사에 중점을 둡니다.

### `/run`: 애플리케이션을 시작하고 관찰

```bash
/run
```

`/run`은 프로젝트의 시작 방식을 파악해 애플리케이션을 띄우려 시도합니다. 로그인 로직을 고친 뒤 서비스를 시작하게 하고 로그인 흐름이 기대대로 동작하는지 확인하게 할 수 있습니다.

### `/verify`: 빌드하거나 실행해서 변경 사항 검증

```bash
/verify
```

`/verify`는 인터랙티브 흐름을 끝까지 따라가 볼 것을 요구하지 않으며, 주로 빌드와 실행 검사를 수행합니다. 컴파일 오류와 뻔한 런타임 문제를 먼저 걸러 내기에 적합합니다.

### `/run-skill-generator`: 프로젝트의 시작 방식 기록

```bash
/run-skill-generator
```

Claude는 보통 README, `package.json`, `Makefile` 같은 파일에서 시작 방식을 추론합니다. 멀티 모듈 프로젝트, 특수한 환경 변수, 사용자 정의 시작 스크립트가 있으면 잘못 판단하기 쉽습니다. 먼저 `/run-skill-generator`를 한 번 실행해 올바른 절차를 확인하고 기록해 두면, 이후 `/run`과 `/verify`가 이 설정을 재사용합니다.

## `/batch`: 여러 작업의 병렬 오케스트레이션

`/batch`는 서로 비교적 독립적인 변경 여러 건을 한 번에 전달할 때 적합합니다. 다음 요구사항은 페이지, 컴포넌트, 프롬프트 관리, 히스토리를 동시에 다룹니다.

```bash
/batch 1. 관심 종목 화면을 제거하고 분석 화면에서 바로 관리하도록 한다. 각 종목 행의 가장 오른쪽에 옵션을 표시하고 삭제와 그룹 지정을 지원한다.
       2. 관심 종목을 컴포넌트로 추출하고, K선 표시와 토론방도 각각 컴포넌트로 추출한다.
       3. 프롬프트 관리를 개선한다. 예를 들어 삭제와 이름 변경을 지원한다.
       4. 히스토리는 현재 10건을 지원하는데, 이 부분의 설계를 개선한다.
```

Claude는 먼저 요구사항을 여러 Unit(작업 단위)으로 나누며, 보통 5~30개입니다. 사용자가 계획을 확인하면 백그라운드 Worker를 시작합니다. 각 Worker는 독립된 Git Worktree를 사용해 해당 모듈을 각자 수정하므로 여러 Agent가 같은 작업 영역에 직접 쓰는 일을 피합니다.

![Claude Code가 /batch 명령어를 실행](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claudecode-batch-run.png)

Worker가 끝나면 메인 프로세스가 변경 사항을 하나씩 점검하며, 각 Unit은 보통 독립된 PR 하나에 대응합니다.

> **위험 안내**: `/batch`는 경계가 분명하고 모듈이 비교적 독립적인 큰 작업에 적합하며, 강하게 결합된 핵심 흐름을 한 번에 크게 고치는 데는 맞지 않습니다. 공유 파일(`package.json`, 라우팅 테이블, 공용 타입, 데이터베이스 마이그레이션 스크립트 등)은 충돌하기 쉽습니다. 사용 전에 작업 영역을 깨끗하게 commit해 두기를 권합니다.

![Claude Code가 변경 사항을 병합](https://oss.javaguide.cn/github/javaguide/ai/coding/claudecode/claudecode-batch-create-pr.png)

## 실행 전후의 보조 명령어

`/context`, `/permissions`, `/diff`는 각각 세 가지 질문에 답합니다. 현재 컨텍스트가 얼마나 남았는지, Claude에게 어떤 동작이 허용되어 있는지, 방금 실제로 무엇을 수정했는지입니다.

### 긴 세션에서는 먼저 `/context`

긴 작업에서 제약을 빠뜨리거나 파일을 반복해서 읽기 시작하면 먼저 컨텍스트 사용량을 점검하세요.

```bash
/context
```

`/context`는 도구 출력, 과거 대화, 규칙 파일이 차지하는 공간을 나열합니다. 현재 세션을 계속 이어 갈 가치가 있다면 유지할 요구사항을 붙여 `/compact`를 실행하세요.

```bash
/compact 현재 리팩터링 목표, 완료된 변경, 남은 TODO, 핵심 제약만 남겨 줘
```

`/compact`를 인자 없이 실행하면 아직 쓰고 있는 제약까지 함께 압축되기 쉽습니다. 예시에서는 리팩터링 목표, 완료된 변경, 남은 TODO, 핵심 제약을 명시적으로 남기라고 했으므로 이후에 이어서 작업하기가 더 쉬워집니다.

### 자동화 작업 전에는 `/permissions`를 먼저 조이기

`/loop`, `/goal`, `/batch`는 Claude가 비교적 오랜 시간 계속 실행하게 만듭니다. 시작하기 전에 다음을 실행하세요.

```bash
/permissions
```

이 인터랙티브 화면은 현재 적용 중인 권한 규칙과 각 규칙이 어느 설정 파일에서 왔는지를 나열합니다. 규칙은 세 종류입니다.

- `allow`: 일치하면 묻지 않고 바로 실행합니다.
- `ask`: 일치할 때마다 확인을 요청합니다.
- `deny`: 동작을 바로 차단합니다.

규칙은 `deny → ask → allow` 순서로 매칭되며 `deny`의 우선순위가 가장 높습니다. 빌드, 테스트처럼 확실하고 위험이 낮은 동작은 필요에 따라 `allow`에 넣고, 원격 브랜치 푸시나 배포 스크립트 실행 같은 동작은 `ask`로 두는 편이 낫고, 프로덕션 데이터베이스 쓰기나 작업 범위를 벗어난 파괴적 동작은 `deny`로 설정해야 합니다.

권한은 Claude Code 클라이언트가 집행하므로 모델이 사용자의 요구를 기억하는지에 의존하지 않습니다. 따라서 "배포하지 마"와 같은 Prompt는 행동을 상기시키는 정도일 뿐이며, 반드시 금지해야 하는 동작은 `deny` 규칙이나 PreToolUse Hook으로 구현해야 합니다.

### 수정이 끝나면 먼저 `/diff`

Claude의 텍스트 요약은 덤으로 수정한 파일을 빠뜨릴 수 있습니다. 다음을 실행하세요.

```bash
/diff
```

인터랙티브 diff viewer가 작업 영역에서 실제로 바뀐 파일과 줄을 보여 줍니다. `/simplify`, `/batch`를 돌린 뒤에는 여기에 보이는 변경을 기준으로 삼아, 유지할지, 계속 수정할지, 롤백할지 결정하세요.

그 밖에 `/statusline`은 모델, 디렉터리, 컨텍스트, 비용을 상태 표시줄에 상시 표시해 주고, 긴 작업의 전후에는 `/usage`나 `/cost`로 소모량을 확인하면 됩니다.

## 작업 규모에 따른 명령어 조합

- **일반 기능 변경**. 저는 보통 `/code-review` → `/simplify` → `/verify` → `/diff` 순서로 합니다. 먼저 논리를 점검하고, 중복이나 복잡한 구현이 있으면 정리한 뒤, 빌드와 필요한 실행 검사를 돌리고, 마지막으로 직접 차이를 한 번 봅니다.
- **멀티 모듈 요구사항**. 각 모듈을 따로 전달할 수 있다면 `/permissions` → `/batch` → Worker의 변경 사항을 하나씩 리뷰하는 순서로 갑니다. 민감한 모듈은 `/security-review`를 추가하고, PR을 만든 뒤에는 `/review`로 머지 전 점검을 합니다.
- **긴 세션과 예약 작업**. 간격에 따라 점검하려면 `/loop`를, 인수 조건을 만족할 때까지 계속하려면 `/goal`을 씁니다. 세션이 길어지면 먼저 `/context`로 컨텍스트 사용량을 봅니다. 정말 압축이 필요하다면 `/compact`로 남길 목표와 제약을 분명히 써서 압축합니다.

## 비대화형 모드: 스크립트와 CI에서 Claude Code 사용하기

스크립트와 CI는 보통 Prompt를 한 번 실행하고 결과를 받으면 종료하면 되며, 대화형 세션을 유지할 필요가 없습니다.

### `claude -p`: 비대화형 모드

```bash
claude -p "summarize this diff" --output-format json
```

`-p`는 Prompt를 받아 실행한 뒤 결과를 바로 출력합니다. `--output-format json`을 붙이면 스크립트가 구조화된 응답을 바로 파싱할 수 있습니다.

### `--bare`: 자동 로딩 건너뛰기

일회성 분석이 Hooks, Skills, MCP, Auto Memory, `CLAUDE.md`에 의존하지 않는다면 `--bare`를 붙일 수 있습니다.

```bash
claude --bare -p "explain this function"
```

`--bare`는 자동 로딩 과정이 없어 시작이 더 빠르지만, 그만큼 이런 프로젝트 컨텍스트도 얻지 못하므로 복잡한 코드 수정에는 적합하지 않습니다.

### `--teleport`: 웹 세션을 로컬로 가져오기

```bash
claude --teleport
```

Claude Code on the web의 작업이 로컬 저장소나 명령줄에 접근해야 할 때, `--teleport`로 웹 세션을 로컬 터미널에 이어 붙여 계속 처리할 수 있습니다.

## 부록: Claude Code에 서드파티 모델 연동하기

일부 서비스 제공자는 Anthropic API 호환 엔드포인트를 제공하므로 Claude Code를 MiniMax, GLM 같은 서드파티 모델에 연결할 수 있습니다. 여기서 요구되는 것은 Anthropic API 호환성이며, 도구 호출, 스트리밍 응답, 긴 컨텍스트 같은 기능은 항목별로 따로 검증해야 합니다. 연동 전에 서비스 약관, 데이터 처리 위치, 키 보관 방식도 확인해야 하며, 출처가 불분명한 프록시는 사용하지 마세요.

### 1. API Key 발급받기

- MiniMax 개방 플랫폼: [https://platform.minimaxi.com/user-center/basic-information/interface-key](https://platform.minimaxi.com/user-center/basic-information/interface-key)
- GLM 개방 플랫폼: [https://www.bigmodel.cn/usercenter/proj-mgmt/apikeys](https://www.bigmodel.cn/usercenter/proj-mgmt/apikeys)

![MiniMax Key 발급](https://oss.javaguide.cn/github/javaguide/ai/coding/minimax-key.png)

![GLM Key 발급](https://oss.javaguide.cn/github/javaguide/ai/coding/glm-key.png)

### 2. 공급자 설정 도구 사용하기

**CC Switch**는 커뮤니티에서 만든 설정 관리 도구로, Claude Code의 공급자 설정, Skills, MCP, 프롬프트를 관리할 수 있습니다. 채택 여부는 서드파티 도구, 키 저장, 프록시 로그에 대한 팀의 보안 요구사항에 달려 있습니다.

프로젝트 주소: [https://github.com/farion1231/cc-switch](https://github.com/farion1231/cc-switch)

![CC Switch 메인 화면](https://oss.javaguide.cn/github/javaguide/ai/coding/cc-switch-main-interface.png)

CC Switch를 실행하고 오른쪽 위의 `+`를 클릭한 뒤, 미리 설정된 MiniMax/GLM 공급자를 선택하고 API Key와 모델을 입력해 추가합니다.

![CC Switch에서 MiniMax/GLM API Key 설정](https://oss.javaguide.cn/github/javaguide/ai/coding/cc-switch-add-provider.png)

![CC Switch에서 모델 설정](https://oss.javaguide.cn/github/javaguide/ai/coding/cc-switch-model-config.png)

### 3. 적용되었는지 확인하기

아무 디렉터리에서나 `claude` 명령어를 입력하면 Claude Code가 시작되며, **이 폴더를 신뢰함(Trust This Folder)**을 선택합니다.

![적용 여부 확인](https://oss.javaguide.cn/github/javaguide/ai/coding/claude-code-trust-folder.png)

### 4. 연동 검증 체크리스트

대화가 성공했다는 것은 기본 요청이 동작한다는 것만 증명합니다. Claude Code는 도구 호출과 다단계 실행에도 의존하므로, 테스트 저장소에서 항목별로 검증하기를 권합니다.

- [ ] 안정적으로 stream 출력이 되는가
- [ ] Bash / Read / Edit / Write를 호출할 수 있는가
- [ ] subagent를 실행할 수 있는가
- [ ] 긴 컨텍스트와 압축을 처리할 수 있는가
- [ ] MCP 도구 호출을 지원하는가
- [ ] 실제 프로젝트에서 코드를 수정하고 테스트를 돌린 뒤 테스트 결과에 따라 문제를 고칠 수 있는가

## 상황별 명령어 선택

| 상황                                                   | 추천 명령어                                                                                                                              |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 로컬 변경을 커밋하려 하거나 PR을 이미 만들었을 때      | 로컬 diff는 먼저 `/code-review`로 논리를 점검하고, 이미 있는 PR은 `/review`로 빠르게 훑어봅니다. 논리를 확인한 뒤에도 중복이나 복잡한 코드가 남아 있으면 `/simplify`로 정리합니다. |
| 테스트 결과를 주기적으로 보고 싶거나 실패한 테스트를 고치고 싶을 때 | 시간 기준으로 점검하려면 `/loop`를 씁니다. 테스트가 전부 초록색이 될 때까지, 또는 마이그레이션 인수가 통과할 때까지 계속 고치려면 `/goal`을 씁니다. |
| 코드를 고친 뒤 실행되는지 확인하고 싶을 때             | 빌드와 실행 문제를 확인하려면 `/verify`를, 애플리케이션을 띄워 실제 동작을 보려면 `/run`을 씁니다. 시작 방식이 복잡한 프로젝트는 먼저 `/run-skill-generator`로 절차를 기록합니다. |
| `/batch`, `/simplify`, `/goal`로 비교적 큰 변경을 하려 할 때 | 실행 전에 `/permissions`로 권한을 확인하고, 실행 후에는 `/diff`로 변경을 대조한 다음 테스트를 돌립니다.                                    |
| 세션이 너무 길어졌지만 목표를 유지한 채 이어 가고 싶을 때 | 먼저 `/context`로 어디가 공간을 차지하는지 보고, 압축이 필요하면 `/compact`로 남길 내용을 지정합니다.                                     |

## 참고 자료

- [Claude Code commands](https://code.claude.com/docs/en/commands)
- [Claude Code CLI reference](https://code.claude.com/docs/en/cli-usage)
- [Debug your configuration](https://code.claude.com/docs/en/debug-your-config)
- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [Configure permissions](https://code.claude.com/docs/en/permissions)
- [Extend Claude with skills](https://code.claude.com/docs/en/skills)
- [Automate with hooks](https://code.claude.com/docs/en/hooks)
