---
title: InnoDB 스토리지 엔진의 MVCC 구현
description: InnoDB 스토리지 엔진이 MVCC를 구현하는 원리를 깊이 있게 분석합니다. 숨겨진 컬럼, undo log 버전 체인, ReadView 메커니즘, 스냅샷 읽기와 현재 읽기의 차이를 상세히 설명하여 MySQL이 트랜잭션 격리를 어떻게 구현하는지 이해할 수 있습니다.
category: 데이터베이스
tag:
  - MySQL
head:
  - - meta
    - name: keywords
      content: MVCC,다중 버전 동시성 제어,InnoDB,스냅샷 읽기,현재 읽기,일관성 뷰,ReadView,undo log,숨겨진 컬럼,트랜잭션 격리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/innodb-implementation-of-mvcc.md

## 다중 버전 동시성 제어 (Multi-Version Concurrency Control)

MVCC는 여러 동시 트랜잭션이 데이터베이스를 동시에 읽고 쓸 때 데이터의 일관성과 격리성을 유지하기 위한 동시성 제어 메커니즘입니다. 각 데이터 행에 대해 여러 버전의 데이터를 유지하는 방식으로 구현됩니다. 트랜잭션이 데이터를 수정하면 InnoDB는 **현재 데이터 행을 직접 갱신**하고(제자리 갱신), **이전 버전 데이터는 Undo Log에 저장**합니다. 다른 트랜잭션이 스냅샷 읽기(Snapshot Read)를 할 때는 **ReadView**와 **Undo Log**의 버전 체인을 바탕으로 그 데이터의 특정 시점의 일관성 있는 뷰를 읽게 되므로, 읽기 작업이 쓰기 작업에 막히는 일을 피할 수 있습니다.

1、읽기 작업(SELECT):

트랜잭션이 읽기 작업을 실행하면 스냅샷 읽기를 사용합니다. 스냅샷 읽기는 트랜잭션이 시작될 때 데이터베이스의 상태를 기준으로 만들어지므로, 트랜잭션은 다른 트랜잭션이 아직 커밋하지 않은 수정 내용을 읽지 않습니다. 구체적인 동작은 다음과 같습니다.

- 읽기 작업에서 트랜잭션은 조건에 맞는 데이터 행을 찾고, 자신의 트랜잭션 시작 시점에 맞는 데이터 버전을 골라 읽습니다.
- 어떤 데이터 행에 여러 버전이 있으면, 트랜잭션은 자신의 시작 시점보다 늦지 않은 가장 최신 버전을 선택하여, 트랜잭션이 시작되기 전에 이미 존재하던 데이터만 읽도록 보장합니다.
- 트랜잭션이 읽는 것은 스냅샷 데이터이므로, 다른 동시 트랜잭션이 데이터 행을 수정하더라도 현재 트랜잭션의 읽기 작업에는 영향을 주지 않습니다.

2、쓰기 작업(INSERT, UPDATE, DELETE):

트랜잭션이 쓰기 작업을 실행하면 새로운 데이터 버전을 생성하고, 수정된 데이터를 데이터베이스에 씁니다. 구체적인 동작은 다음과 같습니다.

- 쓰기 작업에서 트랜잭션은 수정할 데이터 행에 대해 새 버전을 만들고, 수정된 데이터를 새 버전에 씁니다.
- 새 버전의 데이터에는 현재 트랜잭션의 버전 번호가 붙어, 다른 트랜잭션이 해당 버전의 데이터를 올바르게 읽을 수 있습니다.
- 원본 버전의 데이터는 그대로 남아 있어 다른 트랜잭션이 스냅샷 읽기에 사용할 수 있으며, 이로써 다른 트랜잭션이 현재 트랜잭션의 쓰기 작업에 영향을 받지 않음이 보장됩니다.

3、트랜잭션 커밋과 롤백:

- 트랜잭션이 커밋되면 그 트랜잭션이 수행한 수정 내용이 데이터베이스의 최신 버전이 되고 다른 트랜잭션에게도 보이게 됩니다.
- 트랜잭션이 롤백되면 그 트랜잭션이 수행한 수정 내용이 취소되어 다른 트랜잭션에게 보이지 않습니다.

4、버전 회수:

