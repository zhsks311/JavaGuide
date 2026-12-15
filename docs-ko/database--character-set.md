---
title: "문자 집합 상세 설명: 문자 집합이란? 어떻게 사용할까?"
description: 문자 집합과 문자 인코딩의 원리를 자세히 설명하고, ASCII, GB2312, GBK, UTF-8, UTF-16 등 대표적인 인코딩을 분석하며, MySQL의 utf8과 utf8mb4의 차이와 emoji 저장 문제의 해결 방법을 설명합니다.
category: 데이터베이스
tag:
  - 데이터베이스 기초
head:
  - - meta
    - name: keywords
      content: 문자 집합,문자 인코딩,UTF-8,UTF-16,GBK,GB2312,utf8mb4,ASCII,Unicode,MySQL 문자 집합,emoji 저장
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/character-set.md

MySQL의 문자 인코딩 집합에는 UTF-8 인코딩 구현이 두 가지 있습니다. **`utf8`** 과 **`utf8mb4`** 입니다.

**`utf8`** 을 사용하면 emoji 기호나 비교적 복잡한 한자, 번체자를 저장할 때 에러가 발생합니다.

왜 이런 일이 생길까요? 이 글에서 근본적인 원인부터 답을 찾아볼 수 있습니다.

## 문자 집합이란?

문자는 각종 글자와 기호를 통틀어 부르는 말로, 각 나라의 문자, 문장 부호, 이모티콘, 숫자 등을 포함합니다. **문자 집합**은 일련의 문자들을 모아 놓은 집합입니다. 문자 집합의 종류는 다양하며 각 문자 집합이 표현할 수 있는 문자의 범위는 보통 서로 다릅니다. 예를 들어 어떤 문자 집합은 한자를 표현할 수 없습니다.

**컴퓨터는 이진 데이터만 저장할 수 있는데, 영문, 한자, 이모티콘 같은 문자는 어떻게 저장해야 할까요?**

이런 문자들을 이진 데이터와 일대일로 대응시켜야 합니다. 예를 들어 문자 "a"는 "01100001"에 대응하고, 반대로 "01100001"은 "a"에 대응합니다. 문자를 이진 데이터로 대응시키는 과정을 "**문자 인코딩**"이라고 하고, 반대로 이진 데이터를 문자로 해석하는 과정을 "**문자 디코딩**"이라고 합니다.

## 문자 인코딩이란?

문자 인코딩은 문자 집합의 문자와 컴퓨터 안의 이진 데이터를 서로 변환하는 방법으로, 일종의 매핑 규칙으로 볼 수 있습니다. 즉 문자 인코딩의 목적은 컴퓨터가 다양한 문자 정보를 저장하고 전송할 수 있게 하는 것입니다.

각 문자 집합에는 고유한 문자 인코딩 규칙이 있으며, 자주 쓰는 문자 집합 인코딩 규칙으로는 ASCII 인코딩, GB2312 인코딩, GBK 인코딩, GB18030 인코딩, Big5 인코딩, UTF-8 인코딩, UTF-16 인코딩 등이 있습니다.

## 대표적인 문자 집합에는 어떤 것이 있나요?

대표적인 문자 집합으로는 ASCII, GB2312, GB18030, GBK, Unicode 등이 있습니다.

문자 집합마다 주로 다른 점은 다음과 같습니다.

- 표현할 수 있는 문자의 범위
- 인코딩 방식

### ASCII

**ASCII** (**A**merican **S**tandard **C**ode for **I**nformation **I**nterchange, 미국 정보 교환 표준 코드)는 주로 현대 미국 영어에 쓰이는 문자 집합입니다(이것이 ASCII 문자 집합의 한계이기도 합니다).

**왜 ASCII 문자 집합은 중국어 같은 다른 문자를 고려하지 않았을까요?** 컴퓨터는 미국인이 발명했고, 당시 컴퓨터의 발전은 아직 초기 단계여서 다른 나라에서는 대규모로 쓰이지 않았기 때문입니다. 그래서 미국이 ASCII 문자 집합을 발표할 때 다른 나라 언어와의 호환을 고려하지 않았습니다.

ASCII 문자 집합은 지금까지 총 128개의 문자를 정의했으며, 그중 33개는 화면에 표시할 수 없는 제어 문자(예: 캐리지 리턴, 삭제)입니다.

