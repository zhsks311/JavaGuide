---
title: SQL 면접 질문 정리(5)
description: SQL 면접 질문 정리 다섯 번째 글로, IFNULL, COALESCE 함수를 포함한 NULL 값 처리 기법과 CASE WHEN을 활용한 조건 집계 및 완료율 계산을 상세히 설명합니다.
category: 데이터베이스
tag:
  - 데이터베이스 기초
  - SQL
head:
  - - meta
    - name: keywords
      content: SQL 면접 질문,NULL 값 처리,IFNULL,COALESCE,CASE WHEN,조건 집계,완료율 계산
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/sql/sql-questions-05.md

> 문제 출처: [뉴커 문제집 - SQL 심화 챌린지](https://www.nowcoder.com/exam/oj?page=1&tab=SQL%E7%AF%87&topicId=240)

난이도가 높거나 어려운 문제는 본인의 상황과 면접 필요에 따라 건너뛸지 결정하면 됩니다.

## NULL 값 처리

### 미완료 상태의 시험지가 있는 시험지의 미완료 수와 미완료율 구하기

**설명**:

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수)가 있고, 데이터는 다음과 같습니다.

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:01 | 80     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | 2021-05-02 10:30:01 | 81     |
| 3   | 1001 | 9001    | 2021-09-02 12:01:01 | (NULL)              | (NULL) |

미완료 상태의 시험지가 있는 시험지의 미완료 수 incomplete_cnt와 미완료율 incomplete_rate를 구하세요. 예시 데이터의 결과는 다음과 같이 출력됩니다.

| exam_id | incomplete_cnt | complete_rate |
| ------- | -------------- | ------------- |
| 9001    | 1              | 0.333         |

설명: 시험지 9001은 응시 기록이 3건이고, 그중 2건은 완료, 1건은 미완료입니다. 따라서 미완료 수는 1, 미완료율은 0.333입니다(소수점 셋째 자리까지 유지).

**풀이 아이디어**:

이 문제에서 주의할 점은 한쪽은 조건이 있고 다른 한쪽은 조건이 없다는 것입니다. 조건별로 따로 조회한 뒤 합치거나, select 안에서 직접 조건 판단을 하면 됩니다.

**정답**:

방법 1:

```sql
SELECT
    exam_id,
    (COUNT(*) - COUNT(submit_time)) AS incomplete_cnt,
    ROUND((COUNT(*) - COUNT(submit_time)) / COUNT(*), 3) AS incomplete_rate
FROM
    exam_record
GROUP BY
    exam_id
HAVING
    (COUNT(*) - COUNT(submit_time)) > 0;
```

`COUNT(*)`로 그룹 내 전체 레코드 수를 세고, `COUNT(submit_time)`은 `submit_time` 필드가 NULL이 아닌 레코드 수(즉 완료 수)만 셉니다. 둘을 빼면 미완료 수가 됩니다.

방법 2:

```sql
SELECT
    exam_id,
    COUNT(CASE WHEN submit_time IS NULL THEN 1 END) AS incomplete_cnt,
    ROUND(COUNT(CASE WHEN submit_time IS NULL THEN 1 END) / COUNT(*), 3) AS incomplete_rate
FROM
    exam_record
GROUP BY
    exam_id
HAVING
    COUNT(CASE WHEN submit_time IS NULL THEN 1 END) > 0;
```

`CASE` 표현식을 사용해 조건이 만족되면 `NULL`이 아닌 값(예: 1)을 반환하고, 그렇지 않으면 `NULL`을 반환합니다. 그런 다음 `COUNT` 함수로 `NULL`이 아닌 값의 개수를 셉니다.

방법 3:

```sql
SELECT
    exam_id,
    SUM(submit_time IS NULL) AS incomplete_cnt,
    ROUND(SUM(submit_time IS NULL) / COUNT(*), 3) AS incomplete_rate
FROM
    exam_record
GROUP BY
    exam_id
HAVING
    incomplete_cnt > 0;
```

`SUM` 함수로 표현식의 합을 구합니다. `submit_time`이 `NULL`이면 표현식 `(submit_time IS NULL)`의 값은 1(TRUE), 아니면 0(FALSE)입니다. 이 1과 0을 모두 더하면 미완료 개수가 됩니다.

### 0레벨 사용자의 고난도 시험지 평균 소요 시간과 평균 점수

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간)가 있고, 데이터는 다음과 같습니다.

| id  | uid  | nick_name  | achievement | level | job        | register_time       |
| --- | ---- | ---------- | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1호   | 10          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호   | 2100        | 6     | 알고리즘   | 2020-01-01 10:00:00 |

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 분류, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 배포 시간)가 있고, 데이터는 다음과 같습니다.

| id  | exam_id | tag        | difficulty | duration | release_time        |
| --- | ------- | ---------- | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL        | hard       | 60       | 2020-01-01 10:00:00 |
| 2   | 9002    | SQL        | easy       | 60       | 2020-01-01 10:00:00 |
| 3   | 9004    | 알고리즘   | medium     | 80       | 2020-01-01 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수)가 있고, 데이터는 다음과 같습니다.

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:59 | 80     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | (NULL)              | (NULL) |
| 3   | 1001 | 9002    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 87     |
| 4   | 1001 | 9001    | 2021-06-02 19:01:01 | 2021-06-02 19:32:00 | 20     |
| 5   | 1001 | 9002    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 89     |
| 6   | 1001 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 7   | 1002 | 9002    | 2021-05-05 18:01:01 | 2021-05-05 18:59:02 | 90     |

각 0레벨 사용자의 모든 고난도 시험지 응시에 대한 평균 소요 시간과 평균 점수를 출력하세요. 완료하지 않은 시험은 시험지의 최대 시험 시간과 0점으로 처리합니다. 예시 데이터의 결과는 다음과 같이 출력됩니다.

| uid  | avg_score | avg_time_took |
| ---- | --------- | ------------- |
| 1001 | 33        | 36.7          |

설명: 0레벨 사용자는 1001이고, 고난도 시험지는 9001입니다. 1001이 9001에 응시한 기록은 3건이며, 각각 소요 시간 20분, 미완료(시험지 시간 60분), 30분(31분 미만)이고 점수는 각각 80점, 미완료(0점 처리), 20점입니다. 따라서 평균 소요 시간은 110/3=36.7(소수점 첫째 자리까지 유지), 평균 점수는 33점(정수로 반올림)입니다.

**풀이 아이디어**: 이 문제는 NULL 값을 판단해야 하므로 `IF`를 쓰는 것이 가장 편합니다. 물론 `case when`도 괜찮고 큰 차이는 없습니다. 이 문제의 어려운 점은 NULL 값 처리이며, 나머지 조회 조건 등은 어렵지 않으리라 생각합니다.

