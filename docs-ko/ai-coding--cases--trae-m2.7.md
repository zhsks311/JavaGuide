---
title: "Trae + MiniMax 멀티 시나리오 실전: Redis 장애 분석과 크로스 언어 리팩터링"
description: Trae IDE에 MiniMax 대형 모델을 연결해, Redis 커넥션 풀 장애 분석과 Redis C 소스에서 Go로의 크로스 언어 리팩터링이라는 두 가지 실제 시나리오를 통해 AI 보조 코딩의 실전 경험과 작업 팁을 공유합니다.
category: AI 코딩 실전
head:
  - - meta
    - name: keywords
      content: Trae,AI 코딩,AI 코딩 IDE,Redis 장애 분석,크로스 언어 리팩터링,Go 언어,AI 보조 개발,대형 모델 코딩
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/cases/trae-m2.7.md

안녕하세요, 샤오 G입니다. 앞서 [IDEA와 Qoder 플러그인 실전](ai-coding--cases--idea-qoder-plugin.md)이라는 글을 공유했는데, 그 글은 주로 JetBrains 환경 안에서 AI로 코딩을 보조하는 내용이었습니다. 이번 글은 관점을 바꿔 **Trae IDE에 대형 모델을 연결**해서 써 본 실전 경험을 이야기합니다.

Trae는 바이트댄스가 내놓은 AI 코딩 IDE로, VS Code 생태계를 기반으로 하며 여러 대형 모델을 연결할 수 있습니다. 이 글에서는 MiniMax M2.7을 예시로 사용하지만 Trae의 연결 방식은 범용적이라서, Claude, GPT 등 다른 모델로 바꿔도 절차는 거의 같습니다.

제가 MiniMax를 쓴 것은 마침 MiniMax Code Plan을 구독하고 있어서 실제로 이것저것 테스트해 보고 싶었기 때문이며, 광고가 아닙니다. 다른 모델로 바꿔도 되고, 접근 방식은 모두 같습니다.

대표성이 있는 복잡한 시나리오 두 가지를 골라 실제로 검증했습니다.

- **시나리오 1**: API가 갑자기 대량으로 타임아웃이 나는데 로그는 Redis만 가리킵니다. 그런데 프로젝트 여러 곳에서 Redis를 쓰고 있어서 근본 원인을 빠르게 찾기 어렵습니다.
- **시나리오 2**: Redis의 슬로우 쿼리 명령을 C 언어 소스에서 Go 구현으로 온전히 재현합니다. 크로스 언어 리팩터링과 컨텍스트 이해 능력을 시험하는 시나리오입니다.

## 빠르게 시작하기: Trae에 대형 모델 연결

Trae는 여러 대형 모델 연결을 지원합니다. 아래에서는 커스텀 모델을 연결하는 경우를 예로 들어 일반적인 설정 절차를 보여 드립니다.

**1단계**: Trae 공식 사이트에서 다운로드해 설치하고 초기화를 마칩니다. 동시에 해당 모델 플랫폼에서 가입하고 API Key를 생성합니다(이 글의 예시는 MiniMax 플랫폼을 사용).

<https://platform.minimaxi.com/subscribe/token-plan>

**2단계**: Trae에서 "Add Model"을 클릭해 커스텀 모델을 추가합니다.

![Trae 모델 추가 진입점](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/trae-add-model-entry.png)

**3단계**: "Other Models"를 선택하고 모델 ID와 API Key를 직접 입력합니다.

![Other Models 선택](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/select-other-models.png)

**4단계**: 모델 ID(예: `MiniMax-M2.7`)와 발급받은 API Key를 입력하고 "Add Model"을 클릭합니다. 오류 메시지가 없으면 연결에 성공한 것입니다.

![모델 ID와 API Key 입력](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/input-minimax-m2.7-api-key.png)

연결이 끝나면 Trae에서 이 모델로 AI 보조 코딩을 할 수 있습니다. 이어서 두 가지 실전 시나리오로 구체적인 사용 방법과 팁을 공유합니다.

## 시나리오 1: API 타임아웃 문제의 신속한 지혈과 근본 원인 파악

### 문제 파악

첫 번째 사례는 실제 운영 장애를 재현한 것입니다(민감 정보 제거). 당시 팀원이 어떤 목록 조회 API에서 오류가 나서 페이지에 데이터가 없다고 알려 왔습니다. 운영 모니터링 시스템으로 확인한 API 정보는 다음과 같습니다.

API: `GET http://localhost:8080/api/rbac/user/list`

응답 결과:

```
{
    "code": 500,
    "message": "시스템이 혼잡합니다. 잠시 후 다시 시도해 주세요",
    "data": null,
    "timestamp": "2026-03-19T10:11:02.632242"
}
```

예외 스택 트레이스의 핵심 키워드 `Read timed out`과 해당 코드 구간의 `get(key)` 연산을 종합하면, 이 오류는 겉으로 드러난 현상일 뿐 근본 원인이 아니라고 일단 판단할 수 있습니다.

