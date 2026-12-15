---
title: "Spring Cloud Gateway 면접 질문 정리: 라우팅, Predicate, Filter, Rate Limiting과 Circuit Breaker, 동작 원리"
category: 분산
description: Spring Cloud Gateway의 자주 나오는 면접 질문을 정리했으며, 핵심 개념, 라우트 매칭, Predicate, GatewayFilter, GlobalFilter, Rate Limiting과 Circuit Breaker, 로드 밸런싱, CORS 처리와 흔한 운영 문제를 다룹니다.
tag:
  - API 게이트웨이
  - Spring Cloud
head:
  - - meta
    - name: keywords
      content: Spring Cloud Gateway,Spring Cloud Gateway 면접 질문,API 게이트웨이,Predicate,GatewayFilter,GlobalFilter,게이트웨이 Rate Limiting,게이트웨이 Circuit Breaker,마이크로서비스 게이트웨이
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/spring-cloud-gateway-questions.md

> 이 글은 [6000자 | 그림 16장 | Spring Cloud Gateway 원리 깊이 이해하기 - 우콩의 아키텍처 이야기](https://mp.weixin.qq.com/s/XjFYsP1IUqNzWqXZdJn-Aw)(중국어 글)를 재구성하고 보완한 것입니다.

이 글은 Spring Cloud Gateway의 면접 단골 포인트만 다룹니다. API 게이트웨이가 왜 존재하는지, 게이트웨이와 RPC의 관계는 무엇인지, Zuul / Gateway / Kong / APISIX 중 무엇을 골라야 하는지가 아직 정리되지 않았다면 먼저 [API 게이트웨이 상세 설명](distributed-system--api-gateway.md)을 보시기 바랍니다.

## Spring Cloud Gateway란 무엇인가요?

Spring Cloud Gateway는 Spring Cloud 생태계에 속한 게이트웨이로, 주로 **Zuul 1.x**를 대체하려는 목표로 만들어졌습니다. Zuul 1.x는 Servlet 블로킹 I/O 아키텍처 기반이어서 고동시성 시나리오에서 성능에 한계가 있습니다. Zuul 2.x는 Netty 논블로킹 아키텍처를 채택했지만 Spring Cloud 공식에서는 Zuul 2.x를 정식으로 통합하지 않았습니다. Spring Cloud Gateway는 Zuul 2.x보다 먼저 시작되었습니다.

게이트웨이의 성능을 높이기 위해 Spring Cloud Gateway는 Spring WebFlux를 기반으로 합니다. Spring WebFlux는 Reactor 라이브러리로 리액티브 프로그래밍 모델을 구현하며, 하위에서는 Netty를 기반으로 동기 논블로킹 I/O를 구현합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/springcloud-gateway-%20demo.png)

Spring Cloud Gateway는 통일된 라우팅 방식을 제공할 뿐 아니라, Filter 체인 방식으로 보안, 모니터링/메트릭, Rate Limiting 같은 게이트웨이의 기본 기능을 제공합니다.

Spring Cloud Gateway와 Zuul 2.x는 큰 차이가 없으며 둘 다 필터로 요청을 처리합니다. 다만 현재는 Zuul보다 Spring Cloud Gateway의 사용을 더 권장하며, Spring Cloud 생태계가 Gateway를 더 친화적으로 지원합니다.

- GitHub 주소： <https://github.com/spring-cloud/spring-cloud-gateway>
- 공식 사이트： <https://spring.io/projects/spring-cloud-gateway>

## Spring Cloud Gateway의 동작 흐름은 어떻게 되나요?

Spring Cloud Gateway의 동작 흐름은 다음 그림과 같습니다.

![Spring Cloud Gateway의 동작 흐름](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/spring-cloud-gateway-workflow.png)

이 그림은 Spring 공식 블로그에 실린 것이며, 원문 주소는 <https://spring.io/blog/2022/08/26/creating-a-custom-spring-cloud-gateway-filter>입니다.

구체적인 흐름 분석은 다음과 같습니다.

1. **라우트 판단**: 클라이언트의 요청이 게이트웨이에 도착하면 먼저 Gateway Handler Mapping이 처리합니다. 여기서 Predicate(조건자) 판단을 수행하여 어떤 라우트 규칙에 부합하는지 확인하고, 이 라우트가 백엔드의 특정 서비스로 매핑됩니다.
2. **요청 필터링**: 이후 요청은 Gateway Web Handler에 도달합니다. 여기에는 많은 필터가 있으며 필터 체인(Filter Chain)을 구성합니다. 이 필터들은 요청을 가로채 수정할 수 있습니다. 예를 들어 요청 헤더 추가, 파라미터 검증 등이 있으며, 오수를 정화하는 것과 약간 비슷합니다. 그런 다음 요청을 실제 백엔드 서비스로 전달합니다. 이러한 필터는 논리적으로 Pre-Filters라고 부를 수 있으며, Pre는 "~이전"으로 이해하면 됩니다.
3. **서비스 처리**: 백엔드 서비스가 요청을 처리합니다.
4. **응답 필터링**: 백엔드가 결과를 처리한 뒤 Gateway의 필터로 돌려보내면 필터가 다시 한번 처리하며, 논리적으로 Post-Filters라고 부를 수 있습니다. Post는 "~이후"로 이해하면 됩니다.
5. **응답 반환**: 응답이 필터 처리를 거친 뒤 클라이언트에 반환됩니다.

