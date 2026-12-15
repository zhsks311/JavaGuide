---
title: "주요 애플리케이션 계층 프로토콜 정리: HTTP, WebSocket, SMTP, FTP, SSH, DNS 등"
description: 애플리케이션 계층의 대표 프로토콜의 핵심 개념과 전형적인 사용 시나리오를 정리하고, 특히 HTTP와 WebSocket의 통신 모델과 기능 한계를 비교합니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
head:
  - - meta
    - name: keywords
      content: 애플리케이션 계층 프로토콜,HTTP,WebSocket,DNS,SMTP,FTP,특징,시나리오
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/application-layer-protocol.md

애플리케이션 계층 프로토콜은 매우 많습니다. HTTP, WebSocket, SMTP, POP3/IMAP, FTP, Telnet, SSH, RTP, DNS 같은 이름이 종종 한꺼번에 등장합니다.

이 프로토콜들을 하나하나 구현 세부 사항까지 공부할 필요는 없지만, 프로토콜 이름만 외우면 "용도, 하위 전송 프로토콜, 대표 시나리오"가 쉽게 뒤섞입니다.

이 글은 주로 다음 질문에 답합니다.

1. HTTP, WebSocket, SMTP, FTP, SSH, DNS 등의 프로토콜은 각각 어떤 문제를 해결하는가?
2. 이 프로토콜들은 보통 TCP 기반인가 UDP 기반인가? 흔히 쓰는 포트와 사용 시나리오는 무엇인가?
3. 어떤 프로토콜이 가장 혼동되기 쉬우며, 면접과 실무에서 어떻게 구분해야 하는가?

## HTTP: 하이퍼텍스트 전송 프로토콜

**하이퍼텍스트 전송 프로토콜(HTTP, HyperText Transfer Protocol)** 은 하이퍼텍스트와 멀티미디어 콘텐츠를 전송하는 애플리케이션 계층 프로토콜로, 가장 흔한 사용 시나리오는 웹 브라우저와 웹 서버 사이의 통신입니다.

![HTTP: 하이퍼텍스트 전송 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/http-overview.png)

브라우저에서 웹 페이지에 접속하면 브라우저는 서버에 HTTP 요청을 보내고, 서버는 처리한 뒤 HTTP 응답을 반환합니다. 페이지의 HTML, CSS, JavaScript, 이미지, 동영상 같은 리소스 중 상당수가 HTTP로 로드됩니다.

HTTP는 클라이언트-서버 모델을 사용합니다. 클라이언트가 HTTP Request(요청)를 보내면 서버가 HTTP Response(응답)를 반환하며, 전체 과정은 아래 그림과 같습니다.

