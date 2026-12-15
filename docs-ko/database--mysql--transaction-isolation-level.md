---
title: MySQL 트랜잭션 격리 수준 상세 설명
description: MySQL의 네 가지 트랜잭션 격리 수준(READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE)의 특징과 차이를 자세히 설명하고, Dirty Read, Non-Repeatable Read, Phantom Read 등 동시성 문제와 InnoDB가 MVCC와 락 메커니즘으로 Phantom Read를 해결하는 방식을 분석합니다.
category: 数据库
tag:
  - MySQL
head:
  - - meta
    - name: keywords
      content: MySQL 트랜잭션 격리 수준,READ UNCOMMITTED,READ COMMITTED,REPEATABLE READ,SERIALIZABLE,Dirty Read,Non-Repeatable Read,Phantom Read,MVCC,Gap Lock
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/transaction-isolation-level.md

> 이 글은 [SnailClimb](https://github.com/Snailclimb)과 [guang19](https://github.com/guang19)가 함께 작성했습니다.

트랜잭션의 기본 개념은 다음 글을 참고하세요: [MySQL 자주 나오는 지식 & 면접 질문 정리](https://javaguide.cn/database/mysql/mysql-questions-01.html#MySQL-事务)

## 트랜잭션 격리 수준 요약

SQL 표준은 트랜잭션의 격리성(Isolation)과 동시성 성능 사이의 균형을 맞추기 위해 네 가지 트랜잭션 격리 수준을 정의합니다. 격리 수준이 높을수록 데이터 일관성은 좋아지지만 동시성 성능은 낮아질 수 있습니다. 네 가지 수준은 다음과 같습니다.

- **READ-UNCOMMITTED(읽기 미확정)**: 가장 낮은 격리 수준으로, 아직 커밋되지 않은 데이터 변경을 읽을 수 있어 Dirty Read, Phantom Read, Non-Repeatable Read가 발생할 수 있습니다. 데이터 일관성 보장이 너무 약하기 때문에 실제 애플리케이션에서는 거의 사용되지 않습니다.
- **READ-COMMITTED(읽기 확정)**: 동시에 실행되는 다른 트랜잭션이 이미 커밋한 데이터만 읽을 수 있습니다. Dirty Read는 막을 수 있지만 Phantom Read나 Non-Repeatable Read는 여전히 발생할 수 있습니다. 대부분의 데이터베이스(Oracle, SQL Server 등)의 기본 격리 수준입니다.
- **REPEATABLE-READ(반복 가능한 읽기)**: 같은 필드를 여러 번 읽어도 결과가 항상 일관됩니다. 단, 데이터가 해당 트랜잭션 자신에 의해 수정된 경우는 예외입니다. Dirty Read와 Non-Repeatable Read를 막을 수 있지만 Phantom Read는 여전히 발생할 수 있습니다. MySQL InnoDB 스토리지 엔진의 기본 격리 수준이 바로 REPEATABLE READ입니다. 또한 InnoDB는 이 수준에서 MVCC(다중 버전 동시성 제어)와 Next-Key Locks(갭 락 + 레코드 락) 메커니즘을 통해 Phantom Read 문제를 상당 부분 해결합니다.
- **SERIALIZABLE(직렬화 가능)**: 가장 높은 격리 수준으로, ACID의 격리성을 완전히 따릅니다. 모든 트랜잭션을 차례대로 하나씩 실행하므로 트랜잭션 간 간섭이 전혀 발생하지 않습니다. 즉, 이 수준에서는 Dirty Read, Non-Repeatable Read, Phantom Read를 모두 방지할 수 있습니다.

| 격리 수준        | Dirty Read | Non-Repeatable Read | Phantom Read |
| ---------------- | ----------------------- | ----------------------------------------- | --------------------------- |
| READ UNCOMMITTED | √                       | √                                         | √                           |
| READ COMMITTED   | ×                       | √                                         | √                           |
| REPEATABLE READ  | ×                       | ×                                         | √ (표준) / ≈× (InnoDB)      |
| SERIALIZABLE     | ×                       | ×                                         | ×                           |

**기본 격리 수준 조회:**

MySQL InnoDB 스토리지 엔진의 기본 격리 수준은 **REPEATABLE READ**입니다. 다음 명령으로 확인할 수 있습니다.

- MySQL 8.0 이전: `SELECT @@tx_isolation;`
- MySQL 8.0 이후: `SELECT @@transaction_isolation;`

```bash
mysql> SELECT @@transaction_isolation;
+-------------------------+
| @@transaction_isolation |
+-------------------------+
| REPEATABLE-READ         |
+-------------------------+
```

**InnoDB의 REPEATABLE READ에서의 Phantom Read 처리:**

표준 SQL 격리 수준 정의에서 REPEATABLE READ는 Phantom Read를 막을 수 없습니다. 하지만 InnoDB는 구현상 다음 메커니즘을 통해 Phantom Read를 상당 부분 피합니다.

- **스냅샷 읽기 (Snapshot Read)**: 일반 SELECT 문으로, **MVCC** 메커니즘으로 구현됩니다. 트랜잭션이 시작될 때 데이터 스냅샷을 생성하고, 이후의 스냅샷 읽기는 모두 이 버전의 데이터를 읽습니다. 따라서 다른 트랜잭션이 새로 삽입한 행(Phantom Read)이나 수정한 행(Non-Repeatable Read)을 보지 않게 됩니다.

  > **번역자 주:** 원문은 "트랜잭션 시작 시 스냅샷이 생성된다"고 하지만, MySQL 8.4 공식 문서 기준 REPEATABLE READ에서 스냅샷은 트랜잭션의 첫 일관된 읽기(consistent read) 시점에 만들어집니다. `START TRANSACTION WITH CONSISTENT SNAPSHOT`만 시작 시점에 만듭니다. https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html

- **현재 읽기 (Current Read)**: `SELECT ... FOR UPDATE`, `SELECT ... LOCK IN SHARE MODE`, `INSERT`, `UPDATE`, `DELETE` 같은 작업입니다. InnoDB는 **Next-Key Lock**을 사용해 스캔된 인덱스 레코드와 그 사이의 범위(갭)를 잠가, 다른 트랜잭션이 이 범위에 새 레코드를 삽입하지 못하게 함으로써 Phantom Read를 방지합니다. Next-Key Lock은 레코드 락(Record Lock)과 갭 락(Gap Lock)의 조합입니다.

일반적으로 격리 수준이 높을수록 동시성이 떨어진다고 여기지만, InnoDB 스토리지 엔진은 MVCC 메커니즘으로 REPEATABLE READ 수준을 최적화했다는 점은 주목할 만합니다. 읽기 전용이거나 읽기가 많고 쓰기가 적은 일반적인 시나리오에서는 성능이 **READ COMMITTED와 비교해 큰 차이가 없을 수 있습니다**. 다만 쓰기 집약적이고 동시 충돌이 많은 시나리오에서는 RR의 갭 락 메커니즘이 RC보다 더 많은 락 대기를 유발할 수 있습니다.

또한 엄격한 일관성이 필요한 분산 트랜잭션(XA Transactions) 같은 특정 시나리오에서는, 전역 데이터 일관성을 보장하기 위해 InnoDB가 SERIALIZABLE 격리 수준을 요구하거나 권장할 수 있습니다.

《MySQL 技术内幕：InnoDB 存储引擎(第 2 版)》(MySQL 내부 구조: InnoDB 스토리지 엔진, 2판) 7.7장에는 다음과 같이 쓰여 있습니다.

> InnoDB 스토리지 엔진은 XA 트랜잭션을 지원하며, XA 트랜잭션을 통해 분산 트랜잭션을 구현합니다. 분산 트랜잭션이란 여러 개의 독립적인 트랜잭션 리소스(transactional resources)가 하나의 전역 트랜잭션에 참여할 수 있도록 하는 것을 말합니다. 트랜잭션 리소스는 보통 관계형 데이터베이스 시스템이지만 다른 유형의 리소스일 수도 있습니다. 전역 트랜잭션은 그에 참여하는 모든 트랜잭션이 전부 커밋되거나 전부 롤백될 것을 요구하는데, 이는 트랜잭션 본래의 ACID 요구 사항을 한층 더 높인 것입니다. 또한 분산 트랜잭션을 사용할 때 InnoDB 스토리지 엔진의 트랜잭션 격리 수준은 반드시 SERIALIZABLE로 설정해야 합니다.

## 실제 상황 시연

아래에서는 MySQL 명령줄 클라이언트 2개를 사용해, 멀티 스레드(다중 트랜잭션) 환경에서 같은 데이터에 대해 발생하는 Dirty Read 문제를 시뮬레이션합니다.

MySQL 명령줄의 기본 설정에서는 트랜잭션이 자동 커밋됩니다. 즉, SQL 문을 실행하면 곧바로 COMMIT 작업이 수행됩니다. 트랜잭션을 명시적으로 시작하려면 `START TRANSACTION` 명령을 사용해야 합니다.

다음 명령으로 격리 수준을 설정할 수 있습니다.

```sql
SET [SESSION|GLOBAL] TRANSACTION ISOLATION LEVEL [READ UNCOMMITTED|READ COMMITTED|REPEATABLE READ|SERIALIZABLE]
```

아래 실습에서 사용할 동시성 제어 구문도 살펴보겠습니다.

- `START TRANSACTION` |`BEGIN`: 트랜잭션을 명시적으로 시작합니다.
- `COMMIT`: 트랜잭션을 커밋하여, 데이터베이스에 가한 모든 수정을 영구적으로 만듭니다.
- `ROLLBACK`: 롤백은 사용자의 트랜잭션을 종료하고, 진행 중이던 커밋되지 않은 모든 수정을 취소합니다.

### Dirty Read(READ UNCOMMITTED)

![](<https://oss.javaguide.cn/github/javaguide/2019-31-1%E8%84%8F%E8%AF%BB(%E8%AF%BB%E6%9C%AA%E6%8F%90%E4%BA%A4)%E5%AE%9E%E4%BE%8B.jpg>)

### Dirty Read 방지(READ COMMITTED)

![](https://oss.javaguide.cn/github/javaguide/2019-31-2%E8%AF%BB%E5%B7%B2%E6%8F%90%E4%BA%A4%E5%AE%9E%E4%BE%8B.jpg)

### Non-Repeatable Read

앞에서 본 READ COMMITTED 그림을 다시 보면, Dirty Read는 피했지만 하나의 트랜잭션이 끝나기 전에 Non-Repeatable Read 문제가 발생했습니다.

![](https://oss.javaguide.cn/github/javaguide/2019-32-1%E4%B8%8D%E5%8F%AF%E9%87%8D%E5%A4%8D%E8%AF%BB%E5%AE%9E%E4%BE%8B.jpg)

### REPEATABLE READ

![](https://oss.javaguide.cn/github/javaguide/2019-33-2%E5%8F%AF%E9%87%8D%E5%A4%8D%E8%AF%BB.jpg)

### Phantom Read

#### Phantom Read가 발생하는 상황 시연

![](https://oss.javaguide.cn/github/javaguide/phantom_read.png)

SQL 스크립트 1이 급여가 500인 레코드를 처음 조회했을 때는 한 건뿐이었습니다. SQL 스크립트 2가 급여 500인 레코드를 하나 삽입하고 커밋한 뒤, SQL 스크립트 1이 같은 트랜잭션 안에서 다시 현재 읽기로 조회하자 급여 500인 레코드가 두 건 나타났습니다. 이것이 Phantom Read입니다.

참고: 이 예제는 본질적으로 첫 번째 스냅샷 읽기와 두 번째 현재 읽기의 읽기 의미(semantics)가 다르기 때문에 생기는 현상입니다. RR에서 MVCC는 스냅샷 읽기에서 Phantom Read가 발생하지 않도록 보장하고, Next-Key Lock은 현재 읽기를 제약할 수 있습니다. 그러나 같은 트랜잭션 안에서 스냅샷 읽기와 현재 읽기를 섞어 사용하면 두 읽기가 보는 결과가 다를 수 있습니다.

#### Phantom Read 해결 방법

Phantom Read를 해결하는 방법은 많지만 핵심 아이디어는 같습니다. 한 트랜잭션이 어떤 테이블의 데이터를 조작하는 동안 다른 트랜잭션이 이 테이블의 데이터를 추가하거나 삭제하지 못하게 하는 것입니다. 주요 방법은 다음과 같습니다.

1. 트랜잭션 격리 수준을 `SERIALIZABLE`로 조정합니다.
2. REPEATABLE READ 격리 수준에서, 트랜잭션이 조작하는 테이블에 테이블 락을 겁니다.
3. REPEATABLE READ 격리 수준에서, 트랜잭션이 조작하는 테이블에 `Next-key Lock（Record Lock+Gap Lock）`을 겁니다.

### 참고

- 《MySQL 技术内幕：InnoDB 存储引擎》(MySQL 내부 구조: InnoDB 스토리지 엔진)
- <https://dev.MySQL.com/doc/refman/5.7/en/>
- [Mysql 锁：灵魂七拷问](https://tech.youzan.com/seven-questions-about-the-lock-of-MySQL/) (MySQL 락: 영혼의 일곱 가지 질문)
- [Innodb 中的事务隔离级别和锁的关系](https://tech.meituan.com/2014/08/20/innodb-lock.html) (InnoDB의 트랜잭션 격리 수준과 락의 관계)
