---
title: "백엔드 개발자가 알아야 할 Vue와 React 지식"
description: 백엔드 개발자의 관점에서 Vue 3와 React의 컴포넌트, 상태 업데이트, 부모-자식 컴포넌트 통신, 폼 바인딩, 생명주기, 비동기 요청을 소개합니다. 짧은 코드로 중복 요청, 데이터 순서 꼬임, 폼 미초기화 같은 문제를 분석하여 AI가 생성한 프런트엔드 코드를 읽을 수 있도록 돕습니다.
category: 풀스택 개발 실전
tag:
  - Vue 3
  - React
  - AI 프로그래밍
  - 프런트엔드·백엔드 연동
head:
  - - meta
    - name: keywords
      content: 백엔드가 프런트엔드 배우기,Vue3,React,컴포넌트 통신,반응형,ref,useState,computed,watch,useEffect,컴포넌트 생명주기,중복 요청,AI 보조 개발
---

**백엔드 개발자가 Vue와 React를 모두 배울 필요가 있을까요?**

저는 그럴 필요가 없다고 생각합니다. 회사의 프런트엔드 프로젝트가 Vue를 사용하고 있거나, AI의 도움을 받아 Vue로 자신의 프로젝트용 관리자 페이지를 만들 계획이라면 먼저 Vue를 배우면 됩니다. React도 마찬가지입니다.

그렇다면 어느 정도까지 배우면 적당할까요? 직접 작성해 본 백엔드 API 하나로 시험해 보시길 권합니다. 프런트엔드 어디에서 이 API를 호출하는지 찾을 수 있나요? 요청 파라미터는 어디에서 오나요? 데이터를 받은 뒤에는 어떻게 페이지에 표시되나요?

이 질문들이 정리되고 나면, 조회 버튼을 한 번만 눌렀는데 백엔드 로그에 조회 기록이 두 건 남아 있는 상황에서도 어디부터 확인해야 하는지 알 수 있습니다.

이 글에서는 백엔드 개발자가 알아 두면 좋은 Vue와 React 지식을 다룹니다. 글 속의 Vue 3 예제는 컴포지션 API를, React 예제는 함수 컴포넌트를 사용합니다. 코드 블록 위에서 Vue 3 또는 React를 한 번 선택하면, 같은 종류의 다른 코드 블록도 함께 전환됩니다.

화살표 함수, 구조 분해 할당, Promise 등이 낯설다면 먼저 [백엔드 개발자가 꼭 알아야 할 JavaScript와 TypeScript 핵심 지식](./javascript-typescript-for-backend.md)을 읽어 보시길 권합니다.

## 컴포넌트와 상태

### 컴포넌트란 무엇인가요?

하나의 페이지는 서로 독립적이고 재사용할 수 있는 여러 부분으로 나눌 수 있습니다. 내비게이션 바, 검색창, 페이지네이션 등이 그 예입니다. 각 부분을 **컴포넌트(Component)**로 캡슐화할 수 있습니다.

가장 간단한 예로 카운터 컴포넌트 `Counter`를 만들어 보겠습니다. 버튼을 한 번 클릭할 때마다 버튼에 표시된 숫자가 1씩 늘어납니다.

::: code-tabs#vue-react

@tab Vue 3

```vue
<script setup>
import { ref } from "vue";

const count = ref(0);

function increment() {
  count.value++;
}
</script>

<template>
  <button @click="increment">点击了 {{ count }} 次</button>
</template>
```

@tab React

```jsx
import { useState } from "react";

export default function Counter() {
  const [count, setCount] = useState(0);

  function increment() {
    setCount(count + 1);
  }

  return <button onClick={increment}>点击了 {count} 次</button>;
}
```

:::

프런트엔드 코드를 처음 접한다면 먼저 버튼에 연결된 `increment`를 찾아보세요. 버튼을 클릭했을 때 실행되는 함수입니다. 이후 예제에서는 문제와 관련된 코드만 남기고, 일부 `import` 문과 컴포넌트의 나머지 내용은 생략합니다.

