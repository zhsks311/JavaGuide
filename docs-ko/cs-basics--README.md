---
title: "컴퓨터 기초 지식 체계: 컴퓨터 네트워크, 운영체제, 자료구조와 알고리즘"
description: 컴퓨터 기초 면접 및 학습 로드맵입니다. 컴퓨터 네트워크, 운영체제, 자료구조, 알고리즘, Linux, TCP/IP, HTTP, DNS 등의 내용을 다루며, 신입 공채와 경력 채용 대비에 적합합니다.
icon: "mdi:desktop-classic"
sitemap:
  changefreq: weekly
  priority: 0.95
head:
  - - meta
    - name: keywords
      content: 컴퓨터 기초,컴퓨터 기초 지식 정리,컴퓨터 기초 면접 질문,컴퓨터 네트워크,컴퓨터 네트워크 면접 질문,운영체제,운영체제 면접 질문,자료구조,자료구조 면접 질문,알고리즘,알고리즘 면접 질문,Linux,TCP/IP,HTTP,DNS,백엔드 면접,Java 면접,면접 단골 지식
  - - meta
    - property: og:title
      content: "컴퓨터 기초 지식 체계: 컴퓨터 네트워크, 운영체제, 자료구조와 알고리즘"
  - - meta
    - property: og:description
      content: 컴퓨터 네트워크, 운영체제, 자료구조와 알고리즘 등 컴퓨터 기초 지식을 정리했습니다. 백엔드 개발자의 신입 공채와 경력 채용 대비에 적합합니다.
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/README.md

이 **컴퓨터 기초 지식 체계**는 백엔드 학습과 면접 복습을 위해, 이 사이트의 컴퓨터 기초 관련 글을 "컴퓨터 네트워크 -> 운영체제 -> 자료구조 -> 알고리즘" 순서로 정리한 것입니다.

시간이 부족하다면 먼저 [컴퓨터 네트워크 자주 나오는 면접 질문 정리](cs-basics--network--other-network-questions.md)와 [운영체제 자주 나오는 면접 질문 정리](cs-basics--operating-system--operating-system-basic-questions-01.md)를 보고 빈출 질문 목록을 빠르게 만들어 두는 것을 권합니다. 기초를 체계적으로 보충하고 싶다면 아래 주제 순서대로 진행하면 됩니다.

사이트 전체에 **300장 이상의 기술 그림**이 있어, 그림으로 설명하는 방식으로 추상적인 개념을 명확히 풀어 줍니다. 건조한 글의 나열이 아닙니다.

