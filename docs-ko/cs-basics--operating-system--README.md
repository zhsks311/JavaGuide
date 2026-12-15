---
title: "운영체제 특집: 프로세스와 스레드, 메모리 관리, 파일 시스템, I/O 멀티플렉싱, Linux와 Shell"
description: 운영체제 면접과 학습 로드맵으로, 프로세스와 스레드, 프로세스 간 통신, 락과 동기화 메커니즘, 데드락, 가상 메모리, 제로카피, I/O 멀티플렉싱, 파일 시스템, Linux 기초, Shell 프로그래밍, 운영체제 단골 면접 질문을 다룹니다.
category: 컴퓨터 기초
tag:
  - 운영체제
  - Linux
  - Shell
sidebar: false
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 운영체제,운영체제 면접 질문,프로세스,스레드,프로세스 간 통신,IPC,락과 동기화,뮤텍스,세마포어,조건 변수,futex,데드락,메모리 관리,가상 메모리,제로카피,I/O 멀티플렉싱,select,poll,epoll,파일 시스템,Linux,Shell,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/operating-system/README.md

이 **운영체제 특집**은 백엔드 학습과 면접 준비를 위해 운영체제 기초, 프로세스와 스레드, 프로세스 간 통신, 락과 동기화, 메모리 관리, 가상 메모리, 제로카피, I/O 멀티플렉싱, 파일 시스템, Linux와 Shell 관련 내용을 정리한 것입니다.

## 이런 분께 적합합니다

- 운영체제 기초를 체계적으로 공부하는 백엔드 개발자.
- 신입 공채, 경력 채용, 중대형 기업의 운영체제 면접 질문을 준비하는 분.
- 프로세스와 스레드, 데드락, 메모리 관리, Linux 명령어를 단편적으로만 외우고 있는 독자.
- Java 동시성, JVM, 데이터베이스, 네트워크 프로그래밍의 기반을 다지고 싶은 엔지니어.

## 학습 포인트

- 운영체제는 CPU, 메모리, 파일, I/O, 프로세스를 관리하며, 상위 소프트웨어가 동작하는 원리를 이해하는 토대입니다.
- 프로세스, 스레드, 프로세스 간 통신은 동시성 프로그래밍, 서버 성능, 문제 추적의 기본 개념입니다.
- 락과 동기화, 데드락, 컨텍스트 스위칭, 스케줄링은 면접에 자주 나오는 주제입니다.
- 메모리 관리, 가상 메모리, 페이징, 페이지 교체를 알면 JVM, 데이터베이스, 캐시를 이해하는 데 도움이 됩니다.
- 제로카피와 I/O 멀티플렉싱을 알면 Kafka, RocketMQ, Redis, Nginx, Netty 같은 고성능 컴포넌트를 이해하는 데 도움이 됩니다.
- Linux와 Shell은 백엔드 개발, 배포, 장애 대응, 자동화 스크립트에서 자주 쓰는 역량입니다.

## 추천 읽기 순서

