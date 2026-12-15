---
title: Web 실시간 메시지 푸시 상세 설명
description: 메시지 푸시는 보통 웹사이트 운영 담당자 등이 어떤 도구를 이용해 사용자의 현재 웹 페이지나 모바일 기기 앱에 능동적으로 메시지를 보내는 것을 말합니다.
category: 시스템 설계
icon: "mdi:message-text-outline"
head:
  - - meta
    - name: keywords
      content: Web 메시지 푸시,실시간 메시지,WebSocket,SSE,롱 폴링,숏 폴링,MQTT,실시간 통신 방식
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/web-real-time-message-push.md

> 원문 주소: <https://juejin.cn/post/7122014462181113887>. JavaGuide가 이 글을 보완하고 정리했습니다.

제 친구가 작은 사이트를 하나 만들었는데, 이제 사이트 내 쪽지(알림) Web 메시지 푸시 기능을 구현해야 합니다. 바로 아래 그림의 작은 빨간 점, 아주 흔히 쓰는 기능입니다.

![사이트 내 쪽지 Web 메시지 푸시](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192380.png)

그런데 친구는 아직 어떤 방식으로 만들지 정하지 못했습니다. 그래서 제가 몇 가지 방안을 정리해 주고 간단히 구현도 해 보았습니다.

## 메시지 푸시란?

푸시가 쓰이는 시나리오는 꽤 많습니다. 예를 들어 누군가 제 공식 계정(위챗 공식 계정)을 팔로우하면 저는 푸시 메시지를 받게 되고, 이를 통해 앱을 열어 보도록 유도합니다.

메시지 푸시는 보통 웹사이트 운영 담당자 등이 어떤 도구를 이용해 사용자의 현재 웹 페이지나 모바일 기기 앱에 능동적으로 메시지를 보내는 것을 말합니다.

메시지 푸시는 다시 Web 푸시와 모바일 푸시로 나뉩니다.

모바일 메시지 푸시 예시:

![모바일 메시지 푸시 예시](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/IKleJ9auR1Ojdicyr0bH.png)

Web 메시지 푸시 예시:

![Web 메시지 푸시 예시](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/image-20220819100512941.png)

구체적인 구현에 들어가기 전에 앞의 요구 사항을 다시 분석해 보면, 기능은 사실 매우 단순합니다. 어떤 이벤트(리소스를 능동적으로 공유했거나, 백오피스에서 메시지를 능동적으로 푸시했거나)가 발생하면 Web 페이지의 알림 빨간 점이 실시간으로 `+1` 되기만 하면 됩니다.

보통 서버 쪽에는 여러 개의 메시지 푸시 테이블이 있어서, 사용자가 서로 다른 이벤트를 발생시킬 때 푸시되는 다양한 유형의 메시지를 기록하고, 프런트엔드는 사용자의 읽지 않은 모든 메시지 수를 능동적으로 조회(pull)하거나 수동적으로 수신(push)합니다.

![메시지 푸시 테이블](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192384.png)

메시지 푸시는 결국 푸시(push)와 풀(pull) 두 가지 형태뿐이며, 아래에서 하나씩 살펴보겠습니다.

## 메시지 푸시의 일반적인 방안

![Web 실시간 메시지 푸시 방안 개요](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/web-real-time-message-push-overview.webp)

### 숏 폴링

**폴링(polling)**은 메시지 푸시를 구현하는 방안 중 가장 단순한 방법일 것입니다. 여기서는 폴링을 잠시 숏 폴링과 롱 폴링으로 나누겠습니다.

숏 폴링은 이해하기 쉽습니다. 정해진 시간 간격마다 브라우저가 서버에 HTTP 요청을 보내고, 서버가 읽지 않은 메시지 데이터를 실시간으로 클라이언트에 반환하면 브라우저가 이를 렌더링해 보여 줍니다.

간단한 JS 타이머 하나로 해결할 수 있습니다. 1초마다 읽지 않은 메시지 수 API를 요청하고, 반환된 데이터를 표시하면 됩니다.

```typescript
setInterval(() => {
  // 메서드 요청
  messageCount().then((res) => {
    if (res.code === 200) {
      this.messageCount = res.data;
    }
  });
}, 1000);
```

효과는 괜찮습니다. 숏 폴링은 구현이 단순한 것이 사실이지만 단점도 분명합니다. 푸시할 데이터는 자주 바뀌지 않는데도 백엔드에 새 메시지가 생겼는지와 상관없이 클라이언트가 계속 요청하므로, 서버에 큰 부담을 주고 대역폭과 서버 리소스를 낭비하게 됩니다.

