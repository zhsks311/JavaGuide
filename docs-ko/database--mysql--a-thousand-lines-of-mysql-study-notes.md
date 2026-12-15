---
title: 천 줄 MySQL 학습 노트
description: 천 줄로 정리한 MySQL 학습 노트의 핵심 요약입니다. 데이터베이스 작업, 테이블 관리, SQL 문법, 인덱스, 뷰, 저장 프로시저, 트리거 등 핵심 지식을 다루며 빠르게 찾아보고 복습하기에 적합합니다.
category: 데이터베이스
tag:
  - MySQL
head:
  - - meta
    - name: keywords
      content: MySQL 학습 노트,MySQL 명령어 모음,SQL 문법,데이터베이스 작업,테이블 작업,인덱스,뷰,저장 프로시저,트리거
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/a-thousand-lines-of-mysql-study-notes.md

> 원문 주소: <https://shockerli.net/post/1000-line-mysql-note/> . JavaGuide에서 이 글의 서식을 간단히 정리하고 목차를 추가했습니다.

아주 훌륭한 정리입니다. 저장해 두었다가 필요할 때 찾아보시길 강력히 권합니다.

### 기본 작업

```sql
/* Windows 서비스 */
-- MySQL 시작
			net start mysql
-- Windows 서비스 생성
				sc create mysql binPath= mysqld_bin_path(주의: 등호와 값 사이에 공백이 있음)
/* 서버 연결 및 연결 해제 */
-- MySQL 연결
				mysql -h 주소 -P 포트 -u 사용자명 -p 비밀번호
-- 실행 중인 스레드 표시
				SHOW PROCESSLIST
-- 시스템 변수 정보 표시
				SHOW VARIABLES
```

### 데이터베이스 작업

```sql
/* 데이터베이스 작업 */
-- 현재 데이터베이스 조회
    SELECT DATABASE();
-- 현재 시간, 사용자명, 데이터베이스 버전 표시
    SELECT now(), user(), version();
-- 데이터베이스 생성
    CREATE DATABASE[ IF NOT EXISTS] 데이터베이스명 데이터베이스옵션
    데이터베이스 옵션:
        CHARACTER SET charset_name
        COLLATE collation_name
-- 기존 데이터베이스 조회
    SHOW DATABASES[ LIKE 'PATTERN']
-- 현재 데이터베이스 정보 조회
    SHOW CREATE DATABASE 데이터베이스명
-- 데이터베이스 옵션 정보 수정
    ALTER DATABASE 데이터베이스명 옵션정보
-- 데이터베이스 삭제
    DROP DATABASE[ IF EXISTS] 데이터베이스명
        해당 데이터베이스와 관련된 디렉터리 및 그 안의 내용도 함께 삭제됨
```

### 테이블 작업

```sql
/* 테이블 작업  */
-- 테이블 생성
    CREATE [TEMPORARY] TABLE[ IF NOT EXISTS] [데이터베이스명.]테이블명 ( 테이블 구조 정의 )[ 테이블 옵션]
        모든 필드에는 데이터 타입이 있어야 함
        마지막 필드 뒤에는 쉼표가 없어야 함
        TEMPORARY 임시 테이블, 세션이 끝나면 테이블이 자동으로 사라짐
        필드 정의:
            필드명 데이터타입 [NOT NULL | NULL] [DEFAULT default_value] [AUTO_INCREMENT] [UNIQUE [KEY] | [PRIMARY] KEY] [COMMENT 'string']
-- 테이블 옵션
    -- 문자 집합
        CHARSET = charset_name
        테이블에 지정하지 않으면 데이터베이스의 문자 집합을 사용
    -- 스토리지 엔진
        ENGINE = engine_name
        테이블이 데이터를 관리할 때 사용하는 서로 다른 데이터 구조로, 구조가 다르면 처리 방식과 제공하는 특성 작업 등이 달라짐
        주요 엔진: InnoDB MyISAM Memory/Heap BDB Merge Example CSV MaxDB Archive
        엔진마다 테이블의 구조와 데이터를 저장하는 방식이 다름
        MyISAM 테이블 파일의 의미: .frm 테이블 정의, .MYD 테이블 데이터, .MYI 테이블 인덱스
        InnoDB 테이블 파일의 의미: .frm 테이블 정의, 테이블스페이스 데이터와 로그 파일
        SHOW ENGINES -- 스토리지 엔진의 상태 정보 표시
        SHOW ENGINE 엔진명 {LOGS|STATUS} -- 스토리지 엔진의 로그 또는 상태 정보 표시
    -- 자동 증가 시작 값
    	AUTO_INCREMENT = 행 수
    -- 데이터 파일 디렉터리
        DATA DIRECTORY = '디렉터리'
    -- 인덱스 파일 디렉터리
        INDEX DIRECTORY = '디렉터리'
    -- 테이블 주석
        COMMENT = 'string'
    -- 파티션 옵션
        PARTITION BY ... (자세한 내용은 매뉴얼 참조)
-- 모든 테이블 조회
    SHOW TABLES[ LIKE 'pattern']
    SHOW TABLES FROM  데이터베이스명
-- 테이블 구조 조회
    SHOW CREATE TABLE 테이블명 （정보가 더 상세함）
    DESC 테이블명 / DESCRIBE 테이블명 / EXPLAIN 테이블명 / SHOW COLUMNS FROM 테이블명 [LIKE 'PATTERN']
    SHOW TABLE STATUS [FROM db_name] [LIKE 'pattern']
-- 테이블 수정
    -- 테이블 자체의 옵션 수정
        ALTER TABLE 테이블명 테이블옵션
        eg: ALTER TABLE 테이블명 ENGINE=MYISAM;
    -- 테이블 이름 변경
        RENAME TABLE 기존테이블명 TO 새테이블명
        RENAME TABLE 기존테이블명 TO 데이터베이스명.테이블명 （테이블을 다른 데이터베이스로 이동할 수 있음）
        -- RENAME으로 두 테이블의 이름을 서로 교환할 수 있음
    -- 테이블의 필드 구조 수정（13.1.2. ALTER TABLE 문법）
        ALTER TABLE 테이블명 작업명
        -- 작업명
            ADD[ COLUMN] 필드정의       -- 필드 추가
                AFTER 필드명          -- 해당 필드명 뒤에 추가함을 의미
                FIRST               -- 맨 앞에 추가함을 의미
            ADD PRIMARY KEY(필드명)   -- 기본 키 생성
            ADD UNIQUE [인덱스명] (필드명)-- 유니크 인덱스 생성
            ADD INDEX [인덱스명] (필드명) -- 일반 인덱스 생성
            DROP[ COLUMN] 필드명      -- 필드 삭제
            MODIFY[ COLUMN] 필드명 필드속성     -- 필드 속성 수정을 지원하며 필드명은 수정할 수 없음(기존의 모든 속성도 함께 적어야 함)
            CHANGE[ COLUMN] 기존필드명 새필드명 필드속성      -- 필드명 수정을 지원
            DROP PRIMARY KEY    -- 기본 키 삭제(기본 키를 삭제하기 전에 AUTO_INCREMENT 속성을 먼저 삭제해야 함)
            DROP INDEX 인덱스명 -- 인덱스 삭제
            DROP FOREIGN KEY 외래키    -- 외래 키 삭제
-- 테이블 삭제
    DROP TABLE[ IF EXISTS] 테이블명 ...
-- 테이블 데이터 비우기
    TRUNCATE [TABLE] 테이블명
-- 테이블 구조 복사
    CREATE TABLE 테이블명 LIKE 복사할테이블명
-- 테이블 구조와 데이터 복사
    CREATE TABLE 테이블명 [AS] SELECT * FROM 복사할테이블명
-- 테이블에 오류가 있는지 검사
    CHECK TABLE tbl_name [, tbl_name] ... [option] ...
-- 테이블 최적화
    OPTIMIZE [LOCAL | NO_WRITE_TO_BINLOG] TABLE tbl_name [, tbl_name] ...
-- 테이블 복구
    REPAIR [LOCAL | NO_WRITE_TO_BINLOG] TABLE tbl_name [, tbl_name] ... [QUICK] [EXTENDED] [USE_FRM]
-- 테이블 분석
    ANALYZE [LOCAL | NO_WRITE_TO_BINLOG] TABLE tbl_name [, tbl_name] ...
```

