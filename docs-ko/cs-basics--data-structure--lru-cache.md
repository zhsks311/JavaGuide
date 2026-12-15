---
title: "LRU 캐시 면접 질문 정리: 해시 테이블, 이중 연결 리스트와 LinkedHashMap"
description: LRU 캐시 면접 질문 정리로, LRU 교체(eviction) 정책, 해시 테이블과 이중 연결 리스트 구현, Java LinkedHashMap 작성법, 복잡도와 캐시 시나리오를 설명합니다.
category: 컴퓨터 기초
tag:
  - 데이터 구조
head:
  - - meta
    - name: keywords
      content: LRU 캐시,LRU,캐시 교체,해시 테이블,이중 연결 리스트,LinkedHashMap,Java LRU,페이지 교체,데이터 구조 면접 질문
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/data-structure/lru-cache.md

LRU는 Least Recently Used의 약자로, 가장 최근에 가장 적게 사용되었다는 뜻입니다. 캐시 용량이 가득 차면 가장 오래 접근되지 않은 데이터를 교체(evict)해야 합니다.

면접에서 LRU를 직접 구현하는 문제는 매우 자주 나옵니다. 해시 테이블과 이중 연결 리스트를 결합한 구조이기 때문입니다. 해시 테이블은 `O(1)`로 노드를 찾고, 이중 연결 리스트는 `O(1)`로 노드를 이동하고 꼬리 노드를 삭제합니다.

문서 내용 개요:

1. LRU 캐시란 무엇인가?
2. LRU는 왜 캐시 교체에 적합한가?
3. 왜 해시 테이블 + 이중 연결 리스트가 필요한가?
4. `get`과 `put`을 어떻게 직접 구현하는가?
5. Java `LinkedHashMap`으로 LRU를 어떻게 구현하는가?
6. 실제 실무의 LRU에서는 무엇을 더 고려해야 하는가?

![LRU 캐시가 해시 테이블과 이중 연결 리스트로 최근 접근 순서를 유지하는 구조](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/lru-cache.png)

## LRU 캐시란 무엇인가?

캐시의 핵심 모순은 공간은 한정되어 있는데 "앞으로도 접근될" 데이터를 가능한 한 메모리에 남겨 두고 싶다는 것입니다.

문제는 프로그램이 미래를 모른다는 점입니다. LRU는 "최근에 접근한 적이 있다"로 "앞으로도 접근할 가능성이 있다"를 근사하여 예측합니다. 어떤 데이터가 방금 접근되었다면 다시 접근될 가능성이 높고, 어떤 데이터가 오랫동안 접근되지 않았다면 캐시가 가득 찼을 때 우선적으로 교체합니다.

예를 들어 용량이 2인 캐시에 다음 순서로 접근한다고 해 봅시다.

```text
put(1, 1)
put(2, 2)
get(1)
put(3, 3)
```

`put(3, 3)` 이전에 캐시에는 `1`과 `2`가 있습니다. `1`이 더 먼저 삽입되었지만 방금 `get(1)`으로 접근되었으므로 가장 최근에 가장 적게 사용된 것은 `2`이고, 최종적으로 `2`를 교체해야 합니다.

이 예는 한 가지를 보여 줍니다. LRU가 보는 것은 "누가 가장 먼저 삽입되었는가"가 아니라 "누가 가장 오래 접근되지 않았는가"입니다.

## 왜 캐시 교체 정책이 필요한가?

캐시는 무한히 크지 않습니다. 로컬 메모리 캐시든 Redis든 데이터베이스 Buffer Pool이든 운영체제의 페이지 캐시든 용량 상한에 직면합니다.

용량이 가득 찬 뒤에 교체 정책이 없다면 새 데이터를 거부하거나 무작위로 데이터를 삭제할 수밖에 없습니다. 무작위 삭제는 당연히 간단하지만, 마침 매우 뜨거운(hot) 데이터를 지워 버려 적중률이 떨어질 수 있습니다. LRU는 접근 시간 순서를 이용해 경험적 판단을 합니다. 오랫동안 건드리지 않은 데이터는 단기간에 다시 접근될 확률이 보통 더 낮다는 것입니다.

