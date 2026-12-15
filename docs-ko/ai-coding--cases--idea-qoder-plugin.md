---
title: "IDEA + Qoder 플러그인 멀티 시나리오 실전: API 최적화와 코드 리팩터링"
description: 두 가지 실제 사례를 통해 IDEA와 Qoder 플러그인을 함께 사용했을 때 깊은 페이징 최적화, 레거시 코드 리팩터링 등의 시나리오에서 어떤 효과가 있는지 보여 주고, 실행자에서 지휘자로 바뀌는 작업 방식을 공유합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: Qoder,IDEA 플러그인,AI 코딩,AI 보조 개발,코드 리팩터링,깊은 페이징 최적화,JetBrains,스마트 코딩
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/cases/idea-qoder-plugin.md

안녕하세요, 샤오 G입니다. JetBrains IDE를 많이 쓰는 분이라면 이런 고민을 해 보셨을 겁니다. AI 보조 코딩을 쓰고 싶은데, Cursor, Trae, Qoder 같은 주요 도구는 대부분 VS Code 기반입니다. 갈아탈까요? JetBrains의 디버깅과 리팩터링 경험이 아쉽습니다. 안 갈아타면 AI가 주는 효율 이득을 놓치는 것 같습니다.

Claude Code, Gemini CLI 같은 터미널 도구가 좋지 않냐고 하실 수도 있습니다. 좋은 건 맞지만, 솔직히 CLI 방식에도 분명한 단점이 있습니다. 네이티브 UI 상호작용이 없어서 코드를 보거나 diff를 리뷰하기에 직관적이지 않습니다. vibe kanban, 1Code 같은 오픈소스 프로젝트로 어느 정도 보완할 수는 있지만, 복잡한 프로젝트를 다룰 때는 여전히 한계가 있습니다.

요즘 백엔드 개발자는 크게 네 진영으로 나뉩니다.

| 진영           | 도구 조합                                       | 특징                         |
| -------------- | ----------------------------------------------- | ---------------------------- |
| **CLI 파**     | Claude Code/Gemini CLI/Codex                    | 터미널 조작, 효율은 높지만 UI 상호작용이 약함 |
| **VS Code 파** | VS Code + 플러그인                              | 가볍고 유연하지만 기능이 제한적 |
| **혼합 파**    | CLI/AI 코딩 IDE(예: Cursor)로 작성 → JetBrains에서 검수 | AI 보조 + IDEA가 최후 방어선 |
| **일체 파**    | **JetBrains + Qoder 플러그인**                  | **몰입 유지, 창 하나로 해결** |

저는 현재 "혼합 사용 파"이고, Claude Code와 IDEA + Qoder 플러그인이 주된 조합입니다.

로직이 복잡한 프로젝트에서는 IDEA가 주는 통제감 덕분에 마음이 더 놓입니다.

이 글에서는 두 가지 실제 시나리오 사례를 통해 IDEA와 Qoder를 함께 썼을 때 실제 개발에서 어떤 효과가 있는지 살펴보고, 몇 가지 실용적인 팁도 공유합니다.

## Qoder JetBrains 플러그인 시작하기

### 설치와 설정

**1단계**: **Settings | Plugins**에서 **"qoder"**를 검색하고, Qoder - Agentic AI Coding Platform을 선택해 설치합니다.

![플러그인 설치 화면](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/plugin-install-interface.png)

**2단계**: 설치가 끝나면 Sign In을 클릭해 로그인하거나 가입합니다.

![로그인 화면](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/login-interface.png)

**3단계(선택)**: 기본 화면은 영어입니다. 중국어가 편하다면 오른쪽 위의 Plugin Settings를 클릭해 Display Language를 간체 중국어로 설정하면 됩니다.

![언어 설정 화면](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/language-settings-interface.png)

**4단계(선택)**: 데이터베이스 연결을 설정합니다. Qoder는 `@database` 컨텍스트를 지원해서 데이터베이스 테이블 구조를 바로 참조할 수 있습니다. 프로젝트와 관련된 데이터베이스를 미리 설정해 두는 것을 권장합니다.

