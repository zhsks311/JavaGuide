---
title: Java SPI 메커니즘 상세 설명
description: Java SPI 메커니즘의 원리와 활용을 종합적으로 설명합니다. ServiceLoader 서비스 탐색 메커니즘, JDBC/Dubbo/Spring에서의 SPI 활용, API와의 비교 및 모범 사례를 이해합니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java SPI,SPI 메커니즘,ServiceLoader,서비스 탐색,플러그인화,JDBC 드라이버 로딩,Dubbo 확장,SPI 활용
---

> 이 글은 [Kingshion](https://github.com/jjx0708)님이 원문(JavaGuide)에 기고했습니다.

객체 지향 설계는 모듈 간에 구체적인 구현이 아닌 인터페이스를 기반으로 프로그래밍하도록 권장하여, 모듈 간 결합도를 낮추고 의존성 역전 원칙을 따르며 개방-폐쇄 원칙(확장에는 열려 있고 수정에는 닫혀 있음)을 지원합니다. 그러나 구체적인 구현에 직접 의존하면 구현을 교체할 때 코드를 수정해야 하므로 개방-폐쇄 원칙을 위반하게 됩니다. 이 문제를 해결하기 위해 SPI가 등장했으며, SPI는 프로그램 외부에서 구체적인 구현을 동적으로 지정할 수 있게 하는 서비스 탐색 메커니즘을 제공합니다. 이는 제어의 역전(IoC) 사상과 비슷하게, 컴포넌트 조립의 제어권을 프로그램 바깥으로 넘깁니다.

SPI 메커니즘은 Java 클래스 로딩 체계에서 부모 위임 모델이 가져오는 제약도 해결합니다. [부모 위임 모델](../jvm/classloader.md)은 핵심 라이브러리의 안전성과 일관성을 보장하지만, 핵심 라이브러리나 확장 라이브러리가 애플리케이션 클래스패스에 있는 클래스(보통 서드파티가 구현한 것)를 로드하는 것을 제한합니다. SPI를 사용하면 핵심 또는 확장 라이브러리가 서비스 인터페이스를 정의하고, 서드파티 개발자가 구현을 제공하고 배포하며, SPI 서비스 로딩 메커니즘이 런타임에 이 구현들을 동적으로 찾아 로드합니다. 예를 들어 JDBC 4.0 이후 버전은 SPI를 이용해 데이터베이스 드라이버를 자동으로 찾아 로드하므로, 개발자는 드라이버 JAR 파일을 클래스패스에 두기만 하면 되고 `Class.forName()`으로 드라이버 클래스를 명시적으로 로드할 필요가 없습니다.

## SPI 소개

### SPI란 무엇인가?

SPI는 Service Provider Interface의 약자로, 글자 그대로 "서비스 제공자의 인터페이스"입니다. 제 이해로는 서비스 제공자나 프레임워크 기능을 확장하는 개발자가 사용하도록 특별히 제공되는 인터페이스입니다.

SPI는 서비스 인터페이스와 구체적인 서비스 구현을 분리하고, 서비스 호출자와 서비스 구현자를 느슨하게 결합하여 프로그램의 확장성과 유지보수성을 높입니다. 서비스 구현을 수정하거나 교체할 때 호출자를 수정할 필요가 없습니다.

Spring 프레임워크, 데이터베이스 드라이버 로딩, 로깅 인터페이스, Dubbo의 확장 구현 등 많은 프레임워크가 Java의 SPI 메커니즘을 사용합니다.

<img src="../../images/oss/github/javaguide/java/basis/spi/22e1830e0b0e4115a882751f6c417857tplv-k3u1fbpfcp-zoom-1.jpeg" style="zoom:50%;" />

### SPI와 API는 어떻게 다른가?

**그렇다면 SPI와 API는 무엇이 다를까요?**

SPI를 이야기하면 API(Application Programming Interface)를 빼놓을 수 없습니다. 넓은 의미에서 둘 다 인터페이스에 속하고 쉽게 혼동됩니다. 먼저 그림 한 장으로 설명하겠습니다.

![SPI VS API](../../images/oss/github/javaguide/java/basis/spi-vs-api.png)

모듈 사이는 보통 인터페이스를 통해 통신하므로, 서비스 호출자와 서비스 구현자(서비스 제공자라고도 함) 사이에 "인터페이스"를 둡니다.

- 구현자가 인터페이스와 구현을 함께 제공하는 경우, 구현자의 인터페이스를 호출하여 구현자가 제공하는 능력을 사용할 수 있으며, 이것이 **API**입니다. 이때 인터페이스와 구현은 모두 구현자의 패키지에 들어 있습니다. 호출자는 인터페이스를 통해 구현자의 기능을 호출할 뿐, 구체적인 구현 세부 사항을 신경 쓸 필요가 없습니다.
- 인터페이스가 호출자 쪽에 있는 경우가 **SPI**입니다. 인터페이스 호출자가 인터페이스 규칙을 정하고, 여러 벤더가 이 규칙에 따라 인터페이스를 구현하여 서비스를 제공합니다.

알기 쉬운 예를 들어 보겠습니다. H사(원문에서는 중국 화웨이를 염두에 둔 비유)는 기술 회사로, 새 칩을 설계했고 이제 양산이 필요합니다. 시중에는 칩 제조 회사가 여러 곳 있는데, 이때 H사가 칩 생산 표준(인터페이스 표준)을 정해 주기만 하면, 협력하는 칩 회사들(서비스 제공자)은 그 표준에 따라 각자의 특색 있는 칩을 납품합니다(서로 다른 방식으로 구현하지만 결과물은 동일합니다).

## 실전 시연

SLF4J(Simple Logging Facade for Java)는 Java의 로깅 파사드(인터페이스)이며, Logback, Log4j, Log4j2 등 여러 구체적인 구현이 있고 서로 교체할 수도 있습니다. 로깅 구현을 바꿀 때 프로젝트 코드를 수정할 필요 없이 Maven 의존성에서 pom 의존성 몇 가지만 수정하면 됩니다.

![](../../images/oss/github/javaguide/java/basis/spi/image-20220723213306039-165858318917813.png)

이것이 바로 SPI 메커니즘에 의존해 구현된 것입니다. 이제 간단한 버전의 로깅 프레임워크를 직접 구현해 보겠습니다.

### Service Provider Interface

`service-provider-interface`라는 Java 프로젝트를 새로 만들며, 디렉터리 구조는 다음과 같습니다. (Maven 프로젝트가 아니라 그냥 Java 프로젝트를 새로 만드세요. Maven 프로젝트는 컴파일 설정이 관련되는데, 사설 저장소가 있다면 바로 deploy하는 것이 편하지만 없다면 과정 중에 이상한 문제를 만날 수 있습니다.)

```plain
│  service-provider-interface.iml
│
├─.idea
│  │  .gitignore
│  │  misc.xml
│  │  modules.xml
│  └─ workspace.xml
│
└─src
    └─edu
        └─jiangxuan
            └─up
                └─spi
                        Logger.java
                        LoggerService.java
                        Main.class
```

`Logger` 인터페이스를 새로 만듭니다. 이것이 SPI, 즉 서비스 제공자 인터페이스이며, 이후의 서비스 제공자는 이 인터페이스에 맞춰 구현하게 됩니다.

```java
package edu.jiangxuan.up.spi;

public interface Logger {
    void info(String msg);
    void debug(String msg);
}
```

다음은 `LoggerService` 클래스로, 서비스 사용자(호출자)에게 특정 기능을 제공하는 역할을 합니다. 이 클래스는 Java SPI 메커니즘을 구현하는 핵심이기도 하므로, 의문이 있다면 일단 뒤를 계속 읽어 보세요.

```java
package edu.jiangxuan.up.spi;

import java.util.ArrayList;
import java.util.List;
import java.util.ServiceLoader;

public class LoggerService {
    private static final LoggerService SERVICE = new LoggerService();

    private final Logger logger;

    private final List<Logger> loggerList;

    private LoggerService() {
        ServiceLoader<Logger> loader = ServiceLoader.load(Logger.class);
        List<Logger> list = new ArrayList<>();
        for (Logger log : loader) {
            list.add(log);
        }
        // LoggerList는 모든 ServiceProvider
        loggerList = list;
        if (!list.isEmpty()) {
            // Logger는 하나만 취함
            logger = list.get(0);
        } else {
            logger = null;
        }
    }

    public static LoggerService getService() {
        return SERVICE;
    }

    public void info(String msg) {
        if (logger == null) {
            System.out.println("info에서 Logger 서비스 제공자를 찾지 못했습니다");
        } else {
            logger.info(msg);
        }
    }

    public void debug(String msg) {
        if (loggerList.isEmpty()) {
            System.out.println("debug에서 Logger 서비스 제공자를 찾지 못했습니다");
        }
        loggerList.forEach(log -> log.debug(msg));
    }
}
```

`Main` 클래스(서비스 사용자, 호출자)를 새로 만들고, 프로그램을 실행해 결과를 확인합니다.

```java
package org.spi.service;

public class Main {
    public static void main(String[] args) {
        LoggerService service = LoggerService.getService();

        service.info("Hello SPI");
        service.debug("Hello SPI");
    }
}
```

프로그램 결과:

> info에서 Logger 서비스 제공자를 찾지 못했습니다
> debug에서 Logger 서비스 제공자를 찾지 못했습니다

지금은 인터페이스만 있을 뿐 `Logger` 인터페이스에 대한 구현을 하나도 제공하지 않았으므로, 출력 결과에 기대한 내용이 출력되지 않았습니다.

명령어를 사용하거나 IDEA에서 직접 프로그램 전체를 jar 파일로 패키징할 수 있습니다.

### Service Provider

이제 `Logger` 인터페이스를 구현하는 프로젝트를 새로 만듭니다.

`service-provider` 프로젝트를 새로 만들며 디렉터리 구조는 다음과 같습니다.

```plain
│  service-provider.iml
│
├─.idea
│  │  .gitignore
│  │  misc.xml
│  │  modules.xml
│  └─ workspace.xml
│
├─lib
│      service-provider-interface.jar
|
└─src
    ├─edu
    │  └─jiangxuan
    │      └─up
    │          └─spi
    │              └─service
    │                      Logback.java
    │
    └─META-INF
        └─services
                edu.jiangxuan.up.spi.Logger

```

`Logback` 클래스를 새로 만듭니다.

```java
package edu.jiangxuan.up.spi.service;

import edu.jiangxuan.up.spi.Logger;

public class Logback implements Logger {
    @Override
    public void info(String s) {
        System.out.println("Logback info 로그 출력：" + s);
    }

    @Override
    public void debug(String s) {
        System.out.println("Logback debug 로그 출력：" + s);
    }
}

```

`service-provider-interface`의 jar를 프로젝트에 가져옵니다.

lib 디렉터리를 새로 만들고 jar 파일을 복사해 온 다음, 프로젝트에 추가합니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/spi/523d5e25198444d3b112baf68ce49daetplv-k3u1fbpfcp-watermark.png)

