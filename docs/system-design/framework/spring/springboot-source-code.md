---
title: "Spring Boot 핵심 소스 코드 해설"
description: "Spring Boot 소스 코드는 어디서부터 읽어야 할까요? 두 개의 브레이크포인트로 JdbcTemplate 생성 과정을 따라가며 Spring이 BeanDefinition을 등록하고 팩토리 메서드를 호출하는 위치를 찾고, 자동 구성이 왜 건너뛰어지는지 이해합니다."
category: 프레임워크
tag:
  - Spring
head:
  - - meta
    - name: keywords
      content: Spring Boot 소스 코드,SpringApplication,자동 구성,BeanDefinition,JdbcTemplate,ConditionalOnMissingBean
---

처음 Spring Boot 소스 코드를 읽을 때는 보통 `SpringApplication.run()`부터 시작해서 한 줄씩 따라 내려가게 됩니다. 정작 내가 궁금한 Bean이 어떻게 만들어지는지는 보지도 못했는데, 벌써 리스너 몇 개를 거쳐 버리곤 합니다.

그래서 저는 먼저 프로젝트에서 써 본 Bean 하나를 골라 보는 방법을 권합니다. 예를 들어 평소에 그냥 주입받아 쓰던 `JdbcTemplate`은 도대체 어느 줄의 코드가 만드는 걸까요? 직접 `@Bean` 메서드를 작성했다면, **메서드가 아직 실행되지도 않았는데 Spring Boot는 어떻게 기본 구성을 건너뛰어도 된다는 것을 알까요?**

## 첫 번째 브레이크포인트는 어디에 걸까?

여기서는 Spring Boot 3.4.0과 Spring Framework 6.2.0을 사용합니다. 새 Spring Boot 프로젝트를 만들고 `spring-boot-starter-jdbc`와 H2 데이터베이스 드라이버를 추가합니다. `application.properties`에는 `spring.jdbc.template.query-timeout=3s` 한 줄을 넣습니다.

시작 클래스 `DemoApplication`의 `main()` 메서드를 수정해서, 컨테이너에 있는 모든 `JdbcTemplate`의 이름과 쿼리 타임아웃을 출력하게 합니다.

```java
var context = SpringApplication.run(DemoApplication.class, args);
context.getBeansOfType(JdbcTemplate.class).forEach((name, jdbc) ->
        System.out.println(name + " -> " + jdbc.getQueryTimeout()));
```