MySQL을 예로 들면, 오른쪽의 Database 도구 창을 열고 **+** 버튼을 클릭한 뒤 **Data Source | MySQL**을 선택합니다.

![데이터 소스 추가](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/add-data-source.png)

연결 정보를 입력하고 테스트가 통과하면 OK를 클릭합니다.

![데이터베이스 설정 완료](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/database-config-complete.png)

여기까지 하면 사전 준비는 끝입니다.

### 작업 1: 주문 조회에서 오류가 자주 난다면? Qoder로 깊은 페이징 문제 파악하기

#### 배경 설명

이커머스 백오피스 시스템입니다. 운영 부서가 매달 경영 분석 리포트를 생성합니다. 데이터량이 많고(주문 테이블 1,000만 건 이상) 개발 일정도 빠듯해서 코드에 성능 위험 요소가 여러 개 있습니다.

운영 쪽에서 주문 조회에 오류가 자주 난다고 알려 왔고, 문제의 API를 찾아냈습니다.

```bash
curl -X POST http://localhost:8080/api/report/orders \
  -H "Content-Type: application/json" \
  -d '{"page": 1000000, "size": 10}'
```

전형적인 깊은 페이징 요청입니다. API 코드 로직은 다음과 같습니다.

```java
@Transactional(readOnly = true)
public OrderListResponse getOrderList(OrderListRequest request) {
    int pageNum = request.getPage() == null ? 1 : request.getPage();
    int pageSize = request.getSize() == null ? 10 : request.getSize();

    // 문제의 핵심: 깊은 페이징 조회
    Page<Order> pageParam = new Page<>(pageNum, pageSize);

    LambdaQueryWrapper<Order> wrapper = new LambdaQueryWrapper<>();
    if (request.getStatus() != null && !request.getStatus().isEmpty()) {
        wrapper.eq(Order::getStatus, request.getStatus());
    }
    if (request.getShopId() != null) {
        wrapper.eq(Order::getShopId, request.getShopId());
    }

    // 정렬 필드에 인덱스가 없으면 풀 테이블 스캔 발생 가능
    wrapper.orderByDesc(Order::getCreatedAt);

    // 깊은 페이징: LIMIT 9999990, 10
    IPage<Order> orderPage = orderMapper.selectPage(pageParam, wrapper);

    // 사용자, 상점 정보 연관 조회...
}
```

`page=1000000`이면 MySQL은 `LIMIT 9999990, 10`을 실행하는데, 앞의 1,000만 행을 스캔한 뒤 버려야 하므로 성능이 급격히 떨어집니다.

#### 전통적인 방식의 어려움

전통적인 절차대로라면 API 튜닝에는 다음 단계가 필요합니다.

1. 코드 로직을 읽고 정리
2. 코드 최적화 여지 분석
3. 로그와 함께 SQL 실행 계획 분석
4. 해결 방안 도출 및 적용
5. 회귀 테스트와 배포

코드와 SQL 실행 계획부터 회귀 테스트와 배포까지 이어서 파악해야 한다면, 이런 문제는 보통 SQL 한 줄을 고치는 것으로 끝나지 않습니다. 걸리는 시간은 프로젝트 숙련도, 데이터 규모, 검증 요구 사항에 따라 달라집니다.

#### Qoder 방식: 실행자에서 지휘자로

Qoder를 쓰기 시작한 뒤로는 작업 분해, 방안 리뷰, 결과 검수에 더 많은 시간을 씁니다.

생각을 정리해서 명확한 목표만 주면 됩니다.

