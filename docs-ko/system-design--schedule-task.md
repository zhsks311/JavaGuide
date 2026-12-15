---
title: Java 스케줄 작업 상세 설명
category: 시스템 설계
icon: "mdi:clock-outline"
description: "Java 스케줄 작업과 지연 작업을 체계적으로 설명합니다: Timer, ScheduledThreadPoolExecutor, DelayQueue, 타이밍 휠, Spring @Scheduled(Cron 표현식), 그리고 Quartz, XXL-JOB, ElasticJob, PowerJob 등 분산 작업 스케줄링 프레임워크의 선택 비교와 적용 상황(주문 시간 초과 취소/정기 백업/정기 크롤링)."
head:
  - - meta
    - name: keywords
      content: 스케줄 작업,Quartz,Elastic-Job,XXL-JOB,PowerJob
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/schedule-task.md

## 왜 스케줄 작업이 필요할까?

아주 흔한 업무 시나리오 몇 가지를 살펴보겠습니다.

1. 어떤 시스템은 새벽 1시에 데이터 백업을 해야 합니다.
2. 어떤 전자상거래 플랫폼은 사용자가 주문하고 30분 동안 결제하지 않으면 주문을 자동으로 취소해야 합니다.
3. 어떤 미디어 애그리게이션 플랫폼은 10분마다 특정 웹사이트의 데이터를 동적으로 수집해 활용합니다.
4. 어떤 블로그 플랫폼은 글 예약 발행을 지원합니다.
5. 어떤 펀드 플랫폼은 매일 밤 정해진 시간에 사용자의 당일 수익 현황을 계산해 최신 데이터를 사용자에게 푸시합니다.
6. ……

이런 시나리오는 대부분 특정 시점에 어떤 일을 해야 하는 경우, 즉 정해진 시간에 또는 일정 시간이 지난 뒤에 어떤 일을 해야 하는 경우입니다.

- 스케줄 작업: 지정된 시각에 특정 작업을 실행합니다. 예를 들어 매일 아침 8시, 매주 월요일 오후 3시 등입니다. 스케줄 작업은 데이터 백업, 로그 정리, 리포트 생성 같은 주기적인 작업에 쓸 수 있습니다.
- 지연 작업: 일정한 지연 시간이 지난 뒤 특정 작업을 실행합니다. 예를 들어 10분 후, 3시간 후 등입니다. 지연 작업은 주문 취소, 푸시 알림, 모바일 메신저의 금전 선물(홍바오) 회수 같은 비동기 작업에 쓸 수 있습니다.

두 작업은 적용 상황이 다르지만, 핵심 아이디어는 모두 작업의 실행 시각을 미래의 어느 시점으로 잡아 의도한 스케줄링 효과를 얻는 것입니다.

## 단일 서버 스케줄 작업

### Timer

`java.util.Timer`는 JDK 1.3부터 지원된 스케줄 작업 구현 방식입니다.

`Timer`는 내부적으로 `TaskQueue`라는 클래스에 스케줄 작업을 저장합니다. 이 클래스는 최소 힙 기반으로 구현된 우선순위 큐입니다. `TaskQueue`는 작업의 다음 실행 시각까지 남은 시간의 크기에 따라 작업을 정렬하여, 힙의 최상단에 있는 작업이 가장 먼저 실행되도록 보장합니다. 이렇게 하면 작업을 실행해야 할 때 매번 힙의 최상단 작업만 꺼내 실행하면 됩니다!

`Timer`는 사용법이 비교적 간단합니다. 다음과 같이 하면 1초 뒤에 실행되는 스케줄 작업을 만들 수 있습니다.

```java
// 예제 코드:
TimerTask task = new TimerTask() {
    public void run() {
        System.out.println("현재 시간: " + new Date() + "\n" +
                "스레드 이름: " + Thread.currentThread().getName());
    }
};
System.out.println("현재 시간: " + new Date() + "\n" +
        "스레드 이름: " + Thread.currentThread().getName());
Timer timer = new Timer("Timer");
long delay = 1000L;
timer.schedule(task, delay);


//출력:
현재 시간: Fri May 28 15:18:47 CST 2021
스레드 이름: main
현재 시간: Fri May 28 15:18:48 CST 2021
스레드 이름: Timer
```

다만 결함이 많습니다. 각 `Timer`는 백그라운드 스레드 하나만 사용해 모든 작업을 직렬로 실행하므로, 어떤 작업이 오래 걸리면 다른 작업이 밀립니다. `TimerTask#run()`이 처리되지 않은 런타임 예외나 에러를 던지면 해당 `Timer`의 유일한 실행 스레드가 종료되어 이후 작업도 더 이상 스케줄링되지 않습니다. 이 동작을 "`Timer`는 `InterruptedException`만 잡는다"라고 요약하는 것은 정확하지 않습니다.

