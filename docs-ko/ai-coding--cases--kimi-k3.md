---
title: "Kimi K3 실전: 풀스택 프로젝트, Java 프로젝트 개조, 3A 게임 Demo"
description: 핫이슈 추적 시스템, Java 프로젝트 개조, 3인칭 액션 게임 Demo라는 세 가지 실제 사례로 Kimi K3가 장기 Agent 코딩, 멀티모달 이해, 복잡한 엔지니어링 작업에서 보여 주는 성능을 직접 테스트합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: Kimi K3,Kimi Code,AI 코딩,Agent Coding,풀스택 개발,Java 프로젝트 개조,멀티모달,장기 작업,게임 개발
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/cases/kimi-k3.md

안녕하세요, 샤오 G입니다. Kimi K3가 지난 금요일에 정식 출시되었습니다!

요 며칠 가장 많이 받은 질문은 거의 하나입니다. K3 성능이 실제로 어떤지, 코드를 짤 때 체감은 어떤지 하는 것입니다.

국내외의 많은 분이 K3를 최상위 Coding 모델과 비교했고, 반응이 꽤 좋았습니다. 숫자도 거짓말은 하지 않습니다. 최근 며칠 K3의 구독자와 사용량이 폭증해서 연산 자원이 한계에 가까울 정도입니다.

저는 역시 실제 프로젝트에서 보여 주는 성능을 보고 싶습니다. 그게 가장 현실적이라고 생각합니다.

그래서 이번에는 아주 전형적인 사례 세 가지를 준비했습니다. 풀스택 프로젝트 하나, 기존 Java 프로젝트 개조 하나, 그리고 처음부터 게임 Demo를 만드는 것 하나입니다.

K3가 이번에 가져온 것은 **2.8T 파라미터, 1M 컨텍스트, 네이티브 멀티모달, 그리고 장기 Agent 코딩을 겨냥한 아키텍처 최적화**입니다.

보시다시피 핵심 목표는 Agent가 더 긴 작업 안에서도 계속 코드를 읽고, 스크린샷을 보고, 도구를 실행하고, 문제를 고치게 하는 것입니다.

![Kimi K3 공식 발표 정보](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-official-announcement.png)

이번 글도 늘 하던 방식으로 진행합니다. 먼저 연동 방법을 보고, 몇 가지 엔지니어링 작업에서의 실제 성능을 본 다음, 마지막으로 K3 업데이트의 핵심을 이야기합니다.

## Kimi K3 연동하기

K3는 Claude Code, Roo Code, OpenCode, OMP, OpenClaw, Hermes 등 거의 모든 주요 Coding Agent와 범용 Agent 프레임워크를 지원합니다.

여기서는 먼저 Kimi 공식 Kimi Code CLI를 예로 들어 가장 짧은 연동 경로를 소개합니다. 이미 Claude Code, Roo Code, OpenCode, CC Switch를 쓰고 있다면 기존 도구 체인을 그대로 써도 됩니다.

### Kimi Code CLI 연동

Kimi 공식 터미널 Coding Agent로, Claude Code와 비슷합니다.

설치가 끝나면 프로젝트 디렉터리에서 `kimi` 명령을 실행하고, 코드를 읽게 하거나 수정하게 하고, 명령을 실행하고, 오류를 설명하고, 커밋 메시지를 생성하게 할 수 있습니다.

macOS와 Linux의 설치 명령은 다음과 같습니다.

```bash
curl -fsSL https://code.kimi.com/kimi-code/install.sh | bash
```

Windows PowerShell에서는 다음을 사용합니다.

```powershell
irm https://code.kimi.com/kimi-code/install.ps1 | iex
```

설치가 끝나면 `kimi --version`으로 버전 번호를 확인할 수 있습니다.

![Kimi Code CLI 설치 완료 및 버전 번호 확인](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-kimi-cli-install.png)

설치 후 테스트할 프로젝트 디렉터리로 이동해서 다음을 실행합니다.

```bash
kimi
```

처음 실행하면 Kimi 계정으로 로그인하라고 합니다. Kimi Code CLI에 들어간 뒤 `/model`을 입력하고 `k3`를 선택하면 됩니다.

![kimi -y로 실행한 뒤 모델 목록에서 k3 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-kimi-y-model-list.png)

저는 개인적으로 정식으로 쓰기 전에 읽기 전용 소규모 테스트를 하는 편입니다.