정리: 클라이언트의 요청은 먼저 매칭 규칙을 통해 적합한 라우트를 찾아 구체적인 서비스로 매핑됩니다. 이후 요청이 필터 처리를 거쳐 구체적인 서비스로 전달되고, 서비스가 처리한 뒤 다시 필터 처리를 거쳐 마지막으로 클라이언트에 반환됩니다.

## Spring Cloud Gateway의 Predicate(조건자)란 무엇인가요?

Predicate(조건자)라는 말은 다소 추상적으로 들리지만, 요청 조건을 한 번 판단하는 것으로 이해할 수 있습니다. 결과가 참이면 현재 라우트와 매칭되고, 거짓이면 다른 라우트와의 매칭을 계속합니다.

Gateway에서 클라이언트가 보낸 요청이 Predicate 조건을 만족하면 지정된 라우터에 매핑되어 지정된 서비스로 전달되어 처리됩니다.

Predicate 설정 예시는 다음과 같습니다. 두 개의 라우트 규칙이 설정되어 있고 predicates 설정이 하나 있어서, 요청 URL에 `api/thirdparty`가 포함되면 첫 번째 라우트 `route_thirdparty`에 매칭됩니다.

![Predicate 설정 예시](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/spring-cloud-gateway-predicate-example.png)

흔히 쓰는 라우트 Predicate 규칙은 다음 그림과 같습니다.

![Spring Cloud GateWay 라우트 Predicate 규칙](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/spring-cloud-gateway-predicate-rules.png)

## Spring Cloud Gateway에서 라우트와 Predicate는 어떤 관계인가요?

Route(라우트)와 Predicate(조건자)의 대응 관계는 다음과 같습니다.

![라우트와 Predicate의 대응 관계](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/spring-cloud-gateway-predicate-route.png)

- **일대다**: 하나의 라우트 규칙은 여러 Predicate를 포함할 수 있습니다. 위 그림에서 라우트 Route1에는 Predicate 세 개가 설정되어 있습니다.
- **동시 만족**: 하나의 라우트 규칙에 Predicate가 여러 개 있으면 모두 동시에 만족해야 매칭됩니다. 위 그림에서 라우트 Route2에는 Predicate 두 개가 설정되어 있으므로, 클라이언트가 보낸 요청은 이 두 Predicate를 동시에 만족해야 라우트 Route2에 매칭됩니다.
- **처음으로 매칭에 성공한 것**: 하나의 요청이 여러 라우트에 매칭될 수 있다면 처음으로 매칭에 성공한 라우트로 매핑됩니다. 위 그림처럼 클라이언트의 요청이 Route3과 Route4의 Predicate를 모두 만족하더라도, Route3이 설정 파일에서 더 앞에 있으므로 Route3에만 매칭됩니다.

## Spring Cloud Gateway에서 동적 라우팅은 어떻게 구현하나요?

Spring Cloud Gateway를 사용할 때 공식 문서가 제공하는 방안은 늘 설정 파일이나 코드 설정 방식에 기반합니다.

Spring Cloud Gateway는 마이크로서비스의 진입점이므로 재시작을 최대한 피해야 하는데, 설정을 바꾸면 서비스를 재시작해야 하는 현재 방식은 실제 운영 과정에서의 동적 갱신과 실시간 변경이라는 비즈니스 요구를 충족하지 못합니다. 그래서 Spring Cloud Gateway가 실행 중인 상태에서 게이트웨이를 동적으로 설정해야 합니다.

동적 라우팅을 구현하는 방법은 여러 가지이며, 그중 권장되는 방법 하나는 Nacos 레지스트리를 기반으로 하는 것입니다. Spring Cloud Gateway는 레지스트리에서 서비스의 메타데이터(예: 서비스 이름, 경로 등)를 가져온 뒤 이 정보를 바탕으로 라우트 규칙을 자동 생성할 수 있습니다. 이렇게 하면 서비스 인스턴스를 추가, 제거, 갱신할 때 게이트웨이가 자동으로 이를 감지해 라우트 규칙을 그에 맞게 조정하므로 라우트 설정을 수동으로 관리할 필요가 없습니다.

사실 이런 복잡한 단계를 직접 구현할 필요는 없으며, Nacos Server와 Spring Cloud Alibaba Nacos Config를 통해 설정의 동적 변경을 구현할 수 있습니다. 공식 문서 주소는 <https://github.com/alibaba/spring-cloud-alibaba/wiki/Nacos-config>입니다.

## Spring Cloud Gateway의 필터에는 어떤 것이 있나요?

