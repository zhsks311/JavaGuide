---
title: 왜 프런트엔드와 백엔드 모두 데이터 검증을 해야 할까요?
description: 프런트엔드와 백엔드 데이터 검증이 필요한 이유를 상세히 설명하며, 파라미터 검증과 권한 검증의 중요성, 프런트엔드 검증 우회를 막는 보안 대책을 다룹니다.
category: 시스템 설계
tag:
  - 보안
head:
  - - meta
    - name: keywords
      content: 데이터 검증,프런트엔드 검증,백엔드 검증,파라미터 검증,권한 검증,입력 검증,보안 방어,인젝션 방지
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/data-validation.md

> 관련 면접 질문:
>
> - 프런트엔드에서 검증했는데 백엔드에서도 검증해야 하나요?
> - 프런트엔드에서 이미 데이터 검증을 했는데 백엔드에서 왜 같은(심지어 더 엄격한) 검증을 또 해야 하나요?
> - 프런트엔드/백엔드에서는 어떤 내용을 검증해야 하나요?

Web 개발을 할 때는 프런트엔드 페이지를 만들든 백엔드 인터페이스를 만들든 데이터를 다루지 않을 수 없습니다. 그렇다면 이렇게 오가는 데이터가 믿을 만하고 안전하다는 것을 어떻게 보장할까요? 바로 **데이터 검증**이 필요합니다. 이 일은 프런트엔드도 해야 하고 백엔드는 **더더욱 해야** 하며, 여기에 **권한 검증**이라는 중요한 "자물쇠"까지 더해야 합니다. 어느 하나라도 빠져서는 안 됩니다!

왜 그럴까요? 프런트엔드 검증은 주로 사용자 경험을 위한 것이고 명백히 엉터리인 데이터를 걸러 내기 위한 것이지만, 기술을 조금 아는 사람이라면 프런트엔드 검증을 우회하는 것은 아주 쉽습니다(예를 들어 Postman 같은 도구로 바로 요청을 보내면 됩니다). 그래서 **백엔드 검증이야말로 시스템 보안과 데이터 정확성을 지키는 마지막이자 가장 강력한 방어선**입니다. 시스템에 들어오는 데이터가 형식이 맞아야 할 뿐 아니라 비즈니스 규칙에도 맞아야 하고, 무엇보다 이 작업을 수행하는 사람에게 **권한**이 있어야 한다는 것을 보장해야 합니다!

