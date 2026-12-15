---
title: "API 게이트웨이 상세 해설: 핵심 기능, 동작 원리와 Spring Cloud Gateway / Kong / APISIX 선정"
category: 분산
description: API 게이트웨이 핵심 지식 상세 해설. 요청 라우팅, 인증·인가, Rate Limiting과 Circuit Breaker, 로드 밸런싱, 카나리 릴리스, 2계층 게이트웨이 아키텍처를 다루고, Spring Cloud Gateway, Kong, APISIX, ShenYu 등 대표적인 게이트웨이의 선정 비교를 제공합니다.
tag:
  - API 게이트웨이
head:
  - - meta
    - name: keywords
      content: API 게이트웨이,마이크로서비스 게이트웨이,Spring Cloud Gateway,Kong,APISIX,ShenYu,Zuul,Rate Limiting,Circuit Breaker,로드 밸런싱,게이트웨이 선정,게이트웨이 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/api-gateway.md

## 게이트웨이란 무엇인가요?

API 게이트웨이(API Gateway)는 클라이언트와 백엔드 서비스 사이에 위치한 **통합 진입점**입니다. 모든 클라이언트 요청은 먼저 게이트웨이를 거치고, 게이트웨이가 이를 구체적인 대상 서비스로 라우팅합니다.

이 분산 시스템 글 묶음에서 게이트웨이는 "트래픽 진입점"이라는 계층에 속합니다. [RPC](distributed-system--rpc--README.md)는 서비스끼리 서로 어떻게 호출하는지를 주로 다루고, 게이트웨이는 외부 요청이 시스템으로 들어온 뒤 라우팅, 인증·인가, Rate Limiting(요청 제한), 카나리 릴리스, 프로토콜 적응을 어떻게 처리하는지를 다룹니다. Spring Cloud Gateway의 라우팅, Predicate, Filter, Rate Limiting 세부 내용만 보고 싶다면 [Spring Cloud Gateway 면접 질문 정리](distributed-system--spring-cloud-gateway-questions.md)를 이어서 읽어 보세요.

### 핵심 가치

마이크로서비스 아키텍처에서는 하나의 시스템이 여러 서비스로 분리됩니다. **보안 인증, 트래픽 제어, 로그, 모니터링** 같은 기능은 모든 서비스에 필요합니다. 게이트웨이가 없다면 각 서비스에서 이런 기능을 따로따로 구현해야 하고, 그 결과 다음과 같은 문제가 생깁니다.

- **코드 중복**: 같은 로직이 여러 서비스에 중복 구현됩니다
- **분산된 관리**: 통합된 설정과 모니터링 뷰가 없습니다
- **높은 유지보수 비용**: 기능을 바꾸려면 모든 서비스를 수정해야 합니다

![게이트웨이 개념도](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway-overview.png)

### 핵심 책임

게이트웨이의 기능은 많지만, 핵심은 크게 두 가지로 요약할 수 있습니다.

| 책임         | 설명                                        | 대표 기능                                              |
| ------------ | ------------------------------------------- | ------------------------------------------------------ |
| **요청 전달** | 클라이언트 요청을 올바른 대상 서비스로 라우팅 | 동적 라우팅, 로드 밸런싱, 프로토콜 변환                |
| **요청 필터링** | 요청이 백엔드 서비스에 도달하기 전/후에 가로채어 처리 | 인증, 권한 검사, Rate Limiting과 Circuit Breaker, 로그 기록 |

위 표는 추상적인 수준의 두 가지 핵심 책임이며, 구체적인 기능으로 내려가면 다음 절에서 나열하는 열 가지가 넘는 게이트웨이 기능으로 확장됩니다.

게이트웨이는 요청 전달, 보안 인증(신원/권한 인증), 트래픽 제어, 로드 밸런싱, 서비스 저하(Fallback)와 Circuit Breaker, 로그, 모니터링, 파라미터 검증, 프로토콜 변환 등의 기능을 제공할 수 있습니다.

**마이크로서비스 아키텍처에서 게이트웨이의 위치**: 모든 클라이언트 요청은 먼저 게이트웨이에 도달하고, 게이트웨이가 통합 인증·인가, 트래픽 제어, 라우팅 분배를 담당하며, 백엔드 서비스는 비즈니스 로직 처리에 집중합니다.

### 고가용성 배포

게이트웨이를 도입하면 네트워크 전달이 한 번 더 늘어납니다(내부망 환경에서는 성능 손실을 보통 무시할 수 있습니다). 하지만 동시에 새로운 단일 장애점(SPOF) 위험도 생깁니다. 따라서 게이트웨이 서비스 자체가 고가용성을 보장해야 합니다.