```bash
주문 목록 조회 API에서 발생하는 "java.net.SocketTimeoutException: Read timed out" 타임아웃 문제에 대해, API 코드 로직과 데이터베이스 계층 양쪽에서 분석하고 해결 방안을 제시해 주세요.

API 정보: POST http://localhost:8080/api/report/orders
요청 파라미터: {"page": 1000000, "size": 10}

다음 관점에서 해결 방안을 제시해 주세요.
1. API 코드 로직에서 타임아웃을 유발할 수 있는 요인 분석
2. 데이터베이스 계층 문제 점검(인덱스, 쿼리 성능, 데이터량)
3. 구체적인 최적화 방안 제시
```

Qoder가 작업을 더 잘 수행하도록 데이터베이스 컨텍스트를 추가합니다.

1. **+Add Context** 버튼을 클릭
2. **@database**를 선택하고 해당 데이터베이스 Schema를 선택

![데이터베이스 컨텍스트 추가](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/add-database-context-1.png)

#### 문제 분석과 방안 도출

**코드 진입점과 후보 원인 찾기**

Qoder는 코드 진입점을 빠르게 찾아내고 깊은 페이징, 정렬 인덱스 등 후보 원인을 나열했습니다. 이 결론은 슬로우 쿼리 로그와 `EXPLAIN ANALYZE`로 반드시 검증해야 합니다.

![코드 분석 결과](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/code-analysis-result.png)

**독특한 점: 코드와 데이터베이스 통합 진단**

데이터베이스 Schema를 결합해서 Qoder가 종합 분석 리포트를 내놓았습니다. `@database`는 Qoder가 현재 제공하는 데이터베이스 컨텍스트 기능으로, 테이블 구조와 인덱스 정보를 보충하는 데 적합합니다. 다만 운영 환경의 실행 계획이나 실제 데이터 분포를 대신할 수는 없습니다.

![종합 분석 리포트](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/comprehensive-analysis-report.png)

**코드 계층 최적화**

Qoder는 세 가지 방안을 제시했습니다. 그중에는 지연 조인(Deferred Join) 쿼리도 있습니다. 서브쿼리에서 ID만 반환하고 커버링 인덱스를 이용해 빠르게 위치를 찾는 방식입니다.

![코드 최적화 방안](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/code-optimization-solution.png)

**눈여겨볼 방안**

페이징 조회의 전체 건수 계산에 대해서는 Qoder가 추정 방안도 제시했습니다. 기본 키 인덱스의 페이지 수와 페이지당 평균 행 수로 전체 건수를 추정하는 방식입니다. 근사치를 허용하는 시나리오에만 적합하며, 오차는 빈 공간, 페이지 채움률, 데이터 분포의 영향을 받습니다. 회계나 정산처럼 정확한 건수가 필요한 업무에는 그대로 쓰면 안 됩니다.

![데이터베이스 최적화 제안](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/database-optimization-suggestion.png)

#### 방안 적용과 검수

검토와 평가를 거쳐 지연 조인 + 인덱스 최적화 방안을 선택했습니다.

```bash
검토 및 평가 결과를 바탕으로 다음 최적화를 수행해 주세요.
1. 지연 조인 쿼리 전략을 적용해 깊은 페이징 조회 로직을 리팩터링
2. 인덱스 제안에 따라 최적화된 인덱스 구조를 생성
3. 핵심 기능을 커버하는 단위 테스트를 작성하고 성능 기준선을 수립
```

Qoder가 적용을 마친 뒤 `getOrderList` 메서드는 다음과 같이 바뀌었습니다.

- 운영 장애 사례를 반영해 최대 페이지 번호 설정과 로직 제한을 완료
- 서로 다른 전략으로 페이징 통계 조회와 목록 조회를 구현

스크린샷을 보면 리팩터링 후 네이밍과 메서드 분리가 더 깔끔해졌습니다. 팀 규칙을 온전히 충족하는지는 프로젝트 자체의 정적 분석과 Code Review로 확인해야 합니다.

![리팩터링 후 코드](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/refactored-code.png)

인덱스 스크립트는 IDE에서 바로 실행할 수 있어서, 전체 워크플로에서 창을 전환할 필요가 없습니다.