### 롱 폴링

롱 폴링은 위의 숏 폴링을 개선한 버전으로, 서버 리소스 낭비를 최대한 줄이면서도 메시지의 상대적인 실시간성을 보장합니다. 롱 폴링은 미들웨어에서 널리 쓰이며, 예를 들어 Nacos와 Apollo 설정 센터, 메시지 큐인 Kafka와 RocketMQ에서도 롱 폴링을 사용합니다.

[Nacos 설정 센터의 상호작용 모델은 push일까 pull일까?](https://mp.weixin.qq.com/s/94ftESkDoZI9gAGflLiGwg) (중국어 글)에서 Nacos 롱 폴링의 구현 원리를 자세히 소개했으니, 관심 있는 분은 읽어 보세요.

롱 폴링의 원리는 사실 폴링과 비슷해서 둘 다 폴링 방식을 씁니다. 다만 서버의 데이터가 변경되지 않았다면 요청을 계속 hold해 두었다가, 서버 데이터가 변경되거나 일정 시간이 지나 타임아웃되면 그때 응답을 반환합니다. 응답이 반환되면 클라이언트는 곧바로 다음 롱 폴링을 다시 시작합니다.

이번에는 Apollo 설정 센터가 롱 폴링을 구현한 방식으로, `DeferredResult`라는 클래스를 사용했습니다. 이 클래스는 Servlet 3.0 이후 Spring이 감싸서 제공하는 비동기 요청 메커니즘으로, 뜻 그대로 지연된 결과(deferred result)입니다.

![롱 폴링 개념도](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192386.png)

`DeferredResult`를 사용하면 컨테이너가 현재 요청을 처리하던 Servlet 스레드를 먼저 해제하고, 나중에 애플리케이션이 선택한 임의의 스레드, 메시지 콜백, 또는 다른 이벤트 소스에서 `setResult()`를 호출해 응답 처리를 재개할 수 있습니다. `DeferredResult` 자체가 워커 스레드를 자동으로 시작하지는 않으며, 실제 비즈니스가 어느 스레드에서 실행될지는 애플리케이션이 결정합니다.

이제 롱 폴링으로 메시지 푸시를 구현해 보겠습니다.

하나의 ID를 여러 롱 폴링 요청이 감시할 수 있으므로, 롱 폴링을 저장하는 데 Guava 패키지가 제공하는 `Multimap` 구조를 사용했습니다. 하나의 key에 여러 value를 대응시킬 수 있습니다. key의 변경이 감지되면 대응하는 모든 롱 폴링이 응답합니다. 프런트엔드는 새 버전 번호를 받으면 읽지 않은 메시지 수 API를 능동적으로 조회해 페이지 데이터를 업데이트합니다.

```java
@Controller
@RequestMapping("/polling")
public class PollingController {

    // 특정 Id를 감시하는 롱 폴링 컬렉션 저장
    // 스레드 동기화 구조
    private static final Multimap<String, DeferredResult<String>> watchRequests =
            Multimaps.synchronizedMultimap(HashMultimap.create());
    // 시연용 인메모리 버전 번호; 운영 환경에서는 보통 비즈니스 데이터 자체의 영속화된 버전을 사용해야 합니다
    private static final Map<String, Long> versions = new HashMap<>();

    /**
     * 감시 설정
     */
    @GetMapping(path = "watch/{id}")
    @ResponseBody
    public DeferredResult<String> watch(@PathVariable String id,
                                        @RequestParam(defaultValue = "0") long version) {
        // 지연 객체에 타임아웃 시간 설정
        DeferredResult<String> deferredResult = new DeferredResult<>(TIME_OUT, "timeout");
        // 비동기 요청이 완료되면 key를 제거하여 메모리 누수 방지
        deferredResult.onCompletion(() -> {
            watchRequests.remove(id, deferredResult);
        });
        // 버전 비교와 감시 등록은 같은 임계 구역에서 처리해야 하며, 그 사이에 발행이 일어나 알림을 놓치는 것을 방지
        synchronized (watchRequests) {
            long currentVersion = versions.getOrDefault(id, 0L);
            if (currentVersion != version) {
                deferredResult.setResult(Long.toString(currentVersion));
            } else {
                watchRequests.put(id, deferredResult);
            }
        }
        return deferredResult;
    }

    /**
     * 데이터 변경
     */
    @PostMapping(path = "publish/{id}")
    @ResponseBody
    public String publish(@PathVariable String id) {
        // 같은 동기화 블록 안에서 먼저 버전을 갱신한 뒤, 감시 목록을 제거하면서 스냅샷으로 복사
        Collection<DeferredResult<String>> deferredResults;
        long currentVersion;
        synchronized (watchRequests) {
            currentVersion = versions.merge(id, 1L, Long::sum);
            deferredResults = new ArrayList<>(watchRequests.removeAll(id));
        }
        for (DeferredResult<String> deferredResult : deferredResults) {
            deferredResult.setResult(Long.toString(currentVersion));
        }
        return "success";
    }
}
```

여기서는 `DeferredResult`의 타임아웃 결과로 약속된 `"timeout"`을 반환하고, 프런트엔드는 이를 받으면 기존 버전 번호를 가지고 즉시 다음 롱 폴링을 시작합니다. 새 버전 번호를 받으면 프런트엔드는 먼저 최신 비즈니스 데이터를 조회한 뒤, 그 버전 번호를 다음 감시에 사용합니다. 버전 비교, 감시 등록, 발행 시 버전 증가가 모두 같은 임계 구역 안에서 이루어지므로, 두 요청이 교체되는 사이에 업데이트가 일어나더라도 다음 감시가 즉시 버전 변화를 발견합니다. 예제의 인메모리 버전은 프로세스가 재시작되면 사라지므로, 운영 환경에서는 데이터베이스 버전이나 메시지 오프셋 같은 영속화된 식별자를 우선 사용하고 정리 전략도 설계해야 합니다.

HTTP 304를 일반적인 "요청 타임아웃" 상태로 사용하지 마세요. 304는 조건부 요청에서 캐시된 표현이 여전히 수정되지 않았음을 나타내는 전용 상태이며 응답 본문을 포함할 수 없습니다. 실제 프로젝트에서는 204 같은 무내용 응답을 약속해 쓸 수도 있으며, 핵심은 서버와 클라이언트가 타임아웃 의미를 일관되게 유지하는 것입니다.

테스트해 보겠습니다. 먼저 페이지가 알고 있는 버전을 가지고 롱 폴링 요청 `/polling/watch/10086?version=0`을 보내 메시지 변경을 감시하면 요청이 보류(hang)됩니다. 이어서 수동으로 데이터를 변경하는 `/polling/publish/10086`을 호출하면 롱 폴링이 새 버전을 반환합니다. 프런트엔드는 최신 데이터를 조회한 뒤 새 버전을 가지고 다음 요청을 보내며, 이를 계속 반복합니다.

롱 폴링은 숏 폴링보다 성능이 많이 향상되었지만 여전히 꽤 많은 요청이 발생하며, 이것이 조금 아쉬운 점입니다.

### iframe 스트림

iframe 스트림은 페이지에 숨겨진 `<iframe>` 태그를 삽입하고 `src`에서 메시지 수 API를 요청해서 서버와 클라이언트 사이에 긴 연결을 만들고, 서버가 `iframe`으로 데이터를 계속 전송하는 방식입니다.

전송되는 데이터는 보통 HTML이거나 내장된 JavaScript 스크립트이며, 이를 통해 페이지를 실시간으로 갱신하는 효과를 냅니다.

![iframe 스트림 개념도](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192388.png)

이 방식은 구현이 간단해서 프런트엔드는 `<iframe>` 태그 하나로 끝납니다.

```html
<iframe src="/iframe/message" style="display:none"></iframe>
```

서버는 응답을 유지하면서 새 데이터가 있을 때 쓰고 버퍼를 제때 flush해야 합니다. Servlet 요청 스레드에서 대기, 인터럽트, 예외 처리가 없는 `while (true)` 루프로 응답을 계속 쓰면 안 됩니다. CPU를 헛돌며 소모하고, 컨테이너 스레드를 오래 점유하며, 클라이언트가 연결을 끊었을 때 정상적으로 정리되지도 않습니다. 오래된 iframe 스트림을 꼭 유지보수해야 한다면 컨테이너의 비동기 I/O와 이벤트 기반 쓰기 모델을 사용해야 하고, 신규 시스템은 보통 SSE나 WebSocket을 바로 선택합니다.

iframe 스트림은 서버 오버헤드가 크고, IE나 Chrome 같은 브라우저가 계속 loading 상태로 있어서 아이콘이 끊임없이 돌아가므로 결벽증이 있는 사람에게는 고문 같은 방식입니다.

![iframe 스트림 효과](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192389.png)

iframe 스트림은 매우 불친절하므로 강력히 비추천합니다.

### SSE (추천)

많은 분이 모르시겠지만, 서버가 클라이언트에 메시지를 푸시하는 방법에는 `WebSocket`처럼 귀에 익은 메커니즘 외에 서버 발송 이벤트(Server-Sent Events), 줄여서 SSE라는 것도 있습니다. 이는 서버에서 클라이언트(브라우저)로의 단방향 메시지 푸시입니다.

스트리밍 대화는 SSE의 대표적인 활용 시나리오입니다. 서버는 이미 생성된 일부 내용을 이벤트 스트림에 계속 써 줄 수 있어서, 사용자는 모든 계산이 끝날 때까지 기다리지 않고 결과를 볼 수 있습니다.

![ChatGPT는 SSE로 대화를 구현합니다](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/chatgpt-sse.png)

SSE는 HTTP 기반입니다. 서버가 요청 없이 갑자기 연결을 만드는 것이 아니라, 클라이언트가 먼저 요청을 보내면 서버가 그 HTTP 응답을 유지하면서 이벤트를 계속 쓰는 방식입니다.

![SSE 그림 설명](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192390.png)

SSE는 서버와 클라이언트 사이에 단방향 채널을 엽니다. 서버가 응답하는 것은 일회성 데이터 패킷이 아니라 `text/event-stream` 타입의 데이터 스트림 정보이며, 데이터가 변경될 때 서버에서 클라이언트로 스트리밍 전송됩니다.

전체 구현 아이디어는 온라인 동영상 재생과 약간 비슷합니다. 동영상 스트림이 브라우저로 끊임없이 푸시되는 것처럼, 클라이언트가 (네트워크가 좋지 않아) 시간이 아주 오래 걸리는 다운로드를 한 번 하고 있다고 이해해도 됩니다.

![SSE 개념도](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192391.png)

SSE와 WebSocket은 역할이 비슷해서 둘 다 서버와 브라우저 사이의 통신을 만들어 서버가 클라이언트로 메시지를 푸시할 수 있게 하지만, 약간의 차이가 있습니다.

- SSE는 HTTP와 `text/event-stream`을 사용하므로 보통 기존 Web 서비스에 붙이기 더 쉽습니다. WebSocket은 서버나 컨테이너가 프로토콜 업그레이드와 WebSocket 프레임을 지원해야 합니다. 반드시 별도의 서버를 따로 배포해야 하는 것은 아닙니다.
- SSE는 단방향 통신으로 서버에서 클라이언트로만 통신할 수 있고, WebSocket은 전이중(full-duplex) 통신으로 양쪽이 동시에 보내고 받을 수 있습니다.
- SSE는 구현이 단순하고 개발 비용이 낮으며 다른 컴포넌트를 도입할 필요가 없습니다. WebSocket은 전송한 데이터를 추가로 파싱해야 해서 개발 진입 장벽이 조금 더 높습니다.
- SSE는 기본적으로 끊김 시 재연결을 지원하지만, WebSocket은 직접 구현해야 합니다.
- SSE는 텍스트 메시지만 전송할 수 있어서 바이너리 데이터는 인코딩해서 보내야 합니다. WebSocket은 기본적으로 바이너리 데이터 전송을 지원합니다.

![SSE와 WebSocket 비교](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/sse-vs-websocket-comparison.webp)

**SSE와 WebSocket 중 무엇을 선택해야 할까요?**

> 기술에는 좋고 나쁨이 없고, 더 적합한 것이 있을 뿐입니다.

SSE가 그다지 알려지지 않은 이유 중 하나는 WebSocket이 등장했기 때문입니다. WebSocket은 양방향 전이중 통신을 수행하는 더 풍부한 프로토콜을 제공합니다. 게임, 인스턴트 메시징, 양방향 준실시간 업데이트가 필요한 시나리오에서는 양방향 채널이 더 매력적입니다.

하지만 어떤 경우에는 클라이언트에서 데이터를 보낼 필요가 없고 서버 쪽 작업의 업데이트만 필요합니다. 예를 들어 사이트 내 쪽지, 읽지 않은 메시지 수, 상태 업데이트, 주식 시세, 모니터링 수치 같은 시나리오에서는 SSE가 구현의 난이도와 비용 면에서 모두 더 유리합니다. 게다가 SSE에는 WebSocket이 설계상 갖추지 못한 여러 기능이 있습니다. 예를 들어 자동 재연결, 이벤트 ID, 임의의 이벤트를 보낼 수 있는 능력입니다.

프런트엔드는 고유 ID를 담아 HTTP 요청을 한 번 보내 이벤트 스트림을 열고, 서버가 푸시하는 이벤트를 리슨하기만 하면 됩니다.

```javascript
<script>
    let source = null;
    let userId = 7777
    if (window.EventSource) {
        // 연결 생성
        source = new EventSource('http://localhost:7777/sse/sub/'+userId);
        setMessageInnerHTML("연결 사용자=" + userId);
        /**
         * 연결이 생성되면 open 이벤트가 발생합니다
         * 다른 작성 방식: source.onopen = function (event) {}
         */
        source.addEventListener('open', function (e) {
            setMessageInnerHTML("연결 생성...");
        }, false);
        /**
         * 클라이언트가 서버가 보낸 데이터를 수신
         * 다른 작성 방식: source.onmessage = function (event) {}
         */
        source.addEventListener('message', function (e) {
            setMessageInnerHTML(e.data);
        });
    } else {
        setMessageInnerHTML("사용 중인 브라우저가 SSE를 지원하지 않습니다");
    }
</script>
```

서버 쪽 구현은 더 간단합니다. `SseEmitter` 객체를 만들어 `sseEmitterMap`에 넣어 관리합니다.

```java
private static Map<String, SseEmitter> sseEmitterMap = new ConcurrentHashMap<>();

/**
 * 연결 생성
 */
public static SseEmitter connect(String userId) {
    try {
        // 0은 애플리케이션 계층 타임아웃을 설정하지 않는다는 뜻이며, "기본 30초"가 아닙니다
        SseEmitter sseEmitter = new SseEmitter(0L);
        // 콜백 등록
        sseEmitter.onCompletion(completionCallBack(userId));
        sseEmitter.onError(errorCallBack(userId));
        sseEmitter.onTimeout(timeoutCallBack(userId));
        sseEmitterMap.put(userId, sseEmitter);
        count.getAndIncrement();
        return sseEmitter;
    } catch (Exception e) {
        log.info("새 sse 연결 생성 중 예외 발생, 현재 사용자：{}", userId);
    }
    return null;
}

/**
 * 지정한 사용자에게 메시지 전송
 */
public static void sendMessage(String userId, String message) {

    if (sseEmitterMap.containsKey(userId)) {
        try {
            sseEmitterMap.get(userId).send(message);
        } catch (IOException e) {
            log.error("사용자[{}] 푸시 예외:{}", userId, e.getMessage());
            removeUser(userId);
        }
    }
}
```

위의 `Map<String, SseEmitter>` 예제는 사용자마다 연결을 하나만 유지하므로 새 연결이 이전 연결을 덮어씁니다. 여러 탭이나 여러 기기를 지원하려면 사용자마다 `SseEmitter` 묶음을 유지하고, 완료, 타임아웃, 오류 콜백에서 해당 연결을 제거해야 합니다. `0L`이 프록시, 게이트웨이, 컨테이너가 연결을 절대 끊지 않는다는 뜻도 아니므로, 운영 환경에서는 하트비트, 타임아웃, 클라이언트 재연결 전략을 설정해야 합니다.

**주의:** SSE는 IE 브라우저를 지원하지 않으며, 다른 주요 브라우저에서의 호환성은 꽤 좋은 편입니다.

![SSE 호환성](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192393.png)

### Websocket

Websocket은 아마 모두에게 비교적 익숙한 메시지 푸시 구현 방식일 것이고, 위에서 SSE를 설명할 때도 Websocket과 비교해 보았습니다.

이는 TCP 연결 위에서 전이중 통신을 수행하는 프로토콜로, 클라이언트와 서버 사이에 통신 채널을 만듭니다. 브라우저와 서버는 핸드셰이크를 한 번만 하면 둘 사이에 지속적인 연결을 바로 만들고 양방향 데이터 전송을 할 수 있습니다.

![Websocket 개념도](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192394.png)

WebSocket의 동작 과정은 다음 단계로 나눌 수 있습니다.

1. 클라이언트가 서버에 HTTP 요청을 보냅니다. 요청 헤더에는 `Upgrade: websocket`과 `Sec-WebSocket-Key` 등의 필드가 포함되며, 프로토콜을 WebSocket으로 업그레이드해 달라는 요청을 나타냅니다.
2. 서버는 이 요청을 받으면 프로토콜 업그레이드 작업을 수행합니다. WebSocket을 지원하면 HTTP 101 상태 코드로 응답하고, 응답 헤더에 `Connection: Upgrade`와 `Sec-WebSocket-Accept: xxx` 등의 필드가 포함되어 WebSocket 프로토콜로의 업그레이드에 성공했음을 나타냅니다.
3. 클라이언트와 서버 사이에 WebSocket 연결이 만들어지면 양방향 데이터 전송을 할 수 있습니다. 데이터는 전통적인 HTTP 요청과 응답이 아니라 프레임(frames) 형태로 전송됩니다. WebSocket의 각 메시지는 여러 데이터 프레임(최소 단위)으로 나뉠 수 있습니다. 송신 측은 메시지를 여러 프레임으로 잘라 수신 측에 보내고, 수신 측은 메시지 프레임을 받아 관련된 프레임을 다시 조립해 완전한 메시지로 만듭니다.
4. 클라이언트나 서버는 연결을 끊겠다는 뜻으로 close 프레임을 먼저 보낼 수 있습니다. 상대방도 이를 받으면 close 프레임으로 응답하고, 그런 다음 양쪽이 TCP 연결을 닫습니다.

또한 WebSocket 연결을 만든 뒤에는 하트비트 메커니즘으로 WebSocket 연결의 안정성과 활성 상태를 유지합니다.

SpringBoot에서 WebSocket을 통합하려면 먼저 WebSocket 관련 패키지를 추가해야 하며, SSE에 비해 추가 개발 비용이 듭니다.

```xml
<!-- websocket 추가 -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-websocket</artifactId>
</dependency>
```

서버에서는 `@ServerEndpoint` 애너테이션으로 현재 클래스를 WebSocket 엔드포인트로 표시하며, 클라이언트는 `ws://localhost:7777/websocket/10086`으로 서버에 연결할 수 있습니다. 경로의 `userId`는 시연용 라우팅에만 적합합니다. 운영 환경에서는 반드시 핸드셰이크 시점에 사용자 신원을 검증하고 연결을 인증된 주체에 바인딩해야 하며, 클라이언트가 직접 채워 넣은 `userId`를 믿으면 안 됩니다.

```java
@Component
@Slf4j
@ServerEndpoint("/websocket/{userId}")
public class WebSocketServer {
    // 특정 클라이언트와의 연결 세션으로, 이를 통해 클라이언트에 데이터를 보냅니다
    private Session session;
    private String userId;
    private static final CopyOnWriteArraySet<WebSocketServer> webSockets = new CopyOnWriteArraySet<>();
    // 온라인 연결 수 저장용
    private static final Map<String, Session> sessionPool = new ConcurrentHashMap<>();
    /**
     * 연결 성공 시 호출되는 메서드
     */
    @OnOpen
    public void onOpen(Session session, @PathParam(value = "userId") String userId) {
        try {
            this.session = session;
            this.userId = userId;
            webSockets.add(this);
            sessionPool.put(userId, session);
            log.info("websocket 메시지: 새 연결이 생겼습니다. 총 개수:" + webSockets.size());
        } catch (Exception e) {
            log.error("WebSocket 연결 초기화 실패, userId={}", userId, e);
        }
    }
    /**
     * 연결이 닫힐 때 현재 세션 정리
     */
    @OnClose
    public void onClose() {
        webSockets.remove(this);
        if (userId != null && session != null) {
            sessionPool.remove(userId, session);
        }
    }
    @OnError
    public void onError(Throwable error) {
        log.error("WebSocket 연결 예외, userId={}", userId, error);
    }
    /**
     * 클라이언트 메시지를 받았을 때 호출되는 메서드
     */
    @OnMessage
    public void onMessage(String message) {
        log.info("websocket 메시지: 클라이언트 메시지 수신:" + message);
    }
    /**
     * 단일 대상 메시지
     */
    public static boolean sendOneMessage(String userId, String message) {
        Session session = sessionPool.get(userId);
        if (session != null && session.isOpen()) {
            try {
                log.info("websocket 메시지: 단일 대상 메시지:" + message);
                session.getAsyncRemote().sendText(message);
                return true;
            } catch (Exception e) {
                log.error("WebSocket 메시지 전송 실패, userId={}", userId, e);
            }
        }
        return false;
    }
}
```

이 예제의 `sessionPool`도 `userId`마다 연결을 하나만 유지합니다. 여러 탭이나 여러 기기를 지원하려면 값을 세션 컬렉션으로 바꾸고, 각 연결마다 독립적으로 전송, 하트비트, 백프레셔(back pressure), 정리 로직을 실행해야 합니다.

HTTP 인터페이스로 서버 푸시를 한 번 트리거하고 싶다면, 프런트엔드 매개변수와 일치하는 컨트롤러를 추가하면 됩니다.

```java
@RestController
@RequestMapping("/socket")
public class SocketController {

    @PostMapping("/publish")
    public ResponseEntity<Void> publish(@RequestParam String userId,
                                        @RequestParam String message) {
        return WebSocketServer.sendOneMessage(userId, message)
                ? ResponseEntity.accepted().build()
                : ResponseEntity.notFound().build();
    }
}
```

이 컨트롤러는 요청 계약을 시연하기 위한 것일 뿐입니다. 운영 환경에서는 반드시 발행 인터페이스에 대해 인증과 인가를 수행해야 하며, 호출자가 임의의 `userId`로 다른 사용자에게 메시지를 푸시하도록 허용해서는 안 됩니다. 아울러 메시지 크기와 요청 빈도도 제한해야 합니다.

내장 Servlet 컨테이너를 사용하는 Spring Boot 애플리케이션에서는 보통 `ServerEndpointExporter`도 주입해야 하며, 이것이 `@ServerEndpoint` 애너테이션을 사용한 WebSocket 엔드포인트를 등록합니다.

```java
@Configuration
public class WebSocketConfiguration {

    /**
     * @ServerEndpoint 애너테이션을 사용한 WebSocket 서버를 등록하는 데 사용
     */
    @Bean
    public ServerEndpointExporter serverEndpointExporter() {
        return new ServerEndpointExporter();
    }
}
```

프런트엔드는 초기화 시 WebSocket 연결을 열고, 연결 상태를 리슨하면서 서버 데이터를 받거나 서버에 데이터를 보냅니다.

```javascript
<script>
    var ws = new WebSocket('ws://localhost:7777/websocket/10086');
    // 연결 상태 가져오기
    console.log('ws 연결 상태：' + ws.readyState);
    // 연결 성공 여부 리슨
    ws.onopen = function () {
        console.log('ws 연결 상태：' + ws.readyState);
        // 연결에 성공하면 데이터 하나 전송
        ws.send('test1');
    }
    // 서버가 돌려보낸 정보를 받아 처리하고 표시
    ws.onmessage = function (data) {
        console.log('서버로부터 받은 메시지：');
        console.log(data);
        // 통신이 끝나면 WebSocket 연결 닫기
        ws.close();
    }
    // 연결 종료 이벤트 리슨
    ws.onclose = function () {
        // 전체 과정에서 websocket의 상태를 리슨
        console.log('ws 연결 상태：' + ws.readyState);
    }
    // error 이벤트를 리슨하고 처리
    ws.onerror = function (error) {
        console.log(error);
    }
    function sendMessage() {
        var content = $("#message").val();
        $.ajax({
            url: '/socket/publish',
            type: 'POST',
            data: { "userId": "10086", "message": content },
            success: function (data) {
                console.log(data)
            }
        })
    }
</script>
```

페이지가 초기화되면서 WebSocket 연결을 만들고 나면 양방향 통신을 할 수 있으며, 효과는 꽤 괜찮습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192395.png)

