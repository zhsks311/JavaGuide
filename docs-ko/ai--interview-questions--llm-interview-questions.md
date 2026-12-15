---
title: LLM 기초 면접 질문 정리
description: LLM 고빈도 면접 질문을 체계적으로 정리했습니다. Token, 컨텍스트 윈도우, 샘플링 파라미터, API 호출, 스트리밍 출력, 구조화 출력, Function Calling, MCP, AI 애플리케이션 평가 등 핵심 출제 포인트를 다루며 관련 참고 글을 함께 제공합니다.
category: AI
tag:
  - LLM 면접
  - LLM 면접
  - AI 면접
head:
  - - meta
    - name: keywords
      content: LLM 면접 질문,LLM 면접 질문,LLM 면접,LLM 면접,Token 면접 질문,컨텍스트 윈도우 면접 질문,Function Calling 면접 질문,구조화 출력 면접 질문,AI 애플리케이션 평가 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/interview-questions/llm-interview-questions.md

LLM 호출은 Token화에서 시작해 컨텍스트 조립과 샘플링 생성을 거치고, 이후 백엔드가 스트리밍 응답, Rate Limiting(요청 제한), 재시도, 구조화 파싱, 로그를 처리합니다. 기초 면접 질문은 이 호출 파이프라인을 따라가며 비용, 지연 시간, 안정성, 보안 문제를 계속 파고듭니다.

질문은 JavaGuide의 LLM 기초 특집 챕터별로 묶었으며, 자세한 원리와 엔지니어링 예제는 해당 글에 있습니다. 여기서는 출제 포인트와 질문만 남겨 한곳에서 복습하기 쉽게 했습니다.

## LLM 동작 원리

관련 내용: [《LLM 동작 원리: Token, 컨텍스트 윈도우, 샘플링 파라미터는 출력에 어떻게 영향을 주는가》](ai--llm-basis--llm-operation-mechanism.md)

Token, 컨텍스트 윈도우, 샘플링 파라미터는 한 번의 호출에 얼마나 많은 정보를 담을 수 있는지, 얼마나 많은 자원이 드는지, 출력이 얼마나 흔들리는지에 함께 영향을 줍니다. 이 질문들은 긴 대화, RAG 근거 자료, 구조화 출력과 엮여 꼬리 질문으로 이어지는 경우가 많습니다.

자주 나오는 면접 질문:

- Token이란 무엇인가요? 중국어, 영어, 코드는 왜 소모되는 Token 수가 다른가요?
- 컨텍스트 윈도우란 무엇인가요? 컨텍스트 윈도우가 클수록 효과가 항상 더 좋은가요?
- Lost in the Middle 문제란 무엇인가요? 긴 컨텍스트 상황에서 어떻게 완화하나요?
- Temperature, Top-P, Top-K는 각각 무엇을 제어하나요? 프로덕션 환경에서는 어떻게 설정해야 더 안정적인가요?
- Temperature를 0으로 설정해도 모델 출력이 완전히 같지 않을 수 있는 이유는 무엇인가요?
- LLM은 왜 환각(Hallucination)을 일으키나요? 일반적인 완화 방안에는 무엇이 있나요?
- Token 예산은 어떻게 추정하나요? 입력, 출력, 이전 메시지, RAG 근거 자료는 어떻게 취사선택하나요?
- 긴 컨텍스트 윈도우가 RAG를 대체할까요? 각각 어떤 상황에 적합한가요?