![인덱스 실행](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/index-execution.png)

**회귀 테스트**: Qoder가 코드 분기를 정리하고 시나리오별로 단위 테스트를 생성했습니다.

![단위 테스트](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/unit-test-1.png)

**부하 테스트 단계**: Qoder가 부하 테스트 코드를 생성하면서 JIT 워밍업을 추가했습니다. 워밍업은 콜드 스타트와 JIT 컴파일이 결과에 미치는 간섭을 줄여 줄 뿐, 테스트가 운영 환경에 가깝다는 뜻은 아닙니다. 최적화가 효과가 있는지 판단하려면 하드웨어, JDK와 GC, 데이터 분포, 캐시 상태, 동시성 모델, 표본 수, p95/p99 지연 시간도 기록해야 합니다.

![부하 테스트](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/stress-test.png)

마지막으로 Qoder는 기술 방안과 커뮤니케이션·보고 제안을 포함한 전체 작업 요약을 출력했습니다.

![작업 요약](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/work-summary.png)

커밋 창에서 Qoder를 클릭하면 현재 Diff를 바탕으로 커밋 메시지를 생성할 수 있습니다. 이번 시연에서는 컨텍스트를 입력하고 후보 변경 사항이 생성되기까지 약 10분이 걸렸습니다. 실행 계획 재검토, 부하 테스트, Code Review, 배포 후 검증은 이 시간에 포함되지 않습니다.

![커밋 메시지](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/commit-message.png)

### 작업 2: 레거시 환불 코드 파악하고 리팩터링하기

#### 배경: 아무도 건드리지 못하는 "조상 대대로 내려온 코드"

환불 모듈의 `applyRefund` 메서드는 **150줄이 넘고, 주석이 없으며, 매직 값이 곳곳에 있고, 중복 로직도 많습니다**. 여기에 새 요구 사항이 들어왔습니다. 새로운 리스크 관리 규칙으로, **72시간 이내에 완료되지 않은 주문이 있는 사용자는 환불을 신청할 수 없게** 해야 합니다.

**전통적인 방식의 어려움**:

- 코드 로직이 복잡해서 함부로 고치기 어렵다
- 새 규칙을 추가하면 전체 회귀 테스트가 필요하다
- 특성 테스트(Characterization Test) 보강, 리팩터링, 회귀 테스트까지 하려면 작업량은 보통 프로젝트 상황에 맞게 따로 산정해야 한다

#### 로직 파악: Agent가 조상 코드를 대신 읽게 하기

Qoder 뒤에 있는 모델의 컨텍스트 추론 능력과 Agent의 작업 계획·실행 능력을 활용하면, 비즈니스 기능을 읽고 리팩터링하는 작업을 맡길 수 있습니다.

```bash
간단한 데이터 흐름 예시와 함께 환불 신청의 전체 비즈니스 프로세스를 자세히 설명하고, 코드에 해당 주석을 보충해 주세요
```

Agent가 테이블 구조를 추측하는 일을 줄이기 위해 기존 Schema를 컨텍스트로 Qoder에 제공합니다. Schema는 데이터베이스 구조만 보충해 줄 뿐, 비즈니스 규칙에 대한 이해가 반드시 정확하다는 것까지 보장하지는 않습니다.

![데이터베이스 컨텍스트 추가](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/add-database-context-2.png)

작업을 받은 Qoder는 전체 개요부터 시작해 분기별로 하나씩 정리하며 주석을 다는 방식으로 작업을 수행했습니다.

![로직 파악 과정](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/logic-analysis-process.png)

주석이 달린 코드는 읽기 쉬워졌지만, 주석과 데이터 흐름은 여전히 원래 구현, 테스트, 기획 규칙과 하나씩 대조해야 합니다.

![주석이 달린 코드 예시](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/commented-code-example.png)

작업이 끝나자 Qoder는 API 로직과 특수 규칙을 깔끔하게 정리해 주었습니다.

