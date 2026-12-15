---
title: 데이터 마스킹 방안 정리
description: 휴대폰 번호, 주민등록번호, 은행 카드 등 민감 데이터의 마스킹 규칙과 Hutool 도구를 이용한 구현 방법을 상세히 설명하는 데이터 마스킹 방안입니다.
category: 시스템 설계
tag:
  - 보안
head:
  - - meta
    - name: keywords
      content: 데이터 마스킹,개인정보 보호,휴대폰 번호 마스킹,주민등록번호 마스킹,마스킹 규칙,민감 데이터,테스트 데이터,컴플라이언스
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/security/data-desensitization.md

> 이 글은 [Hutool: 한 줄 코드로 해결하는 데이터 마스킹 - 징둥클라우드 개발자](https://mp.weixin.qq.com/s/1qFWczesU50ndPPLtABHFg) (중국어 글)를 전재하여 보완한 것입니다.

## 데이터 마스킹이란

### 데이터 마스킹의 정의

바이두 백과에서는 데이터 마스킹을 다음과 같이 정의합니다.

> 데이터 마스킹(Data Masking)은 일부 민감한 정보를 마스킹 규칙에 따라 변형함으로써 민감한 개인정보를 안정적으로 보호하는 것을 말합니다. 이렇게 하면 개발, 테스트 및 그 밖의 비운영 환경과 외주 환경에서도 마스킹된 실제 데이터 세트를 안전하게 사용할 수 있습니다. 고객 보안 데이터나 영업상 민감한 데이터가 관련된 경우, 시스템 규칙을 위반하지 않는 범위에서 실제 데이터를 가공해 테스트용으로 제공하며, 주민등록번호, 휴대폰 번호, 카드 번호, 고객 번호 등의 개인정보는 모두 데이터 마스킹이 필요합니다. 데이터베이스 보안 기술 중 하나입니다.

종합하면 데이터 마스킹은 일부 민감한 정보를 마스킹 규칙에 따라 변형해 민감한 개인정보를 안정적으로 보호하는 것입니다.

데이터 마스킹 과정에서는 요구 사항과 상황에 맞게 데이터를 처리하기 위해 보통 서로 다른 알고리즘과 기술을 사용합니다. 예를 들어 주민등록번호는 마스킹 알고리즘(masking)으로 앞 몇 자리만 남기고 나머지 자리를 "X"나 "\*"로 대체할 수 있습니다. 이름은 가명화(pseudonymization) 알고리즘으로 실제 이름을 무작위로 생성한 가명으로 바꿀 수 있습니다.

### 자주 쓰는 마스킹 규칙

자주 쓰는 마스킹 규칙은 민감한 데이터를 처리하고 저장할 때 그 안전성을 보호하기 위해 데이터를 변환하거나 수정하는 규칙입니다.

다음은 대표적인 마스킹 규칙입니다.

- 치환(자주 사용): 민감한 데이터의 특정 문자나 문자열을 다른 문자로 바꿉니다. 예를 들어 신용카드 번호의 가운데 몇 자리를 별표(\*)나 다른 문자로 바꿉니다.
- 삭제: 민감한 데이터의 일부 내용을 무작위로 삭제합니다. 예를 들어 전화번호의 임의의 3자리 숫자를 삭제합니다.
- 재배열: 원본 데이터의 일부 문자나 필드의 순서를 섞습니다. 예를 들어 주민등록번호의 임의 자리끼리 서로 바꿉니다.
- 노이즈 추가: 데이터에 일부 오차나 노이즈를 주입해 마스킹 효과를 얻습니다. 예를 들어 민감한 데이터에 무작위로 생성한 문자를 추가합니다.
- 암호화 또는 토큰화(자주 사용): 원문을 복원해야 할 때는 무결성 보호가 포함된 암호화 알고리즘을 사용할 수 있고, 원문을 복원할 필요가 없을 때는 용도에 따라 절단(Truncation), 토큰화 또는 별도의 키를 쓰는 HMAC을 선택할 수 있습니다. MD5, SHA-256 같은 해시 함수는 암호화 알고리즘이 아니며, 은행 카드 번호처럼 구조화된 데이터에 키 없이 해시를 바로 적용하면 전수 대입(Enumeration)으로 복원될 수도 있습니다. 자주 쓰는 암호화 알고리즘 정리는 이 글을 참고하세요: <https://javaguide.cn/system-design/security/encryption-algorithms.html>.
- ……

## 자주 쓰는 마스킹 도구

### Hutool

Hutool은 Java 기본 유틸리티 라이브러리로, 파일, 스트림, 암복호화, 인코딩 변환, 정규식, 스레드, XML 등 JDK 메서드를 래핑해 다양한 Util 클래스를 구성하며, 다음 컴포넌트도 함께 제공합니다.

|        모듈        |                                     소개                                      |
| :----------------: | :---------------------------------------------------------------------------: |
|     hutool-aop     |             JDK 동적 프록시 래핑, IOC 없이도 사용할 수 있는 AOP 지원              |
| hutool-bloomFilter |                  블룸 필터, 여러 Hash 알고리즘 기반 블룸 필터 제공                  |
|    hutool-cache    |                                 간단한 캐시 구현                                  |
|    hutool-core     |                  핵심 모듈, Bean 조작, 날짜, 각종 Util 등 포함                  |
|    hutool-cron     |              스케줄 작업 모듈, Crontab 표현식과 유사한 스케줄 작업 제공              |
|   hutool-crypto    |              암복호화 모듈, 대칭/비대칭/다이제스트 알고리즘 래핑 제공              |
|     hutool-db      |               JDBC를 래핑한 데이터 조작, ActiveRecord 사상 기반               |
|     hutool-dfa     |                       DFA 모델 기반 다중 키워드 검색                        |
|    hutool-extra    | 확장 모듈, 서드파티 래핑(템플릿 엔진, 메일, Servlet, QR 코드, Emoji, FTP, 형태소 분석 등) |
|    hutool-http     |                 HttpUrlConnection 기반 Http 클라이언트 래핑                 |
|     hutool-log     |                      로그 구현체를 자동 식별하는 로그 퍼사드                      |
|   hutool-script    |                    스크립트 실행 래핑, 예: Javascript                    |
|   hutool-setting   |            더 강력한 Setting 설정 파일 및 Properties 래핑            |
|   hutool-system    |                  시스템 파라미터 호출 래핑(JVM 정보 등)                  |
|    hutool-json     |                                   JSON 구현                                   |
|   hutool-captcha   |                              이미지 인증 코드 구현                              |
|     hutool-poi     |                     POI의 Excel 및 Word 처리를 위한 래핑                     |
|   hutool-socket    |                Java NIO 및 AIO 기반 Socket 래핑                |
|     hutool-jwt     |                    JSON Web Token (JWT) 래핑 구현                     |

필요에 따라 모듈을 개별적으로 가져올 수도 있고, `hutool-all`로 모든 모듈을 한 번에 가져올 수도 있습니다. 이 글에서 사용하는 데이터 마스킹 도구는 `hutool.core` 모듈에 있습니다.

현재 최신 버전의 Hutool이 지원하는 마스킹 데이터 유형은 다음과 같으며, 흔히 쓰이는 민감 정보를 대부분 포함합니다.

1. 사용자 id
2. 중국어 이름
3. 주민등록번호(신분증 번호)
4. 유선 전화번호
5. 휴대폰 번호
6. 주소
7. 이메일
8. 비밀번호
9. 중국 본토 차량 번호판(일반 차량, 신에너지 차량 포함)
10. 은행 카드

#### 한 줄 코드로 마스킹 구현

Hutool이 제공하는 마스킹 메서드는 다음 그림과 같습니다.

![](https://oss.javaguide.cn/github/javaguide/system-design/security/2023-08-01-10-2119fnVCIDozqHgRGx.png)

참고: Hutool의 마스킹은 민감 정보를 \*로 대체하며, 구체적인 구현은 StrUtil.hide 메서드에 있습니다. 마스킹 기호를 직접 지정하고 싶다면 Hutool 소스 코드를 복사해 다시 구현하면 됩니다.

여기서는 휴대폰 번호, 은행 카드 번호, 주민등록번호, 비밀번호 정보의 마스킹을 예로 들겠습니다. 다음은 해당 테스트 코드입니다.

```java
import cn.hutool.core.util.DesensitizedUtil;
import org.junit.Test;
import org.springframework.boot.test.context.Spring BootTest;

/**
 *
 * @description: Hutool로 데이터 마스킹 구현
 */
@Spring BootTest
public class HuToolDesensitizationTest {

    @Test
    public void testPhoneDesensitization(){
        String phone="13723231234";
        System.out.println(DesensitizedUtil.mobilePhone(phone)); //출력: 137****1234
    }
    @Test
    public void testBankCardDesensitization(){
        String bankCard="6217000130008255666";
        System.out.println(DesensitizedUtil.bankCard(bankCard)); //출력: 6217 **** **** *** 5666
    }

    @Test
    public void testIdCardNumDesensitization(){
        String idCardNum="411021199901102321";
        //앞 4자리와 뒤 2자리만 표시
        System.out.println(DesensitizedUtil.idCardNum(idCardNum,4,2)); //출력: 4110************21
    }
    @Test
    public void testPasswordDesensitization(){
        String password="www.jd.com_35711";
        System.out.println(DesensitizedUtil.password(password)); //출력: ****************
    }
}
```

이상이 Hutool이 제공하는 유틸리티 클래스를 사용한 데이터 마스킹입니다.

특히 주의할 점이 있습니다. 비밀번호는 "마스킹한 뒤에도 계속 표시하거나 저장할 수 있는" 일반 필드가 아닙니다. 비밀번호는 서버 진입 시점에 가능한 한 빨리 전용 비밀번호 해시 알고리즘으로 처리해야 하며, 평문으로 저장하거나 반환하거나 로그에 기록해서는 안 됩니다. 여기의 `password()`는 문자열 전체를 `*`로 바꾼다는 뜻일 뿐이며, 비밀번호 해시를 대체할 수 없습니다.

#### Jackson과 함께 애너테이션 방식으로 마스킹 구현

이제 데이터 마스킹 유틸리티 클래스가 있지만, 프런트엔드에 데이터를 표시해야 하는 곳이 많다면 모든 곳에서 유틸리티 클래스를 호출할 수는 없습니다. 그러면 코드가 너무 중복되기 때문입니다. 그렇다면 애너테이션 방식으로 우아하게 데이터 마스킹을 처리하려면 어떻게 해야 할까요?

프로젝트가 Spring Boot 기반 웹 프로젝트라면 Spring Boot에 내장된 Jackson의 커스텀 직렬화를 활용할 수 있습니다. 구현 원리는 json을 직렬화해 프런트엔드에 렌더링할 때 마스킹을 수행하는 것입니다.

**1단계: 마스킹 전략 Enum**

```java
/**
 * @author
 * @description: 마스킹 전략 Enum
 */
public enum DesensitizationTypeEnum {
    //사용자 정의
    MY_RULE,
    //사용자 id
    USER_ID,
    //중국어 이름
    CHINESE_NAME,
    //주민등록번호
    ID_CARD,
    //유선 전화번호
    FIXED_PHONE,
    //휴대폰 번호
    MOBILE_PHONE,
    //주소
    ADDRESS,
    //이메일
    EMAIL,
    //비밀번호
    PASSWORD,
    //중국 본토 차량 번호판(일반 차량, 신에너지 차량 포함)
    CAR_LICENSE,
    //은행 카드
    BANK_CARD
}
```

위 코드는 지원하는 마스킹 유형을 나타냅니다.

**2단계: 마스킹용 Desensitization 애너테이션 정의**

- `@Retention (RetentionPolicy.RUNTIME)`: 런타임에 유효합니다.
- `@Target (ElementType.FIELD)`: 필드에 사용할 수 있습니다.
- `@JacksonAnnotationsInside`: 이 애너테이션을 들여다보면 메타 애너테이션으로, 다른 애너테이션을 묶어서 함께 사용하게 해 줍니다.
- `@JsonSerialize`: 앞에서 언급했듯이 이 애너테이션은 직렬화를 커스터마이징할 수 있게 하며, 애너테이션, 메서드, 필드, 클래스 등에 사용할 수 있고 런타임에 유효합니다. 제공된 직렬화 클래스에서 오버라이드한 메서드에 따라 커스텀 직렬화가 이루어집니다.

```java
/**
 * @author
 */
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@JacksonAnnotationsInside
@JsonSerialize(using = DesensitizationSerialize.class)
public @interface Desensitization {
    /**
     * 마스킹 데이터 유형, MY_RULE일 때 startInclude와 endExclude가 적용됨
     */
    DesensitizationTypeEnum type() default DesensitizationTypeEnum.MY_RULE;

    /**
     * 마스킹 시작 위치(포함)
     */
    int startInclude() default 0;

    /**
     * 마스킹 종료 위치(미포함)
     */
    int endExclude() default 0;
}
```

참고: 사용자 정의 마스킹 Enum인 `MY_RULE`을 사용할 때만 시작 위치와 종료 위치가 적용됩니다.

**3단계: 사용자 정의 직렬화 클래스 생성**

이 단계가 데이터 마스킹 구현의 핵심입니다. 사용자 정의 직렬화 클래스는 `JsonSerializer`를 상속하고 `ContextualSerializer` 인터페이스를 구현하며 두 메서드를 오버라이드합니다.

```java
/**
 * @author
 * @description: 사용자 정의 직렬화 클래스
 */
@AllArgsConstructor
@NoArgsConstructor
public class DesensitizationSerialize extends JsonSerializer<String> implements ContextualSerializer {
    private DesensitizationTypeEnum type;

    private Integer startInclude;

    private Integer endExclude;

    @Override
    public void serialize(String str, JsonGenerator jsonGenerator, SerializerProvider serializerProvider) throws IOException {
        switch (type) {
            // 사용자 정의 유형 마스킹
            case MY_RULE:
                jsonGenerator.writeString(CharSequenceUtil.hide(str, startInclude, endExclude));
                break;
            // userId 마스킹
            case USER_ID:
                jsonGenerator.writeString(String.valueOf(DesensitizedUtil.userId()));
                break;
            // 중국어 이름 마스킹
            case CHINESE_NAME:
                jsonGenerator.writeString(DesensitizedUtil.chineseName(String.valueOf(str)));
                break;
            // 주민등록번호 마스킹
            case ID_CARD:
                jsonGenerator.writeString(DesensitizedUtil.idCardNum(String.valueOf(str), 1, 2));
                break;
            // 유선 전화번호 마스킹
            case FIXED_PHONE:
                jsonGenerator.writeString(DesensitizedUtil.fixedPhone(String.valueOf(str)));
                break;
            // 휴대폰 번호 마스킹
            case MOBILE_PHONE:
                jsonGenerator.writeString(DesensitizedUtil.mobilePhone(String.valueOf(str)));
                break;
            // 주소 마스킹
            case ADDRESS:
                jsonGenerator.writeString(DesensitizedUtil.address(String.valueOf(str), 8));
                break;
            // 이메일 마스킹
            case EMAIL:
                jsonGenerator.writeString(DesensitizedUtil.email(String.valueOf(str)));
                break;
            // 비밀번호 마스킹
            case PASSWORD:
                jsonGenerator.writeString(DesensitizedUtil.password(String.valueOf(str)));
                break;
            // 중국 차량 번호판 마스킹
            case CAR_LICENSE:
                jsonGenerator.writeString(DesensitizedUtil.carLicense(String.valueOf(str)));
                break;
            // 은행 카드 마스킹
            case BANK_CARD:
                jsonGenerator.writeString(DesensitizedUtil.bankCard(String.valueOf(str)));
                break;
            default:
        }

    }

    @Override
    public JsonSerializer<?> createContextual(SerializerProvider serializerProvider, BeanProperty beanProperty) throws JsonMappingException {
        if (beanProperty != null) {
            // 데이터 유형이 String 타입인지 확인
            if (Objects.equals(beanProperty.getType().getRawClass(), String.class)) {
                // 정의된 애너테이션 가져오기
                Desensitization desensitization = beanProperty.getAnnotation(Desensitization.class);
                // null인 경우
                if (desensitization == null) {
                    desensitization = beanProperty.getContextAnnotation(Desensitization.class);
                }
                // null이 아닌 경우
                if (desensitization != null) {
                    // 정의한 직렬화 클래스의 인스턴스를 생성해 반환. 인자는 애너테이션에 정의된 type, 시작 위치, 종료 위치.
                    return new DesensitizationSerialize(desensitization.type(), desensitization.startInclude(),
                            desensitization.endExclude());
                }
            }

            return serializerProvider.findValueSerializer(beanProperty.getType(), beanProperty);
        }
        return serializerProvider.findNullValueSerializer(null);
    }
}
```

위 세 단계를 거치면 애너테이션을 통한 데이터 마스킹 구현이 끝났습니다. 이제 테스트해 보겠습니다.

먼저 테스트할 pojo를 정의하고, 해당 필드에 마스킹 전략을 추가합니다.

```java
/**
 *
 * @description:
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TestPojo {

    private String userName;

    @Desensitization(type = DesensitizationTypeEnum.MOBILE_PHONE)
    private String phone;

    @Desensitization(type = DesensitizationTypeEnum.MY_RULE, startInclude = 0, endExclude = 2)
    private String address;
}
```

다음으로 테스트용 controller를 작성합니다.

```java
@RestController
public class TestController {

    @RequestMapping("/test")
    public TestPojo testDesensitization(){
        TestPojo testPojo = new TestPojo();
        testPojo.setUserName("나는 사용자 이름");
        testPojo.setAddress("지구 중국-베이징시 퉁저우구 징둥 본사 2호 건물");
        testPojo.setPhone("13782946666");
        return testPojo;
    }

}
```

![](https://oss.javaguide.cn/github/javaguide/system-design/security/2023-08-02-16-497DdCBy8vbf2D69g.png)

데이터 마스킹이 성공적으로 구현된 것을 확인할 수 있습니다.

### Apache ShardingSphere

ShardingSphere는 오픈 소스 분산 데이터베이스 미들웨어 솔루션으로 이루어진 생태계이며, 서로 독립적인 제품인 Sharding-JDBC, Sharding-Proxy, Sharding-Sidecar(계획 중) 3가지로 구성됩니다. 이들은 모두 표준화된 데이터 샤딩, 분산 트랜잭션, 데이터베이스 거버넌스 기능을 제공합니다.

Apache ShardingSphere에는 데이터 마스킹 모듈이 있으며, 이 모듈에는 자주 쓰는 데이터 마스킹 기능이 통합되어 있습니다. 기본 원리는 사용자가 입력한 SQL을 파싱해 가로채고, 사용자의 마스킹 설정에 따라 SQL을 재작성하여 원문 필드의 암호화와 암호화된 필드의 복호화를 구현하는 것입니다. 이를 통해 사용자가 의식하지 못하는 암복호화 저장과 조회를 구현합니다.

Apache ShardingSphere를 사용하면 데이터 마스킹 과정을 자동화하고 투명하게 처리할 수 있어 사용자가 마스킹의 내부 구현 세부 사항을 신경 쓸 필요가 없습니다. 또한 내장 및 서드파티(AKS) 마스킹 전략을 여러 가지 제공하므로 간단한 설정만으로 사용할 수 있습니다.

공식 문서 주소: <https://shardingsphere.apache.org/document/4.1.1/cn/features/orchestration/encrypt/>.

### FastJSON

웹 프로젝트를 개발할 때는 Spring 기본 직렬화 도구 외에 FastJson도 Spring Web Restful 인터페이스 직렬화 도구로 흔히 사용됩니다.

FastJSON으로 데이터 마스킹을 구현하는 방식은 크게 두 가지입니다.

- `@JSONField` 애너테이션 기반 구현: 마스킹용 직렬화 클래스를 직접 정의한 다음, 마스킹이 필요한 필드의 `@JSONField`에서 `serializeUsing`으로 우리가 정의한 직렬화 타입을 지정하면 됩니다.
- 직렬화 필터 기반 구현: `ValueFilter` 인터페이스를 구현하고 `process` 메서드를 오버라이드해 사용자 정의 마스킹을 완성한 다음, JSON 변환 시 사용자 정의 변환 전략을 사용합니다. 구체적인 구현은 이 글을 참고하세요: <https://juejin.cn/post/7067916686141161479>.

### Mybatis-Mate

먼저 MyBatis, MyBatis-Plus, Mybatis-Mate 세 가지의 관계를 소개합니다.

- MyBatis는 우수한 영속성 계층 프레임워크로, 사용자 정의 SQL, 스토어드 프로시저, 고급 매핑을 지원합니다.
- MyBatis-Plus는 MyBatis의 확장 도구로, 영속성 계층 개발 작업을 크게 단순화합니다.
- Mybatis-Mate는 MyBatis-Plus를 위한 엔터프라이즈급 모듈로, 데이터를 더 민첩하고 우아하게 처리하기 위한 것입니다. 다만 사용 전에 라이선스 코드(유료)를 설정해야 합니다.

Mybatis-Mate는 민감어 마스킹을 지원하며, 휴대폰 번호, 이메일, 은행 카드 번호 등 자주 쓰는 마스킹 규칙 9가지가 내장되어 있습니다.

```java
@FieldSensitive("testStrategy")
private String username;

@Configuration
public class SensitiveStrategyConfig {

    /**
     * 마스킹 전략 주입
     */
    @Bean
    public ISensitiveStrategy sensitiveStrategy() {
        // 사용자 정의 testStrategy 유형 마스킹 처리
        return new SensitiveStrategy().addStrategy("testStrategy", t -> t + "***test***");
    }
}

// 마스킹 해제 처리 건너뛰기, 편집 시나리오에서 사용
RequestDataTransfer.skipSensitive();
```

### MyBatis-Flex

MybatisPlus와 비슷하게 MyBatis-Flex도 MyBatis 확장 프레임워크입니다. MyBatis-Flex 역시 데이터 마스킹 기능을 제공하며 무료로 사용할 수 있습니다.

MyBatis-Flex는 `@ColumnMask()` 애너테이션과 내장 마스킹 규칙 9가지를 제공해 바로 사용할 수 있습니다.

```java
/**
 * 내장된 데이터 마스킹 방식
 */
public class Masks {
    /**
     * 휴대폰 번호 마스킹
     */
    public static final String MOBILE = "mobile";
    /**
     * 유선 전화번호 마스킹
     */
    public static final String FIXED_PHONE = "fixed_phone";
    /**
     * 주민등록번호 마스킹
     */
    public static final String ID_CARD_NUMBER = "id_card_number";
    /**
     * 중국어 이름 마스킹
     */
    public static final String CHINESE_NAME = "chinese_name";
    /**
     * 주소 마스킹
     */
    public static final String ADDRESS = "address";
    /**
     * 이메일 마스킹
     */
    public static final String EMAIL = "email";
    /**
     * 비밀번호 마스킹
     */
    public static final String PASSWORD = "password";
    /**
     * 차량 번호판 마스킹
     */
    public static final String CAR_LICENSE = "car_license";
    /**
     * 은행 카드 번호 마스킹
     */
    public static final String BANK_CARD_NUMBER = "bank_card_number";
    //...
}
```

사용 예시:

```java
@Table("tb_account")
public class Account {

    @Id(keyType = KeyType.Auto)
    private Long id;

    @ColumnMask(Masks.CHINESE_NAME)
    private String userName;

    @ColumnMask(Masks.EMAIL)
    private String email;

}
```

이런 내장 마스킹 규칙이 요구 사항에 맞지 않는다면 직접 마스킹 규칙을 정의할 수도 있습니다.

1. `MaskManager`로 새 마스킹 규칙을 등록합니다.

```java
MaskManager.registerMaskProcessor("사용자 정의 규칙 이름"
        , data -> {
            return data;
        })
```

2. 사용자 정의 마스킹 규칙을 사용합니다.

```java
@Table("tb_account")
public class Account {

    @Id(keyType = KeyType.Auto)
    private Long id;

    @ColumnMask("사용자 정의 규칙 이름")
    private String userName;
}
```

또한 편집 페이지에 들어가 사용자 데이터를 수정하는 경우처럼 마스킹 해제 처리를 건너뛰어야 하는 시나리오도 MyBatis-Flex가 지원합니다.

1. **`MaskManager#execWithoutMask`**(권장): 이 메서드는 템플릿 메서드 디자인 패턴을 사용하며, 마스킹 처리를 건너뛰고 관련 로직을 실행한 뒤 자동으로 마스킹 처리를 복원하도록 보장합니다.
2. **`MaskManager#skipMask`**: 마스킹 처리를 건너뜁니다.
3. **`MaskManager#restoreMask`**: 마스킹 처리를 복원해 이후 작업에서도 계속 마스킹 로직이 적용되도록 합니다.

`MaskManager#execWithoutMask` 메서드의 구현은 다음과 같습니다.

```java
public static <T> T execWithoutMask(Supplier<T> supplier) {
    try {
        skipMask();
        return supplier.get();
    } finally {
        restoreMask();
    }
}
```

`MaskManager`의 `skipMask`와 `restoreMask` 메서드는 보통 짝지어 사용하며, `try{...}finally{...}` 패턴을 권장합니다.

## 정리

이 글에서는 주로 다음 내용을 소개했습니다.

- 데이터 마스킹의 정의: 데이터 마스킹은 일부 민감한 정보를 마스킹 규칙에 따라 변형해 민감한 개인정보를 안정적으로 보호하는 것입니다.
- 자주 쓰는 마스킹 규칙: 치환, 삭제, 재배열, 노이즈 추가, 암호화.
- 자주 쓰는 마스킹 도구: Hutool, Apache ShardingSphere, FastJSON, Mybatis-Mate, MyBatis-Flex.

## 참고

- OWASP Cryptographic Storage Cheat Sheet：<https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html>
- PCI SSC FAQ 1492 - PAN masking：<https://www.pcisecuritystandards.org/faqs/1492/>
- Hutool 공식 사이트 (중국어 문서)： <https://hutool.cn/docs/#/>
- 사용자 정의 데이터 마스킹 이야기 (중국어 글)：<https://juejin.cn/post/7046567603971719204>
- FastJSON으로 데이터 마스킹 구현 (중국어 글)：<https://juejin.cn/post/7067916686141161479>
