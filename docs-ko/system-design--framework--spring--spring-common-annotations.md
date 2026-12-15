---
title: Spring&SpringMVC&SpringBoot 주요 어노테이션 정리
description: Spring과 SpringBoot의 주요 어노테이션 총정리. @Autowired, @Component, @RequestMapping 등 핵심 어노테이션의 사용법을 자세히 설명합니다.
category: 프레임워크
tag:
  - SpringBoot
  - Spring
head:
  - - meta
    - name: keywords
      content: Spring 어노테이션,Spring Boot 어노테이션,@SpringBootApplication,@Autowired,@RequestMapping,@Configuration,@Component,주요 어노테이션
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/spring-common-annotations.md

이 글에서 소개하는 Spring/SpringBoot 주요 어노테이션은 실무에서 마주치는 대부분의 일반적인 상황을 거의 다 포함한다고 해도 과언이 아닙니다. 각 어노테이션마다 구체적인 사용법을 함께 제공하므로, 이 내용을 익히고 나면 Spring Boot로 프로젝트를 개발하는 데 큰 문제가 없을 것입니다!

**왜 이 글을 쓰게 되었나요?**

최근 인터넷에서 Spring Boot 주요 어노테이션을 다룬 글 하나가 널리 퍼져 있는 것을 보았는데, 내용에 오해를 일으킬 만한 부분이 있어서 실제 사용 경험이 많지 않은 개발자에게는 도움이 되지 않을 수 있습니다. 그래서 며칠에 걸쳐 이 글을 정리했고, 여러분이 Spring 어노테이션을 더 잘 이해하고 사용하는 데 도움이 되기를 바랍니다.

**개인의 능력과 시간에 한계가 있으므로 오류나 누락이 있다면 지적해 주세요! 정말 감사드립니다!**

## Spring Boot 기본 어노테이션

`@SpringBootApplication`은 Spring Boot 애플리케이션의 핵심 어노테이션으로, 보통 메인 시작 클래스에 붙입니다.

예시:

```java
@SpringBootApplication
public class SpringSecurityJwtGuideApplication {
      public static void main(java.lang.String[] args) {
        SpringApplication.run(SpringSecurityJwtGuideApplication.class, args);
    }
}
```

`@SpringBootApplication`은 아래 세 어노테이션을 합친 것으로 볼 수 있습니다.

- **`@EnableAutoConfiguration`**: Spring Boot의 자동 설정 메커니즘을 활성화합니다.
- **`@ComponentScan`**: `@Component`, `@Service`, `@Repository`, `@Controller` 등의 어노테이션이 붙은 클래스를 스캔합니다.
- **`@Configuration`**: 추가 Spring Bean을 등록하거나 다른 설정 클래스를 가져오는 것을 허용합니다.

소스 코드는 다음과 같습니다.

```java
package org.springframework.boot.autoconfigure;
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Inherited
@SpringBootConfiguration
@EnableAutoConfiguration
@ComponentScan(excludeFilters = {
    @Filter(type = FilterType.CUSTOM, classes = TypeExcludeFilter.class),
    @Filter(type = FilterType.CUSTOM, classes = AutoConfigurationExcludeFilter.class) })
public @interface SpringBootApplication {
   ......
}

package org.springframework.boot;
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Configuration
public @interface SpringBootConfiguration {

}
```

## Spring Bean

### 의존성 주입(Dependency Injection, DI)

`@Autowired`는 의존성(즉, 다른 Spring Bean)을 자동으로 주입하는 데 사용합니다. 생성자, 필드, Setter 메서드 또는 설정 메서드에 붙일 수 있으며, Spring 컨테이너가 타입이 일치하는 Bean을 자동으로 찾아 주입합니다.

```java
@Service
public class UserServiceImpl implements UserService {
    // ...
}

@RestController
public class UserController {
    // 필드 주입
    @Autowired
    private UserService userService;
    // ...
}
```

같은 타입의 Bean이 여러 개 존재하면 `@Autowired`의 기본 동작인 타입 기반 주입이 모호해질 수 있습니다. 이때는 `@Qualifier`와 함께 사용해 Bean 이름을 지정함으로써 주입할 인스턴스를 정확하게 선택할 수 있습니다.

```java
@Repository("userRepositoryA")
public class UserRepositoryA implements UserRepository { /* ... */ }

@Repository("userRepositoryB")
public class UserRepositoryB implements UserRepository { /* ... */ }

@Service
public class UserService {
    @Autowired
    @Qualifier("userRepositoryA") // 이름이 "userRepositoryA"인 Bean을 주입하도록 지정
    private UserRepository userRepository;
    // ...
}
```

`@Primary` 역시 같은 타입의 Bean 인스턴스가 여러 개 존재할 때의 주입 문제를 해결하기 위한 것입니다. Bean을 정의할 때(예: `@Bean` 또는 클래스 어노테이션 사용) `@Primary`를 추가하면, 그 Bean이 **우선적으로** 주입되는 대상임을 나타냅니다. `@Autowired`로 주입할 때 `@Qualifier`로 이름을 지정하지 않았다면 Spring은 `@Primary`가 붙은 Bean을 우선 선택합니다.

```java
@Primary // UserRepositoryA를 우선 주입 대상으로 지정
@Repository("userRepositoryA")
public class UserRepositoryA implements UserRepository { /* ... */ }

@Repository("userRepositoryB")
public class UserRepositoryB implements UserRepository { /* ... */ }

@Service
public class UserService {
    @Autowired // UserRepositoryA가 @Primary이므로 자동으로 UserRepositoryA가 주입됨
    private UserRepository userRepository;
    // ...
}
```

`@Resource(name="beanName")`은 JSR-250 규격에서 정의한 어노테이션으로, 마찬가지로 의존성 주입에 사용합니다. 기본적으로 **이름(by Name)** 으로 Bean을 찾아 주입하는 반면, `@Autowired`는 기본적으로 **타입(by Type)** 으로 찾습니다. `name` 속성을 지정하지 않으면 필드 이름이나 메서드 이름으로 Bean을 찾으려 하고, 찾지 못하면 타입 기반 조회(`@Autowired`와 유사)로 되돌아갑니다.

`@Resource`는 필드와 Setter 메서드에만 붙일 수 있으며 생성자 주입은 지원하지 않습니다.

```java
@Service
public class UserService {
    @Resource(name = "userRepositoryA")
    private UserRepository userRepository;
    // ...
}
```

### Bean 스코프

