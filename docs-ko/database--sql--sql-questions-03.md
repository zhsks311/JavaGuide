---
title: SQL 면접 단골 질문 정리 (3)
description: SQL 면접 단골 질문 정리 세 번째 편으로, 집계 함수 COUNT, SUM, AVG, MAX, MIN의 사용법과 GROUP BY 그룹화, HAVING 필터링, 절사 평균(Truncated Mean) 계산 등 심화 기법을 다룹니다.
category: 데이터베이스
tag:
  - 데이터베이스 기초
  - SQL
head:
  - - meta
    - name: keywords
      content: SQL 면접 질문,집계 함수,COUNT,SUM,AVG,MAX,MIN,GROUP BY,HAVING,절사 평균
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/sql/sql-questions-03.md

> 문제 출처: [뉴커왕(Nowcoder) 티거 - SQL 심화 챌린지](https://www.nowcoder.com/exam/oj?page=1&tab=SQL%E7%AF%87&topicId=240)

난이도가 높거나 어려운 문제는 자신의 상황과 면접 필요에 따라 건너뛸지 결정하면 됩니다.

## 집계 함수

### SQL 카테고리 고난이도 시험지 점수의 절사 평균 (난이도 높음)

**설명**: 뉴커왕의 운영 담당자가 SQL 카테고리 고난이도 시험지의 점수 현황을 확인하고 싶어 합니다.

`exam_record` 테이블에서 모든 사용자가 SQL 카테고리 고난이도 시험지를 완료하여 받은 점수의 절사 평균(최댓값 하나와 최솟값 하나를 제외한 평균)을 계산해 주세요.

예시 데이터: `examination_info` (`exam_id` 시험지 ID, tag 시험지 카테고리, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 공개 시간)

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2020-01-01 10:00:00 |
| 2   | 9002    | 알고리즘 | medium     | 80       | 2020-08-02 10:00:00 |

예시 데이터: `exam_record` (uid 사용자 ID, exam_id 시험지 ID, start_time 응시 시작 시간, submit_time 제출 시간, score 점수)

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:01 | 80     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | 2021-05-02 10:30:01 | 81     |
| 3   | 1001 | 9001    | 2021-06-02 19:01:01 | 2021-06-02 19:31:01 | 84     |
| 4   | 1001 | 9002    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 89     |
| 5   | 1001 | 9001    | 2021-09-02 12:01:01 | (NULL)              | (NULL) |
| 6   | 1001 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 7   | 1002 | 9002    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 87     |
| 8   | 1002 | 9001    | 2021-05-05 18:01:01 | 2021-05-05 18:59:02 | 90     |
| 9   | 1003 | 9001    | 2021-09-07 12:01:01 | 2021-09-07 10:31:01 | 50     |
| 10  | 1004 | 9001    | 2021-09-06 10:01:01 | (NULL)              | (NULL) |

위 입력에 대한 쿼리 결과는 다음과 같습니다:

| tag | difficulty | clip_avg_score |
| --- | ---------- | -------------- |
| SQL | hard       | 81.7           |

`examination_info` 테이블을 보면 시험지 9001이 고난이도 SQL 시험지이고, 이 시험지의 응시 점수는 [80,81,84,90,50]입니다. 최고점과 최저점을 제외하면 [80,81,84]이고, 평균은 81.6666667이며 소수점 한 자리로 반올림하면 81.7입니다.

**입력 설명:**

입력 데이터에는 유효한 점수가 최소 3개 있습니다.

**풀이 1:** 고난이도 SQL 시험지를 찾으려면 반드시 examination_info 테이블과 조인해서 고난이도 과목을 찾아야 합니다. examination_info를 보면 고난이도 SQL의 exam_id는 9001이므로, 이후 exam_id = 9001을 조건으로 조회합니다.

먼저 9001번 시험을 찾습니다. `select * from exam_record where exam_id = 9001`

그다음 최고점을 찾습니다. `select max(score) 최고점 from exam_record where exam_id = 9001`

이어서 최저점을 찾습니다. `select min(score) 최저점 from exam_record where exam_id = 9001`

조회된 점수 결과 집합에서 최고점과 최저점을 제외하는 방법으로 가장 직관적으로 떠오르는 것은 NOT IN이고 NOT EXISTS를 써도 됩니다. 여기서는 NOT IN으로 풀어 보겠습니다.

먼저 큰 골격을 작성합니다. `select tag, difficulty, round(avg(score), 1) clip_avg_score from examination_info info INNER JOIN exam_record record`

**작은 팁**: MySQL의 `ROUND()` 함수에서 `ROUND(X)`는 인자 X에 가장 가까운 정수를 반환하고, `ROUND(X,D)`는 X를 소수점 아래 D자리까지 남겨 반환하며 D번째 자리는 반올림됩니다.

이제 위의 "조각" 쿼리를 이어 붙이면 됩니다. 주의할 점은 NOT IN 안의 두 서브쿼리를 UNION ALL로 연결한다는 것입니다. union으로 max와 min의 결과 집합을 한 데 모으면 한 컬럼에 여러 행이 있는 형태가 됩니다.

**답 1:**

```sql
SELECT tag, difficulty, ROUND(AVG(score), 1) clip_avg_score
	FROM examination_info info  INNER JOIN exam_record record
		WHERE info.exam_id = record.exam_id
			AND  record.exam_id = 9001
				AND record.score NOT IN(
					SELECT MAX(score)
						FROM exam_record
							WHERE exam_id = 9001
								UNION ALL
					SELECT MIN(score)
						FROM exam_record
							WHERE exam_id = 9001
				)
```

이것이 가장 직관적이고 가장 쉽게 떠오르는 풀이이지만 개선할 여지가 있습니다. 편법으로 통과한 셈이고, 문제의 요구 사항을 엄밀히 따르려면 다음과 같이 써야 합니다.

```sql
SELECT tag,
       difficulty,
       ROUND(AVG(score), 1) clip_avg_score
FROM examination_info info
INNER JOIN exam_record record
WHERE info.exam_id = record.exam_id
  AND record.exam_id =
    (SELECT examination_info.exam_id
     FROM examination_info
     WHERE tag = 'SQL'
       AND difficulty = 'hard' )
  AND record.score NOT IN
    (SELECT MAX(score)
     FROM exam_record
     WHERE exam_id =
         (SELECT examination_info.exam_id
          FROM examination_info
          WHERE tag = 'SQL'
            AND difficulty = 'hard' )
     UNION ALL SELECT MIN(score)
     FROM exam_record
     WHERE exam_id =
         (SELECT examination_info.exam_id
          FROM examination_info
          WHERE tag = 'SQL'
            AND difficulty = 'hard' ) )
```

그런데 보시다시피 중복되는 구문이 매우 많으므로 `WITH`를 사용해 공통 부분을 추출할 수 있습니다.

**`WITH` 절 소개**:

`WITH` 절은 공통 테이블 표현식(Common Table Expression, CTE)이라고도 하며, SQL 쿼리 안에서 임시 테이블을 정의하는 방법입니다. 쿼리 안에서 이름이 붙은 임시 결과 집합을 만들고, 같은 쿼리 안에서 그 결과 집합을 참조할 수 있습니다.

기본 사용법:

```sql
WITH cte_name (column1, column2, ..., columnN) AS (
    -- 쿼리 본문
    SELECT ...
    FROM ...
    WHERE ...
)
-- 메인 쿼리
SELECT ...
FROM cte_name
WHERE ...
```

`WITH` 절은 다음 부분으로 구성됩니다.

- `cte_name`: 임시 테이블에 붙이는 이름으로, 메인 쿼리에서 참조할 수 있습니다.
- `(column1, column2, ..., columnN)`: 선택 사항이며, 임시 테이블의 컬럼 이름을 지정합니다.
- `AS`: 필수이며, 임시 테이블 정의의 시작을 나타냅니다.
- `CTE 쿼리 본문`: 임시 테이블에 담길 데이터를 정의하는 실제 쿼리문입니다.

`WITH` 절의 주요 용도 중 하나는 쿼리의 가독성과 유지보수성을 높이는 것이며, 특히 중첩 서브쿼리가 여러 개 있거나 같은 쿼리 로직을 반복해서 사용해야 할 때 유용합니다. 이런 로직을 이름 붙은 임시 테이블에 넣어 두면 쿼리를 더 명확하게 구성하고 중복 코드를 없앨 수 있습니다.

또한 `WITH` 절은 복잡한 쿼리에서 재귀 쿼리도 구현할 수 있습니다. 재귀 쿼리를 사용하면 하나의 쿼리에서 같은 테이블에 대해 여러 번 반복 처리를 수행하며 결과 집합을 점진적으로 만들어 갈 수 있습니다. 계층 구조 데이터, 조직도, 트리 구조 등을 다루는 상황에서 매우 유용합니다.

**작은 디테일**: MySQL 5.7 및 그 이전 버전은 `WITH` 절에서 별칭을 직접 사용하는 것을 지원하지 않습니다.

다음은 개선한 답입니다.

```sql
WITH t1 AS
  (SELECT record.*,
          info.tag,
          info.difficulty
   FROM exam_record record
   INNER JOIN examination_info info ON record.exam_id = info.exam_id
   WHERE info.tag = "SQL"
     AND info.difficulty = "hard" )
SELECT tag,
       difficulty,
       ROUND(AVG(score), 1)
FROM t1
WHERE score NOT IN
    (SELECT max(score)
     FROM t1
     UNION SELECT min(score)
     FROM t1)
```

**풀이 2:**

- SQL 고난이도 시험지 필터링: `where tag="SQL" and difficulty="hard"`
- 절사 평균 계산: `(합계 - 최댓값 - 최솟값) / (전체 개수 - 2)`:
  - `(sum(score) - max(score) - min(score)) / (count(score) - 2)`
  - 단점이 하나 있는데, 최댓값과 최솟값이 여러 개일 경우 이 방법으로는 걸러내기 어렵다는 점입니다. 다만 문제에서 ----->**`최댓값 하나와 최솟값 하나를 제외한 평균`**이라고 했으므로 여기서는 이 공식을 사용할 수 있습니다.

**답 2:**

```sql
SELECT info.tag,
       info.difficulty,
       ROUND((SUM(record.score)- MIN(record.score)- MAX(record.score)) / (COUNT(record.score)- 2), 1) AS clip_avg_score
FROM examination_info info,
     exam_record record
WHERE info.exam_id = record.exam_id
  AND info.tag = "SQL"
  AND info.difficulty = "hard";
```

### 응시 횟수 집계

시험지 응시 기록 테이블 `exam_record`에서 전체 응시 횟수 `total_pv`, 시험지 완료 응시 횟수 `complete_pv`, 완료된 시험지 수 `complete_exam_cnt`를 집계해 주세요.

예시 데이터 `exam_record` 테이블 (`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:01 | 80     |
| 2   | 1001 | 9001    | 2021-05-02 10:01:01 | 2021-05-02 10:30:01 | 81     |
| 3   | 1001 | 9001    | 2021-06-02 19:01:01 | 2021-06-02 19:31:01 | 84     |
| 4   | 1001 | 9002    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 89     |
| 5   | 1001 | 9001    | 2021-09-02 12:01:01 | (NULL)              | (NULL) |
| 6   | 1001 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 7   | 1002 | 9002    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 87     |
| 8   | 1002 | 9001    | 2021-05-05 18:01:01 | 2021-05-05 18:59:02 | 90     |
| 9   | 1003 | 9001    | 2021-09-07 12:01:01 | 2021-09-07 10:31:01 | 50     |
| 10  | 1004 | 9001    | 2021-09-06 10:01:01 | (NULL)              | (NULL) |

예시 출력:

| total_pv | complete_pv | complete_exam_cnt |
| -------- | ----------- | ----------------- |
| 10       | 7           | 2                 |

설명: 현재까지 시험지 응시 기록이 10건 있고, 완료된 응시 횟수는 7회입니다(중도 이탈한 경우는 미완료 상태이며 제출 시간과 점수가 NULL입니다). 완료된 시험지는 9001과 9002 두 개입니다.

**풀이**: 이 문제는 횟수를 집계하라는 말을 보자마자 `COUNT` 함수로 해결해야 한다는 생각이 들어야 합니다. 문제는 서로 다른 레코드를 집계하려면 어떻게 써야 하느냐인데, 서브쿼리를 사용하면 해결할 수 있습니다(이 문제는 case when으로도 풀 수 있으며, 풀이는 비슷하고 로직만 다릅니다). 문제를 풀기 전에 먼저 `COUNT`의 기본 사용법부터 알아보겠습니다.

`COUNT()` 함수의 기본 문법은 다음과 같습니다.

```sql
COUNT(expression)
```

여기서 `expression`은 컬럼 이름, 표현식, 상수 또는 와일드카드가 될 수 있습니다. 다음은 자주 쓰는 사용 예시입니다.

1. 테이블의 모든 행 수 계산:

```sql
SELECT COUNT(*) FROM table_name;
```

2. 특정 컬럼에서 NULL이 아닌 값의 개수 계산:

```sql
SELECT COUNT(column_name) FROM table_name;
```

3. 조건을 만족하는 행 수 계산:

```sql
SELECT COUNT(*) FROM table_name WHERE condition;
```

4. `GROUP BY`와 함께 사용하여 그룹별 행 수 계산:

```sql
SELECT column_name, COUNT(*) FROM table_name GROUP BY column_name;
```

5. 서로 다른 컬럼 조합의 고유 조합 수 계산:

```sql
SELECT COUNT(DISTINCT column_name1, column_name2) FROM table_name;
```

`COUNT()` 함수를 사용할 때 인자를 지정하지 않거나 `COUNT(*)`를 사용하면 모든 행의 수를 계산합니다. 반면 컬럼 이름을 사용하면 해당 컬럼에서 NULL이 아닌 값의 개수만 계산합니다.

또한 `COUNT()` 함수의 결과는 정수 값입니다. 결과가 0이더라도 NULL을 반환하지 않으므로 이 점을 꼭 기억해야 합니다.

**답**:

```sql
SELECT
	count(*) total_pv,
	( SELECT count(*) FROM exam_record WHERE submit_time IS NOT NULL ) complete_pv,
	( SELECT COUNT( DISTINCT exam_id, score IS NOT NULL OR NULL ) FROM exam_record ) complete_exam_cnt
FROM
	exam_record
```

여기서는 `COUNT( DISTINCT exam_id, score IS NOT NULL OR NULL )` 구문을 특히 짚고 넘어가겠습니다. score가 null인지 판단해서 null이 아니면 참이고, null이면 null을 반환합니다. 주의할 점은 `or null`을 붙이지 않으면 null이 아닌 경우에 false, 즉 0만 반환한다는 것입니다.

`COUNT` 자체는 여러 컬럼에 대해 행 수를 셀 수 없지만, `distinct`를 추가하면 여러 컬럼이 하나의 묶음이 되어 등장하는 행 수를 셀 수 있습니다. `count distinct`는 계산할 때 null이 아닌 행만 반환한다는 점도 알아 두어야 합니다.

또한 이 문제를 통해 ------>count에 조건을 붙일 때 자주 쓰는 `count( 컬럼 조건 or null)` 패턴을 익혔습니다.

### 평균 점수 이상 중 최저 점수

**설명**: 시험지 응시 기록 테이블에서 SQL 시험지 점수가 해당 카테고리 시험지의 평균 점수 이상인 사용자의 최저 점수를 찾아 주세요.

예시 데이터 exam_record 테이블 (uid 사용자 ID, exam_id 시험지 ID, start_time 응시 시작 시간, submit_time 제출 시간, score 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2020-01-02 09:01:01 | 2020-01-02 09:21:01 | 80     |
| 2   | 1002 | 9001    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 89     |
| 3   | 1002 | 9002    | 2021-09-02 12:01:01 | (NULL)              | (NULL) |
| 4   | 1002 | 9003    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 5   | 1002 | 9001    | 2021-02-02 19:01:01 | 2021-02-02 19:30:01 | 87     |
| 6   | 1002 | 9002    | 2021-05-05 18:01:01 | 2021-05-05 18:59:02 | 90     |
| 7   | 1003 | 9002    | 2021-02-06 12:01:01 | (NULL)              | (NULL) |
| 8   | 1003 | 9003    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 86     |
| 9   | 1004 | 9003    | 2021-09-06 12:01:01 | (NULL)              | (NULL) |

`examination_info` 테이블 (`exam_id` 시험지 ID, `tag` 시험지 카테고리, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 공개 시간)

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2020-01-01 10:00:00 |
| 2   | 9002    | SQL    | easy       | 60       | 2020-02-01 10:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2020-08-02 10:00:00 |

예시 출력 데이터:

| min_score_over_avg |
| ------------------ |
| 87                 |

**설명**: 시험지 9001과 9002는 SQL 카테고리이고, 이 두 시험지의 응시 점수는 [80,89,87,90]이며 평균은 86.5입니다. 평균 이상인 최소 점수는 87입니다.

**풀이**: 이런 유형의 문제는 처음 보면 정말 복잡해 보이고 어디서부터 손대야 할지 모르겠지만, 문제를 꼼꼼히 읽고 지문의 핵심 정보를 잡아내는 법을 익혀야 합니다. 이 문제를 예로 들면, `시험지 응시 기록 테이블에서 SQL 시험지 점수가 해당 카테고리 시험지의 평균 점수 이상인 사용자의 최저 점수를 찾아 주세요.`라는 문장에서 어떤 유효한 정보를 바로 뽑아 풀이의 실마리로 삼을 수 있을까요?

첫 번째: ==SQL== 시험지 점수를 찾는다

두 번째: 해당 카테고리 시험지의 ==평균 점수==

세 번째: 해당 카테고리 시험지의 ==사용자 최저 점수==

그리고 그 사이를 이어 주는 "다리"는 ==이상==이라는 조건입니다.

조건을 분해한 뒤 단계별로 먼저 완성해 봅니다.

```sql
-- tag가 'SQL'인 점수를 찾는다   【80, 89,87,90】
-- 그다음 이 그룹의 평균 점수를 구한다
select  ROUND(AVG(score), 1) from  examination_info info INNER JOIN exam_record record
	where info.exam_id = record.exam_id
	and tag= 'SQL'
```

그다음 해당 카테고리 시험지의 최저 점수를 찾고, 결과 집합 `【80, 89,87,90】`을 평균 점수와 비교하면 최종 답을 얻을 수 있습니다.

**답**:

```sql
SELECT MIN(score) AS min_score_over_avg
FROM examination_info info
INNER JOIN exam_record record
WHERE info.exam_id = record.exam_id
  AND tag= 'SQL'
  AND score >=
    (SELECT ROUND(AVG(score), 1)
     FROM examination_info info
     INNER JOIN exam_record record
     WHERE info.exam_id = record.exam_id
       AND tag= 'SQL' )
```

사실 이런 문제는 요구 사항이 "복잡하게 꼬여" 보이지만, 차근차근 정리해서 큰 조건을 작은 조건으로 나누고 하나씩 해결한 뒤 마지막에 모든 조건을 조합하면 됩니다. **줄기를 잡고 가지를 정리한다**는 점만 기억하면 문제는 쉽게 풀립니다.

## 그룹 쿼리

### 평균 활동 일수와 월간 활성 사용자 수

**설명**: 사용자가 뉴커왕 시험지 응시 영역에서 남긴 응시 기록은 `exam_record` 테이블에 저장되며, 내용은 다음과 같습니다.

`exam_record` 테이블 (`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수)

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2021-07-02 09:01:01 | 2021-07-02 09:21:01 | 80     |
| 2   | 1002 | 9001    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 81     |
| 3   | 1002 | 9002    | 2021-09-02 12:01:01 | (NULL)              | (NULL) |
| 4   | 1002 | 9003    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 5   | 1002 | 9001    | 2021-07-02 19:01:01 | 2021-07-02 19:30:01 | 82     |
| 6   | 1002 | 9002    | 2021-07-05 18:01:01 | 2021-07-05 18:59:02 | 90     |
| 7   | 1003 | 9002    | 2021-07-06 12:01:01 | (NULL)              | (NULL) |
| 8   | 1003 | 9003    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 86     |
| 9   | 1004 | 9003    | 2021-09-06 12:01:01 | (NULL)              | (NULL) |
| 10  | 1002 | 9003    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 81     |
| 11  | 1005 | 9001    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 88     |
| 12  | 1006 | 9002    | 2021-09-02 12:11:01 | 2021-09-02 12:31:01 | 89     |
| 13  | 1007 | 9002    | 2020-09-02 12:11:01 | 2020-09-02 12:31:01 | 89     |

2021년 각 월별로 시험지 응시 영역 사용자의 평균 월간 활동 일수 `avg_active_days`와 월간 활성 사용자 수 `mau`를 계산해 주세요. 위 데이터에 대한 예시 출력은 다음과 같습니다.

| month  | avg_active_days | mau |
| ------ | --------------- | --- |
| 202107 | 1.50            | 2   |
| 202109 | 1.25            | 4   |

**설명**: 2021년 7월에는 2명이 활동했고 총 3일 활동했습니다(1001은 1일, 1002는 2일 활동). 평균 활동 일수는 1.5입니다. 2021년 9월에는 4명이 활동했고 총 5일 활동했으므로 평균 활동 일수는 1.25이며, 결과는 소수점 2자리까지 남깁니다.

참고: 여기서 활동이란 ==제출== 행위가 있는 것을 말합니다.

**풀이**: 문제를 다 읽은 뒤 먼저 강조 표시된 부분에 주목하세요. 일반적으로 일수와 월간 활성 사용자 수를 구할 때는 바로 관련 날짜 함수를 떠올려야 합니다. 이 문제도 마찬가지로 쪼개서 문제를 세분화한 뒤 해결해 봅니다. 먼저 활성 사용자 수를 구하려면 당연히 `COUNT()`를 사용해야 하는데, 여기에 함정이 하나 있습니다. 눈치채셨나요? 사용자 1002는 9월에 서로 다른 두 시험지를 풀었으므로 중복 제거에 주의해야 하며, 그렇지 않으면 집계할 때 활성 사용자 수가 틀리게 됩니다. 두 번째는 날짜 포맷 변환을 알아야 한다는 점입니다. 위 표처럼 문제에서 `202107` 형식으로 출력하라고 했으므로 `DATE_FORMAT`으로 포맷을 변환해야 합니다.

기본 사용법:

`DATE_FORMAT(date_value, format)`

- `date_value` 인자는 포맷할 날짜 또는 시간 값입니다.
- `format` 인자는 지정할 날짜 또는 시간 형식입니다(Java의 날짜 형식과 비슷합니다).

**답**:

```sql
SELECT DATE_FORMAT(submit_time, '%Y%m') MONTH,
                                        round(count(DISTINCT UID, DATE_FORMAT(submit_time, '%Y%m%d')) / count(DISTINCT UID), 2) avg_active_days,
                                        COUNT(DISTINCT UID) mau
FROM exam_record
WHERE YEAR (submit_time) = 2021
GROUP BY MONTH
```

한 가지 덧붙이면, `COUNT(DISTINCT uid, DATE_FORMAT(submit_time, '%Y%m%d'))`를 사용하면 `uid` 컬럼과 `submit_time` 컬럼을 연·월·일 형식으로 변환한 뒤의 조합 값이 몇 개인지 셀 수 있습니다.

### 월별 총 문제 풀이 수와 일평균 문제 풀이 수

**설명**: 문제 연습 기록 테이블 `practice_record`가 있고, 예시 내용은 다음과 같습니다.

| id  | uid  | question_id | submit_time         | score |
| --- | ---- | ----------- | ------------------- | ----- |
| 1   | 1001 | 8001        | 2021-08-02 11:41:01 | 60    |
| 2   | 1002 | 8001        | 2021-09-02 19:30:01 | 50    |
| 3   | 1002 | 8001        | 2021-09-02 19:20:01 | 70    |
| 4   | 1002 | 8002        | 2021-09-02 19:38:01 | 70    |
| 5   | 1003 | 8002        | 2021-08-01 19:38:01 | 80    |

이 테이블에서 2021년 각 월별 사용자의 월 총 문제 풀이 수 `month_q_cnt`와 일평균 문제 풀이 수 `avg_day_q_cnt`(월 오름차순 정렬) 및 해당 연도의 전체 현황을 집계해 주세요. 예시 데이터의 출력은 다음과 같습니다.

| submit_month | month_q_cnt | avg_day_q_cnt |
| ------------ | ----------- | ------------- |
| 202108       | 2           | 0.065         |
| 202109       | 3           | 0.100         |
| 2021 합계    | 5           | 0.161         |

**설명**: 2021년 8월에는 문제 풀이 기록이 총 2건이므로 일평균 문제 풀이 수는 2/31=0.065(소수점 3자리까지)입니다. 2021년 9월에는 문제 풀이 기록이 총 3건이므로 일평균은 3/30=0.100입니다. 2021년 전체로는 문제 풀이 기록이 총 5건입니다(연간 합계의 평균은 실질적인 의미가 없으므로 여기서는 31일로 계산하여 5/31=0.161로 합니다).

> 뉴커왕은 최신 MySQL 버전을 사용하고 있습니다. 실행 결과에서 ONLY_FULL_GROUP_BY 오류가 발생한다면, 이는 GROUP BY 집계 연산에서 SELECT에 있는 컬럼이 GROUP BY에 나타나지 않으면 해당 SQL이 유효하지 않다는 뜻입니다. 컬럼이 GROUP BY 절에 없기 때문인데, 즉 조회하는 컬럼은 반드시 group by 뒤에 나타나야 하며 그렇지 않으면 오류가 발생합니다. 또는 해당 필드가 집계 함수 안에 있어야 합니다.

**풀이:**

예시 데이터를 보면 바로 관련 함수가 떠올라야 합니다. 예를 들어 `submit_month`에는 `DATE_FORMAT`을 사용해 날짜를 포맷해야 합니다. 그런 다음 월별 문제 풀이 수를 조회합니다.

월별 문제 풀이 수

```sql
SELECT MONTH ( submit_time ), COUNT( question_id )
FROM
	practice_record
GROUP BY
	MONTH (submit_time)
```

이어서 세 번째 컬럼에는 `DAY(LAST_DAY(date_value))` 함수를 사용해 주어진 날짜가 속한 월의 일수를 구합니다.

예시 코드는 다음과 같습니다.

```sql
SELECT DAY(LAST_DAY('2023-07-08')) AS days_in_month;
-- 출력: 31

SELECT DAY(LAST_DAY('2023-02-01')) AS days_in_month;
-- 출력: 28 (윤년의 2월)

SELECT DAY(LAST_DAY(NOW())) AS days_in_current_month;
-- 출력: 31 (현재 월의 일수)
```

`LAST_DAY()` 함수로 주어진 날짜가 속한 월의 마지막 날을 구한 다음, `DAY()` 함수로 그 날짜의 일(day) 부분을 추출합니다. 이렇게 하면 지정한 월의 일수를 얻을 수 있습니다.

참고로 `LAST_DAY()` 함수는 날짜 값을 반환하고, `DAY()` 함수는 날짜 값에서 일 부분을 추출하는 데 쓰입니다.

위 분석을 마쳤다면 바로 답을 쓸 수 있습니다. 이 문제는 날짜 처리 때문에 복잡할 뿐 로직 자체는 어렵지 않습니다.

**답**:

```sql
SELECT DATE_FORMAT(submit_time, '%Y%m') submit_month,
       count(question_id) month_q_cnt,
       ROUND(COUNT(question_id) / DAY (LAST_DAY(submit_time)), 3) avg_day_q_cnt
FROM practice_record
WHERE DATE_FORMAT(submit_time, '%Y') = '2021'
GROUP BY submit_month
UNION ALL
SELECT '2021합계' AS submit_month,
       count(question_id) month_q_cnt,
       ROUND(COUNT(question_id) / 31, 3) avg_day_q_cnt
FROM practice_record
WHERE DATE_FORMAT(submit_time, '%Y') = '2021'
ORDER BY submit_month
```

예시 출력에서 마지막 행은 합계 데이터여야 하므로 여기서는 `UNION ALL`로 결과 집합에 추가합니다. 마지막에 정렬하는 것도 잊지 마세요!

### 미완료 시험지 수가 1보다 큰 유효 사용자 (난이도 높음)

**설명**: 시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수)가 있고, 예시 데이터는 다음과 같습니다.

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2021-07-02 09:01:01 | 2021-07-02 09:21:01 | 80     |
| 2   | 1002 | 9001    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 81     |
| 3   | 1002 | 9002    | 2021-09-02 12:01:01 | (NULL)              | (NULL) |
| 4   | 1002 | 9003    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 5   | 1002 | 9001    | 2021-07-02 19:01:01 | 2021-07-02 19:30:01 | 82     |
| 6   | 1002 | 9002    | 2021-07-05 18:01:01 | 2021-07-05 18:59:02 | 90     |
| 7   | 1003 | 9002    | 2021-07-06 12:01:01 | (NULL)              | (NULL) |
| 8   | 1003 | 9003    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 86     |
| 9   | 1004 | 9003    | 2021-09-06 12:01:01 | (NULL)              | (NULL) |
| 10  | 1002 | 9003    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 81     |
| 11  | 1005 | 9001    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 88     |
| 12  | 1006 | 9002    | 2021-09-02 12:11:01 | 2021-09-02 12:31:01 | 89     |
| 13  | 1007 | 9002    | 2020-09-02 12:11:01 | 2020-09-02 12:31:01 | 89     |

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 카테고리, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 공개 시간)도 있으며, 예시 데이터는 다음과 같습니다.

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2020-01-01 10:00:00 |
| 2   | 9002    | SQL    | easy       | 60       | 2020-02-01 10:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2020-08-02 10:00:00 |

