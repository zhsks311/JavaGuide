---
title: Async 애너테이션 원리 분석
description: Spring @Async 비동기 애너테이션 원리 상세 해설. 비동기 작업 설정, 스레드 풀 설정, @EnableAsync 메커니즘과 자주 겪는 사용 문제를 다룹니다.
category: 프레임워크
tag:
  - Spring
head:
  - - meta
    - name: keywords
      content: Spring 비동기,@Async,EnableAsync,스레드 풀,TaskExecutor,비동기 작업,Spring 애너테이션,메서드 비동기
---

`@Async` 애너테이션은 Spring 프레임워크가 제공하며, 이 애너테이션이 붙은 클래스나 메서드는 **비동기 스레드**에서 실행됩니다. 즉 메서드가 호출되어도 호출자는 해당 메서드의 실행이 끝나기를 기다리지 않고 이어서 다음 코드를 계속 실행할 수 있습니다.

`@Async` 애너테이션은 사용법이 매우 간단하며 두 단계가 필요합니다.

1. 시작 클래스에 `@EnableAsync` 애너테이션을 추가하여 비동기 작업을 활성화합니다.
2. 비동기로 실행할 메서드나 클래스에 `@Async` 애너테이션을 추가합니다.

```java
@SpringBootApplication
// 비동기 작업 활성화
@EnableAsync
public class YourApplication {

    public static void main(String[] args) {
        SpringApplication.run(YourApplication.class, args);
    }
}

// 비동기 서비스 클래스
@Service
public class MyService {

    // 커스텀 스레드 풀 사용을 권장하며, 여기서는 기본 사용법만 시연합니다
    @Async
    public CompletableFuture<String> doSomethingAsync() {

        // 여기서는 시간이 걸리는 비즈니스 작업이 수행됩니다
        // ...
        // CompletableFuture를 사용하면 비동기 작업의 결과를 더 편리하게 처리할 수 있고, 메인 스레드가 블로킹되는 것도 피할 수 있습니다
        return CompletableFuture.completedFuture("Async Task Completed");
    }

}
```

이제 `@Async`의 내부 동작 원리를 함께 살펴보겠습니다.

## @Async 원리 분석

`@Async`가 작업을 비동기로 실행할 수 있는 것은 본질적으로 **동적 프록시**를 사용해 구현했기 때문입니다. Spring의 후처리기 `BeanPostProcessor`가 `@Async` 애너테이션을 사용하는 클래스에 동적 프록시를 생성하고, 이후 `@Async` 애너테이션이 붙은 메서드의 호출은 동적 프록시에 가로채지며, 인터셉터에서 메서드 실행을 비동기 작업으로 감싸 스레드 풀에 제출하여 처리합니다.

이제 자세히 분석해 보겠습니다.

### 비동기 활성화

`@Async`를 사용하기 전에 시작 클래스에 `@EnableAsync`를 추가하여 비동기를 활성화해야 합니다. `@EnableAsync` 애너테이션은 다음과 같습니다.

```JAVA
// 다른 애너테이션은 생략 ...
@Import(AsyncConfigurationSelector.class)
public @interface EnableAsync { /* ... */ }
```

`@EnableAsync` 애너테이션에는 `@Import` 애너테이션을 통해 `AsyncConfigurationSelector`가 import되어 있으므로, Spring은 `@Import` 애너테이션으로 import된 클래스를 로드합니다.

`AsyncConfigurationSelector` 클래스는 `ImportSelector` 인터페이스를 구현하므로, 이 클래스에서 `selectImports()` 메서드를 오버라이드하여 Bean을 로드하는 로직을 직접 정의합니다. 다음과 같습니다.

```JAVA
public class AsyncConfigurationSelector extends AdviceModeImportSelector<EnableAsync> {
	@Override
	@Nullable
	public String[] selectImports(AdviceMode adviceMode) {
		switch (adviceMode) {
	   // Spring AOP 프록시 위빙 기반의 어드바이스이며, 구체적으로 JDK 동적 프록시나 CGLIB을 사용할 수 있습니다
			case PROXY:
				return new String[] {ProxyAsyncConfiguration.class.getName()};
   // AspectJ 위빙 기반의 어드바이스
			case ASPECTJ:
				return new String[] {ASYNC_EXECUTION_ASPECT_CONFIGURATION_CLASS_NAME};
			default:
				return null;
		}
	}
}
```

`selectImports()` 메서드에서는 어드바이스 유형에 따라 서로 다른 클래스를 로드하도록 선택하며, `adviceMode`의 기본값은 `PROXY`입니다.

여기서는 Spring AOP 프록시 기반의 어드바이스를 예로 들겠습니다. 이 경우 `ProxyAsyncConfiguration` 클래스가 로드되며 다음과 같습니다.

