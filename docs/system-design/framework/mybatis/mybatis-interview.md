---
title: MyBatis 자주 나오는 면접 질문 정리
description: "MyBatis 면접 질문 상세 해설. 실행 흐름, Mapper 동적 프록시, #{}와 ${}, 동적 SQL, 결과 매핑, 1차/2차 캐시, Executor, 페이징 플러그인, 배치 처리, Spring 트랜잭션을 다룹니다."
category: 프레임워크
icon: "mdi:database-outline"
tag:
  - MyBatis
head:
  - - meta
    - name: keywords
      content: MyBatis 면접 질문,MyBatis 실행 흐름,Mapper 동적 프록시,#{}와 ${},동적 SQL,1차 캐시,2차 캐시,페이징 플러그인,BatchExecutor,MyBatis 플러그인
---

> 이 글은 처음에 인터넷 자료를 정리한 것으로, 원래 출처는 확인할 수 없습니다. 이번 재작성은 MyBatis 3.5.x 공식 문서와 MyBatis-Spring 공식 문서를 주된 근거로 삼았으며, 캐시, 배치 처리, Spring 트랜잭션, 대용량 결과 집합 처리 등 빈출 질문을 보충했습니다.

## MyBatis 기초

### MyBatis란 무엇인가? 왜 반자동 ORM이라고 할까?

MyBatis는 영속성 계층 프레임워크입니다. JDBC에서 반복되는 작업인 커넥션 생성, 파라미터 설정, SQL 실행, 결과 집합 순회, 리소스 종료를 캡슐화하는 한편, 개발자가 직접 SQL을 작성하고 파라미터와 조회 결과를 Java 객체로 매핑할 수 있게 해 줍니다.

MyBatis를 흔히 반자동 ORM이라고 부르는 이유는 SQL, 필드 매핑, 연관 조회를 보통 개발자가 직접 제어하기 때문입니다. Hibernate/JPA 같은 ORM은 엔티티 관계와 매핑 메타데이터를 바탕으로 SQL을 생성하는 데 더 중점을 두는 반면, MyBatis는 SQL 제어권을 개발자에게 남겨 둡니다.

이런 설계는 SQL이 복잡하거나 정밀한 최적화가 필요하거나 데이터베이스 고유 기능을 많이 사용하는 프로젝트에 적합합니다. 대신 SQL과 매핑 코드가 늘어나고, 데이터베이스 방언 이전, 연관 데이터 로딩, 일괄 작업도 개발자가 직접 처리해야 합니다.

### MyBatis와 JPA/Hibernate는 어떻게 다른가?

| 비교 항목     | MyBatis                            | JPA/Hibernate                        |
| ---------- | ---------------------------------- | ------------------------------------ |
| SQL        | 보통 개발자가 작성                   | 보통 프레임워크가 매핑을 바탕으로 생성               |
| 제어 수준   | SQL, 인덱스, 데이터베이스 기능을 정밀하게 제어하기 쉬움 | 객체 모델과 영속 상태에 더 초점           |
| 개발 비용   | 매핑과 SQL이 많음                    | 일반적인 CRUD 코드가 적음                   |
| 데이터베이스 이전 | 직접 작성한 SQL은 방언에 의존할 수 있음              | 표준 쿼리의 이식성이 보통 더 좋음           |
| 연관 조회   | Join 또는 중첩 쿼리를 명시적으로 선택           | 객체 연관과 페치 전략 지원                 |
| 대표적인 위험   | SQL 분산, 매핑 오류, 문자열 결합으로 인한 인젝션       | N+1, 과도한 페치 범위, 생성된 SQL 제어의 어려움 |

모든 프로젝트에 맞는 단일한 방안은 없습니다. 단순 CRUD가 많고 도메인 모델이 안정적이라면 JPA/Hibernate가 반복 코드를 줄여 주고, 리포트, 복잡한 쿼리, SQL 최적화가 많다면 MyBatis가 더 직접적입니다. 하나의 시스템 안에서도 모듈별 요구에 따라 각각 선택할 수 있습니다.

### MyBatis의 핵심 컴포넌트에는 무엇이 있는가?

- **`SqlSessionFactoryBuilder`**: 설정을 읽어 `SqlSessionFactory`를 생성합니다. 빌드가 끝나면 보통 해제해도 됩니다.
- **`SqlSessionFactory`**: `SqlSession`을 생성합니다. 생성 비용이 높으므로 보통 애플리케이션에서 하나의 인스턴스를 유지합니다.
- **`SqlSession`**: SQL을 실행하고 트랜잭션을 관리하며 Mapper를 가져옵니다. 스레드 안전하지 않으므로 한 번의 요청, 한 번의 메서드, 또는 한 번의 트랜잭션 범위로 한정해야 합니다.
- **`Configuration`**: 전역 설정, `MappedStatement`, `ResultMap`, `TypeHandler`, 플러그인 등 런타임 메타데이터를 보관합니다.
- **`MappedStatement`**: 하나의 `<select>`, `<insert>`, `<update>`, `<delete>` 매핑에 대응합니다.
- **`Executor`**: 쿼리, 갱신, 1차 캐시, 트랜잭션 관련 호출을 담당합니다.
- **`StatementHandler`**: JDBC `Statement`를 생성하고 조작합니다.
- **`ParameterHandler`**: 파라미터를 `PreparedStatement`에 설정합니다.
- **`ResultSetHandler`**: JDBC `ResultSet`을 Java 객체로 매핑합니다.

`SqlSource`는 SQL 생성 로직을 보관합니다. 실제 실행 시에는 파라미터에 따라 `BoundSql`을 생성하며, 여기에는 최종 SQL, 파라미터 매핑, 추가 파라미터가 들어 있습니다.

### SqlSessionFactory, SqlSession, Mapper는 스레드 안전한가?

`SqlSessionFactory`는 빌드가 끝나면 애플리케이션 안에서 공유할 수 있습니다. `SqlSession`은 데이터베이스 커넥션, 트랜잭션, 1차 캐시 등 가변 상태를 포함하므로 스레드 간에 공유하면 안 됩니다. 특정 `SqlSession`에서 얻은 Mapper 프록시도 같은 생명주기를 따라야 합니다.

