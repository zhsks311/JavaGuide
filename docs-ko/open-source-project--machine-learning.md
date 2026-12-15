---
title: Java 우수 오픈소스 AI 프로젝트
description: 모델 연동, Agent 및 워크플로 오케스트레이션, JVM 모델 추론의 세 방향에서 Java AI 오픈소스 프로젝트를 비교하고, Spring AI Alibaba의 유지보수 상태를 설명하며, 지능형 면접 플랫폼과 PaiAgent를 통해 실제 사용법을 소개합니다.
category: 오픈소스 프로젝트
icon: "mdi:robot-outline"
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/open-source-project/machine-learning.md

기존 Spring Boot 애플리케이션에 이력서 평가 API를 추가한다고 해 봅시다. 백엔드는 이력서와 평가 요구 사항을 모델에 보내고, 모델의 응답을 화면에 표시할 수 있는 점수와 제안으로 변환해야 합니다. 지식 베이스 질의응답을 만들 때는 자체 자료에서 근거도 검색해야 합니다. 어시스턴트가 자료를 찾고, 도구를 호출하고, 사람의 확인을 기다렸다가 다시 실행을 이어 가게 하려면 진행 상황을 누가 저장하고 다음 단계를 누가 결정할지 고민해야 합니다. 세 가지 요구 모두 대규모 언어 모델을 쓰지만, 프레임워크를 고를 때 봐야 할 능력은 각기 다릅니다.

| 하려는 일                                                          | 먼저 볼 만한 것                                 | 검증 방법                                                                            |
| ------------------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| Java 서비스에 모델을 연동해 구조화된 데이터를 반환하거나 지식 베이스 질의응답 수행 | Spring AI, LangChain4j                          | 실제 입력 하나로 끝까지 실행해 반환된 필드를 확인하거나 답변이 인용한 원문을 대조합니다. |
| 다단계 작업 오케스트레이션, 도구 호출, 단계 간 상태 저장           | Spring AI Alibaba, LangGraph4j, AgentScope Java | 작업을 중간 단계에서 일시 중지한 뒤, 재개했을 때 이어서 실행되는지 확인합니다.       |
| 자체 Java 프로세스에서 모델 추론을 로드하거나 기존 데이터로 분류기 학습 | DJL, Smile                                      | 결과를 아는 샘플 묶음으로 정확도, 지연 시간, 메모리 사용량을 측정합니다.             |

## 모델 연동과 지식 베이스 질의응답

### Spring AI