```JAVA
@Configuration
@Role(BeanDefinition.ROLE_INFRASTRUCTURE)
public class ProxyAsyncConfiguration extends AbstractAsyncConfiguration {
	@Bean(name = TaskManagementConfigUtils.ASYNC_ANNOTATION_PROCESSOR_BEAN_NAME)
	@Role(BeanDefinition.ROLE_INFRASTRUCTURE)
	public AsyncAnnotationBeanPostProcessor asyncAdvisor() {
		 // ...
  // 후처리기 로드
		AsyncAnnotationBeanPostProcessor bpp = new AsyncAnnotationBeanPostProcessor();

  // ...
		return bpp;
	}
}
```

### 후처리기

`ProxyAsyncConfiguration` 클래스에서는 `@Bean` 애너테이션을 통해 후처리기 `AsyncAnnotationBeanPostProcessor`를 로드하며, 이 후처리기가 `@Async` 애너테이션이 동작하게 만드는 핵심입니다.

어떤 클래스나 메서드에 `@Async` 애너테이션이 사용되었다면 `AsyncAnnotationBeanPostProcessor` 처리기가 해당 클래스에 대한 동적 프록시를 생성합니다.

해당 클래스의 메서드가 실행될 때는 프록시 객체의 인터셉터에 가로채지며, 그중 `@Async` 애너테이션이 붙은 메서드는 비동기로 실행됩니다.

`AsyncAnnotationBeanPostProcessor` 코드는 다음과 같습니다.

```JAVA
public class AsyncAnnotationBeanPostProcessor extends AbstractBeanFactoryAwareAdvisingPostProcessor {
	@Override
	public void setBeanFactory(BeanFactory beanFactory) {
		super.setBeanFactory(beanFactory);
  // AsyncAnnotationAdvisor를 생성합니다. 이는 Advisor로서
  // @Async 애너테이션이 붙은 메서드를 가로채 비동기로 실행하는 데 사용됩니다.
		AsyncAnnotationAdvisor advisor = new AsyncAnnotationAdvisor(this.executor, this.exceptionHandler);
  // 커스텀 asyncAnnotationType이 설정되어 있으면 advisor에 설정합니다.
  // asyncAnnotationType은 @MyAsync 같은 커스텀 비동기 애너테이션을 지정하는 데 사용됩니다.
		if (this.asyncAnnotationType != null) {
			advisor.setAsyncAnnotationType(this.asyncAnnotationType);
		}
		advisor.setBeanFactory(beanFactory);
		this.advisor = advisor;
	}
}
```

`AsyncAnnotationBeanPostProcessor`의 부모 클래스가 `BeanFactoryAware` 인터페이스를 구현하므로, 이 클래스에서는 `setBeanFactory()` 메서드를 확장 지점으로 오버라이드하여 `AsyncAnnotationAdvisor`를 로드합니다.

#### Advisor 생성

`Advisor`는 `Spring AOP`가 `Advice`와 `Pointcut`을 추상화한 것입니다. `Advice`는 실행할 어드바이스 로직이고, `Pointcut`은 어드바이스가 실행되는 포인트컷입니다.

후처리기 `AsyncAnnotationBeanPostProcessor`에서 `AsyncAnnotationAdvisor`를 생성하며, 그 생성자에서 대응하는 `Advice`와 `Pointcut`을 구성합니다. 다음과 같습니다.

```JAVA
public class AsyncAnnotationAdvisor extends AbstractPointcutAdvisor implements BeanFactoryAware {

    private Advice advice; // 비동기 실행용 Advice
    private Pointcut pointcut; // @Async 애너테이션 메서드에 매칭되는 포인트컷

    // 생성자
    public AsyncAnnotationAdvisor(/* 매개변수 생략 */) {
        // 1. Advice 생성, 비동기 실행 로직 담당
        this.advice = buildAdvice(executor, exceptionHandler);
        // 2. Pointcut 생성, 강화할 대상 메서드 선택
        this.pointcut = buildPointcut(asyncAnnotationTypes);
    }

    // Advice 생성
    protected Advice buildAdvice(/* 매개변수 생략 */) {
        // 비동기 실행을 처리하는 인터셉터 생성
        AnnotationAsyncExecutionInterceptor interceptor = new AnnotationAsyncExecutionInterceptor(null);
        // 실행기와 예외 처리기로 인터셉터 설정
        interceptor.configure(executor, exceptionHandler);
        return interceptor;
    }

    // Pointcut 생성
    protected Pointcut buildPointcut(Set<Class<? extends Annotation>> asyncAnnotationTypes) {
        ComposablePointcut result = null;
        for (Class<? extends Annotation> asyncAnnotationType : asyncAnnotationTypes) {
            // 1. 클래스 수준 포인트컷: 클래스에 애너테이션이 있으면 매칭
            Pointcut cpc = new AnnotationMatchingPointcut(asyncAnnotationType, true);
            // 2. 메서드 수준 포인트컷: 메서드에 애너테이션이 있으면 매칭
            Pointcut mpc = new AnnotationMatchingPointcut(null, asyncAnnotationType, true);

            if (result == null) {
                result = new ComposablePointcut(cpc);
            } else {
                // union으로 이전 포인트컷과 병합
                result.union(cpc);
            }
            // 메서드 수준 포인트컷을 조합 포인트컷에 추가
            result = result.union(mpc);
        }
        // 조합 포인트컷을 반환하고, 애너테이션 타입이 제공되지 않았으면 Pointcut.TRUE를 반환
        return (result != null ? result : Pointcut.TRUE);
    }
}
```