`Timer` 클래스에는 다음과 같은 주석이 있습니다.

```JAVA
 * This class does not offer real-time guarantees: it schedules
 * tasks using the <tt>Object.wait(long)</tt> method.
 *Java 5.0 introduced the {@code java.util.concurrent} package and
 * one of the concurrency utilities therein is the {@link
 * java.util.concurrent.ScheduledThreadPoolExecutor
 * ScheduledThreadPoolExecutor} which is a thread pool for repeatedly
 * executing tasks at a given rate or delay.  It is effectively a more
 * versatile replacement for the {@code Timer}/{@code TimerTask}
 * combination, as it allows multiple service threads, accepts various
 * time units, and doesn't require subclassing {@code TimerTask} (just
 * implement {@code Runnable}).  Configuring {@code
 * ScheduledThreadPoolExecutor} with one thread makes it equivalent to
 * {@code Timer}.
```

대략적인 의미는 이렇습니다. `ScheduledThreadPoolExecutor`는 멀티 스레드로 스케줄 작업을 실행할 수 있고 기능이 더 강력하므로 `Timer`의 대체재입니다.

### ScheduledExecutorService

`ScheduledExecutorService`는 인터페이스이며 여러 구현 클래스가 있습니다. 가장 많이 쓰이는 것은 `ScheduledThreadPoolExecutor`입니다.