```text
현재 프로젝트의 디렉터리 구조와 핵심 코드를 읽고 각 모듈의 책임을 설명해 줘. 아직 파일을 수정하지 말고, 부작용이 있는 명령도 실행하지 마.
```

![Kimi가 먼저 Java 프로젝트의 디렉터리 구조와 핵심 코드를 읽는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-read-java-project.png)

### 기존 Coding Agent도 계속 쓸 수 있습니다

Claude Code, Roo Code, OpenCode가 이미 손에 익었다면 K3 때문에 워크플로를 새로 구성할 필요가 없습니다. Kimi Code API Key를 만든 뒤 호환 인터페이스로 K3를 연결하면 됩니다.

OpenClaw, Hermes 같은 범용 Agent 프레임워크도 Kimi Code를 호출할 수 있습니다. K3는 모델 추론을 맡고, 파일을 어떻게 읽고 도구를 어떻게 호출하며 권한을 어떻게 관리할지는 여전히 바깥의 Agent 프레임워크가 처리합니다.

CC Switch를 예로 들면, 공급자를 추가할 때 Kimi For Coding을 바로 선택할 수 있습니다.

![공급자 추가 시 Kimi For Coding 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-provider-select.png)

그런 다음 API Key와 요청 주소를 입력합니다. API 형식은 기본값으로 두면 됩니다.

![Kimi For Coding API Key와 요청 주소 설정](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-provider-config.png)

모델 목록 가져오기를 클릭하고 모델 역할을 `k3`에 매핑합니다.

![Kimi For Coding 모델 매핑에서 k3 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-provider-model-mapping.png)

여기서는 별도의 라우팅을 열 필요가 없습니다.

![CC Switch에서 Kimi For Coding을 바로 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-cc-switch-direct-provider.png)

실제로 테스트해 봅니다.

![Claude Code에 Kimi 연동](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-claude-code-read-project.png)

## 사례 1: 핫이슈 추적 시스템 구축

첫 번째 사례로 K3에게 **핫이슈 추적 시스템**을 만들게 했습니다. 프로젝트 이름은 **HotPulse**입니다.

이번에는 보기 좋은 프론트엔드 페이지만 만들게 하지 않았습니다. 프론트엔드도 물론 보지만, 백엔드 파이프라인, 데이터베이스, 큐, 테스트, 오류 복구 같은 것들을 하나로 엮어 낼 수 있는지가 더 궁금했습니다.

이번 검수 목표는 실제로 돌아가는 MVP입니다. 사용자가 키워드 Monitor를 만들면, 시스템이 주기적으로 또는 수동으로 Hacker News / RSS를 수집하고, 원본 콘텐츠를 Observation으로 저장한 뒤, analyze 단계를 거쳐 Entry를 생성하고, 마지막에 Notify로 전달합니다. 프론트엔드에서는 Feed, Monitor Run, Delivery 상태를 볼 수 있어야 하고, 읽기, 즐겨찾기, 보관도 지원해야 합니다.

K3에게 준 시스템 설계안에서는 다음 제약을 중점적으로 걸었습니다. 백엔드는 Hono, SQLite, Drizzle, 프론트엔드는 React 19, React Router, TanStack Query, 여기에 Socket.IO를 더합니다. 테스트는 실제 공용 인터넷에 의존하면 안 되고, 알림은 fake webhook server를 쓰고, 데이터베이스는 임시 SQLite를 씁니다.

파일 쓰기와 명령 실행에 대한 수동 승인을 건너뛰려면 `kimi -y` 명령을 쓰면 됩니다.

작업 진행에는 `/goal` 명령을 사용했습니다. 모델 자체가 장기 작업에서 보여 주는 능력을 보기 위해 Skills는 하나도 켜지 않았고, 프로젝트 전용 외부 보조 장치도 주지 않았습니다.

![Kimi Code CLI에서 goal로 HotPulse 작업을 진행하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-goal-active.png)

여기서 작은 부연이 있습니다. 그림에 8시간이 넘게 찍혀 있지만, 모델이 실제로 그렇게 오래 연속으로 일했다는 뜻은 아닙니다. 어젯밤 12시쯤 시작했는데 중간에 막혀서 그대로 두었다가 아침에 이어서 진행했습니다. 실제로 유효하게 작업한 시간은 대략 1시간 정도입니다.

### 먼저 백엔드 파이프라인을 완성했습니다

