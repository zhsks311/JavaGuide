---
title: MySQL 암묵적 형변환으로 인한 인덱스 무효화
description: MySQL에서 암묵적 타입 변환이 인덱스 무효화를 일으키는 원인과 상황을 깊이 있게 분석합니다. 문자열과 숫자를 비교할 때 발생하는 성능 문제를 실제 사례로 보여 주고, 인덱스 무효화를 피하는 모범 사례를 제시합니다.
category: 데이터베이스
tag:
  - MySQL
  - 성능 최적화
head:
  - - meta
    - name: keywords
      content: MySQL 암묵적 형변환,인덱스 무효화,타입 변환,MySQL 성능 최적화,데이터 타입 불일치,풀 테이블 스캔,SQL 최적화
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/index-invalidation-caused-by-implicit-conversion.md

> 이번 테스트에 사용한 MySQL 버전은 `5.7.26`입니다. MySQL 버전이 업데이트되면서 일부 특성이 바뀔 수 있으므로, 이 글의 관점과 결론이 모든 MySQL 버전에서 정확하다고 보장하지 않습니다. 버전 차이는 직접 확인하시기 바랍니다.
>
> 원문: <https://www.guitu18.com/post/2019/11/24/61.html>

## 들어가며

데이터베이스 최적화는 갈 길이 멀고 책임이 무거운 작업이며, 최적화를 하려면 데이터베이스의 다양한 특성을 깊이 이해해야 합니다. 개발 과정에서는 원인은 아주 단순한데 결과는 매우 심각한 난해한 문제를 자주 만납니다. 이런 문제는 원인을 찾기도 쉽지 않아 조사에 시간과 노력이 들고, 결국 아주 사소한 부주의 때문이었거나 어떤 기술 특성을 몰라서 생긴 문제였음을 알게 되곤 합니다.

데이터베이스 측면에서 가장 흔한 것은 아마 인덱스 무효화일 것입니다. 처음에는 데이터 양이 적어서 발견하기도 어렵습니다. 하지만 비즈니스가 확장되고 데이터 양이 늘어나면 성능 문제가 서서히 드러나고, 제때 처리하지 않으면 눈덩이 효과를 일으켜 결국 데이터베이스가 멈추거나 마비될 수도 있습니다. 인덱스 무효화를 일으키는 원인은 여러 가지가 있고 관련 기술 블로그도 이미 아주 많습니다. 오늘 제가 기록하려는 것은 **암묵적 형변환으로 인한 인덱스 무효화**입니다.

## 데이터 준비

먼저 저장 프로시저로 1000만 건의 테스트 데이터를 생성합니다.
테스트 테이블에는 기본 키를 포함해 총 7개의 필드를 만들었습니다. `num1`과 `num2`에는 `ID`와 같은 순번 숫자를 저장하며, 이 중 `num2`는 문자열 타입입니다.
`type1`과 `type2`에는 모두 기본 키를 5로 나눈 나머지를 저장합니다. 실제 애플리케이션에서 흔히 쓰는 type 유형 데이터를 흉내 내기 위한 것이며, 다만 `type2`에는 인덱스를 만들지 않았습니다.
`str1`과 `str2`에는 모두 20자 길이의 랜덤 문자열을 저장합니다. `str1`은 `NULL`이 될 수 없고 `str2`는 `NULL`을 허용하며, 그에 맞춰 테스트 데이터를 생성할 때 `str2` 필드에 소량의 `NULL` 값도 만들었습니다(100건마다 `NULL` 값 하나).