그런 다음 OK를 클릭합니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/spi/f4ba0aa71e9b4d509b9159892a220850tplv-k3u1fbpfcp-watermark.png)

이제 프로젝트에서 jar 안의 클래스와 메서드를 가져와 사용할 수 있습니다. JDK 유틸리티 클래스를 import하는 것과 같습니다.

`Logger` 인터페이스를 구현합니다. `src` 디렉터리 아래에 `META-INF/services` 폴더를 만들고, 그 안에 `edu.jiangxuan.up.spi.Logger`(SPI의 전체 클래스 이름)라는 파일을 만듭니다. 파일의 내용은 `edu.jiangxuan.up.spi.service.Logback`(Logback의 전체 클래스 이름, 즉 SPI 구현 클래스의 패키지 이름 + 클래스 이름)입니다.

**이것이 JDK SPI 메커니즘 ServiceLoader가 약속한 표준입니다.**

여기서 먼저 대략 설명하겠습니다. `ServiceLoader.load()`를 호출하면 서비스 로더가 생성됩니다. `ServiceLoader`를 순회하면 로더가 필요할 때 제공자를 찾아 인스턴스화합니다. `stream()`을 호출하면 `ServiceLoader.Provider`의 스트림을 얻으며, 먼저 `type()`으로 제공자 타입을 확인할 수 있고, `Provider.get()`을 호출해야 비로소 해당 서비스 제공자 인스턴스를 얻습니다. `ServiceLoader`는 이미 로드한 제공자를 캐시합니다. 클래스패스 위의 제공자는 설정 파일이 `META-INF/services`에 있으며, Java 9 이후의 명명된 모듈에서는 모듈 디스크립터의 `uses`와 `provides ... with ...`로 서비스 관계를 선언할 수도 있습니다.

