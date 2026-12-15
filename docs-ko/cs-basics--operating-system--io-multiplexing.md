---
title: I/O 멀티플렉싱 상세 해설 - select, poll, epoll의 원리와 차이
description: I/O 멀티플렉싱 고빈도 면접 질문 정리. 네트워크 읽기의 두 단계에서 출발해 select, poll, epoll의 구현 원리, 자료구조, 성능 차이, LT/ET 트리거 모드, 그리고 Redis, Nginx, Java NIO, Netty에서의 활용을 분석합니다.
category: 컴퓨터 기초
tag:
  - 운영체제
  - 네트워크 프로그래밍
  - Linux
head:
  - - meta
    - name: keywords
      content: I/O 멀티플렉싱,IO 멀티플렉싱,select,poll,epoll,Linux epoll,LT,ET,Java NIO,Netty,Redis,Nginx,운영체제 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/operating-system/io-multiplexing.md

TCP 서버를 작성할 때 가장 직관적인 방식은 이렇습니다. 메인 스레드가 연결 하나를 `accept`하면 새 스레드에 넘겨서 `read`, 처리, `write`를 맡기는 것입니다. 연결이 적을 때는 이 구조가 잘 돌아갑니다.

하지만 연결 수가 만 단위로 올라가면 문제가 생깁니다. 많은 Linux 배포판에서 새 스레드는 기본적으로 수 MB의 스택 공간을 예약하며, 흔한 설정은 8 MB입니다(실제 값은 `ulimit -s`, 런타임 라이브러리, 스레드 속성에 따라 달라집니다). 연결 만 개라면 스택 페이지가 필요할 때 커밋되더라도, 예약된 주소 공간과 실제로 사용되는 스택 페이지, 스레드 메타데이터가 쌓이면 상당한 양이 됩니다. 더 치명적인 것은 몇 개 안 되는 CPU 코어에 수천수만 개의 스레드가 몰리면 스레드 간 컨텍스트 스위칭만으로 CPU의 상당 부분이 소모되어 정작 일하는 시간이 거의 남지 않는다는 점입니다. 게다가 대부분의 연결은 사실 유휴 상태입니다. 각자 스레드 하나씩을 차지하고서 데이터가 오기만 멍하니 기다리고 있는 셈입니다.

이것이 그 유명한 C10K 문제입니다. **어떻게 하면 스레드 하나(또는 소수의 스레드)로 수천수만 개의 연결을 동시에 지켜보면서, 데이터가 온 연결만 골라 처리할 수 있을까?**

그 답이 바로 **I/O 멀티플렉싱**입니다.

이제 select, poll, epoll 순서로 설명합니다. 셋 다 같은 문제를 해결하지만, 뒤로 갈수록 더 영리합니다.

## I/O 멀티플렉싱이란?

제대로 설명하려면 먼저 네트워크 읽기 한 번이 커널 안에서 두 단계로 나뉜다는 것을 알아야 합니다.

1. **데이터 준비 대기**: 데이터가 아직 네트워크 카드에 있거나 오는 중이라서, 커널이 데이터가 도착해 커널 버퍼에 복사되기를 기다려야 합니다. 이 단계는 보통 매우 느립니다.
2. **데이터 복사**: 데이터가 커널 버퍼에 도착하면, 커널 모드에서 사용자 모드의 애플리케이션 버퍼로 복사합니다. 이 단계는 빠릅니다.

![네트워크 읽기의 두 단계: 먼저 네트워크 카드 데이터가 커널 버퍼로 들어오기를 기다리고, 이후 copy_to_user로 사용자 버퍼에 복사](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/io-multiplexing-io-two-phases.png)

연결 하나당 스레드 하나를 쓰는 블로킹 모델의 문제는 첫 번째 단계에 있습니다. 스레드가 `recv`를 호출하고 나면 그 자리에 멈춰서, 오직 이 연결 하나의 데이터만 기다리며 그 사이에는 아무것도 하지 못합니다.

I/O 멀티플렉싱은 발상을 바꿉니다. 감시할 모든 파일 디스크립터(fd)를 커널에 맡기고, 스레드는 전용 감시 시스템 콜에서 블로킹됩니다. 이 fd들 중 하나라도 준비되면 그 호출이 반환되어 어느 fd가 읽기/쓰기 가능한지 알려 주고, 그러면 준비된 몇 개의 fd만 처리하면 됩니다.

비유하자면, 종업원 한 명이 테이블 열 개를 동시에 맡을 때 첫 번째 테이블 앞에서 손님이 메뉴를 고를 때까지 서서 기다리는 것이 아니라, 오가며 쓱 훑어보고 손을 든 테이블로 가는 것과 같습니다.

**멀티(Multi)** 는 여러 연결을, **플렉싱(Plexing)** 은 같은 스레드를 재사용해 이들을 처리한다는 뜻입니다.

