---
title: "RAG 지식 베이스 문서는 어떻게 갱신하나: 증분 갱신, 버전 관리, 중복 제거, 전체 재구축"
description: RAG 지식 베이스 갱신의 핵심 목표와 엔지니어링 실무를 깊이 있게 분석합니다. Embedding 모델 일관성, 메타데이터 설계, 동기화 메커니즘, 증분 갱신과 전체 재구축 비교, 프로덕션급 카나리 배포와 롤백 방안, 그리고 흔한 함정을 다룹니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: RAG 지식 베이스 갱신,증분 인덱싱,전체 재구축,버전 관리,벡터 데이터베이스 갱신,Embedding 모델 일관성,중복 제거,멱등성 갱신
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/rag/rag-knowledge-update.md

첫 번째 기업 지식 베이스 RAG 시스템을 출시하고 나면, 많은 팀이 아주 현실적인 문제에 부딪힙니다. 문서는 분명히 갱신되었는데 답변은 여전히 예전 그대로라는 것입니다.

이럴 때 LLM부터 탓하지 마세요. 더 흔한 원인은 지식 베이스가 동기화되지 않았거나, 갱신 파이프라인이 “새 내용 기록”만 하고 이전 버전, 권한, 인덱스 일관성 같은 세부 사항을 처리하지 않았다는 점입니다.

문서 변경이 잦아지면 문제는 더 뚜렷해집니다. 매번 인덱스를 전체 재구축하자니 비용과 시간을 감당할 수 없고, 변경된 부분만 갱신하자니 이전 블록을 빠뜨릴까 걱정됩니다. 새 벡터만 삽입하고 이전 버전을 정리하지 않으면 만료된 내용이 계속 Recall되고, Embedding 모델을 바꾸면 기존 데이터를 전부 다시 인덱싱해야 하는지도 피해 갈 수 없는 문제입니다.

지식 베이스 갱신은 버전, 권한, 여러 인덱스 간의 일관성을 동시에 처리해야 합니다. 이 글에서는 추가, 수정, 삭제라는 세 가지 이벤트를 따라가며 증분 동기화, 전체 재구축, 카나리 배포, 롤백, 모니터링이 어떻게 맞물리는지 설명합니다.

## 지식 베이스 갱신은 어떤 문제를 해결해야 하나요?

구체적인 방안을 이야기하기 전에 먼저 목표를 분명히 하겠습니다.

갱신이 끝나면 검색 결과는 현재 문서와 일치해야 하고 권한을 넘어서면 안 됩니다. 동기화가 실패했을 때는 구체적인 문서와 기록 대상까지 위치를 파악할 수 있어야 하며, 이전 버전의 인덱스로 복구할 수 있어야 합니다.

동적이라는 것은 문서가 바뀌면 인덱스가 따라올 수 있어야 한다는 뜻입니다. 이 “적시”가 반드시 초 단위일 필요는 없으며, 분 단위일 수도 일 단위일 수도 있습니다. 업무가 요구하는 실시간성에 달려 있습니다. 사내 규정 저장소는 하루에 한 번 동기화해도 충분할 수 있지만, 고객 지원 지식 베이스나 컴플라이언스 조항은 더 빨라야 할 수 있습니다.

정확성이란 갱신 후 Recall되는 내용이 현재 문서와 일치해야 한다는 뜻입니다. 문서는 이미 바뀌었는데 모델이 이전 버전을 계속 인용해서는 안 됩니다. 이런 문제가 한 번 발생하면 사용자가 체감하는 정도가 매우 큽니다.

일관성은 더 까다롭습니다. 같은 문서에 여러 버전이 있고, 벡터 DB, 메타데이터 DB, 전문 검색은 서로 다른 시스템이어서, 어느 한쪽이 기록을 빠뜨리거나 지연되면 결과가 불일치할 수 있습니다.

롤백 가능성은 장애가 났을 때 이전의 정상 상태로 빠르게 되돌리기 위한 것이며, 사람이 그때그때 데이터를 고치는 방식에 의존하지 않기 위한 것입니다. 관측 가능성은 갱신 과정을 모니터링할 수 있어야 하고, 갱신 결과를 평가할 수 있어야 하며, 실패 원인을 구체적인 단계까지 추적할 수 있어야 한다는 뜻입니다.

이 목표들은 상식처럼 보이지만, 많은 프로젝트가 첫 단계인 “갱신”만 하고 그 뒤의 단계는 모두 운에 맡깁니다. 그 결과 문서는 열 번 개정되었는데 답변은 첫 번째 버전에 머물러 있고, 민감한 문서를 삭제했는데 몇 달이 지나도 Recall되는 일이 벌어집니다.

