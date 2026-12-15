---
title: J2EE 기초 지식
description: J2EE 기초 지식을 자세히 설명하며, Servlet 생명주기, 요청 포워드와 리다이렉트, Session과 Cookie 메커니즘 등 Java Web의 핵심 개념을 다룹니다.
category: 시스템 설계
head:
  - - meta
    - name: keywords
      content: J2EE,Java Web,Servlet,JSP,HTTP 요청 응답,Servlet 생명주기,Session,Cookie
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/J2EE%E5%9F%BA%E7%A1%80%E7%9F%A5%E8%AF%86.md

## Servlet 정리

> 참고: J2EE는 과거의 명칭이며 이후 Java EE로 바뀌었고, 현재 규격 이름은 Jakarta EE입니다. 이 글은 주로 전통적인 Servlet/JSP 프로그래밍 모델을 소개합니다.

Java Web 프로그램에서 **Servlet**은 주로 사용자 요청 `HttpServletRequest`를 받아 `doGet()`, `doPost()` 등의 메서드에서 처리하고 `HttpServletResponse`로 응답을 반환합니다. Servlet에는 초기화 파라미터를 설정해 Servlet 내부에서 사용할 수 있습니다. 비분산 환경에서 Servlet 컨테이너는 보통 **Servlet 선언 하나당** 인스턴스 하나를 사용하며, 같은 Servlet 클래스에 선언이 여러 개 있으면 인스턴스가 여러 개일 수도 있습니다. 컨테이너는 초기화 시 `init()`을 호출하고, 인스턴스가 서비스에서 빠질 때 `destroy()`를 호출합니다. Servlet은 `@WebServlet`, `web.xml` 또는 프로그래밍 방식 API로 선언할 수 있으며, Servlet 선언 하나를 여러 URL에 매핑할 수도 있습니다. 컨테이너는 여러 스레드가 같은 인스턴스의 `service()` 메서드를 동시에 실행하게 할 수 있으므로, 요청마다 달라지는 가변 상태를 인스턴스 필드에 저장해서는 안 됩니다.

## Servlet과 CGI의 차이를 설명해 보세요

### CGI의 단점

1. 요청마다 CGI 프로그램을 실행하는 시스템 프로세스를 하나씩 시작해야 합니다. 요청이 빈번하면 큰 오버헤드가 생깁니다.

2. 요청마다 CGI 프로그램을 로드하고 실행해야 하므로 큰 오버헤드가 생깁니다.

3. 네트워크 프로토콜을 처리하는 코드와 인코딩 코드를 반복해서 작성해야 하는데, 이런 작업은 매우 시간이 많이 듭니다.

### Servlet의 장점

1. 운영체제 프로세스 하나를 시작하고 JVM 하나를 로드하기만 하면 되므로 시스템 오버헤드가 크게 줄어듭니다.

2. 여러 요청이 같은 처리를 해야 할 때 클래스를 하나만 로드하면 되므로 오버헤드가 크게 줄어듭니다.

3. 동적으로 로드되는 모든 클래스가 네트워크 프로토콜과 요청 디코딩을 공유할 수 있어 작업량이 크게 줄어듭니다.

4. Servlet은 Web 서버와 직접 상호작용할 수 있지만 일반 CGI 프로그램은 그럴 수 없습니다. Servlet은 여러 프로그램 사이에서 데이터를 공유할 수도 있어 데이터베이스 커넥션 풀 같은 기능을 쉽게 구현할 수 있습니다.

보충: Sun Microsystems는 1996년에 Servlet 기술을 CGI와 경쟁하기 위해 발표했습니다. Servlet은 특수한 Java 프로그램이며, Java 기반 Web 애플리케이션은 보통 하나 이상의 Servlet 클래스를 포함합니다. Servlet은 스스로 생성되어 실행될 수 없고 Servlet 컨테이너 안에서 실행되며, 컨테이너가 사용자의 요청을 Servlet 프로그램에 전달하고 Servlet의 응답을 사용자에게 돌려줍니다. 보통 Servlet 하나는 하나 이상의 JSP 페이지와 연결됩니다. 과거에 CGI는 성능 오버헤드 문제로 자주 비판받았지만, Fast CGI가 CGI의 효율 문제를 이미 오래전에 해결했습니다. 따라서 면접에서 CGI를 함부로 깎아내릴 필요는 없습니다. 사실 여러분이 아는 많은 웹사이트가 CGI 기술을 사용합니다.