### 데이터 작업

```sql
/* 데이터 작업 */ ------------------
-- 추가
    INSERT [INTO] 테이블명 [(필드목록)] VALUES (값목록)[, (값목록), ...]
        -- 삽입할 값 목록이 모든 필드를 포함하고 순서도 같다면 필드 목록은 생략할 수 있다.
        -- 여러 데이터 레코드를 동시에 삽입할 수 있다!
        REPLACE는 INSERT와 비슷하며, 유일한 차이는 일치하는 행이 있을 때 기존 행(기본 키/유니크 키와 비교)의 데이터가 교체되고, 기존 행이 없으면 새 행이 삽입된다는 점이다.
    INSERT [INTO] 테이블명 SET 필드명=값[, 필드명=값, ...]
-- 조회
    SELECT 필드목록 FROM 테이블명[ 기타 절]
        -- 여러 테이블의 여러 필드를 가져올 수 있다
        -- 기타 절은 사용하지 않아도 된다
        -- 필드 목록은 *로 대체할 수 있으며, 모든 필드를 의미한다
-- 삭제
    DELETE FROM 테이블명[ 삭제 조건 절]
        조건 절이 없으면 전체가 삭제된다
-- 수정
    UPDATE 테이블명 SET 필드명=새값[, 필드명=새값] [갱신 조건]
```

### 문자 집합 인코딩

```sql
/* 문자 집합 인코딩 */ ------------------
-- MySQL, 데이터베이스, 테이블, 필드 모두 인코딩을 설정할 수 있다
-- 데이터 인코딩과 클라이언트 인코딩이 일치할 필요는 없다
SHOW VARIABLES LIKE 'character_set_%'   -- 모든 문자 집합 인코딩 항목 조회
    character_set_client        클라이언트가 서버로 데이터를 보낼 때 사용하는 인코딩
    character_set_results       서버가 결과를 클라이언트에 반환할 때 사용하는 인코딩
    character_set_connection    연결 계층 인코딩
SET 변수명 = 변수값
    SET character_set_client = gbk;
    SET character_set_results = gbk;
    SET character_set_connection = gbk;
SET NAMES GBK;  -- 위 세 가지 설정을 한 번에 한 것과 같다
-- 정렬 규칙(Collation)
    정렬 규칙은 정렬에 사용된다
    SHOW CHARACTER SET [LIKE 'pattern']/SHOW CHARSET [LIKE 'pattern']   모든 문자 집합 조회
    SHOW COLLATION [LIKE 'pattern']     모든 정렬 규칙 조회
    CHARSET 문자집합인코딩     문자 집합 인코딩 설정
    COLLATE 정렬규칙인코딩     정렬 규칙 인코딩 설정
```

### 데이터 타입(컬럼 타입)

```sql
/* 데이터 타입（컬럼 타입） */ ------------------
1. 숫자 타입
-- a. 정수형 ----------
    타입         바이트     범위（부호 있음）
    tinyint     1바이트    -128 ~ 127      부호 없음: 0 ~ 255
    smallint    2바이트    -32768 ~ 32767
    mediumint   3바이트    -8388608 ~ 8388607
    int         4바이트
    bigint      8바이트
    int(M)  M은 전체 자릿수를 의미
    - 기본적으로 부호 비트가 있으며, unsigned 속성으로 변경
    - 표시 너비: 어떤 수가 필드를 정의할 때 설정한 자릿수에 모자라면 앞을 0으로 채우며, zerofill 속성으로 변경
        예: int(5)   '123'을 삽입하면 채운 뒤 '00123'
    - 요구를 만족하는 한 작을수록 좋다.
    - 1은 bool 값 참, 0은 bool 값 거짓을 나타낸다. MySQL에는 불리언 타입이 없으며 정수 0과 1로 표현한다. 보통 tinyint(1)을 불리언으로 사용한다.
-- b. 부동소수점형 ----------
    타입             바이트     범위
    float(단정밀도)     4바이트
    double(배정밀도)    8바이트
    부동소수점형은 부호 unsigned 속성과 표시 너비 zerofill 속성을 모두 지원한다.
        정수형과 달리 앞뒤 모두 0으로 채워진다.
    부동소수점형을 정의할 때는 전체 자릿수와 소수 자릿수를 지정해야 한다.
        float(M, D)     double(M, D)
        M은 전체 자릿수, D는 소수 자릿수를 의미한다.
        M과 D의 크기가 부동소수점 수의 범위를 결정한다. 정수형의 고정된 범위와 다르다.
        M은 전체 자릿수(소수점과 부호는 제외)이자 표시 너비(표시되는 모든 기호 포함)이다.
        과학적 표기법을 지원한다.
        부동소수점 수는 근삿값을 나타낸다.
-- c. 고정소수점 수 ----------
    decimal -- 가변 길이
    decimal(M, D)   M도 전체 자릿수, D는 소수 자릿수를 의미한다.
    정확한 수치를 저장하며 데이터가 바뀌지 않는다. 부동소수점 수의 반올림과 다르다.
    부동소수점 수를 문자열로 변환하여 저장하며, 숫자 9자리마다 4바이트로 저장한다.
2. 문자열 타입
-- a. char, varchar ----------
    char    고정 길이 문자열, 속도는 빠르지만 공간 낭비
    varchar 가변 길이 문자열, 속도는 느리지만 공간 절약
    M은 저장할 수 있는 최대 길이를 의미하며, 이 길이는 바이트 수가 아니라 문자 수이다.
    인코딩에 따라 차지하는 공간이 다르다.
    char는 최대 255자이며 인코딩과 무관하다.
    varchar는 최대 65535자이며 인코딩과 관련이 있다.
    유효한 레코드 하나의 최대 크기는 65535바이트를 넘을 수 없다.
        utf8은 최대 21844자, gbk는 최대 32766자, latin1은 최대 65532자
    varchar는 가변 길이이므로 varchar의 길이를 저장하는 데 저장 공간이 필요하다. 데이터가 255바이트보다 작으면 길이를 저장하는 데 1바이트를 사용하고, 그렇지 않으면 2바이트가 필요하다.
    varchar의 최대 유효 길이는 최대 행 크기와 사용하는 문자 집합에 의해 결정된다.
    최대 유효 길이는 65532바이트이다. varchar에 문자열을 저장할 때 첫 번째 바이트는 비어 있어 어떤 데이터도 없고, 문자열의 길이를 저장하는 데 2바이트가 더 필요하므로 유효 길이는 65535-1-2=65532바이트이다.
    예: 테이블이 CREATE TABLE tb(c1 int, c2 char(30), c3 varchar(N)) charset=utf8; 로 정의되었을 때 N의 최댓값은? 답: (65535-1-2-4-30*3)/3
-- b. blob, text ----------
    blob 이진 문자열（바이트 문자열）
        tinyblob, blob, mediumblob, longblob
    text 비이진 문자열（문자 문자열）
        tinytext, text, mediumtext, longtext
    text는 정의할 때 길이를 정의할 필요가 없고 전체 길이도 계산하지 않는다.
    text 타입은 정의할 때 default 값을 줄 수 없다
-- c. binary, varbinary ----------
    char, varchar와 비슷하며 이진 문자열, 즉 문자 문자열이 아니라 바이트 문자열을 저장하는 데 사용한다.
    char, varchar, text는 각각 binary, varbinary, blob에 대응한다.
3. 날짜/시간 타입
    일반적으로 정수형으로 타임스탬프를 저장한다. PHP에서 타임스탬프를 포맷하기 쉽기 때문이다.
    datetime    8바이트    날짜 및 시간     1000-01-01 00:00:00 ~ 9999-12-31 23:59:59
    date        3바이트    날짜         1000-01-01 ~ 9999-12-31
    timestamp   4바이트    타임스탬프        19700101000000 ~ 2038-01-19 03:14:07
    time        3바이트    시간         -838:59:59 ~ 838:59:59
    year        1바이트    연도         1901 - 2155
datetime    YYYY-MM-DD hh:mm:ss
timestamp   YY-MM-DD hh:mm:ss
            YYYYMMDDhhmmss
            YYMMDDhhmmss
            YYYYMMDDhhmmss
            YYMMDDhhmmss
date        YYYY-MM-DD
            YY-MM-DD
            YYYYMMDD
            YYMMDD
            YYYYMMDD
            YYMMDD
time        hh:mm:ss
            hhmmss
            hhmmss
year        YYYY
            YY
            YYYY
            YY
4. 열거형과 집합
-- 열거형(enum) ----------
enum(val1, val2, val3...)
    이미 알려진 값 중에서 하나를 선택한다. 최대 개수는 65535이다.
    열거 값은 저장될 때 2바이트 정수(smallint)로 저장된다. 각 열거 값은 저장된 위치 순서에 따라 1부터 하나씩 증가한다.
    표현은 문자열 타입이지만 저장은 정수로 된다.
    NULL 값의 인덱스는 NULL이다.
    빈 문자열 오류 값의 인덱스 값은 0이다.
-- 집합（set） ----------
set(val1, val2, val3...)
    create table tab ( gender set('남', '여', '없음') );
    insert into tab values ('남, 여');
    최대 64개의 서로 다른 멤버를 가질 수 있다. bigint로 저장되며 총 8바이트이다. 비트 연산 형태를 취한다.
    테이블을 생성할 때 SET 멤버 값의 끝에 있는 공백은 자동으로 삭제된다.
```

