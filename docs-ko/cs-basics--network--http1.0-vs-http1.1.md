---
title: "HTTP 1.0 vs HTTP 1.1: 지속 연결, 캐시, Host 헤더 등 핵심 차이(애플리케이션 계층)"
description: HTTP/1.0과 HTTP/1.1의 프로토콜 차이를 자세히 비교하고, 지속 연결, 파이프라이닝, 캐시, 상태 코드 확장 등 주요 변경 사항과 실무에 미치는 영향을 다룹니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
head:
  - - meta
    - name: keywords
      content: HTTP/1.0,HTTP/1.1,지속 연결,파이프라이닝,캐시,상태 코드,Host,대역폭 최적화
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/http1.0-vs-http1.1.md

HTTP/1.0과 HTTP/1.1은 이름만 보면 마이너 버전 하나 차이지만, 연결 재사용, 캐시, Host 헤더, 상태 코드, 대역폭 최적화에서 뚜렷한 차이가 있습니다.

이 차이는 단순한 프로토콜 세부 사항이 아닙니다. 브라우저가 요청을 보내는 방식, 서버가 연결을 재사용하는 방식, 캐시가 적용되는 방식, 가상 호스트가 동작하는 방식에 직접 영향을 줍니다.

이 글은 주로 다음 질문에 답합니다.

1. HTTP/1.1은 HTTP/1.0에 비해 어떤 상태 코드를 새로 추가했나요?
2. HTTP/1.0과 HTTP/1.1의 캐시 메커니즘은 어떻게 다른가요?
3. HTTP/1.1은 왜 기본적으로 지속 연결을 지원하나요?
4. Host 헤더와 대역폭 최적화는 각각 어떤 문제를 해결하나요?

시작하기 전에 HTTP 프로토콜을 간단히 되짚어 보겠습니다.

![HTTP: 하이퍼텍스트 전송 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/http-overview.png)

## 응답 상태 코드

HTTP/1.0은 상태 코드를 16종만 정의했습니다. HTTP/1.1에서는 많은 상태 코드가 새로 추가되었고, 오류 응답 상태 코드만 24종이 늘었습니다. 예를 들어 `100 (Continue)`은 클라이언트가 큰 요청 본문을 보내기 전에 서버가 이를 받을 의사가 있는지 확인할 수 있게 해 주고, `206 (Partial Content)`는 범위 요청(range request)의 식별 코드이며, `409 (Conflict)`는 요청이 현재 리소스의 규정과 충돌함을 나타내고, `410 (Gone)`은 대상 리소스가 더 이상 사용할 수 없고 이 상태가 영구적일 가능성이 높으며 서버도 사용 가능한 전달 주소를 알지 못함을 나타냅니다.

## 캐시 처리

캐시 기술은 사용자와 원본 서버 간의 빈번한 상호작용을 피하게 해 주어 네트워크 대역폭을 크게 절약하고 사용자가 정보를 받는 지연 시간을 줄여 줍니다.

### HTTP/1.0

HTTP/1.0이 제공하는 캐시 메커니즘은 매우 단순합니다. 서버는 `Expires` 태그로 응답 본문의 (만료) 시간을 표시하고, `Expires`에 표시된 시간 안에 들어오는 요청은 해당 응답 본문의 캐시를 사용하게 됩니다. 서버가 클라이언트에 처음 반환하는 응답 본문에는 `Last-Modified` 태그가 있는데, 이 태그는 요청된 리소스가 서버에서 마지막으로 수정된 시점을 표시합니다. 요청 헤더에서는 `If-Modified-Since` 태그를 사용하는데, 이 태그는 시간 하나를 나타내며 클라이언트가 서버에 "이 시간 이후에 내가 요청하려는 리소스가 수정된 적이 있나요?"라고 묻는 것입니다. 보통 요청 헤더의 `If-Modified-Since` 값은 그 리소스를 마지막으로 받았을 때 응답 본문에 있던 `Last-Modified` 값입니다.

서버가 요청 헤더를 받아 `If-Modified-Since` 시간 이후로 리소스가 실제로 수정되지 않았다고 판단하면, 클라이언트에 `304 Not Modified` 응답 헤더를 반환합니다. "캐시를 쓸 수 있으니 브라우저에서 가져가세요!"라는 뜻입니다.

