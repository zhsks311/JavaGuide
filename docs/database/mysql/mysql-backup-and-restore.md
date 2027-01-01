---
title: "MySQL 백업과 복구 상세 해설: mysqldump, XtraBackup, binlog, PITR"
description: MySQL 백업과 복구를 상세히 설명합니다. mysqldump, MySQL Shell, Percona XtraBackup, binlog, PITR, RTO/RPO, 복구 훈련과 흔한 백업 오해를 다룹니다.
category: 데이터베이스
tag:
  - MySQL
  - 백업 복구
head:
  - - meta
    - name: keywords
      content: MySQL 백업,MySQL 복구,mysqldump,mysqlbinlog,MySQL Shell,Percona XtraBackup,binlog,PITR,전체 백업,증분 백업,논리 백업,물리 백업,RTO,RPO
---

운영 환경에서 가장 무서운 데이터베이스 사고는 MySQL 프로세스가 죽는 경우가 아닌 때가 많습니다.

프로세스가 죽으면 재시작하면 되고, 마스터가 죽으면 슬레이브로 전환하면 됩니다. 정말 곤란한 것은 데이터가 삭제되었거나, 잘못된 스크립트가 데이터를 바꿔 버렸거나, 디스크가 망가졌거나, 마이그레이션 중에 테이블 여러 개가 빠진 것을 발견하는 경우입니다. 이럴 때는 마스터-슬레이브 복제, redo log, undo log로는 부족하고, 결국 위기를 넘겨 주는 것은 보통 백업과 복구 방안입니다.

이 글은 MySQL 백업과 복구만 다루며 PostgreSQL, Redis, 클라우드 업체의 백업 제품은 다루지 않습니다. 명령어는 주로 MySQL 8.4 LTS 기준으로 검증했고, 2026-06-25 기준 MySQL 9.7 최신 문서도 함께 참고했습니다. 버전마다 파라미터 이름, 필요한 권한, 도구 호환성이 달라질 수 있으므로 운영에 적용하기 전에는 반드시 자신의 환경에서 `mysqldump --help`, `mysqlbinlog --help`와 각 도구의 문서를 기준으로 확인하세요.

## 백업은 정확히 어떤 문제를 해결하는가?

헷갈리기 쉬운 몇 가지 개념부터 구분해 봅시다.

- **크래시 복구(Crash Recovery)**: MySQL이 비정상 종료된 뒤 InnoDB가 redo log, undo log 등의 메커니즘으로 데이터베이스를 일관된 상태로 되돌립니다. 프로세스 크래시나 서버 재부팅 이후의 스토리지 엔진 일관성 문제를 해결합니다.
- **마스터-슬레이브 복제 / 고가용성 전환**: 마스터를 사용할 수 없을 때 트래픽을 슬레이브나 새 마스터로 넘깁니다. 서비스 가용성 문제를 해결하지만, 잘못된 쓰기도 보통 슬레이브로 그대로 복제됩니다.
- **백업 복구**: 과거 시점의 데이터 사본으로 복구한 뒤 binlog를 재생해 특정 시점까지 되돌립니다. 데이터 유실, 실수로 인한 삭제·수정, 디스크 손상, 환경 간 마이그레이션, 감사용 보관 문제를 해결합니다.

마스터-슬레이브 복제는 백업을 대체할 수 없습니다.

마스터에서 `DROP TABLE`이 성공했다면 슬레이브에도 거의 확실히 동기화됩니다. 복제가 빠를수록 오류도 그만큼 빨리 퍼집니다. 백업의 가치는 독립된 과거 상태를 보존해서 사고 발생 이전으로 돌아갈 기회를 준다는 데 있습니다.

## RTO와 RPO가 백업 전략을 결정한다

백업 전략을 세울 때 "하루에 몇 번 백업할까"만 물어서는 안 됩니다. 더 현실적인 질문은 다음 두 가지입니다.

- **RPO(Recovery Point Objective)**: 최대 얼마 동안의 데이터까지 잃어도 괜찮은가?
- **RTO(Recovery Time Objective)**: 서비스를 복구하는 데 최대 얼마까지 걸려도 괜찮은가?

RPO와 RTO는 모두 비즈니스가 정한 목표입니다. 그림에서는 직전 백업이 마지막 복구 가능 시점이라고 가정합니다. 장애 전에 얼마 동안의 데이터를 잃을 수 있는지는 RPO와 비교하고, 장애 후 실제로 서비스를 복구하는 데 얼마나 걸렸는지는 RTO와 비교합니다. binlog를 계속 재생(replay)할 수 있다면 데이터 유실 구간은 가장 최근에 복구 가능한 시점부터 계산합니다.

![RPO는 장애 전에 감수할 수 있는 데이터 유실을, RTO는 장애 후에 감수할 수 있는 복구 시간을 나타냅니다](../../images/oss/github/javaguide/high-availability/redundancy-optimized-rto-rpo-timeline.png)