### 컬럼 속성(컬럼 제약)

```sql
/* 컬럼 속성（컬럼 제약） */ ------------------
1. PRIMARY 기본 키
    - 레코드를 유일하게 식별할 수 있는 필드는 기본 키가 될 수 있다.
    - 테이블에는 기본 키가 하나만 있을 수 있다.
    - 기본 키는 유일성을 가진다.
    - 필드를 선언할 때 primary key로 표시한다.
        필드 목록 뒤에 선언할 수도 있다
            예: create table tab ( id int, stu varchar(10), primary key (id));
    - 기본 키 필드의 값은 null일 수 없다.
    - 기본 키는 여러 필드가 함께 구성할 수 있다. 이때는 필드 목록 뒤에 선언하는 방법을 써야 한다.
        예: create table tab ( id int, stu varchar(10), age int, primary key (stu, age));
2. UNIQUE 유니크 인덱스（유니크 제약）
    특정 필드의 값이 중복될 수 없게 한다.
3. NULL 제약
    null은 데이터 타입이 아니라 컬럼의 속성이다.
    현재 컬럼이 null일 수 있는지를 나타내며, null은 아무것도 없음을 의미한다.
    null, 빈 값을 허용한다. 기본값.
    not null, 빈 값을 허용하지 않는다.
    insert into tab values (null, 'val');
        -- 이때는 첫 번째 필드의 값을 null로 설정한다는 뜻이며, 해당 필드가 null을 허용하는지에 따라 달라진다
4. DEFAULT 기본값 속성
    현재 필드의 기본값.
    insert into tab values (default, 'val');    -- 이때는 기본값을 강제로 사용한다는 뜻이다.
    create table tab ( add_time timestamp default current_timestamp );
        -- 현재 시간의 타임스탬프를 기본값으로 설정한다는 뜻이다.
        current_date, current_time
5. AUTO_INCREMENT 자동 증가 제약
    자동 증가 필드는 인덱스(기본 키 또는 unique)여야 한다.
    자동 증가 필드는 하나만 존재할 수 있다.
    기본적으로 1부터 자동 증가한다. 테이블 속성 auto_increment = x로 설정하거나 alter table tbl auto_increment = x; 로 설정할 수 있다.
6. COMMENT 주석
    예: create table tab ( id int ) comment '주석 내용';
7. FOREIGN KEY 외래 키 제약
    주 테이블과 종속 테이블 간의 데이터 무결성을 제한하는 데 사용한다.
    alter table t1 add constraint `t1_t2_fk` foreign key (t1_id) references t2(id);
        -- 테이블 t1의 t1_id 외래 키를 테이블 t2의 id 필드에 연결한다.
        -- 모든 외래 키에는 이름이 있으며 constraint로 지정할 수 있다
    외래 키가 있는 테이블을 종속 테이블(자식 테이블)이라 하고, 외래 키가 가리키는 테이블을 주 테이블(부모 테이블)이라 한다.
    역할: 데이터의 일관성과 무결성을 유지하는 것으로, 주된 목적은 외래 키 테이블(종속 테이블)에 저장되는 데이터를 제어하는 것이다.
    MySQL에서는 InnoDB 엔진에 외래 키 제약을 사용할 수 있다:
    문법:
    foreign key (외래키 필드） references 주테이블명 (연결 필드) [주 테이블 레코드 삭제 시 동작] [주 테이블 레코드 갱신 시 동작]
    이때 종속 테이블의 외래 키가 주 테이블에 이미 존재하는 값으로 제약되는지 검사해야 한다. 외래 키는 연결되지 않은 경우 null로 설정할 수 있다. 단, 해당 외래 키 컬럼에 not null이 없어야 한다.
    주 테이블 레코드가 변경되거나 갱신될 때의 동작을 지정하지 않을 수도 있으며, 그러면 주 테이블에 대한 작업이 거부된다.
    on update 또는 on delete를 지정한 경우, 삭제나 갱신 시 선택할 수 있는 동작은 다음과 같다:
    1. cascade, 연쇄 작업. 주 테이블 데이터가 갱신되면(기본 키 값 갱신) 종속 테이블도 갱신된다(외래 키 값 갱신). 주 테이블 레코드가 삭제되면 종속 테이블의 관련 레코드도 삭제된다.
    2. set null, null로 설정. 주 테이블 데이터가 갱신되면(기본 키 값 갱신) 종속 테이블의 외래 키가 null로 설정된다. 주 테이블 레코드가 삭제되면 종속 테이블의 관련 레코드의 외래 키가 null로 설정된다. 단, 해당 외래 키 컬럼에 not null 속성 제약이 없어야 한다는 점에 유의해야 한다.
    3. restrict, 부모 테이블의 삭제와 갱신을 거부한다.
    주의: 외래 키는 InnoDB 스토리지 엔진에서만 지원된다. 다른 엔진은 지원하지 않는다.

```

### 테이블 생성 규칙

```sql
/* 테이블 생성 규칙 */ ------------------
    -- Normal Format, NF
        - 테이블마다 하나의 엔티티 정보를 저장한다
        - 모든 테이블은 ID 필드를 기본 키로 가진다
        - ID 기본 키 + 원자 테이블
    -- 1NF, 제1정규형
        필드를 더 이상 나눌 수 없으면 제1정규형을 만족한다.
    -- 2NF, 제2정규형
        제1정규형을 만족하는 것을 전제로, 부분 종속이 나타나면 안 된다.
        복합 기본 키를 없애면 부분 종속을 피할 수 있다. 단일 컬럼 키를 추가한다.
    -- 3NF, 제3정규형
        제2정규형을 만족하는 것을 전제로, 이행 종속이 나타나면 안 된다.
        어떤 필드가 기본 키에 종속되고, 다른 필드가 그 필드에 종속되는 것이 이행 종속이다.
        하나의 엔티티 정보에 해당하는 데이터를 하나의 테이블 안에 구현한다.
```