그래서 몇 가지 규칙이 요구됩니다. 파일 이름은 반드시 인터페이스의 전체 클래스 이름이어야 하고, 내용은 반드시 구현 클래스의 전체 클래스 이름이어야 합니다. 구현 클래스는 여러 개일 수 있으며 줄을 바꿔서 쓰면 됩니다. 구현 클래스가 여러 개이면 하나씩 순서대로 반복하며 로드합니다.

이어서 `service-provider` 프로젝트도 마찬가지로 jar 파일로 패키징합니다. 이 jar 파일이 서비스 제공 측의 구현입니다. 보통 maven의 pom 의존성을 가져오는 것이 이와 비슷한데, 지금은 이 jar를 maven 공용 저장소에 배포하지 않았으므로 사용할 곳에 수동으로 프로젝트에 추가해야 합니다.

### 효과 시연

효과를 더 직관적으로 보여 주기 위해 테스트 전용 프로젝트 `java-spi-test`를 새로 만듭니다.

먼저 `Logger` 인터페이스 jar를 가져오고, 그다음 구체적인 구현 클래스의 jar를 가져옵니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/spi/image-20220723215812708-165858469599214.png)

Main 메서드를 새로 만들어 테스트합니다.

```java
package edu.jiangxuan.up.service;

import edu.jiangxuan.up.spi.LoggerService;

public class TestJavaSPI {
    public static void main(String[] args) {
        LoggerService loggerService = LoggerService.getService();
        loggerService.info("안녕하세요");
        loggerService.debug("Java SPI 메커니즘 테스트");
    }
}
```

