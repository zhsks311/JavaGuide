---
title: "MySQL 데이터를 Elasticsearch로 동기화하기: 주요 방안과 일관성 처리"
description: MySQL 데이터를 Elasticsearch로 동기화하는 방안을 상세히 설명합니다. 애플리케이션 계층 이중 쓰기, 주기적 동기화, Canal, Debezium, Flink CDC를 비교하고, 전체 동기화, 증분 동기화, 메시지 순서 뒤바뀜, 멱등성, 삭제, 재구축, 데이터 대사(reconciliation)까지 소개합니다.
category: 데이터베이스
tag:
  - MySQL
  - Elasticsearch
  - 데이터 동기화
head:
  - - meta
    - name: keywords
      content: MySQL Elasticsearch 동기화,MySQL ES 동기화,MySQL ES 싱크,Canal ES 동기화,Flink CDC ES 동기화,Debezium,CDC,binlog,전체 동기화,증분 동기화,데이터 일관성
---

MySQL은 트랜잭션 처리에 강하고, Elasticsearch는 전문 검색과 복잡한 검색에 강합니다. 많은 시스템이 MySQL을 권위 있는 데이터 소스(source of truth)로 두고, 검색에 필요한 필드를 문서로 가공해 Elasticsearch에 씁니다.

처음 서비스를 오픈할 때는 MySQL의 기존 데이터를 ES로 가져와야 하고, 오픈 이후에는 추가·수정·삭제도 계속 동기화해야 합니다. 동기화 작업이 중단되거나 재시도되면 데이터 누락, 중복 소비, 이전 값이 새 값을 덮어쓰는 문제 등이 생깁니다. 인덱스 구조를 조정할 때는 데이터를 재구축하면서도 검색 서비스를 유지해야 합니다.

따라서 MySQL을 ES로 동기화할 때는 **전체 동기화, 증분 동기화, 실패 복구, 데이터 검증**을 함께 고려해야 합니다.

## 먼저 동기화 목표를 명확히 하기

MySQL에 이미 1000만 건의 데이터가 있고 검색 기능을 막 오픈한다고 합시다. 먼저 이 기존 데이터를 읽어 완전한 ES 인덱스를 만들어야 합니다. 이 단계가 **전체 동기화**이며, 인덱스 재구축과 데이터 복구 때도 사용합니다.

전체 가져오기 중에도 MySQL에는 새로운 쓰기가 발생할 수 있습니다. 이미 커밋된 `INSERT`, `UPDATE`, `DELETE`는 계속해서 해당 ES 문서에 반영되어야 하는데, 이것이 **증분 동기화**입니다. 전체와 증분을 서로 다른 두 작업으로 처리한다면, 처음 전체 읽기를 시작하기 전에 binlog 위치를 저장하거나 일관된 스냅샷에 대응하는 위치를 사용해야 하고, 이 위치부터 증분을 빠짐없이 재생하며 계속 소비해야 합니다. 재생 과정에서 전체 읽기 때 이미 읽은 데이터를 다시 처리할 수 있으므로, ES 쓰기는 멱등성을 보장해야 합니다.

동기화 지연은 새 데이터가 검색에서 조회되기까지의 시점으로 계산해야 합니다. 하나의 변경은 캡처, 메시지 큐 대기, 데이터 처리, ES 쓰기를 거치며, 쓰기에 성공한 뒤에도 `refresh`를 기다려야 검색에 보일 수 있습니다. Elasticsearch 공식 문서는 이러한 검색 가시성을 [준실시간 검색(near real-time search)](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search)이라고 부릅니다.

![MySQL에서 ES로의 전체 및 증분 연결](../../images/oss/github/javaguide/database/es/mysql-es-full-incremental-sync.webp)

## 방안을 고르기 전에 동기화 계약부터 정의하기

상품 검색을 예로 들면, ES 문서 하나는 상품, 브랜드, 재고 등 여러 테이블의 데이터를 조합한 것일 수 있습니다. 동기화 프로그램이 브랜드 변경 이벤트를 받았다면, 그것이 어떤 상품에 영향을 주는지, 그 상품들의 문서를 어떻게 다시 만들지 알아야 합니다. 도구를 선택하기 전에 먼저 이런 동기화 규칙을 약속해 두어야 합니다.

보통은 MySQL을 권위 있는 데이터 소스로 삼고 ES에는 재구축 가능한 검색용 뷰를 저장합니다. 비즈니스가 MySQL을 거치지 않고 ES의 권위 필드를 직접 수정하면, 다음번 동기화나 재구축 때 그 수정이 덮어써질 수 있습니다. 문서가 어떤 테이블과 필드로 구성되는지, `_id`를 어디서 가져오는지, 여러 테이블의 변경이 각각 어떤 문서의 재구축을 트리거하는지를 이 규칙에 명확히 적어야 합니다.

같은 상품 문서도 업데이트, 삭제, 비즈니스 무효화를 겪습니다. 물리 삭제, 논리 삭제, 비즈니스 무효화가 각각 ES delete를 트리거할지, 삭제 마커를 유지할지, 문서를 다시 생성할지 별도로 약속해야 합니다. 같은 문서에 어떤 파티션 키를 쓰는지, 버전을 어디서 가져오는지도 함께 정해야 합니다. 그렇지 않으면 재시도, 동시성, 여러 동기화 경로 때문에 이전 값이 새 값을 덮어쓸 수 있습니다.

필드가 ES에 들어가기 전에는 금액, 부호 없는 정수, 날짜/시간, 열거형, 빈 문자열에 대한 고정된 변환 규칙이 있어야 하며, 필드 누락, `null`, 빈 값을 구분해야 합니다. 이후 필드 추가, 타입 변경, 분석기(analyzer) 조정 시 누가 mapping을 업데이트하는지, 애플리케이션, 동기화 작업, 인덱스 템플릿을 어떤 순서로 배포하는지도 이 동기화 계약에 속합니다.

운영 요구 사항은 작업이 얼마나 많은 자원을 쓸 수 있는지, 장애 후 어떻게 복구할지를 결정합니다.

- 전체 스캔은 마스터 DB를 읽는지 읽기 전용 복제본을 읽는지, 연결 수, 동시성, 디스크 I/O를 얼마나 허용하는지, 어떤 조건에서 속도를 제한하거나 일시 중지하는지.
- 정상 동기화에서 허용되는 지연은 얼마인지, 중단 후 얼마나 빨리 따라잡아야 하는지. 필요한 binlog나 MQ 메시지가 이미 보존 기간을 넘겼다면 어떻게 다시 초기화하는지.