![Token화 과정 예시](https://oss.javaguide.cn/github/javaguide/ai/llm/llm-token-process.png)

## API 호출 엔지니어링

관련 내용: [《LLM API 호출 엔지니어링 실무: 스트리밍 출력, 재시도, Rate Limiting, 구조화된 응답》](ai--llm-basis--llm-api-engineering.md)

모델 API는 응답 시간, 과금 방식, 오류 유형이 일반 비즈니스 API와 다릅니다. 면접에서는 보통 Streaming, 재시도, 멱등성, Rate Limiting(요청 제한), 모델 게이트웨이를 하나의 호출 파이프라인에 놓고 묻습니다.

자주 나오는 면접 질문:

- LLM API 호출의 전체 파이프라인은 어떻게 되나요?
- Streaming은 왜 사용자 경험을 개선할 수 있나요? 총 소요 시간과 Token 비용을 줄여 주나요?
- 스트리밍 출력 시나리오에서 SSE, WebSocket, HTTP Chunked는 어떻게 선택하나요?
- 어떤 LLM API 오류는 재시도할 수 있고, 어떤 오류는 재시도하면 안 되나요?
- LLM 호출에는 왜 멱등성 처리가 필요한가요?
- LLM의 Rate Limiting(요청 제한)을 QPS 기준으로만 하면 안 되는 이유는 무엇인가요?
- 모델 게이트웨이는 보통 어떤 기능을 담당해야 하나요?
- AI 애플리케이션의 호출 로그에는 최소한 어떤 필드를 기록해야 하나요?

## 구조화 출력과 도구 호출

관련 내용: [《LLM 구조화 출력: JSON 계약에서 Function Calling 적용까지》](ai--llm-basis--structured-output-function-calling.md)

모델 출력이 비즈니스 시스템에 들어가는 순간부터 형식 검증, 필드 제약, 실행 권한을 처리해야 합니다. 여기서는 JSON Mode, Structured Outputs, Function Calling, MCP Tool, 일반 HTTP API를 혼동하기 쉽습니다.

자주 나오는 면접 질문:

- "JSON으로 반환해 주세요"라고만 쓰는 것이 왜 믿을 만하지 않나요?
- JSON Mode와 Structured Outputs는 어떻게 다른가요?
- JSON Schema는 LLM 애플리케이션에서 어떤 문제를 해결하나요?
- Function Calling의 전체 파이프라인은 어떻게 되나요?
- Function Calling과 MCP는 어떻게 다른가요?
- MCP Tool과 일반 HTTP API는 어떤 관계인가요?
- Agent Skill과 Function Calling은 같은 것인가요?
- 구조화 출력이 실패한 뒤에는 어떻게 처리하나요?
- 도구 호출에는 왜 반드시 보안 거버넌스가 필요한가요?
- 면접에서 구조화 출력을 한 문장으로 어떻게 요약하나요?

## AI 애플리케이션 평가

관련 내용: [《AI 애플리케이션 평가 체계: Golden Set 구축부터 온라인 카나리 배포 폐쇄 루프까지》](ai--llm-basis--llm-evaluation.md)

평가 관련 질문은 모델, Prompt 또는 시스템 변경이 실제로 개선을 가져왔다는 것을 어떻게 증명하는지에 초점을 둡니다. Golden Set, LLM-as-Judge, Trace 리플레이, 온라인 카나리 배포는 각각 서로 다른 단계를 다루므로, 공개 리더보드나 소수의 데모 샘플만 봐서는 안 됩니다.

자주 나오는 면접 질문:

- 공개 benchmark만으로 AI 애플리케이션의 품질을 평가하면 안 되는 이유는 무엇인가요?
- Golden Set은 어떻게 구축해야 하나요? 콜드 스타트 단계에서 프로덕션 로그가 없으면 어떻게 하나요?
- LLM으로 평가 문제와 참조 답안을 생성할 때, 답안이 올바른지, 문제가 중복되지 않는지, 시나리오 커버리지가 충분한지는 어떻게 점검하나요? 참고: [합성 질문과 답안 검증](ai--llm-basis--llm-evaluation.md#합성한-질문과-참고-답안은-어떻게-검증할까).
- LLM-as-Judge의 주요 편향에는 어떤 것이 있나요? 어떻게 완화하나요?
- RAG 평가는 왜 반드시 검색과 생성 두 단계로 나눠야 하나요?
- Agent 평가는 왜 일반 질의응답이나 RAG보다 더 복잡한가요?
- 오프라인 평가, Trace 리플레이, 온라인 카나리 배포는 각각 어떤 문제를 해결하나요?
- CI에서의 AI 평가는 속도와 커버리지의 균형을 어떻게 맞추나요?
- LLM-as-Judge와 사람 평가 결과가 일치하지 않으면 어떻게 처리해야 하나요?

## 종합 시나리오 질문

- 고객 상담 챗봇의 이전 세션 기록이 계속 늘어날 때, Token 예산을 어떻게 배분하고 핵심 비즈니스 상태를 어떻게 유지하나요?
- 스트리밍 응답이 중간에 끊겼을 때, 서버는 재시도, 이어받기, 중복 과금 문제를 어떻게 처리하나요?
- 업스트림 모델이 RPM 또는 TPM 제한에 걸렸을 때, 모델 게이트웨이는 어떻게 대기열 처리, 서비스 저하(Fallback), 모델 전환을 하나요?
- 모델이 환불 도구의 호출 파라미터를 생성한 뒤, 비즈니스 시스템은 어떤 검증을 추가로 수행해야 하나요?
- 모델을 교체하거나 Prompt를 수정한 뒤, 오프라인 평가, Trace 리플레이, 온라인 카나리 배포로 효과를 어떻게 검증하나요?
