---
title: "Java 컬렉션 전문 주제: List, Map, Queue, 동시성 컬렉션과 소스 코드 분석"
description: Java 컬렉션 면접 및 소스 코드 학습 로드맵입니다. List, Set, Map, Queue, ArrayList, HashMap, ConcurrentHashMap, 블로킹 큐와 자주 마주치는 컬렉션 사용 문제를 다룹니다.
category: Java
tag:
  - Java
  - Java 컬렉션
  - Java 면접
sitemap:
  changefreq: weekly
  priority: 0.9
head:
  - - meta
    - name: keywords
      content: Java 컬렉션,Java 컬렉션 면접 질문,ArrayList,LinkedList,HashMap,ConcurrentHashMap,CopyOnWriteArrayList,ArrayBlockingQueue,PriorityQueue,DelayQueue,컬렉션 소스 코드
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/README.md

Java 컬렉션은 업무 개발에서 사용 빈도가 가장 높은 기본 라이브러리 중 하나이며, Java 면접에서 가장 자주 출제되는 모듈이기도 합니다. 컬렉션을 학습할 때는 각 컨테이너가 어떤 시나리오에 적합한지 알아야 할 뿐 아니라, 확장(resize), 해시 충돌, 이터레이터, 스레드 안전성, 동시성 컨테이너 뒤에 숨은 설계상의 트레이드오프도 이해해야 합니다.

## 이런 분께 적합합니다

- Java 컬렉션 프레임워크를 체계적으로 익히고 싶은 백엔드 개발자.
- List, Map, Queue, 동시성 컬렉션, 소스 코드 분석 관련 면접 질문을 준비하는 분.
- 평소 컬렉션을 자주 쓰지만 확장, 해시 충돌, fail-fast, 스레드 안전성 같은 세부 사항은 낯선 독자.
- JDK 소스 코드를 읽고, 자주 쓰는 컬렉션 클래스부터 소스 코드 분석 능력을 키우고 싶은 엔지니어.

## 학습 핵심 포인트

- List, Set, Map, Queue의 인터페이스 체계와 주요 구현 클래스의 위치 및 역할.
- `ArrayList`, `LinkedList`, `HashMap`, `LinkedHashMap`의 내부 자료구조와 확장 메커니즘.
- `ConcurrentHashMap`, `CopyOnWriteArrayList`, `ArrayBlockingQueue` 등 동시성 컨테이너의 스레드 안전 설계 방식.
- 해시 충돌, 레드-블랙 트리 변환(treeify), fail-fast, 이터레이터를 통한 삭제, 컬렉션 빈 값 검사, 용량 예측 등 자주 만나는 세부 사항.
- 소스 코드를 분석할 때 자료구조, 핵심 필드, 핵심 메서드, 동시성 제어의 네 가지 관점에서 접근하는 방법.

## 권장 읽기 순서

1. [Java 컬렉션 자주 나오는 면접 질문 정리(상)](java--collection--java-collection-questions-01.md): 먼저 컬렉션 프레임워크와 주요 컨테이너에 대한 질문 목록을 잡습니다.
2. [Java 컬렉션 자주 나오는 면접 질문 정리(하)](java--collection--java-collection-questions-02.md): Map, Queue, 동시성 컬렉션, 소스 코드 세부 사항을 이어서 보충합니다.
3. [Java 컬렉션 사용 시 주의사항 정리](java--collection--java-collection-precautions-for-use.md): 프로젝트에서 실제로 실수하기 쉬운 사용 방식을 익힙니다.
4. [ArrayList 소스 코드 분석](java--collection--arraylist-source-code.md), [LinkedList 소스 코드 분석](java--collection--linkedlist-source-code.md), [HashMap 소스 코드 분석](java--collection--hashmap-source-code.md): 가장 많이 쓰는 컨테이너부터 소스 코드를 읽습니다.
5. [ConcurrentHashMap 소스 코드 분석](java--collection--concurrent-hash-map-source-code.md), [CopyOnWriteArrayList 소스 코드 분석](java--collection--copyonwritearraylist-source-code.md), [ArrayBlockingQueue 소스 코드 분석](java--collection--arrayblockingqueue-source-code.md): 이어서 동시성 컬렉션과 블로킹 큐로 들어갑니다.

## 핵심 문서

### 컬렉션 면접과 사용 규범