## 왜 Embedding 모델은 일관되게 유지해야 하나요?

이 점은 따로 떼어 이야기해야 합니다. 인덱싱에 사용한 Embedding 모델은 질의에 사용하는 모델과 반드시 같아야 합니다.

Embedding 모델은 텍스트를 벡터로 변환하는데, 모델마다 벡터 공간은 서로 호환되지 않습니다. 같은 문장을 OpenAI의 `text-embedding-3-small`로 인코딩한 결과와 sentence-transformers의 `all-MiniLM-L6-v2`로 인코딩한 결과는 서로 비교할 수 없습니다. 인덱싱에는 모델 A를, 질의에는 모델 B를 쓰면 서로 다른 두 공간에서 유사도를 계산하는 셈입니다.

구체적인 양상은 벡터 차원에 따라 달라집니다. 차원이 다르면 보통 같은 인덱스에 넣을 수 없고, 많은 벡터 DB가 삽입이나 질의를 곧바로 거부합니다. 차원은 같지만 모델이 다르면 유사도 점수도 비교 가능성이 없어서 Recall 결과를 신뢰할 수 없습니다. 단순한 “무작위”가 아니라 정렬의 토대 자체가 무너진 것입니다.

프로덕션에서 가장 간과하기 쉬운 시나리오는 두 가지입니다.

**첫 번째는 모델 업그레이드입니다.** 업무 담당자가 새 모델의 성능이 더 좋다고 판단해 `text-embedding-3-small`에서 `text-embedding-3-large`로 바꾸려는 경우입니다. 이는 기존 데이터를 다시 인코딩하고 다시 인덱싱해야 한다는 뜻입니다. 엔지니어링에서는 이중 인덱스 병행 운영과 카나리 트래픽 전환으로 위험을 낮출 수 있지만, 재구축 단계 자체는 피할 수 없습니다.

**두 번째는 로컬 모델과 API 모델의 혼용입니다.** 테스트 환경에서는 로컬 sentence-transformers를, 프로덕션에서는 OpenAI API를 쓰는 경우입니다. 이런 차이는 팀 협업에서 특히 흔하며, 테스트에서는 정상으로 보이다가 출시 후 Recall이 곧바로 반토막이 납니다.

비교적 안정적인 방법은 Embedding 모델 정보를 메타데이터에 기록하고, 질의할 때마다 모델 버전을 검증하는 것입니다. 일치하지 않으면 질의를 거부하거나, 경고 로그를 남기고 더 보수적인 Recall 전략으로 서비스 저하(Fallback)를 합니다.

| 필드                      | 설명      | 예시                     |
| ------------------------- | --------- | ------------------------ |
| `embedding_model`         | 모델 이름 | `text-embedding-3-large` |
| `embedding_model_version` | 모델 버전 | `2025-01-15`             |
| `embedding_dimension`     | 벡터 차원 | `3072`                   |

Embedding 모델을 업그레이드해야 할 때는 다음 절차를 따르는 것을 권장합니다.

1. 새 인덱스에서 새 모델로 모든 데이터를 재구축합니다.
2. 새 인덱스와 기존 인덱스를 한동안 병행 운영하며 Recall과 답변 품질을 비교합니다.
3. 새 인덱스가 안정적임을 확인한 뒤, 인덱스 별칭(alias)으로 트래픽을 새 인덱스로 전환합니다.
4. 빠른 롤백을 위해 기존 인덱스를 일정 기간 보존합니다.
5. 문제가 없음을 확인한 뒤 기존 인덱스를 삭제합니다.

이 접근은 데이터베이스의 블루-그린 배포와 매우 비슷합니다. 제자리에서 고치지 말고, 먼저 새것을 하나 만들고 검증을 통과한 뒤 전환하세요.

## 갱신을 지원하는 메타데이터 체계는 어떻게 설계하나요?

좋은 메타데이터 설계는 증분 갱신과 롤백의 전제 조건입니다. 많은 RAG 시스템이 운영되다 보면 “기억을 잃는” 이유는 문서 내용을 모르기 때문이 아니라, 이 벡터가 어느 문서의 어느 버전에 대응하는지, 언제 적재되었는지, 권한은 무엇인지를 모르기 때문입니다.

