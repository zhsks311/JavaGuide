---
title: Spring 자주 나오는 면접 질문 정리
description: Spring 프레임워크 핵심 면접 질문을 상세히 해설합니다. IoC 컨테이너, AOP 원리, Bean 생명주기, 의존성 주입 등 Spring의 핵심 지식을 다룹니다.
category: 프레임워크
tag:
  - Spring
head:
  - - meta
    - name: keywords
      content: Spring 면접 질문,Spring 프레임워크,Bean 생명주기,IoC,AOP,의존성 주입,트랜잭션,Spring 자주 묻는 질문
---

이 글은 몇 가지 질문을 통해 Spring에 대한 이해를 깊게 하려는 목적으로 쓴 것이라 코드는 많이 다루지 않습니다!

아래 질문 중 상당수는 저도 Spring을 사용하면서 미처 신경 쓰지 못했던 내용이어서, 그때그때 많은 자료와 책을 찾아보며 보충했습니다. 인터넷에도 Spring 자주 묻는 질문/면접 질문을 정리한 글이 많지만, 대부분 서로 복사해 온 것 같고 질문 자체가 좋지 않은 경우도 많으며 답변에 문제가 있는 경우도 있습니다. 그래서 일주일 정도 틈틈이 시간을 내어 직접 정리했고, 여러분께 도움이 되었으면 합니다.

## Spring 기초

### Spring 프레임워크란 무엇인가요?

Spring은 오픈소스 경량 Java 개발 프레임워크로, 개발자의 개발 효율과 시스템의 유지보수성을 높이는 것을 목표로 합니다.

보통 Spring 프레임워크라고 하면 Spring Framework를 가리키며, 이는 여러 모듈의 집합입니다. 이 모듈들을 사용하면 개발을 편리하게 할 수 있습니다. 예를 들어 Spring은 IoC(Inversion of Control: 제어의 역전)와 AOP(Aspect-Oriented Programming: 관점 지향 프로그래밍)를 지원하고, 데이터베이스에 편리하게 접근할 수 있으며, 서드파티 컴포넌트(이메일, 작업, 스케줄링, 캐시 등)를 쉽게 통합할 수 있습니다. 또한 단위 테스트 지원이 좋고 RESTful Java 애플리케이션 개발도 지원합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/38ef122122de4375abcd27c3de8f60b4.png)

Spring의 가장 핵심적인 사상은 바퀴를 다시 발명하지 않는 것, 즉 바로 쓸 수 있게 제공해서 개발 효율을 높이는 것입니다.

Spring은 번역하면 '봄'이라는 뜻입니다. 그 목표와 사명이 Java 개발자들에게 봄을 가져다주는 것이라는 의미겠지요! 감동입니다!

🤐 한마디 덧붙이면: **언어가 인기를 얻으려면 보통 킬러 애플리케이션이 필요한데, Spring은 Java 생태계의 킬러 애플리케이션 프레임워크입니다.**

Spring이 제공하는 핵심 기능은 주로 IoC와 AOP입니다. Spring을 공부할 때는 반드시 IoC와 AOP의 핵심 사상을 이해해야 합니다!

- Spring 공식 사이트: <https://spring.io/>
- GitHub 주소: <https://github.com/spring-projects/spring-framework>

### Spring에는 어떤 모듈이 포함되어 있나요?

**Spring 4.x 버전**:

![Spring 4.x 주요 모듈](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/jvme0c60b4606711fc4a0b6faf03230247a.png)

**Spring 5.x 버전**:

![Spring 5.x 주요 모듈](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/20200831175708.png)

Spring 5.x 버전에서는 Web 모듈의 Portlet 컴포넌트가 폐기되었고, 비동기 리액티브 처리를 위한 WebFlux 컴포넌트가 추가되었습니다.

Spring 각 모듈의 의존 관계는 다음과 같습니다.

![Spring 각 모듈의 의존 관계](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/20200902100038.png)

#### Core Container

Spring 프레임워크의 핵심 모듈이자 기반 모듈이라고도 할 수 있으며, 주로 IoC 의존성 주입 기능을 지원합니다. Spring의 다른 거의 모든 기능이 이 모듈에 의존합니다. 위의 Spring 모듈 의존 관계도를 보면 알 수 있습니다.

- **spring-core**: Spring 프레임워크의 기본 핵심 유틸리티 클래스입니다.
- **spring-beans**: bean의 생성, 설정, 관리 등의 기능을 지원합니다.
- **spring-context**: 국제화, 이벤트 전파, 리소스 로딩 등의 기능을 지원합니다.
- **spring-expression**: 표현식 언어(Spring Expression Language) SpEL을 지원합니다. core 모듈에만 의존하고 다른 모듈에는 의존하지 않으므로 단독으로 사용할 수 있습니다.

#### AOP

- **spring-aspects**: 이 모듈은 AspectJ와의 통합을 지원합니다.
- **spring-aop**: 관점 지향 프로그래밍 구현을 제공합니다.
- **spring-instrument**: JVM에 에이전트(agent)를 추가하는 기능을 제공합니다. 구체적으로는 Tomcat에 위빙(weaving) 에이전트를 제공하여, 클래스 파일이 마치 클래스 로더에 의해 로드된 것처럼 Tomcat에 전달할 수 있게 해 줍니다. 이해되지 않아도 괜찮습니다. 이 모듈의 사용 시나리오는 매우 제한적입니다.

#### Data Access/Integration

아래 모듈 목록은 주로 Spring Framework 5.x를 기준으로 합니다. 최신 Spring Framework는 일부 오래된 기술과의 통합을 제거했으므로, 실제로 사용할 때는 대상 Spring 버전의 공식 모듈 목록을 기준으로 해야 합니다.

- **spring-jdbc**: 데이터베이스 접근을 추상화한 JDBC를 제공합니다. 데이터베이스마다 자체 API로 데이터베이스를 조작하지만, Java 프로그램은 JDBC API와만 상호작용하면 되므로 데이터베이스 간의 차이가 가려집니다.
- **spring-tx**: 트랜잭션을 지원합니다.
- **spring-orm**: Spring Framework 5.x에서 Hibernate, JPA 등 ORM 기술을 지원합니다. 더 이전 Spring 버전에서는 iBATIS 통합도 제공했습니다.
- **spring-oxm**: OXM(Object-to-XML Mapping) 추상화를 제공합니다. Spring 버전에 따라 지원하는 구체적인 구현이 다르며, 예를 들어 JAXB가 있습니다. Castor, XMLBeans, JiBX 등은 구버전 통합에 해당합니다.
- **spring-jms** : 메시징 서비스입니다. Spring Framework 4.1 이후로는 spring-messaging 모듈에 대한 상속(통합)도 제공합니다.

#### Spring Web

- **spring-web**: Web 기능 구현을 위한 가장 기본적인 지원을 제공합니다.
- **spring-webmvc**: Spring MVC 구현을 제공합니다.
- **spring-websocket**: WebSocket을 지원합니다. WebSocket을 사용하면 클라이언트와 서버가 양방향 통신을 할 수 있습니다.
- **spring-webflux**: WebFlux를 지원합니다. WebFlux는 Spring Framework 5.0에서 도입된 리액티브 논블로킹 Web 프레임워크로, Netty 위에서 실행할 수도 있고 논블로킹 I/O를 지원하는 Servlet 컨테이너 위에서 실행할 수도 있습니다. 애플리케이션이 end-to-end로 논블로킹인지는 데이터 접근과 그 밖의 다운스트림 호출에 블로킹 작업이 포함되어 있는지에도 달려 있습니다.

#### Messaging

**spring-messaging**은 Spring 4.0부터 새로 추가된 모듈로, 주된 역할은 Spring 프레임워크가 몇 가지 기본적인 메시지 전송 애플리케이션을 통합할 수 있게 하는 것입니다.

#### Spring Test

Spring 팀은 테스트 주도 개발(TDD)을 권장합니다. 제어의 역전(IoC)의 도움으로 단위 테스트와 통합 테스트가 더 쉬워집니다.

Spring의 테스트 모듈은 JUnit(단위 테스트 프레임워크), TestNG(JUnit과 유사), Mockito(주로 객체를 Mock하는 데 사용), PowerMock(Mockito의 한계, 예를 들어 final, static, private 메서드를 모킹할 수 없는 문제를 해결) 등 흔히 쓰이는 테스트 프레임워크를 잘 지원합니다.

### ⭐️Spring, Spring MVC, Spring Boot는 어떤 관계인가요?

많은 사람이 Spring, Spring MVC, Spring Boot 세 가지를 잘 구분하지 못합니다! 여기서 세 가지를 간단히 소개하겠습니다. 사실 아주 간단하고 대단히 심오한 내용은 없습니다.

Spring은 여러 기능 모듈(위에서 방금 언급했습니다)을 포함하고 있으며, 그중 가장 중요한 것은 Spring-Core(주로 IoC 의존성 주입 기능을 지원) 모듈입니다. Spring의 다른 모듈(예: Spring MVC)의 기능 구현은 대부분 이 모듈에 의존합니다.

아래 그림은 Spring 4.x 버전에 해당합니다. Spring 5.0에서는 리액티브 처리를 위한 WebFlux가 도입되었고 Portlet 관련 지원은 점차 퇴출되었습니다. 최신 Spring 버전의 모듈 구성은 공식 문서를 기준으로 하세요.