데이터베이스의 버전이 무한정 늘어나는 것을 막기 위해 MVCC는 주기적으로 버전을 회수합니다. 회수 메커니즘은 더 이상 필요하지 않은 이전 버전 데이터를 삭제하여 공간을 확보합니다.

MVCC는 데이터의 여러 버전을 만들고 스냅샷 읽기를 사용해 동시성 제어를 구현합니다. 읽기 작업은 이전 버전 데이터의 스냅샷을 사용하고, 쓰기 작업은 새 버전을 만들며, 원본 버전이 계속 사용 가능하도록 보장합니다. 이렇게 하면 서로 다른 트랜잭션이 어느 정도 동시에 실행되면서도 서로 간섭하지 않으므로 데이터베이스의 동시 처리 성능과 데이터 일관성이 높아집니다.

## 일관성 비잠금 읽기와 잠금 읽기

### 일관성 비잠금 읽기

[**일관성 비잠금 읽기(Consistent Nonlocking Reads)**](https://dev.mysql.com/doc/refman/5.7/en/innodb-consistent-read.html)를 구현하는 일반적인 방법은 버전 번호나 타임스탬프 필드를 추가하고, 데이터를 갱신할 때 버전 번호를 +1 하거나 타임스탬프를 갱신하는 것입니다. 조회할 때 현재 볼 수 있는 버전 번호와 해당 레코드의 버전 번호를 비교하여, 레코드의 버전이 볼 수 있는 버전보다 작으면 그 레코드는 보이는 것으로 판단합니다.

`InnoDB` 스토리지 엔진에서 [다중 버전 제어(multi versioning)](https://dev.mysql.com/doc/refman/5.7/en/innodb-multi-versioning.html)가 바로 비잠금 읽기의 구현입니다. 읽으려는 행에서 `DELETE`나 `UPDATE` 작업이 진행 중이더라도 읽기 작업은 행 락이 해제되기를 기다리지 않습니다. 대신 `InnoDB` 스토리지 엔진은 그 행의 스냅샷 데이터를 읽습니다. 이처럼 과거 데이터를 읽는 방식을 스냅샷 읽기(snapshot read)라고 부릅니다.

`Repeatable Read`와 `Read Committed` 두 격리 수준에서 일반 `select` 문(`select ... lock in share mode`, `select ... for update`는 제외)을 실행하면 `일관성 비잠금 읽기(MVCC)`를 사용합니다. 그리고 `Repeatable Read`에서는 `MVCC`가 반복 읽기를 구현하고 Phantom Read를 일부 방지합니다.

### 잠금 읽기

다음 문을 실행하면 [**잠금 읽기(Locking Reads)**](https://dev.mysql.com/doc/refman/5.7/en/innodb-locking-reads.html)입니다.

- `select ... lock in share mode`
- `select ... for update`
- `insert`, `update`, `delete` 작업

잠금 읽기에서는 데이터의 최신 버전을 읽으며, 이런 읽기를 `현재 읽기(current read)`라고도 부릅니다. 잠금 읽기는 읽은 레코드에 락을 겁니다.

- `select ... lock in share mode`: 레코드에 `S` 락을 겁니다. 다른 트랜잭션도 `S` 락은 걸 수 있지만, `x` 락을 걸려고 하면 블로킹됩니다.

- `select ... for update`, `insert`, `update`, `delete`: 레코드에 `X` 락을 걸며, 다른 트랜잭션은 어떤 락도 걸 수 없습니다.

일관성 비잠금 읽기에서는 읽으려는 레코드에 이미 다른 트랜잭션이 `X` 락을 걸어 두었더라도 그 레코드를 읽을 수 있으며, 이때 읽는 것은 스냅샷 데이터입니다. 앞에서 `Repeatable Read`의 `MVCC`가 Phantom Read를 일부 방지한다고 했는데, 여기서 "일부"란 `일관성 비잠금 읽기`의 경우 첫 번째 조회 이전에 삽입된 데이터만 읽을 수 있다는 뜻입니다(Read View로 데이터 가시성을 판단하며, Read View는 첫 번째 조회 시 생성됩니다). 하지만! `현재 읽기`는 매번 최신 데이터를 읽기 때문에, 두 조회 사이에 다른 트랜잭션이 데이터를 삽입하면 Phantom Read가 발생합니다. 그래서 **`InnoDB`는 `Repeatable Read`를 구현할 때 현재 읽기를 실행하면 읽은 레코드에 `Next-key Lock`을 사용하여, 다른 트랜잭션이 간격(gap) 사이에 데이터를 삽입하지 못하도록 막습니다.**

## InnoDB의 MVCC 구현

`MVCC`의 구현은 **숨겨진 필드, Read View, undo log**에 의존합니다. 내부 구현에서 `InnoDB`는 데이터 행의 `DB_TRX_ID`와 `Read View`로 데이터의 가시성을 판단하고, 보이지 않으면 데이터 행의 `DB_ROLL_PTR`로 `undo log`에 있는 과거 버전을 찾아갑니다. 트랜잭션마다 읽는 데이터 버전이 다를 수 있으며, 같은 트랜잭션 안에서 사용자는 그 트랜잭션이 `Read View`를 만들기 전에 이미 커밋된 수정 내용과 그 트랜잭션 자신이 한 수정 내용만 볼 수 있습니다.

### 숨겨진 필드

내부적으로 `InnoDB` 스토리지 엔진은 각 행의 데이터에 세 개의 [숨겨진 필드](https://dev.mysql.com/doc/refman/5.7/en/innodb-multi-versioning.html)를 추가합니다.

- `DB_TRX_ID(6바이트)`: 이 행을 마지막으로 삽입하거나 갱신한 트랜잭션 id를 나타냅니다. 또한 `delete` 작업은 내부적으로 갱신으로 취급되며, 다만 레코드 헤더 `Record header`의 `deleted_flag` 필드에 삭제됨으로 표시합니다.
- `DB_ROLL_PTR(7바이트)` 롤백 포인터로, 이 행의 `undo log`를 가리킵니다. 이 행이 갱신되지 않았다면 비어 있습니다.
- `DB_ROW_ID(6바이트)`: 기본 키가 설정되어 있지 않고 테이블에 NOT NULL 유니크 인덱스도 없는 경우, `InnoDB`는 이 id를 사용해 클러스터드 인덱스를 생성합니다.

### ReadView

```c
class ReadView {
  /* ... */
private:
  trx_id_t m_low_limit_id;      /* 이 ID보다 크거나 같은 트랜잭션은 모두 보이지 않음 */

  trx_id_t m_up_limit_id;       /* 이 ID보다 작은 트랜잭션은 모두 보임 */

  trx_id_t m_creator_trx_id;    /* 이 Read View를 생성한 트랜잭션 ID */

  trx_id_t m_low_limit_no;      /* 트랜잭션 Number, 이 Number보다 작은 Undo Logs는 모두 Purge 가능 */

  ids_t m_ids;                  /* Read View 생성 시점의 활성 트랜잭션 목록 */

  m_closed;                     /* Read View의 close 여부 표시 */
}
```

[`Read View`](https://github.com/facebook/mysql-8.0/blob/8.0/storage/innobase/include/read0types.h#L298)는 주로 가시성 판단에 사용되며, "현재 이 트랜잭션에게 보이지 않는 다른 활성 트랜잭션"이 저장되어 있습니다.

주요 필드는 다음과 같습니다.

- `m_low_limit_id`: 지금까지 나온 가장 큰 트랜잭션 ID+1, 즉 다음에 할당될 트랜잭션 ID입니다. 이 ID보다 크거나 같은 데이터 버전은 모두 보이지 않습니다.
- `m_up_limit_id`: 활성 트랜잭션 목록 `m_ids`에서 가장 작은 트랜잭션 ID입니다. `m_ids`가 비어 있으면 `m_up_limit_id`는 `m_low_limit_id`입니다. 이 ID보다 작은 데이터 버전은 모두 보입니다.
- `m_ids`: `Read View`가 생성될 때 아직 커밋하지 않은 다른 활성 트랜잭션 ID 목록입니다. `Read View`를 만들 때 현재 커밋되지 않은 트랜잭션 ID를 기록해 두므로, 이후에 그 트랜잭션들이 레코드 행의 값을 수정하더라도 현재 트랜잭션에게는 보이지 않습니다. `m_ids`에는 현재 트랜잭션 자신과 이미 커밋된 트랜잭션(메모리에 있는 것)은 포함되지 않습니다.
- `m_creator_trx_id`: 이 `Read View`를 생성한 트랜잭션 ID입니다.

**트랜잭션 가시성 도식**([이미지 출처](https://leviathan.vip/2019/03/20/InnoDB%E7%9A%84%E4%BA%8B%E5%8A%A1%E5%88%86%E6%9E%90-MVCC/#MVCC-1)):

![trans_visible](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/trans_visible.png)

### undo-log

`undo log`에는 주로 두 가지 역할이 있습니다.

- 트랜잭션이 롤백될 때 데이터를 수정 이전의 모습으로 되돌리는 데 사용됩니다.
- 다른 하나는 `MVCC`입니다. 레코드를 읽을 때 그 레코드가 다른 트랜잭션에 의해 점유되어 있거나 현재 버전이 이 트랜잭션에게 보이지 않으면, `undo log`를 통해 이전 버전의 데이터를 읽을 수 있고, 이로써 비잠금 읽기를 구현합니다.

**`InnoDB` 스토리지 엔진에서 `undo log`는 `insert undo log`와 `update undo log` 두 가지로 나뉩니다.**

1. **`insert undo log`**: `insert` 작업에서 생성되는 `undo log`입니다. `insert`로 삽입된 레코드는 트랜잭션 자신에게만 보이고 다른 트랜잭션에게는 보이지 않으므로, 이 `undo log`는 트랜잭션 커밋 후 바로 삭제할 수 있습니다. `purge` 작업이 필요하지 않습니다.

**`insert` 시 데이터의 초기 상태:**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/317e91e1-1ee1-42ad-9412-9098d5c6a9ad.png)

2. **`update undo log`**: `update` 또는 `delete` 작업에서 생성되는 `undo log`입니다. 이 `undo log`는 `MVCC` 메커니즘에 사용될 수 있으므로 트랜잭션 커밋 시점에 바로 삭제할 수 없습니다. 커밋할 때 `undo log` 링크드 리스트에 넣어 두고, `purge 스레드`가 최종적으로 삭제하기를 기다립니다.

**데이터가 처음 수정되었을 때:**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/c52ff79f-10e6-46cb-b5d4-3c9cbcc1934a.png)

**데이터가 두 번째로 수정되었을 때:**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/6a276e7a-b0da-4c7b-bdf7-c0c7b7b3b31c.png)

서로 다른 트랜잭션이든 같은 트랜잭션이든 같은 레코드 행을 수정하면 그 레코드 행의 `undo log`가 하나의 링크드 리스트가 됩니다. 체인의 머리가 가장 최신 레코드이고, 꼬리가 가장 오래된 이전 레코드입니다.

### 데이터 가시성 알고리즘

`InnoDB` 스토리지 엔진에서는 새 트랜잭션을 만든 뒤 각 `select` 문을 실행하기 전에 스냅샷(Read View)을 생성하며, **스냅샷에는 현재 데이터베이스 시스템에서 활성 상태(commit되지 않은)인 트랜잭션의 ID 번호가 저장됩니다.** 간단히 말하면 시스템에서 현재 이 트랜잭션이 보면 안 되는 다른 트랜잭션 ID 목록(즉 m_ids)이 저장되는 것입니다. 사용자가 이 트랜잭션에서 어떤 레코드 행을 읽으려 하면 `InnoDB`는 그 레코드 행의 `DB_TRX_ID`를 `Read View`의 여러 변수 및 현재 트랜잭션 ID와 비교하여 가시성 조건을 만족하는지 판단합니다.

[구체적인 비교 알고리즘](https://github.com/facebook/mysql-8.0/blob/8.0/storage/innobase/include/read0types.h#L161)은 다음과 같습니다([이미지 출처](https://leviathan.vip/2019/03/20/InnoDB%E7%9A%84%E4%BA%8B%E5%8A%A1%E5%88%86%E6%9E%90-MVCC/#MVCC-1)).

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/8778836b-34a8-480b-b8c7-654fe207a8c2.png)

1. 레코드의 DB_TRX_ID < m_up_limit_id이면, 이 행을 가장 최근에 수정한 트랜잭션(DB_TRX_ID)이 현재 트랜잭션이 스냅샷을 만들기 전에 이미 커밋했다는 뜻이므로, 이 레코드 행의 값은 현재 트랜잭션에게 보입니다.

2. DB_TRX_ID >= m_low_limit_id이면, 이 행을 가장 최근에 수정한 트랜잭션(DB_TRX_ID)이 현재 트랜잭션이 스냅샷을 만든 이후에 이 행을 수정했다는 뜻이므로, 이 레코드 행의 값은 현재 트랜잭션에게 보이지 않습니다. 5단계로 넘어갑니다.

3. m_ids가 비어 있으면, 이 행을 수정한 트랜잭션이 현재 트랜잭션이 스냅샷을 만들기 전에 이미 커밋했다는 뜻이므로, 이 레코드 행의 값은 현재 트랜잭션에게 보입니다.

4. m_up_limit_id <= DB_TRX_ID < m_low_limit_id이면, 이 행을 가장 최근에 수정한 트랜잭션(DB_TRX_ID)이 현재 트랜잭션이 스냅샷을 만들 때 "활성 상태"이거나 "커밋된 상태"였을 수 있다는 뜻입니다. 따라서 활성 트랜잭션 목록 m_ids에서 찾아봐야 합니다(소스 코드에서는 정렬되어 있으므로 이진 탐색을 사용합니다).

   - 활성 트랜잭션 목록 m_ids에서 DB_TRX_ID를 찾을 수 있다면, ① 현재 트랜잭션이 스냅샷을 만들기 전에 이 레코드 행의 값이 트랜잭션 ID가 DB_TRX_ID인 트랜잭션에 의해 수정되었지만 커밋되지 않았거나, ② 현재 트랜잭션이 스냅샷을 만든 뒤에 이 레코드 행의 값이 트랜잭션 ID가 DB_TRX_ID인 트랜잭션에 의해 수정되었다는 뜻입니다. 이런 경우 이 레코드 행의 값은 현재 트랜잭션에게 모두 보이지 않습니다. 5단계로 넘어갑니다.

   - 활성 트랜잭션 목록에서 찾을 수 없다면, "id가 trx_id인 트랜잭션"이 "해당 레코드 행의 값"을 수정한 뒤 "현재 트랜잭션"이 스냅샷을 만들기 전에 이미 커밋했다는 뜻이므로, 그 레코드 행은 현재 트랜잭션에게 보입니다.

5. 해당 레코드 행의 DB_ROLL_PTR 포인터가 가리키는 `undo log`에서 스냅샷 레코드를 꺼내, 스냅샷 레코드의 DB_TRX_ID로 1단계로 돌아가 다시 판단을 시작합니다. 조건을 만족하는 스냅샷 버전을 찾거나 빈 값을 반환할 때까지 반복합니다.

## RC와 RR 격리 수준에서 MVCC의 차이

트랜잭션 격리 수준 `RC`와 `RR`(InnoDB 스토리지 엔진의 기본 트랜잭션 격리 수준)에서 `InnoDB` 스토리지 엔진은 `MVCC`(비잠금 일관성 읽기)를 사용하지만, `Read View`를 생성하는 시점이 서로 다릅니다.

- RC 격리 수준에서는 **`매번 select`** 조회 전에 `Read View`(m_ids 목록)를 생성합니다.
- RR 격리 수준에서는 트랜잭션이 시작된 후 **`처음 select`** 하기 전에만 `Read View`(m_ids 목록)를 한 번 생성합니다.

## MVCC가 Non-Repeatable Read 문제를 해결하는 방법

RC와 RR 모두 `MVCC`를 통해 스냅샷 데이터를 읽지만, **Read View를 생성하는 시점이 다르기** 때문에 RR 수준에서 반복 읽기가 구현됩니다.

예를 들어 보겠습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/6fb2b9a1-5f14-4dec-a797-e4cf388ed413.png)

### RC에서 ReadView가 생성되는 상황

**1. 시간선이 T4에 왔다고 가정하면, 이때 데이터 행 id = 1의 버전 체인은 다음과 같습니다.**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/a3fd1ec6-8f37-42fa-b090-7446d488fd04.png)

RC 수준에서는 매 조회마다 `Read View`를 생성하며 트랜잭션 101, 102는 아직 커밋되지 않았으므로, 이때 `103` 트랜잭션이 생성한 `Read View`의 활성 트랜잭션 **`m_ids`는 [101,102]**, `m_low_limit_id`는 104, `m_up_limit_id`는 101, `m_creator_trx_id`는 103입니다.

- 이때 최신 레코드의 `DB_TRX_ID`는 101이고, m_up_limit_id <= 101 < m_low_limit_id이므로 `m_ids` 목록에서 찾아야 합니다. `DB_TRX_ID`가 목록에 존재하므로 이 레코드는 보이지 않습니다.
- `DB_ROLL_PTR`로 `undo log`의 이전 버전 레코드를 찾아가 보면, 그 이전 레코드의 `DB_TRX_ID`도 여전히 101이므로 보이지 않습니다.
- 계속해서 이전 레코드를 찾으면 `DB_TRX_ID`가 1이며 1 < m_up_limit_id를 만족하여 보입니다. 따라서 트랜잭션 103이 조회한 데이터는 `name = 차이화`입니다.

**2. 시간선이 T6에 오면 데이터의 버전 체인은 다음과 같습니다.**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/528559e9-dae8-4d14-b78d-a5b657c88391.png)

RC 수준에서는 `Read View`를 다시 생성하며, 이때 트랜잭션 101은 이미 커밋했고 102는 커밋하지 않았으므로 `Read View`의 활성 트랜잭션 **`m_ids`는 [102]**, `m_low_limit_id`는 104, `m_up_limit_id`는 102, `m_creator_trx_id`는 103입니다.

- 이때 최신 레코드의 `DB_TRX_ID`는 102이고, m_up_limit_id <= 102 < m_low_limit_id이므로 `m_ids` 목록에서 찾아야 합니다. `DB_TRX_ID`가 목록에 존재하므로 이 레코드는 보이지 않습니다.

- `DB_ROLL_PTR`로 `undo log`의 이전 버전 레코드를 찾아가 보면, 그 이전 레코드의 `DB_TRX_ID`는 101이고 101 < m_up_limit_id를 만족하므로 레코드가 보입니다. 따라서 `T6` 시점에 조회한 데이터는 `name = 리쓰`이며, T4 시점에 조회한 결과와 일치하지 않습니다. Non-Repeatable Read입니다!

**3. 시간선이 T9에 오면 데이터의 버전 체인은 다음과 같습니다.**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/6f82703c-36a1-4458-90fe-d7f4edbac71a.png)