K3의 진행 순서는 꽤 안정적이었습니다. 먼저 shared 계약, Zod schema, 단위 테스트를 만들고, 이어서 서버 설정, 데이터베이스, 큐, 도메인 서비스를 보완한 다음, 마지막으로 수집, 분석, 알림, 정기 스케줄링, 백그라운드 Worker, 유지보수 작업을 연결했습니다.

중간에 계속 순탄했던 것은 아닙니다. K3는 TypeScript 검사와 테스트를 스스로 실행하고, 오류가 보이면 돌아가서 helper, handler, 테스트를 고쳤습니다.

![Kimi가 서버 테스트와 TypeScript 오류를 수정하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-server-tests.png)

### 백엔드가 모두 통과한 뒤 프론트엔드 작업

서버 쪽은 중간에 `94/94` 전부 통과까지 간 뒤에야 K3가 client 쪽을 처리하기 시작했습니다.

![서버 테스트 통과 후 프론트엔드 SPA로 전환](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-client-stage.png)

프론트엔드는 Monitor, Feed, Targets, Deliveries, System 같은 페이지를 보완했습니다.

다음은 HotPulse MVP 최종 인도 보고서입니다.

![HotPulse MVP 최종 인도 보고서](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-goal-complete.png)

최종 인도 기능 범위는 제가 준 MVP 검수 조건을 거의 모두 충족했습니다.

다만 첫 버전은 돌아가기는 하지만 확실히 거칠어서 MVP 버전일 뿐입니다.

Monitor 편집 페이지에서는 이름, 키워드, 실행 간격, 활성화 상태, 소스를 설정할 수 있습니다.

![HotPulse Monitor 편집 페이지](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-monitor-edit.png)

Feed 페이지에서는 수집하고 분석한 Entry를 보여 주고, 상태, Monitor, 정렬, 즐겨찾기로 필터링할 수도 있습니다.

![HotPulse Feed 페이지](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-feed.png)

### 계속 최적화

이후 Kimi에게 몇 차례 더 최적화를 시켰습니다.

![HotPulse MVP 추가 최적화 후 최종 보고서](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-optimization-report.png)

이번 라운드는 첫 버전에서 "쓸 수 있는" 부분을 제품 형태에 한 걸음 더 가깝게 끌어올린 것입니다. 예를 들면 기본 홈 화면, 신규 사용자 안내, 수동 실행 피드백, 버튼 pending 상태, 중복 제출 방지, toast, 삭제 확인 팝업, 그리고 더 통일된 중국어 문구 등입니다.

더 나아가 **멀티 소스 확장**도 시켰습니다.

이번에는 단순히 화면을 고치는 작업이 아니었습니다. HotPulse가 더 이상 Hacker News / RSS만 보지 않고, RSS, Webpage, GitHub, Twitter를 모두 같은 scrape → analyze → notify 파이프라인에 연결했습니다.

![HotPulse V1.1 멀티 소스 확장 완료 및 검증 통과](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-hotpulse-v11-multisource-complete.png)

여기서 가장 흥미로운 점은 크롤러를 몇 개 더 작성했다는 것이 아니라, K3가 이 소스들을 `source_items` 중간 계층으로 통합하고, `(monitorId, externalId)`를 유니크 키로 쓰고, `contentFingerprint`로 콘텐츠 변경을 감지했다는 것입니다.

진짜 모니터링 시스템의 어려움은 어떤 소스가 죽거나, 페이지 구조가 바뀌거나, 인터페이스가 느려진 뒤에도 전체 파이프라인이 버텨 주는지, 자동으로 서비스 저하(Fallback)가 되는지, 계속 돌아가는지, 그리고 문제 위치를 드러내 주는지에 있습니다.

지금 돌아가는 모습은 이미 제품 형태에 가깝습니다.

시연 영상 주소: <https://www.zhihu.com/pin/2062834508802569097>

이 사례에서 가장 가치 있는 부분은 **K3가 비교적 긴 작업 안에서도 목표를 계속 붙잡고 있다는 점**입니다. 요구 사항을 읽고, 모듈을 나누고, 코드를 고치고, 테스트를 돌리고, 오류를 수정해서 마지막에 검증 가능한 결과를 내놓았습니다.

## 사례 2: 기존 프로젝트 개조

두 번째 사례로는 기존 프로젝트에서 문제를 고치거나 기능을 추가하는 작은 작업 두 가지를 준비했습니다.

