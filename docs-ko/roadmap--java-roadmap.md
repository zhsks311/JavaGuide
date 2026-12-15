---
title: Java 백엔드 학습 로드맵 (2026 최신판)
description: Java 백엔드 학습 로드맵 2026 최신판. Java 기초, 데이터베이스, 프레임워크, 도구, JVM, 동시성, 분산, 고동시성, 고가용성, 마이크로서비스, AI 애플리케이션 개발, 프로젝트 실습까지 다루며 Java 백엔드를 체계적으로 학습하고 취업을 준비하는 데 적합합니다.
category: 학습 로드맵
head:
  - - meta
    - name: keywords
      content: Java 학습 로드맵,Java 백엔드 학습 로드맵,2026 Java 학습 로드맵,Java 백엔드,Java 면접,Spring Boot,MySQL,Redis,JVM,Java 동시성,분산,마이크로서비스,AI 애플리케이션 개발
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/roadmap/java-roadmap.md

이 글은 Java 학습 로드맵의 2026 최신판입니다. 매년 Java 백엔드 취업과 채용의 최신 요구 사항에 맞춰 전체적으로 다듬고 개선하고 있습니다.

이 글은 지금까지 보신 Java 백엔드 학습 로드맵 중 가장 정성을 들이고 가장 포괄적인 로드맵일 것입니다. 분량은 4만 자가 넘습니다. 다만 내용이 많아서 다 못 배울까 봐 걱정하지 않으셔도 됩니다. 학습 난이도에 따라 작은 회사에 취업하기 위해 꼭 배워야 하는 내용과, 단계적으로 Java 백엔드 개발 역량을 높이기에 적합한 학습 경로를 나누어 제시하겠습니다.

초보자라면 이 글이 추천하는 학습 로드맵과 자료를 따라 체계적으로 공부하시면 됩니다. 경력이 있는 개발자라면 이 글을 바탕으로 Java 백엔드 개발을 한 단계 더 깊이 학습하고 개인 경쟁력을 높일 수 있습니다.

내용이 지나치게 산만해지지 않도록 이 글에서는 학습 방법과 성장 조언은 다루지 않습니다. 이 부분은 JavaGuide의 '개발자의 삶' 카테고리에 있는 아래 글들을 참고하세요.

