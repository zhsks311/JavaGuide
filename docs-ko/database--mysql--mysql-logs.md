---
title: MySQL 3대 로그(binlog, redo log, undo log) 상세 설명
description: MySQL 3대 로그인 binlog, redo log, undo log의 역할과 원리를 깊이 있게 분석하고, 2단계 커밋(Two-Phase Commit)으로 데이터 일관성을 보장하는 메커니즘과 크래시 복구 및 주-복제(Replication)에서 로그가 쓰이는 방식을 설명합니다.
category: 데이터베이스
tag:
  - MySQL
head:
  - - meta
    - name: keywords
      content: MySQL 로그,binlog,redo log,undo log,2단계 커밋,크래시 복구,주-복제,WAL,트랜잭션 로그
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/mysql-logs.md

> 이 글은 공식 계정 '프로그래머 아싱'의 투고이며, JavaGuide가 내용을 보완했습니다.

## 서문

MySQL 로그는 크게 에러 로그, 쿼리 로그, 슬로우 쿼리 로그, 트랜잭션 로그, 바이너리 로그로 나뉩니다. 이 중 특히 중요한 것은 바이너리 로그인 binlog(아카이브 로그)와 트랜잭션 로그인 redo log(리두 로그), undo log(롤백 로그)입니다.

![](https://oss.javaguide.cn/github/javaguide/01.png)

이번 글에서는 redo log(리두 로그), binlog(아카이브 로그), 2단계 커밋, undo log(롤백 로그)에 대해 이야기해 보겠습니다.

## redo log

redo log(리두 로그)는 InnoDB 스토리지 엔진에만 있는 로그로, MySQL이 크래시 복구 능력을 갖게 해 줍니다.

예를 들어 MySQL 인스턴스가 죽거나 다운되었을 때, 재시작하면 InnoDB 스토리지 엔진이 redo log를 사용해 데이터를 복구하여 데이터의 영속성과 무결성을 보장합니다.

![](https://oss.javaguide.cn/github/javaguide/02.png)

MySQL에서 데이터는 페이지 단위로 관리됩니다. 레코드 하나를 조회하면 디스크에서 한 페이지 분량의 데이터를 읽어 오는데, 이렇게 읽어 온 데이터를 데이터 페이지라고 하며 `Buffer Pool`에 올라갑니다.

이후의 조회는 먼저 `Buffer Pool`에서 찾고, 적중하지 못했을 때만 디스크에서 로드하므로 디스크 IO 비용이 줄어들고 성능이 향상됩니다.

테이블 데이터를 업데이트할 때도 마찬가지입니다. 업데이트할 데이터가 `Buffer Pool`에 있으면 `Buffer Pool`에서 바로 업데이트합니다.

그런 다음 "어떤 데이터 페이지에 어떤 수정을 했는지"를 리두 로그 버퍼(`redo log buffer`)에 기록하고, 이어서 redo log 파일로 플러시(flush)합니다.

![](https://oss.javaguide.cn/github/javaguide/03.png)

> 그림 오탈자 안내: 4단계의 "redo log buffe를 비우고 redo 로그에 플러시"라는 문구에서 buffe는 buffer가 맞습니다.

이상적으로는 트랜잭션이 커밋되자마자 플러시가 이루어지지만, 실제로 플러시 시점은 설정된 정책에 따라 결정됩니다.

> 팁: redo 레코드 하나는 "테이블스페이스 번호 + 데이터 페이지 번호 + 오프셋 + 수정 데이터 길이 + 실제 수정된 데이터"로 구성됩니다.

### 플러시 시점

InnoDB 스토리지 엔진에서 **redo log buffer**(리두 로그 버퍼)는 redo log를 임시로 담아 두는 메모리 영역입니다. 트랜잭션의 영속성과 데이터 일관성을 보장하기 위해 InnoDB는 특정 시점에 이 버퍼의 로그 데이터를 디스크의 redo log 파일로 플러시합니다. 이 시점은 다음 여섯 가지로 정리할 수 있습니다.

1. **트랜잭션 커밋 시(가장 핵심)**: 트랜잭션이 커밋되면 log buffer의 redo log가 디스크로 플러시됩니다(`innodb_flush_log_at_trx_commit` 파라미터로 제어할 수 있으며, 뒤에서 다룹니다).
2. **redo log buffer 공간이 부족할 때**: 버퍼가 가득 차서 사용자 스레드가 블로킹되는 것을 막기 위한 InnoDB의 능동적인 용량 관리 전략입니다.
   - redo log buffer의 사용량이 전체 용량의 **절반(50%)**을 넘으면 백그라운드 스레드가 이 부분의 로그를 **능동적으로** 디스크에 플러시하여 이후 로그를 쓸 공간을 확보합니다. 일종의 "비 오기 전에 우산 준비하기" 식의 최적화입니다.
   - 대형 트랜잭션이나 I/O 폭주 때문에 버퍼가 **완전히 가득 차면**, 새 로그를 쓰려는 모든 사용자 스레드가 **블로킹**되고 사용 가능한 공간이 생길 때까지 강제로 동기 플러시가 한 번 수행됩니다. 이런 상황은 데이터베이스 성능에 영향을 주므로 가능한 한 피해야 합니다.
3. **체크포인트(Checkpoint)가 발생할 때**: Checkpoint는 InnoDB가 크래시 복구 시간을 단축하기 위해 설계한 핵심 메커니즘입니다. Checkpoint가 발생하면 InnoDB는 해당 체크포인트 이전의 모든 더티 페이지를 디스크에 써야 합니다. **Write-Ahead Logging (WAL)** 원칙에 따라 데이터 페이지를 디스크에 쓰기 전에 해당 redo log가 먼저 디스크에 기록되어 있어야 합니다. 따라서 Checkpoint 작업을 수행하면 관련 redo log도 반드시 디스크로 플러시된 상태가 됩니다.
4. **백그라운드 스레드의 주기적 플러시**: InnoDB에는 백그라운드 master thread가 있어 대략 1초에 한 번씩 정기 작업을 수행하는데, 여기에 redo log buffer의 로그를 디스크로 플러시하는 작업이 포함됩니다. 이 메커니즘은 `innodb_flush_log_at_trx_commit`을 0 또는 2로 설정했을 때의 주된 영속성 보장 수단입니다.
5. **서버 정상 종료 시**: MySQL 서버가 정상적으로 종료되는 과정에서 InnoDB는 이미 커밋된 모든 트랜잭션의 데이터를 온전히 보존하기 위해 마지막 플러시를 수행하여, redo log buffer에 남아 있는 모든 로그를 비우고 디스크 파일에 씁니다.
6. **binlog 전환 시**: binlog를 켠 상태에서 MySQL이 `innodb_flush_log_at_trx_commit=1`과 `sync_binlog=1`의 이른바 "더블 원(1)" 설정을 사용하는 경우, redo log와 binlog 간 상태의 일관성(크래시 복구 또는 주-복제를 위해)을 보장하기 위해, binlog 파일이 가득 차거나 수동으로 flush logs를 실행해 전환할 때 redo log 플러시가 발생합니다.

요컨대 InnoDB는 여러 상황에서 리두 로그를 플러시하여 데이터의 영속성과 일관성을 보장합니다.

올바른 플러시 정책 `innodb_flush_log_at_trx_commit`을 설정하는 데 주의해야 합니다. MySQL에 설정된 플러시 정책에 따라 MySQL이 다운된 후 약간의 데이터 유실이 발생할 수 있습니다.

`innodb_flush_log_at_trx_commit`의 값은 3가지이며, 따라서 플러시 정책도 3가지입니다.

- **0**: 0으로 설정하면 트랜잭션을 커밋할 때마다 플러시하지 않습니다. 성능은 가장 좋지만 가장 안전하지 않습니다. MySQL이 죽거나 다운되면 최근 1초 동안의 트랜잭션을 잃을 수 있기 때문입니다.
- **1**: 1로 설정하면 트랜잭션을 커밋할 때마다 플러시를 수행합니다. 성능은 가장 낮지만 가장 안전합니다. 트랜잭션 커밋이 성공했다면 redo log 레코드가 반드시 디스크에 있으므로 어떤 데이터도 유실되지 않습니다.
- **2**: 2로 설정하면 트랜잭션을 커밋할 때마다 log buffer의 redo log 내용을 page cache(파일 시스템 캐시)에만 씁니다. page cache는 파일을 캐싱하는 전용 영역이며, 여기서 캐싱되는 파일이 바로 redo log 파일입니다. 이 방식은 성능과 안전성 모두 앞의 두 가지 사이에 있습니다.

플러시 정책 `innodb_flush_log_at_trx_commit`의 기본값은 1이며, 1로 설정해야만 어떤 데이터도 잃지 않습니다. 트랜잭션의 영속성을 보장하려면 반드시 1로 설정해야 합니다.

또한 InnoDB 스토리지 엔진에는 백그라운드 스레드가 있어서, `1`초마다 `redo log buffer`의 내용을 파일 시스템 캐시(`page cache`)에 쓰고 `fsync`를 호출해 디스크로 플러시합니다.

![](https://oss.javaguide.cn/github/javaguide/04.png)

즉, 커밋되지 않은 트랜잭션의 redo log 레코드도 플러시될 수 있습니다.

**왜 그럴까요?**

트랜잭션이 실행되는 동안 redo log 레코드는 `redo log buffer`에 기록되고, 이 redo log 레코드들이 백그라운드 스레드에 의해 플러시되기 때문입니다.

![](https://oss.javaguide.cn/github/javaguide/05.png)

백그라운드 스레드가 초당 `1`회 수행하는 폴링 외에도, `redo log buffer`가 차지하는 공간이 `innodb_log_buffer_size`의 절반에 도달하려 할 때 백그라운드 스레드가 능동적으로 플러시하는 경우가 있습니다.

아래는 플러시 정책별 흐름도입니다.

#### innodb_flush_log_at_trx_commit=0

![](https://oss.javaguide.cn/github/javaguide/06.png)

`0`일 때는 MySQL이 죽거나 다운되면 `1`초 분량의 데이터가 유실될 수 있습니다.

#### innodb_flush_log_at_trx_commit=1

![](https://oss.javaguide.cn/github/javaguide/07.png)

`1`일 때는 트랜잭션 커밋이 성공했다면 redo log 레코드가 반드시 디스크에 있으므로 어떤 데이터도 유실되지 않습니다.

트랜잭션 실행 중에 MySQL이 죽거나 다운되어 이 부분의 로그가 사라지더라도, 트랜잭션이 커밋되지 않았으므로 로그가 사라져도 손실이 없습니다.

#### innodb_flush_log_at_trx_commit=2

![](https://oss.javaguide.cn/github/javaguide/09.png)

`2`일 때는 트랜잭션 커밋이 성공해도 `redo log buffer`의 내용은 파일 시스템 캐시(`page cache`)에만 기록됩니다.

MySQL만 죽은 경우에는 데이터 유실이 전혀 없지만, 서버가 다운되면 `1`초 분량의 데이터가 유실될 수 있습니다.

### 로그 파일 그룹

디스크에 저장되는 redo log 파일은 하나가 아니라 **로그 파일 그룹** 형태로 존재하며, 각 `redo` 로그 파일의 크기는 모두 같습니다.

예를 들어 한 그룹을 `4`개의 파일로 구성하고 각 파일 크기를 `1GB`로 설정하면, redo log 로그 파일 그룹 전체는 `4G`의 내용을 기록할 수 있습니다.

이 그룹은 환형 배열 형태를 사용합니다. 처음부터 쓰기 시작해 끝까지 쓰면 다시 처음으로 돌아가 순환하며 쓰는데, 아래 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/10.png)

이 **로그 파일 그룹**에는 중요한 속성이 두 가지 더 있는데, `write pos`와 `checkpoint`입니다.

- **write pos**는 현재 기록하는 위치로, 쓰면서 뒤로 이동합니다.
- **checkpoint**는 현재 지워야 하는 위치로, 역시 뒤로 이동합니다.

redo log 레코드를 **로그 파일 그룹**에 플러시할 때마다 `write pos` 위치가 뒤로 이동하며 갱신됩니다.

MySQL이 **로그 파일 그룹**을 로드해 데이터를 복구할 때마다 로드가 끝난 redo log 레코드는 지워지고 `checkpoint`가 뒤로 이동하며 갱신됩니다.

`write pos`와 `checkpoint` 사이의 비어 있는 부분은 새로운 redo log 레코드를 쓰는 데 사용할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/11.png)

`write pos`가 `checkpoint`를 따라잡으면 **로그 파일 그룹**이 가득 찼다는 뜻이므로 더 이상 새로운 redo log 레코드를 쓸 수 없습니다. 이때 MySQL은 작업을 멈추고 일부 레코드를 지워 `checkpoint`를 앞으로 밀어야 합니다.

![](https://oss.javaguide.cn/github/javaguide/12.png)

MySQL 8.0.30부터는 로그 파일 그룹에 약간의 변화가 있습니다.

> The innodb_redo_log_capacity variable supersedes the innodb_log_files_in_group and innodb_log_file_size variables, which are deprecated. When the innodb_redo_log_capacity setting is defined, the innodb_log_files_in_group and innodb_log_file_size settings are ignored; otherwise, these settings are used to compute the innodb_redo_log_capacity setting (innodb_log_files_in_group \* innodb_log_file_size = innodb_redo_log_capacity). If none of those variables are set, redo log capacity is set to the innodb_redo_log_capacity default value, which is 104857600 bytes (100MB). The maximum redo log capacity is 128GB.

> Redo log files reside in the #innodb_redo directory in the data directory unless a different directory was specified by the innodb_log_group_home_dir variable. If innodb_log_group_home_dir was defined, the redo log files reside in the #innodb_redo directory in that directory. There are two types of redo log files, ordinary and spare. Ordinary redo log files are those being used. Spare redo log files are those waiting to be used. InnoDB tries to maintain 32 redo log files in total, with each file equal in size to 1/32 \* innodb_redo_log_capacity; however, file sizes may differ for a time after modifying the innodb_redo_log_capacity setting.

즉, MySQL 8.0.30 이전에는 `innodb_log_files_in_group`과 `innodb_log_file_size`로 로그 파일 그룹의 파일 수와 파일 크기를 설정할 수 있었지만, MySQL 8.0.30 이후 버전에서는 이 두 변수가 deprecated되어 지정하더라도 `innodb_redo_log_capacity` 값을 계산하는 데에만 쓰입니다. 그리고 로그 파일 그룹의 파일 수는 32개로 고정되며, 파일 크기는 `innodb_redo_log_capacity / 32`가 됩니다.

이 변화는 직접 검증해 볼 수 있습니다.

먼저 설정 파일을 만들어 `innodb_log_files_in_group`과 `innodb_log_file_size` 값을 설정합니다.

```properties
[mysqld]
innodb_log_file_size = 10485760
innodb_log_files_in_group = 64
```

docker로 MySQL 8.0.32 컨테이너를 실행합니다.

```bash
docker run -d -p 3312:3309 -e MYSQL_ROOT_PASSWORD=your-password -v /path/to/your/conf:/etc/mysql/conf.d --name
MySQL830 mysql:8.0.32
```

이제 시작 로그를 살펴보겠습니다.

```plain
2023-08-03T02:05:11.720357Z 0 [Warning] [MY-013907] [InnoDB] Deprecated configuration parameters innodb_log_file_size and/or innodb_log_files_in_group have been used to compute innodb_redo_log_capacity=671088640. Please use innodb_redo_log_capacity instead.
```

이를 통해 `innodb_log_files_in_group`과 `innodb_log_file_size` 두 변수가 `innodb_redo_log_capacity`를 계산하는 데 쓰이며 이미 deprecated되었음을 알 수 있습니다.

이번에는 로그 파일 그룹의 파일 수가 몇 개인지 확인해 보겠습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/images/redo-log.png)

정확히 32개이고, 각 로그 파일의 크기는 `671088640 / 32 = 20971520`임을 확인할 수 있습니다.

따라서 MySQL 8.0.30 이후 버전을 사용할 때는 `innodb_redo_log_capacity` 변수로 로그 파일 그룹을 설정하는 것을 권장합니다.

### redo log 정리

redo log의 역할과 플러시 시점, 저장 형태는 이제 모두 이해하셨을 것입니다.

이제 한 가지 질문을 생각해 보겠습니다. **수정된 데이터 페이지를 매번 그대로 디스크에 플러시하면 되는데, redo log가 왜 필요할까요?**

둘 다 디스크에 쓰는 것인데 차이는 어디에 있을까요?

```java
1 Byte = 8bit
1 KB = 1024 Byte
1 MB = 1024 KB
1 GB = 1024 MB
1 TB = 1024 GB
```

사실 데이터 페이지의 크기는 `16KB`이고 플러시는 비교적 시간이 오래 걸립니다. 데이터 페이지에서 몇 `Byte`만 수정했을 뿐인데 완전한 데이터 페이지를 플러시할 필요가 있을까요?

게다가 데이터 페이지 플러시는 랜덤 쓰기입니다. 하나의 데이터 페이지가 디스크 파일의 임의 위치에 있을 수 있기 때문에 성능이 매우 나쁩니다.

redo log를 쓰는 경우 한 행의 레코드는 수십 `Byte` 정도이고, 테이블스페이스 번호, 데이터 페이지 번호, 디스크 파일 오프셋, 갱신 값만 담고 있으며 순차 쓰기이기까지 하므로 플러시 속도가 매우 빠릅니다.

따라서 redo log 형태로 수정 내용을 기록하면 데이터 페이지를 직접 플러시하는 방식보다 성능이 훨씬 뛰어나고, 데이터베이스의 동시성 처리 능력도 더 강해집니다.

> 사실 메모리의 데이터 페이지도 특정 시점에는 플러시됩니다. 이를 페이지 병합이라고 부르며, `Buffer Pool`을 다룰 때 자세히 설명하겠습니다.

## binlog

redo log는 물리 로그로, 기록 내용이 "어떤 데이터 페이지에 어떤 수정을 했는지"이며 InnoDB 스토리지 엔진에 속합니다.

반면 binlog는 논리 로그로, 기록 내용이 구문의 원래 논리입니다. 예를 들면 "ID=2인 행의 c 필드에 1을 더한다"와 같은 식이며 `MySQL Server` 계층에 속합니다.

어떤 스토리지 엔진을 쓰든 테이블 데이터 업데이트가 발생하기만 하면 binlog 로그가 생성됩니다.

그렇다면 binlog는 도대체 무엇에 쓰는 것일까요?

MySQL 데이터베이스의 **데이터 백업, 주-대기(Master-Standby), 주-주(Master-Master), 주-복제(Master-Slave)**는 모두 binlog 없이는 불가능하며, binlog에 의존해 데이터를 동기화하고 데이터 일관성을 보장한다고 할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/01-20220305234724956.png)

binlog는 데이터를 업데이트하는 모든 논리적 작업을 기록하며, 순차 쓰기입니다.

### 기록 포맷

binlog 로그에는 세 가지 포맷이 있으며 `binlog_format` 파라미터로 지정할 수 있습니다.

- **statement**
- **row**
- **mixed**

`statement`로 지정하면 기록되는 내용은 `SQL` 구문 원문입니다. 예를 들어 `update T set update_time=now() where id=1`을 실행하면 기록 내용은 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/02-20220305234738688.png)

데이터를 동기화할 때는 기록된 `SQL` 구문을 실행하는데, 여기에는 문제가 있습니다. `update_time=now()`는 현재 시스템 시간을 가져오므로 그대로 실행하면 원본 DB와 데이터가 달라집니다.

이런 문제를 해결하려면 `row`로 지정해야 합니다. 기록 내용이 단순한 `SQL` 구문이 아니라 작업의 구체적인 데이터까지 포함하며, 기록 내용은 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/03-20220305234742460.png)

`row` 포맷으로 기록된 내용은 상세 정보를 바로 볼 수 없으며 `mysqlbinlog` 도구로 파싱해야 합니다.

`update_time=now()`가 구체적인 시간 `update_time=1627112756247`로 바뀌었고, 조건 뒤의 @1, @2, @3은 해당 행 데이터의 1번째~3번째 필드의 원래 값입니다(**이 테이블에 필드가 3개뿐이라고 가정**).

이렇게 하면 동기화되는 데이터의 일관성을 보장할 수 있으므로, 보통은 `row`로 지정합니다. 이는 데이터베이스의 복구와 동기화에 더 나은 신뢰성을 제공합니다.

하지만 이 포맷은 기록에 더 큰 용량이 필요해 공간을 많이 차지하고, 복구와 동기화 시 IO 자원을 더 많이 소모하여 실행 속도에 영향을 줍니다.

그래서 절충안으로 `mixed`가 있습니다. 기록 내용은 앞의 두 가지를 섞은 형태입니다.

MySQL은 해당 `SQL` 구문이 데이터 불일치를 일으킬 가능성이 있는지 판단해서, 가능성이 있으면 `row` 포맷을, 그렇지 않으면 `statement` 포맷을 사용합니다.

### 쓰기 메커니즘

binlog의 쓰기 시점도 아주 단순합니다. 트랜잭션이 실행되는 동안 먼저 로그를 `binlog cache`에 쓰고, 트랜잭션이 커밋될 때 `binlog cache`를 binlog 파일에 씁니다.

하나의 트랜잭션의 binlog는 쪼갤 수 없으므로 트랜잭션이 아무리 크더라도 한 번에 쓰는 것을 보장해야 합니다. 그래서 시스템은 각 스레드에 메모리 블록을 `binlog cache`로 할당합니다.

`binlog_cache_size` 파라미터로 스레드 하나의 binlog cache 크기를 제어할 수 있으며, 저장할 내용이 이 파라미터를 넘으면 디스크(`Swap`)에 임시 저장해야 합니다.

binlog 로그 플러시 흐름은 다음과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/04-20220305234747840.png)

- **위 그림의 write는 로그를 파일 시스템의 page cache에 쓰는 것을 의미하며, 데이터를 디스크에 영속화한 것은 아니므로 속도가 빠릅니다.**
- **위 그림의 fsync가 데이터를 디스크에 영속화하는 작업입니다.**

`write`와 `fsync`의 시점은 `sync_binlog` 파라미터로 제어할 수 있으며 기본값은 `1`입니다.

`0`이면 트랜잭션을 커밋할 때마다 `write`만 수행하고, `fsync`를 언제 실행할지는 시스템이 알아서 판단합니다.

![](https://oss.javaguide.cn/github/javaguide/05-20220305234754405.png)

성능은 향상되지만 서버가 다운되면 `page cache`에 있던 binlog가 유실됩니다.

안전을 위해 `1`로 설정할 수 있으며, 이는 트랜잭션을 커밋할 때마다 `fsync`를 실행한다는 뜻으로 **redo log 로그 플러시 흐름**과 같습니다.

마지막으로 절충 방식도 있습니다. `N(N>1)`으로 설정하면 트랜잭션을 커밋할 때마다 `write`하되, `N`개의 트랜잭션이 누적된 뒤에 `fsync`합니다.

![](https://oss.javaguide.cn/github/javaguide/06-20220305234801592.png)

IO 병목이 발생하는 환경에서는 `sync_binlog`를 비교적 큰 값으로 설정하면 성능을 높일 수 있습니다.

마찬가지로 서버가 다운되면 최근 `N`개 트랜잭션의 binlog 로그가 유실됩니다.

## 2단계 커밋

redo log(리두 로그)는 InnoDB 스토리지 엔진이 크래시 복구 능력을 갖게 해 줍니다.

binlog(아카이브 로그)는 MySQL 클러스터 아키텍처의 데이터 일관성을 보장합니다.

둘 다 영속성을 보장하는 수단이지만 중점이 다릅니다.

업데이트 구문을 실행하는 과정에서는 redo log와 binlog 두 로그가 모두 기록됩니다. 기본 트랜잭션 단위로 볼 때 redo log는 트랜잭션 실행 중에 계속 기록될 수 있지만 binlog는 트랜잭션을 커밋할 때만 기록되므로, redo log와 binlog의 쓰기 시점은 서로 다릅니다.

![](https://oss.javaguide.cn/github/javaguide/01-20220305234816065.png)

본론으로 돌아와서, redo log와 binlog 두 로그 사이의 논리가 일치하지 않으면 어떤 문제가 생길까요?

`update` 구문을 예로 들어 보겠습니다. `id=2`인 레코드의 필드 `c` 값이 `0`이고 이를 `1`로 업데이트한다고 가정하면, `SQL` 구문은 `update T set c=1 where id=2`입니다.

실행 과정에서 redo log를 다 쓴 뒤 binlog를 쓰는 도중에 예외가 발생하면 어떻게 될까요?

![](https://oss.javaguide.cn/github/javaguide/02-20220305234828662.png)

binlog를 다 쓰기 전에 예외가 발생했으므로 binlog에는 해당 수정 기록이 없습니다. 그래서 나중에 binlog 로그로 데이터를 복구하면 이번 업데이트가 빠지게 되어 복구된 이 행의 `c` 값은 `0`이 됩니다. 반면 원본 DB는 redo log 로그로 복구되어 이 행의 `c` 값이 `1`이므로 결국 데이터가 불일치합니다.

![](https://oss.javaguide.cn/github/javaguide/03-20220305235104445.png)

두 로그 사이의 논리적 일관성 문제를 해결하기 위해 InnoDB 스토리지 엔진은 **2단계 커밋** 방식을 사용합니다.

원리는 간단합니다. redo log의 쓰기를 `prepare`와 `commit`이라는 두 단계로 나누는 것이며, 이것이 바로 **2단계 커밋**입니다.

![](https://oss.javaguide.cn/github/javaguide/04-20220305234956774.png)

**2단계 커밋**을 사용하면 binlog를 쓰는 중에 예외가 발생해도 영향이 없습니다. MySQL이 redo log 로그로 데이터를 복구할 때 redo log가 아직 `prepare` 단계이고 대응하는 binlog 로그가 없음을 발견하면 해당 트랜잭션을 롤백하기 때문입니다.

![](https://oss.javaguide.cn/github/javaguide/05-20220305234937243.png)

다른 시나리오를 보겠습니다. redo log를 `commit` 단계로 설정하다가 예외가 발생하면 트랜잭션이 롤백될까요?

![](https://oss.javaguide.cn/github/javaguide/06-20220305234907651.png)

롤백되지 않습니다. 위 그림에서 박스로 표시한 로직을 실행합니다. redo log가 `prepare` 단계이기는 하지만 트랜잭션 `id`로 대응하는 binlog 로그를 찾을 수 있으므로 MySQL은 완전하다고 판단하여 트랜잭션을 커밋하고 데이터를 복구합니다.

## undo log

> 이 부분은 JavaGuide가 보충한 내용입니다.

각 트랜잭션이 데이터에 가하는 수정은 모두 undo log에 기록됩니다. 트랜잭션 실행 중 오류가 발생하거나 롤백이 필요할 때 MySQL은 undo log를 이용해 데이터를 트랜잭션 시작 이전 상태로 되돌릴 수 있습니다.

undo log는 논리 로그로 SQL 구문을 기록합니다. 예를 들어 트랜잭션이 DELETE 구문을 실행하면 undo log에는 그에 대응하는 INSERT 구문이 기록됩니다. 또한 undo log도 영속성 보호가 필요하기 때문에 undo log의 정보는 redo log에도 기록됩니다. 그리고 undo-log 자체는 삭제·정리되는데, 예를 들어 INSERT 작업은 트랜잭션 커밋 후 바로 지울 수 있고, UPDATE/DELETE 작업은 트랜잭션을 커밋해도 즉시 삭제되지 않고 history list에 추가되어 백그라운드 스레드 purge가 정리합니다.

undo log는 segment(세그먼트) 방식으로 기록됩니다. 각 undo 작업은 기록될 때 하나의 **undo log segment**(undo 로그 세그먼트)를 차지하며, undo log segment는 **rollback segment**(롤백 세그먼트)에 포함됩니다. 트랜잭션이 시작되면 해당 트랜잭션에 rollback segment를 하나 할당해야 합니다. 각 rollback segment에는 1024개의 undo log segment가 있어 여러 동시 트랜잭션의 롤백 요구를 관리하는 데 도움이 됩니다.

일반적으로 **rollback segment header**(보통 롤백 세그먼트의 첫 번째 페이지)가 rollback segment를 관리합니다. rollback segment header는 rollback segment의 일부이며 보통 롤백 세그먼트의 첫 번째 페이지에 있습니다. **history list**는 rollback segment header의 일부로, 이미 커밋되었지만 아직 정리(purge)되지 않은 모든 트랜잭션의 undo log를 기록하는 것이 주된 역할입니다. 이 리스트 덕분에 purge 스레드는 더 이상 필요 없는 undo log 레코드를 찾아 정리할 수 있습니다.

또한 `MVCC`의 구현은 **숨겨진 필드, Read View, undo log**에 의존합니다. 내부 구현에서 InnoDB는 데이터 행의 `DB_TRX_ID`와 `Read View`로 데이터의 가시성을 판단하며, 보이지 않으면 데이터 행의 `DB_ROLL_PTR`을 통해 undo log의 과거 버전을 찾습니다. 각 트랜잭션이 읽는 데이터 버전은 서로 다를 수 있으며, 같은 트랜잭션 안에서 사용자는 해당 트랜잭션이 `Read View`를 생성하기 전에 이미 커밋된 수정과 그 트랜잭션 자신이 한 수정만 볼 수 있습니다.

## 정리

> 이 부분은 JavaGuide가 보충한 내용입니다.

MySQL InnoDB 엔진은 **redo log(리두 로그)**로 트랜잭션의 **영속성**을 보장하고, **undo log(롤백 로그)**로 트랜잭션의 **원자성**을 보장합니다.

MySQL 데이터베이스의 **데이터 백업, 주-대기, 주-주, 주-복제**는 모두 binlog 없이는 불가능하며, binlog에 의존해 데이터를 동기화하고 데이터 일관성을 보장합니다.

## 참고

- 《MySQL 실전 45강》(중국어 도서)
- 《밑바닥부터 MySQL 실전 최적화 고수 되기》(중국어 도서)
- 《MySQL은 어떻게 돌아가는가: 근본부터 이해하는 MySQL》(중국어 도서)
- 《MySQL 기술: InnoDB 스토리지 엔진》(중국어 도서)