`AsyncAnnotationAdvisor`의 핵심은 `Advice`와 `Pointcut`을 구성하는 것입니다.

- `Advice` 구성: `AnnotationAsyncExecutionInterceptor` 인터셉터를 생성하며, 인터셉터의 `invoke()` 메서드에서 어드바이스 로직이 실행됩니다.
- `Pointcut` 구성: `ClassFilter`와 `MethodMatcher`로 이루어지며, 어떤 메서드가 어드바이스(`Advice`) 로직을 실행해야 하는지 매칭하는 데 사용됩니다.

#### 후처리 로직

`AsyncAnnotationBeanPostProcessor` 후처리기에서 구현된 `postProcessAfterInitialization()` 메서드는 그 부모 클래스 `AbstractAdvisingBeanPostProcessor`에 있으며, `Bean` 초기화 이후 `postProcessAfterInitialization()` 메서드로 진입하여 후처리를 수행합니다.

후처리 메서드에서는 `Bean`이 후처리기의 `Advisor` 어드바이스 조건에 부합하는지 판단하고, 부합하면 프록시 객체를 생성합니다. 다음과 같습니다.

```JAVA
// AbstractAdvisingBeanPostProcessor
public Object postProcessAfterInitialization(Object bean, String beanName) {
	if (this.advisor == null || bean instanceof AopInfrastructureBean) {
		return bean;
	}
	if (bean instanceof Advised) {
		Advised advised = (Advised) bean;
		if (!advised.isFrozen() && isEligible(AopUtils.getTargetClass(bean))) {
			if (this.beforeExistingAdvisors) {
				advised.addAdvisor(0, this.advisor);
			}
			else {
				advised.addAdvisor(this.advisor);
			}
			return bean;
		}
	}
 // 주어진 Bean이 후처리기의 Advisor 어드바이스 조건에 부합하는지 판단하고, 부합하면 프록시 객체를 생성합니다.
	if (isEligible(bean, beanName)) {
		ProxyFactory proxyFactory = prepareProxyFactory(bean, beanName);
		if (!proxyFactory.isProxyTargetClass()) {
			evaluateProxyInterfaces(bean.getClass(), proxyFactory);
		}
  // Advisor를 추가합니다.
		proxyFactory.addAdvisor(this.advisor);
		customizeProxyFactory(proxyFactory);
  // 프록시 객체를 반환합니다.
		return proxyFactory.getProxy(getProxyClassLoader());
	}
	return bean;
}
```

### @Async 애너테이션 메서드의 가로채기

`@Async` 애너테이션 메서드의 실행은 `AnnotationAsyncExecutionInterceptor`에서 가로채지며, `invoke()` 메서드에서 인터셉터 로직이 실행됩니다. 이때 `@Async` 애너테이션이 붙은 메서드를 비동기 작업으로 감싸 실행기에 넘겨 실행합니다.

`invoke()` 메서드는 `AnnotationAsyncExecutionInterceptor`의 부모 클래스 `AsyncExecutionInterceptor`에 정의되어 있으며, 다음과 같습니다.

```JAVA
public class AsyncExecutionInterceptor extends AsyncExecutionAspectSupport implements MethodInterceptor, Ordered {
	@Override
	@Nullable
	public Object invoke(final MethodInvocation invocation) throws Throwable {
		Class<?> targetClass = (invocation.getThis() != null ? AopUtils.getTargetClass(invocation.getThis()) : null);
		Method specificMethod = ClassUtils.getMostSpecificMethod(invocation.getMethod(), targetClass);
		final Method userDeclaredMethod = BridgeMethodResolver.findBridgedMethod(specificMethod);

  // 1、비동기 작업 실행기 결정
		AsyncTaskExecutor executor = determineAsyncExecutor(userDeclaredMethod);

  // 2、실행할 메서드를 Callable 비동기 작업으로 감싸기
		Callable<Object> task = () -> {
			try {
    // 2.1、메서드 실행
				Object result = invocation.proceed();
    // 2.2、메서드 반환 값이 Future 타입이면 블로킹하며 결과를 기다림
				if (result instanceof Future) {
					return ((Future<?>) result).get();
				}
			}
			catch (ExecutionException ex) {
				handleError(ex.getCause(), userDeclaredMethod, invocation.getArguments());
			}
			catch (Throwable ex) {
				handleError(ex, userDeclaredMethod, invocation.getArguments());
			}
			return null;
		};
		// 3、작업 제출
		return doSubmit(task, executor, invocation.getMethod().getReturnType());
	}
}
```

