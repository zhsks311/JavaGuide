---
title: Spring 트랜잭션 상세 정리
description: Spring 트랜잭션 관리 상세 정리. @Transactional 애너테이션, 트랜잭션 전파 행위, 격리 수준, 트랜잭션 미적용 시나리오, 롤백 규칙을 다룹니다.
category: 框架
tag:
  - Spring
head:
  - - meta
    - name: keywords
      content: Spring 트랜잭션,@Transactional,트랜잭션 전파,격리 수준,트랜잭션 미적용,롤백 규칙,선언적 트랜잭션,AOP 트랜잭션
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/spring-transaction.md

얼마 전 독자분들께 약속드렸던 **Spring 트랜잭션** 분석 정리를 드디어 내놓습니다. 이 내용은 실무와 면접 모두에서 상당히 중요한데, 인터넷에는 좋은 참고 자료가 많지 않습니다.

## 트랜잭션이란?

**트랜잭션은 논리적으로 하나의 묶음인 작업들로, 모두 실행되거나 모두 실행되지 않아야 합니다.**

여러분 대부분 위 문장은 외우고 계실 텐데, 이제 일상적인 실제 개발과 연결해서 이야기해 보겠습니다.

시스템의 각 비즈니스 메서드에는 원자적인 데이터베이스 작업이 여러 개 포함될 수 있습니다. 예를 들어 아래 `savePerson()` 메서드에는 원자적인 데이터베이스 작업이 두 개 있습니다. 이 작업들은 서로 의존 관계에 있어서 모두 실행되거나 모두 실행되지 않아야 합니다.

```java
  public void savePerson() {
    personDao.save(person);
    personDetailDao.save(personDetail);
  }
```

또한 특히 주의할 점이 있습니다. **트랜잭션이 적용되는지는 데이터베이스 엔진이 트랜잭션을 지원하는지가 관건입니다. 예를 들어 흔히 쓰는 MySQL 데이터베이스는 기본적으로 트랜잭션을 지원하는 `innodb` 엔진을 사용합니다. 하지만 데이터베이스 엔진을 `myisam`으로 바꾸면 프로그램은 더 이상 트랜잭션을 지원하지 않게 됩니다!**

트랜잭션의 가장 고전적이고 자주 인용되는 예시는 계좌 이체입니다. 샤오밍이 샤오훙에게 1000위안을 이체한다고 하면, 이 이체에는 두 가지 핵심 작업이 포함됩니다.

> 1. 샤오밍의 잔액을 1000위안 감소시킵니다.
> 2. 샤오훙의 잔액을 1000위안 증가시킵니다.

만약 이 두 작업 사이에서 은행 시스템 장애나 네트워크 오류 같은 문제가 갑자기 발생해 샤오밍의 잔액은 줄었는데 샤오훙의 잔액은 늘지 않았다면 문제가 됩니다. 트랜잭션은 이 두 핵심 작업이 모두 성공하거나 모두 실패하도록 보장합니다.

