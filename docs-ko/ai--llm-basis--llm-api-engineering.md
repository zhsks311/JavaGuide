---
title: "LLM API 호출 엔지니어링 실전: 스트리밍 출력, 재시도, Rate Limiting, 구조화된 응답"
description: AI 애플리케이션이 LLM API를 호출하는 프로덕션 경로를 체계적으로 분해합니다. 비즈니스 요청, Prompt 조립, 모델 게이트웨이, 스트리밍 출력, 재시도, Rate Limiting, 구조화된 응답, 관측, Java 백엔드 적용까지 다룹니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: LLM API,LLM API,스트리밍 출력,Streaming,SSE,WebSocket,재시도,Rate Limiting,구조화된 응답,JSON Schema,AI 애플리케이션 개발
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/llm-basis/llm-api-engineering.md

사용자가 질문을 제출하고 8초를 기다렸는데도 화면에 아무 내용이 나오지 않아서 새로고침 후 다시 시도했다고 가정해 봅시다. 이때 백엔드는 판단해야 합니다. 이전 요청이 아직 생성 중인가, 아니면 이미 중단되었는가? 새 요청은 이전 작업을 구독해야 하는가, 아니면 모델 호출을 새로 만들어야 하는가? 공급자 API를 그냥 한 번 더 호출하면 결과가 두 개 생기고 비용도 두 번 나갈 수 있습니다.

응답을 이미 받았더라도 곧바로 성공으로 표시해서는 안 됩니다. `{"answer": "근본 원인은` 같은 반쪽짜리 JSON은 하위 시스템에 넘길 수 없습니다. 공급자가 429를 반환했을 때 즉시 재시도하면 오히려 Rate Limiting을 악화시킬 수 있습니다. 호출 체인은 생성 상태를 저장하고, 취소·재시도·쿼터·결과 검증을 이 상태에 연결해야 합니다.

이 호출 체인을 읽으려면 Token, 컨텍스트 윈도우, Temperature, Top-p 같은 기본 개념을 알아야 합니다. 궁금한 점이 있다면 먼저 [《LLM 동작 메커니즘: Token, 컨텍스트 윈도우, 샘플링 파라미터는 출력에 어떤 영향을 주는가》(중국어 글)](ai--llm-basis--llm-operation-mechanism.md)와 [《LLM 프롬프트 엔지니어링(Prompt Engineering)이란? 프롬프트 기법에는 무엇이 있는가?》(중국어 글)](ai--agent--prompt-engineering.md)를 보시기 바랍니다.

참고: OpenAI, Anthropic, Gemini 등 공급자의 기능과 파라미터는 변화가 빠르므로, 프로덕션 시스템은 문서에 적힌 정적인 숫자에 의존하지 말고 콘솔, 응답 헤더 또는 설정 센터에서 동적으로 관리해야 합니다.

## 프로덕션 수준의 LLM 호출에는 어떤 단계가 있을까?

사용자에게 "응답이 없다"고 보여도 장애가 반드시 모델에 있는 것은 아닙니다. 컨텍스트 조립이 실패했을 수도 있고, 게이트웨이가 증분 데이터를 버퍼링했을 수도 있으며, 프런트엔드가 종료 이벤트를 처리하지 않았을 수도 있습니다. 문제를 추적할 때는 요청이 지나가는 시스템을 구간별로 점검해야 합니다.

