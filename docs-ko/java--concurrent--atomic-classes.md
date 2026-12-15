---
title: Atomic 원자 클래스 정리
description: "Java 원자 클래스 상세 해설: JUC 패키지 Atomic 원자 클래스 체계, AtomicInteger/AtomicLong/AtomicReference 등 자주 쓰는 클래스, CAS 기반 스레드 안전 구현, 사용 시나리오와 성능상 이점을 종합적으로 정리합니다."
category: Java
tag:
  - Java 동시성
head:
  - - meta
    - name: keywords
      content: Atomic 원자 클래스,AtomicInteger,AtomicLong,AtomicReference,CAS 원자 연산,JUC 동시성 패키지,원자 클래스 사용법
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/concurrent/atomic-classes.md

## Atomic 원자 클래스 소개

`Atomic`은 한국어로 "원자"를 뜻합니다. 화학에서 원자는 물질을 구성하는 가장 작은 단위로, 화학 반응에서 더 이상 쪼개지지 않습니다. 프로그래밍에서 `Atomic`은 어떤 연산이 원자성을 가진다는 뜻으로, 그 연산이 쪼갤 수 없고 중단될 수 없다는 의미입니다. 여러 스레드가 동시에 실행하더라도 해당 연산은 전부 완료되거나 아예 실행되지 않으며, 다른 스레드가 일부만 완료된 상태를 볼 수 없습니다.

원자 클래스는 간단히 말해 원자성 연산 특성을 가진 클래스입니다.

`java.util.concurrent.atomic` 패키지의 `Atomic` 원자 클래스는 단일 변수를 스레드 안전하게 다루는 방법을 제공합니다.

`Atomic` 클래스는 CAS(Compare-And-Swap, 비교 후 교환) 낙관적 락에 의존해 메서드의 원자성을 보장하며, `synchronized` 블록이나 `ReentrantLock` 같은 전통적인 락 메커니즘을 사용하지 않아도 됩니다.

이 글에서는 Atomic 원자 클래스의 개념만 소개합니다. 구체적인 구현 원리는 필자가 쓴 [CAS 상세 설명](java--concurrent--cas.md)을 참고하세요.

