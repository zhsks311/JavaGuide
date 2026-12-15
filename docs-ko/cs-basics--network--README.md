---
title: "컴퓨터 네트워크 특집: 계층 모델, HTTP, HTTPS, DNS, TCP, UDP, ARP와 NAT"
description: 컴퓨터 네트워크 면접 및 학습 로드맵. OSI/TCP-IP 계층 모델, HTTP, HTTPS, DNS, TCP, UDP, ARP, NAT, 네트워크 보안과 자주 나오는 면접 질문을 다룹니다.
category: 컴퓨터 기초
tag:
  - 컴퓨터 네트워크
  - TCP/IP
  - HTTP
sidebar: false
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: 컴퓨터 네트워크,컴퓨터 네트워크 면접 질문,OSI 7계층 모델,TCP/IP,HTTP,HTTPS,DNS,TCP,UDP,ARP,NAT,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/network/README.md

이 **컴퓨터 네트워크 특집**은 백엔드 학습과 면접 준비를 위해, 이 사이트의 네트워크 관련 글을 "계층 모델 -> 애플리케이션 계층 -> 전송 계층 -> 네트워크 계층 -> 보안" 순서로 정리한 것입니다.

## 이런 분께 추천합니다

- 컴퓨터 네트워크를 체계적으로 공부하고 있는 백엔드 개발자.
- 신입/경력 공채에서 중견·대기업의 네트워크 면접 질문을 준비하는 분.
- HTTP, HTTPS, TCP, DNS, Socket 등의 지식을 단편적으로만 암기하고 있는 독자.
- 네트워크 지식을 RPC, 게이트웨이, 로드 밸런싱, 시스템 설계와 연결하고 싶은 엔지니어.

## 학습 포인트

- 네트워크 계층화의 핵심 가치는 복잡한 통신 문제를 쪼개어 각 계층이 자신의 책임만 해결하게 하는 것입니다.
- HTTP, HTTPS, DNS는 백엔드 개발에서 가장 많이 쓰이는 애플리케이션 계층 지식입니다.
- TCP의 단골 출제 포인트는 연결 관리, 신뢰성 있는 전송, 혼잡 제어, TIME_WAIT, Keepalive에 집중되어 있습니다.
- ARP, NAT 같은 네트워크 계층 지식은 로컬 네트워크 통신, 내부/외부 네트워크 접근, 장애 해결을 이해하는 데 도움이 됩니다.
- 면접에서는 하나의 완전한 요청을 기준으로 프로토콜, 연결, 암호화, 이름 풀이(해석), 전송을 하나로 엮어 설명할 수 있어야 합니다.

## 권장 읽기 순서

1. [컴퓨터 네트워크 자주 나오는 면접 질문 정리(상)](cs-basics--network--other-network-questions.md)와 [컴퓨터 네트워크 자주 나오는 면접 질문 정리(하)](cs-basics--network--other-network-questions2.md): 먼저 자주 나오는 질문 목록을 파악합니다.
2. [OSI 7계층 모델과 TCP/IP 4계층 모델 상세 설명](cs-basics--network--osi-and-tcp-ip-model.md): 네트워크 계층화와 각 계층의 역할을 이해합니다.
3. [URL을 입력하고 페이지가 표시되기까지 도대체 무슨 일이 일어날까?](cs-basics--network--the-whole-process-of-accessing-web-pages.md): 전체 흐름으로 DNS, TCP, HTTP, 브라우저 처리를 한 줄로 엮습니다.
4. [HTTP vs HTTPS](cs-basics--network--http-vs-https.md), [HTTPS 핸드셰이크의 RSA와 ECDHE](cs-basics--network--https-rsa-vs-ecdhe.md), [HTTP 상태 코드 정리](cs-basics--network--http-status-codes.md): 애플리케이션 계층의 단골 질문을 채웁니다.
5. [TCP 3-way 핸드셰이크와 4-way 종료](cs-basics--network--tcp-connection-and-disconnection.md), [TCP 전송 신뢰성 보장](cs-basics--network--tcp-reliability-guarantee.md), [TCP TIME_WAIT 상세 설명](cs-basics--network--tcp-time-wait.md): TCP를 집중 공략합니다.

## 핵심 글

### 개요와 기초

- [컴퓨터 네트워크 자주 나오는 면접 질문 정리(상)](cs-basics--network--other-network-questions.md): 네트워크 모델, HTTP, HTTPS, DNS 등 기초 질문을 다룹니다.
- [컴퓨터 네트워크 자주 나오는 면접 질문 정리(하)](cs-basics--network--other-network-questions2.md): TCP, UDP, Socket, 네트워크 보안 등 단골 질문을 이어서 정리합니다.
- [OSI 7계층 모델과 TCP/IP 4계층 모델 상세 설명](cs-basics--network--osi-and-tcp-ip-model.md): 네트워크 모델, 프로토콜 계층화, 데이터 캡슐화 과정을 이해합니다.
- [URL을 입력하고 페이지가 표시되기까지 도대체 무슨 일이 일어날까?](cs-basics--network--the-whole-process-of-accessing-web-pages.md): 하나의 요청으로 흔히 나오는 네트워크 지식 포인트를 엮어 설명합니다.