MyBatis-Spring에서 주입되는 Mapper는 `SqlSessionTemplate`이 뒷받침합니다. `SqlSessionTemplate`은 스레드 안전하며, 현재 Spring 트랜잭션에 대응하는 `SqlSession`을 찾아 주고 커밋, 롤백, 종료 같은 생명주기를 관리합니다. 따라서 Spring 싱글톤 Service에는 Mapper를 주입할 수 있지만, 직접 만든 네이티브 `SqlSession`을 싱글톤 필드로 보관해서는 안 됩니다.

### ⭐️Mapper 인터페이스는 어떻게 동작하는가?

MyBatis는 JDK 동적 프록시로 Mapper 인터페이스의 프록시 객체를 생성합니다. Mapper 메서드를 호출하면 대략 다음 경로를 거칩니다.

1. `MapperProxy`가 인터페이스 메서드를 가로챕니다.
2. MyBatis가 Mapper 인터페이스의 완전한 이름(FQCN)과 메서드 이름으로 Statement ID를 얻습니다. 예: `com.example.UserMapper.selectById`.
3. `MapperMethod`가 파라미터와 반환 타입을 분석하여 `SqlSession`의 `selectOne()`, `selectList()`, `insert()` 등 해당하는 메서드를 호출합니다.
4. `SqlSession`이 Statement ID로 `MappedStatement`를 찾아 `Executor`에 넘겨 실행합니다.
5. 조회 결과는 `ResultSetHandler`로 매핑된 뒤 Mapper 메서드에 선언된 반환 타입대로 반환됩니다.

Mapper 인터페이스 자체에는 보통 구현 클래스가 없습니다. 인터페이스의 완전한 이름은 XML의 `namespace`와 일치해야 하고, 메서드 이름은 매핑 구문의 `id`와 일치해야 합니다.

### Mapper 인터페이스의 메서드를 오버로딩할 수 있는가?

Java에서는 Mapper 인터페이스에 오버로딩된 메서드를 선언할 수 있지만, MyBatis는 매핑 구문을 찾을 때 "인터페이스 완전한 이름 + 메서드 이름"을 사용하며 파라미터 타입을 Statement ID에 포함하지 않습니다. XML에서도 같은 `namespace` 아래에 `id`가 같은 매핑을 두 개 정의할 수 없습니다.

드물게 여러 오버로딩 메서드가 같은 동적 SQL을 공유할 수는 있지만, MyBatis는 Java 컴파일러처럼 파라미터 시그니처에 따라 서로 다른 SQL을 선택할 수 없으며, 파라미터 이름, 반환 타입, 동적 조건에서 충돌이 일어나기 쉽습니다. 실제 프로젝트에서는 서로 다른 쿼리를 서로 다른 메서드 이름으로 표현해야 합니다.

### ⭐️MyBatis가 조회 쿼리 하나를 실행하는 전체 흐름은?

"시작 시점 파싱"과 "런타임 실행" 두 부분으로 나누어 답할 수 있습니다.

시작 시점:

1. MyBatis 전역 설정을 읽어 `Configuration`을 생성합니다.
2. Mapper XML 또는 애너테이션을 파싱하여 SQL, 파라미터 매핑, 결과 매핑 등을 `MappedStatement`, `ResultMap`, `SqlSource`로 등록합니다.
3. `SqlSessionFactory`를 생성하고, Spring 프로젝트에서는 Mapper 프록시를 추가로 등록합니다.

런타임은 2차 캐시를 사용하지 않고 1차 캐시에도 없는 일반 조회를 예로 듭니다.

1. Mapper 프록시가 `SqlSession`을 호출하면, `SqlSession`이 구문 ID로 `MappedStatement`를 찾습니다.
2. `Executor`가 `MappedStatement.getBoundSql()`을 호출하면, `SqlSource`가 실제 인자에 따라 `BoundSql`을 생성합니다.
3. `Executor`가 캐시 키를 만들어 1차 캐시를 확인합니다. 캐시에 없으면 데이터베이스에 접근합니다.
4. `StatementHandler`가 JDBC Statement를 생성하고 `ParameterHandler`가 파라미터를 설정합니다.
5. JDBC가 SQL을 실행하고 `ResultSetHandler`가 결과를 객체로 매핑합니다.
6. `Executor`가 규칙에 따라 결과를 캐시한 뒤 반환합니다.

![MyBatis는 시작 시 매핑을 등록하고, 쿼리 실행 시 파라미터에 따라 BoundSql을 생성하며, 캐시에 없으면 파라미터를 바인딩하고 SQL을 실행한 뒤 결과를 매핑합니다](./images/mybatis-interview/mybatis-query-execution.svg)

플러그인은 `Executor`, `StatementHandler`, `ParameterHandler`, `ResultSetHandler`를 감쌀 수 있으므로, 페이징, 감사, SQL 재작성이 이 경로에 끼어들 수 있습니다.

## 파라미터 처리와 동적 SQL

### ⭐️`#{}`와 `${}`는 어떻게 다른가?

매핑 SQL에서는 다음과 같습니다.

- `#{}`는 JDBC 파라미터 플레이스홀더 `?`를 생성하고, MyBatis가 `ParameterHandler`와 `TypeHandler`를 통해 파라미터를 설정합니다. 파라미터가 데이터로서 데이터베이스에 전달되므로 보통 해당 위치의 SQL 인젝션을 막을 수 있습니다.
- `${}`는 표현식의 결과를 SQL 텍스트에 그대로 치환하며 바인딩 파라미터를 생성하지 않습니다. 컬럼 이름, 테이블 이름, 정렬 방향, 또는 SQL 전체를 바꿀 수 있기 때문에 인젝션 위험이 있습니다.

```xml
<select id="findByName" resultType="User">
  SELECT id, name
  FROM users
  WHERE name = #{name}
  ORDER BY ${orderBy}
</select>
```

`name`에는 `#{}`를 써야 합니다. `orderBy`가 요청에서 직접 온다면 공격자가 SQL을 바꿀 수 있으므로, Java 코드에서 외부 값을 서버가 미리 정의한 컬럼 이름과 정렬 방향으로 매핑해야 합니다.

`${}`는 MyBatis 설정 파일에도 `${driver}`, `${url}`처럼 나타납니다. 이 표기는 설정 속성 치환에 해당하며 보통 설정을 파싱할 때 완료되므로, 매핑 SQL에서의 동적 텍스트 치환과는 다른 경우입니다.

