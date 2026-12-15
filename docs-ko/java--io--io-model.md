---
title: Java IO 모델 상세 해설
description: "Java IO 모델 상세 해설: BIO 블로킹 IO, NIO 논블로킹 IO, AIO 비동기 IO 세 가지 모델과 멀티플렉싱 메커니즘, Reactor/Proactor 패턴, 동기·비동기·블로킹·논블로킹 개념의 차이를 깊이 있게 분석합니다."
category: Java
tag:
  - Java IO
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java IO 모델,BIO,NIO,AIO,블로킹 IO,논블로킹 IO,멀티플렉싱,Reactor 패턴,Proactor 패턴
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/io/io-model.md

IO 모델은 정말 이해하기 어려운 부분입니다. 컴퓨터 저수준 지식이 너무 많이 필요하거든요. 이 글을 쓰는 데 꽤 오랜 시간이 걸렸고, 제가 아는 내용을 최대한 풀어 전달하고 싶었습니다. 독자 여러분께 도움이 되면 좋겠습니다! 이 글을 쓰려고 《UNIX 네트워크 프로그래밍》도 다시 들춰 봤는데, 너무 어렵더군요. 마음이 아픕니다~

_개인 역량이 한정되어 있습니다. 글에 보충/보완/수정할 부분이 있다면 댓글로 알려 주세요. 함께 성장해 나가요!_

## 들어가며

I/O는 많은 분들이 이해하기 어려워하는 지식 포인트입니다. 이 글에서는 제가 이해한 I/O를 설명해 드리겠습니다. 도움이 되기를 바랍니다.

## I/O

### I/O란 무엇인가?