![](https://oss.javaguide.cn/javaguide/20210607154324712.png)

`ScheduledThreadPoolExecutor`는 그 자체가 스레드 풀이므로 작업을 동시에 실행할 수 있습니다. 또한 내부적으로 `DelayedWorkQueue`를 작업 큐로 사용합니다.

```java
// 예제 코드:
TimerTask repeatedTask = new TimerTask() {
    @SneakyThrows
    public void run() {
        System.out.println("현재 시간: " + new Date() + "\n" +
                "스레드 이름: " + Thread.currentThread().getName());
    }
};
System.out.println("현재 시간: " + new Date() + "\n" +
        "스레드 이름: " + Thread.currentThread().getName());
ScheduledExecutorService executor = Executors.newScheduledThreadPool(3);
long delay  = 1000L;
long period = 1000L;
executor.scheduleAtFixedRate(repeatedTask, delay, period, TimeUnit.MILLISECONDS);
Thread.sleep(delay + period * 5);
executor.shutdown();
//출력:
현재 시간: Fri May 28 15:40:46 CST 2021
스레드 이름: main
현재 시간: Fri May 28 15:40:47 CST 2021
스레드 이름: pool-1-thread-1
현재 시간: Fri May 28 15:40:48 CST 2021
스레드 이름: pool-1-thread-1
현재 시간: Fri May 28 15:40:49 CST 2021
스레드 이름: pool-1-thread-2
현재 시간: Fri May 28 15:40:50 CST 2021
스레드 이름: pool-1-thread-2
현재 시간: Fri May 28 15:40:51 CST 2021
스레드 이름: pool-1-thread-2
현재 시간: Fri May 28 15:40:52 CST 2021
스레드 이름: pool-1-thread-2
```

`Timer`든 `ScheduledExecutorService`든 Cron 표현식으로 작업의 구체적인 실행 시각을 지정할 수는 없습니다.

### DelayQueue

`DelayQueue`는 JUC 패키지(`java.util.concurrent`)가 제공하는 지연 큐입니다. 주문 후 15분 동안 결제하지 않으면 바로 취소하는 것 같은 지연 작업을 구현하는 데 쓰입니다. `BlockingQueue`의 한 종류이며, 내부적으로는 `PriorityQueue` 기반으로 구현된 무한 큐(Unbounded Queue)이고 스레드 안전합니다. `PriorityQueue`에 대해서는 제가 쓴 [PriorityQueue 소스 분석](https://javaguide.cn/java/collection/priorityqueue-source-code.html) (중국어 글) 을 참고하세요.

![BlockingQueue의 구현 클래스](https://oss.javaguide.cn/github/javaguide/java/collection/blocking-queue-hierarchy.png)

`DelayQueue`와 `Timer/TimerTask`는 모두 지연 스케줄링의 기반으로 쓸 수 있습니다. `DelayQueue`는 우선순위 큐로 `Delayed` 인터페이스를 구현한 요소를 관리하며, 지연 시간이 만료된 요소만 꺼낼 수 있습니다. 하지만 작업을 실행할 스레드를 직접 만들어 주지는 않으므로, 보통은 소비 루프를 작성하고 적절한 실행기(Executor)를 선택해야 합니다. 반면 `Timer`는 자체 실행 스레드를 가지고 있습니다. 둘 다 생성 이후에도 계속 작업을 추가할 수 있고 작업 취소나 제거도 지원합니다. "`Timer`는 생성 시점에만 작업을 지정할 수 있다"는 말은 사실이 아닙니다.

`DelayQueue`에 대한 자세한 소개는 제가 쓴 [`DelayQueue` 소스 분석](https://javaguide.cn/java/collection/delayqueue-source-code.html) (중국어 글) 을 참고하세요.

### Spring Task

Spring이 제공하는 `@Scheduled` 애너테이션만으로 스케줄 작업을 정의할 수 있어 매우 편리합니다!

```java
/**
 * cron：Cron 표현식 사용. 매분 1초, 2초에 실행
 */
@Scheduled(cron = "1-2 * * * * ? ")
public void reportCurrentTimeWithCronExpression() {
  log.info("Cron Expression: The time is now {}", dateFormat.format(new Date()));
}

```

저는 대학 시절 SSM으로 만든 기업용 프로젝트에서 스케줄 작업을 Spring Task로 구현했습니다.

그리고 Spring Task는 **Cron 표현식**도 지원합니다. Cron 표현식은 주로 스케줄 작업(정기 작업) 시스템에서 실행 시각이나 실행 빈도를 정의하는 표현식으로, 매우 강력합니다. Cron 표현식으로 스케줄 작업을 매일 또는 매월 언제 실행할지 등을 설정할 수 있습니다. 스케줄 작업을 공부한다면 Cron 표현식은 반드시 중점적으로 살펴봐야 합니다. 온라인 Cron 표현식 생성기를 하나 추천합니다: [http://cron.qqe2.com/](http://cron.qqe2.com/) .

다만 Spring 자체 스케줄링은 단일 서버만 지원하고 제공하는 기능도 비교적 단순합니다. 예전에 쓴 글 [《5분 만에 이해하는 Spring Boot에서 Schedule Tasks 사용법》](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247485563&idx=1&sn=7419341f04036a10b141b74624a3f8c9&chksm=cea247b0f9d5cea6440759e6d49b4e77d06f4c99470243a10c1463834e873ca90266413fbc92&token=2133161636&lang=zh_CN#rd) (중국어 글) 이 있으니, 잘 모르시는 분은 참고하세요.

Spring은 `TaskScheduler`를 통해 스케줄링 추상화를 제공하며, 하나의 기반 구현으로 고정되어 있지 않습니다. 자주 쓰는 `ThreadPoolTaskScheduler`는 내부적으로 `ScheduledExecutorService`에 위임하며, Jakarta EE 같은 환경에서는 컨테이너가 관리하는 스케줄러를 사용할 수도 있습니다. `@Scheduled` 자체는 클러스터 조율 기능을 제공하지 않으므로, 같은 애플리케이션을 여러 인스턴스로 배포하면 각 인스턴스가 모두 작업을 트리거할 수 있습니다.

**장단점 요약:**

- 장점: 간단하고 가벼우며 Cron 표현식을 지원합니다.
- 단점: 기능이 단순합니다.

### 타이밍 휠

Kafka, Dubbo, ZooKeeper, Netty, Caffeine, Akka에는 모두 타이밍 휠(Timing Wheel) 구현이 있습니다.

타이밍 휠은 간단히 말해 원형 큐(보통 배열 기반으로 구현)이며, 큐의 각 요소(시간 칸)에는 스케줄 작업 목록을 저장할 수 있습니다.

타이밍 휠의 각 시간 칸은 타이밍 휠의 기본 시간 단위, 즉 시간 정밀도를 나타냅니다. 1초에 한 칸씩 움직인다면 이 타이밍 휠의 최고 정밀도는 1초입니다(즉 3초와 3.9초는 같은 시간 칸에 들어갑니다).

아래 그림은 시간 칸이 12개인 타이밍 휠로, 한 바퀴를 도는 데 12초가 걸립니다. 3초 뒤에 실행될 스케줄 작업을 새로 만들어야 한다면 인덱스 3의 시간 칸에 작업을 넣으면 됩니다. 9초 뒤에 실행될 스케줄 작업을 새로 만들어야 한다면 인덱스 9의 시간 칸에 작업을 넣으면 됩니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/schedule-task/one-layers-of-time-wheel.png)

그렇다면 13초 뒤에 실행될 스케줄 작업을 만들어야 한다면 어떻게 할까요? 이때는 **바퀴 수(라운드 수)** 개념을 도입할 수 있습니다. 작업은 여전히 인덱스 1의 시간 칸에 위치하며, 기다려야 하는 남은 라운드 수를 함께 기록합니다. 한 바퀴를 완전히 돈 뒤 1초가 더 지나야 실행됩니다. 현재 칸을 라운드 수에 포함하는지에 대한 규칙은 구현마다 다를 수 있으므로, 구체적인 구현을 떠나 2바퀴라고 고정해서 쓰면 안 됩니다.

바퀴 수를 늘리는 방법 외에 **다층 타이밍 휠**(손목시계와 유사)도 있으며, Kafka가 이 방식을 사용합니다.

아래 그림의 타이밍 휠로 이해를 돕기 위해 예를 들어 보겠습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/schedule-task/three-layers-of-time-wheel.png)

위 그림의 타이밍 휠(ms -> s)에서 1층의 시간 정밀도는 1, 2층은 20, 3층은 400입니다. 350초 뒤에 실행될 작업 A를 추가한다고 해 보겠습니다(현재 시각은 0초). 이 작업은 2층(2층의 시간 범위가 20\*20=400>350이므로)의 350/20=17번째 시간 칸에 놓입니다.

1층이 17바퀴를 돌면 340초가 지나고, 이때 2층의 포인터는 17번째 시간 칸에 도달합니다. 그러면 2층 17번째 칸의 작업이 1층으로 옮겨집니다.

작업 A는 이제 10초 뒤에 실행될 예정이므로 1층의 10번째 시간 칸으로 이동합니다.

이처럼 층 사이에서 작업이 이동하는 것을 타이밍 휠의 승강급이라고도 합니다. 손목시계에 빗대어 이해하면 됩니다!

**타이밍 휠은 대량의 타이머를 관리하는 시나리오에 적합합니다. 타이밍 휠의 층 수와 층별 슬롯 수가 유한한 일반적인 구현에서는, 슬롯 찾기, 삽입, 포인터 진행의 비용이 대체로 O(1)에 가깝게 가능합니다. 다만 특정 눈금의 실제 실행 비용은 만료된 작업 수, 계단식 이동(Cascade), 구체적인 구현에 따라 달라집니다.**

## 분산 스케줄 작업

### Redis

Redis로도 지연 작업을 만들 수 있습니다. Redis 기반으로 지연 작업 기능을 구현하는 방법은 크게 다음 두 가지입니다.

1. Redis 만료 이벤트 리스닝
2. Redisson에 내장된 지연 큐

### MQ

RocketMQ, RabbitMQ 같은 대부분의 메시지 큐는 스케줄/지연 메시지를 지원합니다. 스케줄 메시지와 지연 메시지는 본질적으로 같으며, 모두 서버가 메시지에 설정된 시간에 따라 특정 시각에 메시지를 컨슈머에게 전달해 소비하게 하는 방식입니다.

다만 MQ의 스케줄 메시지를 사용하기 전에 해당 제품과 버전의 제약을 반드시 확인해야 합니다. 예를 들어 RocketMQ 4.x의 공식 구현은 고정된 지연 레벨 18개를 제공하며 최대 2시간까지입니다. RocketMQ 5.x는 밀리초 단위 Unix 타임스탬프로 전달 시각을 설정하는 방식으로 바뀌었고, 기본 허용 최대 스케줄 범위는 24시간입니다. 두 버전의 메커니즘을 하나의 제한으로 합쳐 말할 수는 없습니다.

**장단점 요약:**

- **장점**: Spring과 통합할 수 있고, 분산을 지원하며, 클러스터를 지원하고, 성능이 괜찮습니다.
- **단점**: 기능이 부족하고, 유연하지 않으며, 메시지 신뢰성을 직접 보장해야 합니다.

## 분산 작업 스케줄링 프레임워크

분산 환경에서의 작업 샤딩과 고가용성 같은 고급 기능이 필요하다면 분산 작업 스케줄링 프레임워크를 사용해야 합니다.

일반적으로 분산 스케줄 작업의 실행에는 다음과 같은 역할이 관여합니다.

- **작업**: 우선 실행해야 할 작업 자체이며, 예약 글 발송 같은 구체적인 비즈니스 로직입니다.
- **스케줄러**: 다음은 스케줄링 센터로, 주로 작업 관리를 맡고 작업을 실행기에 할당합니다.
- **실행기**: 마지막은 실행기로, 스케줄러가 배정한 작업을 받아 실행합니다.

### Quartz

매우 인기 있는 오픈소스 작업 스케줄링 프레임워크로, 완전히 Java로 작성되었습니다. Quartz는 Java 스케줄 작업 분야의 맏형 또는 기준점이라 할 수 있으며, 다른 작업 스케줄링 프레임워크는 대부분 Quartz를 기반으로 개발되었습니다. 예를 들어 당당왕(Dangdang)의 `elastic-job`은 Quartz를 2차 개발한 분산 스케줄링 솔루션입니다.

Quartz는 Spring과 쉽게 통합할 수 있고, 동적 작업 추가와 클러스터를 지원합니다. 다만 사용이 번거롭고 API가 장황합니다.

또한 Quartz에는 내장 UI 관리 콘솔이 없습니다. 하지만 오픈소스 프로젝트 [quartzui](https://github.com/zhaopeiym/quartzui)로 이 문제를 해결할 수 있습니다.

그리고 Quartz도 분산 작업을 지원하기는 하지만, 데이터베이스 수준에서 DB 락 메커니즘으로 구현한 것이라 시스템 침투성이 심하고 노드 부하가 불균형한 등 단점이 매우 많습니다. 다소 가짜 분산 같은 면이 있습니다.

**장단점 요약:**

- 장점: Spring과 통합할 수 있고, 동적 작업 추가와 클러스터를 지원합니다.
- 단점: 분산 지원이 부실하고, 작업 시각화 관리를 지원하지 않으며, 사용이 번거롭습니다(같은 종류의 다른 프레임워크와 비교해서).

### Elastic-Job

ElasticJob은 처음에 당당왕이 오픈소스로 공개했으며, 과거에는 ElasticJob-Lite와 ElasticJob-Cloud 두 하위 프로젝트로 나뉘어 있었습니다. 이런 분류와 ElasticJob-Cloud의 Mesos 의존성은 초기 버전의 맥락이므로 현재 선택 기준표로 삼아서는 안 됩니다. 현재 공식 문서는 ElasticJob을 분산 작업 샤딩을 제공하는 경량 탈중앙화 솔루션으로 설명하며, 레지스트리 센터로 ZooKeeper와 etcd를 지원합니다.

`ElasticJob`은 분산 환경에서의 작업 샤딩과 고가용성, 작업 시각화 관리 등의 기능을 지원합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/schedule-task/elasticjob-feature-list.png)

아래는 초기 ElasticJob-Lite가 ZooKeeper를 레지스트리 센터로 사용하는 아키텍처 그림으로, 탈중앙화 스케줄링 개념을 이해하기 위한 것입니다. 현재 버전은 etcd도 지원하므로 그림 속 컴포넌트가 유일한 배포 방식이라고 생각해서는 안 됩니다.

![ElasticJob-Lite의 아키텍처 설계](https://oss.javaguide.cn/github/javaguide/system-design/schedule-task/elasticjob-lite-architecture-design.png)

이런 배포에서 ElasticJob은 중앙화된 스케줄링 서비스를 두지 않고, ZooKeeper를 사용해 각 노드의 작업 샤딩을 조율합니다. 현재 버전에서는 etcd를 레지스트리 센터로 선택할 수도 있습니다.

Elastic-Job의 스케줄링은 모두 실행기가 스스로 트리거합니다. 이런 설계를 탈중앙화 설계라고도 합니다(스케줄링과 처리를 모두 실행기가 단독으로 수행).

현재 공식 Spring Boot Starter는 Spring Bean과 설정 파일로 작업을 등록하며, `@ElasticJobConf` 애너테이션은 제공하지 않습니다. 아래는 ZooKeeper 레지스트리 센터를 예로 든 것입니다.

```java
@Component
public class TestJob implements SimpleJob {
    @Override
    public void execute(ShardingContext context) {
        System.out.printf("작업 이름: %s, 전체 샤드 수: %d, 현재 샤드 파라미터: %s%n",
                context.getJobName(),
                context.getShardingTotalCount(),
                context.getShardingParameter());
    }
}
```

```yaml
elasticjob:
  regCenter:
    serverLists: localhost:2181
    namespace: elasticjob-demo
  jobs:
    dayJob:
      elasticJobClass: com.example.job.TestJob
      cron: 0/10 * * * * ?
      shardingTotalCount: 2
      shardingItemParameters: 0=AAAA,1=BBBB
```

설정 속성과 레지스트리 센터 유형은 버전에 따라 달라지므로, 도입할 때는 사용하는 버전의 [Spring Boot Starter 문서](https://shardingsphere.apache.org/elasticjob/current/en/user-manual/usage/job-api/spring-boot-starter/)와 [레지스트리 센터 문서](https://shardingsphere.apache.org/elasticjob/current/en/user-manual/configuration/registry-center/)를 기준으로 해야 합니다.

**관련 주소:**

- GitHub 주소: <https://github.com/apache/shardingsphere-elasticjob>.
- 공식 웹사이트: <https://shardingsphere.apache.org/elasticjob/index_zh.html> .

**장단점 요약:**

- 장점: Spring과 통합할 수 있고, 분산을 지원하며, 클러스터를 지원하고, 성능이 괜찮으며, 작업 시각화 관리를 지원합니다.
- 단점: ZooKeeper나 etcd 같은 레지스트리 센터를 별도로 배포해야 하므로 시스템 복잡도와 유지 보수 비용이 늘어납니다.

### XXL-JOB

`XXL-JOB`은 2015년에 오픈소스로 공개된 우수한 경량 분산 작업 스케줄링 프레임워크로, 작업 시각화 관리, 탄력적인 스케일 아웃/인, 작업 실패 재시도와 알림, 작업 샤딩 등의 기능을 지원합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/schedule-task/xxljob-feature-list.png)

`XXL-JOB` 공식 사이트의 소개에 따르면 Quartz의 많은 부족한 점을 해결했습니다.

> Quartz는 오픈소스 작업 스케줄링 중 뛰어난 프레임워크로, 작업 스케줄링의 첫 번째 선택지입니다. 하지만 클러스터 환경에서 Quartz는 API 방식으로 작업을 관리하기 때문에 앞서 언급한 문제를 피할 수는 있지만, 다음과 같은 문제가 여전히 존재합니다.
>
> - 문제 1: API 호출 방식으로 작업을 조작하는 것은 사용자 친화적이지 않습니다.
> - 문제 2: 비즈니스 QuartzJobBean을 하위 데이터 테이블에 영속화해야 하므로 시스템 침투성이 매우 심각합니다.
> - 문제 3: 스케줄링 로직과 QuartzJobBean이 같은 프로젝트에 결합되어 있어, 스케줄링 작업 수가 점차 늘고 스케줄링 작업 로직도 점차 무거워지면 스케줄링 시스템의 성능이 비즈니스에 크게 제약받게 됩니다.
> - 문제 4: quartz는 내부적으로 "선점식"으로 DB 락을 획득하고 선점에 성공한 노드가 작업을 실행하므로, 노드 간 부하 편차가 매우 커집니다. 반면 XXL-JOB은 실행기를 통해 "협력 분배식"으로 작업을 실행하여 클러스터의 장점을 충분히 살리고 각 노드의 부하를 균형 있게 유지합니다.
>
> XXL-JOB은 quartz의 위와 같은 부족한 점을 보완했습니다.

`XXL-JOB`의 아키텍처 설계는 다음 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/schedule-task/xxljob-architecture-design-v2.1.0.png)

위 그림에서 볼 수 있듯이 `XXL-JOB`은 **스케줄링 센터**와 **실행기** 두 부분으로 구성됩니다. 스케줄링 센터는 주로 작업 관리, 실행기 관리, 로그 관리를 맡습니다. 실행기는 주로 스케줄링 신호를 받아 처리합니다. 또한 스케줄링 센터가 작업을 스케줄링할 때는 자체 개발한 RPC로 구현합니다.

Elastic-Job의 탈중앙화 설계와 달리, `XXL-JOB`의 이런 설계는 중앙화 설계(스케줄링 센터가 여러 실행기를 스케줄링해 작업 실행)라고 합니다.

`Quzrtz`와 마찬가지로 `XXL-JOB`도 데이터베이스 락 기반으로 작업을 스케줄링하므로 성능 병목이 있습니다. 하지만 일반적으로 작업량이 아주 많지 않다면 영향이 없으며, 대부분 회사의 요구를 충족할 수 있습니다.

현재 버전에서는 Spring Bean의 파라미터 없는 `void` 메서드에 `@XxlJob`을 사용하는 방식을 권장합니다. 작업 파라미터, 로그, 실행 결과는 `XxlJobHelper`로 처리합니다. `@JobHandler`나 `String` 파라미터를 받아 `ReturnT`를 반환하는 방식은 구버전 API입니다.

```java
@Component
public class MyApiJobHandler {

    @XxlJob("myApiJobHandler")
    public void execute() {
        String param = XxlJobHelper.getJobParam();
        XxlJobHelper.log("작업 파라미터: {}", param);
        // 비즈니스 로직 실행; 기본 실행 결과는 성공이며, 실패 시 XxlJobHelper.handleFail(...)을 호출할 수 있음
    }
}
```

![](https://oss.javaguide.cn/github/javaguide/system-design/schedule-task/xxljob-admin-task-management.png)

**관련 주소:**

- GitHub 주소: <https://github.com/xuxueli/xxl-job/>.
- 공식 소개: <https://www.xuxueli.com/xxl-job/> .

**장단점 요약:**

- 장점: 바로 사용할 수 있고(학습 비용이 비교적 낮음), Spring과 통합할 수 있으며, 분산과 클러스터를 지원하고, 작업 시각화 관리를 지원합니다.
- 단점: 동적 작업 추가를 지원하지 않습니다(꼭 동적으로 작업을 만들고 싶다면 가능하기는 합니다. 참고: [xxl-job issue277](https://github.com/xuxueli/xxl-job/issues/277)).

### PowerJob

매우 주목할 만한 분산 작업 스케줄링 프레임워크로, 분산 작업 스케줄링 분야의 신예입니다. 현재 OPPO, 징둥(JD), 중퉁(ZTO), 시스코 등 많은 회사가 도입했습니다.

이 프레임워크가 탄생한 배경도 꽤 흥미롭습니다. PowerJob의 작성자는 알리바바에서 인턴으로 일한 적이 있는데, 당시 알리바바는 사내 자체 개발한 SchedulerX(알리 클라우드 유료 제품)를 사용했습니다. 인턴 기간이 끝나고 PowerJob의 작성자는 알리바바를 떠났습니다. 그는 언젠가 SchedulerX가 요구를 충족하지 못할 때를 대비해 SchedulerX를 직접 만들어 보자고 생각했고, 그렇게 PowerJob이 탄생했습니다.

PowerJob에 얽힌 더 많은 이야기는 PowerJob 작성자의 영상 [《나와 나의 작업 스케줄링 미들웨어》](https://www.bilibili.com/video/BV1SK411A7F3/) (중국어 영상)에서 볼 수 있습니다. 간단히 요약하면 이렇습니다. "게임은 더 이상 재미없다, 나는 차세대 분산 작업 스케줄링 및 연산 프레임워크의 깃발을 들겠다!"

SchedulerX는 위안화로 결제하는 유료 제품이라 여기서는 자세히 소개하지 않습니다. PowerJob 공식 문서에서도 QuartZ, XXL-JOB, SchedulerX와 비교한 표가 있습니다. 아래 표는 프로젝트 측의 기능 비교이며 독립적인 벤치마크가 아닙니다. 성능과 용량은 여전히 버전, 데이터베이스, 배포 규모, 비즈니스 부하에 맞춰 검증해야 합니다.

|                  | QuartZ                                          | xxl-job                                      | SchedulerX 2.0                                           | PowerJob                                                          |
| ---------------- | ----------------------------------------------- | -------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------- |
| 스케줄 유형      | CRON                                            | CRON                                         | CRON, 고정 빈도, 고정 지연, OpenAPI                      | **CRON, 고정 빈도, 고정 지연, OpenAPI**                           |
| 작업 유형        | 내장 Java                                       | 내장 Java, GLUE Java, Shell, Python 등 스크립트 | 내장 Java, 외부 Java(FatJar), Shell, Python 등 스크립트 | **내장 Java, 외부 Java(컨테이너), Shell, Python 등 스크립트**     |
| 분산 연산        | 없음                                            | 정적 샤딩                                    | MapReduce 동적 샤딩                                      | **MapReduce 동적 샤딩**                                           |
| 온라인 작업 관리 | 지원 안 함                                      | 지원                                         | 지원                                                     | **지원**                                                          |
| 로그 화이트스크린화 | 지원 안 함                                    | 지원                                         | 지원 안 함                                               | **지원**                                                          |
| 스케줄링 방식 및 성능 | 데이터베이스 락 기반, 성능 병목 있음       | 데이터베이스 락 기반, 성능 병목 있음         | 알 수 없음                                               | **프로젝트 측은 락 없는(lock-free) 설계를 채택했다고 하며, 실제 용량은 부하 테스트 필요** |
| 알림 모니터링    | 없음                                            | 이메일                                       | 문자 메시지                                              | **WebHook, 이메일, 딩톡 및 사용자 정의 확장**                     |
| 시스템 의존성    | JDBC가 지원하는 관계형 데이터베이스(MySQL, Oracle...) | MySQL                                  | 위안화(유료)                                             | **Spring Data JPA가 지원하는 모든 관계형 데이터베이스(MySQL, Oracle...)** |
| DAG 워크플로     | 지원 안 함                                      | 지원 안 함                                   | 지원                                                     | **지원**                                                          |

## 스케줄 작업 방안 요약

단일 서버 스케줄 작업의 일반적인 해결책으로는 `Timer`, `ScheduledExecutorService`, `DelayQueue`, Spring Task, 타이밍 휠이 있습니다. 일반적인 Java 주기 작업이나 지연 작업에는 보통 `ScheduledExecutorService`나 Spring Task를 우선 사용합니다. 타이밍 휠은 타이머가 대량이고 일정한 시간 정밀도를 포기하는 대신 스케줄링 성능을 얻고 싶은 시나리오에 더 적합하며, 모든 단일 서버 작업의 기본 최선책은 아닙니다.

Redis와 MQ로도 분산 지연 트리거를 구현할 수 있지만, 보통 완전한 작업 오케스트레이션, 샤딩, 실패 보상, 시각화 관리는 제공하지 않습니다. 신뢰성 있는 MQ의 일반적인 전달 의미 체계는 "최소 한 번(At-Least-Once)"이어서, 타임아웃, 재시도, 장애 조치(Failover) 때 중복 전달이 생길 수 있으므로 소비 측에서 반드시 멱등성을 처리해야 합니다. 주기 작업은 스케줄러가 계속 새로운 트리거 이벤트를 만들어 내야 하며, 하나의 메시지가 "여러 번 소비될 수 있는가"와는 직접적인 관련이 없습니다. MQ는 주문 시간 초과 취소 같은 일회성 지연 트리거에 여전히 매우 적합하고, 스케줄링과 실행을 분리하는 데에도 쓸 수 있습니다.

어떤 방안을 선택하든 운영에 투입하기 전에 다음 의미 체계를 명확히 해야 합니다.

- 작업이 멱등한지, 중복 실행은 어떻게 처리하는지
- 애플리케이션이 중단되었거나 실행 시각을 놓쳤을 때 보충 실행할지, 건너뛸지, 합쳐서 실행할지
- 타임아웃, 재시도, 백오프, 최대 시도 횟수, Dead Letter/수동 보상 전략
- 시간대, 서머타임, 시계 역행(Clock Rollback), 클러스터 시계 편차의 처리 방식
- 클러스터에서 의도하지 않은 중복 스케줄링을 어떻게 막을지, 지연·성공률·재시도·적체에 대한 모니터링과 알림을 어떻게 구축할지

Quartz, Elastic-Job, XXL-JOB, PowerJob은 분산 스케줄링을 위한 전용 프레임워크로, 제공하는 분산 스케줄 작업 기능이 더 완전하고 강력하며 주기적인 스케줄 작업을 실행하는 데 더 적합합니다. Quartz를 제외한 나머지 셋은 모두 작업 시각화 관리를 지원합니다.

XXL-JOB은 2015년에 나왔고 진입 장벽이 비교적 낮으며 중앙화 스케줄링을 사용합니다. ElasticJob은 탈중앙화 스케줄링을 사용하며 ZooKeeper나 etcd로 작업 샤딩을 조율합니다. 두 프레임워크는 아키텍처와 운영 의존성이 다르므로, 이를 근거로 어느 한쪽이 "성능이 더 좋다"고 단정할 수는 없습니다. 선택할 때는 실제 버전, 작업 수, 트리거 빈도, 샤딩 규모, 장애 복구 요구 사항, 데이터베이스나 레지스트리 센터의 부하에 맞춰 부하 테스트를 해야 합니다. PowerJob 같은 다른 프레임워크도 같은 기준으로 검증해야 하며, 프로젝트 측의 기능 비교표만 근거로 결론을 내려서는 안 됩니다.

이 글은 실제 사용법까지는 다루지 않았지만, 그렇다고 실제 사용이 중요하지 않다는 뜻은 아닙니다. 저는 이 글을 쓰기 전에 해당 Demo를 직접 작성해 봤습니다. Quartz는 대학 시절에 써 본 적이 있지만 그때는 Spring을 썼습니다. 더 잘 경험해 보기 위해 Spring Boot에서도 직접 써 봤습니다. 어떤 프레임워크를 실제로 써 보지도 않고 곧바로 쓰기 불편하다고 말한다면 설득력이 없습니다.