모든 Chunk에는 최소한 다음 메타데이터가 있어야 합니다.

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
  "embedding_model_version": "2025-01-15",
  "embedding_dimension": 3072,
  "is_deleted": false
}
```

분할 전략도 버전으로 관리해야 합니다. 분할 방식, 중복률, 파싱 방식이 바뀌면 그 영향은 Embedding 모델 못지않게 크므로, 재구축이나 이중 인덱스 카나리를 트리거해야 합니다. `chunk_strategy`, `chunk_size`, `chunk_overlap` 같은 필드를 기록해 두어야 이후 평가와 롤백에 근거가 생깁니다.

`content_hash`는 증분 갱신의 핵심입니다. 이는 파일 해시가 아니라 문서 본문 또는 Chunk 내용의 해시입니다. 흔한 알고리즘은 몇 가지가 있습니다. MD5는 빠르지만 충돌 위험이 있어 충돌에 민감하지 않은 시나리오에 적합합니다. SHA-256은 충돌 위험이 극히 낮아 프로덕션 사용에 더 권장됩니다. SimHash는 내용이 대체로 같은지 판단하는 데 적합해 웹 페이지 중복 제거에 자주 쓰이지만, 구체적인 변경 지점을 정확히 찾아내지는 못합니다.

프로덕션 환경에서 `content_hash`는 주로 “이 텍스트가 바뀌었는가”를 판단하는 데 쓰입니다. 적재할 때 해시를 계산해 데이터베이스의 기존 레코드와 비교합니다. 같다면 내용이 바뀌지 않은 것이므로 Embedding을 건너뛸 수 있고, 다르다면 다시 인코딩해야 합니다.

`version_id`는 문서의 수정 횟수를 기록합니다. 문서가 갱신될 때마다 `version_id`를 1씩 올립니다. `content_hash`와 함께 사용하면 변경 이력을 추적할 수 있고 롤백도 편해집니다.

`is_deleted`는 소프트 삭제(soft delete) 표시입니다. 벡터 DB에서만 레코드를 지우고 메타데이터 DB에 삭제 상태를 남기지 않으면, 감사, 복구, 인덱스 간 동기화의 근거를 잃게 됩니다. 삭제 이벤트를 받으면 먼저 `is_deleted`를 `true`로 설정할 수 있습니다. 다시 업로드하면 새 버전을 만들거나 레코드를 복원하고 `content_hash`를 다시 계산합니다. 질의할 때는 기본적으로 `is_deleted = false`인 레코드만 남깁니다.

소프트 삭제는 새 문서와 이전 문서를 구분하기 위한 것만이 아닙니다. 감사, 실수로 삭제한 문서의 복구, 물리 삭제의 지연, 시스템 간 일관성에 대한 완충 구간도 마련해 줍니다.

`tenant_id`와 `acl`은 멀티테넌트와 권한 통제의 기초입니다. 모델 컨텍스트에 들어갈 모든 내용은 먼저 권한 검사를 통과해야 하며, 보통 검색 전이나 검색 중에 테넌트, 역할, 리소스 ACL로 필터링해서 권한 없는 문서가 Top-K를 차지하거나 모델에 유출되지 않도록 합니다. 동적 권한이나 조직 간 상속 같은 복잡한 규칙은 후보 Recall 이후에 다시 검증할 수 있지만, 이 2차 검증은 반드시 모델 컨텍스트를 조립하기 전에 이루어져야 합니다. 인용을 반환하기 전에 한 번 더 대조하는 것은 방어적 점검으로 추가할 수 있습니다.

## 문서의 추가, 수정, 삭제는 어떻게 동기화하나요?

문서가 원본 시스템에서 벡터 DB에 이르기까지는 여러 단계를 거칩니다. 어느 한 단계라도 문제가 생기면 데이터 불일치로 이어집니다.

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
    Dedup[중복 검사<br/>content_hash 비교]:::process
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
    Dedup -->|변경 없음| Monitor
    Dedup -->|변경 있음| Embed
    Embed --> Metadata
    Metadata -->|기록 실패| Error
    Embed --> Vector
    Vector -->|기록 실패| Error
    Dedup -->|변경 있음| Fulltext
    Fulltext -->|기록 실패| Error
    Process -->|처리 실패| Error
    Error -->|재시도| Queue
    Monitor -->|이상| Error

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

여기서는 부분 성공에 특히 주의해야 합니다. 벡터 DB, 메타데이터 DB, 전문 인덱스는 보통 같은 트랜잭션 도메인에 있지 않으므로, 세 곳에 한 번에 기록하면 부분 성공이 생기기 쉽습니다. 더 안정적인 방법은 메타데이터 DB를 source of truth로 삼아 각 Chunk의 인덱스 상태를 기록하는 것입니다. 예를 들면 `index_status = 'ready' / 'partial_failed'`입니다. 백그라운드 보정 작업이 실패한 쪽을 주기적으로 재시도하고, reconciliation 스캔으로 차이를 다시 확인합니다.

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

벡터 DB가 기본 키 기반의 원자적 갱신(예: Milvus의 upsert)을 지원한다면 같은 기본 키의 레코드를 바로 덮어쓸 수 있습니다. 다만 upsert는 같은 기본 키를 가진 엔티티만 덮어쓸 수 있다는 점에 유의해야 합니다. 문서를 다시 분할한 뒤 Chunk 수나 `chunk_id`가 바뀌었다면 여전히 `doc_id + version_id` 기준으로 이전 버전의 잔여물을 정리해야 합니다.

저장소가 문서 전체를 원자적으로 교체할 수 없다면 `active_version` 필터, 인덱스 별칭, 이중 인덱스 전환을 사용합니다. 이전 레코드를 먼저 지우고 새 레코드를 쓰면 잠깐의 공백이 생기고, 새 레코드를 먼저 쓰되 버전 필터를 적용하지 않으면 새 내용과 이전 내용이 동시에 적중할 수 있습니다.

아주 흔한 함정은 새 벡터만 쓰고 이전 벡터를 지우지 않는 것입니다.

문서를 10번 수정한 뒤에도 벡터 DB에 검색 가능한 버전이 10개 남아 있다면, 질의가 낡은 내용에 적중할 수 있습니다. 수정 흐름에서는 반드시 이전 버전을 비활성화하고 보존 정책에 따라 이전 벡터를 정리해야 합니다. 그렇지 않으면 지식 베이스가 계속 왜곡됩니다.

### 문서 삭제

삭제는 소프트 삭제와 물리 삭제로 나눌 수 있습니다.

소프트 삭제는 `is_deleted` 표시를 `true`로 설정하는 것입니다. 변경 이력을 보존하고 실수로 삭제한 경우를 처리하기에는 편리하지만, 데이터를 즉시 지워야 하는 컴플라이언스 요청에는 적합하지 않습니다.

물리 삭제는 벡터 DB, 메타데이터 DB, 전문 인덱스와 관련 캐시에서 레코드를 제거하는 것입니다. 소프트 삭제 기록을 얼마나 오래 보존할지는 업무 복구 목표, 데이터 분류, 컴플라이언스 요건에 따라 정해야 하며, 고정된 일수를 범용 기본값으로 삼아서는 안 됩니다.

소프트 삭제는 복구와 감사에 편리하지만 저장 비용과 필터링 부담이 늘어납니다. 물리 삭제는 더 철저하여 컴플라이언스에 따른 삭제나 민감 데이터 삭제에 적합하지만 복구 비용이 높습니다. 프로덕션에서는 “소프트 삭제 + 지연된 물리 삭제 + 삭제 감사 로그”가 더 흔합니다. 민감한 문서라면 rerank 캐시나 LLM 컨텍스트 캐시 같은 우회 경로의 캐시도 정리해야 합니다.

삭제에는 눈에 잘 띄지 않는 문제도 있습니다. 권한 변경 이후의 “유령 데이터”입니다. 예를 들어 어떤 문서가 원래는 모든 직원에게 보였지만 나중에 “임원 전용”으로 바뀌었다고 하겠습니다. 벡터 DB의 이전 `acl`이 갱신되지 않았다면 일반 직원이 질의할 때 이 문서가 여전히 Recall될 수 있습니다. 올바른 방법은 권한 변경이 문서 재인덱싱을 트리거하여 메타데이터의 `acl`이 최신임을 보장하는 것입니다. 벡터 DB가 ACL 필드의 원자적 갱신을 지원한다면 벡터를 재구축하지 않고 메타데이터만 갱신해도 됩니다.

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

- Embedding 모델 업그레이드. 필수 요건이며 피할 수 없습니다.
- Chunk 전략 조정. 예를 들어 고정 500 Token에서 시맨틱 분할로 바꾸는 경우입니다. 전체 재구축을 할 수도 있고 버전별 인덱스로 단계적으로 이전할 수도 있지만, 동일한 평가와 검색 파이프라인에서 전략 버전을 구분할 수 있어야 합니다.
- 데이터 구조 변경. 예를 들어 메타데이터 필드를 추가하거나 수정하는 경우입니다.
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
2. 백그라운드에서 재구축 작업을 시작해 새 인덱스 `index_v2`를 구축합니다.
3. 새 인덱스가 검증을 통과하면 별칭 `prod_index`가 `index_v2`를 가리키게 합니다. Milvus / Zilliz의 alias 메커니즘은 collection 간 전환을 지원하며, 다른 벡터 DB에 동등한 기능이 있는지는 별도로 확인해야 합니다.
4. 빠른 롤백을 위해 기존 인덱스 `index_v1`을 예를 들어 7일간 보존합니다.
5. 문제가 없음을 확인한 뒤 기존 인덱스를 삭제합니다.

### 프로덕션 환경의 안정 운영 전략

증분 파이프라인은 Webhook이나 CDC로 일상적인 변경을 포착하고, 폴링과 reconciliation으로 누락된 기록, 누락된 삭제, 순서가 뒤바뀐 이벤트를 발견합니다. 전체 재구축은 필요할 때 트리거합니다. 모델 업그레이드, 인덱스 전략 이전, 일관성 점검의 지속적인 실패가 있을 때 실행합니다. 일부 시스템은 주기적인 재구축을 계획하기도 하지만, 그 주기는 인덱스 구현, 삭제 비율, 재구축 비용, 일관성 지표를 바탕으로 정해야 하며 일괄적으로 주 단위나 월 단위로 설정해서는 안 됩니다.

## 갱신 파이프라인을 안정적이고 신뢰할 수 있게 만들려면 어떻게 하나요?

### 멱등성 갱신: 메시지 큐의 좋은 짝

메시지 큐에서는 중복 전달이 자연스럽게 발생합니다. 네트워크 흔들림, consumer 크래시 후 재시작, offset 미커밋 등으로 같은 메시지가 중복 소비될 수 있습니다.

멱등성 갱신의 핵심은 중복 제거의 기준입니다. 비교적 믿을 만한 것은 `doc_id + content_hash` 또는 `doc_id + version_id`로 유일 제약을 거는 것입니다. 다만 동시성 상황에서는 단순한 “먼저 조회하고 나서 기록”은 충분히 안전하지 않다는 점에 유의해야 합니다. 동일하거나 순서가 뒤바뀐 두 메시지가 동시에 도착하면 여전히 서로 덮어쓰거나 중복 기록될 수 있습니다.

더 안정적인 방법은 몇 가지가 있습니다.

1. 유일 제약에 의존: `doc_id + content_hash` 또는 `doc_id + version_id`로 유니크 인덱스를 만들어, 삽입 시 데이터베이스가 중복을 거부하게 합니다.
2. 낙관적 락 / 분산 락: 새 버전을 기록하기 전에 먼저 락을 획득해 동시 덮어쓰기를 방지합니다.
3. 트랜잭션 outbox: 변경 이벤트를 먼저 outbox 테이블에 기록한 뒤, consumer가 멱등적으로 처리합니다.

아래 예시는 유일 제약 외에 인덱스 상태를 추가했습니다. `index_status`는 `pending`, `processing`, `partial_failed`, `ready` 값을 가질 수 있습니다. `claim_token`과 `claimed_at`은 여러 consumer가 같은 레코드를 동시에 처리하는 것을 방지하고, 타임아웃된 작업을 다른 consumer가 인수할 수 있게 하는 용도입니다.

```python
from uuid import uuid4


