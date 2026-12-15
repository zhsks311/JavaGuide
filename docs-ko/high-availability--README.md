---
title: "고가용성 시스템 지식 체계: SLA, Rate Limiting, Circuit Breaker, 서비스 저하(Fallback), 재시도, 멱등성, 이중화와 부하 테스트"
description: 고가용성 시스템 면접과 아키텍처 학습 로드맵으로, SLA, 가용성 지표, 단일 장애 지점, 이중화와 재해 복구, Rate Limiting, 서비스 저하, Circuit Breaker, 타임아웃 재시도, API 멱등성, 부하 테스트와 장애 훈련을 다룹니다.
category: 고가용성
tag:
  - 고가용성
  - 시스템 설계
  - 백엔드 면접
sitemap:
  changefreq: weekly
  priority: 0.95
head:
  - - meta
    - name: keywords
      content: 고가용성 시스템,고가용성 시스템 설계,고가용성 면접 질문,SLA,가용성 지표,Rate Limiting,Circuit Breaker,서비스 저하,타임아웃 재시도,API 멱등성,이중화 설계,재해 복구,성능 테스트,장애 훈련,백엔드 면접
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/high-availability/README.md

이 **고가용성 시스템 지식 체계**는 백엔드 학습, 시스템 설계, 면접 준비를 위한 것으로, "장애를 줄이고, 장애를 격리하고, 빠르게 복구하고, 중복 요청과 비정상 트래픽의 영향을 낮춘다"는 관점에서 이 사이트의 고가용성 관련 글을 정리했습니다.

시간이 부족하다면 먼저 [고가용성 시스템 설계 면접 질문 정리](high-availability--high-availability-system-interview-questions.md)를 보고 자주 나오는 질문 목록을 빠르게 잡으시기 바랍니다. 체계적으로 기초를 채우고 싶다면 아래 읽기 순서를 따라 진행하면 됩니다.

## 누가 읽으면 좋은가

- 고가용성 시스템 설계를 체계적으로 공부하는 백엔드 개발자.
- 신입 공채나 경력 이직으로 중견·대기업 백엔드 면접을 준비하는 분.
- Rate Limiting, 서비스 저하, Circuit Breaker, 재시도, 멱등성, 재해 복구, 부하 테스트 역량을 보완하고 싶은 엔지니어.
- API 타임아웃, 중복 요청, 다운스트림 장애, 트래픽 급증, 시스템 눈사태(Avalanche) 같은 문제를 이미 겪었지만 체계적인 해법이 부족한 독자.

## 학습 핵심

- 고가용성은 "장애가 나지 않는 것"이 아니라, 장애가 발생했을 때 최대한 통제 가능하고, 격리 가능하며, 복구 가능하게 만드는 것입니다.
- SLA, 가용성 지표, RTO, RPO는 고가용성 설계를 가늠하는 중요한 공통 언어입니다.
- Rate Limiting, 서비스 저하, Circuit Breaker, 타임아웃 재시도는 각각 서로 다른 층위의 안정성 문제를 해결합니다.
- 멱등성 설계는 중복 요청, 자동 재시도, 메시지 중복 소비, 결제 콜백에 대응하기 위한 기본 역량입니다.
- 이중화와 재해 복구, 성능 부하 테스트, 장애 훈련, 카나리(Canary) 배포가 시스템이 실제 운영 환경의 위험을 견딜 수 있는지를 좌우합니다.

## 권장 읽기 순서

1. [고가용성 시스템 설계 면접 질문 정리](high-availability--high-availability-system-interview-questions.md): 먼저 SLA, Rate Limiting, Circuit Breaker, 재시도, 멱등성, 재해 복구, 부하 테스트에 관한 자주 나오는 질문 목록을 잡습니다.
2. [고가용성 시스템 설계 상세 설명](high-availability--high-availability-system-design.md): 고가용성 아키텍처의 전체 설계 방법을 체계적으로 이해합니다.
3. [서비스 Rate Limiting 상세 설명](high-availability--limit-request.md), [서비스 저하와 Circuit Breaker 상세 설명](high-availability--fallback-and-circuit-breaker.md), [타임아웃과 재시도 메커니즘 상세 설명](high-availability--timeout-and-retry.md): 안정성 거버넌스의 3종 세트를 익힙니다.
4. [API 멱등성 설계 상세 설명](high-availability--idempotency.md): 중복 요청, 비즈니스 멱등성, 결제 콜백 같은 시나리오를 이해합니다.
5. [이중화 설계 상세 설명](high-availability--redundancy.md)과 [성능 테스트 입문](high-availability--performance-test.md): 재해 복구, 부하 테스트, 용량 평가, 장애 검증을 보완합니다.

