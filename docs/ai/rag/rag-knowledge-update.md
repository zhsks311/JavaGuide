---
title: "RAG 지식 베이스 문서는 어떻게 갱신하나: 증분 갱신, 버전 관리, 중복 제거, 전체 재구축"
description: RAG 지식 베이스 갱신의 핵심 목표와 엔지니어링 실무를 깊이 있게 분석합니다. Embedding 모델 일관성, 메타데이터 설계, 동기화 메커니즘, 증분 갱신과 전체 재구축 비교, 프로덕션급 카나리 배포와 롤백 방안, 그리고 흔한 함정을 다룹니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: RAG 지식 베이스 갱신,증분 인덱싱,전체 재구축,버전 관리,벡터 데이터베이스 갱신,Embedding 모델 일관성,중복 제거,멱등성 갱신
---

《직원 핸드북》에서 연차 신청 시점을 “3영업일 전”에서 “2영업일 전”으로 바꿨다고 가정해 봅시다. 벡터를 다시 생성해 벡터 저장소에 기록했고, 모든 것이 정상입니다. 그런데 다시 물어보면 왜 여전히 3영업일 전이라고 답할까요?

검색 결과를 한번 출력해서 살펴보겠습니다.

```text
doc_id     version_id   content
handbook   2            申请年假需要提前 3 个工作日提交申请。
handbook   3            申请年假需要提前 2 个工作日提交申请。
```

새 규정은 분명히 기록되었지만, 이전 규정도 그대로 남아 있습니다. 두 문장은 숫자 하나만 다르고, 둘 다 사용자의 질문과 매우 관련이 높습니다. 이 둘을 함께 대규모 언어 모델에 넘기면 어느 쪽을 따라 답하게 해야 할까요?

## 지식 베이스 갱신은 어떤 문제를 해결해야 하나요?

**사용자 입장에서 문서 갱신이 끝났다는 표시는 새 버전이 검색되고, 이미 효력을 잃은 이전 버전은 검색되지 않는 것입니다.** 이를 달성하려면 몇 가지 문제를 고려해야 합니다.

- **언제부터 검색할 수 있나요?** 먼저 업무가 받아들일 수 있는 동기화 지연이 얼마인지 정한 다음, 정기 갱신으로 할지 변경 이벤트를 수신할지 결정합니다.
- **어디서 검색하든 같은 버전이 나오는 것을 어떻게 보장하나요?** 벡터 DB뿐 아니라 메타데이터 DB, 전문 인덱스, 캐시도 고려해야 합니다. 그중 하나만 갱신하면 여전히 이전 내용이 검색될 수 있습니다.
- **갱신 도중에 실패하면 어떻게 하나요?** 각 버전의 처리 진행 상황을 기록해서, 실패한 단계만 따로 재시도할 수 있게 합니다. 일반적인 내용 갱신 중에는 아직 유효한 이전 버전이 계속 서비스를 제공하도록 할 수 있습니다.
- **문서가 삭제되거나 사용자 권한이 회수되면 어떻게 하나요?** 효력을 잃은 내용에 대한 접근은 즉시 차단해야 하며, 백그라운드에서 모든 인덱스를 정리할 때까지 기다려서는 안 됩니다.

## 왜 Embedding 모델은 일관되게 유지해야 하나요?

