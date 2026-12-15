---
title: MySQL 실행 계획 분석
description: MySQL EXPLAIN 실행 계획의 각 컬럼 의미를 자세히 설명합니다. id, select_type, type, key, rows, Extra 등 핵심 필드의 해석을 다루며, SQL 성능 병목을 분석하고 목적에 맞게 최적화하는 데 도움을 줍니다.
category: 데이터베이스
tag:
  - MySQL
head:
  - - meta
    - name: keywords
      content: MySQL 실행 계획,EXPLAIN,쿼리 옵티마이저,SQL 성능 분석,인덱스 적중,type 접근 유형,Extra 필드,슬로우 쿼리 최적화
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/mysql-query-execution-plan.md

SQL 최적화의 첫걸음은 SQL의 실행 계획을 읽어 내는 것입니다. 이 글에서는 MySQL `EXPLAIN` 실행 계획과 관련된 지식을 함께 살펴보겠습니다.

> **버전 안내**: 이 글의 내용은 MySQL 5.7+ 및 8.0+ 버전을 기준으로 합니다. `filtered`와 `partitions` 컬럼은 MySQL 5.7+에서 사용할 수 있고, `EXPLAIN ANALYZE`와 Hash Join 기능은 각각 MySQL 8.0.18+, 8.0.20+가 필요합니다.

## 실행 계획이란?

**실행 계획**은 하나의 SQL 문이 **MySQL 쿼리 옵티마이저**의 최적화를 거친 뒤 실제로 실행되는 구체적인 방식을 말합니다.

실행 계획은 보통 SQL 성능 분석, 최적화 등의 상황에서 사용됩니다. `EXPLAIN`의 결과를 통해 데이터 테이블의 조회 순서, 데이터 조회 작업의 유형, 어떤 인덱스가 적중될 수 있는지, 어떤 인덱스가 실제로 적중되는지, 각 데이터 테이블에서 몇 개의 행이 조회되는지 등의 정보를 알 수 있습니다.

## 실행 계획은 어떻게 얻나요?

MySQL은 실행 계획 관련 정보를 얻을 수 있도록 `EXPLAIN` 명령을 제공합니다.

주의할 점은 표준 `EXPLAIN` 문은 해당 구문을 실제로 실행하지 않는다는 것입니다. 쿼리 옵티마이저로 구문을 분석해 최적의 쿼리 방안을 찾고 그에 해당하는 정보를 보여 줄 뿐입니다.

MySQL 8.0.18에서 `EXPLAIN ANALYZE`가 도입되었습니다. 이것은 쿼리를 **실제로 실행**하고 각 단계의 실제 소요 시간과 행 수를 출력하므로 표준 `EXPLAIN`의 추정 데이터보다 신뢰할 수 있으며, 테스트 환경에서 슬로우 쿼리를 깊이 있게 분석하는 데 적합합니다.

```sql
mysql> EXPLAIN ANALYZE SELECT * FROM users WHERE age = 25\G
*************************** 1. row ***************************
EXPLAIN: -> Covering index lookup on users using idx_age_score_name (age=25)
(cost=1.52 rows=12) (actual time=0.0272..0.0344 rows=12 loops=1)
```

또한 `EXPLAIN FORMAT=JSON`은 옵티마이저의 비용 모델 데이터(`query_cost`)를 출력할 수 있어 표 형식보다 각 단계의 실제 비용을 더 잘 보여 주며, 다중 테이블 JOIN이나 서브쿼리를 튜닝할 때 특히 유용합니다.

```sql
mysql> EXPLAIN FORMAT=JSON SELECT * FROM users WHERE age = 25\G
*************************** 1. row ***************************
EXPLAIN: {
  "query_block": {
    "select_id": 1,
    "cost_info": {
      "query_cost": "1.52"
    },
    "table": {
      "table_name": "users",
      "access_type": "ref",
      "key": "idx_age_score_name",
      "rows_examined_per_scan": 12,
      "filtered": "100.00",
      "using_index": true
    }
  }
}
```

`EXPLAIN` 실행 계획은 `SELECT`, `DELETE`, `INSERT`, `REPLACE`, `UPDATE` 문을 지원합니다. 보통 `SELECT` 쿼리문을 분석할 때 가장 많이 쓰며 사용법은 아주 간단합니다. 문법은 다음과 같습니다.

```sql
EXPLAIN SELECT 쿼리문;
```

쿼리문 하나의 실행 계획을 간단히 살펴보겠습니다.

**예시 1: 단일 테이블 쿼리(인덱스 사용)**