![](https://oss.javaguide.cn/github/javaguide/system-design/security/user-input-validation.png)

## 프런트엔드 검증

프런트엔드 검증은 친절한 경비원과 같습니다. 주된 목적은 사용자가 데이터를 입력하는 동안 어디가 잘못되었는지 바로 알려 주고 고치게 하는 것입니다. 한참 뒤에 제출했는데 백엔드에서 안 된다고 해서 처음부터 다시 해야 하는 일을 막아 줍니다. 이렇게 하면 다음과 같은 장점이 분명합니다.

1. **사용자 경험이 좋습니다.** 입력하는 즉시 안내가 나오고, 틀리면 바로 알 수 있어 수정하기 편하며, 사용자는 매끄럽고 답답하지 않다고 느낍니다.
2. **백엔드 부담이 줄어듭니다.** 형식이 명백히 틀렸거나 필수 항목이 비어 있는 데이터를 프런트엔드에서 막으면 백엔드로 가는 불필요한 요청이 줄어, 서버 자원과 네트워크 트래픽이 절약됩니다. 단, 백엔드에서도 반드시 검증해야 하며, 프런트엔드 검증을 추가하면 불필요한 요청을 많이 줄일 수 있다는 뜻일 뿐입니다.

그렇다면 프런트엔드에서는 보통 무엇을 검증해야 할까요?

- **필수 항목 검증:** 가장 기본적인 것으로, 채워야 할 곳은 비워 둘 수 없습니다.
- **형식 검증:** 예를 들어 이메일은 이메일 모양이어야 하고(예: `xxx@xx.com`), 휴대폰 번호는 11자리 숫자여야 하는 식입니다. 이때 정규 표현식이 쓰입니다.
- **중복 입력 검증:** 회원 가입 시의 "비밀번호 확인" 필드처럼 두 번 입력한 내용이 일치하는지 확인합니다.
- **범위/길이 검증:** 나이가 음수일 수는 없겠죠? 비밀번호 길이는 6~20자 사이여야 하겠죠? 이런 것들도 살펴야 합니다.
- **유효성/비즈니스 검증:** 예를 들어 사용자 이름이 이미 가입되어 있는지, 선택한 상품의 재고가 있는지 등입니다. 구체적인 비즈니스에 따라 달라지며 백엔드와 함께 처리해야 합니다.
- **파일 업로드 검증:** 파일 형식(예: `.jpg`, `.png`만 지원)과 파일 크기를 제한합니다.
- **보안 검증:** XSS(크로스 사이트 스크립팅 공격) 같은 악의적인 시도를 막기 위해 사용자가 입력한 내용을 처리해, 다른 사람이 작성한 스크립트가 우리 페이지에서 실행되지 않도록 합니다.
- ...등등, 비즈니스 요구 사항에 따라 달라집니다.

요컨대 프런트엔드 검증의 핵심은 **사용자가 올바르게 입력하도록 안내**하고 **인터랙션 경험을 높이는 것**입니다.

## 백엔드 검증

프런트엔드 검증은 첫 번째 방어선일 뿐이며, 사용자 경험은 높여 주지만 결국 우회할 수 있습니다. 진짜 결정적인 역할을 하는 것은 백엔드 검증입니다. 백엔드는 프런트엔드에서 넘어온 모든 데이터를 "문제가 있을 수 있다"는 태도로 전면 점검해야 합니다. 백엔드 검증은 프런트엔드의 기본 검사(형식, 범위, 길이 등)를 모두 포함해야 할 뿐 아니라 더 엄격하고 깊이 있는 검증으로 시스템의 안전성과 데이터의 일관성을 보장해야 합니다. 다음은 백엔드 검증의 핵심 내용입니다.

1. **완전성 검증:** API 문서에서 명시적으로 요구한 필드는 반드시 존재해야 합니다. 예를 들어 `userId`와 `orderId`가 그렇습니다. 필수 필드가 하나라도 없으면 백엔드는 즉시 오류를 반환하고 요청 처리를 거부해야 합니다.
2. **유효성/존재 여부 검증:** 전달된 데이터가 실제로 유효한지 확인합니다. 예를 들어 전달된 `productId`가 데이터베이스에 존재하는지, `couponId`가 이미 만료되었거나 사용된 것은 아닌지 확인합니다. 보통 DB를 조회하거나 다른 서비스를 호출해 확인해야 합니다.
3. **일관성 검증:** 여러 데이터 객체가 관련된 작업에서 그 데이터들이 비즈니스 로직에 부합하는지 확인합니다. 예를 들어 주문 상태를 갱신하기 전에 주문의 현재 상태가 수정을 허용하는지 확인해야 하며, "미결제"에서 곧바로 "완료"로 건너뛰어서는 안 됩니다. 일관성 검증은 데이터 흐름의 정확성을 보장하는 핵심입니다.
4. **보안 검증:** 백엔드는 XSS, SQL 인젝션 등을 포함한 각종 악의적인 공격을 반드시 방어해야 합니다. 모든 외부 입력은 엄격하게 필터링하고 검증해야 합니다. 예를 들어 파라미터화된 쿼리로 SQL 인젝션을 막거나, 반환하는 HTML 데이터를 이스케이프해 크로스 사이트 스크립팅 공격을 방지합니다.
5. ...기본적으로 프런트엔드에서 할 수 있는 검증은 보안을 위해 백엔드에서도 다시 해야 합니다.

Java 백엔드에서 이런 기본 검증을 매번 if-else로 직접 작성하는 것은 너무 번거롭습니다. 다행히 Java 커뮤니티는 **Bean Validation**이라는 표준 규격을 제공합니다. 이 규격을 사용하면 **애너테이션**으로 JavaBean(예를 들어 DTO 객체)의 프로퍼티에 검증 규칙을 바로 선언할 수 있어 매우 편리합니다.

- **JSR 303 (1.0):** 기초를 닦았으며 `@NotNull`, `@Size`, `@Min`, `@Max` 같은 익숙한 애너테이션이 도입되었습니다.
- **JSR 349 (1.1):** 메서드 파라미터와 반환 값에 대한 검증, 그룹 검증 같은 기능이 추가되었습니다.
- **JSR 380 (2.0):** Java 8을 수용해 새로운 날짜/시간 API를 지원하고, `@NotEmpty`, `@NotBlank`, `@Email` 등 더 실용적인 애너테이션이 추가되었습니다.

초기 Spring Boot(대략 2.3.x 이전): spring-boot-starter-web에 `hibernate-validator`가 기본으로 들어 있어 아무것도 추가할 필요가 없었습니다.

Spring Boot 2.3.x 이후: 더 유연하게 쓸 수 있도록 검증 관련 의존성이 별도로 분리되었습니다. `spring-boot-starter-validation` 의존성을 직접 추가해야 합니다.

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>
```

Bean Validation 규격과 그 구현체(예: Hibernate Validator)는 선언적으로 검증 규칙을 정의할 수 있는 풍부한 애너테이션을 제공합니다. 다음은 자주 쓰는 애너테이션과 설명입니다.

- `@NotNull`: 애너테이션이 붙은 요소(모든 타입)가 `null`이면 안 되는지 검사합니다.
- `@NotEmpty`: 애너테이션이 붙은 요소(`CharSequence`, `Collection`, `Map`, `Array` 등)가 `null`이 아니고 크기/길이가 0이 아닌지 검사합니다. 주의: 문자열의 경우 `@NotEmpty`는 `" "`처럼 공백 문자가 포함된 문자열을 허용합니다.
- `@NotBlank`: 애너테이션이 붙은 `CharSequence`(예: `String`)가 `null`이 아니고, 앞뒤 공백을 제거한 길이가 0보다 커야 하는지 검사합니다(즉, 공백 문자열이면 안 됩니다).
- `@Null`: 애너테이션이 붙은 요소가 반드시 `null`이어야 하는지 검사합니다.
- `@AssertTrue` / `@AssertFalse`: 애너테이션이 붙은 `boolean` 또는 `Boolean` 타입 요소가 반드시 `true` / `false`인지 검사합니다.
- `@Min(value)` / `@Max(value)`: 애너테이션이 붙은 숫자 타입(또는 그 문자열 표현)의 값이 지정한 `value` 이상 / 이하인지 검사합니다. 정수 타입(`byte`, `short`, `int`, `long`, `BigInteger` 등)에 적용됩니다.
- `@DecimalMin(value)` / `@DecimalMax(value)`: `@Min` / `@Max`와 기능이 비슷하지만 소수를 포함하는 숫자 타입(`BigDecimal`, `BigInteger`, `CharSequence`, `byte`, `short`, `int`, `long` 및 그 래퍼 클래스)에 적용됩니다. `value`는 숫자의 문자열 표현이어야 합니다.
- `@Size(min=, max=)`: 애너테이션이 붙은 요소(`CharSequence`, `Collection`, `Map`, `Array` 등)의 크기/길이가 지정한 `min`과 `max` 범위 안(경계 포함)에 있는지 검사합니다.
- `@Digits(integer=, fraction=)`: 애너테이션이 붙은 숫자 타입(또는 그 문자열 표현)의 값에서 정수 부분 자릿수가 `integer` 이하이고 소수 부분 자릿수가 `fraction` 이하인지 검사합니다.
- `@Pattern(regexp=, flags=)`: 애너테이션이 붙은 `CharSequence`(예: `String`)가 지정한 정규 표현식(`regexp`)과 일치하는지 검사합니다. `flags`로 대소문자 무시 같은 매칭 모드를 지정할 수 있습니다.
- `@Email`: 애너테이션이 붙은 `CharSequence`(예: `String`)가 Email 형식에 맞는지 검사합니다(비교적 느슨한 정규 표현식이 내장되어 있습니다).
- `@Past` / `@Future`: 애너테이션이 붙은 날짜 또는 시간 타입(`java.util.Date`, `java.util.Calendar`, JSR 310 `java.time` 패키지의 타입)이 현재 시간보다 이전 / 이후인지 검사합니다.
- `@PastOrPresent` / `@FutureOrPresent`: `@Past` / `@Future`와 비슷하지만 현재 시간과 같은 경우도 허용합니다.
- ……

Controller 메서드에서 `@RequestBody` 애너테이션으로 요청 본문을 받아 객체에 바인딩할 때는 해당 파라미터 앞에 `@Valid` 애너테이션을 추가해 그 객체의 검증을 실행할 수 있습니다. 검증에 실패하면 `MethodArgumentNotValidException`이 발생합니다.

```java
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Person {
    @NotNull(message = "classId는 비어 있을 수 없습니다")
    private String classId;

    @Size(max = 33)
    @NotNull(message = "name은 비어 있을 수 없습니다")
    private String name;

    @Pattern(regexp = "((^Man$|^Woman$|^UGM$))", message = "sex 값이 허용 범위에 없습니다")
    @NotNull(message = "sex는 비어 있을 수 없습니다")
    private String sex;

    @Email(message = "email 형식이 올바르지 않습니다")
    @NotNull(message = "email은 비어 있을 수 없습니다")
    private String email;
}


@RestController
@RequestMapping("/api")
public class PersonController {
    @PostMapping("/person")
    public ResponseEntity<Person> getPerson(@RequestBody @Valid Person person) {
        return ResponseEntity.ok().body(person);
    }
}
```

메서드 파라미터에 직접 매핑되는 단순 타입 데이터(예: 경로 변수 `@PathVariable`이나 요청 파라미터 `@RequestParam`)는 검증 방식이 약간 다릅니다.

1. **Controller 클래스에 `@Validated` 애너테이션 추가**: 이 애너테이션은 Spring이 제공하는 것(JSR 표준이 아님)으로, Spring이 메서드 수준의 파라미터 검증 애너테이션을 처리할 수 있게 해 줍니다. **필수 단계입니다.**
2. **검증 애너테이션을 메서드 파라미터에 직접 배치**: `@Min`, `@Max`, `@Size`, `@Pattern` 등의 검증 애너테이션을 해당 `@PathVariable` 또는 `@RequestParam` 파라미터에 직접 적용합니다.

클래스에 `@Validated` 애너테이션을 붙이는 것을 절대 잊지 마세요. 이 애너테이션이 Spring에 메서드 파라미터를 검증하라고 알려 줍니다.

```java
@RestController
@RequestMapping("/api")
@Validated // 핵심 단계 1: 반드시 클래스에 @Validated를 추가해야 함
public class PersonController {

    @GetMapping("/person/{id}")
    public ResponseEntity<Integer> getPersonByID(
            @PathVariable("id")
            @Max(value = 5, message = "ID는 5를 초과할 수 없습니다") // 핵심 단계 2: 검증 애너테이션을 파라미터에 직접 배치
            Integer id
    ) {
        // 전달된 id > 5이면 Spring이 메서드 본문에 들어가기 전에 ConstraintViolationException 예외를 던집니다.
        // 전역 예외 핸들러에서도 이 예외를 처리해야 합니다.
        return ResponseEntity.ok().body(id);
    }

    @GetMapping("/person")
    public ResponseEntity<String> findPersonByName(
            @RequestParam("name")
            @NotBlank(message = "이름은 비어 있을 수 없습니다") // @RequestParam에도 똑같이 적용됨
            @Size(max = 10, message = "이름 길이는 10을 초과할 수 없습니다")
            String name
    ) {
        return ResponseEntity.ok().body("Found person: " + name);
    }
}
```

Bean Validation은 주로 **데이터 형식, 문법 수준**의 검증을 해결합니다. 하지만 이것만으로는 충분하지 않습니다.

## 권한 검증

데이터 형식을 모두 검증했고 문제가 없습니다. 그런데 **현재 로그인한 이 사용자가 이 작업을 할 권한이 있을까요?** 이것이 **권한 검증**이 해결하려는 문제입니다. 예를 들면 다음과 같습니다.

- 일반 사용자가 다른 사람의 주문을 수정할 수 있나요? (안 됩니다)
- 방문자가 관리자 백오피스 API에 접근할 수 있나요? (안 됩니다)
- 방문자가 다른 사용자의 정보를 관리할 수 있나요? (안 됩니다)
- VIP 사용자가 전용 쿠폰을 사용할 수 있나요? (됩니다)
- ……

데이터 검증과 권한 검증이 모든 API에서 항상 같은 순서를 엄격히 따르는 것은 아닙니다. 보통은 먼저 요청 파싱, 길이 제한, 기본 형식 검증을 마치고 가능한 한 빨리 사용자 신원을 확인합니다. 호출자에게 리소스 존재 여부를 노출하거나 조회 결과를 반환하기 전에는 거친 수준(Coarse-grained)과 객체 수준의 권한 검증을 반드시 마쳐야 합니다. 인가가 리소스 속성에 의존한다면 인가 조건을 쿼리에 직접 포함하거나 조회 직후 바로 검증할 수 있지만, 인가되지 않은 상태에서 리소스 정보를 외부로 노출해서는 안 됩니다. 그런 다음 비즈니스 일관성 검증과 더 세분화된 인가는 Service나 데이터 접근 계층에서 트랜잭션 의미에 맞게 수행합니다.

권한 검증이 다루는 것은 "**누가(Who)** **어떤 리소스(What)** 에 대해 **어떤 작업(Action)** 을 할 수 있는가"입니다. 흐름을 어떻게 계층화하든 인가되지 않은 상태에서 리소스 내용을 반환해서는 안 되며, Controller나 프런트엔드에서의 한 번의 검사에만 의존해서도 안 됩니다.

**권한 검증이 이렇게 중요한 이유는 무엇일까요?**

- **보안의 기반:** 인가되지 않은 접근과 작업을 막아 사용자 데이터와 시스템 보안을 지킵니다.
- **비즈니스 격리:** 서로 다른 역할(관리자, 일반 사용자, VIP 사용자 등)이 각자 권한 범위 안의 기능에만 접근하고 조작하도록 보장합니다.
- **컴플라이언스 요구:** 많은 업계 규정이 데이터 접근 권한에 엄격한 요구 사항을 둡니다.

현재 Java 백엔드의 주류 방식은 직접 작성하는 대신(오류가 나기 쉽고 유지 보수가 어렵습니다) 성숙한 보안 프레임워크로 권한 검증을 구현하는 것입니다.

1. **Spring Security (업계 표준, 권장):** 필터 체인(Filter Chain)으로 요청을 가로채 인증(Authentication - 당신은 누구인가?)과 인가(Authorization - 당신은 무엇을 할 수 있는가?)를 수행합니다. Spring Security는 기능이 강력하고 커뮤니티가 활발하며 Spring 생태계와 매끄럽게 통합됩니다. 다만 설정이 비교적 복잡하고 학습 곡선이 가파릅니다.
2. **Apache Shiro:** 또 다른 인기 보안 프레임워크로, Spring Security보다 가볍고 API가 더 직관적이어서 이해하기 쉽습니다. 마찬가지로 인증, 인가, 세션 관리, 암호화 등의 기능을 제공합니다. Spring에 익숙하지 않거나 Spring Security가 너무 무겁다고 느끼는 프로젝트에 좋은 선택입니다.
3. **Sa-Token:** 중국에서 만든 경량 Java 권한 인증 프레임워크입니다. 인증/인가, 싱글 사인온, 강제 로그아웃, 자동 갱신 등의 기능을 지원합니다. Spring Security나 Shiro에 비해 바로 쓸 수 있는 내장 기능이 더 많고 사용법도 더 간단합니다.
4. **수동 검사 (복잡한 시나리오에는 비권장):** Service 계층이나 Controller 계층 코드에서 현재 사용자 정보를 직접 가져온 뒤(예: SecurityContextHolder나 Session에서) if-else로 사용자 역할이나 권한을 판단합니다. 권한 로직이 비즈니스 로직과 결합되고 코드가 중복되며 유지 보수가 어렵고 누락되기 쉽습니다. 아주 단순한 권한 시나리오에만 적합합니다.

**권한 모델 소개:**

- **RBAC (Role-Based Access Control):** 역할 기반 접근 제어. 사용자에게 역할을 할당하고 역할에 권한을 할당합니다. 사용자는 자신의 모든 역할이 가진 권한의 합을 갖습니다. 가장 흔한 모델입니다.
- **ABAC (Attribute-Based Access Control):** 속성 기반 접근 제어. 사용자 속성, 리소스 속성, 작업 속성, 환경 속성을 기반으로 판단합니다. 더 유연하지만 더 복잡합니다.

일반적으로 대부분의 시스템은 RBAC 권한 모델이나 그 단순화 버전을 사용합니다. 그림으로 나타내면 다음과 같습니다.

![RBAC 권한 모델 개념도](https://oss.javaguide.cn/github/javaguide/system-design/security/design-of-authority-system/rbac.png)

권한 시스템 설계에 대한 자세한 소개는 이 글을 참고하세요: [권한 시스템 설계 상세 설명](https://javaguide.cn/system-design/security/design-of-authority-system.html).

## 정리

요약하면 안전하고 안정적이며 사용자 경험이 좋은 Web 애플리케이션을 만들려면 프런트엔드 데이터 검증, 백엔드 데이터 검증, 백엔드 권한 검증이라는 세 관문을 모두 갖춰야 하며, 각각 중점이 다릅니다.

- **프런트엔드 데이터 검증:** 사용자 경험을 높이고 불필요한 요청을 줄이는 첫 번째 "친절한" 방어선입니다.
- **백엔드 데이터 검증:** 데이터 형식이 올바르고 비즈니스 규칙에 맞는지 보장하며, "오염된 데이터"가 DB에 들어가는 것을 막는 "기술적" 방어선입니다. Bean Validation을 사용하면 애너테이션으로 JavaBean(예를 들어 DTO 객체)의 프로퍼티에 검증 규칙을 바로 선언할 수 있어 매우 편리합니다.
- **백엔드 권한 검증:** "올바른 사람"이 "올바른 일"을 하도록 보장하며, 권한 밖의 조작을 막는 "보안" 방어선입니다. Spring Security, Shiro, Sa-Token 같은 프레임워크로 권한 검증을 구현할 수 있습니다.

## 참고

- OWASP Authorization Cheat Sheet：<https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>
- 왜 프런트엔드와 백엔드 모두 데이터 검증을 해야 할까요? (중국어 글): <https://juejin.cn/post/7306045519099658240>
- 권한 시스템 설계 상세 설명：<https://javaguide.cn/system-design/security/design-of-authority-system.html>
