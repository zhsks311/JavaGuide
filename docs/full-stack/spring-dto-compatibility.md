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

조회 API에 필수가 아닌 파라미터를 하나 추가하면, 원래 이 API를 호출하던 코드에 영향을 줄까요?

이 API가 원래 전체 데이터를 한 번에 반환했는데, 이번에 `pageSize` 파라미터를 추가했고 값을 넘기지 않으면 앞의 10건만 반환한다고 해 봅시다. 기존 호출자는 요청을 정상적으로 보낼 수 있고 API도 200을 반환합니다. 하지만 원래 조회되던 100건이 이제 10건만 조회됩니다. 나머지 90건은 어디로 갔을까요?

**API의 하위 호환성(Backward Compatibility)** 이란 API를 업그레이드한 뒤에도 기존 호출자가 코드를 수정하지 않고 기존 약속대로 이 API를 계속 사용할 수 있다는 뜻입니다.

API를 수정할 때는 기존 요청을 정상적으로 처리할 수 있는지, 그리고 반환하는 데이터를 기존 호출자가 올바르게 사용할 수 있는지를 모두 살펴봐야 합니다.

## 요청 파라미터와 응답 필드

### API에 요청 파라미터를 하나 추가하려면 어떻게 해야 할까요?

목록 API가 원래 페이지당 10건을 고정으로 반환했는데, 이제 프런트엔드가 페이지당 몇 건을 반환할지 직접 지정하게 하고 싶다고 해 봅시다. Spring MVC의 [`@RequestParam`](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/bind/annotation/RequestParam.html)으로 이 파라미터를 받을 때, 아래 두 가지 작성 방식은 무엇이 다를까요?

```java
// 写法一
@RequestParam("pageSize") int pageSize

// 写法二
@RequestParam(name = "pageSize", defaultValue = "10") int pageSize
```

첫 번째 방식에서 `pageSize`는 기본적으로 필수입니다. 기존 요청에는 이 파라미터가 없으므로, Spring MVC의 기본 예외 처리 방식에 따라 400이 반환됩니다.

두 번째 방식은 기본값을 10으로 지정했으므로, 기존 호출자가 이 파라미터를 넘기지 않아도 여전히 페이지당 10건이 반환됩니다. 새 호출자가 `pageSize=20`을 넘기면 페이지당 20건을 조회할 수 있습니다.

**똑같이 `pageSize`의 기본값을 10으로 설정했는데, 여기서는 괜찮고 글 첫머리의 예시는 왜 문제가 될까요?**

두 API 모두 100건의 데이터를 조회할 수 있다고 가정합시다. 기존 요청 그대로 `pageSize`를 넘기지 않고, 변경 전후에 각각 몇 건의 데이터를 얻는지 살펴보겠습니다.

![구 요청이 pageSize를 넘기지 않으면, 원래 한 번에 100건을 반환하던 API는 이제 10건만 반환해 90건이 사라진다. 원래 페이지당 10건을 반환하던 API의 동작은 달라지지 않는다](../images/oss/github/javaguide/full-stack/page-size-default.webp)

원래 페이지 단위로 조회하던 호출자는 1페이지의 10건을 받고, 이어서 2페이지를 조회해야 한다는 것도 압니다. 하지만 원래 한 번에 전체 데이터를 받던 호출자가 2페이지가 있으리라고 어떻게 생각하겠습니까? 데이터 양이 이미 매우 많아서 반드시 페이지 조회로 바꿔야 한다면, 페이지 조회용 API를 별도로 제공하고 기존 호출자를 점진적으로 그쪽으로 옮기면 됩니다.