`invoke()` 메서드에는 크게 3단계가 있습니다.

1. 비동기 작업을 실행할 실행기를 결정합니다.
2. `@Async` 애너테이션이 붙은 메서드를 `Callable` 비동기 작업으로 감쌉니다.
3. 작업을 실행기에 제출하여 실행합니다.

#### 1、비동기 작업 실행기 가져오기

`determineAsyncExecutor()` 메서드에서는 비동기 작업의 실행기(즉 비동기 작업을 실행하는 **스레드 풀**)를 가져옵니다. 코드는 다음과 같습니다.

```JAVA
// 비동기 작업의 실행기 결정
protected AsyncTaskExecutor determineAsyncExecutor(Method method) {
 // 1、먼저 캐시에서 가져옵니다.
	AsyncTaskExecutor executor = this.executors.get(method);
	if (executor == null) {
		Executor targetExecutor;
  // 2、실행기의 한정자(qualifier)를 가져옵니다.
		String qualifier = getExecutorQualifier(method);
		if (StringUtils.hasLength(qualifier)) {
   // 3、한정자에 해당하는 실행기를 찾습니다.
			targetExecutor = findQualifiedExecutor(this.beanFactory, qualifier);
		}
		else {
   // 4、한정자가 없으면 기본 실행기를 사용합니다. 즉 Spring이 제공하는 기본 스레드 풀인 SimpleAsyncTaskExecutor입니다.
			targetExecutor = this.defaultExecutor.get();
		}
		if (targetExecutor == null) {
			return null;
		}
  // 5、실행기를 TaskExecutorAdapter 어댑터로 감쌉니다.
  // TaskExecutorAdapter는 Spring이 JDK 스레드 풀 위에 한 겹 추상화한 것으로, 여전히 JDK 스레드 풀 Executor를 상속합니다. 여기서는 너무 신경 쓰지 말고 스레드 풀이라는 것만 알면 됩니다.
		executor = (targetExecutor instanceof AsyncListenableTaskExecutor ?
				(AsyncListenableTaskExecutor) targetExecutor : new TaskExecutorAdapter(targetExecutor));
		this.executors.put(method, executor);
	}
	return executor;
}
```

`determineAsyncExecutor()` 메서드에서 비동기 작업의 실행기(스레드 풀)가 결정되는데, 주로 `@Async` 애너테이션의 `value` 값으로 실행기의 한정자를 가져온 뒤, 그 한정자로 `BeanFactory`에서 해당 실행기를 찾으면 됩니다.

`@Async` 애너테이션에 스레드 풀을 지정하지 않으면 `this.defaultExecutor.get()`을 통해 기본 스레드 풀을 가져오며, 여기서 `defaultExecutor`는 아래 메서드에서 값이 할당됩니다.

```JAVA
// AsyncExecutionInterceptor
protected Executor getDefaultExecutor(@Nullable BeanFactory beanFactory) {
 // 1、beanFactory에서 스레드 풀을 가져오려고 시도합니다.
	Executor defaultExecutor = super.getDefaultExecutor(beanFactory);
 // 2、beanFactory에 없으면 SimpleAsyncTaskExecutor 스레드 풀을 생성합니다.
	return (defaultExecutor != null ? defaultExecutor : new SimpleAsyncTaskExecutor());
}
```

여기서 `super.getDefaultExecutor()`는 `beanFactory`에서 `Executor` 타입의 스레드 풀을 가져오려고 시도합니다. 코드는 다음과 같습니다.

```JAVA
protected Executor getDefaultExecutor(@Nullable BeanFactory beanFactory) {
	if (beanFactory != null) {
		try {
   // 1、beanFactory에서 TaskExecutor 타입의 스레드 풀을 가져옵니다.
			return beanFactory.getBean(TaskExecutor.class);
		}
		catch (NoUniqueBeanDefinitionException ex) {
			try {
				// 2、여러 개이면 beanFactory에서 지정한 이름의 Executor 스레드 풀을 가져오려고 시도합니다.
				return beanFactory.getBean(DEFAULT_TASK_EXECUTOR_BEAN_NAME, Executor.class);
			}
			catch (NoSuchBeanDefinitionException ex2) {
				if (logger.isInfoEnabled()) {
					// ...
				}
			}
		}
		catch (NoSuchBeanDefinitionException ex) {
			try {
    // 3、없으면 beanFactory에서 지정한 이름의 Executor 스레드 풀을 가져오려고 시도합니다.
				return beanFactory.getBean(DEFAULT_TASK_EXECUTOR_BEAN_NAME, Executor.class);
			}
			catch (NoSuchBeanDefinitionException ex2) {
				// ...
			}
		}
	}
	return null;
}
```

`getDefaultExecutor()`에서 `beanFactory`로부터 스레드 풀을 가져오지 못하면 `SimpleAsyncTaskExecutor` 스레드 풀을 생성합니다.

