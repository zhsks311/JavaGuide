---
title: "Claude Code에 서드파티 모델 연동 실전: JVM 지능형 진단과 슬로우 쿼리 개선"
description: Claude Code에 GLM-5.1 모델을 연동해 JVM 지능형 진단 어시스턴트를 처음부터 구축하고, 수백만 건 규모 데이터에서 슬로우 쿼리를 개선하는 두 가지 실전 과제를 수행하며 AI 지원 코딩의 작업 방식과 시행착오 경험을 공유합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: Claude Code,AI 코딩,GLM-5.1,JVM 진단,슬로우 쿼리 최적화,AI 지원 개발,Arthas,Agent,Spring AI
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/cases/cc-glm5.1.md

안녕하세요, 샤오 G입니다. 앞서 [IDEA와 Qoder 플러그인 실전](ai-coding--cases--idea-qoder-plugin.md)과 [Trae에 대형 모델을 연동한 실전](ai-coding--cases--trae-m2.7.md)을 공유했는데, 각각 JetBrains 계열과 VS Code 계열에서의 AI 지원 코딩을 다뤘습니다. 이번 글에서는 관점을 바꿔 **Claude Code에 서드파티 모델을 연동**한 실전 경험을 이야기해 보려 합니다.

Claude Code는 원래 Anthropic 공식 CLI 코딩 도구입니다. 일부 서비스 제공업체는 Anthropic 호환 인터페이스와 환경 변수를 통해 서드파티 모델 연동을 제공하지만, 호환 정도, 사용 가능한 기능, 데이터 처리 방식은 제공업체가 결정하므로 Claude 모델과 완전히 같다고 가정해서는 안 됩니다. 이 글에서 기록한 것은 당시 GLM-5.1을 사용한 과정입니다.

현재는 GLM-5.2도 출시되었고, 앞으로 더 새로운 모델도 나올 것입니다. 하지만 연동 방법과 코딩 실전 방식은 모델과 관계없이 동일합니다.

대표성 있는 복잡한 시나리오 두 가지를 골라 검증했습니다.

- **시나리오 1**: Arthas 기반 JVM 지능형 진단 Agent를 처음부터 구축합니다. 기술 선정, 아키텍처 설계, 코딩 구현까지의 전체 과정을 포함합니다.
- **시나리오 2**: 수백만 건 규모의 기존 주문 시스템에서 슬로우 쿼리를 찾아 개선합니다. 기존 코드베이스에 대한 AI의 이해력과 점진적 최적화 능력을 시험합니다.

하나는 처음부터 시작하는 엔지니어링 산출물 작업이고, 다른 하나는 기존 시스템을 마주한 성능 개선으로, AI 지원 코딩의 두 가지 전형적인 작업 방식을 모두 다룹니다.

## 환경 준비: Claude Code에 서드파티 모델 연동

본격적으로 시작하기 전에 Claude Code와 서드파티 모델을 연결해야 합니다. 설정 과정은 세 단계입니다.

**1단계**: Claude Code 설치

```bash
npm i -g @anthropic-ai/claude-code@latest
```