실행 결과는 다음과 같습니다.

> Logback info 로그 출력：안녕하세요
> Logback debug 로그 출력：Java SPI 메커니즘 테스트

가져온 jar 안의 구현 클래스가 적용되었다는 뜻입니다.

구체적인 구현 클래스의 jar를 가져오지 않으면 프로그램 실행 결과는 다음과 같습니다.

> info에서 Logger 서비스 제공자를 찾지 못했습니다
> debug에서 Logger 서비스 제공자를 찾지 못했습니다

SPI 메커니즘을 사용하면 서비스(`LoggerService`)와 서비스 제공자 사이의 결합도가 매우 낮다는 것을 알 수 있습니다. 다른 구현으로 바꾸고 싶다면 `service-provider` 프로젝트에서 `Logger` 인터페이스의 구체적인 구현만 수정하면 되고, jar 파일 하나만 바꾸면 됩니다. 한 프로젝트 안에 여러 구현이 있어도 됩니다. 이것이 바로 SLF4J의 원리 아닐까요?

어느 날 요구 사항이 바뀌어 로그를 메시지 큐로 출력하거나 다른 작업을 해야 한다면, Logback 구현은 전혀 수정할 필요 없이 서비스 구현(service-provider)을 새로 추가하기만 하면 됩니다. 이 프로젝트 안에 구현을 새로 추가해도 되고 외부에서 새 서비스 구현 jar를 가져와도 됩니다. 서비스(LoggerService)에서 구체적인 서비스 구현(service-provider) 하나를 골라 필요한 작업을 수행할 수 있습니다.

그럼 이제 Java SPI 동작의 핵심 원리인 **ServiceLoader**를 구체적으로 살펴보겠습니다.

## ServiceLoader

### ServiceLoader의 구체적인 구현

> 아래에 보이는 것은 JDK 8의 `ServiceLoader` 구현입니다. Java 9 이후 버전에서는 모듈 레이어, `stream()`, `findFirst()`, provider method 등의 메커니즘이 추가되어 현재의 소스 구조는 다릅니다.

Java의 SPI 메커니즘을 사용하려면 `ServiceLoader`에 의존해 구현해야 합니다. 그럼 `ServiceLoader`가 구체적으로 어떻게 동작하는지 살펴보겠습니다.

`ServiceLoader`는 JDK가 제공하는 유틸리티 클래스로, `package java.util;` 패키지 아래에 있습니다.

```plain
A facility to load implementations of a service.
```

이것은 JDK 공식 주석으로, **서비스 구현을 로드하는 도구**라는 뜻입니다.

`ServiceLoader`는 `final` 클래스이므로 상속할 수 없습니다. `Iterable<S>` 인터페이스를 구현하고 있어서 향상된 `for` 루프로 서비스 구현을 순회할 수 있습니다. 순회를 시작할 때마다 루프는 `iterator()`를 호출해 새로운 이터레이터를 얻습니다.

