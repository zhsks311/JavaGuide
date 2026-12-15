---
title: SpringBoot 자동 구성 원리 상세 해설
description: SpringBoot 자동 구성(Auto Configuration) 원리를 깊이 있게 분석합니다. @EnableAutoConfiguration, SpringFactories 로딩 메커니즘, 조건부 애너테이션의 동작 원리를 상세히 설명합니다.
category: 프레임워크
tag:
  - SpringBoot
head:
  - - meta
    - name: keywords
      content: Spring Boot 자동 구성,AutoConfiguration,EnableAutoConfiguration,SpringFactories,조건부 애너테이션,Starter,Spring Boot 원리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/spring-boot-auto-assembly-principles.md

> 작성자: [Miki-byte-1024](https://github.com/Miki-byte-1024) & [Snailclimb](https://github.com/Snailclimb)

Spring Boot 이야기가 나오면 면접관이 무척 좋아하는 질문이 있습니다. "SpringBoot 자동 구성 원리를 설명해 보세요."

저는 다음 몇 가지 측면에서 답할 수 있다고 생각합니다.

1. SpringBoot 자동 구성이란 무엇인가?
2. SpringBoot는 자동 구성을 어떻게 구현하는가? 필요한 것만 로드하는 기능은 어떻게 구현하는가?
3. Starter는 어떻게 구현하는가?

분량 문제로 이 글은 깊이 들어가지 않았으니, 독자 여러분이 직접 debug로 SpringBoot 자동 구성 부분의 소스 코드를 살펴보셔도 좋습니다.

## 들어가며

Spring을 써 본 분이라면 XML 설정에 지배당하던 공포를 겪어 보셨을 것입니다. Spring이 이후 애너테이션 기반 설정을 도입했지만, 일부 Spring 기능을 켜거나 서드파티 의존성을 도입할 때는 여전히 XML 또는 Java로 명시적인 설정을 해야 했습니다.

예를 들어 보겠습니다. Spring Boot가 없던 시절에 RESTful Web 서비스를 작성하려면 먼저 다음과 같은 설정을 해야 했습니다.

```java
@Configuration
public class RESTConfiguration
{
    @Bean
    public View jsonTemplate() {
        MappingJackson2JsonView view = new MappingJackson2JsonView();
        view.setPrettyPrint(true);
        return view;
    }

    @Bean
    public ViewResolver viewResolver() {
        return new BeanNameViewResolver();
    }
}
```

`spring-servlet.xml`

```xml
<beans xmlns="http://www.springframework.org/schema/beans"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:context="http://www.springframework.org/schema/context"
    xmlns:mvc="http://www.springframework.org/schema/mvc"
    xsi:schemaLocation="http://www.springframework.org/schema/beans http://www.springframework.org/schema/beans/spring-beans.xsd
    http://www.springframework.org/schema/context/ http://www.springframework.org/schema/context/spring-context.xsd
    http://www.springframework.org/schema/mvc/ http://www.springframework.org/schema/mvc/spring-mvc.xsd">

    <context:component-scan base-package="com.howtodoinjava.demo" />
    <mvc:annotation-driven />

    <!-- JSON Support -->
    <bean name="viewResolver" class="org.springframework.web.servlet.view.BeanNameViewResolver"/>
    <bean name="jsonTemplate" class="org.springframework.web.servlet.view.json.MappingJackson2JsonView"/>

</beans>
```

하지만 Spring Boot 프로젝트에서는 관련 의존성만 추가하면 설정 없이 아래의 `main` 메서드를 실행하는 것만으로 충분합니다.

```java
@SpringBootApplication
public class DemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }
}
```

또한 Spring Boot의 전역 설정 파일 `application.properties` 또는 `application.yml`로 포트 번호 변경, JPA 속성 설정 등 프로젝트 설정을 할 수 있습니다.

**Spring Boot는 왜 이렇게 쓰기 편할까요?** 이는 자동 구성 덕분입니다. **자동 구성은 Spring Boot의 핵심이라고 할 수 있는데, 그렇다면 자동 구성이란 정확히 무엇일까요?**

## SpringBoot 자동 구성이란 무엇인가?

요즘 자동 구성이라고 하면 보통 Spring Boot와 연결 지어 생각합니다. 하지만 사실 Spring Framework가 이미 오래전에 이 기능을 구현해 두었습니다. Spring Boot는 그 위에서 SPI 방식으로 한 단계 더 최적화했을 뿐입니다.

> Spring Boot 2.6 및 그 이전 버전에서는 자동 구성 클래스를 주로 외부 jar 패키지의 `META-INF/spring.factories`를 통해 등록했습니다. Spring Boot 2.7에서는 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`가 도입되었고 기존 등록 방식도 함께 지원했습니다. Spring Boot 3.0에서는 `spring.factories`의 `EnableAutoConfiguration` 키로 자동 구성 클래스를 등록하는 방식에 대한 지원이 제거되었지만, `spring.factories`의 다른 용도에는 영향이 없습니다.

Spring Boot가 없으면 서드파티 의존성을 도입할 때 수동으로 설정해야 해서 매우 번거롭습니다. 하지만 Spring Boot에서는 starter 하나만 도입하면 됩니다. 예를 들어 프로젝트에서 redis를 사용하려면 해당 starter를 프로젝트에 추가하기만 하면 됩니다.

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-redis</artifactId>
</dependency>
```

starter를 도입한 뒤에는 약간의 애너테이션과 간단한 설정만으로 서드파티 컴포넌트가 제공하는 기능을 사용할 수 있습니다.

제 생각에 자동 구성은 간단히 이렇게 이해할 수 있습니다. **애너테이션이나 간단한 설정만으로, Spring Boot의 도움을 받아 어떤 기능을 구현하는 것입니다.**

## SpringBoot는 자동 구성을 어떻게 구현하는가?

먼저 SpringBoot의 핵심 애너테이션 `SpringBootApplication`을 살펴보겠습니다.

```java
@Target({ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Inherited
<1.>@SpringBootConfiguration
<2.>@ComponentScan
<3.>@EnableAutoConfiguration
public @interface SpringBootApplication {

}

@Target({ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Configuration //실제로는 이것도 설정 클래스입니다
public @interface SpringBootConfiguration {
}
```

대략 `@SpringBootApplication`을 `@Configuration`, `@EnableAutoConfiguration`, `@ComponentScan` 애너테이션의 집합으로 볼 수 있습니다. SpringBoot 공식 사이트에 따르면 이 세 애너테이션의 역할은 다음과 같습니다.

- `@EnableAutoConfiguration`: SpringBoot의 자동 구성 메커니즘을 활성화합니다.
- `@Configuration`: 컨텍스트에 추가 bean을 등록하거나 다른 설정 클래스를 import할 수 있게 합니다.
- `@ComponentScan`: `@Component`(`@Service`, `@Controller`) 애너테이션이 붙은 bean을 스캔합니다. 기본적으로 시작 클래스가 위치한 패키지 아래의 모든 클래스를 스캔하며, 일부 bean을 스캔하지 않도록 커스터마이징할 수 있습니다. 아래 그림과 같이 컨테이너에서 `TypeExcludeFilter`와 `AutoConfigurationExcludeFilter`는 제외됩니다.

![](https://oss.javaguide.cn/p3-juejin/bcc73490afbe4c6ba62acde6a94ffdfd~tplv-k3u1fbpfcp-watermark.png)

`@EnableAutoConfiguration`은 자동 구성을 구현하는 중요한 애너테이션이므로, 이 애너테이션부터 살펴보겠습니다.

### @EnableAutoConfiguration: 자동 구성을 구현하는 핵심 애너테이션

`EnableAutoConfiguration`은 단순한 애너테이션일 뿐이고, 자동 구성의 핵심 기능은 실제로 `AutoConfigurationImportSelector` 클래스를 통해 구현됩니다.

```java
@Target({ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Inherited
@AutoConfigurationPackage //역할: main 패키지 아래의 모든 컴포넌트를 컨테이너에 등록
@Import({AutoConfigurationImportSelector.class}) //자동 구성 클래스 xxxAutoconfiguration 로드
public @interface EnableAutoConfiguration {
    String ENABLED_OVERRIDE_PROPERTY = "spring.boot.enableautoconfiguration";

    Class<?>[] exclude() default {};

    String[] excludeName() default {};
}
```

이제 `AutoConfigurationImportSelector` 클래스가 정확히 무엇을 하는지 중점적으로 분석해 보겠습니다.

### AutoConfigurationImportSelector: 자동 구성 클래스 로드

아래에서는 Spring Boot 2.1.x 소스 코드 발췌를 예로 들어 `AutoConfigurationImportSelector`를 분석합니다. 이 코드는 흐름에 영향을 주지 않는 일부 구현을 생략했으므로 독립적인 클래스로 바로 컴파일할 수 없습니다. Spring Boot 2.7 이상 버전에서는 후보 자동 구성 클래스를 주로 `AutoConfiguration.imports` 파일에서 읽으며, 구체적인 소스 코드 구조가 아래의 이전 버전 코드와 다릅니다.

`AutoConfigurationImportSelector` 클래스의 상속 체계는 다음과 같습니다.

```java
public class AutoConfigurationImportSelector implements DeferredImportSelector, BeanClassLoaderAware, ResourceLoaderAware, BeanFactoryAware, EnvironmentAware, Ordered {

}

public interface DeferredImportSelector extends ImportSelector {

}

public interface ImportSelector {
    String[] selectImports(AnnotationMetadata var1);
}
```

보다시피 `AutoConfigurationImportSelector` 클래스는 `ImportSelector` 인터페이스를 구현하므로 이 인터페이스의 `selectImports` 메서드도 구현합니다. 이 메서드는 주로 **조건에 맞는 모든 클래스의 완전한 클래스 이름(FQCN)을 가져오는 데 사용되며, 이 클래스들은 IoC 컨테이너에 로드되어야 합니다.**

```java
private static final String[] NO_IMPORTS = new String[0];

public String[] selectImports(AnnotationMetadata annotationMetadata) {
        // <1>.자동 구성 스위치가 켜져 있는지 판단
        if (!this.isEnabled(annotationMetadata)) {
            return NO_IMPORTS;
        } else {
          //<2>.구성이 필요한 모든 bean 가져오기
            AutoConfigurationMetadata autoConfigurationMetadata = AutoConfigurationMetadataLoader.loadMetadata(this.beanClassLoader);
            AutoConfigurationImportSelector.AutoConfigurationEntry autoConfigurationEntry = this.getAutoConfigurationEntry(autoConfigurationMetadata, annotationMetadata);
            return StringUtils.toStringArray(autoConfigurationEntry.getConfigurations());
        }
    }
```

여기서는 `getAutoConfigurationEntry()` 메서드에 주목해야 하며, 이 메서드는 주로 자동 구성 클래스를 로드하는 역할을 합니다.

이 메서드의 호출 체인은 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/3c1200712655443ca4b38500d615bb70~tplv-k3u1fbpfcp-watermark.png)

이제 `getAutoConfigurationEntry()`의 소스 코드와 함께 자세히 분석해 보겠습니다.

```java
private static final AutoConfigurationEntry EMPTY_ENTRY = new AutoConfigurationEntry();

AutoConfigurationEntry getAutoConfigurationEntry(AutoConfigurationMetadata autoConfigurationMetadata, AnnotationMetadata annotationMetadata) {
        //<1>.
        if (!this.isEnabled(annotationMetadata)) {
            return EMPTY_ENTRY;
        } else {
            //<2>.
            AnnotationAttributes attributes = this.getAttributes(annotationMetadata);
            //<3>.
            List<String> configurations = this.getCandidateConfigurations(annotationMetadata, attributes);
            //<4>.
            configurations = this.removeDuplicates(configurations);
            Set<String> exclusions = this.getExclusions(annotationMetadata, attributes);
            this.checkExcludedClasses(configurations, exclusions);
            configurations.removeAll(exclusions);
            configurations = this.filter(configurations, autoConfigurationMetadata);
            this.fireAutoConfigurationImportEvents(configurations, exclusions);
            return new AutoConfigurationImportSelector.AutoConfigurationEntry(configurations, exclusions);
        }
    }
```

**1단계**:

자동 구성 스위치가 켜져 있는지 판단합니다. 기본값은 `spring.boot.enableautoconfiguration=true`이며, `application.properties` 또는 `application.yml`에서 설정할 수 있습니다.

![](https://oss.javaguide.cn/p3-juejin/77aa6a3727ea4392870f5cccd09844ab~tplv-k3u1fbpfcp-watermark.png)

**2단계**:

`EnableAutoConfiguration` 애너테이션의 `exclude`와 `excludeName`을 가져옵니다.

![](https://oss.javaguide.cn/p3-juejin/3d6ec93bbda1453aa08c52b49516c05a~tplv-k3u1fbpfcp-zoom-1.png)

**3단계**

이 글에서 사용한 Spring Boot 2.1.x 소스 코드에서는 자동 구성이 필요한 모든 설정 클래스를 가져올 때 `META-INF/spring.factories`를 읽습니다.

```plain
spring-boot/spring-boot-project/spring-boot-autoconfigure/src/main/resources/META-INF/spring.factories
```

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/58c51920efea4757aa1ec29c6d5f9e36~tplv-k3u1fbpfcp-watermark.png)

아래 그림에서 이 파일의 설정 내용이 모두 읽힌 것을 볼 수 있습니다. `XXXAutoConfiguration`의 역할은 필요에 따라 컴포넌트를 로드하는 것입니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/94d6e1a060ac41db97043e1758789026~tplv-k3u1fbpfcp-watermark.png)

이 의존성 아래의 `META-INF/spring.factories`만 읽히는 것이 아니라, 클래스패스에 있는 다른 jar 패키지의 같은 이름 리소스도 `SpringFactoriesLoader`가 병합해서 읽습니다. 주의할 점은, Starter는 보통 의존성을 묶는 용도의 jar일 뿐이며 자동 구성 코드와 등록 파일은 독립적인 autoconfigure 모듈에 둘 수도 있고 Starter와 합칠 수도 있으므로, 모든 Starter가 반드시 `spring.factories`를 포함해야 하는 것은 아니라는 점입니다.

그래서 druid 데이터베이스 커넥션 풀의 Spring Boot Starter가 `META-INF/spring.factories` 파일을 만들어 둔 것을 분명하게 볼 수 있습니다.

Spring Boot 2.6 및 그 이전 버전용 자동 구성을 작성하려면 이 등록 방식을 사용해야 하며, Spring Boot 3.x를 대상으로 하는 자동 구성은 `AutoConfiguration.imports`를 사용해야 합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/68fa66aeee474b0385f94d23bcfe1745~tplv-k3u1fbpfcp-watermark.png)

