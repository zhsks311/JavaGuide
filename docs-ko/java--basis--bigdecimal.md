---
title: BigDecimal 상세 설명
description: "BigDecimal 사용법 상세 설명: 부동소수점 정밀도 손실 문제를 해결하고, 사칙연산, RoundingMode 반올림 규칙, compareTo 비교 메서드를 익힙니다. 금융 계산 등 고정밀도가 필요한 시나리오에 적합합니다."
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: BigDecimal,부동소수점 정밀도,소수 연산,RoundingMode 반올림 모드,BigDecimal 비교,금액 계산,정밀도 손실
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/bigdecimal.md

《알리바바 Java 개발 매뉴얼》에는 "정밀도 손실을 피하려면 `BigDecimal`을 사용해 부동소수점 연산을 할 수 있다"는 내용이 있습니다.

부동소수점 연산에서 정밀도가 손실될 위험이 있다니, 정말 그럴까요? 정말 그렇습니다!

예시 코드:

```java
float a = 2.0f - 1.9f;
float b = 1.8f - 1.7f;
System.out.println(a);// 0.100000024
System.out.println(b);// 0.099999905
System.out.println(a == b);// false
```

**부동소수점 `float` 또는 `double`을 연산할 때 왜 정밀도가 손실될 위험이 있을까요?**

이는 컴퓨터가 소수를 저장하는 방식과 관련이 깊습니다. 컴퓨터는 이진수를 사용하며, 숫자를 표현할 때 폭이 제한되어 있습니다. 많은 십진 소수는 이진수로 변환하면 무한히 순환하므로 유한한 자릿수로 반올림할 수밖에 없고, 그래서 정밀도 손실 위험이 존재합니다. 다만 0.5, 0.25처럼 유한한 이진 소수로 표현할 수 있는 값은 정확하게 표현할 수 있습니다.

예를 들어 십진수 0.2는 이진 소수로 정확하게 변환할 수 없습니다.

```java
// 0.2를 이진수로 변환하는 과정은 소수 부분이 없어질 때까지 계속 2를 곱하는 것입니다.
// 이 계산 과정에서 얻은 정수 부분을 위에서 아래로 나열하면 이진수 결과가 됩니다.
0.2 * 2 = 0.4 -> 0
0.4 * 2 = 0.8 -> 0
0.8 * 2 = 1.6 -> 1
0.6 * 2 = 1.2 -> 1
0.2 * 2 = 0.4 -> 0（순환 발생）
...
```

