---
title: ThreadLocal 상세 설명
description: ThreadLocal 심층 분석. ThreadLocal 스레드 로컬 변수의 원리, ThreadLocalMap 구현 메커니즘, 약한 참조와 메모리 누수 문제, 사용 시나리오와 모범 사례를 상세히 설명합니다.
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: ThreadLocal,스레드 로컬 변수,ThreadLocalMap,메모리 누수,약한 참조,ThreadLocal 원리,스레드 격리
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/threadlocal.md

> 이 글은 이즈화쑤안부쑤안랑만님이 기고한 글이며, 원문 주소는 [https://juejin.cn/post/6844904151567040519](https://juejin.cn/post/6844904151567040519)입니다.

### 들어가며

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/1.png)

`ThreadLocal`에 대해 많은 분이 처음 떠올리는 것은 "스레드의 변수 복사본, 스레드마다 격리" 정도로 아주 간단하다는 생각일 것입니다. 그렇다면 다음 질문들을 한번 생각해 보세요.

- `ThreadLocal`의 key는 **약한 참조**인데, `ThreadLocal.get()`을 할 때 **GC**가 발생한 뒤에는 key가 **null**이 될까요?
- `ThreadLocal` 안의 `ThreadLocalMap`의 **자료구조**는 무엇인가요?
- `ThreadLocalMap`의 **Hash 알고리즘**은 무엇인가요?
- `ThreadLocalMap`에서 **Hash 충돌**은 어떻게 해결하나요?
- `ThreadLocalMap`의 **확장 메커니즘**은 무엇인가요?
- `ThreadLocalMap`에서 **만료된 key를 정리하는 메커니즘**은 무엇인가요? **탐색식 정리**와 **휴리스틱 정리**의 흐름은 어떻게 되나요?
- `ThreadLocalMap.set()` 메서드의 구현 원리는 무엇인가요?
- `ThreadLocalMap.get()` 메서드의 구현 원리는 무엇인가요?
- 프로젝트에서 `ThreadLocal`을 어떻게 사용하고 있나요? 겪었던 함정은 무엇인가요?
- ……

위 질문들을 모두 확실히 알고 계신가요? 이 글에서는 이런 질문들을 중심으로 그림과 글로 `ThreadLocal`의 **구석구석**을 분석합니다.

### 목차

**참고:** 이 글의 소스 코드는 `JDK 1.8`을 기준으로 합니다.

### `ThreadLocal` 코드 데모

먼저 `ThreadLocal` 사용 예제를 살펴보겠습니다.

```java
public class ThreadLocalTest {
    private List<String> messages = Lists.newArrayList();

    public static final ThreadLocal<ThreadLocalTest> holder = ThreadLocal.withInitial(ThreadLocalTest::new);

    public static void add(String message) {
        holder.get().messages.add(message);
    }

    public static List<String> clear() {
        List<String> messages = holder.get().messages;
        holder.remove();

        System.out.println("size: " + holder.get().messages.size());
        return messages;
    }

    public static void main(String[] args) {
        ThreadLocalTest.add("이즈화쑤안부쑤안랑만");
        System.out.println(holder.get().messages);
        ThreadLocalTest.clear();
    }
}
```

출력 결과:

```java
[이즈화쑤안부쑤안랑만]
size: 0
```

`ThreadLocal` 객체는 스레드 로컬 변수를 제공하며, 각 스레드 `Thread`는 자신만의 **복사본 변수**를 가지므로 여러 스레드가 서로 간섭하지 않습니다.

### `ThreadLocal`의 자료구조

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/2.png)

`Thread` 클래스에는 `ThreadLocal.ThreadLocalMap` 타입의 인스턴스 변수 `threadLocals`가 있습니다. 즉 각 스레드는 자신만의 `ThreadLocalMap`을 가집니다.

`ThreadLocalMap`은 독립적으로 구현되어 있으며, 간단히 `key`는 `ThreadLocal`, `value`는 코드에서 넣은 값이라고 볼 수 있습니다(실제로 `key`는 `ThreadLocal` 자체가 아니라 그에 대한 **약한 참조**입니다).

각 스레드가 `ThreadLocal`에 값을 넣을 때마다 자신의 `ThreadLocalMap`에 저장하고, 읽을 때도 `ThreadLocal`을 참조로 삼아 자신의 `map`에서 해당 `key`를 찾습니다. 이렇게 **스레드 격리**를 구현합니다.

`ThreadLocalMap`은 `HashMap`과 구조가 조금 비슷하지만, `HashMap`은 **배열+연결 리스트**로 구현된 반면 `ThreadLocalMap`에는 **연결 리스트** 구조가 없습니다.

또 `Entry`에도 주목해야 합니다. `Entry`의 `key`는 `ThreadLocal<?> k`이며 `WeakReference`를 상속하는데, 이것이 흔히 말하는 약한 참조 타입입니다.

### GC 이후 key는 null이 될까?

앞서 던진 질문에 답해 보겠습니다. `ThreadLocal`의 `key`는 약한 참조인데, `ThreadLocal.get()`을 할 때 `GC`가 발생한 뒤 `key`는 `null`이 될까요?

이 문제를 명확히 하려면 `Java`의 **네 가지 참조 타입**을 알아야 합니다.

- **강한 참조(Strong Reference)**: 우리가 흔히 new로 만드는 객체가 강한 참조 타입입니다. 강한 참조가 존재하는 한 가비지 컬렉터는 참조되는 객체를 절대 회수하지 않으며, 메모리가 부족할 때도 마찬가지입니다.
- **소프트 참조(Soft Reference)**: SoftReference로 수식된 객체를 소프트 참조라고 하며, 소프트 참조가 가리키는 객체는 메모리가 곧 부족해질 때 회수됩니다.
- **약한 참조(Weak Reference)**: `WeakReference`로 참조된 객체에 더 이상 강한 참조나 소프트 참조가 없으면 약한 도달 가능(weakly reachable) 객체에 해당합니다. 가비지 컬렉터가 이런 객체를 처리하기로 결정하면 해당 약한 참조를 지웁니다. 특정 가비지 컬렉션이 모든 후보 객체를 즉시 처리한다고 보장하지는 않습니다.
- **팬텀 참조(Phantom Reference)**: 팬텀 참조는 가장 약한 참조로, Java에서는 PhantomReference로 정의합니다. 팬텀 참조의 유일한 용도는 객체가 곧 소멸한다는 알림을 큐로 받는 것입니다.