**정답**:

```sql
SELECT UID,
       round(avg(new_socre)) AS avg_score,
       round(avg(time_diff), 1) AS avg_time_took
FROM
  (SELECT er.uid,
          IF (er.submit_time IS NOT NULL, TIMESTAMPDIFF(MINUTE, start_time, submit_time), ef.duration) AS time_diff,
          IF (er.submit_time IS NOT NULL,er.score,0) AS new_socre
   FROM exam_record er
   LEFT JOIN user_info uf ON er.uid = uf.uid
   LEFT JOIN examination_info ef ON er.exam_id = ef.exam_id
   WHERE uf.LEVEL = 0 AND ef.difficulty = 'hard' ) t
GROUP BY UID
ORDER BY UID
```

## 고급 조건문

### 닉네임, 업적 점수, 활동 날짜가 지정된 사용자 필터링(어려움)

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간):

| id  | uid  | nick_name    | achievement | level | job        | register_time       |
| --- | ---- | ------------ | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1호     | 1000        | 2     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호     | 1200        | 3     | 알고리즘   | 2020-01-01 10:00:00 |
| 3   | 1003 | 진격의 3호   | 2200        | 5     | 알고리즘   | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커 4호     | 2500        | 6     | 알고리즘   | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커 5호     | 3000        | 7     | C++        | 2020-01-01 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:59 | 80     |
| 3   | 1001 | 9002    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 87     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | (NULL)              | (NULL) |
| 4   | 1001 | 9001    | 2021-06-02 19:01:01 | 2021-06-02 19:32:00 | 20     |
| 6   | 1001 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 5   | 1001 | 9002    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 89     |
| 11  | 1002 | 9001    | 2020-01-01 12:01:01 | 2020-01-01 12:31:01 | 81     |
| 12  | 1002 | 9002    | 2020-02-01 12:01:01 | 2020-02-01 12:31:01 | 82     |
| 13  | 1002 | 9002    | 2020-02-02 12:11:01 | 2020-02-02 12:31:01 | 83     |
| 7   | 1002 | 9002    | 2021-05-05 18:01:01 | 2021-05-05 18:59:02 | 90     |
| 16  | 1002 | 9001    | 2021-09-06 12:01:01 | 2021-09-06 12:21:01 | 80     |
| 17  | 1002 | 9001    | 2021-09-06 12:01:01 | (NULL)              | (NULL) |
| 18  | 1002 | 9001    | 2021-09-07 12:01:01 | (NULL)              | (NULL) |
| 8   | 1003 | 9003    | 2021-02-06 12:01:01 | (NULL)              | (NULL) |
| 9   | 1003 | 9001    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 89     |
| 10  | 1004 | 9002    | 2021-08-06 12:01:01 | (NULL)              | (NULL) |
| 14  | 1005 | 9001    | 2021-02-01 11:01:01 | 2021-02-01 11:31:01 | 84     |
| 15  | 1006 | 9001    | 2021-02-01 11:01:01 | 2021-02-01 11:31:01 | 84     |

문제 연습 기록 테이블 `practice_record`(`uid` 사용자 ID, `question_id` 문제 ID, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | question_id | submit_time         | score |
| --- | ---- | ----------- | ------------------- | ----- |
| 1   | 1001 | 8001        | 2021-08-02 11:41:01 | 60    |
| 2   | 1002 | 8001        | 2021-09-02 19:30:01 | 50    |
| 3   | 1002 | 8001        | 2021-09-02 19:20:01 | 70    |
| 4   | 1002 | 8002        | 2021-09-02 19:38:01 | 70    |
| 5   | 1003 | 8002        | 2021-09-01 19:38:01 | 80    |

닉네임이 『뉴커』로 시작해 『호』로 끝나고, 업적 점수가 1200~2500 사이이며, 가장 최근 활동(문제 풀이 또는 시험지 응시)이 2021년 9월인 사용자 정보를 찾으세요.

예시 데이터의 결과는 다음과 같이 출력됩니다.

| uid  | nick_name | achievement |
| ---- | --------- | ----------- |
| 1002 | 뉴커 2호  | 1200        |

**설명**: 닉네임이 『뉴커』로 시작해 『호』로 끝나고 업적 점수가 1200~2500 사이인 사용자는 1002, 1004입니다.

1002의 가장 최근 시험지 영역 활동은 2021년 9월이고, 가장 최근 문제 영역 활동도 2021년 9월입니다. 1004의 가장 최근 시험지 영역 활동은 2021년 8월이고, 문제 영역에서는 활동이 없습니다.

따라서 최종적으로 조건을 만족하는 사용자는 1002뿐입니다.

**풀이 아이디어**:

먼저 조건에 따라 주요 쿼리문을 나열합니다.

닉네임이 『뉴커』로 시작해 『호』로 끝남: `nick_name LIKE "뉴커%호"`

업적 점수가 1200~2500 사이: `achievement BETWEEN 1200 AND 2500`

세 번째 조건은 9월로 한정되어 있으므로 그대로 쓰면 됩니다: `( date_format( record.submit_time, '%Y%m' )= 202109 OR date_format( pr.submit_time, '%Y%m' )= 202109 )`

**정답**:

```sql
SELECT DISTINCT u_info.uid,
                u_info.nick_name,
                u_info.achievement
FROM user_info u_info
LEFT JOIN exam_record record ON record.uid = u_info.uid
LEFT JOIN practice_record pr ON u_info.uid = pr.uid
WHERE u_info.nick_name LIKE "뉴커%호"
  AND u_info.achievement BETWEEN 1200
  AND 2500
  AND (date_format(record.submit_time, '%Y%m')= 202109
       OR date_format(pr.submit_time, '%Y%m')= 202109)
GROUP BY u_info.uid
```

### 닉네임 규칙과 시험지 규칙에 맞는 응시 기록 필터링(어려움)

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간):

| id  | uid  | nick_name      | achievement | level | job        | register_time       |
| --- | ---- | -------------- | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1호       | 1900        | 2     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호       | 1200        | 3     | 알고리즘   | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커 3호 ♂    | 2200        | 5     | 알고리즘   | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커 4호       | 2500        | 6     | 알고리즘   | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커 555호     | 2000        | 7     | C++        | 2020-01-01 10:00:00 |
| 6   | 1006 | 666666         | 3000        | 6     | C++        | 2020-01-01 10:00:00 |

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 분류, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 배포 시간):

