---
title: Java 컬렉션 면접 질문 정리(상)
description: "Java 컬렉션 프레임워크 면접 질문 정리: Collection/List/Set/Queue 인터페이스를 깊이 있게 분석하고 ArrayList/LinkedList/HashMap 등 주요 컬렉션 클래스를 비교하여 컬렉션의 내부 데이터 구조와 사용 시나리오를 익힙니다."
category: Java
tag:
  - Java 컬렉션
head:
  - - meta
    - name: keywords
      content: Java 컬렉션,Collection,List,Set,Queue,ArrayList,LinkedList,HashMap,컬렉션 프레임워크,Java 면접 질문
---

<!-- markdownlint-disable MD024 -->

## 컬렉션 개요

### Java 컬렉션 개요

Java 컬렉션은 컨테이너라고도 하며, 크게 두 개의 인터페이스에서 파생됩니다. 하나는 단일 요소를 저장하는 데 주로 쓰이는 `Collection` 인터페이스이고, 다른 하나는 키-값 쌍을 저장하는 데 주로 쓰이는 `Map` 인터페이스입니다. `Collection` 인터페이스 아래에는 다시 세 개의 주요 하위 인터페이스 `List`, `Set`, `Queue`가 있습니다.

Java 컬렉션 프레임워크는 다음 그림과 같습니다.

![List, Queue, Set은 Collection 계층에 속하며, Deque는 Queue를 상속하고, LinkedList는 List와 Deque를 모두 구현합니다. Map은 키-값 쌍을 독립적으로 관리합니다](./images/java-collection-questions-01/collection-and-map-interfaces.svg)

그림에는 자주 쓰는 인터페이스와 구현체만 나타냈으며, 일부 중간 계층은 생략했습니다. 예를 들어 `LinkedList`는 `List`를 구현하면서 `Deque`도 구현합니다.

### ⭐️ List, Set, Queue, Map의 차이점을 설명해 주세요.

- `List`(순서를 다루는 좋은 도우미): 저장된 요소가 순서가 있고 중복될 수 있습니다.
- `Set`(유일성을 중시): 저장된 요소가 중복될 수 없습니다.
- `Queue`(줄 서기 기능을 구현하는 번호표 기계): 특정한 대기 규칙에 따라 순서를 정하며, 저장된 요소가 순서가 있고 중복될 수 있습니다.
- `Map`(key로 검색하는 전문가): 키-값 쌍(key-value)으로 저장하며 수학의 함수 y=f(x)와 비슷합니다. "x"는 key, "y"는 value를 나타내고, key는 순서가 없고 중복될 수 없으며, value는 순서가 없고 중복될 수 있습니다. 각 키는 최대 하나의 값에 매핑됩니다. 여기서 “순서가 없다”는 것은 `HashMap` 같은 구현을 가리키며, 키-값 쌍 사이에 명시적인 순서 관계가 없다는 뜻입니다. `LinkedHashMap`이나 `TreeMap` 같은 구현은 순서가 있으며, 추가 데이터 구조(이중 연결 리스트 또는 레드-블랙 트리)를 통해 키-값 쌍의 순서를 유지합니다.

### 컬렉션 프레임워크의 내부 데이터 구조 정리

먼저 `Collection` 인터페이스 아래의 컬렉션을 살펴보겠습니다.

#### List

- `ArrayList`: `Object[]` 배열. 자세한 내용은 [ArrayList 소스 코드 분석](./arraylist-source-code.md)을 참고하세요.
- `Vector`: `Object[]` 배열.
- `LinkedList`: 이중 연결 리스트(JDK1.6 이전에는 원형 연결 리스트였고, JDK1.7에서 원형 구조가 제거되었습니다). 자세한 내용은 [LinkedList 소스 코드 분석](./linkedlist-source-code.md)을 참고하세요.

#### Set

- `HashSet`(순서 없음, 유일): `HashMap`을 기반으로 구현되었으며, 내부적으로 `HashMap`을 사용해 요소를 저장합니다.
- `LinkedHashSet`: `LinkedHashSet`은 `HashSet`의 하위 클래스이며, 내부적으로 `LinkedHashMap`으로 구현되어 있습니다.
- `TreeSet`(순서 있음, 유일): 레드-블랙 트리(자가 균형 정렬 이진 트리).

#### Queue

- `PriorityQueue`: `Object[]` 배열로 최소 힙을 구현합니다. 자세한 내용은 [PriorityQueue 소스 코드 분석](./priorityqueue-source-code.md)을 참고하세요.
- `DelayQueue`: `PriorityQueue`. 자세한 내용은 [DelayQueue 소스 코드 분석](./delayqueue-source-code.md)을 참고하세요.
- `ArrayDeque`: 확장 가능한 동적 양방향 배열.

이번에는 `Map` 인터페이스 아래의 컬렉션을 살펴보겠습니다.

#### Map

- `HashMap`: JDK1.8 이전의 `HashMap`은 배열+연결 리스트로 구성되었습니다. 배열이 `HashMap`의 본체이고, 연결 리스트는 주로 해시 충돌을 해결하기 위해 존재합니다(“체이닝”으로 충돌 해결). JDK1.8 이후에는 해시 충돌을 해결하는 방식이 크게 달라져, 연결 리스트의 길이가 임계값(기본값 8)보다 크면(연결 리스트를 레드-블랙 트리로 바꾸기 전에 현재 배열의 길이가 64보다 작은지 확인하고, 작다면 레드-블랙 트리로 변환하는 대신 먼저 배열을 확장합니다) 연결 리스트를 레드-블랙 트리로 변환하여 검색 시간을 줄입니다. 자세한 내용은 [HashMap 소스 코드 분석](./hashmap-source-code.md)을 참고하고, 기본 개념은 먼저 [해시 테이블 면접 질문 정리](../../cs-basics/data-structure/hash-table.md)를 보세요.
- `LinkedHashMap`: `LinkedHashMap`은 `HashMap`을 상속하므로 내부적으로는 여전히 체이닝 방식의 해시 구조, 즉 배열과 연결 리스트 또는 레드-블랙 트리로 구성됩니다. 또한 `LinkedHashMap`은 위 구조에 이중 연결 리스트를 추가하여 키-값 쌍의 삽입 순서를 유지할 수 있게 했습니다. 아울러 연결 리스트에 대한 연산을 통해 접근 순서와 관련된 로직도 구현했습니다. 자세한 내용은 [LinkedHashMap 소스 코드 분석](./linkedhashmap-source-code.md)을 참고하고, LRU 직접 구현 문제는 [LRU 캐시 면접 질문 정리](../../cs-basics/data-structure/lru-cache.md)를 보세요.
- `Hashtable`: 배열+연결 리스트로 구성됩니다. 배열이 `Hashtable`의 본체이고, 연결 리스트는 주로 해시 충돌을 해결하기 위해 존재합니다.
- `TreeMap`: 레드-블랙 트리(자가 균형 정렬 이진 트리).