```sql
-- 테스트 데이터 테이블 생성
DROP TABLE IF EXISTS test1;
CREATE TABLE `test1` (
    `id` int(11) NOT NULL,
    `num1` int(11) NOT NULL DEFAULT '0',
    `num2` varchar(11) NOT NULL DEFAULT '',
    `type1` int(4) NOT NULL DEFAULT '0',
    `type2` int(4) NOT NULL DEFAULT '0',
    `str1` varchar(100) NOT NULL DEFAULT '',
    `str2` varchar(100) DEFAULT NULL,
    PRIMARY KEY (`id`),
    KEY `num1` (`num1`),
    KEY `num2` (`num2`),
    KEY `type1` (`type1`),
    KEY `str1` (`str1`),
    KEY `str2` (`str2`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
-- 저장 프로시저 생성
DROP PROCEDURE IF EXISTS pre_test1;
DELIMITER //
CREATE PROCEDURE `pre_test1`()
BEGIN
    DECLARE i INT DEFAULT 0;
    SET autocommit = 0;
    WHILE i < 10000000 DO
        SET i = i + 1;
        SET @str1 = SUBSTRING(MD5(RAND()),1,20);
        -- 100건마다 str2에 null 값 하나 생성
        IF i % 100 = 0 THEN
            SET @str2 = NULL;
        ELSE
            SET @str2 = @str1;
        END IF;
        INSERT INTO test1 (`id`, `num1`, `num2`,
        `type1`, `type2`, `str1`, `str2`)
        VALUES (CONCAT('', i), CONCAT('', i),
        CONCAT('', i), i%5, i%5, @str1, @str2);
        -- 트랜잭션 최적화, 1만 건마다 트랜잭션 커밋
        IF i % 10000 = 0 THEN
            COMMIT;
        END IF;
    END WHILE;
END;
// DELIMITER ;
-- 저장 프로시저 실행
CALL pre_test1();
```

데이터 양이 많고 `MD5`로 랜덤 문자열을 생성하는 작업도 포함되어 있어 속도가 다소 느립니다. 조급해하지 말고 느긋하게 기다리면 됩니다.

1000만 건의 데이터를 만드는 데 저는 33분이 걸렸습니다(실제 시간은 컴퓨터 하드웨어 사양에 따라 다릅니다). 생성된 데이터 몇 건을 붙여 보면 대략 이렇게 생겼습니다.

