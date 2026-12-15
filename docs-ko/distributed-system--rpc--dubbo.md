---
title: "Dubbo 면접 질문 정리: 아키텍처 원리, SPI, 로드 밸런싱, 서비스 거버넌스와 클러스터 장애 허용"
category: 분산
description: Dubbo의 자주 나오는 면접 질문을 정리했으며, Dubbo 아키텍처 원리, 서비스 노출과 참조, SPI 확장 메커니즘, 로드 밸런싱, 클러스터 장애 허용, 서비스 거버넌스, 레지스트리와 흔한 운영 문제를 다룹니다.
tag:
  - RPC
  - Dubbo
head:
  - - meta
    - name: keywords
      content: Dubbo,Dubbo 면접 질문,Dubbo 아키텍처,Dubbo SPI,로드 밸런싱,클러스터 장애 허용,서비스 거버넌스,레지스트리,RPC 프레임워크,분산 서비스 프레임워크
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/rpc/dubbo.md

::: tip

- Dubbo3가 이미 출시되었으며, 이 글은 Dubbo2를 기준으로 작성되었습니다. Dubbo3는 Dubbo2에서 발전한 것으로, 기존의 핵심 기능 특성을 유지하면서 사용 편의성, 초대규모 마이크로서비스 실무, 클라우드 네이티브 인프라 적응, 보안 설계 등 여러 방향에서 전면적으로 업그레이드되었습니다.
- 이 글의 많은 링크는 이미 유효하지 않습니다. 주된 이유는 Dubbo 공식 문서가 개편되면서 URL이 무효화되었기 때문입니다.

:::

이 글은 RPC의 기본 호출 흐름을 이미 이해하고 있다고 가정합니다. 동적 프록시, 직렬화, 네트워크 전송, 서비스 디스커버리 같은 개념이 아직 익숙하지 않다면 먼저 [RPC 원격 프로시저 호출 상세 설명](distributed-system--rpc--rpc-intro.md)을 읽어 보세요. Dubbo는 레지스트리, 로드 밸런싱, 클러스터 장애 허용과 관련되므로 이 부분은 [ZooKeeper 특집](distributed-system--distributed-process-coordination--zookeeper--README.md)과 함께 보아도 좋습니다.

이 글은 제가 공식 문서와 평소 사용 경험을 바탕으로 Dubbo에 대해 정리한 것입니다. 보충해 주시면 환영합니다!

## Dubbo 기초

### Dubbo란 무엇인가요?

![Dubbo 공식 사이트](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/rpc/dubbo.org-overview.png)