```sql
-- 테이블 구조: users(id, age, score, name, address), 복합 인덱스 idx_age_score_name(age, score, name)
mysql> EXPLAIN SELECT * FROM users WHERE age = 25;
+----+-------------+-------+------------+------+---------------------+---------------------+---------+-------+------+----------+-------------+
| id | select_type | table | partitions | type | possible_keys       | key                 | key_len | ref   | rows | filtered | Extra       |
+----+-------------+-------+------------+------+---------------------+---------------------+---------+-------+------+----------+-------------+
|  1 | SIMPLE      | users | NULL       | ref  | idx_age_score_name  | idx_age_score_name  | 5       | const |   12 |   100.00 | Using index |
+----+-------------+-------+------------+------+---------------------+---------------------+---------+-------+------+----------+-------------+
```

**예시 2: UNION 쿼리(id가 NULL인 경우)**

```sql
mysql> EXPLAIN SELECT * FROM users WHERE id = 1 UNION SELECT * FROM users WHERE id = 2;
+----+--------------+------------+------------+-------+---------------+---------+---------+-------+------+----------+-------+
| id | select_type  | table      | partitions | type  | possible_keys | key     | key_len | ref   | rows | filtered | Extra |
+----+--------------+------------+------------+-------+---------------+---------+---------+-------+------+----------+-------+
|  1 | PRIMARY      | users      | NULL       | const | PRIMARY       | PRIMARY | 4       | const |    1 |   100.00 | NULL  |
|  2 | UNION        | users      | NULL       | const | PRIMARY       | PRIMARY | 4       | const |    1 |   100.00 | NULL  |
|  3 | UNION RESULT | <union1,2> | NULL       | ALL   | NULL          | NULL    | NULL    | NULL  | NULL |     NULL | Using temporary |
+----+--------------+------------+------------+-------+---------------+---------+---------+-------+------+----------+-------+
```

보시다시피 실행 계획 결과에는 총 12개의 컬럼이 있으며, 각 컬럼의 의미는 다음 표와 같습니다.

| **컬럼명**    | **의미**                                                  |
| ------------- | --------------------------------------------------------- |
| id            | SELECT 쿼리의 순번 식별자                                 |
| select_type   | SELECT 키워드에 해당하는 쿼리 유형                        |
| table         | 사용된 테이블 이름                                        |
| partitions    | 일치하는 파티션. 파티션되지 않은 테이블이면 값은 NULL     |
| type          | 테이블의 접근 방법                                        |
| possible_keys | 사용될 가능성이 있는 인덱스                               |
| key           | 실제로 사용된 인덱스                                      |
| key_len       | 선택된 인덱스의 길이                                      |
| ref           | 인덱스 동등 비교 시 인덱스와 비교되는 컬럼 또는 상수      |
| rows          | 읽을 것으로 예상되는 행 수                                |
| filtered      | 테이블 조건으로 필터링한 뒤 남는 레코드 수의 백분율       |
| Extra         | 부가 정보                                                 |

## EXPLAIN 결과는 어떻게 분석하나요?

`EXPLAIN` 문의 실행 결과를 분석하려면 실행 계획의 중요한 필드를 이해해야 합니다.

### id

`SELECT` 식별자로, 각 `SELECT` 문의 실행 순서를 나타냅니다.

`id` 컬럼의 해석 규칙은 다음과 같습니다.

- **id가 같음**: 위에서 아래로 차례로 실행됩니다(주로 다중 테이블 JOIN에서 나타납니다).
- **id가 다름**: id 값이 클수록 실행 우선순위가 높습니다(서브쿼리가 바깥 쿼리보다 먼저 실행됩니다).
- **id가 NULL**: UNION RESULT 또는 DERIVED 테이블의 결과 집합임을 나타내며, 별도로 쿼리를 실행할 필요가 없습니다.

**예시**:

```sql
mysql> EXPLAIN SELECT * FROM users WHERE id = 1
    -> UNION
    -> SELECT * FROM users WHERE id = 2\G
*************************** 1. row ***************************
           id: 1
  select_type: PRIMARY
        table: users
         type: const
*************************** 2. row ***************************
           id: 2
  select_type: UNION
        table: users
         type: const
*************************** 3. row ***************************
           id: NULL
  select_type: UNION RESULT
        table: <union1,2>
         type: ALL
        Extra: Using temporary
```

세 번째 행의 `id = NULL`, table = `<union1,2>`는 앞의 두 쿼리 결과를 합친 것임을 나타냅니다.

### select_type