2021년에 미완료 시험지 응시 수가 1보다 큰 유효 사용자(유효 사용자란 완료한 시험지 응시 수가 최소 1이고 미완료 수가 5 미만인 사용자)의 데이터를 집계해 주세요. 사용자 ID, 미완료 시험지 응시 수, 완료 시험지 응시 수, 응시한 시험지 tag 집합을 출력하고 미완료 시험지 수가 많은 순으로 정렬합니다. 예시 데이터의 출력 결과는 다음과 같습니다.

| uid  | incomplete_cnt | complete_cnt | detail                                                                      |
| ---- | -------------- | ------------ | --------------------------------------------------------------------------- |
| 1002 | 2              | 4            | 2021-09-01:알고리즘;2021-07-02:SQL;2021-09-02:SQL;2021-09-05:SQL;2021-07-05:SQL |

**설명**: 2021년 응시 기록에서 1004를 제외한 나머지 사용자는 모두 유효 사용자 정의를 만족하지만, 미완료 시험지 수가 1보다 큰 사용자는 1002뿐이므로 1002만 출력합니다. detail에는 1002가 응시한 시험지의 {날짜:tag} 집합이 들어 있으며, 날짜와 tag 사이는 **:** 로, 여러 요소 사이는 **;** 로 연결합니다.

