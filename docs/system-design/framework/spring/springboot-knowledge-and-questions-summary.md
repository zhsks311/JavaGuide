---
title: Spring Boot 자주 나오는 면접 질문 정리
description: Spring Boot 면접에서는 보통 무엇을 물을까요? 주문과 리포트가 데이터 소스를 함께 쓰는 사례를 통해 Starter와 자동 구성의 차이, 커스텀 Bean이 주입 결과에 미치는 영향, 설정이 적용되지 않을 때의 원인 분석 방법을 설명합니다.
category: 프레임워크
tag:
  - Spring
head:
  - - meta
    - name: keywords
      content: Spring Boot 면접 질문,자동 구성,Starter,ConditionalOnMissingBean,JdbcTemplate,설정 파일,Actuator
---

면접관이 Spring Boot의 자동 구성은 어떻게 구현되는지 물었습니다. 여러분은 `@SpringBootApplication`에서 시작해 `@EnableAutoConfiguration`까지 설명하고, 자주 쓰는 조건부 애너테이션도 몇 가지 소개했습니다.

면접관이 이어서 묻습니다. **프로젝트에서 원래는 Spring Boot가 자동 구성한 `JdbcTemplate`을 쓰고 있었습니다. 이제 리포트 모듈에만 별도의 `JdbcTemplate`을 정의하면, 주문 모듈은 원래 쓰던 것을 계속 쓸 수 있을까요?**

이 질문에 제대로 답하려면 Spring Boot가 어떤 조건에서 이 Bean을 대신 만들어 주는지 알아야 합니다.

## Spring Boot 면접에서는 보통 어떤 질문이 나올까요?

이력서에 Spring Boot로 쇼핑몰 프로젝트를 개발했다고 적었다면, 먼저 직접 작성해 본 기능을 가지고 연습해 보면 좋습니다.

- **프로젝트 시작**. 시작 클래스는 왜 보통 프로젝트의 루트 패키지에 두나요? 새로 `Service`를 작성했는데 실행할 때 해당 Bean을 찾을 수 없다는 메시지가 뜬다면 어떻게 원인을 찾나요?
- **자동 구성**. Starter를 추가하면 어떤 Bean을 바로 주입받을 수 있나요? 프로젝트에 데이터 소스가 두 개 있다면 Spring Boot는 어느 쪽을 써야 하는지 어떻게 알까요?
- **설정 파일**. `application.properties`와 `application-prod.properties`에 같은 파라미터가 모두 설정되어 있다면 운영 환경에서는 어느 값이 쓰이나요? 실행할 때 커맨드 라인 인자까지 넘기면 어떻게 되나요?

## Starter를 추가하기만 하면 Spring Boot가 Bean을 만들어 줄까요?

Spring Boot 3.4.0을 예로 들겠습니다. 새 프로젝트에 `spring-boot-starter-jdbc`와 H2 데이터베이스 드라이버를 추가하면, 설정을 한 줄도 쓰지 않아도 `JdbcTemplate`을 바로 주입받아 인메모리 데이터베이스에 접근할 수 있습니다.

**Starter는 의존성을 대신 추가해 줍니다.** Maven 의존성 트리를 열어 보면 JDBC Starter가 Spring JDBC와 HikariCP 커넥션 풀을 함께 가져온 것을 볼 수 있습니다. MySQL로 바꾸려면 해당 드라이버를 추가하고 데이터베이스 커넥션 정보도 설정해야 합니다.

**자동 구성은 어떤 Bean을 Spring Boot가 제공할지 결정합니다.** 시작 클래스의 `@SpringBootApplication`은 `@EnableAutoConfiguration`을 통해 자동 구성을 활성화합니다. Spring Boot는 클래스패스의 `AutoConfiguration.imports` 파일에서 후보 구성 클래스를 읽은 뒤 조건에 따라 걸러냅니다.