쿼리의 유형으로, 주로 일반 쿼리, 유니온 쿼리, 서브쿼리 등 복잡한 쿼리를 구분하는 데 쓰입니다. 흔히 나오는 값은 다음과 같습니다.

- **SIMPLE**: 단순 쿼리로, UNION이나 서브쿼리를 포함하지 않습니다.
- **PRIMARY**: 쿼리가 서브쿼리나 다른 부분을 포함하는 경우 가장 바깥쪽 SELECT가 PRIMARY로 표시됩니다.
- **SUBQUERY**: 서브쿼리 안의 첫 번째 SELECT입니다.
- **UNION**: UNION 문에서 UNION 뒤에 나오는 SELECT입니다.
- **DERIVED**: FROM 절에 나오는 서브쿼리는 DERIVED로 표시됩니다.
- **UNION RESULT**: UNION 쿼리의 결과입니다.

### table

쿼리에 사용된 테이블 이름으로, 각 행마다 대응하는 테이블 이름이 있습니다. 테이블 이름은 일반 테이블 외에 다음과 같은 값일 수도 있습니다.

- **`<unionM,N>`** : 이 행이 id가 M과 N인 행의 UNION 결과를 참조합니다.
- **`<derivedN>`** : 이 행이 id가 N인 테이블이 만들어 낸 파생 테이블(derived table) 결과를 참조합니다. 파생 테이블은 FROM 절의 서브쿼리에서 만들어질 수 있습니다.
- **`<subqueryN>`** : 이 행이 id가 N인 테이블이 만들어 낸 구체화(materialized) 서브쿼리 결과를 참조합니다.

### type (중요)

쿼리 실행의 유형으로, 쿼리가 어떻게 실행되는지를 설명합니다. **최적에서 최악까지의 순서는 다음과 같습니다**.

`system > const > eq_ref > ref > fulltext > ref_or_null > index_merge > unique_subquery > index_subquery > range > index > ALL`

**성능 판단 경험칙**:

- **우수**(최소한 이 정도는 되어야 함): `system`, `const`, `eq_ref`, `ref`, `range`
- **주의 필요**: `index_merge`, `index`(전체 인덱스 스캔으로, 데이터가 많으면 여전히 성능 위험이 있음)
- **최적화 필요**: `ALL`(풀 테이블 스캔)

**주의**: 이 순서는 **단일 테이블 접근 효율**을 반영할 뿐 전체 쿼리 성능을 의미하지는 않습니다. 예를 들어 `type=ref`이면서 테이블 룩업(회표)이 대량으로 발생하면 `type=index`인 커버링 인덱스보다 더 느릴 수 있습니다.

자주 보이는 몇 가지 유형의 구체적인 의미는 다음과 같습니다.

- **system**: 테이블에 레코드가 한 행뿐이거나(또는 빈 테이블) 스토리지 엔진이 행 수를 정확히 집계할 수 있는 경우입니다. MyISAM, Memory, InnoDB(테이블에 행이 1개뿐이면 InnoDB는 const로 최적화합니다) 등의 엔진에 적용됩니다. const 접근 유형의 특수한 경우입니다.
- **const**: 테이블에 일치하는 레코드가 최대 한 행이며 한 번의 조회로 찾을 수 있습니다. 주로 기본 키나 유니크 인덱스의 모든 필드를 조회 조건으로 사용할 때 나타납니다.
- **eq_ref**: 테이블을 조인할 때 앞 테이블의 행이 현재 테이블에서 한 행과만 대응하는 경우입니다. system과 const를 제외하면 가장 좋은 join 방식이며, 주로 기본 키나 유니크 NOT NULL 인덱스의 모든 필드를 조인 조건으로 사용할 때 나타납니다(일대일 매칭을 엄격히 보장).
- **ref**: 일반 인덱스를 조회 조건으로 사용하며, 조회 결과로 조건에 맞는 행이 여러 개 발견될 수 있습니다(eq_ref와의 차이: 하나의 드라이빙 행이 여러 개의 드리븐 행과 매칭될 수 있음).
- **index_merge**: WHERE 절에 여러 범위 조건이 있고 각 조건이 서로 다른 인덱스를 사용할 수 있을 때, MySQL은 여러 인덱스의 스캔 결과를 병합합니다. key 컬럼에는 사용된 인덱스가 나열되고 Extra 컬럼에는 병합 알고리즘이 표시됩니다.

  - `Using union(...)`: 여러 인덱스 결과의 합집합을 구합니다(OR 조건).
  - `Using sort_union(...)`: 인덱스 결과를 먼저 정렬한 뒤 합집합을 구합니다(OR 조건, 인덱스 컬럼이 정렬되어 있지 않은 경우).
  - `Using intersection(...)`: 여러 인덱스 결과의 교집합을 구합니다(AND 조건).

  **예시**:

  ```sql
  -- OR 조건이 index merge union을 유발
  EXPLAIN SELECT * FROM employees WHERE emp_no = 10001 OR dept_no = 'd001';
  -- Extra: Using union(PRIMARY,dept_no_index)
  ```