```mermaid
flowchart LR
    User["사용자 요청"]:::client
    App["비즈니스 서비스"]:::business
    Prompt["Prompt 조립"]:::business
    Gateway["모델 게이트웨이"]:::gateway
    Provider["공급자 API"]:::external
    Stream["스트리밍 이벤트"]:::infra
    Parser["증분 파싱"]:::infra
    Sink["프런트엔드/DB 저장/관측"]:::success

    User --> App --> Prompt --> Gateway --> Provider --> Stream --> Parser --> Sink

    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef business fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef gateway fill:#7B68EE,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef external fill:#607D8B,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef infra fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef success fill:#4CA497,color:#FFFFFF,stroke:none,rx:10,ry:10

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

요청이 비즈니스 진입점에 도달하면 먼저 신원, 테넌트, 요금제, 기능 권한, 요청 크기를 검증합니다. 검증을 통과한 뒤에야 System Prompt, 사용자 입력, 이력 메시지, RAG 근거, 도구 Schema, 출력 제약을 모델 입력으로 조립합니다. Token 예산은 조립된 내용을 기준으로 추정하고 출력 공간도 남겨 두어야 합니다. 부족하면 이력을 자르거나 컨텍스트를 압축하거나, 컨텍스트 용량이 충분한 모델을 선택합니다.

조립된 요청은 `LLMGateway` 또는 공유 클라이언트 계층으로 전달됩니다. 이 계층이 공급자, 모델, 리전을 선택하고 API Key, Rate Limiting 버킷, 타임아웃, 재시도 설정을 적용합니다. 비즈니스 모듈이 이 계층을 함께 사용해야 같은 종류의 공급자 오류에 일관된 처리 방식을 적용할 수 있습니다.

공급자는 완전한 응답을 반환할 수도 있고, SSE, WebSocket 또는 일반 HTTP 응답 본문으로 조금씩 반환할 수도 있습니다. 파싱 계층은 delta, finish reason, tool call, usage, 응답 거부, 비정상 중단을 식별해야 하며, 구조화된 결과는 JSON 검증도 거쳐야 합니다. 증분 조각과 진행 중 상태는 계속 저장할 수 있고, 종료 후에 사용량과 비용을 집계합니다. 정상 종료를 확인하고 결과 검증까지 통과해야만 답변을 완전한 것으로, 비즈니스 작업을 성공으로 표시할 수 있습니다.

문제를 추적할 때는 traceId와 providerRequestId로 해당 요청을 찾은 다음 TTFT, 총 소요 시간, 재시도 횟수, 429 횟수, 파싱 실패율을 확인합니다. 이렇게 하면 장애가 입력 준비, 공급자 호출, 결과 처리 중 어느 단계에서 발생했는지 구분할 수 있습니다.

![LLM 게이트웨이 개요도](https://oss.javaguide.cn/github/javaguide/ai/llm/llm-gateway-overview.png)

## 동기 응답과 스트리밍 응답은 어떻게 다를까?

동기 호출은 모델이 전체 내용을 모두 생성할 때까지 기다린 뒤 완전한 결과를 한 번에 반환합니다. 스트리밍 출력은 생성하면서 바로 반환합니다. 모델이 텍스트 조각이나 이벤트를 하나 만들 때마다 공급자가 장기 연결을 통해 증분 데이터를 호출자에게 밀어 보냅니다. OpenAI 공식 문서는 HTTP streaming을 SSE 시나리오로 설명하고, Anthropic Messages API 역시 SSE로 이벤트를 증분 반환하는 방식을 지원하며, Gemini API도 표준, 스트리밍, 실시간 관련 인터페이스를 제공합니다. 구체적인 필드와 모델 기능은 바뀔 수 있으므로 **공식 문서의 최신 내용을 기준으로 하세요**.

**Streaming은 왜 TTFT를 줄일 수 있을까?**

TTFT(Time To First Token)는 요청을 보낸 시점부터 화면에 표시할 수 있는 첫 Token을 받기까지의 시간입니다. 동기 응답에서는 사용자가 모델이 완전한 답변을 생성할 때까지 기다려야 합니다. 예를 들어 모델이 800개의 Token을 생성해야 한다면 백엔드는 그 800개가 모두 완료될 때까지 기다린 뒤에야 결과를 반환합니다. 스트리밍 응답은 첫 번째 조각만 기다리면 되고, 사용자는 내용이 점진적으로 나타나는 것을 볼 수 있습니다.

스트리밍 출력이 모델의 Token 계산량을 줄여 주는 것은 아니며, 저절로 비용이 절감되는 것도 아닙니다. 줄어드는 것은 첫 글자가 나올 때까지의 대기 시간일 뿐이고, 전체 생성 소요 시간이 반드시 줄어드는 것은 아닙니다.

| 비교 항목        | 동기 응답                            | 스트리밍 응답                                  |
| ---------------- | ------------------------------------ | ---------------------------------------------- |
| 첫 글자 지연     | 높음, 완전한 결과를 기다려야 함      | 낮음, 첫 조각을 받으면 바로 표시 가능          |
| 종단 간 총 소요 시간 | 전체 생성 시간에 좌우됨          | 보통 여전히 전체 생성 시간에 좌우됨            |
| 프런트엔드 경험  | 폼 제출 후 결과를 기다리는 느낌      | 채팅 앱처럼 글자가 하나씩 나타남               |
| 백엔드 구현      | 단순함, 완전한 문자열을 받아 처리    | 복잡함, 증분 이벤트·취소·연결 끊김 처리 필요   |
| 구조화 파싱      | 단순함, 완전한 JSON을 한 번에 파싱   | 전체 내용을 버퍼링하거나 증분 파서 사용 필요   |
| 적합한 시나리오  | 짧은 텍스트, 백그라운드 작업, 엄격한 트랜잭션 | 채팅, 글쓰기, 보고서 생성, 긴 답변    |
| 부적합한 시나리오 | 사용자와 상호작용이 강한 긴 답변    | 강한 트랜잭션, 완전한 결과를 한 번에 검증해야 하는 경로 |

사용자에게 보여 주는 긴 텍스트는 보통 스트리밍 응답을 우선합니다. 백그라운드 배치 처리나 완전한 객체를 확보해야만 커밋할 수 있는 작업은 동기 응답이 더 적합합니다.

## SSE, WebSocket, HTTP chunked 세 가지 스트리밍 프로토콜은 어떻게 선택할까

텍스트 채팅은 서버가 증분 데이터를 계속 밀어 주기만 하면 되지만, 음성 상호작용은 클라이언트도 데이터를 계속 업로드해야 합니다. 선택할 때는 먼저 통신 방향을 보고 그다음 이벤트 형식을 정합니다. HTTP chunked는 그보다 더 낮은 계층의 전송 메커니즘입니다.

| 방식         | 핵심 특징                                                                                  | 적합한 시나리오                              | 한계                                                              |
| ------------ | ------------------------------------------------------------------------------------------ | -------------------------------------------- | ----------------------------------------------------------------- |
| SSE          | 브라우저 네이티브 `EventSource`, 서버에서 클라이언트로의 단방향 푸시, 형식은 `text/event-stream` | 텍스트 채팅, 모델 증분 출력, 상태 알림 | 단방향 통신. 복잡한 양방향 제어에는 별도의 HTTP 요청 필요         |
| WebSocket    | 양방향 장기 연결, 클라이언트와 서버 모두 언제든 메시지를 보낼 수 있음                      | 실시간 음성, 다중 사용자 협업, 잦은 취소나 끼어들기가 필요한 경우 | 연결 관리가 더 복잡하며 게이트웨이, 인증, 하트비트를 직접 관리해야 함 |
| HTTP chunked | HTTP/1.1의 분할 전송 메커니즘, 응답 본문을 청크 단위로 전송                                | 백엔드 간 스트리밍 프록시, 저수준 전송       | 전송 메커니즘일 뿐 애플리케이션 이벤트 프로토콜이 아님. HTTP/2 이후에는 자체 스트리밍 메커니즘이 있음 |

![SSE, WebSocket, HTTP chunked 스트리밍 프로토콜 선택 비교](https://oss.javaguide.cn/github/javaguide/ai/llm/llm-api-engineering-streaming-protocols.webp)

SSE의 장점은 단순함입니다. 브라우저에서는 몇 줄의 코드만으로 이벤트를 받을 수 있고, 서버는 `data:` 형식으로 조각조각 써 내보내면 됩니다. MDN도 EventSource를 설명하면서 WebSocket과의 차이를 강조합니다. SSE는 서버에서 클라이언트로 가는 단방향 데이터 스트림입니다.

WebSocket은 더 실시간적이고 복잡한 상호작용에 적합합니다. 예를 들어 음성 Agent에서는 클라이언트가 오디오를 계속 업로드하고, 서버는 ASR, LLM, TTS 상태를 계속 반환해야 하며, 사용자가 중간에 끊고 들어오는 것도 지원해야 합니다. 이런 시나리오에서는 WebSocket이 더 자연스럽습니다.

HTTP chunked는 더 낮은 계층입니다. 많은 서버 프레임워크는 `Content-Length`가 없을 때 분할 응답을 사용하며, 이를 통해 "쓰면서 바로 전송"할 수 있습니다. 하지만 이벤트 유형, 재연결 의미론, 메시지 경계는 정의해 주지 않습니다. 비즈니스 계층에서 프로토콜을 직접 설계해야 합니다.

### SSE 프로토콜의 이벤트 경계

SSE는 보통 HTTP 응답으로 전달되며, 미디어 타입은 `text/event-stream`이고 메시지 형식은 UTF-8 텍스트 이벤트 스트림입니다. 각 이벤트는 여러 필드 행으로 구성되고, 이벤트 사이는 **빈 줄**로 구분합니다. 실제 줄바꿈은 `\n` 또는 `\r\n`일 수 있으므로 이벤트 구분은 흔히 `\n\n` 또는 `\r\n\r\n`으로 씁니다.

자주 쓰는 필드는 다음과 같습니다.

| 필드    | 역할                                                                     |
| ------- | ------------------------------------------------------------------------ |
| `data`  | 비즈니스 페이로드. 여러 줄의 `data:`를 허용하며 클라이언트가 규격에 따라 이어 붙임 |
| `event` | 사용자 정의 이벤트 이름. 브라우저의 기본 이벤트 타입은 `message`         |
| `id`    | 이벤트 일련번호. 브라우저의 재연결 의미론과 함께 이어받기 힌트로 활용 가능 |
| `retry` | 권장 재연결 간격(밀리초)                                                 |

**빈 줄이 이벤트 구분자입니다.** 단일 줄바꿈은 현재 필드 행을 끝낼 뿐 이벤트를 바로 끝내지는 않습니다. 서버에서 `data:`를 직접 쓸 때 본문의 각 줄에 필드 접두사를 붙이지 않으면 클라이언트가 이후 줄을 버릴 수 있고, 불필요한 빈 줄을 쓰면 이벤트가 일찍 끝나 버립니다. Markdown 목록과 코드 블록에서 이런 상황이 쉽게 발생합니다.

### Spring Boot + Spring AI의 SSE 작성법

Java 쪽에서 흔히 쓰는 방법은 **`Content-Type: text/event-stream`**을 지정하고 리액티브 스트림으로 밀어내는 것입니다. Spring은 `ServerSentEvent<T>`를 제공하므로 `data:`와 `\n\n`을 직접 문자열로 이어 붙이다 생기는 실수를 피할 수 있습니다.

```java
@GetMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
public Flux<ServerSentEvent<String>> stream() {
    return Flux.interval(Duration.ofMillis(500))
        .map(seq -> ServerSentEvent.<String>builder()
            .id(Long.toString(seq))
            .event("token")
            .data("조각-" + seq)
            .retry(Duration.ofSeconds(3))
            .build());
}
```

LLM과 연동할 때 증분 데이터의 출처는 보통 SDK나 프레임워크가 노출하는 스트리밍 인터페이스입니다. Spring AI를 예로 들면, `ChatClient` 쪽에서 스트리밍을 활성화해 `Flux<String>`을 얻고, 이를 SSE로 매핑해 프런트엔드에 밀어 줍니다.

```java
Flux<String> tokens = chatClient.prompt()
    .system(systemPrompt)
    .user(userPrompt)
    .stream()
    .content();
