---
title: "Go 백엔드 개발 자주 나오는 면접 질문 정리"
description: "Go 백엔드 개발에서 실제로 마주치는 문제를 바탕으로 Gin 라우팅과 미들웨어, HTTP 연결 재사용과 타임아웃, 데이터베이스 커넥션 풀과 트랜잭션, GORM 제로값 업데이트, Go Modules, 인터페이스 테스트, pprof 성능 분석, 우아한 종료(graceful shutdown)를 설명합니다."
category: Go
tag:
  - Go 백엔드 개발
  - Go 면접
  - Gin
  - GORM
head:
  - - meta
    - name: keywords
      content: Go 백엔드 면접 질문,Golang 면접 질문,Gin 미들웨어,HTTP 타임아웃,커넥션 풀,Go 트랜잭션,GORM,Go Modules,httptest,pprof,우아한 종료
---

안녕하세요, 샤오 G입니다. 오늘은 배달 음식점에 주문 접수 스위치를 달아 보겠습니다. 사장님이 스위치를 끄면, 그 뒤에 들어오는 주문은 접수하지 않고 503을 반환해야 합니다.

AI에게 Gin 미들웨어를 짜 달라고 하고, 테스트도 추가해 달라고 했습니다. 스위치를 끄고 `POST /orders`를 요청하면 503이 반환되고, 테스트는 통과합니다.

**이때 데이터베이스를 조회해 보면, 주문이 하나 더 생겼을 가능성이 있지 않을까요?**

이 질문부터 시작해 보겠습니다. 이 글에는 Gin, HTTP, 데이터베이스, 의존성 관리, 테스트, 운영 환경 장애 분석을 다루는 **Go 백엔드 개발 면접 질문 22개**를 정리했습니다. 예제는 Go 1.26.4, Gin v1.11.0, GORM v1.31.1을 사용하며, 패키지 이름과 import 문은 생략했습니다.

## Gin 프레임워크

### Gin 미들웨어에서 이미 return 했는데, 왜 뒤의 핸들러 함수가 실행될까요?

앞에서 본 미들웨어부터 살펴보겠습니다. 테스트하기 쉽도록 여기서는 라우트를 등록할 때 스위치 값을 넘겨 줍니다. 실제로 동적 전환이 필요하다면 요청을 처리할 때 가게의 주문 접수 상태를 읽으면 됩니다.

```go
func orderGate(open bool) gin.HandlerFunc {
    return func(c *gin.Context) {
        if !open {
            c.JSON(http.StatusServiceUnavailable, gin.H{"msg": "暂停接单"})
            return
        }
        c.Next()
    }
}
```

당신이 면접관이라면, 테스트가 503을 반환했다는 것만 보고 지원자에게 무엇을 더 검증해 보라고 하시겠습니까?

저라면 주문 생성 함수에 카운터를 넣어 보라고 하겠습니다. 아래 테스트는 같은 패키지의 `_test.go` 파일에 그대로 넣으면 되며, 데이터베이스에는 아직 연결하지 않아도 됩니다.

```go
func TestOrderGate(t *testing.T) {
    calls := 0
    r := gin.New()
    r.POST("/orders", orderGate(false), func(c *gin.Context) {
        calls++
        c.Status(http.StatusCreated)
    })

    w := httptest.NewRecorder()
    req := httptest.NewRequest(http.MethodPost, "/orders", nil)
    r.ServeHTTP(w, req)

    if w.Code != http.StatusServiceUnavailable || calls != 0 {
        t.Fatalf("status=%d, calls=%d", w.Code, calls)
    }
}
```

실행 결과는 `status=503, calls=1`입니다. **주문 생성 함수가 한 번 실행되었습니다. 다만 응답 상태 코드는 이미 내보낸 뒤라서, 뒤에서 201로 바꿔도 소용이 없습니다.**