### MQTT

**MQTT 프로토콜이란?**

MQTT는 발행/구독(publish/subscribe) 모델에 기반한 경량 메시지 프로토콜로, 토픽을 구독해서 메시지를 받으며 사물인터넷 시나리오에서 널리 쓰입니다. 현재 OASIS 규격은 "MQTT"라는 이름을 그대로 사용하며, 더 이상 "Message Queue Telemetry Transport"로 풀어 쓰지 않습니다.

이 프로토콜은 메시지의 발행자(publisher)와 구독자(subscriber)를 분리하므로, 불안정한 네트워크 환경에서도 원격으로 연결된 기기에 신뢰할 수 있는 메시지 서비스를 제공할 수 있으며, 사용 방식은 전통적인 MQ와 약간 비슷합니다.

![MQTT 프로토콜 예시](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000022986325.png)

MQTT는 애플리케이션 계층에 있으며, 순서가 보장되고 손실이 없는 양방향 바이트 스트림 전송 위에서 실행되어야 합니다. 가장 흔한 전송 방식은 TCP(운영 환경에서는 보통 TLS와 함께 사용)이며, WebSocket처럼 이런 바이트 스트림 의미를 제공할 수 있는 전송 위에서도 실행할 수 있습니다. 따라서 "TCP/IP만 있으면 반드시 바로 쓸 수 있다"고 단순화해서는 안 됩니다.