`Read View`를 다시 생성하며, 이때 트랜잭션 101과 102가 모두 커밋되었으므로 **m_ids**는 비어 있고 m_up_limit_id = m_low_limit_id = 104입니다. 최신 버전의 트랜잭션 ID는 102이고 102 < m_low_limit_id를 만족하여 보이므로, 조회 결과는 `name = 자오류`입니다.

> **정리:** **RC 격리 수준에서는 트랜잭션이 매 조회를 시작할 때마다 새로운 Read View를 생성하고 설정하므로 Non-Repeatable Read가 발생합니다.**

### RR에서 ReadView가 생성되는 상황

Repeatable Read 수준에서는 트랜잭션이 시작된 후 처음 데이터를 읽을 때 Read View(m_ids 목록)를 한 번만 생성합니다.

**1. T4 상황에서의 버전 체인은 다음과 같습니다.**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/0e906b95-c916-4f30-beda-9cb3e49746bf.png)

현재 `select` 문을 실행할 때 `Read View`를 생성하며, 이때 **`m_ids`는 [101,102]**, `m_low_limit_id`는 104, `m_up_limit_id`는 101, `m_creator_trx_id`는 103입니다.

이때는 RC 수준과 같습니다.

- 최신 레코드의 `DB_TRX_ID`는 101이고, m_up_limit_id <= 101 < m_low_limit_id이므로 `m_ids` 목록에서 찾아야 합니다. `DB_TRX_ID`가 목록에 존재하므로 이 레코드는 보이지 않습니다.
- `DB_ROLL_PTR`로 `undo log`의 이전 버전 레코드를 찾아가 보면, 그 이전 레코드의 `DB_TRX_ID`도 여전히 101이므로 보이지 않습니다.
- 계속해서 이전 레코드를 찾으면 `DB_TRX_ID`가 1이며 1 < m_up_limit_id를 만족하여 보입니다. 따라서 트랜잭션 103이 조회한 데이터는 `name = 차이화`입니다.

