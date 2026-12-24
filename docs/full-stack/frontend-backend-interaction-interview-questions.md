---
title: 백엔드 개발자가 꼭 알아야 할 프론트엔드·백엔드 연동 면접 질문
description: 백엔드 개발자가 알아야 할 프론트엔드·백엔드 연동 면접 질문을 정리했습니다. Fetch와 Axios, 요청 파라미터 전달, 긴 정수형 ID 정밀도 손실, 크로스 도메인, Cookie, 요청 순서 뒤바뀜, API 멱등성, AI가 생성한 프론트엔드 코드와 Mock 데이터를 점검하는 방법까지 다룹니다.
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

이 글은 **프론트엔드·백엔드 연동 관련 자주 나오는 면접 질문 20개**를 정리했습니다. 요청 파라미터와 응답 데이터, 크로스 도메인, 로그인 상태, 페이징 조회, 중복 제출 등 백엔드 개발자가 연동 테스트 과정에서 자주 마주치는 문제를 다룹니다.

예를 들어 같은 결재 건에 대해 프론트엔드는 API가 200을 반환했다고 하고, 백엔드는 403을 반환했다고 말합니다. 두 사람 모두 틀리지 않았을 수 있습니다. 브라우저의 Network(네트워크) 패널을 열어 보면 HTTP 상태 코드는 200인데, 응답 본문 안의 비즈니스 상태 코드 `code`가 403인 경우가 있기 때문입니다.

면접관이 이어서 이렇게 물을 수도 있습니다. **HTTP 상태 코드가 실제로 403일 때, `fetch`로 요청을 보내면 반드시 `catch`로 들어갈까요?**

## 요청과 응답

### Fetch와 Axios는 무엇이 다른가요?

Fetch는 브라우저가 기본으로 제공하는 API이고, Axios는 HTTP 클라이언트 라이브러리입니다. 평소 API 연동 작업을 할 때는 두 도구가 HTTP 에러 상태 코드를 처리하는 방식의 차이에 특히 주의해야 합니다. 아래에서는 API가 JSON 데이터를 반환한다고 가정하고, `res`는 `await`로 받은 응답이라고 하겠습니다.

| 비교 항목            | Fetch                        | Axios            |
| -------------------- | ---------------------------- | ---------------- |
| 사용 방법            | 브라우저가 기본으로 지원     | 별도로 설치 필요 |
| JSON 데이터 가져오기 | `await res.json()`           | `res.data`       |
| 404, 500 등 응답 수신 | 여전히 `Response` 객체를 받음 | 기본적으로 `catch`로 진입 |
| 요청·응답 인터셉터   | 직접 래핑해야 함             | 기본 내장        |

이미 있는 프로젝트를 넘겨받았다면, 먼저 요청 메서드를 어떻게 래핑했는지 살펴보시길 권합니다. 예를 들어 Axios 인스턴스에 `validateStatus: status => status < 500`이 설정되어 있으면 404도 성공 분기로 들어갑니다. 응답 인터셉터 역시 호출하는 쪽이 받는 결과를 바꿀 수 있습니다.

### fetch 요청이 404나 500을 반환하면 catch로 들어가나요?

**`fetch`는 HTTP 상태 코드가 404나 500이라는 이유로 예외를 던지지 않습니다.** 앞에서 언급한 403도 마찬가지입니다.

```js
try {
  await fetch(url, { method: "POST" });
  showSuccess("审批成功"); // 승인 성공
} catch (error) {
  showError("审批失败"); // 승인 실패
}
```

백엔드가 승인을 거부하고 403을 반환했더라도 `await fetch(...)`는 여전히 `Response` 객체를 받을 수 있고, 다음 줄에서 `showSuccess("审批成功")`가 실행됩니다.

네트워크 끊김, 요청 취소, 브라우저의 크로스 도메인 검사 실패 등이 발생하면 `fetch`가 반환한 Promise가 거부(reject)될 수 있습니다. 이때는 `await fetch(...)`가 예외를 던지고 `catch`로 들어갑니다.

![fetch가 HTTP 403을 받았을 때와 네트워크가 끊겼을 때의 실행 결과 비교](../images/oss/github/javaguide/interview-preparation/fetch-http-vs-network.webp)

403도 `catch`로 들어가게 하려면 공통 요청 메서드에서 `response.ok`를 확인하면 됩니다. HTTP 상태 코드가 200~299 사이일 때만 이 값이 `true`입니다.

```js
async function requestJSON(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw Object.assign(new Error("HTTP " + response.status), {
      status: response.status,
    });
  }
  if (response.status === 204) return;
  return response.json();
}
```

`fetch`를 `requestJSON`으로 바꾸면 호출하는 쪽에서 `error.status`를 보고 "승인 권한이 없습니다"라고 안내할 수 있습니다. 여기서는 성공하면 JSON을 반환하고, 내용이 없으면 204를 반환하기로 약속했습니다. 200이 반환되었는데 응답 본문이 비어 있는 경우에도 `response.json()`을 호출하면 오류가 납니다.