**왜 MQTT 프로토콜을 사용할까요?**

MQTT 프로토콜은 왜 사물인터넷(IoT)에서 이렇게 선호될까요? 우리에게 더 익숙한 HTTP 같은 다른 프로토콜이 아니라 말입니다.

- 전형적인 단기 연결 HTTP 요청-응답 모델에서는 기기가 서버의 업데이트를 받으려면 주기적으로 요청하거나 긴 연결을 유지해야 합니다. MQTT는 긴 연결 위에서 비동기 발행/구독 모델을 바로 제공합니다. HTTP 자체를 뭉뚱그려 "동기 프로토콜"이라고 정의할 수는 없으며, HTTP/2, HTTP/3, SSE, WebSocket 업그레이드 등의 메커니즘은 동작이 전형적인 숏 폴링과 같지 않습니다.
- HTTP 요청은 클라이언트가 시작하지만, 그렇다고 서버가 데이터를 스트리밍으로 돌려줄 수 없다는 뜻도, 기기가 명령을 받을 수 없다는 뜻도 아닙니다. MQTT의 장점은 긴 연결, 토픽 라우팅, 구독, QoS, 세션 상태 같은 기능을 표준화했다는 점입니다.
- 여러 기기에 명령을 보내야 할 때 MQTT broker는 토픽에 따라 메시지를 모든 구독자에게 분배할 수 있습니다. HTTP로도 비슷한 기능을 구현할 수 있지만, 보통은 애플리케이션이 연결, 기기 그룹, 재시도 의미를 직접 관리해야 합니다.

