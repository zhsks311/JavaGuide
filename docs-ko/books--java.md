---
title: Java 필독 고전 도서
description: Java 프로그래머 필독서 추천입니다. Java 기초, 동시성 프로그래밍, JVM, Spring/SpringBoot 프레임워크, Netty 네트워크 프로그래밍, 성능 튜닝 등의 고전 도서를 엄선했습니다.
category: 컴퓨터 도서
icon: "mdi:language-java"
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/books/java.md

## Java 기초

**[『Head First Java』](https://book.douban.com/subject/2000732/)**

![『Head First Java』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424103035793.png)

『Head First Java』는 내용이 가볍고 재미있어서, 제가 프로그래밍을 배우던 초기에 가장 좋아했던 몇 권 중 하나라고 할 수 있습니다. 동시에 제 Java 입문서이기도 합니다. Java를 배우던 초기에 이 책의 도움 덕분에 비로소 Java 언어의 문턱을 넘을 수 있었습니다.

제가 Java 분야에서 꾸준히 버틸 수 있었던 데에는 이 책의 공이 크다고 생각합니다. 제 주변의 많은 친구도 Java 학습 초기에 이 책을 보았습니다.

많은 분이 이렇게 물을 것입니다. **이 책은 프로그래밍 초보자가 읽기에 적합한가요?**

저는 "Head First" 시리즈이니만큼 프로그래밍 초보자가 읽기에 꽤 적합하다고 생각합니다.

**[『Java 핵심 기술 1권 + 2권』(Core Java Volume I + II, 중국어판)](https://book.douban.com/subject/34898994/)**

![『Java 핵심 기술 1권』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424101217849.png)

이 두 권도 매우 좋습니다. 다만 내용이 많아서 전부 읽으려면 시간이 꽤 걸립니다. 저는 지금 이 두 권을 레퍼런스 도서로 사용하고 있습니다. 예를 들어 평소 글을 쓰다가 Java 기초와 관련된 문제를 만나면 이 두 권을 자주 찾아봅니다!

저는 대학 시절에 두 권을 사서 기숙사에 두고 틈날 때마다 넘겨 보았습니다. Java 기초를 어느 정도 익힌 뒤에 읽기를 권합니다. 꽤 깊이 있고 포괄적으로 소개하므로 매우 추천합니다.

**[『Java 프로그래밍 사상』(Thinking in Java, 중국어판)](https://book.douban.com/subject/2130190/)**

![『Java 프로그래밍 사상』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424103124893.png)

또한 이 책의 저자가 작년에 [『On Java』(중국어판)](https://book.douban.com/subject/35751619/)를 새로 출간했는데, 저는 이쪽을 더 추천합니다. 내용이 더 최신이며 Java의 장기 지원 버전(LTS) 3개(Java 8, 11, 17)를 소개합니다.

![](https://oss.javaguide.cn/github/javaguide/books/on-java/6171657600353_.pic_hd.jpg)

결국 이 책은 시중에서 Java의 장기 지원 버전 3개(Java 8, 11, 17)를 소개한 유일한 기술 서적입니다.

**[『Java 8 인 액션』(Java 8 in Action, 중국어판)](https://book.douban.com/subject/26772632/)**

![『Java 8 인 액션』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424103202625.png)

Java 8은 이정표와 같은 버전이며, 지금도 일반 기업에서는 Java 8을 가장 많이 사용합니다. Lambda, Stream API 같은 Java 8의 새로운 기능을 익혀 두는 것은 꽤 필요합니다. 이 분야에서는 **[『Java 8 인 액션』](https://book.douban.com/subject/26772632/)** 을 추천합니다.

**[『Java 프로그래밍의 논리』(중국어 도서)](https://book.douban.com/subject/30133440/)**

![『Java 프로그래밍의 논리』](https://oss.javaguide.cn/github/javaguide/books/image-20230721153650488.png)

매우 눈에 띄지 않는 좋은 책으로, 입문서에 비해 내용이 더 깊이 있습니다. 초보자에게 적합하고, Java 기초 지식을 복습하는 데에도 적합합니다.

## Java 동시성

**[『Java 동시성 프로그래밍의 미학』(중국어 도서)](https://book.douban.com/subject/30351286/)**

![『Java 동시성 프로그래밍의 미학』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424112413660.png)

이 책은 Java 멀티스레드를 배우는 데 매우 적합하며, 설명이 아주 쉽고 이해하기 편합니다. 저자는 동시성 프로그래밍의 기초부터 실전까지 막힘없이 풀어냅니다.

또한 이 책의 저자 자둬는 온라인에 다양한 기술 글을 자주 올립니다. 이 책도 자둬 님이 멀티스레드 분야에서 오랜 세월 쌓아 온 내공의 결과물일 것입니다! 책의 내용은 대부분 코드와 함께 설명되어 있어 설득력이 매우 높습니다!

**[『실전 Java 고동시성 프로그램 설계』(중국어 도서)](https://book.douban.com/subject/30358019/)**

![『실전 Java 고동시성 프로그램 설계』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424112554830.png)

제가 두 번째로 추천하는 책으로, 멀티스레드 입문/심화서로 보기에 적합합니다. 이 책도 이론과 실전을 결합했고, 각 지식 포인트의 설명이 비교적 쉽고 이해하기 편하며, 전체 구조도 꽤 명확합니다.

**[『쉽게 배우는 Java 멀티스레드』(중국어 도서)](https://github.com/RedSpider1/concurrent)**

![『쉽게 배우는 Java 멀티스레드』 온라인 읽기](https://oss.javaguide.cn/github/javaguide/books/image-20220424112927759.png)

이 오픈소스 도서는 대형 IT 기업의 몇몇 고수가 공개한 것입니다. 저자들은 『쉽게 배우는 Java 멀티스레드』를 잘 쓰기 위해 Java 멀티스레드 관련 책과 블로그를 대량으로 읽었고, 여기에 자신들의 경험 정리, Demo 예제, 소스 코드 분석을 더해 마침내 이 책을 완성했습니다.

이 책의 품질도 매우 탄탄합니다! 저자분들께 박수를 보냅니다! 이 책은 통일된 편집 규칙과 문체, 명확한 표현과 논리를 갖추고 있습니다. 또한 각 글의 초고가 완성되면 저자들이 서로 교정을 보고, 메인 브랜치에 병합할 때 모든 구성원이 다시 교정하며, 마지막에는 전체를 세 번 더 수정했습니다.

온라인 읽기: <https://redspider.gitbook.io/concurrent/>.

**[『Java 동시성 구현 원리: JDK 소스 코드 분석』(중국어 도서)](https://book.douban.com/subject/35013531/)**

![『Java 동시성 구현 원리: JDK 소스 코드 분석』-Douban](https://oss.javaguide.cn/github/javaguide/books/0b1b046af81f4c94a03e292e66dd6f7d.png)

이 책은 Java Concurrent 패키지의 비교적 중요한 소스 코드를 설명하며, JMM, happens-before, CAS 등 중요한 동시성 지식도 함께 소개합니다.

Java 동시성을 깊이 연구하고 싶은 분이든 면접을 준비하는 분이든 이 책을 볼 만합니다.

## JVM

**[『JVM 밑바닥까지 파헤치기』(중국어 도서)](https://book.douban.com/subject/34907497/)**

![『JVM 밑바닥까지 파헤치기』-Douban](https://oss.javaguide.cn/github/javaguide/books/20210710104655705.png)

이 책은 한 문장으로 표현할 수 있습니다. **중국 도서 중 전투기 같은 책, 정말로 훌륭합니다!** (이런 양질의 책이 중국에서 더 많이 나오기를 진심으로 바랍니다! 파이팅! 💪)

이 책의 제3판은 2019년 말에 나왔으며, ZGC 등 차세대 GC의 원리 분석처럼 실속 있는 내용이 많이 추가되었습니다. 현재 Douban에서 9.5라는 높은 평점을 받고 있습니다. 대단한지는 굳이 더 말하지 않겠습니다!

면접을 준비하든 Java 분야에서 더 깊이 배우고 싶든 이 책은 빼놓을 수 없습니다. 이 책은 읽기만 해서는 안 되고 여러 번 읽어야 합니다. 알짜 내용만 담겨 있습니다. 책에는 직접 실습해 봐야 하는 부분도 있는데, 따라서 실습해 보시길 권합니다.

비슷한 책으로 **[『실전 Java 가상 머신』(중국어 도서)](https://book.douban.com/subject/26354292/)**, **[『가상 머신 설계와 구현: JVM을 예로』(중국어 도서)](https://book.douban.com/subject/34935105/)** 가 있으며, 두 권 모두 매우 훌륭합니다!

![『실전 Java 가상 머신』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113158144.png)

![『가상 머신 설계와 구현: JVM을 예로』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113210153.png)

실전에 관심이 많아 간단한 JVM을 직접 만들어 보고 싶다면 **[『직접 만드는 Java 가상 머신』(중국어 도서)](https://book.douban.com/subject/26802084/)** 를 볼 수 있습니다.

![『직접 만드는 Java 가상 머신』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113445246.png)

책의 코드는 Go 언어로 구현되어 있으니, 원리를 이해한 뒤에는 Java 언어로 따라서 하나 작성해 보면 연습도 됩니다! 아직 Java로 혼자 따라 작성할 능력이 없다면, 온라인에서 Java 버전 구현을 많이 찾을 수 있습니다. 예를 들어 [『zachaxy의 직접 만드는 JVM 시리즈』(중국어 글)](https://zachaxy.github.io/tags/JVM/)가 있습니다.

이 책은 현재 Douban에서 평점이 8.2인데, 저는 개인적으로 장슈훙 선생님이 꽤 잘 쓰셨다고 생각하며 이 책은 더 높은 평점을 받을 만하다고 생각합니다.

또한 R 선생님(RednaxelaFX)이 Douban에 올린 [『겉에서 속까지 JVM 구현 배우기』(중국어 글)](https://www.douban.com/doulist/2545443/)에서도 괜찮은 JVM 관련 도서를 많이 추천했으니 한번 보시길 추천합니다.

## 자주 쓰는 도구

매우 중요합니다! 매우 중요합니다! 특히 Git과 Docker가 그렇습니다.

- **IDEA**: 기본 조작과 자주 쓰는 단축키에 익숙해지세요. 관련 자료: [『IntelliJ IDEA 중국어 간체 주제별 튜토리얼』(중국어 자료)](https://github.com/judasn/IntelliJ-IDEA-Tutorial) .
- **Maven**: 자주 쓰는 프레임워크를 배우기 전에 며칠 시간을 들여 **Maven** 사용법을 미리 익혀 두는 것을 강력히 권합니다. (Jar 파일을 여기저기서 찾고 다운로드하는 것은 정말 번거롭고 시간이 많이 드는 일인데, Maven을 쓰면 많은 수고를 덜 수 있습니다.) 관련 글: [Maven 핵심 개념 정리(중국어 글)](https://javaguide.cn/tools/maven/maven-core-concepts.html).
- **Git**: 기본적인 Git 기술도 필수입니다. 학습 과정에서 자신의 코드를 Github에 올려 보세요. 관련 글: [Git 핵심 개념 정리(중국어 글)](https://javaguide.cn/tools/git/git-intro.html).
- **Docker**: 학습에 필요한 MySQL 같은 소프트웨어를 Docker로 설치하는 법을 익히면 훨씬 편리하고 많은 시간을 절약할 수 있습니다. 관련 자료: [『Docker - 입문에서 실전까지』(중국어 도서)](https://yeasy.gitbook.io/docker_practice/) .

이런 도구 외에도 GitHub 사용법은 꼭 이해해 두시길 강력히 권합니다. GitHub를 사용하는 몇 가지 작은 팁은 [Github 실용 팁 정리(중국어 글)](https://javaguide.cn/tools/git/github-tips.html) 글을 참고하세요.

## 자주 쓰는 프레임워크

프레임워크 부분은 공식 문서나 블로그를 찾아서 보시길 권합니다.

### Spring/SpringBoot

**Spring과 SpringBoot는 정말 중요합니다!**

AOP와 IOC 두 개념은 반드시 이해해야 합니다. Spring에서 bean의 스코프와 생명주기, SpringMVC 동작 원리 상세 설명 등의 지식 포인트는 모두 매우 중요하니 꼭 이해하세요.

기업에서 Java 백엔드를 한다면 SpringBoot 없이는 불가능하며, 이는 필수 기술입니다! 꼭 꼭 꼭 잘 배우세요!

SpringBoot와 몇 가지 자주 쓰는 기술의 통합 방법도 알아야 합니다. 예를 들어 SpringBoot와 MyBatis, ElasticSearch, SpringSecurity, Redis 등의 통합이 있습니다.

아래는 추천할 만한 책/칼럼입니다.

**[『Spring 인 액션』(Spring in Action, 중국어판)](https://book.douban.com/subject/34949443/)**

![『Spring 인 액션』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113512453.png)

입문서로 읽는 것은 권하지 않으며, 입문은 중국 저자의 책이나 영상으로 하는 것이 좋습니다. 이 책의 위상은 Spring에 대한 개요서에 해당하며, 기본 개념의 소개와 예제만 있고 Spring의 여러 측면을 다루지만 깊이는 부족합니다. 저자가 마지막 페이지에 쓴 것처럼 "Spring 학습은 이제 막 시작일 뿐"입니다.

**[『Pro Spring 5』(Spring 5 고급 프로그래밍, 중국어판)](https://book.douban.com/subject/30452637/)**

![](https://oss.javaguide.cn/github/javaguide/books/20210328171223638.png)

Spring 5의 새로운 기능을 비교적 자세히 소개하지만 좋다고 하기는 어렵습니다. 또한 책 전체의 번역이 다소 어색한 느낌이 있고 약간 지루합니다. 책 분량이 많아서 저는 보통 레퍼런스 도서로 참고합니다.

**[『Spring Boot 프로그래밍 사상(핵심편)』(중국어 도서)](https://book.douban.com/subject/33390560/)**

![『Spring Boot 프로그래밍 사상(핵심편)』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113546513.png)

_조금 장황하지만 원리 소개는 비교적 분명합니다._

SpringBoot 해설서로, 초보자에게는 적합하지 않습니다. 저는 작년에 구입했는데 지금까지 몇 장만 읽고 그 뒤로는 읽지 못했습니다. 책이 매우 두껍고 많은 지식 포인트의 설명이 지나치게 장황하고 늘어지는 느낌이지만, SpringBoot 내부 원리에 대한 설명만큼은 여전히 분명합니다.

**[『Spring Boot 실전』(Spring Boot in Action, 중국어판)](https://book.douban.com/subject/26857423/)**

![『Spring Boot 실전』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113614768.png)

비교적 평범한 책으로, 가볍게 한번 볼 만합니다.

### MyBatis

MyBatis는 중국에서 꽤 많이 쓰이지만, 제 의견으로는 여기에 너무 많은 시간을 쓸 필요는 없습니다. 물론 MyBatis의 소스 코드는 여전히 배울 가치가 큽니다. 좋은 코딩 실천 사례가 많이 있기 때문입니다. 여기서는 MyBatis 소스 코드를 설명하는 책 두 권을 추천합니다.

**[『직접 구현하는 MyBatis: 점진적 소스 코드 실습』(중국어 도서)](https://book.douban.com/subject/36243250/)**

![『직접 구현하는 MyBatis: 점진적 소스 코드 실습』](https://oss.javaguide.cn/github/javaguide/books/image-20230724123402784.png)

제 좋은 친구 샤오푸거가 출간한 책입니다. 이 책은 실습을 핵심으로 하며, MyBatis 소스 코드의 복잡한 내용을 덜어 내고 MyBatis의 핵심 로직에 집중하여 코드 구현 과정을 단순화하고, 점진적인 개발 방식으로 MyBatis의 핵심 기능을 단계적으로 구현합니다.

이 책의 예제 프로젝트 저장소 주소: <https://github.com/fuzhengwei/small-mybatis> .

**[『범용 소스 코드 읽기 지침서 - MyBatis 소스 코드 상세 해설』(중국어 도서)](https://book.douban.com/subject/35138963/)**

![『범용 소스 코드 읽기 지침서 - MyBatis 소스 코드 상세 해설』](https://oss.javaguide.cn/github/javaguide/books/image-20230724123416741.png)

이 책은 MyBatis 오픈소스 코드를 통해 소스 코드를 읽는 절차와 방법을 설명합니다! MyBatis 소스 코드의 300여 개 클래스를 배경 지식, 구성 방식, 논리 구조, 구현 세부 사항까지 상세히 분석합니다.

이 책의 예제 저장소 주소: <https://github.com/yeecode/MyBatisDemo> .

### Netty

**[『Netty 인 액션』(Netty in Action, 중국어판)](https://book.douban.com/subject/27038538/)**

![『Netty 인 액션』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113715369.png)

이 책은 Netty 입문용으로 볼 수 있으며, 내용이 BIO에서 시작해 NIO를 거쳐, 이후 왜 Netty가 있는지, Netty가 왜 쓸 만한지, 그리고 Netty의 중요한 지식 포인트를 자세히 소개합니다.

이 책은 Netty의 중요한 지식 포인트를 거의 모두 소개하며, 대부분 실전 방식으로 설명합니다.

**[『Netty 심화의 길: 사례로 배우는 Netty』(중국어 도서)](https://book.douban.com/subject/30381214/)**

![『Netty 심화의 길: 사례로 배우는 Netty』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113747345.png)

내용은 모두 메모리 누수 같은 Netty 사용 실전 사례에 관한 것입니다. Netty 입문은 완전히 마쳤다고 생각하고 Netty를 더 깊이 익히고 싶다면 이 책을 추천합니다.

**[『번개맨과 함께 배우는 Netty: Netty 실시간 채팅 실전과 내부 원리』(중국어 도서)](https://book.douban.com/subject/35752082/)**

![](https://oss.javaguide.cn/github/javaguide/open-source-project/image-20220503085034268.png)

2022년 3월에 출간된 책입니다. 상·하 두 편으로 나뉘며, 상편은 실시간 채팅 시스템 실전 사례로 Netty 입문을 이끌고, 하편은 Netty 소스 코드 분석을 통해 Netty의 비교적 중요한 내부 원리를 이해하게 해 줍니다.

## 성능 튜닝

**[『Java 성능 권위 가이드』(Java Performance: The Definitive Guide, 중국어판)](https://book.douban.com/subject/26740520/)**

![『Java 성능 권위 가이드』-Douban](https://oss.javaguide.cn/github/javaguide/books/image-20220424113809644.png)

_Java 성능 최적화 분야의 좋은 책이 더 많아지기를 바랍니다!_

O'Reilly 계열 책으로 성능 튜닝 입문서이며, 저는 성능 튜닝이 모든 Java 종사자에게 필수 지식이라고 생각합니다.

이 책이 소개하는 실전 내용은 매우 좋으며, 특히 JVM 튜닝이 그렇습니다. 단점도 비교적 뚜렷한데 내용이 조금 오래되었다는 점입니다. 시중에 이런 책은 드뭅니다. 이 책은 초보자에게는 적합하지 않으며 Java 언어를 어느 정도 익힌 뒤에 보시길 권합니다. 또한 읽기 전에 저우즈밍 선생님의 『JVM 밑바닥까지 파헤치기』를 먼저 읽어 보는 것이 좋습니다.

## 웹사이트 아키텍처

『대형 웹사이트 기술 아키텍처: 핵심 원리와 사례 분석』, 『억 단위 트래픽 웹사이트 아키텍처 핵심 기술』, 『아키텍처 수련의 길: 억 단위 게이트웨이, 플랫폼 개방, 분산, 마이크로서비스, 내결함성 등 핵심 기술 수련 실전』 등 웹사이트 아키텍처 관련 책을 많이 보았습니다.

지금 제가 추천할 만하다고 생각하는 것은 리윈화 선생님의 **[『제로부터 배우는 아키텍처』(중국어 도서)](https://book.douban.com/subject/30335935/)** 와 위춘룽 선생님의 **[『소프트웨어 아키텍처 설계: 대형 웹사이트 기술 아키텍처와 비즈니스 아키텍처 융합의 길』(중국어 도서)](https://book.douban.com/subject/30443578/ "『소프트웨어 아키텍처 설계: 대형 웹사이트 기술 아키텍처와 비즈니스 아키텍처 융합의 길』")** 뿐입니다.

![](https://oss.javaguide.cn/github/javaguide/books/20210412224443177.png)

『제로부터 배우는 아키텍처』에는 대응하는 Geek Time 칼럼 『제로부터 배우는 아키텍처』가 있으며, 책의 많은 내용이 그 칼럼에서 나온 것이므로 둘 중 하나만 구입하면 됩니다. 저는 아주 일부만 보았는데 내용이 꽤 포괄적이고, 아키텍처를 어떻게 하는지를 진짜로 다루는 책입니다.

![](https://oss.javaguide.cn/github/javaguide/books/20210412232441459.png)

트랜잭션과 락, 분산(CAP, 분산 트랜잭션 등), 고동시성, 고가용성은 『소프트웨어 아키텍처 설계: 대형 웹사이트 기술 아키텍처와 비즈니스 아키텍처 융합의 길』에서 모두 다룹니다.