```

엔지니어링 관점에서 알아 둘 점이 있습니다. WebMVC + `Flux`는 Controller 출구에서 SSE를 위해 리액티브 타입을 사용할 뿐이며, 밑바탕은 여전히 Servlet 컨테이너입니다. 스레드 풀, 연결 수, 타임아웃은 여전히 "긴 요청" 기준으로 관리해야 합니다. Java 21 가상 스레드를 쓰면 "플랫폼 스레드 하나를 붙잡고 멍하니 기다리는" 비용을 줄일 수 있어, 수십 초씩 걸리는 생성 경로에 매우 유용합니다.

### 모델 본문에 줄바꿈이 포함되어 있을 때는 어떻게 처리할까

원시 SSE 텍스트를 직접 쓸 때는 본문의 모든 줄에 `data:` 접두사를 붙여야 하고, 빈 줄이 이벤트 하나의 끝을 의미합니다. 브라우저는 같은 이벤트의 여러 `data:` 줄을 줄바꿈으로 이어 붙입니다.

Spring `ServerSentEvent`와 해당 메시지 인코더를 사용할 때는 본문의 `\n`을 리터럴 `\\n`으로 먼저 치환하지 마세요. 수동 치환은 비즈니스 텍스트를 바꿔 버리고, 프런트엔드에서도 충돌하기 쉬운 역이스케이프를 한 번 더 요구합니다. 원본 문자열을 그대로 인코더에 넘기면 됩니다.

```java
.map(chunk -> ServerSentEvent.<String>builder()
    .event("token")
    .data(chunk)
    .build())