```java
@Override
public String getConfigValue(String configKey, String environment) {
    String cacheKey = CONFIG_CACHE_PREFIX + configKey + ":" + environment;
    String value = stringRedisTemplate.opsForValue().get(cacheKey);
    if (value != null) {
        return value;
    }
    // 이후 로직 생략
}
```

일반적인 대응 절차라면 근본 원인을 빠르게 찾아 지혈을 마치고, 인프라 담당자에게 연락해 깊이 있게 분석합니다. 하지만 프로젝트 곳곳에서 Redis를 쓰기 때문에 하나씩 확인하면 시간이 오래 걸리고, 그동안 서비스 안정성에 영향을 줄 수 있습니다.

AI 보조 분석의 실제 효과를 검증하기 위해, 필자는 이 장애 시나리오를 재현(민감 정보 제거)해 모델에게 맡겼습니다. 기업 수준의 운영 장애 대응 절차에 따라 먼저 근본 원인을 찾고 지혈을 마쳐야 합니다. 그래서 모델에게 첫 번째 지시를 내렸습니다.

```
http://localhost:8080/api/rbac/user/list API에 접근할 때 발생하는 500 오류(오류 메시지: "시스템이 혼잡합니다. 잠시 후 다시 시도해 주세요")에 대해 다음을 수행해 주세요.
1. 제공된 예외 스택 트레이스 정보를 분석해 서버 내부 오류를 일으킨 근본 원인을 정확히 찾아낼 것
2. 운영 긴급 지혈 방안을 자세히 제시할 것(임시 롤백 전략, 트래픽 제한 조치, 서비스 저하(Fallback) 방안, 긴급 재시작 절차 등을 포함하되 이에 국한되지 않음)
3. 오류가 발생한 기술적 원인을 설명하고, 구체적인 코드 모듈 또는 설정 문제를 지적할 것

...... 예외 스택 트레이스 핵심 정보: `java.net.SocketTimeoutException: Read timed out`
```

![M2.7에 내린 진단 지시 스크린샷](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-diagnostic-instruction.png)

요청을 받은 모델은 지정된 코드의 컨텍스트를 빠르게 찾아내고 근본 원인 후보 4가지를 추론했습니다.

- Redis 서버 다운 또는 무응답
- 커넥션 풀 설정이 너무 작아 고동시성 상황에서 고갈
- Redis 커넥션 누수(커넥션이 제대로 닫히지 않음)
- Redis 서버 부하 과다

![M2.7 추론 결과 스크린샷](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-inference-result.png)

여기까지 오면 모델은 문제 공간을 "N곳의 Redis 호출"에서 "4가지 가능한 근본 원인"으로 압축했습니다. 이렇게 **문제 범위를 빠르게 좁히는** 능력이 AI 보조 분석의 핵심 가치입니다. 이어서 지혈 접근 방식을 보겠습니다.

### 지혈

모델은 주어진 예외 스택 프레임을 바탕으로 코드 호출 로직을 빠르게 정리하고, 목록 조회 API가 AOP 어드바이스(Aspect)에 가로채이며 커넥션 풀 고갈이 500 오류의 근본 원인임을 정확히 짚었습니다. 또 하나의 핵심은 이 코드에 서비스 저하(Fallback) 전략이 없다는 점을 지적한 것인데, 필자는 이 점을 회고 회의에서야 깨달았습니다.

![M2.7 코드 호출 체인 분석 스크린샷](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-call-chain-analysis.png)

운영 문제에서는 지혈 전략이 가장 중요한 단계입니다. 모델은 몇 가지 해결 방안을 제시했는데, 첫 번째가 임시로 권한 검증 스위치를 끄는 것이었습니다. 방안 1이 Redis 캐시 데이터를 지워야 하기 때문입니다. 다소 공격적인 방안이지만, 코드의 호출 체인과 테이블 구조 정보를 자세히 짚어 주어서, 비즈니스 의미로 가능한 시나리오와 원인을 추측하는 데도 큰 도움이 되었습니다.

![M2.7 호출 체인 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-call-chain-analysis-2.png)

모델이 제공한 호출 체인 정보를 바탕으로, 필자는 비즈니스 이해를 빠르게 맞추기 위해 방안 1의 기술적 근거를 더 물어보았습니다.

```bash
코드 개발의 전체 작업 흐름과 연결해서, 방안 1의 기술적 근거, 설계 의도, 실행의 타당성을 자세히 설명해 주세요.
```

이 점도 만족스러웠는데, 모델이 문제 코드의 호출 체인 다이어그램을 제시해 주었습니다. 덕분에 목록 조회 중에 거치는 전체 어드바이스와 구체적인 장애 위치를 빠르게 파악할 수 있었고, 현재 문제의 영향 범위와 이번 예외의 직접적인 원인을 이해하는 데 도움이 되었습니다.