### Mapper 메서드에 파라미터가 여러 개일 때 어떻게 참조하는가?

`@Param`으로 파라미터 이름을 명시하는 것을 권장합니다.

```java
User selectByTenantAndId(
    @Param("tenantId") Long tenantId,
    @Param("userId") Long userId
);
```

```xml
<select id="selectByTenantAndId" resultType="User">
  SELECT id, name
  FROM users
  WHERE tenant_id = #{tenantId}
    AND id = #{userId}
</select>
```

`@Param`이 없으면 MyBatis는 `param1`, `param2` 같은 일반 이름을 제공합니다. 프로젝트를 `-parameters`로 컴파일하고 `useActualParamName`이 켜져 있으면 실제 파라미터 이름을 읽을 수도 있습니다. 다만 컴파일 설정이 바뀌면 실제 파라미터 이름을 쓸 수 없게 될 수 있으므로, 공용 Mapper에서는 `@Param`을 쓰는 편이 더 안정적입니다.

컬렉션 파라미터는 `collection`, `list`, `array` 등의 이름으로 접근할 수 있으며, 구체적인 이름은 파라미터 타입과 `@Param`에 따라 달라집니다. 컬렉션에 `@Param("ids")`를 명시적으로 붙이고 `<foreach collection="ids">`에서 사용하면 가독성이 더 좋습니다.

### ⭐️MyBatis 동적 SQL에는 어떤 태그가 있는가? 원리는?

자주 쓰는 태그는 다음과 같습니다.

- `<if>`: 조건에 따라 SQL을 이어 붙입니다.
- `<choose>`, `<when>`, `<otherwise>`: 여러 분기 중 하나를 선택합니다.
- `<trim>`, `<where>`, `<set>`: 접두사/접미사, 불필요한 `AND`, 쉼표 등의 문제를 처리합니다.
- `<foreach>`: 컬렉션을 순회하며, `IN` 조건과 일괄 INSERT에 자주 쓰입니다.
- `<bind>`: 현재 동적 SQL 안에서 사용할 수 있는 변수를 만듭니다.

MyBatis는 동적 SQL을 파싱할 때 XML 노드를 `SqlNode`의 컴포지트 구조 트리로 구성합니다. Mapper 메서드가 실행되면 각 노드가 파라미터 컨텍스트와 OGNL 표현식을 이용해 SQL을 출력할지 결정하고, 최종적으로 `DynamicSqlSource`가 `BoundSql`을 생성합니다.

```xml
<select id="find" resultType="User">
  SELECT id, name, status
  FROM users
  <where>
    <if test="name != null and name != ''">
      name = #{name}
    </if>
    <if test="status != null">
      AND status = #{status}
    </if>
  </where>
</select>
```

`<where>`는 내부에 내용이 있을 때만 `WHERE`를 출력하고, 맨 앞에 불필요하게 붙은 `AND`나 `OR`를 처리합니다.

### Mapper XML에서 자주 쓰는 요소에는 무엇이 있는가?

- `<cache>`, `<cache-ref>`: 현재 네임스페이스의 2차 캐시를 설정하거나 다른 네임스페이스의 캐시를 참조합니다.
- `<resultMap>`: 결과 집합과 객체 사이의 매핑을 정의합니다.
- `<sql>`, `<include>`: SQL 조각을 정의하고 재사용합니다.
- `<select>`, `<insert>`, `<update>`, `<delete>`: 매핑 구문을 정의합니다.
- `<selectKey>`: INSERT 전 또는 후에 기본 키 조회를 실행합니다.

오래된 자료에서는 `<parameterMap>`을 자주 언급하지만 이미 deprecated되었으므로 인라인 파라미터 매핑을 사용해야 합니다.

`<sql>`은 이를 참조하는 `<include>` 뒤에 정의해도 됩니다. MyBatis는 Mapper XML을 파싱할 때 먼저 현재 파일의 `<sql>` 조각을 수집해 등록한 뒤 CRUD 구문을 파싱하므로, 참조되는 조각이 반드시 앞에 있어야 하는 것은 아닙니다. 리소스를 넘나들며 아직 해석할 수 없는 참조는 MyBatis가 보류 집합에 넣어 두었다가 관련 정의가 로드된 뒤 재시도합니다. 그래도 매핑 파일은 순환 참조와 관리하기 어려운 파일 간 의존을 피하기 위해 공식 문서가 권장하는 순서로 구성하는 것이 좋습니다.

### Mapper XML은 어떤 내부 객체로 파싱되는가?

- `<select>`, `<insert>`, `<update>`, `<delete>` 각각이 하나의 `MappedStatement`로 등록됩니다.
- 정적 SQL은 보통 `RawSqlSource`, 동적 SQL은 보통 `DynamicSqlSource`에 대응합니다.
- 실행 시 `SqlSource`가 `BoundSql`을 생성하며, 여기에는 최종 SQL과 `ParameterMapping` 목록이 들어 있습니다.
- `<resultMap>`은 `ResultMap`으로, 하위 매핑은 `ResultMapping`으로 파싱됩니다.
- `<cache>`는 네임스페이스 단위의 캐시 인스턴스를 생성하고 데코레이션합니다.

이 객체들은 최종적으로 `Configuration`에 저장됩니다. 애플리케이션이 실행되는 동안에는 보통 이 메타데이터를 읽기만 하며, 전역 `Configuration`을 함부로 동적으로 수정해서는 안 됩니다.

## 결과 매핑

### `resultType`과 `resultMap`은 어떻게 다른가?

`resultType`은 반환 객체 타입을 직접 지정하며, 컬럼 이름과 프로퍼티 이름이 자동으로 쉽게 매칭되는 단순 조회에 적합합니다. `user_name AS userName`처럼 SQL 컬럼 별칭으로 매칭을 도울 수도 있습니다.

`resultMap`은 컬럼과 프로퍼티의 관계를 명시적으로 기술할 수 있고, 생성자 매핑, 타입 핸들러, 디스크리미네이터, 중첩된 `association`, `collection`도 지원하므로 복잡한 객체와 연관 조회에 적합합니다.

```xml
<resultMap id="userMap" type="User">
  <id property="id" column="user_id" />
  <result property="userName" column="user_name" />
</resultMap>
```

