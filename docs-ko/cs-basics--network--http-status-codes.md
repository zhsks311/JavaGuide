---
title: HTTP 주요 상태 코드 정리(애플리케이션 계층)
description: 자주 쓰이는 HTTP 상태 코드의 의미와 사용 시나리오를 정리하고, 201/204처럼 헷갈리기 쉬운 부분을 짚어 API 설계와 디버깅 효율을 높입니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
head:
  - - meta
    - name: keywords
      content: HTTP 상태 코드,2xx,3xx,4xx,5xx,리다이렉트,에러 코드,201 Created,204 No Content
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/http-status-codes.md

HTTP 상태 코드는 서버가 클라이언트에 돌려주는 처리 결과 요약입니다. 상태 코드 하나만 봐도 요청이 성공했는지, 리다이렉트인지, 클라이언트 쪽 오류인지, 서버 쪽 오류인지 대부분 판단할 수 있습니다.

상태 코드는 그저 숫자처럼 보이지만, 301과 302, 401과 403, 500과 502, 201과 204처럼 헷갈리기 쉬운 코드가 많습니다.

이 글은 주로 다음 질문에 답합니다.

1. 1xx, 2xx, 3xx, 4xx, 5xx는 각각 어떤 유형의 결과를 나타내나요?
2. 자주 쓰는 성공 상태 코드인 200, 201, 204는 어떻게 다른가요?
3. 자주 보는 클라이언트 오류인 400, 401, 403, 404는 어떻게 이해해야 하나요?
4. 자주 보는 서버 오류인 500, 502, 503, 504는 보통 무엇을 의미하나요?

![주요 HTTP 상태 코드](https://oss.javaguide.cn/github/javaguide/cs-basics/network/http-status-code.png)

### 1xx Informational(정보성 상태 코드)

다른 범주의 상태 코드와 달리 1xx는 평소에 마주칠 일이 거의 없으므로 여기서는 건너뜁니다.

### 2xx Success(성공 상태 코드)

- **200 OK**: 요청이 성공적으로 처리되었습니다. 예를 들어 사용자 데이터를 조회하는 HTTP 요청을 서버에 보냈고, 서버가 사용자 데이터를 올바르게 반환한 경우입니다. 평소 가장 흔하게 보는 HTTP 상태 코드입니다.
- **201 Created**: 요청이 성공적으로 처리되어 서버에 ~~새로운 리소스 하나~~가 생성되었습니다. 예를 들어 POST 요청으로 새 사용자를 생성하는 경우입니다.
- **202 Accepted**: 서버가 요청을 받았지만 아직 처리하지 않았습니다. 예를 들어 리포트 생성이나 Excel 내보내기처럼 서버가 처리하는 데 오래 걸리는 요청을 보냈을 때, 서버가 요청은 받았지만 아직 처리를 끝내지 못한 경우입니다.
- **204 No Content**: 서버가 요청을 성공적으로 처리했지만 반환할 내용이 없습니다. 예를 들어 사용자를 삭제하는 요청을 보냈고, 서버가 삭제를 성공적으로 처리했지만 아무 내용도 반환하지 않는 경우입니다.

🐛 정정(참고: [issue#2458](https://github.com/Snailclimb/JavaGuide/issues/2458)): 201 Created 상태 코드는 더 정확하게는 하나 이상의 새로운 리소스를 생성했다는 의미입니다. 참고: <https://httpwg.org/specs/rfc9110.html#status.201>.

![RFC 9110의 201 Created 상태 코드 정의](https://oss.javaguide.cn/github/javaguide/cs-basics/network/rfc9110-201-created.png)

여기서는 204 상태 코드를 특별히 짚고 넘어가겠습니다. 평소 공부하거나 일하면서 마주치는 횟수가 많지 않기 때문입니다.

[HTTP RFC 2616의 204 상태 코드 설명](https://tools.ietf.org/html/rfc2616#section-10.2.5)은 다음과 같습니다.

> The server has fulfilled the request but does not need to return an
> entity-body, and might want to return updated metainformation. The
> response MAY include new or updated metainformation in the form of
> entity-headers, which if present SHOULD be associated with the
> requested variant.
>
> If the client is a user agent, it SHOULD NOT change its document view
> from that which caused the request to be sent. This response is
> primarily intended to allow input for actions to take place without
> causing a change to the user agent's active document view, although
> any new or updated metainformation SHOULD be applied to the document
> currently in the user agent's active view.
>
> The 204 response MUST NOT include a message-body, and thus is always
> terminated by the first empty line after the header fields.

간단히 말해 204 상태 코드는 서버에 HTTP 요청을 보낸 뒤 처리 성공 여부만 중요한 상황을 나타냅니다. 즉 우리가 필요한 것은 true/false라는 결과 하나뿐입니다.

예를 들어 보겠습니다. 마음에 둔 여자에게 "제가 당신을 좋아해도 될까요?"라고 물었고, 상대가 "좋아요!"라고 답했다고 해 봅시다. 이 여자를 서버라고 생각하면 204 상태 코드를 이해하기 쉽습니다.

### 3xx Redirection(리다이렉트 상태 코드)

- **301 Moved Permanently**: 리소스가 영구적으로 리다이렉트되었습니다. 예를 들어 웹사이트 주소가 바뀐 경우입니다.
- **302 Found**: 리소스가 임시로 리다이렉트되었습니다. 예를 들어 웹사이트의 일부 리소스가 일시적으로 다른 주소로 옮겨진 경우입니다.

### 4xx Client Error(클라이언트 오류 상태 코드)

- **400 Bad Request**: 보낸 HTTP 요청에 문제가 있습니다. 예를 들어 요청 파라미터가 유효하지 않거나 요청 메서드가 잘못된 경우입니다.
- **401 Unauthorized**: 인증되지 않은 상태에서 인증이 필요한 리소스를 요청했습니다.
- **403 Forbidden**: HTTP 요청을 처리하지 않고 곧바로 거부합니다. 보통 부적절한 요청에 대해 사용합니다.
- **404 Not Found**: 요청한 리소스를 서버에서 찾지 못했습니다. 예를 들어 특정 사용자의 정보를 요청했는데 서버가 해당 사용자를 찾지 못한 경우입니다.
- **409 Conflict**: 요청한 리소스가 서버의 현재 상태와 충돌하여 요청을 처리할 수 없음을 나타냅니다.

### 5xx Server Error(서버 오류 상태 코드)

- **500 Internal Server Error**: 서버에 문제가 생겼습니다(보통 서버에 버그가 있는 경우입니다). 예를 들어 서버가 요청을 처리하다가 갑자기 예외가 발생했는데, 그 예외가 서버에서 제대로 처리되지 않은 경우입니다.
- **502 Bad Gateway**: 게이트웨이가 요청을 서버로 전달했는데, 서버가 잘못된 응답을 반환했습니다.

### 참고

- <https://www.restapitutorial.com/httpstatuscodes.html>
- <https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Status>
- <https://en.wikipedia.org/wiki/List_of_HTTP_status_codes>
- <https://segmentfault.com/a/1190000018264501>