```java
public final class ServiceLoader<S> implements Iterable<S>{ xxx...}
```

익숙한 상수 정의도 보입니다.

`private static final String PREFIX = "META-INF/services/";`

다음은 `load` 메서드입니다. `load` 메서드는 매개변수가 서로 다른 두 가지 형태로 오버로딩되어 있습니다.

```java
public static <S> ServiceLoader<S> load(Class<S> service) {
    ClassLoader cl = Thread.currentThread().getContextClassLoader();
    return ServiceLoader.load(service, cl);
}

public static <S> ServiceLoader<S> load(Class<S> service,
                                        ClassLoader loader) {
    return new ServiceLoader<>(service, loader);
}

private ServiceLoader(Class<S> svc, ClassLoader cl) {
    service = Objects.requireNonNull(svc, "Service interface cannot be null");
    loader = (cl == null) ? ClassLoader.getSystemClassLoader() : cl;
    acc = (System.getSecurityManager() != null) ? AccessController.getContext() : null;
    reload();
}

public void reload() {
    providers.clear();
    lookupIterator = new LazyIterator(service, loader);
}
```

서드파티 클래스 로딩을 해결하는 메커니즘은 사실 `ClassLoader cl = Thread.currentThread().getContextClassLoader();`에 담겨 있으며, `cl`이 바로 **스레드 컨텍스트 클래스 로더**(Thread Context ClassLoader)입니다. 이는 각 스레드가 가지고 있는 클래스 로더로, JDK 설계상 애플리케이션이나 컨테이너(예: 웹 애플리케이션 서버)가 이 클래스 로더를 설정할 수 있어서 핵심 클래스 라이브러리가 이를 통해 애플리케이션 클래스를 로드할 수 있습니다.

스레드 컨텍스트 클래스 로더는 기본적으로 애플리케이션 클래스 로더(Application ClassLoader)이며, classpath 위의 클래스를 로드하는 역할을 합니다. 핵심 라이브러리가 애플리케이션이 제공하는 클래스를 로드해야 할 때 스레드 컨텍스트 클래스 로더를 사용할 수 있습니다. 이렇게 하면 부트스트랩 클래스 로더가 로드한 핵심 라이브러리 코드도 애플리케이션 클래스 로더가 로드한 클래스를 로드해 사용할 수 있습니다.

`load(Logger.class)`로 `ServiceLoader`를 생성하면 `reload()`가 호출되어 인스턴스 캐시를 비우고 `LazyIterator`를 생성합니다. 이 시점에는 아직 `META-INF/services/` 아래의 설정 파일을 읽지 않습니다.

`iterator()`는 새로운 이터레이터를 반환합니다. 순회할 때 `hasNext()`와 `next()`는 먼저 `providers`에 이미 캐시된 인스턴스를 확인합니다. 캐시를 모두 순회한 뒤에야 `LazyIterator`에 넘겨 계속 찾습니다.

앞의 예제를 이어서, `Logback` 구현 하나만 설정했다고 가정해 보겠습니다. 같은 `ServiceLoader`로 두 번 연달아 순회하면 `Logback`의 생성자는 몇 번 실행될까요?

![JDK 8의 ServiceLoader는 첫 번째 순회에서 hasNext()가 설정을 읽고, next()가 인스턴스를 생성해 캐시하며, 다시 순회하면 같은 인스턴스를 먼저 반환합니다](./images/spi/jdk8-spi-lazy-iteration.svg)

한 번만 실행됩니다. 처음 향상된 `for` 루프로 순회할 때 `hasNext()`가 먼저 구현 클래스 이름을 찾고, `next()`가 구현 클래스를 로드해 인스턴스를 생성하고 캐시합니다. 중간에 `reload()`를 호출하지 않는 한, 두 번째 순회에서는 이 인스턴스를 먼저 꺼내 반환합니다.

```java

public Iterator<S> iterator() {
    return new Iterator<S>() {

        Iterator<Map.Entry<String, S>> knownProviders
                = providers.entrySet().iterator();

        public boolean hasNext() {
            if (knownProviders.hasNext())
                return true;
            return lookupIterator.hasNext(); // LazyIterator 호출
        }

        public S next() {
            if (knownProviders.hasNext())
                return knownProviders.next().getValue();
            return lookupIterator.next(); // LazyIterator 호출
        }

        public void remove() {
            throw new UnsupportedOperationException();
        }

    };
}
```