def process_document_change(event):
    doc_id = event['doc_id']
    content = event['content']
    version_id = event.get('version_id', 1)
    chunk_hash = compute_hash(content)

    # 전체 내용 해시를 사용해, 접두사가 같은 서로 다른 내용 간의 충돌을 방지
    chunk_id = f"{doc_id}_{version_id}_{chunk_hash}"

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

    # 작업을 선점하지 못했다면, 레코드가 이미 완료되었거나 다른 consumer가 아직 처리 중이라는 뜻
    if claimed is None:
        logger.info(f"Doc {doc_id} is ready or being processed, skipping")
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

메시지 큐의 전달 순서가 항상 기대와 같다는 보장은 없습니다. RAG 갱신 파이프라인에서는 v3를 먼저 받고 v2를 나중에 받는 일이 흔합니다. 순서 뒤바뀜을 처리하지 않으면 이전 버전이 새 버전을 덮어쓸 수 있습니다.

보통 다음과 같은 일을 해야 합니다.

1. 각 문서 이벤트가 `source_version`, `updated_at` 또는 단조 증가하는 `revision`을 가지고 있어 신구를 판단하게 합니다.
2. 기록 전에 `event.version >= current_version`을 검증하고, 오래된 이벤트는 그대로 버리거나 감사 로그에 기록합니다.
3. 같은 `doc_id`에 대해 파티션 단위로 순서를 보장하며 소비합니다. 예를 들어 Kafka key에 `doc_id`를 사용해 같은 문서의 메시지가 같은 partition에 들어가게 합니다.
4. 순서 뒤바뀜으로 버려지는 건에 대한 모니터링 지표를 남겨, 원본 시스템의 이벤트 이상을 발견할 수 있게 합니다.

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