서버가 `If-Modified-Since` 시간 이후에 리소스가 수정되었다고 판단하면, 클라이언트에 `200 OK` 응답 본문을 반환하며 새로운 리소스 내용을 함께 보냅니다. "요청하신 것이 수정되었으니 새것을 드립니다"라는 뜻입니다.

![HTTP/1.0에서 Expires와 Last-Modified로 캐시를 검증하는 모습](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/images/http-vs-https/HTTP1.0cache1.png)

![HTTP/1.0에서 캐시가 유효할 때 304 Not Modified를 반환하는 모습](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/images/http-vs-https/HTTP1.0cache2.png)

### HTTP/1.1

HTTP/1.1의 캐시 메커니즘은 HTTP/1.0을 기반으로 유연성과 확장성을 크게 높였습니다. 기본 동작 원리는 HTTP/1.0과 같고, 더 세밀한 기능이 추가되었습니다. 그중 요청 헤더에서 가장 흔히 쓰는 기능이 `Cache-Control`이며, 자세한 내용은 MDN Web 문서 [Cache-Control](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Headers/Cache-Control)을 참고하세요.

## 연결 방식

**HTTP/1.0은 기본적으로 단기 연결(short connection)을 사용합니다.** 즉 클라이언트와 서버가 HTTP 작업을 한 번 할 때마다 연결을 한 번 맺고, 작업이 끝나면 연결을 끊습니다. 클라이언트 브라우저가 접근한 HTML이나 다른 유형의 웹 페이지에 다른 웹 리소스(JavaScript 파일, 이미지 파일, CSS 파일 등)가 포함되어 있으면, 이런 웹 리소스를 만날 때마다 브라우저가 TCP 연결을 새로 맺습니다. 그 결과 수많은 "핸드셰이크 메시지"와 "연결 종료 메시지"가 대역폭을 차지하게 됩니다.

**HTTP/1.0의 리소스 낭비 문제를 해결하기 위해 HTTP/1.1은 기본적으로 지속 연결(long connection) 모드로 최적화되었습니다.** 지속 연결 모드를 쓰는 요청 메시지는 서버에 "연결을 요청합니다. 연결이 성공적으로 맺어진 뒤에도 닫지 말아 주세요"라고 알립니다. 따라서 그 TCP 연결은 계속 열려 있으면서 이후 클라이언트-서버 간 데이터 교환에 사용됩니다. 즉 지속 연결을 쓰면 웹 페이지를 다 연 뒤에도 클라이언트와 서버 사이에서 HTTP 데이터를 전송하는 TCP 연결이 닫히지 않고, 클라이언트가 이 서버에 다시 접근할 때 이미 맺어 둔 그 연결을 계속 사용합니다.

TCP 연결을 계속 유지하는 것도 리소스 낭비이므로, Apache 같은 일부 서버 소프트웨어는 타임아웃 옵션도 지원합니다. 타임아웃 시간 안에 새 요청이 도착하지 않을 때만 TCP 연결이 닫힙니다.

참고로 HTTP/1.0에도 지속 연결 옵션은 있었습니다. 요청 헤더에 `Connection: Keep-Alive`를 넣으면 됩니다. 마찬가지로 HTTP/1.1에서 지속 연결을 원하지 않는다면 요청 헤더에 `Connection: close`를 넣을 수 있으며, 이는 서버에 "지속 연결은 필요 없으니 연결이 성공적으로 맺어진 뒤 닫아도 됩니다"라고 알립니다.

**HTTP 프로토콜의 지속 연결과 단기 연결은 본질적으로 TCP 프로토콜의 지속 연결과 단기 연결입니다.**

**지속 연결을 구현하려면 클라이언트와 서버가 모두 지속 연결을 지원해야 합니다.**

## Host 헤더 처리

도메인 네임 시스템(DNS)은 여러 호스트 이름을 같은 IP 주소에 바인딩할 수 있게 하지만, HTTP/1.0은 이 문제를 고려하지 않았습니다. 리소스 URL이 `http://example1.org/home.html`이라고 하면, HTTP/1.0의 요청 메시지에서는 `GET /home.html HTTP/1.0`을 요청하게 됩니다. 즉 호스트 이름이 들어가지 않습니다. 이런 메시지가 서버에 도착하면 서버는 클라이언트가 요청하려는 실제 주소를 알 수 없습니다.