ASCII 코드 하나의 길이는 1바이트, 즉 8비트입니다. 예를 들어 "a"에 대응하는 ASCII 코드는 "01100001"입니다. 다만 최상위 비트는 0이며 단지 검증용 비트로만 쓰이고, 나머지 7비트를 0과 1로 조합하므로 ASCII 문자 집합은 128(2^7)개의 문자를 정의할 수 있습니다.

ASCII 코드로 표현할 수 있는 문자가 너무 적었기 때문에, 이후 사람들은 이를 확장해서 **ASCII 확장 문자 집합**을 만들었습니다. ASCII 확장 문자 집합은 8비트(bits)로 문자 하나를 표현하므로 256(2^8)개의 문자를 정의할 수 있습니다.

![ASCII 문자 인코딩](https://oss.javaguide.cn/github/javaguide/csdn/c1c6375d08ca268690cef2b13591a5b4.png)

### GB2312

앞에서 ASCII 문자 집합은 현대 미국 영어에 맞는 문자 집합이라고 했습니다. 그래서 많은 나라가 자국 언어에 맞는 문자 집합을 만들었습니다.

GB2312 문자 집합은 한자에 비교적 친화적인 문자 집합으로, 6700여 개의 한자를 수록해서 자주 쓰는 한자의 대부분을 기본적으로 포괄합니다. 하지만 GB2312 문자 집합은 대부분의 생소한 한자와 번체자를 지원하지 않습니다.

영문 문자의 경우 GB2312 인코딩은 ASCII 코드와 같아서 1바이트로 인코딩하면 됩니다. 영문이 아닌 문자는 2바이트 인코딩이 필요합니다.

### GBK

GBK 문자 집합은 GB2312 문자 집합의 확장으로 볼 수 있으며 GB2312 문자 집합과 호환됩니다. 20000여 개의 한자를 수록했습니다.

GBK의 K는 중국어 병음 Kuo Zhan(확장)의 "Kuo"의 첫 글자입니다.

### GB18030

GB18030은 GB2312 및 GBK 문자 집합과 완전히 호환되며, 중국 국내 소수 민족의 문자를 포함하고 한국과 일본의 한자도 수록했습니다. 현재까지 가장 포괄적인 한자 문자 집합으로, 7만여 개의 한자를 수록하고 있습니다.

### BIG5

BIG5는 주로 번체 중국어를 대상으로 하며 13000여 개의 한자를 수록했습니다.

### Unicode & UTF-8

자국 언어에 더 잘 맞추기 위해 많은 종류의 문자 집합이 생겨났습니다.

앞에서 문자 집합마다 표현할 수 있는 문자 범위와 인코딩 규칙이 다르다고 했습니다. 이는 매우 심각한 문제로 이어집니다. **문자가 들어 있는 파일을 잘못된 인코딩 방식으로 보면 글자가 깨지는 현상이 발생합니다.**

예를 들어 GB2312 인코딩 형식의 파일을 UTF-8 인코딩 방식으로 열면 글자가 깨집니다. 예시: 소를 뜻하는 한자 "우"(유니코드 U+725B)를 GB2312로 인코딩한 16진수 값은 "C5A3"인데, "C5A3"을 UTF-8로 디코딩하면 "ţ"가 나옵니다.

다음 사이트에서 온라인으로 인코딩과 디코딩을 해 볼 수 있습니다: <https://www.haomeili.net/HanZi/ZiFuBianMaZhuanHuan>

![](https://oss.javaguide.cn/github/javaguide/csdn/836c49b117ee4408871b0020b74c991d.png)

이렇게 해서 글자 깨짐의 본질을 이해했습니다. **인코딩과 디코딩 때 서로 다르거나 호환되지 않는 문자 집합을 사용했기 때문입니다.**

![](https://oss.javaguide.cn/javaguide/a8808cbabeea49caa3af27d314fa3c02-1.jpg)

이 문제를 해결하기 위해 사람들은 이렇게 생각했습니다. "세상의 모든 문자를 하나의 문자 집합에 담을 수 있다면 좋겠다!"

그리고 이 사명을 안고 **Unicode**가 탄생했습니다.

Unicode 문자 집합에는 세상에 알려진 거의 모든 문자가 포함되어 있습니다. 다만 Unicode 문자 집합은 이 문자들을 어떻게 저장할지(즉 이진 데이터로 어떻게 표현할지)는 규정하지 않습니다.

그래서 **UTF-8**(**8**-bit **U**nicode **T**ransformation **F**ormat)이 나왔습니다. 비슷한 것으로 UTF-16, UTF-32도 있습니다.

UTF-8은 1~4바이트로 각 문자를 인코딩하고, UTF-16은 2바이트 또는 4바이트로 각 문자를 인코딩하며, UTF-32는 4바이트 고정으로 각 문자를 인코딩합니다.

UTF-8은 기호에 따라 인코딩 길이를 자동으로 선택할 수 있습니다. 영문 문자는 1바이트면 충분한데, 이 점은 ASCII 문자 집합과 같습니다. 그래서 영문 문자에 대해서는 UTF-8 인코딩과 ASCII 코드가 같습니다.

UTF-32는 규칙이 가장 단순하지만 단점도 뚜렷합니다. 영문 알파벳 같은 문자에 UTF-8의 4배나 되는 공간을 소모합니다.

**UTF-8**은 현재 가장 널리 쓰이는 문자 인코딩입니다.

![](https://oss.javaguide.cn/javaguide/1280px-Utf8webgrowth.svg.png)

## MySQL 문자 집합

MySQL은 GB2312, GBK, BIG5, 여러 Unicode 문자 집합(UTF-8 인코딩, UTF-16 인코딩, UCS-2 인코딩, UTF-32 인코딩 등) 등 다양한 문자 집합을 지원합니다.

### 지원하는 문자 집합 확인

`SHOW CHARSET` 명령으로 확인할 수 있으며, like와 where 절을 지원합니다.

![](https://oss.javaguide.cn/javaguide/image-20211008164229671.png)

### 기본 문자 집합

MySQL 5.7에서 기본 문자 집합은 `latin1`이고, MySQL 8.0에서 기본 문자 집합은 `utf8mb4`입니다.

### 문자 집합의 계층 수준

MySQL의 문자 집합에는 다음과 같은 계층 수준이 있습니다.

- `server`(MySQL 인스턴스 수준)
- `database`(데이터베이스 수준)
- `table`(테이블 수준)
- `column`(컬럼 수준)

이들의 우선순위는 위에서 아래로 갈수록 높아진다고 간단히 생각할 수 있습니다. 즉 `column`의 우선순위가 `table` 등 나머지 계층보다 높습니다. 예를 들어 MySQL 인스턴스 수준의 문자 집합을 `utf8mb4`로 지정하고 어떤 테이블의 문자 집합을 `latin1`로 지정했다면, 그 테이블의 모든 컬럼은 별도로 지정하지 않는 한 인코딩이 `latin1`이 됩니다.

#### server

MySQL 버전에 따라 `server` 수준 문자 집합의 기본값이 다릅니다. MySQL 5.7에서 기본값은 `latin1`이고, MySQL 8.0에서 기본값은 `utf8mb4`입니다.

물론 `mysqld`를 시작할 때 `--character-set-server`를 지정해서 `server` 수준 문자 집합을 설정할 수도 있습니다.

```bash
mysqld
mysqld --character-set-server=utf8mb4
mysqld --character-set-server=utf8mb4 \
  --collation-server=utf8mb4_0900_ai_ci
```

또는 소스 코드로 빌드해서 MySQL을 시작하는 경우에는 `cmake` 명령에서 옵션을 지정할 수 있습니다.

```sh
cmake . -DDEFAULT_CHARSET=latin1
또는
cmake . -DDEFAULT_CHARSET=latin1 \
  -DDEFAULT_COLLATION=latin1_german1_ci
```

그 밖에 런타임에 `character_set_server` 값을 변경해서 `server` 수준 문자 집합을 바꿀 수도 있습니다.

`server` 수준 문자 집합은 MySQL 서버의 전역 설정입니다. 데이터베이스를 생성하거나 수정할 때(다른 문자 집합을 지정하지 않은 경우) 기본 문자 집합으로 쓰일 뿐 아니라 클라이언트와 서버 사이의 연결 문자 집합에도 영향을 줍니다. 자세한 내용은 [MySQL Connector/J 8.0 - 6.7 Using Character Sets and Unicode](https://dev.mysql.com/doc/connector-j/8.0/en/connector-j-reference-charsets.html)를 참고하세요.

#### database

`database` 수준 문자 집합은 데이터베이스를 생성하거나 수정할 때 지정합니다.

```sql
CREATE DATABASE db_name
    [[DEFAULT] CHARACTER SET charset_name]
    [[DEFAULT] COLLATE collation_name]

ALTER DATABASE db_name
    [[DEFAULT] CHARACTER SET charset_name]
    [[DEFAULT] COLLATE collation_name]
```

앞에서 말했듯이 위 문장을 실행할 때 문자 집합을 지정하지 않으면 MySQL은 `server` 수준 문자 집합을 사용합니다.

다음 방법으로 특정 데이터베이스의 문자 집합을 확인할 수 있습니다.

```sql
USE db_name;
SELECT @@character_set_database, @@collation_database;
```

```sql
SELECT DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = 'db_name';
```

#### table

`table` 수준 문자 집합은 테이블을 생성하거나 수정할 때 지정합니다.

```sql
CREATE TABLE tbl_name (column_list)
    [[DEFAULT] CHARACTER SET charset_name]
    [COLLATE collation_name]]

ALTER TABLE tbl_name
    [[DEFAULT] CHARACTER SET charset_name]
    [COLLATE collation_name]
```

테이블을 생성하거나 수정할 때 문자 집합을 지정하지 않으면 `database` 수준 문자 집합을 사용합니다.

#### column

`column` 수준 문자 집합도 마찬가지로 테이블을 생성하거나 수정할 때 지정하며, 다만 컬럼에 정의한다는 점이 다릅니다. 다음은 예시입니다.

```sql
CREATE TABLE t1
(
    col1 VARCHAR(5)
      CHARACTER SET latin1
      COLLATE latin1_german1_ci
);
```

컬럼 수준 문자 집합을 지정하지 않으면 테이블 수준 문자 집합을 사용합니다.

### 연결 문자 집합

앞에서 문자 집합의 계층 수준을 이야기했는데, 이는 저장과 관련된 것입니다. 반면 연결 문자 집합은 MySQL 서버와의 통신에 관한 것입니다.

연결 문자 집합은 다음 변수들과 밀접하게 관련되어 있습니다.

- `character_set_client`: 클라이언트가 서버로 보내는 SQL 문이 어떤 문자 집합을 사용하는지를 나타냅니다.
- `character_set_connection`: 서버가 SQL 문을 받았을 때 어떤 문자 집합으로 해석하는지를 나타냅니다.
- `character_set_results`: 서버가 클라이언트에 반환하는 결과가 어떤 문자 집합을 사용하는지를 나타냅니다.

이 값들은 다음 SQL 문으로 조회할 수 있습니다.

```sql
SELECT * FROM performance_schema.session_variables
WHERE VARIABLE_NAME IN (
'character_set_client', 'character_set_connection',
'character_set_results', 'collation_connection'
) ORDER BY VARIABLE_NAME;
```

```sql
SHOW SESSION VARIABLES LIKE 'character\_set\_%';
```

앞에서 언급한 변수들의 값을 수정하려면 다음 방법이 있습니다.

1. 설정 파일 수정

```properties
[mysql]
# MySQL 클라이언트 프로그램에만 적용
default-character-set=utf8mb4
```

2. SQL 문 사용

```sql
set names utf8mb4
# 또는 하나씩 수정
# SET character_set_client = utf8mb4;
# SET character_set_results = utf8mb4;
# SET collation_connection = utf8mb4;
```

### JDBC가 연결 문자 집합에 미치는 영향

emoji 이모티콘은 정상적으로 저장되는데, Navicat 같은 소프트웨어로 조회하면 emoji가 물음표로 바뀌어 보이는 경우를 겪어 본 적이 있나요? 이 문제는 JDBC 드라이버가 원인일 가능성이 높습니다.

앞의 내용에서 연결 문자 집합이 저장되는 데이터에도 영향을 준다는 것을 알았고, JDBC 드라이버는 연결 문자 집합에 영향을 줍니다.

`mysql-connector-java`(JDBC 드라이버)는 주로 다음 속성들을 통해 연결 문자 집합에 영향을 줍니다.

- `characterEncoding`
- `characterSetResults`

`DataGrip 2023.1.2`를 예로 들면, 데이터 소스 설정의 고급 대화상자에서 `characterSetResults`의 기본값이 `utf8`인 것을 볼 수 있습니다. `mysql-connector-java 8.0.25`를 사용하면 연결 문자 집합이 최종적으로 `utf8mb3`로 설정됩니다. 이 경우 emoji 이모티콘이 물음표로 표시되며, 해당 버전의 드라이버는 `characterSetResults`를 `utf8mb4`로 설정하는 것도 지원하지 않습니다. 반면 `mysql-connector-java driver 8.0.29`로 바꾸면 허용됩니다.

자세한 내용은 StackOverflow의 [DataGrip MySQL stores emojis correctly but displays them as?](https://stackoverflow.com/questions/54815419/datagrip-mysql-stores-emojis-correctly-but-displays-them-as) 답변을 참고하세요.

### UTF-8 사용

일반적으로 기본 문자 인코딩 방식으로는 UTF-8 사용을 권장합니다.

다만 여기에는 작은 함정이 하나 있습니다.

MySQL 문자 인코딩 집합에는 UTF-8 인코딩 구현이 두 가지 있습니다.

- **`utf8`**: `utf8` 인코딩은 `1~3`바이트만 지원합니다. `utf8` 인코딩에서 한자는 3바이트를 차지하고, 그 밖의 숫자, 영문, 기호는 1바이트를 차지합니다. 하지만 emoji 기호는 4바이트를 차지하며, 비교적 복잡한 글자나 번체자도 4바이트입니다.
- **`utf8mb4`**: UTF-8의 완전한 구현으로, 정품입니다! 최대 4바이트로 문자를 표현할 수 있으므로 emoji 기호를 저장하는 데 쓸 수 있습니다.

**왜 UTF-8 인코딩 구현이 두 가지일까요?** 이유는 다음과 같습니다.

![](https://oss.javaguide.cn/javaguide/image-20211008164542347.png)

따라서 `emoji` 유형의 데이터나 비교적 복잡한 글자, 번체자를 MySQL 데이터베이스에 저장해야 한다면 데이터베이스 인코딩을 반드시 `utf8`이 아니라 `utf8mb4`로 지정해야 합니다. 그렇지 않으면 저장할 때 에러가 발생합니다.

직접 시연해 보겠습니다! (환경: MySQL 5.7+)

테이블 생성문은 다음과 같으며, 데이터베이스 CHARSET을 `utf8`로 지정했습니다.

```sql
CREATE TABLE `user` (
  `id` varchar(66) CHARACTER SET utf8mb3 NOT NULL,
  `name` varchar(33) CHARACTER SET utf8mb3 NOT NULL,
  `phone` varchar(33) CHARACTER SET utf8mb3 DEFAULT NULL,
  `password` varchar(100) CHARACTER SET utf8mb3 DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

아래 insert 문으로 데이터베이스에 데이터를 삽입하면 예상대로 에러가 납니다!

```sql
INSERT INTO `user` (`id`, `name`, `phone`, `password`)
VALUES
 ('A00003', 'guide형😘😘😘', '181631312312', '123456');

```

에러 메시지는 다음과 같습니다.

```plain
Incorrect string value: '\xF0\x9F\x98\x98\xF0\x9F...' for column 'name' at row 1
```

## 참고 문헌

- 문자 집합과 문자 인코딩(Charset & Encoding) (중국어 글): <https://www.cnblogs.com/skynet/archive/2011/05/03/2035105.html>
- 10분 만에 이해하는 문자 집합과 문자 인코딩 (중국어 글): <http://cenalulu.github.io/linux/character-encoding/>
- Unicode - 위키백과 (중국어 글): <https://zh.wikipedia.org/wiki/Unicode>
- GB2312 - 위키백과 (중국어 글): <https://zh.wikipedia.org/wiki/GB_2312>
- UTF-8 - 위키백과 (중국어 글): <https://zh.wikipedia.org/wiki/UTF-8>
- GB18030 - 위키백과 (중국어 글): <https://zh.wikipedia.org/wiki/GB_18030>
- MySQL 8 문서: <https://dev.mysql.com/doc/refman/8.0/en/charset.html>
- MySQL 5.7 문서: <https://dev.mysql.com/doc/refman/5.7/en/charset.html>
- MySQL Connector/J 문서: <https://dev.mysql.com/doc/connector-j/8.0/en/connector-j-reference-charsets.html>