`LazyIterator`를 호출할 때의 구체적인 구현은 다음과 같습니다.

```java

public boolean hasNext() {
    if (acc == null) {
        return hasNextService();
    } else {
        PrivilegedAction<Boolean> action = new PrivilegedAction<Boolean>() {
            public Boolean run() {
                return hasNextService();
            }
        };
        return AccessController.doPrivileged(action, acc);
    }
}

private boolean hasNextService() {
    if (nextName != null) {
        return true;
    }
    if (configs == null) {
        try {
            // 서비스 인터페이스의 정규화된 이름(FQCN)으로 설정 파일을 찾고, 이후 그 파일에서 구현 클래스 이름을 파싱합니다
            String fullName = PREFIX + service.getName();
            if (loader == null)
                configs = ClassLoader.getSystemResources(fullName);
            else
                configs = loader.getResources(fullName);
        } catch (IOException x) {
            fail(service, "Error locating configuration files", x);
        }
    }
    while ((pending == null) || !pending.hasNext()) {
        if (!configs.hasMoreElements()) {
            return false;
        }
        pending = parse(service, configs.nextElement());
    }
    nextName = pending.next();
    return true;
}


public S next() {
    if (acc == null) {
        return nextService();
    } else {
        PrivilegedAction<S> action = new PrivilegedAction<S>() {
            public S run() {
                return nextService();
            }
        };
        return AccessController.doPrivileged(action, acc);
    }
}

private S nextService() {
    if (!hasNextService())
        throw new NoSuchElementException();
    String cn = nextName;
    nextName = null;
    Class<?> c = null;
    try {
        c = Class.forName(cn, false, loader);
    } catch (ClassNotFoundException x) {
        fail(service,
                "Provider " + cn + " not found");
    }
    if (!service.isAssignableFrom(c)) {
        fail(service,
                "Provider " + cn + " not a subtype");
    }
    try {
        S p = service.cast(c.newInstance());
        providers.put(cn, p);
        return p;
    } catch (Throwable x) {
        fail(service,
                "Provider " + cn + " could not be instantiated",
                x);
    }
    throw new Error();          // This cannot happen
}
```

많은 분들이 이 코드가 다소 복잡하다고 느낄 수 있습니다. 괜찮습니다. 여기서는 간단한 `ServiceLoader` 소형 모델을 구현해 보았습니다. 클래스패스 설정 파일에서 구현 클래스 이름을 읽어 인스턴스를 생성하는 핵심 아이디어를 보여 주기 위한 것으로, JDK 구현의 지연 로딩, 중복 제거, 오류 처리, 모듈 제공자 등 전체 동작은 다루지 않습니다.

### ServiceLoader 직접 구현하기

먼저 코드를 보여 드리겠습니다.