| id  | exam_id | tag | difficulty | duration | release_time        |
| --- | ------- | --- | ---------- | -------- | ------------------- |
| 1   | 9001    | C++ | hard       | 60       | 2020-01-01 10:00:00 |
| 2   | 9002    | c#  | hard       | 80       | 2020-01-01 10:00:00 |
| 3   | 9003    | SQL | medium     | 70       | 2020-01-01 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:59 | 80     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | (NULL)              | (NULL) |
| 4   | 1001 | 9001    | 2021-06-02 19:01:01 | 2021-06-02 19:32:00 | 20     |
| 3   | 1001 | 9002    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 87     |
| 5   | 1001 | 9002    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 89     |
| 6   | 1001 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 11  | 1002 | 9001    | 2020-01-01 12:01:01 | 2020-01-01 12:31:01 | 81     |
| 16  | 1002 | 9001    | 2021-09-06 12:01:01 | 2021-09-06 12:21:01 | 80     |
| 17  | 1002 | 9001    | 2021-09-06 12:01:01 | (NULL)              | (NULL) |
| 18  | 1002 | 9001    | 2021-09-07 12:01:01 | (NULL)              | (NULL) |
| 7   | 1002 | 9002    | 2021-05-05 18:01:01 | 2021-05-05 18:59:02 | 90     |
| 12  | 1002 | 9002    | 2020-02-01 12:01:01 | 2020-02-01 12:31:01 | 82     |
| 13  | 1002 | 9002    | 2020-02-02 12:11:01 | 2020-02-02 12:31:01 | 83     |
| 9   | 1003 | 9001    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 89     |
| 8   | 1003 | 9003    | 2021-02-06 12:01:01 | (NULL)              | (NULL) |
| 10  | 1004 | 9002    | 2021-08-06 12:01:01 | (NULL)              | (NULL) |
| 14  | 1005 | 9001    | 2021-02-01 11:01:01 | 2021-02-01 11:31:01 | 84     |
| 15  | 1006 | 9001    | 2021-02-01 11:01:01 | 2021-09-01 11:31:01 | 84     |

닉네임이 "뉴커"+숫자만+"호"로 이루어졌거나 숫자만으로 이루어진 사용자가, 알파벳 c로 시작하는 시험지 분류(예: C, C++, c# 등)에서 완료한 시험지 ID와 평균 점수를 찾고, 사용자 ID와 평균 점수 오름차순으로 정렬하세요. 예시 데이터의 결과는 다음과 같이 출력됩니다.

| uid  | exam_id | avg_score |
| ---- | ------- | --------- |
| 1002 | 9001    | 81        |
| 1002 | 9002    | 85        |
| 1005 | 9001    | 84        |
| 1006 | 9001    | 84        |

설명: 닉네임 조건을 만족하는 사용자는 1002, 1004, 1005, 1006입니다.

c로 시작하는 시험지는 9001, 9002입니다.

위 조건을 만족하는 응시 기록 중 1002가 9001을 완료한 점수는 81, 80이므로 평균은 81입니다(80.5를 반올림해 81).

1002가 9002를 완료한 점수는 90, 82, 83이므로 평균은 85입니다.

**풀이 아이디어**:

늘 그렇듯 조건이 주어졌으니 먼저 각 조건을 써 봅니다.

닉네임이 "뉴커"+숫자만+"호"로 이루어졌거나 숫자만으로 이루어진 사용자: 저는 처음에 이렇게 썼습니다: `nick_name LIKE '뉴커%호' OR nick_name REGEXP '^[0-9]+$'`. 하지만 테이블에 "뉴커 H호"가 있어도 통과해 버립니다.

그래서 여기서는 정규식을 써야 합니다: `nick_name LIKE '^뉴커[0-9]+호'`

알파벳 c로 시작하는 시험지 분류: `e_info.tag LIKE 'c%'` 또는 `tag regexp '^c|^C'`. 첫 번째 방법도 대문자 C에 매칭됩니다.

**정답**:

```sql
SELECT UID,
       exam_id,
       ROUND(AVG(score), 0) avg_score
FROM exam_record
WHERE UID IN
    (SELECT UID
     FROM user_info
     WHERE nick_name RLIKE "^뉴커[0-9]+호 $"
       OR nick_name RLIKE "^[0-9]+$")
  AND exam_id IN
    (SELECT exam_id
     FROM examination_info
     WHERE tag RLIKE "^[cC]")
  AND score IS NOT NULL
GROUP BY UID,exam_id
ORDER BY UID,avg_score;
```

### 지정한 기록의 존재 여부에 따라 다른 결과 출력하기(어려움)

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간):

| id  | uid  | nick_name    | achievement | level | job        | register_time       |
| --- | ---- | ------------ | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1호     | 19          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호     | 1200        | 3     | 알고리즘   | 2020-01-01 10:00:00 |
| 3   | 1003 | 진격의 3호   | 22          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커 4호     | 25          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커 555호   | 2000        | 7     | C++        | 2020-01-01 10:00:00 |
| 6   | 1006 | 666666       | 3000        | 6     | C++        | 2020-01-01 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:59 | 80     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | (NULL)              | (NULL) |
| 3   | 1001 | 9002    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 87     |
| 4   | 1001 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 5   | 1001 | 9003    | 2021-09-02 12:01:01 | (NULL)              | (NULL) |
| 6   | 1001 | 9004    | 2021-09-03 12:01:01 | (NULL)              | (NULL) |
| 7   | 1002 | 9001    | 2020-01-01 12:01:01 | 2020-01-01 12:31:01 | 99     |
| 8   | 1002 | 9003    | 2020-02-01 12:01:01 | 2020-02-01 12:31:01 | 82     |
| 9   | 1002 | 9003    | 2020-02-02 12:11:01 | (NULL)              | (NULL) |
| 10  | 1002 | 9002    | 2021-05-05 18:01:01 | (NULL)              | (NULL) |
| 11  | 1002 | 9001    | 2021-09-06 12:01:01 | (NULL)              | (NULL) |
| 12  | 1003 | 9003    | 2021-02-06 12:01:01 | (NULL)              | (NULL) |
| 13  | 1003 | 9001    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 89     |

테이블의 데이터를 필터링하세요. 0레벨 사용자 중 미완료 시험지 수가 2보다 큰 사용자가 한 명이라도 있으면 각 0레벨 사용자의 시험지 미완료 수와 미완료율(소수점 셋째 자리까지 유지)을 출력하고, 그런 사용자가 없으면 응시 기록이 있는 모든 사용자의 이 두 지표를 출력합니다. 결과는 미완료율 오름차순으로 정렬합니다.

예시 데이터의 결과는 다음과 같이 출력됩니다.