### SELECT

```sql
/* SELECT */ ------------------
SELECT [ALL|DISTINCT] select_expr FROM -> WHERE -> GROUP BY [집계 함수] -> HAVING -> ORDER BY -> LIMIT
a. select_expr
    -- *로 모든 필드를 나타낼 수 있다.
        select * from tb;
    -- 표현식을 사용할 수 있다(계산식, 함수 호출, 필드도 하나의 표현식이다)
        select stu, 29+25, now() from tb;
    -- 각 컬럼에 별칭을 사용할 수 있다. 컬럼 식별을 단순화하고 여러 컬럼 식별자의 중복을 피하는 데 적합하다.
        - as 키워드를 사용하며, as를 생략할 수도 있다.
        select stu+10 as add10 from tb;
b. FROM 절
    조회 대상을 식별하는 데 사용한다.
    -- 테이블에 별칭을 붙일 수 있다. as 키워드를 사용한다.
        SELECT * FROM tb1 AS tt, tb2 AS bb;
    -- from 절 뒤에 여러 테이블이 동시에 나올 수 있다.
        -- 여러 테이블은 가로로 합쳐지며, 데이터는 카르테시안 곱을 형성한다.
        SELECT * FROM tb1, tb2;
    -- 옵티마이저에게 인덱스를 어떻게 선택할지 힌트를 준다
        USE INDEX、IGNORE INDEX、FORCE INDEX
        SELECT * FROM table1 USE INDEX (key1,key2) WHERE key1=1 AND key2=2 AND key3=3;
        SELECT * FROM table1 IGNORE INDEX (key3) WHERE key1=1 AND key2=2 AND key3=3;
c. WHERE 절
    -- from에서 얻은 데이터 소스에서 필터링한다.
    -- 정수 1은 참, 0은 거짓을 나타낸다.
    -- 표현식은 연산자와 피연산자로 구성된다.
        -- 피연산자: 변수(필드), 값, 함수 반환 값
        -- 연산자:
            =, <=>, <>, !=, <=, <, >=, >, !, &&, ||,
            in (not) null, (not) like, (not) in, (not) between and, is (not), and, or, not, xor
            is/is not 뒤에 true/false/unknown을 붙여 어떤 값의 참/거짓을 검사한다
            <=>와 <>는 기능이 같으며, <=>는 null 비교에 사용할 수 있다
d. GROUP BY 절, 그룹화 절
    GROUP BY 필드/별칭 [정렬 방식]
    그룹화 후에는 정렬이 수행된다. 오름차순: ASC, 내림차순: DESC
    다음 [집계 함수]는 GROUP BY와 함께 사용해야 한다:
    count 서로 다른 NULL이 아닌 값의 개수를 반환  count(*)、count(필드)
    sum 합계
    max 최댓값
    min 최솟값
    avg 평균값
    group_concat 한 그룹에서 연결된 NULL이 아닌 값의 문자열 결과를 반환한다. 그룹 내 문자열 연결.
e. HAVING 절, 조건 절
    where와 기능과 사용법이 같지만 실행 시점이 다르다.
    where는 시작 시점에 실행되어 데이터를 검사하고 원본 데이터를 필터링한다.
    having은 걸러진 결과를 다시 한 번 필터링한다.
    having의 필드는 조회된 것이어야 하고, where의 필드는 데이터 테이블에 존재하는 것이어야 한다.
    where는 필드의 별칭을 사용할 수 없고 having은 사용할 수 있다. WHERE 코드를 실행할 때는 컬럼 값이 아직 확정되지 않았을 수 있기 때문이다.
    where에서는 집계 함수를 사용할 수 없다. 보통 집계 함수를 써야 할 때 having을 사용한다.
    SQL 표준은 HAVING이 GROUP BY 절에 있는 컬럼이나 집계 함수에 사용되는 컬럼을 참조해야 한다고 요구한다.
f. ORDER BY 절, 정렬 절
    order by 정렬필드/별칭 정렬방식 [,정렬필드/별칭 정렬방식]...
    오름차순: ASC, 내림차순: DESC
    여러 필드를 이용한 정렬을 지원한다.
g. LIMIT 절, 결과 개수 제한 절
    처리가 끝난 결과에 대해서만 개수를 제한한다. 처리가 끝난 결과를 하나의 집합으로 보고, 레코드가 나타나는 순서대로 인덱스는 0부터 시작한다.
    limit 시작위치, 가져올개수
    첫 번째 인자를 생략하면 인덱스 0부터 시작한다는 뜻이다. limit 가져올개수
h. DISTINCT, ALL 옵션
    distinct 중복 레코드 제거
    기본값은 all, 모든 레코드
```

### UNION

```sql
/* UNION */ ------------------
      여러 select 조회 결과를 하나의 결과 집합으로 합친다.
      SELECT ... UNION [ALL|DISTINCT] SELECT ...
      기본은 DISTINCT 방식이며, 반환되는 모든 행이 유일하다
      각 SELECT 조회를 괄호로 감싸는 것을 권장한다.
      ORDER BY로 정렬할 때는 LIMIT과 함께 써야 한다.
      각 select 조회의 필드 개수가 같아야 한다.
      각 select 조회의 필드 목록(개수, 타입)이 일치해야 한다. 결과의 필드명은 첫 번째 select 문을 따르기 때문이다.
```

### 서브쿼리

```sql
/* 서브쿼리 */ ------------------
    - 서브쿼리는 괄호로 감싸야 한다.
-- from형
    from 뒤에는 테이블이 와야 하므로 서브쿼리 결과에 반드시 별칭을 붙여야 한다.
    - 각 쿼리 안의 조건을 단순화한다.
    - from형은 결과를 임시 테이블로 만들어야 하며, 원본 테이블의 잠금을 해제하는 데 사용할 수 있다.
    - 서브쿼리가 테이블을 반환하므로 테이블형 서브쿼리이다.
    select * from (select * from tb where id>0) as subfrom where id>1;
-- where형
    - 서브쿼리가 값 하나를 반환하므로 스칼라 서브쿼리이다.
    - 서브쿼리에 별칭을 붙일 필요가 없다.
    - where 서브쿼리 안의 테이블은 직접 갱신에 사용할 수 없다.
    select * from tb where money = (select max(money) from tb);
    -- 컬럼 서브쿼리
        서브쿼리 결과가 한 컬럼을 반환하는 경우.
        in 또는 not in으로 조회를 수행한다
        exists와 not exists 조건
            서브쿼리가 데이터를 반환하면 1 또는 0을 반환한다. 주로 조건 판단에 사용된다.
            select column1 from t1 where exists (select * from t2);
    -- 행 서브쿼리
        조회 조건이 하나의 행이다.
        select * from t1 where (id, gender) in (select id, gender from t2);
        행 생성자: (col1, col2, ...) 또는 ROW(col1, col2, ...)
        행 생성자는 보통 두 개 이상의 컬럼을 반환할 수 있는 서브쿼리와 비교할 때 사용한다.
    -- 특수 연산자
    != all()    not in과 같다
    = some()    in과 같다. any는 some의 별칭이다
    != some()   not in과 같지 않으며, 그중 하나와 같지 않다는 뜻이다.
    all, some은 다른 연산자와 함께 사용할 수 있다.
```

### 조인 쿼리(join)