**2. 시간점 T6 상황에서:**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/79ed6142-7664-4e0b-9023-cf546586aa39.png)

RR 수준에서는 `Read View`를 한 번만 생성하므로 이때도 여전히 **`m_ids`: [101,102]**, `m_low_limit_id`는 104, `m_up_limit_id`는 101, `m_creator_trx_id`는 103을 그대로 사용합니다.

- 최신 레코드의 `DB_TRX_ID`는 102이고, m_up_limit_id <= 102 < m_low_limit_id이므로 `m_ids` 목록에서 찾아야 합니다. `DB_TRX_ID`가 목록에 존재하므로 이 레코드는 보이지 않습니다.

- `DB_ROLL_PTR`로 `undo log`의 이전 버전 레코드를 찾아가 보면, 그 이전 레코드의 `DB_TRX_ID`는 101이므로 보이지 않습니다.

- 계속해서 `DB_ROLL_PTR`로 `undo log`의 이전 버전 레코드를 찾아가 보면, 그 이전 레코드의 `DB_TRX_ID`도 여전히 101이므로 보이지 않습니다.

- 계속해서 이전 레코드를 찾으면 `DB_TRX_ID`가 1이며 1 < m_up_limit_id를 만족하여 보입니다. 따라서 트랜잭션 103이 조회한 데이터는 `name = 차이화`입니다.