**2단계**: cc-switch를 설치해 모델을 전환합니다(macOS 사용자는 homebrew로 설치할 수 있습니다. 자세한 내용은 cc-switch 공식 문서를 참고하세요: <https://github.com/farion1231/cc-switch/blob/main/README_ZH.md>)

**3단계**: 모델 제공업체의 안내에 따라 Claude Code 내부 모델 환경 변수와 대상 모델의 대응 관계를 설정합니다. GLM-5.1의 경우 다음을 참고하세요: <https://docs.bigmodel.cn/cn/coding-plan/tool/claude>

설정 과정 스크린샷은 다음과 같습니다.

플러스 버튼을 눌러 모델을 추가합니다.

![모델 추가 클릭](https://oss.javaguide.cn/ai/coding/glm5.1-cc/add-model-entry.png)

해당 모델을 선택합니다.

![모델 선택](https://oss.javaguide.cn/ai/coding/glm5.1-cc/select-model.png)

파라미터를 설정합니다.

![파라미터 설정](https://oss.javaguide.cn/ai/coding/glm5.1-cc/config-params.png)

Claude Code 내부 모델 환경 변수와 대상 모델의 대응 관계를 나타내는 JSON 설정입니다.

![Claude Code 내부 모델 환경 변수와 모델 대응 관계 JSON 설정](https://oss.javaguide.cn/ai/coding/glm5.1-cc/model-env-json-config.png)

화면 개발 쪽에 더 가깝다면 VSCode + Claude Code for VS Code 방식으로 상호작용하고 코딩 결과를 검수하는 것을 추천합니다. 플러그인을 설치한 뒤에는 IDE 안에서 바로 모델과 대화하고 코드 리뷰를 할 수 있어, CLI 화면보다 조금 더 직관적입니다.

![VSCode + Claude Code for VS Code](https://oss.javaguide.cn/ai/coding/glm5.1-cc/vscode-claude-code.png)

## 시나리오 1: 처음부터 JVM 지능형 진단 Agent 구축

### JVM 지능형 진단 어시스턴트가 왜 필요할까요?

JVM 운영 환경 진단은 예로부터 Java 개발에서 가장 까다로운 문제였습니다. 기존 개발 방식에서 성능 병목이나 운영 장애를 만나면 개발자의 추적 경로는 대체로 정해져 있습니다.

1. Grafana 모니터링 대시보드를 보고 이상 방향을 대략 파악합니다.
2. 운영 서버에 로그인해 CPU, 메모리, GC 등 각종 지표를 확인합니다.
3. Java 애플리케이션 수준의 문제임을 확인한 뒤 Arthas를 실행해 일련의 진단 명령을 수행하며 문제 범위를 점차 좁힙니다.
4. 구체적인 코드 구간을 찾아 근본 원인을 분석하고 수정 방안을 세웁니다.

AI가 등장하기 전에는 이 과정이 번거롭긴 해도 가장 직접적이고 효과적인 수단이었습니다. 하지만 비즈니스가 점점 복잡해지고 장애 대응 시간에 대한 요구도 높아지면서 기존 방식의 단점이 갈수록 분명해졌습니다.

- **모니터링 지표 해석이 지나치게 주관적입니다**: CPU 급증, 메모리 누수, OOM 등 온갖 문제 앞에서 모니터링 대시보드의 지표는 너무 많고, 개발자는 경험에 의존해 주관적으로 추론하는 경우가 많아 체계적인 진단 방법론이 부족합니다.
- **진단 경로가 지나치게 깁니다**: Grafana 대시보드에서 운영 서버, 다시 Arthas 진단까지 추적 경로에 여러 도구의 전환과 연결이 필요합니다. 시간이 오래 걸릴 뿐 아니라 긴급한 운영 장애를 수습하는 데는 매우 비효율적입니다.
- **엔지니어의 경험에 크게 의존합니다**: Arthas는 정말 강력한 JVM 진단 도구이며, 내장된 다양한 확장 명령으로 바이트코드까지 파고들어 런타임 세부 사항을 볼 수 있습니다. 하지만 그 대가로 개발자는 각종 명령 파라미터와 추론 경로에 익숙해야 문제를 정확히 찾아낼 수 있습니다.

Agent와 Skill 등의 기능이 점차 성숙하면서 저는 엔지니어링 구상을 하나 하게 되었습니다. 진단 경험을 감사 가능한 단계로 정리하고, AI가 장애 현상에 따라 읽기 전용 진단 흐름을 선택해 증거를 수집하고 후보 원인을 생성하게 한다는 것입니다. 운영 인스턴스 연결, 명령 실행, 근본 원인 확정에는 여전히 명확한 권한과 사람의 통제가 필요하며, "서비스 이름 + 장애 증상"만으로 구동해서는 안 됩니다.

### 요구사항 전달과 아키텍처 설계

구상이 생겼으니 다음은 기술 선정과 방안 구체화입니다. 저는 완성된 요구사항 설명을 AI에게 전달했습니다.

```bash
Arthas 기반의 에이전트 진단 도구를 개발한다. 이 도구는 다음 핵심 기능을 구현해야 한다.
1. 사용자가 운영 장애 서비스 이름과 구체적인 장애 현상을 입력하면, 시스템이 자동으로 대상 장애 서버를 찾아 대상 서비스를 실시간으로 모니터링하고 심층 분석한다.
2. Arthas의 디컴파일 기능을 연동해 장애를 일으킨 구체적인 코드 구간을 정확히 찾아낸다.
3. 분석 결과를 바탕으로 근본 원인, 코드 수정 제안, 실행 단계를 포함한 완전한 해결 방안을 생성한다.

이 도구의 기술 선정 방안을 제시하라. 개발 언어(Java 기술 스택 우선), 핵심 프레임워크, 데이터베이스 테이블 설계, 배포 아키텍처 등을 포함하되 이에 한정하지 않는다. 또한 기능 모듈 분할, 데이터 흐름 설계, 핵심 기술 난제와 해결 방안 등을 포함한 상세한 시스템 구현 방안을 설계하라.
```

AI는 요구사항을 받은 뒤 바로 코드를 작성하지 않고, 먼저 빈 프로젝트를 기준으로 단계별 기술 방안을 정리했습니다. 검토할 경로를 생성하는 데는 적합하지만, 방안이 안전한지, 기존 운영 체계에 맞는지는 개발자와 운영 담당자가 확인해야 합니다.

![AI가 자율적으로 완성한 기술 방안 기획](https://oss.javaguide.cn/ai/coding/glm5.1-cc/ai-tech-plan.png)

AI는 요구사항에 맞춰 Agent의 기술 선정과 Arthas 연동 방안에 대한 검색을 세분화했습니다. 검색 키워드를 보면 방안을 고를 때 성숙하고 안정적인 솔루션을 우선시한다는 것을 알 수 있습니다.

![AI가 Agent 기술 선정과 Arthas 연동 방안을 검색](https://oss.javaguide.cn/ai/coding/glm5.1-cc/agent-arthas-integration-research.png)

AI는 Arthas 공식 문서를 검색한 뒤 아래 시스템 아키텍처 설계도를 출력했습니다. 위에서 아래로 3계층입니다. 사용자 계층은 서비스 이름과 장애 현상을 입력하고, Agent 계층은 Skill 엔진, Arthas HTTP Client, AI 분석 엔진이 협업하며, 최하단은 Arthas HTTP API를 통해 대상 서비스 인스턴스와 연결됩니다. 이 그림은 주요 비즈니스 모듈을 포괄하지만 인증, 승인, 명령 정책, 감사 같은 운영 환경의 통제 영역은 그려져 있지 않으며, 이는 뒤에서 별도로 보완하겠습니다.

![AI가 출력한 시스템 아키텍처 설계도](https://oss.javaguide.cn/ai/coding/glm5.1-cc/system-architecture-design.png)

아키텍처 그림을 제시한 뒤 AI는 6개 핵심 컴포넌트의 역할 분담까지 더 세분화했습니다. AI Agent Server의 흐름 오케스트레이션부터 Arthas HTTP Client의 세션 관리, Skill 엔진의 진단 단계 체인 정의, AI 분석 엔진의 보고서 생성까지, 각 컴포넌트의 경계와 협업 관계가 비교적 명확하게 정리되어 있습니다.

![AI가 출력한 핵심 역할 분담표](https://oss.javaguide.cn/ai/coding/glm5.1-cc/core-component-roles.png)

마지막으로 데이터 흐름 설계입니다. AI는 흔한 RT 타임아웃 시나리오를 예로 들어, Skill 매칭, 진단 단계 실행부터 보고서 출력까지의 경로를 제시했습니다. 여기서 사용한 `init_session → async_exec → pull_results → interrupt_job → close_session` 세션 흐름은 [Arthas HTTP API](https://arthas.aliyun.com/doc/http-api.html)의 비동기 작업 모델과 일치하며, 지속적으로 출력되는 비동기 명령을 관리할 수 있습니다. `watch`, `trace` 등의 명령은 대상 클래스를 enhance하므로, "비즈니스 데이터를 수정하지 않는다"는 이유로 일반적인 읽기 전용 조회로 취급해서는 안 됩니다. 검토의 초점은 "이 API를 AI가 지어낸 것은 아닌가"에 머물러서는 안 되고, 명령 등급 분류, 세션 정리, 타임아웃, 보안 통제를 계속 점검해야 합니다.

![AI가 출력한 데이터 흐름 설계](https://oss.javaguide.cn/ai/coding/glm5.1-cc/data-flow-design.png)

Arthas HTTP API는 진단 명령을 직접 받을 수 있고, 공식적으로 [인증 설정](https://arthas.aliyun.com/doc/auth.html)도 제공합니다. 따라서 이 Agent는 운영 환경에 투입하기 전에 최소한 다음 통제를 보완해야 합니다.

1. **신원과 네트워크 경계**: Arthas 인증을 켜고 진단 진입점을 격리된 네트워크에 둡니다. Agent는 독립된 서비스 신원과 최소 권한 자격 증명을 사용하며, 계정과 비밀번호를 모델에게 넘겨서는 안 됩니다.
2. **대상 인스턴스 화이트리스트**: 서비스 이름은 등록된 인스턴스로만 해석되어야 하며, 사용자나 모델이 임의의 IP, 포트, URL을 전달하는 것을 금지합니다. 운영 환경과 테스트 환경은 서로 다른 자격 증명과 정책을 사용합니다.
3. **명령 화이트리스트**: 기본적으로 검토를 거쳤고 바이트코드 enhance를 하지 않는 읽기 전용 진단 템플릿만 개방합니다. 클래스 이름, 메서드 이름 같은 동적 파라미터는 타입과 길이를 검증해야 하며, 모델이 생성한 문자열을 그대로 Arthas 명령으로 실행하는 것은 금지합니다.
4. **고위험 작업 승인**: `watch`, `trace`, `tt` 등 동적 enhance 명령은 기본적으로 비활성화합니다. 꼭 실행해야 한다면 검토를 거친 템플릿을 사용하고 사람의 승인을 거치며, 실행 횟수, 최대 실행 시간, 샘플링 범위, 출력량을 제한합니다. OGNL 표현식은 화이트리스트 템플릿에서만 생성할 수 있고, 작업이 끝나면 enhance가 해제되었는지 확인합니다. 그 밖에 런타임 상태를 바꾸거나, 높은 부하를 일으키거나, 민감한 데이터를 노출할 수 있는 작업도 단기 권한 부여와 이중 검토가 필요합니다.
5. **리소스 보호**: 인스턴스마다 타임아웃, 동시성 상한, Rate Limiting, Circuit Breaker를 설정합니다. 지속형 명령은 최대 실행 시간을 반드시 설정하고, 예외 경로에서도 `interrupt_job`과 `close_session`이 실행되도록 보장해야 합니다.
6. **감사와 마스킹**: 요청자, 대상 인스턴스, 템플릿, 실제 파라미터, 시작/종료 시간, 결과 요약을 기록합니다. 로그, 디컴파일된 코드, 보고서는 모델에 들어가기 전에 키, 개인정보, 비즈니스 데이터를 먼저 마스킹합니다.

확장 방향도 같은 경계의 제약을 받아야 합니다. 예를 들어 "알림 연동"은 진단 작업을 자동으로 생성할 수 있지만 승인을 우회해 임의의 명령을 자동 실행해서는 안 되고, "자동 수정 패치"는 후보 Diff만 생성할 수 있을 뿐 운영 인스턴스를 직접 수정해서는 안 됩니다.

![AI가 제시한 향후 확장 제안](https://oss.javaguide.cn/ai/coding/glm5.1-cc/extension-suggestions.png)

### 코딩 산출물과 프로젝트 구조

방안에 문제가 없음을 확인한 뒤, 저는 바로 개발 지시를 내렸습니다.

```bash
전체 방안에 문제 없습니다. 개발을 진행해 주세요
```

AI는 지시를 받고 자율적으로 코딩을 시작했습니다. 앞서의 아키텍처 설계에 따라 모듈별로 진행했습니다. 부모 POM과 Maven 멀티 모듈 골격 구성에서 시작해 공통 유틸 클래스, 데이터 모델, 데이터 접근 계층, Arthas 클라이언트 래핑, Skill 엔진, AI 분석 엔진, 비즈니스 로직 계층, Web 컨트롤러를 거쳐 기동 모듈과 배포 설정까지, 11개의 하위 단계가 모두 완료되었습니다.

![AI의 자율 코딩 과정](https://oss.javaguide.cn/ai/coding/glm5.1-cc/ai-coding-process.png)

잠시 후 AI는 9개 모듈, 46개 파일로 구성된 후보 구현을 생성했고, 여기에는 공통 유틸 클래스, 7개의 진단 Skill, Arthas HTTP API 클라이언트, Spring AI Alibaba 분석기가 포함되었습니다. 파일 수는 산출물의 범위만 보여줄 뿐, 안전성과 정확성을 보증하지는 않습니다.

![AI가 코딩 완료 후 출력한 산출물 목록](https://oss.javaguide.cn/ai/coding/glm5.1-cc/delivery-checklist.png)

먼저 전체 모듈 구조를 보겠습니다. AI는 Java 멀티 모듈의 표준 규범에 따라 프로젝트를 나눴고, 위에서 아래로 common→model→dal→client→skill→ai→service→web→bootstrap의 의존 계층을 엄격히 따르며 네이밍 규칙도 통일되어 있습니다.

agent-skill 모듈은 주목할 만합니다. AI는 Skill 엔진의 추상 인터페이스를 설계하고, 흔한 JVM 장애 시나리오(CPU 급증, OOM, 데드락, 느린 API, GC 이상, 스레드 누수, 클래스 not found)를 포괄하는 7개의 진단 스킬을 내장했으며, 각 Skill은 완전한 진단 단계 체인을 정의합니다. 이런 "프레임워크 + 내장 구현" 설계 방식은 확장성이 괜찮습니다.

```bash
jvm-ai-agent/
├── jvm-ai-agent-server/                 # 에이전트 서버(핵심)
│   ├── agent-common/                    # 공통 모듈: 유틸 클래스, 상수, DTO
│   ├── agent-model/                     # 데이터 모델: 엔티티, 데이터베이스 매핑
│   ├── agent-dal/                       # 데이터 접근 계층: Mapper, Repository
│   ├── agent-arthas-client/             # Arthas HTTP API 클라이언트 래핑
│   ├── agent-skill/                     # Skill 엔진(진단 방법론)
│   ├── agent-ai/                        # AI 분석 엔진
│   ├── agent-service/                   # 비즈니스 로직 계층(서비스 인스턴스 조회 포함)
│   ├── agent-web/                       # Web 계층: REST API, WebSocket
│   └── agent-server-bootstrap/          # 기동 모듈
│
└── pom.xml                              # 부모 POM
```

이제 진단 핵심 로직을 보겠습니다. `executeDiagnosis`는 Skill 매칭, 인스턴스 위치 확인, 진단 체인 실행, 결과 분석, 보고서 생성 순으로 진행됩니다. 원래 구현은 Arthas 출력에서 변수를 추출해 이후 명령에 이어 붙이는 것도 허용했는데, 운영 구현에서는 명령을 검토된 템플릿에 고정하고 검증된 변수 치환만 허용해야 합니다. 이른바 "핵심이 아닌 단계는 실패해도 계속"하는 것도 항목별로 정의해야 하며, 인증 실패, 대상이 화이트리스트에 없음, 타임아웃, 감사 실패는 모두 조용히 건너뛰어서는 안 됩니다.

1. **Skill 매칭**: `DefaultSkillMatcher`가 장애 현상 키워드로 가장 적합한 진단 스킬을 매칭합니다.
2. **인스턴스 위치 확인**: `ServiceInstanceLocator`가 서비스 이름으로 대상 인스턴스 IP와 Arthas 포트를 해석합니다.
3. **진단 체인 실행**: 승인된 읽기 전용 진단 템플릿을 순회하며 Arthas 명령을 차례로 실행하고 결과를 수집합니다.
4. **제한된 파라미터 치환**: 결과에서 클래스 이름, 메서드 이름 등의 변수를 추출하고, 형식, 길이, 허용 범위 검증을 마친 뒤에만 이후 템플릿에 주입할 수 있습니다.
5. **AI 분석 보고서**: 모든 진단 데이터를 AI 분석 엔진에 넘겨 근본 원인, 수정 제안, 심각도를 포함한 구조화된 보고서를 생성합니다.

```java
private void executeDiagnosis(DiagnosisRecord record, DiagnosisRequest request) {
    try {
        // 1. Skill 매칭
        Optional<SkillDefinition> skillOpt = skillMatcher.findBestMatch(request.getSymptom());
        if (skillOpt.isEmpty()) {
            failDiagnosis(record, "적합한 진단 스킬을 찾을 수 없습니다");
            return;
        }
        SkillDefinition skill = skillOpt.get();
        // ......

        // 2. 대상 인스턴스 찾기
        ServiceRegistry instance = instanceLocator.resolveInstance(
                request.getServiceName(), request.getInstanceIp());
        // ......

        // 3. 진단 단계 체인 실행
        List<DiagnosticStep> chain = skill.getDiagnosticChain();
        StringBuilder allDiagnosticData = new StringBuilder();
        String decompiledCode = "";
        Map<String, String> contextVars = new HashMap<>();

        for (int i = 0; i < chain.size(); i++) {
            DiagnosticStep step = chain.get(i);
            // ...... 단계 엔티티 초기화

            try {
                // 사전에 검토된 명령 템플릿만 해석한다. 변수는 타입과 화이트리스트 검증을 거쳐야 한다
                String command = resolveCommand(step, contextVars);
                // ......

                // Arthas 명령을 실행하고 소요 시간을 기록
                String result = executeStep(host, port, step, command);

                // jad 결과라면 디컴파일된 코드로 기록
                if ("jad".equals(step.getResultType())) {
                    decompiledCode = result;
                }

                // 결과에서 컨텍스트 변수를 추출해 이후 단계에서 사용
                extractContextVars(result, contextVars);
            } catch (Exception e) {
                // 핵심이 아닌 것으로 명시된 읽기 전용 단계만 실패 후 계속 진행을 허용
                // ......
            }
        }

        // 4. AI 분석
        String report = diagnosisAnalyzer.analyze(
                request.getSymptom(), allDiagnosticData.toString(), decompiledCode, skill);

        // 5. 보고서 저장(Markdown 보고서에서 근본 원인, 심각도 등 구조화된 필드를 추출)
        // ......

        // 6. 진단 기록 상태 갱신
        record.setStatus(DiagnosisStatus.COMPLETED.getCode());
        // ......
    } catch (Exception e) {
        failDiagnosis(record, e.getMessage());
    }
}
```

### Agent 인터랙션 화면 통합

AI가 코딩하는 동안 저는 Spring AI Alibaba 공식 문서를 살펴보다가 이미 만들어진 Agent Chat UI를 제공한다는 것을 알게 되었습니다. AI에게 프런트엔드 화면을 처음부터 생성하게 하느니 이 인터랙션 컴포넌트를 바로 통합해 SSE 스트리밍 출력 방식의 진단 경험을 구현하는 편이 낫다고 판단했습니다. 그래서 짧은 지시를 하나 내렸습니다.

```bash
Spring AI Alibaba 공식 문서(참고 링크 https://java2ai.com/docs/frameworks/studio/quick-start/)에 따라 Agent 에이전트 인터랙션 화면 개발을 진행해 주세요
```

문서 링크 하나와 한 문장만 줬는데도 AI가 스스로 공식 문서를 읽고 통합 단계를 이해해 화면 개발을 완료했습니다. 이것도 AI 지원 코딩의 실용적인 팁입니다. 이미 만들어진 컴포넌트를 통합하기만 하면 될 때는 요구사항을 자세히 설명하는 것보다 문서 링크를 바로 주는 편이 효율적인 경우가 많습니다.

![AI가 Agent Chat UI 화면 통합을 완료](https://oss.javaguide.cn/ai/coding/glm5.1-cc/agent-chat-ui-integration.png)

여기까지 로컬 데모에 필요한 주요 경로가 생성되었습니다. 아직 운영 환경에 바로 배포할 수 있는 진단 플랫폼은 아니며, 기능 테스트 외에도 앞서 언급한 보안 통제, 장애 주입, 부하 보호를 보완해야 합니다. 기본 흐름을 검증하기 위해 로컬에 CPU가 급증하는 테스트 API를 하나 띄웠습니다.

```java
@Slf4j
@RestController
public class TestController {
    @RequestMapping("cpu-100")
    public  void cpu() {
        while (true){
        }
    }
}
```

Agent 서비스를 기동하고 `http://localhost:{애플리케이션 포트}/chatui/index.html`에 접속해 채팅창에 `order-service 프로그램 CPU 급증, 원인 추적을 도와주세요`를 입력합니다. 이 로컬 통제 샘플에서 Agent는 먼저 Dashboard로 개요를 얻고, 스레드 스택을 바탕으로 코드를 찾은 뒤 `jad`로 디컴파일 결과를 출력하고, 마지막으로 진단 보고서를 생성했습니다. 보고서는 검토가 필요한 결론이므로 모델 출력만으로 운영 장애를 곧바로 처리해서는 안 됩니다.

![Agent 진단 결과 시연](https://oss.javaguide.cn/ai/coding/glm5.1-cc/agent-diagnosis-demo.png)

## 시나리오 2: 수백만 건 데이터에서의 슬로우 쿼리 개선

시나리오 1이 AI의 "0에서 1까지의 기획과 산출 능력"을 검증했다면, 시나리오 2는 또 다른 차원을 검증합니다. **어느 정도 복잡도가 있는 기존 코드베이스에서 AI가 기존 아키텍처를 정확히 이해하고, 문제를 찾아내고, 점진적 최적화를 완료할 수 있는가.**

### 문제 파악: 검색 API 응답 시간 18초

Spring Boot + MyBatis 기반의 주문 조회 서비스(glm-testing-service)이며, 핵심 비즈니스는 주문 조회와 분석을 중심으로 하고 4개의 API를 포함합니다.

| API | 경로 | 설명 |
| ------------ | ------------------------------ | ------------------------------------ |
| 사용자 주문 조회 | POST /api/orders/user | 사용자 ID로 주문 목록을 조회하며 상태 필터를 지원 |
| 주문 검색 | POST /api/orders/search | 기간 + 금액 + 상품 키워드로 주문 검색 |
| 카테고리 판매 통계 | GET /api/orders/category-stats | 주문 상태별로 각 카테고리의 판매 합계를 집계 |
| 복합 조건 필터링 | POST /api/orders/filter | 사용자 + 다중 상태 + 다중 카테고리 조합으로 필터링 |

데이터베이스에는 수백만 건의 테스트 데이터를 채워 넣었고, 해당 테이블 구조는 다음과 같습니다.

```sql
CREATE TABLE `orders` (
    `id`           BIGINT PRIMARY KEY AUTO_INCREMENT,
    `order_no`     VARCHAR(64)  NOT NULL,
    `user_id`      BIGINT       NOT NULL,
    `status`       TINYINT      NOT NULL DEFAULT 0,
    `total_amount` DECIMAL(10,2) NOT NULL,
    `product_name` VARCHAR(256) NOT NULL,
    `category`     VARCHAR(64)  NOT NULL,
    `create_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `update_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_order_no` (`order_no`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_status` (`status`),
    KEY `idx_category` (`category`),
    KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

프로젝트는 AOP 애스펙트로 각 API의 실행 시간을 자동 기록해 성능 병목을 빠르게 찾을 수 있게 합니다.

```java
@Around("controllerPointcut()")
public Object printExecutionTime(ProceedingJoinPoint joinPoint) throws Throwable {
    long startTime = System.currentTimeMillis();
    Object result = joinPoint.proceed();
    long costTime = System.currentTimeMillis() - startTime;
    log.info("[{}] {}.{} 소요 시간: {}ms", Thread.currentThread().getName(), className, methodName, costTime);
    return result;
}
```

데이터베이스에 수백만 건의 테스트 데이터를 채운 뒤 주문 검색 API에 부하 테스트를 했습니다. 이 API는 키워드 부분 일치 + 기간 + 금액 필터를 조합한 조회를 수행하며, 예를 들어 다음과 같은 검색 요청입니다.

```bash
curl -X POST http://localhost:8080/api/orders/search \
  -H "Content-Type: application/json" \
  -d '{"startTime": "2025-01-01", "endTime": "2026-12-31", "minAmount": 500, "productName": "블루투스", "pageNum": 1, "pageSize": 10}'
```

시스템 로그에 눈에 띄는 슬로우 쿼리 경고가 그대로 찍혔습니다.

```bash
[http-nio-8080-exec-1] OrderController.searchOrders 소요 시간: 18375ms
```

`LIKE '%블루투스%'`의 풀 테이블 스캔 때문에 API 응답 시간이 18초 가까이 걸렸고, 현재 비즈니스 API 구현의 성능으로는 운영 요구를 전혀 충족할 수 없습니다.

![검색 API 응답 시간 18초 테스트 결과](https://oss.javaguide.cn/ai/coding/glm5.1-cc/search-api-18s-result.png)

### 분석과 최적화 방안 설계

저는 시스템 로그의 슬로우 쿼리 경고를 그대로 AI에게 넘기고, 프로젝트의 기존 코드와 결합해 추론 분석과 최적화 방안 설계를 하게 했습니다.

```bash
시스템 로그에 기록된 "[http-nio-8080-exec-1] OrderController.searchOrders 소요 시간: 18375ms" 슬로우 쿼리 API 문제에 대해 주문 비즈니스를 전반적으로 분석하고 최적화 제안을 해 주세요.
```

AI는 대상 비즈니스 코드를 찾아내 SQL과 테이블 구조를 결합하여 인덱스 설계 관점에서 체계적인 해결 방안을 제시했습니다.

![AI가 제시한 슬로우 쿼리 해결 방안](https://oss.javaguide.cn/ai/coding/glm5.1-cc/slow-query-solution.png)

단계별 최적화 제안과 예상 효과도 함께 제시했습니다.

![AI가 제시한 단계별 최적화 제안](https://oss.javaguide.cn/ai/coding/glm5.1-cc/phased-optimization-suggestions.png)

방향에 문제가 없음을 확인한 뒤 저는 최종 최적화 지시를 내렸습니다.

```bash
프로젝트의 기존 기술 스택에 맞춰 슬로우 쿼리 모듈을 체계적으로 최적화해 주세요
```

AI는 각 API의 비즈니스 로직과 쿼리 세부 사항을 하나씩 정리했습니다. 최적화 단계는 아래에서 위로, 데이터베이스 수준에서 애플리케이션 수준으로 진행되었고, 방안은 다음 핵심 사항을 포함합니다.

**데이터베이스 수준** — AI가 제시한 5개의 후보 인덱스:

- 전문 검색 인덱스 `ft_product_name`(ngram 파서, 중국어 토큰 분리 지원)으로 `LIKE '%xxx%'` 풀 테이블 스캔을 대체
- 복합 인덱스 `idx_create_time_amount`로 기간, 금액 필터링과 정렬을 지원하도록 시도
- 후보 커버링 인덱스 `idx_search_covering`으로 COUNT 쿼리의 테이블 재조회를 줄이도록 시도
- 조합 인덱스 `idx_user_status_category`로 다중 조건 필터링을 최적화
- 커버링 인덱스 `idx_status_category_amount`로 카테고리 집계 통계를 최적화

```sql
ALTER TABLE `orders` ADD FULLTEXT INDEX `ft_product_name` (`product_name`) WITH PARSER ngram;
ALTER TABLE `orders` ADD INDEX `idx_create_time_amount` (`create_time` DESC, `total_amount`);
ALTER TABLE `orders` ADD INDEX `idx_search_covering` (`create_time`, `total_amount`, `product_name`);
ALTER TABLE `orders` ADD INDEX `idx_user_status_category` (`user_id`, `status`, `category`);
ALTER TABLE `orders` ADD INDEX `idx_status_category_amount` (`status`, `category`, `total_amount`);
```

**애플리케이션 수준** — SQL과 Service 계층을 함께 최적화:

- `LIKE '%xxx%'` 검색 의미를 `MATCH ... AGAINST` 전문 검색으로 이전
- 깊은 페이지네이션 시나리오에서는 지연 조인(Deferred Join)으로 자동 전환하여, 커버링 인덱스 서브쿼리로 기본 키를 먼저 찾은 뒤 테이블을 조회
- 필요할 때만 COUNT: 기본적으로 총 건수를 조회하지 않고, 프런트엔드에서 `needTotal=true`를 명시적으로 전달할 때만 실행

아래는 AI가 출력한 인덱스 최적화 방안입니다. 복합 인덱스가 유효한지는 최좌측 접두사, 필터 선택도, 정렬 방식, 옵티마이저의 선택에 달려 있고, 전문 검색 인덱스는 쓰기와 저장 비용도 늘립니다. DDL을 실행하기 전에 실제 SQL과 데이터 분포로 `EXPLAIN ANALYZE`를 실행하고, 기능이 겹치거나 이득이 부족한 인덱스는 삭제해야 합니다. [MySQL 다중 컬럼 인덱스](https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html)와 [ngram 전문 검색 인덱스](https://dev.mysql.com/doc/refman/8.4/en/fulltext-search-ngram.html) 문서를 참고하세요.

![AI가 출력한 인덱스 최적화 SQL 스크립트](https://oss.javaguide.cn/ai/coding/glm5.1-cc/index-optimization-sql.png)

코드 diff를 보면 AI가 기존 코드에서 `LIKE` 부분 일치 조회를 전문 검색으로 교체했습니다. 이는 투명한 성능 교체가 아닙니다. 토큰 분리, 불용어, 짧은 단어, 부분 문자열 일치, 기본 정렬이 모두 달라질 수 있습니다. 배포 전에 실제 검색 샘플로 중국어 토큰 분리, 짧은 단어, 특수 문자, 정렬 결과를 검수하고, 유지해야 하는 기존 의미에 대한 호환 경로를 설계해야 합니다.

![AI가 기존 코드에서 완성한 점진적 최적화](https://oss.javaguide.cn/ai/coding/glm5.1-cc/incremental-code-optimization.png)

깊은 페이지네이션 문제에 대해 AI는 현재의 수백만 건 데이터 규모에 맞춰 구체적인 페이지 임계값을 제시했습니다. offset이 1000을 넘으면 자동으로 지연 조인(Deferred Join) 조회로 전환하며, 얕은 페이지는 일반 조회를, 깊은 페이지는 커버링 인덱스 서브쿼리로 기본 키를 먼저 찾은 뒤 테이블을 조회합니다.

```java
/** 깊은 페이지네이션 임계값: offset이 이 값을 넘으면 자동으로 지연 조인 조회로 전환 */
private static final int DEEP_PAGE_THRESHOLD = 1000;

// 깊은 페이지(offset > 1000)는 지연 조인, 얕은 페이지는 일반 조회
boolean isDeepPage = offset > DEEP_PAGE_THRESHOLD;
List<Order> orders;
if (isDeepPage) {
    orders = orderMapper.searchOrdersDeepPage(...);
} else {
    orders = orderMapper.searchOrders(...);
}
```

`1000`은 이번에 생성된 초기 임계값일 뿐이며, 데이터가 수백만 건이라고 해서 합리적이라고 단정해서는 안 됩니다. 행 너비, 필터 선택도, 인덱스 커버리지, 정렬 방식, API의 SLO가 모두 변곡점에 영향을 줍니다. offset별로 따로 부하 테스트를 해서 스캔 행 수와 p95/p99를 관찰한 뒤 지연 조인으로 전환할지 정해야 합니다. 제품이 허용한다면 안정적인 정렬 키 기반의 커서 페이지네이션을 우선 검토하는 것이 보통 더 가치 있습니다.

![AI가 깊은 페이지네이션 시나리오에서 임계값에 따라 조회 전략을 자동 전환하도록 구현한 코드](https://oss.javaguide.cn/ai/coding/glm5.1-cc/deep-pagination-threshold-code.png)

모든 최적화가 끝난 뒤 AI는 각 API의 최적화 전후 비교를 포함한 최종 최적화 효과 요약을 출력했습니다.

![AI가 출력한 최종 최적화 효과 요약](https://oss.javaguide.cn/ai/coding/glm5.1-cc/optimization-summary.png)

### 최적화 효과 검증

개선을 마친 뒤 API를 다시 요청했을 때, 이 스크린샷에는 워밍업 이후 소요 시간이 300ms 미만으로 기록되었습니다. 기존의 18375ms와 비교하면 이번 요청은 약 60배 빨라졌습니다. 전후 스크린샷 한 장으로는 "안정적으로 300ms 미만"임을 증명할 수 없습니다. 재현 가능한 결론을 내려면 하드웨어, MySQL 버전과 설정, 데이터 분포, 캐시 콜드/핫 상태, 동시성, 샘플 수를 밝히고 p50/p95/p99와 오류율을 보고해야 합니다.

![최적화 후 API 응답 시간이 300ms 이내로 감소](https://oss.javaguide.cn/ai/coding/glm5.1-cc/optimized-api-300ms.png)

## 실전 정리

두 시나리오의 실전을 통해 Claude Code + 서드파티 모델 지원 코딩의 경험과 생각을 정리해 봅니다.

### AI 지원 코딩으로 할 수 있는 것

| 능력 차원 | 시나리오에서의 모습 | 설명 |
| ---------------- | --------------------------------------------------- | ---------------------------------------- |
| 요구사항에서 아키텍처까지의 기획 | 시나리오 1: 요구사항 설명을 주면 AI가 자율적으로 기술 선정과 아키텍처 설계를 완료 | 구상을 빠르게 검증하기에 적합하지만 방안은 여전히 사람의 검토가 필요 |
| 엔드 투 엔드 코딩 산출 | 시나리오 1: 9개 모듈, 46개 파일을 자율적으로 산출 | 골격 구성부터 비즈니스 로직까지, 반복적인 코딩 작업량을 줄임 |
| 기존 코드의 점진적 최적화 | 시나리오 2: 수백만 건 규모 프로젝트에서 슬로우 쿼리를 찾아 최적화 | 테이블 구조와 SQL을 결합해 단계별 최적화 방안을 제시할 수 있음 |
| 파라미터 후보 생성 | 시나리오 2: 데이터 규모에 맞춰 페이지 임계값 초깃값을 제시 | 임계값은 여전히 벤치마크와 실행 계획으로 검증해야 함 |

### 실전에서 주의할 점

**잘한 점**:

- **검토 자료를 빠르게 만듭니다**: 시나리오 1에서 모델이 기술 방안과 아키텍처 초안을 비교적 빠르게 생성해, 검토의 출발점으로 삼기에 적합했습니다.
- **다층적인 방안 출력**: 슬로우 쿼리 시나리오에서 데이터베이스 수준의 인덱스 최적화와 애플리케이션 수준의 SQL 리팩터링이 함께 진행되어 비교적 포괄적이었습니다.
- **테스트 가능한 파라미터 제시**: 시나리오 2에서 깊은 페이지네이션 임계값 초깃값을 제시했으므로, 이를 바탕으로 벤치마크 테스트를 설계할 수 있습니다.

**주의할 점**:

- **운영 환경의 안전은 별도로 설계해야 합니다**: Arthas 세션 흐름 자체는 공식 근거가 있으며, 정말로 빠뜨려서는 안 되는 것은 인증, 인스턴스와 명령 화이트리스트, 승인, Rate Limiting, 감사입니다.
- **긴 작업 경로에서 가끔 끊깁니다**: 복잡하고 지속적인 코딩 작업에서 AI가 후반부에 앞서의 설계 제약을 잊어버리는 경우가 있습니다. 복잡한 작업은 명확한 단계로 나누고 각 단계를 독립적으로 확인하는 것을 권합니다.
- **코드 스타일과 엔지니어링 규범**: 생성된 코드는 구조가 합리적이지만, 개인/팀의 기존 규범과 맞추려면 조율이 필요합니다. 시나리오 1에서도 일부 네이밍과 파일 구성은 수동으로 조정해야 했습니다.
- **방안 선택의 트레이드오프**: AI는 여러 방안을 제시하지만 트레이드오프를 대신 해 주지는 않습니다. 예를 들어 시나리오 2에서 전문 검색 인덱스와 ES 중 선택, 지연 조인과 커서 페이지네이션 중 선택은 비즈니스 상황에 따라 판단해야 합니다.

### Claude Code + 서드파티 모델 사용 제안

1. **요구사항 설명은 구체적으로**: 시나리오 1에서 완성된 요구사항 프롬프트가 아키텍처 방안의 품질을 직접 좌우했습니다. 모호한 요구사항은 모호한 방안만 낳습니다.
2. **단계별 확인**: 복잡한 프로젝트는 AI에게 처음부터 끝까지 한 번에 생성시키지 말고, 기술 선정 → 아키텍처 설계 → 코딩 구현의 각 단계를 독립적으로 검토하세요.
3. **핵심 결정은 사람이 통제**: 캐시 전략, 페이지네이션 방식 같은 아키텍처 수준의 선택은 비즈니스 상황에 따라 판단해야 하며, AI가 대신해 줄 수 없습니다.
4. **문서 링크를 잘 활용**: 이미 만들어진 컴포넌트를 통합해야 할 때(예: 시나리오 1의 Spring AI Alibaba)는 요구사항을 자세히 설명하는 것보다 문서 링크를 바로 주는 편이 효율적입니다.

## 마치며

Claude Code에 서드파티 모델을 연동한 뒤, Agent 모드에서의 컨텍스트 이해, 작업 분해, 코드 생성이 비교적 완결된 워크플로우를 이루었습니다. 두 시나리오를 진행해 보니 AI 지원 코딩은 확실히 "아이디어에서 코드까지"의 시간을 단축해 줍니다.

하지만 도구는 결국 도구입니다. 이 글의 두 시나리오를 돌아보면 다음과 같습니다.

- **시나리오 1의 JVM 지능형 진단 Agent**는 Arthas 세션 라이프사이클과 JVM 진단 방법론을 이해해야 하고, 운영 권한 경계를 분명히 설계하는 것이 더욱 중요합니다. 모델은 후보 단계를 생성할 뿐, 임의의 대상과 임의의 명령을 실행할 권한을 가져서는 안 됩니다.

- **시나리오 2의 슬로우 쿼리 개선**은 MySQL 인덱스 원리, 전문 검색 메커니즘, 깊은 페이지네이션 최적화 전략을 깊이 이해해야 AI가 제시한 최적화 방안이 내 비즈니스 상황에 맞는지 판단할 수 있습니다. 예컨대 전문 검색 인덱스는 쓰기가 잦은 상황에서 성능 손실을 가져올 수 있고, 지연 조인의 임계값은 실제 데이터 규모에 따라 조정해야 합니다.

AI 코딩 도구는 개발자의 작업 방식을 바꾸고 있습니다. "코드를 쓰는 사람"에서 "코드를 리뷰하는 사람"으로 말입니다. AI를 잘 쓰기 위한 전제는, AI보다 내가 지금 무엇을 하고 있는지 더 잘 아는 것입니다.

## 참고
