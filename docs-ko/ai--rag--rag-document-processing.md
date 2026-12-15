---
title: "RAG 문서 처리와 분할 전략: 파싱, 정제, Chunking부터 멀티모달 콘텐츠 처리까지"
description: RAG 문서가 인덱스에 들어가기 전의 전체 파이프라인을 깊이 있게 분석합니다. 파일 파싱, 정제, 구조화, Chunking 전략, 의미 손실 처리, 계층적 검증, 멀티모달 콘텐츠 처리 등 엔지니어링 실무를 다룹니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: RAG,문서 파싱,분할,PDF 파싱,멀티모달 RAG,의미 손실,표 처리,OCR,CLIP,구조화,지식 베이스
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/rag/rag-document-processing.md

RAG에서 검색을 하기 전에는 먼저 PDF, Word, Excel, 스캔본을 검색 가능한 콘텐츠로 변환해야 합니다. 다단 PDF의 읽기 순서, 표의 행·열 관계, 제목 계층, OCR 오류를 이 단계에서 잘못 처리하면, 이후에 Embedding 모델이나 벡터 데이터베이스를 바꾸더라도 잃어버린 정보는 복구할 수 없습니다.

이 글에서는 문서가 업로드되어 파싱, 분할, 검증을 거쳐 멀티모달 적재에 이르는 순서에 따라 각 단계의 엔지니어링 방식과 한계를 설명합니다.

## 문서가 업로드되어 적재되기까지 어떤 단계를 거치나요?

문서가 업로드되어 벡터 DB에 들어가기까지 최소한 여섯 단계를 거칩니다.