**풀이:**

문제를 꼼꼼히 읽고 분석해 보면, 우선 뒤에서 `tag`를 출력해야 하므로 테이블을 조인해야 합니다.

2021년 데이터를 필터링합니다.

```sql
SELECT *
FROM exam_record er
LEFT JOIN examination_info ei ON er.exam_id = ei.exam_id
WHERE YEAR (er.start_time)= 2021
```

uid로 그룹화한 뒤 각 사용자에 대해 조건을 판단합니다. 문제에서는 `완료한 시험지 수가 최소 1이고, 미완료 시험지 수는 1보다 크고 5보다 작아야 한다`고 했습니다.

그렇다면 SQL을 작성할 때 조건은 `미완료 > 1 and 완료 >=1 and 미완료 < 5`가 됩니다.

마지막에 문자열 이어 붙이기가 필요하고 조합해서 이어 붙여야 하는데, 이때 `GROUP_CONCAT` 함수를 사용할 수 있습니다. 이 함수의 사용법을 간단히 소개하겠습니다.

기본 형식:

```sql
GROUP_CONCAT([DISTINCT] expr [ORDER BY {unsigned_integer | col_name | expr} [ASC | DESC] [, ...]]             [SEPARATOR sep])
```

- `expr`: 이어 붙일 컬럼 또는 표현식입니다.
- `DISTINCT`: 선택 인자로, 중복을 제거합니다. `DISTINCT`를 지정하면 같은 값은 한 번만 나타납니다.
- `ORDER BY`: 선택 인자로, 이어 붙일 값을 정렬합니다. 오름차순(`ASC`) 또는 내림차순(`DESC`)을 선택할 수 있습니다.
- `SEPARATOR sep`: 선택 인자로, 이어 붙인 값의 구분자를 설정합니다. (이 문제에서는 이 인자로 ; 기호를 지정해야 합니다)

