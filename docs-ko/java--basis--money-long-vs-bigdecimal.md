---
title: Java에서 금액은 long으로 다뤄야 할까, BigDecimal로 다뤄야 할까?
description: Java 금액 타입 선택 가이드. 최소 화폐 단위를 저장하는 long과 정밀 계산을 수행하는 BigDecimal이 각각 적합한 상황, 그리고 반올림, 오버플로, 단위 변환, 데이터베이스 컬럼 설계를 설명합니다.
category: Java
tag:
  - Java 기초
  - Java 금액 계산
head:
  - - meta
    - name: keywords
      content: Java 금액 타입,long으로 금액 저장,Long으로 최소 단위 저장,BigDecimal 금액 계산,금액 정밀도,금액 반올림,DECIMAL,BIGINT
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/money-long-vs-bigdecimal.md

금액 필드 타입을 다룬 어느 글의 댓글에서 완전히 다른 몇 가지 답을 봤습니다. `Long`으로 최소 단위(펀)를 저장해야 한다는 사람이 있었고, 이자나 환율 같은 시나리오에는 `BigDecimal`을 써야 한다는 사람도 있었고, API에서는 아예 문자열로 전달한다는 사람도 있었습니다.

이 주장들은 같은 문제를 이야기하는 것이 아닙니다. `Long`으로 최소 단위를 저장한다는 것은 금액을 어떻게 보관하느냐에 대한 이야기이고, 이자와 환율에 `BigDecimal`을 쓴다는 것은 금액을 어떻게 계산하느냐에 대한 이야기이며, API에서 문자열로 전달하는 것은 보통 데이터 전송 형식일 뿐입니다.

최소 단위가 이미 정해진 금액은 `long`으로 저장할 수 있습니다. 계산 과정에서 소수를 유지해야 하거나 반올림 방식을 명확히 지정해야 하면 `BigDecimal`을 사용합니다. 두 타입은 한 시스템 안에서 함께 쓸 수 있습니다.

이 글에서 말하는 Long 방식은 모두 정수로 최소 화폐 단위를 저장하는 방식을 가리킵니다. Java 코드에서 연산에 참여할 때는 보통 기본 타입 `long`을 사용하고, 널 값을 표현해야 할 때만 래퍼 타입 `Long`을 사용합니다.

| 비교 항목        | `long`                                             | `BigDecimal`                          |
| ---------------- | -------------------------------------------------- | ------------------------------------- |
| 표현 방식        | 최소 단위가 고정된 정수                            | `scale`이 있는 십진수                 |
| 주요 용도        | 최소 단위가 확정된 주문 금액, 잔액, 입금 금액      | 할인, 세금, 이율, 환율 계산           |
| 주요 위험        | 단위 혼동, 조용한 오버플로, 정밀도 확장의 어려움   | 생성 방식, 반올림 규칙, `scale` 차이  |
| 일반적인 DB 타입 | `BIGINT`                                           | `DECIMAL(p, s)`                       |

## 금액에 double을 쓰면 안 되는 이유는?

`double`과 `float`은 이진 부동소수점 수를 저장합니다. 유한한 자릿수의 십진 소수 중 상당수는 이진수로 바꾸면 무한 순환소수가 되어, 가장 가까운 표현 가능한 값 하나로 근사할 수밖에 없습니다.

```java
double a = 1.0;
double b = 0.9;

System.out.println(a - b);
// 0.09999999999999998

System.out.println(0.1 + 0.1 + 0.1);
// 0.30000000000000004
```

이 오차는 Java 구현과 무관하며, IEEE 754 이진 부동소수점 수를 사용하는 언어라면 모두 겪습니다. 금액 계산에서는 보통 결과가 명확한 십진 정밀도와 반올림 규칙을 따르기를 요구하는데, 근삿값으로는 이 요구를 충족하기 어렵습니다.

`new BigDecimal(0.1)`을 사용하면 `double`에 저장된 근삿값을 그대로 보여 줄 수 있습니다.

```java
System.out.println(new BigDecimal(0.1));
// 0.1000000000000000055511151231257827021181583404541015625
```

그래서 금액 객체를 `double`로부터 생성하면 안 됩니다. 이미 오차가 생긴 값을 `BigDecimal`로 바꾼다고 해서 원래의 십진 소수로 저절로 복원되지는 않습니다.

## 어떤 금액에 Long이 적합한가?

업무 규정상 위안화 금액을 펀 단위까지만 정확히 다루기로 했다면, `19.99`위안은 `1999`펀으로 저장할 수 있습니다(1위안 = 100펀). 덧셈과 뺄셈이 모두 정수에서 이루어지므로 소수 오차가 생기지 않습니다.

```java
long priceCents = 1_999L;
long shippingCents = 500L;
long totalCents = Math.addExact(priceCents, shippingCents);
```