이어서 코드를 보겠습니다. 리플렉션을 사용해 `GC` 후 `ThreadLocal`의 데이터 상태를 확인해 봅니다. (아래 코드의 출처: <https://blog.csdn.net/thewindkee/article/details/103726942>, 로컬에서 실행해 GC 회수 상황을 시연한 것입니다.)

> `System.gc()`는 JVM에 가비지 컬렉션 실행을 제안할 뿐이므로, 아래 결과는 원리를 설명하는 데는 적합하지만 실행할 때마다 반드시 나타나는 동작이라고 볼 수는 없습니다.

```java
public class ThreadLocalDemo {

    public static void main(String[] args) throws NoSuchFieldException, IllegalAccessException, InterruptedException {
        Thread t = new Thread(()->test("abc",false));
        t.start();
        t.join();
        System.out.println("--gc 후--");
        Thread t2 = new Thread(() -> test("def", true));
        t2.start();
        t2.join();
    }

    private static void test(String s,boolean isGC)  {
        try {
            new ThreadLocal<>().set(s);
            if (isGC) {
                System.gc();
            }
            Thread t = Thread.currentThread();
            Class<? extends Thread> clz = t.getClass();
            Field field = clz.getDeclaredField("threadLocals");
            field.setAccessible(true);
            Object ThreadLocalMap = field.get(t);
            Class<?> tlmClass = ThreadLocalMap.getClass();
            Field tableField = tlmClass.getDeclaredField("table");
            tableField.setAccessible(true);
            Object[] arr = (Object[]) tableField.get(ThreadLocalMap);
            for (Object o : arr) {
                if (o != null) {
                    Class<?> entryClass = o.getClass();
                    Field valueField = entryClass.getDeclaredField("value");
                    Field referenceField = entryClass.getSuperclass().getSuperclass().getDeclaredField("referent");
                    valueField.setAccessible(true);
                    referenceField.setAccessible(true);
                    System.out.println(String.format("약한 참조 key:%s,값:%s", referenceField.get(o), valueField.get(o)));
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
```

결과는 다음과 같습니다.

```java
약한 참조 key:java.lang.ThreadLocal@433619b6,값:abc
약한 참조 key:java.lang.ThreadLocal@418a15e3,값:java.lang.ref.SoftReference@bf97a12
--gc 후--
약한 참조 key:null,값:def
```

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/3.png)

그림과 같이, 여기서 생성한 `ThreadLocal`은 어떤 값도 가리키지 않습니다. 즉 어떤 참조도 없습니다.

```java
new ThreadLocal<>().set(s);
```

이번 예제 실행에서는 가비지 컬렉터가 약한 참조만 남은 `ThreadLocal`을 처리했기 때문에 `referent=null`이 보입니다. 하지만 이는 JVM이 실제로 해당 가비지 컬렉션을 실행하고 완료했는지에 달려 있습니다. **코드를 조금 바꾸면** 다음과 같습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/4.png)

이 문제를 처음 볼 때 깊이 생각하지 않으면, **약한 참조**와 **가비지 컬렉션**이라는 말만 보고 당연히 `null`일 것이라고 생각하기 쉽습니다.

하지만 사실은 그렇지 않습니다. 문제에서 말하는 것은 `ThreadLocal.get()`을 수행하는 상황이므로 여전히 **강한 참조**가 존재한다는 뜻입니다. 따라서 `key`는 `null`이 아닙니다. 아래 그림처럼 `ThreadLocal`의 **강한 참조**는 여전히 존재합니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/5.png)

만약 **강한 참조**가 존재하지 않는다면 가비지 컬렉터는 약한 참조 안의 `key`를 지울 수 있습니다. 이때 `Entry`는 여전히 `value`를 강하게 참조하고 있으며, 이 만료된 항목이 `ThreadLocalMap`의 이후 작업으로 정리되거나, 소속 스레드가 종료되거나, Map 전체에 더 이상 도달할 수 없게 될 때까지 유지됩니다. 스레드 풀처럼 수명이 긴 스레드에서는 이렇게 남아 있는 시간이 매우 길어질 수 있어 메모리 누수 위험이 있습니다.

### `ThreadLocal.set()` 메서드 소스 상세 설명

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/6.png)

`ThreadLocal`의 `set` 메서드 원리는 위 그림과 같으며 아주 간단합니다. 주로 `ThreadLocalMap`이 존재하는지 판단한 뒤 `ThreadLocal`의 `set` 메서드로 데이터를 처리합니다.

코드는 다음과 같습니다.

```java
public void set(T value) {
    Thread t = Thread.currentThread();
    ThreadLocalMap map = getMap(t);
    if (map != null)
        map.set(this, value);
    else
        createMap(t, value);
}

void createMap(Thread t, T firstValue) {
    t.threadLocals = new ThreadLocalMap(this, firstValue);
}
```

핵심 로직은 대부분 `ThreadLocalMap`에 있습니다. 한 단계씩 따라가 보세요. 뒤에서 더 자세히 분석합니다.

### `ThreadLocalMap` Hash 알고리즘

`Map` 구조인 만큼 `ThreadLocalMap`도 해시 테이블 배열의 충돌 문제를 해결하기 위한 자체 `hash` 알고리즘을 구현해야 합니다.

```java
int i = key.threadLocalHashCode & (len-1);
```

`ThreadLocalMap`의 `hash` 알고리즘은 간단합니다. 여기서 `i`는 현재 key가 해시 테이블에서 대응하는 배열 인덱스 위치입니다.

여기서 가장 핵심은 `threadLocalHashCode` 값의 계산입니다. `ThreadLocal`에는 `HASH_INCREMENT = 0x61c88647`이라는 속성이 있습니다.

```java
public class ThreadLocal<T> {
    private final int threadLocalHashCode = nextHashCode();

    private static AtomicInteger nextHashCode = new AtomicInteger();

    private static final int HASH_INCREMENT = 0x61c88647;

    private static int nextHashCode() {
        return nextHashCode.getAndAdd(HASH_INCREMENT);
    }

    static class ThreadLocalMap {
        ThreadLocalMap(ThreadLocal<?> firstKey, Object firstValue) {
            table = new Entry[INITIAL_CAPACITY];
            int i = firstKey.threadLocalHashCode & (INITIAL_CAPACITY - 1);

            table[i] = new Entry(firstKey, firstValue);
            size = 1;
            setThreshold(INITIAL_CAPACITY);
        }
    }
}
```