이 스레드 풀은 비동기 작업을 실행할 때마다 새 스레드를 만들어 작업을 실행하며 스레드를 재사용하지 않으므로 비동기 작업 실행 비용이 매우 큽니다. `@Async` 애너테이션이 붙은 메서드에 어느 순간 동시 요청이 급증하면 애플리케이션이 스레드를 대량으로 생성하게 되어 서비스 품질에 영향을 주거나 심지어 서비스를 사용할 수 없게 될 수도 있습니다.

같은 시점에 `SimpleAsyncTaskExecutor` 스레드 풀에 10000개의 작업을 제출하면 이 스레드 풀은 10000개의 스레드를 생성하며, 그 `execute()` 메서드는 다음과 같습니다.

```JAVA
// SimpleAsyncTaskExecutor：execute() 내부에서 doExecute()를 호출합니다
protected void doExecute(Runnable task) {
    // 새 스레드 생성
    Thread thread = (this.threadFactory != null ? this.threadFactory.newThread(task) : createThread(task));
    thread.start();
}
```

**권장 사항: `@Async`를 사용할 때는 스레드 풀을 직접 지정하여 Spring 기본 스레드 풀이 가져오는 위험을 피해야 합니다.**

`@Async` 애너테이션의 `value`에 스레드 풀의 한정자를 지정하면, 그 한정자로 **커스텀 스레드 풀**을 가져올 수 있습니다. 한정자를 가져오는 코드는 다음과 같습니다.

```JAVA
// AnnotationAsyncExecutionInterceptor
protected String getExecutorQualifier(Method method) {
	// 1.메서드에서 Async 애너테이션을 가져옵니다.
	Async async = AnnotatedElementUtils.findMergedAnnotation(method, Async.class);
 // 2. 메서드에서 @Async 애너테이션을 찾지 못하면 메서드가 속한 클래스에서 @Async 애너테이션을 가져오려고 시도합니다.
	if (async == null) {
		async = AnnotatedElementUtils.findMergedAnnotation(method.getDeclaringClass(), Async.class);
	}
 // 3. @Async 애너테이션을 찾았으면 애너테이션의 value 값을 반환하여 스레드 풀의 한정자로 사용합니다.
 //    "value" 속성 값이 빈 문자열이면 기본 스레드 풀을 사용합니다.
 //    @Async 애너테이션을 찾지 못하면 null을 반환하며, 마찬가지로 기본 스레드 풀을 사용합니다.
	return (async != null ? async.value() : null);
}
```

#### 2、메서드를 비동기 작업으로 감싸기

`invoke()` 메서드에서 실행기를 가져온 뒤에는 메서드를 비동기 작업으로 감싸며, 코드는 다음과 같습니다.

```JAVA
// 실행할 메서드를 Callable 비동기 작업으로 감싸기
Callable<Object> task = () -> {
    try {
        // 2.1、가로챈 메서드 실행 (proceed() 메서드는 AOP의 핵심 메서드로, 대상 메서드를 실행하는 데 사용됨)
        Object result = invocation.proceed();

        // 2.2、프록시가 호출자에게 돌려주는 것은 실제 비동기 Future이고, 대상 메서드는 메서드 시그니처의 제약 때문에
        //     먼저 임시 Future를 반환합니다. 따라서 여기서는 작업 스레드에서 임시 Future의 결과를 꺼내야 합니다.
        if (result instanceof Future) {
            return ((Future<?>) result).get(); // Future의 결과를 블로킹하며 기다림
        }
    }
    catch (ExecutionException ex) {
        // 2.3、ExecutionException 예외 처리. ExecutionException은 Future.get() 메서드가 던지는 예외입니다.
        handleError(ex.getCause(), userDeclaredMethod, invocation.getArguments()); // 원래 예외 처리
    }
    catch (Throwable ex) {
        // 2.4、그 밖의 예외 처리. 예외, 가로챈 메서드, 메서드 인자를 매개변수로 handleError() 메서드를 호출해 처리합니다.
        handleError(ex, userDeclaredMethod, invocation.getArguments());
    }
    // 2.5、메서드 반환 값이 Future 타입이 아니거나 예외가 발생하면 null을 반환합니다.
    return null;
};
```

`Runnable`과 비교하면 `Callable`은 결과를 반환할 수 있고 예외를 던질 수도 있습니다.

`invocation.proceed()`의 실행(원래 메서드의 실행)을 `Callable` 비동기 작업으로 감쌉니다. 여기서는 `result`(메서드 반환 값)의 타입이 `Future`일 때만 반환하고, 다른 타입이면 바로 `null`을 반환합니다.

따라서 `@Async` 애너테이션이 붙은 메서드가 `Future` 타입 이외의 반환 값을 사용하면 메서드의 실행 결과를 가져올 수 없습니다.

#### 3、비동기 작업 제출