`GROUP_CONCAT()` 함수는 주로 `GROUP BY` 절에서 사용되며, 한 그룹의 행 값을 하나의 문자열로 이어 붙여 집계된 형태로 결과 집합에 반환합니다.

**답**:

```sql
SELECT a.uid,
       SUM(CASE
               WHEN a.submit_time IS NULL THEN 1
           END) AS incomplete_cnt,
       SUM(CASE
               WHEN a.submit_time IS NOT NULL THEN 1
           END) AS complete_cnt,
       GROUP_CONCAT(DISTINCT CONCAT(DATE_FORMAT(a.start_time, '%Y-%m-%d'), ':', b.tag)
                    ORDER BY start_time SEPARATOR ";") AS detail
FROM exam_record a
LEFT JOIN examination_info b ON a.exam_id = b.exam_id
WHERE YEAR (a.start_time)= 2021
GROUP BY a.uid
HAVING incomplete_cnt > 1
AND complete_cnt >= 1
AND incomplete_cnt < 5
ORDER BY incomplete_cnt DESC
```

- `SUM(CASE WHEN a.submit_time IS NULL THEN 1 END)`는 각 사용자의 미완료 기록 수를 집계합니다.
- `SUM(CASE WHEN a.submit_time IS NOT NULL THEN 1 END)`는 각 사용자의 완료 기록 수를 집계합니다.
- `GROUP_CONCAT(DISTINCT CONCAT(DATE_FORMAT(a.start_time, '%Y-%m-%d'), ':', b.tag) ORDER BY a.start_time SEPARATOR ';')`는 각 사용자의 시험 날짜와 태그를 쉼표로 구분하는 형태로 하나의 문자열에 이어 붙이고, 시험 시작 시간 순으로 정렬합니다.

## 중첩 서브쿼리

### 월평균 완료 시험지 수가 3 이상인 사용자가 즐겨 응시하는 카테고리 (난이도 높음)

**설명**: 시험지 응시 기록 테이블 `exam_record`(`uid`: 사용자 ID, `exam_id`: 시험지 ID, `start_time`: 응시 시작 시간, `submit_time`: 제출 시간(제출하지 않았다면 NULL), `score`: 점수)가 있고, 예시 데이터는 다음과 같습니다.

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2021-07-02 09:01:01 | (NULL)              | (NULL) |
| 2   | 1002 | 9003    | 2021-09-01 12:01:01 | 2021-09-01 12:21:01 | 60     |
| 3   | 1002 | 9002    | 2021-09-02 12:01:01 | 2021-09-02 12:31:01 | 70     |
| 4   | 1002 | 9001    | 2021-09-05 19:01:01 | 2021-09-05 19:40:01 | 81     |
| 5   | 1002 | 9002    | 2021-07-06 12:01:01 | (NULL)              | (NULL) |
| 6   | 1003 | 9003    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 86     |
| 7   | 1003 | 9003    | 2021-09-08 12:01:01 | 2021-09-08 12:11:01 | 40     |
| 8   | 1003 | 9001    | 2021-09-08 13:01:01 | (NULL)              | (NULL) |
| 9   | 1003 | 9002    | 2021-09-08 14:01:01 | (NULL)              | (NULL) |
| 10  | 1003 | 9003    | 2021-09-08 15:01:01 | (NULL)              | (NULL) |
| 11  | 1005 | 9001    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 88     |
| 12  | 1005 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 88     |
| 13  | 1005 | 9002    | 2021-09-02 12:11:01 | 2021-09-02 12:31:01 | 89     |

시험지 정보 테이블 `examination_info`(`exam_id`: 시험지 ID, `tag`: 시험지 카테고리, `difficulty`: 시험지 난이도, `duration`: 시험 시간, `release_time`: 공개 시간)의 예시 데이터는 다음과 같습니다.

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2020-01-01 10:00:00 |
| 2   | 9002    | C++    | easy       | 60       | 2020-02-01 10:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2020-08-02 10:00:00 |

테이블에서 "해당 월 평균 완료 시험지 수"가 3 이상인 사용자들이 즐겨 응시하는 카테고리와 응시 횟수를 집계하여 횟수 내림차순으로 출력해 주세요. 예시 출력은 다음과 같습니다.

| tag    | tag_cnt |
| ------ | ------- |
| C++    | 4       |
| SQL    | 2       |
| 알고리즘 | 1       |

