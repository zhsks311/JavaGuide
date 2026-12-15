---
title: JWT란 무엇인가? JWT 구조, 파싱과 로그인 인증 상세 설명
description: JWT(JSON Web Token)란 무엇일까요? 이 글은 예제를 통해 Header, Payload, Signature 세 부분의 구조, Base64Url 파싱, 서명 검증, 만료 시간, 로그인 인증 흐름을 설명하고 일반적인 보안 위험도 짚어 줍니다.
category: 시스템 설계
tag:
  - 보안
head:
  - - meta
    - name: keywords
      content: JWT란,JWT 파싱,JWT Token,JWT 인증,JSON Web Token,Token 인증,무상태,Header Payload Signature,서명 알고리즘,로그인 인증,CSRF
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/jwt-intro.md

## JWT란 무엇인가?

JWT(JSON Web Token)는 [RFC 7519](https://datatracker.ietf.org/doc/html/rfc7519)에서 정의한, 간결하고 URL에 안전한 클레임(claim) 표현 형식입니다. 로그인에 성공한 뒤 서버는 사용자 식별자, 권한 범위, 만료 시간 같은 클레임을 JWT에 담을 수 있습니다. 클라이언트는 이후 요청에 이를 포함해 보내고, 서버는 서명과 관련 클레임을 검증한 뒤 통과 여부를 결정합니다.

JWT에는 인증에 필요한 클레임을 담을 수 있으므로, 서버가 전통적인 Session 방식처럼 세션 상태를 저장하지 않아도 될 수 있습니다. 다만 토큰 폐기, 권한 변경, 강제 로그아웃 같은 요구 사항에는 여전히 서버 측 상태가 필요할 수 있으므로, "JWT를 쓴다"는 이유만으로 시스템이 완전히 무상태라고 단정해서는 안 됩니다.

JWT의 Header와 Payload는 Base64Url로 인코딩되어 있을 뿐이어서 토큰을 얻은 사람은 누구나 디코딩할 수 있으므로, 비밀번호나 주민등록번호 같은 민감한 정보를 Payload에 넣어서는 안 됩니다. 서명은 내용이 변조되었는지 검증하기 위한 것이며, 내용을 암호화하지는 않습니다.

클라이언트가 JWT를 Bearer Token으로 `Authorization` Header에 명시적으로 넣는다면 브라우저가 Cookie처럼 자동으로 첨부하지 않으므로, 전통적인 CSRF 위험을 낮출 수 있습니다. 하지만 이는 자격 증명의 전송과 저장 방식에 달린 문제이지 JWT 형식 자체의 특성이 아닙니다. JWT를 Cookie에 넣는다면 여전히 CSRF 방어가 필요합니다.

[JWT 장단점 분석](system-design--security--advantages-and-disadvantages-of-jwt.md)에서 JWT로 신원 인증을 할 때의 장점과 한계를 자세히 소개합니다.

다음은 [RFC 7519](https://datatracker.ietf.org/doc/html/rfc7519)가 내린 JWT의 정의입니다.

> JSON Web Token (JWT) is a compact, URL-safe means of representing claims to be transferred between two parties. The claims in a JWT are encoded as a JSON object that is used as the payload of a JSON Web Signature (JWS) structure or as the plaintext of a JSON Web Encryption (JWE) structure, enabling the claims to be digitally signed or integrity protected with a Message Authentication Code (MAC) and/or encrypted. ——[JSON Web Token (JWT)](https://datatracker.ietf.org/doc/html/rfc7519)

## JWT는 어떤 부분으로 구성되나요?

![JWT 구성](https://oss.javaguide.cn/javaguide/system-design/jwt/jwt-composition.png)

JWT는 보통 `.`으로 구분된 Base64Url 인코딩 부분 세 개로 구성됩니다.

- **Header(헤더)**: JWT의 메타데이터를 설명하며 토큰 유형과 서명 알고리즘을 포함합니다. Header를 Base64Url로 인코딩한 것이 JWT의 첫 번째 부분이 됩니다.
- **Payload(페이로드)**: 전달할 클레임(Claims)을 담습니다. 예: `sub`(subject, 주제), `jti`(JWT ID). Payload를 Base64Url로 인코딩한 것이 JWT의 두 번째 부분이 됩니다.
- **Signature(서명)**: 인코딩된 Header, Payload, 서명 알고리즘, 서명 키로 계산합니다. HS256은 공유 키를 사용하고, RS256, ES256 같은 비대칭 알고리즘은 개인 키로 서명하고 공개 키로 검증합니다.

JWT는 보통 `xxxxx.yyyyy.zzzzz` 형태입니다.

예시:

```plain
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.
eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.
SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

[jwt.io](https://jwt.io/)에서 예제 JWT를 디코딩하면 Header, Payload, Signature 세 부분을 확인할 수 있습니다. 운영 환경의 실제 토큰에는 사용자 식별자와 권한 정보가 들어 있을 수 있으므로 서드파티 온라인 도구에 복사해 넣지 마세요.

Header와 Payload는 모두 JSON 데이터이고, Signature는 인코딩된 Header, Payload, 서명 키로 계산됩니다.

![](https://oss.javaguide.cn/javaguide/system-design/jwt/jwt.io.png)

### JWT 파싱과 JWT 검증은 어떻게 다른가요?

JWT 파싱은 Header와 Payload를 Base64Url 디코딩할 뿐이며 키가 필요 없습니다. 토큰을 얻은 사람이라면 누구나 파싱할 수 있으므로, 파싱 결과는 토큰이 신뢰할 만하다는 증거가 되지 못합니다.

JWT 검증은 지정한 알고리즘과 키로 Signature를 확인하고, `exp`, `nbf`, `iss`, `aud` 등의 클레임도 검사해야 합니다. 서명과 업무상 요구되는 클레임이 모두 검증을 통과해야 서버가 토큰 속 신원과 권한 정보를 신뢰할 수 있습니다.

### Header

Header는 보통 두 부분으로 구성됩니다.

- `typ`(Type): 토큰 유형으로, 곧 JWT입니다.
- `alg`(Algorithm): 서명 알고리즘. 예: HS256.

예시:

```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

JSON 형태의 Header를 Base64Url로 인코딩한 것이 JWT의 첫 번째 부분이 됩니다.

### Payload

Payload도 JSON 데이터이며 Claims(클레임)를 포함합니다.

Claims는 세 종류로 나뉩니다.

- **Registered Claims(등록된 클레임)**: 미리 정의된 클레임으로, 사용을 권장하지만 필수는 아닙니다.
- **Public Claims(공개 클레임)**: JWT 발급자가 직접 정의할 수 있는 클레임이지만, 충돌을 피하려면 [IANA JSON Web Token Registry](https://www.iana.org/assignments/jwt/jwt.xhtml)에 정의해야 합니다.
- **Private Claims(비공개 클레임)**: 프로젝트 필요에 따라 JWT 발급자가 직접 정의하는 클레임으로, 실제 프로젝트에서 사용하기에 더 적합합니다.

다음은 자주 쓰이는 등록된 클레임입니다.

- `iss`(issuer): JWT 발급자.
- `iat`(issued at time): JWT 발급 시각.
- `sub`(subject): JWT 주제.
- `aud`(audience): JWT 수신자.
- `exp`(expiration time): JWT 만료 시간.
- `nbf`(not before time): JWT 유효 시작 시각으로, 이 시각보다 이른 JWT는 받아들여 처리해서는 안 됩니다.
- `jti`(JWT ID): JWT 고유 식별자.

예시:

```json
{
  "uid": "ff1212f5-d8d1-4496-bf41-d2dda73de19a",
  "sub": "1234567890",
  "name": "John Doe",
  "exp": 15323232,
  "iat": 1516239022,
  "scope": ["admin", "user"]
}
```

Payload 부분은 기본적으로 암호화되지 않으므로 **절대로 개인 정보를 Payload에 넣지 마세요!!!**

JSON 형태의 Payload를 Base64Url로 인코딩한 것이 JWT의 두 번째 부분이 됩니다.

### Signature

Signature 부분은 앞의 두 부분에 대한 서명으로, JWT(주로 payload)가 변조되는 것을 막는 역할을 합니다.

이 서명을 생성하려면 다음이 필요합니다.

- Header + Payload.
- 서버에 보관하는 서명 키. 비대칭 알고리즘을 사용할 때는 서명용 개인 키가 유출되어서는 안 됩니다.
- 서명 알고리즘.

서명 계산 공식은 다음과 같습니다.

```plain
HMACSHA256(
  base64UrlEncode(header) + "." +
  base64UrlEncode(payload),
  secret)
```

서명을 계산한 뒤 Header, Payload, Signature 세 부분을 "점"(`.`)으로 구분해 하나의 문자열로 이어 붙이면, 이 문자열이 바로 JWT입니다.

## JWT로 신원 검증은 어떻게 하나요?

JWT 기반 신원 검증을 사용하는 애플리케이션에서는 서버가 Payload, Header, 키로 JWT를 만들어 클라이언트에 보냅니다. 클라이언트는 애플리케이션 형태와 위협 모델에 맞게 토큰을 안전하게 보관해야 하며, 이후 요청에 이 토큰을 함께 보냅니다.

![JWT 신원 검증 개념도](https://oss.javaguide.cn/github/javaguide/system-design/jwt/jwt-authentication%20process.png)

단순화한 단계는 다음과 같습니다.

1. 사용자가 시스템에 로그인하기 위해 사용자 이름, 비밀번호, 인증 코드를 서버로 보냅니다.
2. 사용자 이름, 비밀번호, 인증 코드가 올바르면 서버는 서명된 Token, 즉 JWT를 반환합니다.
3. 클라이언트는 Token을 받으면 안전하게 보관합니다. 브라우저 애플리케이션은 BFF를 사용해 토큰을 서버 측에 보관하거나, 상황에 따라 보호된 Cookie를 사용할 수 있습니다.
4. 사용자가 이후 백엔드로 요청을 보낼 때마다 Header에 이 JWT를 포함합니다.
5. 서버는 JWT를 검사하고 그 안에서 사용자 관련 정보를 가져옵니다.

두 가지 권장 사항입니다.

1. JWT를 기본적으로 `localStorage`나 `sessionStorage`에 저장하지 마세요. 같은 출처(origin) 페이지의 악성 스크립트는 모두 Web Storage를 읽을 수 있으므로, XSS 취약점 하나만으로도 토큰이 유출될 수 있습니다. Cookie를 사용할 때는 `HttpOnly`, `Secure`, 적절한 `SameSite` 속성을 설정하고 CSRF 방어도 함께 해야 합니다.
2. Cookie를 쓰지 않는 방식에서 JWT를 전달하는 일반적인 방법은 HTTP Header의 `Authorization` 필드에 넣는 것입니다(`Authorization: Bearer Token`).

**[spring-security-jwt-guide](https://github.com/Snailclimb/spring-security-jwt-guide)** 는 JWT로 신원 인증을 하는 간단한 예제이니, 관심 있는 분은 살펴보세요.

## JWT 변조는 어떻게 막나요?

서명을 올바르게 검증하면, JWT가 유출되거나 가로채이더라도 공격자는 서명 키를 모른 채로는 Header나 Payload를 수정한 뒤 유효한 서명을 만들 수 없습니다. 하지만 서명은 기밀성을 제공하지 않으며, 공격자가 탈취한 유효한 JWT를 그대로 재전송(replay)하는 것도 막지 못합니다.

왜 그럴까요? 서버는 JWT를 받으면 그 안의 Header, Payload, Signature를 파싱합니다. 그리고 Header, Payload, 키로 Signature를 다시 생성합니다. 새로 생성한 Signature와 JWT 안의 Signature를 비교해 같다면 Header와 Payload가 수정되지 않았다는 뜻입니다.

다만 서버의 키까지 유출되면 공격자는 Header와 Payload를 수정하고 유효한 Signature를 다시 만들어 낼 수 있습니다.

서명 키는 반드시 안전하게 보관해야 하며, 교체(rotation)와 폐기 메커니즘을 갖춰야 합니다.

## JWT의 보안성은 어떻게 높이나요?

1. 검증된 오픈소스 라이브러리를 사용하고, JWT 암복호화와 검증 로직을 직접 구현하지 마세요.
2. 서버에서 허용하는 알고리즘 집합을 고정하세요. JWT Header의 `alg`를 그대로 신뢰해 검증 알고리즘을 선택해서는 안 됩니다. HMAC 키는 충분한 무작위성과 길이를 갖춰야 합니다.
3. `iss`, `aud`, `exp`, `nbf`를 포함해 현재 애플리케이션과 관련된 모든 클레임을 검증하고, 허용하는 시계 오차(clock skew)에는 명확한 상한을 두세요.
4. ID Token, Access Token 등 용도가 다른 JWT에는 명시적인 `typ`와 서로 배타적인 검증 규칙을 사용해, 한 종류의 토큰이 다른 상황에 바꿔치기되는 것을 방지하세요.
5. 암호화되지 않은 Payload에 개인 정보를 절대 넣지 말고, 받았지만 아직 검증하지 않은 Claim을 신뢰할 수 있는 입력으로 취급해서도 안 됩니다.
6. 클라이언트 유형에 맞는 안전한 토큰 저장 방식을 선택하고, 토큰의 유효 기간, 권한 범위, 수신자를 제한하세요. 위험이 높은 상황에서는 폐기, 재전송 탐지, 발신자 제약(sender constraint)도 고려해야 합니다.
7. 키는 반드시 안전하게 보관하고 교체를 지원해야 합니다. 더 완전한 보안 요구 사항은 [RFC 8725：JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725.html)를 참고하세요.