```sql
/* 조인 쿼리(join) */ ------------------
    여러 테이블의 필드를 연결하며, 조인 조건을 지정할 수 있다.
-- 내부 조인(inner join)
    - 기본이 내부 조인이며 inner는 생략할 수 있다.
    - 데이터가 존재할 때만 조인이 이루어진다. 즉 조인 결과에 빈 행이 나타날 수 없다.
    on은 조인 조건을 나타낸다. 조건 표현식은 where와 비슷하다. 조건을 생략할 수도 있다(조건이 항상 참이라는 뜻)
    where로 조인 조건을 나타낼 수도 있다.
    using도 있지만 필드명이 같아야 한다. using(필드명)
    -- 크로스 조인 cross join
        즉 조건이 없는 내부 조인이다.
        select * from tb1 cross join tb2;
-- 외부 조인(outer join)
    - 데이터가 존재하지 않아도 조인 결과에 나타난다.
    -- 왼쪽 외부 조인 left join
        데이터가 존재하지 않으면 왼쪽 테이블 레코드는 나타나고, 오른쪽 테이블은 null로 채워진다
    -- 오른쪽 외부 조인 right join
        데이터가 존재하지 않으면 오른쪽 테이블 레코드는 나타나고, 왼쪽 테이블은 null로 채워진다
-- 자연 조인(natural join)
    조인 조건을 자동으로 판단하여 조인을 완료한다.
    using을 생략한 것과 같으며, 같은 필드명을 자동으로 찾는다.
    natural join
    natural left join
    natural right join
select info.id, info.name, info.stu_num, extra_info.hobby, extra_info.sex from info, extra_info where info.stu_num = extra_info.stu_id;
```

### TRUNCATE

```sql
/* TRUNCATE */ ------------------
TRUNCATE [TABLE] tbl_name
데이터를 비운다
테이블을 삭제하고 다시 만든다
차이점:
1, truncate는 테이블을 삭제한 뒤 다시 생성하고, delete는 한 행씩 삭제한다
2, truncate는 auto_increment 값을 초기화한다. delete는 그렇지 않다
3, truncate는 몇 건이 삭제되었는지 알 수 없고, delete는 안다.
4, 파티션이 있는 테이블에 사용하면 truncate는 파티션을 유지한다
```

### 백업과 복원

```sql
/* 백업과 복원 */ ------------------
백업은 데이터의 구조와 테이블 안의 데이터를 저장해 두는 것이다.
mysqldump 명령으로 수행한다.
-- 내보내기
mysqldump [options] db_name [tables]
mysqldump [options] ---database DB1 [DB2 DB3...]
mysqldump [options] --all--database
1. 테이블 하나 내보내기
　　mysqldump -u사용자명 -p비밀번호 데이터베이스명 테이블명 > 파일명(D:/a.sql)
2. 여러 테이블 내보내기
　　mysqldump -u사용자명 -p비밀번호 데이터베이스명 테이블1 테이블2 테이블3 > 파일명(D:/a.sql)
3. 모든 테이블 내보내기
　　mysqldump -u사용자명 -p비밀번호 데이터베이스명 > 파일명(D:/a.sql)
4. 데이터베이스 하나 내보내기
　　mysqldump -u사용자명 -p비밀번호 --lock-all-tables --database 데이터베이스명 > 파일명(D:/a.sql)
-w로 WHERE 조건을 지정할 수 있다
-- 가져오기
1. mysql에 로그인한 상태에서:
　　source  백업파일
2. 로그인하지 않은 상태에서
　　mysql -u사용자명 -p비밀번호 데이터베이스명 < 백업파일
```

### 뷰

```sql
뷰란 무엇인가:
    뷰는 가상 테이블이며 그 내용은 쿼리로 정의된다. 실제 테이블과 마찬가지로 뷰도 이름이 있는 컬럼과 행 데이터를 포함한다. 그러나 뷰는 데이터베이스에 저장된 데이터 값의 집합 형태로 존재하지 않는다. 행과 컬럼 데이터는 뷰를 정의하는 쿼리가 참조하는 테이블에서 오며, 뷰를 참조할 때 동적으로 생성된다.
    뷰에는 테이블 구조 파일이 있지만 데이터 파일은 없다.
    뷰가 참조하는 기반 테이블에 대해 뷰는 필터와 비슷한 역할을 한다. 뷰를 정의하는 필터는 현재 또는 다른 데이터베이스의 하나 이상의 테이블이나 다른 뷰에서 올 수 있다. 뷰를 통한 조회에는 어떤 제한도 없고, 뷰를 통한 데이터 수정에도 제한이 거의 없다.
    뷰는 데이터베이스에 저장된 쿼리 SQL 문이며, 주로 두 가지 이유로 사용한다. 하나는 보안상의 이유로, 뷰는 일부 데이터를 숨길 수 있다. 예를 들어 사회보험기금 테이블에서 뷰로 이름과 주소만 보여 주고 사회보험번호와 급여 같은 정보는 보여 주지 않을 수 있다. 다른 하나는 복잡한 쿼리를 이해하고 사용하기 쉽게 만들 수 있기 때문이다.
-- 뷰 생성
CREATE [OR REPLACE] [ALGORITHM = {UNDEFINED | MERGE | TEMPTABLE}] VIEW view_name [(column_list)] AS select_statement
    - 뷰 이름은 유일해야 하며 테이블과 이름이 같으면 안 된다.
    - 뷰는 select 문으로 조회한 컬럼명을 사용할 수도 있고, 직접 컬럼명을 지정할 수도 있다.
    - 뷰가 실행되는 알고리즘을 ALGORITHM으로 지정할 수 있다.
    - column_list가 있으면 그 개수는 SELECT 문이 가져오는 컬럼 수와 같아야 한다
-- 구조 조회
    SHOW CREATE VIEW view_name
-- 뷰 삭제
    - 뷰를 삭제해도 데이터는 그대로 남아 있다.
    - 여러 뷰를 동시에 삭제할 수 있다.
    DROP VIEW [IF EXISTS] view_name ...
-- 뷰 구조 수정
    - 일반적으로 뷰는 수정하지 않는다. 모든 뷰 갱신이 테이블에 반영되는 것은 아니기 때문이다.
    ALTER VIEW view_name [(column_list)] AS select_statement
-- 뷰의 역할
    1. 업무 로직 단순화
    2. 클라이언트에게 실제 테이블 구조 숨기기
-- 뷰 알고리즘(ALGORITHM)
    MERGE       병합
        뷰의 쿼리 문과 외부 쿼리를 먼저 병합한 뒤 실행한다!
    TEMPTABLE   임시 테이블
        뷰를 실행한 뒤 임시 테이블을 만들고, 그 위에서 바깥 쿼리를 수행한다!
    UNDEFINED   미정의(기본값). MySQL이 알아서 알고리즘을 선택한다는 뜻이다.
```

### 트랜잭션(transaction)

