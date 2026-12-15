---
title: RESTful API 간단 튜토리얼
description: RESTful API 설계 규약을 자세히 설명하며, REST 아키텍처 원칙, 리소스 경로 설계, HTTP 메서드 사용, 상태 코드 규약 등을 다룹니다.
category: 코드 품질
head:
  - - meta
    - name: keywords
      content: RESTful API,REST,API 설계,리소스 경로,HTTP 메서드,상태 코드,멱등성,API 규약
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/basis/RESTfulAPI.md

이 글에서는 백엔드 개발자가 반드시 알아야 할 RESTful API 관련 지식을 간단히 이야기합니다.

RESTful API를 본격적으로 소개하기 전에 먼저 분명히 해야 할 것이 있습니다. **API란 도대체 무엇일까요?**

## API란 무엇인가?

**API(Application Programming Interface)** 는 한국어로 애플리케이션 프로그래밍 인터페이스라는 뜻입니다.

백엔드 개발을 할 때 주된 업무는 프런트엔드나 다른 백엔드 서비스에 API를 제공하는 것입니다. 예를 들어 사용자 데이터를 조회하는 API가 있습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/basis/20210507130629538.png)

하지만 API는 백엔드 시스템이 노출하는 인터페이스만을 의미하지 않습니다. 프레임워크가 제공하는 메서드도 API의 범주에 속합니다.

이해를 돕기 위해 몇 가지 예를 더 들어 보겠습니다 🌰:

1. 어떤 쇼핑몰 사이트에서 상품을 검색하면, 쇼핑몰의 프런트엔드는 백엔드가 제공하는 상품 검색 관련 API를 호출합니다.
2. JDK로 Java 프로그램을 개발하면서 사용자의 입력을 읽고 싶다면 JDK가 제공하는 IO 관련 API를 사용해야 합니다.
3. ……

API는 프로그램과 프로그램 사이의 통신을 잇는 다리라고 이해하면 되며, 본질은 함수일 뿐입니다. 또한 API 사용에도 나름의 규칙이 있으며, 그 규칙(예: 데이터 입력과 출력의 형식)은 API 제공자가 정합니다.

## RESTful API란 무엇인가?

**RESTful API**는 **REST API**라고도 불리며, REST를 기반으로 구축된 API입니다. REST가 정확히 무엇인지는 뒤에서 설명하겠습니다. 관련된 개념이 꽤 많기 때문입니다.

RESTful API 관련 글을 읽어 보면 대체로 난해한데, 이는 REST가 다루는 개념 중 일부가 이해하기 어렵기 때문입니다. 하지만 실제로 우리가 개발하면서 사용하는 RESTful API 지식은 매우 단순하고 요약하기도 쉽습니다!

예를 들어 아래 두 API를 보면 무엇에 쓰는 것인지 바로 알 수 있습니다. 이것이 RESTful API의 강력함입니다!

```plain
GET    /classes: 모든 반 목록 조회
POST   /classes: 새 반 생성
```

**RESTful API를 사용하면 URL + HTTP Method만 보고도 해당 URL이 무슨 일을 하는지 알 수 있고, HTTP 상태 코드(status code)만 보고도 요청 결과가 어떤지 알 수 있습니다.**

개발 과정에서 API를 설계할 때도 최소한 RESTful API의 가장 기본적인 요구 사항은 충족해야 합니다(예: API에는 가급적 명사를 사용하고, 리소스 생성에는 `POST` 요청을, 리소스 삭제에는 `DELETE` 요청을 사용하는 등. 예시: `GET /notes/{id}`: 특정 id의 노트 정보를 조회).

## REST 해석하기

**REST**는 `REpresentational State Transfer`의 약자입니다. 이 구절을 직역하면 "**표현 계층 상태 전이**"입니다.

이렇게만 보면 이해하기 몹시 어렵습니다. 쉽게 말해 REST는 클라이언트가 리소스의 "표현 형식"을 통해 하나의 애플리케이션 상태에서 다른 애플리케이션 상태로 전이하는 것을 설명합니다. 그래도 이해가 안 된다면 계속 읽어 보세요. 아래 설명을 보면 REST가 무엇인지 분명히 알 수 있을 것입니다.

위에서 나온 개념을 하나씩 풀어서 이해를 깊게 해 보겠습니다. 사실 아래 개념을 몰라도 다음 파트에서 소개할 내용은 이해할 수 있습니다. 다만 다른 사람과 "RESTful API"에 대해 이야기하려면 잘 이해해 두기를 권합니다!