검증할 때는 상품 레코드 하나로 추가와 수정을 확인하고, 물리 삭제와 논리 삭제를 각각 검증하며, 메시지를 중복 전달하고 순서를 뒤섞은 뒤 ES의 결과를 확인할 수 있습니다. ES나 동기화 작업을 일부러 멈춘 뒤에는 복구 후 따라잡는지도 관찰해야 합니다. 이렇게 해야 "전체 건수가 같다"는 것 이상의 문제를 찾을 수 있습니다.

인덱스 재구축에서는 전체 재입력, 증분 따라잡기, 데이터 검증, Alias 전환, 롤백을 완전히 검증해야 합니다. 동기화 계약의 모든 약속에는 그에 대응하는 테스트 케이스나 모니터링 지표가 있어야 합니다.

## 주요 방안 비교

| 방안             | 전체 동기화 | 증분 동기화    | 주요 장점                            | 주요 문제                            | 적합한 시나리오                        |
| ---------------- | ----------- | -------------- | ------------------------------------ | ------------------------------------ | -------------------------------------- |
| 애플리케이션 계층 동기 이중 쓰기 | 미지원      | 지원           | 구현이 직관적이고 경로가 짧음        | 원자적 커밋 불가, 비즈니스 침투, 순서 뒤바뀜 쉬움 | 데이터 양이 적고 일시적 불일치를 허용하는 단순한 비즈니스 |
| 로컬 메시지 테이블 + MQ | 미지원      | 지원           | 비즈니스 업데이트와 이벤트 저장을 같은 트랜잭션에 넣을 수 있음 | 전체 가져오기, 전달·소비 컴포넌트를 따로 보완해야 함 | 애플리케이션이 이미 이벤트 기반 아키텍처를 채택한 경우 |
| 주기적 동기화    | 지원        | 조건에 따른 스캔 지원 | 단순하고 운영 비용이 낮음            | 지연이 크고, 삭제와 스캔 구간을 추가로 처리해야 함 | 데이터 양이 적고 업데이트 빈도가 낮은 경우 |
| Canal + 소비 측  | 별도 처리 필요 | 지원        | 생태계가 성숙하고 MQ 및 커스텀 소비자 연동이 쉬움 | 위치, 소비 측, 전체와의 연결을 관리해야 함 | 이미 Java/MQ 인프라가 있는 증분 동기화 |
| Debezium + Kafka | 스냅샷 지원 | 지원           | Kafka Connect 생태계가 잘 갖춰져 있고 이벤트 형식이 통일됨 | 컴포넌트가 많고 Kafka Connect에 의존 | 이미 Kafka Connect가 있거나 다중 데이터 소스 CDC 플랫폼이 있는 경우 |
| Flink CDC        | 지원        | 지원           | 전체와 증분이 자동으로 연결되고 복잡한 변환에 적합 | 배포와 상태 관리 비용이 높음 | 데이터 양이 많고 스트림 처리나 다중 테이블 변환이 필요한 경우 |

표의 전체·증분 능력은 1차 선별용으로 쓸 수 있습니다. 비즈니스의 일관성 요구를 충족할 수 있는지는 ES 쓰기 방식, 메시지 순서, Checkpoint, 재시도 전략, 인덱스 설계도 함께 확인해야 합니다.

## 애플리케이션 계층 이중 쓰기

애플리케이션 계층 이중 쓰기는 비즈니스 코드가 MySQL을 업데이트한 뒤 Elasticsearch API를 호출해 인덱스를 업데이트하는 방식입니다.

![애플리케이션 계층 동기 이중 쓰기](../../images/oss/github/javaguide/database/es/es-mq-synchronization-synchronous-double-write.png)

쓰기 순서가 "먼저 MySQL, 그다음 ES"라고 가정하면 일반적인 결과는 다음과 같습니다.

| 시나리오                | MySQL | Elasticsearch | 결과               |
| ----------------------- | ----- | ------------- | ------------------ |
| 두 쓰기 모두 성공       | 성공  | 성공          | 데이터 일치        |
| MySQL 쓰기 실패         | 롤백  | 실행 안 함    | 데이터 일치        |
| MySQL 성공 후 애플리케이션 크래시 | 성공  | 미실행        | 데이터 불일치      |
| MySQL 성공, ES 쓰기 실패 | 성공  | 실패          | 데이터 불일치      |
| ES에는 썼지만 클라이언트 타임아웃 | 성공  | 결과 불명     | 재시도 시 멱등성을 보장해야 함 |

MySQL 트랜잭션은 이미 Elasticsearch에 커밋된 쓰기를 롤백할 수 없고, Elasticsearch도 MySQL과 일반적인 로컬 트랜잭션을 구성할 수 없습니다. 따라서 동기 이중 쓰기는 보통 최종적 일관성만 추구할 수 있습니다.

비즈니스 요청이 ES 호출을 한 번 더 기다려야 하고, ES가 불안정하면 메인 경로에도 영향을 줍니다. 스레드 풀, `CompletableFuture`, 일반 MQ 비동기 전송으로 바꾸면 이 대기를 줄일 수 있지만, 프로세스가 "MySQL은 커밋되었고 메시지는 아직 전송되지 않은" 시점에 크래시하면 변경은 여전히 유실됩니다.

동시 업데이트 시에는 두 쓰기가 모두 성공하더라도 결과가 틀릴 수 있습니다. 같은 상품 레코드가 `v2`, `v3` 순서로 업데이트되었는데 두 ES 요청의 도착 순서가 뒤바뀌면, 이전의 `v2`가 `v3`를 덮어씁니다. 비동기로 바꾼 뒤에도 이런 순서 뒤바뀜은 똑같이 처리해야 합니다.

### 로컬 메시지 테이블로 트랜잭션 공백 메우기

"MySQL은 커밋되었지만 메시지는 아직 전송되지 않은" 공백을 메우려면, 전송할 이벤트를 먼저 MySQL에 저장하면 됩니다. 이것이 **Transactional Outbox(로컬 메시지 테이블)** 방식입니다.