**4단계**:

여기서 면접관이 이렇게 물을 수 있습니다. "`spring.factories`에 설정이 이렇게 많은데, 시작할 때마다 전부 로드하나요?"

분명히 그럴 수는 없습니다. debug를 계속 따라가 보면 `configurations`의 값이 줄어든 것을 확인할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/267f8231ae2e48d982154140af6437b0~tplv-k3u1fbpfcp-watermark.png)

이 단계에서 한 차례 필터링을 거치기 때문입니다. `@ConditionalOnXXX`의 모든 조건을 만족해야 해당 클래스가 유효해집니다.

```java
@Configuration
// 관련 클래스인 RabbitTemplate과 Channel이 존재하는지 확인
// 존재해야만 로드됨
@ConditionalOnClass({ RabbitTemplate.class, Channel.class })
@EnableConfigurationProperties(RabbitProperties.class)
@Import(RabbitAnnotationDrivenConfiguration.class)
public class RabbitAutoConfiguration {
}
```

관심 있는 분은 Spring Boot가 제공하는 조건부 애너테이션을 자세히 알아보세요.

- `@ConditionalOnBean`: 컨테이너에 지정한 Bean이 있는 조건에서
- `@ConditionalOnMissingBean`: 컨테이너에 지정한 Bean이 없는 경우에
- `@ConditionalOnSingleCandidate`: 지정한 Bean이 컨테이너에 하나만 있거나, 여러 개 있더라도 우선 Bean이 지정된 경우
- `@ConditionalOnClass`: 클래스패스에 지정한 클래스가 있는 조건에서
- `@ConditionalOnMissingClass`: 클래스패스에 지정한 클래스가 없는 조건에서
- `@ConditionalOnProperty`: 지정한 속성이 지정한 값을 가지고 있는지
- `@ConditionalOnResource`: 클래스패스에 지정한 리소스가 있는지
- `@ConditionalOnExpression`: SpEL 표현식을 판단 조건으로 사용
- `@ConditionalOnJava`: Java 버전을 판단 조건으로 사용
- `@ConditionalOnJndi`: JNDI가 존재하는 조건에서 지정한 위치를 확인
- `@ConditionalOnNotWebApplication`: 현재 프로젝트가 Web 프로젝트가 아닌 조건에서
- `@ConditionalOnWebApplication`: 현재 프로젝트가 Web 프로젝트인 조건에서