![JUC 원자 클래스 개요](https://oss.javaguide.cn/github/javaguide/java/JUC%E5%8E%9F%E5%AD%90%E7%B1%BB%E6%A6%82%E8%A7%88.png)

조작하는 데이터 타입에 따라 JUC 패키지의 원자 클래스는 4가지로 나눌 수 있습니다.

**1. 기본 타입**

원자적인 방식으로 기본 타입을 갱신합니다.

- `AtomicInteger`: 정수형 원자 클래스
- `AtomicLong`: long형 원자 클래스
- `AtomicBoolean`: 불리언형 원자 클래스

**2. 배열 타입**

원자적인 방식으로 배열의 특정 요소를 갱신합니다.

- `AtomicIntegerArray`: 정수 배열 원자 클래스
- `AtomicLongArray`: long 배열 원자 클래스
- `AtomicReferenceArray`: 참조 타입 배열 원자 클래스

**3. 참조 타입**

- `AtomicReference`: 참조 타입 원자 클래스
- `AtomicMarkableReference`: 마크가 있는 참조 타입을 원자적으로 갱신합니다. 이 클래스는 boolean 마크를 참조와 연결하여, 비즈니스 규칙으로 정해진 두 상태 사이의 변화를 감지할 수 있습니다. 다만 1비트 마크로는 임의 횟수의 버전 변화를 기록할 수 없습니다.
- `AtomicStampedReference`: 버전 번호가 있는 참조 타입을 원자적으로 갱신합니다. 이 클래스는 정수 값을 참조와 연결하여 데이터와 데이터의 버전 번호를 함께 원자적으로 갱신할 수 있으며, CAS로 원자적 갱신을 할 때 발생할 수 있는 ABA 문제를 해결할 수 있습니다.

이에 비해 `AtomicStampedReference`는 정수 버전 번호를 사용하므로, 두 번 읽는 사이에 참조가 여러 번 바뀌었는지 감지하는 데 더 적합합니다.

**4. 객체 속성 수정 타입**

- `AtomicIntegerFieldUpdater`: 정수형 필드를 원자적으로 갱신하는 업데이터
- `AtomicLongFieldUpdater`: long형 필드를 원자적으로 갱신하는 업데이터
- `AtomicReferenceFieldUpdater`: 참조 타입 필드를 원자적으로 갱신하는 업데이터

## 기본 타입 원자 클래스

원자적인 방식으로 기본 타입을 갱신합니다.

- `AtomicInteger`: 정수형 원자 클래스
- `AtomicLong`: long형 원자 클래스
- `AtomicBoolean`: 불리언형 원자 클래스

위 세 클래스가 제공하는 메서드는 거의 같으므로, 여기서는 `AtomicInteger`를 예로 들어 설명합니다.

**`AtomicInteger` 클래스의 주요 메서드**:

```java
public final int get() //현재 값을 가져옵니다
public final int getAndSet(int newValue)//현재 값을 가져오고 새 값을 설정합니다
public final int getAndIncrement()//현재 값을 가져오고 1 증가시킵니다
public final int getAndDecrement() //현재 값을 가져오고 1 감소시킵니다
public final int getAndAdd(int delta) //현재 값을 가져오고 지정한 값을 더합니다
boolean compareAndSet(int expect, int update) //입력한 값이 기대값과 같으면 원자적으로 이 값을 입력값(update)으로 설정합니다
public final void lazySet(int newValue)//최종적으로 newValue로 설정합니다. lazySet은 set 메서드보다 약한 의미론을 제공하며, 이후 잠시 동안 다른 스레드가 여전히 이전 값을 읽을 수 있지만 더 효율적일 수 있습니다.
```

**`AtomicInteger` 클래스 사용 예제** :

```java
// AtomicInteger 객체를 초기화합니다. 초기값은 0입니다
AtomicInteger atomicInt = new AtomicInteger(0);

// getAndSet 메서드로 현재 값을 가져오고 새 값을 3으로 설정합니다
int tempValue = atomicInt.getAndSet(3);
System.out.println("tempValue: " + tempValue + "; atomicInt: " + atomicInt);

// getAndIncrement 메서드로 현재 값을 가져오고 1 증가시킵니다
tempValue = atomicInt.getAndIncrement();
System.out.println("tempValue: " + tempValue + "; atomicInt: " + atomicInt);

// getAndAdd 메서드로 현재 값을 가져오고 지정한 값 5를 더합니다
tempValue = atomicInt.getAndAdd(5);
System.out.println("tempValue: " + tempValue + "; atomicInt: " + atomicInt);

// compareAndSet 메서드로 원자적 조건부 갱신을 수행합니다. 기대값은 9, 갱신값은 10입니다
boolean updateSuccess = atomicInt.compareAndSet(9, 10);
System.out.println("Update Success: " + updateSuccess + "; atomicInt: " + atomicInt);

// 현재 값을 가져옵니다
int currentValue = atomicInt.get();
System.out.println("Current value: " + currentValue);

// lazySet 메서드로 새 값을 15로 설정합니다
atomicInt.lazySet(15);
System.out.println("After lazySet, atomicInt: " + atomicInt);
```

출력:

```java
tempValue: 0; atomicInt: 3
tempValue: 3; atomicInt: 4
tempValue: 4; atomicInt: 9
Update Success: true; atomicInt: 10
Current value: 10
After lazySet, atomicInt: 15
```

## 배열 타입 원자 클래스

원자적인 방식으로 배열의 특정 요소를 갱신합니다.

- `AtomicIntegerArray`: 정수 배열 원자 클래스
- `AtomicLongArray`: long 배열 원자 클래스
- `AtomicReferenceArray`: 참조 타입 배열 원자 클래스

위 세 클래스가 제공하는 메서드는 거의 같으므로, 여기서는 `AtomicIntegerArray`를 예로 들어 설명합니다.

**`AtomicIntegerArray` 클래스의 주요 메서드**:

```java
public final int get(int i) //index=i 위치 요소의 값을 가져옵니다
public final int getAndSet(int i, int newValue)//index=i 위치의 현재 값을 반환하고 새 값 newValue로 설정합니다
public final int getAndIncrement(int i)//index=i 위치 요소의 값을 가져오고 해당 위치의 요소를 1 증가시킵니다
public final int getAndDecrement(int i) //index=i 위치 요소의 값을 가져오고 해당 위치의 요소를 1 감소시킵니다
public final int getAndAdd(int i, int delta) //index=i 위치 요소의 값을 가져오고 지정한 값을 더합니다
boolean compareAndSet(int i, int expect, int update) //입력한 값이 기대값과 같으면 원자적으로 index=i 위치의 요소 값을 입력값(update)으로 설정합니다
public final void lazySet(int i, int newValue)//최종적으로 index=i 위치의 요소를 newValue로 설정합니다. lazySet으로 설정한 뒤에는 잠시 동안 다른 스레드가 여전히 이전 값을 읽을 수 있습니다.
```

**`AtomicIntegerArray` 클래스 사용 예제** :

```java
int[] nums = {1, 2, 3, 4, 5, 6};
// AtomicIntegerArray를 생성합니다
AtomicIntegerArray atomicArray = new AtomicIntegerArray(nums);

// AtomicIntegerArray의 초기값을 출력합니다
System.out.println("Initial values in AtomicIntegerArray:");
for (int j = 0; j < nums.length; j++) {
    System.out.print("Index " + j + ": " + atomicArray.get(j) + " ");
}

// getAndSet 메서드로 인덱스 0의 값을 2로 설정하고 이전 값을 반환합니다
int tempValue = atomicArray.getAndSet(0, 2);
System.out.println("\nAfter getAndSet(0, 2):");
System.out.println("Returned value: " + tempValue);
for (int j = 0; j < atomicArray.length(); j++) {
    System.out.print("Index " + j + ": " + atomicArray.get(j) + " ");
}

// getAndIncrement 메서드로 인덱스 0의 값에 1을 더하고 이전 값을 반환합니다
tempValue = atomicArray.getAndIncrement(0);
System.out.println("\nAfter getAndIncrement(0):");
System.out.println("Returned value: " + tempValue);
for (int j = 0; j < atomicArray.length(); j++) {
    System.out.print("Index " + j + ": " + atomicArray.get(j) + " ");
}

// getAndAdd 메서드로 인덱스 0의 값에 5를 더하고 이전 값을 반환합니다
tempValue = atomicArray.getAndAdd(0, 5);
System.out.println("\nAfter getAndAdd(0, 5):");
System.out.println("Returned value: " + tempValue);
for (int j = 0; j < atomicArray.length(); j++) {
    System.out.print("Index " + j + ": " + atomicArray.get(j) + " ");
}
```

출력:

```plain
Initial values in AtomicIntegerArray:
Index 0: 1 Index 1: 2 Index 2: 3 Index 3: 4 Index 4: 5 Index 5: 6
After getAndSet(0, 2):
Returned value: 1
Index 0: 2 Index 1: 2 Index 2: 3 Index 3: 4 Index 4: 5 Index 5: 6
After getAndIncrement(0):
Returned value: 2
Index 0: 3 Index 1: 2 Index 2: 3 Index 3: 4 Index 4: 5 Index 5: 6
After getAndAdd(0, 5):
Returned value: 3
Index 0: 8 Index 1: 2 Index 2: 3 Index 3: 4 Index 4: 5 Index 5: 6
```

## 참조 타입 원자 클래스

기본 타입 원자 클래스는 변수 하나만 갱신할 수 있습니다. 여러 변수를 원자적으로 갱신해야 한다면 참조 타입 원자 클래스를 사용해야 합니다.

- `AtomicReference`: 참조 타입 원자 클래스
- `AtomicStampedReference`: 버전 번호가 있는 참조 타입을 원자적으로 갱신합니다. 이 클래스는 정수 값을 참조와 연결하여 데이터와 데이터의 버전 번호를 함께 원자적으로 갱신할 수 있으며, CAS로 원자적 갱신을 할 때 발생할 수 있는 ABA 문제를 해결할 수 있습니다.
- `AtomicMarkableReference`: 마크가 있는 참조 타입을 원자적으로 갱신합니다. 이 클래스는 boolean 마크를 참조와 연결하여, ~~CAS로 원자적 갱신을 할 때 발생할 수 있는 ABA 문제도 해결할 수 있습니다.~~

위 세 클래스가 제공하는 메서드는 거의 같으므로, 여기서는 `AtomicReference`를 예로 들어 설명합니다.

**`AtomicReference` 클래스 사용 예제** :

```java
// Person 클래스
class Person {
    private String name;
    private int age;
    //getter/setter와 toString은 생략
}


// AtomicReference 객체를 생성하고 초기값을 설정합니다
AtomicReference<Person> ar = new AtomicReference<>(new Person("SnailClimb", 22));

// 초기값을 출력합니다
System.out.println("Initial Person: " + ar.get().toString());

// 값을 갱신합니다
Person updatePerson = new Person("Daisy", 20);
ar.compareAndSet(ar.get(), updatePerson);

// 갱신된 값을 출력합니다
System.out.println("Updated Person: " + ar.get().toString());

// 다시 갱신을 시도합니다
Person anotherUpdatePerson = new Person("John", 30);
boolean isUpdated = ar.compareAndSet(updatePerson, anotherUpdatePerson);

// 갱신 성공 여부와 최종 값을 출력합니다
System.out.println("Second Update Success: " + isUpdated);
System.out.println("Final Person: " + ar.get().toString());
```

출력:

```plain
Initial Person: Person{name='SnailClimb', age=22}
Updated Person: Person{name='Daisy', age=20}
Second Update Success: true
Final Person: Person{name='John', age=30}
```

**`AtomicStampedReference` 클래스 사용 예제** :

```java
// AtomicStampedReference 객체를 생성합니다. 초기값은 "SnailClimb", 초기 버전 번호는 1입니다
AtomicStampedReference<String> asr = new AtomicStampedReference<>("SnailClimb", 1);

// 초기값과 버전 번호를 출력합니다
int[] initialStamp = new int[1];
String initialRef = asr.get(initialStamp);
System.out.println("Initial Reference: " + initialRef + ", Initial Stamp: " + initialStamp[0]);

// 값과 버전 번호를 갱신합니다
int oldStamp = initialStamp[0];
String oldRef = initialRef;
String newRef = "Daisy";
int newStamp = oldStamp + 1;

boolean isUpdated = asr.compareAndSet(oldRef, newRef, oldStamp, newStamp);
System.out.println("Update Success: " + isUpdated);

// 갱신된 값과 버전 번호를 출력합니다
int[] updatedStamp = new int[1];
String updatedRef = asr.get(updatedStamp);
System.out.println("Updated Reference: " + updatedRef + ", Updated Stamp: " + updatedStamp[0]);

// 잘못된 버전 번호로 갱신을 시도합니다
boolean isUpdatedWithWrongStamp = asr.compareAndSet(newRef, "John", oldStamp, newStamp + 1);
System.out.println("Update with Wrong Stamp Success: " + isUpdatedWithWrongStamp);

// 최종 값과 버전 번호를 출력합니다
int[] finalStamp = new int[1];
String finalRef = asr.get(finalStamp);
System.out.println("Final Reference: " + finalRef + ", Final Stamp: " + finalStamp[0]);
```

출력 결과는 다음과 같습니다.

```plain
Initial Reference: SnailClimb, Initial Stamp: 1
Update Success: true
Updated Reference: Daisy, Updated Stamp: 2
Update with Wrong Stamp Success: false
Final Reference: Daisy, Final Stamp: 2
```

**`AtomicMarkableReference` 클래스 사용 예제** :

```java
// AtomicMarkableReference 객체를 생성합니다. 초기값은 "SnailClimb", 초기 마크는 false입니다
AtomicMarkableReference<String> amr = new AtomicMarkableReference<>("SnailClimb", false);

// 초기값과 마크를 출력합니다
boolean[] initialMark = new boolean[1];
String initialRef = amr.get(initialMark);
System.out.println("Initial Reference: " + initialRef + ", Initial Mark: " + initialMark[0]);

// 값과 마크를 갱신합니다
String oldRef = initialRef;
String newRef = "Daisy";
boolean oldMark = initialMark[0];
boolean newMark = true;

boolean isUpdated = amr.compareAndSet(oldRef, newRef, oldMark, newMark);
System.out.println("Update Success: " + isUpdated);

// 갱신된 값과 마크를 출력합니다
boolean[] updatedMark = new boolean[1];
String updatedRef = amr.get(updatedMark);
System.out.println("Updated Reference: " + updatedRef + ", Updated Mark: " + updatedMark[0]);

// 잘못된 마크로 갱신을 시도합니다
boolean isUpdatedWithWrongMark = amr.compareAndSet(newRef, "John", oldMark, !newMark);
System.out.println("Update with Wrong Mark Success: " + isUpdatedWithWrongMark);

// 최종 값과 마크를 출력합니다
boolean[] finalMark = new boolean[1];
String finalRef = amr.get(finalMark);
System.out.println("Final Reference: " + finalRef + ", Final Mark: " + finalMark[0]);
```

출력 결과는 다음과 같습니다.

```plain
Initial Reference: SnailClimb, Initial Mark: false
Update Success: true
Updated Reference: Daisy, Updated Mark: true
Update with Wrong Mark Success: false
Final Reference: Daisy, Final Mark: true
```

## 객체 속성 수정 타입 원자 클래스

어떤 클래스의 특정 필드를 원자적으로 갱신해야 한다면 객체 속성 수정 타입 원자 클래스를 사용해야 합니다.

- `AtomicIntegerFieldUpdater`: 정수형 필드를 원자적으로 갱신하는 업데이터
- `AtomicLongFieldUpdater`: long형 필드를 원자적으로 갱신하는 업데이터
- `AtomicReferenceFieldUpdater`: 참조 타입 필드를 원자적으로 갱신하는 업데이터

객체의 속성을 원자적으로 갱신하려면 두 단계가 필요합니다. 첫째, 객체 속성 수정 타입 원자 클래스는 모두 추상 클래스이므로 사용할 때마다 정적 메서드 `newUpdater()`로 업데이터를 생성하고, 갱신할 클래스와 속성을 지정해야 합니다. 둘째, 대상 필드는 `volatile`로 선언해야 하며 업데이터의 타입(각각 `int`, `long` 또는 참조 타입)과 일치해야 합니다. 또한 `static` 또는 `final` 필드일 수 없습니다.

위 세 클래스가 제공하는 메서드는 거의 같으므로, 여기서는 `AtomicIntegerFieldUpdater`를 예로 들어 설명합니다.

**`AtomicIntegerFieldUpdater` 클래스 사용 예제** :

```java
// Person 클래스
class Person {
    private String name;
    // AtomicIntegerFieldUpdater를 사용하려면 필드가 volatile int여야 합니다
    volatile int age;
    //getter/setter와 toString은 생략
}

// AtomicIntegerFieldUpdater 객체를 생성합니다
AtomicIntegerFieldUpdater<Person> ageUpdater = AtomicIntegerFieldUpdater.newUpdater(Person.class, "age");

// Person 객체를 생성합니다
Person person = new Person("SnailClimb", 22);

// 초기값을 출력합니다
System.out.println("Initial Person: " + person);

// age 필드를 갱신합니다
ageUpdater.incrementAndGet(person); // 1 증가
System.out.println("After Increment: " + person);

ageUpdater.addAndGet(person, 5); // 5 증가
System.out.println("After Adding 5: " + person);

ageUpdater.compareAndSet(person, 28, 30); // 현재 값이 28이면 30으로 설정
System.out.println("After Compare and Set (28 to 30): " + person);

// 잘못된 비교 값으로 갱신을 시도합니다
boolean isUpdated = ageUpdater.compareAndSet(person, 28, 35); // 이번에는 실패해야 합니다
System.out.println("Compare and Set (28 to 35) Success: " + isUpdated);
System.out.println("Final Person: " + person);
```

출력 결과:

```plain
Initial Person: Name: SnailClimb, Age: 22
After Increment: Name: SnailClimb, Age: 23
After Adding 5: Name: SnailClimb, Age: 28
After Compare and Set (28 to 30): Name: SnailClimb, Age: 30
Compare and Set (28 to 35) Success: false
Final Person: Name: SnailClimb, Age: 30
```

## 참고

- 《Java 동시성 프로그래밍의 예술》(중국어 도서)