| uid  | incomplete_cnt | incomplete_rate |
| ---- | -------------- | --------------- |
| 1004 | 0              | 0.000           |
| 1003 | 1              | 0.500           |
| 1001 | 4              | 0.667           |

**설명**: 0레벨 사용자는 1001, 1003, 1004이며, 이들의 응시 시험지 수와 미완료 수는 각각 6:4, 2:1, 0:0입니다.

0레벨 사용자 1001의 미완료 시험지 수가 2보다 크므로 이 세 사용자의 미완료 수와 미완료율을 출력합니다(1004는 시험지에 응시한 적이 없으므로 미완료율은 기본값 0으로 채우며, 소수점 셋째 자리까지 유지하면 0.000입니다).

결과는 미완료율 오름차순으로 정렬합니다.

참고: 1001이 '미완료 시험지 수가 2보다 크다'를 만족하지 않는다면 1001, 1002, 1003의 두 지표를 출력해야 합니다. 시험지 응시 기록 테이블에는 이 세 사용자의 응시 기록만 있기 때문입니다.

**풀이 아이디어**:

먼저 **"0레벨 사용자의 미완료 시험지 수가 2보다 크다"** 라는 조건을 만족할 수 있는 SQL을 작성합니다.

```sql
SELECT ui.uid UID
FROM user_info ui
LEFT JOIN exam_record er ON ui.uid = er.uid
WHERE ui.uid IN
    (SELECT ui.uid
     FROM user_info ui
     LEFT JOIN exam_record er ON ui.uid = er.uid
     WHERE er.submit_time IS NULL
       AND ui.LEVEL = 0 )
GROUP BY ui.uid
HAVING sum(IF(er.submit_time IS NULL, 1, 0)) > 2
```

그런 다음 두 경우의 SQL 쿼리문을 각각 작성합니다.

경우 1. 조건을 만족하는 0레벨 사용자가 있을 때 시험지 미완료율 조회

```sql
SELECT
	tmp1.uid uid,
	sum(
	IF
	( er.submit_time IS NULL AND er.start_time IS NOT NULL, 1, 0 )) incomplete_cnt,
	round(
		sum(
		IF
		( er.submit_time IS NULL AND er.start_time IS NOT NULL, 1, 0 ))/ count( tmp1.uid ),
		3
	) incomplete_rate
FROM
	(
	SELECT DISTINCT
		ui.uid
	FROM
		user_info ui
		LEFT JOIN exam_record er ON ui.uid = er.uid
	WHERE
		er.submit_time IS NULL
		AND ui.LEVEL = 0
	) tmp1
	LEFT JOIN exam_record er ON tmp1.uid = er.uid
GROUP BY
	tmp1.uid
ORDER BY
	incomplete_rate
```

경우 2. 조건을 만족하는 사용자가 없을 때 응시 기록이 있는 모든 yong 사용자의 시험지 미완료율 조회

```sql
SELECT
	ui.uid uid,
	sum( CASE WHEN er.submit_time IS NULL AND er.start_time IS NOT NULL THEN 1 ELSE 0 END ) incomplete_cnt,
	round(
		sum(
		IF
		( er.submit_time IS NULL AND er.start_time IS NOT NULL, 1, 0 ))/ count( ui.uid ),
		3
	) incomplete_rate
FROM
	user_info ui
	JOIN exam_record er ON ui.uid = er.uid
GROUP BY
	ui.uid
ORDER BY
	incomplete_rate
```

이 둘을 합치면 정답이 됩니다.

```sql
WITH host_user AS
  (SELECT ui.uid UID
   FROM user_info ui
   LEFT JOIN exam_record er ON ui.uid = er.uid
   WHERE ui.uid IN
       (SELECT ui.uid
        FROM user_info ui
        LEFT JOIN exam_record er ON ui.uid = er.uid
        WHERE er.submit_time IS NULL
          AND ui.LEVEL = 0 )
   GROUP BY ui.uid
   HAVING sum(IF (er.submit_time IS NULL, 1, 0))> 2),
     tt1 AS
  (SELECT tmp1.uid UID,
                   sum(IF (er.submit_time IS NULL
                           AND er.start_time IS NOT NULL, 1, 0)) incomplete_cnt,
                   round(sum(IF (er.submit_time IS NULL
                                 AND er.start_time IS NOT NULL, 1, 0))/ count(tmp1.uid), 3) incomplete_rate
   FROM
     (SELECT DISTINCT ui.uid
      FROM user_info ui
      LEFT JOIN exam_record er ON ui.uid = er.uid
      WHERE er.submit_time IS NULL
        AND ui.LEVEL = 0 ) tmp1
   LEFT JOIN exam_record er ON tmp1.uid = er.uid
   GROUP BY tmp1.uid
   ORDER BY incomplete_rate),
     tt2 AS
  (SELECT ui.uid UID,
                 sum(CASE
                         WHEN er.submit_time IS NULL
                              AND er.start_time IS NOT NULL THEN 1
                         ELSE 0
                     END) incomplete_cnt,
                 round(sum(IF (er.submit_time IS NULL
                               AND er.start_time IS NOT NULL, 1, 0))/ count(ui.uid), 3) incomplete_rate
   FROM user_info ui
   JOIN exam_record er ON ui.uid = er.uid
   GROUP BY ui.uid
   ORDER BY incomplete_rate)
  (SELECT tt1.*
   FROM tt1
   LEFT JOIN
     (SELECT UID
      FROM host_user) t1 ON 1 = 1
   WHERE t1.uid IS NOT NULL )
UNION ALL
  (SELECT tt2.*
   FROM tt2
   LEFT JOIN
     (SELECT UID
      FROM host_user) t2 ON 1 = 1
   WHERE t2.uid IS NULL)
```

V2 버전(위에서 개선한 것으로, 답이 짧아지고 로직이 더 강해졌습니다):

```sql
SELECT
	ui.uid,
	SUM(
	IF
	( start_time IS NOT NULL AND score IS NULL, 1, 0 )) AS incomplete_cnt,#3.시험지 미완료 수
	ROUND( AVG( IF ( start_time IS NOT NULL AND score IS NULL, 1, 0 )), 3 ) AS incomplete_rate #4.미완료율

FROM
	user_info ui
	LEFT JOIN exam_record USING ( uid )
WHERE
CASE

		WHEN (#1.0레벨 사용자 중 미완료 시험지 수가 2보다 큰 사용자가 한 명이라도 있을 때
		SELECT
			MAX( lv0_incom_cnt )
		FROM
			(
			SELECT
				SUM(
				IF
				( score IS NULL, 1, 0 )) AS lv0_incom_cnt
			FROM
				user_info
				JOIN exam_record USING ( uid )
			WHERE
				LEVEL = 0
			GROUP BY
				uid
			) table1
			)> 2 THEN
			uid IN ( #1.1각 0레벨 사용자 찾기
			SELECT uid FROM user_info WHERE LEVEL = 0 ) ELSE uid IN ( #2.그런 사용자가 없으면 응시 기록이 있는 사용자 찾기
			SELECT DISTINCT uid FROM exam_record )
		END
		GROUP BY
			ui.uid
	ORDER BY
	incomplete_rate #5.결과를 미완료율 오름차순으로 정렬
```

