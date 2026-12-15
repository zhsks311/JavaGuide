---
title: "MiniMax M3 + Claude Code 실전: Redis 장애 추적, SCAN 알고리즘 재구현, 모니터링 대시보드 구축"
description: MiniMax M3를 Claude Code에 연동해 운영 환경 Redis SCAN 장애 추적과 서비스 저하(Fallback) 처리, SCAN 커서 알고리즘의 C에서 Go로의 다른 언어 재구현, 프런트엔드·백엔드 Redis 모니터링 대시보드 구축이라는 세 가지 실전 사례를 수행합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: MiniMax M3,Claude Code,AI 코딩,Redis SCAN,장애 추적,모니터링 대시보드,다른 언어 재구현,Agent Coding,cc-switch
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/cases/cc-m3.md

안녕하세요, 샤오 G입니다. MiniMax M3가 며칠 전에 출시되었고, 많은 분들이 바로 써 보시고 반응도 대체로 좋았습니다. 직접 실측해 달라는 댓글도 꽤 많이 남겨 주셨습니다.

테스트하기 싫었던 것이 아니라, 며칠 전에는 정말 바빴습니다. 가을 채용 시즌 전에 JavaGuide를 한 차례 손보려고 했는데, 이는 매년 하는 일입니다.

![MiniMax M3 실측을 바라는 독자 댓글](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/image-20260604122811898.png)

MiniMax 공식 소개에 따르면 M3는 1M 컨텍스트, 네이티브 멀티모달, 최첨단 Coding 능력을 동시에 제공하는 첫 오픈 웨이트 모델입니다. 이는 제조사가 제품을 포지셔닝한 것이며, 특정 코드베이스에 적합한지는 여전히 작업으로 검증해야 합니다.

공식 발표된 벤치마크 결과는 SWE-Bench Pro 59.0%, Terminal-Bench 2.1 66.0%, MCP Atlas 74.2%입니다. 이 수치들은 지정된 평가 세트와 평가 설정에 대한 것이며, 이 글에서 독립적으로 재측정한 결과가 아닙니다.

![MiniMax M3 공식 능력 소개: Coding Frontier/SOTA + 1M 컨텍스트 + 네이티브 멀티모달](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/HJsWydIbIAAFAZL.jpeg)

저는 이 모델이 실제 엔지니어링에 들어갔을 때의 성능에 더 관심이 있습니다.

그래서 과거에 겪었던 운영 장애로 검증해 보았습니다. 알려진 현상은 비즈니스 피크 시간대 직전에 프런트 요청이 영향을 받았다는 것이고, 추적 단서는 백그라운드 비동기 작업 안의 완전한 Redis `SCAN` 루프를 가리킵니다. 이것이 연결을 오래 점유해서 주된 원인이 되었는지는 모니터링과 재현을 통한 검증이 더 필요합니다.

이 사례는 복잡한 비즈니스 경로의 추론과 전반적 진단을 포함합니다. 또한 장애 원인 파악과 수습을 마친 뒤에는 M3로 Redis 소스 코드(C)를 Go로 기능 재구현해 보고, 프런트엔드·백엔드 Redis 모니터링 대시보드를 구축해서, 이종 언어 리팩터링과 전 구간 산출이라는 두 가지 측면에서 계속 관찰해 보겠습니다.

글은 세 가지 작업으로 전개됩니다.

1. 장애 추적
2. 저수준 재구현
3. 모니터링 도입

## 준비 작업

샤오 G는 평소 Claude Code로 개발하며 cc-switch로 모델을 통합 관리합니다. 아래는 MiniMax M3 설정 단계입니다. 먼저 cc-switch를 열고 플러스 버튼을 눌러 모델 설정을 추가합니다.

![cc-switch에서 플러스를 눌러 모델 설정 추가](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/cc-switch-add-model.png)

MiniMax M3를 선택하고 자신의 key를 api key 항목에 입력합니다.