```

경로 중간에 자체 개발 게이트웨이나 SSE가 아닌 클라이언트를 거쳐야 한다면, 각 증분을 JSON으로 감쌀 수 있습니다. 예를 들어 `{"sequence":12,"delta":"첫째 줄\n둘째 줄"}`처럼 만들고 이스케이프는 JSON 인코더가 처리하게 합니다. 두 방식 모두 LF, CRLF, 빈 줄, 코드 블록, 그리고 연결이 끊겼을 때의 반쪽짜리 이벤트를 테스트해야 합니다.

### Nginx와 게이트웨이의 스트리밍 설정

앞단에 Nginx 같은 응답 버퍼링형 게이트웨이가 있으면 `text/event-stream`이 한 덩어리가 찰 때까지 모였다가 내려갈 수 있고, 그러면 사용자 입장의 TTFT 체감이 순식간에 동기 인터페이스 수준으로 돌아갑니다.

최소한의 변경은 보통 다음과 같습니다.

```nginx
location /api/ {
    proxy_pass http://backend;
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 300s;
    proxy_set_header Connection "";
    add_header Cache-Control no-cache;
}
```

여기에 `proxy_read_timeout`(또는 이에 해당하는 설정)을 함께 적용해 "긴 생성"을 보호해야 합니다. 그렇지 않으면 무응답 타임아웃 시점에 미들웨어가 연결을 끊어 버립니다.

### 스트리밍 예외의 네 가지 시나리오

delta를 몇 개 받은 뒤 연결이 닫혔다면 사용자가 직접 취소했을 수도 있고, 타임아웃이나 네트워크 중단일 수도 있습니다. 이런 원인에 따라 조각을 보존할지, 계속 생성할지, 재연결 후 다시 보내 줄 수 있는지가 달라지므로 각각 따로 기록해야 합니다.

![스트리밍 호출에서 취소, TTFT 타임아웃, 연결 끊김, 클라이언트 재연결의 처리 분기](https://oss.javaguide.cn/github/javaguide/ai/llm/llm-api-engineering-streaming-exceptions.webp)

**사용자 취소.**

사용자가 페이지를 닫거나, 생성 중지를 누르거나, 대화를 전환하면 모두 취소가 트리거되어야 합니다. 백엔드는 다음을 동시에 취소해야 합니다.

- 공급자 API로 보낸 요청.
- 파싱 중인 응답 스트림.
- 후속 TTS, 도구 호출, DB 저장 작업.
- 아직 커밋하지 않은 증분 캐시.

취소 신호는 이 경로를 따라 공급자 요청까지 전달되어야 합니다. 프런트엔드 표시만 멈추면 백엔드는 여전히 생성 내용을 받으면서 Token을 소모할 수 있습니다.

**타임아웃.**

타임아웃은 최소한 세 계층으로 나뉩니다.

- 연결 타임아웃: 공급자에 연결할 수 없음.
- TTFT 타임아웃: 연결은 되었지만 첫 이벤트가 오래도록 오지 않음.
- 총 시간 타임아웃: 계속 출력은 있지만 비즈니스가 허용하는 시간을 넘김.

세 가지는 따로 기록해야 합니다. TTFT 타임아웃은 보통 모델 대기열, 지나치게 긴 컨텍스트, 공급자의 불안정을 가리키고, 총 시간 타임아웃은 사용자가 모델에게 너무 긴 글을 요청한 것일 수도 있습니다.

**연결 끊김.**

연결이 닫히면 기록된 `finish_reason` 또는 마지막 이벤트 상태를 확인합니다. 정상 종료 표시가 없다면 대부분의 텍스트를 이미 받았더라도 `INTERRUPTED`로 기록해야 합니다. 프런트엔드는 조각을 보존하고 "중단되었습니다. 다시 생성할 수 있습니다"라고 표시할 수 있지만, 백엔드는 이를 완전한 답변으로 저장해서는 안 됩니다.

**재연결.**

`EventSource`의 자동 재연결은 연결을 다시 맺는 것까지만 해 줍니다. 클라이언트가 놓친 조각을 다시 보내 줄 수 있는지는 서버가 이벤트 일련번호와 증분 내용을 저장했는지에 달려 있고, 이후 계속 생성할 수 있는지는 원래의 공급자 호출이 아직 실행 중인지에 달려 있습니다. 공급자 측 스트림이 이미 끊겼다면 보통 원래의 Token 위치에서 복구할 수 없습니다.

더 안정적인 방법은 다음과 같습니다.

- 서버가 스트리밍 응답마다 `messageId`와 증가하는 `sequence`를 생성한다.
- 이미 보낸 조각을 단기 캐시에 기록한다.
- 프런트엔드가 재연결하면 먼저 캐시된 조각을 다시 보내 준다.
- 공급자 스트림이 이미 종료되었거나 무효가 되었다면, 매끄럽게 이어 쓰는 척하지 말고 사용자에게 다시 생성하도록 안내한다.

## 어떤 오류는 재시도할 수 있고, 어떤 오류는 재시도하면 안 될까?

재시도는 백엔드 엔지니어에게 가장 익숙한 기능이면서 가장 남용하기 쉬운 기능이기도 합니다.

LLM API의 재시도에는 두 가지 특수한 점이 있습니다.

1. **요청 비용이 비쌉니다**: 실패한 요청도 쿼터를 소모할 수 있고, 이미 일부 Token을 소모했을 수도 있습니다.
2. **출력이 비결정적입니다**: Prompt가 같아도 두 번째 응답이 첫 번째와 다를 수 있습니다.

![멱등 Key 생성, 원자적 선점, 모델 호출, 백오프 재시도, 최종 DB 저장까지의 처리 흐름](https://oss.javaguide.cn/github/javaguide/ai/llm/llm-api-engineering-retry-idempotency.webp)

### 오류 유형 대조표

| 유형             | 예시                                          | 재시도 권장 여부 | 처리 방식                                              |
| ---------------- | --------------------------------------------- | ---------------- | ------------------------------------------------------ |
| 네트워크 순간 단절 | 연결 리셋, DNS 불안정, 읽기 타임아웃        | 가능             | 지수 백오프 + 지터, 최대 횟수 제한                     |
| 공급자 5xx       | 500, 502, 503, 504                            | 가능             | 짧게 재시도, 임계치를 넘으면 모델 전환 또는 서비스 저하(Fallback) |
| 공급자 과부하    | Anthropic 529, overloaded 유사 오류           | 가능             | 느리게 재시도, 필요 시 해당 공급자에 Circuit Breaker 적용 |
| 429 Rate Limiting | RPM, TPM, RPD, 동시성 제한 초과              | 신중             | `Retry-After`와 Rate Limiting 헤더를 우선 확인, 대기열 처리 또는 서비스 저하(Fallback) |
| 스트리밍 중단    | 정상 종료 이벤트를 받지 못함                  | 시나리오에 따라  | 사용자에게 보이는 작업은 자동 재시도하지 않고, 백그라운드 작업은 멱등하게 재시도 가능 |
| 400 파라미터 오류 | Schema 부적합, 필드 누락, 컨텍스트 초과      | 권장하지 않음    | 요청을 수정하고 같은 payload를 재시도하지 않음         |
| 401/403 인증 오류 | API Key 무효, 권한 부족                      | 권장하지 않음    | 알림을 보내고 해당 Key를 비활성화                      |
| 안전 응답 거부   | 콘텐츠 정책에 의한 거부                       | 권장하지 않음    | 비즈니스의 응답 거부 흐름으로 진행                     |
| 파싱 실패        | JSON 불완전, 필드 타입 오류                   | 제한적 재시도 가능 | 실패 원인을 포함해 한 번 더 수정, 최대 1~2회          |

OpenAI 공식 Rate Limiting 문서는 rate limit error에 무작위 지수 백오프를 사용하라고 권하면서, 실패한 요청도 분당 제한에 포함된다는 점을 함께 알려 줍니다. Anthropic 공식 오류 문서에는 429 rate limit, 500 api error, 504 timeout, 529 overloaded 등의 오류 유형이 명시되어 있습니다. 다른 공급자를 연동할 때도 해당 공급자의 오류 코드를 기준으로 재시도 가능, 재시도 불가, 과부하 상태를 구분해야 합니다.

### 지수 백오프와 지터

지수 백오프는 실패 횟수가 늘어날수록 대기 시간을 늘리며, 최대 대기 시간이나 최대 재시도 횟수에 도달하면 멈춥니다. 지터(Jitter)는 대기 시간에 무작위 값을 더해, 모든 요청이 동시에 재시도하여 막 회복된 시스템을 다시 Rate Limiting에 걸리게 만드는 일을 방지합니다.

실용적인 공식은 다음과 같습니다.

```text
sleep = min(maxDelay, baseDelay * 2^retryCount) + random(0, jitter)
```

프로덕션에서는 다음 두 가지 하드 제약을 잊지 마세요.

- **최대 재시도 횟수**: 보통 2~3회면 충분하며, 무한 재시도는 금물입니다.
- **전체 마감 시간**: 사용자 요청에는 전체 SLA가 있습니다. 예를 들어 15초라면 시간이 되었을 때 실패 처리해야 하며, 재시도 때문에 1분까지 늘어지게 해서는 안 됩니다.

### 멱등 Key와 중복 제거 메커니즘

재시도가 있다면 반드시 멱등성을 논의해야 합니다.

멱등 Key는 비즈니스에서 생성할 수 있습니다. 예를 들면 다음과 같습니다.

```text
tenantId:userId:conversationId:messageId:attemptGroup
```

서버는 요청을 받으면 먼저 이 Key가 이미 존재하는지 조회합니다.

- 이미 성공했다면 이력 결과를 그대로 반환합니다.
- 생성 중이라면 같은 스트리밍 작업의 구독 주소를 반환합니다.
- 실패했고 재시도가 허용된다면 새 attempt를 만들되, 여전히 같은 비즈니스 메시지 아래에 연결합니다.
- 실패했고 재시도가 불가능하다면 실패 원인을 바로 반환합니다.

이렇게 하면 두 가지 함정을 피할 수 있습니다.

1. 사용자가 "다시 보내기"를 마구 눌러 백엔드가 모델 호출을 여러 개 만드는 경우.
2. 게이트웨이 타임아웃 후 자동으로 재시도했는데, 사실 첫 번째 요청이 이미 DB에 저장되어 있어서 두 번째가 중복 메시지를 또 쓰는 경우.

### 응답 중복 처리

재시도 후의 응답은 중복되거나, 충돌하거나, 일부가 겹칠 수 있습니다.

채팅 애플리케이션이라면 사용자 메시지 하나에 대한 여러 번의 모델 호출을 다음과 같이 구분하는 것이 좋습니다.

- `message_id`: 비즈니스 메시지 ID로, 사용자에게 보입니다.
- `attempt_id`: 모델 호출 시도 ID로, 시스템에 보입니다.
- `provider_request_id`: 공급자 요청 ID로, 문제 추적에 사용합니다.
- `stream_sequence`: 증분 조각의 일련번호로, 중복 제거와 재전송에 사용합니다.

DB에 저장할 때는 하나의 attempt만 `final`이 되도록 허용합니다. 나머지 attempt는 진단 기록으로 남겨 두고 사용자 컨텍스트에는 포함하지 않습니다. 이렇게 하면 문제를 추적할 수 있으면서도 다음 턴의 Prompt가 오염되지 않습니다.

## 왜 Rate Limiting이 필요하고, 어떻게 해야 할까?

많은 팀의 Rate Limiting 의식은 첫 번째 429를 받은 순간부터 시작됩니다.

공급자로부터 429를 받고 나서야 Rate Limiting을 시작한다는 것은 시스템에 자체적인 용량 관리가 없다는 뜻입니다. 429는 외부 보호 신호일 뿐이며, 애플리케이션 측의 예산, 대기열, 동시성 제어를 대신할 수 없습니다.

### Rate Limiting의 4계층 아키텍처

| 계층       | 제한 대상                    | 핵심 목적                          | 일반적인 전략                              |
| ---------- | ---------------------------- | ---------------------------------- | ------------------------------------------ |
| 사용자 수준 | 개별 사용자 또는 계정       | 남용, 오조작, 스크립트의 API 도배 방지 | 분당 요청 수, 일일 Token 상한          |
| 테넌트 수준 | 기업, 팀, 프로젝트          | 요금제 비용과 공정성 통제          | 월간 쿼터, 동시성 상한, 우선순위 큐        |
| 모델 수준  | 특정 모델 또는 모델 계열     | 인기 모델이 포화되는 것 방지       | 모델 단위 토큰 버킷, 대체 모델로 서비스 저하(Fallback) |
| 공급자 수준 | OpenAI, Anthropic, Gemini 등 | 외부 의존성과 API Key 보호         | 전역 RPM, TPM, 동시성, Circuit Breaker     |

```mermaid
flowchart TB
    subgraph User["사용자 계층"]
        U1["개별 사용자/계정"]:::client
        U2["분당 요청 수"]:::info
        U3["일일 Token 상한"]:::info
    end

    subgraph Tenant["테넌트 계층"]
        T1["기업/팀/프로젝트"]:::business
        T2["월간 쿼터"]:::info
        T3["동시성 상한"]:::info
    end

    subgraph Model["모델 계층"]
        M1["지정 모델/모델 계열"]:::gateway
        M2["토큰 버킷"]:::info
        M3["대체 모델로 Fallback"]:::info
    end

    subgraph Provider["공급자 계층"]
        P1["OpenAI/Anthropic\n/Gemini"]:::external
        P2["전역 RPM/TPM"]:::info
        P3["Circuit Breaker"]:::info
    end

    User --> Tenant --> Model --> Provider

    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef business fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef gateway fill:#7B68EE,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef external fill:#607D8B,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef success fill:#4CA497,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef info fill:#95A5A6,color:#FFFFFF,stroke:none,rx:10,ry:10

    style User fill:#F5F7FA,stroke:#005D7B,stroke-width:2px,rx:10,ry:10
    style Tenant fill:#F5F7FA,stroke:#005D7B,stroke-width:2px,rx:10,ry:10
    style Model fill:#F5F7FA,stroke:#005D7B,stroke-width:2px,rx:10,ry:10
    style Provider fill:#F5F7FA,stroke:#005D7B,stroke-width:2px,rx:10,ry:10

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

