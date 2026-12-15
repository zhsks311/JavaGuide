---
title: "인증·인가와 데이터 보안 주제: JWT, SSO, 권한 시스템, 암호화, 마스킹, 데이터 검증"
description: 인증·인가와 데이터 보안 면접 학습 로드맵. Session, Token, OAuth2, JWT, SSO, RBAC, 암호화 알고리즘, 데이터 마스킹, 데이터 검증, 비밀번호 보안을 다룹니다.
category: 시스템 설계
tag:
  - 인증·인가
  - 데이터 보안
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 인증·인가,Authentication,Authorization,Session,Token,OAuth2,JWT,SSO,RBAC,권한 시스템,암호화 알고리즘,민감어 필터링,데이터 마스킹,데이터 검증,비밀번호 보안,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/README.md

인증·인가와 데이터 보안 주제는 백엔드 시스템에서 매우 기본적이지만 실수했을 때 비용이 큰 흐름을 다룹니다. 사용자가 어떻게 로그인하는지, 신원이 어떻게 전달되는지, 권한을 어떻게 판단하는지, 민감한 데이터를 어떻게 보호하는지, 입력 데이터를 어떻게 검증하는지가 그 내용입니다.

보안은 특정 프레임워크나 특정 애너테이션 하나로 막아 낼 수 있는 문제가 아닙니다. 인증, 인가, 전송, 저장, 표시, 입력 검증, 감사 등 여러 단계를 함께 설계해야 합니다.