**3. 시간점 T9 상황에서:**

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/mvvc/cbbedbc5-0e3c-4711-aafd-7f3d68a4ed4e.png)

이때의 상황은 T6와 완전히 같습니다. 이미 `Read View`를 생성했으므로 여전히 **`m_ids`: [101,102]**를 그대로 사용하며, 따라서 조회 결과도 여전히 `name = 차이화`입니다.

## MVCC➕Next-key-Lock으로 Phantom Read 방지

`InnoDB` 스토리지 엔진은 RR 수준에서 `MVCC`와 `Next-key Lock`을 통해 Phantom Read 문제를 해결합니다.

**1、일반 `select`를 실행하면 `MVCC` 스냅샷 읽기 방식으로 데이터를 읽습니다.**

스냅샷 읽기의 경우 RR 격리 수준에서는 트랜잭션이 시작된 후 첫 번째 조회에서만 `Read View`를 생성하고, 트랜잭션이 커밋될 때까지 그것을 사용합니다. 따라서 `Read View`를 생성한 이후에 다른 트랜잭션이 수행한 갱신이나 삽입한 레코드 버전은 현재 트랜잭션에게 보이지 않으며, 반복 읽기가 구현되고 스냅샷 읽기에서의 "Phantom Read"가 방지됩니다.

