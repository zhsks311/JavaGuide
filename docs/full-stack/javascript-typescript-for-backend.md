---
title: "백엔드 개발자가 알아야 할 JavaScript와 TypeScript 지식은 무엇일까요?"
description: 비동기 콜백, 일괄 요청, 얕은 복사와 클로저부터 TypeScript 타입 단언, 인터페이스 데이터 검증, 그리고 Omit을 썼는데도 내보내기 요청에 페이지네이션 파라미터가 남아 있는 이유까지 설명합니다.
category: 풀스택 개발 실전
tag:
  - JavaScript
  - TypeScript
  - AI 프로그래밍
  - 프론트엔드·백엔드 연동
head:
  - - meta
    - name: keywords
      content: 백엔드가 프론트엔드 배우기,JavaScript,TypeScript,비동기 요청,클로저,얕은 복사,Promise,async await,forEach 비동기,타입 단언,Omit,AI 프로그래밍
---

백엔드 개발자가 프론트엔드 코드를 읽을 때 자주 마주치는 **JavaScript와 TypeScript 문제 14가지**를 정리했습니다. 일괄 요청, 폼 편집, 주문 내보내기 같은 예제를 통해 비동기 호출, 객체 복사, 타입 검사에서 실수하기 쉬운 부분을 살펴보겠습니다.

Java Stream을 써 본 분이라면 `filter`가 익숙할 것입니다. JavaScript에서 아래 두 줄은 `async` 하나만 다른데, 결과가 같을까요?

```js
console.log([1, 2, 3].filter((n) => n > 1));
console.log([1, 2, 3].filter(async (n) => n > 1));
```

브라우저의 Console(콘솔)에서 실행해 보면, 첫 번째 줄은 `[2, 3]`을 출력하지만 두 번째 줄은 1까지 남겨 둡니다.