이런 작업은 첫 번째 풀스택 MVP와는 성격이 다릅니다. 핵심은 먼저 기존 코드를 이해한 다음, 증상을 따라 호출 체인, 데이터 소스, 구현 세부 사항을 찾아가는 것입니다. Coding Agent에게는 이런 작업이 일상 개발에 더 가깝습니다. 운영이나 로컬에서 문제를 발견하면 원인을 분명히 찾고, 최소 범위만 고치고, 검증을 돌립니다.

여기서는 다중 에이전트 주식 분석 실전 프로젝트를 예로 듭니다. 이 프로젝트는 요즘도 계속 보완하고 튜토리얼을 추가하는 중입니다.

먼저 첫 번째 작업은 주식 검색 글자 깨짐 수정입니다.

### 주식 검색 글자 깨짐 수정

증상은 한눈에 보입니다. 주식 검색 결과에서 중국어 이름이 전부 깨져서 주식 코드만 읽을 수 있습니다.

![주식 검색 결과에 글자 깨짐 발생](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-stock-garbled-before.png)

스크린샷과 증상을 K3에게 주자, 먼저 검색 진입점을 따라가 `marketDataService.searchStock`을 찾고, 이어서 데이터 소스 폴백 로직까지 추적했습니다.

결국 문제는 `HttpBodyFetcher` / `HttpUtils` 체인에 있었습니다. 시나(Sina)의 `suggest3.sinajs.cn` 검색 인터페이스와 `hq.sinajs.cn` 시세 인터페이스는 GBK 인코딩으로 응답하는데, 프로젝트의 `SinaDataSource`는 기본적으로 `HttpUtils.get`을 사용하고 이 메서드는 UTF-8로 고정해서 디코딩하기 때문에 중국어 이름이 여기서 깨진 것입니다.

수정의 핵심은 시나 데이터 소스가 GBK로 디코딩하게 하고, `Referer` 요청 헤더를 지원하는 요청 메서드를 추가하는 것입니다.

![Kimi가 주식 검색 글자 깨짐을 찾아 수정하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-stock-garbled-fixed.png)

수정이 끝나자 K3는 `mvn -pl stock-crawler -am install`을 실행하고 백엔드를 재시작한 뒤, `GET /api/market/search?keyword=카이`를 실제로 호출해서 "선카이구펀, 카이리의료, 징웨이후이카이, 카이카이 B주, 카이파과기" 등 정상적인 중국어 이름이 반환되는 것을 확인했습니다.

이 작은 작업은 별것 아니어 보이지만, "유틸 클래스를 하나 짜 줘" 같은 요청보다 모델의 엔지니어링 습관을 훨씬 잘 보여 줍니다. 진입점, 데이터 소스, HTTP 디코딩 도구를 거쳐 외부 인터페이스의 인코딩까지 추적했고, 마지막에도 관련 없는 모듈로 범위를 넓히지 않았습니다.

### 보유 종목 수익 대시보드 개발

두 번째 작업은 이 주식 프로젝트에 **보유 종목 수익 대시보드**를 추가하는 것입니다.

이미 있는 관심 종목의 매입 단가, 보유 수량, 실시간 시세를 바탕으로 총 평가 금액, 평가 손익, 당일 손익, 최대 비중 종목 등의 정보를 계산해야 합니다. 또한 스타일은 기존 것과 일관되어야 합니다.

![K3가 보유 종목 수익 대시보드 개발 작업을 받은 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-portfolio-task.png)

이 요구 사항은 페이지 하나처럼 보이지만, 실제로는 백엔드 계산, 인터페이스 계층화, 프론트엔드 표시, 테스트를 한꺼번에 채워야 합니다.

K3는 먼저 프로젝트의 관심 종목 필드, 시세 인터페이스, 기존 계층 구조를 읽고 나서 구현을 시작했습니다. 금액 계산은 전부 `BigDecimal`로 통일하고, 시세가 없으면 해당 종목만 서비스 저하(Fallback) 처리해서 예외 하나가 페이지 전체를 무너뜨리지 않게 했습니다.

![K3가 보유 종목 수익 대시보드를 완성하고 검증 결과를 제시한 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-portfolio-complete.png)

최종 결과물은 바로 접속할 수 있는 대시보드입니다. 위쪽에는 총 평가 금액, 총 원가, 평가 손익 같은 요약 카드가 있고, 아래쪽에서는 각 종목의 원가, 현재가, 비중, 수익을 볼 수 있습니다. 백엔드 인터페이스, 프론트엔드 라우트, 테스트도 함께 보완되었습니다.