## Starter는 어떻게 구현하는가

말로만 하는 것은 헛된 일이니, 이제 직접 starter를 하나 만들어 커스텀 스레드 풀을 구현해 보겠습니다.

첫 번째 단계, `threadpool-spring-boot-starter` 프로젝트를 생성합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/1ff0ebe7844f40289eb60213af72c5a6~tplv-k3u1fbpfcp-watermark.png)

두 번째 단계, Spring Boot 관련 의존성을 추가합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/5e14254276604f87b261e5a80a354cc0~tplv-k3u1fbpfcp-watermark.png)

세 번째 단계, `ThreadPoolAutoConfiguration`을 생성합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/1843f1d12c5649fba85fd7b4e4a59e39~tplv-k3u1fbpfcp-watermark.png)

네 번째 단계, 자동 구성 클래스를 등록합니다. Spring Boot 2.6 및 그 이전 버전에서는 `threadpool-spring-boot-starter` 프로젝트의 resources 패키지 아래에 `META-INF/spring.factories` 파일을 만듭니다. Spring Boot 2.7 이상에서는 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`를 사용해야 하며, Spring Boot 3.x를 대상으로 할 때 자동 구성 클래스에는 보통 `@AutoConfiguration`을 붙입니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/97b738321f1542ea8140484d6aaf0728~tplv-k3u1fbpfcp-watermark.png)

마지막으로 새 프로젝트를 만들어 `threadpool-spring-boot-starter`를 추가합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/edcdd8595a024aba85b6bb20d0e3fed4~tplv-k3u1fbpfcp-watermark.png)

테스트 통과!!!

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/9a265eea4de742a6bbdbbaa75f437307~tplv-k3u1fbpfcp-watermark.png)

## 정리

Spring Boot는 `@EnableAutoConfiguration`으로 자동 구성을 활성화하고, 클래스패스에 등록된 후보 자동 구성 클래스를 로드합니다. Spring Boot 2.6 및 그 이전 버전에서는 주로 `spring.factories`로 등록하고, Spring Boot 2.7 이상에서는 `AutoConfiguration.imports`를 사용합니다. 자동 구성 클래스는 `@Conditional` 계열 애너테이션과 결합하여 필요할 때만 적용됩니다. Starter의 주된 역할은 자주 쓰는 의존성을 묶는 것이며, 자동 구성이 적용되기 위해 요구되는 고정된 패키지 이름이 아닙니다.