1. [운영체제 주요 면접 질문 정리(상)](cs-basics--operating-system--operating-system-basic-questions-01.md): 운영체제 기초, 프로세스와 스레드, 데드락, 메모리 관리에 관한 자주 나오는 질문 목록을 먼저 잡습니다.
2. [운영체제 주요 면접 질문 정리(하)](cs-basics--operating-system--operating-system-basic-questions-02.md): 파일 시스템, I/O, Linux 등의 질문을 이어서 보충합니다.
3. [프로세스와 스레드 상세 설명: 차이, 상태, 통신, 컨텍스트 스위칭, 가상 스레드](cs-basics--operating-system--process-and-thread.md): 프로세스, 스레드, PCB/TCB, fork/exec/wait, 스레드 모델, 컨텍스트 스위칭을 체계적으로 이해합니다.
4. [인터럽트, 예외, 시스템 콜 상세 설명: 커널 진입점에서 페이지 폴트까지](cs-basics--operating-system--interrupt-exception-syscall.md): `read()`를 실마리 삼아 하드웨어 인터럽트, 동기 예외, 시스템 콜, 시그널, 페이지 폴트, 스레드 전환을 엮어 봅니다.
5. [CPU 스케줄링과 시스템 부하 상세 설명](cs-basics--operating-system--cpu-scheduling-and-load.md): 스케줄링 알고리즘, CFS/EEVDF, load average, CPU 사용률, 운영 환경 장애 추적 방법을 이해합니다.
6. [프로세스 간 통신(IPC) 상세 설명: 파이프, 메시지 큐, 공유 메모리, Socket, Binder](cs-basics--operating-system--ipc.md): 파이프, 메시지 큐, 공유 메모리, 세마포어, Socket, Binder 등 IPC 방식을 비교합니다.
7. [운영체제 락과 동기화 메커니즘 상세 설명: mutex, semaphore, condition variable, spinlock, futex](cs-basics--operating-system--os-lock-and-sync.md): 임계 구역, 뮤텍스, 세마포어, 조건 변수, 스핀락, futex의 역할 경계를 이해합니다.
8. [데드락 상세 설명: 네 가지 필요 조건, Java 데드락 추적, 데이터베이스 데드락 처리](cs-basics--operating-system--dead-lock.md): 데드락의 대기 사이클, 네 가지 필요 조건, Java 스레드 데드락 추적, 데이터베이스 트랜잭션 재시도를 설명합니다.
9. [운영체제 메모리 관리 상세 설명: 페이징, 세그멘테이션, 페이지 교체, Swap, OOM](cs-basics--operating-system--memory-management.md): 메모리 할당, 단편화, 페이지 테이블, 페이지 회수, OOM을 이해합니다.
10. [가상 메모리 상세 설명: 주소 변환, TLB, 페이지 폴트, 페이지 교체](cs-basics--operating-system--virtual-memory.md): 페이징, 페이지 테이블, TLB, 페이지 폴트, 페이지 교체를 하나로 엮습니다.
11. [운영체제 파일 시스템 상세 설명: inode, VFS, Page Cache, 저널링](cs-basics--operating-system--file-system.md): 파일, 디렉터리, inode, VFS, Page Cache, 저널 복구를 이해합니다.
12. [I/O 멀티플렉싱 상세 설명: select, poll, epoll의 원리와 차이](cs-basics--operating-system--io-multiplexing.md): 스레드 하나가 대량의 연결을 처리할 수 있게 해 주는 커널 메커니즘을 이해합니다.
13. [제로카피 상세 설명: mmap, sendfile, splice](cs-basics--operating-system--zero-copy.md): 전통적인 I/O, mmap, sendfile, splice의 복사 경로와 적용 시나리오를 분명히 짚습니다.
14. [Linux 기초 지식 정리](cs-basics--operating-system--linux-intro.md): 디렉터리 구조, 파일 권한, 주요 명령어, 기본적인 장애 대응 능력을 익힙니다.
15. [Shell 프로그래밍 기초 지식 정리](cs-basics--operating-system--shell-intro.md): 변수, 조건문, 반복문, 함수와 자주 쓰는 스크립트 작성법을 배웁니다.

## 핵심 글

