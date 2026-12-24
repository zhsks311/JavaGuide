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

티켓 시스템에 자동 분류 기능을 추가했다고 가정해 봅시다. 사용자가 "돈은 이미 빠져나갔는데 주문은 아직 결제 대기로 표시돼요"라고 신고했고, 모델은 `{"category":"payment"}`를 반환했습니다.

이 JSON이 정상적으로 파싱된다면 Java 프로그램에서 반드시 사용할 수 있을까요?

`Category` 열거형에 `PAYMENT`가 정의되어 있다면, `Category.valueOf("payment")`를 바로 호출하는 순간 `IllegalArgumentException`이 발생합니다.

`PAYMENT`로 고친다 해도 문제가 하나 더 있습니다. **모델이 배송 문제까지 결제 유형으로 분류해 버린다면, 프로그램이 이를 알아챌 수 있을까요?** 필드 검증으로는 이런 오류를 찾아낼 수 없으며, 이미 분류가 끝난 티켓 묶음을 가지고 검증해야 합니다.

## 이런 분께 추천합니다

이제 막 LLM을 접한 분은 아래 순서대로 읽으시면 됩니다. 이미 API 호출을 성공시켜 본 적이 있고 모델이 돌려준 결과를 업무 코드에 쓰고 싶다면 세 번째 글부터 바로 보셔도 됩니다.

<!-- markdownlint-configure-file {"MD033":{"allowed_elements":["span"]}} -->
<!-- 保留旧版小节的锚点，兼容已分享的链接。 -->

<span id="学习重点"></span>
<span id="核心文章"></span>

## 권장 읽기 순서

1. [LLM 동작 원리](./llm-operation-mechanism.md)에서는 모델이 답변을 어떻게 생성하는지 다룹니다. 다 읽고 나면 요청 한 번에 이전 대화 메시지를 몇 개나 더 넣을 수 있는지 직접 계산해 볼 수 있습니다.
2. [LLM API 호출 엔지니어링 실무](./llm-api-engineering.md)에서는 스트리밍 응답을 받는 방법, 타임아웃과 요청 제한(rate limit)을 처리하는 방법, 그리고 어떤 요청을 재시도해도 되는지 소개합니다.
3. [LLM 구조화 출력 상세 해설](./structured-output-function-calling.md)에서는 티켓 분류와 주문 조회를 예로 들어 JSON Schema, 구조화 출력, 도구 호출을 소개합니다.
4. [AI 애플리케이션 평가 체계](./llm-evaluation.md)에서는 평가 데이터셋을 구축하는 방법, 두 버전의 답변을 비교하는 방법, 그리고 변경 후 오히려 틀리게 된 문제를 찾아내는 방법을 소개합니다.
5. [LLM, 어떻게 고를까?](./llm-model-selection.md)에서는 모델의 답변 품질, 응답 속도, 비용을 비교하는 방법과, 사용자 질문의 비율이 달라지면 모델 선정 결론도 왜 달라지는지 소개합니다.

## 자주 나오는 질문

- [컨텍스트 윈도우가 충분히 큰데도 모델은 왜 핵심 정보를 놓칠까요?](./llm-operation-mechanism.md#컨텍스트-오버플로의-실제-양상)
- [스트리밍 출력으로 요청 전체의 소요 시간을 줄일 수 있을까요?](./llm-api-engineering.md#동기-응답과-스트리밍-응답은-어떻게-다를까)
- [구조화 출력은 언제 쓰고, 도구 호출은 언제 써야 할까요?](./structured-output-function-calling.md#언제-structured-outputs를-쓰고-언제-도구를-도입해야-할까)
- [Function Calling, MCP, 일반 HTTP 인터페이스는 어떤 관계일까요?](./structured-output-function-calling.md#function-calling-mcp-tool-http-api-agent-skill은-어떤-관계일까)
- [구조화 출력의 결과는 어떻게 평가할까요?](./llm-evaluation.md#구조화-출력은-어떻게-평가할까)

## 관련 특집

- [AI 애플리케이션 개발 지식 체계](../README.md)
- [AI Agent 특집](../agent/README.md)
- [RAG 특집](../rag/README.md)
- [AI 애플리케이션 개발 면접 질문 특집](../interview-questions/README.md)