**보장해야 하는 것은 질의 벡터와 문서 벡터가 같은 벡터 공간에 있다는 점입니다.** 보통은 같은 Embedding 모델을 사용해 모델의 요구에 따라 질문과 문서를 각각 인코딩합니다. 양쪽에서 사용하는 접두사(prefix)는 서로 다를 수 있으며, 자세한 내용은 [Sentence Transformers의 검색 예시](https://sbert.net/docs/sentence_transformer/usage/usage.html)를 참고하세요.

기존 모델과 새 모델이 출력하는 벡터가 모두 1024차원이라고 가정해 봅시다. 질의 쪽만 업그레이드해도 그대로 사용할 수 있을까요?

일반적으로는 안 됩니다. 차원이 다르면 벡터 DB가 보통 곧바로 오류를 냅니다. 차원이 같으면 거리는 계산할 수 있지만, 두 모델이 학습한 표현이 완전히 다를 수 있어서 1위로 올라온 문서가 질문과 관련 있다는 보장이 없습니다. 뒤의 경우가 오히려 발견하기 더 어렵습니다.

모델, 버전, 차원, 인코딩 방식 등의 정보를 인덱스와 함께 저장하는 것을 권장합니다. 아래 버전 번호는 애플리케이션이 직접 관리하는 설정 버전이며, 질의 쪽과 인덱스를 서로 대응시키는 데 쓰입니다.

| 필드                      | 설명      | 예시                     |
| ------------------------- | --------- | ------------------------ |
| `embedding_model`         | 모델 이름 | `text-embedding-3-large` |
| `embedding_model_version` | 설정 버전 | `v3`                     |
| `embedding_dimension`     | 벡터 차원 | `3072`                   |

Embedding 모델을 업그레이드해야 할 때는 다음 절차를 따르는 것을 권장합니다.

1. 기존 벡터 공간과 새 벡터 공간이 호환되지 않는다면, 새 모델로 문서를 다시 인코딩해 새 인덱스에 기록합니다.
2. 재구축하는 동안 발생한 추가, 수정, 삭제를 새 인덱스에 동기화하고, 권한 변경도 반영되었는지 확인합니다.
3. 같은 질문 세트로 두 가지 설정을 각각 테스트해 Recall과 답변 품질을 비교합니다.
4. **질의 쪽의 인코딩 설정과 그에 대응하는 인덱스를 함께 전환합니다.** 인덱스 별칭(alias)만 바꾸면 기존 모델이 만든 질의 벡터로 새 인덱스를 조회하게 될 수 있습니다.
5. 롤백을 지원해야 한다면, 롤백 가능 기간 동안 기존 인덱스도 계속 동기화하거나 재생(replay) 가능한 변경 기록을 보존합니다.

## 갱신을 지원하는 메타데이터 체계는 어떻게 설계하나요?

검색으로 가져온 문장이 어느 문서의 어느 버전, 몇 페이지에서 나왔는지 어떻게 알 수 있을까요? 이를 위해서는 분할할 때 이런 정보를 텍스트 조각(Chunk)과 연결해 두어야 합니다. 아래는 그 예시입니다.

```json
{
  "doc_id": "doc-uuid-001",
  "chunk_id": "chunk-uuid-001",
  "content_hash": "sha256:abc123...",
  "version_id": 3,
  "chunk_strategy": "semantic",
  "chunk_size": 512,
  "chunk_overlap": 50,
  "source_id": "confluence-page-123",
  "source_type": "confluence",
  "title": "주문 센터 API 문서",
  "section_path": "기술 문서 / 주문 시스템 / API 규격",
  "page": 5,
  "tenant_id": "tenant-001",
  "acl": ["role:admin", "team:order-team"],
  "created_at": "2025-03-01T10:00:00Z",
  "updated_at": "2025-04-15T14:30:00Z",
  "embedding_model": "text-embedding-3-large",
  "embedding_model_version": "v3",
  "embedding_dimension": 3072,
  "is_deleted": false
}
```

분할 전략도 버전으로 관리해야 합니다. 분할 방식, 중복률, 파싱 방식이 바뀌면 그 영향은 Embedding 모델 못지않게 크므로, 재구축이나 이중 인덱스 카나리를 트리거해야 합니다. `chunk_strategy`, `chunk_size`, `chunk_overlap` 같은 필드를 기록해 두어야 이후 평가와 롤백에 근거가 생깁니다.

**본문 내용이 바뀌지 않았다면 갱신을 건너뛰어도 될까요?** 꼭 그렇지는 않습니다.

실제로 Embedding 모델에 입력하는 텍스트에 대해 해시값(예: SHA-256)을 계산하고, 그 결과를 `content_hash` 필드에 저장할 수 있습니다. 텍스트와 인코딩 설정이 모두 그대로라면 기존 벡터를 재사용할 수 있습니다. 인코딩하기 전에 제목과 섹션 경로를 이어 붙인다면, 그 내용도 해시 계산에 포함해야 합니다.

벡터를 재사용할 수 있더라도 문서의 버전, 페이지 번호, 권한 같은 정보는 바뀔 수 있습니다. 관리자만 볼 수 있는 문서와 공개 문서에 완전히 똑같은 문장이 들어 있더라도, 두 문서 각각의 출처와 권한은 따로 보존해야 합니다.

`version_id`는 문서의 수정 횟수를 기록합니다. 문서가 갱신될 때마다 `version_id`를 1씩 올립니다. `content_hash`와 함께 사용하면 변경 이력을 추적할 수 있고 롤백도 편해집니다.

`is_deleted`는 소프트 삭제(soft delete) 표시입니다. 벡터 DB에서만 레코드를 지우고 메타데이터 DB에 삭제 상태를 남기지 않으면, 감사, 복구, 인덱스 간 동기화의 근거를 잃게 됩니다. 삭제 이벤트를 받으면 먼저 `is_deleted`를 `true`로 설정할 수 있습니다. 다시 업로드하면 새 버전을 만들거나 레코드를 복원하고 `content_hash`를 다시 계산합니다. 질의할 때는 기본적으로 `is_deleted = false`인 레코드만 남깁니다.

소프트 삭제는 새 문서와 이전 문서를 구분하기 위한 것만이 아닙니다. 감사, 실수로 삭제한 문서의 복구, 물리 삭제의 지연, 시스템 간 일관성에 대한 완충 구간도 마련해 줍니다.

`tenant_id`와 `acl`은 멀티테넌트와 권한 통제의 기초입니다. 모델 컨텍스트에 들어갈 모든 내용은 먼저 권한 검사를 통과해야 하며, 보통 검색 전이나 검색 중에 테넌트, 역할, 리소스 ACL로 필터링해서 권한 없는 문서가 Top-K를 차지하거나 모델에 유출되지 않도록 합니다. 동적 권한이나 조직 간 상속 같은 복잡한 규칙은 후보 Recall 이후에 다시 검증할 수 있지만, 이 2차 검증은 반드시 모델 컨텍스트를 조립하기 전에 이루어져야 합니다. 인용을 반환하기 전에 한 번 더 대조하는 것은 방어적 점검으로 추가할 수 있습니다.

## 문서의 추가, 수정, 삭제는 어떻게 동기화하나요?

아래 그림은 문서를 추가하거나 수정할 때 어떤 벡터를 재사용할 수 있는지, 그리고 어떤 곳에 동시에 기록해야 하는지를 보여 줍니다. 문서를 삭제할 때는 벡터를 다시 계산할 필요가 없습니다.

```mermaid
flowchart TD
    %% ========== 색상 선언 ==========
    classDef source fill:#3498DB,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef process fill:#E67E22,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef storage fill:#27AE60,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef monitor fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef error fill:#C0392B,color:#FFFFFF,stroke:none,rx:10,ry:10

    Source[원본 시스템<br/>Confluence/Git/DB]:::source
    Detect[변경 감지<br/>Webhook/CDC/주기적 폴링]:::process
    Queue[메시지 큐<br/>Kafka/RabbitMQ]:::process
    Process[문서 처리<br/>파싱/분할/해시]:::process
    Dedup[입력 텍스트와 인코딩 설정 비교]:::process
    Reuse[기존 벡터 재사용]:::process
    Embed[Embedding<br/>벡터 생성]:::process
    Metadata[메타데이터 DB<br/>PostgreSQL/MySQL]:::storage
    Vector[벡터 DB<br/>Pinecone/Milvus/pgvector]:::storage
    Fulltext[전문 인덱스<br/>ES/Solr]:::storage
    Monitor[모니터링 알림<br/>갱신 상태/Recall]:::monitor
    Error[오류 처리<br/>재시도/데드 레터 큐]:::error

    Source --> Detect
    Detect --> Queue
    Queue --> Process
    Process --> Dedup
    Dedup -->|변경 없음| Reuse
    Dedup -->|변경 있음| Embed
    Reuse --> Vector
    Embed --> Vector
    Process --> Metadata
    Process --> Fulltext
    Metadata -->|기록 실패| Error
    Vector -->|기록 실패| Error
    Vector --> Monitor
    Metadata --> Monitor
    Fulltext --> Monitor
    Fulltext -->|기록 실패| Error
    Process -->|처리 실패| Error
    Error -->|재시도| Queue
    Monitor -->|이상| Error

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

벡터 DB에는 기록이 성공했는데 전문 인덱스에는 기록이 실패했다면, 새 버전 문서를 사용 가능 상태로 표시해도 될까요? 안 됩니다. 메타데이터 DB에 저장소별 기록 상태를 따로 남기고, 백그라운드 작업이 주기적으로 상태를 비교해 실패한 부분을 다시 기록하게 하면 됩니다. 필요한 인덱스가 모두 준비된 뒤에 새 버전을 발행합니다.

### 문서 추가

추가는 세 가지 작업 중 가장 단순합니다. 일반적인 흐름은 다음과 같습니다. 문서를 파싱해 본문, 제목, 계층 구조를 추출하고, 정해진 전략에 따라 Chunk로 분할하고, 각 Chunk의 `content_hash`를 계산하고, 해시가 이미 존재하는지 확인합니다. 존재하지 않으면 벡터를 생성하여 벡터 DB, 메타데이터 DB, 전문 인덱스에 기록합니다.

멱등성이 중요합니다. 추가 작업은 반복 실행할 수 있어야 합니다. 메시지 큐가 같은 메시지를 중복 전달하거나 worker가 크래시 후 재시작되어 다시 처리하더라도 중복 레코드가 생겨서는 안 됩니다.

### 문서 수정

수정은 추가보다 복잡하며, 핵심 문제는 이전 버전의 데이터를 어떻게 하느냐입니다.

질의가 두 버전의 내용을 동시에 보는 일도, 갱신 도중 일시적으로 어떤 버전도 조회되지 않는 일도 피해야 합니다. 흔한 방법은 먼저 보이지 않는 새 버전을 기록한 뒤 활성 버전을 원자적으로 전환하는 것입니다.

1. `doc_id`로 메타데이터 DB를 조회해 현재 활성 버전과 이전 `chunk_id` 목록을 기록합니다.
2. 새 `version_id`가 붙은 Chunk, 벡터, 전문 인덱스를 기록하고 `status = 'building'`을 유지해 온라인 검색에 참여시키지 않습니다.
3. 세 곳의 기록 결과를 검증한 뒤, 메타데이터 DB 또는 인덱스 별칭에서 활성 버전을 새 버전으로 원자적으로 전환합니다.
4. 이전 버전을 삭제로 표시하고 보존 정책에 따라 비동기로 정리합니다.

**`upsert`가 있으면 이전 버전을 따로 처리하지 않아도 될까요?**

처리해야 합니다. 원래 문서가 3개의 Chunk로 나뉘어 있었는데 수정 후에는 2개만 남았다고 가정해 보겠습니다. 기존 기본 키로 앞의 두 Chunk를 덮어쓰더라도 세 번째 Chunk는 저절로 사라지지 않습니다. 게다가 하나씩 교체하는 도중에는 사용자가 새 버전과 이전 버전의 내용을 동시에 조회할 수도 있습니다.

앞에서 설명한 방식은 버전마다 Chunk에 서로 다른 기본 키를 부여합니다. 질의 시에는 현재 활성 버전만 사용하고, 이전 데이터를 정리할 때도 `doc_id`와 이전 `version_id`를 함께 지정해 새 버전을 잘못 지우는 일을 막아야 합니다.

### 문서 삭제

삭제는 소프트 삭제와 물리 삭제로 나눌 수 있습니다.

소프트 삭제는 `is_deleted` 표시를 `true`로 설정하는 것입니다. 변경 이력을 보존하고 실수로 삭제한 경우를 처리하기에는 편리하지만, 데이터를 즉시 지워야 하는 컴플라이언스 요청에는 적합하지 않습니다.

물리 삭제는 벡터 DB, 메타데이터 DB, 전문 인덱스와 관련 캐시에서 레코드를 제거하는 것입니다. 소프트 삭제 기록을 얼마나 오래 보존할지는 업무 복구 목표, 데이터 분류, 컴플라이언스 요건에 따라 정해야 하며, 고정된 일수를 범용 기본값으로 삼아서는 안 됩니다.

소프트 삭제는 복구와 감사에 편리하지만 저장 비용과 필터링 부담이 늘어납니다. 물리 삭제는 더 철저하여 컴플라이언스에 따른 삭제나 민감 데이터 삭제에 적합하지만 복구 비용이 높습니다. 프로덕션에서는 “소프트 삭제 + 지연된 물리 삭제 + 삭제 감사 로그”가 더 흔합니다. 민감한 문서라면 rerank 캐시나 LLM 컨텍스트 캐시 같은 우회 경로의 캐시도 정리해야 합니다.

또 다른 경우로, 문서는 그대로 있는데 접근 권한이 바뀌는 상황이 있습니다. 예를 들어 어떤 문서가 모든 직원에게 보이던 상태에서 관리자 전용으로 바뀌었다면, 최신 권한을 기준으로 검색 결과와 캐시 적중 결과를 검증해야 합니다. 그런 다음 백그라운드에서 각 저장소의 접근 제어 목록(ACL)을 동기화합니다. 모델에 입력해 인코딩하는 텍스트가 바뀌지 않았다면 해당 메타데이터만 갱신해도 됩니다.

## 증분 갱신과 전체 재구축은 각각 어떤 상황에 적합한가요?

흔한 조합은 일상적인 변화에는 증분 갱신을 쓰고, 모델 업그레이드, 분할 전략 이전, 심각한 데이터 불일치가 있을 때 전체 재구축을 실행하는 것입니다. 정기적으로 전체 재구축을 할지는 인덱스 구현, 갱신 빈도, 일관성 점검 결과를 보고 판단합니다.

| 차원        | 증분 갱신                | 전체 재구축                                          |
| ----------- | ------------------------ | ---------------------------------------------------- |
| 트리거 조건 | 문서 변경 이벤트         | 예약 작업 또는 수동 트리거                           |
| 적용 범위   | 변경된 문서만            | 지식 베이스 전체                                     |
| 연산 비용   | 낮음. 변경 부분만 처리   | 높음. 모든 데이터를 처리해야 함                      |
| 갱신 지연   | 낮음. 준실시간 가능      | 높음. 수 시간이 걸릴 수 있음                         |
| 데이터 일관성 | 변경 감지의 정확성에 의존 | 원본 시스템의 스냅샷이나 버전 타임스탬프를 기준으로 원본 시스템과의 일치를 보장해야 함 |
| 적합한 시나리오 | 일상적 변경, 빈번한 갱신 | 모델 업그레이드, 전략 조정, 장애 복구                |
| 주요 위험   | 변경 감지 누락으로 데이터가 낡음 | 추가 연산과 저장 공간 소모, 전환 방안이 불완전하면 서비스에 영향 |

### 증분 갱신은 어떤 상황에 적합한가요?

증분 갱신은 문서 변경 빈도가 중간 정도이고, 실시간성이 요구되며, 지식 베이스 규모가 큰 시나리오에 적합합니다. 예를 들어 하루에 수십~수백 건의 문서 변경이 있고, 업무상 분 단위 동기화를 받아들일 수 있으며, 전체 재구축 비용이 비교적 높은 경우입니다.

증분 갱신은 변경 감지 메커니즘에 의존합니다. 흔한 방안은 세 가지입니다.

1. Webhook / 이벤트 기반: Confluence, Git, 데이터베이스 같은 원본 시스템이 변경 알림을 능동적으로 제공하고 RAG 시스템이 이를 구독해 처리합니다. 지연이 가장 낮지만 원본 시스템이 이를 지원해야 합니다.
2. CDC(Change Data Capture): 데이터베이스의 binlog나 변경 로그를 구독해 데이터 변화를 포착합니다. 구조화된 데이터 소스에 적합합니다.
3. 주기적 폴링: 5분마다 원본 시스템을 스캔하는 식으로 고정 간격마다 `updated_at` 타임스탬프를 비교합니다. 구현은 간단하지만 지연이 있고 원본 시스템에도 부하를 줍니다.

프로덕션에서 더 안정적인 것은 이벤트 기반 + 폴링 보완입니다. 이벤트 기반이 일상적인 증분을 처리하고, 폴링은 누락 감지를 막는 용도로 씁니다. 중간에 Kafka, RocketMQ 같은 메시지 큐를 두어 원본 시스템과 RAG 처리 흐름을 분리합니다.

### 전체 재구축은 어떤 상황에 적합한가요?

전체 재구축은 보통 다음과 같은 경우에 사용합니다.

- 기존 문서 벡터와 호환되지 않는 Embedding 모델로 교체하는 경우.
- Chunk 전략 조정. 예를 들어 고정 500 Token에서 시맨틱 분할로 바꾸는 경우입니다. 전체 재구축을 할 수도 있고 버전별 인덱스로 단계적으로 이전할 수도 있지만, 동일한 평가와 검색 파이프라인에서 전략 버전을 구분할 수 있어야 합니다.
- 데이터 구조 변경. 예를 들어 새 필드가 반드시 인덱싱에 참여해야 하는데 저장 시스템이 제자리에서 보완 구축을 지원하지 않는 경우입니다.
- 심각한 장애 복구. 증분 파이프라인이 오랫동안 작동하지 않아 데이터가 눈에 띄게 낡은 경우입니다.
- 정기적인 상태 유지 관리. 일부 벡터 DB는 빈번한 삭제 후에 tombstone 삭제 표시와 인덱스 단편화가 남고 Recall이 저하되기도 합니다. 구체적인 양상은 인덱스 유형과 제품 구현에 따라 다르므로, HNSW + tombstone 정리 메커니즘 기반 제품 같은 경우에는 해당 벡터 DB 문서를 확인하는 것이 좋습니다.

전체 재구축에서 가장 우려되는 것은 서비스 중단입니다. 비교적 안정적인 방법은 인덱스 별칭 전환입니다.

```mermaid
flowchart LR
    %% ========== 색상 선언 ==========
    classDef alias fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef index fill:#3498DB,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef active fill:#27AE60,color:#FFFFFF,stroke:none,rx:10,ry:10

    subgraph Build["재구축 단계"]
        Old[기존 인덱스<br/>index_v1]:::index
        BuildProcess[백그라운드 재구축<br/>index_v2]:::index
    end

    subgraph Switch["전환 단계"]
        Alias["prod_index<br/>별칭"]:::alias
        New[새 인덱스<br/>index_v2]:::active
        Old2[기존 인덱스<br/>index_v1]:::index
    end

    Old -->|현재 서비스| Alias
    BuildProcess -->|검증 완료| Alias
    Alias -->|전환| New
    Old2 -.->|예비로 보존| Alias

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

단계는 대략 다음과 같습니다.

1. 질의 서비스는 인덱스 별칭 `prod_index`를 통해 접근하며, 기존 인덱스는 `index_v1`입니다.
2. 원본 데이터 스냅숏에 해당하는 변경 위치를 기록하고, 백그라운드에서 스냅숏을 기반으로 새 인덱스 `index_v2`를 구축합니다.
3. 기록한 위치부터 증분 변경을 재생합니다. 전환 전에 새 인덱스가 기존 인덱스를 따라잡았는지, 이후의 변경도 계속 동기화되는지 확인합니다.
4. 검증을 통과하면 별칭 `prod_index`가 `index_v2`를 가리키게 합니다. 여기서는 질의 인코딩 방식이 바뀌지 않고, 저장 시스템이 별칭의 원자적 전환을 지원한다고 가정합니다.
5. 롤백할 때 변경분을 보완할 수 있도록 기존 인덱스를 일정 기간 보존합니다. 롤백이 필요 없음을 확인한 뒤 정리합니다.

### 프로덕션 환경의 안정 운영 전략

증분 파이프라인은 Webhook이나 CDC로 일상적인 변경을 포착하고, 폴링과 reconciliation으로 누락된 기록, 누락된 삭제, 순서가 뒤바뀐 이벤트를 발견합니다. 전체 재구축은 필요할 때 트리거합니다. 모델 업그레이드, 인덱스 전략 이전, 일관성 점검의 지속적인 실패가 있을 때 실행합니다. 일부 시스템은 주기적인 재구축을 계획하기도 하지만, 그 주기는 인덱스 구현, 삭제 비율, 재구축 비용, 일관성 지표를 바탕으로 정해야 하며 일괄적으로 주 단위나 월 단위로 설정해서는 안 됩니다.

## 갱신 파이프라인을 안정적이고 신뢰할 수 있게 만들려면 어떻게 하나요?

### 멱등성 갱신: 메시지 큐의 좋은 짝

소비자가 벡터를 데이터베이스에 막 기록했는데 메시지를 확인(ack)하기도 전에 다운되었고, 재시작 후 같은 메시지를 다시 받았다고 해 보겠습니다. 이때 다시 처리하더라도 한 번만 처리한 것과 같은 결과가 나와야 하는데, 이것이 바로 **멱등성**입니다.

**`doc_id + version_id`를 유일 키로 써도 될까요?** 한 행이 문서 한 버전을 나타낸다면 괜찮습니다. 한 행이 Chunk 하나를 나타낸다면 한 버전의 문서는 보통 여러 행에 대응하므로 블록 번호도 함께 넣어야 합니다. 내용 해시만 추가하는 것도 문제가 있는데, 같은 문장이 서로 다른 장(章)에 한 번씩 나타날 수 있기 때문입니다.

아래는 Python 의사 코드로 단일 Chunk의 기록 이벤트를 처리하는 방법을 보여 줍니다. `doc_id`는 전역에서 유일하고, 같은 버전과 같은 분할 설정에서는 블록 번호가 고정이며, 테이블에는 `(doc_id, chunk_id)`에 유일 제약이 걸려 있다고 가정합니다. 여기서 `ready`는 해당 블록의 벡터 기록이 성공했다는 뜻일 뿐이며, 문서 전체는 앞서 설명한 단계에 따라 별도로 발행해야 합니다.

`claim_token`은 이번에 작업을 가져간 consumer를 식별하고, `claimed_at`은 가져간 시각을 기록합니다. 다른 consumer는 작업이 실패했거나 임대 시간(lease)이 만료된 뒤에만 다시 가져갈 수 있습니다.

```python
from uuid import uuid4


def process_document_change(event):
    doc_id = event['doc_id']
    content = event['content']
    version_id = event['version_id']
    chunk_hash = compute_hash(content)

    # 같은 이벤트를 재시도할 때는 같은 기본 키를 사용하고, 위치가 다른 같은 텍스트는 각각 보존
    chunk_id = f"{doc_id}_{version_id}_{event['chunk_no']}"

    # 중복 이벤트는 새 레코드를 만들지 않으며, 실패한 레코드는 원래 상태에서 계속 처리할 수 있음
    db.execute("""
        INSERT INTO chunks (
            doc_id, chunk_id, content_hash, version_id, is_deleted, index_status
        )
        VALUES (
            :doc_id, :chunk_id, :content_hash, :version_id, false, 'pending'
        )
        ON CONFLICT (doc_id, chunk_id) DO NOTHING
    """, {
        'doc_id': doc_id,
        'chunk_id': chunk_id,
        'content_hash': chunk_hash,
        'version_id': version_id
    })

    claim_token = str(uuid4())
    claimed = db.fetch_one("""
        UPDATE chunks
        SET index_status = 'processing',
            claim_token = :claim_token,
            claimed_at = CURRENT_TIMESTAMP
        WHERE doc_id = :doc_id
          AND chunk_id = :chunk_id
          AND is_deleted = false
          AND (
              index_status IN ('pending', 'partial_failed')
              OR (
                  index_status = 'processing'
                  AND claimed_at < CURRENT_TIMESTAMP - INTERVAL '10 minutes'
              )
          )
        RETURNING chunk_id
    """, {
        'doc_id': doc_id,
        'chunk_id': chunk_id,
        'claim_token': claim_token
    })

    # 이미 완료되었거나, 삭제되었거나, 다른 consumer가 아직 처리 중인 레코드는 가져가지 않음
    if claimed is None:
        logger.info(f"No pending work for chunk {chunk_id}")
        return

    try:
        # upsert는 반드시 chunk_id를 멱등 키로 해야 하며, 반복 실행해도 벡터가 여러 개 생기지 않음
        embedding = embedding_model.encode(content)
        vector_db.upsert(doc_id, chunk_id, embedding, {
            'doc_id': doc_id,
            'content_hash': chunk_hash,
            'version_id': version_id,
            'updated_at': now()
        })

        db.execute("""
            UPDATE chunks
            SET index_status = 'ready',
                claim_token = NULL,
                claimed_at = NULL
            WHERE doc_id = :doc_id
              AND chunk_id = :chunk_id
              AND claim_token = :claim_token
        """, {
            'doc_id': doc_id,
            'chunk_id': chunk_id,
            'claim_token': claim_token
        })
    except Exception as e:
        db.execute("""
            UPDATE chunks
            SET index_status = 'partial_failed',
                claim_token = NULL,
                claimed_at = NULL
            WHERE doc_id = :doc_id
              AND chunk_id = :chunk_id
              AND claim_token = :claim_token
        """, {
            'doc_id': doc_id,
            'chunk_id': chunk_id,
            'claim_token': claim_token
        })
        logger.error(f"Failed to process {doc_id}: {e}")
        raise
```

유일 제약은 중복 제거를 담당하고, 조건부 갱신은 작업의 원자적 선점을 담당하며, `partial_failed`는 이후 재시도가 벡터 기록을 이어서 할 수 있게 해 줍니다. 여기서는 선점 결과를 얻기 위해 PostgreSQL 스타일의 `RETURNING`을 사용하여, 데이터베이스 드라이버마다 동작이 다른 `rowcount`에 의존하지 않도록 했습니다. 업무 데이터베이스와 벡터 데이터베이스를 하나의 트랜잭션에 넣을 수 없다면 벡터 기록은 `chunk_id` 기준으로 멱등해야 합니다. 벡터는 이미 기록되었는데 상태 갱신이 실패하더라도, 재시도 시 안전하게 다시 `upsert`할 수 있습니다. 프로덕션 환경에서는 임대 시간(lease)을 넘긴 `processing` 레코드를 스캔하는 예약 작업도 필요합니다.

### 순서가 뒤바뀐 이벤트 처리

v3를 먼저 받고 v2를 나중에 받았을 때, 버전 번호로 걸러내기만 하면 충분할까요? 다른 경우도 살펴보겠습니다.

1. v2가 먼저 도착해 벡터 생성을 시작했는데, 시간이 오래 걸립니다.
2. v3가 나중에 도착했지만 먼저 구축을 마쳤고, 이미 외부에 서비스되고 있습니다.
3. 이때서야 v2가 완료됩니다. 활성 버전을 그대로 수정하면 문서가 다시 v2로 돌아가 버립니다.

따라서 **처리 전에 버전 번호를 한 번 확인하는 것만으로는 부족하며, 발행할 때도 확인해야 합니다**. 원본 시스템이 변경마다 단조 증가하는 버전 번호를 부여하고, 메타데이터 DB가 수신한 최신 버전을 `latest_version`으로 기록해 두었다고 가정합니다. 새 버전에 필요한 인덱스가 모두 준비된 것을 확인한 뒤에는 조건이 달린 SQL 한 문장으로 활성 버전을 갱신할 수 있습니다.

```sql
UPDATE documents
SET active_version = :version
WHERE doc_id = :doc_id
  AND latest_version = :version
  AND is_deleted = false
  AND (active_version IS NULL OR active_version < :version);
```

이때 `latest_version`이 이미 3이라면 v2의 갱신은 적용되지 않습니다. 갱신된 레코드가 없을 때는 버전이 이미 오래되었는지, 문서가 삭제되었는지, 같은 버전이 중복 발행되었는지를 구분해야 합니다. 삭제 이벤트도 버전 번호를 기록해야 합니다. 그래야 늦게 도착한 오래된 이벤트가 이미 삭제된 문서를 다시 발행하는 일을 막을 수 있습니다.

### 실패 재시도와 데드 레터 큐

처리 파이프라인의 어느 단계에서든 실패할 수 있습니다. 네트워크 흔들림, API 요청 제한, 벡터 DB의 일시적 불능, 파서 예외 모두 발생합니다.

비교적 안정적인 전략은 지수 백오프 재시도 + 데드 레터 큐 보완입니다.

```python
def process_with_retry(event, max_retries=3):
    # max_retries는 첫 시도가 실패한 뒤 최대 몇 번까지 더 재시도할지를 나타냄
    for attempt in range(max_retries + 1):
        try:
            process_document_change(event)
            return  # 성공, 바로 반환
        except TransientError as e:
            if attempt == max_retries:
                break
            wait_time = 2 ** (attempt + 1)  # 지수 백오프: 2s, 4s, 8s
            logger.warning(f"Attempt {attempt + 1} failed: {e}, retrying in {wait_time}s")
            time.sleep(wait_time)
        except PermanentError as e:
            # 영구적 오류(예: 형식 오류)는 재시도하지 않고 바로 데드 레터 큐로 보냄
            logger.error(f"Permanent error, sending to DLQ: {e}")
            dlq.send(event, reason=str(e))
            return

    # 최대 재시도 횟수를 초과하면 데드 레터 큐로 보내고 알림 발생
    logger.error(f"Max retries exceeded for {event['doc_id']}")
    dlq.send(event, reason="max_retries_exceeded")
    alert.trigger(f"Document update failed after {max_retries} retries: {event['doc_id']}")
```

오류 분류가 중요합니다. 네트워크 타임아웃이나 API 요청 제한 같은 일시적 오류는 재시도할 수 있지만, 형식 오류나 필드 누락 같은 영구적 오류는 몇 번을 재시도해도 성공하지 못하고 자원만 낭비하므로 반복해서 재시도해서는 안 됩니다.

데드 레터 큐의 메시지를 계속 쌓아 두어서는 안 됩니다. 일주일에 한 번처럼 정기적으로 리뷰하고, 원인을 고친 뒤 다시 전달하는 것을 권장합니다.

### 롤백 메커니즘: 문제가 생겼을 때의 비상 통로

월요일에 새 인덱스로 전환하고, 화요일에 문서 한 편을 삭제했는데, 수요일에 검색 품질이 나빠진 것을 발견했다고 가정해 봅시다. 별칭을 월요일의 기존 인덱스로 곧바로 되돌려도 될까요?

이틀 동안 새 인덱스만 변경 사항을 받았다면, 그대로 되돌릴 경우 이미 삭제한 그 문서가 다시 검색될 수 있습니다. 롤백 전에 아래 사항을 먼저 확인하는 것이 좋습니다.

1. 기존 인덱스에 이틀 동안의 추가·수정·삭제가 동기화되었는가? 그렇지 않다면 변경 기록을 바탕으로 먼저 보완해야 합니다. 과거 스냅샷에서 복구할 때도 마찬가지입니다.
2. 쿼리 쪽의 Embedding 모델과 인코딩 설정이 기존 인덱스와 짝이 맞는가?
3. 앞서 회수한 권한이, 기존 데이터를 복구하면서 사용자에게 다시 부여되지는 않았는가? **인덱스를 롤백할 때도 현재 권한을 기준으로 검증해야 하며**, 필요하면 영향받는 검색 진입점을 먼저 중지하고 캐시를 비웁니다.

이상이 없음을 확인한 뒤에 전환하고, 이미 알려진 문제 사례로 검색 결과와 인용 출처를 점검합니다.

### 카나리 배포: 새 전략은 먼저 소량 트래픽으로 검증

먼저 일부 사용자에게만 새 인덱스를 쓰게 하거나, 같은 질의를 새 인덱스와 기존 인덱스에 동시에 보내되 기존 인덱스의 결과만 사용자에게 반환하는 방식을 쓸 수 있습니다. 비교할 때는 두 인덱스가 포함하는 문서 범위가 같아야 합니다. 그렇지 않으면 결과 차이가 검색 전략 때문인지 자료 누락 때문인지 판단하기 어렵습니다.

카나리 기간에는 다음 지표를 중점적으로 주시해야 합니다. 아래 임계값은 예시일 뿐이며, 프로덕션 환경에서는 과거 기준선, 오프라인 평가 세트, 온라인 A/B 결과를 바탕으로 보정해야 하고 그대로 베껴 쓰면 안 됩니다.

| 지표                          | 의미                                                | 알림 임계값 |
| ----------------------------- | --------------------------------------------------- | ----------- |
| `retrieval_hit_rate@10`       | 상위 10개 결과 중 근거를 하나 이상 찾아낸 질문의 비율 | 하락 > 5%   |
| `avg_answer_latency`          | 평균 답변 지연 시간                                 | 상승 > 20%  |
| `citation_accuracy`           | 인용 정확도                                         | 하락 > 3%   |
| `user_feedback_negative_rate` | 사용자 부정 피드백 비율                             | 상승 > 2%   |

핵심 지표 중 하나라도 알림이 발생하면 카나리를 일시 중지하고 먼저 문제를 조사해야 합니다. 전체 출시 후에야 Recall 품질이 떨어진 것을 발견하지 마세요.

## 지식 베이스 갱신에는 어떤 흔한 함정이 있나요?

### 함정 1: 새 벡터만 삽입하고 이전 벡터를 삭제하지 않음

가장 흔한 문제입니다. 문서가 5번 수정되면 벡터 DB에 5개 버전이 남습니다. 사용자가 질의하면 이전 버전이 Recall되고, 모델은 낡은 정보를 바탕으로 답합니다.

먼저 새 버전을 기록하고 검증한 다음 활성 버전을 전환하고, 마지막에 이전 버전의 `doc_id + version_id`를 기준으로 정리합니다. 먼저 삭제하고 나중에 기록하는 방식은 기록에 실패하면 두 버전 모두 조회되지 않게 됩니다.

### 함정 2: Embedding 모델 혼용

인덱싱에는 모델 A를 쓰고, 질의 쪽에서는 A와 호환되지 않는 모델 B로 바꿔 쓰는 경우입니다. 벡터 차원이 같더라도 계산된 거리는 의미적 관련성을 제대로 반영하기 어렵습니다.

해결 방법은 `embedding_model`과 `embedding_model_version`을 필수 메타데이터로 삼는 것입니다. 질의 전에 모델 버전을 검증하고, 일치하지 않으면 거부하거나 서비스 저하(Fallback)를 합니다.

### 함정 3: Chunk 전략은 바뀌었는데 기존 데이터를 재구축하지 않음

고정 길이 분할에서 시맨틱 분할로, 500 Token에서 800 Token으로 바꿨는데 새 문서에만 적용되고 기존 데이터는 이전 전략 그대로인 경우입니다. 그러면 한 지식 베이스에 여러 분할 로직이 섞이고, Recall 평가도 몹시 뒤죽박죽이 됩니다.

해결 방법은 Chunk 전략에 버전을 부여하는 것입니다. 전체 재구축을 할 수도 있고, 새 버전 인덱스를 먼저 기록한 뒤 이전 문서를 단계적으로 이전하고 검증한 후 활성 버전을 전환할 수도 있습니다. 버전 표시 없이 두 전략을 섞어 쓰게 해서는 안 됩니다.

### 함정 4: 문서를 삭제한 뒤에도 Recall됨

소프트 삭제를 제대로 하지 않았거나, 삭제 로직이 벡터 DB만 처리하고 전문 인덱스는 처리하지 않은 경우입니다.

삭제 작업은 세 곳이 일관되어야 합니다. 벡터 DB, 메타데이터 DB, 전문 인덱스를 모두 동기화해 처리해야 합니다. 더 안정적인 방법은 outbox pattern으로 변경 이벤트를 기록하고 consumer가 멱등적으로 실행하게 하는 것입니다. 이에 더해 정기적인 reconciliation으로 원본 시스템, 메타데이터 DB, 벡터 DB, 전문 인덱스를 대조해 누락된 삭제, 누락된 기록, 순서가 뒤바뀐 이벤트를 바로잡습니다.

### 함정 5: 권한 메타데이터 비동기화

문서 권한이 “공개”에서 “관리자 전용”으로 바뀌었는데 벡터 DB의 `acl` 필드가 갱신되지 않은 경우입니다.

먼저 현재 권한 기준으로 접근 권한이 없는 요청을 차단하고, 인덱스에 담긴 권한 정보를 신속히 갱신하며 관련 캐시를 무효화해야 합니다. 권한만 바뀌었다면 보통 기존 벡터를 재사용할 수 있습니다.

### 함정 6: 변경 감지 누락

Webhook 미발송, CDC 지연, 너무 큰 폴링 간격은 모두 문서가 이미 바뀌었는데 인덱스는 바뀌지 않은 상황을 만듭니다.

해결 방법은 이벤트 기반 + 폴링 보완입니다. 동시에 데이터 신선도 모니터링을 구축해 원본 시스템과 벡터 DB의 `updated_at`을 정기적으로 점검합니다. 원본 시스템의 시각이 인덱스 시각보다 임계값 이상 앞서면 알림을 발생시키고, 필요하면 자동으로 재인덱싱합니다.

## 지식 베이스 갱신의 관측 가능성은 어떻게 확보하나요?

문서를 갱신한 뒤 새 버전이 조회되기까지 얼마나 걸릴까요? 시간이 초과되었다면 메시지가 아직 큐에 들어가지 않은 것일까요, 아니면 벡터 기록이 실패한 것일까요? 아래는 문제를 찾아내는 데 쓸 수 있는 지표입니다. 표의 임계값은 예시일 뿐이며, 실제 값은 업무가 허용할 수 있는 동기화 지연과 과거 데이터에 따라 달라집니다.

| 지표                          | 설명                                                   | 알림 임계값 예시       |
| ----------------------------- | ------------------------------------------------------ | ---------------------- |
| `index_lag_seconds`           | 문서 변경부터 인덱싱 완료까지의 시간                   | > 5분                  |
| `failed_updates_total`        | 실패한 갱신 작업의 누적 수                             | 10분 내 증가량 > 0     |
| `dlq_size`                    | 데드 레터 큐에 현재 쌓인 양                            | > 100                  |
| `retrieval_hit_rate`          | 레이블이 달린 질문 중 상위 K개 안에 근거가 하나 이상 적중한 비율 | 전기 대비 하락 > 5% |
| `stale_docs_count`            | 낡은 문서 수. 원본 시스템은 갱신되었으나 인덱스는 갱신되지 않음 | > 10          |
| `source_to_queue_lag_seconds` | 원본 시스템 변경부터 이벤트 큐 투입까지의 지연         | > 1분                  |
| `queue_to_index_lag_seconds`  | 이벤트 큐 투입부터 인덱싱 완료까지의 지연              | > 5분                  |
| `index_success_rate`          | 인덱싱 성공률                                          | < 99%                  |
| `partial_index_count`         | 일부만 기록에 성공하고 완료되지 않은 문서 수           | > 0이 30분간 지속      |
| `acl_mismatch_count`          | 원본 시스템 ACL과 인덱스 ACL이 불일치하는 수           | > 0                    |

모든 갱신 작업은 감사 로그를 남겨야 하며, 여기에는 `doc_id`, `change_type`(추가 / 수정 / 삭제), `timestamp`, `operator`(자동 / 수동), `result`(성공 / 실패), `error_message`가 포함됩니다. 정말로 문제가 생겼을 때 이 필드들이 어느 레코드가, 어느 단계에서, 언제 실패했는지 빠르게 파악하도록 도와줍니다.

## 출시 점검

출시 전에 네 가지를 검증해야 합니다.

1. 질의 쪽 인코딩 설정이 문서 벡터와 호환되는지.
2. 모든 후보가 모델 컨텍스트에 들어가기 전에 권한 검증을 마치는지.
3. 문서 갱신이 활성 버전이나 별칭의 원자적 전환으로 이루어지는지. 벡터 DB, 메타데이터 DB, 전문 인덱스, 캐시의 실패를 보정 작업이 발견할 수 있는지.
4. `doc_id`, `content_hash`, `version_id`, 인덱스 상태, 감사 로그가 이 파이프라인 전체를 관통하는지.

## 정리

처음의 예시로 돌아가서, v3가 이미 적용되었다고 가정하고 "연차를 신청하려면 얼마나 일찍 해야 하나요"를 검색하면 "영업일 기준 2일 전"만 찾아야 합니다. v2를 저장소에 계속 남겨 둘지는 업무상 롤백과 이전 버전 보존이 필요한지에 달려 있습니다.

갱신 로직을 검증할 때는 v3를 한 번 더 보내 보고, v3가 발행된 뒤에 v2를 보내 보고, 마지막으로 이 매뉴얼을 삭제한 뒤 이전 메시지를 재시도해 볼 수도 있습니다. 이 경우들로 각각 멱등 갱신, 순서가 뒤바뀐 메시지 처리, 삭제 반영 여부를 확인할 수 있습니다.

## 참고 자료

- [How to Update RAG Knowledge Base Without Rebuilding Everything](https://particula.tech/blog/update-rag-knowledge-without-rebuilding)
- [RAG Knowledge Base Management: Updates & Refresh](https://apxml.com/courses/optimizing-rag-for-production/chapter-7-rag-scalability-reliability-maintainability/rag-knowledge-base-updates)
- [RAG in Practice: Versioning, Observability, and Evaluation in Production](https://pub.towardsai.net/rag-in-practice-exploring-versioning-observability-and-evaluation-in-production-systems-85dc28e1d9a8)
- [RAG in Production: Deployment Strategies & Practical Considerations](https://coralogix.com/ai-blog/rag-in-production-deployment-strategies-and-practical-considerations/)
- [23 RAG Pitfalls and How to Fix Them](https://www.nb-data.com/p/23-rag-pitfalls-and-how-to-fix-them)
- [Incremental Indexing Strategies for Large RAG Systems](https://medium.com/@vasanthancomrads/incremental-indexing-strategies-for-large-rag-systems-e3e5a9e2ced7)
- [RAG Series: Embedding Versioning with pgvector](https://www.dbi-services.com/blog/rag-series-embedding-versioning-with-pgvector-why-event-driven-architecture-is-a-precondition-to-ai-data-workflows/)
