---
title: 백엔드 개발자가 꼭 알아야 할 JavaScript와 TypeScript 핵심 지식
description: Java 개발자의 관점에서 JavaScript와 TypeScript의 핵심 지식을 소개합니다. 객체 구조 분해와 얕은 복사, 화살표 함수, 클로저, 배열 주요 메서드, Promise, async/await, 제네릭, 타입 좁히기를 설명하여 AI가 생성한 프론트엔드 코드를 읽고 검토할 수 있도록 돕습니다.
category: 풀스택 개발 실전
tag:
  - JavaScript
  - TypeScript
  - AI 프로그래밍
  - 프론트엔드·백엔드 연동
head:
  - - meta
    - name: keywords
      content: 백엔드 개발자 프론트엔드 학습,JavaScript 핵심 지식,TypeScript 입문,화살표 함수,클로저,Promise,async await,forEach 비동기,타입 좁히기,AI 프로그래밍
---

먼저 코드 두 줄을 보겠습니다. 각각 어떤 결과가 출력될 것 같으신가요?

```js
console.log([1, 2, 3].filter((n) => n > 1));
console.log([1, 2, 3].filter(async (n) => n > 1));
```

브라우저의 Console(콘솔)에서 직접 실행해 보셔도 좋습니다. 비교하기 쉽도록 바깥의 `console.log`는 뺐습니다.