![MiniMax M3를 선택하고 API Key 입력](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/cc-switch-select-minimax-m3.png)

마지막으로 모델 목록 가져오기를 눌러 모델 설정을 마칩니다. 제 경우 주 모델을 바로 MiniMax M3로 설정했습니다.

![모델 목록을 가져오고 주 모델을 MiniMax M3로 설정](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/cc-switch-set-main-model.png)

설정을 마친 뒤 Claude Code를 열어 대화 패널에서 현재 모델이 적용되었는지 확인합니다.

![Claude Code에서 MiniMax M3 모델이 적용되었는지 확인](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/claude-code-verify-model.png)

## 장애 추적: 애플리케이션 계층의 SCAN 루프를 둘러싼 성능 문제 검증

첫 번째 사례는 제가 과거에 겪은 운영 장애를 재현한 것입니다. 이해 부담을 줄이기 위해 여기서는 전형적인 이커머스 시나리오로 재구성했습니다. 대규모 프로모션 기간에 "미결제 주문 자동 취소" 비동기 작업이 돌아가고 있고, 동시에 많은 사용자가 상품을 둘러보고 있습니다. 어느 순간 페이지 전반에서 타임아웃이 발생합니다. 판매량, 재고, 조회수, 찜 등 모든 핫 데이터가 로딩되지 않습니다.

![대규모 프로모션 기간 중 페이지 전반의 타임아웃, 상품 핫 데이터 로딩 실패](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/ecommerce-page-timeout.png)

이런 복잡한 비즈니스 경로에 대한 MiniMax M3의 추적 능력을 평가하기 위해, 시스템 증상 스크린샷(Claude Code에서는 Ctrl+V로 스크린샷을 붙여넣을 수 있고, Windows에서는 Alt+V)과 오류 설명을 함께 제출했습니다.

![장애 증상 스크린샷과 오류 설명을 M3에 함께 제출](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/submit-error-to-m3.png)

잠시 분석한 뒤 MiniMax M3는 문제를 백그라운드 작업의 완전한 `SCAN` 루프로 좁혔습니다. 처음에는 원인을 "SCAN이 Redis 서버를 블로킹한다"고 요약했는데, 이는 정확하지 않습니다. `SCAN`은 1회 호출이 증분 반복이며, 설계 목적이 바로 `KEYS` 같은 장시간 블로킹을 피하는 것입니다. 실제로 점검해야 할 것은 루프 횟수, `COUNT`, Keyspace 크기, 1회 호출 지연, 그리고 애플리케이션이 연결을 오래 점유하는지 여부입니다.

![M3가 찾은 근본 원인: SCAN 작업이 Redis를 블로킹하여 읽기/쓰기 대기를 유발](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/m3-root-cause-scan-blocking.png)

비즈니스 경로를 더 확인하기 위해 MiniMax M3에게 ASCII 그림으로 장애 과정을 그려 달라고 요청했습니다. 그림은 미결제 주문 작업이 `SCAN` 루프로 진입한 뒤 커넥션 풀의 사용 가능한 연결이 줄고 페이지 요청이 대기하는 과정을 보여줍니다. 여기서 "Keyspace 순회가 메인 스레드를 블로킹한다"는 것은 `SCAN`의 고정된 동작이 아니라 검증이 필요한 가설로 이해해야 합니다.

![M3가 그린 장애 전파 경로 ASCII 그림: SCAN 발생부터 페이지 타임아웃까지의 엔드 투 엔드 인과 체인](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/fault-chain-ascii-diagram.png)

이어서 M3는 데이터 구조 조정, 원자적 연산, 서비스 저하(Fallback), 모니터링의 네 가지 제안을 내놓았습니다.

![M3가 데이터 구조, 원자성, 서비스 저하, 모니터링 네 측면에서 동시에 제시한 수정 제안](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/m3-four-dimension-fix.png)