흔한 교체 정책을 간단히 비교하면 다음과 같습니다.

| 정책 | 교체 기준              | 특징                                         |
| ---- | ---------------------- | -------------------------------------------- |
| FIFO | 캐시에 가장 먼저 들어온 데이터 | 구현이 간단하지만 데이터가 이후에 자주 접근되는지는 신경 쓰지 않음 |
| LRU  | 가장 오래 접근되지 않은 데이터 | 시간 지역성이 있는 접근 패턴에 적합      |
| LFU  | 접근 횟수가 가장 적은 데이터 | 장기적인 핫스팟이 뚜렷한 시나리오에 적합하지만 빈도 정보를 관리해야 함 |
| TTL  | 만료 시간              | 데이터에 명확한 유효 기간이 있는 시나리오에 적합하며 용량 기준 교체와는 다름 |

LRU가 면접에 자주 나오는 이유는 실제 실무 배경이 있으면서 데이터 구조의 조합을 잘 평가할 수 있기 때문입니다.

## 면접 평가 핵심

- 해시 테이블만, 또는 연결 리스트만으로는 왜 부족한지 설명할 수 있어야 합니다.
- `get`과 `put`을 작성할 수 있어야 합니다.
- 이중 연결 리스트의 머리와 꼬리가 각각 무엇을 나타내는지 설명할 수 있어야 합니다.
- 용량 초과, 기존 key 갱신, 꼬리 노드 삭제 등의 경계 조건을 처리할 수 있어야 합니다.
- Java `LinkedHashMap`으로 LRU를 구현할 수 있음을 알아야 합니다.

## LRU의 접근 순서는 어떻게 유지하는가?

LRU 캐시에서는 접근할 때마다 데이터의 신선도가 바뀝니다.

보통 다음과 같이 약속합니다.

- 연결 리스트의 머리는 가장 최근에 사용한 데이터를 나타냅니다.
- 연결 리스트의 꼬리는 가장 오래 사용하지 않은 데이터를 나타냅니다.
- `get(key)`가 적중하면 해당 노드를 머리로 이동합니다.
- `put(key, value)`가 새 key라면 새 노드를 머리에 삽입합니다.
- `put(key, value)`가 기존 key라면 value를 갱신한 뒤 머리로 이동합니다.
- 용량이 상한을 넘으면 꼬리 노드를 삭제합니다.

여기서 가장 놓치기 쉬운 것이 `get()`입니다. 많은 분들이 `get()`은 데이터를 읽기만 하는 것이니 구조를 바꾸면 안 된다고 생각합니다. 하지만 LRU에게는 읽기도 하나의 접근이며, 캐시에 적중하기만 하면 그 key의 "최근 사용 시각"이 갱신됩니다.

## 데이터 구조 설계

| 구성 요소                | 역할                                             |
| ------------------------ | ------------------------------------------------ |
| `HashMap<Integer, Node>` | key로 연결 리스트 노드를 빠르게 찾음             |
| 이중 연결 리스트         | 접근 시간 순으로 정렬하며, 머리가 가장 최근 사용, 꼬리가 가장 오래 사용하지 않은 것 |
| 더미 머리/꼬리 노드      | 삽입과 삭제의 경계 처리를 단순화                 |

key에 접근한 뒤에는 이를 연결 리스트의 머리로 옮겨야 합니다. 새 key를 삽입할 때도 머리에 놓습니다. 용량이 초과되면 꼬리 바로 앞 노드를 삭제합니다.

왜 두 구조가 함께 동작해야 할까요?

해시 테이블만 쓰면 `O(1)`로 value를 찾을 수는 있지만 어떤 key가 가장 오래 사용되지 않았는지 알 수 없습니다. 접근 순서를 따로 관리해야 합니다.

연결 리스트만 쓰면 접근 순서를 유지할 수 있고 꼬리가 바로 교체 대상 노드입니다. 하지만 key로 노드를 찾을 때마다 처음부터 끝까지 훑어야 해서 복잡도가 `O(n)`입니다.

해시 테이블 + 이중 연결 리스트는 서로의 약점을 딱 보완합니다.

