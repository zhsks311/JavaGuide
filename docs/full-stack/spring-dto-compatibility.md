---
title: "API는 어떻게 하위 호환성을 보장할까요?"
description: "API 하위 호환성에서 자주 발생하는 문제를 소개합니다. 요청 파라미터와 응답 필드의 추가·삭제, 필드 타입과 enum 값의 변화, Jackson의 @JsonProperty와 @JsonAlias, 카나리 배포와 롤백, 그리고 신규·구버전이 함께 동작하는지 검증하는 방법을 다룹니다."
category: "풀스택 개발 실전"
tag:
  - API 설계
  - Spring Boot
  - Jackson
  - AI 코딩
head:
  - - meta
    - name: keywords
      content: "API 하위 호환성,API 호환성,API 버전 관리,Spring Boot,Jackson,JsonProperty,JsonAlias,MockMvc,카나리 배포,API 테스트"
---

**API 하위 호환성(Backward Compatibility)** 이란, 간단히 말해 API를 업그레이드한 뒤에도 기존 호출자가 코드를 수정하지 않고 기존 약속대로 계속 사용할 수 있다는 뜻입니다.

예를 들어 프론트엔드와 백엔드가 동시에 배포하기로 하고, 닉네임 필드를 `name`에서 `displayName`으로 바꾼다고 해 봅시다. **배포 전에 사용자가 열어 둔 페이지는 어떻게 될까요?** 이 페이지가 사용자 정보를 다시 조회할 때는 여전히 `user.name`을 읽는데, 새 API는 `displayName`만 반환합니다.

이 글에서는 API에 파라미터를 추가하거나 필드 이름을 바꿀 때 구버전과 어떻게 호환할지, 프론트엔드와 백엔드를 어떤 순서로 배포해야 하는지, 그리고 롤백할 때 어떤 부분에서 문제가 생기기 쉬운지를 함께 이야기해 보겠습니다.

## 요청 파라미터와 응답 필드

### API에 요청 파라미터를 하나 추가하려면 어떻게 해야 할까요?

API에 파라미터를 추가할 때는 먼저 이렇게 생각해 보시길 권합니다. **구버전 페이지가 이 파라미터를 넘기지 않아도, API가 기존 규약대로 데이터를 반환할 수 있을까요?**

원래 목록 API는 페이지당 10건을 고정으로 반환했는데, 이제 프런트엔드가 `pageSize`로 페이지당 몇 건을 반환할지 지정하게 하고 싶다고 해 봅시다. 구 페이지와의 호환을 위해 `pageSize`를 필수가 아닌 파라미터로 두고, 기본값은 기존과 같은 10을 그대로 사용할 수 있습니다.

Spring MVC의 `@RequestParam`으로 파라미터를 받을 때, 아래 두 가지 작성 방식 중 요구 사항에 맞는 것은 두 번째뿐입니다.

```java
// 写法一
@RequestParam("pageSize") int pageSize

// 写法二
@RequestParam(name = "pageSize", defaultValue = "10") int pageSize
```

첫 번째 방식에서 `pageSize`는 기본적으로 필수입니다. 기존 요청에는 이 파라미터가 없으므로, Spring MVC의 기본 예외 처리 방식에 따라 400이 반환됩니다.

두 번째 방식은 기본값을 10으로 지정했으므로, 구 페이지는 기존 요청을 그대로 사용할 수 있고, 새 페이지는 `pageSize=20`을 넘겨 페이지당 20건을 조회할 수 있습니다.

**API가 원래 한 번에 전체 데이터를 반환했다면 어떨까요?**

![pageSize를 넘기지 않을 때, 원래 페이지 조회를 하던 API와 하지 않던 API 두 가지의 변경 전후 반환 건수](../images/oss/github/javaguide/full-stack/page-size-default.webp)