### 컬렉션은 어떻게 선택하나요?

주로 컬렉션의 특징에 따라 적합한 컬렉션을 선택합니다. 예를 들면 다음과 같습니다.

- 키 값으로 요소 값을 가져와야 한다면 `Map` 인터페이스 아래의 컬렉션을 선택합니다. 정렬이 필요하면 `TreeMap`, 정렬이 필요 없으면 `HashMap`, 스레드 안전성이 필요하면 `ConcurrentHashMap`을 선택합니다.
- 요소 값만 저장하면 된다면 `Collection` 인터페이스를 구현한 컬렉션을 선택합니다. 요소의 유일성을 보장해야 하면 `TreeSet`이나 `HashSet`처럼 `Set` 인터페이스를 구현한 컬렉션을, 그렇지 않으면 `ArrayList`나 `LinkedList`처럼 `List` 인터페이스를 구현한 컬렉션을 선택한 뒤, 해당 컬렉션들의 특징에 따라 다시 고릅니다.

### 왜 컬렉션을 사용해야 하나요?

같은 타입의 데이터를 한 묶음으로 저장해야 할 때 배열은 가장 흔하고 기본적인 컨테이너 중 하나입니다. 하지만 실제 개발에서는 저장할 데이터의 타입이 다양하고 개수도 정해져 있지 않기 때문에, 배열로 객체를 저장하는 데는 부족한 점이 있습니다. 이때 Java 컬렉션이 유용합니다. 배열과 비교하면 Java 컬렉션은 여러 데이터 객체를 저장하는 더 유연하고 효율적인 방법을 제공합니다. Java 컬렉션 프레임워크의 다양한 컬렉션 클래스와 인터페이스는 여러 타입과 개수의 객체를 저장할 수 있고, 다양한 연산 방식도 갖추고 있습니다. 배열에 비해 Java 컬렉션은 크기를 변경할 수 있고, 제네릭을 지원하며, 내장 알고리즘을 갖추고 있다는 장점이 있습니다. 종합하면 Java 컬렉션은 데이터 저장과 처리의 유연성을 높여 현대 소프트웨어 개발의 다양한 데이터 요구에 더 잘 대응하고, 고품질 코드 작성을 뒷받침합니다.

## List

### ⭐️ ArrayList와 Array(배열)의 차이점은 무엇인가요?

`ArrayList`는 내부적으로 동적 배열로 구현되어 있어 `Array`(정적 배열)보다 사용하기 더 유연합니다.

- `ArrayList`는 실제로 저장된 요소에 따라 동적으로 확장되며, `trimToSize()`로 내부 배열을 직접 줄일 수도 있습니다. 반면 `Array`는 생성된 이후에는 길이를 바꿀 수 없습니다.
- `ArrayList`는 제네릭을 사용해 타입 안전성을 보장할 수 있지만, `Array`는 그렇지 않습니다.
- `ArrayList`에는 객체만 저장할 수 있습니다. 기본 타입 데이터는 해당하는 래퍼 클래스(Integer, Double 등)를 사용해야 합니다. `Array`는 기본 타입 데이터를 직접 저장할 수도 있고 객체를 저장할 수도 있습니다.
- `ArrayList`는 삽입, 삭제, 순회 같은 일반적인 연산을 지원하며 `add()`, `remove()` 등 풍부한 API 메서드를 제공합니다. `Array`는 고정 길이 배열일 뿐이어서 인덱스로만 요소에 접근할 수 있고, 요소를 동적으로 추가하거나 삭제하는 기능이 없습니다.
- `ArrayList`는 생성할 때 크기를 지정할 필요가 없지만, `Array`는 생성할 때 반드시 크기를 지정해야 합니다.

다음은 둘의 사용법을 간단히 비교한 것입니다.

`Array`:

```java
 // String 타입 배열 초기화
 String[] stringArr = new String[]{"hello", "world", "!"};
 // 배열 요소의 값 수정
 stringArr[0] = "goodbye";
 System.out.println(Arrays.toString(stringArr));// [goodbye, world, !]
 // 배열의 요소를 삭제하려면 뒤의 요소를 직접 이동해야 함
 for (int i = 0; i < stringArr.length - 1; i++) {
     stringArr[i] = stringArr[i + 1];
 }
 stringArr[stringArr.length - 1] = null;
 System.out.println(Arrays.toString(stringArr));// [world, !, null]
```

`ArrayList`:

```java
// String 타입 ArrayList 초기화
 ArrayList<String> stringList = new ArrayList<>(Arrays.asList("hello", "world", "!"));
// ArrayList에 요소 추가
 stringList.add("goodbye");
 System.out.println(stringList);// [hello, world, !, goodbye]
 // ArrayList의 요소 수정
 stringList.set(0, "hi");
 System.out.println(stringList);// [hi, world, !, goodbye]
 // ArrayList의 요소 삭제
 stringList.remove(0);
 System.out.println(stringList); // [world, !, goodbye]
```

### ArrayList와 Vector의 차이점은?(알아만 두면 됩니다)

- `ArrayList`는 `List`의 주요 구현 클래스로, 내부적으로 `Object[]`를 사용해 저장하며 조회가 빈번한 작업에 적합하고 스레드에 안전하지 않습니다.
- `Vector`는 `List`의 오래된 구현 클래스로, 내부적으로 `Object[]`를 사용해 저장하며 스레드에 안전합니다.

### Vector와 Stack의 차이점은?(알아만 두면 됩니다)

- `Vector`와 `Stack`은 모두 스레드에 안전하며, 둘 다 `synchronized` 키워드로 동기화 처리를 합니다.
- `Stack`은 `Vector`를 상속한 후입선출 스택이고, `Vector`는 리스트입니다.

