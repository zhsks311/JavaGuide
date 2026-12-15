---
title: Spring에서 사용되는 디자인 패턴 상세 해설
description: Spring 프레임워크 디자인 패턴 상세 해설. 팩토리 패턴, 프록시 패턴, 싱글톤 패턴, 템플릿 메서드 등이 Spring 소스 코드에서 어떻게 적용되는지 다룹니다.
category: 프레임워크
tag:
  - Spring
head:
  - - meta
    - name: keywords
      content: Spring 디자인 패턴,팩토리 패턴,프록시 패턴,템플릿 메서드,싱글톤,전략 패턴,어댑터 패턴,Spring 소스 코드
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/spring-design-patterns-summary.md

"JDK에서는 어떤 디자인 패턴이 사용되나요? Spring에서는 어떤 디자인 패턴이 사용되나요?" 이 두 질문은 면접에서 비교적 자주 나옵니다.

인터넷에서 Spring의 디자인 패턴을 설명한 글을 검색해 봤더니 거의 다 천편일률적이었고, 대부분 오래된 글이었습니다. 그래서 며칠에 걸쳐 직접 정리해 보았습니다.

개인의 능력이 부족하므로 글에 오류가 있다면 언제든 지적해 주세요. 또한 지면이 한정되어 있어 디자인 패턴과 일부 소스 코드 해석은 간단히만 짚고 넘어갑니다. 이 글의 주된 목적은 Spring에서 사용되는 디자인 패턴을 복습하는 것입니다.

## 제어의 역전(IoC)과 의존성 주입(DI)

**IoC(Inversion of Control, 제어의 역전)** 는 Spring에서 매우 매우 중요한 개념으로, 어떤 기술이 아니라 결합도를 낮추는 설계 사상입니다. IoC의 주된 목적은 "제3자"(Spring의 IoC 컨테이너)를 통해 의존 관계가 있는 객체들 사이의 결합을 해소하는 것(IoC 컨테이너가 객체를 관리하고, 개발자는 사용하기만 하면 됨)이며, 이를 통해 코드 간의 결합도를 낮춥니다.

**IoC는 원칙이지 패턴이 아닙니다. 다음 패턴들(이에 국한되지 않음)이 IoC 원칙을 구현합니다.**