`ThreadLocal` 객체를 하나 만들 때마다 `ThreadLocal.nextHashCode` 값은 `0x61c88647`씩 증가합니다.

이 상수는 피보나치 수가 아니라 황금비에서 유도한 32비트 해시 증분값입니다. 연달아 생성된 `ThreadLocal`이 이 증분값으로 해시 코드를 만들고, 길이가 2의 거듭제곱인 배열에서 하위 비트를 취하면 슬롯 분포가 비교적 고르게 됩니다.

직접 시도해 볼 수도 있습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/8.png)

생성된 해시 코드가 비교적 고르게 분포하는 것을 볼 수 있습니다. 관심 있는 분은 황금비 기반의 곱셈 해싱(multiplicative hashing)을 더 알아보세요.

### `ThreadLocalMap` Hash 충돌

> **참고:** 아래 모든 예시 그림에서 **초록색 블록**의 `Entry`는 **정상 데이터**를, **회색 블록**은 `Entry`의 `key` 값이 `null`이어서 **이미 가비지 컬렉션된** 것을 나타냅니다. **흰색 블록**은 `Entry`가 `null`임을 나타냅니다.

`ThreadLocalMap`은 `hash` 계산 인자로 **황금비 수**를 사용해 `Hash` 충돌 확률을 크게 낮추었지만, 그래도 충돌은 발생할 수 있습니다.

`HashMap`에서 충돌을 해결하는 방법은 배열 위에 **연결 리스트** 구조를 만들어 충돌한 데이터를 리스트에 매다는 것이며, 리스트 길이가 일정 수를 넘으면 **레드-블랙 트리**로 변환합니다.

하지만 `ThreadLocalMap`에는 연결 리스트 구조가 없으므로 `HashMap`의 충돌 해결 방식을 쓸 수 없습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/7.png)

위 그림처럼 `value=27`인 데이터를 삽입하면 `hash` 계산 후 슬롯 4에 들어가야 하지만, 슬롯 4에는 이미 `Entry` 데이터가 있습니다.

이때는 선형으로 뒤쪽을 탐색하여 `Entry`가 `null`인 슬롯을 찾을 때까지 탐색하고, 찾으면 현재 요소를 그 슬롯에 넣습니다. 물론 순회 과정에는 다른 경우도 있습니다. 예를 들어 `Entry`가 `null`이 아니면서 `key` 값이 같은 경우, `Entry`의 `key` 값이 `null`인 경우 등은 각각 다르게 처리되며, 뒤에서 하나씩 자세히 설명합니다.

그림에는 `Entry`의 `key`가 `null`인 데이터(**Entry=2의 회색 블록 데이터**)도 그려 두었습니다. `key` 값이 **약한 참조** 타입이기 때문에 이런 데이터가 존재할 수 있습니다. `set` 과정에서 `key`가 만료된 `Entry` 데이터를 만나면 실제로 한 차례 **탐색식 정리** 작업을 수행하며, 구체적인 방식은 뒤에서 설명합니다.

### `ThreadLocalMap.set()` 상세 설명

#### `ThreadLocalMap.set()` 원리 도해

`ThreadLocal`의 **hash 알고리즘**을 살펴봤으니, 이제 `set`이 어떻게 구현되는지 보겠습니다.

`ThreadLocalMap`에 데이터를 `set`하는 경우(데이터 **추가** 또는 **갱신**)는 여러 가지로 나뉘며, 경우별로 그림을 그려 설명하겠습니다.

**첫 번째 경우:** `hash` 계산으로 얻은 슬롯의 `Entry` 데이터가 비어 있는 경우:

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/9.png)

이때는 해당 슬롯에 데이터를 바로 넣으면 됩니다.

**두 번째 경우:** 슬롯 데이터가 비어 있지 않고, `key` 값이 현재 `ThreadLocal`이 `hash` 계산으로 얻은 `key` 값과 일치하는 경우:

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/10.png)

이때는 해당 슬롯의 데이터를 바로 갱신합니다.

**세 번째 경우:** 슬롯 데이터가 비어 있지 않고, 뒤로 순회하면서 `Entry`가 `null`인 슬롯을 찾기 전까지 `key`가 만료된 `Entry`를 만나지 않는 경우:

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/11.png)

해시 배열을 순회하며 선형으로 뒤쪽을 탐색해, `Entry`가 `null`인 슬롯을 찾으면 그 슬롯에 데이터를 넣습니다. 또는 뒤로 순회하다가 **key 값이 같은** 데이터를 만나면 바로 갱신하면 됩니다.

**네 번째 경우:** 슬롯 데이터가 비어 있지 않고, 뒤로 순회하면서 `Entry`가 `null`인 슬롯을 찾기 전에 `key`가 만료된 `Entry`를 만나는 경우입니다. 아래 그림에서는 뒤로 순회하다가 `index=7` 슬롯의 `Entry`가 `key=null`인 것을 만났습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/12.png)

해시 배열 인덱스 7 위치에 대응하는 `Entry` 데이터의 `key`가 `null`이라는 것은 이 데이터의 `key` 값이 이미 가비지 컬렉션되었다는 뜻입니다. 이때 `replaceStaleEntry()` 메서드가 실행되며, 이 메서드는 **만료된 데이터를 교체하는 로직**입니다. **index=7**을 시작점으로 순회하며 탐색식 데이터 정리 작업을 수행합니다.

탐색식 정리로 만료된 데이터를 스캔할 시작 위치를 초기화합니다: `slotToExpunge = staleSlot = 7`

현재 `staleSlot`에서 시작해 앞쪽으로 반복하며 다른 만료된 데이터를 찾고, 만료 데이터의 시작 스캔 인덱스 `slotToExpunge`를 갱신합니다. `for` 루프는 `Entry`가 `null`인 곳을 만날 때까지 반복합니다.