부동소수점에 대한 더 자세한 내용은 [컴퓨터 시스템 기초 (4) 부동소수점(중국어 글)](http://kaito-kidd.com/2018/08/08/computer-system-float-point/) 글을 참고하세요.

## BigDecimal 소개

`BigDecimal`은 십진수를 정확하게 표현할 수 있으며, 정밀도와 반올림 규칙을 명시적으로 지정할 수 있는 연산을 제공합니다. 다만 유한 정밀도의 `MathContext`를 사용하거나, 반올림이 필요한 나눗셈을 수행하거나, 결과를 `float`, `double`로 변환할 때는 여전히 반올림이 발생할 수 있습니다.

일반적으로 소수의 정확한 연산 결과가 필요한 대부분의 비즈니스 시나리오(예: 돈과 관련된 시나리오)는 `BigDecimal`로 처리합니다.

《알리바바 Java 개발 매뉴얼》에는 다음과 같은 내용이 있습니다. **부동소수점 간의 동등 비교에서 기본 데이터 타입은 ==로 비교할 수 없고, 래퍼 데이터 타입은 equals로 판단할 수 없습니다.**

![](https://oss.javaguide.cn/javaguide/image-20211213101646884.png)

구체적인 이유는 위에서 이미 자세히 설명했으므로 여기서는 더 다루지 않겠습니다.

부동소수점 연산의 정밀도 손실 문제를 해결하려면 `BigDecimal`로 소수 값을 정의한 다음 소수 연산을 수행하면 됩니다.

```java
BigDecimal a = new BigDecimal("1.0");
BigDecimal b = new BigDecimal("0.9");
BigDecimal c = new BigDecimal("0.8");

BigDecimal x = a.subtract(b);
BigDecimal y = b.subtract(c);

System.out.println(x.compareTo(y));// 0
```

## BigDecimal 주요 메서드

### 생성

`BigDecimal`을 사용할 때 정밀도 손실을 방지하려면 `BigDecimal(String val)` 생성자나 `BigDecimal.valueOf(double val)` 정적 메서드로 객체를 생성하는 것을 권장합니다.

《알리바바 Java 개발 매뉴얼》에서도 이 내용을 언급하고 있으며, 아래 그림과 같습니다.

![](https://oss.javaguide.cn/javaguide/image-20211213102222601.png)

### 사칙연산

`add` 메서드는 두 `BigDecimal` 객체를 더하고, `subtract` 메서드는 두 `BigDecimal` 객체를 뺍니다. `multiply` 메서드는 두 `BigDecimal` 객체를 곱하고, `divide` 메서드는 두 `BigDecimal` 객체를 나눕니다.

```java
BigDecimal a = new BigDecimal("1.0");
BigDecimal b = new BigDecimal("0.9");
System.out.println(a.add(b));// 1.9
System.out.println(a.subtract(b));// 0.1
System.out.println(a.multiply(b));// 0.90
System.out.println(a.divide(b));// 나누어떨어지지 않아 ArithmeticException 예외가 발생합니다
System.out.println(a.divide(b, 2, RoundingMode.HALF_UP));// 1.11
```

여기서 주의할 점은, 비즈니스가 반올림을 허용하는지에 따라 `divide`의 오버로드를 선택해야 한다는 것입니다. 결과가 정확해야 한다면 반올림 규칙을 지정하지 않는 버전을 사용할 수 있으며, 결과를 정확하게 표현할 수 없으면 `ArithmeticException`이 발생합니다. 반올림을 허용한다면 `scale`과 `roundingMode`를 명시적으로 지정해야 합니다. `RoundingMode.UNNECESSARY`는 결과에 반올림이 필요 없음을 단언하는 용도이며, 실제로 반올림이 필요하면 마찬가지로 `ArithmeticException`이 발생합니다.

```java
public BigDecimal divide(BigDecimal divisor, int scale, RoundingMode roundingMode) {
    return divide(divisor, scale, roundingMode.oldMode);
}
```

반올림(보존) 규칙은 매우 많으며, 여기서는 몇 가지만 나열합니다.

```java
public enum RoundingMode {
   // 2.4 -> 3 , 1.6 -> 2
   // -1.6 -> -2 , -2.4 -> -3
   UP(BigDecimal.ROUND_UP),
   // 2.4 -> 2 , 1.6 -> 1
   // -1.6 -> -1 , -2.4 -> -2
   DOWN(BigDecimal.ROUND_DOWN),
   // 2.4 -> 3 , 1.6 -> 2
   // -1.6 -> -1 , -2.4 -> -2
   CEILING(BigDecimal.ROUND_CEILING),
   // 2.5 -> 2 , 1.6 -> 1
   // -1.6 -> -2 , -2.5 -> -3
   FLOOR(BigDecimal.ROUND_FLOOR),
   // 2.4 -> 2 , 1.6 -> 2
   // -1.6 -> -2 , -2.4 -> -2
   HALF_UP(BigDecimal.ROUND_HALF_UP),
   //......
}
```

### 크기 비교

`a.compareTo(b)`: -1을 반환하면 `a`가 `b`보다 작고, 0이면 `a`와 `b`가 같으며, 1이면 `a`가 `b`보다 크다는 뜻입니다.

```java
BigDecimal a = new BigDecimal("1.0");
BigDecimal b = new BigDecimal("0.9");
System.out.println(a.compareTo(b));// 1
```

### 소수점 이하 자릿수 유지

`setScale` 메서드로 소수점 이하 몇 자리를 유지할지와 반올림 규칙을 설정합니다. 반올림 규칙은 꽤 여러 가지가 있지만 외울 필요는 없고, IDEA가 안내해 줍니다.

```java
BigDecimal m = new BigDecimal("1.255433");
BigDecimal n = m.setScale(3,RoundingMode.HALF_DOWN);
System.out.println(n);// 1.255
```

## BigDecimal 동등 비교 문제

《알리바바 Java 개발 매뉴얼》에는 다음과 같은 내용이 있습니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/image-20220714161315993.png)

`BigDecimal`에서 `equals()` 메서드로 동등 비교를 할 때 문제가 생기는 코드 예시:

```java
BigDecimal a = new BigDecimal("1");
BigDecimal b = new BigDecimal("1.0");
System.out.println(a.equals(b));//false
```

이는 `equals()` 메서드가 값의 크기(value)뿐만 아니라 정밀도(scale)까지 비교하기 때문이며, `compareTo()` 메서드는 비교할 때 정밀도를 무시합니다.

1.0의 scale은 1이고 1의 scale은 0이므로 `a.equals(b)`의 결과는 false입니다.

![](https://oss.javaguide.cn/github/javaguide/java/basis/image-20220714164706390.png)

`compareTo()` 메서드는 두 `BigDecimal`의 값을 비교하여, 같으면 0을 반환하고 첫 번째 수가 두 번째 수보다 크면 1을, 그 반대면 -1을 반환합니다.

```java
BigDecimal a = new BigDecimal("1");
BigDecimal b = new BigDecimal("1.0");
System.out.println(a.compareTo(b));//0
```

## BigDecimal 유틸리티 클래스 공유

인터넷에는 사용자가 비교적 많은 `BigDecimal` 유틸리티 클래스가 있으며, `BigDecimal` 조작을 간단하게 해 주는 여러 정적 메서드를 제공합니다.

제가 이를 간단히 개선했으며, 소스 코드를 공유합니다.

```java
import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * BigDecimal 계산을 간소화하는 작은 유틸리티 클래스
 */
public class BigDecimalUtil {

    /**
     * 기본 나눗셈 연산 정밀도
     */
    private static final int DEF_DIV_SCALE = 10;

    private BigDecimalUtil() {
    }

    /**
     * BigDecimal로 덧셈 연산을 수행합니다. 결과를 double로 변환할 때 반올림이 발생할 수 있습니다.
     *
     * @param v1 피가수
     * @param v2 가수
     * @return 두 인자의 합
     */
    public static double add(double v1, double v2) {
        BigDecimal b1 = BigDecimal.valueOf(v1);
        BigDecimal b2 = BigDecimal.valueOf(v2);
        return b1.add(b2).doubleValue();
    }

    /**
     * BigDecimal로 뺄셈 연산을 수행합니다. 결과를 double로 변환할 때 반올림이 발생할 수 있습니다.
     *
     * @param v1 피감수
     * @param v2 감수
     * @return 두 인자의 차
     */
    public static double subtract(double v1, double v2) {
        BigDecimal b1 = BigDecimal.valueOf(v1);
        BigDecimal b2 = BigDecimal.valueOf(v2);
        return b1.subtract(b2).doubleValue();
    }

    /**
     * BigDecimal로 곱셈 연산을 수행합니다. 결과를 double로 변환할 때 반올림이 발생할 수 있습니다.
     *
     * @param v1 피승수
     * @param v2 승수
     * @return 두 인자의 곱
     */
    public static double multiply(double v1, double v2) {
        BigDecimal b1 = BigDecimal.valueOf(v1);
        BigDecimal b2 = BigDecimal.valueOf(v2);
        return b1.multiply(b2).doubleValue();
    }

    /**
     * (상대적으로) 정확한 나눗셈 연산을 제공합니다. 나누어떨어지지 않는 경우
     * 소수점 이하 10자리까지 정확하게 계산하며, 이후의 숫자는 HALF_EVEN(5 이하 버림, 6 이상 올림, 5는 짝수로 맞춤) 규칙으로 처리합니다.
     *
     * @param v1 피제수
     * @param v2 제수
     * @return 두 인자의 몫
     */
    public static double divide(double v1, double v2) {
        return divide(v1, v2, DEF_DIV_SCALE);
    }

    /**
     * (상대적으로) 정확한 나눗셈 연산을 제공합니다. 나누어떨어지지 않는 경우 scale 인자로
     * 정밀도를 지정하며, 이후의 숫자는 HALF_EVEN(5 이하 버림, 6 이상 올림, 5는 짝수로 맞춤) 규칙으로 처리합니다.
     *
     * @param v1    피제수
     * @param v2    제수
     * @param scale 소수점 이하 몇 자리까지 정확하게 계산할지를 나타냅니다.
     * @return 두 인자의 몫
     */
    public static double divide(double v1, double v2, int scale) {
        if (scale < 0) {
            throw new IllegalArgumentException(
                    "The scale must be a positive integer or zero");
        }
        BigDecimal b1 = BigDecimal.valueOf(v1);
        BigDecimal b2 = BigDecimal.valueOf(v2);
        return b1.divide(b2, scale, RoundingMode.HALF_EVEN).doubleValue();
    }

    /**
     * HALF_EVEN 규칙으로 지정한 소수 자릿수를 처리합니다.
     *
     * @param v     HALF_EVEN 규칙을 적용할 숫자
     * @param scale 소수점 이하로 유지할 자릿수
     * @return HALF_EVEN 규칙을 적용한 결과
     */
    public static double round(double v, int scale) {
        if (scale < 0) {
            throw new IllegalArgumentException(
                    "The scale must be a positive integer or zero");
        }
        BigDecimal b = BigDecimal.valueOf(v);
        BigDecimal one = new BigDecimal("1");
        return b.divide(one, scale, RoundingMode.HALF_EVEN).doubleValue();
    }

    /**
     * Float로 변환합니다. float의 정밀도나 범위를 벗어나면 반올림 또는 오버플로가 발생할 수 있습니다
     *
     * @param v 변환할 숫자
     * @return 변환 결과를 반환합니다
     */
    public static float convertToFloat(double v) {
        BigDecimal b = BigDecimal.valueOf(v);
        return b.floatValue();
    }

    /**
     * Int로 변환합니다. 반올림하지 않으며, 소수 부분은 잘려 나가고 범위를 벗어나면 상위 비트를 잃습니다
     *
     * @param v 변환할 숫자
     * @return 변환 결과를 반환합니다
     */
    public static int convertsToInt(double v) {
        BigDecimal b = BigDecimal.valueOf(v);
        return b.intValue();
    }

    /**
     * Long으로 변환합니다. 반올림하지 않으며, 소수 부분은 잘려 나가고 범위를 벗어나면 상위 비트를 잃습니다
     *
     * @param v 변환할 숫자
     * @return 변환 결과를 반환합니다
     */
    public static long convertsToLong(double v) {
        BigDecimal b = BigDecimal.valueOf(v);
        return b.longValue();
    }

    /**
     * 두 수 중 큰 값을 반환합니다
     *
     * @param v1 비교할 첫 번째 수
     * @param v2 비교할 두 번째 수
     * @return 두 수 중 큰 값을 반환합니다
     */
    public static double returnMax(double v1, double v2) {
        BigDecimal b1 = BigDecimal.valueOf(v1);
        BigDecimal b2 = BigDecimal.valueOf(v2);
        return b1.max(b2).doubleValue();
    }

    /**
     * 두 수 중 작은 값을 반환합니다
     *
     * @param v1 비교할 첫 번째 수
     * @param v2 비교할 두 번째 수
     * @return 두 수 중 작은 값을 반환합니다
     */
    public static double returnMin(double v1, double v2) {
        BigDecimal b1 = BigDecimal.valueOf(v1);
        BigDecimal b2 = BigDecimal.valueOf(v2);
        return b1.min(b2).doubleValue();
    }

    /**
     * 두 숫자를 정확하게 비교합니다
     *
     * @param v1 비교할 첫 번째 수
     * @param v2 비교할 두 번째 수
     * @return 두 수가 같으면 0을, 첫 번째 수가 두 번째 수보다 크면 1을, 그 반대면 -1을 반환합니다
     */
    public static int compareTo(double v1, double v2) {
        BigDecimal b1 = BigDecimal.valueOf(v1);
        BigDecimal b2 = BigDecimal.valueOf(v2);
        return b1.compareTo(b2);
    }

}
```

관련 issue: [반올림 규칙을 RoundingMode.HALF_EVEN, 즉 HALF_EVEN(5 이하 버림, 6 이상 올림, 5는 짝수로 맞춤)으로 설정할 것을 제안합니다, #2129(중국어 글)](https://github.com/Snailclimb/JavaGuide/issues/2129).

![RoundingMode.HALF_EVEN](https://oss.javaguide.cn/github/javaguide/java/basis/RoundingMode.HALF_EVEN.png)

## 정리

많은 십진 소수는 유한한 자릿수의 이진수로 정확하게 표현할 수 없으므로, `float`나 `double`로 연산할 때 정밀도가 손실될 위험이 있습니다.

그래서 Java는 부동소수점을 다루기 위한 `BigDecimal`을 제공합니다. `BigDecimal`의 구현은 `BigInteger`(큰 정수를 다루는 클래스)를 활용하며, 다른 점은 `BigDecimal`에는 소수 자릿수라는 개념이 추가되었다는 것입니다.