### 애플리케이션 계층

- [주요 애플리케이션 계층 프로토콜 정리](cs-basics--network--application-layer-protocol.md): HTTP, WebSocket, SMTP, FTP, SSH, DNS 등의 프로토콜을 정리합니다.
- [HTTP vs HTTPS](cs-basics--network--http-vs-https.md): HTTPS 암호화, 인증서, 신원 인증, 무결성 보호를 이해합니다.
- [HTTPS 핸드셰이크의 RSA와 ECDHE](cs-basics--network--https-rsa-vs-ecdhe.md): 서로 다른 키 교환 방식과 전방 비밀성(Forward Secrecy)을 구분합니다.
- [HTTP 1.0 vs HTTP 1.1](cs-basics--network--http1.0-vs-http1.1.md): 지속 연결, 캐시, Host 헤더 등의 차이를 이해합니다.
- [HTTP 상태 코드 정리](cs-basics--network--http-status-codes.md): 1xx부터 5xx까지 상태 코드의 의미와 사용 시나리오를 익힙니다.
- [DNS 도메인 네임 시스템 상세 설명](cs-basics--network--dns.md): 도메인 이름 해석, 재귀 쿼리, 반복 쿼리와 캐시를 이해합니다.
- [HTTP가 있는데 왜 RPC가 필요할까?](cs-basics--network--http-vs-rpc.md): HTTP와 RPC의 계층 관계를 분명히 합니다.

### 전송 계층, 네트워크 계층과 보안

- [TCP 3-way 핸드셰이크와 4-way 종료](cs-basics--network--tcp-connection-and-disconnection.md): 연결 수립, 종료와 핵심 상태를 익힙니다.
- [TCP 전송 신뢰성 보장](cs-basics--network--tcp-reliability-guarantee.md): 시퀀스 번호, 확인 응답, 재전송, 흐름 제어, 혼잡 제어를 이해합니다.
- [TCP TIME_WAIT 상세 설명](cs-basics--network--tcp-time-wait.md): TIME_WAIT의 역할, 영향과 최적화의 한계를 이해합니다.
- [TCP Keepalive와 HTTP Keep-Alive는 어떻게 다른가?](cs-basics--network--tcp-keepalive-vs-http-keepalive.md): 전송 계층의 연결 유지와 애플리케이션 계층의 지속 연결을 구분합니다.
- [왜 TCP는 바이트 스트림 지향이고 UDP는 메시지(데이터그램) 지향일까?](cs-basics--network--tcp-byte-stream-udp-datagram.md): TCP/UDP의 데이터 경계 차이를 이해합니다.
- [ARP 프로토콜 상세 설명](cs-basics--network--arp.md), [NAT 프로토콜 상세 설명](cs-basics--network--nat.md), [주요 네트워크 공격 수법 정리](cs-basics--network--network-attack-means.md): 네트워크 계층과 보안 상식을 보완합니다.

## 자주 나오는 질문

- OSI 7계층 모델과 TCP/IP 4계층 모델은 어떻게 다른가?
- URL을 입력하고 페이지가 표시되기까지 네트워크 측면에서 어떤 일이 일어나는가?
- HTTP와 HTTPS는 어떻게 다른가? HTTPS 핸드셰이크 과정은 어떻게 되는가?
- HTTP 1.0, 1.1, 2.0의 핵심 차이는 무엇인가?
- 자주 쓰이는 HTTP 상태 코드는 각각 무엇을 의미하는가?
- TCP 3-way 핸드셰이크와 4-way 종료는 왜 줄일 수 없는가?
- TCP는 어떻게 신뢰성 있는 전송을 보장하는가? 혼잡 제어와 흐름 제어는 어떻게 다른가?
- TIME_WAIT는 왜 존재하는가? 대량의 TIME_WAIT는 어떻게 원인을 조사하는가?
- TCP Keepalive와 HTTP Keep-Alive는 어떻게 다른가?
- DNS, ARP, NAT는 각각 어떤 문제를 해결하는가?

## 관련 특집

- [컴퓨터 기초 지식 체계](cs-basics--README.md)
- [운영체제 특집](cs-basics--operating-system--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [RPC 특집](distributed-system--rpc--README.md)
- [고성능 시스템 지식 체계](high-performance--README.md)