만료된 데이터를 찾았다면 `Entry=null`인 슬롯을 만날 때까지 계속 앞쪽으로 반복합니다. 아래 그림처럼 **slotToExpunge가 0으로 갱신**됩니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/13.png)

현재 노드(`index=7`)에서 앞쪽으로 반복하며 만료된 `Entry` 데이터가 있는지 검사하고, 있으면 `slotToExpunge` 값을 갱신합니다. `null`을 만나면 탐색을 종료합니다. 위 그림에서는 `slotToExpunge`가 0으로 갱신되었습니다.

위의 앞쪽 반복 작업은 탐색식 정리의 시작 인덱스 `slotToExpunge` 값을 갱신하기 위한 것입니다. 이 값은 뒤에서 설명하겠지만, 현재 만료된 슬롯 `staleSlot` 앞에 만료된 요소가 더 있는지 판단하는 데 사용됩니다.

이어서 `staleSlot` 위치(`index=7`)에서 뒤쪽으로 반복하며, **같은 key 값의 Entry 데이터를 찾은 경우**를 보겠습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/14.png)

현재 노드 `staleSlot`에서 뒤쪽으로 `key` 값이 같은 `Entry` 요소를 찾고, 찾으면 `Entry`의 값을 갱신한 뒤 `staleSlot` 요소와 위치를 교환합니다(`staleSlot` 위치는 만료된 요소). `Entry` 데이터를 갱신한 다음 만료된 `Entry`의 정리 작업을 시작하며, 아래 그림과 같습니다.

![](https://oss.javaguide.cn/java-guide-blog/view.png)뒤로 순회하는 동안 같은 key 값의 Entry 데이터를 찾지 못한 경우:

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/15.png)

현재 노드 `staleSlot`에서 뒤쪽으로 `key` 값이 같은 `Entry` 요소를 찾다가 `Entry`가 `null`이면 탐색을 멈춥니다. 위 그림에서 보듯 이때 `table`에는 `key` 값이 같은 `Entry`가 없습니다.

새로운 `Entry`를 만들어 `table[stableSlot]` 위치를 교체합니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/16.png)

교체가 끝난 뒤에도 만료된 요소의 정리 작업을 수행합니다. 정리 작업은 주로 `expungeStaleEntry()`와 `cleanSomeSlots()` 두 메서드로 이루어지며, 자세한 내용은 뒤에서 설명하니 계속 읽어 주세요.

#### `ThreadLocalMap.set()` 소스 상세 설명

위에서 그림으로 `set()` 구현 원리를 분석했으니 이미 꽤 명확해졌을 것입니다. 이어서 소스 코드를 보겠습니다.

`java.lang.ThreadLocal`.`ThreadLocalMap.set()`:

```java
private void set(ThreadLocal<?> key, Object value) {
    Entry[] tab = table;
    int len = tab.length;
    int i = key.threadLocalHashCode & (len-1);

    for (Entry e = tab[i];
         e != null;
         e = tab[i = nextIndex(i, len)]) {
        ThreadLocal<?> k = e.get();

        if (k == key) {
            e.value = value;
            return;
        }

        if (k == null) {
            replaceStaleEntry(key, value, i);
            return;
        }
    }

    tab[i] = new Entry(key, value);
    int sz = ++size;
    if (!cleanSomeSlots(i, sz) && sz >= threshold)
        rehash();
}
```

여기서는 `key`로 해시 테이블에서의 해당 위치를 계산한 뒤, 현재 `key`에 대응하는 버킷 위치에서 뒤쪽으로 탐색하며 사용할 수 있는 버킷을 찾습니다.

```java
Entry[] tab = table;
int len = tab.length;
int i = key.threadLocalHashCode & (len-1);
```

어떤 경우에 버킷을 사용할 수 있을까요?

1. `k = key`이면 교체 작업이므로 사용할 수 있습니다.
2. 만료된 버킷을 만나면 교체 로직을 실행하여 만료된 버킷을 차지합니다.
3. 탐색 중 버킷의 `Entry=null`인 경우를 만나면 바로 사용합니다.

이어서 `for` 루프를 돌며 뒤쪽으로 탐색합니다. 먼저 `nextIndex()`, `prevIndex()` 메서드 구현을 보겠습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/17.png)

```java
private static int nextIndex(int i, int len) {
    return ((i + 1 < len) ? i + 1 : 0);
}

private static int prevIndex(int i, int len) {
    return ((i - 1 >= 0) ? i - 1 : len - 1);
}
```

이어서 나머지 `for` 루프의 로직을 보겠습니다.

1. 현재 `key` 값에 대응하는 버킷의 `Entry` 데이터가 비어 있다면 해시 배열의 이 위치에는 데이터 충돌이 없다는 뜻이므로, `for` 루프를 빠져나와 해당 버킷에 바로 데이터를 `set`합니다.
2. `key` 값에 대응하는 버킷의 `Entry` 데이터가 비어 있지 않은 경우
   2.1 `k = key`이면 현재 `set` 작업이 교체 작업이라는 뜻이므로 교체 로직을 수행하고 바로 반환합니다.
   2.2 `key = null`이면 현재 버킷 위치의 `Entry`가 만료된 데이터라는 뜻이므로 `replaceStaleEntry()` 메서드(핵심 메서드)를 실행한 뒤 반환합니다.
3. `for` 루프가 끝나고 아래로 계속 진행된다면, 뒤쪽으로 반복하는 중에 `entry`가 `null`인 경우를 만났다는 뜻입니다.
   3.1 `Entry`가 `null`인 버킷에 새 `Entry` 객체를 생성합니다.
   3.2 `++size` 연산을 수행합니다.
4. `cleanSomeSlots()`를 호출해 한 차례 휴리스틱 정리 작업을 수행하여, 해시 배열에서 `Entry`의 `key`가 만료된 데이터를 정리합니다.
   4.1 정리 작업이 끝난 뒤에도 정리된 데이터가 하나도 없고 `size`가 임계값(배열 길이의 2/3)을 넘었다면 `rehash()` 작업을 수행합니다.
   4.2 `rehash()`에서는 먼저 한 차례 탐색식 정리로 만료된 `key`를 정리하고, 정리 후에도 **size >= threshold - threshold / 4**이면 실제 확장 로직을 실행합니다(확장 로직은 뒤에서 설명합니다).

