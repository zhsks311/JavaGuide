---
title: 프런트엔드·백엔드 분리 프로젝트 배포 시 자주 겪는 문제 정리
description: 백엔드 개발자의 관점에서 프런트엔드·백엔드 분리 프로젝트의 빌드와 배포를 소개합니다. Vite, Nginx, Spring Boot를 함께 다루며 환경 변수, 개발용 프록시, 교차 출처(CORS), 단일 페이지 애플리케이션 새로고침 시 404, 리버스 프록시, 정적 리소스 캐시, 롤링 배포와 롤백 등 자주 겪는 문제를 설명합니다.
category: 풀스택 개발 실전
tag:
  - Nginx
  - Vite
  - 프런트엔드·백엔드 분리
  - Spring Boot
  - AI 프로그래밍
head:
  - - meta
    - name: keywords
      content: 프런트엔드 백엔드 분리 배포,Nginx 설정,Vite 빌드,프런트엔드 환경 변수,Vue 새로고침 404,교차 출처,try_files,proxy_pass,Spring Boot,정적 리소스 캐시,롤링 배포,프런트엔드 롤백
---

프런트엔드·백엔드를 분리한 프로젝트라면, 프런트엔드와 백엔드를 반드시 따로 배포해야 할까요? 같은 서버에 배포하면 교차 출처(CORS) 문제는 생기지 않을까요?

그리고 Vue나 React 프로젝트를 배포하다가 한 번쯤 겪어 봤을 법한 문제가 하나 더 있습니다. 목록 페이지에서 상세 페이지로 들어가는 것까지는 문제없는데, 브라우저의 새로고침 버튼을 누르면 왜 404가 뜰까요?

여기서는 프런트엔드·백엔드 분리 프로젝트 배포와 관련해 자주 겪는 문제를 정리했습니다. 예시에서는 Vite로 프런트엔드 프로젝트를 빌드하고, Nginx로 정적 파일을 제공하면서 API 요청을 전달하며, 백엔드는 Spring Boot를 사용합니다.

## 프런트엔드 프로젝트의 빌드와 배포

### 프런트엔드·백엔드 분리라고 해서 반드시 따로 배포해야 하나요?

꼭 그렇지는 않습니다. 프런트엔드는 화면 표시와 상호작용을 맡고 백엔드는 API로 데이터를 제공할 뿐, 빌드된 프런트엔드 파일을 어디에 둘지는 여러 선택지가 있습니다.

