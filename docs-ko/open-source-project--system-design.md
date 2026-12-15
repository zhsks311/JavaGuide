---
title: Java 우수 오픈소스 프레임워크 및 인프라 프로젝트
description: Java 우수 오픈소스 프레임워크 및 인프라 프로젝트 추천으로, Web 프레임워크, 마이크로서비스, 데이터베이스, 메시지 큐, 관측성, 고가용성 컴포넌트를 다룹니다.
category: 오픈소스 프로젝트
icon: "mdi:palette-swatch-outline"
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/open-source-project/system-design.md

이 페이지에는 애플리케이션 의존성으로 쓰이거나 독립적으로 배포되는 프레임워크, 미들웨어, 인프라를 수록했습니다. 완전한 비즈니스 기능을 갖춘 시스템은 [실전 프로젝트](open-source-project--practical-project.md)에, 범용 Java 소형 의존성은 [유틸리티 라이브러리](open-source-project--tool-library.md)에 있습니다.

## 기반 프레임워크

### Web 프레임워크

- [Spring Boot](https://github.com/spring-projects/spring-boot "spring-boot"): 독립적으로 실행 가능한 Spring 애플리케이션을 구축하기 위한 프레임워크로, 자동 설정, 내장 Web 서버, 운영 모니터링, 외부화된 설정 등의 기능을 제공합니다.
- [Solon](https://gitee.com/opensolon/solon): 중국산 전 시나리오 대응 Java 엔터프라이즈 애플리케이션 개발 프레임워크입니다.
- [Javalin](https://github.com/tipsy/javalin): 경량 Web 프레임워크로 Java와 Kotlin을 모두 지원하며, Microsoft, Red Hat, Uber 등의 회사에서 사용합니다.
- [Play Framework](https://github.com/playframework/playframework): Java와 Scala를 위한 고속 Web 프레임워크입니다.
- [Blade](https://github.com/lets-blade/blade): 간결하고 효율적인 Web 프레임워크를 지향하며 Java8 + Netty4 기반입니다.

### 마이크로서비스/클라우드 네이티브

- [Armeria](https://github.com/line/armeria): 마이크로서비스 구축에 적합하며 [gRPC](https://grpc.io/), [Thrift](https://thrift.apache.org/), [Kotlin](https://kotlinlang.org/), [Retrofit](https://square.github.io/retrofit/), [Spring Boot](https://spring.io/projects/spring-boot), [Dropwizard](https://www.dropwizard.io/) 등의 기술을 지원합니다.
- [Quarkus](https://github.com/quarkusio/quarkus): 클라우드 네이티브와 컨테이너 환경을 위한 Java 프레임워크로, 빠른 기동, 낮은 메모리 사용량, 네이티브 이미지를 지원합니다.
- [Helidon](https://github.com/helidon-io/helidon): 마이크로서비스 작성을 위한 Java 라이브러리 모음으로, Helidon MP와 Helidon SE 두 가지 프로그래밍 모델을 지원합니다.

### API 문서

- [Swagger Core](https://github.com/swagger-api/swagger-core): Swagger의 Java 구현체로, 애너테이션과 모델을 통해 OpenAPI 문서를 생성하는 데 사용합니다.
- [springdoc-openapi](https://github.com/springdoc/springdoc-openapi): Spring Boot 애플리케이션용 OpenAPI 3 문서를 생성하고 Swagger UI 통합을 제공합니다. 사용 전에 버전이 현재 Spring Boot 버전과 맞는지 확인해야 합니다.

### Bean 매핑

- [MapStruct](https://github.com/mapstruct/mapstruct)(추천): JSR 269 규격을 따르는 Java 애너테이션 프로세서로, 컴파일 단계에서 타입 안전한 Bean 매핑 코드를 생성하며 런타임 리플렉션에 의존하지 않습니다.
- [MapStruct Plus](https://github.com/linpeilie/mapstruct-plus): MapStruct의 확장 버전으로, Mapper 인터페이스 자동 생성을 지원합니다.

### 기타

- [Guice](https://github.com/google/guice): Google이 오픈소스로 공개한 경량 의존성 주입 프레임워크로, 기능을 극도로 단순화한 경량 Spring Boot에 해당합니다. 프로젝트에서 의존성 주입만 필요하고 AOP 같은 기능은 필요 없을 때처럼 어떤 경우에는 매우 유용합니다.
- [Spring Batch](https://github.com/spring-projects/spring-batch): 대량의 레코드를 읽고 처리하고 쓰기 위한 배치 처리 프레임워크입니다. 작업(Job)과 단계(Step)의 실행 모델을 담당하며, Quartz나 XXL-JOB 같은 스케줄링 프레임워크가 아닙니다.

## 인증 및 인가

### 권한 인증

- [Sa-Token](https://github.com/dromara/sa-token): 경량 Java 권한 인증 프레임워크로, 인증/인가, 싱글 사인온, 강제 로그아웃, 자동 갱신 등의 기능을 내장하고 있으며 API 스타일이 Spring Security보다 직관적입니다.
- [Spring Security](https://github.com/spring-projects/spring-security): Spring 공식 보안 프레임워크로, 신원 확인, 인가, 암호화, 세션 관리에 사용할 수 있으며 현재 가장 널리 쓰이는 Java 보안 프레임워크입니다.
- [Shiro](https://github.com/apache/shiro): Java 보안 프레임워크로, 기능은 Spring Security와 비슷하지만 사용법이 더 간단합니다.

### 서드파티 로그인

- [WxJava](https://github.com/Wechat-Group/WxJava): WeChat 개발용 Java SDK로, WeChat Pay, 오픈 플랫폼, 미니 프로그램, WeCom, 공식 계정 등의 시나리오를 지원합니다.
- [pac4j](https://github.com/pac4j/pac4j): Java 보안 엔진으로, OpenID Connect, OAuth, SAML, CAS, LDAP, JWT 등의 프로토콜을 지원하며 여러 Web 프레임워크와 통합할 수 있습니다.

### 싱글 사인온(SSO)

- [CAS](https://github.com/apereo/cas): 엔터프라이즈 다국어 네트워크 싱글 사인온 솔루션입니다.
- [MaxKey](https://gitee.com/dromara/MaxKey): 싱글 사인온 인증 시스템으로, 안전하고 표준적이며 개방적인 사용자 신원 관리(IDM), 신원 인증(AM), 싱글 사인온(SSO), RBAC 권한 관리, 리소스 관리 등을 제공합니다.
- [Keycloak](https://github.com/keycloak/keycloak): 무료 오픈소스 신원 인증 및 액세스 관리 시스템으로, 높은 수준으로 설정 가능한 싱글 사인온 기능을 지원합니다.

## 네트워크 통신

- [Netty](https://github.com/netty/netty): NIO 기반의 비동기 이벤트 기반 네트워크 프레임워크로, TCP, UDP, HTTP 등의 네트워크 애플리케이션을 개발하는 데 사용합니다.
- [Retrofit](https://github.com/square/retrofit): Android와 Java용 타입 안전 HTTP 클라이언트입니다. Retrofit의 HTTP 요청은 [OkHttp](https://square.github.io/okhttp/) 라이브러리(널리 쓰이는 네트워크 프레임워크)를 사용합니다.
- [Forest](https://gitee.com/dromara/forest): 선언형 Java HTTP 클라이언트 프레임워크로, 인터페이스와 애너테이션으로 서드파티 REST API를 호출하며 Retrofit과 OpenFeign 외의 선택지가 될 수 있습니다.
- [OpenFeign](https://github.com/OpenFeign/feign): 선언형 Java HTTP 클라이언트로, 인터페이스와 애너테이션으로 원격 호출을 기술하며 서비스 간 HTTP API 호출에 적합합니다.
- [gRPC-Java](https://github.com/grpc/grpc-java): gRPC의 Java 구현체로, HTTP/2와 Protocol Buffers 기반이며 강타입 인터페이스와 스트리밍 통신이 필요한 RPC 시나리오에 적합합니다.

## 데이터베이스

### 데이터베이스 커넥션 풀

- [Druid](https://github.com/alibaba/druid): 모니터링 기능을 갖춘 JDBC 데이터베이스 커넥션 풀입니다.
- [HikariCP](https://github.com/brettwooldridge/HikariCP): 가볍고 고성능인 JDBC 커넥션 풀이며, Spring Boot의 기본 커넥션 풀 구현체이기도 합니다.

### 데이터베이스 프레임워크

- [MyBatis-Plus](https://github.com/baomidou/mybatis-plus): [MyBatis](https://mybatis.org/mybatis-3/)의 확장 도구로, 범용 CRUD, 조건 빌더, 페이징, 코드 생성 등의 기능을 제공합니다.
- [MyBatis-Flex](https://gitee.com/mybatis-flex/mybatis-flex): MyBatis 확장 프레임워크로, CRUD, 페이징 쿼리, 다중 테이블 쿼리, 일괄 작업을 지원합니다.
- [jOOQ](https://github.com/jOOQ/jOOQ): Java로 SQL을 작성하는 가장 좋은 방법입니다.
- [Redisson](https://github.com/redisson/redisson "redisson"): Redisson은 Redis 위에 구축된 Java 인메모리 데이터 그리드(In-Memory Data Grid)로, Redis 키-값 데이터베이스의 장점을 충분히 활용하여 Java 개발자에게 분산 특성을 갖춘 다양한 상용 유틸리티 클래스를 제공합니다. 예를 들어 분산 Java 객체(`Set`, `SortedSet`, `Map`, `List`, `Queue`, `Deque` 등)와 분산 락 등이 있습니다. 자세한 소개는 [Redisson 프로젝트 소개](https://github.com/redisson/redisson/wiki/Redisson%E9%A1%B9%E7%9B%AE%E4%BB%8B%E7%BB%8D)(중국어 글)를 참고하세요.

### 데이터 동기화

- [Canal](https://github.com/alibaba/canal "canal"): MySQL Binlog 파싱을 기반으로 증분 데이터 구독과 소비를 제공하며, 캐시 동기화, 데이터 이기종 변환, 변경 이벤트 처리에 자주 쓰입니다.
- [DataX](https://github.com/alibaba/DataX "DataX"): DataX는 알리바바 그룹 내에서 널리 쓰이는 오프라인 데이터 동기화 도구/플랫폼으로, MySQL, Oracle, SqlServer, Postgre, HDFS, Hive, ADS, HBase, TableStore(OTS), MaxCompute(ODPS), DRDS 등 다양한 이기종 데이터 소스 간의 효율적인 데이터 동기화를 구현합니다.

### 시계열 데이터베이스

- [IoTDB](https://github.com/apache/iotdb): Java로 작성된 중국산 시계열 데이터베이스로, 사용자에게 데이터 수집, 저장, 분석 등의 서비스를 제공합니다. Hadoop, Spark, 시각화 도구(Grafana 등)와 매끄럽게 통합되어 산업 IoT 분야의 대용량 데이터 저장, 고처리량 데이터 쓰기, 복잡한 데이터 쿼리 분석 요구를 충족합니다.
- [QuestDB](https://github.com/questdb/questdb): 고처리량 쓰기와 저지연 SQL 쿼리를 지향하는 오픈소스 시계열 데이터베이스로, PostgreSQL wire protocol, REST, InfluxDB Line Protocol 등의 접속 방식을 제공합니다.

## 검색 엔진

- [Elasticsearch](https://github.com/elastic/elasticsearch "elasticsearch") (추천): 오픈소스, 분산, RESTful 검색 엔진입니다.
- [Meilisearch](https://github.com/meilisearch/meilisearch): 강력하고 빠르며 오픈소스이고 사용과 배포가 쉬운 검색 엔진으로, 중국어 검색을 지원합니다(별도 설정이 필요 없습니다).
- [Solr](https://github.com/apache/solr): Apache Lucene 위에 구축된 분산 검색 플랫폼입니다.

## 테스트

### 테스트 프레임워크

- [JUnit 5](https://github.com/junit-team/junit5): Java 및 JVM 생태계에서 흔히 쓰이는 단위 테스트 프레임워크입니다.
- [Mockito](https://github.com/mockito/mockito): Java Mock 테스트 프레임워크로, 테스트 대역(Test Double)을 사용해 만들기 어렵거나 외부 시스템에 의존하는 객체를 격리할 수 있습니다.
- [AssertJ](https://github.com/assertj/assertj): Java 및 JVM을 위한 플루언트 단언(Assertion) 라이브러리로, 테스트 단언의 가독성과 오류 메시지 품질을 높이는 데 적합합니다.
- [WireMock](https://github.com/tomakehurst/wiremock): HTTP 서비스를 모의하는 도구(Mock your APIs)입니다.
- [Testcontainers](https://github.com/testcontainers/testcontainers-java): 통합 테스트를 위해 일회용 컨테이너를 띄우며, 데이터베이스, 메시지 큐, 브라우저 및 컨테이너화할 수 있는 기타 의존성을 지원합니다.

관련 글:

- [The Practical Test Pyramid- Martin Fowler](https://martinfowler.com/articles/practical-test-pyramid.html) (아주 좋은 글입니다. 다만 영어입니다)

### 테스트 플랫폼

- [MeterSphere](https://github.com/metersphere/metersphere): 오픈소스 지속적 테스트 플랫폼으로, 테스트 관리, 인터페이스 테스트, 성능 테스트, 팀 협업 등의 기능을 아우릅니다.

### API 디버깅

- [Insomnia](https://github.com/Kong/insomnia): 크로스 플랫폼 API 클라이언트로, REST, GraphQL, WebSocket, SSE, gRPC를 지원하며 로컬과 Git 등의 데이터 저장 방식을 제공합니다.
- [Hoppscotch](https://github.com/hoppscotch/hoppscotch): 오픈소스 API 테스트 도구로, Postman, Insomnia 등 제품의 오픈소스 대체재를 지향합니다.
- [Restful Fast Request](https://github.com/dromara/fast-request): IDEA용 Postman으로, API 디버깅 도구 + API 관리 도구 + API 검색 도구입니다.

## 작업 스케줄링

- [Quartz](https://github.com/quartz-scheduler/quartz): 매우 인기 있는 오픈소스 작업 스케줄링 프레임워크로, Java 스케줄링 작업 분야의 맏형 또는 기준점이라 할 수 있습니다. 다른 많은 작업 스케줄링 프레임워크가 `quartz` 기반으로 개발되었는데, 예를 들어 Dangdang의 `elastic-job`은 `quartz`를 2차 개발한 분산 스케줄링 솔루션입니다.
- [XXL-JOB](https://github.com/xuxueli/xxl-job): 분산 작업 스케줄링 플랫폼으로, 작업 관리, 스케줄링 로그, 장애 조치(Failover), 실행기 확장 등의 기능을 제공합니다.
- [ElasticJob](https://github.com/apache/shardingsphere-elasticjob): Quartz와 ZooKeeper 기반의 분산 스케줄링 솔루션으로, 샤딩, 탄력적 확장, 장애 조치 등의 기능을 제공합니다.
- [DolphinScheduler](https://github.com/apache/dolphinscheduler): 분산형이고 확장하기 쉬운 시각적 워크플로 작업 스케줄링 플랫폼으로, 복잡한 의존 관계를 가진 작업을 오케스트레이션하는 데 사용합니다.

## 워크플로

1. [Flowable](https://github.com/flowable/flowable-engine): Activiti5의 한 갈래에서 발전한 프로젝트로 기능이 풍부하며, Activiti를 기반으로 더 강력한 CMMN(Case Management Model and Notation), DMN(Decision Model and Notation) 지원과 더 유연한 연동 옵션 등 고급 기능을 더 많이 도입했습니다.
2. [Activiti](https://github.com/Activiti/Activiti): 기능 확장이 상대적으로 보수적이며, 안정적인 BPMN 2.0 워크플로 엔진이 필요한 전통적인 기업 애플리케이션에 적합합니다.
3. [Warm-Flow](https://gitee.com/dromara/warm-flow): 중국산 오픈소스 워크플로 엔진으로, 간결하고 가볍지만 단순하지 않으며 필요한 것을 모두 갖추고 컴포넌트가 독립적이고 확장할 수 있는 것이 특징입니다.
4. [FlowLong](https://gitee.com/aizuda/flowlong): 중국산 오픈소스 워크플로 엔진으로, 중국식 결재 프로세스에 특화해 만들었습니다.

## 분산

### API 게이트웨이

- [Kong](https://github.com/Kong/kong "kong"): Kong은 클라우드 네이티브이고 빠르며 확장 가능한 분산 마이크로서비스 추상화 계층(API 게이트웨이, API 미들웨어, 경우에 따라 서비스 메시라고도 함)입니다. 2015년 오픈소스 프로젝트로 공개되었으며, 핵심 가치는 고성능과 확장성입니다.
- [ShenYu](https://github.com/apache/shenyu): 마이크로서비스 시나리오에 적합한 확장 가능한 고성능 리액티브 API 게이트웨이입니다.
- [Spring Cloud Gateway](https://github.com/spring-cloud/spring-cloud-gateway): Spring Cloud의 API 게이트웨이로, 라우팅, 필터, Rate Limiting(요청 제한), 서비스 디스커버리 통합 등의 기능을 제공합니다.
- [Zuul](https://github.com/Netflix/zuul): Netflix가 오픈소스로 공개한 L7 애플리케이션 게이트웨이로, 동적 라우팅, 모니터링, 탄력성, 보안 등의 기능을 제공합니다.

### 설정 센터

- [Apollo](https://github.com/ctripcorp/apollo "apollo")(추천): Apollo는 Ctrip의 프레임워크 부서에서 개발한 분산 설정 센터로, 애플리케이션의 환경별, 클러스터별 설정을 중앙에서 관리할 수 있고, 설정이 수정되면 애플리케이션 쪽에 실시간으로 푸시되며, 규범화된 권한과 프로세스 거버넌스 등의 특성을 갖추고 있어 마이크로서비스 설정 관리 시나리오에 적합합니다.
- [Nacos](https://github.com/alibaba/nacos)(추천): Nacos는 Spring Cloud Alibaba가 제공하는 서비스 등록·디스커버리 컴포넌트로, Consul, Eureka와 비슷합니다. 또한 분산 설정 관리 기능도 제공합니다.
- [Spring Cloud Config](https://github.com/spring-cloud/spring-cloud-config): Spring Cloud Config는 Spring Cloud 계열에서 가장 먼저 나온 설정 센터입니다. 이후 설정 센터 기능을 대체할 수 있는 Consul이 나왔지만, Config는 여전히 Spring Cloud 프로젝트에 적합하며 간단한 설정만으로 기능을 구현할 수 있습니다.
- [Consul](https://github.com/hashicorp/consul): Consul은 HashiCorp가 내놓은 오픈소스 소프트웨어로, 마이크로서비스 시스템에서의 서비스 거버넌스, 설정 센터, 컨트롤 버스 등의 기능을 제공합니다. 이 기능들은 필요에 따라 각각 단독으로 쓸 수도 있고, 함께 사용해 전방위적인 서비스 메시를 구축할 수도 있습니다. 요컨대 Consul은 완전한 서비스 메시 솔루션을 제공합니다.

### 분산 추적

- [SkyWalking](https://github.com/apache/skywalking "skywalking"): 분산, 마이크로서비스, 클라우드 네이티브 시스템을 위한 애플리케이션 성능 모니터링 및 관측성 플랫폼입니다.
- [OpenTelemetry Java](https://github.com/open-telemetry/opentelemetry-java): OpenTelemetry의 Java API와 SDK로, Trace, Metric, Log 텔레메트리 데이터를 생성하고 내보내는 데 사용합니다. 계측과 수집을 담당하며 백엔드 스토리지나 시각화 플랫폼과는 다릅니다.

### 분산 락

- [Redisson](https://github.com/redisson/redisson "redisson"): Redisson은 분산 락 측면에서 단순한 Redis 락 구현을 넘어서는 포괄적이고 강력한 지원을 제공합니다.
- [ShedLock](https://github.com/lukas-krecan/ShedLock): 분산 배포 환경의 스케줄링 작업에 락을 걸어 같은 작업이 여러 인스턴스에서 동시에 실행되는 것을 방지합니다. 스케줄링 작업의 상호 배제만 해결하며 범용 분산 락 방안은 아닙니다.

## 고성능

### 멀티 스레드

- [Dynamic Tp](https://github.com/dromara/dynamic-tp): 경량 동적 스레드 풀로, 모니터링 및 알림 기능을 내장하고 서드파티 미들웨어의 스레드 풀 관리를 통합하며 주류 설정 센터를 기반으로 합니다(Nacos, Apollo, Zookeeper, Consul, Etcd를 지원하며 SPI로 직접 구현할 수 있습니다).

### 캐시

#### 로컬 캐시

- [Caffeine](https://github.com/ben-manes/caffeine): 고성능 Java 로컬 캐시 라이브러리로, 용량, 시간, 참조 기반의 제거(Eviction) 정책을 지원합니다.
- [Guava](https://github.com/google/guava): Google의 Java 핵심 라이브러리로, 비교적 완성도 높은 로컬 캐시 구현을 내장하고 있습니다.

#### 분산 캐시

- [Redis](https://github.com/redis/redis): C 언어로 개발된 인메모리 데이터베이스로, 분산 캐시의 첫 번째 선택지입니다.
- [Dragonfly](https://github.com/dragonflydb/dragonfly): Redis 및 Memcached API와 호환되는 인메모리 데이터베이스입니다. 마이그레이션 전에 명령어 지원 범위, 영속성, 클러스터 기능, 클라이언트 동작을 확인해야 하며, 프로토콜 호환 선언만 믿고 바로 교체해서는 안 됩니다.

#### 다단계 캐시

- [JetCache](https://github.com/alibaba/jetcache): 알리바바가 오픈소스로 공개한 캐시 프레임워크로, 다단계 캐시, 분산 캐시 자동 갱신, TTL 등의 기능을 지원합니다.

### 메시지 큐

**분산 큐**:

- [RocketMQ](https://github.com/apache/rocketmq "RocketMQ"): 알리바바가 오픈소스로 공개한 고성능, 고처리량 분산 메시지 미들웨어입니다.
- [Kafka](https://github.com/apache/kafka "Kafka"): Kafka는 발행/구독 기반의 분산 메시징 시스템입니다.
- [RabbitMQ](https://github.com/rabbitmq/rabbitmq-server): Erlang으로 개발되었고 AMQP 프로토콜을 구현한 메시지 큐입니다.

### 읽기/쓰기 분리와 샤딩

- [ShardingSphere](https://github.com/apache/shardingsphere): ShardingSphere는 오픈소스 분산 데이터베이스 미들웨어 솔루션으로 이루어진 생태계로, 서로 독립적인 Sharding-JDBC, Sharding-Proxy, Sharding-Sidecar(계획 중) 3가지 제품으로 구성됩니다.

## 고가용성

### Rate Limiting(요청 제한)

분산 Rate Limiting:

- [Sentinel](https://github.com/alibaba/Sentinel)(추천): 분산 서비스 아키텍처를 위한 고가용성 보호 컴포넌트로, 주로 트래픽을 출발점으로 삼아 트래픽 제어, Circuit Breaker와 서비스 저하(Fallback), 시스템 적응형 보호 등 여러 측면에서 마이크로서비스의 안정성을 보장하도록 돕습니다.

단일 머신 Rate Limiting:

- [Bucket4j](https://github.com/vladimir-bukhtoyarov/bucket4j): 토큰/리키 버킷 알고리즘 기반의 아주 좋은 Rate Limiting 라이브러리입니다.
- [Resilience4j](https://github.com/resilience4j/resilience4j): 경량 장애 허용 컴포넌트로, Circuit Breaker, Rate Limiting, 재시도, 격리 등의 기능을 제공합니다.

### 모니터링

- [Spring Boot Admin](https://github.com/codecentric/spring-boot-admin): Spring Boot 애플리케이션을 관리하고 모니터링합니다.
- [Metrics](https://github.com/dropwizard/metrics): JVM과 애플리케이션 수준의 지표를 수집하므로 무슨 일이 일어나고 있는지 알 수 있습니다.

### 로그

- ELK: Elasticsearch, Logstash, Kibana의 조합입니다.
- Elastic Stack: ELK에 Beats 등의 데이터 수집 컴포넌트를 더한 구성입니다.
- EFK: Logstash 대신 [Fluentd](https://github.com/fluent/fluentd)를 사용하는 로그 방안입니다.

## 바이트코드 조작

- [ASM](https://asm.ow2.io/): 범용 Java 바이트코드 조작 및 분석 프레임워크입니다. 기존 클래스를 바이너리 형태로 직접 수정하거나 클래스를 동적으로 생성하는 데 사용할 수 있습니다.
- [Byte Buddy](https://github.com/raphw/byte-buddy): Java 바이트코드 생성 및 조작 라이브러리로, Java 컴파일러를 호출하지 않고도 런타임에 Java 클래스를 생성하고 수정할 수 있습니다.
- [Javassist](https://github.com/jboss-javassist/javassist): Java 바이트코드를 동적으로 편집하는 라이브러리입니다.
- [Recaf](https://github.com/Col-E/Recaf): 현대적인 Java 바이트코드 편집기로, ASM(Java 바이트코드 조작 프레임워크)을 기반으로 바이트코드를 수정하며 컴파일된 Java 애플리케이션을 편집하는 과정을 단순화합니다.
