---
title: "서비스 Rate Limiting 상세 해설: 고정 윈도우, 슬라이딩 윈도우, 토큰 버킷, 리키 버킷과 분산 Rate Limiting"
description: 서비스 Rate Limiting의 원리와 구현을 상세히 설명합니다. 고정 윈도우, 슬라이딩 윈도우, 토큰 버킷, 리키 버킷 등 Rate Limiting 알고리즘과 Guava RateLimiter, Bucket4j, Sentinel, Redis Lua, Redisson을 이용한 단일 서버 Rate Limiting 및 분산 Rate Limiting 방안을 체계적으로 다룹니다.
category: 고가용성
icon: "mdi:speedometer-slow"
tag:
  - 서비스 제한(Rate Limiting)
  - 고동시성
head:
  - - meta
    - name: keywords
      content: 서비스 Rate Limiting,Rate Limiting 알고리즘,고정 윈도우,슬라이딩 윈도우,토큰 버킷,리키 버킷,단일 서버 Rate Limiting,분산 Rate Limiting,Guava RateLimiter,Bucket4j,Sentinel,Redis Lua,Redisson Rate Limiting,Rate Limiting 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
>
> 원문: <https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/high-availability/limit-request.md>

소프트웨어 시스템에서 Rate Limiting(요청 제한)이란 요청의 속도를 제한하여, 순간적으로 몰려드는 대량의 요청이 시스템을 무너뜨리지 않도록 하는 것입니다. 소프트웨어 시스템의 처리 능력에는 한계가 있기 때문입니다. 요청량이 시스템의 처리 능력을 넘어서면 시스템이 그대로 다운될 수도 있습니다.

Rate Limiting을 적용하면 사용자의 요청이 정상적으로 처리되지 않거나 즉시 처리되지 못할 수 있습니다. 하지만 이는 대개 시스템의 안정성을 고려해 내린 최선의 절충안입니다.

현실에서도 Rate Limiting은 곳곳에서 쓰입니다. 예를 들어 줄을 서서 표를 사는 것은, 많은 사용자가 한꺼번에 몰려들어 매표원이 처리하지 못하는 상황을 막기 위한 것입니다.

## 대표적인 Rate Limiting 알고리즘에는 어떤 것이 있나요?

이해하기 쉽고 구현도 간단한 4가지 Rate Limiting 알고리즘을 간단히 소개합니다.