자동 매핑은 `mapUnderscoreToCamelCase=true`와 함께 사용하여 `user_name`을 `userName`으로 매핑할 수 있습니다. 복잡한 Join 쿼리는 완전 자동 매핑에 지나치게 의존하지 말고, 이름이 겹치는 컬럼에는 별칭을 쓰고 `resultMap`에 명시적으로 설정해야 합니다.

### ⭐️`association`과 `collection`은 어떻게 다른가?

- `<association>`은 "하나를 가지는" 관계를 매핑합니다. 예: 주문 하나에 사용자 한 명.
- `<collection>`은 "여러 개를 가지는" 관계를 매핑합니다. 예: 사용자 한 명에 주문 여러 개.

연관 로딩에는 두 가지 일반적인 방식이 있습니다.

1. **중첩 결과 매핑(Nested Results)**: Join으로 주 객체와 연관 객체를 한 번에 조회한 뒤, `<id>` 등의 매핑을 기준으로 중복 행을 병합합니다. SQL 실행 횟수는 적지만 결과 집합이 불어날 수 있습니다.
2. **중첩 쿼리(Nested Select)**: 먼저 주 객체를 조회한 뒤 연관 프로퍼티마다 다른 매핑 구문을 실행합니다. 구조가 단순하고 지연 로딩도 지원하지만 N+1 쿼리가 생기기 쉽습니다.

Join으로 일대다를 매핑할 때는 주 객체와 하위 객체 모두에 `<id>`를 올바르게 설정해야 합니다. MyBatis는 이 식별자를 기준으로 기존 객체를 재사용하고 컬렉션을 조립합니다. 식별자가 없으면 객체 생성과 매핑 비용이 늘어나거나 잘못된 결과가 나올 수도 있습니다.

### N+1 쿼리란 무엇인가? 어떻게 피하는가?

N개의 주 레코드를 먼저 조회한 뒤 각 레코드마다 연관 객체를 한 번씩 조회하여 SQL이 총 1 + N번 실행되는 것을 흔히 N+1 쿼리라고 합니다. 중첩 쿼리와 지연 로딩 모두 이를 유발할 수 있습니다.

일반적인 처리 방법은 다음과 같습니다.

- Join과 중첩 결과 매핑으로 한 번에 조회합니다.
- 주 레코드를 먼저 일괄 조회한 다음, 기본 키 집합으로 연관 레코드를 일괄 조회하고 메모리에서 조립합니다.
- GraphQL/DataLoader 같은 상황에서는 같은 묶음의 요청을 일괄로 병합합니다.
- 소수의 연관 프로퍼티에만 실제로 접근할 때만 지연 로딩을 사용하고, SQL 모니터링으로 쿼리 횟수를 확인합니다.

예를 들어, 먼저 SQL 한 번으로 주문 3건을 조회합니다. 각 주문의 상세 내역을 가져오려면 주문마다 하나씩 조회할 수도 있고, 주문 ID 3개를 하나의 `IN` 조건에 넣어 일괄 조회할 수도 있습니다.

![주문 3건 조회 시, 주문별로 상세 내역을 조회하면 SQL이 총 4개 필요하고 IN으로 일괄 조회하면 총 2개가 필요합니다](../../../images/oss/github/javaguide/system-design/framework/mybatis/mybatis-orders-batch-details.webp)

Join이 많다고 항상 좋은 것도 아닙니다. 일대다 계층이 깊으면 카르테시안 곱 때문에 결과 집합이 급격히 커지므로, 두 번으로 나누어 일괄 조회하는 편이 제어하기 더 쉬운 경우가 많습니다.

### MyBatis는 지연 로딩을 지원하는가? 원리는?

MyBatis는 중첩 쿼리로 설정한 `association`과 `collection`에 대해 지연 로딩을 할 수 있습니다. `lazyLoadingEnabled`를 켜면 MyBatis는 프록시 객체에 로딩 대기 중인 프로퍼티를 보관하고, 관련 프로퍼티에 접근할 때 프록시가 등록된 쿼리를 실행해 결과를 채워 넣습니다.

`fetchType="lazy"` 또는 `fetchType="eager"`로 개별 연관에 대한 전역 설정을 덮어쓸 수 있습니다. MyBatis 3.5.x는 기본적으로 Javassist로 지연 로딩 프록시를 생성하며, CGLIB은 3.5.10부터 deprecated되었습니다.

지연 로딩에는 흔한 문제가 두 가지 있습니다. 하나는 컬렉션에 접근할 때 N+1이 발생하는 것이고, 다른 하나는 객체가 `SqlSession`이나 트랜잭션 범위를 벗어난 뒤에 프로퍼티에 접근하면 정상적으로 로드되지 않을 수 있다는 것입니다. API가 DTO를 반환할 때는 보통 Service 안에서 필요한 데이터를 명시적으로 모두 조회하는 편이 더 적합합니다.

### TypeHandler의 역할은? 열거형은 어떻게 매핑하는가?

`TypeHandler`는 Java 타입과 JDBC 타입 사이의 변환을 담당합니다. `PreparedStatement` 파라미터를 설정할 때는 Java 값을 JDBC 값으로 바꾸고, `ResultSet`을 읽을 때는 다시 Java 값으로 되돌립니다.

MyBatis는 기본적으로 `EnumTypeHandler`를 사용하여 `ACTIVE`처럼 열거형 이름으로 저장합니다. `EnumOrdinalTypeHandler`는 열거형 순번으로 저장하는데, 열거형 멤버의 순서가 바뀌면 오류가 생기기 쉬우므로 ordinal을 장기적인 데이터베이스 값으로 쓰는 것은 일반적으로 권장하지 않습니다.

비즈니스 열거형에는 보통 안정적인 `code` 필드가 있으므로, `BaseTypeHandler`를 직접 정의하여 `code`와 열거형 객체 사이의 매핑을 처리할 수 있습니다. 등록할 때는 `javaType`, 필요하면 `jdbcType`, 그리고 null 처리 규칙을 명확히 해야 합니다.

### 조회 결과가 비어 있거나 매핑이 불완전할 때 어떻게 점검하는가?

다음 순서로 확인할 수 있습니다.