`@Scope("scopeName")`은 Spring Bean의 스코프, 즉 Bean 인스턴스의 생명 주기와 가시 범위를 정의합니다. 자주 쓰는 스코프는 다음과 같습니다.

- **singleton** : IoC 컨테이너에 Bean 인스턴스가 하나만 존재합니다. Spring의 Bean은 기본적으로 모두 싱글톤이며, 싱글톤 디자인 패턴을 적용한 것입니다.
- **prototype** : 가져올 때마다 새로운 Bean 인스턴스를 생성합니다. 즉, `getBean()`을 연속으로 두 번 호출하면 서로 다른 Bean 인스턴스를 얻습니다.
- **request** (Web 애플리케이션에서만 사용 가능): HTTP 요청이 올 때마다 새로운 Bean(요청 Bean)을 생성하며, 이 Bean은 현재 HTTP request 안에서만 유효합니다.
- **session** (Web 애플리케이션에서만 사용 가능): 새로운 session에서 오는 HTTP 요청마다 새로운 Bean(세션 Bean)을 생성하며, 이 Bean은 현재 HTTP session 안에서만 유효합니다.
- **application/global-session** (Web 애플리케이션에서만 사용 가능): 각 Web 애플리케이션이 시작될 때 Bean(애플리케이션 Bean)을 하나 생성하며, 이 Bean은 현재 애플리케이션이 실행되는 동안에만 유효합니다.
- **websocket** (Web 애플리케이션에서만 사용 가능): WebSocket 세션마다 새로운 Bean을 생성합니다.

```java
@Component
// 가져올 때마다 새로운 PrototypeBean 인스턴스를 생성
@Scope("prototype")
public class PrototypeBean {
    // ...
}
```

### Bean 등록

Spring 컨테이너는 어떤 클래스를 Bean으로 관리해야 하는지 알아야 합니다. `@Bean` 메서드로 명시적으로 선언하는 방법(보통 `@Configuration` 클래스 안에서)도 있지만, 더 흔한 방법은 Stereotype(구성형) 어노테이션으로 클래스를 표시하고 컴포넌트 스캔(Component Scanning) 메커니즘과 함께 사용해 Spring이 이 클래스들을 자동으로 발견하여 Bean으로 등록하게 하는 것입니다. 이렇게 등록된 Bean은 이후 `@Autowired` 등의 방식으로 다른 컴포넌트에 주입할 수 있습니다.

다음은 Bean을 등록할 때 흔히 사용하는 어노테이션입니다.

- `@Component`: 범용 어노테이션으로, 어떤 클래스든 `Spring` 컴포넌트로 표시할 수 있습니다. 어떤 Bean이 어느 계층에 속하는지 애매하다면 `@Component`를 사용하면 됩니다.
- `@Repository` : 영속성 계층, 즉 Dao 계층에 해당하며 주로 데이터베이스 관련 작업에 사용합니다.
- `@Service` : 서비스 계층에 해당하며, 주로 복잡한 로직을 다루고 Dao 계층을 사용해야 합니다.
- `@Controller` : Spring MVC 컨트롤러 계층에 해당하며, 주로 사용자 요청을 받아 Service 계층을 호출하고 그 결과 데이터를 프런트엔드 페이지로 반환합니다.
- `@RestController`: 조합 어노테이션으로 `@Controller` + `@ResponseBody`와 동일합니다. RESTful Web 서비스의 컨트롤러를 만드는 데 특화되어 있습니다. `@RestController`가 붙은 클래스의 모든 핸들러 메서드(handler methods)는 반환값이 자동으로 직렬화(보통 JSON)되어 HTTP 응답 본문에 쓰이며, 뷰 이름으로 해석되지 않습니다.

`@Controller` vs `@RestController`:

- `@Controller`: 주로 전통적인 Spring MVC 애플리케이션에서 사용하며, 메서드의 반환값은 보통 논리적인 뷰 이름이고 뷰 리졸버가 페이지를 렌더링해야 합니다. 데이터(예: JSON)를 반환하려면 메서드에 `@ResponseBody` 어노테이션을 추가로 붙여야 합니다.
- `@RestController`: 데이터를 반환하는 RESTful API를 만들기 위해 설계되었습니다. 클래스에 이 어노테이션을 사용하면 모든 메서드의 반환값이 기본적으로 응답 본문 내용으로 처리되며(모든 메서드에 암묵적으로 `@ResponseBody`가 붙은 것과 같음), 보통 JSON이나 XML 데이터를 반환하는 데 사용합니다. 최근의 프런트엔드·백엔드 분리 애플리케이션에서는 `@RestController`가 더 흔히 쓰이는 선택입니다.

