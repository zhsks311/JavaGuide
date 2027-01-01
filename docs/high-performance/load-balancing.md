---
title: 로드 밸런싱 원리 및 알고리즘 상세 설명
description: 이 글은 로드 밸런싱의 핵심 원리를 자세히 설명합니다. 4계층/7계층 로드 밸런싱의 차이, 서버 측과 클라이언트 측 로드 밸런싱 비교, 라운드 로빈, 가중 라운드 로빈, 랜덤, 일관된 해싱 등 대표적인 로드 밸런싱 알고리즘, 그리고 Nginx, LVS 같은 주류 구현 방안을 깊이 있게 다룹니다.
category: 고성능
head:
  - - meta
    - name: keywords
      content: 로드 밸런싱,4계층 로드 밸런싱,7계층 로드 밸런싱,Nginx 로드 밸런싱,LVS,로드 밸런싱 알고리즘,라운드 로빈,일관된 해싱,클라이언트 측 로드 밸런싱
---

## 로드 밸런싱이란?

**로드 밸런싱(Load Balancing)** 은 사용자 요청을 서로 다른 서버에 분산해 처리함으로써 시스템 전체의 동시 처리 능력과 신뢰성을 높이는 것을 말합니다. 로드 밸런싱 서비스는 전용 소프트웨어나 하드웨어로 구현할 수 있으며, 일반적으로 하드웨어는 성능이 더 좋고 소프트웨어는 가격이 더 저렴합니다(뒤에서 자세히 소개합니다).

아래 그림은 고동시성 관련 글에 실린 그림입니다. 그림에서 보듯이 시스템의 상품 서비스가 서로 다른 서버에 여러 벌 배포되어 있고, 상품 서비스에 대한 요청을 분산하기 위해 로드 밸런싱을 사용합니다.

![다중 서비스 인스턴스 - 로드 밸런싱](../images/oss/github/javaguide/high-performance/load-balancing/multi-service-load-balancing.drawio.png)

로드 밸런싱은 시스템의 동시 처리 능력과 신뢰성을 높이는 비교적 흔하고 구현이 간단한 수단으로, 모놀리식 아키텍처 시스템이든 마이크로서비스 아키텍처 시스템이든 거의 모두 사용합니다.

다만 로드 밸런싱이 해결하는 것은 "요청을 여러 노드에 분산한다"는 문제이며, 슬로 SQL, 스레드 풀 고갈, 캐시 브레이크다운(Cache Breakdown), 하위 API 지연 같은 비즈니스 병목을 자동으로 해결해 주지는 않습니다. 모든 백엔드 노드가 느리다면 로드 밸런싱은 느린 요청을 더 고르게 나눌 뿐, 시스템을 저절로 빠르게 만들 수는 없습니다.

## 로드 밸런싱에는 어떤 종류가 있나요?

로드 밸런싱은 크게 **서버 측 로드 밸런싱**과 **클라이언트 측 로드 밸런싱** 두 가지로 나눌 수 있습니다.

서버 측 로드 밸런싱은 관련 지식이 더 많고 실무에서도 더 자주 마주치므로 더 많은 시간을 들여 소개하겠습니다.

### 서버 측 로드 밸런싱

**서버 측 로드 밸런싱**은 주로 **시스템 외부 요청**과 **게이트웨이 계층** 사이에 적용되며, **소프트웨어** 또는 **하드웨어**로 구현할 수 있습니다.

아래 그림은 제가 그린 Nginx 기반 서버 측 로드 밸런싱의 간단한 구조도입니다.

![Nginx 기반 서버 측 로드 밸런싱](../images/oss/github/javaguide/high-performance/load-balancing/server-load-balancing.png)

**하드웨어 로드 밸런싱**은 전용 하드웨어 장비(예: **F5, A10, Array**)로 로드 밸런싱 기능을 구현합니다.

하드웨어 로드 밸런싱의 장점은 성능이 매우 강력하고 안정적이라는 점이고, 단점은 정말 너무 비싸다는 점입니다. 기본형 F5도 (중국 시장 기준) 최소 20만 위안 이상이라 대부분의 회사는 감당할 수 없습니다. 비즈니스 규모가 크지 않다면 굳이 하드웨어로 로드 밸런싱을 할 필요는 없고, 소프트웨어 로드 밸런싱으로 충분합니다!

