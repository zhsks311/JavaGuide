---
title: SSO 싱글 사인온 상세 설명
description: SSO 싱글 사인온의 원리를 상세히 설명하며, 통합 인증 센터 설계, CAS 프로토콜, 크로스 도메인 로그인 구현, 로그인 상태 동기화 메커니즘을 다룹니다.
category: 시스템 설계
tag:
  - 보안
head:
  - - meta
    - name: keywords
      content: SSO,싱글 사인온,통합 인증,로그인 상태,티켓,TGT,ST,CAS 프로토콜,크로스 도메인 로그인
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/sso-intro.md

> 이 글은 <https://ken.io/note/sso-design-implement> 에서 허가를 받아 전재했습니다. 작성자: ken.io

## SSO 소개

### SSO란 무엇인가?

SSO는 영문 Single Sign On의 약자로, 싱글 사인온(단일 로그인)을 뜻합니다. SSO는 여러 애플리케이션 시스템에서 사용자가 한 번만 로그인하면 서로 신뢰하는 모든 애플리케이션 시스템에 접근할 수 있게 해 주는 방식입니다.

예를 들어 넷이즈(NetEase) 계정 센터(<https://reg.163.com/> )에 로그인한 뒤에는 아래 사이트에 접속해도 모두 로그인된 상태입니다.

- 넷이즈 라이브 [https://v.163.com](https://v.163.com/)
- 넷이즈 블로그 [https://blog.163.com](https://blog.163.com/)
- 넷이즈 화톈 [https://love.163.com](https://love.163.com/)
- 넷이즈 카오라 [https://www.kaola.com](https://www.kaola.com/)
- 넷이즈 Lofter [http://www.lofter.com](http://www.lofter.com/)

### SSO의 장점은 무엇인가?

1. **사용자 관점** : 한 번 로그인하면 여러 곳에서 계속 사용할 수 있고, 여러 벌의 사용자 이름과 비밀번호를 기억할 필요가 없어 편리합니다.
2. **시스템 관리자 관점** : 관리자는 통합 계정 센터 하나만 잘 관리하면 되므로 편리합니다.
3. **신규 시스템 개발 관점:** 신규 시스템을 개발할 때 통합 계정 센터에 바로 연동하기만 하면 되므로 개발 과정이 단순해지고 시간이 절약됩니다.

## SSO 설계와 구현

이 글은 SSO 시스템을 어떻게 설계하고 구현할지 살펴보는 것을 주된 목적으로 합니다.

구현해야 할 핵심 기능은 다음과 같습니다.

- 싱글 사인온
- 싱글 로그아웃
- 크로스 도메인 싱글 사인온 지원
- 크로스 도메인 싱글 로그아웃 지원

### 핵심 애플리케이션과 의존 관계

![싱글 사인온(SSO) 설계](https://oss.javaguide.cn/github/javaguide/system-design/security/sso/sso-system.png-kblb.png)

| 애플리케이션/모듈/객체 | 설명                                              |
| ---------------------- | ------------------------------------------------- |
| 프런트 사이트          | 로그인이 필요한 사이트                            |
| SSO 사이트-로그인      | 로그인 페이지 제공                                |
| SSO 사이트-로그아웃    | 로그아웃 진입점 제공                              |
| SSO 서비스-로그인      | 로그인 서비스 제공                                |
| SSO 서비스-로그인 상태 | 로그인 상태 검증/로그인 정보 조회 서비스 제공     |
| SSO 서비스-로그아웃    | 사용자 로그아웃 서비스 제공                       |
| 데이터베이스           | 사용자 계정 정보 저장                             |
| 캐시                   | 사용자의 로그인 정보 저장, 보통 Redis를 사용      |

### 사용자 로그인 상태의 저장과 검증

일반적인 Web 프레임워크는 Session을 구현할 때 SessionId를 생성해 브라우저 Cookie에 저장하고, Session 내용은 서버 메모리에 저장합니다. 이 내용은 [ken.io](https://ken.io/)가 예전에 쓴 [Session 동작 원리](https://ken.io/note/session-principle-skill)(중국어 글)에서도 다룬 적이 있으며, 전체적으로 이 방식을 참고했습니다.

사용자가 로그인에 성공하면 SSO 사이트는 자체 로그인 세션을 만듭니다. 브라우저의 세션 식별자는 `Secure`, `HttpOnly`, 적절한 `SameSite` 속성이 설정된 Cookie에 저장해야 합니다. Cookie는 가능하면 현재 호스트에만 적용하고, 로그인 상태를 공유하려는 목적으로 상위 도메인 전체로 범위를 넓히지 않는 것이 좋습니다. 모바일 App은 시스템 브라우저로 표준 인가 흐름을 완료하고, 필요한 자격 증명은 Keychain, Keystore 같은 안전한 저장소에 보관해야 합니다. 이 글에서는 주로 Web 사이트 기반의 SSO를 다룹니다.

사용자가 로그인이 필요한 페이지를 열면 클라이언트는 AuthToken을 SSO 서비스에 제출해 로그인 상태를 검증하거나 사용자 로그인 정보를 가져옵니다.

로그인 정보 저장에는 Redis를 권장하며, Redis 클러스터로 로그인 정보를 저장하면 고가용성을 보장하면서 선형 확장도 가능합니다. 또한 SSO 서비스가 로드 밸런싱/확장성 요구를 충족하도록 할 수 있습니다.

| 객체      | 설명                                                                                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AuthToken | 암호학적으로 안전한 난수로 생성한, 엔트로피가 높고 예측할 수 없는 식별자이며, 만료, 교체(rotation), 폐기 메커니즘을 갖춰야 합니다. 예측 가능한 UUID 버전을 사용하지 말고, UserName+타임스탬프를 직접 암호화해서 세션 토큰으로 쓰지도 마세요 |
| 로그인 정보 | 보통 UserId, UserName을 캐시에 저장합니다                                                                                                                                       |

### 사용자 로그인/로그인 검증

**로그인 시퀀스 다이어그램**

![SSO 시스템 설계-로그인 시퀀스 다이어그램](https://oss.javaguide.cn/github/javaguide/system-design/security/sso/sso-login-sequence.png-kbrb.png)

위 그림은 상위 도메인 Cookie를 통해 여러 하위 도메인 사이에서 AuthToken을 공유하는 방식을 보여 줍니다. 새로 만드는 시스템에서는 인증 Cookie의 `Domain`을 `.test.com`으로 설정하는 것을 권장하지 않습니다. 이렇게 하면 같은 자격 증명이 일치하는 모든 하위 도메인으로 전송되므로, 취약하거나 폐기되었거나 탈취당한 하위 도메인이 하나라도 있으면 공격 표면이 넓어질 수 있습니다.

더 안전한 방법은 SSO 사이트와 각 업무 사이트가 각자 host-only 세션을 유지하게 하는 것입니다. 업무 사이트에서 로그인이 필요하면 SSO 사이트로 리디렉션하고, SSO 사이트는 자신의 Cookie로 사용자의 로그인 여부를 판단한 다음, 일회용이며 짧은 시간만 유효한 인가 코드(authorization code)를 통해 인증 결과를 업무 사이트로 돌려줍니다. 업무 사이트의 백엔드가 이 코드로 사용자 정보를 교환받아 로컬 세션을 만듭니다.

**로그인 정보 조회/로그인 상태 검증**

![SSO 시스템 설계-로그인 정보 조회/로그인 상태 검증](https://oss.javaguide.cn/github/javaguide/system-design/security/sso/sso-logincheck-sequence.png-kbrb.png)

### 사용자 로그아웃

SSO 로그아웃은 Cookie 하나를 삭제하는 것으로 끝나지 않습니다.

1. SSO 서버가 중앙 로그인 세션과 관련된 리프레시 인가를 폐기합니다.
2. SSO 사이트가 자신의 세션 Cookie를 삭제합니다.
3. 프로토콜과 업무 위험도에 따라 프런트 채널 또는 백 채널로 각 업무 사이트에 로컬 세션 정리를 알리고, 알림 실패나 사이트 오프라인 같은 상황도 처리합니다.

**로그아웃 시퀀스 다이어그램**

![SSO 시스템 설계-사용자 로그아웃](https://oss.javaguide.cn/github/javaguide/system-design/security/sso/sso-logout-sequence.png-kbrb.png)

### 크로스 도메인 로그인, 로그아웃

크로스 도메인 SSO는 Cookie의 크로스 도메인 읽기/쓰기 문제를 해결하려 해서는 안 되며, 표준 브라우저 리디렉션과 백엔드 토큰 교환을 통해 각 사이트가 자체 세션을 만들도록 해야 합니다. 일반적으로 선택하는 방식은 OpenID Connect Authorization Code Flow입니다.

크로스 도메인 문제를 해결하는 핵심 아이디어는 다음과 같습니다.

- 로그인이 끝나면 SSO 서비스는 사전에 등록하고 엄격하게 일치 검사를 하는 콜백 주소로만 일회용이며 짧은 시간만 유효한 인가 코드를 돌려줍니다. 업무 사이트 백엔드는 이 인가 코드로 인증 결과를 교환받아 자체 세션을 만들며, 같은 장기 Bearer Token을 여러 도메인에 복사하지 않습니다.
- 인가 요청에서는 `state`를 검증해야 합니다. OpenID Connect를 사용할 때는 Issuer, Audience, 서명도 검증해야 하고, `nonce`를 사용했다면 그 값도 대조해야 합니다. 퍼블릭 클라이언트가 Authorization Code Flow를 사용할 때는 PKCE도 함께 사용해야 합니다.
- 크로스 사이트 로그아웃은 프로토콜에 정의된 프런트 채널 또는 백 채널 알림을 사용하며, 알림이 실패하더라도 업무 사이트가 세션 만료, 토큰 폐기, 재검증을 통해 상태를 수렴시킬 수 있게 합니다.

**크로스 도메인 로그인(메인 도메인에 이미 로그인한 경우)**

![SSO 시스템 설계-크로스 도메인 로그인(메인 도메인에 이미 로그인한 경우)](https://oss.javaguide.cn/github/javaguide/system-design/security/sso/sso-crossdomain-login-loggedin-sequence.png-kbrb.png)

**크로스 도메인 로그인(메인 도메인에 로그인하지 않은 경우)**

![SSO 시스템 설계-크로스 도메인 로그인(메인 도메인에 로그인하지 않은 경우)](https://oss.javaguide.cn/github/javaguide/system-design/security/sso/sso-crossdomain-login-unlogin-sequence.png-kbrb.png)

**크로스 도메인 로그아웃**

![SSO 시스템 설계-크로스 도메인 로그아웃](https://oss.javaguide.cn/github/javaguide/system-design/security/sso/sso-crossdomain-logout-sequence.png-kbrb.png)

위 시퀀스 다이어그램은 전재한 원래 방안에서 가져온 것으로, 주로 로그인 리디렉션과 알림 관계를 이해하는 데 도움을 주기 위한 것입니다. 다이어그램에 나오는 AuthToken 직접 전달, 상위 도메인 Cookie 공유 같은 세부 사항은 새 시스템의 구현 근거로 삼아서는 안 됩니다. 새 시스템은 선택한 OpenID Connect/OAuth 프로토콜의 최신 보안 사양을 따라야 합니다.

## 설명

- 방안에 대해: 이번 설계 방안은 구현 아이디어를 제공하는 데 더 중점을 둡니다. APP 사용자 로그인은 사용자 정의 "APP 서명" 하나를 추가하는 것만으로 보안 방안이 되어서는 안 되며, 시스템 브라우저로 OpenID Connect/OAuth Authorization Code Flow를 수행하고 PKCE를 사용하기를 권장합니다. APP은 클라이언트 비밀키를 영구적으로 지킬 수 있는 신뢰 환경으로 간주해서는 안 됩니다.
- 시퀀스 다이어그램에 대해: 시퀀스 다이어그램이 모든 시나리오를 담고 있지는 않으며 핵심/주요 시나리오만 나열했습니다. 또한 흐름을 이해하는 데 영향을 주지 않는 일부 메시지는 가능한 한 생략했습니다.

## 참고

- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0-18.html)
- [RFC 9700：Best Current Practice for OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700.html)