Java 동시성 프로그래밍이 발전하면서 `Vector`와 `Stack`은 더 이상 쓰이지 않게 되었습니다. 안전한 멀티스레드 연산을 지원하려면 동시성 컬렉션 클래스(예: `ConcurrentHashMap`, `CopyOnWriteArrayList` 등)를 사용하거나 스레드 안전한 방법을 직접 구현하는 것을 권장합니다.

### ArrayList에 null 값을 추가할 수 있나요?

`ArrayList`에는 `null` 값을 포함해 어떤 타입의 객체든 저장할 수 있습니다. 다만 `ArrayList`에 `null` 값을 추가하는 것은 권장하지 않습니다. `null` 값은 의미가 없고, null 검사를 깜빡하면 널 포인터 예외가 발생하는 등 코드를 유지보수하기 어렵게 만듭니다.

예제 코드:

```java
ArrayList<String> listOfStrings = new ArrayList<>();
listOfStrings.add(null);
listOfStrings.add("java");
System.out.println(listOfStrings);
```

출력:

```plain
[null, java]
```

### ⭐️ ArrayList의 요소 삽입과 삭제의 시간 복잡도는?

삽입의 경우:

- 앞쪽 삽입: 모든 요소를 차례로 한 칸씩 뒤로 옮겨야 하므로 시간 복잡도는 O(n)입니다.
- 뒤쪽 삽입: `ArrayList`의 용량이 한계에 도달하지 않았다면 리스트 끝에 요소를 삽입하는 시간 복잡도는 O(1)입니다. 배열 끝에 요소 하나만 추가하면 되기 때문입니다. 용량이 한계에 도달해 확장이 필요하면 원래 배열을 더 큰 새 배열로 복사하는 O(n) 연산을 한 번 수행한 뒤, 요소를 추가하는 O(1) 연산을 수행합니다.
- 지정한 위치에 삽입: 대상 위치 이후의 모든 요소를 한 칸씩 뒤로 옮긴 다음 새 요소를 지정한 위치에 넣어야 합니다. 이 과정에서 평균 n/2개의 요소를 옮겨야 하므로 시간 복잡도는 O(n)입니다.

삭제의 경우:

- 앞쪽 삭제: 모든 요소를 차례로 한 칸씩 앞으로 옮겨야 하므로 시간 복잡도는 O(n)입니다.
- 뒤쪽 삭제: 삭제하는 요소가 리스트 끝에 있으면 시간 복잡도는 O(1)입니다.
- 지정한 위치 삭제: 삭제로 비게 된 자리를 채우기 위해 대상 요소 이후의 모든 요소를 한 칸씩 앞으로 옮겨야 하므로 평균 n/2개의 요소를 옮기게 되며 시간 복잡도는 O(n)입니다.

간단한 예를 들어 보겠습니다.

```java
// ArrayList의 내부 배열 크기는 10이고, 현재 7개의 요소가 저장되어 있음
+---+---+---+---+---+---+---+---+---+---+
| 1 | 2 | 3 | 4 | 5 | 6 | 7 |   |   |   |
+---+---+---+---+---+---+---+---+---+---+
  0   1   2   3   4   5   6   7   8   9
// 인덱스 1 위치에 요소 8을 삽입하면, 그 뒤의 모든 요소가 오른쪽으로 한 칸씩 이동해야 함
+---+---+---+---+---+---+---+---+---+---+
| 1 | 8 | 2 | 3 | 4 | 5 | 6 | 7 |   |   |
+---+---+---+---+---+---+---+---+---+---+
  0   1   2   3   4   5   6   7   8   9
// 인덱스 1 위치의 요소를 삭제하면, 그 뒤의 모든 요소가 왼쪽으로 한 칸씩 이동해야 함
+---+---+---+---+---+---+---+---+---+---+
| 1 | 2 | 3 | 4 | 5 | 6 | 7 |   |   |   |
+---+---+---+---+---+---+---+---+---+---+
  0   1   2   3   4   5   6   7   8   9
```

### ⭐️ LinkedList의 요소 삽입과 삭제의 시간 복잡도는?

- 앞쪽 삽입/삭제: 헤드 노드의 포인터만 수정하면 삽입/삭제가 완료되므로 시간 복잡도는 O(1)입니다.
- 뒤쪽 삽입/삭제: 테일 노드의 포인터만 수정하면 삽입/삭제가 완료되므로 시간 복잡도는 O(1)입니다.
- 지정한 위치 삽입/삭제: 먼저 지정한 위치까지 이동한 다음 해당 노드의 포인터를 수정하여 삽입/삭제를 완료합니다. 다만 헤드와 테일 포인터가 모두 있으므로 더 가까운 쪽 포인터에서 출발할 수 있어 평균 n/4개의 요소를 순회하게 되며, 시간 복잡도는 O(n)입니다.

간단한 예를 들면, 노드 9를 삭제하려면 먼저 연결 리스트를 순회하여 해당 노드를 찾습니다. 그런 다음 관련 노드의 포인터 방향을 변경합니다. 구체적인 소스 코드는 [LinkedList 소스 코드 분석](./linkedlist-source-code.md)을 참고하세요.

![unlink 메서드 로직](../../images/oss/github/javaguide/java/collection/linkedlist-unlink.jpg)

### LinkedList는 왜 RandomAccess 인터페이스를 구현할 수 없나요?

`RandomAccess`는 이를 구현한 클래스가 랜덤 액세스(즉 인덱스로 요소에 빠르게 접근)를 지원함을 나타내는 마커 인터페이스입니다. `LinkedList`의 내부 데이터 구조는 연결 리스트로 메모리 주소가 연속적이지 않고 포인터로만 위치를 찾을 수 있어 빠른 랜덤 액세스를 지원하지 않으므로 `RandomAccess` 인터페이스를 구현할 수 없습니다.

### ⭐️ ArrayList와 LinkedList의 차이점은?