이어서 `replaceStaleEntry()` 메서드를 중점적으로 보겠습니다. `replaceStaleEntry()` 메서드는 만료된 데이터를 교체하는 기능을 제공하며, 위의 **네 번째 경우** 원리 도해와 대응시켜 다시 복습해 보면 좋습니다. 구체적인 코드는 다음과 같습니다.

`java.lang.ThreadLocal.ThreadLocalMap.replaceStaleEntry()`:

```java
private void replaceStaleEntry(ThreadLocal<?> key, Object value,
                                       int staleSlot) {
    Entry[] tab = table;
    int len = tab.length;
    Entry e;

    int slotToExpunge = staleSlot;
    for (int i = prevIndex(staleSlot, len);
         (e = tab[i]) != null;
         i = prevIndex(i, len))

        if (e.get() == null)
            slotToExpunge = i;

    for (int i = nextIndex(staleSlot, len);
         (e = tab[i]) != null;
         i = nextIndex(i, len)) {

        ThreadLocal<?> k = e.get();

        if (k == key) {
            e.value = value;

            tab[i] = tab[staleSlot];
            tab[staleSlot] = e;

            if (slotToExpunge == staleSlot)
                slotToExpunge = i;
            cleanSomeSlots(expungeStaleEntry(slotToExpunge), len);
            return;
        }

        if (k == null && slotToExpunge == staleSlot)
            slotToExpunge = i;
    }

    tab[staleSlot].value = null;
    tab[staleSlot] = new Entry(key, value);

    if (slotToExpunge != staleSlot)
        cleanSomeSlots(expungeStaleEntry(slotToExpunge), len);
}
```

`slotToExpunge`는 탐색식 정리로 만료된 데이터를 정리하기 시작하는 인덱스를 나타내며, 기본값은 현재의 `staleSlot`입니다. 현재 `staleSlot`에서 시작해 앞쪽으로 반복하며 만료된 데이터를 찾고, `for` 루프는 `Entry`가 `null`인 곳을 만나야 끝납니다. 앞쪽에서 만료된 데이터를 찾았다면 탐색식 정리의 시작 인덱스를 i로 갱신합니다. 즉 `slotToExpunge=i`입니다.

```java
for (int i = prevIndex(staleSlot, len);
     (e = tab[i]) != null;
     i = prevIndex(i, len)){

    if (e.get() == null){
        slotToExpunge = i;
    }
}
```

이어서 `staleSlot`에서 뒤쪽으로 탐색하며, 역시 `Entry`가 `null`인 버킷을 만나면 끝납니다.
반복 중에 **k == key인 경우를 만나면** 교체 로직이라는 뜻이므로, 새 데이터로 교체하고 현재 `staleSlot` 위치와 교환합니다. `slotToExpunge == staleSlot`이라면 `replaceStaleEntry()`가 처음 앞쪽으로 만료 데이터를 찾을 때 만료된 `Entry`를 발견하지 못했고, 이어서 뒤쪽으로 탐색하는 동안에도 만료 데이터를 발견하지 못했다는 뜻이므로, 탐색식 정리의 시작 인덱스를 현재 루프의 index로 수정합니다. 즉 `slotToExpunge = i`입니다. 마지막으로 `cleanSomeSlots(expungeStaleEntry(slotToExpunge), len);`를 호출하여 휴리스틱 방식으로 만료 데이터를 정리합니다.

```java
if (k == key) {
    e.value = value;

    tab[i] = tab[staleSlot];
    tab[staleSlot] = e;

    if (slotToExpunge == staleSlot)
        slotToExpunge = i;

    cleanSomeSlots(expungeStaleEntry(slotToExpunge), len);
    return;
}
```

`cleanSomeSlots()`와 `expungeStaleEntry()` 메서드는 뒤에서 자세히 설명합니다. 이 두 메서드는 정리와 관련된 메서드로, 하나는 만료된 `key`와 관련된 `Entry`의 휴리스틱 정리(`Heuristically scan`)이고, 다른 하나는 만료된 `key`와 관련된 `Entry`의 탐색식 정리입니다.

**k != key이면** 아래로 계속 진행합니다. `k == null`은 현재 순회 중인 `Entry`가 만료된 데이터라는 뜻이고, `slotToExpunge == staleSlot`은 처음에 앞쪽으로 탐색했을 때 만료된 `Entry`를 찾지 못했다는 뜻입니다. 이 조건이 성립하면 `slotToExpunge`를 현재 위치로 갱신하는데, 전제는 앞쪽 노드를 스캔할 때 만료 데이터가 발견되지 않았다는 것입니다.

```java
if (k == null && slotToExpunge == staleSlot)
    slotToExpunge = i;
```

뒤로 반복하는 동안 `k == key`인 데이터를 찾지 못하고 `Entry`가 `null`인 곳을 만나면 현재 반복 작업을 끝냅니다. 이때는 추가 로직이라는 뜻이므로, 새 데이터를 `table[staleSlot]`에 대응하는 `slot`에 추가합니다.

```java
tab[staleSlot].value = null;
tab[staleSlot] = new Entry(key, value);
```

마지막으로 `staleSlot` 외에 다른 만료된 `slot` 데이터가 발견되었는지 판단하여, 발견되었다면 데이터 정리 로직을 시작해야 합니다.

```java
if (slotToExpunge != staleSlot)
    cleanSomeSlots(expungeStaleEntry(slotToExpunge), len);
```

### `ThreadLocalMap` 만료 key의 탐색식 정리 흐름

앞에서 `ThreadLocalMap`의 두 가지 만료 `key` 데이터 정리 방식인 **탐색식 정리**와 **휴리스틱 정리**를 언급했습니다.

먼저 탐색식 정리, 즉 `expungeStaleEntry` 메서드를 설명하겠습니다. 이 메서드는 해시 배열을 순회하며 시작 위치부터 뒤쪽으로 탐색해 만료된 데이터를 정리하고, 만료된 데이터의 `Entry`를 `null`로 설정합니다. 진행 중에 만료되지 않은 데이터를 만나면 이 데이터를 `rehash`하여 `table` 배열에서 위치를 다시 찾는데, 찾은 위치에 이미 데이터가 있으면 만료되지 않은 데이터를 그 위치에서 가장 가까운 `Entry=null` 버킷에 넣습니다. 이렇게 하면 `rehash`된 `Entry` 데이터가 올바른 버킷 위치에 더 가까워집니다. 동작 로직은 다음과 같습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/18.png)