- 해시 테이블 덕분에 key로 연결 리스트 노드를 바로 찾을 수 있습니다.
- 이중 연결 리스트 덕분에 노드를 빠르게 이동하고 꼬리 노드를 삭제할 수 있습니다.
- 노드에 key와 value를 함께 저장하는 것은, 꼬리 노드를 교체할 때 해시 테이블에서 해당 key를 삭제할 수 있게 하기 위해서입니다.

## 면접에서 직접 작성하는 순서

LRU는 코드 세부 사항이 많으므로 처음부터 완전한 클래스를 쓰려 하지 않는 편이 좋습니다. 면접에서는 먼저 연산을 쪼개 볼 수 있습니다.

1. 먼저 연결 리스트의 순서를 정의합니다. 머리는 가장 최근 사용, 꼬리는 가장 오래 사용하지 않은 것입니다.
2. 그다음 `get`을 정의합니다. 찾지 못하면 `-1`을 반환하고, 찾으면 머리로 이동합니다.
3. 그다음 `put`을 정의합니다. 기존 key는 값을 갱신하고 머리로 이동하며, 새 key는 머리에 삽입합니다.
4. 마지막으로 교체를 처리합니다. 용량을 넘으면 꼬리 바로 앞 노드를 삭제하고 해시 테이블에서도 삭제합니다.
5. 연결 리스트 연산을 `addToHead`, `remove`, `moveToHead`, `removeTail`로 캡슐화합니다.

이렇게 쓰면 `get`과 `put`이 몇 개의 기본 연결 리스트 연산을 조합하기만 하므로, 주 흐름에서 포인터를 반복해서 고치지 않아 실수할 확률이 훨씬 낮아집니다.

## 왜 이중 연결 리스트를 쓰는가?

노드를 머리로 이동하려면 먼저 원래 위치에서 떼어 낸 다음 헤드 노드 뒤에 끼워 넣어야 합니다.

단일 연결 리스트를 쓰면 현재 노드를 삭제할 때 그 선행 노드를 알아야 합니다. 해시 테이블에서 현재 노드를 바로 찾을 수 있어도 그 앞의 노드는 찾을 수 없어서 여전히 처음부터 순회해야 합니다.

이중 연결 리스트의 노드는 `prev`와 `next`를 모두 가지므로, 임의의 노드를 삭제할 때 포인터 네 개만 고치면 됩니다.

```java
node.prev.next = node.next;
node.next.prev = node.prev;
```

이것이 LRU에서 이중 연결 리스트를 써야 하는 핵심 이유입니다. 꼬리 노드를 삭제하는 것뿐 아니라 `get()`이 적중했을 때와 `put()`이 기존 key를 갱신할 때 임의의 노드를 머리로 이동해야 하기 때문입니다.

더미 머리/꼬리 노드도 중요합니다. `head`와 `tail` 두 개의 센티널 노드가 있으면 머리 삽입, 꼬리 삭제, 빈 연결 리스트 처리가 모두 같은 코드로 가능해져 곳곳에 `null` 판단을 쓸 필요가 없습니다.

## LRU 직접 구현

```java
class LRUCache {
    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();
    private final Node head = new Node(0, 0);
    private final Node tail = new Node(0, 0);

    LRUCache(int capacity) {
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    int get(int key) {
        Node node = map.get(key);
        if (node == null) {
            return -1;
        }
        moveToHead(node);
        return node.value;
    }

    void put(int key, int value) {
        Node node = map.get(key);
        if (node != null) {
            node.value = value;
            moveToHead(node);
            return;
        }
        Node newNode = new Node(key, value);
        map.put(key, newNode);
        addToHead(newNode);
        if (map.size() > capacity) {
            Node removed = removeTail();
            map.remove(removed.key);
        }
    }

    private void moveToHead(Node node) {
        remove(node);
        addToHead(node);
    }

    private void addToHead(Node node) {
        node.prev = head;
        node.next = head.next;
        head.next.prev = node;
        head.next = node;
    }

    private void remove(Node node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }

    private Node removeTail() {
        Node node = tail.prev;
        remove(node);
        return node;
    }

    private static class Node {
        int key;
        int value;
        Node prev;
        Node next;

        Node(int key, int value) {
            this.key = key;
            this.value = value;
        }
    }
}
```

