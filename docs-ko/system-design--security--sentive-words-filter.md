---
title: 민감어 필터링 방안 정리
description: 민감어 필터링 방안을 자세히 설명합니다. 브루트 포스 매칭에서 Trie, AC 자동기계로 이어지는 알고리즘의 발전을 다루며, 복잡도 분석, 실무 적용, 고동시성 최적화 전략을 포함합니다.
category: 시스템 설계
tag:
  - 보안
  - 자료구조
head:
  - - meta
    - name: keywords
      content: 민감어 필터링,Trie,DFA 알고리즘,AC 자동기계,더블 어레이 Trie,문자열 매칭,KMP 알고리즘,콘텐츠 보안,원자적 핫 스왑
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/sentive-words-filter.md

민감어 필터링은 콘텐츠 보안의 핵심 단계입니다. 소셜 미디어, 이커머스 플랫폼, 온라인 게임은 물론 요즘의 AI 애플리케이션까지, 입력과 생성된 콘텐츠를 실시간으로 필터링해 음란물, 폭력, 혐오 발언 같은 위반 정보가 퍼지는 것을 막아야 합니다.

기술적 관점에서 민감어 필터링은 본질적으로 **다중 패턴 문자열 매칭 문제**입니다. 한 텍스트에서 여러 키워드를 동시에 찾는 것입니다.

이 글은 분량이 2만 자에 가깝습니다. 알고리즘의 발전 과정부터 설명하고, 변형어 대응, 고동시성 최적화, 단어 사전 관리 같은 실무 경험도 공유하겠습니다.

**핵심 결론**:

| 알고리즘                | 적합한 상황                | 특징                                         |
| ----------------------- | -------------------------- | -------------------------------------------- |
| **Trie**                | 단어 사전 규모가 작은 경우(< 1만) | 구현이 간단하고 이해하기 쉬움         |
| **AC 자동기계**         | 높은 처리량이 필요한 상황  | 한 번의 스캔으로 모든 단어를 매칭하며 성능이 가장 좋음 |
| **더블 어레이 Trie(DAT)** | 대규모 단어 사전(> 1만)  | 메모리 사용량이 낮지만 구축 비용이 높음      |

## 알고리즘의 발전

아래에서는 **단순한 것에서 복잡한 것으로** 순서대로 각 민감어 필터링 알고리즘을 소개하면서, 단계마다 최적화의 동기와 효과를 살펴봅니다.

### 브루트 포스 매칭(BF 알고리즘)

**브루트 포스 매칭(Brute Force)** 은 가장 직관적인 방법입니다. 텍스트의 모든 위치를 순회하며 각 민감어로 매칭을 시도합니다.

민감어 사전에 `n`개의 단어가 있고 평균 길이가 `m`이며, 매칭할 텍스트의 길이가 `L`이라고 가정합니다.

```java
public List<String> bruteForceMatch(String text, List<String> words) {
    List<String> result = new ArrayList<>();
    for (String word : words) {              // O(n): 각 민감어를 순회
        if (text.contains(word)) {           // O(L × m): 단순 부분 문자열 매칭
            result.add(word);
        }
    }
    return result;
}
```

**시간 복잡도**: O(n × L × m)

| 상황     | 민감어 수 | 텍스트 길이 | 평균 단어 길이 | 연산 횟수 |
| -------- | --------- | ----------- | -------------- | --------- |
| 소규모   | 100       | 1000        | 5              | 50만      |
| 중규모   | 1000      | 5000        | 5              | 2500만    |
| 대규모   | 10000     | 10000       | 5              | 5억       |

**문제점 분석**:

1. **중복 스캔**: 민감어마다 텍스트 전체를 순회하므로 많은 문자가 반복해서 비교됩니다.
2. **상태 재사용 불가**: 민감어들 사이에 연관성이 없어, 이미 매칭된 정보를 활용할 수 없습니다.
3. **낮은 확장성**: 단어 사전이 커질수록 성능이 선형적으로 떨어집니다.

단어 사전이 만 단위에 이르면 브루트 포스 매칭의 지연 시간은 초 단위가 되어, 온라인 서비스의 성능 요구를 전혀 충족하지 못합니다.

### Trie: 접두사를 활용해 비교 줄이기

**Trie**(발음은 /ˈtraɪ/)는 사전 트리, 접두사 트리라고도 하며, **공간을 시간으로 바꾸는** 전략으로 브루트 포스 매칭을 최적화합니다. 핵심 아이디어는 문자열의 **공통 접두사**를 이용해 저장 공간과 조회 시간의 비용을 줄이는 것입니다.

브라우저 검색창의 키워드 추천 기능도 Trie로 구현할 수 있습니다.

