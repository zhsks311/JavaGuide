---
title: "Java IO 전문 주제: BIO, NIO, AIO, IO 모델과 디자인 패턴"
description: Java IO와 NIO 학습 로드맵. BIO, NIO, AIO, 블로킹/논블로킹, 동기/비동기, I/O 멀티플렉싱, Reactor 모델, IO 디자인 패턴을 다룹니다.
category: Java
tag:
  - Java
  - Java IO
  - Java 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: Java IO,Java NIO,BIO,NIO,AIO,IO 모델,I/O 멀티플렉싱,Reactor,Selector,Channel,Buffer,Java IO 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/io/README.md

Java IO는 파일 읽기/쓰기, 네트워크 프로그래밍, Netty, RPC 프레임워크, 고성능 서버를 이해하기 위한 중요한 기반입니다. IO를 학습할 때는 Java API, 운영체제의 IO 모델, 자주 쓰이는 디자인 패턴을 함께 이해하는 것이 좋습니다. 그래야 BIO, NIO, AIO, Selector, Channel, Buffer, Reactor를 하나로 엮을 수 있습니다.

## 이런 분들에게 적합합니다

- Java IO/NIO를 체계적으로 학습하고 싶은 백엔드 개발자.
- BIO, NIO, AIO, IO 멀티플렉싱, Reactor 관련 면접 질문을 준비하는 분.
- Netty, RPC, 메시지 큐, 데이터베이스 드라이버 같은 네트워크 통신 프레임워크를 이어서 학습하려는 독자.
- 블로킹/논블로킹, 동기/비동기, Selector, Channel, Buffer 같은 개념이 자주 헷갈리는 엔지니어.

## 학습 핵심

- Java IO 스트림 체계, 바이트 스트림, 문자 스트림, 버퍼 스트림, 자주 쓰는 파일 작업.
- 데코레이터 패턴, 어댑터 패턴 등 디자인 패턴이 IO에서 어떻게 활용되는지.
- BIO, NIO, AIO의 모델 차이, 적용 시나리오, 장단점.
- 동기/비동기, 블로킹/논블로킹, I/O 멀티플렉싱, Reactor와 Proactor.
- Buffer, Channel, Selector의 협력 관계와 네트워크 프로그래밍에서의 역할.

## 권장 읽기 순서

1. [Java IO 기초 지식 정리](java--io--io-basis.md): 먼저 IO 스트림 체계, 자주 쓰는 클래스, 파일 읽기/쓰기 기초를 익힙니다.
2. [Java IO 디자인 패턴 정리](java--io--io-design-patterns.md): 데코레이터 패턴, 어댑터 패턴 등의 디자인 패턴이 IO API에 어떻게 적용되는지 이해합니다.
3. [Java IO 모델 상세 설명](java--io--io-model.md): BIO, NIO, AIO, 동기/비동기, 블로킹/논블로킹, 멀티플렉싱을 명확히 구분합니다.
4. [Java NIO 핵심 지식 정리](java--io--nio-basis.md): Buffer, Channel, Selector와 NIO 프로그래밍 모델을 깊이 있게 학습합니다.

## 핵심 글

- [Java IO 기초 지식 정리](java--io--io-basis.md): 바이트 스트림, 문자 스트림, 버퍼 스트림, 랜덤 액세스 파일, 자주 쓰는 IO 클래스를 체계적으로 소개합니다.
- [Java IO 디자인 패턴 정리](java--io--io-design-patterns.md): 데코레이터 패턴, 어댑터 패턴 등 디자인 패턴이 IO에서 활용되는 방식을 설명합니다.
- [Java IO 모델 상세 설명](java--io--io-model.md): BIO, NIO, AIO, 동기/비동기, 블로킹/논블로킹, I/O 멀티플렉싱을 구분합니다.
- [Java NIO 핵심 지식 정리](java--io--nio-basis.md): Buffer, Channel, Selector, SelectionKey와 NIO 서버 프로그래밍을 이해합니다.

## 자주 나오는 질문

- 바이트 스트림과 문자 스트림은 무엇이 다른가요? 버퍼 스트림은 언제 사용하나요?
- Java IO에서는 왜 데코레이터 패턴을 많이 사용하나요?
- BIO, NIO, AIO는 무엇이 다른가요?
- 동기와 비동기, 블로킹과 논블로킹은 각각 무슨 뜻인가요?
- I/O 멀티플렉싱은 어떤 문제를 해결하나요?
- `select`, `poll`, `epoll`은 무엇이 다른가요?
- Reactor 모델이란 무엇인가요? Proactor와는 어떻게 다른가요?
- NIO에서 Buffer, Channel, Selector는 각각 어떤 역할을 맡나요?
- Netty는 왜 전통적인 BIO를 직접 사용하지 않고 NIO를 기반으로 만들어졌나요?

## 관련 주제

- [Java 지식 체계](java--README.md)
- [Java 동시성 프로그래밍 주제](java--concurrent--README.md)
- [JVM 주제](java--jvm--README.md)
- [컴퓨터 네트워크](cs-basics--network--README.md)
- [Netty](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/netty.md)