- **스레드 안전성 보장 여부:** `ArrayList`와 `LinkedList`는 모두 동기화되지 않습니다. 즉 스레드 안전성을 보장하지 않습니다.
- **내부 데이터 구조:** `ArrayList`는 내부적으로 **`Object` 배열** 을 사용하고, `LinkedList`는 내부적으로 **이중 연결 리스트** 데이터 구조를 사용합니다(JDK1.6 이전에는 원형 연결 리스트였고 JDK1.7에서 원형 구조가 제거되었습니다. 이중 연결 리스트와 이중 원형 연결 리스트의 차이에 주의하세요. 아래에서 설명합니다!).
- **삽입과 삭제가 요소 위치의 영향을 받는지 여부:**
  - `ArrayList`는 배열로 저장하므로 삽입과 삭제의 시간 복잡도가 요소 위치의 영향을 받습니다. 예를 들어 `add(E e)` 메서드를 실행하면 `ArrayList`는 기본적으로 지정한 요소를 리스트 끝에 추가하며, 이 경우 시간 복잡도는 O(1)입니다. 하지만 지정한 위치 i에 요소를 삽입하거나 삭제하려면(`add(int index, E element)`) 시간 복잡도가 O(n)이 됩니다. 이런 연산을 수행할 때 컬렉션의 i번째 요소와 그 뒤의 (n-i)개 요소를 모두 한 칸씩 뒤로/앞으로 옮겨야 하기 때문입니다.
  - `LinkedList`는 연결 리스트로 저장하므로 앞과 뒤에 요소를 삽입하거나 삭제하는 것(`add(E e)`, `addFirst(E e)`, `addLast(E e)`, `removeFirst()`, `removeLast()`)은 요소 위치의 영향을 받지 않아 시간 복잡도가 O(1)입니다. 지정한 위치 `i`에 요소를 삽입하거나 삭제하려면(`add(int index, E element)`, `remove(Object o)`, `remove(int index)`) 먼저 지정한 위치로 이동한 뒤 삽입 및 삭제를 해야 하므로 시간 복잡도가 O(n)입니다.
- **빠른 랜덤 액세스 지원 여부:** `LinkedList`는 효율적인 랜덤 요소 접근을 지원하지 않지만 `ArrayList`(`RandomAccess` 인터페이스 구현)는 지원합니다. 빠른 랜덤 액세스란 요소의 순번으로 요소 객체를 빠르게 가져오는 것입니다(`get(int index)` 메서드에 해당).
- **메모리 공간 사용:** `ArrayList`의 공간 낭비는 주로 리스트 끝에 일정한 용량 공간을 미리 확보해 두는 데서 나타나고, LinkedList의 공간 비용은 각 요소가 ArrayList보다 더 많은 공간을 소비한다는 데서 나타납니다(직접 후속 노드와 직접 선행 노드, 그리고 데이터를 저장해야 하기 때문입니다).

프로젝트에서 `LinkedList`를 쓰는 일은 보통 없습니다. `LinkedList`가 필요한 상황은 거의 모두 `ArrayList`로 대체할 수 있고, 성능도 대체로 더 좋습니다! `LinkedList`의 저자인 조슈아 블로크(Josh Bloch) 본인도 `LinkedList`를 한 번도 쓰지 않는다고 말했을 정도입니다.

![](../../images/oss/github/javaguide/redisimage-20220412110853807.png)

또한 `LinkedList`가 연결 리스트이니 요소 추가/삭제 상황에 가장 적합하다고 무의식적으로 생각해서는 안 됩니다. 위에서도 말했듯이 `LinkedList`는 앞과 뒤에 요소를 삽입하거나 삭제할 때만 시간 복잡도가 O(1)에 가깝고, 그 외의 경우 요소를 추가/삭제하는 평균 시간 복잡도는 모두 O(n)입니다.

#### 보충 내용: 이중 연결 리스트와 이중 원형 연결 리스트

**이중 연결 리스트:** 두 개의 포인터를 가지며, prev는 이전 노드를, next는 다음 노드를 가리킵니다.

![이중 연결 리스트](../../images/oss/github/javaguide/cs-basics/data-structure/bidirectional-linkedlist.png)

**이중 원형 연결 리스트:** 마지막 노드의 next가 head를 가리키고 head의 prev가 마지막 노드를 가리켜 고리를 이룹니다.

![이중 원형 연결 리스트](../../images/oss/github/javaguide/cs-basics/data-structure/bidirectional-circular-linkedlist.png)

#### 보충 내용: RandomAccess 인터페이스

```java
public interface RandomAccess {
}
```

소스 코드를 보면 `RandomAccess` 인터페이스에는 실제로 아무것도 정의되어 있지 않습니다. 그래서 제 생각에 `RandomAccess` 인터페이스는 표식에 불과합니다. 무엇을 표시할까요? 이 인터페이스를 구현한 클래스가 랜덤 액세스 기능을 가지고 있음을 표시합니다.

`binarySearch()` 메서드에서는 전달된 list가 `RandomAccess`의 인스턴스인지 판단하여, 맞으면 `indexedBinarySearch()` 메서드를 호출하고, 아니면 `iteratorBinarySearch()` 메서드를 호출합니다.

```java
    public static <T>
    int binarySearch(List<? extends Comparable<? super T>> list, T key) {
        if (list instanceof RandomAccess || list.size()<BINARYSEARCH_THRESHOLD)
            return Collections.indexedBinarySearch(list, key);
        else
            return Collections.iteratorBinarySearch(list, key);
    }
```

`ArrayList`는 `RandomAccess` 인터페이스를 구현했고 `LinkedList`는 구현하지 않았습니다. 왜일까요? 저는 역시 내부 데이터 구조와 관련이 있다고 생각합니다! `ArrayList`의 내부는 배열이고 `LinkedList`의 내부는 연결 리스트입니다. 배열은 본래 랜덤 액세스를 지원하며 시간 복잡도가 O(1)이므로 빠른 랜덤 액세스라고 부릅니다. 연결 리스트는 특정 위치까지 순회해야 그 위치의 요소에 접근할 수 있고 시간 복잡도가 O(n)이므로 빠른 랜덤 액세스를 지원하지 않습니다. `ArrayList`가 `RandomAccess` 인터페이스를 구현했다는 것은 빠른 랜덤 액세스 기능이 있음을 나타냅니다. `RandomAccess` 인터페이스는 표식일 뿐이며, `ArrayList`가 `RandomAccess` 인터페이스를 구현해야만 빠른 랜덤 액세스 기능을 갖는다는 뜻은 아닙니다!

### ⭐️ ArrayList의 확장 메커니즘을 설명해 주세요

JDK 8의 기본 생성자를 예로 들어, 정수 1부터 11까지 차례로 추가해 보겠습니다. `size`는 이미 들어 있는 요소의 개수를 기록하고, 용량(capacity)은 내부 배열의 길이입니다.

