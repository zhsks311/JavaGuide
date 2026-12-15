---
title: SQL 면접 단골 문제 정리 (2)
description: SQL 면접 단골 문제 정리 두 번째 글입니다. INSERT, UPDATE, DELETE 등 DML 데이터 조작 문장을 자세히 설명하며, 일괄 삽입, 다른 테이블에서 가져오기, 갱신을 동반한 삽입 등 실전 기법을 다룹니다.
category: 데이터베이스
tag:
  - 데이터베이스 기초
  - SQL
head:
  - - meta
    - name: keywords
      content: SQL 면접 문제,INSERT 삽입,UPDATE 갱신,DELETE 삭제,일괄 삽입,REPLACE INTO,데이터 조작
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/sql/sql-questions-02.md

> 문제 출처: [Nowcoder - SQL 심화 챌린지](https://www.nowcoder.com/exam/oj?page=1&tab=SQL%E7%AF%87&topicId=240)

## 삽입, 삭제, 수정 작업

SQL에서 레코드를 삽입하는 방식 정리:

- **일반 삽입(전체 필드)**: `INSERT INTO table_name VALUES (value1, value2, ...)`
- **일반 삽입(필드 지정)**: `INSERT INTO table_name (column1, column2, ...) VALUES (value1, value2, ...)`
- **여러 건 한 번에 삽입**: `INSERT INTO table_name (column1, column2, ...) VALUES (value1_1, value1_2, ...), (value2_1, value2_2, ...), ...`
- **다른 테이블에서 가져오기**: `INSERT INTO table_name SELECT * FROM table_name2 [WHERE key=value]`
- **갱신을 동반한 삽입**: `REPLACE INTO table_name VALUES (value1, value2, ...)` (이 방식의 원리는 기본 키 또는 유니크 인덱스 키가 중복된 것을 감지하면 기존 레코드를 삭제한 뒤 다시 삽입하는 것입니다)

### 레코드 삽입 (1)

**설명**: Nowcoder 백엔드는 각 사용자의 시험지 응시 기록을 `exam_record` 테이블에 저장합니다. 현재 두 사용자의 응시 기록 상세 내용은 다음과 같습니다.

- 사용자 1001은 2021년 9월 1일 밤 10시 11분 12초에 시험지 9001을 풀기 시작했고, 50분 뒤에 제출하여 90점을 받았습니다.
- 사용자 1002는 2021년 9월 4일 오전 7시 1분 2초에 시험지 9002를 풀기 시작했고, 10분 뒤에 플랫폼을 나갔습니다.

시험지 응시 기록 테이블 `exam_record`는 이미 만들어져 있으며 구조는 다음과 같습니다. 한 개의 문장으로 이 두 레코드를 테이블에 삽입하세요.

| Filed       | Type       | Null | Key | Extra          | Default | Comment   |
| ----------- | ---------- | ---- | --- | -------------- | ------- | --------- |
| id          | int(11)    | NO   | PRI | auto_increment | (NULL)  | 자동 증가 ID |
| uid         | int(11)    | NO   |     |                | (NULL)  | 사용자 ID |
| exam_id     | int(11)    | NO   |     |                | (NULL)  | 시험지 ID |
| start_time  | datetime   | NO   |     |                | (NULL)  | 시작 시간 |
| submit_time | datetime   | YES  |     |                | (NULL)  | 제출 시간 |
| score       | tinyint(4) | YES  |     |                | (NULL)  | 점수      |

**정답**:

```sql
// 자동 증가 기본 키가 있으므로 직접 값을 지정할 필요가 없습니다
INSERT INTO exam_record (uid, exam_id, start_time, submit_time, score) VALUES
(1001, 9001, '2021-09-01 22:11:12', '2021-09-01 23:01:12', 90),
(1002, 9002, '2021-09-04 07:01:02', NULL, NULL);
```

### 레코드 삽입 (2)

**설명**: 시험지 응시 기록 테이블 `exam_record`가 있으며 구조는 아래 표와 같습니다. 이 테이블에는 수년간의 사용자 시험지 응시 기록이 들어 있는데, 데이터가 갈수록 많아져 유지 보수가 점점 어려워지고 있습니다. 테이블 내용을 줄이고 과거 데이터를 백업해야 합니다.

`exam_record` 테이블:

| Filed       | Type       | Null | Key | Extra          | Default | Comment   |
| ----------- | ---------- | ---- | --- | -------------- | ------- | --------- |
| id          | int(11)    | NO   | PRI | auto_increment | (NULL)  | 자동 증가 ID |
| uid         | int(11)    | NO   |     |                | (NULL)  | 사용자 ID |
| exam_id     | int(11)    | NO   |     |                | (NULL)  | 시험지 ID |
| start_time  | datetime   | NO   |     |                | (NULL)  | 시작 시간 |
| submit_time | datetime   | YES  |     |                | (NULL)  | 제출 시간 |
| score       | tinyint(4) | YES  |     |                | (NULL)  | 점수      |

2021년 이전의 시험 응시 기록을 백업하기 위해 `exam_record`와 구조가 같은 새 테이블 `exam_record_before_2021`을 이미 만들어 두었습니다. 2021년 이전에 완료된 시험 응시 기록을 이 테이블로 옮기세요.

**정답**:

```sql
INSERT INTO exam_record_before_2021 (uid, exam_id, start_time, submit_time, score)
SELECT uid,exam_id,start_time,submit_time,score
FROM exam_record
WHERE YEAR(submit_time) < 2021;
```

### 레코드 삽입 (3)

**설명**: ID가 9003이고 소요 시간이 1시간 30분인 고난도 SQL 시험지가 있습니다. 발행 시간을 2021-01-01 00:00:00으로 하여 시험 정보 테이블 `examination_info`에 삽입하세요. 해당 ID의 시험지가 이미 존재하든 존재하지 않든 반드시 삽입에 성공해야 합니다. 삽입을 시도해 보세요.

시험 정보 테이블 `examination_info`:

| Filed        | Type        | Null | Key | Extra          | Default | Comment        |
| ------------ | ----------- | ---- | --- | -------------- | ------- | -------------- |
| id           | int(11)     | NO   | PRI | auto_increment | (NULL)  | 자동 증가 ID   |
| exam_id      | int(11)     | NO   | UNI |                | (NULL)  | 시험지 ID      |
| tag          | varchar(32) | YES  |     |                | (NULL)  | 분류 태그      |
| difficulty   | varchar(8)  | YES  |     |                | (NULL)  | 난이도         |
| duration     | int(11)     | NO   |     |                | (NULL)  | 소요 시간(분)  |
| release_time | datetime    | YES  |     |                | (NULL)  | 발행 시간      |

**정답**:

```sql
REPLACE INTO examination_info VALUES
 (NULL, 9003, "SQL", "hard", 90, "2021-01-01 00:00:00");
```

### 레코드 수정 (1)

**설명**: 시험지 정보 테이블 `examination_info`가 있으며, 테이블 구조는 아래와 같습니다.

| Filed        | Type     | Null | Key | Extra          | Default | Comment      |
| ------------ | -------- | ---- | --- | -------------- | ------- | ------------ |
| id           | int(11)  | NO   | PRI | auto_increment | (NULL)  | 자동 증가 ID |
| exam_id      | int(11)  | NO   | UNI |                | (NULL)  | 시험지 ID    |
| tag          | char(32) | YES  |     |                | (NULL)  | 분류 태그    |
| difficulty   | char(8)  | YES  |     |                | (NULL)  | 난이도       |
| duration     | int(11)  | NO   |     |                | (NULL)  | 소요 시간    |
| release_time | datetime | YES  |     |                | (NULL)  | 발행 시간    |

**examination_info** 테이블에서 `tag`가 `PYTHON`인 레코드의 `tag` 필드를 모두 `Python`으로 수정하세요.

**풀이 방향**: 이 문제에는 두 가지 풀이 방법이 있습니다. 가장 먼저 떠오르는 것은 `update + where`로 조건을 지정해 바로 갱신하는 방법이고, 두 번째는 수정할 필드를 기준으로 찾아 바꾸기(치환)를 하는 방법입니다.

**정답 1**:

```sql
UPDATE examination_info SET tag = 'Python' WHERE tag='PYTHON'
```

**정답 2**:

```sql
UPDATE examination_info
SET tag = REPLACE(tag,'PYTHON','Python')

# REPLACE (대상 필드, "찾을 내용", "바꿀 내용")
```

### 레코드 수정 (2)

**설명**: 시험지 응시 기록 테이블 exam_record가 있으며, 이 테이블에는 수년간의 사용자 시험지 응시 기록이 들어 있습니다. 구조는 아래 표와 같습니다. 응시 기록 테이블 `exam_record`에서 **`submit_time`**은 완료 시간입니다(이 문장에 주목하세요).

| Filed       | Type       | Null | Key | Extra          | Default | Comment   |
| ----------- | ---------- | ---- | --- | -------------- | ------- | --------- |
| id          | int(11)    | NO   | PRI | auto_increment | (NULL)  | 자동 증가 ID |
| uid         | int(11)    | NO   |     |                | (NULL)  | 사용자 ID |
| exam_id     | int(11)    | NO   |     |                | (NULL)  | 시험지 ID |
| start_time  | datetime   | NO   |     |                | (NULL)  | 시작 시간 |
| submit_time | datetime   | YES  |     |                | (NULL)  | 제출 시간 |
| score       | tinyint(4) | YES  |     |                | (NULL)  | 점수      |

**문제 요구 사항**: `exam_record` 테이블에서 2021년 9월 1일 ==이전==에 응시를 시작한 ==미완료== 기록을 모두 강제 완료 처리로 바꾸세요. 즉, 완료 시간을 '2099-01-01 00:00:00'으로, 점수를 0으로 변경합니다.

**풀이 방향**: 문제에서 (강조된) 키워드인 `"xxx 시간"` 이전이라는 조건에 주목하세요. 곧바로 시간 비교를 떠올려야 합니다. `xxx_time < "2021-09-01 00:00:00",`처럼 직접 비교해도 되고, `date()` 함수를 사용해 비교해도 됩니다. 두 번째 조건은 `"미완료"`, 즉 완료 시간이 NULL이라는 것입니다. 문제에서 말하는 제출 시간, 곧 ----- `submit_time이 NULL`입니다.

**정답**:

```sql
UPDATE exam_record SET submit_time = '2099-01-01 00:00:00', score = 0 WHERE DATE(start_time) < "2021-09-01" AND submit_time IS null
```

### 레코드 삭제 (1)

**설명**: 시험지 응시 기록 테이블 `exam_record`가 있으며, 이 테이블에는 수년간의 사용자 시험지 응시 기록이 들어 있습니다. 구조는 아래 표와 같습니다.

응시 기록 테이블 `exam_record`: **`start_time`**은 시험 시작 시간이고 `submit_time`은 답안 제출, 즉 종료 시간입니다.

| Filed       | Type       | Null | Key | Extra          | Default | Comment   |
| ----------- | ---------- | ---- | --- | -------------- | ------- | --------- |
| id          | int(11)    | NO   | PRI | auto_increment | (NULL)  | 자동 증가 ID |
| uid         | int(11)    | NO   |     |                | (NULL)  | 사용자 ID |
| exam_id     | int(11)    | NO   |     |                | (NULL)  | 시험지 ID |
| start_time  | datetime   | NO   |     |                | (NULL)  | 시작 시간 |
| submit_time | datetime   | YES  |     |                | (NULL)  | 제출 시간 |
| score       | tinyint(4) | YES  |     |                | (NULL)  | 점수      |

**요구 사항**: `exam_record` 테이블에서 응시 시간이 정확히 5분 미만이면서 점수가 불합격(합격선은 60점)인 기록을 삭제하세요.

**풀이 방향**: 이 문제는 삭제 연습처럼 보이지만, 자세히 보면 시간 함수를 사용하는 방법을 묻는 문제입니다. 여기서 말하는 분 단위 비교에 자주 쓰는 함수는 **`TIMEDIFF`**와 **`TIMESTAMPDIFF`**이며, 둘은 사용법이 조금 다릅니다. 후자가 더 유연하지만 어느 쪽을 쓸지는 개인 취향입니다.

1. `TIMEDIFF`: 두 시간의 차이

```sql
TIMEDIFF(time1, time2)
```

두 인자 모두 필수이며, 시간 또는 날짜 시간 표현식이어야 합니다. 지정한 인자가 유효하지 않거나 NULL이면 함수는 NULL을 반환합니다.

이 문제에서는 minute 함수 안에 사용할 수 있습니다. TIMEDIFF가 계산한 값은 시간의 차이이므로, 바깥에 MINUTE 함수를 씌우면 분 단위 값이 계산됩니다.

2. `TIMESTAMPDIFF`: 두 날짜의 시간 차이를 계산

```sql
TIMESTAMPDIFF(unit,datetime_expr1,datetime_expr2)
# 인자 설명
#unit: 날짜 비교 결과로 반환되는 시간 차이의 단위이며, 자주 쓰는 값은 다음과 같습니다:
SECOND: 초
MINUTE: 분
HOUR: 시간
DAY: 일
WEEK: 주
MONTH: 월
QUARTER: 분기
YEAR: 연
# TIMESTAMPDIFF 함수는 datetime_expr2 - datetime_expr1의 결과를 반환합니다(쉽게 말해: 뒤의 값 - 앞의 값, 즉 2-1). 여기서 datetime_expr1과 datetime_expr2는 DATE 또는 DATETIME 타입 값일 수 있습니다(쉽게 말해: "2023-01-01"도 되고 "2023-01-01- 00:00:00"도 됩니다)
```

이 문제는 분 단위 비교가 필요하므로 TIMESTAMPDIFF(MINUTE, 시작 시간, 종료 시간) < 5가 됩니다.

**정답**:

```sql
DELETE FROM exam_record WHERE MINUTE (TIMEDIFF(submit_time , start_time)) < 5 AND score < 60
```

```sql
DELETE FROM exam_record WHERE TIMESTAMPDIFF(MINUTE, start_time, submit_time) < 5 AND score < 60
```

### 레코드 삭제 (2)

**설명**: 시험지 응시 기록 테이블 `exam_record`가 있으며, 이 테이블에는 수년간의 사용자 시험지 응시 기록이 들어 있습니다. 구조는 아래 표와 같습니다.

응시 기록 테이블 `exam_record`: `start_time`은 시험 시작 시간이고, `submit_time`은 답안 제출 시간, 즉 종료 시간이며 완료하지 않았다면 비어 있습니다.

| Filed       | Type       | Null | Key | Extra          | Default | Comment   |
| ----------- | ---------- | :--: | --- | -------------- | ------- | --------- |
| id          | int(11)    |  NO  | PRI | auto_increment | (NULL)  | 자동 증가 ID |
| uid         | int(11)    |  NO  |     |                | (NULL)  | 사용자 ID |
| exam_id     | int(11)    |  NO  |     |                | (NULL)  | 시험지 ID |
| start_time  | datetime   |  NO  |     |                | (NULL)  | 시작 시간 |
| submit_time | datetime   | YES  |     |                | (NULL)  | 제출 시간 |
| score       | tinyint(4) | YES  |     |                | (NULL)  | 점수      |

**요구 사항**: `exam_record` 테이블에서 응시를 완료하지 않았거나 ==또는== 응시 시간이 정확히 5분 미만인 기록 중, 응시 시작 시간이 가장 빠른 3건의 기록을 삭제하세요.

**풀이 방향**: 이 문제는 비교적 간단하지만, 문제에 주어진 정보에 주의해야 합니다. 종료 시간은 완료하지 않았다면 비어 있다는 점이 하나의 조건입니다.

또 다른 조건은 5분 미만이라는 것으로 앞 문제와 비슷하지만, 여기서는 **또는**입니다. 즉 두 조건 중 하나만 만족하면 됩니다. 그 밖에 정렬과 limit 사용법도 간단히 묻고 있습니다.

**정답**:

```sql
DELETE FROM exam_record WHERE submit_time IS null OR TIMESTAMPDIFF(MINUTE, start_time, submit_time) < 5
ORDER BY start_time
LIMIT 3
# 기본값이 asc이며, desc는 내림차순 정렬입니다
```

### 레코드 삭제 (3)

**설명**: 시험지 응시 기록 테이블 exam_record가 있으며, 이 테이블에는 수년간의 사용자 시험지 응시 기록이 들어 있습니다. 구조는 아래 표와 같습니다.

| Filed       | Type       | Null | Key | Extra          | Default | Comment   |
| ----------- | ---------- | :--: | --- | -------------- | ------- | --------- |
| id          | int(11)    |  NO  | PRI | auto_increment | (NULL)  | 자동 증가 ID |
| uid         | int(11)    |  NO  |     |                | (NULL)  | 사용자 ID |
| exam_id     | int(11)    |  NO  |     |                | (NULL)  | 시험지 ID |
| start_time  | datetime   |  NO  |     |                | (NULL)  | 시작 시간 |
| submit_time | datetime   | YES  |     |                | (NULL)  | 제출 시간 |
| score       | tinyint(4) | YES  |     |                | (NULL)  | 점수      |

**요구 사항**: `exam_record` 테이블의 모든 레코드를 삭제하고, ==자동 증가 기본 키를 초기화==하세요.

**풀이 방향**: 이 문제는 세 가지 삭제 문장의 차이를 묻는 문제입니다. 강조된 부분에 주목하세요. 기본 키를 초기화해야 합니다.

- `DROP`: 테이블을 비우고 테이블 구조까지 삭제하며, 되돌릴 수 없습니다.
- `TRUNCATE`: 테이블을 초기화하며 테이블 구조는 삭제하지 않고, 되돌릴 수 없습니다.
- `DELETE`: 데이터를 삭제하며, 되돌릴 수 있습니다.

여기서 `TRUNCATE`를 선택한 이유는 다음과 같습니다. TRUNCATE는 테이블에만 사용할 수 있고, `TRUNCATE`는 테이블의 모든 행을 비우지만 테이블 구조와 제약 조건, 인덱스 등은 그대로 유지됩니다. `TRUNCATE`는 테이블의 자동 증가 값을 초기화하며, `TRUNCATE`를 사용하면 테이블과 인덱스가 차지하던 공간이 초기 크기로 되돌아갑니다.

이 문제는 `DELETE`로도 풀 수 있지만, 삭제 후에 `ALTER`로 테이블 구조를 수정해 기본 키의 초기값을 직접 설정해야 합니다.

마찬가지로 `DROP`으로도 할 수 있습니다. 테이블 구조를 포함해 테이블 전체를 삭제한 뒤 다시 테이블을 만들면 됩니다.

**정답**:

```sql
TRUNCATE  exam_record;
```

## 테이블과 인덱스 작업

### 새 테이블 만들기

**설명**: 플랫폼에 수년간 가입한 사용자 정보가 들어 있는 사용자 정보 테이블이 있습니다. Nowcoder 플랫폼이 계속 성장하면서 사용자 수가 빠르게 늘어났고, 활동량이 많은 사용자에게 효율적으로 서비스를 제공하기 위해 일부 사용자를 별도의 새 테이블로 분리해야 합니다.

기존 사용자 정보 테이블:

| Filed         | Type        | Null | Key | Default           | Extra          | Comment      |
| ------------- | ----------- | ---- | --- | ----------------- | -------------- | ------------ |
| id            | int(11)     | NO   | PRI | (NULL)            | auto_increment | 자동 증가 ID |
| uid           | int(11)     | NO   | UNI | (NULL)            |                | 사용자 ID    |
| nick_name     | varchar(64) | YES  |     | (NULL)            |                | 닉네임       |
| achievement   | int(11)     | YES  |     | 0                 |                | 성취 점수    |
| level         | int(11)     | YES  |     | (NULL)            |                | 사용자 등급  |
| job           | varchar(32) | YES  |     | (NULL)            |                | 직무 분야    |
| register_time | datetime    | YES  |     | CURRENT_TIMESTAMP |                | 가입 시간    |

데이터 분석가로서 사용자 정보 테이블과 구조가 같은 **우수 사용자 정보 테이블 user_info_vip을 생성**하세요.

반환되어야 하는 출력은 아래 표와 같습니다. 표에 있는 모든 제약 조건과 설명을 테이블에 기록하는 CREATE TABLE 문을 작성하세요.

| Filed         | Type        | Null | Key | Default           | Extra          | Comment      |
| ------------- | ----------- | ---- | --- | ----------------- | -------------- | ------------ |
| id            | int(11)     | NO   | PRI | (NULL)            | auto_increment | 자동 증가 ID |
| uid           | int(11)     | NO   | UNI | (NULL)            |                | 사용자 ID    |
| nick_name     | varchar(64) | YES  |     | (NULL)            |                | 닉네임       |
| achievement   | int(11)     | YES  |     | 0                 |                | 성취 점수    |
| level         | int(11)     | YES  |     | (NULL)            |                | 사용자 등급  |
| job           | varchar(32) | YES  |     | (NULL)            |                | 직무 분야    |
| register_time | datetime    | YES  |     | CURRENT_TIMESTAMP |                | 가입 시간    |

**풀이 방향**: 이 문제에서 기존 테이블의 이름이 주어졌다면 바로 `create table 새 테이블 as select * from 기존 테이블;`을 사용할 수 있습니다. 하지만 이 문제에는 기존 테이블 이름이 주어지지 않았으므로 직접 만들어야 합니다. 기본값과 키를 만드는 부분만 주의하면 되며 비교적 간단합니다. (주의: Nowcoder에서 실행한다면 comment가 문제에 있는 comment와 대소문자를 포함해 완전히 같아야 통과합니다. 문자셋도 설정해야 합니다.)

정답:

```sql
CREATE TABLE IF NOT EXISTS user_info_vip(
    id INT(11) PRIMARY KEY AUTO_INCREMENT COMMENT'자동 증가 ID',
    uid INT(11) UNIQUE NOT NULL COMMENT '사용자 ID',
    nick_name VARCHAR(64) COMMENT'닉네임',
    achievement INT(11) DEFAULT 0 COMMENT '성취 점수',
    `level` INT(11) COMMENT '사용자 등급',
    job VARCHAR(32) COMMENT '직무 분야',
    register_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '가입 시간'
)CHARACTER SET UTF8
```

### 테이블 수정

**설명**: 플랫폼에 수년간 가입한 사용자 정보가 들어 있는 사용자 정보 테이블 `user_info`가 있습니다.

**사용자 정보 테이블 `user_info`:**

| Filed         | Type        | Null | Key | Default           | Extra          | Comment      |
| ------------- | ----------- | ---- | --- | ----------------- | -------------- | ------------ |
| id            | int(11)     | NO   | PRI | (NULL)            | auto_increment | 자동 증가 ID |
| uid           | int(11)     | NO   | UNI | (NULL)            |                | 사용자 ID    |
| nick_name     | varchar(64) | YES  |     | (NULL)            |                | 닉네임       |
| achievement   | int(11)     | YES  |     | 0                 |                | 성취 점수    |
| level         | int(11)     | YES  |     | (NULL)            |                | 사용자 등급  |
| job           | varchar(32) | YES  |     | (NULL)            |                | 직무 분야    |
| register_time | datetime    | YES  |     | CURRENT_TIMESTAMP |                | 가입 시간    |

**요구 사항:** 사용자 정보 테이블에서 `level` 필드 뒤에 중국어 문자 최대 15자를 저장할 수 있는 `school` 필드를 추가하세요. 또한 테이블의 `job` 컬럼 이름을 `profession`으로 바꾸고, 동시에 `varchar` 필드 길이를 10으로 변경하세요. `achievement`의 기본값은 0으로 설정합니다.

**풀이 방향**: 이 문제를 풀기 전에 ALTER 문의 기본 사용법을 알아야 합니다.

- 컬럼 추가: `ALTER TABLE 테이블명 ADD COLUMN 컬럼명 타입 【first | after 필드명】;` (first: 특정 컬럼 앞에 추가, after는 그 반대)
- 컬럼의 타입 또는 제약 조건 수정: `ALTER TABLE 테이블명 MODIFY COLUMN 컬럼명 새 타입 【새 제약 조건】;`
- 컬럼 이름 수정: `ALTER TABLE 테이블명 change COLUMN 기존 컬럼명 새 컬럼명 타입;`
- 컬럼 삭제: `ALTER TABLE 테이블명 drop COLUMN 컬럼명;`
- 테이블 이름 수정: `ALTER TABLE 테이블명 rename 【to】 새 테이블명;`
- 특정 컬럼을 첫 번째 컬럼으로 이동: `ALTER TABLE 테이블명 MODIFY COLUMN 컬럼명 타입 first;`

`COLUMN` 키워드는 사실 생략할 수 있지만, 여기서는 규범에 맞추기 위해 적었습니다.

수정할 항목이 여러 개라면 한꺼번에 쓸 수 있지만 형식에 주의해야 합니다.

**정답**:

```sql
ALTER TABLE user_info
    ADD school VARCHAR(15) AFTER level,
    CHANGE job profession VARCHAR(10),
    MODIFY achievement INT(11) DEFAULT 0;
```

### 테이블 삭제

**설명**: 시험지 응시 기록 테이블 `exam_record`가 있으며, 이 테이블에는 수년간의 사용자 시험지 응시 기록이 들어 있습니다. 보통 매년 `exam_record` 테이블의 백업 테이블 `exam_record_{YEAR}`를 만들며, `{YEAR}`는 해당 연도입니다.

데이터가 갈수록 많아져 저장 공간이 부족해졌으니, 오래전(2011년부터 2014년까지)의 백업 테이블을 모두 삭제하세요(존재하는 경우).

**풀이 방향**: 이 문제는 아주 간단하며 바로 삭제하면 됩니다. 번거롭다면 삭제할 테이블을 쉼표로 구분해 한 줄에 쓸 수도 있습니다. 여기서 "삭제할 테이블이 아주 많으면 어떻게 하나요?"라고 묻는 분이 분명 있을 것입니다. 걱정하지 마세요. 삭제할 테이블이 많다면 스크립트를 작성해서 삭제하면 됩니다.

**정답**:

```sql
DROP TABLE IF EXISTS exam_record_2011;
DROP TABLE IF EXISTS exam_record_2012;
DROP TABLE IF EXISTS exam_record_2013;
DROP TABLE IF EXISTS exam_record_2014;
```

### 인덱스 생성

**설명**: 다양한 유형의 시험지 정보가 들어 있는 시험지 정보 테이블 `examination_info`가 있습니다. 테이블을 더 편리하고 빠르게 조회하기 위해 `examination_info` 테이블에 다음 인덱스를 생성해야 합니다.

규칙은 다음과 같습니다. `duration` 컬럼에 일반 인덱스 `idx_duration`을, `exam_id` 컬럼에 유니크 인덱스 `uniq_idx_exam_id`를, `tag` 컬럼에 전문(Full-Text) 인덱스 `full_idx_tag`를 생성합니다.

문제의 의도에 따라 다음 결과가 반환되어야 합니다.

| examination_info | 0   | PRIMARY          | 1   | id       | A   | 0   |     |     |     | BTREE    |
| ---------------- | --- | ---------------- | --- | -------- | --- | --- | --- | --- | --- | -------- |
| examination_info | 0   | uniq_idx_exam_id | 1   | exam_id  | A   | 0   |     |     | YES | BTREE    |
| examination_info | 1   | idx_duration     | 1   | duration | A   | 0   |     |     |     | BTREE    |
| examination_info | 1   | full_idx_tag     | 1   | tag      |     | 0   |     |     | YES | FULLTEXT |

참고: 백엔드에서는 `SHOW INDEX FROM examination_info` 문장으로 출력 결과를 비교합니다.

**풀이 방향**: 이 문제를 풀려면 먼저 일반적인 인덱스 유형을 알아야 합니다.

- B-Tree 인덱스: B-Tree(균형 트리) 인덱스는 가장 흔하고 기본인 인덱스 유형입니다. 다양한 조회 조건에 적합하며 조건에 맞는 데이터를 빠르게 찾을 수 있습니다. B-Tree 인덱스는 일반적인 검색 작업에 적합하며 동등 조회, 범위 조회, 정렬을 지원합니다.
- 유니크 인덱스: 유니크 인덱스는 일반 B-Tree 인덱스와 비슷하지만, 인덱싱된 컬럼의 값이 유일해야 한다는 차이가 있습니다. 즉 데이터를 삽입하거나 수정할 때 MySQL이 인덱스 컬럼의 유일성을 검증합니다.
- 기본 키 인덱스: 기본 키 인덱스는 테이블의 각 행을 유일하게 식별하는 데 사용되는 특수한 유니크 인덱스입니다. 테이블에는 기본 키 인덱스가 하나만 있을 수 있으며, 데이터 접근 속도와 데이터 무결성을 높이는 데 도움이 됩니다.
- 전문(Full-Text) 인덱스: 전문 인덱스는 텍스트 데이터에서 전문 검색을 수행하는 데 사용됩니다. 단순한 동등 조회나 범위 조회뿐 아니라 텍스트 필드에서 키워드 검색을 지원합니다. 전문 검색이 필요한 애플리케이션 시나리오에 적합합니다.

```sql
-- 예시:
-- B-Tree 인덱스 추가:
	CREATE INDEX idx_name(인덱스명) ON 테이블명 (필드명);   -- idx_name은 인덱스명이며, 이하 모두 동일
-- 유니크 인덱스 생성:
	CREATE UNIQUE INDEX idx_name ON 테이블명 (필드명);
-- 기본 키 인덱스 생성:
	ALTER TABLE 테이블명 ADD PRIMARY KEY (필드명);
-- 전문 인덱스 생성
	ALTER TABLE 테이블명 ADD FULLTEXT INDEX idx_name (필드명);

-- 위 예시를 보면 create와 alter 모두 인덱스를 추가할 수 있음을 알 수 있습니다
```

이 기초 지식을 바탕으로 하면 이 문제의 정답도 자연스럽게 떠오릅니다.

**정답**:

```sql
ALTER TABLE examination_info
    ADD INDEX idx_duration(duration),
    ADD UNIQUE INDEX uniq_idx_exam_id(exam_id),
    ADD FULLTEXT INDEX full_idx_tag(tag);
```

### 인덱스 삭제

**설명**: `examination_info` 테이블의 유니크 인덱스 uniq_idx_exam_id와 전문 인덱스 full_idx_tag를 삭제하세요.

**풀이 방향**: 이 문제는 인덱스 삭제의 기본 문법을 묻습니다.

```sql
-- DROP INDEX로 인덱스 삭제
DROP INDEX idx_name ON 테이블명;

-- ALTER TABLE로 인덱스 삭제
ALTER TABLE employees DROP INDEX idx_email;
```

여기서 주의할 점은, MySQL에서는 한 번에 여러 인덱스를 삭제하는 작업을 지원하지 않는다는 것입니다. 인덱스를 삭제할 때마다 하나의 인덱스 이름만 지정할 수 있습니다.

그리고 **DROP** 명령은 신중하게 사용해야 합니다!!!

**정답**:

```sql
DROP INDEX uniq_idx_exam_id ON examination_info;
DROP INDEX full_idx_tag ON examination_info;
```
