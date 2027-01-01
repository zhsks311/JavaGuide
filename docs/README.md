---
home: true
icon: "mdi:home-outline"
title: JavaGuide（Java 면접 가이드 & 백엔드 + AI 풀스택 개발）
description: JavaGuide는 무료 오픈소스 Java 면접 가이드이자 백엔드 + AI 풀스택 학습 가이드로, Java, Go, Python, 컴퓨터 기초, 데이터베이스, 분산, 고동시성, 시스템 설계, 프런트엔드 개발, AI 애플리케이션 개발, AI 코딩을 체계적으로 다룹니다. 신입 공채, 경력 채용, 이직 면접 및 풀스택 개발 역량 향상에 적합합니다.
heroImage: /logo.svg
heroAlt: JavaGuide 로고
heroText: JavaGuide
tagline: Java 면접부터 백엔드 + AI 풀스택 개발까지, Java, Go, Python, 컴퓨터 기초, 데이터베이스, 분산, 고동시성, 시스템 설계, AI 애플리케이션 개발, AI 코딩을 다룹니다.
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: JavaGuide,Java 면접,Java 면접 가이드,Java 면접 단골 지식,백엔드 면접,백엔드 개발,Go 면접,Python 면접,풀스택 개발,컴퓨터 기초,데이터베이스 면접,MySQL 면접,Redis 면접,분산,고동시성,고성능,고가용성,시스템 설계,메시지 큐,캐시,컴퓨터 네트워크,Linux,AI 면접,AI 애플리케이션 개발,AI 코딩,AI Agent 개발,Agent,RAG,MCP,LLM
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

<!-- markdownlint-disable MD033 -->

## 핵심 진입점

- **백엔드 면접 주요 경로**: [백엔드 면접 가이드](./home.md)(⭐사이트 핵심): Java 면접 단골 지식과 백엔드 빈출 면접 질문을 체계적으로 정리했으며, Java 기초, 컬렉션, 동시성, JVM, Spring, MySQL, Redis, 분산, 고동시성, 고가용성, 시스템 설계를 다룹니다.
- **Go 백엔드**: [Go 면접 가이드](./go/README.md)는 슬라이스와 map부터 동시성 프로그래밍과 런타임까지 다루고, Gin 주문 API와 연결해 요청 타임아웃, 트랜잭션, 커넥션 풀 문제를 추적하는 연습을 합니다.
- **[Python 백엔드 면접 가이드](./python/README.md)** 65개의 면접 질문을 정리했으며, 딕셔너리의 얕은 복사부터 asyncio의 타임아웃과 취소, CPython의 메모리 관리까지 다루고, FastAPI의 파일 다운로드 API와 연결해 데이터베이스 커넥션 풀 고갈 문제를 추적합니다.
- **컴퓨터 기초**: [컴퓨터 기초 면접 가이드](./cs-basics/README.md): 컴퓨터 네트워크, 운영체제, 자료구조와 알고리즘 등 백엔드 면접의 밑바탕이 되는 기초를 체계적으로 정리했으며, 부족한 기초를 보충하기에 적합합니다.
- **[풀스택 개발 실전](./full-stack/README.md)** "Vue와 React 중 무엇을 고를까"라는 질문에서 시작해, 사용자 목록과 주문 내보내기 같은 예시와 연결하여 AI가 작성한 페이지를 점검하는 방법과 API 연동 및 배포 문제를 추적하는 방법을 소개합니다.
- **AI 애플리케이션 개발**: [AI 애플리케이션 개발 면접 가이드](./ai/README.md)(⭐신규): 백엔드 개발자를 위해 거대 언어 모델 기초, Prompt, Agent, RAG, MCP, LLM API 엔지니어링, AI 시스템 설계 등 빈출 지식을 정리했습니다. 체계적으로 학습하고 싶다면 [AI 애플리케이션 개발과 Agent 학습 로드맵(2026 최신판)](./roadmap/java-to-ai-roadmap.md), [백엔드에서 AI Agent로 전환하기 위한 학습 조언(2026 최신판)](./roadmap/backend-to-ai-agent-roadmap.md)과 함께 보세요.
- **AI 코딩 실전**: [AI 코딩 실천 가이드](./ai-coding/README.md)(⭐신규): Claude Code, Codex, AI IDE, CLI Agent, 컨텍스트 관리, AI 보조 개발 워크플로에 초점을 맞춰, AI를 일상 코딩에 제대로 활용하도록 돕습니다.
- **학습 로드맵**: [학습 로드맵 모음(2026 최신판)](./roadmap/README.md): Java 백엔드, AI 애플리케이션 개발, AI Agent, 풀스택 개발 등 방향별 체계적인 학습 조언을 정리했습니다.

## JavaGuide 소개

JavaGuide는 처음에 Java 면접 가이드로 시작했고, 이후 Go와 Python 백엔드 면접 질문, 풀스택 개발 실전, AI 애플리케이션 개발, AI 코딩 등의 내용이 차례로 더해졌습니다.

