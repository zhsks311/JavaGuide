---
title: 클래스 파일 구조 상세 해설
description: Java 바이트코드 Class 파일의 구조와 상수 풀 등 핵심 구성 요소를 소개하여 컴파일 산출물을 이해하는 데 도움을 줍니다.
category: Java
tag:
  - JVM
head:
  - - meta
    - name: keywords
      content: Class 파일,상수 풀,매직 넘버,버전,필드,메서드,속성
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/class-file-structure.md

## 바이트코드 복습

Java에서 JVM이 이해할 수 있는 코드를 `바이트코드`(확장자가 `.class`인 파일)라고 합니다. 바이트코드는 특정 프로세서를 대상으로 하지 않고 가상 머신만을 대상으로 합니다. Java 언어는 바이트코드 방식을 통해 전통적인 인터프리터 언어의 낮은 실행 효율 문제를 어느 정도 해결하면서도, 인터프리터 언어의 이식성이라는 특징은 그대로 유지합니다. 그래서 Java 프로그램은 실행 시 비교적 효율적이고, 바이트코드가 특정 머신을 겨냥하지 않기 때문에 Java 프로그램은 다시 컴파일할 필요 없이 서로 다른 여러 운영체제의 컴퓨터에서 실행할 수 있습니다.

Clojure(Lisp 언어의 한 방언), Groovy, Scala, JRuby, Kotlin 등의 언어는 모두 Java 가상 머신 위에서 실행됩니다. 아래 그림은 서로 다른 언어가 서로 다른 컴파일러로 `.class` 파일로 컴파일되어 최종적으로 Java 가상 머신 위에서 실행되는 모습을 보여 줍니다. `.class` 파일의 바이너리 형식은 [WinHex](https://www.x-ways.net/winhex/)로 볼 수 있습니다.

![Java 가상 머신 위에서 실행되는 프로그래밍 언어](https://oss.javaguide.cn/github/javaguide/java/basis/java-virtual-machine-program-language-os.png)

`.class` 파일은 서로 다른 언어와 Java 가상 머신 사이의 중요한 다리이며, Java가 크로스 플랫폼을 지원하는 매우 중요한 이유이기도 하다고 할 수 있습니다.

## Class 파일 구조 정리

Java 가상 머신 사양에 따르면 Class 파일은 `ClassFile`로 정의되며, C 언어의 구조체와 비슷합니다.

`ClassFile`의 구조는 다음과 같습니다.

```java
ClassFile {
    u4             magic; //Class 파일의 식별자
    u2             minor_version;//Class의 마이너 버전 번호
    u2             major_version;//Class의 메이저 버전 번호
    u2             constant_pool_count;//상수 풀의 개수
    cp_info        constant_pool[constant_pool_count-1];//상수 풀
    u2             access_flags;//Class의 접근 플래그
    u2             this_class;//현재 클래스
    u2             super_class;//부모 클래스
    u2             interfaces_count;//인터페이스 개수
    u2             interfaces[interfaces_count];//클래스 하나가 여러 인터페이스를 구현할 수 있습니다
    u2             fields_count;//필드 개수
    field_info     fields[fields_count];//클래스 하나가 여러 필드를 가질 수 있습니다
    u2             methods_count;//메서드 개수
    method_info    methods[methods_count];//클래스 하나가 여러 메서드를 가질 수 있습니다
    u2             attributes_count;//이 클래스의 속성 테이블에 있는 속성 수
    attribute_info attributes[attributes_count];//속성 테이블 집합
}
```

`ClassFile`의 내용을 분석하면 class 파일의 구성을 알 수 있습니다.

![ClassFile 내용 분석](https://oss.javaguide.cn/java-guide-blog/16d5ec47609818fc.jpeg)

아래 그림은 IDEA 플러그인 `jclasslib`로 본 것이며, Class 파일 구조를 더 직관적으로 볼 수 있습니다.

![](https://oss.javaguide.cn/java-guide-blog/image-20210401170711475.png)

`jclasslib`를 사용하면 특정 클래스에 대응하는 바이트코드 파일을 직관적으로 볼 수 있을 뿐 아니라, 클래스의 기본 정보, 상수 풀, 인터페이스, 속성, 함수 등의 정보도 볼 수 있습니다.

이제 Class 파일 구조에 포함된 구성 요소들을 자세히 살펴보겠습니다.

### 매직 넘버(Magic Number)

```java
    u4             magic; //Class 파일의 식별자
```

모든 Class 파일의 처음 4바이트를 매직 넘버(Magic Number)라고 하며, 유일한 역할은 **이 파일이 가상 머신이 받아들일 수 있는 Class 파일인지 확인하는 것** 입니다. Java 사양은 매직 넘버를 고정 값인 0xCAFEBABE로 정하고 있습니다. 읽어 들인 파일이 이 매직 넘버로 시작하지 않으면 Java 가상 머신은 그 파일의 로딩을 거부합니다.

### Class 파일 버전 번호(Minor&Major Version)

```java
    u2             minor_version;//Class의 마이너 버전 번호
    u2             major_version;//Class의 메이저 버전 번호
```

매직 넘버 바로 뒤의 네 바이트에는 Class 파일의 버전 번호가 저장됩니다. 5번째와 6번째 바이트는 **마이너 버전 번호**, 7번째와 8번째 바이트는 **메이저 버전 번호** 입니다.

Java가 메이저 버전(예: Java 8, Java 9)을 릴리스할 때마다 메이저 버전 번호가 1씩 증가합니다. `javap -v` 명령으로 Class 파일의 버전 번호 정보를 빠르게 확인할 수 있습니다.

상위 버전의 Java 가상 머신은 하위 버전 컴파일러가 생성한 Class 파일을 실행할 수 있지만, 하위 버전의 Java 가상 머신은 상위 버전 컴파일러가 생성한 Class 파일을 실행할 수 없습니다. 따라서 실제 개발에서는 개발에 사용하는 JDK 버전과 운영 환경의 JDK 버전을 일치시켜야 합니다.

### 상수 풀(Constant Pool)

```java
    u2             constant_pool_count;//상수 풀의 개수
    cp_info        constant_pool[constant_pool_count-1];//상수 풀
```

메이저/마이너 버전 번호 바로 뒤에는 상수 풀이 옵니다. 상수 풀의 항목 수는 `constant_pool_count-1`입니다(**상수 풀 카운터는 1부터 센며, 0번째 항목을 비워 둔 것에는 특별한 이유가 있습니다. 인덱스 값 0은 "어떤 상수 풀 항목도 참조하지 않음"을 뜻합니다**).

상수 풀에는 주로 두 가지 상수, 즉 리터럴과 심볼릭 참조가 저장됩니다. 리터럴은 Java 언어 수준의 상수 개념에 가까우며, 텍스트 문자열이나 final로 선언된 상수 값 등이 해당합니다. 심볼릭 참조는 컴파일 이론 쪽 개념이며, 다음 세 종류의 상수를 포함합니다.

- 클래스와 인터페이스의 정규화된 이름(fully qualified name)
- 필드의 이름과 디스크립터
- 메서드의 이름과 디스크립터

상수 풀의 각 상수 항목은 하나의 테이블입니다. 현재 《Java 가상 머신 사양》은 17종의 상수 풀 테이블을 정의하며, 이들에게는 공통점이 있습니다. **처음에 `u1` 타입의 `tag`가 있어 현재 상수의 타입을 식별한다는 점입니다.**

|               타입               | 태그(tag) |          설명          |
| :------------------------------: | :---------: | :--------------------: |
|        CONSTANT_utf8_info        |      1      |   UTF-8로 인코딩된 문자열   |
|      CONSTANT_Integer_info       |      3      |       정수형 리터럴       |
|       CONSTANT_Float_info        |      4      |      부동 소수점형 리터럴      |
|        CONSTANT_Long_info        |      5      |      long 정수형 리터럴       |
|       CONSTANT_Double_info       |      6      |   배정밀도 부동 소수점형 리터럴   |
|       CONSTANT_Class_info        |      7      |   클래스 또는 인터페이스의 심볼릭 참조   |
|       CONSTANT_String_info       |      8      |    문자열 타입 리터럴    |
|      CONSTANT_FieldRef_info      |      9      |     필드의 심볼릭 참조     |
|     CONSTANT_MethodRef_info      |     10      |   클래스 내 메서드의 심볼릭 참조   |
| CONSTANT_InterfaceMethodRef_info |     11      |  인터페이스 내 메서드의 심볼릭 참조  |
|    CONSTANT_NameAndType_info     |     12      |  필드 또는 메서드의 심볼릭 참조  |
|     CONSTANT_MethodType_info     |     16      |      메서드 타입 표시      |
|    CONSTANT_MethodHandle_info    |     15      |      메서드 핸들 표시      |
|      CONSTANT_Dynamic_info       |     17      |    동적으로 계산되는 상수 표시    |
|   CONSTANT_InvokeDynamic_info    |     18      | 동적 메서드 호출 지점 표시 |
|       CONSTANT_Module_info       |     19      |        모듈 표시        |
|      CONSTANT_Package_info       |     20      |     모듈 내 패키지 표시     |

`.class` 파일은 `javap -v class클래스명` 명령으로 상수 풀의 정보를 볼 수 있습니다(`javap -v class클래스명-> temp.txt`: 결과를 temp.txt 파일로 출력).

### 접근 플래그(Access Flags)

```java
    u2             access_flags;//Class의 접근 플래그
```

상수 풀이 끝난 직후의 두 바이트는 접근 플래그를 나타냅니다. 이 플래그는 클래스나 인터페이스 수준의 접근 정보를 식별하는 데 쓰이며, 이 Class가 클래스인지 인터페이스인지, `public` 또는 `abstract` 타입인지, 클래스라면 `final`로 선언되었는지 등을 포함합니다.

클래스 접근 및 속성 수식자:

![클래스 접근 및 속성 수식자](https://oss.javaguide.cn/github/javaguide/java/%E8%AE%BF%E9%97%AE%E6%A0%87%E5%BF%97.png)

`Employee` 클래스를 하나 정의했습니다.

```java
package top.snailclimb.bean;
public class Employee {
   ...
}
```

`javap -v class클래스명` 명령으로 클래스의 접근 플래그를 확인해 보겠습니다.

![클래스의 접근 플래그 확인](https://oss.javaguide.cn/github/javaguide/java/%E6%9F%A5%E7%9C%8B%E7%B1%BB%E7%9A%84%E8%AE%BF%E9%97%AE%E6%A0%87%E5%BF%97.png)

### 현재 클래스(This Class), 부모 클래스(Super Class), 인터페이스(Interfaces) 인덱스 집합

```java
    u2             this_class;//현재 클래스
    u2             super_class;//부모 클래스
    u2             interfaces_count;//인터페이스 개수
    u2             interfaces[interfaces_count];//클래스 하나가 여러 인터페이스를 구현할 수 있습니다
```

Java 클래스의 상속 관계는 클래스 인덱스, 부모 클래스 인덱스, 인터페이스 인덱스 집합 세 가지로 결정됩니다. 클래스 인덱스, 부모 클래스 인덱스, 인터페이스 인덱스 집합은 순서대로 접근 플래그 뒤에 놓입니다.

클래스 인덱스는 이 클래스의 정규화된 이름을 확정하는 데 쓰이고, 부모 클래스 인덱스는 이 클래스의 부모 클래스의 정규화된 이름을 확정하는 데 쓰입니다. Java 언어는 단일 상속이므로 부모 클래스 인덱스는 하나뿐이며, `java.lang.Object`를 제외한 모든 Java 클래스에는 부모 클래스가 있습니다. 따라서 `java.lang.Object`를 제외한 모든 Java 클래스의 부모 클래스 인덱스는 0이 아닙니다.

인터페이스 인덱스 집합은 이 클래스가 어떤 인터페이스를 구현했는지 기술하며, 구현된 인터페이스들은 `implements`(이 클래스 자체가 인터페이스라면 `extends`) 뒤에 적힌 인터페이스 순서대로 왼쪽에서 오른쪽으로 인터페이스 인덱스 집합에 배열됩니다.

### 필드 테이블 집합(Fields)

```java
    u2             fields_count;//필드 개수
    field_info     fields[fields_count];//클래스 하나가 여러 필드를 가질 수 있습니다
```

필드 테이블(field info)은 인터페이스나 클래스에 선언된 변수를 기술하는 데 쓰입니다. 필드에는 클래스 수준 변수와 인스턴스 변수가 포함되지만, 메서드 내부에 선언된 지역 변수는 포함되지 않습니다.

**field info(필드 테이블)의 구조:**

![필드 테이블의 구조 ](https://oss.javaguide.cn/github/javaguide/java/%E5%AD%97%E6%AE%B5%E8%A1%A8%E7%9A%84%E7%BB%93%E6%9E%84.png)

- **access_flags:** 필드의 접근 범위(`public`, `private`, `protected` 수식자), 인스턴스 변수인지 클래스 변수인지(`static` 수식자), 직렬화 가능 여부(transient 수식자), 가변성(final), 가시성(volatile 수식자, 메인 메모리에서 강제로 읽고 쓰는지 여부).
- **name_index:** 상수 풀에 대한 참조로, 필드의 이름을 나타냅니다.
- **descriptor_index:** 상수 풀에 대한 참조로, 필드와 메서드의 디스크립터를 나타냅니다.
- **attributes_count:** 필드는 추가 속성을 가질 수 있으며, attributes_count에는 속성의 개수가 저장됩니다.
- **attributes[attributes_count]:** 구체적인 속성의 내용을 저장합니다.

위 정보 중 각 수식자는 모두 불리언 값으로, 어떤 수식자가 있거나 없거나 둘 중 하나이므로 플래그 비트로 표현하기에 적합합니다. 반면 필드의 이름이 무엇인지, 필드가 어떤 데이터 타입으로 정의되었는지는 고정할 수 없으므로 상수 풀의 상수를 참조해서 기술할 수밖에 없습니다.

**필드의 access_flag 값:**

![필드의 access_flag 값](https://oss.javaguide.cn/github/javaguide/java/jvm/class-file-fields-access_flag.png)

### 메서드 테이블 집합(Methods)

```java
    u2             methods_count;//메서드 개수
    method_info    methods[methods_count];//클래스 하나가 여러 메서드를 가질 수 있습니다
```

methods_count는 메서드의 개수를, method_info는 메서드 테이블을 나타냅니다.

Class 파일 저장 형식에서 메서드의 기술 방식은 필드의 기술 방식과 거의 완전히 같습니다. 메서드 테이블의 구조는 필드 테이블과 마찬가지로 접근 플래그, 이름 인덱스, 디스크립터 인덱스, 속성 테이블 집합 항목을 차례로 포함합니다.

**method_info(메서드 테이블)의 구조:**

![메서드 테이블의 구조](https://oss.javaguide.cn/github/javaguide/java/%E6%96%B9%E6%B3%95%E8%A1%A8%E7%9A%84%E7%BB%93%E6%9E%84.png)

**메서드 테이블의 access_flag 값:**

![메서드 테이블의 access_flag 값](https://oss.javaguide.cn/github/javaguide/java/jvm/class-file-methods-access_flag.png)

참고: `volatile` 수식자와 `transient` 수식자는 메서드를 수식할 수 없으므로 메서드 테이블의 접근 플래그에는 이 두 플래그가 없습니다. 대신 `synchronized`, `native`, `abstract` 등의 키워드로 메서드를 수식할 수 있으므로 이 키워드들에 대응하는 플래그가 추가되어 있습니다.

### 속성 테이블 집합(Attributes)

```java
   u2             attributes_count;//이 클래스의 속성 테이블에 있는 속성 수
   attribute_info attributes[attributes_count];//속성 테이블 집합
```

Class 파일, 필드 테이블, 메서드 테이블에는 모두 자신의 속성 테이블 집합을 둘 수 있으며, 특정 상황에만 필요한 정보를 기술하는 데 쓰입니다. Class 파일의 다른 데이터 항목이 요구하는 순서, 길이, 내용과 달리 속성 테이블 집합의 제약은 다소 느슨합니다. 각 속성 테이블이 엄격한 순서를 가질 필요가 없고, 기존 속성 이름과 중복되지만 않으면 누가 구현한 컴파일러든 속성 테이블에 자신이 정의한 속성 정보를 써 넣을 수 있으며, Java 가상 머신은 실행 시 알 수 없는 속성은 무시합니다.

## 참고

- 《실전 Java 가상 머신》(중국어 도서)
- Chapter 4. The class File Format - Java Virtual Machine Specification: <https://docs.oracle.com/javase/specs/jvms/se8/html/jvms-4.html>
- JAVA CLASS 파일 구조 사례 분석(중국어 글)：<https://coolshell.cn/articles/9229.html>
- 《Java 가상 머신 원리 도해》 1.2.2、Class 파일의 상수 풀 상세 해설(상)(중국어 도서)：<https://blog.csdn.net/luanlouis/article/details/39960815>