**HTTP 상태 코드가 200이더라도 API가 비즈니스 상태 코드를 어떻게 약속했는지 확인해야 합니다.** 아래 JSON은 정상적으로 파싱되지만 승인은 실패한 경우입니다.

```json
{ "code": 403, "message": "没有审批权限" }
```

프로젝트에서 이미 Axios 응답 인터셉터로 `code`를 일괄 판단하고 있다면, 해당 Axios 인스턴스를 그대로 재사용하면 됩니다. [가져오는 요청 메서드가 달라지면](./javascript-typescript-for-backend.md#import-한-줄만-바꿨는데-왜-목록이-비었을까) 기존에 작성해 둔 예외 처리 로직을 쓰지 못할 수도 있습니다.

### 프론트엔드에서 분명히 파라미터를 보냈는데 백엔드는 왜 받지 못하나요?

파라미터 이름뿐만 아니라 **파라미터가 어디에 들어 있는지**도 확인해야 합니다. Network에서 요청을 열고 Payload 탭으로 전환해 보면, 아래 두 POST 요청은 모두 `name`을 보냈고 값도 모두 `Guide`입니다.

![URL 쿼리 파라미터와 JSON 요청 본문에 있는 name 비교](https://oss.javaguide.cn/github/javaguide/interview-preparation/network-name-payload.webp)

- 위쪽은 `POST /users?name=Guide`로, `name`이 URL의 쿼리 파라미터(Query String Parameters)에 있습니다.
- 아래쪽의 `name`은 요청 본문(Request Payload)에 있습니다. Headers 탭으로 전환하면 `Content-Type`이 `application/json`인 것을 확인할 수 있습니다.

백엔드가 URL에서만 `name`을 꺼낸다면 두 번째 요청에서는 당연히 값을 얻지 못합니다. 연동 테스트를 할 때는 브라우저에서 실제로 전송된 요청과 백엔드에서 파라미터를 받는 코드를 나란히 놓고 대조해 보시기를 권합니다.

Spring MVC를 예로 들면, 첫 번째 방식은 `@RequestParam("name")`으로 파라미터를 받을 수 있습니다. 두 번째 방식은 보통 [`@RequestBody`로 요청 본문을 받으며](../system-design/framework/spring/spring-common-annotations.md#파라미터-바인딩), `@RequestParam`은 JSON 안에서 이 필드를 찾지 않습니다.

### Java의 Long을 프론트엔드로 전달하면 왜 정밀도를 잃을 수 있나요?

Java에서 `long`이 표현할 수 있는 최댓값은 `2⁶³ - 1`이고, JavaScript에서 `Number`가 표현할 수 있는 최대 안전 정수는 `2⁵³ - 1`, 즉 `9007199254740991`입니다. 이 범위를 넘으면 서로 이웃한 두 정수가 같은 수로 취급될 수 있습니다.

브라우저 콘솔에서 직접 해 보세요.

```js
const data = JSON.parse('{"id":9007199254740993}');
console.log(data.id); // 9007199254740992
```

![같은 long형 ID를 숫자와 문자열로 각각 파싱한 결과](./images/frontend-backend-interaction-interview-questions/long-id-precision.svg)

**정밀도는 `JSON.parse` 단계에서 이미 손실됩니다.** 그 뒤에 `String(data.id)`를 호출해도 얻는 값은 `"9007199254740992"`입니다.

레코드를 식별하는 용도로만 쓰는 ID, 예를 들어 [스노우플레이크 알고리즘](../distributed-system/distributed-id.md)으로 생성한 ID라면, 백엔드가 `{"id":"9007199254740993"}`처럼 문자열로 곧바로 반환하고 프론트엔드도 문자열로 받는 방식을 권장합니다.

문제를 점검할 때는 Network의 Response에서 원본 응답을 열어, ID 양쪽에 큰따옴표가 있는지 확인해 보세요. TypeScript의 `id: number`를 `id: string`으로 바꾸는 것만으로는 백엔드가 반환하는 JSON이 달라지지 않습니다.

## 크로스 도메인과 로그인 상태

### 동일 출처 정책이란 무엇인가요? 어떤 경우에 크로스 도메인이 되나요?

두 URL의 **프로토콜, 호스트, 포트**가 모두 같으면 두 URL은 동일 출처(same origin)라고 합니다. 하나라도 다르면 출처가 다르며, 이것이 평소에 말하는 크로스 도메인입니다.

현재 페이지 주소가 `https://a.test/x`라고 가정해 보겠습니다.

| URL                     | 동일 출처 여부 | 이유                       |
| ----------------------- | -------------- | -------------------------- |
| `https://a.test/y`      | 예             | 경로만 다름                |
| `https://b.test/x`      | 아니요         | 호스트가 다름              |
| `http://a.test/x`       | 아니요         | 프로토콜과 기본 포트가 다름 |
| `https://a.test:8080/x` | 아니요         | 포트가 다름                |

브라우저의 **동일 출처 정책**은 한 출처의 JavaScript가 다른 출처의 데이터를 읽는 것을 제한합니다. 프론트엔드와 백엔드의 출처가 다를 때, 서버는 CORS(교차 출처 리소스 공유)를 통해 어떤 출처가 응답을 읽을 수 있는지 브라우저에 알려 줄 수 있습니다.

페이지가 `http://localhost:5173`에 있고 API가 `http://localhost:8080`에 있다면, Network의 Headers에서 요청 헤더와 응답 헤더를 대조해 볼 수 있습니다.

- 브라우저가 보내는 요청 헤더는 `Origin: http://localhost:5173`입니다.
- 서버가 이 페이지에서 응답을 읽도록 허용하려면 `Access-Control-Allow-Origin: http://localhost:5173`을 반환하면 됩니다.

여기에 넣는 값은 **프론트엔드 페이지의 출처**이며, 백엔드의 `http://localhost:8080`을 넣으면 여전히 크로스 도메인 오류가 발생합니다.

### 브라우저는 왜 먼저 OPTIONS 요청을 보내나요?

이것은 브라우저가 자동으로 보내는 **프리플라이트 요청(Preflight Request)**으로, 서버가 현재 페이지에서 지정한 메서드와 요청 헤더로 이 리소스에 크로스 도메인 접근을 하는 것을 허용하는지 확인하기 위한 것입니다.

단순 요청은 바로 보낼 수 있습니다. 다음 두 가지 변경은 모두 크로스 도메인 프리플라이트를 발생시킵니다.

- GET 요청에 `Authorization` 요청 헤더를 추가합니다.
- POST 요청이 원래는 일반적인 `application/x-www-form-urlencoded` 폼 데이터만 제출했는데, `Content-Type`을 `application/json`으로 바꿉니다.

크로스 도메인으로 JSON 데이터를 제출하는 경우를 예로 들면, 사용할 수 있는 프리플라이트 캐시가 없을 때 브라우저는 먼저 다음과 같은 요청을 보냅니다.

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

![OPTIONS 프리플라이트를 통과한 뒤에야 브라우저가 POST로 JSON 데이터를 제출합니다](./images/frontend-backend-interaction-interview-questions/cors-preflight.svg)

프리플라이트를 통과한 뒤에야 브라우저는 JSON 데이터가 담긴 POST 요청을 보냅니다. `Access-Control-Max-Age: 600`은 프리플라이트 결과를 600초 동안 캐시할 수 있다는 뜻이며, 브라우저 자체도 최대 캐시 시간을 제한합니다.

### 왜 Postman으로 호출하면 정상인데 브라우저에서는 CORS 오류가 날까?

브라우저는 동일 출처 정책(Same-Origin Policy)을 적용하지만, Postman 데스크톱 클라이언트는 HTTP 요청을 직접 보내므로 이런 제한이 없습니다.

먼저 Network 탭에서 **업무 요청이 실제로 나갔는지** 확인해 보시기 바랍니다.

| Network에서 보이는 현상                       | 어디부터 확인할까                                                                                                                                  |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| OPTIONS만 있고 401이 반환됨                   | 사전 요청(preflight)에는 로그인 Cookie가 없고, `Access-Control-Request-Headers`에도 요청 헤더 이름만 있을 뿐 Token은 없습니다. 로그인 검증이 사전 요청을 차단하고 있지 않은지 확인하세요 |
| OPTIONS는 204를 반환했는데 뒤이은 POST가 나가지 않음 | 사전 요청의 요청 헤더와 응답 헤더를 대조하여, 서버가 현재 출처(Origin), 요청 메서드, 요청 헤더를 허용하는지 확인하세요                                 |
| POST가 이미 나갔고 심지어 200이 반환됨        | POST 응답의 `Access-Control-Allow-Origin` 등 CORS 응답 헤더를 확인하세요. OPTIONS에만 설정하는 것으로는 부족합니다                                   |

마지막 경우는 특히 주의해야 합니다. 브라우저는 JavaScript가 응답을 읽지 못하게 막지만, 백엔드는 이미 데이터를 데이터베이스에 기록했을 수 있기 때문입니다.

### 로그인에 성공했는데 왜 이후 요청에는 Cookie가 실리지 않을까?

저는 보통 두 단계로 나누어 점검합니다.

1. Network에서 로그인 요청을 찾아 응답 헤더에 `Set-Cookie`가 있는지 확인하고, Application → Cookies에서 **브라우저가 Cookie를 저장했는지** 확인합니다. 저장되지 않았다면 로그인 요청의 Cookies 탭에서 차단된 이유를 볼 수 있습니다.
2. 이후 업무 요청을 열어 **요청 헤더에 `Cookie`가 있는지** 확인합니다. 없다면 요청의 도메인, 경로, 프로토콜 등이 Cookie의 `Domain`, `Path`, `Secure`, `SameSite` 등의 속성 요건을 충족하는지 확인합니다.

앞에서 언급한 `http://localhost:5173`과 `http://localhost:8080`은 같은 사이트(same-site)이지만 포트가 달라 여전히 교차 출처(cross-origin)입니다. 기본 `fetch`의 `credentials` 기본값은 `same-origin`입니다.

**로그인과 이후 업무 요청이 모두 교차 출처라면, 두 요청 모두에 `credentials: "include"`를 설정해야 합니다.** 첫 번째 요청에서는 브라우저가 서버가 설정한 Cookie를 받아들이도록 해야 하고, 두 번째 요청에서는 그 Cookie를 실어 보내야 합니다. Axios를 쓴다면 `withCredentials: true`를 설정하면 됩니다.

서버도 자격 증명(credentials)을 포함한 교차 출처 요청을 허용해야 합니다. 이때 `Access-Control-Allow-Origin`은 `*`로 설정할 수 없고, 허용할 출처를 명시적으로 지정해야 합니다.

```http
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Credentials: true
```

사이트를 넘나드는(cross-site) `fetch` 요청에 Cookie를 실으려면 보통 `SameSite=None; Secure`를 설정해야 하며, 브라우저의 서드파티 Cookie 제한도 함께 고려해야 합니다. Cookie로 인증하는 프로젝트라면 CSRF 방어도 반드시 갖춰야 합니다.

덧붙이면, `HttpOnly`가 제한하는 것은 JavaScript가 `document.cookie` 등으로 Cookie를 읽는 행위입니다. 전송 조건만 충족하면 브라우저는 여전히 이 Cookie를 자동으로 실어 보냅니다.

### Token으로 로그인했는데 왜 페이지를 새로고침하면 401이 반환될까요?

먼저 401을 반환한 것이 프리플라이트(preflight) 요청인지 비즈니스 요청인지 확인합니다. 전자라면 위에서 설명한 CORS 문제 점검 방법을 따르고, 후자라면 Network 탭에서 Preserve log(로그 유지)를 체크한 뒤 새로고침 전후 두 요청의 `Authorization` 요청 헤더를 비교해 볼 수 있습니다.

- **새로고침 후 Token이 전달되지 않는 경우**, 먼저 프런트엔드가 Token을 어디에서 가져오는지 확인합니다. JavaScript 변수에만 저장된 Token은 페이지를 새로고침하면 사라집니다. 프로젝트에 로그인 상태를 복원하는 로직이 있다면, 요청을 보내는 시점에 복원이 끝났는지도 함께 확인해야 합니다.
- **새로고침 후 Token이 전달되는 경우**, 백엔드 인증 로그를 바탕으로 토큰이 유효한지 확인하고, 만료된 것으로 확인되면 갱신(renew) 로직을 점검합니다. JWT를 사용한다면 [JWT 토큰 갱신 문제](../system-design/security/advantages-and-disadvantages-of-jwt.md#jwt-갱신-문제)를 참고하세요.

## 페이지네이션과 검색

### 페이징 API에 분명히 데이터가 있는데 목록이 비어 있는 이유는?

먼저 API가 반환한 것이 전체 건수(total)가 0보다 크다는 뜻인지, 현재 페이지에 실제로 데이터가 있다는 뜻인지부터 확인합니다.

```http
GET /api/users?page=3&pageSize=10&status=active HTTP/1.1
```

```json
{
  "records": [],
  "total": 7
}
```

여기서 페이지 번호는 1부터 시작합니다. 필터링 후 데이터가 모두 7건이고 페이지당 10건이니, 3페이지를 조회하면 당연히 비어 있습니다.

**페이징 컴포넌트에 1페이지로 표시되더라도, 실제로 나간 요청도 함께 확인해야 합니다.** 아래 코드가 실행되기 전 `query.page`의 값은 3이었습니다.

```js
const params = { ...query, status: "active" };
query.page = 1;
loadUsers(params);
```

첫 번째 줄에서 이미 `query.page`의 값이 `params.page`로 복사되었습니다. 두 번째 줄에서 `query.page`를 1로 바꾸면 페이징 컴포넌트는 따라서 바뀌지만, `loadUsers`에 전달되는 `params.page`는 여전히 3입니다.

![페이징 컴포넌트에는 1페이지가 표시되지만 실제 요청은 여전히 3페이지](./images/frontend-backend-interaction-interview-questions/page-snapshot.svg)

필터 조건을 바꿀 때는 `{ ...query, status: "active", page: 1 }`로 새 파라미터를 직접 만들고, 페이징 컴포넌트와 요청 메서드 모두 이 파라미터를 사용하게 하면 됩니다. 페이지 번호를 바꿨는데 오히려 요청이 두 번 나가는 이유는 [Vue와 React의 페이징 조회](./vue-react-for-backend.md#필터를-한-번만-눌렀는데-왜-백엔드에는-요청이-두-번-들어왔을까)에서 확인할 수 있습니다.

`records`에 이미 데이터가 들어 있다면, 프런트엔드가 읽는 필드명과 요청 메서드의 반환값을 확인해 보세요.

### 필터 조건을 초기화했는데 왜 오히려 데이터가 조회되지 않을까?

**파라미터를 전달하지 않은 경우와 빈 문자열을 전달한 경우, 백엔드의 처리 방식이 다를 수 있습니다.**

```http
GET /api/users?page=1&pageSize=10 HTTP/1.1
GET /api/users?page=1&pageSize=10&status= HTTP/1.1
```

첫 번째 요청은 `status`를 전달하지 않았고, 두 번째 요청은 `status`를 전달했지만 값이 빈 문자열입니다. 백엔드가 파라미터가 전달되지 않았을 때만 필터링을 해제한다면, 두 번째 요청은 상태가 빈 문자열인 사용자를 조회하게 됩니다.

Spring MVC에서 `@RequestParam(name = "status", required = false) String status`로 파라미터를 받을 때, 빈 문자열을 `null`로 변환하는 별도 설정이 없다면 첫 번째 요청에서는 `null`을, 두 번째 요청에서는 `""`를 받게 됩니다.

프론트엔드의 드롭다운은 "전체"를 빈 문자열로 표현하는 경우가 많습니다. 인터페이스 규약이 전체 조회 시 `status`를 전달하지 않는 것이라면, 이 파라미터를 명시적으로 제거해야 합니다.

```js
const params = new URLSearchParams({ page: 1, pageSize: 10, status: "" });
console.log(params.toString()); // page=1&pageSize=10&status=

params.delete("status");
console.log(params.toString()); // page=1&pageSize=10
```

공통 요청 메서드에서 `if (value)`로 파라미터를 필터링하는 것은 권장하지 않습니다. `false`와 `0`도 함께 걸러지기 때문입니다.

### 디바운스와 스로틀의 차이는?

**디바운스(Debounce)** 는 보통 사용자가 입력을 멈추고 일정 시간이 지난 뒤에 조회를 실행하는 방식으로 씁니다. 대기하는 동안 입력이 또 들어오면 타이머를 처음부터 다시 잽니다.

**스로틀(Throttle)** 은 함수가 실행되는 빈도를 제한합니다. 예를 들어 사용자가 페이지를 계속 아래로 스크롤하더라도 스크롤 이벤트를 처리하는 함수가 300 ms마다 최대 한 번만 실행되도록 합니다.

검색창에 100 ms마다 한 글자씩 입력하는 경우, 300 ms 디바운스와 스로틀을 각각 적용한 결과는 다음과 같습니다.

![Guide를 연속으로 입력할 때 디바운스와 스로틀이 각각 조회를 트리거하는 시점](./images/frontend-backend-interaction-interview-questions/debounce-throttle.svg)

그림의 스로틀은 첫 입력에서 바로 조회하고, 이후에는 마지막 조회로부터 300 ms가 지났을 때만 조회하며, 그렇지 않으면 건너뛰고 나중에 보충해서 조회하지도 않습니다. 마지막 글자 `e`를 입력했을 때는 `Guid`를 조회한 지 겨우 100 ms밖에 지나지 않아, `Guide`를 조회하는 요청은 아예 나가지 않았습니다. 이런 상황에서는 디바운스를 쓰는 편을 더 권장합니다.

### 디바운스를 적용했는데도 요청 순서가 뒤바뀌는 문제가 생기는 이유는?

디바운스는 요청 횟수를 줄여 주지만, 이미 나간 요청이 어떤 순서로 반환될지는 제어하지 못합니다.

먼저 "电脑"(컴퓨터)를 검색하고, 이어서 "电脑包"(컴퓨터 가방)를 검색합니다. 두 번째 조회가 먼저 반환되고, 첫 번째 조회가 나중에 반환됩니다. 이전 데이터가 새 데이터를 덮어쓰지 않게 하려면 조회할 때마다 증가하는 일련번호를 부여하고, **현재 요청의 일련번호가 마지막 조회의 일련번호와 같을 때만 목록을 갱신**하면 됩니다.

![요청 일련번호를 기준으로 나중에 반환된 "电脑"(컴퓨터) 검색 결과를 무시합니다](./images/frontend-backend-interaction-interview-questions/latest-search.svg)

`Promise.withResolvers()`를 지원하는 브라우저의 콘솔에서 아래 코드를 실행해 보세요. 여기서는 두 개의 Promise로 두 번의 요청을 흉내 내어, 어느 요청이 먼저 반환될지 직접 정합니다.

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

목록 데이터뿐 아니라 **오류 메시지와 로딩 상태에도 같은 판단**을 해야 합니다. 그렇지 않으면 이전 요청의 `finally`에서 `loading`을 `false`로 바꿔 버려, 새 요청이 아직 끝나지 않았는데도 로딩 표시가 사라집니다.

입력 내용이 바뀌는 즉시 이전 조회 결과를 무효로 처리해야 한다면, 입력하는 시점에 일련번호를 갱신해야 합니다. 디바운스 시간이 끝난 뒤에 갱신하면 그 사이에는 이전 요청이 여전히 목록을 갱신할 수 있습니다. `fetch`를 쓴다면 `AbortController`로 이전 요청을 취소할 수도 있습니다.

## 제출 및 내보내기

### 중복 제출은 어떻게 막을까? 프런트엔드에서 버튼을 비활성화하면 충분할까?

충분하지 않습니다. 버튼 비활성화는 연속 클릭을 막아 줄 뿐, 요청 시간 초과 뒤에 발생하는 중복 제출은 해결하지 못합니다. 요청 시간 초과는 프런트엔드가 결과를 제때 받지 못했다는 뜻일 뿐이며, 주문은 이미 성공적으로 생성되었을 수 있습니다.

백엔드가 요청 번호를 기준으로 [멱등성 검증](../high-availability/idempotency.md)을 한다면, **같은 작업을 재시도할 때는 원래의 요청 번호를 재사용해야 합니다.**

![같은 주문을 재시도할 때 요청 번호 A를 재사용하는 경우와 B로 바꾸는 경우의 차이](./images/frontend-backend-interaction-interview-questions/retry-request-id.svg)

위 그림에서 주문 테이블의 사용자 ID와 요청 번호는 복합 유니크 인덱스를 이룹니다. 데이터베이스에 이미 `(7, A)`가 있어도 `(7, B)`는 여전히 삽입에 성공합니다. 문제를 추적할 때는 두 요청을 대조해서, 인터셉터가 요청을 보낼 때마다 새 요청 번호를 생성하고 있지는 않은지 확인해 볼 수 있습니다.

API를 안전하게 재시도할 수 있는지 확실하지 않다면, 공통 요청 메서드에 자동 재시도를 추가하지 마세요.

::: details 두 사람이 동시에 같은 주문을 승인하면, 요청 번호로 해결할 수 있을까?

해결할 수 없습니다. 두 사람이 쓰는 요청 번호는 서로 다르기 때문입니다. 같은 승인 회차에는 한 사람만 통과시킬 수 있다면, 주문을 업데이트할 때 승인 회차와 상태라는 두 조건을 추가할 수 있습니다.

```sql
UPDATE purchase_order
SET status = 'approved', approver_id = ?
WHERE id = ? AND approval_round = ? AND status = 'pending';
```

MySQL 8.4.8, InnoDB, `REPEATABLE READ`로 간단히 테스트했습니다. 두 트랜잭션이 같은 회차의 승인 대기 주문을 조회했습니다. 첫 번째 트랜잭션이 먼저 업데이트하고, 두 번째 트랜잭션의 업데이트가 블로킹된 뒤에 첫 번째 트랜잭션을 커밋했습니다.

- 주문 ID만으로 업데이트하면 두 트랜잭션이 각각 1행씩 갱신했고, 최종 저장된 것은 두 번째 승인자의 ID였습니다.
- 회차와 상태를 추가하면 두 번째 트랜잭션이 락을 얻었을 때 주문이 이미 `status = 'pending'` 조건을 만족하지 않아 0행을 갱신했습니다. 회차를 추가하면 주문이 반려된 뒤 다시 제출되었을 때 이전 회차의 승인 요청이 다시 효력을 내는 것도 막을 수 있습니다.

업데이트에 성공했을 때만 승인 통과 기록을 쓴다면, 두 방식은 각각 2건과 1건의 기록을 만들어 냅니다. 화면에 표시되는 "승인 완료"만으로는 이 차이를 알 수 없습니다.

:::

### "전체 내보내기"를 눌렀는데 왜 2페이지만 내보내졌을까?

먼저 Network에서 목록 요청과 내보내기 요청의 파라미터를 비교해 보기를 권합니다. URL로 파라미터를 전달한다면 Payload의 Query string parameters를 보고, JSON으로 전달한다면 Request payload를 봅니다.

```http
GET /api/orders?keyword=Java&status=paid&page=2&pageSize=10 HTTP/1.1
GET /api/orders/export?keyword=Java&status=paid&page=2&pageSize=10 HTTP/1.1
```

필터링 결과가 주문 23건인데, 내보내기 요청에도 목록 요청과 똑같이 `page=2&pageSize=10`이 붙어 있습니다. 백엔드가 이 두 파라미터로 페이지네이션을 적용하므로, 내보내지는 것은 2페이지의 10건뿐입니다.

여기서 "전체 내보내기"란 필터 조건에 맞는 주문 전체를 내보낸다는 뜻이므로, **페이지네이션 파라미터는 제거하되 필터 조건은 유지해야 합니다**. 수정한 뒤 "전체 내보내기"를 다시 눌러 보고, 요청에 담긴 파라미터를 보며 계속 원인을 찾을 수 있습니다.

- `page`와 `pageSize`가 그대로 남아 있다면, [TypeScript 타입만 수정한 것은 아닌지](./javascript-typescript-for-backend.md#pick과-omit으로-객체의-속성을-삭제할-수-있을까) 확인해 보세요.
- 파라미터가 하나도 없다면, 원래 선택했던 키워드와 주문 상태도 함께 사라진 것입니다.
- `keyword=Java&status=paid`만 남았는데도 파일에 여전히 10건뿐이라면, 백엔드에 기본 페이지네이션이 있는지 이어서 확인합니다.

**내보낸 주문이 맞는지 어떻게 검증할까?**

먼저 필터 조건에 맞는 주문이 최소 두 페이지 분량이 되도록 합니다. 한 페이지에 다 표시된다면 "현재 페이지 내보내기"와 "전체 내보내기"의 결과가 같아지기 때문입니다.

총 건수만 보는 것도 충분하지 않습니다. 주문 한 건이 빠지고 다른 한 건이 중복으로 내보내져도 총 건수는 여전히 23건입니다.

![정렬 후 주문번호를 하나씩 대조해 22번 중복, 23번 누락을 발견한 모습](./images/frontend-backend-interaction-interview-questions/export-id-comparison.svg)

테스트를 작성할 때는 주문번호를 대조할 배열 두 개를 준비할 수 있습니다.

- `expectedIds`는 미리 준비한 테스트 데이터, 필터 조건, 계정 권한을 기준으로 정해지며, 내보내져야 할 모든 주문번호를 담습니다.
- `actualIds`는 실제로 다운로드한 파일에서 한 줄씩 읽어 오며, 중복된 주문번호도 그대로 유지합니다.

내보내기 순서에 요구 사항이 없다면 양쪽의 주문번호를 모두 문자열로 취급해 각각 정렬한 뒤 하나씩 비교하면 됩니다. Playwright로 단언문을 작성하면 한 줄이면 충분합니다.

```js
expect([...actualIds].sort()).toEqual([...expectedIds].sort());
```

### 파일 다운로드는 성공했는데 열어 보니 오류 메시지가 들어 있는 이유는?

`response.blob()`은 응답 본문을 Blob 객체로 읽어 냅니다. 백엔드가 반환한 CSV 파일도 Blob으로 변환할 수 있고, JSON 형식의 오류 메시지도 마찬가지로 변환할 수 있습니다.

API 명세상 내보내기에 성공하면 `text/csv`를, 내보내기 한도를 넘으면 JSON을 반환한다면, 다운로드 전에 먼저 HTTP 상태 코드와 응답 헤더의 `Content-Type`을 확인해야 합니다. 반환된 것이 CSV 파일임을 확인한 뒤에 저장하고, 그렇지 않으면 API 명세에 따라 오류 메시지를 파싱해 사용자에게 안내합니다.

파일 다운로드 시 자주 겪는 문제가 하나 더 있습니다. **Network에서는 `Content-Disposition`이 보이는데, 프런트엔드에서는 파일명을 가져올 수 없는 경우입니다.**

교차 출처 요청에서는 브라우저가 기본적으로 이 응답 헤더를 JavaScript에 노출하지 않습니다. 서버는 아래 응답 헤더로 프런트엔드가 이를 읽을 수 있도록 허용할 수 있습니다.

```http
Access-Control-Expose-Headers: Content-Disposition
```

## AI 보조 개발

### AI에게 백엔드 API를 바탕으로 프런트엔드 페이지를 생성하게 하려면 어떤 정보를 제공해야 할까?

저는 비슷한 페이지를 하나 찾아서, AI가 그 페이지에서 API를 호출하고 예외를 처리하는 방식을 그대로 따르게 합니다. 그리고 API 문서와 민감 정보를 제거한 요청·응답 예시도 함께 줍니다. 백엔드 코드를 볼 수 있다면 API 구현과 테스트 케이스를 대조해서 요청 파라미터와 반환 필드를 검증하게 할 수도 있습니다.

페이지의 인터랙션은 따로 분명하게 설명해야 합니다. 페이징 API의 페이지 번호가 0부터인지 1부터인지는 백엔드 코드를 한번 훑어보면 알 수 있습니다. 하지만 필터 조건을 바꿀 때 바로 조회할지, 사용자가 "조회" 버튼을 누를 때까지 기다렸다가 조회할지 같은 내용은 API 문서에 보통 적혀 있지 않습니다.

### 프런트엔드 페이지와 Mock 데이터를 모두 AI가 생성했다면, 실제 API와 일치하는지 어떻게 판단할까?

백엔드 API 테스트나 민감 정보를 제거한 실제 응답에서 데이터를 하나 뽑은 다음, Mock하는 계층이 어디인지 확인하는 것을 권장합니다. 페이지와 Mock 데이터가 모두 `items`를 사용하면 테스트는 통과하지만, 실제 API가 반환하는 필드는 `records`일 수 있습니다.

```json
{
  "code": 200,
  "data": {
    "records": [{ "id": "1", "name": "Guide" }],
    "total": 1
  }
}
```

프로젝트의 Axios 응답 인터셉터가 `response.data.data`를 반환한다면 페이지가 받는 것은 `{"records":[...],"total":1}`이므로, `res.records`로 바로 목록 데이터를 가져올 수 있습니다.

![HTTP API를 Mock할 때와 조회 메서드를 Mock할 때 반환하는 데이터 구조가 다릅니다](../images/oss/github/javaguide/interview-preparation/mock-response-layers.webp)

- **HTTP API를 Mock**할 때는 위의 완전한 JSON을 반환하면 되고, 응답 인터셉터가 `data`를 꺼내 줍니다.
- **페이지가 호출하는 조회 메서드를 Mock**할 때는 인터셉터가 실행되지 않으므로, `records`와 `total`이 들어 있는 객체를 곧바로 반환하면 됩니다.

연동 중 필드명이 맞지 않으면 먼저 API 규약과 요청 메서드의 반환값을 확인하세요. 백엔드에 `records`를 `items`로 바꿔 달라고 요청하면 [이전 버전 페이지](./spring-dto-compatibility.md)에도 영향을 줄 수 있습니다.

### AI가 프런트엔드·백엔드 연동 문제를 조사하도록 도우려면?

같은 API를 Postman으로 호출하면 정상인데 브라우저로 호출하면 실패한다고 합시다. 저는 두 요청의 메서드, URL, 요청 헤더, 파라미터, 응답을 모두 AI에게 제공하고, 백엔드 로그와 대조해 차이점을 찾게 하기를 권합니다.

브라우저에서 복사한 cURL 명령에는 `Cookie`, `Authorization` 같은 민감 정보가 포함될 수 있으므로 AI에게 보내기 전에 반드시 마스킹하세요. 로그인 문제를 조사할 때는 요청 헤더 이름은 남기고 Cookie와 Token의 구체적인 값만 지우면 됩니다.

### AI가 프런트엔드 Bug를 제대로 고쳤는지 어떻게 판단하나요?

앞서 필터 조건을 바꾸면 목록이 비는 문제를 언급했습니다. **필터링 후 데이터가 7건뿐이라면, 모든 조회를 1페이지로 고정해 놓아도 페이지 이동에 문제가 있다는 사실을 발견할 수 없습니다.** 필터링 후에도 2페이지가 존재하는 데이터로 바꿔서 다시 시험해 보시길 권합니다.

사용자는 25명이고, 번호는 31번부터 55번까지이며 번호 오름차순으로 정렬되어 있습니다. 짝수 번호의 12명은 활성화(enabled) 상태이고, 한 페이지에는 10명씩 표시됩니다. Network 탭을 열고 3페이지로 이동한 뒤, 데이터가 나타나면 요청 기록을 비웁니다.

| 어떻게 조작하나요 | 무엇을 더 확인하나요 |
| ------------ | ---------------------------------------------------------------------------- |
| "활성화" 선택 | 한 번만 조회하며 `status=active`와 `page=1`이 실려 있어야 합니다. 10건의 레코드가 반환되고, 페이지에는 총 12명이 표시됩니다 |
| "다음 페이지" 클릭 | 요청에 여전히 `status=active`가 있고 페이지 번호는 2로 바뀝니다. 페이지에는 52번과 54번 사용자만 있습니다 |
| "전체"로 다시 전환 | 1페이지를 조회하며, 앞의 약속대로 `status`는 전달하지 않고 총 인원은 25명으로 돌아옵니다 |

마지막으로 일치하는 데이터가 없는 경우와 조회에 실패한 경우, 이 두 가지 상황도 테스트합니다. 존재하지 않는 사용자 이름을 검색했을 때 API가 정상적으로 빈 목록을 반환하면, 페이지에는 "데이터 없음"이라고 안내해야 하며 1페이지를 반복해서 조회해서도 안 됩니다.

API가 500을 반환했는데도 페이지에 여전히 "데이터 없음"이라고 표시된다면, `catch` 안에서 곧바로 `{ records: [], total: 0 }`을 반환하고 있지는 않은지 살펴보시길 권합니다. 조회에 실패했을 때는 조건에 맞는 사용자가 있는지 없는지 애초에 알 수 없습니다. 이럴 때는 조회에 실패했다고 안내하고 사용자가 잠시 후 다시 시도하도록 해야 합니다.

<!-- @include: @article-footer.snippet.md -->