헷갈리기 쉬운 점이 하나 있습니다. 멀티플렉싱 자체는 여전히 **동기 I/O**입니다. `select` 같은 호출은 fd가 준비되었다고 보고만 할 뿐, 실제 읽기를 완료하려면 애플리케이션이 직접 `recv`를 호출해야 합니다. 동기가 곧 블로킹은 아닙니다. 이 `recv`가 대기할지는 fd가 논블로킹으로 설정되었는지, 읽기 전에 준비 상태가 바뀌었는지 등에도 달려 있습니다. 이벤트 루프는 보통 논블로킹 fd와 함께 사용합니다.

## 다섯 가지 I/O 모델에서 멀티플렉싱의 위치

UNP는 Unix의 I/O를 다섯 가지 모델로 분류합니다. 멀티플렉싱이 어디에 서 있는지 알면 그 자체만 볼 때보다 더 분명해집니다.

- **블로킹 I/O**: `recv`를 호출하면 스레드가 계속 잠들어 있고, 데이터 준비 대기와 복사 두 단계 내내 멈춰 있습니다. 가장 단순하지만 스레드를 가장 많이 낭비합니다.
- **논블로킹 I/O**: `recv`에 데이터가 없으면 즉시 `EWOULDBLOCK`을 반환합니다. 스레드는 잠들지 않지만 "다 됐어?"를 반복해서 폴링해야 하므로 CPU가 헛돕니다.
- **I/O 멀티플렉싱**: `select`/`poll`/`epoll`에서 블로킹되며, 스레드 하나가 여러 fd를 동시에 기다리다가 준비된 것을 처리합니다. 이 글의 주인공입니다.
- **시그널 구동 I/O**: `SIGIO`를 등록해 두면 데이터가 준비되었을 때 커널이 시그널로 알려 주고, 평소 스레드는 자기 일을 합니다. 많이 쓰이지는 않습니다.
- **비동기 I/O**: 요청을 제출하면 즉시 반환되고, I/O가 완료된 뒤 애플리케이션에 알립니다. 여기서 설명하는 것은 의미론적 모델이며, 구체적인 구현은 플랫폼과 API에 따라 다릅니다. 예를 들어 Linux glibc의 POSIX `aio_read`는 주로 사용자 모드 워커 스레드로 구현되어 있어서, 커널 네이티브 비동기 I/O와 곧바로 동일시할 수 없습니다.

![다섯 가지 I/O 모델 비교: 블로킹 I/O, 논블로킹 I/O, I/O 멀티플렉싱, 시그널 구동 I/O, 비동기 I/O](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/io-multiplexing-five-io-models.png)

핵심 차이는 "커널 버퍼의 데이터를 사용자 버퍼로 옮기는" 동작을 누가 수행하느냐입니다. 앞의 네 가지 모델에서는 결국 애플리케이션이 직접 `read`/`recv`를 호출해 이 복사를 완료해야 하고, 호출이 반환된 뒤에야 데이터를 쓸 수 있으므로 모두 **동기**입니다(이 호출이 실제로 잠드는지는 fd가 논블로킹인지, 그때 데이터가 있는지에 달려 있습니다). 오직 비동기 I/O만 대기와 복사를 모두 커널에 맡기고, 완료된 뒤에 알려 줍니다. 멀티플렉싱의 가치는 한 번의 읽기를 빠르게 만드는 것이 아니라, 스레드 하나가 "기다리는" 일을 여러 연결에 한꺼번에 나누어 맡을 수 있게 해 주는 데 있습니다.

## select는 어떻게 동작하나요?

`select`는 가장 오래된 구현이며 거의 모든 플랫폼에서 지원합니다. 함수 시그니처는 다음과 같습니다.

```c
#include <sys/select.h>

int select(int nfds, fd_set *readfds, fd_set *writefds,
           fd_set *exceptfds, struct timeval *timeout);
```

핵심은 `fd_set`이라는 자료구조이며, 본질은 **비트맵**입니다. 각 비트가 fd 하나에 대응하고, 1로 설정하면 그 fd에 관심이 있다는 뜻입니다. 이를 조작하는 매크로가 네 개 있습니다.

```c
void FD_ZERO(fd_set *set);          // 모든 비트 초기화
void FD_SET(int fd, fd_set *set);   // fd에 해당하는 비트를 1로 설정
void FD_CLR(int fd, fd_set *set);   // fd에 해당하는 비트를 0으로 설정
int  FD_ISSET(int fd, fd_set *set); // fd에 해당하는 비트가 1인지 확인
```

`select`로 작성한 echo 서버의 메인 루프는 대략 이렇습니다.

```c
fd_set rset;
int maxfd = listenfd;

while (1) {
    FD_ZERO(&rset);                       // 매 라운드마다 다시 비워야 함
    FD_SET(listenfd, &rset);              // 관심 있는 fd를 하나씩 다시 넣음
    for (int i = 0; i < n; i++)
        if (conns[i] >= 0) FD_SET(conns[i], &rset);

    // 쓰기 집합과 예외 집합은 관심 없으므로 NULL; 마지막 NULL은 무한 블로킹을 의미
    int ready = select(maxfd + 1, &rset, NULL, NULL, NULL);

    if (FD_ISSET(listenfd, &rset)) {      // 리스닝 fd가 준비됨, 새 연결이 있음
        int connfd = accept(listenfd, NULL, NULL);
        // conns[]에 저장하고 maxfd 갱신
    }
    for (int i = 0; i < n; i++)           // O(N)으로 하나씩 물어봄: 너 준비됐어?
        if (conns[i] >= 0 && FD_ISSET(conns[i], &rset)) {
            // 이 연결의 읽기 이벤트 처리
        }
}
```

