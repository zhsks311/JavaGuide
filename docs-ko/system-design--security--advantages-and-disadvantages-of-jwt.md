---
title: JWT 인증의 장단점 분석
description: JWT 인증의 장단점을 심층 분석하고, JWT를 능동적으로 무효화할 수 없는 문제와 토큰 갱신 문제 및 그 해결 방안을 설명합니다.
category: 시스템 설계
tag:
  - 보안
head:
  - - meta
    - name: keywords
      content: JWT,Token 인증,무상태 인증,JWT 단점,Refresh Token,로그아웃 무효화,보안 위험,대안
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/advantages-and-disadvantages-of-jwt.md

신입 채용 면접에서 대부분의 지원자는 인증/로그인에 JWT를 사용한다고 답합니다. JWT의 개념이나 JWT를 사용하는 이유를 물으면 어느 정도는 대답하지만, JWT가 가진 문제점과 해결 방안을 물으면 제대로 답하는 지원자는 소수에 불과합니다.

JWT는 만능 해결책이 아니며 결함도 많아서, 최선의 선택이 아닌 경우가 많습니다. 이 글에서는 JWT 인증의 장단점과 자주 발생하는 문제의 해결 방법을 함께 살펴보고, 왜 많은 사람이 더 이상 JWT 사용을 권장하지 않는지 알아보겠습니다.