### 사용자 레벨별 점수 등급 비율(어려움)

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간):

| id  | uid  | nick_name      | achievement | level | job        | register_time       |
| --- | ---- | -------------- | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1호       | 19          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호       | 1200        | 3     | 알고리즘   | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커 3호 ♂    | 22          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커 4호       | 25          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커 555호     | 2000        | 7     | C++        | 2020-01-01 10:00:00 |
| 6   | 1006 | 666666         | 3000        | 6     | C++        | 2020-01-01 10:00:00 |

시험지 응시 기록 테이블 exam_record(uid 사용자 ID, exam_id 시험지 ID, start_time 응시 시작 시간, submit_time 제출 시간, score 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:59 | 80     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | (NULL)              | (NULL) |
| 3   | 1001 | 9002    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 75     |
| 4   | 1001 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:11:01 | 60     |
| 5   | 1001 | 9003    | 2021-09-02 12:01:01 | 2021-09-02 12:41:01 | 90     |
| 6   | 1001 | 9001    | 2021-06-02 19:01:01 | 2021-06-02 19:32:00 | 20     |
| 7   | 1001 | 9002    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 89     |
| 8   | 1001 | 9004    | 2021-09-03 12:01:01 | (NULL)              | (NULL) |
| 9   | 1002 | 9001    | 2020-01-01 12:01:01 | 2020-01-01 12:31:01 | 99     |
| 10  | 1002 | 9003    | 2020-02-01 12:01:01 | 2020-02-01 12:31:01 | 82     |
| 11  | 1002 | 9003    | 2020-02-02 12:11:01 | 2020-02-02 12:41:01 | 76     |

사용자의 시험지 응시 성과를 정성적으로 파악하기 위해, 시험지 점수를 경계값 [90,75,60]에 따라 우수·양호·보통·미흡 네 가지 점수 등급으로 나눕니다(경계값은 왼쪽 구간에 포함). 사용자 레벨별로 완료한 시험지에서 각 점수 등급이 차지하는 비율(소수점 셋째 자리까지 유지)을 구하세요. 시험지를 완료한 적이 없는 사용자는 출력할 필요가 없으며, 결과는 사용자 레벨 내림차순, 비율 내림차순으로 정렬합니다.

예시 데이터의 결과는 다음과 같이 출력됩니다.

| level | score_grade | ratio |
| ----- | ----------- | ----- |
| 3     | 양호        | 0.667 |
| 3     | 우수        | 0.333 |
| 0     | 양호        | 0.500 |
| 0     | 보통        | 0.167 |
| 0     | 우수        | 0.167 |
| 0     | 미흡        | 0.167 |

설명: 시험지를 완료한 적이 있는 사용자는 1001, 1002입니다. 완료한 시험지에 대응하는 사용자 레벨과 점수 등급은 다음과 같습니다.

| uid  | exam_id | score | level | score_grade |
| ---- | ------- | ----- | ----- | ----------- |
| 1001 | 9001    | 80    | 0     | 양호        |
| 1001 | 9002    | 75    | 0     | 양호        |
| 1001 | 9002    | 60    | 0     | 보통        |
| 1001 | 9003    | 90    | 0     | 우수        |
| 1001 | 9001    | 20    | 0     | 미흡        |
| 1001 | 9002    | 89    | 0     | 양호        |
| 1002 | 9001    | 99    | 3     | 우수        |
| 1002 | 9003    | 82    | 3     | 양호        |
| 1002 | 9003    | 76    | 3     | 양호        |

따라서 0레벨 사용자(1001뿐)의 점수 등급별 비율은 우수 1/6, 양호 1/6, 보통 1/6, 미흡 3/6이고, 3레벨 사용자(1002뿐)의 점수 등급별 비율은 우수 1/3, 양호 2/3입니다. 결과는 소수점 셋째 자리까지 유지합니다.

**풀이 아이디어**:

먼저 **"시험지 점수를 경계값 [90,75,60]에 따라 우수·양호·보통·미흡 네 가지 점수 등급으로 나눈다"** 라는 조건을 작성합니다. 여기서는 `case when`을 사용할 수 있습니다.

```sql
CASE
		WHEN a.score >= 90 THEN
		'우수'
		WHEN a.score < 90 AND a.score >= 75 THEN
		'양호'
		WHEN a.score < 75 AND a.score >= 60 THEN
	'보통' ELSE '미흡'
END
```

이 문제의 핵심은 바로 이 부분이고, 나머지는 조건을 이어 붙이는 일입니다.

**정답**:

```sql
SELECT a.LEVEL,
       a.score_grade,
       ROUND(a.cur_count / b.total_num, 3) AS ratio
FROM
  (SELECT b.LEVEL AS LEVEL,
          (CASE
               WHEN a.score >= 90 THEN '우수'
               WHEN a.score < 90
                    AND a.score >= 75 THEN '양호'
               WHEN a.score < 75
                    AND a.score >= 60 THEN '보통'
               ELSE '미흡'
           END) AS score_grade,
          count(1) AS cur_count
   FROM exam_record a
   LEFT JOIN user_info b ON a.uid = b.uid
   WHERE a.submit_time IS NOT NULL
   GROUP BY b.LEVEL,
            score_grade) a
LEFT JOIN
  (SELECT b.LEVEL AS LEVEL,
          count(b.LEVEL) AS total_num
   FROM exam_record a
   LEFT JOIN user_info b ON a.uid = b.uid
   WHERE a.submit_time IS NOT NULL
   GROUP BY b.LEVEL) b ON a.LEVEL = b.LEVEL
ORDER BY a.LEVEL DESC,
         ratio DESC
```

## 건수 제한 조회

### 가입 시간이 가장 빠른 세 명

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간):