위 그림에서 `set(27)`은 hash 계산 후 `index=4` 버킷에 들어가야 하지만, `index=4` 버킷에 이미 데이터가 있어서 뒤로 반복한 끝에 `index=7` 버킷에 들어갔습니다. 넣은 뒤 시간이 지나 `index=5`의 `Entry` 데이터의 `key`가 `null`이 되었습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/19.png)

다른 데이터가 `map`에 `set`되면 **탐색식 정리** 작업이 트리거됩니다.

위 그림처럼 **탐색식 정리**를 실행하면 `index=5`의 데이터가 정리됩니다. 계속 뒤로 반복하여 `index=7`의 요소에 이르면, `rehash` 후 이 요소의 올바른 `index`는 4인데 그 위치에 이미 데이터가 있음을 알게 됩니다. 그래서 뒤쪽에서 `index=4`에 가장 가까운 `Entry=null` 노드(방금 탐색식 정리로 지워진 `index=5`)를 찾고, `index=7`의 데이터를 `index=5`로 옮깁니다. 이제 버킷 위치가 올바른 위치 `index=4`에 더 가까워졌습니다.

한 차례 탐색식 정리를 거치면 `key`가 만료된 데이터는 정리되고, 만료되지 않은 데이터는 `rehash`로 재배치된 뒤 이론적으로 `i= key.hashCode & (tab.len - 1)` 위치에 더 가까운 버킷에 놓입니다. 이런 최적화는 해시 테이블 전체의 조회 성능을 높여 줍니다.

이어서 `expungeStaleEntry()`의 구체적인 흐름을 보겠습니다. 역시 원리 도해를 먼저 보고 소스를 설명하는 방식으로 한 단계씩 정리해 보겠습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/20.png)

`expungeStaleEntry(3)`으로 이 메서드를 호출한다고 가정합니다. 위 그림에서 `ThreadLocalMap`의 `table` 데이터 상태를 볼 수 있으며, 이어서 정리 작업을 수행합니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/21.png)

첫 번째 단계는 현재 `staleSlot` 위치의 데이터를 비우는 것으로, `index=3` 위치의 `Entry`가 `null`이 됩니다. 이어서 뒤쪽으로 탐색합니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/22.png)

두 번째 단계를 실행하면 index=4의 요소가 index=3 슬롯으로 옮겨집니다.

계속 뒤로 반복하며 검사합니다. 정상 데이터를 만나면 이 데이터의 위치가 어긋났는지 계산하고, 어긋났다면 `slot` 위치를 다시 계산합니다. 목적은 정상 데이터가 가능한 한 올바른 위치나 올바른 위치에 더 가까운 곳에 저장되도록 하는 것입니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/23.png)

뒤로 반복하는 중에 빈 슬롯을 만나면 탐색을 종료하며, 이렇게 한 차례의 탐색식 정리 작업이 끝납니다. 이어서 구체적인 **구현 소스 코드**를 보겠습니다.

```java
private int expungeStaleEntry(int staleSlot) {
    Entry[] tab = table;
    int len = tab.length;

    tab[staleSlot].value = null;
    tab[staleSlot] = null;
    size--;

    Entry e;
    int i;
    for (i = nextIndex(staleSlot, len);
         (e = tab[i]) != null;
         i = nextIndex(i, len)) {
        ThreadLocal<?> k = e.get();
        if (k == null) {
            e.value = null;
            tab[i] = null;
            size--;
        } else {
            int h = k.threadLocalHashCode & (len - 1);
            if (h != i) {
                tab[i] = null;

                while (tab[h] != null)
                    h = nextIndex(h, len);
                tab[h] = e;
            }
        }
    }
    return i;
}
```

여기서도 `staleSlot=3`을 예로 들어 설명합니다. 먼저 `tab[staleSlot]` 슬롯의 데이터를 비우고 `size--`를 설정합니다.
이어서 `staleSlot` 위치에서 뒤쪽으로 반복하며, `k==null`인 만료 데이터를 만나면 마찬가지로 그 슬롯의 데이터를 비우고 `size--`합니다.

```java
ThreadLocal<?> k = e.get();

if (k == null) {
    e.value = null;
    tab[i] = null;
    size--;
}
```

`key`가 만료되지 않았다면 현재 `key`의 인덱스 위치를 다시 계산해서 그것이 현재 슬롯 인덱스와 같은지 확인합니다. 같지 않다면 `hash` 충돌이 발생했다는 뜻이므로, 이때는 새로 계산한 올바른 슬롯 위치에서 뒤쪽으로 반복하며 `entry`를 저장할 수 있는 가장 가까운 위치를 찾습니다.

```java
int h = k.threadLocalHashCode & (len - 1);
if (h != i) {
    tab[i] = null;

    while (tab[h] != null)
        h = nextIndex(h, len);

    tab[h] = e;
}
```

여기서는 정상적으로 `Hash` 충돌이 발생한 데이터를 처리합니다. 반복을 거치면 `Hash` 충돌이 있었던 데이터의 `Entry` 위치가 올바른 위치에 더 가까워지므로 조회할 때 효율이 더 높아집니다.

### `ThreadLocalMap` 확장 메커니즘

`ThreadLocalMap.set()` 메서드의 끝에서, 휴리스틱 정리 작업을 실행한 뒤에도 정리된 데이터가 하나도 없고 현재 해시 배열의 `Entry` 개수가 리스트의 확장 임계값 `(len*2/3)`에 도달했다면 `rehash()` 로직을 실행합니다.

```java
if (!cleanSomeSlots(i, sz) && sz >= threshold)
    rehash();
```

이어서 `rehash()`의 구체적인 구현을 보겠습니다.

```java
private void rehash() {
    expungeStaleEntries();

    if (size >= threshold - threshold / 4)
        resize();
}

private void expungeStaleEntries() {
    Entry[] tab = table;
    int len = tab.length;
    for (int j = 0; j < len; j++) {
        Entry e = tab[j];
        if (e != null && e.get() == null)
            expungeStaleEntry(j);
    }
}
```