I/O(**I**nput/**O**utput)는 **입력/출력** 을 뜻합니다.

**먼저 컴퓨터 구조의 관점에서 I/O를 풀어 보겠습니다.**

폰 노이만 구조에 따르면 컴퓨터 구조는 연산 장치, 제어 장치, 기억 장치, 입력 장치, 출력 장치의 5대 부분으로 나뉩니다.

![폰 노이만 아키텍처](https://oss.javaguide.cn/github/javaguide/java/io/watermark,type_ZmFuZ3poZW5naGVpdGk,shadow_10,text_aHR0cHM6Ly9pcy1jbG91ZC5ibG9nLmNzZG4ubmV0,size_16,color_FFFFFF,t_70.jpeg)

입력 장치(예: 키보드)와 출력 장치(예: 모니터)는 모두 외부 장치입니다. 네트워크 카드나 하드 디스크처럼 입력 장치이면서 출력 장치이기도 한 것도 있습니다.

입력 장치는 컴퓨터에 데이터를 입력하고, 출력 장치는 컴퓨터가 출력한 데이터를 받습니다.

**컴퓨터 구조의 관점에서 보면, I/O는 컴퓨터 시스템과 외부 장치 사이의 통신 과정을 설명합니다.**

**이번에는 애플리케이션의 관점에서 I/O를 풀어 보겠습니다.**

대학에서 배운 운영체제 지식에 따르면, 운영체제의 안정성과 보안을 보장하기 위해 프로세스의 주소 공간은 **사용자 공간(User space)** 과 **커널 공간(Kernel space)** 으로 나뉩니다.

우리가 평소 실행하는 애플리케이션은 모두 사용자 공간에서 실행되며, 파일 관리, 프로세스 간 통신, 메모리 관리처럼 시스템 수준의 자원과 관련된 작업은 커널 공간에서만 수행할 수 있습니다. 즉, IO 작업을 하려면 반드시 커널 공간의 능력에 의존해야 합니다.

그리고 사용자 공간의 프로그램은 커널 공간에 직접 접근할 수 없습니다.

IO 작업을 수행하려 할 때는 그 작업을 수행할 권한이 없으므로, 시스템 콜을 발행해 운영체제에 처리를 요청할 수밖에 없습니다.

따라서 사용자 프로세스가 IO 작업을 수행하려면 반드시 **시스템 콜** 을 통해 커널 공간에 간접적으로 접근해야 합니다.

평소 개발하면서 가장 많이 접하는 것은 **디스크 IO(파일 읽기/쓰기)** 와 **네트워크 IO(네트워크 요청과 응답)** 입니다.

**애플리케이션의 관점에서 보면, 애플리케이션이 운영체제 커널에 IO 호출(시스템 콜)을 발행하고, 운영체제의 커널이 실제 IO 작업을 수행합니다. 즉, 애플리케이션은 사실 IO 작업을 호출하기만 할 뿐이고, 실제 IO의 실행은 운영체제의 커널이 담당합니다.**

전통적인 읽기 작업을 예로 들면, 애플리케이션이 I/O 호출을 발행한 뒤 보통 두 단계를 거칩니다.

1. 커널이 I/O 장치가 데이터를 준비할 때까지 기다린다.
2. 커널이 데이터를 커널 공간에서 사용자 공간으로 복사한다.

### 대표적인 IO 모델에는 무엇이 있나?

UNIX 시스템에서 IO 모델은 모두 5가지입니다. **동기 블로킹 I/O**, **동기 논블로킹 I/O**, **I/O 멀티플렉싱**, **시그널 기반 I/O**, **비동기 I/O** 입니다.

이것이 흔히 이야기하는 5가지 IO 모델입니다.

## Java의 대표적인 3가지 IO 모델

### BIO (Blocking I/O)

**BIO는 동기 블로킹 IO 모델에 속합니다.**

동기 블로킹 IO 모델에서는 애플리케이션이 read 호출을 발행하면, 커널이 데이터를 사용자 공간으로 복사할 때까지 계속 블로킹됩니다.

![출처: 《Tomcat & Jetty 심층 분해》(중국어 도서)](https://oss.javaguide.cn/p3-juejin/6a9e704af49b4380bb686f0c96d33b81~tplv-k3u1fbpfcp-watermark.png)

클라이언트 연결 수가 많지 않다면 문제가 없습니다. 하지만 십만, 심지어 백만 단위의 연결을 상대할 때는 전통적인 BIO 모델로는 감당할 수 없습니다. 그래서 더 높은 동시성을 처리하려면 더 효율적인 I/O 처리 모델이 필요합니다.

### NIO (New I/O)

Java의 NIO는 Java 1.4에서 도입되었으며 `java.nio` 패키지에 해당하고, `Channel`, `Selector`, `Buffer` 등의 추상화를 제공합니다. NIO의 N은 New를 뜻하며, NIO는 블로킹 채널과 논블로킹 채널을 모두 제공합니다. 그중 선택 가능 채널(`SelectableChannel`)은 논블로킹 모드로 설정할 수 있습니다. NIO는 버퍼 지향, 채널 기반의 I/O 작업 방식을 지원합니다.

Java NIO에서 논블로킹 `SelectableChannel`과 `Selector`를 기반으로 하는 네트워크 프로그래밍 방식은 **I/O 멀티플렉싱 모델** 에 해당합니다. 다만 `java.nio` 패키지 전체를 I/O 멀티플렉싱과 동일시해서는 안 됩니다. 이 패키지에는 파일 I/O, 블로킹 채널 등의 API도 포함되어 있습니다.

제 설명을 따라 차근차근 읽어 보면 답을 얻을 수 있을 것입니다!

먼저 **동기 논블로킹 IO 모델** 을 살펴보겠습니다.

![출처: 《Tomcat & Jetty 심층 분해》(중국어 도서)](https://oss.javaguide.cn/p3-juejin/bb174e22dbe04bb79fe3fc126aed0c61~tplv-k3u1fbpfcp-watermark.png)

동기 논블로킹 IO 모델에서는 애플리케이션이 read 호출을 계속 발행하며, 데이터가 커널 공간에서 사용자 공간으로 복사되는 동안에는 스레드가 여전히 블로킹되고, 커널이 데이터를 사용자 공간으로 복사하고 나서야 풀립니다.

동기 블로킹 IO 모델에 비해 동기 논블로킹 IO 모델은 확실히 크게 개선되었습니다. 폴링 작업을 통해 계속 블로킹되는 것을 피할 수 있기 때문입니다.

> 동기 논블로킹 IO에서는 read 호출을 발행했을 때 데이터가 준비되어 있지 않으면, 애플리케이션이 블로킹된 채 기다리는 대신 다른 작은 연산 작업으로 전환했다가 곧 돌아와 다시 read 호출을 발행할 수 있습니다. 이것이 폴링입니다. 이
> 폴링은 끊임없이 연속으로 발행되는 것이 아니라 중간에 간격이 있으며, 이 간격을 활용할 수 있다는 점이 동기 논블로킹 IO가 동기 블로킹 IO보다 효율적인 이유입니다.

하지만 이 IO 모델에도 문제가 있습니다. **애플리케이션이 데이터가 준비되었는지 확인하려고 I/O 시스템 콜을 계속 폴링하는 과정은 CPU 자원을 매우 많이 소모합니다.**

이때 **I/O 멀티플렉싱 모델** 이 등장합니다.

![](https://oss.javaguide.cn/github/javaguide/java/io/88ff862764024c3b8567367df11df6ab~tplv-k3u1fbpfcp-watermark.png)

IO 멀티플렉싱 모델에서는 스레드가 먼저 select 호출을 발행해 커널에 데이터가 준비되었는지 묻고, 커널이 데이터를 준비하면 사용자 스레드가 다시 read 호출을 발행합니다. read 호출 과정(데이터가 커널 공간 -> 사용자 공간으로 이동)은 여전히 블로킹입니다.

> 현재 IO 멀티플렉싱을 지원하는 시스템 콜로는 select, epoll 등이 있습니다. select 시스템 콜은 현재 거의 모든 운영체제에서 지원됩니다.
>
> - **select 호출**: 커널이 제공하는 시스템 콜로, 여러 시스템 콜의 사용 가능 상태를 한 번에 조회할 수 있습니다. 거의 모든 운영체제가 지원합니다.
> - **epoll 호출**: Linux 2.6 커널에서 제공되며 select 호출의 향상된 버전으로, IO 실행 효율을 최적화했습니다.

**IO 멀티플렉싱 모델은 불필요한 시스템 콜을 줄여 CPU 자원 소모를 줄입니다.**

Java의 NIO에는 매우 중요한 **셀렉터(Selector)** 라는 개념이 있으며, **멀티플렉서** 라고도 부릅니다. 이를 통해 스레드 하나만으로 여러 클라이언트 연결을 관리할 수 있습니다. 클라이언트의 데이터가 도착했을 때에야 해당 클라이언트를 처리합니다.

![Buffer, Channel, Selector 세 가지의 관계](https://oss.javaguide.cn/github/javaguide/java/nio/channel-buffer-selector.png)

### AIO (Asynchronous I/O)

AIO는 보통 Java 7에서 NIO.2와 함께 도입된 비동기 채널 API를 가리킵니다. NIO.2에는 비동기 채널 외에도 새로운 파일 시스템 API가 포함되어 있습니다.

비동기 채널의 작업은 즉시 반환되며, 호출자는 `Future`로 결과를 얻거나 `CompletionHandler`를 전달해 작업이 완료된 뒤 콜백을 실행할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/java/io/3077e72a1af049559e81d18205b56fd7~tplv-k3u1fbpfcp-watermark.png)

현재로서는 AIO의 활용이 아직 그다지 넓지 않습니다. Netty도 예전에 AIO를 시도해 봤지만 다시 포기했습니다. AIO를 적용해도 Linux 시스템에서의 성능이 별로 향상되지 않았기 때문입니다.

마지막으로 Java의 BIO, NIO, AIO를 간단히 정리한 그림을 하나 보겠습니다.

![BIO, NIO, AIO 비교](https://oss.javaguide.cn/github/javaguide/java/nio/bio-aio-nio.png)

## 참고

- 《Tomcat & Jetty 심층 분해》(중국어 도서)
- IO를 한 번 완료하는 방법(중국어 글): <https://llc687.top/126.html>
- 프로그래머는 IO를 이렇게 이해해야 합니다(중국어 글): [https://www.jianshu.com/p/fa7bdc4f3de7](https://www.jianshu.com/p/fa7bdc4f3de7)
- 10분 만에 이해하는 Java NIO 내부 원리(중국어 글): <https://www.cnblogs.com/crazymakercircle/p/10225159.html>
- IO 모델, 얼마나 알고 계신가요 | 이론편(중국어 글): <https://www.cnblogs.com/sheng-jie/p/how-much-you-know-about-io-models.html>
- 《UNIX 네트워크 프로그래밍 1권: 소켓 네트워킹 API》 6.2절 IO 모델(중국어 도서)
