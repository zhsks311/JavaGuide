---
title: "Go 동시성 프로그래밍 자주 나오는 면접 질문 정리"
description: "코드로 goroutine, channel, select, Context, WaitGroup, 뮤텍스, 원자 연산 등 Go 동시성 면접 질문을 설명하고, goroutine 누수, 요청 취소, 동시성 제어, 코루틴 풀에서 자주 생기는 문제를 분석합니다."
category: Go
tag:
  - Go 동시성 프로그래밍
  - Go 면접
head:
  - - meta
    - name: keywords
      content: Go 동시성 면접 질문,goroutine 누수,channel 내부 원리,select,context,WaitGroup,Mutex,RWMutex,sync.Map,Go 코루틴 풀
---

안녕하세요, 샤오 G입니다. AI에게 Go 코드를 짜 달라고 했다고 해 봅시다. 읽기 전용 복제본 두 곳에 동시에 상품 가격을 조회하고, 호출자는 먼저 도착한 결과를 쓰도록 하는 코드입니다.

AI가 내놓은 방안은 꽤 간단합니다. 버퍼 없는 channel을 하나 만들고 goroutine 두 개를 띄워서, 각각 가격을 한 번씩 조회해 같은 channel로 결과를 보냅니다. 호출자는 첫 번째 결과를 받으면 바로 반환합니다.

두 복제본이 조회한 가격은 모두 99위안(중국 화폐 단위)이고, 인터페이스도 실제로 99위안을 반환했습니다. **그런데 다른 goroutine은 어떻게 될까요? 가격 조회를 마친 뒤 정상적으로 종료할 수 있을까요?**

이 글은 **Go 동시성 프로그래밍 면접 질문 27개**를 정리한 것입니다. goroutine 누수를 다룰 때 이 코드로 돌아와 고쳐 보고, 테스트도 하나 작성해서 가격만 검사하면 무엇을 놓치는지 확인해 보겠습니다.

글의 코드는 Go 1.26.4에서 검증했으며, 패키지 이름과 import 문은 생략했습니다.

## goroutine과 WaitGroup

### goroutine과 운영체제 스레드는 어떻게 다릅니까?

함수 호출 앞에 `go` 키워드를 붙이면(예: `go sendEmail()`) 새 goroutine이 만들어져 그 함수를 실행합니다. 호출자는 계속 다음 코드를 실행할 수 있습니다.

운영체제가 스레드를 스케줄링하고, Go 런타임은 goroutine을 스레드에 배정해 실행합니다. 여러 goroutine이 같은 스레드를 재사용할 수 있습니다. 예를 들어 어떤 goroutine이 channel의 데이터를 기다리고 있으면, 런타임은 그 스레드로 실행 준비가 된 다른 goroutine을 실행하게 할 수 있습니다.

