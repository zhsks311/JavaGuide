---
title: 백엔드 개발자가 꼭 알아야 할 프론트엔드·백엔드 연동 면접 질문
description: 백엔드 개발자가 알아야 할 프론트엔드·백엔드 연동 면접 질문을 정리했습니다. Fetch와 Axios, Spring MVC 파라미터 바인딩, Long 정밀도 손실, 크로스 도메인, Cookie, 요청 순서 뒤바뀜, API 멱등성, AI가 생성한 프론트엔드 코드와 Mock 데이터를 점검하는 방법까지 다룹니다.
permalink: /interview-preparation/frontend-backend-interaction-interview-questions.html
redirectFrom:
  - /full-stack/frontend-backend-interaction-interview-questions.html
category: 풀스택 개발 실전
tag:
  - 백엔드 면접
  - 풀스택 개발
  - 프론트엔드·백엔드 연동
  - AI 프로그래밍
sitemap:
  changefreq: monthly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 프론트엔드·백엔드 연동 면접 질문,프론트·백엔드 연동 테스트,백엔드 면접,풀스택 면접,AI 보조 개발,Fetch,Axios,Long 정밀도 손실,CORS,크로스 도메인,Cookie,요청 순서 뒤바뀜,API 멱등성
---

최근 백엔드 개발 직무로 면접을 봤는데도 면접관이 프론트엔드 관련 질문을 꽤 많이 했다는 분들이 적지 않습니다.

저는 평소에 프론트엔드 코드를 거의 쓰지 않더라도 프론트엔드·백엔드 연동에 관한 지식은 알아 둘 필요가 있다고 생각합니다. 예를 들어 Postman으로 직접 테스트할 때는 API가 멀쩡한데, 프론트엔드에서 호출하자마자 크로스 도메인 오류가 난다면 어떻게 원인을 찾아야 할까요?

요즘은 AI 덕분에 간단한 페이지를 직접 만들기도 훨씬 편해졌습니다. 그런데 API는 분명히 403을 반환했는데 AI가 작성한 페이지는 "작업 성공"이라고 표시한다면, 어느 코드가 잘못되었는지 찾아낼 수 있을까요?

프론트엔드·백엔드 연동과 관련된 면접 질문을 정리했습니다. 도움이 되었으면 합니다.

## 요청과 응답

### 프론트엔드에서는 보통 어떤 방식으로 HTTP 요청을 보내나요?