똑같이 기본값을 10으로 설정했는데, 원래 조회할 수 있던 100건의 데이터가 이제는 10건밖에 조회되지 않습니다. API는 여전히 200을 반환하지만, 기존 호출자는 2페이지가 있다는 사실조차 알지 못합니다.

이런 경우에는 페이지 조회용 API를 별도로 제공하고, 기존 호출자를 점진적으로 그쪽으로 옮기는 편을 더 권장합니다.

### 응답에 필드를 추가하면 반드시 하위 호환이 될까요?

호출자가 모르는 필드를 어떻게 처리하느냐에 달려 있습니다.

기존 API는 `{"name":"Guide"}`만 반환했는데, 이제 `age`를 추가로 반환합니다. 프런트엔드가 `user.name`으로 닉네임을 가져온다면 영향이 없습니다. 하지만 호출자가 JSON Schema로 응답을 검증하면서 `name`만 선언하고 `additionalProperties: false`까지 설정했다면 검증이 실패합니다.

Java 프로젝트도 실제 역직렬화 설정을 확인해야 합니다. `new ObjectMapper()`로 `{"name":"Guide","age":18}`을 `record User(String name) {}`로 변환해 봤더니, Jackson 2.17.0은 `UnrecognizedPropertyException`을 던졌고 Jackson 3.1.8은 `User[name=Guide]`를 정상적으로 얻었습니다.

문제를 점검할 때는 호출자가 사용하는 `ObjectMapper`에 `FAIL_ON_UNKNOWN_PROPERTIES`가 켜져 있는지 직접 확인하는 것을 권장합니다. Spring Boot 3.5가 자동 설정하는 `ObjectMapper`는 이 옵션이 기본적으로 꺼져 있으므로, Jackson 2를 쓰더라도 추가된 `age`는 무시됩니다.

### 필드가 null일 수 있는 것과 필드를 반환하지 않을 수 있는 것은 어떻게 다를까요?

**필드가 반드시 나타나야 하는지와 필드의 값이 `null`일 수 있는지는 별개의 문제입니다.**

OpenAPI 3.1로 반드시 반환해야 하지만 `null`을 허용하는 비고 필드를 기술하면 다음과 같이 쓸 수 있습니다.

```yaml
type: object
required: [remark]
properties:
  remark:
    type: [string, "null"]
```

`required`는 응답에 `remark`가 반드시 있어야 한다는 것을 요구하고, `type`은 그 값이 문자열이거나 `null`일 수 있도록 허용합니다. 따라서 `{"remark":null}`과 `{"remark":""}`는 요건을 만족하지만 `{}`는 만족하지 않습니다.

프런트엔드에서는 `Object.hasOwn()`으로 객체 자신에게 해당 속성이 있는지 판단할 수 있습니다.

```js
const a = { remark: null };
const b = {};

console.log(a.remark); // null
console.log(b.remark); // undefined
console.log(Object.hasOwn(a, "remark")); // true
console.log(Object.hasOwn(b, "remark")); // false
```

프로필을 수정할 때도 이 차이가 중요합니다. 인터페이스에서 `remark`를 넘기지 않으면 기존 비고를 유지하고, `"remark": null`을 넘기면 비고를 비우기로 약속했다고 가정하겠습니다. 공통 요청 메서드가 값이 `null`인 필드를 모두 걸러 내 버리면, 비고는 수정만 가능하고 비울 수는 없게 됩니다.

![remark가 null인 값을 걸러 내면, 비고 비우기가 기존 비고 유지로 바뀐다](./images/spring-dto-compatibility/remark-update.svg)