그래서 HTTP/1.1은 요청 헤더에 `Host` 필드를 추가했습니다. `Host` 필드가 추가된 메시지 헤더는 다음과 같습니다.

```plain
GET /home.html HTTP/1.1
Host: example1.org
```

이렇게 하면 서버는 클라이언트가 요청하려는 실제 주소를 확인할 수 있습니다.

## 대역폭 최적화

### 범위 요청

HTTP/1.1은 대역폭 낭비를 막기 위해 범위 요청(range request) 메커니즘을 도입했습니다. 클라이언트가 파일의 일부만 요청하고 싶거나, 일부만 내려받다가 중단된 파일을 이어서 내려받아야 할 때, HTTP/1.1에서는 요청에 `Range` 헤더를 넣어 데이터의 일부를 요청할 수 있습니다(바이트 단위 데이터만 요청할 수 있습니다). 서버는 `Range` 헤더를 무시할 수도 있고, 몇 개의 `Range` 응답을 반환할 수도 있습니다.

HTTP/1.1 범위 요청의 전형적인 예시입니다.

```http
# 파일의 처음 1024바이트를 가져옵니다
GET /z4d4kWk.jpg HTTP/1.1
Host: i.imgur.com
Range: bytes=0-1023
```

`206 Partial Content` 응답입니다.

```http
HTTP/1.1 206 Partial Content
Content-Range: bytes 0-1023/146515
Content-Length: 1024
…
(바이너리 내용)
```

HTTP 범위 응답 헤더의 필드를 간단히 설명하겠습니다.

- **`Content-Range` 헤더**: 반환된 데이터가 전체 리소스에서 차지하는 위치를 나타내며, 시작 바이트와 끝 바이트, 그리고 리소스의 전체 길이를 포함합니다. 예를 들어 `Content-Range: bytes 0-1023/146515`는 서버가 0번부터 1023번 바이트까지의 데이터(총 1024바이트)를 반환했고, 전체 리소스의 총 길이는 146,515바이트임을 뜻합니다.
- **`Content-Length` 헤더**: 이번 응답에서 실제로 전송된 바이트 수를 나타냅니다. 예를 들어 `Content-Length: 1024`는 서버가 1024바이트의 데이터를 전송했음을 뜻합니다.

`Range` 요청 헤더는 단일 바이트 범위뿐 아니라 여러 범위를 한 번에 요청할 수도 있습니다. 이 방식을 "다중 범위 요청"(multiple range requests)이라고 합니다.

클라이언트가 리소스의 0~499번 바이트와 1000~1499번 바이트를 얻고 싶은 경우:

```http
GET /path/to/resource HTTP/1.1
Host: example.com
Range: bytes=0-499,1000-1499
```

서버는 여러 바이트 범위를 반환하며, 각 범위의 내용은 구분자로 나뉩니다.

```http
HTTP/1.1 206 Partial Content
Content-Type: multipart/byteranges; boundary=3d6b6a416f9b5

--3d6b6a416f9b5
Content-Type: application/octet-stream
Content-Range: bytes 0-499/2000

(0~499번 바이트의 데이터 블록)

--3d6b6a416f9b5
Content-Type: application/octet-stream
Content-Range: bytes 1000-1499/2000

(1000~1499번 바이트의 데이터 블록)

--3d6b6a416f9b5--
```

### 상태 코드 100

HTTP/1.1에는 상태 코드 `100`이 새로 추가되었습니다. 클라이언트가 큰 요청 본문을 보내려고 할 때 요청 헤더에 `Expect: 100-continue`를 넣고 먼저 요청 헤더만 보낼 수 있습니다. 서버가 요청 본문을 받을 의사가 있으면 `100 Continue`를 반환하고 클라이언트는 이어서 본문을 보냅니다. 서버가 곧바로 최종 응답을 반환해 클라이언트가 요청 본문을 전송하지 않아도 되게 할 수도 있습니다. 과정은 아래 그림과 같습니다.

