---
title: Java 프록시 패턴 상세 설명
description: Java 프록시 패턴의 원리와 구현을 상세히 설명합니다. 정적 프록시와 동적 프록시의 차이를 비교하고, JDK 동적 프록시와 CGLIB 프록시 메커니즘을 깊이 있게 분석하여 AOP 횡단 관심사 구현을 이해합니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 프록시 패턴,정적 프록시,동적 프록시,JDK 동적 프록시,CGLIB 프록시,AOP,디자인 패턴,프록시 구현
---

## 1. 프록시 패턴

프록시 패턴은 비교적 이해하기 쉬운 디자인 패턴입니다. 간단히 말해 **프록시 객체를 사용해 실제 객체(real object)에 대한 접근을 대신하는 것입니다. 이렇게 하면 원래의 대상 객체를 수정하지 않고도 추가 기능을 제공하여 대상 객체의 기능을 확장할 수 있습니다.**

**프록시 패턴의 주된 역할은 대상 객체의 기능을 확장하는 것입니다. 예를 들어 대상 객체의 어떤 메서드가 실행되기 전후에 사용자 정의 동작을 추가할 수 있습니다.**

예를 들어 보겠습니다. 신부가 자신의 이모를 불러 신랑의 질문에 대신 대응하게 합니다. 신부에게 전달되는 질문은 모두 이모가 처리하고 걸러낸 뒤의 것들입니다. 여기서 이모는 신부를 대리하는 프록시 객체로 볼 수 있고, 프록시의 행위(메서드)는 신랑의 질문을 받고 답하는 것입니다.