![보유 종목 수익 대시보드 최종 화면](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-portfolio-dashboard.png)

여기까지만 해도 이미 쓸 수 있습니다.

하지만 나중에 생각해 보니, 실제 프로젝트의 많은 문제는 "페이지가 있느냐"처럼 단순하지 않습니다. 산출 기준이 맞는지, 예외를 막아 낼 수 있는지, 지표를 계속 깊이 파고들 수 있는지가 문제입니다.

그래서 K3에게 이 대시보드를 기반으로 V2를 한 번 더 만들게 했습니다.

이번 버전에서는 비즈니스 산출 기준과 리스크 지표를 계속 보완합니다. 예를 들어 일부 시세를 사용할 수 없을 때 합계 기준이 일치하지 않는 문제를 고치고, 수익 기여도 순위, 상위 3개 종목 비중, HHI 집중도, 연환산 변동성, 최대 낙폭을 추가합니다.

![K3가 보유 종목 수익 대시보드 V2를 계속 최적화하는 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-portfolio-v2-task.png)

여기서 흥미로웠던 점은 프론트엔드에 필드를 바로 쌓지 않고, 먼저 백엔드로 돌아가 캔들(K선) 서비스 필드, 거래일 정렬, 거래 정지나 데이터 부족 시의 서비스 저하(Fallback) 방식을 확인한 다음, 계산 로직을 독립된 `PortfolioRiskCalculator`에 넣었다는 것입니다.

정상적인 엔지니어가 일하는 리듬과 아주 비슷합니다.

![K3가 보유 종목 수익 대시보드 V2를 완성하고 검증을 통과한 모습](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-portfolio-v2-complete.png)

최종 V2 페이지에는 기존 보유 내역이 그대로 있고, 그 아래에 수익 기여도와 리스크 개요가 추가되었습니다.

수익 기여도에서는 어떤 종목이 포트폴리오 손익에 실제로 기여했는지 볼 수 있고, 리스크 개요에서는 연환산 변동성, 최대 낙폭, VaR, HHI 집중도, 상위 3개 종목 비중을 볼 수 있습니다.

![보유 종목 수익 대시보드 V2 페이지](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-case2-portfolio-v2-dashboard.png)

이 사례에서 K3는 기존 프로젝트의 제약 안에서 전체 체인을 이어 냈습니다. 먼저 데이터를 재사용하고, 계산과 인터페이스를 보완하고, 마지막으로 테스트를 돌리고 페이지를 검증했습니다. 더 중요한 것은 두 번째 라운드의 최적화에서도 비즈니스 기준을 따라 더 깊이 파고들어 "표시할 수 있는" 수준을 "데이터 기준이 더 믿을 만한" 수준으로 끌어올렸다는 점입니다.

참고로 완료 후에 GPT 5.6 Sol로 코드를 리뷰해 봤는데, 전체 구현 로직과 코드 품질에 문제가 없어서 바로 커밋해도 되는 수준이었습니다.

## 사례 3: 처음부터 3A 퀄리티 게임 Demo 만들기

세 번째 사례는 사실 처음에 고민을 했습니다.

앞에서 이미 풀스택 프로젝트가 하나 있었고, 기존 Java 프로젝트 개조도 있었습니다. 여기에 평범한 버그 수정을 하나 더 넣으면 정보량이 조금 겹칩니다.

그래서 더 직관적인 것으로 바꾸기로 했습니다.

바로 게임 만들기입니다.

이 방향은 조금 다릅니다. 비즈니스 시스템에서는 계층 구조, 인터페이스, 테스트, 데이터 산출 기준을 보지만, 게임에서는 전혀 다른 능력을 봅니다. 화면, 물리, 입력 감각, 카메라, 전투 피드백, 사운드, UI, 성능, 그리고 무엇보다 정말로 플레이할 수 있느냐입니다.

게다가 K3의 게임 제작 능력은 정말 터무니없습니다.

해외 커뮤니티에서도 비슷한 반응을 많이 봤습니다. K3가 프롬프트 한 줄로 만드는 미니 게임이 대단하다고 말하는 사람도 있고, 심지어 마인크래프트 스타일의 3D Demo를 재현하는 데 쓴 사람도 있습니다.

![K3의 게임 제작 능력에 대한 해외 커뮤니티 반응](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-game-community-feedback.png)