![트랜잭션 개념도](https://oss.javaguide.cn/github/javaguide/mysql/%E4%BA%8B%E5%8A%A1%E7%A4%BA%E6%84%8F%E5%9B%BE.png)

```java
public class OrdersService {
  private AccountDao accountDao;

  public void setOrdersDao(AccountDao accountDao) {
    this.accountDao = accountDao;
  }

  @Transactional(propagation = Propagation.REQUIRED,
                isolation = Isolation.DEFAULT, readOnly = false, timeout = -1)
  public void accountMoney() {
    // 샤오훙 계좌에 1000 추가
    accountDao.addMoney(1000,xiaohong);
    // 갑자기 발생한 예외를 시뮬레이션합니다. 은행에서는 갑작스러운 정전 등이 될 수 있습니다.
    // 트랜잭션 관리를 설정하지 않으면 샤오훙 계좌에는 1000이 늘었는데 샤오밍 계좌는 줄지 않는 문제가 생깁니다
    int i = 10 / 0;
    // 샤오왕 계좌에서 1000 차감
    accountDao.reduceMoney(1000,xiaoming);
  }
}
```

그리고 데이터베이스 트랜잭션의 ACID 네 가지 특성은 트랜잭션의 기초이므로, 아래에서 간단히 살펴보겠습니다.

## 트랜잭션의 특성(ACID)을 알고 계신가요?

1. **원자성**(`Atomicity`): 트랜잭션은 가장 작은 실행 단위이며 분할할 수 없습니다. 트랜잭션의 원자성은 동작이 전부 완료되거나 전혀 반영되지 않도록 보장합니다.
2. **일관성**(`Consistency`): 트랜잭션 실행 전후로 데이터가 일관된 상태를 유지합니다. 예를 들어 이체 업무에서는 트랜잭션의 성공 여부와 관계없이 송금인과 수취인의 총액이 변하지 않아야 합니다.
3. **격리성**(`Isolation`): 데이터베이스에 동시에 접근할 때 한 사용자의 트랜잭션이 다른 트랜잭션의 간섭을 받지 않으며, 동시에 실행되는 트랜잭션들은 데이터베이스에서 서로 독립적입니다.
4. **지속성**(`Durability`): 트랜잭션이 커밋된 이후 데이터베이스 데이터에 일어난 변경은 영구적이며, 데이터베이스에 장애가 발생하더라도 그 변경에 영향을 주어서는 안 됩니다.

🌈 여기서 한 가지 덧붙입니다. **지속성, 원자성, 격리성이 보장되어야 일관성이 보장될 수 있습니다. 즉 A, I, D는 수단이고 C는 목적입니다!** 저처럼 여러분도 ACID라는 개념에 오랫동안 오해하고 계셨을 것 같습니다! 저도 저우즈밍(周志明) 선생님의 공개 강의 [《周志明的软件架构课》](https://time.geekbang.org/opencourse/intro/100064201)를 보고서야 제대로 이해했습니다(좋은 책을 많이 읽으세요!!!).

![AID->C](https://oss.javaguide.cn/github/javaguide/mysql/AID->C.png)

또한 DDIA, 즉 [《Designing Data-Intensive Application(데이터 중심 애플리케이션 설계)》](https://book.douban.com/subject/30329536/)의 저자는 이 책에서 다음과 같이 말합니다.

> Atomicity, isolation, and durability are properties of the database, whereas consis‐ tency (in the ACID sense) is a property of the application. The application may rely on the database’s atomicity and isolation properties in order to achieve consistency, but it’s not up to the database alone.
>
> 번역하면 다음과 같은 뜻입니다. 원자성, 격리성, 지속성은 데이터베이스의 속성이고, 일관성(ACID의 의미에서)은 애플리케이션의 속성입니다. 애플리케이션은 일관성을 달성하기 위해 데이터베이스의 원자성과 격리 속성에 의존할 수 있지만, 이는 데이터베이스만으로 결정되는 것이 아닙니다. 따라서 글자 C는 ACID에 속하지 않습니다.

《Designing Data-Intensive Application(데이터 중심 애플리케이션 설계)》은 강력히 추천하는 책으로, 여러 번 읽을 가치가 있습니다. 더우반(豆瓣)에서는 이 책을 읽은 사람의 90% 가까이가 별 다섯 개를 주었습니다. 또한 중국어 번역본은 이미 GitHub에 오픈소스로 공개되어 있습니다. 주소: [https://github.com/Vonng/ddia](https://github.com/Vonng/ddia) .

## Spring의 트랜잭션 지원 상세

> ⚠️ 다시 한번 강조합니다. 프로그램이 트랜잭션을 지원하는지는 우선 데이터베이스에 달려 있습니다. 예를 들어 MySQL을 사용하면서 innodb 엔진을 선택했다면 트랜잭션을 지원하니 다행입니다. 하지만 MySQL 데이터베이스가 myisam 엔진을 사용한다면 안타깝게도 근본적으로 트랜잭션을 지원하지 않습니다.

여기서 매우 중요한 지식 하나를 더 짚고 넘어가겠습니다. **MySQL은 원자성을 어떻게 보장할까요?**

트랜잭션의 원자성을 보장하려면 예외가 발생했을 때 이미 실행한 작업을 **롤백**해야 합니다. MySQL에서 복구 메커니즘은 **롤백 로그(undo log)** 로 구현됩니다. 트랜잭션이 수행하는 모든 수정은 먼저 이 롤백 로그에 기록되고, 그다음에 관련 작업이 실행됩니다. 실행 중 예외가 발생하면 **롤백 로그** 의 정보를 이용해 데이터를 수정 전 상태로 되돌리면 됩니다! 또한 롤백 로그는 데이터보다 먼저 디스크에 영속화됩니다. 덕분에 데이터베이스가 갑자기 다운되더라도 사용자가 데이터베이스를 다시 시작할 때 롤백 로그를 조회해 이전에 완료되지 못한 트랜잭션을 롤백할 수 있습니다.

### Spring이 지원하는 두 가지 트랜잭션 관리 방식

#### 프로그래밍 방식 트랜잭션 관리

`TransactionTemplate` 또는 `TransactionManager`로 트랜잭션을 직접 관리합니다. 실제 애플리케이션에서는 거의 쓰이지 않지만 Spring 트랜잭션 관리의 원리를 이해하는 데 도움이 됩니다.

`TransactionTemplate`을 사용한 프로그래밍 방식 트랜잭션 관리 예시 코드는 다음과 같습니다.

```java
@Autowired
private TransactionTemplate transactionTemplate;
public void testTransaction() {

        transactionTemplate.execute(new TransactionCallbackWithoutResult() {
            @Override
            protected void doInTransactionWithoutResult(TransactionStatus transactionStatus) {

                try {

                    // ....  비즈니스 코드
                } catch (Exception e){
                    // 롤백
                    transactionStatus.setRollbackOnly();
                }

            }
        });
}
```

`TransactionManager`를 사용한 프로그래밍 방식 트랜잭션 관리 예시 코드는 다음과 같습니다.

```java
@Autowired
private PlatformTransactionManager transactionManager;

public void testTransaction() {

  TransactionStatus status = transactionManager.getTransaction(new DefaultTransactionDefinition());
          try {
               // ....  비즈니스 코드
              transactionManager.commit(status);
          } catch (Exception e) {
              transactionManager.rollback(status);
          }
}
```

#### 선언적 트랜잭션 관리

사용을 권장하며(코드 침투성이 가장 낮음), 실제로는 AOP를 통해 구현됩니다(`@Transactional` 기반의 전체 애너테이션 방식이 가장 많이 쓰입니다).

`@Transactional` 애너테이션을 사용한 트랜잭션 관리 예시 코드는 다음과 같습니다.

```java
@Transactional(propagation = Propagation.REQUIRED)
public void aMethod() {
  //do something
  B b = new B();
  C c = new C();
  b.bMethod();
  c.cMethod();
}
```

### Spring 트랜잭션 관리 인터페이스 소개

Spring 프레임워크에서 트랜잭션 관리와 관련된 가장 중요한 3개의 인터페이스는 다음과 같습니다.

- **`PlatformTransactionManager`**: (플랫폼) 트랜잭션 관리자로, Spring 트랜잭션 전략의 핵심입니다.
- **`TransactionDefinition`**: 트랜잭션 정의 정보(트랜잭션 격리 수준, 전파 행위, 타임아웃, 읽기 전용 등)입니다.
- **`TransactionStatus`**: 트랜잭션 실행 상태입니다.

**`PlatformTransactionManager`** 인터페이스는 트랜잭션의 상위 관리자로, **`TransactionDefinition`** 과 **`TransactionStatus`** 두 인터페이스는 트랜잭션에 대한 기술(description)로 볼 수 있습니다.

**`PlatformTransactionManager`** 는 **`TransactionDefinition`** 의 정의, 예를 들어 트랜잭션 타임아웃, 격리 수준, 전파 행위 등에 따라 트랜잭션을 관리하며, **`TransactionStatus`** 인터페이스는 새 트랜잭션인지, 롤백이 가능한지 등 트랜잭션의 해당 상태를 얻을 수 있는 메서드를 제공합니다.

#### PlatformTransactionManager: 트랜잭션 관리 인터페이스

**Spring은 트랜잭션을 직접 관리하지 않고, 여러 종류의 트랜잭션 관리자를 제공합니다.** Spring 트랜잭션 관리자의 인터페이스는 **`PlatformTransactionManager`** 입니다.

이 인터페이스를 통해 Spring은 JDBC(`DataSourceTransactionManager`), Hibernate(`HibernateTransactionManager`), JPA(`JpaTransactionManager`) 등 각 플랫폼에 대응하는 트랜잭션 관리자를 제공합니다. 다만 구체적인 구현은 각 플랫폼이 알아서 할 일입니다.

**`PlatformTransactionManager` 인터페이스의 구체적인 구현체는 다음과 같습니다.**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/images/spring-transaction/PlatformTransactionManager.png)

`PlatformTransactionManager` 인터페이스에는 세 가지 메서드가 정의되어 있습니다.

```java
package org.springframework.transaction;

import org.springframework.lang.Nullable;

public interface PlatformTransactionManager {
    // 트랜잭션 획득
    TransactionStatus getTransaction(@Nullable TransactionDefinition var1) throws TransactionException;
    // 트랜잭션 커밋
    void commit(TransactionStatus var1) throws TransactionException;
    // 트랜잭션 롤백
    void rollback(TransactionStatus var1) throws TransactionException;
}

```

**여기서 한마디 덧붙이겠습니다. 왜 `PlatformTransactionManager` 인터페이스를 정의하는, 다시 말해 추상화하는 걸까요?**

주된 이유는 트랜잭션 관리 행위를 추상화하고 각 플랫폼이 이를 구현하게 함으로써, 외부에 제공하는 행위는 변하지 않도록 보장하고 확장을 쉽게 하기 위해서입니다.

**"왜 우리는 인터페이스를 사용해야 할까?"** 에 대해 제가 얼마 전에 공유한 내용이 있습니다.

> 《디자인 패턴》(GoF 책)은 아주 오래전부터 구현이 아닌 인터페이스에 맞춰 프로그래밍하라고 말해 왔는데, 왜 인터페이스 기반으로 프로그래밍해야 하는지 정말 알고 계신가요?
>
> 오픈소스 프레임워크와 프로젝트의 소스 코드를 살펴보면 인터페이스는 없어서는 안 될 중요한 구성 요소입니다. 인터페이스를 왜 쓰는지 이해하려면 먼저 인터페이스가 어떤 기능을 제공하는지 알아야 합니다. 인터페이스는 일련의 기능 목록에 대한 약속을 제공한다고 이해할 수 있습니다. 인터페이스 자체는 기능을 제공하지 않고 행위만 정의합니다. 하지만 이를 사용하려는 쪽은 먼저 인터페이스를 구현하고 그 약속을 지킨 다음, 인터페이스가 정의한 기능을 직접 구현해야 합니다.
>
> 예를 들어 지난 프로젝트에 문자 메시지 발송 요구사항이 있어서 인터페이스를 하나 정의했고, 인터페이스에는 두 개의 메서드가 있었습니다.
>
> 1. 문자 발송 2. 발송 결과 처리 메서드.
>
> 처음에는 알리바바 클라우드 문자 서비스를 사용해서 이 인터페이스를 구현해 알리바바 클라우드 문자 서비스를 완성했습니다. 이후 갑자기 다른 문자 서비스 플랫폼으로 바꾸게 되었는데, 이때는 이 인터페이스를 다시 구현하기만 하면 됩니다. 이렇게 하면 외부에 제공하는 행위가 변하지 않음이 보장됩니다. 코드를 거의 바꾸지 않고도 요구사항 변경을 쉽게 처리할 수 있어 코드의 유연성과 확장성이 높아집니다.
>
> 인터페이스는 언제 쓸까요? 구현하려는 기능 모듈이 추상적인 행위를 설계하는 경우입니다. 예를 들어 문자 발송 서비스나 이미지 호스팅 저장 서비스 등이 있습니다.

#### TransactionDefinition: 트랜잭션 속성

트랜잭션 관리자 인터페이스 **`PlatformTransactionManager`** 는 **`getTransaction(TransactionDefinition definition)`** 메서드로 트랜잭션을 얻습니다. 이 메서드의 매개변수가 **`TransactionDefinition`** 클래스이며, 이 클래스가 기본적인 트랜잭션 속성을 정의합니다.

**트랜잭션 속성이란 무엇일까요?** 트랜잭션 속성은 트랜잭션의 기본 설정으로 이해할 수 있으며, 트랜잭션 전략이 메서드에 어떻게 적용되는지를 기술합니다.

`TransactionDefinition`은 주로 다음 4가지 트랜잭션 설정 항목을 포함합니다.

- 격리 수준
- 전파 행위
- 읽기 전용 여부
- 트랜잭션 타임아웃

이 밖에 `getName()` 메서드는 트랜잭션 이름을 반환할 수 있습니다. 롤백 규칙은 `TransactionDefinition` 자체에 속하지 않습니다. Spring 선언적 트랜잭션이 사용하는 `TransactionAttribute`가 `TransactionDefinition`을 상속하며, 그 위에 롤백 규칙 등의 기능을 추가합니다.

```java
package org.springframework.transaction;

import org.springframework.lang.Nullable;

public interface TransactionDefinition {
    int PROPAGATION_REQUIRED = 0;
    int PROPAGATION_SUPPORTS = 1;
    int PROPAGATION_MANDATORY = 2;
    int PROPAGATION_REQUIRES_NEW = 3;
    int PROPAGATION_NOT_SUPPORTED = 4;
    int PROPAGATION_NEVER = 5;
    int PROPAGATION_NESTED = 6;
    int ISOLATION_DEFAULT = -1;
    int ISOLATION_READ_UNCOMMITTED = 1;
    int ISOLATION_READ_COMMITTED = 2;
    int ISOLATION_REPEATABLE_READ = 4;
    int ISOLATION_SERIALIZABLE = 8;
    int TIMEOUT_DEFAULT = -1;
    // 트랜잭션의 전파 행위를 반환합니다. 기본값은 REQUIRED입니다.
    int getPropagationBehavior();
    // 트랜잭션의 격리 수준을 반환합니다. 기본값은 DEFAULT입니다.
    int getIsolationLevel();
    // 트랜잭션의 타임아웃을 반환합니다. 기본값은 -1입니다. 이 시간 제한을 넘겼는데 트랜잭션이 아직 완료되지 않으면 트랜잭션을 자동으로 롤백합니다.
    int getTimeout();
    // 읽기 전용 트랜잭션인지 반환합니다. 기본값은 false입니다.
    boolean isReadOnly();

    @Nullable
    String getName();
}
```

#### TransactionStatus: 트랜잭션 상태

`TransactionStatus` 인터페이스는 트랜잭션의 상태를 기록합니다. 이 인터페이스는 트랜잭션의 해당 상태 정보를 얻거나 판단하는 메서드 모음을 정의합니다.

`PlatformTransactionManager.getTransaction(…)` 메서드는 `TransactionStatus` 객체를 반환합니다.

**TransactionStatus 인터페이스의 내용은 다음과 같습니다.**

```java
public interface TransactionStatus{
    boolean isNewTransaction(); // 새로운 트랜잭션인지
    boolean hasSavepoint(); // 세이브포인트(복구 지점)가 있는지
    void setRollbackOnly();  // 롤백 전용으로 설정
    boolean isRollbackOnly(); // 롤백 전용인지
    boolean isCompleted(); // 완료되었는지
}
```

### 트랜잭션 속성 상세

실제 업무 개발에서는 대개 `@Transactional` 애너테이션으로 트랜잭션을 시작하는데, 이 애너테이션의 매개변수가 무슨 뜻이고 어떤 용도인지 모르는 분이 많습니다. 프로젝트에서 트랜잭션 관리를 더 잘 사용하려면 아래 내용을 꼭 꼼꼼히 읽어 보시길 강력히 추천합니다.

#### 트랜잭션 전파 행위

**트랜잭션 전파 행위는 비즈니스 계층의 메서드끼리 서로 호출할 때 발생하는 트랜잭션 문제를 해결하기 위한 것입니다.**

트랜잭션 메서드가 다른 트랜잭션 메서드에서 호출될 때는 트랜잭션이 어떻게 전파되어야 하는지 지정해야 합니다. 예를 들어 메서드가 기존 트랜잭션 안에서 계속 실행될 수도 있고, 새 트랜잭션을 시작해 자신의 트랜잭션 안에서 실행될 수도 있습니다.

예를 들어 A 클래스의 `aMethod()` 메서드에서 B 클래스의 `bMethod()` 메서드를 호출한다고 합시다. 이때 비즈니스 계층 메서드 간 상호 호출에 따른 트랜잭션 문제가 생깁니다. `bMethod()`에서 예외가 발생해 롤백해야 한다면, `aMethod()`도 함께 롤백되게 하려면 트랜잭션 전파 행위를 어떻게 설정해야 할까요? 이때 트랜잭션 전파 행위에 대한 지식이 필요하므로, 모르신다면 꼭 잘 살펴보시기 바랍니다.

아래 전파 행위 코드는 모두 import와 일부 구현 세부를 생략한 예시 코드 조각이며, 여기서 `Propagation.xxx`는 교체해야 하는 자리 표시자일 뿐 그대로 컴파일 가능한 완전한 클래스가 아닙니다.

```java
@Service
class A {
    @Autowired
    B b;
    @Transactional(propagation = Propagation.xxx)
    public void aMethod() {
        //do something
        b.bMethod();
    }
}

@Service
class B {
    @Transactional(propagation = Propagation.xxx)
    public void bMethod() {
       //do something
    }
}
```

`TransactionDefinition` 정의에는 전파 행위를 나타내는 다음과 같은 상수들이 있습니다.

```java
public interface TransactionDefinition {
    int PROPAGATION_REQUIRED = 0;
    int PROPAGATION_SUPPORTS = 1;
    int PROPAGATION_MANDATORY = 2;
    int PROPAGATION_REQUIRES_NEW = 3;
    int PROPAGATION_NOT_SUPPORTED = 4;
    int PROPAGATION_NEVER = 5;
    int PROPAGATION_NESTED = 6;
    ......
}
```

다만 사용 편의를 위해 Spring은 이에 대응하는 열거형 클래스 `Propagation`을 정의해 두었습니다.

```java
package org.springframework.transaction.annotation;

import org.springframework.transaction.TransactionDefinition;

public enum Propagation {

    REQUIRED(TransactionDefinition.PROPAGATION_REQUIRED),

    SUPPORTS(TransactionDefinition.PROPAGATION_SUPPORTS),

    MANDATORY(TransactionDefinition.PROPAGATION_MANDATORY),

    REQUIRES_NEW(TransactionDefinition.PROPAGATION_REQUIRES_NEW),

    NOT_SUPPORTED(TransactionDefinition.PROPAGATION_NOT_SUPPORTED),

    NEVER(TransactionDefinition.PROPAGATION_NEVER),

    NESTED(TransactionDefinition.PROPAGATION_NESTED);

    private final int value;

    Propagation(int value) {
        this.value = value;
    }

    public int value() {
        return this.value;
    }

}

```

**올바른 트랜잭션 전파 행위의 가능한 값은 다음과 같습니다.**

**1.`TransactionDefinition.PROPAGATION_REQUIRED`**

가장 많이 쓰이는 트랜잭션 전파 행위로, 평소 자주 쓰는 `@Transactional` 애너테이션이 기본으로 사용하는 전파 행위가 바로 이것입니다. 현재 트랜잭션이 존재하면 해당 트랜잭션에 참여하고, 현재 트랜잭션이 없으면 새 트랜잭션을 생성합니다. 즉 다음과 같습니다.

- 외부 메서드가 트랜잭션을 시작하지 않았다면, `Propagation.REQUIRED`가 지정된 내부 메서드는 자신의 트랜잭션을 새로 시작하며, 시작된 트랜잭션들은 서로 독립적이어서 간섭하지 않습니다.
- 외부 메서드가 트랜잭션을 시작했고 `Propagation.REQUIRED`가 지정되어 있다면, `Propagation.REQUIRED`가 지정된 모든 내부 메서드와 외부 메서드는 같은 트랜잭션에 속하며, 한 메서드라도 롤백되면 전체 트랜잭션이 롤백됩니다.

예를 들어 위의 `aMethod()`와 `bMethod()`가 모두 `PROPAGATION_REQUIRED` 전파 행위를 사용한다면 둘은 같은 트랜잭션을 사용하며, 둘 중 하나라도 롤백되면 전체 트랜잭션이 롤백됩니다.

```java
@Service
class A {
    @Autowired
    B b;
    @Transactional(propagation = Propagation.REQUIRED)
    public void aMethod() {
        //do something
        b.bMethod();
    }
}
@Service
class B {
    @Transactional(propagation = Propagation.REQUIRED)
    public void bMethod() {
       //do something
    }
}
```

**`2.TransactionDefinition.PROPAGATION_REQUIRES_NEW`**

새 트랜잭션을 생성하고, 현재 트랜잭션이 존재하면 현재 트랜잭션을 일시 중단(suspend)합니다. 즉 외부 메서드가 트랜잭션을 시작했는지와 관계없이 `Propagation.REQUIRES_NEW`가 지정된 내부 메서드는 자신의 트랜잭션을 새로 시작하며, 시작된 트랜잭션들은 서로 독립적이어서 간섭하지 않습니다.

예를 들어 위의 `bMethod()`에는 `PROPAGATION_REQUIRES_NEW` 전파 행위를 지정하고 `aMethod`에는 그대로 `PROPAGATION_REQUIRED`를 지정했다고 합시다. `aMethod()`에서 예외가 발생해 롤백되더라도 `bMethod()`는 독립된 트랜잭션을 시작했으므로 함께 롤백되지 않습니다. 하지만 `bMethod()`가 처리되지 않은 예외를 던졌고 그 예외가 트랜잭션 롤백 규칙을 만족한다면, 이 예외가 `aMethod()`의 트랜잭션 관리 메커니즘에도 감지되므로 `aMethod()`도 롤백됩니다.

```java
@Service
class A {
    @Autowired
    B b;
    @Transactional(propagation = Propagation.REQUIRED)
    public void aMethod() {
        //do something
        b.bMethod();
    }
}

@Service
class B {
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void bMethod() {
       //do something
    }
}
```

**3.`TransactionDefinition.PROPAGATION_NESTED`**:

현재 트랜잭션이 존재하면 현재 트랜잭션의 중첩 트랜잭션으로 새 트랜잭션을 생성해 실행하고, 현재 트랜잭션이 없으면 `TransactionDefinition.PROPAGATION_REQUIRED`와 비슷하게 동작합니다. 즉 다음과 같습니다.

- 외부 메서드가 트랜잭션을 시작한 경우, 내부에서 새 트랜잭션을 시작하여 중첩 트랜잭션으로 존재합니다.
- 외부 메서드에 트랜잭션이 없다면 별도의 트랜잭션을 시작하며, `PROPAGATION_REQUIRED`와 비슷합니다.

`TransactionDefinition.PROPAGATION_NESTED`가 나타내는 중첩 트랜잭션은 부모-자식 관계로 표현되며, 핵심 개념은 자식 트랜잭션이 독립적으로 커밋되지 않고 부모 트랜잭션에 의존하여 부모 트랜잭션 안에서 실행된다는 것입니다. 부모 트랜잭션이 커밋되면 자식 트랜잭션도 함께 커밋되고, 당연히 부모 트랜잭션이 롤백되면 자식 트랜잭션도 롤백됩니다.

> `TransactionDefinition.PROPAGATION_REQUIRES_NEW`와의 차이점: `PROPAGATION_REQUIRES_NEW`는 독립 트랜잭션으로, 외부 트랜잭션에 의존하지 않고 동등한 관계로 나타나며, 실행이 끝나면 즉시 커밋되고 외부 트랜잭션과 무관합니다.

자식 트랜잭션은 자체적인 특성도 있어서 독립적으로 롤백할 수 있고 부모 트랜잭션의 롤백을 유발하지 않습니다. 단, 자식 트랜잭션의 예외를 처리해서 예외가 부모 트랜잭션에 감지되어 외부 트랜잭션이 롤백되는 일을 피해야 한다는 전제가 있습니다.

예를 들어:

- `aMethod()`가 롤백되면 중첩 트랜잭션인 `bMethod()`도 롤백됩니다.
- `bMethod()`가 롤백될 때 `aMethod()`가 롤백되는지는 `bMethod()`의 예외가 처리되었는지에 달려 있습니다.

  - `bMethod()`의 예외가 처리되지 않은 경우, 즉 `bMethod()` 내부에서 예외를 처리하지 않고 `aMethod()`도 예외를 처리하지 않았다면 `aMethod()`가 예외를 감지하게 되어 전체가 롤백됩니다.

    ```java
    @Service
    class A {
        @Autowired
        B b;
        @Transactional(propagation = Propagation.REQUIRED)
        public void aMethod (){
            //do something
            b.bMethod();
        }
    }

    @Service
    class B {
        @Transactional(propagation = Propagation.NESTED)
        public void bMethod (){
           //do something and throw an exception
        }
    }
    ```

  - `bMethod()`가 예외를 처리하거나 `aMethod()`가 예외를 처리하면 `aMethod()`는 롤백되지 않습니다.

    ```java
    @Service
    class A {
        @Autowired
        B b;
        @Transactional(propagation = Propagation.REQUIRED)
        public void aMethod (){
            //do something
            try {
                b.bMethod();
            } catch (Exception e) {
                System.out.println("方法回滚");
            }
        }
    }

    @Service
    class B {
        @Transactional(propagation = Propagation.NESTED)
        public void bMethod() {
           //do something and throw an exception
        }
    }
    ```

**4.`TransactionDefinition.PROPAGATION_MANDATORY`**

현재 트랜잭션이 존재하면 해당 트랜잭션에 참여하고, 현재 트랜잭션이 없으면 예외를 던집니다. (mandatory: 강제적인)

이것은 거의 쓰이지 않으므로 예시는 생략하겠습니다.

**아래 3가지 전파 행위는 기존 트랜잭션을 처리하는 방식이 서로 다르므로 같은 롤백 규칙으로 이해해서는 안 됩니다.**

- **`TransactionDefinition.PROPAGATION_SUPPORTS`**: 현재 트랜잭션이 존재하면 해당 트랜잭션에 참여하며, 그 안의 작업은 해당 트랜잭션의 커밋 또는 롤백에 함께 참여합니다. 현재 트랜잭션이 없으면 비트랜잭션 방식으로 실행합니다.
- **`TransactionDefinition.PROPAGATION_NOT_SUPPORTED`**: 항상 비트랜잭션 방식으로 실행합니다. 현재 트랜잭션이 존재하면 먼저 그것을 일시 중단합니다. 따라서 이 전파 경계 안에서 실행되는 작업은 일시 중단된 외부 트랜잭션의 롤백 제어를 받지 않습니다.
- **`TransactionDefinition.PROPAGATION_NEVER`**: 비트랜잭션 방식으로만 실행할 수 있습니다. 현재 트랜잭션이 존재하는 것으로 감지되면 즉시 예외를 던집니다.

트랜잭션 전파 행위에 대한 더 많은 내용은 다음 글을 참고하세요: [《너무 어렵다~ 면접관이 사례를 곁들여 Spring 트랜잭션 전파 행위에 대한 이해를 설명해 보라고 했다.》](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247486668&idx=2&sn=0381e8c836442f46bdc5367170234abb&chksm=cea24307f9d5ca11c96943b3ccfa1fc70dc97dd87d9c540388581f8fe6d805ff548dff5f6b5b&token=1776990505&lang=zh_CN#rd)

#### 트랜잭션 격리 수준

`TransactionDefinition` 인터페이스에는 격리 수준을 나타내는 상수가 다섯 개 정의되어 있습니다.

```java
public interface TransactionDefinition {
    ......
    int ISOLATION_DEFAULT = -1;
    int ISOLATION_READ_UNCOMMITTED = 1;
    int ISOLATION_READ_COMMITTED = 2;
    int ISOLATION_REPEATABLE_READ = 4;
    int ISOLATION_SERIALIZABLE = 8;
    ......
}
```

트랜잭션 전파 행위 부분과 마찬가지로, 사용 편의를 위해 Spring은 이에 대응하는 열거형 클래스 `Isolation`도 정의해 두었습니다.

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

이제 각 트랜잭션 격리 수준을 차례로 소개하겠습니다.

- **`TransactionDefinition.ISOLATION_DEFAULT`** : 백엔드 데이터베이스의 기본 격리 수준을 사용합니다. MySQL은 기본적으로 `REPEATABLE_READ` 격리 수준을, Oracle은 기본적으로 `READ_COMMITTED` 격리 수준을 사용합니다.
- **`TransactionDefinition.ISOLATION_READ_UNCOMMITTED`** : 가장 낮은 격리 수준으로, 아직 커밋되지 않은 데이터 변경을 읽을 수 있어 거의 사용하지 않으며, **Dirty Read, Phantom Read, Non-repeatable Read가 발생할 수 있습니다.**
- **`TransactionDefinition.ISOLATION_READ_COMMITTED`** : 동시 트랜잭션이 이미 커밋한 데이터를 읽을 수 있으며, **Dirty Read는 막을 수 있지만 Phantom Read나 Non-repeatable Read는 여전히 발생할 수 있습니다.**
- **`TransactionDefinition.ISOLATION_REPEATABLE_READ`** : 같은 필드를 여러 번 읽은 결과가 항상 일관됩니다. 단, 해당 트랜잭션 자신이 데이터를 수정한 경우는 예외이며, **Dirty Read와 Non-repeatable Read는 막을 수 있지만 Phantom Read는 여전히 발생할 수 있습니다.**
- **`TransactionDefinition.ISOLATION_SERIALIZABLE`** : 가장 높은 격리 수준으로, ACID의 격리를 완전히 따르는 수준입니다. 모든 트랜잭션을 차례로 하나씩 실행하므로 트랜잭션 간 간섭이 전혀 발생할 수 없습니다. 즉 **이 수준은 Dirty Read, Non-repeatable Read, Phantom Read를 모두 방지할 수 있습니다.** 하지만 프로그램 성능에 심각한 영향을 주므로 보통은 이 수준을 사용하지 않습니다.

관련 읽을거리: [MySQL 트랜잭션 격리 수준 상세](https://javaguide.cn/database/mysql/transaction-isolation-level.html).

#### 트랜잭션 타임아웃 속성

트랜잭션 타임아웃이란 하나의 트랜잭션이 실행될 수 있는 최대 시간을 의미하며, 이 시간 제한을 넘겼는데 트랜잭션이 아직 완료되지 않으면 트랜잭션을 자동으로 롤백합니다. `TransactionDefinition`에서 타임아웃은 int 값으로 표현하며 단위는 초이고 기본값은 -1입니다. 이는 트랜잭션의 타임아웃이 하위 트랜잭션 시스템에 따라 결정되거나 타임아웃이 없다는 뜻입니다.

#### 트랜잭션 읽기 전용 속성

```java
package org.springframework.transaction;

import org.springframework.lang.Nullable;

public interface TransactionDefinition {
    ......
    // 읽기 전용 트랜잭션인지 반환합니다. 기본값은 false입니다.
    boolean isReadOnly();

}
```

데이터를 읽는 조회만 있는 트랜잭션에는 트랜잭션 유형을 readonly, 즉 읽기 전용 트랜잭션으로 지정할 수 있습니다. 읽기 전용 트랜잭션은 데이터 수정을 포함하지 않으므로 데이터베이스가 일부 최적화 수단을 제공할 수 있고, 여러 개의 데이터베이스 조회 작업이 있는 메서드에 적합합니다.

그런데 "데이터 조회 작업 하나에도 왜 트랜잭션 지원을 켜야 하죠?"라고 의문을 가지는 분이 많을 것입니다.

MySQL의 innodb를 예로 들어, 공식 문서 [https://dev.mysql.com/doc/refman/5.7/en/innodb-autocommit-commit-rollback.html](https://dev.mysql.com/doc/refman/5.7/en/innodb-autocommit-commit-rollback.html)의 설명은 다음과 같습니다.

> MySQL은 기본적으로 새로 생성된 모든 연결에 `autocommit` 모드를 활성화합니다. 이 모드에서는 MySQL 서버로 전송되는 각 `sql` 문이 별도의 트랜잭션에서 처리되고, 실행이 끝나면 트랜잭션이 자동으로 커밋되며 새로운 트랜잭션이 시작됩니다.

하지만 메서드에 `@Transactional` 애너테이션을 붙이면 이 메서드가 실행하는 모든 SQL이 하나의 트랜잭션 안에 놓입니다. 읽기 전용 트랜잭션을 선언하면 Spring은 읽기 전용 힌트를 하위 트랜잭션 시스템에 전달합니다. 최적화가 이루어지는지, 어떻게 이루어지는지는 데이터베이스, 드라이버, 트랜잭션 관리자에 따라 다르며, 쓰기 작업이 반드시 실패한다고 보장하지도 않습니다.

`Transactional`을 붙이지 않으면 각 `sql`마다 별도의 트랜잭션이 시작되며, 중간에 다른 트랜잭션이 데이터를 변경하면 항상 최신 값을 실시간으로 읽게 됩니다.

트랜잭션 읽기 전용 속성에 대한 다른 사람들의 설명도 공유합니다.

- 한 번에 단일 조회 문장만 실행한다면 트랜잭션 지원을 켤 필요가 없습니다. 데이터베이스는 기본적으로 SQL 실행 중의 읽기 일관성(read consistency)을 지원합니다.
- 통계 조회나 보고서 조회처럼 한 번에 여러 조회 문장을 실행하는 경우, 이런 시나리오에서는 여러 조회 SQL이 전체적으로 읽기 일관성을 보장해야 합니다. 그렇지 않으면 앞의 SQL 조회 이후, 뒤의 SQL 조회 이전에 다른 사용자가 데이터를 변경해 이번 전체 통계 조회가 데이터 읽기 불일치 상태가 될 수 있습니다. 이럴 때는 트랜잭션 지원을 켜야 합니다.

#### 트랜잭션 롤백 규칙

이 규칙들은 어떤 예외가 트랜잭션 롤백을 일으키고 어떤 예외는 일으키지 않는지를 정의합니다. 기본적으로 트랜잭션은 런타임 예외(`RuntimeException`의 하위 클래스)를 만났을 때만 롤백됩니다. `Error`도 트랜잭션 롤백을 일으키지만, 검사 예외(Checked Exception)를 만났을 때는 롤백되지 않습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/images/spring-transaction/roollbackFor.png)

직접 정의한 특정 예외 타입에 대해 롤백하고 싶다면 다음과 같이 할 수 있습니다.

```java
@Transactional(rollbackFor= MyException.class)
```

### @Transactional 애너테이션 사용 상세

#### `@Transactional`의 적용 범위

1. **메서드**: 애너테이션은 메서드에 사용하는 것을 권장합니다. Spring 6의 클래스 프록시는 기본적으로 `protected` 및 package-private(패키지 가시) 메서드도 지원하며, 인터페이스 프록시는 메서드가 인터페이스에 정의된 `public` 메서드여야 합니다. 이전 버전의 프록시 모드는 보통 `public` 메서드만 지원합니다.
2. **클래스**: 이 애너테이션을 클래스에 사용하면, 해당 클래스에서 위의 프록시 가시성 규칙을 만족하는 메서드에 모두 동일한 트랜잭션 의미가 적용됩니다.
3. **인터페이스**: 인터페이스에 사용하는 것은 권장하지 않습니다.

#### `@Transactional`의 주요 설정 매개변수

`@Transactional` 애너테이션 소스 코드는 다음과 같으며, 기본 트랜잭션 속성 설정을 포함하고 있습니다.

```java
@Target({ElementType.TYPE, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
@Inherited
@Documented
public @interface Transactional {

  @AliasFor("transactionManager")
  String value() default "";

  @AliasFor("value")
  String transactionManager() default "";

  Propagation propagation() default Propagation.REQUIRED;

  Isolation isolation() default Isolation.DEFAULT;

  int timeout() default TransactionDefinition.TIMEOUT_DEFAULT;

  boolean readOnly() default false;

  Class<? extends Throwable>[] rollbackFor() default {};

  String[] rollbackForClassName() default {};

  Class<? extends Throwable>[] noRollbackFor() default {};

  String[] noRollbackForClassName() default {};

}
```

**`@Transactional`의 주요 설정 매개변수 정리(제가 평소 자주 쓰는 5개만 나열했습니다):**

| 속성명      | 설명                                                                                         |
| :---------- | :------------------------------------------------------------------------------------------- |
| propagation | 트랜잭션의 전파 행위입니다. 기본값은 REQUIRED이며, 선택 가능한 값은 위에서 소개했습니다.      |
| isolation   | 트랜잭션의 격리 수준입니다. 기본값은 DEFAULT이며, 선택 가능한 값은 위에서 소개했습니다.       |
| timeout     | 트랜잭션의 타임아웃입니다. 기본값은 -1(타임아웃 없음)입니다. 이 시간 제한을 넘겼는데 트랜잭션이 아직 완료되지 않으면 트랜잭션을 자동으로 롤백합니다. |
| readOnly    | 트랜잭션이 읽기 전용인지 지정합니다. 기본값은 false입니다.                                    |
| rollbackFor | 트랜잭션 롤백을 일으킬 수 있는 예외 타입을 지정하는 데 사용하며, 여러 예외 타입을 지정할 수 있습니다. |

#### `@Transactional` 트랜잭션 애너테이션의 원리

면접에서 AOP를 물을 때 함께 나올 수 있는 질문입니다. 간단히 설명해 보겠습니다!

**`@Transactional`의 동작 메커니즘은 AOP를 기반으로 구현되며, AOP는 동적 프록시로 구현됩니다. 대상 객체가 인터페이스를 구현했다면 기본적으로 JDK 동적 프록시를 사용하고, 대상 객체가 인터페이스를 구현하지 않았다면 CGLIB 동적 프록시를 사용합니다.**

🤐 한마디 덧붙이면, `createAopProxy()` 메서드가 동적 프록시에 JDK를 쓸지 Cglib를 쓸지 결정하며 소스 코드는 다음과 같습니다.

```java
public class DefaultAopProxyFactory implements AopProxyFactory, Serializable {

  @Override
  public AopProxy createAopProxy(AdvisedSupport config) throws AopConfigException {
    if (config.isOptimize() || config.isProxyTargetClass() || hasNoUserSuppliedProxyInterfaces(config)) {
      Class<?> targetClass = config.getTargetClass();
      if (targetClass == null) {
        throw new AopConfigException("TargetSource cannot determine target class: " +
            "Either an interface or a target is required for proxy creation.");
      }
      if (targetClass.isInterface() || Proxy.isProxyClass(targetClass)) {
        return new JdkDynamicAopProxy(config);
      }
      return new ObjenesisCglibAopProxy(config);
    }
    else {
      return new JdkDynamicAopProxy(config);
    }
  }
  .......
}
```

클래스 또는 클래스 안의 public 메서드에 `@Transactional` 애너테이션이 붙어 있으면 Spring 컨테이너는 시작할 때 그에 대한 프록시 클래스를 생성합니다. `@Transactional`이 붙은 public 메서드를 호출하면 실제로는 `TransactionInterceptor` 클래스의 `invoke()` 메서드가 호출됩니다. 이 메서드의 역할은 대상 메서드 실행 전에 트랜잭션을 시작하고, 메서드 실행 중 예외를 만나면 트랜잭션을 롤백하며, 메서드 호출이 끝나면 트랜잭션을 커밋하는 것입니다.

> `TransactionInterceptor` 클래스의 `invoke()` 메서드는 내부적으로 실제로 `TransactionAspectSupport` 클래스의 `invokeWithinTransaction()` 메서드를 호출합니다. 최신 버전의 Spring은 이 부분을 크게 다시 작성했고 리액티브 프로그래밍 관련 지식이 많이 사용되었기 때문에 여기서는 소스 코드를 나열하지 않겠습니다.

#### Spring AOP 자기 호출(self-invocation) 문제

메서드에 `@Transactional` 애너테이션이 붙어 있어도, Spring 트랜잭션 관리자는 다른 클래스의 메서드에서 호출될 때만 동작하고, 같은 클래스 안의 메서드에서 호출될 때는 동작하지 않습니다.

이는 Spring AOP의 동작 원리 때문입니다. Spring AOP는 동적 프록시로 트랜잭션 관리를 구현하므로, 런타임에 `@Transactional` 애너테이션이 있는 메서드에 대해 프록시 객체를 생성하고 메서드 호출 전후에 트랜잭션 로직을 적용합니다. 해당 메서드가 다른 클래스에서 호출되면 프록시 객체가 메서드 호출을 가로채 트랜잭션을 처리합니다. 하지만 같은 클래스의 다른 메서드 내부에서 호출하면 프록시 객체가 이 내부 호출을 가로챌 수 없으므로 트랜잭션이 적용되지 않습니다.

`MyService` 클래스의 `method1()`에서 `method2()`를 호출하면 `method2()`의 트랜잭션이 적용되지 않습니다.

```java
@Service
public class MyService {

private void method1() {
     method2();
     //......
}
@Transactional
 public void method2() {
     //......
  }
}
```

해결 방법은 같은 클래스 안에서의 자기 호출을 피하거나, Spring AOP 프록시 대신 AspectJ를 사용하는 것입니다.

[issue #2091](https://github.com/Snailclimb/JavaGuide/issues/2091)에서 다음 예시를 보충했습니다.

```java
@Service
public class MyService {

private void method1() {
     // 먼저 @EnableAspectJAutoProxy(exposeProxy = true) 설정이 필요합니다
     ((MyService) AopContext.currentProxy()).method2();
     //......
}
@Transactional
 public void method2() {
     //......
  }
}
```

위 코드는 `exposeProxy`를 활성화한 경우(예: `@EnableAspectJAutoProxy(exposeProxy = true)` 설정)에만 `AopContext.currentProxy()`로 현재 프록시 객체를 얻을 수 있습니다. 이렇게 `method2()`를 호출하면 프록시를 거치므로 트랜잭션 애너테이션이 적용됩니다. 이 방식은 비즈니스 코드가 AOP 컨텍스트에 의존하게 만들기 때문에, 보통은 클래스의 책임을 분리하여 자기 호출을 피하는 방식을 더 권장합니다.

#### `@Transactional` 사용 시 주의사항 정리

- `@Transactional` 메서드의 가시성 제한은 프록시 유형과 Spring 버전에 따라 달라집니다. Spring 6의 클래스 프록시는 기본적으로 `public`, `protected`, package-private 메서드를 지원하고, 인터페이스 프록시는 메서드가 인터페이스에 정의된 `public` 메서드여야 합니다. 이전 버전의 프록시 모드는 보통 `public` 메서드만 지원합니다.
- 같은 클래스 안에서 `@Transactional` 애너테이션이 붙은 메서드를 호출하는 것을 피하세요. 트랜잭션이 적용되지 않습니다.
- `@Transactional`의 `rollbackFor`와 `propagation` 속성을 올바르게 설정하세요. 그렇지 않으면 트랜잭션 롤백이 실패할 수 있습니다.
- `@Transactional` 애너테이션이 붙은 메서드가 속한 클래스는 반드시 Spring이 관리해야 하며, 그렇지 않으면 적용되지 않습니다.
- 하위에서 사용하는 데이터베이스는 반드시 트랜잭션 메커니즘을 지원해야 하며, 그렇지 않으면 적용되지 않습니다.
- ……

## 참고

- [정리] Spring 트랜잭션 관리에서 @Transactional의 매개변수: [http://www.mobabel.net/spring 事务管理中 transactional 的参数/](http://www.mobabel.net/spring事务管理中transactional的参数/)
- Spring 공식 문서: [https://docs.spring.io/spring/docs/4.2.x/spring-framework-reference/html/transaction.html](https://docs.spring.io/spring/docs/4.2.x/spring-framework-reference/html/transaction.html)
- 《Spring5 고급 프로그래밍》
- Spring의 @transactional 사용법을 철저히 파악하기: [https://www.ibm.com/developerworks/cn/java/j-master-spring-transactional-use/index.html](https://www.ibm.com/developerworks/cn/java/j-master-spring-transactional-use/index.html)
- Spring 트랜잭션의 전파 특성: [https://github.com/love-somnus/Spring/wiki/Spring 事务的传播特性](https://github.com/love-somnus/Spring/wiki/Spring事务的传播特性)
- [Spring 트랜잭션 전파 행위 상세](https://segmentfault.com/a/1190000013341344): [https://segmentfault.com/a/1190000013341344](https://segmentfault.com/a/1190000013341344)
- Spring의 프로그래밍 방식 트랜잭션 관리와 선언적 트랜잭션 관리 전면 분석: [https://www.ibm.com/developerworks/cn/education/opensource/os-cn-spring-trans/index.html](https://www.ibm.com/developerworks/cn/education/opensource/os-cn-spring-trans/index.html)