예를 들어 [JdbcTemplateAutoConfiguration](https://github.com/spring-projects/spring-boot/blob/v3.4.0/spring-boot-project/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/jdbc/JdbcTemplateAutoConfiguration.java)은 클래스패스에 `JdbcTemplate` 등의 클래스가 있는지 확인하고, 주입에 사용할 데이터 소스를 하나로 특정할 수 있는지도 살펴봅니다.

주문 DB와 리포트 DB가 각각 데이터 소스를 하나씩 갖고 있고, 둘 다 `@Primary`를 붙이지 않았으며 나머지 조건은 같다고 가정해 보겠습니다. Spring Boot는 대신 골라 줄 수 없으므로 이 자동 구성을 건너뜁니다. 둘 중 하나의 데이터 소스에 `@Primary`를 붙이면 이 조건이 충족됩니다.

## 리포트 모듈에 Bean을 추가했더니 주문 조회까지 영향을 받는 이유는 무엇일까요?

처음 질문으로 돌아가 보겠습니다. 주문과 리포트가 데이터 소스를 하나 같이 쓰고, 주문 조회는 원래 `spring.jdbc.template.query-timeout=3s`로 3초 타임아웃을 설정해 두었다고 가정합니다. 리포트 조회는 느린 편이라 별도로 30초를 설정하려 합니다.

```java
@Bean
JdbcTemplate reportJdbc(DataSource dataSource) {
    JdbcTemplate jdbc = new JdbcTemplate(dataSource);
    jdbc.setQueryTimeout(30);
    return jdbc;
}
```

주문 모듈은 계속 타입으로 `JdbcTemplate`을 주입받고 있었고, 코드는 한 줄도 바꾸지 않았습니다. 그런데 다시 시작하고 나니 주문 조회의 타임아웃도 30초가 되었습니다.

![리포트용 템플릿을 추가한 뒤, 주문 조회가 타입으로 주입받는 템플릿이 jdbcTemplate에서 reportJdbc로 바뀌고 타임아웃이 3초에서 30초로 변경됨](../../../images/oss/github/javaguide/system-design/framework/spring/jdbc-template-backoff.webp)

[JdbcTemplateConfiguration](https://github.com/spring-projects/spring-boot/blob/v3.4.0/spring-boot-project/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/jdbc/JdbcTemplateConfiguration.java)을 열어 보면 결과를 좌우하는 이 애너테이션이 보입니다.

```java
@ConditionalOnMissingBean(JdbcOperations.class)
```

`JdbcTemplate`은 `JdbcOperations` 인터페이스를 구현합니다. Spring Boot는 조건에 맞는 `reportJdbc`가 이미 있음을 확인하고 기본 템플릿 구성을 건너뛰었습니다. 컨테이너에는 이 템플릿 하나만 남았으므로 주문 모듈도 자연스럽게 이것을 사용하게 됩니다.

**`reportJdbc`의 이름을 바꾸면 해결될까요?** 해결되지 않습니다. 여기서 확인하는 것은 이름이 아니라 타입입니다.

그럼 실행할 때 `--spring.jdbc.template.query-timeout=3s`를 붙이면 어떨까요? 커맨드 라인 인자의 우선순위가 설정 파일보다 높은 것은 맞습니다. 하지만 원래 이 설정을 읽던 팩토리 메서드가 아예 실행되지 않았습니다. 지금 쓰이는 템플릿은 우리가 직접 만든 것이고, 코드에는 30초라고 적혀 있습니다.

두 모듈이 각자 다른 템플릿을 쓰게 하려면, 타임아웃이 3초인 주문용 템플릿을 하나 더 선언하고 `@Primary`를 붙이면 됩니다. 리포트 모듈은 주입받을 때 `@Qualifier("reportJdbc")`로 자신의 템플릿을 지정합니다.

## 자동 구성 관련 꼬리 질문은 어떻게 준비할까요?

프로젝트에서 써 본 Starter를 하나 골라 직접 Bean을 추가해 보고, 두 번의 실행 결과를 비교해 보시길 권합니다. 로컬에서 실행할 때 `--debug`를 붙이고 로그에서 `CONDITIONS EVALUATION REPORT`를 검색해 보세요.

위의 예시로 말하자면, `reportJdbc`를 추가한 뒤에도 `JdbcTemplateAutoConfiguration`은 여전히 `Positive matches`에 나타납니다. 이어서 `Negative matches`에서 이 클래스가 임포트하는 `JdbcTemplateConfiguration`을 검색하면, 어떤 Bean 때문에 조건이 더 이상 성립하지 않는지 확인할 수 있습니다.

이미 Actuator를 도입한 웹 애플리케이션이라면, [`/actuator/conditions`](https://docs.spring.io/spring-boot/3.4/reference/actuator/endpoints.html) 엔드포인트를 열어 두었을 경우 접근 권한이 있는 상태에서 조건 매칭 결과를 바로 확인할 수도 있습니다.

Spring이 어느 단계에서 이 판단을 내리는지 더 알고 싶다면, [Spring Boot 핵심 소스 코드 해설](./springboot-source-code.md)을 따라가며 브레이크포인트를 두 개 걸어 보세요.

## 면접 전에는 어떻게 복습할까요?

복습할 때는 1분 동안 프로젝트에서 어떤 Bean을 Spring Boot가 대신 구성해 주었는지, 어떤 경우에 그것이 적용되지 않는지 스스로 설명해 보세요. 그런 다음 이 글의 설명과 비교하면서, 적용 조건을 빠뜨렸는지 아니면 검증 방법을 제대로 설명하지 못했는지 확인해 보면 좋습니다. 면접이 가까워지면 지원하려는 직무의 면접 후기를 한 편 골라, 면접관의 꼬리 질문을 따라 한 번 더 연습해 보세요.