**설명**: 사용자 1002와 1005는 2021년 9월에 완료한 시험지 수가 모두 3이고 나머지 사용자는 모두 3 미만입니다. 그다음 사용자 1002와 1005가 응시한 시험지의 tag 분포 결과를 응시 횟수 내림차순으로 정렬하면 C++, SQL, 알고리즘 순입니다.

**풀이**: 이 문제는 서브쿼리 결합을 다루며, 핵심은 `월평균 응답 수>=3`입니다. 다만 개인적으로는 여기가 명확하게 서술되어 있지 않다고 생각하며, 9월 것을 조회하라고 곧바로 말했다면 훨씬 이해하기 쉬웠을 것입니다. 여기서는 매달 모두 >=3이어야 한다거나, 전체 응시 횟수/응시한 월 수를 뜻하는 것이 아니니 잘못 이해하지 마세요.

먼저 어떤 사용자의 월평균 응시 수가 3회 이상인지 조회합니다.

```sql
SELECT UID
FROM exam_record record
GROUP BY UID,
         MONTH (start_time)
HAVING count(submit_time) >= 3
```

이 단계를 마친 뒤 더 깊이 들어갑니다. 앞 단계를 이해했다면(즉 문제의 "월평균"에 휘둘리지 않는다면) 서브쿼리를 한 번 더 감싸서 해당 사용자들이 포함되는지 확인하고, 문제에서 요구하는 컬럼을 조회하면 됩니다. 정렬을 기억하세요!!

```sql
SELECT tag,
       count(start_time) AS tag_cnt
FROM exam_record record
INNER JOIN examination_info info ON record.exam_id = info.exam_id
WHERE UID IN
    (SELECT UID
     FROM exam_record record
     GROUP BY UID,
              MONTH (start_time)
     HAVING count(submit_time) >= 3)
GROUP BY tag
ORDER BY tag_cnt DESC
```

### 시험지 공개 당일 응시 인원과 평균 점수

**설명**: 사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 성취 값, `level` 레벨, `job` 직무 방향, `register_time` 가입 시간)가 있고, 예시 데이터는 다음과 같습니다.

| id  | uid  | nick_name   | achievement | level | job    | register_time       |
| --- | ---- | ----------- | ----------- | ----- | ------ | ------------------- |
| 1   | 1001 | 뉴커왕 1호 | 3100        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커왕 2호 | 2100        | 6     | 알고리즘 | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커왕 3호 | 1500        | 5     | 알고리즘 | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커왕 4호 | 1100        | 4     | 알고리즘 | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커왕 5호 | 1600        | 6     | C++    | 2020-01-01 10:00:00 |
| 6   | 1006 | 뉴커왕 6호 | 3000        | 6     | C++    | 2020-01-01 10:00:00 |

**설명**: 사용자 1001의 닉네임은 뉴커왕 1호, 성취 값은 3100, 사용자 레벨은 7레벨, 직무 방향은 알고리즘, 가입 시간은 2020-01-01 10:00:00입니다.

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 카테고리, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 공개 시간)의 예시 데이터는 다음과 같습니다.

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2021-09-01 06:00:00 |
| 2   | 9002    | C++    | easy       | 60       | 2020-02-01 10:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2020-08-02 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수)의 예시 데이터는 다음과 같습니다.

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2021-07-02 09:01:01 | 2021-09-01 09:41:01 | 70     |
| 2   | 1002 | 9003    | 2021-09-01 12:01:01 | 2021-09-01 12:21:01 | 60     |
| 3   | 1002 | 9002    | 2021-09-02 12:01:01 | 2021-09-02 12:31:01 | 70     |
| 4   | 1002 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | 80     |
| 5   | 1002 | 9003    | 2021-08-01 12:01:01 | 2021-08-01 12:21:01 | 60     |
| 6   | 1002 | 9002    | 2021-08-02 12:01:01 | 2021-08-02 12:31:01 | 70     |
| 7   | 1002 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | 85     |
| 8   | 1002 | 9002    | 2021-07-06 12:01:01 | (NULL)              | (NULL) |
| 9   | 1003 | 9002    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 86     |
| 10  | 1003 | 9003    | 2021-09-08 12:01:01 | 2021-09-08 12:11:01 | 40     |
| 11  | 1003 | 9003    | 2021-09-01 13:01:01 | 2021-09-01 13:41:01 | 70     |
| 12  | 1003 | 9001    | 2021-09-08 14:01:01 | (NULL)              | (NULL) |
| 13  | 1003 | 9002    | 2021-09-08 15:01:01 | (NULL)              | (NULL) |
| 14  | 1005 | 9001    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 90     |
| 15  | 1005 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 88     |
| 16  | 1005 | 9002    | 2021-09-02 12:11:01 | 2021-09-02 12:31:01 | 89     |

SQL 카테고리 시험지가 공개된 후 당일에 5레벨 초과 사용자가 응시한 인원 수 `uv`와 평균 점수 `avg_score`를 계산해 주세요. 인원 수 내림차순, 인원 수가 같으면 평균 점수 오름차순으로 정렬합니다. 예시 데이터 결과 출력은 다음과 같습니다.

| exam_id | uv  | avg_score |
| ------- | --- | --------- |
| 9001    | 3   | 81.3      |

설명: SQL 카테고리 시험지는 시험지 ID 9001 하나뿐이며, 공개 당일(2021-09-01)에 1001, 1002, 1003, 1005가 응시했습니다. 그런데 1003은 5레벨 사용자이고 나머지 3명은 5레벨 초과이며, 이 세 명의 점수는 [70,80,85,90]이고 평균은 81.3(소수점 1자리까지)입니다.

**풀이**: 이 문제는 매우 복잡해 보이지만, 먼저 "바깥쪽" 조건을 하나씩 분해한 뒤 합치면 답이 나옵니다. 다중 테이블 조회는 **바깥에서 안쪽으로, 실타래를 풀듯 한 겹씩 벗겨 간다**는 점만 기억하세요.

먼저 세 테이블을 조인하고 동시에 몇 가지 조건을 줍니다. 예를 들어 문제에서 `레벨> 5`인 사용자를 요구했으니 먼저 이들을 조회할 수 있습니다.

```sql
SELECT DISTINCT u_info.uid
FROM examination_info e_info
INNER JOIN exam_record record
INNER JOIN user_info u_info
WHERE e_info.exam_id = record.exam_id
  AND u_info.uid = record.uid
  AND u_info.LEVEL > 5
```

이어서 문제의 `SQL 카테고리 시험지가 공개된 후, 당일 응시한 사용자`라는 요구에서 ==당일==에 주목하세요. 바로 시간 비교를 사용해야 한다는 생각이 들어야 합니다.

시험지 공개 날짜와 시험 시작 날짜를 비교합니다: `DATE(e_info.release_time) = DATE(record.start_time)`. `submit_time`이 null인 경우는 걱정하지 않아도 되는데, 뒤에서 where로 걸러지기 때문입니다.

**답**:

```sql
SELECT record.exam_id AS exam_id,
       COUNT(DISTINCT u_info.uid) AS uv,
       ROUND(SUM(record.score) / COUNT(u_info.uid), 1) AS avg_score
FROM examination_info e_info
INNER JOIN exam_record record
INNER JOIN user_info u_info
WHERE e_info.exam_id = record.exam_id
  AND u_info.uid = record.uid
  AND DATE (e_info.release_time) = DATE (record.start_time)
  AND submit_time IS NOT NULL
  AND tag = 'SQL'
  AND u_info.LEVEL > 5
GROUP BY record.exam_id
ORDER BY uv DESC,
         avg_score ASC
```

마지막의 그룹화와 정렬에 주의하세요! 먼저 인원 수로 정렬하고, 같으면 평균 점수로 정렬합니다.

### 80점을 넘긴 적 있는 사용자의 레벨 분포

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 성취 값, `level` 레벨, `job` 직무 방향, `register_time` 가입 시간)가 있습니다.

| id  | uid  | nick_name   | achievement | level | job    | register_time       |
| --- | ---- | ----------- | ----------- | ----- | ------ | ------------------- |
| 1   | 1001 | 뉴커왕 1호 | 3100        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커왕 2호 | 2100        | 6     | 알고리즘 | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커왕 3호 | 1500        | 5     | 알고리즘 | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커왕 4호 | 1100        | 4     | 알고리즘 | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커왕 5호 | 1600        | 6     | C++    | 2020-01-01 10:00:00 |
| 6   | 1006 | 뉴커왕 6호 | 3000        | 6     | C++    | 2020-01-01 10:00:00 |

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 카테고리, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 공개 시간):

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2021-09-01 06:00:00 |
| 2   | 9002    | C++    | easy       | 60       | 2021-09-01 06:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2021-09-01 10:00:00 |