`long`은 주문 금액, 계좌 잔액, 결제 금액처럼 이미 반올림이 끝난 값에 적합하며, 데이터베이스에서는 `BIGINT`를 사용할 수 있습니다.

데이터베이스에 저장할 때는 컬럼 이름에 단위를 붙이면 훨씬 직관적입니다.

```sql
CREATE TABLE orders (
    id           BIGINT PRIMARY KEY,
    amount_cents BIGINT NOT NULL
);
```

`amount`라고 하면 `amount = 100`이 100위안인지 100펀인지 값만 봐서는 알 수 없습니다. 하지만 `amount_cents = 100`이라고 하면 이야기가 달라집니다.

**long을 사용할 때 주의할 점은?**

금액을 모두 펀 단위로 저장하면 정밀도도 소수 두 자리로 고정됩니다. 환율, 이자, 세금, 사용량 기반 과금의 중간 결과는 소수 네 자리, 여섯 자리 또는 그 이상이 필요할 수 있으며, 이런 계산을 계속 "펀" 단위로 억지로 처리할 수는 없습니다.

오버플로도 막아야 합니다. 일반적인 `+`와 `*`는 오버플로가 나도 오류가 나지 않으므로, 금액 코드에서는 `Math.addExact()`, `Math.subtractExact()`, `Math.multiplyExact()`를 사용할 수 있습니다.

```java
long subtotalCents = Math.multiplyExact(unitPriceCents, quantity);
long balanceCents = Math.subtractExact(currentBalanceCents, paymentCents);
```

곱셈은 중간 결과도 확인해야 합니다. 최종 금액이 `Long.MAX_VALUE`를 넘지 않는다고 해서 `단가 × 수량 × 배율`의 어느 한 단계에서도 오버플로가 나지 않는다는 뜻은 아닙니다.

다중 통화 시스템에서는 모든 통화가 소수 두 자리라고 가정해서도 안 됩니다. 금액은 적어도 통화와 함께 다뤄야 하며, 최소 단위의 자릿수는 통화나 업무 규칙이 결정합니다. 따로 떨어진 `long` 값 하나만으로는 추론할 수 없습니다.

## 어떤 금액에 BigDecimal이 적합한가?

할인, 세금, 이자, 환율 환산은 화폐 최소 단위를 넘는 중간 결과를 자주 만들어 냅니다.

`BigDecimal`은 임의 정밀도 정수와 `scale`로 십진수를 표현하므로 이런 중간값을 그대로 보존한 뒤, 업무 규정이 정한 시점에 반올림할 수 있습니다.

```java
BigDecimal price = new BigDecimal("19.99");
BigDecimal discountRate = new BigDecimal("0.95");

BigDecimal discountedPrice = price.multiply(discountRate);
// 18.9905
```

금액 상수는 문자열로 직접 생성합니다. API에서 문자열로 넘어온 값은 곧바로 `BigDecimal`로 변환하고, 데이터베이스 컬럼이 `DECIMAL`이면 곧바로 `BigDecimal`로 매핑하며, 중간에 `double`로 바꿀 필요가 없습니다.

**`divide()`가 나누어떨어지지 않으면 어떻게 할까요?**

이때는 유지할 자릿수와 반올림 방식을 지정해야 합니다.

아래 코드는 소수 두 자리를 유지하고 `HALF_UP`(사사오입, 반올림)을 사용한다는 뜻입니다. `a.divide(b)`를 그대로 호출하면 프로그램이 `ArithmeticException`을 던집니다.

```java
BigDecimal a = new BigDecimal("10");
BigDecimal b = new BigDecimal("3");

System.out.println(a.divide(b, 2, RoundingMode.HALF_UP)); // 3.33
```

또 하나 주의할 점이 있습니다. `BigDecimal`은 불변 클래스이므로 연산 결과는 새 변수로 받거나 다시 대입해야 합니다. 처음 `add()`를 호출할 때 반환값을 받지 않았기 때문에 `amount`는 여전히 `10.00`입니다.

```java
BigDecimal amount = new BigDecimal("10.00");

amount.add(new BigDecimal("2.00"));
System.out.println(amount); // 여전히 10.00

amount = amount.add(new BigDecimal("2.00"));
System.out.println(amount); // 12.00
```

금액의 크기를 비교할 때는 보통 `compareTo()`를 사용합니다. `equals()`는 `scale`까지 비교하므로 `1.0`과 `1.00`에 `equals()`를 호출하면 결과가 `false`입니다.

```java
BigDecimal a = new BigDecimal("1.0");
BigDecimal b = new BigDecimal("1.00");

System.out.println(a.equals(b));         // false
System.out.println(a.compareTo(b) == 0); // true
```

이 차이는 `HashMap`과 `HashSet`에도 영향을 줍니다. `BigDecimal`을 키로 쓴다면 먼저 `scale`을 통일하는 것이 좋습니다. 그렇지 않으면 `1.0`과 `1.00`이 서로 다른 두 키로 취급됩니다.