1. 같은 MySQL 트랜잭션 안에서 비즈니스 테이블을 업데이트하고 outbox 이벤트 한 건을 삽입합니다.
2. 독립적인 전달 프로그램이나 CDC 컴포넌트가 outbox 테이블을 읽어 이벤트를 MQ로 보냅니다.
3. ES 소비 측이 메시지를 처리하고, 성공하면 소비 결과를 기록하며, 실패하면 재시도하거나 데드 레터 큐로 보냅니다.

이렇게 하면 "비즈니스 데이터 업데이트"와 "전송 대기 이벤트 저장"이 동시에 성공하거나 동시에 롤백됨을 보장할 수 있습니다. Debezium도 outbox 이벤트를 캡처하고 변환하는 전용 [Outbox Event Router](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html)를 제공합니다.

이벤트가 비즈니스 트랜잭션과 함께 저장되면 전달 프로그램은 복구 가능한 전송 근거를 갖게 됩니다. 이후의 중복 소비, 같은 비즈니스 키에 대한 메시지 순서, 전체 초기화, 데이터 대사는 여전히 각각 처리해야 합니다.

![비즈니스 데이터와 전송 대기 이벤트를 함께 커밋하므로, 전송 전에 종료되면 재전송할 수 있고, 전송 후 성공 표시를 하지 못하면 중복 전달될 수 있음](../../images/oss/projects/shared/transactional-outbox-recovery.webp)

## 주기적 동기화

데이터 양이 많지 않고 업데이트 빈도가 낮으며 비즈니스가 분 단위, 심지어 일 단위 지연을 받아들일 수 있다면, 스케줄 작업만으로도 충분한 경우가 많습니다. 개인 블로그, 사내 지식 베이스, 소규모 백오피스 검색이 대표적인 시나리오입니다.

![주기적 동기화](../../images/oss/github/javaguide/database/es/es-mq-synchronization-scheduled-task.png)

주기적 동기화가 매번 전체 스캔을 해야 하는 것은 아니며, 업데이트 시간 기준으로 증분 조회를 할 수도 있습니다.

```sql
SELECT id, title, content, updated_at
FROM article
WHERE (
        updated_at > :last_updated_at
        OR (updated_at = :last_updated_at AND id > :last_id)
      )
  AND updated_at <= :task_cutoff
ORDER BY updated_at, id
LIMIT :batch_size;
```

작업이 시작될 때 먼저 `task_cutoff`를 고정하고, 각 배치를 처리할 때마다 `last_updated_at`과 `last_id`로 구성된 복합 커서를 저장합니다. 다음 배치는 같은 마감 시각을 계속 사용하며, 이번 회차의 데이터를 모두 처리할 때까지 이어집니다. 스캔 시점에 이미 커밋되어 있고 스캔 중에는 더 이상 바뀌지 않는 데이터라면, 이렇게 해서 깊은 페이징을 피할 수 있고 여러 레코드의 `updated_at`이 같더라도 누락되지 않습니다.

다만 `task_cutoff`는 쿼리의 상한일 뿐, 그 이전에 발생한 업데이트가 모두 커밋되었음을 보장하지는 않습니다. 어떤 레코드의 `updated_at`이 09:59:59인데 트랜잭션이 10:00:01에야 커밋되었고, 동기화 커서는 이미 10:00:00까지 진행되었다면 이후 쿼리에서 이 레코드를 놓치게 됩니다. 같은 타임스탬프에서 ID가 더 작은 레코드의 커밋이 늦어져도, 이미 앞으로 진행된 커서에 건너뛰어질 수 있습니다.

따라서 관련 업데이트는 모두 `updated_at`을 안정적으로 갱신해야 하며, 과거 시각으로 임의로 채워서는 안 됩니다. 시간 구간을 겹쳐 반복 스캔하고, 멱등 쓰기와 주기적 대사를 하면 누락 위험을 낮출 수 있지만, 겹치는 구간이나 고정 지연은 제한된 커밋 지연만 커버할 수 있습니다. 이런 누락을 받아들일 수 없다면 binlog CDC처럼 커밋된 변경을 캡처하는 방안을 사용해야 합니다.

물리 삭제는 `updated_at`을 남기지 않으므로, 주기적 증분 동기화에서는 보통 논리 삭제 필드, 삭제 기록 테이블, 또는 주기적인 전체 검증을 함께 사용해야 합니다. 그렇지 않으면 MySQL에서 이미 삭제된 데이터가 ES에 오래 남아 있을 수 있습니다.

Spring Task를 사용할 때, 매주 월요일 0시에 한 번 작업을 실행하려면 다음과 같이 작성할 수 있습니다.

```java
@Scheduled(cron = "0 0 0 ? * MON", zone = "Asia/Shanghai")
public void rebuildArticleIndex() {
    // MySQL을 페이지 단위로 읽어 새 ES 인덱스에 배치로 쓰기
}
```

### 전체 재구축 시 인덱스 Alias 사용하기

기존 인덱스에서 삭제와 쓰기를 동시에 하면 사용자가 일부만 재구축된 데이터를 조회하게 됩니다. 쿼리는 계속 기존 인덱스를 보게 하고 재구축 작업은 새 인덱스에서 진행할 수 있습니다.

1. `articles_v2`처럼 버전 번호가 붙은 새 인덱스를 만들고 `settings`와 `mappings`를 미리 설정합니다.
2. MySQL 전체 데이터를 새 인덱스에 쓰고, 건수, 샘플 내용, 쿼리 결과를 검증합니다.
3. 전체 작업이 실행되는 동안 발생한 증분 변경을 따라잡고, 증분 작업이 계속 새 인덱스에 쓰도록 합니다.
4. `_aliases` API로 비즈니스 Alias를 기존 인덱스에서 새 인덱스로 원자적으로 전환하며, 전환 중과 이후에도 새 인덱스로 증분을 계속 동기화합니다.
5. 기존 인덱스는 일정 기간 보관한 뒤, 이상이 없음을 확인하고 정리합니다.

아래 그림의 `prod_index`는 예시의 비즈니스 Alias `articles`에 해당합니다. 재구축 중에도 온라인 쿼리는 계속 기존 인덱스를 가리킵니다.

![온라인 쿼리는 재구축 중에도 기존 인덱스를 사용하고, 증분을 따라잡아 검증한 뒤에야 Alias를 새 인덱스로 전환합니다](../../ai/rag/images/rag-knowledge-update/index-alias-swap.svg)