goroutine의 초기 스택은 아주 작고, 런타임이 필요에 따라 스택 크기를 조절합니다. Go 프로그램에서 많은 수의 [goroutine](https://go.dev/doc/faq#goroutines)을 띄울 수 있는 이유 중 하나입니다. 런타임이 goroutine을 구체적으로 어떻게 스케줄링하는지는 [Go 런타임 자주 나오는 면접 질문 정리](./go-runtime-questions.md)에서 볼 수 있습니다.

**goroutine 두 개를 띄우면 반드시 병렬로 실행될까요?** 사용할 수 있는 논리 CPU가 하나뿐이면 두 계산 작업은 번갈아 진행될 수 있는데, 이것이 동시성입니다. 두 작업이 같은 시점에 각각 Go 코드를 실행하게 하려면 충분한 CPU 실행 자원과 런타임이 허용하는 병렬도가 필요합니다.

### main 함수가 반환될 때 다른 goroutine이 끝나기를 기다립니까?

기다리지 않습니다. `main` 함수가 반환하면 프로그램이 종료됩니다. `main`의 마지막에 `go sendEmail()`을 써 놓았더라도 메일이 발송되었다고 보장할 수 없고, `sendEmail`이 실행을 시작했다는 것조차 보장할 수 없습니다.

작업 묶음이 모두 끝나기를 기다리려면 `sync.WaitGroup`을 쓸 수 있습니다.

```go
var wg sync.WaitGroup
var price, stock int

wg.Go(func() { price = 99 })
wg.Go(func() { stock = 20 })

wg.Wait()
fmt.Println(price, stock) // 99 20
```

[Go 1.25에서 추가된 `WaitGroup.Go`](https://pkg.go.dev/sync#WaitGroup.Go)는 작업 하나를 등록하고, 새 goroutine을 띄워 전달받은 함수를 실행하며, 함수가 반환되면 그 작업을 완료로 처리합니다. `Wait()`가 반환되면 두 작업이 각각 기록한 가격과 재고를 읽을 수 있습니다.

`wg.Go(f)`라고만 쓰면 되며, 앞에 `go`를 또 붙일 필요는 없습니다. 또한 표준 라이브러리는 `Go`에 전달하는 함수에서 처리되지 않은 panic이 발생하면 안 된다고 요구하며, `Wait()`가 panic을 에러 반환값으로 바꿔 주지도 않습니다.

### 왜 보통 goroutine을 시작하기 전에 Add를 호출해야 합니까?

Go 1.25 이전에는 아래와 같은 작성법이 더 흔했습니다.

```go
var wg sync.WaitGroup
var price int

wg.Add(1)
go func() {
    defer wg.Done()
    price = 99
}()

wg.Wait()
fmt.Println(price) // 99
```

`Add(1)`은 완료해야 할 작업 수를 1 늘리고, `Done()`은 1 줄이며, `Wait()`는 카운터가 0이 될 때까지 기다립니다.

**`wg.Add(1)`을 익명 함수의 첫 줄로 옮기면 어떻게 될까요?** 새 goroutine이 아직 실행되기 전에 `main`이 `Wait()`를 호출했다고 가정해 봅시다. 두 작성법에서 `Wait()`가 보는 카운터는 각각 얼마일까요?

![Add를 새 작업 안에 넣으면 Wait가 카운터 0을 보고 바로 반환할 수 있습니다. Add 후 작업을 시작하면 Wait는 Done까지 기다립니다](./images/waitgroup-add.svg)

`Add(1)`이 익명 함수 안에 있으면 카운터는 여전히 0이라서 `Wait()`가 곧바로 반환됩니다. 이때 `main`이 `price`를 읽는 것과 새 작업이 `price`를 쓰는 것 사이에 데이터 경쟁이 생길 수 있습니다. 위 코드처럼 쓰면 카운터가 이미 1이므로, `main`은 새 작업이 `Done()`을 호출한 뒤에야 99를 읽게 됩니다.

정확히 말하면, 현재 카운터가 0일 때는 작업을 추가하는 연산이 `Wait()`보다 먼저 일어나야 합니다. 카운터가 아직 0보다 크면, 이미 실행 중인 작업이 하위 작업을 계속 추가할 수 있습니다. 같은 [WaitGroup](https://pkg.go.dev/sync#WaitGroup.Add)을 재사용해 다음 묶음의 작업을 기다릴 때는, 이전 묶음의 모든 `Wait()`가 반환된 뒤에 해야 합니다.

**두 goroutine이 같은 `WaitGroup`을 기다리고 있다면, 마지막 `Done()`은 누구를 깨울까요?** 둘 다 깨웁니다. [`WaitGroup` 구현](https://github.com/golang/go/blob/go1.26.4/src/sync/waitgroup.go#L104-L214)을 보면, 완료되지 않은 작업이 몇 개인지와 기다리는 쪽이 몇 명인지를 따로 기록합니다. `Wait()`를 호출했을 때 작업 수가 아직 0이 아니면 호출자는 자신을 등록하고 세마포어로 기다립니다. 마지막 작업이 카운터를 0으로 줄이면, 등록된 인원 수만큼 대기자를 하나씩 깨웁니다.

### WaitGroup으로 모든 작업의 완료를 기다리면 동시 append도 안전합니까?

goroutine 3개가 각각 상품 3개에 대해 10% 할인된 가격을 계산한다고 합시다. 각 goroutine은 계산을 마치면 `prices = append(prices, price)`를 한 번씩 실행하고, 마지막에 `wg.Wait()`를 호출합니다. 가격 3개가 모두 들어 있다고 보장할 수 있을까요?

보장할 수 없습니다. **`WaitGroup`은 호출자가 모든 작업의 완료를 기다리게 해 줄 뿐, 작업들은 여전히 동시에 실행될 수 있습니다.** 여러 goroutine이 같은 슬라이스 변수를 동시에 읽고 쓰면 데이터 경쟁이 생깁니다. `make([]int, 0, 3)`으로 자리 3개를 미리 확보해 두더라도, 작업 3개가 모두 길이 0을 읽고 기반 배열의 첫 번째 위치에 쓸 수 있습니다.

![동시 append는 인덱스 0을 두고 다툴 수 있습니다. 길이를 미리 3으로 두고 각자 인덱스 하나씩 쓰면 90, 180, 270이 차례로 나옵니다](./images/waitgroup-append.svg)

상품이 몇 개인지 미리 알고 있다면 슬라이스의 **길이**도 상품 수로 설정해 두고, 각 작업이 인덱스에 맞춰 직접 쓰게 할 수 있습니다.

```go
original := []int{100, 200, 300}
prices := make([]int, len(original))

var wg sync.WaitGroup
for i, price := range original {
    wg.Go(func() {
        prices[i] = price * 9 / 10
    })
}
wg.Wait()
fmt.Println(prices) // [90 180 270]
```

이 코드에서는 슬라이스의 길이와 용량을 바꾸는 사람이 없습니다. 마지막 상품이 가장 먼저 계산을 마치더라도 270은 `prices[2]`에 기록되므로, 출력 순서는 입력 순서와 같습니다.

예제는 Go 1.22부터 적용된 루프 변수 의미론을 사용합니다. `:=`로 선언한 `i`와 `price`는 매 반복마다 자기만의 복사본을 가집니다. 슬라이스가 기반 배열을 공유하는 예와 루프 변수에 관한 예는 [Go 기초 자주 나오는 면접 질문 정리](./go-basic-questions.md)에서 볼 수 있습니다.

## channel

### 버퍼가 있는 channel과 없는 channel은 어떻게 다릅니까?

`make(chan int)`로 만든 것은 버퍼 없는 channel이며, 송신자와 수신자가 짝을 이뤄야 통신이 완료됩니다. `make(chan int, 2)`로 만든 것은 버퍼 있는 channel이며, 아직 수신되지 않은 값을 최대 두 개까지 임시로 보관할 수 있습니다.

```go
ch := make(chan int, 2)
ch <- 10
ch <- 20
fmt.Println(len(ch), cap(ch)) // 2 2
fmt.Println(<-ch, <-ch)       // 10 20
```

출력하기 전에 `ch <- 30`을 한 줄 더 쓰면 어떻게 될까요?

앞의 두 번 송신으로 버퍼가 가득 찼습니다. 세 번째 송신은 누군가 데이터를 꺼내 가야 계속할 수 있습니다. 프로그램 전체에 이 goroutine 하나뿐이라면 아래의 두 번 수신까지 도달하지 못하고 데드락에 빠집니다.

**버퍼 없는 channel에서 송신이 성공했다면, 상대방이 작업 처리를 끝냈다는 뜻일까요?** 상대방이 그 값을 받았다는 것만 알 수 있습니다. 예를 들어 상대방이 메일 작업을 받았다고 해도, 이후 메일 서버에 연결하고 메일을 보내는 일이 남아 있습니다. 메일 발송 결과를 알고 싶다면 상대방이 처리 결과를 다시 돌려보내게 해야 합니다.

### channel의 내부 구현은 어떻게 되어 있습니까? 송신할 때마다 먼저 버퍼에 써야 합니까?

Go 1.26 기준으로 런타임은 [`hchan`](https://go.dev/src/runtime/chan.go)으로 channel을 나타냅니다. 송신 과정을 볼 때는 아래 필드들이 중요합니다.

| 필드                        | 역할                                       |
| --------------------------- | ------------------------------------------ |
| `buf`, `dataqsiz`, `qcount` | 원형 버퍼의 주소, 용량, 현재 원소 개수     |
| `sendx`, `recvx`            | 다음에 버퍼에 쓸 위치와 읽을 위치          |
| `sendq`, `recvq`            | 송신 대기 큐와 수신 대기 큐                |
| `lock`                      | channel 내부의 공유 상태를 보호            |

위의 용량 2짜리 `ch`를 다시 사용하고, 아직 닫히지 않았다고 가정합니다. G1이 `ch <- 10`을 실행하면 런타임은 먼저 `recvq`에 기다리는 쪽이 있는지 봅니다. G2가 이미 기다리고 있다면 10을 G2에게 직접 넘겨주므로, 먼저 버퍼에 썼다가 꺼내는 단계를 건너뜁니다.

기다리는 수신자가 없을 때에야 버퍼에 빈자리가 있는지 봅니다. 빈자리가 있으면 10을 써 넣고 `sendx`와 `qcount`를 갱신합니다. 버퍼가 가득 찼다면 G1은 `sendq`에 들어가 줄을 서야 합니다.

![G1이 10을 보낼 때 수신자가 있으면 그에게 직접 넘기고, 없으면 비어 있는 버퍼 슬롯에 씁니다. 두 슬롯이 모두 차 있으면 G1이 블록됩니다](../images/oss/github/javaguide/go/channel-send.webp)

그림의 마지막 경우에서는 버퍼에 이미 1과 2가 들어 있습니다. G1이 줄을 서기 전이든 후든 `len(ch)`는 2입니다. `len(ch)`는 버퍼 안의 원소만 세기 때문에, 송신을 기다리는 goroutine이 있는지는 알려 주지 못합니다. 버퍼 없는 channel의 길이는 항상 0입니다.

**반대로 버퍼에 10과 20이 이미 있고 `ch <- 30`에서 멈춘 goroutine이 하나 있을 때, `<-ch`를 실행하면 누가 나올까요?**

먼저 10이 나옵니다. 위의 용량 2 예제에서 [런타임](https://github.com/golang/go/blob/go1.26.4/src/runtime/chan.go#L707-L745)은 큐 맨 앞의 10을 수신자에게 넘기고, 송신을 기다리던 30을 방금 비워진 슬롯에 넣은 뒤 송신자를 깨웁니다. 원형 버퍼의 머리는 이미 20으로 옮겨 갔으므로, 그다음에는 20, 30 순서로 받게 됩니다.

### nil channel이나 이미 닫힌 channel에 송신·수신하면 어떻게 됩니까?

`var ch chan int`는 변수를 선언했을 뿐이며 제로값은 nil입니다. `make(chan int)`로 만든 버퍼 없는 channel과는 어떻게 다를까요?

| channel 상태        | 송신                                   | 수신                                                           | `close` 호출 |
| ------------------- | -------------------------------------- | -------------------------------------------------------------- | ------------ |
| nil                 | 영원히 블록                            | 영원히 블록                                                    | panic        |
| 생성됨, 아직 안 닫힘 | 송신 조건이 되면 송신, 아니면 블록     | 받을 데이터가 있으면 수신, 아니면 블록                         | 닫기 성공    |
| 이미 닫힘           | panic                                  | 버퍼에 남은 값을 먼저 모두 꺼낸 뒤, 즉시 원소 타입의 제로값 반환 | panic        |

받은 값이 0이라면, 송신자가 0을 보냈는지 channel이 이미 닫혔는지 어떻게 구분할까요?

```go
ch := make(chan int, 1)
ch <- 0
close(ch)

v, ok := <-ch
fmt.Println(v, ok) // 0 true
v, ok = <-ch
fmt.Println(v, ok) // 0 false
```

첫 번째 수신 때는 channel이 분명히 이미 닫혔는데 왜 `ok`가 `true`일까요? 이전에 넣어 둔 0을 받았기 때문입니다. **channel이 닫혔고 안의 값도 모두 꺼낸 뒤에야 수신 연산이 `ok == false`를 반환합니다.**

### channel은 반드시 닫아야 합니까? 송신자가 여럿이면 누가 닫습니까?

`close(ch)`는 수신자에게 이후 새 데이터가 없다고 알리는 데 쓰입니다. 수신자가 `for v := range ch`로 계속 읽을 때는 channel이 닫히고 데이터를 다 읽어야 루프가 자연스럽게 끝납니다.

양쪽이 값을 하나만 보내기로 약속했고, 수신자가 한 번 읽고 반환하며 기다리는 다른 사람도 없다면, 이 channel을 굳이 닫을 필요는 없습니다.

여러 goroutine이 같은 channel에 데이터를 보낼 때, 처음 송신을 끝낸 쪽이 channel을 닫아 버리면 다른 쪽이 송신할 때 panic이 납니다. 별도의 goroutine 하나가 모든 송신자가 끝나기를 기다렸다가 한꺼번에 닫게 할 수 있습니다.

```go
results := make(chan int)
var senders sync.WaitGroup

for _, n := range []int{1, 2, 3} {
    senders.Go(func() {
        results <- n * n
    })
}

go func() {
    senders.Wait()
    close(results)
}()

sum := 0
for v := range results {
    sum += v
}
fmt.Println(sum) // 14
```

**`senders.Wait()`와 `close(results)`를 수신 루프 앞에 바로 써서 goroutine 하나를 줄일 수는 없을까요?**

여기서는 안 됩니다. `results`에는 버퍼가 없어서 송신자는 `main`이 결과를 가져가기를 기다리고, `main`은 `Wait()`에서 송신자가 끝나기를 기다리므로 아무도 앞으로 나아갈 수 없습니다.

![main이 먼저 송신자를 기다리면 데드락입니다. 별도 goroutine이 기다렸다가 results를 닫으면 main은 수신하면서 합산할 수 있습니다](./images/channel-close-order.svg)

위 코드의 `main`은 곧바로 수신을 시작할 수 있습니다. 1, 4, 9 중 어느 것이 먼저 도착해도 상관없고, **`close(results)`는 반드시 세 송신자가 모두 보낸 뒤에 해야 합니다.** `sync.Once`로 `close(results)`를 감싸면 최대 한 번만 닫힌다는 것만 보장할 뿐, 이 선후 관계는 보장하지 못합니다.

### channel로 슬라이스를 전달하면, 수신자가 받는 것은 독립된 데이터입니까?

송신할 때는 슬라이스의 값이 복사되지만 기반 배열은 여전히 공유됩니다. 아래 코드는 goroutine을 하나만 쓰고, 송신 후 수신 전에 바이트 하나를 바꿉니다.

```go
ch := make(chan []byte, 1)
buf := []byte("abc")
ch <- buf
buf[0] = 'x'
fmt.Println(string(<-ch)) // xbc
```

받은 값이 왜 `xbc`일까요? 버퍼 슬롯 안의 슬라이스와 `buf`가 같은 배열을 가리키기 때문입니다. 송신하는 줄을 `ch <- bytes.Clone(buf)`로 바꾸면, 뒤의 `buf[0] = 'x'`는 복사본의 데이터를 바꾸지 못합니다.

![송신 후 buf를 수정하면, buf를 그대로 보낼 때는 xbc가 읽히고 bytes.Clone(buf)를 보낼 때는 abc가 읽힙니다](./images/channel-slice.svg)

goroutine 두 개를 쓰는 경우에는, 송신자가 보내자마자 `buf`를 재사용하는데 수신자가 같은 시점에 이 데이터를 읽고 있다면 데이터 경쟁이 생길 수 있습니다.

[Go 메모리 모델](https://go.dev/ref/mem#chan)은 송신 이전의 쓰기가 그 수신을 완료한 뒤의 코드에서 보인다는 것을 보장합니다. 송신이 완료된 뒤의 수정과 수신자의 이후 읽기는 따로 조율해야 합니다. 버퍼 없는 channel로 바꿔도 마찬가지입니다.

네트워크 데이터를 처리할 때 한 구간을 읽을 때마다 복사본을 만들면 오버헤드가 클 수 있습니다. 송신자가 버퍼를 넘긴 뒤에는 더 이상 쓰지 않기로 약속하고, 수신자가 처리를 마치면 channel을 통해 돌려주게 할 수도 있습니다.

이것이 Go에서 흔히 말하는 [통신으로 메모리를 공유한다](https://go.dev/doc/effective_go#sharing)의 한 예입니다. Go의 동시성 설계는 **CSP(Communicating Sequential Processes)** 의 사상을 참고했습니다. 여기서는 두 goroutine이 channel을 통해 누가 그 버퍼를 사용할 수 있는지 조율합니다. 넘겨준 뒤에도 계속 수정할 수 있는지는 컴파일러가 대신 검사해 주지 않습니다.

## select와 여러 channel

### select에서 여러 case가 동시에 준비되면 어느 것을 먼저 실행합니까?

Go의 [`select`](https://go.dev/ref/spec#Select_statements)는 현재 실행할 수 있는 통신 연산 중에서 균등한 의사 난수 방식으로 하나를 고릅니다. 어떤 `case`를 첫 줄에 쓴다고 해서 우선 실행되지는 않습니다.

예를 들어 channel 하나에 이미 결과가 있고, 동시에 요청도 취소되었다고 해 봅시다.

```go
ctx, cancel := context.WithCancel(context.Background())
result := make(chan int, 1)
result <- 99
cancel()

select {
case <-ctx.Done():
    fmt.Println("请求取消") // 요청 취소
case price := <-result:
    fmt.Println(price)
}
```

여기서는 "请求取消"(요청 취소)가 출력될 수도, 99가 출력될 수도 있습니다. 이어서 가격을 바탕으로 다른 조회를 시작해야 한다면, 가격을 받은 뒤 `ctx.Err()`를 한 번 더 확인하면 됩니다. 물론 취소가 이 확인 직후에 일어날 수도 있으므로, 뒤이은 조회에서도 이 `ctx`를 계속 사용해야 합니다.

실행할 수 있는 통신이 하나도 없으면, `default`가 있을 때는 `default`로 가고 없으면 블록되어 기다립니다. `for` 루프 안의 `select`에 빈 `default`를 넣으면 한가할 때도 계속 루프를 돌면서 CPU를 괜히 소모합니다.

### select 가 여러 channel 을 동시에 기다릴 때, 계속 폴링하나요?

위 예제를 조금 바꿔 보겠습니다. 가격은 아직 조회되지 않았고 요청도 취소되지 않았으며, `select` 안에는 `<-result` 와 `<-ctx.Done()` 두 분기만 있습니다. 조회에 200밀리초가 걸린다면, 그동안 goroutine 은 이 두 channel 을 계속 확인할까요?

그렇지 않습니다. Go 1.26.4 에서 다중 `select` 를 처리하는 [`selectgo`](https://github.com/golang/go/blob/go1.26.4/src/runtime/select.go#L167-L401) 를 보면, 이 기다림을 세 단계로 나눌 수 있습니다.

1. **준비 상태 확인.** 런타임은 관련된 channel 에 일정한 순서로 락을 건 뒤, 섞인 순서로 각 분기를 확인합니다. 락을 거는 순서는 데드락을 막기 위한 것이며, 어느 분기가 먼저 실행되는지와는 별개입니다.
2. **대기 등록.** 두 분기 모두 준비되지 않았고 `default` 도 없다면, 두 channel 의 수신 대기 큐에 각각 한 번씩 등록하고 현재 goroutine 을 일시 중단한 뒤 락을 해제합니다. 그림의 기록 A 와 기록 B 는 모두 같은 goroutine, 즉 G1 을 가리킵니다.
3. **깨우기와 정리.** 가격 99 가 먼저 전달되었다고 가정하겠습니다. 송신 측이 기록 A 를 통해 G1 을 깨웁니다. G1 이 실행을 재개한 뒤에는 `ctx.Done()` 에 해당하는 대기 큐에서 기록 B 를 제거해야 합니다.

![두 대기 기록이 모두 G1 을 가리킵니다. 가격이 먼저 도착해 G1 이 기록 A 를 통해 깨어나고, 재개된 뒤 기록 B 를 제거합니다](./images/select-wakeup.svg)

**결과 도착과 요청 취소가 거의 동시에 일어나면 어떻게 될까요?** 양쪽이 찾은 대기 기록은 서로 다르지만, [이 대기를 성공적으로 깨울 수 있는 쪽은 한 곳뿐](https://github.com/golang/go/blob/go1.26.4/src/runtime/chan.go#L902-L918)이므로 `select` 한 번에서는 여전히 하나의 분기만 실행됩니다.

### select 가 default 로 빠졌는데도 송신 구문 안의 함수가 호출되는 이유는 무엇인가요?

이 코드가 몇 줄을 출력하는지 보겠습니다.

```go
ch := make(chan int)
price := func() int {
    fmt.Println("查询价格")
    return 99
}

select {
case ch <- price():
    fmt.Println("发送成功")
default:
    fmt.Println("没人接收")
}
```

출력은 다음과 같습니다.

```text
查询价格
没人接收
```

`select` 에 진입할 때, 각 `case` 에서 사용하는 channel 표현식과 전송할 값은 소스 코드 순서대로 모두 평가됩니다. 여기서는 먼저 `price()` 가 실행되었고, 그 뒤에 버퍼 없는 channel 에 수신자가 없다는 것을 확인하고서 `default` 로 갔습니다. 분기 안의 `fmt.Println("发送成功")` 은 데이터가 실제로 전송되었을 때만 실행됩니다.

`price()` 를 느린 쿼리로 바꾸면, 다른 `case` 가 타임아웃 신호를 기다리고 있더라도 이 쿼리가 반환되어야 선택을 할 수 있습니다. 조회 시간을 제한해야 한다면 타임아웃 조건을 조회 자체에 넘겨 주는 것을 잊지 마세요.

### channel 이 닫힌 뒤 for select 루프의 CPU 사용률이 오히려 높아지는 이유는 무엇인가요?

`select` 로 `a` 와 `b` 에서 동시에 정수를 수신한다고 가정해 보겠습니다. `a` 는 이미 닫혔고 안의 데이터도 다 꺼냈으며, `b` 에는 한참 동안 데이터가 들어오지 않습니다. 이때 `a` 에서 수신하면 매번 즉시 `0, false` 를 얻습니다. `!ok` 를 발견하고 `continue` 를 실행하더라도, `b` 가 아직 준비되지 않았다면 다음 반복에서 또 `a` 가 선택됩니다.

앞에서 nil channel 에서 수신하면 계속 블로킹된다고 했습니다. 이 특성을 이용해, **한쪽을 다 읽으면 그쪽의 지역 변수를 nil 로 설정**하면 이후의 `select` 는 그 분기를 건너뜁니다.

![a 는 닫혔고 다 읽었으며 b 는 아직 준비되지 않았습니다. a 에서 계속 수신하면 루프가 헛돌고, a = nil 로 설정하면 select 는 b 만 기다립니다](./images/select-closed-channel.svg)

```go
func total(a, b <-chan int) int {
    sum := 0
    for a != nil || b != nil {
        select {
        case v, ok := <-a:
            if !ok {
                a = nil
                continue
            }
            sum += v
        case v, ok := <-b:
            if !ok {
                b = nil
                continue
            }
            sum += v
        }
    }
    return sum
}
```

매개변수의 `<-chan int` 는 수신만 허용한다는 뜻입니다. 여기서는 nil 이 아닌 모든 channel 을 송신 측이 결국 닫는다고 약속합니다. 두 쪽을 모두 읽은 뒤에는 루프를 빠져나와야 합니다. 그렇지 않으면 nil channel 두 개만 남아 또다시 영원히 기다리게 됩니다.

### 두 goroutine 이 1부터 6까지 번갈아 출력하게 하려면 어떻게 하나요?

한 goroutine 은 홀수를, 다른 goroutine 은 짝수를 출력합니다. 각자 신호 하나를 기다리게 하고, 출력을 마칠 때마다 상대에게 알립니다.

```go
odd := make(chan struct{})
even := make(chan struct{})
var wg sync.WaitGroup

wg.Go(func() {
    for i := 1; i <= 5; i += 2 {
        <-odd
        fmt.Print(i)
        even <- struct{}{}
    }
})
wg.Go(func() {
    for i := 2; i <= 6; i += 2 {
        <-even
        fmt.Print(i)
        if i < 6 {
            odd <- struct{}{}
        }
    }
})

odd <- struct{}{}
wg.Wait() // 输出 123456
```

첫 번째 신호는 `main` 이 `odd` 로 보냅니다. 짝수를 출력한 뒤 `odd` 로 신호를 보내도록 하여 `i < 6` 이라는 판단을 없애면, 숫자는 모두 출력되겠지만 `wg.Wait()` 이 반환될 수 있을까요?

![5 를 출력한 뒤 홀수 작업이 even 으로 마지막 신호를 보냅니다. 6 을 출력한 뒤 odd 로 보내면 받을 쪽이 없습니다](./images/channel-alternation.svg)

반환되지 않습니다. 5 를 출력하고 나면 홀수 담당 goroutine 은 `even` 으로 신호를 보낸 뒤 종료됩니다. 6 을 출력한 뒤 `odd` 로 신호를 보내면, 누가 그것을 받을까요?

## Context 와 goroutine 누수

### Context 는 어디에 쓰나요? cancel 을 호출하면 goroutine 이 멈추나요?

요청이 하나 들어오면 백엔드는 데이터베이스를 조회하고 다른 서비스를 호출하며, 병렬 처리를 위해 goroutine 여러 개를 띄울 수도 있습니다. 호출자가 이미 요청을 취소했다면, 이 작업들에 멈춰도 된다는 것을 어떻게 알릴까요?

Go 의 [`context.Context`](https://pkg.go.dev/context#Context) 는 호출 체인을 따라 취소 신호, 마감 시간, 요청과 관련된 데이터를 전달할 수 있습니다. 흔히 보는 `ctx context.Context` 는 보통 함수의 첫 번째 매개변수입니다.

| 메서드       | 역할                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------- |
| `Done()`     | 읽기 전용 channel 을 반환하며, 취소되면 닫힙니다. 절대 취소되지 않는 Context 는 nil 을 반환할 수 있습니다 |
| `Err()`      | 아직 취소되지 않았으면 nil 을 반환하고, 취소된 뒤에는 `context.Canceled` 또는 `context.DeadlineExceeded` 를 반환합니다 |
| `Deadline()` | 마감 시간과 마감 시간이 설정되었는지 여부를 반환합니다                                            |
| `Value(key)` | 현재 요청과 관련된 값을 가져옵니다                                                                |

```go
ctx, cancel := context.WithCancel(context.Background())
exited := make(chan struct{})

go func() {
    defer close(exited)
    <-ctx.Done()
    fmt.Println(ctx.Err()) // context canceled
}()

cancel()
<-exited
```

이 코드에서 `cancel()` 은 취소 알림을 보내고, `<-exited` 는 goroutine 이 뒷정리를 마칠 때까지 기다립니다. 마지막 줄을 지우면 `main` 이 출력하기도 전에 반환될 수 있습니다.

**`cancel()` 은 goroutine 을 강제로 종료하지도, 종료를 기다리지도 않습니다.** goroutine 이 시간이 오래 걸리는 계산을 하고 있다면 적절한 위치에서 `ctx.Err()` 를 확인해야 합니다. 네트워크 요청에 막혀 있다면 네트워크 호출도 취소를 감지할 수 있게 해야 합니다.

### 자식 Context 하나를 취소하면 부모 Context 나 다른 자식 Context 에 영향을 주나요?

상품 상세 페이지에서는 가격과 추천 상품을 조회합니다. 가격은 반드시 조회되어야 하고, 추천 상품은 오래 걸려도 조회되지 않으면 이번 조회를 포기합니다. 추천 상품 쪽만 취소할 수 있을까요?

가능합니다. 두 조회에 각각 자식 Context 를 파생시키면, 취소 신호는 부모 Context 에서 아래로 전달됩니다. 직접 해 보겠습니다.

```go
parent, stop := context.WithCancel(context.Background())
defer stop()

price, stopPrice := context.WithCancel(parent)
defer stopPrice()
recommend, stopRecommend := context.WithCancel(parent)
defer stopRecommend()

stopRecommend()
fmt.Println(parent.Err(), price.Err(), recommend.Err())

stop()
fmt.Println(parent.Err(), price.Err(), recommend.Err())
```

출력은 다음과 같습니다.

```text
<nil> <nil> context canceled
context canceled context canceled context canceled
```

각 줄의 두 번째 값, 즉 `price.Err()` 를 보세요. `stopRecommend()` 를 호출한 뒤에도 nil 이고, `stop()` 으로 부모 요청을 취소하고 나서야 가격 조회도 따라서 취소됩니다.

![stopRecommend() 는 추천 조회만 취소하고, stop() 으로 부모 요청을 취소하면 가격 조회도 취소됩니다](./images/context-cancel.svg)

코드에서 이미 호출한 취소 함수를, 반환할 때 `defer` 로 한 번 더 실행해도 안전합니다.

**부모 Context 에 500 ms 만 남았는데 자식 Context 에 1초 타임아웃을 설정하면, 자식 작업은 1초를 더 기다릴 수 있나요?**

기다릴 수 없습니다. `context.WithTimeout` 은 얼마나 기다릴 수 있는지를 지정하고, [`context.WithDeadline`](https://pkg.go.dev/context#WithDeadline) 은 언제까지 기다릴지를 직접 지정합니다. 두 방식 모두 부모 Context 의 마감 시간 제한을 받습니다. 작업이 일찍 끝나면 반환된 취소 함수를 호출해 리소스를 해제하는 것을 잊지 마세요.

HTTP 서비스에서는 보통 [`r.Context()`](https://pkg.go.dev/net/http#Request.Context) 에서 요청의 Context 를 가져옵니다. 인터페이스를 호출할 때는 이것을 `http.NewRequestWithContext` 에 넘기고, 데이터베이스를 조회할 때는 `db.QueryContext` 에 넘기면, 요청이 취소될 때 기다리고 있던 호출도 일찍 끝날 기회를 얻습니다. 중간에 `context.Background()` 로 바꾸면 이 취소 체인이 끊어집니다. 자세한 내용은 백엔드 편의 [인터페이스가 800 ms 만 허용하고 하위 서비스 세 개를 호출할 때, 타임아웃은 어떻게 설정하나요?](./go-backend-questions.md#api-응답-시간이-800-ms로-제한되어-있고-하위-서비스-세-곳을-호출한다면-타임아웃은-어떻게-설정해야-할까요)를 참고하세요.

### Context 는 어떤 값을 전달할 수 있나요? 여러 goroutine 이 공유해도 되나요?

같은 Context 를 여러 goroutine 에 넘길 수 있습니다. 예를 들어 같은 요청의 여러 로그에 요청 ID 를 붙이고 싶다면, [`context.WithValue`](https://pkg.go.dev/context#WithValue) 로 ID 를 넣을 수 있습니다.

```go
type requestIDKey struct{}

ctx := context.WithValue(context.Background(), requestIDKey{}, "req-42")
id, ok := ctx.Value(requestIDKey{}).(string)
fmt.Println(id, ok) // req-42 true
```

`context.WithValue` 에 넘기는 key 는 nil 일 수 없고, 타입은 비교 가능해야 합니다. 여기서는 패키지 안에서만 쓰는 타입을 정의해, 여러 패키지가 `"id"` 같은 문자열을 key 로 써서 서로 덮어쓰는 일을 피했습니다. 상품 ID, 구매 수량처럼 업무상 필수인 매개변수는 함수 시그니처에 직접 쓰는 편이 더 명확합니다.

**`child := context.WithValue(ctx, requestIDKey{}, "req-43")` 을 또 한 번 호출하면, 원래의 요청 ID 가 바뀌나요?**

`child` 에서 읽으면 `req-43` 을 얻습니다. `ctx` 에서 읽으면 여전히 `req-42` 입니다. 표준 라이브러리의 [`WithValue`](https://github.com/golang/go/blob/go1.26.4/src/context/context.go#L727-L806) 는 호출할 때마다 새 계층을 만들고 부모 Context 에 대한 참조를 유지합니다. 조회할 때는 현재 계층에서 위로 올라가며, 처음 일치하는 key 를 만나면 반환합니다. 자식 Context 에 같은 이름의 key 가 저장되어 있어도 부모 Context 의 값은 그대로 남아 있습니다.

Context 자체는 동시에 사용할 수 있습니다. 그 안에 일반 `map` 을 넣었다면, 이 `map` 을 동시에 읽고 쓸 때는 여전히 동기화가 필요합니다.

### goroutine 누수란 무엇인가요? 첫 번째 조회 결과만 취하면 나머지 goroutine 은 어떻게 되나요?

처음의 그 문제로 돌아가겠습니다. 복제본 B 를 조회하는 goroutine 이 먼저 가격을 조회했지만, 결과를 보내기도 전에 호출자가 복제본 A 의 99 위안을 받고 반환했다고 가정하겠습니다. 이때 B 쪽에서 결과를 보내면 누가 받을까요?

두 goroutine 이 각각 한 번씩 전송을 시도하고, 호출자는 한 번만 수신합니다. channel 에 버퍼가 없으므로 두 조회가 모두 반환되고 나면 반드시 한 goroutine 은 결과를 보내는 줄에서 멈춰 버립니다.

**한 goroutine 이 더 이상 작업을 계속할 필요가 없는데도 계속 종료하지 못하는 것, 이것이 goroutine 누수의 한 가지 형태입니다.** 요청마다 하나씩 남으면, 서비스가 오래 실행될수록 전송을 기다리는 goroutine 이 늘어납니다. 원래는 회수될 수 있는 데이터를 계속 참조하고 있을 수도 있습니다.

가장 간단한 수정은 결과 channel 에 버퍼를 주는 것입니다. 여기서는 전송이 두 번뿐이고 호출자가 값 하나는 반드시 꺼내 가므로, 용량 1 이면 남는 결과 하나를 담을 수 있습니다. **호출자가 타임아웃 후에 하나도 꺼내지 않을 수 있다면 어떨까요?** 그러면 용량 1 로는 부족합니다. 용량을 2 로 늘려도, 다른 복제본은 이미 쓸모없어진 조회를 계속 수행하고 있을 수 있습니다.

방법을 바꿔 보겠습니다. 첫 번째 결과를 받으면 다른 조회에 멈추라고 알립니다. 다른 쪽이 이미 조회를 마치고 결과를 보내려 기다리고 있다면, 그쪽에도 종료할 기회를 줘야 합니다.

```go
func first(parent context.Context,
    query func(context.Context, string) (int, error),
) (int, error) {
    type result struct {
        price int
        err   error
    }
    ctx, cancel := context.WithCancel(parent)
    defer cancel()

    out := make(chan result)
    for _, replica := range []string{"A", "B"} {
        go func() {
            price, err := query(ctx, replica)
            select {
            case out <- result{price, err}:
            case <-ctx.Done():
            }
        }()
    }

    select {
    case r := <-out:
        return r.price, r.err
    case <-ctx.Done():
        return 0, ctx.Err()
    }
}
```

이번에도 호출자가 A 의 99 위안을 먼저 받았다고 가정하겠습니다. `first` 는 반환하기 전에 `cancel()` 을 실행합니다. B 쪽은 이미 가격을 조회하고 `out` 으로 보내려고 기다리고 있더라도 `<-ctx.Done()` 분기를 통해 종료할 수 있습니다.

![호출자는 A 의 결과만 받습니다. B 가 직접 전송하면 계속 블로킹되지만, select 로 취소 신호도 함께 기다리면 종료할 수 있습니다](./images/first-result.svg)

**B 가 아직 `query` 안에서 막혀 있다면 어떨까요?** 그러면 결과를 보내는 `select` 에는 도달하지도 못했으므로, `query` 자체가 취소를 지원해야 합니다. 비슷한 문제는 파이프라인 처리에서도 나타나며, Go 공식 문서 [Pipelines and cancellation](https://go.dev/blog/pipelines) 에 더 자세한 예가 있습니다.

문제에는 확인해 볼 조건이 하나 더 있습니다. 위 코드는 **가장 먼저 받은 결과**를 취하며, 여기에는 에러도 포함됩니다. 가장 먼저 성공한 결과를 취해야 한다면, 첫 번째 복제본이 에러를 냈을 때 다른 복제본이 성공하거나 실패하거나 요청이 취소될 때까지 기다려야 합니다.

### 위의 goroutine 누수를 발견하려면 테스트를 어떻게 작성해야 하나요?

`price == 99` 만 검사하면 문제가 있는 구현도 통과할 수 있습니다. 조회를 즉시 99 를 반환하는 함수로 바꾸고, Go 1.25 에서 정식으로 표준 라이브러리에 들어온 [`testing/synctest`](https://pkg.go.dev/testing/synctest) 로 테스트해 보겠습니다.

Go 1.26 모듈에 `first_test.go` 를 새로 만듭니다. 빈 디렉터리에서 실험한다면 먼저 `go mod init example.com/first` 를 실행해도 됩니다. 파일 맨 위에 `package first` 를 쓰고 `context`, `testing`, `testing/synctest` 를 import 한 다음, 위의 `first` 함수와 아래 테스트를 모두 넣고 `go test -run TestFirst` 를 실행합니다.

```go
func TestFirst(t *testing.T) {
    synctest.Test(t, func(t *testing.T) {
        query := func(context.Context, string) (int, error) {
            return 99, nil
        }
        price, err := first(context.Background(), query)
        if err != nil || price != 99 {
            t.Fatalf("price = %d, err = %v", price, err)
        }
    })
}
```

결과를 보내는 `select` 전체를 `out <- result{price, err}` 한 줄로 바꾸고 다시 실행해 보세요. 가격 검사는 여전히 통과하지만, 테스트가 데드락을 보고합니다. `synctest.Test` 는 테스트 범위 안에서 시작된 goroutine 이 모두 종료될 때까지 기다리는데, 두 번째 송신자가 이미 사라진 수신자를 계속 기다리고 있기 때문입니다.

이 테스트는 예제의 channel 블로킹을 재현합니다. 실제 데이터베이스와 네트워크 요청이 취소에 제때 반응하는지는 따로 검증해야 합니다.

## 락과 동시성 안전

### Mutex와 RWMutex는 무엇이 다른가요? 읽기가 많고 쓰기가 적으면 무조건 읽기-쓰기 잠금을 써야 하나요?

`sync.Mutex`는 상호 배제 잠금(뮤텍스)입니다. 같은 시각에 하나의 goroutine만 이 잠금을 가질 수 있고, 잠금을 얻으려는 다른 goroutine은 잠금이 해제될 때까지 기다려야 합니다.

[`sync.RWMutex`](https://pkg.go.dev/sync#RWMutex)는 읽기와 쓰기를 나눕니다. 여러 읽기 작업이 동시에 읽기 잠금을 가질 수 있고, 쓰기 잠금은 독점적입니다. 예를 들어 캐시를 읽을 때는 `RLock`과 `RUnlock`을, 캐시를 갱신할 때는 `Lock`과 `Unlock`을 사용합니다.

A가 이미 읽기 잠금을 얻었고, B는 쓰기 잠금을 기다리는 중이며, 이때 C도 `RLock()`을 호출했다고 가정해 봅시다. **A가 읽기 잠금을 해제하면 C는 바로 읽을 수 있을까요?**

![B가 이미 쓰기 잠금을 기다리고 있으면, 나중에 온 C는 B가 쓰기 잠금을 해제할 때까지 기다려야 읽기 잠금을 얻을 수 있습니다](./images/rwmutex-writer.svg)

B가 쓰기를 마치고 잠금을 해제할 때까지 기다려야 합니다. 그렇지 않으면 새로운 읽기 작업이 계속 들어오는 한 B는 쓰기 잠금을 영영 얻지 못할 수 있기 때문입니다.

C 대신 이미 읽기 잠금을 가진 A가 `RLock()`을 한 번 더 호출하면 어떻게 될까요? A는 읽기 잠금을 쥔 채 B를 기다리고, B는 A가 읽기 잠금을 해제하기를 기다리므로 아무도 앞으로 나아가지 못합니다. 읽기 잠금을 재귀적으로 걸면 반드시 성공할 것이라고 기대해서는 안 되는 이유입니다. 읽기 잠금을 쓰기 잠금으로 곧바로 업그레이드할 수도 없습니다.

**읽기가 많고 쓰기가 적다는 것은 읽기-쓰기 잠금을 고를 때 고려할 요소 중 하나일 뿐입니다.** 임계 구역에서 정수 하나만 읽는다면, 읽기 잠금 상태를 관리하는 비용이 동시 읽기로 얻는 이득을 상쇄할 수도 있습니다. 실제 읽기/쓰기 비율과 동시성 수준으로 벤치마크를 해 보는 것이 좋습니다.

놓치기 쉬운 세부 사항이 하나 더 있습니다. `Mutex`와 `RWMutex`는 처음 사용한 뒤에는 복사하면 안 됩니다. 예를 들어 캐시 구조체가 잠금 하나와 `map` 하나를 가지고 있는데 메서드를 값 리시버로 작성하면, 호출할 때마다 잠금은 복사되지만 내부의 `map`은 여전히 같은 것입니다. 여러 goroutine이 각자 따로 복사된 잠금을 들고 있다면 같은 데이터를 어떻게 보호할 수 있을까요? 이런 메서드에는 포인터 리시버를 사용해야 합니다.

### Mutex가 해제되면 가장 오래 기다린 goroutine이 반드시 먼저 잠금을 얻나요?

A가 캐시를 갱신하는 중이고, B가 같은 `sync.Mutex`의 대기 큐 맨 앞에 있다고 가정합니다. A가 막 잠금을 해제했을 때 C도 캐시를 갱신하러 왔습니다. **C가 B보다 먼저 잠금을 얻을 수 있을까요?**

가능합니다. Go 1.26.4의 [`Mutex` 구현](https://github.com/golang/go/blob/go1.26.4/src/internal/sync/mutex.go#L31-L55)에는 두 가지 모드가 있습니다.

- **정상 모드.** 깨어난 B는 여전히 C와 경쟁해야 합니다. C는 이미 CPU에서 실행 중이고 B는 아직 스케줄링되지 않았을 수 있어서, C가 먼저 잠금을 얻을 수 있습니다. B가 잠금을 얻지 못하면 다시 줄을 서야 하는데, 이때는 큐의 맨 앞에 놓입니다. 일시 중단과 깨우기의 비용을 줄이기 위해, 조건이 맞으면 잠금을 얻으려는 goroutine이 잠시 스핀(spin)하며 잠금이 해제되기를 기다리기도 합니다.
- **기아(starvation) 모드.** B가 깨어났을 때 이미 1밀리초 넘게 기다린 상태이고, 다시 잠금을 얻으려 했는데 여전히 다른 쪽이 잠금을 쥐고 있다면 기아 모드가 발동될 수 있습니다. 이 모드에서는 잠금을 해제할 때 잠금을 큐 맨 앞의 대기자에게 곧바로 넘기고, 새로 온 goroutine은 큐 맨 뒤에서 줄을 섭니다.

![A가 잠금을 해제한 뒤, 정상 모드에서는 깨어난 B가 C에게 추월당할 수 있습니다. 기아 모드에서는 잠금이 큐 맨 앞의 B에게 바로 넘어가고, C는 줄을 서서 기다립니다](../images/oss/github/javaguide/go/mutex-handoff.webp)

잠금을 넘겨받은 goroutine이 마지막 대기자이거나 대기 시간이 이 임계값을 넘지 않았다면, 잠금은 [정상 모드로 되돌아갑니다](https://github.com/golang/go/blob/go1.26.4/src/internal/sync/mutex.go#L149-L168). 여기서 **1밀리초는 런타임이 모드를 전환할 때 쓰는 임계값**일 뿐이므로, 비즈니스 코드에서 `Lock()` 한 번이 최대 1밀리초만 기다린다고 추론해서는 안 됩니다.

### count++는 왜 원자적 연산이 아닌가요? atomic을 쓰면 해결되나요?

두 goroutine이 동시에 방문 횟수에 1을 더한다고 가정합니다. 둘 다 10을 읽고, 각각 1을 더한 뒤 둘 다 11을 써넣으면 한 번이 누락됩니다.

요청 횟수만 따로 집계한다면 [`atomic.Int64`](https://pkg.go.dev/sync/atomic#Int64)를 사용할 수 있습니다.

```go
var count atomic.Int64
var wg sync.WaitGroup

for range 100 {
    wg.Go(func() {
        count.Add(1)
    })
}
wg.Wait()
fmt.Println(count.Load()) // 100
```

`count.Add(1)`을 `count.Store(count.Load() + 1)`로 바꿔도 반드시 100이 출력될까요?

그렇지 않습니다. `Load`와 `Store`는 각각 원자적 연산이지만, 두 goroutine이 상대가 값을 써넣기 전에 모두 10을 읽었다면 이후 둘 다 11을 써넣게 됩니다.

![두 작업이 각각 1을 더해도 count++나 따로 실행한 Load와 Store에서는 10이 11로만 바뀔 수 있지만, Add(1)을 쓰면 12가 됩니다](../images/oss/github/javaguide/go/counter-atomicity.webp)

`Add(1)`은 읽기, 더하기, 쓰기를 하나의 원자적 연산으로 묶으므로 이런 누락이 생기지 않습니다. 주문 시 판매 가능 재고를 차감하면서 잠금 재고를 늘려야 하는 경우라면, 이 두 필드를 어떻게 함께 보호할지, 예를 들어 같은 임계 구역에서 갱신할지를 고민해야 합니다.

### sync.Map과 일반 map에 잠금을 거는 방식 중 무엇을 골라야 하나요?

대부분의 비즈니스 코드에서는 일반 `map`에 잠금을 함께 쓰는 것으로 충분합니다. 예를 들어 캐시를 갱신할 때 제거 순서도 함께 관리해야 한다면, 같은 잠금으로 두 데이터를 보호하는 편이 편리하고, key와 value의 타입도 컴파일 시점에 검사할 수 있습니다.

[`sync.Map`](https://pkg.go.dev/sync#Map)은 두 가지 시나리오에 맞춰 최적화되어 있습니다.

- 각 key를 한 번만 쓰고 이후 여러 번 읽는 경우. 예를 들어 늘어나기만 하고 줄어들지 않는 캐시가 있습니다.
- 여러 goroutine이 서로 다른 key 묶음을 각자 읽고 쓰며, 서로 건드리는 key가 거의 겹치지 않는 경우.

면접관이 내부 구현을 묻는다면 버전에 유의해야 합니다. 예전에 흔히 말하던 `read`와 `dirty` 두 테이블은 옛 구현입니다. Go 1.24에서 기본 구현이 바뀌었고, Go 1.26의 [`sync.Map` 소스 코드](https://go.dev/src/sync/map.go)에서는 해시 접두사 트리(`HashTrieMap`)를 사용합니다.

예를 들어 `Load`는 key의 해시값에서 한 번에 몇 비트씩 꺼내, 트리의 어느 가지로 내려가 찾을지 결정합니다. [`LoadOrStore`로 새 key를 삽입](https://go.dev/src/internal/sync/hashtriemap.go)할 때는 먼저 삽입할 위치를 찾고, 그 위치를 관리하는 내부 노드를 잠근 뒤, 삽입할 수 있는지 다시 확인합니다. 두 key가 서로 다르더라도 삽입 위치가 같은 내부 노드의 관리 아래에 있다면 같은 잠금을 두고 경쟁할 수 있습니다.

**`sync.Map`으로 페이지별 방문 횟수를 집계할 때, 먼저 `Load`하고 1을 더한 다음 `Store`해도 될까요?** 앞의 문제와 마찬가지로, 두 연산 사이에 다른 쪽이 이 key를 갱신할 수 있습니다. 페이지별 카운터를 저장해 두고, 모든 goroutine이 같은 카운터에 원자적 덧셈을 하도록 만들 수 있습니다.

```go
var views sync.Map
var wg sync.WaitGroup
for range 100 {
    wg.Go(func() {
        v, _ := views.LoadOrStore("/go", new(atomic.Int64))
        v.(*atomic.Int64).Add(1)
    })
}
wg.Wait()

v, _ := views.Load("/go")
fmt.Println(v.(*atomic.Int64).Load()) // 100
```

여기서는 집계하는 동안 카운터를 삭제하거나 교체하지 않기로 약속합니다. `LoadOrStore`는 key가 없으면 주어진 값을 저장하고, 실제로 저장된 값을 반환합니다. 여러 goroutine이 `"/go"`에 동시에 처음 접근하더라도 모두 같은 카운터를 얻게 됩니다.

다만 호출할 때마다 `new(atomic.Int64)`가 먼저 평가됩니다. 비용이 큰 초기화 함수로 바꾼다면, `LoadOrStore`는 그 함수가 한 번만 실행된다는 것을 보장해 주지 않습니다.

### sync.Once의 초기화가 실패하면 다음 호출에서 재시도하나요?

재시도하지 않습니다. 같은 `sync.Once`에서 `Do`에 전달한 함수는 한 번만 실행됩니다. 동시에 `Do`를 호출한 다른 goroutine도 이번 실행이 끝나야 반환됩니다.

```go
var once sync.Once
var err error
for range 2 {
    once.Do(func() {
        fmt.Println("加载配置") // 설정 로드
        err = errors.New("读取失败") // 읽기 실패
    })
    fmt.Println(err)
}
```

출력은 다음과 같습니다.

```text
加载配置
读取失败
读取失败
```

(출력 내용은 각각 "설정 로드", "읽기 실패", "읽기 실패"라는 뜻입니다.)

여기서는 `err`를 반복문 밖에 선언했기 때문에, 두 번 모두 첫 번째 초기화에서 발생한 오류를 읽을 수 있습니다. 반복문에 들어갈 때마다 `err`를 새로 선언하면, 두 번째 `Do` 호출에서 전달한 함수는 실행되지 않고 새 `err`는 계속 nil이 됩니다. 그러면 호출하는 쪽은 오히려 초기화가 성공했다고 착각하게 됩니다.

초기화 함수에서 panic이 발생하면 어떻게 될까요? 바깥에서 panic을 잡더라도 [`Once.Do`](https://pkg.go.dev/sync#Once.Do)는 이번 호출이 끝난 것으로 간주합니다. 일시적인 네트워크 장애 뒤에 설정을 다시 가져와야 하는 시나리오라면, 재시도와 초기화 상태를 직접 처리해야 합니다.

**CAS(비교 후 교환) 한 번으로 "설정 로드됨"을 false에서 true로 바꾸고, 성공한 쪽이 로드하도록 하면 안 될까요?**

A가 성공적으로 값을 바꾸고 막 파일을 읽기 시작했는데, B가 표시가 이미 true인 것을 보고 바로 반환한다고 가정해 봅시다. 이때 A는 아직 파일 내용을 읽어 오지 못했으므로, B가 얻은 설정은 여전히 제로 값일 수 있습니다.

[`Once.Do`](https://github.com/golang/go/blob/go1.26.4/src/sync/once.go#L51-L80)는 먼저 원자적 연산으로 완료 표시를 확인합니다. 완료되지 않았다면 잠금을 걸고 한 번 더 확인합니다. A는 초기화 함수를 다 실행한 뒤에야 완료 표시를 설정하고 잠금을 해제합니다. 이렇게 하면 B가 `Do`에서 반환될 때는 A의 초기화 함수가 이미 실행을 마친 상태입니다.

### 데이터 경쟁은 어떻게 찾나요? go test -race를 통과하면 반드시 안전한가요?

두 goroutine이 같은 메모리 위치에 접근하고, 그중 적어도 하나가 쓰기이며, 잠금이나 channel 등으로 필요한 선후 관계를 만들어 두지 않았다면 데이터 경쟁이 생길 수 있습니다. 앞에서 말한 동시 `append`나 일반 변수에 대한 동시 `count++`가 모두 그 예입니다.

프로젝트에서 다음 명령을 실행할 수 있습니다.

```bash
go test -race ./...
```

[Go의 데이터 경쟁 탐지기](https://go.dev/doc/articles/race_detector)는 문제를 발견하면 충돌한 접근의 호출 스택과, 관련된 goroutine이 어디서 생성되었는지를 출력합니다. 먼저 읽기와 쓰기가 일어난 두 곳의 코드를 대조해 어떤 변수를 공유하고 있는지 확인한 다음, 둘이 같은 동기화 규칙을 따르고 있는지 살펴봅니다.

명령에서 오류가 나오지 않더라도 다음 두 가지 경우는 주의해서 봐야 합니다.

- 테스트가 요청 하나만 보내서, 두 요청이 동시에 캐시를 갱신하는 경로는 아예 실행되지 않은 경우. 탐지기는 실행 중에 실제로 발생한 데이터 경쟁만 찾아낼 수 있습니다.
- `count.Store(count.Load() + 1)`은 각 단계가 원자적 연산이라 데이터 경쟁은 없지만, 최종 숫자는 여전히 틀릴 수 있는 경우. 이때는 실제 집계 결과를 검증하는 테스트 단언에 의존해야 합니다.

## 동시성 제어와 작업 협업

### channel로 동시 실행 수를 제한하려면 어떻게 하나요? 코루틴 풀과는 무엇이 다른가요?

이미지 1만 장의 썸네일을 만들어야 하고, 동시에 처리할 수 있는 이미지는 최대 8장이라고 가정합니다. 용량이 8인 channel을 두고, 빈 구조체를 보내 자리 하나를 차지했음을 나타내며, 작업이 끝나면 값을 하나 받아 자리를 반납하면 됩니다.

```go
func resizeAll(files []string, resize func(string)) {
    slots := make(chan struct{}, 8)
    var wg sync.WaitGroup
    for _, file := range files {
        slots <- struct{}{}
        wg.Go(func() {
            defer func() { <-slots }()
            resize(file)
        })
    }
    wg.Wait()
}
```

**`slots <- struct{}{}`를 goroutine 안쪽으로 옮겨도 효과가 같을까요?**

두 방식 모두 `resize`를 동시에 실행하는 작업 수를 제한할 수 있습니다. 다만 안쪽에 두면 1만 개의 goroutine이 이미 모두 시작되고 대부분이 자리를 기다리고 있을 수 있습니다. 바깥에 두면 자리가 다 찼을 때 작업을 제출하는 반복문이 멈춰서 기다립니다.

면접관이 간단한 코루틴 풀을 직접 구현하라고 하면, goroutine 8개를 고정으로 띄워 두고 작업 큐에서 파일을 반복해서 꺼내 가게 하면 됩니다.

```go
func resizeWithPool(files []string, resize func(string)) {
    jobs := make(chan string)
    var wg sync.WaitGroup
    for range 8 {
        wg.Go(func() {
            for file := range jobs {
                resize(file)
            }
        })
    }

    for _, file := range files {
        jobs <- file
    }
    close(jobs)
    wg.Wait()
}
```

앞의 8장이 모두 처리 중이라고 할 때, **9번째 이미지를 제출하면 누가 기다릴까요?** 코루틴 풀의 `jobs`에는 버퍼가 없으므로 8개의 worker가 모두 바쁘면 제출하는 쪽이 `jobs <- file` 줄에서 멈춥니다.

![9번째 이미지를 제출할 때, 먼저 자리를 차지하는 방식은 제출하는 쪽을 막고, 먼저 작업을 시작하는 방식은 새 작업을 막습니다. 코루틴 풀에서는 제출하는 쪽이 놀고 있는 worker가 작업을 받아 가기를 기다립니다](../images/oss/github/javaguide/go/resize-strategies.webp)

그림의 첫 번째와 세 번째 방식은 모두 제출하는 쪽을 막습니다. 차이는 **9번째 이미지를 누가 처리하는가**에 있습니다. `resizeAll`은 자리를 얻은 뒤 새 goroutine을 시작하고, `resizeWithPool`은 이미지를 방금 한가해진 worker에게 넘깁니다. 이미지가 1만 장이더라도 코루틴 풀이 쓰는 것은 이 8개의 goroutine뿐입니다.

위 두 코드는 모두 `resize`를 동시에 안전하게 호출할 수 있고 정상적으로 반환된다고 가정합니다.

제한이 적용되는 범위도 유의해야 합니다. 위 함수를 HTTP 핸들러에 넣으면 요청마다 자기만의 자리 묶음이 생깁니다. 요청 10개가 동시에 들어오면 최대 80장의 이미지가 처리될 수 있습니다. 프로세스 전체에서 최대 8장만 동시에 처리하고 싶다면, 이 요청들이 같은 자리 묶음이나 같은 코루틴 풀을 공유하도록 만들어야 합니다.

### 여러 작업을 동시에 실행하다가 하나가 실패하면, 다른 작업도 멈추게 하려면 어떻게 하나요?

주문 페이지가 상품 정보와 재고를 모두 가져와야 하고, 하나라도 빠지면 오류를 반환해야 한다고 가정합니다. 상품 조회가 실패했다면 재고 조회가 끝나기를 계속 기다리는 것은 의미가 없습니다.

앞에서 본 `WaitGroup`은 기다리는 역할만 합니다. 오류 처리와 취소를 함께 하고 싶다면 Go 확장 라이브러리의 [`errgroup.WithContext`](https://pkg.go.dev/golang.org/x/sync/errgroup#WithContext)를 사용할 수 있습니다.

- `g, ctx := errgroup.WithContext(parent)`로 작업 그룹과 자식 Context를 만듭니다.
- `g.Go`로 `error`를 반환하는 함수 두 개를 각각 시작합니다. 두 조회 모두 이 `ctx`를 사용해야 합니다.
- nil이 아닌 오류를 처음 반환한 작업이 취소를 일으킵니다. 다른 작업은 취소를 감지하면 일찍 끝낼 수 있습니다. `g.Wait()`는 모든 작업이 반환될 때까지 기다린 뒤, 호출자에게 처음 발생한 nil이 아닌 오류를 반환합니다.

상품 조회가 10 ms에 오류를 냈고, 재고 조회는 원래 3초가 걸린다고 가정합니다. **`g.Wait()`는 여전히 3초를 다 기다려야 할까요?**

![상품 조회에서 오류가 난 뒤 재고 작업이 취소에 반응하면 일찍 끝날 수 있지만, 그렇지 않으면 약 3초가 걸릴 수 있습니다. g.Wait()는 재고 작업이 종료되기를 기다립니다](./images/errgroup-wait.svg)

이는 재고 조회가 언제 종료되는지에 달려 있습니다. 타임아웃이 설정되어 있지 않고 Context도 받지 않는 호출을 아직 기다리고 있다면, `g.Wait()`는 계속 기다릴 수밖에 없습니다. 3초를 기다렸더라도 최종적으로 반환되는 것은 상품 조회가 10 ms에 낸 그 오류입니다.

놓치기 쉬운 세부 사항이 하나 더 있습니다. **두 조회가 모두 성공했더라도, `g.Wait()`가 반환될 때 파생된 `ctx`는 취소됩니다.** 이후에 배송비를 조회해야 한다면 여전히 유효한 `parent`를 계속 쓰거나, `parent`에서 새 Context를 파생해서 써야 합니다.