롤백은 후회를 되돌리는 약이 아니라 비상 통로입니다. 좋은 롤백 메커니즘이라면 운영자가 이전의 정상 상태로 빠르게 되돌릴 수 있어야 합니다.

인덱스 별칭 전환의 롤백이 가장 간단합니다. 별칭을 전환한 뒤 새 인덱스에 문제가 있으면 별칭을 다시 기존 인덱스로 가리키게 하면 됩니다. 전제 조건은 기존 인덱스를 아직 삭제하지 않았다는 것입니다.

모델 업그레이드의 롤백을 위해서는 업그레이드 전에 이전 모델의 `model_name`, `model_version`과 대응하는 인덱스를 기록해 두어야 합니다. 새 모델의 동작이 이상하면 모델과 인덱스를 함께 이전 버전으로 되돌리는 것이 우선이며, 기존 인덱스가 이미 정리되었을 때만 이전 모델을 기준으로 재구축해야 합니다.

데이터 버전 롤백에는 `updated_at`과 `version_id` 필드를 활용할 수 있습니다. 특정 시점으로 롤백해야 하면 과거 스냅샷에서 복구합니다. 스냅샷은 벡터 DB의 snapshot일 수도 있고 별도의 객체 스토리지에 둘 수도 있습니다.

권한 롤백은 더 신중해야 합니다. 권한 변경 때문에 데이터가 유출되었다면, 첫 번째 단계는 인덱스를 천천히 고치는 것이 아니라 영향 범위를 즉시 차단하는 것입니다. 관련 지식 베이스나 테넌트의 검색 진입점을 내리고, 문제가 된 인덱스를 비활성화하며, 인용 전 권한 검증을 강제합니다. 영향 범위를 확정할 수 없을 때에만 전체 서비스 중단을 고려합니다.