## 핵심 글

### 개요와 면접 로드맵

- [고가용성 시스템 설계 면접 질문 정리](high-availability--high-availability-system-interview-questions.md): SLA, 단일 장애 지점, Rate Limiting·서비스 저하·Circuit Breaker, 타임아웃 재시도, API 멱등성, 이중화와 재해 복구, 성능 부하 테스트를 엮었습니다.
- [고가용성 시스템 설계 상세 설명](high-availability--high-availability-system-design.md): SLA, 9가 몇 개인가, 단일 장애 지점 해결, 캐시 고가용성, 비동기 피크 완화, 카나리 배포, 장애 복구를 설명합니다.

### 안정성 거버넌스

- [서비스 Rate Limiting 상세 설명](high-availability--limit-request.md): 고정 윈도우, 슬라이딩 윈도우, 토큰 버킷, 리키 버킷, Sentinel, Redis Lua, Redisson 기반 Rate Limiting을 이해합니다.
- [서비스 저하와 Circuit Breaker 상세 설명](high-availability--fallback-and-circuit-breaker.md): Fallback, 서비스 저하 스위치, Circuit Breaker 상태 머신, 눈사태 효과, 격리 전략, 프레임워크 선택을 이해합니다.
- [타임아웃과 재시도 메커니즘 상세 설명](high-availability--timeout-and-retry.md): 연결 타임아웃, 읽기 타임아웃, 지수 백오프, 랜덤 지터, 재시도 폭풍, 멱등성을 이해합니다.

### 멱등성, 재해 복구와 검증

- [API 멱등성 설계 상세 설명](high-availability--idempotency.md): 멱등 키, Token, 유니크 인덱스, 중복 제거 테이블, 낙관적 락, 비관적 락, 분산 락, 결제 콜백을 설명합니다.
- [이중화 설계 상세 설명](high-availability--redundancy.md): 하드웨어 이중화, 서비스 이중화, 데이터 이중화, 지역 이중화, 동일 도시 재해 복구, 원거리 재해 복구, 다중 활성(Active-Active) 아키텍처를 설명합니다.
- [성능 테스트 입문](high-availability--performance-test.md): QPS, TPS, RT, P90/P99/P999, 용량 평가, 스트레스 테스트, 안정성 테스트, 부하 테스트 도구를 이해합니다.

## 자주 나오는 질문

- 고가용성 시스템은 가용성을 어떻게 정의하나요? 9가 몇 개인지는 각각 무엇을 의미하나요?
- RTO와 RPO는 어떻게 다른가요?
- Rate Limiting, 서비스 저하, Circuit Breaker는 각각 어떤 문제를 해결하나요?
- 토큰 버킷과 리키 버킷은 어떻게 다른가요? 분산 Rate Limiting은 어떻게 구현하나요?
- 타임아웃과 재시도는 왜 눈사태를 일으킬 수 있나요?
- API 멱등성을 구현하는 방안에는 어떤 것이 있나요? 결제 콜백의 멱등성은 어떻게 보장하나요?
- 이중화, 재해 복구, 동일 도시 다중 활성, 원거리 다중 활성은 각각 어떤 시나리오에 적합한가요?
- 성능 테스트, 스트레스 테스트, 안정성 테스트는 어떻게 다른가요?
- 장애 훈련으로 고가용성 설계가 유효한지 어떻게 검증하나요?

## 관련 특집

- [고성능 시스템 지식 체계](high-performance--README.md)
- [분산 시스템 지식 체계](distributed-system--README.md)
- [시스템 설계](system-design--README.md)
- [메시지 큐 특집](high-performance--message-queue--README.md)