1. SQL이 실제로 데이터를 반환하는지, 파라미터 값과 JDBC 타입이 올바른지.
2. `namespace`, Statement ID, Mapper 메서드가 서로 대응하는지.
3. 컬럼 별칭이 Java 프로퍼티와 일치하는지, 의도한 카멜 케이스 매핑이 켜져 있는지.
4. `resultMap`의 `column`, `property`, `javaType`, `typeHandler`가 올바른지.
5. Join에서 같은 이름의 컬럼이 덮어쓰이지 않았는지, 중첩 결과의 `<id>`가 완전한지.
6. 필드에 Setter가 없거나, 생성자 파라미터가 맞지 않거나, Lombok이 생성한 메서드가 예상과 다른지.
7. 1차 캐시가 같은 `SqlSession`에서 더 앞서 실행된 조회 결과를 반환한 것은 아닌지.

MyBatis SQL 로그를 켤 때는 최종 파라미터도 함께 관찰해야 합니다. 플레이스홀더가 있는 SQL만으로는 실제 조회 조건을 알 수 없습니다.

### `selectOne()`이 여러 건을 조회하면 어떻게 되는가?

레코드가 없으면 `selectOne()`은 `null`을 반환하고, 정확히 한 건이면 그 객체를 반환하며, 한 건을 초과하면 `TooManyResultsException`을 던집니다. 자동으로 첫 번째 레코드를 취하지는 않습니다.

비즈니스가 결과의 유일성을 요구한다면 유니크 제약으로 데이터 일관성을 보장해야 합니다. 비즈니스가 "아무거나 하나" 또는 "가장 최근 한 건"을 명확히 허용하는 경우에만 정렬과 `LIMIT 1`을 사용해야 하며, 이를 오염된 데이터를 덮는 용도로 쓰면 안 됩니다.

## MyBatis 캐시

### ⭐️MyBatis 1차 캐시란 무엇인가?

1차 캐시는 `SqlSession` 수준의 로컬 캐시이며 기본 범위(scope)는 `SESSION`입니다. 같은 `SqlSession`에서 두 번의 조회가 Statement, 최종 SQL, 파라미터, 페이징, 환경 등의 정보로 이루어진 동일한 캐시 키를 만들면, 두 번째 조회는 캐시된 결과를 바로 반환할 수 있습니다.

1차 캐시는 중첩 결과 매핑에서의 순환 참조를 처리하는 데에도 쓰입니다. `localCacheScope`를 `STATEMENT`로 설정하면 로컬 캐시는 한 번의 구문 실행 동안에만 사용되고, 두 번의 조회 사이에서는 공유되지 않습니다.

다음 작업은 관련 1차 캐시를 무효화하거나 비웁니다.

- `insert`, `update`, `delete` 실행.
- `clearCache()` 호출.
- `SqlSession`의 커밋, 롤백, 종료.
- 조회 구문에 `flushCache="true"` 설정.

### Spring 프로젝트에서 1차 캐시가 적용되지 않는 것처럼 느껴지는 이유는?

1차 캐시는 실제 `SqlSession`을 따라갑니다. Spring에서 `SqlSessionTemplate`은 현재 트랜잭션에 바인딩된 `SqlSession`을 재사용하며, 트랜잭션이 없으면 Mapper 호출이 끝날 때마다 해당 호출에서 만든 Session을 닫으므로 다음 호출은 이미 새로운 Session일 수 있습니다.

같은 Mapper로 동일한 사용자를 ID로 연속 두 번 조회하고, 그 사이에 데이터를 수정하거나 캐시를 비우지 않았다고 가정해 보겠습니다. 아래에서는 두 호출이 하나의 `SqlSession`을 공유하는 경우와 각각 새로운 `SqlSession`을 사용하는 경우를 비교합니다.

![MyBatis 기본 1차 캐시를 사용할 때, 동일한 쿼리를 두 번 실행하면 같은 세션을 공유하는 경우 DB를 한 번만 조회하고, 서로 다른 새 세션으로 나뉘면 DB를 두 번 조회합니다](./images/mybatis-interview/mybatis-session-cache-scope.svg)

따라서 같은 Service 메서드에서 Mapper를 연속해서 두 번 호출하더라도 Spring 트랜잭션에 들어가 있지 않다면 둘이 반드시 1차 캐시를 공유한다고 가정해서는 안 됩니다. 또한 "캐시 적중"을 위해 트랜잭션 범위를 함부로 넓혀서도 안 되며, 트랜잭션 길이는 여전히 비즈니스 일관성으로 결정해야 합니다.

### ⭐️MyBatis 2차 캐시란 무엇인가? 어떻게 켜는가?

2차 캐시는 Mapper XML의 `namespace`에 바인딩되며 서로 다른 `SqlSession`이 공유할 수 있습니다. 전역 `cacheEnabled`는 기본적으로 켜져 있지만, 구체적인 네임스페이스에서는 여전히 `<cache/>`를 설정하거나 `<cache-ref>`로 다른 네임스페이스의 캐시를 참조해야 합니다.

```xml
<mapper namespace="com.example.UserMapper">
  <cache />

  <select id="selectById" resultType="User" useCache="true">
    SELECT id, name FROM users WHERE id = #{id}
  </select>
</mapper>
```

조회 결과는 보통 트랜잭션이 커밋되어야 다른 Session의 2차 캐시에서 보입니다. 해당 네임스페이스에서 INSERT/UPDATE/DELETE를 실행하면 기본적으로 캐시가 비워집니다. `useCache`와 `flushCache`로 개별 구문의 동작을 조정할 수 있습니다.

기본 캐시 설정에서는 결과 객체가 직렬화를 지원해야 할 수 있습니다. 서드파티 캐시로 바꾸거나 `readOnly`를 조정하면 객체 복사와 스레드 안전성 의미도 달라지므로, 구체적인 구현에 맞춰 확인해야 합니다.

### 운영 프로젝트에서 MyBatis 2차 캐시를 조심해서 써야 하는 이유는?

- 캐시가 `namespace` 단위로 구성되므로, 다른 Mapper에서 같은 테이블을 수정해도 다른 네임스페이스의 캐시는 자동으로 알지 못합니다.
- 데이터가 다른 애플리케이션, 스크립트, 또는 직접 실행한 SQL로 수정될 수 있으며 MyBatis는 이를 능동적으로 감지할 수 없습니다.
- 로컬 2차 캐시는 현재 애플리케이션 인스턴스에만 존재하므로 여러 인스턴스 사이에서 자동으로 동기화되지 않습니다.
- Join 쿼리는 여러 테이블에 의존하므로 어느 한 테이블이 바뀌어도 결과가 만료될 수 있습니다.
- 캐시 객체가 크거나 적중률이 낮으면 메모리만 차지하고 효과는 크지 않습니다.

