---
title: 코드 네이밍 가이드
description: 코드 네이밍 규약 가이드로, 변수, 메서드, 클래스의 네이밍 원칙과 요령을 다루며 코드의 가독성과 유지보수성을 높입니다.
category: 코드 품질
head:
  - - meta
    - name: keywords
      content: 코드 네이밍,네이밍 규약,변수 네이밍,함수 네이밍,클래스 네이밍,가독성,코드 품질,Code Review
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/basis/naming.md

저는 막 일을 시작했을 무렵, 프로젝트 Code Review 때 변수 네이밍이 규약에 맞지 않는다는 이유로 자주 "디스(diss)"를 당했던 기억이 있습니다!

이유를 따져 보면 그때는 경험이 부족했고, 대학 시절에 프로젝트를 할 때는 이런 문제에 별로 신경 쓰지 않고 기능만 구현하면 된다고 생각했기 때문입니다.

하지만 실무는 다릅니다. 코드의 가독성과 유지보수성을 위해 프로젝트 팀은 코드 품질에 대한 요구 수준이 상당히 높습니다!

얼마 전 프로젝트 팀에 새로 온 인턴도 Code Review에서 변수 네이밍이 규약에 맞지 않는다는 이유로 자주 "디스"를 당했는데, 그걸 보니 제가 회사에 와서 처음 코드를 짜던 시절이 떠올랐습니다.

그래서 변수 네이밍 규약에 관한 이 글을 간단히 써 보았고, 같은 고민을 하는 분들께 조금이나마 도움이 되었으면 합니다.

사실 프로그래밍을 하다 보면 우리를 골치 아프게 하는 일이 너무나 많습니다. 예를 들면 네이밍, 다른 사람의 코드 유지보수, 테스트 작성, 다른 사람과의 소통 등입니다.

예전에 Quora에서 5,000명 가까운 프로그래머가 투표해 뽑은 가장 어려운 일이 바로 "네이밍"이었다고 합니다.

