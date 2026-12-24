---
title: 프런트엔드·백엔드 분리 프로젝트 배포 시 자주 겪는 문제 정리
description: Vite와 Nginx를 함께 다루며 프런트엔드·백엔드 분리 프로젝트의 빌드와 배포를 소개합니다. 환경 변수, 개발용 프록시, 교차 출처(CORS), 단일 페이지 애플리케이션 새로고침 시 404, 리버스 프록시, 정적 리소스 캐시, 롤링 배포와 롤백 등 자주 겪는 문제를 설명합니다.
category: 풀스택 개발 실전
tag:
  - Nginx
  - Vite
  - 프런트엔드·백엔드 분리
  - Docker
  - AI 프로그래밍
head:
  - - meta
    - name: keywords
      content: 프런트엔드 백엔드 분리 배포,Nginx 설정,Vite 빌드,프런트엔드 환경 변수,Vue 새로고침 404,교차 출처,try_files,proxy_pass,Docker Compose,정적 리소스 캐시,롤링 배포,프런트엔드 롤백
---

이 글은 **프런트엔드·백엔드 분리 프로젝트를 빌드, 배포, 릴리스, 롤백할 때 자주 겪는 문제**를 정리한 것입니다. 글에서 다루는 프런트엔드 프로젝트는 Vite로 빌드하고, Nginx가 정적 파일을 제공하면서 API 요청을 백엔드 서비스로 전달합니다.

배포 문제를 추적할 때는 먼저 한 가지를 분명히 해 두는 것이 좋습니다. **브라우저가 보낸 요청을 누가 처리해야 할까요?**

예를 들어 주문 상세 페이지를 새로고침하면 브라우저는 `/orders/21`을 요청하고, 이때 Nginx는 `index.html`을 반환해야 합니다. 페이지가 로드된 뒤 브라우저가 `/api/orders/21`을 요청하면, 이번에는 백엔드가 주문을 조회해서 JSON 데이터를 반환해야 합니다.

## 프런트엔드 프로젝트의 빌드와 배포

### 프런트엔드·백엔드 분리라고 해서 반드시 따로 배포해야 하나요?

꼭 그렇지는 않습니다. 백엔드 서비스가 정적 파일을 제공할 수 있다면, 프런트엔드를 빌드해 생성된 HTML, JS, CSS 등의 파일을 백엔드와 함께 배포할 수 있습니다.

Spring Boot를 사용한다면 이 파일들을 `src/main/resources/static/` 디렉터리에 넣고, 백엔드 코드와 함께 하나의 JAR 파일로 묶을 수 있습니다. 이렇게 하면 배포가 비교적 편리하지만, 프런트엔드 코드를 한 줄만 고쳐도 JAR 파일을 다시 빌드하고 배포해야 합니다.

프런트엔드가 자주 업데이트되어 독립적으로 릴리스하고 싶다면, 정적 파일을 Nginx가 처리하도록 맡기면 됩니다.

### Vue, React 프로젝트를 배포할 때 Node.js를 설치해야 하나요?

**Vite로 단일 페이지 애플리케이션(SPA)을 빌드할 때는 Node.js가 필요하지만, 정적 파일을 제공하는 서버에는 설치하지 않아도 됩니다.** 프로젝트에서 Node.js로 서버 사이드 렌더링(SSR)까지 한다면, 배포할 때 그에 맞는 실행 환경을 갖춰야 합니다.

프로젝트 `package.json`의 `scripts` 설정을 살펴봅시다.

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

이 설정대로 의존성을 설치한 뒤 `npm run build`를 실행하면, Vite는 기본적으로 빌드 결과물을 `dist` 디렉터리에 만듭니다.

```text
dist/
├── index.html
└── assets/
    ├── index-B59bsV6j.js
    └── index-CIU-wJRQ.css
```

`dist` 안의 파일을 하위 디렉터리까지 함께 Nginx의 웹 루트 디렉터리로 복사하면 됩니다. `npm run dev`는 로컬 개발용이고 `npm run preview`는 빌드 결과를 로컬에서 미리 보는 용도이므로, 둘 다 운영 서버로 쓰지 않는 것이 좋습니다.

### 서버의 환경 변수를 바꿨는데 프런트엔드는 왜 여전히 옛 주소로 요청할까요?