![Understanding the Proxy Design Pattern | by Mithun Sasidharan | Medium](https://oss.javaguide.cn/2020-8/1*DjWCgTFm-xqbhbNQVsaWQw.png)

<p style="text-align:right;font-size:13px;color:gray">https://medium.com/@mithunsasidharan/understanding-the-proxy-design-pattern-5e63fe38052a</p>

프록시 패턴에는 정적 프록시와 동적 프록시 두 가지 구현 방식이 있습니다. 먼저 정적 프록시 패턴의 구현을 살펴보겠습니다.

## 2. 정적 프록시

정적 프록시에서는 대상 객체의 각 메서드에 대한 기능 강화를 모두 직접 수작업으로 합니다(뒤에서 구체적인 코드를 보여 드립니다). 매우 유연하지 않고(예를 들어 인터페이스에 메서드가 하나 추가되면 대상 객체와 프록시 객체를 모두 수정해야 합니다) 번거롭습니다(대상 클래스마다 별도의 프록시 클래스를 작성해야 합니다). 실제로 사용되는 경우가 매우 드물어서, 일상적인 개발에서 정적 프록시를 쓰는 장면은 거의 볼 수 없습니다.

위에서는 구현과 활용 관점에서 정적 프록시를 설명했습니다. JVM 관점에서 보면 **정적 프록시는 컴파일 시점에 인터페이스, 구현 클래스, 프록시 클래스가 모두 각각 실제 class 파일로 만들어집니다.**

정적 프록시 구현 단계:

1. 인터페이스와 그 구현 클래스를 정의합니다.
2. 같은 인터페이스를 구현하는 프록시 클래스를 만듭니다.
3. 대상 객체를 프록시 클래스에 주입하고, 프록시 클래스의 해당 메서드에서 대상 클래스의 대응하는 메서드를 호출합니다. 이렇게 하면 프록시 클래스를 통해 대상 객체에 대한 접근을 감출 수 있고, 대상 메서드가 실행되기 전후에 원하는 작업을 할 수 있습니다.

아래에서 코드로 살펴보겠습니다!

**1. 문자 메시지를 보내는 인터페이스 정의**

```java
public interface SmsService {
    String send(String message);
}
```

**2. 문자 메시지를 보내는 인터페이스 구현**

```java
public class SmsServiceImpl implements SmsService {
    public String send(String message) {
        System.out.println("send message:" + message);
        return message;
    }
}
```

**3. 프록시 클래스를 만들고 마찬가지로 문자 메시지 전송 인터페이스를 구현**

```java
public class SmsProxy implements SmsService {

    private final SmsService smsService;

    public SmsProxy(SmsService smsService) {
        this.smsService = smsService;
    }

    @Override
    public String send(String message) {
        //메서드를 호출하기 전에 원하는 동작을 추가할 수 있습니다
        System.out.println("before method send()");
        smsService.send(message);
        //메서드를 호출한 후에도 마찬가지로 원하는 동작을 추가할 수 있습니다
        System.out.println("after method send()");
        return null;
    }
}
```

**4. 실제 사용**

```java
public class Main {
    public static void main(String[] args) {
        SmsService smsService = new SmsServiceImpl();
        SmsProxy smsProxy = new SmsProxy(smsService);
        smsProxy.send("java");
    }
}
```

위 코드를 실행하면 콘솔에 다음과 같이 출력됩니다.

```bash
before method send()
send message:java
after method send()
```

출력 결과를 보면 `SmsServiceImpl`의 `send()` 메서드가 강화된 것을 알 수 있습니다.

## 3. 동적 프록시

정적 프록시와 비교하면 동적 프록시가 훨씬 유연합니다. 대상 클래스마다 별도의 프록시 클래스를 만들 필요가 없고, 반드시 인터페이스를 구현해야 하는 것도 아닙니다. 구현 클래스를 직접 프록시할 수도 있습니다(CGLIB 동적 프록시 메커니즘).

**JVM 관점에서 동적 프록시는 런타임에 클래스 바이트코드를 동적으로 생성하여 JVM에 로드하는 방식입니다.**

동적 프록시를 이야기할 때 Spring AOP와 RPC 프레임워크는 빼놓을 수 없는 두 가지입니다. 둘 다 구현이 동적 프록시에 의존합니다.

**동적 프록시는 일상적인 개발에서는 비교적 적게 쓰이지만, 프레임워크에서는 거의 반드시 사용되는 기술입니다. 동적 프록시를 익히면 여러 프레임워크의 원리를 이해하고 학습하는 데에도 큰 도움이 됩니다.**

Java에서 동적 프록시를 구현하는 방식은 **JDK 동적 프록시**, **CGLIB 동적 프록시** 등 여러 가지가 있습니다.

[guide-rpc-framework](https://github.com/Snailclimb/guide-rpc-framework)는 JDK 동적 프록시를 사용합니다. 먼저 JDK 동적 프록시의 사용법을 살펴보겠습니다.

또한 [guide-rpc-framework](https://github.com/Snailclimb/guide-rpc-framework)는 **CGLIB 동적 프록시**를 사용하지 않지만, 여기서도 CGLIB의 사용법과 **JDK 동적 프록시**와의 비교를 간단히 소개하겠습니다.

### 3.1. JDK 동적 프록시 메커니즘

#### 3.1.1. 소개

**Java 동적 프록시 메커니즘에서는 `InvocationHandler` 인터페이스와 `Proxy` 클래스가 핵심입니다.**

`Proxy` 클래스에서 가장 자주 사용되는 메서드는 `newProxyInstance()`이며, 이 메서드는 주로 프록시 객체를 생성하는 데 쓰입니다.

```java
    public static Object newProxyInstance(ClassLoader loader,
                                          Class<?>[] interfaces,
                                          InvocationHandler h)
        throws IllegalArgumentException
    {
        ......
    }
```

이 메서드에는 총 3개의 매개변수가 있습니다.

1. **loader** : 클래스 로더로, 프록시 객체를 로드하는 데 사용됩니다.
2. **interfaces** : 프록시 대상 클래스가 구현한 인터페이스들입니다.
3. **h** : `InvocationHandler` 인터페이스를 구현한 객체입니다.

동적 프록시를 구현하려면 반드시 `InvocationHandler`를 구현하여 처리 로직을 직접 정의해야 합니다. 동적 프록시 객체가 메서드를 호출하면 그 호출은 `InvocationHandler` 인터페이스를 구현한 클래스의 `invoke` 메서드로 전달되어 실행됩니다.

```java
public interface InvocationHandler {

    /**
     * 프록시 객체로 메서드를 호출하면 실제로는 이 메서드가 호출됩니다
     */
    public Object invoke(Object proxy, Method method, Object[] args)
        throws Throwable;
}
```

`invoke()` 메서드에는 다음 세 가지 매개변수가 있습니다.

1. **proxy** : 동적으로 생성된 프록시 클래스
2. **method** : 프록시 클래스 객체가 호출한 메서드에 대응하는 메서드
3. **args** : 현재 method 메서드의 매개변수

즉, **`Proxy` 클래스의 `newProxyInstance()`로 만든 프록시 객체가 메서드를 호출하면, 실제로는 `InvocationHandler` 인터페이스를 구현한 클래스의 `invoke()` 메서드가 호출됩니다.** `invoke()` 메서드 안에서 메서드 실행 전후에 무엇을 할지 등 처리 로직을 자유롭게 정의할 수 있습니다.

#### 3.1.2. JDK 동적 프록시 클래스 사용 단계

1. 인터페이스와 그 구현 클래스를 정의합니다.
2. `InvocationHandler`를 직접 정의하고 `invoke` 메서드를 재정의합니다. `invoke` 메서드에서는 원래의 메서드(프록시 대상 클래스의 메서드)를 호출하면서 처리 로직을 추가로 정의합니다.
3. `Proxy.newProxyInstance(ClassLoader loader,Class<?>[] interfaces,InvocationHandler h)` 메서드로 프록시 객체를 생성합니다.

#### 3.1.3. 코드 예시

이렇게만 말하면 다소 추상적이고 이해하기 어려울 수 있으니, 예제를 하나 들어 느껴 보시기 바랍니다!

**1. 문자 메시지를 보내는 인터페이스 정의**

```java
public interface SmsService {
    String send(String message);
}
```

**2. 문자 메시지를 보내는 인터페이스 구현**

```java
public class SmsServiceImpl implements SmsService {
    public String send(String message) {
        System.out.println("send message:" + message);
        return message;
    }
}
```

**3. JDK 동적 프록시 클래스 정의**

```java
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

/**
 * @author shuang.kou
 * @createTime 2020년 05월 11일 11:23:00
 */
public class DebugInvocationHandler implements InvocationHandler {
    /**
     * 프록시 클래스 안의 실제 객체
     */
    private final Object target;

    public DebugInvocationHandler(Object target) {
        this.target = target;
    }

    @Override
    public Object invoke(Object proxy, Method method, Object[] args) throws InvocationTargetException, IllegalAccessException {
        //메서드를 호출하기 전에 원하는 동작을 추가할 수 있습니다
        System.out.println("before method " + method.getName());
        Object result = method.invoke(target, args);
        //메서드를 호출한 후에도 마찬가지로 원하는 동작을 추가할 수 있습니다
        System.out.println("after method " + method.getName());
        return result;
    }
}

```

`invoke()` 메서드: 동적 프록시 객체가 원래의 메서드를 호출하면 최종적으로 실제로 호출되는 것은 `invoke()` 메서드이고, `invoke()` 메서드가 우리를 대신해 프록시 대상 객체의 원래 메서드를 호출합니다.

**4. 프록시 객체를 얻는 팩토리 클래스**

```java
public class JdkProxyFactory {
    public static Object getProxy(Object target) {
        return Proxy.newProxyInstance(
                target.getClass().getClassLoader(), // 대상 클래스의 클래스 로더
                target.getClass().getInterfaces(),  // 프록시가 구현해야 할 인터페이스로, 여러 개 지정 가능
                new DebugInvocationHandler(target)   // 프록시 객체에 대응하는 사용자 정의 InvocationHandler
        );
    }
}
```

`getProxy()`: 주로 `Proxy.newProxyInstance（）` 메서드를 통해 어떤 클래스의 프록시 객체를 얻습니다.

**5. 실제 사용**

```java
SmsService smsService = (SmsService) JdkProxyFactory.getProxy(new SmsServiceImpl());
smsService.send("java");
```

위 코드를 실행하면 콘솔에 다음과 같이 출력됩니다.

```plain
before method send
send message:java
after method send
```

### 3.2. CGLIB 동적 프록시 메커니즘

#### 3.2.1. 소개

**JDK 동적 프록시의 가장 치명적인 문제는 인터페이스를 구현한 클래스만 프록시할 수 있다는 점입니다.**

**이 문제를 해결하기 위해 CGLIB 동적 프록시 메커니즘을 사용할 수 있습니다.**

[CGLIB](https://github.com/cglib/cglib)(_Code Generation Library_)는 [ASM](http://www.baeldung.com/java-asm) 기반의 바이트코드 생성 라이브러리로, 런타임에 바이트코드를 수정하고 동적으로 생성할 수 있게 해 줍니다. CGLIB는 상속 방식으로 프록시를 구현합니다. 많은 유명 오픈 소스 프레임워크가 [CGLIB](https://github.com/cglib/cglib)를 사용합니다. 예를 들어 Spring의 AOP 모듈에서는 대상 객체가 인터페이스를 구현했다면 기본적으로 JDK 동적 프록시를 사용하고, 그렇지 않으면 CGLIB 동적 프록시를 사용합니다.

**CGLIB 동적 프록시 메커니즘에서는 `MethodInterceptor` 인터페이스와 `Enhancer` 클래스가 핵심입니다.**

`MethodInterceptor`를 직접 정의하고 `intercept` 메서드를 재정의해야 합니다. `intercept`는 프록시 대상 클래스의 메서드를 가로채 기능을 강화하는 데 사용됩니다.

```java
public interface MethodInterceptor
extends Callback{
    // 프록시 대상 클래스의 메서드를 가로챕니다
    public Object intercept(Object obj, java.lang.reflect.Method method, Object[] args, MethodProxy proxy) throws Throwable;
}

```

1. **obj** : 프록시 대상 객체(기능을 강화할 객체)
2. **method** : 가로챈 메서드(기능을 강화할 메서드)
3. **args** : 메서드 입력 매개변수
4. **proxy** : 원래 메서드를 호출하는 데 사용

`Enhancer` 클래스를 통해 프록시 대상 클래스를 동적으로 얻을 수 있으며, 프록시 클래스가 메서드를 호출하면 실제로는 `MethodInterceptor`의 `intercept` 메서드가 호출됩니다.

#### 3.2.2. CGLIB 동적 프록시 클래스 사용 단계

1. 클래스를 정의합니다.
2. `MethodInterceptor`를 직접 정의하고 `intercept` 메서드를 재정의합니다. `intercept`는 프록시 대상 클래스의 메서드를 가로채 강화하는 데 사용되며, JDK 동적 프록시의 `invoke` 메서드와 비슷합니다.
3. `Enhancer` 클래스의 `create()`로 프록시 클래스를 생성합니다.

#### 3.2.3. 코드 예시

추가 의존성이 필요 없는 JDK 동적 프록시와 달리, [CGLIB](https://github.com/cglib/cglib)(_Code Generation Library_)는 실제로 별도의 오픈 소스 프로젝트이므로 사용하려면 관련 의존성을 직접 추가해야 합니다.

```xml
<dependency>
  <groupId>cglib</groupId>
  <artifactId>cglib</artifactId>
  <version>3.3.0</version>
</dependency>
```

**1. 알리바바 클라우드로 문자 메시지를 보내는 클래스 구현**

```java
package github.javaguide.dynamicProxy.cglibDynamicProxy;

public class AliSmsService {
    public String send(String message) {
        System.out.println("send message:" + message);
        return message;
    }
}
```

**2. `MethodInterceptor`(메서드 인터셉터) 직접 정의**

```java
import net.sf.cglib.proxy.MethodInterceptor;
import net.sf.cglib.proxy.MethodProxy;

import java.lang.reflect.Method;

/**
 * 사용자 정의 MethodInterceptor
 */
public class DebugMethodInterceptor implements MethodInterceptor {


    /**
     * @param o           프록시 객체 자신(원본 객체가 아니므로 주의하세요. method.invoke(o, args)를 사용하면 순환 호출이 발생합니다)
     * @param method      가로챈 메서드(기능을 강화할 메서드)
     * @param args        메서드 입력 매개변수
     * @param methodProxy 고성능 메서드 호출 메커니즘으로, 리플렉션 오버헤드를 피합니다
     */
    @Override
    public Object intercept(Object o, Method method, Object[] args, MethodProxy methodProxy) throws Throwable {
        //메서드를 호출하기 전에 원하는 동작을 추가할 수 있습니다
        System.out.println("before method " + method.getName());
        Object object = methodProxy.invokeSuper(o, args);
        //메서드를 호출한 후에도 마찬가지로 원하는 동작을 추가할 수 있습니다
        System.out.println("after method " + method.getName());
        return object;
    }

}
```

**3. 프록시 클래스 얻기**

```java
import net.sf.cglib.proxy.Enhancer;

public class CglibProxyFactory {

    public static Object getProxy(Class<?> clazz) {
        // 동적 프록시 강화 클래스 생성
        Enhancer enhancer = new Enhancer();
        // 클래스 로더 설정
        enhancer.setClassLoader(clazz.getClassLoader());
        // 프록시 대상 클래스 설정
        enhancer.setSuperclass(clazz);
        // 메서드 인터셉터 설정
        enhancer.setCallback(new DebugMethodInterceptor());
        // 프록시 클래스 생성
        return enhancer.create();
    }
}
```

**4. 실제 사용**

```java
AliSmsService aliSmsService = (AliSmsService) CglibProxyFactory.getProxy(AliSmsService.class);
aliSmsService.send("java");
```

위 코드를 실행하면 콘솔에 다음과 같이 출력됩니다.

```bash
before method send
send message:java
after method send
```

### 3.3. JDK 동적 프록시와 CGLIB 동적 프록시 비교

1. JDK 동적 프록시는 공식 구현으로, 프록시 대상 클래스가 반드시 인터페이스를 구현해야 합니다. 원리는 인터페이스의 구현 클래스를 동적으로 생성하여 프록시로 사용하는 것입니다. CGLIB는 서드파티 구현으로 인터페이스가 필요하지 않습니다. 원리는 프록시 대상 클래스의 하위 클래스를 동적으로 생성하여 프록시로 사용하는 것입니다. 하지만 상속 방식이기 때문에 `final` 클래스는 프록시할 수 없고, 프록시 대상 메서드도 `final`이나 `private`일 수 없습니다.
2. 두 방식의 효율성 면에서는 대부분의 경우 JDK 동적 프록시가 더 우수하며, JDK 버전이 올라갈수록 이 우위는 더욱 뚜렷해집니다.

Spring AOP를 예로 들어, 먼저 프록시 클래스와 대상 타입의 관계를 살펴보고, 이어서 한 번의 호출이 인터셉터를 어떻게 거치는지 살펴보겠습니다.

![Spring AOP를 예로 든 그림: JDK 프록시는 인터페이스를 구현하고, CGLIB 프록시는 대상 클래스를 상속하며, 두 방식 모두 호출이 인터셉터를 거칠 수 있음](../../images/oss/github/javaguide/system-design/framework/spring/proxy-types-and-invocation.svg)

## 4. 정적 프록시와 동적 프록시 비교

정적 프록시와 동적 프록시의 핵심 차이는 **프록시 관계가 결정되는 시점, 구현의 유연성, 유지보수 비용**에 있습니다.

| 비교 항목            | 정적 프록시 (Static Proxy)                                                                                  | 동적 프록시 (Dynamic Proxy)                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 프록시 관계 결정 시점 | 컴파일 시점(컴파일 후 고정된 `.class` 바이트코드 파일이 생성됨)                                              | 런타임(프록시 클래스 바이트코드를 동적으로 생성하여 JVM에 로드)                               |
| 구현 방식            | 컴파일 전에 프록시 클래스를 직접 작성하며, 주로 컴포지션과 위임으로 대상 객체를 호출                          | 구체적인 프록시 클래스를 직접 작성할 필요 없이 `Handler`/`Interceptor`로 강화 로직을 캡슐화    |
| 인터페이스 의존      | 필수는 아님. 다만 인터페이스 기반 정적 프록시는 보통 프록시 클래스와 대상 클래스가 같은 인터페이스를 따르게 함 | JDK 동적 프록시는 인터페이스 기반, CGLIB 등 하위 클래스 프록시는 상속 가능한 구현 클래스 기반 |
| 코드량과 유지보수성  | 코드량이 많고(대상 클래스가 많을수록 프록시 클래스도 늘어남) 유지보수 비용이 높음. 인터페이스에 메서드가 추가되면 대상 클래스와 프록시 클래스를 함께 수정해야 함 | 코드량이 매우 적고(공통 강화 로직을 재사용 가능) 유지보수성이 좋음. 인터페이스와 결합이 느슨해 인터페이스가 바뀌어도 프록시 로직에 영향이 없음 |
| 핵심 장점            | 구현이 단순하고 로직이 직관적이며 추가 프레임워크 의존성이 없음                                              | 유연성과 재사용성이 높아 중복 코딩을 줄이고 복잡한 시나리오에 적합                            |
| 대표적인 활용 시나리오 | 단순한 데코레이터 패턴, 소수의 고정된 클래스에 대한 강화 요구                                               | Spring AOP, RPC 프레임워크(예: Dubbo), ORM 프레임워크                                         |

## 5. 정리

이 글에서는 프록시 패턴의 두 가지 구현인 정적 프록시와 동적 프록시를 주로 소개했습니다. 정적 프록시와 동적 프록시 실습, 정적 프록시와 동적 프록시의 차이, JDK 동적 프록시와 CGLIB 동적 프록시의 차이 등을 다루었습니다.

글에서 다룬 모든 소스 코드는 여기에서 찾을 수 있습니다: [https://github.com/Snailclimb/guide-rpc-framework-learning/tree/master/src/main/java/github/javaguide/proxy](https://github.com/Snailclimb/guide-rpc-framework-learning/tree/master/src/main/java/github/javaguide/proxy).