그래서 생각했습니다. 좋아, 남이 하는 걸 구경만 하지 말자.

저도 직접 해 보기로 했습니다.

제 프롬프트는 아주 간단합니다. 현재 빈 디렉터리에서 처음부터 3A 퀄리티의 3인칭 SF 액션 게임 Demo를 개발하게 했습니다. 배경은 버려진 미래 산업 기지이고, 플레이어는 기지에 진입해 길에 있는 적을 물리치고, 에너지 코어를 얻은 뒤, 마지막으로 기계 Boss와 싸우고 탈출합니다.

기술 면에서는 Vite, TypeScript, Three.js, Rapier를 쓰게 했습니다. 물리 엔진을 직접 만들지 말고, 캐릭터 이동, 충돌, 중력은 모두 Rapier에 맡기게 했습니다. 게임에는 이동, 달리기, 회피, 조준, 사격, 피격, 사망 후 재시작, 일반 적, 정예 적, 다단계 Boss, 완전한 임무 루프, PBR 머티리얼, 동적 조명과 그림자, 안개 효과, 파티클, Bloom, 타격 피드백, 카메라 흔들림이 반드시 있어야 합니다.

![K3에게 처음부터 3A 퀄리티 3인칭 액션 게임 Demo를 개발시키는 프롬프트](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-game-steel-haven-prompt.jpg)

솔직히 이 프롬프트를 쓸 때 저도 기대가 그렇게 높지는 않았습니다.

게임은 일반 웹페이지가 아니기 때문입니다.

웹페이지는 버튼이 조금 삐뚤어져도 봐줄 만하지만, 게임은 카메라, 충돌, 사격, 적 AI, Boss 단계, 이펙트, 사운드 중 한 부분만 틀려도 플레이어가 바로 느낍니다.

K3는 먼저 게임 설계와 기술 방안을 제시했습니다. 프로젝트 이름은 《STEEL HAVEN · 강철 피난처》입니다. 전체 흐름은 착륙 플랫폼, 기지 정문 돌파, 중앙 마당의 정예 경비병, 에너지 코어 탈취, WARDEN-9 Boss 각성, 3단계 Boss전, 탈출 지점 사수이며, 사망하면 체크포인트에서 재시작합니다.

![K3가 제시한 게임 설계와 디렉터리 구조](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-game-steel-haven-design.jpg)

그런 다음 프로젝트를 바로 작성하기 시작했습니다.

첫 번째 결과물이 나왔을 때는 이미 "네모 몇 개 붙여 놓고 게임이라고 하는" 수준이 아니었습니다.

게임 루프를 실제로 만들어 냈습니다. 3인칭 캐릭터 조작, WASD 이동, Shift 달리기, 스페이스 회피, 우클릭 조준, 좌클릭 사격, R 재장전, E 상호작용, 일반 적, 정예 적, 3단계 Boss, 임무 목표, Boss 체력 바, 사망 후 재시작, 승리 정산이 있고, PBR 머티리얼, 환경 반사, 그림자, 안개 효과, Bloom, 총구 화염, 폭발 파티클, 타격 표시, 화면 흔들림까지 있습니다.

![STEEL HAVEN 첫 버전 인도 보고서](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-game-steel-haven-report-v1.jpg)

물론 첫 버전에 문제가 없지는 않았습니다.

K3 스스로도 인도 보고서에 알려진 문제를 몇 가지 적었습니다. 점프가 없다는 점, Boss가 플레이어를 정면으로 볼 때 자기 모델에 잠깐 가려진다는 점, 빌드 결과물이 크다는 점 등입니다. 더 중요한 것은 제가 직접 플레이해 보니 사격 손맛을 더 다듬을 여지가 분명히 느껴졌다는 점입니다.

그래서 두 번째 단계로 넘어갔습니다.

사격 동작과 전투 경험을 중점적으로 최적화하게 했습니다. 게임을 새로 만들지 말고 기존 프로젝트를 바탕으로 계속 고치라고 했습니다. K3는 먼저 스크린샷과 코드를 보고 손맛에 영향을 주는 문제 7가지를 나열했습니다. 왼손이 총기 파지에 참여하지 않는 점, 총구와 조준점이 맞지 않는 점, 조준 시 캐릭터가 화면을 가리는 점, 총구 화염이 몸에 가려지는 점, 연사 시 탄 퍼짐과 실제 spread가 대응하지 않는 점, 타격 피드백의 층위가 부족한 점, 재장전 사운드와 동작이 어긋나는 점입니다.