참고: 『javaweb 통합 개발 왕자귀래』 P7 (중국어 도서)

## Servlet 인터페이스의 메서드와 Servlet 생명주기 파헤치기

Servlet 인터페이스는 5개의 메서드를 정의하며, 그중 **앞의 세 메서드가 Servlet 생명주기와 관련**됩니다.

- `void init(ServletConfig config) throws ServletException`
- `void service(ServletRequest req, ServletResponse resp) throws ServletException, java.io.IOException`
- `void destroy()`
- `java.lang.String getServletInfo()`
- `ServletConfig getServletConfig()`

**생명주기:** **Web 컨테이너가 Servlet을 로드하고 인스턴스화하면 Servlet 생명주기가 시작되며**, 컨테이너가 **init() 메서드**를 실행해 Servlet을 초기화합니다. 요청이 도착하면 Servlet의 **service() 메서드**를 호출하고, service() 메서드는 필요에 따라 요청에 대응하는 **doGet 또는 doPost** 등의 메서드를 호출합니다. 서버가 종료되거나 프로젝트가 언로드될 때 서버는 Servlet 인스턴스를 소멸시키며, 이때 Servlet의 **destroy() 메서드**가 호출됩니다. **init 메서드와 destroy 메서드는 한 번만 실행되고, service 메서드는 클라이언트가 Servlet을 요청할 때마다 실행됩니다.** Servlet에서는 초기화와 소멸이 필요한 리소스를 사용할 때가 있으므로, 리소스 초기화 코드는 init 메서드에, 리소스 소멸 코드는 destroy 메서드에 넣을 수 있습니다. 그러면 클라이언트 요청을 처리할 때마다 리소스를 초기화하고 소멸시킬 필요가 없습니다.

참고: 『javaweb 통합 개발 왕자귀래』 P81 (중국어 도서)

## GET과 POST의 차이

이 문제는 즈후에서 꽤 뜨겁게 논의되었습니다. 주소: <https://www.zhihu.com/question/28586791>.

