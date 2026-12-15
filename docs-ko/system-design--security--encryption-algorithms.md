---
title: 자주 쓰는 암호화 알고리즘 정리
description: AES, RSA 등 대칭·비대칭 암호화 알고리즘과 MD5, SHA 등 해시 알고리즘의 원리와 활용 상황을 자세히 설명합니다.
category: 시스템 설계
tag:
  - 보안
  - 해시 알고리즘
head:
  - - meta
    - name: keywords
      content: 암호화 알고리즘,AES,RSA,해시 알고리즘,다이제스트 알고리즘,HTTPS,대칭 암호화,비대칭 암호화,BCrypt
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/encryption-algorithms.md

암호화 알고리즘은 수학적 방법으로 데이터를 변환하는 기술로, 데이터를 보호하고 권한 없는 사람이 읽거나 수정하는 것을 막는 것이 목적입니다. 암호화 알고리즘은 대칭 암호화 알고리즘, 비대칭 암호화 알고리즘, 해시 알고리즘(다이제스트 알고리즘이라고도 함)의 세 가지로 크게 나눌 수 있습니다.

일상적인 개발에서 암호화 알고리즘이 필요한 대표적인 상황은 다음과 같습니다.

1. 데이터베이스에 저장하는 비밀번호는 솔트(salt)를 더한 뒤 해시 알고리즘(예: BCrypt)으로 암호화해야 합니다.
2. 데이터베이스에 저장하는 카드 번호, 주민등록번호 같은 민감한 데이터는 대칭 암호화 알고리즘(예: AES)으로 저장해야 합니다.
3. 카드 번호, 주민등록번호 같은 민감한 데이터를 네트워크로 전송할 때는 HTTPS + 비대칭 암호화 알고리즘(예: RSA)으로 전송 데이터의 안전성을 보장해야 합니다.
4. ……

참고: 엄밀히 말하면 해시 알고리즘은 암호화 알고리즘에 속하지 않으며, 비밀번호 암호화처럼 일부 암호화 상황에 활용될 수 있을 뿐입니다. 둘은 병렬 관계로 볼 수 있습니다. 암호화 알고리즘은 보통 평문을 암호문으로 변환하고, 어떤 방법(예: 키)으로 암호문을 다시 평문으로 복원할 수 있는 알고리즘을 가리킵니다. 반면 해시 알고리즘은 단방향 과정으로, 입력 정보를 고정 길이의 무작위처럼 보이는 해시 값으로 바꾸지만 이 과정은 되돌릴 수 없습니다. 즉 해시 값에서 원래 정보를 복원할 수 없습니다.

## 해시 알고리즘

해시 알고리즘은 해시 함수 또는 다이제스트 알고리즘이라고도 하며, 임의 길이의 데이터에서 고정 길이의 고유 식별자를 만들어 냅니다. 이를 해시 값, 또는 메시지 다이제스트라고 합니다(이하 해시 값이라 통칭합니다).