JWT의 기본 개념은 제가 쓴 이 글을 참고하세요: [JWT 기본 개념 상세 설명](https://javaguide.cn/system-design/security/jwt-intro.html).

## JWT의 장점

Session 인증 방식과 비교했을 때, JWT로 인증하면 주로 다음 4가지 장점이 있습니다.

### 무상태

JWT는 인증에 필요한 모든 정보를 스스로 포함하고 있으므로 서버가 JWT 정보를 저장할 필요가 없습니다. 이는 시스템의 가용성과 확장성을 높이고 서버의 부담을 크게 줄여 줍니다.

하지만 바로 이 무상태 특성 때문에 JWT의 가장 큰 단점이 생깁니다. 바로 **통제할 수 없다는 점**입니다!

예를 들어 JWT 유효 기간 중에 특정 JWT를 폐기하거나 권한을 변경하려 해도 즉시 적용되지 않으며, 보통 유효 기간이 끝나야 반영됩니다. 또 사용자가 Logout해도 JWT는 여전히 유효합니다. 백엔드에 추가 처리 로직을 넣어 무효화된 JWT를 저장해 두고, 백엔드에서 JWT가 유효한지 먼저 검증한 뒤 처리하는 방식이 아니라면 말입니다. 구체적인 해결 방법은 뒤에서 자세히 소개하므로 여기서는 간단히 언급만 합니다.

### Authorization Header를 사용하면 전통적인 CSRF 위험을 낮출 수 있음

**CSRF(Cross Site Request Forgery)** 는 보통 **크로스 사이트 요청 위조**로 번역하며, 네트워크 공격 분야에 속합니다. SQL 인젝션, XSS 같은 보안 공격에 비해 CSRF는 인지도가 낮은 편입니다. 하지만 시스템을 개발할 때 반드시 고려해야 하는 보안 위협입니다. 업계 기술 표준으로 꼽히는 Google의 제품 Gmail도 2007년에 CSRF 취약점이 공개되어 Gmail 사용자에게 큰 피해를 준 적이 있습니다.

**그렇다면 크로스 사이트 요청 위조란 정확히 무엇일까요?** 간단히 말해 당신의 신원으로 좋지 않은 일을 하는 것입니다(악의적인 송금처럼 당신에게 불리한 요청을 보내는 것).

간단한 예를 들어 보겠습니다. 샤오좡은 어느 인터넷 뱅킹에 로그인한 상태에서 인터넷 뱅킹 게시판에 들어갔고, 한 게시글 아래에서 "과학적 재테크, 연 수익률 1만 위안 이상"이라고 적힌 링크를 봤습니다. 호기심에 링크를 클릭했는데 계좌에서 10000위안이 사라졌습니다. 어떻게 된 일일까요? 해커가 링크에 요청을 숨겨 두었고, 이 요청이 샤오좡의 신원을 그대로 이용해 은행에 송금 요청을 보낸 것입니다. 즉 당신의 Cookie를 통해 은행에 요청을 보낸 셈입니다.

```html
<a href="http://www.mybank.com/Transfer?bankId=11&money=10000"
  >과학적 재테크, 연 수익률 1만 위안 이상</a
>
```

전통적인 CSRF 공격은 브라우저가 인증 정보를 자동으로 첨부하는 특성을 이용합니다. 가장 흔한 인증 정보는 Cookie 안의 `SessionID`입니다. 공격자가 `SessionID`를 읽을 수 없더라도, 브라우저가 이를 담아 대상 사이트로 요청을 보내도록 유도할 수는 있습니다.

또한 반드시 링크를 클릭해야만 공격이 성립하는 것은 아닙니다. 많은 경우 특정 페이지를 열기만 해도 CSRF 공격이 발생합니다.

```html
<img src="http://www.mybank.com/Transfer?bankId=11&money=10000" />
```

**그런데 JWT를 사용하면 CSRF 위험이 더 낮다고 하는 이유는 무엇일까요?**

클라이언트가 JWT를 Bearer Token으로 사용해 HTTP `Authorization` Header에 명시적으로 넣어 보내면, 브라우저는 Cookie처럼 이를 크로스 사이트 요청에 자동으로 첨부하지 않습니다. 따라서 이런 전통적인 CSRF 위험을 낮출 수 있습니다. 여기서 효과를 내는 것은 인증 정보의 전달 방식이지 JWT라는 데이터 형식 자체가 아닙니다.

다만 이를 근거로 JWT를 기본적으로 `localStorage`에 저장해서는 안 됩니다. 같은 출처(Same-Origin) 페이지의 임의의 악성 스크립트가 Web Storage를 읽을 수 있으므로, XSS 취약점 하나로 access token이나 refresh token이 직접 탈취될 수 있습니다. 브라우저 애플리케이션은 위협 모델에 맞춰 방식을 선택해야 합니다. 예를 들어 `HttpOnly`, `Secure`, 적절한 `SameSite` 속성을 가진 Cookie를 사용하거나, Backend For Frontend(BFF)를 사용해 토큰을 서버 측에 보관할 수 있습니다.

Cookie로 로그인 인증 정보를 저장한다면 CSRF 방어도 함께 해야 합니다. 예를 들어 CSRF Token, `Origin`/`Referer` 검증, `SameSite` Cookie가 있습니다. `SameSite`는 보통 심층 방어(Defense in Depth)로 사용해야 하며, 모든 배포 환경에서 CSRF Token을 단독으로 대체할 수는 없습니다.

XSS 방어는 범용적인 "의심스러운 문자열 필터"에 의존해서는 안 됩니다. 데이터를 HTML, 속성, JavaScript, CSS, URL 등 각기 다른 컨텍스트로 출력할 때 컨텍스트별로 올바르게 인코딩하는 방식이 더 신뢰할 수 있습니다. 사용자가 HTML을 제출하는 것을 실제로 허용해야 한다면 지속적으로 업데이트되는 성숙한 HTML 정제 라이브러리를 사용하고, 추가로 CSP 같은 메커니즘으로 심층 방어를 제공해야 합니다.

### 모바일 애플리케이션에 적합

Session으로 인증하려면 서버 측에 정보를 저장해야 하고, Cookie에 의존해야 하므로(Cookie에 `SessionId`를 저장해야 함) 모바일 환경에는 적합하지 않습니다.

반면 JWT 인증에는 이런 문제가 없습니다. 클라이언트가 JWT를 저장할 수만 있으면 사용할 수 있고, JWT는 언어에 상관없이 사용할 수 있기 때문입니다.

> Session 인증이 왜 모바일에 적합하지 않을까요?
>
> 1. 상태 관리: Session은 서버 측 상태 관리에 기반하는데, 모바일 애플리케이션은 보통 무상태입니다. 모바일 기기의 연결은 불안정하거나 끊길 수 있어 장기간 세션 상태를 유지하기 어렵습니다. Session으로 인증하면 모바일 앱이 서버와 빈번하게 세션을 유지해야 하므로 네트워크 비용과 복잡도가 늘어납니다.
> 2. 호환성: 모바일 애플리케이션은 보통 iOS, Android, Web 등 여러 플랫폼을 대상으로 합니다. 플랫폼마다 Session을 관리하고 저장하는 방식이 달라 크로스 플랫폼 호환성 문제가 생길 수 있습니다.
> 3. 보안성: 모바일 기기는 보통 신뢰할 수 없는 네트워크 환경에 놓여 있어 데이터 유출과 공격의 위험이 있습니다. 민감한 세션 정보를 모바일 기기에 저장하면 공격당할 잠재 위험이 커집니다.

### 싱글 사인온(SSO)에 유리

Session으로 인증하면서 싱글 사인온을 구현하려면 사용자의 Session 정보를 한 대의 컴퓨터에 저장해야 하고, Cookie 크로스 도메인 문제도 흔히 겪게 됩니다. 하지만 JWT로 인증하면 JWT가 클라이언트에 저장되므로 이런 문제가 없습니다.

## JWT 인증의 흔한 문제와 해결 방법

### 로그아웃 등의 상황에서도 JWT가 여전히 유효함

이와 비슷한 구체적인 상황은 다음과 같습니다.

- 로그아웃
- 비밀번호 변경
- 서버가 특정 사용자의 권한이나 역할을 변경한 경우
- 사용자 계정이 정지/삭제된 경우
- 서버에 의해 사용자가 강제 로그아웃된 경우
- 사용자가 강제로 접속 종료된 경우
- ……

이 문제는 Session 인증 방식에서는 발생하지 않습니다. Session 인증에서는 이런 상황이 생기면 서버가 해당 Session 기록을 삭제하면 되기 때문입니다. 하지만 JWT 인증 방식에서는 해결이 쉽지 않습니다. 앞서 말했듯 JWT는 한번 발급되면 백엔드에 다른 로직을 추가하지 않는 한 만료될 때까지 유효합니다.

그렇다면 이 문제를 어떻게 해결할까요? 많은 자료를 찾아본 뒤 다음 4가지 방안으로 간단히 정리했습니다.

**1. JWT를 데이터베이스에 저장**

유효한 JWT를 데이터베이스에 저장하며, Redis 같은 인메모리 데이터베이스를 쓰는 것이 더 좋습니다. 특정 JWT를 무효화해야 하면 Redis에서 해당 JWT를 삭제하면 됩니다. 하지만 이렇게 하면 JWT를 사용할 때마다 먼저 Redis에서 JWT가 존재하는지 조회해야 하고, JWT의 무상태 원칙에도 어긋납니다.

**2. 블랙리스트 방식**

위 방식과 비슷하게 Redis 같은 인메모리 데이터베이스로 블랙리스트를 관리하고, 특정 JWT를 무효화하려면 해당 JWT를 **블랙리스트**에 추가합니다. 이후 JWT로 요청할 때마다 먼저 이 JWT가 블랙리스트에 있는지 확인합니다.

앞의 두 방안의 핵심은 유효한 JWT를 저장하거나 특정 JWT를 블랙리스트에 올리는 것입니다.

두 방안 모두 JWT의 무상태 원칙에 어긋나지만, 실제 프로젝트에서는 보통 이 두 방안을 사용합니다.

**3. 키(Secret) 변경**:

사용자마다 전용 키를 만들어 두고, 특정 JWT를 무효화하고 싶으면 해당 사용자의 키를 바꿉니다. 하지만 이 방식은 앞의 두 방식처럼 인메모리 데이터베이스를 도입하는 것보다 더 큰 문제를 가져옵니다.

- 서비스가 분산 환경이라면 새 JWT를 발급할 때마다 여러 서버에 키를 동기화해야 합니다. 이를 위해 키를 데이터베이스나 다른 외부 서비스에 저장해야 하는데, 그러면 Session 인증과 별 차이가 없어집니다.
- 사용자가 두 개의 브라우저나 휴대폰에서 동시에 시스템에 접속해 있을 때 한 곳에서 로그아웃하면 다른 모든 곳에서 다시 로그인해야 하는데, 이는 바람직하지 않습니다.

**4. 토큰 유효 기간을 짧게 유지하고 자주 교체**

매우 단순한 방식입니다. 하지만 사용자의 로그인 상태가 지속적으로 기록되지 않고 사용자가 자주 로그인해야 합니다.

한편 비밀번호를 변경한 뒤에도 JWT가 유효한 문제는 비교적 쉽게 해결할 수 있습니다. 제가 괜찮다고 생각하는 방법은 **사용자 비밀번호의 해시값으로 JWT에 서명하는 것**입니다. 그러면 비밀번호가 바뀔 때 이전 토큰은 모두 자동으로 검증에 실패합니다.

### JWT 갱신 문제

JWT 유효 기간은 너무 길지 않게 설정하라고 권장하는 것이 일반적입니다. 그렇다면 JWT가 만료된 뒤에는 어떻게 인증하고, 사용자가 자주 다시 로그인하지 않도록 JWT를 동적으로 갱신하려면 어떻게 해야 할까요?

먼저 Session 인증에서의 일반적인 방식을 살펴보겠습니다. **Session 유효 기간이 30분이라면, 30분 안에 사용자의 접근이 있을 때 Session 유효 기간을 30분 연장합니다.**

JWT 인증에서는 갱신 문제를 어떻게 해결해야 할까요? 많은 자료를 찾아본 뒤 다음 4가지 방안으로 간단히 정리했습니다.

**1. Session 인증과 비슷한 방식 (비권장)**

이 방안은 대부분의 상황에 충분합니다. 서버가 발급하는 JWT 유효 기간을 30분으로 설정했다고 가정합니다. 서버가 검증할 때마다 JWT가 곧 만료될 것으로 판단되면 새 JWT를 생성해 클라이언트에 보냅니다. 클라이언트는 요청할 때마다 새 JWT와 기존 JWT를 비교하고, 서로 다르면 로컬의 JWT를 갱신합니다. 이 방식의 문제는 만료가 임박했을 때의 요청에서만 JWT가 갱신된다는 점으로, 클라이언트에 그다지 친화적이지 않습니다.

**2. 매 요청마다 새 JWT를 반환 (비권장)**

발상은 매우 단순하지만 비용이 큽니다. 특히 서버가 JWT를 저장하고 관리해야 하는 경우에는 더 그렇습니다.

**3. JWT 유효 기간을 한밤중까지로 설정 (비권장)**

이 방안은 절충안으로, 대부분의 사용자가 낮 동안 정상적으로 로그인 상태를 유지할 수 있도록 보장합니다. 보안 요구 수준이 높지 않은 시스템에 적합합니다.

**4. 단기 Access Token과 장기 Refresh Token 사용 (권장)**

하나는 예를 들어 30분 뒤에 만료되는 단기 access token이고, 다른 하나는 수명이 더 긴 refresh token으로, 새 access token을 얻는 용도로만 사용합니다. 둘 다 반드시 JWT 형식일 필요는 없습니다. refresh token은 권한이 높고 수명이 길어 공격자가 집중적으로 노리는 인증 정보이므로, 사용 빈도가 낮다고 해서 "유출되기 어렵다"고 생각해서는 안 됩니다.

클라이언트는 로그인 후 매 요청에 access token을 담아 보냅니다. access token이 만료되면 클라이언트는 보호된 refresh token으로 새 access token을 발급받습니다. 브라우저 애플리케이션은 refresh token을 기본적으로 `localStorage`에 넣어서는 안 되며, BFF나 보호된 Cookie를 사용해 스크립트가 토큰을 직접 읽을 위험을 낮출 수 있습니다.

이 방안의 단점은 다음과 같습니다.

- 클라이언트의 협조가 필요합니다.
- 사용자 로그아웃, 비밀번호 변경 또는 기타 보안 이벤트가 발생하면 해당 refresh 권한을 폐기해야 합니다.
- JWT를 다시 요청해서 받는 동안 JWT를 잠시 사용할 수 없는 상황이 생깁니다(클라이언트에 타이머를 설정해 두고, accessJWT가 만료되기 직전에 미리 refreshJWT로 새 accessJWT를 받아 오는 방식으로 해결할 수 있습니다).
- Public Client의 경우 인가 서버가 Refresh Token Rotation을 사용하고 이전 토큰의 재사용(Replay)을 탐지해야 하며, 또는 발신자 제약(Sender-Constrained) refresh token을 사용해야 합니다. 또한 refresh token은 클라이언트, 인가 범위, 리소스 서버에 바인딩하고 유휴 만료 시간도 설정해야 합니다.

### JWT 크기가 너무 큼

JWT는 구조가 복잡하고(Header, Payload, Signature) 추가 정보가 더 많이 들어 있으며 Base64Url 인코딩도 거쳐야 하므로 크기가 커져 네트워크 전송 비용이 늘어납니다.

JWT 구성:

![JWT 구성](https://oss.javaguide.cn/javaguide/system-design/jwt/jwt-composition.png)

JWT 예시:

```plain
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.
eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.
SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

해결 방법:

- JWT Payload(페이로드)의 정보를 최대한 줄이고 꼭 필요한 사용자 및 권한 정보만 남깁니다.
- JWT를 전송하기 전에 GZIP 같은 압축 알고리즘으로 JWT를 압축해 크기를 줄입니다.
- 경우에 따라서는 전통적인 Token을 사용하는 편이 더 적합할 수 있습니다. 전통적인 Token은 보통 고유 식별자일 뿐이며, 대응하는 정보(예: 사용자 ID, Token 만료 시간, 권한 정보)는 서버 측에 저장하고 보통 Redis에 보관합니다.

## 정리

JWT의 매우 중요한 장점 하나는 무상태라는 것이지만, 실제 프로젝트에서 JWT를 인증/로그인에 합리적으로 사용하려면 결국 JWT 정보를 저장해야 합니다.

JWT는 만능 해결책이 아니며 결함도 많습니다. JWT와 Session 중 무엇을 선택할지는 프로젝트의 구체적인 요구 사항에 따라 결정해야 합니다. 절대로 JWT를 무조건 치켜세우면서 다른 인증 방식을 무시해서는 안 됩니다.

또한 JWT를 쓰지 않고, 일반 Token(무작위로 생성한 ID로, 구체적인 정보를 포함하지 않음)과 Redis를 결합해 인증하는 것도 충분히 가능합니다.

## 참고

- RFC 9700 - Best Current Practice for OAuth 2.0 Security：<https://www.rfc-editor.org/rfc/rfc9700.html>
- OWASP Session Management Cheat Sheet：<https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html>
- OWASP Cross Site Scripting Prevention Cheat Sheet：<https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html>
- JWT 초상세 분석 (중국어 글)：<https://learnku.com/articles/17883>
- How to log out when using JWT：<https://medium.com/devgorilla/how-to-log-out-when-using-jwt-a8c7823e8a6>
- CSRF protection with JSON Web JWTs：<https://medium.com/@agungsantoso/csrf-protection-with-json-web-JWTs-83e0f2fcbcc>
- Invalidating JSON Web JWTs：<https://stackoverflow.com/questions/21978658/invalidating-json-web-JWTs>
