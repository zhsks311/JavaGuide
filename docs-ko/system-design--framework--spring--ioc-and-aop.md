---
title: IoC & AOP 상세 해설(빠르게 이해하기)
description: Spring IoC와 AOP의 핵심 원리를 상세히 설명합니다. 제어의 역전, 의존성 주입, 관점 지향 프로그래밍, 동적 프록시 구현 메커니즘을 깊이 있게 다룹니다.
category: 프레임워크
tag:
  - Spring
head:
  - - meta
    - name: keywords
      content: IoC,DI,AOP,Spring IoC 컨테이너,의존성 주입,관점 지향 프로그래밍,동적 프록시,Spring 원리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/ioc-and-aop.md

이 글에서는 다음 질문들을 중심으로 IoC & AOP를 설명합니다.

- IoC란 무엇인가?
- IoC는 어떤 문제를 해결하는가?
- IoC와 DI는 어떻게 다른가?
- AOP란 무엇인가?
- AOP는 어떤 문제를 해결하는가?
- AOP의 활용 사례에는 어떤 것들이 있는가?
- AOP는 왜 관점(Aspect) 지향 프로그래밍이라고 부르는가?
- AOP를 구현하는 방식에는 어떤 것들이 있는가?

먼저 짚고 넘어가겠습니다. IoC & AOP는 Spring이 처음 제시한 개념이 아닙니다. Spring 이전에도 이미 존재했지만, 당시에는 이론에 더 가까웠습니다. Spring이 기술적인 차원에서 이 두 가지 사상을 훌륭하게 구현한 것입니다.

## IoC (Inversion of Control)

### IoC란 무엇인가?

IoC(Inversion of Control)는 제어의 역전, 즉 제어 반전을 뜻합니다. 기술 구현이 아니라 하나의 사상이며, Java 개발에서 객체의 생성과 관리 문제를 다룹니다.

예를 들어 클래스 A가 클래스 B에 의존한다고 해 봅시다.

- **전통적인 개발 방식**: 클래스 A 안에서 new 키워드로 직접 B 객체를 생성합니다.
- **IoC 사상을 사용하는 개발 방식**: new 키워드로 객체를 생성하지 않고, IoC 컨테이너(Spring 프레임워크)가 객체를 인스턴스화하도록 합니다. 어떤 객체가 필요하면 IoC 컨테이너에서 바로 꺼내 쓰면 됩니다.

두 방식을 비교하면, 우리는 "권한 하나를 잃은" 대신(객체를 생성하고 관리할 권한) 이점 하나를 얻은 셈입니다(객체의 생성과 관리 등 일련의 일을 더는 신경 쓰지 않아도 됩니다).

**왜 제어의 역전이라고 부를까?**

- **제어**: 객체를 생성(인스턴스화, 관리)할 권한을 가리킵니다.
- **역전**: 제어권을 외부 환경(IoC 컨테이너)에 넘긴다는 뜻입니다.

![IoC 도식](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/IoC&Aop-ioc-illustration.png)

### IoC는 어떤 문제를 해결할까?

IoC의 사상은 두 당사자가 서로 의존하지 않고, 제3자인 컨테이너가 관련 리소스를 관리하도록 하는 것입니다. 이렇게 하면 어떤 장점이 있을까요?

1. 객체 간의 결합도, 즉 의존 정도가 낮아집니다.
2. 리소스를 관리하기 쉬워집니다. 예를 들어 Spring 컨테이너를 사용하면 싱글톤을 아주 쉽게 구현할 수 있습니다.

예를 들어 User에 대한 작업을 Service와 Dao 두 계층 구조로 개발한다고 해 봅시다.

IoC 사상을 사용하지 않는 경우, Service 계층에서 Dao 계층의 구체적인 구현을 사용하려면 `UserServiceImpl`에서 new 키워드로 `IUserDao`의 구현 클래스 `UserDaoImpl`을 직접 생성해야 합니다(인터페이스를 직접 new 할 수는 없습니다).

아주 훌륭해 보이고 이 방식으로도 구현할 수 있습니다. 하지만 다음과 같은 상황을 상상해 봅시다.

개발 도중 갑자기 `IUserDao` 인터페이스에 대한 다른 구현 클래스를 개발해야 하는 새로운 요구 사항이 들어옵니다. Service 계층이 `IUserDao`의 구체 구현에 의존하고 있으므로 `UserServiceImpl`에서 new 하는 객체를 수정해야 합니다. `IUserDao`의 구체 구현을 참조하는 클래스가 하나뿐이라면 괜찮을 수도 있고 수정하는 데 큰 힘이 들지 않겠지만, 참조하는 곳이 수없이 많다면 `IUserDao`의 구현 방식을 바꿀 때 수정 작업이 매우 골치 아파질 것입니다.