**Vite는 빌드 시점에 프런트엔드 코드에서 사용하는 환경 변수를 이미 치환해 버립니다.** Nginx 컨테이너의 환경 변수를 바꿔도 이미 생성된 JS 파일은 따라서 바뀌지 않습니다.

예를 들어 `.env.production`에 API 주소가 설정되어 있다고 해 봅시다.

```text
VITE_API_BASE=https://api.example.com
```

프런트엔드는 아래 코드로 사용자 정보를 조회합니다.

```js
fetch(`${import.meta.env.VITE_API_BASE}/users/1`);
```

기본 운영 모드에서 다른 설정이 이 값을 덮어쓰지 않았다면, 빌드된 코드는 `fetch("https://api.example.com/users/1")`과 같아집니다.

![Vite가 빌드 시점에 API 주소를 JS 파일에 써 넣음](../images/oss/github/javaguide/full-stack/vite-build-env.webp)

테스트 환경과 운영 환경이 같은 빌드 결과물을 쓰게 하려면, 프런트엔드가 항상 `/api/users/1`로 요청하게 하고 각 환경의 리버스 프록시가 요청을 어느 백엔드 서비스로 전달할지 결정하게 하면 됩니다.

참고로 기본 설정에서는 `VITE_`로 시작하는 사용자 정의 환경 변수를 클라이언트 코드에서 읽을 수 있습니다. 빌드된 JS 파일은 사용자가 직접 내려받을 수 있으므로, 데이터베이스 비밀번호나 모델 API Key 같은 민감한 정보는 절대 여기에 두면 안 됩니다.

## API 프록시와 교차 출처

### Vite에 프록시를 설정했는데 배포 후에는 왜 API에 접근할 수 없을까요?

`vite.config.js`의 `server.proxy`는 Vite 개발 서버의 프록시를 설정하는 항목입니다.

```js
export default {
  server: {
    proxy: {
      "/api/": "http://127.0.0.1:18081",
    },
  },
};
```

로컬 개발 환경에서 페이지 주소는 `http://localhost:5173/`입니다. `fetch("/api/users")`를 실행하면 브라우저가 요청하는 주소는 `http://localhost:5173/api/users`이고, 이 요청을 Vite가 18081 포트를 리스닝하는 백엔드 서비스로 전달합니다.

![브라우저가 5173으로 요청하면 Vite가 /api/users를 유지한 채 18081로 전달합니다](./images/frontend-backend-deployment/vite-proxy.svg)

브라우저의 Network 패널에서는 첫 번째 요청만 볼 수 있습니다. 두 번째 요청은 Vite가 보내는 것인데, Nginx에 배포하는 `dist` 디렉터리에는 이 개발 서버가 없습니다.

배포할 때 Nginx와 백엔드 서비스가 같은 머신에서 실행되고 백엔드가 `127.0.0.1:18081`을 리스닝한다면, Nginx의 `server`에 다음 설정을 추가하면 됩니다.

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:18081;
}
```

**프록시 설정을 검증할 때는 반드시 Nginx가 제공하는 주소로 페이지를 열어야 합니다.** 위 설정대로라면 `npm run preview`로 띄운 Vite 미리보기 서버는 기본적으로 `server.proxy`를 그대로 사용합니다. Nginx가 시작되지 않았더라도 미리보기 페이지에서는 데이터가 조회될 수 있습니다.

로컬에서 테스트할 때는 Vite의 개발 서버와 미리보기 서버를 모두 중지한 뒤, Nginx가 리스닝하는 주소(이 글에서는 `http://127.0.0.1:18080/`)로 페이지를 여세요. Network의 Request URL과 백엔드 접근 로그를 대조해 `/api/users` 요청이 백엔드에 도달했는지 확인합니다.

### Nginx에 리버스 프록시를 설정했는데 브라우저가 왜 여전히 교차 출처 오류를 낼까요?

먼저 Network 패널에서 해당 요청의 **Request URL**을 확인해 보시길 권합니다.

페이지가 `https://a.test/`에 배포되어 있고 리버스 프록시도 `a.test`에 설정되어 있습니다. 프런트엔드가 `https://b.test/api/users`를 직접 요청하면, 두 도메인이 같은 서버를 가리키더라도 `a.test`의 프록시는 사용되지 않습니다.

프런트엔드 요청 메서드의 `baseURL`과 빌드 시 환경 변수를 확인해 보세요. `/api/users`를 요청하도록 수정한 뒤 다시 빌드하여 배포하면, 브라우저는 `https://a.test/api/users`에 접근하게 됩니다.