```python
def rollback_to_version(target_version_id):
    # 대상 버전의 스냅샷 조회
    snapshot = get_snapshot(version_id=target_version_id)
    if not snapshot:
        raise ValueError(f"No snapshot found for version {target_version_id}")

    # 서비스 중지
    service.set_status('maintenance')

    # 스냅샷 복구
    vector_db.restore(snapshot)

    # 서비스 재시작
    service.set_status('active')

    # 알림 전송
    alert.trigger(f"System rolled back to version {target_version_id}")
```

### 카나리 배포: 새 전략은 먼저 소량 트래픽으로 검증

지식 베이스 갱신 전략도 앱 배포처럼 카나리로 진행해야 하며, 한 번에 밀어붙이지 마세요.

흔한 카나리 방식은 몇 가지가 있습니다. 문서 수 기준으로는 먼저 문서의 10%를 갱신해 보고, 사용자 기준으로는 먼저 5%의 사용자에게 새 인덱스 결과를 보여 주며, 질문 유형 기준으로는 인덱스 변화에 더 민감한 정확 일치 질의부터 검증합니다.

카나리 기간에는 다음 지표를 중점적으로 주시해야 합니다. 아래 임계값은 예시일 뿐이며, 프로덕션 환경에서는 과거 기준선, 오프라인 평가 세트, 온라인 A/B 결과를 바탕으로 보정해야 하고 그대로 베껴 쓰면 안 됩니다.

| 지표                          | 의미                                       | 알림 임계값 |
| ----------------------------- | ------------------------------------------ | ----------- |
| `retrieval_hit_rate@10`       | 상위 10개 Recall 결과에 정답이 포함된 비율 | 하락 > 5%   |
| `avg_answer_latency`          | 평균 답변 지연 시간                        | 상승 > 20%  |
| `citation_accuracy`           | 인용 정확도                                | 하락 > 3%   |
| `user_feedback_negative_rate` | 사용자 부정 피드백 비율                    | 상승 > 2%   |

핵심 지표 중 하나라도 알림이 발생하면 카나리를 일시 중지하고 먼저 문제를 조사해야 합니다. 전체 출시 후에야 Recall 품질이 떨어진 것을 발견하지 마세요.

## 지식 베이스 갱신에는 어떤 흔한 함정이 있나요?

### 함정 1: 새 벡터만 삽입하고 이전 벡터를 삭제하지 않음

가장 흔한 문제입니다. 문서가 5번 수정되면 벡터 DB에 5개 버전이 남습니다. 사용자가 질의하면 이전 버전이 Recall되고, 모델은 낡은 정보를 바탕으로 답합니다.

해결 방향은 간단하지만 반드시 해야 합니다. 문서를 수정할 때 이전 벡터도 함께 처리하는 것입니다. 새 벡터를 기록하기 전에 먼저 `doc_id`로 이전 레코드를 정리할 수 있습니다.

### 함정 2: Embedding 모델 혼용

인덱싱에는 모델 A를, 질의에는 모델 B를 쓰면 벡터 공간이 전혀 호환되지 않습니다.