`get`과 `put`의 시간 복잡도는 모두 `O(1)`이고 공간 복잡도는 `O(capacity)`입니다.

## 동작 과정 도식

용량이 2라고 가정하고 다음 순서로 실행합니다.

```text
put(1, 1)
put(2, 2)
get(1)
put(3, 3)
```

연결 리스트 상태 변화는 다음과 같으며, 왼쪽이 가장 최근에 사용한 쪽입니다.

| 연산        | 연결 리스트 상태 | 설명                     |
| ----------- | ---------------- | ------------------------ |
| 초기 상태   | 비어 있음        | 더미 머리와 꼬리가 연결되어 있고 캐시는 비어 있음 |
| `put(1, 1)` | `1`              | 새 노드를 머리에 삽입    |
| `put(2, 2)` | `2 -> 1`         | `2`가 가장 최근 사용     |
| `get(1)`    | `1 -> 2`         | `1`에 접근한 뒤 머리로 이동 |
| `put(3, 3)` | `3 -> 1`         | 용량 초과, 꼬리의 `2`를 교체 |

이 표로 두 가지를 점검할 수 있습니다. 기존 노드에 접근하면 사용 순서를 갱신해야 한다는 것, 그리고 노드를 교체할 때 삭제되는 것은 가장 오래 사용되지 않은 꼬리 노드이지 방금 삽입한 새 노드가 아니라는 것입니다.

## LinkedHashMap 구현

Java의 `LinkedHashMap`은 접근 순서로 요소를 유지하는 것을 지원합니다.

```java
class LRUCacheWithLinkedHashMap extends LinkedHashMap<Integer, Integer> {
    private final int capacity;

    LRUCacheWithLinkedHashMap(int capacity) {
        super(capacity, 0.75f, true);
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
        return size() > capacity;
    }
}
```

생성자의 세 번째 매개변수 `accessOrder`를 `true`로 설정하면 삽입 순서가 아니라 접근 순서로 정렬한다는 뜻입니다.

`LinkedHashMap` 공식 문서에도 이 access-order 모드가 LRU 캐시를 만드는 데 적합하다고 따로 언급되어 있습니다. 여기서 기억할 점은 두 가지입니다.

1. `accessOrder = false`일 때 순회 순서는 삽입 순서이고, `accessOrder = true`일 때 순회 순서는 접근 순서입니다.
2. `removeEldestEntry()`는 새 매핑을 삽입한 뒤에 호출되며, `true`를 반환하면 가장 오래된 entry를 삭제합니다.

다만 `LinkedHashMap`은 스레드 안전하지 않습니다. 멀티스레드 환경에서 이를 로컬 캐시로 직접 사용하려면 직접 락을 걸거나 검증된 캐시 라이브러리를 선택해야 합니다.

## LRU와 Redis는 어떤 관계인가?

Redis를 캐시로 사용할 때도 메모리가 `maxmemory` 상한에 도달하면 교체 정책을 실행해야 합니다. Redis는 `allkeys-lru`, `volatile-lru` 등의 정책을 지원합니다.

- `allkeys-lru`: 모든 key 중에서 가장 최근에 가장 적게 사용한 key를 교체합니다.
- `volatile-lru`: 만료 시간이 설정된 key 중에서만 가장 최근에 가장 적게 사용한 key를 교체합니다.

다만 Redis의 LRU는 면접 직접 구현 문제에서 말하는 "정확한 LRU"가 아닙니다. 메모리와 CPU를 아끼기 위해 Redis는 근사 LRU를 사용합니다. 소량의 key를 무작위로 샘플링해 그중 가장 오래 접근되지 않은 key를 교체합니다. 샘플 수는 `maxmemory-samples`로 조정할 수 있습니다.

이는 실제 실무와 면접 문제의 차이를 이해하는 데도 도움이 됩니다. 면접 문제는 보통 해시 테이블 + 이중 연결 리스트로 정확한 LRU를 구현하라고 요구하지만, 실무 시스템은 메모리, 처리량, 동시성, 적중률에 따라 절충합니다.

