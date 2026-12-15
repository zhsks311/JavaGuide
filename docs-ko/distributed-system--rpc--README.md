---
title: "RPC 원격 프로시저 호출 특집: 원리, 호출 흐름, 직렬화, 서비스 디스커버리, Dubbo와 gRPC"
description: RPC 면접과 원격 호출 학습 로드맵으로, RPC 원리, 호출 흐름, 동적 프록시, 직렬화, 네트워크 전송, 서비스 디스커버리, 로드 밸런싱, Dubbo, gRPC와 HTTP 비교를 다룹니다.
category: 분산
tag:
  - RPC
  - Dubbo
  - 분산
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: RPC,RPC 원리,RPC 프레임워크,Dubbo,gRPC,Thrift,원격 프로시저 호출,서비스 디스커버리,동적 프록시,직렬화 프로토콜,로드 밸런싱,HTTP와 RPC의 차이,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/rpc/README.md

RPC(Remote Procedure Call, 원격 프로시저 호출)는 분산 시스템에서 가장 흔한 서비스 호출 방식 중 하나입니다. 원격 서비스를 로컬 메서드 호출처럼 자연스럽게 사용할 수 있게 하면서, 네트워크 통신, 직렬화, 서비스 디스커버리, 로드 밸런싱, 타임아웃 재시도, 장애 허용 및 거버넌스 같은 복잡한 세부 사항을 캡슐화합니다.

## 누가 읽으면 좋은가

- RPC 프레임워크의 동작 원리를 이해하고 싶은 백엔드 개발자.
- RPC, Dubbo, 마이크로서비스 호출 관련 면접 질문을 준비하는 분.
- Feign, Dubbo, gRPC를 써 봤지만 내부 호출 흐름과 서비스 거버넌스에는 익숙하지 않은 독자.
- 내부 서비스 호출에 HTTP를 쓸지 RPC를 쓸지 판단해야 하는 엔지니어.

## 학습 핵심

- RPC는 원격 호출 모델이지 특정 프로토콜 하나를 가리키는 말이 아닙니다.
- 한 번의 RPC 호출은 보통 동적 프록시, 직렬화, 네트워크 전송, 서비스 디스커버리, 로드 밸런싱, 결과 역직렬화 등의 단계를 거칩니다.
- Dubbo, gRPC, Thrift 같은 프레임워크는 각각 중점이 다르므로 RPC를 단순히 "성능이 더 좋다"고만 요약해서는 안 됩니다.
- HTTP와 RPC는 상호 배타적인 관계가 아닙니다. gRPC가 HTTP/2 위에서 RPC 호출을 수행하는 대표적인 예입니다.
- 면접에서는 "왜 RPC가 필요한가, RPC는 어떻게 동작하는가, 프레임워크는 서비스를 어떻게 거버넌스하는가, 어떻게 선택하는가"라는 여러 층위로 답할 수 있어야 합니다.

## 다른 분산 시스템 글과의 관계

RPC는 주로 **서비스 간에 어떻게 호출할 것인가**를 해결합니다. [API 게이트웨이](distributed-system--api-gateway.md)와 자주 함께 등장하지만 위치가 다릅니다. 게이트웨이는 외부 트래픽의 진입점과 통합 거버넌스를 담당하고, RPC는 주로 내부 서비스 간 호출에 쓰입니다.

RPC 프레임워크는 보통 레지스트리 기반 서비스 디스커버리, 로드 밸런싱, 타임아웃 재시도, 클러스터 장애 허용에도 의존합니다. 이 흐름을 완결성 있게 채우고 싶다면 이 특집을 [분산 설정 센터 상세 설명](distributed-system--distributed-configuration-center.md), [ZooKeeper 특집](distributed-system--distributed-process-coordination--zookeeper--README.md)과 함께 보시기 바랍니다.

## 권장 읽기 순서

1. [HTTP 프로토콜이 있는데 왜 RPC가 또 필요한가?](cs-basics--network--http-vs-rpc.md): 먼저 HTTP와 RPC의 관계를 정리합니다.
2. [RPC 원격 프로시저 호출 상세 설명](distributed-system--rpc--rpc-intro.md): 이어서 RPC의 호출 흐름, 핵심 구성 요소, 프레임워크 선택을 체계적으로 이해합니다.
3. [Dubbo 면접 질문 정리](distributed-system--rpc--dubbo.md): 마지막으로 RPC를 Dubbo 같은 성숙한 프레임워크에 대입해 서비스 거버넌스와 실무 사례를 봅니다.

## 핵심 글

- [RPC 원격 프로시저 호출 상세 설명](distributed-system--rpc--rpc-intro.md): 호출 흐름, 동적 프록시, 직렬화 프로토콜, 네트워크 전송, 서비스 디스커버리 등의 관점에서 RPC의 기본 원리를 이해합니다.
- [Dubbo 면접 질문 정리](distributed-system--rpc--dubbo.md): Dubbo 아키텍처 원리, 서비스 노출과 참조, SPI 확장 메커니즘, 로드 밸런싱, 클러스터 장애 허용, 레지스트리, 실무 문제를 하나로 엮었습니다.
- [HTTP 프로토콜이 있는데 왜 RPC가 또 필요한가?](cs-basics--network--http-vs-rpc.md): HTTP와 RPC의 관계를 설명하여, RPC를 "HTTP보다 더 고급인 프로토콜"로 단순하게 이해하는 오해를 피하게 해 줍니다.

## 자주 나오는 질문

- RPC 호출의 전체 흐름은 어떻게 되나요?
- RPC 프레임워크는 왜 보통 동적 프록시를 사용하나요?
- RPC에서 흔히 쓰는 직렬화 프로토콜에는 무엇이 있고, 어떻게 선택하나요?
- Dubbo의 서비스 노출과 서비스 참조 과정은 어떻게 되나요?
- Dubbo의 SPI, 로드 밸런싱, 클러스터 장애 허용 메커니즘은 어떻게 구현되나요?
- HTTP와 RPC는 어떻게 다른가요? 서비스 내부 호출에 왜 RPC를 자주 쓰나요?
- gRPC는 왜 RPC라고 하면서 HTTP/2 기반인가요?
- 내부 서비스 호출에 HTTP와 RPC 중 무엇을 쓸지, 어떤 기준으로 판단해야 하나요?

## 관련 특집

- [분산 시스템 지식 체계](distributed-system--README.md)
- [API 게이트웨이 상세 설명](distributed-system--api-gateway.md)
- [Spring Cloud Gateway 면접 질문 정리](distributed-system--spring-cloud-gateway-questions.md)
- [컴퓨터 네트워크](cs-basics--network--README.md)