Gemini 공식 Rate Limiting 문서는 제한 차원을 RPM, 입력 TPM, RPD로 나누고, 제한이 개별 API Key가 아니라 프로젝트 단위로 적용된다고 설명합니다. OpenAI 공식 문서도 요청 수, Token 수, 남은 한도 등을 보여 주는 rate limit header를 제공합니다. 구체적인 수치와 모델 간 관계는 매우 빠르게 바뀌므로, 프로덕션 시스템에서는 문서에 적힌 정적인 숫자를 하드코딩하지 말고 콘솔, 응답 헤더 또는 설정 센터에서 동적으로 관리해야 합니다.

### Token 예산이 요청 수보다 중요한 이유

전통적인 API Rate Limiting은 보통 QPS를 기준으로 합니다. LLM API에서는 QPS만으로는 부족합니다.

두 요청의 비용은 크게 다를 수 있습니다.

- 요청 A: 입력 500 Token, 출력 100 Token.
- 요청 B: 입력 80K Token, 출력 8K Token.

둘 다 1회 요청이지만, 모델 추론, 공급자 쿼터, 청구서에 주는 부담은 완전히 다른 규모입니다.

따라서 Rate Limiting은 최소한 다음을 함께 봐야 합니다.

- **RPM**: 분당 요청 수.
- **TPM**: 분당 Token 수.
- **동시 실행 수**: 생성 중인 요청의 수.
- **컨텍스트 크기**: 단일 요청의 입력 Token.
- **최대 출력**: `max_tokens` 또는 유사한 파라미터.
- **일/월 예산**: 테넌트나 사용자의 총비용.

요청은 먼저 예산을 차감한 다음 공급자에게 보내야 합니다.

요청이 게이트웨이에 들어오면 먼저 `input_tokens + reserved_output_tokens`를 추정하고, 사용자, 테넌트, 모델, 공급자 버킷에서 차감을 시도합니다. 차감할 수 없다면 공급자에게 보내지 말고 바로 대기열에 넣거나, 서비스 저하(Fallback)하거나, 거부합니다.

### 일반적인 Rate Limiting 전략 비교

| 전략          | 적합한 시나리오                | 장점                                 | 단점                                  |
| ------------- | ------------------------------ | ------------------------------------ | ------------------------------------- |
| 고정 윈도우   | 단순한 백그라운드 작업, 관리 인터페이스 | 구현이 단순하고 집계가 쉬움  | 윈도우 경계에서 트래픽이 급증하기 쉬움 |
| 슬라이딩 윈도우 | 사용자 수준 요청 제한        | 경계가 더 부드러움                   | 구현과 저장 비용이 더 높음            |
| 토큰 버킷     | 모델 호출, Token 예산          | 일정 수준의 버스트를 허용, 엔지니어링에서 자주 사용 | 파라미터 튜닝이 필요     |
| 리키 버킷     | 엄격하게 평탄한 트래픽 유출    | 출력이 안정적이어서 공급자 보호에 적합 | 버스트 경험이 나쁨                  |
| 동시성 세마포어 | 스트리밍 생성, 긴 작업       | 동시에 점유하는 연결 수를 제한 가능  | 개별 요청의 Token 비용은 통제하지 못함 |
| 우선순위 큐   | 멀티 테넌트, 멀티 요금제       | 우선순위가 높은 요청을 보호          | 기아(Starvation)와 타임아웃을 처리해야 함 |

프로덕션 시스템은 보통 이런 전략을 조합해 사용합니다.

- 사용자 수준: 슬라이딩 윈도우 + 일일 Token 상한.
- 테넌트 수준: 토큰 버킷 + 월간 예산
- 모델 수준: 토큰 버킷 + 동시성 세마포어
- 공급자 수준: 전역 토큰 버킷 + Circuit Breaker
- 스트리밍 요청: 동시성 세마포어 + 총 시간 제한