![IoC&Aop-ioc-illustration-dao-service](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/IoC&Aop-ioc-illustration-dao-service.png)

IoC 사상을 사용하면 객체의 제어권(생성, 관리)을 IoC 컨테이너에 넘기고, 사용할 때는 IoC 컨테이너에 "달라고" 요청하기만 하면 됩니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/IoC&Aop-ioc-illustration-dao.png)

### IoC와 DI는 다른가?

IoC(Inverse of Control: 제어의 역전)는 하나의 설계 사상 혹은 일종의 패턴입니다. 이 설계 사상은 **프로그램에서 직접 객체를 생성하던 제어권을 IoC 컨테이너 같은 제3자에게 넘기는 것**입니다. 우리가 흔히 쓰는 Spring 프레임워크에서 IoC 컨테이너는 사실상 Map(key, value)이며, Map에는 각종 객체가 저장됩니다. 다만 IoC는 다른 언어에서도 활용되며 Spring만의 것은 아닙니다.

IoC의 가장 흔하고 합리적인 구현 방식을 의존성 주입(Dependency Injection, 줄여서 DI)이라고 합니다.

마틴 파울러(Martin Fowler)는 한 글에서 IoC의 이름을 DI로 바꾸자고 제안했습니다. 원문은 다음과 같으며, 원문 주소는 <https://martinfowler.com/articles/injection.html> 입니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/martin-fowler-injection.png)

파울러의 요지는 IoC는 너무 포괄적이고 의미가 명확하지 않아 많은 사람이 혼란스러워하므로, DI라는 이름으로 이 패턴을 정확히 가리키는 편이 낫다는 것입니다.

## AOP (Aspect Oriented Programming)

여기서는 전문 용어를 많이 다루지 않으며, AOP의 사상을 분명하게 설명하는 것이 핵심 목적입니다.

### AOP란 무엇인가?

AOP(Aspect Oriented Programming)는 관점 지향 프로그래밍입니다. AOP는 OOP(객체 지향 프로그래밍)의 연장선으로, 둘은 서로 보완하는 관계이며 대립하지 않습니다.

AOP의 목적은 횡단 관심사(로그 기록, 트랜잭션 관리, 권한 제어, API Rate Limiting(요청 제한), API 멱등성 등)를 핵심 비즈니스 로직에서 분리하고, 동적 프록시, 바이트코드 조작 등의 기술로 코드 재사용과 결합도 분리를 실현하여 코드의 유지보수성과 확장성을 높이는 것입니다. OOP의 목적은 비즈니스 로직을 객체의 속성과 행위에 따라 캡슐화하고, 클래스, 객체, 상속, 다형성 등의 개념으로 코드의 모듈화와 계층화(코드 재사용도 가능)를 실현하여 코드의 가독성과 유지보수성을 높이는 것입니다.

### AOP는 왜 관점 지향 프로그래밍이라고 부를까?

AOP를 관점 지향 프로그래밍이라고 부르는 이유는, 핵심 사상이 횡단 관심사를 핵심 비즈니스 로직에서 분리하여 하나하나의 **관점(Aspect)**으로 만드는 것이기 때문입니다.

![관점 지향 프로그래밍 도식](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/aop-program-execution.jpg)

여기서 AOP의 핵심 용어도 함께 정리하겠습니다(이해되지 않아도 괜찮으니 계속 읽어 내려가면 됩니다).