영향을 받은 비즈니스 API에 대해 M3는 직렬로 실행되던 Redis 명령을 하나의 원자적 연산으로 최적화하고, 극단적인 경우의 영향 범위를 통제하기 위한 서비스 저하 전략을 덧붙였습니다.

![직렬 Redis 명령을 하나의 원자적 연산으로 최적화하고 서비스 저하 전략을 덧붙임](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/atomic-operation-optimization.png)

엔지니어링 측면에서 M3는 모니터링 계측 제안도 내놓았고, 200ms를 예시 알림 값으로 제시했습니다. 이 숫자를 "사람이 체감하는 멈춤"으로 증명할 수는 없습니다. Redis 백그라운드 작업의 임계값은 API의 SLO, 커넥션 풀 용량, 작업 빈도, 과거 분위수 지연을 바탕으로 정해야 합니다.

![모니터링 계측 제안과 알림 임계값: SCAN 작업 레드라인을 200ms로 설정](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/monitoring-alert-thresholds.png)

다음은 이번 수정의 diff입니다.

![수정 코드의 diff. M3는 구현에 서비스 저하와 모니터링의 설계 철학을 반영했습니다](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/fix-code-diff.png)

아래는 핵심 서비스 저하 코드입니다. M3는 동시성 원자 클래스로 일부 동시성 상태를 처리했지만, 이것은 해당 변수나 단일 연산의 원자성만 보장할 뿐이며 Redis, 로컬 캐시, 데이터베이스 원본 조회로 이루어진 전체 경로가 스레드 안전하거나 일관적이라는 것을 증명하지는 않습니다. 캐시 스탬피드, 중복 원본 조회, 오래된 값 덮어쓰기는 동기화 프로토콜, Rate Limiting, 동시성 테스트로 계속 검증해야 합니다.

![핵심 서비스 저하 코드: 동시성 원자 클래스로 다단계 캐시 연산의 스레드 안전성 확보](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/degradation-code-atomic.png)

M3는 정상 서비스 저하, 예외 복구, 동시성 경합을 포괄하는 테스트도 함께 생성했습니다. 스크린샷에는 관련 테스트 케이스가 컴파일을 통과하고 단위 테스트가 모두 통과한 것으로 나옵니다. "100% 로직 커버리지"는 집계된 코드의 커버리지일 뿐, 모든 장애 시나리오가 검증되었다는 증거는 아닙니다.

![M3가 덧붙인 테스트 케이스: 정상 서비스 저하, 예외 복구, 동시성 경합을 포괄하며 컴파일 통과, 단위 테스트 전체 통과](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/test-cases-all-pass.png)

## 저수준 파고들기: Redis SCAN 커서 알고리즘을 재구현하며 rev 이진 반전 이해하기

최근 Google의 기술 디렉터 Addy Osmani는 「Don't Outsource the Learning」이라는 글에서 경계할 만한 현상을 제기했습니다. AI에게 코드를 쓰게 하고 자신은 학습을 건너뛰기가 너무 쉽다는 것입니다. 오류는 고쳐지지만 내 멘탈 모델은 발전하지 않습니다. 그는 Anthropic의 무작위 실험을 인용했습니다. 새 라이브러리를 배우는 같은 조건에서 AI 지원 그룹은 작업 완료 속도가 수동 그룹과 비슷했지만, 이후 이해도 테스트 점수는 50%에 그쳐 수동 그룹의 67%보다 크게 낮았습니다. 흥미롭게도 AI 그룹 내부에서도 차이가 있었는데, AI에게 개념 질문을 한 엔지니어는 65%를 넘었고 코드를 그대로 복사해 붙여넣은 엔지니어는 40%에 못 미쳤습니다. Osmani의 결론은, 도구는 당신 대신 학습해 주지 않으며 차이는 사용 방식에 있다는 것입니다.