이 코드에는 `select`의 몇 가지 치명적인 약점이 숨어 있습니다. 이를 분명히 봐야 뒤에서 poll과 epoll이 무엇을 고쳤는지 이해할 수 있습니다.

**첫째, fd 개수에 상한이 있습니다.** Linux/glibc 환경에서 `fd_set` 비트맵의 크기는 glibc 상수 `FD_SETSIZE`로 결정되며 기본값은 1024입니다. 따라서 0~1023 범위의 fd만 안전하게 표현할 수 있습니다. 이 제한은 Linux 커널 자체가 아니라 사용자 모드 glibc의 고정 크기 자료구조와 `FD_*` 매크로에서 오는 것입니다. 범위를 벗어난 fd에 이 매크로를 쓰는 것은 정의되지 않은 동작(undefined behavior)이며, `FD_SETSIZE`를 재정의하거나 커널을 다시 컴파일해서 우회하려고 기대해서도 안 됩니다. 더 많은 연결을 감시해야 한다면 올바른 방법은 poll이나 epoll로 바꾸는 것입니다.

**둘째, 호출할 때마다 비트맵을 사용자 모드와 커널 모드 사이에서 왕복 복사해야 합니다.** 호출 전에 사용자 모드에서 비트맵을 채우면 `select`가 이를 커널로 복사하고, 반환할 때 커널이 비트맵을 고쳐 쓰고(준비되지 않은 비트를 지움) 다시 사용자 모드로 복사합니다. 커널이 실제로 검사하고 되쓰는 범위는 `nfds`로 결정되므로, fd 번호가 클수록, 감시 대상이 많을수록 이 왕복 비용이 커집니다.

**셋째, 비트맵이 "입력 겸 출력" 인자(value-result)입니다.** 커널은 반환할 때 준비되지 않은 비트를 0으로 지우므로, 다음 라운드에서는 반드시 `FD_ZERO` 후 `FD_SET`을 다시 해야 하며 이전의 관심 목록을 재사용할 수 없습니다. 코드의 "매 라운드마다 다시 비워야 함"이라는 주석이 바로 이것 때문에 생긴 것입니다.

**넷째, 반환 후에도 직접 O(N)으로 순회해야 합니다.** `select`의 반환값은 준비된 fd의 개수만 알려 주고, 구체적으로 어떤 fd가 준비되었는지는 그 자리에서 고쳐 쓰인 `fd_set`에 나타납니다. 애플리케이션은 여전히 후보 범위를 순회하며 `FD_ISSET`을 호출해야 합니다. 연결이 만 개 있는데 하나만 데이터가 와도 만 번을 검사해야 할 수 있습니다.

`timeout` 인자는 그나마 쓸 만합니다. NULL을 넘기면 계속 블로킹되고, 값이 0인 `timeval`을 넘기면 기다리지 않고 즉시 반환(폴링)하며, 구체적인 값을 넘기면 최대 그만큼만 기다립니다.

## poll은 무엇을 개선했나요?

`poll`은 `select`와 같은 시대의 산물이고 발상도 같지만 자료구조를 바꿨습니다. 비트맵 대신 `pollfd` 구조체 배열을 씁니다.

```c
#include <poll.h>

struct pollfd {
    int   fd;       // 감시할 파일 디스크립터
    short events;   // 관심 있는 이벤트, 호출 전에 채움. 예: POLLIN(읽기 가능)
    short revents;  // 실제로 발생한 이벤트, 커널이 채워 넣음
};

int poll(struct pollfd *fds, nfds_t nfds, int timeout);
```

메인 루프는 이렇게 생겼습니다.

```c
struct pollfd fds[MAX];
fds[0].fd = listenfd;
fds[0].events = POLLIN;
// 나머지 fds[i].fd = connfd; fds[i].events = POLLIN;

while (1) {
    int ready = poll(fds, nfds, -1);      // timeout에 -1을 넘기면 무한 블로킹
    for (int i = 0; i < nfds; i++) {
        if (fds[i].revents & POLLIN) {    // 커널이 결과를 revents에 기록함
            // 읽기 이벤트 처리
        }
    }
}
```

`select`와 비교하면 `poll`은 두 가지를 고쳤습니다.

**1024라는 하드 상한이 없습니다.** 몇 개의 fd를 감시할지는 넘겨주는 배열의 크기에 달려 있고, 더 이상 `FD_SETSIZE`에 막히지 않습니다. 상한은 주로 프로세스가 열 수 있는 fd 수에 달려 있습니다.

**관심 이벤트와 발생 이벤트가 분리되었습니다.** `events`는 사용자가 채우는 값(입력)이고, `revents`는 커널이 채워 넣는 값(출력)으로, 두 필드가 각자의 역할을 합니다. 그래서 다음 라운드에서 `select`처럼 관심 목록 전체를 초기화할 필요 없이 `events`를 그대로 두면 됩니다.