- [개발자가 새로운 기술을 빠르게 배우는 방법](https://javaguide.cn/high-quality-technical-articles/advanced-programmer/programmer-quickly-learn-new-technology.html)
- [개발자의 기술 성장 전략](https://javaguide.cn/high-quality-technical-articles/advanced-programmer/the-growth-strategy-of-the-technological-giant.html)
- [고급 개발자로 성장하고 싶은 분들을 위한 일곱 가지 조언](https://javaguide.cn/high-quality-technical-articles/advanced-programmer/seven-tips-for-becoming-an-advanced-programmer.html)

또한 이 글은 컴퓨터 기초 내용도 다루지 않습니다. 컴퓨터 기초 지식 학습은 제 사이트에 공유된 [컴퓨터 기초 도서 추천](https://javaguide.cn/books/cs-basics.html)을 참고하세요.

한 가지만 더 말씀드리면, 프로그래밍 초보자에게는 처음부터 프로젝트를 만들면서 배우는 방식을 별로 권하지 않습니다. 실습이 중요한 것은 사실이지만, 프로그래밍 기초가 없는 상태에서 바로 실전에 뛰어들면 결국 이도 저도 아닌 상태로 끝나기 쉽습니다. 프로그래밍을 배우는 초기에는 양질의 영상을 최대한 많이 보시길 권합니다. 영상을 한 단계씩 따라가면 시행착오를 많이 줄일 수 있고, 프로그래밍 학습에 대한 자신감도 커집니다.

## Java 백엔드 학습 로드맵 개요

Java 백엔드 학습 로드맵의 전체 모습과 제가 추천하는 학습 순서를 한 장의 그림으로 정리했습니다. 먼저 간단히 살펴보겠습니다.

아래 그림에 나오는 모든 지식 포인트는 이어지는 본문에서 학습 자료 추천과 함께 자세히 소개합니다.

![Java 백엔드 학습 로드맵 개요](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/java-learning-route-2024.png)

**내용이 너무 많아서 부담스러운가요?** 작은 회사의 개발 직무만 목표로 한다면 Java 기초, 데이터베이스, 주요 프레임워크, 주요 도구에 집중하시길 권합니다.

JVM, 분산, 고동시성, 고가용성, 마이크로서비스 같은 지식 포인트는 대기업에 가고 싶거나 취업 시장에서 더 경쟁력을 갖추고 싶다면 시간을 더 들여 학습해야 합니다.

요즘 면접은 경쟁이 치열해서 좋은 직장을 구하려면 더 많이 배우고 더 많이 연습해야 합니다. 지금 배우는 지식 중 상당수는 입사한 뒤에는 쓸 일이 없을 수도 있습니다. 하지만 면접의 선별 과정에서는 이런 내용을 알아야 합니다. 한 자리를 두고 많은 사람이 경쟁하다 보니, 선별 효과를 내기 위해 면접 난이도가 대체로 높아지기 때문입니다. 이것이 바로 "면접에서는 로켓을 만들고, 입사하면 나사를 조인다"라는 말의 의미입니다.

## 이미 도태된 Java 기술

[이미 도태된 Java 기술, 더 이상 배우지 마세요!](https://javaguide.cn/about-the-author/deprecated-java-technologies.html)라는 글에서는 Java 개발 분야에서 이미 도태된 기술들을 다뤘습니다. 절대로 다시 배우지 마세요! 아래 기술들을 배우라고 추천하는 사람이 있다면 따귀를 날려도 좋습니다.

**JSP**

- **이유**: JSP는 이미 시대에 뒤떨어져 현대 Web 개발 요구를 충족하지 못하며, 프런트엔드와 백엔드를 분리하는 방식이 주류가 되었습니다.
- **대체 방안**: 전통적인 풀스택 개발에서는 템플릿 엔진(Thymeleaf, Freemarker 등)이 더 널리 쓰입니다. 프런트엔드와 백엔드를 분리한 아키텍처에서는 React, Vue, Angular 같은 현대 프런트엔드 프레임워크가 JSP의 역할을 대신하고 있습니다.
- **참고**: 일부 국영 기업과 중앙 국영 기업의 오래된 프로젝트에서는 아직 JSP를 쓸 수 있지만, 그런 경우는 점점 드물어지고 있습니다.

**Struts (특히 1.x)**

- **이유**: 설정이 번거롭고 개발 효율이 낮으며, 심각한 보안 취약점(세계적으로 유명한 Apache Struts 2 취약점 등)이 있습니다. 게다가 커뮤니티 유지보수가 부족해 생태계가 점차 위축되었습니다.
- **대체 방안**: Spring MVC와 Spring WebFlux가 더 간결한 개발 경험, 더 강력한 기능, 탄탄한 커뮤니티 지원을 제공하며 Struts를 완전히 대체했습니다.

**EJB (Enterprise JavaBeans)**

- **이유**: EJB는 지나치게 복잡하고 개발 비용이 높으며 학습 곡선이 가파릅니다. 실제 프로젝트에서는 점차 더 가벼운 프레임워크로 대체되었습니다.
- **대체 방안**: Spring/Spring Boot가 더 간결하면서도 강력한 엔터프라이즈 개발 솔루션을 제공하며, 사실상 Java 엔터프라이즈 개발의 표준이 되었습니다. 이 밖에 중국산 Solon과 클라우드 네이티브 친화적인 Quarkus 같은 프레임워크도 훌륭합니다.

**Java Applets**

- **이유**: 현대 브라우저(Chrome, Firefox, Edge 등)는 이미 오래전에 Java Applets 지원을 완전히 제거했고, Applets에는 심각한 보안 문제도 있습니다.
- **대체 방안**: HTML5, WebAssembly, 현대 JavaScript 프레임워크(React, Vue 등)로 플러그인 없이도 더 안전하고 효율적인 상호작용 경험을 구현할 수 있습니다.

**SOAP / JAX-WS**

- **이유**: SOAP와 JAX-WS는 지나치게 복잡하고 데이터 형식(XML)이 장황해서 개발 효율과 성능에 좋지 않습니다.
- **대체 방안**: RESTful API와 RPC가 더 가볍고 효율적이어서 현대 마이크로서비스 아키텍처의 첫 번째 선택지입니다.

**RMI (Remote Method Invocation)**

- **이유**: RMI는 초기 Java 원격 호출 기술이지만 호환성이 떨어지고 설정이 번거로우며 성능도 좋지 않습니다.
- **대체 방안**: RESTful API와 RPC가 더 단순하고 효율적인 원격 호출 솔루션을 제공하며 RMI를 완전히 대체했습니다.

**Swing / JavaFX**

- **이유**: 개발 분야에서 데스크톱 애플리케이션의 비중이 크게 줄었고, Web과 모바일이 주류가 되었습니다. Swing과 JavaFX의 생태계는 현대 크로스 플랫폼 프레임워크만큼 풍부하지 않습니다.
- **대체 방안**: 크로스 플랫폼 데스크톱 개발 프레임워크(Flutter Desktop, Electron 등)가 더 현대적인 경험을 제공합니다.
- **참고**: 일부 국영 기업과 중앙 국영 기업의 오래된 프로젝트에서는 아직 Swing / JavaFX를 쓸 수 있지만, 그런 경우는 점점 드물어지고 있습니다.

**Ant**

- **이유**: Ant는 XML 설정 기반의 빌드 도구로, 사용성이 떨어지고 설정이 번거롭습니다.
- **대체 방안**: Maven과 Gradle이 더 효율적인 프로젝트 의존성 관리와 빌드 기능을 제공하며 현대 빌드 도구의 첫 번째 선택지가 되었습니다.

## Java 코어

### Java 기초

이전에 프로그래밍을 배운 적이 없다면 영상 강의를 보시길 권합니다. 상하이 Atguigu의 [《Java 기초 강의 시리즈》](https://www.bilibili.com/video/BV1PY411e7J6/)와 한순핑 선생님의 [《제로 베이스 30일 만에 Java 배우기》](https://www.bilibili.com/video/BV1fh411y7R8)가 아주 좋습니다.

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210409143842888.png)

👉 Atguigu의 최신 Java 백엔드 학습 시리즈 전체 영상 강의와 자료를 정리해 두었습니다. 영상으로 공부하는 것을 좋아하신다면 이 링크에서 내려받으세요: [【최신 정리】Atguigu Java 백엔드 전체 강의 & 실전 프로젝트](https://mp.weixin.qq.com/s/jkZthmOSDgTF1PrCeNus_A) (추천).

![](https://oss.javaguide.cn/github/javaguide/books/88714e9becd0485aae247772b6ed9949.png)

영상을 보면서 좋은 책을 함께 보는 것도 매우 도움이 됩니다.

훌륭한 Java 기초 서적은 아주 많지만 여기서는 3권만 추천합니다.

**1. 《Head First Java》**

![《Head First Java》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424103035793.png)

《Head First Java》는 내용이 가볍고 재미있어서, 프로그래밍을 처음 배울 때 가장 좋아했던 책 중 하나입니다. 제 Java 입문서이기도 합니다. Java를 배우던 초기에 이 책의 도움을 크게 받아 Java 언어의 문턱을 넘을 수 있었고, 제가 Java를 계속 이어 올 수 있었던 데에도 이 책의 공이 큽니다. 제 주변의 많은 친구도 Java를 처음 배울 때 이 책으로 공부했습니다.

많은 분이 이렇게 묻습니다. **이 책은 프로그래밍 초보자가 읽기에 적합한가요?**

개인적으로는 프로그래밍 초보자가 읽기에 꽤 적합하다고 생각합니다. 어쨌든 "Head First" 시리즈이니까요.

**2. 《Java 핵심 기술 Volume 1 + Volume 2》**

![《Java 핵심 기술 Volume 1》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424101217849.png)

《Java 핵심 기술 Volume 1 + Volume 2》는 두 권 모두 분량이 많아서 전부 읽으려면 시간이 꽤 걸리므로, 업무용 참고서로 두기에 더 적합합니다. 저는 대학 때 두 권을 사서 기숙사에 두고 시간이 날 때마다 펼쳐 보았습니다. 개인적으로는 Java 기초를 어느 정도 익힌 뒤에 읽기를 권합니다. 내용이 꽤 깊이 있고 포괄적입니다.

**3. 《Java 프로그래밍의 논리》(중국어 도서)**

《Java 프로그래밍의 논리》(중국어 도서)는 눈에 띄지 않지만 아주 좋은 책입니다. 입문서보다 내용이 더 깊이 있습니다. 초보자에게 적합하고, Java 기초 지식을 복습하는 용도로도 좋습니다. 이 책을 읽는 방법에 대한 제안은 다음 글에 있습니다: [면접 단골 지식 꿀팁: Java 기초](https://mp.weixin.qq.com/s/UceEYGWM9qq9WvntV7y-Aw) (중국어 글).

![《Java 프로그래밍의 논리》](https://oss.javaguide.cn/github/javaguide/books/image-20230721153650488.png)

Java 기초를 다 배운 뒤에는 배운 내용으로 간단한 Java 프로그램을 직접 구현해 보거나 Java로 몇 가지 프로그래밍 문제를 풀어 보면서 배운 것을 실천에 옮겨 보세요.

Java 기초를 배운 뒤에 게임을 만들면서 다지는 방식은 별로 권하지 않습니다. 학원들은 왜 이런 방식을 좋아할까요? 솔직히 말해 수강생의 G 포인트를 자극하기 위해서입니다. 초보자가 Java 기초를 배운 직후에 게임을 만드는 것은 대체로 현실적이지 않습니다. 간단한 알고리즘 문제 같은 쉬운 프로그램 문제를 푸는 편이 훨씬 낫습니다.

정리를 꼭 하세요! 기초를 탄탄히 다지세요! 중요한 내용은 모두 기록해 두세요. API 문서는 언제든 찾아볼 수 있도록 눈에 띄는 곳에 두세요. 더 훌륭한 코드를 쓸 수 있도록 《Effective Java》와 《리팩터링》도 틈틈이 읽어 보세요.

이 부분을 다 배우고 나면 아래 지식 포인트를 확실히 익혔는지 꼭 확인하세요.

- 기본 문법, 기본 데이터 타입
- 객체, 클래스, 인터페이스
- 상속, 제네릭
- 메서드
- 예외, assertion
- 컬렉션
- ……

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다(면접 단골 질문 준비도 겸할 수 있습니다).

- **Java 기초**:

  - [Java 기초 면접 단골 질문 정리 (상)](https://javaguide.cn/java/basis/java-basic-questions-01.html) (Java 언어의 기본 개념, 문법, 데이터 타입, 변수, 메서드 등)

  - [Java 기초 면접 단골 질문 정리 (중)](https://javaguide.cn/java/basis/java-basic-questions-02.html) (객체 지향 기초, 문자열, 객체 비교와 복사 등)

  - [Java 기초 면접 단골 질문 정리 (하)](https://javaguide.cn/java/basis/java-basic-questions-03.html) (예외, 제네릭, 리플렉션, SPI, 직렬화, 애너테이션 등)

- **Java 컬렉션**:

  - [Java 컬렉션 면접 단골 질문 정리 (상)](https://javaguide.cn/java/collection/java-collection-questions-01.html) (Java 컬렉션 기초, `ArrayList`, `LinkedList`, `HashSet`, `ArrayDeque`, `PriorityQueue`, `BlockingQueue` 등)
  - [Java 컬렉션 면접 단골 질문 정리 (하)](https://javaguide.cn/java/collection/java-collection-questions-02.html) (`HashMap`, `ConcurrentHashMap` 등)

### Java 동시성 (심화)

동시성, 즉 멀티스레딩 부분은 이해하고 실습하기가 다소 어렵습니다. Java 기초를 막 끝냈다면 동시성을 학습할 때 먼저 스레드와 프로세스의 비교 같은 기초 지식만 간단히 훑어보시길 권합니다. 나중에 Java를 더 깊이 이해하게 된 뒤에 돌아와서 이 부분을 꼼꼼히 보시면 됩니다.

Java 동시성 서적은 잘 쓴 책이 꽤 많습니다. 예를 들면 《실전 Java 고동시성 프로그램 설계》(중국어 도서), 《Java 동시성 프로그래밍의 아름다움》(중국어 도서), 《Java 동시성 구현 원리: JDK 소스 코드 분석》(중국어 도서) 등이 있습니다.

![《실전 Java 고동시성 프로그램 설계》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424112554830.png)

![《Java 동시성 프로그래밍의 아름다움》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424112413660.png)

![《Java 동시성 구현 원리: JDK 소스 코드 분석》 - Douban](https://oss.javaguide.cn/github/javaguide/books/0b1b046af81f4c94a03e292e66dd6f7d.png)

체계적으로 학습하고 싶다면 이 중에서 한 권을 골라 꼼꼼히 읽어 보세요. 물론 여러 권을 함께 보면서, 이해되지 않는 지식 포인트는 다른 책의 설명이나 관련 블로그 글을 찾아보는 방법도 좋습니다.

영상은 이번에도 Atguigu의 저우양 선생님 강의를 추천합니다: [Java 동시성 프로그래밍 영상 강의](https://www.bilibili.com/video/BV1ar4y1x727/).

👉 Atguigu의 최신 Java 백엔드 학습 시리즈 전체 영상 강의와 자료를 정리해 두었습니다. 영상으로 공부하는 것을 좋아하신다면 이 링크에서 내려받으세요: [【최신 정리】Atguigu Java 백엔드 전체 강의 & 실전 프로젝트](https://mp.weixin.qq.com/s/jkZthmOSDgTF1PrCeNus_A) (추천).

![](https://oss.javaguide.cn/github/javaguide/books/88714e9becd0485aae247772b6ed9949.png)

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [Java 동시성 면접 단골 질문 정리 (상)](https://javaguide.cn/java/concurrent/java-concurrent-questions-01.html) (멀티스레딩 기초 지식. 예: 스레드와 프로세스의 개념, 데드락)
- [Java 동시성 면접 단골 질문 정리 (중)](https://javaguide.cn/java/concurrent/java-concurrent-questions-02.html) (다양한 락. 예: 낙관적 락과 비관적 락, `synchronized` 키워드, `ReentrantLock`)
- [Java 동시성 면접 단골 질문 정리 (하)](https://javaguide.cn/java/concurrent/java-concurrent-questions-03.html) (`ThreadLocal`, 스레드 풀, `Future`, AQS, 가상 스레드 등)

### JVM (심화)

JVM은 동시성보다 한 단계 더 높은 수준의 내용이므로 학습 순서를 적절히 뒤로 미뤄도 됩니다. 예를 들어 프레임워크 지식을 다 배운 뒤에 JVM으로 돌아와도 좋습니다. 또한 JVM 관련 지식 포인트는 보통 대기업(예: 메이퇀, 알리바바)과 괜찮은 중견 기업(예: 씨트립, 순펑, 자오인 네트워크)의 면접에서나 묻기 때문에, 국영 기업이나 그보다 수준이 낮은 중견 기업, 작은 회사의 면접을 준비한다면 굳이 준비할 필요는 없습니다.

그래도 개인적으로는 여유가 있다면 시간을 내어 배워 두길 권합니다. 쓸모가 있습니다. JVM을 이해해야 Java 언어를 진정으로 "소화"할 수 있다는 말도 있습니다.

실무에서 중소 규모 회사는 보통 JVM 튜닝을 하지 않습니다. 하지만 OOM 같은 문제를 만났을 때 원인을 찾고 해결하는 방법을 알고 있다면 훨씬 좋지 않을까요?

JVM을 학습할 때는 반드시 실습과 이론을 결합해야 합니다.

서적으로는 《JVM 깊이 이해하기》(중국어 도서)를 가장 먼저 추천합니다.

![《JVM 깊이 이해하기》 - Douban](https://oss.javaguide.cn/github/javaguide/books/20210710104655705.png)

이 책은 한마디로 표현할 수 있습니다. **중국 서적 중의 전투기, 정말로 훌륭한 책입니다!** (이런 양질의 책이 중국에서 더 많이 나오길 진심으로 바랍니다! 화이팅! 💪)

이 책은 3판이 나온 지 꽤 되었고, ZGC 등 차세대 GC의 원리 분석처럼 좋은 내용이 많이 추가되었습니다.

면접을 준비하든 Java 분야를 더 깊이 공부하고 싶든 이 책은 빼놓을 수 없습니다. 읽기만 하지 말고 여러 번 반복해서 읽으세요. 알맹이만 가득합니다. 책에는 직접 실습해 봐야 하는 내용도 있으니 함께 따라 해 보시길 권합니다.

비슷한 책으로 《실전 Java 가상 머신》(중국어 도서), 《가상 머신 설계와 구현: JVM을 예로》(중국어 도서)가 있으며, 두 권 모두 아주 훌륭합니다!

![《실전 Java 가상 머신》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113158144.png)

![《가상 머신 설계와 구현: JVM을 예로》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113210153.png)

실습에 관심이 있어서 간단한 JVM을 직접 만들어 보고 싶다면 《직접 만드는 Java 가상 머신》(중국어 도서)을 살펴보세요.

![《직접 만드는 Java 가상 머신》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113445246.png)

책의 코드는 Go 언어로 구현되어 있습니다. 원리를 이해한 뒤에는 Java 언어로 따라서 구현해 보면서 연습해도 좋습니다! 아직 혼자 Java로 따라 구현할 실력이 안 된다면 인터넷에서 Java 버전 구현을 많이 찾을 수 있습니다. 예를 들어 [《zachaxy의 직접 만드는 JVM 시리즈》](https://zachaxy.github.io/tags/JVM/)(중국어 글)가 있습니다.

또한 R 대(RednaxelaFX)가 Douban에 올린 [《겉에서 속까지 JVM 구현 배우기》](https://www.douban.com/doulist/2545443/)(중국어 글)에서도 훌륭한 JVM 관련 서적을 많이 추천했으니 한번 살펴보시길 권합니다.

영상은 Atguigu의 쑹훙캉 선생님이 강의한 [《JVM 전체 강의》](https://www.bilibili.com/video/BV1PJ411n7xZ)가 내용이 매우 알찹니다. 총 400강에 가깝습니다(압축 핵심 버전: [《Atguigu JVM 정밀 강의와 GC 튜닝 강의》](https://www.bilibili.com/video/BV1Dz4y1A7FB/)).

강의 내용은 3부분으로 나뉩니다.

1. 《메모리와 가비지 컬렉션 편》
2. 《바이트코드와 클래스 로딩 편》
3. 《성능 모니터링과 튜닝 편》

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210409181534319.png)

👉 Atguigu의 최신 Java 백엔드 학습 시리즈 전체 영상 강의와 자료를 정리해 두었습니다. 영상으로 공부하는 것을 좋아하신다면 이 링크에서 내려받으세요: [【최신 정리】Atguigu Java 백엔드 전체 강의 & 실전 프로젝트](https://mp.weixin.qq.com/s/jkZthmOSDgTF1PrCeNus_A) (추천).

![](https://oss.javaguide.cn/github/javaguide/books/88714e9becd0485aae247772b6ed9949.png)

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [Java 메모리 영역 상세 설명 (핵심)](https://javaguide.cn/java/jvm/memory-area.html)
- [JVM 가비지 컬렉션 상세 설명 (핵심)](https://javaguide.cn/java/jvm/jvm-garbage-collection.html)
- [클래스 파일 구조 상세 설명](https://javaguide.cn/java/jvm/class-file-structure.html)
- [클래스 로딩 과정 상세 설명](https://javaguide.cn/java/jvm/class-loading-process.html)
- [클래스 로더 상세 설명 (핵심)](https://javaguide.cn/java/jvm/classloader.html)

## 데이터베이스

### 기초 (선택)

데이터베이스 기초 지식은 사실 선택적으로 학습해도 됩니다. 컴퓨터 전공자라면 대학 때 배웠을 것입니다. 다만 대부분은 배우고도 안 배운 것과 다름없는 경우가 많으니, 배운 적이 없어도 걱정하지 마세요!

그래도 데이터베이스 기초 지식을 배우고 싶은 분들을 위해 학습 자료를 몇 가지 제공합니다.

서적으로는 《데이터베이스 시스템 개념》(Database System Concepts)을 강력히 추천합니다. 이 책은 데이터베이스 시스템의 전체 개념을 아우르고 지식 체계가 명확해서, 데이터베이스 시스템을 배우기에 매우 고전적인 교재입니다! 참고서가 아닙니다!

![](https://oss.javaguide.cn/github/javaguide/booksimage-20220409150441742.png)

책이 지루해서 혼자 끝까지 읽기 어렵다면 먼저 좋은 영상을 보시길 권합니다. 예를 들어 베이징사범대학교의 [《데이터베이스 시스템 원리》](https://www.icourse163.org/course/BNU-1002842007)가 아주 좋습니다.

이 강의의 선생님은 아주 상세하게 설명하고, 각 절의 과제도 배운 내용과 잘 맞게 설계되어 있으며, 뒷부분에는 관련 실험도 많이 있습니다.

![](https://oss.javaguide.cn/github/javaguide/books/up-e113c726a41874ef5fb19f7ac14e38e16ce.png)

직접 손으로 해 보는 것을 좋아하고 이론 지식에는 거부감이 있다면 [《간단한 데이터베이스를 개발하는 방법》](https://cstack.github.io/db_tutorial/)을 살펴보시길 권합니다. 이 프로젝트는 간단한 데이터베이스를 직접 작성하는 과정을 차근차근 안내합니다.

![](https://oss.javaguide.cn/github/javaguide/books/up-11de8cb239aa7201cc8d78fa28928b9ec7d.png)

책으로 배운 지식은 결국 얕고, 진정으로 알려면 직접 실천해야 합니다! CS 전공자라면 반드시 많이 실습하시길 강력히 권합니다!!!

### MySQL

Java 개발자에게는 PostgreSQL도 꽤 인기가 있지만 MySQL이 주류이며, 중국의 대부분 기업은 여전히 MySQL을 사용합니다.

MySQL 입문은 영상을 찾아보면 됩니다. 예를 들어 Heima의 [《MySQL 데이터베이스 입문에서 고급까지》](https://www.bilibili.com/video/BV1Kr4y1i7ru/)가 있습니다. 영상을 보면서 [《MySQL 필수 지식》](https://book.douban.com/subject/3354490/)(중국어 도서) 같은 MySQL 입문서를 함께 보면 좋습니다.

초기에는 너무 깊이 배울 필요 없이 아래 지식 포인트만 파악하면 됩니다.

1. MySQL 주요 명령어:

   - 보안: 로그인, 사용자 추가/삭제, 데이터 백업과 복원
   - 데이터베이스 조작: 데이터베이스/테이블 생성 및 삭제, 사용자 권한 부여
   - ……

2. MySQL에서 자주 쓰는 데이터 타입, 문자 집합 인코딩
3. MySQL 단순 조회, 조건 조회, 퍼지 조회, 다중 테이블 조회, 그리고 조회 결과를 정렬, 필터링, 그룹화하는 방법……
4. MySQL에서 인덱스, 뷰, 저장 프로시저, 커서, 트리거를 사용하는 방법
5. ……

더 나아가고 싶다면 훌륭한 서적으로 내부 원리와 성능 최적화를 학습할 수 있습니다. 예를 들어 [《고성능 MySQL》](https://book.douban.com/subject/23008813/)과 [《MySQL 기술 내막》](https://book.douban.com/subject/24708143/)(중국어 도서)이 있습니다.

![](https://oss.javaguide.cn/github/javaguide/books/up-3d31e762933f9e50cc7170b2ebd8433917b.png)

또한 [《MySQL은 어떻게 동작하는가》](https://book.douban.com/subject/35231266/)(중국어 도서)를 강력히 추천합니다. 면접 준비용으로 아주 적합한 내용입니다. 세부 사항까지 자세히 다루면서도 지루하지 않고 내용이 아주 알찹니다!

![](https://oss.javaguide.cn/github/javaguide/csdn/20210703120643370.png)

MySQL을 더 깊이 이해하고 싶거나 면접을 준비한다면 아래 지식 포인트에 특히 주의하세요.

1. 인덱스: 인덱스의 장단점, B 트리와 B+ 트리, 클러스터형 인덱스와 비클러스터형 인덱스, 커버링 인덱스
2. 트랜잭션: 트랜잭션, 데이터베이스 트랜잭션, ACID, 동시 트랜잭션, 트랜잭션 격리 수준
3. 스토리지 엔진 (MyISAM과 InnoDB)
4. 락 메커니즘과 InnoDB 락 알고리즘

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [MySQL 면접 단골 질문 정리](https://javaguide.cn/database/mysql/mysql-questions-01.html) (MySQL 기초, 스토리지 엔진, 트랜잭션, 인덱스, 락, 성능 최적화 등)
- [MySQL 인덱스 상세 설명](https://javaguide.cn/database/mysql/mysql-index.html)
- [MySQL 3대 로그(binlog, redo log, undo log) 상세 설명](https://javaguide.cn/database/mysql/mysql-logs.html)
- [MySQL 트랜잭션 격리 수준 상세 설명](https://javaguide.cn/database/mysql/transaction-isolation-level.html)
- [InnoDB 스토리지 엔진의 MVCC 구현](https://javaguide.cn/database/mysql/innodb-implementation-of-mvcc.html)
- [SQL 문이 MySQL에서 실행되는 과정](https://javaguide.cn/database/mysql/how-sql-executed-in-mysql.html)

### PostgreSQL (선택)

MySQL과 마찬가지로 PostgreSQL도 오픈 소스 무료이면서 강력한 관계형 데이터베이스입니다. PostgreSQL의 슬로건은 "**세계에서 가장 진보한 오픈 소스 관계형 데이터베이스**"입니다.

![](https://oss.javaguide.cn/github/javaguide/books/image-20220702144954370.png)

객관적으로 PostgreSQL이 MySQL보다 뛰어난 것은 사실입니다. 다만 현재 중국에서는 MySQL이 여전히 주류여서 PostgreSQL은 선택적으로 학습하면 됩니다.

PostgreSQL 중국어 문서도 살펴보시길 권합니다: [PostgreSQL 14 중국어 문서](http://www.postgres.cn/docs/14/index.html). 또한 PostgreSQL 서적은 여기의 추천을 참고하세요: [데이터베이스 서적 추천: PostgreSQL](https://javaguide.cn/books/database.html#postgresql).

### Redis

백엔드 프로젝트에서 분산 캐시를 쓴다면 대체로 Redis를 사용합니다. 다만 Redis는 캐시뿐 아니라 분산 락, 지연 큐, 메시지 큐 등으로도 활용할 수 있습니다.

무료 영상 강의로는 GeekHour의 [Redis 1시간 강의](https://www.imooc.com/learn/839)(강력 추천. 쉽게 이해할 수 있고 Redis에 관련된 지식 포인트 대부분을 간단히 소개합니다)와 Atguigu의 [《Redis 7 시리즈 최신 영상》](https://www.bilibili.com/video/BV13R4y1v7sP/)(양 선생님 제작. 내용이 더 포괄적이고 Redis 버전이 더 최신이며 강력 추천)을 추천합니다.

서적으로는 [《Redis 설계와 구현》](https://book.douban.com/subject/25900156/)(중국어 도서)과 《Redis 핵심 원리와 실습》(중국어 도서) 두 권을 강력히 추천합니다. [《Redis 핵심 원리와 실습》](https://book.douban.com/subject/26612779/)(중국어 도서)은 출판 시기가 비교적 최근이고, 소스 코드와 함께 각종 자료 구조와 고급 기능 같은 Redis의 중요한 지식 포인트를 분석합니다.

![《Redis 설계와 구현》과 《Redis 설계와 구현》](https://oss.javaguide.cn/github/javaguide/books/redis-books.png)

유료 칼럼으로는 Geek Time의 [《Redis 핵심 기술과 실전》](https://time.geekbang.org/column/intro/100056701?utm_campaign=geektime_search&utm_content=geektime_search&utm_medium=geektime_search&utm_source=geektime_search&utm_term=geektime_search)(중국어 칼럼)을 추천합니다. 최신 버전 Redis의 내용은 많이 다루지 않지만, 내용이 포괄적이고 명확해서 이해하기 쉽다는 강점이 있습니다. 저도 이 칼럼으로 실제로 많은 것을 배웠고, 특히 댓글란에 고수들의 훌륭한 댓글이 많았습니다.

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [캐시 기초 면접 단골 질문 정리](https://javaguide.cn/database/redis/cache-basics.html)
- [Redis 면접 단골 질문 정리 (상)](https://javaguide.cn/database/redis/redis-questions-01.html)
- [Redis 면접 단골 질문 정리 (하)](https://javaguide.cn/database/redis/redis-questions-01.html)
- [Redis 5가지 기본 데이터 타입 상세 설명](https://javaguide.cn/database/redis/redis-data-structures-01.html)
- [Redis 3가지 특수 데이터 타입 상세 설명](https://javaguide.cn/database/redis/redis-data-structures-02.html)
- [Redis 영속화 메커니즘 상세 설명](https://javaguide.cn/database/redis/redis-persistence.html)
- [Redis 메모리 단편화 상세 설명](https://javaguide.cn/database/redis/redis-memory-fragmentation.html)

### MongoDB (선택)

MongoDB는 Java 백엔드 개발자에게는 선택적으로 학습하면 되는 기술입니다. 많이 쓰이지 않고, 프로젝트에서 MongoDB를 사용하지 않는 한 면접에서도 보통 묻지 않습니다.

여기서는 영상이나 서적은 추천하지 않고, 제가 쓴 글 두 편을 추천합니다.

- [MongoDB 면접 단골 질문 정리 (상)](https://javaguide.cn/database/mongodb/mongodb-questions-01.html)
- [MongoDB 면접 단골 질문 정리 (하)](https://javaguide.cn/database/mongodb/mongodb-questions-02.html)

## 주요 개발 도구

매우 중요합니다! 매우 중요합니다! 특히 Git과 Docker가 그렇습니다.

아래 도구들 외에도 GitHub 사용법은 꼭 익혀 두시길 강력히 권합니다. GitHub를 사용하는 몇 가지 요령은 [GitHub 팁](https://javaguide.cn/tools/git/github-tips.html) 글을 참고하세요.

### IDEA

"일을 잘하려면 먼저 도구를 날카롭게 갈아야 한다!"라는 말이 있습니다. 좋은 개발 도구를 고르면 효율적으로 코딩하는 데 큰 도움이 됩니다!

자주 쓰는 Java 개발 도구는 Eclipse와 IDEA입니다. 개인적으로는 IDEA가 Java 개발자에게 가장 적합한 IDE라고 생각합니다(반박은 사양합니다. 여러분이 좋아하는 것이 곧 최고입니다).

IDEA 자체의 뛰어난 코딩 지원(예: 지능형 컨텍스트 추천) 외에도, IDEA에는 효율적인 개발을 도와주는 풍부한 플러그인이 있습니다.

최근 몇 년간 Cursor 같은 AI 코딩 IDE가 부상하면서 IDEA에도 어느 정도 충격이 있었습니다. 하지만 전체적으로 보면 IDEA는 여전히 대체하기 어렵습니다. 개발 경험이든 코드 리팩터링 능력이든 IDEA에는 비할 데 없는 강점이 있습니다. 물론 AI 보조 코딩 분야에서는 IDEA의 성능이 다소 뒤처지는 것이 사실입니다. 과거에는 코드 지능형 추천이 IDEA의 장기였다는 점을 생각하면 아쉬운 부분입니다.

[IntelliJ IDEA 공식 중국어 문서가 올해 정식으로 공개되었습니다](https://mp.weixin.qq.com/s/GT-zQHLOBB25ZRf1nyyt2Q). 이 문서를 1차 자료로 삼기를 강력히 추천합니다.

**IDEA 공식 중국어 문서 바로가기**: **<https://www.jetbrains.com/zh-cn/help/idea/getting-started.html>**

또한 [「IDEA 효율적 사용 가이드」](https://idea.javaguide.cn/)는 제가 만든 사이트로, 아래 내용이 담겨 있습니다.

- IDEA 사용 팁
- IDEA 필수 플러그인
- IDEA 플러그인 개발 입문
- IDEA로 리팩터링하는 팁
- IDEA로 소스 코드를 읽는 팁

![「IDEA 효율적 사용 가이드 사이트 홈페이지](https://oss.javaguide.cn/github/awesome-idea-tutorial/awesome-idea-tutorial-website-homepage%20%20%20%20%20%20.png)

### Maven

Maven은 사용법이 꽤 간단해서 하루이틀이면 기본 사용법을 익힐 수 있습니다. 다만 제대로 잘 쓰기는 꽤 어렵고, 초기에는 기본 사용법만 알면 충분합니다.

한 가지 덧붙이면, 주요 프레임워크를 배우기 전에 Maven 사용법을 미리 익혀 두세요. 절대로 Jar 파일을 여기저기서 찾아 다운로드하지 마세요(진행 중인 프로젝트에서 패키지 관리 도구를 쓰지 않는다면 최대한 빨리 더 최신 강의로 바꿔서 보세요).

Maven은 영상이나 서적을 따로 추천하지 않고, 아래 글을 바로 읽으면 됩니다.

- [Maven 핵심 개념 정리](https://javaguide.cn/tools/maven/maven-core-concepts.html)
- [Maven 모범 사례](https://javaguide.cn/tools/maven/maven-best-practices.html)
- [45장의 그림, 1만 5천 자! 글 한 편으로 안갯속에서 벗어나 Maven을 마스터하세요!](https://juejin.cn/post/7238823745828405308) (중국어 글)

다 배운 뒤에는 아래 질문들을 확실히 이해해야 합니다(초보자는 앞의 두 가지만 이해해도 됩니다).

1. Maven 프로젝트는 어떻게 만들고 의존성은 어떻게 추가하는가?
2. Maven 의존성 충돌은 어떻게 해결하는가?
3. Maven 멀티 모듈 프로젝트의 빌드, 실행, 패키징은 어떻게 하는가?
4. Maven 사설 저장소는 어떻게 구축하는가?

### Git

Git 기술도 개발자에게 필수입니다! 학습하는 동안 자신의 코드를 GitHub에 올려 관리해 보세요. 깔끔한 GitHub 프로필 페이지는 취업 면접에서 큰 가산점이 됩니다. 또한 요즘 기업들은 모두 GitHub나 GitLab 플랫폼에서 Git을 기반으로 버전 관리를 합니다.

Git을 배우려면 대화형으로 Git을 학습할 수 있는 사이트 [Learn Git Branching](https://learngitbranching.js.org/ "Learn Git Branching")을 강력히 추천합니다. 효과가 정말 대단하며, 게임 방식으로 Git의 주요 작업을 배울 수 있습니다.

튜토리얼 전체가 여러 단계로 나뉘어 있고, 각 단계마다 아주 상세한 안내가 있으며 결과를 보여 주는 상세한 애니메이션도 나옵니다. 또한 틀렸을 때는 `reset` 명령으로 처음부터 다시 시작할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210423182350378.png)

정말 답을 모르겠다면 `show solution` 명령으로 정답을 볼 수도 있습니다.

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210423181725451.png)

이렇게 즉각적인 피드백을 받는 학습은 과정을 재미있게 만들어 줍니다! 이 사이트의 제작자께 진심으로 감사드립니다. 정말 좋아합니다!

또한 [Git 초간단 입문](https://javaguide.cn/tools/git/git-intro.html)도 읽어 보세요. 버전 관리와 Git 관련 개념, Git의 주요 작업이 이 글에 모두 소개되어 있습니다.

Git을 자세히 알고 싶다면 [《Pro Git》](https://www.progit.cn/ "《Pro Git》")을 살펴보세요. 매우 포괄적이고 무료이며 온라인으로 읽을 수 있고 중국어판도 있습니다!

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210423183640734.png)

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210423183749743.png)

이 책의 또 다른 온라인 열람 주소는 <https://git-scm.com/book/zh/v2>입니다.

영상 강의를 선호한다면 Geek Time의 [《Git 삼총사 마스터하기》](http://gk.link/a/10qcT)(중국어 강의)를 살펴보세요. 강의 저자는 씨트립 코드 플랫폼 책임자인 쑤링이며 꽤 잘 설명해 줍니다!

### Docker

전통적인 개발 과정에서는 프로젝트에 MySQL, Redis, FastDFS 등의 환경이 필요했고, 이런 환경을 직접 내려받아 설정해야 했습니다. 설치와 설정 과정이 매우 복잡하고 시스템마다 작업 방법도 달랐습니다.

Docker의 등장으로 이 문제가 완벽하게 해결되었습니다. 컨테이너 안에 MySQL, Redis 등의 소프트웨어 환경을 설치해 애플리케이션과 환경 아키텍처를 분리할 수 있으며, 장점은 다음과 같습니다.

1. 일관된 실행 환경으로 더 쉽게 이전할 수 있다
2. 프로세스를 캡슐화하여 격리하므로 컨테이너끼리 서로 영향을 주지 않고 시스템 자원을 더 효율적으로 활용한다
3. 이미지를 통해 일관된 컨테이너를 여러 개 복제할 수 있다

Docker의 주요 개념은 JavaGuide의 [Docker 기본 개념 해설](https://javaguide.cn/tools/docker/docker-intro.html)을 보시고, 처음부터 실전까지는 [Docker 입문부터 실전까지](https://javaguide.cn/tools/docker/docker-in-action.html) 글을 보세요. 내용이 매우 상세합니다!

또한 품질이 아주 높은 오픈 소스 서적 [《Docker 입문부터 실습까지》](https://yeasy.gitbook.io/docker_practice/introduction/why)(중국어 도서)도 추천합니다. 이 책은 내용이 아주 최신인데, 내용이 오픈 소스여서 언제든 개선할 수 있기 때문입니다.

![《Docker 입문부터 실습까지》 사이트 홈페이지](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-getting-started-practice-website-homepage.png)

영상을 보고 싶다면 [Docker 1시간 속성 입문 강의](https://www.bilibili.com/video/BV11L411g7U1/)를 추천합니다. 군더더기가 없고 알짜 내용이 많습니다. 게다가 강의 자료도 무료로 공유되어 있습니다: [Docker 1시간 강의 자료](https://docker.easydoc.net/doc/81170005/cCewZWoN/lTKfePfP).

![Docker 1시간 속성 입문 강의](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/docker-1-hour-quick-start-guide.png)

마지막으로 Docker의 주요 작업을 다 배운 뒤에는 프런트엔드와 백엔드가 분리된 프로젝트를 예로 들어 직접 배포해 보시길 권합니다. 예를 들어 자신의 이력서 프로젝트를 배포하면 프로젝트 경력 부분에 온라인 체험 주소를 붙일 수 있어 가산점이 됩니다!

## 디자인 패턴

소프트웨어 개발에는 "**소프트웨어 재사용**"이라는 개념이 있습니다. 간단히 말해, 새로운 소프트웨어를 만들 때 처음부터 시작하지 않고 이미 있는 바퀴(프레임워크, 서드파티 라이브러리 등), **디자인 패턴**, 설계 원칙 같은 기성 재료를 재사용하면 요구 사항을 충족하는 소프트웨어를 더 빠르게 만들 수 있다는 것입니다.

소프트웨어 재사용에는 디자인 패턴의 도움이 필요합니다. 소프트웨어 개발에서 디자인 패턴은 변화를 캡슐화함으로써 코드의 확장성과 유지보수성을 높여 주기 때문입니다!

평소 업무의 비즈니스 개발에서는 디자인 패턴을 몰라도 프로젝트의 기능 요구 사항을 완수할 수 있을지도 모릅니다. 하지만! 단순 CRUD만 하면 얼마나 재미없습니까! 더 품질 높은 비즈니스 코드를 어떻게 작성할지 고민해야 합니다. 또한 Spring, MyBatis 같은 각종 프레임워크에는 디자인 패턴이 대량으로 사용되었습니다. 그 원리를 이해하고 싶다면 디자인 패턴도 꼭 필요한 무기입니다.

디자인 패턴은 학습도 필요하지만, 가장 중요한 것은 끊임없이 실천하며 체득하는 것입니다. 하지만! 디자인 패턴은 만병통치약이 아닙니다. **디자인 패턴을 쓰기 위해 디자인 패턴을 쓰지 마세요**.

책으로 디자인 패턴을 배우고 싶다면 《Java 디자인 패턴 다시 배우기》(중국어 도서)를 가장 먼저 추천합니다. 흥미로운 예제와 생생한 그림, 실전 사례로 디자인 패턴을 설명하는 방식이 훌륭합니다! 글의 모든 디테일에서 저자의 정성이 느껴집니다! 모든 디자인 패턴은 사실 이해하기 어렵지 않으며, 대부분의 독자에게 가장 필요한 것은 디자인 패턴의 실전 경험입니다. 《Java 디자인 패턴 다시 배우기》(중국어 도서)의 모든 사례를 꼼꼼히 생각하며 실습한다면 디자인 패턴에 대한 이해가 분명히 한 단계 올라갈 것입니다!

![](https://p1-juejin.byteimg.com/tos-cn-i-k3u1fbpfcp/b4da6f8cc0cf4a8e8238d3d8671e0462~tplv-k3u1fbpfcp-watermark.image)

영상으로 배우고 싶다면 [《Atguigu Java 디자인 패턴 (도해 + 프레임워크 소스 코드 분석)》](https://www.bilibili.com/video/BV1G4411c7N4) 영상을 가장 먼저 추천합니다.

![](https://p1-juejin.byteimg.com/tos-cn-i-k3u1fbpfcp/029687d24c7b4882ba81b5b629c323a1~tplv-k3u1fbpfcp-watermark.image)

이 영상은 도해와 프레임워크 소스 코드 분석 방식으로 디자인 패턴 관련 내용을 폭넓게 설명하며, 디자인 패턴 7대 원칙, UML 클래스 다이어그램의 6가지 클래스 관계, 23가지 디자인 패턴과 그 분류 등의 지식 포인트를 포함합니다.

## Linux

Java 개발자는 Linux의 기본 사용법, 특히 디렉터리 이동 명령, 디렉터리 조작 명령, 파일 조작 명령, 파일 압축 및 압축 해제 명령 같은 각종 주요 명령어를 익혀야 합니다. Linux 커널 아키텍처나 내부 원리 같은 저수준 내용은 필수가 아니므로 자신의 상황에 따라 학습 여부를 정하면 됩니다.

Linux를 빠르게 입문하고 싶다면 제가 쓴 [Linux 기초 지식 정리](https://javaguide.cn/cs-basics/operating-system/linux-intro.html)를 읽어 보시길 권합니다. Java 개발자가 반드시 알아야 할 Linux 개념과 주요 명령어가 소개되어 있습니다.

영상은 GeekHour의 [30분 Linux 입문 강의](https://www.bilibili.com/video/BV1cq421w72c)를 추천합니다. 쉽게 이해할 수 있고 실습 위주로 설명합니다! 다만 비교적 기초적인 수준이므로 빠르게 입문하려는 분께 적합합니다.

체계적으로 학습하고 싶다면 역시 책을 보길 권하며, 《냐오거의 Linux 비법서》(중국어 도서) 시리즈가 꽤 좋습니다. 다만 내용이 너무 많으므로 개인적으로는 참고용 도구서로 쓰거나 관심 있는 장만 골라 학습하길 권합니다.

![](https://oss.javaguide.cn/github/javaguide/books/linux-private-kitchen-basic-learning.png)

Shell 프로그래밍 학습도 잊지 마세요. 이것도 반드시 익혀야 합니다. 빠른 입문에는 제가 쓴 [Shell 프로그래밍 기초 지식 정리](https://javaguide.cn/cs-basics/operating-system/shell-intro.html)를 읽어 보세요. Shell 변수, 기본 연산자, 흐름 제어, 함수 등 중요한 지식 포인트를 정리했습니다.

## 프런트엔드 기초

저는 주로 Java 백엔드 개발을 해 왔고 프런트엔드는 겉핥기 수준으로, 이제 막 입문한 상태입니다(1년간 풀스택 개발을 한 적은 있습니다). 여기서는 제 생각을 간단히 말씀드립니다.

프런트엔드 프레임워크는 변화가 빠르며 현재 비교적 인기 있는 것은 Vue와 React입니다. 중국 독자라면 중국에서 Vue를 쓰는 회사가 더 많으므로 Vue에 힘을 쏟는 편이 더 적합합니다. 다만 프런트엔드 프레임워크는 필수로 배울 필요는 없고 자신의 상황에 따라 정하면 됩니다.

하지만 프런트엔드 기술이 어떻게 변하든 프런트엔드 3총사(HTML, CSS, JavaScript)는 변하지 않으며 반드시 배워야 합니다.

HTML과 CSS는 JS에 비하면 비교적 쉽습니다. [W3school](http://www.w3school.com.cn/)에서 HTML, CSS, JS의 기초 지식을 학습한 다음 간단한 프런트엔드 프로젝트로 실습해 보세요. 예를 들어 개인 이력서 페이지를 만들거나 어떤 공식 사이트를 따라 비슷한 웹 페이지를 만들어 볼 수 있습니다.

JavaScript는 더 깊고 프런트엔드 면접의 핵심이기도 합니다.

JS를 학습할 때는 [MDN](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript)의 JS 관련 내용을 반드시 봐야 합니다! 내용이 포괄적이고 품질이 매우 높습니다!

이 밖에 오픈 소스 JS 튜토리얼 [《The Modern JavaScript Tutorial》](https://javascript.info/)도 훌륭합니다! 현재 이 튜토리얼 시리즈는 여러 나라 언어로 번역되어 있습니다.

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210409151045407.png)

이 튜토리얼의 내용은 3부분으로 나뉩니다.

1. JavaScript 프로그래밍 언어: JavaScript 입문과 함께 OOP 등 관련 고급 개념도 소개합니다.
2. 브라우저(문서, 이벤트, 인터페이스): 브라우저 페이지를 다루는 방법을 학습합니다.
3. 기타 글: 필요에 따라 그 밖의 JavaScript 고급 지식을 학습합니다.

또한 일부 오래된 프로젝트를 제외하면 요즘은 대체로 프런트엔드와 백엔드를 분리해 개발합니다. 즉 프런트엔드와 백엔드를 독립적으로 개발, 테스트, 배포할 수 있고 둘은 API로 통신합니다. 따라서 백엔드 개발자는 다음도 익혀야 합니다.

- HTTP 프로토콜 (컴퓨터 네트워크 파트의 내용이지만 여기서 한 번 더 언급합니다)
- RESTful API의 설계와 사용
- 프런트엔드와 백엔드의 일반적인 통신 방식: 예를 들어 Ajax(짧은 연결), WebSocket(긴 연결, 양방향)

## J2EE 기초

### Servlet

`Servlet`은 비교적 오래된 기술이어서 요즘은 `Servlet` 관련 API를 직접 쓸 일이 거의 없습니다. 하지만 `Servlet`을 학습하면 잘 캡슐화된 각종 Web 프레임워크의 원리를 이해하는 데 도움이 됩니다. 예를 들어 `Spring MVC`는 `Servlet`을 캡슐화한 것에 불과하며, 내부적으로는 여전히 `Servlet`에 의존합니다.

Java Web 프로그램에서 `Servlet`은 주로 사용자 요청 `HttpServletRequest`를 받아 `doGet()`, `doPost()`에서 적절히 처리하고 응답 `HttpServletResponse`를 사용자에게 돌려주는 역할을 합니다.

《Head First Servlets & JSP (중국어판)》이나 《Servlet과 JSP 학습 가이드》(중국어 도서) 같은 책으로 Servlet 기초 지식을 학습할 수 있습니다.

**참고**: JSP는 배우지 마세요. 시대에 뒤떨어진 기술이며 이미 도태되었습니다!

### Web 서버

Tomcat은 Apache 재단의 프로젝트로, 주로 Web 서버로 쓰입니다.

Spring Boot를 바로 학습한다면 Tomcat을 배우지 않아도 큰 영향은 없습니다(그래도 배워 두길 권합니다). Spring Boot(`spring-boot-starter-web`)는 Tomcat을 기본 임베디드 `Servlet` 컨테이너로 사용하며, 사용자는 이를 의식하지 않고 쓸 수 있기 때문입니다.

간단히 말해 Tomcat은 2가지 핵심 기능을 구현합니다.

1. `Socket` 연결을 처리하고, 네트워크 바이트 스트림과 `Request`, `Response` 객체 사이의 변환을 담당합니다.
2. `Servlet`을 로드하고 관리하며, `Request` 요청을 구체적으로 처리합니다.

Tomcat을 깊이 연구하려면 Geek Time의 [《Tomcat & Jetty 깊이 분해하기》](http://gk.link/a/10r1C)(중국어 칼럼)가 첫 번째 선택입니다. 제가 본 Tomcat 내부 원리 해설 자료 중 최고이며 강력히 추천합니다!

이 칼럼은 Tomcat에 대한 이해를 깊게 해 줄 뿐 아니라 시스템 아키텍처, 성능 최적화 등의 분야에 대한 사고력도 높여 줍니다.

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/20210512202540785.png)

Tomcat 외에 Nginx도 반드시 배워야 합니다!

Nginx는 고성능 HTTP 및 리버스 프록시 서버로, 리버스 프록시와 로드 밸런싱에 자주 쓰입니다.

Nginx를 배우려면 [《Nginx 핵심 지식 150강》](http://gk.link/a/10r1D)(중국어 강의)을 보세요. 개념, 코드, 실전까지, HTTP부터 OpenResty까지 내용이 매우 포괄적입니다.

## 주요 프레임워크

실제 면접에서 프레임워크 지식은 많이 묻지 않습니다. 주요 프레임워크는 프로젝트 개발의 필요와 업무 요구 사항을 충족하기 위해 배우는 경우가 더 많습니다.

### Spring/SpringBoot

**Spring을 배우지 않고 바로 SpringBoot를 배워도 될까요?**

분명히 말씀드리면, 당연히 됩니다! 현재 대부분의 기업은 SpringBoot를 사용하고, Spring이 Spring Boot를 배우기 위한 선행 지식도 아닙니다. Spring에 비해 Spring Boot가 더 시작하기 쉽습니다! Spring Boot로 프로젝트를 하는 것이 목적이라면 바로 Spring Boot를 배우면 됩니다.

다만 개인적으로는 Spring AOP와 IoC라는 두 가지 중요한 개념을 먼저 이해한 뒤에 SpringBoot를 배우길 권합니다. 이 밖에 면접을 준비한다면 Spring Bean의 스코프와 생명주기, SpringMVC 동작 원리 상세 설명 등의 지식 포인트가 매우 중요하니 반드시 이해하세요. 다음 글을 읽어 보시길 권합니다: [Spring 면접 단골 질문 정리](https://javaguide.cn/system-design/framework/spring/spring-knowledge-and-questions-summary.html).

Spring Boot를 학습할 때는 [**《Spring Boot 공식 문서》**](https://spring.io/projects/spring-boot#learn)를 많이 보시길 권합니다. 아주 상세하게 쓰여 있습니다.

SpringBoot와 주요 기술의 통합 방법도 알아야 합니다. 예를 들어 SpringBoot와 MyBatis, ElasticSearch, SpringSecurity, Redis 등의 통합이 있습니다. 가능한 한 직접 실습하며 Demo를 작성해 보세요. 후반에는 이런 지식을 모두 적용한 작은 프로젝트를 혼자 만들어 볼 수도 있습니다.

서적은 개인적으로 특별히 추천할 만한 것이 없습니다. 프레임워크 지식은 변화가 빨라서 많은 책의 내용이 이미 시대에 뒤떨어졌기 때문입니다.

책 읽기를 좋아하는 분이 많으니 여기서는 몇 권만 간단히 추천합니다!

실전을 원하는 분께는 책을 보지 말고 Atguigu의 실전 프로젝트를 바로 볼 것을 강력히 권합니다. 이 글에서 최신 영상을 받을 수 있고 Atguigu의 실전 프로젝트도 소개되어 있습니다: [【최신 정리】Atguigu Java 백엔드 전체 강의 & 실전 프로젝트](https://mp.weixin.qq.com/s/jkZthmOSDgTF1PrCeNus_A) (추천).

![](https://oss.javaguide.cn/github/javaguide/books/88714e9becd0485aae247772b6ed9949.png)

Spring Boot 내부 원리를 파고들고 싶다면 **[《Spring Boot 프로그래밍 사상 (핵심편)》](https://book.douban.com/subject/33390560/)**(중국어 도서)을 보세요.

![《Spring Boot 프로그래밍 사상 (핵심편)》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113546513.png)

이 책은 다소 장황하지만 원리 설명은 비교적 명확합니다(초보자에게는 적합하지 않습니다).

영상을 좋아한다면 Atguigu 레이선 선생님의 [**《2023판 Spring Boot3 제로 베이스 입문》**](https://www.bilibili.com/video/BV1Es4y1q7Bf/)을 추천합니다. 중국 인터넷 전체에서 품질이 가장 높은 무료 Spring Boot 강의일 것이며 호평이 폭발적입니다!

또한 Spring Boot 분야에는 양질의 오픈 소스 튜토리얼이 많이 있으며, 정리해서 [Java 우수 오픈 소스 기술 튜토리얼](https://javaguide.cn/open-source-project/tutorial.html#springboot)에 모아 두었습니다.

![](https://oss.javaguide.cn/github/javaguide/open-source-project/open-source-project-springboot-technical-course.png)

### MyBatis

MyBatis는 중국에서 가장 많이 쓰이는 ORM 프레임워크입니다. Spring/Spring Boot를 학습할 때 MyBatis도 함께 배워야 한다는 점은 앞에서도 언급했습니다.

또한 MyBatis 확장 프레임워크도 최소 하나는 익히길 권합니다. 여기서는 중국산 두 가지를 추천합니다.

1. [MyBatis-Plus](https://baomidou.com/): 줄여서 MP. MyBatis를 변경하지 않고 기능만 확장하며, 개발을 단순화하고 효율을 높이기 위해 만들어졌습니다.
2. [MyBatis-Flex](https://mybatis-flex.com/): 매우 가벼우면서도 높은 성능과 유연성을 갖춘 MyBatis 확장 프레임워크입니다.

프로젝트를 하는 분이라면 바로 MyBatis 확장 프레임워크를 학습해 사용해도 됩니다.

### 단위 테스트

단위 테스트에서 현재 자주 쓰는 프레임워크로는 JUnit, Mockito, Spock, PowerMock, JMockit, TestableMock 등이 있습니다.

JUnit은 거의 기본 선택이지만 Mock을 지원하지 않으므로 Mock 도구를 따로 골라야 합니다. Mockito와 Spock이 가장 주류인 두 가지 Mock 도구이며 보통 이 둘 중에서 선택합니다.

Mockito와 Spock 중 무엇을 고를까요? 여기서 간단히 비교 분석해 보았습니다.

1. Spock은 정적 메서드와 private 메서드를 Mock할 수 없습니다. Mockito는 3.4.0 이후 정적 메서드 Mock을 지원하며, 자세한 내용은 이 issue를 참고하세요: [mockito/mockito#1013](https://github.com/mockito/mockito/issues/1013). 자세한 튜토리얼은 이 글을 참고하세요: [Mocking Static Methods With Mockito](https://www.baeldung.com/mockito-mock-static-methods).
2. Spock은 Groovy 기반이라 작성한 테스트 코드가 더 명확하고 읽기 쉬우며 비교적 규범적입니다(given-when-then이라는 일반적인 테스트 구조 규범을 내장). Mockito에는 구체적인 구조 규범이 없어서 프로젝트 팀이 직접 규칙을 정하거나 좋은 테스트 코드 관행을 따르는 것이 좋습니다. 일반적으로 같은 테스트 케이스라면 Spock의 코드가 더 간결합니다.
3. Mockito는 사용자층이 더 넓고 안정적이며 신뢰할 수 있습니다. 또한 Mockito는 SpringBoot Test가 기본으로 통합하는 Mock 도구입니다.

Mockito와 Spock은 모두 매우 훌륭한 Mock 도구이며, 상대적으로 Mockito의 적용 범위가 더 넓습니다.

참고로 테스트 관련 학습 자료도 몇 가지 추천합니다.

1. [알리바바 내부 단위 테스트 교육 자료](https://mp.weixin.qq.com/s/wzGxqNv58Zig9_Izi3VhDg) (중국어 글)
2. [단위 테스트란 정확히 무엇이고 어떻게 해야 하는가?](https://javaguide.cn/system-design/basis/unit-test.html)
3. [Integration Testing in Spring](https://www.baeldung.com/integration-testing-in-spring)
4. [Testing the Web Layer](https://spring.io/guides/gs/testing-web/)
5. [아마도 중국 인터넷 최고의 Spock 단위 테스트 입문 글:](https://mp.weixin.qq.com/s/axNE8OjFh9V9SGgaCZVgOw) (중국어 글)
6. [단위 테스트 프레임워크 Mockito 적용 실천 공유](https://mp.weixin.qq.com/s/6s_5XSzKp8fckKuojSvXUw) (중국어 글)
7. [효과적인 단위 테스트를 작성하는 방법](https://mp.weixin.qq.com/s/Y75fSX92kysSmYrhEH6QFQ) (중국어 글)

### Netty (선택)

Netty는 Java 네트워크 프로그래밍에서 가장 인기 있는 프레임워크입니다. 개인의 필요에 따라 학습 여부를 정하면 되며, 실제 기업 개발에서는 많이 쓰이지 않습니다.

다만 개인적으로는 여력이 있다면 시간을 내어 진지하게 학습해 보길 권합니다. 개인의 개발 능력 향상에 꽤 도움이 됩니다.

1. Netty는 NIO를 기반으로 합니다(NIO는 동기 논블로킹 I/O 모델이며 Java 1.4에서 도입되었습니다). Netty를 사용하면 TCP와 UDP 소켓 서버 같은 네트워크 프로그래밍을 크게 단순화할 수 있고, 성능과 보안 등 여러 면에서 매우 뛰어납니다.
2. 우리가 평소 자주 접하는 Dubbo, RocketMQ, Elasticsearch, gRPC, Spark, Elasticsearch 등 인기 오픈 소스 프로젝트가 Netty를 사용합니다.
3. 대부분의 마이크로서비스 프레임워크는 내부의 네트워크 통신 부분을 Netty 기반으로 만듭니다. 예를 들어 Spring Cloud 생태계의 게이트웨이 Spring Cloud Gateway가 있습니다.

아래는 추천할 만한 서적/칼럼입니다.

[《Netty 인 액션》](https://book.douban.com/subject/27038538/)(중국어판)

![《Netty 인 액션》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113715369.png)

이 책으로 Netty에 입문할 수 있습니다. 내용은 BIO에서 NIO로 이어지고, 그다음 Netty가 왜 존재하는지, Netty가 왜 쓰기 좋은지, Netty의 중요한 지식 포인트를 자세히 설명합니다.

이 책은 Netty의 중요한 지식 포인트를 대부분 다루며, 대체로 실전 형식으로 설명합니다.

[《Netty 심화 학습: 사례로 배우는 Netty》](https://book.douban.com/subject/30381214/)(중국어 도서)

![《Netty 심화 학습: 사례로 배우는 Netty》 - Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113747345.png)

내용은 모두 메모리 누수 같은 Netty 사용 실전 사례입니다. Netty에 이미 완전히 입문했다고 생각하고 더 깊이 알고 싶다면 이 책을 추천합니다.

**[《플래시에게 배우는 Netty: Netty 실시간 채팅 실전과 내부 원리》](https://book.douban.com/subject/35752082/)**(중국어 도서)

![](https://oss.javaguide.cn/github/javaguide/open-source-project/image-20220503085034268.png)

이 책은 상하 두 편으로 나뉩니다. 상편은 실시간 채팅 시스템 실전 사례로 Netty에 입문시키고, 하편은 Netty 소스 코드 분석으로 Netty의 중요한 내부 원리를 이해시킵니다.

영상은 Heima의 [Heima 프로그래머 Netty 전체 강의](https://www.bilibili.com/video/BV1py4y1E7oA)가 꽤 좋습니다. Netty의 기초 지식인 NIO부터 설명해서 받아들이기 쉽습니다.

![](https://oss.javaguide.cn/github/javaguide/open-source-project/image-20220503115418795.png)

### 워크플로 (선택)

중국에서 많이 쓰이는 오픈 소스 워크플로 엔진은 Flowable과 Activiti 두 가지이며 참고 자료도 꽤 많습니다. Camunda도 괜찮습니다. 더 가볍고 기능도 완비되어 있으며 성능과 안정성도 매우 좋습니다. 오픈 소스 프로세스 엔진 선택은 이 글을 참고하세요: [오픈 소스 프로세스 엔진 선정 참고](https://zhuanlan.zhihu.com/p/369761832) (중국어 글).

ps: Flowable과 Camunda는 모두 Activiti5에서 갈라져 나왔으며 세 가지의 철학은 서로 다릅니다.

중국에서 인기 있는 워크플로 엔진 [LiteFlow](https://liteflow.cc/)는 로직 기반의 흐름만 처리하고 역할 작업 기반의 흐름은 처리하지 않습니다. 역할 작업 기반의 흐름이 필요하다면 Flowable과 Activiti 두 프레임워크를 권합니다. 즉 결재 흐름(A가 결재한 뒤에는 B가 결재하고 그다음 C 역할로 넘어가는 식)에는 LiteFlow가 적합하지 않습니다. LiteFlow는 가격 엔진, 주문 흐름처럼 복잡한 로직을 가진 비즈니스에 적합합니다. 이런 비즈니스에는 단계가 많은데, 이 단계들을 비즈니스 단위에 따라 독립적인 컴포넌트로 나누어 조립, 재사용, 변경할 수 있습니다.

여기서는 학습 자료를 추천하지 않으니 관심 있는 분은 직접 찾아보세요.

## 검색 엔진

검색 엔진은 검색 효율을 높이기 위한 것으로, 기능은 브라우저 검색 엔진과 비슷합니다. 흔히 쓰는 검색 엔진은 Elasticsearch(추천)와 Solr입니다.

Elasticsearch를 학습한다면 [Elastic 중국어 커뮤니티](http://www.elasticsearch.cn/)와 [Elastic 공식 블로그](https://www.elastic.co/cn/blog/)가 모두 아주 좋은 자료이며, 구체적인 실전 사례가 많이 공유됩니다.

영상 강의는 Atguigu의 [《ElasticSearch 입문에서 고급까지》](https://www.bilibili.com/video/BV1hh411D7sb/)를 볼 수 있습니다. 앞부분은 ElasticSearch 7.x 기준으로 설명하고, 뒷부분에는 Elasticsearch 8.x 신기능이 추가되었습니다.

서적으로는 《책 한 권으로 꿰뚫는 Elasticsearch: 원리, 심화, 엔지니어링 실전》(중국어 도서)을 볼 수 있습니다. 이 책은 8.x 버전 기준으로 쓰였으며 현재 중국 인터넷에서 가장 최신인 Elasticsearch 해설서입니다. Elastic 공식 인증의 핵심 지식 포인트를 다루며, 실제 프로젝트 사례와 기업 수준의 문제 해설에서 비롯된 내용입니다.

![](https://oss.javaguide.cn/github/javaguide/books/one-book-guide-to-elasticsearch.png)

마지막으로 ElasticSearch 학습과 활용에 도움이 되는 ElasticSearch 관련 우수 글과 모음집을 추천합니다.

- [Elasticsearch 면접 단골 질문 정리 - JavaGuide](https://javaguide.cn/database/elasticsearch/elasticsearch-questions-01.html)
- [Elasticsearch 기초 입문 상세 글 - 텐센트 기술 엔지니어링](https://mp.weixin.qq.com/s/GG_zrQlaiP2nfPOxzx_j9w) (중국어 글)
- [업무에서의 ElasticSearch 사용 규범](https://juejin.cn/post/7244819106343518268) (중국어 글)
- [《디디 기술의 ES 시리즈》](https://mp.weixin.qq.com/mp/appmsgalbum?__biz=MzU1ODEzNjI2NA==&action=getalbum&album_id=3044498415449210882&scene=173&from_msgid=2247560768&from_itemidx=1&count=3&nolastread=1#wechat_redirect) (중국어 글)
- [《끝까지 파고드는 Elasticsearch 시리즈》](https://mp.weixin.qq.com/mp/appmsgalbum?__biz=MzI2NDY1MTA3OQ==&action=getalbum&album_id=1340073242396114944&scene=173&from_msgid=2247487667&from_itemidx=1&count=3&nolastread=1#wechat_redirect) (중국어 글) (ES 이론 + 실전 글 100여 편, 중국 인터넷에서 가장 포괄적인 ES 튜토리얼입니다. 일부 내용에 해당하는 영상 강의: <https://space.bilibili.com/471049389>)

## 분산 & 마이크로서비스 (심화)

이 부분은 관련된 지식 포인트가 많아서, 여기서는 분산 알고리즘과 프로토콜, 설정 센터, 분산 트랜잭션 같은 비교적 중요한 부분만 나열하겠습니다.

분산 지식을 학습할 때는 개인적으로 서적과 블로그를 읽는 것을 권합니다. 물론 영상을 좋아한다면 좋은 강의 영상이나 공개 강의를 찾아 봐도 됩니다. 자신에게 맞는 학습 방식으로 공부하면 됩니다!

**서적 추천 (이론 중심)**:

《분산 시스템 깊이 이해하기》(중국어 도서)는 매우 좋은 책입니다. 저자는 분산 분야에서 매우 중요한 합의 알고리즘을 소개하는 데 많은 분량을 할애하며, Go 언어를 기반으로 합의 알고리즘의 원조인 Paxos 알고리즘을 처음부터 구현해 보게 합니다.

![](https://oss.javaguide.cn/github/javaguide/books/deep-understanding-of-distributed-system.png)

《처음부터 배우는 아키텍처》(중국어 도서)는 내용이 비교적 포괄적이며 분산, 마이크로서비스, 고동시성, 고가용성 등을 모두 다룹니다. 이 책은 Geek Time의 칼럼 [《처음부터 배우는 아키텍처》](http://gk.link/a/10pKZ)(중국어 칼럼)에 대응하며, 책의 많은 내용이 이 칼럼에서 나왔으므로 둘 중 하나만 읽으면 됩니다.

![](https://oss.javaguide.cn/github/javaguide/books/20210412224443177.png)

위 선생님의 [《소프트웨어 아키텍처 설계: 대형 웹사이트 기술 아키텍처와 비즈니스 아키텍처의 융합 방법》](https://book.douban.com/subject/30443578/)(중국어 도서)은 《처음부터 배우는 아키텍처》와 비슷하며 내용이 마찬가지로 포괄적이고 매우 좋습니다.

![img](https://oss.javaguide.cn/github/javaguide/books/20210412232441459.png)

**공개 강의 추천 (이론 중심)**:

MIT6.824: Distributed System은 꽤 고전적인 공개 강의입니다. 이 강의는 매 수업마다 분산 시스템 분야의 고전 논문을 한 편씩 정독하고, 이를 통해 분산 시스템 설계와 구현의 중요한 원칙과 핵심 기술을 가르칩니다.

- [MIT6.824 분산 시스템 강의를 더 잘 공부하려면?](https://www.zhihu.com/question/29597104) (중국어 글)
- [MIT6.824: Distributed System (중국어 번역 wiki)](https://mit-public-courses-cn-translatio.gitbook.io/mit6-824/)
- [MIT6.824: Distributed System - CS 자습 가이드](https://csdiy.wiki/%E5%B9%B6%E8%A1%8C%E4%B8%8E%E5%88%86%E5%B8%83%E5%BC%8F%E7%B3%BB%E7%BB%9F/MIT6.824/)

**영상 추천 (실전 중심)**:

영상은 Atguigu의 [2024 최신판 Spring Cloud 강의](https://www.bilibili.com/video/BV1gW421P7RD/)를 바로 학습하면 됩니다. 이 강의는 SpringCloud와 SpringCloud Alibaba에서 현재 가장 주류인 컴포넌트를 소개합니다. 이 강의를 다 배우면 바로 마이크로서비스 프로젝트 개발 실전에 뛰어들 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/interview-preparation/java-learning-route/shangguigu-springcloud.png)

### 이론 & 알고리즘 & 프로토콜

비교적 중요한 분산 이론, 알고리즘, 프로토콜로는 CAP 이론, BASE 이론, Paxos 알고리즘, Gossip 프로토콜, Raft 알고리즘 등이 있습니다.

**추천 글**:

- [CAP & BASE 이론 상세 설명](https://javaguide.cn/distributed-system/protocol/cap-and-base-theorem.html)
- [Paxos 알고리즘 상세 설명](https://javaguide.cn/distributed-system/protocol/paxos-algorithm.html)
- [Raft 알고리즘 상세 설명](https://javaguide.cn/distributed-system/protocol/raft-algorithm.html)
- [Gossip 프로토콜 상세 설명](https://javaguide.cn/distributed-system/protocol/gossip-protocol.html)

### 원격 호출

서비스 간 호출에는 보통 두 가지 방법이 있습니다.

- RPC: RPC(Remote Procedure Call)는 원격 프로시저 호출로, RPC를 통해 원격 컴퓨터에 있는 서비스의 메서드를 로컬 메서드를 호출하는 것처럼 간단하게 호출할 수 있습니다. Dubbo는 알리바바가 오픈 소스로 공개한 중국산 RPC 프레임워크로, 중국에서 가장 많이 쓰입니다.
- HTTP 클라이언트: HTTP 프로토콜로 다른 서비스의 RESTful API를 호출합니다. Feign과 OpenFeign(Spring Cloud 공식이 Feign을 기반으로 개발했으며, 유지보수가 중단된 Feign을 대체하기 위한 것)이 현재 가장 많이 쓰이는 HTTP 클라이언트입니다.

OpenFeign과 Dubbo는 모두 현재 마이크로서비스 아키텍처에서 널리 쓰이는 원격 호출 프레임워크지만, 구현 방식이 다르고(OpenFeign은 HTTP 프로토콜 기반이고 Dubbo는 여러 프로토콜을 지원하며 사용자 정의 프로토콜도 가능) 적합한 상황도 조금 다릅니다. Spring Cloud 마이크로서비스 프로젝트에서는 현재 Rest 스타일 호출 방식의 OpenFeign을 더 많이 쓰며, 개인적으로는 이쪽을 학습하길 권합니다.

다만 강의를 따라 만드는 프로젝트가 Dubbo를 쓰거나 업무에서 Dubbo가 필요하다면 Dubbo를 중심으로 학습해도 됩니다. 제가 쓴 정리를 추천합니다.

- [RPC 기초 지식 정리](https://javaguide.cn/distributed-system/rpc/rpc-intro.html)
- [Dubbo 자주 묻는 질문 정리](https://javaguide.cn/distributed-system/rpc/dubbo.html)

또한 Dubbo 공식 문서는 꼭 보셔야 합니다. 주소: <https://cn.dubbo.apache.org/zh-cn/overview/home/>.

### 서비스 등록과 디스커버리

Eureka, Zookeeper, Consul, Nacos는 모두 서비스 등록과 디스커버리 기능을 제공합니다.

개인적으로는 Nacos를 학습하길 권합니다. 중국에서 많이 쓰이고 기능도 더 강력합니다! 서비스 등록과 디스커버리 기능 외에 설정 센터로도 쓸 수 있습니다.

Nacos를 학습할 때는 공식 문서를 꼭 보셔야 합니다: <https://nacos.io/zh-cn/docs/v2/quickstart/quick-start.html>.

그 밖에 괜찮다고 생각하는 학습 자료를 더 추천합니다.

- [Nacos 아키텍처 & 원리 - 알리바바 장경각(Cangjingge)](https://developer.aliyun.com/ebook/36) (추천. Nacos 코어 설계, 내부 원리, 모범 사례 등) (중국어 글)

- [55장의 그림으로 Nacos 파헤치기 - 뿌차이 천머우](https://www.cnblogs.com/cbvlog/p/15636683.html) (중국어 글)

- [그림과 글로 풀어 보는 Nacos 설정 센터 구현 - Juejin](https://juejin.cn/post/6844904050840993805) (코드를 과도하게 붙여 넣지 않고 원리를 아주 명확하게 설명합니다) (중국어 글)

- [Nacos는 어떤 문제를 해결해 줄까? — 설정 관리편 - 알리바바 미들웨어](https://nacos.io/zh-cn/blog/5w1h-what.html) (중국어 글)

### API 게이트웨이

게이트웨이는 요청 전달, 보안 인증(신원/권한 인증), 트래픽 제어, 로드 밸런싱, Circuit Breaker와 서비스 저하(Fallback), 로그, 모니터링, 파라미터 검증, 프로토콜 변환 등의 기능을 제공합니다.

API 게이트웨이의 기초 지식과 기술 선정은 제가 쓴 [API 게이트웨이 기초 지식 정리](https://javaguide.cn/distributed-system/api-gateway.html)를 읽어 보시길 권합니다.

Spring Cloud 마이크로서비스 프로젝트에서는 Spring Cloud Gateway를 API 게이트웨이로 쓰는 것을 권합니다. Netflix Zuul을 대체하기 위한 Spring Cloud의 새로운 프로젝트입니다. 게이트웨이 성능을 높이기 위해 SpringCloud Gateway는 WebFlux 기반으로 구현되었습니다. Spring Cloud Gateway의 목표는 통일된 라우팅 방식을 제공하는 것뿐 아니라 Filter 체인 방식으로 보안, 모니터링/지표, Rate Limiting(요청 제한) 같은 게이트웨이의 기본 기능을 제공하는 것입니다.

아래는 괜찮다고 생각하는 학습 자료입니다.

- [Spring Cloud Gateway 자주 묻는 질문 정리 - JavaGuide](https://javaguide.cn/distributed-system/spring-cloud-gateway-questions.html)
- [6000자 | 그림 16장 | Spring Cloud Gateway의 원리 깊이 이해하기 - 우콩의 아키텍처 이야기](https://mp.weixin.qq.com/s/XjFYsP1IUqNzWqXZdJn-Aw) (중국어 글)
- [Spring Cloud Gateway 목숨을 건 연쇄 10문? - 뿌차이 천머우](https://www.cnblogs.com/cbvlog/p/15493160.html) (중국어 글)
- [Spring Cloud Gateway와 알리바바 Sentinel 통합 게이트웨이 Rate Limiting 실전! - 뿌차이 천머우](https://www.cnblogs.com/cbvlog/p/15512189.html) (중국어 글)
- [Spring Cloud Gateway 실전: Rate Limiting편 - aneasystone](https://www.aneasystone.com/archives/2020/08/spring-cloud-gateway-current-limiting.html) (일반적인 Rate Limiting 알고리즘과 컴포넌트를 모두 소개합니다) (중국어 글)

### 설정 센터

마이크로서비스 환경에서는 비즈니스가 성장하면 보통 서비스 수가 늘어나고, 그에 따라 프로그램 설정(서비스 주소, 데이터베이스 파라미터 등)도 늘어납니다.

전통적인 설정 파일 방식은 현재의 요구를 충족하지 못하며, 이유는 크게 두 가지입니다. 첫째, 보안을 보장할 수 없습니다(설정이 코드 저장소에 있으면 유출되기 쉽습니다). 둘째, 즉시성이 떨어집니다(설정을 바꾸면 서비스를 재시작해야 적용됩니다).

Spring Cloud Config, Nacos, Apollo, K8s ConfigMap 모두 설정 센터로 사용할 수 있습니다.

개인적으로는 Apollo와 Nacos를 더 좋아합니다. Nacos는 사용이 더 편하고 레지스트리로도 함께 쓸 수 있으며, Apollo는 설정 관리 측면에서 더 포괄적입니다.

그래도 Nacos를 학습하길 더 권합니다. 학습 자료는 위의 서비스 등록과 디스커버리에서 이미 추천했습니다.

### 분산 ID

ID는 데이터의 고유 식별자이고, 분산 ID는 분산 시스템에서의 ID입니다.

분산 ID 해결 방안은 다양합니다. 예를 들면 다음과 같습니다.

- 알고리즘: UUID, Snowflake
- 오픈 소스 프레임워크: UidGenerator(바이두), Leaf(메이퇀), Tinyid(디디), IdGenerator(개인)

이 부분은 비교적 간단하므로 아래 두 글을 읽으며 학습하길 권합니다.

- [분산 ID 소개 & 구현 방안 정리](https://javaguide.cn/distributed-system/distributed-id.html)
- [분산 ID 설계 가이드](https://javaguide.cn/distributed-system/distributed-id-design.html)

### 분산 트랜잭션

마이크로서비스 아키텍처에서는 하나의 시스템이 여러 개의 작은 마이크로서비스로 분리됩니다.

각 마이크로서비스는 서로 다른 머신에 배포될 수 있고, 각자 전용 데이터베이스를 가질 수 있습니다. 이 경우 일련의 작업이 여러 마이크로서비스와 여러 데이터베이스에 걸칠 수 있습니다.

예를 들어 전자 상거래 시스템에서 주문을 생성하면 주문 서비스(주문 수 +1), 재고 서비스(재고 -1) 등 여러 서비스가 관여하는 경우가 많고, 이 서비스들은 각자 전용 데이터베이스를 가집니다.

![분산 트랜잭션 개념도](https://cdn.jsdelivr.net/gh/javaguide-tech/blog-images-6@main/12-04-1/%E5%88%86%E5%B8%83%E5%BC%8F%E4%BA%8B%E5%8A%A1%E7%A4%BA%E6%84%8F%E5%9B%BE.png)

**그렇다면 이 일련의 작업이 모두 성공하거나 모두 실패하도록 보장하려면 어떻게 해야 할까요?**

이때는 데이터베이스 트랜잭션만으로는 부족합니다! **분산 트랜잭션**이라는 개념을 도입해야 합니다!

자주 쓰는 분산 트랜잭션 해결 방안은 Seata와 Hmily입니다.

1. [Seata](https://seata.io/zh-cn/index.html "Seata"): Seata는 오픈 소스 분산 트랜잭션 솔루션으로, 마이크로서비스 아키텍처에서 고성능이면서 사용하기 쉬운 분산 트랜잭션 서비스를 제공하는 것을 목표로 합니다.
2. [Hmily](https://gitee.com/shuaiqiyu/hmily "Hmily"): 금융급 분산 트랜잭션 솔루션입니다.

현재 중국에서는 Seata가 많이 쓰이므로 이쪽을 학습하길 권합니다.

### 분산 트레이싱

모놀리식 아키텍처와 달리 분산 아키텍처에서는 요청이 여러 서비스 사이를 오가며 호출되므로 문제를 추적하기가 매우 번거롭습니다. 이 문제를 해결하려면 분산 트레이싱 시스템이 필요합니다.

현재 분산 트레이싱 시스템은 대부분 구글의 논문 《Dapper, 대규모 분산 시스템 트레이싱 인프라》에서 발전했으며, 주류는 Pinpoint, Skywalking, CAT 등입니다(Zipkin, Jaeger 같은 다른 제품도 있지만 전반적으로 앞의 3가지보다 완성도가 높지 않습니다).

Zipkin은 Twitter가 오픈 소스로 공개한 분산 트레이싱 도구이며, Spring Cloud Sleuth는 사실 Zipkin을 기반으로 합니다.

SkyWalking은 중국인 우성(화웨이)이 오픈 소스로 공개한 분산 트레이싱, 분석, 경보 도구이며 현재 Apache 산하 오픈 소스 프로젝트입니다.

현재 중국에서는 SkyWalking이 많이 쓰이므로 이쪽을 학습하길 권합니다.

## 고성능 (심화)

### CDN (개념과 원리만 알면 충분)

CDN은 정적 리소스를 여러 지역에 분산시켜 가까운 곳에서 접근하게 함으로써 정적 리소스 접근 속도를 높이고 서버와 대역폭의 부담을 줄이는 기술입니다.

CDN의 기본 개념과 원리를 알고 클라우드 업체가 제공하는 기성 CDN 서비스를 쓸 줄만 알면 되므로 시간이 많이 들지 않습니다. 제가 쓴 [CDN 자주 묻는 질문 정리](https://javaguide.cn/high-performance/cdn.html)를 읽어 보시길 권합니다.

### 메시지 큐

메시지 큐는 분산 시스템에서 주로 비동기 처리, 결합도 낮추기(디커플링), 트래픽 피크 완화를 위해 사용합니다.

자주 쓰는 메시지 큐는 다음과 같습니다.

1. [RocketMQ](https://github.com/apache/rocketmq "RocketMQ"): 알리바바가 오픈 소스로 공개한 고성능, 고처리량 분산 메시지 미들웨어입니다.
2. [Kafka](https://github.com/apache/kafka "Kafaka"): Kafka는 발행/구독 기반의 분산 메시지 시스템입니다.
3. [RabbitMQ](https://github.com/rabbitmq "RabbitMQ"): Erlang으로 개발되었고 AMQP(Advanced Message Queue, 고급 메시지 큐 프로토콜)를 구현한 메시지 큐입니다.
4. [Pulsar](https://github.com/apache/pulsar): 차세대 클라우드 네이티브 분산 메시지 스트리밍 플랫폼입니다.

RocketMQ와 Kafka 중 하나를 골라 깊이 학습하고, 나머지 메시지 큐는 알아 두는 정도면 충분합니다.

메시지 큐의 기본 개념과 기술 선정에 대한 소개는 제가 쓴 [메시지 큐 기초 지식 정리](https://javaguide.cn/high-performance/message-queue/message-queue.html)를 읽어 보시길 권합니다.

### 읽기/쓰기 분리 & 샤딩 (개념과 원리만 알면 충분)

읽기/쓰기 분리는 데이터베이스의 읽기와 쓰기 작업을 서로 다른 데이터베이스 노드에 분배하기 위한 것입니다. 마스터 서버는 쓰기를, 슬레이브 서버는 읽기를 담당합니다. 마스터 1대와 슬레이브 1대도, 마스터 1대와 슬레이브 여러 대도 가능합니다.

읽기/쓰기 분리는 읽기 성능을 크게 높이고 쓰기 성능은 소폭 높일 수 있습니다. 따라서 읽기/쓰기 분리는 단일 머신에 읽기 요청이 많은 상황에 더 적합합니다.

![읽기/쓰기 분리 개념도](https://oss.javaguide.cn/github/javaguide/high-performance/read-and-write-separation-and-library-subtable/read-and-write-separation.png)

샤딩(분산 데이터베이스와 테이블 분할)은 데이터베이스와 테이블의 데이터량이 너무 커서 데이터베이스 성능이 계속 떨어지는 문제를 해결하기 위한 것입니다.

자주 쓰는 샤딩 도구로는 sharding-jdbc(당당), TSharding(모구제), MyCAT(Cobar 기반), Cobar(알리바바) 등이 있습니다. sharding-jdbc를 권장합니다. sharding-jdbc는 경량 Java 프레임워크로 jar 패키지 형태로 서비스를 제공하므로 별도의 운영 작업이 필요 없고 호환성도 좋기 때문입니다.

![샤딩](https://oss.javaguide.cn/java-guide-blog/662ea3bda90061d0b40177e3a46fefc3.jpg)

요즘은 많은 회사가 TiDB 같은 분산 관계형 데이터베이스를 사용해 직접 샤딩할 필요가 없으므로, 읽기/쓰기 분리와 샤딩의 주요 개념과 원리만 알면 되고 실습에 시간을 많이 들일 필요는 없습니다. 제가 쓴 [읽기/쓰기 분리 & 샤딩 자주 묻는 질문 정리](https://javaguide.cn/high-performance/read-and-write-separation-and-library-subtable.html)를 읽어 보시길 권합니다.

### 로드 밸런싱

로드 밸런싱 시스템은 보통 사용자 요청 처리 같은 작업을 여러 서버에 분배해 처리함으로써 웹사이트, 애플리케이션, 데이터베이스의 성능과 신뢰성을 높이는 데 쓰입니다.

개발하면서 접하는 로드 밸런싱은 크게 **서버 측 로드 밸런싱**과 **클라이언트 측 로드 밸런싱** 두 가지로 나눌 수 있습니다. 서버 측 로드 밸런싱은 하드웨어(F5, A10, Array 등)나 소프트웨어(LVS, Nginx, HAproxy 등)로 구현할 수 있습니다. Java 분야의 주류 마이크로서비스 프레임워크인 Dubbo와 Spring Cloud 등은 바로 쓸 수 있는 클라이언트 측 로드 밸런싱 구현을 내장하고 있습니다. Dubbo는 로드 밸런싱 기능이 기본으로 포함되어 있고, Spring Cloud는 컴포넌트 형태로 로드 밸런싱을 구현하는 선택 사항이며 주로 쓰이는 것은 Spring Cloud Load Balancer(공식, 권장)와 Ribbon(Netflix, 사용 중단)입니다.

개인적으로는 Nginx와 Spring Cloud Load Balancer를 학습하길 권합니다.

로드 밸런싱의 주요 개념, 알고리즘, 기술 방안은 이 글을 보세요: [로드 밸런싱 자주 묻는 질문 정리](https://javaguide.cn/high-performance/load-balancing.html).

## 고가용성 (심화)

고가용성은 시스템이 대부분의 시간 동안 사용 가능하며 서비스를 제공할 수 있다는 뜻입니다. 고가용성이란 하드웨어 장애가 발생하거나 시스템을 업그레이드하는 중에도 서비스를 계속 사용할 수 있다는 의미입니다.

### Rate Limiting & 서비스 저하 & Circuit Breaker

Rate Limiting(요청 제한)은 사용자 접근 압력의 관점에서 시스템 장애에 대응하는 방법입니다. 서버 측 인터페이스가 요청을 받는 빈도를 제한해 서비스가 다운되는 것을 막습니다. 예를 들어 특정 인터페이스의 요청을 초당 100개로 제한하고, 제한을 넘는 요청은 처리를 포기하거나 큐에 넣어 대기시킵니다. Rate Limiting은 갑작스러운 요청 폭주에 효과적으로 대응할 수 있습니다.

서비스 Rate Limiting에 대한 소개는 제가 쓴 [서비스 Rate Limiting 상세 설명](https://javaguide.cn/high-availability/limit-request.html)을 읽어 보시길 권합니다. 일반적인 Rate Limiting 알고리즘과 단일 머신 및 분산 Rate Limiting 기술 방안을 소개합니다.

서비스 저하(Fallback)는 시스템 기능의 우선순위 관점에서 시스템 장애에 대응하는 방법입니다. 서버 부하가 급증할 때 현재 비즈니스 상황과 트래픽에 따라 일부 서비스와 페이지를 전략적으로 저하시켜 서버 자원을 확보하고 핵심 작업이 정상 동작하도록 하는 것을 말합니다.

Circuit Breaker와 서비스 저하는 혼동하기 쉬운 개념이지만 의미가 서로 다릅니다. 서비스 저하의 목적은 시스템 자체의 장애에 대응하는 것이고, Circuit Breaker의 목적은 현재 시스템이 의존하는 외부 시스템이나 서드파티 시스템의 장애에 대응하는 것입니다.

Netflix가 오픈 소스로 공개한 [Hystrix](https://github.com/Netflix/Hystrix "Hystrix")와 알리바바가 오픈 소스로 공개한 [Sentinel](https://github.com/alibaba/Sentinel "Sentinel") 모두 Rate Limiting, 서비스 저하, Circuit Breaker를 구현할 수 있습니다. 다만 Hystrix는 이미 유지보수가 중단되었으므로 더 강력한 Sentinel을 사용하길 권합니다. 또한 Sentinel Wiki에는 자주 쓰는 Rate Limiting 및 서비스 저하 컴포넌트를 비교한 내용이 있으니 관심 있다면 보세요. 바로가기: [자주 쓰는 Rate Limiting 및 서비스 저하 컴포넌트 비교](https://github.com/alibaba/Sentinel/wiki/常用限流降级组件对比).

[Sentinel Wiki에는 Hystrix와의 차이가 이미 자세히 설명되어 있으니](https://github.com/alibaba/Sentinel/wiki/Sentinel-与-Hystrix-的对比) 한번 보세요.

Sentinel을 학습할 때는 공식 문서를 꼭 보셔야 합니다: <https://sentinelguard.io/zh-cn/docs/introduction.html>.

그 밖에 괜찮다고 생각하는 학습 자료를 더 추천합니다.

- [알리바바 Rate Limiting 신기 Sentinel 목숨을 건 연쇄 17문? - 뿌차이 천머우](https://mp.weixin.qq.com/s/w8lhJfhLdh7POpPw2MyPwA) (중국어 글)
- [Sentinel은 왜 이렇게 강력할까, 뒤의 구현 원리를 파헤쳐 봤다 - 싼유의 Java 일지](https://mp.weixin.qq.com/s/FewOTrevjiCfooVIVwo4Xg) (중국어 글)
- [Sentinel 흐름 제어 슬라이딩 윈도 알고리즘 설계 - 라오저우의 아키텍처 이야기](https://mp.weixin.qq.com/s/Q3C3DxtCJvTE5CCl3EWF9w) (중국어 글)

### 대기열

일종의 색다른 Rate Limiting으로, 현실 세계의 줄서기에 비유할 수 있습니다. 리그 오브 레전드를 해 본 분이라면 알겠지만, 이벤트가 있을 때마다 한바탕 대기열을 거쳐야 게임에 들어갈 수 있습니다.

대기열을 구현하는 방법은 여러 가지입니다. 예를 들어 메시지 큐나 JDK의 각종 블로킹 큐를 활용할 수 있습니다.

### 클러스터

같은 서비스를 여러 개 배포해 단일 장애 지점(SPOF)을 피합니다.

### 타임아웃과 재시도 메커니즘

**사용자의 요청이 일정 시간이 지나도 응답을 받지 못하면 이번 요청을 종료하고 예외를 던집니다.** 타임아웃을 설정하지 않으면 요청 응답 속도가 느려지고, 심하면 요청이 쌓여 시스템이 더 이상 요청을 처리하지 못하게 될 수 있습니다.

또한 재시도 횟수는 보통 3회로 설정합니다. 그 이상 재시도해도 이득이 없고 오히려 서버 부담만 키웁니다(일부 상황에서는 실패 재시도 메커니즘이 적합하지 않을 수 있습니다).

## 클라우드 네이티브 (선택)

> **참고**: 클라우드 네이티브 개발은 요구되는 역량 수준이 높고, Java 백엔드 직무에서도 보통 클라우드 네이티브 개발 기술을 요구하지 않습니다. 따라서 클라우드 네이티브 개발에 관심이 없거나 잘 모르는 분께는 이 부분의 학습을 권하지 않으며, 건너뛰어도 됩니다.

클라우드 네이티브는 클라우드에서 애플리케이션을 구축하고 실행하기 위한 완전한 기술 체계와 방법론입니다. 여기서의 기술 체계와 방법론은 현재로서는 마이크로서비스 + DevOps + 지속적 전달 + 컨테이너화를 가리킵니다.

점점 더 많은 프로그래밍 언어와 프레임워크가 클라우드 네이티브를 수용하고 있습니다. 예를 들어 Spring은 클라우드 네이티브 지향 기술인 Spring Native를 내놓았고, RedHat은 Java 클라우드 네이티브 서비스 프레임워크 Quarkus를 오픈 소스로 공개했습니다.

클라우드 네이티브 분야에 관심이 있다면 아래 기술에 중점을 두길 권합니다.

1. 마이크로서비스: SpringCloud나 SpringCloud Alibaba는 사실 배울 필요가 없습니다. 클라우드 네이티브 환경에서는 보통 뒤에서 언급하는 Kubernetes를 기반으로 마이크로서비스를 구축합니다.
2. 게이트웨이: 게이트웨이는 마이크로서비스 아키텍처 전체의 트래픽 진입점으로, 인증/인가, 요청 분배, Rate Limiting, API 관리, 로드 밸런싱 등을 담당하는 마이크로서비스 아키텍처의 매우 중요한 컴포넌트입니다. 그래서 여기서 게이트웨이를 따로 떼어 언급합니다.
3. 로그와 모니터링/경보: Metrics(이를 통해 Grafana에서 직관적인 각종 대시보드를 그려 시스템의 동작 상태를 더 전면적으로 파악할 수 있습니다), Trace(이를 통해 시스템 호출의 전체 모습을 구성할 수 있습니다), Logs(필요한 로그 기록).
4. 컨테이너: 컨테이너 기술은 클라우드 네이티브 발전의 초석이며, Docker를 필두로 한 컨테이너 도구는 "한 번 빌드하면 어디서나 실행"이라는 구호를 내세웠습니다.
5. Kubernetes: K8s는 클라우드 네이티브 시대의 운영 체제라고 불리며, 클라우드 네이티브 애플리케이션의 장점은 K8s가 제공하는 기능과 밀접하게 관련됩니다.
6. DevOps: DevOps는 애플리케이션의 전체 생명주기(개발, 테스트, 운영)를 자동으로 관리해 더 빠르고, 더 높은 품질로, 더 자주, 더 안정적으로 소프트웨어를 전달하는 방법에 관심을 둡니다. DevOps 팀은 보통 마이크로서비스 아키텍처로 애플리케이션을 구축하고, 지속적 통합과 지속적 배포(CI/CD)를 활용해 DevOps를 실행합니다.
7. ServiceMesh: Service Mesh는 개발 작업을 단순화하기 위해 따로 추상화한 계층으로 볼 수 있으며, 보통 투명한 계층으로 기존 분산 애플리케이션에 붙습니다.
8. ……

이 중 가장 중요한 것은 Kubernetes입니다. 프로젝트를 한다면 Kubernetes 관련 프로젝트를 우선 고려하길 권합니다.

예전에 클라우드 네이티브를 소개하는 글을 쓴 적이 있으니 한번 보세요: [클라우드 네이티브 시대, 개발자는 어떤 역량을 갖춰야 할까?](https://mp.weixin.qq.com/s/ZVbwNnvRwXxQqk7A-OA27g) (중국어 글).

또한 이 글도 추천합니다: [2024년 클라우드 네이티브 아키텍처에는 어떤 기술 스택이 필요한가](https://crossoverjie.top/2024/04/11/ob/2024-cloud-native/) (중국어 글).

## AI 애플리케이션 개발 (확장 로드맵)

AI는 이미 Java 백엔드 역량 체계의 일부가 되었지만, 처음부터 Java 주 학습 경로에 억지로 끼워 넣어 배우는 것은 권하지 않습니다. 더 안정적인 순서는 먼저 Java 기초, Spring, 데이터베이스, 캐시, 분산, 프로젝트 실전을 탄탄히 다진 뒤 아래 로드맵을 따라 AI 애플리케이션 개발을 체계적으로 보충하는 것입니다.

- [Java/Go 개발자를 위한 AI 애플리케이션 개발 및 Agent 학습 로드맵 (2026 최신판)](roadmap--java-to-ai-roadmap.md): 백엔드 개발자를 대상으로 대규모 언어 모델 기초, LLM API, Prompt, RAG, Agent, 엔지니어링, 프로젝트 실전으로 나누어 학습 경로를 구성했습니다.
- [백엔드 개발자의 AI Agent 전환 학습 조언 (2026 최신판)](roadmap--backend-to-ai-agent-roadmap.md): AI로 전환해야 할지, Java AI와 Python AI 중 무엇을 고를지, 어떤 직무에 지원할 수 있을지 확신이 없다면 이 글을 먼저 보세요.
- [AI 애플리케이션 개발 지식 체계](ai--README.md): 학습 로드맵 이외의 체계적인 글 입구로, 대규모 언어 모델 기초, Agent, RAG, MCP, Prompt 엔지니어링, 평가, AI 시스템 설계를 다룹니다.
- [AI 코딩 실천 가이드](ai-coding--README.md): 일상 코딩 효율을 높이는 로드맵으로, Claude Code, Codex, AI IDE, CLI Agent, 컨텍스트 관리, AI 보조 개발 워크플로를 중점적으로 다룹니다.

Java 백엔드 면접만 준비한다면 AI 부분은 우선 기본 개념만 알아 두어도 됩니다. 목표가 AI 애플리케이션 개발이나 Agent 엔지니어라면 위의 AI 애플리케이션 개발 학습 로드맵을 따라 바로 진행하길 권합니다.

## 정리

매우 상세한 학습 로드맵입니다. 위 내용을 모두 배우고 나면 꽤 좋은 직장을 구하는 것이 비교적 쉬워집니다.

또한 위에서도 말씀드렸듯이, 내용이 많아서 다 못 배울 것 같거나 작은 회사의 개발 직무만 목표로 한다면 Java 기초, 데이터베이스, 주요 프레임워크, 주요 도구에 집중하길 권합니다.

JVM, 분산, 고동시성, 고가용성, 마이크로서비스 같은 지식 포인트는 대기업에 가고 싶거나 취업 시장에서 더 경쟁력을 갖추고 싶다면 시간을 더 들여 학습해야 합니다.

요즘 면접은 경쟁이 치열해서 좋은 직장을 구하려면 더 많이 배우고 더 많이 연습해야 합니다. 지금 배우는 지식 중 상당수는 입사한 뒤에는 쓸 일이 없을 수도 있습니다. 하지만 면접의 선별 과정에서는 이런 내용을 알아야 합니다. 한 자리를 두고 많은 사람이 경쟁하다 보니, 선별 효과를 내기 위해 면접 난이도가 대체로 높아지기 때문입니다. 이것이 바로 "면접에서는 로켓을 만들고, 입사하면 나사를 조인다"라는 말의 의미입니다.