## Long과 BigDecimal을 함께 써도 될까?

됩니다. 상품 단가 `19.99`위안, 구매 수량 3개, 할인율 `0.95`를 예로 들면, 계산에는 `BigDecimal`을 쓰고 최종 결제 금액은 펀 단위의 `long`으로 변환합니다.

```java
BigDecimal unitPrice = new BigDecimal("19.99");
BigDecimal discountRate = new BigDecimal("0.95");
long quantity = 3L;

BigDecimal payable = unitPrice
        .multiply(BigDecimal.valueOf(quantity))
        .multiply(discountRate)
        .setScale(2, RoundingMode.HALF_UP);

long payableCents = payable
        .movePointRight(2)
        .longValueExact();
```

이 코드로 계산한 `payable`은 `56.97`이고, `movePointRight(2)`가 이를 `5697`로 변환합니다. `longValueExact()`는 `long` 범위 안의 정수만 받아들이며, 0이 아닌 소수 부분이 남아 있거나 값이 범위를 벗어나면 `ArithmeticException`을 던집니다.

금액을 변환할 때 `longValue()`를 그대로 쓰면 안 됩니다. 소수 부분을 버리기 때문입니다.

```java
long amount = new BigDecimal("19.99").longValue();
System.out.println(amount); // 19
```

입력 금액이 최대 소수 두 자리까지만 허용된다면 `RoundingMode.UNNECESSARY`로 검증할 수도 있습니다.

```java
public static long toCentsExact(BigDecimal amount) {
    return amount
            .setScale(2, RoundingMode.UNNECESSARY)
            .movePointRight(2)
            .longValueExact();
}

public static BigDecimal fromCents(long cents) {
    return BigDecimal.valueOf(cents, 2);
}
```

`19.9`는 `19.90`으로 채울 수 있지만 `19.999`는 곧바로 예외를 던지며, 조용히 잘라 내거나 반올림하지 않습니다.

결제 API가 펀 단위를 받으면 `5697`을 전달하고, 위안 단위 문자열을 받으면 `payable.toPlainString()`을 전달합니다. 변환 코드는 API 어댑터 계층에 두고, 업무 계산 과정에서 타입과 단위를 오가며 바꾸지 마세요.

## 데이터베이스는 BIGINT와 DECIMAL 중 무엇을 써야 할까?

Java에서 `long`으로 최소 단위를 저장한다면 데이터베이스 컬럼은 보통 `BIGINT`를 사용하고, Java에서 `BigDecimal`을 사용한다면 데이터베이스 컬럼은 보통 `DECIMAL(p, s)`를 사용합니다.

```sql
CREATE TABLE settlement_detail (
    id               BIGINT PRIMARY KEY,
    payable_cents    BIGINT        NOT NULL,
    exchange_rate    DECIMAL(18, 8) NOT NULL,
    settlement_amount DECIMAL(18, 2) NOT NULL
);
```

MySQL은 정수와 `DECIMAL`을 모두 정확한 값(exact-value) 타입으로 분류합니다. `DECIMAL(18, 2)`에서 `18`은 전체 유효 자릿수, `2`는 소수 자릿수입니다. 이 정밀도가 업무 금액을 다 담을 수 있는지는 최댓값에서 역산해야 하며, 금액 컬럼이라고 해서 일률적으로 같은 정밀도를 적용해서는 안 됩니다.

MySQL이 `DECIMAL`에 값을 쓸 때 자동으로 반올림해 주는 것에 의존하지 마세요. Java 코드에서 먼저 `setScale()`로 반올림하거나 검증한 뒤 그 결과를 데이터베이스에 써야 저장된 값과 프로그램의 계산 결과가 일치합니다.

금액 컬럼에 `DEFAULT 0`을 쓸지는 업무적 의미에 따라 정해야 합니다. 금액이 없는 것과 금액이 0인 것은 항상 같은 뜻이 아니며, 무심코 기본값을 넣으면 누락된 데이터를 가릴 수 있습니다. `NOT NULL`은 보통 유지할 가치가 있지만 기본값은 도메인 규칙이 결정해야 합니다.

## 정리

이미 반올림이 끝났고 최소 단위가 고정된 금액은 `long`으로 저장하는 것이 적합합니다. 할인, 세금, 이율, 환율처럼 소수를 유지해야 하는 계산에는 `BigDecimal`을 사용합니다. 반올림할 때는 유지할 자릿수와 `RoundingMode`를 명시해야 합니다.

두 타입은 함께 쓸 수 있습니다. 계산 단계에서는 `BigDecimal`을 유지하고, 최종 금액이 정해지면 먼저 최소 단위의 자릿수만큼 소수점을 이동한 다음 `longValueExact()`로 정수로 변환합니다. 필드 이름에는 단위를 분명히 적고, 정수 연산에서는 오버플로를 확인하며, 타입과 단위의 변환은 API나 데이터베이스 어댑터 코드에 모아 두세요.