`@RestController`와 `@Controller`의 비교는 다음 글을 참고하세요: [@RestController vs @Controller](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247485544&idx=1&sn=3cc95b88979e28fe3bfe539eb421c6d8&chksm=cea247a3f9d5ceb5e324ff4b8697adc3e828ecf71a3468445e70221cce768d1e722085359907&token=1725092312&lang=zh_CN#rd).

## 설정

### 설정 클래스 선언

`@Configuration`은 주로 어떤 클래스가 Spring의 설정 클래스임을 선언하는 데 사용합니다. `@Component` 어노테이션으로 대체할 수도 있지만, `@Configuration`은 해당 클래스의 용도(Bean 정의)를 더 명확하게 나타내어 의미가 분명하고, Spring이 특정한 처리(예: CGLIB 프록시를 통해 `@Bean` 메서드의 싱글톤 동작 보장)를 하기에도 좋습니다.

```java
@Configuration
public class AppConfig {

    // @Bean 어노테이션은 설정 클래스에서 Bean을 선언하는 데 사용
    @Bean
    public TransferService transferService() {
        return new TransferServiceImpl();
    }

    // 설정 클래스에는 @Bean 메서드를 하나 이상 포함할 수 있습니다.
}
```

### 설정 정보 읽기

애플리케이션을 개발하다 보면 데이터베이스 연결 정보, 서드파티 서비스(예: 알리바바 클라우드 OSS, 문자 메시지 서비스, 위챗 인증)의 키나 주소 같은 설정 정보를 관리해야 하는 경우가 많습니다. 보통 이런 정보는 관리와 수정이 쉽도록 **설정 파일**(예: `application.yml` 또는 `application.properties`)에 **한곳에 모아 둡니다**.

Spring은 이러한 설정 정보를 읽는 편리한 방법을 여러 가지 제공합니다. 다음과 같은 `application.yml` 파일이 있다고 가정해 봅시다.

```yaml
wuhan2020: 2020년 초 우한에서 신종 코로나바이러스가 발생해 피해가 심각했지만, 저는 모든 것이 지나가리라 믿습니다! 힘내라 우한! 힘내라 중국!

my-profile:
  name: Guide형
  email: koushuangbwcx@163.com

library:
  location: 후베이 우한 힘내라 중국 힘내라
  books:
    - name: 천재 기본법
      description: 스물두 살의 린자오시는 아버지가 알츠하이머병 진단을 받은 날, 오랫동안 짝사랑해 온 학교의 남신 페이즈가 곧 유학을 떠난다는 소식을 듣게 된다. 상대가 합격한 학교는 바로 예전에 아버지 때문에 그녀가 포기했던 그 학교였다.
    - name: 시간의 질서
      description: 왜 우리는 미래가 아니라 과거를 기억할까? 시간이 '흐른다'는 것은 무엇을 의미할까? 우리가 시간 안에 존재하는 것일까, 아니면 시간이 우리 안에 존재하는 것일까? 카를로 로벨리는 시적인 문장으로 우리를 이 오래된 난제, 곧 시간의 본질에 대한 사색으로 초대한다.
    - name: 대단한 나
      description: 새로운 습관은 어떻게 기를까? 마음은 어떻게 더 성숙해질까? 질 높은 관계는 어떻게 맺을까? 인생의 힘든 순간은 어떻게 이겨낼까?
```

다음은 설정을 읽는 대표적인 방법 몇 가지입니다.

1、`@Value("${property.key}")`는 설정 파일(예: `application.properties` 또는 `application.yml`)의 단일 속성 값을 주입합니다. Spring 표현식 언어(SpEL)도 지원하므로 더 복잡한 주입 로직도 구현할 수 있습니다.

```java
@Value("${wuhan2020}")
String wuhan2020;
```

2、`@ConfigurationProperties`는 설정 정보를 읽어 Bean과 바인딩할 수 있으며, 더 많이 사용됩니다.

```java
@Component
@ConfigurationProperties(prefix = "library")
class LibraryProperties {
    @NotEmpty
    private String location;
    private List<Book> books;

    @Setter
    @Getter
    @ToString
    static class Book {
        String name;
        String description;
    }
  getter/setter 생략
  ......
}
```

일반적인 Spring Bean처럼 클래스에 주입해서 사용할 수 있습니다.

```java
@Service
public class LibraryService {

    private final LibraryProperties libraryProperties;

    @Autowired
    public LibraryService(LibraryProperties libraryProperties) {
        this.libraryProperties = libraryProperties;
    }

    public void printLibraryInfo() {
        System.out.println(libraryProperties);
    }
}
```

### 지정한 설정 파일 로드

`@PropertySource` 어노테이션을 사용하면 사용자 정의 설정 파일을 로드할 수 있습니다. 일부 설정 정보를 별도로 저장해야 하는 상황에 적합합니다.

```java
@Component
@PropertySource("classpath:website.properties")

class WebSite {
    @Value("${url}")
    private String url;

  getter/setter 생략
  ......
}
```

**주의**: `@PropertySource`를 사용할 때는 외부 파일 경로가 올바르고 파일이 클래스패스(classpath)에 있는지 확인해야 합니다.

더 자세한 내용은 제가 쓴 다음 글을 참고하세요: [10분 만에 끝내는 SpringBoot 설정 파일 우아하게 읽기](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247486181&idx=2&sn=10db0ae64ef501f96a5b0dbc4bd78786&chksm=cea2452ef9d5cc384678e456427328600971180a77e40c13936b19369672ca3e342c26e92b50&token=816772476&lang=zh_CN#rd) (중국어 글).

## MVC

### HTTP 요청

**자주 사용하는 5가지 요청 유형:**

- **GET**: 서버에서 특정 리소스를 가져오도록 요청합니다. 예: `GET /users`(모든 학생 조회)
- **POST**: 서버에 새로운 리소스를 생성합니다. 예: `POST /users`(학생 생성)
- **PUT**: 서버의 리소스를 갱신합니다(클라이언트가 갱신된 리소스 전체를 제공). 예: `PUT /users/12`(번호가 12인 학생 갱신)
- **DELETE**: 서버에서 특정 리소스를 삭제합니다. 예: `DELETE /users/12`(번호가 12인 학생 삭제)
- **PATCH**: 서버의 리소스를 갱신합니다(클라이언트가 변경할 속성만 제공하므로 부분 갱신으로 볼 수 있음). 사용 빈도가 낮아 여기서는 예시를 생략합니다.

#### GET 요청

`@GetMapping("users")`는 `@RequestMapping(value="/users",method=RequestMethod.GET)`와 같습니다.

```java
@GetMapping("/users")
public ResponseEntity<List<User>> getAllUsers() {
  return ResponseEntity.ok(userRepository.findAll());
}
```

#### POST 요청

`@PostMapping("users")`는 `@RequestMapping(value="/users",method=RequestMethod.POST)`와 같습니다.

`@PostMapping`은 보통 `@RequestBody`와 함께 사용해 JSON 데이터를 받아 Java 객체로 매핑합니다.

```java
@PostMapping("/users")
public ResponseEntity<User> createUser(@Valid @RequestBody UserCreateRequest userCreateRequest) {
  User user = userService.create(userCreateRequest);
  return ResponseEntity.status(HttpStatus.CREATED).body(user);
}
```

#### PUT 요청

`@PutMapping("/users/{userId}")`는 `@RequestMapping(value="/users/{userId}",method=RequestMethod.PUT)`와 같습니다.

```java
@PutMapping("/users/{userId}")
public ResponseEntity<User> updateUser(@PathVariable(value = "userId") Long userId,
  @Valid @RequestBody UserUpdateRequest userUpdateRequest) {
  ......
}
```

#### DELETE 요청

`@DeleteMapping("/users/{userId}")`는 `@RequestMapping(value="/users/{userId}",method=RequestMethod.DELETE)`와 같습니다.

```java
@DeleteMapping("/users/{userId}")
public ResponseEntity deleteUser(@PathVariable(value = "userId") Long userId){
  ......
}
```

#### PATCH 요청

실제 프로젝트에서는 보통 PUT만으로 부족해졌을 때 비로소 PATCH 요청으로 데이터를 갱신합니다.

```java
  @PatchMapping("/profile")
  public ResponseEntity updateStudent(@RequestBody StudentUpdateRequest studentUpdateRequest) {
        studentRepository.updateDetail(studentUpdateRequest);
        return ResponseEntity.ok().build();
    }
```

### 파라미터 바인딩

HTTP 요청을 처리할 때 Spring MVC는 요청 파라미터를 메서드 파라미터에 바인딩하기 위한 여러 어노테이션을 제공합니다. 자주 쓰는 파라미터 바인딩 방식은 다음과 같습니다.

#### URL 경로에서 파라미터 추출

`@PathVariable`은 URL 경로에서 파라미터를 추출하는 데 사용합니다. 예:

```java
@GetMapping("/klasses/{klassId}/teachers")
public List<Teacher> getTeachersByClass(@PathVariable("klassId") Long klassId) {
    return teacherService.findTeachersByClass(klassId);
}
```

요청 URL이 `/klasses/123/teachers`이면 `klassId = 123`입니다.

#### 쿼리 파라미터 바인딩

`@RequestParam`은 쿼리 파라미터를 바인딩하는 데 사용합니다. 예:

```java
@GetMapping("/klasses/{klassId}/teachers")
public List<Teacher> getTeachersByClass(@PathVariable Long klassId,
                                        @RequestParam(value = "type", required = false) String type) {
    return teacherService.findTeachersByClassAndType(klassId, type);
}
```

요청 URL이 `/klasses/123/teachers?type=web`이면 `klassId = 123`, `type = web`입니다.

#### 요청 본문의 JSON 데이터 바인딩

`@RequestBody`는 Request 요청(POST, PUT, DELETE, GET 요청 모두 가능)의 body 부분을 읽되 **Content-Type이 application/json** 형식인 데이터를 대상으로 하며, 데이터를 받으면 자동으로 Java 객체에 바인딩합니다. 시스템은 `HttpMessageConverter` 또는 사용자 정의 `HttpMessageConverter`를 사용해 요청 body의 json 문자열을 java 객체로 변환합니다.

간단한 예제로 기본 사용법을 보여 드리겠습니다!

회원가입 API가 있다고 합시다.

```java
@PostMapping("/sign-up")
public ResponseEntity signUp(@RequestBody @Valid UserRegisterRequest userRegisterRequest) {
  userService.save(userRegisterRequest);
  return ResponseEntity.ok().build();
}
```

`UserRegisterRequest` 객체:

```java
@Data
@AllArgsConstructor
@NoArgsConstructor
public class UserRegisterRequest {
    @NotBlank
    private String userName;
    @NotBlank
    private String password;
    @NotBlank
    private String fullName;
}
```

이 API로 post 요청을 보내면서 body에 JSON 데이터를 담습니다.

```json
{ "userName": "coder", "fullName": "shuangkou", "password": "123456" }
```

그러면 백엔드가 json 형식의 데이터를 `UserRegisterRequest` 클래스에 바로 매핑할 수 있습니다.

![](https://raw.githubusercontent.com/Snailclimb/JavaGuide/2396368b87f709950cac95fe9eea75afa9230515/docs/system-design/framework/spring/images/spring-annotations/@RequestBody.png)

**주의**:

- 메서드에는 `@RequestBody` 파라미터를 하나만 둘 수 있지만, `@PathVariable`과 `@RequestParam`은 여러 개 둘 수 있습니다.
- 복잡한 객체를 여러 개 받아야 한다면 하나의 객체로 합칠 것을 권장합니다.

## 데이터 검증

데이터 검증은 시스템의 안정성과 보안을 지키는 핵심 단계입니다. 사용자 인터페이스(프런트엔드)에서 이미 데이터 검증을 했더라도 **백엔드 서비스는 받은 데이터를 반드시 다시 검증해야 합니다**. 프런트엔드 검증은 쉽게 우회할 수 있기 때문입니다(예: 개발자 도구로 요청을 수정하거나 Postman, curl 같은 HTTP 도구로 API를 직접 호출). 그러면 악의적이거나 잘못된 데이터가 곧바로 백엔드로 전송될 수 있습니다. 따라서 백엔드 검증은 잘못된 데이터를 막고, 데이터 일관성을 유지하며, 비즈니스 로직이 올바르게 실행되도록 보장하는 마지막이자 가장 중요한 방어선입니다.

Bean Validation은 JavaBean 파라미터 검증 표준을 정의한 규격(JSR 303, 349, 380)으로, JavaBean의 속성에 바로 붙일 수 있는 일련의 어노테이션을 제공해 간편하게 파라미터를 검증할 수 있게 해 줍니다.

- **JSR 303 (Bean Validation 1.0):** 기초를 확립했습니다. 핵심 검증 어노테이션(`@NotNull`, `@Size`, `@Min`, `@Max` 등)을 도입하고, 어노테이션으로 JavaBean의 속성을 검증하는 방법을 정의했으며, 중첩 객체 검증과 사용자 정의 검증기를 지원합니다.
- **JSR 349 (Bean Validation 1.1):** 1.0을 확장했습니다. 예를 들어 메서드 파라미터와 반환값 검증을 지원하고, 그룹 검증(Group Validation) 처리를 강화했습니다.
- **JSR 380 (Bean Validation 2.0):** Java 8의 새로운 기능을 수용하고 몇 가지를 개선했습니다. 예를 들어 `java.time` 패키지의 날짜·시간 타입을 지원하고, 새로운 검증 어노테이션(`@NotEmpty`, `@NotBlank` 등)을 도입했습니다.

Bean Validation 자체는 **규격(인터페이스와 어노테이션)** 일 뿐이므로, 검증 로직을 실행하려면 이 규격을 구현한 **구체적인 프레임워크**가 필요합니다. 현재 **Hibernate Validator**가 Bean Validation 규격의 가장 공식적이고 널리 쓰이는 참조 구현체입니다.

- Hibernate Validator 4.x는 Bean Validation 1.0(JSR 303)을 구현합니다.
- Hibernate Validator 5.x는 Bean Validation 1.1(JSR 349)을 구현합니다.
- Hibernate Validator 6.x는 Bean Validation 2.0(JSR 380)을 구현하며 `javax.validation` 패키지명을 사용합니다.
- Hibernate Validator 7.x와 8.x는 Jakarta Bean Validation 3.0을 구현하며 `jakarta.validation` 패키지명을 사용합니다. Hibernate Validator 9.x는 Jakarta Validation 3.1을 구현합니다.

Spring Boot 프로젝트에서 Bean Validation을 사용하는 것은 Spring Boot의 자동 설정 덕분에 매우 간편합니다. 의존성을 추가할 때는 다음을 유의해야 합니다.

- 초기 버전의 Spring Boot(보통 2.3.x 이전)에서는 `spring-boot-starter-web` 의존성에 hibernate-validator가 기본으로 포함되어 있었습니다. 따라서 Web Starter를 추가했다면 검증 관련 의존성을 따로 추가할 필요가 없습니다.
- Spring Boot 2.3.x 버전부터는 더 세밀한 의존성 관리를 위해 검증 관련 의존성이 spring-boot-starter-web에서 분리되었습니다. 프로젝트가 이 버전 또는 그 이후 버전을 사용하면서 Bean Validation 기능이 필요하다면 `spring-boot-starter-validation` 의존성을 명시적으로 추가해야 합니다.

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>
```

![](https://oss.javaguide.cn/2021/03/c7bacd12-1c1a-4e41-aaaf-4cad840fc073.png)

SpringBoot가 아닌 프로젝트에서는 관련 의존성 패키지를 직접 추가해야 합니다. 여기서는 자세히 설명하지 않으며, 제가 쓴 다음 글을 참고하세요: [Spring/Spring Boot에서 파라미터 검증은 어떻게 할까? 알아야 할 내용이 모두 여기에 있습니다!](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247485783&idx=1&sn=a407f3b75efa17c643407daa7fb2acd6&chksm=cea2469cf9d5cf8afbcd0a8a1c9cc4294d6805b8e01bee6f76bb2884c5bc15478e91459def49&token=292197051&lang=zh_CN#rd) (중국어 글).

👉 주의할 점: Hibernate Validator 전용 제약 어노테이션보다 Bean Validation/Jakarta Validation 규격이 제공하는 제약 어노테이션을 우선 사용하세요. Spring Boot 2.x에서는 보통 `javax.validation.constraints`를, Spring Boot 3.x 이상에서는 `jakarta.validation.constraints`를 사용합니다.

### 자주 사용하는 필드 검증 어노테이션

Bean Validation 규격과 그 구현체(예: Hibernate Validator)는 선언적으로 검증 규칙을 정의할 수 있는 풍부한 어노테이션을 제공합니다. 다음은 자주 쓰는 어노테이션과 설명입니다.

- `@NotNull`: 어노테이션이 붙은 요소(모든 타입)가 `null`이면 안 되는지 검사합니다.
- `@NotEmpty`: 어노테이션이 붙은 요소(예: `CharSequence`, `Collection`, `Map`, `Array`)가 `null`이 아니고 크기/길이도 0이 아닌지 검사합니다. 주의: 문자열의 경우 `@NotEmpty`는 `" "`처럼 공백 문자를 포함한 문자열을 허용합니다.
- `@NotBlank`: 어노테이션이 붙은 `CharSequence`(예: `String`)가 `null`이 아니고, 앞뒤 공백을 제거한 길이가 0보다 커야 하는지 검사합니다(즉, 공백 문자열이면 안 됨).
- `@Null`: 어노테이션이 붙은 요소가 반드시 `null`이어야 하는지 검사합니다.
- `@AssertTrue` / `@AssertFalse`: 어노테이션이 붙은 `boolean` 또는 `Boolean` 타입 요소가 반드시 `true` / `false`인지 검사합니다.
- `@Min(value)` / `@Max(value)`: 어노테이션이 붙은 숫자 타입(또는 그 문자열 표현)의 값이 지정한 `value` 이상 / 이하인지 검사합니다. 정수 타입(`byte`, `short`, `int`, `long`, `BigInteger` 등)에 적용됩니다.
- `@DecimalMin(value)` / `@DecimalMax(value)`: `@Min` / `@Max`와 기능이 비슷하지만 소수를 포함하는 숫자 타입(`BigDecimal`, `BigInteger`, `CharSequence`, `byte`, `short`, `int`, `long` 및 그 래퍼 클래스)에 적용됩니다. `value`는 숫자의 문자열 표현이어야 합니다.
- `@Size(min=, max=)`: 어노테이션이 붙은 요소(예: `CharSequence`, `Collection`, `Map`, `Array`)의 크기/길이가 지정한 `min`과 `max` 범위 안(경계 포함)에 있는지 검사합니다.
- `@Digits(integer=, fraction=)`: 어노테이션이 붙은 숫자 타입(또는 그 문자열 표현) 값의 정수 부분 자릿수가 `integer` 이하이고, 소수 부분 자릿수가 `fraction` 이하인지 검사합니다.
- `@Pattern(regexp=, flags=)`: 어노테이션이 붙은 `CharSequence`(예: `String`)가 지정한 정규 표현식(`regexp`)과 일치하는지 검사합니다. `flags`로 매칭 모드(예: 대소문자 무시)를 지정할 수 있습니다.
- `@Email`: 어노테이션이 붙은 `CharSequence`(예: `String`)가 Email 형식에 맞는지 검사합니다(비교적 느슨한 정규 표현식이 내장되어 있음).
- `@Past` / `@Future`: 어노테이션이 붙은 날짜 또는 시간 타입(`java.util.Date`, `java.util.Calendar`, JSR 310 `java.time` 패키지의 타입)이 현재 시각보다 이전 / 이후인지 검사합니다.
- `@PastOrPresent` / `@FutureOrPresent`: `@Past` / `@Future`와 비슷하지만 현재 시각과 같은 경우도 허용합니다.
- ……

### 요청 본문(RequestBody) 검증

Controller 메서드가 `@RequestBody` 어노테이션으로 요청 본문을 받아 객체에 바인딩할 때, 해당 파라미터 앞에 `@Valid` 어노테이션을 추가하면 그 객체에 대한 검증이 수행됩니다. 검증에 실패하면 `MethodArgumentNotValidException`이 발생합니다.

```java
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Person {
    @NotNull(message = "classId는 비어 있으면 안 됩니다")
    private String classId;

    @Size(max = 33)
    @NotNull(message = "name은 비어 있으면 안 됩니다")
    private String name;

    @Pattern(regexp = "((^Man$|^Woman$|^UGM$))", message = "sex 값이 허용 범위에 없습니다")
    @NotNull(message = "sex는 비어 있으면 안 됩니다")
    private String sex;

    @Email(message = "email 형식이 올바르지 않습니다")
    @NotNull(message = "email은 비어 있으면 안 됩니다")
    private String email;
}


@RestController
@RequestMapping("/api")
public class PersonController {
    @PostMapping("/person")
    public ResponseEntity<Person> getPerson(@RequestBody @Valid Person person) {
        return ResponseEntity.ok().body(person);
    }
}
```

### 요청 파라미터(Path Variables와 Request Parameters) 검증

메서드 파라미터에 직접 매핑되는 단순 타입 데이터(예: 경로 변수 `@PathVariable` 또는 요청 파라미터 `@RequestParam`)는 Spring Framework 버전에 따라 검증 방식이 달라집니다.

1. **Spring Framework 6.1 이상**: Spring MVC가 Handler Method Validation을 내장 지원합니다. `@Min`, `@Max`, `@Size`, `@Pattern` 등의 제약 어노테이션을 메서드 파라미터에 바로 붙이면 됩니다. Controller 클래스에 `@Validated`를 추가하지 마세요. 추가하면 AOP 기반 메서드 검증으로 바뀝니다.
2. **Spring Framework 6.0 및 그 이전 버전**: 보통 Controller 클래스에 Spring이 제공하는 `@Validated`를 추가해, 메서드 검증 인프라로 파라미터 제약을 처리해야 합니다.

아래는 Spring Framework 6.1 이상의 내장 검증 방식을 예로 든 것입니다.

```java
@RestController
@RequestMapping("/api")
public class PersonController {

    @GetMapping("/person/{id}")
    public ResponseEntity<Integer> getPersonByID(
            @PathVariable("id")
            @Max(value = 5, message = "ID는 5를 초과할 수 없습니다")
            Integer id
    ) {
        // Spring MVC 6.1+는 메서드 본문에 진입하기 전에 HandlerMethodValidationException을 던집니다.
        return ResponseEntity.ok().body(id);
    }

    @GetMapping("/person")
    public ResponseEntity<String> findPersonByName(
            @RequestParam("name")
            @NotBlank(message = "이름은 비어 있으면 안 됩니다") // @RequestParam에도 동일하게 적용됨
            @Size(max = 10, message = "이름 길이는 10을 초과할 수 없습니다")
            String name
    ) {
        return ResponseEntity.ok().body("Found person: " + name);
    }
}
```

## 전역 예외 처리

Spring 프로젝트에 필수인 Controller 계층의 전역 예외 처리를 소개하겠습니다.

**관련 어노테이션:**

1. `@ControllerAdvice` : 전역 예외 처리 클래스를 정의하는 어노테이션
2. `@ExceptionHandler` : 예외 처리 메서드를 선언하는 어노테이션

어떻게 사용할까요? 앞서 5절 파라미터 검증 부분을 예로 들어 보겠습니다. 메서드 파라미터가 올바르지 않으면 `MethodArgumentNotValidException`이 발생하는데, 이 예외를 처리해 보겠습니다.

```java
@ControllerAdvice
@ResponseBody
public class GlobalExceptionHandler {

    /**
     * 요청 파라미터 예외 처리
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleMethodArgumentNotValidException(MethodArgumentNotValidException ex, HttpServletRequest request) {
       ......
    }
}
```

Spring Boot 예외 처리에 관한 더 자세한 내용은 제가 쓴 다음 두 글을 참고하세요.

1. [SpringBoot에서 예외를 처리하는 몇 가지 일반적인 방법](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247485568&idx=2&sn=c5ba880fd0c5d82e39531fa42cb036ac&chksm=cea2474bf9d5ce5dcbc6a5f6580198fdce4bc92ef577579183a729cb5d1430e4994720d59b34&token=2133161636&lang=zh_CN#rd) (중국어 글)
2. [열거형으로 간단히 만드는 우아한 Spring Boot 전역 예외 처리!](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247486379&idx=2&sn=48c29ae65b3ed874749f0803f0e4d90e&chksm=cea24460f9d5cd769ed53ad7e17c97a7963a89f5350e370be633db0ae8d783c3a3dbd58c70f8&token=1054498516&lang=zh_CN#rd) (중국어 글)

## 트랜잭션

트랜잭션을 시작하려는 메서드에 `@Transactional` 어노테이션을 사용하면 됩니다!

```java
@Transactional(rollbackFor = Exception.class)
public void save() {
  ......
}

```

Exception은 런타임 예외 RuntimeException과 비런타임 예외로 나뉩니다. `@Transactional` 어노테이션에 `rollbackFor` 속성을 설정하지 않으면 트랜잭션은 `RuntimeException`을 만났을 때만 롤백됩니다. `rollbackFor=Exception.class`를 추가하면 비런타임 예외를 만났을 때도 트랜잭션이 롤백되도록 할 수 있습니다.

`@Transactional` 어노테이션은 일반적으로 `클래스` 또는 `메서드`에 사용할 수 있습니다.

- **클래스에 적용**: `@Transactional` 어노테이션을 클래스에 붙이면 해당 클래스의 모든 public 메서드가 동일한 트랜잭션 속성 정보를 갖도록 설정됩니다.
- **메서드에 적용**: 클래스에도 `@Transactional`이 설정되어 있고 메서드에도 `@Transactional`이 설정되어 있으면, 메서드의 트랜잭션 설정이 클래스의 트랜잭션 설정 정보를 덮어씁니다.

Spring 트랜잭션에 관한 더 자세한 내용은 제가 쓴 다음 글을 참고하세요: [어쩌면 가장 멋진 Spring 트랜잭션 관리 상세 해설](system-design--framework--spring--spring-transaction.md).

## JPA

Spring Data JPA는 개발자가 ORM(객체 관계 매핑)을 손쉽게 구현할 수 있도록 도와주는 여러 어노테이션과 기능을 제공합니다.

### 테이블 생성

`@Entity`는 클래스를 JPA 엔티티 클래스로 선언하여 데이터베이스의 테이블과 매핑합니다. `@Table`은 엔티티에 대응하는 테이블 이름을 지정합니다.

```java
@Entity
@Table(name = "role")
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String description;

    // getter/setter 생략
}
```

### 기본 키 생성 전략

`@Id`는 필드를 기본 키로 선언합니다. `@GeneratedValue`는 기본 키의 생성 전략을 지정합니다.

Jakarta Persistence 3.1은 5가지 기본 키 생성 전략을 제공합니다.

- **`GenerationType.TABLE`**: 데이터베이스 테이블을 통해 기본 키를 생성합니다.
- **`GenerationType.SEQUENCE`**: 데이터베이스 시퀀스를 통해 기본 키를 생성합니다(Oracle 등의 데이터베이스에 적합).
- **`GenerationType.IDENTITY`**: 기본 키가 자동 증가합니다(MySQL 등의 데이터베이스에 적합).
- **`GenerationType.UUID`**: RFC 4122 UUID를 생성하며, `UUID` 또는 `String` 타입 기본 키에 적합합니다.
- **`GenerationType.AUTO`**: JPA가 적절한 생성 전략을 자동으로 선택합니다(기본 전략).

```java
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)
private Long id;
```

`@GenericGenerator`로 사용자 정의 기본 키 생성 전략을 선언할 수 있습니다.

```java
@Id
@GeneratedValue(generator = "IdentityIdGenerator")
@GenericGenerator(name = "IdentityIdGenerator", strategy = "identity")
private Long id;
```

다음과 같습니다.

```java
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)
private Long id;
```

아래는 구버전 Hibernate 내부 구현의 소스 코드 발췌로, 당시 Hibernate가 지원하던 문자열 생성기 전략을 보여 줍니다. 이는 JPA/Jakarta Persistence 표준 API에 속하지 않으며, 위의 표준 `GenerationType` 열거형을 대체할 수도 없습니다. 새 프로젝트에서는 사용하는 Hibernate 버전의 공식 문서를 기준으로 삼아야 합니다.

```java
public class DefaultIdentifierGeneratorFactory
    implements MutableIdentifierGeneratorFactory, Serializable, ServiceRegistryAwareService {

  @SuppressWarnings("deprecation")
  public DefaultIdentifierGeneratorFactory() {
    register( "uuid2", UUIDGenerator.class );
    register( "guid", GUIDGenerator.class );      // can be done with UUIDGenerator + strategy
    register( "uuid", UUIDHexGenerator.class );      // "deprecated" for new use
    register( "uuid.hex", UUIDHexGenerator.class );   // uuid.hex is deprecated
    register( "assigned", Assigned.class );
    register( "identity", IdentityGenerator.class );
    register( "select", SelectGenerator.class );
    register( "sequence", SequenceStyleGenerator.class );
    register( "seqhilo", SequenceHiLoGenerator.class );
    register( "increment", IncrementGenerator.class );
    register( "foreign", ForeignGenerator.class );
    register( "sequence-identity", SequenceIdentityGenerator.class );
    register( "enhanced-sequence", SequenceStyleGenerator.class );
    register( "enhanced-table", TableGenerator.class );
  }

  public void register(String strategy, Class generatorClass) {
    LOG.debugf( "Registering IdentifierGenerator strategy [%s] -> [%s]", strategy, generatorClass.getName() );
    final Class previous = generatorStrategyToClassNameMap.put( strategy, generatorClass );
    if ( previous != null ) {
      LOG.debugf( "    - overriding [%s]", previous.getName() );
    }
  }

}
```

### 필드 매핑

`@Column`은 엔티티 필드와 데이터베이스 컬럼의 매핑 관계를 지정합니다.

- **`name`**: 데이터베이스 컬럼 이름을 지정합니다.
- **`nullable`**: `null` 허용 여부를 지정합니다.
- **`length`**: 필드의 길이를 설정합니다(`String` 타입에만 적용).
- **`columnDefinition`**: 필드의 데이터베이스 타입과 기본값을 지정합니다.

```java
@Column(name = "user_name", nullable = false, length = 32)
private String userName;

@Column(columnDefinition = "tinyint(1) default 1")
private Boolean enabled;
```

### 필드 무시

`@Transient`는 영속화할 필요가 없는 필드를 선언합니다.

```java
@Entity
public class User {

    @Transient
    private String temporaryField; // 데이터베이스 테이블에 매핑되지 않음
}
```

영속화되지 않는 필드를 만드는 다른 방법:

- **`static`**: 정적 필드는 영속화되지 않습니다.
- **`final`**: final 필드는 영속화되지 않습니다.
- **`transient`**: Java의 `transient` 키워드로 선언한 필드는 직렬화되거나 영속화되지 않습니다.

### 대용량 필드 저장

`@Lob`은 대용량 필드(예: `CLOB` 또는 `BLOB`)를 선언합니다.

```java
@Lob
@Column(name = "content", columnDefinition = "LONGTEXT NOT NULL")
private String content;
```

### 열거형 매핑

`@Enumerated`는 열거형 타입을 데이터베이스 필드로 매핑합니다.

- **`EnumType.ORDINAL`**: 열거형의 순번을 저장합니다(기본값).
- **`EnumType.STRING`**: 열거형의 이름을 저장합니다(권장).

```java
public enum Gender {
    MALE,
    FEMALE
}

@Entity
public class User {

    @Enumerated(EnumType.STRING)
    private Gender gender;
}
```

데이터베이스에 저장되는 값은 `MALE` 또는 `FEMALE`입니다.

### 감사(Auditing) 기능

JPA의 감사 기능을 사용하면 엔티티에 생성 시각, 수정 시각, 생성자, 수정자 등의 정보를 자동으로 기록할 수 있습니다.

감사 기반 클래스:

```java
@Data
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class AbstractAuditBase {

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    @CreatedBy
    @Column(updatable = false)
    private String createdBy;

    @LastModifiedBy
    private String updatedBy;
}
```

감사 기능 설정:

```java
@Configuration
@EnableJpaAuditing
public class AuditConfig {

    @Bean
    public AuditorAware<String> auditorProvider() {
        return () -> Optional.ofNullable(SecurityContextHolder.getContext())
                .map(SecurityContext::getAuthentication)
                .filter(Authentication::isAuthenticated)
                .map(Authentication::getName);
    }
}
```

위에 나온 어노테이션 몇 가지를 간단히 소개합니다.

1. `@CreatedDate`: 해당 필드가 생성 시각 필드임을 나타내며, 이 엔티티가 insert될 때 값이 설정됩니다.
2. `@CreatedBy` : 해당 필드가 생성자임을 나타내며, 이 엔티티가 insert될 때 값이 설정됩니다. `@LastModifiedDate`, `@LastModifiedBy`도 마찬가지입니다.
3. `@EnableJpaAuditing`: JPA 감사 기능을 활성화합니다.

### 수정 및 삭제 작업

`@Modifying`은 `@Query`로 선언한 구문이 INSERT, UPDATE, DELETE 또는 DDL 같은 수정 작업임을 표시하는 데 사용합니다. 파생 삭제 메서드(예: `deleteByUserName`)에는 `@Modifying`이 필요하지 않습니다. 트랜잭션 경계는 Repository 메서드에 선언해도 되고, 상위 Service의 작업 단위(unit of work)에서 일괄 관리해도 됩니다.

```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    @Modifying
    @Transactional
    @Query("delete from User user where user.userName = :userName")
    int deleteByUserName(@Param("userName") String userName);
}
```

### 연관 관계

JPA는 4가지 연관 관계 어노테이션을 제공합니다.

- **`@OneToOne`**: 일대일 관계.
- **`@OneToMany`**: 일대다 관계.
- **`@ManyToOne`**: 다대일 관계.
- **`@ManyToMany`**: 다대다 관계.

```java
@Entity
public class User {

    @OneToOne
    private Profile profile;

    @OneToMany(mappedBy = "user")
    private List<Order> orders;
}
```

## JSON 데이터 처리

Web 개발에서는 Java 객체와 JSON 형식 사이의 변환을 처리해야 하는 경우가 많습니다. Spring은 보통 Jackson 라이브러리를 통합해 이 작업을 수행하며, 다음은 JSON의 직렬화(Java 객체를 JSON으로 변환)와 역직렬화(JSON을 Java 객체로 변환) 과정을 커스터마이징하는 데 도움이 되는 자주 쓰는 Jackson 어노테이션입니다.

### JSON 필드 필터링

Java 객체의 일부 필드를 최종 생성되는 JSON에 포함하고 싶지 않거나, JSON을 Java 객체로 변환할 때 일부 JSON 속성을 처리하고 싶지 않은 경우가 있습니다.

`@JsonIgnoreProperties`는 클래스에 적용해 특정 필드를 반환하지 않거나 파싱하지 않도록 걸러냅니다.

```java
// JSON을 생성할 때 userRoles 속성을 무시
// 알 수 없는 속성(JSON에는 있지만 클래스에는 없는 속성)을 허용하려면 ignoreUnknown = true를 추가할 수 있음
@JsonIgnoreProperties({"userRoles"})
public class User {
    private String userName;
    private String fullName;
    private String password;
    private List<UserRole> userRoles = new ArrayList<>();
    // getters and setters...
}
```

`@JsonIgnore`는 필드 또는 `getter/setter` 메서드 수준에 적용하며, 직렬화나 역직렬화 시 해당 특정 속성을 무시하도록 지정합니다.

```java
public class User {
    private String userName;
    private String fullName;
    private String password;

    // JSON을 생성할 때 userRoles 속성을 무시
    @JsonIgnore
    private List<UserRole> userRoles = new ArrayList<>();
    // getters and setters...
}
```

`@JsonIgnoreProperties`는 클래스를 정의할 때 여러 필드를 명시적으로 제외하거나 상속 상황에서 필드를 제외하는 데 더 적합하고, `@JsonIgnore`는 개별 필드 하나를 표시하는 데 더 직접적으로 쓰입니다.

### JSON 데이터 포맷팅

`@JsonFormat`은 속성을 직렬화·역직렬화할 때의 형식을 지정합니다. 주로 날짜·시간 타입의 포맷팅에 사용합니다.

예를 들면 다음과 같습니다.

```java
// Date 타입을 ISO 8601 형식 문자열로 직렬화하도록 지정하고, 시간대를 GMT로 설정
@JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", timezone = "GMT")
private Date date;
```

### JSON 객체 평탄화

`@JsonUnwrapped` 어노테이션은 필드에 적용하며, 직렬화할 때 중첩 객체의 속성을 현재 객체의 계층으로 "끌어올리고" 역직렬화할 때는 반대로 동작합니다. 이를 통해 JSON 구조를 더 평평하게 만들 수 있습니다.

`Account` 클래스가 `Location`과 `PersonInfo`라는 두 중첩 객체를 포함한다고 가정해 봅시다.

```java
@Getter
@Setter
@ToString
public class Account {
    private Location location;
    private PersonInfo personInfo;

  @Getter
  @Setter
  @ToString
  public static class Location {
     private String provinceName;
     private String countyName;
  }
  @Getter
  @Setter
  @ToString
  public static class PersonInfo {
    private String userName;
    private String fullName;
  }
}

```

평탄화하기 전의 JSON 구조:

```json
{
  "location": {
    "provinceName": "후베이",
    "countyName": "우한"
  },
  "personInfo": {
    "userName": "coder1234",
    "fullName": "shaungkou"
  }
}
```

`@JsonUnwrapped`로 객체 평탄화:

```java
@Getter
@Setter
@ToString
public class Account {
    @JsonUnwrapped
    private Location location;
    @JsonUnwrapped
    private PersonInfo personInfo;
    ......
}
```

평탄화한 후의 JSON 구조:

```json
{
  "provinceName": "후베이",
  "countyName": "우한",
  "userName": "coder1234",
  "fullName": "shaungkou"
}
```

## 테스트

`@ActiveProfiles`는 보통 테스트 클래스에 적용하며, 활성화할 Spring 설정 파일(profile)을 선언합니다.

```java
// RANDOM_PORT에서 애플리케이션 컨텍스트를 시작하고 "test" profile을 활성화하도록 지정
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@Slf4j
public abstract class TestBase {
    // Common test setup or abstract methods...
}
```

`@Test`는 JUnit 프레임워크(보통 JUnit 5 Jupiter)가 제공하는 어노테이션으로, 메서드를 테스트 메서드로 표시합니다. Spring 자체의 어노테이션은 아니지만 단위 테스트와 통합 테스트를 실행하는 기반이 됩니다.

Spring TestContext가 테스트 스레드에서 관리하는 `@Transactional` 테스트 메서드는 기본적으로 테스트가 끝난 뒤 롤백되므로 테스트 데이터가 오염되지 않습니다. 단, `RANDOM_PORT`로 실제 HTTP 요청을 보내면 서버 측 처리는 다른 스레드와 다른 트랜잭션에서 실행되므로 테스트 스레드의 트랜잭션과 함께 자동으로 롤백되지 않습니다. 이 경우 격리된 데이터베이스를 사용하거나 데이터를 명시적으로 정리해야 합니다.

`@WithMockUser`는 Spring Security Test 모듈이 제공하는 어노테이션으로, 테스트 중에 인증된 사용자를 모의합니다. 사용자 이름, 비밀번호, 역할(authorities) 등의 정보를 간편하게 지정할 수 있어 보안으로 보호되는 엔드포인트나 메서드를 테스트할 수 있습니다.

```java
public class MyServiceTest extends TestBase { // Assuming TestBase provides Spring context

    @Test
    @Transactional // 테스트 데이터는 롤백됨
    @WithMockUser(username = "test-user", authorities = { "ROLE_TEACHER", "read" }) // 이름이 "test-user"이고 TEACHER 역할과 read 권한을 가진 사용자를 모의
    void should_perform_action_requiring_teacher_role() throws Exception {
        // ... 테스트 로직 ...
        // 여기서 "ROLE_TEACHER" 권한이 필요한 서비스 메서드를 호출할 수 있음
    }
}
```