여기서는 먼저 탐색식 정리 작업을 수행하며, `table`의 시작 위치부터 뒤쪽으로 정리합니다. 정리의 상세 흐름은 위에서 분석했습니다. 정리가 끝나면 `table`에서 `key`가 `null`인 일부 `Entry` 데이터가 정리되었을 수 있으므로, `size >= threshold - threshold / 4`, 즉 `size >= threshold * 3/4`인지 판단하여 확장 여부를 결정합니다.

앞에서 `rehash()`를 수행하는 임계값은 `size >= threshold`였다는 것을 기억하시죠? 그래서 면접관이 `ThreadLocalMap` 확장 메커니즘을 물어볼 때는 반드시 이 두 단계를 명확히 설명해야 합니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/24.png)

이어서 구체적인 `resize()` 메서드를 보겠습니다. 시연하기 쉽도록 `oldTab.len=8`을 예로 들겠습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/25.png)

확장 후 `tab`의 크기는 `oldLen * 2`입니다. 이후 기존 해시 테이블을 순회하며 `hash` 위치를 다시 계산해 새 `tab` 배열에 넣고, `hash` 충돌이 발생하면 뒤쪽에서 가장 가까운 `entry`가 `null`인 슬롯을 찾습니다. 순회가 끝나면 `oldTab`의 모든 `entry` 데이터가 새 `tab`에 들어가게 됩니다. 이어서 `tab`의 다음 확장 **임계값**을 다시 계산하며, 구체적인 코드는 다음과 같습니다.

```java
private void resize() {
    Entry[] oldTab = table;
    int oldLen = oldTab.length;
    int newLen = oldLen * 2;
    Entry[] newTab = new Entry[newLen];
    int count = 0;

    for (int j = 0; j < oldLen; ++j) {
        Entry e = oldTab[j];
        if (e != null) {
            ThreadLocal<?> k = e.get();
            if (k == null) {
                e.value = null;
            } else {
                int h = k.threadLocalHashCode & (newLen - 1);
                while (newTab[h] != null)
                    h = nextIndex(h, newLen);
                newTab[h] = e;
                count++;
            }
        }
    }

    setThreshold(newLen);
    size = count;
    table = newTab;
}
```

### `ThreadLocalMap.get()` 상세 설명

위에서 `set()` 메서드의 소스 코드를 모두 살펴봤습니다. 여기에는 데이터 `set`, 데이터 정리, 데이터 버킷 위치 최적화 등의 작업이 포함되어 있었습니다. 이어서 `get()` 작업의 원리를 보겠습니다.

#### `ThreadLocalMap.get()` 도해

**첫 번째 경우:** 찾는 `key` 값으로 해시 테이블의 `slot` 위치를 계산했을 때 그 `slot` 위치의 `Entry.key`가 찾는 `key`와 일치하면 바로 반환합니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/26.png)

**두 번째 경우:** `slot` 위치의 `Entry.key`가 찾으려는 `key`와 일치하지 않는 경우:

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/27.png)

`get(ThreadLocal1)`을 예로 들겠습니다. `hash` 계산 후 올바른 `slot` 위치는 4여야 하지만, `index=4` 슬롯에는 이미 데이터가 있고 `key` 값이 `ThreadLocal1`과 같지 않으므로 계속 뒤로 반복하며 찾아야 합니다.

`index=5`의 데이터까지 반복했을 때 `Entry.key=null`이므로 탐색식 데이터 회수 작업이 한 번 트리거되어 `expungeStaleEntry()` 메서드가 실행됩니다. 실행이 끝나면 `index 5,8`의 데이터는 회수되고 `index 6,7`의 데이터는 앞으로 이동합니다. `index 6,7`이 앞으로 이동한 뒤 `index=5`부터 계속 뒤로 반복하면 `index=6`에서 `key` 값이 같은 `Entry` 데이터를 찾게 되며, 아래 그림과 같습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/28.png)

#### `ThreadLocalMap.get()` 소스 상세 설명

`java.lang.ThreadLocal.ThreadLocalMap.getEntry()`:

```java
private Entry getEntry(ThreadLocal<?> key) {
    int i = key.threadLocalHashCode & (table.length - 1);
    Entry e = table[i];
    if (e != null && e.get() == key)
        return e;
    else
        return getEntryAfterMiss(key, i, e);
}

private Entry getEntryAfterMiss(ThreadLocal<?> key, int i, Entry e) {
    Entry[] tab = table;
    int len = tab.length;

    while (e != null) {
        ThreadLocal<?> k = e.get();
        if (k == key)
            return e;
        if (k == null)
            expungeStaleEntry(i);
        else
            i = nextIndex(i, len);
        e = tab[i];
    }
    return null;
}
```

### `ThreadLocalMap` 만료 key의 휴리스틱 정리 흐름

위에서 `ThreadLocalMap`의 만료 key 정리 방식 두 가지를 여러 번 언급했습니다. **탐색식 정리(expungeStaleEntry())** 와 **휴리스틱 정리(cleanSomeSlots())** 입니다.

탐색식 정리는 현재 `Entry`부터 뒤쪽으로 정리하다가 값이 `null`인 곳을 만나면 정리를 끝내는 **선형 탐색 정리**입니다.

반면 휴리스틱 정리를 작성자는 다음과 같이 정의했습니다. **Heuristically scan some cells looking for stale entries**.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/29.png)

구체적인 코드는 다음과 같습니다.

```java
private boolean cleanSomeSlots(int i, int n) {
    boolean removed = false;
    Entry[] tab = table;
    int len = tab.length;
    do {
        i = nextIndex(i, len);
        Entry e = tab[i];
        if (e != null && e.get() == null) {
            n = len;
            removed = true;
            i = expungeStaleEntry(i);
        }
    } while ( (n >>>= 1) != 0);
    return removed;
}
```

### `InheritableThreadLocal`

`ThreadLocal`을 사용할 때, 비동기 시나리오에서는 부모 스레드에서 만든 스레드 복사본 데이터를 자식 스레드와 공유할 수 없습니다.

이 문제를 해결하기 위해 JDK에는 `InheritableThreadLocal` 클래스도 있습니다. 예제를 보겠습니다.