[Spring AI](https://spring.io/projects/spring-ai)는 Spring 공식 AI 애플리케이션 프레임워크입니다. 프로젝트에서 이미 Spring Boot를 쓰고 있다면 기존 Service 하나에서 시작할 수 있습니다. `ChatClient`로 심사 규칙과 이력서 본문을 각각 전달하고, `entity()`로 점수를 Java 타입 그대로 읽어 옵니다. 형식 검증으로는 응답이 필드 규약에 맞는지 확인할 수 있지만, 다섯 항목의 세부 점수 합이 총점과 같은지는 비즈니스 코드로 따로 확인해야 합니다.

지식 베이스 질의응답을 만들 때는 애플리케이션이 `VectorStore`로 질문과 관련된 문서 조각을 찾아 질문과 함께 모델에 전달할 수 있습니다. 테스트 매뉴얼에 "연습 계정의 유효 기간은 9일"이라는 전용 규칙을 적어 두고, 어시스턴트에게 계정이 언제 만료되는지 물어볼 수 있습니다. 검색 결과에 이 규칙이 없다면 먼저 문서 분할과 검색 조건을 확인하세요. 원문은 찾았는데 답변이 다른 일수를 내놓는다면 모델에 전달된 컨텍스트를 확인하세요. 같은 자료로 검색과 답변이라는 두 단계를 각각 검증할 수 있습니다.

### LangChain4j

[LangChain4j](https://docs.langchain4j.dev/)는 모델 연동, 도구 호출, 검색 증강 생성(RAG) 등의 기능을 제공합니다. 일반 Java, Spring Boot, Quarkus 프로젝트 어디서든 AI Services를 사용해 모델 호출을 Java 인터페이스로 선언할 수 있습니다. 예를 들어 이력서 평가를 본문을 받아 평가 객체를 반환하는 메서드로 정의하면, 호출하는 쪽에서는 다른 비즈니스 인터페이스처럼 사용할 수 있습니다.

Spring AI와 LangChain4j 중에서 고를 때는 같은 기능을 직접 구현해 보면 됩니다. 팀이 매 요청의 시스템 메시지, 사용자 메시지, 반환값을 직접 제어하고 싶다면 Spring AI의 `ChatClient`를 먼저 살펴보세요. 인터페이스 시그니처로 AI 서비스 묶음을 표현하고 싶다면 LangChain4j의 AI Services를 먼저 살펴보세요. 둘 다 여러 모델을 연동할 수 있지만, 도구 호출과 구조화된 출력은 출시 예정인 모델로 검증해야 합니다.

### Solon AI와 Agents-Flex

[Solon AI](https://github.com/opensolon/solon-ai)는 기존 Java 애플리케이션에 내장할 수 있으며, 채팅, 문서 분할, 검색, 재순위화(Rerank) 등의 컴포넌트를 제공합니다. 이미 Solon 서비스를 운영 중이고 제품 매뉴얼에 질의응답을 추가하려 한다면, 문서를 불러오는 것부터 관련 조각을 반환하는 것까지의 과정을 먼저 이 라이브러리로 실행해 볼 수 있습니다.

[Agents-Flex](https://github.com/agents-flex/agents-flex)의 핵심 모듈은 Java 8을 지원하며 일반 Java나 Spring Boot 애플리케이션에서 사용할 수 있습니다. 오래된 시스템을 유지보수할 때는 채팅, Embedding, 스트리밍 출력 중 무엇이 필요한지 먼저 정한 뒤, 해당 모듈과 모델 어댑터의 JDK 요구 사항을 확인하세요. 핵심 패키지가 기동되는 것만 확인해서는 전체 의존성을 연동할 수 있는지 판단하기에 부족합니다.

## Agent와 워크플로 오케스트레이션

보고서 심사를 예로 들어 봅시다. 제출, 심사, 게시의 순서는 비즈니스가 정하고, 반려되었을 때는 어떤 버전의 보고서를 수정해야 하는지도 기억해야 합니다. 이런 흐름은 상태가 있는 그래프로 그리는 것이 적합합니다. 심사 중에 자료를 조회해야 한다면, 어느 시스템을 조회할지, 조회한 뒤 증거를 더 보충할지는 도구를 호출할 수 있는 Agent에 맡길 수 있습니다. 하나의 애플리케이션에서 두 방식을 함께 쓸 수 있습니다. "사람의 승인 대기"는 고정 단계로 작성하고, "증거 수집"은 그중 한 노드에 맡기는 식입니다.

### Spring AI Alibaba

[Spring AI Alibaba](https://github.com/alibaba/spring-ai-alibaba)는 Spring AI 위에 구축되었습니다. 프로젝트는 Graph와 Agent Framework를 제공합니다. 전자는 검색, 심사, 생성 등의 단계와 그 전이 조건을 그래프로 작성하는 데 적합하고, 후자는 도구를 호출할 수 있는 Agent를 제공합니다. 지식 베이스 어시스턴트를 예로 들면, 비즈니스에서 "답변을 생성하기 전에 반드시 검색한다"고 규정할 수도 있고, 검색을 도구로 등록해 Agent가 현재 질문에 따라 호출 여부를 결정하게 할 수도 있습니다.

**유지보수 상태(2026년 12월 1일 확인): 메인 프로젝트는 여전히 정식 버전을 릴리스하고 있습니다.** 11월 27일에 릴리스된 [v2.0.3.0](https://github.com/alibaba/spring-ai-alibaba/releases/tag/v2.0.3.0)은 Spring AI 2.0.3에 대응합니다. 11월 29일에 릴리스된 [v2.1.0.1](https://github.com/alibaba/spring-ai-alibaba/releases/tag/v2.1.0.1)은 Spring AI 2.1.0과 Spring Boot 4.2.0에 대응하며, 긴 워크플로의 복구 능력도 개선했습니다. 실제로 아카이브된 것은 [이전 Admin 저장소](https://github.com/spring-ai-alibaba/spring-ai-alibaba-admin#readme)이며, 해당 README에는 소스 코드가 메인 저장소로 옮겨졌다고 안내되어 있습니다. 오래된 튜토리얼을 따라 의존성을 추가할 때는 먼저 프로젝트가 사용하는 Spring AI와 Spring Boot 버전을 확인한 뒤 해당 릴리스 노트와 대조하세요.

![Spring AI Alibaba의 Agent 프레임워크, Graph 및 하위 모델 통합](https://oss.javaguide.cn/github/javaguide/open-source-project/ai/springai-alibaba-architecture-new.png)

### AgentScope Java

[AgentScope Java](https://github.com/agentscope-ai/agentscope-java)는 다음 동작이 도구의 반환 결과에 따라 달라지는 작업에 적합합니다. 예를 들어 주문 지연을 조사할 때 어시스턴트가 먼저 상태를 조회하고, 재고가 이미 차감되었음을 안 뒤에 배송 기록을 볼지 결제 콜백을 볼지 결정합니다. `ReActAgent`는 모델의 판단과 도구 실행 사이를 반복할 수 있습니다. 시험해 볼 때는 도구 호출 기록 전체를 한 번 살펴보며 무엇을 조회했는지, 언제 종료되는지, 사람의 확인이 필요한 작업을 만나면 어떻게 처리하는지 확인하는 것이 좋습니다.

### LangGraph4j와 Embabel Agent

[LangGraph4j](https://github.com/langgraph4j/langgraph4j)는 노드, 상태, 조건부 엣지로 작업 흐름을 표현하며 Spring AI 또는 LangChain4j와 함께 쓸 수 있습니다. 팀이 심사 흐름을 그릴 수 있고 "반려 후 자료를 보충하면 다시 심사한다"는 규칙이 분명하다면, 이 규칙은 그래프 위의 엣지 하나로 작성하기에 적합합니다.

[Embabel Agent](https://github.com/embabel/embabel-agent)는 반대쪽 끝에서 접근합니다. 개발자가 어떤 동작이 있는지, 각 동작이 무엇을 필요로 하고 무엇을 만들어 내는지, 최종적으로 무엇을 얻어야 하는지를 선언하면 프레임워크가 이를 바탕으로 실행 경로를 계획합니다. 예를 들어 목표가 심사를 거친 보고서를 생성하는 것이라면, 이미 초안이 있는 경우와 처음부터 시작하는 경우에 필요한 단계가 다를 수 있습니다.

## JVM 모델 추론과 머신러닝

### Deep Java Library(DJL)

[DJL](https://github.com/deepjavalibrary/djl)은 Java에서 딥러닝 모델을 로드, 학습, 실행하는 API를 제공합니다. 서비스 내부에서 이미지를 분류하려면, 먼저 선택한 추론 엔진으로 모델을 로드하고 레이블을 아는 이미지 한 장을 실행해 본 뒤 배치 추론을 측정하면 됩니다. 실제 적용 시에는 Java 인터페이스뿐 아니라 모델 포맷, 엔진, 배포 머신의 네이티브 의존성이 함께 동작하는지도 확인해야 합니다.

### Smile

[Smile](https://github.com/haifengl/smile)은 분류, 회귀, 클러스터링 등의 머신러닝 알고리즘을 제공합니다. 주문별 금액, 주문 빈도, 위험 레이블처럼 레이블이 있는 표 형식 데이터가 이미 있다면, Smile로 분류 모델을 학습하고 일부 샘플을 따로 남겨 오분류율을 검증할 수 있습니다. 이런 프로젝트의 출발점은 특징(Feature), 레이블, 평가 데이터입니다.

## 실전

### 지능형 면접 플랫폼

[interview-guide](https://github.com/Snailclimb/interview-guide)는 Spring Boot와 Spring AI로 이력서 평가, 모의 면접, 지식 베이스 질의응답을 구현했습니다. 소스 코드를 읽을 때는 처음 업로드된 이력서 하나를 따라가 보면 됩니다. 백엔드는 먼저 본문을 추출하고, 원본 파일을 RustFS에 저장한 다음, 본문과 오브젝트 키를 PostgreSQL에 기록합니다. Redis Stream으로 평가 작업을 전달하면 컨슈머가 이력서 ID로 본문을 꺼내 모델을 호출하고 마지막으로 보고서를 저장합니다. 같은 프로젝트에서 지식 베이스 질의응답을 보면 pgvector가 문서 조각을 검색하는 용도도 확인할 수 있습니다.

![지능형 면접 플랫폼의 프런트엔드, 백엔드, 모델 서비스, 스토리지 아키텍처](https://oss.javaguide.cn/xingqiu/pratical-project/interview-guide/interview-guide-architecture-diagram.png)

### AI 워크플로 오케스트레이션 시스템

[PaiAgent](https://github.com/itwanger/PaiAgent)는 시각적 흐름 편집기를 제공하고, Spring AI로 모델과 연동하며, 자체 개발한 DAG 엔진과 LangGraph4j 상태 그래프 엔진을 지원합니다. 먼저 캔버스에서 입력, 모델, 출력 노드를 연결하고 실행한 뒤 노드 간에 전달되는 데이터를 확인하고, 그다음 실행 엔진이 순서를 어떻게 결정하는지 살펴보면 됩니다. 흐름도 하나로 모델 호출과 작업 오케스트레이션이라는 두 계층의 코드를 한꺼번에 이어서 볼 수 있습니다.

![PaiAgent의 시각적 편집기, 워크플로 엔진, 모델 연동 아키텍처](https://oss.javaguide.cn/github/javaguide/open-source-project/ai/paiagent-architecture-diagram.jpg)

## 정리

기존 Java 서비스에 이력서 평가나 지식 베이스 질의응답을 추가하려면, 먼저 Spring AI 또는 LangChain4j부터 시작해 이력서 한 장으로 평가 필드를 확인하거나 매뉴얼 규칙 한 건으로 답변의 출처를 확인해 보세요. 작업이 단계 간 진행 상황 저장을 필요로 하게 되면 그때 오케스트레이션 프레임워크를 살펴보세요. 비즈니스가 정한 승인 순서는 워크플로에 작성하기에 적합하고, 도구 결과에 의존하는 다음 단계는 Agent에 맡길 수 있습니다. 손에 쥔 작업이 레이블된 데이터로 분류기를 학습하거나 자체 머신에서 모델을 실행하는 것이라면 Smile의 알고리즘이나 DJL의 추론 엔진부터 시작해야 합니다.

실전 소스 코드를 읽을 때도 이런 접근을 그대로 쓸 수 있습니다. 모델 응답이 어떻게 비즈니스 데이터로 바뀌는지 알고 싶다면 interview-guide에서 이력서 한 장을 따라 평가 저장까지 가 보세요. 여러 단계가 어떻게 협력하는지 알고 싶다면 PaiAgent에서 입력 하나를 따라 마지막 노드까지 가 보세요. 프레임워크를 정한 뒤에는 프로젝트가 실제로 쓰는 JDK, Spring Boot 버전과 결과를 대조할 수 있는 샘플 하나로 이 경로를 끝까지 실행해 보세요.