![](https://oss.javaguide.cn/github/javaguide/mysqlindex-invalidation-caused-by-implicit-conversion-01.png)

## SQL 테스트

먼저 이 SQL 묶음을 보겠습니다. 모두 네 개이며, 테스트 데이터 테이블의 `num1`은 `int` 타입이고 `num2`는 `varchar` 타입이지만, 저장된 데이터는 둘 다 기본 키 `id`와 같은 순번 숫자입니다. 두 필드 모두 인덱스가 만들어져 있습니다.

```sql
1: SELECT * FROM `test1` WHERE num1 = 10000;
2: SELECT * FROM `test1` WHERE num1 = '10000';
3: SELECT * FROM `test1` WHERE num2 = 10000;
4: SELECT * FROM `test1` WHERE num2 = '10000';
```

이 네 SQL은 모두 의도를 가지고 작성한 것입니다. 1, 2번이 조회하는 필드는 int 타입이고, 3, 4번이 조회하는 필드는 `varchar` 타입입니다. 1, 2번 또는 3, 4번이 조회하는 필드는 서로 같지만, 한쪽의 조건은 숫자이고 다른 쪽은 따옴표로 감싼 문자열입니다. 이렇게 하면 무엇이 다를까요? 아래 테스트 결과를 보기 전에 이 네 SQL의 효율 순서를 맞혀 보실 수 있나요?

테스트해 보니 이 네 SQL의 최종 실행 결과는 크게 달랐습니다. 1, 2, 4번 세 SQL은 거의 즉시 결과가 나와 대략 0.001~0.005초였고, 천만 건 규모의 데이터에서 이 결과라면 이 세 SQL은 성능 차이가 거의 없다고 볼 수 있습니다. 그러나 3번 SQL은 여러 번 테스트해도 소요 시간이 대체로 4.5~4.8초였습니다.

3, 4번 두 SQL은 효율 차이가 그렇게 큰데, 마찬가지로 비교한 1, 2번 두 SQL은 왜 차이가 없을까요? 실행 계획을 살펴보겠습니다. 아래는 1, 2, 3, 4번 SQL 각각의 실행 계획 데이터입니다.

![](https://oss.javaguide.cn/github/javaguide/mysqlindex-invalidation-caused-by-implicit-conversion-02.png)

1, 2, 4번 세 SQL은 모두 인덱스를 사용할 수 있고, 조인 타입은 모두 `ref`이며 스캔 행 수는 모두 1이라서 효율이 매우 높습니다. 3번 SQL을 보면 인덱스를 사용하지 못해 풀 테이블 스캔이 되었고, `rows`가 곧바로 1000만에 이르니 성능 차이가 그렇게 큰 것입니다.

자세히 보면, 3, 4번 SQL이 조회하는 필드 `num2`는 `varchar` 타입이고, 등호 오른쪽에 따옴표를 붙인 4번 SQL은 인덱스를 사용합니다. 그렇다면 조회하는 데이터 타입과 필드의 데이터 타입이 일치하지 않아서일까요? 그렇다면 1, 2번 SQL이 조회하는 필드 `num1`은 `int` 타입인데, 2번 SQL은 조회 조건 오른쪽에 따옴표를 붙였는데도 왜 인덱스를 사용할 수 있을까요?

MySQL 관련 문서를 찾아보니 암묵적 형변환 때문이었습니다. 공식 설명을 보겠습니다.

> 공식 문서: [12.2 Type Conversion in Expression Evaluation](https://dev.mysql.com/doc/refman/5.7/en/type-conversion.html?spm=5176.100239.blogcont47339.5.1FTben)
>
> 연산자가 서로 다른 타입의 피연산자와 함께 사용되면 피연산자를 호환되게 만들기 위해 타입 변환이 일어납니다. 일부 변환은 암묵적으로 발생합니다. 예를 들어 MySQL은 필요에 따라 문자열을 숫자로, 또는 그 반대로 자동 변환합니다. 다음 규칙은 비교 연산에서 변환이 어떻게 이루어지는지 설명합니다.
>
> 1. 두 인자 중 적어도 하나가 `NULL`이면 비교 결과도 `NULL`입니다. 특수한 경우로 `<=>`를 사용해 두 `NULL`을 비교하면 `1`을 반환하며, 이 두 경우 모두 타입 변환이 필요하지 않습니다
> 2. 두 인자가 모두 문자열이면 문자열로 비교하며 타입 변환을 하지 않습니다
> 3. 두 인자가 모두 정수이면 정수로 비교하며 타입 변환을 하지 않습니다
> 4. 16진수 값을 숫자가 아닌 값과 비교할 때는 이진 문자열로 취급됩니다
> 5. 한 인자가 `TIMESTAMP` 또는 `DATETIME`이고 다른 인자가 상수이면 상수가 `timestamp`로 변환됩니다
> 6. 한 인자가 `decimal` 타입일 때, 다른 인자가 `decimal` 또는 정수이면 정수를 `decimal`로 변환한 뒤 비교하고, 다른 인자가 부동소수점 수이면 `decimal`을 부동소수점 수로 변환하여 비교합니다
> 7. **그 밖의 모든 경우에는 두 인자 모두 부동소수점 수로 변환한 뒤 비교합니다**

공식 문서의 설명에 따르면 2번과 3번 SQL에서는 모두 암묵적 형변환이 발생했습니다. 2번 SQL의 조회 조건 `num1 = '10000'`은 왼쪽이 `int` 타입이고 오른쪽이 문자열이며, 3번 SQL은 그 반대입니다. 공식 변환 규칙 7번에 따라 좌우 양쪽이 모두 부동소수점 수로 변환된 뒤 비교됩니다.

먼저 2번 SQL을 보겠습니다. ``SELECT * FROM `test1` WHERE num1 = '10000';`` **왼쪽은 int 타입**인 `10000`이며 부동소수점 수로 변환해도 `10000`입니다. 오른쪽 문자열 타입 `'10000'`도 부동소수점 수로 변환하면 `10000`입니다. 양쪽의 변환 결과가 모두 하나로 확정되므로 인덱스 사용에 영향이 없습니다.

3번 SQL은 ``SELECT * FROM `test1` WHERE num2 = 10000;`` 입니다. **왼쪽은 문자열 타입**이며 `'10000'`을 부동소수점 수로 변환하면 10000으로 유일하고, 오른쪽 `int` 타입 `10000`의 변환 결과도 유일합니다. 하지만 왼쪽이 검색 조건이기 때문에, `'10000'`이 `10000`으로 변환되는 것은 유일하더라도 다른 문자열도 `10000`으로 변환될 수 있습니다. 예를 들어 `'10000a'`, `'010000'`, `'10000'` 등이 모두 부동소수점 수 `10000`으로 변환될 수 있으며, 이런 경우에는 인덱스를 사용할 수 없습니다.

이 **암묵적 형변환**은 조회 테스트로 확인해 볼 수 있습니다. 먼저 `num2='10000a'`, `'010000'`, `'10000'`인 데이터 몇 건을 삽입합니다.

```sql
INSERT INTO `test1` (`id`, `num1`, `num2`, `type1`, `type2`, `str1`, `str2`) VALUES ('10000001', '10000', '10000a', '0', '0', '2df3d9465ty2e4hd523', '2df3d9465ty2e4hd523');
INSERT INTO `test1` (`id`, `num1`, `num2`, `type1`, `type2`, `str1`, `str2`) VALUES ('10000002', '10000', '010000', '0', '0', '2df3d9465ty2e4hd523', '2df3d9465ty2e4hd523');
INSERT INTO `test1` (`id`, `num1`, `num2`, `type1`, `type2`, `str1`, `str2`) VALUES ('10000003', '10000', ' 10000', '0', '0', '2df3d9465ty2e4hd523', '2df3d9465ty2e4hd523');
```

그런 다음 3번 SQL 문 ``SELECT * FROM `test1` WHERE num2 = 10000;`` 으로 조회합니다.

![](https://oss.javaguide.cn/github/javaguide/mysqlindex-invalidation-caused-by-implicit-conversion-03.png)

결과를 보면 나중에 삽입한 세 건의 데이터도 모두 매칭되었습니다. 그렇다면 이 문자열의 암묵적 형변환 규칙은 무엇일까요? 왜 `num2='10000a'`, `'010000'`, `'10000'` 세 경우가 모두 매칭될까요? 관련 자료를 찾아보니 규칙은 다음과 같습니다.

1. **숫자로 시작하지 않는** 문자열은 모두 `0`으로 변환됩니다. 예를 들어 `'abc'`, `'a123bc'`, `'abc123'`은 모두 `0`으로 변환됩니다.
2. **숫자로 시작하는** 문자열은 변환할 때 잘라 냅니다. 첫 번째 문자부터 처음으로 숫자가 아닌 내용이 나오기 직전까지 잘라 냅니다. 예를 들어 `'123abc'`는 `123`으로, `'012abc'`는 `012`, 즉 `12`로, `'5.3a66b78c'`는 `5.3`으로 변환되며, 나머지도 마찬가지입니다.

위 규칙을 다음과 같이 테스트로 검증해 보았습니다.

![](https://oss.javaguide.cn/github/javaguide/mysqlindex-invalidation-caused-by-implicit-conversion-04.png)

이렇게 앞선 조회 결과가 입증되었습니다.

다시 SQL을 하나 작성해 str1 필드를 조회해 봅니다. ``SELECT * FROM `test1` WHERE str1 = 1234;``

![](https://oss.javaguide.cn/github/javaguide/mysqlindex-invalidation-caused-by-implicit-conversion-05.png)

## 분석 및 정리

위 테스트를 통해 MySQL이 연산자를 사용할 때의 몇 가지 특성을 알 수 있었습니다.

1. 연산자 **좌우 양쪽의 데이터 타입이 일치하지 않으면** **암묵적 형변환**이 발생합니다.
2. where 조회 연산자의 **왼쪽이 숫자 타입**일 때 암묵적 형변환이 발생하면 효율에 미치는 영향은 크지 않지만, 그래도 이렇게 하는 것은 권장하지 않습니다.
3. where 조회 연산자의 **왼쪽이 문자 타입**일 때 암묵적 형변환이 발생하면 인덱스가 무효화되어 풀 테이블 스캔이 일어나고 효율이 극히 낮아집니다.
4. 문자열을 숫자 타입으로 변환할 때, 숫자로 시작하지 않는 문자열은 `0`으로 변환되고, 숫자로 시작하는 문자열은 첫 번째 문자부터 처음으로 숫자가 아닌 내용이 나오기 직전까지의 값이 변환 결과가 됩니다.

따라서 SQL을 작성할 때는 좋은 습관을 들여야 합니다. 조회하는 필드가 어떤 타입이든 등호 오른쪽의 조건도 그에 맞는 타입으로 작성해야 합니다. 특히 조회하는 필드가 문자열일 때는 등호 오른쪽 조건을 반드시 따옴표로 감싸 문자열임을 명시해야 하며, 그렇지 않으면 인덱스가 무효화되어 풀 테이블 스캔이 발생합니다.