10분도 안 되는 상호작용으로, 필자는 거시적인 아키텍처 관점을 빠르게 얻었고, 복잡한 아키텍처의 장애와 각 해결 방안의 근거를 이해했습니다. 예를 들어 방안 1은 데이터베이스 설정을 수정하고 재시작해 캐시를 갱신함으로써 권한 검증을 우회하는 방식입니다.

![M2.7 호출 체인 다이어그램 스크린샷](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-call-chain-diagram.png)

방안 3의 접근도 보겠습니다. Redis를 사용할 수 없을 때 로컬 캐시나 기본값을 사용해 연쇄 장애를 피하는 것입니다. 모델은 현재 프로젝트의 코드 구간에 맞춰 수정 제안을 내놓았습니다.

![M2.7 방안 3 코드 조각](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-solution-3-code.png)

모델 분석을 거쳐 문제에 대한 초기 판단을 내릴 수 있었습니다. Redis 클라이언트 커넥션 풀이 고갈되어 캐시 스위치 조회에 기반한 일상 비즈니스 API 로직이 무너졌고, 이것이 눈사태 효과(Avalanche)로 이어졌다는 것입니다. 모델의 여러 제안을 종합해, 보수적이고 빠른 지혈, 그리고 비즈니스 피크 시간대에 데이터베이스가 무너지지 않게 한다는 원칙에 따라 다음 hotfix 방안을 도출했습니다.

```bash
제시된 방안에 따라 hotfix 지혈 브랜치를 만들어 Redis 예외 문제를 긴급 수정해 주세요. 구체적인 실행 단계는 다음과 같습니다.
1. 현재 운영 환경 코드를 기준으로 hotfix 브랜치를 생성하고, 이름 규칙은 "hotfix/redis-exception-handler"로 할 것
2. 방안 3에 따라 Redis 예외 포착 메커니즘을 구현하고, 모든 Redis 연산 지점에 try-catch 블록을 추가할 것
3. Redis 예외가 포착되면 자동으로 서비스 저하(Fallback)되어 데이터베이스를 직접 조회해 데이터를 가져올 것
4. JVM 로컬 캐시 메커니즘을 구현해 조회 결과를 메모리에 캐시하고, 적절한 캐시 만료 시간을 설정할 것
5. 단위 테스트와 통합 테스트를 완료하고, 커버리지가 80% 이상이 되도록 할 것
6. 롤백 방안을 준비해 긴급 상황에서 이전 버전으로 빠르게 복구할 수 있도록 할 것

```

![hotfix 방안 지시](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/hotfix-instruction.png)

지시를 받은 모델은 문제를 정확히 이해하고 작업을 분해해 단계별로 실행했습니다.

![M2.7 작업 분해 과정](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-task-breakdown.png)

최종적으로 출력된 코드 결과는 다음과 같습니다. 모델은 기존 권한 검증 로직에 데이터베이스 서비스 저하(Fallback) 조회를 통합했고, 권한 검증 로직에 대한 이해와 복잡한 설계의 통합이 상당히 잘 되어 있습니다.

```java
@Around("permissionCheck()")
public Object checkPermission(ProceedingJoinPoint joinPoint) throws Throwable {
    try {
        // 설정 센터에서 권한 검증 스위치 읽기
        String checkEnabled = configService.getConfigValue("permission.check.enabled", "PROD");
        if (!"true".equalsIgnoreCase(checkEnabled)) {
            return joinPoint.proceed();
        }

        // ... 기존 권한 검증 로직 ...

        // Redis 캐시에서 권한 정보 조회 시도
        Boolean hasPermission = checkPermissionFromCache(redisKey);

        if (hasPermission != null) {
            // ... 캐시 히트 처리 ...
        }

        // 서비스 저하(Fallback): 데이터베이스에서 권한 조회
        boolean hasPermissionFromDB = checkPermissionFromDatabase(userId, apiPath, httpMethod);
        // ... 서비스 저하(Fallback) 로직 처리 ...

    } catch (Exception e) {
        if (e instanceof RuntimeException && "접근 권한 없음".equals(e.getMessage())) {
            throw e;
        }
        // 예외 발생 시 모니터링 알림을 발생시키고 보수적 전략으로 통과 처리
        AlertManager.notify("PERMISSION_CHECK_ERROR", e.getMessage());
        return joinPoint.proceed();
    }
}
```

getConfigValue에도 로컬 캐시 로직이 추가되었고, 다단계 캐시 설계가 내결함성 처리 면에서 훌륭합니다.