| id  | uid  | nick_name      | achievement | level | job        | register_time       |
| --- | ---- | -------------- | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1호       | 19          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호       | 1200        | 3     | 알고리즘   | 2020-02-01 10:00:00 |
| 3   | 1003 | 뉴커 3호 ♂    | 22          | 0     | 알고리즘   | 2020-01-02 10:00:00 |
| 4   | 1004 | 뉴커 4호       | 25          | 0     | 알고리즘   | 2020-01-02 11:00:00 |
| 5   | 1005 | 뉴커 555호     | 4000        | 7     | C++        | 2020-01-11 10:00:00 |
| 6   | 1006 | 666666         | 3000        | 6     | C++        | 2020-11-01 10:00:00 |

이 중 가입 시간이 가장 빠른 3명을 찾으세요. 예시 데이터의 결과는 다음과 같이 출력됩니다.

| uid  | nick_name      | register_time       |
| ---- | -------------- | ------------------- |
| 1001 | 뉴커 1         | 2020-01-01 10:00:00 |
| 1003 | 뉴커 3호 ♂    | 2020-01-02 10:00:00 |
| 1004 | 뉴커 4호       | 2020-01-02 11:00:00 |

설명: 가입 시간순으로 정렬한 뒤 상위 세 명을 선택해 사용자 ID, 닉네임, 가입 시간을 출력합니다.

**정답**:

```sql
SELECT uid, nick_name, register_time
    FROM user_info
    ORDER BY register_time
    LIMIT 3
```

### 가입 당일 시험지를 완료한 사용자 명단 3페이지(어려움)

**설명**: 사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간):

| id  | uid  | nick_name      | achievement | level | job        | register_time       |
| --- | ---- | -------------- | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1         | 19          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호       | 1200        | 3     | 알고리즘   | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커 3호 ♂    | 22          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커 4호       | 25          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커 555호     | 4000        | 7     | 알고리즘   | 2020-01-11 10:00:00 |
| 6   | 1006 | 뉴커 6호       | 25          | 0     | 알고리즘   | 2020-01-02 11:00:00 |
| 7   | 1007 | 뉴커 7호       | 25          | 0     | 알고리즘   | 2020-01-02 11:00:00 |
| 8   | 1008 | 뉴커 8호       | 25          | 0     | 알고리즘   | 2020-01-02 11:00:00 |
| 9   | 1009 | 뉴커 9호       | 25          | 0     | 알고리즘   | 2020-01-02 11:00:00 |
| 10  | 1010 | 뉴커 10호      | 25          | 0     | 알고리즘   | 2020-01-02 11:00:00 |
| 11  | 1011 | 666666         | 3000        | 6     | C++        | 2020-01-02 10:00:00 |

시험지 정보 테이블 examination_info(exam_id 시험지 ID, tag 시험지 분류, difficulty 시험지 난이도, duration 시험 시간, release_time 배포 시간):

| id  | exam_id | tag        | difficulty | duration | release_time        |
| --- | ------- | ---------- | ---------- | -------- | ------------------- |
| 1   | 9001    | 알고리즘   | hard       | 60       | 2020-01-01 10:00:00 |
| 2   | 9002    | 알고리즘   | hard       | 80       | 2020-01-01 10:00:00 |
| 3   | 9003    | SQL        | medium     | 70       | 2020-01-01 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score |
| --- | ---- | ------- | ------------------- | ------------------- | ----- |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:59 | 80    |
| 2   | 1002 | 9003    | 2020-01-20 10:01:01 | 2020-01-20 10:10:01 | 81    |
| 3   | 1002 | 9002    | 2020-01-01 12:11:01 | 2020-01-01 12:31:01 | 83    |
| 4   | 1003 | 9002    | 2020-01-01 19:01:01 | 2020-01-01 19:30:01 | 75    |
| 5   | 1004 | 9002    | 2020-01-01 12:01:01 | 2020-01-01 12:11:01 | 60    |
| 6   | 1005 | 9002    | 2020-01-01 12:01:01 | 2020-01-01 12:41:01 | 90    |
| 7   | 1006 | 9001    | 2020-01-02 19:01:01 | 2020-01-02 19:32:00 | 20    |
| 8   | 1007 | 9002    | 2020-01-02 19:01:01 | 2020-01-02 19:40:01 | 89    |
| 9   | 1008 | 9003    | 2020-01-02 12:01:01 | 2020-01-02 12:20:01 | 99    |
| 10  | 1008 | 9001    | 2020-01-02 12:01:01 | 2020-01-02 12:31:01 | 98    |
| 11  | 1009 | 9002    | 2020-01-02 12:01:01 | 2020-01-02 12:31:01 | 82    |
| 12  | 1010 | 9002    | 2020-01-02 12:11:01 | 2020-01-02 12:41:01 | 76    |
| 13  | 1011 | 9001    | 2020-01-02 10:01:01 | 2020-01-02 10:31:01 | 89    |

![](https://oss.javaguide.cn/github/javaguide/database/sql/D2B491866B85826119EE3474F10D3636.png)

직무 분야가 알고리즘 엔지니어이고, 가입 당일 알고리즘 분야 시험지를 완료한 사람을 찾아, 응시한 모든 시험의 최고 점수 순으로 순위를 매기세요. 순위표가 매우 길기 때문에 페이지 단위로 보여 주며, 한 페이지에 3건씩 표시합니다. 이제 3페이지(페이지 번호는 1부터 시작)에 있는 사람들의 정보를 가져와야 합니다.

예시 데이터의 결과는 다음과 같이 출력됩니다.

| uid  | level | register_time       | max_score |
| ---- | ----- | ------------------- | --------- |
| 1010 | 0     | 2020-01-02 11:00:00 | 76        |
| 1003 | 0     | 2020-01-01 10:00:00 | 75        |
| 1004 | 0     | 2020-01-01 11:00:00 | 60        |

설명: 1011을 제외한 다른 사용자의 직무 분야는 모두 알고리즘 엔지니어입니다. 알고리즘 분야 시험지는 9001과 9002이고, 11명의 사용자가 모두 가입 당일 알고리즘 분야 시험지를 완료했습니다. 이들의 모든 시험 최고 점수를 계산할 때, 1002와 1008만 시험을 두 번 완료했고 나머지는 한 번만 완료했습니다. 1002의 두 시험 중 최고 점수는 81, 1008의 최고 점수는 99입니다.

최고 점수 순위는 다음과 같습니다.

| uid  | level | register_time       | max_score |
| ---- | ----- | ------------------- | --------- |
| 1008 | 0     | 2020-01-02 11:00:00 | 99        |
| 1005 | 7     | 2020-01-01 10:00:00 | 90        |
| 1007 | 0     | 2020-01-02 11:00:00 | 89        |
| 1002 | 3     | 2020-01-01 10:00:00 | 83        |
| 1009 | 0     | 2020-01-02 11:00:00 | 82        |
| 1001 | 0     | 2020-01-01 10:00:00 | 80        |
| 1010 | 0     | 2020-01-02 11:00:00 | 76        |
| 1003 | 0     | 2020-01-01 10:00:00 | 75        |
| 1004 | 0     | 2020-01-01 11:00:00 | 60        |
| 1006 | 0     | 2020-01-02 11:00:00 | 20        |

한 페이지에 3건이므로 3페이지는 7~9번째 항목이며, 1010, 1003, 1004의 행 레코드를 반환하면 됩니다.

**풀이 아이디어**:

1. 한 페이지에 세 건이고 3페이지에 있는 사람의 정보를 가져와야 하므로 `limit`를 사용해야 합니다.

2. 직무 분야가 알고리즘 엔지니어이고 가입 당일 알고리즘 분야 시험지를 완료한 사람의 **정보와 매 기록의 점수**를 집계합니다. 먼저 조건을 만족하는 사용자를 구한 뒤, left join으로 연결해 정보와 매 기록의 점수를 찾습니다.

**정답**:

```sql
SELECT t1.uid,
       LEVEL,
       register_time,
       max(score) AS max_score
FROM exam_record t
JOIN examination_info USING (exam_id)
JOIN user_info t1 ON t.uid = t1.uid
AND date(t.submit_time) = date(t1.register_time)
WHERE job = '알고리즘'
  AND tag = '알고리즘'
GROUP BY t1.uid,
         LEVEL,
         register_time
ORDER BY max_score DESC
LIMIT 6,3
```

## 텍스트 변환 함수

### 열이 밀려 입력된 레코드 바로잡기

**설명**: 시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 분류, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 배포 시간):

