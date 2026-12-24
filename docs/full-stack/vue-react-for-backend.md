---
title: "백엔드 개발자는 Vue와 React 프로젝트를 어떻게 읽어야 할까?"
description: 한 번의 필터링에서 주문 조회 요청이 두 번 나가는 문제를 출발점으로, Network 패널의 호출 스택을 이용해 Vue 3와 React에서 API를 호출하는 코드를 찾아보고, 왜 잘못된 페이지가 조회되는지, 이전 요청이 새 데이터를 덮어쓰는지, 사용자를 전환한 뒤에도 이전 사람의 메모가 남아 있는지 살펴봅니다.
category: 풀스택 개발 실전
tag:
  - Vue 3
  - React
  - AI 코딩
  - 프론트엔드·백엔드 연동
head:
  - - meta
    - name: keywords
      content: 백엔드가 프론트엔드 배우기,Vue3,React,컴포넌트 통신,반응형,ref,useState,computed,watch,useEffect,중복 요청,요청 순서 꼬임,AI 보조 개발
---

주문 목록을 예로 들어, **백엔드 개발자가 익숙한 API 하나에서 출발해 Vue와 React 프로젝트의 코드를 읽어 내는 방법**을 살펴보겠습니다.

"승인 대기만 보기"를 체크했을 때 어떤 컴포넌트가 조회를 보냈을까요? 요청에 담긴 필터 조건과 페이지 번호는 어디에서 온 걸까요? 먼저 나간 요청이 나중에 돌아오면, 이전 데이터가 새 데이터를 덮어쓰는 일은 어떻게 막을까요?

본문의 예제는 Vue 3(Composition API)와 React(함수 컴포넌트) 두 가지 방식으로 제공됩니다. 코드 블록 위에서 자신이 사용하는 프레임워크를 한 번 선택하면, 이후의 코드도 함께 전환됩니다.

## 필터를 한 번만 눌렀는데 왜 백엔드에는 요청이 두 번 들어왔을까?

주문 목록의 3페이지에서 "승인 대기만 보기"를 체크하면, 화면은 승인 대기 주문을 1페이지부터 보여 주어야 합니다. 브라우저 개발자 도구의 Network 패널을 열고 Fetch/XHR을 선택한 뒤 기록을 지우고 같은 동작을 다시 해 보면, 조회가 두 번 일어난 것을 볼 수 있습니다.

```http
GET /api/orders?status=pending&page=3
GET /api/orders?status=pending&page=1
```

두 요청은 페이지 번호만 다릅니다. 3페이지에 데이터가 없어서 프론트엔드가 1페이지를 다시 조회한 것일까요?

Vue 3로 브라우저에서 이 문제를 재현하며 기록한 데이터를 살펴보겠습니다. 로컬 모의(mock) 인터페이스는 3페이지 응답을 2초 지연시켰습니다. 첫 번째 `fetch` 호출 시점을 기준으로, 응답 본문을 다 읽을 때까지의 시간을 밀리초 단위로 반올림해 집계했습니다.

| 요청      | 요청 시각 | 응답 수신 완료 시각 |
| --------- | --------- | ------------------- |
| 3페이지   | 0 ms      | 2010 ms             |
| 1페이지   | 0 ms      | 4 ms                |

1페이지 조회가 이미 끝났는데도 3페이지 결과는 아직 돌아오지 않았습니다. 1페이지 조회를 보낼 때 프론트엔드는 3페이지에 데이터가 있는지 전혀 알지 못했던 것입니다.

### 낯선 프론트엔드 프로젝트에서 백엔드 API를 호출하는 코드는 어떻게 찾을까?

먼저 프로젝트에서 `/api/orders`를 검색해 볼 수 있습니다. `/api`가 요청 메서드의 `baseURL`에 공통으로 설정되어 있다면, `/orders`를 검색해도 주문 조회 메서드를 찾을 수 있습니다.

하나의 메서드가 여러 곳에서 호출될 수도 있습니다. **특정 요청을 누가 보냈는지 알아내려면 호출 스택을 직접 보는 것을 더 추천합니다.** Network 패널에서 `page=3`이 포함된 요청을 클릭하고 Initiator(시작 지점) 탭으로 전환합니다.