인스턴스 간 공유와 명확한 무효화 전략이 필요하면, 보통 비즈니스 계층에서 Redis, Caffeine 같은 캐시 방안을 사용하고 데이터베이스를 신뢰할 수 있는 원본 데이터 소스로 삼습니다. MyBatis 2차 캐시는 데이터 변경이 적고, 읽기가 많고 쓰기가 적으며, 의존 관계가 명확한 쿼리에 더 적합합니다.

### 1차 캐시가 Dirty Read를 일으킬 수 있는가?

같은 `SqlSession`에서 첫 번째 조회 후 다른 트랜잭션이나 애플리케이션이 데이터베이스를 갱신하면, 이 Session에서 같은 쿼리를 다시 실행해도 1차 캐시에 있는 오래된 객체를 반환할 수 있습니다. 이는 데이터베이스 격리 수준 의미의 Dirty Read는 아니지만, 애플리케이션이 오래된 데이터를 보는 것으로 나타납니다.

외부의 최신 데이터를 가져와야 할 때는 `clearCache()`를 호출하거나, Session 생명주기를 줄이거나, `localCacheScope`를 `STATEMENT`로 설정하거나, 쿼리가 새로운 트랜잭션/Session을 사용하도록 할 수 있습니다. 한 트랜잭션 안에서 캐시를 함부로 비운다고 해서 데이터베이스가 다른 트랜잭션의 새로운 값을 반드시 보여 줄 것이라고 기대해서는 안 되며, 최종 결과는 여전히 데이터베이스 격리 수준의 영향을 받습니다.

## Executor, 배치 처리, 플러그인

### MyBatis에는 어떤 Executor가 있는가?

| ExecutorType | 동작                                                               |
| ------------ | ------------------------------------------------------------------ |
| `SIMPLE`     | 실행할 때마다 새 `PreparedStatement`를 생성하며 기본 타입입니다                   |
| `REUSE`      | 현재 `SqlSession` 안에서 SQL에 대응하는 `PreparedStatement`를 재사용합니다          |
| `BATCH`      | 갱신 구문에 대해 Statement를 재사용하고 JDBC Batch를 호출하며, 조회 전 또는 커밋 시 배치를 flush합니다 |

세 가지 Executor 모두 작용 범위가 `SqlSession`을 따릅니다. `REUSE`는 Statement를 재사용하는 것이지 조회 결과를 재사용하는 것이 아니며, 조회 결과의 재사용은 캐시가 처리합니다.

전역 `defaultExecutorType`, `openSession(ExecutorType)`, 또는 `SqlSessionTemplate` 생성자 파라미터로 실행기를 선택할 수 있습니다. Spring의 같은 트랜잭션 안에서는 ExecutorType을 바꾸면 안 되며, 다른 타입이 꼭 필요하다면 독립된 트랜잭션을 쓰거나 트랜잭션 밖에서 실행해야 합니다.

### ⭐️MyBatis는 배치 처리를 어떻게 실행하는가?

`ExecutorType.BATCH`를 사용하여 Mapper의 `insert`, `update`, `delete`를 반복 호출한 뒤 마지막에 `flushStatements()`를 실행하거나 트랜잭션을 커밋하면 됩니다. `BatchExecutor`는 Statement와 SQL별로 배치를 구성한 다음 JDBC `addBatch()`, `executeBatch()`를 호출합니다.

배치 처리에서 주의할 점은 다음과 같습니다.

- 한 번에 무한정 데이터를 쌓지 말고, 일정한 배치 크기마다 `flushStatements()`를 호출하고 세션 캐시를 정리해야 합니다.
- 중간에 조회를 실행하면 이미 쌓인 배치가 flush됩니다.
- 한 번의 Mapper 호출 반환 값이 최종 영향받은 행 수가 아닐 수 있으며, 배치 결과는 flush한 뒤에 가져와야 합니다.
- `BatchUpdateException`이 발생하면 앞쪽 일부 구문은 이미 데이터베이스에서 실행되었을 수 있으므로, 트랜잭션 롤백과 드라이버가 반환한 결과를 함께 보고 판단해야 합니다.
- 일괄 INSERT SQL, JDBC Batch, 데이터베이스가 제공하는 Bulk Load는 서로 다른 방안이며 성능과 기본 키 채우기 능력도 다릅니다.

MyBatis-Spring에서는 `SqlSessionTemplate`을 직접 커밋하거나 닫지 말고 Spring 트랜잭션 관리가 커밋과 롤백을 하도록 해야 합니다.

### 일괄 INSERT에서도 기본 키를 채울 수 있는가?

데이터베이스와 JDBC 드라이버가 지원하는 경우 `useGeneratedKeys="true"`와 `keyProperty`로 자동 증가 기본 키를 채울 수 있습니다. 파라미터가 객체 리스트일 때는 드라이버가 각 행의 generated keys를 올바르게 반환해야 MyBatis가 객체에 차례대로 써 넣을 수 있습니다.

```xml
<insert id="batchInsert"
        useGeneratedKeys="true"
        keyProperty="id">
  INSERT INTO users (name, status)
  VALUES
  <foreach collection="list" item="item" separator=",">
    (#{item.name}, #{item.status})
  </foreach>
</insert>
```

데이터베이스, 드라이버 버전, 일괄 SQL 작성 방식에 따라 지원 정도가 크게 다르므로, 통합 테스트로 기본 키의 개수와 순서를 검증해야 합니다. JDBC generated keys에 의존할 수 없다면 애플리케이션 쪽에서 UUID나 스노플레이크(Snowflake) ID를 생성하거나, `<selectKey>`로 데이터베이스 기능에 맞게 기본 키를 가져올 수 있습니다.

### `useGeneratedKeys`와 `<selectKey>`는 어떻게 다른가?

- `useGeneratedKeys`는 JDBC `getGeneratedKeys()`를 사용하며, 데이터베이스 자동 증가 기본 키에 주로 쓰입니다.
- `<selectKey>`는 쿼리를 추가로 한 번 더 실행하며, INSERT 전 또는 후에 실행하도록 설정할 수 있어 시퀀스, 특정 데이터베이스 함수, 레거시 데이터베이스에 적합합니다.