하지만 `poll`은 `select`의 가장 치명적인 두 가지 성능 문제를 해결하지 못했습니다. 호출할 때마다 배열 전체를 사용자 모드에서 커널 모드로 복사해야 하고, 반환 후에도 어떤 fd가 준비되었는지 찾으려면 배열 전체를 O(N)으로 순회해야 합니다. 연결 규모가 커지면 비용은 여전히 선형으로 늘어납니다.

쉽게 말해 `poll`은 `select`의 인터페이스를 깔끔하게 정리했을 뿐, 성능 모델은 그대로입니다. 진짜 질적 변화는 epoll에서 일어납니다.

## epoll은 왜 질적인 변화인가요?

`epoll`은 Linux 전용이며 Davide Libenzi가 구현해 **2.5.44** 커널에 도입되었고, glibc 2.3.2부터 래퍼를 제공합니다. "시스템 콜 하나로 모든 것을 해결"하던 방식을 세 개로 쪼개 각자 맡은 일을 하게 했습니다.

```c
#include <sys/epoll.h>

int epoll_create1(int flags);  // epoll 인스턴스를 만들고 fd를 반환 (구 인터페이스는 epoll_create(int size))
int epoll_ctl(int epfd, int op, int fd, struct epoll_event *event);  // 감시할 fd를 추가/삭제/수정
int epoll_wait(int epfd, struct epoll_event *events, int maxevents, int timeout);  // 준비된 이벤트 대기
```

그중 `epoll_ctl`의 `op`에는 세 가지가 있습니다. `EPOLL_CTL_ADD`(등록), `EPOLL_CTL_MOD`(수정), `EPOLL_CTL_DEL`(삭제)입니다. 이벤트는 `epoll_event`로 기술합니다.

```c
typedef union epoll_data {
    void     *ptr;
    int       fd;
    uint32_t  u32;
    uint64_t  u64;
} epoll_data_t;

struct epoll_event {
    uint32_t     events;   // 이벤트 유형. 예: EPOLLIN, EPOLLOUT, EPOLLET
    epoll_data_t data;     // 사용자 데이터. epoll_wait가 반환할 때 그대로 돌려주며, 보통 fd를 저장
};
```

전체를 사용하면 이렇습니다.

```c
int epfd = epoll_create1(0);              // 1단계: 인스턴스 생성

struct epoll_event ev;
ev.events = EPOLLIN;                       // 읽기에 관심, 기본은 수평 트리거
ev.data.fd = listenfd;
epoll_ctl(epfd, EPOLL_CTL_ADD, listenfd, &ev);  // 2단계: 한 번만 등록하면 충분

struct epoll_event events[MAX_EVENTS];
while (1) {
    // 3단계: 실제로 준비된 fd만 반환, n이 준비된 개수
    int n = epoll_wait(epfd, events, MAX_EVENTS, -1);
    for (int i = 0; i < n; i++) {          // 준비된 것만 순회하며 전체를 스캔하지 않음
        int fd = events[i].data.fd;
        if (fd == listenfd) {
            int connfd = accept(listenfd, NULL, NULL);
            ev.events = EPOLLIN;
            ev.data.fd = connfd;
            epoll_ctl(epfd, EPOLL_CTL_ADD, connfd, &ev);  // 새 연결 등록
        } else {
            // fd의 읽기 이벤트 처리
        }
    }
}
```

`select` 코드와 비교하면 차이가 한눈에 보입니다. fd 등록과 이벤트 대기가 분리되었고, `epoll_wait`가 반환하는 `events` 배열에는 **준비된 fd만 들어 있어서** 그것만 순회하면 되며, 더 이상 모든 fd에 하나씩 물어볼 필요가 없습니다.

이 차이는 인터페이스 설계의 잔재주가 아니라 밑바닥의 자료구조가 바뀐 것입니다. epoll 인스턴스 하나는 커널 안에서 `eventpoll` 구조체 하나에 대응하며, 그 안에는 핵심 요소가 두 가지 있습니다.

- **레드-블랙 트리(rbr)**: `epoll_ctl`로 등록된 모든 fd를 저장합니다(fd마다 `epitem` 노드 하나). 추가/삭제/수정은 O(log N)의 트리 연산입니다. fd는 여기에 한 번만 등록되어 계속 머무르며, 호출할 때마다 전체 목록을 커널로 옮겨야 하는 select/poll과 다릅니다.
- **준비 리스트(rdllist)**: "이미 준비된" fd만 저장하는 이중 연결 리스트입니다.

![epoll 내부 아키텍처: epoll_ctl이 interest list를 유지하고, fd가 준비되면 콜백을 통해 ready list에 들어가며, epoll_wait가 준비된 이벤트를 반환](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/io-multiplexing-epoll-architecture.png)