- **리소스(Resource)**: 실제 객체 데이터를 리소스라고 부를 수 있습니다. 리소스는 컬렉션일 수도 있고 개별 개체일 수도 있습니다. 예를 들어 반 classes는 컬렉션 형태의 리소스이고, 특정 class는 개별 리소스입니다. 각 리소스에는 고유한 URI(통합 리소스 식별자)가 대응되며, 이 리소스를 얻으려면 해당 URI에 접근하면 됩니다. 예를 들어 특정 반을 조회하는 경로는 `/classes/12`입니다. 또한 리소스는 하위 리소스를 포함할 수도 있습니다. 예를 들어 `/classes/{classId}/teachers`는 지정한 반의 모든 교사 정보를 나열합니다.
- **표현 형식(Representational)**: "리소스"는 정보 실체이며, 여러 가지 외형으로 표현될 수 있습니다. 리소스가 구체적으로 나타나는 형태, 예를 들어 `json`, `xml`, `image`, `txt` 등을 "표현 계층/표현 형식"이라고 부릅니다.
- **상태 전이(State Transfer)**: 이 단어를 처음 보면 분명 멍해질 겁니다. 속으로 "이게 대체 뭐야?" 싶을 텐데요. 쉬운 말로 하면, 클라이언트가 리소스의 표현 형식과 그 안의 링크 같은 제어 정보를 통해 하나의 애플리케이션 상태에서 다른 애플리케이션 상태로 전이한다는 뜻입니다. HTTP 메서드로 생성·조회·수정·삭제를 하면 서버 측 리소스 상태가 바뀔 수도 있습니다. 참고로 HTTP는 무상태(stateless) 프로토콜이어서, 서버는 두 요청 사이에 클라이언트의 세션 상태를 보관할 필요가 없습니다.

위 설명을 종합해 RESTful 아키텍처가 무엇인지 정리하면 다음과 같습니다.

1. 각 URI는 하나의 리소스를 나타냅니다.
2. 클라이언트와 서버 사이에서는 그 리소스의 어떤 표현 형식(`json`, `xml`, `image`, `txt` 등)을 주고받습니다.
3. 클라이언트는 특정 HTTP 동사를 통해 서버 측 리소스를 조작하여 "표현 계층 상태 전이"를 실현합니다.

## RESTful API 규약