그런 다음 Player, PlayerController, CameraRig, Weapon, Game, Physics, AudioManager, HUD, 적 모듈을 고치기 시작했습니다.

![K3의 2차 사격 동작 및 전투 손맛 최적화](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-game-steel-haven-report-v2.jpg)

이번 라운드를 거치자 변화가 훨씬 게임답게 느껴졌습니다.

조준할 때 캐릭터가 화면 중앙에서 오른쪽 아래로 이동해 조준점 앞이 더 깨끗해졌습니다. 발사하면 총신이 뒤로 밀리고 카메라가 위로 들립니다. 연사하면 탄 퍼짐이 누적됩니다. 재장전에는 아래로 내려가며 안쪽으로 기울이고, 탄창을 빼고, 끼우고, 장전 손잡이를 당기는 단계별 동작이 있습니다. 타격, 크리티컬, 처치는 서로 다른 표시와 사운드를 가집니다. 벽면 불꽃도 법선 방향으로 튀어서, 더 이상 벽에 붙인 하드코딩 데칼처럼 보이지 않습니다.

시연 영상 주소: <https://www.zhihu.com/pin/2062833196090275836>

이 사례를 꼭 넣어야 한다고 생각한 이유는 무엇일까요?

K3의 멀티모달과 장기 Agent 능력을 특히 잘 보여 주기 때문입니다.

첫 번째 라운드에서는 한 줄의 요구 사항에서 게임 플레이, 레벨, 적, Boss, 물리, 비주얼, 오디오, UI, 테스트를 나눠 내야 했습니다. 두 번째 라운드에서는 스크린샷과 실제 체험을 바탕으로 돌아가 손맛을 고쳐서 "플레이할 수 있는" 수준을 "더 게임다운" 수준으로 끌어올려야 했습니다.

이것은 단순히 프론트엔드 페이지를 생성하는 일이 아닙니다.

많은 주관적 체험을 코드 세부 사항으로 번역하는 일입니다.

사격 손맛 같은 것은 단위 테스트 하나로 정의하기 어렵습니다. 조준점이 몸에 가려지는지, 발사할 때 끊김이 있는지, 타격 피드백이 있는지, 재장전에 리듬이 있는지, Boss전에 압박감이 있는지는 모두 시각과 체험으로 판단해야 합니다.

이는 K3가 비즈니스 코드만 쓰는 것이 아니라 더 종합적인 창의적 엔지니어링 작업도 처리할 수 있음을 보여 줍니다. 목표가 충분히 분명하고 검수 조건이 충분히 구체적이라면, 게임 플레이 설계부터 플레이 가능한 브라우저 게임 Demo까지 끝까지 달리고, 체험 피드백을 바탕으로 2차 최적화까지 이어 갈 수 있습니다.

이 부분은 정말 제 예상을 넘었습니다.

## K3 이번 업데이트의 핵심

여러 Coding 리더보드에서 K3는 대체로 최상위권에 올랐고, 일부 항목에서는 아예 1위를 차지했습니다. 특히 Terminal Bench, Program Bench, SWE Marathon처럼 일상 개발과 장기 작업에 더 가까운 테스트에서 성적이 눈에 띕니다.

![Kimi K3 Coding benchmark 비교](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-coding-benchmarks.png)

물론 benchmark는 참고용일 뿐입니다.

실제 프로젝트에서 Agent가 접하는 상황은 더 복잡합니다. 작업이 갈수록 길어지고, 요구 사항, 코드, 로그, 테스트 출력이 전부 한데 뒤섞입니다.

그래서 1M 컨텍스트가 중요합니다. 최소한 더 많은 요구 사항, 코드, 터미널 출력을 현장에 남겨 둘 수 있어서, 몇 라운드 돌고 나면 앞에서 있었던 일이 전부 밀려나 사라지는 일은 막아 줍니다.

다만 1M은 얼마나 담을 수 있느냐를 해결할 뿐, 잘 쓰느냐까지 자동으로 해결해 주지는 않습니다. 그래서 K3는 이번에 Kimi Delta Attention과 Attention Residuals도 내놓았습니다. 백만 토큰 규모의 컨텍스트에서 디코딩이 최대 6.3배 빨라지고, 2% 미만의 추가 비용으로 약 25%의 학습 효율 향상을 얻는다고 합니다.