아래 그림과 같이 게이트웨이 서비스 바깥쪽에서 Nginx(또는 다른 로드 밸런싱 장비/소프트웨어)로 부하를 분산 전달하여 고가용성을 달성합니다. Nginx도 배포할 때 고가용성을 고려해 단일 장애점 위험을 피해야 합니다.

![Nginx 기반 서버 측 로드 밸런싱](https://oss.javaguide.cn/github/javaguide/high-performance/load-balancing/server-load-balancing.png)

## 게이트웨이는 어떤 기능을 제공하나요?

대부분의 게이트웨이는 다음 기능을 제공할 수 있습니다(일부 기능은 다른 프레임워크나 미들웨어의 도움이 필요합니다).

- **요청 전달**: 요청을 대상 마이크로서비스로 전달합니다.
- **로드 밸런싱**: 각 마이크로서비스 인스턴스의 부하 상황 또는 구체적인 로드 밸런싱 전략 설정에 따라 요청을 동적으로 로드 밸런싱합니다.
- **보안 인증**: 사용자 요청의 신원을 검증하여 신뢰할 수 있는 클라이언트만 API에 접근하도록 허용하며, RBAC 같은 방식으로 권한을 부여할 수도 있습니다.
- **파라미터 검증**: 파라미터 매핑과 검증 로직을 지원합니다.
- **로그 기록**: 모든 요청의 행위 로그를 기록하여 이후에 활용합니다.
- **모니터링 및 알림**: 비즈니스 지표, 머신 지표, JVM 지표 등을 모니터링하고 이에 맞는 알림 메커니즘을 제공합니다.
- **트래픽 제어**: 요청 트래픽을 제어합니다. 즉, 특정 시점 안에 들어오는 요청 수를 제한합니다.
- **Circuit Breaker와 서비스 저하(Fallback)**: 요청 통계 정보를 실시간으로 모니터링하다가 설정된 실패 임계값에 도달하면 자동으로 회로를 차단(Circuit Breaker)하고 기본값을 반환합니다.
- **응답 캐시**: 사용자 요청이 정적이거나 갱신이 잦지 않은 데이터를 가져오는 것이라면, 일정 시간 동안 여러 번 요청해도 얻는 데이터가 같을 가능성이 높습니다. 이런 경우 응답을 캐시해 둘 수 있습니다. 그러면 사용자 요청은 게이트웨이 계층에서 바로 응답 데이터를 받을 수 있어 비즈니스 서비스에 접근할 필요가 없고, 비즈니스 서비스의 부담이 줄어듭니다.
- **응답 집계**: 경우에 따라 사용자 요청이 가져와야 하는 응답 내용이 여러 비즈니스 서비스에서 올 수 있습니다. 범용 게이트웨이는 단순한 집계는 할 수 있지만, 복잡한 집계는 BFF(Backend For Frontend)나 GraphQL 계층에 두는 것이 더 권장됩니다. 비즈니스 오케스트레이션 로직이 인프라 계층에 쌓이는 것을 피하기 위해서입니다.
- **카나리 릴리스**: 요청을 서로 다른 서비스 버전으로 동적으로 분기합니다(가장 기본적인 형태의 카나리 릴리스).
- **예외 처리**: 비즈니스 서비스가 반환한 예외 응답을 게이트웨이 계층에서 사용자에게 돌려주기 전에 변환 처리할 수 있습니다. 이렇게 하면 비즈니스 측이 반환한 예외 세부 정보를 숨기고, 사용자 친화적인 오류 메시지로 바꾸어 반환할 수 있습니다.
- **API 문서**: API를 조직 밖의 개발자에게 노출할 계획이라면 Swagger나 OpenAPI 같은 API 문서 사용을 반드시 고려해야 합니다.
- **프로토콜 변환**: 프로토콜 변환을 통해 REST, AMQP, Dubbo 등 서로 다른 스타일과 구현 기술을 가진 백엔드 마이크로서비스를 통합하고, Web/Mobile, 오픈 플랫폼 같은 특정 클라이언트에 통일된 서비스를 제공합니다.
- **인증서 관리**: SSL 인증서를 API 게이트웨이에 배포하고 하나의 통합 진입점에서 관리하므로, 인증서를 교체할 때의 복잡도가 줄어듭니다.

다만 게이트웨이가 모든 로직을 떠맡기에는 적합하지 않다는 점에 유의해야 합니다. 강한 비즈니스 규칙 검증, 복잡한 필드 매핑, 긴 트랜잭션, 장기 연결 비즈니스 로직, 세밀한 비즈니스 권한 부여 등은 보통 비즈니스 서비스, BFF 또는 GraphQL 계층에서 처리하는 것이 좋습니다. 게이트웨이는 프로토콜 수준의, 범용적이고 서비스 횡단적인 기능에 더 적합하며, 유지보수하기 어려운 "거대 모놀리식 게이트웨이"로 진화하는 것을 피해야 합니다.

아래 그림은 [100억 규모 API 게이트웨이 서비스 Shepherd의 설계와 구현 - 메이퇀 기술팀 - 2021](https://mp.weixin.qq.com/s/iITqdIiHi3XGKq6u6FRVdg)(중국어 글)이라는 글에서 가져왔습니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/api-gateway/up-35e102c633bbe8e0dea1e075ea3fee5dcfb.png)

## 대표적인 게이트웨이 시스템에는 어떤 것이 있나요?

### Netflix Zuul

Zuul은 Netflix가 개발한, 동적 라우팅, 모니터링, 탄력성, 보안을 제공하는 게이트웨이 서비스입니다. Java 기술 스택으로 개발되었고 Eureka, Ribbon, Hystrix 등의 컴포넌트와 함께 사용할 수 있습니다.

Zuul의 핵심 아키텍처는 다음과 같습니다.

![Zuul 핵심 아키텍처](https://oss.javaguide.cn/github/javaguide/distributed-system/api-gateway/zuul-core-architecture.webp)

Zuul은 주로 필터(AOP와 유사)를 통해 요청을 필터링하여 게이트웨이에 필요한 각종 기능을 구현합니다.

![Zuul 요청 라이프사이클](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/zuul-request-lifecycle.webp)

요청을 처리하는 필터를 직접 만들 수 있고, Zuul 생태계에도 바로 가져다 쓸 수 있는 필터가 많이 있습니다. 예를 들어 Rate Limiting은 커뮤니티 확장인 [spring-cloud-zuul-ratelimit](https://github.com/marcosbarbero/spring-cloud-zuul-ratelimit)을 사용할 수 있습니다(여기서는 단지 예시입니다). 구분해야 할 점은, Hystrix는 주로 Circuit Breaker, 타임아웃, 서비스 저하(Fallback), 스레드 풀/세마포어 격리를 담당하며 엄밀한 의미의 QPS Rate Limiting 컴포넌트는 아니라는 것입니다.

```xml
<dependency>
  <groupId>org.springframework.cloud</groupId>
    <artifactId>spring-cloud-starter-netflix-zuul</artifactId>
</dependency>
<dependency>
    <groupId>com.marcosbarbero.cloud</groupId>
    <artifactId>spring-cloud-zuul-ratelimit</artifactId>
    <version>2.2.0.RELEASE</version>
</dependency>
```

[Zuul 1.x](https://netflixtechblog.com/announcing-zuul-edge-service-in-the-cloud-ab3af5be08ee)는 동기 IO 기반이라 성능이 좋지 않습니다. [Zuul 2.x](https://netflixtechblog.com/open-sourcing-zuul-2-82ea476cb2b3)는 Netty 기반으로 비동기 IO를 구현해 성능이 크게 개선되었습니다.

![Zuul2 아키텍처](https://oss.javaguide.cn/github/javaguide/distributed-system/api-gateway/zuul2-core-architecture.png)

> **중요 안내**: Spring Cloud Netflix의 Zuul 1.x, Ribbon, Hystrix 등의 모듈은 이미 유지보수 모드(maintenance mode)에 들어갔고, Spring Cloud 주류 릴리스 트레인도 일찍이 Spring Cloud Gateway로 옮겨 갔습니다. Netflix가 Zuul 2.x를 오픈소스로 공개했지만 Zuul 2.x는 Spring Cloud 주류 버전에 통합되지 않았습니다. Spring Cloud 기술 스택의 신규 프로젝트라면 더 이상 Zuul 1.x를 선택하지 않는 것이 좋고, 기존 프로젝트는 리팩터링 시점에 맞춰 Spring Cloud Gateway나 다른 현대적인 게이트웨이로 점진적으로 마이그레이션해야 합니다.

- GitHub 주소: <https://github.com/Netflix/zuul>
- 공식 Wiki: <https://github.com/Netflix/zuul/wiki>

### Spring Cloud Gateway

Spring Cloud Gateway는 Spring Cloud 생태계에 속한 게이트웨이로, 오래된 게이트웨이 **Zuul**(정확히는 Zuul 1.x)을 대체하는 것을 목표로 탄생했습니다. 눈여겨볼 점은 Spring Cloud Gateway의 시작 시점이 Zuul 2.x보다 빨랐으며, 둘은 서로 다른 기술 진화 노선에 속한다는 것입니다.

#### Spring Cloud Gateway의 성능이 더 좋은 이유는 무엇인가요?

| 버전                     | IO 모델                 | 스레드 모델        | 처리량 | 지연 |
| ------------------------ | ----------------------- | ------------------ | ------ | ---- |
| **Zuul 1.x**             | 동기 블로킹(Servlet)    | 요청당 스레드 하나 | 낮음   | 높음 |
| **Zuul 2.x**             | 비동기 논블로킹(Netty)  | 이벤트 루프        | 높음   | 낮음 |
| **Spring Cloud Gateway** | 비동기 논블로킹(Netty)  | 이벤트 루프        | 높음   | 낮음 |

Spring Cloud Gateway는 기존의 Spring Web MVC가 아니라 **Spring WebFlux**를 기반으로 구현되었습니다. Spring WebFlux는 **Reactor** 라이브러리로 리액티브 프로그래밍 모델을 구현하며, 내부적으로는 **Netty** 기반의 비동기 논블로킹 I/O를 사용합니다.

**리액티브 프로그래밍의 장점**:

- **논블로킹 I/O**: 요청마다 독립 스레드를 할당할 필요가 없어, 적은 수의 스레드로 많은 동시 연결을 처리할 수 있습니다
- **백프레셔(Backpressure) 메커니즘**: Reactor의 백프레셔는 주로 게이트웨이 프로세스 내부의 리액티브 체인에 작용하여, 처리 중(in-flight)인 요청이 스스로를 짓누르는 것을 막습니다. 엔드 투 엔드 과부하 보호는 여전히 명시적인 Rate Limiting, 벌크헤드, 타임아웃, Circuit Breaker에 의존해야 하며, 예를 들어 `RequestRateLimiter`, `CircuitBreaker` 같은 필터가 있습니다
- **높은 리소스 활용률**: 스레드 컨텍스트 스위칭 오버헤드가 크게 줄어듭니다

#### 핵심 개념

Spring Cloud Gateway의 핵심 컴포넌트는 세 부분으로 구성됩니다.

1. **Route(라우트)**: 게이트웨이의 기본 구성 요소로, ID, 대상 URI, Predicate 집합, Filter 집합으로 이루어집니다
2. **Predicate(조건자)**: Java 8의 `Predicate` 함수형 인터페이스를 기반으로 구현되며, HTTP 요청(경로, 메서드, 요청 헤더 등)을 매칭하는 데 사용됩니다. 예: `Path=/api/users/**`, `Method=GET`, `Header=X-Request-Id, \d+`. 여러 Predicate는 논리 AND로 조합됩니다
3. **Filter(필터)**: `GatewayFilter`의 인스턴스로, 요청이 다운스트림 서비스로 전송되기 전 또는 후에 요청과 응답을 수정하는 데 사용됩니다

Spring Cloud Gateway와 Zuul 2.x는 모두 필터로 요청을 처리하지만, Spring Cloud Gateway는 Spring 생태계(Eureka, Consul, Config 등)와의 통합이 더 긴밀합니다. 현재 Java 기술 스택의 신규 프로젝트에서는 Spring Cloud Gateway가 보통 더 주류인 선택입니다. 참고로 Spring Cloud Gateway 4.x/5.x 문서에서는 이미 Server와 Proxy Exchange 두 가지 형태를 함께 제공하고, 각각 WebFlux와 Web MVC 호환 경로를 제공합니다. Servlet 기술 스택에 익숙하고 리액티브 프로그래밍의 복잡도를 당장 도입하고 싶지 않은 팀은 Spring Cloud Gateway Server MVC도 평가해 볼 수 있습니다.

기능의 경계도 분명히 해 둘 필요가 있습니다. Spring Cloud Gateway는 `RequestRateLimiter` 필터를 내장하고 있으며 일반적인 Redis 구현은 토큰 버킷 알고리즘을 기반으로 하지만, Redis 기반 Rate Limiting에는 해당 reactive Redis 의존성을 추가로 도입해야 합니다. Circuit Breaker 기능은 Spring Cloud CircuitBreaker가 Resilience4j를 적응시키는 방식으로 제공되며, `spring-cloud-starter-circuitbreaker-reactor-resilience4j` 같은 의존성을 추가로 도입해야 합니다. 라우트 설정 역시 "인메모리 설정"만 있는 것이 아니어서, 기본적으로 YAML에 작성할 수 있고 `RouteDefinitionRepository`, Redis 라우트 저장소 또는 커스텀 구현을 통해 외부 설정을 연동한 뒤 갱신 메커니즘과 결합해 동적으로 반영할 수도 있습니다.

- GitHub 주소: <https://github.com/spring-cloud/spring-cloud-gateway>
- 공식 사이트: <https://spring.io/projects/spring-cloud-gateway>

### OpenResty

공식 소개에 따르면 다음과 같습니다.

> OpenResty는 Nginx와 Lua를 기반으로 한 고성능 Web 플랫폼으로, 내부에 많은 우수한 Lua 라이브러리, 서드파티 모듈, 그리고 대부분의 의존 항목이 통합되어 있습니다. 초고동시성과 높은 확장성을 갖춘 동적 Web 애플리케이션, Web 서비스, 동적 게이트웨이를 편리하게 구축하는 데 사용됩니다.

![OpenResty, Nginx, Lua의 관계](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gatewaynginx-lua-openresty.png)

OpenResty는 Nginx를 기반으로 하며, 주로 Nginx의 뛰어난 고동시성 처리 능력을 높이 평가한 것입니다. 다만 Nginx는 C 언어로 개발되었기 때문에 2차 개발의 진입 장벽이 높습니다. Nginx에서 자체 로직이나 기능을 구현하려면 C 언어로 모듈을 작성하고 Nginx를 다시 컴파일해야 합니다.

이 문제를 해결하기 위해 OpenResty는 `ngx_http_lua_module`, `ngx_stream_lua_module` 등의 모듈을 통합하고 유지보수하며 Lua/LuaJIT를 Nginx에 결합했습니다. 덕분에 Nginx 내부에 Lua 스크립트를 내장할 수 있고, 간단한 Lua 언어로 게이트웨이 기능을 확장할 수 있습니다. 예를 들어 사용자 정의 라우팅 규칙, 필터, 캐시 전략 등을 구현할 수 있습니다.

> Lua는 매우 빠른 동적 스크립트 언어로, 실행 속도가 C 언어에 근접합니다. LuaJIT는 Lua의 JIT(Just-In-Time) 컴파일러로, Lua 코드의 실행 효율을 크게 높일 수 있습니다. LuaJIT는 자주 쓰는 Lua 함수와 유틸리티 라이브러리를 미리 컴파일해 캐시해 두므로, 다음 호출 때 캐시된 바이트코드를 바로 사용할 수 있어 실행 속도가 크게 빨라집니다.

OpenResty 입문과 게이트웨이 보안 실전에 대해서는 이 글을 추천합니다: [모든 백엔드 개발자가 알아야 할 OpenResty 입문과 게이트웨이 보안 실전](https://mp.weixin.qq.com/s/3HglZs06W95vF3tSa3KrXw)(중국어 글).

- GitHub 주소: <https://github.com/openresty/openresty>
- 공식 사이트 주소: <https://openresty.org/>

### Kong

Kong은 [OpenResty](https://github.com/openresty/)(Nginx + Lua)를 기반으로 한 고성능, 클라우드 네이티브, 확장 가능하고 생태계가 풍부한 게이트웨이 시스템으로, 주로 3개의 컴포넌트로 구성됩니다.

- Kong Server: Nginx 기반 서버로, API 요청을 받는 데 사용됩니다.
- PostgreSQL: 운영 데이터를 저장하는 데 사용됩니다(전통적인 데이터베이스 모드). Kong은 초기에는 Cassandra도 지원했지만, Kong Gateway 3.4부터 Cassandra DB 지원이 제거되었으므로 신규 배포에서는 Cassandra를 선택하지 않는 것이 좋습니다.
- Kong Manager: 공식 UI 관리 도구로, 시각적인 API 관리, 모니터링, 설정 기능을 제공합니다(OSS 오픈소스 버전과 Enterprise 엔터프라이즈 버전이 있습니다). RESTful Admin API로 관리할 수도 있습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/kong-way.webp)

Kong의 전통적인 모드는 외부 데이터베이스에 설정을 저장하므로 아키텍처가 비교적 복잡하고, 데이터베이스 계층의 고가용성을 별도로 보장해야 합니다. 하지만 **Kong 1.1** 버전부터는 **DB-less 모드(무 데이터베이스 모드)**를 지원합니다.

- **전통 모드**: PostgreSQL에 설정을 저장하며, Admin API를 통해 API 데이터를 영속적으로 관리해야 하는 시나리오에 적합합니다
- **DB-less 모드**: 선언형 설정 파일로 관리하며, 데이터베이스를 배포할 필요가 없어 아키텍처가 더 가볍습니다
- **Hybrid 모드**: 컨트롤 플레인은 데이터베이스로 설정을 관리하고, 데이터 플레인은 데이터베이스에 직접 연결하지 않습니다. 다중 클러스터, 리전 간 설정 배포에 적합합니다
- **Kubernetes Ingress 모드**: ConfigMap 또는 CRD(Kubernetes Custom Resource Definitions)로 설정을 관리하며 데이터베이스가 필요 없습니다. K8s 환경의 주류 사용법입니다

> **참고**: 이 글에서 이후에 논의하는 Kong의 고가용성 문제는 주로 전통적인 데이터베이스 모드를 대상으로 합니다. K8s 환경에서 Ingress Controller 모드를 쓰거나 DB-less/Hybrid 모드를 쓰는 경우에는 아키텍처와 운영 관점이 뚜렷하게 다릅니다.

Kong은 플러그인 메커니즘으로 기능을 확장하며, 플러그인은 API 요청-응답 사이클의 라이프사이클 중에 실행됩니다. 예를 들어 서비스에 Zipkin 플러그인을 활성화하려면 다음과 같이 합니다.

```shell
$ curl -X POST http://kong:8001/services/{service}/plugins \
    --data "name=zipkin"  \
    --data "config.http_endpoint=http://your.zipkin.collector:9411/api/v2/spans" \
    --data "config.sample_ratio=0.001"
```

Kong 자체가 Lua 애플리케이션이며, OpenResty 위에 한 겹을 더 씌운 애플리케이션입니다. 결국 Lua를 Nginx에 내장하는 방식으로 Nginx에 프로그래밍 능력을 부여한 것이고, 그래서 플러그인 형태로 Nginx 계층에서 상상할 수 있는 거의 무한한 일을 할 수 있습니다. 예를 들어 Rate Limiting, 보안 접근 정책, 라우팅, 로드 밸런싱 등입니다. Kong 플러그인을 작성한다는 것은 Kong 플러그인 작성 규약에 따라 자신만의 Lua 스크립트를 작성하고, 이를 Kong에 로드한 뒤 참조하는 것입니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/kong-gateway-overview.png)

Lua 외에도 Kong은 해당 PDK(플러그인 개발 키트) 덕분에 Go, JavaScript, Python 등의 언어로 플러그인을 개발할 수도 있습니다.

Kong 플러그인에 대한 자세한 소개는 공식 문서를 읽어 보시길 추천합니다: <https://docs.konghq.com/gateway/latest/kong-plugins/>. 꽤 자세히 쓰여 있습니다.

- GitHub 주소: <https://github.com/Kong/kong>
- 공식 사이트 주소: <https://konghq.com/kong>

### APISIX

APISIX는 OpenResty와 etcd를 기반으로 한 고성능, 클라우드 네이티브, 확장 가능한 게이트웨이 시스템입니다.

> etcd는 Go 언어로 개발된 오픈소스 고가용성 분산 Key-Value 저장 시스템으로, Raft 프로토콜로 분산 합의를 수행합니다.

전통적인 API 게이트웨이와 비교하면 APISIX는 동적 라우팅과 플러그인 핫 로딩을 갖추고 있어 마이크로서비스 시스템의 API 관리에 특히 적합합니다. 또한 APISIX는 SkyWalking(분산 추적 시스템), Zipkin(분산 추적 시스템), Prometheus(모니터링 시스템) 같은 DevOps 생태계 도구와의 연동도 매우 편리합니다.

![APISIX 아키텍처 다이어그램](https://oss.javaguide.cn/github/javaguide/distributed-system/api-gateway/apisix-architecture.png)

Nginx와 Kong의 대체 프로젝트인 APISIX는 2020-07-15에 Apache 탑레벨 프로젝트가 되었습니다. 중국 내에서는 이미 많은 유명 기업(예: 진산, 유짠, 아이치이, 텐센트, 베이커)이 APISIX로 핵심 비즈니스 트래픽을 처리하고 있습니다.

APISIX는 라우팅의 동적성, etcd 기반 설정 핫 업데이트, 플러그인 생태계, 콘솔 등의 측면에서 Kong과 강하게 경쟁합니다. 다만 API 게이트웨이의 성능 비교는 버전, 배포 토폴로지, 라우트 수, 플러그인 체인 길이, 요청 본문 크기, TLS 사용 여부, 연결 재사용 방식에 크게 좌우되므로, 자신의 시나리오에 맞게 벤치마크를 수행하시고 어느 벤더의 마케팅 수치도 그대로 가져다 쓰지 않는 것이 좋습니다.

APISIX도 커스텀 플러그인 개발을 지원합니다. 개발자는 Lua 언어로 플러그인을 개발할 수 있을 뿐 아니라, 아래 두 가지 방식으로 Lua 언어를 학습하는 비용을 피할 수도 있습니다.

- Plugin Runner를 통해 더 많은 주류 프로그래밍 언어(예: Java, Python, Go 등)를 지원합니다. 이 방식에서는 백엔드 엔지니어가 로컬 RPC 통신을 통해 익숙한 프로그래밍 언어로 APISIX 플러그인을 개발할 수 있습니다. 이렇게 하면 개발 비용이 줄고 개발 효율이 높아지는 장점이 있지만, 성능 면에서는 약간의 손실이 있습니다.
- Wasm(WebAssembly)으로 플러그인을 개발합니다. Wasm이 APISIX에 내장되어 있어서, 사용자는 Wasm 바이트코드로 컴파일해 APISIX 안에서 실행할 수 있습니다.

> Wasm은 스택 기반 가상 머신의 바이너리 명령어 형식으로, 컴파일된 기계어에 매우 가깝고 네이티브에 가까운 성능을 내도록 설계된 저수준 어셈블리 언어입니다. Wasm은 원래 브라우저를 위해 만들어졌지만, 기술이 성숙하면서 서버 측에서도 점점 더 많은 사용 사례가 나타나고 있습니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/api-gateway/up-a240d3b113cde647f5850f4c7cc55d4ff5c.png)

- GitHub 주소: <https://github.com/apache/apisix>
- 공식 사이트 주소: <https://apisix.apache.org/zh/>

### ShenYu

ShenYu는 WebFlux 기반의 확장 가능한 고성능 리액티브 게이트웨이로, Apache 탑레벨 오픈소스 프로젝트입니다.

![ShenYu 아키텍처](https://oss.javaguide.cn/github/javaguide/distributed-system/api-gateway/shenyu-architecture.png)

ShenYu는 플러그인으로 기능을 확장하며, 플러그인은 ShenYu의 핵심이고 확장 가능하며 핫 플러깅도 가능합니다. 플러그인마다 서로 다른 기능을 구현합니다. ShenYu에는 Rate Limiting, Circuit Breaker, 전달, 재작성(rewrite), 리다이렉트, 라우트 모니터링 같은 플러그인이 기본 제공됩니다.

- GitHub 주소: <https://github.com/apache/shenyu>
- 공식 사이트 주소: <https://shenyu.apache.org/>

### 게이트웨이 비교 한눈에 보기

| 특성               | Zuul 1.x                              | Zuul 2.x                | Spring Cloud Gateway                                                      | Kong                                  | APISIX                  | ShenYu                      |
| ------------------ | ------------------------------------- | ----------------------- | ------------------------------------------------------------------------- | ------------------------------------- | ----------------------- | --------------------------- |
| **IO 모델**        | 동기 블로킹                           | 비동기 논블로킹         | 비동기 논블로킹                                                           | 비동기 논블로킹                       | 비동기 논블로킹         | 비동기 논블로킹             |
| **하위 기술**      | Servlet                               | Netty                   | WebFlux/Server MVC + Netty/Servlet 컨테이너                               | OpenResty(Nginx + Lua)                | OpenResty + etcd        | WebFlux + Netty             |
| **성능**           | 낮음                                  | 높음                    | 높음                                                                      | 매우 높음                             | 매우 높음               | 높음                        |
| **동적 설정**      | 기본적으로 재시작 필요, 확장 가능     | 지원, 자체 체계 구축 필요 | 지원                                                                    | 지원                                  | 지원(핫 업데이트)       | 지원                        |
| **설정 저장소**    | 로컬 설정/메모리                      | 사용자 정의             | 기본 YAML/메모리, Redis나 사용자 정의 라우트 저장소 연동 가능             | PostgreSQL / YAML / K8s CRD           | etcd(분산)              | 메모리/데이터베이스/레지스트리 |
| **Rate Limiting과 Circuit Breaker** | Rate Limiting은 확장에 의존, Circuit Breaker는 Hystrix | 통합 필요 | Rate Limiting은 `RequestRateLimiter` 내장, Circuit Breaker는 CircuitBreaker 연동 필요 | 플러그인 | 플러그인 | 플러그인 |
| **생태계**         | Netflix(유지보수 모드)                | Netflix                 | Spring Cloud                                                              | Kong / 플러그인 생태계                | Apache                  | Apache                      |
| **운영 복잡도**    | 낮음                                  | 중간                    | 낮음~중간                                                                 | 중간(DB-less) / 높음(DB Mode)         | 중간                    | 중간                        |
| **학습 곡선**      | 완만                                  | 완만                    | 완만~중간                                                                 | 가파름(Lua)                           | 가파름(Lua)             | 완만(Java)                  |
| **적합한 시나리오** | 레거시 시스템 유지보수               | Netflix 기존 체계       | Spring Cloud 생태계                                                       | 클라우드 네이티브, 다중 언어          | 클라우드 네이티브, 고성능 | Java 생태계               |

위 표의 "성능"은 경험에 따른 등급일 뿐이며 벤치마크를 대체할 수 없습니다. 실제 성능은 라우트 수, 플러그인 체인 길이, 요청 본문 크기, TLS 사용 여부, 연결 재사용률, 로그 샘플링률, 다운스트림 지연 등의 요인에 영향을 받습니다. 선정 전에 wrk2, vegeta, k6 같은 도구로 자신의 트래픽 프로파일에서 다시 측정해 보고, 단순한 QPS만 볼 것이 아니라 P99/P999 지연, 오류율, CPU/메모리 사용량을 중점적으로 관찰하시길 권장합니다.

## 어떻게 선택하나요?

API 게이트웨이를 선택할 때는 기술 스택, 성능 요구 사항, 팀 역량, 운영 비용을 종합적으로 고려해야 합니다.

### 2계층 게이트웨이 아키텍처

중대형 마이크로서비스 체계에서는 게이트웨이를 두 계층으로 나누는 것이 흔한 방식입니다.

- **트래픽 게이트웨이**: 보통 엣지 계층에 배포되며 Kong, APISIX, Nginx/OpenResty, Envoy Gateway 등을 선택할 수 있습니다. SSL 종료, WAF, 전역 Rate Limiting, IP 블랙/화이트리스트, DDoS 방어, 프로토콜 적응 등 인프라 성격이 강한 기능을 담당합니다.
- **비즈니스 게이트웨이**: 보통 내부망에 배포되며 Spring Cloud Gateway, ShenYu 또는 자체 개발 게이트웨이를 선택할 수 있습니다. 마이크로서비스 라우팅, 세밀한 인가, 파라미터 검증, 카나리 라우팅, 비즈니스 측 관측 등 비즈니스 시스템에 더 가까운 기능을 담당합니다.

시스템 규모가 작고 비즈니스 도메인이 단일하며 팀 인력이 제한적이라면 단일 계층 게이트웨이가 보통 더 간단합니다. 외부 트래픽 거버넌스와 내부 비즈니스 라우팅의 책임이 서로 간섭하기 시작할 때 두 계층으로 나누는 편이 더 안정적입니다. 팀이 이미 Service Mesh를 전면적으로 사용하고 있다면 Envoy/Istio Ingress가 남북(North-South) 방향 트래픽 진입점을 직접 맡도록 평가해 볼 수도 있으며, 프록시 계층이 너무 많아지는 것을 피할 수 있습니다.

| 시나리오                     | 권장 방안                                                         | 이유                                                                            |
| ---------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Spring Cloud 생태계**      | Spring Cloud Gateway                                              | Spring Boot/Spring Cloud와 매끄럽게 통합되고 설정이 간단함                      |
| **고성능 / 클라우드 네이티브** | APISIX                                                          | etcd 기반 핫 업데이트, 뛰어난 성능, 클라우드 네이티브 아키텍처                  |
| **다중 언어 생태계**         | Kong                                                              | 플러그인이 풍부하고, 다중 언어 개발을 지원하며, 커뮤니티가 성숙함               |
| **Netflix 기존 체계**        | 현 상태를 유지하며 마이그레이션 계획 수립                         | Zuul 1.x, Ribbon, Hystrix 등은 이미 유지보수 모드이며, 신규 프로젝트에서는 계속 확장하는 것을 권장하지 않음 |
| **2계층 아키텍처**           | Kong/APISIX/Envoy(트래픽 게이트웨이) + Spring Cloud Gateway(비즈니스 게이트웨이) | 트래픽 게이트웨이는 SSL, WAF, 전역 Rate Limiting을 처리하고, 비즈니스 게이트웨이는 마이크로서비스 인가, 파라미터 검증, 카나리 라우팅을 처리함 |

## 참고

- Spring Cloud Gateway 공식 문서: <https://docs.spring.io/spring-cloud-gateway/reference/>
- Spring Cloud Netflix 유지보수 모드 안내: <https://cloud.spring.io/spring-cloud-netflix/multi/multi__modules_in_maintenance_mode.html>
- Kong Gateway 3.4 Breaking Changes: <https://docs.konghq.com/gateway/latest/breaking-changes/34x/>
- ASF, Apache APISIX의 탑레벨 프로젝트 승격 발표: <https://news.apache.org/foundation/entry/the-apache-software-foundation-announces66>
- RFC 9113 HTTP/2: <https://www.ietf.org/rfc/rfc9113.html>
- Kong 플러그인 개발 튜토리얼[쉽게 이해하기](중국어 글): <https://cloud.tencent.com/developer/article/2104299>
- API 게이트웨이 Kong 실전(중국어 글): <https://xie.infoq.cn/article/10e4dab2de0bdb6f2c3c93da6>
- Spring Cloud Gateway 원리 소개와 적용(중국어 글): <https://blog.fintopia.tech/60e27b0e2078082a378ec5ed/>
- 마이크로서비스는 왜 API 게이트웨이가 필요한가?(중국어 글): <https://apisix.apache.org/zh/blog/2023/03/08/why-do-microservices-need-an-api-gateway/>