처음 실행하면 `jdbcTemplate -> 3`이 출력됩니다. Bean 이름을 알았으니, Spring Boot 소스에서 `JdbcTemplate jdbcTemplate(`을 검색하면 [JdbcTemplateConfiguration](https://github.com/spring-projects/spring-boot/blob/v3.4.0/spring-boot-project/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/jdbc/JdbcTemplateConfiguration.java)에 있는 팩토리 메서드를 바로 찾을 수 있습니다.

첫 번째 브레이크포인트는 이 메서드 안에서 `JdbcTemplate`을 생성하는 줄에 겁니다. 디버그 모드로 실행해서 프로그램이 멈추면 전달된 두 파라미터를 살펴보세요. 하나는 데이터 소스인 `DataSource`이고, 다른 하나는 `JdbcProperties`입니다. 후자의 `template` 속성을 펼치면 우리가 설정한 3초가 보입니다.

몇 줄 더 진행하면 팩토리 메서드가 타임아웃을 초 단위로 환산한 뒤 `setQueryTimeout()`을 호출합니다. 앞에서 출력된 3이 바로 여기서 나온 값입니다.

## Spring은 이 메서드를 호출해야 한다는 것을 어떻게 알까?

방금 걸어 둔 브레이크포인트에서 호출 스택을 거슬러 올라가면 `ConstructorResolver.instantiateUsingFactoryMethod()`를 찾을 수 있습니다. Spring은 이미 어떤 클래스의 어떤 메서드를 호출할지 알고 있다는 뜻입니다. 그렇다면 이 정보는 언제 기록된 걸까요?

[SpringApplication.run()](https://github.com/spring-projects/spring-boot/blob/v3.4.0/spring-boot-project/spring-boot/src/main/java/org/springframework/boot/SpringApplication.java)으로 돌아가 `refreshContext(context)`를 찾습니다. 계속 따라가면 Spring Framework의 [refresh()](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-context/src/main/java/org/springframework/context/support/AbstractApplicationContext.java)에 도달합니다. 여기서 먼저 두 가지 호출에 주목하세요.

- `invokeBeanFactoryPostProcessors()`. 여기서 설정 클래스 후처리기가 호출되어, 시작 클래스가 가져온 설정을 해석하고 조건에 맞는 `@Bean` 메서드에 대해 Bean 정의를 등록합니다.
- `finishBeanFactoryInitialization()`. 여기서 나머지 지연 로딩이 아닌 싱글톤을 생성합니다. 이 예제에서는 조금만 더 따라가 보면 Spring이 앞서 본 팩토리 메서드를 호출해 템플릿을 만드는 모습이 보입니다.

첫 번째 단계를 자세히 보고 싶다면 [ConfigurationClassBeanDefinitionReader](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-context/src/main/java/org/springframework/context/annotation/ConfigurationClassBeanDefinitionReader.java)의 `loadBeanDefinitionsForBeanMethod()` 끝부분에서 `registerBeanDefinition()`을 호출하는 줄을 찾아 두 번째 브레이크포인트를 걸면 됩니다.

프로젝트 하나에는 Bean이 수백 개일 수도 있습니다. 이 브레이크포인트에 `"jdbcTemplate".equals(beanName)`이라는 조건을 붙이면, 우리가 관심 있는 템플릿을 등록할 때만 프로그램이 멈춥니다.

다시 실행하면 이번에는 먼저 등록 구문에서 멈춥니다. `beanDefToRegister`를 펼쳐 보면, `factoryBeanName`은 메서드를 선언한 설정 클래스 Bean을 가리키고 `factoryMethodName`의 값은 `jdbcTemplate`입니다.

등록 구문을 한 단계 실행한 뒤, 디버거에서 컨테이너가 이 Bean 정의를 조회할 수 있는지 확인해 보세요.

```java
this.registry.containsBeanDefinition("jdbcTemplate")
```

결과는 이미 `true`입니다. 그런데 `JdbcTemplate`을 생성하는 그 브레이크포인트는 어떻게 되었을까요? 계속 실행해야 비로소 그곳에서 멈춥니다. **Bean 정의를 등록하는 시점에 Spring은 이 객체를 어떻게 만들지만 기록해 두었을 뿐, 싱글톤 객체 자체는 아직 만들어지지 않았습니다.**

## 직접 작성한 팩토리 메서드가 실행되기도 전에 기본 구성이 건너뛰어지는 이유는?

시작 클래스에 리포트용 템플릿을 하나 추가해 봅니다.

```java
@Bean
JdbcTemplate reportJdbc(DataSource dataSource) {
    JdbcTemplate jdbc = new JdbcTemplate(dataSource);
    jdbc.setQueryTimeout(30);
    return jdbc;
}
```

등록 브레이크포인트의 조건을 `"reportJdbc".equals(beanName)`으로 바꾸고, 첫 번째 브레이크포인트는 `reportJdbc()`의 메서드 본문 안으로 옮깁니다. 다시 실행하면 프로그램은 먼저 `reportJdbc`의 등록 구문에서 멈춥니다. 이 시점에 메서드 본문의 코드는 한 줄도 실행되지 않았는데, 메서드 선언만 보고도 Spring은 반환 타입이 `JdbcTemplate`이라는 것을 압니다.

이제 기본 구성 클래스에 붙은 `@ConditionalOnMissingBean(JdbcOperations.class)`를 봅시다. `JdbcTemplate`은 `JdbcOperations` 인터페이스를 구현하므로, 방금 등록된 Bean 정의가 이 타입과 이미 일치합니다. 그래서 기본 구성이 건너뛰어집니다. 계속 실행하면 우리가 작성한 팩토리 메서드만 실행되고, 최종적으로 `reportJdbc -> 30`이 출력됩니다.

아래 그림에서 두 번의 실행을 나란히 놓고 보세요. 둘째 줄을 따라 "건너뛰기"까지 읽은 시점에 Spring의 손에는 이미 `reportJdbc`의 정의가 있었고, 그 팩토리 메서드를 호출할 필요는 없었습니다.

![JdbcOperations를 확인할 때 이미 reportJdbc 정의가 있으면 기본 템플릿 등록을 건너뛰고, 팩토리 메서드는 그 이후에 실행된다](./images/springboot-source-code/jdbc-template-registration.svg)

주문 조회에는 기존의 3초 타임아웃을 그대로 유지해야 한다면, [Spring Boot 자주 나오는 면접 질문 정리](./springboot-knowledge-and-questions-summary.md)에서 주문용과 리포트용 템플릿을 따로 설정하는 방법을 참고할 수 있습니다.

## 버전마다 Spring Boot 소스의 진입점이 다르다면?

방금 예제에서 한 걸음 더 거슬러 올라가 볼 수 있습니다. 프로젝트에서 JDBC 자동 구성 클래스를 직접 import하지 않았는데, Spring Boot는 이 클래스를 어디서 찾았을까요?

Spring Boot 소스를 읽을 때는 사용하는 버전을 꼭 확인해야 합니다. **2.1** 버전이라면, [이 버전의 문서](https://docs.spring.io/spring-boot/docs/2.1.18.RELEASE/reference/html/boot-features-developing-auto-configuration.html)와 [자동 구성 원리 상세 설명](./spring-boot-auto-assembly-principles.md)을 함께 보면서 `META-INF/spring.factories`의 `EnableAutoConfiguration` 키 아래에서 후보 구성 클래스를 찾을 수 있습니다. 이 글의 **3.4.0**으로 오면 [AutoConfiguration.imports](https://github.com/spring-projects/spring-boot/blob/v3.4.0/spring-boot-project/spring-boot-autoconfigure/src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports)를 봐야 합니다.

두 버전의 파일에서 같은 클래스 이름 `JdbcTemplateAutoConfiguration`을 검색한 다음, 그 클래스를 로딩하는 코드를 찾아가 보세요. 이렇게 하면 파일 위치가 바뀌더라도 어디서부터 이어서 읽어야 할지 알 수 있습니다.

같은 방법은 다른 프레임워크에도 통합니다. Dubbo를 읽을 때는 원격 호출을 한 번 따라가면서 클라이언트가 어느 단계에서 서비스 제공자를 골라내는지 확인해 보세요. Netty를 읽을 때는 메시지 하나를 일부러 두 번에 나눠 디코더에 넣어서, 비즈니스 핸들러가 언제 그 메시지를 받게 되는지 확인해 보세요.
