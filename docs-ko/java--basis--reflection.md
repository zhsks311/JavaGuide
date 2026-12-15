---
title: Java 리플렉션 메커니즘 상세 설명
description: Java 리플렉션 메커니즘의 원리와 활용을 깊이 있게 설명합니다. Class, Method, Field 핵심 API를 익히고, Spring·MyBatis 등 프레임워크에서 리플렉션이 쓰이는 방식을 이해하며, 동적 프록시 구현을 학습합니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 리플렉션,리플렉션 메커니즘,Class 클래스,Method 메서드,Field 필드,동적 프록시,프레임워크 원리,런타임 조작
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/reflection.md

## 리플렉션이란?

프레임워크의 내부 동작 원리를 살펴본 적이 있거나 직접 프레임워크를 만들어 본 적이 있다면, 리플렉션이라는 개념이 낯설지 않을 것입니다.

리플렉션이 프레임워크의 영혼이라 불리는 이유는, 런타임에 클래스를 분석하고 클래스 안의 메서드를 실행할 수 있는 능력을 주기 때문입니다.

리플렉션을 통해 클래스의 필드, 메서드, 생성자 등의 정보를 얻을 수 있고, 접근 제어와 모듈 경계가 허용하는 범위 안에서 호출하거나 읽고 쓸 수 있습니다. API마다 범위도 다릅니다. 예를 들어 `getMethods()`는 접근 가능한 public 메서드를 반환하고, `getDeclaredMethods()`는 현재 클래스에 선언된 메서드를 반환하지만 상속받은 메서드는 포함하지 않습니다.

## 리플렉션의 활용 사례를 알고 있나요?

평소에는 대부분 비즈니스 코드를 작성하기 때문에 리플렉션 메커니즘을 직접 사용하는 상황을 접할 일은 거의 없습니다.

하지만 이것이 리플렉션이 쓸모없다는 뜻은 아닙니다. 오히려 리플렉션 덕분에 우리가 각종 프레임워크를 이렇게 쉽게 사용할 수 있는 것입니다. Spring/Spring Boot, MyBatis 같은 프레임워크에서는 리플렉션 메커니즘이 대량으로 사용됩니다.

**이런 프레임워크에서는 동적 프록시도 많이 사용되는데, 동적 프록시의 구현 역시 리플렉션에 의존합니다.**

예를 들어 아래는 JDK로 동적 프록시를 구현한 예제 코드이며, 여기서 리플렉션 클래스 `Method`를 사용해 지정한 메서드를 호출합니다.

```java
public class DebugInvocationHandler implements InvocationHandler {
    /**
     * 프록시 클래스 안의 실제 객체
     */
    private final Object target;

    public DebugInvocationHandler(Object target) {
        this.target = target;
    }


    public Object invoke(Object proxy, Method method, Object[] args) throws InvocationTargetException, IllegalAccessException {
        System.out.println("before method " + method.getName());
        Object result = method.invoke(target, args);
        System.out.println("after method " + method.getName());
        return result;
    }
}

```

또한 Java의 강력한 도구인 **애너테이션**의 구현에도 리플렉션이 사용됩니다.

Spring을 사용할 때 왜 `@Component` 애너테이션 하나로 클래스가 Spring Bean으로 선언될까요? 왜 `@Value` 애너테이션 하나로 설정 파일의 값을 읽어 올 수 있을까요? 도대체 어떻게 동작하는 걸까요?

이것은 모두 리플렉션으로 클래스를 분석하여 클래스/속성/메서드/메서드 매개변수에 붙은 애너테이션을 얻을 수 있기 때문입니다. 애너테이션을 얻고 나면 그다음 처리를 이어서 할 수 있습니다.

## 리플렉션 메커니즘의 장단점

**장점**: 코드를 더 유연하게 만들 수 있고, 각종 프레임워크가 바로 사용할 수 있는 기능을 제공하는 데 편의를 줍니다.