![해시 알고리즘 효과 시연](https://oss.javaguide.cn/github/javaguide/system-design/security/encryption-algorithms/hash-function-effect-demonstration.png)

해시 알고리즘은 비가역적이어서, 해시된 값에서 원래 값을 다시 얻을 수 없습니다.

해시 값은 데이터의 무결성과 일관성을 검증하는 데 사용할 수 있습니다.

실제 예를 두 가지 들어 보겠습니다.

- 비밀번호를 데이터베이스에 저장할 때 해시 알고리즘으로 암호화하면, 사용자가 입력한 비밀번호의 해시 값과 데이터베이스에 저장된 해시 값이 일치하는지 비교하여 비밀번호가 맞는지 판단할 수 있습니다.
- 파일을 내려받을 때 파일의 해시 값과 공식 사이트에서 제공하는 해시 값이 일치하는지 비교하여 파일이 변조되거나 손상되지 않았는지 판단할 수 있습니다.

이 알고리즘의 특징은 비가역성입니다.

- 해시 값에서 원래 데이터를 복원할 수 없습니다.
- 원래 데이터가 조금이라도 바뀌면 해시 값이 크게 달라집니다.

해시 알고리즘은 크게 두 가지로 나눌 수 있습니다.

1. **암호학적 해시 알고리즘**: 보안성이 높은 해시 알고리즘으로, 일정 수준의 데이터 무결성 보호와 변조 방지 능력을 제공하고 어느 정도의 공격 수단에 저항할 수 있어 보안성이 상대적으로 높지만 성능은 떨어집니다. 보안 요구가 높은 상황에 적합합니다. 예: SHA2, SHA3, SM3, RIPEMD-160, BLAKE2 등.
2. **비암호학적 해시 알고리즘**: 보안성이 상대적으로 낮은 해시 알고리즘으로, 무차별 대입(brute force)이나 충돌 공격 같은 수단에 취약하지만 성능이 높아 보안 요구가 없는 업무 상황에 적합합니다. 예: CRC32, MurMurHash3 등.

이 두 가지 외에도 보안성이 더 높은 **느린 해시 알고리즘** 같은 특수한 해시 알고리즘이 있습니다.

자주 쓰는 해시 알고리즘은 다음과 같습니다.

- MD(Message Digest, 메시지 다이제스트 알고리즘): MD2, MD4, MD5 등. 더 이상 사용을 권장하지 않습니다.
- SHA(Secure Hash Algorithm, 보안 해시 알고리즘): SHA-1 계열은 보안성이 낮고, SHA2, SHA3 계열은 보안성이 높습니다.
- 중국 국가 암호 알고리즘(국밀 알고리즘): 예를 들어 SM2, SM3, SM4가 있으며, SM2는 비대칭 암호화 알고리즘, SM4는 대칭 암호화 알고리즘, SM3는 해시 알고리즘입니다(보안성과 효율은 SHA-256과 비슷하지만 중국 내 애플리케이션 환경에 더 적합합니다).
- Bcrypt(비밀번호 해시 알고리즘): Blowfish 암호화 알고리즘을 기반으로 한 비밀번호 해시 알고리즘으로, 비밀번호 암호화를 위해 특별히 설계되었고 보안성이 높으며 느린 해시 알고리즘에 속합니다.
- MAC(Message Authentication Code, 메시지 인증 코드 알고리즘): HMAC은 해시 기반의 MAC으로, SHA-256 같은 어떤 안전한 해시 알고리즘과도 결합해 사용할 수 있습니다.
- CRC(Cyclic Redundancy Check, 순환 중복 검사): CRC32는 CRC 알고리즘의 하나로, 32비트 검사 값을 생성하는 것이 특징이며 데이터 무결성 검사, 파일 검사 등에 주로 사용됩니다.
- SipHash: SHA-256 같은 전통적인 키 없는 암호학적 해시 함수가 아니라 키가 있는 PRF(Pseudo-Random Function)입니다. 무작위 키와 함께 사용해야 비로소 충돌 공격에 대한 저항 능력을 갖출 수 있습니다. 속도와 보안성 사이의 균형을 맞추도록 설계되었으며, [해시 플러딩 DoS 공격](https://aumasson.jp/siphash/siphashdos_29c3_slides.pdf)을 방어하는 데 쓰입니다. Rust는 기본 해시 알고리즘으로 SipHash를 사용하고(현재는 SipHash-1-3), Redis는 4.0 버전부터 딕셔너리(dict)의 해시 알고리즘을 기존 MurmurHash2에서 SipHash(현재는 SipHash-1-2)로 바꿨습니다.
- MurMurHash: 고전적인 빠른 비암호학적 해시 알고리즘으로, 현재 최신 버전은 MurMurHash3이며 32비트 또는 128비트 해시 값을 생성할 수 있습니다.
- ……

해시 알고리즘은 일반적으로 키가 필요 없지만, 키가 필요한 특수한 해시 알고리즘도 일부 있습니다. 예를 들어 MAC과 SipHash는 키 기반 해시 알고리즘으로, 해시 알고리즘에 키를 하나 더해 키를 아는 사람만 데이터의 무결성과 출처를 검증할 수 있게 합니다.

### MD

MD 알고리즘에는 MD2, MD4, MD5 등 여러 버전이 있으며, 그중 MD5가 가장 많이 쓰이는 버전으로 128비트(16바이트) 해시 값을 생성합니다. 보안성 면에서는 MD5 > MD4 > MD2입니다. 이 버전들 외에도 MD4나 MD5를 개선한 RIPEMD, HAVAL 같은 알고리즘이 있습니다.

가장 안전한 MD 알고리즘인 MD5조차 깨질 위험이 있어서, 공격자는 무차별 대입이나 레인보우 테이블 공격 등으로 원본 데이터와 같은 해시 값을 만들어 내는 입력을 찾아 데이터를 깰 수 있습니다.

깨기 어렵게 하려면 보통 솔트를 더하는 방법을 선택할 수 있습니다. 암호학에서 솔트(Salt)란 비밀번호의 임의의 고정 위치에 특정 문자열을 끼워 넣어, 해시한 결과가 원래 비밀번호로 해시한 결과와 일치하지 않게 만드는 것을 말하며, 이 과정을 "솔팅"이라고 합니다.

솔트를 더하면 안전할까요? 꼭 그렇지는 않습니다. 깨기 어렵게 만들 뿐이며 깰 수 없다는 뜻은 아닙니다. 게다가 MD5 알고리즘 자체에 약한 충돌(Collision) 문제가 있어서, 서로 다른 여러 입력이 같은 MD5 값을 만들어 낼 수 있습니다.

따라서 MD 알고리즘은 더 이상 사용을 권장하지 않으며, SHA-2, Bcrypt 같은 더 안전한 해시 알고리즘을 사용하기를 권합니다.

Java는 MD2, MD5를 포함한 MD 알고리즘 계열을 지원합니다.

MD5 코드 예제(솔트 미적용):

```java
String originalString = "Java 학습 + 면접 가이드: javaguide.cn";
// MD5 다이제스트 객체 생성
MessageDigest messageDigest = MessageDigest.getInstance("MD5");
messageDigest.update(originalString.getBytes(StandardCharsets.UTF_8));
// 해시 값 계산
byte[] result = messageDigest.digest();
// 해시 값을 16진수 문자열로 변환
String hexString = new HexBinaryAdapter().marshal(result);
System.out.println("Original String: " + originalString);
System.out.println("MD5 Hash: " + hexString.toLowerCase());
```

출력:

```bash
Original String: Java 학습 + 면접 가이드: javaguide.cn
MD5 Hash: 6a2dab49c3405eaafc109ae01509eab4
```

### SHA

SHA(Secure Hash Algorithm) 계열 알고리즘은 임의 길이의 데이터를 고정 길이의 해시 값으로 매핑하는 암호학적 해시 알고리즘 모음입니다. SHA 계열 알고리즘은 1993년 미국 국가안보국(NSA)이 설계했으며, 현재 SHA-1, SHA-2, SHA-3 세 가지 버전이 있습니다.

SHA-1 알고리즘은 임의 길이의 데이터를 160비트 해시 값으로 매핑합니다. 하지만 SHA-1에는 보안성이 낮고 충돌 공격과 길이 확장 공격에 취약하다는 심각한 결함이 있어서 더 이상 사용을 권장하지 않습니다. SHA-2 계열(SHA-256, SHA-384, SHA-512 등)과 SHA-3 계열은 SHA-1의 대안으로, 모두 더 높은 보안성과 더 긴 해시 값 길이를 제공합니다.

SHA-2 계열은 SHA-1 알고리즘을 바탕으로 개선된 것으로, 더 복잡한 연산 과정과 더 많은 라운드를 사용하므로 공격자가 사전 계산이나 우연으로 충돌을 찾아내기가 더 어렵습니다.

NIST(National Institute of Standards and Technology, 미국 국립표준기술연구소)는 더 안전하고 진보된 비밀번호 해시 알고리즘을 찾기 위해 2007년에 SHA-3 후보 알고리즘을 공개 모집했습니다. NIST는 총 64개의 알고리즘 제안을 받았고, 여러 차례의 평가와 선별을 거쳐 2012년에 Keccak 알고리즘이 선정되어 SHA-3의 표준 알고리즘이 되었다고 발표했습니다(SHA-3과 SHA-2 알고리즘은 직접적인 관련이 없습니다). Keccak 알고리즘은 MD, SHA-1/2와는 완전히 다른 설계 방식인 스펀지 구조(Sponge Construction)를 가지고 있어, 전통적인 공격 방법을 SHA-3 공격에 그대로 적용할 수 없습니다(충돌 공격, 길이 확장 공격, 차분 공격 등 현재까지 알려진 모든 공격 방식에 저항할 수 있습니다).

SHA-2 알고리즘에는 아직 중대한 보안 취약점이 나타나지 않았고 소프트웨어에서의 효율도 더 높기 때문에, 대부분의 사람들은 여전히 SHA-2 알고리즘을 사용하는 편입니다.

MD5 알고리즘과 비교해 SHA-2 알고리즘이 더 강력한 이유는 크게 두 가지입니다.

- 해시 값 길이가 더 깁니다: 예를 들어 SHA-256 알고리즘의 해시 값 길이는 256비트이고 MD5 알고리즘의 해시 값 길이는 128비트이므로, 공격자가 무차별 대입이나 레인보우 테이블 공격을 하기가 더 어려워집니다.
- 더 강한 충돌 저항성: SHA 알고리즘은 더 복잡한 연산 과정과 더 많은 라운드를 사용하므로 공격자가 사전 계산이나 우연으로 충돌을 찾아내기가 더 어렵습니다. 지금까지 SHA-256 해시 값이 같은 서로 다른 두 데이터는 발견되지 않았습니다.

물론 SHA-2도 절대적으로 안전한 것은 아니며 무차별 대입이나 레인보우 테이블 공격을 받을 위험이 있으므로, 실제 애플리케이션에서는 솔트를 더하는 것이 여전히 필수입니다.

Java는 SHA-1, SHA-256, SHA-384, SHA-512를 포함한 SHA 알고리즘 계열을 지원합니다.

SHA-256 코드 예제(솔트 미적용):

```java
String originalString = "Java 학습 + 면접 가이드: javaguide.cn";
// SHA-256 다이제스트 객체 생성
MessageDigest messageDigest = MessageDigest.getInstance("SHA-256");
messageDigest.update(originalString.getBytes());
// 해시 값 계산
byte[] result = messageDigest.digest();
// 해시 값을 16진수 문자열로 변환
String hexString = new HexBinaryAdapter().marshal(result);
System.out.println("Original String: " + originalString);
System.out.println("SHA-256 Hash: " + hexString.toLowerCase());
```

출력:

```bash
Original String: Java 학습 + 면접 가이드: javaguide.cn
SHA-256 Hash: 1a51182fc23cb6538f174fc1f981bee4800141773fc6feda4573b0ab0fb247e1
```

### Bcrypt

Bcrypt 알고리즘은 Blowfish 암호화 알고리즘을 기반으로 한 비밀번호 해시 알고리즘으로, 비밀번호 암호화를 위해 특별히 설계되었으며 보안성이 높습니다.

Bcrypt는 salt(솔트)와 cost(비용) 두 가지 메커니즘을 사용하므로 레인보우 테이블 공격과 무차별 대입 공격을 효과적으로 막아 비밀번호의 안전을 보장할 수 있습니다. salt는 무작위로 생성한 문자열로, 비밀번호와 섞어 비밀번호의 복잡도와 고유성을 높입니다. cost는 Bcrypt 알고리즘의 반복 횟수를 제어하는 수치 파라미터로, 비밀번호 해시의 계산 시간과 리소스 소모를 늘립니다.

Bcrypt 알고리즘은 실제 상황에 맞게 암호화 복잡도를 조정할 수 있고 cost 값과 salt 값을 다르게 설정할 수 있어서, 다양한 보안 요구를 충족하는 매우 유연한 알고리즘입니다.

Java 애플리케이션의 보안 프레임워크인 Spring Security는 여러 가지 비밀번호 인코더를 지원하며, 그중 `BCryptPasswordEncoder`는 공식에서 권장하는 인코더로 BCrypt 알고리즘을 사용해 사용자 비밀번호를 암호화하여 저장합니다.

```java
@Bean
public PasswordEncoder passwordEncoder(){
    return new BCryptPasswordEncoder();
}
```

## 대칭 암호화

대칭 암호화 알고리즘은 암호화와 복호화에 같은 키를 사용하는 알고리즘으로, 공유 키 암호화 알고리즘이라고도 합니다.

![대칭 암호화](https://oss.javaguide.cn/github/javaguide/system-design/security/encryption-algorithms/symmetric-encryption.png)

자주 쓰는 대칭 암호화 알고리즘으로는 DES, 3DES, AES 등이 있습니다.

### DES와 3DES

DES(Data Encryption Standard)는 64비트 키(유효 키 길이는 56비트이고 8비트는 패리티 비트)와 64비트 평문으로 암호화합니다.

DES는 한 번에 64비트만 암호화할 수 있지만, 평문을 64비트 단위의 블록으로 나누면 임의 길이의 평문을 암호화할 수 있습니다. 평문 길이가 64비트의 배수가 아니면 패딩을 해야 하며, 자주 쓰는 모드는 PKCS5Padding, PKCS7Padding, NOPADDING입니다.

DES 암호화 알고리즘의 기본 아이디어는 64비트 평문을 반으로 나눈 다음 각 절반에 여러 라운드의 변환을 적용하고, 마지막에 다시 64비트 암호문으로 합치는 것입니다. 이 변환에는 치환, XOR, 선택, 시프트 등의 연산이 포함되며, 각 라운드에서는 서브키 하나를 사용하는데 이 서브키들은 모두 같은 56비트 마스터 키에서 생성됩니다. DES 암호화 알고리즘은 총 16라운드의 변환을 수행하고 마지막으로 역치환을 한 번 거쳐 최종 암호문을 얻습니다.

![DES(Data Encryption Standard)](https://oss.javaguide.cn/github/javaguide/system-design/security/des-steps.jpg)

DES는 고전적인 대칭 암호화 알고리즘이지만 명백한 결함이 있습니다. 56비트 키는 보안성이 부족하여 짧은 시간 안에 깨질 수 있음이 입증되었습니다.

DES의 보안성을 높이기 위해 3DES(Triple DES) 같은 변형이나 대안이 제안되었습니다.

3DES(Triple DES)는 DES에서 AES로 넘어가는 과도기의 암호화 알고리즘으로, 2개 또는 3개의 56비트 키로 데이터를 세 번 암호화합니다. 3DES는 각 데이터 블록에 DES 대칭 암호화 알고리즘을 세 번 적용하는 것과 같습니다.

일반 DES와의 호환을 위해 3DES는 암호화->암호화->암호화 방식을 그대로 쓰지 않고 암호화->복호화->암호화 방식을 사용합니다. 세 키가 모두 같으면 앞의 두 단계가 서로 상쇄되어 한 번만 암호화한 것과 같아지므로, 일반 DES 암호화 알고리즘과 호환될 수 있습니다. 3DES는 DES보다 안전하지만 처리 속도가 느립니다.

### AES

AES(Advanced Encryption Standard) 알고리즘은 더 진보한 대칭 키 암호화 알고리즘으로, 128비트, 192비트 또는 256비트 키로 데이터를 암호화하거나 복호화하며 키가 길수록 보안성이 높습니다.

AES도 블록 암호이며 블록 길이는 128비트, 즉 블록당 16바이트로만 정해져 있습니다. AES 암호화 알고리즘에는 ECB, CBC, OFB, CFB, CTR, XTS, OCB, GCM(현재 가장 널리 쓰이는 모드) 등 여러 동작 모드(mode of operation)가 있습니다. 모드마다 파라미터와 암호화 흐름이 다르지만 핵심은 여전히 AES 알고리즘입니다.

DES와 마찬가지로 일부 AES 동작 모드에서는 128비트의 배수가 아닌 평문에 패딩을 해야 합니다. 다만 GCM은 블록 암호를 기반으로 구성된 인증 암호화(AEAD) 모드로 임의 길이의 평문을 처리할 수 있으므로, Java에서는 보통 `AES/GCM/NoPadding`을 사용합니다. GCM은 기밀성을 제공하면서 암호문의 무결성도 검증하지만, 같은 키에서 IV(Nonce)가 중복되어서는 안 됩니다.

AES는 3DES보다 빠르고 더 안전합니다.

![AES(Advanced Encryption Standard)](https://oss.javaguide.cn/github/javaguide/system-design/security/aes-steps.jpg)

DES 알고리즘과 AES 알고리즘의 간단한 비교입니다(이미지 출처: [RSA vs. AES Encryption: Key Differences Explained](https://cheapsslweb.com/blog/rsa-vs-aes-encryption)).

![DES와 AES 비교](https://oss.javaguide.cn/github/javaguide/system-design/security/des-vs-aes.png)

Java로 AES-GCM을 구현한 코드 예제입니다. 이 예제는 암호화할 때마다 무작위로 생성한 IV를 암호문과 함께 인코딩합니다. 운영 환경의 AES 키는 KMS, HSM 또는 KeyStore에서 생성하고 보관해야 하며, 소스 코드에 하드코딩해서는 안 됩니다.

```java
private static final String AES_TRANSFORMATION = "AES/GCM/NoPadding";
private static final int GCM_IV_LENGTH = 12;
private static final int GCM_TAG_LENGTH = 128;
private static final SecureRandom SECURE_RANDOM = new SecureRandom();

/**
 * 암호화
 */
public static String encrypt(String data, SecretKey secretKey) throws GeneralSecurityException {
    byte[] iv = new byte[GCM_IV_LENGTH];
    SECURE_RANDOM.nextBytes(iv);

    Cipher cipher = Cipher.getInstance(AES_TRANSFORMATION);
    cipher.init(Cipher.ENCRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_LENGTH, iv));
    byte[] encryptedBytes = cipher.doFinal(data.getBytes(StandardCharsets.UTF_8));

    // IV는 비밀로 유지할 필요는 없지만 복호화할 때 반드시 같은 IV를 사용해야 하므로 암호문과 함께 저장합니다.
    ByteBuffer byteBuffer = ByteBuffer.allocate(iv.length + encryptedBytes.length);
    byteBuffer.put(iv);
    byteBuffer.put(encryptedBytes);
    return Base64.getEncoder().encodeToString(byteBuffer.array());
}

/**
 * 복호화
 */
public static String decrypt(String encryptedData, SecretKey secretKey) throws GeneralSecurityException {
    byte[] input = Base64.getDecoder().decode(encryptedData);
    int tagLengthInBytes = GCM_TAG_LENGTH / Byte.SIZE;
    if (input.length < GCM_IV_LENGTH + tagLengthInBytes) {
        throw new IllegalArgumentException("Invalid encrypted data");
    }

    ByteBuffer byteBuffer = ByteBuffer.wrap(input);
    byte[] iv = new byte[GCM_IV_LENGTH];
    byteBuffer.get(iv);
    byte[] encryptedBytes = new byte[byteBuffer.remaining()];
    byteBuffer.get(encryptedBytes);

    Cipher cipher = Cipher.getInstance(AES_TRANSFORMATION);
    cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_LENGTH, iv));
    byte[] decryptedBytes = cipher.doFinal(encryptedBytes);
    return new String(decryptedBytes, StandardCharsets.UTF_8);
}

public static void main(String[] args) throws Exception {
    // 시연용일 뿐입니다. 운영 환경에서는 KMS, HSM 또는 KeyStore에서 키를 가져와야 합니다.
    KeyGenerator keyGenerator = KeyGenerator.getInstance("AES");
    keyGenerator.init(256);
    SecretKey secretKey = keyGenerator.generateKey();

    String originalString = "Java 학습 + 면접 가이드: javaguide.cn";
    String encryptedData = encrypt(originalString, secretKey);
    String decryptedData = decrypt(encryptedData, secretKey);
    System.out.println("Original String: " + originalString);
    System.out.println("AES Encrypted Data : " + encryptedData);
    System.out.println("AES Decrypted Data : " + decryptedData);
}
```

출력:

```bash
Original String: Java 학습 + 면접 가이드: javaguide.cn
AES Encrypted Data : <실행할 때마다 달라지는 Base64 문자열>
AES Decrypted Data : Java 학습 + 면접 가이드: javaguide.cn
```

## 비대칭 암호화

비대칭 암호화 알고리즘은 암호화와 복호화에 서로 다른 키를 사용하는 알고리즘으로, 공개 키 암호화 알고리즘이라고도 합니다. 두 키는 서로 다르며 하나는 공개 키, 다른 하나는 개인 키라고 부릅니다. 공개 키는 누구에게나 공개해 사용하게 할 수 있고, 개인 키는 비밀로 유지해야 합니다.

공개 키로 데이터를 암호화하면 대응하는 개인 키로만 복호화할 수 있습니다. 디지털 서명은 또 다른 종류의 연산입니다. 송신자가 개인 키로 서명을 생성하고, 수신자가 공개 키로 서명을 검증합니다. 디지털 서명을 단순히 "개인 키로 암호화하고 공개 키로 복호화하는 것"으로 이해하지 마세요. 실제 프로젝트에서는 암호화 API와 서명 API를 각각 사용해야 합니다.

![비대칭 암호화](https://oss.javaguide.cn/github/javaguide/system-design/security/encryption-algorithms/asymmetric-encryption.png)

자주 쓰는 공개 키 암호 알고리즘에는 RSA와 타원 곡선 기반 알고리즘이 있습니다. 이들의 구체적인 기능은 서로 다릅니다. RSA는 암호화와 서명에 사용할 수 있고, DSA는 서명에만 사용할 수 있으며, ECC는 서명이나 키 합의에 쓰이는 여러 방식을 아우르는 알고리즘 부류의 총칭입니다.

### RSA

RSA(Rivest–Shamir–Adleman algorithm) 알고리즘은 큰 수 소인수분해의 어려움에 기반한 비대칭 암호화 알고리즘입니다. 두 개의 큰 소수를 개인 키의 일부로 선택한 뒤 그 곱을 공개 키의 일부로 계산합니다(큰 소수 두 개를 찾기는 비교적 쉽지만, 그 곱을 소인수분해하는 것은 극도로 어렵습니다). RSA 알고리즘 원리에 대한 자세한 설명은 이 글을 참고하세요: [RSA 암호화 알고리즘, 정말 이해하고 계신가요? - 샤오푸거](https://www.cnblogs.com/xiaofuge/p/16954187.html)(중국어 글).

RSA 알고리즘의 보안성은 큰 수 소인수분해의 난이도에 달려 있으며, 현재 512비트와 768비트 RSA 공개 키가 이미 성공적으로 소인수분해된 바 있으므로 2048비트 이상의 키 길이를 사용하기를 권장합니다.

RSA 알고리즘의 장점은 단순하고 사용하기 쉬우며 데이터 암호화와 디지털 서명에 모두 쓸 수 있다는 점이고, 단점은 연산 속도가 느려서 대량의 데이터 암호화에는 적합하지 않다는 점입니다.

RSA 알고리즘은 현재 가장 널리 쓰이는 비대칭 암호화 알고리즘으로, SSL/TLS, SSH 같은 프로토콜에서 RSA 알고리즘을 사용합니다.

![HTTPS 인증서 서명 알고리즘의 RSA 암호화를 사용한 SHA-256](https://oss.javaguide.cn/github/javaguide/system-design/security/encryption-algorithms/https-rsa-sha-256.png)

RSA는 연산 속도가 느리고 직접 처리할 수 있는 데이터 길이가 제한적이어서, 실제 프로젝트에서는 보통 하이브리드 암호화를 사용합니다. 무작위로 대칭 키를 생성하고, AES-GCM으로 업무 데이터를 암호화한 다음, RSA-OAEP로 그 대칭 키를 암호화하는 방식입니다. 아래 예제는 RSA-OAEP로 비교적 짧은 데이터를 암호화하는 방법만 보여 줍니다.

```java
private static final String RSA_ALGORITHM = "RSA";
private static final String RSA_TRANSFORMATION = "RSA/ECB/OAEPPadding";
private static final OAEPParameterSpec OAEP_SHA_256 = new OAEPParameterSpec(
        "SHA-256",
        "MGF1",
        MGF1ParameterSpec.SHA256,
        PSource.PSpecified.DEFAULT
);

/**
 * RSA 키 쌍 생성
 */
public static KeyPair generateKeyPair() throws NoSuchAlgorithmException {
    KeyPairGenerator keyPairGenerator = KeyPairGenerator.getInstance(RSA_ALGORITHM);
    // 키 크기는 2048비트
    keyPairGenerator.initialize(2048);
    return keyPairGenerator.generateKeyPair();
}

/**
 * 공개 키로 데이터 암호화
 */
public static String encrypt(String data, PublicKey publicKey) throws Exception {
    Cipher cipher = Cipher.getInstance(RSA_TRANSFORMATION);
    cipher.init(Cipher.ENCRYPT_MODE, publicKey, OAEP_SHA_256);
    byte[] encryptedData = cipher.doFinal(data.getBytes(StandardCharsets.UTF_8));
    return Base64.getEncoder().encodeToString(encryptedData);
}

/**
 * 개인 키로 데이터 복호화
 */
public static String decrypt(String encryptedData, PrivateKey privateKey) throws Exception {
    byte[] decodedData = Base64.getDecoder().decode(encryptedData);
    Cipher cipher = Cipher.getInstance(RSA_TRANSFORMATION);
    cipher.init(Cipher.DECRYPT_MODE, privateKey, OAEP_SHA_256);
    byte[] decryptedData = cipher.doFinal(decodedData);
    return new String(decryptedData, StandardCharsets.UTF_8);
}

public static void main(String[] args) throws Exception {
    KeyPair keyPair = generateKeyPair();
    PublicKey publicKey = keyPair.getPublic();
    PrivateKey privateKey = keyPair.getPrivate();
    String originalString = "Java 학습 + 면접 가이드: javaguide.cn";
    String encryptedData = encrypt(originalString, publicKey);
    String decryptedData = decrypt(encryptedData, privateKey);
    System.out.println("Original String: " + originalString);
    System.out.println("RSA Encrypted Data : " + encryptedData);
    System.out.println("RSA Decrypted Data : " + decryptedData);
}
```

출력:

```bash
Original String: Java 학습 + 면접 가이드: javaguide.cn
RSA Encrypted Data : <실행할 때마다 달라지는 Base64 문자열>
RSA Decrypted Data : Java 학습 + 면접 가이드: javaguide.cn
```

### DSA

DSA(Digital Signature Algorithm)는 이산 로그 문제에 기반한 디지털 서명 알고리즘입니다. 디지털 서명을 생성하고 검증하는 데만 쓸 수 있고 데이터 암호화에는 쓸 수 없습니다. 서명 역시 "개인 키로 다이제스트를 암호화하고 공개 키로 다이제스트를 복호화하는 것"이 아닙니다. 송신자가 개인 키와 서명 알고리즘으로 서명을 생성하고, 수신자가 공개 키와 검증 알고리즘으로 서명이 유효한지 판단합니다.

DSA는 주로 레거시 시스템과의 호환을 위해 쓰입니다. NIST FIPS 186-5는 더 이상 DSA로 새로운 디지털 서명을 생성하는 것을 승인하지 않으며, 표준 시행 이전에 생성된 레거시 서명의 검증만 허용합니다. 신규 시스템에서는 보통 프로토콜과 호환성 요구에 따라 RSA-PSS, ECDSA 또는 EdDSA를 선택하고, 성숙한 암호 라이브러리가 제공하는 `Signature` API를 사용해야 합니다.

## 정리

이 글에서는 해시 알고리즘, 대칭 암호화 알고리즘, 비대칭 암호화 알고리즘의 세 가지 암호화 알고리즘을 소개했습니다.

- 해시 알고리즘은 수학적 방법으로 데이터에서 고정 길이의 고유 식별자를 만들어 내는 기술로, 데이터의 무결성과 일관성을 검증하는 데 쓸 수 있습니다. 자주 쓰는 해시 알고리즘에는 MD, SHA, MAC 등이 있습니다.
- 대칭 암호화 알고리즘은 암호화와 복호화에 같은 키를 사용하는 알고리즘으로, 데이터의 안전성과 기밀성을 보호하는 데 쓸 수 있습니다. 자주 쓰는 대칭 암호화 알고리즘에는 DES, 3DES, AES 등이 있습니다.
- 공개 키 암호는 쌍을 이루는 공개 키와 개인 키를 사용하며 암호화, 디지털 서명, 키 합의를 지원할 수 있지만 구체적인 기능은 알고리즘에 따라 다릅니다. 예를 들어 RSA는 암호화와 서명에 쓸 수 있고, DSA는 서명에만 쓸 수 있습니다.

## 참고

- NIST SP 800-38D - Recommendation for Block Cipher Modes of Operation: GCM and GMAC：<https://csrc.nist.gov/pubs/sp/800/38/d/final>
- NIST FIPS 186-5 - Digital Signature Standard：<https://csrc.nist.gov/pubs/fips/186-5/final>
- Java `Cipher` API：<https://docs.oracle.com/en/java/javase/11/docs/api/java.base/javax/crypto/Cipher.html>
- 완전 해시(Perfect Hash) 깊이 이해하기 - 텐센트 기술 엔지니어링(중국어 글)：<https://mp.weixin.qq.com/s/M8Wcj8sZ7UF1CMr887Puog>
- 개발자를 위한 실용 암호학(2) —— 해시 함수(중국어 글)：<https://thiscute.world/posts/practical-cryptography-basics-2-hash/>
- 신기한 보안 여행: DSA 알고리즘(중국어 글)：<https://zhuanlan.zhihu.com/p/347025157>
- AES-GCM 암호화 소개(중국어 글)：<https://juejin.cn/post/6844904122676690951>
- Java AES 256 GCM Encryption and Decryption Example | JCE Unlimited Strength：<https://www.javainterviewpoint.com/java-aes-256-gcm-encryption-and-decryption/>