![Console에서 일반 콜백은 2와 3만 남기고, 콜백에 async를 붙이면 1도 남음](https://oss.javaguide.cn/github/javaguide/full-stack/console-async-filter.webp)

첫 번째 줄의 결과는 `[2, 3]`이며, 여기에는 의문이 없을 겁니다. 두 번째 줄에는 `async`가 하나 더 붙었을 뿐인데, 1까지 남아 있습니다.

**TypeScript로 바꾸면 이 문제를 잡아낼 수 있을까요?** 이 두 줄을 `.ts` 파일에 넣고 엄격 모드(strict mode)를 켜도 타입 검사를 그대로 통과합니다. 이유는 뒤에서 Promise를 소개할 때 설명하겠습니다.

평소 Java를 주로 쓰고 가끔 AI의 도움으로 프론트엔드 페이지를 만들어야 한다면, 먼저 JavaScript와 TypeScript의 기초를 짚고 넘어가기를 권합니다. 눈에 익은 코드도 실제로 실행해 보면 예상과 꽤 다르게 동작하는 경우가 많습니다.

읽으면서 직접 실행해 보시길 권합니다. 뒤에 나오는 JavaScript 코드는 콘솔에서 나눠서 실행할 수 있고, TypeScript 코드는 [TypeScript Playground](https://www.typescriptlang.org/play)에서 실행할 수 있습니다.

## JavaScript 변수와 데이터 타입

### var, let, const는 어떻게 다른가요?

JavaScript에서는 `var`, `let`, `const`로 변수를 선언할 수 있습니다. 요즘 JavaScript 코드를 작성할 때는 ES6에서 도입된 `let`과 `const`를 주로 사용합니다.

- `var`로 선언한 변수에는 블록 스코프가 없습니다. 예를 들어 함수 내부의 `if` 블록 안에서 `var`로 변수를 선언하면, 그 함수 안에서는 `if` 블록을 벗어나서도 이 변수에 접근할 수 있습니다.
- `let`과 `const`로 선언한 변수는 모두 블록 스코프를 가집니다. 차이는 `let`으로 선언한 변수는 재할당할 수 있지만, `const`로 선언한 변수는 초기화한 뒤에는 재할당할 수 없다는 점입니다.

**`const`로 객체를 선언했다면, 그 객체의 속성을 수정할 수 있을까요?**

```js
const user = { name: "Guide" };
user.name = "JavaGuide";
console.log(user.name); // JavaGuide

// user = { name: "Java" }; // TypeError
```

수정할 수 있습니다. Java에서 [`final`로 참조 타입 변수를 수정(modify)하는 경우](../java/basis/java-keyword-summary.md)와 비슷합니다. `user`는 다른 객체를 가리키도록 바꿀 수 없지만, 가리키고 있는 객체의 속성은 여전히 수정할 수 있습니다.

저는 보통 `const`를 우선 쓰고, 재할당이 필요할 때만 `let`을 쓰기를 권합니다.

### JavaScript에는 어떤 데이터 타입이 있나요?

JavaScript에는 `string`, `number`, `bigint`, `boolean`, `undefined`, `symbol`, `null`의 7가지 기본 데이터 타입이 있습니다. 이를 제외하면 모두 객체(Object)이며, 배열과 함수도 객체에 속합니다.

Java와 달리 JavaScript는 동적 타입 언어입니다. 같은 변수에 앞에서는 문자열을 할당하고, 뒤에서는 숫자를 할당할 수 있습니다.

```js
let value = "123";
console.log(typeof value); // "string"
value = 123;
console.log(typeof value); // "number"
```

평소 쓰는 정수와 소수, 예를 들어 `10`과 `3.14`는 JavaScript에서 모두 `number` 타입입니다. Java의 `Long`이 프론트엔드로 전달될 때 정밀도가 손실될 수 있는 문제는 앞서 [프론트엔드·백엔드 연동 자주 나오는 면접 질문](./frontend-backend-interaction-interview-questions.md)에서 소개했으므로 여기서는 반복하지 않겠습니다.

`typeof`로 값의 타입을 판단할 수 있지만, 주의해야 할 결과가 몇 가지 있습니다.

```js
console.log(typeof null); // "object"
console.log(typeof []); // "object"
console.log(typeof (() => {})); // "function"
console.log(Array.isArray([])); // true
```

`typeof null`이 `"object"`를 반환하는 것은 JavaScript의 역사적 유산입니다. 값이 `null`인지 판단하려면 `value === null`을 쓰면 됩니다. 값이 배열인지 판단하려면 `Array.isArray()`를 쓰는 것을 권장합니다.

### `==`와 `===`는 어떻게 다른가요?

`==`는 서로 다른 타입의 값을 비교할 때 타입 변환을 수행할 수 있습니다. `===`는 엄격한 동등 연산자(strict equality operator)라고 하며, 타입이 다르면 곧바로 `false`를 반환합니다.

```js
console.log("1" == 1); // true
console.log("1" === 1); // false
console.log(null == undefined); // true
console.log(null === undefined); // false
```

실제 개발에서는 `===`와 `!==`를 우선 사용하기를 권합니다. 같은 ID인데 한 API는 숫자를, 다른 API는 문자열을 반환한다면 먼저 타입을 통일하는 편이 좋습니다.

**두 객체의 속성과 값이 모두 같을 때, `===`로 비교한 결과는 무엇일까요?**

```js
const a = { id: 1 };
const b = { id: 1 };
const c = a;

console.log(a === b); // false
console.log(a === c); // true
```

Java에서 `==`로 두 객체의 참조를 비교하는 것과 같이, 여기서도 두 변수가 같은 객체를 가리키는지를 비교합니다.

### 왜 Boolean("false")의 결과는 true인가요?

현재 페이지 URL에 `enabled=false`라는 쿼리 파라미터가 있고, 이것을 불리언 값으로 바꾸고 싶다고 해 보겠습니다.

```js
const params = new URLSearchParams("enabled=false");
const enabled = params.get("enabled");

console.log(enabled); // "false"
console.log(Boolean(enabled)); // true
console.log(enabled === "true"); // false
```

`"false"`는 비어 있지 않은 문자열이므로 불리언 값으로 변환하면 당연히 `true`가 됩니다. 마찬가지로 `Boolean("0")`의 결과도 `true`입니다.

파라미터 값이 문자열 `"true"`와 `"false"` 두 가지뿐이라고 약속했다면, `"true"`와 바로 비교하면 됩니다. 이 파라미터를 보내지 않으면 전체 조회를 뜻하는 경우라면, `params.get("enabled")`가 `null`을 반환하는 경우를 따로 처리하는 것도 잊지 마세요.

### null과 undefined는 어떻게 다른가요?

변수를 선언만 하고 값을 할당하지 않았거나, 객체에 존재하지 않는 속성에 접근하면 모두 `undefined`를 얻습니다. `null`은 보통 값이 비어 있음을 명시적으로 나타낼 때 씁니다.

백엔드 개발자에게는 눈여겨볼 차이가 하나 더 있습니다. **이 두 값을 객체에 넣고 JSON 문자열로 변환하면 결과가 같을까요?**

```js
console.log(JSON.stringify({ nickname: undefined })); // '{}'
console.log(JSON.stringify({ nickname: null })); // '{"nickname":null}'
console.log(JSON.stringify([undefined, null])); // '[null,null]'
```

기본적으로 [`JSON.stringify()`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify)는 객체에서 값이 `undefined`인 속성은 무시하고, 값이 `null`인 속성은 남겨 둡니다. 배열에서는 값이 `undefined`인 요소가 `null`로 변환됩니다.

개인 정보 수정 API가 `nickname`을 보내지 않으면 닉네임을 수정하지 않고, `null`을 보내면 닉네임을 비우기로 약속했다고 가정해 보겠습니다. AI가 이 필드에 기본값 `nickname: nickname ?? null`을 슬쩍 넣어 주면, 수정할 생각이 없던 닉네임이 비워질 수 있습니다.

### 옵셔널 체이닝(`?.`), `??`, `||`는 어디에 쓰나요?

프론트엔드 코드를 보다 보면 `res.data?.total ?? 0` 같은 표현을 자주 만나게 됩니다.

```js
const res = { data: { total: 0 } };

console.log(res.data?.total || 10); // 10
console.log(res.data?.total ?? 10); // 0
```

- `?.`는 **옵셔널 체이닝 연산자**입니다. `res.data`가 `null` 또는 `undefined`이면 `res.data?.total`의 결과는 `undefined`가 되며, `res.data.total`에 직접 접근하면 오류가 발생합니다.
- `||`는 **논리 OR 연산자**입니다. 왼쪽 값을 불리언으로 변환했을 때 `false`이면 오른쪽 값을 반환하고, 그렇지 않으면 왼쪽 값을 반환합니다.
- [`??`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing)는 **널 병합 연산자(nullish coalescing operator)**입니다. 왼쪽 값이 `null` 또는 `undefined`일 때만 오른쪽 값을 반환합니다.

`0`, `false`, 빈 문자열은 모두 유효한 값일 수 있습니다. 아래 `x`에 이 값들을 각각 넣어 보고, 두 표현의 결과가 어떻게 다른지 확인해 보세요.

![논리 OR은 0, false, 빈 문자열을 10으로 바꾸고, 널 병합은 이 세 값을 유지한다. null 또는 undefined일 때는 두 표현 모두 10을 반환한다](./images/javascript-typescript-for-backend/default-values.svg)

**그럼 모든 필드의 기본값을 `??`로 통일하면 되지 않을까요?**

그 필드가 비어 있어도 되는지에 따라 달라집니다. 페이지 나누기 API가 반드시 `total`을 반환하기로 약속했는데 백엔드가 이름을 `count`로 바꿨다고 해 보겠습니다. 프론트엔드가 `res.data?.total ?? 0`으로 작성해 두었다면 화면에는 조용히 "총 0건"이 표시됩니다. 이런 경우에는 차라리 화면에 데이터 로딩 오류를 띄워서 연동 단계에서 발견하게 하는 편이 낫습니다.

## 구조 분해 할당과 객체 복사

### 구조 분해 할당이란 무엇인가요?

객체에서 속성 두 개를 꺼내려면 비교적 일반적인 방법은 다음과 같습니다.

```js
const user = { id: "1", name: "Guide" };
const id = user.id;
const name = user.name;
```

ES6에서 도입된 **구조 분해 할당(Destructuring Assignment)**을 사용하면 뒤의 두 줄을 `const { id, name } = user;`로 줄일 수 있습니다.

객체 구조 분해는 속성 이름으로 값을 꺼내고, 배열 구조 분해는 위치로 값을 꺼냅니다.

```js
const { name: username, age = 18 } = { name: "Guide" };
console.log(username, age); // Guide 18

const [first, second] = ["Java", "Go", "Python"];
console.log(first, second); // Java Go
```

여기서 `name: username`은 `name` 속성의 값을 꺼내 변수 `username`에 할당한다는 뜻입니다. `age = 18`은 `age`에 기본값을 설정한다는 뜻입니다.

한 가지 주의할 점이 있습니다. [구조 분해 할당의 기본값](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/Destructuring)은 꺼낸 값이 `undefined`일 때만 적용됩니다. 백엔드가 `{"age":null}`을 반환했다면, 구조 분해로 얻은 `age`는 여전히 `null`입니다.

### 전개 구문의 점 세 개(`...`)는 어디에 쓰나요?

```js
const query = { keyword: "Java", page: 3, pageSize: 10 };

console.log({ ...query, page: 1 }); // { keyword: "Java", page: 1, pageSize: 10 }
console.log({ page: 1, ...query }); // { page: 3, keyword: "Java", pageSize: 10 }
```

`...query`에 쓰인 것은 JavaScript의 [전개 구문(Spread Syntax)](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/Spread_syntax)입니다. 여기서는 `query`가 자체적으로 가진 열거 가능한 속성을 새 객체로 복사했습니다. **이름이 같은 속성이 있으면 뒤의 값이 앞의 값을 덮어씁니다.**

필터 조건을 바꿀 때 분명히 `page: 1`이라고 썼는데도 백엔드로 전달되는 페이지 번호가 여전히 3이라면, `...query`가 어디에 놓여 있는지 살펴보세요.

같은 점 세 개라도 구조 분해 할당의 왼쪽에 놓이면 의미가 달라집니다.

```js
const { page, pageSize, ...filters } = {
  keyword: "Java",
  page: 3,
  pageSize: 10,
};

console.log(page, pageSize); // 3 10
console.log(filters); // { keyword: "Java" }
```

여기서 `...filters`는 **나머지 속성(rest properties)**이라고 하며, 남은 속성을 새 객체에 모아 줍니다. 조회 API에는 페이지 나누기가 필요하지만 내보내기 API에는 필터 조건만 필요하다면, 이렇게 페이지 나누기 파라미터를 떼어 낼 수 있습니다.

### 전개 구문은 깊은 복사인가요, 얕은 복사인가요?

얕은 복사입니다. 아래 예제를 보겠습니다.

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

똑같이 `copy`를 수정했는데, 왜 `original.name`은 그대로이고 `original.address.city`는 따라서 바뀌었을까요?

![얕은 복사 후 original과 copy는 각자 name을 가지지만 두 address는 같은 객체를 가리켜, 도시가 모두 武汉에서 长沙로 바뀜](./images/javascript-typescript-for-backend/shallow-copy.svg)

그림의 두 화살표를 따라가 보면, `copy`와 `original`은 각자 `name`을 가지고 있지만 두 `address`가 가리키는 것은 같은 객체입니다. `copy`의 도시만 따로 수정하고 싶다면 `address`도 한 벌 복사하면 됩니다.

```js
const original = { name: "Guide", address: { city: "武汉" } };
const copy = { ...original, address: { ...original.address } };

copy.address.city = "长沙";
console.log(original.address.city); // 武汉
```

배열도 마찬가지입니다. `const copy = [...users]`로 얻는 것은 새 배열이지만, 배열에 객체가 들어 있다면 두 배열에서 대응하는 요소는 여전히 같은 객체를 가리킵니다.

## 함수와 배열 주요 메서드

### 화살표 함수란 무엇인가요?

Java 8의 [Lambda 표현식](../java/new-features/java8-common-new-features.md)을 써 보셨다면 화살표 함수의 표기법이 낯설지 않을 겁니다. Java에서는 `->`를, JavaScript에서는 `=>`를 씁니다.

```js
function add(a, b) {
  return a + b;
}

const sum = (a, b) => a + b;

console.log(add(1, 2)); // 3
console.log(sum(1, 2)); // 3
```

화살표 뒤에 표현식을 바로 쓰면 그 표현식의 값이 함수의 반환값이 됩니다. 중괄호로 함수 본문을 감쌌다면 `return`으로 결과를 명시적으로 반환해야 합니다.

**객체를 바로 반환하고 싶다면 어떻게 할까요?**

```js
const getUser = (id) => ({ id: id });
console.log(getUser("1")); // { id: "1" }
```

이 객체를 그냥 반환할 때, 바깥의 소괄호는 생략해도 될까요? 안 됩니다. `(id) => { id: id }`라고 쓰면 중괄호는 함수 본문으로 해석되고 `id:`는 문장 레이블로 해석되어, 함수는 결국 `undefined`를 반환합니다. 속성 이름과 변수 이름이 같을 때는 `({ id: id })`를 `({ id })`로 줄여 쓸 수도 있습니다.

또한 [화살표 함수](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Functions/Arrow_functions)에는 자신만의 `this`가 없으며, 사용된 `this`는 바깥 스코프에서 가져옵니다. 일반 함수의 `this`는 호출 방식에 따라 달라집니다.

### map, filter, forEach는 어떻게 다릅니까?

JavaScript에서는 함수를 다른 함수의 인자로 전달할 수 있습니다. 흔히 말하는 **콜백 함수(Callback)**가 바로 이렇게 넘겨져서 상대 쪽에서 호출하는 함수입니다.

예를 들어 활성화된 모든 사용자의 ID를 얻고 싶다면 다음과 같이 작성할 수 있습니다.

```js
const users = [
  { id: "1", enabled: true },
  { id: "2", enabled: false },
  { id: "3", enabled: true },
];

const ids = users.filter((user) => user.enabled).map((user) => user.id);
console.log(ids); // ["1", "3"]
```

`(user) => user.enabled`와 `(user) => user.id`가 바로 두 개의 콜백 함수입니다. 앞의 것은 `filter`에게 어떤 요소를 남길지 알려 주고, 뒤의 것은 `map`에게 각 요소를 어떻게 변환할지 알려 줍니다.

JavaScript 배열에는 이와 비슷한 메서드가 많이 있습니다. 여기서 간단히 정리해 보겠습니다.

| 메서드    | 역할                           | 반환값                                   |
| --------- | ------------------------------ | ---------------------------------------- |
| `filter`  | 조건을 만족하는 요소를 걸러냄  | 새 배열                                  |
| `map`     | 요소를 변환함                  | 새 배열                                  |
| `forEach` | 요소를 순회하며 콜백을 실행함  | `undefined`                              |
| `find`    | 조건을 만족하는 첫 번째 요소를 찾음 | 해당 요소, 찾지 못하면 `undefined`  |
| `some`    | 조건을 만족하는 요소가 하나 이상 있는지 | 불리언 값                       |
| `every`   | 모든 요소가 조건을 만족하는지  | 불리언 값                                |

Java Stream을 써 보신 분은 주의하세요. Java Stream의 `filter`와 `map`은 중간 연산이며 지연 평가(lazy)됩니다. JavaScript 배열의 이 두 메서드는 호출하는 즉시 실행되고, 각각 새 배열을 반환합니다.

**`map`이 새 배열을 반환했다면, 원래 배열 안의 객체는 반드시 그대로일까요?**

```js
const users = [{ name: "Guide" }];
const result = users.map((user) => {
  user.name = "JavaGuide";
  return user;
});

console.log(result === users); // false
console.log(users[0].name); // JavaGuide
```

`map`의 콜백 함수 안에서 원래의 객체를 직접 수정했습니다. 원래 데이터를 보존하고 싶다면 `users.map((user) => ({ ...user, name: "JavaGuide" }))`처럼 작성하면 됩니다.

### 클로저란 무엇입니까?

함수와 그 함수가 접근할 수 있는 외부 렉시컬 환경(lexical environment)이 함께 묶인 것을 [클로저(Closure)](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Closures)라고 합니다.

정의만 봐서는 이해하기 쉽지 않으니 간단한 예를 들어 보겠습니다.

```js
function createCounter() {
  let count = 0;
  return () => ++count;
}

const counter1 = createCounter();
const counter2 = createCounter();

console.log(counter1()); // 1
console.log(counter1()); // 2
console.log(counter2()); // 1
```

`createCounter()`의 실행이 끝난 뒤에도, 반환된 화살표 함수는 여전히 `count`에 접근해 값을 바꿀 수 있습니다. `createCounter()`를 호출할 때마다 새로운 지역 변수 `count`가 만들어지므로 두 카운터는 서로 영향을 주지 않습니다.

**함수가 만들어질 때, 사용하는 외부 변수의 값을 복사해 두는 걸까요?**

```js
let selected = ["1", "2"];
const getSelected = () => selected;

selected = ["3"];
console.log(getSelected()); // ["3"]
```

예를 들어 확인 창을 열었을 때는 1번과 2번 사용자가 선택되어 있었는데, '확인'을 누르기 전에 3번 사용자로 바꿔 선택했다고 해 봅시다. 확인 창을 열 때 `const ids = [...selected]`를 실행해 두고, 제출 시점의 `getSelected()` 값과 `ids`의 값을 비교해 보겠습니다.

![확인 창을 열 때는 1과 2가 선택되어 있었고 이후 3으로 바꿔 선택했습니다. 제출 시 selected를 읽으면 3이 나오고, 열 때 복사해 둔 ids는 여전히 1과 2입니다](../images/oss/github/javaguide/full-stack/closure-vs-snapshot.webp)

`getSelected()`를 호출하면 `selected`의 현재 값을 읽기 때문에 3번 사용자의 ID만 제출됩니다. 제출하는 ID가 확인 창에 표시된 것과 일치해야 한다면, 표시와 제출 모두 확인 창을 열 때 복사해 둔 `ids`를 사용하면 됩니다.

## JavaScript 비동기 프로그래밍

### Promise란 무엇입니까?

Java의 [`CompletableFuture`](../java/concurrent/completablefuture-intro.md)를 접해 보셨다면 Promise를 이해하기가 훨씬 쉽습니다. 둘 다 비동기 작업의 결과를 나타내는 데 쓰입니다. 이 객체를 손에 넣은 시점에는 비동기 작업이 아직 끝나지 않았을 수 있습니다.

JavaScript의 [Promise](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise)에는 3가지 상태가 있습니다.

- `pending`(대기)은 결과를 기다리는 중이라는 뜻입니다.
- `fulfilled`(이행)는 이미 결과가 나와서 해당 값을 얻을 수 있다는 뜻입니다.
- `rejected`(거부)는 거부된 이유를 얻을 수 있다는 뜻입니다. 예를 들어 던져진 예외가 있습니다.

Promise가 `pending`에서 `fulfilled` 또는 `rejected`로 바뀌고 나면 상태는 더 이상 변하지 않습니다.

```js
const p = Promise.resolve(1);

p.then((n) => n + 1)
  .then((n) => console.log(n))
  .catch((error) => console.error(error));

console.log("JavaGuide");
```

출력 결과는 다음과 같습니다.

```text
JavaGuide
2
```

`Promise.resolve(1)`은 이미 `fulfilled` 상태인 Promise를 반환합니다. `then` 메서드를 호출하면 결과를 받은 뒤에 할 일을 지정할 수 있고, `catch` 메서드로는 예외를 처리할 수 있습니다.

**왜 `then` 메서드를 연속으로 두 번 호출할 수 있을까요?** `then` 메서드도 새로운 Promise를 반환하기 때문입니다. 첫 번째 콜백이 `n + 1`을 반환했으므로 두 번째 콜백이 받는 값은 2입니다. 만약 첫 번째 콜백에서 예외가 던져졌다면, 두 번째 `then`에서 결과를 출력하는 콜백은 실행되지 않고 예외는 뒤따르는 `catch`로 전달됩니다.

그런데 왜 `JavaGuide`가 먼저 출력되었을까요? Promise에 이미 결과가 있더라도 `then`의 콜백은 마이크로태스크(Microtask)로 등록되어, 현재 동기 코드의 실행이 끝난 뒤에 실행되기 때문입니다.

### async와 await는 어디에 쓰입니까?

`async`와 `await`를 이용하면 동기 코드를 쓰는 것과 비슷한 방식으로 비동기 코드를 작성할 수 있습니다.

```js
async function getValue() {
  return 1;
}

const result = getValue();
console.log(result instanceof Promise); // true
result.then((value) => console.log(value)); // 1
```

분명 1을 반환했는데, `getValue()`를 호출해서 얻은 것은 왜 Promise일까요?

**`async` 함수를 호출하면 반환되는 것은 항상 Promise입니다.** 함수가 일반 값을 정상적으로 반환하면 그 값이 Promise가 이행되는 결과가 됩니다. 함수 내부에서 예외가 던져졌는데 잡히지 않으면 반환된 Promise는 거부됩니다.

Promise가 이행된 결과를 얻고 싶다면 `await`를 사용할 수도 있습니다. 아래 코드의 출력 순서를 한번 생각해 보세요.

```js
async function test() {
  console.log(1);
  const value = await Promise.resolve(2);
  console.log(value);
}

test();
console.log(3);
```

결과는 `1, 3, 2`입니다.

`test()`를 호출하면 먼저 `console.log(1)`이 실행됩니다. [`await`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/await)에 도달하면 `test` 함수는 실행을 일시 중지하고, 바깥의 `console.log(3)`은 그대로 실행됩니다. 이후 `test`가 다시 실행될 차례가 되면 2를 출력합니다.

**`await`가 일시 중지하는 것은 현재 비동기 함수의 실행**이며, 브라우저 메인 스레드는 계속해서 다른 일을 할 수 있습니다. 기다리던 Promise가 거부되면 `await`는 예외를 던지고, 우리는 `try...catch`로 이를 잡을 수 있습니다.

### filter의 콜백에 async를 붙였더니 왜 요소가 하나도 걸러지지 않습니까?

```js
const nums = [1, 2, 3];
console.log(nums.filter(async (n) => n > 1)); // [1, 2, 3]
```

첫 번째 요소 1을 보면 `1 > 1`의 결과는 `false`입니다. 하지만 `async`를 붙이면 콜백 함수가 [`filter`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Array/filter)에 돌려주는 것은 Promise 객체입니다.

```js
console.log(Boolean(false)); // false
console.log(Boolean(Promise.resolve(false))); // true
```

`filter`는 콜백 함수 반환값의 참/거짓에 따라 현재 요소를 남길지 결정합니다. **Promise 객체를 불리언으로 변환한 결과는 `true`**이므로 3개의 요소가 모두 남았습니다.

위 예제는 `async`를 빼면 해결됩니다. 그렇다면 판단 조건을 정말로 비동기로 얻어야 한다면 어떻게 할까요? 먼저 각 요소에 대한 판단 결과를 얻은 다음 걸러내면 됩니다.

```js
async function test() {
  const nums = [1, 2, 3];
  const check = async (n) => n > 1; // 비동기 판단을 모사
  const flags = await Promise.all(nums.map(check));

  console.log(flags); // [false, true, true]
  console.log(nums.filter((n, i) => flags[i])); // [2, 3]
}

test();
```

두 가지 방식을 나란히 놓고 보면, 차이는 `filter`의 콜백 함수가 무엇을 반환하느냐에 있습니다.

![비동기 콜백을 filter에 그대로 넘기면 모든 요소가 남고, Promise.all로 불리언 값을 먼저 얻은 뒤 걸러내야 1이 제외됩니다](./images/javascript-typescript-for-backend/async-filter.svg)

첫 번째 요소 1을 보면, 위쪽 콜백은 Promise 객체를 반환했고 아래쪽 콜백이 반환한 것은 `flags[0]`, 즉 `false`입니다. 여기서 `Promise.all`이 돌려주는 결과는 전달한 Promise의 순서와 일치합니다. 마지막 것이 가장 먼저 실행을 마치더라도 `flags[0]`은 여전히 `nums[0]`에 대응합니다.

TypeScript가 왜 오류를 내지 않았는지는 편집기에서 `filter`의 타입 정의로 들어가 확인해 보시기 바랍니다. TypeScript 6.0.3의 일반 배열 `filter`를 예로 들면, 흔히 쓰이는 이 오버로드는 콜백이 `unknown`을 반환하는 것을 허용하며 반드시 `boolean`을 반환하도록 요구하지 않습니다.

### forEach 안에서 await를 썼는데 왜 비동기 작업이 끝나기를 기다리지 않습니까?

```js
async function test() {
  const { promise, resolve } = Promise.withResolvers();

  const result = [1, 2].forEach(async (n) => {
    await promise;
    console.log(n);
  });

  console.log(result);
  await result;
  console.log("执行完毕");
  resolve();
}

test();
```

여기서는 [`Promise.withResolvers()`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers)로 Promise를 하나 만들었습니다. `resolve()`를 호출해야 두 콜백이 계속 진행될 수 있습니다.

이 메서드를 지원하는 브라우저의 콘솔에서 위 코드를 실행하면 결과는 다음과 같습니다.

```text
undefined
执行完毕
1
2
```

만약 `await result`가 정말로 두 콜백이 모두 끝나기를 기다려 준다면, 마지막 줄의 `resolve()`는 실행될 기회가 있을까요?

[`forEach`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Array/forEach)는 콜백 함수를 두 번 호출하고, 호출할 때마다 Promise가 하나씩 반환됩니다. 하지만 `forEach`는 콜백 함수의 반환값을 무시하며, 자기 자신이 반환하는 것은 `undefined`입니다. 즉 바깥의 `await result`는 `await undefined`와 같습니다.

![test가 "执行完毕"를 출력할 때 forEach의 두 콜백은 아직 같은 Promise를 기다리고 있습니다. resolve()를 호출한 뒤에야 두 콜백이 차례로 1과 2를 출력합니다](./images/javascript-typescript-for-backend/foreach-await.svg)

`test` 안의 `resolve()`를 주석 처리하고 다시 실행해 보세요. "执行完毕"는 그대로 출력되지만, 두 콜백은 모두 `await promise` 줄에서 멈춰 있게 되어 1과 2는 출력되지 않습니다.

같은 이치로, `forEach` 바깥을 `try...catch`로 감싸도 `async` 콜백에서 던져져 Promise가 거부된 예외는 잡을 수 없습니다.

### for...of, Promise.all, Promise.allSettled는 어떻게 선택합니까?

`getUser(id)`가 사용자 ID로 사용자 정보를 가져오는 비동기 함수라고 가정하겠습니다.

이전 조회가 끝난 뒤에 다음 조회를 해야 한다면 `for...of`와 `await`를 함께 사용할 수 있습니다.

```js
async function getUsers(ids, getUser) {
  const users = [];
  for (const id of ids) {
    users.push(await getUser(id));
  }
  return users;
}
```

여러 조회 사이에 의존 관계가 없어서 동시에 실행하고 싶다면 `Promise.all`을 쓰면 됩니다.

```js
async function getUsers(ids, getUser) {
  const tasks = ids.map((id) => getUser(id));
  return Promise.all(tasks);
}
```

주의할 점은 `map`을 실행하는 시점에 이미 `getUser`가 호출된다는 것입니다. `Promise.all(tasks)`를 `await tasks`로 바꾸면 안 됩니다. `tasks`는 평범한 배열이어서 `await`가 안에 든 Promise를 하나씩 기다려 주지 않습니다.

**조회 중 하나가 실패하면 나머지 조회는 취소됩니까?**

취소되지 않습니다. 그중 하나의 Promise라도 거부되면 [`Promise.all`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)이 반환한 Promise는 거부됩니다. 이미 전송된 다른 요청들은 계속 실행될 수 있습니다.

각 호출의 결과를 모두 알고 싶다면 [`Promise.allSettled`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled)를 사용할 수 있습니다. 모든 Promise에 결과가 나오기를 기다렸다가 한꺼번에 처리합니다. 각 항목에는 `status` 속성이 있는데, 상태가 `fulfilled`이면 `value`로 결과를 얻고, `rejected`이면 `reason`으로 실패 원인을 얻습니다.

**`Promise.allSettled`로 요청 성공 횟수를 세려면, `fulfilled`가 몇 개인지만 세면 될까요?**

먼저 프로젝트에서 요청 메서드를 어떻게 감싸 두었는지 살펴봐야 합니다. `fetch`의 결과를 그대로 반환한다면, HTTP 403 응답을 받더라도 해당 Promise는 여전히 `fulfilled`일 수 있습니다.

아래에서는 3개의 Promise로 HTTP 응답을 두 번 받고 요청 시간 초과가 한 번 난 상황을 모사합니다. 네트워크 요청은 보내지 않습니다.

```js
async function test() {
  const results = await Promise.allSettled([
    Promise.resolve(new Response(null, { status: 200 })),
    Promise.resolve(new Response(null, { status: 403 })),
    Promise.reject(new Error("请求超时")),
  ]);

  const received = results.filter((r) => r.status === "fulfilled");
  console.log(received.length); // 2
  console.log(received.map((r) => r.value.status)); // [200, 403]
  console.log(received.filter((r) => r.value.ok).length); // 1
}

test();
```

여기에는 이름이 같은 `status`가 두 개 있습니다. 바깥의 `r.status`는 Promise의 상태이고, 안쪽의 `r.value.status`가 HTTP 상태 코드입니다. 응답은 두 번 받았지만 HTTP 상태 코드가 200~299 사이인 것은 한 번뿐입니다. 만약 API에 비즈니스 상태 코드까지 정의되어 있다면, 비즈니스 로직이 성공적으로 실행되었는지도 따로 판단해야 합니다.

그리고 `Promise.all`과 `Promise.allSettled`는 둘 다 요청의 동시 실행 수를 제한해 주지 않습니다. 한 번에 수천 명의 사용자를 조회해야 한다면, 먼저 백엔드에서 일괄 조회 API를 제공할 수 있는지 확인해 보시길 권합니다.

## TypeScript 핵심 지식

### TypeScript와 JavaScript는 어떤 관계인가요?

TypeScript(줄여서 TS)는 JavaScript를 기반으로 정적 타입 검사를 추가한 언어입니다. 예를 들어 아래 함수는 두 수의 합을 계산합니다.

```ts
function add(a: number, b: number): number {
  return a + b;
}

console.log(add(1, 2)); // 3
// console.log(add(1, "2")); // 타입 검사 통과 못 함
```

매개변수 뒤의 `: number`는 매개변수의 타입을 지정하고, 오른쪽 괄호 뒤의 `: number`는 반환값의 타입을 지정합니다. 이 타입 어노테이션을 빼고 JavaScript로 바꾸면, `add(1, "2")`를 호출했을 때 문자열 `"12"`를 얻게 됩니다.

**TypeScript에서 변수는 모두 타입을 명시적으로 지정해야 하나요?** 그렇지 않습니다. 많은 경우 TypeScript가 문맥을 보고 타입을 추론할 수 있습니다. 예를 들어 `let count = 0`이라고 쓰면 TypeScript는 `count`가 `number` 타입이라고 추론합니다. 이어서 `count = "1"`이라고 쓰면 타입 검사에서 오류가 발생합니다.

### interface와 type은 어떻게 다른가요?

Java에서는 `interface`로 인터페이스를 정의하는데, TypeScript에도 `interface`라는 키워드가 있습니다. 프런트엔드 프로젝트에서는 객체에 어떤 속성이 있고 각 속성이 어떤 타입인지 설명할 때 자주 사용합니다.

```ts
interface User {
  id: string;
  name: string;
  nickname?: string | null;
}

const user: User = { id: "1", name: "Guide" };
console.log(user.nickname); // undefined
```

여기에는 설명이 필요한 기호가 두 개 있습니다.

- `?`는 이 속성이 선택 사항(optional)이라는 뜻입니다. `User` 객체를 만들 때 `nickname`을 제공하지 않아도 됩니다.
- `|`는 유니온 타입(Union Type)을 나타냅니다. `string | null`은 값이 문자열일 수도 있고 `null`일 수도 있다는 뜻입니다.

`strictNullChecks`(엄격한 null 검사)를 켜면 TypeScript는 `user.nickname`의 타입을 `string | null | undefined`로 추론합니다. 위 예제에서는 닉네임을 넘기지 않았으므로 실제로 읽히는 값은 `undefined`입니다.

위의 `User`는 `type`으로도 정의할 수 있습니다.

```ts
type User = {
  id: string;
  name: string;
  nickname?: string | null;
};
```

`type`은 타입 별칭(type alias)을 정의하는 데 쓰입니다. 객체 타입뿐 아니라 유니온 타입 등에도 별칭을 붙일 수 있습니다. 예: `type Status = "pending" | "success" | "error"`. `interface`는 같은 이름의 인터페이스를 선언하면 하나로 합쳐지는 선언 병합(declaration merging)을 지원하지만, `type`으로 정의한 타입 별칭은 같은 이름으로 중복 선언할 수 없습니다.

단순히 API가 반환하는 객체를 설명하는 용도라면 두 방식 모두 괜찮습니다. 프로젝트에 이미 있는 작성 방식과 맞추면 됩니다.

### `Promise<Page<User>>` 같은 표기는 어떻게 읽나요?

Java [제네릭](../java/basis/generics-and-wildcards.md)을 써 보셨다면 아래 코드는 쉽게 이해하실 수 있을 겁니다.

```ts
interface Page<T> {
  records: T[];
  total: number;
}

type User = { id: string; name: string };

async function listUsers(): Promise<Page<User>> {
  return { records: [{ id: "1", name: "Guide" }], total: 1 };
}

async function test() {
  const page = await listUsers();
  console.log(page.total + 1); // 2
}

test();
```

먼저 `await` 앞뒤에서 각각 무엇을 얻는지 살펴보겠습니다.

![listUsers()는 Promise를 반환하고, 성공하면 await로 페이지 객체를 얻습니다. records에는 이름이 Guide인 사용자가 하나 있고 total은 1입니다](https://oss.javaguide.cn/github/javaguide/full-stack/promise-page-user.webp)

`listUsers()`를 호출하면 Promise를 얻고, 이것이 성공한 뒤에 `await`가 돌려주는 것이 오른쪽의 페이지 객체이며 타입은 `Page<User>`입니다.

`Page<T>`의 `T`를 `User`로 바꾸면 `records`의 타입은 `User[]`가 되고, `Array<User>`라고 써도 됩니다. 그래서 위 예제에서 `page.records[0].name`으로 얻는 값은 `"Guide"`입니다.

**반환값 타입이 있으면 TypeScript가 백엔드가 반환한 JSON 데이터도 검사해 줄까요?**

위 코드의 `total: 1`을 `total: "1"`로 바꾸면 TypeScript가 타입 오류를 잡아냅니다. 그런데 `return JSON.parse('{"records":[],"total":"1"}')`로 바꾸면, 똑같이 문자열 타입의 `total`인데도 타입 검사를 통과하고, 출력 결과도 숫자 2에서 문자열 `"11"`로 바뀝니다. 이건 왜 그럴까요?

### any와 unknown은 어떻게 다른가요?

TypeScript에서 `JSON.parse`의 반환 타입은 `any`입니다. 변수의 타입이 `any`이면 아예 존재하지 않는 속성에 접근하거나 존재하지 않는 메서드를 호출해도 타입 검사를 통과합니다.

```ts
const data: any = JSON.parse('{"total":"10"}');
console.log(data.total + 1); // "101"
```

`unknown`도 `any`처럼 어떤 타입의 값이든 받을 수 있습니다. 다만 `unknown` 타입 변수의 속성에 바로 접근하면 TypeScript가 오류를 냅니다. 먼저 타입을 판별해야 합니다.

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

`typeof data === "object"`를 판별했는데 왜 뒤에 `data !== null`을 또 붙일까요? 앞에서 언급했듯이 `typeof null`의 결과도 `"object"`이기 때문입니다.

**그냥 AI한테 `as` 타입 단언을 붙이라고 하면 되는 것 아닌가요?**

```ts
const data: unknown = JSON.parse('{"total":"10"}');
const page = data as { total: number };

console.log(typeof page.total); // "string"
console.log(page.total + 1); // "101"
```

[타입 단언](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions)은 JavaScript로 컴파일될 때 제거됩니다. `as`는 TypeScript가 이 코드의 타입을 판단하는 방식을 바꿀 뿐, API가 반환한 데이터를 검증하지도 않고 문자열 `"10"`을 숫자 10으로 변환해 주지도 않습니다.

실제 개발에서 프로젝트의 공통 요청 메서드에서 이미 응답 데이터 검증을 일괄 처리하고 있다면, 그것을 그대로 재사용하면 됩니다.

### 타입 좁히기(Narrowing)란 무엇인가요?

`typeof`, `in` 등으로 판별하면 TypeScript가 변수의 타입 범위를 좁힐 수 있는데, 이 과정을 [타입 좁히기(Narrowing)](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)라고 합니다.

앞에서 본 `unknown` 외에, 유니온 타입 예제도 하나 살펴보겠습니다.

```ts
type Result =
  | { success: true; data: string }
  | { success: false; message: string };

function printResult(result: Result) {
  if (result.success) {
    console.log(result.data);
  } else {
    console.log(result.message);
  }
}

printResult({ success: true, data: "JavaGuide" }); // JavaGuide
printResult({ success: false, message: "조회 실패" }); // 조회 실패
```

여기 쓰인 `true`와 `false`는 그 자체로 타입이 될 수 있다는 점에 주목하세요. `success: true`는 이 속성의 값이 `true`만 될 수 있다는 뜻입니다.

만약 `console.log(result.data)`를 `if` 앞으로 옮기면 TypeScript가 오류를 냅니다. 조회에 실패한 경우에는 `result`에 `data` 속성이 아예 없기 때문입니다. `if` 분기에 들어가면 TypeScript가 `success` 값을 근거로 `result`에 반드시 `data` 속성이 있다고 확정할 수 있습니다.

### Pick과 Omit으로 객체의 속성을 삭제할 수 있나요?

목록 조회에는 `keyword`, `page`, `pageSize`를 넘겨야 하고, 내보내기(export)에는 `keyword`만 넘기면 된다고 가정해 봅시다. AI에게 내보내기 때의 페이징 매개변수를 제거해 달라고 했더니 아래 코드를 내놓았습니다.

```ts
type Query = {
  keyword: string;
  page: number;
  pageSize: number;
};

type ExportParams = Pick<Query, "keyword">;

const query = { keyword: "Java", page: 3, pageSize: 10 };
const params: ExportParams = query;

console.log(JSON.stringify(params));
```

`Pick`과 `Omit`은 모두 TypeScript에 내장된 [유틸리티 타입](https://www.typescriptlang.org/docs/handbook/utility-types.html)입니다.

- `Pick<Query, "keyword">`는 `Query` 타입에서 `keyword` 속성을 골라냅니다.
- `Omit<Query, "page" | "pageSize">`는 `Query` 타입에서 `page`와 `pageSize` 속성을 제외합니다.

위의 `Query`에 대해 두 방식이 만들어 내는 타입은 모두 `{ keyword: string }`입니다.

**마지막 줄에서 무엇이 출력될지 한번 맞혀 보세요.**

```text
{"keyword":"Java","page":3,"pageSize":10}
```

페이징 매개변수 두 개가 그대로 남아 있습니다! 대입하는 줄을 `const params: ExportParams = { keyword: query.keyword };`로 바꾸고 `JSON.stringify(params)`를 다시 실행하면, 이번에는 `{"keyword":"Java"}`만 얻습니다.

두 경우 모두 `params`에 붙인 타입은 `ExportParams`입니다. 그림에서 `params`라는 라벨이 각각 어느 객체에 붙어 있는지 살펴보세요.

![타입만 바꾸면 query와 params가 같은 객체를 가리키고 속성 3개가 모두 남아 있습니다. 새로 만든 객체에는 keyword만 있습니다](../images/oss/github/javaguide/full-stack/pick-vs-new-object.webp)

왼쪽의 두 라벨을 보세요. `query`가 가리키는 객체에는 `ExportParams`가 요구하는 `keyword` 속성이 있고 타입도 요구에 맞으므로 `params`에 대입할 수 있습니다. 대입한 뒤에도 두 변수가 가리키는 것은 여전히 같은 객체입니다. 오른쪽 방식은 `keyword`만 가진 새 객체를 만든 것입니다.

**`Pick`과 `Omit`이 다루는 것은 모두 타입이며, 런타임에는 어떤 속성도 삭제되지 않습니다.**

관심 있는 분은 `query` 오른쪽의 객체 리터럴을 `const params: ExportParams`에 바로 대입해 보세요. 이때는 오히려 TypeScript가 `page` 속성이 초과되었다고 알려 줍니다. 객체 리터럴을 직접 대입하면 [초과 속성 검사](https://www.typescriptlang.org/docs/handbook/2/objects.html#excess-property-checks)가 작동하기 때문입니다.

그래서 AI에게 API 매개변수를 수정하게 한 뒤에는, 브라우저 개발자 도구의 Network 패널을 열어 백엔드로 실제 전송되는 매개변수를 확인해 보시길 권합니다. 이 예제라면 `page`와 `pageSize`가 아직 남아 있는지 한눈에 알 수 있습니다.

<!-- @include: @article-footer.snippet.md -->