시험지 응시 정보 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2021-09-01 09:01:01 | 2021-09-01 09:41:01 | 79     |
| 2   | 1002 | 9003    | 2021-09-01 12:01:01 | 2021-09-01 12:21:01 | 60     |
| 3   | 1002 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 70     |
| 4   | 1002 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | 80     |
| 5   | 1002 | 9003    | 2021-08-01 12:01:01 | 2021-08-01 12:21:01 | 60     |
| 6   | 1002 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 70     |
| 7   | 1002 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | 85     |
| 8   | 1002 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |
| 9   | 1003 | 9002    | 2021-09-07 10:01:01 | 2021-09-07 10:31:01 | 86     |
| 10  | 1003 | 9003    | 2021-09-08 12:01:01 | 2021-09-08 12:11:01 | 40     |
| 11  | 1003 | 9003    | 2021-09-01 13:01:01 | 2021-09-01 13:41:01 | 81     |
| 12  | 1003 | 9001    | 2021-09-01 14:01:01 | (NULL)              | (NULL) |
| 13  | 1003 | 9002    | 2021-09-08 15:01:01 | (NULL)              | (NULL) |
| 14  | 1005 | 9001    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 90     |
| 15  | 1005 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 88     |
| 16  | 1005 | 9002    | 2021-09-02 12:11:01 | 2021-09-02 12:31:01 | 89     |

SQL 카테고리 시험지에서 80점을 넘긴 적이 있는 사용자의 레벨 분포를 집계하고, 수량 내림차순으로 정렬해 주세요(수량은 모두 다르다고 보장됩니다). 예시 데이터 결과 출력은 다음과 같습니다.

| level | level_cnt |
| ----- | --------- |
| 6     | 2         |
| 5     | 1         |

설명: 9001은 SQL 카테고리 시험지이며, 이 시험지에서 80점을 넘긴 사람은 1002, 1003, 1005 총 3명으로, 6레벨이 2명, 5레벨이 1명입니다.

**풀이:** 이 문제는 앞 문제와 데이터가 같고 조회 조건만 바뀌었습니다. 앞 문제를 이해했다면 이 문제는 금방 풀 수 있습니다.

**답**:

```sql
SELECT u_info.LEVEL AS LEVEL,
       count(u_info.uid) AS level_cnt
FROM examination_info e_info
INNER JOIN exam_record record
INNER JOIN user_info u_info
WHERE e_info.exam_id = record.exam_id
  AND u_info.uid = record.uid
  AND record.score > 80
  AND submit_time IS NOT NULL
  AND tag = 'SQL'
GROUP BY LEVEL
ORDER BY level_cnt DESC
```

## 합집합 쿼리

### 각 문제와 각 시험지의 응시 인원 수와 횟수

**설명**:

시험지 응시 기록 테이블 exam_record(uid 사용자 ID, exam_id 시험지 ID, start_time 응시 시작 시간, submit_time 제출 시간, score 점수)가 있습니다.

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2021-09-01 09:01:01 | 2021-09-01 09:41:01 | 81     |
| 2   | 1002 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 70     |
| 3   | 1002 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | 80     |
| 4   | 1002 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 70     |
| 5   | 1004 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | 85     |
| 6   | 1002 | 9002    | 2021-09-01 12:01:01 | (NULL)              | (NULL) |

문제 연습 테이블 practice_record(uid 사용자 ID, question_id 문제 ID, submit_time 제출 시간, score 점수):

| id  | uid  | question_id | submit_time         | score |
| --- | ---- | ----------- | ------------------- | ----- |
| 1   | 1001 | 8001        | 2021-08-02 11:41:01 | 60    |
| 2   | 1002 | 8001        | 2021-09-02 19:30:01 | 50    |
| 3   | 1002 | 8001        | 2021-09-02 19:20:01 | 70    |
| 4   | 1002 | 8002        | 2021-09-02 19:38:01 | 70    |
| 5   | 1003 | 8001        | 2021-08-02 19:38:01 | 70    |
| 6   | 1003 | 8001        | 2021-08-02 19:48:01 | 90    |
| 7   | 1003 | 8002        | 2021-08-01 19:38:01 | 80    |

각 문제와 각 시험지의 응시 인원 수와 횟수를 집계하고, "시험지"와 "문제"별로 각각 uv & pv 내림차순으로 표시해 주세요. 예시 데이터 결과 출력은 다음과 같습니다.

| tid  | uv  | pv  |
| ---- | --- | --- |
| 9001 | 3   | 3   |
| 9002 | 1   | 3   |
| 8001 | 3   | 5   |
| 8002 | 2   | 2   |

**설명**: "시험지"의 경우 3명이 시험지 9001을 총 3회 연습했고, 1명이 9002를 3회 응시했습니다. "문제 풀이"의 경우 3명이 8001을 5회 풀었고, 2명이 8002를 2회 풀었습니다.

**풀이**: 이 문제의 어려운 점이자 실수하기 쉬운 부분은 `UNION`과 `ORDER BY`를 동시에 사용하는 문제입니다.

다음과 같은 경우가 있습니다. `union`과 여러 개의 `order by`를 괄호 없이 사용하면 오류가 납니다!

`order by`는 `union`으로 연결된 하위 절에서는 효과가 없습니다.

예를 들어 괄호를 붙이지 않으면:

```sql
SELECT exam_id AS tid,
       COUNT(DISTINCT UID) AS uv,
       COUNT(UID) AS pv
FROM exam_record
GROUP BY exam_id
ORDER BY uv DESC,
         pv DESC
UNION
SELECT question_id AS tid,
       COUNT(DISTINCT UID) AS uv,
       COUNT(UID) AS pv
FROM practice_record
GROUP BY question_id
ORDER BY uv DESC,
         pv DESC
```

바로 문법 오류가 발생하며, 괄호가 없으면 `order by`는 하나만 있어야 합니다.

또 다른 경우로 `order by`가 효과가 없지만 하위 절의 하위 절에서는 효과가 있는 경우가 있는데, 이때의 해결책은 바깥에 쿼리를 한 겹 더 감싸는 것입니다.

**답**:

```sql
SELECT *
FROM
  (SELECT exam_id AS tid,
          COUNT(DISTINCT exam_record.uid) uv,
          COUNT(*) pv
   FROM exam_record
   GROUP BY exam_id
   ORDER BY uv DESC, pv DESC) t1
UNION
SELECT *
FROM
  (SELECT question_id AS tid,
          COUNT(DISTINCT practice_record.uid) uv,
          COUNT(*) pv
   FROM practice_record
   GROUP BY question_id
   ORDER BY uv DESC, pv DESC) t2;
```

### 두 활동을 각각 만족하는 사람

**설명**: 뉴커왕 플랫폼에서 더 많은 사용자가 학습하고 문제를 풀며 성장하도록 돕기 위해, 우리는 활발하면서도 성적이 좋은 사용자에게 혜택을 자주 제공합니다. 예전에 두 차례의 운영 이벤트가 있었고, 각각 시험지 점수가 매번 85점 이상인 사람(activity1)과 고난이도 시험지를 제한 시간의 절반 만에 완료하면서 점수가 80점을 넘은 적이 최소 한 번 있는 사람(activity2)에게 혜택 쿠폰을 지급했다고 가정합니다.

이제 이 두 이벤트의 조건을 만족하는 사람을 한 번에 골라 운영 담당자에게 전달해야 합니다. SQL을 작성해 주세요. 2021년 중에 시험지 점수가 매번 85점 이상인 사람과, 고난이도 시험지를 제한 시간의 절반 만에 완료하면서 점수가 80점을 넘은 적이 최소 한 번 있는 사람의 id와 이벤트 번호를 사용자 ID 순으로 정렬하여 출력합니다.

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 카테고리, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 공개 시간)가 있습니다.

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2021-09-01 06:00:00 |
| 2   | 9002    | C++    | easy       | 60       | 2021-09-01 06:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2021-09-01 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score  |
| --- | ---- | ------- | ------------------- | ------------------- | ------ |
| 1   | 1001 | 9001    | 2021-09-01 09:01:01 | 2021-09-01 09:31:00 | 81     |
| 2   | 1002 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 70     |
| 3   | 1003 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | **86** |
| 4   | 1003 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 89     |
| 5   | 1004 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:30:01 | 85     |

예시 데이터 출력 결과:

| uid  | activity  |
| ---- | --------- |
| 1001 | activity2 |
| 1003 | activity1 |
| 1004 | activity1 |
| 1004 | activity2 |

**설명**: 사용자 1001은 최저 점수 81이 이벤트 1을 만족하지 않지만, 60분짜리 시험지를 29분 59초 만에 완료하여 81점을 받았으므로 이벤트 2를 만족합니다. 1003은 최저 점수 86으로 이벤트 1을 만족하고, 완료 소요 시간이 모두 시험지 제한 시간의 절반보다 길어서 이벤트 2는 만족하지 않습니다. 사용자 1004는 정확히 절반의 시간(딱 30분) 만에 시험지를 완료하여 85점을 받았으므로 이벤트 1과 이벤트 2를 모두 만족합니다.

**풀이**: 이 문제는 시간 뺄셈이 필요하며, `TIMESTAMPDIFF()` 함수로 두 타임스탬프 사이의 분 단위 차이를 계산해야 합니다.

기본 사용법을 살펴보겠습니다.

예시:

```sql
TIMESTAMPDIFF(MINUTE, start_time, end_time)
```

`TIMESTAMPDIFF()` 함수의 첫 번째 인자는 시간 단위이며, 여기서는 `MINUTE`를 선택하여 분 단위 차이를 반환하도록 했습니다. 두 번째 인자는 더 이른 타임스탬프이고, 세 번째 인자는 더 늦은 타임스탬프입니다. 함수는 둘 사이의 분 단위 차이를 반환합니다.

이 함수의 사용법을 이해했으니 다시 `activity1`의 요구 사항으로 돌아가 보겠습니다. 점수가 85 이상이면 되므로 먼저 이것을 작성하면 이후 흐름이 훨씬 명확해집니다.

