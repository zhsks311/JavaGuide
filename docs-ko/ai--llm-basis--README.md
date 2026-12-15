---
title: "LLM 기초 특집: 동작 원리, API 호출, 구조화 출력과 평가"
description: LLM 기초 면접과 학습 로드맵. LLM 동작 원리, API 호출 엔지니어링 실무, 구조화 출력, Function Calling, Tool Calling, AI 애플리케이션 평가를 다룹니다.
category: AI
tag:
  - LLM
  - LLM
  - AI 애플리케이션 개발
sidebar: false
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/llm-basis/README.md

LLM API는 겉보기에는 요청 하나와 응답 하나일 뿐이지만, 실제로 도입해 보면 문제는 모두 디테일에 숨어 있습니다. Token은 어떻게 소모되는지, 컨텍스트가 왜 다 들어가지 않는지, 샘플링 파라미터 때문에 답변이 흔들리지는 않는지, 구조화 출력은 왜 가끔 실패하는지, 배포 전에 효과가 정말 좋아졌다는 것을 어떻게 증명하는지 같은 것들입니다.

이 **LLM 기초 특집**은 AI 애플리케이션 개발 입문과 엔지니어링 적용을 위한 글로, 이런 기초 문제를 먼저 명확히 짚고 나면 이후 Agent, RAG, 시스템 설계를 훨씬 수월하게 이해할 수 있습니다.

## 이런 분께 추천합니다

- LLM 기초 개념과 LLM API 호출을 공부하고 있는 개발자
- Prompt 데모는 만들어 봤지만 프로덕션 수준의 호출 파이프라인, 구조화 출력, 평가에는 익숙하지 않은 엔지니어
- LLM 기초, Function Calling, Tool Calling, AI 애플리케이션 평가 관련 면접 질문을 준비하는 분

## 학습 포인트

- Token, 컨텍스트 윈도우, Temperature, Top P, 중지 시퀀스(stop words) 등의 파라미터가 모델 출력에 어떤 영향을 주는지
- 프로덕션 수준의 LLM API 호출에서 처리해야 할 스트리밍 응답, 타임아웃, 재시도, Rate Limiting(요청 제한), Fallback, 로그, 감사
- 구조화 출력은 Prompt만으로는 부족하며 JSON Schema, Function Calling, Tool Calling, 서버 측 검증을 함께 사용해야 하고, 그래도 실패에 대비한 대체 수단을 준비해야 한다는 점
- AI 애플리케이션 평가에서 오프라인 Golden Set, LLM-as-Judge, 온라인 카나리 배포, Trace 리플레이, 지속적 회귀 테스트를 구분하는 방법

## 권장 읽기 순서

1. [LLM 동작 원리: Token, 컨텍스트 윈도우, 샘플링 파라미터는 출력에 어떻게 영향을 주는가](ai--llm-basis--llm-operation-mechanism.md): 먼저 Token, 컨텍스트 윈도우, 샘플링 파라미터를 이해합니다.
2. [LLM API 호출 엔지니어링 실무](ai--llm-basis--llm-api-engineering.md): 이어서 LLM 호출이 실제 백엔드 파이프라인에 어떻게 연결되는지 살펴봅니다.
3. [LLM 구조화 출력 상세 해설](ai--llm-basis--structured-output-function-calling.md): 구조화된 응답과 도구 호출의 기초를 보완합니다.
4. [AI 애플리케이션 평가 체계](ai--llm-basis--llm-evaluation.md): 마지막으로 품질 평가와 배포 회귀 방법을 정립합니다.

## 핵심 글

- [LLM 동작 원리: Token, 컨텍스트 윈도우, 샘플링 파라미터는 출력에 어떻게 영향을 주는가](ai--llm-basis--llm-operation-mechanism.md): Token, 컨텍스트 윈도우, Temperature 같은 개념을 관찰하고 디버깅할 수 있는 엔지니어링 파라미터로 풀어냅니다.
- [LLM API 호출 엔지니어링 실무](ai--llm-basis--llm-api-engineering.md): AI 애플리케이션이 LLM API를 호출하는 프로덕션 파이프라인을 분해하여 스트리밍 출력, 재시도, Rate Limiting(요청 제한), 구조화된 응답, 백엔드 엔지니어링 적용까지 다룹니다.
- [LLM 구조화 출력 상세 해설](ai--llm-basis--structured-output-function-calling.md): 한 번의 도구 호출에서 JSON Schema, Function Calling, Tool Calling, MCP가 각각 무엇을 담당하는지 명확히 설명합니다.
- [AI 애플리케이션 평가 체계](ai--llm-basis--llm-evaluation.md): Golden Set, LLM-as-Judge, RAG/Agent 지표, Trace 리플레이부터 CI 회귀 테스트까지, AI 애플리케이션을 어떻게 검수해야 하는지 설명합니다.

## 자주 나오는 질문

- 같은 Prompt인데 왜 매번 출력이 다를까요?
- 컨텍스트 윈도우가 커지면 무조건 더 좋을까요?
- 구조화 출력은 왜 가끔 실패할까요? 대체 수단과 검증은 어떻게 해야 할까요?
- Function Calling, Tool Calling, MCP는 각각 어떤 문제를 해결할까요?
- AI 애플리케이션을 배포하기 전에, 감이 아니라 "효과가 좋아졌다"는 것을 어떻게 증명할 수 있을까요?

## 관련 특집

- [AI 애플리케이션 개발 지식 체계](ai--README.md)
- [AI Agent 특집](ai--agent--README.md)
- [RAG 특집](ai--rag--README.md)
- [AI 애플리케이션 개발 면접 질문 특집](ai--interview-questions--README.md)