```java
/**
 * 설정 값 조회 (환경 지정)
 */
@Override
public String getConfigValue(String configKey, String environment) {
    String cacheKey = CONFIG_CACHE_PREFIX + configKey + ":" + environment;

    // [1단계: 로컬 캐시에서 조회 시도]
    String localValue = localCacheManager.get(cacheKey);
    if (localValue != null) {
        return localValue;
    }

    // [2단계: Redis에서 조회 시도]
    try {
        if (isRedisAvailable()) {
            String value = stringRedisTemplate.opsForValue().get(cacheKey);
            if (value != null) {
                localCacheManager.put(cacheKey, value, LOCAL_CACHE_TTL);
                return value;
            }
        }
    } catch (Exception e) {
        // Redis 예외, 데이터베이스로 서비스 저하(Fallback)
        handleRedisFailure(e);
    }

    // [3단계: 데이터베이스로 서비스 저하(Fallback)]
    // ... 기타 로직 ...
    return getConfigValueFromDatabaseWithFallback(configKey, environment);
}
```

이 중에서 주목할 만한 세부 사항은 로컬 캐시 설계입니다. 모델은 개방-폐쇄 원칙을 적용해 ConcurrentHashMap 기반의 로컬 캐시 유틸리티 클래스를 캡슐화했고, 힙 메모리 오버플로 위험까지 고려해 LRU 알고리즘으로 캐시를 정리하도록 했습니다.

```java
@Component
public class LocalCacheManager {
    // 핵심 저장소: ConcurrentHashMap으로 스레드 안전성 보장
    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();
    private final ScheduledExecutorService cleanupExecutor;

    // 캐시 설정
    private static final long DEFAULT_TTL_MILLIS = 300000; // 5분
    private static final long MAX_CACHE_SIZE = 10000;

    public LocalCacheManager() {
        // 데몬 스레드로 정기 정리 실행
        this.cleanupExecutor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "local-cache-cleanup");
            t.setDaemon(true);
            return t;
        });
        this.cleanupExecutor.scheduleAtFixedRate(this::cleanupExpiredEntries, 1, 1, TimeUnit.MINUTES);
    }

    public void put(String key, String value) {
        put(key, value, DEFAULT_TTL_MILLIS);
    }

    public void put(String key, String value, long ttlMillis) {
        // 용량이 가득 차면 LRU 정리 실행
        if (cache.size() >= MAX_CACHE_SIZE) {
            cleanupExpiredEntries();
            if (cache.size() >= MAX_CACHE_SIZE) {
                evictOldestHalf();
            }
        }
        cache.put(key, new CacheEntry(value, System.currentTimeMillis() + ttlMillis));
    }

    public String get(String key) {
        CacheEntry entry = cache.get(key);
        if (entry == null || entry.isExpired()) {
            cache.remove(key);
            return null;
        }
        return entry.getValue();
    }

    // ... 기타 메서드 생략 ...

    // LRU 정리: 가장 오래된 데이터 50% 삭제
    private void evictOldestHalf() {
        // ...... 정렬 및 정리 로직 생략 ......
    }

    // 캐시 엔트리
    private static class CacheEntry {
        private final String value;
        private final long expirationTime;

        public CacheEntry(String value, long expirationTime) {
            this.value = value;
            this.expirationTime = expirationTime;
        }

        public String getValue() {
            return value;
        }

        public boolean isExpired() {
            return System.currentTimeMillis() > expirationTime;
        }
    }
}
```

### 근본 원인 파악

hotfix 브랜치로 운영 장애를 지혈한 뒤에는 Redis 커넥션 풀이 고갈된 원인을 깊이 파고듭니다. 모델의 출력 결과와 추론에 따르면, 일반적인 get 명령 연산은 Redis의 10만 QPS 성능으로 볼 때 커넥션 10개(명령당 평균 1~2ms)로 이상적인 경우 초당 약 6,600개 명령을 처리하며, 이는 Redis의 한계 처리 능력에 한참 못 미칩니다. 따라서 문제는 코드 수준에 있을 가능성이 높고, 프로젝트에 부적절한 Redis 연산이 있는지 더 추론해야 합니다.

```bash
이번에 발생한 구체적인 장애 현상과 특징을 바탕으로 프로젝트를 전면적이고 체계적으로 분석해 주세요. 분석 범위는 프로젝트 아키텍처, 코드 구현, 의존성 관리, 환경 설정, 데이터 상호작용 등 여러 차원을 아우르며, 운영 장애를 일으켰을 수 있는 직접적인 원인을 중점적으로 식별해 출력해 주세요.
```

![M2.7 전역 분석 지시](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-global-analysis-instruction.png)

이때 모델은 전체 프로젝트 구조와 컨텍스트를 바탕으로 자세히 읽고 추론하며 분석하기 시작했습니다.

![M2.7 프로젝트 구조 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-project-structure-analysis.png)

최종적으로 모델은 상세한 장애 분석 리포트를 내놓았고, 근본 원인으로 부적절한 Redis 데이터 구조 설계에서 scan 연산을 사용해 커넥션 풀이 멈춰 버린 것을 지목했습니다. 또한 컨텍스트와 함께 해당 연산의 비즈니스 흐름도 제시해 이 장애 체인을 빠르게 이해할 수 있게 해 주었습니다.