![](https://static001.geekbang.org/infoq/04/0454a5fff1437c32754f1dfcc3881148.png)

GET과 POST는 HTTP 프로토콜에서 자주 쓰는 두 가지 요청 메서드이며, 서로 다른 시나리오와 목적에 따라 특징과 용법이 다릅니다. 일반적으로 다음 몇 가지 측면에서 구분할 수 있습니다.

- 의미상의 차이: GET은 대상 리소스의 표현을 가져오는 데 쓰이며 안전(safe)하고 멱등한 메서드입니다. POST는 대상 리소스가 자신의 의미에 따라 요청 내용을 처리하도록 요청하는 데 쓰이며, 보통 리소스 생성, 데이터 제출, 작업 트리거에 사용되고 기본적으로 멱등 의미를 갖지 않습니다.
- 형식상의 차이: GET 요청의 조회 조건은 보통 URL의 쿼리 스트링(query string)에 넣고, POST는 보통 요청 내용(body)으로 데이터를 전달하며 `application/x-www-form-urlencoded`, `multipart/form-data`, `application/json` 등의 미디어 타입을 사용할 수 있습니다. HTTP 규격은 URL이나 POST 요청 내용에 대해 공통적인 고정 상한을 규정하지 않으며, 실제 제한은 브라우저, 서버, 게이트웨이 등의 컴포넌트가 결정합니다.
- 캐시상의 차이: GET 응답은 기본적으로 캐시할 수 있지만 `Cache-Control` 같은 응답 헤더의 제약을 받습니다. POST 응답도 절대 캐시할 수 없는 것은 아니며, 서버가 캐시 가능하다는 정보를 명시적으로 제공해야 할 뿐이고, 실무에서는 이렇게 쓰는 경우가 드뭅니다.
- 보안상의 차이: GET 요청과 POST 요청 모두 절대적으로 안전하지는 않습니다. HTTP 프로토콜 자체가 평문으로 전송되므로 URL, header, body 모두 탈취되거나 변조될 수 있기 때문입니다. 보안을 보장하려면 반드시 HTTPS 프로토콜로 데이터 전송을 암호화해야 합니다. 다만 일부 시나리오에서는 GET 요청이 POST 요청보다 민감한 데이터를 노출하기 쉽습니다. GET 요청의 파라미터가 URL에 나타나고, URL은 브라우저 기록, 서버 로그, 프록시 로그 등에 기록될 수 있기 때문입니다. 따라서 일반적으로 비공개 데이터 전송에는 POST + body를 사용해야 합니다.

핵심은 HTTP 메서드의 표준 의미에 따라 GET 또는 POST를 선택하는 것입니다. 모든 요청을 POST로 설계하는 것은 기술적으로 가능하지만 캐시, 안전한 재시도, 중간 컴포넌트의 의미 해석에서 GET의 장점을 잃게 되므로, "팀이 합의했다"는 것만을 설계 근거로 삼아서는 안 됩니다.

## 어떤 경우에 doGet()과 doPost()가 호출될까

Form 태그의 method 속성이 get이면 doGet()이, post이면 doPost()가 호출됩니다.

## 포워드(Forward)와 리다이렉트(Redirect)의 차이

**포워드는 서버 측 동작이고, 리다이렉트는 클라이언트 측 동작입니다.**

**포워드(Forward)**
RequestDispatcher 객체의 forward(HttpServletRequest request,HttpServletResponse response) 메서드로 구현합니다. RequestDispatcher는 HttpServletRequest의 getRequestDispatcher() 메서드로 얻을 수 있습니다. 예를 들어 아래 코드는 login_success.jsp 페이지로 이동합니다.

```java
     request.getRequestDispatcher("login_success.jsp").forward(request, response);
```

**리다이렉트(Redirect)** 는 서버가 3xx 상태 코드와 `Location` 응답 헤더를 반환하면, 클라이언트가 새 주소로 다시 요청을 보냅니다. Servlet에서는 보통 `HttpServletResponse#sendRedirect()`를 사용하며, 상태 코드와 `Location`을 직접 설정할 수도 있습니다. 301, 302, 303은 과거 구현에서 POST 이후의 요청을 GET으로 바꿀 수 있습니다. 원래 요청 메서드를 명확히 유지해야 한다면 상황에 따라 307 또는 308을 사용해야 합니다.

1. **주소창 표시 측면**

   forward는 서버가 리소스를 요청하는 것으로, 서버가 대상 주소의 URL에 직접 접근해 그 URL의 응답 내용을 읽어 온 다음 그 내용을 브라우저에 다시 보냅니다. 브라우저는 서버가 보낸 내용이 어디서 왔는지 전혀 알지 못하므로 주소창은 원래 주소 그대로입니다.
   redirect는 서버가 로직에 따라 상태 코드를 보내 브라우저에게 그 주소로 다시 요청하라고 알려 주는 것입니다. 따라서 주소창에는 새 URL이 표시됩니다.

2. **데이터 공유 측면**

   forward: 포워드하는 페이지와 포워드된 페이지가 request 안의 데이터를 공유할 수 있습니다.
   redirect: 데이터를 공유할 수 없습니다.

3. **사용처 측면**

   forward: 보통 사용자 로그인 때 역할에 따라 해당 모듈로 포워드하는 데 사용합니다.
   redirect: 보통 사용자 로그아웃 시 메인 페이지로 돌아가거나 다른 웹사이트로 이동하는 데 사용합니다.

4. 효율 측면

   forward: 높음.
   redirect: 낮음.

## 자동 새로고침(Refresh)

일부 브라우저는 비표준 `Refresh` 응답 헤더를 지원하며, 이를 통해 지연 새로고침이나 이동을 구현할 수 있습니다. Servlet에서는 `HttpServletResponse`로 다음과 같이 설정할 수 있습니다.

```java
response.setHeader("Refresh", "5; url=http://localhost:8080/servlet/example.htm");
```

여기서 5의 단위는 초입니다. `Refresh`는 표준 HTTP 응답 헤더가 아니므로 표준 3xx 리다이렉트를 대체하는 데 사용해서는 안 됩니다. 페이지 새로고침은 필요에 따라 프런트엔드에서 구현할 수도 있습니다.

## Servlet과 스레드 안전성

**Servlet은 스레드 안전하지 않으며, 멀티스레드가 동시에 읽고 쓰면 데이터 불일치 문제가 생깁니다.** 해결 방법은 가급적 name 속성을 정의하지 않고, name 변수를 doGet()과 doPost() 메서드 안에 각각 정의하는 것입니다. synchronized(name){} 블록을 사용해도 문제를 해결할 수는 있지만 스레드 대기를 초래하므로 그다지 바람직한 방법이 아닙니다.
주의: 멀티스레드가 Servlet 클래스의 속성을 동시에 읽고 쓰면 데이터 불일치가 생깁니다. 하지만 속성을 동시에 읽기만 하고 쓰지 않는다면 데이터 불일치 문제는 없습니다. 따라서 Servlet의 읽기 전용 속성은 final 타입으로 정의하는 것이 좋습니다.

참고: 『javaweb 통합 개발 왕자귀래』 P92 (중국어 도서)

## JSP와 Servlet은 어떤 관계인가

사실 이 문제는 위에서 이미 설명했습니다. Servlet은 특수한 Java 프로그램으로 서버의 JVM에서 실행되며, 서버의 지원에 의존해 브라우저에 표시할 내용을 제공합니다. JSP는 본질적으로 Servlet의 간단한 형태이며, 서버가 JSP를 Servlet과 비슷한 Java 프로그램으로 처리해 페이지 내용 생성을 단순화해 줍니다. Servlet과 JSP의 가장 큰 차이는, Servlet의 애플리케이션 로직은 Java 파일 안에 있고 프레젠테이션 계층의 HTML과 완전히 분리된다는 점입니다. 반면 JSP는 Java와 HTML을 합쳐 확장자가 .jsp인 하나의 파일로 만들 수 있습니다. "Servlet은 Java 안에 HTML을 쓰는 것이고, JSP는 HTML 안에 Java 코드를 쓰는 것"이라는 말도 있지만, 이 말은 매우 단편적이고 정확하지 않습니다. JSP는 뷰에, Servlet은 제어 로직에 더 치중하며, MVC 아키텍처 패턴에서 JSP는 뷰(view), Servlet은 컨트롤러(controller) 역할에 적합합니다.

## JSP 동작 원리

JSP 페이지는 JSP 컨테이너가 Servlet 구현 클래스로 변환하고 컴파일합니다. HTTP의 경우 생성된 구현 클래스는 `HttpJspPage` 인터페이스를 구현해야 하며, `HttpJspPage`는 `JspPage`를 상속합니다. 흔한 온디맨드 컴파일 설정에서는 변환과 컴파일이 첫 번째 요청 시점에 일어납니다. 컨테이너가 JSP를 미리 컴파일할 수도 있으므로 이것이 항상 첫 요청 때 발생하는 고정 단계는 아닙니다. 생성된 Java 소스와 class 파일은 보통 컨테이너의 작업 디렉터리에 저장됩니다. 아래에서는 예제로 온디맨드 컴파일 상황을 소개합니다.
프로젝트 JspLoginDemo 아래에 login.jsp라는 Jsp 파일이 있습니다. 프로젝트를 서버에 처음 배포한 후 이 Jsp 파일에 접근해 보면, 이 디렉터리에 아래 그림의 두 파일이 늘어난 것을 볼 수 있습니다.
.class 파일이 바로 JSP에 대응하는 Servlet입니다. 컴파일이 끝나면 class 파일을 실행해 클라이언트 요청에 응답합니다. 이후 클라이언트가 login.jsp에 접근할 때 Tomcat은 JSP 파일을 다시 컴파일하지 않고 class 파일을 직접 호출해 클라이언트 요청에 응답합니다.

![JSP 동작 원리](https://oss.javaguide.cn/github/javaguide/1.jpeg)

온디맨드 컴파일 모드에서는 첫 요청 때 변환과 컴파일을 마쳐야 하므로 보통 이후 요청보다 느립니다. 컨테이너가 생성한 class 파일을 삭제하면 컨테이너는 해당 페이지가 필요할 때 JSP를 다시 컴파일합니다.

Web 프로그램을 개발할 때는 JSP를 자주 수정해야 합니다. Tomcat은 JSP 프로그램의 변경을 자동으로 감지할 수 있습니다. JSP 소스 코드가 바뀐 것을 감지하면 Tomcat은 다음에 클라이언트가 JSP를 요청할 때 JSP를 다시 컴파일하므로 Tomcat을 재시작할 필요가 없습니다. 이 자동 감지 기능은 기본적으로 켜져 있으며, 변경 감지에는 약간의 시간이 소요되므로 Web 애플리케이션을 배포할 때 web.xml에서 끌 수 있습니다.

참고: 『javaweb 통합 개발 왕자귀래』 P97 (중국어 도서)

## JSP의 내장 객체와 각각의 역할

[JSP 내장 객체 - CSDN 블로그](http://blog.csdn.net/qq_34337272/article/details/64310849) (중국어 글)

JSP에는 9개의 내장 객체가 있습니다.

- request: 클라이언트의 요청을 캡슐화하며, GET 또는 POST 요청의 파라미터를 포함합니다.
- response: 클라이언트에 대한 서버의 응답을 캡슐화합니다.
- pageContext: 이 객체를 통해 다른 객체를 가져올 수 있습니다.
- session: 사용자 세션을 캡슐화한 객체입니다.
- application: 서버 실행 환경을 캡슐화한 객체입니다.
- out: 서버 응답을 출력하는 출력 스트림 객체입니다.
- config: Web 애플리케이션의 설정 객체입니다.
- page: JSP 페이지 자체입니다(Java 프로그램의 this에 해당).
- exception: 페이지에서 던져진 예외를 캡슐화한 객체입니다.

## Request 객체의 주요 메서드

- `setAttribute(String name,Object)`: 이름이 name인 request의 파라미터 값을 설정합니다.
- `getAttribute(String name)`: name으로 지정된 속성 값을 반환합니다.
- `getAttributeNames()`: request 객체의 모든 속성 이름 집합을 반환하며, 결과는 열거(Enumeration) 인스턴스입니다.
- `getCookies()`: 클라이언트의 모든 Cookie 객체를 반환하며, 결과는 Cookie 배열입니다.
- `getCharacterEncoding()`: 요청에 사용된 문자 인코딩을 반환합니다.
- `getContentLength()`: 요청 본문의 바이트 수를 반환하며, 길이를 알 수 없거나 `int` 범위를 넘으면 -1을 반환합니다. 큰 요청에는 `getContentLengthLong()`을 사용할 수 있습니다.
- `getHeader(String name)`: HTTP 프로토콜이 정의한 헤더 정보를 가져옵니다.
- `getHeaders(String name)`: 지정한 이름의 request Header의 모든 값을 반환하며, 결과는 열거 인스턴스입니다.
- `getHeaderNames()`: 모든 request Header의 이름을 반환하며, 결과는 열거 인스턴스입니다.
- `getInputStream()`: 요청의 입력 스트림을 반환하며, 요청 안의 데이터를 얻는 데 사용합니다.
- `getMethod()`: 클라이언트가 서버로 데이터를 전송하는 방식을 가져옵니다.
- `getParameter(String name)`: 클라이언트가 서버로 전송한, name으로 지정된 파라미터 값을 가져옵니다.
- `getParameterNames()`: 클라이언트가 서버로 전송한 모든 파라미터의 이름을 가져오며, 결과는 열거 인스턴스입니다.
- `getParameterValues(String name)`: name으로 지정된 파라미터의 모든 값을 가져옵니다.
- `getProtocol()`: 클라이언트가 서버로 데이터를 전송할 때 사용한 프로토콜 이름을 가져옵니다.
- `getQueryString()`: 쿼리 스트링을 가져옵니다.
- `getRequestURI()`: 요청 라인에서 프로토콜 이름부터 쿼리 스트링 사이의 URI 경로 부분을 가져옵니다.
- `getRemoteAddr()`: 클라이언트의 IP 주소를 가져옵니다.
- `getRemoteHost()`: 클라이언트의 이름을 가져옵니다.
- `getSession()`: 요청과 연결된 Session을 반환하며, 없으면 생성합니다.
- `getSession(boolean create)`: 요청과 연결된 Session을 반환하며, `create`가 `false`이고 Session이 없으면 `null`을 반환합니다.
- `getServerName()`: 서버의 이름을 가져옵니다.
- `getServletPath()`: 클라이언트가 요청한 스크립트 파일의 경로를 가져옵니다.
- `getServerPort()`: 서버의 포트 번호를 가져옵니다.
- `removeAttribute(String name)`: 요청의 속성 하나를 삭제합니다.

## request.getAttribute()와 request.getParameter()의 차이

`getParameter()`는 클라이언트가 요청과 함께 제출한 파라미터를 읽습니다. 예를 들어 URL 쿼리 스트링이나 파싱된 폼 필드입니다. 반환 타입은 `String`이며, 같은 이름의 파라미터에 값이 여러 개일 때는 `getParameterValues()`를 사용할 수 있습니다.

`getAttribute()`는 서버 측 코드가 `setAttribute()`로 현재 요청에 바인딩한 객체를 읽으며, 반환 타입은 `Object`입니다. `forward` 같은 서버 측 요청 포워딩 과정에서는 각 컴포넌트가 처리하는 것이 여전히 같은 요청 객체이므로 request attribute를 공유할 수 있습니다. 클라이언트 리다이렉트는 새 요청을 만들므로 원래 요청의 attribute가 유지되지 않습니다. 이 과정은 컨테이너가 페이지 사이에서 메모리 블록을 복사하는 것이 아닙니다.

## include 지시자와 include 액션의 차이

**include 지시자:** JSP는 include 지시자로 다른 파일을 포함할 수 있습니다. 포함되는 파일은 JSP 파일, HTML 파일 또는 텍스트 파일일 수 있습니다. 포함된 파일은 마치 이 JSP 파일의 일부인 것처럼 함께 컴파일되어 실행됩니다. 문법 형식은 다음과 같습니다.
<%@ include file="파일 상대 URL 주소" %>

i**nclude 액션:** `<jsp:include>` 액션 요소는 정적 파일과 동적 파일을 포함하는 데 사용합니다. 이 액션은 지정한 파일을 생성 중인 페이지에 삽입합니다. 문법 형식은 다음과 같습니다.
<jsp:include page="상대 URL 주소" flush="true" />

## JSP 9대 내장 객체, 7대 액션, 3대 지시자

[JSP 9대 내장 객체, 7대 액션, 3대 지시자 정리](http://blog.csdn.net/qq_34337272/article/details/64310849) (중국어 글)

## JSP의 네 가지 스코프 설명

JSP의 네 가지 스코프는 page, request, session, application이며, 구체적으로 다음과 같습니다.

- **page**는 하나의 페이지와 관련된 객체와 속성을 나타냅니다.
- **request**는 Web 클라이언트가 보낸 하나의 요청과 관련된 객체와 속성을 나타냅니다. 하나의 요청이 여러 페이지에 걸치고 여러 Web 컴포넌트와 관련될 수 있으며, 페이지에 표시해야 하는 임시 데이터는 이 스코프에 둘 수 있습니다.
- **session**은 어떤 사용자와 서버가 맺은 하나의 세션과 관련된 객체와 속성을 나타냅니다. 특정 사용자와 관련된 데이터는 그 사용자 자신의 session에 두어야 합니다.
- **application**은 Web 애플리케이션 전체와 관련된 객체와 속성을 나타내며, 본질적으로는 여러 페이지, 요청, 세션을 포함해 Web 애플리케이션 전체에 걸친 전역 스코프입니다.

## Servlet 동시 요청은 어떻게 처리해야 할까

과거에 JSP는 `<%@ page isThreadSafe="false" %>`를 제공했고, Servlet은 `SingleThreadModel` 마커 인터페이스를 제공했습니다. `SingleThreadModel`은 Servlet 2.4부터 deprecated되었고 Jakarta Servlet 6.0에서 삭제되었습니다. 또한 Session과 static 상태의 스레드 안전성을 보장하지 못하므로 현재의 해결책으로 쓰면 안 됩니다.

올바른 방법은 Servlet을 가급적 무상태로 유지하고, 요청마다 달라지는 가변 데이터는 메서드 지역 변수에 두며 Servlet 인스턴스 필드에는 저장하지 않는 것입니다. 반드시 상태를 공유해야 한다면 적절한 동시성 제어나 스레드 안전한 자료구조를 사용하고 임계 영역을 최대한 작게 유지해야 합니다.

## 세션 추적을 구현하는 기술에는 무엇이 있을까

1. **Cookie 사용**

   클라이언트에 Cookie 보내기

   ```java
   Cookie c =new Cookie("name","value"); //Cookie 생성
   c.setMaxAge(60*60*24); //최대 유효 시간 설정, 여기서는 하루로 설정
   response.addCookie(c); //Cookie를 HTTP 응답에 추가
   ```

   클라이언트에서 Cookie 읽기

   ```java
   String name ="name";
   Cookie[]cookies =request.getCookies();
   if(cookies !=null){
      for(int i= 0;i<cookies.length;i++){
       Cookie cookie =cookies[i];
       if(name.equals(cookie.getName())) {
         // something is here.
         // you can get the value
         cookie.getValue();
       }

      }
    }

   ```

   **장점:** 데이터를 영속적으로 보관할 수 있고, 서버 리소스가 필요 없으며, 간단하고, 텍스트 기반 Key-Value입니다.

   **단점:** 크기에 제한이 있고, 사용자가 Cookie 기능을 비활성화할 수 있으며, 로컬에 저장되므로 어느 정도 보안 위험이 있습니다.

2. URL 재작성

   URL에 사용자 세션 정보를 요청 파라미터로 추가하거나, 고유한 세션 ID를 URL 끝에 붙여 하나의 세션을 식별합니다.

   **장점:** Cookie가 비활성화되어 있어도 사용할 수 있습니다.

   **단점:** 웹사이트의 URL을 반드시 인코딩해야 하고, 모든 페이지를 동적으로 생성해야 하며, 미리 기록해 둔 URL로는 접근할 수 없습니다.

3. 숨겨진 폼 필드

   ```html
   <input type="hidden" name="session" value="..." />
   ```

   **장점:** Cookie가 비활성화되어 있어도 사용할 수 있습니다.

   **단점:** 모든 페이지가 폼 제출 이후의 결과여야 합니다.

4. HttpSession

   HttpSession은 사용자가 웹사이트에 처음 접속했다는 이유만으로 반드시 자동 생성되지는 않습니다. 코드가 `HttpServletRequest#getSession()`을 호출하거나 어떤 프레임워크/JSP 기능이 현재 요청에 Session을 요구할 때, 컨테이너는 Session이 없으면 그제야 생성합니다. `setAttribute()`와 `getAttribute()`로 세션 속성을 저장하고 읽을 수 있습니다. HttpSession 데이터는 서버가 관리하며 메모리, 분산 저장소, 영속 매체 등에 저장될 수 있으므로 너무 큰 객체를 넣어서는 안 됩니다. 분산 배포나 세션 영속화가 필요한 경우 속성은 보통 직렬화 가능해야 하며, 구체적인 요구 사항은 컨테이너와 세션 저장 방식에 따라 정해집니다.

## Cookie와 Session의 차이

Cookie와 Session은 모두 브라우저 사용자의 신원을 추적하는 세션 방식이지만, 두 가지의 활용 시나리오는 다릅니다.

**Cookie는 보통 사용자 정보를 저장하는 데 쓰입니다.** 예를 들어 ① 이미 로그인한 사용자의 정보를 Cookie에 저장해 두면, 다음에 웹사이트에 접속했을 때 페이지가 기본 정보를 자동으로 채워 로그인해 줍니다. ② 대부분의 웹사이트에는 로그인 유지 기능이 있어서 다음에 웹사이트에 접속할 때 다시 로그인할 필요가 없는데, 이는 사용자가 로그인할 때 Token을 Cookie에 저장해 두었다가 다음에는 Token 값으로 사용자를 찾기만 하면 되기 때문입니다(보안을 위해 재로그인 시에는 보통 Token을 새로 써야 합니다). ③ 웹사이트에 한 번 로그인한 뒤 다른 페이지에 접속할 때 다시 로그인할 필요가 없습니다. **Session의 주된 역할은 서버 측에서 사용자의 상태를 기록하는 것입니다.** 전형적인 시나리오는 장바구니입니다. 장바구니에 상품을 담을 때 HTTP 프로토콜이 무상태이기 때문에 시스템은 어느 사용자가 조작했는지 알 수 없습니다. 서버가 특정 사용자에게 특정 Session을 만들어 주면 이 사용자를 식별하고 추적할 수 있습니다.

Cookie 데이터는 클라이언트(브라우저 측)에 저장되고, Session 데이터는 서버 측에 저장됩니다.

Cookie는 클라이언트에 저장되고 Session 상태는 보통 서버가 관리하지만, 그렇다고 Session을 쓰기만 하면 본질적으로 더 안전하다는 뜻은 아닙니다. 일반적인 Session도 세션 식별자를 전달하기 위해 여전히 Cookie에 의존하며, 이 식별자가 탈취되면 재사용(replay)될 수 있습니다. 세션 Cookie는 강도 높고 업무적 의미가 없는 무작위 식별자를 사용하고, HTTPS로 전송하며, 상황에 따라 `Secure`, `HttpOnly`, `SameSite`, `Path`, `Domain` 등의 속성을 설정해야 합니다. 비밀번호, 카드 번호 같은 민감한 업무 데이터를 Cookie에 직접 써서는 안 되며, 암호화가 무결성 보호, 만료, 폐기, 서버 측 인가 검증을 대체할 수도 없습니다.