이런 문제를 만나면 먼저 브라우저 개발자 도구의 Network 패널을 열어 실제로 전송된 요청 본문을 확인해 보세요. 요청 메서드에 넘긴 값이 `{ remark: undefined }`라면, 별도로 걸러 내지 않았더라도 [`JSON.stringify()`로 JSON으로 변환](./javascript-typescript-for-backend.md#null과-undefined는-어떻게-다를까요)하는 순간 `{}`만 남습니다.

## 필드 타입, enum 값, 비즈니스 의미

### 숫자 타입 ID를 문자열로 바꾸면 어떤 영향이 있을까요?

Java의 `Long`을 프런트엔드로 전달할 때 발생하는 [정밀도 손실](./frontend-backend-interaction-interview-questions.md#java의-long을-프론트엔드로-전달하면-왜-정밀도를-잃을-수-있나요)을 피하려고, 새 API는 ID를 문자열로 반환하도록 약속할 수 있습니다. 이미 사용 중인 API의 타입을 그대로 바꾸면, ID가 한 자리 숫자라 하더라도 기존 코드에 영향을 줄 수 있습니다.

```js
const selectedIds = [1, 2, 3];

console.log(selectedIds.includes(1)); // true
console.log(selectedIds.includes("1")); // false
```

표에서 `selectedIds.includes(user.id)`로 한 행이 선택되었는지 판단한다고 가정해 보겠습니다. 원래 선택된 ID는 숫자 `1`이었는데 API가 이제 문자열 `"1"`을 반환하므로, 그 행에는 체크가 표시되지 않습니다.

목록, 상세 등 여러 API가 같은 ID를 반환한다면 필드 타입을 통일하는 것이 좋습니다. 변경하기 전에 프런트엔드에서 ID를 저장하고 비교하는 부분도 반드시 확인하세요.

### enum에 값을 하나 추가하면 어떤 영향이 있을까요?

- **요청 파라미터**에 선택 가능한 값을 추가하는 경우, 기존 값과 기본 동작이 그대로라면 기존 호출자는 보통 영향을 받지 않습니다.
- **응답 필드**에 enum 값을 추가하는 경우, 기존 호출자가 역직렬화에 실패할 수도 있고, 새 값을 기존의 어떤 값으로 잘못 취급할 수도 있습니다.

아래 그림에서 API가 반환한 사용자 상태는 `LOCKED`(잠김)인데, 페이지에는 "활성화"로 표시되고 있습니다.

![../images/oss/github/javaguide/full-stack/network-locked-response.webp](../images/oss/github/javaguide/full-stack/network-locked-response.webp)

원래는 활성화와 비활성화 두 가지 상태뿐이었기 때문에, 페이지는 다음과 같이 작성되어 있었습니다.

```js
function getStatusText(status) {
  return status === "DISABLED" ? "已禁用" : "已启用";
}
```

넘어온 값이 `DISABLED`와 같지 않기만 하면 모두 "활성화"(`"已启用"`)를 반환합니다.

저는 알려진 상태마다 대응하는 문구를 나열하고, 모르는 값을 만나면 "알 수 없는 상태"를 표시하도록 하는 것을 권장합니다. 클라이언트가 모르는 enum 값을 만났을 때 곧바로 오류를 던진다면, 먼저 응답을 정상적으로 파싱할 수 있도록 해야 합니다.

### 필드 이름과 타입이 그대로면 API는 반드시 호환될까요?

그렇지 않습니다. 금액과 시간이 특히 문제가 되기 쉽습니다.

- `amount`는 계속 정수인데, 단위가 분(센트)에서 위안으로 바뀌었습니다. 구 페이지는 여전히 100으로 나누므로, 100위안이 1위안으로 표시됩니다.
- `expireTime`은 계속 타임스탬프인데, 단위가 밀리초에서 초로 바뀌었습니다. 프런트엔드가 `new Date(expireTime)`을 호출하면 넘긴 숫자는 여전히 밀리초로 해석됩니다.

새로 설계하는 API라면 `amountInCents`, `expireTimeMillis`처럼 필드 이름에 단위를 바로 드러내는 것을 더 권합니다. 이미 외부에 제공한 필드라면, 기존 이름은 그대로 둔 채 몰래 단위를 바꾸지 마세요.

## API 필드 이름을 바꿀 때 신·구 페이지를 함께 지원하려면?

필드 이름을 바꾸기 전에, 바꾸는 대상이 요청인지 응답인지부터 구분해야 합니다. 요청에서는 구 페이지가 여전히 `name`을 보내고 있으므로 백엔드가 이를 읽을 수 있어야 합니다. 응답에서는 구 페이지가 여전히 `user.name`을 읽고 있으므로 백엔드가 계속 `name`을 반환해야 합니다. 아래에서는 Jackson으로 두 경우를 살펴봅니다.

### @JsonAlias를 추가했는데 구 페이지가 왜 닉네임을 읽지 못할까요?

**`@JsonAlias`는 역직렬화할 때만 작동합니다.** 구 페이지가 제출한 JSON을 백엔드가 읽을 수 있게 해 줄 뿐, 응답에 구 필드를 하나 더 추가해 주지는 못합니다.

닉네임의 Java 속성 이름을 `name`에서 `displayName`으로 바꿨다고 합시다. Java 코드만 바꾸고 외부에는 계속 `{"name":"Guide"}`를 반환하고 싶다면, `@JsonProperty`로 JSON 필드 이름을 지정하면 됩니다.

```java
public record UserVO(@JsonProperty("name") String displayName) {}
```

신·구 페이지가 각각 `{"displayName":"Guide"}`와 `{"name":"Guide"}`를 제출한다면, 요청을 받는 객체에 `@JsonAlias`를 추가하면 됩니다.

```java
public record UpdateUserRequest(@JsonAlias("name") String displayName) {}
```

두 요청 모두 `request.displayName()`이 `"Guide"`를 얻게 합니다. 이 객체를 다시 JSON으로 변환하면 출력되는 것은 `displayName`뿐입니다.

![JsonAlias는 두 필드 이름을 모두 읽을 수 있게 하지만, 출력할 때는 displayName만 나온다](./images/spring-dto-compatibility/json-alias.svg)

여기서 말한 것은 Jackson이 처리하는 JSON 요청 본문입니다. URL의 `?name=Guide`와 `?displayName=Guide`를 모두 지원하려면, Controller가 요청 파라미터를 어떻게 받는지를 따로 봐야 합니다.

### API가 신·구 두 필드를 동시에 반환하게 하려면?

반환 객체에 `name()` 메서드를 추가하고, `displayName`의 값을 그대로 반환하면 됩니다. 두 필드가 하나의 데이터를 공유하므로, 닉네임을 수정할 때 한쪽만 바꾸는 실수를 걱정하지 않아도 됩니다.

```java
public record UserVO(String displayName) {
    @JsonProperty("name")
    public String name() {
        return displayName;
    }
}
```

아래는 MockMvc로 직접 테스트한 결과입니다. 테스트 환경은 JDK 21, Spring Boot 4.1.3, Jackson Databind 3.1.8입니다. 두 애너테이션 모두 구 필드 이름 `name`을 지정했으며, 필드 네이밍 규칙과 null 값 필터링 규칙은 별도로 설정하지 않았습니다.

| Java에서의 작성 방식 | `name` 반환 | `displayName` 반환 |
| ------------------ | ---------- | ---------- |
| 속성 이름을 그대로 변경 | 아니요 | 예 |
| `@JsonAlias` 추가 | 아니요 | 예 |
| `@JsonProperty` 추가 | 예 | 아니요 |
| 애너테이션이 붙은 `name()` 메서드 추가 | 예 | 예 |

위 코드는 `record`로 요청·응답 객체를 정의했습니다. 아직 JDK 8이나 11을 사용하는 프로젝트라면 일반 Java 클래스에서 이 두 애너테이션을 사용하시면 됩니다.

## 카나리 배포와 롤백

### 프런트엔드와 백엔드를 함께 배포하는데도 왜 호환성 문제가 생길까요?

**배포가 끝난 뒤에도 사용자가 이미 열어 둔 페이지는 여전히 구 JavaScript 코드를 실행하고 있을 수 있습니다.** 반대로 백엔드에 여러 인스턴스가 있으면, 카나리 배포 기간에 새 페이지의 요청이 아직 업그레이드되지 않은 인스턴스로 분배될 수도 있습니다.

![배포 전에 열어 둔 페이지는 여전히 name을 읽는데, 새 API는 displayName만 반환한다](../images/oss/github/javaguide/full-stack/old-tab-new-api.webp)

여기서는 페이지가 닉네임을 읽지 못하면 "닉네임 없음"(`"暂无昵称"`)을 표시하기로 약속했다고 하겠습니다. 프런트엔드와 백엔드가 모두 `name`을 `displayName`으로 그대로 바꾸고, 닉네임이 `Guide`인 사용자로 테스트하면 아래와 같은 결과가 나옵니다.

| 페이지 | 구 API | 신 API |
| ---- | -------- | -------- |
| 구 버전 | Guide | 닉네임 없음 |
| 신 버전 | 닉네임 없음 | Guide |

평소 연동 테스트에서 놓치기 쉬운 것이 바로 **구 페이지가 신 API를 호출하는 경우와 신 페이지가 구 API를 호출하는 경우**입니다. 테스트할 때는 닉네임을 입력한 사용자를 고르는 것을 잊지 마세요. 닉네임이 원래부터 비어 있다면 네 가지 조합 모두 "닉네임 없음"으로 표시되므로, 페이지만 봐서는 문제를 발견할 수 없습니다.

### 인터페이스 필드 이름을 바꿀 때, 프런트엔드와 백엔드 중 무엇을 먼저 배포해야 할까요?

**요청 필드 이름을 바꿀 때는 백엔드를 먼저 배포합니다.** 먼저 백엔드가 `name`과 `displayName`을 모두 지원하게 하고, 모든 인스턴스가 업그레이드된 뒤에 프런트엔드가 `displayName`을 쓰도록 바꿉니다.

![이전 페이지와 새 페이지가 공존할 때, 롤백된 백엔드도 두 요청 필드 이름을 모두 지원해야 합니다](./images/spring-dto-compatibility/request-field-rollback.svg)

새 페이지를 쓰는 사용자가 있는 동안에는 백엔드만 따로 `name`만 인식하는 버전으로 롤백할 수 없습니다. 롤백에 대비해 새 필드와 이전 필드를 모두 받을 수 있는 버전을 남겨 두는 것을 권장합니다.

**응답 필드 이름을 바꿀 때는 먼저 이전 클라이언트가 불필요한 필드를 무시할 수 있는지 확인합니다.** 무시할 수 있다면 백엔드가 먼저 새 필드와 이전 필드를 모두 반환하게 한 뒤 클라이언트를 점차 업그레이드합니다.

프런트엔드도 두 가지 응답을 모두 처리하는 버전을 먼저 배포할 수 있습니다. 인터페이스가 반드시 닉네임을 반환하고, 닉네임은 `null`일 수 있다고 약속했다면, 응답을 읽는 부분에서 한곳에 통합해 처리하면 됩니다.

```js
function getDisplayName(user) {
  if (Object.hasOwn(user, "displayName")) return user.displayName;
  if (Object.hasOwn(user, "name")) return user.name;
  throw new Error("인터페이스가 닉네임 필드를 반환하지 않았습니다");
}

console.log(getDisplayName({ name: "Guide" })); // Guide
console.log(getDisplayName({ displayName: null })); // null
```

여기서 `user.displayName ?? user.name`을 쓰지 않는 이유는 무엇일까요? `{"displayName":null}`의 경우 이 표현식은 존재하지 않는 `name`을 읽게 되어 `undefined`가 됩니다. 인터페이스가 반환한 `null`을 그대로 유지하려면 먼저 속성이 있는지부터 확인해야 합니다.

### 이전 필드를 삭제해도 된다는 것은 어떻게 판단할까요?

요청 파라미터는 비교적 판단하기 쉽습니다. 서버에서 아직 `name`을 보내는 호출자가 어디인지 집계하면 됩니다. 응답 필드는 조금 더 번거롭습니다. `GET /api/users/1`의 접근 로그만 봐서는 페이지가 읽는 것이 `name`인지 `displayName`인지 알 수 없습니다.

이전 페이지, App, 다른 시스템의 업그레이드 현황을 확인하는 것 외에도 약속한 호환 기간, 그리고 **프런트엔드가 어떤 버전까지 롤백될 수 있는지**를 함께 고려해야 합니다.

![백엔드가 displayName만 반환할 때, 프런트엔드는 v2로 롤백할 수 있지만 v1로 단독 롤백할 수는 없습니다](./images/spring-dto-compatibility/response-rollback.svg)

현재 운영 중인 버전은 `displayName`만 읽는 v3입니다. 프로젝트의 [프런트엔드 롤백 절차](./frontend-backend-deployment.md#프런트엔드-프로젝트는-어떻게-롤백할까요)에 따라 두 필드를 모두 지원하는 v2로 되돌리면 닉네임은 여전히 정상적으로 표시됩니다. 만약 `name`만 읽는 v1로 되돌리는 것까지 지원해야 한다면, 백엔드는 계속 `name`을 반환해야 합니다.

정말로 호환할 수 없는 변경이라면, 새 버전의 인터페이스를 별도로 제공하고 기존 버전도 한동안 유지하는 방법을 고려할 수 있습니다.

## 인터페이스가 하위 호환되는지 어떻게 검증할까요?

저는 이전 릴리스 버전의 페이지로 수정된 인터페이스를 직접 호출해 보기를 권합니다. 백엔드를 따로 롤백할 수 있다면, 새 페이지로 롤백하려는 인터페이스 버전도 한번 호출해 봅니다.

AI에게 필드 이름 변경을 맡길 때는 특히 AI가 테스트 케이스를 어떻게 수정했는지 살펴봐야 합니다. 전환 기간의 인터페이스는 두 필드를 모두 반환해야 하므로, **원래 `name`을 검증하던 단언은 남겨 두고** `displayName`을 확인하는 단언을 하나 더 추가해야 합니다.

1번 사용자의 닉네임이 `Guide`라고 하면, Spring MVC의 MockMvc로 다음과 같이 테스트할 수 있습니다.

```java
mvc.perform(get("/api/users/1"))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$.name").value("Guide"))
    .andExpect(jsonPath("$.displayName").value("Guide"));
```

이름을 그냥 바꾼 버전과 `@JsonAlias`만 추가한 버전 모두 상태 코드 단언은 통과했지만, 이전 필드를 검증하는 줄에서는 둘 다 `No value at JSON path "$.name"` 오류가 납니다.

놓치기 쉬운 점이 하나 더 있습니다. `$.name` 같은 경로에 대해 `exists()`는 값이 `null`이 아닐 것까지 요구합니다. 닉네임이 비어 있을 수 있다면, `hasJsonPath()`로 속성의 존재 여부를 판단하고 그 값은 따로 단언하면 됩니다. 아래의 `nullValue()`는 Hamcrest의 `Matchers`에 있는 메서드입니다.

```java
mvc.perform(get("/api/users/1"))
    .andExpect(jsonPath("$.name").hasJsonPath())
    .andExpect(jsonPath("$.name").value(nullValue()));
```

이 테스트가 호환성 문제를 잡아낼 수 있는지 알고 싶다면, 반환 객체에서 `name()` 메서드를 지우고 다시 실행해 보십시오. Java 객체의 `displayName()`만 확인하는 테스트는 그래도 통과하며, 실제로 반환되는 JSON을 검증해야 이전 필드가 사라졌다는 사실을 알아낼 수 있습니다.

<!-- @include: @article-footer.snippet.md -->