필터 Filter는 요청과 응답 기준으로 두 가지로 나눌 수 있습니다.

- **Pre 유형**: 요청이 마이크로서비스로 전달되기 전에 요청을 가로채 수정합니다. 예를 들어 파라미터 검증, 권한 검증, 트래픽 모니터링, 로그 출력, 프로토콜 변환 등의 작업이 있습니다.
- **Post 유형**: 마이크로서비스가 요청을 처리한 뒤 게이트웨이로 응답을 반환하면 게이트웨이가 다시 처리할 수 있습니다. 예를 들어 응답 내용이나 응답 헤더 수정, 로그 출력, 트래픽 모니터링 등이 있습니다.

또 다른 분류는 필터 Filter가 작용하는 범위에 따른 구분입니다.

- **GatewayFilter**: 로컬 필터로, 단일 라우트 또는 일련의 라우트에 적용되는 필터입니다. 빨간색으로 표시된 것은 비교적 자주 쓰이는 필터입니다.
- **GlobalFilter**: 전역 필터로, 모든 라우트에 적용되는 필터입니다.

### 로컬 필터

흔히 쓰는 로컬 필터는 다음 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/spring-cloud-gateway-gatewayfilters.png)

구체적으로 어떻게 쓸까요? 여기 예시가 있습니다. URL이 매칭에 성공하면 URL에서 "api"를 제거합니다.

```yaml
filters: #필터
  - RewritePath=/api/(?<segment>.*),/$\{segment} # 이동 경로에 포함된 "api"를 빈 문자열로 치환
```

물론 필터를 직접 정의할 수도 있지만, 이 글에서는 자세히 다루지 않습니다.

### 전역 필터

흔히 쓰는 전역 필터는 다음 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/api-gateway/spring-cloud-gateway-globalfilters.png)

전역 필터의 가장 흔한 용도는 로드 밸런싱입니다. 설정은 다음과 같습니다.

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: route_member # 서드파티 마이크로서비스 라우트 규칙
          uri: lb://passjava-member # 로드 밸런싱, 레지스트리에 등록된 passjava-member 서비스로 요청 전달
          predicates: # Predicate
            - Path=/api/member/** # 프론트엔드 요청 경로에 api/member가 포함되면 이 라우트 규칙을 적용
          filters: #필터
            - RewritePath=/api/(?<segment>.*),/$\{segment} # 이동 경로에 포함된 api를 빈 문자열로 치환
```

여기에 키워드 `lb`가 있는데, 전역 필터 `LoadBalancerClientFilter`를 사용합니다. 이 라우트에 매칭되면 요청을 passjava-member 서비스로 전달하며 로드 밸런싱 전달도 지원합니다. 즉 먼저 passjava-member를 실제 마이크로서비스의 host와 port로 해석한 다음 실제 마이크로서비스로 전달합니다.

## Spring Cloud Gateway는 Rate Limiting을 지원하나요?

Spring Cloud Gateway에는 Rate Limiting 필터가 내장되어 있으며, 대응하는 인터페이스는 `RateLimiter`입니다. `RateLimiter` 인터페이스의 구현 클래스는 `RedisRateLimiter`(Redis + Lua 기반 Rate Limiting) 하나뿐이며, 제공하는 Rate Limiting 기능은 비교적 단순하고 사용하기도 쉽지 않습니다.

Sentinel 1.6.0 버전부터 Sentinel은 Spring Cloud Gateway 어댑터 모듈을 도입하여 두 가지 리소스 차원의 Rate Limiting을 제공합니다. route 차원과 사용자 정의 API 차원입니다. 즉 Spring Cloud Gateway는 Sentinel과 결합해 더 강력한 게이트웨이 트래픽 제어를 할 수 있습니다.

## Spring Cloud Gateway에서 전역 예외 처리는 어떻게 사용자 정의하나요?

SpringBoot 프로젝트에서는 전역 예외를 잡으려면 프로젝트에 `@RestControllerAdvice`와 `@ExceptionHandler`를 설정하면 됩니다. 하지만 이 방식은 Spring Cloud Gateway에서는 적용되지 않습니다.

Spring Cloud Gateway는 여러 가지 전역 처리 방식을 제공하며, 비교적 많이 쓰는 방식은 `ErrorWebExceptionHandler`를 구현하고 그 안의 `handle` 메서드를 재정의하는 것입니다.

```java
@Order(-1)
@Component
@RequiredArgsConstructor
public class GlobalErrorWebExceptionHandler implements ErrorWebExceptionHandler {
    private final ObjectMapper objectMapper;

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable ex) {
    // ...
    }
}
```

## 참고

- Spring Cloud Gateway 공식 문서：<https://cloud.spring.io/spring-cloud-gateway/reference/html/>
- Creating a custom Spring Cloud Gateway Filter：<https://spring.io/blog/2022/08/26/creating-a-custom-spring-cloud-gateway-filter>
- 전역 예외 처리 (중국어 글): <https://zhuanlan.zhihu.com/p/347028665>
