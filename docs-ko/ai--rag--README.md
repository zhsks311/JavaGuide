---
title: "RAG 전문 주제: 문서 처리, 벡터 데이터베이스, GraphRAG, 검색 최적화, 지식 베이스 업데이트"
description: RAG 면접과 검색 증강 생성(Retrieval-Augmented Generation) 학습 로드맵으로, 문서 처리, 벡터 데이터베이스, GraphRAG, 검색 최적화, 지식 베이스 업데이트, RAG 평가를 다룹니다.
category: AI
tag:
  - RAG
  - 벡터 데이터베이스
  - AI 애플리케이션 개발
sidebar: false
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/rag/README.md

RAG는 문서를 청크로 나눠 벡터 검색을 하는 것에 그치지 않습니다. 이 **RAG 전문 주제**는 기업 지식 베이스 Q&A, 지능형 고객 상담, 문서 어시스턴트, 사내 검색 같은 시나리오를 대상으로, 문서가 시스템에 들어온 뒤의 전체 파이프라인을 따라 파싱, 정제, 분할, 벡터화, 인덱싱, 리콜, 재순위화(Rerank), 생성, 업데이트, 평가까지 다룹니다.

## 이런 분께 적합합니다

- RAG 지식 베이스 Q&A를 학습 중이거나 실제 서비스에 적용하고 있는 개발자.
- "문서 청크 분할 + 벡터 검색" 데모는 만들어 봤지만, 리콜 품질, 문서 업데이트, 일관성, 평가에는 익숙하지 않은 엔지니어.
- RAG, 벡터 데이터베이스, GraphRAG, 기업 지식 베이스 관련 면접 질문을 준비하는 분.

## 학습 포인트

- RAG의 품질 문제는 단계별로 나누어 점검해야 합니다. 문서 처리, Chunk, Embedding, 리콜, Rerank, 컨텍스트 압축, 생성 순으로 확인합니다.
- 벡터 데이터베이스를 선택할 때는 데이터 규모, 필터 조건, 업데이트 빈도, 지연 시간 요구 사항, 운영 비용을 함께 고려해야 합니다.
- GraphRAG는 엔티티 관계가 강하고, 전역적인 질문이 많고, 문서 간 추론이 필요한 시나리오에 더 적합합니다.
- 지식 베이스 업데이트는 새 파일을 덮어쓰는 것 외에도 버전 관리, 콘텐츠 중복 제거, 증분 인덱싱, 롤백, 카나리 배포를 처리해야 합니다.
- RAG 평가는 검색 지표와 생성 지표를 함께 봐야 하며, 최종 답변이 자연스러운지만으로 판단해서는 안 됩니다.

## 권장 읽기 순서

1. [RAG 기본 개념: 검색, 생성, 그리고 엔지니어링 트레이드오프](ai--rag--rag-basis.md): 먼저 RAG의 핵심 흐름, 장점, 한계를 이해합니다.
2. [RAG 문서 처리와 분할 전략](ai--rag--rag-document-processing.md): 문서가 인덱스에 들어가기 전의 처리 과정을 이해합니다.
3. [RAG 벡터 인덱스 알고리즘과 벡터 데이터베이스](ai--rag--rag-vector-store.md): 벡터 인덱스와 데이터베이스 선정의 기초를 보충합니다.
4. [RAG 최적화: 리콜, 재순위화에서 컨텍스트 엔지니어링까지](ai--rag--rag-optimization.md): 리콜, 재순위화, 쿼리 재작성, 컨텍스트 압축을 익힙니다.
5. [GraphRAG: 그래프 구조로 벡터 검색 보완하기](ai--rag--graphrag.md), [RAG 지식 베이스 문서 업데이트 전략](ai--rag--rag-knowledge-update.md): 복잡한 지식 구성과 지속적인 업데이트를 더 깊이 이해합니다.
6. [RAG 평가: 오프라인 데이터셋에서 온라인 관측성까지](ai--rag--rag-evaluation.md): 검색과 생성을 각각 평가하고, 평가 결과로 최적화를 이끄는 방법을 배웁니다.

## 핵심 글

- [RAG 기본 개념: 검색, 생성, 그리고 엔지니어링 트레이드오프](ai--rag--rag-basis.md) (작업 흐름, Embedding, 유사도 척도, 그리고 기존 검색, 파인튜닝, 롱 컨텍스트와의 경계)
- [RAG 문서 처리와 분할 전략](ai--rag--rag-document-processing.md) (파일 파싱, 구조 복원, Chunking 전략, 계층적 검증, 멀티모달 콘텐츠 처리)
- [RAG 벡터 인덱스 알고리즘과 벡터 데이터베이스](ai--rag--rag-vector-store.md) (HNSW, IVFFLAT 등 ANN 인덱스 원리와 pgvector 실전)
- [RAG 최적화: 리콜, 재순위화에서 컨텍스트 엔지니어링까지](ai--rag--rag-optimization.md) (Hybrid Search, Query Rewrite, Rerank, 컨텍스트 압축, 문제 사례 분석)
- [GraphRAG: 그래프 구조로 벡터 검색 보완하기](ai--rag--graphrag.md) (엔티티 관계 추출, 커뮤니티 탐지, Local/Global Search, Neo4j 방안)
- [RAG 지식 베이스 문서 업데이트 전략](ai--rag--rag-knowledge-update.md) (증분 동기화, 버전 전환, 멱등성 및 중복 제거, 전체 재구축, 카나리 및 롤백)
- [RAG 평가: 오프라인 데이터셋에서 온라인 관측성까지](ai--rag--rag-evaluation.md) (평가 세트 구축, 검색 및 생성 지표, 답변 거부 평가, 버전 비교, 온라인 관측성)

- [Embedding과 Reranker는 어떻게 고를까?](ai--rag--embedding-reranker.md) (후보 제약 조건, 독립 대조, 문항별 비교, 교체 근거)

## 자주 나오는 질문

- RAG에서도 왜 환각이 발생할까? 어떤 단계부터 점검해야 할까?
- Chunk는 크게 나눠야 할까, 작게 나눠야 할까? 제목, 표, 코드 블록, 멀티모달 콘텐츠는 어떻게 처리할까?
- 벡터 검색, 키워드 검색, 하이브리드 검색은 각각 어떤 시나리오에 적합할까?
- Rerank의 역할은 무엇이고, 언제 도입할 가치가 있을까?
- GraphRAG와 일반 RAG는 어떻게 다를까?
- 지식 베이스를 업데이트할 때 일관성, 롤백 가능성, 무중단을 어떻게 보장할까?
- RAG 애플리케이션의 리콜 품질과 최종 답변 품질은 어떻게 평가할까?

## 관련 전문 주제

- [AI 애플리케이션 개발 지식 체계](ai--README.md)
- [대규모 언어 모델 기초 전문 주제](ai--llm-basis--README.md)
- [AI Agent 전문 주제](ai--agent--README.md)
- [AI 애플리케이션 개발 면접 질문 전문 주제](ai--interview-questions--README.md)