해결 방법은 `embedding_model`과 `embedding_model_version`을 필수 메타데이터로 삼는 것입니다. 질의 전에 모델 버전을 검증하고, 일치하지 않으면 거부하거나 서비스 저하(Fallback)를 합니다.

### 함정 3: Chunk 전략은 바뀌었는데 기존 데이터를 재구축하지 않음

고정 길이 분할에서 시맨틱 분할로, 500 Token에서 800 Token으로 바꿨는데 새 문서에만 적용되고 기존 데이터는 이전 전략 그대로인 경우입니다. 그러면 한 지식 베이스에 여러 분할 로직이 섞이고, Recall 평가도 몹시 뒤죽박죽이 됩니다.

해결 방법은 Chunk 전략에 버전을 부여하는 것입니다. 전체 재구축을 할 수도 있고, 새 버전 인덱스를 먼저 기록한 뒤 이전 문서를 단계적으로 이전하고 검증한 후 활성 버전을 전환할 수도 있습니다. 버전 표시 없이 두 전략을 섞어 쓰게 해서는 안 됩니다.

### 함정 4: 문서를 삭제한 뒤에도 Recall됨

소프트 삭제를 제대로 하지 않았거나, 삭제 로직이 벡터 DB만 처리하고 전문 인덱스는 처리하지 않은 경우입니다.

삭제 작업은 세 곳이 일관되어야 합니다. 벡터 DB, 메타데이터 DB, 전문 인덱스를 모두 동기화해 처리해야 합니다. 더 안정적인 방법은 outbox pattern으로 변경 이벤트를 기록하고 consumer가 멱등적으로 실행하게 하는 것입니다. 이에 더해 정기적인 reconciliation으로 원본 시스템, 메타데이터 DB, 벡터 DB, 전문 인덱스를 대조해 누락된 삭제, 누락된 기록, 순서가 뒤바뀐 이벤트를 바로잡습니다.

### 함정 5: 권한 메타데이터 비동기화

문서 권한이 “공개”에서 “관리자 전용”으로 바뀌었는데 벡터 DB의 `acl` 필드가 갱신되지 않은 경우입니다.

권한 변경은 반드시 문서 재인덱싱을 트리거해야 합니다. 벡터 DB가 ACL 필드의 원자적 갱신을 지원한다면 벡터를 재구축하지 않고 메타데이터만 갱신할 수 있지만, 그 전제는 벡터 DB에 해당 기능이 있다는 것입니다.

### 함정 6: 변경 감지 누락

Webhook 미발송, CDC 지연, 너무 큰 폴링 간격은 모두 문서가 이미 바뀌었는데 인덱스는 바뀌지 않은 상황을 만듭니다.

해결 방법은 이벤트 기반 + 폴링 보완입니다. 동시에 데이터 신선도 모니터링을 구축해 원본 시스템과 벡터 DB의 `updated_at`을 정기적으로 점검합니다. 원본 시스템의 시각이 인덱스 시각보다 임계값 이상 앞서면 알림을 발생시키고, 필요하면 자동으로 재인덱싱합니다.

## 지식 베이스 갱신의 관측 가능성은 어떻게 확보하나요?

지식 베이스 갱신 파이프라인에는 반드시 모니터링이 있어야 하며, 그렇지 않으면 눈을 감고 달리는 것과 같습니다. 문서가 갱신되었는지, 어느 단계에서 실패했는지, 실패 후 보정이 이루어졌는지를 사용자 불만으로 알게 되어서는 안 됩니다.

핵심 모니터링 지표는 다음에서 시작할 수 있습니다.

| 지표                          | 설명                                                   | 권장 알림 임계값   |
| ----------------------------- | ------------------------------------------------------ | ------------------ |
| `index_lag_seconds`           | 문서 변경부터 인덱싱 완료까지의 시간                   | > 5분              |
| `failed_updates_total`        | 실패한 갱신 작업의 누적 수                             | > 0이 10분간 지속  |
| `dlq_size`                    | 데드 레터 큐에 현재 쌓인 양                            | > 100              |
| `retrieval_hit_rate`          | Recall 정확도                                          | 전기 대비 하락 > 5% |
| `stale_docs_count`            | 낡은 문서 수. 원본 시스템은 갱신되었으나 인덱스는 갱신되지 않음 | > 10      |
| `source_to_queue_lag_seconds` | 원본 시스템 변경부터 이벤트 큐 투입까지의 지연         | > 1분              |
| `queue_to_index_lag_seconds`  | 이벤트 큐 투입부터 인덱싱 완료까지의 지연              | > 5분              |
| `index_success_rate`          | 인덱싱 성공률                                          | < 99%              |
| `partial_index_count`         | 일부만 기록에 성공하고 완료되지 않은 문서 수           | > 0이 30분간 지속  |
| `acl_mismatch_count`          | 원본 시스템 ACL과 인덱스 ACL이 불일치하는 수           | > 0                |