`keyProperty`는 값을 채울 Java 프로퍼티를 지정하고, 필요하면 `keyColumn`으로 데이터베이스 컬럼을 지정합니다. 일괄 INSERT, 복합 기본 키, 다중 데이터 소스 시나리오는 별도로 검증해야 하며, 단건 INSERT가 성공했다고 해서 일괄 동작도 같을 것이라고 추론해서는 안 됩니다.

### ⭐️MyBatis는 페이징을 어떻게 하는가? 페이징 플러그인의 원리는?

MyBatis는 `RowBounds`를 제공하지만 SQL에 자동으로 `LIMIT`을 붙여 주지는 않습니다. 기본적으로는 원래 SQL을 그대로 실행한 뒤 결과 집합 처리 로직에서 `offset`만큼 건너뛰고 반환 개수를 제한합니다. 데이터 양이 많거나 offset이 깊으면 이 방식은 쓸모없는 레코드를 대량으로 읽을 수 있습니다.

운영 쿼리에서는 보통 다음 두 가지 방식을 씁니다.

- SQL에서 데이터베이스가 지원하는 물리적 페이징을 명시적으로 작성합니다.
- PageHelper 같은 페이징 플러그인을 사용하여, 실행 전에 데이터베이스 방언에 따라 SQL을 재작성하고 필요하면 Count 쿼리를 생성합니다.

페이징 플러그인은 MyBatis 플러그인 메커니즘으로 `Executor` 또는 `StatementHandler` 등의 객체를 가로채 `MappedStatement`, `BoundSql`, 페이징 파라미터를 읽은 뒤 새로운 페이징 SQL을 생성합니다. 플러그인도 방언, 파라미터 순서, Count SQL, 스레드 컨텍스트 정리, 다중 데이터 소스 등의 문제를 처리해야 합니다.

깊은 페이징은 `LIMIT offset, size`를 붙이더라도 여전히 많은 레코드를 스캔하고 버릴 수 있습니다. `WHERE id > ? ORDER BY id LIMIT ?`처럼 안정적인 정렬 키를 기반으로 하는 커서 페이징을 사용할 수 있습니다.

### MyBatis 플러그인의 원리는? 어떻게 작성하는가?

MyBatis 플러그인은 다음 네 가지 컴포넌트의 특정 메서드를 가로챌 수 있습니다.

- `Executor`
- `StatementHandler`
- `ParameterHandler`
- `ResultSetHandler`

플러그인은 `Interceptor`를 구현하고, `@Intercepts`와 `@Signature`로 대상 인터페이스, 메서드, 파라미터 타입을 선언합니다. MyBatis가 컴포넌트를 생성할 때 `pluginAll()`을 호출하며, 시그니처에 맞는 대상 객체는 JDK 동적 프록시로 감싸지고, 대상 메서드를 호출하면 `intercept()`로 들어갑니다.

```java
@Intercepts({
    @Signature(
        type = Executor.class,
        method = "update",
        args = {MappedStatement.class, Object.class}
    )
})
public class AuditInterceptor implements Interceptor {
    @Override
    public Object intercept(Invocation invocation) throws Throwable {
        // 필요한 처리만 하고, 최종적으로 원래 메서드를 호출하도록 보장합니다
        return invocation.proceed();
    }
}
```

플러그인은 매칭되는 모든 SQL의 주 경로에 들어가므로 코드는 가능한 한 가볍게 작성하고, 공유되는 `MappedStatement`를 수정하지 않아야 합니다. 여러 플러그인의 실행 순서는 설정 순서와 프록시 중첩의 영향을 받으므로, 페이징, 감사, 데이터 권한 플러그인이 동시에 SQL을 재작성한다면 조합 테스트를 해야 합니다.

## 트랜잭션, 성능, 엔지니어링 문제

### MyBatis-Spring에서 트랜잭션은 어떻게 동작하는가?

MyBatis-Spring은 `SqlSessionTemplate`으로 `SqlSession`을 현재 Spring 트랜잭션에 바인딩합니다. 같은 트랜잭션, 같은 `SqlSessionFactory`의 Mapper 호출은 같은 Session과 데이터베이스 커넥션을 사용하며, 메서드가 정상적으로 끝나면 커밋하고 롤백 규칙에 맞는 예외가 던져지면 롤백합니다.

자주 주의할 점은 다음과 같습니다.

- `@Transactional`은 Spring 프록시를 통해 호출되어야 하며, 자기 호출(self-invocation)은 트랜잭션 인터셉터를 우회할 수 있습니다.
- 트랜잭션 매니저와 `SqlSessionFactory`는 같은 `DataSource`를 사용해야 합니다.
- Spring이 관리하는 `SqlSession`에 대해 `commit()`, `rollback()`, `close()`를 직접 호출하면 안 됩니다.
- 비동기 스레드는 원래 스레드의 트랜잭션을 자동으로 상속하지 않습니다.
- 예외를 잡고 다시 던지지 않으면 Spring이 정상 완료된 것으로 잘못 판단할 수 있습니다.

### Mapper 호출은 성공했는데 데이터가 커밋되지 않는 이유는?

흔한 원인은 다음과 같습니다.

- `openSession()`을 직접 사용하면 기본적으로 자동 커밋이 아니며 `commit()`도 호출하지 않았습니다.
- Spring 트랜잭션이 결국 롤백되었거나 트랜잭션 메서드가 런타임 예외를 던졌습니다.
- 자기 호출, Spring이 관리하지 않는 객체, 메서드 가시성 등의 이유로 `@Transactional`이 적용되지 않았습니다.
- 쓰기와 조회에서 서로 다른 데이터 소스를 사용했으며 읽기 데이터베이스 복제가 아직 완료되지 않았습니다.
- `BatchExecutor`를 사용한 뒤 배치를 flush하거나 트랜잭션을 커밋하지 않았습니다.

점검할 때는 트랜잭션 로그, 데이터 소스, 커넥션의 auto-commit 상태, 최종 예외를 함께 관찰해야 하며, Mapper 메서드가 오류를 던졌는지만 보면 안 됩니다.

### MyBatis로 대용량 결과 집합을 어떻게 처리하는가?

`List`를 한 번에 반환하면 모든 결과와 매핑된 객체가 메모리에 올라갑니다. 데이터 양이 많다면 다음을 고려할 수 있습니다.