![Addy Osmani 「Don't Outsource the Learning」 핵심 관점: 도구는 당신 대신 학습해 주지 않으며, 차이는 사용 방식에 있다](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/addy-osmani-dont-outsource-learning.png)

이번 사고로 돌아가 보겠습니다. 장애 추적과 서비스 저하를 통한 수습은 첫걸음이지만, `SCAN`이 dict를 어떻게 순회하는지, `COUNT`의 진짜 의미가 무엇인지, rev 이진 반전이 커서를 어떻게 전진시키는지 이해하려면 문서와 소스 코드를 더 읽어야 합니다. 공식 문서는 `COUNT`가 작업량에 대한 힌트일 뿐이라고 이미 설명하고 있고, 소스 코드는 특정 버전이 어떻게 구현했는지를 설명해 줍니다. 저는 MiniMax M3의 도움으로 `SCAN`의 핵심 알고리즘을 재구현하고, 그 결과를 친구 sharkchili가 관리하는 mini-redis 학습 프로젝트에 넣어 검증했습니다.

충분한 컨텍스트를 제공하기 위해 Redis SCAN 관련 소스 파일을 add-dir로 mini-redis 프로젝트에 바로 넘겼습니다.

![add-dir로 Redis SCAN 관련 소스 파일을 mini-redis 프로젝트에 전달](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/add-dir-redis-source.png)

그런 다음 요구사항을 바로 입력했습니다. M3는 전달된 Redis 소스를 훑어본 뒤 이것이 긴 작업이라고 판단하고, plan-with-files 스킬을 호출해 작업을 분해하고 계획했습니다.

![M3가 자율적으로 plan-with-files 스킬을 호출하여 작업 분해와 계획 수행](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/m3-plan-with-files-skill.png)

계획을 마친 뒤 M3는 먼저 확인 질문을 했습니다. 첫 번째는 요구사항 범위 확인이며, 저는 SCAN 명령 재구현을 선택했습니다.

![M3가 먼저 요구사항 확인 질문을 던져 SCAN 명령 재구현 범위를 확인](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/m3-clarify-requirements.png)

두 번째는 알고리즘 선택입니다. M3는 mini-redis가 Go 기본 map을 직접 쓰지 않고 Redis의 dict 데이터 구조를 이미 재구현해 둔 것을 발견하고, 기존 dict 위에 커서 전진을 재구현하도록 제안했습니다. 이렇게 하면 Redis 알고리즘의 주요 동작과 학습 가치를 유지할 수 있습니다. 해시 버킷 순서, 메모리 지역성, 성능이 같은지는 Go 구현의 데이터 배치와 런타임에 달려 있으므로 데이터 구조 이름만으로 단정할 수 없습니다.

![M3는 Go map을 새로 쓰지 않고 기존 dict를 기반으로 Redis SCAN 커서 구현을 완전하게 재구현하도록 추천](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/algorithm-selection-dict-vs-map.png)

여러 차례의 상호작용과 확인을 거쳐 다음과 같은 계획이 나왔습니다.

![여러 차례 확인을 거친 최종 재구현 계획](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/final-replication-plan.png)

방안이 정렬된 뒤 M3는 아래에서 위로 계층별로 함수를 구현했습니다. 먼저 dict 순회의 기본 틀을 세우고, 이어 커서 전진과 파라미터 파싱을 연결한 다음, 마지막으로 프로젝트 README의 계획표를 갱신했습니다.

![M3가 아래에서 위로 계층별로 함수를 구현하고 프로젝트 README 계획표를 먼저 갱신](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/m3-bottom-up-implementation.png)

최종 산출 코드 구조는 다음과 같습니다. SCAN 구현은 match, count 파라미터 파싱과 커서 루프 로직을 포괄합니다.

![M3가 생성한 SCAN 구현 코드 구조: match, count 파라미터 파싱과 커서 루프 로직 포함](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/scan-implementation-code.png)

이번 재구현과 코드 주석을 통해 `SCAN`의 구현 세부 사항 하나를 확인했습니다. 현재 Redis 소스는 `scanGenericCommand`에서 `count × 10`을 최대 반복 횟수로 설정해, 희소 해시 테이블에서 1회 호출의 작업량을 제한합니다. 이것은 "실제로 순회하는 버킷 수를 열 배로 고정 확대한다"는 뜻이 아니며, `COUNT`개의 반환값을 채운다는 보장도 아닙니다.

![dictScan이 실제 순회 버킷 수를 count × 10으로 확대하는 세부 사항](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/dict-scan-count-detail.png)

주목할 만한 세부 사항이 하나 있습니다. Go 언어에서 `^`는 XOR(배타적 논리합)과 비트 NOT(비트 반전) 두 가지 의미를 모두 맡지만, C 언어에서는 각각 `^`와 `~`입니다. rev 알고리즘은 이진 반전 연산을 많이 포함하므로, 매 단계에서 "특정 비트를 반전"하는 것과 "이진수 전체를 반전"하는 것을 정확히 구분해야 합니다. 의미를 한 단계만 혼동해도 커서 전진이 전부 어긋납니다. 이 부분은 중점적으로 Review하여 M3가 `~`를 `^`로 기계적으로 치환하지 않았는지 확인해야 합니다.

![M3가 rev 알고리즘을 직접 작성하면서 Go 언어의 ^ 연산자가 갖는 XOR와 비트 반전 두 가지 의미를 정확히 구분](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/go-xor-not-semantics.png)

이런 구현 품질을 바탕으로 컴파일과 단위 테스트가 모두 한 번에 통과했습니다.

![SCAN 재구현 코드의 컴파일과 단위 테스트가 모두 한 번에 통과](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/scan-test-pass.png)

## 배운 것 활용하기: 경량 Redis 모니터링 대시보드 구축

수습과 회고를 마친 뒤에는 기존 아키텍처에 모니터링 기능을 보강해, 이후 Redis 운영 상태를 실시간으로 관찰하고 문제가 재발했을 때 빠르게 원인을 찾고 수습할 수 있도록 해야 합니다.

이 단계에서는 기존 프로젝트를 새 프로젝트의 컨텍스트로 전달해 M3가 처음부터 시각화된 Redis 모니터링 대시보드를 설계하고 구현하게 하여, 프런트엔드·백엔드 전 구간 산출에서 어떤 성능을 보이는지 살펴봤습니다.

![기존 프로젝트를 새 프로젝트의 컨텍스트로 전달하여 M3가 처음부터 Redis 모니터링 대시보드를 설계하게 함](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/build-redis-monitor.png)

간단한 질문 확인을 거친 뒤 M3는 모니터링 시스템의 아키텍처 ASCII 그림을 제시해 데이터 흐름을 정리했습니다.

1. 수집 계층(계측 보고)
2. 버퍼 계층(링 버퍼로 피크 완화)
3. 표시 계층(HTTP API + 프런트엔드 대시보드)

세 계층의 역할이 분명하고 결합도가 낮습니다.

![M3가 제시한 모니터링 시스템 3계층 아키텍처 ASCII 그림: 수집 계층, 버퍼 계층, 표시 계층](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/monitor-three-layer-architecture.png)

코드 구조:

![모니터링 대시보드 프로젝트의 코드 디렉터리 구조](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/monitor-code-structure.png)

MVP 빠른 프로토타입이긴 하지만, 하위 모니터링 계측의 링 버퍼 데이터 구조 설계는 살펴볼 만합니다. 미리 할당한 고정 크기 배열, 뮤텍스로 보호되는 동시 읽기/쓰기, 버퍼가 가득 차면 가장 오래된 데이터를 자동으로 덮어쓰는 방식을 포함합니다.

![링 버퍼 데이터 구조 설계: 미리 할당한 고정 배열, 뮤텍스를 통한 동시성 보호, 가득 차면 가장 오래된 데이터 자동 덮어쓰기](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/ring-buffer-design.png)

최종 생성된 모니터링 대시보드는 다음과 같습니다. 전체적으로 다크 테마를 쓰고, 레이아웃은 여러 패널로 나뉘어 있습니다. Redis 인스턴스의 실시간 상태(메모리 사용량, 연결 수, QPS), 명령 유형별 분포 통계 차트, 슬로우 쿼리의 타임라인 배열입니다.

![최종 생성된 Redis 모니터링 대시보드: 실시간 상태, 명령 분포 통계, 슬로우 쿼리 타임라인](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/monitor-dashboard-final.png)

Redis 서버에 대해서도 대시보드가 슬로우 쿼리와 key 분포를 상세히 출력하고 표시하므로 일상적인 관찰에 바로 쓸 수 있습니다.

![Redis 서버 슬로우 쿼리와 key 분포의 상세 표시](https://oss.javaguide.cn/github/javaguide/ai/coding/m3/monitor-slow-query-detail.png)

## 정리

이번에 M3로 세 가지 작업을 했습니다. Redis 커넥션 풀 장애 분석, `SCAN` 커서 알고리즘의 C에서 Go로의 재구현, Redis 모니터링 대시보드 구축입니다. 정말 남길 가치가 있는 것은 작업 증거와 드러난 한계입니다.

1. 장애 추적에서는 데이터 구조, 원자성, 서비스 저하, 모니터링 등 후보 방향을 제시했지만, `SCAN` 블로킹 메커니즘에 대한 최초 설명은 정확하지 않았습니다.
2. 저수준 재구현에서는 프로젝트가 자체 구현한 dict를 쓴다는 것을 알아봤고 Go에서 `^`의 XOR와 비트 반전 의미를 구분했지만, 구현은 여전히 소스 코드와 테스트로 검증해야 합니다.
3. 모니터링 대시보드는 수집, 버퍼, 표시 계층을 포괄했지만 링 버퍼 같은 설계상의 선택은 충분히 논증되지 않았습니다.

Redis SCAN을 C에서 Go로 재구현하는 과정에서 M3는 프로젝트가 Go map을 쓰지 않고 dict를 재구현했다는 것을 알아봤고, 이를 바탕으로 SCAN 커서를 완전히 재구현하도록 추천했습니다. Go 언어의 `^` 연산자가 XOR와 비트 반전의 두 가지 의미를 모두 가진다는 점도 줄 단위로 구분했습니다.

반면 모니터링 대시보드 시나리오에서 M3는 주목할 만한 한계를 드러냈습니다. 0에서 1로 가는 단계에서 제시한 아키텍처 선택은 "돌아가는 무난한 방안"이었지 "트레이드오프를 거친 최적 방안"이 아니었습니다. 링 버퍼를 예로 들면, 왜 락 프리 큐가 아니라 링 버퍼인가? 버퍼가 가득 찼을 때 가장 오래된 데이터를 덮어쓰면 높은 QPS에서 핵심 지표를 놓치지 않는가? 이런 결정 지점에서 M3는 표준적인 답을 기본값으로 택했고, 먼저 trade-off를 제시하지 않았습니다. 개발자가 해당 분야의 지식이 없다면 브레인스토밍 단계에서 최선의 방안을 결정할 수 없고, 결국 손에 쥐게 되는 것은 "설계가 합리적인" 프로토타입이 아니라 "돌아가기만 하는" 프로토타입입니다.

이는 다시 Addy Osmani의 관점으로 이어집니다. 도구는 당신 대신 학습해 주지 않습니다. M3는 서비스 저하 코드와 rev 알고리즘을 생성했지만, `SCAN` 블로킹과 `count × 10`에 대한 모델의 설명은 여전히 문서, 소스 코드, 부하 테스트로 바로잡아야 했습니다. 저에게 이번 실측의 가치는 바로 여기에 있습니다. 읽기와 구현을 빠르게 해 줄 수는 있지만, 엔지니어링 결론은 여전히 스스로 검증해야 합니다.