구체적인 MQTT 프로토콜 소개와 실습은 여기서 다시 설명하지 않겠습니다. 제가 이전에 쓴 두 편의 글을 참고하시면 되며, 거기에 충분히 자세히 적혀 있습니다.

- MQTT 프로토콜 소개: [SpringBoot + RabbitMQ로 스마트 홈을 만드는 게 이렇게 쉬울 줄은 몰랐습니다](https://mp.weixin.qq.com/s/udFE6k9pPetIWsa6KeErrA) (중국어 글)
- MQTT로 메시지 푸시 구현: [읽지 않은 메시지(빨간 점), 프런트엔드와 RabbitMQ 실시간 메시지 푸시 실습, 엄청 간단합니다~](https://mp.weixin.qq.com/s/U-fUGr9i1MVa4PoVyiDFCg) (중국어 글)

## 정리

> 아래 내용은 JavaGuide가 보충한 것입니다

|           | 소개                                                                                                          | 장점                   | 단점                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------- |
| 숏 폴링    | 클라이언트가 주기적으로 서버에 요청을 보내고, 서버는 (데이터 업데이트가 없더라도) 응답 데이터를 바로 반환합니다        | 단순하고 이해하기 쉽고 구현하기 쉬움   | 실시간성이 너무 낮고, 불필요한 요청이 너무 많으며, 잦은 연결 생성이 리소스를 많이 소모함     |
| 롱 폴링    | 숏 폴링과 달리 롱 폴링은 클라이언트 요청을 받은 뒤 데이터 업데이트가 있을 때까지 기다렸다가 응답을 반환합니다          | 불필요한 요청 감소         | 보류된 요청이 리소스 낭비를 초래함                               |
| iframe 스트림 | 서버와 클라이언트 사이에 긴 연결을 만들고, 서버가 `iframe`으로 데이터를 계속 전송합니다.                    | 단순하고 이해하기 쉽고 구현하기 쉬움   | 긴 연결 유지로 오버헤드가 늘고 효과가 너무 나쁨(아이콘이 계속 돎) |
| SSE       | 서버에서 클라이언트(브라우저)로의 단방향 메시지 푸시입니다.                                                      | 단순하고 구현하기 쉬우며 기능이 풍부함 | 양방향 통신을 지원하지 않음                                       |
| WebSocket | 처음 연결을 만들 때만 HTTP 프로토콜을 사용하고, 그 외에는 TCP 프로토콜 기반으로 직접 통신하며 클라이언트와 서버의 전이중 통신을 구현할 수 있습니다. | 높은 성능, 적은 오버헤드         | 개발자에게 요구 수준이 더 높고 구현이 상대적으로 복잡함                |
| MQTT      | 발행/구독(publish/subscribe) 모델에 기반한 경량 통신 프로토콜로, 해당 토픽을 구독해서 메시지를 받습니다.        | 성숙하고 안정적이며 경량       | 개발자에게 요구 수준이 더 높고 구현이 상대적으로 복잡함                |