| id  | exam_id | tag                  | difficulty | duration | release_time        |
| --- | ------- | -------------------- | ---------- | -------- | ------------------- |
| 1   | 9001    | 알고리즘             | hard       | 60       | 2021-01-01 10:00:00 |
| 2   | 9002    | 알고리즘             | hard       | 80       | 2021-01-01 10:00:00 |
| 3   | 9003    | SQL                  | medium     | 70       | 2021-01-01 10:00:00 |
| 4   | 9004    | 알고리즘,medium,80   |            | 0        | 2021-01-01 10:00:00 |

문제를 입력하는 담당자가 한 번 실수로 일부 레코드의 시험 분류 tag, 난이도, 시간을 모두 tag 필드에 입력했습니다. 이렇게 잘못 입력된 레코드를 찾아 분리한 뒤 올바른 열 타입으로 출력하세요.

예시 데이터의 결과는 다음과 같이 출력됩니다.

| exam_id | tag        | difficulty | duration |
| ------- | ---------- | ---------- | -------- |
| 9004    | 알고리즘   | medium     | 80       |

**풀이 아이디어**:

먼저 이 문제에 사용할 함수를 알아봅시다.

`SUBSTRING_INDEX` 함수는 문자열에서 지정한 구분자를 기준으로 일부분을 추출하는 데 사용합니다. 세 개의 매개변수를 받습니다: 원본 문자열, 구분자, 반환할 부분의 개수.

`SUBSTRING_INDEX` 함수의 문법은 다음과 같습니다.

```sql
SUBSTRING_INDEX(str, delimiter, count)
```

- `str`: 분할할 원본 문자열.
- `delimiter`: 분할에 사용할 문자열 또는 문자.
- `count`: 반환할 부분의 개수.
  - `count`가 0보다 크면 왼쪽에서부터 `count`개의 부분(구분자 기준)을 반환합니다.
  - `count`가 0보다 작으면 오른쪽에서부터 `count`개의 부분(구분자 기준)을 반환합니다. 즉 오른쪽에서 왼쪽으로 셉니다.

다음은 `SUBSTRING_INDEX` 함수의 사용법을 보여 주는 몇 가지 예시입니다.

1. 문자열에서 첫 번째 부분 추출:

   ```sql
   SELECT SUBSTRING_INDEX('apple,banana,cherry', ',', 1);
   -- 출력 결과: 'apple'
   ```

2. 문자열에서 마지막 부분 추출:

   ```sql
   SELECT SUBSTRING_INDEX('apple,banana,cherry', ',', -1);
   -- 출력 결과: 'cherry'
   ```

3. 문자열에서 앞의 두 부분 추출:

   ```sql
   SELECT SUBSTRING_INDEX('apple,banana,cherry', ',', 2);
   -- 출력 결과: 'apple,banana'
   ```

4. 문자열에서 마지막 두 부분 추출:

   ```sql
   SELECT SUBSTRING_INDEX('apple,banana,cherry', ',', -2);
   -- 출력 결과: 'banana,cherry'
   ```

**정답**:

```sql
SELECT
	exam_id,
	substring_index( tag, ',', 1 ) tag,
	substring_index( substring_index( tag, ',', 2 ), ',',- 1 ) difficulty,
	substring_index( tag, ',',- 1 ) duration
FROM
	examination_info
WHERE
	difficulty = ''
```

### 너무 긴 닉네임 잘라내기

**설명**: 사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 업적 점수, `level` 레벨, `job` 직무 분야, `register_time` 가입 시간):

| id  | uid  | nick_name              | achievement | level | job        | register_time       |
| --- | ---- | ---------------------- | ----------- | ----- | ---------- | ------------------- |
| 1   | 1001 | 뉴커 1                 | 19          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커 2호               | 1200        | 3     | 알고리즘   | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커 3호 ♂            | 22          | 0     | 알고리즘   | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커 4호               | 25          | 0     | 알고리즘   | 2020-01-01 11:00:00 |
| 5   | 1005 | 뉴커5678901234호       | 4000        | 7     | 알고리즘   | 2020-01-11 10:00:00 |
| 6   | 1006 | 뉴커67890123456789호   | 25          | 0     | 알고리즘   | 2020-01-02 11:00:00 |

일부 사용자의 닉네임이 매우 길어 어떤 표시 화면에서는 스타일이 깨지므로, 특히 긴 닉네임은 변환해서 출력해야 합니다. 문자 수가 10보다 큰 사용자 정보를 출력하되, 문자 수가 13보다 큰 사용자는 앞 10글자만 출력하고 그 뒤에 점 세 개 『...』를 붙이세요.

예시 데이터의 결과는 다음과 같이 출력됩니다.

| uid  | nick_name            |
| ---- | -------------------- |
| 1005 | 뉴커5678901234호     |
| 1006 | 뉴커67890123...      |

설명: 문자 수가 10보다 큰 사용자는 1005와 1006이며, 길이는 각각 13, 17입니다. 따라서 1006의 닉네임은 잘라서 출력해야 합니다.