[Apache Dubbo](https://github.com/apache/dubbo) |ˈdʌbəʊ|는 고성능의 경량 오픈소스 WEB 및 RPC 프레임워크입니다.

[Dubbo 공식 문서](https://dubbo.apache.org/zh/)의 소개에 따르면 Dubbo는 여섯 가지 핵심 능력을 제공합니다.

1. 인터페이스 프록시 기반의 고성능 RPC 호출.
2. 지능형 장애 허용과 로드 밸런싱.
3. 서비스 자동 등록과 디스커버리.
4. 높은 확장성.
5. 런타임 트래픽 스케줄링.
6. 시각화된 서비스 거버넌스와 운영.

![Dubbo가 제공하는 여섯 가지 핵심 능력](https://oss.javaguide.cn/%E6%BA%90%E7%A0%81/dubbo/dubbo%E6%8F%90%E4%BE%9B%E7%9A%84%E5%85%AD%E5%A4%A7%E6%A0%B8%E5%BF%83%E8%83%BD%E5%8A%9B.png)

간단히 말해, **Dubbo는 원격 서비스를 호출하도록 도와줄 뿐 아니라 지능형 로드 밸런싱 같은 다른 즉시 사용 가능한 기능도 제공합니다.**

Dubbo는 현재 34.4k에 가까운 Star를 받았습니다.

**2020년 OSC 중국 오픈소스 프로젝트** 선정 행사에서 Dubbo는 개발 프레임워크 및 기초 컴포넌트 분야 프로젝트 중 7위에 올랐습니다. 몇 년 전과 비교하면 인기와 순위가 다소 하락했습니다.

![](https://oss.javaguide.cn/%E6%BA%90%E7%A0%81/dubbo/image-20210107153159545.png)

Dubbo는 알리바바가 오픈소스로 공개했고, 이후 Apache에 합류했습니다. Dubbo가 등장한 덕분에 점점 더 많은 회사가 분산 아키텍처를 사용하고 받아들이기 시작했습니다.

### 왜 Dubbo를 사용하나요?

인터넷이 발전하면서 웹사이트의 규모가 점점 커지고 사용자 수도 점점 늘었습니다. 단일 애플리케이션 아키텍처나 수직 애플리케이션 아키텍처로는 요구를 충족할 수 없게 되었고, 이때 분산 서비스 아키텍처가 탄생했습니다.

분산 서비스 아키텍처에서는 시스템이 SMS 서비스, 보안 서비스처럼 서로 다른 서비스로 나뉘며, 각 서비스가 시스템의 핵심 서비스 중 하나를 독립적으로 제공합니다.

Java RMI(Java Remote Method Invocation)나 Hessian처럼 원격 호출을 지원하는 프레임워크로 원격 서비스를 간단히 노출하고 참조할 수 있습니다. 하지만! 서비스가 점점 많아지면 서비스 호출 관계가 점점 복잡해집니다. 애플리케이션 접근 부하가 점점 커지면 로드 밸런싱과 서비스 모니터링에 대한 요구도 시급해집니다. F5 같은 하드웨어로 로드 밸런싱을 할 수 있지만, 비용이 늘어나고 단일 장애 지점의 위험도 존재합니다.

그런데 Dubbo의 등장으로 위 문제들이 해결되었습니다. **Dubbo는 어떤 문제를 해결해 줄까요?**

1. **로드 밸런싱**: 같은 서비스가 서로 다른 머신에 배포되어 있을 때 어느 머신의 서비스를 호출할지 결정합니다.
2. **서비스 호출 체인 생성**: 시스템이 발전하면서 서비스가 많아지고 서비스 간 의존 관계가 복잡하게 얽혀, 어떤 애플리케이션이 어떤 애플리케이션보다 먼저 시작되어야 하는지조차 구분하기 어려워지고 아키텍트도 애플리케이션의 아키텍처 관계를 온전히 설명하지 못하게 됩니다. Dubbo는 서비스끼리 서로 어떻게 호출하는지를 파악하도록 해 줍니다.
3. **서비스 접근 부하 및 소요 시간 통계, 리소스 스케줄링과 거버넌스**: 접근 부하를 기반으로 클러스터 용량을 실시간으로 관리하여 클러스터 활용률을 높입니다.
4. ……

![Dubbo 기능 개요](https://oss.javaguide.cn/github/javaguide/system-design/distributed-system/rpc/dubbo-features-overview.jpg)

또한 Dubbo는 분산 시스템뿐 아니라 요즘 인기 있는 마이크로서비스 시스템에도 적용할 수 있습니다. 다만 마이크로서비스에서는 Spring Cloud가 더 널리 쓰이므로, 보통 Dubbo를 언급할 때는 대부분 분산 시스템의 경우를 가리킨다고 생각합니다.

**방금 분산이라는 개념을 언급했는데, 이어서 분산이 무엇이고 왜 분산이 필요한지 설명하겠습니다.**

## 분산 기초

### 분산이란 무엇인가요?

분산, 혹은 SOA 분산에서 중요한 것은 서비스 지향입니다. 간단히 말해 분산이란 전체 시스템을 서로 다른 서비스로 나누어 이 서비스들을 서로 다른 서버에 배치함으로써 모놀리식 서비스의 부담을 줄이고 동시성과 성능을 높이는 것입니다. 예를 들어 전자상거래 시스템은 주문 시스템, 상품 시스템, 로그인 시스템 등으로 간단히 나눌 수 있으며, 나뉜 각 서비스는 서로 다른 머신에 배포할 수 있습니다. 특정 서비스의 트래픽이 많다면 그 서비스를 여러 머신에 동시에 배포할 수도 있습니다.

![분산 트랜잭션 도식](https://oss.javaguide.cn/java-guide-blog/%E5%88%86%E5%B8%83%E5%BC%8F%E4%BA%8B%E5%8A%A1%E7%A4%BA%E6%84%8F%E5%9B%BE.png)

### 왜 분산이 필요한가요?

개발 관점에서 보면 모놀리식 애플리케이션은 코드가 한곳에 모여 있지만, 분산 시스템은 코드가 비즈니스에 따라 나뉩니다. 따라서 각 팀이 하나의 서비스 개발을 맡을 수 있어 개발 효율이 올라갑니다. 또 코드를 비즈니스별로 나누면 유지보수와 확장이 더 쉬워집니다.

그리고 시스템을 분산으로 나누면 시스템 확장과 유지보수가 쉬워질 뿐 아니라 시스템 전체의 성능도 높일 수 있다고 생각합니다. 생각해 보세요. 전체 시스템을 서로 다른 서비스/시스템으로 나누고 각 서비스/시스템을 서버 한 대에 따로 배포하면 시스템 성능이 크게 높아지지 않겠습니까?

## Dubbo 아키텍처

### Dubbo 아키텍처의 핵심 역할에는 무엇이 있나요?

[공식 문서의 프레임워크 설계 장](https://dubbo.apache.org/zh/docs/v2.7/dev/design/)에서 이미 매우 자세히 소개하고 있으므로, 여기서는 비교적 중요한 점 몇 가지만 다시 짚겠습니다.

![Dubbo 아키텍처의 핵심 역할](https://oss.javaguide.cn/%E6%BA%90%E7%A0%81/dubbo/dubbo-relation.jpg)

위 노드들과 그들 사이의 관계를 간단히 소개하면 다음과 같습니다.

- **Container:** 서비스 실행 컨테이너로, 서비스 제공자를 로드하고 실행합니다. 필수.
- **Provider:** 서비스를 노출하는 서비스 제공 측으로, 자신이 제공하는 서비스를 레지스트리에 등록합니다. 필수.
- **Consumer:** 원격 서비스를 호출하는 서비스 소비 측으로, 자신에게 필요한 서비스를 레지스트리에서 구독합니다. 필수.
- **Registry:** 서비스 등록과 디스커버리를 위한 레지스트리. 레지스트리는 서비스 제공자 주소 목록을 소비자에게 반환합니다. 선택.
- **Monitor:** 서비스의 호출 횟수와 호출 시간을 집계하는 모니터링 센터. 서비스 소비자와 제공자는 주기적으로 통계 데이터를 모니터링 센터로 보냅니다. 선택.

### Dubbo의 Invoker 개념을 알고 계신가요?

`Invoker`는 Dubbo 도메인 모델에서 매우 중요한 개념으로, Dubbo 소스 코드를 읽어 보았다면 이것을 수없이 보게 됩니다. 예를 들어 아래에서 설명할 로드 밸런싱 부분의 소스 코드에도 `Invoker`가 곳곳에 등장합니다.

간단히 말해 `Invoker`는 Dubbo가 원격 호출을 추상화한 것입니다.

![dubbo_rpc_invoke.jpg](https://oss.javaguide.cn/java-guide-blog/dubbo_rpc_invoke.jpg)

Dubbo 공식 표현에 따르면 `Invoker`는 다음과 같이 나뉩니다.

- 서비스 제공 `Invoker`
- 서비스 소비 `Invoker`

원격 메서드를 호출해야 한다면 원격 호출의 세부 사항을 숨기기 위해 동적 프록시가 필요하겠지요! 우리가 숨긴 이 세부 사항은 해당 `Invoker` 구현에 의존하며, `Invoker`가 실제 원격 서비스 호출을 수행합니다.

### Dubbo의 동작 원리를 알고 계신가요?

아래 그림은 Dubbo의 전체 설계로, 아래에서 위로 열 개의 계층으로 나뉘며 각 계층은 단방향으로 의존합니다.

> 왼쪽의 연한 파란색 배경은 서비스 소비 측이 사용하는 인터페이스, 오른쪽의 연한 초록색 배경은 서비스 제공 측이 사용하는 인터페이스, 중앙 축 위에 있는 것은 양측이 모두 사용하는 인터페이스입니다.

![dubbo-framework](https://oss.javaguide.cn/source-code/dubbo/dubbo-framework.jpg)

- **config 설정 계층**: Dubbo 관련 설정입니다. 코드 설정을 지원하며 Spring 기반 설정도 지원하고, `ServiceConfig`, `ReferenceConfig`를 중심으로 합니다.
- **proxy 서비스 프록시 계층**: 원격 메서드를 로컬 메서드처럼 간단히 호출할 수 있게 하는 핵심입니다. 실제 호출 과정은 프록시 클래스에 의존하며, `ServiceProxy`를 중심으로 합니다.
- **registry 레지스트리 계층**: 서비스 주소의 등록과 디스커버리를 캡슐화합니다.
- **cluster 라우팅 계층**: 여러 제공자에 대한 라우팅과 로드 밸런싱을 캡슐화하고 레지스트리와 연결하며, `Invoker`를 중심으로 합니다.
- **monitor 모니터링 계층**: RPC 호출 횟수와 호출 시간을 모니터링하며, `Statistics`를 중심으로 합니다.
- **protocol 원격 호출 계층**: RPC 호출을 캡슐화하며, `Invocation`, `Result`를 중심으로 합니다.
- **exchange 정보 교환 계층**: 요청-응답 패턴과 동기를 비동기로 변환하는 것을 캡슐화하며, `Request`, `Response`를 중심으로 합니다.
- **transport 네트워크 전송 계층**: mina와 netty를 통일된 인터페이스로 추상화하며, `Message`를 중심으로 합니다.
- **serialize 데이터 직렬화 계층**: 네트워크로 전송해야 하는 데이터를 직렬화합니다.

### Dubbo의 SPI 메커니즘을 알고 계신가요? Dubbo의 기본 구현은 어떻게 확장하나요?

SPI(Service Provider Interface) 메커니즘은 오픈소스 프로젝트에서 많이 쓰이며, 서비스/기능(예: 로드 밸런싱 전략)의 구현을 동적으로 찾아내도록 도와줍니다.

SPI의 구체적인 원리는 이렇습니다. 인터페이스의 구현 클래스를 설정 파일에 두고, 프로그램 실행 중에 설정 파일을 읽어 리플렉션으로 구현 클래스를 로드합니다. 이렇게 하면 실행 중에 인터페이스의 구현 클래스를 동적으로 교체할 수 있습니다. IoC의 결합도 제거 사상과 비슷합니다.

Java 자체도 SPI 메커니즘의 구현을 제공합니다. 다만 Dubbo는 이를 직접 사용하지 않고, 자신의 요구를 더 잘 충족하도록 Java 기본 SPI 메커니즘을 강화했습니다.

**그러면 Dubbo의 기본 구현은 어떻게 확장할까요?**

예를 들어 자신만의 로드 밸런싱 전략을 구현하고 싶다면 해당 구현 클래스 `XxxLoadBalance`를 만들어 `LoadBalance` 인터페이스 또는 `AbstractLoadBalance` 클래스를 구현합니다.

```java
package com.xxx;

import org.apache.dubbo.rpc.cluster.LoadBalance;
import org.apache.dubbo.rpc.Invoker;
import org.apache.dubbo.rpc.Invocation;
import org.apache.dubbo.rpc.RpcException;

public class XxxLoadBalance implements LoadBalance {
    public <T> Invoker<T> select(List<Invoker<T>> invokers, Invocation invocation) throws RpcException {
        // ...
    }
}
```

이 구현 클래스의 경로를 `resources` 디렉터리 아래 `META-INF/dubbo/org.apache.dubbo.rpc.cluster.LoadBalance` 파일에 적어 넣으면 됩니다.

```java
src
 |-main
    |-java
        |-com
            |-xxx
                |-XxxLoadBalance.java (LoadBalance 인터페이스 구현)
    |-resources
        |-META-INF
            |-dubbo
                |-org.apache.dubbo.rpc.cluster.LoadBalance (순수 텍스트 파일, 내용: xxx=com.xxx.XxxLoadBalance)
```

`org.apache.dubbo.rpc.cluster.LoadBalance`

```plain
xxx=com.xxx.XxxLoadBalance
```

이 밖에도 확장할 수 있는 선택지가 많으며, [공식 문서](https://cn.dubbo.apache.org/zh-cn/overview/home/)에서 찾아볼 수 있습니다.

### Dubbo의 마이크로커널 아키텍처를 알고 계신가요?

Dubbo는 마이크로커널(Microkernel) + 플러그인(Plugin) 방식, 즉 간단히 말해 마이크로커널 아키텍처를 채택했습니다. 마이크로커널은 플러그인을 조립하는 일만 담당합니다.

**마이크로커널 아키텍처란 무엇일까요?** 『소프트웨어 아키텍처 패턴』이라는 책은 이렇게 소개합니다.

> 마이크로커널 아키텍처 패턴(플러그인 아키텍처 패턴이라고도 함)은 제품 기반 애플리케이션을 구현하기 위한 자연스러운 패턴입니다. 제품 기반 애플리케이션은 이미 패키징되어 있고 여러 버전이 있으며, 서드파티 플러그인으로 내려받을 수 있는 것입니다. 그리고 많은 회사가 버전 번호, 설명, 로드 가능한 플러그인 방식을 갖춘 자사 내부 상용 애플리케이션을 개발하고 배포하기도 합니다(이것도 이 패턴의 특징입니다). 마이크로커널 시스템은 사용자가 추가 애플리케이션을 플러그인으로 핵심 애플리케이션에 추가할 수 있게 하여 확장성과 기능 분리의 활용법을 제공합니다.

마이크로커널 아키텍처는 두 종류의 컴포넌트를 포함합니다. **코어 시스템(core system)**과 **플러그인 모듈(plug-in modules)**입니다.

![](https://oss.javaguide.cn/source-code/dubbo/%E5%BE%AE%E5%86%85%E6%A0%B8%E6%9E%B6%E6%9E%84%E7%A4%BA%E6%84%8F%E5%9B%BE.png)

코어 시스템은 시스템에 필요한 핵심 능력을 제공하고, 플러그인 모듈은 시스템의 기능을 확장할 수 있습니다. 따라서 마이크로커널 아키텍처 기반의 시스템은 기능 확장이 매우 쉽습니다.

우리가 흔히 쓰는 IDE도 마이크로커널 아키텍처 기반으로 설계되었다고 볼 수 있습니다. IDEA, VSCode 같은 대부분의 IDE는 플러그인을 제공하여 자신의 기능을 풍부하게 합니다.

Dubbo가 마이크로커널 아키텍처 기반이기 때문에 우리는 Dubbo의 기능 포인트를 마음대로 교체할 수 있습니다. 예를 들어 Dubbo의 직렬화 모듈 구현이 자신의 요구에 맞지 않는다고 생각된다면 괜찮습니다! 직접 직렬화 모듈을 구현하면 되니까요!

일반적으로 마이크로커널은 Factory, IoC, OSGi 등의 방식으로 플러그인의 생명 주기를 관리합니다. Dubbo는 Spring 같은 IoC 컨테이너에 의존하고 싶지 않았고, 작은 IoC 컨테이너를 직접 만들고 싶지도 않았기(과잉 설계) 때문에, 가장 단순한 Factory 방식으로 플러그인을 관리하는 방법을 채택했습니다. 바로 **JDK 표준 SPI 확장 메커니즘**(`java.util.ServiceLoader`)입니다.

### Dubbo 아키텍처에 관한 몇 가지 자가 점검 질문

#### 레지스트리의 역할을 알고 계신가요?

레지스트리는 서비스 주소의 등록과 조회를 담당하며 디렉터리 서비스에 해당합니다. 서비스 제공자와 소비자는 시작할 때만 레지스트리와 상호작용합니다.

#### 서비스 제공자가 다운되면 레지스트리는 무엇을 하나요?

레지스트리는 즉시 이벤트를 푸시하여 소비자에게 알립니다.

#### 모니터링 센터의 역할은 무엇인가요?

모니터링 센터는 각 서비스의 호출 횟수, 호출 시간 등을 집계합니다.

#### 레지스트리와 모니터링 센터가 모두 다운되면 서비스도 모두 죽나요?

아니요. 둘 다 다운되어도 이미 실행 중인 제공자와 소비자에는 영향이 없으며, 소비자는 제공자 목록을 로컬에 캐시하고 있습니다. 레지스트리와 모니터링 센터는 모두 선택 사항이며, 서비스 소비자가 서비스 제공자에 직접 연결할 수도 있습니다.

## Dubbo의 로드 밸런싱 전략

### 로드 밸런싱이란 무엇인가요?

먼저 조금 공식적인 설명을 보겠습니다. 다음 글은 위키백과의 로드 밸런싱 정의에서 발췌한 것입니다.

> 로드 밸런싱은 여러 컴퓨팅 리소스(예: 컴퓨터, 컴퓨터 클러스터, 네트워크 링크, 중앙 처리 장치 또는 디스크 드라이브)에 걸친 작업 부하의 분산을 개선합니다. 로드 밸런싱은 리소스 사용을 최적화하고, 처리량을 최대화하며, 응답 시간을 최소화하고, 어느 한 리소스의 과부하를 피하는 것을 목표로 합니다. 단일 컴포넌트 대신 로드 밸런싱을 갖춘 여러 컴포넌트를 사용하면 이중화를 통해 신뢰성과 가용성을 높일 수 있습니다. 로드 밸런싱에는 보통 전용 소프트웨어나 하드웨어가 관여합니다.

**위 설명이 이해하기 쉽지 않을 수 있으니, 쉬운 말로 다시 설명하겠습니다.**

시스템의 어떤 서비스에 대한 접근량이 매우 많아서 이 서비스를 여러 서버에 배포했다고 합시다. 클라이언트가 요청을 보내면 여러 서버가 모두 이 요청을 처리할 수 있습니다. 그렇다면 이 요청을 처리할 서버를 올바르게 선택하는 것이 매우 중요합니다. 만약 서버 한 대로만 해당 서비스의 요청을 처리한다면 그 서비스를 여러 서버에 배포하는 의미가 사라집니다. 로드 밸런싱은 서버 한 대가 같은 요청에 응답하다가 서버 다운, 크래시 등의 문제가 생기기 쉬운 상황을 피하기 위한 것이며, 로드 밸런싱이라는 이름만 봐도 그 의의를 분명히 느낄 수 있습니다.

### Dubbo가 제공하는 로드 밸런싱 전략에는 무엇이 있나요?

클러스터 로드 밸런싱에서 Dubbo는 여러 가지 밸런싱 전략을 제공하며, 기본값은 `random` 무작위 호출입니다. 로드 밸런싱 전략을 직접 확장할 수도 있습니다(Dubbo SPI 메커니즘 참고).

Dubbo에서 모든 로드 밸런싱 구현 클래스는 `AbstractLoadBalance`를 상속하며, 이 클래스는 `LoadBalance` 인터페이스를 구현하고 일부 공통 로직을 캡슐화합니다.

```java
public abstract class AbstractLoadBalance implements LoadBalance {

    static int calculateWarmupWeight(int uptime, int warmup, int weight) {
    }

    @Override
    public <T> Invoker<T> select(List<Invoker<T>> invokers, URL url, Invocation invocation) {
    }

    protected abstract <T> Invoker<T> doSelect(List<Invoker<T>> invokers, URL url, Invocation invocation);


    int getWeight(Invoker<?> invoker, Invocation invocation) {

    }
}
```

`AbstractLoadBalance`의 구현 클래스는 다음과 같습니다.

![](https://oss.javaguide.cn/java-guide-blog/image-20210326105257812.png)

공식 문서는 로드 밸런싱 부분을 매우 자세히 소개하고 있으니 한번 읽어 보시기를 권합니다. 주소: [https://dubbo.apache.org/zh/docs/v2.7/dev/source/loadbalance/#m-zhdocsv27devsourceloadbalance](https://dubbo.apache.org/zh/docs/v2.7/dev/source/loadbalance/#m-zhdocsv27devsourceloadbalance) .

#### RandomLoadBalance

가중치에 따라 무작위로 선택합니다(가중 무작위 알고리즘의 구현). Dubbo가 기본으로 채택하는 로드 밸런싱 전략입니다.

`RandomLoadBalance`의 구체적인 구현 원리는 매우 단순합니다. 같은 서비스를 제공하는 서버 S1, S2가 있고 S1의 가중치는 7, S2의 가중치는 3이라고 합시다.

이 가중치 값을 좌표 구간에 분포시키면 S1->[0, 7), S2->[7, 10)이 됩니다. [0, 10) 사이의 난수를 생성하여 난수가 속하는 구간에 해당하는 서버를 선택해 요청을 처리합니다.

![RandomLoadBalance](https://oss.javaguide.cn/java-guide-blog/%20RandomLoadBalance.png)

`RandomLoadBalance`의 소스 코드는 매우 단순하니 몇 분 정도 시간을 내어 살펴보세요.

> 아래 소스 코드는 Dubbo master 브랜치의 최신 버전 2.7.9에서 가져온 것입니다.

```java
public class RandomLoadBalance extends AbstractLoadBalance {

    public static final String NAME = "random";

    @Override
    protected <T> Invoker<T> doSelect(List<Invoker<T>> invokers, URL url, Invocation invocation) {

        int length = invokers.size();
        boolean sameWeight = true;
        int[] weights = new int[length];
        int totalWeight = 0;
        // 아래 for 루프의 주된 역할은 해당 서비스의 모든 제공자의 가중치 합 totalWeight를 계산하는 것이며,
        // 그 밖에 각 서비스 제공자의 가중치가 같은지도 검사합니다
        for (int i = 0; i < length; i++) {
            int weight = getWeight(invokers.get(i), invocation);
            totalWeight += weight;
            weights[i] = totalWeight;
            if (sameWeight && totalWeight != weight * (i + 1)) {
                sameWeight = false;
            }
        }
        if (totalWeight > 0 && !sameWeight) {
            // [0, totalWeight) 구간 내의 숫자를 무작위로 생성
            int offset = ThreadLocalRandom.current().nextInt(totalWeight);
            // 어느 서비스 제공자의 구간에 속하는지 판단
            for (int i = 0; i < length; i++) {
                if (offset < weights[i]) {
                    return invokers.get(i);
                }
            }

        return invokers.get(ThreadLocalRandom.current().nextInt(length));
    }

}

```

#### LeastActiveLoadBalance

`LeastActiveLoadBalance`를 직역하면 **최소 활성 수 로드 밸런싱**입니다.

이름이 다소 직관적이지 않아서, 공식 문서의 활성 수 정의를 자세히 보지 않으면 이게 무엇을 하는 것인지 전혀 알 수 없습니다.

이렇게 설명하겠습니다! 초기 상태에서 모든 서비스 제공자의 활성 수는 0입니다(각 서비스 제공자의 특정 메서드마다 활성 수가 하나씩 대응하며, 뒤의 소스 코드에서 언급하겠습니다). 요청을 하나 받을 때마다 해당 서비스 제공자의 활성 수가 +1 되고, 그 요청의 처리가 끝나면 활성 수가 -1 됩니다.

따라서 **Dubbo는 활성 수가 적을수록 처리 속도가 빠르고 성능도 좋다고 보고, 활성 수가 적은 서비스 제공자에게 요청을 우선적으로 넘깁니다.**

**활성 수가 같은 서비스 제공자가 여러 개라면 어떻게 할까요?**

간단합니다. 그냥 `RandomLoadBalance`를 한 번 더 거치면 됩니다.

```java
public class LeastActiveLoadBalance extends AbstractLoadBalance {

    public static final String NAME = "leastactive";

    @Override
    protected <T> Invoker<T> doSelect(List<Invoker<T>> invokers, URL url, Invocation invocation) {
        int length = invokers.size();
        int leastActive = -1;
        int leastCount = 0;
        int[] leastIndexes = new int[length];
        int[] weights = new int[length];
        int totalWeight = 0;
        int firstWeight = 0;
        boolean sameWeight = true;
        // 이 for 루프의 주된 역할은 invokers 목록을 순회하며 활성 수가 가장 작은 Invoker를 찾는 것입니다
        // 최소 활성 수가 같은 Invoker가 여러 개이면 이 Invoker들의 invokers 컬렉션 내 인덱스를 기록하고, 가중치를 누적하며, 가중치 값이 같은지 비교합니다
        for (int i = 0; i < length; i++) {
            Invoker<T> invoker = invokers.get(i);
            // invoker에 대응하는 활성(active) 수를 가져옴
            int active = RpcStatus.getStatus(invoker.getUrl(), invocation.getMethodName()).getActive();
            int afterWarmup = getWeight(invoker, invocation);
            weights[i] = afterWarmup;
            if (leastActive == -1 || active < leastActive) {
                leastActive = active;
                leastCount = 1;
                leastIndexes[0] = i;
                totalWeight = afterWarmup;
                firstWeight = afterWarmup;
                sameWeight = true;
            } else if (active == leastActive) {
                leastIndexes[leastCount++] = i;
                totalWeight += afterWarmup;
                if (sameWeight && afterWarmup != firstWeight) {
                    sameWeight = false;
                }
            }
        }
       // 최소 활성 수를 가진 Invoker가 하나뿐이면 이때는 해당 Invoker를 바로 반환하면 됩니다
        if (leastCount == 1) {
            return invokers.get(leastIndexes[0]);
        }
        // 최소 활성 수가 같은 Invoker가 여러 개이지만 그들 사이의 가중치가 다른 경우
        // 여기서의 처리 방식은 RandomLoadBalance와 같습니다
        if (!sameWeight && totalWeight > 0) {
            int offsetWeight = ThreadLocalRandom.current().nextInt(totalWeight);
            for (int i = 0; i < leastCount; i++) {
                int leastIndex = leastIndexes[i];
                offsetWeight -= weights[leastIndex];
                if (offsetWeight < 0) {
                    return invokers.get(leastIndex);
                }
            }
        }
        return invokers.get(leastIndexes[ThreadLocalRandom.current().nextInt(leastCount)]);
    }
}

```

활성 수는 `RpcStatus` 안의 `ConcurrentMap`에 저장되며, URL과 서비스 제공자에서 호출된 메서드의 이름을 통해 해당 활성 수를 얻을 수 있습니다. 즉 서비스 제공자의 각 메서드의 활성 수는 서로 독립적입니다.

```java
public class RpcStatus {

    private static final ConcurrentMap<String, ConcurrentMap<String, RpcStatus>> METHOD_STATISTICS =
            new ConcurrentHashMap<String, ConcurrentMap<String, RpcStatus>>();

   public static RpcStatus getStatus(URL url, String methodName) {
        String uri = url.toIdentityString();
        ConcurrentMap<String, RpcStatus> map = METHOD_STATISTICS.computeIfAbsent(uri, k -> new ConcurrentHashMap<>());
        return map.computeIfAbsent(methodName, k -> new RpcStatus());
    }
    public int getActive() {
        return active.get();
    }

}
```

#### ConsistentHashLoadBalance

`ConsistentHashLoadBalance`는 독자 여러분에게도 낯설지 않을 것입니다. 샤딩(분할)이나 각종 클러스터에서 이 로드 밸런싱 전략을 자주 사용합니다.

`ConsistentHashLoadBalance`는 **일관된 해시(Consistent Hash) 로드 밸런싱 전략**입니다. `ConsistentHashLoadBalance`에는 가중치 개념이 없으며, 어느 서비스 제공자가 요청을 처리할지는 요청의 파라미터에 의해 결정됩니다. 즉 같은 파라미터의 요청은 항상 같은 서비스 제공자로 전달됩니다.

![](https://oss.javaguide.cn/java-guide-blog/consistent-hash-data-incline.jpg)

또한 Dubbo는 데이터 쏠림 문제(노드가 충분히 분산되지 않아 많은 요청이 같은 노드에 떨어지는 것)를 피하기 위해 가상 노드 개념도 도입했습니다. 가상 노드를 통해 노드를 더 분산시켜 각 노드의 요청량을 효과적으로 균형 있게 만들 수 있습니다.

![](https://oss.javaguide.cn/java-guide-blog/consistent-hash-invoker.jpg)

공식 문서에 자세한 소스 코드 분석이 있습니다: [https://dubbo.apache.org/zh/docs/v2.7/dev/source/loadbalance/#23-consistenthashloadbalance](https://dubbo.apache.org/zh/docs/v2.7/dev/source/loadbalance/#23-consistenthashloadbalance) . 구버전 ConsistentHashLoadBalance에 있던 몇 가지 버그를 수정하는 관련 [PR#5440](https://github.com/apache/dubbo/pull/5440)도 있습니다. 관심 있는 분은 시간을 더 들여 연구해 보세요. 여기서는 더 분석하지 않겠습니다. 이 숙제는 여러분께 남깁니다!

#### RoundRobinLoadBalance

가중 라운드 로빈 로드 밸런싱입니다.

라운드 로빈은 요청을 각 서비스 제공자에게 차례로 배분하는 것입니다. 가중 라운드 로빈은 라운드 로빈을 바탕으로 가중치가 더 큰 서비스 제공자에게 더 많은 요청이 가도록 하는 것입니다. 예를 들어 같은 서비스를 제공하는 서버 S1, S2가 있고 S1의 가중치는 7, S2의 가중치는 3이라고 합시다.

요청이 10번 있다면 7번은 S1이 처리하고 3번은 S2가 처리합니다.

하지만 `RandomLoadBalance`라면 10번의 요청 중 9번을 S1이 처리하는 경우가 충분히 생길 수 있습니다(확률적인 문제).

Dubbo의 `RoundRobinLoadBalance` 코드 구현은 여러 번 수정되고 재구성되었으며, Dubbo-2.6.5 버전의 `RoundRobinLoadBalance`는 평활 가중 라운드 로빈(Smooth Weighted Round-Robin) 알고리즘입니다.

## Dubbo 직렬화 프로토콜

### Dubbo는 어떤 직렬화 방식을 지원하나요?

![Dubbo가 지원하는 직렬화 프로토콜](https://oss.javaguide.cn/github/javaguide/csdn/watermark,type_ZmFuZ3poZW5naGVpdGk,shadow_10,text_aHR0cHM6Ly9ibG9nLmNzZG4ubmV0L3FxXzM0MzM3Mjcy,size_16,color_FFFFFF,t_70-20230309234143460.png)

Dubbo는 JDK 기본 직렬화, hessian2, JSON, Kryo, FST, Protostuff, ProtoBuf 등 여러 직렬화 방식을 지원합니다.

Dubbo가 기본으로 사용하는 직렬화 방식은 hessian2입니다.

### 이 직렬화 프로토콜들에 대해 아는 대로 말씀해 주세요.

보통은 JDK 기본 직렬화 방식을 직접 사용하지 않습니다. 주된 이유는 두 가지입니다.

1. **다중 언어 호출을 지원하지 않음**: 다른 언어로 개발된 서비스를 호출하는 경우에는 지원되지 않습니다.
2. **낮은 성능**: 다른 직렬화 프레임워크에 비해 성능이 낮으며, 주된 이유는 직렬화 후의 바이트 배열 크기가 커서 전송 비용이 증가하기 때문입니다.

JSON 직렬화는 성능 문제로 보통 사용을 고려하지 않습니다.

Protostuff, ProtoBuf, hessian2 같은 것들은 모두 다중 언어를 지원하는 직렬화 방식이므로, 다중 언어 요구가 있다면 사용을 고려해 볼 수 있습니다.

Kryo와 FST 두 직렬화 방식은 Dubbo가 나중에 도입한 것으로 성능이 매우 좋습니다. 다만 둘 다 Java 언어 전용입니다. Dubbo 공식 사이트의 한 글에서는 운영 환경의 직렬화 방식으로 Kryo 사용을 권장한다고 언급합니다.

Dubbo 공식 문서에는 이러한 [직렬화 프로토콜의 성능 비교도](https://dubbo.apache.org/zh/docs/v2.7/user/serialization/#m-zhdocsv27userserialization)도 있으니 참고할 수 있습니다.

![직렬화 프로토콜의 성능 비교](https://oss.javaguide.cn/github/javaguide/distributed-system/rpc/dubbo-serialization-protocol-performance-comparison.png)