핵심은 콜백 메커니즘입니다. `epoll_ctl`로 fd를 등록하면 커널은 그 fd에 콜백 함수를 걸어 둡니다. 네트워크 카드로 데이터가 와서 어떤 fd가 읽기 가능해지면 이 콜백이 호출되어 해당 준비 객체를 준비 리스트에 연결하고, `epoll_wait`에서 블로킹 중인 스레드를 깨웁니다. 그래서 `epoll_wait`가 할 일은 준비 리스트가 비어 있는지 한 번 보는 것뿐입니다. 있으면 그 안의 이벤트를 사용자 모드로 복사하고, 없으면 잠들어서 콜백이 깨워 주기를 기다립니다. (한 가지 덧붙이면, 레드-블랙 트리와 준비 리스트는 현재 커널의 구현 방식일 뿐이고, `epoll`이 사용자 모드에 약속하는 것은 "등록 집합 + 준비 목록"이라는 추상적 의미뿐입니다. 트리 구조를 안정적인 ABI로 생각해서는 안 됩니다.)

이것이 epoll이 효율적인 뿌리입니다. 연결이 매우 많고 활성 연결이 적은 시나리오에서 `epoll_wait`가 반환한 뒤 순회해야 하는 것은 이번 배치에서 준비된 이벤트뿐이며, "등록된 fd의 총량"과는 무관합니다. fd를 십만 개 등록했는데 세 개만 데이터가 왔다면, `epoll_wait`는 그 세 개만 처리하면 되고 select/poll처럼 매번 전체 집합을 스캔할 필요가 없습니다. 다만 강조해 둘 것은, epoll의 전체 비용이 `epoll_wait`가 반환되는 그 순간만이 아니라는 점입니다. 등록 변경(`epoll_ctl`), 이벤트 콜백, 동시성 락 경합, 준비된 이벤트를 사용자 모드로 복사하는 것도 모두 비용이며, 연결의 활성 비율이 100%에 가까워지면 select/poll에 대한 우위도 줄어듭니다. 한 문장으로 요약하면, select와 poll은 대기할 때마다 전체 감시 집합을 커널에 넘기고 선형으로 스캔합니다. epoll은 감시 집합을 커널에 장기간 보관하고, 대기할 때는 이미 준비된 이벤트만 가져옵니다. 그래서 fd가 많고 활성 연결이 적은 시나리오에 더 적합합니다.

데이터 복사도 줄었습니다. fd는 `epoll_ctl`로 레드-블랙 트리에 한 번 등록되고, 이후 `epoll_wait`를 반복 호출해도 전체 fd 목록을 다시 넘길 필요가 없습니다.

여기서 널리 퍼진 잘못된 설명을 바로잡아야 합니다. "epoll이 빠른 이유는 mmap으로 커널과 사용자 모드가 메모리를 공유해 복사를 없앴기 때문이다"라는 말은 틀렸습니다. epoll의 커널 구현을 보면 `epoll_wait`는 반환할 때 `__put_user`로 준비된 이벤트를 사용자 모드의 `events` 배열에 실제로 복사하며, mmap 공유 영역 같은 것은 없습니다. epoll이 줄인 복사는 다른 것입니다. select/poll처럼 "호출할 때마다 전체 fd 목록을 커널로 옮기는" 반복 복사를 줄인 것이지, 준비된 이벤트를 반환하는 이 한 번의 복사를 없앤 것이 아닙니다. 이 두 가지를 혼동하면 안 됩니다.

## 수평 트리거와 엣지 트리거는 무엇이 다른가요?

epoll은 두 가지 트리거 모드를 지원하는데, 이것이 select/poll에는 없는 epoll만의 능력이며 면접과 실무에서 가장 쉽게 함정에 빠지는 부분이기도 합니다.

**수평 트리거(LT, Level Triggered)** 는 기본 모드입니다. fd에 읽지 않은 데이터가 남아 있는 한(또는 쓸 공간이 남아 있는 한) `epoll_wait`를 호출할 때마다 계속 알려 줍니다. select와 poll에는 이 모드만 있습니다.

**엣지 트리거(ET, Edge Triggered)** 는 `EPOLLET` 플래그를 명시적으로 추가해야 합니다. 상태가 **변하는** 그 순간에만 한 번 알려 줍니다.

구체적인 시나리오로 차이를 설명해 보겠습니다(Linux man page의 고전적인 예이기도 합니다). 상대방이 socket에 2 KB의 데이터를 썼다고 가정합니다.

- LT 모드: `epoll_wait`가 읽기 가능하다고 알려 줍니다. 1 KB만 읽었고 버퍼에 1 KB가 남았습니다. 다음 `epoll_wait`도 "여기 읽지 않은 데이터가 있다"고 계속 알려 주며, 2 KB를 모두 읽을 때까지 이어집니다.
- ET 모드: `epoll_wait`가 한 번 알려 줍니다. 1 KB만 읽고 떠났다면, 남은 1 KB는 상대방이 새 데이터를 써서 상태가 다시 변하지 않는 한 `epoll_wait`가 자발적으로 다시 알려 주지 않습니다. 이 1 KB가 버퍼에 오래 남아서 연결이 계속 처리되지 못할 수 있습니다.

