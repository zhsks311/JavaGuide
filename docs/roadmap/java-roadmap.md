---
title: Java 백엔드 학습 로드맵 (2026 최신판)
description: 초보자와 면접을 준비하는 Java 백엔드 개발자를 위해 Java 기초, 데이터베이스, 주요 프레임워크, 개발 도구의 학습 순서를 소개하고, 동시성, JVM, 분산, 마이크로서비스 등 심화 학습 자료를 추천합니다.
category: 학습 로드맵
head:
  - - meta
    - name: keywords
      content: Java 학습 로드맵,Java 백엔드 학습 로드맵,2026 Java 학습 로드맵,Java 백엔드,Java 면접,Spring Boot,MySQL,Redis,JVM,Java 동시성,분산,마이크로서비스,AI 애플리케이션 개발
---

<!-- markdownlint-configure-file { "MD033": { "allowed_elements": ["span"] } } -->

이 글은 제가 추천하는 Java 백엔드 학습 자료를 지식 항목별로 정리한 것입니다. 도서, 영상 강의, 그리고 JavaGuide의 관련 글과 면접 질문을 포함합니다.

## Java 백엔드 학습 로드맵 개요

완전 처음 시작한다면 먼저 [Java 기초와 컬렉션](#java-기초)을 배우고, 이어서 [MySQL](#mysql)과 JDBC를 배운 다음, [Spring Boot](#주요-프레임워크)와 [MyBatis](#mybatis)를 배우시길 권합니다. **동시성과 JVM을 다 배운 뒤에야 프로젝트를 시작할 필요는 없습니다.**

[IDEA](#idea), [Git](#git), [Maven](#maven) 같은 도구는 코드를 쓰다 보면 자연스럽게 쓰게 되므로 쓰면서 배우면 됩니다. 프로젝트를 배포할 때가 되면 [Linux](#linux)와 [Docker](#docker)를 익히는 데 시간을 조금 들이세요.

이미 프로젝트 경험이 있고 취업을 준비하는 분이라면 [Java 동시성](./java-roadmap.md#java-동시성-심화), [JVM](./java-roadmap.md#jvm-심화), MySQL 인덱스와 트랜잭션, [Redis](#redis)를 중점적으로 복습하시길 권합니다. 마이크로서비스, 메시지 큐, 샤딩(분할 저장)은 프로젝트와 목표 직무의 요구 사항에 맞춰 골라서 배우면 됩니다.

아래 그림은 Java 백엔드 개발과 관련된 주요 지식 포인트를 정리한 것으로, 빠진 부분을 점검하는 데 활용할 수 있습니다.

![Java 백엔드 학습 로드맵 개요](../images/oss/github/javaguide/interview-preparation/java-learning-route/java-learning-route-2024.png)

네트워크, 운영체제, 자료구조와 알고리즘도 틈틈이 학습해야 하며, 프로젝트에서 부딪힌 문제와 함께 [컴퓨터 기초 도서 추천](../books/korean/cs-basics.md)을 참고하면 좋습니다. 학습 방법과 기술 성장에 관해서는 다음 글들을 따로 추천합니다.

- [프로그래머가 새로운 기술을 빠르게 배우는 방법](../high-quality-technical-articles/advanced-programmer/programmer-quickly-learn-new-technology.md)
- [프로그래머의 기술 성장 전략](../high-quality-technical-articles/advanced-programmer/the-growth-strategy-of-the-technological-giant.md)
- [고급 개발자로 성장하고 싶은 분들을 위한 일곱 가지 조언](../high-quality-technical-articles/advanced-programmer/seven-tips-for-becoming-an-advanced-programmer.md)

<span id="已经淘汰的-java-技术"></span>

## 옛 튜토리얼에서 건너뛰어도 되는 내용은?

몇 년 전 Java 튜토리얼을 펼쳐 보면 앞부분에서는 컬렉션과 예외를 다루고, 뒷부분에서는 JSP와 Struts를 배우는 데 며칠씩 쓰라고 합니다. 이런 튜토리얼을 처음부터 끝까지 따라가야 할까요?

목표가 Spring Boot 백엔드 API를 만드는 것이라면 이렇게 취사선택하기를 권합니다.

- **Java Web**을 배울 때는 HTTP와 [Servlet](#servlet) 관련 내용은 남기세요. 페이지를 JSP로 어떻게 작성하는지, Struts를 어떻게 설정하는지는 그런 프로젝트를 유지보수할 때 가서 보충하면 됩니다. 빌드 도구를 배울 때도 마찬가지로, 우선 Maven이나 Gradle 중 하나를 고르고 당장 쓸 일이 없는 Ant는 건너뛰세요.
- **엔터프라이즈 애플리케이션**을 만든다면 먼저 Spring으로 객체와 트랜잭션을 관리하고, HTTP 인터페이스를 설계하고 호출하는 법을 익히세요. 연동해야 하는 시스템이 생기면 그 시스템의 요구에 맞춰 EJB, SOAP, JAX-WS, RMI를 알아봐도 늦지 않습니다.
- Swing과 JavaFX는 **데스크톱 애플리케이션**을 만드는 데 쓰이며, 이 백엔드 학습 경로와는 큰 관련이 없습니다. 옛 책에 나오는 Java Applet으로 브라우저 미니 프로그램을 작성하는 예제도 바로 건너뛰어도 됩니다.

저는 [이미 도태된 Java 기술, 더 이상 배우지 마세요!](../about-the-author/deprecated-java-technologies.md)에서도 이 주제를 다룬 적이 있습니다. 인수받은 프로젝트에서 이 중 어떤 기술을 아직 쓰고 있다면, 기존 코드를 읽고 문제를 찾아낼 수 있어야 하니 당연히 시간을 들여 배울 가치가 있습니다.

## 면접 질문 자가 점검

한 부분의 지식을 다 공부했다면, 관련된 면접 질문 몇 개를 골라 자기 말로 직접 설명해 보세요. 예를 들어 컬렉션을 공부한 뒤에는 `HashSet`이 두 객체의 중복 여부를 어떻게 판단하는지 분명하게 설명할 수 있는지 스스로 확인해 보는 식입니다.

각 절에는 관련 학습 자료가 함께 정리되어 있습니다. 한꺼번에 자가 점검을 해 보고 싶다면 [Java 단골 질문](../java/#빈출-질문)에서 몇 개를 골라 먼저 소리 내어 답해 보고, 그런 다음 해당 글로 돌아가 빠진 부분을 보충하면 됩니다.

## Java 코어

### Java 기초

이전에 프로그래밍을 배운 적이 없다면 영상 강의를 보시길 권합니다. 상하이 Atguigu의 [《Java 기초 강의 시리즈》](https://www.bilibili.com/video/BV1PY411e7J6/) (중국어)와 한순핑 선생님의 [《제로 베이스 30일 만에 Java 배우기》](https://www.bilibili.com/video/BV1fh411y7R8) (중국어)가 아주 좋습니다.

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/20210409143842888.png)

영상을 보면서 좋은 책을 함께 보는 것도 매우 도움이 됩니다.

훌륭한 Java 기초 서적은 아주 많지만 여기서는 3권만 추천합니다.

**1. 《Head First Java》**

![《Head First Java》 - Douban](../images/oss/github/javaguide/books/image-20220424103035793.png)

《Head First Java》는 내용이 가볍고 재미있어서, 프로그래밍을 처음 배울 때 가장 좋아했던 책 중 하나입니다. 제 Java 입문서이기도 합니다. Java를 배우던 초기에 이 책의 도움을 크게 받아 Java 언어의 문턱을 넘을 수 있었고, 제가 Java를 계속 이어 올 수 있었던 데에도 이 책의 공이 큽니다. 제 주변의 많은 친구도 Java를 처음 배울 때 이 책으로 공부했습니다.

많은 분이 이렇게 묻습니다. **이 책은 프로그래밍 초보자가 읽기에 적합한가요?**

개인적으로는 프로그래밍 초보자가 읽기에 꽤 적합하다고 생각합니다. 어쨌든 "Head First" 시리즈이니까요.

**2. 《Java 핵심 기술 Volume 1 + Volume 2》**

![《Java 핵심 기술 Volume 1》 - Douban](../images/oss/github/javaguide/books/image-20220424101217849.png)

《Java 핵심 기술 Volume 1 + Volume 2》는 두 권 모두 분량이 많아서 전부 읽으려면 시간이 꽤 걸리므로, 업무용 참고서로 두기에 더 적합합니다. 저는 대학 때 두 권을 사서 기숙사에 두고 시간이 날 때마다 펼쳐 보았습니다. 개인적으로는 Java 기초를 어느 정도 익힌 뒤에 읽기를 권합니다. 내용이 꽤 깊이 있고 포괄적입니다.

**3. 《Java 프로그래밍의 논리》(중국어 도서)**

《Java 프로그래밍의 논리》(중국어 도서)는 눈에 띄지 않지만 아주 좋은 책입니다. 입문서보다 내용이 더 깊이 있습니다. 초보자에게 적합하고, Java 기초 지식을 복습하는 용도로도 좋습니다. 이 책을 읽는 방법에 대한 제안은 다음 글에 있습니다: [면접 단골 지식 꿀팁: Java 기초](https://mp.weixin.qq.com/s/UceEYGWM9qq9WvntV7y-Aw) (중국어) (중국어 글).

![《Java 프로그래밍의 논리》](../images/oss/github/javaguide/books/image-20230721153650488.png)

Java 기초 부분에서는 문법과 객체 지향 외에 예외, 제네릭, 컬렉션에 시간을 더 들이길 권합니다. 특히 컬렉션은 평소 코드를 쓸 때 `List`, `Set`, `Map` 중에서 골라야 하는 일이 잦습니다. 먼저 자주 쓰는 메서드와 각각이 어울리는 상황을 확실히 익히고, 익숙해진 뒤에 소스 코드를 살펴보세요.

위의 책 중 자신에게 맞는 한 권만 고르면 됩니다. 코딩 경험이 어느 정도 쌓인 뒤에는 《Effective Java》와 《리팩터링》도 읽어 보세요. 복습할 때는 아래 글들을 함께 보면 좋습니다.

- **Java 기초**:

  - [Java 기초 면접 단골 질문 정리 (상)](../java/basis/java-basic-questions-01.md) (Java 언어의 기본 개념, 문법, 데이터 타입, 변수, 메서드 등)

  - [Java 기초 면접 단골 질문 정리 (중)](../java/basis/java-basic-questions-02.md) (객체 지향 기초, 문자열, 객체 비교와 복사 등)

  - [Java 기초 면접 단골 질문 정리 (하)](../java/basis/java-basic-questions-03.md) (예외, 제네릭, 리플렉션, SPI, 직렬화, 애너테이션 등)

- **Java 컬렉션**:

  - [Java 컬렉션 면접 단골 질문 정리 (상)](../java/collection/java-collection-questions-01.md) (Java 컬렉션 기초, `ArrayList`, `LinkedList`, `HashSet`, `ArrayDeque`, `PriorityQueue`, `BlockingQueue` 등)
  - [Java 컬렉션 면접 단골 질문 정리 (하)](../java/collection/java-collection-questions-02.md) (`HashMap`, `ConcurrentHashMap` 등)

### Java 동시성 (심화)

Java 기초를 막 끝냈다면 프로세스와 스레드의 차이, 공유 변수가 무엇인지만 알아 두면 충분합니다. API를 작성해 본 뒤에 돌아와서 스레드 안전성, 락, 스레드 풀, 동시성 컬렉션을 학습하세요.

예를 들어 `ConcurrentHashMap`은 스레드 안전합니다. 먼저 `containsKey()`로 키가 존재하는지 확인하고, 없으면 `put()`을 호출한다고 해 봅시다. 이 두 단계를 합쳐도 원자성이 보장될까요? `putIfAbsent()`의 사용법과 비교하며 생각해 보세요.

Java 동시성 서적은 잘 쓴 책이 꽤 많습니다. 예를 들면 《실전 Java 고동시성 프로그램 설계》(중국어 도서), 《Java 동시성 프로그래밍의 아름다움》(중국어 도서), 《Java 동시성 구현 원리: JDK 소스 코드 분석》(중국어 도서) 등이 있습니다.

![《실전 Java 고동시성 프로그램 설계》 - Douban](../images/oss/github/javaguide/books/image-20220424112554830.png)

![《Java 동시성 프로그래밍의 아름다움》 - Douban](../images/oss/github/javaguide/books/image-20220424112413660.png)

![《Java 동시성 구현 원리: JDK 소스 코드 분석》 - Douban](../images/oss/github/javaguide/books/0b1b046af81f4c94a03e292e66dd6f7d.png)

이 책들 중 한 권을 골라 꼼꼼히 읽으면 충분하고, 이해되지 않는 부분이 나오면 다른 자료와 대조해 보세요.

영상은 이번에도 Atguigu의 저우양 선생님 강의를 추천합니다: [Java 동시성 프로그래밍 영상 강의](https://www.bilibili.com/video/BV1ar4y1x727/) (중국어).

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [Java 동시성 면접 단골 질문 정리 (상)](../java/concurrent/java-concurrent-questions-01.md) (멀티스레딩 기초 지식. 예: 스레드와 프로세스의 개념, 데드락)
- [Java 동시성 면접 단골 질문 정리 (중)](../java/concurrent/java-concurrent-questions-02.md) (다양한 락. 예: 낙관적 락과 비관적 락, `synchronized` 키워드, `ReentrantLock`)
- [Java 동시성 면접 단골 질문 정리 (하)](../java/concurrent/java-concurrent-questions-03.md) (`ThreadLocal`, 스레드 풀, `Future`, AQS, 가상 스레드 등)

### JVM (심화)

JVM은 상용 프레임워크를 다 배운 뒤에 보면 됩니다. 객체가 어디에 할당되는지, 언제 회수될 수 있는지, 클래스가 어떻게 로딩되는지를 먼저 이해한 다음, 문제를 조사할 때 쓰는 도구를 배우세요.

예를 들어 데이터를 일괄 내보내는 도중 프로그램에서 `OutOfMemoryError: Java heap space`가 발생했다고 해 보겠습니다. 로컬에서 모든 레코드를 한 번에 불러오던 방식을 나눠서 읽고 나눠서 쓰는 방식으로 바꾼 뒤, 두 방식의 힙 메모리 사용량을 비교해 볼 수 있습니다. 이 문제를 가지고 객체의 생명주기와 가비지 컬렉션을 살펴보면 훨씬 와닿을 것입니다.

서적으로는 《JVM 깊이 이해하기》(중국어 도서)를 가장 먼저 추천합니다.

![《JVM 깊이 이해하기》 - Douban](../images/oss/github/javaguide/books/20210710104655705.png)

이 책은 한마디로 표현할 수 있습니다. **중국 서적 중의 전투기, 정말로 훌륭한 책입니다!** (이런 양질의 책이 중국에서 더 많이 나오길 진심으로 바랍니다! 화이팅! 💪)

이 책은 3판이 나온 지 꽤 되었고, ZGC 등 차세대 GC의 원리 분석처럼 좋은 내용이 많이 추가되었습니다.

면접을 준비하든 Java 분야를 더 깊이 공부하고 싶든 이 책은 빼놓을 수 없습니다. 읽기만 하지 말고 여러 번 반복해서 읽으세요. 알맹이만 가득합니다. 책에는 직접 실습해 봐야 하는 내용도 있으니 함께 따라 해 보시길 권합니다.

비슷한 책으로 《실전 Java 가상 머신》(중국어 도서), 《가상 머신 설계와 구현: JVM을 예로》(중국어 도서)가 있으며, 두 권 모두 아주 훌륭합니다!

![《실전 Java 가상 머신》 - Douban](../images/oss/github/javaguide/books/image-20220424113158144.png)

![《가상 머신 설계와 구현: JVM을 예로》 - Douban](../images/oss/github/javaguide/books/image-20220424113210153.png)

실습에 관심이 있어서 간단한 JVM을 직접 만들어 보고 싶다면 《직접 만드는 Java 가상 머신》(중국어 도서)을 살펴보세요.

![《직접 만드는 Java 가상 머신》 - Douban](../images/oss/github/javaguide/books/image-20220424113445246.png)

책의 코드는 Go 언어로 구현되어 있습니다. 원리를 이해한 뒤에는 Java 언어로 따라서 구현해 보면서 연습해도 좋습니다! 아직 혼자 Java로 따라 구현할 실력이 안 된다면 인터넷에서 Java 버전 구현을 많이 찾을 수 있습니다. 예를 들어 [《zachaxy의 직접 만드는 JVM 시리즈》](https://zachaxy.github.io/tags/JVM/)(중국어 글)가 있습니다.

또한 R 대(RednaxelaFX)가 Douban에 올린 [《겉에서 속까지 JVM 구현 배우기》](https://www.douban.com/doulist/2545443/) (중국어)(중국어 글)에서도 훌륭한 JVM 관련 서적을 많이 추천했으니 한번 살펴보시길 권합니다.

영상은 Atguigu의 쑹훙캉 선생님이 강의한 [《JVM 전체 강의》](https://www.bilibili.com/video/BV1PJ411n7xZ) (중국어)가 내용이 매우 알찹니다. 총 400강에 가깝습니다(압축 핵심 버전: [《Atguigu JVM 정밀 강의와 GC 튜닝 강의》](https://www.bilibili.com/video/BV1Dz4y1A7FB/) (중국어)).

강의 내용은 3부분으로 나뉩니다.

1. 《메모리와 가비지 컬렉션 편》
2. 《바이트코드와 클래스 로딩 편》
3. 《성능 모니터링과 튜닝 편》

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/20210409181534319.png)

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [Java 메모리 영역 상세 설명 (핵심)](../java/jvm/memory-area.md)
- [JVM 가비지 컬렉션 상세 설명 (핵심)](../java/jvm/jvm-garbage-collection.md)
- [클래스 파일 구조 상세 설명](../java/jvm/class-file-structure.md)
- [클래스 로딩 과정 상세 설명](../java/jvm/class-loading-process.md)
- [클래스 로더 상세 설명 (핵심)](../java/jvm/classloader.md)

## 데이터베이스

<span id="基础-可选"></span>

### 데이터베이스 시스템 원리 (선택)

테이블, 기본 키, 인덱스, 트랜잭션 같은 개념은 MySQL을 배울 때 자연스럽게 쓰게 됩니다. 먼저 직접 해 보고 싶다면 [다음 절](#mysql)로 바로 가고, 문제가 생길 때 교재를 찾아보셔도 됩니다.

서적으로는 《데이터베이스 시스템 개념》(Database System Concepts)을 강력히 추천합니다. 이 책은 데이터베이스 시스템의 전체 개념을 아우르고 지식 체계가 명확해서, 데이터베이스 시스템을 배우기에 매우 고전적인 교재입니다! 참고서가 아닙니다!

![](../images/oss/github/javaguide/booksimage-20220409150441742.png)

책이 지루해서 혼자 끝까지 읽기 어렵다면 먼저 좋은 영상을 보시길 권합니다. 예를 들어 베이징사범대학교의 [《데이터베이스 시스템 원리》](https://www.icourse163.org/course/BNU-1002842007)가 아주 좋습니다.

이 강의의 선생님은 아주 상세하게 설명하고, 각 절의 과제도 배운 내용과 잘 맞게 설계되어 있으며, 뒷부분에는 관련 실험도 많이 있습니다.

![](../images/oss/github/javaguide/books/up-e113c726a41874ef5fb19f7ac14e38e16ce.png)

직접 손으로 해 보는 것을 좋아하고 이론 지식에는 거부감이 있다면 [《간단한 데이터베이스를 개발하는 방법》](https://cstack.github.io/db_tutorial/)을 살펴보시길 권합니다. 이 프로젝트는 간단한 데이터베이스를 직접 작성하는 과정을 차근차근 안내합니다.

![](https://oss.javaguide.cn/github/javaguide/books/up-11de8cb239aa7201cc8d78fa28928b9ec7d.png)

### MySQL

처음 배울 때는 관계형 데이터베이스를 하나만 골라 시작하면 됩니다. 아래에서는 MySQL을 예로 들겠지만, 지금 하는 프로젝트가 PostgreSQL을 쓴다면 그것으로 바로 연습해도 좋습니다.

MySQL 입문은 영상을 찾아보면 됩니다. 예를 들어 Heima의 [《MySQL 데이터베이스 입문에서 고급까지》](https://www.bilibili.com/video/BV1Kr4y1i7ru/) (중국어)가 있습니다. 영상을 보면서 [《MySQL 필수 지식》](https://book.douban.com/subject/3354490/) (중국어)(중국어 도서) 같은 MySQL 입문서를 함께 보면 좋습니다.

입문 단계에서는 먼저 [자주 쓰는 SQL 문법](../database/sql/sql-syntax-summary.md)을 익혀서 테이블 생성, 추가·삭제·수정·조회, 다중 테이블 조인과 그룹 집계를 할 수 있어야 합니다. 기본 키, 외래 키, 유니크 제약 조건이 각각 어떤 역할을 하는지, 트랜잭션을 어떻게 커밋하고 롤백하는지는 데이터베이스에서 직접 몇 번 실행해 보는 것이 좋습니다.

MyBatis를 배우기 전에 먼저 JDBC로 데이터베이스 조회를 한 번 작성해 보길 권합니다. Maven으로 MySQL 드라이버를 추가하고, 커넥션을 얻고, [`PreparedStatement`](https://docs.oracle.com/javase/tutorial/jdbc/basics/prepared.html)로 파라미터를 전달해 SQL을 실행한 뒤, 조회 결과를 Java 객체로 변환해 보세요. 그러면 MyBatis를 배울 때 프레임워크가 대신 처리해 주는 일이 무엇인지 알 수 있습니다.

뷰, 저장 프로시저, 커서, 트리거는 프로젝트에서 필요할 때 배워도 됩니다. 면접을 준비한다면 인덱스와 트랜잭션에 시간을 더 들이고, [`EXPLAIN`으로 실행 계획을 보는 법](../database/mysql/mysql-query-execution-plan.md)을 익히는 것이 좋습니다.

더 나아가고 싶다면 훌륭한 서적으로 내부 원리와 성능 최적화를 학습할 수 있습니다. 예를 들어 [《고성능 MySQL》](https://book.douban.com/subject/23008813/) (중국어)과 [《MySQL 기술 내막》](https://book.douban.com/subject/24708143/) (중국어)(중국어 도서)이 있습니다.

![](../images/oss/github/javaguide/books/up-3d31e762933f9e50cc7170b2ebd8433917b.png)

또한 [《MySQL은 어떻게 동작하는가》](https://book.douban.com/subject/35231266/) (중국어)(중국어 도서)를 강력히 추천합니다. 면접 준비용으로 아주 적합한 내용입니다. 세부 사항까지 자세히 다루면서도 지루하지 않고 내용이 아주 알찹니다!

![](../images/oss/github/javaguide/csdn/20210703120643370.png)

MySQL을 복습할 때는 아래 항목을 중점적으로 보길 권합니다.

1. 인덱스의 비용, B 트리와 B+ 트리, 클러스터형 인덱스와 보조 인덱스, 커버링 인덱스
2. 트랜잭션의 ACID 특성, 동시 트랜잭션에서 발생할 수 있는 문제, 트랜잭션 격리 수준
3. InnoDB의 다중 버전 동시성 제어(MVCC)
4. 레코드 락, 갭 락, 넥스트 키 락의 역할

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [MySQL 면접 단골 질문 정리](../database/mysql/mysql-questions-01.md) (MySQL 기초, 스토리지 엔진, 트랜잭션, 인덱스, 락, 성능 최적화 등)
- [MySQL 인덱스 상세 설명](../database/mysql/mysql-index.md)
- [MySQL 3대 로그(binlog, redo log, undo log) 상세 설명](../database/mysql/mysql-logs.md)
- [MySQL 트랜잭션 격리 수준 상세 설명](../database/mysql/transaction-isolation-level.md)
- [InnoDB 스토리지 엔진의 MVCC 구현](../database/mysql/innodb-implementation-of-mvcc.md)
- [SQL 문이 MySQL에서 실행되는 과정](../database/mysql/how-sql-executed-in-mysql.md)

### PostgreSQL (선택)

MySQL과 마찬가지로 PostgreSQL도 오픈 소스 무료이면서 강력한 관계형 데이터베이스입니다. PostgreSQL의 슬로건은 "**세계에서 가장 진보한 오픈 소스 관계형 데이터베이스**"입니다.

![](https://oss.javaguide.cn/github/javaguide/books/image-20220702144954370.png)

MySQL을 공부해 본 분이라면 직접 작성했던 테이블 생성문과 조회문을 PostgreSQL에서 실행해 보세요. 자동 증가 기본 키는 어떻게 정의하는지, 같은 쿼리의 실행 계획은 어떻게 달라지는지 살펴보시기 바랍니다. 문법을 찾아볼 때는 [PostgreSQL 공식 문서](https://www.postgresql.org/docs/)에서 프로젝트와 맞는 버전을 골라 보시길 권하고, 서적은 [데이터베이스 서적 추천](../books/korean/database.md#postgresql)을 참고하세요.

### Redis

처음 Redis를 배운다면 먼저 자주 쓰는 데이터 타입과 명령어에 익숙해진 뒤, 프로젝트와 연결해서 캐시를 배우길 권합니다. 세 가지 문제를 중점적으로 짚어 보세요. 어떤 데이터가 캐시에 적합한가? 캐시 만료 시간은 어떻게 정할 것인가? 데이터베이스의 데이터가 갱신되었을 때, 계속 오래된 데이터를 읽는 일을 어떻게 피할 것인가?

영상으로는 GeekHour의 [《1시간 Redis 강의》](https://www.bilibili.com/video/BV1Jj411D7oG/) (중국어)와 Atguigu의 [《Redis 7 시리즈 강의》](https://www.bilibili.com/video/BV13R4y1v7sP/) (중국어)를 볼 수 있습니다. 앞의 것은 빠르게 입문하기에 적합하고, 뒤의 것은 더 자세히 설명합니다.

데이터 구조와 내부 구현이 궁금하다면 [《Redis 설계와 구현》](https://book.douban.com/subject/25900156/) (중국어)(중국어 도서)과 《Redis 핵심 원리와 실습》(중국어 도서)을 보시면 됩니다. 활용 시나리오와 함께 연습하는 쪽을 더 선호한다면 [《Redis 실전》](https://book.douban.com/subject/26612779/) (중국어)(중국어 도서)도 살펴보세요. 이 책들은 출판된 지 꽤 되었으므로, 명령어의 구체적인 사용법은 [Redis 명령어 문서](https://redis.io/docs/latest/commands/)와 대조해서 확인하세요.

![Redis 참고 도서](../images/oss/github/javaguide/books/redis-books.png)

학습하는 동안에는 제가 정리한 자주 나오는 질문과 중요한 지식 포인트를 함께 보시길 강력히 권합니다.

- [캐시 기초 면접 단골 질문 정리](../database/redis/cache-basics.md)
- [Redis 면접 단골 질문 정리 (상)](../database/redis/redis-questions-01.md)
- [Redis 면접 단골 질문 정리 (하)](../database/redis/redis-questions-02.md)
- [Redis 5가지 기본 데이터 타입 상세 설명](../database/redis/redis-data-structures-01.md)
- [Redis 3가지 특수 데이터 타입 상세 설명](../database/redis/redis-data-structures-02.md)
- [Redis 영속화 메커니즘 상세 설명](../database/redis/redis-persistence.md)
- [Redis 메모리 단편화 상세 설명](../database/redis/redis-memory-fragmentation.md)

### MongoDB (선택)

MongoDB는 Java 백엔드 개발자에게는 선택적으로 학습하면 되는 기술입니다. 많이 쓰이지 않고, 프로젝트에서 MongoDB를 사용하지 않는 한 면접에서도 보통 묻지 않습니다.

여기서는 영상이나 서적은 추천하지 않고, 제가 쓴 글 두 편을 추천합니다.

- [MongoDB 면접 단골 질문 정리 (상)](../database/mongodb/mongodb-questions-01.md)
- [MongoDB 면접 단골 질문 정리 (하)](../database/mongodb/mongodb-questions-02.md)

## 주요 개발 도구

이 도구들은 코드를 쓰면서 함께 배우면 됩니다. 첫 프로그램을 작성할 때부터 IDEA로 디버깅하고, Git으로 변경 사항을 저장하세요. 서드파티 의존성을 가져와야 할 때 Maven을 배우고, 서비스를 배포할 때 Docker를 배우면 됩니다. 연습한 내용을 GitHub에 올릴 계획이라면 [GitHub 사용 팁](../tools/git/github-tips.md)을 참고해 보세요.

### IDEA

저는 IntelliJ IDEA를 즐겨 씁니다. 처음 배울 때는 프로그램 실행, 중단점 설정, 단계별 실행, 변수 확인부터 익히세요. 이해되지 않는 코드를 만나면 중단점을 찍고, 프로그램이 한 단계씩 실행되면서 변수 값이 어떻게 바뀌는지 따라가 보면 됩니다.

구체적인 사용법은 [IntelliJ IDEA 공식 중국어 문서](https://www.jetbrains.com/zh-cn/help/idea/getting-started.html)에서 찾아볼 수 있습니다. 또한 저는 [IDEA 효율적 사용 가이드](https://idea.javaguide.cn/) (중국어) 사이트도 만들었으며, 주로 아래 내용을 공유합니다.

- IDEA 사용 팁
- IDEA 필수 플러그인
- IDEA 플러그인 개발 입문
- IDEA로 리팩터링하는 팁
- IDEA로 소스 코드를 읽는 팁

![IDEA 효율적 사용 가이드 사이트 홈페이지](../images/oss/_enc/9f25128ad6d8.png)

### Maven

Maven을 처음 배운다면 먼저 `pom.xml`에 의존성을 추가하는 방법을 익히고, 그다음 IDE 없이 프로젝트 루트 디렉터리로 들어가 `mvn test`로 테스트를 실행하고 `mvn package`로 패키징해 보세요. 프로젝트에 [Maven Wrapper](https://maven.apache.org/tools/wrapper/)가 포함되어 있다면 `mvn` 대신 `./mvnw`(Windows에서는 `mvnw.cmd`)를 써도 됩니다.

- [Maven 핵심 개념 정리](../tools/maven/maven-core-concepts.md)
- [Maven 모범 사례](../tools/maven/maven-best-practices.md)
- [45장의 그림, 1만 5천 자! 글 한 편으로 안갯속에서 벗어나 Maven을 마스터하세요!](https://juejin.cn/post/7238823745828405308) (중국어) (중국어 글)

다 배운 뒤에는 아래 질문들을 확실히 이해해야 합니다(초보자는 앞의 두 가지만 이해해도 됩니다).

1. Maven 프로젝트는 어떻게 만들고 의존성은 어떻게 추가하는가?
2. Maven 의존성 충돌은 어떻게 해결하는가?
3. Maven 멀티 모듈 프로젝트의 빌드, 실행, 패키징은 어떻게 하는가?
4. Maven 사설 저장소는 어떻게 구축하는가?

### Git

기능을 하나 완성할 때마다 `git diff`로 무엇이 바뀌었는지 확인하고, 커밋할 파일을 확인한 뒤에 커밋하세요. 그다음에는 브랜치 생성, 브랜치 병합, 충돌 해결 방법을 익히세요.

Git을 배우려면 대화형으로 Git을 학습할 수 있는 사이트 [Learn Git Branching](https://learngitbranching.js.org/ "Learn Git Branching")을 강력히 추천합니다. 효과가 정말 대단하며, 게임 방식으로 Git의 주요 작업을 배울 수 있습니다.

튜토리얼 전체가 여러 단계로 나뉘어 있고, 각 단계마다 아주 상세한 안내가 있으며 결과를 보여 주는 상세한 애니메이션도 나옵니다. 또한 틀렸을 때는 `reset` 명령으로 처음부터 다시 시작할 수 있습니다.

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/20210423182350378.png)

정말 답을 모르겠다면 `show solution` 명령으로 정답을 볼 수도 있습니다.

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/20210423181725451.png)

이렇게 즉각적인 피드백을 받는 학습은 과정을 재미있게 만들어 줍니다! 이 사이트의 제작자께 진심으로 감사드립니다. 정말 좋아합니다!

또한 [Git 초간단 입문](../tools/git/git-intro.md)도 읽어 보세요. 버전 관리와 Git 관련 개념, Git의 주요 작업이 이 글에 모두 소개되어 있습니다.

Git을 자세히 알고 싶다면 [《Pro Git》](https://git-scm.com/book/zh/v2 "《Pro Git》")을 살펴보세요. 매우 포괄적이고 무료이며 온라인으로 읽을 수 있고 중국어판도 있습니다!

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/20210423183640734.png)

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/20210423183749743.png)

이 책의 또 다른 온라인 열람 주소는 <https://git-scm.com/book/zh/v2>입니다.

### Docker

처음 Docker를 쓴다면 먼저 MySQL 컨테이너 하나만 띄우고 Java 프로그램은 계속 로컬에서 실행해 보세요. 포트 매핑, 데이터 볼륨, 환경 변수가 각각 무슨 역할을 하는지 이해한 다음, Java 프로그램도 이미지로 만들어 봅니다.

스스로 문제를 해결해 보는 연습도 하나 해 보세요. 원래 JDBC 연결 주소의 `localhost`로 MySQL에 연결이 되었는데, 애플리케이션과 데이터베이스를 서로 다른 컨테이너 두 개로 나누자 왜 연결되지 않을까요? [Docker Compose](https://docs.docker.com/compose/how-tos/networking/)(영문 문서)로 둘을 같은 네트워크에 넣고, 데이터베이스의 서비스 이름과 컨테이너 내부 포트로 연결하도록 바꿔 보세요.

Docker의 주요 개념은 JavaGuide의 [Docker 기본 개념 해설](../tools/docker/docker-intro.md)을 보시고, 처음부터 실전까지는 [Docker 입문부터 실전까지](../tools/docker/docker-in-action.md) 글을 보세요. 내용이 매우 상세합니다!

또한 품질이 아주 높은 오픈 소스 서적 [《Docker 입문부터 실습까지》](https://yeasy.gitbook.io/docker_practice/introduction/why)(중국어 도서)도 추천합니다. 이 책은 내용이 아주 최신인데, 내용이 오픈 소스여서 언제든 개선할 수 있기 때문입니다.

![《Docker 입문부터 실습까지》 사이트 홈페이지](../images/oss/github/javaguide/tools/docker/docker-getting-started-practice-website-homepage.png)

영상을 보고 싶다면 [Docker 1시간 속성 입문 강의](https://www.bilibili.com/video/BV11L411g7U1/) (중국어)를 추천합니다. 군더더기가 없고 알짜 내용이 많습니다. 게다가 강의 자료도 무료로 공유되어 있습니다: [Docker 1시간 강의 자료](https://docker.easydoc.net/doc/81170005/cCewZWoN/lTKfePfP).

![Docker 1시간 속성 입문 강의](../images/oss/github/javaguide/interview-preparation/java-learning-route/docker-1-hour-quick-start-guide.png)

마지막으로 Docker의 주요 작업을 다 배운 뒤에는 프런트엔드와 백엔드가 분리된 프로젝트를 예로 들어 직접 배포해 보시길 권합니다. 예를 들어 자신의 이력서 프로젝트를 배포하면 프로젝트 경력 부분에 온라인 체험 주소를 붙일 수 있어 가산점이 됩니다!

## 디자인 패턴

디자인 패턴은 언제 배우는 것이 적당할까요? 저는 업무 코드를 어느 정도 직접 작성해 보고, 요구 사항을 몇 번 직접 고쳐 본 뒤에 보시기를 권합니다.

처음에는 싱글톤, 팩토리, 프록시, 전략 같은 자주 쓰는 디자인 패턴 몇 가지부터 살펴보면 됩니다. 프록시 패턴을 배울 때는 Spring AOP가 어떻게 구현되어 있는지 돌아가서 살펴보면, 정의를 따로 외우는 것보다 이해하기 더 쉽습니다.

책으로 공부한다면 《Java 디자인 패턴 다시 배우기》(중국어 도서)를 추천합니다. 지금 손에 쥔 요구 사항과 비슷한 사례 하나를 골라 읽은 뒤, 돌아와 자신의 코드를 고쳐 보면서 다음에 새 규칙을 추가할 때 고쳐야 할 곳이 줄었는지 확인해 보세요.

![](https://p1-juejin.byteimg.com/tos-cn-i-k3u1fbpfcp/b4da6f8cc0cf4a8e8238d3d8671e0462~tplv-k3u1fbpfcp-watermark.image)

영상으로 배우고 싶다면 [《Atguigu Java 디자인 패턴 (도해 + 프레임워크 소스 코드 분석)》](https://www.bilibili.com/video/BV1G4411c7N4) (중국어) 영상을 가장 먼저 추천합니다.

![](https://p1-juejin.byteimg.com/tos-cn-i-k3u1fbpfcp/029687d24c7b4882ba81b5b629c323a1~tplv-k3u1fbpfcp-watermark.image)

이 영상은 도해와 프레임워크 소스 코드 분석 방식으로 디자인 패턴 관련 내용을 폭넓게 설명하며, 디자인 패턴 7대 원칙, UML 클래스 다이어그램의 6가지 클래스 관계, 23가지 디자인 패턴과 그 분류 등의 지식 포인트를 포함합니다.

## Linux

Linux를 처음 접한다면 먼저 디렉터리 이동, 파일 보기, 프로세스 관리, 포트 확인, 로그 조회부터 익히세요. 예를 들어 Spring Boot 서비스를 띄우다가 8080 포트가 이미 사용 중이라는 것을 알게 되었다면, 어떤 프로세스가 그 포트를 listen하고 있는지 어떻게 찾을까요? 프로젝트는 시작됐는데 데이터베이스에 연결되지 않는다면, 전체 예외 메시지는 어디에서 볼 수 있을까요?

Linux를 빠르게 입문하고 싶다면 제가 쓴 [Linux 기초 지식 정리](../cs-basics/operating-system/linux-intro.md)를 읽어 보시길 권합니다. Java 개발자가 반드시 알아야 할 Linux 개념과 주요 명령어가 소개되어 있습니다.

영상은 GeekHour의 [30분 Linux 입문 강의](https://www.bilibili.com/video/BV1cq421w72c) (중국어)를 추천합니다. 쉽게 이해할 수 있고 실습 위주로 설명합니다! 다만 비교적 기초적인 수준이므로 빠르게 입문하려는 분께 적합합니다.

체계적으로 학습하고 싶다면 역시 책을 보길 권하며, 《냐오거의 Linux 비법서》(중국어 도서) 시리즈가 꽤 좋습니다. 다만 내용이 너무 많으므로 개인적으로는 참고용 도구서로 쓰거나 관심 있는 장만 골라 학습하길 권합니다.

![](../images/oss/github/javaguide/books/linux-private-kitchen-basic-learning.png)

배포할 때마다 여러 명령어를 반복해서 입력해야 한다면 Shell 스크립트로 작성해 보세요. 변수, 조건문, 반복문, 함수의 사용법은 제가 쓴 [Shell 프로그래밍 기초 지식 정리](../cs-basics/operating-system/shell-intro.md)를 참고하세요.

## 프런트엔드 기초

Java 백엔드 면접을 준비한다면 먼저 프런트엔드와 연동 테스트를 할 수 있어야 합니다. 사용자가 조회 버튼을 눌렀을 때 브라우저의 Network 패널에서 무엇을 볼 수 있을까요? 요청이 어느 주소로 가는지, 어떤 메서드를 쓰는지, 어떤 파라미터를 전달하는지, 서버가 돌려주는 [HTTP 상태 코드](../cs-basics/network/http-status-codes.md)와 응답 본문은 각각 무엇일까요?

직접 페이지를 만들어 보고 싶다면 [백엔드 개발자 풀스택 학습 로드맵](./full-stack-roadmap.md)에 따라 HTML, CSS, JavaScript를 보충한 뒤 프로젝트에 맞춰 Vue나 React를 고르면 됩니다. AI의 도움을 받아 페이지를 작성할 계획이라면 먼저 [백엔드 개발자에게 필요한 JavaScript와 TypeScript 지식은 무엇일까요?](../full-stack/javascript-typescript-for-backend.md)를 보고, [프런트엔드·백엔드 연동 관련 면접 단골 질문](../full-stack/frontend-backend-interaction-interview-questions.md) 몇 개를 골라 연습해 보세요.

JavaScript 문법과 API를 찾아볼 때는 [MDN](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript)을 추천합니다. 체계적으로 한 번 학습하고 싶다면 오픈 소스 튜토리얼 [《The Modern JavaScript Tutorial》](https://javascript.info/)을 보세요.

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/20210409151045407.png)

튜토리얼의 언어 기초를 먼저 보고, 그다음 브라우저 관련 장을 보면서 폼 내용 읽기, 클릭 이벤트 처리, 페이지 업데이트를 연습해 보세요.

그다음 브라우저의 `fetch`로 직접 작성한 API를 호출해서 반환된 데이터를 페이지에 표시해 보세요. 데이터를 실시간으로 갱신해야 할 때는 폴링, SSE, WebSocket이 각각 어떤 시나리오에 적합한지 알아보면 됩니다.

<span id="j2ee-基础"></span>

## Java Web 기초

### Servlet

Spring MVC를 공부할 때는 요청 하나를 따라가며 [`DispatcherServlet`](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html)이 어떤 역할을 하는지 살펴보세요. `DispatcherServlet`은 Spring MVC가 요청을 처리하는 통합 진입점입니다. Spring MVC는 요청 경로와 HTTP 메서드를 보고 내가 작성한 Controller 메서드를 어떻게 찾을까요? 반환된 Java 객체는 또 어떻게 JSON이 될까요?

《Head First Servlets & JSP (중국어판)》이나 《Servlet과 JSP 학습 가이드》(중국어 도서)의 Servlet 부분으로 기본 개념을 알아볼 수 있습니다. 책에서 쓰는 API가 지금 작업 중인 프로젝트와 다를 수 있으니, 직접 코드를 작성할 때는 프로젝트의 버전을 기준으로 하세요.

### Web 서버

Spring Boot로 Spring MVC 프로젝트를 개발할 때는 [내장 Tomcat](https://docs.spring.io/spring-boot/how-to/webserver.html)을 바로 사용할 수 있으므로 별도로 설치할 필요가 없습니다. Tomcat은 네트워크 연결을 처리하고 HTTP 요청을 파싱한 뒤, 요청을 해당 Servlet에 넘겨 처리하게 하고 응답을 클라이언트에 돌려보냅니다.

프로젝트를 배포할 때는 Nginx로 리버스 프록시와 로드 밸런싱을 할 수도 있습니다. 예를 들어 웹 페이지 요청은 Nginx가 직접 처리하고, `/api/`로 시작하는 요청은 백엔드 서비스로 전달합니다.

Nginx를 배우려면 [《Nginx 핵심 지식 150강》](http://gk.link/a/10r1D)(중국어 강의)을 보세요. 개념, 코드, 실전까지, HTTP부터 OpenResty까지 내용이 매우 포괄적입니다.

## 주요 프레임워크

<span id="spring-springboot"></span>

### Spring과 Spring Boot

**Spring을 체계적으로 배우지 않았는데, 바로 Spring Boot를 배워도 될까요?** 됩니다. 먼저 [공식 입문 예제](https://spring.io/guides/gs/rest-service/)를 따라 JSON을 반환하는 API를 하나 작성해 보시길 권합니다. [Spring Initializr](https://start.spring.io/)로 프로젝트를 만들 때는 Java, Maven을 고르고 Spring Web 의존성을 추가합니다. [선택한 Spring Boot 버전이 요구하는 JDK와 빌드 도구](https://docs.spring.io/spring-boot/system-requirements.html)를 꼭 확인하세요.

예제를 돌려 본 뒤에는 Spring MVC의 요청 매핑, 파라미터 바인딩, 파라미터 검증, 통합 예외 처리를 먼저 익히고, 이어서 데이터베이스를 연결해 CRUD API를 몇 개 완성해 보시길 권합니다.

API를 작성하면서 [Spring IoC와 AOP](../system-design/framework/spring/ioc-and-aop.md)도 함께 배우세요. 예를 들어 Controller에서 사용하는 Service 객체는 누가 생성하고 주입할까요? Service의 메서드에 `@Transactional`을 붙이면 누가 트랜잭션을 시작하고 커밋할까요? 이런 질문을 가지고 [Spring 면접 단골 질문 정리](../system-design/framework/spring/spring-knowledge-and-questions-summary.md)를 읽은 다음, Bean의 스코프와 생명주기, Spring MVC의 동작 원리를 보충하세요.

Spring Boot 내부 원리를 파고들고 싶다면 **[《Spring Boot 프로그래밍 사상 (핵심편)》](https://book.douban.com/subject/33390560/) (중국어)**(중국어 도서)을 보세요.

![《Spring Boot 프로그래밍 사상 (핵심편)》 - Douban](../images/oss/github/javaguide/books/image-20220424113546513.png)

이 책은 다소 장황하지만 원리 설명은 비교적 명확합니다(초보자에게는 적합하지 않습니다).

영상은 Atguigu 레이선 선생님의 [《2023판 Spring Boot 3 제로 베이스 입문》](https://www.bilibili.com/video/BV1Es4y1q7Bf/) (중국어)(중국어)을 보시면 됩니다. 구버전 강의를 따라 실습하다가 의존성이나 설정이 맞지 않으면, 해당 버전의 [Spring Boot 공식 문서](https://spring.io/projects/spring-boot#learn)를 확인하세요.

[Spring 공식 코드 예제](../open-source-project/tutorial.md#spring-코드-예제)도 몇 가지 정리해 두었으니, 문제가 생기면 자신의 프로젝트와 비교해 보세요.

![](../images/oss/github/javaguide/open-source-project/open-source-project-springboot-technical-course.png)

### MyBatis

이전에 JDBC로 조회 쿼리를 작성해 본 적이 있다면, SQL 하나를 골라 [MyBatis](../system-design/framework/mybatis/mybatis-interview.md)의 Mapper 인터페이스로 구현해 보세요. 두 버전의 코드를 비교하면서 파라미터 바인딩, 결과 매핑, 리소스 해제 같은 작업을 각각 누가 맡는지 살펴보세요. 의존성을 추가하기 전에 [MyBatis 공식 호환성 표](https://mybatis.org/spring-boot-starter/mybatis-spring-boot-autoconfigure/zh_CN/index.html)를 먼저 확인하여 Spring Boot와 맞는 Starter 버전을 고르세요.

SQL을 작성할 줄 아는 것 외에, Mapper 메서드의 반환값을 어떻게 처리하는지도 알아야 합니다. 예를 들어 **이벤트에 자리가 하나만 남았는데 두 사람이 동시에 신청하면, 한 사람만 성공하도록 어떻게 보장할까요?**

이벤트 테이블 `activity`의 기본 키가 `id`이고 남은 자리 수를 `remaining`으로 나타낸다고 가정합니다. 자리 확인과 차감을 하나의 SQL에서 처리할 수 있습니다.

```sql
UPDATE activity
SET remaining = remaining - 1
WHERE id = #{activityId} AND remaining > 0
```

Mapper 메서드가 갱신된 행 수를 반환하게 합니다. 1행이 갱신되었을 때만 신청 기록을 삽입합니다. 0행이 갱신되었다면 이벤트가 존재하지 않거나 자리가 가득 찼다는 뜻입니다.

한 사람이 한 이벤트에 한 번만 신청할 수 있어야 한다면, 신청 테이블의 이벤트 ID와 사용자 ID에 복합 유니크 제약을 걸 수 있습니다. 자리 차감과 기록 삽입은 같은 트랜잭션 안에서 처리해야 하며, 삽입이 실패하면 트랜잭션 전체를 [롤백](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)하여 자리가 잘못 차감되는 일을 막습니다.

자주 쓰는 CRUD에 익숙해졌다면, 프로젝트 필요에 따라 [MyBatis-Plus](https://baomidou.com/)나 [MyBatis-Flex](https://mybatis-flex.com/)를 골라 개발을 단순화하세요.

### 단위 테스트

입문 단계에서는 먼저 JUnit을 쓰면서 자주 쓰는 단언(assertion), 파라미터화 테스트, 예외 테스트를 익히면 됩니다. 외부 의존성을 모방(Mock)해야 할 때 Mockito를 쓰면 됩니다. 프로젝트에서 Spock을 쓴다면 프로젝트를 따라 배우면 됩니다.

예를 들어 현재 시각이 신청 기간 안에 있는지 판단하는 로직은 단위 테스트로 검증할 수 있습니다. 중복 신청 시 트랜잭션이 롤백되는지 검증하려면 테스트 데이터베이스에 연결하는 통합 테스트가 필요하며, 신청 기록과 남은 정원을 함께 확인해야 합니다.

참고로 테스트 관련 학습 자료도 몇 가지 추천합니다.

1. [알리바바 내부 단위 테스트 교육 자료](https://mp.weixin.qq.com/s/wzGxqNv58Zig9_Izi3VhDg) (중국어) (중국어 글)
2. [단위 테스트란 정확히 무엇이고 어떻게 해야 하는가?](../system-design/basis/unit-test.md)
3. [Integration Testing in Spring](https://www.baeldung.com/integration-testing-in-spring)
4. [Testing the Web Layer](https://spring.io/guides/gs/testing-web/)
5. [Spock 단위 테스트 입문](https://mp.weixin.qq.com/s/axNE8OjFh9V9SGgaCZVgOw) (중국어) (중국어 글)
6. [단위 테스트 프레임워크 Mockito 적용 실천 공유](https://mp.weixin.qq.com/s/6s_5XSzKp8fckKuojSvXUw) (중국어) (중국어 글)
7. [효과적인 단위 테스트를 작성하는 방법](https://mp.weixin.qq.com/s/Y75fSX92kysSmYrhEH6QFQ) (중국어) (중국어 글)

### Netty (선택)

일반적인 HTTP 인터페이스만 작성할 생각이라면 Netty는 일단 건너뛰어도 됩니다. 실시간 채팅을 구현하거나, 통신 프로토콜을 직접 설계하거나, Dubbo·RocketMQ 같은 프로젝트의 네트워크 통신 코드를 읽어 보고 싶어질 때 Java NIO부터 배우기 시작하세요. 그리고 Netty로 메시지를 주고받는 클라이언트와 서버를 직접 만들어 보세요.

아래는 추천할 만한 서적/칼럼입니다.

[《Netty 인 액션》](https://book.douban.com/subject/27038538/) (중국어)(중국어판)

![《Netty 인 액션》 - Douban](../images/oss/github/javaguide/books/image-20220424113715369.png)

이 책으로 Netty에 입문할 수 있습니다. 내용은 BIO에서 NIO로 이어지고, 그다음 Netty가 왜 존재하는지, Netty가 왜 쓰기 좋은지, Netty의 중요한 지식 포인트를 자세히 설명합니다.

이 책은 Netty의 중요한 지식 포인트를 대부분 다루며, 대체로 실전 형식으로 설명합니다.

[《Netty 심화 학습: 사례로 배우는 Netty》](https://book.douban.com/subject/30381214/) (중국어)(중국어 도서)

![《Netty 심화 학습: 사례로 배우는 Netty》 - Douban](../images/oss/github/javaguide/books/image-20220424113747345.png)

내용은 모두 메모리 누수 같은 Netty 사용 실전 사례입니다. Netty에 이미 완전히 입문했다고 생각하고 더 깊이 알고 싶다면 이 책을 추천합니다.

**[《플래시에게 배우는 Netty: Netty 실시간 채팅 실전과 내부 원리》](https://book.douban.com/subject/35752082/) (중국어)**(중국어 도서)

![](../images/oss/github/javaguide/open-source-project/image-20220503085034268.png)

이 책은 상하 두 편으로 나뉩니다. 상편은 실시간 채팅 시스템 실전 사례로 Netty에 입문시키고, 하편은 Netty 소스 코드 분석으로 Netty의 중요한 내부 원리를 이해시킵니다.

영상은 Heima의 [Heima 프로그래머 Netty 전체 강의](https://www.bilibili.com/video/BV1py4y1E7oA) (중국어)가 꽤 좋습니다. Netty의 기초 지식인 NIO부터 설명해서 받아들이기 쉽습니다.

![](../images/oss/github/javaguide/open-source-project/image-20220503115418795.png)

### 워크플로 (선택)

프로젝트에 다단계 결재, 작업 이관, 반려와 재제출이 포함된다면 Flowable, Activiti, Camunda 같은 워크플로 엔진을 알아 두면 좋습니다. 선택할 때는 먼저 처리해야 할 작업이 무엇인지 따져 보고, [오픈 소스 프로세스 엔진 선정 참고](https://zhuanlan.zhihu.com/p/369761832) (중국어) (중국어 글)를 보면서 몇 가지 방안을 살펴보세요.

자격 검증, 가격 계산 같은 비즈니스 로직을 조합하고 재사용할 수 있는 단계로 나누고 싶다면 [LiteFlow](https://liteflow.cc/)를 알아볼 만합니다. 단순한 비즈니스 흐름은 Java 메서드를 직접 작성하는 것으로 충분합니다.

## 검색 엔진

ID로 상세 정보를 조회하거나 시간 기준으로 데이터를 걸러내는 정도라면 데이터베이스만으로 충분합니다. 대량의 문서를 대상으로 전문 검색(full-text search)을 하고 관련도 순으로 정렬해야 할 때가 되면 그때 Elasticsearch나 Solr를 고려하세요.

Elasticsearch를 학습한다면 [Elastic 중국어 커뮤니티](http://www.elasticsearch.cn/)와 [Elastic 공식 블로그](https://www.elastic.co/cn/blog/)가 모두 아주 좋은 자료이며, 구체적인 실전 사례가 많이 공유됩니다.

영상 강의는 Atguigu의 [《Elasticsearch 입문에서 고급까지》](https://www.bilibili.com/video/BV1hh411D7sb/) (중국어)를 볼 수 있습니다. 앞부분은 Elasticsearch 7.x 기준으로 설명하고, 뒷부분에는 8.x 신기능이 보충되었습니다.

서적으로는 《책 한 권으로 꿰뚫는 Elasticsearch: 원리, 심화, 엔지니어링 실전》(중국어 도서)을 볼 수 있습니다. 이 책은 8.x 버전 기준으로 쓰였습니다. Elastic 공식 인증의 핵심 지식 포인트를 다루며, 실제 프로젝트 사례와 기업 수준의 문제 해설에서 비롯된 내용입니다.

![](../images/oss/github/javaguide/books/one-book-guide-to-elasticsearch.png)

Elasticsearch를 학습할 때 아래 글과 모음집도 함께 보면 좋습니다.

- [Elasticsearch 자주 나오는 면접 질문 정리](../database/elasticsearch/elasticsearch-questions-01.md)
- [Elasticsearch 기초 입문 상세 글 - 텐센트 기술 엔지니어링](https://mp.weixin.qq.com/s/GG_zrQlaiP2nfPOxzx_j9w) (중국어) (중국어 글)
- [업무에서의 ElasticSearch 사용 규범](https://juejin.cn/post/7244819106343518268) (중국어) (중국어 글)
- [《디디 기술의 ES 시리즈》](https://mp.weixin.qq.com/mp/appmsgalbum?__biz=MzU1ODEzNjI2NA==&action=getalbum&album_id=3044498415449210882&scene=173&from_msgid=2247560768&from_itemidx=1&count=3&nolastread=1#wechat_redirect) (중국어) (중국어 글)
- [《끝까지 파고드는 Elasticsearch 시리즈》](https://mp.weixin.qq.com/mp/appmsgalbum?__biz=MzI2NDY1MTA3OQ==&action=getalbum&album_id=1340073242396114944&scene=173&from_msgid=2247487667&from_itemidx=1&count=3&nolastread=1#wechat_redirect) (중국어) (중국어 글) (ES 이론 + 실전 글 100여 편, 중국 인터넷에서 가장 포괄적인 ES 튜토리얼입니다. 일부 내용에 해당하는 영상 강의: <https://space.bilibili.com/471049389> (중국어))

## 분산 & 마이크로서비스 (심화)

첫 프로젝트를 할 때는 Spring Boot 애플리케이션 하나면 충분합니다. 마이크로서비스를 배우고 싶다면, 먼저 알림 발송 기능을 독립된 서비스로 떼어 내 보세요.

원래는 Java 메서드 하나를 호출하면 끝나던 일이, 이제는 먼저 알림 서비스를 찾고 네트워크를 통해 호출해야 합니다. 알림 서비스가 한참 동안 응답하지 않으면 호출하는 쪽은 얼마나 기다려야 할까요? 사실은 알림이 이미 나갔는데 응답만 사라진 것이라면, 다시 호출했을 때 알림이 두 번 나가지는 않을까요? 이 두 질문을 가지고 먼저 [원격 호출](#원격-호출), [서비스 등록과 디스커버리](#서비스-등록과-디스커버리), [타임아웃과 재시도](#타임아웃과-재시도-메커니즘)를 보고, 이후 자료는 필요에 따라 보면 됩니다.

**서적 추천 (이론 중심)**:

《분산 시스템 깊이 이해하기》(중국어 도서)는 매우 좋은 책입니다. 저자는 분산 분야에서 매우 중요한 합의 알고리즘을 소개하는 데 많은 분량을 할애하며, Go 언어를 기반으로 합의 알고리즘의 원조인 Paxos 알고리즘을 처음부터 구현해 보게 합니다.

![](../images/oss/github/javaguide/books/deep-understanding-of-distributed-system.png)

《처음부터 배우는 아키텍처》(중국어 도서)는 내용이 비교적 포괄적이며 분산, 마이크로서비스, 고동시성, 고가용성 등을 모두 다룹니다. 

![](https://oss.javaguide.cn/github/javaguide/books/20210412224443177.png)

위 선생님의 [《소프트웨어 아키텍처 설계: 대형 웹사이트 기술 아키텍처와 비즈니스 아키텍처의 융합 방법》](https://book.douban.com/subject/30443578/) (중국어)(중국어 도서)은 《처음부터 배우는 아키텍처》와 비슷하며 내용이 마찬가지로 포괄적이고 매우 좋습니다.

![img](https://oss.javaguide.cn/github/javaguide/books/20210412232441459.png)

**공개 강의 추천 (이론 중심)**:

MIT의 [6.5840 Distributed Systems](https://pdos.csail.mit.edu/6.824/) (원 6.824)는 고전적인 분산 시스템 강의입니다. 분산 시스템의 설계와 구현을 깊이 이해하고 싶다면 강의와 함께 논문을 읽고 실습을 해 보기를 권합니다.

- [MIT6.824 분산 시스템 강의를 더 잘 공부하려면?](https://www.zhihu.com/question/29597104) (중국어) (중국어 글)
- [MIT6.824: Distributed System (중국어 번역 wiki)](https://mit-public-courses-cn-translatio.gitbook.io/mit6-824/)
- [MIT6.824: Distributed System - CS 자습 가이드](https://csdiy.wiki/%E5%B9%B6%E8%A1%8C%E4%B8%8E%E5%88%86%E5%B8%83%E5%BC%8F%E7%B3%BB%E7%BB%9F/MIT6.824/)

**영상 추천 (실전 중심)**:

영상은 Atguigu의 [2024판 Spring Cloud 강의](https://www.bilibili.com/video/BV1gW421P7RD/) (중국어)를 보면 됩니다. 이 강의는 Spring Cloud와 Spring Cloud Alibaba의 자주 쓰이는 컴포넌트를 소개합니다.

![](../images/oss/github/javaguide/interview-preparation/java-learning-route/shangguigu-springcloud.png)

### 이론 & 알고리즘 & 프로토콜

비교적 중요한 분산 이론, 알고리즘, 프로토콜로는 CAP 이론, BASE 이론, Paxos 알고리즘, Gossip 프로토콜, Raft 알고리즘 등이 있습니다.

**추천 글**:

- [CAP & BASE 이론 상세 설명](../distributed-system/protocol/cap-and-base-theorem.md)
- [Paxos 알고리즘 상세 설명](../distributed-system/protocol/paxos-algorithm.md)
- [Raft 알고리즘 상세 설명](../distributed-system/protocol/raft-algorithm.md)
- [Gossip 프로토콜 상세 설명](../distributed-system/protocol/gossip-protocol.md)

### 원격 호출

알림 서비스에 HTTP 인터페이스를 제공하면 다른 서비스가 HTTP 클라이언트로 그것을 호출할 수 있습니다. Dubbo로 알림 전송을 원격 메서드로 정의할 수도 있습니다. 여기서는 헷갈리기 쉬운데, HTTP는 통신 프로토콜이고 RPC는 원격 호출 방식이며, RPC도 HTTP 기반으로 구현할 수 있습니다. 자세한 내용은 [HTTP 프로토콜이 있는데 왜 RPC가 또 필요할까?](../cs-basics/network/http-vs-rpc.md)를 참고하세요.

Spring으로 새 프로젝트를 만들면서 Java 인터페이스를 선언하는 방식으로 HTTP 서비스를 호출하고 싶다면 먼저 [Spring HTTP Service Clients](https://docs.spring.io/spring-framework/reference/integration/rest-clients.html)를 살펴보세요. 유지보수 중인 프로젝트가 [Spring Cloud OpenFeign](https://docs.spring.io/spring-cloud-openfeign/reference/)을 쓰고 있다면 계속 그것을 학습하면 됩니다. Spring 팀은 이를 기능이 완비된 상태로 규정했으며, 앞으로는 주로 문제 수정만 하고 Spring HTTP Service Clients로 마이그레이션할 것을 권장합니다.

업무에서 Dubbo를 써야 한다면 먼저 아래 두 글을 읽어 보세요.

- [RPC 기초 지식 정리](../distributed-system/rpc/rpc-intro.md)
- [Dubbo 자주 묻는 질문 정리](../distributed-system/rpc/dubbo.md)

또한 Dubbo 공식 문서는 꼭 보셔야 합니다. 주소: <https://cn.dubbo.apache.org/zh-cn/overview/home/>.

### 서비스 등록과 디스커버리

Eureka, ZooKeeper, Consul, Nacos는 모두 서비스 등록과 디스커버리 기능을 제공합니다. 개인적으로는 먼저 [Nacos](https://nacos.io/docs/latest/quickstart/quick-start/)를 학습하길 권하며, 겸해서 설정 관리도 연습해 볼 수 있습니다. 예를 들어 알림 서비스 인스턴스를 두 개 띄운 뒤 등록 센터에 어떤 정보가 추가되는지 확인해 보십시오. 그리고 인스턴스 하나를 중지한 뒤 호출하는 쪽이 언제부터 그 인스턴스로 요청을 보내지 않는지 관찰해 보십시오.

그 밖에 괜찮다고 생각하는 학습 자료를 더 추천합니다.

- [Nacos 아키텍처 & 원리 - 알리바바 장경각(Cangjingge)](https://developer.aliyun.com/ebook/36) (중국어) (추천. Nacos 코어 설계, 내부 원리, 모범 사례 등) (중국어 글)

- [55장의 그림으로 Nacos 파헤치기 - 뿌차이 천머우](https://www.cnblogs.com/cbvlog/p/15636683.html) (중국어) (중국어 글)

- [그림과 글로 풀어 보는 Nacos 설정 센터 구현 - Juejin](https://juejin.cn/post/6844904050840993805) (중국어) (코드를 과도하게 붙여 넣지 않고 원리를 아주 명확하게 설명합니다) (중국어 글)

- [Nacos는 어떤 문제를 해결해 줄까? — 설정 관리편 - 알리바바 미들웨어](https://nacos.io/zh-cn/blog/5w1h-what.html) (중국어 글)

### API 게이트웨이

게이트웨이는 요청 전달, 보안 인증(신원/권한 인증), 트래픽 제어, 로드 밸런싱, Circuit Breaker와 서비스 저하(Fallback), 로그, 모니터링, 파라미터 검증, 프로토콜 변환 등의 기능을 제공합니다.

API 게이트웨이의 기초 지식과 기술 선정은 제가 쓴 [API 게이트웨이 기초 지식 정리](../distributed-system/api-gateway.md)를 읽어 보시길 권합니다.

Spring Cloud를 사용하는 프로젝트라면 [Spring Cloud Gateway](https://docs.spring.io/spring-cloud-gateway/reference/)를 선택할 수 있습니다. WebFlux와 Web MVC 두 가지 기술 스택을 지원하므로, 튜토리얼을 따라 할 때 둘을 구분해야 합니다. 처음에는 라우트 하나를 설정해 경로에 따라 요청을 백엔드 서비스로 전달해 보고, 그다음 Filter로 요청 헤더를 추가해 보시길 권합니다.

아래는 괜찮다고 생각하는 학습 자료입니다.

- [Spring Cloud Gateway 자주 묻는 질문 정리 - JavaGuide](../distributed-system/spring-cloud-gateway-questions.md)
- [6000자 | 그림 16장 | Spring Cloud Gateway의 원리 깊이 이해하기 - 우콩의 아키텍처 이야기](https://mp.weixin.qq.com/s/XjFYsP1IUqNzWqXZdJn-Aw) (중국어) (중국어 글)
- [Spring Cloud Gateway 목숨을 건 연쇄 10문? - 뿌차이 천머우](https://www.cnblogs.com/cbvlog/p/15493160.html) (중국어) (중국어 글)
- [Spring Cloud Gateway와 알리바바 Sentinel 통합 게이트웨이 Rate Limiting 실전! - 뿌차이 천머우](https://www.cnblogs.com/cbvlog/p/15512189.html) (중국어) (중국어 글)
- [Spring Cloud Gateway 실전: Rate Limiting편 - aneasystone](https://www.aneasystone.com/archives/2020/08/spring-cloud-gateway-current-limiting.html) (일반적인 Rate Limiting 알고리즘과 컴포넌트를 모두 소개합니다) (중국어 글)

### 설정 센터

서비스에 설정 파일이 하나뿐이라면 파라미터 하나를 바꾸는 일은 간단합니다. 하지만 같은 서비스를 십여 개 인스턴스로 배포했다면, 어느 인스턴스가 이미 새 설정을 쓰고 있는지 어떻게 알 수 있을까요? 설정을 잘못 넣었을 때는 어떻게 되돌릴까요?

앞에서 배운 Nacos를 계속 사용해서 알림 서비스의 타임아웃 값을 설정 센터에 넣어 볼 수 있습니다. 값을 수정한 뒤에는 실제로 요청을 보내 보면서 새 값이 언제 적용되는지 확인합니다. 핵심은 애플리케이션이 설정을 언제 읽는지, 어떻게 갱신하는지, 그리고 설정 센터를 잠시 사용할 수 없을 때 어떻게 되는지를 파악하는 것입니다. 프로젝트에서는 Spring Cloud Config, Apollo, Kubernetes ConfigMap을 쓰게 될 수도 있습니다.

### 분산 ID

ID는 데이터의 고유 식별자이고, 분산 ID는 분산 시스템에서의 ID입니다.

분산 ID 해결 방안은 다양합니다. 예를 들면 다음과 같습니다.

- 알고리즘: UUID, Snowflake
- 오픈 소스 프레임워크: UidGenerator(바이두), Leaf(메이퇀), Tinyid(디디), IdGenerator(개인)

이 부분은 비교적 간단하므로 아래 두 글을 읽으며 학습하길 권합니다.

- [분산 ID 소개 & 구현 방안 정리](../distributed-system/distributed-id.md)
- [분산 ID 설계 가이드](../distributed-system/distributed-id-design.md)

### 분산 트랜잭션

마이크로서비스 아키텍처에서는 하나의 시스템이 여러 개의 작은 마이크로서비스로 분리됩니다.

각 마이크로서비스는 서로 다른 머신에 배포될 수 있고, 각자 전용 데이터베이스를 가질 수 있습니다. 이 경우 일련의 작업이 여러 마이크로서비스와 여러 데이터베이스에 걸칠 수 있습니다.

예를 들어 전자 상거래 시스템에서 주문을 생성하면 주문 서비스(주문 수 +1), 재고 서비스(재고 -1) 등 여러 서비스가 관여하는 경우가 많고, 이 서비스들은 각자 전용 데이터베이스를 가집니다.

![분산 트랜잭션 개념도](https://cdn.jsdelivr.net/gh/javaguide-tech/blog-images-6@main/12-04-1/%E5%88%86%E5%B8%83%E5%BC%8F%E4%BA%8B%E5%8A%A1%E7%A4%BA%E6%84%8F%E5%9B%BE.png)

**그렇다면 이 일련의 작업이 모두 성공하거나 모두 실패하도록 보장하려면 어떻게 해야 할까요?**

이때는 데이터베이스 트랜잭션만으로는 부족합니다! **분산 트랜잭션**이라는 개념을 도입해야 합니다!

자주 쓰는 분산 트랜잭션 해결 방안은 Seata와 Hmily입니다.

1. [Apache Seata](https://seata.apache.org/zh-cn/): Seata는 오픈 소스 분산 트랜잭션 솔루션으로, 마이크로서비스 아키텍처에서 고성능이면서 사용하기 쉬운 분산 트랜잭션 서비스를 제공하는 것을 목표로 합니다.
2. [Hmily](https://gitee.com/shuaiqiyu/hmily "Hmily"): 금융급 분산 트랜잭션 솔루션입니다.

현재 중국에서는 Seata가 많이 쓰이므로 이쪽을 학습하길 권합니다.

### 분산 트레이싱

API 응답이 느릴 때, 데이터베이스 조회가 느린 것인지 알림 서비스를 기다리고 있는 것인지 어떻게 알 수 있을까요? [Spring Boot의 트레이싱 예제](https://docs.spring.io/spring-boot/reference/actuator/tracing.html)를 따라 Micrometer Tracing을 연동하고, Zipkin에서 같은 요청이 거쳐 간 서비스를 찾아 시간이 어느 단계에 쓰였는지 확인해 보세요.

이런 도구는 하나를 골라 직접 써 보면 충분합니다. 예를 들어 소속 팀이 [Apache SkyWalking](https://skywalking.apache.org/)을 쓴다면, 먼저 Trace ID로 요청 하나를 찾아보고 로그와 대조해 예외를 짚어내는 방법부터 익히세요.

## 고성능 (심화)

### CDN (개념과 원리만 알면 충분)

CDN은 정적 리소스를 여러 지역에 분산시켜 가까운 곳에서 접근하게 함으로써 정적 리소스 접근 속도를 높이고 서버와 대역폭의 부담을 줄이는 기술입니다.

CDN의 기본 개념과 원리를 알고 클라우드 업체가 제공하는 기성 CDN 서비스를 쓸 줄만 알면 되므로 시간이 많이 들지 않습니다. 제가 쓴 [CDN 자주 묻는 질문 정리](../high-performance/cdn.md)를 읽어 보시길 권합니다.

### 메시지 큐

알림이 몇 초 늦게 도착해도 괜찮다면, 알림 발송을 비동기 처리로 바꾸는 것을 고려해 볼 수 있습니다. 메시지 큐를 도입한 뒤에는 직접 검증해 볼 만한 문제가 두 가지 더 있습니다. 데이터베이스 트랜잭션은 커밋되었는데 메시지가 발송되지 않았다면 어떻게 다시 보낼까요? 같은 메시지가 중복 소비되었을 때 알림이 두 번 나가는 것을 어떻게 막을까요?

자주 쓰는 메시지 큐로는 [RocketMQ](https://github.com/apache/rocketmq), [Kafka](https://github.com/apache/kafka), [RabbitMQ](https://github.com/rabbitmq/rabbitmq-server), [Pulsar](https://github.com/apache/pulsar)가 있습니다.

RocketMQ와 Kafka 중 하나를 골라 깊이 학습하고, 나머지 메시지 큐는 알아 두는 정도면 충분합니다.

메시지 큐의 기본 개념과 기술 선정에 대한 소개는 제가 쓴 [메시지 큐 기초 지식 정리](../high-performance/message-queue/message-queue.md)를 읽어 보시길 권합니다.

Kafka, RocketMQ, RabbitMQ의 학습 자료는 [메시지 큐 주제](../high-performance/message-queue/)에 정리해 두었으니, 자신의 프로젝트에서 사용하는 미들웨어에 맞춰 골라 읽어 보시면 됩니다.

### 읽기/쓰기 분리 & 샤딩 (개념과 원리만 알면 충분)

읽기/쓰기 분리는 일부 조회를 읽기 전용 복제본(replica)에 나눠 맡겨 마스터의 읽기 부담을 줄여 줍니다. [마스터-슬레이브 복제](https://dev.mysql.com/doc/refman/8.4/en/replication.html)의 지연에는 특히 주의해야 합니다. 예를 들어 사용자가 닉네임을 막 바꾸고 페이지를 새로 고쳤는데 요청이 아직 동기화되지 않은 슬레이브로 가면, 이전 닉네임이 다시 보일 수 있습니다. 최신 결과를 즉시 읽어야 하는 조회는 마스터로 보내는 방안을 고려할 수 있습니다.

![읽기/쓰기 분리 개념도](../images/oss/github/javaguide/high-performance/read-and-write-separation-and-library-subtable/read-and-write-separation.png)

단일 테이블의 데이터량이나 단일 데이터베이스의 부하가 점점 커진다면, 먼저 슬로우 쿼리와 인덱스를 점검해 병목이 어디에 있는지 확인한 뒤 샤딩을 검토합니다. 예를 들어 주문 테이블을 사용자 ID 기준으로 나누면 특정 사용자의 주문을 조회하기는 편하지만, 판매자 기준으로 주문을 조회하려면 여러 테이블에 접근해야 할 수 있습니다. [Apache ShardingSphere](https://shardingsphere.apache.org/document/current/cn/overview/)(중국어)와 함께 살펴보면 샤딩과 라우팅을 이해하는 데 도움이 됩니다.

![샤딩](../images/oss/java-guide-blog/662ea3bda90061d0b40177e3a46fefc3.jpg)

입문 단계에서는 이런 트레이드오프를 먼저 분명히 이해해 두세요. 자세한 내용은 [읽기/쓰기 분리 & 샤딩 자주 묻는 질문 정리](../high-performance/read-and-write-separation-and-library-subtable.md)를 참고하시기 바랍니다.

### 로드 밸런싱

같은 서비스의 인스턴스를 두 개 띄우고, 각 인스턴스의 로그에 서로 다른 표시를 남깁니다. Nginx를 통해 같은 API를 여러 번 요청하면서 요청이 어느 인스턴스로 들어갔는지 관찰합니다. 이것이 서버 측 로드 밸런싱입니다. 호출하는 쪽에서 인스턴스 목록을 받아 직접 하나를 골라 요청을 보내면 클라이언트 측 로드 밸런싱이며, [Spring Cloud LoadBalancer](https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/loadbalancer.html)로 연습할 수 있습니다.

로드 밸런싱의 주요 개념, 알고리즘, 기술 방안은 이 글을 보세요: [로드 밸런싱 자주 묻는 질문 정리](../high-performance/load-balancing.md).

## 고가용성 (심화)

예를 들어, 전자상거래 대형 프로모션 기간에 방문량이 갑자기 늘어나고 상품 추천 서비스도 자주 타임아웃이 난다면, 사용자가 계속 정상적으로 주문할 수 있도록 하려면 어떻게 해야 할까요?

### Rate Limiting & 서비스 저하 & Circuit Breaker

- **Rate Limiting**은 단위 시간 내에 통과시키는 요청량을 제어할 수 있습니다. 예를 들어 주문 인터페이스의 처리 능력을 넘는 요청은 바로 거부하고, 사용자에게 잠시 후 다시 시도하라고 안내합니다.
- **서비스 저하**(Fallback)는 부차적인 기능을 일시적으로 꺼 둘 수 있습니다. 예를 들어 상품 상세 페이지에서 추천 상품을 잠시 보여 주지 않고 주문 진입점은 그대로 유지합니다.
- **Circuit Breaker**는 추천 서비스가 계속 타임아웃되거나 실패율이 너무 높을 때 그 서비스에 대한 호출을 일시적으로 멈추고, 일정 시간이 지난 뒤 복구를 다시 시도할 수 있습니다. Circuit Breaker가 동작한 뒤에는 페이지에 위의 서비스 저하 방안을 적용할 수 있습니다.

서비스 Rate Limiting에 대한 소개는 제가 쓴 [서비스 Rate Limiting 상세 설명](../high-availability/limit-request.md)을 읽어 보시길 권합니다. 일반적인 Rate Limiting 알고리즘과 단일 머신 및 분산 Rate Limiting 기술 방안을 소개합니다.

직접 해 보고 싶다면 [Sentinel 공식 문서](https://sentinelguard.io/zh-cn/docs/introduction.html)의 트래픽 제어와 [Circuit Breaker 및 서비스 저하](https://sentinelguard.io/zh-cn/docs/circuit-breaking.html)를 보세요. 오래된 프로젝트에서 [Hystrix](https://github.com/Netflix/Hystrix)를 쓰고 있다면 [Sentinel과 Hystrix의 차이](https://github.com/alibaba/Sentinel/wiki/Sentinel-与-Hystrix-的对比)와 [자주 쓰는 Rate Limiting 및 서비스 저하 컴포넌트 비교](https://github.com/alibaba/Sentinel/wiki/常用限流降级组件对比)를 함께 대조해 보면 됩니다.

그 밖에 괜찮다고 생각하는 학습 자료를 더 추천합니다.

- [알리바바 Rate Limiting 신기 Sentinel 목숨을 건 연쇄 17문? - 뿌차이 천머우](https://mp.weixin.qq.com/s/w8lhJfhLdh7POpPw2MyPwA) (중국어) (중국어 글)
- [Sentinel은 왜 이렇게 강력할까, 뒤의 구현 원리를 파헤쳐 봤다 - 싼유의 Java 일지](https://mp.weixin.qq.com/s/FewOTrevjiCfooVIVwo4Xg) (중국어) (중국어 글)
- [Sentinel 흐름 제어 슬라이딩 윈도 알고리즘 설계 - 라오저우의 아키텍처 이야기](https://mp.weixin.qq.com/s/Q3C3DxtCJvTE5CCl3EWF9w) (중국어) (중국어 글)

### 대기열

요청을 나중에 처리해도 된다면, 블로킹 큐나 메시지 큐에 요청 일부를 잠시 쌓아 둘 수 있습니다. 큐 길이를 제한해 보고, 큐가 가득 찬 뒤 새 요청이 얼마나 기다려야 하는지, 언제 요청을 거부해야 하는지 살펴보세요.

### 클러스터

같은 서비스를 서로 다른 서버에 배포합니다. 인스턴스 하나를 중지해 보고, 로드 밸런서가 장애를 발견하기까지 얼마나 걸리는지, 나머지 인스턴스가 요청을 처리할 수 있는지 관찰해 보세요.

### 타임아웃과 재시도 메커니즘

**호출이 타임아웃되었다는 것은 호출한 쪽이 제때 결과를 받지 못했다는 사실만 말해 줄 뿐입니다.** 예를 들어 주문은 이미 정상적으로 생성되었는데 응답이 네트워크에서 유실될 수 있습니다. 사용자가 같은 요청을 다시 제출하면, 서버는 중복 요청임을 식별해 주문이 한 건 더 만들어지는 일을 막을 수 있어야 합니다.

![주문 생성은 성공했지만 응답이 유실된 경우, 원래 번호 R1로는 기존 주문을 조회할 수 있지만 R2로 바꿔 다시 제출하면 주문이 한 건 더 만들어질 수 있음](../images/oss/projects/shared/timeout-retry-application-id.webp)

먼저 해당 호출을 안전하게 재시도할 수 있는지 따져 봐야 합니다. 파라미터 오류는 그대로 다시 보내 봐야 소용이 없습니다. 일시적인 네트워크 장애라면 해당 작업이 [멱등성](../high-availability/idempotency.md)을 갖추었는지 확인한 뒤, 전체 요청에 남은 시간을 기준으로 [재시도 횟수와 간격](../high-availability/timeout-and-retry.md)을 정합니다. 게이트웨이, 호출자, 클라이언트 라이브러리가 각자 재시도하면 하위 서비스가 가장 바쁜 순간에 더 많은 요청을 받기 쉽습니다.

## 클라우드 네이티브 (선택)

아직 Java 서비스를 직접 배포해 본 적이 없다면 먼저 [Docker](#docker) 절로 돌아가세요. 클라우드 네이티브를 더 배우고 싶다면, 익숙한 서비스로 배포, 업데이트, 롤백을 연습해 보면 좋습니다.

1. 애플리케이션을 이미지로 만들어 [Kubernetes Deployment](https://kubernetes.io/zh-cn/docs/concepts/workloads/controllers/deployment/)로 레플리카 두 개를 배포하고, Pod 하나를 중지시켜 레플리카가 어떻게 다시 채워지는지 확인합니다.
2. 이미지를 업데이트하고 롤링 업데이트 중에 API가 계속 사용 가능한지 관찰합니다. 문제가 있는 버전을 일부러 배포해 이벤트와 로그로 문제를 찾아내고, 직전의 정상 버전으로 롤백해 봅니다.
3. 테스트 실행, 이미지 빌드, 테스트 환경 배포 단계를 CI/CD 파이프라인에 넣고, 테스트가 실패하면 배포가 계속 진행되는지 검증합니다.

이미 마이크로서비스를 하고 있다면 게이트웨이, 모니터링/경보, Service Mesh도 살펴볼 수 있습니다. 구체적으로 무엇을 배울지는 프로젝트를 어떻게 배포하고 운영 중인 문제를 어떻게 추적하는지에 맞춰 정하세요.

예전에 클라우드 네이티브를 소개하는 글을 쓴 적이 있으니 한번 보세요: [클라우드 네이티브 시대, 개발자는 어떤 역량을 갖춰야 할까?](https://mp.weixin.qq.com/s/ZVbwNnvRwXxQqk7A-OA27g) (중국어) (중국어 글).

또한 이 글도 추천합니다: [2024년 클라우드 네이티브 아키텍처에는 어떤 기술 스택이 필요한가](https://crossoverjie.top/2024/04/11/ob/2024-cloud-native/) (중국어 글).

## AI 애플리케이션 개발 (확장 로드맵)

백엔드 인터페이스를 독립적으로 개발하고 테스트할 수 있다면, AI 애플리케이션을 만들기 위해 대규모 언어 모델 API 연동을 시도해 볼 수 있습니다. 아래 글들은 필요에 따라 읽으면 됩니다.

- [Java/Go 개발자를 위한 AI 애플리케이션 개발 및 Agent 학습 로드맵 (2026 최신판)](./java-to-ai-roadmap.md): 백엔드 개발자를 대상으로 대규모 언어 모델 기초, LLM API, Prompt, RAG, Agent, 엔지니어링, 프로젝트 실전으로 나누어 학습 경로를 구성했습니다.
- [백엔드 개발자의 AI Agent 전환 학습 조언 (2026 최신판)](./backend-to-ai-agent-roadmap.md): AI로 전환해야 할지, Java AI와 Python AI 중 무엇을 고를지, 어떤 직무에 지원할 수 있을지 확신이 없다면 이 글을 먼저 보세요.
- [AI 애플리케이션 개발 지식 체계](../ai/README.md): 학습 로드맵과 별도로 체계적으로 정리한 글 모음의 시작 페이지로, 대규모 언어 모델 기초, Agent, RAG, MCP, Prompt 엔지니어링, 평가, AI 시스템 설계를 다룹니다.
- [AI 코딩 실천 가이드](../ai-coding/README.md): 일상 코딩 효율을 높이는 로드맵으로, Claude Code, Codex, AI IDE, CLI Agent, 컨텍스트 관리, AI 보조 개발 워크플로를 중점적으로 다룹니다.

## 정리

이 글에는 책, 영상, 면접 문제가 꽤 많이 나와 있습니다. 같은 지식 포인트라면 자신에게 맞는 자료를 하나 골라 먼저 학습을 시작하면 됩니다. 예를 들어 영상을 보며 Spring Boot를 배웠다면, 입문 영상을 다시 찾아 처음부터 볼 필요는 없습니다.

기초를 다진 뒤에는 코드를 직접 작성하는 데 시간을 더 쓰길 권합니다. [오픈소스 실전 프로젝트](../open-source-project/practical-project.md)에서 관심이 가는 프로젝트를 하나 골라 먼저 실행해 본 다음, 기능 하나를 스스로 고쳐 보세요. 고치는 과정에서 문제가 생기면 해당 문서와 소스 코드를 찾아보는 편이 기억에 훨씬 오래 남습니다.

## Java를 다 배웠다면, 프로젝트는 어떻게 만들까요?

Spring Boot까지 배웠다면 이력서 평가 기능을 한번 만들어 보세요. 먼저 이력서를 업로드하는 API를 작성하고, 이력서 속 텍스트를 추출한 다음, 대규모 언어 모델을 연동해 이력서에 점수를 매기면 됩니다.

평가에 30초나 걸린다면 사용자는 계속 업로드 페이지에 머물러 있어야 할까요? 평가 작업을 Redis Stream에 맡기고, 백그라운드 처리가 끝나면 사용자가 다시 돌아와 리포트를 확인하도록 만들어 보세요.
