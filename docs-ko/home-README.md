---
home: true
icon: "mdi:home-outline"
title: JavaGuide（Java 면접 & 백엔드 범용 지식 체계）
description: JavaGuide는 GitHub 156K+ Star를 받은 Java 면접 및 백엔드 지식 체계 가이드로, 무료 오픈소스이며 Java, 컴퓨터 기초, 데이터베이스, 분산, 고동시성, 고가용성, 시스템 설계, AI 애플리케이션 개발을 체계적으로 다룹니다. 신입 공채, 경력 채용, 이직, 백엔드 역량 체계화 복습에 적합합니다.
heroImage: /logo.svg
heroText: JavaGuide
tagline: GitHub 156K+ Star의 Java 면접 및 백엔드 지식 체계. 컴퓨터 기초, 데이터베이스, 분산, 고동시성, 시스템 설계, AI 애플리케이션 개발을 다룹니다
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: JavaGuide,Java 면접,Java 면접 가이드,Java 면접 단골 지식,백엔드 면접,백엔드 개발,데이터베이스 면접,MySQL 면접,Redis 면접,분산,고동시성,고성능,고가용성,시스템 설계,메시지 큐,캐시,컴퓨터 네트워크,Linux,AI 면접,AI 애플리케이션 개발,Agent,RAG,MCP,LLM,AI 코딩
  - - meta
    - property: og:image
      content: https://javaguide.cn/logo.png
actions:
  - text: 읽기 시작
    link: /home.md
    type: primary
footer: |-
  <a href="https://beian.miit.gov.cn/" target="_blank">후베이 ICP 등록 2020015769호-1</a> | 테마: <a href="https://theme-hope.vuejs.press/" target="_blank">VuePress Theme Hope</a>
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/README.md

<!-- markdownlint-disable MD033 -->

## 핵심 진입점

- **백엔드 면접 주요 경로**: [백엔드 면접 가이드](home.md)(⭐사이트 핵심): Java 면접 단골 지식과 백엔드 빈출 면접 질문을 체계적으로 정리했으며, Java 기초, 컬렉션, 동시성, JVM, Spring, MySQL, Redis, 분산, 고동시성, 고가용성, 시스템 설계를 다룹니다.
- **컴퓨터 기초**: [컴퓨터 기초 면접 가이드](cs-basics--README.md): 컴퓨터 네트워크, 운영체제, 자료구조와 알고리즘 등 백엔드 면접의 밑바탕이 되는 기초를 체계적으로 정리했으며, 부족한 기초를 보충하기에 적합합니다.
- **AI 애플리케이션 개발**: [AI 애플리케이션 개발 면접 가이드](ai--README.md)(⭐신규): 백엔드 개발자를 위해 거대 언어 모델 기초, Prompt, Agent, RAG, MCP, LLM API 엔지니어링, AI 시스템 설계 등 빈출 지식을 정리했습니다. 체계적으로 학습하고 싶다면 [AI 애플리케이션 개발과 Agent 학습 로드맵(2026 최신판)](roadmap--java-to-ai-roadmap.md), [백엔드에서 AI Agent로 전환하기 위한 학습 조언(2026 최신판)](roadmap--backend-to-ai-agent-roadmap.md)과 함께 보세요.
- **AI 코딩 실전**: [AI 코딩 실천 가이드](ai-coding--README.md)(⭐신규): Claude Code, Codex, AI IDE, CLI Agent, 컨텍스트 관리, AI 보조 개발 워크플로에 초점을 맞춰, AI를 일상 코딩에 제대로 활용하도록 돕습니다.
- **학습 로드맵**: [학습 로드맵 모음(2026 최신판)](roadmap--README.md): Java 백엔드, AI 애플리케이션 개발, AI Agent, 풀스택 개발 등 방향별 체계적인 학습 조언을 정리했습니다.

## 추천 글