비즈니스가 하루치 데이터 유실을 감당할 수 있다면 하루에 한 번 전체 백업으로 충분할 수 있습니다. 주문, 결제, 재고처럼 유실을 최대 몇 분치까지만 허용할 수 있는 데이터라면 전체 백업만으로는 부족하고, 증분 복구를 위해 binlog도 보관해야 합니다. 데이터베이스가 수백 GB인데 SQL 파일로 복구하면 오래 걸리고 RTO는 30분 이내를 요구한다면, 물리 백업, 스탠바이 DB 예열(Warm-up), 복구 훈련, 전환 절차를 진지하게 검토해야 합니다.

흔히 쓰는 조합은 다음과 같습니다.

- 매일 또는 매주 전체 백업을 한 번 수행합니다.
- binlog를 활성화하고 RPO 요구 사항에 맞춰 충분히 오래 보관합니다.
- 백업 파일과 binlog를 같은 디스크, 같은 장애 도메인에 두지 않습니다.
- 정기적으로 백업을 새 서버에 복구해 보고 실제 소요 시간을 기록합니다.

binlog를 30일 보관한다고 해서 RPO가 곧 몇 초라는 뜻은 아닙니다. 실제로 어디까지 복구할 수 있는지는 마지막으로 완전하고, 읽을 수 있으며, 독립된 장애 도메인으로 복사까지 끝난 binlog가 무엇인지에 달려 있습니다. 운영 환경에서는 `sync_binlog`, `innodb_flush_log_at_trx_commit`, binlog 아카이브 지연, 아카이브 프로세스가 끊긴 적이 있는지, binlog 파일 체인이 연속적인지도 봐야 합니다. MySQL 8.4의 기본값은 `sync_binlog=1`, `innodb_flush_log_at_trx_commit=1`로 안전한 쪽에 치우쳐 있습니다. 성능을 위해 내구성 보장을 낮췄다면 최근 트랜잭션이 유실될 수 있다는 점을 RPO에 반영해야 합니다.

따라서 분 단위, 심지어 초 단위 RPO가 필요한 시스템은 "디스크에 binlog가 며칠치 남아 있는가"만 모니터링해서는 안 되고, "안전하게 아카이브된 가장 최신 binlog가 현재와 얼마나 차이 나는가"도 모니터링해야 합니다.

여기에는 아주 현실적인 제약이 있습니다. 복구 속도는 데이터 양, 디스크 성능, 인덱스 수, 네트워크 대역폭, 임포트 방식에 모두 영향을 받습니다. 복구 훈련으로 측정한 데이터가 없다면 RTO는 희망 사항일 뿐 약속이 될 수 없습니다.

## 백업 방식에는 어떤 것이 있는가?

MySQL 백업의 흔한 분류는 세 가지이며, 각각 다른 질문에 답합니다.

백업 시점에 데이터베이스가 서비스를 제공하는지 여부에 따른 분류:

| 유형 | 설명                                                    | 적합한 상황                                              |
| ---- | ------------------------------------------------------- | -------------------------------------------------------- |
| 콜드 백업 | MySQL을 중지한 뒤 데이터 파일을 복사                    | 소규모 시스템, 유지보수 시간이 충분한 경우               |
| 웜 백업 | MySQL이 실행 중인 상태에서 백업하지만 락이 걸리거나 쓰기에 영향을 줄 수 있음 | 가용성 요구가 보통이며 짧은 시간의 영향을 감수할 수 있는 경우 |
| 핫 백업 | MySQL이 실행 중인 상태에서 백업하며 업무 읽기/쓰기를 가능한 한 막지 않음 | 운영 DB, 대용량 DB, 유지보수 시간이 매우 짧은 경우       |

백업 파일의 내용에 따른 분류:

| 유형     | 설명                                  | 대표 도구                                   |
| -------- | ------------------------------------- | ------------------------------------------- |
| 논리 백업 | SQL, CSV 같은 논리적 내용을 내보냄    | `mysqldump`, MySQL Shell dump utilities     |
| 물리 백업 | 데이터 파일, 로그 파일 같은 물리 파일을 복사 | Percona XtraBackup, MySQL Enterprise Backup |

백업 범위에 따른 분류:

| 유형     | 설명                                         |
| -------- | -------------------------------------------- |
| 전체 백업 | 특정 시점의 전체 데이터를 백업               |
| 증분 백업 | 직전 백업 이후 변경된 데이터나 로그를 백업   |
| 차등 백업 | 직전 전체 백업 이후 변경된 데이터를 백업     |

면접에서는 이런 분류를 자주 묻지만, 운영에서 실제로 중요한 것은 하나입니다. 백업 파일로 비즈니스에 필요한 데이터를 복구할 수 있는가. 분류는 방식을 고르기 위한 용어일 뿐이고, 복구에 성공하는 것이 결과입니다.

## mysqldump로 논리 백업하기

`mysqldump`는 MySQL에 기본 포함된 논리 백업 도구입니다. SQL 문 묶음을 내보내며, 이 문장들로 데이터베이스와 테이블 구조, 테이블 데이터를 다시 만들 수 있습니다. 장점은 간단하고 범용적이며 내용을 보기 쉽고 환경 간 마이그레이션에도 적합하다는 점입니다. 단점도 분명합니다. 데이터가 많으면 백업이 느리고, 복구는 더 느립니다. 복구 과정에서 SQL을 다시 실행하고 데이터를 쓰고 인덱스를 만들어야 하기 때문입니다.