유명한 『리팩터링』의 저자 마틴 파울러(Martin Fowler)는 [TwoHardThings](https://martinfowler.com/bliki/TwoHardThings.html)라는 글에서 CS 분야에는 가장 어려운 일이 두 가지 있다고 언급했습니다. 하나는 **캐시 무효화**이고, 다른 하나는 **프로그램 네이밍**입니다.

![](https://oss.javaguide.cn/java-guide-blog/marting-naming.png)

이 말은 사실 마틴 파울러가 다른 사람의 말을 인용한 것이고, 비슷한 표현도 많습니다. 예를 들어 분산 시스템 분야에는 가장 어려운 일이 두 가지 있다고 합니다. 하나는 **메시지 순서 보장**이고, 다른 하나는 **정확히 한 번(exactly-once) 전달**입니다.

![](https://oss.javaguide.cn/java-guide-blog/20210629104844645.png)

오늘은 "**네이밍**"만 따로 떼어 이야기해 보겠습니다!

이 글은 제가 이전에 올린 [『코딩 5분, 네이밍 2시간? 역대 가장 완전한 Java 네이밍 규약 참고서!』](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247486449&idx=1&sn=c3b502529ff991c7180281bcc22877af&chksm=cea2443af9d5cd2c1c87049ed15ccf6f88275419c7dbe542406166a703b27d0f3ecf2af901f8&token=999884676&lang=zh_CN#rd)(중국어 글)와 함께 읽으면 효과가 더 좋습니다!

## 왜 네이밍을 중요하게 여겨야 할까?

먼저 프로그래밍에서 네이밍이라는 행위를 왜 중요하게 여겨야 하는지, 우리의 코딩 작업에 어떤 의미가 있는지 알아야 합니다.

**네이밍이 왜 중요할까요?** **좋은 이름은 곧 주석이기 때문입니다. 다른 사람이 이름만 보고도 변수, 메서드, 클래스가 무엇을 하는 것인지 알 수 있습니다!**

간단히 말해 **다른 사람이 이름만 보고 코드가 표현하려는 의미를 알 수 있다**는 것입니다(다만 그 사람도 기본적인 영어 지식이 있고 프로그래밍에서 흔한 단어에 익숙해야 합니다).

네이밍의 중요성을 간단한 예로 설명해 보겠습니다.

『Clean Code』는 다음과 같이 분명히 밝힙니다.

> **좋은 코드는 그 자체가 주석입니다. 불필요한 주석을 줄이도록 코드를 최대한 규범에 맞고 아름답게 다듬어야 합니다.**
>
> **프로그래밍 언어의 표현력이 충분하다면 주석은 필요 없으며, 가능한 한 코드로 설명해야 합니다.**
>
> 예를 들면 다음과 같습니다.
>
> 아래의 복잡한 주석을 없애고, 주석이 말하는 것과 같은 일을 하는 함수를 하나 만들기만 하면 됩니다.
>
> ```java
> // check to see if the employee is eligible for full benefits
> if ((employee.flags & HOURLY_FLAG) && (employee.age > 65))
> ```
>
> 다음과 같이 바꿉니다.
>
> ```java
> if (employee.isEligibleForFullBenefits())
> ```

## 자주 쓰는 네이밍 규칙과 적용 상황

여기서는 가장 흔한 3가지 네이밍 규약만 소개합니다.

### 카멜 케이스(CamelCase)

카멜 케이스는 우리가 가장 흔히 접하는 방식으로, 대소문자를 섞은 형식으로 각 단어를 구분하며 단어 사이에 공백이나 연결 문자를 쓰지 않는 네이밍 방식입니다.

#### 어퍼 카멜 케이스(UpperCamelCase)

**클래스 이름에는 어퍼 카멜 케이스(UpperCamelCase)를 사용해야 합니다.**

좋은 예:

```java
ServiceDiscovery、ServiceInstance、LruCacheFactory
```

나쁜 예:

```java
serviceDiscovery、Serviceinstance、LRUCacheFactory
```

#### 로어 카멜 케이스(lowerCamelCase)

**메서드 이름, 파라미터 이름, 멤버 변수, 지역 변수에는 로어 카멜 케이스(lowerCamelCase)를 사용해야 합니다.**

좋은 예:

```java
getUserInfo()
createCustomThreadPool()
setNameFormat(String nameFormat)
UserService userService;
```

나쁜 예:

```java
GetUserInfo()、CreateCustomThreadPool()、setNameFormat(String NameFormat)
UserService user_service;
```

### 스네이크 케이스(snake_case)

**테스트 메서드 이름은 팀 약속에 따라 스네이크 케이스(snake_case)를 사용할 수 있고, 상수와 enum 상수에는 보통 대문자 스네이크 케이스를 사용합니다.**

스네이크 케이스에서는 각 단어를 밑줄 "\_"로 연결합니다. 예를 들어 `should_get_200_status_code_when_request_is_valid`, `CLIENT_CONNECT_SERVER_FAILURE` 같은 것입니다.

스네이크 케이스의 장점은 이름에 필요한 단어가 많을 때 드러납니다. 위의 이름을 로어 카멜 케이스로 바꿔 보면 "shouldGet200StatusCodeWhenRequestIsValid"가 됩니다.

어떤가요? 스네이크 케이스(snake_case)를 쓴 것에 비해 읽기가 좀 불편하지 않나요?

좋은 예:

```java
@Test
void should_get_200_status_code_when_request_is_valid() {
  ......
}
```

또 다른 흔한 작성 방식:

```java
@Test
void shouldGet200StatusCodeWhenRequestIsValid() {
  ......
}
```

### 케밥 케이스(kebab-case)

케밥 케이스에서는 각 단어를 연결 기호 "-"로 연결합니다. 예를 들어 `dubbo-registry`입니다.

프로젝트 폴더 이름에는 케밥 케이스(kebab-case)를 사용하길 권장합니다. 예를 들어 dubbo 프로젝트의 각 모듈 이름은 다음과 같습니다.

![](https://oss.javaguide.cn/java-guide-blog/dubbo-naming.png)

## 일반적인 네이밍 규약

### Java 언어 기본 네이밍 규약

**1. 클래스 이름은 어퍼 카멜 케이스(UpperCamelCase) 스타일을 사용해야 합니다. 메서드 이름, 파라미터 이름, 멤버 변수, 지역 변수는 로어 카멜 케이스(lowerCamelCase)를 사용해야 합니다.**

**2. 테스트 메서드에는 유일하게 올바른 네이밍 방식이 없으며, 팀 약속에 따라 스네이크 케이스(snake_case)를 사용할 수 있습니다.** 예: `should_get_200_status_code_when_request_is_valid`. 상수와 enum 상수에는 보통 대문자 스네이크 케이스를 사용합니다. 예: `CLIENT_CONNECT_SERVER_FAILURE`. enum 타입 자체는 여전히 어퍼 카멜 케이스를 사용합니다.

**3. 프로젝트 폴더 이름에는 케밥 케이스(kebab-case)를 사용합니다. 예: `dubbo-registry`.**

**4. 패키지 이름은 모두 소문자로 통일하고, 가급적 단일 명사를 패키지 이름으로 쓰며, 각 단어는 "." 구분자로 연결하고 모든 단어는 단수형이어야 합니다.**

좋은 예: `org.apache.dubbo.common.threadlocal`

나쁜 예: ~~`org.apache_dubbo.Common.threadLocals`~~

**5. 추상 클래스 이름은 Abstract로 시작합니다.**

```java
//원격 전송 부분을 추상화한 추상 클래스(출처: Dubbo 소스 코드)
public abstract class AbstractClient extends AbstractEndpoint implements Client {

}
```

**6. 예외 클래스 이름은 Exception으로 끝납니다.**

```java
//사용자 정의 NoSuchMethodException(출처: Dubbo 소스 코드)
public class NoSuchMethodException extends RuntimeException {
    private static final long serialVersionUID = -2725364246023268766L;

    public NoSuchMethodException() {
        super();
    }

    public NoSuchMethodException(String msg) {
        super(msg);
    }
}
```

**7. 테스트 클래스 이름은 테스트 대상 클래스의 이름으로 시작하고 Test로 끝납니다.**

```java
//AnnotationUtils 클래스를 위해 작성한 테스트 클래스(출처: Dubbo 소스 코드)
public class AnnotationUtilsTest {
  ......
}
```

POJO 클래스의 boolean 타입 필드에 `is` 접두사를 쓸지는 접근자 생성 규칙과 직렬화 프레임워크를 함께 고려해 판단해야 합니다. 보통 기본 타입 필드는 `active`로 이름 짓고 `isActive()`를 제공하며, 래퍼 타입 `Boolean` 필드는 `active`로 이름 짓고 `getActive()`를 제공할 수 있습니다. 프레임워크가 추론한 결과가 기대와 다르다면 명시적인 접근자나 직렬화 애너테이션으로 프로퍼티 이름을 고정할 수 있습니다.

모듈, 인터페이스, 클래스, 메서드에 디자인 패턴을 사용했다면 이름에 구체적인 패턴이 드러나야 합니다.

### 네이밍 가독성 규약

**1. 이름을 더 이해하기 쉽고 읽기 쉽게 만들기 위해, 널리 인정되어 그렇게 줄여 쓸 수 있는 단어가 아니라면 단어를 축약/약어로 쓰지 마세요. 예를 들어 `CustomThreadFactory`를 ~~`CustomTF`~~ 로 써서는 안 됩니다.**

**2. 이름은 함수처럼 짧게 만들려고 애쓸 필요가 없으며, 가독성이 좋은 이름이 짧은 이름보다 우선합니다. 가독성이 좋은 이름은 조금 길어지더라도 그렇습니다.** 이는 위의 1번과 대응됩니다.

**3. 의미 없는 이름은 피하세요. 지은 이름은 하나하나 의미를 나타낼 수 있어야 합니다.**

좋은 예: `UserService userService;` `int userCount`;

나쁜 예: ~~`UserService service`~~ ~~`int count`~~

**4. 이름이 너무 길어지는 것을 피하세요(50자 이내가 가장 좋습니다). 너무 긴 이름은 읽기 어렵고 보기에도 좋지 않습니다.**

**5. 병음(Pinyin)을 쓰지 말고, 중국어는 더더욱 쓰지 마세요.** 다만 alibaba, wuhan, taobao처럼 국제적으로 통용되는 명사는 영어로 취급해도 됩니다.

좋은 예: discount

나쁜 예: ~~dazhe~~

## Codelf: 변수 네이밍의 만능 도구?

이것은 중국 개발자가 만든 사이트로, 인터넷에서 많은 사람이 "변수 네이밍 만능 도구"라고 부르지만 저는 며칠 직접 써 보니 그다지 좋지는 않았습니다. 여러분도 직접 체험해 보고 스스로 판단해 보세요.

Codelf는 온라인 사이트 버전을 제공하며 주소는 [https://unbug.github.io/codelf/](https://unbug.github.io/codelf/) 입니다. 구체적인 사용 모습은 다음과 같습니다.

저는 Java 프로그래밍 언어를 선택하고 "직렬화"라는 키워드를 검색했더니, 직렬화와 관련된 많은 이름이 반환되었습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/basis/pictures/Codelf.png)

또한 Codelf는 VS code 플러그인도 제공합니다. 이 평가를 보면 많은 사람이 이 네이밍 도구를 꽤 좋아하는 듯합니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/basis/pictures/vscode-codelf.png)

## 함께 읽으면 좋은 자료

1. 『알리바바 Java 개발 매뉴얼』(중국어 도서)
2. 『Clean Code』
3. Google Java 코드 가이드: <https://google.github.io/styleguide/javaguide.html>
4. 코딩 5분, 네이밍 2시간과 작별하자! 역대 가장 완전한 Java 네이밍 규약 참고서(중국어 글): <https://www.cnblogs.com/liqiangchn/p/12000361.html>

## 정리

훌륭한 프로그래머라면 코드가 뜻을 드러내는 것이 중요하다는 점을 모두 알고 있을 것입니다. 고품질 코드를 작성하고 싶다면 좋은 네이밍이 첫걸음입니다!

좋은 네이밍은 다른 사람(자기 자신 포함)이 코드를 이해하는 데 큰 도움이 됩니다! 코드가 이해하기 쉬울수록 유지보수성이 높아지고, 이는 곁으로도 코드 설계가 그만큼 좋다는 것을 말해 줍니다.

일상적인 코딩에서는 클래스 이름에는 어퍼 카멜 케이스를 사용하고, 병음을 쓰지 말며, 중국어는 더더욱 쓰지 말라는 것 등 흔한 네이밍 규약을 반드시 기억해야 합니다.

또한 중국 개발자가 만든 Codelf라는 사이트는 많은 사람에게 "변수 네이밍 만능 도구"라고 불립니다. 네이밍 때문에 머리가 아플 때 위에서 제시한 몇 가지 네이밍 예시를 참고해 볼 수 있습니다.

마지막으로, 모두가 더 이상 네이밍 때문에 고민하지 않기를 바랍니다!