- **range**: 인덱스 컬럼에 대해 범위 조회를 수행합니다. 실행 계획의 key 컬럼은 어떤 인덱스가 사용되었는지를 나타냅니다.
- **index**: Full Index Scan으로, 쿼리가 인덱스 트리 전체를 순회합니다. ALL(풀 테이블 스캔)과 비슷하지만 보통 비용이 더 낮습니다. 인덱스 레코드의 크기가 완전한 행 데이터보다 훨씬 작아서 같은 수의 행을 읽는 데 필요한 I/O 페이지 수가 적고, 커버링 인덱스 조건도 함께 만족하면 테이블 룩업(회표)을 피할 수 있습니다. 다만 초대형 테이블(억 건 이상)에서는 전체 인덱스 스캔도 대량의 I/O를 일으킬 수 있으므로, type 등급이 ALL보다 높다는 이유로 그 비용을 간과해서는 안 됩니다.
- **ALL**: 풀 테이블 스캔입니다.

### possible_keys

possible_keys 컬럼은 MySQL이 쿼리를 실행할 때 사용할 가능성이 있는 인덱스를 나타냅니다. 이 컬럼이 NULL이면 사용될 가능성이 있는 인덱스가 없다는 뜻입니다. 이런 경우에는 WHERE 절에서 사용한 컬럼을 확인하여, 그중 하나 이상의 컬럼에 인덱스를 추가해 쿼리 성능을 높일 수 있는지 살펴봐야 합니다.

### key (중요)

key 컬럼은 MySQL이 실제로 사용한 인덱스를 나타냅니다. NULL이면 인덱스를 사용하지 않았다는 뜻입니다.

### key_len

key_len 컬럼은 MySQL이 실제로 사용한 인덱스의 최대 길이를 나타냅니다. 복합 인덱스를 사용하는 경우 여러 컬럼 길이의 합일 수 있습니다. 요구를 만족하는 범위에서는 짧을수록 좋습니다. key 컬럼이 NULL이면 key_len 컬럼도 NULL로 표시됩니다.

### rows

rows 컬럼은 테이블 통계 정보와 인덱스 선택 상황을 바탕으로, 필요한 레코드를 찾기 위해 읽어야 하는 행 수를 **추정**한 값입니다. 값이 작을수록 좋습니다.

이 값은 정확한 값이 아니라 추정치라는 점에 주의해야 합니다. InnoDB의 통계 정보는 인덱스 페이지에 대한 무작위 샘플링에 기반합니다.

- 샘플링 페이지 수는 `innodb_stats_persistent_sample_pages`로 제어합니다(기본 20페이지).
- 테이블 데이터가 자주 바뀌거나 대량 적재 이후에는 추정값과 실제 행 수의 편차가 10%~50% 또는 그 이상이 될 수 있습니다.
- **작은 테이블의 함정**: 테이블의 행 수가 매우 적을 때(예: 100행 미만) 풀 테이블 스캔의 비용 추정이 더 낮기 때문에 옵티마이저가 인덱스를 무시하고 풀 테이블 스캔을 선택할 수 있습니다.

**검증 방법**:

```sql
-- 실행 계획이 추정한 행 수
mysql> EXPLAIN SELECT * FROM users WHERE age = 25\G
rows: 12

-- 실제 행 수 (주의: 큰 테이블에서는 COUNT(*)를 조심해서 사용)
mysql> SELECT COUNT(*) FROM users WHERE age = 25;
+----------+
| COUNT(*) |
+----------+
|       12 |
+----------+
```

실행 계획과 실제 성능이 맞지 않을 때는 `ANALYZE TABLE`을 실행해 다시 샘플링한 뒤 실행 계획의 변화를 관찰해 볼 수 있습니다.

### filtered

filtered 컬럼은 스토리지 엔진이 반환한 데이터가 Server 계층에서 WHERE 조건으로 필터링된 후 남을 레코드 비율(백분율, 0~100)을 **추정**한 값입니다. 계산식은 `filtered = (조건 필터링 후 행 수 / 스토리지 엔진이 반환한 행 수) × 100`입니다.