![요약 정리](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/summary-conclusion.png)

#### 코드 리팩터링: 먼저 회귀 기준선 세우기

로직 파악이 끝난 뒤 두 번째 지시를 내려 기능 리팩터링과 회귀 테스트를 진행합니다.

```bash
팀 코딩 규칙에 따라, 그리고 《리팩터링: 기존 코드의 설계를 개선하는 방법》의 리팩터링 기법을 참고해서 환불 신청 기능 모듈을 체계적으로 리팩터링해 주세요. 리팩터링 전에 기존 동작에 대한 특성 테스트를 먼저 보강하고, 리팩터링 후에는 단위 테스트, 통합 테스트, 핵심 기능 테스트를 실행해 파악된 비즈니스 분기와 경계 조건을 커버해 주세요. 커버되지 않은 분기와 사람이 확인해야 하는 동작을 출력하고, 커버리지로 신구 구현의 동등성 검증을 대체해서는 안 됩니다.
```

이 과정에서 Qoder는 다음 작업을 차례로 수행했습니다.

1. 대상 파일 확인: 리팩터링할 코드 구간 찾기
2. 코드 문제 분석: 매직 값, 중복 코드, 지나치게 긴 메서드 등의 문제 지적
3. 체계적 리팩터링: 상수 생성, 중복 코드 추출, 도메인 모델링 설계, 책임 분리를 차례로 수행
4. 테스트 코드를 작성해 로직 회귀 검증

최종적으로 생성된 코드는 다음과 같습니다. Qoder는 기존 `RefundService`를 직접 수정하지 않고 `RefundServiceRefactored`를 새로 만들었습니다. 덕분에 신구 구현을 대조할 여지가 생겼지만, 클래스를 새로 만들었다는 사실만으로 "안전한 리팩터링"이 되는 것은 아닙니다. 호출 라우팅, 점진적 배포(Canary) 또는 기능 플래그를 분명히 하고, 같은 입력으로 신구 결과를 비교하며, 기존 구현을 언제 내릴지 정해 두어야 합니다. 그렇지 않으면 두 벌의 로직이 오랫동안 서로 어긋나기 쉽습니다.

```java
/**
 * 환불 신청 (리팩터링 후)
 */
@Transactional(rollbackFor = Exception.class)
public RefundResponse applyRefund(RefundApplyRequest request) {
    log.info("[환불 신청] 처리 시작: orderId={}, userId={}, amount={}",
            request.getOrderId(), request.getUserId(), request.getRefundAmount());

    // 1. 주문 조회 및 검증
    Order order = getAndValidateOrder(request.getOrderId(), request.getUserId());

    // 2. 환불 유형 판단 및 처리
    if (request.getOrderItemId() != null) {
        return processPartialRefund(request, order);   // 부분 환불
    } else {
        return processFullRefund(request, order);      // 전액 환불
    }
}

/**
 * 부분 환불 처리
 */
private RefundResponse processPartialRefund(RefundApplyRequest request, Order order) {
    log.info("[환불 신청] 부분 환불 처리: orderItemId={}", request.getOrderItemId());

    // 주문 상세 조회 및 검증
    OrderItem orderItem = orderItemMapper.selectById(request.getOrderItemId());
    refundValidator.validateOrderItemBelongsToOrder(orderItem, order.getId());

    // 환불 수량과 금액 검증
    Integer refundQuantity = getRefundQuantity(request.getQuantity());
    refundValidator.validateRefundQuantity(refundQuantity, orderItem.getRefundableQuantity());
    BigDecimal itemRefundableAmount = refundCalculator.calculateItemRefundableAmount(orderItem, refundQuantity);
    refundValidator.validateRefundAmount(request.getRefundAmount(), itemRefundableAmount);

    // 리스크 관리 검사 실행 + 환불 기록 생성
    performRiskCheck(order, request.getRefundAmount(), request.getUserId());
    Refund refund = createRefundRecord(request, order, refundQuantity);

    log.info("[환불 신청] 부분 환불 성공: refundId={}", refund.getId());
    return RefundResponse.success(refund.getId());
}
```