이 용어들을 외울 필요는 없고, 간단히 말하면 **K3의 장기 작업 시나리오가 질적으로 좋아졌고 더 안정적**이라는 뜻입니다!

Agent와 멀티모달 쪽도 꽤 흥미롭습니다. 범용 Agent, 표 작업, 브라우저 작업에서 K3는 대체로 최상위권이고 일부 항목은 바로 1위입니다. 시각 작업도 뒤처지지 않아서, 전체적으로 보면 매우 균형이 잡혀 있습니다.

![Kimi K3 General Agents 및 Visual Agents benchmark 비교](https://oss.javaguide.cn/github/javaguide/ai/coding/k3/k3-agent-visual-benchmarks.png)

그래도 일반 개발자가 마지막에 보는 것은 세 가지입니다. **효과가 충분한가, 비용을 감당할 수 있는가, 속도가 빠른가.**

K3에서 느낀 점은, 속도가 빠르고 가격도 비슷한 모델 가운데에서는 낮은 편이라는 것입니다. Sonnet에 가까운 가격으로 복잡한 작업에서 Opus급 경험을 달성했으니 가성비가 정말 높다고 할 수 있습니다.

**⭐️추천 글:**

- [백엔드 개발 학습 + 면접 가이드](https://javaguide.cn/home.html): Java, 컴퓨터 기초, 데이터베이스, 프레임워크, 시스템 설계 등 백엔드 개발의 핵심 지식과 면접 내용을 다룹니다.
- [AI 애플리케이션 개발 학습 + 면접 가이드](https://javaguide.cn/ai/): LLM, RAG, Agent, MCP, Prompt, 평가, 시스템 설계 등 AI 애플리케이션 개발 지식과 면접 내용을 다룹니다.
- [AI 코딩 실전 가이드](https://javaguide.cn/ai-coding/): Claude Code, Cursor, Codex, Trae 등 도구의 사용 팁과 면접 내용을 다룹니다.

## 정리

이 사례들을 모두 돌려 본 지금, 여러분도 저처럼 파라미터와 리더보드에만 의존하지 않고 K3의 능력을 더 직관적으로 알게 되셨기를 바랍니다.

Kimi는 프론트엔드 능력에서 늘 최상위 등급이었습니다. 이번 K3 출시로 능력이 더욱 전방위로 갖춰졌습니다.

풀스택 MVP에서는 `/goal`이 장기 작업을 앞으로 밀어 주었고, 기존 프로젝트의 문제를 고칠 때는 진입점, 서비스 계층, 데이터 소스, 유틸 클래스까지 끝까지 따라갔으며, 게임 사례에서는 게임 플레이, 물리, 카메라, 사격 손맛, 피드백 시스템을 하나로 엮어 냈습니다.

저라면 목표가 분명하고, 검수 조건이 명확하며, 명령을 계속 실행하고 오류를 고치도록 허용할 수 있는 작업에 K3를 두고 싶습니다. MVP를 만들거나, 여러 모듈에 걸친 버그를 고치거나, 플레이할 수 있는 인터랙티브 Demo를 만드는 일처럼, 단순히 페이지를 생성하는 것보다 Coding Agent의 수준이 더 잘 드러나는 작업입니다.

이번에 가장 인상 깊었던 점은 K3가 정말로 장기 작업에서 흔들리지 않고 버텼고, 작업 완성도도 아주 좋았으며, 이 사례들을 마친 뒤 버그가 거의 없었다는 것입니다.

앞으로 가격, 속도, 가용성까지 안정적으로 유지된다면 K3는 가성비와 능력 모두 강력한 최상위권 모델이 될 것입니다.

저는 여기서 "누구를 넘어섰다", "누구를 압도했다" 같은 말은 쓰지 않겠습니다.

개발자가 마지막에 보는 것은 사실 아주 단순합니다. 작업을 끝까지 돌릴 수 있는지, 오류를 고칠 수 있는지, 코드가 리뷰를 통과하는지, 가격이 일상적으로 쓸 만한지입니다.

K3는 최근 중국 국내에서 뜨겁게 논의되고 있고, 혹평을 남긴 사람도 적지 않습니다. 제 조언은 섣불리 유행을 따라 치켜세우지도, 섣불리 깎아내리지도 말고, 가능하면 직접 실제 프로젝트에 돌려 보면서 실전과 체감으로 모델을 평가하라는 것입니다.