![HTTP/1.1에서 100 Continue로 큰 요청을 보내도 되는지 사전 확인하는 모습](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/images/http-vs-https/HTTP1.1continue1.png)

![클라이언트가 100 Continue를 받은 뒤 요청 본문을 이어서 보내는 모습](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/images/http-vs-https/HTTP1.1continue2.png)

HTTP/1.0에는 `100 (Continue)` 상태 코드도 없고, `Expect: 100-continue`로 위와 같은 사전 확인을 하는 메커니즘도 없습니다. HTTP/1.0 서버는 인식할 수 없는 `Expect` 헤더를 받으면 무시해야 합니다.

### 압축

많은 형식의 데이터는 전송 시 사전 압축 처리를 합니다. 데이터 압축은 대역폭 활용을 크게 최적화할 수 있습니다. 그러나 HTTP/1.0은 데이터 압축 옵션을 많이 제공하지 않았고, 압축 세부 사항의 선택을 지원하지 않았으며, 종단 간(end-to-end) 압축인지 홉별(hop-by-hop) 압축인지도 구분할 수 없었습니다.

HTTP/1.1은 내용 인코딩(content-codings)과 전송 인코딩(transfer-codings)을 구분합니다. 내용 인코딩은 항상 종단 간이고, 전송 인코딩은 항상 홉별입니다.

HTTP/1.0에는 메시지를 종단 간 인코딩하는 `Content-Encoding` 헤더가 있었습니다. HTTP/1.1은 메시지를 홉별로 전송 인코딩할 수 있는 `Transfer-Encoding` 헤더를 추가했습니다. HTTP/1.1은 또한 클라이언트가 처리할 수 있는 내용 인코딩을 알리는 데 쓰는 `Accept-Encoding` 헤더도 추가했습니다.

## 요약

1. **연결 방식**: HTTP/1.0은 단기 연결이고, HTTP/1.1은 지속 연결을 지원합니다.
2. **응답 상태 코드**: HTTP/1.1에서는 많은 상태 코드가 새로 추가되었고, 오류 응답 상태 코드만 24종이 늘었습니다. 예를 들어 `100 (Continue)`은 클라이언트가 큰 요청 본문을 보내기 전에 서버가 이를 받을 의사가 있는지 확인할 수 있게 해 주고, `206 (Partial Content)`는 범위 요청의 식별 코드이며, `409 (Conflict)`는 요청이 현재 리소스의 규정과 충돌함을 나타내고, `410 (Gone)`은 대상 리소스가 더 이상 사용할 수 없고 이 상태가 영구적일 가능성이 높으며 서버도 사용 가능한 전달 주소를 알지 못함을 나타냅니다.
3. **캐시 처리**: HTTP/1.0에서는 주로 헤더의 `If-Modified-Since`, `Expires`를 캐시 판단 기준으로 사용했습니다. HTTP/1.1은 더 많은 캐시 제어 전략을 도입해 `Entity Tag`, `If-Unmodified-Since`, `If-Match`, `If-None-Match` 등 선택할 수 있는 캐시 헤더가 늘어 캐시 전략을 더 다양하게 제어할 수 있습니다.
4. **대역폭 최적화와 네트워크 연결 사용**: HTTP/1.0에는 대역폭을 낭비하는 현상이 있었습니다. 예를 들어 클라이언트는 어떤 객체의 일부만 필요한데 서버가 객체 전체를 보내 주었고, 중단 지점부터 이어받기(resume) 기능도 지원하지 않았습니다. HTTP/1.1은 요청 헤더에 `Range` 헤더 필드를 도입해 리소스의 일부만 요청할 수 있게 했으며, 이때 반환 코드는 `206 (Partial Content)`입니다. 덕분에 개발자가 대역폭과 연결을 충분히 활용하도록 자유롭게 선택할 수 있습니다.
5. **Host 헤더 처리**: HTTP/1.1은 요청 헤더에 `Host` 필드를 추가했습니다.

## 참고 자료

[Key differences between HTTP/1.0 and HTTP/1.1](http://www.ra.ethz.ch/cdstore/www8/data/2136/pdf/pd1.pdf)
