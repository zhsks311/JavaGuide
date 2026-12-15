---
title: 인증과 인가 기본 개념 상세 설명
description: 인증과 인가의 기본 개념을 상세히 설명하며, Authentication과 Authorization의 차이, Session, Token, OAuth2 등 핵심 지식을 다룹니다.
category: 시스템 설계
tag:
  - 보안
head:
  - - meta
    - name: keywords
      content: 인증,인가,Authentication,Authorization,Session,Token,OAuth2,권한 제어,보안 기초
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/basis-of-authority-certification.md

## 인증(Authentication)과 인가(Authorization)의 차이는 무엇인가요?

대부분의 사람이 혼동하는 문제입니다. 먼저 발음부터 살펴보면, 많은 사람이 이 두 단어의 발음을 헷갈려 하므로 이 두 단어를 어떻게 읽는지, 구체적인 의미가 무엇인지 먼저 찾아보시기를 권합니다.

간단히 말하면 다음과 같습니다.

- **인증(Authentication):** 당신이 누구인지 확인하는 것입니다.
- **인가(Authorization):** 당신이 무엇을 할 권한이 있는지 확인하는 것입니다.

조금 더 공식적으로(장황하게) 설명하면 다음과 같습니다.

- **Authentication(인증)** 은 신원을 증명하는 자격 증명(예: 사용자 이름/사용자 ID와 비밀번호)을 검증하는 것입니다. 이 자격 증명을 통해 시스템은 당신이 당신 본인임을, 즉 시스템에 당신이라는 사용자가 존재함을 알 수 있습니다. 그래서 Authentication을 신원/사용자 검증이라고도 부릅니다.
- **Authorization(인가)** 은 **Authentication(인증)** 이후에 이루어집니다. 인가는 뜻만 봐도 알 수 있듯이 시스템에 접근할 수 있는 권한을 관리합니다. 예를 들어 특정 리소스는 admin처럼 특정 권한을 가진 사람만 접근할 수 있고, 삭제·추가·수정 같은 시스템 리소스 조작도 특정 사람만 할 수 있습니다.

인증:

