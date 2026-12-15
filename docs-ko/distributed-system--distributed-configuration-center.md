---
title: "분산 설정 센터 상세 해설: Apollo, Nacos, Spring Cloud Config와 K8s ConfigMap 비교"
description: 분산 설정 센터의 원리와 선정을 상세히 해설합니다. Apollo, Nacos, Spring Cloud Config, Kubernetes ConfigMap의 아키텍처 차이, 설정 푸시 메커니즘, 카나리 릴리스, 고가용성 설계와 면접 빈출 포인트를 다룹니다.
category: 분산
keywords:
  - 설정 센터
head:
  - - meta
    - name: keywords
      content: 설정 센터,분산 설정 센터,Apollo,Nacos,Spring Cloud Config,Kubernetes ConfigMap,설정 푸시,롱 폴링,카나리 릴리스,설정 센터 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/distributed-configuration-center.md

## 왜 설정 센터를 사용해야 하나요?

마이크로서비스 아키텍처에서는 애플리케이션이 독립적으로 배포되는 수많은 서비스로 나뉘고, 서비스마다 자신의 설정(서비스 주소, 데이터베이스 파라미터, 기능 스위치 등)을 갖습니다. 설정 항목 수는 서비스 수, 환경 수, 클러스터 수와 함께 늘어납니다. 전통적인 설정 파일 방식에는 다음과 같은 문제가 있습니다.

- **수정 시 재시작 필요**: 설정이 코드 저장소에 있든 외부 파일에 있든, 많은 애플리케이션은 새 설정을 적용하려면 프로세스를 재시작해야 합니다.
- **배포와의 결합**: 설정이 코드 저장소에 있으면 설정 변경이 코드 배포와 묶이는 경우가 많아, 독립적으로 카나리 릴리스하거나 롤백하기 어렵습니다.
- **부족한 보안성**: 민감한 설정(데이터베이스 비밀번호, API Key)을 코드 저장소에 그대로 쓰면 유출되기 쉽습니다.
- **권한 제어 부재**: 설정의 조회, 수정, 배포 같은 작업에 세밀한 권한 통제를 할 수 없습니다.
- **분산된 설정으로 인한 관리 어려움**: 여러 환경(개발/테스트/운영)과 여러 클러스터의 설정이 곳곳에 흩어져 있어 통합 관리하기 어렵습니다.

이에 더해 설정 센터는 보통 다음과 같은 부가 기능을 제공합니다.

- **버전 관리**: 설정을 변경할 때마다 수정자, 수정 시간, 수정 내용을 기록하고, 한 번의 조작으로 롤백할 수 있습니다.
- **카나리 릴리스**: 먼저 일부 인스턴스에만 설정을 푸시해 검증하여 변경 위험을 낮춥니다(Apollo, Nacos 1.1.0+ 지원).