브라우저는 `XMLHttpRequest`(줄여서 XHR)와 [Fetch API](https://developer.mozilla.org/zh-CN/docs/Web/API/Fetch_API/Using_Fetch)를 기본으로 제공합니다. 그 밖에 [Axios](https://axios-http.com/docs/intro) 같은 HTTP 클라이언트 라이브러리도 사용할 수 있습니다.

**그럼 흔히 말하는 Ajax는 무엇일까요?**

Ajax(Asynchronous JavaScript and XML)는 페이지 전체를 새로 고치지 않고 서버와 비동기로 데이터를 주고받아 페이지 일부만 갱신하는 기술을 가리킵니다. 초기에는 주로 `XMLHttpRequest`로 Ajax를 구현했고, 지금은 `fetch`로도 똑같이 구현할 수 있습니다. 이름에 XML이 들어 있지만 실제로는 JSON을 더 많이 씁니다.

### Fetch와 Axios는 무엇이 다른가요?

둘 다 Promise를 지원하고 `async/await`와 함께 쓸 수도 있습니다. API가 JSON 데이터를 반환한다고 가정하고, `await`로 받은 응답을 `res`라고 하여 기본 동작을 비교해 보겠습니다.

| 비교 항목            | Fetch                        | Axios            |
| -------------------- | ---------------------------- | ---------------- |
| 사용 방법            | 브라우저가 기본으로 지원     | 별도로 설치 필요 |
| JSON 데이터 가져오기 | `await res.json()`           | `res.data`       |
| 404, 500 등 응답 수신 | 여전히 `Response` 객체를 받음 | 기본적으로 `catch`로 진입 |
| 요청·응답 인터셉터   | 직접 래핑해야 함             | 기본 내장        |

**프로젝트에서 Axios를 쓴다면 API가 404를 반환할 때 반드시 `catch`로 들어갈까요?**

꼭 그렇지는 않습니다. Axios는 기본적으로 200~299 상태 코드를 성공으로 간주합니다. 만약 프로젝트에서 [`validateStatus`](https://axios-http.com/docs/req_config)를 `status => status < 500`으로 설정했다면 404는 성공 분기로 들어가고, 500부터 `catch`로 들어갑니다.

또한 많은 프로젝트가 응답 인터셉터에서 예외를 한꺼번에 처리합니다. 이미 있는 프로젝트를 넘겨받았다면, 먼저 프로젝트에서 요청 메서드를 어떻게 래핑했는지 살펴보시길 권합니다.

### fetch 요청이 404나 500을 반환하면 catch로 들어가나요?

**들어가지 않습니다.** `fetch`는 HTTP 상태 코드가 404나 500이라는 이유로 예외를 던지지 않습니다.

아래 코드에 어떤 문제가 있는지 살펴보세요.

```js
try {
  await fetch(url, { method: "POST" });
  showSuccess("审批成功"); // 승인 성공
} catch (error) {
  showError("审批失败"); // 승인 실패
}
```

현재 사용자에게 승인 권한이 없어서 백엔드가 403을 반환했더라도, `await fetch(...)`는 여전히 `Response` 객체를 받을 수 있고, 그다음에는 `showSuccess("审批成功")`가 실행됩니다.

그렇다면 어떤 경우에 `catch`로 들어갈까요? 네트워크 이상, 요청 취소, 브라우저의 크로스 도메인 검사 실패 등이 발생하면 `fetch`가 반환한 Promise가 거부(reject)될 수 있습니다.

![서버가 403을 반환해도 fetch는 ok가 false인 Response를 받습니다. 네트워크가 끊겨 요청이 실패하면 await fetch가 예외를 던지고 catch로 들어갑니다](../images/oss/github/javaguide/interview-preparation/fetch-http-vs-network.webp)

**그럼 위 코드가 403을 받았을 때도 `catch`로 들어가게 하려면 어떻게 해야 할까요?**

`Response` 객체의 `ok` 속성을 확인하면 됩니다. 응답 상태 코드가 200~299 사이이면 `ok` 값은 `true`입니다. 이 판단을 공통 요청 메서드에 넣고, `ok`가 `false`이면 직접 예외를 던지면 됩니다.

```js
async function requestJSON(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error("HTTP " + response.status);
  }
  if (response.status === 204) {
    return;
  }
  return response.json();
}
```

이렇게 하면 `await requestJSON(url, { method: "POST" })`를 호출했을 때 API가 403을 반환하면 예외가 던져져 `catch`로 들어갑니다.

여기서 204를 따로 판단하는 이유는 무엇일까요? `204 No Content`는 요청이 성공했지만 응답에 본문이 없다는 뜻입니다. 이때 `response.json()`을 호출하면 빈 문자열을 파싱하게 되어 오히려 오류가 납니다.

**그럼 200이 반환되면 반드시 JSON 데이터가 있을까요?** 다음 질문에 나오는 `addUser` 메서드를 보면 반환 타입이 `void`입니다. 이것을 `@RestController`에 두면 기본적으로 추가에 성공했을 때 200이 반환되지만 응답 본문은 비어 있습니다. 위의 `requestJSON`으로 호출하면 사용자 추가는 성공했는데도 프론트엔드는 오히려 [`SyntaxError`](https://developer.mozilla.org/zh-CN/docs/Web/API/Response/json)를 받게 됩니다.

위 래핑은 204를 제외한 다른 성공 응답은 모두 JSON을 반환한다고 약속한 것입니다. 추가에 성공한 뒤 반환할 데이터가 필요 없다면, 백엔드에서 메서드에 `@ResponseStatus(HttpStatus.NO_CONTENT)`를 붙여 204를 명시적으로 반환하면 됩니다.

일부 프로젝트는 응답 본문에 자체 비즈니스 상태 코드를 정의하기도 합니다. 이 경우 HTTP 상태 코드가 200이더라도 API 약속에 따라 비즈니스 로직이 성공했는지 따로 판단해야 합니다.

### 프론트엔드에서 분명히 파라미터를 보냈는데 Spring Boot는 왜 받지 못하나요?

예를 들어 백엔드에서 Spring MVC로 다음과 같은 API를 제공한다고 해 보겠습니다.

```java
@PostMapping("/users")
public void addUser(@RequestParam("name") String name) {
    // ...
}
```

프론트엔드가 POST 요청으로 요청 본문에 `{"name":"Guide"}`를 보냈고 `Content-Type`은 `application/json`입니다. 그런데 백엔드는 필수 파라미터 `name`이 없다고 알려 줍니다.

**파라미터 이름도 일치하는데 왜 오류가 날까요?**

저는 로컬에서 POST 요청을 두 번 보냈습니다. 브라우저 개발자 도구의 [Network(네트워크) 패널](https://developer.chrome.com/docs/devtools/network/reference?hl=zh-cn)을 열고 두 요청을 각각 클릭한 뒤 Payload 탭으로 전환했습니다. 두 번 모두 `name` 값은 `Guide`로 같습니다. `name`이 어디에 들어 있는지 눈여겨보세요.

![두 POST 요청의 Payload 비교. 위쪽은 name이 URL 쿼리 파라미터에 있고, 아래쪽은 JSON 요청 본문에 있습니다](https://oss.javaguide.cn/github/javaguide/interview-preparation/network-name-payload.webp)

그림의 위쪽은 `POST /users?name=Guide`에 해당하며, `name`이 Query string parameters(쿼리 파라미터) 아래에 있습니다. Spring MVC의 [`@RequestParam`](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestparam.html)은 URL의 쿼리 파라미터, 폼 파라미터 등을 가져올 수 있으므로 이 경우에는 `name`을 받을 수 있습니다.

아래쪽의 `name`은 Request payload(요청 본문)의 JSON 안에 있습니다. 이 요청의 Headers를 열어 보면 `Content-Type`이 `application/json`입니다. 이것이 처음에 말씀드린 오류 상황과 같습니다. `@RequestParam("name")`은 JSON 안에서 이 필드를 찾지 않습니다.

JSON으로 파라미터를 전달하기로 약속했다면, `name` 속성을 가진 `UserDTO`를 정의하고 [`@RequestBody`](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)로 요청 본문의 JSON 데이터를 Java 객체로 변환하면 됩니다.

```java
@PostMapping("/users")
public void addUser(@RequestBody UserDTO user) {
    // ...
}
```

### Java의 Long을 프론트엔드로 전달하면 왜 정밀도를 잃을 수 있나요?

Java의 `long`이 표현할 수 있는 최댓값은 `2⁶³ - 1`이고, JavaScript의 `Number`가 표현할 수 있는 [최대 안전 정수](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER)는 `2⁵³ - 1`, 즉 `9007199254740991`입니다.

이 범위를 넘으면 서로 이웃한 두 정수가 같은 수로 취급될 수 있습니다. 브라우저 콘솔에서 직접 해 보세요.

```js
const data = JSON.parse('{"id":9007199254740993}');
console.log(data.id); // 9007199254740992
```

**그럼 프론트엔드에서 `String(data.id)`로 문자열로 바꾸면 되지 않나요?**

백엔드가 반환한 ID와 프론트엔드가 파싱한 ID를 비교해 보세요. 마지막 자리를 눈여겨보면 됩니다.

![백엔드가 숫자로 9007199254740993을 반환하면 JSON.parse 파싱 후 끝자리가 3에서 2로 바뀝니다. 문자열로 반환하면 끝자리는 여전히 3입니다](./images/frontend-backend-interaction-interview-questions/long-id-precision.svg)

왼쪽은 `JSON.parse` 단계에서 이미 정밀도를 잃었으므로, 그다음에 `String(data.id)`를 호출해도 얻는 값은 `"9007199254740992"`입니다.

이 필드가 레코드 하나를 식별하는 용도일 뿐이라면, 예를 들어 [스노우플레이크 알고리즘](../distributed-system/distributed-id.md)으로 생성한 ID라면, 백엔드가 `{"id":"9007199254740993"}`처럼 문자열로 곧바로 반환하고 프론트엔드도 문자열로 받으면 됩니다.

### TypeScript로 타입을 이미 정의했는데 왜 undefined를 받을 수 있나요?

```ts
interface User {
  id: string;
  name: string;
}

const user = JSON.parse('{"name":"Guide"}') as User;
console.log(user.id); // undefined
```

`id`는 필수이고 타입은 `string`이라고 분명히 규정했는데도 이 코드는 컴파일을 통과합니다.

`as User`는 [TypeScript의 타입 단언](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions)에 해당하며, JavaScript로 컴파일되면 제거되기 때문입니다. `JSON.parse`는 JSON을 파싱할 뿐 `id` 필드가 존재하는지 검사해 주지 않습니다. `id`가 문자열임을 보장해야 한다면 런타임에 검증해야 합니다. 예를 들어 `typeof user.id === "string"`인지 판단하는 식입니다.

마찬가지로, AI가 `id: number`를 `id: string`으로 바꿔 주었다고 해서 백엔드가 반환하는 JSON 데이터도 따라서 바뀔까요? Network를 열어 원본 응답을 확인해 보세요. 숫자 양쪽에 큰따옴표가 있는지 한눈에 알 수 있습니다.

## 크로스 도메인과 로그인 상태

### 동일 출처 정책이란 무엇인가요? 어떤 경우에 크로스 도메인이 되나요?

두 URL의 **프로토콜, 호스트, 포트**가 모두 같다면 두 URL은 동일 출처(same origin)라고 합니다. 하나라도 다르면 출처가 다르며, 이것이 평소에 말하는 크로스 도메인입니다.

현재 페이지 주소가 `https://a.test/x`라고 가정해 보겠습니다.

| URL                     | 동일 출처 여부 | 이유                       |
| ----------------------- | -------------- | -------------------------- |
| `https://a.test/y`      | 예             | 경로만 다름                |
| `https://b.test/x`      | 아니요         | 호스트가 다름              |
| `http://a.test/x`       | 아니요         | 프로토콜과 기본 포트가 다름 |
| `https://a.test:8080/x` | 아니요         | 포트가 다름                |

[동일 출처 정책(Same-Origin Policy, SOP)](https://developer.mozilla.org/zh-CN/docs/Web/Security/Same-origin_policy)은 브라우저의 보안 메커니즘으로, 한 출처의 문서나 스크립트가 다른 출처의 리소스와 상호작용하는 것을 제한합니다.

예를 들어 A 사이트에 이미 로그인한 상태에서 B 사이트를 열었다고 해 보겠습니다. 만약 B 사이트의 JavaScript 코드가 A 사이트가 나에게 돌려준 개인 정보를 마음대로 읽을 수 있다면 큰일입니다.

### CORS란 무엇인가요?

[CORS(Cross-Origin Resource Sharing, 교차 출처 리소스 공유)](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/CORS)는 서버가 HTTP 응답 헤더를 통해 어떤 출처의 페이지가 응답을 읽을 수 있는지 브라우저에 알려 주는 방식입니다.

예를 들어 프론트엔드 프로젝트는 `http://localhost:5173`에서, 백엔드 프로젝트는 `http://localhost:8080`에서 실행된다고 해 보겠습니다. 프론트엔드가 `fetch`로 백엔드 API에 크로스 도메인 요청을 보내면, 브라우저는 요청 헤더에 `Origin`을 추가하여 이 요청이 어디에서 왔는지 나타냅니다.

```http
Origin: http://localhost:5173
```

백엔드가 해당 출처의 접근을 허용한다면 응답 헤더에 아래 줄을 추가하면 됩니다.

```http
Access-Control-Allow-Origin: http://localhost:5173
```

주의할 점은 여기에 넣는 것이 **프론트엔드 페이지의 출처**라는 것입니다. `http://localhost:8080`을 넣으면 여전히 크로스 도메인 오류가 납니다.

### 브라우저는 왜 먼저 OPTIONS 요청을 보내나요?

프론트엔드 코드는 분명히 POST 요청을 한 번만 보냈는데, Network를 열어 보면 OPTIONS 요청이 하나 더 있는 이유는 무엇일까요?

이 OPTIONS 요청은 브라우저가 자동으로 보내는 것으로, **프리플라이트 요청(Preflight Request)**이라고 합니다. 브라우저가 먼저 서버에게 현재 페이지가 지정한 요청 메서드와 요청 헤더로 해당 리소스에 크로스 도메인 접근을 해도 되는지 물어보는 것입니다.

**모든 크로스 도메인 요청에 프리플라이트가 필요할까요?** 일정 조건을 만족하는 크로스 도메인 요청은 바로 보낼 수 있으며, 보통 이런 요청을 **단순 요청(simple request)**이라고 부릅니다. 어떤 요청이 단순 요청인지 판단하려면 요청 메서드뿐 아니라 요청 헤더 등의 정보도 봐야 합니다.

프리플라이트 결과가 아직 캐시되지 않았다고 가정하고 흔한 예를 몇 가지 들어 보겠습니다.

- 일반적인 GET 요청에 요청 헤더를 따로 설정하지 않았다면, 보통 프리플라이트가 필요하지 않습니다.
- 같은 GET 요청이라도 `Authorization` 요청 헤더를 직접 추가했다면 프리플라이트가 필요합니다.
- POST 요청으로 일반적인 `application/x-www-form-urlencoded` 폼 데이터만 제출하고 별도의 커스텀 요청 헤더가 없다면, 보통 프리플라이트가 필요하지 않습니다. `Content-Type`을 `application/json`으로 바꾸면 프리플라이트가 필요해집니다.

크로스 도메인으로 JSON 데이터를 제출하는 경우를 예로 들면, 프리플라이트 요청의 일부 내용은 다음과 같습니다.

```http
OPTIONS /api/users HTTP/1.1
Origin: http://localhost:5173
Access-Control-Request-Method: POST
Access-Control-Request-Headers: content-type
```

서버가 이 요청을 허용한다면 다음과 같이 응답할 수 있습니다.

```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Methods: POST
Access-Control-Allow-Headers: Content-Type
Access-Control-Max-Age: 600
```

두 요청 모두 `/api/users`에 접근합니다. JSON 데이터가 두 요청 중 어느 쪽에 실려 나가는지 눈여겨보세요.

![브라우저는 먼저 OPTIONS로 허용되는 요청 메서드와 요청 헤더를 확인하고, 프리플라이트를 통과한 뒤에야 POST로 JSON 데이터를 제출합니다](./images/frontend-backend-interaction-interview-questions/cors-preflight.svg)

프리플라이트를 통과한 뒤에야 브라우저는 JSON 데이터가 담긴 POST 요청을 보냅니다. 위 응답 헤더의 `Access-Control-Max-Age`는 프리플라이트 결과를 600초 동안 캐시할 수 있음을 지정하며, 브라우저 자체도 최대 캐시 시간을 제한합니다.

### 왜 Postman으로 호출하면 정상인데 브라우저에서는 CORS 오류가 날까?

브라우저는 동일 출처 정책(Same-Origin Policy)을 적용하지만, Postman 데스크톱 클라이언트는 HTTP 요청을 직접 보내므로 이런 제한이 없습니다.

CORS 문제가 생기면 먼저 Network 탭을 열어 **실제 업무 요청이 나갔는지** 확인해 보시기 바랍니다.

- **OPTIONS 요청만 있고 401이 반환된 경우**. 사전 요청(preflight)에는 로그인 Cookie가 없고, 업무 요청의 `Authorization` 값도 실리지 않습니다. `Access-Control-Request-Headers`에서 보이는 `authorization`은 [요청 헤더의 이름](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Reference/Headers/Access-Control-Request-Headers)일 뿐입니다. 로그인 상태를 먼저 검증하도록 구성하면 사전 요청이 차단될 수 있습니다. Spring Security를 쓰신다면 [CORS와 인증 필터의 실행 순서](https://docs.spring.io/spring-security/reference/servlet/integrations/cors.html)를 확인해 보세요.
- **OPTIONS는 204를 반환했는데 뒤이은 POST 요청이 나가지 않은 경우**. 응답 헤더를 다시 확인해 보세요. 예를 들어 프런트엔드 요청에 `Authorization`이 포함되어 있는데, 서버가 반환한 `Access-Control-Allow-Headers`는 `Content-Type`만 허용하는 경우입니다.
- **POST 요청이 이미 나갔고 심지어 200이 반환된 경우**. POST 요청의 응답 헤더에 `Access-Control-Allow-Origin`이 올바르게 설정되어 있는지 확인하세요. OPTIONS 요청에만 이 응답 헤더를 추가하는 것으로는 부족합니다.

마지막 경우는 특히 주의해야 합니다. 브라우저는 JavaScript가 응답을 읽지 못하게 막지만, 백엔드는 이미 데이터를 데이터베이스에 기록했을 수 있기 때문입니다.

### 로그인에 성공했는데 왜 이후 요청에는 Cookie가 실리지 않을까?

여기서는 프로젝트가 Cookie에 Session ID를 저장한다고 가정합니다.

두 단계로 나누어 점검하시길 권합니다.

1. **브라우저가 Cookie를 저장했는가?** Network에서 로그인 요청을 찾아 응답 헤더에 `Set-Cookie`가 있는지 보세요. 그다음 Application → Cookies를 열어 브라우저가 실제로 저장했는지 확인합니다. 저장되지 않았다면 로그인 요청의 Cookies 탭에서 차단된 이유를 볼 수 있습니다.
2. **브라우저가 Cookie를 전송했는가?** 이후 업무 요청을 열어 요청 헤더에 `Cookie`가 있는지 보세요. 없다면 요청의 도메인, 경로, 프로토콜 등이 Cookie의 [`Domain`, `Path`, `Secure`, `SameSite` 등의 속성](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Reference/Headers/Set-Cookie) 요건을 충족하는지 확인합니다.

**프런트엔드와 백엔드의 포트만 다르다면, Cookie를 보내기 위해 추가 설정이 필요할까?**

`fetch`로 직접 교차 출처(cross-origin) 요청을 보내면서 Cookie를 함께 보내려면 필요합니다. 예를 들어 페이지가 `http://localhost:5173`, API가 `http://localhost:8080`에 있다면, 두 주소는 같은 사이트(same-site)이지만 출처(origin)는 다릅니다. 같은 사이트인지 판단할 때는 보통 프로토콜과 등록 가능한 도메인(registrable domain)을 보며 포트는 비교하지 않습니다. 기본 `fetch`의 [`credentials`](https://developer.mozilla.org/zh-CN/docs/Web/API/Request/credentials) 기본값은 `same-origin`입니다.

로그인과 사용자 정보 조회가 모두 교차 출처 요청이라면, 로그인 시에는 브라우저가 서버가 설정한 Cookie를 받아들이도록 해야 하고, 이후 요청에는 Cookie를 실어 보내야 합니다. 이 두 곳 모두에 `credentials: "include"`를 설정해야 합니다. Axios를 쓴다면 `withCredentials: true`를 설정하면 됩니다.

서버도 자격 증명(credentials)을 포함한 교차 출처 요청을 허용해야 합니다. 이때 `Access-Control-Allow-Origin`은 `*`로 설정할 수 없고, 허용할 출처를 명시적으로 지정해야 합니다.

```http
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Credentials: true
```

프런트엔드와 백엔드가 서로 다른 사이트(cross-site)라면, 사이트를 넘나드는 `fetch` 요청에 Cookie를 실으려면 보통 `SameSite=None; Secure`를 설정해야 하며, 브라우저의 서드파티 Cookie 제한도 함께 고려해야 합니다. Cookie로 인증하는 프로젝트라면 CSRF 방어도 반드시 갖춰야 합니다.

**`HttpOnly`를 설정하면 프런트엔드에서 이 Cookie를 계속 보낼 수 있을까?**

보낼 수 있습니다. `HttpOnly`가 제한하는 것은 JavaScript가 `document.cookie` 등으로 Cookie를 읽는 행위입니다. 전송 조건만 충족하면 브라우저는 여전히 이 Cookie를 자동으로 실어 보냅니다.

## 인터페이스 연동과 예외 처리

### 페이징 API에 분명히 데이터가 있는데 목록이 비어 있는 이유는?

이번 요청의 파라미터와 반환 결과를 살펴보겠습니다. 페이지 번호는 1부터 시작한다고 가정합니다.

```http
GET /api/users?page=3&pageSize=10&status=active HTTP/1.1
```

```json
{
  "records": [],
  "total": 7
}
```

필터링 후 데이터가 모두 7건이고 페이지당 10건이니, 3페이지를 조회하면 당연히 비어 있습니다.

**페이징 컴포넌트에는 분명 1페이지로 표시되는데, 왜 요청은 여전히 `page=3`으로 나갈까?**

필터 조건을 바꾸기 전 `query.page`의 값이 3이었고, 프런트엔드가 다음과 같이 페이지 번호를 초기화한다고 해 봅시다.

```js
const params = { ...query, status: "active" };
query.page = 1;
loadUsers(params);
```

첫 번째 줄에서 이미 `query.page`의 값이 `params.page`로 복사되었습니다. 두 번째 줄에서 `query.page`를 1로 바꾸면 페이징 컴포넌트는 따라서 바뀌지만, `loadUsers`에 전달되는 `params.page`는 여전히 3입니다.

쿼리 파라미터를 만들 때 `page: 1`을 직접 지정하면 됩니다. 페이징 컴포넌트와 요청 메서드 모두 이렇게 갱신된 파라미터를 사용하게 하세요. 페이지 번호를 바꿨는데 오히려 요청이 두 번 나가는 이유는 [Vue 3와 React에서 페이징 조회를 처리하는 예시](./vue-react-for-backend.md#필터를-한-번만-눌렀는데-백엔드는-왜-요청을-두-번-받았을까)에서 확인할 수 있습니다.

### 디바운스와 스로틀의 차이는?

디바운스(Debounce)와 스로틀(Throttle)은 모두 함수의 실행 횟수를 줄이는 데 쓸 수 있습니다.

- **디바운스**. 검색창을 예로 들면, 사용자가 입력을 멈추고 300 ms가 지난 뒤에 조회합니다. 300 ms 안에 글자가 또 입력되면 타이머를 처음부터 다시 잽니다.
- **스로틀**. 페이지 스크롤 감지를 예로 들면, 사용자가 계속 아래로 스크롤하더라도 스크롤 이벤트를 처리하는 함수가 300 ms마다 최대 한 번만 실행되도록 제한합니다.

**그렇다면 검색창에 스로틀을 쓰면 어떻게 될까?**

검색창에 `Guide`를 입력하는데 100 ms마다 한 글자씩 입력한다고 해 봅시다. 여기서는 스로틀의 경우 첫 입력에서 바로 조회하기로 약속합니다. 이후 입력마다 마지막 조회로부터 300 ms가 지났을 때만 조회하고, 그렇지 않으면 건너뛰며 나중에 보충해서 조회하지도 않습니다.

![100 ms마다 한 글자씩 입력하면, 디바운스는 700 ms 시점에 Guide를 조회합니다. 여기서의 스로틀 규칙에 따르면 0 ms에 G, 300 ms에 Guid를 조회합니다](./images/frontend-backend-interaction-interview-questions/debounce-throttle.svg)

눈치채셨나요? 마지막 글자 `e`를 입력했을 때는 `Guid`를 조회한 지 겨우 100 ms밖에 지나지 않아, `Guide`를 조회하는 요청은 아예 나가지 않았습니다. 위의 디바운스로 바꾸면 입력을 멈추고 300 ms 뒤에 조회하는 것이 정확히 `Guide`입니다.

### 디바운스를 적용했는데도 요청 순서가 뒤바뀌는 문제가 생기는 이유는?

먼저 "电脑"(컴퓨터)를 검색하고(요청 A), 디바운스 시간보다 오래 멈췄다가 "包"(가방) 글자를 추가했습니다(요청 B). B가 먼저 반환되어 페이지에는 이미 "电脑包"(컴퓨터 가방) 검색 결과 2건이 표시되었습니다. 잠시 후 A도 반환되어 목록이 다시 "电脑" 검색 결과 30건으로 바뀝니다.

디바운스는 요청 횟수를 줄여 주지만, 이미 나간 요청이 어떤 순서로 반환될지는 제어하지 못합니다.

비교적 간단한 방법은 조회할 때마다 증가하는 일련번호를 부여하는 것입니다. 방금 그 순서대로 두 요청을 다시 한 번 실행해 봅시다.

![电脑包(컴퓨터 가방) 조회가 먼저 2건의 결과를 반환하고, 요청 일련번호를 대조하면 늦게 도착한 电脑(컴퓨터) 검색 결과 30건은 이를 덮어쓰지 못합니다](./images/frontend-backend-interaction-interview-questions/latest-search.svg)

A의 일련번호는 1인데 마지막 조회의 일련번호는 이미 2입니다. **두 일련번호가 같을 때만 목록을 갱신합니다.**

[`Promise.withResolvers()`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers)를 지원하는 브라우저의 콘솔에서 아래 코드를 실행해 보세요. 여기서는 두 개의 Promise로 두 번의 요청을 흉내 내어, 어느 요청이 먼저 반환될지 직접 정합니다.

```js
(async () => {
  const a = Promise.withResolvers();
  const b = Promise.withResolvers();
  let latest = 0;
  let result;

  async function search(pending) {
    const id = ++latest;
    const page = await pending;
    if (id === latest) result = page;
  }

  const first = search(a.promise);
  const second = search(b.promise);

  b.resolve({ keyword: "电脑包", total: 2 });
  await second;
  a.resolve({ keyword: "电脑", total: 30 });
  await first;

  console.log(result); // { keyword: "电脑包", total: 2 }
})();
```

`if (id === latest)` 판단을 지우고 `result = page`만 남긴 채 다시 실행하면 결과가 `{ keyword: "电脑", total: 30 }`으로 바뀝니다.

실제 개발에서는 목록 데이터뿐 아니라 **오류 메시지와 로딩 상태에도 같은 판단**을 해야 합니다. 예를 들어 B가 아직 반환되지 않았는데 A가 먼저 끝나고, A의 `finally`에서 `loading`을 곧바로 `false`로 바꿔 버리면 로딩 표시가 너무 일찍 사라집니다.

입력 내용이 바뀌는 즉시 이전 조회 결과를 무효로 처리해야 한다면, 입력하는 시점에 일련번호를 갱신해야 합니다. 디바운스 시간이 끝난 뒤에 갱신하면 그 사이에는 이전 요청이 여전히 목록을 갱신할 수 있습니다. `fetch`를 쓴다면 [`AbortController`](https://developer.mozilla.org/zh-CN/docs/Web/API/AbortController/abort)로 이전 요청을 취소할 수도 있습니다.

### 중복 제출은 어떻게 막을까? 프런트엔드에서 버튼을 비활성화하면 충분할까?

충분하지 않습니다. 버튼 비활성화는 사용자가 제출 버튼을 연속해서 누르는 것을 막아 줄 뿐입니다. 백엔드가 이미 성공적으로 처리했는데 네트워크 문제로 응답이 클라이언트에 도달하지 못했고, 사용자가 잠시 기다리다가 다시 제출했다면 어떻게 될까요?

여기에는 [API 멱등성](../high-availability/idempotency.md)이 관련됩니다. 같은 작업은 한 번 실행하든 여러 번 실행하든 시스템에 미치는 영향이 같아야 합니다.

예를 들어 주문을 생성할 때 첫 제출 전에 고유한 요청 번호를 생성해 둘 수 있습니다. 백엔드는 사용자 ID와 요청 번호에 복합 유니크 인덱스를 걸어 주문이 중복 생성되는 것을 막을 수 있습니다. 중복 요청을 받으면 요청 파라미터도 대조해야 합니다. 파라미터가 같다면 이미 있는 처리 결과를 반환하거나 처리 중이라고 안내합니다. 같은 요청 번호인데 파라미터가 달라졌다면 거부해야 합니다.

7번 사용자가 주문할 때 쓴 요청 번호가 A이고 주문이 이미 데이터베이스에 기록되었는데 응답이 유실되었다고 가정합시다. 상품과 수량은 그대로인데 재시도하면서 요청 번호를 B로 바꾸면, 방금 추가한 유니크 인덱스가 이를 막아 줄까요?

![첫 번째 주문에서 (7, A)가 이미 기록되었습니다. 재시도 때 A를 그대로 쓰면 기존 레코드에 걸리지만, B를 쓰면 (7, B)가 되어 기존 레코드의 유일성 제약을 받지 않으므로 주문이 또 생성될 수 있습니다](./images/frontend-backend-interaction-interview-questions/retry-request-id.svg)

데이터베이스에 이미 `(7, A)`가 있으니 `(7, B)`를 하나 더 삽입하는 것은 당연히 문제가 없습니다. 따라서 **같은 작업을 재시도할 때는 원래의 요청 번호를 재사용해야 합니다.**

또한 **요청 시간 초과가 백엔드 처리 실패를 뜻하는 것은 아닙니다.** 주문 생성 같은 작업은 API가 멱등성을 갖췄다는 확신이 없고 이전 요청이 효력을 냈는지 판단할 수도 없다면, 공통 요청 메서드에 [자동 재시도](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)를 설정하는 것을 권하지 않습니다.

::: details 두 사람이 동시에 같은 주문을 승인하면, 요청 번호로 해결할 수 있을까?

두 승인자의 요청 번호는 서로 다르므로 두 요청 모두 요청 번호의 유일성 검증을 통과합니다. 같은 승인 회차에는 한 사람만 통과시킬 수 있다고 가정하면, 업데이트할 때 승인 회차와 상태라는 두 조건을 추가할 수 있습니다.

```sql
UPDATE purchase_order
SET status = 'approved', approver_id = ?
WHERE id = ? AND approval_round = ? AND status = 'pending';
```

MySQL 8.4.8, InnoDB, `REPEATABLE READ`로 간단히 테스트했습니다. 두 트랜잭션이 같은 회차의 승인 대기 주문을 조회한 상태에서 첫 번째 트랜잭션이 먼저 업데이트하고, 두 번째 트랜잭션의 업데이트가 블로킹된 뒤에 첫 번째 트랜잭션을 커밋했습니다.

- 주문 ID만으로 업데이트하면 두 트랜잭션이 각각 1행씩 갱신했고, 주문에 최종 저장된 것은 두 번째 승인자의 ID였습니다.
- 회차와 상태를 추가하면 첫 번째 트랜잭션은 1행을, 두 번째 트랜잭션은 0행을 갱신했습니다. 두 번째 트랜잭션이 락을 얻었을 때 주문 상태는 이미 `status = 'pending'` 조건을 만족하지 않았기 때문입니다.

업데이트에 성공했을 때만 승인 통과 기록을 쓴다면, 두 방식은 각각 2건과 1건의 기록을 만들어 냅니다. 테스트가 주문의 최종 상태가 승인 완료인지만 판단한다면 두 방식 모두 테스트를 통과합니다.

승인 회차는 왜 판단해야 할까요? 주문이 반려된 뒤 다시 제출되면 상태가 다시 승인 대기로 바뀌는데, 이때 이전 회차의 요청이 이 주문을 승인해서는 안 되기 때문입니다.

:::

### 프런트엔드에서 이미 폼 검증을 했는데, 백엔드도 검증해야 할까?

당연히 해야 합니다! 프런트엔드 검증은 사용자에게 즉시 피드백을 주고 불필요한 요청을 줄여 줍니다. 하지만 백엔드가 받는 요청이 반드시 우리가 만든 페이지에서 온 것은 아닙니다.

비밀번호 변경을 예로 들면, 프런트엔드는 두 번 입력한 새 비밀번호가 일치하는지, 길이가 요건에 맞는지 판단할 수 있습니다. 백엔드도 마찬가지로 새 비밀번호가 요건에 맞는지 검증해야 하고, 현재 사용자의 신원도 확인해야 합니다.

[프런트엔드·백엔드 데이터 검증](../system-design/security/data-validation.md)에 대해서는 전에 따로 글을 써 두었으니 여기서는 더 다루지 않겠습니다.

### 프런트엔드에서 이미 버튼 권한을 제어했는데, 백엔드도 권한을 검증해야 할까?

해야 합니다. 페이지를 열었을 때는 사용자에게 권한이 있었지만, 잠시 뒤 관리자가 권한을 회수했는데 페이지를 새로고침하지 않았다면 버튼은 그대로 남아 있습니다.

또한 **승인 권한이 있으면 모든 사람의 신청을 승인할 수 있을까요?** 부서장은 자기 부서 직원이 제출한 신청만 승인할 수 있다고 규정했다면, 백엔드는 현재 사용자에게 승인 권한이 있는지 검증하는 것 외에, 이 신청이 그가 관리하는 부서에 속하는지도 판단해야 합니다.

이 부분은 [권한 검증](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)을 할 때 놓치기 쉬운 곳이기도 합니다. 사용자가 이 API를 호출할 수 있는지만 확인하고, 사용자가 이 데이터를 조작할 수 있는지는 확인하지 않는 것입니다.

### 파일 다운로드는 성공했는데 열어 보니 오류 메시지가 들어 있는 이유는?

`response.blob()`은 응답 본문을 Blob 객체로 읽어 냅니다. 백엔드가 반환한 CSV 파일도 Blob으로 변환할 수 있고, JSON 형식의 오류 메시지도 마찬가지로 변환할 수 있습니다.

API 명세상 내보내기에 성공하면 `text/csv`를, 내보내기 한도를 넘으면 JSON을 반환한다고 가정하면, 먼저 HTTP 상태 코드와 응답 헤더의 `Content-Type`을 확인해야 합니다. 반환된 것이 CSV 파일임을 확인한 뒤에 저장하고, 그렇지 않으면 API 명세에 따라 오류 메시지를 파싱해 사용자에게 안내해야 합니다.

**Network에서는 분명히 `Content-Disposition`이 보이는데, 왜 프런트엔드에서 파일명을 가져올 수 없을까?**

교차 출처 요청에서는 브라우저가 기본적으로 `Content-Disposition` 응답 헤더를 JavaScript에 노출하지 않습니다. 서버는 [`Access-Control-Expose-Headers`](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Reference/Headers/Access-Control-Expose-Headers)로 프런트엔드가 읽을 수 있는 응답 헤더를 명시적으로 지정할 수 있습니다.

```http
Access-Control-Expose-Headers: Content-Disposition
```

## AI 보조 개발

### AI에게 백엔드 API를 바탕으로 프런트엔드 페이지를 생성하게 하려면 어떤 정보를 제공해야 할까?

프로젝트에 이미 비슷한 페이지가 있다면, AI가 그 페이지를 우선 참고하게 하시길 권합니다. 특히 어떤 공통 컴포넌트를 썼는지, 백엔드 API를 어떻게 호출하는지, 예외를 어떻게 처리하는지 살펴보게 하세요.

그 밖에 AI에게 제공해야 할 정보는 두 종류입니다.

- **API는 어떻게 정의되어 있는가?** OpenAPI 문서와 요청·응답 예시를 제공할 수 있습니다. AI가 백엔드 코드를 읽을 수 있다면 해당 Controller, DTO, API 테스트를 보게 할 수도 있습니다.
- **페이지가 구현해야 할 기능은 무엇인가?** 예를 들어 내보내기 버튼을 누르면 현재 페이지를 내보내는지, 체크한 데이터를 내보내는지, 필터 조건에 맞는 모든 데이터를 내보내는지에 따라 코드가 상당히 달라집니다.

페이징 API의 페이지 번호가 0부터인지 1부터인지는 API 문서나 코드에서 답을 찾을 수 있습니다. 하지만 필터 조건을 바꾼 뒤 첫 페이지로 돌아가야 하는지는 백엔드 코드를 샅샅이 뒤져도 답을 찾지 못할 수 있습니다.

### 프런트엔드 페이지와 Mock 데이터를 모두 AI가 생성했다면, 실제 API와 일치하는지 어떻게 판단할까?

AI가 작성한 페이지가 `res.items`로 목록 데이터를 가져오고, 생성한 Mock 데이터에서도 `items`를 쓴다면 테스트에는 당연히 문제가 없습니다.

실제 연동 시 백엔드가 반환한 데이터는 다음과 같습니다.

```json
{
  "code": 200,
  "data": {
    "records": [{ "id": "1", "name": "Guide" }],
    "total": 1
  }
}
```

**`res.items`를 `res.data.records`로 바꾸면 될까?**

`res`가 어떻게 만들어지는지도 봐야 합니다. 프로젝트의 Axios 응답 인터셉터가 이미 `response.data.data`를 반환하고 있다면, 페이지가 받는 것은 `{"records":[...],"total":1}`이므로 `res.records`로 바로 목록 데이터를 가져올 수 있습니다.

제안드리는 것이 하나 있습니다. 가능하면 백엔드 API 테스트나 민감 정보를 제거한 실제 응답에서 데이터를 하나 뽑아 샘플로 삼으세요. 위 JSON을 그대로 가져다 쓸 수 있는지는 Mock하는 계층이 어디인지에 달려 있습니다.

![HTTP API를 Mock하면 응답 인터셉터가 data 안의 records와 total을 꺼내고, 조회 메서드를 Mock하면 이 두 필드를 곧바로 페이지에 넘깁니다](../images/oss/github/javaguide/interview-preparation/mock-response-layers.webp)

HTTP API를 Mock할 때는 완전한 응답 본문을 그대로 써도 됩니다. 응답 인터셉터가 `data`를 대신 꺼내 주기 때문입니다. 반면 페이지가 호출하는 조회 메서드를 Mock하면 응답 인터셉터가 실행될 기회가 없습니다. 이때 JSON 전체를 페이지에 돌려주면 `res.records`로는 `undefined`만 얻게 됩니다.

AI가 프런트엔드를 어떻게든 동작시키려고 백엔드의 `records`를 슬쩍 `items`로 바꿔 버렸다면, [이전 버전 페이지가 정상적으로 동작하는지](./spring-dto-compatibility.md)도 함께 따져 봐야 합니다.

### AI가 프런트엔드·백엔드 연동 문제를 조사하도록 도우려면?

같은 API를 Postman으로 호출하면 정상인데 브라우저로 호출하면 실패한다고 합시다. AI에게 "API가 안 된다"고만 말하면 AI도 추측할 수밖에 없습니다.

두 요청의 메서드, URL, 요청 헤더, 파라미터, 응답 내용을 한데 모아 비교하고, 해당하는 백엔드 로그와 함께 조사할 수 있습니다. 예를 들어 두 요청 모두 POST인데 하나는 폼으로 제출하고 다른 하나는 JSON으로 전송한 경우입니다. AI에게 해당 Controller 메서드를 찾아 백엔드가 파라미터를 어떻게 받는지 보게 하면 원인을 찾을 수 있는 경우가 많습니다.

한 가지 주의하실 점이 있습니다. 브라우저에서 복사한 cURL 명령에는 `Cookie`, `Authorization` 같은 민감 정보가 포함될 수 있습니다. AI에게 보내기 전에 반드시 마스킹하세요. 로그인 문제를 조사할 때는 요청 헤더 이름은 남기고 Cookie와 Token을 실었는지 여부만 표기한 뒤, 구체적인 값은 지우면 됩니다.

### AI가 프런트엔드 Bug를 제대로 고쳤는지 어떻게 판단하나요?

필터 조건을 바꾸면 목록이 비는 문제를 예로 들어 보겠습니다. AI가 내놓은 해결 방안이 "조회 결과가 비어 있으면 1페이지를 다시 조회한다"라고 해 보겠습니다. 원래 조회되지 않던 7건의 데이터가 실제로 보이게 됩니다.

**그런데 존재하지 않는 사용자 이름을 검색하면 어떻게 될까요?** 1페이지도 비어 있으므로, 이 로직대로 작성하면 페이지가 계속 요청을 보낼 수 있습니다.

Network 탭을 열어 페이지에 데이터가 있는지만 보지 말고, 요청이 몇 번 나갔는지와 요청마다 어떤 페이지 번호가 실렸는지도 확인하시길 권합니다. 필터 조건을 바꾸면 곧바로 1페이지를 조회해야 하고, 조회되는 데이터가 없으면 빈 목록을 보여 주어야 합니다. 그다음 여러 페이지에 걸친 데이터가 있는 필터 조건을 하나 골라 2페이지를 눌러 보고, 이번 요청에 `page=2`가 실렸는지 확인합니다. AI가 모든 조회의 페이지 번호를 1로 고정해 버렸다면, 필터 조건 전환만 테스트해서는 발견할 수 없습니다.

### AI가 생성한 테스트 케이스가 유효한지 어떻게 판단하나요?

예를 들어 요구 사항이 필터 조건에 맞는 모든 구매 주문을 내보내는 것이라고 해 보겠습니다. 조건에 맞는 주문은 모두 23건이고 한 페이지에 10건씩 보여 주는데, 내보내기를 눌렀더니 파일에는 10건뿐입니다.

요청 파라미터를 살펴보니, AI가 목록 조회에 쓰던 `page=2`와 `pageSize=10`을 내보내기 API에 그대로 넘겼고, 백엔드도 페이지 조회 방식을 그대로 써서 2페이지만 내보낸 것이었습니다. 테스트가 파일이 다운로드되었는지만 확인한다면 이 Bug는 발견할 수 없습니다.

**그럼 내보낸 주문이 23건인지 확인하면 충분하지 않을까요?**

자기 부서 주문 한 건이 빠지고 다른 부서 주문 한 건이 들어갔는데도 건수는 여전히 23건일 수 있습니다.

테스트 데이터에 내보내면 안 되는 주문 3건을 추가로 넣어 둘 수 있습니다. 각 주문은 조건 하나만 다르게 합니다. 한 건은 상태가 맞지 않고, 한 건은 키워드가 맞지 않으며, 나머지 한 건은 다른 부서에 속하게 합니다. 자기 부서 주문만 볼 수 있는 계정으로 2페이지에서 내보내기를 누르고, 파일 속 주문 번호를 읽어 미리 준비해 둔 23개 주문 번호와 각각 정렬한 뒤 하나씩 비교합니다.

AI에게 Bug 수정을 맡길 때 써 볼 만한 검증 방법이 하나 더 있습니다. **같은 회귀 테스트를 수정 전 코드와 수정 후 코드에 각각 돌려 보는 것입니다.** 수정 전에는 문제가 재현되어야 하고, 수정 후에는 테스트가 통과해야 합니다. 수정 전에도 통과한다면, 그 테스트가 문제가 생긴 코드 부분을 실제로 다루고 있는지 살펴봐야 합니다.

관심 있는 분은 브라우저 콘솔에서 [주문 번호를 대조하는 코드](./ai-generated-tests.md#파일을-다운로드했는데-파일-속-데이터가-맞는지-어떻게-판단할까)를 실행해 보시기 바랍니다. `["3", "2", "1"]`, `["1", "2", "4"]`, `["1", "2", "2"]`는 모두 3개의 레코드인데, 왜 첫 번째 조합만 통과할까요?

<!-- @include: @article-footer.snippet.md -->