- `Cursor<T>`로 결과를 한 건씩 순회합니다.
- `ResultHandler`의 콜백에서 각 행을 처리합니다.
- 안정적인 정렬 키를 기준으로 나누어 조회합니다.
- 데이터 내보내기 시에는 읽으면서 쓰고, 버퍼 크기를 제한합니다.

`Cursor`는 아직 닫히지 않은 `SqlSession`, 커넥션, 결과 집합에 의존하므로 소비 과정이 이들의 생명주기 안에서 이루어져야 합니다. `fetchSize`는 JDBC 드라이버에 주는 힌트일 뿐이며, 데이터베이스에 따라서는 특정 커서나 커넥션 설정이 추가로 필요할 수 있습니다. 스트리밍 조회 중에는 커넥션을 오래 점유하므로 타임아웃과 Rate Limiting(요청 제한)을 설정하고, 반복문 안에서 N+1 쿼리가 다시 발생하지 않도록 해야 합니다.

### MyBatis SQL 성능 문제는 어떻게 점검하는가?

1. 최종 SQL과 실제 파라미터를 얻어 동적 조건이 예상과 일치하는지 확인합니다.
2. 데이터베이스에서 실행 계획, 스캔한 행 수, 반환한 행 수, 정렬, 임시 테이블을 확인합니다.
3. 인덱스, 암묵적 타입 변환, 함수 연산, 모호한 검색(LIKE), 깊은 페이징을 점검합니다.
4. N+1이 발생하는지, 한 번에 너무 많은 컬럼을 로드하는지, 일괄 작업이 단건 반복으로 퇴화하지 않았는지 확인합니다.
5. 커넥션 풀 대기, 데이터베이스 실행, 결과 집합 전송, Java 객체 매핑 시간을 구분합니다.
6. 그다음 플러그인, TypeHandler, 로그, 캐시가 추가 오버헤드를 만드는지 확인합니다.

MyBatis는 SQL 실행 체인의 일부일 뿐입니다. "Mapper 메서드가 느리다"고 해서 SQL 자체가 느린 것은 아닐 수 있으며, 커넥션 풀 고갈, 지나치게 큰 결과 집합, 객체 매핑이 CPU를 많이 쓰는 경우도 있습니다.

### MyBatis를 쓸 때 SQL 인젝션을 어떻게 피하는가?

- 값 파라미터에는 기본적으로 `#{}`를 사용하고, 사용자 입력을 SQL에 이어 붙이지 않습니다.
- 테이블 이름, 컬럼 이름, 정렬 방향은 서버 측 열거형으로 고정된 SQL 조각에 매핑합니다.
- 동적 SQL은 신뢰할 수 있는 조각을 출력할지 여부만 제어하고, 사용자가 제공한 표현식을 실행하지 않습니다.
- 데이터베이스 계정에 최소 권한 원칙을 적용하여 인젝션이 성공했을 때의 영향을 줄입니다.
- 플러그인과 SQL Provider의 문자열 결합도 똑같이 보안 검토를 합니다.

파라미터화 쿼리는 파라미터가 위치한 자리만 보호합니다. `ORDER BY ${sort}`, `${tableName}`, 애너테이션 Provider가 반환하는 결합 SQL에는 여전히 화이트리스트가 필요합니다.

### 서로 다른 Mapper XML에서 `id`가 중복되어도 되는가?

`namespace`가 다르면 가능합니다. `MappedStatement`의 완전한 ID는 `namespace + id`이며, 예는 다음과 같습니다.

```text
com.example.UserMapper.selectById
com.example.OrderMapper.selectById
```

같은 `namespace` 안에서는 완전한 ID가 같은 구문을 두 개 등록할 수 없습니다. Mapper XML을 인터페이스와 함께 사용할 때 `namespace`는 일반적으로 Mapper 인터페이스의 완전한 이름으로 작성합니다.

### MyBatis를 사용할 때 흔한 오해에는 또 어떤 것이 있는가?

- MyBatis를 쓰면 SQL 인젝션이 없다고 생각하고 `${}`, Provider, 플러그인의 문자열 결합을 간과합니다.
- Mapper 메서드 오버로딩으로 같은 이름의 SQL을 여러 개 매핑할 수 있다고 여깁니다.
- `RowBounds`가 항상 데이터베이스 물리적 페이징이라고 생각합니다.
- 2차 캐시를 애플리케이션 간에 일관성이 보장되는 비즈니스 캐시로 취급합니다.
- 싱글톤 객체에 네이티브 `SqlSession`을 보관합니다.
- 열거형 ordinal을 DB에 저장했는데 이후 버전에서 열거형 순서를 조정합니다.
- 반복문 안에서 지연 로딩 프로퍼티에 접근하여 N+1을 일으킵니다.
- 일괄 쓰기에서 메서드 호출 횟수만 보고, JDBC 드라이버가 실제로 Batch를 실행하는지는 확인하지 않습니다.
- 유니크 제약으로 보장해야 할 데이터 문제를 `LIMIT 1`로 덮습니다.

## 참고 자료

- [MyBatis 3 공식 문서: Configuration](https://mybatis.org/mybatis-3/configuration.html)
- [MyBatis 3 공식 문서: Mapper XML Files](https://mybatis.org/mybatis-3/sqlmap-xml.html)
- [MyBatis 3 공식 문서: Dynamic SQL](https://mybatis.org/mybatis-3/dynamic-sql.html)
- [MyBatis 3 공식 문서: Java API](https://mybatis.org/mybatis-3/java-api.html)
- [MyBatis-Spring 공식 문서: Using an SqlSession](https://mybatis.org/spring/sqlsession.html)
- [MyBatis Mapper 메서드 오버로딩 논의(중국어 글)](https://github.com/Snailclimb/JavaGuide/issues/1122)

## 추천 글

- [2W자로 MyBatis의 9가지 디자인 패턴을 전면 분석(중국어 글)](https://juejin.cn/post/7273516671574687759)
- [처음부터 구현하는 MyBatis 암복호화 플러그인(중국어 글)](https://mp.weixin.qq.com/s/WUEAdFDwZsZ4EKO8ix0ijg)
- [MyBatis 가장 완전한 사용 가이드(중국어 글)](https://juejin.cn/post/7051910683264286750)
- [MyBatis에도 동시성 문제가 있다(중국어 글)](https://juejin.cn/post/7264921613551730722)