예를 들어 Spring Boot는 기본적으로 [정적 리소스](https://docs.spring.io/spring-boot/reference/web/servlet.html#web.servlet.spring-mvc.static-content)를 제공할 수 있습니다. 간단한 관리자 페이지라면 빌드된 프런트엔드 파일을 `src/main/resources/static/` 디렉터리에 넣고, 백엔드 코드와 함께 하나의 JAR 파일로 묶을 수 있습니다.

이 방식은 꽤 편리하지만, 프런트엔드 코드를 한 줄만 고쳐도 JAR 파일을 다시 빌드하고 배포해야 합니다. 프런트엔드를 독립적으로 릴리스하고 싶다면 정적 파일을 Nginx가 처리하도록 맡기면 됩니다.

### Vue, React 프로젝트를 배포할 때 Node.js를 설치해야 하나요?

Vite로 브라우저에서 실행되는 단일 페이지 애플리케이션(Single Page Application, SPA)을 빌드한다고 가정해 봅시다. 프로젝트의 `package.json`에는 다음과 같은 설정이 있습니다.

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

의존성을 설치한 뒤 `npm run build`를 실행하면, [Vite](https://vite.dev/guide/static-deploy.html)는 기본적으로 빌드 결과물을 `dist` 디렉터리에 만듭니다. 간단히 줄이면 디렉터리 구조는 다음과 같습니다.

```text
dist/
├── index.html
└── assets/
    ├── index-B59bsV6j.js
    └── index-CIU-wJRQ.css
```

`dist` 디렉터리 아래의 파일을 하위 디렉터리까지 함께 Nginx의 웹 루트 디렉터리로 복사하면, 브라우저가 이 파일들을 내려받아 JavaScript를 실행할 수 있습니다. **이런 배포 방식에서는 프로젝트를 빌드할 때만 Node.js가 필요하고, 정적 파일을 제공하는 서버에는 설치하지 않아도 됩니다.**

`npm run dev`는 로컬 개발용이고 `npm run preview`는 빌드 결과를 로컬에서 미리 보는 용도이므로, 둘 다 운영 서버로 쓰지 않는 것이 좋습니다. 프로젝트가 서버에서 Node.js를 실행해 서버 사이드 렌더링(SSR)을 해야 한다면 이야기가 달라집니다.

### 서버의 환경 변수를 바꿨는데 프런트엔드는 왜 여전히 옛 주소로 요청할까요?

프런트엔드 프로젝트의 `.env.production` 파일에 다음 설정이 있다고 가정해 봅시다.

```text
VITE_API_BASE=https://api.example.com
```

프런트엔드는 아래 코드로 사용자 정보를 조회합니다.

```js
fetch(`${import.meta.env.VITE_API_BASE}/users/1`);
```

기본 운영 모드로 `vite build`를 실행하고 다른 설정이 이 값을 덮어쓰지 않았다면, 빌드된 코드는 `fetch("https://api.example.com/users/1")`과 같아집니다.

빌드를 마친 뒤 Nginx 컨테이너의 `VITE_API_BASE`를 새 주소로 바꿨다면, 브라우저가 최종적으로 받는 JS 파일에 무엇이 적혀 있는지 살펴봅시다.

![vite build가 옛 주소를 JS 파일에 써 넣음. 배포 후 Nginx 컨테이너의 환경 변수만 바꿔도 브라우저는 여전히 옛 주소로 요청함](../images/oss/github/javaguide/full-stack/vite-build-env.webp)

여전히 `https://api.example.com/users/1`입니다. **[Vite 환경 변수](https://vite.dev/guide/env-and-mode.html)의 값은 빌드 시점에 이미 프런트엔드 코드에 치환되어 들어갑니다.** 컨테이너의 환경 변수를 바꿔도 이미 생성된 JS 파일은 따라서 바뀌지 않습니다.

그러면 테스트 환경과 운영 환경의 API 주소가 다를 때는 빌드를 두 번 해야 할까요?

꼭 그렇지는 않습니다. 프런트엔드가 항상 `/api/users/1`로 요청하게 하고, 각 환경의 리버스 프록시가 어느 백엔드 서비스로 전달할지 결정하게 하면 됩니다. 이렇게 하면 두 환경이 같은 빌드 결과물을 쓸 수 있습니다.

참고로 기본 설정에서는 `VITE_`로 시작하는 사용자 정의 환경 변수를 클라이언트 코드에서 읽을 수 있습니다. 데이터베이스 비밀번호나 모델 API Key 같은 민감한 정보는 절대 여기에 두면 안 됩니다. 빌드된 JS 파일은 사용자가 직접 내려받을 수 있기 때문입니다.

## API 프록시와 교차 출처

### Vite에 프록시를 설정했는데 배포 후에는 왜 API에 접근할 수 없을까요?

로컬 개발 환경에서는 Vite의 [`server.proxy`](https://vite.dev/config/server-options.html#server-proxy) 설정으로 프록시를 구성할 수 있습니다. 예를 들어 `vite.config.js`에 다음 설정을 추가합니다.

```js
export default {
  server: {
    proxy: {
      "/api/": "http://127.0.0.1:18081",
    },
  },
};
```

프런트엔드 개발 서버의 주소가 `http://localhost:5173`이고 `fetch("/api/users/1")`을 호출하면, 브라우저가 요청하는 주소는 `http://localhost:5173/api/users/1`입니다. Vite 개발 서버는 이 요청을 받아 `http://127.0.0.1:18081/api/users/1`로 전달합니다.

Nginx에 배포할 때는 `dist` 디렉터리의 정적 파일만 복사했습니다. **Vite 개발 서버는 함께 옮겨지지 않았는데, 그럼 누가 요청을 전달해 줄까요?**

Nginx의 `server`에 리버스 프록시를 설정하면 됩니다. Nginx와 Spring Boot가 같은 머신에서 실행되고, Spring Boot가 `127.0.0.1:18081`을 리스닝한다고 가정합니다.

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:18081;
}
```

이러면 브라우저는 Nginx에만 접근하면 되고, 구체적인 요청을 어느 백엔드 서비스가 처리할지는 Nginx가 결정합니다.

### 프런트엔드와 백엔드를 같은 서버에 배포해도 교차 출처 문제가 생기나요?

그럴 수 있습니다. 브라우저가 두 URL이 같은 출처(same-origin)인지 판단하는 기준은 **프로토콜, 호스트, 포트**이며, 최종적으로 어느 서버에 대응하는지와는 무관합니다.

페이지 주소가 `https://a.test/`라고 가정합니다.

| 브라우저가 요청하는 API 주소 | 교차 출처 여부    |
| ---------------------------- | ----------------- |
| `https://a.test/api/me`      | 아니요            |
| `https://a.test:8443/api/me` | 예, 포트가 다름   |
| `https://b.test/me`          | 예, 호스트가 다름 |

첫 번째 경우에는 Nginx가 API 요청을 다른 머신으로 전달하더라도, 브라우저가 접근하는 페이지와 API는 여전히 같은 출처입니다.

**분명 리버스 프록시를 설정했는데 브라우저가 왜 여전히 교차 출처 오류를 낼까요?** 먼저 브라우저 개발자 도구의 Network 패널을 열어 해당 요청의 Request URL을 확인해 보시길 권합니다. 프런트엔드 코드에 API 주소를 세 번째처럼 적어 두었다면 브라우저는 곧바로 `b.test`에 접근하므로, `a.test`에 설정한 `location /api/`는 전혀 쓰이지 않습니다.

프로젝트가 실제로 교차 출처로 API에 접근해야 한다면 게이트웨이나 백엔드에서 [CORS](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/CORS)를 설정할 수 있습니다. 프리플라이트 요청, Cookie 등의 문제는 [프런트엔드·백엔드 연동 자주 나오는 면접 질문](./frontend-backend-interaction-interview-questions.md#크로스-도메인과-로그인-상태)을 참고하세요.

### Nginx의 proxy_pass 뒤에 슬래시를 붙이는 것과 붙이지 않는 것은 어떻게 다른가요?

요청과 매칭되는 것이 `location /api/`이고 요청 경로가 `/api/orders/21`이라고 가정합니다. 변수를 쓰지 않고 다른 경로 재작성 규칙도 없습니다. 아래 세 가지 작성 방식에서 백엔드가 받는 경로는 각각 무엇일까요?

```nginx
# 방식 1
proxy_pass http://127.0.0.1:18081;

# 방식 2
proxy_pass http://127.0.0.1:18081/;

# 방식 3
proxy_pass http://127.0.0.1:18081/v1/;
```

먼저 아래 그림의 오른쪽을 보면, 세 방식 모두 `orders/21`은 그대로이고 차이는 그 앞의 `/api/`에서 생깁니다.

![/api/orders/21 요청 시 proxy_pass에 URI를 지정하지 않으면 /api/가 유지되고, /나 /v1/을 지정하면 이 접두사만 교체됨](./images/frontend-backend-deployment/proxy-prefix.svg)

방식 1은 업스트림 서버의 주소만 지정했으므로 원래 요청 경로가 백엔드로 그대로 전달됩니다. 방식 2와 3은 [`proxy_pass`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass)에 URI를 지정했으므로, Nginx는 요청 경로에서 `location`과 매칭된 부분을 교체합니다.

방식 2가 가장 헷갈리기 쉽습니다. 끝에 덧붙은 `/` 자체가 하나의 URI이기 때문입니다. `/api/`를 `/`로 교체하면 백엔드가 받는 경로는 `/orders/21`이 됩니다.

로컬 테스트용 Spring Boot 프로젝트에서 Controller에 `@RequestMapping("/api")`가, 메서드에 `@GetMapping("/orders/{id}")`가 있다고 해 봅시다. 방식 1에서는 데이터가 조회되지만, 방식 2로 바꾸면 백엔드가 404를 반환합니다. 반대로 백엔드가 원래 `/orders/21`만 제공한다면 방식 2가 오히려 알맞습니다.

### Nginx와 Spring Boot를 각각 다른 Docker 컨테이너에 배포했는데 왜 502가 날까요?

Nginx 에러 로그에 `Connection refused`가 보인다면, 먼저 Nginx가 어느 주소로 연결하려 하는지 확인하세요.

두 컨테이너가 각자 독립된 네트워크 네임스페이스를 쓰고 있다면, Nginx 컨테이너 안의 `127.0.0.1`은 자기 자신을 가리킵니다. Spring Boot가 다른 컨테이너에서 멀쩡히 떠 있어도, Nginx는 자기 컨테이너의 18081 포트에서 그것을 찾으니 당연히 연결되지 않습니다.

두 서비스가 같은 Docker Compose 기본 네트워크에 속해 있고, 백엔드 서비스 이름이 `backend`이며, 애플리케이션이 컨테이너 안에서 `0.0.0.0:8080`을 리스닝하고, 포트 매핑이 `18081:8080`이라고 가정합니다. 그러면 Nginx가 요청을 전달할 때 포트는 18081과 8080 중 어느 쪽을 써야 할까요?

![같은 Compose 네트워크에서 Nginx가 127.0.0.1:18081에 접근하면 자기 자신을 찾게 되고, backend:8080에 접근해야 다른 컨테이너의 Spring Boot에 연결됨](../images/oss/github/javaguide/full-stack/compose-backend-address.webp)

18081은 호스트에 매핑된 포트입니다. Nginx는 [서비스 이름과 컨테이너 포트](https://docs.docker.com/compose/how-tos/networking/)로 백엔드에 바로 접근하므로 `proxy_pass http://backend:8080;`으로 쓰면 됩니다. 두 컨테이너가 같은 네트워크에 있는지 확실하지 않다면 [`docker inspect`](../tools/docker/docker-in-action.md#자주-쓰는-문제-해결-명령어)로 확인할 수 있습니다.

## 프런트엔드 라우팅과 정적 리소스

### 단일 페이지 애플리케이션에서 목록 → 상세 이동은 정상인데 새로고침하면 왜 404가 날까요?

먼저 혼동하기 쉬운 두 주소를 구분합시다.

- `/orders/21`은 페이지 주소입니다.
- `/api/orders/21`은 상세 정보를 조회하는 API 주소입니다.

Vue Router의 [HTML5 모드](https://router.vuejs.org/zh/guide/essentials/history-mode.html)를 예로 들어 봅시다. 목록 페이지에서 `RouterLink`를 클릭해 상세 페이지로 이동할 때는, 프런트엔드 라우터가 브라우저 주소창을 바꾸고 JavaScript가 라우트 파라미터를 바탕으로 상세 정보를 조회합니다.

Network 패널에서 Doc(문서)을 선택한 채 상세 링크를 한 번 눌러 보세요. 새로 로드되는 `/orders/21` 문서는 보이지 않습니다. Fetch/XHR로 바꿔 보면 상세 정보를 조회하는 API 요청이 보입니다.

**이제 새로고침을 눌러 보세요.** 이번에는 브라우저가 먼저 웹 페이지를 받아 와야 합니다.

```http
GET /orders/21 HTTP/1.1
```

Nginx가 경로만 보고 정적 파일을 찾는다면 웹 루트 디렉터리 아래에서 `orders/21`을 찾으려 할 것입니다. 프런트엔드 빌드 결과물에는 진입 파일 `index.html` 하나뿐인데, 주문마다 HTML 파일이 하나씩 있을 리 없습니다.

![같은 /orders/21이라도 사이트 내 클릭은 프런트엔드 라우터가 페이지를 전환하고, 새로고침은 브라우저가 문서를 요청하므로 Nginx가 파일을 찾지 못하고 폴백 설정도 없으면 404를 반환함](../images/oss/github/javaguide/full-stack/spa-link-vs-reload.webp)

이 문제를 해결하려면 Nginx가 이런 페이지 요청을 받았을 때 `index.html`을 반환하게 해야 합니다. 브라우저가 이를 로드하고 JS를 실행한 뒤에는 프런트엔드 라우터가 어떤 페이지를 보여 줄지 결정합니다.

**Hash 모드로 바꾸면 왜 이 문제가 사라질까요?** 접근 주소가 `https://www.example.com/#/orders/21`이라면, `#`과 그 뒤의 내용은 서버로 전송되지 않습니다. 새로고침해도 서버가 받는 문서 요청 경로는 여전히 `/`입니다.

### 하위 디렉터리에 배포하면 왜 JS와 CSS 파일이 모두 404가 날까요?

웹사이트의 관리자 시스템이 `https://www.example.com/admin/` 아래에 배포되고, JS 파일이 `/admin/assets/` 아래에 있다고 가정합니다. 첫 페이지를 열면 브라우저는 `/assets/` 아래에서 파일을 찾으러 갑니다.

이럴 때는 먼저 빌드된 `index.html`을 열어 `script` 태그의 `src`와 `link` 태그의 `href`를 확인하세요. Vite를 쓴다면 `vite.config.js`에서 [공개 기본 경로 `base`](https://vite.dev/guide/build.html#public-base-path)를 설정할 수 있습니다.

```js
export default {
  base: "/admin/",
};
```

다시 빌드하면 원래의 `/assets/index-xxx.js`가 `/admin/assets/index-xxx.js`로 바뀝니다.

프런트엔드 라우터를 쓴다면 라우터의 루트 경로도 확인해야 합니다. 예를 들어 Vue Router는 `createWebHistory("/admin/")`를, React Router의 [`BrowserRouter`](https://reactrouter.com/api/declarative-routers/BrowserRouter#basename)는 `basename="/admin"`을 설정할 수 있습니다. `/admin/users/1`을 새로고침할 때 Nginx가 `/admin/index.html`을 반환할 수 있어야 하는 것도 마찬가지입니다.

주의할 점이 있습니다. `base`를 바꿔도 코드에 직접 써 둔 `fetch("/api/users/1")`은 여전히 웹사이트 루트 경로 아래의 `/api/users/1`을 요청합니다.

### Nginx의 try_files는 어디에 쓰나요?

새로고침 404를 해결하려는 분들이 다음과 같은 설정을 많이 사용합니다.

```nginx
location / {
    try_files $uri /index.html;
}
```

[`try_files`](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files)는 파일이 존재하는지 순서대로 확인합니다. 여기서는 먼저 현재 요청의 URI로 파일을 찾고, 없으면 `/index.html`로 내부 리다이렉트합니다. 브라우저 주소창의 주소는 바뀌지 않습니다.

**위 `location` 하나만 남겨 두면 `/api/orders/21` 요청은 어떻게 될까요?**

대응하는 파일이 없으니 마찬가지로 `index.html`이 반환됩니다! 프런트엔드가 `<!doctype html>`로 시작하는 HTML을 가지고 `response.json()`을 호출하니 당연히 에러가 납니다. 존재하지 않는 JS 파일을 요청해도 서버가 이 HTML을 반환하므로, 브라우저가 모듈을 로드할 때 MIME 타입 오류가 날 수 있습니다.

원래 있던 `location /api/`가 그대로 있다면, 이 두 접두사 규칙 중 `/api/`가 더 긴 접두사로 매칭되므로 API 요청은 여전히 백엔드로 전달됩니다. AI가 제시한 Nginx 설정을 볼 때는 삭제된 몇 줄을 놓치지 마세요.

### Nginx가 페이지, 정적 리소스, API 요청을 구분하게 하려면 어떻게 하나요?

한 가지 작성 방식을 소개합니다. 프로젝트가 웹사이트 루트 경로에 배포되어 있고, 페이지 라우트는 홈, 주문 목록, 숫자 주문번호 상세 몇 개뿐이며, `/assets/` 아래는 모두 콘텐츠 해시가 붙은 공개 정적 파일이라고 가정합니다. 아래 설정은 같은 `server` 안에 놓이며, `root`는 이미 빌드된 정적 파일 디렉터리를 가리키고 상위에 MIME 타입이 설정되어 있습니다.

```nginx
location ^~ /api/ {
    proxy_pass http://127.0.0.1:18081;
}

location ^~ /assets/ {
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
}

location ~ ^/(orders(/[0-9]+)?|index\.html)?$ {
    try_files /index.html =404;
    add_header Cache-Control "no-store";
}

location / {
    return 404;
}
```

Nginx의 [`location` 매칭 규칙](https://nginx.org/en/docs/http/ngx_http_core_module.html#location)에 따르면, 매칭된 가장 긴 접두사에 `^~`가 붙어 있으면 정규 표현식은 더 이상 매칭하지 않습니다. 여기서는 `/api/`를 백엔드에 넘기고, `/assets/` 아래의 파일이 없으면 404를 반환합니다.

페이지 경로는 정규 표현식으로 매칭합니다. 예를 들어 `/orders/21`은 세 번째 `location`에 해당합니다. 여기의 `try_files /index.html =404`는 진입 파일 자체가 존재하는지 확인하고, 찾지 못하면 404를 반환합니다.

21번 주문의 상세 페이지, 상세 API, 그리고 존재하지 않는 JS 파일 하나를 위 설정에 대입해 따라가 봅시다. 이 세 요청 중 백엔드로 전달되는 것은 하나뿐입니다.

![예시 설정에서 Nginx는 상세 페이지에는 index.html을 반환하고, 상세 API는 백엔드로 넘기며, 찾을 수 없는 JS 파일에는 404를 반환함](../images/oss/github/javaguide/full-stack/nginx-route-targets.webp)

이 방식에는 불편한 점이 있습니다. 새 페이지 라우트가 추가될 때마다 Nginx 설정을 고쳐야 하는지 따져 봐야 합니다. 페이지가 많은 프로젝트라면 관리자 페이지를 모두 `/admin/` 아래에 두고, 이 접두사에 진입 파일 폴백을 설정한 다음 정적 리소스와 API는 따로 처리하면 됩니다.

**이 설정을 내 프로젝트에 그대로 복사해도 될까요?** 웹 루트 디렉터리 아래에 `favicon.ico`가 있다면, 이 요청은 마지막의 `return 404`에 걸립니다. 파일이 그대로 있어도 사이트 아이콘은 사라집니다. 필요하다면 `location = /favicon.ico { try_files $uri =404; }`를 따로 추가하세요.

### AI가 수정한 Nginx 설정에 문제가 없는지 어떻게 확인할까요?

설정을 고친 뒤에는 먼저 [`nginx -t`](https://nginx.org/en/docs/switches.html)로 문법을 검사할 수 있고, Nginx는 설정에서 참조하는 파일도 열어 보려고 시도합니다. 그런데 검사를 통과했다고 해서 실제 요청이 반드시 기대한 결과를 얻을 수 있을까요?

새로고침하면 404가 뜨는 문제를 예로 들어 보겠습니다. "상세 페이지를 새로고침할 수 있는가"만 확인한다면, 찾지 못한 파일을 전부 첫 페이지로 보내는 설정도 통과합니다.

아래는 로컬에서 Nginx 1.28.3과 Spring Boot 4.1.3으로 테스트한 결과입니다. 첫 번째 설정은 API 프록시를 유지하고 나머지 요청에는 `try_files $uri $uri/ =404`를 사용합니다. 두 번째 설정은 `location /`만 남겨 모든 요청을 첫 페이지로 되돌립니다. 세 번째 설정은 요청을 구분해서 처리합니다.

| 요청        | 첫 번째  | 두 번째  | 세 번째  |
| ----------- | -------- | -------- | -------- |
| 상세 페이지 | 404      | 200 HTML | 200 HTML |
| 상세 API    | 200 JSON | 200 HTML | 200 JSON |
| 없는 JS     | 404      | 200 HTML | 404      |

앞에 나온 그림과 비교해 보면 기대에 맞는 것은 세 번째 설정입니다. 두 번째 설정은 세 요청이 모두 200을 반환했지만, 받은 것은 모두 같은 `index.html`입니다.

아래 포트와 경로를 여러분 프로젝트에 맞게 바꿔서 시도해 볼 수도 있습니다. 상세 페이지 하나, 데이터가 조회되는 API 하나, 확실히 존재하지 않는 JS 파일 하나를 골라 보세요.

```bash
curl -i http://127.0.0.1:18080/orders/21
curl -i http://127.0.0.1:18080/api/orders/21
curl -i http://127.0.0.1:18080/assets/missing.js
```

상태 코드 외에 응답 헤더의 `Content-Type`과 응답 본문도 확인해야 합니다. 페이지는 `text/html`을 받아야 하고, 그 안에서 참조하는 JS 파일도 정상적으로 로드되어야 합니다. 여기서 API는 `application/json`을 반환해야 하며, 본문의 주문 번호도 대조해 봅니다.

존재하지 않는 주문도 조회해 볼 수 있습니다. `/orders/999`에 접근하면 Nginx는 여전히 200과 진입 HTML을 반환합니다. 이 주소가 상세 페이지의 형식에 맞는다는 것만 알 뿐이기 때문입니다. 999번 주문이 있는지는 `/api/orders/999`의 응답을 봐야 합니다. 이 예시에서 후자는 404와 `{"message":"订单不存在"}`를 반환합니다.

**API가 HTML을 반환했다면 반드시 Nginx 설정이 잘못된 걸까요?**

또 다른 경우를 보겠습니다. 로컬에서 로그인 만료 후 이동하는 상황을 모의했고, 프런트엔드는 `fetch("/api/orders/21")`을 한 번만 호출했습니다. 아래 그림의 위쪽은 Network의 요청 기록이고 아래쪽은 첫 번째 요청의 Headers입니다. 200을 반환한 것은 어느 요청일까요?

![주문 API가 302를 반환하고, 응답 헤더의 Location이 /login을 가리키며, 이어서 로그인 페이지가 200을 반환합니다](../images/oss/github/javaguide/full-stack/network-login-redirect.webp)

주문 API가 반환한 것은 302입니다. 응답 헤더의 `Location: /login`을 따라 위로 올라가 보면 두 번째 요청이 바로 `login`입니다. 200을 반환한 것은 로그인 페이지이고, 프런트엔드가 받은 것도 당연히 로그인 페이지의 HTML입니다.

그래서 로그인해야 접근할 수 있는 API를 조사할 때는, 이미 로그인한 브라우저에서 직접 한 번 더 시도해 보고 이번에도 요청이 리다이렉트되는지 확인하기를 권장합니다.

## 정적 리소스 캐시

### index.html과 JS, CSS 파일의 캐시 전략은 어떻게 다를까요?

아무 웹사이트나 열어서 진입 HTML과 그것이 참조하는 JS 파일의 응답 헤더를 확인해 보세요. 아래는 흔히 쓰는 두 가지 [`Cache-Control`](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Reference/Headers/Cache-Control) 설정입니다.

| 파일                | Cache-Control                         |
| ------------------- | ------------------------------------- |
| `index.html`        | `no-cache`                            |
| `index-B59bsV6j.js` | `public, max-age=31536000, immutable` |

진입 HTML은 주소가 고정되어 있지만 내용은 자주 바뀝니다. **`no-cache`는 캐시를 허용하되, 다시 사용하기 전에 먼저 서버에 검증하도록 합니다.**

**앞의 Nginx 설정에서는 `no-store`를 썼는데, 여기서는 왜 `no-cache`를 쓸까요?**

`no-store`는 캐시가 이번 응답을 저장하지 못하게 합니다. 캐시를 각각 비우고 두 설정으로 `index.html`에 두 번씩 접근한다고 가정해 보겠습니다. 서버가 `ETag: "v1"`을 반환했고, 두 접근 사이에 파일은 바뀌지 않았습니다. 두 번째 요청에서는 어떤 차이가 있을까요?

![파일이 바뀌지 않았을 때, no-cache를 쓰면 브라우저가 If-None-Match를 붙여 검증하고 304를 받아 로컬 HTML을 재사용합니다. no-store를 쓰면 저장된 사본이 없어 두 번째에 본문을 다시 내려받아야 합니다](./images/frontend-backend-deployment/html-revalidation.svg)

두 경우 모두 브라우저는 요청을 보냈습니다. 차이는 `no-cache`를 쓴 요청에는 `If-None-Match: "v1"`이 붙는다는 점입니다. 서버는 파일이 바뀌지 않았음을 확인하고 304를 반환하며, 브라우저는 로컬 HTML을 재사용할 수 있습니다. `no-store`를 쓰면 로컬에 사본이 없으므로 파일이 바뀌지 않았어도 다시 내려받아야 합니다.

배포 후에도 브라우저가 예전 진입 HTML을 계속 쓰는 것만 걱정된다면 `no-cache`로 충분합니다. 이 부분에 대한 지식은 [강한 캐시와 협상 캐시](../cs-basics/network/the-whole-process-of-accessing-web-pages.md#브라우저-캐시-확인)를 참고하세요.

JS, CSS 파일 이름에는 보통 내용 해시가 붙습니다. 파일 내용이 바뀌면 파일 이름도 따라서 바뀝니다. 이런 공개 정적 파일은 캐시 시간을 길게 설정해도 됩니다. 여기서 `31536000`초는 365일이고, `immutable`은 유효 기간 안에는 리소스 내용이 바뀌지 않는다는 뜻입니다.

프로젝트에 파일 이름이 고정된 `config.js`가 따로 있어서 배포할 때마다 내용이 바뀔 수 있다면, 이 설정을 그대로 가져다 쓰지 않는 것이 좋습니다. 그러면 서버에서는 이미 API 주소를 바꿨는데 브라우저는 캐시에 있는 옛 설정을 계속 쓰게 됩니다.

### Nginx에 캐시를 설정했더니 원래 있던 응답 헤더가 사라진 이유는 무엇일까요?

`server`에 `add_header X-Release v1;` 한 줄이 있고, 지금 JS 파일에 캐시 전략을 추가하려고 `location` 안에 `add_header Cache-Control ...;` 한 줄을 더 썼다고 가정해 보겠습니다.

다시 JS 파일을 요청하면 `Cache-Control`은 생겼는데 `X-Release`는 사라졌습니다. 분명 서로 다른 두 응답 헤더를 설정했는데 왜 영향을 받을까요?

기본적으로 현재 레벨에 [`add_header`](https://nginx.org/en/docs/http/ngx_http_headers_module.html#add_header) 지시어가 하나도 설정되어 있지 않을 때만 상위 레벨의 `add_header` 설정을 상속합니다.

로컬에서 Nginx 1.28.3으로 검증할 때, `add_header X-Release v1;`을 공통 설정 파일에 넣고 `server`와 캐시를 설정한 두 `location`에서 각각 `include`로 불러왔습니다. 진입 HTML과 JS 파일을 다시 요청하자 양쪽 모두 `X-Release: v1`을 받았고, 각자의 캐시 전략도 그대로 유지되었습니다. Nginx 1.29.3부터는 `add_header_inherit merge;`로 상하 두 레벨의 설정을 병합할 수도 있습니다.

## 버전 배포와 롤백

### 롤링 배포를 할 때 가끔 JS 파일에서 404가 나는 이유는 무엇일까요?

Nginx 서버가 두 대 있고, A는 이미 새 버전을 배포했으며 B는 아직 옛 버전을 운영 중이라고 가정해 보겠습니다. 사용자가 A에서 새 버전의 `index.html`을 받은 뒤, 그 안에서 참조하는 JS 파일을 요청했는데 마침 B로 전달되었습니다. 그러면 B에 그 파일이 있을 리 없습니다.

저는 macOS에서 Vite 8.4.4로 두 번 빌드했고, 페이지에 표시되는 버전 번호 `VITE_RELEASE`만 수정했습니다. 그런 다음 Nginx의 로컬 포트 두 개로 노드 두 대를 모의하고, 각각 한 버전의 파일만 두었습니다. 두 포트에 두 버전의 진입 스크립트를 직접 요청한 결과는 다음과 같습니다.

| 요청 경로                         | A (v2) | B (v1) |
| --------------------------------- | ------ | ------ |
| `/assets/index-B59bsV6j.js` (v1)  | 404    | 200    |
| `/assets/index-DUkY022W.js` (v2)  | 200    | 404    |

표의 오른쪽 아래 404를 보면, B에 없는 것은 v2의 JS 파일입니다. 두 노드의 진입 HTML은 그대로 두고, 둘 다 새 버전과 옛 버전의 정적 리소스를 모두 갖추게 해 보겠습니다.

![브라우저가 A에서 v2 페이지를 받고 B에 v2 스크립트를 요청하면, 리소스를 채우기 전에는 404를, 채운 뒤에는 200을 반환합니다](./images/frontend-backend-deployment/rolling-assets.svg)

같은 요청을 4번 다시 보내자 이번에는 모두 200이 반환되었습니다.

그래서 롤링 배포를 할 때는 **먼저 새 버전의 정적 리소스를 모든 노드에 동기화하고, 접근이 되는지 확인한 뒤, 진입 HTML을 점진적으로 전환**하면 됩니다. 정적 리소스를 오브젝트 스토리지에 한데 모아 둔다면, 새 파일이 실제 리소스 주소로 접근되는지도 먼저 확인해야 합니다.

### 새 버전 배포가 끝났으면 옛 버전의 JS 파일은 삭제해도 될까요?

서두르지 마세요. 예를 들어 오전에 웹사이트를 열어 두고 계속 닫지 않았다고 해 보겠습니다. 오후에 새 버전이 배포된 뒤 처음으로 [온디맨드 로딩 페이지](https://vite.dev/guide/build.html#load-error-handling)에 들어가면, 옛 코드가 그제서야 해당 JS 파일을 내려받으려 합니다.

**이 파일은 그전에 내려받은 적이 없는데, 1년 동안 캐시해 두는 게 무슨 소용일까요?**

배포할 때 기존 디렉터리를 먼저 비워 버리면, 옛 페이지가 이 파일을 요청할 때 404가 납니다. 얼마나 오래 보관할지는 사용자가 얼마나 오래 머무를 수 있는지, 얼마 동안 롤백을 지원해야 하는지, 그리고 스토리지 비용에 달려 있습니다. 진입 HTML에서 직접 참조하는 파일뿐 아니라 온디맨드 로딩되는 JS, CSS 같은 리소스도 함께 보관해야 합니다.

### 프런트엔드 프로젝트는 어떻게 롤백할까요?

프런트엔드 버전 사이에서 바뀐 것이 진입 HTML과 해시가 붙은 정적 리소스뿐이고 두 버전의 리소스가 모두 남아 있다면, 진입 HTML만 이전 버전으로 되돌리면 됩니다. 롤백이 성공했는지는 어떻게 판단할까요? Network 패널에서 문서 요청을 찾아 Response 안의 `<script src="...">`가 어떤 파일을 참조하는지 보고, 브라우저가 그 파일을 정상적으로 로드할 수 있는지 확인합니다.

아래는 로컬에서 v1을 먼저 배포하고, 이어서 v2를 배포한 뒤, 마지막으로 v1 진입 파일로 되돌린 테스트 결과입니다. 전환할 때마다 빌드 시 저장해 둔 파일 목록에 따라 `assets/` 아래의 정적 파일을 하나씩 요청했습니다.

| 작업                    | 진입 HTML이 참조하는 JS | 정상적으로 읽을 수 있는 정적 파일 수 |
| ----------------------- | ----------------------- | ------------------------------------ |
| v1 배포                 | `index-B59bsV6j.js`     | 9                                    |
| v2 배포, 옛 리소스 유지 | `index-DUkY022W.js`     | 10                                   |
| v1 진입 HTML로 되돌림   | `index-B59bsV6j.js`     | 10                                   |

두 버전의 `assets/` 디렉터리에는 각각 파일이 9개씩 있고 그중 8개가 같으므로, 합치면 모두 10개입니다.

**프런트엔드를 롤백하면, 그전에 새 버전 페이지로 제출한 데이터도 롤백될까요?**

로컬 테스트에서 v2를 배포한 뒤 API를 호출해 테스트 주문 하나를 승인하고, 백엔드 프로세스와 데이터는 그대로 둔 채 진입 HTML만 v1으로 되돌렸습니다. `/api/orders/21`을 다시 요청하자 받은 것은 여전히 이 레코드였습니다.

```json
{ "id": "21", "dept": "A", "status": "approved", "opinion": "同意" }
```

프런트엔드를 롤백해도 백엔드가 이미 처리를 마친 승인은 취소되지 않습니다. 만약 새 버전 API가 `opinion`을 다른 이름으로 바꿨다면, 옛 페이지는 `opinion`만 알기 때문에 JS 파일이 모두 성공적으로 로드되더라도 승인 의견이 표시되지 않을 수 있습니다. 그래서 배포하기 전에 옛 페이지로 새 API를 한 번 호출해 보고, [API의 하위 호환성](./spring-dto-compatibility.md)을 점검하기를 권합니다.

<!-- @include: @article-footer.snippet.md -->