![M2.7 장애 근본 원인 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-root-cause-analysis.png)

해결 방안도 매우 깔끔합니다. 데이터 구조를 최적화해 Redis 읽기/쓰기 연산의 시간 복잡도를 낮춤으로써 커넥션 풀이 멈추는 것을 방지합니다.

![M2.7 최적화 방안 제안](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-optimization-suggestion.png)

시나리오 1의 전체적인 경험은 좋았습니다. N곳의 Redis 호출에서 근본 원인을 정확히 찾아내고 완전한 지혈 방안을 제시하기까지, 전체 추론 체인이 명확하고 완결적이었습니다.

다만 몇 가지 문제도 발견했습니다. 모델이 제시한 방안 1(Redis 캐시 삭제)은 다소 공격적이어서, 실제 운영 환경에서는 더 보수적인 전략이 필요할 수 있습니다. 또한 일부 경계 조건의 방어 코드는 여전히 사람이 보완해야 합니다. AI는 90%까지 데려다 주지만, 나머지 10%는 스스로 해결해야 합니다.

## 시나리오 2: Redis C 소스에서 Go 구현으로의 크로스 언어 리팩터링

### 배경 설명

이번에는 난도가 높은 시나리오로, Redis 슬로우 쿼리 명령을 재현해 봅니다. mini-redis는 Go 언어의 goroutine-per-connection 철학으로 처리량을 높이고, C 언어 스타일로 RESP 프로토콜을 따르는 캐시 미들웨어를 구현한 프로젝트입니다. 두 언어는 설계 철학에 차이가 있어 복잡한 로직 정리와 이기종 방안 적용이 필요하기 때문에, 대형 모델의 크로스 언어 아키텍처 설계 능력을 검증하기에 더없이 적합합니다.

### 요구 사항 정리와 방안 설계

프로젝트 리팩터링 요구 사항의 경우, 전통적인 개발 절차대로라면 소스 코드를 읽고 로직을 정리하는 데 많은 시간이 필요합니다. 그 사이 과거 사정으로 코드에 주석이 없어서 컨텍스트를 바탕으로 추론하고 디버깅해야 합니다. 기존 로직을 파악한 뒤에는 새 프로젝트 아키텍처에 맞춰 실행 단계를 세우고, 기존 로직이 안정적으로 동작하도록 단위 테스트도 설계해야 합니다. 개발, 테스트, 릴리스까지 전체 과정은 보수적으로 잡아도 영업일 기준 3일이 필요합니다. 밑져야 본전이라는 마음으로, 필자는 소스 코드 읽기와 기술 문서 정리를 AI에게 맡겼습니다.

```bash
지금 Go 언어로 Redis 슬로우 쿼리 명령의 구현을 재현해야 합니다. Redis 소스 코드를 자세히 읽고, 슬로우 쿼리 기능의 전체 구현 원리, 데이터 구조 설계, 처리 흐름, 핵심 단계를 깊이 이해해 주세요. 구체적으로는 슬로우 쿼리 로그의 저장 메커니즘, 슬로우 쿼리 임계값의 설정과 조정, 슬로우 쿼리 명령의 수집 및 기록 흐름, 관련 API 인터페이스의 설계와 구현, 그리고 슬로우 쿼리 정보의 조회와 표시 방식 등을 포함하되 이에 국한되지 않습니다. 이러한 이해를 바탕으로, 핵심 원리 설명, 주요 데이터 구조 분석, 구현 단계 분해, 가능한 성능 최적화 고려 사항을 포함하는 명확한 기술 문서를 정리해 주세요.
```

잠시 기다리자 모델이 기술 요구 사항을 분명히 짚고, 데이터 구조부터 실행 체인까지 바텀업으로 소개하며 상세하게 분석하고 설명했습니다.

![M2.7 슬로우 쿼리 데이터 구조 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-slowlog-data-structure.png)

슬로우 쿼리 어드바이스(Aspect) 로직의 위치를 아주 정확하게 찾았고, 메인 흐름에 필요한 주석을 출력해 주어서 슬로우 쿼리의 전체 처리 흐름을 빠르게 이해할 수 있었습니다.

![M2.7 슬로우 쿼리 어드바이스 로직](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-slowlog-aspect-logic.png)

slot get 명령에 대한 이해도 매우 훌륭합니다. 숙련된 개발자처럼 큰 줄기를 잡고 사소한 것은 넘기며 핵심 로직을 분명히 하고, 메인 흐름에 필요한 주석을 출력했습니다.

![M2.7 slot get 명령 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-slot-get-instruction.png)

모델이 슬로우 쿼리를 정확히 이해했다고 확인한 뒤에는, 개발 전문가의 관점에서 기능 분해, 구현, 테스트 회귀까지 아우르는 전체 설계 문서를 작성하게 했습니다.