```sql
트랜잭션이란 논리적으로 하나의 작업 묶음을 말하며, 이 묶음을 이루는 각 단위는 모두 성공하거나 모두 실패해야 한다.
    - 연속된 SQL의 집단 성공 또는 집단 취소를 지원한다.
    - 트랜잭션은 데이터베이스가 데이터 무결성 측면에서 제공하는 기능이다.
    - InnoDB 또는 BDB 스토리지 엔진과 자동 커밋 특성에 대한 지원을 이용해야 한다.
    - InnoDB는 트랜잭션 안전형 엔진이라고 불린다.
-- 트랜잭션 시작
    START TRANSACTION; 또는 BEGIN;
    트랜잭션을 시작한 뒤 실행되는 모든 SQL 문은 현재 트랜잭션 안의 SQL 문으로 간주된다.
-- 트랜잭션 커밋
    COMMIT;
-- 트랜잭션 롤백
    ROLLBACK;
    일부 작업에 문제가 생기면 트랜잭션 시작 전의 상태로 되돌린다.
-- 트랜잭션의 특성
    1. 원자성（Atomicity）
        트랜잭션은 더 이상 나눌 수 없는 작업 단위이며, 트랜잭션 안의 작업은 모두 일어나거나 모두 일어나지 않아야 한다.
    2. 일관성（Consistency）
        트랜잭션 전후로 데이터의 무결성이 일관되게 유지되어야 한다.
        - 트랜잭션이 시작될 때와 끝날 때 외부 데이터가 일관된다
        - 트랜잭션 전체 과정에서 작업이 연속적이다
    3. 격리성（Isolation）
        여러 사용자가 데이터베이스에 동시에 접근할 때 한 사용자의 트랜잭션이 다른 사용자의 트랜잭션에 방해받으면 안 되며, 동시에 실행되는 여러 트랜잭션의 데이터는 서로 격리되어야 한다.
    4. 지속성（Durability）
        트랜잭션이 일단 커밋되면 데이터베이스의 데이터에 대한 변경은 영구적이다.
-- 트랜잭션의 구현
    1. 트랜잭션을 지원하는 테이블 타입이어야 한다
    2. 관련된 일련의 작업을 실행하기 전에 트랜잭션을 시작한다
    3. 작업 묶음이 모두 완료되어 전부 성공하면 커밋하고, 실패가 있으면 롤백을 선택하여 트랜잭션 시작 시점의 백업 지점으로 돌아간다.
-- 트랜잭션의 원리
    InnoDB의 자동 커밋(autocommit) 특성을 이용해 구현한다.
    일반적인 MySQL은 문을 실행한 뒤 현재 데이터 커밋 작업이 다른 클라이언트에게 모두 보인다.
    반면 트랜잭션은 "자동 커밋" 메커니즘을 일시적으로 끄고, commit으로 데이터 작업을 영속화해야 한다.
-- 주의
    1. 데이터 정의 언어(DDL) 문은 롤백할 수 없다. 예를 들어 데이터베이스를 생성하거나 삭제하는 문, 테이블이나 저장 서브루틴을 생성, 삭제, 변경하는 문이 그렇다.
    2. 트랜잭션은 중첩할 수 없다
-- 세이브포인트
    SAVEPOINT 세이브포인트이름 -- 트랜잭션 세이브포인트 설정
    ROLLBACK TO SAVEPOINT 세이브포인트이름 -- 세이브포인트로 롤백
    RELEASE SAVEPOINT 세이브포인트이름 -- 세이브포인트 삭제
-- InnoDB 자동 커밋 특성 설정
    SET autocommit = 0|1;   0은 자동 커밋을 끄는 것, 1은 자동 커밋을 켜는 것을 의미한다.
    - 끄면 일반 작업의 결과도 다른 클라이언트에게 보이지 않으며, commit으로 커밋해야 데이터 작업이 영속화된다.
    - 자동 커밋을 꺼서 트랜잭션을 시작할 수도 있다. 하지만 START TRANSACTION과 다른 점은,
        SET autocommit은 서버의 설정을 영구적으로 바꾸며, 다음에 다시 이 설정을 수정할 때까지 유지된다는 것이다.(현재 연결 기준)
        반면 START TRANSACTION은 시작하기 전의 상태를 기록하며, 트랜잭션이 커밋되거나 롤백된 뒤에는 다시 트랜잭션을 시작해야 한다.(현재 트랜잭션 기준)

```

### 테이블 락

```sql
/* 테이블 락 */
테이블 잠금은 다른 클라이언트가 부적절하게 읽고 쓰는 것을 막는 용도로만 사용한다
MyISAM은 테이블 락을 지원하고, InnoDB는 행 락을 지원한다
-- 잠금
    LOCK TABLES tbl_name [AS alias]
-- 잠금 해제
    UNLOCK TABLES
```

### 트리거

```sql
/* 트리거 */ ------------------
    트리거 프로그램은 테이블과 관련된 이름 있는 데이터베이스 객체이며, 해당 테이블에서 특정 이벤트가 발생하면 활성화된다
    감시 대상: 레코드의 추가, 수정, 삭제.
-- 트리거 생성
CREATE TRIGGER trigger_name trigger_time trigger_event ON tbl_name FOR EACH ROW trigger_stmt
    매개변수:
    trigger_time은 트리거 프로그램의 동작 시간이다. before 또는 after가 될 수 있으며, 트리거 프로그램을 활성화하는 문의 이전 또는 이후에 트리거가 발동함을 나타낸다.
    trigger_event는 트리거 프로그램을 활성화하는 문의 종류를 나타낸다
        INSERT: 테이블에 새 행을 삽입할 때 트리거 프로그램을 활성화
        UPDATE: 특정 행을 변경할 때 트리거 프로그램을 활성화
        DELETE: 테이블에서 특정 행을 삭제할 때 트리거 프로그램을 활성화
    tbl_name: 감시할 테이블로, 영구 테이블이어야 하며 트리거 프로그램을 TEMPORARY 테이블이나 뷰에 연결할 수 없다.
    trigger_stmt: 트리거 프로그램이 활성화될 때 실행되는 문. 여러 문을 실행하려면 BEGIN...END 복합문 구조를 사용할 수 있다
-- 삭제
DROP TRIGGER [schema_name.]trigger_name
old와 new를 사용해 이전 데이터와 새 데이터를 대신할 수 있다
    갱신 작업에서는 갱신 전이 old, 갱신 후가 new.
    삭제 작업에서는 old만 있다.
    추가 작업에서는 new만 있다.
-- 주의
    1. 같은 트리거 동작 시간과 이벤트를 가진 주어진 테이블에는 트리거 프로그램을 두 개 둘 수 없다.
-- 문자 연결 함수
concat(str1,str2,...])
concat_ws(separator,str1,str2,...)
-- 분기문
if 조건 then
    실행문
elseif 조건 then
    실행문
else
    실행문
end if;
-- 최외곽 문장 종결자 변경
delimiter 사용자정의종결기호
    SQL문
사용자정의종결기호
delimiter ;     -- 원래의 세미콜론으로 되돌림
-- 문 블록 감싸기
begin
    문 블록
end
-- 특수한 실행
1. 레코드를 추가하기만 하면 프로그램이 트리거된다.
2. Insert into on duplicate key update 문법은 다음과 같이 트리거된다:
    중복 레코드가 없으면 before insert, after insert가 트리거된다;
    중복 레코드가 있어서 갱신하면 before insert, before update, after update가 트리거된다;
    중복 레코드가 있지만 갱신이 일어나지 않으면 before insert, before update가 트리거된다
3. Replace 문법은 레코드가 있으면 before insert, before delete, after delete, after insert가 실행된다
```

### SQL 프로그래밍