문제는 어디에 있을까요? Gin은 매칭된 미들웨어와 핸들러 함수를 하나의 호출 체인으로 묶습니다. Gin의 [handleHTTPRequest](https://github.com/gin-gonic/gin/blob/v1.11.0/gin.go) 메서드를 보면 알 수 있는데, 라우트가 매칭되면 Gin이 직접 `c.Next()`를 한 번 호출합니다. 이 메서드는 호출 체인에 남은 함수들을 반복문으로 실행합니다.

`return`은 현재 미들웨어만 빠져나올 뿐이고, 바깥쪽 반복문은 계속 돕니다. `if !open` 안의 코드를 아래 두 줄로 바꾸면 테스트가 통과합니다.

```go
c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{"msg": "暂停接单"})
return
```

![둘 다 503을 반환하지만, c.JSON만 쓰면 주문 생성 함수가 1번 실행되고, c.AbortWithStatusJSON으로 바꾸면 0번 실행됩니다](./images/gin-abort.svg)

두 요청 모두 상태 코드는 503이고, 달라지는 것은 `calls`입니다. 처음처럼 상태 코드만 검사하면 두 가지 작성 방식 모두 테스트를 통과합니다.

**[`c.Abort()`](https://pkg.go.dev/github.com/gin-gonic/gin#Context.Abort)는 뒤따르는 핸들러 함수가 실행되지 않도록 막고, `return`은 현재 함수를 끝냅니다.** `Abort`만 호출하면 그 뒤에 쓴 코드는 그대로 실행됩니다. `AbortWithStatusJSON`은 상태 코드와 JSON 응답까지 함께 써 줍니다.

### c.Next()는 어디에 쓰나요? 여러 미들웨어는 어떤 순서로 실행되나요?

Gin이 알아서 뒤의 함수들을 실행해 주는데, 미들웨어를 쓸 때 왜 `c.Next()`를 직접 호출하는 경우가 많을까요?

주문 생성 API의 소요 시간을 집계한다고 해 보겠습니다. 주문 생성 전에 시작 시각을 기록해 두고, 주문 생성이 끝난 뒤에 시간 차이를 계산해야 합니다.

```go
func accessLog(c *gin.Context) {
    start := time.Now()
    c.Next()
    log.Printf("%s %d %s", c.FullPath(), c.Writer.Status(), time.Since(start))
}
```

`accessLog`, `orderGate`, 주문 생성 함수 순서로 등록합니다. 정상적으로 주문을 접수할 때는 `accessLog`가 `c.Next()`를 호출하고, 뒤의 미들웨어와 주문 생성 함수가 모두 끝나면 돌아와서 로그를 출력합니다.

**주문 접수를 중단한 경우에는 `orderGate`가 이미 `AbortWithStatusJSON`을 호출했는데, 이 로그도 출력될까요?**

![accessLog가 orderGate보다 먼저 실행되어, 정상 주문은 201을 기록하고, 주문 접수 중단 시에는 주문 생성 함수를 건너뛰고도 503을 기록합니다](./images/gin-next.svg)

출력됩니다. `Abort`는 주문 생성 함수를 건너뛰게 할 뿐이고, 이미 `c.Next()`까지 실행된 `accessLog`는 계속 진행해서 이번 503을 기록합니다. 만약 `accessLog`를 `orderGate` 뒤에 등록하면, 거부된 요청은 기록되지 않습니다.

### Gin의 라우트는 어떻게 매칭되나요? net/http와는 어떤 관계인가요?

`gin.New()`가 반환하는 `*gin.Engine`은 표준 라이브러리의 `http.Handler` 인터페이스를 구현합니다. 이를 `http.Server`의 `Handler` 필드에 대입하면, 표준 라이브러리는 받은 요청을 Gin의 [`ServeHTTP`](https://github.com/gin-gonic/gin/blob/v1.11.0/gin.go#L637-L646) 메서드로 넘겨 처리합니다. 여기서 별표에 주의하세요. `ServeHTTP`의 리시버는 포인터이므로, `gin.Engine` 값 자체는 이 인터페이스를 구현하지 않습니다.

Gin은 HTTP 메서드별로 [라우트 트리](https://gin-gonic.com/en/docs/routing/)를 따로 관리하고, 경로는 압축 접두사 트리(Radix Tree)로 구성합니다. 예를 들어 아래 세 라우트를 등록했다고 해 보겠습니다.

| 라우트               | 용도           |
| -------------------- | -------------- |
| `GET /orders/export` | 주문 내보내기  |
| `GET /orders/:id`    | 주문 상세 조회 |
| `DELETE /orders/:id` | 주문 삭제      |

`GET /orders/42?detail=true` 요청이 들어오면 Gin은 먼저 GET에 해당하는 트리를 찾습니다. 앞의 두 라우트는 접두사 `/orders/`를 공유하고, 그다음의 `42`는 파라미터 `:id`에 매칭됩니다.

![경로의 42는 GET 라우트 트리의 :id 분기에 매칭되고, 쿼리 파라미터 detail=true는 경로 매칭에 참여하지 않습니다](../images/oss/github/javaguide/go/gin-route-tree.webp)

핸들러 함수에서 `c.Param("id")`로 얻는 값은 `"42"`입니다. 물음표 뒤의 `detail=true`는 경로 매칭에 참여하지 않으며, `c.Query("detail")`로 `"true"`를 얻을 수 있습니다.

**`GET /orders/export`를 요청하면 export를 주문 번호로 취급할까요?** 여기서는 정적 경로가 우선 매칭되어 내보내기 함수가 실행됩니다. 위에서 로그를 기록할 때 사용한 `c.FullPath()`는 매칭된 라우트 템플릿을 반환합니다. 이를 이용해 API별 소요 시간을 집계하면, 42번 주문을 조회하든 43번 주문을 조회하든 모두 `/orders/:id` 아래로 집계됩니다.

### BindJSON과 ShouldBindJSON은 어떻게 다른가요?

둘 다 JSON 요청 본문을 Go 변수에 바인딩할 수 있습니다. 차이는 주로 [바인딩에 실패했을 때 어떻게 처리하느냐](https://gin-gonic.com/en/docs/binding/binding-and-validation/)에 있습니다.

- `BindJSON`은 바인딩에 실패하면 이후 처리를 중단하고 에러 상태 코드를 바로 씁니다. JSON 형식이 잘못되었거나 파라미터 검증에 실패하면 보통 400입니다. `http.MaxBytesReader`로 요청 본문 크기를 제한했고 디코딩할 때 `*http.MaxBytesError`가 반환되었다면, [Gin v1.11.0](https://github.com/gin-gonic/gin/blob/v1.11.0/context.go#L790-L804)은 413을 씁니다. 이때는 422로 바꾸려 해도 이미 늦습니다.
- `ShouldBindJSON`은 에러를 호출자에게 돌려주므로, 에러 코드와 응답 형식을 직접 일관되게 처리하고 싶을 때 적합합니다.

실수하기 쉬운 예를 하나 들어 보겠습니다. 사장님이 주문 접수 상태를 전환할 때 프런트엔드는 반드시 `open`을 보내야 합니다. `true`를 보내면 접수, `false`를 보내면 접수 중단입니다. 아래 필드 정의에 문제가 있을까요?

```go
type Settings struct {
    Open bool `json:"open" binding:"required"`
}
```

`{"open":false}`로 요청해 보면 바로 알 수 있습니다. 검증을 통과하지 못합니다. `bool` 타입에서 `false`는 제로값이고, 제로값은 여기의 `required` 검증을 통과하지 못합니다.

필드 타입을 `*bool`로 바꾸고 태그는 그대로 두겠습니다. 요청마다 새로운 `Settings` 변수로 데이터를 받으면 아래 몇 가지 경우를 구분할 수 있습니다.

| 요청 본문               | Open의 값          | 검증 결과 |
| ----------------------- | ------------------ | --------- |
| `{}` 또는 `{"open":null}` | nil                | 실패      |
| `{"open":false}`        | false를 가리키는 포인터 | 통과      |
| `{"open":true}`         | true를 가리키는 포인터  | 통과      |

요청 파라미터 검증을 통과한 뒤 이 `false`를 GORM에 넘겨 업데이트할 때도 함정이 하나 있는데, 이는 뒤에서 다루겠습니다.

### gin.Context를 goroutine에 그대로 넘겨도 되나요?

원래의 `*gin.Context`를 비동기 작업에 그대로 넘기지 마세요. 요청을 처리하는 goroutine이 아직 그것을 수정하고 있을 수 있고, 요청 처리가 끝나면 Gin이 이를 객체 풀에 되돌려 놓아 다음 요청이 이 객체를 재사용할 수 있기 때문입니다.

비동기 접근 로그를 남기는 데는 주문 번호와 요청 ID만 있으면 되니, 이 두 문자열을 미리 꺼내서 넘겨 주면 됩니다. Gin 컨텍스트의 다른 정보를 꼭 읽어야 한다면, [Gin 공식 예제](https://gin-gonic.com/en/docs/middleware/goroutines-inside-a-middleware/)처럼 goroutine을 시작하기 **전에** `c.Copy()`를 호출하고, 복사본은 읽기 전용 데이터로 취급하세요. [Gin은 `Keys`라는 map을 복사](https://github.com/gin-gonic/gin/blob/v1.11.0/context.go#L119-L144)하지만, 어떤 값 자체가 포인터나 map이라면 그것이 가리키는 데이터는 여전히 공유될 수 있습니다.

**`c.Copy()`를 썼다면, 요청이 끝난 뒤에도 원래 요청 컨텍스트로 계속 데이터베이스를 조회할 수 있을까요?** 유효하리라고 기대하면 안 됩니다. 복사본과 원본 객체는 같은 `Request`를 공유합니다. `http.Server`가 받은 요청의 경우, 가장 바깥쪽 `ServeHTTP`가 반환될 때 표준 라이브러리가 [요청 컨텍스트](https://pkg.go.dev/net/http#Request.Context)를 취소합니다. 앞의 테스트는 Gin의 `ServeHTTP`를 직접 호출했고 `http.Server`를 거치지 않았기 때문에, 이 단계가 자동으로 발생하지 않습니다.

주문 성공 후 포인트를 지급하는 것처럼 반드시 실행되어야 하는 작업은 프로세스 재시작과 작업 재시도까지 고려해야 하는데, goroutine을 따로 하나 띄우는 것만으로는 이 문제들을 해결할 수 없습니다.

## net/http

### http.Client.Do가 반환한 err가 nil이면 요청이 성공한 것인가요?

재고 서비스가 503을 반환하더라도 `client.Do(req)`가 `err == nil`을 반환할 수 있습니다. HTTP 응답을 정상적으로 받기만 했다면 [2xx가 아닌 상태 코드 자체는 Do가 에러를 반환하는 원인이 되지 않습니다](https://pkg.go.dev/net/http#Client.Do).

재고 API가 정상일 때 200을 반환하고, 응답 본문은 10진수 재고 수량 한 줄뿐이라고 약속되어 있다고 가정해 보겠습니다. 아래 함수는 응답 본문의 크기도 제한해서, 하위 서비스가 뜻하지 않게 큰 페이지를 반환하는 상황을 막습니다.

```go
func getStock(ctx context.Context, client *http.Client, url string) (int, error) {
    req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
    if err != nil {
        return 0, err
    }
    resp, err := client.Do(req)
    if err != nil {
        return 0, err
    }
    defer resp.Body.Close()

    if resp.StatusCode != http.StatusOK {
        return 0, fmt.Errorf("库存服务返回 %d", resp.StatusCode)
    }
    data, err := io.ReadAll(io.LimitReader(resp.Body, 65))
    if err != nil {
        return 0, err
    }
    if len(data) > 64 {
        return 0, errors.New("库存响应过长")
    }
    return strconv.Atoi(strings.TrimSpace(string(data)))
}
```

**최대 64바이트만 받는데, 왜 1바이트를 더 읽을까요?** 두 응답 본문의 앞 64바이트가 완전히 같고, 하나는 딱 64바이트, 다른 하나는 65바이트라고 가정해 보겠습니다. `LimitReader`의 상한을 64로 두면 읽어 낸 내용에는 차이가 없습니다.

![앞 64바이트만 읽으면 두 응답 본문을 구분할 수 없지만, 65번째 바이트까지 읽으면 길이 초과를 확인할 수 있습니다](./images/response-byte-limit.svg)

65번째 바이트를 읽었다면 응답 본문이 너무 길다는 것을 확인할 수 있습니다. 반대로 64바이트를 읽고 멈췄다면, 먼저 `io.ReadAll`이 에러를 냈는지 확인해야 합니다. 하위 서비스가 이미 200을 반환했더라도, 응답 본문을 절반만 보내고 연결이 끊어졌을 수 있습니다.

### 왜 http.Client를 재사용해야 하나요? 응답 본문만 닫으면 연결을 반드시 재사용할 수 있나요?

연결 풀을 관리하는 것은 [`http.Transport`](https://pkg.go.dev/net/http#Transport)입니다. `Client`와 `Transport`는 모두 여러 goroutine이 동시에 사용할 수 있으며, 보통 초기화할 때 설정해 두고 이후에 재사용합니다.

**매번 `client := &http.Client{}`라고 쓰면 반드시 새 TCP 연결을 만들까요?**

꼭 그렇지는 않습니다. `Transport` 필드가 nil이면 클라이언트는 공유되는 `http.DefaultTransport`를 사용합니다. 요청마다 새로운 `&http.Transport{}`를 만들 때만 연결 풀이 따로 나뉩니다.

![두 Client가 DefaultTransport를 쓰면 연결 풀을 공유하고, 각자 Transport를 만들면 연결 풀이 서로 독립적입니다](../images/oss/github/javaguide/go/http-transport-pools.webp)

**하나의 연결 풀을 공유하면, 다음 요청이 방금 전의 그 연결을 쓸 수 있을까요?** HTTP/1.1을 예로 들면, 지난번 응답 본문을 절반밖에 읽지 않았다면 어떤 바이트가 지난번에 남은 것인지 어떻게 구분할까요? 그래서 연결을 재사용하려면 보통 응답 본문을 EOF까지 읽은 뒤에 닫아야 합니다. 이 두 가지를 모두 지켰더라도 서버가 먼저 연결을 닫을 수 있습니다.

위의 `getStock`은 503을 만나면 바로 반환하고 응답 본문만 닫으므로, 이 연결의 재사용을 포기할 수 있습니다. 에러 페이지의 크기를 알 수 없을 때, 연결 하나를 살리려고 수백 MB의 내용을 전부 읽을 필요는 없습니다.

### http.Client의 Timeout에는 응답 본문을 읽는 시간도 포함되나요?

**포함됩니다.** [`http.Client.Timeout`](https://pkg.go.dev/net/http#Client)이 제한하는 것은 요청 전체의 시간이며, 연결 수립, 리다이렉트 따라가기, 응답 본문 읽기 등이 모두 포함됩니다. `Do`가 이미 반환되었더라도, 타임아웃이 지난 뒤에 `resp.Body`를 계속 읽으면 에러가 날 수 있습니다.

특정 단계만 따로 제한하려면 `Transport`를 설정하면 됩니다. 아래 몇 가지 파라미터의 의미는 헷갈리기 쉽습니다.

| 파라미터                | 제한하는 시간                                          |
| ----------------------- | ------------------------------------------------------ |
| `net.Dialer.Timeout`    | 해당 Dialer로 새 연결을 수립하는 시간                  |
| `TLSHandshakeTimeout`   | TLS 핸드셰이크 시간                                    |
| `ResponseHeaderTimeout` | 요청(요청 본문 포함)을 다 쓴 뒤, 응답 헤더를 기다리는 시간 |
| `IdleConnTimeout`       | 유휴 연결이 연결 풀에 머무르는 시간                    |

하위 서비스가 50 ms 만에 응답 헤더를 반환하고, 그 뒤로는 2초에 한 바이트씩만 보낸다고 가정해 보겠습니다. `ResponseHeaderTimeout`을 1초로 설정하면 문제가 해결될까요? 해결되지 않습니다. 응답 헤더를 기다리는 단계는 이미 오래전에 지나갔기 때문입니다.

`http.Client{}`의 `Timeout` 기본값은 0이며, 클라이언트에 전체 타임아웃이 설정되어 있지 않다는 뜻입니다. `http.Get`을 쓸 때도 이 점에 주의해야 합니다. 오래 읽어야 하는 스트리밍 API라면, 정상적인 스트림이 얼마나 지속되는지도 함께 고려해야 합니다.

### API 응답 시간이 800 ms로 제한되어 있고 하위 서비스 세 곳을 호출한다면, 타임아웃은 어떻게 설정해야 할까요?

상품 상세 API가 상품, 가격, 재고를 조회한다고 해 봅시다. 앞에서 상품 조회에 300 ms가 걸렸고, 나머지 가격과 재고 조회는 병렬로 처리할 수 있습니다. 이 두 요청에 각각 800 ms 타임아웃을 설정하면, 전체 API가 800 ms 안에 응답하는 것을 보장할 수 있을까요?

그렇지 않을 가능성이 큽니다. 뒤의 두 요청은 최악의 경우 1100 ms 시점에야 타임아웃될 수 있습니다.

응답을 조립하고 쓰는 데 100 ms를 남겨 둔다면, 하위 서비스 세 곳은 늦어도 700 ms 시점 전에 모두 응답해야 합니다. 이 시간은 상품 상세 API가 요청을 받은 시점부터 계산해야 합니다.

![상품 조회에 300 ms를 쓰고, 가격과 재고를 병렬로 조회하며 남은 400 ms를 함께 사용하고, 마지막 100 ms는 응답을 쓰기 위해 남겨 둠](./images/timeout-budget.svg)

상품 조회를 마치면 약 400 ms가 남습니다. 가격과 재고는 동시에 조회할 수 있으므로 두 쪽 모두 이 400 ms를 쓸 수 있고, 반씩 나눌 필요가 없습니다.

진입점에서 `context.WithTimeout`으로 마감 시간을 설정하고, 같은 `ctx`를 세 조회 함수에 전달합니다. 아래에서는 재고 조회 한 갈래만 보여 줍니다.

```go
func stockHandler(client *http.Client, url string) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        ctx, cancel := context.WithTimeout(r.Context(), 700*time.Millisecond)
        defer cancel()

        stock, err := getStock(ctx, client, url)
        if errors.Is(err, context.DeadlineExceeded) {
            http.Error(w, "库存查询超时", http.StatusGatewayTimeout)
            return
        }
        if err != nil {
            http.Error(w, "库存查询失败", http.StatusBadGateway)
            return
        }
        fmt.Fprint(w, stock)
    }
}
```

앞의 `getStock`은 [`http.NewRequestWithContext`](https://pkg.go.dev/net/http#NewRequestWithContext)로 `ctx`를 HTTP 요청에 전달했습니다. 이를 `client.Get(url)`로 바꾸면 방금 설정한 마감 시간이 이 호출을 더 이상 제한하지 못합니다. 미들웨어가 이미 `r.Context()`에 더 이른 마감 시간을 설정해 두었다면, 여전히 더 이른 쪽이 적용됩니다.

**모든 타임아웃이 위의 504 분기로 들어올까요?** 그렇지 않습니다. 요청에 400 ms가 남아 있지만 TLS 핸드셰이크는 100 ms까지만 기다리도록 했다고 가정해 봅시다. 핸드셰이크가 먼저 타임아웃되면 Go 1.26.4 표준 라이브러리가 반환하는 오류는 `context.DeadlineExceeded`와 일치하지 않으므로, 이 코드는 502를 반환합니다. 이런 타임아웃도 504로 분류하고 싶다면 `errors.As`로 `net.Error`를 꺼낸 뒤, `Timeout()` 메서드가 `true`를 반환하는지 확인하면 됩니다.

**하위 서비스도 이 700 ms 마감 시간을 알 수 있을까요?** 표준 라이브러리는 Go 컨텍스트의 마감 시간을 HTTP 요청 헤더에 자동으로 써 넣지 않습니다. 하위 서비스가 남은 시간을 알아야 한다면, 양쪽이 이 정보를 어떻게 전달할지 미리 약속해야 합니다. 또 로컬에서는 이미 기다리기를 멈췄더라도, 하위 서비스는 트랜잭션을 커밋했을 수 있습니다. 주문 생성 같은 쓰기 작업은 타임아웃 후 재시도해도 되는지가 [API가 멱등성을 지원하는지](../high-availability/idempotency.md)에 달려 있습니다.

### 서버에 WriteTimeout을 설정했다면, 실행 시간이 너무 긴 핸들러도 멈출까요?

멈추지 않습니다. [`http.Server`](https://pkg.go.dev/net/http#Server)의 이 타임아웃 매개변수들은 주로 네트워크 읽기·쓰기를 제한합니다.

- `ReadHeaderTimeout`은 요청 헤더를 읽는 시간을 제한합니다.
- `ReadTimeout`은 요청 본문을 포함해 요청 전체를 읽는 시간을 제한합니다.
- `WriteTimeout`은 응답을 쓰는 시간을 제한합니다. 일반적인 HTTP/1.1 요청을 예로 들면, 요청 헤더를 다 읽은 뒤 쓰기 마감 시간이 설정되며, 업무 처리 시간도 이 시간을 소모합니다.
- `IdleTimeout`은 keep-alive 연결이 다음 요청을 기다리는 시간을 제한합니다.

`WriteTimeout`을 2초로 설정했고, 요청 헤더를 다 읽은 시점부터 시간을 재는데 주문 함수가 3초째에 트랜잭션을 커밋했다고 가정해 봅시다.

![HTTP/1.1의 쓰기 마감 시간은 2초째에 만료되지만, 주문 함수는 3초째에도 트랜잭션을 커밋할 수 있음](./images/write-timeout.svg)

이 경우 클라이언트는 응답을 받지 못했는데 데이터베이스에는 이미 주문이 생성되어 있을 수 있습니다. **`WriteTimeout`은 `r.Context()`에 2초짜리 마감 시간을 자동으로 설정해 주지 않습니다.** 업무 대기 시간을 제한하려면 위의 재고 조회처럼 `context.WithTimeout`으로 `r.Context()`에서 타임아웃이 있는 컨텍스트를 파생해, 취소를 지원하는 데이터베이스 쿼리와 HTTP 호출에 전달하면 됩니다.

## 데이터베이스 작업

### sql.Open은 데이터베이스 연결을 즉시 만들까요? 요청마다 한 번씩 호출해야 할까요?

`sql.Open`이 반환하는 `*sql.DB`는 [데이터베이스 연결 풀](https://go.dev/doc/database/manage-connections)을 관리하며, 여러 goroutine이 공유할 수 있습니다. 보통 애플리케이션이 시작할 때 만들고 종료할 때 닫습니다. 요청마다 `sql.Open`을 호출하면 연결 풀이 여러 개 만들어질 수 있습니다.

**`sql.Open`에서 오류가 나지 않았다면, 데이터베이스 주소와 사용자 이름, 비밀번호가 모두 올바르다는 뜻일까요?** 아닙니다. 매개변수만 검사하고 실제로는 아직 연결을 만들지 않았을 수 있습니다. 시작할 때 데이터베이스를 사용할 수 있는지 확인하려면 타임아웃이 있는 `db.PingContext(ctx)`를 쓰면 됩니다.

면접관이 연결 풀을 어떻게 설정하느냐고 물으면, 최대 연결 수 외에 아래 매개변수도 구분해서 답해야 합니다.

| 메서드               | 역할                                                       |
| -------------------- | ---------------------------------------------------------- |
| `SetMaxOpenConns`    | 사용 중인 연결과 유휴 연결을 포함해, 열 수 있는 연결의 총수를 제한 |
| `SetMaxIdleConns`    | 유지할 수 있는 유휴 연결의 최대 개수를 제한                |
| `SetConnMaxIdleTime` | 연결이 유휴 상태로 있을 수 있는 시간을 제한                |
| `SetConnMaxLifetime` | 연결을 재사용할 수 있는 최대 시간을 제한                   |

데이터베이스가 주문 서비스에 연결 200개를 배정할 수 있고, 서비스가 10개 인스턴스로 배포되어 있으며 인스턴스마다 연결 풀이 하나뿐이라고 가정해 봅시다. 풀마다 상한을 20개로 두면, 10개 풀이 모두 가득 찼을 때 할당량을 딱 맞게 다 씁니다. 롤링 배포 중에는 새 인스턴스가 이미 시작되었는데 이전 인스턴스가 아직 종료되지 않아서, 연결 수가 예상을 넘을 수 있습니다. 설정할 때는 이 여유분도 계산에 넣어야 합니다.

### 데이터베이스 드라이버를 import할 때 왜 밑줄을 쓸까요? init 함수는 언제 실행될까요?

`database/sql`로 MySQL에 연결할 때 `import _ "github.com/go-sql-driver/mysql"` 한 줄을 자주 볼 수 있습니다. 파일 전체에서 `mysql.`을 한 번도 쓰지 않았는데, 이 줄을 지워도 될까요?

프로그램에서 드라이버를 import한 곳이 이 한 군데뿐인데 지우고 나서 `sql.Open("mysql", dsn)`을 호출하면 `sql: unknown driver "mysql" (forgotten import?)` 오류가 납니다. 데이터베이스 주소와 비밀번호를 쓰기도 전에 왜 오류가 날까요?

`sql.Open`은 먼저 첫 번째 인자인 `"mysql"`로 드라이버를 찾아야 합니다. [MySQL 드라이버의 `init` 함수](https://github.com/go-sql-driver/mysql/blob/v1.9.3/driver.go#L84-L89)가 [`sql.Register`](https://pkg.go.dev/database/sql#Register)를 호출해, 기본적으로 이 이름으로 드라이버를 등록합니다.

![MySQL 드라이버를 import하면 init이 sql.Register를 호출해 mysql을 등록하고, 그래야 sql.Open이 이름으로 드라이버를 찾을 수 있음](../images/oss/github/javaguide/go/mysql-driver-register.webp)

우리에게 필요한 것은 이 패키지를 import할 때 드라이버 등록이 끝나는 것뿐이고, 현재 파일에서는 이 패키지가 내보내는 이름을 쓰지 않으므로 `import _`로 씁니다. 업무 코드에서 `mysql.Config`로 연결 매개변수를 구성해야 한다면 정상적으로 import하면 되며, 이때도 `init`은 똑같이 실행됩니다.

**두 패키지가 모두 이 드라이버를 import하면 `init`이 두 번 실행될까요?** 아닙니다. Go의 [패키지 초기화 규칙](https://go.dev/ref/spec#Package_initialization)에 따르면, 의존하는 패키지가 그것을 import한 패키지보다 먼저 초기화를 마치며, 같은 패키지는 한 번만 초기화됩니다. 패키지 안에서는 의존 관계에 따라 먼저 패키지 수준 변수를 초기화하고, 이어서 각 `init` 함수를 차례로 호출합니다. 모든 패키지의 초기화가 끝난 뒤에야 `main` 패키지의 `main` 함수가 호출됩니다.

### SQL은 5 ms 만에 실행되는데, Go에서 데이터베이스를 한 번 조회하는 데 왜 500 ms가 걸릴까요?

`db.QueryContext`를 호출해서 결과를 다 읽을 때까지는 풀에서 연결을 가져오고, 데이터를 주고받고, 결과를 Go 변수로 읽어 들이는 과정이 더 있습니다. 데이터베이스가 기록하는 SQL 실행 시간은 이 중 일부일 뿐입니다.

예를 들어 연결 풀 상한(`MaxOpenConnections`)이 20이라고 합시다. 1분 간격으로 [`db.Stats()`](https://pkg.go.dev/database/sql#DBStats)를 두 번 가져와서 아래와 같은 데이터를 얻었다고 가정합니다.

![연결 풀이 유휴 2개에서 전부 사용 중으로 바뀌고, 1분 동안 누적 대기 시간이 40초, 대기 횟수가 100회 늘어남](./images/db-pool-wait.svg)

10시 정각에는 18개 연결이 사용 중(`InUse`)이었고 유휴(`Idle`)가 2개 있었습니다. 1분 뒤에는 20개가 모두 사용 중이어서, 21번째 요청은 기다려야 합니다. 이 두 시점의 연결 수만 봐서는 그 1분 동안 총 얼마나 기다렸는지 알 수 없습니다.

오른쪽의 두 누적 값을 봅시다. `WaitDuration`은 40초 늘었고 `WaitCount`는 100회 늘었으므로, 평균 대기는 한 번에 약 **400 ms**입니다.

**그렇다면 방금 500 ms 걸린 그 쿼리는 연결을 기다리는 데만 400 ms를 썼을까요?** 그렇게 계산할 수는 없습니다. 이것은 연결 풀 전체의 통계이고, 샘플링 시점에 걸쳐 있는 대기도 계산에 영향을 줍니다. 특정 요청을 찾아내려면 연결 획득, 쿼리 실행, 결과 읽기에 각각 시간을 측정하면 됩니다. 예를 들어 원인을 조사할 때 `db.Conn(ctx)`로 연결 획득 시간만 따로 재고, 이후에는 얻은 `conn`으로 쿼리한 뒤 다 쓰면 `conn.Close()`를 호출해 연결을 반환합니다.

대기 횟수가 계속 늘어난다면 먼저 느린 쿼리, 오래 열려 있는 트랜잭션, 닫지 않은 결과 집합이 없는지 살펴보세요. 연결 상한을 그냥 두 배로 늘리면, 더 많은 요청이 한꺼번에 데이터베이스에서 줄을 서게 될 뿐일 수 있습니다.

### QueryRowContext와 QueryContext는 어떻게 다를까요? 왜 rows.Err()를 확인해야 할까요?

레코드가 한 건만 필요하다면 `QueryRowContext`를 쓸 수 있습니다. 이 함수는 `*sql.Row`를 반환하며, 보통 `Scan`할 때 바로 오류를 확인합니다. 레코드가 여러 건 조회되더라도 `Scan`은 첫 번째 건만 가져오므로, 이 방식으로는 데이터의 유일성을 보장할 수 없습니다.

**[`row.Err()`](https://pkg.go.dev/database/sql#Row.Err)가 nil이면 레코드를 찾았다는 뜻일까요?** 아닙니다. 이 메서드는 `Scan` 전에 쿼리 자체에 오류가 있었는지, 예를 들어 테이블이 없는지를 알려 줍니다. 쿼리는 성공했지만 일치하는 레코드가 없을 때도 `row.Err()`는 여전히 nil이고, `Scan`을 호출해야 `sql.ErrNoRows`를 얻습니다.

여러 레코드를 조회할 때는 `QueryContext`를 씁니다. 한 매장의 처리 대기 중인 주문 번호를 모두 조회한다고 해 봅시다.

```go
func pendingIDs(ctx context.Context, db *sql.DB, shopID int64) ([]int64, error) {
    rows, err := db.QueryContext(ctx,
        "SELECT id FROM orders WHERE shop_id = ? AND status = ? ORDER BY id",
        shopID, "pending")
    if err != nil {
        return nil, err
    }
    defer rows.Close()

    ids := make([]int64, 0)
    for rows.Next() {
        var id int64
        if err := rows.Scan(&id); err != nil {
            return nil, err
        }
        ids = append(ids, id)
    }
    if err := rows.Err(); err != nil {
        return nil, err
    }
    return ids, nil
}
```

처리 대기 중인 주문이 100건 있다고 가정합시다. 100행을 정상적으로 다 읽은 경우와, 20행을 읽은 뒤 연결이 끊긴 경우 모두 다음 [`rows.Next()`](https://pkg.go.dev/database/sql#Rows.Next) 호출이 `false`를 반환합니다.

![정상적으로 다 읽으면 rows.Err()가 nil이고, 연결이 끊기면 오류를 반환하며, pendingIDs는 불완전한 주문 번호 목록을 버림](./images/rows-iteration.svg)

**루프가 끝났다고 해서 주문 번호를 전부 읽은 것은 아닙니다.** 루프 뒤의 `rows.Err()` 확인을 생략하고 `ids, nil`을 그대로 반환하면, 호출한 쪽이 이 20건의 주문을 전체 주문으로 착각하고 처리할 수 있습니다.

마지막 결과 집합의 끝까지 정상적으로 순회하면 `Rows`는 자동으로 닫힙니다. 그래도 여기서 `defer rows.Close()`를 쓴 것은, `Scan`에서 오류가 나면 일찍 반환할 수 있기 때문입니다.

### Go에서 트랜잭션은 어떻게 사용할까요? 트랜잭션 안에서 db와 tx를 섞어 쓰면 어떤 문제가 있을까요?

상점이 주문 접수를 일시 중지할 때, 상점 상태를 갱신하는 것 외에 작업 기록도 한 건 써야 한다고 해 봅시다. 두 단계는 함께 성공하거나 함께 실패해야 합니다. 아래에서는 상점이 원래 주문을 접수 중이었다고 가정하며, SQL은 SQLite와 MySQL이 지원하는 `?` 플레이스홀더를 사용합니다.

```go
func pauseShop(ctx context.Context, db *sql.DB, id int64) error {
    tx, err := db.BeginTx(ctx, nil)
    if err != nil {
        return err
    }
    defer tx.Rollback()

    result, err := tx.ExecContext(ctx,
        "UPDATE shops SET open = ? WHERE id = ? AND open = ?", false, id, true)
    if err != nil {
        return err
    }
    n, err := result.RowsAffected()
    if err != nil {
        return err
    }
    if n != 1 {
        return errors.New("店铺不存在或已经暂停接单")
    }
    _, err = tx.ExecContext(ctx,
        "INSERT INTO shop_logs (shop_id, action) VALUES (?, ?)", id, "pause")
    if err != nil {
        return err
    }
    return tx.Commit()
}
```

[`sql.Tx`](https://go.dev/doc/database/execute-transactions)는 트랜잭션이 진행되는 동안 같은 연결 하나를 점유합니다. 중간에 오류가 나서 반환하면 `Rollback`이 실행됩니다. `Commit`이 이미 성공했다면 뒤이은 `Rollback`은 커밋된 변경을 되돌리지 않습니다.

**두 번째 `tx.ExecContext`를 `db.ExecContext`로 쓰면 어떻게 될까요?** 작업 기록을 쓰는 SQL이 현재 트랜잭션 밖에서 실행됩니다. 여기에 `db.SetMaxOpenConns(1)`로 연결 수를 1개로 제한하면, 프로그램은 마지막 줄의 `tx.Commit()`까지 실행될 수 있을까요?

![tx가 유일한 연결을 점유하고 있고, db.ExecContext는 연결을 기다리며, pauseShop은 다시 db.ExecContext가 반환되기를 기다림](../images/oss/github/javaguide/go/one-connection.webp)

`BeginTx`가 이미 유일한 연결을 가져갔는데, `db.ExecContext`는 연결을 하나 더 가져가려 합니다. 이 호출이 반환되지 않으면 `pauseShop`은 `Commit`에 도달하지 못하고, 함수가 반환될 때로 미뤄 둔 `Rollback`도 실행하지 못합니다. 타임아웃이나 다른 취소 동작이 없다면 여기서 계속 기다릴 수 있습니다.

상한을 2로 올려서 작업 기록이 순조롭게 쓰이더라도 문제는 남습니다. 상점 상태를 갱신하는 트랜잭션이 롤백되더라도, 다른 연결에서 쓴 작업 기록은 함께 롤백되지 않습니다.

### GORM 업데이트가 성공했는데, 데이터베이스의 true가 왜 false로 바뀌지 않았을까요?

앞에서 본 주문 접수 스위치를 기억하시나요? 프런트엔드가 `{"open":false}`를 보냈고 Gin도 `false`를 성공적으로 파싱했다고 합시다. 상점 테이블에는 `id`와 `open` 두 열만 있고, 1번 상점은 현재 주문을 접수 중이라고 가정합니다.

```go
type Shop struct {
    ID   int64
    Open bool
}

func updateShop(db *gorm.DB) error {
    return db.Model(&Shop{}).Where("id = ?", 1).
        Updates(Shop{Open: false}).Error
}
```

GORM의 전통적인 API인 [`Updates`](https://gorm.io/docs/update.html)에 구조체를 전달하면, 기본적으로 제로 값이 아닌 필드만 갱신합니다. `false`는 건너뛰어지고 남은 `ID`도 제로 값이므로, 결국 갱신할 필드가 하나도 남지 않습니다.

아래 세 가지 방식은 같은 모델을 사용하며, 각각 SQLite에서 1번 상점을 접수 중 상태로 초기화한 뒤 업데이트를 한 번 실행한 결과입니다.

| 업데이트 방식                               | Error | RowsAffected | 다시 조회한 open |
| ------------------------------------------- | ----- | -----------: | ---------------- |
| `Updates(Shop{Open: false})`                | nil   |            0 | true             |
| `Select("Open").Updates(Shop{Open: false})` | nil   |            1 | false            |
| `Updates(map[string]any{"open": false})`    | nil   |            1 | false            |

필드 하나만 바꾼다면 `Update("open", false)`를 바로 써도 됩니다. map으로 여러 필드를 갱신할 때는 서버에서 수정을 허용할 필드를 명확히 나열하고, 요청에 담긴 모든 키-값을 그대로 GORM에 넘기지 마세요.

**`RowsAffected == 0`이면 반드시 레코드가 없다는 뜻일까요?** 이 예시가 문제를 잘 보여 줍니다. 실제로 생성된 SQL, 업데이트 조건, 그리고 데이터베이스 드라이버가 영향받은 행 수를 어떻게 정의하는지를 함께 보고 판단해야 합니다.

## Go Modules와 테스트

### go.mod와 go.sum은 무엇이 다릅니까? 같은 의존성에 여러 버전이 있으면 어떻게 됩니까?

`go.mod`는 현재 모듈의 경로, 요구하는 Go 버전, 의존 관계 등의 정보를 기술합니다. `go.sum`은 모듈 내용과 모듈의 `go.mod` 파일에 대한 체크섬을 기록해 두었다가 내려받은 의존성을 검증하는 데 씁니다. 두 파일 모두 프로젝트와 함께 커밋해야 합니다.

주문 서비스가 A와 B에 의존하고, A는 모듈 C가 최소 v1.2.0 이상이어야 하며, B는 C가 최소 v1.5.0 이상이어야 한다고 가정합니다. 저장소에는 더 최신인 v1.8.0도 있습니다. 빌드할 때는 어느 버전이 선택될까요?

![모듈 C의 v1.2.0은 B를 만족시키지 못하고, v1.5.0이 A와 B를 모두 만족시키므로 v1.8.0으로 올릴 필요가 없음](./images/module-selection.svg)

다른 제약이 없다면 Go는 **v1.5.0**을 선택합니다. 이것이 [최소 버전 선택(MVS)](https://go.dev/ref/mod#minimal-version-selection)에서 "최소"가 의미하는 바입니다. 같은 모듈 경로에 대해 의존성 그래프가 요구하는 최저 버전들을 모아서 그중 가장 높은 것을 고르면 모든 요구를 동시에 만족시킬 수 있습니다.

**`go.sum`에 C의 두 버전이 함께 나타나면 최종 프로그램이 두 벌을 사용했다는 뜻입니까?** 그렇게 판단할 수 없습니다. 의존 관계를 해석하는 과정에서 여러 버전의 `go.mod`를 읽었을 수 있기 때문입니다. 프로젝트 디렉터리에서 다음 명령들로 확인할 수 있습니다.

```bash
go list -m all
go mod graph
go mod why -m github.com/gin-gonic/gin
```

첫 번째 명령은 선택된 모듈 버전을, 두 번째 명령은 모듈 간의 의존 관계를 보여 줍니다. 세 번째 명령은 Gin을 예로 들어 프로젝트가 왜 이 모듈에 의존하는지 보여 줍니다. 의존성을 추가하거나 삭제한 뒤에는 `go mod tidy`를 실행하면 빠진 의존성을 채우고 더 이상 필요 없는 의존성을 제거할 수 있습니다.

### httptest로 HTTP 인터페이스를 어떻게 테스트합니까? 서버를 실제로 띄워야 하는 경우는 언제입니까?

앞서 본 테스트에서는 [`httptest.NewRecorder`](https://pkg.go.dev/net/http/httptest#NewRecorder)로 핸들러가 쓴 상태 코드, 응답 헤더, 응답 본문을 기록했습니다. `ServeHTTP`를 직접 호출하면 Gin의 라우트 매칭, 미들웨어의 요청 차단 여부, 주문 함수의 실행 여부를 포트를 열지 않고도 검증할 수 있습니다.

앞에서 다룬 `getStock`을 테스트하면서 클라이언트가 503, 빈 응답, 형식이 잘못된 재고 값을 받았을 때 어떻게 처리하는지도 검증하려면 [`httptest.NewServer`](https://pkg.go.dev/net/http/httptest#NewServer)를 쓸 수 있습니다. 로컬에서 임시 HTTP 서버를 띄우고 실제 클라이언트가 그 서버에 요청하게 하는 방식입니다.

```go
func TestGetStock(t *testing.T) {
    cases := []struct {
        name    string
        status  int
        body    string
        want    int
        wantErr bool
    }{
        {"재고 있음", 200, "12", 12, false},
        {"품절", 200, "0", 0, false},
        {"딱 64바이트", 200, strings.Repeat("0", 63) + "1", 1, false},
        {"1바이트 초과", 200, strings.Repeat("0", 64) + "1", 0, true},
        {"응답이 비어 있음", 200, "", 0, true},
        {"형식 오류", 200, "unknown", 0, true},
        {"서비스 사용 불가", 503, "0", 0, true},
    }
    for _, tc := range cases {
        t.Run(tc.name, func(t *testing.T) {
            srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
                w.WriteHeader(tc.status)
                fmt.Fprint(w, tc.body)
            }))
            defer srv.Close()

            got, err := getStock(t.Context(), srv.Client(), srv.URL)
            if (err != nil) != tc.wantErr || got != tc.want {
                t.Fatalf("got=%d, err=%v", got, err)
            }
        })
    }
}
```

이것이 Go에서 흔히 쓰는 **테이블 기반 테스트**입니다. 가운데 두 데이터에 주목해야 합니다. 숫자 1 앞에 0을 채워서 딱 64바이트와 65바이트를 만든 것입니다. 만약 `io.LimitReader`의 상한을 실수로 64로 써 두면, 65바이트 응답은 앞의 0 64개만 남게 되고 함수는 너무 긴 응답을 재고 0으로 처리해 버립니다.

**마지막 데이터에서 다운스트림이 일부러 유효한 숫자 `"0"`을 반환하게 한 이유는 무엇입니까?**

응답 본문으로 `"서비스 사용 불가"`를 쓰면 `getStock`에서 상태 코드를 확인하는 코드를 지워도 `strconv.Atoi`가 오류를 내므로 테스트는 그대로 통과합니다. 반면 `"0"`을 쓰면 상태 코드 검사를 빠뜨린 코드가 재고 서비스 장애를 상품 품절로 오인하게 되므로 테스트가 이를 잡아냅니다.

## 성능 분석과 서비스 배포

### Go 서비스의 CPU 사용률이 너무 높을 때 pprof로 어떻게 분석합니까?

먼저 CPU 사용률이 높은 인스턴스를 찾고, 어느 시간대에 어떤 API의 트래픽이나 소요 시간이 달라졌는지 확인합니다. 피크가 아직 지속되고 있다면 CPU profile을 한 구간 수집해서 CPU 시간이 주로 어떤 함수에 쓰이는지 살펴봅니다.

서비스가 이미 로컬에서만 접근할 수 있는 `127.0.0.1:6060`에 [`net/http/pprof`](https://pkg.go.dev/net/http/pprof)를 별도로 열어 두었다고 가정하면, 다음 명령으로 30초 동안 데이터를 수집합니다.

```bash
go tool pprof 'http://127.0.0.1:6060/debug/pprof/profile?seconds=30'
```

대화형 화면에 들어가면 먼저 `top`을 입력하고 이어서 `top -cum`을 입력해서 두 열의 데이터를 비교합니다.

- **flat**은 샘플링 시점에 이 함수 안에서 직접 소비된 CPU 시간입니다.
- **cum**은 이 함수가 호출한 다른 함수들이 소비한 CPU 시간까지 포함합니다.

주문 내보내기 함수의 `flat`이 10 ms뿐인데 `cum`은 100 ms라고 가정해 봅시다. 나머지 90 ms는 어디에 쓰였을까요?

![주문 내보내기 함수 자체가 10 ms, 여기에 JSON 인코딩 60 ms와 압축 30 ms를 더하면 cum은 100 ms](./images/pprof-flat-cum.svg)

호출 관계를 따라 내려가 보면 JSON 인코딩이 60 ms, 압축이 30 ms를 차지합니다. 이 예에서는 JSON 인코딩부터 조사하겠습니다. `list 함수명`으로 [어느 코드 줄이 CPU를 소비하는지](https://go.dev/blog/pprof) 확인합니다.

**API 응답은 매우 느린데 CPU는 한가하다면 어떻게 합니까?** 예를 들어 요청이 커넥션 풀에서 연결을 얻기까지 수백 밀리초를 기다렸다면, 이 대기 시간은 CPU profile에서 눈에 띄지 않습니다. goroutine 호출 스택, 커넥션 풀의 대기 지표, 요청 추적 정보를 함께 대조해서 요청이 정확히 어디에서 막혔는지 확인해야 합니다.

### Go 서비스의 메모리가 계속 늘어날 때, 할당이 너무 많은 것인지 객체가 해제되지 않는 것인지 어떻게 구분합니까?

```bash
go tool pprof -inuse_space 'http://127.0.0.1:6060/debug/pprof/heap'
go tool pprof -alloc_space 'http://127.0.0.1:6060/debug/pprof/allocs'
```

[`inuse_space`와 `alloc_space`](https://pkg.go.dev/runtime/pprof#hdr-Heap_profile)는 모두 샘플링을 기반으로 바이트 수를 추정합니다. 전자는 아직 살아 있는 힙 객체가 차지하는 공간을, 후자는 이미 회수된 것까지 포함한 누적 할당량을 봅니다. heap profile은 보통 가장 최근에 완료된 GC 시점의 상황을 반영하므로, 방금 할당된 객체는 아직 포함되지 않았을 수 있습니다.

초당 100개의 내보내기 요청을 처리하고 요청마다 1 MB의 임시 버퍼를 할당한다고 가정합니다. 1분간 지속되면 이 부분만으로도 누적 할당량이 약 6 GB에 이릅니다. 버퍼를 다 쓰고 나서 회수할 수 있다면, 현재 살아 있는 객체의 점유량은 6 GB보다 훨씬 작을 수 있습니다. **누적 할당량이 계속 증가한다고 해서 메모리 누수가 발생했다고 판단해서는 안 됩니다.**

트래픽이 이미 안정된 상태에서 GC를 여러 차례 거치고도 살아 있는 힙의 크기가 계속 증가한다면, 일정 간격을 두고 heap profile을 다시 수집해서 어느 할당 지점에 대응하는 살아 있는 객체가 점점 늘어나는지 비교해 볼 수 있습니다. 예를 들어 [슬라이스가 파일 헤더만 보관하는데](./go-basic-questions.md#수십-바이트만-보관하는데도-수-mb의-메모리를-차지할-수-있는-이유는-무엇입니까) 내부 배열은 캐시가 계속 참조하는 경우가 있습니다. pprof는 배열을 할당한 위치를 찾는 데 도움이 되지만, 누가 그 배열을 계속 붙들고 있는지는 이 배열이 어떤 객체들에 전달되었는지, 캐시에 제거(eviction) 메커니즘이 있는지를 추가로 조사해야 합니다.

### goroutine 수가 계속 늘어날 때 누수 여부를 어떻게 판단합니까?

평소에 서비스 안에 goroutine이 200개 있다가 부하 테스트 중 2000개로 늘었다면 누수가 발생했다고 단정할 수 있을까요?

먼저 부하 테스트가 끝나고 처리 중이던 요청이 모두 끝난 뒤에 개수가 줄어드는지 확인합니다. 한 라운드를 돌릴 때마다 수백 개씩 늘어난다면, [goroutine의 호출 스택](https://pkg.go.dev/runtime/pprof#Profile.WriteTo)을 몇 차례에 걸쳐 수집해서 늘어난 goroutine들이 어디에 멈춰 있는지 살펴봅니다.

앞에서 쓴 로컬 전용 pprof 서비스를 그대로 이용합니다. 다음 두 명령은 각각 동일한 호출 스택의 개수와 goroutine별 대기 상태를 확인하는 데 씁니다.

```bash
go tool pprof -traces 'http://127.0.0.1:6060/debug/pprof/goroutine'
curl -sS 'http://127.0.0.1:6060/debug/pprof/goroutine?debug=2'
```

동시성 편의 [두 복제본에 가격 조회하기](./go-concurrency-questions.md#goroutine-누수란-무엇인가요-첫-번째-조회-결과만-취하면-나머지-goroutine-은-어떻게-되나요) 예제를 가져와 보겠습니다. 매번 조회가 정상적으로 완료되고, 두 goroutine이 버퍼 없는 `out`에 결과를 곧바로 보내며, 호출자는 한 번만 받고 반환한다고 가정합니다. 요청을 연속으로 100번 보내면 goroutine 100개가 남게 됩니다.

저는 조회를 단순화해서 99를 바로 반환하게 하고 100번 실행해 보았습니다. 첫 번째 출력에서는 `runtime.chansend`와 `main.first.func1`이 포함된 호출 스택의 카운트가 정확히 100이었습니다. 두 번째 출력에서는 `[chan send]` 상태의 goroutine 100개를 찾을 수 있었고, 파일 이름과 줄 번호를 따라가면 막혀 있는 전송 구문을 찾을 수 있습니다.

**같은 줄에 goroutine이 많이 걸려 있으면 곧 누수입니까?** 워커 풀에서 작업을 기다리는 goroutine 8개도 오랫동안 같은 줄에 멈춰 있을 수 있습니다. 차이점은, 새 작업이 들어오면 이 goroutine들은 계속 일할 수 있다는 것입니다. 가격 조회 예제에서는 요청마다 자기만의 `out`이 있고, 요청이 끝난 뒤에는 이 결과를 다시 받을 사람이 아무도 없습니다.

### Go 서비스에서 graceful shutdown은 어떻게 구현합니까? Shutdown을 호출하면 바로 종료됩니까?

새 버전을 배포하는 중이고 이전 인스턴스에 아직 처리하지 못한 주문이 하나 있다고 가정합니다. 프로세스를 바로 종료하면 이 요청이 중단될 수 있습니다.

표준 라이브러리의 HTTP 서버라면 [`signal.NotifyContext`](https://pkg.go.dev/os/signal#NotifyContext)로 종료 시그널을 감시하고, 시그널을 받은 뒤 [`srv.Shutdown`](https://pkg.go.dev/net/http#Server.Shutdown)을 호출할 수 있습니다. `Shutdown`은 리스너와 유휴 연결을 닫고, 활성 연결이 유휴 상태가 되기를 기다렸다가 닫습니다.

```go
func run(srv *http.Server) error {
    ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
    defer stop()

    errCh := make(chan error, 1)
    go func() {
        errCh <- srv.ListenAndServe()
    }()

    select {
    case err := <-errCh:
        return err
    case <-ctx.Done():
        stop()
    }

    timeout, cancel := context.WithTimeout(context.Background(), 10*time.Second)
    defer cancel()
    return srv.Shutdown(timeout)
}
```

`SIGTERM`을 받았을 때 그 주문이 아직 처리 중이라고 가정합니다. 메인 goroutine이 `Shutdown`을 호출한 뒤 최대 10초까지 기다립니다.

![Shutdown이 리스너를 닫은 뒤 기존 요청이 끝나기를 기다리고, 10초를 다 채워 타임아웃으로 반환되면 주문 요청이 여전히 실행 중일 수 있음](../images/oss/github/javaguide/go/shutdown-flow.webp)

**방금 쓴 `ctx`로 10초짜리 타임아웃 컨텍스트를 만들지 않는 이유는 무엇입니까?** 종료 시그널을 받은 시점에 `ctx`는 이미 취소된 상태입니다. 여기서 파생한 컨텍스트도 즉시 취소되므로 10초를 기다릴 수 없습니다.

**메인 goroutine이 `Shutdown`이 반환되기를 기다리게 하는 이유는 무엇입니까?** 종료가 시작되면 `ListenAndServe`는 곧바로 `http.ErrServerClosed`를 반환하지만, 이미 수신한 요청은 아직 실행 중일 수 있습니다. 만약 `Shutdown`을 다른 goroutine에 맡겨 버리면, 메인 함수가 `ListenAndServe`의 반환만 보고 바로 종료해 버려서 그 주문이 처리 도중에 중단될 수 있습니다.

**10초를 다 기다렸는데도 주문이 아직 끝나지 않았다면 어떻게 합니까?** `Shutdown`은 타임아웃으로 반환되지만, 이 요청의 `r.Context()`를 스스로 취소하지는 않습니다. 주문 함수는 여전히 데이터베이스에 쓰고 있을 수 있으며, 이때는 호출자가 `srv.Close()`로 연결을 강제로 닫을지 결정해야 합니다.

이미 인계(hijack)된 WebSocket 연결, 별도로 시작한 메시지 컨슈머, 백그라운드 작업은 각각 중지하도록 알리고 종료를 기다려야 합니다. 마지막으로 이 작업들이 여전히 의존하는 데이터베이스 커넥션 풀을 닫습니다.