모든 갱신 작업은 감사 로그를 남겨야 하며, 여기에는 `doc_id`, `change_type`(추가 / 수정 / 삭제), `timestamp`, `operator`(자동 / 수동), `result`(성공 / 실패), `error_message`가 포함됩니다. 정말로 문제가 생겼을 때 이 필드들이 어느 레코드가, 어느 단계에서, 언제 실패했는지 빠르게 파악하도록 도와줍니다.

## 출시 점검

출시 전에 네 가지를 검증해야 합니다.

1. 인덱싱과 질의가 같은 Embedding 모델과 버전을 사용하는지.
2. 모든 후보가 모델 컨텍스트에 들어가기 전에 권한 검증을 마치는지.
3. 문서 갱신이 활성 버전이나 별칭의 원자적 전환으로 이루어지는지. 벡터 DB, 메타데이터 DB, 전문 인덱스, 캐시의 실패를 보정 작업이 발견할 수 있는지.
4. `doc_id`, `content_hash`, `version_id`, 인덱스 상태, 감사 로그가 이 파이프라인 전체를 관통하는지.

## 정리

RAG 지식 베이스 갱신은 예약 작업 하나를 만들어 다시 인덱싱하는 것으로 끝나지 않습니다. 변경 감지, 데이터 일관성, 멱등적 기록, 버전 관리, 카나리 배포, 롤백 메커니즘, 관측 가능성이 모두 얽혀 있습니다.

기억해 둘 만한 결론이 몇 가지 있습니다.

Embedding 모델 일관성은 절대 규칙입니다. 모델을 바꾸면 반드시 인덱스를 전체 재구축해야 하며, 요령을 부려서는 안 됩니다.

메타데이터 설계는 증분 갱신의 전제입니다. `doc_id`, `content_hash`, `version_id`, `is_deleted` 같은 필드가 멱등 갱신, 버전 추적, 롤백의 기초입니다.

삭제 작업은 세 곳이 일관되어야 합니다. 벡터 DB, 메타데이터 DB, 전문 인덱스를 모두 동기화해 처리하지 않으면 머지않아 유령 데이터가 나타납니다.

증분 갱신은 일상적인 변화를 담당하고, 전체 재구축은 필요할 때의 상태 유지 관리를 담당합니다. 둘이 함께 맞물려야 시스템이 오랫동안 표류하지 않습니다.

인덱스 별칭 전환은 프로덕션급 카나리와 롤백에서 흔히 쓰는 방법입니다. 먼저 새 인덱스를 만들고, 검증 후 전환하며, 기존 인덱스는 한동안 보험으로 보존합니다.

멱등성, 재시도, 데드 레터 큐는 갱신 파이프라인 신뢰성의 기본기입니다. 관측 가능성은 마지막 방어선입니다. 갱신이 성공했는지 모른다면 갱신하지 않은 것과 같습니다.

RAG 지식 베이스 유지 관리는 출시 전에 한 번 하고 끝나는 일이 아니라, 출시 후에야 비로소 진짜로 시작됩니다.

## 참고 자료

- [How to Update RAG Knowledge Base Without Rebuilding Everything](https://particula.tech/blog/update-rag-knowledge-without-rebuilding)
- [RAG Knowledge Base Management: Updates & Refresh](https://apxml.com/courses/optimizing-rag-for-production/chapter-7-rag-scalability-reliability-maintainability/rag-knowledge-base-updates)
- [RAG in Practice: Versioning, Observability, and Evaluation in Production](https://pub.towardsai.net/rag-in-practice-exploring-versioning-observability-and-evaluation-in-production-systems-85dc28e1d9a8)
- [RAG in Production: Deployment Strategies & Practical Considerations](https://coralogix.com/ai-blog/rag-in-production-deployment-strategies-and-practical-considerations/)
- [23 RAG Pitfalls and How to Fix Them](https://www.nb-data.com/p/23-rag-pitfalls-and-how-to-fix-them)
- [Incremental Indexing Strategies for Large RAG Systems](https://medium.com/@vasanthancomrads/incremental-indexing-strategies-for-large-rag-systems-e3e5a9e2ced7)
- [RAG Series: Embedding Versioning with pgvector](https://www.dbi-services.com/blog/rag-series-embedding-versioning-with-pgvector-why-event-driven-architecture-is-a-precondition-to-ai-data-workflows/)