![Spring 주요 모듈](https://oss.javaguide.cn/github/javaguide/jvme0c60b4606711fc4a0b6faf03230247a.png)

Spring MVC는 Spring에서 매우 중요한 모듈로, 주로 Spring에 MVC 아키텍처의 Web 프로그램을 빠르게 구축할 수 있는 능력을 부여합니다. MVC는 모델(Model), 뷰(View), 컨트롤러(Controller)의 약자이며, 핵심 사상은 비즈니스 로직, 데이터, 화면 표시를 분리하여 코드를 구성하는 것입니다.

![](https://oss.javaguide.cn/java-guide-blog/image-20210809181452421.png)

Spring으로 개발하면 각종 설정이 너무 번거롭습니다. 예를 들어 일부 Spring 기능을 켜려면 XML이나 Java로 명시적으로 설정해야 합니다. 그래서 Spring Boot가 탄생했습니다!

Spring은 J2EE 엔터프라이즈 애플리케이션 개발을 단순화하는 것을 목표로 합니다. Spring Boot는 Spring 개발을 단순화하는 것(설정 파일 감소, 바로 사용 가능!)을 목표로 합니다.

Spring Boot는 설정을 간소화했을 뿐입니다. MVC 아키텍처의 Web 프로그램을 구축하려면 여전히 Spring MVC를 MVC 프레임워크로 사용해야 합니다. 다만 Spring Boot가 Spring MVC의 많은 설정을 간소화해 주어 정말로 바로 사용할 수 있게 해 준다는 것입니다!

## Spring IoC

### ⭐️IoC란 무엇인가요?

IoC(Inversion of Control)는 제어의 역전/역전된 제어를 뜻합니다. 기술적 구현이 아니라 하나의 사상이며, Java 개발 영역에서 객체의 생성과 관리 문제를 설명합니다.

예를 들어 클래스 A가 클래스 B에 의존한다고 해 보겠습니다.

- **전통적인 개발 방식** : 보통 클래스 A 안에서 new 키워드로 직접 B의 객체를 new 합니다.
- **IoC 사상을 사용하는 개발 방식** : new 키워드로 객체를 생성하지 않고 IoC 컨테이너(Spring 프레임워크)가 객체를 인스턴스화하도록 합니다. 어떤 객체가 필요하면 IoC 컨테이너에서 바로 꺼내 쓰면 됩니다.

두 개발 방식을 비교해 보면, 우리는 "하나의 권한"(객체를 생성하고 관리할 권한)을 잃은 대신 하나의 이점(객체의 생성과 관리 등 일련의 일을 더 이상 신경 쓰지 않아도 됨)을 얻었습니다.

**왜 제어의 역전이라고 부를까요?**

- **제어** : 객체 생성(인스턴스화, 관리)의 권한을 가리킵니다.
- **역전** : 제어권을 외부 환경(IoC 컨테이너)에 넘기는 것입니다.

![IoC 도해](../../../images/oss/github/javaguide/system-design/framework/spring/IoC&Aop-ioc-illustration.png)

### ⭐️IoC는 어떤 문제를 해결하나요?

IoC의 사상은 두 당사자가 서로 의존하지 않고, 제3자인 컨테이너가 관련 리소스를 관리하게 하는 것입니다. 이렇게 하면 어떤 이점이 있을까요?

1. 객체 간의 결합도, 즉 의존 정도가 낮아집니다.
2. 리소스를 관리하기 쉬워집니다. 예를 들어 Spring 컨테이너가 제공하는 기능을 사용하면 싱글톤을 아주 쉽게 구현할 수 있습니다.

예를 들어 User에 대한 작업이 있고, Service와 Dao 두 계층 구조로 개발한다고 해 보겠습니다.

IoC 사상을 사용하지 않는 경우, Service 계층에서 Dao 계층의 구체 구현을 사용하려면 `UserServiceImpl`에서 new 키워드로 `IUserDao`의 구체 구현 클래스 `UserDaoImpl`을 직접 new 해야 합니다(인터페이스는 직접 new 할 수 없습니다).

아주 완벽해 보이고 이 방식도 구현은 가능하지만, 다음과 같은 상황을 상상해 봅시다.

개발 도중 갑자기 새로운 요구사항이 들어와서 `IUserDao` 인터페이스에 대한 또 다른 구체 구현 클래스를 만들어야 합니다. Service 계층이 `IUserDao`의 구체 구현에 의존하고 있으므로 `UserServiceImpl`에서 new 하는 객체를 수정해야 합니다. `IUserDao`의 구체 구현을 참조하는 클래스가 하나뿐이라면 그리 힘들지 않을 수 있습니다. 하지만 수많은 곳에서 `IUserDao`의 구체 구현을 참조하고 있다면, `IUserDao`의 구현 방식을 바꿔야 할 때 수정이 매우 골치 아파집니다.

![IoC&Aop-ioc-illustration-dao-service](../../../images/oss/github/javaguide/system-design/framework/spring/IoC&Aop-ioc-illustration-dao-service.png)

IoC 사상을 사용하면 객체의 제어권(생성, 관리)을 IoC 컨테이너에 맡기고, 사용할 때는 IoC 컨테이너에 "달라고" 요청하기만 하면 됩니다.

![](../../../images/oss/github/javaguide/system-design/framework/spring/IoC&Aop-ioc-illustration-dao.png)

### Spring Bean이란 무엇인가요?

간단히 말해 Bean은 IoC 컨테이너가 관리하는 객체를 가리킵니다.

IoC 컨테이너가 어떤 객체를 관리해야 하는지는 설정 메타데이터로 정의하여 알려 주어야 합니다. 설정 메타데이터는 XML 파일, 애너테이션, 또는 Java 설정 클래스일 수 있습니다.

```xml
<!-- Constructor-arg with 'value' attribute -->
<bean id="..." class="...">
   <constructor-arg value="..."/>
</bean>
```

아래 그림은 IoC 컨테이너가 설정 메타데이터를 사용해 객체를 관리하는 방식을 간단히 보여 줍니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/062b422bd7ac4d53afd28fb74b2bc94d.png)

`org.springframework.beans`와 `org.springframework.context` 두 패키지는 IoC 구현의 기반입니다. IoC 관련 소스 코드를 연구하고 싶다면 이 패키지들을 살펴보면 됩니다.

### 클래스를 Bean으로 선언하는 애너테이션에는 어떤 것이 있나요?

- `@Component`: 범용 애너테이션으로, 어떤 클래스든 `Spring` 컴포넌트로 표시할 수 있습니다. 어느 계층에 속하는지 불분명한 Bean이라면 `@Component` 애너테이션을 사용하면 됩니다.
- `@Repository` : 영속성 계층, 즉 Dao 계층에 대응하며 주로 데이터베이스 관련 작업에 사용합니다.
- `@Service` : 서비스 계층에 대응하며, 주로 복잡한 로직을 다루고 Dao 계층을 사용해야 합니다.
- `@Controller` : Spring MVC 컨트롤러 계층에 대응하며, 주로 사용자 요청을 받아 `Service` 계층을 호출하고 데이터를 프런트엔드 페이지에 반환하는 데 사용합니다.

### @Component와 @Bean의 차이는 무엇인가요?

- `@Component` 애너테이션은 클래스에 적용하고, `@Bean` 애너테이션은 메서드에 적용합니다.
- `@Component`는 보통 클래스 경로 스캔을 통해 자동으로 감지되어 Spring 컨테이너에 자동 등록(autowire)됩니다(`@ComponentScan` 애너테이션으로 스캔할 경로를 정의하면, 그 안에서 등록이 필요하다고 표시된 클래스를 찾아 Spring의 bean 컨테이너에 자동으로 넣어 줍니다). `@Bean` 애너테이션은 보통 이 애너테이션이 붙은 메서드 안에서 해당 bean을 생성하도록 정의합니다. `@Bean`은 Spring에게 "이것은 어떤 클래스의 인스턴스이니, 내가 필요할 때 돌려 달라"고 알려 주는 것입니다.
- `@Bean` 애너테이션은 `@Component` 애너테이션보다 커스터마이징 자유도가 높으며, 많은 경우 `@Bean` 애너테이션으로만 bean을 등록할 수 있습니다. 예를 들어 서드파티 라이브러리의 클래스를 `Spring` 컨테이너에 등록해야 할 때는 `@Bean`으로만 구현할 수 있습니다.

`@Bean` 애너테이션 사용 예시:

```java
@Configuration
public class AppConfig {
    @Bean
    public TransferService transferService() {
        return new TransferServiceImpl();
    }

}
```

위 코드는 아래 xml 설정과 동일합니다.

```xml
<beans>
    <bean id="transferService" class="com.acme.TransferServiceImpl"/>
</beans>
```

아래 예시는 `@Component`로는 구현할 수 없습니다.

```java
@Bean
public OneService getService(status) {
    case (status)  {
        when 1:
                return new serviceImpl1();
        when 2:
                return new serviceImpl2();
        when 3:
                return new serviceImpl3();
    }
}
```

### Bean을 주입하는 애너테이션에는 어떤 것이 있나요?

Spring이 제공하는 `@Autowired`와 Jakarta 규격이 제공하는 `@Resource`, `@Inject`는 모두 Bean 주입에 사용할 수 있습니다.

| Annotation   | Package                                        | Source                                 |
| ------------ | ---------------------------------------------- | -------------------------------------- |
| `@Autowired` | `org.springframework.beans.factory.annotation` | Spring 2.5+                            |
| `@Resource`  | `jakarta.annotation`(Spring 6+)                | Jakarta Annotations / JSR-250          |
| `@Inject`    | `jakarta.inject`(Spring 6+)                    | Jakarta Dependency Injection / JSR-330 |

`@Autowired`와 `@Resource`가 비교적 많이 사용됩니다.

### ⭐️@Autowired와 @Resource의 차이는 무엇인가요?

`@Autowired`는 Spring에 내장된 애너테이션이며, 기본 주입 로직은 **먼저 타입(byType)으로 매칭하고, 같은 타입의 Bean이 여러 개 있으면 이름(byName)으로 다시 걸러 보는 것**입니다.

구체적으로는 다음과 같습니다.

1. 먼저 인터페이스/클래스 타입을 기준으로 Spring 컨테이너에서 일치하는 Bean을 찾습니다. 타입이 일치하는 Bean이 하나만 발견되면 이름을 고려하지 않고 바로 주입합니다.
2. 같은 타입의 Bean이 여러 개 발견되면(예: 하나의 인터페이스에 구현 클래스가 여러 개), **속성 이름이나 파라미터 이름**을 Bean의 이름과 매칭해 봅니다(기본 Bean 이름은 클래스 이름의 첫 글자를 소문자로 한 것이며, `@Bean(name = "...")`이나 `@Component("...")`로 명시적으로 지정한 경우는 예외입니다).

하나의 인터페이스에 구현 클래스가 여러 개 있을 때:

- 속성 이름이 어떤 Bean의 이름과 같으면 그 Bean을 주입합니다.
- 속성 이름이 모든 Bean 이름과 일치하지 않으면 `NoUniqueBeanDefinitionException`이 발생하며, 이때는 `@Qualifier`로 주입할 Bean 이름을 명시적으로 지정해야 합니다.

예시:

```java
// SmsService 인터페이스에는 SmsServiceImpl1, SmsServiceImpl2 두 구현 클래스가 있습니다(둘 다 Spring이 관리).

// 오류: byType으로 여러 Bean이 매칭되고, 속성 이름 "smsService"가 두 구현 클래스의 기본 이름(smsServiceImpl1, smsServiceImpl2)과 모두 일치하지 않음
@Autowired
private SmsService smsService;

// 정상: 속성 이름 "smsServiceImpl1"이 구현 클래스 SmsServiceImpl1의 기본 이름과 일치
@Autowired
private SmsService smsServiceImpl1;

// 정상: @Qualifier로 Bean 이름 "smsServiceImpl1"을 명시적으로 지정
@Autowired
@Qualifier(value = "smsServiceImpl1")
private SmsService smsService;
```

실제 개발에서는 변수 이름에 의존하기보다 `@Qualifier` 애너테이션으로 이름을 명시적으로 지정하는 것을 권장합니다.

`@Resource`는 **JSR-250** 규격에서 유래했습니다. JDK 6부터 JDK 10까지는 `javax.annotation.Resource`가 JDK와 함께 제공되었지만, JDK 11부터는 API 의존성을 별도로 추가해야 합니다. Spring 5/Java EE 8 프로젝트에서는 보통 `javax.annotation-api`를, Spring 6/Jakarta EE 9 이상 프로젝트에서는 `jakarta.annotation-api`를 사용합니다.

Spring이 `@Resource`(파라미터가 없는 경우)를 처리하는 로직은 다음과 같습니다.

1. **이름(byName)으로 매칭:** 기본적으로 필드 이름(Field Name)을 bean 이름으로 삼아 컨테이너에서 찾습니다. 그 이름의 Bean이 발견되면 바로 주입합니다.
2. **타입(byType) 매칭으로 대체:** 같은 이름의 Bean을 **찾지 못하면** Spring은 차선책으로 필드의 **타입**을 기준으로 찾습니다. **타입 매칭 결과 판정**
   - **Bean 1개 발견**: 주입에 성공합니다.
   - **Bean 0개 발견**: 예외(`NoSuchBeanDefinitionException`)가 발생합니다.
   - **Bean 2개 이상 발견**: 예외(`NoUniqueBeanDefinitionException`)가 발생합니다.

`@Resource`에는 비교적 중요하고 일상적인 개발에서 자주 쓰이는 속성이 두 가지 있습니다. `name`(이름)과 `type`(타입)입니다.

```java
public @interface Resource {
    String name() default "";
    Class<?> type() default Object.class;
}
```

`name` 속성만 지정하면 주입 방식은 `byName`, `type` 속성만 지정하면 `byType`, `name`과 `type`을 모두 지정하면(권장하지 않음) `byType`+`byName`입니다.

```java
// 오류: byName과 byType 모두 bean을 매칭하지 못함
@Resource
private SmsService smsService;
// SmsServiceImpl1 객체에 해당하는 bean이 정상 주입됨
@Resource
private SmsService smsServiceImpl1;
// SmsServiceImpl1 객체에 해당하는 bean이 정상 주입됨(이 방식을 비교적 권장)
@Resource(name = "smsServiceImpl1")
private SmsService smsService;
```

**간단히 정리하면**:

- `@Autowired`는 Spring이 제공하는 애너테이션이고, `@Resource`는 Jakarta Annotations/JSR-250 규격이 제공하는 애너테이션입니다.
- `Autowired`의 기본 주입 방식은 `byType`(타입에 따라 매칭)이고, `@Resource`의 기본 주입 방식은 `byName`(이름에 따라 매칭)입니다.
- 하나의 인터페이스에 구현 클래스가 여러 개 있을 때는 `@Autowired`와 `@Resource` 모두 이름이 있어야 해당 Bean을 정확히 매칭할 수 있습니다. `Autowired`는 `@Qualifier` 애너테이션으로, `@Resource`는 `name` 속성으로 이름을 명시적으로 지정할 수 있습니다.
- `@Autowired`는 생성자, 메서드, 필드, 파라미터에 사용할 수 있습니다. `@Resource`는 주로 필드와 메서드의 주입에 사용하며, 생성자나 파라미터에는 사용할 수 없습니다.

`@Resource`는 의미가 더 명확하고(이름 우선) Java 표준이라 Spring 프레임워크에 대한 강한 결합을 줄여 주므로, 특히 이름으로 주입해야 하는 상황에서는 보통 **`@Resource` 사용을 더 권장**합니다. 한편 `@Autowired`를 생성자 주입과 함께 사용하면 의존성 주입의 불변성과 강제성을 확보하는 데 유리하며, 이 역시 매우 좋은 실천 방법입니다.

### Bean을 주입하는 방식에는 어떤 것이 있나요?

의존성 주입(Dependency Injection, DI)의 일반적인 방식은 다음과 같습니다.

1. 생성자 주입: 클래스의 생성자를 통해 의존 대상을 주입합니다.
1. Setter 주입: 클래스의 Setter 메서드를 통해 의존 대상을 주입합니다.
1. Field(필드) 주입: 클래스의 필드에 직접 애너테이션(`@Autowired`, `@Resource` 등)을 사용해 의존 대상을 주입합니다.

생성자 주입 예시:

```java
@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    //...
}
```

Setter 주입 예시:

```java
@Service
public class UserService {

    private UserRepository userRepository;

    @Autowired
    public void setUserRepository(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    //...
}
```

Field 주입 예시:

```java
@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    //...
}
```

### ⭐️생성자 주입과 Setter 주입 중 무엇을 써야 하나요?

이 질문에 대한 Spring 공식 답변이 있습니다: <https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html#beans-setter-injection>.

여기서는 Spring 공식 권장 사항을 추려서 정리하고 보완했습니다.

**Spring 공식 문서는 생성자 주입을 권장**하며, 이 주입 방식의 장점은 다음과 같습니다.

1. 의존성 완전성: 필수 의존 대상이 모두 객체 생성 시점에 주입되도록 보장하므로 널 포인터 예외의 위험을 피할 수 있습니다.
2. 불변성: 불변 객체를 만드는 데 도움이 되어 스레드 안전성을 높입니다.
3. 초기화 보장: 컴포넌트가 사용되기 전에 완전히 초기화되어 있으므로 잠재적인 오류가 줄어듭니다.
4. 테스트 용이성: 단위 테스트에서 Spring 컨테이너의 주입에 의존하지 않고 생성자를 통해 모의(mock) 의존 대상을 직접 전달할 수 있습니다.

생성자 주입은 **필수 의존 대상**을 다루는 데 적합하고, **Setter 주입**은 **선택적 의존 대상**에 더 적합합니다. 선택적 의존 대상은 기본값을 가질 수도 있고 객체 생명주기 중에 동적으로 설정될 수도 있습니다. `@Autowired`를 Setter 메서드에 사용해 필수 의존 대상을 처리할 수도 있지만, 그래도 생성자 주입이 더 나은 선택입니다.

경우에 따라(예: 서드파티 클래스가 Setter 메서드를 제공하지 않는 경우) 생성자 주입이 **유일한 선택**일 수도 있습니다.

### ⭐️Bean의 스코프에는 어떤 것이 있나요?

Spring에서 Bean의 스코프(작용 범위)는 보통 다음과 같습니다.

- **singleton** : IoC 컨테이너에 bean 인스턴스가 단 하나만 존재합니다. Spring의 bean은 기본적으로 모두 싱글톤이며, 싱글톤 디자인 패턴을 응용한 것입니다.
- **prototype** : 가져올 때마다 새로운 bean 인스턴스를 생성합니다. 즉, `getBean()`을 연속으로 두 번 호출하면 서로 다른 Bean 인스턴스를 얻습니다.
- **request** (Web 애플리케이션에서만 사용 가능): HTTP 요청마다 새로운 bean(요청 bean)이 생성되며, 이 bean은 현재 HTTP request 안에서만 유효합니다.
- **session** (Web 애플리케이션에서만 사용 가능) : 새로운 session에서 온 HTTP 요청마다 새로운 bean(세션 bean)이 생성되며, 이 bean은 현재 HTTP session 안에서만 유효합니다.
- **application/global-session** (Web 애플리케이션에서만 사용 가능): Web 애플리케이션마다 시작 시점에 Bean(애플리케이션 Bean)을 하나 생성하며, 이 bean은 현재 애플리케이션이 시작되어 있는 동안에만 유효합니다.
- **websocket** (Web 애플리케이션에서만 사용 가능): WebSocket 세션마다 새로운 bean이 생성됩니다.

**bean의 스코프는 어떻게 설정하나요?**

xml 방식:

```xml
<bean id="..." class="..." scope="singleton"></bean>
```

애너테이션 방식:

```java
@Bean
@Scope(value = ConfigurableBeanFactory.SCOPE_PROTOTYPE)
public Person personPrototype() {
    return new Person();
}
```

### ⭐️Bean은 스레드 안전한가요?

Spring 프레임워크의 Bean이 스레드 안전한지는 그 스코프와 상태에 달려 있습니다.

여기서는 가장 많이 쓰이는 두 가지 스코프인 prototype과 singleton을 예로 설명합니다. 거의 모든 경우 Bean 스코프는 기본값인 singleton을 사용하므로 singleton 스코프에 집중하면 됩니다.

prototype 스코프에서는 컨테이너에서 가져올 때마다 새로운 bean 인스턴스가 생성되므로 컨테이너 수준에서 공유될 가능성을 낮출 수 있지만, 스코프 자체가 스레드 안전성을 보장하지는 않습니다. 호출자가 같은 prototype 인스턴스를 여러 스레드에 공유하면 여전히 자원 경쟁이 발생할 수 있습니다. singleton 스코프에서는 IoC 컨테이너에 bean 인스턴스가 단 하나뿐이므로 공유 상태 경쟁 문제가 더 쉽게 나타납니다(Bean에 상태가 있는지에 따라 다릅니다).

상태가 있는(stateful) Bean 예시:

```java
// 사용자의 장바구니에 담긴 상품을 저장하는 List를 포함한 장바구니 클래스를 정의
@Component
public class ShoppingCart {
    private List<String> items = new ArrayList<>();

    public void addItem(String item) {
        items.add(item);
    }

    public List<String> getItems() {
        return items;
    }
}
```

하지만 대부분의 Bean은 실제로는 상태가 없는(변경 가능한 멤버 변수를 정의하지 않은) Bean입니다(예: Dao, Service). 이 경우 Bean은 스레드 안전합니다.

상태가 없는(stateless) Bean 예시:

```java
// 비즈니스 로직만 포함하고 어떤 상태도 저장하지 않는 사용자 서비스를 정의
@Component
public class UserService {

    public User findUserById(Long id) {
        //...
    }
    //...
}
```

상태가 있는 싱글톤 Bean의 스레드 안전성 문제에 대한 일반적인 해결 방법은 다음 세 가지입니다.

1. **변경 가능한 멤버 변수 피하기**: 가능하면 Bean을 상태 없이 설계합니다.
2. **`ThreadLocal` 사용**: 변경 가능한 멤버 변수를 `ThreadLocal`에 저장하여 스레드별로 독립되도록 합니다.
3. **동기화 메커니즘 사용**: `synchronized`나 `ReentrantLock`으로 동기화를 제어하여 스레드 안전성을 확보합니다.

여기서는 `ThreadLocal`을 예로 들어, `ThreadLocal`로 사용자 로그인 정보를 저장하는 시나리오를 보여 드립니다.

```java
public class UserThreadLocal {

    private UserThreadLocal() {}

    private static final ThreadLocal<SysUser> LOCAL = ThreadLocal.withInitial(() -> null);

    public static void put(SysUser sysUser) {
        LOCAL.set(sysUser);
    }

    public static SysUser get() {
        return LOCAL.get();
    }

    public static void remove() {
        LOCAL.remove();
    }
}
```

### ⭐️Bean의 생명주기를 알고 있나요?

1. **Bean 인스턴스 생성**: Bean 컨테이너는 먼저 설정 파일에서 Bean 정의를 찾은 다음, 적절한 인스턴스화 전략(팩토리 메서드, 생성자 자동 와이어링 또는 단순 인스턴스화)을 골라 Java 리플렉션 API로 Bean 인스턴스를 생성합니다.
2. **Bean 속성 값 할당/채우기**: Bean에 관련 속성과 의존 대상을 설정합니다. 예를 들어 필드나 Setter 메서드에 표시된 `@Autowired`, `@Value`, `@Resource` 등의 애너테이션을 처리합니다.
3. **Bean 초기화**:
   - Bean이 `BeanNameAware` 인터페이스를 구현했다면 `setBeanName()` 메서드를 호출하고 Bean의 이름을 전달합니다.
   - Bean이 `BeanClassLoaderAware` 인터페이스를 구현했다면 `setBeanClassLoader()` 메서드를 호출하고 `ClassLoader` 객체의 인스턴스를 전달합니다.
   - Bean이 `BeanFactoryAware` 인터페이스를 구현했다면 `setBeanFactory()` 메서드를 호출하고 `BeanFactory` 객체의 인스턴스를 전달합니다.
   - 위와 비슷하게, 다른 `*.Aware` 인터페이스를 구현했다면 해당하는 메서드를 호출합니다.
   - 이 Bean을 로드한 Spring 컨테이너와 관련된 `BeanPostProcessor` 객체가 있다면 `postProcessBeforeInitialization()` 메서드를 실행합니다.
   - Bean이 `InitializingBean` 인터페이스를 구현했다면 `afterPropertiesSet()` 메서드를 실행합니다.
   - 설정 파일의 Bean 정의에 `init-method` 속성이 있다면 지정된 메서드를 실행합니다.
   - 이 Bean을 로드한 Spring 컨테이너와 관련된 `BeanPostProcessor` 객체가 있다면 `postProcessAfterInitialization()` 메서드를 실행합니다.
4. **Bean 소멸**: 소멸은 Bean을 즉시 없앤다는 뜻이 아니라, Bean의 소멸 메서드를 먼저 기록해 두었다가 나중에 Bean이나 컨테이너를 소멸시켜야 할 때 그 메서드들을 호출해 Bean이 보유한 리소스를 해제한다는 뜻입니다.
   - Bean이 `DisposableBean` 인터페이스를 구현했다면 `destroy()` 메서드를 실행합니다.
   - 설정 파일의 Bean 정의에 `destroy-method` 속성이 있다면 지정된 Bean 소멸 메서드를 실행합니다. 또는 `@PreDestroy` 애너테이션으로 Bean이 소멸되기 전에 실행할 메서드를 직접 표시할 수도 있습니다.

`AbstractAutowireCapableBeanFactory`의 `doCreateBean()` 메서드에서 이 4단계가 순서대로 실행되는 것을 볼 수 있습니다.

```java
protected Object doCreateBean(final String beanName, final RootBeanDefinition mbd, final @Nullable Object[] args)
    throws BeanCreationException {

    // 1. Bean 인스턴스 생성
    BeanWrapper instanceWrapper = null;
    if (instanceWrapper == null) {
        instanceWrapper = createBeanInstance(beanName, mbd, args);
    }

    Object exposedObject = bean;
    try {
        // 2. Bean 속성 값 할당/채우기
        populateBean(beanName, mbd, instanceWrapper);
        // 3. Bean 초기화
        exposedObject = initializeBean(beanName, exposedObject, mbd);
    }

    // 4. Bean 소멸 - 콜백 인터페이스 등록
    try {
        registerDisposableBeanIfNecessary(beanName, bean, mbd);
    }

    return exposedObject;
}
```

`Aware` 인터페이스를 사용하면 Bean이 Spring 컨테이너의 리소스를 가져올 수 있습니다.

Spring이 제공하는 `Aware` 인터페이스는 주로 다음과 같습니다.

1. `BeanNameAware`: 현재 bean에 해당하는 beanName을 주입합니다.
2. `BeanClassLoaderAware`: 현재 bean을 로드한 ClassLoader를 주입합니다.
3. `BeanFactoryAware`: 현재 `BeanFactory` 컨테이너의 참조를 주입합니다.

`BeanPostProcessor` 인터페이스는 Spring이 Bean을 수정할 수 있도록 제공하는 강력한 확장 지점입니다.

```java
public interface BeanPostProcessor {

	// 초기화 전처리
	default Object postProcessBeforeInitialization(Object bean, String beanName) throws BeansException {
		return bean;
	}

	// 초기화 후처리
	default Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
		return bean;
	}

}
```

- `postProcessBeforeInitialization`: Bean 인스턴스화와 속성 주입이 끝난 뒤, `InitializingBean#afterPropertiesSet` 메서드와 사용자 정의 `init-method` 메서드보다 먼저 실행됩니다.
- `postProcessAfterInitialization`: 위와 비슷하지만 `InitializingBean#afterPropertiesSet` 메서드와 사용자 정의 `init-method` 메서드 이후에 실행됩니다.

`InitializingBean`과 `init-method`는 Spring이 Bean 초기화를 위해 제공하는 확장 지점입니다.

```java
public interface InitializingBean {
 // 초기화 로직
	void afterPropertiesSet() throws Exception;
}
```

`init-method` 속성으로 초기화 메서드를 지정합니다.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans http://www.springframework.org/schema/beans/spring-beans.xsd">

    <bean id="demo" class="com.chaycao.Demo" init-method="init"/>

</beans>
```

**어떻게 기억할까요?**

1. 전체적으로는 네 단계로 간단히 나눌 수 있습니다. 인스턴스화 —> 속성 값 할당 —> 초기화 —> 소멸.
2. 초기화 단계에는 관련된 과정이 비교적 많습니다. `Aware` 인터페이스의 의존성 주입, 초기화 전후의 `BeanPostProcessor` 처리, 그리고 `InitializingBean`과 `init-method`의 초기화 작업이 포함됩니다.
3. 컨테이너가 소멸을 관리하는 싱글톤 Bean의 경우, 컨테이너는 초기화 후에 소멸 콜백을 등록하고, 종료될 때 설정된 `DisposableBean.destroy()`와 사용자 정의 `destroy-method`를 차례로 호출합니다.

아래 그림은 일반적인 싱글톤 Bean을 예로 든 것입니다(참고: [Spring Bean의 생명주기를 기억하는 방법(중국어 글)](https://chaycao.github.io/2020/02/15/如何记忆Spring-Bean的生命周期.html)).

![일반 싱글톤 Bean은 인스턴스화되고 속성이 채워진 뒤 Aware 콜백이 실행되며, 초기화 메서드는 BeanPostProcessor의 전처리와 후처리 사이에 위치합니다. 싱글톤이 사용되다가 컨테이너가 종료될 때 소멸 콜백이 실행됩니다](../../../images/oss/github/javaguide/system-design/framework/spring/bean-init-callback-order.svg)

## Spring AOP

### ⭐️AOP에 대해 설명해 보세요

AOP(Aspect-Oriented Programming: 관점 지향 프로그래밍)는 비즈니스와 무관하지만 여러 비즈니스 모듈이 공통으로 호출하는 로직이나 책임(예: 트랜잭션 처리, 로그 관리, 권한 제어 등)을 캡슐화하여 시스템의 중복 코드를 줄이고 모듈 간 결합도를 낮추며, 향후 확장성과 유지보수성에 도움이 되게 합니다.

Spring AOP는 동적 프록시를 기반으로 구현됩니다. JDK 동적 프록시는 대상 인터페이스를 구현하는 방식이고, CGLIB은 대상 클래스의 서브클래스를 생성하여 메서드 호출을 프록시합니다. 대상 클래스에 사용할 수 있는 비즈니스 인터페이스가 없을 때는 보통 클래스 기반 프록시를 사용해야 합니다. 인터페이스가 있더라도 설정을 통해 클래스 기반 프록시를 선택할 수 있습니다.

![JDK 프록시는 비즈니스 인터페이스를 구현하고, CGLIB 프록시는 대상 클래스를 상속합니다. 호출은 프록시와 인터셉터 체인을 거쳐 대상 객체의 메서드에 도달합니다](../../../images/oss/github/javaguide/system-design/framework/spring/proxy-types-and-invocation.svg)

물론 **AspectJ**를 사용할 수도 있습니다! Spring AOP는 이미 AspectJ를 통합했으며, AspectJ는 Java 생태계에서 가장 완전한 AOP 프레임워크라고 할 수 있습니다.

AOP(관점 지향 프로그래밍)에서 사용되는 몇 가지 전문 용어:

| 용어              |                                   의미                                    |
| :---------------- | :-----------------------------------------------------------------------: |
| 타깃(Target)      |                            어드바이스를 받는 객체                             |
| 프록시(Proxy)     |                 타깃 객체에 어드바이스를 적용한 뒤 생성된 프록시 객체                  |
| 조인 포인트(JoinPoint) |             타깃 객체의 클래스에 정의된 모든 메서드가 조인 포인트             |
| 포인트컷(Pointcut)  | Aspect에 의해 가로채지는 / 강화되는 조인 포인트(포인트컷은 반드시 조인 포인트이지만, 조인 포인트가 반드시 포인트컷은 아님) |
| 어드바이스(Advice)      |      강화할 로직 / 코드, 즉 타깃 객체의 조인 포인트를 가로챈 뒤 수행할 작업      |
| 애스펙트(Aspect)      |                     포인트컷(Pointcut)+어드바이스(Advice)                     |
| 위빙(Weaving)     |           어드바이스를 타깃 객체에 적용하여 프록시 객체를 생성하는 과정            |

### ⭐️Spring AOP와 AspectJ AOP의 차이는 무엇인가요?

| 특성           | Spring AOP                                               | AspectJ                                    |
| -------------- | -------------------------------------------------------- | ------------------------------------------ |
| **강화 방식**   | 런타임 강화(동적 프록시 기반)                               | 컴파일 타임 강화, 클래스 로딩 타임 강화(바이트코드를 직접 조작) |
| **포인트컷 지원** | 메서드 수준(Spring Bean 범위 내, final 및 static 메서드는 지원하지 않음) | 메서드, 필드, 생성자, 정적 메서드 등           |
| **성능**       | 런타임에 프록시에 의존하므로 일정한 오버헤드가 있으며, Aspect가 많으면 성능이 낮아짐             | 런타임 프록시 오버헤드가 없어 성능이 더 높음                 |
| **복잡성**     | 단순하고 사용하기 쉬워 대부분의 시나리오에 적합                               | 기능이 강력하지만 상대적으로 복잡                       |
| **사용 시나리오**   | Spring 애플리케이션에서 비교적 단순한 AOP 요구사항                         | 고성능, 고복잡도의 AOP 요구사항                |

**어떻게 선택할까요?**

- **기능 측면**: AspectJ는 더 복잡한 AOP 시나리오를 지원하고, Spring AOP는 더 단순하고 사용하기 쉽습니다. `final` 메서드, 정적 메서드, 필드 접근, 생성자 호출 등을 강화해야 하거나 Spring이 관리하지 않는 객체에 강화 로직을 적용해야 한다면 AspectJ가 유일한 선택입니다.
- **성능 측면**: Aspect 수가 적을 때는 두 방식의 성능 차이가 크지 않지만, Aspect가 많아지면 AspectJ의 성능이 더 좋습니다.

**한 줄 요약**: 단순한 시나리오에서는 Spring AOP를 우선 사용하고, 복잡한 시나리오나 고성능 요구가 있을 때는 AspectJ를 선택합니다.

### ⭐️AOP에서 흔히 쓰이는 어드바이스 유형에는 어떤 것이 있나요?

![Spring 6의 동일한 Aspect를 예로 들면, Around가 proceed를 호출한 후 Before와 대상 메서드가 실행됩니다. 정상 반환 시 AfterReturning이, 예외로 종료되면 AfterThrowing이 실행되며, 두 경로 모두 After가 실행됩니다](../../../images/oss/github/javaguide/system-design/framework/spring/advice-return-and-throw.svg)

- **Before**(전처리 어드바이스): 타깃 객체의 메서드 호출 전에 실행됩니다.
- **After**(후처리 어드바이스): 타깃 메서드가 정상적으로 반환되거나 예외를 던진 후 모두 실행되며, 의미는 `finally`와 비슷합니다.
- **AfterReturning**(반환 어드바이스): 타깃 메서드가 정상적으로 반환될 때 실행됩니다. `void` 메서드가 정상적으로 끝난 경우에도 이 어드바이스가 실행될 수 있습니다.
- **AfterThrowing**(예외 어드바이스): 타깃 메서드가 조건에 일치하는 예외를 던질 때 실행됩니다.
- **Around** (감싸기 어드바이스): 프로그래밍 방식으로 타깃 객체의 메서드 호출을 제어합니다. Around 어드바이스는 모든 어드바이스 유형 중 조작할 수 있는 범위가 가장 넓습니다. 타깃 객체와 실행할 메서드를 직접 얻을 수 있으므로, 타깃 객체의 메서드 호출 전후에 원하는 대로 처리할 수 있고 심지어 타깃 객체의 메서드를 호출하지 않을 수도 있습니다.

### 여러 Aspect의 실행 순서는 어떻게 제어하나요?

1. 보통 `@Order` 애너테이션으로 Aspect 순서를 직접 정의합니다.

```java
// 값이 작을수록 우선순위가 높음
@Order(3)
@Component
@Aspect
public class LoggingAspect implements Ordered {
```

**2. `Ordered` 인터페이스를 구현하고 `getOrder` 메서드를 오버라이드합니다.**

```java
@Component
@Aspect
public class LoggingAspect implements Ordered {

    // ....

    @Override
    public int getOrder() {
        // 반환 값이 작을수록 우선순위가 높음
        return 1;
    }
}
```

## Spring MVC

### Spring MVC에 대해 설명해 보세요

MVC는 모델(Model), 뷰(View), 컨트롤러(Controller)의 약자이며, 핵심 사상은 비즈니스 로직, 데이터, 화면 표시를 분리하여 코드를 구성하는 것입니다.

![](https://oss.javaguide.cn/java-guide-blog/image-20210809181452421.png)

인터넷에는 MVC가 디자인 패턴이 아니라 소프트웨어 설계 규범일 뿐이라고 말하는 사람이 많지만, 저는 개인적으로 MVC 역시 수많은 디자인 패턴 중 하나라고 봅니다. **[java-design-patterns](https://github.com/iluwatar/java-design-patterns)** 프로젝트에도 MVC에 대한 소개가 있습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/159b3d3e70dd45e6afa81bf06d09264e.png)

Spring MVC를 제대로 이해하려면, 먼저 Spring MVC가 없던 Model 1과 Model 2 시대를 살펴보겠습니다.

**Model 1 시대**

Java 백엔드를 늦게 배운 분들은 Model 1 시대의 JavaWeb 애플리케이션 개발을 접해 보지 못했을 수 있습니다. Model 1 방식에서는 Web 애플리케이션 전체가 거의 JSP 페이지로만 구성되고, 데이터베이스 연결과 접근 같은 작업을 처리하는 소수의 JavaBean만 사용합니다.

이 방식에서 JSP는 컨트롤 계층(Controller)이자 표현 계층(View)입니다. 이런 방식에는 분명히 많은 문제가 있습니다. 예를 들어 제어 로직과 표현 로직이 뒤섞여 코드 재사용률이 매우 낮고, 프런트엔드와 백엔드가 서로 의존하여 테스트와 유지보수가 어렵고 개발 효율이 매우 낮습니다.

![mvc-mode1](../../../images/oss/java-guide-blog/mvc-mode1.png)

**Model 2 시대**

Servlet을 배우고 관련 Demo를 만들어 본 분이라면 "Java Bean(Model)+ JSP(View)+Servlet(Controller)" 개발 방식을 알고 계실 텐데, 이것이 초기 JavaWeb MVC 개발 방식입니다.

- Model: 시스템에서 다루는 데이터, 즉 dao와 bean입니다.
- View: 모델의 데이터를 보여 주며, 표시 용도로만 사용됩니다.
- Controller: 사용자 요청을 받아 Model로 보내고, 마지막으로 데이터를 JSP에 반환하여 사용자에게 보여 줍니다.

![](../../../images/oss/java-guide-blog/mvc-model2.png)

Model 2 방식에도 여전히 많은 문제가 있습니다. Model 2의 추상화와 캡슐화 수준은 한참 부족해서, Model 2로 개발하다 보면 필연적으로 바퀴를 다시 발명하게 되고 이는 프로그램의 유지보수성과 재사용성을 크게 떨어뜨립니다.

그래서 Struts2처럼 JavaWeb 개발과 관련된 많은 MVC 프레임워크가 등장했지만, Struts2는 비교적 무겁습니다.

**Spring MVC 시대**

Spring 경량 개발 프레임워크가 인기를 얻으면서 Spring 생태계에 Spring MVC 프레임워크가 등장했고, Spring MVC는 현재 가장 뛰어난 MVC 프레임워크입니다. Struts2에 비해 Spring MVC는 사용이 더 간단하고 편리하며 개발 효율이 더 높고, 실행 속도도 더 빠릅니다.

MVC는 디자인 패턴이고, Spring MVC는 매우 우수한 MVC 프레임워크입니다. Spring MVC를 사용하면 Web 계층을 더 간결하게 개발할 수 있으며, 태생적으로 Spring 프레임워크와 통합되어 있습니다. Spring MVC에서는 보통 백엔드 프로젝트를 Service 계층(비즈니스 처리), Dao 계층(데이터베이스 작업), Entity 계층(엔티티 클래스), Controller 계층(컨트롤 계층, 프런트엔드 페이지에 데이터 반환)으로 나눕니다.

### Spring MVC의 핵심 컴포넌트에는 어떤 것이 있나요?

아래 컴포넌트들을 기억해 두면 SpringMVC의 동작 원리도 기억하게 됩니다.

- **`DispatcherServlet`**: **핵심 중앙 처리기**로, 요청을 받고 분배하며 클라이언트에 응답을 돌려줍니다.
- **`HandlerMapping`**: **핸들러 매핑**으로, URL에 따라 처리할 수 있는 `Handler`를 찾아 매칭하고, 요청과 관련된 인터셉터와 `Handler`를 함께 캡슐화합니다.
- **`HandlerAdapter`**: **핸들러 어댑터**로, `HandlerMapping`이 찾은 `Handler`에 맞게 어댑팅하여 해당 `Handler`를 실행합니다.
- **`Handler`**: **요청 핸들러**로, 실제 요청을 처리하는 처리기입니다.
- **`ViewResolver`**: **뷰 리졸버**로, `Handler`가 반환한 논리 뷰 / 뷰를 해석하고 실제 뷰를 렌더링하여 `DispatcherServlet`에 전달하면 클라이언트에 응답합니다.

### ⭐️SpringMVC의 동작 원리를 알고 있나요?

**Spring MVC 원리는 아래 그림과 같습니다.**

컨트롤러가 논리 뷰 이름을 반환하는 경우와 `@ResponseBody`를 사용해 응답 본문을 직접 쓰는 경우에는 이후 처리 경로가 다릅니다.

![DispatcherServlet이 HandlerMapping으로 핸들러를 찾고, HandlerAdapter를 통해 컨트롤러를 호출합니다. 뷰 이름은 뷰 리졸버에 전달되고, 응답 본문은 메시지 컨버터가 씁니다](./images/spring-knowledge-and-questions-summary/mvc-handler-results.svg)

**먼저 뷰 렌더링 경로를 살펴보겠습니다.**

1. 클라이언트(브라우저)가 요청을 보내면 `DispatcherServlet`이 요청을 가로챕니다.
2. `DispatcherServlet`은 요청 정보에 따라 `HandlerMapping`을 호출합니다. `HandlerMapping`은 URL에 따라 처리할 수 있는 `Handler`(우리가 평소 말하는 `Controller` 컨트롤러)를 찾아 매칭하고, 요청과 관련된 인터셉터와 `Handler`를 함께 캡슐화합니다.
3. `DispatcherServlet`은 `HandlerAdapter` 어댑터를 호출하여 `Handler`를 실행합니다.
4. `Handler`가 사용자 요청 처리를 마치면 `ModelAndView` 객체를 `DispatcherServlet`에 반환합니다. `ModelAndView`는 이름 그대로 데이터 모델과 그에 해당하는 뷰 정보를 담고 있습니다. `Model`은 반환할 데이터 객체이고, `View`는 논리적인 `View`입니다.
5. `ViewResolver`가 논리 뷰 이름에 따라 해당하는 `View`를 찾습니다.
6. `DispatcherServlet`이 `View.render()`를 호출하며 모델, 요청, 응답 객체를 전달합니다.
7. `View`가 모델을 기반으로 페이지를 렌더링하고, 생성된 HTML을 응답에 씁니다.

위 흐름은 전통적인 개발 방식(JSP, Thymeleaf 등)의 동작 원리입니다. 그러나 요즘 주류 개발 방식은 프런트엔드와 백엔드를 분리하는 것이고, 이 경우 Spring MVC의 `View` 개념에 변화가 생깁니다. `View`는 보통 프런트엔드 프레임워크(Vue, React 등)가 처리하고 백엔드는 더 이상 페이지 렌더링을 담당하지 않고 데이터 제공만 담당하므로 다음과 같습니다.

- 프런트엔드와 백엔드를 분리하면 백엔드는 보통 구체적인 뷰를 반환하지 않고 **순수 데이터**(보통 JSON 형식)를 반환하며, 렌더링과 표시는 프런트엔드가 담당합니다.
- 프런트엔드·백엔드 분리 시나리오에서는 `View` 부분을 설정할 필요가 없는 경우가 많습니다. Spring MVC의 컨트롤러 메서드는 데이터만 반환하면 되고, `ModelAndView`를 반환하는 대신 데이터를 직접 반환하면 Spring이 자동으로 JSON 형식으로 변환합니다. 그에 따라 `ViewResolver`도 더 이상 사용되지 않습니다.

어떻게 하면 될까요?

- 전통적인 `@Controller` 애너테이션 대신 `@RestController` 애너테이션을 사용하면, 모든 메서드가 기본적으로 뷰를 해석하려 하지 않고 JSON 형식의 데이터를 반환합니다.
- `@Controller`를 사용 중이라면 `@ResponseBody` 애너테이션과 함께 사용해 JSON을 반환할 수 있습니다.

### 통합 예외 처리는 어떻게 하나요?

애너테이션 방식으로 통합 예외 처리를 하는 것을 권장하며, 구체적으로는 `@ControllerAdvice` + `@ExceptionHandler` 두 애너테이션을 사용합니다.

```java
@ControllerAdvice
@ResponseBody
public class GlobalExceptionHandler {

    @ExceptionHandler(BaseException.class)
    public ResponseEntity<?> handleAppException(BaseException ex, HttpServletRequest request) {
      //......
    }

    @ExceptionHandler(value = ResourceNotFoundException.class)
    public ResponseEntity<ErrorReponse> handleResourceNotFoundException(ResourceNotFoundException ex, HttpServletRequest request) {
      //......
    }
}
```

이 예외 처리 방식은 `Controller`에 AOP 프록시를 만드는 것이 아닙니다. `Controller` 메서드가 예외를 던지면 Spring MVC는 `HandlerExceptionResolver` 처리 체인을 통해 해당 예외를 처리할 수 있는 `@ExceptionHandler` 메서드를 찾습니다.

`ExceptionHandlerMethodResolver`의 `getMappedMethod` 메서드가 예외를 구체적으로 `@ExceptionHandler` 애너테이션이 붙은 어느 메서드가 처리할지 결정합니다.

```java
@Nullable
  private Method getMappedMethod(Class<? extends Throwable> exceptionType) {
    List<Class<? extends Throwable>> matches = new ArrayList<>();
    //처리할 수 있는 모든 예외 정보를 찾습니다. mappedMethods에는 예외와 예외를 처리하는 메서드의 대응 관계가 저장되어 있습니다
    for (Class<? extends Throwable> mappedException : this.mappedMethods.keySet()) {
      if (mappedException.isAssignableFrom(exceptionType)) {
        matches.add(mappedException);
      }
    }
    // 비어 있지 않으면 예외를 처리하는 메서드가 있다는 뜻입니다
    if (!matches.isEmpty()) {
      // 매칭 정도가 작은 것부터 큰 순서로 정렬
      matches.sort(new ExceptionDepthComparator(exceptionType));
      // 예외를 처리하는 메서드를 반환
      return this.mappedMethods.get(matches.get(0));
    }
    else {
      return null;
    }
  }
```

소스 코드를 보면 **`getMappedMethod()`는 먼저 예외 처리에 매칭될 수 있는 모든 메서드 정보를 찾은 다음, 이를 작은 것부터 큰 순서로 정렬하고, 마지막으로 가장 작은 것 하나, 즉 매칭도가 가장 높은 메서드를 선택합니다.**

## Spring 프레임워크에서는 어떤 디자인 패턴이 사용되나요?

> 아래 디자인 패턴에 대한 자세한 소개는 제가 쓴 [Spring의 디자인 패턴 상세 해설(중국어 글)](./spring-design-patterns-summary.md) 글을 참고하세요.

- **팩토리 디자인 패턴** : Spring은 팩토리 패턴을 사용하여 `BeanFactory`, `ApplicationContext`로 bean 객체를 생성합니다.
- **프록시 디자인 패턴** : Spring AOP 기능의 구현입니다.
- **싱글톤 디자인 패턴** : Spring의 Bean은 기본적으로 모두 싱글톤입니다.
- **템플릿 메서드 패턴** : Spring의 `jdbcTemplate`, `hibernateTemplate`처럼 Template으로 끝나는 데이터베이스 작업 클래스들이 템플릿 패턴을 사용합니다.
- **래퍼 디자인 패턴** : 프로젝트에서 여러 데이터베이스에 연결해야 하고, 고객마다 접근할 때마다 필요에 따라 서로 다른 데이터베이스에 접근하는 경우가 있습니다. 이 패턴을 사용하면 고객의 요구에 따라 서로 다른 데이터 소스를 동적으로 전환할 수 있습니다.
- **옵서버 패턴:** Spring 이벤트 기반 모델은 옵서버 패턴의 매우 대표적인 응용입니다.
- **어댑터 패턴** : Spring AOP의 강화 또는 어드바이스(Advice)에 어댑터 패턴이 사용되며, spring MVC에서도 어댑터 패턴을 사용해 `Controller`를 어댑팅합니다.
- ……

## ⭐️Spring의 순환 의존성

### Spring 순환 의존성을 알고 있나요? 어떻게 해결하나요?

순환 의존성은 Bean 객체가 순환 참조하는 것으로, 둘 이상의 Bean이 서로의 참조를 보유하는 것입니다. 예: CircularDependencyA → CircularDependencyB → CircularDependencyA.

```java
@Component
public class CircularDependencyA {
    @Autowired
    private CircularDependencyB circB;
}

@Component
public class CircularDependencyB {
    @Autowired
    private CircularDependencyA circA;
}
```

단일 객체가 자기 자신에 의존해도 순환 의존성이 발생하지만, 이런 경우는 확률이 극히 낮고 코드 작성 실수에 해당합니다.

```java
@Component
public class CircularDependencyA {
    @Autowired
    private CircularDependencyA circA;
}
```

Spring 프레임워크는 3단계 캐시를 통해 일부 싱글톤 Bean의 Setter/필드 주입 순환 의존성을 해결할 수 있습니다. 생성자 순환 의존성, 프로토타입 Bean 순환 의존성 등의 상황은 이 메커니즘으로 해결할 수 없습니다.

Spring의 3단계 캐시는 사실 Map 세 개이며 다음과 같습니다.

```java
// 1단계 캐시
/** Cache of singleton objects: bean name to bean instance. */
private final Map<String, Object> singletonObjects = new ConcurrentHashMap<>(256);

// 2단계 캐시
/** Cache of early singleton objects: bean name to bean instance. */
private final Map<String, Object> earlySingletonObjects = new HashMap<>(16);

// 3단계 캐시
/** Cache of singleton factories: bean name to ObjectFactory. */
private final Map<String, ObjectFactory<?>> singletonFactories = new HashMap<>(16);
```

간단히 말해 Spring의 3단계 캐시는 다음과 같습니다.

1. **1단계 캐시(singletonObjects)**: 최종 형태의 Bean(인스턴스화, 속성 채우기, 초기화가 모두 끝난 것)을 저장하는 싱글톤 풀로, "Spring의 싱글톤 속성"을 위해 존재합니다. 보통 Bean을 가져올 때는 여기서 가져오지만, 모든 Bean이 싱글톤 풀에 있는 것은 아닙니다. 예를 들어 프로토타입 Bean은 여기에 없습니다.
2. **2단계 캐시(earlySingletonObjects)**: 과도기 Bean(반제품, 아직 속성이 채워지지 않은 것)을 저장합니다. 즉 3단계 캐시의 `ObjectFactory`가 만들어 낸 객체이며, 3단계 캐시와 함께 사용되어 AOP가 적용된 경우 `ObjectFactory#getObject()`를 호출할 때마다 새로운 프록시 객체가 생성되는 것을 방지합니다.
3. **3단계 캐시(singletonFactories)**: `ObjectFactory`를 저장합니다. `ObjectFactory`의 `getObject()` 메서드(최종적으로 호출되는 것은 `getEarlyBeanReference()` 메서드)는 원본 Bean 객체 또는 프록시 객체(Bean이 AOP Aspect로 프록시되는 경우)를 생성할 수 있습니다. 3단계 캐시는 싱글톤 Bean에만 적용됩니다.

이어서 Spring이 Bean을 생성하는 흐름을 설명하겠습니다.

1. 먼저 **1단계 캐시** `singletonObjects`에서 가져오고, 있으면 반환합니다.
2. 없거나 객체가 생성 중이면 **2단계 캐시** `earlySingletonObjects`에서 가져옵니다.
3. 그래도 가져오지 못하면 **3단계 캐시** `singletonFactories`에서 가져옵니다. `ObjectFactory`의 `getObject()`를 실행하면 해당 객체를 얻을 수 있으며, 얻은 뒤에는 3단계 캐시에서 제거하고 그 객체를 2단계 캐시에 넣습니다.

3단계 캐시에 저장되는 것은 `ObjectFactory`입니다.

```java
public interface ObjectFactory<T> {
    T getObject() throws BeansException;
}
```

Spring은 Bean을 생성할 때 순환 의존성을 허용하는 경우, 방금 인스턴스화는 끝났지만 속성은 아직 초기화되지 않은 Bean 객체를 미리 노출합니다. 여기서 `addSingletonFactory` 메서드를 통해 3단계 캐시에 `ObjectFactory` 객체를 추가합니다.

```java
// AbstractAutowireCapableBeanFactory # doCreateBean #
public abstract class AbstractAutowireCapableBeanFactory ... {
	protected Object doCreateBean(...) {
        //...

        // 순환 의존성 지원: ()->getEarlyBeanReference를 ObjectFactory 객체의 getObject() 메서드로 3단계 캐시에 추가
		addSingletonFactory(beanName, () -> getEarlyBeanReference(beanName, mbd, bean));
    }
}
```

앞서 Spring의 Bean 생성 흐름을 설명하면서, 1단계 캐시와 2단계 캐시에서 객체를 가져오지 못하면 3단계 캐시에서 `ObjectFactory`의 `getObject` 메서드로 객체를 가져온다고 했습니다.

```java
class A {
    // B를 사용
    private B b;
}
class B {
    // A를 사용
    private A a;
}
```

A와 B가 모두 싱글톤이고 필드를 통해 서로를 주입하며, 컨테이너가 순환 의존성을 허용한다고 가정합니다.

- Spring이 A를 인스턴스화하고, A의 early 참조를 제공할 수 있는 `ObjectFactory`를 3단계 캐시에 넣습니다. A에 B를 주입하는 시점에 Spring은 B를 생성하기 시작합니다.
- B는 A가 필요합니다. 이때 A는 아직 초기화가 끝나지 않았으므로 1단계 캐시에는 A가 없고, 2단계 캐시에도 아직 A의 early 참조가 없습니다.
- Spring이 3단계 캐시에 있는 팩토리의 `getObject()`를 호출하고, `getEarlyBeanReference()`를 통해 A의 early 참조를 얻습니다. 이 참조를 2단계 캐시에 넣고 3단계 캐시의 팩토리를 제거한 뒤, 그 참조를 B에 주입합니다.
- B의 초기화가 끝나면 Spring은 B를 A에 주입합니다. A도 초기화를 마치면 Spring은 최종 A를 1단계 캐시에 넣고, 2단계 캐시에 있던 A의 early 참조를 정리합니다.

![순환 의존성을 허용할 때 B가 3단계 캐시의 팩토리를 통해 A의 early 참조를 얻고, A는 초기화가 끝난 뒤 1단계 캐시에 들어갑니다](./images/spring-knowledge-and-questions-summary/spring-early-reference.svg)

**캐시를 두 단계만 두어도 충분할까요?** 모든 싱글톤에 대해 early 참조를 미리 만들어 둔다면 캐시 두 단계(1단계, 2단계)만으로도 이런 순환 의존성을 처리할 수 있습니다. 하지만 Spring은 3단계 캐시에 팩토리를 저장해 두었다가, 다른 Bean이 실제로 early 참조를 필요로 할 때 비로소 팩토리를 호출하고 필요에 따라 프록시를 생성합니다. 이후 같은 early 참조를 다시 요청하면 2단계 캐시에 있는 객체를 그대로 재사용할 수 있습니다.

다만 이 메커니즘에도 단점이 있습니다. 메모리 오버헤드가 늘어나고(3단계 캐시, 즉 Map 세 개를 유지해야 함), 성능이 떨어집니다(여러 번의 확인과 변환이 필요함). 또한 일부 싱글톤 Bean의 Setter/필드 주입 순환 의존성에만 적용되며, 싱글톤이 아닌 Bean이나 생성자 순환 의존성 등의 상황은 3단계 캐시로도 여전히 해결할 수 없습니다.

### @Lazy로 순환 의존성을 해결할 수 있나요?

`@Lazy`는 클래스를 지연 로딩할지 여부를 표시하는 데 사용하며, 클래스, 메서드, 생성자, 메서드 파라미터, 멤버 변수에 적용할 수 있습니다.

Spring Boot 2.2에서 **전역 지연 로딩 속성**이 추가되었습니다. 활성화하면 전역의 bean이 지연 로딩으로 설정되어 필요할 때 생성됩니다.

설정 파일로 전역 지연 로딩 설정:

```properties
#기본값 false
spring.main.lazy-initialization=true
```

코드로 전역 지연 로딩 설정:

```java
SpringApplication springApplication=new SpringApplication(Start.class);
springApplication.setLazyInitialization(true);
springApplication.run(args);
```

꼭 필요한 경우가 아니라면 전역 지연 로딩은 사용하지 않는 것이 좋습니다. 전역 지연 로딩은 Bean을 처음 사용할 때의 로딩을 느리게 만들고, 애플리케이션 문제의 발견도 지연시킵니다(Bean이 초기화될 때에야 문제가 나타납니다).

Bean이 지연 로딩으로 표시되지 않았다면 Spring IoC 컨테이너가 시작되는 과정에서 생성되고 초기화됩니다. Bean이 지연 로딩으로 표시되었다면 Spring IoC 컨테이너가 시작될 때 즉시 인스턴스화되지 않고, 처음 요청되었을 때 생성됩니다. 이는 애플리케이션 시작 시의 초기화 시간을 줄이는 데 도움이 되며, 순환 의존성 문제를 해결하는 데에도 사용할 수 있습니다.

`@Lazy`로 순환 의존성 문제를 어떻게 해결할까요? 예를 들어 Bean A와 B가 서로 순환 의존한다면, A가 B를 주입받는 지점에 `@Lazy`를 붙일 수 있습니다. 예를 들어 생성자 파라미터 `A(@Lazy B b)`처럼 합니다. 이때 지연 해석되는 것은 의존 대상 B이며, 단순히 A의 생성자나 타입에 `@Lazy`를 붙이는 것이 아닙니다.

- 먼저 Spring이 A의 Bean을 생성하며, 생성 시 B 속성을 주입해야 합니다.
- A가 B를 주입받는 지점에 `@Lazy`가 표시되어 있으므로 Spring은 B의 지연 해석 프록시 객체를 만들어 A에 주입합니다.
- 이후 B의 인스턴스화와 초기화를 진행하고, B 안의 A 속성을 주입할 때는 A가 이미 생성되어 있으므로 A를 주입할 수 있습니다.

위의 로딩 흐름에서 알 수 있듯, `@Lazy`가 순환 의존성을 해결하는 핵심은 프록시 객체의 사용입니다.

- **`@Lazy`가 없는 경우**: Spring 컨테이너가 `A`를 초기화할 때 즉시 `B`를 생성하려 하고, `B`를 생성하는 과정에서 다시 `A`를 생성하려 하여 결국 순환 의존성(즉 무한 재귀, 최종적으로 예외 발생)이 생깁니다.
- **`@Lazy`를 사용하는 경우**: Spring은 `B`를 즉시 생성하지 않고 `B`의 프록시 객체를 주입합니다. 이때 `B`는 아직 실제로 초기화되지 않았으므로 `A`의 초기화가 순조롭게 끝날 수 있습니다. `A` 인스턴스가 실제로 `B`의 메서드를 호출할 때에야 프록시 객체가 `B`의 실제 초기화를 트리거합니다.

`@Lazy` 주입 지점 프록시는 생성자 주입의 일부 시나리오를 포함해 어느 정도 순환 의존 체인을 끊을 수 있습니다. 하지만 이것은 설계 차원에서 순환 의존성을 없애는 것이 아니며, 복잡한 의존 관계에서는 더 은밀한 초기화 문제가 생길 수도 있으므로, 여전히 설계상 순환 의존성을 최대한 피하는 것이 모범 사례입니다.

### SpringBoot는 순환 의존성이 발생하는 것을 허용하나요?

SpringBoot 2.6.x 이전에는 기본적으로 순환 의존성을 허용했습니다. 즉 코드에 순환 의존성 문제가 있어도 일반적으로 오류가 나지 않았습니다. SpringBoot 2.6.x 이후에는 공식적으로 순환 의존성이 있는 코드를 작성하는 것을 더 이상 권장하지 않으며, 개발자가 코드를 작성할 때 불필요한 상호 의존을 줄일 것을 권합니다. 이것이 사실 우리가 가장 먼저 해야 할 일이기도 합니다. 순환 의존성 자체가 설계상의 결함이므로, Spring에 지나치게 의존해서 코딩 규범과 품질을 소홀히 해서는 안 됩니다. 어쩌면 미래의 어떤 SpringBoot 버전에서는 순환 의존성이 있는 코드를 완전히 금지할지도 모릅니다.

SpringBoot 2.6.x 이후에 순환 의존성 코드를 리팩터링하고 싶지 않다면 다음 방법을 사용할 수도 있습니다.

- 전역 설정 파일에서 순환 의존성이 존재하도록 허용합니다: `spring.main.allow-circular-references=true`. 가장 단순하고 무식한 방법이며 권장하지 않습니다.
- 순환 의존성을 일으키는 Bean에 `@Lazy` 애너테이션을 추가합니다. 비교적 권장하는 방법입니다. `@Lazy`는 클래스를 지연 로딩할지 여부를 표시하는 데 사용하며, 클래스, 메서드, 생성자, 메서드 파라미터, 멤버 변수에 적용할 수 있습니다.
- ……

## ⭐️Spring 트랜잭션

Spring 트랜잭션에 대한 자세한 소개는 제가 쓴 [Spring 트랜잭션 상세 해설(중국어 글)](./spring-transaction.md) 글을 참고하세요.

### Spring이 트랜잭션을 관리하는 방식에는 몇 가지가 있나요?

- **프로그래밍 방식 트랜잭션**: 코드에 하드코딩합니다(분산 시스템에서 사용을 권장). `TransactionTemplate`이나 `TransactionManager`로 트랜잭션을 직접 관리하며, 트랜잭션 범위가 지나치게 크면 트랜잭션이 커밋되지 않아 타임아웃이 발생할 수 있으므로 트랜잭션은 락보다 더 작은 단위여야 합니다.
- **선언적 트랜잭션**: XML 설정 파일에 설정하거나 애너테이션만으로 처리합니다(단일 애플리케이션이나 단순한 비즈니스 시스템에서 사용을 권장). 실제로는 AOP로 구현되며(`@Transactional` 기반의 애너테이션 방식이 가장 많이 사용됩니다).

### Spring 트랜잭션의 전파 동작(Propagation)에는 어떤 것이 있나요?

**트랜잭션 전파 동작은 비즈니스 계층의 메서드끼리 서로 호출할 때 발생하는 트랜잭션 문제를 해결하기 위한 것입니다.**

트랜잭션 메서드가 다른 트랜잭션 메서드에 의해 호출될 때는 트랜잭션이 어떻게 전파될지 지정해야 합니다. 예를 들어 메서드가 기존 트랜잭션 안에서 계속 실행될 수도 있고, 새 트랜잭션을 시작하여 자신의 트랜잭션 안에서 실행될 수도 있습니다.

트랜잭션 전파 동작으로 가능한 값은 다음과 같습니다.

**1. `TransactionDefinition.PROPAGATION_REQUIRED`**

가장 많이 사용되는 트랜잭션 전파 동작으로, 우리가 평소 자주 사용하는 `@Transactional` 애너테이션이 기본적으로 사용하는 전파 동작입니다. 현재 트랜잭션이 있으면 그 트랜잭션에 참여하고, 현재 트랜잭션이 없으면 새 트랜잭션을 생성합니다.

**2. `TransactionDefinition.PROPAGATION_REQUIRES_NEW`**

새 트랜잭션을 생성하며, 현재 트랜잭션이 있으면 현재 트랜잭션을 일시 중단(suspend)합니다. 즉 외부 메서드가 트랜잭션을 시작했는지와 관계없이 `Propagation.REQUIRES_NEW`가 붙은 내부 메서드는 자신만의 트랜잭션을 새로 시작하며, 시작된 트랜잭션들은 서로 독립적이어서 영향을 주지 않습니다.

**3. `TransactionDefinition.PROPAGATION_NESTED`**

이미 트랜잭션이 있을 때, JDBC 세이브포인트(savepoint)를 지원하는 트랜잭션 매니저는 같은 물리 트랜잭션 안에 세이브포인트를 생성하여 내부 메서드만 부분적으로 롤백할 수 있게 합니다. 내부 메서드가 정상적으로 반환된 뒤에도 외부 트랜잭션이 롤백되면 두 메서드가 기록한 내용이 모두 취소됩니다. 트랜잭션이 없을 때는 `PROPAGATION_REQUIRED`와 동작이 같습니다.

![A가 프록시를 통해 B를 호출한 뒤 롤백되면 REQUIRED와 NESTED의 쓰기는 함께 롤백되고, 독립적으로 커밋된 REQUIRES_NEW의 B 쓰기는 그대로 남습니다](./images/spring-transaction/spring-inner-commit.svg)

**4. `TransactionDefinition.PROPAGATION_MANDATORY`**

현재 트랜잭션이 있으면 그 트랜잭션에 참여하고, 현재 트랜잭션이 없으면 예외를 던집니다. (mandatory: 강제적)

이것은 거의 사용되지 않습니다.

나머지 3가지 트랜잭션 전파 동작도 유효한 설정이며, 외부 트랜잭션이 있는지에 따라 이해해야 합니다.

- **`TransactionDefinition.PROPAGATION_SUPPORTS`**: 현재 트랜잭션이 있으면 그 트랜잭션에 참여하고, 현재 트랜잭션이 없으면 트랜잭션 없이 계속 실행합니다.
- **`TransactionDefinition.PROPAGATION_NOT_SUPPORTED`**: 트랜잭션 없이 실행하며, 현재 트랜잭션이 있으면 현재 트랜잭션을 일시 중단합니다.
- **`TransactionDefinition.PROPAGATION_NEVER`**: 트랜잭션 없이 실행하며, 현재 트랜잭션이 있으면 예외를 던집니다.

### Spring 트랜잭션의 격리 수준에는 어떤 것이 있나요?

트랜잭션 전파 동작과 마찬가지로, 사용하기 편하도록 Spring도 열거형 클래스 `Isolation`을 정의해 두었습니다.

```java
public enum Isolation {

    DEFAULT(TransactionDefinition.ISOLATION_DEFAULT),
    READ_UNCOMMITTED(TransactionDefinition.ISOLATION_READ_UNCOMMITTED),
    READ_COMMITTED(TransactionDefinition.ISOLATION_READ_COMMITTED),
    REPEATABLE_READ(TransactionDefinition.ISOLATION_REPEATABLE_READ),
    SERIALIZABLE(TransactionDefinition.ISOLATION_SERIALIZABLE);

    private final int value;

    Isolation(int value) {
        this.value = value;
    }

    public int value() {
        return this.value;
    }

}
```

아래에서 각 트랜잭션 격리 수준을 차례로 소개합니다.

- **`TransactionDefinition.ISOLATION_DEFAULT`** : 백엔드 데이터베이스의 기본 격리 수준을 사용합니다. MySQL은 기본적으로 `REPEATABLE_READ` 격리 수준을, Oracle은 기본적으로 `READ_COMMITTED` 격리 수준을 사용합니다.
- **`TransactionDefinition.ISOLATION_READ_UNCOMMITTED`** : 가장 낮은 격리 수준으로, 아직 커밋되지 않은 데이터 변경을 읽을 수 있기 때문에 이 격리 수준은 거의 사용되지 않으며 **Dirty Read, Phantom Read, Non-Repeatable Read가 발생할 수 있습니다.**
- **`TransactionDefinition.ISOLATION_READ_COMMITTED`** : 동시에 실행되는 트랜잭션이 이미 커밋한 데이터를 읽을 수 있으며, **Dirty Read는 막을 수 있지만 Phantom Read나 Non-Repeatable Read는 여전히 발생할 수 있습니다.**
- **`TransactionDefinition.ISOLATION_REPEATABLE_READ`** : 같은 필드를 여러 번 읽어도 결과가 항상 일관됩니다. 단, 그 데이터가 자신의 트랜잭션에서 직접 수정된 경우는 예외입니다. **Dirty Read와 Non-Repeatable Read는 막을 수 있지만 Phantom Read는 여전히 발생할 수 있습니다.**
- **`TransactionDefinition.ISOLATION_SERIALIZABLE`** : 가장 높은 격리 수준으로, ACID의 격리를 완전히 따르는 수준입니다. 모든 트랜잭션이 차례차례 하나씩 실행되므로 트랜잭션 간에 간섭이 전혀 발생할 수 없습니다. 즉 **이 수준은 Dirty Read, Non-Repeatable Read, Phantom Read를 모두 방지할 수 있습니다.** 하지만 프로그램 성능에 심각한 영향을 줍니다. 보통은 이 수준을 사용하지 않습니다.

### @Transactional(rollbackFor = Exception.class) 애너테이션을 알고 있나요?

`Exception`은 런타임 예외 `RuntimeException`과 비런타임 예외로 나뉩니다. 트랜잭션 관리는 엔터프라이즈 애플리케이션에서 매우 중요하며, 예외 상황이 발생하더라도 데이터의 일관성을 보장할 수 있게 해 줍니다.

`@Transactional` 애너테이션이 클래스에 적용되면 그 클래스의 모든 public 메서드가 해당 트랜잭션 속성을 갖게 되며, 메서드 수준에서 이 애너테이션을 사용해 클래스 수준의 정의를 덮어쓸 수도 있습니다.

`@Transactional` 애너테이션의 기본 롤백 전략은 `RuntimeException`(런타임 예외) 또는 `Error`를 만났을 때만 트랜잭션을 롤백하고 `Checked Exception`(검사 예외)은 롤백하지 않는 것입니다. Spring은 `RuntimeException`과 Error를 예측할 수 없는 오류로 보고, 검사 예외는 예측 가능한 오류이므로 비즈니스 로직으로 처리할 수 있다고 보기 때문입니다.

![](../../../images/oss/github/javaguide/system-design/framework/spring/spring-transactional-rollbackfor.png)

기본 롤백 전략을 바꾸고 싶다면 `@Transactional` 애너테이션의 `rollbackFor`와 `noRollbackFor` 속성으로 어떤 예외에서 롤백하고 어떤 예외에서는 롤백하지 않을지 지정할 수 있습니다. 예를 들어 모든 예외에서 트랜잭션을 롤백하게 하려면 다음과 같은 애너테이션을 사용할 수 있습니다.

```java
@Transactional(rollbackFor = Exception.class)
public void someMethod() {
// some business logic
}
```

특정 예외에서는 트랜잭션을 롤백하지 않게 하려면 다음과 같은 애너테이션을 사용할 수 있습니다.

```java
@Transactional(noRollbackFor = CustomException.class)
public void someMethod() {
// some business logic
}
```

## Spring Data JPA

JPA는 실전이 중요하므로, 여기서는 일부 지식 포인트만 정리합니다.

### JPA에서 필드 하나를 데이터베이스에 영속화하지 않으려면 어떻게 하나요?

다음과 같은 클래스가 있다고 해 보겠습니다.

```java
@Entity(name="USER")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "ID")
    private Long id;

    @Column(name="USER_NAME")
    private String userName;

    @Column(name="PASSWORD")
    private String password;

    private String secrect;

}
```

`secrect` 필드를 영속화하지 않고, 즉 데이터베이스에 저장하지 않으려면 어떻게 해야 할까요? 다음과 같은 방법을 사용할 수 있습니다.

```java
static String transient1; // static이므로 영속화되지 않음
final String transient2 = "Satish"; // final이므로 영속화되지 않음
transient String transient3; // transient이므로 영속화되지 않음
@Transient
String transient4; // @Transient이므로 영속화되지 않음
```

보통 뒤의 두 가지 방식을 많이 사용하며, 저는 개인적으로 애너테이션 방식을 더 많이 씁니다.

### JPA의 감사(Auditing) 기능은 무엇이며 어떤 용도로 쓰나요?

감사 기능은 주로 데이터베이스 작업의 구체적인 행위를 기록하는 데 도움을 줍니다. 예를 들어 어떤 레코드를 누가, 언제 생성했는지, 마지막으로 수정한 사람은 누구이고 마지막 수정 시각은 언제인지를 기록합니다.

```java
@Data
@AllArgsConstructor
@NoArgsConstructor
@MappedSuperclass
@EntityListeners(value = AuditingEntityListener.class)
public abstract class AbstractAuditBase {

    @CreatedDate
    @Column(updatable = false)
    @JsonIgnore
    private Instant createdAt;

    @LastModifiedDate
    @JsonIgnore
    private Instant updatedAt;

    @CreatedBy
    @Column(updatable = false)
    @JsonIgnore
    private String createdBy;

    @LastModifiedBy
    @JsonIgnore
    private String updatedBy;
}
```

- `@CreatedDate`: 이 필드가 생성 시각 필드임을 나타내며, 이 엔티티가 insert될 때 값이 설정됩니다.

- `@CreatedBy` : 이 필드가 생성자임을 나타내며, 이 엔티티가 insert될 때 값이 설정됩니다.

  `@LastModifiedDate`, `@LastModifiedBy`도 마찬가지입니다.

### 엔티티 간의 연관 관계 애너테이션에는 어떤 것이 있나요?

- `@OneToOne` : 일대일.
- `@ManyToMany`: 다대다.
- `@OneToMany` : 일대다.
- `@ManyToOne`: 다대일.

`@ManyToOne`과 `@OneToMany`를 이용해서도 다대다 연관 관계를 표현할 수 있습니다.

## Spring Security

Spring Security도 실전이 중요하므로, 여기서는 일부 지식 포인트만 정리합니다.

### 요청 접근 권한을 제어하는 방법에는 어떤 것이 있나요?

![](../../../images/oss/github/javaguide/system-design/framework/spring/image-20220728201854641.png)

- `permitAll()`: 로그인 여부와 관계없이 어떤 형태의 접근이든 무조건 허용합니다.
- `anonymous()`: 익명 접근을 허용합니다. 즉 로그인하지 않은 경우에만 접근할 수 있습니다.
- `denyAll()`: 어떤 형태의 접근이든 무조건 거부합니다.
- `authenticated()`: 인증된 사용자만 접근할 수 있습니다.
- `fullyAuthenticated()`: 완전히 인증된 사용자만 접근할 수 있으며, 익명 인증이나 remember-me 인증은 허용하지 않습니다.
- `hasRole(String)` : 지정한 역할(Role)만 접근할 수 있습니다.
- `hasAnyRole(String)` : 하나 이상의 역할을 지정하며, 그중 하나라도 만족하는 사용자는 접근할 수 있습니다.
- `hasAuthority(String)`: 지정한 권한(Authority)을 가진 사용자만 접근할 수 있습니다.
- `hasAnyAuthority(String)`: 하나 이상의 권한을 지정하며, 그중 하나라도 만족하는 사용자는 접근할 수 있습니다.
- `hasIpAddress(String)` : 지정한 ip의 사용자만 접근할 수 있습니다.

### hasRole과 hasAuthority에는 차이가 있나요?

쑹꺼의 이 글을 참고하세요: [Spring Security의 hasRole과 hasAuthority에는 차이가 있을까요?(중국어 글)](https://mp.weixin.qq.com/s/GTNOa2k9_n_H0w24upClRw). 비교적 자세히 소개되어 있습니다.

### ⭐️비밀번호는 어떻게 암호화하나요?

비밀번호 같은 민감한 데이터를 데이터베이스에 저장해야 한다면, 복호화가 가능한 암호화를 사용하지 말고 적응형 단방향 해시 함수로 인코딩한 뒤 저장해야 합니다.

Spring Security는 여러 가지 비밀번호 인코딩 알고리즘 구현을 제공하며 바로 사용할 수 있습니다. 이 구현 클래스들의 인터페이스는 `PasswordEncoder`이며, 비밀번호 인코딩 방식을 직접 정의하려면 `PasswordEncoder` 인터페이스를 구현해야 합니다.

`PasswordEncoder` 인터페이스에는 반드시 구현해야 하는 추상 메서드 `encode()`와 `matches()`, 그리고 필요에 따라 오버라이드할 수 있는 기본 메서드 `upgradeEncoding()`이 있습니다.

```java
public interface PasswordEncoder {
    // 원본 비밀번호를 단방향으로 인코딩
    String encode(CharSequence var1);
    // 원본 비밀번호와 데이터베이스에 저장된 비밀번호를 비교
    boolean matches(CharSequence var1, String var2);
    // 이미 인코딩된 비밀번호의 인코딩을 업그레이드해야 하는지 판단하며, 기본값은 false를 반환
    default boolean upgradeEncoding(String encodedPassword) {
        return false;
    }
}
```

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/image-20220728183540954.png)

공식 문서는 작업 계수(work factor)를 조절할 수 있는 적응형 단방향 함수를 사용하고, 시스템 성능에 맞게 튜닝하여 소요 시간을 검증할 것을 권장합니다. 예: bcrypt, PBKDF2, scrypt, Argon2.

### 시스템에서 사용하는 암호화 알고리즘을 매끄럽게 교체하려면 어떻게 하나요?

개발 중에 기존 암호화 알고리즘이 요구사항을 충족하지 못한다는 것을 갑자기 발견해서 다른 암호화 알고리즘으로 교체해야 한다면 어떻게 해야 할까요?

권장하는 방법은 `DelegatingPasswordEncoder`를 통해 여러 가지 비밀번호 암호화 방식을 함께 지원하여 다양한 비즈니스 요구에 대응하는 것입니다.

이름에서도 알 수 있듯이 `DelegatingPasswordEncoder`는 사실 프록시 클래스이며 완전히 새로운 암호화 알고리즘이 아닙니다. 하는 일은 위에서 언급한 암호화 알고리즘 구현 클래스들을 대리(delegate)하는 것입니다. Spring Security 5.0 이후에는 기본적으로 `DelegatingPasswordEncoder`를 기반으로 비밀번호를 암호화합니다.

## 참고

- 『Spring 기술 내막』(중국어 도서)
- 『처음부터 깊이 있게 배우는 Spring』(중국어 도서): <https://juejin.cn/book/6857911863016390663>
- <http://www.cnblogs.com/wmyskxz/p/8820371.html> (중국어)
- <https://www.journaldev.com/2696/spring-interview-questions-and-answers>
- <https://www.edureka.co/blog/interview-questions/spring-interview-questions/>
- <https://www.cnblogs.com/clwydjgs/p/9317849.html> (중국어)
- <https://howtodoinjava.com/interview-questions/top-spring-interview-questions-with-answers/>
- <http://www.tomaszezula.com/2014/02/09/spring-series-part-5-component-vs-bean/>
- <https://stackoverflow.com/questions/34172888/difference-between-bean-and-autowired>