![인증 로그인](https://oss.javaguide.cn/github/javaguide/system-design/security/authentication-login.png)

인가:

![권한 없음](https://oss.javaguide.cn/github/javaguide/system-design/security/20210604161032412.png)

이 둘은 보통 시스템에서 함께 결합되어 사용되며, 목적은 시스템의 보안을 지키는 것입니다.

## RBAC 모델을 알고 있나요?

시스템 권한 제어에서 가장 많이 사용하는 접근 제어 모델이 **RBAC 모델**입니다.

**RBAC란 무엇일까요?** RBAC는 역할 기반 접근 제어(Role-Based Access Control)입니다. 역할에 권한을 연결하고, 역할을 다시 사용자에게 연결하는 방식의 인가 방법입니다.

간단히 말해 한 사용자는 여러 역할을 가질 수 있고, 각 역할에는 여러 권한을 부여할 수 있어서 "사용자-역할-권한"이라는 인가 모델이 만들어집니다. 이 모델에서 사용자와 역할, 역할과 권한은 각각 다대다 관계를 이룹니다.

![RBAC 권한 모델 개념도](https://oss.javaguide.cn/github/javaguide/system-design/security/design-of-authority-system/rbac.png)

RBAC 권한 모델에서는 권한이 역할과 연결되고, 사용자는 특정 역할을 가진 구성원이 됨으로써 그 역할의 권한을 얻게 되므로 권한 관리가 크게 단순해집니다.

RBAC 권한 모델을 구현하기 위한 일반적인 데이터베이스 테이블 설계는 다음과 같습니다(총 5개 테이블이며, 그중 2개는 테이블 간 관계를 맺기 위한 테이블입니다).

![](https://oss.javaguide.cn/2020-11/%E6%95%B0%E6%8D%AE%E5%BA%93%E8%AE%BE%E8%AE%A1-%E6%9D%83%E9%99%90.png)

이 권한 모델을 사용하면 서로 다른 역할을 만들고, 역할마다 서로 다른 권한 범위(메뉴)를 할당할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/books%E6%9D%83%E9%99%90%E7%AE%A1%E7%90%86%E6%A8%A1%E5%9D%97.png)

일반적으로 시스템의 권한 제어 요구 사항이 엄격하다면 RBAC 모델로 권한 제어를 하는 경우가 많습니다.

## Cookie란 무엇이고 어떤 역할을 하나요?

![](https://oss.javaguide.cn/github/javaguide/system-design/security/cookie-sessionId.png)

`Cookie`와 `Session`은 모두 브라우저 사용자의 신원을 추적하기 위한 세션 방식이지만, 사용 시나리오는 서로 다릅니다.

위키백과는 `Cookie`를 다음과 같이 정의합니다.

> `Cookies`는 일부 웹사이트가 사용자의 신원을 식별하기 위해 사용자의 로컬 단말에 저장하는 데이터(보통 암호화됨)입니다.

간단히 말해 **`Cookie`는 클라이언트에 저장되며, 보통 사용자 정보를 보관하는 데 쓰입니다**.

다음은 `Cookie`의 활용 사례입니다.

1. `Cookie`에 이미 로그인한 사용자 정보를 저장해 두면, 다음에 웹사이트를 방문할 때 페이지가 로그인에 필요한 기본 정보를 자동으로 채워 줄 수 있습니다. 그 밖에도 `Cookie`는 사용자 환경설정, 테마 등 각종 설정 정보를 저장할 수 있습니다.
2. `Cookie`에 `SessionId`나 `Token`을 저장하고, 백엔드로 요청을 보낼 때 `Cookie`를 함께 보내면 백엔드가 `Session`이나 `Token`을 얻을 수 있습니다. HTTP 프로토콜은 무상태이므로 이런 방식으로 사용자의 현재 상태를 기록할 수 있습니다.
3. `Cookie`는 사용자 행동을 기록하고 분석하는 데도 쓸 수 있습니다. 간단한 예로 온라인 쇼핑을 할 때 HTTP 프로토콜은 상태가 없으므로, 서버가 사용자가 어떤 페이지에 머물렀는지, 어떤 상품을 봤는지 알고 싶다면 이 정보를 `Cookie`에 저장하는 방법을 흔히 사용합니다.
4. ……

## 프로젝트에서 Cookie는 어떻게 사용하나요?

여기서는 Spring Boot 프로젝트를 예로 들겠습니다.

**1) `Cookie`를 설정해 클라이언트에 반환**

```java
@GetMapping("/change-username")
public String setCookie(HttpServletResponse response) {
    // cookie 생성
    Cookie cookie = new Cookie("username", "Jovan");
    // cookie 만료 시간 설정
    cookie.setMaxAge(7 * 24 * 60 * 60); // expires in 7 days
    // response에 추가
    response.addCookie(cookie);

    return "Username is changed!";
}
```

**2) Spring 프레임워크가 제공하는 `@CookieValue` 애너테이션으로 특정 cookie 값 가져오기**

```java
@GetMapping("/")
public String readCookie(@CookieValue(value = "username", defaultValue = "Atta") String username) {
    return "Hey! My username is " + username;
}
```

**3) 모든 `Cookie` 값 읽기**

```java
@GetMapping("/all-cookies")
public String readAllCookies(HttpServletRequest request) {

    Cookie[] cookies = request.getCookies();
    if (cookies != null) {
        return Arrays.stream(cookies)
                .map(c -> c.getName() + "=" + c.getValue()).collect(Collectors.joining(", "));
    }

    return "No cookies";
}
```

Spring Boot에서 `Cookie`를 사용하는 방법에 대한 더 자세한 내용은 다음 글을 참고하세요: [How to use cookies in Spring Boot](https://attacomsian.com/blog/cookies-spring-boot).

## Cookie와 Session은 어떻게 다른가요?

**`Session`의 주된 역할은 서버 측에서 사용자의 상태를 기록하는 것입니다.** 대표적인 시나리오가 장바구니입니다. 상품을 장바구니에 담을 때 HTTP 프로토콜은 무상태이므로 시스템은 어떤 사용자가 조작했는지 알 수 없습니다. 서버가 특정 사용자에게 전용 `Session`을 만들어 주면 그 사용자를 식별하고 추적할 수 있습니다.

`Cookie` 데이터는 클라이언트(브라우저)에 저장되고, `Session` 데이터는 서버에 저장됩니다. 상대적으로 `Session`의 보안성이 더 높습니다. `Cookie`를 사용한다면 민감한 정보는 `Cookie`에 쓰지 말고, 가능하다면 `Cookie` 정보를 암호화해 두었다가 사용할 때 서버에서 복호화하는 것이 좋습니다.

**그렇다면 `Session`으로 신원 검증은 어떻게 할까요?**

## Session-Cookie 방식으로 신원을 검증하려면 어떻게 하나요?

많은 경우 `SessionID`로 특정 사용자를 식별하며, `SessionID`는 보통 Redis에 저장합니다. 예를 들면 다음과 같습니다.

1. 사용자가 시스템에 로그인하는 데 성공하면 `SessionID`가 담긴 `Cookie`를 클라이언트에 반환합니다.
2. 사용자가 백엔드에 요청을 보낼 때 `SessionID`를 함께 보내므로, 백엔드는 당신의 신원 상태를 알 수 있습니다.

이 인증 방식의 더 자세한 과정은 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/security/session-cookie-authentication-process.png)

1. 사용자가 로그인을 위해 서버에 사용자 이름, 비밀번호, 인증 코드를 보냅니다.
2. 서버는 검증을 통과하면 이 사용자 전용 Session 객체(서버의 메모리 공간으로, 장바구니나 로그인 정보 같은 사용자의 상태 데이터를 저장한다고 이해하면 됩니다)를 만들어 저장하고, 이 Session에 고유한 `SessionID`를 할당합니다.
3. 서버는 HTTP 응답 헤더의 `Set-Cookie` 지시자로 이 `SessionID`를 사용자의 브라우저에 보냅니다.
4. 브라우저는 `SessionID`를 받으면 Cookie 형태로 로컬에 저장합니다. 사용자가 로그인 상태를 유지하는 동안, 이 서버에 요청을 보낼 때마다 브라우저가 `SessionID`가 담긴 Cookie를 자동으로 함께 보냅니다.
5. 서버는 요청을 받으면 Cookie에서 `SessionID`를 꺼내 이전에 저장해 둔 Session 객체를 찾고, 이를 통해 어떤 사용자인지, 그리고 그 사용자의 이전 상태가 어땠는지 알게 됩니다.

Session을 사용할 때는 다음 사항에 유의해야 합니다.

- **클라이언트 Cookie 지원**: Session에 의존하는 핵심 기능은 사용자 브라우저에서 Cookie가 활성화되어 있는지 확인해야 합니다.
- **Session 만료 관리**: Session 만료 시간을 합리적으로 설정해 보안성과 사용자 경험의 균형을 맞춥니다.
- **Session ID 보안**: `SessionID`가 담긴 Cookie에 `HttpOnly` 플래그를 설정하면 클라이언트 스크립트(예: JavaScript)의 탈취를 막을 수 있고, Secure 플래그를 설정하면 `SessionID`가 HTTPS 연결에서만 전송되도록 보장해 보안성을 높일 수 있습니다.

또한 Spring Session은 여러 애플리케이션이나 인스턴스에 걸쳐 사용자 세션 정보를 관리하는 메커니즘을 제공합니다. 자세히 알고 싶다면 다음의 좋은 글들을 참고하세요.

- [Getting Started with Spring Session](https://codeboje.de/spring-Session-tutorial/)
- [Guide to Spring Session](https://www.baeldung.com/spring-Session)
- [Sticky Sessions with Spring Session & Redis](https://medium.com/@gvnix/sticky-Sessions-with-spring-Session-redis-bdc6f7438cc3)

## 다중 서버 노드 환경에서 Session-Cookie 방식은 어떻게 하나요?

Session-Cookie 방식은 단일 애플리케이션 환경에서는 매우 좋은 인증 방식입니다. 하지만 서버가 수평 확장되어 여러 노드가 되면 Session-Cookie 방식은 어려움에 부딪힙니다.

예를 들어 동일한 서비스 A, B를 두 대 배포했다고 가정합니다. 사용자가 처음 로그인할 때 Nginx가 로드 밸런싱 메커니즘으로 사용자 요청을 A 서버로 전달했다면 사용자의 Session 정보는 A 서버에 저장됩니다. 그런데 사용자가 두 번째로 접근할 때 Nginx가 요청을 B 서버로 라우팅하면, B 서버에는 사용자의 Session 정보가 없으므로 사용자는 다시 로그인해야 합니다.

**이런 상황을 피하려면 어떻게 해야 할까요?**

참고할 만한 방안이 몇 가지 있습니다.

1. 특정 사용자의 모든 요청을 특정 해시 전략으로 같은 서버에 할당해 처리합니다. 이 경우 각 서버는 일부 사용자의 Session 정보를 저장하게 됩니다. 서버가 다운되면 그 서버에 저장된 모든 Session 정보가 완전히 사라집니다.
2. 각 서버가 저장하는 Session 정보를 서로 동기화합니다. 즉 모든 서버가 전체 Session 정보를 저장합니다. 한 서버의 Session 정보가 바뀔 때마다 다른 서버로 동기화합니다. 이 방안은 비용이 너무 크고, 노드가 많아질수록 동기화 비용도 더 커집니다.
3. 모든 서버가 접근할 수 있는 별도의 데이터 노드(예: 캐시)를 두고 Session 정보를 저장합니다. 고가용성을 보장하려면 이 데이터 노드가 단일 장애 지점(SPOF)이 되지 않도록 해야 합니다.
4. Spring Session은 여러 서버 간에 세션을 관리하는 프로젝트입니다. Redis, MongoDB 등 다양한 백엔드 저장소와 연동해 분산 세션 관리를 구현할 수 있습니다. Spring Session을 사용하면 세션 데이터를 공유되는 외부 저장소에 보관해 서버 간 세션 동기화와 공유를 구현할 수 있습니다.

## Cookie가 없으면 Session을 사용할 수 없나요?

이것은 전형적인 면접 질문입니다!

보통은 `Cookie`로 `SessionID`를 저장합니다. `Cookie`로 `SessionID`를 저장하는 방식을 사용하는 경우, 클라이언트가 `Cookie`를 비활성화하면 `Session`이 정상적으로 동작하지 않습니다.

하지만 서버 측 Session이 반드시 Cookie를 사용해야 한다는 뜻은 아닙니다. 브라우저가 아닌 클라이언트는 명확히 약속한 요청 헤더로 세션 자격 증명을 보낼 수 있습니다. 다만 `SessionID`를 URL에 넣어서는 안 됩니다. 암호화하더라도 그 값은 그대로 사용할 수 있는 신원 자격 증명이므로, 브라우저 기록, 접근 로그, 모니터링 시스템, Referer로 유출될 수 있습니다. URL 재작성은 어쩔 수 없이 호환해야 하는 레거시 환경에만 적합하며, 새 시스템의 로그인 방식으로 사용해서는 안 됩니다.

## Cookie 기반 인증에서 CSRF에 더 주의해야 하는 이유는 무엇인가요?

**CSRF(Cross Site Request Forgery)** 는 보통 **크로스 사이트 요청 위조**로 번역합니다. 그렇다면 **크로스 사이트 요청 위조**란 무엇일까요? 간단히 말해 당신의 신원으로 당신에게 불리한 요청을 보내는 것입니다. 간단한 예를 들어 보겠습니다.

샤오좡은 어느 인터넷 뱅킹에 로그인한 상태에서 인터넷 뱅킹 게시판에 들어갔고, 한 게시글 아래에서 "과학적 재테크, 연 수익률 1만 위안 이상"이라고 적힌 링크를 봤습니다. 호기심에 링크를 클릭했는데 계좌에서 10000위안이 사라졌습니다. 어떻게 된 일일까요? 해커가 링크에 요청을 숨겨 두었고, 이 요청이 샤오좡의 신원을 그대로 이용해 은행에 송금 요청을 보낸 것입니다. 즉 당신의 Cookie를 통해 은행에 요청을 보낸 셈입니다.

```html
<a href="http://www.mybank.com/Transfer?bankId=11&money=10000"
  >과학적 재테크, 연 수익률 1만 위안 이상</a
>
```

앞에서도 언급했듯이 `Session` 인증을 할 때 보통 `Cookie`에 `SessionId`를 저장합니다. 브라우저는 로그인한 뒤 Cookie 적용 범위에 해당하는 요청에 이를 자동으로 첨부하고, 서버는 `SessionId`로 사용자를 식별합니다. 공격자가 `SessionId`를 직접 탈취하면 세션 하이재킹이 발생합니다. 반면 CSRF는 보통 공격자가 Cookie를 읽을 필요가 없으며, 브라우저가 Cookie를 자동으로 보내는 특성을 이용합니다.

`Session` 인증에서 `Cookie` 안의 `SessionId`는 브라우저가 서버로 보내는데, 이 특성을 이용해 공격자는 사용자가 공격 링크를 실수로 클릭하게 만들어 공격 효과를 달성할 수 있습니다.

클라이언트가 Token을 Bearer Token으로 사용해 `Authorization` Header에 명시적으로 넣어 보낸다면, 브라우저는 Cookie처럼 이를 크로스 사이트 요청에 자동으로 첨부하지 않으므로 전통적인 CSRF 위험을 낮출 수 있습니다. 여기서 효과를 내는 것은 자격 증명을 실어 보내는 방식이지 Token이나 JWT라는 형식 자체가 아닙니다.

그렇다고 Token을 기본적으로 `localStorage`나 `sessionStorage`에 저장해서는 안 됩니다. 같은 출처 페이지의 악성 스크립트는 Web Storage를 읽을 수 있으므로, XSS 취약점 하나로 Token이 직접 유출될 수 있습니다. 브라우저 애플리케이션은 상황에 따라 Backend For Frontend(BFF)를 선택하거나, `HttpOnly`, `Secure`, 적절한 `SameSite` 속성을 설정한 Cookie를 사용할 수 있습니다. Cookie를 사용할 때는 CSRF Token, `Origin`/`Referer` 검증 같은 메커니즘도 함께 적용해야 합니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/security/20210615161108272.png)

주의할 점은 `Cookie`든 `Token`이든 인증 메커니즘 자체로는 **크로스 사이트 스크립팅(Cross Site Scripting) 공격, 즉 XSS**를 막을 수 없다는 것입니다. `HttpOnly`는 스크립트가 Cookie를 직접 읽을 위험을 줄여 주지만, XSS는 여전히 사용자 신원으로 요청을 보낼 수 있습니다. 따라서 올바른 출력 인코딩, 필요한 경우의 HTML 정제, CSP 같은 심층 방어가 필요합니다.

> 크로스 사이트 스크립팅(Cross Site Scripting)의 약어는 CSS이지만, 이는 Cascading Style Sheets(CSS)의 약어와 혼동됩니다. 그래서 크로스 사이트 스크립팅 공격을 XSS로 줄여 쓰는 사람들이 있습니다.

XSS에서 공격자는 다양한 방법으로 다른 사용자의 페이지에 악성 코드를 주입합니다. 그러면 스크립트를 통해 `Cookie` 같은 정보를 훔칠 수 있습니다.

추천 글: [CSRF 공격을 어떻게 막을까요? - 메이퇀 기술팀](https://tech.meituan.com/2018/10/11/fe-security-csrf.html) (중국어 글)

보안 실무는 다음도 참고할 수 있습니다.

- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP Cross-Site Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

## JWT란 무엇인가요? JWT는 어떤 부분으로 구성되나요?

[JWT 기본 개념 상세 설명](system-design--security--jwt-intro.md)

## JWT로 신원 검증은 어떻게 하나요? JWT가 변조되는 것을 어떻게 막나요?

[JWT 기본 개념 상세 설명](system-design--security--jwt-intro.md)

## SSO란 무엇인가요?

SSO(Single Sign On), 즉 싱글 사인온은 사용자가 여러 하위 시스템 중 하나에 로그인하면 그와 관련된 다른 시스템에도 접근할 권한을 얻는 것을 말합니다. 예를 들어 징둥 금융에 로그인하면 징둥의 징둥 슈퍼마켓, 징둥 인터내셔널, 징둥 신선식품 같은 하위 시스템에도 동시에 로그인됩니다.

![SSO 개념도](https://oss.javaguide.cn/github/javaguide/system-design/security/sso.png)

## SSO의 장점은 무엇인가요?

- **사용자 관점**: 한 번 로그인하면 여러 번 사용할 수 있고, 여러 세트의 사용자 이름과 비밀번호를 기억할 필요가 없어 편리합니다.
- **시스템 관리자 관점**: 관리자는 통합 계정 센터 하나만 잘 관리하면 되므로 편리합니다.
- **신규 시스템 개발 관점**: 신규 시스템을 개발할 때 통합 계정 센터에 바로 연동하면 되므로 개발 과정이 단순해지고 시간이 절약됩니다.

## SSO 시스템은 어떻게 설계하고 구현하나요?

[SSO 싱글 사인온 상세 설명](system-design--security--sso-intro.md)

## OAuth 2.0이란 무엇인가요?

OAuth는 업계 표준 인가 프로토콜로, 주로 서드파티 애플리케이션에 제한된 권한을 부여하는 데 사용합니다. OAuth 2.0은 OAuth 1.0을 완전히 새로 설계한 것으로, 더 빠르고 구현하기 쉬우며 OAuth 1.0은 이미 폐기되었습니다. 자세한 내용은 [rfc6749](https://tools.ietf.org/html/rfc6749)를 참고하세요.

사실 OAuth는 하나의 인가 메커니즘이며, 최종 목적은 서드파티 애플리케이션에 유효 기간이 있는 토큰(Token)을 발급해 서드파티 애플리케이션이 이 토큰으로 관련 리소스를 얻을 수 있게 하는 것입니다.

OAuth 2.0이 비교적 자주 쓰이는 시나리오는 서드파티 로그인입니다. 웹사이트에 서드파티 로그인을 연동했다면 보통 OAuth 2.0 프로토콜을 사용한 것입니다.

또한 요즘 OAuth 2.0은 결제 시나리오(위챗페이, 알리페이)와 오픈 플랫폼(위챗 오픈 플랫폼, 알리바바 오픈 플랫폼 등)에서도 흔히 볼 수 있습니다.

아래 그림은 [Slack OAuth 2.0 서드파티 로그인](https://api.slack.com/legacy/oauth)의 개념도입니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/security/20210615151716340.png)

**추천 글:**

- [OAuth 2.0에 대한 간단한 설명](http://www.ruanyifeng.com/blog/2019/04/oauth_design.html) (중국어 글)
- [10분 만에 이해하는 OAuth 2.0 프로토콜](https://deepzz.com/post/what-is-oauth2-protocol.html) (중국어 글)
- [OAuth 2.0의 네 가지 방식](http://www.ruanyifeng.com/blog/2019/04/oauth-grant-types.html) (중국어 글)
- [GitHub OAuth 서드파티 로그인 예제 튜토리얼](http://www.ruanyifeng.com/blog/2019/04/github-oauth.html) (중국어 글)

## 참고

- JWT로 session 관리를 대체하지 마세요(상): Token, JWT, OAuth, SAML, SSO 전체 이해하기 (중국어 글)：<https://zhuanlan.zhihu.com/p/38942172>
- Introduction to JSON Web Tokens：<https://jwt.io/introduction>
- JSON Web Token Claims：<https://auth0.com/docs/secure/tokens/json-web-tokens/json-web-token-claims>
