---
sitemap: false
head:
  - - meta
    - name: robots
      content: noindex, nofollow
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/TODO.md

# AI 콘텐츠 기획 TODO

최근 정리: 2026-11-06

관련 자료 색인은 로컬 `MATERIALS.md`이며, 이 파일은 Git에서 무시되므로 일반 커밋 대상에 포함되지 않습니다. 새 글을 쓰기 전에 자료 색인과 기존 본문을 먼저 확인해, 중복 검색과 중복 설명을 피합니다.

## 완료되었거나 보완된 항목

| 내용                                                   | 상태                                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `llm-basis/llm-evaluation.md`                          | 범용 평가 체계는 이미 있음. 이번 라운드에서 합성 문제, 참고 답안 검증, 의미 기반 중복 제거를 보강 |
| `system-design/llm-gateway.md`                         | 모델 게이트웨이, 호출 거버넌스, 비용 관리가 이미 있음                                      |
| `system-design/llm-security.md`                        | 보안 본문과 주제 진입점이 이미 존재하여 기존 TODO에서 제외                                 |
| `system-design/ai-observability.md`                    | 본문이 이미 존재함. AI 개요 진입점을 보완하고, 2.0.2 공식 문서에 맞춰 스트리밍 Span 제한의 적용 범위를 수정 |
| `rag/rag-evaluation.md`                                | 본문, 하위 주제, 사이드바, AIGuide 진입점이 이미 존재함. 이번 라운드에서 AI 개요 진입점을 보완 |
| `agent/workflow-graph-loop.md`                         | 판매 후 신청 건의 대기, 분기, 상태, 복구 사례를 보완                                       |
| `agent/loop-engineering.md`                            | 반복 수정 시 증거 비교, 롤백, 재계획을 보완                                                |
| `agent/multi-agent.md`                                 | 통신, 동시성, 체크포인트, 인수인계와 복구가 이미 있어 이번 라운드에서는 재사용하고 중복 확장하지 않음 |
| `agent/skills.md`                                      | 작업에 바인딩된 버전, 리소스 일관성, 철회, 출처 충돌 사례를 보완                            |
| `agent/context-engineering.md`                         | 압축 전후 자료, 실패 요약, 정적 검증을 보완                                                |
| `interview-questions/agent-project-interview-guide.md` | 프로젝트 표현, 안정성, 실패 복기가 이미 있어 이번 라운드에서도 계속 재사용                 |
| `system-design/ai-application-architecture.md`         | Java/Python 서비스 역할 분담, 비동기 작업 과정, 취소 시맨틱을 보완                         |
| `system-design/ai-voice.md`                            | 음성 파이프라인과 면접 질문 진입점이 이미 있음                                             |
| `framework/README.md`, `framework/spring-ai.md`        | 프레임워크 주제와 판매 후 Q&A 사례를 신규 추가. 코드는 줄이고 Spring AI 2.0.2 문서 기준으로 동작을 설명 |
| `rag/embedding-reranker.md`                            | 후보 제약, 독립 대조, 문항별 비교, 교체 근거를 신규 추가. 허구의 실측 결론은 제공하지 않음 |
| 면접 질문과 내비게이션                                 | 이번 라운드의 질문을 본문 소절과 연결. AI 개요, 하위 주제, 사이드바, AIGuide README를 동기화 |

이번 라운드에서는 핵심 본문 보강과 내비게이션 정리를 마쳤으며, 모든 기존 글의 버전 관련 사실을 다시 검증했다는 의미는 아닙니다. 교육용 사례는 정적 콘텐츠 검토 방식으로 작성했으며, 모델 평가나 성능 실험은 실행하지 않았습니다.

## 향후 주제

아래 항목은 주제 비축용으로 남겨 두며, 디렉터리가 있다는 이유만으로 바로 확장하지 않습니다. 먼저 기존 본문 대비 추가되는 가치를 확인한 다음 자료를 준비합니다.

| 우선순위 | 계획 파일                            | 작성 전에 보완해야 할 자료                                                       |
| -------- | ------------------------------------ | -------------------------------------------------------------------------------- |
| P1       | `llm-basis/llm-model-selection.md`   | 구체적인 비즈니스 기준의 품질, 지연, 비용 비교. 모델 순위표로 선택을 대체하지 않음 |
| P2       | `rag/rag-multimodal.md`              | 표, 이미지 등 복잡한 자료에서 실제로 발생한 검색 실패와 처리 사례. 문서 파싱 글과 중복 방지 |
| P2       | `rag/finetune-vs-rag.md`             | 파인튜닝, 증류, RAG의 작업 차이, 데이터 요구 사항, 검증 근거                     |
| P2       | `framework/langchain4j.md`           | 이미 작성된 Spring AI 사례와 다른 구체적인 트레이드오프와 프레임워크 기능        |
| P2       | `framework/ai-workflow-framework.md` | LangGraph, Spring AI Alibaba Graph의 버전별 사례. Workflow/Graph/Loop 개념은 중복 설명하지 않음 |
| P2       | `agent/mcp-advanced.md`              | 현재 프로토콜 revision과 확장 상태를 대조하여, 기존 MCP·보안 글이 아직 다루지 않은 내용 확인 |
| P2       | `system-design/ai-compliance.md`     | 지역, 비즈니스, 데이터 흐름을 명확히 한 뒤 공식 법규와 플랫폼 약관을 대조. 일반화된 법률 결론은 내리지 않음 |

## 유지 관리 규칙

1. 새 글을 추가한 뒤에는 AI 개요, 하위 주제 README, 사이드바, 면접 질문, AIGuide README, 로컬 자료 색인, 이 문서를 함께 확인합니다.
2. 기존 장에서 이미 답한 질문은 정확한 링크를 보완하는 쪽을 우선합니다. 도구 호출과 Agent 평가는 기존 글을 계속 재사용하며, 동의어 주제를 따로 만들지 않습니다.
3. 독자를 대상으로 하는 글에서는 내부 유지 관리 문서를 링크하지 않습니다. 내부 유지 관리 문서에는 `sitemap: false`와 `noindex, nofollow`를 유지합니다.
4. 모델, 플랫폼 기능, 가격, 컨텍스트 윈도우, API 파라미터처럼 자주 바뀌는 정보는 작성 전에 공식 문서를 다시 확인하고, 적용 버전과 확인 날짜를 기록합니다.
5. 한 항목을 완료하면 TODO에서 완료 목록으로 옮깁니다. Git으로 추적되는 파일과 무시되는 로컬 유지 관리 파일은 각각 확인해야 하며, Git diff에만 의존해서는 안 됩니다.