시간이 촉박하다면 면접 대비 요약판인 [인증과 인가 자주 나오는 면접 질문 정리](https://interview.javaguide.cn/system-design/authentication-and-authorization-interview-questions.html)와 [Web 보안 자주 나오는 면접 질문 정리](https://interview.javaguide.cn/system-design/security-interview-questions.html)를 먼저 본 다음, 이 주제로 돌아와 전체 원리와 구현 방안을 보충하세요.

## 이런 분께 추천합니다

- 로그인 인증, 권한 시스템, 데이터 보안을 공부하는 백엔드 개발자.
- 인증·인가, JWT, SSO, RBAC, 데이터 마스킹 관련 면접 질문을 준비하는 분.
- 프로젝트에서 관리자 권한, 사용자 체계, 민감 데이터 표시, 데이터 검증 방안을 설계해야 하는 엔지니어.
- Spring Security, Sa-Token, Shiro 같은 프레임워크를 써 봤지만 밑바탕 개념을 보충하고 싶은 독자.

## 학습 포인트

- 인증은 "당신이 누구인가"를 해결하고, 인가는 "당신이 무엇을 할 수 있는가"를 해결합니다. 둘을 혼동해서는 안 됩니다.
- Session, Token, JWT, OAuth2, SSO는 각각 적합한 상황이 다르므로 "무상태(stateless)인가"만으로 우열을 판단할 수 없습니다.
- JWT의 장점과 문제는 모두 뚜렷하며, 핵심은 무효화 제어, 갱신, 유출 위험, 서버 측 관리입니다.
- 권한 시스템은 보통 사용자, 역할, 권한, 리소스, 조직, 데이터 범위 등의 차원으로 모델링해야 합니다.
- 데이터 보안에는 암호화 저장뿐 아니라 마스킹 표시, 입력 검증, 민감어 필터링, 비밀번호 보안도 포함됩니다.
- 보안 방안은 도입 비용, 사용자 경험, 감사 가능성, 사고 대응 능력을 함께 고려해야 합니다.

## 권장 읽기 순서

1. [인증·인가 기본 개념 상세 설명](system-design--security--basis-of-authority-certification.md): 먼저 인증, 인가, Session, Token, OAuth2 등의 개념을 구분합니다.
2. [JWT 기본 개념 상세 설명](system-design--security--jwt-intro.md)과 [JWT 인증의 장단점 분석](system-design--security--advantages-and-disadvantages-of-jwt.md): JWT의 동작 방식, 장점, 한계를 이해합니다.
3. [SSO 싱글 사인온 상세 설명](system-design--security--sso-intro.md): 통합 인증 센터, 시스템 간 로그인, 로그인 상태 동기화를 이해합니다.
4. [권한 시스템 설계 상세 설명](system-design--security--design-of-authority-system.md): 인증·인가를 RBAC 권한 시스템 설계로 구체화합니다.
5. [자주 쓰는 암호화 알고리즘 정리](system-design--security--encryption-algorithms.md), [데이터 마스킹 방안 정리](system-design--security--data-desensitization.md), [왜 프런트엔드와 백엔드 모두에서 데이터 검증을 해야 할까?](system-design--security--data-validation.md): 데이터 보안 기초를 보충합니다.
6. 이후 업무 상황에 따라 [민감어 필터링 방안 정리](system-design--security--sentive-words-filter.md)와 [비밀번호를 잊어버리면 왜 재설정만 가능하고 원래 비밀번호는 알려 주지 않을까?](system-design--security--why-password-reset-instead-of-retrieval.md)를 읽습니다.

## 핵심 문서

### 인증·인가

- [인증·인가 기본 개념 상세 설명](system-design--security--basis-of-authority-certification.md): Authentication, Authorization, Session, Token, OAuth2 등 핵심 지식을 설명합니다.
- [JWT 기본 개념 상세 설명](system-design--security--jwt-intro.md): JSON Web Token의 구성 구조, 서명 알고리즘, 동작 원리, 로그인 인증 활용을 설명합니다.
- [JWT 인증의 장단점 분석](system-design--security--advantages-and-disadvantages-of-jwt.md): JWT를 능동적으로 무효화할 수 없는 문제, Token 갱신 등의 문제와 해결책을 분석합니다.
- [SSO 싱글 사인온 상세 설명](system-design--security--sso-intro.md): 통합 인증 센터, CAS 프로토콜, 크로스 도메인 로그인 구현, 로그인 상태 동기화 메커니즘을 설명합니다.
- [권한 시스템 설계 상세 설명](system-design--security--design-of-authority-system.md): RBAC를 바탕으로 권한 시스템 모델링, 접근 제어, 관리자 페이지 설계를 설명합니다.

### 데이터 보안

- [자주 쓰는 암호화 알고리즘 정리](system-design--security--encryption-algorithms.md): AES, RSA, MD5, SHA 등 알고리즘의 원리와 활용 상황을 정리합니다.
- [민감어 필터링 방안 정리](system-design--security--sentive-words-filter.md): 완전 탐색(Brute Force)에서 Trie, Aho-Corasick 자동자까지 민감어 필터링 알고리즘의 발전 과정과 실무 적용을 설명합니다.
- [데이터 마스킹 방안 정리](system-design--security--data-desensitization.md): 휴대폰 번호, 주민등록번호 같은 신분증 번호, 은행 카드 등 민감 데이터의 마스킹 규칙과 구현 방법을 설명합니다.
- [왜 프런트엔드와 백엔드 모두에서 데이터 검증을 해야 할까?](system-design--security--data-validation.md): 파라미터 검증과 권한 검증이 왜 중요한지, 프런트엔드 검증 우회를 어떻게 막는지 설명합니다.
- [비밀번호를 잊어버리면 왜 재설정만 가능하고 원래 비밀번호는 알려 주지 않을까?](system-design--security--why-password-reset-instead-of-retrieval.md): 비밀번호 해시, Salt, Bcrypt, 비밀번호 전송 보안을 설명합니다.

## 자주 나오는 질문

- 인증과 인가는 어떻게 다른가요?
- Session과 Token은 어떻게 다른가요?
- JWT는 어떤 부분으로 구성되나요? 서명은 어떤 문제를 해결하나요?
- JWT는 왜 기본적으로 능동적인 무효화가 안 되나요? 어떤 해결책이 있나요?
- OAuth2와 JWT는 어떤 관계인가요?
- SSO 싱글 사인온의 핵심 흐름은 무엇인가요?
- RBAC 권한 모델은 어떻게 설계하나요? 사용자, 역할, 권한, 리소스는 어떤 관계인가요?
- 대칭 암호화, 비대칭 암호화, 해시 알고리즘은 각각 어떤 상황에 적합한가요?
- 비밀번호를 왜 평문으로 저장하면 안 되나요? 비밀번호를 잊어버리면 왜 재설정만 가능한가요?
- 데이터 마스킹은 저장 계층, 서비스 계층, 표시 계층 중 어디에서 해야 하나요?
- 왜 백엔드에서 반드시 데이터 검증을 해야 하나요?
- 민감어 필터링의 일반적인 구현 방안에는 어떤 것이 있나요?

## 관련 주제

- [시스템 설계 지식 체계](system-design--README.md)
- [시스템 설계 기초 주제](system-design--basis--README.md)
- [Spring & Spring Boot 주제](system-design--framework--spring--README.md)
- [고가용성 시스템 지식 체계](high-availability--README.md)
- [컴퓨터 네트워크 보안](cs-basics--network--network-attack-means.md)