![기본 생성자로 생성한 뒤 하나씩 추가하면 10번째 요소에서 배열이 가득 차고, 11번째 추가 시 먼저 참조 10개를 복사한 다음 새 요소를 쓰며 용량이 15로 늘어납니다](./images/arraylist-source-code/arraylist-size-capacity.svg)

10번째 요소를 추가하면 배열이 딱 가득 찹니다. 11번째 요소를 추가할 때 비로소 다음 확장이 일어나며, 새 요소를 쓰고 나면 빈 자리가 4개 남습니다.

필자의 이 글을 참고하세요: [ArrayList 확장 메커니즘 분석](./arraylist-source-code.md#arraylist-확장-메커니즘-분석).

### ⭐️ 컬렉션의 fail-fast와 fail-safe는 무엇인가요?

`fail-fast`(빠른 실패)와 `fail-safe`(안전한 실패)는 Java 컬렉션 프레임워크가 동시 수정 문제를 처리할 때 취하는 서로 전혀 다른 두 가지 설계 철학이자 오류 허용 전략입니다.

`fail-fast`에 대해서는 `medium`의 `fail-fast`와 `fail-safe`를 다룬 글의 설명을 인용합니다.

> Fail-fast systems are designed to immediately stop functioning upon encountering an unexpected condition. This immediate failure helps to catch errors early, making debugging more straightforward.

빠른 실패의 개념은 발생할 수 있는 예외에 대해 미리 장애를 알리고 실행을 멈추는 것입니다. 오류를 최대한 일찍 발견하고 중단함으로써 장애가 시스템 전반으로 연쇄 확산될 위험을 낮춥니다.

`java.util` 패키지의 대부분 컬렉션(`ArrayList`, `HashMap` 등)은 스레드 안전을 지원하지 않습니다. 동시 작업으로 인한 스레드 안전 위험을 미리 발견하기 위해, `modCount`를 유지하여 수정 횟수를 기록하고 반복 중에 예상 수정 횟수 `expectedModCount`와 `modCount`가 일치하는지 비교함으로써 동시 작업이 있었는지 판단하는 방식이 제안되었습니다. 이렇게 빠른 실패를 구현하여, 예외 상황에서 불필요하고 복잡한 코드가 실행되는 것을 피할 수 있습니다.

**ArrayList (fail-fast) 예시:**

```java
     // 스레드에 안전하지 않은 ArrayList 사용. fail-fast 컬렉션임
      List<Integer> list = new ArrayList<>();
      CountDownLatch latch = new CountDownLatch(2);

      for (int i = 0; i < 5; i++) {
          list.add(i);
      }
      System.out.println("Initial list: " + list);

      Thread t1 = new Thread(() -> {
          try {
              for (Integer i : list) {
                  System.out.println("Iterator Thread (t1) sees: " + i);
                  Thread.sleep(100);
              }
          } catch (ConcurrentModificationException e) {
              System.err.println("!!! Iterator Thread (t1) caught ConcurrentModificationException as expected.");
          } catch (InterruptedException e) {
              e.printStackTrace();
          } finally {
              latch.countDown();
          }
      });

      Thread t2 = new Thread(() -> {
          try {
              Thread.sleep(50);
              System.out.println("-> Modifier Thread (t2) is removing element 1...");
              list.remove(Integer.valueOf(1));
              System.out.println("-> Modifier Thread (t2) finished removal.");
          } catch (InterruptedException e) {
              e.printStackTrace();
          } finally {
              latch.countDown();
          }
      });

      t1.start();
      t2.start();
      latch.await();

      System.out.println("Final list state: " + list);
```

출력:

```
Initial list: [0, 1, 2, 3, 4]
Iterator Thread (t1) sees: 0
-> Modifier Thread (t2) is removing element 1...
-> Modifier Thread (t2) finished removal.
!!! Iterator Thread (t1) caught ConcurrentModificationException as expected.
Final list state: [0, 2, 3, 4]
```

스레드 t2가 리스트를 수정한 후, 스레드 t1의 다음 반복 연산에서 즉시 `ConcurrentModificationException`이 발생했습니다. ArrayList의 이터레이터는 `next()`를 호출할 때마다 `modCount`가 변경되었는지 확인하기 때문입니다. 이터레이터가 모르는 사이에 컬렉션이 수정된 것을 발견하면 즉시 “빠르게 실패”하여, 일관성 없는 데이터에서 계속 작업하다가 예측할 수 없는 결과가 생기는 것을 막습니다.

이에 대응하여 `for` 루프 내부의 이터레이터가 다음 요소를 가져올 때의 `next` 메서드도 소개합니다. 내부의 `checkForComodification`에 수정 횟수를 비교하는 로직이 있음을 확인할 수 있습니다.

```java
 public E next() {
 			//동시 수정이 있었는지 검사
            checkForComodification();
            //......
            //다음 요소 반환
            return (E) elementData[lastRet = i];
        }

final void checkForComodification() {
		//현재 수정 횟수(modCount)와 예상 수정 횟수(expectedModCount)가 일치하지 않으면 ConcurrentModificationException을 던짐
            if (modCount != expectedModCount)
                throw new ConcurrentModificationException();
        }

```

반면 `fail-safe`, 즉 안전한 실패는 예상치 못한 상황에서도 복구하여 계속 동작하는 것을 목표로 하며, 불확실하거나 불안정한 환경에 특히 적합합니다.

> Fail-safe systems take a different approach, aiming to recover and continue even in the face of unexpected conditions. This makes them particularly suited for uncertain or volatile environments.

이 개념은 동시성 컨테이너에 자주 쓰이며, 가장 대표적인 구현이 `CopyOnWriteArrayList`입니다. 쓰기 시 복사(Copy-On-Write) 방식으로, 수정 연산을 할 때 스냅샷을 복사해 만들고 이 스냅샷을 기반으로 추가나 삭제 연산을 마친 뒤 `CopyOnWriteArrayList` 내부 배열 참조를 새 배열 공간으로 향하게 합니다. 이렇게 하면 반복 중 동시 수정에 방해받아 생기는 동시성 안전 문제를 피할 수 있습니다. 물론 이 방식에도 단점이 있는데, 순회 연산을 할 때 실시간 결과를 얻을 수 없다는 것입니다.

![CopyOnWriteArrayList에 C를 추가할 때 새 배열을 복사해 게시하며, 기존 이터레이터는 A, B만 담긴 원래 배열을 계속 참조하고 이후에 생성된 이터레이터는 C를 읽을 수 있음](../../images/oss/github/javaguide/java/collection/cow-iterator-snapshots.svg)

이에 대응하여 `CopyOnWriteArrayList`가 `fail-safe`를 구현하는 핵심 코드도 소개합니다. `getArray`로 배열 참조를 가져온 뒤 `Arrays.copyOf`로 배열의 스냅샷을 만들고, 이 스냅샷을 기반으로 추가 연산을 완료한 다음 내부 `array` 변수가 가리키는 참조 주소를 바꿈으로써 쓰기 시 복사를 완성하는 것을 볼 수 있습니다.

```java
public boolean add(E e) {
        final ReentrantLock lock = this.lock;
        lock.lock();
        try {
        	//기존 배열 가져오기
            Object[] elements = getArray();
            int len = elements.length;
            //기존 배열을 바탕으로 메모리 스냅샷 복사
            Object[] newElements = Arrays.copyOf(elements, len + 1);
            //추가 연산 수행
            newElements[len] = e;
            //array가 새 배열을 가리키도록 설정
            setArray(newElements);
            return true;
        } finally {
            lock.unlock();
        }
    }
```

## Set

### Comparable과 Comparator의 차이점

`Comparable` 인터페이스와 `Comparator` 인터페이스는 모두 Java에서 정렬에 사용되는 인터페이스로, 구현 클래스 객체 간의 크기 비교와 정렬 등에서 중요한 역할을 합니다.

- `Comparable` 인터페이스는 실제로 `java.lang` 패키지에 속하며, 정렬에 사용하는 `compareTo(Object obj)` 메서드를 가지고 있습니다.
- `Comparator` 인터페이스는 실제로 `java.util` 패키지에 속하며, 정렬에 사용하는 `compare(Object obj1, Object obj2)` 메서드를 가지고 있습니다.

컬렉션에 사용자 정의 정렬을 적용해야 할 때는 보통 `compareTo()` 메서드나 `compare()` 메서드를 재정의합니다. 하나의 컬렉션에 두 가지 정렬 방식을 구현해야 할 때, 예를 들어 `song` 객체의 곡명과 가수명에 각각 다른 정렬 방법을 적용하려면 `compareTo()` 메서드를 재정의하고 직접 만든 `Comparator`를 사용하거나, 두 개의 `Comparator`로 곡명 정렬과 가수명 정렬을 구현할 수 있습니다. 두 번째 방법은 인자가 두 개인 `Collections.sort()`만 사용할 수 있다는 뜻입니다.

#### Comparator 사용자 정의 정렬

```java
ArrayList<Integer> arrayList = new ArrayList<Integer>();
arrayList.add(-1);
arrayList.add(3);
arrayList.add(3);
arrayList.add(-5);
arrayList.add(7);
arrayList.add(4);
arrayList.add(-9);
arrayList.add(-7);
System.out.println("원본 배열:");
System.out.println(arrayList);
// void reverse(List list)：뒤집기
Collections.reverse(arrayList);
System.out.println("Collections.reverse(arrayList):");
System.out.println(arrayList);

// void sort(List list), 자연 순서의 오름차순으로 정렬
Collections.sort(arrayList);
System.out.println("Collections.sort(arrayList):");
System.out.println(arrayList);
// 사용자 정의 정렬 사용법
Collections.sort(arrayList, new Comparator<Integer>() {
    @Override
    public int compare(Integer o1, Integer o2) {
        return o2.compareTo(o1);
    }
});
System.out.println("사용자 정의 정렬 후：");
System.out.println(arrayList);
```

Output:

```plain
원본 배열:
[-1, 3, 3, -5, 7, 4, -9, -7]
Collections.reverse(arrayList):
[-7, -9, 4, 7, -5, 3, 3, -1]
Collections.sort(arrayList):
[-9, -7, -5, -1, 3, 3, 4, 7]
사용자 정의 정렬 후：
[7, 4, 3, 3, -1, -5, -7, -9]
```

#### compareTo 메서드를 재정의하여 나이순으로 정렬

```java
// person 객체는 Comparable 인터페이스를 구현하지 않았으므로 반드시 구현해야 오류가 나지 않고 treemap의 데이터가 순서대로 정렬됩니다
// 앞의 예제의 String 클래스는 이미 Comparable 인터페이스를 기본 구현하고 있습니다. 자세한 내용은 String 클래스의 API 문서를 참고하세요. 그 밖에
// Integer 클래스 등도 이미 Comparable 인터페이스를 구현했으므로 따로 구현할 필요가 없습니다
public  class Person implements Comparable<Person> {
    private String name;
    private int age;

    public Person(String name, int age) {
        super();
        this.name = name;
        this.age = age;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getAge() {
        return age;
    }

    public void setAge(int age) {
        this.age = age;
    }

    /**
     * T compareTo 메서드를 재정의하여 나이순으로 정렬
     */
    @Override
    public int compareTo(Person o) {
        if (this.age > o.getAge()) {
            return 1;
        }
        if (this.age < o.getAge()) {
            return -1;
        }
        return 0;
    }
}

```

```java
    public static void main(String[] args) {
        TreeMap<Person, String> pdata = new TreeMap<Person, String>();
        pdata.put(new Person("장삼", 30), "zhangsan");
        pdata.put(new Person("이사", 20), "lisi");
        pdata.put(new Person("왕오", 10), "wangwu");
        pdata.put(new Person("소홍", 5), "xiaohong");
        // 모든 key를 순회하며 각 key의 나이와 이름 출력
        Set<Person> keys = pdata.keySet();
        for (Person key : keys) {
            System.out.println(key.getAge() + "-" + key.getName());

        }
    }
```

Output：

```plain
5-소홍
10-왕오
20-이사
30-장삼
```

### 무순서성과 중복 불가성의 의미는 무엇인가요

- 무순서성은 무작위성과 같지 않습니다. 무순서성이란 저장된 데이터가 내부 배열에 배열 인덱스 순서대로 추가되는 것이 아니라 데이터의 해시값에 의해 위치가 결정된다는 뜻입니다.
- 중복 불가성이란 추가하는 요소를 `equals()`로 판단했을 때 false를 반환한다는 뜻이며, 이를 위해서는 `equals()` 메서드와 `hashCode()` 메서드를 함께 재정의해야 합니다.

### HashSet, LinkedHashSet, TreeSet 세 가지의 공통점과 차이점 비교

- `HashSet`, `LinkedHashSet`, `TreeSet`은 모두 `Set` 인터페이스의 구현 클래스이고, 모두 요소의 유일성을 보장하며, 모두 스레드에 안전하지 않습니다.
- `HashSet`, `LinkedHashSet`, `TreeSet`의 주요 차이점은 내부 데이터 구조가 다르다는 것입니다. `HashSet`의 내부 데이터 구조는 해시 테이블(`HashMap` 기반 구현)입니다. `LinkedHashSet`의 내부 데이터 구조는 연결 리스트와 해시 테이블이며, 요소의 삽입 순서와 꺼내는 순서가 FIFO를 만족합니다. `TreeSet`의 내부 데이터 구조는 레드-블랙 트리이며, 요소가 정렬되어 있고 정렬 방식에는 자연 정렬과 사용자 정의 정렬이 있습니다.
- 내부 데이터 구조가 다르므로 세 클래스의 활용 시나리오도 다릅니다. `HashSet`은 요소의 삽입 및 꺼내는 순서를 보장할 필요가 없는 경우에, `LinkedHashSet`은 요소의 삽입 및 꺼내는 순서가 FIFO를 만족해야 하는 경우에, `TreeSet`은 요소에 대한 사용자 정의 정렬 규칙을 지원해야 하는 경우에 사용합니다.

## Queue

### Queue와 Deque의 차이점

`Queue`는 단방향 큐로, 한쪽 끝에서만 요소를 삽입하고 다른 쪽 끝에서 삭제할 수 있으며, 구현은 보통 **선입선출(FIFO)** 규칙을 따릅니다.

`Queue`는 `Collection`의 인터페이스를 확장한 것으로, **용량 문제로 연산이 실패했을 때의 처리 방식** 에 따라 두 종류의 메서드로 나뉩니다. 하나는 연산이 실패하면 예외를 던지고, 다른 하나는 특수한 값을 반환합니다.

| `Queue` 인터페이스 | 예외 던짐 | 특수 값 반환 |
| ------------------ | --------- | ------------ |
| 큐 끝에 삽입       | add(E e)  | offer(E e)   |
| 큐 앞에서 삭제     | remove()  | poll()       |
| 큐 앞 요소 조회    | element() | peek()       |

`Deque`는 양방향 큐로, 큐의 양쪽 끝에서 요소를 삽입하거나 삭제할 수 있습니다.

`Deque`는 `Queue`의 인터페이스를 확장하여 큐의 앞과 뒤에서 삽입 및 삭제하는 메서드를 추가했으며, 마찬가지로 실패 시 처리 방식에 따라 두 종류로 나뉩니다.

| `Deque` 인터페이스 | 예외 던짐     | 특수 값 반환    |
| ------------------ | ------------- | --------------- |
| 큐 앞에 삽입       | addFirst(E e) | offerFirst(E e) |
| 큐 끝에 삽입       | addLast(E e)  | offerLast(E e)  |
| 큐 앞에서 삭제     | removeFirst() | pollFirst()     |
| 큐 끝에서 삭제     | removeLast()  | pollLast()      |
| 큐 앞 요소 조회    | getFirst()    | peekFirst()     |
| 큐 끝 요소 조회    | getLast()     | peekLast()      |

사실 `Deque`는 `push()`와 `pop()` 같은 다른 메서드도 제공하며, 이를 이용해 스택을 흉내 낼 수 있습니다.

### ArrayDeque와 LinkedList의 차이점

`ArrayDeque`와 `LinkedList`는 모두 `Deque` 인터페이스를 구현했으며 둘 다 큐의 기능을 갖고 있습니다. 그렇다면 둘은 무엇이 다를까요?

- `ArrayDeque`는 가변 길이 배열과 두 개의 포인터로 구현되고, `LinkedList`는 연결 리스트로 구현됩니다.

- `ArrayDeque`는 `NULL` 데이터 저장을 지원하지 않지만 `LinkedList`는 지원합니다.

- `ArrayDeque`는 JDK1.6에서 도입되었고, `LinkedList`는 JDK1.2 때부터 이미 존재했습니다.

- `ArrayDeque`는 삽입할 때 확장 과정이 있을 수 있지만, 분할 상환(amortized)하면 삽입 연산은 여전히 O(1)입니다. `LinkedList`는 확장이 필요 없지만 데이터를 삽입할 때마다 새 힙 공간을 할당해야 하므로 분할 상환 성능이 상대적으로 더 느립니다.

성능 면에서 큐를 구현할 때는 `ArrayDeque`를 선택하는 것이 `LinkedList`보다 낫습니다. 또한 `ArrayDeque`는 스택을 구현하는 데에도 사용할 수 있습니다.

### PriorityQueue에 대해 설명해 주세요

`PriorityQueue`는 JDK1.5에서 도입되었으며, `Queue`와의 차이점은 요소가 큐에서 나오는 순서가 우선순위와 관련되어 있다는 것입니다. 즉 항상 우선순위가 가장 높은 요소가 먼저 나옵니다.

관련된 핵심 사항은 다음과 같습니다.

- `PriorityQueue`는 이진 힙 데이터 구조로 구현되었으며, 내부적으로 가변 길이 배열로 데이터를 저장합니다.
- `PriorityQueue`는 힙 요소의 상향 이동(sift-up)과 하향 이동(sift-down)을 통해 O(logn)의 시간 복잡도로 요소를 삽입하고 힙의 루트 요소를 삭제합니다.
- `PriorityQueue`는 스레드에 안전하지 않으며 `NULL` 저장을 지원하지 않습니다. `Comparator`가 제공되지 않으면 요소가 `Comparable`을 구현해야 하고, `Comparator`가 제공되면 요소들이 해당 비교기로 서로 비교될 수 있어야 합니다.
- `PriorityQueue`는 기본적으로 최소 힙이지만, 생성자 인자로 `Comparator`를 받아 요소 우선순위의 선후를 사용자 정의할 수 있습니다.

![최소 힙은 부모 노드가 자식 노드보다 크지 않을 것만 요구하며, 배열에서 인접한 요소가 반드시 정렬되어 있는 것은 아닙니다](./images/priorityqueue-source-code/priorityqueue-array-heap.svg)

`PriorityQueue`는 면접에서 알고리즘을 직접 구현하는 문제에 자주 등장하며, 대표적인 예제로 힙 정렬, K번째로 큰 수 구하기, 가중치 그래프 순회 등이 있으므로 능숙하게 사용할 줄 알아야 합니다.

힙과 Top K 알고리즘 템플릿을 먼저 보완하고 싶다면 [힙 상세 설명](../../cs-basics/data-structure/heap.md)과 [Top K 문제 면접 질문 정리](../../cs-basics/algorithms/top-k.md)를 참고하세요.

### BlockingQueue란 무엇인가요?

`BlockingQueue`(블로킹 큐)는 `Queue`를 상속한 인터페이스입니다. 삽입과 제거 연산에 대해 예외 던지기, 특수 값 반환, 계속 블로킹, 시간 제한 대기의 네 가지 처리 방식을 각각 제공합니다. 그중 `take()`는 큐가 비어 있을 때 블로킹할 수 있고, `put()`은 용량이 제한된 큐가 가득 찼을 때 블로킹할 수 있습니다.

```java
public interface BlockingQueue<E> extends Queue<E> {
  // ...
}
```

`BlockingQueue`는 생산자-소비자 모델에 자주 사용됩니다. 생산자 스레드는 큐에 데이터를 추가하고, 소비자 스레드는 큐에서 데이터를 꺼내 처리합니다.

![BlockingQueue](https://oss.javaguide.cn/github/javaguide/java/collection/blocking-queue.png)

### BlockingQueue의 구현 클래스에는 무엇이 있나요?

![BlockingQueue의 구현 클래스](https://oss.javaguide.cn/github/javaguide/java/collection/blocking-queue-hierarchy.png)

Java에서 자주 쓰는 블로킹 큐 구현 클래스는 다음과 같습니다.

1. `ArrayBlockingQueue`: 배열로 구현한 유계(bounded) 블로킹 큐입니다. 생성할 때 용량을 지정해야 하며, 공정/비공정 두 가지 락 접근 방식을 지원합니다.
2. `LinkedBlockingQueue`: 단방향 연결 리스트로 구현한 선택적 유계 블로킹 큐입니다. 생성할 때 용량을 지정할 수 있으며 지정하지 않으면 기본값은 `Integer.MAX_VALUE`입니다. `ArrayBlockingQueue`와 달리 비공정 락 접근 방식만 지원합니다.
3. `PriorityBlockingQueue`: 우선순위 정렬을 지원하는 무계(unbounded) 블로킹 큐입니다. 요소는 `Comparable` 인터페이스를 구현하거나 생성자에 `Comparator` 객체를 전달해야 하며, null 요소는 삽입할 수 없습니다.
4. `SynchronousQueue`: 동기 큐로, 요소를 저장하지 않는 블로킹 큐입니다. 각 삽입 연산은 대응하는 삭제 연산을 기다려야 하고, 반대로 삭제 연산도 삽입 연산을 기다려야 합니다. 따라서 `SynchronousQueue`는 보통 스레드 간에 데이터를 직접 전달하는 데 사용됩니다.
5. `DelayQueue`: 지연 큐로, 큐 안의 요소는 지정된 지연 시간이 지나야만 큐에서 나올 수 있습니다.
6. ……

일상적인 개발에서 이 큐들은 사실 많이 쓰이지 않으므로 알아만 두면 됩니다.

### ⭐️ ArrayBlockingQueue와 LinkedBlockingQueue는 어떻게 다른가요?

`ArrayBlockingQueue`와 `LinkedBlockingQueue`는 Java 동시성 패키지에서 자주 쓰이는 두 가지 블로킹 큐 구현이며, 둘 다 스레드에 안전합니다. 하지만 다음과 같은 차이점이 있습니다.

- 내부 구현: `ArrayBlockingQueue`는 배열 기반이고 `LinkedBlockingQueue`는 연결 리스트 기반입니다.
- 유계 여부: `ArrayBlockingQueue`는 유계 큐이며 생성할 때 용량을 지정해야 합니다. `LinkedBlockingQueue`는 생성할 때 용량을 지정하지 않을 수 있으며 기본값은 `Integer.MAX_VALUE`, 즉 무계입니다. 하지만 큐 크기를 지정하여 유계로 만들 수도 있습니다.
- 락 분리 여부: `ArrayBlockingQueue`의 락은 분리되어 있지 않아 생산과 소비가 같은 락을 사용합니다. `LinkedBlockingQueue`의 락은 분리되어 있어 생산에는 `putLock`, 소비에는 `takeLock`을 사용하므로 생산자와 소비자 스레드 사이의 락 경합을 방지할 수 있습니다.
- 메모리 사용: `ArrayBlockingQueue`는 배열 메모리를 미리 할당해야 하지만 `LinkedBlockingQueue`는 연결 리스트 노드 메모리를 동적으로 할당합니다. 즉 `ArrayBlockingQueue`는 생성 시점에 일정한 메모리 공간을 차지하며, 신청한 메모리가 실제 사용량보다 큰 경우가 많습니다. 반면 `LinkedBlockingQueue`는 요소가 늘어남에 따라 점차 메모리 공간을 차지합니다.

## 데이터 구조 추가 읽을거리

Java 컬렉션 면접에서는 내부 데이터 구조까지 파고드는 질문이 자주 나옵니다. 아래 글들을 함께 복습하길 권합니다.

- [선형 데이터 구조 상세 설명](../../cs-basics/data-structure/linear-data-structure.md): 배열, 연결 리스트, 스택, 큐와 `ArrayList`, `LinkedList`, `ArrayDeque`의 관계를 이해합니다.
- [해시 테이블 면접 질문 정리](../../cs-basics/data-structure/hash-table.md): 해시 충돌, 확장, `HashMap`의 근본 아이디어를 이해합니다.
- [레드-블랙 트리 상세 설명](../../cs-basics/data-structure/red-black-tree.md): `TreeMap`, `TreeSet` 및 `HashMap`이 연결 리스트를 트리화할 때 사용하는 레드-블랙 트리를 이해합니다.
- [힙 상세 설명](../../cs-basics/data-structure/heap.md): `PriorityQueue`의 내부 구조와 Top K 문제 유형을 이해합니다.