MySQL 공식 문서도 `mysqldump`는 대규모 백업과 복구를 위한 빠른 방법이 아니라고 분명히 경고합니다. 데이터가 늘어나면 물리 백업이 보통 더 적합합니다.

운영 환경에 가까운 InnoDB 전체 DB 백업 명령은 다음과 같이 작성할 수 있습니다.

```bash
mysqldump \
  --host=127.0.0.1 \
  --user=backup_user \
  --password \
  --all-databases \
  --single-transaction \
  --routines \
  --events \
  --triggers \
  --source-data=2 \
  > mysql-full-backup.sql
```

몇 가지 파라미터는 따로 설명이 필요합니다.

- `--single-transaction`: 백업을 시작하기 전에 일관된 읽기 트랜잭션을 열며 InnoDB 테이블에 적합합니다. 보통 내보내는 내내 테이블을 계속 잠글 필요는 없지만, 이 글의 명령은 `--source-data=2`도 사용하므로 `mysqldump`가 시작 단계에서 전역 읽기 락을 잠깐 획득해 일관된 스냅샷과 binlog 위치를 맞춥니다. 따라서 "쓰기를 장시간 막지 않는다"가 더 정확한 표현이고, "완전히 락이 없다"는 아닙니다. MyISAM, MEMORY 같은 비트랜잭션 테이블이 섞여 있다면 백업 중에도 해당 테이블의 데이터가 변할 수 있습니다.
- `--routines`와 `--events`: 스토어드 프로시저, 함수, 이벤트도 함께 내보냅니다. MySQL 8.4 문서는 관련 정의가 데이터 딕셔너리에 있으므로 `--all-databases`를 쓴다고 해서 이 객체들이 자동으로 포함되는 것은 아니라고 명시합니다.
- `--triggers`: 트리거는 기본적으로 내보내지만, 백업 스크립트의 의도를 분명히 하려고 명시적으로 적었습니다.
- `--source-data=2`: 현재 binlog 파일 이름과 위치를 dump 파일에 SQL 주석 형태로 기록합니다. 예전 자료에 자주 보이는 `--master-data`는 새 문서에서는 `--source-data`의 폐기 예정(Deprecated) 별칭입니다.

데이터베이스 하나만 백업하려면 다음과 같이 합니다.

```bash
mysqldump \
  --host=127.0.0.1 \
  --user=backup_user \
  --password \
  --single-transaction \
  --routines \
  --events \
  --triggers \
  --source-data=2 \
  order_db \
  > order_db.sql
```

이 방식으로 내보내면 주로 `order_db` 안의 객체가 담기며, `CREATE DATABASE order_db`와 `USE order_db`가 들어 있는 완전한 DB 생성 스크립트는 자동으로 만들어지지 않습니다. 복구할 때 미리 DB를 만들어 두거나, 백업할 때 `--databases order_db`를 사용해야 합니다.

```bash
mysqldump \
  --host=127.0.0.1 \
  --user=backup_user \
  --password \
  --single-transaction \
  --routines \
  --events \
  --triggers \
  --source-data=2 \
  --databases order_db \
  > order_db.sql
```

`--databases`를 쓰면 dump에 `CREATE DATABASE`와 `USE`가 포함됩니다. 이미 존재하는 같은 이름의 DB에 데이터를 넣기만 할 생각이라면 앞의 방식을 그대로 써도 되지만, 복구 명령에서 대상 DB를 반드시 지정해야 합니다.

백업 파일이 크다면 바로 압축할 수 있습니다.

```bash
mysqldump \
  --host=127.0.0.1 \
  --user=backup_user \
  --password \
  --single-transaction \
  --routines \
  --events \
  --triggers \
  order_db | gzip > order_db.sql.gz
```

복구할 때는 다음을 실행합니다.

```bash
mysql --host=127.0.0.1 --user=root --password < mysql-full-backup.sql
```

압축 파일은 이렇게 복구합니다.

```bash
mysql --host=127.0.0.1 --user=root --password \
  -e "CREATE DATABASE IF NOT EXISTS order_db"

gunzip -c order_db.sql.gz | mysql --host=127.0.0.1 --user=root --password order_db
```

`mysqldump`에서 자주 만나는 함정은 다음과 같습니다.