![브라우저 Trie 효과 예시](https://oss.javaguide.cn/github/javaguide/system-design/security/brower-trie.png)

#### 기본 성질

Trie에는 다음 3가지 기본 성질이 있습니다.

1. **루트 노드는 문자를 포함하지 않고**, 루트 노드를 제외한 각 노드는 문자 하나만 포함합니다.
2. **루트 노드에서 특정 노드까지** 경로상의 문자를 이어 붙이면 그 노드에 대응하는 문자열이 됩니다.
3. **각 노드의 모든 자식 노드가 포함하는 문자는 서로 다릅니다**.

#### 구조 예시

민감어 사전에 다음 단어들이 있다고 가정해 봅시다.

- 고화질영상
- 고화질CV
- 도쿄냉
- 도쿄열

구성된 Trie 구조는 다음과 같습니다(빨간색 노드는 문자열의 끝을 나타냅니다).

![민감어 Trie](https://oss.javaguide.cn/github/javaguide/system-design/security/sensitive-word-trie.png)

문자열 "도쿄열"을 찾을 때는 이를 "도", "쿄", "열" 한 글자씩으로 나눈 뒤 루트 노드에서부터 한 계층씩 매칭합니다.

#### 브루트 포스 매칭과의 비교

단어 사전이 `["she", "he", "his", "hers"]`이고 텍스트 `"ushers"`에서 찾는다고 가정합니다.

| 알고리즘        | 매칭 과정                        | 문자 비교 횟수 |
| --------------- | -------------------------------- | -------------- |
| 브루트 포스 매칭 | 4개 단어로 각각 텍스트를 스캔   | 약 24회¹       |
| Trie            | 각 위치에서 시작해 트리를 따라 매칭 | 약 10회     |

> ¹ 여기서는 단순화한 추정(단어 수 × 텍스트 길이)이며, 실제 최악의 비교 횟수는 각 단어의 길이와 텍스트 위치에 따라 달라지고 더 높아집니다.

Trie의 장점은 **모든 민감어가 같은 트리 하나를 공유**하므로 한 번의 순회로 모든 단어를 매칭해 볼 수 있다는 점입니다.

#### 복잡도 분석

| 지표        | HashMap 구현 | 배열 구현    |
| ----------- | ------------ | ------------ |
| 전처리      | O(n × m)     | O(n × m × σ) |
| 조회 시간   | O(L × m)     | O(L × m)     |
| 공간 복잡도 | O(n × m)     | O(n × m × σ) |

> σ는 문자 집합의 크기입니다(한자는 약 2만 개, ASCII는 128개뿐). 이 글의 코드 예제는 `HashMap` 구현을 사용하며, 중국어처럼 큰 문자 집합에 적합합니다. 배열 구현은 순수 영문처럼 작은 문자 집합에 적합합니다.

#### Trie 코드 예제

```java
public class SimpleTrie {
    private static class Node {
        Map<Character, Node> children = new HashMap<>();
        boolean isEnd;
    }

    private final Node root = new Node();

    // 민감어 추가
    public void addWord(String word) {
        Node node = root;
        for (char c : word.toCharArray()) {
            node = node.children.computeIfAbsent(c, k -> new Node());
        }
        node.isEnd = true;
    }

    // 텍스트에 민감어가 포함되어 있는지 검사
    public boolean contains(String text) {
        for (int i = 0; i < text.length(); i++) {
            Node node = root;
            for (int j = i; j < text.length(); j++) {
                node = node.children.get(text.charAt(j));
                if (node == null) break;
                if (node.isEnd) return true;
            }
        }
        return false;
    }

    // 텍스트에서 매칭되는 모든 민감어 가져오기
    public List<String> matchAll(String text) {
        List<String> result = new ArrayList<>();
        for (int i = 0; i < text.length(); i++) {
            Node node = root;
            for (int j = i; j < text.length(); j++) {
                node = node.children.get(text.charAt(j));
                if (node == null) break;
                if (node.isEnd) {
                    result.add(text.substring(i, j + 1));
                }
            }
        }
        return result;
    }
}
```

#### Trie의 한계

Trie는 브루트 포스 매칭보다 크게 개선되었지만 여전히 **백트래킹 문제**가 있습니다.

텍스트 `"ushers"`에서 단어 사전 `["she", "he", "his"]`를 찾는 경우를 봅시다.

1. 위치 1에서 시작해 `"s" → "h" → "e"`를 매칭하여 `"she"`를 찾습니다
2. 매칭이 끝나면 **위치 2로 돌아가** `"h" → "e"`를 다시 매칭하여 `"he"`를 찾습니다

이처럼 "매칭에 실패하면 다음 위치로 돌아가 처음부터 다시 시작하는" 전략은 최악의 경우(예: 텍스트 `"aaaaaaaa"`에서 단어 `"aaaaab"`를 매칭) O(L × m)으로 퇴화합니다.

**백트래킹을 완전히 없앨** 수는 없을까요? 여기서 AC 자동기계가 등장합니다.

**참고**: [Apache Commons Collections](https://mvnrepository.com/artifact/org.apache.commons/commons-collections4)가 제공하는 `PatriciaTrie`는 **비트 연산** 기반의 압축 이진 Trie(PATRICIA = Practical Algorithm To Retrieve Information Coded In Alphanumeric)로, 이 글에서 설명하는 **문자 단위 Trie**와 원리가 다르므로 중국어 민감어 필터링에 그대로 쓰기에는 적합하지 않습니다.

### AC 자동기계: 한 번의 스캔으로 모든 단어 매칭

**AC 자동기계(Aho-Corasick Automaton)** 는 Trie 위에 구축하는 다중 패턴 매칭 알고리즘으로, 1975년 벨 연구소의 Alfred V. Aho와 Margaret J. Corasick이 제안했습니다.

핵심 아이디어는 KMP 알고리즘과 맥락이 같습니다. **이미 매칭된 정보를 활용해, 불일치가 발생하면 적절한 위치로 건너뛰어 계속 매칭함으로써 백트래킹을 피합니다**. 차이는 KMP가 단일 패턴 문자열을 처리하는 반면 AC 자동기계는 다중 패턴 문자열을 처리한다는 점입니다.

#### 핵심 구성 요소

AC 자동기계의 동작은 세 가지 핵심 함수에 의존합니다.

| 함수               | 역할                                                              |
| ------------------ | ----------------------------------------------------------------- |
| **goto 함수**      | 상태 전이: 현재 상태에서 문자를 읽은 뒤 어느 상태로 넘어갈지      |
| **failure 함수**   | 불일치 시 점프: 불일치하면 「가장 긴 동일 접미사」 상태로 점프해 백트래킹을 피함 |
| **output 함수**    | 매칭 출력: 각 상태에 대응하는 매칭 단어 집합을 기록               |

#### 구축 단계

AC 자동기계의 구축은 세 단계로 나뉩니다.

![AC 자동기계 구축 및 매칭 흐름](https://oss.javaguide.cn/github/javaguide/system-design/security/sensitive-word-ac-automaton-flow.png)

**1단계: Trie 구축**

모든 패턴 문자열을 Trie에 삽입해 자동기계의 기본 골격을 만듭니다. 각 패턴 문자열의 마지막 노드에 종료 표시를 합니다.

**2단계: fail 포인터 구축(핵심)**

fail 포인터는 AC 자동기계의 핵심 메커니즘입니다. 역할은 **현재 문자로 더 이상 매칭할 수 없을 때 시작점으로 돌아가는 대신 어느 상태로 이동해 계속 시도할지**를 가리키는 것입니다.

구축 과정에서는 BFS(너비 우선 탐색)로 계층별로 순회하며, 현재 노드 `temp`에 대해 다음을 수행합니다.

1. `temp`의 부모 노드의 fail 노드를 찾습니다
2. 그 fail 노드의 자식 노드 중 `temp`와 같은 문자를 가진 노드를 찾습니다
3. 존재하면 `temp.fail`이 그 자식 노드를 가리키게 합니다
4. 존재하지 않으면 fail 노드의 fail 노드로 계속 올라가며, 찾거나 root에 도달할 때까지 반복합니다

**fail 포인터의 본질**: 현재 상태에 대응하는 문자열의 **가장 긴 접미사**가 있는 상태를 가리킵니다.

::: tip KMP와의 관계
fail 포인터는 KMP 알고리즘의 next 배열을 Trie로 일반화한 것입니다. 예를 들어 `"she"`의 접미사 `"he"`는 `"he"`의 접두사와 같으므로, `"she"` 끝의 `'e'`의 fail 포인터는 `"he"`의 `'e'`를 가리킵니다.
:::

**3단계: 패턴 매칭**

텍스트 문자열의 처음부터 스캔하며, 포인터 `p`는 처음에 root를 가리킵니다.

1. **상태 전이**: 현재 문자가 `p`의 자식 노드에 있으면 `p`가 아래로 내려가고, 없으면 fail 체인을 따라 거슬러 올라가 매칭되거나 root로 돌아올 때까지 반복합니다
2. **출력 수집**: 【핵심】 전이할 때마다 **반드시 fail 체인을 한 번 순회**하여 모든 종료 상태의 매칭 단어를 수집합니다

왜 fail 체인을 따라 순회해야 할까요? 긴 단어의 접미사가 다른 짧은 단어일 수 있기 때문입니다. 예를 들어 `"she"` 매칭에 성공했을 때 fail 체인을 따라가면 `"he"`를 찾을 수 있으며, 그렇지 않으면 중첩된 단어를 놓치게 됩니다.

#### AC 자동기계 코드 예제

```java
public class AhoCorasickAutomaton {
    private static class Node {
        Map<Character, Node> children = new HashMap<>();
        Node fail;                    // 불일치 포인터
        List<String> outputs = new ArrayList<>(); // 이 상태에 대응하는 매칭 단어
    }

    private final Node root = new Node();

    // 1단계: Trie 구축
    public void addWord(String word) {
        Node node = root;
        for (char c : word.toCharArray()) {
            node = node.children.computeIfAbsent(c, k -> new Node());
        }
        node.outputs.add(word); // 마지막 노드에 매칭 단어 기록
    }

    // 2단계: fail 포인터 구축(BFS)
    public void buildFailPointer() {
        Queue<Node> queue = new LinkedList<>();
        root.fail = root;

        // 루트 노드의 직접 자식 노드는 fail이 루트를 가리킴
        for (Node child : root.children.values()) {
            child.fail = root;
            queue.offer(child);
        }

        while (!queue.isEmpty()) {
            Node current = queue.poll();
            for (Map.Entry<Character, Node> entry : current.children.entrySet()) {
                char c = entry.getKey();
                Node child = entry.getValue();

                // 부모 노드의 fail 체인을 따라 문자 c로의 전이가 있는지 탐색
                Node fail = current.fail;
                while (fail != root && !fail.children.containsKey(c)) {
                    fail = fail.fail;
                }
                child.fail = fail.children.getOrDefault(c, root);
                // 자기 자신을 가리키는 순환 방지: fail이 자기 자신을 가리키면 루트를 가리키도록 변경
                if (child.fail == child) {
                    child.fail = root;
                }
                // fail 노드의 출력을 합침(핵심!)
                child.outputs.addAll(child.fail.outputs);
                queue.offer(child);
            }
        }
    }

    // 3단계: 패턴 매칭(단일 스캔)
    public List<String> match(String text) {
        List<String> result = new ArrayList<>();
        Node state = root;

        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            // fail 체인을 따라 문자 c를 처리할 수 있는 상태를 찾음
            while (state != root && !state.children.containsKey(c)) {
                state = state.fail;
            }
            state = state.children.getOrDefault(c, root);
            // 현재 상태의 모든 매칭 단어를 수집(fail 체인을 통해 이미 합쳐져 있음)
            result.addAll(state.outputs);
        }
        return result;
    }
}
```

사용 예제:

```java
AhoCorasickAutomaton ac = new AhoCorasickAutomaton();
ac.addWord("she");
ac.addWord("he");
ac.addWord("her");
ac.addWord("hers");
ac.buildFailPointer(); // 모든 단어를 삽입한 뒤 fail 포인터를 한 번 구축

List<String> matches = ac.match("ushers");
// 출력: [she, he, her, hers]
```

#### 성능 비교

| 알고리즘        | 전처리    | 매칭 시간    | 특징                                                          |
| --------------- | --------- | ------------ | ------------------------------------------------------------- |
| 브루트 포스 매칭 | O(1)     | O(L × n × m) | 단어마다 따로 스캔                                            |
| Trie            | O(n × m)  | O(L × m)     | 백트래킹 가능성 있음                                          |
| AC 자동기계     | O(n × m)¹ | O(L + z)     | 단일 스캔, z는 모든 매칭 적중의 총 횟수(겹치는 매칭 포함)²   |

> 1. HashMap으로 자식 노드를 저장하면 O(n × m)이고, 배열로 저장하면(문자 집합 크기 σ를 미리 할당해야 함) O(n × m × σ)입니다.
> 2. 극단적인 상황에서 단어 사전에 중첩된 단어가 많으면(예: "a", "ab", "abc", ..., "abc...z") z가 L보다 훨씬 커질 수 있으며, 이때는 z가 소요 시간을 좌우합니다. 실제 업무에서 민감어 사전에 이런 극단적인 중첩이 나타나는 경우는 보통 없습니다.

AC 자동기계는 **선형 시간 매칭**을 실현하며, 민감어의 개수와는 무관하고 텍스트 길이와 매칭 결과의 개수에만 관련됩니다.

AC 자동기계와 DAT를 결합([AhoCorasickDoubleArrayTrie](https://github.com/hankcs/AhoCorasickDoubleArrayTrie))하면 매칭 효율과 메모리 사용량을 모두 챙길 수 있습니다.

### 더블 어레이 Trie(DAT): 메모리 사용량 압축

표준 Trie는 메모리 사용량이 큽니다(노드마다 Map이 필요함). 실무에서는 보통 개선된 버전인 **더블 어레이 Trie(Double-Array Trie, DAT)** 를 사용합니다.

DAT는 일본의 Aoe Jun-ichi 등이 1989년 논문 [《An Efficient Implementation of Trie Structures》](https://www.co-ding.com/assets/pdf/dat.pdf)에서 제안했습니다. 정수 배열 두 개(base[]와 check[])로 Trie 구조를 압축합니다.

| 특성        | 표준 Trie(배열 구현) | 더블 어레이 Trie                   |
| ----------- | -------------------- | ---------------------------------- |
| 공간 복잡도 | O(n × m × σ)         | O(n × m)                           |
| 메모리 사용량 | 큼                 | 보통 배열 구현의 20%~30%까지 줄일 수 있음 |
| 구현 복잡도 | 단순                 | 비교적 복잡(충돌 처리가 필요)      |

**참고**: DAT의 압축 효율은 단어 사전의 공통 접두사 비율과 강하게 연관됩니다. 극단적인 경우(공통 접두사가 없음)에는 압축 효과가 제한적입니다.

참고 구현: <https://github.com/komiya-atsushi/darts-java>

### DFA 구현: 실무용 래핑

**DFA(Deterministic Finite Automaton, 결정적 유한 오토마타)** 는 오토마타 이론의 개념입니다. 구현 관점에서 보면, Trie가 루트에서 출발해 한 번 매칭하는 과정 자체가 하나의 DFA 실행입니다. 각 노드는 하나의 상태를, 각 간선은 하나의 문자 전이를 나타냅니다. 다만 일반 Trie 매칭은 텍스트의 매 위치에서 DFA를 다시 시작해야 하지만, AC 자동기계는 fail 포인터로 모든 상태 전이를 채워 넣었기 때문에 진정한 **단일 스캔 다중 패턴 DFA**입니다.

[Hutool 5.8.x](https://hutool.cn/docs/#/dfa/%E6%A6%82%E8%BF%B0)는 DFA 기반의 민감어 필터링 구현을 제공합니다(내부는 Trie).

![Hutool의 DFA 알고리즘](https://oss.javaguide.cn/github/javaguide/system-design/security/hutool-dfa.png)

```java
WordTree wordTree = new WordTree();
wordTree.addWord("큰");
wordTree.addWord("큰바보");
wordTree.addWord("바보");

String text = "그 사람은 정말 큰바보야!";

// 처음 매칭되는 키워드 가져오기
String matchStr = wordTree.match(text);
System.out.println(matchStr); // 출력: 큰

// matchAll(text, limit, isDensityMatch, isGreedy)
// - limit: 매칭 개수 상한, -1은 제한 없음
// - isDensityMatch: 밀도 매칭 여부(이미 매칭된 단어 내부에서 겹치는 단어를 계속 찾음)
// - isGreedy: 탐욕 매칭 여부(true는 가장 긴 키워드를 매칭, false는 가장 짧은 키워드를 매칭)
List<String> matchStrList = wordTree.matchAll(text, -1, false, false);
System.out.println(matchStrList); // 출력: [큰, 바보]

List<String> matchStrList2 = wordTree.matchAll(text, -1, false, true);
System.out.println(matchStrList2); // 출력: [큰, 큰바보]
```

**출력 설명**:

- `matchAll(text, -1, false, false)`: 비탐욕 + 비밀도 매칭

  - 위치 0부터 시작해 `"큰"`이 매칭에 성공(가장 짧은 매칭)
  - 이미 매칭된 문자를 건너뛴 뒤 `"바보"`가 위치 2부터 매칭에 성공
  - 결과: `[큰, 바보]`

- `matchAll(text, -1, false, true)`: 탐욕 + 비밀도 매칭
  - 위치 0부터 시작해 `"큰바보"`가 매칭에 성공(가장 긴 매칭)
  - 동시에 `"큰"`도 매칭에 성공(접두사로서)
  - 결과: `[큰, 큰바보]`

## 변형어 대응

실제 상황에서 사용자는 다음과 같은 방식으로 민감어 필터링을 우회하곤 합니다.

| 변형 방식        | 예시                      | 대응 전략                    |
| ---------------- | ------------------------- | ---------------------------- |
| 동음(해음) 문자  | “赌博” → “读博”           | 동음어 사전 관리             |
| 기호 삽입        | "fuck" → "f\*u\*c\*k"     | 전처리로 특수 문자 제거      |
| 번체/간체 혼용   | “台灣” → “台湾”           | 간체로 통일한 뒤 매칭        |
| 전각 문자        | "abc" → "ａｂｃ"          | 전각을 반각으로 변환         |

**사전 정제**는 변형어를 처리하는 일반적인 전략입니다. 매칭 전에 검사용 텍스트 사본을 표준화합니다. 아래 코드는 호환 등가 문자, 대소문자, Unicode Code Point, 서식 제어 문자 같은 기본적인 경우를 다루지만 어디까지나 예제일 뿐이며, 운영 시스템에서는 지원하는 언어, 허용 가능한 오탐 수준, 실제 우회 사례에 맞춰 규칙을 계속 보완해야 합니다.

```java
import java.text.Normalizer;
import java.util.Locale;

public String preprocess(String text) {
    // NFKC는 전각/반각 같은 호환 등가 문자를 통일합니다. 검사용 사본만 처리하고 사용자 원문은 덮어쓰지 않습니다.
    String normalized = Normalizer.normalize(text, Normalizer.Form.NFKC)
            .toLowerCase(Locale.ROOT);
    StringBuilder sb = new StringBuilder();
    normalized.codePoints()
            // 제로폭 결합자 같은 서식 제어 문자를 제거하여, 보이지 않는 문자를 끼워 넣어 매칭을 우회하는 것을 방지합니다.
            .filter(codePoint -> Character.getType(codePoint) != Character.FORMAT)
            .filter(this::isChineseOrAlphanumeric)
            .forEach(sb::appendCodePoint);
    return toSimplifiedChinese(sb.toString()); // 번체를 간체로 변환
}

private boolean isChineseOrAlphanumeric(int codePoint) {
    return Character.isLetterOrDigit(codePoint)
            || Character.UnicodeScript.of(codePoint) == Character.UnicodeScript.HAN;
}
```

[ToolGood.Words](https://github.com/toolgood/ToolGood.Words) 같은 성숙한 라이브러리에는 번체/간체 상호 변환, 전각/반각 변환 등의 기능이 이미 내장되어 있어 바로 사용할 수 있습니다.

::: warning 주의

- **위치 매핑**: `preprocess` 메서드는 특수 문자를 제거하므로 정제된 텍스트와 원문의 위치가 더 이상 일대일로 대응하지 않습니다. 업무상 민감어의 원문 내 정확한 위치를 반환해야 한다면(예: 하이라이트 표시, 부분 치환) 정제 후 위치에서 원문 위치로의 매핑 테이블을 유지해야 합니다.
- **정규화 경계**: NFKC는 업무적 의미가 있는 일부 호환 문자의 차이를 없애 버리므로, 검사용 사본에만 사용하고 원문은 표시와 감사를 위해 보존해야 합니다. 문자를 삭제하면 원래 분리되어 있던 내용이 이어 붙어 새로운 단어가 만들어질 수도 있으므로, 실제 코퍼스로 오탐률을 평가해야 합니다.
- **동형이코드(homoglyph)**: Unicode confusables는 스크립트를 넘나드는 유사 문자를 찾는 데 도움이 되지만, 일반 텍스트의 "정규화 결과"로 곧바로 사용하기에는 적합하지 않습니다. 위험도가 높은 적중은 문맥 모델이나 수동 심사와 결합해야 하며, 문자 치환만으로 최종 판단을 내려서는 안 됩니다.
  :::

## 고동시성 최적화

### 원자적 핫 스왑: 단어 사전 핫 업데이트 지원

운영 환경에서는 민감어 사전을 자주 업데이트해야 하지만, 진행 중인 매칭 요청에 영향을 주어서는 안 됩니다. `AtomicReference`로 원자적 핫 스왑(Atomic Hot-Swap)을 구현할 수 있습니다. 백그라운드에서 새 Trie를 먼저 구축하고, 구축이 끝나면 기존 인스턴스를 원자적으로 교체하여 읽기 스레드가 영향을 받지 않도록 합니다.

```java
public class SensitiveWordFilter {
    private final AtomicReference<SimpleTrie> trieRef;

    public SensitiveWordFilter(List<String> initialWords) {
        this.trieRef = new AtomicReference<>(buildTrie(initialWords));
    }

    // 매칭 시 현재 Trie를 가져옴
    public List<String> match(String text) {
        SimpleTrie trie = trieRef.get();
        return trie != null ? trie.matchAll(text) : Collections.emptyList();
    }

    // 단어 사전 갱신: 새 Trie를 먼저 구축한 뒤 원자적으로 발행
    public void refreshWords(List<String> newWords) {
        SimpleTrie newTrie = buildTrie(newWords);
        trieRef.set(newTrie);  // 원자적 발행, 읽기 스레드에 즉시 보임
    }

    private SimpleTrie buildTrie(List<String> words) {
        SimpleTrie trie = new SimpleTrie();
        for (String word : words) {
            trie.addWord(word);
        }
        return trie;
    }
}
```

**핵심 포인트**:

- `AtomicReference`를 사용해 교체 작업이 원자적임을 보장합니다.
- 기존 Trie를 아직 사용하는 스레드가 있을 수 있으므로, 회수는 GC에 맡깁니다.
- 백그라운드에서 새 Trie를 비동기로 구축할 수 있어 서비스 응답에 영향을 주지 않습니다.

### 병렬 처리: 매우 긴 텍스트 분할

매우 긴 텍스트(예: 게시글, 댓글)는 분할한 뒤 병렬로 처리할 수 있습니다.

**주의**: 분할할 때는 반드시 겹치는 영역을 두어야 하며, 그렇지 않으면 경계를 넘나드는 민감어를 놓칩니다.

```java
// 독립된 스레드 풀을 사용해 ForkJoinPool.commonPool()을 점유하지 않도록 함
private final ExecutorService filterExecutor =
    new ThreadPoolExecutor(
        4, 8, 60L, TimeUnit.SECONDS,
        LinkedBlockingQueue<>(1000),
        new ThreadPoolExecutor.CallerRunsPolicy() // 큐가 가득 차면 호출 스레드가 실행하여 백프레셔를 구현
    );

public List<String> parallelMatch(String text, int chunkSize, int maxWordLength) {
    // 겹치는 영역 = 가장 긴 민감어 길이 - 1, 경계를 넘는 단어 누락 방지
    int overlap = maxWordLength - 1;
    List<CompletableFuture<List<String>>> futures = new ArrayList<>();

    for (int i = 0; i < text.length(); i += chunkSize) {
        int start = i;
        int end = Math.min(i + chunkSize + overlap, text.length());
        String chunk = text.substring(start, end);

        // 사용자 정의 스레드 풀을 명시적으로 전달
        futures.add(CompletableFuture.supplyAsync(() ->
            trieRef.get().matchAll(chunk), filterExecutor
        ));
    }

    return futures.stream()
        .flatMap(f -> f.join().stream())
        .distinct()
        .collect(Collectors.toList());
}
```

**왜 겹치는 영역이 필요할까요?**

민감어 `"불법도박"`의 길이가 4이고 청크 크기가 100이라고 가정해 봅시다. 텍스트의 위치 99부터 이 단어가 나타나면 두 개의 chunk로 쪼개집니다.

- chunk1: `...텍스트는 위치99에서 끝나며 불법도`
- chunk2: `박이 이어짐...`

두 chunk 모두 온전한 `"불법도박"`을 매칭하지 못해 누락(미탐)이 발생합니다. 겹치는 영역을 두면 모든 민감어가 적어도 하나의 chunk에는 온전히 나타나게 됩니다.

### 빠른 제외: 블룸 필터

**블룸 필터(Bloom Filter)** 로 1차 선별을 하면 민감어가 없는 텍스트를 빠르게 제외할 수 있습니다.

**적용 전제**: 이 방안은 대부분의 텍스트에 민감어가 없고 블룸 필터의 False Positive 비율이 극히 낮을 때만 이득이 있습니다. `quickCheck` 자체의 복잡도가 O(L × maxWordLen)으로 Trie 매칭과 같은 차수이므로, 텍스트가 블룸 필터에 자주 적중하면(False Positive) 오히려 추가 비용이 늘어납니다.

**주의**: 블룸 필터가 검사하는 것은 개별 요소의 집합 소속 여부이므로, 텍스트 전체가 아니라 텍스트의 부분 문자열에 대해 검사해야 합니다.

```java
public List<String> matchWithBloomFilter(String text, int maxWordLength) {
    // 빠른 검사: 가능한 모든 부분 문자열을 스캔
    if (!quickCheck(text, maxWordLength)) {
        return Collections.emptyList();  // 민감어가 없음이 확실함
    }
    // 민감어가 포함되어 있을 수 있으므로 정밀 매칭을 수행
    return trieRef.get().matchAll(text);
}

private boolean quickCheck(String text, int maxWordLen) {
    BloomFilter<String> filter = getBloomFilter();  // 모든 민감어를 담은 블룸 필터
    for (int i = 0; i < text.length(); i++) {
        for (int len = 1; len <= maxWordLen && i + len <= text.length(); len++) {
            if (filter.mightContain(text.substring(i, i + len))) {
                return true;  // 포함되어 있을 수 있으므로 정밀 매칭이 필요
            }
        }
    }
    return false;  // 포함되어 있지 않음이 확실함
}
```

**적용 상황**: 민감어 적중률이 낮을 때 블룸 필터는 민감어가 없는 많은 텍스트를 빠르게 제외해 Trie 매칭 횟수를 줄일 수 있습니다. 다만 블룸 필터의 스캔 자체에도 비용(O(L × maxWordLen))이 들므로, 실제 데이터 특성에 따라 활성화 여부를 평가해야 합니다.

## 오픈소스 프로젝트

| 프로젝트                                                                           | 언어                 | 최소 JDK | 특징                                                                                          | 적합한 상황                |
| ---------------------------------------------------------------------------------- | -------------------- | -------- | --------------------------------------------------------------------------------------------- | -------------------------- |
| [ToolGood.Words](https://github.com/toolgood/ToolGood.Words)                       | C#/Java/Python/Go/JS | Java 8+  | 다국어 지원, 번체/간체 상호 변환·전각/반각·병음 변환 내장. C# 버전은 필터링 속도가 초당 3억 자 이상 | 다국어 프로젝트            |
| [Hutool DFA](https://hutool.cn/docs/#/dfa/%E6%A6%82%E8%BF%B0)                      | Java                 | Java 8+  | 경량, 간결한 API, Trie 기반 구현                                                              | 중소 규모 단어 사전        |
| [AhoCorasickDoubleArrayTrie](https://github.com/hankcs/AhoCorasickDoubleArrayTrie) | Java                 | Java 7+  | AC 자동기계 + 더블 어레이 Trie, 우수한 성능                                                   | 대규모 단어 사전, 높은 처리량 |

## 운영 권장 사항

### 단어 사전 관리

- **정기 업데이트**: 민감어 사전은 지속적으로 관리해야 하며, 서비스 재시작을 피하도록 핫 로딩을 지원해야 합니다.
- **등급별 관리**: 업무 상황에 따라 민감도를 상/중/하로 나누고 서로 다른 처리 전략(즉시 차단, 수동 심사, 로그 기록)을 적용합니다.
- **화이트리스트 메커니즘**: 화이트리스트를 유지해 오탐 차단을 방지합니다. 대표적인 상황으로는 민감어 "XXX"가 정상 단어 "XXY"를 오탐 차단하는 경우(부분 문자열 오매칭), "公安"이 "办公安排"를 오탐 차단하는 경우 등이 있습니다. 일반적인 대응 전략으로는 화이트리스트 단어 그룹 제외, 최소 매칭 길이 요구(예: 부분 문자열이 아니라 완전한 단어만 매칭), 문맥 윈도우 판정 등이 있습니다.
- **매칭 로그**: 매칭 결과를 기록해 단어 사전 최적화와 오탐 분석에 사용합니다.

### 예외 처리

- **단어 사전 로딩 실패**: 새 Trie 구축에 실패하면(예: OOM, 파일 손상) 기존 Trie를 그대로 유지하고 오류 로그를 남기며 알림을 보내야 합니다.
- **빈 단어 사전 처리**: 단어 사전이 비어 있으면 모든 텍스트를 조용히 통과시키지 말고 WARN 로그를 남겨야 합니다.
- **매칭 타임아웃**: 매우 긴 텍스트 + 대형 단어 사전 상황에서는 타임아웃 Circuit Breaker를 설정할 수 있습니다. 위험도가 높은 콘텐츠가 타임아웃되면 거부, 격리 또는 수동 심사로 넘겨야 하며 기본적으로 통과시켜서는 안 됩니다. 위험도가 명확히 낮은 상황에서 업무 승인을 거친 경우에만 fail-open을 쓸 수 있으며, 이때도 입력 길이를 제한하고 지표를 기록하며 신속하게 알림을 보내야 합니다.

### 모니터링 지표

| 지표                | 권장 임계값  | 설명                                  |
| ------------------- | ------------ | ------------------------------------- |
| 매칭 지연(p99)      | < 10ms       | 한 번의 필터링에 걸리는 시간          |
| 오탐률              | < 1%         | 정상 콘텐츠가 민감어로 잘못 판정되는 비율 |
| 미탐률              | 지속 모니터링 | 민감한 콘텐츠가 식별되지 않는 비율   |
| 단어 사전 적중률    | 필요에 따라 분석 | 각 민감어의 트리거 빈도, 단어 사전 최적화에 사용 |

### 아키텍처 권장 사항

![](https://oss.javaguide.cn/github/javaguide/system-design/security/sensitive-word-filter-arch.png)

## 참고 자료

### 학술 논문

- Unicode Standard Annex #15 - Unicode Normalization Forms：<https://www.unicode.org/reports/tr15/>
- Unicode Technical Standard #39 - Unicode Security Mechanisms：<https://www.unicode.org/reports/tr39/>
- Aho, A.V. and Corasick, M.J. (1975). "[Efficient string matching: An aid to bibliographic search](https://dl.acm.org/doi/10.1145/360825.360855)." _Communications of the ACM_, 18(6), 333-340.(AC 자동기계 원 논문)
- Aoe, J., Morimoto, K., and Sato, T. (1989). "[An Efficient Implementation of Trie Structures](https://www.co-ding.com/assets/pdf/dat.pdf)." _Software: Practice and Experience_.

### 관련 특허

- [민감어 자동 필터링 관리 시스템](https://patents.google.com/patent/CN101964000B)(중국어 특허)
- [온라인 게임에서의 민감어 필터링 방법 및 시스템](https://patents.google.com/patent/CN103714160A/zh)(중국어 특허)