**단점**: 런타임에 클래스를 분석하고 조작할 수 있는 능력을 주지만, 이는 보안 문제도 키웁니다. 예를 들어 제네릭 매개변수의 안전성 검사를 무시할 수 있습니다(제네릭 매개변수의 안전성 검사는 컴파일 시점에 이루어집니다). 또한 리플렉션은 성능이 다소 떨어지지만, 프레임워크 입장에서는 실제로 영향이 크지 않습니다. 관련 읽을거리: [Java Reflection: Why is it so slow?](https://stackoverflow.com/questions/1392351/java-reflection-why-is-it-so-slow)

## 리플렉션 실전

### Class 객체를 얻는 네 가지 방법

이런 정보를 동적으로 얻으려면 Class 객체에 의존해야 합니다. Class 클래스 객체는 한 클래스의 메서드, 변수 등의 정보를 실행 중인 프로그램에 알려 줍니다. Java는 Class 객체를 얻는 네 가지 방법을 제공합니다.

**1. 구체적인 클래스를 알고 있는 경우 사용할 수 있습니다.**

```java
Class alunbarClass = TargetObject.class;
```

이 방식은 컴파일 시점에 구체적인 타입을 이미 알고 있는 경우에 적합하며, 클래스 리터럴을 얻는 것 자체는 클래스 초기화를 일으키지 않습니다.

**2. `Class.forName()`에 클래스의 전체 경로를 전달해서 얻습니다.**

```java
Class alunbarClass1 = Class.forName("cn.javaguide.TargetObject");
```

**3. 객체 인스턴스의 `instance.getClass()`로 얻습니다.**

```java
TargetObject o = new TargetObject();
Class alunbarClass2 = o.getClass();
```

**4. 클래스 로더의 `xxxClassLoader.loadClass()`에 클래스 경로를 전달해서 얻습니다.**

```java
ClassLoader.getSystemClassLoader().loadClass("cn.javaguide.TargetObject");
```

클래스 로더로 Class 객체를 얻으면 초기화가 수행되지 않습니다. 즉 초기화를 포함한 일련의 단계가 진행되지 않으므로 static 코드 블록과 static 객체는 실행되지 않습니다.

### 리플렉션의 기본 조작

1. 리플렉션으로 조작할 클래스 `TargetObject`를 만듭니다.

```java
package cn.javaguide;

public class TargetObject {
    private String value;

    public TargetObject() {
        value = "JavaGuide";
    }

    public void publicMethod(String s) {
        System.out.println("I love " + s);
    }

    private void privateMethod() {
        System.out.println("value is " + value);
    }
}
```

2. 리플렉션으로 이 클래스의 메서드와 속성을 조작합니다.

```java
package cn.javaguide;

import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

public class Main {
    public static void main(String[] args) throws ClassNotFoundException, NoSuchMethodException, IllegalAccessException, InstantiationException, InvocationTargetException, NoSuchFieldException {
        /**
         * TargetObject 클래스의 Class 객체를 얻고 TargetObject 클래스 인스턴스를 생성
         */
        Class<?> targetClass = Class.forName("cn.javaguide.TargetObject");
        TargetObject targetObject = (TargetObject) targetClass.getDeclaredConstructor().newInstance();
        /**
         * TargetObject 클래스에 정의된 모든 메서드 얻기
         */
        Method[] methods = targetClass.getDeclaredMethods();
        for (Method method : methods) {
            System.out.println(method.getName());
        }

        /**
         * 지정한 메서드를 얻어 호출
         */
        Method publicMethod = targetClass.getDeclaredMethod("publicMethod",
                String.class);

        publicMethod.invoke(targetObject, "JavaGuide");

        /**
         * 지정한 필드를 얻어 값을 수정
         */
        Field field = targetClass.getDeclaredField("value");
        //클래스의 필드를 수정하기 위해 안전성 검사를 해제합니다
        field.setAccessible(true);
        field.set(targetObject, "JavaGuide");

        /**
         * private 메서드 호출
         */
        Method privateMethod = targetClass.getDeclaredMethod("privateMethod");
        //private 메서드를 호출하기 위해 안전성 검사를 해제합니다
        privateMethod.setAccessible(true);
        privateMethod.invoke(targetObject);
    }
}

```

출력 내용:

```plain
publicMethod
privateMethod
I love JavaGuide
value is JavaGuide
```

**참고** : 위 코드를 실행하면 `ClassNotFoundException` 예외가 발생한다는 독자분들이 있었는데, 원인은 아래 코드의 패키지 이름을 직접 만든 `TargetObject`가 있는 패키지로 바꾸지 않았기 때문입니다.
다음 글(중국어 글)을 참고하세요: <https://www.cnblogs.com/chanshuyi/p/head_first_of_reflection.html>

```java
Class<?> targetClass = Class.forName("cn.javaguide.TargetObject");
```