**리팩터링 하이라이트**:

| 하이라이트   | 설명                                                     |
| ------------ | -------------------------------------------------------- |
| **메서드 분리** | 메인 메서드는 15줄뿐이며, 부분 환불/전액 환불 로직이 분리됨 |
| **책임 분리** | `refundValidator`, `refundCalculator`가 검증과 계산을 독립적으로 처리 |
| **명확한 주석** | 각 단계마다 해당 설명이 있음                           |
| **로그 규칙** | [ ]로 핵심 지점을 표시해 추적하기 쉬움                   |
| **예외 처리** | 체크 예외에도 트랜잭션 롤백 정책을 설정                  |

여기서 단위 테스트 리포트는 분기 커버리지가 약 80%라고 보여 줍니다. 일부 경로가 실행되었다는 것은 알 수 있지만, 리팩터링 전후 동작이 완전히 같다는 증거는 되지 못합니다. 금액, 상태 전이, 동시 요청, 외부 의존성 실패 같은 핵심 경로는 특성 테스트, 통합 테스트, 또는 신구 결과 대조가 추가로 필요합니다.

![단위 테스트 검수](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/unit-test-verification.png)

#### 기능 반복: 지시 한 줄로 규칙 반영

구조 조정과 회귀 기준선 구축이 끝나면, 리스크 관리 로직 `validateRiskMaxAmount`를 찾아 Qoder에 마지막 지시를 내릴 수 있습니다.

```bash
리스크 관리 시스템에 환불 제한 규칙을 하나 추가해 주세요. 사용자가 최근 72시간(3일) 이내에 완료되지 않은 상태의 주문 기록이 하나라도 있으면, 시스템이 해당 사용자가 제출한 환불 신청을 자동으로 거부해야 합니다.
```

해당 구현 코드는 다음과 같습니다. 기존 로직을 정리한 뒤에는 단일 책임의 검증 프레임워크와 이에 맞는 단위 테스트가 이미 갖춰져 있어서, 이후의 점진적 반복 작업과 회귀 검증도 다루기 쉬워졌음을 알 수 있습니다.

![기능 반복 구현](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/feature-iteration-implementation.png)

#### 메모리 축적: 쓸수록 내 코딩 습관을 이해한다

작업을 마친 뒤 Qoder는 이 프로젝트에 대한 메모리를 형성했습니다. Memory는 현재 공식 기능이지만, 이후 작업에서 실제로 효과를 내는지는 메모리가 제대로 저장되고, 제대로 불러와지며, 현재 상태와 충돌하지 않는지에 달려 있습니다.

- **프로젝트 특성 메모리**: 지연 조인 쿼리가 커서 페이징보다 낫다, API 최적화에는 성능 테스트가 함께 필요하다
- **코딩 규칙 메모리**: 《알리바바 Java 개발 매뉴얼》(중국어 도서)을 따른다, BigDecimal은 `compareTo`로 비교한다
- **비즈니스 규칙 메모리**: 환불 리스크 관리 규칙(72시간 이내 미완료 주문 차단, 건당 금액 상한 등)

이번 시연에서는 환불 규칙과 코딩 컨벤션이 메모리 목록에 기록되었습니다. 이후 사용할 때도 불러온 내용을 검토하고, 효력을 잃은 규칙은 제때 정리해야 합니다.