![Apollo 설정 센터](https://oss.javaguide.cn/github/javaguide/config-center/view-release-history.png)

물론 모든 시스템에 설정 센터가 필요한 것은 아닙니다. 모놀리식 애플리케이션, 단일 환경, 설정 항목이 매우 적고 변경 빈도가 낮은 시나리오라면 `application-{profile}.yml`, 환경 변수 또는 Kubernetes ConfigMap + 롤링 재시작으로 보통 충분합니다. 설정 센터는 추가적인 운영 비용, 장애 도메인, 문제 추적 경로를 가져오므로 소규모 팀이나 설정 변경이 드문 시나리오에서는 과도하게 엔지니어링할 필요가 없습니다.

분산 시스템 관점에서 보면 설정 센터는 전형적인 컨트롤 플레인(control plane)입니다. "지금 어떤 설정을 사용해야 하는가"를 결정하는 것이 설정 센터의 역할이고, 클라이언트는 설정을 가져오고, 캐시하고, 감시하고, 갱신하는 역할을 맡습니다. 설정 배포, 카나리, 롤백, 클라이언트 로컬 스냅숏은 모두 중앙 집중식 의사 결정과 클라이언트 장애 대응 사이의 트레이드오프를 다룹니다. 이 트레이드오프는 [분산 협조 상세 해설](distributed-system--protocol--centralized-and-decentralized.md)과 함께 이해하면 좋습니다.

설정 센터는 [RPC](distributed-system--rpc--README.md), [API 게이트웨이](distributed-system--api-gateway.md)와 함께 등장하는 경우도 많습니다. RPC 프레임워크는 서비스 주소, 타임아웃, 재시도, 서비스 저하(Fallback) 같은 거버넌스 설정을 가져와야 하고, 게이트웨이도 동적 라우팅과 카나리 규칙을 위해 설정 센터에 의존할 수 있습니다. 이들이 해결하는 문제는 서로 다르지만, 실제 마이크로서비스 체계에서는 보통 같은 호출 경로로 연결됩니다.

## 대표적인 설정 센터에는 어떤 것이 있나요? 어떻게 선택하나요?

| 방안                                                                | 상태            | 특징                                                      |
| ------------------------------------------------------------------- | --------------- | --------------------------------------------------------- |
| [Spring Cloud Config](https://cloud.spring.io/spring-cloud-config/) | 활발            | Spring 생태계에서 네이티브 지원, Git 기반 저장            |
| [Nacos](https://github.com/alibaba/nacos)                           | 활발            | 알리바바 오픈소스, 설정 센터 + 서비스 디스커버리 통합     |
| [Apollo](https://github.com/apolloconfig/apollo)                    | 활발            | 씨트립(Ctrip) 오픈소스, 설정 관리, 권한, 감사 기능이 강함 |
| K8s ConfigMap                                                       | 활발            | Kubernetes 네이티브 방안                                  |
| Disconf / Qconf                                                     | 장기간 비활성   | 신규 프로젝트에는 사용을 권장하지 않음                    |

**선정 제안**:

- 설정 센터만 필요하다 → **Apollo**(관리 기능이 더 세밀함) 또는 **Nacos**(단일 노드 기동이 더 가벼움)
- 설정 센터 + 서비스 디스커버리가 필요하다 → **Nacos**
- Spring Cloud 체계이면서 단순함을 추구한다 → **Spring Cloud Config**
- Kubernetes 환경 → **K8s ConfigMap 마운트 + 애플리케이션 계층의 파일 감시**. ConfigMap을 Volume으로 마운트하면 kubelet이 주기적으로 동기화하며, 최종적으로 보이는 시점은 kubelet 동기화 주기와 로컬 캐시 전파 방식에 따라 달라집니다. 환경 변수 방식과 `subPath` 마운트는 자동으로 갱신되지 않습니다. 핫 리로드는 inotify로 마운트된 파일을 감시하는 방법도 있고, Spring Cloud Kubernetes로 K8s Watch API를 통해 ConfigMap 변경을 감시하고 갱신을 트리거하는 방법도 있습니다.

**Apollo vs Nacos vs Spring Cloud Config**

> **버전 안내**: 아래 비교는 Apollo 2.x, Nacos 2.x, Spring Cloud Config 4.x/5.x를 기준으로 합니다. Spring Boot 3 체계는 보통 Spring Cloud Config 4.x에 대응하고, Spring Boot 4 체계는 더 새로운 Spring Cloud 2025.x 릴리스 트레인에 대응합니다. 여전히 Spring Boot 2 체계라면 Spring Cloud Config 3.x에 대응합니다.

| 기능 항목        | Apollo                                                  | Nacos                                              | Spring Cloud Config                    |
| ---------------- | ------------------------------------------------------- | -------------------------------------------------- | -------------------------------------- |
| 설정 UI          | 지원(권한, 감사, 배포 프로세스가 비교적 완비됨)         | 지원                                               | 없음(보통 Git 플랫폼에서 조작)         |
| 설정 실시간 반영 | 지원(HTTP 롱 폴링, 보통 초 단위로 감지)                 | 지원(gRPC 변경 알림 + 클라이언트 Pull)             | 준실시간(refresh 트리거 또는 Bus 브로드캐스트 필요) |
| 버전 관리        | 네이티브 지원                                           | 네이티브 지원                                      | Git에 의존                             |
| 권한 관리        | 지원(애플리케이션/네임스페이스/환경 등 다층 단위)       | 지원                                               | Git 플랫폼에 의존                      |
| 카나리 릴리스    | 지원(규칙이 더 세밀함)                                  | 지원(1.1.0+, 기능은 상대적으로 기본적)             | 지원하지 않음                          |
| 설정 롤백        | 지원                                                    | 지원                                               | Git에 의존                             |
| 알림 통지        | 지원                                                    | 지원                                               | 지원하지 않음                          |
| 다중 언어        | 지원(Open API / 다중 언어 클라이언트)                   | 지원(Open API / 다중 언어 클라이언트)              | Spring 애플리케이션 중심               |
| 다중 환경        | 지원(보통 물리적 격리)                                  | 지원(주로 Namespace 논리적 격리)                   | 여러 Git 저장소와 함께 구성 필요       |
| 의존 컴포넌트    | MySQL(레지스트리는 기본적으로 Config Service에 내장)    | 외부 MySQL(운영 환경 권장) / 내장 Derby + JRaft    | Git + 선택적 메시지 큐                 |

**심층 비교**:

1. **Apollo**: 권한 모델, 배포 감사, 배포 전 diff, 카나리 규칙 같은 관리 특성이 더 세밀하여 설정 거버넌스 요구 사항이 높은 팀에 적합합니다. 여러 환경(FAT/UAT/PROD)을 물리적으로 격리하는 시나리오에서는 환경마다 Config Service, Admin Service, 독립된 데이터베이스를 배포해야 하므로 운영 진입 장벽이 중간 이상입니다
2. **Nacos**: 설정 + 레지스트리를 하나로 통합했고 배포가 간단합니다(단일 노드 모드는 Jar 패키지 하나뿐). 운영 클러스터에서는 외부 MySQL 사용을 권장하며, 내장 Derby + JRaft는 테스트나 소규모 시나리오에 더 적합합니다. Nacos의 Namespace/Group/DataId 모델은 빠르게 익힐 수 있지만, 환경 격리는 보통 논리적 격리 쪽에 가깝습니다
3. **Spring Cloud Config**: 아키텍처가 가장 단순하지만(Git 기반) 실시간성이 떨어지며, 자동 갱신을 구현하려면 추가 컴포넌트가 필요합니다

## 설정 센터, 레지스트리, K8s ConfigMap의 경계

- **애플리케이션 설정 센터(Apollo/Nacos/Spring Cloud Config)**: 비즈니스 파라미터, 스위치, 임계값, 연결 정보 같은 애플리케이션 설정의 중앙 집중 관리, 감사, 카나리, 동적 갱신을 주로 해결합니다.
- **서비스 레지스트리(Eureka/Nacos/Consul)**: 서비스 인스턴스 등록, 디스커버리, 상태 동기화를 주로 해결합니다. Nacos는 설정 센터와 레지스트리 기능을 함께 제공하지만 두 역할은 여전히 다릅니다.
- **Kubernetes ConfigMap**: Pod 시작 파라미터, 환경 변수, 마운트 파일 등 컨테이너 런타임 설정 관리를 주로 해결하며, 배포 승인, 카나리 규칙, 애플리케이션 내부 객체 갱신을 기본적으로 제공하지는 않습니다.
- **Service Mesh / Ingress 설정**: 트래픽 라우팅, Circuit Breaker, 재시도, 타임아웃, 카나리 트래픽 같은 거버넌스 정책을 주로 해결하며, 설정 대상은 보통 CRD나 컨트롤 플레인 리소스입니다.

## 설정 센터의 핵심 설계 포인트

설정 센터를 설계하거나 선정할 때는 다음 기능에 주목해야 합니다.

### 1. 설정 푸시 메커니즘

| 모드         | 실시간성            | 서버 부하                      | 구현 복잡도 | 적합한 시나리오     |
| ------------ | ------------------- | ------------------------------ | ----------- | ------------------- |
| **Push 모드** | 높음(밀리초 단위)  | 높음(연결 유지 필요)           | 높음        | 강한 실시간성 요구  |
| **Pull 모드** | 낮음(초~분 단위)   | 높음(불필요한 폴링)            | 낮음        | 설정 변경이 매우 드묾 |
| **롱 폴링**  | 중상(초 단위)       | 중간(대량 연결 시 메모리 부담이 큼) | 중간   | **주류 방안**       |

> **푸시 메커니즘 설명**:
>
> - **Apollo**: HTTP 롱 폴링을 사용합니다. 클라이언트가 요청을 보내고, 서버에 변경이 있으면 즉시 반환합니다. 변경이 없으면 요청을 보류(hang)합니다(서버 기본값은 약 60s이고 클라이언트 read timeout은 보통 더 깁니다). 그동안 변경이 생기면 즉시 응답합니다.
> - **Nacos 2.x**: 서비스 디스커버리 경로는 gRPC 양방향 스트림으로 업그레이드되어 실시간성이 더 좋습니다. 설정 센터 경로는 더 정확히 말하면 "변경 알림 + 클라이언트 Pull"의 2단계 모델로, 서버가 설정이 바뀌었음을 알리면 클라이언트가 필요에 따라 최신 설정 내용을 가져옵니다.
>
> **참고**: 엄밀히 말하면 롱 폴링도 여전히 클라이언트가 시작하는 Pull 요청이며, 서버가 요청을 보류하는 방식으로 근실시간을 구현할 뿐입니다. 이 표는 업계 관례에 따라 동작 특성을 부각하기 위해 따로 분리했습니다. 롱 폴링은 짧은 주기 폴링보다 CPU와 네트워크 오버헤드를 아낄 수 있지만, 클라이언트 규모가 수십만 단위에 이르면 서버는 여전히 대량의 보류 요청을 유지해야 합니다. Apollo를 예로 들면, 서버는 Spring MVC `DeferredResult`로 요청을 보류하고 내부적으로 Servlet 3.0 비동기 특성과 Tomcat NIO Connector를 기반으로 이를 처리하므로 메모리와 연결 수 상한에 대한 요구가 여전히 존재합니다.

### 2. 필수 기능 체크리스트

- **권한 제어**: 설정의 조회, 수정, 배포에 대해 단계별 권한을 부여해야 합니다
- **감사 로그**: 설정 변경의 작업자, 시간, 내용을 완전하게 기록합니다
- **버전 관리**: 배포할 때마다 버전 번호를 생성하고, 임의의 과거 버전으로 롤백할 수 있습니다
- **카나리 릴리스**: 설정을 먼저 일부 인스턴스에 푸시하고, 검증을 통과하면 전체에 배포합니다
- **다중 환경 격리**: 개발, 테스트, 운영 환경의 설정을 독립적으로 관리합니다
- **고가용성 배포**: 설정 센터 자체를 클러스터로 배포하여 단일 장애점을 피해야 합니다

### 3. 클라이언트 장애 대응과 시작 순서

설정 센터는 인프라이므로 한 번 사용 불가 상태가 되면 수많은 비즈니스 애플리케이션에 영향을 줍니다. 따라서 클라이언트는 장애 대응 능력을 갖추어야 합니다.

- **다단계 캐시**: 메모리의 설정을 우선 읽고, 설정 센터를 사용할 수 없으면 로컬 스냅숏을 읽으며, 로컬 스냅숏도 없으면 코드에 있는 대비용 기본값을 사용하거나 기동을 거부합니다.
- **서비스 저하(Fallback) 기동**: 핵심이 아닌 설정은 먼저 로컬 스냅숏으로 기동한 뒤 비동기로 설정 센터에 연결할 수 있습니다. 데이터베이스 주소, 암호화 키 같은 핵심 설정은 "설정이 없으면 기동하지 않는" 방식을 선택할 수 있습니다.
- **재연결**: 롱 폴링이나 장기 연결이 끊어진 뒤 클라이언트는 백오프(backoff) 전략으로 재연결하여, 설정 센터가 복구될 때 순간적인 트래픽에 압도되는 것을 피해야 합니다.
- **갱신 경계**: 동적 갱신이 모든 객체가 자동으로 바뀐다는 뜻은 아닙니다. 예를 들어 Spring에서 일반 필드, `final` 필드 또는 조건부 어셈블리 로직에 이미 주입된 값은 기대한 대로 갱신되지 않을 수 있으므로, `@RefreshScope`, 리스너를 함께 쓰거나 Bean 라이프사이클을 다시 설계해야 합니다.

## Apollo를 예로 설정 센터의 설계 살펴보기

### Apollo 소개

Apollo 공식 소개에 따르면 다음과 같습니다.

> [Apollo](https://github.com/apolloconfig/apollo)(아폴로)는 씨트립 프레임워크 부서에서 개발한 분산 설정 센터로, 애플리케이션의 서로 다른 환경과 서로 다른 클러스터의 설정을 중앙 집중식으로 관리할 수 있고, 설정이 수정되면 애플리케이션 쪽으로 실시간 푸시할 수 있으며, 규범화된 권한과 프로세스 거버넌스 등의 특성을 갖추고 있어 마이크로서비스 설정 관리 시나리오에 적합합니다.
>
> 서버는 Spring Boot와 Spring Cloud 기반으로 개발되었고, 패키징 후 바로 실행할 수 있으며 Tomcat 같은 애플리케이션 컨테이너를 별도로 설치할 필요가 없습니다.
>
> Java 클라이언트는 어떤 프레임워크에도 의존하지 않아 모든 Java 런타임 환경에서 실행할 수 있고, Spring/Spring Boot 환경도 비교적 잘 지원합니다.

Apollo의 핵심 특성:

- **설정 수정 실시간 반영(핫 배포)**: 롱 폴링 기반으로 1s 안에 최신 설정을 받을 수 있습니다
- **카나리 릴리스**: 설정을 일부 애플리케이션에만 푸시하여 변경 위험을 낮춥니다
- **간단한 배포**: 단일 환경에서는 MySQL에만 의존합니다. Apollo에 내장된 레지스트리(기본값은 Eureka)는 Config Service 프로세스 안에서 내장 방식으로 실행되므로 독립적으로 배포할 필요가 없습니다. 여러 환경을 물리적으로 격리할 때는 환경마다 Config Service, Admin Service, 독립 데이터베이스를 한 세트씩 배포해야 합니다
- **언어 독립**: HTTP 인터페이스를 제공하므로 프로그래밍 언어를 제한하지 않습니다

Apollo 사용 방법은 [Apollo 공식 사용 가이드](https://www.apolloconfig.com/#/zh/)를 참고하세요.

### Apollo 아키텍처 해설

공식에서 제시한 Apollo 기본 모델입니다(이미지 출처: Apollo 공식 문서 - Apollo Design).

![](https://img-blog.csdnimg.cn/a75ccb863e4a401d947c87bb14af7dc3.png)

1. 사용자가 Apollo 설정 센터에서 설정을 수정/배포합니다
2. Apollo 설정 센터가 애플리케이션에 설정이 변경되었음을 알립니다
3. 애플리케이션이 Apollo 설정 센터에 접근하여 최신 설정을 가져옵니다

공식 아키텍처 다이어그램입니다(이미지 출처: Apollo 공식 문서 - Apollo Design).

![](https://img-blog.csdnimg.cn/79c7445f9dbc45adb45699d40ef50f44.png)

### 컴포넌트 설명

| 컴포넌트             | 역할                                                                                              | 기본 포트              |
| -------------------- | ------------------------------------------------------------------------------------------------- | ---------------------- |
| **Portal**           | Web 관리 UI로, 설정의 시각적 관리를 제공                                                          | 8070                   |
| **Client**           | 클라이언트 SDK로, 설정 조회와 변경 감시 기능을 제공                                               | -                      |
| **Meta Server**      | 서비스 디스커버리 진입점으로, Config Service와 같은 프로세스이며 Client/Portal이 서비스 주소를 얻도록 함 | 8080                   |
| **Config Service**   | 설정 읽기와 롱 폴링 알림 인터페이스를 제공하여 Client가 호출하도록 하며, 레지스트리도 내장           | 8080                   |
| **Admin Service**    | 설정 관리 인터페이스를 제공하여 Portal이 호출하도록 함                                            | 8090                   |
| **Eureka(내장)**     | Config Service와 같은 프로세스에 내장된 레지스트리 인스턴스로, Config/Admin Service가 등록·탐색하며 독립 배포가 필요 없음 | Config Service와 동일 |
| **MySQL**            | 설정 데이터와 메타데이터를 저장                                                                   | 3306                   |

Apollo 2.0+는 SPI를 통해 서비스 등록·탐색 구현을 교체하는 것을 지원하며, 예를 들어 Nacos, Consul, Polaris 등을 연동할 수 있습니다. 다만 기본 배포 모델에서 Eureka는 Config Service에 내장된 기능이므로, 별도로 운영해야 하는 외부 Eureka 클러스터로 이해해서는 안 됩니다.

### 핵심 흐름

**Client 측(설정 가져오기)**:

1. Client가 시작할 때 Meta Server에 접근하여 Config Service 주소 목록을 가져옵니다
2. Client가 서비스 주소를 로컬에 캐시합니다(Eureka에 장애가 나도 계속 사용 가능)
3. Client가 롱 폴링 요청을 보내 설정을 가져옵니다
4. Config Service가 설정 변경을 감지하면 즉시 응답합니다
5. Client가 메모리 캐시를 갱신하고, 변경 콜백을 트리거하며, **비동기로 로컬 파일 시스템에 영속화**합니다. Linux/Mac의 기본 캐시 디렉터리는 `/opt/data/{appId}/config-cache/`, Windows의 기본 위치는 `C:\opt\data\{appId}\config-cache\`이며, 시스템 속성 `apollo.cache-dir`로 직접 지정할 수도 있습니다

> **재해 복구 메커니즘**: Config Service가 모두 다운되고 애플리케이션까지 재시작되더라도, Client는 로컬 디스크에 캐시된 설정을 읽어 기동을 마칠 수 있으므로 애플리케이션의 가용성이 설정 센터에 강하게 의존하지 않도록 보장합니다.

**Portal 측(설정 배포)**:

1. 사용자가 Portal에서 설정을 수정하고 배포를 클릭합니다
2. Portal이 Admin Service의 배포 인터페이스를 호출합니다
3. Admin Service가 설정을 MySQL에 기록하고 배포 버전을 생성합니다
4. Config Service가 롱 폴링을 통해 Client에 설정이 변경되었음을 알립니다
5. Client가 최신 설정을 다시 가져옵니다

### Client 사용 예시

설정 가져오기:

```java
Config config = ConfigService.getAppConfig();
String someKey = "someKeyFromDefaultNamespace";
String someDefaultValue = "someDefaultValueForTheKey";
String value = config.getProperty(someKey, someDefaultValue);
```

설정 변경 감시:

```java
Config config = ConfigService.getAppConfig();
config.addChangeListener(new ConfigChangeListener() {
    @Override
    public void onChange(ConfigChangeEvent changeEvent) {
        // 설정 변경 처리
        for (String key : changeEvent.changedKeys()) {
            ConfigChange change = changeEvent.getChange(key);
            System.out.println(String.format(
                "Key: %s, Old: %s, New: %s",
                key, change.getOldValue(), change.getNewValue()));
        }
    }
});
```

Spring Boot 프로젝트에서 운영 코드는 보통 하위 수준 API를 곳곳에서 직접 호출하지 않고, Apollo Spring 통합을 통해 설정 주입과 갱신을 처리합니다. 예를 들어 `@EnableApolloConfig`로 Apollo를 활성화하고, `@Value`, `@ConfigurationProperties` 또는 `@ApolloConfigChangeListener`로 변경을 감시합니다. 다만 조건부 어셈블리 클래스(예: `@ConditionalOnProperty`)와 이미 초기화가 끝난 복잡한 Bean은 설정이 바뀌어도 자동으로 다시 생성되지 않을 수 있으므로, 핵심 설정 변경은 여전히 비즈니스 갱신 전략과 함께 검증해야 합니다.

## Nacos 설정 센터의 핵심 모델

Nacos는 설정 센터와 서비스 디스커버리 기능을 함께 제공하는데, 이것이 Apollo와의 주요 차이점 중 하나입니다. 설정 센터 관점에서 Nacos는 보통 3계층 모델로 하나의 설정을 식별합니다.

- **Namespace**: 보통 환경 또는 테넌트 격리에 사용되며, 예를 들어 dev, test, prod가 있습니다.
- **Group**: 보통 비즈니스 도메인 또는 애플리케이션 그룹에 사용되며, 기본값은 `DEFAULT_GROUP`입니다.
- **DataId**: 구체적인 설정 파일 또는 설정 항목의 식별자이며, 예를 들어 `order-service.yaml`입니다.

Nacos의 설정 저장소도 배포 형태에 따라 구분해야 합니다.

- **운영 클러스터**: 외부 MySQL에 설정 데이터를 저장하는 것을 권장하며, 데이터 일관성은 주로 MySQL 자체의 고가용성 방안이 보장합니다.
- **내장 저장소**: Nacos는 Derby 같은 내장 저장소도 지원합니다. 클러스터 모드에서 Nacos는 JRaft로 각 노드의 내장 저장소를 하나의 논리 클러스터로 묶으며, 테스트, 소규모 또는 운영 비용에 특히 민감한 시나리오에 적합하지만 문제 해결 복잡도는 더 높습니다.

Nacos 2.x가 gRPC 장기 연결을 도입한 뒤로, 클라이언트와 서버 사이의 연결 오버헤드는 1.x의 HTTP 롱 폴링보다 낮아졌습니다. 설정이 변경되면 서버는 클라이언트에 "어떤 설정이 바뀌었다"고 알리고, 클라이언트는 최신 설정 내용을 가져와 리스너를 콜백합니다. 이렇게 하면 큰 설정 내용을 알림 경로에 그대로 밀어 넣는 것을 피할 수 있고, 클라이언트가 로컬 스냅숏과 장애 대응을 하기에도 편리합니다.

Nacos 클라이언트도 로컬 스냅숏을 유지합니다. 설정 센터를 사용할 수 없을 때 클라이언트는 로컬 snapshot/failover 파일을 읽어 계속 기동하거나 실행할 수 있습니다. 구체적인 캐시 경로는 클라이언트 버전, 네임스페이스, 서버 주소, Group, DataId에 따라 달라지므로, 문제를 해결할 때는 대상 버전 클라이언트의 로그와 로컬 `nacos/config` 디렉터리를 기준으로 삼는 것이 좋습니다.

## 참고

- [Nacos 공식 문서](https://nacos.io/docs/latest/what-is-nacos/)
- [Nacos 클러스터 모드 배포](https://nacos.io/docs/v2.5/manual/admin/deployment/deployment-cluster/)
- [Apollo 공식 문서](https://www.apolloconfig.com/#/zh/README)
- [Apollo GitHub 저장소](https://github.com/apolloconfig/apollo)
- [Spring Cloud Config 공식 문서](https://cloud.spring.io/spring-cloud-config/)
- [Spring Cloud 버전 호환 매트릭스](https://spring.io/spring-cloud)
- [Kubernetes ConfigMap 공식 문서](https://kubernetes.io/docs/concepts/configuration/configmap/)
- [Nacos 1.1.0 릴리스, 카나리 설정 지원](https://nacos.io/zh-cn/blog/nacos%201.1.0.html)(중국어 글)
- [유짠에서의 Apollo 실전](https://mp.weixin.qq.com/s/Ge14UeY9Gm2Hrk--E47eJQ)(중국어 글)
- [마이크로서비스 설정 센터 선정 비교](https://www.itshangxp.com/spring-cloud/spring-cloud-config-center/)(중국어 글)