**풀이 아이디어**:

이 문제는 문자 수 계산과 관련이 있습니다. 문자열의 문자 수(즉 문자열의 길이)를 계산하려면 `LENGTH` 함수 또는 `CHAR_LENGTH` 함수를 사용할 수 있습니다. 두 함수의 차이는 멀티바이트 문자를 다루는 방식에 있습니다.

1. `LENGTH` 함수: 주어진 문자열의 바이트 수를 반환합니다. 멀티바이트 문자가 포함된 문자열에서는 각 문자가 여러 바이트로 계산됩니다.

예시:

```sql
SELECT LENGTH('안녕'); -- 출력 결과: 6, '안녕'의 각 글자(한글)는 하나당 3바이트이기 때문
```

1. `CHAR_LENGTH` 함수: 주어진 문자열의 문자 수를 반환합니다. 멀티바이트 문자가 포함된 문자열에서는 각 문자가 한 글자로 계산됩니다.

예시:

```sql
SELECT CHAR_LENGTH('안녕'); -- 출력 결과: 2, '안녕'에는 두 글자(한글 두 글자)가 있기 때문
```

**정답**:

```sql
SELECT
	uid,
CASE

		WHEN CHAR_LENGTH( nick_name ) > 13 THEN
		CONCAT( SUBSTR( nick_name, 1, 10 ), '...' ) ELSE nick_name
	END AS nick_name
FROM
	user_info
WHERE
	CHAR_LENGTH( nick_name ) > 10
GROUP BY
	uid;
```

### 대소문자가 뒤섞였을 때의 필터링 집계(어려움)

**설명**:

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 분류, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 배포 시간):

| id  | exam_id | tag        | difficulty | duration | release_time        |
| --- | ------- | ---------- | ---------- | -------- | ------------------- |
| 1   | 9001    | 알고리즘   | hard       | 60       | 2021-01-01 10:00:00 |
| 2   | 9002    | C++        | hard       | 80       | 2021-01-01 10:00:00 |
| 3   | 9003    | C++        | hard       | 80       | 2021-01-01 10:00:00 |
| 4   | 9004    | sql        | medium     | 70       | 2021-01-01 10:00:00 |
| 5   | 9005    | C++        | hard       | 80       | 2021-01-01 10:00:00 |
| 6   | 9006    | C++        | hard       | 80       | 2021-01-01 10:00:00 |
| 7   | 9007    | C++        | hard       | 80       | 2021-01-01 10:00:00 |
| 8   | 9008    | SQL        | medium     | 70       | 2021-01-01 10:00:00 |
| 9   | 9009    | SQL        | medium     | 70       | 2021-01-01 10:00:00 |
| 10  | 9010    | SQL        | medium     | 70       | 2021-01-01 10:00:00 |

시험지 응시 정보 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-01 09:01:01 | 2020-01-01 09:21:59 | 80     |
| 2   | 1002 | 9003    | 2020-01-20 10:01:01 | 2020-01-20 10:10:01 | 81     |
| 3   | 1002 | 9002    | 2020-02-01 12:11:01 | 2020-02-01 12:31:01 | 83     |
| 4   | 1003 | 9002    | 2020-03-01 19:01:01 | 2020-03-01 19:30:01 | 75     |
| 5   | 1004 | 9002    | 2020-03-01 12:01:01 | 2020-03-01 12:11:01 | 60     |
| 6   | 1005 | 9002    | 2020-03-01 12:01:01 | 2020-03-01 12:41:01 | 90     |
| 7   | 1006 | 9001    | 2020-05-02 19:01:01 | 2020-05-02 19:32:00 | 20     |
| 8   | 1007 | 9003    | 2020-01-02 19:01:01 | 2020-01-02 19:40:01 | 89     |
| 9   | 1008 | 9004    | 2020-02-02 12:01:01 | 2020-02-02 12:20:01 | 99     |
| 10  | 1008 | 9001    | 2020-02-02 12:01:01 | 2020-02-02 12:31:01 | 98     |
| 11  | 1009 | 9002    | 2020-02-02 12:01:01 | 2020-01-02 12:43:01 | 81     |
| 12  | 1010 | 9001    | 2020-01-02 12:11:01 | (NULL)              | (NULL) |
| 13  | 1010 | 9001    | 2020-02-02 12:01:01 | 2020-01-02 10:31:01 | 89     |

시험지 분류 tag에 대소문자가 뒤섞여 있을 수 있습니다. 먼저 시험지 응시 수가 3보다 작은 분류 tag를 골라, 이를 대문자로 변환했을 때 대응되는 원래 시험지 응시 수를 집계하세요.

변환 후에도 tag가 바뀌지 않았다면 그 결과는 출력하지 않습니다.

예시 데이터의 결과는 다음과 같이 출력됩니다.

| tag | answer_cnt |
| --- | ---------- |
| C++ | 6          |

설명: 응시된 적이 있는 시험지는 9001, 9002, 9003, 9004이며, 이들의 tag와 응시 횟수는 다음과 같습니다.

| exam_id | tag        | answer_cnt |
| ------- | ---------- | ---------- |
| 9001    | 알고리즘   | 4          |
| 9002    | C++        | 6          |
| 9003    | c++        | 2          |
| 9004    | sql        | 2          |

응시 횟수가 3보다 작은 tag는 c++와 sql이고, 대문자로 변환했을 때 C++만 원래 응시 수가 있으므로 c++를 대문자로 변환한 후의 응시 횟수 6을 출력합니다.

**풀이 아이디어**:

우선 이 문제는 좀 혼란스럽습니다. 9004는 예시 데이터로 조회하면 1번뿐인데 여기서는 2번으로 표시되어 있습니다.

먼저 대소문자 변환 함수를 살펴봅시다.

1.`UPPER(s)` 또는 `UCASE(s)` 함수는 문자열 s의 알파벳 문자를 모두 대문자로 변환할 수 있습니다.

2.`LOWER(s)` 또는 `LCASE(s)` 함수는 문자열 s의 알파벳 문자를 모두 소문자로 변환할 수 있습니다.

어려운 점은 같은 테이블을 연결해 서로 다른 값을 조회해야 한다는 것입니다.

**정답**:

```sql
WITH a AS
  (SELECT tag,
          COUNT(start_time) AS answer_cnt
   FROM exam_record er
   JOIN examination_info ei ON er.exam_id = ei.exam_id
   GROUP BY tag)
SELECT a.tag,
       b.answer_cnt
FROM a
INNER JOIN a AS b ON UPPER(a.tag)= b.tag #a소문자 b대문자
AND a.tag != b.tag
WHERE a.answer_cnt < 3;
```