```sql
/* SQL 프로그래밍 */ ------------------
--// 지역 변수 ----------
-- 변수 선언
    declare var_name[,...] type [default value]
    이 문은 지역 변수를 선언하는 데 사용한다. 변수에 기본값을 주려면 default 절을 포함한다. 값은 표현식으로 지정할 수 있으며 상수일 필요는 없다. default 절이 없으면 초기값은 null이다.
-- 값 할당
    set과 select into 문으로 변수에 값을 할당한다.
    - 주의: 함수 안에서는 전역 변수(사용자 정의 변수)를 사용할 수 있다
--// 전역 변수 ----------
-- 정의, 값 할당
set 문으로 변수를 정의하고 값을 할당할 수 있다.
set @var = value;
select into 문으로 변수를 초기화하고 값을 할당할 수도 있다. 이 경우 select 문은 한 행만 반환해야 하지만 여러 필드일 수 있으며, 이는 여러 변수에 동시에 값을 할당한다는 뜻이다. 변수의 개수는 조회하는 컬럼 수와 같아야 한다.
할당문을 하나의 표현식으로 보고 select로 실행할 수도 있다. 이때 =가 관계 연산자로 취급되는 것을 피하기 위해 :=를 대신 사용한다.（set 문은 = 와 := 를 모두 사용할 수 있다）.
select @var:=20;
select @v1:=id, @v2=name from t1 limit 1;
select * from tbl_name where @var:=30;
select into는 테이블에서 조회한 데이터를 변수에 할당할 수 있다.
    -| select max(height) into @max_height from tb;
-- 사용자 정의 변수명
select 문에서 사용자 정의 변수가 시스템 식별자(보통 필드명)와 충돌하는 것을 피하기 위해, 사용자 정의 변수는 변수명 앞에 @를 시작 기호로 붙인다.
@var=10;
    - 변수는 정의된 후 전체 세션 기간(로그인부터 종료까지) 동안 유효하다
--// 제어 구조 ----------
-- if 문
if search_condition then
    statement_list
[elseif search_condition then
    statement_list]
...
[else
    statement_list]
end if;
-- case 문
CASE value WHEN [compare-value] THEN result
[WHEN [compare-value] THEN result ...]
[ELSE result]
END
-- while 루프
[begin_label:] while search_condition do
    statement_list
end while [end_label];
- 루프 안에서 while 루프를 중간에 종료해야 하면 레이블을 사용해야 하며, 레이블은 쌍으로 나타나야 한다.
    -- 루프 종료
        전체 루프 종료 leave
        현재 루프 종료 iterate
        종료할 레이블로 어느 루프를 종료할지 결정한다
--// 내장 함수 ----------
-- 숫자 함수
abs(x)          -- 절댓값 abs(-10.9) = 10
format(x, d)    -- 천 단위 구분 숫자 포맷 format(1234567.456, 2) = 1,234,567.46
ceil(x)         -- 올림 ceil(10.1) = 11
floor(x)        -- 내림 floor (10.1) = 10
round(x)        -- 반올림하여 정수로
mod(m, n)       -- m%n m mod n 나머지 10%3=1
pi()            -- 원주율 구하기
pow(m, n)       -- m^n
sqrt(x)         -- 제곱근
rand()          -- 난수
truncate(x, d)  -- 소수 d자리로 자르기
-- 날짜/시간 함수
now(), current_timestamp();     -- 현재 날짜 시간
current_date();                 -- 현재 날짜
current_time();                 -- 현재 시간
date('yyyy-mm-dd hh:ii:ss');    -- 날짜 부분 가져오기
time('yyyy-mm-dd hh:ii:ss');    -- 시간 부분 가져오기
date_format('yyyy-mm-dd hh:ii:ss', '%d %y %a %d %m %b %j'); -- 시간 포맷
unix_timestamp();               -- unix 타임스탬프 가져오기
from_unixtime();                -- 타임스탬프에서 시간 가져오기
-- 문자열 함수
length(string)          -- string의 길이, 바이트 단위
char_length(string)     -- string의 문자 개수
substring(str, position [,length])      -- str의 position부터 length개의 문자를 가져옴
replace(str ,search_str ,replace_str)   -- str에서 search_str을 replace_str로 교체
instr(string ,substring)    -- substring이 string에서 처음 나타나는 위치를 반환
concat(string [,...])   -- 문자열 연결
charset(str)            -- 문자열의 문자 집합을 반환
lcase(string)           -- 소문자로 변환
left(string, length)    -- string2의 왼쪽부터 length개의 문자를 가져옴
load_file(file_name)    -- 파일에서 내용 읽기
locate(substring, string [,start_position]) -- instr과 같지만 시작 위치를 지정할 수 있음
lpad(string, length, pad)   -- 문자열 길이가 length가 될 때까지 string 앞에 pad를 반복해서 붙임
ltrim(string)           -- 앞쪽 공백 제거
repeat(string, count)   -- count번 반복
rpad(string, length, pad)   --str 뒤에 pad를 채워 길이가 length가 될 때까지
rtrim(string)           -- 뒤쪽 공백 제거
strcmp(string1 ,string2)    -- 두 문자열의 크기를 문자 단위로 비교
-- 흐름 함수
case when [condition] then result [when [condition] then result ...] [else result] end   다중 분기
if(expr1,expr2,expr3)  이중 분기.
-- 집계 함수
count()
sum();
max();
min();
avg();
group_concat()
-- 기타 자주 쓰는 함수
md5();
default();
--// 저장 함수, 사용자 정의 함수 ----------
-- 생성
    CREATE FUNCTION function_name (매개변수 목록) RETURNS 반환값타입
        함수 본문
    - 함수 이름은 유효한 식별자여야 하며 기존 키워드와 충돌하면 안 된다.
    - 함수는 어떤 데이터베이스에 속해야 하며, db_name.function_name 형태로 현재 함수가 속한 데이터베이스를 지정할 수 있고, 그렇지 않으면 현재 데이터베이스에 속한다.
    - 매개변수 부분은 "매개변수명"과 "매개변수 타입"으로 구성된다. 여러 매개변수는 쉼표로 구분한다.
    - 함수 본문은 사용 가능한 여러 mysql 문, 흐름 제어, 변수 선언 등의 문으로 구성된다.
    - 여러 문은 begin...end 문 블록으로 감싸야 한다.
    - 반드시 return 반환값 문이 있어야 한다.
-- 삭제
    DROP FUNCTION [IF EXISTS] function_name;
-- 조회
    SHOW FUNCTION STATUS LIKE 'partten'
    SHOW CREATE FUNCTION function_name;
-- 수정
    ALTER FUNCTION function_name 함수옵션
--// 저장 프로시저, 사용자 정의 기능 ----------
-- 정의
저장 프로시저는 코드 조각(프로시저)이며, 데이터베이스에 저장된 sql로 이루어진다.
저장 프로시저는 보통 하나의 업무 로직, 예를 들어 등록, 교대 수당, 주문 입고 등을 처리하는 데 사용된다.
반면 함수는 보통 특정 기능에 집중하며 다른 프로그램을 위해 제공되는 것으로 간주되어, 다른 문에서 함수를 호출해야만 사용할 수 있다. 저장 프로시저는 다른 곳에서 호출할 수 없고 스스로 실행하며 call로 실행한다.
-- 생성
CREATE PROCEDURE sp_name (매개변수 목록)
    프로시저 본문
매개변수 목록: 함수의 매개변수 목록과 달리 매개변수 타입을 명시해야 한다
IN, 입력형을 나타냄
OUT, 출력형을 나타냄
INOUT, 혼합형을 나타냄
주의: 반환값이 없다.
```

### 저장 프로시저

```sql
/* 저장 프로시저 */ ------------------
저장 프로시저는 실행 가능한 코드의 집합이다. 함수에 비해 업무 로직에 더 치우쳐 있다.
호출: CALL 프로시저명
-- 주의
- 반환값이 없다.
- 단독으로만 호출할 수 있으며 다른 문 사이에 끼워 넣을 수 없다
-- 매개변수
IN|OUT|INOUT 매개변수명 데이터타입
IN      입력: 호출 과정에서 프로시저 본문 내부로 데이터를 입력하는 매개변수
OUT     출력: 호출 과정에서 프로시저 본문이 처리를 마친 결과를 클라이언트에 반환
INOUT   입출력: 입력도 출력도 가능
-- 문법
CREATE PROCEDURE 프로시저명 (매개변수 목록)
BEGIN
    프로시저 본문
END
```

### 사용자 및 권한 관리