```http
POST /_aliases
{
  "actions": [
    { "remove": { "index": "articles_v1", "alias": "articles", "must_exist": true } },
    { "add": { "index": "articles_v2", "alias": "articles" } }
  ]
}
```

Elasticsearch의 [Aliases API](https://www.elastic.co/guide/en/elasticsearch/reference/current/aliases.html)는 하나의 원자적 작업으로 여러 Alias 변경을 실행할 수 있습니다. 다만 Alias 전환은 읽기 트래픽의 부드러운 이전만 해결할 뿐입니다. 재구축 중에도 비즈니스 쓰기가 계속된다면 binlog 재생, 이중 인덱스 쓰기, 쓰기 일시 중지 등의 방식으로 그 사이의 변경을 반드시 보완해야 합니다.

어느 한 번 "따라잡은" 뒤에도 MySQL에서는 새로운 변경이 계속 발생할 수 있으므로, 따라잡았다고 증분 작업을 멈추고 Alias를 전환해서는 안 됩니다. 전환을 위해 동기화를 일시 중지해야 한다면, 먼저 원본의 쓰기를 멈추고 새 인덱스가 쓰기 중단 시점의 위치까지 소비했음을 확인한 뒤 전환을 마치고 동기화와 비즈니스 쓰기를 재개해야 합니다. 이중 인덱스 쓰기를 사용할 때도 새 인덱스가 전환 위치 이전의 이벤트를 모두 처리했는지 확인하고 이후 변경을 계속 받도록 해야 합니다.

## binlog 기반 CDC

CDC(Change Data Capture, 변경 데이터 캡처) 방안은 MySQL binlog를 읽어 이미 커밋된 데이터 변화를 하위 시스템이 소비할 수 있는 이벤트로 변환합니다. 이런 방안은 모든 비즈니스 API에서 ES 쓰기 로직을 유지할 필요가 없으며, 현재 가장 흔한 증분 동기화 방식이기도 합니다.

도입하기 전에 다음 설정을 확인해야 합니다.

- MySQL에서 binlog가 켜져 있고, CDC 계정에 필요한 복제 및 테이블 읽기 권한이 설정되어 있어야 합니다.
- 도구가 지원하는 binlog 형식을 사용해야 합니다. Canal, Debezium, Flink CDC 같은 행 단위 변경 도구는 보통 `binlog_format=ROW`를 요구하며, Debezium은 `binlog_row_image=FULL`까지 명시적으로 요구합니다. 다른 도구도 사용하는 버전에 맞춰 이 설정을 확인해야 합니다. MySQL 8.4에서 `binlog_format`의 기본값은 `ROW`이지만, 오래된 환경과 클라우드 데이터베이스는 여전히 실제 설정을 기준으로 해야 합니다.
- binlog 보존 기간이 가장 긴 장애 복구 구간을 커버해야 합니다. 작업을 재시작할 때 필요한 로그를 더 이상 읽을 수 없다면, 보통은 스냅샷이나 전체 동기화를 다시 수행해야 합니다.
- 각 CDC 클라이언트에 고유한 `server_id`를 할당해야 합니다. 고가용성 전환 후 로그를 이어서 읽을 수 있는지는 GTID, 위치 복구 방식, 연결된 복제본의 binlog 설정에도 달려 있습니다.

계정 권한은 경로 양 끝에 대해 각각 설정합니다. CDC 계정에는 도구 문서가 요구하는 복제, 메타데이터, 대상 테이블 읽기 권한만 부여하고, ES 계정의 쓰기 범위는 대상 인덱스나 Alias로 제한합니다. 코드 저장소에 커밋하는 작업 설정에는 자격 증명을 넣지 마세요.

### Canal

[Canal](https://github.com/alibaba/canal)은 MySQL Replica의 상호작용 프로토콜을 흉내 내어 MySQL에 binlog를 요청하고 구조화된 변경 이벤트로 파싱합니다.

![Canal 동작 원리](https://oss.javaguide.cn/github/javaguide/open-source-project/canal-overview.png)

Canal Server의 핵심 책임은 증분 로그 구독과 파싱입니다. 하위 시스템은 Canal Client로 직접 소비할 수도 있고, Canal이 Kafka, RocketMQ 같은 MQ로 메시지를 전달하게 한 뒤 동기화 서비스가 ES를 업데이트하게 할 수도 있습니다.

![Canal이 MQ를 통해 데이터를 동기화](../../images/oss/github/javaguide/database/es/es-mq-synchronization-canal-with-mq.png)

ES가 잠시 사용 불가일 때 Canal이 캡처한 변경은 먼저 MQ에 쌓아 두고, 소비 측이 복구된 뒤에 계속 처리할 수 있습니다. 메시지를 일정 기간 보존하면 실패 재생과 하위 시스템 재구축을 위한 데이터 원천도 됩니다.

메시지는 비즈니스 키를 기준으로 같은 파티션에 라우팅하여 부분 순서를 유지하기 쉽게 할 수 있습니다. 소비 측은 메시지를 병합하고 ES Bulk API를 호출하여 요청 비용을 줄입니다. 메시지를 언제 커밋할지, 실패를 어떻게 재시도할지, 재시도가 멱등한지, 데드 레터 데이터는 누가 복구할지는 여전히 소비 로직에서 명확히 해야 합니다.

초기 전체 데이터는 따로 가져와야 하며, 자체 개발한 페이징 작업이나 호환성이 검증된 배치 동기화 도구를 사용할 수 있습니다. [DataX 오픈소스 버전](https://github.com/alibaba/DataX/tree/master/elasticsearchwriter)은 ElasticsearchWriter를 제공하지만 공식 README에는 여전히 Elasticsearch 5.x에서만 테스트했다고 적혀 있으므로, ES 7/8에 연동하기 전에 mapping type, 클라이언트 프로토콜, 쓰기 파라미터를 반드시 검증해야 합니다.

Canal Client Adapter도 일부 하위 시스템에 대한 ETL 기능을 제공한 적이 있는데, 현재 ES 버전과 복잡한 매핑에 적합한지도 실제 버전에서 검증해야 합니다. 전체와 증분을 서로 다른 두 작업으로 처리한다면, 전체에 해당하는 binlog 위치를 기록해 두어 증분 작업이 올바른 위치에서 이어받도록 해야 합니다.

### Flink CDC

Flink CDC의 MySQL Source는 먼저 테이블 스냅샷을 읽고 이어서 binlog를 계속 소비할 수 있습니다. 샤딩 키를 기준으로 테이블을 여러 Chunk로 나누어 스냅샷을 병렬로 읽으며, 각 Chunk를 읽기 전후로 binlog의 `LOW`, `HIGH` 위치를 기록하고 그 사이에 발생한 변경을 병합하여 일관된 Chunk 결과를 얻습니다.

스냅샷은 Chunk 단위로 Checkpoint를 수행하므로, 작업이 실패해도 완료된 진행 상태에서 복구할 수 있으며, 스냅샷 단계 전체에서 `FLUSH TABLES WITH READ LOCK`으로 얻는 전역 읽기 락을 잡고 있을 필요가 없습니다. 전체 스냅샷이 끝나면 작업은 자동으로 binlog를 계속 읽으므로, 위치를 수동으로 연결하는 작업이 필요 없습니다.

![Flink CDC 증분 스냅샷과 binlog의 연결](../../images/oss/github/javaguide/database/es/flink-cdc-incremental-snapshot.webp)

Flink CDC 3.6 기준으로 공식에서 [MySQL Pipeline Connector](https://nightlies.apache.org/flink/flink-cdc-docs-release-3.6/docs/connectors/pipeline-connectors/mysql/)와 [Elasticsearch Pipeline Connector](https://nightlies.apache.org/flink/flink-cdc-docs-release-3.6/docs/connectors/pipeline-connectors/elasticsearch/)를 제공하며, MySQL에서 ES로의 Pipeline을 직접 기술할 수 있습니다. ES Sink는 인덱스를 자동으로 만들지 않으므로, 사용 전에 인덱스, mapping, 관련 템플릿을 준비해야 합니다.

Flink CDC 문서의 exactly-once는 주로 Source가 스냅샷과 binlog 읽기 단계에서 갖는 처리 시맨틱을 설명합니다. [Flink DataStream Elasticsearch Sink](https://nightlies.apache.org/flink/flink-docs-release-1.20/docs/connectors/datastream/elasticsearch/)는 Checkpoint를 켜면 at-least-once 보장을 제공합니다. Checkpoint는 이미 제출된 ES 요청이 완료되기를 기다리지만, 장애 복구 후에는 요청이 재생될 수 있습니다. 고정된 문서 ID와 멱등한 index/upsert를 사용하면 중복 쓰기가 같은 문서로 귀결되며, 같은 문서의 순서가 뒤바뀔 수도 있다면 원본 측 버전 번호를 함께 사용해야 합니다. Source의 exactly-once에서 MySQL에서 ES까지의 end-to-end exactly-once를 바로 도출할 수는 없습니다.

여기서 인용한 것은 DataStream Sink의 보장이며 CDC Pipeline의 end-to-end 약속으로 바로 간주할 수 없습니다. Flink CDC 3.6의 기성 ES Pipeline을 사용할 때는 구체적인 구현의 능력도 확인해야 합니다. 해당 [이벤트 직렬화 코드](https://github.com/apache/flink-cdc/blob/release-3.6/flink-cdc-connect/flink-cdc-pipeline-connectors/flink-cdc-pipeline-connector-elasticsearch/src/main/java/org/apache/flink/cdc/connectors/elasticsearch/serializer/ElasticsearchEventSerializer.java)가 생성하는 `index/delete` 요청에는 외부 버전 파라미터가 설정되어 있지 않습니다. 비즈니스 버전 번호를 일반 필드로 ES에 동기화한다고 해서 버전 검증이 자동으로 실행되지는 않습니다. 아래의 `version_type=external` 방안을 쓰려면 Sink를 확장하거나 커스텀 소비자에서 요청 파라미터를 설정해야 합니다.

### Debezium

Debezium의 MySQL Connector는 보통 Kafka Connect 위에서 실행됩니다. 처음 시작할 때 먼저 일관된 스냅샷을 수행한 뒤, 스냅샷에 대응하는 binlog 위치부터 행 단위 변경 이벤트를 Kafka Topic으로 계속 보낼 수 있습니다. 이후에는 필요에 따라 청크 단위의 증분 스냅샷을 트리거할 수도 있습니다.

팀이 이미 Kafka Connect를 사용하고 있거나 여러 종류의 데이터베이스 변경을 Kafka로 통합해 연동하려는 경우, Debezium은 binlog 파싱과 이벤트 형식을 직접 개발하는 것보다 수월합니다. ES에 쓸 때는 Elasticsearch Sink Connector나 커스텀 소비자도 필요하며, 삭제 이벤트, Topic 압축(compaction), Schema 변경, 메시지 변환 규칙은 모두 별도로 설계해야 합니다.

구체적인 스냅샷 흐름과 설정 항목은 [Debezium MySQL Connector 공식 문서](https://debezium.io/documentation/reference/stable/connectors/mysql.html)를 참고하세요.

## 프로덕션 환경에서 반드시 처리해야 할 문제

변경 이벤트가 소비 측에 도착한 뒤에도 해당 ES 문서를 찾고, 버전을 판단하고, 쓰기를 실행하고, 실패를 처리해야 합니다. 중복 메시지, 순서 뒤바뀜, 삭제 누락은 대개 이런 단계에서 나타납니다.

![MySQL에서 ES로의 동기화 일관성 보장](../../images/oss/github/javaguide/database/es/mysql-es-consistency-guardrails.webp)

### 1. MySQL 기본 키를 ES 문서 ID로 사용하기

동기화할 때는 안정적이고 고유한 비즈니스 기본 키를 ES `_id`로 사용해야 합니다. 같은 데이터에 대해 `index`나 upsert를 반복 실행해도 같은 문서가 업데이트되므로, 소비자가 멱등성을 구현하기 쉬워집니다.

ES가 `_id`를 자동 생성하게 하면 메시지 재시도 시 중복 문서가 여러 개 쓰일 수 있고, 삭제할 때도 정확한 대상을 찾기 어렵습니다.

### 2. 같은 문서의 이벤트 순서 보장하기

전역 순서는 보통 비용이 매우 크며, MySQL을 ES로 동기화할 때는 대부분 같은 문서 ID의 이벤트 순서만 보장하면 됩니다. 일반적인 방법은 비즈니스 기본 키로 MQ 파티션을 선택하여, 같은 기본 키의 이벤트가 같은 파티션으로 들어가 직렬로 처리되게 하는 것입니다.

그렇더라도 리밸런싱, 실패 재시도, 여러 동기화 경로 때문에 순서가 뒤바뀔 수 있습니다. 이전 값이 새 값을 덮어쓰는 것을 허용할 수 없는 시나리오라면, 이벤트와 ES 문서에 단조 증가하는 비즈니스 버전 번호를 담고 쓰기 전에 이전 버전을 버릴 수 있습니다. 버전 번호는 신뢰할 수 있는 순서 원천에서 가져와야 하며, 여러 머신이 각자 생성한 로컬 시간으로 바로 대체해서는 안 됩니다.

원본 측 버전을 음이 아닌 `long`으로 표현할 수 있다면, [ES Bulk API](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-bulk)의 `index`와 `delete` 작업에서 `version`과 `version_type=external`을 설정할 수 있습니다. 버전 번호가 더 높은 쓰기만 기존 문서를 덮어쓸 수 있습니다. 삭제 이벤트도 같은 버전 체계를 담아야 하며, 그렇지 않으면 늦게 도착한 이전 업데이트가 삭제된 문서를 다시 써 넣을 수 있습니다. GTID, binlog 파일명, 위치는 보통 변환 없이 곧바로 ES 외부 버전 번호로 쓸 수 없으므로, 적용 전에 안정적인 비교 규칙을 먼저 정의해야 합니다.

삭제 시 버전 번호를 붙이더라도 이전 이벤트가 문서를 다시 써 넣는 것을 영구적으로 막을 수는 없습니다. ES는 삭제된 문서의 버전 정보를 제한된 시간만 보관하며, 이는 [`index.gc_deletes`](https://www.elastic.co/docs/reference/elasticsearch/index-settings/index-modules)로 제어되고 기본값은 60초입니다. 예를 들어 버전 10의 삭제가 완료된 뒤 삭제 버전 정보가 정리되면, 이때 늦게 도착한 버전 9의 쓰기가 문서를 다시 만들 수 있습니다. 장시간 장애 복구, 데드 레터 재생 같은 상황에서는 영속적인 삭제 마커나 비즈니스 버전 상태를 따로 저장해 검증하거나, 이벤트 순서와 재생 범위를 보장해야 하며, ES의 삭제 버전 보존 기간에만 의존해서는 안 됩니다.

### 3. 삭제를 올바르게 처리하기

`INSERT`와 `UPDATE`는 최종적으로 upsert로 통일할 수 있지만, `DELETE`는 반드시 ES delete 작업으로 명시적으로 변환해야 합니다. 비즈니스에서 논리 삭제를 사용한다면 ES 문서를 삭제할지, 문서를 유지하면서 `deleted=true`를 쓸지도 통일해서 약속해야 합니다.

동기화 작업이 `status`, `is_deleted` 같은 변경 가능한 필드로 데이터를 필터링한다면, "원래는 조건에 맞았지만 업데이트 후 더 이상 맞지 않는" 경우도 처리해야 합니다. 일반적인 필터링은 새 업데이트 이벤트를 버릴 뿐, ES에 있는 이전 문서에 대해 delete를 자동으로 추가하지 않습니다. 상태 필드를 유지하고 쿼리 시점에 필터링할 수도 있고, 상태 전이를 식별해 삭제 이벤트를 명시적으로 생성할 수도 있습니다.

여러 테이블을 집계한 문서는 특히 삭제가 누락되기 쉽습니다. 예를 들어 상품 문서가 상품 테이블, 브랜드 테이블, 카테고리 테이블의 필드를 포함한다면, 카테고리 하나를 삭제할 때 "카테고리 ID에 대응하는 ES 문서"만 삭제해서는 안 되고, 영향을 받는 상품을 찾아 그 문서들을 다시 구성해야 합니다.

### 4. 다중 테이블 문서 처리하기

binlog에 기록되는 것은 테이블 행의 변화이지만 ES에서는 주로 비정규화된 문서를 사용합니다. 상품 문서 하나는 상품, 브랜드, 재고, 태그 등 여러 테이블의 데이터를 조합한 것일 수 있습니다.

브랜드 이름이 바뀌었다면 CDC 이벤트에 기록되는 것은 브랜드 테이블의 변화이므로, 소비 측은 이 브랜드를 참조하는 상품을 찾아 그 문서들을 업데이트해야 합니다.

![브랜드 7의 이름이 바뀌면 Elasticsearch에 있는 상품 A와 B의 브랜드 이름을 업데이트해야 하며, 브랜드 8의 상품 C는 영향을 받지 않습니다](../../images/oss/github/javaguide/database/mysql/brand-change-es-documents.webp)

직접적인 방법은 이벤트를 기준으로 MySQL을 다시 조회해 영향받는 전체 문서를 재조립하는 것이며, 이때 재조회 동시성과 캐시를 통제해야 합니다. 검색에 적합한 와이드 테이블을 먼저 MySQL에서 유지하고 그 와이드 테이블을 동기화할 수도 있는데, 대신 와이드 테이블을 하나 더 관리해야 하는 비용이 듭니다. 데이터 양이 많고 조인 로직이 복잡하다면 Flink 같은 스트림 처리 엔진으로 조인 상태를 유지하고 문서를 생성할 수 있지만, 상태, Checkpoint, 작업 업그레이드에 전담 운영이 필요합니다.

### 5. 배치 쓰기에서도 개별 결과를 확인하기

Elasticsearch [Bulk API](https://www.elastic.co/guide/en/elasticsearch/reference/current/docs-bulk.html)는 한 번의 요청으로 여러 index, update, delete를 실행하여 네트워크와 요청 처리 비용을 줄일 수 있습니다.

한 번의 Bulk 요청에서 일부 문서만 실패할 수 있습니다. 소비자는 HTTP 상태 코드만 확인해서는 안 되며 `items`를 하나씩 확인하여, 네트워크 타임아웃, 429, 일부 5xx 같은 일시적 오류만 재시도해야 합니다. mapping 충돌, 필드 형식 오류 같은 문제는 계속 재시도해도 보통 의미가 없으므로, 원본 메시지를 기록하고 데드 레터 큐나 수동 복구 절차로 넘겨야 합니다.

Bulk 배치 크기에도 모든 시스템에 적용되는 고정값은 없습니다. 배치 건수, 바이트 수, 동시성, 플러시 빈도는 문서 크기, 샤드 수, ES 쓰기 큐, 부하 테스트 결과에 맞춰 조정해야 합니다.

ES 쓰기 속도가 상위 시스템의 변경 속도보다 느릴 때는 압력이 경로를 따라 상위로 전달되게 해야 합니다. 진행 중인 Bulk 요청 수와 소비자 동시성을 제한하고, 필요하면 소비를 일시 중지하거나 Source의 읽기 속도를 낮춥니다. 적체가 계속 무제한 메모리 큐에 남아 있으면 동기화 프로세스가 메모리를 소진할 수 있습니다. MQ로 버퍼링할 때는 메시지 보존 시간이 예상되는 최대 적체 시간을 커버해야 하며, 소비되기 전에 만료되는 일이 없어야 합니다.

### 6. mapping과 DDL 변경 관리하기

상품명, 가격, 업데이트 시각은 모두 MySQL에서 오지만 ES에 쓸 때는 서로 다른 처리가 필요합니다. mapping은 검색 용도에 맞춰야 합니다.

- 이름, 제목, 설명에 전문 검색이 필요하면 `text`를 사용합니다. 같은 필드를 정렬, 집계, 정확한 필터링에도 쓴다면 `keyword` 하위 필드를 추가할 수 있으며, 상태 코드, 태그, 이메일 같은 정형 문자열은 보통 `keyword`를 바로 사용합니다.
- 금액은 최소 화폐 단위의 정수로 저장할 수도 있고, 허용되는 정밀도에 따라 `scaled_float`를 쓸 수도 있습니다. 환산 규칙은 동기화 계약에 고정해야 하며, 모든 금액을 곧바로 `float`나 `double`로 변환해서는 안 됩니다.
- MySQL `BIGINT UNSIGNED`의 상한은 ES `long`을 초과합니다. 범위를 벗어나는 큰 값은 `unsigned_long`을 쓰거나 `keyword`로 변환해야 하며, 직렬화 과정에서 조용한 오버플로가 발생하지 않는지 확인해야 합니다.

날짜 필드는 시간대 변환에서 오류가 나기 쉽습니다. MySQL `TIMESTAMP`는 세션 시간대에 따라 UTC와 서로 변환되지만 `DATETIME`은 같은 자동 변환을 하지 않습니다. 원본 측 세션 시간대와 ES 날짜 형식을 고정한 뒤, 시간대를 넘나드는 사례와 서머타임 전후 사례로 쓰기 결과를 검증해야 합니다.

필드 누락, `null`, 빈 문자열, 빈 배열도 구분해서 처리해야 합니다. 이들은 `exists` 쿼리, 정렬, 집계, 부분 업데이트에 영향을 주므로, 변환 규칙은 쓰기 전에 통일해야 합니다.

MySQL에 필드가 추가되었다고 해서 ES에도 같은 이름의 필드를 바로 추가해야 한다고 가정해서는 안 됩니다. 동적 mapping은 날짜, 숫자, 문자열 타입을 잘못 판단할 수 있고, 필드가 계속 늘어나면 mapping explosion이 발생할 수도 있습니다. 프로덕션 환경에서는 명시적 mapping과 인덱스 템플릿을 미리 정의하는 것이 더 적합합니다.

필드 타입이나 분석기에 호환되지 않는 변경이 생기면 앞에서 설명한 재구축 흐름(새 인덱스 생성, 전체 재구축, Alias 전환)을 그대로 따릅니다. 이 배포에는 CDC가 MySQL DDL 이벤트를 처리하는 규칙도 포함해야 하며, 코드, 인덱스 템플릿, 동기화 작업의 배포 순서도 마련해야 합니다.

### 7. 지연, 실패, binlog 보존 시간 모니터링하기

검색 결과가 한참 동안 갱신되지 않는다면 데이터 흐름을 따라가며 확인할 수 있습니다. CDC의 현재 소비 위치가 MySQL의 최신 binlog 위치에서 얼마나 떨어져 있는지, MQ에 메시지가 얼마나 쌓였는지, 가장 오래된 메시지가 얼마나 기다렸는지를 봅니다. 이런 지표는 원본 측 읽기 지연과 메시지 처리 지연을 구분하는 데 도움이 됩니다.

ES 쪽에서는 Bulk 성공률, 개별 실패 원인, 재시도 횟수, 데드 레터 수와 함께 클러스터 상태, 쓰기 거부, 디스크 워터마크도 봐야 합니다. 쓰기는 정상인데도 검색에 여전히 지연이 있다면 `refresh` 지연을 추가로 확인합니다.

전체 작업은 읽기 속도, 쓰기 속도, 남은 데이터량을 따로 봅니다. 장애 복구 중에는 binlog 잔여 보존 시간을 현재 적체량 및 예상 복구 시간과 비교해야 합니다. 복구 속도가 로그 정리 속도를 따라가지 못하면 증분을 이어받을 조건을 잃을 수 있습니다.

알림 임계값은 비즈니스가 허용하는 검색 지연과 부하 테스트 기준선에서 정해야 합니다. "지연 60초 초과", "실패율 1% 초과"는 어떤 시스템에서의 설정일 수는 있지만, 모든 시스템에 적용되는 근거는 없습니다.

### 8. 주기적으로 대사하고 재구축 능력 유지하기

MQ의 메시지는 이미 모두 소비되었는데도 ES에는 MySQL에서 이미 삭제된 상품이 남아 있을 수 있습니다. 삭제 처리 누락, 동기화 규칙 오류, mapping 충돌, ES 수동 수정은 모두 경로 모니터링에서 발견되지 않는 이런 편차를 남길 수 있습니다.

대사는 먼저 양쪽의 유효 레코드 총수를 비교하고, 뚜렷한 차이가 발견되면 기본 키 범위나 비즈니스 파티션별로 건수와 요약값을 집계하며 범위를 점차 좁혀 나갑니다. 내용이 같은지는 핵심 필드를 샘플링해 비교하거나, 정규화한 문서에 대해 해시를 계산해 확인합니다. 차이가 나는 기본 키를 찾았다면 복구 작업에 넘겨 문서를 다시 생성하게 하며, ES에서 직접 수동으로 값을 고치는 것은 피합니다.

편차가 너무 많다면 인덱스 재구축 쪽으로 전환할 수 있습니다. 따라서 "새 인덱스 생성, 전체 재입력, 증분 따라잡기, 검증, Alias 전환"을 한 번에 실행하는 능력을 유지해야 하며, mapping과 분석기 업그레이드도 이 흐름을 재사용할 수 있습니다.

### 9. 장애 복구를 위한 운영 매뉴얼 준비하기

동기화 작업이 멈춘 뒤 이어서 실행할 수 있는지는 보존된 상태와 로그에 달려 있습니다. ES가 일시적으로 사용 불가라면 메시지를 보존한 채 재시도를 기다릴 수 있고, 필요한 binlog가 이미 만료되었다면 보통 다시 초기화해야 합니다. 운영 매뉴얼에는 이런 판단에 대응하는 복구 동작을 적어 두고, 오픈 전에 위치, Checkpoint, MQ Offset 복구와 인덱스 Alias 전환을 연습해 두어야 합니다.

| 장애 시나리오               | 처리 방식                                                               | 바로 하면 안 되는 일                         |
| --------------------------- | ----------------------------------------------------------------------- | -------------------------------------------- |
| ES가 일시적으로 사용 불가이거나 429/5xx 반환 | 쓰기를 일시 중지하거나 속도를 제한하고, 확인되지 않은 메시지를 보존하며, 백오프 전략에 따라 재시도하고, 복구 후 적체가 줄어드는지 관찰 | 쓰기에 성공하지 않았는데 소비 위치를 커밋하는 것 |
| mapping 충돌 또는 필드 형식 오류 | 무의미한 재시도를 멈추고, 원본 이벤트와 실패 원인을 기록하며, 템플릿이나 변환 규칙을 고친 뒤 대상을 지정해 재생 | 결정적인 오류가 나는 같은 메시지를 무한 재시도 |
| CDC 작업 재시작, 상태는 여전히 사용 가능 | 저장된 Checkpoint, binlog 위치, MQ Offset에서 복구하고 멱등 쓰기로 중복 제거 | 상태를 비운 뒤 최신 위치에서 바로 시작 |
| 필요한 binlog나 메시지가 이미 만료 | 일관된 스냅샷이나 전체 재구축을 다시 실행하고 전체와 증분의 연결을 새로 구성 | 최신 위치로 건너뛰어 계속 실행하면서 데이터가 일치한다고 선언 |
| ES 인덱스 손상 또는 규칙 전체 변경 | 새 인덱스를 만들고 전체 재입력, 증분 따라잡기, 검증 후 Alias 전환 | 기존 인덱스에서 삭제와 보충을 동시에 하면서 쿼리 트래픽의 롤백 지점도 남기지 않는 것 |

이런 동작을 실행할 때 담당자는 상태 파일이나 Checkpoint를 찾을 수 있어야 하고, 데드 레터 재생 진입점에 들어갈 수 있어야 하며, 언제 롤백해야 하는지 알고 있어야 합니다. 담당자, 필요한 권한, 그리고 이러한 위치와 조건은 모두 운영 매뉴얼에 적어 두어야 합니다.

연습에서는 복구 과정 자체도 관찰해야 합니다. 재생이 원본 DB에 갑작스러운 부하를 주거나 ES 쓰기 거부를 일으키지는 않는지, binlog가 다시 만료되지는 않는지, 같은 데이터가 반복해서 재생되지는 않는지 확인합니다. 작업을 다시 시작한 뒤에도 이런 문제가 따라잡기를 막을 수 있습니다.

## 어떻게 선택할까요?

- 데이터 양이 적고, 업데이트가 잦지 않으며, 비교적 긴 지연을 허용한다면: 주기적 증분 동기화를 우선 고려하고, 주기적인 전체 재구축을 함께 사용합니다.
- 비즈니스에 이미 신뢰할 수 있는 도메인 이벤트와 MQ가 있다면: 로컬 메시지 테이블 + MQ를 사용하고, 동기화 서비스가 이벤트를 소비해 ES를 업데이트하게 할 수 있습니다.
- 주된 요구가 MySQL의 증분 변경을 안정적으로 얻는 것이고 팀이 Java와 MQ에 익숙하다면: 보통 Canal + MQ + 커스텀 소비자가 적합하며, 전체 부분은 따로 설계합니다.
- 이미 Kafka Connect 플랫폼이 있거나 여러 데이터베이스를 통합해 연동해야 한다면: Debezium을 고려할 수 있습니다.
- 데이터 양이 많고 전체와 증분이 자동으로 연결되길 원하거나 스트리밍 정제, 다중 테이블 변환이 필요하다면: Flink CDC를 고려할 수 있습니다.

후보 방안이 정해지면 프로덕션에 가까운 데이터 양과 문서 구조로 부하 테스트를 하여 검색 지연과 장애 복구 시간이 요구 사항을 충족하는지 확인해야 합니다. 배포 컴포넌트 수, 다중 테이블 문서의 복잡도, 팀의 운영 역량도 선택 비용에 포함해야 합니다.

## 참고 자료

- [MySQL 8.4: 바이너리 로그 형식 설정](https://dev.mysql.com/doc/refman/8.4/en/binary-log-setting.html)
- [Canal 프로젝트 문서](https://github.com/alibaba/canal)
- [Flink CDC 3.6: MySQL Pipeline Connector](https://nightlies.apache.org/flink/flink-cdc-docs-release-3.6/docs/connectors/pipeline-connectors/mysql/)
- [Flink CDC 3.6: Elasticsearch Pipeline Connector](https://nightlies.apache.org/flink/flink-cdc-docs-release-3.6/docs/connectors/pipeline-connectors/elasticsearch/)
- [Flink: Elasticsearch Sink의 장애 복구 시맨틱](https://nightlies.apache.org/flink/flink-docs-stable/docs/connectors/datastream/elasticsearch/)
- [Debezium MySQL Connector](https://debezium.io/documentation/reference/stable/connectors/mysql.html)
- [Debezium Outbox Event Router](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html)
- [Elasticsearch Bulk API](https://www.elastic.co/guide/en/elasticsearch/reference/current/docs-bulk.html)
- [Elasticsearch Aliases](https://www.elastic.co/guide/en/elasticsearch/reference/current/aliases.html)
- [Elasticsearch 필드 타입](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/field-data-types)
- [Elasticsearch 숫자 필드 타입](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/number)
- [MySQL 8.4: DATE, DATETIME, TIMESTAMP 타입](https://dev.mysql.com/doc/refman/8.4/en/datetime.html)
- [Spring Framework: Task Execution and Scheduling](https://docs.spring.io/spring-framework/reference/integration/scheduling.html)