![컴퓨터 기초 지식 정리 내용 개요](https://oss.javaguide.cn/github/javaguide/cs-basics/network/cs-basics-overview.png)

## 이런 분에게 적합합니다

- 컴퓨터 기초를 체계적으로 보충하고 있는 백엔드 개발자.
- 신입 공채, 경력 채용, 대형·중견 IT 기업의 백엔드 면접을 준비하는 분.
- 네트워크, 운영체제, 자료구조, 알고리즘을 하나의 완전한 지식 체계로 엮고 싶은 독자.
- 이미 비즈니스 코드를 작성해 본 적은 있지만 TCP/IP, HTTP, 프로세스와 스레드, 메모리 관리, 트리와 그래프, 정렬 등의 기초가 탄탄하지 않은 엔지니어.

## 학습 포인트

- 컴퓨터 네트워크는 계층 모델, TCP/UDP, HTTP/HTTPS, DNS, ARP, NAT, 그리고 흔한 네트워크 보안 문제를 중점적으로 이해합니다.
- 운영체제는 프로세스와 스레드, 락과 동기화, 메모리 관리, 가상 메모리, Zero-Copy, I/O 멀티플렉싱, 파일 시스템, Linux 기초와 Shell 사용법을 중점적으로 이해합니다.
- 자료구조는 배열, 연결 리스트, 스택, 큐, 해시 테이블, 트리, 그래프, 힙, Trie, Union-Find, 스킵 리스트, 레드-블랙 트리, 블룸 필터, LRU의 특징과 적용 상황을 중점적으로 이해합니다.
- 알고리즘은 복잡도 분석, 이진 탐색, 투 포인터, 슬라이딩 윈도우, DFS/BFS, 백트래킹, 동적 계획법, 탐욕법, Top K, 정렬, 문자열, 연결 리스트, 그리고 LeetCode 빈출 문제를 중점적으로 이해합니다.
- 면접에서는 "개념 -> 원리 -> 비교 -> 상황 -> 자주 나오는 문제"를 하나의 완결된 답변으로 엮을 수 있어야 합니다.

## 권장 읽기 순서

1. [컴퓨터 네트워크 주제](cs-basics--network--README.md): 계층 모델, HTTP, TCP, DNS와 자주 나오는 네트워크 면접 질문부터 시작해 네트워크 통신에 대한 전체적인 인식을 세웁니다.
2. [운영체제 주제](cs-basics--operating-system--README.md): 프로세스와 스레드, 메모리, 파일 시스템, Linux와 Shell을 이해하여 동시성 프로그래밍, JVM, 데이터베이스의 기반을 다집니다.
3. [자료구조 주제](cs-basics--data-structure--README.md): 선형 리스트, 해시 테이블, 트리, 그래프, 힙, Trie, Union-Find, 스킵 리스트, 레드-블랙 트리, 블룸 필터, LRU 등 흔히 쓰이는 구조를 익힙니다.
4. [알고리즘 주제](cs-basics--algorithms--README.md): 복잡도 분석, 핵심 알고리즘 템플릿, LeetCode 빈출 문제와 함께 연습합니다.
5. 면접 질문으로 돌아가 부족한 부분을 보완합니다. 네트워크와 운영체제의 빈출 질문을 중점적으로 복기한 뒤, 자료구조와 알고리즘 문제를 유형별로 한 번 풀어 봅니다.

목표 회사가 알고리즘을 중시한다면 3단계와 4단계를 합쳐서 복습하는 것을 권합니다. 자료구조 하나를 본 뒤 해당 유형의 문제를 바로 푸는 식입니다. 예를 들어 [해시 테이블](cs-basics--data-structure--hash-table.md)을 본 뒤에는 Two Sum과 누적 합 문제를, [힙](cs-basics--data-structure--heap.md)을 본 뒤에는 [Top K](cs-basics--algorithms--top-k.md)를, [트리](cs-basics--data-structure--tree.md)와 [그래프](cs-basics--data-structure--graph.md)를 본 뒤에는 [DFS와 BFS](cs-basics--algorithms--dfs-bfs.md), [백트래킹](cs-basics--algorithms--backtracking.md), [동적 계획법](cs-basics--algorithms--dynamic-programming.md)을 집중적으로 연습합니다.

## 핵심 글

### 컴퓨터 네트워크

- [컴퓨터 네트워크 주제](cs-basics--network--README.md): 프로토콜 계층별로 컴퓨터 네트워크 핵심 지식과 빈출 면접 질문을 정리했습니다.
- [컴퓨터 네트워크 자주 나오는 면접 질문 정리(상)](cs-basics--network--other-network-questions.md): OSI/TCP-IP 모델, HTTP, HTTPS, DNS 등 기초 질문을 다룹니다.
- [컴퓨터 네트워크 자주 나오는 면접 질문 정리(하)](cs-basics--network--other-network-questions2.md): TCP, UDP, 네트워크 보안, Socket 등 자주 나오는 질문을 이어서 보충합니다.
- [OSI 7계층 모델과 TCP/IP 4계층 모델 상세 설명](cs-basics--network--osi-and-tcp-ip-model.md): 네트워크 계층과 프로토콜 역할에 대한 인식을 세웁니다.
- [URL을 입력하고 페이지가 표시되기까지 도대체 무슨 일이 일어날까?](cs-basics--network--the-whole-process-of-accessing-web-pages.md): 하나의 완전한 요청으로 DNS, TCP, HTTP, 브라우저 렌더링 등의 지식 포인트를 연결합니다.
- [HTTP vs HTTPS](cs-basics--network--http-vs-https.md), [HTTP 1.0 vs HTTP 1.1](cs-basics--network--http1.0-vs-http1.1.md), [HTTP 상태 코드 정리](cs-basics--network--http-status-codes.md): HTTP 관련 빈출 시험 포인트를 한데 모아 이해합니다.
- [TCP 3-way Handshake와 4-way Handshake](cs-basics--network--tcp-connection-and-disconnection.md), [TCP 전송 신뢰성 보장](cs-basics--network--tcp-reliability-guarantee.md): TCP의 가장 핵심적인 연결 관리와 신뢰성 있는 전송 메커니즘을 익힙니다.

### 운영체제

- [운영체제 주제](cs-basics--operating-system--README.md): 운영체제 기초부터 Linux 관련 자주 나오는 문제까지 다룹니다.
- [운영체제 자주 나오는 면접 질문 정리(상)](cs-basics--operating-system--operating-system-basic-questions-01.md): 운영체제 기초, 프로세스와 스레드, 데드락, 메모리 관리 등의 질문을 다룹니다.
- [운영체제 자주 나오는 면접 질문 정리(하)](cs-basics--operating-system--operating-system-basic-questions-02.md): 파일 시스템, I/O, Linux 등 면접 시험 포인트를 이어서 정리합니다.
- [프로세스와 스레드 상세 설명: 차이, 상태, 통신, Context Switch, 가상 스레드](cs-basics--operating-system--process-and-thread.md): 프로세스와 스레드의 자원 경계, 상태 전이, Context Switch, Java 가상 스레드를 명확히 설명합니다.
- [프로세스 간 통신(IPC) 상세 설명: 파이프, 메시지 큐, 공유 메모리, Socket, Binder](cs-basics--operating-system--ipc.md): 파이프, 메시지 큐, 공유 메모리, Socket, Binder 등의 IPC 메커니즘을 비교합니다.
- [운영체제 락과 동기화 메커니즘 상세 설명: mutex, semaphore, condition variable, spinlock, futex](cs-basics--operating-system--os-lock-and-sync.md): 임계 구역, 뮤텍스, 세마포어, 조건 변수, 스핀락, futex를 명확히 설명합니다.
- [운영체제 메모리 관리 상세 설명: 페이징, 세그멘테이션, 페이지 교체, Swap, OOM](cs-basics--operating-system--memory-management.md): 메모리 할당, 메모리 단편화, 페이지 테이블, TLB, 페이지 교체, Swap, OOM을 명확히 설명합니다.
- [가상 메모리 상세 설명: 주소 변환, TLB, 페이지 폴트, 페이지 교체](cs-basics--operating-system--virtual-memory.md): 페이징, 페이지 테이블, TLB, 페이지 폴트, 페이지 교체를 명확히 설명합니다.
- [운영체제 파일 시스템 상세 설명: inode, VFS, Page Cache, 저널링 메커니즘](cs-basics--operating-system--file-system.md): inode, dentry, 파일 디스크립터, VFS, Page Cache, 저널링 메커니즘을 명확히 설명합니다.
- [I/O 멀티플렉싱 상세 설명: select, poll, epoll의 원리와 차이](cs-basics--operating-system--io-multiplexing.md): select, poll, epoll의 구현 원리, 성능 차이, 적용 상황을 명확히 설명합니다.
- [Zero-Copy 상세 설명: mmap, sendfile, splice](cs-basics--operating-system--zero-copy.md): 기존 I/O, mmap, sendfile, splice의 복사 경로와 엔지니어링 적용을 명확히 설명합니다.
- [Linux 기초 지식 정리](cs-basics--operating-system--linux-intro.md): Linux 디렉터리, 파일 권한, 자주 쓰는 명령어와 시스템 기초를 익힙니다.
- [Shell 프로그래밍 기초 지식 정리](cs-basics--operating-system--shell-intro.md): 스크립트 작성, 변수, 흐름 제어, 자주 쓰는 명령어 능력을 보충합니다.

### 자료구조

- [자료구조 주제](cs-basics--data-structure--README.md): 구조 유형별로 흔히 쓰는 자료구조와 그림 설명을 정리했습니다.
- [선형 자료구조 상세 설명](cs-basics--data-structure--linear-data-structure.md): 배열, 연결 리스트, 스택, 큐의 저장 특성과 연산 복잡도를 이해합니다.
- [해시 테이블 면접 질문 정리](cs-basics--data-structure--hash-table.md): 해시 함수, 해시 충돌, 확장(resize), 그리고 Java `HashMap`과의 관계를 이해합니다.
- [트리 구조 상세 설명](cs-basics--data-structure--tree.md): 이진 트리, 이진 탐색 트리, AVL, B 트리, B+ 트리 등 흔한 트리 구조를 익힙니다.
- [그래프 상세 설명](cs-basics--data-structure--graph.md): 그래프의 표현, DFS, BFS, 최단 경로 등 기초 알고리즘을 이해합니다.
- [힙 상세 설명](cs-basics--data-structure--heap.md), [레드-블랙 트리 상세 설명](cs-basics--data-structure--red-black-tree.md), [블룸 필터 상세 설명](cs-basics--data-structure--bloom-filter.md): 자주 쓰이는 엔지니어링 구조와 면접 시험 포인트를 보충합니다.
- [Trie(접두사 트리) 면접 질문 정리](cs-basics--data-structure--trie.md), [Union-Find 면접 질문 정리](cs-basics--data-structure--union-find.md), [스킵 리스트 면접 질문 정리](cs-basics--data-structure--skip-list.md), [LRU 캐시 면접 질문 정리](cs-basics--data-structure--lru-cache.md): 문자열 집합, 연결성, Redis ZSet, 캐시 교체 등 빈출 상황을 보충합니다.

자료구조를 복습할 때는 Java와 데이터베이스 주제도 함께 돌아보세요. 배열/연결 리스트/해시 테이블은 [Java 컬렉션](java--collection--README.md)에, B+ 트리는 [MySQL 인덱스](database--mysql--mysql-index.md)에, 스킵 리스트는 [Redis 스킵 리스트](database--redis--redis-skiplist.md)에, LRU와 블룸 필터는 캐시 상황에 대응합니다.

### 알고리즘

- [알고리즘 주제](cs-basics--algorithms--README.md): 흔한 알고리즘 사상, LeetCode 빈출 문제, 고전 정렬을 정리했습니다.
- [시간 복잡도와 공간 복잡도 면접 가이드](cs-basics--algorithms--complexity-analysis.md): Big O, 재귀 복잡도, 흔한 복잡도 오판을 익힙니다.
- [이진 탐색 면접 질문 정리](cs-basics--algorithms--binary-search.md), [투 포인터와 슬라이딩 윈도우 면접 질문 정리](cs-basics--algorithms--two-pointers-and-sliding-window.md): 배열, 문자열, 연결 리스트 문제에서 가장 흔한 손코딩 템플릿을 익힙니다.
- [DFS와 BFS 면접 질문 정리](cs-basics--algorithms--dfs-bfs.md), [백트래킹 알고리즘 면접 질문 정리](cs-basics--algorithms--backtracking.md): 트리, 그래프, 행렬 탐색, 순열·조합, 경로 열거를 익힙니다.
- [동적 계획법 면접 질문 정리](cs-basics--algorithms--dynamic-programming.md), [탐욕 알고리즘 면접 질문 정리](cs-basics--algorithms--greedy.md), [Top K 문제 면접 질문 정리](cs-basics--algorithms--top-k.md): 최적값, 구간 탐욕, 힙, 데이터 스트림 관련 유형을 보충합니다.
- [고전 알고리즘 사상 정리](cs-basics--algorithms--classical-algorithm-problems-recommendations.md): 이진 탐색, 투 포인터, 슬라이딩 윈도우, 백트래킹, 동적 계획법 등 흔한 사상을 다룹니다.
- [흔한 자료구조별 고전 LeetCode 문제 추천](cs-basics--algorithms--common-data-structures-leetcode-recommendations.md): 자료구조 유형별로 문제 풀이 로드맵을 정리했습니다.
- [흔한 문자열 알고리즘 문제 몇 가지](cs-basics--algorithms--string-algorithm-problems.md), [흔한 연결 리스트 알고리즘 문제 몇 가지](cs-basics--algorithms--linkedlist-algorithm-problems.md): 빈출 문제 유형을 집중적으로 연습합니다.
- [검지 Offer 일부 코딩 문제](cs-basics--algorithms--the-sword-refers-to-offer.md), [10대 고전 정렬 알고리즘 정리](cs-basics--algorithms--10-classical-sorting-algorithms.md): 면접 전에 복기하기에 적합합니다.

알고리즘 문제 풀이는 먼저 유형별 템플릿을 확실히 쓸 수 있게 만든 뒤 문제 목록을 푸는 것을 권합니다. [고전 알고리즘 사상 정리](cs-basics--algorithms--classical-algorithm-problems-recommendations.md)는 유형별로 풀기에, [흔한 자료구조별 고전 LeetCode 문제 추천](cs-basics--algorithms--common-data-structures-leetcode-recommendations.md)은 자료구조별로 풀기에 적합합니다.

## 빈출 질문

- OSI 7계층 모델과 TCP/IP 4계층 모델은 각각 무엇인가요? 각 계층은 어떤 문제를 해결하나요?
- URL을 입력하고 페이지가 표시되기까지 어떤 단계를 거치나요?
- HTTP와 HTTPS는 어떻게 다른가요? HTTPS는 왜 더 안전한가요?
- TCP 3-way Handshake와 4-way Handshake는 각각 어떤 문제를 해결하나요? TIME_WAIT는 왜 존재하나요?
- TCP는 어떻게 신뢰성 있는 전송을 보장하나요? TCP와 UDP는 어떻게 선택하나요?
- 프로세스와 스레드는 어떻게 다른가요? 데드락이란 무엇이고 어떻게 피하나요?
- 운영체제의 메모리 관리, 가상 메모리, 페이징과 세그멘테이션은 각각 무엇인가요?
- 배열, 연결 리스트, 스택, 큐, 트리, 그래프, 힙은 각각 어떤 상황에 적합한가요?
- 해시 테이블, 레드-블랙 트리, B+ 트리, 스킵 리스트, 블룸 필터, LRU는 실무에서 주로 어디에 쓰이나요?
- 알고리즘 문제를 풀 때 유형별로 풀이 템플릿을 어떻게 세우나요?

## 관련 주제

- [Java 지식 체계](java--README.md)
- [데이터베이스 지식 체계](database--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [고성능 시스템 지식 체계](high-performance--README.md)
- [시스템 설계](system-design--README.md)
- [컴퓨터 기초 도서 추천](books--cs-basics.md)
