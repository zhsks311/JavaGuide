---
title: Java 직렬화 상세 설명
description: Java 직렬화와 역직렬화 메커니즘을 깊이 있게 분석합니다. Serializable 인터페이스, transient 키워드, serialVersionUID의 역할, 직렬화 프로토콜 선택, RPC·캐시 등 활용 시나리오를 상세히 설명합니다.
category: Java
tag:
  - Java 기초
head:
  - - meta
    - name: keywords
      content: Java 직렬화,역직렬화,Serializable 인터페이스,transient 키워드,serialVersionUID,직렬화 프로토콜,객체 영속화
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/basis/serialization.md

## 직렬화와 역직렬화란?

Java 객체를 영속화해야 하는 경우, 예를 들어 Java 객체를 파일에 저장하거나 네트워크로 Java 객체를 전송해야 하는 경우에는 모두 직렬화가 필요합니다.

간단히 말하면 다음과 같습니다.

- **직렬화**: 데이터 구조나 객체를 저장하거나 전송할 수 있는 형태로 변환하는 것입니다. 보통 바이너리 바이트 스트림이지만 JSON, XML 같은 텍스트 형식일 수도 있습니다.
- **역직렬화**: 직렬화 과정에서 생성된 데이터를 원래의 데이터 구조나 객체로 변환하는 과정입니다.

Java처럼 객체 지향 프로그래밍 언어에서는 직렬화하는 대상이 모두 객체(Object), 즉 인스턴스화된 클래스(Class)입니다. 하지만 C++처럼 반쪽짜리 객체 지향 언어에서는 struct(구조체)가 데이터 구조 타입을 정의하고, class가 객체 타입에 대응합니다.

다음은 직렬화와 역직렬화의 대표적인 활용 시나리오입니다.

- 객체를 네트워크로 전송하기 전(예: 원격 메서드 호출 RPC를 할 때)에는 먼저 직렬화해야 하고, 직렬화된 객체를 받은 뒤에는 역직렬화해야 합니다.
- 객체를 파일에 저장하기 전에는 직렬화가 필요하고, 파일에서 객체를 읽어 올 때는 역직렬화가 필요합니다.
- 객체를 데이터베이스(예: Redis)에 저장하기 전에는 직렬화가 필요하고, 캐시 데이터베이스에서 객체를 읽어 올 때는 역직렬화가 필요합니다.
- 객체를 장기간 보관하거나 컴포넌트 간에 전달해야 하는 바이트 표현으로 바꿀 때는 보통 직렬화가 필요합니다. 일반적인 Java 객체를 JVM 메모리 안에서 사용하는 데에는 직렬화가 필요하지 않습니다.

위키백과는 직렬화를 다음과 같이 소개합니다.

> **직렬화**(serialization)는 컴퓨터 과학의 데이터 처리에서, 데이터 구조나 객체 상태를 (파일로 저장하거나, 버퍼에 저장하거나, 네트워크로 전송하는 등) 사용 가능한 형식으로 변환하여, 이후 같은 컴퓨터 환경 또는 다른 컴퓨터 환경에서 원래의 상태를 복원할 수 있게 하는 과정을 말합니다. 직렬화 형식에 따라 바이트를 다시 얻으면 원본 객체와 의미상 동일한 복사본을 만드는 데 사용할 수 있습니다. 많은 객체, 예를 들어 참조를 많이 사용하는 복잡한 객체의 경우 이러한 직렬화 복원 과정은 쉽지 않습니다. 객체 지향에서의 객체 직렬화는 원본 객체와 관련된 함수까지 포괄하지는 않습니다. 이 과정은 객체 마샬링(marshalling)이라고도 합니다. 일련의 바이트에서 데이터 구조를 추출하는 반대 작업은 역직렬화(디시리얼라이제이션, 언마샬링, deserialization, unmarshalling이라고도 함)입니다.

정리하면, **직렬화의 주된 목적은 객체를 네트워크 전송이나 파일 시스템, 데이터베이스, 캐시 등의 매체에 영속화하기에 적합한 표현으로 변환하는 것입니다.**