- 백업 계정의 권한이 부족해서 뷰, 트리거, 스토어드 프로시저, 이벤트가 완전히 내보내지지 않습니다.
- `--single-transaction`을 사용하는 동안 `ALTER TABLE`, `DROP TABLE`, `TRUNCATE TABLE` 같은 DDL이 실행되면 백업이 실패하거나 내용이 기대와 달라질 수 있습니다.
- binlog 위치를 기록하지 않으면 이후 전체 백업에서 시점 복구를 이어갈 수 없습니다.
- 백업을 GTID가 켜진 환경으로 복구할 때는 기본값 `--set-gtid-purged=AUTO`에 의존하면 안 됩니다. 공식 문서에 따르면 기본적으로 원본에서 GTID가 켜져 있으면 dump에 `SET @@GLOBAL.gtid_purged`와 `SET @@SESSION.sql_log_bin=0`이 기록될 수 있습니다. 일부 DB만 dump하더라도 원본 인스턴스의 `gtid_executed` 중 다른 DB 트랜잭션의 GTID가 함께 들어올 수 있습니다. 테스트 DB, 임시 DB, 이미 GTID 이력이 있는 대상 인스턴스에 임포트할 때는 보통 `--set-gtid-purged=OFF`를 쓸지 명시적으로 검토해야 합니다. 새 복제 노드를 만드는 경우라면 GTID를 유지해야 할 수도 있습니다. 핵심은 기본값을 그대로 따라 하지 말고 명시적으로 선택하는 것입니다.
- `--source-data=2`가 기록하는 것은 인스턴스 수준의 binlog 위치이며, "이 데이터베이스에만 속한" 증분 로그가 아닙니다. 단일 DB의 PITR은 인스턴스 전체의 PITR보다 더 번거롭습니다. 특히 DB 간 트랜잭션, 스토어드 프로시저, 트리거, `binlog_format`을 고려해야 하며, 인스턴스 전체 binlog를 대상 DB에 그대로 재생해서는 안 됩니다.

소규모 DB, 테스트 환경, 버전 간 마이그레이션, 소량의 데이터 내보내기에는 `mysqldump`가 편리합니다. 수백 GB짜리 운영 DB를 복구할 때도 이것만 사용한다면 복구 시간이 꽤 고통스러울 것입니다.

## MySQL Shell Dump Utilities: 병렬 논리 백업

논리 백업의 이식성은 유지하면서 `mysqldump`의 단일 스레드 내보내기/가져오기가 너무 느리다고 느낀다면 MySQL Shell Dump Utilities를 살펴볼 만합니다.

MySQL Shell은 여러 종류의 `util` 함수를 제공합니다.

```javascript
util.dumpInstance("/backup/mysql/instance", { threads: 8 });
util.dumpSchemas(["order_db"], "/backup/mysql/order_db", { threads: 8 });
util.dumpTables("order_db", ["orders", "order_item"], "/backup/mysql/orders", {
  threads: 8,
});
util.loadDump("/backup/mysql/order_db", { threads: 8 });
```

위치는 여전히 논리 백업이지만 병렬 dump / load, 압축, 진행 상황 정보, 체크섬, 오브젝트 스토리지 출력을 지원합니다. 공식 문서에서 `threads`의 기본값은 4이며, 인스턴스 부하, 네트워크, 대상 쪽 쓰기 능력에 맞춰 늘릴 수 있습니다.

다만 물리 백업의 대체품으로 오해해서는 안 됩니다. 내보내는 것은 여전히 논리 객체와 데이터 파일이며, 복구할 때도 테이블, 인덱스, 객체를 다시 만들어야 합니다. 대용량 DB에서 RTO가 빠듯하다면 보통은 물리 백업이 더 안정적입니다.

## binlog로 증분 복구하기

전체 백업만으로는 백업한 그 시점까지만 복구할 수 있습니다. 더 뒤의 시점으로 복구하려면 binlog가 필요합니다.

binlog는 데이터를 변경하는 이벤트를 기록하며 MySQL 마스터-슬레이브 복제와 시점 복구의 기반이기도 합니다. PITR(Point-in-Time Recovery)은 보통 전체 백업을 먼저 복구한 다음, 백업에 대응하는 binlog 위치부터 로그를 재생해서 목표 시각이나 목표 위치까지 진행하는 방식입니다.

간단한 예를 들어 보겠습니다.

1. 새벽 02:00에 전체 백업을 수행했고, dump 파일에 `binlog.000120`과 위치 `154`가 기록되어 있습니다.
2. 오전 10:21에 누군가 `order_item` 테이블의 데이터 일부를 실수로 삭제했습니다.
3. 복구할 때 먼저 02:00의 전체 백업을 임포트합니다.
4. 백업에 기록된 위치부터 `mysqlbinlog`로 완전한 트랜잭션 단위로 순서대로 재생하되, 실수로 삭제한 작업이 포함된 트랜잭션이 시작되기 직전에 멈춥니다.

![전체 백업을 임포트한 뒤 binlog.000120의 위치 154부터 재생하고, 실수로 삭제한 트랜잭션이 시작되기 전에 멈춥니다](./images/mysql-backup-and-restore/binlog-replay-boundary.svg)

먼저 10:21 전후의 로그를 시각 기준으로 확인해서 실수로 삭제한 작업이 속한 트랜잭션을 찾습니다. 아래 명령은 로그를 확인하는 용도로만 사용합니다.

```bash
mysqlbinlog --base64-output=DECODE-ROWS -vv \
  --start-datetime="2026-06-25 10:20:00" \
  --stop-datetime="2026-06-25 10:22:00" \
  binlog.000120 binlog.000121
```

`mysqlbinlog`는 명령을 실행한 머신의 로컬 시간대로 시각을 해석하며, 타임스탬프가 `--stop-datetime` 이상인 첫 이벤트를 만나면 멈춥니다. 시간 범위는 이벤트의 위치를 찾는 용도로만 사용합니다. 트랜잭션 경계가 온전히 보이지 않는다면 범위를 넓혀서 계속 확인하세요.