일상적인 개발에서는 하드웨어 로드 밸런싱을 접하기 어렵고, 더 자주 접하는 것은 **소프트웨어 로드 밸런싱**입니다. 소프트웨어 로드 밸런싱은 소프트웨어(예: **LVS, Nginx, HAproxy**)로 로드 밸런싱 기능을 구현하며, 성능은 조금 떨어지지만 가격이 저렴합니다! 기본형 Linux 서버는 (중국 시장 기준) 수천 위안 정도이고, 성능이 좋은 2~3만 위안짜리면 충분히 훌륭합니다.

OSI 모델에 따라 서버 측 로드 밸런싱은 다음과 같이 나눌 수도 있습니다.

- 2계층 로드 밸런싱
- 3계층 로드 밸런싱
- 4계층 로드 밸런싱
- 7계층 로드 밸런싱

가장 흔한 것은 4계층과 7계층 로드 밸런싱이므로, 이 글도 이 두 가지를 중점적으로 소개합니다.

> Nginx 공식 사이트에 4계층 로드 밸런싱과 7계층 로드 밸런싱에 대한 자세한 소개가 있으니 관심 있으면 살펴보세요.
>
> - [What Is Layer 4 Load Balancing?](https://www.nginx.com/resources/glossary/layer-4-load-balancing/)
> - [What Is Layer 7 Load Balancing?](https://www.nginx.com/resources/glossary/layer-7-load-balancing/)

![OSI 7계층 모델](../images/oss/github/javaguide/cs-basics/network/osi-7-model.png)

- **4계층 로드 밸런싱**은 OSI 모델의 4계층, 즉 전송 계층에서 동작하며, 이 계층의 주요 프로토콜은 TCP/UDP입니다. 로드 밸런서는 이 계층에서 패킷 안의 출발지 포트 주소와 목적지 포트 주소를 볼 수 있고, 이 정보를 바탕으로 일정한 로드 밸런싱 알고리즘에 따라 패킷을 백엔드 실제 서버로 전달합니다. 즉, 4계층 로드 밸런싱의 핵심은 IP+포트 수준의 로드 밸런싱이며 구체적인 패킷 내용은 다루지 않습니다.
- **7계층 로드 밸런싱**은 OSI 모델의 7계층, 즉 애플리케이션 계층에서 동작하며, 이 계층의 주요 프로토콜은 HTTP입니다. 이 계층의 로드 밸런싱은 4계층 로드 밸런싱보다 네트워크 요청을 라우팅하는 방식이 더 복잡합니다. 패킷의 데이터 부분(예를 들어 HTTP 부분의 메시지)을 읽고, 읽은 데이터 내용(URL, Cookie 등)에 따라 로드 밸런싱을 결정합니다. 즉, 7계층 로드 밸런서의 핵심은 패킷 내용(URL, Cookie 등) 수준의 로드 밸런싱이며, 7계층 로드 밸런싱을 수행하는 장치를 보통 **리버스 프록시 서버(Reverse Proxy Server)** 라고 부릅니다.

7계층 로드 밸런싱은 4계층 로드 밸런싱보다 성능을 더 소모하지만, 상대적으로 더 유연해서 네트워크 요청을 더 지능적으로 라우팅할 수 있습니다. 예를 들어 요청 내용에 따라 캐시, 압축, 암호화 같은 최적화를 할 수 있습니다.

간단히 말해, **4계층 로드 밸런싱은 성능이 강력하고, 7계층 로드 밸런싱은 기능이 더 강력합니다!** 다만 대부분의 비즈니스 시나리오에서 4계층과 7계층 로드 밸런싱의 성능 차이는 거의 무시해도 됩니다.

실제 선택은 다음과 같이 판단할 수 있습니다.

| 비교 항목 | 4계층 로드 밸런싱                  | 7계층 로드 밸런싱                      |
| --------- | ---------------------------------- | -------------------------------------- |
| 동작 계층 | TCP/UDP                            | HTTP/HTTPS                             |
| 전달 근거 | IP, 포트                           | 도메인, 경로, Header, Cookie           |
| 성능 오버헤드 | 더 낮음                        | 더 높음                                |
| 유연성    | 약한 편                            | 더 강함                                |
| 대표 시나리오 | 대용량 트래픽 진입점, 데이터베이스 프록시, TCP 서비스 | 게이트웨이, 리버스 프록시, 카나리 배포, 경로 라우팅 |

TCP 트래픽만 전달한다면 4계층이 더 직접적이고, URL, Header, Cookie에 따라 라우팅하거나 압축, 캐시, TLS 종료를 하려면 7계층이 더 적합합니다.

아래 내용은 Nginx 공식 사이트의 [What Is Layer 4 Load Balancing?](https://www.nginx.com/resources/glossary/layer-4-load-balancing/) 글에서 발췌한 것입니다.

> Layer 4 load balancing was a popular architectural approach to traffic handling when commodity hardware was not as powerful as it is now, and the interaction between clients and application servers was much less complex. It requires less computation than more sophisticated load balancing methods (such as Layer 7), but CPU and memory are now sufficiently fast and cheap that the performance advantage for Layer 4 load balancing has become negligible or irrelevant in most situations.
>
> 4계층 로드 밸런싱은 범용 하드웨어가 지금처럼 강력하지 않았고 클라이언트와 애플리케이션 서버 사이의 상호 작용도 훨씬 덜 복잡했던 시절에 널리 쓰인 트래픽 처리 아키텍처 방식입니다. 7계층 같은 더 정교한 로드 밸런싱 방식보다 연산량이 적게 들지만, 지금은 CPU와 메모리가 충분히 빠르고 저렴해져서 대부분의 상황에서 4계층 로드 밸런싱의 성능 이점은 무시할 만하거나 의미가 없어졌습니다.

실무에서는 보통 **Nginx**로 7계층 로드 밸런싱을, LVS(Linux Virtual Server, 리눅스 가상 서버, 리눅스 커널의 4계층 로드 밸런싱)로 4계층 로드 밸런싱을 구현합니다.

예를 들어 쇼핑몰에 주문 서비스 인스턴스가 두 개 있고, 사양이 더 좋은 서버가 요청을 더 많이 분담하도록 하고 싶다고 해 보겠습니다. 이럴 때는 Nginx의 `http` 블록에 업스트림 서버 그룹을 설정하면 됩니다.

```nginx
upstream order_service {
    server 10.0.0.1:8080 weight=2;
    server 10.0.0.2:8080 weight=1;
}

server {
    listen 80;
    location /orders/ {
        proxy_pass http://order_service;
    }
}
```

`GET /orders/1001` 요청이 들어오면 Nginx는 먼저 경로에 따라 `location /orders/`에 매칭하고, 그다음 `order_service` 중에서 인스턴스 하나를 골라 요청을 전달합니다. 여기서 `proxy_pass`에는 치환할 경로를 지정하지 않았으므로, 백엔드가 받는 경로는 여전히 `/orders/1001`입니다.

Nginx는 기본적으로 가중치 라운드 로빈을 사용합니다. 두 서버가 모두 정상이면 첫 번째 서버가 장기적으로 받는 요청 수는 두 번째 서버의 약 두 배가 됩니다. **요청 수의 비율이 실제 부하의 비율과 같은 것은 아닙니다**. 주문 한 건을 조회하는 것과 1년 치 주문을 내보내는 것은 똑같이 요청 한 번으로 계산되지만, 처리 시간은 크게 다를 수 있습니다.

더 많은 설정은 [Nginx upstream 문서](https://nginx.org/en/docs/http/ngx_http_upstream_module.html)를 참고하세요.



### 클라이언트 측 로드 밸런싱

**클라이언트 측 로드 밸런싱**은 주로 시스템 내부의 서로 다른 서비스 사이에 적용되며, 기성 로드 밸런싱 컴포넌트로 구현할 수 있습니다.

클라이언트 측 로드 밸런싱에서는 클라이언트가 서버 주소 목록을 직접 유지하고, 요청을 보내기 전에 해당 로드 밸런싱 알고리즘에 따라 요청을 처리할 서버를 선택합니다.

클라이언트 측 로드 밸런서는 서비스와 같은 프로세스, 즉 Java 프로그램 안에서 실행되므로 추가적인 네트워크 오버헤드가 없습니다. 다만 클라이언트 측 로드 밸런싱의 구현은 프로그래밍 언어의 제약을 받는데, 예를 들어 Spring Cloud Load Balancer는 Java 언어에서만 쓸 수 있습니다.

Java 분야의 주류 마이크로서비스 프레임워크인 Dubbo, Spring Cloud 등은 바로 쓸 수 있는 클라이언트 측 로드 밸런싱 구현을 내장하고 있습니다. Dubbo는 로드 밸런싱 기능이 기본 제공되고, Spring Cloud는 컴포넌트 형태로 구현된 선택 사항이며, 흔히 쓰이는 것은 Spring Cloud Load Balancer(공식, 권장)와 Ribbon(Netflix, 지원 중단)입니다.

아래 그림은 제가 그린 Spring Cloud Load Balancer(Ribbon도 비슷합니다) 기반 클라이언트 측 로드 밸런싱의 간단한 구조도입니다.

![](../images/oss/github/javaguide/high-performance/load-balancing/spring-cloud-lb-gateway.png)

## 로드 밸런싱의 대표적인 알고리즘에는 어떤 것이 있나요?

### 랜덤 방식

**랜덤 방식**은 가장 단순하고 직관적인 로드 밸런싱 알고리즘입니다.

가중치를 설정하지 않으면 모든 서버가 선택될 확률이 같고, 가중치를 설정하면 가중치가 높은 서버일수록 선택될 확률이 높아집니다.

가중치 없는 랜덤 알고리즘은 서버 성능이 비슷하고 각 서버가 같은 부하를 감당하는 클러스터에 적합합니다. 가중 랜덤 알고리즘은 서버 성능이 서로 다른 클러스터에 적합하며, 가중치 덕분에 요청 분배를 더 합리적으로 할 수 있습니다.

다만 랜덤 알고리즘에는 분명한 결함이 있습니다. 일정 시간 동안 일부 서버가 전혀 선택되지 않을 수 있다는 점입니다. 어디까지나 확률 알고리즘이므로, 가중치가 모두 같더라도 이런 상황이 생길 수 있습니다.

그래서 **라운드 로빈 방식**이 등장했습니다!

### 라운드 로빈 방식

라운드 로빈 방식은 서버를 차례대로 돌아가며 처리하며, 가중치도 설정할 수 있습니다.

가중치를 설정하지 않으면 각 요청이 시간 순서대로 서로 다른 서버에 하나씩 분배되어 처리됩니다. 가중치를 설정하면 가중치가 높은 서버일수록 더 많은 요청을 받습니다.

가중치 없는 라운드 로빈 알고리즘은 서버 성능이 비슷하고 각 서버가 같은 부하를 감당하는 클러스터에 적합합니다. 가중 라운드 로빈 알고리즘은 서버 성능이 서로 다른 클러스터에 적합하며, 가중치 덕분에 요청 분배를 더 합리적으로 할 수 있습니다.

가중 라운드 로빈을 바탕으로 한 단계 더 개선된 로드 밸런싱 알고리즘도 있습니다. 예를 들어 부드러운 가중 라운드 로빈(Smooth Weighted Round Robin) 알고리즘이 있습니다.

부드러운 가중 라운드 로빈 알고리즘은 Nginx에서 처음 구현되었으며, 이 커밋을 참고할 수 있습니다: <https://github.com/phusion/nginx/commit/27e94984486058d73157038f7950a0a36ecc6e35>. Dubbo 로드 밸런싱 전략을 꼼꼼히 공부했다면, Dubbo의 가중 라운드 로빈이 이 알고리즘 구현을 참고해 한 단계 더 최적화했다는 것을 알 수 있습니다.

![Dubbo 가중 라운드 로빈 로드 밸런싱 알고리즘](../images/oss/github/javaguide/high-performance/load-balancing/dubbo-round-robin-load-balance.png)

### 두 번 랜덤 방식(Power of Two Choices)

두 번 랜덤 방식은 랜덤 방식에 랜덤 선택을 한 번 더 추가해 서버를 하나 더 고릅니다. 그런 다음 두 서버의 부하 등을 비교해 그중 가장 적합한 서버를 선택합니다.

두 번 랜덤 방식의 장점은 백엔드 노드의 부하를 동적으로 조절해 더 균형 있게 만들 수 있다는 것입니다. 랜덤을 한 번만 쓰면 일부 서버는 과부하가 되고 일부 서버는 놀 수 있습니다.

### 해시 방식

요청의 파라미터 정보를 해시 함수로 해시 값으로 변환하고, 그 해시 값에 따라 요청을 처리할 서버를 결정합니다.

서버 수가 바뀌지 않는 한 같은 파라미터의 요청은 항상 같은 서버로 전달되어 처리됩니다. 예를 들어 같은 IP의 요청, 같은 사용자의 요청이 그렇습니다.

### 일관된 해시(Consistent Hash) 방식

해시 방식과 비슷하게, 일관된 해시 방식도 같은 파라미터의 요청이 항상 같은 서버로 전달되어 처리되도록 할 수 있습니다. 다만 해시 방식이 가진 몇 가지 문제를 해결합니다.

일반 해시 방식은 서버 수가 바뀌면 해시 값이 다른 서버에 다시 떨어지게 되는데, 이는 해시 방식을 쓰는 본래 의도에 분명히 어긋납니다. 일관된 해시 방식의 핵심 아이디어는 데이터와 노드를 모두 해시 링에 매핑하고, 해시 값의 순서에 따라 데이터가 어느 노드에 속하는지 정하는 것입니다. 서버가 추가되거나 제거될 때는 해당 서버의 해시에만 영향이 가고, 전체 서비스 클러스터의 해시 키 값이 재분배되지는 않습니다.

### 최소 연결 방식

새 요청이 들어오면 서버 노드 목록을 순회해 연결 수가 가장 적은 서버를 선택해 현재 요청에 응답하게 합니다. 연결 수가 같으면 가중 랜덤을 적용할 수 있습니다.

최소 연결 방식은 서버의 연결 수가 많을수록 부하가 높다는 이상적인 가정에 기반합니다. 하지만 실제로는 연결 수가 서버의 실제 부하를 대표하지 못합니다. 어떤 연결은 시스템 자원을 더 많이 소모하고, 어떤 연결은 거의 소모하지 않기 때문입니다.

### 최소 활성 방식

최소 활성 방식은 최소 연결 방식과 비슷하지만 더 과학적입니다. 최소 활성 방식은 활성 연결 수를 기준으로 하며, 활성 연결 수는 현재 처리 중인 요청 수로 이해할 수 있습니다. 활성 수가 낮을수록 처리 능력이 강하다는 뜻이므로 처리 능력이 강한 서버가 더 많은 요청을 처리하게 됩니다. 활성 수가 같으면 가중 랜덤을 적용할 수 있습니다.

### 최단 응답 시간 방식

최소 연결 방식, 최소 활성 방식과 달리 최단 응답 시간 방식은 응답 시간을 기준으로 어느 서버가 처리할지 선택합니다. 클라이언트가 각 서버의 응답 시간을 유지하고, 요청마다 응답 시간이 가장 짧은 서버를 고릅니다. 응답 시간이 같으면 가중 랜덤을 적용할 수 있습니다.

이 알고리즘은 요청을 더 빠르게 처리할 수 있지만, 트래픽이 고성능 서버에 지나치게 몰리는 문제가 생길 수 있습니다.

## 7계층 로드 밸런싱은 어떻게 할 수 있나요?

프로젝트에서 흔히 쓰는 두 가지 7계층 로드 밸런싱 해결 방안인 DNS 해석과 리버스 프록시를 간단히 소개합니다.

제가 소개한 두 가지 외에 HTTP 리다이렉트 등으로도 로드 밸런싱을 구현할 수 있지만, 상대적으로 DNS 해석과 리버스 프록시가 더 많이 쓰이고 더 권장됩니다.

### DNS 해석

DNS 해석은 비교적 초기의 7계층 로드 밸런싱 구현 방식으로, 매우 간단합니다.

DNS 해석으로 로드 밸런싱을 구현하는 원리는 이렇습니다. DNS 서버에서 같은 호스트 레코드에 여러 IP 주소를 설정하고, 이 IP 주소들이 서로 다른 서버에 대응하도록 합니다. 사용자가 도메인을 요청하면 DNS 서버가 라운드 로빈 알고리즘으로 IP 주소를 반환하여 라운드 로빈식 로드 밸런싱을 구현합니다.

![](../images/oss/github/javaguide/high-performance/load-balancing/6997605302452f07e8b28d257d349bf0.png)

요즘 DNS 해석은 거의 모두 IP 주소의 가중치 설정을 지원하므로, 서버 성능이 서로 다른 클러스터에서 요청 분배를 더 합리적으로 할 수 있습니다. 제가 현재 쓰고 있는 Alibaba Cloud DNS도 가중치 설정을 지원합니다.

![](../images/oss/github/javaguide/aliyun-dns-weight-setting.png)

### 리버스 프록시

클라이언트가 리버스 프록시 서버에 요청을 보내면, 리버스 프록시 서버가 대상 서버를 선택하고 데이터를 가져온 뒤 클라이언트에 반환합니다. 외부에 노출되는 것은 리버스 프록시 서버 주소이며 실제 서버의 IP 주소는 숨겨집니다. 리버스 프록시가 "대리"하는 것은 대상 서버이며, 이 과정은 클라이언트에게 투명합니다.

Nginx가 가장 많이 쓰이는 리버스 프록시 서버로, 수신한 클라이언트 요청을 일정한 규칙(로드 밸런싱 전략)에 따라 서버 클러스터의 모든 서버에 고르게 분배할 수 있습니다.

리버스 프록시 로드 밸런싱도 7계층 로드 밸런싱에 속합니다.

![](https://oss.javaguide.cn/github/javaguide/nginx-load-balance.png)

### 헬스 체크와 트래픽 제외(Drain)

로드 밸런싱이 실제로 운영에 들어간 뒤에는 알고리즘보다 헬스 체크가 더 중요합니다. 알고리즘은 "정상일 때 어떻게 분배할지"를 결정하고, 헬스 체크는 "비정상 노드가 계속 트래픽을 받을 수 있는지"를 결정합니다.

대표적인 헬스 체크 방식:

- **TCP 체크**: 포트에 연결되면 노드를 사용 가능하다고 판단합니다. 4계층 로드 밸런싱에 적합하지만 비즈니스가 실제로 정상인지는 판단할 수 없습니다.
- **HTTP 체크**: `/health`, `/actuator/health` 등의 API를 주기적으로 호출해 상태 코드와 응답 내용으로 노드의 사용 가능 여부를 판단합니다.
- **비즈니스 헬스 체크**: 데이터베이스, 캐시, 의존 서비스 등 핵심 컴포넌트의 상태를 점검합니다. 핵심 경로에 적합하지만 헬스 체크 로직이 너무 무거워서는 안 됩니다.

운영 환경에서는 백엔드 노드에 워밍업과 트래픽 제외 메커니즘을 설정하기를 권장합니다. 새 노드가 막 시작되었을 때는 JIT, 커넥션 풀, 캐시가 아직 예열되지 않았으므로 곧바로 트래픽을 가득 보내면 흔들리기 쉽습니다. 노드를 내릴 때도 먼저 새 요청 수신을 중단하고, 기존 요청이 모두 처리되기를 기다려야 합니다.

## 클라이언트 측 로드 밸런싱은 보통 어떻게 하나요?

위에서 말했듯이 클라이언트 측 로드 밸런싱은 기성 로드 밸런싱 컴포넌트로 구현할 수 있습니다.

**Netflix Ribbon**과 **Spring Cloud Load Balancer**가 현재 Java 생태계에서 가장 인기 있는 두 가지 로드 밸런싱 컴포넌트입니다.

Ribbon은 오래된 로드 밸런싱 컴포넌트로 Netflix가 개발했으며, 기능이 비교적 완전하고 지원하는 로드 밸런싱 전략도 많습니다. Spring Cloud Load Balancer는 Spring 공식이 Ribbon을 대체하려고 내놓은 것으로, 기능이 상대적으로 단순하고 지원하는 로드 밸런싱 전략도 적습니다.

Ribbon이 지원하는 7가지 로드 밸런싱 전략:

- `RandomRule`: 랜덤 전략.
- `RoundRobinRule`(기본값): 라운드 로빈 전략
- `WeightedResponseTimeRule`: 가중치(응답 시간으로 가중치 결정) 전략
- `BestAvailableRule`: 최소 연결 수 전략
- `RetryRule`: 재시도 전략(라운드 로빈 전략에 따라 서비스를 가져오되, 가져온 서비스 인스턴스가 null이거나 이미 유효하지 않으면 지정된 시간 안에 계속 재시도해 서비스를 가져오고, 지정 시간이 지나도 서비스 인스턴스를 얻지 못하면 null을 반환)
- `AvailabilityFilteringRule`: 가용성 민감 전략(먼저 비정상 서비스 인스턴스를 걸러낸 뒤 연결 수가 적은 서비스 인스턴스를 선택)
- `ZoneAvoidanceRule`: 영역 민감 전략(서비스가 위치한 영역의 성능과 서비스 가용성에 따라 서비스 인스턴스를 선택)

Spring Cloud Load Balancer가 지원하는 2가지 로드 밸런싱 전략:

- `RandomLoadBalancer`: 랜덤 전략
- `RoundRobinLoadBalancer`(기본값): 라운드 로빈 전략

```java
public class CustomLoadBalancerConfiguration {

    @Bean
    ReactorLoadBalancer<ServiceInstance> randomLoadBalancer(Environment environment,
            LoadBalancerClientFactory loadBalancerClientFactory) {
        String name = environment.getProperty(LoadBalancerClientFactory.PROPERTY_NAME);
        return new RandomLoadBalancer(loadBalancerClientFactory
                .getLazyProvider(name, ServiceInstanceListSupplier.class),
                name);
    }
}
```

다만 Spring Cloud Load Balancer가 지원하는 로드 밸런싱 전략은 사실 이 두 가지만이 아닙니다. `ServiceInstanceListSupplier`의 구현 클래스로도 Ribbon과 비슷한 로드 밸런싱 전략을 지원할 수 있습니다. 이는 이후에 점차 보완되며 도입된 것으로 보이며, 공식 문서를 보지 않으면 정말 알아채기 어렵습니다. 그래서 공식 문서를 읽는 것이 정말 중요합니다!

공식 예제 두 가지를 들어 보겠습니다.

- `ZonePreferenceServiceInstanceListSupplier`: 영역 기반 로드 밸런싱 구현
- `HintBasedServiceInstanceListSupplier`: hint 기반 로드 밸런싱 구현

```java
public class CustomLoadBalancerConfiguration {
    // 영역 기반 로드 밸런싱 방식 사용
    @Bean
    public ServiceInstanceListSupplier discoveryClientServiceInstanceListSupplier(
            ConfigurableApplicationContext context) {
        return ServiceInstanceListSupplier.builder()
                    .withDiscoveryClient()
                    .withZonePreference()
                    .withCaching()
                    .build(context);
    }
}
```

Spring Cloud Load Balancer에 대한 더 자세하고 최신인 설명은 공식 문서를 참고하기를 권장합니다: <https://docs.spring.io/spring-cloud-commons/docs/current/reference/html/#spring-cloud-loadbalancer>. 모든 것은 공식 문서를 기준으로 하세요.

라운드 로빈 전략이면 대부분의 프로젝트 요구 사항을 충족할 수 있으며, 실제 프로젝트에서 특별한 요구가 없다면 보통 기본 라운드 로빈 전략을 사용합니다. 그리고 Ribbon과 Spring Cloud Load Balancer 모두 사용자 정의 로드 밸런싱 전략을 지원합니다.

개인적으로는 Ribbon만의 특정 기능이나 로드 밸런싱 전략이 꼭 필요한 경우가 아니라면 Spring 공식이 제공하는 Spring Cloud Load Balancer를 우선 선택하기를 권합니다.

마지막으로 제가 Ribbon 사용을 그다지 권하지 않는 이유를 말씀드리겠습니다.

Spring Cloud 2020.0.0 버전에서는 Eureka를 제외한 Netflix의 모든 컴포넌트가 제거되었습니다. Spring Cloud Hoxton.M2는 Netflix Ribbon을 대체하는 Spring Cloud Load Balancer를 처음으로 지원한 버전입니다.

초창기에 마이크로서비스를 공부할 때 Netflix가 오픈소스로 공개한 Feign, Ribbon, Zuul, Hystrix, Eureka 같은, 마이크로서비스 시스템 구축에 필수적인 유명 컴포넌트를 접했을 것이고, 지금도 아주 많은 회사가 이 컴포넌트들을 사용하고 있습니다. 과장이 아니라 Netflix는 Java 기술 스택의 마이크로서비스 발전을 이끌었습니다.

![](https://oss.javaguide.cn/github/javaguide/SpringCloudNetflix.png)

**그렇다면 Spring Cloud는 왜 이렇게 서둘러 Netflix 컴포넌트를 제거했을까요?** 주된 이유는 2018년에 Netflix가 오픈소스 핵심 컴포넌트인 Hystrix, Ribbon, Zuul, Eureka 등이 유지보수 상태에 들어가며 더 이상 새 기능을 개발하지 않고 버그만 수정한다고 발표했기 때문입니다. 그래서 Spring 공식은 Netflix 컴포넌트를 제거할 수밖에 없었습니다.

**Spring Cloud Alibaba**는 특히 중국 내 회사와 개인 개발자에게 좋은 선택입니다.

## 운영 환경 적용 제안

- **지표를 먼저 보고 알고리즘을 조정하세요**: 요청 수가 균등한지만 보지 말고 각 노드의 QPS, RT, P99, 오류율, 연결 수, CPU/메모리를 중점적으로 확인합니다.
- **느린 노드는 즉시 격리하세요**: 노드가 느려지면 최단 응답 시간, 최소 활성 같은 전략이 도움이 될 수 있지만, 근본 원인은 여전히 헬스 체크, Circuit Breaker, 트래픽 제외로 처리해야 합니다.
- **세션 고정 의존을 피하세요**: Cookie나 IP Hash로 세션을 고정해야 한다면 확장/축소와 노드 장애 시 사용자에게 미치는 영향을 평가해야 합니다. 세션은 Redis 같은 공유 스토리지에 두는 것을 더 권장합니다.
- **카나리 배포는 롤백이 가능해야 합니다**: 7계층 로드 밸런싱은 Header, Cookie, 사용자 ID에 따른 카나리 배포에 자주 쓰이며, 카나리 규칙은 빠르게 끌 수 있어야 합니다.
- **지역 간 트래픽은 가까운 곳으로 스케줄링하세요**: 전국 또는 글로벌 비즈니스는 보통 DNS/GSLB와 결합해 사용자를 더 가까운 데이터 센터나 가용 영역으로 스케줄링해야 합니다.

## 참고

- 핵심 정리 | eBay의 4계층 소프트웨어 로드 밸런싱 구현(중국어 글): <https://mp.weixin.qq.com/s/bZMxLTECOK3mjdgiLbHj-g>
- HTTP Load Balancing(Nginx 공식 문서): <https://docs.nginx.com/nginx/admin-guide/load-balancer/http-load-balancer/>
- 쉽게 풀어 쓴 로드 밸런싱 - vivo 인터넷 기술(중국어 글): <https://www.cnblogs.com/vivotech/p/14859041.html>