```sql
SELECT DISTINCT UID
FROM exam_record
WHERE score >= 85
  AND YEAR (start_time) = '2021'
```

조건 2에 따라 이어서 `절반의 시간 안에 고난이도 시험지를 완료하고 점수가 80 초과인 사람`을 작성합니다.

```sql
SELECT UID
FROM examination_info info
INNER JOIN exam_record record
WHERE info.exam_id = record.exam_id
  AND (TIMESTAMPDIFF(MINUTE, start_time, submit_time)) < (info.duration / 2)
  AND difficulty = 'hard'
  AND score >= 80
```

그런 다음 두 결과를 `UNION`으로 합치면 됩니다. (여기서는 괄호 문제와 `order by`의 위치에 특히 주의해야 하며, 구체적인 사용법은 앞 편에서 이미 언급했습니다.)

**답**:

```sql
SELECT DISTINCT UID UID,
                    'activity1' activity
FROM exam_record
WHERE UID not in
    (SELECT UID
     FROM exam_record
     WHERE score<85
       AND YEAR(submit_time) = 2021 )
UNION
SELECT DISTINCT UID UID,
                    'activity2' activity
FROM exam_record e_r
LEFT JOIN examination_info e_i ON e_r.exam_id = e_i.exam_id
WHERE YEAR(submit_time) = 2021
  AND difficulty = 'hard'
  AND TIMESTAMPDIFF(SECOND, start_time, submit_time) <= duration *30
  AND score>80
ORDER BY UID
```

## 조인 쿼리

### 조건을 만족하는 사용자의 시험지 완료 수와 문제 연습 수 (어려움)

**설명**:

사용자 정보 테이블 user_info(uid 사용자 ID, nick_name 닉네임, achievement 성취 값, level 레벨, job 직무 방향, register_time 가입 시간)가 있습니다.

| id  | uid  | nick_name   | achievement | level | job    | register_time       |
| --- | ---- | ----------- | ----------- | ----- | ------ | ------------------- |
| 1   | 1001 | 뉴커왕 1호 | 3100        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커왕 2호 | 2300        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커왕 3호 | 2500        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커왕 4호 | 1200        | 5     | 알고리즘 | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커왕 5호 | 1600        | 6     | C++    | 2020-01-01 10:00:00 |
| 6   | 1006 | 뉴커왕 6호 | 2000        | 6     | C++    | 2020-01-01 10:00:00 |

시험지 정보 테이블 examination_info(exam_id 시험지 ID, tag 시험지 카테고리, difficulty 시험지 난이도, duration 시험 시간, release_time 공개 시간):

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2021-09-01 06:00:00 |
| 2   | 9002    | C++    | hard       | 60       | 2021-09-01 06:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2021-09-01 10:00:00 |

시험지 응시 기록 테이블 exam_record(uid 사용자 ID, exam_id 시험지 ID, start_time 응시 시작 시간, submit_time 제출 시간, score 점수):

| id  | uid  | exam_id | start_time          | submit_time         | score |
| --- | ---- | ------- | ------------------- | ------------------- | ----- |
| 1   | 1001 | 9001    | 2021-09-01 09:01:01 | 2021-09-01 09:31:00 | 81    |
| 2   | 1002 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:01 | 81    |
| 3   | 1003 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:40:01 | 86    |
| 4   | 1003 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:51 | 89    |
| 5   | 1004 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:30:01 | 85    |
| 6   | 1005 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:02 | 85    |
| 7   | 1006 | 9003    | 2021-09-07 10:01:01 | 2021-09-07 10:21:01 | 84    |
| 8   | 1006 | 9001    | 2021-09-07 10:01:01 | 2021-09-07 10:21:01 | 80    |

문제 연습 기록 테이블 practice_record(uid 사용자 ID, question_id 문제 ID, submit_time 제출 시간, score 점수):

| id  | uid  | question_id | submit_time         | score |
| --- | ---- | ----------- | ------------------- | ----- |
| 1   | 1001 | 8001        | 2021-08-02 11:41:01 | 60    |
| 2   | 1002 | 8001        | 2021-09-02 19:30:01 | 50    |
| 3   | 1002 | 8001        | 2021-09-02 19:20:01 | 70    |
| 4   | 1002 | 8002        | 2021-09-02 19:38:01 | 70    |
| 5   | 1004 | 8001        | 2021-08-02 19:38:01 | 70    |
| 6   | 1004 | 8002        | 2021-08-02 19:48:01 | 90    |
| 7   | 1001 | 8002        | 2021-08-02 19:38:01 | 70    |
| 8   | 1004 | 8002        | 2021-08-02 19:48:01 | 90    |
| 9   | 1004 | 8002        | 2021-08-02 19:58:01 | 94    |
| 10  | 1004 | 8003        | 2021-08-02 19:38:01 | 70    |
| 11  | 1004 | 8003        | 2021-08-02 19:48:01 | 90    |
| 12  | 1004 | 8003        | 2021-08-01 19:38:01 | 80    |

고난이도 SQL 시험지 평균 점수가 80을 넘고 7레벨인 레드 네임 고수를 찾아, 이들의 2021년 시험지 총 완료 횟수와 문제 총 연습 횟수를 집계해 주세요. 2021년에 시험지 완료 기록이 있는 사용자만 남깁니다. 결과는 시험지 완료 수 오름차순, 문제 연습 수 내림차순으로 정렬합니다.

예시 데이터 출력은 다음과 같습니다.

| uid  | exam_cnt | question_cnt |
| ---- | -------- | ------------ |
| 1001 | 1        | 2            |
| 1003 | 2        | 0            |

설명: 사용자 1001, 1003, 1004, 1006은 고난이도 SQL 시험지 평균 점수가 80을 넘는 조건을 만족하지만, 7레벨 레드 네임 고수는 1001, 1003뿐입니다. 1001은 시험지를 1회 완료했고 문제를 2회 연습했습니다. 1003은 시험지 9001, 9002를 2회 완료했고 문제는 연습하지 않았습니다(따라서 카운트는 0입니다).

**풀이:**

먼저 조건을 대략적으로 걸러 냅니다. 예를 들어 고난이도 SQL 시험지를 풀어 본 사용자를 먼저 조회합니다.

```sql
SELECT
	record.uid
FROM
	exam_record record
	INNER JOIN examination_info e_info ON record.exam_id = e_info.exam_id
	JOIN user_info u_info ON record.uid = u_info.uid
WHERE
	e_info.tag = 'SQL'
	AND e_info.difficulty = 'hard'
```

그런 다음 문제의 요구 사항에 따라 조건을 계속 안쪽으로 쌓아 가면 됩니다.

다만 여기서 주의할 점이 있습니다.

첫째: `YEAR(submit_time)= 2021` 조건을 맨 마지막에 두면 안 되고 `ON` 조건 안에 넣어야 합니다. LEFT JOIN은 왼쪽 테이블의 모든 행을 반환하고 오른쪽 테이블은 null인 경우가 있기 때문입니다. `JOIN`의 `ON` 절에 두는 목적은 두 테이블을 조인할 때 연도 조건을 만족하는 레코드만 조인되도록 보장하기 위해서이며, 이렇게 하면 다른 연도의 레코드가 결과에 포함되는 것을 막을 수 있습니다. 즉 1001은 2021년 시험지를 푼 적이 있지만 문제를 연습한 적은 없는데, 조건을 맨 마지막에 두면 이런 경우가 제외되어 버립니다.

둘째: 반드시 `COUNT(distinct er.exam_id) exam_cnt, COUNT(distinct pr.id) question_cnt`처럼 distinct를 붙여야 합니다. LEFT JOIN 때문에 중복 값이 많이 생기기 때문입니다.

**답**:

```sql
SELECT er.uid AS UID,
       count(DISTINCT er.exam_id) AS exam_cnt,
       count(DISTINCT pr.id) AS question_cnt
FROM exam_record er
LEFT JOIN practice_record pr ON er.uid = pr.uid
AND YEAR (er.submit_time)= 2021
AND YEAR (pr.submit_time)= 2021
WHERE er.uid IN
    (SELECT er.uid
     FROM exam_record er
     LEFT JOIN examination_info ei ON er.exam_id = ei.exam_id
     LEFT JOIN user_info ui ON er.uid = ui.uid
     WHERE tag = 'SQL'
       AND difficulty = 'hard'
       AND LEVEL = 7
     GROUP BY er.uid
     HAVING avg(score) > 80)
GROUP BY er.uid
ORDER BY exam_cnt,
         question_cnt DESC
```

꼼꼼한 분들은 `tag = 'SQL' AND difficulty = 'hard'`로 조건을 제한했는데도 사용자 1003에서 시험 기록이 두 건 조회되고, 그중 한 건의 시험 `tag`가 `C++`인 이유가 궁금하실 수 있습니다. 이는 `LEFT JOIN`의 특성 때문으로, 오른쪽 테이블에 매칭되는 행이 없더라도 왼쪽 테이블의 모든 레코드는 유지됩니다.

### 6/7레벨 사용자별 활동 현황 (어려움)

**설명**:

사용자 정보 테이블 `user_info`(`uid` 사용자 ID, `nick_name` 닉네임, `achievement` 성취 값, `level` 레벨, `job` 직무 방향, `register_time` 가입 시간)가 있습니다.