![ioc-patterns](https://oss.javaguide.cn/github/javaguide/ioc-patterns.png)

**Spring IoC 컨테이너는 공장과 같아서, 객체를 만들어야 할 때 설정 파일/어노테이션만 잘 설정하면 되고 객체가 어떻게 만들어지는지는 전혀 고려할 필요가 없습니다.** IoC 컨테이너는 객체를 생성하고, 객체들을 서로 연결하고, 이 객체들을 설정하며, 생성부터 완전히 소멸될 때까지의 전체 생명 주기를 관리합니다.

실제 프로젝트에서 어떤 Service 클래스가 수백, 심지어 수천 개의 클래스를 하위 의존 대상으로 가진다면, 이 Service를 인스턴스화할 때마다 하위 클래스들의 생성자를 모두 파악해야 하므로 정말 미칠 노릇일 것입니다. IoC를 활용하면 설정만 해 두고 필요한 곳에서 참조하기만 하면 되므로, 프로젝트의 유지보수성이 크게 높아지고 개발 난이도도 낮아집니다.

> Spring IoC에 대한 이해는 즈후의 이 답변을 읽어 보시길 추천합니다: <https://www.zhihu.com/question/23277575/answer/169698662> , 아주 좋습니다.

**제어의 역전은 어떻게 이해해야 할까요?** 예를 들어 보겠습니다. "객체 a가 객체 b에 의존하고 있을 때, 객체 a가 객체 b를 사용하려면 직접 생성해야 합니다. 하지만 시스템에 IoC 컨테이너를 도입하면 객체 a와 객체 b 사이의 직접적인 연결이 사라집니다. 이때 객체 a가 객체 b를 사용해야 하면 IoC 컨테이너에게 객체 b를 생성해 객체 a에 주입하도록 지정할 수 있습니다." 객체 a가 의존 객체 b를 얻는 과정이 능동적인 행위에서 수동적인 행위로 바뀌고, 제어권이 뒤집힌 것이 바로 제어의 역전이라는 이름의 유래입니다.

**DI(Dependency Injection, 의존성 주입)는 제어의 역전을 구현하는 하나의 디자인 패턴이며, 의존성 주입이란 인스턴스 변수를 객체 안으로 전달해 넣는 것입니다.**

## 팩토리 디자인 패턴

Spring은 팩토리 패턴을 사용해 `BeanFactory` 또는 `ApplicationContext`로 bean 객체를 생성할 수 있습니다.

**둘의 비교:**

- `BeanFactory`: Spring IoC 컨테이너의 기본 기능을 제공합니다. 기본 `BeanFactory`를 직접 사용하면 컨테이너는 보통 모든 싱글톤 Bean을 미리 인스턴스화하지 않고, Bean을 처음 요청할 때 생성합니다.
- `ApplicationContext`: `BeanFactory`를 확장해 이벤트 발행, 국제화, 리소스 로딩 등의 기능을 추가했으며, 컨테이너 시작 단계에서 지연 로딩이 아닌 싱글톤 Bean을 기본적으로 미리 인스턴스화합니다. `prototype` Bean과 lazy로 표시된 Bean은 이 때문에 한꺼번에 모두 생성되지는 않습니다.

`ApplicationContext`의 대표적인 구현 클래스 세 가지:

1. `ClassPathXmlApplicationContext`: 컨텍스트 파일을 클래스패스 리소스로 취급합니다.
2. `FileSystemXmlApplicationContext`: 파일 시스템에 있는 XML 파일에서 컨텍스트 정의 정보를 로드합니다.
3. `XmlWebApplicationContext`: Web 시스템에 있는 XML 파일에서 컨텍스트 정의 정보를 로드합니다.

Example:

```java
import org.springframework.context.ApplicationContext;
import org.springframework.context.support.FileSystemXmlApplicationContext;

public class App {
  public static void main(String[] args) {
    ApplicationContext context = new FileSystemXmlApplicationContext(
        "C:/work/IOC Containers/springframework.applicationcontext/src/main/resources/bean-factory-config.xml");

    HelloApplicationContext obj = (HelloApplicationContext) context.getBean("helloApplicationContext");
    obj.getMsg();
  }
}
```

## 싱글톤 디자인 패턴

시스템에는 하나만 있으면 되는 객체가 있습니다. 예를 들어 스레드 풀, 캐시, 대화 상자, 레지스트리, 로그 객체, 프린터나 그래픽 카드 같은 장치의 드라이버 역할을 하는 객체 등이 있습니다. 사실 이런 종류의 객체는 인스턴스가 하나만 존재해야 하며, 여러 인스턴스가 만들어지면 프로그램의 비정상 동작, 과도한 리소스 사용, 일관성 없는 결과 같은 문제가 생길 수 있습니다.

**싱글톤 패턴을 사용할 때의 장점** :

- 자주 사용하는 객체는 생성에 드는 시간을 생략할 수 있으며, 무거운 객체의 경우 이는 상당한 시스템 비용 절감입니다.
- new 연산의 횟수가 줄어들기 때문에 시스템의 메모리 사용 빈도도 낮아지며, 이는 GC 부담을 덜어 주고 GC 정지 시간을 단축합니다.

**Spring에서 bean의 기본 스코프는 singleton(싱글톤)입니다.** singleton 스코프 외에도 Spring의 bean에는 다음과 같은 스코프가 있습니다.

- **prototype** : 가져올 때마다 새로운 bean 인스턴스를 생성합니다. 즉, `getBean()`을 연속으로 두 번 호출하면 서로 다른 Bean 인스턴스를 얻습니다.
- **request** (Web 애플리케이션에서만 사용 가능): HTTP 요청이 올 때마다 새로운 bean(요청 bean)을 생성하며, 이 bean은 현재 HTTP request 안에서만 유효합니다.
- **session** (Web 애플리케이션에서만 사용 가능): 새로운 session에서 오는 HTTP 요청마다 새로운 bean(세션 bean)을 생성하며, 이 bean은 현재 HTTP session 안에서만 유효합니다.
- **application** (Web 애플리케이션에서만 사용 가능): `ServletContext`마다 Bean 인스턴스가 하나씩 대응하며, 이 bean은 현재 Web 애플리케이션의 생명 주기 안에서만 유효합니다. 구버전 Spring은 Portlet 애플리케이션을 위한 별도의 `globalSession` 스코프도 제공했지만, 이는 현재 표준 스코프 목록에 속하지 않습니다.
- **websocket** (Web 애플리케이션에서만 사용 가능): WebSocket 세션마다 새로운 bean을 생성합니다.

Spring은 `ConcurrentHashMap`으로 싱글톤 레지스트리를 구현하는 특별한 방식으로 싱글톤 패턴을 구현합니다.

Spring이 싱글톤을 구현하는 핵심 코드는 다음과 같습니다.

```java
// ConcurrentHashMap(스레드 안전)으로 싱글톤 레지스트리 구현
private final Map<String, Object> singletonObjects = new ConcurrentHashMap<String, Object>(64);

public Object getSingleton(String beanName, ObjectFactory<?> singletonFactory) {
        Assert.notNull(beanName, "'beanName' must not be null");
        synchronized (this.singletonObjects) {
            // 캐시에 인스턴스가 존재하는지 확인
            Object singletonObject = this.singletonObjects.get(beanName);
            if (singletonObject == null) {
                //...많은 코드를 생략함
                try {
                    singletonObject = singletonFactory.getObject();
                }
                //...많은 코드를 생략함
                // 인스턴스 객체가 존재하지 않으면 싱글톤 레지스트리에 등록한다.
                addSingleton(beanName, singletonObject);
            }
            return (singletonObject != NULL_OBJECT ? singletonObject : null);
        }
    }
    // 객체를 싱글톤 레지스트리에 추가
    protected void addSingleton(String beanName, Object singletonObject) {
            synchronized (this.singletonObjects) {
                this.singletonObjects.put(beanName, (singletonObject != null ? singletonObject : NULL_OBJECT));

            }
        }
}
```

**싱글톤 Bean에 스레드 안전성 문제가 있을까요?**

대부분의 경우 프로젝트에서 멀티스레드를 직접 사용하지 않기 때문에 이 문제에 신경 쓰는 사람은 많지 않습니다. 싱글톤 Bean에 스레드 문제가 생기는 것은 여러 스레드가 같은 객체를 조작할 때 자원 경쟁이 발생하기 때문입니다.

흔한 해결 방법은 두 가지입니다.

1. Bean 안에 변경 가능한 멤버 변수를 정의하는 것을 최대한 피합니다.
2. 클래스 안에 `ThreadLocal` 멤버 변수를 정의하고, 필요한 변경 가능한 멤버 변수를 `ThreadLocal`에 저장합니다(권장하는 방식).

다만 대부분의 Bean은 실제로 상태가 없는(인스턴스 변수가 없는) 객체(예: Dao, Service)이며, 이 경우 Bean은 스레드 안전합니다.

## 프록시 디자인 패턴

### AOP에서의 프록시 패턴 활용

**AOP(Aspect-Oriented Programming, 관점 지향 프로그래밍)** 는 비즈니스와 무관하지만 여러 비즈니스 모듈이 공통으로 호출하는 로직이나 책임(예: 트랜잭션 처리, 로그 관리, 권한 제어 등)을 캡슐화해 시스템의 중복 코드를 줄이고 모듈 간의 결합도를 낮추며, 앞으로의 확장성과 유지보수성에도 도움이 됩니다.

Spring AOP는 동적 프록시를 기반으로 합니다. 프록시 대상 객체가 어떤 인터페이스를 구현하고 있다면 Spring AOP는 **JDK Proxy**로 프록시 객체를 생성하고, 인터페이스를 구현하지 않은 객체는 JDK Proxy로 프록시할 수 없으므로 이때 Spring AOP는 **Cglib**로 프록시 대상 객체의 하위 클래스를 생성해 프록시로 사용합니다. 아래 그림과 같습니다.

![SpringAOPProcess](https://oss.javaguide.cn/github/javaguide/SpringAOPProcess.jpg)

물론 AspectJ를 사용할 수도 있습니다. Spring AOP는 이미 AspectJ를 통합했으며, AspectJ는 Java 생태계에서 가장 완성도 높은 AOP 프레임워크라고 할 수 있습니다.

AOP를 사용하면 공통 기능을 추상화해 두고 필요한 곳에서 바로 사용할 수 있어 코드량이 크게 줄어듭니다. 새로운 기능을 추가할 때도 편리해서 시스템의 확장성이 높아집니다. 로그 기능, 트랜잭션 관리 등의 상황에서 모두 AOP가 사용됩니다.

### Spring AOP와 AspectJ AOP의 차이는 무엇인가요?

**Spring AOP는 런타임 위빙이고 AspectJ는 컴파일 타임 위빙입니다.** Spring AOP는 프록시(Proxying)를 기반으로 하고, AspectJ는 바이트코드 조작(Bytecode Manipulation)을 기반으로 합니다.

Spring AOP는 이미 AspectJ를 통합했으며, AspectJ는 Java 생태계에서 가장 완성도 높은 AOP 프레임워크라고 할 수 있습니다. AspectJ는 Spring AOP보다 기능이 더 강력하지만 Spring AOP는 상대적으로 더 단순합니다.

Aspect가 많지 않다면 둘의 성능 차이는 크지 않습니다. 하지만 Aspect가 너무 많다면 AspectJ를 선택하는 것이 좋으며, Spring AOP보다 훨씬 빠릅니다.

## 템플릿 메서드

템플릿 메서드 패턴은 행위 디자인 패턴의 하나로, 연산에서 알고리즘의 골격을 정의하고 일부 단계를 하위 클래스로 미룹니다. 템플릿 메서드를 사용하면 하위 클래스가 알고리즘의 구조를 바꾸지 않고도 알고리즘의 특정 단계 구현 방식을 재정의할 수 있습니다.

```java
public abstract class Template {
    // 이것이 우리의 템플릿 메서드이다
    public final void TemplateMethod(){
        PrimitiveOperation1();
        PrimitiveOperation2();
        PrimitiveOperation3();
    }

    protected void  PrimitiveOperation1(){
        // 현재 클래스에서 구현
    }

    // 하위 클래스에서 구현할 메서드
    protected abstract void PrimitiveOperation2();
    protected abstract void PrimitiveOperation3();

}
public class TemplateImpl extends Template {

    @Override
    public void PrimitiveOperation2() {
        // 현재 클래스에서 구현
    }

    @Override
    public void PrimitiveOperation3() {
        // 현재 클래스에서 구현
    }
}

```

Spring에서 `JdbcTemplate`, `HibernateTemplate`처럼 Template으로 끝나는 데이터베이스 조작 클래스들이 템플릿 패턴을 사용합니다. 일반적으로 템플릿 패턴은 상속 방식으로 구현하지만 Spring은 이 방식을 사용하지 않고, Callback 패턴과 템플릿 메서드 패턴을 함께 사용해 코드 재사용 효과를 얻으면서 유연성도 높였습니다.

## 옵저버 패턴

옵저버 패턴은 객체 행위 패턴의 하나입니다. 객체와 객체 사이에 의존 관계가 있어서, 한 객체가 변경되면 그 객체에 의존하는 모든 객체도 반응하는 관계를 나타냅니다. Spring 이벤트 기반 모델은 옵저버 패턴의 아주 전형적인 활용 사례입니다. Spring 이벤트 기반 모델은 매우 유용해서 많은 상황에서 코드의 결합을 풀어 줄 수 있습니다. 예를 들어 상품을 추가할 때마다 상품 인덱스를 다시 갱신해야 하는데, 이 문제를 옵저버 패턴으로 해결할 수 있습니다.

### Spring 이벤트 기반 모델의 세 가지 역할

#### 이벤트 역할

`ApplicationEvent`(`org.springframework.context` 패키지 아래)가 이벤트 역할을 합니다. 이는 추상 클래스이며, `java.util.EventObject`를 상속하고 `java.io.Serializable` 인터페이스를 구현합니다.

Spring에는 기본적으로 다음 이벤트들이 존재하며, 모두 `ApplicationContextEvent`의 구현(`ApplicationContextEvent`를 상속)입니다.

- `ContextStartedEvent`: `ApplicationContext`가 시작된 후 발생하는 이벤트
- `ContextStoppedEvent`: `ApplicationContext`가 중지된 후 발생하는 이벤트
- `ContextRefreshedEvent`: `ApplicationContext`가 초기화되거나 새로 고침(refresh)이 완료된 후 발생하는 이벤트
- `ContextClosedEvent`: `ApplicationContext`가 종료된 후 발생하는 이벤트

![ApplicationEvent-Subclass](https://oss.javaguide.cn/github/javaguide/ApplicationEvent-Subclass.png)

#### 이벤트 리스너 역할

`ApplicationListener`가 이벤트 리스너 역할을 하며, `ApplicationEvent`를 처리하는 `onApplicationEvent()` 메서드 하나만 정의된 인터페이스입니다. `ApplicationListener` 인터페이스의 소스 코드는 다음과 같으며, 인터페이스 정의를 보면 이벤트가 `ApplicationEvent`를 구현하기만 하면 된다는 것을 알 수 있습니다. 따라서 Spring에서는 `ApplicationListener` 인터페이스의 `onApplicationEvent()` 메서드만 구현하면 이벤트 리스닝을 완성할 수 있습니다.

```java
package org.springframework.context;
import java.util.EventListener;
@FunctionalInterface
public interface ApplicationListener<E extends ApplicationEvent> extends EventListener {
    void onApplicationEvent(E var1);
}
```

#### 이벤트 발행자 역할

`ApplicationEventPublisher`가 이벤트의 발행자 역할을 하며, 이것도 인터페이스입니다.

```java
@FunctionalInterface
public interface ApplicationEventPublisher {
    default void publishEvent(ApplicationEvent event) {
        this.publishEvent((Object)event);
    }

    void publishEvent(Object var1);
}

```

`ApplicationEventPublisher` 인터페이스의 `publishEvent()` 메서드는 `AbstractApplicationContext` 클래스에서 구현되어 있습니다. 이 메서드의 구현을 읽어 보면 실제로 이벤트는 `ApplicationEventMulticaster`를 통해 브로드캐스트된다는 것을 알 수 있습니다. 내용이 너무 많아 여기서는 분석하지 않으며, 나중에 별도의 글에서 다룰 수도 있습니다.

### Spring 이벤트 흐름 정리

1. 이벤트 정의: `ApplicationEvent`를 상속하는 클래스를 구현하고 해당 생성자를 작성합니다.
2. 이벤트 리스너 정의: `ApplicationListener` 인터페이스를 구현하고 `onApplicationEvent()` 메서드를 재정의합니다.
3. 이벤트 발행자로 메시지 발행: `ApplicationEventPublisher`의 `publishEvent()` 메서드로 메시지를 발행할 수 있습니다.

Example:

```java
// 이벤트를 정의한다. ApplicationEvent를 상속하고 해당 생성자를 작성한다.
public class DemoEvent extends ApplicationEvent{
    private static final long serialVersionUID = 1L;

    private String message;

    public DemoEvent(Object source,String message){
        super(source);
        this.message = message;
    }

    public String getMessage() {
         return message;
          }


// 이벤트 리스너를 정의한다. ApplicationListener 인터페이스를 구현하고 onApplicationEvent() 메서드를 재정의한다.
@Component
public class DemoListener implements ApplicationListener<DemoEvent>{

    // onApplicationEvent로 메시지를 수신
    @Override
    public void onApplicationEvent(DemoEvent event) {
        String msg = event.getMessage();
        System.out.println("수신한 메시지: "+msg);
    }

}
// 이벤트를 발행한다. ApplicationEventPublisher의 publishEvent() 메서드로 메시지를 발행할 수 있다.
@Component
public class DemoPublisher {

    @Autowired
    ApplicationContext applicationContext;

    public void publish(String message){
        // 이벤트 발행
        applicationContext.publishEvent(new DemoEvent(this, message));
    }
}

```

`DemoPublisher`의 `publish()` 메서드를 호출하면, 예를 들어 `demoPublisher.publish("안녕하세요")`를 호출하면 콘솔에 `수신한 메시지: 안녕하세요`가 출력됩니다.

## 어댑터 패턴

어댑터 패턴(Adapter Pattern)은 하나의 인터페이스를 클라이언트가 원하는 다른 인터페이스로 변환하며, 인터페이스가 호환되지 않아 함께 동작할 수 없던 클래스들이 함께 동작할 수 있게 해 줍니다.

### Spring AOP의 어댑터 패턴

Spring AOP의 구현은 프록시 패턴을 기반으로 하지만, Spring AOP의 어드바이스(Advice, 부가 기능)에는 어댑터 패턴이 사용됩니다. 관련된 인터페이스는 `AdvisorAdapter`입니다.

Advice의 대표적인 유형으로는 `BeforeAdvice`(대상 메서드 호출 전, 전처리 Advice), `AfterAdvice`(대상 메서드 호출 후, 후처리 Advice), `AfterReturningAdvice`(대상 메서드 실행이 끝난 후, return 전) 등이 있습니다. 각 유형의 Advice에는 대응하는 인터셉터가 있습니다: `MethodBeforeAdviceInterceptor`, `AfterReturningAdviceInterceptor`, `ThrowsAdviceInterceptor` 등입니다.

Spring이 미리 정의한 Advice는 대응하는 어댑터를 거쳐 `MethodInterceptor` 인터페이스(메서드 인터셉터) 타입의 객체로 변환되어야 합니다(예: `MethodBeforeAdviceAdapter`는 `getInterceptor` 메서드를 호출해 `MethodBeforeAdvice`를 `MethodBeforeAdviceInterceptor`로 변환).

### Spring MVC의 어댑터 패턴

Spring MVC에서 `DispatcherServlet`은 요청 정보에 따라 `HandlerMapping`을 호출해 요청에 대응하는 `Handler`를 찾아냅니다. 대응하는 `Handler`(우리가 흔히 말하는 `Controller` 컨트롤러)를 찾으면 `HandlerAdapter` 어댑터가 처리를 시작합니다. `HandlerAdapter`는 기대하는 인터페이스이고, 구체적인 어댑터 구현 클래스가 대상 클래스를 변환하며, `Controller`는 변환이 필요한 클래스입니다.

**Spring MVC에서 왜 어댑터 패턴을 사용할까요?**

Spring MVC의 `Controller`는 종류가 매우 많고, 유형마다 서로 다른 메서드로 요청을 처리합니다. 어댑터 패턴을 사용하지 않는다면 `DispatcherServlet`이 해당 유형의 `Controller`를 직접 가져와 유형을 스스로 판단해야 하며, 아래 코드와 같은 모습이 됩니다.

```java
if(mappedHandler.getHandler() instanceof MultiActionController){
   ((MultiActionController)mappedHandler.getHandler()).xxx
}else if(mappedHandler.getHandler() instanceof XXX){
    ...
}else if(...){
   ...
}
```

만약 `Controller` 유형을 하나 더 추가하면 위 코드에 판단문을 한 줄 더 넣어야 합니다. 이런 형태는 프로그램을 유지보수하기 어렵게 만들고, 디자인 패턴의 개방-폐쇄 원칙(확장에는 열려 있고 수정에는 닫혀 있어야 한다)에도 어긋납니다.

## 데코레이터 패턴

데코레이터 패턴은 객체에 추가적인 속성이나 행위를 동적으로 부여할 수 있습니다. 상속을 사용하는 것보다 데코레이터 패턴이 더 유연합니다. 간단히 말해, 기존 기능을 수정해야 하지만 기존 코드를 직접 수정하고 싶지는 않을 때, 기존 코드를 감싸는 Decorator를 설계하는 것입니다. 사실 JDK에는 데코레이터 패턴이 사용된 곳이 아주 많습니다. 예를 들어 `InputStream` 계열에서 `InputStream` 클래스 아래의 `FileInputStream`(파일 읽기), `BufferedInputStream`(버퍼를 추가해 파일 읽기 속도를 크게 향상) 등의 하위 클래스는 모두 `InputStream`의 코드를 수정하지 않은 채 기능을 확장했습니다.

![데코레이터 패턴 도식](https://oss.javaguide.cn/github/javaguide/Decorator.jpg)

## 정리

Spring 프레임워크에서는 어떤 디자인 패턴이 사용될까요?

- **팩토리 디자인 패턴** : Spring은 팩토리 패턴을 사용해 `BeanFactory`, `ApplicationContext`로 bean 객체를 생성합니다.
- **프록시 디자인 패턴** : Spring AOP 기능의 구현에 사용됩니다.
- **싱글톤 디자인 패턴** : Spring의 Bean은 기본적으로 모두 싱글톤입니다.
- **템플릿 메서드 패턴** : Spring에서 `jdbcTemplate`, `hibernateTemplate`처럼 Template으로 끝나는 데이터베이스 조작 클래스들이 템플릿 패턴을 사용합니다.
- **옵저버 패턴:** Spring 이벤트 기반 모델은 옵저버 패턴의 아주 전형적인 활용 사례입니다.
- **어댑터 패턴** : Spring AOP의 어드바이스(Advice)에 어댑터 패턴이 사용되며, spring MVC에서도 어댑터 패턴을 사용해 `Controller`를 변환합니다.
- ……

## 참고 자료

- 《Spring 기술 내막》 (중국어 도서)
- <https://blog.eduonix.com/java-programming-2/learn-design-patterns-used-spring-framework/>
- <https://www.tutorialsteacher.com/ioc/inversion-of-control>
- <https://design-patterns.readthedocs.io/zh_CN/latest/behavioral_patterns/observer.html>
- <https://juejin.im/post/5a8eb261f265da4e9e307230>
- <https://juejin.im/post/5ba28986f265da0abc2b6084>