```bash
테스트 주도 개발(TDD) 방법론에 따라 Go 언어로 Redis 재현 구현을 안내하는, 포괄적이고 상세한 개발 튜토리얼 문서를 작성해 주세요. 이 튜토리얼은 다음 규칙을 충족해야 합니다.

1. 개발 방법:
   - 테스트 주도 개발 워크플로를 엄격히 따를 것: 먼저 실패하는 테스트를 작성하고, 테스트를 통과하는 최소한의 코드를 구현한 다음, 마지막으로 리팩터링할 것
   - 원본 Redis C 언어 구현과 비슷한 절차 지향 프로그래밍 스타일을 사용할 것
   - 가능한 한 순수 Go 문법과 표준 라이브러리를 사용할 것

2. 튜토리얼 구조:
   - 프로젝트 설정과 환경 구성 설명으로 시작할 것
   - Redis 기능에 따라 논리 모듈로 나누어 개발할 것
   - 각 모듈/기능마다 다음을 제공할 것:
     a. 예상 입력과 출력을 포함한 명확한 테스트 케이스 정의
     b. 한 줄씩 설명이 붙은 단계별 코드 구현
     c. 명확한 테스트 명령과 검증 절차
     d. 예상 테스트 결과와 성공 기준

3. 기술 요구 사항:
   - 모든 컴포넌트의 완전한 코드 조각을 포함할 것
   - 정확한 파일 구조와 네이밍 규칙을 지정할 것
   - 컴파일 및 테스트 명령을 자세히 설명할 것
   - 흔한 문제의 디버깅 절차를 설명할 것
   - 해당되는 경우 관련 Redis C 소스 코드 패턴을 참조할 것

4. 구현 세부 사항:
   - 핵심 데이터 구조(문자열, 리스트, 해시 등)부터 시작할 것
   - 명령 처리와 프로토콜 구현으로 점차 나아갈 것
   - 네트워크 계층과 클라이언트-서버 통신을 포함할 것
   - 영속화 메커니즘(RDB/AOF)을 다룰 것
   - 동일한 동작 패턴으로 기본 Redis 명령을 구현할 것

5. 테스트 요구 사항:
   - 각 컴포넌트에 대한 완전한 테스트 코드를 제공할 것
   - 테스트 단언문과 검증 방법을 설명할 것
   - 단위 테스트와 통합 테스트를 포함할 것
   - 테스트 실행 방법과 결과 해석 방법을 지정할 것
   - Redis 사양에 비추어 올바른 동작을 검증하는 방법을 자세히 설명할 것

이 튜토리얼은 중급 수준의 Go 지식을 가진 개발자가 지정된 방법을 따라 기능이 유사한 Redis 시스템을 성공적으로 구축할 수 있을 만큼 충분히 포괄적이어야 합니다.
```

잠시 기다리자 설계 문서가 도착했습니다. 모델은 Redis 소스 코드 컨텍스트를 바탕으로 슬로우 쿼리의 핵심 줄기와 주요 정의를 정리하고, 완전한 개발 단계를 계획했습니다.
![슬로우 쿼리 설계 문서](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-slowlog-design-doc.png)

### 코드 구현

Redis 소스 코드에서 설계 문서를 추출한 뒤, C 언어 프로젝트의 설계 사상이 개인 Go 프로젝트의 엔지니어링 규칙에 정확히 적용되는지 확인하기 위해, 이를 mini-redis 프로젝트에 복사해 모델에게 방안의 실현 가능성과 수정 제안을 분석하게 했습니다.

![M2.7 실현 가능성 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-feasibility-analysis.png)

잠시 기다리자 모델이 문서의 마지막 실현 가능성 분석과 정리를 마쳤고, 설계 방안을 더 검토하고 확인하기 시작했습니다. 프로젝트 개요를 보면 모델은 mini-redis 프로젝트 구조를 분석해, 슬로우 쿼리에서 그대로 재사용할 수 있는 연결 리스트 구조체를 정확히 찾아내고 문서를 미세 조정했습니다.

![M2.7 연결 리스트 구조체 분석](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-linked-list-structure.png)

가장 중요한 데이터 구조 구현 접근 방식도 보겠습니다. 모델은 mini-redis의 코딩 규칙에 맞춰 Go 스타일의 구조체를 생성했습니다.

![M2.7 Go 스타일 구조체](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-go-style-struct.png)

슬로우 쿼리 시간 측정에는 언급할 만한 세부 사항이 있습니다. 직접 구현한 명령 처리 진입점은 원본 Redis와 설계상 차이가 있습니다. Go 언어의 문법적 편의 기능 때문에 필자는 포인터, 포인터 함수, 파일 구성에 특수한 처리를 했습니다. 모델은 필자의 코루틴 모델을 바탕으로 시간 측정 지점을 정확히 찾아내 사전 타이머와 사후 집계를 구현하고 슬로우 쿼리 모니터링을 완성했습니다.