![changeFilter가 orders.js 11번째 줄에서 load를 호출함](https://oss.javaguide.cn/github/javaguide/full-stack/network-vue-initiator.webp)

호출 스택에서 요청을 보낸 `load`를 먼저 찾고, 한 줄 아래를 보면 `changeFilter`가 있습니다. 오른쪽의 `orders.js:11`을 클릭하면 `load(next)`를 호출한 그 줄로 이동합니다.

이어서 `page=1`이 포함된 요청을 열어도 마찬가지로 `load`를 찾을 수 있는데, 이번에는 `load`를 호출한 곳이 `watch`의 콜백입니다.

### 두 요청의 페이지 번호는 왜 다를까?

필터 입력란, 주문 목록, 페이지네이션은 각각 별도의 컴포넌트로 작성할 수 있습니다. 필터 조건이나 현재 페이지 번호처럼 조작에 따라 변하고 화면 표시에 영향을 주는 데이터를 보통 컴포넌트의 **상태(State)**라고 부릅니다.

아래에는 조회와 관련된 코드만 남겼습니다. `query`는 주문 상태와 페이지 번호를 저장하고, `load`는 다른 모듈에서 가져오며 호출할 때마다 조회를 보냅니다. 페이지 로딩이 끝난 뒤 "승인 대기만 보기"를 한 번 체크하면 `changeFilter("pending")`이 한 번 실행됩니다.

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

- **Vue**에서는 `ref`가 조회 조건을 저장하며, 스크립트에서는 `query.value`로 읽고 씁니다. `load(next)`를 실행할 때 `next.page`는 아직 3입니다. 이어서 `query.value`에 새 객체를 대입하면, 이를 감시하던 `watch`가 `load`를 또 한 번 호출하고, 이번에는 1페이지를 조회합니다.
- **React**에서 `useState`가 반환한 `query`는 이번 렌더링에서 받은 값입니다. `setQuery`를 호출하면 업데이트가 예약될 뿐이고, 바로 다음 줄에서 읽은 `query.page`는 여전히 3입니다. 업데이트가 커밋되고 나면 `useEffect`가 의존하는 `query`가 바뀌었으므로 1페이지를 한 번 더 조회합니다.

![이벤트 핸들러는 3페이지를 조회하고, watch 또는 useEffect가 1페이지를 다시 조회함](./images/vue-react-for-backend/duplicate-load.svg)

**이 경우에는 `changeFilter`에서 `load`를 호출하는 줄을 지우면 됩니다.** 이벤트 핸들러는 조회 조건만 갱신하고, 조회 요청은 `watch`나 `useEffect`가 일괄적으로 보내도록 합니다. Vue의 `immediate: true`는 처음 페이지에 진입할 때 데이터를 불러오는 데 필요하므로 그대로 남겨 두세요.

`query`에 키워드, 페이지당 건수 같은 다른 조건이 더 있다면, React에서는 `setQuery((prev) => ({ ...prev, status, page: 1 }))`처럼 써서 이 조건들이 사라지지 않게 할 수 있습니다.

`changeFilter`에 디바운스(debounce)를 걸어도 이 문제는 해결되지 않습니다. 이 함수는 원래 한 번만 실행되었고, 300밀리초 늦게 실행해도 요청은 여전히 두 번 나갑니다.

AI가 이 코드를 수정한 결과를 점검할 때는 Network에서 두 가지를 확인하기를 권합니다. 처음 페이지에 진입했을 때 목록이 정상적으로 로드되는지, 그리고 체크한 뒤 `status=pending&page=1` 요청이 딱 한 번만 나가는지입니다. 표 마지막에 어떤 주문이 표시되는지만 보면, 중복으로 나간 요청을 놓치기 쉽습니다.

### React 개발 환경에서는 왜 API가 두 번 요청될까?

페이지를 막 열고 아무것도 누르지 않았는데 파라미터가 완전히 같은 요청이 두 개 보인다면, 애플리케이션 루트 노드에 `StrictMode`(엄격 모드)가 켜져 있는지 확인해 보세요. 개발 환경에서 React는 컴포넌트가 처음 마운트될 때 Effect의 설정과 정리를 한 번 더 실행합니다. Effect 안에서 `load`를 호출하고 있다면 조회가 두 번 보일 수 있습니다.

앞에서 본 두 요청은 체크한 뒤에 나갔고 페이지 번호까지 달랐으므로, 엄격 모드를 꺼도 소용이 없습니다.

**인터페이스가 계속 조회되고 있다면?**

저는 먼저 `useEffect`의 의존성 배열을 확인합니다. 예를 들어 의존성이 `[query, load]`이고 `load`가 컴포넌트 함수 안에 정의되어 있다고 해 봅시다. 요청이 돌아와 목록을 갱신하면 컴포넌트가 다시 렌더링되고, `load` 함수가 새로 만들어집니다. React가 `Object.is`로 비교해 보면 `load`가 바뀌었으므로 Effect를 다시 실행합니다.

Effect에서만 쓰는 함수라면 정의를 Effect 안으로 옮기면 됩니다. 중복 요청을 피하겠다고 의존성 배열을 곧바로 `[]`로 바꾸지는 마세요. 그러면 조회 조건이 바뀌어도 Effect가 따라서 실행되지 않습니다.

## 컴포넌트와 상태

### 객체의 속성을 수정했는데 왜 화면이 갱신되지 않을까?

아래 두 코드는 모두 객체의 `page`를 1에서 2로 바꾸지만, 화면에서 보이는 결과는 다릅니다.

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

Vue에서는 템플릿이 `query.page`를 사용하고 있다면, `query.value.page++`를 실행한 뒤 화면의 페이지 번호가 2로 바뀝니다. 다만 **페이지 번호가 바뀌어도 처음에 본 `watch(query, ...)`는 새 조회를 보내지 않습니다.**

여기서 `query`는 ref이고, `watch`는 기본적으로 `query.value` 전체의 변화를 감시합니다. `page` 속성만 수정하면 `query.value`는 여전히 원래 객체입니다. 처음처럼 새 객체로 교체해 `query.value = { ...query.value, page: query.value.page + 1 }`로 쓸 수 있습니다. 페이지 번호만 신경 쓴다면 `watch(() => query.value.page, (page) => loadPage(page))`처럼 직접 감시할 수도 있습니다.

React에서는 `setQuery`에 전달한 것이 여전히 원래 객체입니다. React는 `Object.is`로 이전 상태와 새 상태를 비교하고, 둘이 같다고 판단하면 이번 업데이트를 건너뜁니다. 그래서 콘솔에는 페이지 번호가 2로 찍히지만 화면에는 여전히 1이 표시됩니다. `nextPage`의 두 줄을 아래 한 줄로 바꾸면 됩니다.

```jsx
setQuery((prev) => ({ ...prev, page: prev.page + 1 }));
```

React의 `useRef`도 주의해야 합니다. `ref.current`를 수정하는 것만으로는 리렌더링이 일어나지 않으므로, 마지막 요청의 일련번호를 저장하는 데 적합합니다. 화면에 표시해야 하는 페이지 번호는 `useState`로 저장하기를 권합니다.

### 1을 더하는 코드를 연속으로 3번 실행하면 결과는 항상 3일까?

앞에서 `setQuery`를 호출한 뒤 바로 다음 줄에서 읽은 페이지 번호는 이전 값이었습니다. 조회 조건을 숫자 하나로 단순화해 보겠습니다. 초기값은 0이고, 버튼을 한 번 클릭하면 아래의 `increment`가 실행됩니다.

::: code-tabs#vue-react

@tab Vue 3

```js
const count = ref(0);

function increment() {
  count.value++;
  count.value++;
  count.value++;
  console.log(count.value);
}
```

@tab React

```jsx
const [count, setCount] = useState(0);

function increment() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
  console.log(count);
}
```

:::

| 관찰 항목                    | Vue 3 | React |
| ---------------------------- | ----- | ----- |
| 클릭 전 버튼에 표시된 숫자   | 0     | 0     |
| `increment`에서 출력한 값    | 3     | 0     |
| 화면 갱신 후 버튼의 숫자     | 3     | 1     |

Vue 코드는 이해하기 쉽습니다. `count.value`는 자증할 때마다 최신 값을 읽을 수 있습니다. 다만 **데이터가 갱신되었다고 해서 DOM이 이미 갱신된 것은 아닙니다.** Vue가 이번 DOM 갱신을 마친 뒤에 버튼의 텍스트를 가져오고 싶다면, 비동기 함수에서 `await nextTick()`을 실행하면 됩니다.

React가 렌더링할 때마다 받는 상태는 한 장의 스냅숏이라고 이해할 수 있습니다. 이번 클릭에서 실행된 `increment` 함수 안의 `count` 값은 계속 0입니다. 따라서 `setCount(count + 1)`을 세 번 호출하는 것은 `setCount(1)`을 세 번 실행하는 것과 같습니다.

이전 결과에 이어서 계속 1씩 더하고 싶다면, `setCount`에 업데이트 함수를 전달하면 됩니다.

```jsx
function increment() {
  setCount((n) => n + 1);
  setCount((n) => n + 1);
  setCount((n) => n + 1);
}
```

![값을 직접 전달할 때와 업데이트 함수를 전달할 때, React가 3번의 업데이트를 각각 어떻게 처리하는지](./images/vue-react-for-backend/react-update-queue.svg)

이 세 함수가 차례로 받는 `n`은 각각 0, 1, 2입니다. 그림의 1과 2는 React가 업데이트 큐를 처리하면서 계산한 중간 결과이며, 버튼의 숫자는 0에서 곧바로 3으로 바뀝니다.

### 입력란의 내용을 바꿨지만 아직 조회를 누르지 않았다면, 페이지를 넘길 때 어떤 키워드를 써야 할까?

"조회"를 클릭해야 새 필터 조건이 적용되도록 약속했다면, 페이지 이동은 마지막으로 제출한 키워드를 그대로 써야 합니다. 예를 들어 `Java`를 먼저 검색하고 입력란을 `Go`로 바꾼 뒤 "조회"를 누르지 않고 페이지를 넘기면, `Java`의 2페이지가 보여야 합니다.

![입력란에는 Go가 있지만, 페이지 이동은 여전히 Java의 2페이지를 조회함](../images/oss/github/javaguide/full-stack/draft-vs-applied-query.webp)

**입력 중인 조건과 이미 제출한 조건은 따로 저장하기를 권합니다.** 여기서는 `draft`에 입력란의 내용을 저장하고, `query`에 제출된 조건과 페이지 번호를 저장합니다. 처음과 마찬가지로 `query`가 바뀔 때 `watch`나 `useEffect`가 조회를 보냅니다. 아래에서는 요청을 보내는 코드와 페이지네이션을 생략했습니다.

::: code-tabs#vue-react

@tab Vue 3

```vue
<script setup>
const draft = ref("");
const query = ref({ keyword: "", page: 1 });

function search() {
  query.value = { keyword: draft.value.trim(), page: 1 };
}

function changePage(page) {
  query.value = { ...query.value, page };
}
</script>

<template>
  <input v-model="draft" />
  <button @click="search">查询</button>
</template>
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

return (
  <>
    <input value={draft} onChange={(e) => setDraft(e.target.value)} />
    <button onClick={search}>查询</button>
  </>
);
```

:::

Vue의 `v-model`과 여기 있는 React의 `onChange`는 모두 `draft`만 갱신합니다. "조회"를 클릭해야 비로소 새 키워드가 `query`에 기록되고, 페이지 번호가 1로 초기화됩니다. `changePage`는 페이지 번호만 수정합니다.

이 로직을 점검할 때는 Network의 요청 파라미터와 대조해 보면 좋습니다.

- 입력란을 `Go`로 바꾸고 "조회"를 누르지 않은 채 페이지를 넘기면, 요청 파라미터는 `keyword=Java&page=2`여야 합니다.
- 이어서 "조회"를 누르면 이번에는 `keyword=Go&page=1`이어야 합니다.
- 입력란을 비우고 조회할 때는 이전의 `Go`도 지워져야 합니다. 여기서 `||`로 빈 문자열을 이전 키워드로 대체해 버리면 필터를 해제할 수 없게 됩니다.

"전체 내보내기"는 현재 목록의 조회 결과를 내보내야 하므로 마찬가지로 `query`를 읽어야 하며, 다만 [페이지 파라미터는 제거](./javascript-typescript-for-backend.md#pick과-omit으로-객체의-속성을-삭제할-수-있을까)해야 합니다.

## 같은 데이터는 어느 컴포넌트에 두어야 할까?

### 형제 컴포넌트는 데이터를 어떻게 공유할까? 반드시 상태 관리 라이브러리를 써야 할까?

꼭 그렇지는 않습니다. 테이블에서 사용자를 체크하고 툴바에 선택된 인원 수를 표시한다면, 선택된 사용자 ID 배열 `selectedIds`를 둘의 공통 부모 컴포넌트에 두는 것으로 충분합니다. 이런 방식을 **상태 끌어올리기(Lifting State Up)**라고도 부릅니다.

![부모 컴포넌트가 선택된 사용자 ID를 테이블에, 인원 수를 툴바에 전달함](../images/oss/github/javaguide/full-stack/lift-shared-state.webp)

::: code-tabs#vue-react

@tab Vue 3

```vue
<UserTable :selected-ids="selectedIds" @change="handleChange" />
<Toolbar :count="selectedIds.length" />
```

@tab React

```jsx
<>
  <UserTable selectedIds={selectedIds} onChange={handleChange} />
  <Toolbar count={selectedIds.length} />
</>
```

:::

부모 컴포넌트는 props로 `selectedIds`를 테이블에 전달하고, 인원 수 `selectedIds.length`를 툴바에 전달합니다.

`UserTable`에서 `emit("change", ids)`(Vue) 또는 `onChange(ids)`(React)를 검색하면, 테이블이 부모 컴포넌트에 알리는 위치를 찾을 수 있습니다. 이어서 부모 컴포넌트의 `handleChange`를 보면, 이 함수가 `selectedIds`를 갱신하고 툴바에 표시되는 인원 수도 따라서 바뀝니다.

저는 이 체크 기록을 곧바로 전역에 두는 것을 권하지 않습니다. 한 페이지에 테이블이 여러 개 있을 수 있고, 각 테이블은 대응하는 툴바와 기록 하나만 공유하면 되므로 테이블 간의 체크는 서로 영향을 주지 않습니다.

### 이미 사용자 목록이 있는데 사용자 수를 따로 저장해야 할까?

기존 데이터로 계산해 낼 수 있는 값은 보통 따로 한 부 더 저장하지 않습니다. 예를 들어 `users`에 모든 사용자 정보가 있다면, 활성화된 사용자 수를 세는 것은 바로 계산하면 됩니다. 이렇게 하면 사용자를 추가·삭제·수정할 때 `enabledCount`를 다시 갱신하는 것을 기억하지 않아도 됩니다.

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

Vue의 계산된 속성 `computed`는 반응형 의존성을 기준으로 계산 결과를 캐시합니다. React 함수 컴포넌트는 다시 렌더링될 때 위 줄의 코드를 다시 실행합니다.

**백엔드에서 페이징을 하는 경우, `users`에는 현재 페이지의 데이터만 들어 있습니다.** 이때 API가 반환한 `total`을 바로 읽어도 되는지는 이번 조회에 어떤 조건을 썼는지에 달려 있습니다.

![활성화된 사용자를 조회할 때와 전체 사용자를 조회할 때, total은 각각 12와 25](./images/vue-react-for-backend/filtered-total.svg)

활성화된 사용자만 조회하면, 2페이지에 레코드가 2건뿐이더라도 `total`은 우리가 원하는 12가 됩니다. 전체 사용자를 조회할 때는 `total`이 25가 됩니다. 이때 활성화된 사용자의 총 인원을 알고 싶다면, 백엔드가 통계 값을 하나 더 반환하게 하거나 따로 한 번 더 조회해야 합니다.

### 리스트를 렌더링할 때 왜 key를 지정해야 하나요?

리스트의 `key`는 각 항목을 식별하는 데 사용합니다. 리스트에서 항목이 추가, 삭제되거나 순서가 바뀐다면, 데이터 자체의 고유 ID를 `key`로 사용하는 것을 권장합니다.

첫 번째 행 A를 삭제한 뒤 B와 C의 인덱스가 어떻게 달라지는지 살펴보겠습니다.

| 인덱스 | 삭제 전 | 삭제 후 |
| ------ | ------- | ------- |
| 0      | A       | B       |
| 1      | B       | C       |
| 2      | C       | —       |

인덱스를 `key`로 사용하면, 원래 인덱스가 1이던 행 컴포넌트가 재사용되어 C를 표시할 수 있습니다. 각 행의 메모가 행 컴포넌트 내부에 저장되어 있다면, 방금 B에 입력한 메모가 C 행으로 넘어가 버립니다.

Vue에서는 행 컴포넌트에 `:key="user.id"`를 추가하고, React에서는 `key={user.id}`로 작성합니다. 이렇게 하면 B의 위치가 바뀌어도 프레임워크가 B를 알아볼 수 있고, 원래 입력했던 메모도 B 행에 그대로 남아 있습니다.

### 사용자를 전환했는데 왜 편집 상자에 이전 사용자의 내용이 남아 있나요?

리스트에서는 각 행의 상태를 유지하고 싶지만, 사용자를 전환할 때는 반대로 편집 상자의 초안을 비우고 싶을 수 있습니다.

`Editor`가 자체적으로 `ref("")` 또는 `useState("")`로 메모를 저장하고 있는데 전달받는 `userId`만 바뀌면, 컴포넌트의 위치와 타입은 그대로이므로 기존 컴포넌트가 재사용되고 내부의 메모도 그대로 남습니다. 이럴 때는 사용자 ID를 `key`로도 함께 지정하면 됩니다.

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

![userId를 key로 사용하면 사용자 전환 시 편집 상자가 다시 생성됩니다](./images/vue-react-for-backend/component-key.svg)

Vue와 React 모두 `key`가 바뀌면 편집 상자 전체를 새로 생성합니다. **컴포넌트 내부에 저장하지 않았던 내용은 사라지며, 다시 돌아가도 되찾을 수 없습니다.** 사용자별로 초안을 보관하고 싶다면 초안을 부모 컴포넌트에 두고 사용자 ID별로 저장하고 읽어 오면 됩니다.

편집 상자를 닫았다가 다시 열 때 메모가 유지되는지도 컴포넌트가 아직 존재하는지에 달려 있습니다. Vue의 `v-show`는 편집 상자를 숨기기만 합니다. 반면 `v-if`나 React의 `{visible && <Editor />}`를 사용하면 닫을 때 컴포넌트가 언마운트되므로, 컴포넌트 내부에 저장된 메모도 함께 사라집니다.

## 컴포넌트가 전환될 때 이전 요청은 어떻게 처리하나요?

### 리스트 페이지를 벗어났는데 왜 백엔드가 5초마다 요청을 받나요?

리스트 페이지에서 `setInterval`로 5초마다 새로고침한다면, 컴포넌트가 언마운트될 때 `clearInterval`을 호출해야 합니다. 그렇지 않으면 기존 타이머가 계속 실행되고, 리스트 페이지로 돌아오면 타이머가 또 하나 생성되어 5초마다 요청이 두 번씩 나갑니다.

아래의 `refresh`는 다른 모듈에서 가져온 새로고침 메서드입니다.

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

Vue의 작성 방식은 비교적 직관적입니다. 마운트될 때 타이머를 만들고, 언마운트될 때 타이머를 제거합니다. React의 `useEffect`는 함수를 반환할 수 있는데, 이 함수가 바로 **정리 함수(cleanup function)**입니다.

![리스트 컴포넌트가 언마운트될 때 타이머를 제거합니다](../images/oss/github/javaguide/full-stack/interval-cleanup.webp)

리스트 페이지를 벗어났다고 해서 컴포넌트가 반드시 언마운트되는 것은 아닙니다. Vue에서 `<KeepAlive>`로 컴포넌트를 캐싱하면, 페이지를 전환할 때 컴포넌트가 비활성화만 될 수도 있습니다. 이럴 때는 `onDeactivated`에서 타이머를 멈추고 `onActivated`에서 다시 시작하면 됩니다.

### 먼저 보낸 요청이 나중에 반환될 때, 오래된 데이터가 새 데이터를 덮어쓰지 않게 하려면?

사용자 A의 상세 페이지에서 사용자 B로 전환했는데, B의 정보가 먼저 반환되고 A의 정보가 나중에 반환되었다고 가정해 보겠습니다. 요청이 끝날 때마다 곧바로 화면을 갱신하면, 최종적으로 보이는 것은 오히려 A의 정보입니다.

[요청에 일련번호를 붙이는 방법](./frontend-backend-interaction-interview-questions.md#디바운스를-적용했는데도-요청-순서가-뒤바뀌는-문제가-생기는-이유는) 외에도 정리 함수를 활용할 수 있습니다. 상세 컴포넌트가 언마운트되지 않더라도, 다음 조회를 시작하기 전에 이전 조회의 결과를 무효화할 수 있습니다.

아래의 `userId`는 부모 컴포넌트에서 전달받습니다. `getUser`는 다른 모듈에서 가져온 조회 메서드로, 성공하면 사용자 객체를 반환하고 실패하면 예외를 던집니다. `result`는 로딩 상태, 사용자 정보, 오류 메시지를 저장합니다.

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

- Vue의 `watch`는 콜백의 세 번째 인자인 `onCleanup`으로 정리 함수를 등록합니다. 여기서는 `() => props.userId`를 감시한다는 점에 주의하세요. `watch(props.userId, ...)`처럼 쓰면 전달되는 것은 현재 ID의 값일 뿐이므로, 이 속성이 이후에 바뀌는 것을 감지할 수 없습니다.
- React의 `useEffect`는 `userId`가 바뀌면 다시 조회합니다. 콜백은 정리 함수를 반환하거나 아무것도 반환하지 않아야 하므로, 비동기 조회는 `load`에 따로 작성했습니다. 콜백 자체를 `async` 함수로 작성하면 반환값이 Promise가 되어 버립니다.

두 방식 모두 다음 콜백이 실행되기 전과 컴포넌트가 언마운트될 때 정리 함수를 호출합니다. 여기서 JavaScript의 클로저가 활용됩니다. **조회마다 자신만의 `ignore` 변수를 가지기 때문입니다.**

![사용자를 전환하면 A의 ignore는 true가 되고 B의 ignore는 여전히 false입니다](./images/vue-react-for-backend/ignore-per-request.svg)

B로 전환하면 정리 함수가 A의 `ignore`를 `true`로 바꿉니다. 그 후에는 A의 요청이 성공하든 실패하든 화면을 더 이상 갱신하지 않습니다. 요청 자체는 정상적으로 종료될 수 있으며, `fetch`를 사용한다면 `AbortController`를 함께 사용해 더 이상 필요 없는 조회를 취소할 수도 있습니다.

**오래된 요청이 더 이상 화면에 영향을 주지 않는지 어떻게 검증하나요?**

테스트가 1초만 기다렸다가 화면에 B가 표시된 것을 확인하고 끝난다면, 그 시점에는 A가 아직 반환되지 않았을 수 있습니다. 이 경우 코드에서 `ignore` 판단을 제거해도 테스트는 통과합니다.

![테스트가 끝난 뒤 오래된 요청 A의 결과가 B를 덮어씁니다](./images/vue-react-for-backend/early-assertion.svg)

더 확실한 방법은 테스트에서 두 요청의 반환 순서를 직접 제어하는 것입니다. 먼저 B를 반환시키고 화면에 B의 정보가 표시되기를 기다린 다음, A를 반환시킵니다. **화면이 A의 응답을 처리할 때까지 기다린 뒤 한 번 더 확인했을 때도 여전히 B가 표시되어야 합니다.**

오래된 요청이 실패하는 경우에도 마찬가지로, 화면이 예외를 처리한 뒤에 확인해야 합니다.

- A가 먼저 실패하고 B는 아직 조회가 끝나지 않은 경우: 화면에는 계속 "로딩 중"이 표시되어야 합니다. "로딩 중"을 끄는 동작을 `finally`로 옮기면서 `ignore` 판단을 빠뜨리면, A가 B의 "로딩 중"을 너무 일찍 꺼 버릴 수 있습니다.
- B가 먼저 성공하고 A가 나중에 실패하는 경우: 화면에는 계속 B의 정보가 표시되어야 합니다. `try` 안에서만 `ignore`를 판단하면, B의 정보가 A의 오류 메시지로 교체될 수 있습니다.

<!-- @include: @article-footer.snippet.md -->