실수로 삭제한 트랜잭션이 `binlog.000120`의 위치 `987654`에서 시작한다는 것을 찾았다고 가정해 보겠습니다. 전체 백업을 이미 임포트한 복구 인스턴스에서 백업 위치 `154`부터 재생하되, `--stop-position=987654`를 지정해 삭제 트랜잭션 전체를 제외합니다.

```bash
mysqlbinlog \
  --start-position=154 \
  --stop-position=987654 \
  binlog.000120 \
  | mysql --binary-mode --host=127.0.0.1 --user=root --password
```

여러 binlog 파일을 동시에 지정하면 `--start-position`은 명령에 적은 첫 번째 파일에만, `--stop-position`은 마지막 파일에만 적용되고 중간 파일은 전부 처리됩니다. 위치는 binlog 파일 안의 바이트 오프셋이지 몇 번째 이벤트인지가 아니며, 유효한 이벤트 경계에 있어야 합니다.

`mysql --binary-mode`는 장식용 파라미터가 아닙니다. 공식 문서에 따르면 binlog 출력에 `\0` 같은 널 문자가 포함된 경우 `--binary-mode`를 붙이지 않으면 `mysql` 클라이언트가 올바르게 파싱하지 못할 수 있습니다.

최근 MySQL에서는 `ROW` 포맷 binlog가 흔합니다. 이 포맷은 행 변경을 기록하므로 원본 SQL이 바로 보이지 않을 수 있습니다. 잘못된 작업을 조사할 때는 다음 방법으로 행 이벤트를 읽기 쉬운 주석으로 디코딩할 수 있습니다.

```bash
mysqlbinlog --base64-output=DECODE-ROWS -vv binlog.000120 > binlog.000120.readable.sql
```

주의할 점은 이 출력이 주로 사람이 확인하는 용도라는 것입니다. 공식 문서도 `mysqlbinlog` 출력을 다시 실행하려면 기본값인 `--base64-output=AUTO`가 안전한 동작이라고 경고하며, `DECODE-ROWS` 같은 모드는 정식 재생에 쓰면 안 됩니다.

binlog 복구에는 몇 가지 전제 조건이 있습니다.

- MySQL에서 binary logging을 미리 활성화해 두어야 합니다.
- binlog 보관 기간이 RPO 요구 사항을 충족해야 합니다.
- 전체 백업에서 시작 binlog 파일과 위치를 찾을 수 있거나 GTID 정보가 있어야 합니다.
- 복구 전에 격리된 인스턴스에서 검증하는 것이 좋으며, 확신이 없는 binlog를 운영 DB에 바로 재생해서는 안 됩니다.

binlog 파일 자체도 백업해야 합니다. MySQL 공식 문서는 binlog를 연속적으로 백업하는 방법을 하나 소개합니다.

```bash
mysqlbinlog \
  --read-from-remote-server \
  --host=127.0.0.1 \
  --user=binlog_backup \
  --password \
  --raw \
  --stop-never \
  --connection-server-id=330610 \
  --result-file=/backup/mysql/binlog/ \
  binlog.000999
```

이 명령은 binlog를 원시 바이너리 형식으로 가져오고, 현재 마지막 로그 파일의 끝에 도달한 뒤에도 새 이벤트를 계속 기다립니다. 복제 슬레이브와 달리 연결이 끊겨도 슬레이브처럼 자동으로 재연결하지 않으므로, 운영 스크립트에는 프로세스 감시, 알림, 중단 지점부터 이어받기도 함께 구성해야 합니다.

binlog를 연속으로 가져올 때 놓치기 쉬운 점이 몇 가지 더 있습니다.

- 원격으로 binlog를 읽는 계정에는 복제 관련 권한이 필요합니다. MySQL 8.4 문서는 `--read-from-remote-server`에 대해 여전히 `REPLICATION SLAVE` 권한이라고 적고 있습니다. 버전과 권한 모델에 따라 차이가 있을 수 있으므로 계정을 만들 때는 현재 버전의 문서로 확인하세요.
- `--stop-never`를 쓰면 `mysqlbinlog`가 하나의 server ID로 원본에 계속 연결되어 있습니다. 운영에서는 복제 노드나 다른 `mysqlbinlog` 프로세스와 충돌하지 않도록 `--connection-server-id`를 명시적으로 설정하는 것을 권장합니다.
- `--raw` 모드는 기본적으로 원본의 binlog와 같은 이름의 파일을 현재 디렉터리에 씁니다. 파일이 이미 있으면 덮어씁니다. `--result-file`로 독립된 디렉터리나 접두사를 지정하고, 디렉터리에 대한 권한과 용량을 모니터링하세요.
- 원본에서 binlog 암호화를 켰더라도 `mysqlbinlog`로 가져온 사본은 백업 쪽에 암호화되지 않은 형식으로 저장됩니다. 전송 구간에는 TLS를 사용하고, 백업 디렉터리에도 암호화, 접근 제어, 삭제 방지를 적용해야 합니다.

## XtraBackup으로 물리 백업하기

