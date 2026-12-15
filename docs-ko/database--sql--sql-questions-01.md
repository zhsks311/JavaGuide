---
title: SQL 면접 단골 문제 정리 (1)
description: SQL 면접 단골 문제 정리 첫 번째 글입니다. SELECT 데이터 조회, WHERE 조건 필터링, ORDER BY 정렬, DISTINCT 중복 제거, LIMIT 페이징 등 기본 조회 연산과 Nowcoder 실전 문제 풀이를 다룹니다.
category: 데이터베이스
tag:
  - 데이터베이스 기초
  - SQL
head:
  - - meta
    - name: keywords
      content: SQL 면접 문제,SELECT 조회,WHERE 조건,ORDER BY 정렬,DISTINCT 중복 제거,LIMIT 페이징,SQL 기초
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/sql/sql-questions-01.md

> 문제 출처: [Nowcoder - SQL 필수 지식](https://www.nowcoder.com/exam/oj?page=1&tab=SQL%E7%AF%87&topicId=298)

## 데이터 조회

`SELECT`는 데이터베이스에서 데이터를 조회할 때 사용합니다.

### Customers 테이블에서 모든 ID 조회하기

다음과 같은 `Customers` 테이블이 있습니다.

| cust_id |
| ------- |
| A       |
| B       |
| C       |

SQL 문을 작성하여 `Customers` 테이블에서 모든 `cust_id`를 조회하세요.

정답:

```sql
SELECT cust_id
FROM Customers
```

### 주문된 상품 목록 조회하기

`OrderItems` 테이블에는 NULL이 아닌 `prod_id` 열이 있으며, 이는 상품 ID를 나타냅니다. 이 테이블에는 주문된 모든 상품이 들어 있습니다(일부 상품은 여러 번 주문되었습니다).

| prod_id |
| ------- |
| a1      |
| a2      |
| a3      |
| a4      |
| a5      |
| a6      |
| a7      |

SQL 문을 작성하여 주문된 모든 상품(`prod_id`)의 중복을 제거한 목록을 조회하세요.

정답:

```sql
SELECT DISTINCT prod_id
FROM OrderItems
```

핵심 개념: `DISTINCT`는 열에서 서로 다른 고유한 값만 반환할 때 사용합니다.

### 모든 열 조회하기

`Customers` 테이블이 있습니다(테이블에는 고객 ID를 나타내는 `cust_id` 열과 고객 이름을 나타내는 `cust_name` 열이 있습니다).

| cust_id | cust_name |
| ------- | --------- |
| a1      | andy      |
| a2      | ben       |
| a3      | tony      |
| a4      | tom       |
| a5      | an        |
| a6      | lee       |
| a7      | hex       |

SQL 문을 작성하여 모든 열을 조회하세요.

정답:

```sql
SELECT cust_id, cust_name
FROM Customers
```

## 조회 데이터 정렬

`ORDER BY`는 결과 집합을 하나 이상의 열을 기준으로 정렬할 때 사용합니다. 기본적으로 오름차순으로 정렬하며, 내림차순으로 정렬하려면 `DESC` 키워드를 사용합니다.

### 고객 이름 조회 후 정렬하기

`Customers` 테이블이 있습니다. `cust_id`는 고객 ID, `cust_name`은 고객 이름을 나타냅니다.

| cust_id | cust_name |
| ------- | --------- |
| a1      | andy      |
| a2      | ben       |
| a3      | tony      |
| a4      | tom       |
| a5      | an        |
| a6      | lee       |
| a7      | hex       |

`Customers`에서 모든 고객 이름(`cust_name`)을 조회하고, Z에서 A 순서로 결과를 표시하세요.

정답:

```sql
SELECT cust_name
FROM Customers
ORDER BY cust_name DESC
```

### 고객 ID와 날짜로 정렬하기

`Orders` 테이블이 있습니다.

| cust_id | order_num | order_date          |
| ------- | --------- | ------------------- |
| andy    | aaaa      | 2021-01-01 00:00:00 |
| andy    | bbbb      | 2021-01-01 12:00:00 |
| bob     | cccc      | 2021-01-10 12:00:00 |
| dick    | dddd      | 2021-01-11 00:00:00 |

SQL 문을 작성하여 `Orders` 테이블에서 고객 ID(`cust_id`)와 주문 번호(`order_num`)를 조회하세요. 결과는 먼저 고객 ID로 정렬하고, 그다음 주문 날짜의 역순으로 정렬합니다.

정답:

```sql
# 열 이름으로 정렬
# 주의: order_num이 아니라 order_date를 내림차순으로 정렬해야 합니다
SELECT cust_id, order_num
FROM Orders
ORDER BY cust_id,order_date DESC
```

핵심 개념: `order by`로 여러 열을 정렬할 때는 먼저 정렬할 열을 앞에, 나중에 정렬할 열을 뒤에 둡니다. 또한 열마다 서로 다른 정렬 방식을 지정할 수 있습니다.

### 수량과 가격으로 정렬하기

`OrderItems` 테이블이 있다고 가정합니다.

| quantity | item_price |
| -------- | ---------- |
| 1        | 100        |
| 10       | 1003       |
| 2        | 500        |

SQL 문을 작성하여 `OrderItems` 테이블의 수량(`quantity`)과 가격(`item_price`)을 표시하세요. 수량이 많은 순, 가격이 높은 순으로 정렬합니다.

정답:

```sql
SELECT quantity, item_price
FROM OrderItems
ORDER BY quantity DESC,item_price DESC
```

### SQL 문 점검하기

`Vendors` 테이블이 있습니다.

| vend_name |
| --------- |
| 하이디라오    |
| 샤오룽칸    |
| 다룽이    |

아래 SQL 문에 문제가 있을까요? 올바르게 실행되도록 고치고, 결과가 `vend_name` 기준 역순으로 반환되게 하세요.

```sql
SELECT vend_name,
FROM Vendors
ORDER vend_name DESC
```

수정 후:

```sql
SELECT vend_name
FROM Vendors
ORDER BY vend_name DESC
```

핵심 개념:

- 쉼표는 열과 열을 구분하는 데 사용합니다.
- ORDER BY에는 BY가 있으므로 완전하게 작성해야 하며, 위치도 올바르게 지정해야 합니다.

## 데이터 필터링

`WHERE`로 반환되는 데이터를 필터링할 수 있습니다.

다음 연산자를 `WHERE` 절에서 사용할 수 있습니다.

| 연산자  | 설명                                                         |
| :------ | :----------------------------------------------------------- |
| =       | 같음                                                         |
| <>      | 같지 않음. **참고:** 일부 SQL 버전에서는 이 연산자를 != 로 쓸 수 있습니다 |
| >       | 큼                                                           |
| <       | 작음                                                         |
| >=      | 크거나 같음                                                  |
| <=      | 작거나 같음                                                  |
| BETWEEN | 특정 범위 내                                                 |
| LIKE    | 특정 패턴 검색                                               |
| IN      | 특정 열에 대해 가능한 여러 값을 지정                         |

### 고정 가격의 상품 반환하기

`Products` 테이블이 있습니다.

| prod_id | prod_name      | prod_price |
| ------- | -------------- | ---------- |
| a0018   | sockets        | 9.49       |
| a0019   | iphone13       | 600        |
| b0018   | gucci t-shirts | 1000       |

【문제】`Products` 테이블에서 상품 ID(`prod_id`)와 상품 이름(`prod_name`)을 조회하되, 가격이 9.49달러인 상품만 반환하세요.

정답:

```sql
SELECT prod_id, prod_name
FROM Products
WHERE prod_price = 9.49
```

### 더 높은 가격의 상품 반환하기

`Products` 테이블이 있습니다.

| prod_id | prod_name      | prod_price |
| ------- | -------------- | ---------- |
| a0018   | sockets        | 9.49       |
| a0019   | iphone13       | 600        |
| b0019   | gucci t-shirts | 1000       |

【문제】SQL 문을 작성하여 `Products` 테이블에서 상품 ID(`prod_id`)와 상품 이름(`prod_name`)을 조회하되, 가격이 9달러 이상인 상품만 반환하세요.

정답:

```sql
SELECT prod_id, prod_name
FROM Products
WHERE prod_price >= 9
```

### 상품을 반환하고 가격순으로 정렬하기

`Products` 테이블이 있습니다.

| prod_id | prod_name | prod_price |
| ------- | --------- | ---------- |
| a0011   | egg       | 3          |
| a0019   | sockets   | 4          |
| b0019   | coffee    | 15         |

【문제】SQL 문을 작성하여 `Products` 테이블에서 가격이 3달러에서 6달러 사이인 모든 상품의 이름(`prod_name`)과 가격(`prod_price`)을 반환하고, 결과를 가격순으로 정렬하세요.

정답:

```sql
SELECT prod_name, prod_price
FROM Products
WHERE prod_price BETWEEN 3 AND 6
ORDER BY prod_price

# 또는
SELECT prod_name, prod_price
FROM Products
WHERE prod_price >= 3 AND prod_price <= 6
ORDER BY prod_price
```

### 더 많은 상품 반환하기

`OrderItems` 테이블에는 주문 번호 `order_num`과 상품 수량 `quantity`가 들어 있습니다.

| order_num | quantity |
| --------- | -------- |
| a1        | 105      |
| a2        | 1100     |
| a2        | 200      |
| a4        | 1121     |
| a5        | 10       |
| a2        | 19       |
| a7        | 5        |

【문제】`OrderItems` 테이블에서 서로 다르고 중복되지 않는 주문 번호(`order_num`)를 조회하세요. 단, 각 주문에는 상품이 100개 이상 포함되어야 합니다.

정답:

```sql
SELECT order_num
FROM OrderItems
GROUP BY order_num
HAVING SUM(quantity) >= 100
```

## 고급 데이터 필터링

`AND`와 `OR` 연산자는 둘 이상의 조건으로 레코드를 필터링할 때 사용하며, 둘을 함께 사용할 수도 있습니다. `AND`는 두 조건이 모두 성립해야 하고, `OR`는 두 조건 중 하나만 성립하면 됩니다.

### 공급업체 이름 조회하기

`Vendors` 테이블에는 공급업체 이름(`vend_name`), 공급업체 국가(`vend_country`), 공급업체 주(`vend_state`) 필드가 있습니다.

| vend_name | vend_country | vend_state |
| --------- | ------------ | ---------- |
| apple     | USA          | CA         |
| vivo      | CNA          | shenzhen   |
| huawei    | CNA          | xian       |

【문제】SQL 문을 작성하여 `Vendors` 테이블에서 공급업체 이름(`vend_name`)을 조회하되, 캘리포니아주의 공급업체만 반환하세요(국가[USA]와 주[CA]로 함께 필터링해야 합니다. 다른 나라에도 CA가 있을 수 있기 때문입니다).

정답:

```sql
SELECT vend_name
FROM Vendors
WHERE vend_country = 'USA' AND vend_state = 'CA'
```

### 주문된 상품 목록 조회하기

`OrderItems` 테이블에는 주문된 모든 상품이 들어 있습니다(일부 상품은 여러 번 주문되었습니다).

| prod_id | order_num | quantity |
| ------- | --------- | -------- |
| BR01    | a1        | 105      |
| BR02    | a2        | 1100     |
| BR02    | a2        | 200      |
| BR03    | a4        | 1121     |
| BR017   | a5        | 10       |
| BR02    | a2        | 19       |
| BR017   | a7        | 5        |

【문제】SQL 문을 작성하여 `BR01`, `BR02`, `BR03`을 최소 100개 이상 주문한 모든 주문을 찾으세요. `OrderItems` 테이블의 주문 번호(`order_num`), 상품 ID(`prod_id`), 수량(`quantity`)을 반환해야 하며, 상품 ID와 수량으로 필터링합니다.

정답:

```sql
SELECT order_num, prod_id, quantity
FROM OrderItems
WHERE prod_id IN ('BR01', 'BR02', 'BR03') AND quantity >= 100
```

### 가격이 3달러에서 6달러 사이인 모든 상품의 이름과 가격 반환하기

`Products` 테이블이 있습니다.

| prod_id | prod_name | prod_price |
| ------- | --------- | ---------- |
| a0011   | egg       | 3          |
| a0019   | sockets   | 4          |
| b0019   | coffee    | 15         |

【문제】SQL 문을 작성하여 가격이 3달러에서 6달러 사이인 모든 상품의 이름(`prod_name`)과 가격(`prod_price`)을 반환하세요. AND 연산자를 사용하고, 결과를 가격 기준 오름차순으로 정렬합니다.

정답:

```sql
SELECT prod_name, prod_price
FROM Products
WHERE prod_price >= 3 and prod_price <= 6
ORDER BY prod_price
```

### SQL 문 점검하기

공급업체 테이블 `Vendors`에는 공급업체 이름 `vend_name`, 공급업체 국가 `vend_country`, 공급업체 지역(주/성) `vend_state` 필드가 있습니다.

| vend_name | vend_country | vend_state |
| --------- | ------------ | ---------- |
| apple     | USA          | CA         |
| vivo      | CNA          | shenzhen   |
| huawei    | CNA          | xian       |

【문제】아래 SQL을 올바르게 수정하여 정상적으로 결과가 반환되도록 하세요.

```sql
SELECT vend_name
FROM Vendors
ORDER BY vend_name
WHERE vend_country = 'USA' AND vend_state = 'CA';
```

수정 후:

```sql
SELECT vend_name
FROM Vendors
WHERE vend_country = 'USA' AND vend_state = 'CA'
ORDER BY vend_name
```

`ORDER BY` 절은 반드시 `WHERE` 뒤에 와야 합니다.

## 와일드카드를 이용한 필터링

SQL 와일드카드는 반드시 `LIKE` 연산자와 함께 사용해야 합니다.

SQL에서는 다음 와일드카드를 사용할 수 있습니다.

| 와일드카드                       | 설명                              |
| :------------------------------- | :-------------------------------- |
| `%`                              | 0개 이상의 문자를 대체            |
| `_`                              | 정확히 한 문자를 대체             |
| `[charlist]`                     | 문자 목록 중 임의의 한 문자       |
| `[^charlist]` 또는 `[!charlist]` | 문자 목록에 없는 임의의 한 문자   |

### 상품 이름과 설명 조회하기 (1)

`Products` 테이블은 다음과 같습니다.

| prod_name | prod_desc      |
| --------- | -------------- |
| a0011     | usb            |
| a0019     | iphone13       |
| b0019     | gucci t-shirts |
| c0019     | gucci toy      |
| d0019     | lego toy       |

【문제】SQL 문을 작성하여 `Products` 테이블에서 상품 이름(`prod_name`)과 설명(`prod_desc`)을 조회하되, 설명에 `toy`라는 단어가 포함된 상품만 반환하세요.

정답:

```sql
SELECT prod_name, prod_desc
FROM Products
WHERE prod_desc LIKE '%toy%'
```

### 상품 이름과 설명 조회하기 (2)

`Products` 테이블은 다음과 같습니다.

| prod_name | prod_desc      |
| --------- | -------------- |
| a0011     | usb            |
| a0019     | iphone13       |
| b0019     | gucci t-shirts |
| c0019     | gucci toy      |
| d0019     | lego toy       |

【문제】SQL 문을 작성하여 `Products` 테이블에서 상품 이름(`prod_name`)과 설명(`prod_desc`)을 조회하되, 설명에 `toy`라는 단어가 나타나지 않는 상품만 반환하고, 마지막으로 "상품 이름" 기준으로 결과를 정렬하세요.

정답:

```sql
SELECT prod_name, prod_desc
FROM Products
WHERE prod_desc NOT LIKE '%toy%'
ORDER BY prod_name
```

### 상품 이름과 설명 조회하기 (3)

`Products` 테이블은 다음과 같습니다.

| prod_name | prod_desc        |
| --------- | ---------------- |
| a0011     | usb              |
| a0019     | iphone13         |
| b0019     | gucci t-shirts   |
| c0019     | gucci toy        |
| d0019     | lego carrots toy |

【문제】SQL 문을 작성하여 `Products` 테이블에서 상품 이름(`prod_name`)과 설명(`prod_desc`)을 조회하되, 설명에 `toy`와 `carrots`가 모두 나타나는 상품만 반환하세요. 이를 수행하는 방법은 여러 가지지만, 이번 문제에서는 `AND`와 두 개의 `LIKE` 비교를 사용하세요.

정답:

```sql
SELECT prod_name, prod_desc
FROM Products
WHERE prod_desc LIKE '%toy%' AND prod_desc LIKE "%carrots%"
```

### 상품 이름과 설명 조회하기 (4)

`Products` 테이블은 다음과 같습니다.

| prod_name | prod_desc        |
| --------- | ---------------- |
| a0011     | usb              |
| a0019     | iphone13         |
| b0019     | gucci t-shirts   |
| c0019     | gucci toy        |
| d0019     | lego toy carrots |

【문제】SQL 문을 작성하여 Products 테이블에서 상품 이름(prod_name)과 설명(prod_desc)을 조회하되, 설명에 toy와 carrots가 **이 순서대로** 함께 나타나는 상품만 반환하세요. 힌트: `%` 기호가 세 개 들어간 `LIKE`만 사용하면 됩니다.

정답:

```sql
SELECT prod_name, prod_desc
FROM Products
WHERE prod_desc LIKE '%toy%carrots%'
```

## 계산 필드 만들기

### 별칭

별칭은 보통 조회 결과에서 테이블의 열 이름을 바꿔서 보여줄 때(특정 보고서 요구 사항이나 고객 요구에 맞추기 위해) 사용합니다. 공급업체 정보를 나타내는 `Vendors` 테이블이 있고, `vend_id`는 공급업체 ID, `vend_name`은 공급업체 이름, `vend_address`는 공급업체 주소, `vend_city`는 공급업체 도시입니다.

| vend_id | vend_name     | vend_address | vend_city |
| ------- | ------------- | ------------ | --------- |
| a001    | tencent cloud | address1     | shenzhen  |
| a002    | huawei cloud  | address2     | dongguan  |
| a003    | aliyun cloud  | address3     | hangzhou  |
| a003    | netease cloud | address4     | guangzhou |

【문제】SQL 문을 작성하여 `Vendors` 테이블에서 `vend_id`, `vend_name`, `vend_address`, `vend_city`를 조회하세요. 이때 `vend_name`은 `vname`으로, `vend_city`는 `vcity`로, `vend_address`는 `vaddress`로 이름을 바꾸고, 공급업체 이름 기준 오름차순으로 결과를 정렬합니다.

정답:

```sql
SELECT vend_id, vend_name AS vname, vend_address AS vaddress, vend_city AS vcity
FROM Vendors
ORDER BY vname
# as는 생략할 수 있습니다
SELECT vend_id, vend_name vname, vend_address vaddress, vend_city vcity
FROM Vendors
ORDER BY vname
```

### 할인

예시 상점에서 할인 프로모션을 진행하고 있으며, 모든 상품 가격이 10% 인하되었습니다. `Products` 테이블에는 상품 ID `prod_id`와 상품 가격 `prod_price`가 들어 있습니다.

【문제】SQL 문을 작성하여 `Products` 테이블에서 `prod_id`, `prod_price`, `sale_price`를 반환하세요. `sale_price`는 할인 가격을 담은 계산 필드입니다. 힌트: 0.9를 곱하면 원래 가격의 90%(즉 10% 할인)를 구할 수 있습니다.

정답:

```sql
SELECT prod_id, prod_price, prod_price * 0.9 AS sale_price
FROM Products
```

주의: `sale_price`는 계산 결과에 붙인 이름이며, 원래 있던 열 이름이 아닙니다.

## 함수를 이용한 데이터 처리

### 고객 로그인 이름

우리 상점이 오픈하여 고객 계정을 만들고 있습니다. 모든 사용자에게는 로그인 이름이 필요하며, 기본 로그인 이름은 이름과 거주 도시를 조합한 값입니다.

`Customers` 테이블은 다음과 같습니다.

| cust_id | cust_name | cust_contact | cust_city |
| ------- | --------- | ------------ | --------- |
| a1      | Andy Li   | Andy Li      | Oak Park  |
| a2      | Ben Liu   | Ben Liu      | Oak Park  |
| a3      | Tony Dai  | Tony Dai     | Oak Park  |
| a4      | Tom Chen  | Tom Chen     | Oak Park  |
| a5      | An Li     | An Li        | Oak Park  |
| a6      | Lee Chen  | Lee Chen     | Oak Park  |
| a7      | Hex Liu   | Hex Liu      | Oak Park  |

【문제】SQL 문을 작성하여 고객 ID(`cust_id`), 고객 이름(`cust_name`), 로그인 이름(`user_login`)을 반환하세요. 로그인 이름은 모두 대문자이며, 고객 담당자(`cust_contact`)의 앞 두 글자와 거주 도시(`cust_city`)의 앞 세 글자로 구성됩니다. 힌트: 함수, 문자열 결합, 별칭을 사용해야 합니다.

정답:

```sql
SELECT cust_id, cust_name, UPPER(CONCAT(SUBSTRING(cust_contact, 1, 2), SUBSTRING(cust_city, 1, 3))) AS user_login
FROM Customers
```

핵심 개념:

- 문자열 추출 함수 `SUBSTRING()`: 문자열을 잘라냅니다. `substring(str ,n ,m)`(n은 추출 시작 위치, m은 추출할 문자 수)은 문자열 str의 n번째 문자부터 m개의 문자를 잘라 반환합니다.
- 문자열 결합 함수 `CONCAT()`: 둘 이상의 문자열을 하나의 문자열로 연결합니다. select concat(A,B)는 문자열 A와 B를 연결합니다.

- 대문자 변환 함수 `UPPER()`: 지정한 문자열을 대문자로 변환합니다.

### 2020년 1월의 모든 주문의 주문 번호와 주문 날짜 반환하기

`Orders` 주문 테이블은 다음과 같습니다.

| order_num | order_date          |
| --------- | ------------------- |
| a0001     | 2020-01-01 00:00:00 |
| a0002     | 2020-01-02 00:00:00 |
| a0003     | 2020-01-01 12:00:00 |
| a0004     | 2020-02-01 00:00:00 |
| a0005     | 2020-03-01 00:00:00 |

【문제】SQL 문을 작성하여 2020년 1월의 모든 주문의 주문 번호(`order_num`)와 주문 날짜(`order_date`)를 반환하고, 주문 날짜 기준 오름차순으로 정렬하세요.

정답:

```sql
SELECT order_num, order_date
FROM Orders
WHERE month(order_date) = '01' AND YEAR(order_date) = '2020'
ORDER BY order_date
```

와일드카드를 사용해서도 구현할 수 있습니다.

```sql
SELECT order_num, order_date
FROM Orders
WHERE order_date LIKE '2020-01%'
ORDER BY order_date
```

핵심 개념:

- 날짜 형식: `YYYY-MM-DD`
- 시간 형식: `HH:MM:SS`

날짜와 시간 처리에 자주 쓰는 함수:

| 함수            | 설명                                   |
| --------------- | -------------------------------------- |
| `ADDDATE()`     | 날짜(일, 주 등)를 더함                 |
| `ADDTIME()`     | 시간(시, 분 등)을 더함                 |
| `CURDATE()`     | 현재 날짜를 반환                       |
| `CURTIME()`     | 현재 시간을 반환                       |
| `DATE()`        | 날짜 시간 값에서 날짜 부분을 반환      |
| `DATEDIFF`      | 두 날짜의 차이를 계산                  |
| `DATE_FORMAT()` | 형식화된 날짜 또는 시간 문자열을 반환  |
| `DAY()`         | 날짜에서 일(day) 부분을 반환           |
| `DAYOFWEEK()`   | 날짜에 해당하는 요일을 반환            |
| `HOUR()`        | 시간에서 시(hour) 부분을 반환          |
| `MINUTE()`      | 시간에서 분(minute) 부분을 반환        |
| `MONTH()`       | 날짜에서 월(month) 부분을 반환         |
| `NOW()`         | 현재 날짜와 시간을 반환                |
| `SECOND()`      | 시간에서 초(second) 부분을 반환        |
| `TIME()`        | 날짜 시간 값에서 시간 부분을 반환      |
| `YEAR()`        | 날짜에서 연도(year) 부분을 반환        |

## 데이터 집계

데이터 집계와 관련된 함수:

| 함수      | 설명                |
| --------- | ------------------- |
| `AVG()`   | 열의 평균값을 반환  |
| `COUNT()` | 열의 행 수를 반환   |
| `MAX()`   | 열의 최댓값을 반환  |
| `MIN()`   | 열의 최솟값을 반환  |
| `SUM()`   | 열 값의 합계를 반환 |

### 판매된 상품의 총 수량 구하기

`OrderItems` 테이블은 판매된 상품을 나타내며, `quantity`는 판매된 상품 수량입니다.

| quantity |
| -------- |
| 10       |
| 100      |
| 1000     |
| 10001    |
| 2        |
| 15       |

【문제】SQL 문을 작성하여 판매된 상품의 총 수량을 구하세요.

정답:

```sql
SELECT Sum(quantity) AS items_ordered
FROM OrderItems
```

### 판매된 상품 항목 BR01의 총 수량 구하기

`OrderItems` 테이블은 판매된 상품을 나타내며, `quantity`는 판매된 상품 수량, 상품 항목은 `prod_id`입니다.

| quantity | prod_id |
| -------- | ------- |
| 10       | AR01    |
| 100      | AR10    |
| 1000     | BR01    |
| 10001    | BR010   |

【문제】앞서 작성한 문장을 수정하여, 판매된 상품 항목(`prod_id`)이 "BR01"인 상품의 총 수량을 구하세요.

정답:

```sql
SELECT Sum(quantity) AS items_ordered
FROM OrderItems
WHERE prod_id = 'BR01'
```

### Products 테이블에서 가격이 10달러를 넘지 않는 가장 비싼 상품의 가격 구하기

`Products` 테이블은 다음과 같으며, `prod_price`는 상품 가격을 나타냅니다.

| prod_price |
| ---------- |
| 9.49       |
| 600        |
| 1000       |

【문제】SQL 문을 작성하여 `Products` 테이블에서 가격이 10달러를 넘지 않는 가장 비싼 상품의 가격(`prod_price`)을 구하세요. 계산된 필드의 이름은 `max_price`로 지정합니다.

정답:

```sql
SELECT Max(prod_price) AS max_price
FROM Products
WHERE prod_price <= 10
```

## 데이터 그룹화

`GROUP BY`:

- `GROUP BY` 절은 레코드를 그룹으로 묶어 요약 행으로 만듭니다.
- `GROUP BY`는 그룹마다 하나의 레코드를 반환합니다.
- `GROUP BY`는 보통 `COUNT`, `MAX`, `SUM`, `AVG` 같은 집계와 함께 사용합니다.
- `GROUP BY`는 하나 이상의 열을 기준으로 그룹화할 수 있습니다.
- `GROUP BY`로 그룹 필드 기준 정렬이 이루어진 뒤, `ORDER BY`는 집계 필드를 기준으로 정렬할 수 있습니다.

`HAVING`:

- `HAVING`은 `GROUP BY`로 집계한 결과를 필터링하는 데 사용합니다.
- `HAVING`은 반드시 `GROUP BY`와 함께 사용해야 합니다.
- `WHERE`와 `HAVING`은 같은 쿼리에서 함께 사용할 수 있습니다.

`HAVING` vs `WHERE`:

- `WHERE`: 지정한 행을 필터링하며, 뒤에 집계 함수(그룹 함수)를 쓸 수 없습니다.
- `HAVING`: 그룹을 필터링하며, 반드시 `GROUP BY`와 함께 사용해야 하고 단독으로 사용할 수 없습니다.

### 주문 번호별 행 수 반환하기

`OrderItems` 테이블에는 각 주문의 각 상품이 들어 있습니다.

| order_num |
| --------- |
| a002      |
| a002      |
| a002      |
| a004      |
| a007      |

【문제】SQL 문을 작성하여 주문 번호(`order_num`)별로 행이 몇 개(`order_lines`)인지 반환하고, `order_lines` 기준 오름차순으로 결과를 정렬하세요.

정답:

```sql
SELECT order_num, Count(order_num) AS order_lines
FROM OrderItems
GROUP BY order_num
ORDER BY order_lines
```

핵심 개념:

1. `count(*)`와 `count(열 이름)` 모두 사용할 수 있습니다. 차이점은 `count(열 이름)`은 NULL이 아닌 행의 수만 센다는 것입니다.
2. `order by`는 가장 마지막에 실행되므로 열 별칭을 사용할 수 있습니다.
3. 그룹 집계를 할 때는 반드시 `group by`를 잊지 마세요. 그렇지 않으면 결과가 한 행만 나옵니다.

### 공급업체별 최저 비용 상품

`Products` 테이블에는 상품 가격을 나타내는 `prod_price` 필드와 공급업체 ID를 나타내는 `vend_id` 필드가 있습니다.

| vend_id | prod_price |
| ------- | ---------- |
| a0011   | 100        |
| a0019   | 0.1        |
| b0019   | 1000       |
| b0019   | 6980       |
| b0019   | 20         |

【문제】SQL 문을 작성하여 `cheapest_item`이라는 필드를 반환하세요. 이 필드에는 공급업체별로 비용이 가장 낮은 상품(`Products` 테이블의 `prod_price` 사용)이 들어 있어야 하며, 결과는 최저 비용부터 최고 비용 순으로 오름차순 정렬합니다.

정답:

```sql
SELECT vend_id, Min(prod_price) AS cheapest_item
FROM Products
GROUP BY vend_id
ORDER BY cheapest_item
```

### 주문 수량 합계가 100 이상인 모든 주문의 주문 번호 반환하기

`OrderItems`는 주문 상품 테이블이며, 주문 번호 `order_num`과 주문 수량 `quantity`를 포함합니다.

| order_num | quantity |
| --------- | -------- |
| a1        | 105      |
| a2        | 1100     |
| a2        | 200      |
| a4        | 1121     |
| a5        | 10       |
| a2        | 19       |
| a7        | 5        |

【문제】SQL 문을 작성하여 주문 수량의 합계가 100 이상인 모든 주문 번호를 반환하고, 최종 결과는 주문 번호 기준 오름차순으로 정렬하세요.

정답:

```sql
# 직접 집계
SELECT order_num
FROM OrderItems
GROUP BY order_num
HAVING Sum(quantity) >= 100
ORDER BY order_num

# 서브쿼리
SELECT a.order_num
FROM (SELECT order_num, Sum(quantity) AS sum_num
    FROM OrderItems
    GROUP BY order_num
    HAVING sum_num >= 100) a
ORDER BY a.order_num
```

핵심 개념:

- `where`: 지정한 행을 필터링하며, 뒤에 집계 함수(그룹 함수)를 쓸 수 없습니다.
- `having`: 그룹을 필터링하며, `group by`와 함께 사용해야 하고 단독으로 사용할 수 없습니다.

### 합계 계산하기

`OrderItems` 테이블은 주문 정보를 나타내며, 주문 번호 `order_num`, 상품 판매 가격 `item_price`, 상품 수량 `quantity` 필드가 있습니다.

| order_num | item_price | quantity |
| --------- | ---------- | -------- |
| a1        | 10         | 105      |
| a2        | 1          | 1100     |
| a2        | 1          | 200      |
| a4        | 2          | 1121     |
| a5        | 5          | 10       |
| a2        | 1          | 19       |
| a7        | 7          | 5        |

【문제】SQL 문을 작성하여 주문 번호별로 집계한 뒤, 주문 총액이 1000 이상인 모든 주문 번호를 반환하고, 최종 결과는 주문 번호 기준 오름차순으로 정렬하세요.

힌트: 총액 = item_price × quantity

정답:

```sql
SELECT order_num, Sum(item_price * quantity) AS total_price
FROM OrderItems
GROUP BY order_num
HAVING total_price >= 1000
ORDER BY order_num
```

### SQL 문 점검하기

`OrderItems` 테이블에는 주문 번호 `order_num`이 들어 있습니다.

| order_num |
| --------- |
| a002      |
| a002      |
| a002      |
| a004      |
| a007      |

【문제】아래 코드를 올바르게 수정한 뒤 실행하세요.

```sql
SELECT order_num, COUNT(*) AS items
FROM OrderItems
GROUP BY items
HAVING COUNT(*) >= 3
ORDER BY items, order_num;
```

수정 후:

```sql
SELECT order_num, COUNT(*) AS items
FROM OrderItems
GROUP BY order_num
HAVING items >= 3
ORDER BY items, order_num;
```

## 서브쿼리 사용하기

서브쿼리는 더 큰 쿼리 안에 중첩된 SQL 쿼리이며, 내부 쿼리(inner query) 또는 내부 SELECT라고도 합니다. 서브쿼리를 포함하는 문장은 외부 쿼리 또는 외부 SELECT라고 합니다. 간단히 말해, 서브쿼리는 하나의 `SELECT` 쿼리(서브쿼리)의 결과를 다른 SQL 문(메인 쿼리)의 데이터 소스나 판단 조건으로 사용하는 것을 말합니다.

서브쿼리는 `SELECT`, `INSERT`, `UPDATE`, `DELETE` 문 안에 넣을 수 있고, `=`, `<`, `>`, `IN`, `BETWEEN`, `EXISTS` 같은 연산자와 함께 사용할 수도 있습니다.

서브쿼리는 주로 `WHERE` 절과 `FROM` 절 뒤에서 사용합니다.

- `WHERE` 절에서 사용할 때는 연산자에 따라 서브쿼리가 단일 행 단일 열, 다중 행 단일 열, 단일 행 다중 열 데이터를 반환할 수 있습니다. 서브쿼리는 WHERE 절의 조회 조건으로 쓸 수 있는 값을 반환해야 합니다.
- `FROM` 절에서 사용할 때는 일반적으로 다중 행 다중 열 데이터를 반환하며, 이는 임시 테이블을 반환하는 것과 같습니다. `FROM` 뒤에는 테이블이 와야 한다는 규칙에 맞추기 위한 것입니다. 이 방식으로 여러 테이블을 결합해 조회할 수 있습니다.

> 주의: MySQL은 4.1 버전부터 서브쿼리를 지원하며, 이전 버전에서는 지원하지 않습니다.

`WHERE` 절에서 사용하는 서브쿼리의 기본 문법은 다음과 같습니다.

```sql
SELECT column_name [, column_name ]
FROM table1 [, table2 ]
WHERE column_name operator
(SELECT column_name [, column_name ]
FROM table1 [, table2 ]
[WHERE])
```

- 서브쿼리는 괄호 `( )` 안에 넣어야 합니다.
- `operator`는 `WHERE` 절에서 사용하는 연산자를 의미하며, 비교 연산자(`=`, `<`, `>`, `<>` 등) 또는 논리 연산자(`IN`, `NOT IN`, `EXISTS`, `NOT EXISTS` 등)가 될 수 있고, 구체적인 연산자는 요구 사항에 따라 정합니다.

`FROM` 절에서 사용하는 서브쿼리의 기본 문법은 다음과 같습니다.

```sql
SELECT column_name [, column_name ]
FROM (SELECT column_name [, column_name ]
      FROM table1 [, table2 ]
      [WHERE]) AS temp_table_name [, ...]
[JOIN type JOIN table_name ON condition]
WHERE condition;
```

- `FROM`에서 사용하는 서브쿼리가 반환하는 결과는 임시 테이블과 같으므로, AS 키워드로 해당 임시 테이블에 이름을 지정해야 합니다.
- 서브쿼리는 괄호 `( )` 안에 넣어야 합니다.
- 여러 임시 테이블 이름을 지정할 수 있으며, `JOIN` 문으로 이 테이블들을 연결할 수 있습니다.

### 가격이 10달러 이상인 상품을 구매한 고객 목록 반환하기

`OrderItems`는 주문 상품 테이블이며 주문 번호 `order_num`, 주문 가격 `item_price` 필드가 있습니다. `Orders` 테이블은 주문 정보 테이블이며 고객 ID `cust_id`와 주문 번호 `order_num`이 있습니다.

`OrderItems` 테이블:

| order_num | item_price |
| --------- | ---------- |
| a1        | 10         |
| a2        | 1          |
| a2        | 1          |
| a4        | 2          |
| a5        | 5          |
| a2        | 1          |
| a7        | 7          |

`Orders` 테이블:

| order_num | cust_id |
| --------- | ------- |
| a1        | cust10  |
| a2        | cust1   |
| a2        | cust1   |
| a4        | cust2   |
| a5        | cust5   |
| a2        | cust1   |
| a7        | cust7   |

【문제】서브쿼리를 사용하여 가격이 10달러 이상인 상품을 구매한 고객 목록을 반환하세요. 결과는 정렬하지 않아도 됩니다.

정답:

```sql
SELECT cust_id
FROM Orders
WHERE order_num IN (SELECT DISTINCT order_num
    FROM OrderItems
    where item_price >= 10)
```

### prod_id가 BR01인 상품을 구매한 주문 찾기 (1)

`OrderItems` 테이블은 주문 상품 정보 테이블이며 `prod_id`는 상품 ID입니다. `Orders` 테이블은 주문 테이블이며 고객 ID를 나타내는 `cust_id`와 주문 날짜 `order_date`가 있습니다.

`OrderItems` 테이블:

| prod_id | order_num |
| ------- | --------- |
| BR01    | a0001     |
| BR01    | a0002     |
| BR02    | a0003     |
| BR02    | a0013     |

`Orders` 테이블:

| order_num | cust_id | order_date          |
| --------- | ------- | ------------------- |
| a0001     | cust10  | 2022-01-01 00:00:00 |
| a0002     | cust1   | 2022-01-01 00:01:00 |
| a0003     | cust1   | 2022-01-02 00:00:00 |
| a0013     | cust2   | 2022-01-01 00:20:00 |

【문제】

SQL 문을 작성하여 서브쿼리로 어떤 주문(`OrderItems` 기준)이 `prod_id`가 "BR01"인 상품을 구매했는지 확인한 다음, `Orders` 테이블에서 해당 주문의 고객 ID(`cust_id`)와 주문 날짜(`order_date`)를 반환하고, 주문 날짜 기준 오름차순으로 결과를 정렬하세요.

정답:

```sql
# 방법 1: 서브쿼리
SELECT cust_id,order_date
FROM Orders
WHERE order_num IN
    (SELECT order_num
     FROM OrderItems
     WHERE prod_id = 'BR01' )
ORDER BY order_date;

# 방법 2: 테이블 조인
SELECT b.cust_id, b.order_date
FROM OrderItems a,Orders b
WHERE a.order_num = b.order_num AND a.prod_id = 'BR01'
ORDER BY order_date
```

### prod_id가 BR01인 상품을 구매한 모든 고객의 이메일 반환하기 (1)

BR01 상품을 주문한 날짜를 알고 싶다고 합시다. `OrderItems` 테이블은 주문 상품 정보 테이블이며 `prod_id`는 상품 ID입니다. `Orders` 테이블은 주문 테이블이며 고객 ID를 나타내는 `cust_id`와 주문 날짜 `order_date`가 있습니다. `Customers` 테이블에는 고객 이메일 `cust_email`과 고객 ID `cust_id`가 있습니다.

`OrderItems` 테이블:

| prod_id | order_num |
| ------- | --------- |
| BR01    | a0001     |
| BR01    | a0002     |
| BR02    | a0003     |
| BR02    | a0013     |

`Orders` 테이블:

| order_num | cust_id | order_date          |
| --------- | ------- | ------------------- |
| a0001     | cust10  | 2022-01-01 00:00:00 |
| a0002     | cust1   | 2022-01-01 00:01:00 |
| a0003     | cust1   | 2022-01-02 00:00:00 |
| a0013     | cust2   | 2022-01-01 00:20:00 |

`Customers` 테이블은 고객 정보를 나타내며, `cust_id`는 고객 ID, `cust_email`은 고객 이메일입니다.

| cust_id | cust_email        |
| ------- | ----------------- |
| cust10  | <cust10@cust.com> |
| cust1   | <cust1@cust.com>  |
| cust2   | <cust2@cust.com>  |

【문제】`prod_id`가 `BR01`인 상품을 구매한 모든 고객의 이메일(`Customers` 테이블의 `cust_email`)을 반환하세요. 결과는 정렬하지 않아도 됩니다.

힌트: `SELECT` 문이 여러 겹 필요합니다. 가장 안쪽에서는 `OrderItems` 테이블에서 `order_num`을 반환하고, 중간에서는 `Customers` 테이블에서 `cust_id`를 반환합니다.

정답:

```sql
# 방법 1: 서브쿼리
SELECT cust_email
FROM Customers
WHERE cust_id IN (SELECT cust_id
    FROM Orders
    WHERE order_num IN (SELECT order_num
        FROM OrderItems
        WHERE prod_id = 'BR01'))

# 방법 2: 테이블 조인(inner join)
SELECT c.cust_email
FROM OrderItems a,Orders b,Customers c
WHERE a.order_num = b.order_num AND b.cust_id = c.cust_id AND a.prod_id = 'BR01'

# 방법 3: 테이블 조인(left join)
SELECT c.cust_email
FROM Orders a LEFT JOIN
  OrderItems b ON a.order_num = b.order_num LEFT JOIN
  Customers c ON a.cust_id = c.cust_id
WHERE b.prod_id = 'BR01'
```

### 고객별 서로 다른 주문의 총 금액 반환하기

고객 ID 목록과 함께, 각 고객이 주문한 총 금액이 필요합니다.

`OrderItems` 테이블은 주문 정보를 나타내며, 주문 번호 `order_num`, 상품 판매 가격 `item_price`, 상품 수량 `quantity`가 있습니다.

| order_num | item_price | quantity |
| --------- | ---------- | -------- |
| a0001     | 10         | 105      |
| a0002     | 1          | 1100     |
| a0002     | 1          | 200      |
| a0013     | 2          | 1121     |
| a0003     | 5          | 10       |
| a0003     | 1          | 19       |
| a0003     | 7          | 5        |

`Orders` 테이블에는 주문 번호 `order_num`, 고객 ID `cust_id`가 있습니다.

| order_num | cust_id |
| --------- | ------- |
| a0001     | cust10  |
| a0002     | cust1   |
| a0003     | cust1   |
| a0013     | cust2   |

【문제】

SQL 문을 작성하여 고객 ID(`Orders` 테이블의 `cust_id`)를 반환하고, 서브쿼리를 사용해 `total_ordered`를 반환함으로써 각 고객의 주문 총액을 구하세요. 결과는 금액이 큰 순서대로 정렬합니다.

정답:

```sql
# 방법 1: 서브쿼리
SELECT o.cust_id, SUM(tb.total_ordered) AS `total_ordered`
FROM (SELECT order_num, SUM(item_price * quantity) AS total_ordered
    FROM OrderItems
    GROUP BY order_num) AS tb,
  Orders o
WHERE tb.order_num = o.order_num
GROUP BY o.cust_id
ORDER BY total_ordered DESC;

# 방법 2: 테이블 조인
SELECT b.cust_id, Sum(a.quantity * a.item_price) AS total_ordered
FROM OrderItems a,Orders b
WHERE a.order_num = b.order_num
GROUP BY cust_id
ORDER BY total_ordered DESC
```

방법 1에 대한 자세한 설명은 [issue#2402: 방법 1의 오류와 수정 방법](https://github.com/Snailclimb/JavaGuide/issues/2402)을 참고하세요.

### Products 테이블에서 모든 상품 이름과 해당 판매 총 수량 조회하기

`Products` 테이블에는 상품 이름 `prod_name`과 상품 ID `prod_id`가 있습니다.

| prod_id | prod_name |
| ------- | --------- |
| a0001   | egg       |
| a0002   | sockets   |
| a0013   | coffee    |
| a0003   | cola      |

`OrderItems`는 주문 상품 테이블이며, 주문 상품 `prod_id`와 판매 수량 `quantity`가 있습니다.

| prod_id | quantity |
| ------- | -------- |
| a0001   | 105      |
| a0002   | 1100     |
| a0002   | 200      |
| a0013   | 1121     |
| a0003   | 10       |
| a0003   | 19       |
| a0003   | 5        |

【문제】

SQL 문을 작성하여 `Products` 테이블에서 모든 상품 이름(`prod_name`)과, 판매된 상품의 총 수량을 담은 `quant_sold`라는 계산 열을 조회하세요(`OrderItems` 테이블에 대한 서브쿼리와 `SUM(quantity)`를 사용해 조회합니다).

정답:

```sql
# 방법 1: 서브쿼리
SELECT p.prod_name, tb.quant_sold
FROM (SELECT prod_id, Sum(quantity) AS quant_sold
    FROM OrderItems
    GROUP BY prod_id) AS tb,
  Products p
WHERE tb.prod_id = p.prod_id

# 방법 2: 테이블 조인
SELECT p.prod_name, Sum(o.quantity) AS quant_sold
FROM Products p,
  OrderItems o
WHERE p.prod_id = o.prod_id
GROUP BY p.prod_name（여기서는 p.prod_id를 쓸 수 없으며, 오류가 발생합니다）
```

## 테이블 조인

JOIN은 "연결"이라는 뜻으로, 이름 그대로 SQL JOIN 절은 둘 이상의 테이블을 결합하여 조회할 때 사용합니다.

테이블을 조인할 때는 각 테이블에서 필드를 하나씩 선택하고 해당 필드 값을 비교하여, 값이 같은 두 레코드를 하나로 합칩니다. **테이블 조인의 본질은 서로 다른 테이블의 레코드를 합쳐서 새로운 테이블을 만드는 것입니다. 물론 이 새 테이블은 임시 테이블이며 이번 쿼리가 진행되는 동안에만 존재합니다**.

`JOIN`으로 두 테이블을 연결하는 기본 문법은 다음과 같습니다.

```sql
SELECT table1.column1, table2.column2...
FROM table1
JOIN table2
ON table1.common_column1 = table2.common_column2;
```

`table1.common_column1 = table2.common_column2`는 조인 조건이며, 이 조건을 만족하는 레코드만 한 행으로 합쳐집니다. 여러 연산자를 사용해 테이블을 조인할 수 있습니다. 예를 들어 =, >, <, <>, <=, >=, !=, `between`, `like`, `not` 등이 있지만 가장 흔하게 쓰는 것은 =입니다.

두 테이블에 같은 이름의 필드가 있을 때는, 데이터베이스 엔진이 어느 테이블의 필드인지 구분할 수 있도록 같은 이름의 필드를 쓸 때 테이블 이름을 붙여야 합니다. 물론 필드 이름이 두 테이블에서 유일하다면 위 형식을 쓰지 않고 필드 이름만 써도 됩니다.

또한 두 테이블의 연결 필드 이름이 같다면 `ON` 대신 `USING` 절을 사용할 수도 있습니다. 예를 들면 다음과 같습니다.

```sql
# join....on
SELECT c.cust_name, o.order_num
FROM Customers c
INNER JOIN Orders o
ON c.cust_id = o.cust_id
ORDER BY c.cust_name

# 두 테이블의 연결 필드 이름이 같다면 USING 절도 사용할 수 있습니다: JOIN....USING()
SELECT c.cust_name, o.order_num
FROM Customers c
INNER JOIN Orders o
USING(cust_id)
ORDER BY c.cust_name
```

**`ON`과 `WHERE`의 차이**:

- 테이블을 조인할 때 SQL은 조인 조건에 따라 새로운 임시 테이블을 생성합니다. `ON`이 바로 조인 조건이며, 임시 테이블의 생성을 결정합니다.
- `WHERE`는 임시 테이블이 생성된 이후에 임시 테이블의 데이터를 필터링하여 최종 결과 집합을 만듭니다. 이 시점에는 이미 JOIN-ON이 없습니다.

정리하면, **SQL은 먼저 ON에 따라 임시 테이블을 생성하고, 그다음 WHERE로 임시 테이블을 걸러냅니다**.

SQL에서는 `JOIN` 앞에 몇 가지 수식 키워드를 붙여 서로 다른 유형의 조인을 만들 수 있으며, 다음 표와 같습니다.

| 조인 유형                                | 설명                                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| INNER JOIN 내부 조인                     | (기본 조인 방식) 두 테이블 모두에 조건을 만족하는 레코드가 있을 때만 행을 반환합니다.         |
| LEFT JOIN / LEFT OUTER JOIN 왼쪽(외부) 조인   | 오른쪽 테이블에 조건을 만족하는 행이 없더라도 왼쪽 테이블의 모든 행을 반환합니다.             |
| RIGHT JOIN / RIGHT OUTER JOIN 오른쪽(외부) 조인 | 왼쪽 테이블에 조건을 만족하는 행이 없더라도 오른쪽 테이블의 모든 행을 반환합니다.             |
| FULL JOIN / FULL OUTER JOIN 전체(외부) 조인   | 두 테이블 중 어느 한쪽에라도 조건을 만족하는 레코드가 있으면 행을 반환합니다.                 |
| SELF JOIN                                | 테이블을 자기 자신과 조인하여 마치 두 개의 테이블인 것처럼 다룹니다. 두 테이블을 구분하기 위해 SQL 문에서 적어도 하나의 테이블 이름을 바꿔야 합니다. |
| CROSS JOIN                               | 교차 조인으로, 둘 이상의 조인 테이블에서 레코드 집합의 데카르트 곱을 반환합니다.              |

아래 그림은 LEFT JOIN, RIGHT JOIN, INNER JOIN, OUTER JOIN과 관련된 7가지 사용법을 보여줍니다.

![](https://oss.javaguide.cn/github/javaguide/csdn/d1794312b448516831369f869814ab39.png)

수식어 없이 `JOIN`만 쓰면 기본적으로 `INNER JOIN`입니다.

`INNER JOIN`에는 "**암시적 내부 조인**"이라고 하는 암시적 표기법도 있습니다. `INNER JOIN` 키워드 없이 `WHERE` 문으로 내부 조인의 기능을 구현하는 방식입니다.

```sql
# 암시적 내부 조인
SELECT c.cust_name, o.order_num
FROM Customers c,Orders o
WHERE c.cust_id = o.cust_id
ORDER BY c.cust_name

# 명시적 내부 조인
SELECT c.cust_name, o.order_num
FROM Customers c
INNER JOIN Orders o
USING(cust_id)
ORDER BY c.cust_name;
```

### 고객 이름과 관련 주문 번호 반환하기

`Customers` 테이블에는 고객 이름 `cust_name`, 고객 ID `cust_id` 필드가 있습니다.

| cust_id  | cust_name |
| -------- | --------- |
| cust10   | andy      |
| cust1    | ben       |
| cust2    | tony      |
| cust22   | tom       |
| cust221  | an        |
| cust2217 | hex       |

`Orders`는 주문 정보 테이블이며 주문 번호 `order_num`, 고객 ID `cust_id` 필드가 있습니다.

| order_num | cust_id  |
| --------- | -------- |
| a1        | cust10   |
| a2        | cust1    |
| a3        | cust2    |
| a4        | cust22   |
| a5        | cust221  |
| a7        | cust2217 |

【문제】SQL 문을 작성하여 `Customers` 테이블의 고객 이름(`cust_name`)과 `Orders` 테이블의 관련 주문 번호(`order_num`)를 반환하고, 고객 이름 순, 그다음 주문 번호 순으로 오름차순 정렬하세요. 서로 다른 두 가지 방식으로 작성해 보세요. 하나는 단순 등가 조인 문법을, 다른 하나는 INNER JOIN을 사용합니다.

정답:

```sql
# 암시적 내부 조인
SELECT c.cust_name, o.order_num
FROM Customers c,Orders o
WHERE c.cust_id = o.cust_id
ORDER BY c.cust_name,o.order_num

# 명시적 내부 조인
SELECT c.cust_name, o.order_num
FROM Customers c
INNER JOIN Orders o
USING(cust_id)
ORDER BY c.cust_name,o.order_num;
```

### 고객 이름, 관련 주문 번호, 각 주문의 총액 반환하기

`Customers` 테이블에는 고객 이름 `cust_name`, 고객 ID `cust_id` 필드가 있습니다.

| cust_id  | cust_name |
| -------- | --------- |
| cust10   | andy      |
| cust1    | ben       |
| cust2    | tony      |
| cust22   | tom       |
| cust221  | an        |
| cust2217 | hex       |

`Orders`는 주문 정보 테이블이며 주문 번호 `order_num`, 고객 ID `cust_id` 필드가 있습니다.

| order_num | cust_id  |
| --------- | -------- |
| a1        | cust10   |
| a2        | cust1    |
| a3        | cust2    |
| a4        | cust22   |
| a5        | cust221  |
| a7        | cust2217 |

`OrderItems` 테이블에는 상품 주문 번호 `order_num`, 상품 수량 `quantity`, 상품 가격 `item_price` 필드가 있습니다.

| order_num | quantity | item_price |
| --------- | -------- | ---------- |
| a1        | 1000     | 10         |
| a2        | 200      | 10         |
| a3        | 10       | 15         |
| a4        | 25       | 50         |
| a5        | 15       | 25         |
| a7        | 7        | 7          |

【문제】고객 이름과 주문 번호를 반환하는 것에 더해, `Customers` 테이블의 고객 이름(`cust_name`)과 `Orders` 테이블의 관련 주문 번호(`order_num`)를 반환하고 세 번째 열 `OrderTotal`을 추가하세요. 이 열에는 각 주문의 총액이 들어가야 하며, 결과는 고객 이름 순, 그다음 주문 번호 순으로 오름차순 정렬합니다.

```sql
# 단순 등가 조인 문법
SELECT c.cust_name, o.order_num, SUM(quantity * item_price) AS OrderTotal
FROM Customers c,Orders o,OrderItems oi
WHERE c.cust_id = o.cust_id AND o.order_num = oi.order_num
GROUP BY c.cust_name, o.order_num
ORDER BY c.cust_name, o.order_num
```

주의할 점으로, 다음과 같이 작성하는 분들이 있을 수 있습니다.

```sql
SELECT c.cust_name, o.order_num, SUM(quantity * item_price) AS OrderTotal
FROM Customers c,Orders o,OrderItems oi
WHERE c.cust_id = o.cust_id AND o.order_num = oi.order_num
GROUP BY c.cust_name
ORDER BY c.cust_name,o.order_num
```

이것은 틀린 쿼리입니다! `cust_name`만으로 그룹화하는 것이 문제의 의도에는 맞지만, `GROUP BY`의 문법에는 맞지 않습니다.

select 문에서 `GROUP BY` 문이 없다면 `cust_name`, `order_num`은 여러 개의 값을 반환하고 `sum(quantity * item_price)`는 하나의 값만 반환합니다. `group by` `cust_name`을 하면 `cust_name`과 `sum(quantity * item_price)`가 일대일로 대응되는데, 이것을 **그룹화**라고 합니다. 따라서 마찬가지로 `order_num`도 그룹화해야 합니다.

> **한마디로, select에 있는 필드는 모두 그룹화하거나, 모두 그룹화하지 않아야 합니다**

### prod_id가 BR01인 상품을 구매한 주문 찾기 (2)

`OrderItems` 테이블은 주문 상품 정보 테이블이며 `prod_id`는 상품 ID입니다. `Orders` 테이블은 주문 테이블이며 고객 ID를 나타내는 `cust_id`와 주문 날짜 `order_date`가 있습니다.

`OrderItems` 테이블:

| prod_id | order_num |
| ------- | --------- |
| BR01    | a0001     |
| BR01    | a0002     |
| BR02    | a0003     |
| BR02    | a0013     |

`Orders` 테이블:

| order_num | cust_id | order_date          |
| --------- | ------- | ------------------- |
| a0001     | cust10  | 2022-01-01 00:00:00 |
| a0002     | cust1   | 2022-01-01 00:01:00 |
| a0003     | cust1   | 2022-01-02 00:00:00 |
| a0013     | cust2   | 2022-01-01 00:20:00 |

【문제】

SQL 문을 작성하여 서브쿼리로 어떤 주문(`OrderItems` 기준)이 `prod_id`가 "BR01"인 상품을 구매했는지 확인한 다음, `Orders` 테이블에서 해당 주문의 고객 ID(`cust_id`)와 주문 날짜(`order_date`)를 반환하고, 주문 날짜 기준 오름차순으로 결과를 정렬하세요.

힌트: 이번에는 조인과 단순 등가 조인 문법을 사용하세요.

```sql
# 방법 1: 서브쿼리
SELECT cust_id, order_date
FROM Orders
WHERE order_num IN (SELECT order_num
    FROM OrderItems
    WHERE prod_id = 'BR01')
ORDER BY order_date

# 방법 2: 테이블 조인 inner join
SELECT cust_id, order_date
FROM Orders o INNER JOIN
  (SELECT order_num
    FROM OrderItems
    WHERE prod_id = 'BR01') tb ON o.order_num = tb.order_num
ORDER BY order_date

# 방법 3: 방법 2의 간소화 버전
SELECT cust_id, order_date
FROM Orders
INNER JOIN OrderItems USING(order_num)
WHERE OrderItems.prod_id = 'BR01'
ORDER BY order_date
```

### prod_id가 BR01인 상품을 구매한 모든 고객의 이메일 반환하기 (2)

`OrderItems` 테이블은 주문 상품 정보 테이블이며 `prod_id`는 상품 ID입니다. `Orders` 테이블은 주문 테이블이며 고객 ID를 나타내는 `cust_id`와 주문 날짜 `order_date`가 있습니다. `Customers` 테이블에는 고객 이메일 `cust_email`과 고객 ID cust_id가 있습니다.

`OrderItems` 테이블:

| prod_id | order_num |
| ------- | --------- |
| BR01    | a0001     |
| BR01    | a0002     |
| BR02    | a0003     |
| BR02    | a0013     |

`Orders` 테이블:

| order_num | cust_id | order_date          |
| --------- | ------- | ------------------- |
| a0001     | cust10  | 2022-01-01 00:00:00 |
| a0002     | cust1   | 2022-01-01 00:01:00 |
| a0003     | cust1   | 2022-01-02 00:00:00 |
| a0013     | cust2   | 2022-01-01 00:20:00 |

`Customers` 테이블은 고객 정보를 나타내며, `cust_id`는 고객 ID, `cust_email`은 고객 이메일입니다.

| cust_id | cust_email        |
| ------- | ----------------- |
| cust10  | <cust10@cust.com> |
| cust1   | <cust1@cust.com>  |
| cust2   | <cust2@cust.com>  |

【문제】`prod_id`가 BR01인 상품을 구매한 모든 고객의 이메일(`Customers` 테이블의 `cust_email`)을 반환하세요. 결과는 정렬하지 않아도 됩니다.

힌트: `SELECT` 문이 여러 겹 필요합니다. 가장 안쪽에서는 `OrderItems` 테이블에서 `order_num`을 반환하고, 중간에서는 `Customers` 테이블에서 `cust_id`를 반환하되, 반드시 INNER JOIN 문법을 사용해야 합니다.

```sql
SELECT cust_email
FROM Customers
INNER JOIN Orders using(cust_id)
INNER JOIN OrderItems using(order_num)
WHERE OrderItems.prod_id = 'BR01'
```

### 최고의 고객을 확인하는 또 다른 방법 (2)

`OrderItems` 테이블은 주문 정보를 나타냅니다. 최고의 고객을 확인하는 또 다른 방법은 고객이 얼마를 썼는지 보는 것입니다. `OrderItems` 테이블에는 주문 번호 `order_num`, 상품 판매 가격 `item_price`, 상품 수량 `quantity`가 있습니다.

| order_num | item_price | quantity |
| --------- | ---------- | -------- |
| a1        | 10         | 105      |
| a2        | 1          | 1100     |
| a2        | 1          | 200      |
| a4        | 2          | 1121     |
| a5        | 5          | 10       |
| a2        | 1          | 19       |
| a7        | 7          | 5        |

`Orders` 테이블에는 주문 번호 `order_num`, 고객 ID `cust_id` 필드가 있습니다.

| order_num | cust_id  |
| --------- | -------- |
| a1        | cust10   |
| a2        | cust1    |
| a3        | cust2    |
| a4        | cust22   |
| a5        | cust221  |
| a7        | cust2217 |

고객 테이블 `Customers`에는 고객 ID `cust_id`, 고객 이름 `cust_name` 필드가 있습니다.

| cust_id  | cust_name |
| -------- | --------- |
| cust10   | andy      |
| cust1    | ben       |
| cust2    | tony      |
| cust22   | tom       |
| cust221  | an        |
| cust2217 | hex       |

【문제】SQL 문을 작성하여 주문 총액이 1000 이상인 고객 이름과 총액(`OrderItems` 테이블의 `order_num` 기준)을 반환하세요.

힌트: 합계(`item_price` 곱하기 `quantity`)를 계산해야 합니다. 총액 기준으로 결과를 정렬하고, `INNER JOIN` 문법을 사용하세요.

```sql
SELECT cust_name, SUM(item_price * quantity) AS total_price
FROM Customers
INNER JOIN Orders USING(cust_id)
INNER JOIN OrderItems USING(order_num)
GROUP BY cust_name
HAVING total_price >= 1000
ORDER BY total_price
```

## 고급 조인 만들기

### 각 고객의 이름과 모든 주문 번호 조회하기 (1)

`Customers` 테이블은 고객 정보를 나타내며 고객 ID `cust_id`와 고객 이름 `cust_name`이 있습니다.

| cust_id  | cust_name |
| -------- | --------- |
| cust10   | andy      |
| cust1    | ben       |
| cust2    | tony      |
| cust22   | tom       |
| cust221  | an        |
| cust2217 | hex       |

`Orders` 테이블은 주문 정보를 나타내며 주문 번호 `order_num`과 고객 ID `cust_id`가 있습니다.

| order_num | cust_id  |
| --------- | -------- |
| a1        | cust10   |
| a2        | cust1    |
| a3        | cust2    |
| a4        | cust22   |
| a5        | cust221  |
| a7        | cust2217 |

【문제】INNER JOIN을 사용하여 SQL 문을 작성해 각 고객의 이름(`Customers` 테이블의 `cust_name`)과 모든 주문 번호(`Orders` 테이블의 `order_num`)를 조회하고, 마지막으로 고객 이름 `cust_name` 기준 오름차순으로 반환하세요.

```sql
SELECT cust_name, order_num
FROM Customers
INNER JOIN Orders
USING(cust_id)
ORDER BY cust_name
```

### 각 고객의 이름과 모든 주문 번호 조회하기 (2)

`Orders` 테이블은 주문 정보를 나타내며 주문 번호 `order_num`과 고객 ID `cust_id`가 있습니다.

| order_num | cust_id  |
| --------- | -------- |
| a1        | cust10   |
| a2        | cust1    |
| a3        | cust2    |
| a4        | cust22   |
| a5        | cust221  |
| a7        | cust2217 |

`Customers` 테이블은 고객 정보를 나타내며 고객 ID `cust_id`와 고객 이름 `cust_name`이 있습니다.

| cust_id  | cust_name |
| -------- | --------- |
| cust10   | andy      |
| cust1    | ben       |
| cust2    | tony      |
| cust22   | tom       |
| cust221  | an        |
| cust2217 | hex       |
| cust40   | ace       |

【문제】각 고객의 이름(`Customers` 테이블의 `cust_name`)과 모든 주문 번호(Orders 테이블의 `order_num`)를 조회하되, 주문한 적이 없는 고객도 포함해 모든 고객을 나열하세요. 마지막으로 고객 이름 `cust_name` 기준 오름차순으로 반환합니다.

```sql
SELECT cust_name, order_num
FROM Customers
LEFT JOIN Orders
USING(cust_id)
ORDER BY cust_name
```

### 상품 이름과 관련 주문 번호 반환하기

`Products` 테이블은 상품 정보 테이블이며 상품 ID `prod_id`, 상품 이름 `prod_name` 필드가 있습니다.

| prod_id | prod_name |
| ------- | --------- |
| a0001   | egg       |
| a0002   | sockets   |
| a0013   | coffee    |
| a0003   | cola      |
| a0023   | soda      |

`OrderItems` 테이블은 주문 정보 테이블이며 주문 번호 `order_num`과 상품 ID `prod_id` 필드가 있습니다.

| prod_id | order_num |
| ------- | --------- |
| a0001   | a105      |
| a0002   | a1100     |
| a0002   | a200      |
| a0013   | a1121     |
| a0003   | a10       |
| a0003   | a19       |
| a0003   | a5        |

【문제】외부 조인(left join, right join, full join)을 사용해 `Products` 테이블과 `OrderItems` 테이블을 결합하여 상품 이름(`prod_name`)과 관련 주문 번호(`order_num`) 목록을 반환하고, 상품 이름 기준 오름차순으로 정렬하세요.

```sql
SELECT prod_name, order_num
FROM Products
LEFT JOIN OrderItems
USING(prod_id)
ORDER BY prod_name
```

### 상품 이름과 각 상품의 총 주문 수 반환하기

`Products` 테이블은 상품 정보 테이블이며 상품 ID `prod_id`, 상품 이름 `prod_name` 필드가 있습니다.

| prod_id | prod_name |
| ------- | --------- |
| a0001   | egg       |
| a0002   | sockets   |
| a0013   | coffee    |
| a0003   | cola      |
| a0023   | soda      |

`OrderItems` 테이블은 주문 정보 테이블이며 주문 번호 `order_num`과 상품 ID `prod_id` 필드가 있습니다.

| prod_id | order_num |
| ------- | --------- |
| a0001   | a105      |
| a0002   | a1100     |
| a0002   | a200      |
| a0013   | a1121     |
| a0003   | a10       |
| a0003   | a19       |
| a0003   | a5        |

【문제】

OUTER JOIN을 사용해 `Products` 테이블과 `OrderItems` 테이블을 결합하여 상품 이름(`prod_name`)과 각 상품의 총 주문 수(주문 번호가 아님)를 반환하고, 상품 이름 기준 오름차순으로 정렬하세요.

```sql
SELECT prod_name, COUNT(order_num) AS orders
FROM Products
LEFT JOIN OrderItems
USING(prod_id)
GROUP BY prod_name
ORDER BY prod_name
```

### 공급업체와 공급 가능한 상품 수 나열하기

`Vendors` 테이블에는 `vend_id`(공급업체 ID)가 있습니다.

| vend_id |
| ------- |
| a0002   |
| a0013   |
| a0003   |
| a0010   |

`Products` 테이블에는 `vend_id`(공급업체 ID)와 prod_id(공급 상품 ID)가 있습니다.

| vend_id | prod_id              |
| ------- | -------------------- |
| a0001   | egg                  |
| a0002   | prod_id_iphone       |
| a00113  | prod_id_tea          |
| a0003   | prod_id_vivo phone   |
| a0010   | prod_id_huawei phone |

【문제】공급업체(`Vendors` 테이블의 `vend_id`)와 공급 가능한 상품 수를 나열하되, 상품이 없는 공급업체도 포함하세요. OUTER JOIN과 COUNT() 집계 함수를 사용해 `Products` 테이블의 상품별 개수를 계산하고, 마지막으로 vend_id 기준 오름차순으로 정렬해야 합니다.

주의: `vend_id` 열은 여러 테이블에 나타나므로, 참조할 때마다 테이블 이름을 붙여 완전하게 지정해야 합니다.

```sql
SELECT v.vend_id, COUNT(prod_id) AS prod_id
FROM Vendors v
LEFT JOIN Products p
USING(vend_id)
GROUP BY v.vend_id
ORDER BY v.vend_id
```

## 조합 쿼리

`UNION` 연산자는 둘 이상의 쿼리 결과를 결합하여 하나의 결과 집합을 만들며, 이 결과 집합에는 `UNION`에 참여한 쿼리에서 추출한 행이 포함됩니다.

`UNION`의 기본 규칙:

- 모든 쿼리의 열 개수와 열 순서가 같아야 합니다.
- 각 쿼리에서 관련된 테이블 열의 데이터 타입이 같거나 호환되어야 합니다.
- 일반적으로 반환되는 열 이름은 첫 번째 쿼리에서 가져옵니다.

기본적으로 `UNION` 연산자는 서로 다른 값만 선택합니다. 중복된 값을 허용하려면 `UNION ALL`을 사용하세요.

```sql
SELECT column_name(s) FROM table1
UNION ALL
SELECT column_name(s) FROM table2;
```

`UNION` 결과 집합의 열 이름은 항상 `UNION`의 첫 번째 `SELECT` 문의 열 이름과 같습니다.

`JOIN` vs `UNION`:

- `JOIN`에서는 연결되는 테이블의 열이 서로 다를 수 있지만, `UNION`에서는 모든 쿼리의 열 개수와 열 순서가 같아야 합니다.
- `UNION`은 쿼리한 행들을 한데 모으고(수직 배치), `JOIN`은 쿼리한 열들을 한데 모읍니다(수평 배치). 즉 데카르트 곱을 형성합니다.

### 두 SELECT 문 결합하기 (1)

`OrderItems` 테이블에는 주문 상품 정보가 들어 있으며, `prod_id` 필드는 상품 ID, `quantity` 필드는 상품 수량을 나타냅니다.

| prod_id | quantity |
| ------- | -------- |
| a0001   | 105      |
| a0002   | 100      |
| a0002   | 200      |
| a0013   | 1121     |
| a0003   | 10       |
| a0003   | 19       |
| a0003   | 5        |
| BNBG    | 10002    |

【문제】두 `SELECT` 문을 결합하여 `OrderItems` 테이블에서 상품 ID(`prod_id`)와 `quantity`를 조회하세요. 하나의 `SELECT` 문은 수량이 100인 행을 필터링하고, 다른 `SELECT` 문은 ID가 BNBG로 시작하는 상품을 필터링하며, 마지막으로 상품 ID 기준 오름차순으로 결과를 정렬합니다.

```sql
SELECT prod_id, quantity
FROM OrderItems
WHERE quantity = 100
UNION
SELECT prod_id, quantity
FROM OrderItems
WHERE prod_id LIKE 'BNBG%'
ORDER BY prod_id;
```

> **주의**: `UNION` 쿼리에서 `ORDER BY`를 사용할 때는 마지막 `SELECT` 문 뒤에 한 번만 사용할 수 있으며, 전체 결합 결과 집합을 정렬합니다.

### 두 SELECT 문 결합하기 (2)

`OrderItems` 테이블에는 주문 상품 정보가 들어 있으며, `prod_id` 필드는 상품 ID, `quantity` 필드는 상품 수량을 나타냅니다.

| prod_id | quantity |
| ------- | -------- |
| a0001   | 105      |
| a0002   | 100      |
| a0002   | 200      |
| a0013   | 1121     |
| a0003   | 10       |
| a0003   | 19       |
| a0003   | 5        |
| BNBG    | 10002    |

【문제】두 `SELECT` 문을 결합하여 `OrderItems` 테이블에서 상품 ID(`prod_id`)와 `quantity`를 조회하세요. 하나의 `SELECT` 문은 수량이 100인 행을 필터링하고, 다른 `SELECT` 문은 ID가 BNBG로 시작하는 상품을 필터링하며, 마지막으로 상품 ID 기준 오름차순으로 결과를 정렬합니다. 주의: **이번에는 SELECT 문을 하나만 사용하세요.**

정답:

SELECT 문을 하나만 사용해야 하므로 `union` 대신 `or`를 사용합니다.

```sql
SELECT prod_id, quantity
FROM OrderItems
WHERE quantity = 100 OR prod_id LIKE 'BNBG%'
ORDER BY prod_id;
```

### Products 테이블의 상품 이름과 Customers 테이블의 고객 이름 결합하기

`Products` 테이블에는 상품 이름을 나타내는 `prod_name` 필드가 있습니다.

| prod_name |
| --------- |
| flower    |
| rice      |
| ring      |
| umbrella  |

Customers 테이블은 고객 정보를 나타내며, cust_name은 고객 이름을 나타냅니다.

| cust_name |
| --------- |
| andy      |
| ben       |
| tony      |
| tom       |
| an        |
| lee       |
| hex       |

【문제】SQL 문을 작성하여 `Products` 테이블의 상품 이름(`prod_name`)과 `Customers` 테이블의 고객 이름(`cust_name`)을 결합해 반환하고, 상품 이름 기준 오름차순으로 결과를 정렬하세요.

```sql
# UNION 결과 집합의 열 이름은 항상 UNION의 첫 번째 SELECT 문의 열 이름과 같습니다.
SELECT prod_name
FROM Products
UNION
SELECT cust_name
FROM Customers
ORDER BY prod_name
```

### SQL 문 점검하기

`Customers` 테이블에는 고객 이름 `cust_name`, 고객 연락처 `cust_contact`, 고객 주(state) `cust_state`, 고객 `email` `cust_email` 필드가 있습니다.

| cust_name | cust_contact | cust_state | cust_email        |
| --------- | ------------ | ---------- | ----------------- |
| cust10    | 8695192      | MI         | <cust10@cust.com> |
| cust1     | 8695193      | MI         | <cust1@cust.com>  |
| cust2     | 8695194      | IL         | <cust2@cust.com>  |

【문제】아래의 잘못된 SQL을 수정하세요.

```sql
SELECT cust_name, cust_contact, cust_email
FROM Customers
WHERE cust_state = 'MI'
ORDER BY cust_name;
UNION
SELECT cust_name, cust_contact, cust_email
FROM Customers
WHERE cust_state = 'IL'ORDER BY cust_name;
```

수정 후:

```sql
SELECT cust_name, cust_contact, cust_email
FROM Customers
WHERE cust_state = 'MI'
UNION
SELECT cust_name, cust_contact, cust_email
FROM Customers
WHERE cust_state = 'IL'
ORDER BY cust_name;
```

`union`으로 쿼리를 결합할 때는 `order by` 절을 하나만 사용할 수 있으며, 반드시 마지막 `select` 문 뒤에 와야 합니다.

또는 바로 `or`를 사용해서 처리할 수도 있습니다.

```sql
SELECT cust_name, cust_contact, cust_email
FROM Customers
WHERE cust_state = 'MI' or cust_state = 'IL'
ORDER BY cust_name;
```