![M2.7 시간 측정 어드바이스](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-time-measurement-aspect.png)

마지막은 핵심인 슬로우 쿼리 명령 구현입니다. 인자 파싱이든 명령 조회와 응답 처리 함수든, 모델은 필자의 현재 프로젝트가 캡슐화한 로직에 맞춰 명확한 코딩 방안을 제시했습니다.

![M2.7 슬로우 쿼리 명령 구현](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-slowlog-command-implementation.png)

설계 문서를 꼼꼼히 검토한 결과, 전체 개발 방향은 대체로 일치했지만 코드 구성 세부 사항에는 여전히 개선 여지가 있었습니다. 예를 들어 모델은 `slowlog` 명령을 별도 파일로 분리했고, 프로젝트 관례처럼 `command.go`에 모으지는 않았습니다. 슬로우 쿼리 기능이 핵심 메모리 읽기/쓰기 명령이 아니고 로그 관리 로직이 비교적 독립적이라는 점을 감안하면, 이 처리는 합리적인 절충이라고 할 수 있습니다. 저울질한 끝에 모델의 구현 방식을 유지하되, 기존 엔지니어링 규칙에 맞게 일부 파일 배치를 직접 조정하고 나머지 개발을 진행했습니다.

이 세부 사항은 AI가 생성한 코드 아키텍처가 합리적이더라도 기존 엔지니어링 규칙에 맞추는 일에는 여전히 사람의 점검이 필요하다는 점을 보여 줍니다.

참고로 슬로우 쿼리 기능 전체를 구현하는 동안 모델이 프로젝트 스타일에 맞지 않는 코드를 두 번 생성했고(예: 오류 처리 방식), 직접 조정해야 했습니다. 큰 문제는 아니지만, AI 생성에만 전적으로 의존해서는 안 된다는 점을 보여 줍니다.

### 검수

필자가 TDD 개발 모델을 명시적으로 지정했기 때문에, 모델은 이 기간에 출력 피드백과 문서 설명을 바탕으로 스스로 순환하며 수정을 마쳤고, 최종적으로 mini-redis의 프로젝트 스타일에 맞게 슬로우 쿼리 명령 재현을 완성했습니다.

AI의 추론 및 리팩터링 능력 덕분에 검수 과정에서 더 많은 구상의 여유가 생겼습니다. 이전에는 소스 코드 정리·요약과 기술 검수 비용이 너무 커서 redis.conf 설정 로딩 로직을 계속 구현하지 못하고 있었습니다.

필자는 슬로우 쿼리 명령의 마지막 검수를 쉽게 하기 위해 슬로우 쿼리 시간을 0으로 설정해야 했고, 그 김에 설정 로딩 요구 사항을 다시 제시했습니다.

![M2.7 설정 로딩 구현](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/m2.7-config-loading.png)

전체 로직 정리와 개발 작업은 1시간이 채 걸리지 않았고, 필자는 슬로우 쿼리 명령 재현과 검수를 순조롭게 마쳤습니다. 슬로우 쿼리 기능을 시연하기 위해 mini-redis의 슬로우 쿼리 임계값을 0으로 설정했습니다.

```bash
# 슬로우 쿼리 임계값(마이크로초)
# 실행 시간이 이 값을 초과한 명령은 슬로우 쿼리 로그에 기록됩니다
# 음수는 슬로우 쿼리 로그를 비활성화하며, 0은 모든 명령을 기록합니다
# 기본값: 10000 (10밀리초)
slowlog-log-slower-than 0
```

mini-redis 서버를 시작하고 slowlog get을 입력하면 기본적으로 빈 결과를 반환합니다.

![slowlog get 초기 상태](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/slowlog-get-initial-state.png)

간단한 set 연산을 실행한 뒤 slowlog get을 입력하면, 이 명령이 예상대로 슬로우 쿼리 명령으로 판정되어 출력됩니다.

![slowlog get으로 set 명령 기록 확인](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/slowlog-get-record-set-command.png)

마찬가지로 이후 명령 몇 개를 차례로 입력해도 연결 리스트 헤드 삽입 방식에 따라 정확히 큐에 들어가며, 시간 내림차순으로 출력됩니다.