논리 백업이 내보내는 것은 SQL이지만, 물리 백업이 복사하는 것은 MySQL 데이터 파일과 관련 로그 파일입니다. 데이터가 많을수록 물리 백업의 장점이 커집니다. 백업과 복구가 파일 복사에 가까워서 수많은 `INSERT`를 하나씩 재생할 필요가 없기 때문입니다.

Percona XtraBackup은 MySQL 실무에서 자주 쓰는 오픈소스 물리 백업 도구입니다. MySQL이 실행 중일 때 InnoDB / XtraDB 등 스토리지 엔진의 데이터를 백업할 수 있어 운영 환경의 핫 백업에 많이 쓰입니다. 다만 "핫 백업"은 주로 InnoDB 같은 트랜잭션 엔진에 해당하는 이야기입니다. Percona 문서도 InnoDB가 아닌 데이터를 복사할 때는 InnoDB 테이블이 잠긴다고 설명하므로, 스토리지 엔진이 섞인 인스턴스는 영향을 따로 평가해야 합니다.

가장 기본적인 전체 백업 절차는 다음과 같습니다.

```bash
xtrabackup --backup --target-dir=/data/backups/mysql/base
```

백업이 끝났다고 바로 기동에 쓸 수는 없으며, 먼저 prepare를 수행해 데이터 파일을 일관된 상태로 만들어야 합니다.

```bash
xtrabackup --prepare --target-dir=/data/backups/mysql/base
```

`--prepare`는 redo / undo를 적용해 백업 디렉터리의 파일이 일관된 스냅샷이 되도록 합니다. 이 단계는 중단하면 안 됩니다. 이후에 증분 백업을 계속 병합해야 한다면 Percona 문서에 따라 `--apply-log-only`를 사용해 커밋되지 않은 트랜잭션을 롤백하기 전의 상태를 유지해야 합니다.

복구할 때는 MySQL을 중지하고 대상 `datadir`이 비어 있는지 확인해야 합니다.

```bash
systemctl stop mysqld

mv /var/lib/mysql /var/lib/mysql.bak.$(date +%F-%H%M%S)
install -d -o mysql -g mysql /var/lib/mysql

xtrabackup --copy-back --target-dir=/data/backups/mysql/base

chown -R mysql:mysql /var/lib/mysql

systemctl start mysqld
```

이런 명령은 복잡해 보이지 않지만, 실제로 문제가 생기기 쉬운 곳은 버전 호환성입니다. Percona 문서는 분명하게 적고 있습니다. XtraBackup 8.4는 MySQL 8.4와 Percona Server for MySQL 8.4만 지원하고 MySQL 8.0이나 9.x는 지원하지 않으며, MySQL 8.0은 XtraBackup 8.0 계열의 지원 범위를 확인해야 합니다. 운영 환경에서 "버전 번호가 비슷하니까"로 백업과 복구 가능 여부를 판단해서는 안 됩니다.

XtraBackup은 증분 백업도 지원합니다. 예를 들어 전체 백업을 기반으로 변경된 데이터를 이어서 백업합니다.

```bash
xtrabackup \
  --backup \
  --target-dir=/data/backups/mysql/inc1 \
  --incremental-basedir=/data/backups/mysql/base
```

증분 체인의 prepare 순서, 병합 방식, 복구 절차는 실수하기 더 쉽습니다. 팀이 충분히 훈련하기 전에는 복잡한 증분 체인에 복구 능력을 처음부터 맡기지 않는 것이 좋습니다. 더 안정적인 방법은 먼저 "전체 물리 백업 + binlog"로 복구가 되도록 만들고, 이후 데이터 양과 시간 제약에 따라 증분 백업을 추가하는 것입니다.

XtraBackup으로 복구한 뒤에도 PITR을 계속해야 한다면 시작점을 추측해서는 안 됩니다. 백업 디렉터리의 `xtrabackup_binlog_info`에 백업 시점의 binlog 파일과 위치가 기록되어 있습니다.

```bash
cat /data/backups/mysql/base/xtrabackup_binlog_info
```

전체 물리 백업을 복구한 뒤에는 이 파일에 적힌 위치부터 `mysqlbinlog`로 이후 로그를 재생합니다.

## 논리 백업과 물리 백업, 어떻게 고를까?

데이터 양, 복구 목표, 운영 역량에 따라 고를 수 있습니다.

| 상황                                        | 더 적합한 방식                               |
| ------------------------------------------- | -------------------------------------------- |
| 소규모 DB, 테스트 DB, 단일 테이블 내보내기, 환경 간 마이그레이션 | `mysqldump`                                  |
| 백업 내용을 보거나 직접 수정해야 하는 경우  | `mysqldump`                                  |
| 중간 규모의 논리 마이그레이션, 병렬 임포트/익스포트를 원하는 경우 | MySQL Shell Dump Utilities                   |
| 대용량 DB, 짧은 복구 시간, 주로 InnoDB 테이블 | XtraBackup 또는 MySQL Enterprise Backup      |
| 시점 복구가 필요한 경우                     | 전체 백업 + binlog                           |
| 클라우드 DB 인스턴스                        | 클라우드 업체의 스냅샷 / PITR을 우선 사용하고 내보내기로 검증 |