- [Java 컬렉션 자주 나오는 면접 질문 정리(상)](java--collection--java-collection-questions-01.md): 컬렉션 프레임워크, List, Set, Map, Queue의 기본 질문을 다룹니다.
- [Java 컬렉션 자주 나오는 면접 질문 정리(하)](java--collection--java-collection-questions-02.md): 해시 테이블, 동시성 컬렉션, 컬렉션 소스 코드, 자주 틀리는 포인트를 이어서 정리합니다.
- [Java 컬렉션 사용 시 주의사항 정리](java--collection--java-collection-precautions-for-use.md): 컬렉션 초기화, 빈 값 검사, 순회 중 삭제, 스레드 안전성, 성능 관련 주의사항을 정리합니다.

### List와 Map 소스 코드

- [ArrayList 소스 코드 분석](java--collection--arraylist-source-code.md): 동적 배열, 확장, 임의 접근, 이터레이터를 이해합니다.
- [LinkedList 소스 코드 분석](java--collection--linkedlist-source-code.md): 이중 연결 리스트, 양 끝 연산, 적합한 사용 시나리오를 이해합니다.
- [HashMap 소스 코드 분석](java--collection--hashmap-source-code.md): 배열, 연결 리스트, 레드-블랙 트리, 해시 교란 함수, 확장, 트리화를 이해합니다.
- [LinkedHashMap 소스 코드 분석](java--collection--linkedhashmap-source-code.md): 접근 순서, 삽입 순서, LRU 시나리오를 이해합니다.

내부 구조가 아직 낯설다면 [선형 자료구조 상세 설명](cs-basics--data-structure--linear-data-structure.md), [해시 테이블 면접 질문 정리](cs-basics--data-structure--hash-table.md), [레드-블랙 트리 상세 설명](cs-basics--data-structure--red-black-tree.md), [LRU 캐시 면접 질문 정리](cs-basics--data-structure--lru-cache.md)를 먼저 보고 돌아오면 컬렉션 소스 코드가 훨씬 수월하게 읽힙니다.

### 동시성 컬렉션과 큐

- [ConcurrentHashMap 소스 코드 분석](java--collection--concurrent-hash-map-source-code.md): 세그먼트 락에서 CAS + synchronized로의 발전 과정을 이해합니다.
- [CopyOnWriteArrayList 소스 코드 분석](java--collection--copyonwritearraylist-source-code.md): Copy-On-Write와 읽기가 많고 쓰기가 적은 시나리오를 이해합니다.
- [ArrayBlockingQueue 소스 코드 분석](java--collection--arrayblockingqueue-source-code.md): 크기가 제한된 블로킹 큐, 락, 조건 큐를 이해합니다.
- [PriorityQueue 소스 코드 분석(유료)](https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/collection/priorityqueue-source-code.md): 힙 구조와 우선순위 큐를 이해합니다.
- [DelayQueue 소스 코드 분석](java--collection--delayqueue-source-code.md): 지연 큐, 우선순위 큐, 스케줄링 작업 시나리오를 이해합니다.

## 자주 나오는 질문

- `ArrayList`와 `LinkedList`는 무엇이 다른가요? 왜 많은 시나리오에서 `ArrayList`를 더 권장할까요?
- `HashMap`의 내부 자료구조는 무엇인가요? 언제 트리화되나요?
- `HashMap`은 왜 스레드 안전하지 않나요? 확장 중에 어떤 문제가 생길 수 있나요?
- `HashMap`과 `ConcurrentHashMap`은 무엇이 다른가요?
- `ConcurrentHashMap`은 JDK 7과 JDK 8에서 구현이 어떻게 달라졌나요?
- `CopyOnWriteArrayList`는 왜 읽기가 많고 쓰기가 적은 경우에 적합한가요?
- fail-fast와 fail-safe는 무엇이 다른가요?
- 컬렉션을 순회하면서 요소를 안전하게 삭제하려면 어떻게 해야 하나요?
- `ArrayBlockingQueue`, `PriorityQueue`, `DelayQueue`는 각각 어떤 시나리오에 적합한가요?

## 관련 주제

- [Java 지식 체계](java--README.md)
- [Java 기초 주제](java--basis--README.md)
- [Java 동시성 프로그래밍 주제](java--concurrent--README.md)
- [JVM 주제](java--jvm--README.md)
- [자료구조](cs-basics--data-structure--README.md)
- [해시 테이블 면접 질문 정리](cs-basics--data-structure--hash-table.md)
- [LRU 캐시 면접 질문 정리](cs-basics--data-structure--lru-cache.md)