- **Vue**의 [단일 파일 컴포넌트](https://cn.vuejs.org/guide/essentials/component-basics.html)는 보통 `.vue`로 끝납니다. `<script setup>`에는 컴포넌트 로직을, `<template>`에는 템플릿을 작성하고, 스타일은 `<style>`에 작성할 수 있습니다. `@click`은 `v-on:click`의 줄임 표기로, 클릭 이벤트를 감지합니다.
- **React**의 함수 컴포넌트는 JavaScript 함수로 정의하며, 컴포넌트 이름은 첫 글자를 대문자로 써야 합니다. 함수 반환값의 HTML과 비슷한 문법을 JSX라고 하며, 중괄호 안에는 JavaScript 표현식을 쓸 수 있습니다. `onClick={increment}`는 `increment` 함수를 버튼에 전달해 두었다가 클릭할 때 호출한다는 뜻입니다.

**같은 페이지에서 `<Counter />`를 두 번 사용하면, 첫 번째 버튼을 클릭했을 때 두 번째 버튼의 숫자도 따라서 바뀔까요?**

바뀌지 않습니다. 여기서 `count`가 바로 컴포넌트의 **상태(State)**이고, 카운터마다 자신만의 `count`를 가집니다. 첫 번째 버튼을 3번 클릭하고 두 번째 버튼은 한 번도 클릭하지 않았다면, 두 버튼에는 각각 3과 0이 표시됩니다.

### Vue의 ref와 reactive는 어떻게 다른가요?

Vue 3에서는 `ref`와 `reactive`로 [반응형 상태](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html)를 선언할 수 있습니다. 템플릿에서 이런 데이터를 사용하고 있다면, 데이터가 바뀔 때 Vue가 해당 페이지 내용을 자동으로 업데이트합니다.

```js
const count = ref(0);
const user = ref({ name: "Guide" });
const form = reactive({ keyword: "" });

count.value++;
user.value.name = "JavaGuide";
form.keyword = "Java";
```

- `ref`는 기본 타입의 값도, 객체도 받을 수 있습니다. JavaScript 코드에서는 `.value`로 값을 읽고 씁니다.
- `reactive`는 객체를 받아 그 객체의 반응형 프록시를 반환하며, 프록시 객체의 속성을 직접 읽고 쓸 수 있습니다.

**위의 카운터는 스크립트에서는 `count.value`라고 쓰는데, 템플릿에서는 왜 그냥 `count`라고 쓸까요?**

템플릿에서 `count` 같은 최상위 ref에 접근할 때는 Vue가 자동으로 언래핑(unwrap)해 주기 때문입니다.

놓치기 쉬운 문제가 하나 더 있습니다. AI가 아래 코드를 간단하게 고쳐 주면서 `form`의 속성을 구조 분해했다면, 출력 결과는 무엇일까요?

```js
const form = reactive({ keyword: "Java" });
const { keyword } = form;

form.keyword = "Go";
console.log(keyword); // Java
console.log(form.keyword); // Go
```

구조 분해 시점에 `keyword`가 받은 것은 그때의 문자열 `"Java"`입니다. 이후에도 최신 값을 읽고 싶다면 `form.keyword`를 그대로 사용하거나, `const { keyword } = toRefs(form)`으로 작성한 뒤 `keyword.value`로 최신 값을 가져오면 됩니다.

### React의 useState와 useRef는 어떻게 다른가요?

```jsx
const [count, setCount] = useState(0);
const countRef = useRef(0);
```

`useState(0)`은 배열을 반환합니다. 첫 번째 항목은 이번 렌더링에서 받은 상태 `count`이고, 두 번째 항목은 상태를 업데이트하는 함수 `setCount`입니다. `setCount(1)`을 호출하면 React가 새 렌더링을 예약합니다.

[`useRef(0)`](https://zh-hans.react.dev/reference/react/useRef)은 객체를 반환하며, `countRef.current`로 값을 읽고 쓸 수 있습니다. 컴포넌트가 다시 렌더링되어도 같은 ref 객체를 그대로 얻습니다. 다만 **`countRef.current` 자체를 수정해도 컴포넌트는 다시 렌더링되지 않습니다**.

카운터의 값을 `countRef.current`에 저장하고 버튼을 클릭할 때 `countRef.current++`를 실행하면, 콘솔에 찍히는 값은 분명 바뀌지만 버튼에 표시된 숫자는 그대로입니다.

그렇다면 `useRef`는 어디에 쓸까요? 예를 들어 타이머 ID나 마지막 요청의 순번처럼, 컴포넌트가 다시 렌더링되어도 유지해야 하지만 수정한다고 페이지를 업데이트할 필요는 없는 데이터를 보관할 때 `useRef`를 쓸 수 있습니다.

`useState`와 `useRef`는 모두 React가 제공하는 Hook입니다. 이 두 Hook과 뒤에서 다룰 `useEffect` 같은 Hook은 함수 컴포넌트 또는 커스텀 Hook의 [최상위에서 호출](https://zh-hans.react.dev/reference/rules/rules-of-hooks)해야 하며, `if`나 반복문, 클릭 이벤트 콜백 함수 안에 두면 안 됩니다.

### 1 증가를 연속으로 3번 실행하면 결과는 반드시 3일까요?

카운터의 `increment` 메서드를 아래와 같이 바꿔 보겠습니다. 초기값은 0이고, 버튼은 한 번만 클릭한다고 가정합니다.

::: code-tabs#vue-react

@tab Vue 3

```js
function increment() {
  count.value++;
  count.value++;
  count.value++;
  console.log(count.value);
}
```

@tab React

```jsx
function increment() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
  console.log(count);
}
```

:::

| 관찰 항목                      | Vue 3 | React |
| ------------------------------ | ----- | ----- |
| 클릭 전 버튼에 표시된 숫자     | 0     | 0     |
| `increment`에서 출력한 값      | 3     | 0     |
| 페이지 업데이트 후 버튼의 숫자 | 3     | 1     |

Vue 코드는 이해하기 쉽습니다. `count.value`가 한 번 증가할 때마다 바로 최신 값을 읽을 수 있습니다. 다만 **데이터가 업데이트되었다고 해서 DOM이 이미 업데이트된 것은 아닙니다**. Vue가 이번 DOM 업데이트를 끝낸 뒤에 버튼의 텍스트를 가져오고 싶다면, 비동기 함수에서 `await nextTick()`을 실행하면 됩니다.

React의 결과는 조금 뜻밖입니다. `setCount`를 3번 호출했는데 왜 1만 늘었을까요?

React가 매 렌더링마다 받는 state는 [스냅샷](https://zh-hans.react.dev/learn/state-as-a-snapshot)이라고 이해할 수 있습니다. 이번 클릭에서 실행된 `increment` 함수 안에서 `count` 값은 계속 0입니다. 따라서 `setCount(count + 1)`을 3번 호출하는 것은 `setCount(1)`을 3번 실행하는 것과 같습니다.

이전 결과 위에 계속 1을 더하고 싶다면 `setCount`에 [업데이트 함수](https://zh-hans.react.dev/learn/queueing-a-series-of-state-updates)를 전달하면 됩니다.

```jsx
function increment() {
  setCount((n) => n + 1);
  setCount((n) => n + 1);
  setCount((n) => n + 1);
}
```

이번에는 `setCount`에 함수 3개를 전달했습니다. 두 번째 함수가 받는 `n`도 여전히 0일까요?

![같은 클릭에서 setCount(count + 1) 3번은 모두 값을 1로 설정하지만, 업데이트 함수 3개를 전달하면 0에서 시작해 차례로 1, 2, 3이 계산된다](./images/vue-react-for-backend/react-update-queue.svg)

이 3개의 함수가 차례로 받는 `n`은 0, 1, 2입니다. 그림의 1과 2는 React가 업데이트 큐를 처리하면서 계산한 중간 결과일 뿐이며, 버튼의 숫자는 0에서 곧바로 3으로 바뀝니다.

### 객체의 속성을 수정했는데 왜 페이지가 업데이트되지 않나요?

현재 페이지 번호를 1에서 2로 바꾸려 한다고 가정해 보겠습니다. 아래 두 가지 작성 방식 모두 페이지에 2페이지를 표시할 수 있을까요?

::: code-tabs#vue-react

@tab Vue 3

```js
const query = ref({ page: 1 });

function nextPage() {
  query.value.page++;
}
```

@tab React

```jsx
const [query, setQuery] = useState({ page: 1 });

function nextPage() {
  query.page++;
  setQuery(query);
}
```

:::

Vue에서는 일반 `ref`가 객체를 깊은 수준까지 반응형으로 변환합니다. 템플릿에서 `query.page`를 사용하고 있다면, `query.value.page++`를 실행한 뒤 페이지의 페이지 번호도 따라서 업데이트됩니다.

React에서는 `query.page`의 값이 2가 되었더라도 `setQuery`에 전달한 것은 여전히 원래 객체입니다. React는 `Object.is`로 새 상태와 이전 상태를 비교하고, 둘이 같다고 판단해 이번 업데이트를 건너뜁니다. 이때 `query.page`를 출력하면 2이지만 페이지에는 여전히 1이 표시됩니다.

React에서는 [상태 안의 객체를 읽기 전용 데이터](https://zh-hans.react.dev/learn/updating-objects-in-state)로 취급해야 합니다. 위 React 버전 `nextPage`의 두 줄을 아래 한 줄로 바꾸면 됩니다.

```jsx
setQuery((prev) => ({ ...prev, page: prev.page + 1 }));
```

## 컴포넌트 통신과 상태 관리

### 부모와 자식 컴포넌트는 어떻게 통신하나요?

사용자 목록의 각 사용자를 `UserItem` 컴포넌트로 표시한다고 가정해 보겠습니다. 부모 컴포넌트가 사용자 이름을 `UserItem`에 전달하고, 사용자 이름을 클릭하면 `UserItem`이 누가 선택되었는지 부모 컴포넌트에 알려 줍니다.

먼저 자식 컴포넌트의 코드를 보겠습니다.

::: code-tabs#vue-react

@tab Vue 3

```vue
<script setup>
const props = defineProps({ name: String });
const emit = defineEmits(["choose"]);
</script>

<template>
  <button @click="emit('choose', props.name)">{{ props.name }}</button>
</template>
```

@tab React

```jsx
function UserItem({ name, onChoose }) {
  return <button onClick={() => onChoose(name)}>{name}</button>;
}
```

:::

부모 컴포넌트에서 `UserItem`을 사용할 때는 사용자 이름을 전달하고, 사용자를 선택한 뒤 실행할 함수 `handleChoose`를 지정합니다.

::: code-tabs#vue-react

@tab Vue 3

```vue
<UserItem name="Guide" @choose="handleChoose" />
```

@tab React

```jsx
<UserItem name="Guide" onChoose={handleChoose} />
```

:::

**부모 컴포넌트가 자식 컴포넌트에 데이터를 전달할** 때는 Vue와 React 모두 props를 사용합니다. Vue에서는 [`defineProps`](https://cn.vuejs.org/guide/components/props.html)로 받을 속성을 선언합니다. React 함수 컴포넌트는 매개변수로 [props](https://zh-hans.react.dev/learn/passing-props-to-a-component)를 받으며, 여기서는 `name`과 `onChoose`를 바로 구조 분해했습니다.

**자식 컴포넌트가 부모 컴포넌트에 알릴** 때는 두 방식의 작성법이 조금 다릅니다.

- Vue에서는 자식 컴포넌트가 `defineEmits`로 [커스텀 이벤트](https://cn.vuejs.org/guide/components/events.html)를 선언하고, `emit("choose", props.name)`으로 이벤트를 발생시키며, 부모 컴포넌트가 `@choose`로 그 이벤트를 감지합니다.
- React에서는 부모 컴포넌트가 `handleChoose`를 일반 함수로 자식 컴포넌트에 전달합니다. 버튼을 클릭하면 자식 컴포넌트가 `onChoose(name)`을 호출하면 됩니다.

두 방식 모두 최종적으로는 부모 컴포넌트의 `handleChoose("Guide")`가 실행됩니다.

부모 컴포넌트에 `username`이라는 변수가 있고 그 값을 자식 컴포넌트에 전달하고 싶다면, Vue에서는 `:name="username"`(`:name`은 `v-bind:name`의 줄임 표기)으로, React에서는 `name={username}`으로 쓰면 됩니다. `name="username"`이라고 쓰면 전달되는 것은 문자열 `"username"`입니다.

**자식 컴포넌트가 부모 컴포넌트에서 받은 props를 직접 수정해도 될까요?** props는 읽기 전용 데이터로 취급하시길 권합니다. 수정이 필요하다면 자식 컴포넌트가 이벤트나 콜백으로 부모 컴포넌트에 알리고, 부모 컴포넌트가 해당 상태를 업데이트하게 하세요. 특히 전달받은 것이 객체일 때 자식 컴포넌트에서 그 속성 하나를 직접 수정하면, 부모 컴포넌트에서 사용하는 객체도 함께 바뀔 수 있으니 주의해야 합니다.

### 형제 컴포넌트는 데이터를 어떻게 공유하나요? 반드시 상태 관리 라이브러리를 써야 하나요?

꼭 그렇지는 않습니다. 예를 들어 표와 툴바가 서로 형제 컴포넌트라고 해 보겠습니다. 표에서 사용자 두 명을 체크했을 때, 툴바는 어떻게 "2명 선택됨"을 표시해야 하는지 알 수 있을까요?

비교적 간단한 방법은 선택된 사용자 ID 배열 `selectedIds`를 둘의 공통 부모 컴포넌트에 두는 것입니다.

![표가 부모 컴포넌트에 선택된 사용자 ID 갱신을 알리고, 부모 컴포넌트는 선택 목록을 표에, 인원 수를 툴바에 전달한다](../images/oss/github/javaguide/full-stack/lift-shared-state.webp)

표의 체크 항목이 바뀌면 부모 컴포넌트에 알려 `selectedIds`를 업데이트합니다. 툴바는 몇 명이 선택되었는지만 알면 되므로, 부모 컴포넌트가 `selectedIds.length`를 전달하면 충분합니다. 이렇게 하면 표에서 체크 하나를 해제했을 때 툴바도 따라서 "1명 선택됨"으로 바뀝니다.

이렇게 여러 컴포넌트가 공유하는 상태를 공통 부모 컴포넌트로 옮기는 방식을 [상태 끌어올리기(Lifting State Up)](https://zh-hans.react.dev/learn/sharing-state-between-components)라고도 합니다.

현재 로그인한 사용자 정보나 시스템 테마처럼 여러 계층의 컴포넌트가 필요로 하는 데이터는 props를 계층마다 전달하기가 번거롭습니다. Vue에서는 `provide/inject`를, React에서는 Context를 사용할 수 있습니다. 프로젝트에서 이미 [Pinia](https://cn.vuejs.org/guide/scaling-up/state-management.html)나 Redux 같은 상태 관리 라이브러리를 쓰고 있다면 그대로 재사용해도 됩니다.

### 폼의 입력창은 변수와 어떻게 바인딩되나요?

::: code-tabs#vue-react

@tab Vue 3

```vue
<script setup>
import { ref } from "vue";

const keyword = ref("");
</script>

<template>
  <input v-model="keyword" />
  <p>搜索关键词为 {{ keyword }}</p>
</template>
```

@tab React

```jsx
function SearchBox() {
  const [keyword, setKeyword] = useState("");

  return (
    <>
      <input value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      <p>搜索关键词为 {keyword}</p>
    </>
  );
}
```

:::

입력창에 `Java`를 입력하면 아래 문장이 "搜索关键词为 Java"(검색 키워드는 Java)로 바뀝니다.

Vue에서는 [`v-model`](https://cn.vuejs.org/guide/essentials/forms.html)로 폼 입력의 양방향 바인딩을 구현할 수 있습니다. 위의 일반 텍스트 입력창이라면 `value`로 입력창의 값을 설정하고 `input` 이벤트를 감시해 `keyword`를 갱신하는 것이라고 간단히 이해하면 됩니다.

React에서는 `value`가 입력창에 어떤 내용을 표시할지 결정하고, `onChange`에서 `setKeyword`를 호출해 상태를 갱신합니다. 이처럼 React 상태가 입력값을 제어하는 컴포넌트를 [제어 컴포넌트(Controlled Component)](https://zh-hans.react.dev/reference/react-dom/components/input)라고도 합니다.

입력창에 `value={keyword}`를 바인딩해 놓고 `onChange`에서 `keyword`를 갱신하지 않으면 어떻게 될까요? `setKeyword(e.target.value)`를 `console.log(e.target.value)`로 바꿔서 직접 해 보시기 바랍니다. 콘솔에는 입력한 내용이 찍히지만, 입력창에는 글자가 남지 않습니다.

### 이미 사용자 목록이 있는데, 사용자 수를 따로 저장해야 할까요?

`users`에 모든 사용자의 정보가 들어 있고, 지금 활성화된 사용자 수를 집계해야 한다고 가정해 봅시다. AI가 새로운 상태 `enabledCount`를 정의해 주었고, 사용자를 추가·삭제·수정할 때마다 이 값을 다시 할당해야 합니다.

그럴 필요가 있을까요? `users`를 바탕으로 바로 계산하면 됩니다.

::: code-tabs#vue-react

@tab Vue 3

```js
const enabledCount = computed(
  () => users.value.filter((user) => user.enabled).length,
);
```

@tab React

```jsx
const enabledCount = users.filter((user) => user.enabled).length;
```

:::

Vue의 [계산된 속성(`computed`)](https://cn.vuejs.org/guide/essentials/computed.html)은 반응형 의존성을 기준으로 계산 결과를 캐시합니다. React 함수 컴포넌트는 다시 렌더링될 때 위 코드를 다시 실행합니다. 계산 비용이 정말 크다면 [`useMemo`](https://zh-hans.react.dev/reference/react/useMemo)로 계산 결과를 캐시하는 방법을 고려할 수 있습니다.

이 예제에는 전제가 하나 있습니다. **`users`에 전체 사용자가 들어 있어야 한다**는 것입니다. 백엔드가 페이징된 데이터를 반환하고 현재 페이지에 레코드가 10건뿐이라면, 이 10건을 순회해서 시스템 전체의 활성화된 사용자 수를 집계할 수 있을까요?

## 조건부 렌더링과 리스트 렌더링

### 컴포넌트의 표시와 숨김은 어떻게 제어하나요?

`visible`이 `true`일 때 편집창을 표시하고 `false`일 때 숨긴다면, 코드는 다음과 같이 쓸 수 있습니다.

::: code-tabs#vue-react

@tab Vue 3

```vue
<Editor v-if="visible" />
```

@tab React

```jsx
<div>{visible && <Editor />}</div>
```

:::

**Vue의 `v-if`와 `v-show`는 어떻게 다른가요?**

- `v-if`는 조건이 참에서 거짓으로 바뀌면 해당 컴포넌트를 언마운트합니다. 조건이 다시 참이 되면 컴포넌트를 새로 만듭니다.
- `v-show`는 CSS의 `display` 속성을 바꿔 표시 여부를 제어하며, 컴포넌트는 그대로 남아 있습니다. 표시와 숨김을 자주 전환해야 한다면 [`v-show`](https://cn.vuejs.org/guide/essentials/conditional.html#v-show)를 고려해 볼 수 있습니다.

React의 [조건부 렌더링](https://zh-hans.react.dev/learn/conditional-rendering)에서는 JavaScript의 논리 AND 연산자 `&&`를 자주 사용합니다. 여기에는 쉽게 빠지는 함정이 하나 있습니다. `users`가 빈 배열이라면 아래 코드는 무엇을 표시할까요?

```jsx
<div>{users.length && <UserList users={users} />}</div>
```

화면에 **0**이 하나 더 나타납니다. `users.length`의 값이 0이라 표현식 전체의 결과도 0이 되고, React가 이 숫자를 그대로 렌더링하기 때문입니다. `users.length > 0 && <UserList users={users} />`로 바꾸면 됩니다.

### 리스트를 렌더링할 때 key를 왜 지정해야 하나요?

Vue에서는 보통 `v-for`로 배열을 순회합니다. React에서는 JavaScript 배열이 제공하는 `map` 메서드를 쓰면 됩니다.

::: code-tabs#vue-react

@tab Vue 3

```vue
<ul>
  <li v-for="user in users" :key="user.id">{{ user.name }}</li>
</ul>
```

@tab React

```jsx
<ul>
  {users.map((user) => (
    <li key={user.id}>{user.name}</li>
  ))}
</ul>
```

:::

`key`는 리스트가 갱신되기 전과 후에 어떤 항목이 서로 같은 항목인지 프레임워크가 식별하도록 돕습니다. 일반적으로 사용자 ID처럼 데이터 자체가 가진 안정적이고 고유한 식별자를 쓰는 것이 좋습니다. `key`는 같은 형제 노드 그룹 안에서만 고유하면 됩니다.

**배열 인덱스를 그대로 `key`로 써도 될까요?**

리스트에 A, B, C 세 사용자가 있고, 각 행에 입력창이 있다고 해 봅시다. 입력한 메모는 행 컴포넌트 자신의 상태에 저장됩니다. B에 "重点关注"(중점 관리)라는 메모를 적은 뒤 첫 번째 행 A를 삭제합니다.

| 인덱스 | 삭제 전 | 삭제 후 |
| ------ | ------- | ------- |
| 0      | A       | B       |
| 1      | B       | C       |
| 2      | C       | —       |

인덱스를 `key`로 쓰면, 원래 인덱스가 1이던 행 컴포넌트가 재사용되어 C를 표시할 수 있습니다. 그러면 방금 B에 적은 메모가 C 행으로 넘어가 버립니다.

그래서 삽입, 삭제, 정렬이 일어날 수 있는 리스트에서는 배열 인덱스를 `key`로 쓰지 않기를 권합니다. 렌더링할 때마다 `Math.random()`으로 새 `key`를 만드는 방식은 더더욱 맞지 않습니다. 리스트 항목이 매번 새로 만들어지기 때문입니다.

### 사용자를 바꿨는데 편집창에 이전 사용자의 내용이 그대로 남아 있는 이유는 무엇인가요?

`key`는 리스트 렌더링 외에 컴포넌트의 상태를 초기화하는 데도 쓸 수 있습니다.

편집창 `Editor`가 아직 제출하지 않은 메모를 자신의 `ref("")` 또는 `useState("")`에 저장한다고 가정해 봅시다. 사용자 A에서 사용자 B로 바로 전환했고 편집창은 계속 열려 있으며, 바뀐 것은 전달되는 `userId`뿐입니다.

이 경우 컴포넌트의 타입과 위치가 그대로이므로 기존 컴포넌트가 재사용됩니다. 전달된 사용자 ID는 바뀌었지만 컴포넌트에 저장된 메모는 그대로 남아 있습니다.

사용자를 전환할 때 메모를 비우고 싶다면 사용자 ID를 `key`로 쓰면 됩니다.

::: code-tabs#vue-react

@tab Vue 3

```vue
<Editor :key="userId" :user-id="userId" />
```

@tab React

```jsx
<Editor key={userId} userId={userId} />
```

:::

예를 들어 사용자 A에게 "重点关注"(중점 관리)라는 메모를 입력하고, 저장하기 전에 사용자 B로 전환했다고 해 봅시다. `key`를 붙이느냐 마느냐에 따라 차이가 드러납니다.

![userId만 바꾸면 사용자 A의 메모가 남고, userId를 key로 쓰면 편집창이 다시 만들어져 컴포넌트 안의 메모가 비워집니다](./images/vue-react-for-backend/component-key.svg)

[Vue](https://cn.vuejs.org/api/built-in-special-attributes.html#key)와 [React](https://zh-hans.react.dev/learn/preserving-and-resetting-state) 모두 `key`가 바뀌면 해당 컴포넌트를 다시 만듭니다. 여기서 다시 만들어지는 것은 편집창 전체이므로, 그 안에서 저장하지 않은 다른 내용도 함께 사라집니다.

**그럼 다시 사용자 A로 돌아오면 원래 입력한 메모는 남아 있나요?** 남아 있지 않습니다. 사용자마다 초안을 하나씩 보존하고 싶다면 초안을 부모 컴포넌트에 두고 사용자 ID에 따라 저장하고 읽어 오면 됩니다. 메모가 원래부터 부모 컴포넌트에 저장되어 있다면, 자식 컴포넌트에만 다른 `key`를 줘도 그 메모는 지워지지 않습니다.

## 컴포넌트 생명주기와 부수 효과

### 컴포넌트의 생명주기란 무엇인가요?

컴포넌트가 생성되어 소멸하기까지의 전체 과정을 보통 **생명주기(Lifecycle)**라고 부릅니다. 평소에 자주 접하는 것은 마운트, 업데이트, 언마운트 같은 단계입니다.

Vue 3를 예로 들면, [생명주기 훅](https://cn.vuejs.org/guide/essentials/lifecycle.html)을 이용해 해당 단계에서 원하는 코드를 실행할 수 있습니다.

| 생명주기 함수 | 호출되는 시점                              |
| ------------- | ------------------------------------------ |
| `onMounted`   | 컴포넌트 마운트가 끝난 뒤                  |
| `onUpdated`   | 반응형 상태 변경으로 DOM이 갱신된 뒤       |
| `onUnmounted` | 컴포넌트가 언마운트된 뒤                   |

React 함수 컴포넌트에서는 `useEffect`를 자주 쓰는데, 위의 생명주기 훅들과 일대일로 대응하지는 않습니다. `useEffect`를 이해하려면 먼저 부수 효과가 무엇인지 알아야 합니다.

### 부수 효과란 무엇인가요? 어떤 코드는 왜 정리(cleanup)가 필요한가요?

사용자 목록으로 사용자 수를 계산하는 것은 목록의 데이터를 읽기만 하면 됩니다. 계산하는 김에 HTTP 요청을 보내거나 타이머를 시작한다면 외부 환경에 영향을 주게 되는데, 이런 영향을 **부수 효과(Side Effect)**라고 합니다.

예를 들어 페이지를 연 뒤 5초마다 데이터를 새로 고치고, 페이지를 떠나면 새로 고침을 멈춘다고 해 봅시다. `refresh`는 다른 모듈에서 가져온 함수라고 가정합니다.

::: code-tabs#vue-react

@tab Vue 3

```js
let timer;

onMounted(() => {
  timer = setInterval(refresh, 5000);
});

onUnmounted(() => {
  clearInterval(timer);
});
```

@tab React

```jsx
useEffect(() => {
  const timer = setInterval(refresh, 5000);

  return () => {
    clearInterval(timer);
  };
}, []);
```

:::

Vue의 작성 방식은 직관적입니다. 마운트될 때 타이머를 만들고 언마운트될 때 타이머를 지웁니다. React의 `useEffect`는 함수를 하나 반환할 수 있는데, 이 함수가 바로 **정리 함수(cleanup function)**입니다.

`clearInterval(timer)`를 빠뜨리면 컴포넌트가 언마운트된 뒤에도 백엔드가 요청을 받을까요?

![컴포넌트가 언마운트된 뒤에도 정리하지 않은 타이머는 5초마다 요청을 보내고, clearInterval을 호출하면 더 이상 주기적으로 새로 고치지 않습니다](../images/oss/github/javaguide/full-stack/interval-cleanup.webp)

컴포넌트는 언마운트되었지만 앞서 만든 타이머는 계속 실행 중입니다. 이 페이지에 몇 번 들락날락하면 백엔드는 5초마다 요청을 여러 번 받을 수 있습니다.

여기서 말하는 페이지를 떠난다는 것은 컴포넌트가 언마운트되는 경우를 가리킵니다. 예를 들어 Vue의 [`<KeepAlive>`](https://cn.vuejs.org/guide/built-ins/keep-alive.html)로 컴포넌트를 캐시했다면 페이지를 전환할 때 컴포넌트가 언마운트되지 않고 비활성화만 될 수 있습니다. 이때는 `onDeactivated`에서 타이머를 멈추고 `onActivated`에서 다시 시작하는 것을 고려해야 합니다.

### Vue의 watch와 React의 useEffect는 언제 실행되나요?

사용자 상세 컴포넌트가 있다고 해 봅시다. 처음 열 때 사용자 정보를 가져와야 하고, 사용자 ID가 바뀔 때도 다시 조회해야 합니다.

아래의 `loadUser`는 사용자 정보를 조회해 표시하는 함수입니다. 이해를 돕기 위해 우선 언제 호출되는지만 보겠습니다. Vue의 `props.userId`와 React의 `userId`는 모두 부모 컴포넌트가 전달하며, `loadUser`의 함수 참조는 변하지 않는다고 가정합니다.

::: code-tabs#vue-react

@tab Vue 3

```js
watch(
  () => props.userId,
  (id) => loadUser(id),
  { immediate: true },
);
```

@tab React

```jsx
useEffect(() => {
  loadUser(userId);
}, [userId, loadUser]);
```

:::

Vue의 [`watch`](https://cn.vuejs.org/guide/essentials/watchers.html)는 반응형 데이터의 변화를 감시하는 데 쓰입니다. 기본적으로는 감시하는 값이 바뀔 때만 콜백이 실행됩니다. `immediate: true`를 붙이면 감시자를 만들 때 먼저 한 번 실행됩니다.

**여기서 `watch(props.userId, ...)`라고 바로 써도 될까요?** `userId`가 숫자라면 `props.userId`를 그대로 쓰는 순간 `watch`에 전달되는 것은 숫자 하나일 뿐입니다. `() => props.userId`를 전달하면, Vue는 이 함수를 실행하면서 읽는 반응형 속성을 추적할 수 있습니다.

다른 예를 들어 보겠습니다. `const query = ref({ page: 1 })`를 `watch(query, load)`로 감시한다고 합시다. `query.value.page++`를 실행하면 템플릿의 페이지 번호는 갱신되지만 `load`는 실행되지 않습니다. 여기서는 기본적으로 `query.value` 전체의 변화를 감시하기 때문입니다. 페이지 번호의 변화만 신경 쓴다면 `watch(() => query.value.page, (page) => loadPage(page))`처럼 쓰면 됩니다.

React에서 [`useEffect`](https://zh-hans.react.dev/reference/react/useEffect)의 두 번째 인자는 의존성 배열이라고 합니다. 흔한 작성 방식은 세 가지입니다.

| 작성 방식                 | Effect가 실행되는 시점                                     |
| ------------------------- | ---------------------------------------------------------- |
| `useEffect(fn)`           | 컴포넌트가 렌더링되어 커밋될 때마다                        |
| `useEffect(fn, [])`       | 컴포넌트가 처음 마운트된 뒤                                |
| `useEffect(fn, [userId])` | 처음 마운트된 뒤, 그리고 `userId`가 바뀐 업데이트가 커밋된 뒤 |

이전 Effect가 정리 함수를 반환했다면, React는 다음 번에 이 Effect를 실행하기 전에 이전의 정리 함수를 먼저 호출합니다. 컴포넌트가 언마운트될 때도 정리 함수를 호출합니다.

**`userId`는 그대로인데 왜 인터페이스가 계속 호출될까요?**

`loadUser`가 어디에 정의되어 있는지 살펴보세요. 컴포넌트 함수 안에서 렌더링할 때마다 `loadUser`를 새로 정의한다면, React가 `Object.is`로 의존성을 비교할 때 이 함수의 참조가 이전과 다르다고 판단합니다. 요청이 돌아와 상태가 갱신되면 컴포넌트가 다시 렌더링되고, `loadUser`가 바뀌었으니 Effect가 또 한 번 실행됩니다.

이 함수를 Effect 안에서만 사용한다면 함수 정의를 Effect 안으로 옮기면 됩니다. 다른 모듈에서 가져온 조회 메서드를 쓴다면 Effect에서 바로 호출하면 됩니다. 조회를 한 번 덜 하려고 실제로 의존하는 `userId`를 배열에서 빼서는 안 됩니다.

### React 개발 환경에서는 왜 인터페이스를 두 번 요청하나요?

애플리케이션 루트 노드에 [`StrictMode`(엄격 모드)](https://zh-hans.react.dev/reference/react/StrictMode)를 켜 두면, 개발 환경에서 React는 컴포넌트가 처음 마운트될 때 Effect의 설정과 정리를 한 차례 더 실행합니다.

타이머를 예로 들면 실제 실행 순서는 "타이머 생성 → 타이머 제거 → 타이머 생성"입니다. 정리 로직을 제대로 썼다면 최종적으로 타이머는 하나만 실행됩니다. 정리 로직을 빠뜨리면 타이머 두 개가 동시에 실행됩니다.

이 추가 검사는 개발 환경에서만 실행됩니다. 버튼을 클릭할 때마다 요청이 두 번 나가거나 두 요청의 파라미터까지 서로 다르다면, 이벤트 핸들러와 Effect가 각각 무엇을 하는지 다시 살펴봐야 합니다.

## 인터페이스 호출 시 자주 겪는 문제

### 낯선 프론트엔드 프로젝트를 받았을 때, 백엔드 인터페이스를 호출하는 코드는 어떻게 찾나요?

Spring Boot 프로젝트를 작성할 때는 요청 경로를 알면 `@RequestMapping`, `@GetMapping` 같은 애너테이션으로 해당 Controller 메서드를 찾을 수 있습니다. 프론트엔드 프로젝트를 볼 때도 요청 경로에서 출발하는 것을 권합니다.

예를 들어 브라우저 주소창에는 `/users/1`이 표시되어 있습니다. 개발자 도구의 Network 패널을 열고 Fetch/XHR을 선택하면, 사용자 정보를 가져오는 요청이 `GET /api/users/1`로 보입니다. 앞의 것은 페이지 주소이고, 찾아야 할 인터페이스 주소는 뒤의 것입니다. 둘의 차이는 [프론트엔드·백엔드 분리 프로젝트의 배포와 문제 해결](./frontend-backend-deployment.md)에서도 확인할 수 있습니다.

사용자 ID는 동적인 값이고, 인터페이스 주소의 `/api`는 요청 메서드의 `baseURL`에 일괄 설정되어 있을 수도 있습니다. `/api/users/1`로 바로 검색하면 한 군데도 찾지 못할 수 있습니다. `/users/`로 바꿔 검색해서 `getUser(id)` 같은 요청 메서드를 찾은 다음, 어떤 컴포넌트가 이를 호출하는지 살펴보세요.

### 필터를 한 번만 눌렀는데 백엔드는 왜 요청을 두 번 받았을까?

주문 목록이 현재 3페이지라고 가정해 보겠습니다. "승인 대기만 보기"를 체크하면 1페이지부터 다시 조회해야 합니다. 그런데 브라우저 개발자 도구의 Network 패널을 열어 보니 요청이 두 건 보입니다. 아래에는 이 문제와 관련된 파라미터만 남겼습니다.

```http
GET /api/orders?status=pending&page=3
GET /api/orders?status=pending&page=1
```

3페이지에 데이터가 없어서 프런트엔드가 1페이지를 다시 조회한 것은 아닐까요?

먼저 두 요청의 시간을 살펴보겠습니다. 아래는 Vue 3로 브라우저에서 이 문제를 재현하면서 기록한 데이터입니다. 관찰하기 쉽도록 로컬 모의 API에서 3페이지 응답을 2초 지연시켰습니다. 처음 `fetch`를 호출한 시점을 기준으로 응답 본문을 모두 읽을 때까지의 시간을 밀리초 단위로 반올림해 집계했습니다.

| 요청      | 요청 시각 | 응답 수신 완료 시각 |
| --------- | --------- | ------------------- |
| 3페이지   | 0 ms      | 2010 ms             |
| 1페이지   | 0 ms      | 4 ms                |

1페이지 조회가 이미 끝났는데도 3페이지의 결과는 아직 돌아오지 않았습니다. 1페이지를 조회하는 시점에 프런트엔드는 3페이지에 데이터가 있는지 전혀 알지 못했다는 뜻입니다.

**그렇다면 이 두 요청은 각각 누가 보낸 것일까요?**

Network 패널에서 `page=3`이 붙은 요청을 클릭하고 [Initiator(요청 시작 지점)](https://developer.chrome.com/docs/devtools/network/reference?hl=ko) 탭으로 전환하면 이 요청의 호출 스택을 볼 수 있습니다.

![3페이지 요청의 호출 스택에서 changeFilter가 orders.js 11번째 줄에서 load를 호출합니다](https://oss.javaguide.cn/github/javaguide/full-stack/network-vue-initiator.webp)

호출 스택에서 요청을 보낸 `load`를 먼저 찾고, 한 줄 아래를 보면 `changeFilter`가 있습니다. 오른쪽의 `orders.js:11`을 클릭하면 `load(next)`를 호출하는 줄로 바로 이동합니다.

이어서 `page=1`이 붙은 요청을 열어 봐도 마찬가지로 `load`를 찾을 수 있는데, 이번에 그것을 호출한 쪽은 `watch`의 콜백입니다.

코드와 대조해 보겠습니다. 페이지의 초기 데이터는 이미 로드되었고, `load`는 한 번 호출될 때마다 요청을 한 번 보낸다고 가정합니다. 아래에서는 `changeFilter("pending")`을 한 번 실행했을 때 어떤 일이 일어나는지만 살펴봅니다.

::: code-tabs#vue-react

@tab Vue 3

```js
const query = ref({ status: "all", page: 3 });

function changeFilter(status) {
  const next = { ...query.value, status };
  load(next);
  query.value = { ...next, page: 1 };
}

watch(query, (next) => load(next), { immediate: true });
```

@tab React

```jsx
const [query, setQuery] = useState({ status: "all", page: 3 });

function changeFilter(status) {
  setQuery({ status, page: 1 });
  load({ ...query, status });
}

useEffect(() => {
  load(query);
}, [query]);
```

:::

- **Vue**에서는 `load(next)`를 실행하는 시점에 `next.page`가 아직 3입니다. 바로 이어서 `query.value`에 새 객체를 대입하면 `watch`의 콜백이 트리거되어 1페이지를 한 번 더 조회합니다.
- **React**에서는 `setQuery`를 먼저 호출했지만, 이 이벤트 핸들러가 읽는 `query.page`는 여전히 3입니다. 새 상태에 해당하는 업데이트가 커밋된 뒤에 `useEffect`가 1페이지를 한 번 더 조회합니다.

![체크 한 번에 이벤트 핸들러는 여전히 3페이지를 조회하고, 조건이 갱신된 뒤 watch 또는 useEffect가 1페이지를 다시 조회합니다](./images/vue-react-for-backend/duplicate-load.svg)

AI가 `changeFilter`에 300밀리초 디바운스를 추가하라고 제안한다면 효과가 있을까요?

사용자는 한 번만 클릭했고 `changeFilter`도 한 번만 실행되었습니다. 디바운스를 넣어도 300밀리초 뒤에 나가야 할 두 요청은 그대로 나갑니다.

**이 경우에는 `changeFilter`에서 `load`를 호출하는 줄을 지우면 됩니다.** 이벤트 핸들러는 조회 조건만 갱신하고, 조회는 `watch` 또는 `useEffect`가 일괄적으로 시작하도록 합니다. Vue의 `immediate: true`는 지우지 않아도 됩니다. 페이지에 처음 진입할 때 데이터를 로드하려면 여전히 필요하기 때문입니다.

수정한 뒤 다시 시도해 보면, 체크했을 때 `status=pending&page=1` 요청이 한 번만 나가야 합니다. AI에게 테스트 보강을 시킬 때는 HTTP 요청을 보내는 지점에서 호출 횟수와 파라미터를 기록하도록 권장합니다. `load` 메서드 전체를 고정된 데이터를 반환하는 Mock으로 바꿔 놓고 표에 몇 건이 표시되는지만 확인하면, 원래 한 번 더 조회하던 코드도 테스트를 통과할 수 있습니다.

### 먼저 보낸 요청이 나중에 돌아오면 오래된 데이터가 새 데이터를 덮어쓰는 것을 어떻게 막을까?

사용자 A의 정보를 조회하고 곧바로 사용자 B로 전환했다고 해 보겠습니다. B의 정보가 먼저 돌아오고 A의 정보가 나중에 돌아옵니다. 요청이 끝날 때마다 곧바로 화면을 갱신한다면, 최종적으로 보이는 것은 오히려 A의 정보입니다.

해결 방법은 여러 가지입니다. 앞서 [프런트엔드-백엔드 연동 자주 나오는 면접 질문](./frontend-backend-interaction-interview-questions.md#디바운스를-적용했는데도-요청-순서가-뒤바뀌는-문제가-생기는-이유는)에서 요청에 일련번호를 붙이는 방식을 소개했습니다. 여기서는 또 다른 방법으로, 감시자(watcher)나 Effect의 정리(cleanup) 함수를 이용해 이전 요청의 결과를 무효로 만드는 방법을 소개합니다.

`getUser`는 다른 모듈에서 가져온 비동기 함수로, 사용자 정보를 반환하고 요청이 실패하면 예외를 던진다고 가정합니다. 여기서는 객체 하나로 로딩 중, 조회 성공, 조회 실패의 세 가지 상태를 나타냅니다.

::: code-tabs#vue-react

@tab Vue 3

```js
const result = ref({ loading: true });

watch(
  () => props.userId,
  async (id, oldId, onCleanup) => {
    let ignore = false;
    onCleanup(() => {
      ignore = true;
    });

    result.value = { loading: true };
    try {
      const user = await getUser(id);
      if (!ignore) result.value = { loading: false, user };
    } catch (error) {
      if (!ignore) result.value = { loading: false, error };
    }
  },
  { immediate: true },
);
```

@tab React

```jsx
const [result, setResult] = useState({ loading: true });

useEffect(() => {
  let ignore = false;

  async function load() {
    setResult({ loading: true });
    try {
      const user = await getUser(userId);
      if (!ignore) setResult({ loading: false, user });
    } catch (error) {
      if (!ignore) setResult({ loading: false, error });
    }
  }

  load();
  return () => {
    ignore = true;
  };
}, [userId]);
```

:::

Vue는 `watch` 콜백의 세 번째 매개변수인 `onCleanup`으로 정리 함수를 등록하고, React는 Effect 안에서 정리 함수를 바로 반환합니다.

그런데 왜 `useEffect` 안에서 `async` 함수를 따로 정의할까요? `useEffect(async () => { ... }, [userId])`처럼 곧바로 쓰면 콜백 함수가 반환하는 것이 Promise가 됩니다. 하지만 React는 이 콜백이 정리 함수를 반환하거나 아무 값도 반환하지 않아야 한다고 요구합니다.

**콜백을 실행할 때마다 새로운 `ignore`를 선언하고, 다음 실행에서는 다시 `false`로 초기화하는데, 이전에 `true`로 바꿔 둔 것이 아직 의미가 있을까요?**

물론 있습니다! 여기서 바로 JavaScript의 클로저가 쓰입니다. A를 조회할 때와 B를 조회할 때 각각 자기만의 `ignore` 변수가 있습니다.

![B로 전환하면 정리 함수가 A의 ignore를 true로 바꾸고, B의 ignore는 false입니다. B가 먼저 돌아와 화면에 B가 표시되고, 뒤이어 돌아온 A는 무시됩니다](./images/vue-react-for-backend/ignore-per-request.svg)

A 열을 따라 내려가 보겠습니다. B로 전환될 때 정리 함수가 A의 `ignore`를 `true`로 바꿉니다. B는 자기 `ignore`를 초기화하므로 A의 변수에는 영향을 주지 않습니다. 따라서 A의 요청은 성공하든 실패하든 더 이상 화면을 갱신하지 않습니다.

이 방식은 이전 요청의 결과를 무시할 뿐입니다. Network를 열어 보면 요청은 여전히 정상적으로 끝난 것으로 보입니다. `fetch`를 사용한다면 `AbortController`를 함께 써서 더 이상 필요 없는 조회를 취소할 수도 있습니다.

### 입력창의 내용을 바꿨지만 아직 조회를 누르지 않았다면, 페이지를 넘길 때 어떤 키워드를 써야 할까?

구체적인 요구 사항에 따라 다릅니다. "조회" 버튼을 클릭해야만 새 필터 조건이 적용되고, 페이지를 넘길 때는 마지막으로 조회한 조건을 그대로 쓴다고 가정해 보겠습니다.

예를 들어 `Java`를 입력하고 "조회"를 한 번 누릅니다. 1페이지 결과를 확인한 뒤 입력창의 내용을 `Go`로 바꾸고, "조회"는 누르지 않은 채 곧바로 2페이지를 클릭합니다.

![입력창만 바꾸고 조회를 누르지 않은 상태에서 페이지를 넘기면, 요청은 마지막으로 제출한 Java를 그대로 사용해 2페이지를 조회합니다](../images/oss/github/javaguide/full-stack/draft-vs-applied-query.webp)

이때 우리가 보고 싶은 것은 `Java`의 2페이지입니다. 실제로 "조회"를 눌렀을 때 비로소 `Go`의 1페이지를 조회하면 됩니다. **입력창의 키워드와 현재 목록이 사용하는 키워드는 서로 다른 값일 수 있습니다.**

`draft`에는 입력 중인 내용을, `query`에는 이미 제출한 조회 조건을 저장하면 됩니다. `query`가 바뀌면 조회가 트리거되고, 입력창은 `draft`에만 바인딩한다고 가정합니다.

::: code-tabs#vue-react

@tab Vue 3

```js
const draft = ref("");
const query = ref({ keyword: "", page: 1 });

function search() {
  query.value = { keyword: draft.value.trim(), page: 1 };
}

function changePage(page) {
  query.value = { ...query.value, page };
}
```

@tab React

```jsx
const [draft, setDraft] = useState("");
const [query, setQuery] = useState({ keyword: "", page: 1 });

function search() {
  setQuery({ keyword: draft.trim(), page: 1 });
}

function changePage(page) {
  setQuery((prev) => ({ ...prev, page }));
}
```

:::

"조회"를 누를 때만 `draft`를 읽고, 페이지를 넘길 때는 `query`의 페이지 번호만 수정합니다.

AI에게 이런 기능을 작성시킬 때는 테스트를 한 단계 더 해 볼 것을 권장합니다. **입력창은 이미 `Go`로 바뀌었지만 "조회"를 누르지 않고 페이지를 넘겼다면, 나가는 요청에는 `keyword=Java&page=2`가 들어 있어야 합니다.** "입력할 때는 요청을 보내지 않고, 조회를 누르면 데이터가 검색된다"까지만 테스트하면, 페이지를 넘길 때 잘못된 키워드를 쓰더라도 테스트는 통과합니다.

이어서 "조회"를 눌러 `Go`의 1페이지가 조회되는지 확인합니다. 그다음 입력창을 비우고 "조회"를 한 번 더 누릅니다. 만약 AI가 키워드에 기본값을 지정해서, React에서는 `draft.trim() || query.keyword`, Vue에서는 `draft.value.trim() || query.value.keyword`라고 썼다면 요청에 담기는 키워드는 무엇이 될까요?

여전히 `Go`입니다. 여기서 빈 문자열은 키워드 필터를 해제한다는 뜻인데, `||`로 기본값을 취하면 오히려 직전의 키워드가 다시 딸려 들어갑니다.

<!-- @include: @article-footer.snippet.md -->