- **횡단 관심사(cross-cutting concerns)**: 여러 클래스나 객체에 공통되는 행위(로그 기록, 트랜잭션 관리, 권한 제어, API Rate Limiting(요청 제한), API 멱등성 등)입니다.
- **관점(Aspect)**: 횡단 관심사를 캡슐화한 클래스이며, 하나의 관점은 하나의 클래스입니다. 관점은 여러 Advice를 정의하여 구체적인 기능을 구현할 수 있습니다.
- **조인 포인트(JoinPoint)**: 메서드 호출 또는 메서드 실행 시의 특정 시점(메서드 호출, 예외 발생 등)입니다.
- **어드바이스(Advice)**: 관점이 특정 조인 포인트에서 수행하는 동작입니다. 어드바이스에는 다섯 가지 유형이 있으며, 각각 Before(전), After(후), AfterReturning(반환), AfterThrowing(예외), Around(주변) 어드바이스입니다. 앞의 네 가지는 모두 대상 메서드의 앞뒤에서 실행되고, Around 어드바이스는 대상 메서드의 실행 과정을 제어할 수 있습니다.
- **포인트컷(Pointcut)**: 어떤 조인 포인트가 관점에 의해 강화되어야 하는지 매칭하는 표현식입니다. 포인트컷은 애너테이션, 정규 표현식, 논리 연산 등으로 정의할 수 있습니다. 예를 들어 `execution(* com.xyz.service..*(..))`는 `com.xyz.service` 패키지와 그 하위 패키지의 클래스 또는 인터페이스와 매칭됩니다.
- **위빙(Weaving)**: 관점과 대상 객체를 연결하는 과정으로, 어드바이스를 포인트컷이 매칭한 조인 포인트에 적용하는 것입니다. 일반적인 위빙 시점은 컴파일 타임 위빙(Compile-Time Weaving, 예: AspectJ)과 런타임 위빙(Runtime Weaving, 예: AspectJ, Spring AOP) 두 가지입니다.

### AOP의 대표적인 어드바이스 유형에는 무엇이 있을까?

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/aspectj-advice-types.jpg)

- **Before**(전 어드바이스): 대상 객체의 메서드 호출 전에 실행됩니다.
- **After**(후 어드바이스): 대상 객체의 메서드 호출 후에 실행됩니다.
- **AfterReturning**(반환 어드바이스): 대상 객체의 메서드 호출이 완료되어 결과 값을 반환한 뒤에 실행됩니다.
- **AfterThrowing**(예외 어드바이스): 대상 객체의 메서드 실행 중 예외가 던져지거나 발생한 뒤에 실행됩니다. AfterReturning과 AfterThrowing은 상호 배타적입니다. 메서드 호출이 예외 없이 성공하면 반환 값이 있고, 메서드가 예외를 던지면 반환 값이 없습니다.
- **Around**(Around 어드바이스): 대상 객체의 메서드 호출을 프로그램 코드로 직접 제어합니다. Around 어드바이스는 모든 어드바이스 유형 중 조작 가능한 범위가 가장 넓습니다. 대상 객체와 실행할 메서드를 직접 얻을 수 있기 때문에, 대상 메서드 호출의 앞뒤에서 원하는 대로 처리할 수 있고 심지어 대상 메서드를 호출하지 않을 수도 있습니다.

### AOP는 어떤 문제를 해결할까?

OOP는 여러 클래스나 객체에 흩어져 있는 공통 행위(로그 기록, 트랜잭션 관리, 권한 제어, API Rate Limiting(요청 제한), API 멱등성 등)를 잘 처리하지 못합니다. 이런 행위를 일반적으로 **횡단 관심사(cross-cutting concerns)**라고 부릅니다. 각 클래스나 객체에서 이런 행위를 반복해서 구현하면 코드가 중복되고 복잡해지며 유지보수하기 어려워집니다.

AOP는 횡단 관심사(로그 기록, 트랜잭션 관리, 권한 제어, API Rate Limiting(요청 제한), API 멱등성 등)를 **핵심 비즈니스 로직(core concerns, 핵심 관심사)**에서 분리하여 관심사의 분리를 구현할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/crosscut-logic-and-businesslogic-separation%20%20%20%20%20%20.png)

로그 기록을 예로 들어 보겠습니다. 일부 메서드에 통일된 형식으로 로그를 기록해야 한다고 가정하면, AOP 기술을 사용하기 전에는 로그 기록 로직 코드를 일일이 작성해야 하고 전부 똑같은 로직이 반복됩니다.

```java
public CommonResponse<Object> method1() {
      // 비즈니스 로직
      xxService.method1();
      // 구체적인 비즈니스 처리 로직은 생략
      // 로그 기록
      ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
      HttpServletRequest request = attributes.getRequest();
      // 로그를 기록하는 구체적인 로직은 생략. 예: 각종 정보 수집, 데이터베이스에 저장 등...
      return CommonResponse.success();
}

public CommonResponse<Object> method2() {
      // 비즈니스 로직
      xxService.method2();
      // 구체적인 비즈니스 처리 로직은 생략
      // 로그 기록
      ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
      HttpServletRequest request = attributes.getRequest();
      // 로그를 기록하는 구체적인 로직은 생략. 예: 각종 정보 수집, 데이터베이스에 저장 등...
      return CommonResponse.success();
}

// ...
```