여기서 도구 선택을 너무 거창하게 생각할 필요는 없습니다. 소규모 DB라면 `mysqldump`로 충분하고, 스크립트가 단순하며 문제가 생겨도 원인을 찾기 쉽습니다. 데이터가 늘어나면 SQL 파일 복구가 느리다는 문제가 점점 두드러지므로 그때 물리 백업으로 바꾸는 것이 더 현실적입니다.

가장 나쁜 방안은 대개 한 가지 백업만 하면서 복구 검증은 한 번도 하지 않는 것입니다.

## 복구 훈련은 어떻게 해야 하는가?

백업 스크립트가 성공적으로 실행되었다는 것은 파일이 생성되었다는 뜻일 뿐입니다. 그 파일을 쓸 수 있는지는 복구 훈련으로 답해야 합니다.

최소한의 훈련은 다음 순서로 진행할 수 있습니다.

1. 격리된 서버를 준비하고 같은 메이저 버전의 MySQL을 설치합니다.
2. 가장 최근의 전체 백업과 대응하는 binlog를 가져오고, 복호화 키, 계정, 인증서, 오브젝트 스토리지 접근 방법이 모두 사용 가능한지 확인합니다.
3. 전체 백업을 복구하고 소요 시간을 기록합니다.
4. binlog를 지정한 시점까지 재생하고 소요 시간을 기록합니다.
5. 핵심 DB/테이블 수, 핵심 업무 SQL, 스토어드 프로시저, 이벤트, 트리거, 계정, 롤, 권한을 검증합니다.
6. `charset`, `collation`, `time_zone`, `sql_mode`, 읽기 전용 스위치, 네트워크 격리를 점검하여 복구 인스턴스에 실제 업무 트래픽이 잘못 연결되지 않도록 합니다.
7. 애플리케이션으로 복구 인스턴스에 접속해 읽기 전용 스모크 테스트용 API를 실행합니다.
8. 이번 훈련의 실제 RTO, 복구 가능한 시점, 실패한 단계, 수동 작업을 기록합니다.

검증은 MySQL이 기동되는지만 봐서는 안 됩니다. 적어도 다음과 같은 몇 가지 데이터를 확인해야 합니다.

```sql
-- 핵심 테이블 행 수
SELECT COUNT(*) FROM order_db.orders;

-- 가장 최근 쓰기 시각
SELECT MAX(created_at) FROM order_db.orders;

-- 스토어드 프로시저와 함수
SHOW PROCEDURE STATUS WHERE Db = 'order_db';
SHOW FUNCTION STATUS WHERE Db = 'order_db';

-- 이벤트
SHOW EVENTS FROM order_db;

-- 트리거
SHOW TRIGGERS FROM order_db;

-- 계정, 롤, 권한
SELECT user, host FROM mysql.user;
SHOW GRANTS FOR 'app_user'@'%';

-- 핵심 환경 파라미터
SELECT
  @@character_set_server,
  @@collation_server,
  @@time_zone,
  @@sql_mode,
  @@read_only,
  @@super_read_only;
```

비즈니스에 대사(Reconciliation) 테이블, 거래 내역 테이블, 재고 테이블이 있다면 이 테이블들을 우선 검증해야 합니다. 복구 훈련의 목표는 구체적입니다. "백업에 객체가 빠져 있다, binlog 파일이 없다, 권한을 복구할 수 없다, 임포트 시간이 예상을 훨씬 넘는다" 같이 사고 때 더 크게 번질 문제를 최대한 일찍 발견하는 것입니다.

## 흔한 오해

**오해 1: 슬레이브가 있으니 백업은 필요 없다.**

슬레이브는 읽기/쓰기 트래픽을 넘겨받을 수는 있지만 실수로 인한 삭제·수정은 막지 못합니다. 잘못된 SQL이 동기화되고 나면 슬레이브도 잘못된 상태가 됩니다. 지연 슬레이브(Delayed Replica)는 대응할 시간을 조금 벌어 주지만 오프라인 백업을 대체하지는 못합니다.

**오해 2: 데이터만 백업하고 binlog는 백업하지 않는다.**

이렇게 하면 기껏해야 전체 백업 시점까지만 복구할 수 있습니다. 전체 백업 이후부터 사고 발생 전까지의 쓰기는 되찾을 수 없고, RPO가 백업 주기만큼 늘어납니다.

**오해 3: 백업 파일을 데이터베이스와 같은 서버에 둔다.**

디스크가 손상되거나, 데이터센터에 장애가 나거나, 디렉터리를 잘못 지우면 데이터와 백업이 함께 사라질 수 있습니다. 최소한 독립된 스토리지로 복사해야 하며, 중요한 업무라면 다른 데이터센터나 오브젝트 스토리지도 고려해야 합니다.

**오해 4: 백업 스크립트에 실패 알림이 없다.**

백업 디렉터리에 오래된 파일이 있다고 해서 가장 최근 백업이 성공했다는 뜻은 아닙니다. 스크립트는 종료 코드, 파일 크기, 생성 시각, 체크섬을 확인하고 실패하면 담당자에게 알려야 합니다.

**오해 5: 복구를 한 번도 해 보지 않는다.**