`AsyncExecutionInterceptor#invoke()`에서 실행할 메서드를 Callable 작업으로 감싼 뒤에는 작업을 실행기에 넘겨 실행합니다. 다음은 Spring Framework 5.3.x의 `doSubmit()` 소스 코드 발췌이며, 이후 deprecated되었다가 제거된 `ListenableFuture` 관련 API가 포함되어 있습니다.

```JAVA
protected Object doSubmit(Callable<Object> task, AsyncTaskExecutor executor, Class<?> returnType) {
    // 메서드의 반환 값 타입에 따라 서로 다른 비동기 실행 방식을 선택하여 결과를 반환합니다.
    // 1. 메서드 반환 값이 CompletableFuture 타입인 경우
    if (CompletableFuture.class.isAssignableFrom(returnType)) {
        // CompletableFuture.supplyAsync() 메서드로 작업을 비동기 실행합니다.
        return CompletableFuture.supplyAsync(() -> {
            try {
                return task.call();
            }
            catch (Throwable ex) {
                throw new CompletionException(ex); // 예외를 CompletionException으로 감싸 future.get() 시 던져지게 합니다
            }
        }, executor);
    }
    // 2. 메서드 반환 값이 ListenableFuture 타입인 경우
    else if (ListenableFuture.class.isAssignableFrom(returnType)) {
        // AsyncTaskExecutor를 AsyncListenableTaskExecutor로 강제 형변환하고,
        // submitListenable() 메서드를 호출해 작업을 제출합니다.
        // AsyncListenableTaskExecutor는 ListenableFuture 전용 비동기 실행기로,
        // ListenableFuture 객체를 반환하며 작업 완료를 감시하는 콜백 함수를 추가할 수 있게 해 줍니다.
        return ((AsyncListenableTaskExecutor) executor).submitListenable(task);
    }
    // 3. 메서드 반환 값이 Future 타입인 경우
    else if (Future.class.isAssignableFrom(returnType)) {
        // AsyncTaskExecutor의 submit() 메서드를 직접 호출해 작업을 제출하고 Future 객체를 반환합니다.
        return executor.submit(task);
    }
    // 4. 메서드 반환 값이 void 또는 그 밖의 타입인 경우
    else {
        // AsyncTaskExecutor의 submit() 메서드를 직접 호출해 작업을 제출합니다.
        // 메서드 반환 값이 void이므로 결과를 반환할 필요가 없어 null을 반환합니다.
        executor.submit(task);
        return null;
    }
}
```

`doSubmit()` 메서드에서는 `@Async` 애너테이션이 붙은 메서드의 반환 값이 무엇이냐에 따라 서로 다른 작업 제출 방식을 선택하며, 마지막에는 작업이 실행기(스레드 풀)에 의해 실행됩니다.

### 정리

![Spring 프록시가 @Async 메서드 호출을 가로채 스레드 풀에 작업을 제출하며, this로 직접 호출하면 프록시를 우회합니다](./images/async/async-proxy.svg)

`@Async` 원리를 이해하는 핵심은 비동기 작업 기능을 활성화하는 `@EnableAsync` 애너테이션을 이해하는 것입니다.

주요 흐름은 위 그림과 같습니다. 후처리기를 통해 프록시 객체를 만들고, 이후 프록시 객체에서 `@Async` 메서드를 실행하면 `Advice` 내부의 인터셉터로 흘러 들어가며, 그곳에서 메서드를 비동기 작업으로 감싸 스레드 풀에 제출하여 처리합니다.

## @Async 사용 권장 사항

### 커스텀 스레드 풀

스레드 풀을 명시적으로 설정하지 않으면 `@Async` 내부에서는 먼저 `BeanFactory`에서 스레드 풀을 가져오려고 시도하고, 가져올 수 없으면 `SimpleAsyncTaskExecutor` 구현체를 생성합니다. `SimpleAsyncTaskExecutor`는 본질적으로 진짜 스레드 풀이라고 할 수 없습니다. 요청마다 기존 스레드를 재사용하지 않고 새 스레드를 시작하기 때문에 리소스 소모가 지나치게 커지는 등 잠재적인 문제가 생길 수 있습니다.