> 이미지는 InfoQ의 글 [《분산 서비스 Rate Limiting 실전, 함정은 이미 모두 메워 두었습니다》](https://www.infoq.cn/article/Qg2tX8fyw5Vt-f3HH673)에서 가져왔습니다.

### 고정 윈도우 카운터 알고리즘

고정 윈도우는 곧 시간 윈도우입니다. 시간을 고정된 크기의 윈도우로 나누고, 각 윈도우 안에서 요청 수나 속도를 제한하는 방식입니다. 즉 고정 윈도우 카운터 알고리즘은 시스템이 단위 시간 동안 처리할 수 있는 요청 수를 정해 둡니다.

시스템의 어떤 API를 1분에 33번만 호출할 수 있도록 제한한다고 가정하면, 고정 윈도우 카운터 알고리즘의 구현 방식은 다음과 같습니다.

- 시간을 고정된 크기의 윈도우로 나눕니다. 여기서는 1분이 하나의 윈도우입니다.
- 변수 `counter`를 하나 두어 현재 API가 처리한 요청 수를 기록합니다. 초기값은 0입니다(API가 현재 1분 동안 아직 요청을 처리하지 않았다는 뜻입니다).
- 1분 안에 요청을 하나 처리할 때마다 `counter+1`을 하고, `counter=33`이 되면(즉 이 1분 동안 API가 이미 33번 호출되었다면) 이후의 요청은 모두 거부합니다.
- 1분이 지나면 `counter`를 0으로 초기화하고 다시 카운트를 시작합니다.

![고정 윈도우 카운터 알고리즘](https://static001.infoq.cn/resource/image/8d/15/8ded7a2b90e1482093f92fff555b3615.png)

장점: 구현이 간단하고 이해하기 쉽습니다.

단점:

- Rate Limiting이 충분히 매끄럽지 않습니다. 예를 들어 어떤 API를 분당 30번만 호출할 수 있도록 제한했는데, 처음 30초 동안 30개의 요청이 도착했다면 나머지 30초 동안은 요청을 처리할 수 없습니다. 이는 바람직하지 않으며 사용자 경험이 매우 나빠집니다!
- 윈도우 경계에서 트래픽이 급증하는 문제가 있습니다. 예를 들어 어떤 API를 1분에 1000번만 호출할 수 있도록 제한했는데, 첫 번째 1분의 마지막 1초에 1000개의 요청이 들어오고 두 번째 1분의 첫 1초에 다시 1000개의 요청이 들어오면, 새 윈도우의 카운터가 초기화되었기 때문에 불과 2초 사이에 2000개의 요청이 통과할 수 있습니다. 등가 QPS가 기대치인 `1000/60≈16.7`을 훨씬 넘어서게 됩니다.

### 슬라이딩 윈도우 카운터 알고리즘

**슬라이딩 윈도우 카운터 알고리즘**은 고정 윈도우 카운터 알고리즘의 업그레이드 버전이라 할 수 있으며, Rate Limiting의 단위(granularity)가 더 작습니다.

슬라이딩 윈도우 카운터 알고리즘이 고정 윈도우 카운터 알고리즘에 비해 개선한 점은 **고정 윈도우 하나를 여러 개의 더 작은 서브 윈도우(칸)로 나눈다**는 것입니다.

예를 들어 API가 분당 최대 60개의 요청을 통과시킨다면, 1초 단위로 60개의 칸으로 나누고 각 칸에 그 1초 동안 통과시킨 횟수를 기록할 수 있습니다. 새 요청이 도착하면 먼저 윈도우를 현재 칸으로 밀고(slide), 60개 칸의 카운트 합계를 확인합니다. 이전에 10번만 통과시켰고 이번 1초에 2번이 더 들어왔다면 모두 통과시킬 수 있습니다. 여기서 제한하는 것은 윈도우 전체의 총량입니다.

당연히 **슬라이딩 윈도우의 칸을 많이 나눌수록 윈도우가 더 매끄럽게 이동하고, Rate Limiting 통계도 더 정확해집니다.**

![슬라이딩 윈도우 카운터 알고리즘](https://static001.infoq.cn/resource/image/ae/15/ae4d3cd14efb8dc7046d691c90264715.png)

장점:

- 고정 윈도우 알고리즘에 비해, 슬라이딩 윈도우 카운터 알고리즘은 윈도우 경계에서 발생하는 트래픽 급증 문제를 크게 완화합니다.
- 고정 윈도우 알고리즘에 비해, 슬라이딩 윈도우 카운터 알고리즘은 단위가 더 작아 더 정밀한 Rate Limiting 제어가 가능합니다.

단점:

- 고정 윈도우 카운터 알고리즘과 마찬가지로, 슬라이딩 윈도우 카운터 알고리즘도 여전히 Rate Limiting이 충분히 매끄럽지 않다는 문제가 있습니다.
- 고정 윈도우 카운터 알고리즘에 비해 구현과 이해가 조금 더 복잡합니다.

### 리키 버킷 알고리즘

요청을 보내는 동작을 버킷에 물을 붓는 것에, 요청을 처리하는 과정을 버킷에서 물이 새어 나가는 것에 비유할 수 있습니다. 버킷에는 임의의 속도로 물이 흘러 들어오고, 일정한 속도로 물이 흘러 나갑니다. 흘러 들어오는 물이 버킷의 용량을 넘으면 넘치는 물은 버려집니다. 버킷의 용량은 고정되어 있으므로 전체 속도가 보장됩니다.

이 알고리즘을 구현하는 것도 간단합니다. 요청을 저장할 큐를 하나 준비하고, 주기적으로 큐에서 요청을 꺼내 실행하면 됩니다(메시지 큐의 피크 완화(peak shaving)/Rate Limiting 사상과 같습니다).

![리키 버킷 알고리즘](https://static001.infoq.cn/resource/image/75/03/75938d1010138ce66e38c6ed0392f103.png)

장점:

- 구현이 간단하고 이해하기 쉽습니다.
- Rate Limiting 속도를 제어할 수 있어 네트워크 혼잡과 시스템 과부하를 방지할 수 있습니다.

단점:

- 고정된 속도로만 요청을 처리하므로 갑작스러운 트래픽 급증에 대응할 수 없고, 시스템 자원 활용 측면에서도 효율적이지 않습니다.
- 버킷으로 물이 들어오는 속도(요청 전송)가 버킷에서 물이 나가는 속도(요청 처리)보다 계속 크면 버킷이 항상 가득 차 있게 되고, 새 요청의 일부가 버려져 서비스 품질이 떨어집니다.

실제 업무 시나리오에서 리키 버킷 알고리즘이 적용되는 범위는 비교적 좁습니다. 어느 정도의 순간적인 트래픽 급증을 허용해야 한다면 보통 토큰 버킷이 더 적합합니다. 다만 출력 속도를 엄격하게 제어해야 하는 시나리오(예: 명확한 QPS 제한이 있는 서드파티 API 연동)에서는 리키 버킷도 여전히 적합한 방안입니다.

### 토큰 버킷 알고리즘

토큰 버킷 알고리즘도 비교적 간단합니다. 리키 버킷 알고리즘과 마찬가지로 주인공은 버킷입니다(이 Rate Limiting 알고리즘들은 버킷과 무슨 원수가 졌나 봅니다). 다만 이번에는 버킷에 토큰이 담겨 있고, 요청은 처리되기 전에 버킷에서 토큰을 하나 얻어야 합니다(획득 즉 소비). 버킷에 토큰이 없으면 요청은 대기하거나 거부됩니다. Rate Limiting 크기에 따라 일정한 속도로 버킷에 토큰을 추가하며, 버킷이 가득 차면 더 이상 토큰을 추가할 수 없습니다.

![토큰 버킷 알고리즘](https://static001.infoq.cn/resource/image/ec/93/eca0e5eaa35dac938c673fecf2ec9a93.png)

장점:

- 평균 속도를 제한할 수 있으면서, 버킷 용량 범위 내에서는 짧은 순간의 트래픽 급증도 처리할 수 있습니다.
- 토큰 생성 속도를 동적으로 조정할 수 있습니다.

단점:

- 토큰 생성 속도와 버킷 용량을 부적절하게 설정하면, 대량의 요청이 버려지거나 시스템이 과부하되는 등의 문제가 생길 수 있습니다.
- 다른 Rate Limiting 알고리즘에 비해 구현과 이해가 조금 더 복잡합니다.

## 무엇을 기준으로 Rate Limiting 해야 하나요?

실제 프로젝트에서는 Rate Limiting 대상, 즉 무엇을 기준으로 제한할지도 정해야 합니다. 흔히 쓰이는 Rate Limiting 대상은 다음과 같습니다.

- IP: IP를 기준으로 제한하는 방식으로, 적용 범위가 넓고 단순하고 직관적입니다.
- 비즈니스 ID: 고유한 비즈니스 ID를 골라 더 구체적으로 제한합니다. 예를 들어 사용자 ID를 기준으로 제한할 수 있습니다.
- 개인화: 사용자의 속성이나 행동에 따라 서로 다른 Rate Limiting 정책을 적용합니다. 예를 들어 VIP 사용자는 제한하지 않고 일반 사용자는 제한합니다. 또한 시스템의 운영 지표(QPS, 동시 호출 수, 시스템 부하 등)에 따라 Rate Limiting 정책을 동적으로 조정할 수 있습니다. 예를 들어 시스템 부하가 높을 때는 초당 통과시키는 요청 수를 줄입니다.

IP 기준 Rate Limiting은 현재 가장 많이 쓰이는 방안 중 하나입니다. 다만 실제 적용 시에는 사용자의 실제 IP 주소를 올바르게 얻는 데 주의해야 합니다. 실제 IP를 얻는 데 흔히 쓰이는 방법으로는 X-Forwarded-For와, TCP Options 필드에 실제 출발지 IP 정보를 실어 보내는 방식이 있습니다. X-Forwarded-For 필드는 위조될 수 있지만 구현이 간단하고 편리하기 때문에 많은 프로젝트가 여전히 이 방법을 그대로 사용합니다.

위에서 소개한 Rate Limiting 대상 외에도 더 복잡한 대상 전략이 있습니다. 예를 들어 알리바바의 Sentinel은 [호출 관계 기반 Rate Limiting](https://github.com/alibaba/Sentinel/wiki/流量控制#基于调用关系的流量控制)(호출자 기준 제한, 호출 체인 진입점 기준 제한, 연관 트래픽 제한 등 포함)과 더 세밀한 차원의 [핫스팟 파라미터 Rate Limiting](https://github.com/alibaba/Sentinel/wiki/热点参数限流)(핫스팟 파라미터를 실시간으로 통계 내고, 핫스팟 파라미터에 대한 리소스 호출의 트래픽을 제어)도 지원합니다.

또한 하나의 프로젝트에서 구체적인 비즈니스 요구에 따라 여러 가지 Rate Limiting 대상을 조합해 사용할 수도 있습니다.

## 단일 서버 Rate Limiting은 어떻게 하나요?

단일 서버(단일 인스턴스) Rate Limiting은 모놀리식 아키텍처 애플리케이션을 대상으로 합니다.

단일 서버 Rate Limiting은 Google Guava가 제공하는 Rate Limiting 유틸리티 클래스 `RateLimiter`를 바로 사용하면 됩니다. `RateLimiter`는 토큰 버킷 알고리즘을 기반으로 하며 순간적인 트래픽 급증에 대응할 수 있습니다.

> Guava 주소: <https://github.com/google/guava>

가장 기본적인 토큰 버킷 알고리즘(평활 버스트 Rate Limiting) 구현 외에도, Guava의 `RateLimiter`는 **평활 워밍업 Rate Limiting** 알고리즘 구현도 제공합니다.

평활 버스트 Rate Limiting은 지정한 속도로 버킷에 토큰을 넣는 방식이고, 평활 워밍업 Rate Limiting은 워밍업 시간이 있어서 그 시간 동안 속도가 설정한 속도까지 점진적으로 올라갑니다.

아래의 간단한 예제 두 가지로 살펴보겠습니다.

프로젝트에 Guava 관련 의존성만 추가하면 바로 사용할 수 있습니다.

```xml
<dependency>
    <groupId>com.google.guava</groupId>
    <artifactId>guava</artifactId>
    <version>31.0.1-jre</version>
</dependency>
```

> 이 글의 예제는 Guava 31.x 기준이며, `RateLimiter`의 핵심 API는 더 높은 버전에서도 계속 호환됩니다.

다음은 Guava 평활 버스트 Rate Limiting의 간단한 데모입니다.

```java
import com.google.common.util.concurrent.RateLimiter;

/**
 * 위챗에서 JavaGuide를 검색하고 "면접 돌격"이라고 답장하면 직접 쓴 Java 면접 핸드북을 무료로 받을 수 있습니다
 *
 * @author Guide
 * @date 2021/10/08 19:12
 **/
public class RateLimiterDemo {

    public static void main(String[] args) {
        // 1초에 토큰 5개를 버킷에 넣음, 즉 0.2초에 토큰 1개를 버킷에 넣음
        RateLimiter rateLimiter = RateLimiter.create(5);
        for (int i = 0; i < 10; i++) {
            double sleepingTime = rateLimiter.acquire(1);
            System.out.printf("get 1 tokens: %ss%n", sleepingTime);
        }
    }
}

```

출력:

```bash
get 1 tokens: 0.0s
get 1 tokens: 0.188413s
get 1 tokens: 0.197811s
get 1 tokens: 0.198316s
get 1 tokens: 0.19864s
get 1 tokens: 0.199363s
get 1 tokens: 0.193997s
get 1 tokens: 0.199623s
get 1 tokens: 0.199357s
get 1 tokens: 0.195676s
```

참고로 `acquire()`는 토큰을 블로킹 방식으로 획득하므로, 운영 환경에서는 대기 상한을 설정할 수 있는 `tryAcquire(timeout)`을 사용해 스레드가 오래 블로킹되지 않도록 하는 것이 보통 더 좋습니다. 첫 번째 출력의 대기 시간이 `0.0s`인 것은 `RateLimiter.create(5)`로 생성한 직후 버킷에 사용 가능한 토큰이 이미 들어 있기 때문입니다.

다음은 Guava 평활 워밍업 Rate Limiting의 간단한 데모입니다.

```java
import com.google.common.util.concurrent.RateLimiter;
import java.util.concurrent.TimeUnit;

/**
 * 위챗에서 JavaGuide를 검색하고 "면접 돌격"이라고 답장하면 직접 쓴 Java 면접 핸드북을 무료로 받을 수 있습니다
 *
 * @author Guide
 * @date 2021/10/08 19:12
 **/
public class RateLimiterDemo {

    public static void main(String[] args) {
        // 1초에 토큰 5개를 버킷에 넣음, 즉 0.2초에 토큰 1개를 버킷에 넣음
        // 워밍업 시간은 3초, 즉 처음 3초 동안 토큰 발급 속도가 점진적으로 올라가 0.2초에 토큰 1개를 넣는 속도에 도달함
        RateLimiter rateLimiter = RateLimiter.create(5, 3, TimeUnit.SECONDS);
        for (int i = 0; i < 20; i++) {
            double sleepingTime = rateLimiter.acquire(1);
            System.out.printf("get 1 tokens: %sds%n", sleepingTime);
        }
    }
}
```

출력:

```bash
get 1 tokens: 0.0s
get 1 tokens: 0.561919s
get 1 tokens: 0.516931s
get 1 tokens: 0.463798s
get 1 tokens: 0.41286s
get 1 tokens: 0.356172s
get 1 tokens: 0.300489s
get 1 tokens: 0.252545s
get 1 tokens: 0.203996s
get 1 tokens: 0.198359s
```

그 밖에 **Bucket4j**도 토큰/리키 버킷 알고리즘 기반의 아주 괜찮은 Rate Limiting 라이브러리입니다.

> Bucket4j 주소: <https://github.com/vladimir-bukhtoyarov/bucket4j>

Guava의 Rate Limiting 유틸리티 클래스와 비교하면 Bucket4j가 제공하는 Rate Limiting 기능이 더 다양합니다. 단일 서버 Rate Limiting과 분산 Rate Limiting을 모두 지원할 뿐 아니라 모니터링과도 통합할 수 있어 Prometheus, Grafana와 함께 사용할 수 있습니다.

하지만 Guava도 어디까지나 기능이 풍부한 유틸리티 라이브러리이며, 별도 설정 없이 바로 쓸 수 있는 Rate Limiting 기능은 많은 단일 서버 시나리오에서 여전히 꽤 쓸 만합니다.

Spring Cloud Gateway의 내장 Rate Limiter인 `RedisRateLimiter`는 Redis + Lua로 구현되어 있습니다. Bucket4j와 Resilience4j는 주로 별도의 확장이나 Spring 생태계 컴포넌트를 통해 게이트웨이와 통합되는 것이며, Spring Cloud Gateway 내장 Rate Limiter를 대체하며 진화한 관계가 아닙니다.

Resilience4j는 Hystrix에서 영감을 받은 경량 장애 허용(fault tolerance) 컴포넌트입니다. [Netflix가 Hystrix의 적극적인 개발을 중단한다고 발표](https://github.com/Netflix/Hystrix/commit/a7df971cbaddd8c5e976b3cc5f14013fe6ad00e6)한 이후, Spring 공식과 Netflix 모두 Rate Limiting과 서킷 브레이커에는 Resilience4j 사용을 더 권장하고 있습니다.

> Resilience4j 주소: <https://github.com/resilience4j/resilience4j>

일반적으로 시스템의 고가용성을 보장하려면 프로젝트의 Rate Limiting과 서킷 브레이커를 함께 적용해야 합니다.

Resilience4j는 Rate Limiting뿐 아니라 서킷 브레이커, 부하 보호, 자동 재시도 등 시스템 고가용성을 보장하는 기능을 바로 쓸 수 있게 제공합니다. 또한 Resilience4j는 생태계도 더 좋아서, 많은 게이트웨이가 Rate Limiting과 서킷 브레이커에 Resilience4j를 사용합니다.

따라서 대부분의 시나리오에서는 Resilience4j가 더 나은 선택일 수 있습니다. 비교적 단순한 Rate Limiting 시나리오라면 Guava나 Bucket4j도 좋은 선택입니다.

## 분산 Rate Limiting은 어떻게 하나요?

분산 Rate Limiting은 분산/마이크로서비스 아키텍처 애플리케이션을 대상으로 합니다. 이런 아키텍처에서는 하나의 서비스가 여러 개 배포될 수 있으며, 전역 할당량을 제어해야 한다면 여러 인스턴스가 Rate Limiting 상태를 공유해야 합니다. 다만 모든 마이크로서비스 시나리오에서 반드시 분산 Rate Limiting을 써야 하는 것은 아닙니다. 할당량을 인스턴스 수만큼 균등하게 나눌 수 있다면(예: 총 할당량이 1000 QPS이고 인스턴스 10개가 각각 100 QPS로 제한), 단일 서버 Rate Limiting이 성능과 구현 복잡도 면에서 오히려 유리합니다.

분산 Rate Limiting의 대표적인 방안은 다음과 같습니다.

- **미들웨어를 이용한 Rate Limiting**: Sentinel을 사용하거나 Redis로 해당 Rate Limiting 로직을 직접 구현할 수 있습니다.
- **게이트웨이 계층 Rate Limiting**: 비교적 많이 쓰이는 방안으로, 게이트웨이 계층에서 바로 Rate Limiting을 처리합니다. 다만 게이트웨이 계층 Rate Limiting도 보통 미들웨어/프레임워크의 도움이 필요합니다. 예를 들어 Spring Cloud Gateway의 분산 Rate Limiting 구현체인 `RedisRateLimiter`는 Redis+Lua로 구현되어 있고, Spring Cloud Gateway는 Sentinel과 통합하여 Rate Limiting을 할 수도 있습니다.

Redis 기반으로 Rate Limiting 로직을 직접 구현하려면 Lua 스크립트와 함께 사용하는 것을 권장합니다.

**왜 Redis+Lua 방식을 권장할까요?** 주된 이유는 두 가지입니다.

- **네트워크 오버헤드 감소**: Lua 스크립트를 이용해 여러 Redis 명령을 한꺼번에 실행할 수 있습니다. 이 Redis 명령들이 Redis 서버에 한 번에 제출되어 실행이 끝나므로 네트워크 오버헤드가 크게 줄어듭니다.
- **원자성**: Lua 스크립트 하나는 명령 하나를 실행하는 것으로 볼 수 있습니다. Lua 스크립트가 실행되는 동안에는 다른 스크립트나 Redis 명령이 동시에 실행되지 않으므로, 작업이 다른 명령에 끼어들거나 방해받지 않음이 보장됩니다.

스크립트가 실행되는 동안 같은 Redis 노드의 다른 명령은 대기해야 하므로, Rate Limiting 스크립트는 가능한 한 짧아야 합니다. [Redis 스크립트 실행 설명](https://redis.io/docs/latest/develop/programmability/eval-intro/)

### 여러 서버에서 같은 사용자가 임의의 10초 동안 최대 3번만 요청하도록 제한하려면 어떻게 하나요?

같은 사용자가 9.9초에 요청을 세 번 연달아 보냈고, 모두 성공했습니다. 10.1초에 그가 또 한 번 요청을 보냈습니다. 이번 요청은 통과시켜야 할까요? 10초 단위로 정확히 초기화되는 카운터라면 통과시키겠지만, 이 네 번의 요청은 처음부터 끝까지 200밀리초밖에 차이가 나지 않습니다. **임의의 연속된 10초 동안 최대 3번 통과**라는 조건을 만족하려면 네 번째는 거부해야 합니다. 19.9초가 되어 앞의 세 요청이 정확히 10초를 채워야 비로소 자리가 납니다.

![고정 윈도우와 롤링 윈도우의 4번째 요청 판단](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/high-availability/images/limit-request/window-boundary.svg)

이 문제는 슬라이딩 윈도우 로그(sliding window log)로 풀 수 있습니다. 앞에서 본 버킷 방식의 카운터는 칸 단위로 통계를 내지만, 여기서는 통과시킨 요청마다 시각을 따로 기록합니다. 모든 인스턴스가 같은 사용자의 ZSET에 기록하며, 예를 들어 사용자 42의 좋아요 API라면 `limit:like:42`를 사용합니다. score에는 Redis의 현재 밀리초 타임스탬프를 저장하고, member에는 **Rate Limiting 시도 ID**(예: UUID)를 저장하며, 이 ID는 비즈니스 서비스가 Rate Limiting 판단을 실행하기 전에 매번 생성합니다. 같은 비즈니스 요청이 타임아웃 후 재시도되어 통과 여부를 다시 판단해야 한다면, 이때도 새로운 Rate Limiting 시도 ID를 생성해야 합니다. 타임스탬프를 member로 쓰면, 같은 밀리초에 들어온 요청 세 개가 멤버 하나만 남기게 됩니다. [Redis ZADD 문서](https://redis.io/docs/latest/commands/zadd/)

왜 판단까지 Redis 안에서 해야 할까요? 윈도우 안에 이미 기록이 두 개 있고, 서버 A와 B가 마지막 한 자리를 동시에 다툰다고 가정해 보겠습니다. 양쪽이 각자 먼저 개수를 조회한 뒤 기록 여부를 결정한다면 둘 다 2를 읽고 각각 한 번씩 통과시킬 수 있습니다. 정리, 카운트, 기록을 같은 Lua 스크립트 안에 넣으면, A가 마지막 자리를 사용한 뒤 B가 조회하는 값은 3이 됩니다.

![서버 A와 B가 마지막 자리를 다투는 두 가지 실행 순서](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/high-availability/images/limit-request/last-permit.svg)

```lua
-- Redis 7+. KEYS[1]은 현재 API와 사용자를 식별하고, ARGV[1]은 이번 Rate Limiting 시도 ID
local key = KEYS[1]
local window_ms = 10000
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)

-- 윈도우는 (now - 10000, now]이며, 정확히 10초가 찬 기록도 제거해야 함
redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window_ms)
if redis.call('ZCARD', key) >= 3 then
    return 0
end

redis.call('ZADD', key, now, ARGV[1])
redis.call('PEXPIRE', key, window_ms)
return 1
```

스크립트가 `1`을 반환하면 통과, `0`을 반환하면 거부입니다. 통과시킬 때만 기록을 남기므로, 거부된 요청이 대기 시간을 연장하지 않습니다. 여기서 TTL은 더 이상 접근하지 않는 사용자 키를 회수하기 위한 것이며, 활성 사용자의 윈도우는 호출할 때마다 앞으로 이동합니다. 아래 세 가지 요청 조합으로 구현을 점검할 수 있으며, 각 행은 서로 독립된 초기 상태에서 시작합니다.

| 시나리오                   | 요청을 보내는 방법                                                  | 기대 결과                           |
| ---------------------- | ----------------------------------------------------------- | -------------------------------------- |
| 윈도우 경계 통과 및 정확히 만료되는 경우       | 9.900초에 세 번 통과시킨 뒤, 10.100초, 19.899초, 19.900초에 각각 요청 | 10.100초와 19.899초는 거부, 19.900초는 통과 |
| 같은 밀리초               | 같은 사용자가 같은 밀리초에 판단을 네 번 실행하되 매번 서로 다른 Rate Limiting 시도 ID 사용   | 정확히 세 번 통과, ZSET에 멤버 세 개        |
| 두 인스턴스가 마지막 자리를 다투는 경우 | 윈도우에 이미 두 번 통과한 기록이 있고, A와 B가 각각 요청 하나씩 전송                         | 하나는 `1`, 다른 하나는 `0`을 반환           |

이 문제에서는 사용자마다 기록을 최대 세 개만 저장합니다. 만약 하루 단위 롤링에 사용자당 100만 번을 허용하는 식으로 바뀐다면, 기록을 하나하나 저장하는 메모리 비용을 다시 계산해 볼 만합니다. 분 단위 오차를 업무에서 받아들일 수 있다면 분 단위로 버킷을 나눌 수 있습니다. 이는 [이 Bilibili 면접 후기](https://www.nowcoder.com/feed/main/detail/df0d82edbf9548fda4868be5e5d3a6c2)에서 롤링 Rate Limiting에서 파생되어 나온 꼬리 질문이기도 합니다. 더 많은 Lua 구현은 [Apache ShenYu의 Rate Limiting 플러그인](https://github.com/apache/shenyu)을 참고하세요.

![ShenYu Rate Limiting 스크립트](https://oss.javaguide.cn/github/javaguide/high-availability/limit-request/shenyu-ratelimit-lua-scripts.png)

### Redisson으로 분산 Rate Limiting을 설정하려면 어떻게 하나요?

여러 Java 서비스 인스턴스가 하나의 호출 할당량을 공유해야 한다면 Redisson의 `RRateLimiter`를 사용할 수 있습니다. 예를 들어 여러 인스턴스가 하나의 서드파티 서비스 계정을 함께 사용하고 시간당 총 100번의 호출 기회가 있다면, 이들이 같은 Rate Limiter 이름을 사용하도록 하고 `RateType.OVERALL`을 선택하면 됩니다. [Redisson Rate Limiter 문서](https://redisson.pro/docs/data-and-services/objects/#ratelimiter)

Redisson은 오픈소스 Java용 Redis 클라이언트로, Java에서 흔히 쓰는 자료구조 구현, 분산 락, 지연 큐 등 바로 쓸 수 있는 다양한 기능을 제공합니다. 또한 Redisson은 Redis 단일 서버, Redis Sentinel, Redis Cluster 등 여러 배포 아키텍처를 지원합니다.

`RRateLimiter`의 사용법은 매우 간단합니다. 먼저 `RRateLimiter` 객체를 얻어야 하는데, Redisson 클라이언트에서 바로 가져오면 됩니다. 그런 다음 Rate Limiting 규칙을 설정하면 됩니다.

```java
// Redisson 클라이언트 인스턴스 생성
RedissonClient redissonClient = Redisson.create();
// 이름이 "javaguide.limiter"인 Rate Limiter 객체 가져오기
RRateLimiter rateLimiter = redissonClient.getRateLimiter("javaguide.limiter");
// Rate Limiter의 속도를 시간당 100회로 설정 시도
// RateType은 두 가지: OVERALL은 전역 Rate Limiting, PER_CLIENT는 Redisson 클라이언트 인스턴스별로 따로 카운트
rateLimiter.trySetRate(RateType.OVERALL, 100, 1, RateIntervalUnit.HOURS);
```

이제 `acquire()` 메서드나 `tryAcquire()` 메서드를 호출해 퍼밋(permit)을 얻으면 됩니다.

```java
// 퍼밋 하나를 획득하며, Rate Limiter의 속도를 초과하면 대기함
// acquire()는 동기 메서드이며, 대응하는 비동기 메서드는 acquireAsync()
rateLimiter.acquire(1);
// 5초 안에 퍼밋 하나를 얻으려 시도하며, 성공하면 true, 아니면 false를 반환
// tryAcquire()는 동기 메서드이며, 대응하는 비동기 메서드는 tryAcquireAsync()
boolean res = rateLimiter.tryAcquire(1, 5, TimeUnit.SECONDS);
```

Redis 장애나 마스터-슬레이브 전환(failover) 시 `tryAcquire()`가 예외를 던질 수 있으므로, 비즈니스 계층에서는 미리 degrade(폴백) 전략을 정해 두어야 합니다. 로컬 Rate Limiting으로 되돌릴지, 곧바로 거부할지, 짧은 시간 동안 통과시킬지는 비즈니스가 안정성과 가용성 사이에서 어떻게 절충하느냐에 달려 있습니다.

## 정리

이 글에서는 대표적인 Rate Limiting 알고리즘, Rate Limiting 대상의 선택, 그리고 단일 서버 Rate Limiting과 분산 Rate Limiting을 각각 어떻게 해야 하는지를 주로 소개했습니다.

## 참고

- 서비스 거버넌스의 경량 서킷 브레이커 프레임워크 Resilience4j: <https://xie.infoq.cn/article/14786e571c1a4143ad1ef8f19>
- 매우 상세한 Guava RateLimiter Rate Limiting 원리 분석: <https://cloud.tencent.com/developer/article/1408819>
- 실전 Spring Cloud Gateway: Rate Limiting 편 👍: <https://www.aneasystone.com/archives/2020/08/spring-cloud-gateway-current-limiting.html>
- Redisson 분산 Rate Limiting 구현 원리 상세 해설: <https://juejin.cn/post/7199882882138898489>
- 한 편으로 보는 Java Rate Limiting 인터페이스 구현 - 알리바바 클라우드 개발자: <https://mp.weixin.qq.com/s/A5VYjstIDeVvizNK2HkrTQ>
- 분산 Rate Limiting 방안의 탐색과 실전 - 텐센트 클라우드 개발자: <https://mp.weixin.qq.com/s/MJbEQROGlThrHSwCjYB_4Q>