- **백엔드 면접 경로**: [Java 백엔드 면접 통과 계획](interview-preparation--backend-interview-plan.md), [Java 학습 로드맵(2026 최신판)](interview-preparation--java-roadmap.md), [Java 백엔드 면접 핵심 요약](interview-preparation--key-points-of-interview.md). 어디서부터 복습해야 할지 모르겠다면 이 묶음을 가장 먼저 보세요.
- **Java 및 데이터베이스 빈출 문제**: [Java 기초](java--basis--java-basic-questions-01.md), [Java 컬렉션](java--collection--java-collection-questions-01.md), [Java 동시성](java--concurrent--java-concurrent-questions-01.md), [JVM](java--jvm--README.md), [MySQL](database--mysql--mysql-questions-01.md), [Redis](database--redis--redis-questions-01.md). 언어, 런타임, 데이터 저장소와 관련된 핵심 문제를 집중적으로 풀어 보기에 적합합니다.
- **아키텍처 및 미들웨어 빈출 문제**: [분산](distributed-system--distributed-system-interview-questions.md), [마이크로서비스](distributed-system--microservices-interview-questions.md), [메시지 큐](high-performance--message-queue--message-queue-interview-questions.md), [고성능](high-performance--high-performance-system-interview-questions.md), [고가용성](high-availability--high-availability-system-interview-questions.md), [시스템 설계](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/system-design-questions.md). 경력 채용, 중고급 포지션, 프로젝트 시나리오 꼬리 질문을 준비하기에 적합합니다.
- **컴퓨터 기초 보강**: [컴퓨터 네트워크](cs-basics--network--other-network-questions.md), [운영체제](cs-basics--operating-system--operating-system-basic-questions-01.md), [프로세스와 스레드](cs-basics--operating-system--process-and-thread.md), [자료구조와 알고리즘](cs-basics--algorithms--README.md). 신입 공채, 경력 채용, 대기업 면접 어디서든 피할 수 없는 기초 역량을 보충하기에 적합합니다.
- **AI 애플리케이션 개발 심화**: [AI 애플리케이션 개발과 Agent 학습 로드맵(2026 최신판)](roadmap--java-to-ai-roadmap.md), [백엔드에서 AI Agent로 전환하기 위한 학습 조언(2026 최신판)](roadmap--backend-to-ai-agent-roadmap.md), [AI 애플리케이션 개발 지식 체계](ai--README.md), [LLM API 엔지니어링 실전](ai--llm-basis--llm-api-engineering.md), [RAG 기본 개념](ai--rag--rag-basis.md), [AI 애플리케이션 시스템 설계](ai--system-design--ai-application-architecture.md). 백엔드 개발자가 먼저 학습 경로를 분명히 한 뒤, 모델 호출에서 서비스 가능한 AI 애플리케이션으로 나아가기에 적합합니다.
- **AI 코딩 생산성 향상**: [AI 코딩 실전 가이드](ai-coding--README.md), [Claude Code 사용 가이드](ai-coding--practices--claudecode-tips.md), [Codex 사용 가이드](ai-coding--practices--codex-best-practices.md), [AI IDE 선택과 실천](ai-coding--practices--ai-ide.md). AI 코딩 도구를 일상 개발, 리팩터링, 장애 분석 흐름에 제대로 접목하기에 적합합니다.

## JavaGuide 소개

JavaGuide는 Java 및 백엔드 개발자를 위한 오픈소스 지식 저장소로, GitHub에서 **156K+ Star**를 받았습니다. Java 면접 복습에서 출발해 백엔드 핵심 기술, 엔지니어링 실무, AI 애플리케이션 개발까지 아우르는 체계적인 학습 가이드로 점차 확장되었습니다.

JavaGuide는 2018년 오픈소스로 공개된 이후 꾸준히 유지·관리되어 왔으며, 누적 커밋은 **6200+** 개이고 **640+** 명이 넘는 기여자가 함께 유지·개선하고 있습니다.

![JavaGuide의 현재 Star, Fork, Issue, PR 현황](https://oss.javaguide.cn/github/javaguide/intro/javaguide-star-issue-pr.png)

사이트가 다루는 내용:

- **백엔드 면접**: Java 기초, 컬렉션, 동시성, JVM, MySQL, Redis, 분산, 시스템 설계 등 핵심 지식.
- **AI 애플리케이션 개발**: 거대 언어 모델(LLM) 기초, Agent(에이전트), RAG(검색 증강 생성), MCP 프로토콜 등 최신 기술.

이 프로젝트를 잘 만들어서 필요한 분들께 정말로 도움이 되기를 진심으로 바랍니다!


- [프로젝트 소개](javaguide--intro.md)(JavaGuide의 탄생)
- [기여 가이드](javaguide--contribution-guideline.md)(여러분의 기여를 기다립니다. 보상이 풍성합니다)
- [자주 묻는 질문](javaguide--faq.md)(여러분의 궁금증에 일괄 답변합니다)