스레드 풀을 가져오는 구체적인 과정은 이 글을 참고하세요: [Spring의 Async 애너테이션 내부 비동기 스레드 풀 원리 분석｜Dewu 기술(중국어 글)](https://mp.weixin.qq.com/s/FySv5L0bCdrlb5MoSfQtAA).

반드시 스레드 풀을 명시적으로 설정해야 하며, `ThreadPoolTaskExecutor`를 권장합니다. 또한 작업의 성격과 요구 사항에 따라 비동기 메서드마다 서로 다른 스레드 풀을 지정할 수도 있습니다.

```java
@Configuration
@EnableAsync
public class AsyncConfig {

    @Bean(name = "executor1")
    public Executor executor1() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(3);
        executor.setMaxPoolSize(5);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("AsyncExecutor1-");
        executor.initialize();
        return executor;
    }

    @Bean(name = "executor2")
    public Executor executor2() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("AsyncExecutor2-");
        executor.initialize();
        return executor;
    }
}
```

`@Async` 애너테이션에 스레드 풀의 Bean 이름을 지정합니다.

```java
@Service
public class AsyncService {

    @Async("executor1")
    public void performTask1() {
        // 작업 1의 로직
        System.out.println("Executing Task1 with Executor1");
    }

    @Async("executor2")
    public void performTask2() {
        // 작업 2의 로직
        System.out.println("Executing Task2 with Executor2");
    }
}
```

### @Async 애너테이션이 무효화되는 상황 피하기

`@Async` 애너테이션은 다음 몇 가지 상황에서 무효화되므로 주의해야 합니다.

**1、같은 클래스 안에서 비동기 메서드 호출**

같은 클래스 내부에서 `@Async` 애너테이션이 붙은 메서드를 호출하면 그 메서드는 비동기로 실행되지 않습니다.

```java
@Service
public class MyService {

    public void myMethod() {
        // this 참조로 직접 호출하여 Spring의 프록시 메커니즘을 우회하므로 비동기 실행이 무효화됩니다
        asyncMethod();
    }

    @Async
    public void asyncMethod() {
        // 비동기로 실행할 로직
    }
}
```

이는 Spring의 비동기 메커니즘이 **프록시**로 구현되는데, 같은 클래스 내부의 메서드 호출은 Spring의 프록시 메커니즘, 즉 프록시 객체를 우회하여 this 참조로 직접 호출되기 때문입니다. 프록시를 거치지 않으므로 프록시와 관련된 모든 처리(작업을 스레드 풀에 제출해 비동기로 실행하는 것)가 일어나지 않습니다.

이 문제를 피하려면 비동기 메서드를 다른 Spring Bean으로 옮기는 방법을 권장합니다.

```java
@Service
public class AsyncService {
    @Async
    public void asyncMethod() {
        // 비동기로 실행할 로직
    }
}

@Service
public class MyService {
    @Autowired
    private AsyncService asyncService;

    public void myMethod() {
        asyncService.asyncMethod();
    }
}
```

**2、static 키워드로 비동기 메서드를 수식한 경우**

`@Async` 애너테이션이 붙은 메서드가 `static` 키워드로 수식되어 있으면 그 메서드는 비동기로 실행되지 않습니다.

이는 Spring의 비동기 메커니즘이 프록시로 구현되는데, 정적 메서드는 인스턴스가 아니라 클래스에 속하며 상속에도 참여하지 않으므로, Spring의 프록시 메커니즘(JDK 기반이든 CGLIB 기반이든)이 정적 메서드를 가로채 비동기 실행 같은 강화 기능을 제공할 수 없기 때문입니다.

분량 문제로 여기서는 더 자세히 설명하지 않았습니다. 프록시 메커니즘을 잘 모르는 분은 제가 쓴 [Java 프록시 패턴 상세 해설](../../../java/basis/proxy.md) 글을 참고하세요.

정적 메서드의 로직을 비동기로 실행해야 한다면, 비정적 래퍼 메서드를 설계하여 이 래퍼 메서드에 `@Async` 애너테이션을 붙이고 그 내부에서 정적 메서드를 호출하는 방법을 고려할 수 있습니다.

```java
@Service
public class AsyncService {

    @Async
    public void asyncWrapper() {
        // 정적 메서드 호출
        SClass.staticMethod();
    }
}

public class SClass {
    public static void staticMethod() {
        // 어떤 작업 수행
    }
}
```

**3、비동기 지원 활성화를 잊은 경우**

Spring Boot는 기본적으로 비동기 지원을 활성화하지 않으므로, 메인 설정 클래스 `Application`에 `@EnableAsync` 애너테이션을 추가하여 비동기 기능을 활성화해야 합니다.

```java
@SpringBootApplication
@EnableAsync
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
```

**4、`@Async` 애너테이션이 붙은 메서드가 속한 클래스는 반드시 Spring Bean이어야 합니다**

`@Async` 애너테이션이 붙은 메서드는 Spring이 관리하는 Bean 안에 있어야 합니다. 그래야 Spring이 Bean을 생성할 때 프록시를 적용할 수 있고, 프록시가 메서드 호출을 가로채 비동기 실행 로직을 구현할 수 있습니다. 해당 메서드가 Spring이 관리하는 bean 안에 있지 않으면 Spring이 필요한 프록시를 생성할 수 없어 `@Async` 애너테이션이 아무런 효과도 내지 못합니다.

### 반환 값 타입

`@Async` 애너테이션이 붙은 메서드의 반환 값 타입은 `void`와 `Future`로 정의하는 것을 권장합니다.

- 비동기 메서드가 반환하는 결과를 가져올 필요가 없으면 반환 값 타입을 `void`로 정의합니다.
- 비동기 메서드가 반환하는 결과를 가져와야 하면 반환 값 타입을 `Future`(보통 `CompletableFuture` 사용)로 정의합니다. `ListenableFuture`는 오래된 Spring API이므로 Spring 6.1 이상 버전에서는 계속 사용하면 안 됩니다.

`@Async` 애너테이션이 붙은 메서드의 반환 값을 다른 타입(`Object`, `String` 등)으로 정의하면 메서드 반환 값을 가져올 수 없습니다.

이러한 설계는 호출자가 결과를 즉시 기대하지 않고 미래의 어느 시점에 결과를 얻을 수 있어야 한다는 비동기 프로그래밍의 기본 원칙에 부합합니다. 반환 타입이 `Future`이면 호출자는 반환된 `Future` 객체로 작업 상태를 조회하거나, 작업을 취소하거나, 작업이 완료되었을 때 결과를 가져올 수 있습니다.

### 비동기 메서드의 예외 처리

비동기 메서드에서 던져진 예외는 호출 스레드가 직접 잡을 수 없습니다. `Future` 또는 `CompletableFuture`를 반환하는 비동기 메서드는 예외를 Future를 통해 노출하며, `get()`, `join()` 또는 `CompletableFuture`의 예외 처리 메서드로 처리할 수 있습니다. `void`를 반환하는 비동기 메서드는 예외를 호출자에게 전달할 수 없으므로 전역 `AsyncUncaughtExceptionHandler`를 설정할 수 있습니다.

```java
@Configuration
@EnableAsync
public class AsyncConfig implements AsyncConfigurer{

    @Override
    public AsyncUncaughtExceptionHandler getAsyncUncaughtExceptionHandler() {
        return new CustomAsyncExceptionHandler();
    }

}

// 커스텀 예외 처리기
class CustomAsyncExceptionHandler implements AsyncUncaughtExceptionHandler {

    @Override
    public void handleUncaughtException(Throwable ex, Method method, Object... params) {
        // 로그 기록 또는 그 밖의 처리 로직
    }
}
```

### 트랜잭션 관리를 고려하지 않은 경우

일반적인 Spring 트랜잭션 관리에서 트랜잭션 컨텍스트는 현재 스레드에 바인딩됩니다. `@Async` 메서드가 실행기(Executor) 스레드로 전환되면 호출 스레드의 트랜잭션에 자동으로 참여하지 않습니다. 트랜잭션이 필요하다면 비동기 메서드에 `@Transactional`을 선언하면 됩니다.

```java
@Service
public class AsyncTransactionalService {

    @Async
    // Propagation.REQUIRES_NEW는 Spring이 비동기 메서드를 실행할 때 현재 트랜잭션과 무관한 새로운 트랜잭션을 시작한다는 뜻입니다
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void asyncTransactionalMethod() {
        // 여기의 작업은 새 트랜잭션에서 실행됩니다
        // 데이터베이스 작업 수행
    }
}
```

스레드 A가 외부 트랜잭션 안에서 Spring 프록시를 통해 위 메서드를 호출하고, 실행기가 작업을 스레드 B에 넘겼다고 가정해 보겠습니다. 다음은 가능한 실행 순서 중 하나입니다.

![비동기 스레드 B가 독립 트랜잭션을 커밋한 뒤 호출 스레드 A가 외부 트랜잭션을 롤백해도 B의 쓰기는 그대로 유지됩니다](./images/async/spring-async-transaction-boundary.svg)

스레드 B의 트랜잭션은 이미 독립적으로 커밋되었으므로, 이후 스레드 A가 롤백하더라도 B가 쓴 내용은 되돌릴 수 없습니다.

### 비동기 메서드 실행 순서를 지정하지 않은 경우

`@Async` 애너테이션이 붙은 메서드의 실행은 논블로킹이며, 임의의 순서로 완료될 수 있습니다. 특정 순서대로 결과를 처리해야 한다면 메서드의 반환 값을 `Future` 또는 `CompletableFuture`로 설정하고, 반환 값 객체를 통해 한 메서드가 다른 메서드의 완료 후에 실행되도록 구현할 수 있습니다.

```java
@Async
public CompletableFuture<String> fetchDataAsync() {
    return CompletableFuture.completedFuture("Data");
}

@Async
public CompletableFuture<String> processDataAsync(String data) {
    // 메서드 자체가 이미 @Async로 Spring이 관리하는 실행기에 스케줄링되므로, 다시 commonPool에 제출하면 안 됩니다.
    return CompletableFuture.completedFuture("Processed " + data);
}
```

`processDataAsync` 메서드는 `fetchDataAsync` 이후에 실행됩니다.

```java
CompletableFuture<String> dataFuture = asyncService.fetchDataAsync();
dataFuture.thenCompose(data -> asyncService.processDataAsync(data))
          .thenAccept(result -> System.out.println(result));
```

##