![메모리 축적](https://oss.javaguide.cn/github/javaguide/ai/coding/qoder/idea-plugin/memory-accumulation.png)

## 역량 분석: 이 예시에서 Qoder가 한 일

위의 두 가지 사례를 통해 Qoder가 실제 개발 workflow에서 어떤 역할을 했는지 분해해 보겠습니다.

### 1. 프로젝트 인식과 컨텍스트 이해

대규모 프로젝트에 대한 Qoder의 이해 능력은 다음과 같습니다.

- **데이터베이스 Schema 인식**: 작업 1에서 Qoder는 `@database` 컨텍스트를 활용해 주문 테이블 구조와 기존 인덱스를 분석하고 후보 인덱스 방안을 제시했습니다. 채택 여부는 전체 SQL, 선택도, 실행 계획을 보고 판단해야 합니다.

- **코드 로직 추적**: 작업 2에서 주석이 없고 긴 환불 코드를 만난 Qoder는 정적 분석으로 비즈니스 흐름을 정리했습니다. 주문 검증 → 금액 계산 → 리스크 관리 검사 → 데이터 영속화 순서이며, 중복 코드와 매직 값 같은 코드 스멜도 짚어 냈습니다.

- **파일 간 연관 파악**: Qoder는 작업에 필요한 연관 파일을 자동으로 파악합니다. 예를 들어 `RefundService`에서 `OrderMapper`, `RefundValidator` 같은 의존 컴포넌트까지 자동으로 따라가므로 컨텍스트를 수동으로 추가할 필요가 없습니다.

### 2. 엔드 투 엔드 작업 수행 능력

Qoder는 코드 자동 완성에 그치지 않고, 이 예시에서는 분석, 변경, 테스트 생성에도 참여했습니다.

| 능력 차원    | 이 글에서 관찰된 모습           | 여전히 사람이 검증해야 할 부분     |
| ------------ | ------------------------------- | ---------------------------------- |
| **프로젝트 인식** | 데이터베이스 Schema, 코드 의존 관계 분석 | SQL 실행 계획, 데이터 분포, 비즈니스 규칙 |
| **작업 수행** | 분석, 설계, 코딩, 테스트 생성에 참여 | 테스트의 유효성, 코드 리뷰, 배포 검증 |
| **리팩터링 보조** | 기존 구현을 유지하고 새 구현을 생성 | 라우팅 전환, 신구 대조, 기존 코드 제거 |
| **프로젝트 메모리** | 프로젝트 규칙과 일부 비즈니스 규칙 저장 | 메모리 호출이 정확한지, 내용이 여전히 유효한지 |

### 3. 점진적 리팩터링과 증분 반복

작업 2는 기존 구현을 유지한 채 새 구현을 생성했으므로, 이를 점진적 마이그레이션의 출발점으로 삼을 수 있습니다.

- **증분식 리팩터링**: Qoder는 기존 `RefundService`를 직접 수정하지 않고 새로운 `RefundServiceRefactored` 클래스를 만들었습니다. 이런 방식은 마이그레이션 계획이 보완되어야만 다음과 같은 가치가 있습니다.

  - 기존 구현을 유지해 동작을 대조
  - 기능 플래그나 점진적 배포 라우팅으로 단계적으로 전환
  - 검증이 끝나면 기존 구현을 삭제해 두 벌의 로직이 오래 공존하는 것을 방지

- **책임 분리**: Qoder는 단일 책임 원칙(SRP)에 따라 뒤섞여 있던 검증 로직, 금액 계산, 번호 생성을 독립 컴포넌트로 분리했습니다.

  - `RefundValidator`: 비즈니스 검증 통합
  - `RefundCalculator`: 금액 계산 로직
  - `RefundNoGenerator`: 환불 번호 생성

- **트랜잭션 경계**: `rollbackFor = Exception.class`는 메서드가 Spring 프록시를 통해 호출되고, 예외가 계속 던져지며, 리소스가 같은 트랜잭션에 참여할 때만 효력이 있습니다. 자기 호출, 예외를 잡아서 삼키는 경우, 서비스 간 작업은 별도로 처리해야 합니다.

### 4. 메모리 인식과 지속적 학습

이런 메모리는 이후 상호작용에서 불러올 수 있습니다. 비즈니스 규칙이 얽힌 경우에는 공식 규칙을 리뷰 가능하고 버전 관리되는 프로젝트 문서에 두고, Memory는 보조 컨텍스트로만 쓰기를 권장합니다.

## 정리

Qoder JetBrains 플러그인은 백엔드 개발자에게 새로운 작업 방식을 제공합니다. **JetBrains IDE를 쓰던 습관은 그대로 유지하면서, AI Agent의 추론 분석과 코드 구현 능력을 활용하는 것**입니다.

두 사례를 돌아보면 다음과 같습니다.

| 관점     | Qoder가 줄 수 있는 도움  | 생략할 수 없는 엔지니어링 절차 |
| -------- | ------------------------ | ---------------------------- |
| **분석** | 코드 검색, Schema 연관   | 로그, 실행 계획, 비즈니스 규칙 대조 |
| **변경** | 후보 구현과 테스트 생성  | Code Review, 신구 동작 대조  |
| **경험** | IDEA 안에서 대부분의 상호작용 완료 | 실제 환경 부하 테스트, 점진적 배포, 배포 후 관찰 |
| **축적** | 일부 프로젝트 메모리 저장 | 규칙 버전 관리와 만료된 내용 정리 |

## 마치며

지금의 기술 환경은 건물을 짓는 일과 비슷합니다. AI와 새로운 프레임워크가 비계를 엄청나게 빨리 세워 주고, Qoder 같은 플러그인은 익숙한 IDE 환경 안에서 창을 전환해 흐름을 끊지 않고도 이 모든 것을 할 수 있게 해 줍니다. 하지만 밑바탕의 원리 지식과 소프트웨어 아키텍처 설계 사고가 없다면, AI가 기능 구현을 도와주더라도 시스템의 납품 품질은 통제할 수 없습니다.

이 글의 두 사례를 돌아보겠습니다.

- **작업 1의 지연 조인 쿼리**: 데이터베이스 인덱스 원리를 이해해야 Qoder가 제시한 방안이 합리적인지 판단할 수 있습니다.

- **작업 2의 코드 리팩터링**: 《리팩터링: 기존 코드의 설계를 개선하는 방법》과 《알리바바 Java 개발 매뉴얼》(중국어 도서)에 나오는 SRP, DRY 등의 원칙에 익숙해야 Qoder가 리팩터링한 품질을 정확하게 평가할 수 있습니다.

- **성능 벤치마크의 JIT 워밍업**: 벤치마크에서 간섭 요인 일부만 해결할 수 있습니다. JVM, 데이터, 부하 모델을 모르면 결과는 여전히 왜곡될 수 있습니다.

- **방안 선택과 트레이드오프**: 비즈니스 시나리오와 기술적 한계를 파악하는 일입니다. 예를 들어 커서 페이징 대신 지연 조인 쿼리를 선택한 것은 커서 페이징이 사용자 경험에 영향을 주기 때문입니다. 이런 판단은 AI가 대신해 줄 수 없습니다.

Qoder로 이런 작업을 처리할 때 드리고 싶은 조언은 세 가지입니다.

1. **밑바탕 원리 공부를 계속하세요**: 데이터베이스 인덱스, JVM 메모리 모델, 동시성 프로그래밍 원리 같은 "기초" 지식은 AI 때문에 가치가 떨어지지 않습니다.

2. **고전 도서를 읽으세요**: 《리팩터링》, 《디자인 패턴》, 《고성능 MySQL》, 《자바 가상 머신 심층 이해》(중국어 도서) 같은 고전은 AI 출력물의 품질을 판단하는 "잣대"를 세우는 데 도움이 됩니다.

3. **아키텍처 사고를 기르세요**: 아낀 시간을 시스템 아키텍처와 비즈니스 본질에 대한 고민에 투자하세요.

주로 JetBrains IDE를 쓴다면 Qoder 플러그인을 대안 중 하나로 고려해 볼 만합니다. 에디터를 전환하는 일은 줄여 주지만, 최종 납품 품질은 여전히 실행 계획, 테스트, 리뷰, 배포 검증에 달려 있습니다.