![수평 트리거와 엣지 트리거 비교: LT는 데이터를 다 읽지 않으면 계속 알리고, ET는 상태가 변할 때 한 번만 알림](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/io-multiplexing-lt-vs-et.png)

따라서 ET를 쓰려면 두 가지 철칙을 지켜야 합니다. **fd를 논블로킹으로 설정**하고, **`EAGAIN`(또는 `EWOULDBLOCK`)이 반환될 때까지 `read`를 반복**해서 한 번에 데이터를 완전히 비워야 합니다. 전형적인 ET 읽기는 이렇습니다.

```c
// 전제: connfd가 논블로킹으로 설정되어 있고, 등록할 때 EPOLLET를 지정함
while (1) {
    ssize_t n = read(connfd, buf, sizeof(buf));
    if (n > 0) {
        // 이 데이터를 처리한 뒤 계속 반복해서 버퍼를 비움
    } else if (n == 0) {
        close(connfd);                 // 상대방이 연결을 닫음
        break;
    } else {  // n < 0
        if (errno == EAGAIN || errno == EWOULDBLOCK)
            break;                      // 데이터를 다 읽음. 이것이 정상적인 종료 지점
        if (errno == EINTR)
            continue;                   // 시그널에 의해 중단됨, 재시도
        close(connfd);                  // 진짜 오류
        break;
    }
}
```

fd가 블로킹이라면 데이터가 없는 마지막 `read`가 스레드 전체를 여기서 멈춰 버립니다. ET와 논블로킹 fd가 반드시 짝을 이뤄야 하는 이유입니다.

ET의 장점은 `epoll_wait`가 깨어나는 횟수를 줄인다는 것으로, 극한의 처리량을 추구하면서 읽기/쓰기 로직을 엄밀하게 작성할 수 있는 시나리오에 적합합니다. 대신 프로그래밍 난도가 눈에 띄게 높아지며, `EAGAIN`까지 읽지 않아 연결이 오래 정체되는 것이 이런 코드에서 가장 흔한 버그입니다. 반대로 "다 읽겠다"며 활성 fd 하나만 계속 읽으면 다른 연결이 굶을 수 있으므로, 실무에서는 fd마다 한 라운드의 처리 예산을 두고 애플리케이션 계층의 준비 큐와 함께 순환시키기도 합니다. LT는 프로그래밍이 쉽고 실수하기 어려우며, 대부분의 비즈니스는 LT로 충분합니다. Nginx처럼 성능에 민감한 서비스에서나 ET를 씁니다.

프로덕션 수준의 이벤트 루프를 작성할 때는 읽기만 잘해서는 부족하고 처리해야 할 가장자리 케이스가 많습니다. `epoll_wait`가 시그널에 의해 중단되어 `EINTR`을 반환하면 재시도해야 하고, ET에서는 `accept`도 `EAGAIN`까지 반복해야 하며, `EPOLLERR`/`EPOLLHUP`/`EPOLLRDHUP`은 읽기/쓰기 이벤트와 함께 판단해야 합니다. `read`가 0을 반환하면 상대방이 쓰기 방향을 닫았다는 뜻이고, `write`는 일부만 쓰는 short write가 있을 수 있으므로 다 보내지 못한 데이터를 직접 버퍼링하고 필요할 때 `EPOLLOUT`을 등록해야 합니다. 여러 스레드가 같은 fd를 처리한다면 `EPOLLONESHOT`과 재무장(rearm)을 함께 쓰는 것을 고려하세요.

## 세 가지 횡단 비교

앞에서 나누어 설명한 내용을 표 하나로 모아 가로로 비교해 봅니다.

| 항목                   | select                                                                       | poll                                                                | epoll                                                                        |
| ---------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 플랫폼                 | 크로스 플랫폼 지원이 좋음. Unix, Windows 모두 있음(Windows에서는 주로 socket용) | 주로 Unix 계열 시스템                                               | Linux 전용(Linux 2.6+)                                                       |
| 커널 측 관리           | 호출할 때마다 fd 집합을 임시로 검사                                          | 호출할 때마다 fd 배열을 임시로 검사                                 | interest list와 ready list를 장기간 유지. Linux 현재 구현은 보통 레드-블랙 트리와 준비 리스트를 사용 |
| fd 개수 제한           | `FD_SETSIZE`의 제한을 받음. Linux glibc에서는 보통 1024이며 0~1023번 fd만 안전하게 처리 | `FD_SETSIZE` 제한은 없지만 `RLIMIT_NOFILE`과 메모리 제약을 받음      | `FD_SETSIZE` 제한은 없지만 파일 디스크립터, 메모리, `max_user_watches` 등의 제한을 받음 |
| 대기할 때마다 넘기는 인자 | 매 라운드 전체 비트맵을 넘기고, 반환 후 집합이 수정되므로 다음 라운드에 다시 만들어야 함 | 매 라운드 전체 `pollfd` 배열을 넘기고, 커널이 `revents`를 채움(`events`는 다시 만들 필요 없음) | 감시 집합은 `epoll_ctl`로 유지하고, `epoll_wait`는 준비된 이벤트만 받음     |
| 준비된 fd를 찾는 비용  | `nfds - 1`까지 스캔, 보통 O(N)으로 표기                                      | 배열 전체를 순회, O(N)                                              | 대기 단계에서 전체 감시 집합을 스캔하지 않으며, 반환 비용은 주로 준비된 이벤트 수에 달려 있음 |
| 트리거 모드            | LT만                                                                         | LT만                                                                | 기본 LT, ET(`EPOLLET`)도 지원                                                |