원본 저장소 기준으로 2026년 12월 17일 현재, JavaGuide는 2018년 오픈소스로 공개된 이후 **666명의 기여자**가 유지·관리에 참여했으며 누적 커밋은 **6,417회**입니다. [GitHub 저장소](https://github.com/Snailclimb/JavaGuide)의 Fork는 **46,058개**이고, [19개의 Issue](https://github.com/Snailclimb/JavaGuide/issues)와 [4개의 PR](https://github.com/Snailclimb/JavaGuide/pulls)이 아직 열려 있습니다.

사이트가 다루는 내용:

- **백엔드 면접**: Java, Go, Python, 컴퓨터 기초, MySQL, Redis, 분산, 고동시성, 시스템 설계 등 핵심 지식.
- **풀스택 개발**: TypeScript, Vue, React로 페이지를 만들고, 백엔드 API와 연동하고, 애플리케이션을 테스트·배포하는 방법.
- **AI 애플리케이션 개발**: 거대 언어 모델(LLM) 기초, Agent(에이전트), RAG(검색 증강 생성), MCP 프로토콜 등 최신 기술.
- **AI 코딩**: Claude Code, Codex 같은 도구로 코드를 읽고, 문제를 추적하고, 테스트를 작성하는 방법.

이 프로젝트를 잘 만들어서 필요한 분들께 정말로 도움이 되기를 진심으로 바랍니다!


- [프로젝트 소개](./javaguide/intro.md)(JavaGuide의 탄생)
- [기여 가이드](./javaguide/contribution-guideline.md)(원본과 한국어판에 기여하는 방법)
- [자주 묻는 질문](./javaguide/faq.md)(여러분의 궁금증에 일괄 답변합니다)

## 이 한국어판 사이트에 대해

이 사이트는 원작자 Guide(GitHub [Snailclimb](https://github.com/Snailclimb))가 만든 [JavaGuide](https://github.com/Snailclimb/JavaGuide)의 문서를 한국어로 옮긴 번역판입니다. 모든 글의 원문 출처는 JavaGuide([javaguide.cn](https://javaguide.cn/) (원본, 중국어))입니다. 원작자가 운영하는 사이트는 아니며, 번역과 수정의 책임은 한국어판에 있습니다.

- **번역 방식**: LLM으로 번역한 뒤 검토했습니다. 어색하거나 틀린 번역을 발견하면 [기여 가이드](./javaguide/contribution-guideline.md)를 참고해 알려 주세요.
- **한국어판에서 바꾼 점**: 중국어가 들어간 그림은 한국어로 바꾼 그림을 씁니다. 중국 사이트에만 해당하는 안내, 홍보, 유료 콘텐츠는 빼거나 한국어판에 맞게 고쳤고, 기술 도서는 [한국 독자를 위한 추천 도서](./books/README.md)를 새로 만들었습니다.
- **쿠팡 파트너스**: 기술 도서 추천 페이지의 책 링크 일부는 쿠팡 파트너스 링크이며, 이를 통해 일정액의 수수료를 받을 수 있습니다.
- **라이선스**: 원본은 [Apache License 2.0](https://github.com/Snailclimb/JavaGuide/blob/main/LICENSE)으로 공개되어 있으며, 한국어판도 같은 라이선스를 따릅니다.

## 원작자의 다른 프로젝트와 제품

<div class="home-projects">

### 오픈소스 프로젝트

- [<img src="./images/projects/interview-guide.svg" width="42" height="42" alt="" /> InterviewGuide](https://github.com/Snailclimb/interview-guide) AI 지능형 면접 보조 플랫폼 실전 프로젝트입니다.
- [<img src="./images/projects/aiguide.svg" width="42" height="42" alt="" /> AIGuide](https://github.com/Snailclimb/AIGuide) AI 애플리케이션 개발, AI 코딩 실전과 면접 가이드입니다.
- [<img src="./images/projects/xg-tech-diagrams.svg" width="42" height="42" alt="" /> xg-tech-diagrams](https://github.com/Snailclimb/xg-tech-diagrams) 기술 글에 들어갈 일러스트, draw.io 흐름도, SVG를 생성합니다. [삽화 스타일 라이브러리](https://draw.javaguide.cn/) (원본, 중국어)
- [<img src="./images/projects/xg-dev-skills.svg" width="42" height="42" alt="" /> xg-dev-skills](https://github.com/Snailclimb/xg-dev-skills) AI 코딩 개발 Skills로, 버그 찾기, 코드 리뷰, 방안 설계를 도와줍니다.

### 실용 도구

- [<img src="./images/projects/dshnav.png" width="42" height="42" alt="" /> DeepSeek Harness 플러그인 내비게이션](https://dshnav.com/) 용도별로 플러그인을 찾고, 실행 환경과 설치 조건을 비교할 수 있습니다.
- [<img class="focus-logo" src="./images/projects/xg-focus.svg" width="42" height="42" alt="" /> XG Focus](https://github.com/Snailclimb/xg-focus) Mac용 뽀모도로 타이머로, 정해진 시간마다 쉬어 가며 눈을 쉬게 하도록 알려 줍니다.

</div>

원작자 Guide의 이야기가 궁금하시다면 [샤오 G의 우주](https://me.javaguide.cn/) (원본, 중국어)에 놀러 오세요.