![](https://oss.javaguide.cn/github/javaguide/a478c74d-2c48-40ae-9374-87aacf05188c.png)

<p style="text-align:right;font-size:13px;color:gray">https://www.corejavaguru.com/java/serialization/interview-questions-1</p>

**직렬화 프로토콜은 TCP/IP 4계층 모델의 어느 계층에 해당할까요?**

네트워크 통신의 양쪽은 반드시 같은 프로토콜을 채택하고 지켜야 합니다. TCP/IP 4계층 모델은 다음과 같은데, 직렬화 프로토콜은 어느 계층에 속할까요?

1. 애플리케이션 계층
2. 전송 계층
3. 네트워크 계층
4. 네트워크 인터페이스 계층

![TCP/IP 4계층 모델](https://oss.javaguide.cn/github/javaguide/cs-basics/network/tcp-ip-4-model.png)

위 그림처럼 OSI 7계층 모델에서 표현 계층이 하는 일은 주로 애플리케이션 계층의 사용자 데이터를 처리하여 바이너리 스트림으로 변환하는 것입니다. 반대로는 바이너리 스트림을 애플리케이션 계층의 사용자 데이터로 변환합니다. 이것이 바로 직렬화와 역직렬화에 해당하지 않나요?

OSI 7계층 모델의 애플리케이션 계층, 표현 계층, 세션 계층은 모두 TCP/IP 4계층 모델의 애플리케이션 계층에 대응하므로, 직렬화 프로토콜은 TCP/IP 프로토콜의 애플리케이션 계층의 일부입니다.

## 대표적인 직렬화 프로토콜에는 무엇이 있나요?

JDK에 내장된 직렬화 방식은 직렬화 효율이 낮고 보안 문제가 있어서 보통 사용하지 않습니다. 비교적 자주 쓰이는 직렬화 프로토콜로는 Hessian, Kryo, Protobuf, ProtoStuff가 있으며, 모두 바이너리 기반의 직렬화 프로토콜입니다.

JSON이나 XML 같은 것은 텍스트 계열 직렬화 방식입니다. 가독성은 비교적 좋지만 성능이 떨어지기 때문에 보통 선택하지 않습니다.

### JDK 내장 직렬화 방식

JDK 내장 직렬화는 `java.io.Serializable` 인터페이스만 구현하면 됩니다.

```java
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Builder
@ToString
public class RpcRequest implements Serializable {
    private static final long serialVersionUID = 1905122041950251207L;
    private String requestId;
    private String interfaceName;
    private String methodName;
    private Object[] parameters;
    private Class<?>[] paramTypes;
    private RpcMessageTypeEnum rpcMessageTypeEnum;
}
```

**serialVersionUID는 어떤 역할을 하나요?**

직렬화 번호 `serialVersionUID`는 버전 관리 역할을 합니다. 역직렬화할 때 스트림에 들어 있는 `serialVersionUID`가 현재 클래스의 `serialVersionUID`와 일치하는지 검사하며, 일치하지 않으면 `InvalidClassException`이 발생합니다. 직렬화하는 모든 클래스에 `serialVersionUID`를 직접 지정하기를 강력히 권장합니다. 명시적으로 선언하지 않으면 직렬화 런타임이 클래스 구조를 바탕으로 기본값을 계산하며, 컴파일러가 필드를 생성하는 것이 아닙니다.

**serialVersionUID는 static 변수로 선언되어 있는데, 왜 "직렬화"되나요?**

~~`static`으로 선언된 변수는 정적 변수로 메서드 영역에 있으며, 그 자체로는 직렬화되지 않습니다. `static` 변수는 객체가 아니라 클래스에 속합니다. 역직렬화한 뒤 `static` 변수의 값은 마치 객체에 기본값으로 부여된 것처럼 보이기 때문에 `static` 변수가 직렬화된 것처럼 보이지만, 실제로는 착각일 뿐입니다.~~

**🐛 정정 (참고: [issue#2174](https://github.com/Snailclimb/JavaGuide/issues/2174))**:

일반적으로 `static` 변수는 클래스에 속하고 개별 객체 인스턴스에는 속하지 않으므로, 객체 직렬화 데이터 스트림에 포함되지 않습니다. 직렬화는 객체의 상태(즉 인스턴스 변수의 값)를 저장합니다. 그러나 `serialVersionUID`는 예외로, `serialVersionUID`의 직렬화는 특별하게 처리됩니다. 핵심은 `serialVersionUID`가 객체 상태의 일부로 직렬화되는 것이 아니라, 직렬화 메커니즘 자체가 특별한 "지문" 또는 "버전 번호"로 사용한다는 점입니다.

객체가 직렬화될 때 `serialVersionUID`는 직렬화된 바이너리 스트림에 기록됩니다(`static` 변수 자체의 상태를 저장하는 것이 아니라 버전 번호를 저장하는 것에 가깝습니다). 역직렬화할 때도 이를 파싱하여 일치 여부를 판단함으로써 직렬화된 객체의 버전 일관성을 검증합니다. 둘이 일치하지 않으면 역직렬화 과정에서 `InvalidClassException`이 발생합니다. 이는 보통 직렬화된 클래스의 정의가 변경되어 더 이상 호환되지 않을 수 있음을 의미하기 때문입니다.

공식 설명은 다음과 같습니다.

> A serializable class can declare its own serialVersionUID explicitly by declaring a field named `"serialVersionUID"` that must be `static`, `final`, and of type `long`;
>
> `serialVersionUID`를 명시적으로 지정하려면, 클래스에서 `static`과 `final` 키워드로 `long` 타입 변수를 선언해야 하며, 변수 이름은 반드시 `"serialVersionUID"`여야 합니다.

즉 `serialVersionUID` 자체는(static 변수로서) 객체 상태로 직렬화되지 않는 것이 맞습니다. 하지만 그 값은 Java 직렬화 메커니즘에서 특별하게 처리됩니다. 버전 식별자로서 읽혀 직렬화 스트림에 기록되고, 역직렬화할 때 버전 호환성 검사에 쓰입니다.

**일부 필드를 직렬화하고 싶지 않다면 어떻게 하나요?**

직렬화하고 싶지 않은 변수에는 `transient` 키워드를 사용할 수 있습니다.

`transient` 키워드의 역할은 이 키워드로 선언된 인스턴스 변수가 직렬화되는 것을 막는 것입니다. 객체가 역직렬화될 때 `transient`로 선언된 변수의 값은 영속화되거나 복원되지 않습니다.

`transient`에 관해 몇 가지 주의할 점이 있습니다.

- `transient`는 변수에만 사용할 수 있으며, 클래스와 메서드에는 사용할 수 없습니다.
- `transient`로 선언된 변수는 역직렬화 후 해당 타입의 기본값으로 설정됩니다. 예를 들어 `int` 타입에 사용했다면 역직렬화 결과는 `0`입니다.
- `static` 변수는 어떤 객체(Object)에도 속하지 않으므로 `transient` 키워드 유무와 상관없이 직렬화되지 않습니다.

**왜 JDK 내장 직렬화를 사용하지 않는 것이 좋을까요?**

JDK 내장 직렬화 방식을 직접 사용하는 일은 거의 없습니다. 주된 이유는 다음과 같습니다.

- **다른 언어 호출을 지원하지 않음** : 다른 언어로 개발된 서비스를 호출하는 경우에는 지원되지 않습니다.
- **낮은 성능**: 다른 직렬화 프레임워크에 비해 성능이 낮습니다. 주된 원인은 직렬화 후의 바이트 배열 크기가 커서 전송 비용이 늘어나기 때문입니다.
- **보안 문제 존재**: 직렬화와 역직렬화 자체에는 문제가 없습니다. 하지만 역직렬화에 입력되는 데이터를 사용자가 제어할 수 있다면, 공격자는 악의적인 입력을 구성하여 역직렬화가 예상하지 못한 객체를 만들게 하고, 그 과정에서 조작된 임의의 코드를 실행할 수 있습니다. 관련 읽을거리: [애플리케이션 보안: JAVA 역직렬화 취약점의 아픔 - Cryin](https://cryin.github.io/blog/secure-development-java-deserialization-vulnerability/)(중국어 글), [Java 역직렬화 보안 취약점은 어떻게 된 일인가? - Monica](https://www.zhihu.com/question/37562657/answer/1916596031)(중국어 글).

### Kryo

Kryo는 고성능 직렬화/역직렬화 도구입니다. 가변 길이 저장 특성을 갖고 바이트코드 생성 메커니즘을 사용하기 때문에 실행 속도가 빠르고 바이트 크기가 작습니다.

또한 Kryo는 이미 매우 성숙한 직렬화 구현으로, Twitter, Groupon, Yahoo, 그리고 Hive, Storm 같은 여러 유명 오픈 소스 프로젝트에서 널리 사용되고 있습니다.

[guide-rpc-framework](https://github.com/Snailclimb/guide-rpc-framework)가 바로 kryo를 사용해 직렬화합니다. 직렬화와 역직렬화 관련 코드는 다음과 같습니다.

```java
/**
 * Kryo serialization class, Kryo serialization efficiency is very high, but only compatible with Java language
 *
 * @author shuang.kou
 * @createTime 2020년 05월 13일 19:29:00
 */
@Slf4j
public class KryoSerializer implements Serializer {

    /**
     * Because Kryo is not thread safe. So, use ThreadLocal to store Kryo objects
     */
    private final ThreadLocal<Kryo> kryoThreadLocal = ThreadLocal.withInitial(() -> {
        Kryo kryo = new Kryo();
        kryo.register(RpcResponse.class);
        kryo.register(RpcRequest.class);
        return kryo;
    });

    @Override
    public byte[] serialize(Object obj) {
        try (ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
             Output output = new Output(byteArrayOutputStream)) {
            Kryo kryo = kryoThreadLocal.get();
            // Object->byte: 객체를 byte 배열로 직렬화
            kryo.writeObject(output, obj);
            kryoThreadLocal.remove();
            return output.toBytes();
        } catch (Exception e) {
            throw new SerializeException("Serialization failed");
        }
    }

    @Override
    public <T> T deserialize(byte[] bytes, Class<T> clazz) {
        try (ByteArrayInputStream byteArrayInputStream = new ByteArrayInputStream(bytes);
             Input input = new Input(byteArrayInputStream)) {
            Kryo kryo = kryoThreadLocal.get();
            // byte->Object: byte 배열에서 객체를 역직렬화
            Object o = kryo.readObject(input, clazz);
            kryoThreadLocal.remove();
            return clazz.cast(o);
        } catch (Exception e) {
            throw new SerializeException("Deserialization failed");
        }
    }

}
```

GitHub 주소: [https://github.com/EsotericSoftware/kryo](https://github.com/EsotericSoftware/kryo).

### Protobuf

Protobuf는 Google에서 나왔으며 성능이 비교적 우수하고 여러 언어를 지원하며 플랫폼에 독립적입니다. 다만 사용할 때 지나치게 번거롭습니다. IDL 파일을 직접 정의하고 그에 대응하는 직렬화 코드를 생성해야 하기 때문입니다. 이 때문에 유연하지는 않지만, 반대로 protobuf에서 직렬화 취약점이 발생할 위험을 피할 수 있습니다.

> Protobuf는 직렬화 형식의 정의, 각 언어용 라이브러리, 그리고 IDL 컴파일러를 포함합니다. 보통은 proto 파일을 정의한 다음, IDL 컴파일러로 필요한 언어로 컴파일합니다.

간단한 proto 파일은 다음과 같습니다.

```protobuf
// protobuf의 버전
syntax = "proto3";
// SearchRequest는 서로 다른 프로그래밍 언어의 해당 객체로 컴파일됩니다. 예를 들어 Java에서는 class, Go에서는 struct가 됩니다
message Person {
  //string 타입 필드
  string name = 1;
  // int 타입 필드
  int32 age = 2;
}
```

GitHub 주소: [https://github.com/protocolbuffers/protobuf](https://github.com/protocolbuffers/protobuf).

### ProtoStuff

Protobuf는 사용성이 떨어지기 때문에, 그 형 격인 Protostuff가 탄생했습니다.

protostuff는 Google protobuf를 기반으로 하되 더 많은 기능과 더 간편한 사용법을 제공합니다. 더 사용하기 쉽다고 해서 ProtoStuff의 성능이 더 나쁜 것은 아닙니다.

GitHub 주소: [https://github.com/protostuff/protostuff](https://github.com/protostuff/protostuff).

### Hessian

Hessian은 경량의, 사용자 정의 기술(description) 방식의 바이너리 RPC 프로토콜입니다. Hessian은 비교적 오래된 직렬화 구현이며, 마찬가지로 언어에 독립적입니다.

![](https://oss.javaguide.cn/github/javaguide/8613ec4c-bde5-47bf-897e-99e0f90b9fa3.png)

Dubbo2.x가 기본으로 사용하는 직렬화 방식은 Hessian2입니다. 다만 Dubbo는 Hessian2를 수정했으며, 전체적인 구조는 거의 비슷합니다.

### 정리

Kryo는 Java 언어 전용 직렬화 방식이면서 성능이 매우 좋습니다. 애플리케이션이 Java 전용이라면 사용을 고려할 수 있으며, Dubbo 공식 사이트의 한 글에서도 운영 환경의 직렬화 방식으로 Kryo를 권장한다고 언급합니다. (글 주소: <https://cn.dubbo.apache.org/zh-cn/docsv2.7/user/serialization/>).

![](https://oss.javaguide.cn/github/javaguide/java/569e541a-22b2-4846-aa07-0ad479f07440-20230814090158124.png)

Protobuf, ProtoStuff, hessian 같은 것들은 모두 언어에 독립적인 직렬화 방식이므로, 다른 언어와의 연동 요구가 있다면 사용을 고려할 수 있습니다.

위에서 소개한 직렬화 방식 외에도 Thrift, Avro 같은 것들이 있습니다.