프로젝트가 실제로 브라우저에서 `b.test`에 직접 접근해야 한다면, [교차 출처 프리플라이트 요청과 Cookie](./frontend-backend-interaction-interview-questions.md#크로스-도메인과-로그인-상태)를 추가로 확인하세요.

### Nginx의 proxy_pass 뒤에 슬래시를 붙이는 것과 붙이지 않는 것은 어떻게 다른가요?

`location /api/`에 매칭된 `/api/orders/21`을 예로 들겠습니다. 변수를 쓰지 않고 다른 경로 재작성 규칙도 없습니다.

```nginx
# 백엔드가 /api/orders/21을 받음
proxy_pass http://127.0.0.1:18081;

# 백엔드가 /orders/21을 받음
proxy_pass http://127.0.0.1:18081/;

# 백엔드가 /v1/orders/21을 받음
proxy_pass http://127.0.0.1:18081/v1/;
```

![proxy_pass에 URI를 지정했는지 여부가 백엔드 요청 경로에 미치는 영향](./images/frontend-backend-deployment/proxy-prefix.svg)

방식 1은 업스트림 서버 주소만 지정했으므로 원래 요청 경로가 백엔드로 그대로 전달됩니다. 방식 2와 3은 [`proxy_pass`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass)에 URI를 지정했으므로, Nginx는 요청 경로에서 `location`과 매칭된 접두사를 교체합니다. **방식 2에서 끝에 덧붙은 `/` 자체가 하나의 URI입니다.**

로컬에서 테스트할 때 백엔드에 등록된 라우트는 `GET /api/orders/{id}`였습니다. 방식 1에서는 데이터가 조회되지만, 방식 2로 바꾸면 백엔드가 받는 요청은 `GET /orders/21`이 되어 대응하는 라우트와 매칭되지 않고 404가 반환되었습니다.

### Nginx와 백엔드 서비스를 각각 다른 Docker 컨테이너에 배포했는데 왜 502가 날까요?

`Connection refused`가 보인다면 먼저 Nginx 에러 로그에서 어느 주소로 연결하는지 확인하세요. 두 컨테이너가 각자 독립된 네트워크 네임스페이스를 쓰고 있다면, Nginx 컨테이너 안의 `127.0.0.1`은 자기 자신을 가리킵니다.

같은 Docker Compose 기본 네트워크에 속한 컨테이너끼리는 **서비스 이름과 컨테이너 포트**로 서로 접근할 수 있습니다. 백엔드 서비스 이름이 `backend`이고 컨테이너 안에서 `0.0.0.0:8080`을 리스닝한다면, 포트 매핑이 `18081:8080`이더라도 Nginx에는 `proxy_pass http://backend:8080;`으로 써야 합니다. 18081은 호스트에 매핑된 포트입니다.

![같은 Compose 네트워크에서 Nginx가 backend:8080으로 백엔드 서비스에 접근함](../images/oss/github/javaguide/full-stack/compose-backend-address.webp)

두 컨테이너가 같은 네트워크에 있는지 확실하지 않다면 [`docker inspect`](../tools/docker/docker-in-action.md#자주-쓰는-문제-해결-명령어)로 확인할 수 있습니다.

## 프런트엔드 라우팅과 정적 리소스

### 단일 페이지 애플리케이션에서 목록 → 상세 이동은 정상인데 새로고침하면 왜 404가 날까요?

History 모드를 사용하는 단일 페이지 애플리케이션을 예로 들면, `/orders/21`은 주문 상세 페이지의 주소이고 `/api/orders/21`은 상세 정보를 조회하는 API 주소입니다.

Network 패널을 열고 Doc(문서)을 선택한 뒤, 다음 두 가지 동작을 비교해 보세요.

- **목록 페이지에서 상세 링크 클릭**. 프런트엔드 라우터가 브라우저 주소창을 바꾸고 페이지를 전환합니다. Doc에는 새 문서 요청이 보이지 않고, Fetch/XHR로 바꿔 보면 상세 정보를 조회하는 API 요청이 보입니다.
- **상세 페이지에서 새로고침**. 브라우저가 먼저 서버에 `/orders/21` 문서를 요청합니다. Nginx가 경로로 해당 파일을 찾지 못하고 폴백 설정도 없으면 404를 반환합니다.

![사이트 내 이동과 상세 페이지 새로고침 시 브라우저가 보내는 요청의 차이](../images/oss/github/javaguide/full-stack/spa-link-vs-reload.webp)

해결 방법은 Nginx가 이런 페이지 요청을 받았을 때 진입 파일 `index.html`을 반환하게 하는 것입니다. 브라우저가 이를 로드하고 JS를 실행한 뒤에는 프런트엔드 라우터가 어떤 페이지를 보여 줄지 결정합니다.

Hash 모드로 `https://www.example.com/#/orders/21`에 접근하면 이 문제가 없습니다. `#`과 그 뒤의 내용은 서버로 전송되지 않으므로, 새로고침해도 요청하는 문서 경로는 여전히 `/`입니다.

### 하위 디렉터리에 배포하면 왜 JS와 CSS 파일이 모두 404가 날까요?

프로젝트가 `/admin/` 아래에 배포되었는데 브라우저가 `/assets/` 아래에서 파일을 찾는다면, 먼저 빌드된 `index.html`의 `script`의 `src`와 `link`의 `href`를 확인하세요. Vite를 쓴다면 `vite.config.js`에서 [공개 기본 경로 `base`](https://vite.dev/guide/build.html#public-base-path)를 설정합니다.

```js
export default {
  base: "/admin/",
};
```

다시 빌드하면 원래의 `/assets/index-xxx.js`가 `/admin/assets/index-xxx.js`로 바뀝니다.

프런트엔드 라우터의 루트 경로도 바꿔야 합니다. Vue Router는 `createWebHistory("/admin/")`를, React Router의 [`BrowserRouter`](https://reactrouter.com/api/declarative-routers/BrowserRouter#basename)는 `basename="/admin"`을 설정할 수 있습니다. `/admin/users/1`을 새로고침할 때 Nginx가 `/admin/index.html`을 반환할 수 있어야 하는 것도 마찬가지입니다.

주의할 점이 있습니다. `base`를 바꿔도 코드에 직접 써 둔 `fetch("/api/users/1")`은 여전히 웹사이트 루트 경로 아래의 `/api/users/1`을 요청합니다.

### Nginx의 try_files는 어디에 쓰나요?

새로고침 404를 해결할 때 다음과 같은 설정을 본 적이 있을 것입니다.

```nginx
location / {
    try_files $uri /index.html;
}
```

`try_files`는 먼저 현재 요청의 URI로 파일을 찾고, 없으면 `/index.html`로 내부 리다이렉트합니다. 브라우저 주소창의 주소는 바뀌지 않습니다.

**`location`을 이것 하나만 설정하면 API와 정적 파일 요청도 진입점 HTML을 받을 수 있습니다.** 프런트엔드가 `<!doctype html>`로 시작하는 내용을 `response.json()`으로 파싱하면 에러가 납니다. 존재하지 않는 JS 파일을 요청했는데 HTML이 반환되면, 브라우저가 모듈을 로드할 때 MIME 타입 오류가 날 수도 있습니다.

프로젝트에 `location /api/`가 따로 있다면, 이 두 접두사 규칙 중 `/api/`가 더 긴 접두사로 매칭되므로 API 요청은 여전히 백엔드로 전달됩니다.

### Nginx가 페이지, 정적 리소스, API 요청을 구분하게 하려면 어떻게 하나요?

아래 프로젝트는 웹사이트 루트 경로에 배포되어 있고, 페이지는 홈, 주문 목록, 숫자 주문번호 상세 페이지뿐입니다. `/assets/` 아래는 모두 파일명에 콘텐츠 해시가 붙은 공개 정적 리소스입니다.

아래 설정은 같은 `server` 안에 놓이며, `root`는 이미 빌드된 정적 파일 디렉터리를 가리키고 상위에 MIME 타입이 설정되어 있습니다.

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

Nginx의 [`location` 매칭 규칙](https://nginx.org/en/docs/http/ngx_http_core_module.html#location)에 따르면, 가장 길게 매칭된 접두사에 `^~`가 붙어 있으면 정규 표현식은 더 이상 매칭하지 않습니다. 여기서는 `/api/` 아래의 요청을 백엔드에 넘기고, `/assets/` 아래의 파일을 찾지 못하면 404를 반환합니다.

`/orders/21`은 세 번째 `location`에 매칭됩니다. `try_files /index.html =404`가 확인하는 것은 진입 파일 자체입니다. 진입 파일이 존재하기만 하면 21번 주문이 없더라도 페이지는 HTML을 받을 수 있습니다. 주문이 실제로 존재하는지는 `/api/orders/21`의 응답을 확인해야 합니다.

![Nginx가 상세 페이지, 상세 API, 존재하지 않는 JS 파일을 각각 처리하는 방식](../images/oss/github/javaguide/full-stack/nginx-route-targets.webp)

여기서 놓치기 쉬운 것이 **프로젝트의 다른 페이지 라우트**입니다. 위 설정대로라면 `/users/42`를 새로고침했을 때 마지막의 `return 404`로 떨어집니다. 로그인 페이지, 사용자 목록, 숫자 사용자 ID 상세 페이지까지 지원하려면 세 번째 `location`을 아래 설정으로 바꾸면 됩니다.

```nginx
location ~ ^/((orders|users)(/[0-9]+)?|login|index\.html)?$ {
    try_files /index.html =404;
    add_header Cache-Control "no-store";
}
```

웹 루트 디렉터리 아래의 `favicon.ico`도 따로 처리해야 합니다. `location = /favicon.ico { try_files $uri =404; }`를 추가하면 됩니다.

이 방식은 페이지 라우트의 종류가 늘어날 때마다 Nginx 설정을 점검해야 합니다. 페이지가 많은 프로젝트라면 관리자 페이지를 모두 `/admin/` 아래에 두고, 이 접두사에 진입 파일 폴백을 설정한 다음 정적 리소스와 API는 따로 처리하면 됩니다.

### Nginx 설정은 어떻게 검증할까요?

설정을 고친 뒤에는 먼저 `nginx -t`로 문법을 검사합니다. Nginx는 설정에서 참조하는 파일도 열어 보려고 시도합니다. 설정을 다시 로드한 다음에는 **상세 페이지 하나, 데이터가 조회되는 API 하나, 확실히 존재하지 않는 JS 파일 하나**를 각각 요청해 보기를 권장합니다.

```bash
curl -i http://127.0.0.1:18080/orders/21
curl -i http://127.0.0.1:18080/api/orders/21
curl -i http://127.0.0.1:18080/assets/missing.js
```

아래는 로컬에서 Nginx 1.28.3과 Spring Boot 4.1.3으로 테스트한 결과입니다. 첫 번째 설정은 API 프록시를 유지하고 나머지 요청에는 `try_files $uri $uri/ =404`를 사용합니다. 두 번째 설정은 `location /`만 남겨 파일을 찾지 못하면 첫 페이지로 되돌립니다. 세 번째 설정은 앞에서 본 설정대로 요청을 구분해서 처리합니다.

| 요청        | 파일이 없으면 404 반환 | 모두 첫 페이지로 회귀 | 구분해서 처리 |
| ----------- | ---------------------- | --------------------- | ------------- |
| 상세 페이지 | 404                    | 200 HTML              | 200 HTML      |
| 상세 API    | 200 JSON               | 200 HTML              | 200 JSON      |
| 없는 JS     | 404                    | 200 HTML              | 404           |

두 번째 설정에서는 세 요청이 모두 200을 반환했지만, 받은 것은 모두 같은 `index.html`입니다. AI에게 새로고침 404 문제를 해결해 달라고 할 때는, 기존의 API 프록시와 정적 파일 설정이 유지되었는지 꼭 확인하세요.

상태 코드 외에 `Content-Type`과 응답 본문도 확인해야 합니다. 여기서 API는 `application/json`을 반환해야 하고, 본문의 주문 번호는 21이어야 합니다. 상세 페이지는 `text/html`을 받아야 하고, 그 안에서 참조하는 JS 파일도 정상적으로 로드되어야 합니다.

**API가 HTML을 반환하는 또 다른 흔한 원인은, 로그인이 만료된 뒤 요청이 로그인 페이지로 리다이렉트되는 것입니다.** 아래는 로컬에서 로그인 만료를 모의했을 때의 요청 기록입니다.

![주문 API가 302를 반환하고, 브라우저가 Location에 따라 로그인 페이지를 요청해 200을 받습니다](../images/oss/github/javaguide/full-stack/network-login-redirect.webp)

프런트엔드는 `fetch("/api/orders/21")`을 한 번만 호출했습니다. 주문 API는 302를 반환했고 응답 헤더의 `Location`은 `/login`을 가리키며, 200을 반환한 것은 로그인 페이지입니다. 조사할 때는 이미 로그인한 브라우저에서 한 번 더 시도해 보고, 요청이 이번에도 리다이렉트되는지 확인해 보세요.

## 정적 리소스 캐시

### index.html과 JS, CSS 파일의 캐시 전략은 어떻게 다를까요?

진입 HTML은 주소가 고정되어 있지만, 배포 후에는 내용이 바뀔 수 있습니다. JS, CSS 파일 이름에는 보통 내용 해시가 붙어 있어서, 내용이 바뀌면 파일 이름도 따라서 바뀝니다. 두 종류의 파일에는 캐시 전략을 따로 설정할 수 있습니다.

| 파일                | Cache-Control                         |
| ------------------- | ------------------------------------- |
| `index.html`        | `no-cache`                            |
| `index-B59bsV6j.js` | `public, max-age=31536000, immutable` |

- **`no-cache`는 캐시를 허용하되, 다시 사용하기 전에 먼저 서버에 검증하도록 합니다.** 지난 응답에 `ETag: "v1"`이 있었다면, 브라우저는 `If-None-Match: "v1"`을 붙여 요청할 수 있습니다. 파일이 바뀌지 않았다면 서버가 304를 반환하고, 브라우저는 로컬 HTML을 재사용할 수 있습니다.
- 앞의 Nginx 설정에서는 **`no-store`**를 썼는데, 이는 캐시가 이번 응답을 저장하지 못하게 합니다. 브라우저에 로컬 사본이 없으므로 파일이 바뀌지 않았어도 다시 내려받아야 합니다.

![파일이 바뀌지 않았을 때, no-cache는 검증 후 재사용할 수 있고 no-store는 다시 내려받아야 합니다](./images/frontend-backend-deployment/html-revalidation.svg)

배포 후에도 브라우저가 예전 진입 HTML을 계속 쓰는 것만 걱정된다면 `no-cache`로 충분합니다. 자세한 내용은 [강한 캐시와 협상 캐시](../cs-basics/network/the-whole-process-of-accessing-web-pages.md#브라우저-캐시-확인)를 참고하세요.

내용 해시가 붙은 공개 정적 파일은 캐시를 오래 해도 됩니다. 여기서 `31536000`초는 365일이고, `immutable`은 유효 기간 안에는 리소스 내용이 바뀌지 않는다는 뜻입니다. 파일 이름이 고정되어 있고 내용이 바뀔 수 있는 `config.js`에는 이런 설정이 맞지 않습니다.

### Nginx에 캐시를 설정했더니 원래 있던 응답 헤더가 사라진 이유는 무엇일까요?

기본적으로 현재 레벨에 `add_header` 지시어가 하나도 설정되어 있지 않을 때만 상위 레벨의 `add_header` 설정을 상속합니다. `server`에서 설정한 것이 `X-Release`이고 `location`에서 추가한 것이 `Cache-Control`뿐이더라도, 원래 있던 `X-Release`는 사라집니다.

로컬에서 Nginx 1.28.3으로 검증할 때, 저는 `add_header X-Release v1;`을 공통 설정 파일에 넣고 `server`와 캐시를 설정한 두 `location`에서 각각 `include`로 불러왔습니다. 진입 HTML과 JS 파일 모두 `X-Release: v1`을 받았고, 각자의 캐시 전략도 그대로 유지되었습니다. Nginx 1.29.3부터는 [`add_header_inherit merge;`](https://nginx.org/en/docs/http/ngx_http_headers_module.html#add_header_inherit)로 상하 두 레벨의 설정을 병합할 수도 있습니다.

## 버전 배포와 롤백

### 롤링 배포를 할 때 가끔 JS 파일에서 404가 나는 이유는 무엇일까요?

롤링 배포 중에는 브라우저가 이미 업데이트된 노드에서 새 버전의 `index.html`을 받고서, 아직 업데이트되지 않은 노드에서 새 버전의 JS 파일을 내려받으려 할 수 있습니다.

저는 macOS에서 Vite 8.4.4로 두 번 빌드했고, 페이지에 표시되는 버전 번호 `VITE_RELEASE`만 수정했습니다. Nginx의 로컬 포트 두 개로 노드 두 대를 모의하고, A에는 v2만, B에는 v1만 두었습니다. 두 포트에 각각 두 버전의 진입 스크립트를 요청했습니다.

| 요청 경로                         | A (v2) | B (v1) |
| --------------------------------- | ------ | ------ |
| `/assets/index-B59bsV6j.js` (v1)  | 404    | 200    |
| `/assets/index-DUkY022W.js` (v2)  | 200    | 404    |

두 노드의 진입 HTML은 그대로 두고, 둘 다 새 버전과 옛 버전의 정적 리소스를 모두 갖추게 했습니다. 같은 요청을 4번 다시 보내자 이번에는 모두 200이 반환되었습니다.

![노드 B에 새 버전 정적 리소스를 채운 뒤에는 노드 A에서 받은 페이지가 스크립트를 정상적으로 불러옵니다](./images/frontend-backend-deployment/rolling-assets.svg)

그래서 **먼저 새 버전의 정적 리소스를 모든 노드에 동기화하고, 접근이 되는지 확인한 뒤, 진입 HTML을 점진적으로 전환**하는 것을 권장합니다. 정적 리소스를 오브젝트 스토리지에 한데 모아 둔다면, 실제 리소스 주소로 새 파일에 접근할 수 있는지도 먼저 확인해야 합니다.

### 새 버전 배포가 끝났으면 옛 버전의 JS 파일은 삭제해도 될까요?

서두르지 마세요. 사용자가 계속 닫지 않은 옛 페이지가 새 버전 배포 이후에야 처음으로 어떤 온디맨드 로딩 페이지에 접근할 수도 있습니다. 해당 JS 파일은 그전에 내려받은 적이 전혀 없으므로, 캐시 시간을 아무리 길게 설정해도 소용이 없습니다.

옛 버전의 JS, CSS 같은 리소스를 얼마나 오래 보관할지는 사용자가 얼마나 오래 머무를 수 있는지, 얼마 동안 롤백을 지원해야 하는지, 그리고 스토리지 비용에 달려 있습니다.

### 프런트엔드 프로젝트는 어떻게 롤백할까요?

두 버전의 프런트엔드에서 바뀐 것이 진입 HTML과 해시가 붙은 정적 리소스뿐이고 두 버전의 리소스가 모두 남아 있다면, 진입 HTML만 이전 버전으로 되돌리면 됩니다.

저는 로컬에서 v1을 먼저 배포하고, 이어서 v2를 배포한 뒤, 마지막으로 v1 진입 파일로 되돌렸습니다. 전환할 때마다 빌드 시 저장해 둔 파일 목록에 따라 `assets/` 아래의 정적 파일을 하나씩 요청했습니다.

| 작업                    | 진입 HTML이 참조하는 JS | 정상적으로 읽을 수 있는 정적 파일 수 |
| ----------------------- | ----------------------- | ------------------------------------ |
| v1 배포                 | `index-B59bsV6j.js`     | 9                                    |
| v2 배포, 옛 리소스 유지 | `index-DUkY022W.js`     | 10                                   |
| v1 진입 HTML로 되돌림   | `index-B59bsV6j.js`     | 10                                   |

두 버전의 `assets/` 디렉터리에는 각각 파일이 9개씩 있고 그중 8개가 같으므로, 합치면 모두 10개입니다.

Network 패널을 열어 문서 요청을 찾고, Response 안의 `<script src="...">`가 어떤 파일을 참조하는지 본 다음 브라우저가 그 파일을 정상적으로 로드하는지 확인해 보시기 바랍니다.

**프런트엔드를 롤백해도 백엔드가 이미 처리를 마친 비즈니스 작업은 취소되지 않습니다.** 로컬 테스트에서 v2를 배포한 뒤 주문 하나를 승인하고, 백엔드 프로세스와 데이터는 그대로 둔 채 진입 HTML만 v1으로 되돌렸습니다. `/api/orders/21`을 다시 요청하자 받은 것은 여전히 이 레코드였습니다.

```json
{ "id": "21", "dept": "A", "status": "approved", "opinion": "同意" }
```

![진입 파일을 v1으로 롤백해도 주문의 승인 상태는 그대로 approved입니다](./images/frontend-backend-deployment/entry-rollback.svg)

배포하기 전에 옛 페이지로 새 API를 한 번 호출해 보고, [API의 하위 호환성](./spring-dto-compatibility.md)을 점검하기를 권합니다. 옛 버전 정적 파일이 모두 정상적으로 로드되더라도, API가 옛 페이지에서 사용하는 필드를 더 이상 반환하지 않으면 페이지가 일부만 표시될 수 있습니다.

<!-- @include: @article-footer.snippet.md -->