복구 훈련이 없는 백업은 평소에는 가장 편해 보이지만 사고가 났을 때는 가장 비쌉니다. 복구 절차를 오래 실행해 보지 않았을수록 버전, 권한, 경로, 디스크 여유 공간, 도구 파라미터 때문에 막히기 쉽습니다.

**오해 6: 체크섬이 통과하면 복구할 수 있다.**

체크섬은 복사와 저장 과정에서 파일이 손상되지 않았을 가능성이 높다는 것만 알려 줄 뿐입니다. SQL이 문제없이 임포트된다는 것, 물리 백업이 기동된다는 것, 권한 객체가 모두 갖춰졌다는 것, binlog 체인이 연속적이라는 것까지 보장하지는 않습니다. 복구 능력은 복구 훈련으로만 증명할 수 있습니다.

**오해 7: 백업 파일을 누구나 수정하고 삭제할 수 있다.**

백업이 운영 계정과 같은 권한을 쓰거나 일반 운영 스크립트가 직접 덮어쓰고 삭제할 수 있다면, 실수로 인한 삭제, 랜섬웨어, 스크립트 버그가 발생했을 때 백업도 같이 무력화될 수 있습니다. 중요한 업무라면 최소한 계정이 분리되고, 장애 도메인이 분리되고, 버전 관리나 변경 불가(Immutable) 정책이 적용된 사본을 한 부 이상 두고 삭제 권한을 제한해야 합니다.

## 바로 적용할 수 있는 기본 방안

준비된 방안이 없다면 다음 구성으로 시작할 수 있습니다.

- 업무 DB가 주로 InnoDB이고 데이터 양이 많지 않은 경우: 매일 `mysqldump --single-transaction --routines --events --triggers --source-data=2`로 전체 백업을 하고 7~30일간 보관하며, binlog도 같은 기간만큼 보관합니다.
- 데이터 양이 늘어난 경우: 매일 또는 매주 XtraBackup 전체 백업을 하고, 업무 쓰기량에 따라 증분 백업을 추가할지 결정하며, binlog는 별도로 백업합니다.
- 백업을 디스크에 저장한 뒤 체크섬을 계산하고 독립된 스토리지로 복사합니다. 중요한 업무라면 암호화되고, 계정이 분리되고, 버전 관리나 변경 불가 정책이 적용된 사본을 한 부 더 보관합니다.
- 사용 가능한 가장 최신 전체 백업 시각, 아카이브된 가장 최신 binlog 시각, binlog 파일의 연속성, 아카이브 프로세스 상태를 모니터링합니다.
- 최소 한 달에 한 번은 복구 훈련을 하고, 핵심 업무는 대규모 프로모션, 마이그레이션, 버전 업그레이드 전에 추가로 한 번 더 수행합니다.
- 복구 runbook을 작성합니다. 담당자, 백업 위치, 복호화 방법, 복구 명령, binlog 시작점을 찾는 방법, 격리된 복구 환경, 검증 SQL, 롤백 설명을 포함합니다.

여기 나온 주기는 출발점일 뿐 정답이 아닙니다. 금융, 주문, 결제, 의료 같은 데이터는 RPO/RTO 요구가 더 엄격하고, 내부 리포트나 로그 분석 DB는 보통 완화할 수 있습니다. 백업 전략은 인터넷의 템플릿이 아니라 비즈니스 손실에 맞춰 정해야 합니다.

## 참고 자료

- [MySQL Reference Manual: mysqldump](https://dev.mysql.com/doc/refman/8.4/en/mysqldump.html)
- [MySQL Reference Manual: mysqlbinlog](https://dev.mysql.com/doc/refman/8.4/en/mysqlbinlog.html)
- [MySQL Reference Manual: Using mysqlbinlog to Back Up Binary Log Files](https://dev.mysql.com/doc/refman/8.4/en/mysqlbinlog-backup.html)
- [MySQL Reference Manual: Point-in-Time Recovery](https://dev.mysql.com/doc/refman/8.4/en/point-in-time-recovery-binlog.html)
- [MySQL Reference Manual: Binary Logging Options and Variables](https://dev.mysql.com/doc/refman/8.4/en/replication-options-binary-log.html)
- [MySQL Shell 8.4: Instance Dump Utility, Schema Dump Utility, and Table Dump Utility](https://dev.mysql.com/doc/mysql-shell/8.4/en/mysql-shell-utilities-dump-instance-schema.html)
- [MySQL Shell 8.4: Dump Loading Utility](https://dev.mysql.com/doc/mysql-shell/8.4/en/mysql-shell-utilities-load-dump.html)
- [MySQL Reference Manual: MySQL Releases: Innovation and LTS](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html)
- [Percona XtraBackup 8.4 Documentation](https://docs.percona.com/percona-xtrabackup/8.4/index.html)
- [Percona XtraBackup 8.4: Prepare a full backup](https://docs.percona.com/percona-xtrabackup/8.4/prepare-full-backup.html)
- [Percona XtraBackup 8.4: Index of files created by Percona XtraBackup](https://docs.percona.com/percona-xtrabackup/8.4/xtrabackup-files.html)
- [Percona XtraBackup 8.0 Supported Versions](https://docs.percona.com/percona-xtrabackup/8.0/supported-versions.html)