**2、select...for update/lock in share mode, insert, update, delete 등 현재 읽기를 실행하는 경우**

현재 읽기에서는 항상 최신 데이터를 읽으므로, 다른 트랜잭션이 새 레코드를 삽입했고 그것이 마침 현재 트랜잭션의 조회 범위 안에 있다면 Phantom Read가 발생합니다! `InnoDB`는 [Next-key Lock](https://dev.mysql.com/doc/refman/5.7/en/innodb-locking.html#innodb-next-key-locks)을 사용하여 이런 상황을 방지합니다. 현재 읽기를 실행하면 읽은 레코드를 잠그는 동시에 그 레코드들의 간격(gap)도 잠가서, 다른 트랜잭션이 조회 범위 안에 데이터를 삽입하지 못하게 합니다. 삽입하지 못하게 막으면 Phantom Read는 발생하지 않습니다.

## 참고

- **《MySQL 기술 내막 InnoDB 스토리지 엔진 제2판》(중국어 도서)**
- [Innodb 중의 트랜잭션 격리 수준과 락의 관계](https://tech.meituan.com/2014/08/20/innodb-lock.html)(중국어 글)
- [MySQL 트랜잭션과 MVCC는 격리 수준을 어떻게 구현하는가](https://blog.csdn.net/qq_35190492/article/details/109044141)(중국어 글)
- [InnoDB 트랜잭션 분석-MVCC](https://leviathan.vip/2019/03/20/InnoDB%E7%9A%84%E4%BA%8B%E5%8A%A1%E5%88%86%E6%9E%90-MVCC/)(중국어 글)