```sql
/* 사용자 및 권한 관리 */ ------------------
-- root 비밀번호 재설정
1. MySQL 서비스 중지
2.  [Linux] /usr/local/mysql/bin/safe_mysqld --skip-grant-tables &
    [Windows] mysqld --skip-grant-tables
3. use mysql;
4. UPDATE `user` SET PASSWORD=PASSWORD("비밀번호") WHERE `user` = "root";
5. FLUSH PRIVILEGES;
사용자 정보 테이블: mysql.user
-- 권한 새로 고침
FLUSH PRIVILEGES;
-- 사용자 추가
CREATE USER 사용자명 IDENTIFIED BY [PASSWORD] 비밀번호(문자열)
    - mysql 데이터베이스에 대한 전역 CREATE USER 권한 또는 INSERT 권한이 있어야 한다.
    - 사용자만 생성할 수 있고 권한은 부여할 수 없다.
    - 사용자명은 따옴표에 주의: 예: 'user_name'@'192.168.1.1'
    - 비밀번호도 따옴표가 필요하며, 숫자로만 된 비밀번호도 따옴표를 붙여야 한다
    - 평문으로 비밀번호를 지정하려면 PASSWORD 키워드를 생략해야 한다. 비밀번호를 PASSWORD() 함수가 반환한 해시 값으로 지정하려면 PASSWORD 키워드를 포함해야 한다
-- 사용자 이름 변경
RENAME USER old_user TO new_user
-- 비밀번호 설정
SET PASSWORD = PASSWORD('비밀번호')  -- 현재 사용자의 비밀번호 설정
SET PASSWORD FOR 사용자명 = PASSWORD('비밀번호') -- 지정한 사용자의 비밀번호 설정
-- 사용자 삭제
DROP USER 사용자명
-- 권한 부여/사용자 추가
GRANT 권한목록 ON 테이블명 TO 사용자명 [IDENTIFIED BY [PASSWORD] 'password']
    - all privileges는 모든 권한을 의미
    - *.* 는 모든 데이터베이스의 모든 테이블을 의미
    - 데이터베이스명.테이블명은 특정 데이터베이스 아래의 특정 테이블을 의미
    GRANT ALL PRIVILEGES ON `pms`.* TO 'pms'@'%' IDENTIFIED BY 'pms0817';
-- 권한 조회
SHOW GRANTS FOR 사용자명
    -- 현재 사용자의 권한 조회
    SHOW GRANTS; 또는 SHOW GRANTS FOR CURRENT_USER; 또는 SHOW GRANTS FOR CURRENT_USER();
-- 권한 회수
REVOKE 권한목록 ON 테이블명 FROM 사용자명
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 사용자명   -- 모든 권한 회수
-- 권한 수준
-- GRANT 또는 REVOKE를 사용하려면 GRANT OPTION 권한이 있어야 하며, 부여하거나 회수하려는 권한에 대해서도 권한을 가지고 있어야 한다.
전역 수준: 전역 권한은 주어진 서버의 모든 데이터베이스에 적용된다, mysql.user
    GRANT ALL ON *.* 와 REVOKE ALL ON *.* 는 전역 권한만 부여하고 회수한다.
데이터베이스 수준: 데이터베이스 권한은 주어진 데이터베이스의 모든 대상에 적용된다, mysql.db, mysql.host
    GRANT ALL ON db_name.* 와 REVOKE ALL ON db_name.* 는 데이터베이스 권한만 부여하고 회수한다.
테이블 수준: 테이블 권한은 주어진 테이블의 모든 컬럼에 적용된다, mysql.talbes_priv
    GRANT ALL ON db_name.tbl_name 과 REVOKE ALL ON db_name.tbl_name 은 테이블 권한만 부여하고 회수한다.
컬럼 수준: 컬럼 권한은 주어진 테이블의 단일 컬럼에 적용된다, mysql.columns_priv
    REVOKE를 사용할 때는 권한이 부여된 컬럼과 동일한 컬럼을 지정해야 한다.
-- 권한 목록
ALL [PRIVILEGES]    -- GRANT OPTION을 제외한 모든 단순 권한을 설정
ALTER   -- ALTER TABLE 사용 허용
ALTER ROUTINE   -- 저장된 서브루틴을 변경하거나 삭제
CREATE  -- CREATE TABLE 사용 허용
CREATE ROUTINE  -- 저장된 서브루틴 생성
CREATE TEMPORARY TABLES     -- CREATE TEMPORARY TABLE 사용 허용
CREATE USER     -- CREATE USER, DROP USER, RENAME USER 및 REVOKE ALL PRIVILEGES 사용 허용.
CREATE VIEW     -- CREATE VIEW 사용 허용
DELETE  -- DELETE 사용 허용
DROP    -- DROP TABLE 사용 허용
EXECUTE     -- 사용자가 저장된 서브루틴을 실행하도록 허용
FILE    -- SELECT...INTO OUTFILE 및 LOAD DATA INFILE 사용 허용
INDEX   -- CREATE INDEX 및 DROP INDEX 사용 허용
INSERT  -- INSERT 사용 허용
LOCK TABLES     -- SELECT 권한이 있는 테이블에 대해 LOCK TABLES 사용 허용
PROCESS     -- SHOW FULL PROCESSLIST 사용 허용
REFERENCES  -- 구현되지 않음
RELOAD  -- FLUSH 사용 허용
REPLICATION CLIENT  -- 사용자가 슬레이브 서버나 마스터 서버의 주소를 조회하도록 허용
REPLICATION SLAVE   -- 복제형 슬레이브 서버용(마스터 서버에서 바이너리 로그 이벤트를 읽음)
SELECT  -- SELECT 사용 허용
SHOW DATABASES  -- 모든 데이터베이스 표시
SHOW VIEW   -- SHOW CREATE VIEW 사용 허용
SHUTDOWN    -- mysqladmin shutdown 사용 허용
SUPER   -- CHANGE MASTER, KILL, PURGE MASTER LOGS 및 SET GLOBAL 문, mysqladmin debug 명령 사용 허용; max_connections에 도달했더라도 (한 번) 연결하도록 허용.
UPDATE  -- UPDATE 사용 허용
USAGE   -- "권한 없음"의 동의어
GRANT OPTION    -- 권한 부여 허용
```

### 테이블 유지 관리

```sql
/* 테이블 유지 관리 */
-- 테이블의 키 분포를 분석하고 저장
ANALYZE [LOCAL | NO_WRITE_TO_BINLOG] TABLE 테이블명 ...
-- 하나 이상의 테이블에 오류가 있는지 검사
CHECK TABLE tbl_name [, tbl_name] ... [option] ...
option = {QUICK | FAST | MEDIUM | EXTENDED | CHANGED}
-- 데이터 파일의 단편화 정리
OPTIMIZE [LOCAL | NO_WRITE_TO_BINLOG] TABLE tbl_name [, tbl_name] ...
```

### 기타

```sql
/* 기타 */ ------------------
1. 백틱(`)으로 식별자(데이터베이스명, 테이블명, 필드명, 인덱스, 별칭)를 감싸서 키워드와 이름이 겹치는 것을 피할 수 있다! 한자도 식별자로 쓸 수 있다!
2. 각 데이터베이스 디렉터리에는 현재 데이터베이스의 옵션을 저장하는 옵션 파일 db.opt가 존재한다.
3. 주석:
    한 줄 주석 # 주석 내용
    여러 줄 주석 /* 주석 내용 */
    한 줄 주석 -- 주석 내용     (표준 SQL 주석 스타일로, 이중 대시 뒤에 공백 문자(공백, TAB, 줄바꿈 등) 하나가 필요하다)
4. 패턴 와일드카드:
    _   임의의 한 문자
    %   임의의 여러 문자, 0개의 문자도 포함
    작은따옴표는 이스케이프해야 한다 \'
5. CMD 명령줄 안에서 문의 종결자는 ";", "\G", "\g"일 수 있으며 결과 표시에만 영향을 준다. 다른 곳에서는 여전히 세미콜론으로 끝낸다. delimiter로 현재 세션의 문 종결자를 바꿀 수 있다.
6. SQL은 대소문자를 구분하지 않는다
7. 기존 문 지우기: \c
```