![select, poll, epoll 비교: 자료구조, fd 제한, 대기할 때마다 넘기는 인자, 준비된 fd를 찾는 비용, 트리거 모드](https://oss.javaguide.cn/github/javaguide/cs-basics/operating-system/io-multiplexing-select-poll-epoll.png)

## epoll은 만능이 아닙니다

여기까지 오면 "epoll이 전면적으로 압도한다"는 결론을 내리기 쉽지만, 실무에서는 그렇게 단정적이지 않습니다. 기억해 둘 만한 경계가 몇 가지 있습니다.

**연결이 적고 모두 활성이라면 epoll이 반드시 더 빠르지는 않습니다.** epoll이 레드-블랙 트리를 유지하고, 콜백을 걸고, 준비 리스트를 거치는 이 메커니즘 자체에는 고정 비용이 있습니다. 감시하는 fd가 수십 개뿐이고 거의 매번 데이터가 있다면, select/poll처럼 "한 번에 쭉 순회"하는 방식이 오히려 더 직접적이고 비용도 적습니다. epoll의 주 무대는 **대량의 연결 + 대부분 유휴** 상태입니다. 수만 개의 장기 연결이 걸려 있고 같은 시각에 활성인 것은 소수일 때, 준비된 몇 개만 보는 것이 진짜 이득이 됩니다.

**Linux 전용입니다.** macOS와 BSD에서는 `kqueue`, Windows에서는 IOCP가 대응합니다. 크로스 플랫폼 네트워크 프로그램을 작성한다면 보통 epoll을 직접 호출하지 않고 libevent, libuv 같은 래퍼 라이브러리를 사용해서, Linux에서는 epoll을, 다른 시스템에서는 해당 구현을 타게 합니다.

**Thundering Herd 문제.** 여러 프로세스/스레드가 같은 listen fd에서 이벤트를 기다릴 때, 연결 하나가 도착하면 모두 깨어날 수 있지만 `accept`에 성공하는 것은 하나뿐이고 나머지는 헛수고를 합니다. Linux 4.5 이후에는 `EPOLLEXCLUSIVE` 플래그로 완화할 수 있으며, 커널이 여러 exclusive waiter 중 하나, 또는 소수만 깨우게 합니다. 모든 배포 형태(예: 여러 epoll 인스턴스, exclusive가 아닌 등록과의 혼용)에서 "엄밀하게 하나만 깨운다"는 것을 보장하지는 않습니다.

**ET 모드의 함정은 앞에서 이미 언급했습니다.** `EAGAIN`까지 읽지 않고 빠뜨리면 남은 데이터가 오랫동안 다시 알림을 일으키지 않아 연결이 계속 처리되지 못할 수 있습니다. 이것은 성능 문제가 아니라 정확성 문제이며 디버깅도 은밀합니다. 확신이 없다면 순순히 LT를 쓰세요.

## 이들은 어디에 쓰이나요?

이 메커니즘은 교과서에 머무는 개념이 아니며, 흔히 쓰이는 고성능 컴포넌트의 밑바닥에 모두 있습니다.

**Redis**는 싱글 스레드 이벤트 루프 + I/O 멀티플렉싱의 전형입니다. 클라이언트마다 스레드를 만들지 않고, 스레드 하나가 멀티플렉싱으로 수많은 socket을 동시에 감시하다가 준비된 것의 이벤트 핸들러를 호출합니다. Redis는 자체적으로 래퍼 계층(`ae.c`)을 두고 플랫폼에 따라 epoll, kqueue, select 중 하나를 선택합니다. 이것이 싱글 스레드로도 고동시성을 감당할 수 있는 핵심 이유 중 하나이며, 멀티스레드의 컨텍스트 스위칭과 락 경합을 없앱니다.

![파일 이벤트 핸들러(file event handler)](https://oss.javaguide.cn/github/javaguide/database/redis/redis-event-handler.png)

자주 오해되는 점을 하나 보충합니다. Redis 6.0이 멀티스레드를 도입했지만, 추가된 것은 네트워크 I/O 읽기/쓰기와 프로토콜 파싱 부분뿐이고 명령의 실제 실행은 여전히 싱글 스레드입니다. 멀티플렉싱 이벤트 루프의 핵심은 그대로이며, 멀티스레드는 "socket 읽기, 요청 파싱" 같은 시간이 드는 작업을 몇 개의 스레드에 나눠서 싱글 스레드의 병목이 되지 않게 할 뿐입니다.

자세한 설명은 이 글을 읽어 보시길 추천합니다: [Redis 자주 나오는 면접 질문 정리(상)](https://javaguide.cn/database/redis/redis-questions-01.html).

**Nginx**는 멀티 프로세스 + epoll이며 ET 모드를 사용합니다. 논블로킹 socket과 함께 써서 깨어날 때마다의 처리를 최소화하는데, 이것이 적은 수의 프로세스로 대량의 연결을 감당하는 밑바탕입니다.

**Java NIO**의 `Selector`는 멀티플렉싱의 Java 래퍼입니다. Linux에서 `Selector`의 밑바닥은 epoll(`EPollSelectorImpl`에 해당)을 타고, 다른 시스템에서는 해당 구현으로 바뀌며, 이 전환은 상위 코드에 투명합니다.

![Selector 동작 개념도](https://oss.javaguide.cn/github/javaguide/java/nio/selector-channel-selectionkey.png)

Netty는 표준 NIO 외에도 네이티브 epoll 전송 계층(`EpollEventLoop`)을 별도로 제공하며, JDK의 래퍼 계층을 우회해서 epoll에 바로 연결해 Linux에서 더 높은 성능을 끌어낼 수 있습니다. 여기서는 버전 차이를 유의해야 합니다. Netty 4.0의 네이티브 epoll transport는 엣지 트리거를 내세웠지만, Netty 4.2에서는 `EpollMode`가 deprecated로 표시되었고 transport가 항상 수평 트리거를 사용한다고 명시되어 있습니다. 중간의 4.1 각 마이너 버전의 동작은 사용하는 버전의 소스와 API를 기준으로 해야 합니다.

또한 Java I/O 모델에 대한 자세한 설명은 이 글을 읽어 보세요: [Java I/O 모델 상세 해설](https://javaguide.cn/java/io/io-model.html).

## 면접에서는 어떻게 답하나요?

"I/O 멀티플렉싱은 어떤 문제를 해결하나요?"라는 질문에 "read를 더 빠르게 만든다"고 답하면 안 됩니다. 해결하는 것은 "기다림"의 문제입니다. 스레드 하나가 단일 연결에서 블로킹되지 않고, fd 묶음을 `select`, `poll`, `epoll`에 맡겨서 준비된 fd를 그때그때 처리합니다. 데이터를 커널 버퍼에서 사용자 버퍼로 실제로 복사하는 `read/recv`는 여전히 애플리케이션이 직접 호출하므로, 동기 I/O 모델에 속합니다.

`select`, `poll`, `epoll`의 차이는 세 가지로 풀 수 있습니다. 첫째, 자료구조가 다릅니다. `select`는 고정 크기의 `fd_set` 비트맵을 쓰며 Linux glibc에서는 보통 1024의 제한을 받습니다. `poll`은 `pollfd` 배열로 바꿔서 `FD_SETSIZE`를 우회했지만, 배열은 여전히 매번 커널로 전달됩니다. `epoll`은 감시 집합을 커널에 장기간 두고 `epoll_ctl`로 추가/삭제/수정하며, `epoll_wait`는 준비된 이벤트만 가져옵니다.

둘째, 성능 모델이 다릅니다. `select`와 `poll`은 대기할 때마다 전체 집합을 넘겨야 하고 반환 후에도 선형으로 스캔해야 해서, 연결은 많은데 활성은 적을 때 큰 손해입니다. `epoll`은 fd가 많고 활성 연결이 적은 경우에 적합한데, 대기 단계에서 전체 감시 집합을 스캔할 필요가 없고 반환 비용이 주로 이번 라운드에 준비된 이벤트 수에 달려 있기 때문입니다. 다만 모든 시나리오에서 더 빠른 것은 아니며, 연결이 아주 적고 모두 활성일 때는 콜백, 레드-블랙 트리, 준비 리스트를 유지하는 고정 비용도 계산에 넣어야 합니다.

셋째, `epoll`의 LT/ET는 꼬리 질문으로 자주 나옵니다. LT는 기본 모드로, 버퍼에 아직 읽지 않은 데이터가 있으면 다음에도 알려 줍니다. ET는 상태가 변할 때 한 번만 알리므로 반드시 논블로킹 fd와 함께 쓰고 `EAGAIN`까지 반복해서 읽어야 합니다. 면접에서 이 말을 분명히 설명하고, 거기에 `EINTR`, short write, `EPOLLHUP/EPOLLERR` 같은 프로덕션 코드가 처리해야 하는 가장자리 케이스까지 보태면 개념만 외운 사람은 아니라는 인상을 줄 수 있습니다.

## 참고 자료

- [W. Richard Stevens 《UNIX Network Programming》 Chapter 6 (select/poll과 다섯 가지 I/O 모델)](https://notes.shichao.io/unp/ch6/)
- [epoll(7) - Linux manual page](https://man7.org/linux/man-pages/man7/epoll.7.html)
- [epoll_create(2) / epoll_ctl(2) / epoll_wait(2) - Linux manual pages](https://man7.org/linux/man-pages/man2/epoll_ctl.2.html)
- [epoll final interface (LWN, epoll이 2.5.44에 도입되었음을 기록)](https://lwn.net/Articles/16026/)