```java
public class InheritableThreadLocalDemo {
    public static void main(String[] args) {
        ThreadLocal<String> ThreadLocal = new ThreadLocal<>();
        ThreadLocal<String> inheritableThreadLocal = new InheritableThreadLocal<>();
        ThreadLocal.set("부모 데이터:threadLocal");
        inheritableThreadLocal.set("부모 데이터:inheritableThreadLocal");

        new Thread(new Runnable() {
            @Override
            public void run() {
                System.out.println("자식 스레드가 가져온 부모 ThreadLocal 데이터:" + ThreadLocal.get());
                System.out.println("자식 스레드가 가져온 부모 inheritableThreadLocal 데이터:" + inheritableThreadLocal.get());
            }
        }).start();
    }
}
```

출력 결과:

```java
자식 스레드가 가져온 부모 ThreadLocal 데이터:null
자식 스레드가 가져온 부모 inheritableThreadLocal 데이터:부모 데이터:inheritableThreadLocal
```

구현 원리는 이렇습니다. 자식 스레드는 부모 스레드에서 `new Thread()` 메서드를 호출해 생성되며, `Thread#init` 메서드가 `Thread`의 생성자에서 호출됩니다. `init` 메서드에서 부모 스레드의 데이터를 자식 스레드로 복사합니다.

```java
private void init(ThreadGroup g, Runnable target, String name,
                      long stackSize, AccessControlContext acc,
                      boolean inheritThreadLocals) {
    if (name == null) {
        throw new NullPointerException("name cannot be null");
    }

    if (inheritThreadLocals && parent.inheritableThreadLocals != null)
        this.inheritableThreadLocals =
            ThreadLocal.createInheritedMap(parent.inheritableThreadLocals);
    this.stackSize = stackSize;
    tid = nextThreadID();
}
```

하지만 `InheritableThreadLocal`에도 여전히 결함이 있습니다. 보통 비동기 처리를 할 때는 스레드 풀을 사용하는데, `InheritableThreadLocal`은 `new Thread` 안의 `init()` 메서드에서 값을 할당하는 반면 스레드 풀은 스레드를 재사용하는 로직이므로 여기서 문제가 생깁니다.

물론 문제가 있으면 해결책도 있습니다. 알리바바가 오픈소스로 공개한 `TransmittableThreadLocal` 컴포넌트로 이 문제를 해결할 수 있으며, 여기서는 더 확장하지 않겠습니다. 관심 있는 분은 직접 자료를 찾아보세요.

### `ThreadLocal` 프로젝트 활용 실전

#### `ThreadLocal` 사용 시나리오

현재 우리 프로젝트에서는 로그 기록에 `ELK+Logstash`를 사용하고, 마지막에 `Kibana`에서 표시와 검색을 합니다.

요즘은 분산 시스템이 통합적으로 대외 서비스를 제공하며, 프로젝트 간 호출 관계는 `traceId`로 연결할 수 있습니다. 그런데 서로 다른 프로젝트 사이에서 `traceId`는 어떻게 전달할까요?

여기서는 `org.slf4j.MDC`를 사용해 이 기능을 구현합니다. 내부적으로는 `ThreadLocal`로 구현되어 있으며, 구체적인 구현은 다음과 같습니다.

프런트엔드가 **서비스 A**로 요청을 보내면 **서비스 A**는 `UUID` 같은 `traceId` 문자열을 생성하여 현재 스레드의 `ThreadLocal`에 넣고, **서비스 B**를 호출할 때 `traceId`를 요청의 `Header`에 씁니다. **서비스 B**는 요청을 받을 때 먼저 요청 `Header`에 `traceId`가 있는지 확인하고, 있으면 자신의 스레드 `ThreadLocal`에 씁니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/30.png)

그림의 `requestId`가 바로 각 시스템의 호출 체인을 연결하는 `traceId`입니다. 시스템 간에 서로 호출할 때 이 `requestId`로 해당 체인을 찾을 수 있습니다. 이 밖에도 다음과 같은 시나리오들이 있습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/images/thread-local/31.png)

이런 시나리오에 대해서는 모두 그에 맞는 해결책이 있으며, 아래와 같습니다.

#### Feign 원격 호출 해결 방안

**서비스가 요청을 보낼 때:**

```java
@Component
@Slf4j
public class FeignInvokeInterceptor implements RequestInterceptor {

    @Override
    public void apply(RequestTemplate template) {
        String requestId = MDC.get("requestId");
        if (StringUtils.isNotBlank(requestId)) {
            template.header("requestId", requestId);
        }
    }
}
```

**서비스가 요청을 받을 때:**

```java
@Slf4j
@Component
public class LogInterceptor extends HandlerInterceptorAdapter {

    @Override
    public void afterCompletion(HttpServletRequest arg0, HttpServletResponse arg1, Object arg2, Exception arg3) {
        MDC.remove("requestId");
    }

    @Override
    public void postHandle(HttpServletRequest arg0, HttpServletResponse arg1, Object arg2, ModelAndView arg3) {
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {

        String requestId = request.getHeader(BaseConstant.REQUEST_ID_KEY);
        if (StringUtils.isBlank(requestId)) {
            requestId = UUID.randomUUID().toString().replace("-", "");
        }
        MDC.put("requestId", requestId);
        return true;
    }
}
```

#### 스레드 풀 비동기 호출에서 requestId 전달

`MDC`는 `ThreadLocal` 기반으로 구현되어 있어서 비동기 과정에서는 자식 스레드가 부모 스레드의 `ThreadLocal`에 저장된 데이터를 가져올 방법이 없습니다. 그래서 여기서는 스레드 풀 실행기를 직접 정의하고 그 안의 `run()` 메서드를 수정할 수 있습니다.

```java
public class MyThreadPoolTaskExecutor extends ThreadPoolTaskExecutor {

    @Override
    public void execute(Runnable runnable) {
        Map<String, String> context = MDC.getCopyOfContextMap();
        super.execute(() -> run(runnable, context));
    }

    @Override
    private void run(Runnable runnable, Map<String, String> context) {
        if (context != null) {
            MDC.setContextMap(context);
        }
        try {
            runnable.run();
        } finally {
            MDC.remove();
        }
    }
}
```

#### MQ로 서드파티 시스템에 메시지 보내기

MQ로 보내는 메시지 본문에 `requestId` 속성을 직접 정의해 두면, 수신 측에서 메시지를 소비한 뒤 `requestId`를 직접 파싱해 사용하면 됩니다.