**해석 규칙**:

- `filtered = 100`일 때: 스토리지 엔진이 반환한 모든 행이 WHERE 조건을 만족합니다(이상적인 경우).
- `filtered < 100`일 때: 일부 행이 Server 계층에서 걸러졌다는 뜻으로, 인덱스가 모든 쿼리 조건을 커버하지 못했음을 나타냅니다.
- **JOIN 상황**: 옵티마이저는 `rows × (filtered / 100)`으로 현재 테이블이 다음 테이블에 넘기는 행 수(팬아웃)를 추정합니다.

이 필드는 다중 테이블 JOIN에서 특히 중요합니다. 팬아웃이 클수록 드라이빙 테이블이 매칭해야 하는 드리븐 테이블의 행 수가 많아집니다. 따라서 `filtered` 값이 낮으면 필터링 효율이 좋다는 뜻이며, `rows`가 큰데 `filtered`도 높지 않다면 잠재적인 성능 병목의 신호이므로 인덱스 컨디션 푸시다운(ICP)이나 더 적합한 인덱스를 통해 팬아웃을 줄이는 것을 우선 고려해야 합니다.

### Extra (중요)

이 컬럼에는 MySQL이 쿼리를 해석한 부가 정보가 담겨 있으며, 이 정보를 통해 MySQL이 쿼리를 실제로 어떻게 실행하는지 더 정확히 이해할 수 있습니다. 흔히 보이는 값은 다음과 같습니다.

- **Using filesort**: MySQL이 인덱스로 ORDER BY나 GROUP BY의 정렬 요구를 처리하지 못해, 결과 집합을 반환한 뒤 별도의 정렬 작업을 추가로 수행해야 합니다. 결과 집합의 크기가 `sort_buffer_size` 이내이면 정렬은 메모리에서 이루어지고, 넘으면 임시 디스크 파일을 사용합니다. "filesort"는 예전부터 내려온 이름일 뿐 반드시 디스크 I/O가 발생한다는 뜻은 아닙니다.
- **Using temporary**: MySQL이 쿼리 결과를 저장하기 위해 임시 테이블을 만들어야 한다는 뜻으로, ORDER BY와 GROUP BY에서 흔히 나타납니다.
- **Using index**: 쿼리가 커버링 인덱스를 사용하여 테이블 룩업(회표)이 필요 없음을 나타내며, 쿼리 효율이 매우 높습니다.
- **Using index condition**: 쿼리 옵티마이저가 인덱스 컨디션 푸시다운 기능을 사용하기로 선택했음을 나타냅니다.
- **Using where**: MySQL Server 계층에서 스토리지 엔진이 반환한 행에 추가적인 WHERE 조건 필터링을 적용했다는 뜻입니다. 인덱스가 적중된 경우(예: `type=ref`)에도 인덱스가 쿼리 조건의 일부만 만족시킬 수 있다면 나머지 조건은 여전히 Server 계층에서 필터링해야 하며, 이때도 `Using where`가 나타납니다.
- **Using join buffer (Block Nested Loop)**: 테이블을 조인할 때 드리븐 테이블이 인덱스를 사용하지 않으면, MySQL은 먼저 드라이빙 테이블 데이터를 join buffer에 읽어 들인 다음 드리븐 테이블을 순회하며 매칭합니다(복잡도 O(N×M)).
- **Using join buffer (hash join)**: MySQL 8.0.18에서 Hash Join 알고리즘이 도입되었으며, **동등 JOIN에만 사용**됩니다(예: `t1.id = t2.id`). 8.0.20부터는 기본적으로 BNL을 대체합니다. Hash Join의 복잡도는 빌드 단계 O(N) + 프로브 단계 O(M)으로, BNL의 O(N×M)보다 효율적입니다.

  **예외 상황**(여전히 BNL로 돌아가는 경우):

  - 비동등 JOIN(예: `t1.id > t2.id`)
  - JOIN 조건에 함수나 표현식이 포함된 경우
  - 드리븐 테이블에 사용할 수 있는 인덱스가 있는 경우(이때는 Index Nested Loop를 사용합니다)

참고로 Extra 컬럼에 Using filesort나 Using temporary가 있으면 MySQL 성능에 문제가 있을 수 있으므로 가능한 한 피해야 합니다.

## 참고

- <https://dev.mysql.com/doc/refman/8.0/en/explain-output.html>
- <https://dev.mysql.com/doc/refman/8.0/en/explain.html>
- <https://juejin.cn/post/6953444668973514789>