[Google의 API 호환성 설계 가이드](https://google.aip.dev/180)에서도 기존 API에 페이지 기능을 추가하는 문제를 따로 다룹니다. API에 선택 파라미터를 추가할 때는 **이 파라미터를 넘기지 않은 경우 API의 동작이 기존과 같아야 합니다**.

### 응답에 필드를 추가하면 반드시 하위 호환이 될까요?

대체로 문제가 없습니다. 예를 들어 아래 JavaScript 코드에서 API가 `age`를 추가로 반환하더라도 사용자 닉네임을 가져오는 데는 영향이 없습니다.

```js
const user = { name: "Guide", age: 18 };
console.log(user.name); // Guide
```

다만 일부 클라이언트는 반환된 JSON을 엄격하게 검증합니다. 예를 들어 클라이언트가 JSON Schema로 응답을 검증하면서 `name` 속성만 선언하고 [`additionalProperties: false`](https://json-schema.org/understanding-json-schema/reference/object#additionalproperties)를 설정했다면, 추가된 `age` 때문에 검증이 실패합니다.

**호출자도 Java 서비스라면 어떨까요?** Jackson으로 `{"name":"Guide","age":18}`을 `record User(String name) {}`로 역직렬화할 때, 추가된 `age`는 무시될까요?

`new ObjectMapper()`를 그대로 사용해 시험해 봤습니다. Jackson 2.17.0은 `UnrecognizedPropertyException`을 던졌고, Jackson 3.1.8은 `User[name=Guide]`를 정상적으로 얻었습니다.

이는 [Jackson 3.0](https://github.com/FasterXML/jackson/wiki/Jackson-Release-3.0)이 `FAIL_ON_UNKNOWN_PROPERTIES`의 기본값을 `true`에서 `false`로 바꿨기 때문입니다. 프로젝트에서 Spring Boot가 자동 설정한 `ObjectMapper`를 쓴다면, 이 옵션이 실제로 켜져 있는지 꼭 확인하세요.

**그럼 응답 필드를 삭제하면 어떨까요?** 구 페이지가 이 필드를 아직 쓰고 있다면 당연히 문제가 됩니다. 특히 다른 시스템이 호출하는 API라면, 자기 프로젝트에서 전체 검색을 해 보고 더 이상 쓰는 곳이 없다고 해서 다른 시스템도 쓰지 않는다고 말할 수 있을까요?

### 필드가 null일 수 있는 것과 필드를 반환하지 않을 수 있는 것은 어떻게 다를까요?

브라우저 콘솔에서 직접 시험해 보세요.

```js
const a = { remark: null };
const b = {};

console.log(a.remark); // null
console.log(b.remark); // undefined
console.log(Object.hasOwn(a, "remark")); // true
console.log(Object.hasOwn(b, "remark")); // false
```

[`Object.hasOwn()`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn)은 객체 자신에게 특정 속성이 있는지 판단합니다. `a`에는 `remark` 속성이 있지만 값이 `null`일 뿐입니다. `b`에는 아예 이 속성이 없습니다.

[OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.1.html#schema-object)로 반드시 반환해야 하지만 `null`을 허용하는 비고 필드를 기술하면 다음과 같이 쓸 수 있습니다.

```yaml
type: object
required: [remark]
properties:
  remark:
    type: [string, "null"]
```

`required`는 이 속성이 반드시 나타나야 한다는 것을 제약하고, `type`은 어떤 타입의 값을 가질 수 있는지를 제약합니다. 따라서 `{"remark":null}`과 `{"remark":""}`는 위 요건을 만족하지만 `{}`는 만족하지 않습니다.

이번에는 프로필을 수정할 때 백엔드로 보내는 요청을 살펴봅시다. `remark`를 넘기지 않으면 기존 비고를 유지하고, `"remark": null`을 넘기면 비고를 비우기로 약속했다고 가정하겠습니다.

AI가 공통 요청 메서드에서 값이 `null`인 필드를 모두 걸러 내도록 고쳐 놓았다면 어떤 문제가 생길까요?

![페이지에서 비고를 비우려고 할 때, remark가 null인 요청을 그대로 보내면 비워진다. null을 걸러 내면 빈 객체가 전송되어 백엔드는 기존 비고를 유지한다](./images/spring-dto-compatibility/remark-update.svg)

비고를 수정하는 것은 문제가 없지만, 비고를 비우려 하면 아무리 해도 비워지지 않습니다. 브라우저 개발자 도구의 Network 패널을 열어 보면, 백엔드로 보낸 요청 본문에 `remark` 필드가 아예 없습니다.

## 필드 타입, enum 값, 비즈니스 의미

### 숫자 타입 ID를 문자열로 바꾸면 어떤 영향이 있을까요?

Java의 `Long` 타입을 프런트엔드로 전달할 때 발생하는 [정밀도 손실](./frontend-backend-interaction-interview-questions.md)을 피하려고, 일부 프로젝트에서는 ID를 문자열로 바꿔 반환합니다.

새 API라면 처음부터 이렇게 약속하면 됩니다. 이미 다른 사람이 사용 중인 API라면 기존 코드가 어떻게 작성되어 있는지 확인해야 합니다.

```js
const selectedIds = [1, 2, 3];

console.log(selectedIds.includes(1)); // true
console.log(selectedIds.includes("1")); // false
```

표에서 `selectedIds.includes(user.id)`로 한 행이 선택되었는지 판단한다면, API를 바꾸는 순간 원래 선택되어 있던 행에 체크가 표시되지 않습니다. 이 ID가 한 자리 숫자라서 정밀도 손실 문제가 전혀 없더라도 영향을 받습니다.

프로젝트에 사용자 ID를 반환하는 API가 여러 개 있다면 함께 살펴보세요. 목록은 문자열을, 상세는 숫자를 반환하면, 양쪽의 ID를 비교할 때도 같은 문제를 만나게 됩니다.

### enum에 값을 하나 추가하면 어떤 영향이 있을까요?

이 enum이 요청 파라미터에 쓰이는지, 응답에 쓰이는지에 따라 다릅니다.

예를 들어 API가 원래 생성 시간과 수정 시간 기준 정렬만 지원했는데 이제 조회수 기준 정렬도 지원한다고 해 봅시다. 기존 호출자는 원래의 정렬 방식을 그대로 넘기고, 서버가 이를 계속 지원하면 됩니다.

이번에는 응답을 봅시다. 사용자 상태가 원래 `ENABLED`(활성화)와 `DISABLED`(비활성화)뿐이었는데, 백엔드가 `LOCKED`(잠김)를 새로 추가했습니다.

예를 들어 Guide의 계정이 분명히 잠겼는데도 페이지에는 "활성화"로 표시됩니다. Network 패널에서 사용자 정보를 조회하는 요청을 찾아, 위쪽 Response의 `status`와 아래쪽 페이지 표시 결과를 대조해 봅시다.

![API가 반환한 status는 LOCKED인데, 구 페이지는 Guide의 계정 상태를 활성화로 표시했다](../images/oss/github/javaguide/full-stack/network-locked-response.webp)

API는 이미 `LOCKED`를 반환했는데, "활성화"라는 글자는 어디서 나왔을까요? 구 페이지의 아래 코드를 보면 알 수 있습니다.

```js
function getStatusText(status) {
  return status === "DISABLED" ? "已禁用" : "已启用";
}
```

넘어온 값이 `DISABLED`와 같지 않기만 하면 `getStatusText`는 모두 "활성화"(`"已启用"`)를 반환합니다.

이런 경우에는 알려진 상태마다 대응하는 문구를 나열하고, 모르는 상태를 만나면 "알 수 없는 상태"를 표시하도록 할 수 있습니다. 클라이언트가 역직렬화할 때 모르는 enum 값을 만나면 곧바로 오류를 던진다면, 문구를 표시하는 단계에 도달하기 전에 역직렬화 문제부터 해결해야 합니다.

### 필드 이름과 타입이 그대로면 API는 반드시 호환될까요?

그렇지 않습니다. 금액과 시간 필드가 특히 문제가 되기 쉽습니다.

- `amount`는 계속 정수인데, 원래 단위는 분(센트)이었고 이번에 위안으로 바뀌었습니다. 구 페이지가 금액을 표시할 때 여전히 100으로 나누므로, 100위안이 1위안으로 표시됩니다.
- `expireTime`은 계속 타임스탬프인데, 원래 단위는 밀리초였고 이번에 초로 바뀌었습니다. 프런트엔드가 `new Date(expireTime)`을 호출하면 넘긴 숫자는 여전히 밀리초로 해석됩니다. `new Date(1704067200000)`과 `new Date(1704067200)`으로 얻는 날짜를 직접 시험해 보세요. 하나는 2024년이고 다른 하나는 1970년입니다(UTC 기준).

새로 설계하는 API라면 `amountInCents`, `expireTimeMillis`처럼 필드 이름에 단위를 바로 드러내는 것을 더 권합니다. 이미 외부에 제공한 필드라면, 기존 이름은 그대로 둔 채 몰래 단위를 바꾸지 마세요.

## Spring Boot에서 신·구 필드 이름을 함께 지원하려면?

### @JsonProperty와 @JsonAlias는 어떻게 다를까요?

프런트엔드와 백엔드가 사용자 닉네임을 `name`으로 표기하기로 약속했다고 합시다. 이제 Java의 속성 이름을 `displayName`으로 바꾸되 API가 반환하는 JSON은 그대로 유지하고 싶다면, 어떤 애너테이션을 써야 할까요?

[`@JsonProperty`](https://github.com/FasterXML/jackson-annotations/blob/2.x/src/main/java/com/fasterxml/jackson/annotation/JsonProperty.java)를 쓰면 됩니다. Java 속성에 대응하는 JSON 속성 이름을 지정할 수 있습니다.

```java
public record UserVO(@JsonProperty("name") String displayName) {}
```

Java에서는 `user.displayName()`으로 값을 가져오고, Jackson이 `new UserVO("Guide")`를 직렬화하면 결과는 여전히 `{"name":"Guide"}`입니다.

프런트엔드 개발자도 변수 이름을 바꾸고 싶다면 구조 분해 할당에서 바로 이름을 바꾸면 됩니다.

```js
const user = { name: "Guide" };
const { name: displayName } = user;
console.log(displayName); // Guide
```

**그럼 [`@JsonAlias`](https://github.com/FasterXML/jackson-annotations/blob/2.x/src/main/java/com/fasterxml/jackson/annotation/JsonAlias.java)는 어디에 쓸까요?**

이전에는 프런트엔드가 `{"name":"Guide"}`를 제출했는데 이제 `{"displayName":"Guide"}`로 바뀌었고, 백엔드가 두 형식을 모두 받기를 원한다면 이 애너테이션을 쓸 수 있습니다.

```java
public record UpdateUserRequest(@JsonAlias("name") String displayName) {}
```

Controller에서 `@RequestBody`로 이 객체를 받으면, 위의 두 JSON 모두 `request.displayName()`이 `"Guide"`를 얻게 합니다. 그렇다면 이 객체를 다시 JSON으로 변환할 때 `name` 필드가 추가로 생길까요?

![JsonAlias를 추가하면 name과 displayName 모두 읽을 수 있고, 직렬화할 때는 여전히 displayName만 출력한다](./images/spring-dto-compatibility/json-alias.svg)

아래쪽 화살표를 따라 왼쪽으로 보면, 직렬화 결과는 `{"displayName":"Guide"}`뿐입니다. **`@JsonAlias`는 역직렬화할 때만 작동합니다.** AI가 반환 객체에 `@JsonAlias("name")`만 추가했다면, 구 페이지는 여전히 `name`을 읽지 못합니다.

여기서 말한 것은 Jackson이 처리하는 JSON 요청 본문입니다. URL의 `?name=Guide`와 `?displayName=Guide`를 모두 지원하려면, Controller가 요청 파라미터를 어떻게 받는지를 따로 봐야 합니다.

### API가 신·구 두 필드를 동시에 반환하게 하려면?

반환 객체에 같은 속성의 값을 반환하는 메서드를 추가하면 됩니다.

```java
public record UserVO(String displayName) {
    @JsonProperty("name")
    public String name() {
        return displayName;
    }
}
```

이렇게 하면 두 필드의 값을 한 곳에서만 관리하면 되고, 반환되는 JSON은 다음과 같습니다.

```json
{ "displayName": "Guide", "name": "Guide" }
```

앞에서도 `@JsonProperty("name")`을 썼는데 그때는 필드가 하나였고 이번에는 둘인 이유가 궁금하실 수 있습니다.

앞에서는 `displayName`에 외부용 이름 `name`을 지정한 것입니다. 여기서는 원래의 `displayName`을 그대로 두고, Jackson에 `name`을 읽을 수 있는 메서드를 따로 제공한 것입니다.

아래는 JDK 21, Spring Boot 4.1.3, Jackson Databind 3.1.8을 사용해 로컬에서 [MockMvc](https://docs.spring.io/spring-framework/reference/testing/mockmvc.html)로 테스트한 결과이며, 필드 네이밍 규칙과 null 값 필터링 규칙은 별도로 설정하지 않았습니다.

구 필드는 `name`이고 신 필드는 `displayName`입니다. 두 애너테이션 모두 구 필드 이름 `"name"`을 지정했습니다.

| Java에서의 작성 방식 | 구 필드 반환 | 신 필드 반환 |
| ------------------ | ---------- | ---------- |
| 속성 이름을 그대로 변경 | 아니요 | 예 |
| `@JsonAlias` 추가 | 아니요 | 예 |
| `@JsonProperty` 추가 | 예 | 아니요 |
| `name()` 메서드 추가 | 예 | 예 |

## 카나리 배포와 롤백

### 프런트엔드와 백엔드를 함께 배포하는데도 왜 호환성 문제가 생길까요?

오전 9시에 어떤 페이지를 열었고, 10시에 프런트엔드와 백엔드를 함께 배포했습니다. 1분 뒤 이 페이지에서 조회 버튼을 눌렀다면, 어느 버전의 JavaScript 코드가 실행될까요?

![오전 9시에 열어 둔 페이지를 새로고침하지 않으면 10시 배포 후에도 여전히 name을 읽는데, 새 API는 displayName만 반환하므로 구 페이지에는 닉네임 없음이 표시된다](../images/oss/github/javaguide/full-stack/old-tab-new-api.webp)

조회에 쓰이는 JS가 9시에 이미 로드되었고 페이지를 새로고침하지 않았다면, 10시 01분에 실행되는 것은 여전히 구 코드입니다. 새 API는 `"Guide"`를 `displayName`에 담았는데 구 페이지는 `name`을 읽으므로, 결국 "닉네임 없음"(`"暂无昵称"`)으로 표시됩니다.

반대로 백엔드 서비스를 여러 인스턴스로 배포했고 카나리 배포가 진행 중이라 일부 인스턴스만 새 버전으로 업그레이드되었다고 해 봅시다. 새 페이지를 열었는데 요청이 아직 업그레이드되지 않은 인스턴스로 분배될 수 있습니다. 이때는 새 페이지가 구 API를 호출하게 됩니다.

아래 코드를 브라우저 콘솔에 복사해 실행해서, 신·구 페이지와 신·구 API를 둘씩 조합했을 때 어느 경우에 문제가 생기는지 확인해 보세요.

```js
const oldApi = { name: "Guide" };
const newApi = { displayName: "Guide" };

const oldPage = (user) => user.name ?? "暂无昵称";
const newPage = (user) => user.displayName ?? "暂无昵称";

console.table([
  { 页面: "旧版", 旧接口: oldPage(oldApi), 新接口: oldPage(newApi) },
  { 页面: "新版", 旧接口: newPage(oldApi), 新接口: newPage(newApi) },
]);
```

| 페이지 | 구 API | 신 API |
| ---- | -------- | -------- |
| 구 버전 | Guide | 닉네임 없음 |
| 신 버전 | 닉네임 없음 | Guide |

평소 연동 테스트에서는 수정 전에는 구 페이지가 구 API를 호출하는 경우를, 수정 후에는 신 페이지가 신 API를 호출하는 경우를 테스트합니다. 위 표와 대조해 보면, **문제가 생기기 쉬운 두 조합을 공교롭게도 모두 건너뛰게 됩니다.**

이번에는 두 `"Guide"`를 모두 `null`로 바꿔 보세요. 네 칸이 전부 "닉네임 없음"이 됩니다. 테스트에 쓴 사용자가 마침 닉네임을 입력하지 않았다면, 페이지만 봐서는 문제를 발견할 수 없습니다.

### 인터페이스 필드 이름을 바꿀 때, 프런트엔드와 백엔드 중 무엇을 먼저 배포해야 할까요?

요청과 응답은 나누어 생각할 수 있습니다.

**요청 필드 이름을 바꿀 때는** 먼저 백엔드가 `name`과 `displayName`을 모두 지원하게 합니다. 모든 인스턴스가 `displayName`을 지원하게 되면, 그때 프런트엔드가 이 이름을 쓰도록 바꿉니다.

이때 백엔드만 따로 롤백해야 한다면 어느 버전까지 되돌릴 수 있을까요? 이전 페이지와 새 페이지에서 각각 닉네임을 `Guide`로 바꾸고, 백엔드가 요청에서 이 닉네임을 읽을 수 있는지 살펴보겠습니다.

![이전 페이지는 name으로 닉네임을 제출하고, 새 페이지는 displayName으로 닉네임을 제출합니다. 백엔드가 이 두 필드 이름을 모두 지원해야만 두 가지 요청 모두에서 Guide를 읽을 수 있습니다](./images/spring-dto-compatibility/request-field-rollback.svg)

`name`만 인식하는 버전으로 롤백하면 이전 페이지는 문제가 없지만, 새 페이지가 보낸 닉네임은 읽을 수 없습니다. 그래서 새 페이지와 이전 페이지를 모두 쓰고 있는 동안에는, 롤백에 대비해 두 필드 이름을 모두 지원하는 버전을 남겨 두어야 합니다.

**응답 필드 이름을 바꿀 때는** 이전 클라이언트가 불필요한 필드를 무시할 수 있다고 가정하고, 먼저 백엔드가 새 이름과 이전 이름을 모두 반환하게 한 뒤 클라이언트를 점차 업그레이드하면 됩니다.

프런트엔드를 먼저 바꿔서 새 응답과 이전 응답을 모두 처리하게 하면 되지 않을까 하는 분도 계실 것입니다.

물론 가능합니다. 인터페이스는 반드시 닉네임을 반환하고, 닉네임은 `null`일 수 있다고 약속해 봅시다. 전환 기간에는 프런트엔드에서 응답을 읽는 부분을 한곳에서 통합 처리하면 됩니다.

```js
function getDisplayName(user) {
  if (Object.hasOwn(user, "displayName")) return user.displayName;
  if (Object.hasOwn(user, "name")) return user.name;
  throw new Error("인터페이스가 닉네임 필드를 반환하지 않았습니다");
}

console.log(getDisplayName({ name: "Guide" })); // Guide
console.log(getDisplayName({ displayName: null })); // null
```

이전 인터페이스, 두 필드를 모두 반환하는 인터페이스, 새 필드만 반환하는 인터페이스로 각각 시험해 보면 `getDisplayName`은 모두 닉네임을 가져옵니다.

**`user.displayName ?? user.name`처럼 바로 쓰면 안 될까요?** 응답이 `{"displayName":null}`이라면 콘솔에서 직접 실행해 보시기 바랍니다. 결과는 `undefined`입니다. 호출하는 쪽에서 필드가 없는 경우와 닉네임이 비어 있는 경우를 구분해야 한다면, 먼저 그 속성이 있는지부터 확인해야 합니다.

**프런트엔드가 두 가지 응답을 모두 읽을 수 있다면 백엔드는 이전 필드를 바로 삭제해도 될까요?** 다른 호출자도 살펴봐야 합니다. 브라우저에 이미 열려 있는 이전 페이지, 업그레이드하지 않은 앱, 다른 시스템이 아직 `name`을 쓰고 있을 수 있습니다.

### 이전 필드를 삭제해도 된다는 것은 어떻게 판단할까요?

요청 파라미터라면 서버에서 아직 `name`을 보내는 호출자가 어디인지 집계할 수 있습니다. 응답 필드라면 어떨까요? 일주일 치 접근 로그를 살펴봤더니 모두 `GET /api/users/1`을 요청하고 있었다면, 어떤 페이지가 아직 `name`을 읽고 있는지 알 수 있을까요?

이 요청 주소만으로는 알 수 없습니다. 클라이언트 버전, 각 호출자의 업그레이드 현황, 약속한 호환 기간, 롤백할 수 있는 버전을 종합해서 판단해야 합니다. 프런트엔드만 따로 `name`만 읽는 버전으로 롤백할 가능성이 남아 있다면, 백엔드는 계속 `name`을 반환해야 합니다.

반환하는 데이터 구조가 크게 바뀌는 것처럼 정말로 호환할 수 없는 변경이라면, 새 버전의 인터페이스를 별도로 제공하고 기존 버전도 한동안 유지하는 방법을 고려할 수 있습니다.

## 인터페이스가 하위 호환되는지 어떻게 검증할까요?

AI에게 `name`을 모두 `displayName`으로 바꿔 달라고 했다고 해 봅시다. AI가 프런트엔드 코드, 반환 객체, Mock 데이터, 테스트 케이스를 전부 고쳤습니다. 테스트가 모두 통과했다고 해서 이전 페이지가 여전히 동작한다고 말할 수 있을까요?

저는 **원래 이 인터페이스를 호출하던 코드와 테스트 케이스**도 함께 찾아 두기를 권합니다. 예를 들어 이전 릴리스 버전의 페이지로 수정된 인터페이스를 직접 호출해 보는 것입니다. 백엔드를 따로 롤백할 수 있다면, 새 페이지로 이전 인터페이스도 한번 호출해 봅니다.

Spring MVC를 예로 들면, 기존 테스트에서 `name`을 검증하던 줄은 남겨 두어야 합니다. 1번 사용자의 닉네임이 `Guide`라고 하면, 전환 기간의 인터페이스는 두 필드를 모두 반환해야 하므로 다음과 같이 검증할 수 있습니다.

```java
mvc.perform(get("/api/users/1"))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$.name").value("Guide"))
    .andExpect(jsonPath("$.displayName").value("Guide"));
```

이름을 그냥 바꾼 버전과 `@JsonAlias`만 추가한 버전 모두 상태 코드 단언은 통과했지만, 이전 필드를 검증하는 줄에서는 둘 다 `No value at JSON path "$.name"` 오류가 납니다.

**닉네임이 `null`일 수 있다면, `jsonPath("$.name").exists()`로 필드가 존재하는지 판단해도 될까요?**

`$.name` 같은 경로에 대해 Spring의 [`exists()`](<https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/test/web/servlet/result/JsonPathResultMatchers.html#exists()>)는 값이 `null`이 아닐 것까지 요구합니다. 테스트 데이터에서 1번 사용자의 닉네임을 `null`로 바꿨다면, `hasJsonPath()`로 속성의 존재 여부를 판단하고 그 값은 따로 단언하면 됩니다. 아래의 `nullValue()`는 Hamcrest의 `Matchers`에 있는 메서드입니다.

```java
mvc.perform(get("/api/users/1"))
    .andExpect(jsonPath("$.name").hasJsonPath())
    .andExpect(jsonPath("$.name").value(nullValue()));
```

작은 실험을 하나 해 보셔도 좋습니다. 반환 객체에서 `name()` 메서드를 지우고, AI가 작성한 테스트를 다시 실행해 보십시오. 브라우저에서 `user.name`을 실행하면 이미 원래의 값을 가져올 수 없습니다. 그런데도 테스트가 모두 통과한다면, 그 테스트가 검증하는 것이 인터페이스가 실제로 반환하는 JSON인지, 아니면 `user.displayName()`의 반환값만 확인한 것인지 살펴보시기 바랍니다.

<!-- @include: @article-footer.snippet.md -->