![filter 콜백에 async를 붙이면 1도 그대로 남는다](https://oss.javaguide.cn/github/javaguide/full-stack/console-async-filter.webp)

이 두 줄을 [TypeScript Playground](https://www.typescriptlang.org/play)에 넣고 strict 모드를 켜도 타입 검사를 그대로 통과합니다.

## 비동기 콜백과 일괄 요청

### filter 콜백에 async를 붙이면 왜 요소가 하나도 걸러지지 않을까요?

먼저 첫 번째 요소를 보겠습니다. 일반 화살표 함수 `(n) => n > 1`은 1을 받아 `false`를 반환합니다. 여기에 `async`를 붙이고 반환값을 확인해 보겠습니다.

```js
const check = async (n) => n > 1;
const result = check(1);

console.log(result instanceof Promise); // true
console.log(Boolean(result)); // true
result.then((value) => console.log(value)); // false
```

**`async` 함수를 호출하면 Promise가 반환됩니다.** Java의 `CompletableFuture`와 비슷해서, 이 객체를 받은 시점에는 비동기 작업이 아직 끝나지 않았을 수 있습니다.

`filter`는 콜백의 반환값을 보고 현재 요소를 남길지 결정합니다. Promise가 이행(fulfilled)되기를 기다려 주지 않습니다. 최종 결과가 `false`라고 해도 Promise 객체 자체를 불리언으로 바꾸면 `true`이므로, 3개 요소가 모두 남았습니다.

TypeScript가 왜 에러를 내지 않았는지는 `filter`의 타입 정의를 따라가 보면 알 수 있습니다. TypeScript 6.0.3의 일반 배열 `filter`를 예로 들면, 자주 쓰는 오버로드는 콜백이 `unknown`을 반환하는 것을 허용하며 반드시 `boolean`을 반환해야 한다고 요구하지 않습니다.

처음 코드는 `async`를 빼면 됩니다. 정말로 비동기 판단이 필요하다면, 먼저 `map`으로 비동기 함수를 호출하고 `Promise.all`로 모든 결과를 받은 뒤 `filter`로 걸러내면 됩니다.

```js
async function test() {
  const nums = [1, 2, 3];
  const check = async (n) => n > 1; // 비동기 판단을 시뮬레이션
  const flags = await Promise.all(nums.map(check));

  console.log(flags); // [false, true, true]
  console.log(nums.filter((n, i) => flags[i])); // [2, 3]
}

test();
```

![먼저 Promise.all로 불리언 값을 받고, 그다음 filter로 걸러낸다](./images/javascript-typescript-for-backend/async-filter.svg)

`Promise.all`이 반환하는 결과는 전달한 순서대로 정렬되며, 각 비동기 작업이 끝나는 순서와는 무관합니다. 그래서 `flags[i]`가 `nums[i]`와 정확히 대응합니다.

놓치기 쉬운 차이가 하나 더 있습니다. Java Stream의 `filter`와 `map`은 지연(lazy) 중간 연산입니다. JavaScript 배열의 `filter`와 `map`은 호출하는 즉시 실행되므로, 위 코드에서 `nums.map(check)`가 끝나면 `check`는 이미 3번 호출된 상태입니다.

### forEach 안에서 await를 썼는데 왜 비동기 작업이 끝나기를 기다리지 않을까요?

**`await`는 현재 비동기 함수의 실행만 일시 중지합니다.** `forEach`의 콜백 안에 쓰면, 그 콜백 한 번 안에서의 비동기 작업만 기다립니다.

아래에서는 두 콜백이 같은 Promise를 기다리게 하고, `resolve()`를 호출해야 계속 진행되도록 했습니다. `Promise.withResolvers()`를 지원하는 브라우저 콘솔에서 직접 실행해 보세요.

```js
async function test() {
  const { promise, resolve } = Promise.withResolvers();

  const result = [1, 2].forEach(async (n) => {
    await promise;
    console.log(n);
  });

  console.log(result);
  await result;
  console.log("실행 완료");
  resolve();
}

test();
```

출력 결과는 다음과 같습니다.

```text
undefined
실행 완료
1
2
```

`forEach`는 콜백을 두 번 호출하고, 각 콜백이 반환한 Promise는 무시하며, 자신은 `undefined`를 반환합니다. 그래서 `await result`는 `await undefined`와 같고, 두 콜백이 아직 기다리고 있는 상태에서 바깥에서는 "실행 완료"가 먼저 출력됩니다.

![forEach가 반환될 때 두 콜백은 아직 대기 중이다](./images/javascript-typescript-for-backend/foreach-await.svg)

`resolve()`를 주석 처리해도 "실행 완료"는 그대로 출력됩니다. 또 하나 주의할 점은, `forEach` 바깥을 `try...catch`로 감싸도 `async` 콜백이 반환한 Promise가 거부(rejected)될 때의 예외는 잡을 수 없다는 것입니다.

### for...of, Promise.all, Promise.allSettled는 어떻게 선택할까요?

API를 일괄 호출할 때는 먼저 여러 작업 사이에 선후 순서가 있는지 보고, 그다음 그중 하나가 실패하면 어떻게 처리할지 봅니다.

아래의 `disableUser(id)`는 Promise를 반환하며, 사용자 비활성화에 성공하면 이행되고 실패하면 거부됩니다.

| 요구 사항                                      | 작성 방식                                                                    |
| ---------------------------------------------- | ---------------------------------------------------------------------------- |
| 순서대로 실행하고, 한 번 실패하면 이후 호출 중단 | `for (const id of ids) { await disableUser(id); }`                           |
| 동시에 실행하고, 모두 성공하면 성공 안내        | `await Promise.all(ids.map((id) => disableUser(id)))`                        |
| 동시에 실행하고, 모든 작업이 끝난 뒤 결과를 각각 처리 | `const results = await Promise.allSettled(ids.map((id) => disableUser(id)))` |

`Promise.all`은 Promise 중 하나라도 거부되면 `await`가 예외를 던지고, 호출 측에서 `try...catch`로 잡을 수 있습니다. **이미 나간 다른 요청이 그 때문에 취소되지는 않습니다.** 일부 작업은 이미 성공했을 수 있으니, 재시도할 때 이 점을 고려해야 합니다.

`Promise.allSettled`는 각 호출의 결과를 모두 돌려줍니다. `results[i]`는 `ids[i]`에 대응하며, 상태가 `fulfilled`이면 `value`로 결과를, `rejected`이면 `reason`으로 실패 원인을 얻습니다.

**성공 횟수를 셀 때 `fulfilled`가 몇 개인지만 세면 될까요?**

요청 메서드를 어떻게 감쌌는지에 따라 다릅니다. `fetch`를 그대로 쓰면 HTTP 403 응답을 받아도 해당 Promise는 여전히 `fulfilled`일 수 있습니다. [403을 만나면 예외를 던지는 `requestJSON`](./frontend-backend-interaction-interview-questions.md#fetch-요청이-404나-500을-반환하면-catch로-들어가나요)으로 바꾸면 이번 결과는 `rejected`가 됩니다.

![fetch는 200과 403을 받아도 모두 fulfilled일 수 있고, 200만 ok가 true이다](./images/javascript-typescript-for-backend/settled-http-status.svg)

그림에는 `status`가 두 개 있습니다. `results[i].status`는 Promise의 상태이고, 응답을 받은 뒤의 `results[i].value.status`가 HTTP 상태 코드입니다. 두 요청 모두 응답을 받았지만 `response.ok`가 `true`인 것은 하나뿐입니다. 인터페이스에 비즈니스 상태 코드도 정의되어 있다면, 비즈니스 로직이 성공적으로 실행되었는지도 따로 판단해야 합니다.

또한 `Promise.all`과 `Promise.allSettled` 모두 요청의 동시 실행 수를 제한해 주지 않습니다. 한 번에 수천 명의 사용자를 비활성화해야 한다면, 먼저 백엔드에서 일괄 처리 API를 제공할 수 있는지 확인해 보시길 권합니다.

## 사용자 목록과 편집 폼

### 같은 사용자인데 왜 ID로 찾을 수 없을까요?

API가 반환한 `id`는 숫자 `1`인데, URL 쿼리 파라미터에서 가져온 값은 문자열 `"1"`입니다. `users.find((user) => user.id === id)`를 쓰면 이 사용자를 찾지 못합니다. `"1" === 1`의 결과가 `false`이기 때문입니다.

프론트엔드와 백엔드가 ID 타입을 통일할 것을 권장합니다. 특히 백엔드가 Java의 `Long`으로 ID를 저장한다면, 프론트엔드에서 받은 문자열을 함부로 숫자로 바꾸지 마세요.

```js
const ids = ["9007199254740992", "9007199254740993"];
console.log(Number(ids[0]) === Number(ids[1])); // true
```

서로 다른 두 ID가 변환 후에는 같아져 버렸습니다. 이렇게 [정밀도가 손실될 수 있는 Long 타입 ID](./frontend-backend-interaction-interview-questions.md#java의-long을-프론트엔드로-전달하면-왜-정밀도를-잃을-수-있나요)는 API에서 문자열로 반환하고, 프론트엔드에서도 문자열로 처리하는 것이 좋습니다. 프론트엔드가 JSON 숫자를 `Number`로 파싱한 뒤 다시 문자열로 바꾸면, 이미 손실된 정밀도는 되찾을 수 없습니다.

### 폼을 수정하고 아직 저장을 누르지 않았는데, 목록의 데이터까지 왜 같이 바뀔까요?

이런 문제를 만나면 먼저 편집 폼이 목록 데이터를 어떻게 복사했는지 살펴보세요. 아래 방식에서는 이름을 수정해도 원본 객체에 영향이 없지만, 도시를 수정하면 영향이 있습니다.

```js
const original = { name: "Guide", address: { city: "武汉" } };
const copy = { ...original };

copy.name = "JavaGuide";
copy.address.city = "长沙";

console.log(original.name); // Guide
console.log(original.address.city); // 长沙
console.log(copy === original); // false
console.log(copy.address === original.address); // true
```

`const`로 `copy`를 선언하는 것은 Java에서 `final`로 참조를 수식하는 것과 비슷해서, 객체의 속성은 여전히 수정할 수 있습니다. 마지막 두 줄을 보면, `===`로 두 객체를 비교할 때는 두 객체가 같은 객체인지를 판단합니다.

![얕은 복사 후 두 객체가 같은 address를 공유한다](./images/javascript-typescript-for-backend/shallow-copy.svg)

`{ ...original }`은 **얕은 복사**를 한 번 했을 뿐입니다. `copy`와 `original`은 각자 `name`을 갖지만, 두 `address`가 가리키는 것은 같은 객체입니다. 도시만 따로 수정하려면 `address`도 복사해 주면 됩니다.

```js
const original = { name: "Guide", address: { city: "武汉" } };
const copy = { ...original, address: { ...original.address } };

copy.address.city = "长沙";
console.log(original.address.city); // 武汉
```

배열도 마찬가지입니다. `[...users]`와 `users.map((user) => user)`는 모두 새 배열을 만들지만, 안에 있는 사용자 객체는 여전히 원래 객체입니다.

### 확인 창에는 1번, 2번 사용자가 있었는데 왜 3번이 제출되었을까요?

일괄 제출에서 확인 창을 여는 것과 "확인"을 누르는 것은 별개의 두 동작입니다. 아래 두 방식 중 하나는 제출 시점에 선택된 ID를 읽고, 다른 하나는 확인 창을 열 때 ID를 복사해 둡니다.

```js
let selected = ["1", "2"];

// 확인 창 열기
const getSelected = () => selected;
const ids = [...selected];

// 선택을 바꾼 뒤 "확인" 클릭
selected = ["3"];
console.log(getSelected()); // ["3"]
console.log(ids); // ["1", "2"]
```

![클로저는 현재 선택 항목을 읽고, 복사한 배열은 원래 선택 항목을 유지한다](../images/oss/github/javaguide/full-stack/closure-vs-snapshot.webp)

여기서 `getSelected`가 **클로저**를 사용합니다. 함수는 바깥의 `selected` 변수에 접근할 수 있고, 함수를 만들 때 그 값을 복사해 두지 않습니다. `getSelected()`를 호출하는 시점에는 이 변수가 이미 다른 배열을 가리키고 있습니다.

확인 창에 보여 준 사용자와 제출하는 사용자를 일치시키려면, 두 곳 모두 확인 창을 열 때 복사해 둔 `ids`를 사용해야 합니다. 여기서 `[...selected]`를 쓰는 이유는, `const ids = selected`라고 바로 쓰면 두 변수가 같은 배열을 가리켜서 `selected.push("3")`을 실행할 때 `ids`에도 3이 추가되기 때문입니다.

### null과 undefined는 어떻게 다를까요?

JSON 데이터를 제출할 때는 `undefined`와 `null`이 직렬화된 뒤 어떻게 달라지는지 주의해야 합니다.

```js
console.log(JSON.stringify({ nickname: undefined })); // '{}'
console.log(JSON.stringify({ nickname: null })); // '{"nickname":null}'
console.log(JSON.stringify([undefined, null])); // '[null,null]'
```

기본적으로 `JSON.stringify()`는 객체에서 값이 `undefined`인 속성을 무시하고, 값이 `null`인 속성은 유지합니다. 배열의 경우 값이 `undefined`인 요소는 `null`로 변환됩니다.

일부 수정 API는 `nickname`을 보내지 않으면 닉네임을 수정하지 않는다는 뜻으로, `null`을 보내면 닉네임을 비운다는 뜻으로 약속합니다. 이때 `nickname: nickname ?? null`처럼 쓰면 입력하지 않은 닉네임도 비워질 수 있습니다. 반대로 공용 요청 메서드가 `null`을 걸러내 버리면 [수정은 되는데 비우지는 못하는](./spring-dto-compatibility.md#필드가-null일-수-있는-것과-필드를-반환하지-않을-수-있는-것은-어떻게-다를까요) 문제가 생깁니다.

## 조회 조건과 API 반환값

### Boolean("false")의 결과가 왜 true일까요?

```js
const params = new URLSearchParams("enabled=false");
const enabled = params.get("enabled");

console.log(enabled); // "false"
console.log(Boolean(enabled)); // true
console.log(enabled === "true"); // false
```

`"false"`와 `"0"`은 모두 비어 있지 않은 문자열이라 불리언으로 바꾸면 `true`입니다. 파라미터 값이 `"true"`와 `"false"` 두 가지뿐이라고 약속했다면, `"true"`와 직접 비교하면 됩니다. 파라미터를 보내지 않는 것이 전체 조회를 뜻한다면, `params.get("enabled")`가 `null`을 반환하는 경우는 따로 처리해야 합니다.

### 분명히 `page: 1`이라고 썼는데 왜 여전히 3페이지가 조회될까요?

```js
const query = { keyword: "Java", page: 3, pageSize: 10 };

console.log({ ...query, page: 1 }); // { keyword: "Java", page: 1, pageSize: 10 }
console.log({ page: 1, ...query }); // { page: 3, keyword: "Java", pageSize: 10 }
```

이 두 줄은 모두 JavaScript의 **전개 구문**을 사용합니다. `...query`는 `query` 자신의 열거 가능한 속성을 새 객체로 복사합니다. **같은 이름의 속성이 있으면 뒤의 값이 앞의 값을 덮어씁니다.** 따라서 페이지 번호를 1로 초기화하려면 `page: 1`을 `...query` 뒤에 두어야 합니다.

### API가 반환한 total이 0인데 왜 페이지에는 10건이 표시될까요?

```js
const res = { data: { total: 0 } };

console.log(res.data?.total || 10); // 10
console.log(res.data?.total ?? 10); // 0
```

`?.`는 옵셔널 체이닝입니다. `res.data`가 `null`이나 `undefined`이면 `res.data?.total`은 `undefined`를 반환하지만, `res.data.total`에 직접 접근하면 에러가 납니다.

여기서 `total`의 값은 0입니다. `||`는 왼쪽 값을 불리언으로 바꿨을 때 `false`이면 오른쪽의 기본값을 사용하는데, `0`, `false`, 빈 문자열이 모두 이 조건에 해당합니다. `??`로 바꾸면 왼쪽 값이 `null`이나 `undefined`일 때만 기본값을 사용합니다.

![논리 OR과 널 병합 연산자의 0, false, 빈 문자열 처리](./images/javascript-typescript-for-backend/default-values.svg)

**필드에 기본값을 설정하기 전에, 그 필드가 빠질 수 있는지부터 따져 봐야 합니다.** 페이지네이션 API가 `total`을 반드시 반환하기로 약속했는데 프론트엔드가 `res.data?.total ?? 0`이라고 썼다면, 백엔드가 이 필드를 빠뜨려도 페이지에는 "총 0건"만 표시됩니다. 이런 경우에는 차라리 페이지에 데이터 로딩 이상을 알려 주는 편이 낫고, 그래야 연동 테스트 단계에서 문제를 발견할 수 있습니다.

### import 한 줄만 바꿨는데 왜 목록이 비었을까?

아래 `listUsers`는 프로젝트에서 래핑해 둔 요청 메서드를 사용합니다.

```js
import http from "./http.js";

export function listUsers(params) {
  return http.get("/api/users", { params });
}
```

여기서 첫 줄만 `import http from "axios"`로 바꿔도 호출하는 쪽이 받는 데이터 구조가 달라질 수 있습니다.

API가 `{"code":200,"data":{"records":[{"id":"42"}],"total":1}}`을 반환하는 경우를 예로 들어 보겠습니다. `const res = await listUsers(params)`를 실행한 뒤 사용자 목록을 꺼내는 방법은 어떤 인스턴스를 import했는지에 따라 달라집니다.

- `./http.js`가 export하는 Axios 인스턴스에는 응답 인터셉터가 설정되어 있어 `response.data.data`를 반환하며, `res.records`로 목록을 꺼냅니다.
- Axios 기본 인스턴스를 직접 import하면 기존 인터셉터를 사용할 수 없습니다. 응답 객체 전체를 받게 되므로 `res.data.data.records`로 목록을 꺼내야 합니다.

화면에 `res.records ?? []`라고 써 두었다면 에러조차 보이지 않습니다. 이런 문제를 만나면 먼저 `import`와 인터셉터를 확인해야 합니다. 테스트에서 [`listUsers`를 직접 Mock](./frontend-backend-interaction-interview-questions.md#프런트엔드-페이지와-mock-데이터를-모두-ai가-생성했다면-실제-api와-일치하는지-어떻게-판단할까) 처리하면 이 문제도 발견하지 못합니다.

## TypeScript는 어떤 문제를 검사할 수 있을까?

### `Promise<Page<User>>` 같은 표기는 어떻게 읽을까?

```ts
interface Page<T> {
  records: T[];
  total: number;
}

type User = { id: string; name: string; nickname?: string | null };

async function listUsers(): Promise<Page<User>> {
  return { records: [{ id: "1", name: "Guide" }], total: 1 };
}

async function test() {
  const page = await listUsers();
  console.log(page.total + 1); // 2
}

test();
```

![await listUsers()로 페이지 객체를 얻는 과정](https://oss.javaguide.cn/github/javaguide/full-stack/promise-page-user.webp)

`listUsers()`를 호출하면 Promise를 받습니다. 이 Promise가 성공한 뒤 `await`가 가져오는 것이 오른쪽의 페이지 객체이며, 타입은 `Page<User>`입니다. Java의 제네릭과 비슷하게, `Page<T>`의 `T`를 `User`로 바꾸면 `records`의 타입은 `User[]`가 됩니다.

`nickname?: string | null`에서 `?`는 이 속성을 생략할 수 있다는 뜻이고, `string | null`은 닉네임이 문자열일 수도 있고 `null`일 수도 있다는 뜻입니다. 위 레코드에는 `nickname`이 없으므로 읽으면 `undefined`가 나옵니다.

위 코드의 `total: 1`을 `total: "1"`로 바꾸면 TypeScript가 타입 오류를 검사해 냅니다. 반면 `return JSON.parse('{"records":[],"total":"1"}')`로 바꾸면 똑같이 문자열 타입의 `total`인데도 타입 검사는 통과하고, 출력 결과도 숫자 2에서 문자열 `"11"`로 바뀝니다. 왜 이런 일이 생길까요?

### any와 unknown은 무엇이 다를까?

TypeScript에서 `JSON.parse`의 반환 타입은 `any`입니다. `listUsers`에 반환 타입을 명시했더라도 TypeScript는 `any`를 `Page<User>`에 대입하는 것을 허용합니다. 이때 `page.total.toFixed(0)`을 호출하면 타입 검사는 통과하지만, 런타임에는 문자열에 `toFixed` 메서드가 없어서 에러가 발생합니다.

파싱한 데이터를 `unknown`으로 받으면 `data.total`을 바로 읽는 코드는 타입 검사를 통과하지 못합니다. AI가 제출한 코드를 볼 때는 이런 에러를 어떻게 처리했는지 눈여겨보시길 권합니다.

```ts
const data: unknown = JSON.parse('{"total":"10"}');
const page = data as { total: number };

console.log(typeof page.total); // "string"
console.log(page.total + 1); // "101"
```

타입 단언은 JavaScript로 컴파일될 때 제거됩니다. `as`는 TypeScript가 이 코드의 타입을 판단하는 방식을 바꿀 뿐, API 응답 데이터를 검증하지도 않고 문자열 `"10"`을 숫자 10으로 변환하지도 않습니다.

총 개수만 필요하다면 먼저 `total`의 타입을 검사하면 됩니다.

```ts
function getTotal(data: unknown): number {
  if (
    typeof data === "object" &&
    data !== null &&
    "total" in data &&
    typeof data.total === "number"
  ) {
    return data.total;
  }
  throw new Error("total 필드가 없거나 타입이 잘못되었습니다");
}

console.log(getTotal({ total: 10 }) + 1); // 11
// getTotal({ total: "10" }); // 예외 발생
```

여기서 `null`을 따로 제외해야 하는 이유는 `typeof null`의 결과도 `"object"`이고, `"total" in null`을 그대로 실행하면 에러가 발생하기 때문입니다.

이 판단들을 거치면 TypeScript는 `return data.total`의 `data.total`이 숫자임을 확정할 수 있습니다. 이 과정을 **타입 좁히기(type narrowing)**라고 합니다. 사용자 목록을 쓰려면 `records`가 배열인지, 안의 사용자 데이터가 약속된 형식에 맞는지도 검사해야 합니다. 프로젝트에 이미 만들어 둔 검증 메서드가 있다면 그대로 재사용하면 됩니다.

### Pick과 Omit으로 객체의 속성을 삭제할 수 있을까?

목록 조회에는 `keyword`, `page`, `pageSize`를 전달해야 하지만, 내보내기에는 `keyword`만 전달하면 됩니다. 아래 코드는 `Omit`으로 타입 정의에서 두 개의 페이징 필드를 제거했습니다.

```ts
type Query = {
  keyword: string;
  page: number;
  pageSize: number;
};

type ExportParams = Omit<Query, "page" | "pageSize">;

const query = { keyword: "Java", page: 3, pageSize: 10 };
const params: ExportParams = query;

console.log(JSON.stringify(params));
```

실제 출력 결과는 다음과 같습니다.

```text
{"keyword":"Java","page":3,"pageSize":10}
```

**`Pick`과 `Omit`이 다루는 것은 모두 타입이며, 런타임에는 어떤 속성도 삭제되지 않습니다.** `Pick<Query, "keyword">`로 바꿔도 얻는 타입은 마찬가지로 `{ keyword: string }`이고, 두 페이징 파라미터도 그대로 남아 있습니다.

`query`는 `ExportParams`가 요구하는 `keyword` 속성을 갖추고 있고 타입도 맞으므로 `params`에 대입할 수 있습니다. 대입한 뒤에도 두 변수는 같은 객체를 가리킵니다. `keyword`만 전달하려면 새 객체를 만들어 `const params: ExportParams = { keyword: query.keyword }`처럼 작성하면 됩니다.

![타입만 바꾸는 것과 새 객체를 만드는 것의 차이](../images/oss/github/javaguide/full-stack/pick-vs-new-object.webp)

관심 있는 분은 `query` 오른쪽의 객체 리터럴을 `const params: ExportParams`에 직접 대입해 보시기 바랍니다. 이번에는 TypeScript가 오히려 `page` 속성이 초과되었다고 알려 줍니다. 객체 리터럴을 직접 대입하면 초과 속성 검사가 동작하기 때문입니다.

내보내기 API에 직전 조회의 모든 필터 조건을 유지하고 페이징 파라미터만 빼야 한다면, 객체 구조 분해를 쓰는 편이 더 편합니다.

```js
const applied = { keyword: "Java", status: "paid", page: 2, pageSize: 10 };
const { page, pageSize, ...filters } = applied;

console.log(JSON.stringify(filters)); // {"keyword":"Java","status":"paid"}
```

등호 왼쪽에 쓴 `...filters`는 `page`와 `pageSize`를 꺼내고 남은 속성들을 새 객체로 모으겠다는 뜻입니다.

2페이지에서 "전체 내보내기"를 다시 한 번 클릭하고, [Network 패널의 요청 파라미터](./frontend-backend-interaction-interview-questions.md#전체-내보내기를-눌렀는데-왜-2페이지만-내보내졌을까)와 대조해 `page`와 `pageSize`가 모두 빠지고 `keyword=Java`와 `status=paid`는 남아 있는지 확인해 보시기 바랍니다.

<!-- @include: @article-footer.snippet.md -->