```java
package edu.jiangxuan.up.service;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.lang.reflect.Constructor;
import java.net.URL;
import java.net.URLConnection;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.List;

public class MyServiceLoader<S> {

    // 대응하는 인터페이스 Class 템플릿
    private final Class<S> service;

    // 대응하는 구현 클래스. 여러 개일 수 있으므로 List로 감쌉니다
    private final List<S> providers = new ArrayList<>();

    // 클래스 로더
    private final ClassLoader classLoader;

    // 외부에 공개하는 메서드. 이 메서드를 호출하면 사용자 정의 구현 로딩 흐름을 시작할 수 있습니다.
    public static <S> MyServiceLoader<S> load(Class<S> service) {
        return new MyServiceLoader<>(service);
    }

    // 생성자를 private으로 만듭니다
    private MyServiceLoader(Class<S> service) {
        this.service = service;
        this.classLoader = Thread.currentThread().getContextClassLoader();
        doLoad();
    }

    // 핵심 메서드. 구체적인 구현 클래스를 로드하는 로직
    private void doLoad() {
        try {
            // 모든 jar 안의 META-INF/services 아래 파일을 읽습니다. 이 파일 이름이 인터페이스 이름이고, 파일 내용이 구체적인 구현 클래스의 경로와 전체 클래스 이름입니다
            Enumeration<URL> urls = classLoader.getResources("META-INF/services/" + service.getName());
            // 가져온 파일을 하나씩 순회합니다
            while (urls.hasMoreElements()) {
                // 현재 파일을 꺼냅니다
                URL url = urls.nextElement();
                System.out.println("File = " + url.getPath());
                // 연결을 생성합니다
                URLConnection urlConnection = url.openConnection();
                urlConnection.setUseCaches(false);
                // 파일 입력 스트림을 얻습니다
                InputStream inputStream = urlConnection.getInputStream();
                // 파일 입력 스트림으로 버퍼를 얻습니다
                BufferedReader bufferedReader = new BufferedReader(new InputStreamReader(inputStream));
                // 파일 내용에서 구현 클래스의 전체 클래스 이름을 얻습니다
                String className = bufferedReader.readLine();

                while (className != null) {
                    // 리플렉션으로 구현 클래스의 인스턴스를 얻습니다
                    Class<?> clazz = Class.forName(className, false, classLoader);
                    // 선언한 인터페이스와 이 구체적인 구현 클래스가 같은 타입이면(인터페이스와 구현 클래스, 부모 클래스와 자식 클래스 같은 관계에서의 Java 다형성이라고 이해하면 됩니다) 인스턴스를 생성합니다
                    if (service.isAssignableFrom(clazz)) {
                        Constructor<? extends S> constructor = (Constructor<? extends S>) clazz.getConstructor();
                        S instance = constructor.newInstance();
                        // 방금 생성한 인스턴스 객체를 Provider 목록에 추가합니다
                        providers.add(instance);
                    }
                    // 다음 줄의 구현 클래스를 계속 읽습니다. 구현 클래스는 여러 개일 수 있으며 줄만 바꾸면 됩니다.
                    className = bufferedReader.readLine();
                }
            }
        } catch (Exception e) {
            System.out.println("파일 읽기 예외。。。");
        }
    }

    // spi 인터페이스에 대응하는 구체적인 구현 클래스 목록을 반환합니다
    public List<S> getProviders() {
        return providers;
    }
}
```

핵심 정보는 대부분 코드 주석에 설명되어 있습니다.

주요 흐름은 다음과 같습니다.

1. URL 유틸리티 클래스로 jar의 `/META-INF/services` 디렉터리 아래에서 해당 파일을 찾습니다.
2. 이 파일의 이름을 읽어 해당 spi 인터페이스를 찾습니다.
3. `InputStream` 스트림으로 파일 안의 구체적인 구현 클래스의 전체 클래스 이름을 읽어 냅니다.
4. 얻은 전체 클래스 이름이 spi 인터페이스와 같은 타입인지 먼저 판단하고, 그렇다면 리플렉션 메커니즘으로 해당 인스턴스 객체를 생성합니다.
5. 생성한 인스턴스 객체를 `Providers` 목록에 추가합니다.

## 정리

SPI 메커니즘의 구체적인 구현은 서비스 제공자를 동적으로 찾아 생성해야 한다는 점을 알 수 있습니다. 클래스패스 위의 제공자는 `META-INF/services/` 설정 파일에 선언해야 하고, 명명된 모듈의 제공자는 모듈 디스크립터의 `provides ... with ...`로 선언합니다.

또한 SPI 메커니즘은 많은 프레임워크에서 활용됩니다. Spring 프레임워크의 기본 원리도 비슷한 방식입니다. Dubbo 프레임워크도 같은 SPI 확장 메커니즘을 제공하는데, Dubbo와 spring 프레임워크의 SPI 메커니즘은 구체적인 구현 방식이 오늘 배운 것과 약간 다르지만 전체 원리는 같습니다. JDK의 SPI 메커니즘을 학습하면 하나를 알아 열을 깨칠 수 있어 다른 고급 프레임워크를 이해하는 데 도움이 될 것입니다.

SPI 메커니즘으로 인터페이스 설계의 유연성을 크게 높일 수 있지만, SPI 메커니즘에도 몇 가지 단점이 있습니다. 예를 들면 다음과 같습니다.

1. `ServiceLoader`는 제공자를 지연 로드합니다. 호출자가 구현을 선택하기 위해 모든 제공자를 순회하면 여전히 추가 오버헤드가 발생할 수 있습니다.
2. 단일 `ServiceLoader` 인스턴스는 멀티스레드 안전성을 보장하지 않으며, 스레드 간에 공유하려면 호출자가 동기화해야 합니다. 서로 다른 `ServiceLoader` 인스턴스가 동시에 `load`를 호출한다고 해서 반드시 동시성 충돌이 발생하는 것은 아닙니다.