| id  | uid  | nick_name   | achievement | level | job    | register_time       |
| --- | ---- | ----------- | ----------- | ----- | ------ | ------------------- |
| 1   | 1001 | 뉴커왕 1호 | 3100        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 2   | 1002 | 뉴커왕 2호 | 2300        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 3   | 1003 | 뉴커왕 3호 | 2500        | 7     | 알고리즘 | 2020-01-01 10:00:00 |
| 4   | 1004 | 뉴커왕 4호 | 1200        | 5     | 알고리즘 | 2020-01-01 10:00:00 |
| 5   | 1005 | 뉴커왕 5호 | 1600        | 6     | C++    | 2020-01-01 10:00:00 |
| 6   | 1006 | 뉴커왕 6호 | 2600        | 7     | C++    | 2020-01-01 10:00:00 |

시험지 정보 테이블 `examination_info`(`exam_id` 시험지 ID, `tag` 시험지 카테고리, `difficulty` 시험지 난이도, `duration` 시험 시간, `release_time` 공개 시간):

| id  | exam_id | tag    | difficulty | duration | release_time        |
| --- | ------- | ------ | ---------- | -------- | ------------------- |
| 1   | 9001    | SQL    | hard       | 60       | 2021-09-01 06:00:00 |
| 2   | 9002    | C++    | easy       | 60       | 2021-09-01 06:00:00 |
| 3   | 9003    | 알고리즘 | medium     | 80       | 2021-09-01 10:00:00 |

시험지 응시 기록 테이블 `exam_record`(`uid` 사용자 ID, `exam_id` 시험지 ID, `start_time` 응시 시작 시간, `submit_time` 제출 시간, `score` 점수):

| uid  | exam_id | start_time          | submit_time         | score  |
| ---- | ------- | ------------------- | ------------------- | ------ |
| 1001 | 9001    | 2021-09-01 09:01:01 | 2021-09-01 09:31:00 | 78     |
| 1001 | 9001    | 2021-09-01 09:01:01 | 2021-09-01 09:31:00 | 81     |
| 1005 | 9001    | 2021-09-01 19:01:01 | 2021-09-01 19:30:01 | 85     |
| 1005 | 9002    | 2021-09-01 12:01:01 | 2021-09-01 12:31:02 | 85     |
| 1006 | 9003    | 2021-09-07 10:01:01 | 2021-09-07 10:21:59 | 84     |
| 1006 | 9001    | 2021-09-07 10:01:01 | 2021-09-07 10:21:01 | 81     |
| 1002 | 9001    | 2020-09-01 13:01:01 | 2020-09-01 13:41:01 | 81     |
| 1005 | 9001    | 2021-09-01 14:01:01 | (NULL)              | (NULL) |

문제 연습 기록 테이블 `practice_record`(`uid` 사용자 ID, `question_id` 문제 ID, `submit_time` 제출 시간, `score` 점수):

| uid  | question_id | submit_time         | score |
| ---- | ----------- | ------------------- | ----- |
| 1001 | 8001        | 2021-08-02 11:41:01 | 60    |
| 1004 | 8001        | 2021-08-02 19:38:01 | 70    |
| 1004 | 8002        | 2021-08-02 19:48:01 | 90    |
| 1001 | 8002        | 2021-08-02 19:38:01 | 70    |
| 1004 | 8002        | 2021-08-02 19:48:01 | 90    |
| 1006 | 8002        | 2021-08-04 19:58:01 | 94    |
| 1006 | 8003        | 2021-08-03 19:38:01 | 70    |
| 1006 | 8003        | 2021-08-02 19:48:01 | 90    |
| 1006 | 8003        | 2020-08-01 19:38:01 | 80    |

6/7레벨 사용자별로 총 활동 월 수, 2021년 활동 일수, 2021년 시험지 응시 활동 일수, 2021년 문제 풀이 활동 일수를 집계하고, 총 활동 월 수와 2021년 활동 일수의 내림차순으로 정렬해 주세요. 예시 데이터의 결과 출력은 다음과 같습니다.

| uid  | act_month_total | act_days_2021 | act_days_2021_exam |
| ---- | --------------- | ------------- | ------------------ |
| 1006 | 3               | 4             | 1                  |
| 1001 | 2               | 2             | 1                  |
| 1005 | 1               | 1             | 1                  |
| 1002 | 1               | 0             | 0                  |
| 1003 | 0               | 0             | 0                  |

**설명**: 6/7레벨 사용자는 모두 5명입니다. 이 중 1006은 202109, 202108, 202008 총 3개월 동안 활동했고, 2021년에 활동한 날짜는 20210907, 20210804, 20210803, 20210802 총 4일이며, 2021년에 시험지 응시 영역에서는 20210907 하루 활동했고 문제 연습 영역에서는 3일 활동했습니다.

**풀이:**

이 문제의 핵심은 `CASE WHEN THEN`의 사용입니다. 그렇지 않으면 `left join`을 많이 써야 하고 결과 집합도 많이 생깁니다.

`CASE WHEN THEN` 구문은 조건 표현식으로, SQL에서 조건에 따라 서로 다른 동작을 수행하거나 서로 다른 결과를 반환할 때 사용합니다.

문법 구조는 다음과 같습니다.

```sql
CASE
    WHEN condition1 THEN result1
    WHEN condition2 THEN result2
    ...
    ELSE result
END
```

이 구조에서는 필요에 따라 `WHEN` 절을 여러 개 추가할 수 있으며, 각 `WHEN` 절 뒤에는 조건(condition)과 결과(result)가 하나씩 따라옵니다. 조건은 어떤 논리 표현식이든 될 수 있고, 조건을 만족하면 대응하는 결과가 반환됩니다.

마지막의 `ELSE` 절은 선택 사항이며, 앞의 모든 조건을 만족하지 않을 때 기본으로 반환할 결과를 지정합니다. `ELSE` 절이 없으면 기본적으로 `NULL`을 반환합니다.

예를 들면 다음과 같습니다.

```sql
SELECT score,
    CASE
        WHEN score >= 90 THEN '우수'
        WHEN score >= 80 THEN '양호'
        WHEN score >= 60 THEN '합격'
        ELSE '불합격'
    END AS grade
FROM student_scores;
```

위 예시에서는 학생 성적(score)의 범위에 따라 CASE WHEN THEN 구문으로 해당하는 등급(grade)을 반환합니다. 성적이 90 이상이면 "우수"를, 80 이상이면 "양호"를, 60 이상이면 "합격"을 반환하고, 그렇지 않으면 "불합격"을 반환합니다.

위 사용법을 이해했다면 다시 이 문제를 보겠습니다. 문제는 서로 다른 활동 일수를 나열하라고 요구합니다.

```sql
count(distinct act_month) as act_month_total,
count(distinct case when year(act_time)='2021'then act_day end) as act_days_2021,
count(distinct case when year(act_time)='2021' and tag='exam' then act_day end) as act_days_2021_exam,
count(distinct case when year(act_time)='2021' and tag='question'then act_day end) as act_days_2021_question
```

여기서 tag는 먼저 붙이는 표식으로, 쿼리를 구분하기 쉽도록 시험과 문제 풀이를 나누기 위한 것입니다.

시험지 응시 영역의 사용자를 찾습니다.

```sql
SELECT
		uid,
		exam_id AS ans_id,
		start_time AS act_time,
		date_format( start_time, '%Y%m' ) AS act_month,
		date_format( start_time, '%Y%m%d' ) AS act_day,
		'exam' AS tag
	FROM
		exam_record
```

이어서 문제 풀이 영역의 사용자를 찾습니다.

```sql
SELECT
		uid,
		question_id AS ans_id,
		submit_time AS act_time,
		date_format( submit_time, '%Y%m' ) AS act_month,
		date_format( submit_time, '%Y%m%d' ) AS act_day,
		'question' AS tag
	FROM
		practice_record
```

마지막으로 두 결과를 `UNION`하고, 마지막에 결과를 정렬하는 것을 잊지 마세요 (이 문제는 분할 정복의 사고방식과 약간 비슷합니다).

**답**:

```sql
SELECT user_info.uid,
       count(DISTINCT act_month) AS act_month_total,
       count(DISTINCT CASE
                          WHEN YEAR (act_time)= '2021' THEN act_day
                      END) AS act_days_2021,
       count(DISTINCT CASE
                          WHEN YEAR (act_time)= '2021'
                               AND tag = 'exam' THEN act_day
                      END) AS act_days_2021_exam,
       count(DISTINCT CASE
                          WHEN YEAR (act_time)= '2021'
                               AND tag = 'question' THEN act_day
                      END) AS act_days_2021_question
FROM
  (SELECT UID,
          exam_id AS ans_id,
          start_time AS act_time,
          date_format(start_time, '%Y%m') AS act_month,
          date_format(start_time, '%Y%m%d') AS act_day,
          'exam' AS tag
   FROM exam_record
   UNION ALL SELECT UID,
                    question_id AS ans_id,
                    submit_time AS act_time,
                    date_format(submit_time, '%Y%m') AS act_month,
                    date_format(submit_time, '%Y%m%d') AS act_day,
                    'question' AS tag
   FROM practice_record) total
RIGHT JOIN user_info ON total.uid = user_info.uid
WHERE user_info.LEVEL IN (6,
                          7)
GROUP BY user_info.uid
ORDER BY act_month_total DESC,
         act_days_2021 DESC
```