AOP 기술을 사용하면 로그 기록 로직을 하나의 관점으로 캡슐화하고, 포인트컷과 어드바이스를 통해 어떤 메서드에서 로그 기록 작업을 수행할지 지정할 수 있습니다.

```java

// 로그 애너테이션
@Target({ElementType.PARAMETER,ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface Log {

    /**
     * 설명
     */
    String description() default "";

    /**
     * 메서드 유형 INSERT DELETE UPDATE OTHER
     */
    MethodType methodType() default MethodType.OTHER;
}

// 로그 관점
@Component
@Aspect
public class LogAspect {
  // 포인트컷: Log 애너테이션이 붙은 모든 메서드
  @Pointcut("@annotation(cn.javaguide.annotation.Log)")
  public void webLog() {
  }

   /**
   * Around 어드바이스
   */
  @Around("webLog()")
  public Object doAround(ProceedingJoinPoint joinPoint) throws Throwable {
    // 구체적인 처리 로직은 생략
  }

  // 나머지 코드는 생략
}
```

이렇게 하면 애너테이션 한 줄로 로그 기록을 구현할 수 있습니다.

```java
@Log(description = "method1",methodType = MethodType.INSERT)
public CommonResponse<Object> method1() {
      // 비즈니스 로직
      xxService.method1();
      // 구체적인 비즈니스 처리 로직은 생략
      return CommonResponse.success();
}
```

### AOP의 활용 사례에는 어떤 것들이 있을까?

- 로그 기록: 커스텀 로그 기록 애너테이션을 만들고 AOP를 활용하면 코드 한 줄로 로그 기록을 구현할 수 있습니다.
- 성능 측정: AOP로 대상 메서드 실행 전후의 실행 시간을 측정하여 최적화와 분석에 활용합니다.
- 트랜잭션 관리: `@Transactional` 애너테이션을 사용하면 Spring이 예외 롤백 같은 트랜잭션 관리를 대신해 주어 반복되는 트랜잭션 관리 로직을 없앨 수 있습니다. `@Transactional` 애너테이션은 AOP를 기반으로 구현되어 있습니다.
- 권한 제어: AOP로 대상 메서드 실행 전에 사용자가 필요한 권한을 가지고 있는지 판단하여, 가지고 있으면 대상 메서드를 실행하고 그렇지 않으면 실행하지 않습니다. 예를 들어 SpringSecurity는 `@PreAuthorize` 애너테이션으로 코드 한 줄만에 커스텀 권한 검증을 구현할 수 있습니다.
- API Rate Limiting(요청 제한): AOP로 대상 메서드 실행 전에 구체적인 Rate Limiting 알고리즘과 구현을 통해 요청을 제한합니다.
- 캐시 관리: AOP로 대상 메서드 실행 전후에 캐시를 읽고 갱신합니다.
- ……

### AOP를 구현하는 방식에는 어떤 것들이 있을까?

AOP의 일반적인 구현 방식에는 동적 프록시, 바이트코드 조작 등이 있습니다.

Spring AOP는 동적 프록시를 기반으로 합니다. 프록시할 객체가 어떤 인터페이스를 구현하고 있다면 Spring AOP는 **JDK Proxy**로 프록시 객체를 생성하고, 인터페이스를 구현하지 않은 객체는 JDK Proxy로 프록시할 수 없으므로 이때는 CGLIB으로 프록시 대상 객체의 서브클래스를 생성하여 프록시로 사용합니다. 아래 그림과 같습니다.