![slowlog get 다중 기록](https://oss.javaguide.cn/github/javaguide/ai/coding/m2.7/slowlog-get-multiple-records.png)

## 실전 정리: AI 보조 코딩의 워크플로 고찰

두 가지 대표 시나리오의 실전을 통해, Trae + 대형 모델로 코딩을 보조하며 얻은 경험과 생각을 정리해 보겠습니다.

### AI 보조 코딩으로 할 수 있는 일

위의 두 시나리오에서 AI 보조 코딩은 몇 가지 핵심 능력을 보여 주었습니다.

| 능력 차원       | 시나리오에서의 모습                      | 설명                                     |
| -------------- | ---------------------------------------- | ---------------------------------------- |
| 장애 진단과 지혈 | 시나리오 1: 커넥션 풀 문제를 빠르게 찾아내고 서비스 저하(Fallback) 방안 제시 | 추론 체인이 완결적이며, 예외 스택 프레임에서 호출 체인까지 정리할 수 있음 |
| 코드 컨텍스트 이해 | 시나리오 1: 데이터베이스 Schema와 결합해 쿼리 병목 분석 | 단일 파일에 국한되지 않고 모듈 간 의존 관계를 연관지을 수 있음 |
| 크로스 언어 코드 이전 | 시나리오 2: C에서 Go로 슬로우 쿼리 재현 | 핵심 로직은 정확하고, 엔지니어링 규칙 적용에는 개선 여지가 있음 |
| 복잡한 시스템 이해 | 시나리오 2: Redis 소스 분석            | 설계 의도를 파악하고 구조화된 기술 문서를 출력할 수 있음 |

### 실전 경험과 시행착오

**잘한 부분**:

- **문제 범위를 빠르게 좁힘**: 시나리오 1에서 모델은 N곳의 Redis 호출에서 4가지 가능한 근본 원인을 빠르게 찾아내고, 최종적으로 scan 연산이 커넥션 풀을 멈추게 했음을 확인하기까지 전체 추론 체인이 명확했습니다
- **다단계 방안 출력**: 지혈 방안, 근본 원인 분석, 장기 최적화 제안을 계층적으로 제시해 실제 장애 대응 절차에 부합했습니다
- **TDD 자기 순환 수정**: 시나리오 2에서 TDD 모드를 지정하자, 모델이 테스트 피드백에 따라 스스로 수정해 사람의 개입이 줄었습니다

**주의할 부분**:

- **공격적인 방안**: 모델이 제시한 일부 방안(예: Redis 캐시 삭제)은 지나치게 공격적일 수 있으며, 운영 환경에서는 더 보수적인 전략이 필요하므로 이 부분은 반드시 사람이 점검해야 합니다
- **엔지니어링 규칙 적용**: 생성된 코드 구조가 합리적이더라도, 개인/팀의 기존 규칙과 맞추는 데는 조율이 필요합니다. 예를 들어 시나리오 2에서 `slowlog` 명령의 파일 구성은 직접 조정해야 했습니다
- **경계 상황 처리**: 일부 극단적인 시나리오의 방어 코드는 사람이 보완하기를 권장합니다. AI는 90%까지 데려다 주지만, 나머지 10%는 스스로 해결해야 합니다
- **긴 흐름의 일관성**: 복잡한 프로젝트를 계속 반복 개발할 때는 컨텍스트 기억이 흐려지는 문제에 주의해야 합니다

### Trae + 대형 모델 사용 조언

1. **완전한 컨텍스트 제공**: 제약 조건, 코딩 규칙, 프로젝트 구조를 분명히 알려 주면 모델 출력 품질이 훨씬 좋아집니다
2. **단계별 확인**: 복잡한 아키텍처에서는 AI에게 한 번에 너무 많은 코드를 생성시키지 말고, 단계별로 확인하고 조정하는 편이 통제하기 좋습니다
3. **핵심 의사결정은 사람이 통제**: 캐시 전략, 서비스 저하(Fallback) 방안 같은 아키텍처 차원의 선택은 개발자가 비즈니스 시나리오에 따라 판단해야 하며, AI가 대신해 줄 수 없습니다
4. **TDD 모드 활용**: 테스트 주도 개발 절차를 지정해, 모델이 테스트 피드백 속에서 스스로 수정하게 하면 효율이 더 높습니다

## 마치며

Trae는 AI 코딩 IDE로서 대형 모델을 연결한 뒤의 경험이 비교적 매끄럽습니다. Agent 모드에서 컨텍스트 이해, 작업 분해, 코드 생성, 테스트 검수가 완전한 워크플로를 이룹니다.

그래도 도구는 어디까지나 도구입니다. 이 글의 두 시나리오를 돌아보면 다음과 같습니다.

- **시나리오 1의 Redis 장애 분석**은 Redis 커넥션 풀 메커니즘과 scan 명령의 시간 복잡도를 분명히 알고 있어야 모델이 내놓은 분석이 합리적인지 판단할 수 있습니다.
- **시나리오 2의 크로스 언어 리팩터링**은 Redis 소스 코드의 설계 철학과 Go 언어의 엔지니어링 규칙을 깊이 이해해야 리팩터링 방안의 품질을 평가할 수 있습니다.

AI 코딩 도구는 "아이디어에서 코드까지"의 시간을 줄여 주지만, 밑바탕 원리에 대한 이해와 시스템 아키텍처에 대한 판단력은 여전히 개발자 스스로 쌓아야 합니다. AI를 잘 쓰기 위한 전제는, 내가 무엇을 하고 있는지 AI보다 더 잘 아는 것입니다.