![RAG 문서 처리 전체 파이프라인: 앞단이 뒷단 성능의 상한을 결정한다](https://oss.javaguide.cn/github/javaguide/ai/rag/rag-document-processing-overall-link.png)

품질 검증을 적재 이후로 미뤄서는 안 됩니다. 파싱과 Chunking 단계에 계층적 샘플링 검증을 넣으면 손상된 파일, 깨진 문자, 비정상적인 분할을 미리 걸러내어 낮은 품질의 데이터가 벡터 DB에 대량으로 기록되는 것을 막을 수 있습니다.

각 단계에서 흔히 발생하는 문제와 하위 단계에 미치는 영향은 다음과 같습니다.

| 단계        | 대표적인 문제                                      | 최종 영향                      |
| ----------- | -------------------------------------------------- | ------------------------------ |
| 파일 업로드 | 형식 위조, 크기 초과, 인코딩 혼란                  | 파서 크래시 또는 조용한 실패   |
| 형식 검증   | 확장자와 실제 MIME 타입 불일치                     | 잘못된 파서 선택               |
| Layout 파싱 | PDF 다단, 표의 병합 셀, 머리글·바닥글              | 구조 손실, 컨텍스트 어긋남     |
| 정제 및 노이즈 제거 | 깨진 문자, 특수 문자, 중복 빈 줄, 목차 잔여물 | 노이즈의 인덱스 유입, Embedding 왜곡 |
| Chunking    | 의미 단절, 컨텍스트 끊김, 지나치게 크거나 작은 블록 | Recall 부정확, 답변 불완전     |
| Metadata    | 출처, 페이지 번호, 버전, 권한을 저장하지 않음      | 필터링 불가, 인용 불가         |
| 적재        | 벡터 차원 불일치, Token 초과                       | 검색 실패, 인덱스 손상         |

Embedding 모델과 벡터 DB는 입력으로 주어진 텍스트만 처리할 수 있습니다. 다단 PDF의 읽기 순서 오류, 표의 열 관계 손실, OCR 오타가 일단 인덱스에 들어가면, 검색 단계에서는 벡터로부터 원래 구조를 복원할 수 없습니다.

## 적절한 Chunking 전략은 어떻게 선택하나요?

![적절한 분할 전략은 어떻게 선택할까?](https://oss.javaguide.cn/github/javaguide/ai/rag/rag-document-processing-chunking-strategy.png)

### 고정 길이 분할: 평가 기준선 만들기

고정 길이 분할은 블록 크기(`chunk_size`)와 인접 블록 간 중복량(`chunk_overlap`)만 정하면 됩니다. 예를 들어 512 Token마다 한 블록으로 자르고, 인접한 블록끼리 50~100 Token을 겹치게 합니다.

이 방식은 구현이 간단하고 분할에 걸리는 시간이 매우 짧아서, 짧은 문서나 단건 FAQ 시나리오에서는 그대로 평가 기준선으로 쓸 수 있습니다. 한계는 문단, 표, 코드 블록의 경계를 인식하지 못한다는 점입니다.

예를 들어 어떤 애프터서비스 정책에 이렇게 적혀 있다고 해 보겠습니다.

> 다음 경우를 제외하고는 모두 7일 이내 사유 불문 반품을 신청할 수 있습니다: (1) 맞춤 제작 상품; (2) 신선·부패하기 쉬운 상품; (3) 온라인으로 다운로드한 디지털 상품……

이 목록이 마침 고정 길이 분할 경계에 걸치면, 앞 블록에는 “다음 경우를 제외하고는 모두 7일 이내 사유 불문 반품을 신청할 수 있습니다”만 남고 뒤 블록에는 “(1) 맞춤 제작 상품……”만 있게 됩니다. 어느 블록을 Recall하든 컨텍스트가 불완전해서 모델이 제한 조건을 놓치기 쉽습니다. 더 복잡한 분할 방식을 평가하기 전에, 먼저 고정 길이 분할로 질문 세트를 돌려 본 뒤 구조 기반 분할이 이런 경계 단절을 뚜렷하게 개선하는지 확인해 볼 수 있습니다.

### 재귀 문자 분할: 문단과 문장 경계 보존하기

재귀 문자 분할(Recursive Character Splitting)은 구분자 우선순위 목록(예: `["\n\n", "\n", ".", " ", ""]`)에 따라 단계적으로 시도합니다. 하나의 자연 문단이 목표 블록 크기를 넘을 때만 한 단계 물러나 줄바꿈이나 마침표 기준으로 계속 쪼개므로, 통제된 Token 범위 안에서 장, 문단, 문장의 완결성을 최대한 유지할 수 있습니다.

제목 계층이 규범적이지 않고 문단 길이가 제각각인 문서(기술 블로그, 제품 매뉴얼, 연구 보고서 등)에는 보통 이 방식을 우선 사용합니다. LangChain의 `RecursiveCharacterTextSplitter`가 대표적인 구현이며, 일반적인 중국어나 영어 기술 문서는 400~800 Token의 블록 크기와 10%~15%의 중복률에서 테스트를 시작할 수 있습니다. 코드 파일에는 `RecursiveCharacterTextSplitter.from_language(Language.PYTHON, ...)`와 같은 언어 인식 분할기를 사용해 `class`, `def` 같은 문법 경계를 따라 우선적으로 자르고, 하나의 함수 본문이 중간에서 잘리지 않도록 해야 합니다.

### 시맨틱 분할: 주제 경계에 따라 묶기

시맨틱 분할(Semantic Chunking)은 고정 글자 수에 직접 의존하지 않습니다. 먼저 문장 구분자로 문장 목록을 만들고, 인접 문장이나 슬라이딩 윈도우의 Embedding 코사인 거리를 계산합니다. 의미 거리가 임계값(예: 백분위 임계값이나 표준편차 임계값)을 넘어 급변할 때만 끊어서 의미가 이어지는 문장들을 같은 블록에 넣습니다.

이 전략의 대가는 오프라인 구축 단계에서 대량의 문장에 대해 Embedding을 계산해야 한다는 점으로, 인덱싱 시간과 비용이 글자 단위 분할보다 눈에 띄게 높습니다. 최소·최대 블록 길이 제약(`min_chunk_size` / `max_chunk_size`)을 설정하지 않으면, 주제가 자주 바뀌는 곳에서는 한두 문장뿐인 아주 작은 블록이 생기고, 단일 주제의 긴 문단은 컨텍스트 예산을 넘길 수 있습니다. 출시 전에는 분할 후 블록 길이의 평균, P95, 지나치게 작은 블록의 비율을 점검해야 합니다.

### 문서 구조 기준 분할: 레이아웃과 문법 경계 재사용하기

문서 자체에 뚜렷한 레이아웃이나 문법 구조가 있다면, 구조 경계를 따라 바로 자르는 편이 순수한 글자 통계보다 대체로 더 안정적입니다.

금융 재무 보고서나 법률 계약서처럼 양식이 고정된 문서에서는 한 페이지가 비교적 독립된 주제 단위에 대응하는 경우가 많습니다. NVIDIA가 금융 보고서와 법률 문서를 대상으로 수행한 일련의 벤치마크에서는 페이지 단위 분할(Page-Level Chunking)의 평균 정확도가 0.648이고 분산도 고정 Token 분할보다 낮았습니다. 하지만 페이지 단위 분할이 모든 데이터셋에서 우세한 것은 아닙니다. FinanceBench 데이터셋에서는 1024-Token 분할의 정확도(0.579)가 페이지 단위 분할(0.566)보다 약간 높았습니다. PDF가 단순히 일반 Word 문서를 아무렇게나 내보내서 페이지를 넘나드는 흐름형 레이아웃이라면 페이지 구분 자체가 의미 경계가 되지 못하므로, 페이지 단위로 자른다고 이득이 생기지 않습니다. 또한 사실 확인형 질의는 대체로 256~512 Token의 세밀한 블록을 선호하고, 여러 문단에 걸친 분석형 질의는 1024+ Token 또는 페이지 단위 분할이 더 적합합니다.

흔한 문서 구조와 시작점이 되는 분할 방식은 다음과 같습니다.

| 문서 유형 | 권장 분할 방식                    | 자주 쓰는 도구 / 접근법                                      |
| --------- | --------------------------------- | ------------------------------------------------------------ |
| Markdown  | 제목 계층(H1/H2/H3)에 따라 분할   | `MarkdownHeaderTextSplitter` + 매우 긴 장은 재귀 분할로 2차 분할 |
| HTML      | 시맨틱 태그(h1~h6, p, div)에 따라 분할 | `HTMLHeaderTextSplitter` / `HTMLSectionSplitter`        |
| PDF       | 장 제목, 표 또는 페이지에 따라 분할 | Docling, LlamaParse, `chunk_by_title`                      |
| 코드      | 구문 트리(AST), 클래스, 함수에 따라 분할 | Tree-sitter, `RecursiveCharacterTextSplitter.from_language` |
| 법규·계약 | 편, 장, 절, 조, 항에 따라 분할    | 정규식 구조 인식 + 계층 경로 채우기                          |

### Parent-Child Chunk: Recall 단위와 읽기 단위 분리하기

벡터 검색에는 매칭 정밀도를 높이기 위해 작고 주제가 집중된 텍스트 블록이 필요하지만, 생성 모델에는 선행 조건과 컨텍스트를 포함한 더 긴 문단이 필요합니다. Parent-Child Chunk(부모-자식 분할)는 이 두 목표를 분리해서 처리합니다. 약 200~400 Token의 자식 블록(Child Chunk)으로 벡터를 생성해 인덱스를 만들고, `parent_id`를 통해 약 1000~1500 Token의 부모 블록(Parent Chunk)이나 해당 장에 연결합니다. 온라인 검색에서 자식 블록이 적중하면 `parent_id` 기준으로 중복을 제거하고 대응하는 부모 블록을 가져와 LLM 컨텍스트에 넣습니다.

```mermaid
flowchart TB
    subgraph 인덱싱 단계
        Doc[원본 문서] --> Split[작은 블록으로 분할]
        Doc --> Parent[부모 문단 표시]
        Split --> ChildChunk[자식 Chunk<br/>300 Token]
        Parent --> ParentChunk[부모 Chunk<br/>1200 Token]
        ChildChunk --> VecIndex[벡터 인덱스]
        ChildChunk -->|연결| ParentChunk
    end

    subgraph 검색 단계
        Query[사용자 Query] --> VecIndex
        VecIndex -->|적중| MatchedChild[매칭된 자식 Chunk]
        MatchedChild -->|연결 조회| ParentChunk
        ParentChunk --> Context[컨텍스트로 투입]
    end

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

이 방식은 긴 기술 매뉴얼, 규정 모음집, 장애 대응 가이드에서 유용합니다. 대신 저장소 측에서 부모 블록 문서 저장소(DocStore)를 추가로 유지해야 하고, 검색 후 기본 키로 일괄 재조회하는 단계가 한 번 더 생기는 비용이 있습니다.

### 중복 제어: 경계 절단 완화하기

고정 길이 분할이든 재귀 분할이든 블록 경계를 넘나드는 내용은 같은 사안이 쪼개질 수 있습니다. 중복 윈도우(Overlap)를 설정하면 경계 부근의 문장이 앞뒤 두 Chunk에 동시에 나타나게 할 수 있지만, 중복 비율이 너무 크면 인덱스 크기가 늘고 Top-K Recall 결과에 중복 텍스트가 대량으로 나타납니다.

일반 텍스트는 보통 512 Token 블록 길이와 50~100 Token 중복에서 기준선을 만들기 시작할 수 있습니다. 코드, 법규 조문, 독립된 표는 문법이나 조항 단위의 완결성을 우선 유지하고, 단위 내부가 너무 길 때만 중복 분할을 사용해야 합니다. 문헌에는 분할 전략에 따라 정확도가 수십 퍼센트포인트 차이 난다는 보고가 자주 보이지만(예를 들어 [의료 질의응답 샘플 30개를 대상으로 한 실험](https://pubmed.ncbi.nlm.nih.gov/41301150/)은 적응형 분할과 고정 분할을 비교했습니다), 이런 결론은 특정 코퍼스와 질문 설계에 크게 의존하므로, 실제 적용할 때는 반드시 자체 평가 세트를 기준으로 파라미터를 정해야 합니다.

## 의미 손실이란 무엇이며 왜 발생하나요?

![의미 손실: 컨텍스트 의존 관계가 잘게 부서진다](https://oss.javaguide.cn/github/javaguide/ai/rag/rag-document-processing-semantic-loss.webp)

의미 손실이란 원본 문서에 있던 선행 조건, 지시 대상, 구조적 관계가 파싱, 정제, 분할 과정에서 약해지거나 떨어져 나가, 분할된 Chunk만 봐서는 원래의 뜻을 복원할 수 없게 되는 것을 말합니다.

### 의미 손실의 네 가지 흔한 시나리오

1. **조건과 결론의 분리**: 어떤 업무 규칙의 앞부분에는 신청 조건이, 뒷부분에는 승인 절차가 적혀 있고, 그 사이의 예외 조항 “X를 충족하면 Y 서류를 추가로 제출해야 한다”가 하필 분할 경계에 놓이면, 앞뒤 두 블록이 각각 핵심 제약을 잃게 됩니다.
2. **지시 대상과 배경의 손실**: Chunk가 고립된 본문만 보존하고 소속된 장 제목을 잃어버린 경우입니다. 모델이 “지난 3년간 이 비율이 계속 하락했다”를 읽어도 “이 비율”이 특정 공급업체의 불량률인지 특정 사업부의 반품률인지 판단할 수 없습니다.
3. **표의 행·열 관계 파괴**: 여러 행과 열로 된 표를 일반 텍스트 추출기가 정렬이 깨진 평문 한 줄로 펼쳐 버리면, 표 머리글, 행 기본 키, 숫자 셀 사이의 대응 관계가 완전히 사라집니다.
4. **고유명사의 절단 또는 단어 끊김**: 영문 PDF의 줄 끝 하이픈(예: `micro-\nservice`), OCR 오인식(예: `OAuth2`를 `0Auth2`로 인식), 또는 글자 수 기준의 강제 분할이 제품 모델명, 인터페이스 이름, 내부 코드명을 쪼개 버려 벡터 검색과 키워드 검색 모두 적중하지 못하게 만듭니다.

### 단일 블록 Embedding으로는 왜 잃어버린 컨텍스트를 되살릴 수 없나요?

표준 Embedding 모델은 인코딩할 때마다 하나의 Chunk 텍스트만 입력받습니다. 문단을 가로지르는 주어, 적용 범위, 표 머리글이 현재 블록 안에 남아 있지 않으면, 생성된 벡터는 국소적인 표면적 의미만 반영하게 됩니다.

엔지니어링 측면에서는 네 가지 방향으로 컨텍스트를 보완할 수 있으며, 개선 비용이 낮은 순으로 나열하면 다음과 같습니다.

1. **장 경로 채우기(Title / Breadcrumb Prepends)**: 분할할 때 문서 제목과 각 단계의 상위 제목을 모든 Chunk의 앞에 이어 붙이고(예: `[주문 시스템 > 환불 규정 > 특수 상품] 본문...`), Metadata에도 함께 기록합니다. 추가 연산이 거의 늘지 않으면서도 지시 대상이 불분명한 문제를 효과적으로 해소합니다.
2. **다중 검색 진입점 확장(요약과 가상 질문)**: 중요한 Chunk에 대해 짧은 요약이나 답이 될 수 있는 사용자 질문 2~3개(예: “돈은 어떻게 돌려받나요”에 대응하는 본문 “환불 신청 경로”)를 생성하고, 질문 벡터와 본문 벡터를 모두 원래 Chunk에 연결하여 사용자의 구어체 질문과 엄밀한 공문서 표현 사이의 격차를 줄입니다.
3. **컨텍스트 강화 분할(Contextual Chunking)**: Anthropic 등의 팀이 제안한 방식으로, 분할한 뒤 소형 모델을 호출해 문서 전체를 바탕으로 각 Chunk에 50~100 Token의 배경 설명을 생성하고, 이를 Chunk 앞에 이어 붙여 Embedding과 BM25 인덱스를 만듭니다. 효과는 뚜렷하지만 오프라인 구축 시 LLM Token 비용이 추가로 들며, Prompt Caching으로 부담을 줄일 수 있습니다.
4. **지연 분할(Late Chunking)**: 먼저 긴 문서 전체(롱 컨텍스트 Embedding 모델 윈도우가 허용하는 범위, 예: 8192 Token 이내)를 Transformer 인코딩 계층에 넣어 각 Token의 은닉 상태가 문서 전체에 대한 어텐션을 융합하게 하고, 마지막에 Chunk 경계에 따라 Token 벡터에 평균 풀링(Mean Pooling)을 적용합니다. 이 방식은 생성 모델을 호출하지 않고도 문서 전체의 지시 정보를 보존할 수 있어, 긴 입력을 지원하는 로컬 Embedding 모델에 적합합니다.

## 구조 손실 문제는 어떻게 처리하나요?

![구조 손실 문제: 형식마다 함정이 완전히 다르다](https://oss.javaguide.cn/github/javaguide/ai/rag/rag-document-processing-structure-loss.png)

파일 형식마다 파싱 단계에서 구조를 잃는 이유가 제각각이므로, 모두를 하나의 평문 텍스트 추출기에 맡겨서는 안 됩니다.

### PDF 다단 레이아웃과 복잡한 표

PDF는 본질적으로 페이지 렌더링 명령의 집합이며, 내부 텍스트 객체가 저장된 순서가 사람의 읽기 순서와 같다고 단정할 수 없습니다. 2단 논문이나 재무 보고서를 기본적인 PyPDF로 흐름 순서대로만 추출하면, 왼쪽 단의 윗줄 절반과 오른쪽 단의 윗줄 절반이 같은 줄에 이어 붙는 일이 흔합니다. 여러 행을 병합한 셀이나 테두리 선이 없는 재무 표를 만나면 행·열 어긋남은 더욱 심해집니다.

이런 문서에는 레이아웃 인식 파서(Layout-Aware Parser)를 도입해야 합니다. 먼저 비전 모델로 제목, 본문 단, 표, 수식, 머리글·바닥글의 경계 상자(Bounding Box)를 식별하고, 읽기 순서를 복원한 뒤 내용을 추출합니다. 오픈소스로는 Docling(표 구조 전용 TableFormer 내장), MinerU, Marker를, 상용 또는 클라우드 서비스로는 LlamaParse, Azure Document Intelligence 등을 평가해 볼 수 있습니다. 계약서나 재무 보고서처럼 가치가 높은 문서에서 파싱된 표의 열 수가 일정하지 않거나 수치 검증이 맞지 않으면, 해당 페이지에 표시를 달아 수동 검토 큐로 넘겨야 합니다.

### Word 제목 계층 복원

Word(`.docx`) 문서는 보통 문단 스타일(`Heading 1`, `Heading 2`, 본문)로 구조를 구성하지만, 실제 업무 문서는 서식이 규범적이지 않은 경우가 많습니다. 어떤 작성자는 일반 문단을 굵게 하고 크게 키워 제목으로 쓰고, 어떤 문서는 전체에 1단계 제목만 쓰며, 1단계 제목 바로 아래에 본문 없이 2단계 제목을 이어 쓰기도 합니다.

Word를 파싱할 때는 문단 스타일이나 개요 수준을 읽는 것에 그치지 않고, 스택 구조로 현재 제목 계층 경로를 유지해야 합니다. 그래야 상위 제목이 바로 뒤따르는 하위 제목에 덮어써지거나 첫 번째 제목 앞의 서두 내용이 사라지는 일을 막을 수 있습니다.

```python
from docx import Document


def extract_sections(doc_path):
    """
    Word 제목 계층에 따라 장 내용을 추출하고, 전체 장 경로(section_path)를 보존한다
    """
    doc = Document(doc_path)
    heading_stack = []  # 요소는 (level, heading_text)
    current_content = []

    def current_path():
        return " / ".join(text for _, text in heading_stack) if heading_stack else "본문 서두"

    for para in doc.paragraphs:
        text = para.text.strip()
        if not text:
            continue

        style_name = para.style.name if para.style else ""
        if style_name.startswith("Heading"):
            # 새 제목을 만나기 전에, 앞서 누적된 본문을 먼저 출력
            if current_content:
                yield {
                    "section_path": current_path(),
                    "content": "\n".join(current_content),
                }
                current_content = []

            # 제목 수준 파싱(예: "Heading 2" -> 2), 스택에서 같은 수준 또는 더 깊은 수준의 이전 제목을 pop
            parts = style_name.split()
            level = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 1
            while heading_stack and heading_stack[-1][0] >= level:
                heading_stack.pop()
            heading_stack.append((level, text))
        else:
            current_content.append(text)

    if current_content:
        yield {
            "section_path": current_path(),
            "content": "\n".join(current_content),
        }
```

### Excel 필드 연관

Excel 셀의 의미는 행 머리글, 열 머리글, 병합 셀, Sheet 이름이 함께 결정합니다. 셀을 흩어진 평문으로 쪼개 버리면 필드명과 값의 대응 관계가 끊어집니다.

Excel이나 CSV를 처리할 때는 먼저 유효한 데이터 영역과 다단계 머리글을 식별한 뒤, 문서의 용도에 맞게 변환해야 합니다.

- **상세 및 통계 보고서**: 각 행(또는 집계 레코드 묶음)을 완전한 머리글 키-값 쌍을 포함하는 JSON 또는 Markdown 행 레코드로 이어 붙이고, Sheet 이름, 집계 기준, 단위를 덧붙입니다.
- **설정 및 파라미터 매핑 표**: “파라미터 이름 - 기본값 - 설명”을 그 자체로 완결된 항목 텍스트로 조립합니다.
- **대규모 수치 표**: 사용자의 빈번한 질문이 합계, 전년 대비 계산, 조건 필터링과 관련된다면 벡터 검색으로 텍스트 블록을 찾는 것만으로는 정확하게 계산하기 어려우므로, 구조화된 표를 관계형 데이터베이스에도 함께 기록해 Text2SQL이나 도구 호출로 조회할 것을 권장합니다.

### 스캔본의 OCR 품질 관리

스캔본 PDF와 이미지 문서는 OCR로 텍스트를 변환하는데, 인식 정확도는 해상도, 도장 가림, 기울기, 손글씨 메모의 영향을 크게 받습니다. 흔한 오류는 세 가지로 모입니다. 숫자 `0`과 알파벳 `O`, 숫자 `1`과 알파벳 `l` 같은 문자 혼동은 제품 모델명과 계약 번호 검색을 직접적으로 무력화합니다. 표 테두리 선이 끊어져 열을 넘어 줄이 섞이기도 하고, 2단 구성이나 메모가 본문과 섞여 문단이 뒤엉키기도 합니다.

스캔본을 처리할 때는 OCR 전에 먼저 이미지 기울기 보정과 노이즈 제거를 하고, 레이아웃 분석을 지원하는 OCR 엔진(PaddleOCR, Surya, Google Document AI, AWS Textract 등)을 선택할 수 있습니다. 모델명, 주민등록번호, 금액 같은 핵심 필드는 적재 전에 정규식이나 “항목별 합계가 총계와 같아야 한다” 같은 업무 규칙으로 검증하고, 검증에 실패한 페이지는 알림을 발생시키거나 사람이 대조하게 해야 합니다.

## 계층적 검증 전략은 어떻게 설계하나요?

![계층적 검증 전략: 품질 검사가 없는 파이프라인은 프로덕션급 파이프라인이 아니다](https://oss.javaguide.cn/github/javaguide/ai/rag/rag-document-processing-hierarchical-verification-strategy.png)

프로덕션 환경에 업로드되는 문서는 품질이 들쭉날쭉하므로, 문서 처리 파이프라인은 업로드, 파싱, 분할의 세 단계에 검증 관문을 두고, 실패한 문서를 위한 명확한 서비스 저하(Fallback) 경로를 마련해야 합니다.

### 세 가지 검증 관문

첫 번째는 업로드 단계의 파일 형식 검증입니다. 디스크에 기록하거나 파싱 큐에 넣기 전에 확장자, 실제 MIME 타입(파일 매직 넘버(Magic Bytes)를 기반으로 하며 Apache Tika 등으로 탐지합니다. `.exe`나 손상된 압축 파일의 이름을 `.pdf`로 바꿔 올리는 것을 방지합니다), 파일 크기, 암호화 상태를 검사합니다.

```java
public class DocumentValidationException extends RuntimeException {
  private final ValidationErrorType errorType;
  private final String fileName;
  private final Object rejectedValue;

  public enum ValidationErrorType {
    FILE_TOO_LARGE,     // 파일 크기 초과
    UNSUPPORTED_FORMAT, // 지원하지 않는 형식
    MIME_TYPE_MISMATCH, // 확장자와 실제 MIME 타입 불일치
    CORRUPTED_FILE,     // 파일 손상 또는 암호화로 읽을 수 없음
    EMPTY_FILE,         // 빈 파일
    ENCODING_ERROR      // 문자 인코딩 이상
  }
}
```

두 번째는 파싱 결과 검증입니다. 파서가 텍스트를 반환하면 추출된 글자 수가 비어 있거나 비정상적으로 짧지는 않은지(예: 50페이지짜리 스캔본 PDF를 평문 파서로 처리했는데 공백 문자 수십 개만 추출되었다면 OCR 경로로 돌려야 한다는 뜻입니다) 확인하고, 깨진 문자(예: `�` 및 보이지 않는 제어 문자)의 비율을 집계합니다.

```java
public class ParseResultValidator {

  public ValidationResult validate(DocumentParseResult parseResult) {
    List<String> errors = new ArrayList<>();

    if (parseResult.getContent().isEmpty()) {
      errors.add("파싱 결과가 비어 있습니다. 이미지로만 된 스캔본이거나 암호화된 문서일 수 있습니다");
    }

    double garbledRate = calculateGarbledRate(parseResult.getContent());
    if (garbledRate > 0.05) { // 깨진 문자가 5% 초과
      errors.add("깨진 문자 비율이 너무 높습니다: " + String.format("%.2f%%", garbledRate * 100));
    }

    int contentLength = parseResult.getContent().length();
    if (contentLength < 50) {
      errors.add("유효 내용이 너무 짧습니다. 파싱이 불완전할 수 있습니다");
    }
    if (contentLength > 10_000_000) {
      errors.add("단일 문서의 텍스트가 상한을 초과했습니다. 장 단위로 나누어 처리해야 합니다");
    }

    if (parseResult.hasStructure()) {
      validateStructure(parseResult.getStructure()).forEach(errors::add);
    }

    return new ValidationResult(errors);
  }
}
```

세 번째는 분할 품질 검증입니다. Chunking이 끝난 뒤 생성된 블록 수, 최소/최대 길이, 길이 표준편차를 확인하여, 글자 몇 개짜리 조각 블록이 대량으로 생겼는지, 혹은 Embedding 모델의 입력 상한을 넘는 초대형 블록이 있는지 점검합니다.

```java
public class ChunkingQualityReport {
  private final int totalChunks;
  private final int totalCharacters;
  private final double averageChunkSize;
  private final int minChunkSize;
  private final int maxChunkSize;
  private final double chunkSizeStdDev;

  private final List<String> warnings = new ArrayList<>();
  private final List<String> errors = new ArrayList<>();

  public boolean isAcceptable() {
    if (chunkSizeStdDev > averageChunkSize * 0.5) {
      warnings.add("Chunk 크기 분포의 변동이 큽니다. 구조 구분자가 현재 문서에 맞는지 확인하세요");
    }

    if (minChunkSize < 20) {
      warnings.add("지나치게 작은 조각 Chunk가 있습니다. 인접 블록에 병합하는 것을 권장합니다");
    }

    if (maxChunkSize > 5000) {
      errors.add("매우 긴 Chunk가 있습니다. Embedding 모델의 Token 상한을 초과할 수 있습니다");
    }

    return errors.isEmpty();
  }
}
```

### 예외 시 서비스 저하(Fallback) 전략

검증을 통과하지 못했을 때 실패한 페이지를 조용히 버려서는 안 되며, 실패 원인에 따라 분기 처리해야 합니다.

| 검증 실패 유형           | 처리 전략                                                          |
| ------------------------ | ------------------------------------------------------------------ |
| 빈 파일 또는 형식 위조   | 적재를 즉시 거부하고, 감사 로그를 기록하며 호출자에게 명확한 오류 코드를 반환 |
| 이미지로만 된 스캔본 PDF | OCR + 레이아웃 분석 파이프라인으로 자동 라우팅해 다시 추출         |
| 복잡한 파서 실패         | 대체 파서로 바꿔 재시도하고, 계속 실패하면 수동 검토 큐로 이관     |
| 구조화 분할 이상         | 조각 블록을 병합하거나, 장 접두사가 붙은 재귀 문자 분할로 되돌림   |
| 일부 페이지 파싱 실패    | 누락된 페이지 번호를 기록하고 문서 상태를 “부분 사용 가능”으로 표시. 계약·법규류는 게시 보류 |

100페이지짜리 문서에서 표 10페이지의 파싱이 실패했다면, 나머지 90페이지를 곧바로 “완전 적재”로 표시해서는 절대 안 됩니다. 계약서, 법규, 재무 보고서처럼 증거의 완전성이 요구되는 자료는 누락된 페이지가 있으면 출시를 차단하고 사람에게 알려 처리해야 합니다. 일부 적재를 허용하는 일반 참고 자료도 문서 메타데이터에 누락된 페이지 번호를 반드시 기록해, 시스템이 누락된 범위에 대해 단정적인 답변을 하지 않도록 해야 합니다.

## 멀티모달 콘텐츠는 어떻게 처리하나요?

실제 기업 문서에는 아키텍처 다이어그램, 화면 캡처, 순서도, 여러 페이지에 걸친 표, 통계 차트가 대량으로 들어 있습니다. 파싱 파이프라인이 텍스트가 아닌 요소를 그냥 버리면 차트나 프로세스와 관련된 질문은 증거가 없어 틀린 답을 하게 됩니다.

### 이미지 콘텐츠의 세 가지 처리 경로

우선 파싱 단계에서 머리글 로고, 배경 무늬, 순수 장식용 아이콘처럼 정보가 없는 이미지를 걸러내야 합니다(크기 임계값, 가로세로 비율, 같은 위치에서 여러 페이지에 걸쳐 반복 등장하는 빈도로 제거할 수 있습니다). 업무 정보를 담은 캡처, 아키텍처 다이어그램, 순서도만 적재 처리합니다. 흔히 쓰는 방식은 세 가지입니다.

1. **멀티모달 Embedding(CLIP / SigLIP / ColPali 등) + 원본 이미지 반환**: 이미지를 이미지-텍스트 정렬 벡터 공간에 직접 인코딩하거나(또는 ColPali처럼 문서 페이지 이미지에서 곧바로 멀티벡터 표현을 생성하거나), 질의 시 텍스트 벡터로 이미지 벡터를 매칭합니다. 적중하면 객체 스토리지에서 원본 이미지를 꺼내 멀티모달 대규모 모델(MLLM)에 넘겨 답하게 합니다. 일반적인 CLIP 모델은 자연 이미지에는 효과가 좋지만, 작은 중국어 글자가 빽빽하거나 연결선이 복잡한 시스템 아키텍처 다이어그램, 오류 캡처 화면에는 구분력이 제한적이라는 점에 유의해야 합니다.
2. **MLLM이 이미지를 상세 기술 + 텍스트 검색**: 오프라인 적재 시 비전 대규모 모델을 호출해(이미지의 주변 제목과 본문에서 해당 이미지를 인용한 문단을 결합해) 상세한 텍스트 설명을 생성하고, 이 설명 텍스트를 일반 벡터 DB와 전문 인덱스에 기록하면서 Metadata에 원본 이미지의 객체 스토리지 URI를 남겨 둡니다.
3. **멀티벡터 인덱스(Multi-Vector Retriever)**: 위의 두 번째 방식을 엔지니어링으로 구현한 것으로, 벡터 인덱스에는 검색하기 좋은 이미지의 구조화된 요약(이미지 속 글자, 노드 흐름, 핵심 결론 포함)을 넣고, DocStore(예: 객체 스토리지 + 키-값 저장소)에는 원본 고해상도 이미지를 보관합니다. 요약이 적중하면 `doc_id`로 원본 이미지를 가져와 텍스트 컨텍스트와 함께 멀티모달 LLM에 전달합니다.

```python
# LangChain 멀티벡터 검색 예시
# 참고: LangChain 0.3에서는 langchain.retrievers.multi_vector에서 import할 수 있고, LangChain 1.0+에서는 langchain_classic으로 이전됨
from langchain_classic.retrievers.multi_vector import MultiVectorRetriever
from langchain_core.stores import InMemoryByteStore

# 벡터 DB에는 이미지/표의 텍스트 요약을 저장하여 검색 매칭에 사용
vectorstore = Chroma(
    collection_name="multimodal_summaries",
    embedding_function=OpenAIEmbeddings(),
)

# DocStore에는 원본 이미지 바이트 또는 완전한 표 내용을 저장 (프로덕션 환경에서는 S3 + Redis/PostgreSQL로 교체해야 함)
docstore = InMemoryByteStore()

retriever = MultiVectorRetriever(
    vectorstore=vectorstore,
    byte_store=docstore,
    id_key="doc_id",
    search_kwargs={"k": 5},
)
```

### 표 콘텐츠의 구조화 보존

표를 일반적인 연속 텍스트처럼 분할하면 머리글과 값이 분리될 뿐만 아니라, 중간에서 잘린 행은 머리글 정보를 완전히 잃습니다. 엔지니어링에서는 보통 다음 방법을 함께 사용합니다.

1. **구조화된 형식 유지**: Docling, LlamaParse 같은 도구로 표를 Markdown 표, HTML `<table>`(`rowspan` / `colspan` 병합 셀 정보 포함), 또는 JSON 행 배열로 복원합니다. 큰 표 하나가 Chunk 길이 상한을 넘으면 행 단위로 나눌 때 모든 하위 블록의 맨 위에 완전한 머리글을 반복해서 붙여야 합니다.
2. **표의 시맨틱 요약 생성**: 숫자가 빽빽한 재무 표나 모니터링 표는 벡터 공간에서 자연어 질문과 정렬하기 어렵습니다. 각 표에 대해 소속 장, 표 제목, 기간, 집계 차원, 핵심 지표를 담은 문장 요약을 생성할 수 있습니다(예: “화둥 지역 2024년도 제품 라인별 판매량 집계표. 휴대폰 A, 휴대폰 B의 Q1/Q2 판매량과 전기 대비 증가율 포함, 단위: 대”). 이 요약으로 벡터 인덱스를 만들고, 적중하면 완전한 Markdown/JSON 표를 생성 컨텍스트에 함께 넣습니다.

### 차트 콘텐츠(Charts)의 컨텍스트 결합

꺾은선 차트, 막대 차트, 원 차트의 의미는 차트 제목(Caption), 축 이름, 범례, 측정 단위, 본문에서 해당 차트를 인용한 분석 문단에 크게 의존합니다. 오프라인에서 MLLM으로 차트 정보를 추출할 때는 차트가 있는 페이지의 차트 제목과 앞뒤 인접 문단을 함께 전달하고, 모델이 구조화된 설명(통계 대상, 기간, 단위, 극값 지점, 추세 결론 포함)과 이에 대응하는 데이터 표를 출력하도록 요구해야 합니다. 그래야 차트만 덩그러니 보고 “백만 위안”을 “위안”으로 잘못 읽거나 계열 범례를 혼동하는 일을 피할 수 있습니다.

### 완전한 멀티모달 RAG 파이프라인

텍스트, 표, 이미지의 파싱, 요약 인덱싱, 원본 소재 반환을 하나로 연결한 완전한 멀티모달 처리 아키텍처는 다음과 같습니다.

```mermaid
flowchart LR
    %% ========== 색상 선언 ==========
    classDef input fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef process fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef storage fill:#3498DB,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef llm fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef success fill:#27AE60,color:#FFFFFF,stroke:none,rx:10,ry:10

    %% ========== 노드 선언 ==========
    Doc[다중 형식 문서]:::input
    Parser[Layout 파서<br/>LlamaParse/Docling]:::process
    TextBranch[텍스트 분기]:::process
    TableBranch[표 분기]:::process
    ImageBranch[이미지 분기]:::process

    TextSum[텍스트 분할과 장 접두사]:::llm
    TableSum[표 요약과 구조화]:::process
    ImageSum[이미지 MLLM 설명]:::llm

    VecIndex[(벡터 및 전문 인덱스)]:::storage
    DocStore[(DocStore<br/>원본 문단/표/원본 이미지)]:::storage

    Query[사용자 Query]:::input
    Retrieve[멀티벡터 하이브리드 검색]:::process
    Synthesize[멀티모달 LLM<br/>종합 생성]:::llm
    Answer[최종 답변]:::success

    Doc --> Parser
    Parser --> TextBranch
    Parser --> TableBranch
    Parser --> ImageBranch

    TextBranch --> TextSum --> VecIndex
    TextBranch -->|원문| DocStore
    TableBranch --> TableSum --> VecIndex
    TableBranch -->|완전한 표| DocStore
    ImageBranch --> ImageSum --> VecIndex
    ImageBranch -->|원본 이미지| DocStore

    Query --> Retrieve
    VecIndex --> Retrieve
    Retrieve -->|doc_id로 재조회| DocStore
    DocStore -->|원본 소재| Synthesize
    Retrieve -->|적중한 컨텍스트| Synthesize
    Synthesize --> Answer

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

이 파이프라인의 핵심 설계는 검색용 표현과 생성용 소재를 분리하는 것입니다. 벡터 및 전문 인덱스에는 시맨틱 매칭에 적합한 텍스트 블록, 표 설명, 이미지 설명을 저장하고, DocStore에는 압축하지 않은 완전한 표, 부모 문단, 고해상도 원본 이미지를 보관했다가 검색 적중 후 `doc_id`로 조립해 생성 모델에 전달합니다.

## 처음부터 문서 처리 파이프라인을 구축하려면 어떻게 하나요?

![처음부터 기업용 문서 처리 파이프라인을 구축하려면?](https://oss.javaguide.cn/github/javaguide/ai/rag/rag-document-processing-build-enterprise-document-processing-pipeline-from-scratch.png)

기업 문서 처리 파이프라인을 구축할 때는 형식의 복잡도에 따라 단계적으로 진행하고, 처음부터 모든 파일에 비용이 높은 비전 모델을 얹지 않는 것을 권장합니다.

1. **1단계(구조화된 평문 기준선)**: 먼저 Markdown, HTML, 규격에 맞는 Word 문서의 파싱을 뚫고, 제목 계층 기반의 재귀 분할을 구현하며, `doc_id`, `section_path`, 갱신 시각, 권한 ACL을 Metadata에 기록하고, 기본 평가 세트를 돌려 봅니다.
2. **2단계(복잡한 레이아웃 PDF와 표 관리)**: 다단 PDF, 병합 셀이 있는 표, 스캔본을 대상으로 Docling, MinerU, LlamaParse 같은 레이아웃 인식 파서와 OCR 파이프라인을 연동하고, 3계층 품질 검증, 매우 긴 머리글의 반복 결합, 예외 문서 Fallback 큐를 보완합니다.
3. **3단계(부모-자식 분할과 멀티모달 확장)**: 불량 사례 분석에서 세밀한 Recall과 롱 컨텍스트의 완전성이 충돌한다는 점이 발견되면 Parent-Child 분할이나 장 컨텍스트 강화를 도입합니다. 업무가 순서도, 아키텍처 다이어그램, 재무 보고서 차트에 크게 의존한다면 그때 필요에 따라 MLLM 차트 설명과 Multi-Vector 검색을 연동합니다.

## 정리

문서 처리와 분할은 인덱스에 완전하고 정확한 증거가 실제로 들어 있는지를 결정합니다. 출시할 때와 이후에 파서나 분할 파라미터를 반복 개선할 때는 최소한 다음 네 가지 항목을 점검해야 합니다.

1. **레이아웃과 구조의 충실도**: 다단 PDF의 읽기 순서, 페이지를 넘나드는 표의 행·열 대응 관계, Word/Markdown의 장 경로(`section_path`), 스캔본 핵심 필드의 OCR 정확도를 표본 점검합니다.
2. **블록 크기와 컨텍스트의 완전성**: Chunk가 선행 조건과 결론을 억지로 끊어 놓지 않았는지, 긴 표를 나눌 때 머리글이 유지되었는지 확인하고, 블록 길이 분포와 조각 블록 비율을 집계하고 모니터링합니다.
3. **Metadata가 빠짐없이 조회 가능**: 모든 Chunk에 출처 문서 ID, 버전 번호, 페이지 번호, 장 경로, 권한 ACL이 연결되어 있어 사전 필터링과 답변 출처 추적을 지원합니다.
4. **고정 평가 세트 회귀**: 파싱 도구를 바꾸거나 `chunk_size` / `chunk_overlap`을 조정할 때마다, 표, 문단을 넘나드는 조건, 고유명사를 아우르는 같은 질문 세트에서 Context Recall과 최종 답변 정확도를 비교합니다.

## 참고 자료

- [Databricks: Mastering Chunking Strategies for RAG](https://community.databricks.com/t5/technical-blog/the-ultimate-guide-to-chunking-strategies-for-rag-applications/ba-p/113089)
- [Firecrawl: Best Chunking Strategies for RAG in 2026](https://www.firecrawl.dev/blog/best-chunking-strategies-rag)
- [Premiere AI: RAG Chunking Strategies 2026 Benchmark Guide](https://blog.premai.io/rag-chunking-strategies-the-2026-benchmark-guide/)
- [Weaviate: Chunking Strategies to Improve LLM RAG Pipeline Performance](https://weaviate.io/blog/chunking-strategies-for-rag)
- [Omdena: Document Parsing for RAG - A Complete Guide for 2026](https://www.omdena.com/blog/document-parsing-for-rag)
- [DataCamp: Multimodal RAG - A Hands-On Guide](https://www.datacamp.com/tutorial/multimodal-rag)
- [LangChain: Multi-Vector Retriever for RAG on Tables, Text, and Images](https://www.langchain.com/blog/semi-structured-multi-modal-rag)
- [Procycons: PDF Data Extraction Benchmark 2025](https://procycons.com/en/blogs/pdf-data-extraction-benchmark/)
- [LlamaIndex: Mastering PDF Parsing](https://www.llamaindex.ai/blog/mastering-pdfs-extracting-sections-headings-paragraphs-and-tables-with-cutting-edge-parser-faea18870125)