![SpringAOPProcess](https://oss.javaguide.cn/github/javaguide/system-design/framework/spring/230ae587a322d6e4d09510161987d346.jpeg)

**Spring Boot와 Spring의 동적 프록시 전략은 같을까?** 사실은 다르며, 많은 사람이 잘못 이해하고 있습니다.

Spring Boot 2.0 이전에는 `spring.aop.proxy-target-class`의 기본값이 `false`였고, 사용자 인터페이스가 있으면 보통 **JDK 동적 프록시**를 사용했습니다. 대상 클래스에 사용할 수 있는 인터페이스가 없으면 Spring AOP는 여전히 **CGLIB 동적 프록시**로 대체(fallback)하며, 대상 클래스가 인터페이스를 구현하지 않았다는 이유만으로 예외를 던지지는 않습니다. Spring Boot 1.5.x의 AOP 자동 구성 코드는 다음과 같습니다.

```java
@Configuration
@ConditionalOnClass({ EnableAspectJAutoProxy.class, Aspect.class, Advice.class })
@ConditionalOnProperty(prefix = "spring.aop", name = "auto", havingValue = "true", matchIfMissing = true)
public class AopAutoConfiguration {

	@Configuration
	@EnableAspectJAutoProxy(proxyTargetClass = false)
 // 이 설정 클래스는 spring.aop.proxy-target-class=false이거나 명시적으로 설정하지 않은 경우에만 적용됩니다.
 // 즉, 개발자가 프록시 방식을 명시적으로 선택하지 않으면 Spring은 기본적으로 JDK 동적 프록시를 로드합니다.
	@ConditionalOnProperty(prefix = "spring.aop", name = "proxy-target-class", havingValue = "false", matchIfMissing = true)
	public static class JdkDynamicAutoProxyConfiguration {

	}

	@Configuration
	@EnableAspectJAutoProxy(proxyTargetClass = true)
 // 이 설정 클래스는 spring.aop.proxy-target-class=true일 때만 적용됩니다.
 // 즉, 개발자가 속성 설정으로 CGLIB 동적 프록시를 사용하겠다고 명시한 경우 Spring이 이 설정 클래스를 로드합니다.
	@ConditionalOnProperty(prefix = "spring.aop", name = "proxy-target-class", havingValue = "true", matchIfMissing = false)
	public static class CglibAutoProxyConfiguration {

	}

}
```

Spring Boot 2.0부터는 사용자가 아무것도 설정하지 않으면 기본적으로 **CGLIB 동적 프록시**를 사용합니다. JDK 동적 프록시를 강제로 사용하려면 설정 파일에 `spring.aop.proxy-target-class=false`를 추가하면 됩니다. Spring Boot 2.0의 AOP 자동 구성 코드는 다음과 같습니다.

```java
@Configuration
@ConditionalOnClass({ EnableAspectJAutoProxy.class, Aspect.class, Advice.class,
		AnnotatedElement.class })
@ConditionalOnProperty(prefix = "spring.aop", name = "auto", havingValue = "true", matchIfMissing = true)
public class AopAutoConfiguration {

	@Configuration
	@EnableAspectJAutoProxy(proxyTargetClass = false)
 // 이 설정 클래스는 spring.aop.proxy-target-class=false일 때만 적용됩니다.
 // 즉, 개발자가 속성 설정으로 JDK 동적 프록시를 사용하겠다고 명시한 경우 Spring이 이 설정 클래스를 로드합니다.
	@ConditionalOnProperty(prefix = "spring.aop", name = "proxy-target-class", havingValue = "false", matchIfMissing = false)
	public static class JdkDynamicAutoProxyConfiguration {

	}

	@Configuration
	@EnableAspectJAutoProxy(proxyTargetClass = true)
 // 이 설정 클래스는 spring.aop.proxy-target-class=true이거나 명시적으로 설정하지 않은 경우에만 적용됩니다.
 // 즉, 개발자가 프록시 방식을 명시적으로 선택하지 않으면 Spring은 기본적으로 CGLIB 프록시를 로드합니다.
	@ConditionalOnProperty(prefix = "spring.aop", name = "proxy-target-class", havingValue = "true", matchIfMissing = true)
	public static class CglibAutoProxyConfiguration {

	}

}
```

물론 **AspectJ**를 사용할 수도 있습니다! Spring AOP는 이미 AspectJ를 통합하고 있으며, AspectJ는 Java 생태계에서 가장 완전한 AOP 프레임워크라고 할 수 있습니다.

**Spring AOP는 런타임 강화이고, AspectJ는 컴파일 타임, 포스트 컴파일, 클래스 로드 타임 위빙을 지원합니다.** Spring AOP는 프록시(Proxying)를 기반으로 하고, AspectJ는 바이트코드 조작(Bytecode Manipulation)을 기반으로 합니다.

Spring AOP는 이미 AspectJ를 통합하고 있으며, AspectJ는 Java 생태계에서 가장 완전한 AOP 프레임워크라고 할 수 있습니다. AspectJ는 Spring AOP보다 기능이 더 강력하지만, Spring AOP는 상대적으로 더 단순합니다.

관점이 많지 않다면 두 가지의 성능 차이는 크지 않습니다. 하지만 관점이 너무 많다면 AspectJ를 선택하는 편이 좋으며, Spring AOP보다 훨씬 빠릅니다.

## 참고

- AOP in Spring Boot, is it a JDK dynamic proxy or a Cglib dynamic proxy?: <https://www.springcloud.io/post/2022-01/springboot-aop/>
- Spring Proxying Mechanisms: <https://docs.spring.io/spring-framework/reference/core/aop/proxying.html>