![HTTP 프로토콜](https://oss.javaguide.cn/github/javaguide/450px-HTTP-Header.png)

주의할 점은, HTTP는 애플리케이션 계층 프로토콜이므로 그 자체가 신뢰성 있는 전송을 직접 책임지지 않는다는 것입니다. HTTP 버전마다 하위 의존 대상도 완전히 같지는 않습니다.

- **HTTP/1.1**: TCP 기반입니다.
- **HTTP/2**: 보통 역시 TCP 기반이지만 멀티플렉싱, 헤더 압축 등의 기능이 도입되었습니다.
- **HTTP/3**: QUIC 기반이며, QUIC은 UDP 기반입니다. 주로 연결 수립 오버헤드를 줄이고 TCP의 Head-of-Line Blocking의 영향을 완화하기 위한 것입니다.

HTTP/1.1에서는 기본적으로 Keep-Alive, 즉 지속 연결이 켜져 있습니다. 이렇게 하면 하나의 TCP 연결을 여러 HTTP 요청이 재사용할 수 있어, 요청마다 TCP 연결을 새로 맺지 않아도 되고 3-way 핸드셰이크 오버헤드를 줄일 수 있습니다.

연결 재사용 관점에서 보면 HTTP/1.1의 Keep-Alive는 "같은 TCP 연결에서 여러 요청을 재사용"하는 문제를 해결하지만, 같은 연결에서의 요청 처리는 여전히 Head-of-Line Blocking의 영향을 받을 수 있습니다.

HTTP/2는 하나의 TCP 연결 위에 멀티플렉싱을 도입해 여러 요청과 응답을 병렬로 전송할 수 있고, HTTP 계층의 Head-of-Line Blocking을 줄였습니다. 하지만 하위 계층이 여전히 TCP이기 때문에 TCP 패킷 하나가 유실되면 그 연결의 모든 데이터가 여전히 영향을 받습니다.

HTTP/3는 QUIC 기반이며, QUIC은 UDP 위에서 멀티플렉싱과 신뢰성 있는 전송을 구현합니다. 서로 다른 스트림은 서로 독립적이므로 TCP 계층의 Head-of-Line Blocking 문제를 완화할 수 있습니다.

또한 HTTP는 **무상태(stateless) 프로토콜**입니다. 서버는 "이전 요청을 누가 보냈고 어떤 상태인지"를 본래 기억하지 않습니다. 따라서 실제 웹 개발에서는 보통 Cookie, Session, Token(JWT 포함) 등의 메커니즘으로 사용자 로그인 상태와 세션 상태를 유지합니다.

## WebSocket: 전이중(Full-duplex) 통신 프로토콜

**WebSocket**은 TCP 연결 기반의 전이중 통신 프로토콜로, 클라이언트와 서버가 같은 연결에서 동시에 데이터를 보내고 받을 수 있습니다.

![WebSocket: 전이중 통신 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/websocket-overview.png)

전형적인 특징은 **연결이 수립된 뒤 서버도 클라이언트에 먼저 메시지를 푸시할 수 있다**는 점입니다. 이는 실시간 통신 시나리오에서 전통적인 HTTP 요청-응답 모델이 가진 부족함을 정확히 보완합니다.

WebSocket 프로토콜은 2008년에 등장했고 2011년에 국제 표준이 되었으며, 현대의 주요 브라우저는 대부분 지원합니다. WebSocket은 브라우저 시나리오에만 쓰이지 않고, 많은 프로그래밍 언어, 프레임워크, 서버도 이를 지원합니다.

WebSocket은 본질적으로 여전히 애플리케이션 계층 프로토콜입니다. 보통 먼저 HTTP 요청 한 번으로 프로토콜 업그레이드를 시작하고, 업그레이드에 성공하면 클라이언트와 서버 사이에 지속 연결이 수립되어 이후 양방향 데이터 전송이 가능해집니다.

![WebSocket 도식](https://oss.javaguide.cn/github/javaguide/system-design/web-real-time-message-push/1460000042192394.png)

WebSocket의 대표적인 활용 시나리오는 다음과 같습니다.

- 동영상 탄막(실시간 댓글)
- 실시간 메시지 푸시, 자세한 내용은 [Web 실시간 메시지 푸시 상세 설명](https://javaguide.cn/system-design/web-real-time-message-push.html) 참고
- 실시간 게임 대전
- 다중 사용자 공동 편집
- 온라인 고객 상담 / 소셜 채팅
- 주식 시세, 스포츠 점수 등 실시간 데이터 업데이트

WebSocket의 동작 과정은 간단히 다음 단계로 나눌 수 있습니다.

1. 클라이언트가 서버에 HTTP 요청을 보냅니다. 요청 헤더에는 `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Key` 등의 필드가 포함되며, 현재 연결을 WebSocket으로 업그레이드하고 싶다는 뜻입니다.
2. 서버는 요청을 받고 WebSocket을 지원하면 HTTP `101 Switching Protocols` 상태 코드를 반환합니다. 응답 헤더에는 `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Accept` 등의 필드가 포함되며, 프로토콜 업그레이드에 성공했음을 나타냅니다.
3. 프로토콜이 업그레이드되면 클라이언트와 서버 사이에 WebSocket 연결이 수립되고, 양측이 양방향 통신을 할 수 있습니다.
4. WebSocket 데이터는 프레임(Frame) 단위로 전송됩니다. 하나의 완전한 메시지가 여러 프레임으로 나뉘어 전송되고, 수신 측이 이를 다시 조립해 완전한 메시지로 만들 수 있습니다.
5. 클라이언트나 서버 모두 먼저 종료 프레임(Close Frame)을 보낼 수 있고, 상대방도 이를 받으면 종료 프레임으로 응답한 뒤 양측이 TCP 연결을 닫습니다.

또한 WebSocket 연결은 보통 **하트비트 메커니즘**과 함께 사용합니다. 예를 들어 주기적으로 Ping/Pong 프레임을 보내거나 비즈니스 계층에서 하트비트 패킷을 보내 연결이 여전히 사용 가능한지 확인하고, 연결이 죽은 것처럼 멈추는(좀비 연결) 상황을 방지합니다.

## SMTP: 간이 메일 전송 프로토콜

**간이 메일 전송 프로토콜(SMTP, Simple Mail Transfer Protocol)** 은 TCP 기반의 애플리케이션 계층 프로토콜로, 주로 **이메일을 발송하고 전달(릴레이)** 하는 데 사용됩니다.

![SMTP: 간이 메일 전송 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/smtp-overview.png)

혼동하기 쉬운 점이 하나 있습니다.

**SMTP는 메일 발송과 메일 서버 간 전달을 담당하고, POP3/IMAP은 사용자가 메일 서버에서 메일을 가져오는 것을 담당합니다.**

즉 메일이 내 메일 서버에서 상대방 메일 서버로 전송되는 과정은 보통 여전히 SMTP이고, 사용자가 클라이언트로 메일함의 메일을 확인할 때는 보통 POP3 또는 IMAP을 사용합니다.

![SMTP 프로토콜](https://oss.javaguide.cn/github/javaguide/cs-basics/network/what-is-smtp.png)

SMTP와 관련해 흔히 쓰는 포트는 25, 465, 587이며, 세 포트의 용도는 완전히 같지 않습니다.

| 포트 | 주요 용도                    | 설명                                                                                                    |
| ---- | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| 25   | 메일 서버 간 메일 전달       | 주로 MTA 대 MTA 전달에 쓰이며, 많은 클라우드 업체나 ISP가 스팸 방지를 위해 25번 포트의 아웃바운드를 제한함 |
| 587  | 클라이언트의 메일 제출       | 표준 Message Submission 포트로, 보통 STARTTLS 및 인증과 함께 사용                                       |
| 465  | 암묵적 TLS 방식의 메일 제출  | 클라이언트가 연결할 때 바로 TLS 암호화 채널을 수립하며, 많은 메일 서비스 업체가 여전히 지원함            |

### 이메일 발송 과정

예를 들어 내 메일 주소가 `<dabai@cszhinan.com>`이고 `<xiaoma@qq.com>`에게 메일을 보낸다면, 전체 과정은 다음과 같이 간단히 이해할 수 있습니다.

1. 메일 클라이언트나 웹 메일로 메일을 작성합니다.
2. 메일 클라이언트가 SMTP 프로토콜로 메일을 `cszhinan.com`에 대응하는 메일 서버에 제출합니다.
3. 발신 측 메일 서버가 수신자 도메인 `qq.com`을 기준으로 해당 메일 서버 주소를 조회합니다.
4. 발신 측 메일 서버가 다시 SMTP로 메일을 QQ 메일 서버에 전달합니다.
5. QQ 메일 서버가 메일을 받아 저장합니다.
6. 사용자 `<xiaoma@qq.com>`이 POP3 또는 IMAP 프로토콜로 QQ 메일 서버에서 메일을 읽습니다.

### 메일 주소가 실제로 존재하는지 어떻게 판단하는가?

일부 시나리오에서는 어떤 메일 주소가 실제로 존재하는지 판단해야 할 수 있습니다. 흔한 방법은 SMTP 기반의 탐지입니다.

1. 메일 도메인에 대응하는 MX 레코드를 조회해 메일 서버를 찾습니다.
2. 대상 메일 서버에 연결을 시도합니다.
3. SMTP 명령으로 메일 전달 과정을 시뮬레이션합니다.
4. 서버가 반환한 결과를 바탕으로 메일 주소가 존재할 가능성이 있는지 판단합니다.

다만 이 방식이 항상 신뢰할 수 있는 것은 아닙니다.

많은 메일 서비스 업체는 스팸, 크리덴셜 스터핑(Credential Stuffing), 개인정보 유출을 막기 위해 메일 주소 존재 여부 탐지를 차단하거나 일관되게 모호한 결과를 반환합니다. 따라서 SMTP 탐지는 참고용일 뿐이며, 메일 주소가 존재하거나 존재하지 않는다고 100% 판단할 수는 없습니다.

온라인 메일 유효성 검사 도구를 몇 가지 추천합니다.

1. <https://verify-email.org/>
2. <http://tool.chacuo.net/mailverify>
3. <https://www.emailcamel.com/>

## POP3/IMAP: 메일 수신 프로토콜

**POP3와 IMAP은 모두 메일을 수신하기 위한 프로토콜**이며, 둘 다 TCP 기반의 애플리케이션 계층 프로토콜입니다.

![POP3/IMAP: 메일 수신 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/pop3-imap-overview.png)

주의할 점은 **SMTP는 주로 메일 발송과 전달을 담당하고, POP3/IMAP은 주로 사용자가 메일 서버에서 메일을 읽는 것을 담당한다**는 것입니다.

POP3는 설계가 비교적 단순하며, 흔한 방식은 메일을 서버에서 로컬로 다운로드하는 것입니다. 단일 기기에서 메일을 받는 데는 적합하지만 다중 기기 동기화 경험은 좋지 않습니다.

IMAP은 더 현대적이고 더 널리 쓰이는 메일 수신 프로토콜입니다. 서버 측에서 메일을 관리할 수 있고, 읽음/읽지 않음, 삭제, 보관, 폴더 분류 등 메일 상태를 동기화할 수 있습니다. 따라서 같은 메일함을 휴대폰, 컴퓨터, 웹에서 동시에 확인한다면 보통 IMAP의 경험이 더 좋습니다.

간단히 비교하면 다음과 같습니다.

| 프로토콜 | 주요 용도          | 특징                                         |
| -------- | ------------------ | -------------------------------------------- |
| POP3     | 메일 수신          | 로컬 다운로드 위주, 다중 기기 동기화 능력이 약함 |
| IMAP     | 메일 수신 및 관리  | 다중 기기 동기화, 검색, 표시, 보관 지원      |
| SMTP     | 메일 발송 및 전달  | 메일 전달 경로를 담당                        |

## FTP: 파일 전송 프로토콜

**FTP(File Transfer Protocol, 파일 전송 프로토콜)** 는 TCP 기반의 애플리케이션 계층 프로토콜로, 클라이언트와 서버 사이에서 파일을 전송하는 데 사용됩니다.

![FTP: 파일 전송 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/ftp-overview.png)

FTP는 클라이언트-서버 모델을 사용합니다. 특이한 점은 FTP가 보통 두 개의 TCP 연결을 수립한다는 것입니다.

> FTP는 많은 애플리케이션 계층 프로토콜과 달리 클라이언트와 서버 사이에 두 개의 연결을 사용합니다.
>
> 1. **제어 연결**: 로그인, 디렉터리 변경, 파일 삭제 등 명령과 응답을 전송하는 데 사용됩니다.
> 2. **데이터 연결**: 실제 파일 내용이나 디렉터리 목록을 전송하는 데 사용됩니다.

이처럼 명령과 데이터를 분리해서 전송하는 설계 덕분에 제어 명령과 파일 데이터가 서로 간섭하지 않습니다.

![FTP 동작 과정](https://oss.javaguide.cn/github/javaguide/cs-basics/network/ftp.png)

FTP에는 액티브 모드(PORT)와 패시브 모드(PASV)라는 두 가지 데이터 연결 방식이 있습니다.

- **액티브 모드**: 클라이언트가 제어 연결을 통해 자신이 리슨(listen)하는 포트를 서버에 알려 주면, 서버가 그 클라이언트 포트로 먼저 연결해 데이터 연결을 수립합니다. 서버가 클라이언트에 먼저 연결해야 하므로, 클라이언트가 NAT나 방화벽 뒤에 있으면 연결에 실패하기 쉽습니다.
- **패시브 모드**: 클라이언트가 서버에 데이터 포트를 열어 달라고 요청하고, 클라이언트가 서버의 데이터 포트로 먼저 연결합니다. 연결 방향이 여전히 클라이언트에서 서버이므로 NAT와 방화벽을 더 쉽게 통과할 수 있어, 실제 프로덕션 환경에서는 패시브 모드가 더 많이 쓰입니다.

주의: FTP 자체는 안전하지 않습니다. 기본적으로 전송 내용을 암호화하지 않으므로 사용자 이름, 비밀번호, 파일 데이터가 도청되거나 변조될 수 있습니다.

따라서 민감한 파일을 전송할 때는 일반 FTP를 사용하지 않는 것이 좋으며, 다음을 선택할 수 있습니다.

- **SFTP**: SSH 기반의 안전한 파일 전송 프로토콜.
- **FTPS**: FTP에 TLS/SSL 암호화를 추가한 것.

SFTP와 FTPS는 이름이 비슷하지만 같은 프로토콜이 아닙니다. SFTP는 SSH 기반이고, FTPS는 FTP over TLS입니다.

## Telnet: 원격 로그인 프로토콜

**Telnet**은 TCP 기반의 원격 로그인 프로토콜이며 기본 포트는 23입니다. 사용자가 터미널을 통해 서버에 원격 로그인하고 원격 머신에서 명령을 실행할 수 있게 해 줍니다.

Telnet의 가장 큰 문제는 **평문 전송**입니다.

![Telnet: 원격 로그인 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/telnet-overview.png)

사용자 이름, 비밀번호, 명령어 내용, 반환 결과 모두 암호화되지 않으므로, 공격자가 네트워크 트래픽을 감청할 수 있다면 민감한 정보를 그대로 볼 수 있습니다.

![Telnet: 원격 로그인 프로토콜](https://oss.javaguide.cn/github/javaguide/cs-basics/network/Telnet_is_vulnerable_to_eavesdropping-2.png)

그래서 Telnet은 이제 실제 원격 관리에는 거의 쓰이지 않습니다. 실제 프로덕션 환경에서는 보통 SSH로 Telnet을 대체합니다.

## SSH: 안전한 네트워크 전송 프로토콜

**SSH(Secure Shell)** 는 TCP 기반의 안전한 네트워크 프로토콜이며 기본 포트는 22입니다. 암호화와 인증 메커니즘을 통해 원격 로그인, 명령 실행, 파일 전송에 보안을 제공합니다.

![SSH: 안전한 네트워크 전송 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/ssh-overview.png)

SSH의 가장 전형적인 용도는 원격 서버에 로그인하는 것입니다.

```bash
ssh user@server_ip
```

원격 로그인 외에도 SSH는 다음을 지원합니다.

- 원격 명령 실행
- 포트 포워딩
- 터널 프록시
- X11 포워딩
- SFTP 또는 SCP 기반의 안전한 파일 전송

SSH는 클라이언트-서버 모델을 사용합니다. SSH Server가 클라이언트의 연결 요청을 리슨하고, SSH Client가 연결을 시작합니다. 양측은 먼저 암호화 알고리즘을 협상하고, 키 교환을 통해 이후 통신에 사용할 대칭 암호화 키를 생성합니다. 그 이후의 통신 내용은 모두 암호화되어 전송됩니다.

![SSH: 안전한 네트워크 전송 프로토콜](https://oss.javaguide.cn/github/javaguide/cs-basics/network/ssh-client-server.png)

SSH의 보안성은 암호화된 전송뿐 아니라 신원 인증 메커니즘에서도 나온다는 점에 주의해야 합니다. 흔한 인증 방식은 다음과 같습니다.

- 비밀번호 인증
- 공개 키 인증
- 다중 요소 인증

실제 프로덕션 환경에서는 공개 키 인증을 사용하고 약한 비밀번호 로그인은 끄는 것을 더 권장합니다.

## RTP: 실시간 전송 프로토콜

**RTP(Real-time Transport Protocol, 실시간 전송 프로토콜)** 는 오디오, 비디오 같은 실시간 데이터를 전송하는 프로토콜입니다. 보통 UDP 위에서 동작합니다. TCP/IP 계층 모델에서 UDP 위는 애플리케이션 계층이므로 RTP는 계층 규칙상 애플리케이션 계층으로 분류됩니다. 하지만 RTP가 맡는 책임(시퀀스 번호, 타임스탬프, 동기화, 품질 피드백)은 전송 계층 기능에 더 가깝고, RFC 3550도 RTP가 "독립된 계층으로 구현되기보다는 보통 애플리케이션 처리 안에 통합된다"고 말합니다.

![RTP: 실시간 전송 프로토콜 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/rtp-overview.png)

RTP는 주로 음성 통화, 화상 회의, 라이브 방송 같은 실시간 시나리오에 쓰입니다. RTP 자체는 신뢰성 있는 전송이나 제시간 도착을 보장하지 않으며, 시퀀스 번호와 타임스탬프 등의 정보로 수신 측이 정렬, 동기화, 재생 제어를 하도록 돕습니다. RTP over TCP 캡슐화 방식(예: RFC 4571)도 존재하지만 방화벽 통과나 특정 프로토콜 스택과의 호환 같은 특수한 시나리오에 더 많이 쓰이며, 실제 실시간 오디오/비디오 시나리오에서 RTP는 여전히 UDP가 중심입니다.

RTP는 보통 RTCP와 함께 사용됩니다.

- **RTP**: 실시간 오디오/비디오 데이터 전송을 담당합니다.
- **RTCP(RTP Control Protocol)**: 패킷 손실률, 지연, 지터(jitter) 등 제어 정보와 통계 정보 전송을 담당합니다.

WebRTC에서 RTP/RTCP는 실시간 오디오/비디오 전송의 중요한 기반입니다. WebRTC는 또한 SRTP 암호화, 혼잡 제어, 지터 버퍼, NACK, FEC 등의 메커니즘을 결합해 실시간 통신의 보안성과 품질을 높입니다.

RTP 자체는 리소스 예약을 담당하지 않으며 실시간 전송 품질도 보장하지 않는다는 점에 주의해야 합니다. RTP는 실시간 미디어 전송의 기본 능력을 제공할 뿐이고, 구체적인 품질 제어는 상위 메커니즘의 협조에 의존해야 합니다.

## DNS: 도메인 네임 시스템

**DNS(Domain Name System, 도메인 네임 시스템)** 는 도메인 이름과 IP 주소 사이의 매핑 문제를 해결하는 데 사용됩니다.

![DNS: 도메인 네임 시스템 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/dns-overview.png)

웹 사이트에 접속할 때 우리는 보통 다음과 같은 도메인 이름을 입력합니다.

```text
www.javaguide.cn
```

하지만 네트워크 통신에는 실제로 IP 주소가 필요합니다. DNS의 역할은 도메인 이름을 해당하는 IP 주소로 해석하는 것입니다.

DNS는 보통 UDP를 사용하며 기본 포트는 53입니다. UDP를 우선 사용하는 이유는 대부분의 DNS 쿼리와 응답이 비교적 작고, TCP 3-way 핸드셰이크가 필요 없어 응답이 더 빠르기 때문입니다.

초기 DNS 사양에서 UDP DNS 메시지 크기 제한은 512바이트(IP 및 UDP 헤더 제외)였습니다. 응답이 너무 크면 서버가 잘림(truncation) 플래그를 설정하고, 클라이언트가 TCP로 재시도합니다.

이후 EDNS0가 DNS over UDP의 메시지 크기 상한을 확장해, DNSSEC 관련 데이터처럼 더 큰 응답도 DNS가 담을 수 있게 되었습니다. 하지만 응답이 협상된 UDP 크기를 넘거나 존 전송(Zone Transfer, DNS 서버 간에 도메인 전체 데이터를 동기화하는 것으로 일반 도메인 해석에서는 거의 발생하지 않음)이 일어나면 여전히 TCP를 사용합니다.

현대 네트워크에는 더 안전한 DNS 방식도 등장했습니다. 예를 들면 다음과 같습니다.

- **DoH(DNS over HTTPS)**
- **DoT(DNS over TLS)**

이들의 목적은 모두 DNS 평문 쿼리로 인한 개인정보 및 보안 문제를 줄이는 것입니다.

## 주요 애플리케이션 계층 프로토콜 포트 정리

| 프로토콜  |                            기본 포트 | 전송 계층 프로토콜 | 주요 용도                    |
| --------- | -----------------------------------: | ------------------ | ---------------------------- |
| HTTP      |                                   80 | TCP                | 웹 페이지 접속               |
| HTTPS     |                                  443 | TCP / QUIC         | 암호화된 웹 접속             |
| WebSocket |                             80 / 443 | TCP                | 양방향 실시간 통신           |
| SMTP      |                       25 / 465 / 587 | TCP                | 메일 발송 및 전달            |
| POP3      |                            110 / 995 | TCP                | 메일 수신                    |
| IMAP      |                            143 / 993 | TCP                | 메일 수신 및 동기화          |
| FTP       |                              20 / 21 | TCP                | 파일 전송                    |
| SSH       |                                   22 | TCP                | 안전한 원격 로그인 및 파일 전송 |
| Telnet    |                                   23 | TCP                | 평문 원격 로그인             |
| DNS       |                                   53 | UDP / TCP          | 도메인 이름 해석             |
| RTP       | 동적 포트(짝수), RTCP는 인접한 홀수 | 주로 UDP           | 실시간 오디오/비디오 전송    |

여기서 HTTPS를 TCP / QUIC으로 쓴 이유는, 전통적인 HTTPS는 보통 TLS over TCP 기반이고 HTTP/3 시나리오에서는 QUIC 기반이 되기 때문입니다.

## 정리

이 글은 주요 애플리케이션 계층 프로토콜을 빠르게 훑어본 것으로, 프로토콜 패킷과 구체적인 구현 세부 사항까지는 다루지 않았습니다.

복습할 때는 혼동하기 쉬운 다음 포인트를 중점적으로 기억하면 좋습니다.

- HTTP는 애플리케이션 계층 프로토콜이며, HTTP/1.1과 HTTP/2는 보통 TCP 기반, HTTP/3는 QUIC 기반입니다.
- HTTP/1.1은 Keep-Alive로 TCP 연결을 재사용하고, HTTP/2는 하나의 TCP 연결에서 멀티플렉싱을 하며, HTTP/3는 QUIC 기반으로 TCP의 Head-of-Line Blocking을 완화합니다.
- WebSocket은 HTTP 업그레이드로 연결을 수립한 뒤 양방향 통신을 지원합니다.
- SMTP는 메일 발송과 서버 간 전달을 담당하고, POP3/IMAP은 사용자의 메일 수신을 담당합니다.
- SMTP의 흔한 포트는 25, 587, 465이며, 각각 서버 간 전달, 클라이언트 제출, 암묵적 TLS 제출 등의 시나리오에 대응합니다.
- FTP에는 액티브 모드와 패시브 모드가 있으며, 실제 프로덕션 환경에서는 패시브 모드가 더 흔합니다.
- FTP, SFTP, FTPS는 같은 것이 아닙니다. FTP는 평문 전송, SFTP는 SSH 기반, FTPS는 TLS 기반입니다.
- Telnet은 평문 전송이므로 프로덕션 환경의 원격 관리에는 적합하지 않으며, 실제로는 SSH를 더 많이 씁니다.
- DNS는 보통 UDP 기반이지만 응답이 너무 크거나, 잘림이 발생하거나, 존 전송 등의 시나리오에서는 TCP도 사용합니다.
- RTP는 UDP 위에서 동작하고 계층 규칙상 애플리케이션 계층으로 분류되지만 책임은 전송 계층에 더 가깝습니다. RTP는 짝수 포트를, 함께 쓰는 RTCP는 인접한 홀수 포트를 사용합니다.

## 참고

- 『컴퓨터 네트워크: 하향식 접근』(제7판) (중국어 도서)
- RTP 프로토콜 소개(중국어 글): <https://mthli.xyz/rtp-introduction/>
- RFC 6455：The WebSocket Protocol
- RFC 9110：HTTP Semantics
- RFC 8446：TLS 1.3
- RFC 9000：QUIC
- RFC 3550：RTP: A Transport Protocol for Real-Time Applications
- RFC 4571：Framing Real-time Transport Protocol（RTP） and RTP Control Protocol（RTCP） Packets over Connection-Oriented Transport
- RFC 6891：Extension Mechanisms for DNS (EDNS(0))