## 실무 시나리오

- 로컬 캐시 교체.
- 운영체제 페이지 교체.
- 핫 데이터 캐시.
- 게이트웨이, 클라이언트 SDK, 미들웨어 안의 소용량 결과 캐시.

실제 실무에서는 스레드 안전성, 만료 시간, 최대 메모리, 통계 지표, 교체 콜백도 고려해야 합니다. 면접의 LRU 직접 구현은 주로 데이터 구조의 조합을 평가하므로 이런 것들을 모두 코드에 넣을 필요는 없습니다.

Java 프로젝트의 로컬 캐시라면 LRU를 직접 구현하지 않고 Caffeine 같은 캐시 라이브러리를 바로 쓰는 경우가 많습니다. 이유도 현실적입니다. 실무 캐시는 용량 기준 교체뿐 아니라 만료, 동시성, 로딩, 통계, 비동기 갱신, entry별 가중치 같은 문제도 처리해야 하기 때문입니다. Caffeine 공식 문서에서도 교체를 크기 기반, 시간 기반, 참조 기반 등 여러 종류로 나눕니다.

## 면접 꼬리 질문

| 꼬리 질문                      | 답변 핵심                                                              |
| ------------------------------ | ---------------------------------------------------------------------- |
| 왜 `HashMap` 단독으로는 안 되는가? | `HashMap`은 값을 찾을 수 있지만 누가 가장 오래 사용되지 않았는지는 모름 |
| 왜 연결 리스트 단독으로는 안 되는가? | 연결 리스트는 순서를 유지할 수 있지만 key로 노드를 찾는 데 `O(n)`이 필요함 |
| 왜 이중 연결 리스트를 써야 하는가? | 임의의 노드를 삭제할 때 선행 노드와 후속 노드를 함께 이어야 하는데, 단일 연결 리스트는 선행 노드를 `O(1)`로 찾을 수 없음 |
| 왜 더미 머리/꼬리 노드를 쓰는가? | 빈 연결 리스트, 머리 노드, 꼬리 노드의 삽입/삭제 로직을 통일하고 분기 판단을 줄임 |
| `LinkedHashMap`으로 LRU를 어떻게 구현하는가? | 생성 시 `accessOrder`를 켜고 `removeEldestEntry`를 오버라이드해 용량을 제어 |
| 실제 캐시에서는 무엇을 더 고려해야 하는가? | 스레드 안전성, 만료 시간, 최대 메모리, 교체 콜백, 적중률 통계, 캐시 브레이크다운(Cache Breakdown) 등 실무 문제 |

## 자주 하는 실수

- 기존 key를 갱신할 때도 머리로 이동해야 합니다.
- 꼬리 노드를 삭제한 뒤 해시 테이블에서 key를 삭제하는 것을 잊지 마세요.
- 이중 연결 리스트에서 노드를 삭제할 때는 앞뒤 두 포인터를 모두 고쳐야 합니다.
- 더미 머리/꼬리 노드는 빈 연결 리스트의 경계 판단을 줄여 줍니다.
- `LinkedHashMap`의 `accessOrder`는 `true`로 설정해야 합니다.

## 자주 나오는 질문 셀프 테스트

- LRU는 왜 해시 테이블과 이중 연결 리스트가 함께 필요한가?
- `get` 연산에서도 왜 노드를 이동해야 하는가?
- 기존 key를 갱신할 때 왜 value만 바꾸면 안 되는가?
- 꼬리 노드를 교체한 뒤 왜 해시 테이블에서도 key를 삭제해야 하는가?
- `LinkedHashMap`의 삽입 순서와 접근 순서는 어떻게 다른가?

## 추천 연습 문제

- [146. LRU 캐시](https://leetcode.cn/problems/lru-cache/)
- [460. LFU 캐시](https://leetcode.cn/problems/lfu-cache/)

## 참고 자료

- [Java SE 17 API: LinkedHashMap](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/LinkedHashMap.html)
- [Redis Docs: Key eviction](https://redis.io/docs/latest/develop/reference/eviction/)
- [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/)
- [Caffeine Wiki: Eviction](https://github.com/ben-manes/caffeine/wiki/Eviction)