Rate Limiting 알고리즘에 대한 자세한 설명은 이 글을 참고하세요: [서비스 Rate Limiting 상세 설명(중국어 글)](https://javaguide.cn/high-availability/limit-request.html).

### 429를 받으면 어떻게 처리해야 할까

HTTP 429는 요청이 너무 많다는 뜻입니다. 백엔드에서 429를 처리할 때는 다음 순서를 권장합니다.

1. **`Retry-After` 또는 공급자의 rate limit header를 읽습니다**: 명확한 복구 시간이 있으면 그것을 따릅니다.
2. **Rate Limiting 차원을 표시합니다**: 요청 수가 가득 찬 것인지, Token이 가득 찬 것인지, 일일 쿼터가 소진된 것인지 구분합니다.
3. **짧은 요청은 대기열에 넣을 수 있습니다**: 예를 들어 백그라운드 요약 작업은 지연 큐에 넣을 수 있습니다.
4. **사용자 상호작용 요청은 재시도를 줄입니다**: 사용자가 기다릴 수 없다면 잠시 후 다시 시도하라고 안내하거나 경량 모델로 전환합니다.
5. **공급자가 연속으로 429를 반환하면 Circuit Breaker를 적용합니다**: 모든 요청이 계속 벽에 부딪히게 두지 마세요.

대표적인 서비스 저하(Fallback) 경로는 다음과 같습니다.

```text
우선 모델 사용 가능 -> 정상 호출
우선 모델 429 -> 동급 대체 모델로 전환
대체 모델도 Rate Limiting -> 경량 모델로 전환하고 출력 단축
그래도 불가 -> 대기열에 넣거나 "현재 요청이 많습니다" 반환
```

여기서 피해야 할 오해가 하나 있습니다. 서비스 저하(Fallback)는 몰래 품질을 낮추는 것이 아닙니다. 경량 모델이 답변 품질에 영향을 준다면 비즈니스 계층에서 명확히 표시해야 합니다. 예를 들어 "현재 빠른 모드입니다. 복잡한 질문은 잠시 후 다시 시도하시기 바랍니다"처럼 말입니다.

## 왜 구조화된 응답이 필요할까?

많은 서비스가 처음에는 Prompt를 이렇게 작성합니다.

```text
사용자 질문을 분석하고 JSON을 출력하세요. 필드는 intent, confidence, answer를 포함합니다.
```

그리고 백엔드에서 바로 `JSON.parse()`를 합니다.

이는 Demo 단계에서는 흔하지만, 프로덕션 환경에서는 다양한 엣지 케이스를 만나게 됩니다.

- 모델이 JSON 앞에 "네, 아래가 결과입니다" 같은 문장을 붙인다.
- 필드가 누락된다.
- enum 값을 제멋대로 쓴다.
- 숫자를 문자열로 반환한다.
- 스트리밍 응답에서 객체의 절반만 받는다.
- 안전 응답 거부 시 애초에 비즈니스 Schema가 아니다.

구조화된 응답이 해결하려는 것은 프로그램이 모델 출력을 안정적으로 소비할 수 있는가이며, 결과가 JSON처럼 보이는가만이 아닙니다.

### JSON Mode, JSON Schema, Structured Output의 차이

| 방식                        | 제약 강도 | 엔지니어링 가치                          | 위험                                     |
| --------------------------- | --------- | ---------------------------------------- | ---------------------------------------- |
| 일반 자연어                 | 거의 없음 | 표시용 답변에 적합                       | 프로그램 파싱에는 부적합                 |
| Prompt로 JSON 요구          | 약함      | 단순하고 모델 간 호환                    | 설명 텍스트가 섞이거나 필드가 빠지기 쉬움 |
| JSON Mode                   | 중간      | 보통 JSON 문법은 보장                    | 비즈니스 필드 Schema와 일치한다는 보장은 없음 |
| JSON Schema                 | 강함      | 필드, 타입, 필수 여부, enum을 명확히 정의 | 공급자마다 지원하는 부분 집합이 다름    |
| Structured Outputs          | 더 강함   | 공급자가 디코딩 또는 SDK 계층에서 제약을 강화 | 모델, SDK, Schema 부분 집합의 제한을 받음 |
| Function Calling / Tool Use | 동작 지향 | 모델이 도구와 파라미터를 선택하게 하는 데 적합 | 최종 자연어 답변을 대체하는 만능 수단은 아님 |

![JSON Mode는 문법을 보장하고, JSON Schema는 계약을 정의하며, Structured Outputs는 생성 단계에서 계약을 적용합니다](https://oss.javaguide.cn/github/javaguide/ai/llm/structured-output-function-calling-three-layer-constraint.webp)

OpenAI 공식 Structured Outputs 문서는 출력이 개발자가 제공한 JSON Schema를 따르도록 할 수 있다고 강조하며 `strict` 관련 설정을 제공합니다. Gemini 공식 문서는 structured output이 `response_format`과 JSON Schema를 사용하며 JSON Schema의 부분 집합만 지원한다고 설명합니다. Anthropic 공식 문서도 Structured Outputs와 Strict tool use를 제공하는데, 두 기능이 해결하는 문제는 완전히 같지 않습니다. 구체적인 모델, 필드, Schema 부분 집합은 변화가 빠르므로 여전히 공식 문서의 최신 내용을 기준으로 하세요.

### 일반 JSON과 구조화된 출력의 엔지니어링 차이

일반 자연어 응답이 "사람이 사람에게 쓴 설명"이라면, 구조화된 응답은 "서비스가 서비스에게 쓴 인터페이스"와 같습니다.

의도 인식 시나리오를 예로 들어 보겠습니다.

```json
{
  "intent": "refund_request",
  "confidence": 0.86,
  "entities": {
    "order_id": "202605080001",
    "reason": "상품 파손"
  },
  "need_human_review": false
}
```

Schema가 있으면 백엔드는 다음을 할 수 있습니다.

- `intent`는 한정된 enum 값만 허용한다.
- `confidence`는 반드시 숫자여야 한다.
- `order_id`는 비어 있을 수 있지만 타입은 일관되어야 한다.
- `need_human_review`는 반드시 존재해야 한다.
- 파싱에 실패하면 수정 또는 수동 처리 흐름으로 넘길 수 있다.

Schema는 모델이 생성한 JSON을 검증 가능한 데이터 계약으로 바꿔 줍니다.

### 구조화된 출력이 실패한 뒤 어떻게 대비할까

구조화된 출력도 여전히 실패할 수 있습니다. 실패가 반드시 공급자의 기능 문제는 아니며, Schema가 너무 복잡하거나, 컨텍스트가 충돌하거나, 출력이 잘렸거나, 안전 정책에 의한 응답 거부일 수도 있습니다.

로컬에서 먼저 Jackson, JSON Schema, Bean Validation으로 문법, 필드, 타입을 검사한 다음, 실패 원인에 따라 처리 경로를 선택합니다.

- **형식 오류**: 원본 내용만으로 필드 값을 확정할 수 있다면 가벼운 수정을 시도할 수 있으며, 형식 조정으로 한정하고 비즈니스 내용을 다시 생성하지 않습니다. 근거가 없는 값은 수정으로 채워 넣어서는 안 됩니다.
- **출력 잘림**: 종료 사유와 생성 예산을 확인하고, 요청을 조정한 뒤 제한적으로 재시도합니다. 괄호를 채워 넣는 것을 누락된 내용을 복원한 것으로 취급해서는 안 됩니다.
- **Schema가 지나치게 복잡함**: 여러 개의 작은 객체로 나누거나, 먼저 분류한 뒤 필드를 추출할 수 있습니다. 단, 하위 시스템과 이미 약속된 대체 계약을 사용해야 합니다.
- **안전 응답 거부 또는 신뢰할 수 있게 복구할 수 없는 경우**: 실패를 기록하고 비즈니스 규칙에 따라 사람에게 넘기거나 규칙 기반으로 대비하며, 자동 형식 수정으로 진행하지 않습니다.

자동 수정과 재생성 모두 재시도 횟수와 전체 마감 시간의 제약을 받아야 합니다. 새로 얻은 결과도 다시 검증해야 하며, 대체 Schema를 사용했다면 그 계약에 따라 검증하고 하위 시스템이 해당 결과를 식별할 수 있게 해야 합니다.

```mermaid
flowchart TB
    Start([로컬 검증 실패]):::client
    Reason{실패 원인 판단}:::business
    Repair["형식 오류이고 필드 값에 근거 있음\n범위를 한정해 형식 수정"]:::business
    Retry["출력 잘림\n예산 또는 종료 조건 조정 후 재시도"]:::business
    Fallback["Schema가 지나치게 복잡함\n약속된 대체 계약으로 재생성"]:::business
    Validate["재검증\n문법, 필드, 타입, 해당 Schema"]:::info
    Check{검증 통과 여부?}:::business
    Success([검증을 통과한 결과 반환]):::success
    Fail([실패 기록\n비즈니스 규칙에 따라 대비 또는 수동 처리]):::danger

    Start --> Reason
    Reason -->|복구 가능한 형식 오류| Repair
    Reason -->|잘림, 재시도 허용| Retry
    Reason -->|대체 계약 지원| Fallback
    Reason -->|안전 응답 거부, 근거 부족 또는 예산 소진| Fail
    Repair --> Validate
    Retry --> Validate
    Fallback --> Validate
    Validate --> Check
    Check -->|통과| Success
    Check -->|실패| Fail

    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef business fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef success fill:#4CA497,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef danger fill:#C44545,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef info fill:#95A5A6,color:#FFFFFF,stroke:none,rx:10,ry:10
    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

수정 후에도 계약에 맞지 않는 결과는 파싱 계층에서 멈춰야 합니다. 원본 텍스트는 비즈니스 규칙에 따라 사용자에게 표시할 수 있지만, 검증이 끝난 파라미터로서 하위 시스템에 전달해서는 안 됩니다.

## Java 백엔드에서 LLM 호출을 어떻게 적용할까?

이 Java 의사 코드는 특정 SDK에 종속되지 않습니다. Token 예산, Rate Limiting, 재시도, 스트리밍 파싱, 멱등성, 관측을 모두 하나의 게이트웨이에 모아 처리합니다.

```java
public interface LLMClient {
    LLMResponse chat(LLMRequest request);

    void stream(LLMRequest request, StreamHandler handler);
}

public interface StreamHandler {
    void onStart(String messageId);

    void onDelta(String messageId, long sequence, String delta);

    void onComplete(String messageId, LLMUsage usage);

    void onError(String messageId, Throwable error);
}

public final class LLMGateway {
    private final LLMClient client;
    private final RateLimiter rateLimiter;
    private final IdempotencyStore idempotencyStore;
    private final TokenEstimator tokenEstimator;
    private final Observation observation;

    public LLMGateway(
            LLMClient client,
            RateLimiter rateLimiter,
            IdempotencyStore idempotencyStore,
            TokenEstimator tokenEstimator,
            Observation observation) {
        this.client = client;
        this.rateLimiter = rateLimiter;
        this.idempotencyStore = idempotencyStore;
        this.tokenEstimator = tokenEstimator;
        this.observation = observation;
    }

    public LLMResponse chatWithRetry(BusinessCommand command) {
        String idemKey = command.idempotencyKey();
        LLMRequest request = buildRequest(command);
        String requestFingerprint = command.requestFingerprint();
        IdempotencyClaim claim = idempotencyStore.claim(idemKey, requestFingerprint);

        if (claim.isCompleted()) {
            return claim.toResponse();
        }
        if (!claim.isOwner()) {
            throw new LLMException("Request with the same idempotency key is already running");
        }

        TokenBudget budget = tokenEstimator.estimate(request);
        try {
            rateLimiter.acquire(command.tenantId(), request.model(), budget);
        } catch (RuntimeException ex) {
            idempotencyStore.releaseClaim(idemKey, requestFingerprint);
            throw ex;
        }

        RetryPolicy retryPolicy = RetryPolicy.defaultPolicy();
        Throwable lastError = null;

        for (int attempt = 0; attempt <= retryPolicy.maxRetries(); attempt++) {
            String attemptId = idemKey + ":attempt:" + attempt;
            long startNanos = System.nanoTime();

            try {
                idempotencyStore.startAttempt(idemKey, requestFingerprint, attemptId);
                LLMResponse response = client.chat(request.withAttemptId(attemptId));

                ParsedAnswer parsed = parseAndValidate(response.content(), command.schema());
                idempotencyStore.markSuccess(idemKey, attemptId, response, parsed);
                observation.recordSuccess(request, response.usage(), startNanos, attempt);
                return response;
            } catch (LLMException ex) {
                lastError = ex;
                observation.recordFailure(request, ex, startNanos, attempt);

                if (!retryPolicy.canRetry(ex, attempt)) {
                    idempotencyStore.markFailed(idemKey, attemptId, ex);
                    throw ex;
                }

                sleep(retryPolicy.nextDelay(ex, attempt));
            }
        }

        throw new LLMException("LLM request failed after retries", lastError);
    }

    public void stream(BusinessCommand command, StreamHandler downstream) {
        String idemKey = command.idempotencyKey();
        LLMRequest request = buildRequest(command).enableStream();
        String messageId = command.messageId();
        String requestFingerprint = command.requestFingerprint();
        IdempotencyClaim claim = idempotencyStore.claim(idemKey, requestFingerprint);
        if (!claim.isOwner()) {
            downstream.onError(messageId,
                    new LLMException("Duplicate or conflicting idempotency key"));
            return;
        }

        TokenBudget budget = tokenEstimator.estimate(request);
        try {
            rateLimiter.acquire(command.tenantId(), request.model(), budget);
        } catch (RuntimeException ex) {
            idempotencyStore.releaseClaim(idemKey, requestFingerprint);
            downstream.onError(messageId, ex);
            return;
        }

        StreamBuffer buffer = new StreamBuffer(messageId);
        idempotencyStore.startAttempt(idemKey, requestFingerprint, messageId);

        client.stream(request, new StreamHandler() {
            @Override
            public void onStart(String ignored) {
                downstream.onStart(messageId);
            }

            @Override
            public void onDelta(String ignored, long sequence, String delta) {
                if (buffer.seen(sequence)) {
                    return;
                }
                buffer.append(sequence, delta);
                idempotencyStore.appendDelta(messageId, sequence, delta);
                downstream.onDelta(messageId, sequence, delta);
            }

            @Override
            public void onComplete(String ignored, LLMUsage usage) {
                String fullText = buffer.fullText();
                try {
                    ParsedAnswer parsed = parseAndValidate(fullText, command.schema());
                    idempotencyStore.markSuccess(idemKey, messageId, fullText, parsed, usage);
                } catch (Exception ex) {
                    idempotencyStore.markFailed(idemKey, messageId, ex);
                    downstream.onError(messageId, ex);
                    return;
                }
                downstream.onComplete(messageId, usage);
            }

            @Override
            public void onError(String ignored, Throwable error) {
                idempotencyStore.markInterrupted(idemKey, messageId, buffer.fullText(), error);
                downstream.onError(messageId, error);
            }
        });
    }

    private LLMRequest buildRequest(BusinessCommand command) {
        return LLMRequest.builder()
                .model(command.model())
                .systemPrompt(command.systemPrompt())
                .userPrompt(command.userPrompt())
                .context(command.context())
                .responseSchema(command.schema())
                .timeout(command.timeout())
                .metadata("tenantId", command.tenantId())
                .metadata("messageId", command.messageId())
                .build();
    }

    private ParsedAnswer parseAndValidate(String content, JsonSchema schema) {
        try {
            return ParsedAnswer.fromJson(content, schema);
        } catch (Exception ex) {
            throw new NonRetryableLLMException("Structured output validation failed", ex);
        }
    }

    private void sleep(Duration duration) {
        try {
            Thread.sleep(duration.toMillis());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new LLMException("Retry sleep interrupted", ex);
        }
    }
}
```

이 코드는 저장소 인터페이스와 동시성 제어 구현을 생략했습니다. `claim`은 Redis `SET NX`, DB 유니크 제약, 또는 조건부 원자적 업데이트로 구현해야 하며, "먼저 조회하고 나중에 쓰기" 방식으로 대체해서는 안 됩니다. 멱등 키는 요청 핑거프린트와도 묶어야 합니다. 같은 키가 다른 요청에 대응된다면 이력 결과가 아니라 충돌을 반환해야 합니다.

이 구현에서 비즈니스 진입점은 `LLMGateway`만 사용합니다. 전송 전에 먼저 Token을 추정하고 Rate Limiting 버킷에서 차감합니다. 재시도는 새로운 attempt를 만들지만 여전히 같은 비즈니스 메시지의 멱등 기록에 속합니다. 동기 응답은 바로 결과 처리로 넘어가고, 스트리밍 응답은 재연결 후 재전송 시 중복을 제거할 수 있도록 `sequence`도 기록해야 합니다. 구조화 파싱이 실패하면 실패 상태를 기록해야 하며, 검증을 통과하지 못한 데이터를 비즈니스 결과로 저장해서는 안 됩니다.

프로젝트에 적용할 때는 게이트웨이 설정에 API Key 풀, 공급자 라우팅, 모델 우선순위, 서비스 저하(Fallback) 전략도 연결해야 합니다. Prompt 버전 번호는 요청과 함께 기록하고, 응답 내용은 안전 심사를 거치며, 비용은 usage를 기준으로 계산합니다. traceId와 providerRequestId는 서로 연관 조회할 수 있어야 합니다.

스트리밍 경로에서는 두 방향을 검증해야 합니다. 취소 신호가 클라이언트에서 공급자 요청까지 전달되는가, 그리고 생성된 조각이 약속된 SSE 이벤트 경계에 맞춰 프런트엔드에 도착하는가입니다. 줄바꿈 처리는 프런트엔드와 일치해야 하고, 게이트웨이는 버퍼링을 꺼야 하며, 읽기 타임아웃은 생성 시간에 맞게 설정해야 합니다.

## 지표가 없으면 안정성도 없다

같은 "성공"이라도 첫 글자는 빨리 나왔지만 이후 생성이 느린 경우가 있고, 출력 전에 오래 기다린 경우도 있습니다. 성공 표시 하나로는 둘을 구분할 수 없으므로, 첫 글자 시간, 완료 시간, 호출 중 발생한 오류와 사용량을 각각 기록해야 합니다.

| 지표                | 의미                    | 용도                                          |
| ------------------- | ----------------------- | --------------------------------------------- |
| TTFT                | 첫 Token 반환 시간      | 대기열, 과도한 컨텍스트 길이, 공급자 불안정 판단 |
| E2E Latency         | 종단 간 완료 시간       | 사용자 경험과 SLA 판단                        |
| Input Tokens        | 입력 Token              | 비용 분석, 컨텍스트 비대화 원인 조사          |
| Output Tokens       | 출력 Token              | 비용 분석, 비정상적으로 긴 답변 원인 조사     |
| Retry Count         | 재시도 횟수             | 공급자 불안정 또는 과도한 전략 식별           |
| 429 Rate            | Rate Limiting 비율      | 쿼터와 Rate Limiting 버킷이 적절한지 판단     |
| Parse Failure Rate  | 구조화 파싱 실패율      | Schema, Prompt, 모델 적합성 문제 판단         |
| Cancel Rate         | 사용자 취소 비율        | 응답이 너무 느리거나 생성이 너무 긴지 판단    |
| Provider Error Rate | 공급자 오류율           | 라우팅, 서비스 저하(Fallback), Circuit Breaker의 근거 |

로그에는 다음 필드를 포함하는 것이 좋습니다.

```text
trace_id
tenant_id
user_id
conversation_id
message_id
attempt_id
model
provider
prompt_version
input_tokens
output_tokens
ttft_ms
latency_ms
retry_count
finish_reason
error_type
provider_request_id
```

사용자가 "방금 AI가 응답하지 않았어요"라고 문의하면, 먼저 비즈니스 메시지로 각 attempt를 찾고 providerRequestId를 따라 공급자 요청을 조회할 수 있습니다. TTFT와 마지막 이벤트를 보면 "처음부터 출력이 시작되지 않은 경우"와 "출력 도중 연결이 끊긴 경우"를 구분하는 데 도움이 됩니다.

## 면접 질문

### 1. LLM API 호출의 전체 경로는 무엇인가

요청의 흐름을 따라 답할 수 있습니다. 비즈니스 진입점에서 사용자, 테넌트, 권한, 파라미터를 검증하고, 컨텍스트 계층에서 System Prompt, 이력 메시지, RAG 근거, 도구 정의, 출력 Schema를 조립한 다음, 게이트웨이가 Token 예산에 따라 라우팅, Rate Limiting, 타임아웃, 재시도를 수행합니다.

공급자가 응답을 반환한 뒤에도 작업은 끝나지 않습니다. 동기 결과나 스트리밍 증분은 파싱해야 하고, 구조화된 출력은 검증해야 하며, 답변, 상태, usage는 기록으로 되돌려 써야 합니다. TTFT, 총 소요 시간, 오류 코드, 재시도 횟수, Token 비용이 모두 이 비즈니스 요청 아래에 연결되어 있어야 최초 실패와 이후 attempt를 추적할 수 있습니다.

### 2. Streaming은 왜 사용자 경험을 개선할 수 있는가

Streaming은 모델이 생성하면서 바로 반환하게 하므로 사용자가 첫 번째 Token을 더 일찍 볼 수 있고, 따라서 TTFT가 줄어듭니다. 총 생성 시간이 짧아지는 것은 보장하지 않으며, Token 비용이 저절로 줄어드는 것도 아닙니다. 백엔드는 취소, 타임아웃, 연결 끊김, 재연결, 미완성 JSON, 증분 DB 저장을 추가로 처리해야 합니다.

### 3. SSE와 WebSocket은 어떻게 선택하는가

서버가 브라우저에 모델 텍스트만 밀어 주는 것이라면 SSE가 더 단순하고 단방향 증분 출력에 자연스럽게 맞습니다. 적용할 때는 **`text/event-stream`이 줄바꿈과 이벤트 경계에 민감하다**는 점, 그리고 리버스 프록시의 버퍼링이 "스트리밍"을 "배치"로 바꿔 버릴 수 있다는 점을 잊지 마세요. 클라이언트도 서버로 데이터를 자주 보내야 한다면, 예를 들어 음성 스트림, 실시간 제어, 다중 사용자 협업, 끼어들기 중단 같은 경우에는 WebSocket이 더 적합합니다. HTTP chunked는 더 낮은 계층의 전송 메커니즘에 가까우며, 비즈니스 계층에서 메시지 경계와 이벤트 유형을 직접 정의해야 합니다.

### 4. 어떤 LLM API 오류는 재시도할 수 있는가

네트워크 순간 단절, 연결 리셋, 일부 5xx, 504, 공급자 과부하는 보통 제한적으로 재시도할 수 있습니다. 429는 `Retry-After`, Rate Limiting 헤더, 대기열, 서비스 저하(Fallback)와 함께 처리해야 합니다. 400 파라미터 오류, 401/403 인증 오류, 콘텐츠 안전 정책에 의한 응답 거부는 보통 재시도할 수 없습니다. 구조화 파싱 실패는 1~2회 형식 수정을 시도할 수 있지만 무한 재시도는 하지 않아야 합니다.

### 5. 어떤 LLM 호출에 멱등성 처리가 필요한가

순수 텍스트 생성이라면 비즈니스 멱등성이 반드시 필요하지는 않지만, 재시도는 여전히 중복 비용과 여러 개의 후보 결과를 만들 수 있습니다. DB 저장, 과금, 알림 발송, 도구의 쓰기 작업이 관련된다면 같은 비즈니스 요청이 여러 번 실행되지 않도록 반드시 막아야 합니다. 비즈니스 메시지 ID로 멱등 Key를 만들고 요청 핑거프린트와 묶을 수 있으며, 여러 번의 모델 호출 attempt는 같은 비즈니스 메시지 아래에 연결하고 하나의 attempt만 최종 결과가 되도록 허용합니다.

### 6. Rate Limiting은 왜 QPS만으로 하면 안 되는가

LLM API의 비용과 부하는 주로 Token이 결정하기 때문입니다. 500 Token 요청과 80K Token 요청은 둘 다 1회 요청이지만 자원 소모 차이가 매우 큽니다. 프로덕션의 Rate Limiting은 RPM, TPM, 동시 실행 수, 컨텍스트 크기, 최대 출력, 테넌트 예산을 함께 봐야 합니다.

### 7. JSON Mode와 Structured Outputs는 어떻게 다른가

JSON Mode는 "출력이 유효한 JSON인가"에 더 초점을 두며, 반드시 비즈니스 Schema에 맞는 것은 아닙니다. Structured Outputs 또는 JSON Schema는 제약이 더 강해서 필드, 타입, 필수 항목, enum 같은 구조를 요구할 수 있습니다. Function Calling 또는 Tool Use는 모델이 도구 호출 파라미터를 만들어 내게 하는 데 더 적합합니다. 공급자마다 지원하는 Schema 부분 집합이 다르므로, 적용 전에 공식 문서를 확인하고 호환 계층을 작성해야 합니다.

### 8. 스트리밍 구조화 응답은 어떻게 처리하는가

delta 하나에 필드의 절반만 들어 있을 수 있으며, 이때 바로 `JSON.parse()`를 하면 실패합니다. 증분 단계에서는 먼저 텍스트를 표시하거나 조각을 저장하고, 정상 종료 이벤트를 받은 뒤에 완전한 객체를 조립해 Schema 검증을 수행합니다. 공급자가 구조화된 스트리밍 이벤트나 SDK accumulator를 제공한다면 공식 누적기를 사용할 수 있고, 그렇지 않다면 buffer, sequence, 종료 상태를 직접 관리해야 합니다.

## 출시 전 점검

출시 게이트는 최소한 네 가지 실패 경로를 다뤄야 합니다. 클라이언트 취소가 공급자까지 전달되는가, 재시도 가능한 오류가 전체 마감 시간과 원자적 멱등 기록의 제약을 받는가, RPM, TPM, 동시성, 테넌트 예산이 동시에 적용되는가, 구조화된 출력의 파싱이 실패한 뒤 명확한 실패 상태로 진입하는가입니다.

관측 기록은 `messageId`, `attemptId`, `providerRequestId`를 하나로 엮을 수 있어야 하며, TTFT, 총 소요 시간, usage, 종료 사유, 파싱 결과를 저장해야 합니다. 이 중 하나라도 빠지면 연결 끊김, 중복 실행, 청구 이상을 재현하기 어려워집니다.

## 참고 자료


- [OpenAI Streaming API responses](https://developers.openai.com/api/docs/guides/streaming-responses)
- [OpenAI Structured model outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [OpenAI Rate limits](https://developers.openai.com/api/docs/guides/rate-limits)
- [Anthropic Streaming Messages](https://platform.claude.com/docs/en/build-with-claude/streaming)
- [Anthropic Errors](https://platform.claude.com/docs/en/api/errors)
- [Anthropic Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Gemini Structured outputs](https://ai.google.dev/gemini-api/docs/structured-output)
- [Gemini Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- [MDN Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [MDN EventSource](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)
- [Spring `ServerSentEvent` Javadoc](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/http/codec/ServerSentEvent.html)
- [MDN 429 Too Many Requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429)
- [MDN Transfer-Encoding](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Transfer-Encoding)