- [운영체제 주요 면접 질문 정리(상)](cs-basics--operating-system--operating-system-basic-questions-01.md): 운영체제 기초, 프로세스와 스레드, 데드락, 메모리 관리 등 자주 나오는 질문을 다룹니다.
- [운영체제 주요 면접 질문 정리(하)](cs-basics--operating-system--operating-system-basic-questions-02.md): 파일 시스템, I/O, 멀티플렉싱, Linux 등의 지식을 이어서 정리합니다.
- [프로세스와 스레드 상세 설명: 차이, 상태, 통신, 컨텍스트 스위칭, 가상 스레드](cs-basics--operating-system--process-and-thread.md): 프로세스와 스레드의 리소스 경계, 상태 전이, Linux의 생성 메커니즘, Java 가상 스레드를 설명합니다.
- [인터럽트, 예외, 시스템 콜 상세 설명: 커널 진입점에서 페이지 폴트까지](cs-basics--operating-system--interrupt-exception-syscall.md): 하드웨어 인터럽트, 동기 예외, 시스템 콜, 시그널, 페이지 폴트 사이의 관계를 설명합니다.
- [CPU 스케줄링과 시스템 부하 상세 설명](cs-basics--operating-system--cpu-scheduling-and-load.md): 작업 스케줄링, CFS/EEVDF, load average, CPU 사용률, 자주 쓰는 추적 명령어를 설명합니다.
- [프로세스 간 통신(IPC) 상세 설명: 파이프, 메시지 큐, 공유 메모리, Socket, Binder](cs-basics--operating-system--ipc.md): 대표적인 IPC 방식의 원리, 장단점, 선택 기준을 설명합니다.
- [운영체제 락과 동기화 메커니즘 상세 설명: mutex, semaphore, condition variable, spinlock, futex](cs-basics--operating-system--os-lock-and-sync.md): 임계 구역, 뮤텍스, 세마포어, 조건 변수, 스핀락, futex, 메모리 순서, 커널 락 컨텍스트를 설명합니다.
- [데드락 상세 설명: 네 가지 필요 조건, Java 데드락 추적, 데이터베이스 데드락 처리](cs-basics--operating-system--dead-lock.md): 데드락의 형성 조건, 자원 할당 그래프, Java 추적 도구, 데이터베이스 데드락 감지, 애플리케이션 계층의 재시도 전략을 설명합니다.
- [운영체제 메모리 관리 상세 설명: 페이징, 세그멘테이션, 페이지 교체, Swap, OOM](cs-basics--operating-system--memory-management.md): VSZ/RSS/PSS, 연속 할당, 메모리 단편화, 버디 시스템, 페이지 테이블, TLB, 페이지 폴트, 페이지 회수, OOM을 설명합니다.
- [가상 메모리 상세 설명: 주소 변환, TLB, 페이지 폴트, 페이지 교체](cs-basics--operating-system--virtual-memory.md): 가상 주소, 물리 주소, 페이징, 다단계 페이지 테이블, TLB, 페이지 폴트, 페이지 교체 알고리즘을 설명합니다.
- [운영체제 파일 시스템 상세 설명: inode, VFS, Page Cache, 저널링](cs-basics--operating-system--file-system.md): 파일, 디렉터리, inode, dentry, 파일 디스크립터, VFS, Page Cache, fsync, 저널링 메커니즘을 설명합니다.
- [I/O 멀티플렉싱 상세 설명: select, poll, epoll의 원리와 차이](cs-basics--operating-system--io-multiplexing.md): 네트워크 I/O의 두 단계, 다섯 가지 I/O 모델, select, poll, epoll의 차이를 설명합니다.
- [제로카피 상세 설명: mmap, sendfile, splice](cs-basics--operating-system--zero-copy.md): 제로카피가 실제로 무엇을 줄여 주는지, 그리고 Java NIO, Kafka, RocketMQ에서의 대표적인 활용을 설명합니다.
- [Linux 기초 지식 정리](cs-basics--operating-system--linux-intro.md): Linux 디렉터리 트리, 파일 권한, 주요 명령어, 사용자와 프로세스 관리를 설명합니다.
- [Shell 프로그래밍 기초 지식 정리](cs-basics--operating-system--shell-intro.md): Shell 변수, 조건 판단, 반복문, 함수, 텍스트 처리, 스크립트 실습을 설명합니다.

## 자주 나오는 질문

- 프로세스와 스레드는 무엇이 다른가요? 스레드끼리는 어떤 리소스를 공유하나요?
- 프로세스 간 통신에는 어떤 방식이 있나요? 각각 어떤 상황에 적합한가요?
- 컨텍스트 스위칭이란 무엇인가요? 컨텍스트 스위칭이 잦으면 어떤 영향이 있나요?
- mutex, semaphore, condition variable, spinlock, futex는 각각 어떤 문제를 해결하나요?
- 데드락이 발생하는 필요 조건은 무엇인가요? Java와 데이터베이스에서는 데드락을 어떻게 추적하나요?
- 가상 메모리란 무엇인가요? 페이징과 세그멘테이션은 어떻게 다른가요?
- TLB, 페이지 폴트, 페이지 교체는 각각 어떤 문제를 해결하나요?
- 페이지 교체 알고리즘에는 어떤 것이 있나요? 페이지 폴트는 어떻게 일어나나요?
- 제로카피는 왜 빠른가요? mmap, sendfile, splice는 어떻게 다른가요?
- 파일 시스템의 inode, 하드 링크, 소프트 링크는 각각 무엇인가요?
- select, poll, epoll은 어떻게 다른가요?
- Linux 파일 권한은 어떻게 이해해야 하나요? 자주 쓰는 장애 추적 명령어는 무엇인가요?
- Shell 스크립트는 어떤 자동화 문제를 해결하는 데 적합한가요?

## 관련 특집

- [컴퓨터 기초 지식 체계](cs-basics--README.md)
- [컴퓨터 네트워크 특집](cs-basics--network--README.md)
- [자료구조 특집](cs-basics--data-structure--README.md)
- [Java 동시성 프로그래밍](java--concurrent--java-concurrent-questions-01.md)
- [JVM 메모리 영역 상세 설명](java--jvm--memory-area.md)