![](https://oss.javaguide.cn/github/javaguide/system-design/basis/20210507154007779.png)

### 동작

- `GET`: 서버에서 특정 리소스를 가져오도록 요청합니다. 예: `GET /classes`(모든 반 조회)
- `POST`: 대상 리소스가 자신의 의미에 따라 요청 내용을 처리하게 하며, 주로 리소스 생성에 쓰입니다. 예: `POST /classes`(반 생성)
- `PUT`: 대상 리소스의 현재 상태를 생성하거나 교체합니다(클라이언트가 보통 갱신된 전체 리소스를 제공합니다). 예: `PUT /classes/12`(번호가 12인 반 수정)
- `DELETE`: 대상 URI와 현재 리소스 기능 사이의 연관을 제거합니다. 예: `DELETE /classes/12`(번호가 12인 반 삭제)
- `PATCH`: 서버의 리소스를 갱신합니다(클라이언트가 변경할 속성을 제공하며, 부분 갱신으로 볼 수 있습니다). 사용 빈도가 낮아 여기서는 예를 들지 않습니다.

이 중 `GET`은 안전(safe)하고 멱등하며, `PUT`과 `DELETE`는 멱등하고, `PATCH`는 기본적으로 멱등성을 보장하지 않습니다.

### 경로(API 이름 짓기)

경로는 "엔드포인트(endpoint)"라고도 하며 API의 구체적인 주소를 나타냅니다. 실제 개발에서 흔히 쓰는 규약은 다음과 같습니다.

1. **리소스형 HTTP API의 주소에는 보통 명사를 쓰며, 명사는 복수형을 많이 씁니다.** 이는 흔한 URI 네이밍 관례일 뿐 REST의 강제 제약은 아닙니다. API 호출을 리소스로 추상화하기 어려운 경우(계산, 번역 등의 작업)에는 동사를 써도 됩니다. 예: `GET /calculate?param1=11&param2=33`.
2. **대문자를 쓰지 않으며, 언더스코어 \_ 대신 하이픈 - 을 쓰길 권장합니다.** 예를 들어 초대 코드는 ~~invitation_code~~ 가 아니라 `invitation-code`로 씁니다.
3. **API 버전 관리를 잘 활용하세요.** API에 큰 변경이 생겨 이전 버전과 호환되지 않을 때 URL로 버전을 구분할 수 있습니다. 예: `http://api.example.com/v1`, `http://apiv1.example.com`. 버전이 꼭 숫자일 필요는 없으며 숫자를 가장 많이 쓸 뿐입니다. 날짜나 계절도 버전 식별자로 쓸 수 있으니 프로젝트 팀이 합의하면 됩니다.
4. **API에는 가급적 명사를 사용하고 동사는 피하세요.** RESTful API에서 조작(HTTP Method)하는 대상은 동작(동사)이 아니라 리소스(명사)입니다.

Talk is cheap! 실제 예로 설명해 보겠습니다. 반(class) 정보와 반에 속한 학생·교사 정보를 제공하는 API가 있다면, 경로는 다음과 같이 설계해야 합니다.

```plain
GET    /classes: 모든 반 목록 조회
POST   /classes: 새 반 생성
GET    /classes/{classId}: 지정한 반의 정보 조회
PUT    /classes/{classId}: 지정한 반의 정보 수정(일반적으로 전체 수정에 사용)
PATCH  /classes/{classId}: 지정한 반의 정보 수정(일반적으로 부분 수정에 사용)
DELETE /classes/{classId}: 특정 반 삭제
GET    /classes/{classId}/teachers: 지정한 반의 모든 교사 정보 조회
GET    /classes/{classId}/students: 지정한 반의 모든 학생 정보 조회
DELETE /classes/{classId}/teachers/{ID}: 지정한 반에 속한 특정 교사의 정보 삭제
```

나쁜 예:

```plain
/getAllclasses
/createNewclass
/deleteAllActiveclasses
```

리소스의 계층 구조를 정리하세요. 예를 들어 업무 대상 범위가 학교라면 학교가 1차 리소스 `/schools`이고, 교사 `/schools/{schoolId}/teachers`, 학생 `/schools/{schoolId}/students`는 2차 리소스입니다.

### 필터링(Filtering)

조회할 때 특정 조건을 추가해야 한다면 URL 파라미터 형태를 권장합니다. 예를 들어 state가 active이고 name이 guidegege인 반을 조회하려면 다음과 같이 합니다.

```plain
GET    /classes?state=active&name=guidegege
```

페이징 조회를 구현하려면 다음과 같이 합니다.

```plain
GET    /classes?page=1&size=10 //1페이지를 지정, 페이지당 데이터 10개
```

### 상태 코드(Status Codes)

**상태 코드 범위:**

| 2xx: 성공 | 3xx: 리다이렉트    | 4xx: 클라이언트 오류  | 5xx: 서버 오류 |
| --------- | -------------- | ---------------- | --------------- |
| 200 성공  | 301 영구 리다이렉트 | 400 잘못된 요청     | 500 서버 오류  |
| 201 생성  | 304 리소스 수정 안 됨 | 401 인증 안 됨       | 502 게이트웨이 오류    |
|           |                | 403 접근 금지     | 504 게이트웨이 타임아웃    |
|           |                | 404 찾을 수 없음       |                 |
|           |                | 405 허용되지 않는 메서드 |                 |

## REST의 HATEOAS

> **Fielding이 정의한 REST 원본에서 HATEOAS는 통합 인터페이스(Uniform Interface) 제약의 일부입니다. 다만 실무에서 REST API라 불리는 많은 HTTP/JSON API는 이를 구현하지 않습니다.**

위에서 설명한 것이 RESTful API의 가장 기본적인 내용이며, 평소 개발에서 가장 쉽게 실천할 수 있는 부분입니다. HATEOAS는 Hypermedia로 애플리케이션 상태를 이끌도록 요구합니다. 즉, 응답에 링크 같은 제어 정보를 제공해 사용자가 문서를 찾아보지 않아도 다음에 무엇을 해야 하는지 알 수 있게 합니다.

예를 들어 사용자가 `api.example.com`의 루트에 요청을 보내면 다음과 같은 응답을 받습니다.

```javascript
{"link": {
  "rel":   "collection",
  "href":  "https://api.example.com/classes",
  "title": "List of classes",
  "type":  "application/vnd.yourformat+json"
}}
```

위 코드는 문서에 `link` 속성이 있고, 사용자가 이 속성을 읽으면 다음에 어떤 API를 호출해야 하는지 알 수 있다는 뜻입니다. `rel`은 대상 리소스와 현재 컨텍스트의 관계를, `href`는 대상 리소스의 경로를, `title`은 링크의 제목을, `type`은 대상 리소스 표현 형식의 미디어 타입 힌트를 나타냅니다. 이런 `Hypermedia API` 설계를 [HATEOAS](https://roy.gbiv.com/untangled/2008/rest-apis-must-be-hypertext-driven)라고 합니다.

Spring에는 HATEOAS라는 API 라이브러리가 있어서, 이를 이용하면 HATEOAS 설계에 부합하는 API를 더 쉽게 만들 수 있습니다. 관련 글:

- [Spring Boot에서 HATEOAS 사용하기](https://blog.aisensiy.me/2017/06/04/spring-boot-and-hateoas/) (중국어 글)
- [Building REST services with Spring](https://spring.io/guides/tutorials/rest/) (Spring 공식 사이트)
- [An Intro to Spring HATEOAS](https://www.baeldung.com/spring-hateoas-tutorial)
- [spring-hateoas-examples](https://github.com/spring-projects/spring-hateoas-examples/tree/master/hypermedia)
- [Spring HATEOAS](https://spring.io/projects/spring-hateoas#learn) (Spring 공식 사이트)

## 참고 자료

- [Fielding 논문: Representational State Transfer](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)

- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)

- [RFC 5789: PATCH Method for HTTP](https://www.rfc-editor.org/rfc/rfc5789.html)

- [RFC 8288: Web Linking](https://www.rfc-editor.org/rfc/rfc8288.html)

- <https://RESTfulapi.net/>

- <https://www.ruanyifeng.com/blog/2014/05/restful_api.html>

- <https://juejin.im/entry/59e460c951882542f578f2f0>

- <https://phauer.com/2016/testing-RESTful-services-java-best-practices/>

- <https://www.seobility.net/en/wiki/REST_API>

- <https://dev.to/duomly/rest-api-vs-graphql-comparison-3j6g>
