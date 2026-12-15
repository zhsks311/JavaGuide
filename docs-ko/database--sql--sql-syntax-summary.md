---
title: SQL 문법 기초 지식 정리
description: SQL 문법 기초 지식 정리. DDL 데이터 정의, DML 데이터 조작, DQL 데이터 조회, DCL 데이터 제어 언어를 체계적으로 설명하며 테이블 조작, 제약 조건, 인덱스, 트랜잭션, 조인 쿼리 등 핵심 지식을 다룹니다.
category: 데이터베이스
tag:
  - 데이터베이스 기초
  - SQL
head:
  - - meta
    - name: keywords
      content: SQL 문법,DDL,DML,DQL,DCL,CREATE,SELECT,INSERT,UPDATE,DELETE,JOIN 조인,서브쿼리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/sql/sql-syntax-summary.md

> 이 글은 아래 두 자료를 정리하고 보완한 것입니다.
>
> - [SQL 문법 속성 매뉴얼](https://juejin.cn/post/6844903790571700231)(중국어 글)
> - [MySQL 완전 정복 튜토리얼](https://www.begtut.com/mysql/mysql-tutorial.html)(중국어 글)

## 기본 개념

### 데이터베이스 용어

- `데이터베이스(database)` - 체계적으로 조직된 데이터를 보관하는 컨테이너(보통 하나의 파일 또는 파일 묶음).
- `데이터 테이블(table)` - 특정 유형의 데이터를 구조화해 나열한 목록.
- `스키마(schema)` - 데이터베이스와 테이블의 배치 및 특성에 관한 정보. 스키마는 데이터가 테이블에 어떻게 저장되는지, 어떤 데이터를 저장하는지, 데이터를 어떻게 분해하는지, 각 부분의 정보를 어떻게 명명하는지 등을 정의합니다. 데이터베이스와 테이블 모두 스키마를 가집니다.
- `열(column)` - 테이블의 필드 하나. 모든 테이블은 하나 이상의 열로 구성됩니다.
- `행(row)` - 테이블의 레코드 하나.
- `기본 키(primary key)` - 값이 테이블의 각 행을 유일하게 식별할 수 있는 열(또는 열의 집합).

### SQL 문법

SQL(Structured Query Language)의 표준 SQL은 ANSI 표준 위원회가 관리하므로 ANSI SQL이라고 부릅니다. 각 DBMS는 PL/SQL, Transact-SQL 등 자체 구현을 가지고 있습니다.

#### SQL 문법 구조

![](https://oss.javaguide.cn/p3-juejin/cb684d4c75fc430e92aaee226069c7da~tplv-k3u1fbpfcp-zoom-1.png)

SQL 문법 구조는 다음을 포함합니다.

- **`절(Clause)`** - 문장과 쿼리를 구성하는 요소입니다. (경우에 따라 선택 사항입니다.)
- **`표현식(Expression)`** - 임의의 스칼라 값을 만들어 내거나, 열과 행으로 이루어진 데이터베이스 테이블을 만들어 낼 수 있습니다.
- **`조건자(Predicate)`** - 평가해야 하는 SQL 3값 논리(3VL)(true/false/unknown) 또는 불리언 참값에 조건을 지정하여 문장과 쿼리의 효과를 제한하거나 프로그램 흐름을 바꿉니다.
- **`쿼리(Query)`** - 특정 조건에 따라 데이터를 검색합니다. SQL의 중요한 구성 요소입니다.
- **`문장(Statement)`** - 스키마와 데이터에 지속적인 영향을 주거나, 데이터베이스 트랜잭션, 프로그램 흐름, 연결, 세션, 진단을 제어할 수 있습니다.

#### SQL 문법 요점

- **SQL 문장은 대소문자를 구분하지 않습니다.** 다만 데이터베이스의 테이블 이름, 열 이름, 값의 대소문자 구분 여부는 DBMS와 설정에 따라 다릅니다. 예를 들어 `SELECT`, `select`, `Select`는 같습니다.
- **여러 SQL 문장은 반드시 세미콜론(`;`)으로 구분해야 합니다.**
- SQL 문장을 처리할 때 **모든 공백은 무시됩니다**.

SQL 문장은 한 줄로 쓸 수도 있고 여러 줄로 나누어 쓸 수도 있습니다.

```sql
-- 한 줄 SQL 문장

UPDATE user SET username='robot', password='robot' WHERE username = 'root';

-- 여러 줄 SQL 문장
UPDATE user
SET username='robot', password='robot'
WHERE username = 'root';
```

SQL은 세 가지 주석을 지원합니다.

```sql
## 주석1
-- 주석2
/* 주석3 */
```

### SQL 분류

#### 데이터 정의 언어(DDL)

데이터 정의 언어(Data Definition Language, DDL)는 SQL 언어 집합 중 데이터 구조 정의와 데이터베이스 객체 정의를 담당하는 언어입니다.

DDL의 주요 기능은 **데이터베이스 객체 정의**입니다.

DDL의 핵심 명령은 `CREATE`, `ALTER`, `DROP`입니다.

#### 데이터 조작 언어(DML)

데이터 조작 언어(Data Manipulation Language, DML)는 데이터베이스 조작에 사용되며, 데이터베이스 내의 객체와 데이터에 접근하는 작업을 수행하는 프로그래밍 문장입니다.

DML의 주요 기능은 **데이터 접근**이므로, 문법은 대부분 **데이터베이스 읽기/쓰기**를 중심으로 합니다.

DML의 핵심 명령은 `INSERT`, `UPDATE`, `DELETE`, `SELECT`입니다. 이 네 가지 명령을 합쳐 CRUD(Create, Read, Update, Delete)라고 하며, 즉 생성·조회·수정·삭제입니다.

#### 트랜잭션 제어 언어(TCL)

트랜잭션 제어 언어(Transaction Control Language, TCL)는 **데이터베이스의 트랜잭션을 관리**하는 데 사용합니다. DML 문장으로 이루어진 변경 사항을 관리하는 데 쓰이며, 문장을 논리적인 트랜잭션으로 묶을 수도 있게 해 줍니다.

TCL의 핵심 명령은 `COMMIT`, `ROLLBACK`입니다.

#### 데이터 제어 언어(DCL)

데이터 제어 언어(Data Control Language, DCL)는 데이터 접근 권한을 제어할 수 있는 명령으로, 특정 사용자 계정이 데이터 테이블, 뷰, 저장 프로시저, 사용자 정의 함수 등 데이터베이스 객체에 대해 갖는 권한을 제어할 수 있습니다.

DCL의 핵심 명령은 `GRANT`, `REVOKE`입니다.

DCL은 **사용자의 접근 권한 제어**를 중심으로 하므로 명령 사용법이 복잡하지 않으며, DCL로 제어할 수 있는 권한에는 `CONNECT`, `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `EXECUTE`, `USAGE`, `REFERENCES`가 있습니다.

DBMS와 보안 대상(Securable)에 따라 지원하는 권한 제어도 다릅니다.

**먼저 DML 문장의 사용법부터 소개하겠습니다. DML의 주요 기능은 데이터베이스를 읽고 써서 생성·조회·수정·삭제를 구현하는 것입니다.**

## 생성·조회·수정·삭제

생성·조회·수정·삭제는 CRUD라고도 하며, 데이터베이스 기본 조작 중에서도 가장 기본이 되는 조작입니다.

### 데이터 삽입

`INSERT INTO` 문은 테이블에 새 레코드를 삽입하는 데 사용합니다.

**완전한 행 삽입**

```sql
# 한 행 삽입
INSERT INTO user
VALUES (10, 'root', 'root', 'xxxx@163.com');
# 여러 행 삽입
INSERT INTO user
VALUES (10, 'root', 'root', 'xxxx@163.com'), (12, 'user1', 'user1', 'xxxx@163.com'), (18, 'user2', 'user2', 'xxxx@163.com');
```

**행의 일부만 삽입**

```sql
INSERT INTO user(username, password, email)
VALUES ('admin', 'admin', 'xxxx@163.com');
```

**조회한 데이터 삽입**

```sql
INSERT INTO user(username)
SELECT name
FROM account;
```

### 데이터 수정

`UPDATE` 문은 테이블의 레코드를 수정하는 데 사용합니다.

```sql
UPDATE user
SET username='robot', password='robot'
WHERE username = 'root';
```

### 데이터 삭제

- `DELETE` 문은 테이블의 레코드를 삭제하는 데 사용합니다.
- `TRUNCATE TABLE`은 테이블을 비울 수 있으며, 즉 모든 행을 삭제합니다. 참고: `TRUNCATE` 문은 DML 문법이 아니라 DDL 문법에 속합니다.

**테이블에서 지정한 데이터 삭제**

```sql
DELETE FROM user
WHERE username = 'robot';
```

**테이블의 데이터 비우기**

```sql
TRUNCATE TABLE user;
```

### 데이터 조회

`SELECT` 문은 데이터베이스에서 데이터를 조회하는 데 사용합니다.

`DISTINCT`는 중복되지 않는 고유한 값을 반환하는 데 사용합니다. 모든 열에 적용되므로, 모든 열의 값이 같아야 같은 것으로 간주됩니다.

`LIMIT`은 반환하는 행 수를 제한합니다. 매개변수를 두 개 둘 수 있으며, 첫 번째 매개변수는 시작 행(0부터 시작), 두 번째 매개변수는 반환할 총 행 수입니다.

- `ASC`: 오름차순(기본값)
- `DESC`: 내림차순

**단일 열 조회**

```sql
SELECT prod_name
FROM products;
```

**여러 열 조회**

```sql
SELECT prod_id, prod_name, prod_price
FROM products;
```

**모든 열 조회**

```sql
SELECT *
FROM products;
```

**중복 없는 값 조회**

```sql
SELECT DISTINCT
vend_id FROM products;
```

**조회 결과 제한**

```sql
-- 앞 5행 반환
SELECT * FROM mytable LIMIT 5;
SELECT * FROM mytable LIMIT 0, 5;
-- 3 ~ 5번째 행 반환
SELECT * FROM mytable LIMIT 2, 3;
```

## 정렬

`order by`는 결과 집합을 하나 또는 여러 열을 기준으로 정렬하는 데 사용합니다. 기본적으로 레코드를 오름차순으로 정렬하며, 내림차순으로 정렬하려면 `desc` 키워드를 사용합니다.

`order by`로 여러 열을 정렬할 때는 먼저 정렬할 열을 앞에, 나중에 정렬할 열을 뒤에 둡니다. 또한 열마다 서로 다른 정렬 규칙을 쓸 수 있습니다.

```sql
SELECT * FROM products
ORDER BY prod_price DESC, prod_name ASC;
```

## 그룹화

**`group by`**:

- `group by` 절은 레코드를 요약 행으로 그룹화합니다.
- `group by`는 각 그룹마다 레코드 하나를 반환합니다.
- `group by`는 보통 `count`, `max`, `sum`, `avg` 같은 집계와 함께 사용합니다.
- `group by`는 한 열 또는 여러 열로 그룹화할 수 있습니다.
- `group by`가 그룹화 필드 기준으로 정렬한 뒤, `order by`는 요약 필드로 정렬할 수 있습니다.

**그룹화**

```sql
SELECT cust_name, COUNT(cust_address) AS addr_num
FROM Customers GROUP BY cust_name;
```

**그룹화 후 정렬**

```sql
SELECT cust_name, COUNT(cust_address) AS addr_num
FROM Customers GROUP BY cust_name
ORDER BY cust_name DESC;
```

**`having`**:

- `having`은 요약된 `group by` 결과를 필터링하는 데 사용합니다.
- `having`은 보통 `group by`와 함께 사용합니다.
- `where`와 `having`은 같은 쿼리에 함께 있을 수 있습니다.

**WHERE와 HAVING으로 데이터 필터링**

```sql
SELECT cust_name, COUNT(*) AS NumberOfOrders
FROM Customers
WHERE cust_email IS NOT NULL
GROUP BY cust_name
HAVING COUNT(*) > 1;
```

**`having` vs `where`**:

- `where`: 지정한 행을 필터링하며, 뒤에 집계 함수(그룹 함수)를 쓸 수 없습니다. `where`는 `group by` 앞에 옵니다.
- `having`: 그룹을 필터링하며, 보통 `group by`와 함께 사용하고 단독으로 사용할 수 없습니다. `having`은 `group by` 뒤에 옵니다.

## 서브쿼리

서브쿼리는 더 큰 쿼리 안에 중첩된 SQL 쿼리로, 내부 쿼리 또는 내부 select라고도 하며, 서브쿼리를 포함하는 문장은 외부 쿼리 또는 외부 select라고 합니다. 간단히 말해 서브쿼리는 하나의 `select` 쿼리(서브쿼리)의 결과를 다른 SQL 문장(메인 쿼리)의 데이터 원본이나 판단 조건으로 사용하는 것입니다.

서브쿼리는 `SELECT`, `INSERT`, `UPDATE`, `DELETE` 문장에 삽입할 수 있고, `=`, `<`, `>`, `IN`, `BETWEEN`, `EXISTS` 같은 연산자와 함께 사용할 수도 있습니다.

서브쿼리는 주로 `WHERE` 절과 `FROM` 절 뒤에서 사용합니다.

- `WHERE` 절에 사용할 때는 연산자에 따라 서브쿼리가 단일 행 단일 열, 다중 행 단일 열, 단일 행 다중 열 데이터를 반환할 수 있습니다. 서브쿼리는 `WHERE` 절의 조회 조건으로 쓸 수 있는 값을 반환해야 합니다.
- `FROM` 절에 사용할 때는 보통 다중 행 다중 열 데이터를 반환하며, 임시 테이블 하나를 반환하는 것과 같습니다. `FROM` 뒤에는 테이블이 와야 한다는 규칙에 맞추기 위해서입니다. 이 방식으로 여러 테이블을 결합한 조회를 구현할 수 있습니다.

> 참고: MySQL 데이터베이스는 4.1 버전부터 서브쿼리를 지원하며, 이전 버전은 지원하지 않습니다.

`WHERE` 절에 사용하는 서브쿼리의 기본 문법은 다음과 같습니다.

```sql
select column_name [, column_name ]
from   table1 [, table2 ]
where  column_name operator
    (select column_name [, column_name ]
    from table1 [, table2 ]
    [where])
```

- 서브쿼리는 괄호`( )` 안에 넣어야 합니다.
- `operator`는 where 절에 사용하는 연산자를 나타냅니다.

`FROM` 절에 사용하는 서브쿼리의 기본 문법은 다음과 같습니다.

```sql
select column_name [, column_name ]
from (select column_name [, column_name ]
      from table1 [, table2 ]
      [where]) as temp_table_name
where  condition
```

`FROM`에 사용한 서브쿼리가 반환한 결과는 임시 테이블과 같으므로 AS 키워드로 해당 임시 테이블에 이름을 붙여야 합니다.

**서브쿼리의 서브쿼리**

```sql
SELECT cust_name, cust_contact
FROM customers
WHERE cust_id IN (SELECT cust_id
                  FROM orders
                  WHERE order_num IN (SELECT order_num
                                      FROM orderitems
                                      WHERE prod_id = 'RGAN01'));
```

내부 쿼리가 부모 쿼리보다 먼저 실행되므로, 내부 쿼리의 결과를 외부 쿼리에 전달할 수 있습니다. 실행 과정은 아래 그림을 참고하세요.

![](https://oss.javaguide.cn/p3-juejin/c439da1f5d4e4b00bdfa4316b933d764~tplv-k3u1fbpfcp-zoom-1.png)

### WHERE

- `WHERE` 절은 레코드를 필터링하는 데 사용하며, 즉 접근하는 데이터의 범위를 좁힙니다.
- `WHERE` 뒤에는 `true` 또는 `false`를 반환하는 조건이 옵니다.
- `WHERE`는 `SELECT`, `UPDATE`, `DELETE`와 함께 사용할 수 있습니다.
- `WHERE` 절에서 사용할 수 있는 연산자는 다음과 같습니다.

| 연산자  | 설명                                                              |
| ------- | ----------------------------------------------------------------- |
| =       | 같음                                                              |
| <>      | 같지 않음. 참고: SQL의 일부 버전에서는 이 연산자를 != 로 쓸 수 있음 |
| >       | 큼                                                                |
| <       | 작음                                                              |
| >=      | 크거나 같음                                                       |
| <=      | 작거나 같음                                                       |
| BETWEEN | 특정 범위 안에 있음                                               |
| LIKE    | 특정 패턴을 검색                                                  |
| IN      | 특정 열에 대해 가능한 여러 값을 지정                              |

**`SELECT` 문의 `WHERE` 절**

```ini
SELECT * FROM Customers
WHERE cust_name = 'Kids Place';
```

**`UPDATE` 문의 `WHERE` 절**

```ini
UPDATE Customers
SET cust_name = 'Jack Jones'
WHERE cust_name = 'Kids Place';
```

**`DELETE` 문의 `WHERE` 절**

```ini
DELETE FROM Customers
WHERE cust_name = 'Kids Place';
```

### IN과 BETWEEN

- `IN` 연산자는 `WHERE` 절에서 사용하며, 지정한 몇 개의 특정 값 중 하나를 고르는 역할을 합니다.
- `BETWEEN` 연산자는 `WHERE` 절에서 사용하며, 특정 범위 사이의 값을 선택하는 역할을 합니다.

**IN 예시**

```sql
SELECT *
FROM products
WHERE vend_id IN ('DLL01', 'BRS01');
```

**BETWEEN 예시**

```sql
SELECT *
FROM products
WHERE prod_price BETWEEN 3 AND 5;
```

### AND, OR, NOT

- `AND`, `OR`, `NOT`은 필터링 조건을 논리적으로 처리하는 명령입니다.
- `AND`는 `OR`보다 우선순위가 높으므로, 처리 순서를 명확히 하려면 `()`를 사용할 수 있습니다.
- `AND` 연산자는 좌우 조건을 모두 만족해야 함을 의미합니다.
- `OR` 연산자는 좌우 조건 중 하나만 만족하면 됨을 의미합니다.
- `NOT` 연산자는 조건을 부정하는 데 사용합니다.

**AND 예시**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE vend_id = 'DLL01' AND prod_price <= 4;
```

**OR 예시**

```ini
SELECT prod_id, prod_name, prod_price
FROM products
WHERE vend_id = 'DLL01' OR vend_id = 'BRS01';
```

**NOT 예시**

```sql
SELECT *
FROM products
WHERE prod_price NOT BETWEEN 3 AND 5;
```

### LIKE

- `LIKE` 연산자는 `WHERE` 절에서 사용하며, 문자열이 패턴과 일치하는지 판단하는 역할을 합니다.
- 필드가 텍스트 값일 때만 `LIKE`를 사용합니다.
- `LIKE`는 `%`와 `_` 두 가지 와일드카드 매칭 옵션을 지원합니다.
- 와일드카드를 남용하지 마세요. 와일드카드가 맨 앞에 오면 매칭이 매우 느려집니다.
- `%`는 임의의 문자가 임의의 횟수만큼 나타남을 의미합니다.
- `_`는 임의의 문자가 한 번 나타남을 의미합니다.

**% 예시**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE prod_name LIKE '%bean bag%';
```

**\_ 예시**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE prod_name LIKE '__ inch teddy bear';
```

## 조인

JOIN은 "연결"이라는 뜻으로, 이름 그대로 SQL JOIN 절은 둘 이상의 테이블을 결합해서 조회하는 데 사용합니다.

테이블을 조인할 때는 각 테이블에서 필드를 하나씩 골라 이 필드들의 값을 비교하며, 값이 같은 두 레코드는 하나로 합쳐집니다. **테이블 조인의 본질은 서로 다른 테이블의 레코드를 합쳐 새 테이블을 만드는 것입니다. 물론 이 새 테이블은 임시이며, 이번 쿼리가 진행되는 동안에만 존재합니다**.

`JOIN`으로 두 테이블을 조인하는 기본 문법은 다음과 같습니다.

```sql
select table1.column1, table2.column2...
from table1
join table2
on table1.common_column1 = table2.common_column2;
```

`table1.common_column1 = table2.common_column2`는 조인 조건이며, 이 조건을 만족하는 레코드만 한 행으로 합쳐집니다. =, >, <, <>, <=, >=, !=, `between`, `like`, `not` 등 여러 연산자로 테이블을 조인할 수 있지만 가장 흔한 것은 =입니다.

두 테이블에 이름이 같은 필드가 있을 때는, 데이터베이스 엔진이 어느 테이블의 필드인지 구분할 수 있도록 같은 이름의 필드를 쓸 때 테이블 이름을 붙여야 합니다. 물론 쓰려는 필드 이름이 두 테이블에서 유일하다면 위 형식을 쓰지 않고 필드 이름만 써도 됩니다.

또한 두 테이블의 연결 필드 이름이 같다면 `ON` 대신 `USING` 절을 사용할 수도 있습니다. 예를 들면 다음과 같습니다.

```sql
# join....on
select c.cust_name, o.order_num
from Customers c
inner join Orders o
on c.cust_id = o.cust_id
order by c.cust_name;

# 두 테이블의 연결 필드 이름이 같다면 USING 절도 사용할 수 있습니다: join....using()
select c.cust_name, o.order_num
from Customers c
inner join Orders o
using(cust_id)
order by c.cust_name;
```

**`ON`과 `WHERE`의 차이**:

- 테이블을 조인할 때 SQL은 조인 조건에 따라 새 임시 테이블을 생성합니다. `ON`이 바로 조인 조건이며, 임시 테이블의 생성을 결정합니다.
- `WHERE`는 임시 테이블이 생성된 뒤 임시 테이블의 데이터를 필터링해 최종 결과 집합을 만듭니다. 이 시점에는 이미 JOIN-ON이 없습니다.

따라서 정리하면 **SQL은 먼저 ON으로 임시 테이블을 생성하고, 그다음 WHERE로 임시 테이블을 걸러냅니다**.

SQL은 `JOIN` 왼쪽에 수식 키워드를 붙여 서로 다른 유형의 조인을 만들 수 있게 하며, 다음 표와 같습니다.

| 조인 유형                                 | 설명                                                                                                  |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| INNER JOIN 내부 조인                      | (기본 조인 방식) 두 테이블 모두에 조건을 만족하는 레코드가 있을 때만 행을 반환합니다.                 |
| LEFT JOIN / LEFT OUTER JOIN 왼쪽(외부) 조인 | 오른쪽 테이블에 조건을 만족하는 행이 없더라도 왼쪽 테이블의 모든 행을 반환합니다.                     |
| RIGHT JOIN / RIGHT OUTER JOIN 오른쪽(외부) 조인 | 왼쪽 테이블에 조건을 만족하는 행이 없더라도 오른쪽 테이블의 모든 행을 반환합니다.                 |
| FULL JOIN / FULL OUTER JOIN 전체(외부) 조인 | 두 테이블 중 하나라도 조건을 만족하는 레코드가 있으면 행을 반환합니다.                                |
| SELF JOIN                                 | 테이블 하나를 자기 자신에게 조인하여 마치 그 테이블이 두 개인 것처럼 다룹니다. 두 테이블을 구분하기 위해 SQL 문장에서 적어도 하나의 테이블 이름을 바꿔야 합니다. |
| CROSS JOIN                                | 교차 조인으로, 둘 이상의 조인 테이블에서 레코드 집합의 카테시안 곱을 반환합니다.                      |

아래 그림은 LEFT JOIN, RIGHT JOIN, INNER JOIN, OUTER JOIN과 관련된 7가지 사용법을 보여 줍니다.

![](https://oss.javaguide.cn/p3-juejin/701670942f0f45d3a3a2187cd04a12ad~tplv-k3u1fbpfcp-zoom-1.png)

수식어 없이 `JOIN`만 쓰면 기본적으로 `INNER JOIN`입니다.

`INNER JOIN`에는 "**암시적 내부 조인**"이라고 하는 암시적 표기법도 있습니다. `INNER JOIN` 키워드 없이 `WHERE` 문으로 내부 조인의 기능을 구현하는 방식입니다.

```sql
# 암시적 내부 조인
select c.cust_name, o.order_num
from Customers c, Orders o
where c.cust_id = o.cust_id
order by c.cust_name;

# 명시적 내부 조인
select c.cust_name, o.order_num
from Customers c inner join Orders o
using(cust_id)
order by c.cust_name;
```

## 결합

`UNION` 연산자는 둘 이상의 쿼리 결과를 결합해 하나의 결과 집합을 만들며, 이 결과 집합에는 `UNION`에 참여한 쿼리에서 추출한 행이 포함됩니다.

`UNION`의 기본 규칙:

- 모든 쿼리의 열 개수와 열 순서가 같아야 합니다.
- 각 쿼리에서 다루는 테이블 열의 데이터 타입은 같거나 호환되어야 합니다.
- 보통 반환되는 열 이름은 첫 번째 쿼리에서 가져옵니다.

기본적으로 `UNION` 연산자는 서로 다른 값을 선택합니다. 중복된 값을 허용하려면 `UNION ALL`을 사용하세요.

```sql
SELECT column_name(s) FROM table1
UNION ALL
SELECT column_name(s) FROM table2;
```

`UNION` 결과 집합의 열 이름은 항상 `UNION`의 첫 번째 `SELECT` 문의 열 이름과 같습니다.

`JOIN` vs `UNION`:

- `JOIN`에서 조인하는 테이블의 열은 다를 수 있지만, `UNION`에서는 모든 쿼리의 열 개수와 열 순서가 같아야 합니다.
- `UNION`은 쿼리 결과의 행을 한데 모으지만(세로로 배치), `JOIN`은 쿼리 결과의 열을 한데 모읍니다(가로로 배치). 즉 카테시안 곱을 형성합니다.

## 함수

데이터베이스마다 함수가 서로 다른 경우가 많아 이식성이 없습니다. 이 절에서는 주로 MySQL의 함수를 예로 듭니다.

### 텍스트 처리

| 함수                 | 설명                     |
| -------------------- | ------------------------ |
| `LEFT()`, `RIGHT()`  | 왼쪽 또는 오른쪽의 문자  |
| `LOWER()`, `UPPER()` | 소문자 또는 대문자로 변환 |
| `LTRIM()`, `RTRIM()` | 왼쪽 또는 오른쪽 공백 제거 |
| `LENGTH()`           | 길이(바이트 단위)        |
| `SOUNDEX()`          | 음성 값으로 변환         |

이 중 **`SOUNDEX()`** 는 문자열을 그 발음 표현을 나타내는 영숫자 패턴으로 변환할 수 있습니다.

```sql
SELECT *
FROM mytable
WHERE SOUNDEX(col1) = SOUNDEX('apple')
```

### 날짜와 시간 처리

- 날짜 형식: `YYYY-MM-DD`
- 시간 형식: `HH:MM:SS`

| 함수            | 설명                                   |
| --------------- | -------------------------------------- |
| `AddDate()`     | 날짜(일, 주 등)를 더함                 |
| `AddTime()`     | 시간(시, 분 등)을 더함                 |
| `CurDate()`     | 현재 날짜를 반환                       |
| `CurTime()`     | 현재 시간을 반환                       |
| `Date()`        | 날짜시간의 날짜 부분을 반환            |
| `DateDiff()`    | 두 날짜의 차이를 계산                  |
| `Date_Add()`    | 매우 유연한 날짜 연산 함수             |
| `Date_Format()` | 형식화된 날짜 또는 시간 문자열을 반환  |
| `Day()`         | 날짜의 일(day) 부분을 반환             |
| `DayOfWeek()`   | 날짜에 해당하는 요일을 반환            |
| `Hour()`        | 시간의 시(hour) 부분을 반환            |
| `Minute()`      | 시간의 분(minute) 부분을 반환          |
| `Month()`       | 날짜의 월(month) 부분을 반환           |
| `Now()`         | 현재 날짜와 시간을 반환                |
| `Second()`      | 시간의 초(second) 부분을 반환          |
| `Time()`        | 날짜시간의 시간 부분을 반환            |
| `Year()`        | 날짜의 연도 부분을 반환                |

### 수치 처리

| 함수   | 설명        |
| ------ | ----------- |
| SIN()  | 사인        |
| COS()  | 코사인      |
| TAN()  | 탄젠트      |
| ABS()  | 절댓값      |
| SQRT() | 제곱근      |
| MOD()  | 나머지      |
| EXP()  | 지수        |
| PI()   | 원주율      |
| RAND() | 난수        |

### 집계

| 함수      | 설명                 |
| --------- | -------------------- |
| `AVG()`   | 열의 평균값을 반환   |
| `COUNT()` | 열의 행 수를 반환    |
| `MAX()`   | 열의 최댓값을 반환   |
| `MIN()`   | 열의 최솟값을 반환   |
| `SUM()`   | 열 값의 합을 반환    |

`AVG()`는 NULL 행을 무시합니다.

`DISTINCT`를 사용하면 집계 함수가 서로 다른 값만 집계하게 할 수 있습니다.

```sql
SELECT AVG(DISTINCT col1) AS avg_col
FROM mytable
```

**이어서 DDL 문장의 사용법을 소개하겠습니다. DDL의 주요 기능은 데이터베이스 객체(예: 데이터베이스, 데이터 테이블, 뷰, 인덱스 등)를 정의하는 것입니다.**

## 데이터 정의

### 데이터베이스(DATABASE)

#### 데이터베이스 생성

```sql
CREATE DATABASE test;
```

#### 데이터베이스 삭제

```sql
DROP DATABASE test;
```

#### 데이터베이스 선택

```sql
USE test;
```

### 데이터 테이블(TABLE)

#### 데이터 테이블 생성

**일반 생성**

```sql
CREATE TABLE user (
  id int(10) unsigned NOT NULL COMMENT 'Id',
  username varchar(64) NOT NULL DEFAULT 'default' COMMENT '사용자 이름',
  password varchar(64) NOT NULL DEFAULT 'default' COMMENT '비밀번호',
  email varchar(64) NOT NULL DEFAULT 'default' COMMENT '이메일'
) COMMENT='사용자 테이블';
```

**기존 테이블을 기반으로 새 테이블 생성**

```sql
CREATE TABLE vip_user AS
SELECT * FROM user;
```

#### 데이터 테이블 삭제

```sql
DROP TABLE user;
```

#### 데이터 테이블 수정

**열 추가**

```sql
ALTER TABLE user
ADD age int(3);
```

**열 삭제**

```sql
ALTER TABLE user
DROP COLUMN age;
```

**열 수정**

```sql
ALTER TABLE `user`
MODIFY COLUMN age tinyint;
```

**기본 키 추가**

```sql
ALTER TABLE user
ADD PRIMARY KEY (id);
```

**기본 키 삭제**

```sql
ALTER TABLE user
DROP PRIMARY KEY;
```

### 뷰(VIEW)

정의:

- 뷰는 SQL 문장의 결과 집합을 기반으로 한 시각화된 테이블입니다.
- 뷰는 가상 테이블로, 자체적으로 데이터를 포함하지 않으므로 인덱스 작업을 할 수 없습니다. 뷰에 대한 조작은 일반 테이블에 대한 조작과 같습니다.

역할:

- 복잡한 조인 같은 복잡한 SQL 작업을 단순화합니다.
- 실제 테이블 데이터의 일부만 사용합니다.
- 사용자에게 뷰에 대한 접근 권한만 부여하여 데이터 보안을 보장합니다.
- 데이터 형식과 표현을 변경합니다.

![MySQL 뷰](https://oss.javaguide.cn/p3-juejin/ec4c975296ea4a7097879dac7c353878~tplv-k3u1fbpfcp-zoom-1.jpeg)

#### 뷰 생성

```sql
CREATE VIEW top_10_user_view AS
SELECT id, username
FROM user
WHERE id < 10;
```

#### 뷰 삭제

```sql
DROP VIEW top_10_user_view;
```

### 인덱스(INDEX)

**인덱스는 데이터를 빠르게 조회하고 검색하는 데 사용하는 자료 구조이며, 본질적으로는 정렬된 자료 구조로 볼 수 있습니다.**

인덱스의 역할은 책의 목차와 같습니다. 비유하자면, 사전에서 글자를 찾을 때 목차가 없으면 한 페이지씩 넘기며 찾고 싶은 글자를 찾아야 하므로 속도가 매우 느립니다. 목차가 있으면 먼저 목차에서 글자의 위치를 찾은 뒤 바로 그 페이지를 펼치면 됩니다.

**장점**:

- 인덱스를 사용하면 데이터 검색 속도를 크게 높일 수 있습니다(검색할 데이터량이 크게 줄어듭니다). 이것이 인덱스를 만드는 가장 주된 이유입니다.
- 유니크 인덱스를 만들면 데이터베이스 테이블의 각 행 데이터가 유일하도록 보장할 수 있습니다.

**단점**:

- 인덱스를 만들고 유지하는 데 많은 시간이 듭니다. 테이블의 데이터를 추가·수정·삭제할 때 해당 데이터에 인덱스가 있으면 인덱스도 동적으로 수정해야 하므로 SQL 실행 효율이 떨어집니다.
- 인덱스는 물리 파일로 저장해야 하므로 일정한 공간도 차지합니다.

그렇다면 **인덱스를 사용하면 반드시 조회 성능이 좋아질까요?**

대부분의 경우 인덱스 조회는 풀 테이블 스캔보다 빠릅니다. 하지만 데이터베이스의 데이터량이 많지 않다면 인덱스를 사용해도 큰 향상이 없을 수 있습니다.

인덱스에 대한 자세한 소개는 제가 쓴 [MySQL 인덱스 상세 설명](https://javaguide.cn/database/mysql/mysql-index.html) 글을 참고하세요.

#### 인덱스 생성

```sql
CREATE INDEX user_index
ON user (id);
```

#### 인덱스 추가

```sql
ALTER table user ADD INDEX user_index(id)
```

#### 유니크 인덱스 생성

```sql
CREATE UNIQUE INDEX user_index
ON user (id);
```

#### 인덱스 삭제

```sql
ALTER TABLE user
DROP INDEX user_index;
```

### 제약 조건

SQL 제약 조건은 테이블 안의 데이터 규칙을 정하는 데 사용합니다.

제약 조건을 위반하는 데이터 동작이 있으면 그 동작은 제약 조건에 의해 중단됩니다.

제약 조건은 테이블을 생성할 때(CREATE TABLE 문) 정하거나, 테이블을 생성한 후(ALTER TABLE 문)에 정할 수 있습니다.

제약 조건 유형:

- `NOT NULL` - 해당 열에 NULL 값을 저장할 수 없음을 나타냅니다.
- `UNIQUE` - 해당 열의 각 행이 유일한 값을 가져야 함을 보장합니다.
- `PRIMARY KEY` - NOT NULL과 UNIQUE의 결합입니다. 해당 열(또는 두 개 이상 열의 조합)이 유일한 식별자를 갖도록 보장하여, 테이블에서 특정 레코드를 더 쉽고 빠르게 찾도록 돕습니다.
- `FOREIGN KEY` - 한 테이블의 데이터가 다른 테이블의 값과 일치하도록 하는 참조 무결성을 보장합니다.
- `CHECK` - 열의 값이 지정한 조건에 맞도록 보장합니다.
- `DEFAULT` - 열에 값을 지정하지 않았을 때의 기본값을 정합니다.

테이블 생성 시 제약 조건 사용:

```sql
CREATE TABLE Users (
  Id INT(10) UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '자동 증가 Id',
  Username VARCHAR(64) NOT NULL UNIQUE DEFAULT 'default' COMMENT '사용자 이름',
  Password VARCHAR(64) NOT NULL DEFAULT 'default' COMMENT '비밀번호',
  Email VARCHAR(64) NOT NULL DEFAULT 'default' COMMENT '이메일 주소',
  Enabled TINYINT(4) DEFAULT NULL COMMENT '유효 여부',
  PRIMARY KEY (Id)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COMMENT='사용자 테이블';
```

**이어서 TCL 문장의 사용법을 소개하겠습니다. TCL의 주요 기능은 데이터베이스의 트랜잭션을 관리하는 것입니다.**

## 트랜잭션 처리

`SELECT` 문은 롤백할 수 없으며, `SELECT` 문을 롤백하는 것은 의미도 없습니다. `CREATE`와 `DROP` 문도 롤백할 수 없습니다.

**MySQL은 기본적으로 암시적 커밋**입니다. 문장을 하나 실행할 때마다 그 문장을 하나의 트랜잭션으로 보고 커밋합니다. `START TRANSACTION` 문이 나타나면 암시적 커밋이 꺼지고, `COMMIT` 또는 `ROLLBACK` 문이 실행된 후에는 트랜잭션이 자동으로 닫히면서 암시적 커밋이 다시 복원됩니다.

`set autocommit=0`으로 자동 커밋을 취소할 수 있으며, `set autocommit=1`을 할 때까지 커밋되지 않습니다. `autocommit` 플래그는 서버가 아니라 각 연결을 대상으로 합니다.

명령:

- `START TRANSACTION` - 트랜잭션의 시작점을 표시하는 명령입니다.
- `SAVEPOINT` - 세이브포인트를 만드는 명령입니다.
- `ROLLBACK TO` - 지정한 세이브포인트로 롤백하는 명령입니다. 세이브포인트를 설정하지 않았다면 `START TRANSACTION` 문이 있는 곳으로 롤백됩니다.
- `COMMIT` - 트랜잭션을 커밋합니다.

```sql
-- 트랜잭션 시작
START TRANSACTION;

-- 삽입 작업 A
INSERT INTO `user`
VALUES (1, 'root1', 'root1', 'xxxx@163.com');

-- 세이브포인트 updateA 생성
SAVEPOINT updateA;

-- 삽입 작업 B
INSERT INTO `user`
VALUES (2, 'root2', 'root2', 'xxxx@163.com');

-- 세이브포인트 updateA로 롤백
ROLLBACK TO updateA;

-- 트랜잭션 커밋, 작업 A만 적용됨
COMMIT;
```

**이어서 DCL 문장의 사용법을 소개하겠습니다. DCL의 주요 기능은 사용자의 접근 권한을 제어하는 것입니다.**

## 권한 제어

사용자 계정에 권한을 부여하려면 `GRANT` 명령을 사용할 수 있습니다. 사용자의 권한을 회수하려면 `REVOKE` 명령을 사용할 수 있습니다. 여기서는 MySQL을 예로 들어 권한 제어의 실제 적용을 소개합니다.

`GRANT` 권한 부여 문법:

```sql
GRANT privilege,[privilege],.. ON privilege_level
TO user [IDENTIFIED BY password]
[REQUIRE tsl_option]
[WITH [GRANT_OPTION | resource_option]];
```

간단히 설명하면 다음과 같습니다.

1. `GRANT` 키워드 뒤에 하나 이상의 권한을 지정합니다. 사용자에게 여러 권한을 부여한다면 각 권한은 쉼표로 구분합니다.
2. `ON privilege_level`은 권한이 적용되는 레벨을 정합니다. MySQL은 global(`*.*`), database(`database.*`), table(`database.table`), 열 레벨을 지원합니다. 열 권한 레벨을 사용한다면 각 권한 뒤에 하나 또는 쉼표로 구분된 열 목록을 지정해야 합니다.
3. `user`는 권한을 부여할 사용자입니다. 사용자가 이미 존재하면 `GRANT` 문은 그 권한을 수정하고, 그렇지 않으면 `GRANT` 문이 새 사용자를 생성합니다. 선택적인 `IDENTIFIED BY` 절로 사용자의 새 비밀번호를 설정할 수 있습니다.
4. `REQUIRE tsl_option`은 사용자가 SSL, X059 같은 보안 연결로 데이터베이스 서버에 연결해야 하는지 지정합니다.
5. 선택적인 `WITH GRANT OPTION` 절을 사용하면 자신이 가진 권한을 다른 사용자에게 부여하거나 다른 사용자로부터 삭제할 수 있습니다. 또한 `WITH` 절로 MySQL 데이터베이스 서버의 리소스를 할당할 수 있습니다. 예를 들어 사용자가 한 시간에 사용할 수 있는 연결 수나 문장 수를 설정할 수 있으며, 이는 MySQL 공유 호스팅 같은 공유 환경에서 매우 유용합니다.

`REVOKE` 권한 회수 문법:

```sql
REVOKE   privilege_type [(column_list)]
        [, priv_type [(column_list)]]...
ON [object_type] privilege_level
FROM user [, user]...
```

간단히 설명하면 다음과 같습니다.

1. `REVOKE` 키워드 뒤에 사용자로부터 회수할 권한 목록을 지정합니다. 권한은 쉼표로 구분해야 합니다.
2. `ON` 절에서 권한을 회수할 권한 레벨을 지정합니다.
3. `FROM` 절에서 권한을 회수할 사용자 계정을 지정합니다.

`GRANT`와 `REVOKE`는 여러 수준에서 접근 권한을 제어할 수 있습니다.

- 서버 전체: `GRANT ALL`과 `REVOKE ALL` 사용
- 데이터베이스 전체: `ON database.*` 사용
- 특정 테이블: `ON database.table` 사용
- 특정 열
- 특정 저장 프로시저

새로 생성된 계정에는 어떤 권한도 없습니다. 계정은 `username@host` 형식으로 정의하며, `username@%`는 기본 호스트 이름을 사용합니다. MySQL의 계정 정보는 mysql 데이터베이스에 저장됩니다.

```sql
USE mysql;
SELECT user FROM user;
```

다음 표는 `GRANT`와 `REVOKE` 문에서 사용할 수 있는 모든 허용 권한을 설명합니다.

| **권한**                | **설명**                                                                                                | **레벨** |        |          |          |     |     |
| ----------------------- | ------------------------------------------------------------------------------------------------------- | -------- | ------ | -------- | -------- | --- | --- |
| **전역**                | 데이터베이스                                                                                            | **테이블** | **열** | **프로시저** | **프록시** |     |     |
| ALL [PRIVILEGES]        | GRANT OPTION을 제외한, 지정한 접근 레벨의 모든 권한을 부여                                              |          |        |          |          |     |     |
| ALTER                   | 사용자가 ALTER TABLE 문을 사용할 수 있도록 허용                                                         | X        | X      | X        |          |     |     |
| ALTER ROUTINE           | 사용자가 저장된 루틴을 변경하거나 삭제할 수 있도록 허용                                                 | X        | X      |          |          | X   |     |
| CREATE                  | 사용자가 데이터베이스와 테이블을 생성할 수 있도록 허용                                                  | X        | X      | X        |          |     |     |
| CREATE ROUTINE          | 사용자가 저장된 루틴을 생성할 수 있도록 허용                                                            | X        | X      |          |          |     |     |
| CREATE TABLESPACE       | 사용자가 테이블스페이스와 로그 파일 그룹을 생성, 변경, 삭제할 수 있도록 허용                            | X        |        |          |          |     |     |
| CREATE TEMPORARY TABLES | 사용자가 CREATE TEMPORARY TABLE로 임시 테이블을 생성할 수 있도록 허용                                   | X        | X      |          |          |     |     |
| CREATE USER             | 사용자가 CREATE USER, DROP USER, RENAME USER, REVOKE ALL PRIVILEGES 문을 사용할 수 있도록 허용          | X        |        |          |          |     |     |
| CREATE VIEW             | 사용자가 뷰를 생성하거나 수정할 수 있도록 허용                                                          | X        | X      | X        |          |     |     |
| DELETE                  | 사용자가 DELETE를 사용할 수 있도록 허용                                                                 | X        | X      | X        |          |     |     |
| DROP                    | 사용자가 데이터베이스, 테이블, 뷰를 삭제할 수 있도록 허용                                               | X        | X      | X        |          |     |     |
| EVENT                   | 이벤트 스케줄러의 이벤트 사용을 활성화                                                                  | X        | X      |          |          |     |     |
| EXECUTE                 | 사용자가 저장된 루틴을 실행할 수 있도록 허용                                                            | X        | X      | X        |          |     |     |
| FILE                    | 사용자가 데이터베이스 디렉터리의 모든 파일을 읽을 수 있도록 허용                                        | X        |        |          |          |     |     |
| GRANT OPTION            | 사용자가 다른 계정의 권한을 부여하거나 회수할 수 있는 권한을 갖도록 허용                                | X        | X      | X        |          | X   | X   |
| INDEX                   | 사용자가 인덱스를 생성하거나 삭제할 수 있도록 허용                                                      | X        | X      | X        |          |     |     |
| INSERT                  | 사용자가 INSERT 문을 사용할 수 있도록 허용                                                              | X        | X      | X        | X        |     |     |
| LOCK TABLES             | 사용자가 SELECT 권한이 있는 테이블에 LOCK TABLES를 사용할 수 있도록 허용                                | X        | X      |          |          |     |     |
| PROCESS                 | 사용자가 SHOW PROCESSLIST 문으로 모든 프로세스를 볼 수 있도록 허용                                      | X        |        |          |          |     |     |
| PROXY                   | 사용자 프록시를 활성화                                                                                  |          |        |          |          |     |     |
| REFERENCES              | 사용자가 외래 키를 생성할 수 있도록 허용                                                                | X        | X      | X        | X        |     |     |
| RELOAD                  | 사용자가 FLUSH 작업을 사용할 수 있도록 허용                                                             | X        |        |          |          |     |     |
| REPLICATION CLIENT      | 사용자가 마스터 서버나 슬레이브 서버의 위치를 조회할 수 있도록 허용                                     | X        |        |          |          |     |     |
| REPLICATION SLAVE       | 사용자가 복제 슬레이브를 사용해 마스터 서버에서 바이너리 로그 이벤트를 읽을 수 있도록 허용              | X        |        |          |          |     |     |
| SELECT                  | 사용자가 SELECT 문을 사용할 수 있도록 허용                                                              | X        | X      | X        | X        |     |     |
| SHOW DATABASES          | 사용자가 모든 데이터베이스를 표시할 수 있도록 허용                                                      | X        |        |          |          |     |     |
| SHOW VIEW               | 사용자가 SHOW CREATE VIEW 문을 사용할 수 있도록 허용                                                    | X        | X      | X        |          |     |     |
| SHUTDOWN                | 사용자가 mysqladmin shutdown 명령을 사용할 수 있도록 허용                                               | X        |        |          |          |     |     |
| SUPER                   | 사용자가 CHANGE MASTER TO, KILL, PURGE BINARY LOGS, SET GLOBAL, mysqladmin 명령 같은 다른 관리 작업을 사용할 수 있도록 허용 | X        |        |          |          |     |     |
| TRIGGER                 | 사용자가 TRIGGER 작업을 사용할 수 있도록 허용                                                           | X        | X      | X        |          |     |     |
| UPDATE                  | 사용자가 UPDATE 문을 사용할 수 있도록 허용                                                              | X        | X      | X        | X        |     |     |
| USAGE                   | "권한 없음"과 같음                                                                                      |          |        |          |          |     |     |

### 계정 생성

```sql
CREATE USER myuser IDENTIFIED BY 'mypassword';
```

### 계정 이름 변경

```sql
UPDATE user SET user='newuser' WHERE user='myuser';
FLUSH PRIVILEGES;
```

### 계정 삭제

```sql
DROP USER myuser;
```

### 권한 조회

```sql
SHOW GRANTS FOR myuser;
```

### 권한 부여

```sql
GRANT SELECT, INSERT ON *.* TO myuser;
```

### 권한 회수

```sql
REVOKE SELECT, INSERT ON *.* FROM myuser;
```

### 비밀번호 변경

```sql
SET PASSWORD FOR myuser = 'mypass';
```

## 저장 프로시저

저장 프로시저는 일련의 SQL 작업을 일괄 처리하는 것으로 볼 수 있습니다. 저장 프로시저는 트리거, 다른 저장 프로시저, 그리고 Java, Python, PHP 같은 애플리케이션에서 호출할 수 있습니다.

![MySQL 저장 프로시저](https://oss.javaguide.cn/p3-juejin/60afdc9c9a594f079727ec64a2e698a3~tplv-k3u1fbpfcp-zoom-1.jpeg)

저장 프로시저를 사용할 때의 장점:

- 코드 캡슐화로 어느 정도의 보안이 보장됩니다.
- 코드 재사용이 가능합니다.
- 미리 컴파일되므로 성능이 매우 높습니다.

저장 프로시저 생성:

- 명령줄에서 저장 프로시저를 생성할 때는 구분자를 직접 정의해야 합니다. 명령줄은 `;`를 종료 문자로 사용하는데 저장 프로시저 안에도 세미콜론이 있어서, 이 세미콜론을 종료 문자로 잘못 인식해 문법 오류가 발생하기 때문입니다.
- `in`, `out`, `inout` 세 가지 매개변수를 포함합니다.
- 변수에 값을 할당할 때는 모두 `select into` 문을 사용해야 합니다.
- 한 번에 변수 하나에만 값을 할당할 수 있으며, 집합 연산은 지원하지 않습니다.

주의할 점은 **알리바바의 『Java 개발 매뉴얼』이 저장 프로시저 사용을 강제로 금지한다는 것입니다. 저장 프로시저는 디버깅과 확장이 어렵고 이식성도 없기 때문입니다.**

![](https://oss.javaguide.cn/p3-juejin/93a5e011ade4450ebfa5d82057532a49~tplv-k3u1fbpfcp-zoom-1.png)

실제로 프로젝트에서 사용할지 말지는 프로젝트의 실제 요구 사항에 따라 장단점을 잘 따져 결정하면 됩니다!

### 저장 프로시저 생성

```sql
DROP PROCEDURE IF EXISTS `proc_adder`;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` PROCEDURE `proc_adder`(IN a int, IN b int, OUT sum int)
BEGIN
    DECLARE c int;
    if a is null then set a = 0;
    end if;

    if b is null then set b = 0;
    end if;

    set sum  = a + b;
END
;;
DELIMITER ;
```

### 저장 프로시저 사용

```less
set @b=5;
call proc_adder(2,@b,@s);
select @s as sum;
```

## 커서

커서(cursor)는 DBMS 서버에 저장된 데이터베이스 쿼리로, `SELECT` 문 자체가 아니라 그 문장이 검색해 낸 결과 집합입니다.

저장 프로시저에서 커서를 사용하면 결과 집합을 이동하며 순회할 수 있습니다.

커서는 주로 대화형 애플리케이션에서 사용되며, 사용자가 화면의 데이터를 스크롤하면서 데이터를 둘러보거나 변경해야 할 때 쓰입니다.

커서를 사용하는 몇 가지 명확한 단계:

- 커서를 사용하기 전에 반드시 선언(정의)해야 합니다. 이 과정에서는 실제로 데이터를 검색하지 않고, 사용할 `SELECT` 문과 커서 옵션만 정의합니다.

- 일단 선언한 뒤에는 사용하기 위해 커서를 열어야 합니다. 이 과정에서 앞서 정의한 SELECT 문으로 데이터를 실제로 검색합니다.

- 데이터가 채워진 커서에서는 필요에 따라 각 행을 꺼냅니다(검색합니다).

- 커서 사용이 끝나면 반드시 커서를 닫아야 하며, 가능하다면 커서를 해제합니다(DBMS에 따라 다릅니다).

```sql
DELIMITER $
CREATE  PROCEDURE getTotal()
BEGIN
    DECLARE total INT;
    -- 커서 데이터를 받을 변수 생성
    DECLARE sid INT;
    DECLARE sname VARCHAR(10);
    -- 총계 변수 생성
    DECLARE sage INT;
    -- 종료 플래그 변수 생성
    DECLARE done INT DEFAULT false;
    -- 커서 생성
    DECLARE cur CURSOR FOR SELECT id,name,age from cursor_table where age>30;
    -- 커서 루프가 끝날 때의 반환값 지정
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = true;
    SET total = 0;
    OPEN cur;
    FETCH cur INTO sid, sname, sage;
    WHILE(NOT done)
    DO
        SET total = total + 1;
        FETCH cur INTO sid, sname, sage;
    END WHILE;

    CLOSE cur;
    SELECT total;
END $
DELIMITER ;

-- 저장 프로시저 호출
call getTotal();
```

## 트리거

트리거는 테이블 조작과 관련된 데이터베이스 객체로, 트리거가 속한 테이블에서 지정한 이벤트가 발생하면 이 객체가 호출됩니다. 즉 테이블의 조작 이벤트가 테이블의 트리거 실행을 유발합니다.

트리거를 사용해 감사 추적(Audit Trail)을 하여 변경 기록을 다른 테이블에 남길 수 있습니다.

트리거를 사용할 때의 장점:

- SQL 트리거는 데이터 무결성을 검사하는 또 다른 방법을 제공합니다.
- SQL 트리거는 데이터베이스 계층의 비즈니스 로직에서 발생한 오류를 포착할 수 있습니다.
- SQL 트리거는 예약 작업을 실행하는 또 다른 방법을 제공합니다. SQL 트리거를 사용하면 테이블의 데이터를 변경하기 전이나 후에 트리거가 자동으로 호출되므로 예약 작업이 실행되기를 기다릴 필요가 없습니다.
- SQL 트리거는 테이블의 데이터 변경을 감사하는 데 매우 유용합니다.

트리거를 사용할 때의 단점:

- SQL 트리거는 확장 검증만 제공할 뿐 모든 검증을 대체할 수 없습니다. 일부 간단한 검증은 애플리케이션 계층에서 해야 합니다. 예를 들어 JavaScript로 클라이언트에서 사용자의 입력을 검증하거나, 서버 측 스크립트 언어(JSP, PHP, ASP.NET, Perl 등)로 서버에서 사용자의 입력을 검증할 수 있습니다.
- 클라이언트 애플리케이션에서 SQL 트리거를 호출하고 실행하는 것이 눈에 보이지 않아서, 데이터베이스 계층에서 무슨 일이 일어나는지 파악하기 어렵습니다.
- SQL 트리거는 데이터베이스 서버의 오버헤드를 늘릴 수 있습니다.

MySQL은 트리거에서 CALL 문을 사용하는 것을 허용하지 않습니다. 즉 저장 프로시저를 호출할 수 없습니다.

> 참고: MySQL에서 세미콜론 `;`은 문장의 종료 식별자이며, 세미콜론을 만나면 해당 문장이 끝났음을 의미하므로 MySQL이 실행을 시작할 수 있습니다. 따라서 인터프리터는 트리거 실행 동작 안의 세미콜론을 만나자마자 실행을 시작하고, BEGIN과 짝이 되는 END를 찾지 못해 오류가 발생합니다.
>
> 이때 `DELIMITER` 명령을 사용합니다(DELIMITER는 구분자, 즉 경계 문자라는 뜻입니다). 이것은 하나의 명령이므로 문장 종료 식별자가 필요 없으며, 문법은 `DELIMITER new_delimiter`입니다. `new_delimiter`는 길이가 1 이상인 기호로 설정할 수 있고 기본값은 세미콜론 `;`입니다. 이를 `$` 같은 다른 기호로 바꿀 수 있습니다 - `DELIMITER $`. 그 이후의 문장은 세미콜론으로 끝나도 인터프리터가 반응하지 않고, `$`를 만나야 비로소 문장이 끝났다고 간주합니다. 사용이 끝나면 다시 원래대로 바꿔 놓는 것을 잊지 마세요.

MySQL 5.7.2 버전 이전에는 테이블마다 최대 여섯 개의 트리거를 정의할 수 있었습니다.

- `BEFORE INSERT` - 테이블에 데이터를 삽입하기 전에 활성화됩니다.
- `AFTER INSERT` - 테이블에 데이터를 삽입한 후에 활성화됩니다.
- `BEFORE UPDATE` - 테이블의 데이터를 수정하기 전에 활성화됩니다.
- `AFTER UPDATE` - 테이블의 데이터를 수정한 후에 활성화됩니다.
- `BEFORE DELETE` - 테이블에서 데이터를 삭제하기 전에 활성화됩니다.
- `AFTER DELETE` - 테이블에서 데이터를 삭제한 후에 활성화됩니다.

하지만 MySQL 버전 5.7.2 이상부터는 같은 트리거 이벤트와 동작 시점에 대해 여러 트리거를 정의할 수 있습니다.

**`NEW`와 `OLD`**:

- MySQL은 `NEW`와 `OLD` 키워드를 정의하여, 트리거가 속한 테이블에서 트리거를 발생시킨 행 데이터를 나타냅니다.
- `INSERT` 트리거에서 `NEW`는 삽입될(`BEFORE`) 또는 이미 삽입된(`AFTER`) 새 데이터를 나타냅니다.
- `UPDATE` 트리거에서 `OLD`는 수정될 또는 이미 수정된 원래 데이터를, `NEW`는 수정될 또는 이미 수정된 새 데이터를 나타냅니다.
- `DELETE` 트리거에서 `OLD`는 삭제될 또는 이미 삭제된 원래 데이터를 나타냅니다.
- 사용 방법: `NEW.columnName` (columnName은 해당 데이터 테이블의 열 이름)

### 트리거 생성

> 힌트: 트리거의 핵심을 이해하려면 먼저 트리거를 생성하는 명령을 알아 둘 필요가 있습니다.

`CREATE TRIGGER` 명령은 트리거를 생성하는 데 사용합니다.

문법:

```sql
CREATE TRIGGER trigger_name
trigger_time
trigger_event
ON table_name
FOR EACH ROW
BEGIN
  trigger_statements
END;
```

설명:

- `trigger_name`: 트리거 이름
- `trigger_time`: 트리거가 발동하는 시점. 값은 `BEFORE` 또는 `AFTER`입니다.
- `trigger_event`: 트리거가 감시하는 이벤트. 값은 `INSERT`, `UPDATE`, `DELETE`입니다.
- `table_name`: 트리거의 감시 대상. 어느 테이블에 트리거를 만들지 지정합니다.
- `FOR EACH ROW`: 행 수준 감시로, MySQL의 고정된 문법이며 다른 DBMS는 다릅니다.
- `trigger_statements`: 트리거 실행 동작. 하나 이상의 SQL 문장 목록이며, 목록 안의 각 문장은 반드시 세미콜론 `;`으로 끝나야 합니다.

트리거의 발동 조건이 만족되면 `BEGIN`과 `END` 사이의 트리거 실행 동작이 수행됩니다.

예시:

```sql
DELIMITER $
CREATE TRIGGER `trigger_insert_user`
AFTER INSERT ON `user`
FOR EACH ROW
BEGIN
    INSERT INTO `user_history`(user_id, operate_type, operate_time)
    VALUES (NEW.id, 'add a user',  now());
END $
DELIMITER ;
```

### 트리거 조회

```sql
SHOW TRIGGERS;
```

### 트리거 삭제

```sql
DROP TRIGGER IF EXISTS trigger_insert_user;
```

## 추천 글

- [백엔드 프로그래머 필독: SQL 고성능 최적화 가이드! 35개 이상의 최적화 팁을 바로 GET!](https://mp.weixin.qq.com/s/I-ZT3zGTNBZ6egS7T09jyQ)(중국어 글)
- [백엔드 프로그래머 필독: 고품질 SQL 작성을 위한 30가지 조언](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247486461&idx=1&sn=60a22279196d084cc398936fe3b37772&chksm=cea24436f9d5cd20a4fa0e907590f3e700d7378b3f608d7b33bb52cfb96f503b7ccb65a1deed&token=1987003517&lang=zh_CN#rd)(중국어 글)
