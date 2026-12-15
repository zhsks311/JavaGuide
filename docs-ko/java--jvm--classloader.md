---
title: 클래스 로더 상세 해설(핵심)
description: "Java 클래스 로더 상세 해설: ClassLoader의 클래스 로딩 메커니즘, 부모 위임 모델의 원리, 부트스트랩/플랫폼/애플리케이션 클래스 로더, 커스텀 클래스 로더 구현, 부모 위임을 깨뜨리는 시나리오를 깊이 있게 분석합니다."
category: Java
tag:
  - JVM
head:
  - - meta
    - name: keywords
      content: 클래스 로더,ClassLoader,부모 위임 모델,클래스 로딩 과정,커스텀 클래스 로더,부모 위임 깨기
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/java/jvm/classloader.md

## 클래스 로딩 과정 복습

클래스 로더와 부모 위임 모델을 소개하기 전에 클래스 로딩 과정을 간단히 복습해 봅시다.

- 클래스 로딩 과정: **로딩->연결->초기화**.
- 연결 과정은 다시 세 단계로 나뉩니다. **검증->준비->해석**.

![클래스 로딩 과정](https://oss.javaguide.cn/github/javaguide/java/jvm/class-loading-procedure.png)

로딩은 클래스 로딩 과정의 첫 단계이며, 주로 다음 3가지 일을 수행합니다.

1. 정규화된 클래스 이름(전체 클래스명)으로 이 클래스를 정의하는 바이너리 바이트 스트림을 얻습니다.
2. 바이트 스트림이 나타내는 정적 저장 구조를 메서드 영역의 런타임 데이터 구조로 변환합니다.
3. 메모리에 이 클래스를 나타내는 `Class` 객체를 생성하여, 메서드 영역의 이 데이터들에 대한 접근 진입점으로 삼습니다.

## 클래스 로더

### 클래스 로더 소개

클래스 로더는 JDK 1.0부터 존재했으며, 처음에는 Java Applet(이미 퇴출됨)의 필요를 충족하기 위한 것이었습니다. 이후 점차 Java 프로그램의 중요한 구성 요소가 되어, Java 클래스를 JVM에 동적으로 로딩하고 실행할 수 있는 능력을 부여했습니다.

공식 API 문서의 설명은 다음과 같습니다.

> A class loader is an object that is responsible for loading classes. The class ClassLoader is an abstract class. Given the binary name of a class, a class loader should attempt to locate or generate data that constitutes a definition for the class. A typical strategy is to transform the name into a file name and then read a "class file" of that name from a file system.
>
> Every Class object contains a reference to the ClassLoader that defined it.
>
> Class objects for array classes are not created by class loaders, but are created automatically as required by the Java runtime. The class loader for an array class, as returned by Class.getClassLoader() is the same as the class loader for its element type; if the element type is a primitive type, then the array class has no class loader.

번역하면 대략 다음과 같은 뜻입니다.

> 클래스 로더는 클래스를 로딩하는 일을 맡은 객체입니다. `ClassLoader`는 추상 클래스입니다. 클래스의 바이너리 이름이 주어지면 클래스 로더는 그 클래스의 정의를 구성하는 데이터를 찾거나 생성하려고 시도해야 합니다. 전형적인 전략은 이름을 파일 이름으로 변환한 다음, 파일 시스템에서 그 이름의 "클래스 파일"을 읽는 것입니다.
>
> 배열이 아닌 모든 클래스나 인터페이스는 그것을 정의한 `ClassLoader`를 가리키는 참조를 가지고 있습니다. 배열 클래스는 `ClassLoader`로 생성되는 것이 아니라 JVM이 필요할 때 자동으로 생성합니다. 참조 타입 배열의 클래스 로더는 그 컴포넌트 타입과 같고, 기본 타입 배열에는 클래스 로더가 없으며 `getClassLoader()`는 `null`을 반환합니다.

위 설명에서 다음을 알 수 있습니다.

- 클래스 로더는 클래스를 로딩하는 일을 맡은 객체이며, 클래스 로딩 과정 중 로딩 단계를 구현합니다.
- 배열이 아닌 모든 클래스나 인터페이스는 자신을 정의한 `ClassLoader`를 기록합니다.
- 배열 클래스는 `ClassLoader`로 생성되지 않으며(배열 클래스에는 대응하는 바이너리 바이트 스트림이 없습니다), JVM이 직접 생성합니다. 참조 타입 배열은 컴포넌트 타입의 정의 클래스 로더를 그대로 따르고, 기본 타입 배열에는 클래스 로더가 없습니다.

```java
class Class<T> {
  ...
  private final ClassLoader classLoader;
  @CallerSensitive
  public ClassLoader getClassLoader() {
     //...
  }
  ...
}
```

간단히 말해 **클래스 로더의 주된 역할은 Java 클래스의 바이트코드(`.class` 파일)를 JVM에 동적으로 로딩하는 것(메모리에 그 클래스를 나타내는 `Class` 객체를 생성하는 것)입니다.** 바이트코드는 Java 소스 프로그램(`.java` 파일)을 `javac`로 컴파일해서 얻은 것일 수도 있고, 도구로 동적으로 생성하거나 네트워크로 다운로드한 것일 수도 있습니다.

사실 클래스 로더는 클래스를 로딩하는 것 외에도 텍스트, 이미지, 설정 파일, 동영상 등 Java 애플리케이션에 필요한 리소스도 로딩할 수 있습니다. 이 글에서는 핵심 기능인 클래스 로딩만 다룹니다.

### 클래스 로더 로딩 규칙

JVM은 시작할 때 모든 클래스를 한 번에 로딩하지 않고 필요에 따라 동적으로 로딩합니다. 즉, 대부분의 클래스는 실제로 사용될 때 로딩되므로 메모리에 더 유리합니다.

클래스를 로딩할 때 `ClassLoader#loadClass`는 먼저 `findLoadedClass`로 JVM이 현재 클래스 로더를 해당 바이너리 이름에 대응하는 클래스의 개시 로더(initiating loader)로 이미 기록했는지 확인하고, 적중하면 바로 반환하며, 그렇지 않을 때만 위임 또는 탐색을 이어 갑니다. 클래스 로더 하나는 같은 바이너리 이름의 클래스를 중복 정의할 수 없습니다.

```java
// 아래 필드와 메서드는 JDK 8의 ClassLoader 구현에서 가져온 것으로, 해당 버전의 기록 방식을 설명하기 위한 용도일 뿐입니다
public abstract class ClassLoader {
  ...
  private final ClassLoader parent;
  // 이 클래스 로더가 로딩한 클래스들.
  private final Vector<Class<?>> classes = new Vector<>();
  // VM이 호출하며, 이 클래스 로더로 로딩된 각 클래스를 기록합니다.
  void addClass(Class<?> c) {
        classes.addElement(c);
   }
  ...
}
```

### 클래스 로더 정리

JDK 8에서 흔히 볼 수 있는 중요한 클래스 로더 세 가지는 다음과 같습니다.

1. **`BootstrapClassLoader`(부트스트랩 클래스 로더)**: 최상위의 가상 머신 내장 로더로, Java API에서는 보통 `null`로 표현되며 부모 로더가 없습니다. JDK 8 HotSpot에서는 주로 런타임 핵심 클래스 라이브러리(예: `rt.jar`)와 `-Xbootclasspath`로 지정한 경로의 클래스를 로딩합니다.
2. **`ExtensionClassLoader`(확장 클래스 로더)**: 주로 `%JRE_HOME%/lib/ext` 디렉터리 아래의 jar 파일과 클래스, 그리고 `java.ext.dirs` 시스템 변수가 지정한 경로 아래의 모든 클래스를 로딩합니다.
3. **`AppClassLoader`(애플리케이션 클래스 로더)**: 사용자 쪽에 가까운 로더로, 현재 애플리케이션 classpath 아래의 모든 jar 파일과 클래스를 로딩합니다.

> 🌈 더 알아보기:
>
> - **`rt.jar`**: rt는 "RunTime"을 뜻하며, `rt.jar`는 Java 기본 클래스 라이브러리로 Java doc에서 볼 수 있는 모든 클래스의 클래스 파일을 포함합니다. 즉 우리가 자주 쓰는 내장 라이브러리 `java.xxx.*`가 모두 여기에 있으며, `java.util.*`, `java.io.*`, `java.nio.*`, `java.lang.*`, `java.sql.*`, `java.math.*` 등이 그 예입니다.
> - Java 9에서 모듈 시스템이 도입된 뒤로는 `rt.jar`와 확장 디렉터리 메커니즘을 더 이상 사용하지 않으며, 확장 클래스 로더는 플랫폼 클래스 로더(Platform Class Loader)로 대체되었습니다. 부트스트랩, 플랫폼, 애플리케이션 클래스 로더는 각각 서로 다른 런타임 모듈을 정의하므로, `java.base`를 제외한 모든 모듈을 플랫폼 클래스 로더가 로딩한다고 단순하게 요약해서는 안 됩니다.

이 세 가지 클래스 로더 외에도 사용자는 커스텀 클래스 로더를 추가해 확장함으로써 자신의 특별한 요구를 충족할 수 있습니다. 예를 들어 Java 클래스의 바이트코드(`.class` 파일)를 암호화해 두고, 로딩할 때 커스텀 클래스 로더로 복호화할 수 있습니다.

![클래스 로더 계층 관계도](https://oss.javaguide.cn/github/javaguide/java/jvm/class-loader-parents-delegation-model.png)

부트스트랩 클래스 로더는 가상 머신에 내장되어 있으며 Java API에서는 보통 `null`로 표현됩니다. 플랫폼 클래스 로더, 애플리케이션 클래스 로더, 그리고 일반적인 커스텀 클래스 로더는 모두 `ClassLoader`의 인스턴스입니다. 이렇게 해서 사용자는 클래스 로더를 직접 정의해, 애플리케이션이 필요한 클래스를 어떻게 가져올지 결정할 수 있습니다.

각 `ClassLoader`는 `getParent()`로 부모 `ClassLoader`를 얻을 수 있으며, 얻은 `ClassLoader`가 `null`이면 그 클래스 로더의 부모 클래스 로더는 `BootstrapClassLoader`입니다.

```java
public abstract class ClassLoader {
  ...
  // 부모 로더
  private final ClassLoader parent;
  @CallerSensitive
  public final ClassLoader getParent() {
     //...
  }
  ...
}
```

**부트스트랩 클래스 로더가 정의한 클래스에서 `getClassLoader()`를 호출하면 왜 `null`이 나올까요?** 부트스트랩 클래스 로더는 JVM에 내장된 클래스 로더이고, Java API가 이를 보통 `null`로 표현하기로 약속했기 때문입니다. 구체적인 구현 언어는 Java 사양의 일부가 아닙니다.

이제 `ClassLoader`를 얻는 작은 예제를 보겠습니다.

```java
public class PrintClassLoaderTree {

    public static void main(String[] args) {

        ClassLoader classLoader = PrintClassLoaderTree.class.getClassLoader();

        StringBuilder split = new StringBuilder("|--");
        boolean needContinue = true;
        while (needContinue){
            System.out.println(split.toString() + classLoader);
            if(classLoader == null){
                needContinue = false;
            }else{
                classLoader = classLoader.getParent();
                split.insert(0, "\t");
            }
        }
    }

}
```

출력 결과(JDK 8):

```plain
|--sun.misc.Launcher$AppClassLoader@18b4aac2
    |--sun.misc.Launcher$ExtClassLoader@53bd815b
        |--null
```

출력 결과에서 다음을 알 수 있습니다.

- 우리가 작성한 Java 클래스 `PrintClassLoaderTree`의 `ClassLoader`는 `AppClassLoader`입니다.
- `AppClassLoader`의 부모 `ClassLoader`는 `ExtClassLoader`입니다.
- `ExtClassLoader`의 부모 `ClassLoader`는 `Bootstrap ClassLoader`이므로 출력 결과가 null입니다.

### 커스텀 클래스 로더

앞에서 말했듯이 `BootstrapClassLoader`를 제외한 다른 클래스 로더는 모두 Java로 구현되어 있고 전부 `java.lang.ClassLoader`를 상속합니다. 자신만의 클래스 로더를 정의하려면 당연히 `ClassLoader` 추상 클래스를 상속해야 합니다.

`ClassLoader` 클래스에는 두 가지 핵심 메서드가 있습니다.

- `protected Class loadClass(String name, boolean resolve)`: 지정한 바이너리 이름의 클래스를 로딩하며, 부모 위임 메커니즘을 구현합니다. `name`은 클래스의 바이너리 이름이고, `resolve`가 true이면 로딩할 때 `resolveClass(Class<?> c)` 메서드를 호출해 그 클래스를 해석합니다.
- `protected Class findClass(String name)`: 클래스의 바이너리 이름으로 클래스를 찾으며, 기본 구현은 곧바로 `ClassNotFoundException`을 던집니다.

공식 API 문서에는 이렇게 적혀 있습니다.

> Subclasses of `ClassLoader` are encouraged to override `findClass(String name)`, rather than this method.
>
> `ClassLoader`의 하위 클래스는 `loadClass(String name, boolean resolve)` 메서드가 아니라 `findClass(String name)` 메서드를 재정의할 것을 권장합니다.

부모 위임 모델을 깨고 싶지 않다면 `ClassLoader` 클래스의 `findClass()` 메서드만 재정의하면 되며, 부모 클래스 로더가 로딩하지 못한 클래스는 결국 이 메서드를 통해 로딩됩니다. 하지만 부모 위임 모델을 깨려면 `loadClass()` 메서드를 재정의해야 합니다.

## 부모 위임 모델

### 부모 위임 모델 소개

클래스 로더는 여러 종류가 있는데, 클래스 하나를 로딩하려 할 때 구체적으로 어떤 클래스 로더가 로딩할까요? 이때 필요한 것이 부모 위임 모델입니다.

공식 문서에 따르면 다음과 같습니다.

> The ClassLoader class uses a delegation model to search for classes and resources. Each instance of ClassLoader has an associated parent class loader. When requested to find a class or resource, a ClassLoader instance will delegate the search for the class or resource to its parent class loader before attempting to find the class or resource itself. The virtual machine's built-in class loader, called the "bootstrap class loader", does not itself have a parent but may serve as the parent of a ClassLoader instance.

번역하면 대략 다음과 같은 뜻입니다.

> `ClassLoader` 클래스는 위임 모델을 사용해 클래스와 리소스를 검색합니다. 각 `ClassLoader` 인스턴스에는 연관된 부모 클래스 로더가 있습니다. 클래스나 리소스를 찾아야 할 때, `ClassLoader` 인스턴스는 직접 클래스나 리소스를 찾으려고 시도하기 전에 그 검색 작업을 부모 클래스 로더에 위임합니다.
> 가상 머신에서 "bootstrap class loader"라고 불리는 내장 클래스 로더는 자체적으로 부모 클래스 로더가 없지만, `ClassLoader` 인스턴스의 부모 클래스 로더 역할을 할 수 있습니다.

위 설명에서 다음을 알 수 있습니다.

- `ClassLoader` 클래스는 위임 모델을 사용해 클래스와 리소스를 검색합니다.
- 부모 위임 모델은 최상위의 부트스트랩 클래스 로더를 제외한 나머지 클래스 로더에 모두 자신의 부모 클래스 로더가 있어야 한다고 요구합니다.
- `ClassLoader` 인스턴스는 직접 클래스나 리소스를 찾으려고 시도하기 전에 검색 작업을 부모 클래스 로더에 위임합니다.

아래 그림에 나타난 여러 클래스 로더 사이의 계층 관계를 클래스 로더의 "**부모 위임 모델(Parents Delegation Model)**"이라고 부릅니다.

![클래스 로더 계층 관계도](https://oss.javaguide.cn/github/javaguide/java/jvm/class-loader-parents-delegation-model.png)

주의 ⚠️: 부모 위임 모델은 강제적인 제약이 아니라 JDK 공식이 권장하는 방식일 뿐입니다. 특별한 요구 때문에 부모 위임 모델을 깨고 싶다면 그렇게 해도 되며, 구체적인 방법은 뒤에서 소개합니다.

사실 중국어에서 이 "双亲(부모)"이라는 번역은 오해를 불러일으키기 쉽습니다. 보통 双亲이라고 하면 부모님을 떠올리지만, 여기서의 双亲은 "부모 세대"의 존재를 나타낼 뿐이며, 실제로 `MotherClassLoader`와 `FatherClassLoader`가 따로 있다는 뜻이 아닙니다. 개인적으로는 단일 부모 위임 모델(单亲委派模型)이라고 번역하는 편이 더 낫다고 생각하지만, 이미 부모 위임 모델이라는 번역이 널리 퍼졌으니 그대로 따라도 문제는 없습니다. 오해만 하지 않으면 됩니다.

또한 클래스 로더 사이의 부모-자식 관계는 보통 상속 관계로 구현되지 않고, 일반적으로 합성 관계를 사용해 부모 로더의 코드를 재사용합니다.

```java
public abstract class ClassLoader {
  ...
  // 합성
  private final ClassLoader parent;
  protected ClassLoader(ClassLoader parent) {
       this(checkCreateClassLoader(), parent);
  }
  ...
}
```

객체 지향 프로그래밍에는 매우 고전적인 설계 원칙이 있습니다. **상속보다 합성을 우선하라, 합성을 많이 쓰고 상속은 적게 쓰라.**

### 부모 위임 모델의 실행 흐름

부모 위임 모델의 주요 로직은 `java.lang.ClassLoader`의 `loadClass()`에 집중되어 있습니다. 아래는 JDK 8의 관련 구현 일부입니다.

```java
protected Class<?> loadClass(String name, boolean resolve)
    throws ClassNotFoundException
{
    synchronized (getClassLoadingLock(name)) {
        //먼저 이 클래스가 이미 로딩되었는지 확인합니다
        Class c = findLoadedClass(name);
        if (c == null) {
            //c가 null이면 이 클래스가 아직 로딩되지 않았다는 뜻입니다
            long t0 = System.nanoTime();
            try {
                if (parent != null) {
                    //부모의 로더가 null이 아니면 부모의 loadClass로 이 클래스를 로딩합니다
                    c = parent.loadClass(name, false);
                } else {
                    //부모의 로더가 null이면 부트스트랩 클래스 로더를 호출해 이 클래스를 로딩합니다
                    c = findBootstrapClassOrNull(name);
                }
            } catch (ClassNotFoundException e) {
                //null이 아닌 부모의 클래스 로더가 해당 클래스를 찾지 못하면 예외를 던집니다
            }

            if (c == null) {
                //부모 클래스 로더가 로딩하지 못하면 findClass 메서드를 호출해 이 클래스를 로딩합니다
                //사용자는 이 메서드를 오버라이드해서 커스텀 클래스 로더를 만들 수 있습니다
                long t1 = System.nanoTime();
                c = findClass(name);

                //클래스 로더 관련 정보를 집계하는 데 사용합니다
                sun.misc.PerfCounter.getParentDelegationTime().addTime(t1 - t0);
                sun.misc.PerfCounter.getFindClassTime().addElapsedTimeFrom(t1);
                sun.misc.PerfCounter.getFindClasses().increment();
            }
        }
        if (resolve) {
            //클래스에 대해 link 작업을 수행합니다
            resolveClass(c);
        }
        return c;
    }
}
```

클래스 로더는 로딩 요청을 받을 때마다 먼저 그 요청을 부모 클래스 로더에 넘깁니다. 부모 클래스 로더가 요청받은 클래스를 찾지 못한 경우에만 해당 클래스 로더가 직접 로딩을 시도합니다.

위 소스 코드를 바탕으로 부모 위임 모델의 실행 흐름을 간단히 정리하면 다음과 같습니다.

- 클래스를 로딩할 때 시스템은 먼저 현재 클래스가 이미 로딩되었는지 확인합니다. 이미 로딩된 클래스는 바로 반환하고, 그렇지 않을 때만 로딩을 시도합니다(각 부모 클래스 로더가 이 흐름을 한 번씩 거칩니다).
- 클래스 로더는 클래스를 로딩할 때 먼저 자신이 이 클래스를 로딩하려 하지 않고, 이 요청을 부모 클래스 로더에 위임해 처리하게 합니다(부모 로더의 `loadClass()` 메서드를 호출해 클래스를 로딩). 그러면 모든 요청이 결국 최상위 부트스트랩 클래스 로더 `BootstrapClassLoader`까지 전달됩니다.
- 부모 로더가 이 로딩 요청을 처리할 수 없다고 응답(자신의 검색 범위에서 필요한 클래스를 찾지 못함)했을 때에만 자식 로더가 직접 로딩을 시도합니다(자신의 `findClass()` 메서드를 호출해 클래스를 로딩).
- 자식 클래스 로더도 이 클래스를 로딩할 수 없으면 `ClassNotFoundException` 예외를 던집니다.

🌈 더 알아보기:

**JVM이 두 Java 클래스가 같은지 판단하는 구체적인 규칙**: JVM은 클래스의 전체 이름이 같은지뿐만 아니라, 그 클래스를 로딩한 클래스 로더가 같은지도 확인합니다. 두 가지가 모두 같을 때만 두 클래스를 같은 클래스로 간주합니다. 두 클래스가 같은 `Class` 파일에서 왔고 같은 가상 머신에 로딩되었더라도, 로딩한 클래스 로더가 다르면 두 클래스는 반드시 다른 클래스입니다.

### 부모 위임 모델의 장점

부모 위임 모델은 Java 클래스 로딩 메커니즘의 중요한 구성 요소입니다. 부모 로더를 우선하면 같은 위임 체인 안의 코드가 부모 로더가 이미 정의한 타입을 재사용하도록 돕고, 애플리케이션 코드가 플랫폼 API를 사칭할 위험을 낮춥니다. 다만 서로 독립적인 클래스 로더들이 같은 이름의 클래스를 각자 정의하는 것까지 막지는 못합니다.

JVM이 런타임 타입을 구분하는 기준에는 클래스나 인터페이스의 바이너리 이름과 그것을 정의한 클래스 로더가 포함됩니다. 부모 위임은 플랫폼 클래스가 해당 내장 클래스 로더에 의해 우선 정의되도록 하지만, 모든 핵심 또는 플랫폼 API를 부트스트랩 클래스 로더가 로딩하는 것은 아닙니다. JDK 9 이후에는 플랫폼 클래스를 정의하는 플랫폼 클래스 로더도 있습니다.

예를 들어 JVM은 `java.lang.Object` 같은 핵심 클래스의 로딩 요청을 우선 `BootstrapClassLoader`에 넘겨 처리합니다. 하지만 실제로는 `ClassLoader#preDefineClass`가 정의 단계에서 클래스 이름도 검증하여 `java.`로 시작하는 모든 클래스 이름을 거부하므로, 커스텀 로더로 핵심 클래스를 위조할 수는 없습니다.

많은 분들이 이렇게 말할 것입니다. "그럼 부모 위임 모델을 우회하면 되잖아요?"

그러나 공격자가 부모 위임 모델을 우회하더라도 Java에는 핵심 클래스 라이브러리를 보호하는 더 저수준의 보안 메커니즘이 있습니다. `ClassLoader`의 `preDefineClass` 메서드는 클래스를 정의하기 전에 클래스 이름을 검증합니다. `"java."`로 시작하는 모든 클래스 이름은 `SecurityException`을 발생시켜, 악성 코드가 위조된 핵심 클래스를 정의하거나 로딩하는 것을 막습니다.

JDK 8의 `ClassLoader#preDefineClass` 메서드 소스는 다음과 같습니다.

```java
private ProtectionDomain preDefineClass(String name,
                                            ProtectionDomain pd)
    {
        // 클래스 이름이 유효한지 검사합니다
        if (!checkName(name)) {
            throw new NoClassDefFoundError("IllegalName: " + name);
        }

        // "java.*" 패키지에 클래스를 정의하는 것을 막습니다.
        // 이 검사는 악성 코드가 핵심 Java 클래스를 대체하는 것을 막아 주므로 보안상 매우 중요합니다.
        // JDK 9는 플랫폼 클래스 로더를 활용해 preDefineClass 메서드의 보안을 강화했습니다
        if ((name != null) && name.startsWith("java.")) {
            throw new SecurityException
                ("금지된 패키지 이름: " +
                 name.substring(0, name.lastIndexOf('.')));
        }

         // ProtectionDomain이 지정되지 않았으면 기본 도메인(defaultDomain)을 사용합니다.
        if (pd == null) {
            pd = defaultDomain;
        }

        if (name != null) {
            checkCerts(name, pd.getCodeSource());
        }

        return pd;
    }
```

JDK 9에서는 플랫폼 클래스 로더가 도입되었으며, `ClassLoader.getPlatformClassLoader()`로 얻을 수 있습니다. `defineClass`의 `java.*` 패키지 이름 제한은 여전히 존재하지만, 구체적인 구현 코드는 JDK 8과 다릅니다.

### 부모 위임 모델을 깨는 방법

~~부모 위임 메커니즘을 피하려면 클래스 로더를 직접 정의하고 `loadClass()`를 재정의하면 됩니다.~~

**🐛 정정(참고: [issue871](https://github.com/Snailclimb/JavaGuide/issues/871))**: 커스텀 로더를 만들려면 `ClassLoader`를 상속해야 합니다. 부모 위임 모델을 깨고 싶지 않다면 `ClassLoader` 클래스의 `findClass()` 메서드만 재정의하면 되며, 부모 클래스 로더가 로딩하지 못한 클래스는 결국 이 메서드를 통해 로딩됩니다. 하지만 부모 위임 모델을 깨려면 `loadClass()` 메서드를 재정의해야 합니다.

왜 `loadClass()` 메서드를 재정의해야 부모 위임 모델을 깰 수 있을까요? 부모 위임 모델의 실행 흐름에서 이미 설명했습니다.

> 클래스 로더는 클래스를 로딩할 때 먼저 자신이 이 클래스를 로딩하려 하지 않고, 이 요청을 부모 클래스 로더에 위임해 처리하게 합니다(부모 로더의 `loadClass()` 메서드를 호출해 클래스를 로딩).

`loadClass()` 메서드를 재정의하면 전통적인 부모 위임 모델의 실행 흐름을 바꿀 수 있습니다. 예를 들어 자식 클래스 로더가 부모 클래스 로더에 위임하기 전에 먼저 직접 이 클래스를 로딩해 보거나, 부모 클래스 로더가 반환한 뒤에 다른 곳에서 이 클래스를 로딩해 볼 수 있습니다. 구체적인 규칙은 직접 구현하며, 프로젝트 요구에 맞게 커스터마이징할 수 있습니다.

익숙한 Tomcat 서버는 Web 애플리케이션 디렉터리 아래의 클래스를 먼저 로딩하고 그다음 다른 디렉터리의 클래스를 로딩할 수 있도록 커스텀 클래스 로더 `WebAppClassLoader`를 만들어 부모 위임 메커니즘을 깼습니다. 이것이 Tomcat에서 Web 애플리케이션 간 클래스 격리가 구현되는 구체적인 원리이기도 합니다.

Tomcat의 클래스 로더 계층 구조는 다음과 같습니다.

![Tomcat의 클래스 로더 계층 구조](https://oss.javaguide.cn/github/javaguide/java/jvm/tomcat-class-loader-parents-delegation-model.png)

최신 Tomcat은 기본적으로 `Bootstrap -> System -> Common -> WebappX` 계층을 사용합니다. 각 로더의 검색 위치는 다음과 같습니다.

- `Common`의 검색 위치는 `$CATALINA_BASE/conf/catalina.properties`의 `common.loader`로 설정하며, 기본적으로 주로 `$CATALINA_BASE/lib`와 `$CATALINA_HOME/lib`를 포함합니다.
- 각 `WebappX` 로더는 해당 Web 애플리케이션의 `/WEB-INF/classes`와 `/WEB-INF/lib/*.jar`를 담당합니다.
- `Server`와 `Shared` 로더는 기본적으로 정의되어 있지 않으며, `server.loader` 또는 `shared.loader`를 설정해야만 더 복잡한 계층에 나타납니다.

그림의 위임 관계에서 다음을 알 수 있습니다.

- `Common` 로더가 볼 수 있는 클래스는 Tomcat 내부 컴포넌트와 모든 Web 애플리케이션이 공유할 수 있습니다.
- 명시적으로 설정하면 `Server`는 Tomcat 내부에만 보이고, `Shared`는 모든 Web 애플리케이션에 보입니다. 기본 설정에는 이 두 로더가 없으며, Web 애플리케이션 로더는 `Common`을 직접 부모 로더로 삼습니다.
- 각 Web 애플리케이션마다 별도의 `WebAppClassLoader`가 생성되며, Web 애플리케이션을 시작하는 스레드에서 스레드 컨텍스트 클래스 로더를 `WebAppClassLoader`로 설정합니다. 각 `WebAppClassLoader` 인스턴스는 서로 격리되어 있어 Web 애플리케이션 간 클래스 격리를 실현합니다.

커스텀 클래스 로더만으로는 일부 시나리오의 요구를 충족할 수 없습니다. 예를 들어 어떤 경우에는 상위 계층의 클래스 로더가 하위 계층의 로더만 로딩할 수 있는 클래스를 로딩해야 합니다.

예를 들어 SPI에서 SPI의 인터페이스(예: `java.sql.Driver`)는 Java 핵심 라이브러리가 제공하며 `BootstrapClassLoader`가 로딩합니다. 반면 SPI의 구현(예: `com.mysql.cj.jdbc.Driver`)은 서드파티 공급업체가 제공하며 애플리케이션 클래스 로더나 커스텀 클래스 로더가 로딩합니다. 기본적으로 클래스와 그 의존 클래스는 같은 클래스 로더가 로딩합니다. 그래서 SPI의 인터페이스를 로딩한 클래스 로더(`BootstrapClassLoader`)가 SPI의 구현도 로딩하는 데 쓰입니다. 부모 위임 모델에 따르면 `BootstrapClassLoader`는 SPI의 구현 클래스를 찾을 수 없습니다. 자식 클래스 로더에 위임해 로딩을 시도할 수 없기 때문입니다.

여기서 주의할 점이 있습니다. JDK 9+에서 모듈화가 도입되면서 JDBC API는 `java.sql` 모듈로 분리되었고, 더 이상 `BootstrapClassLoader`가 직접 로딩하지 않고 `PlatformClassLoader`가 로딩합니다.

```java
public class ClassLoaderTest {
    public static void main(String[] args) throws ClassNotFoundException {
        Class<?> clazz = Class.forName("java.sql.Driver");
        ClassLoader loader = clazz.getClassLoader();
        System.out.println("Loader for java.sql.Driver: " + loader);

        // .jdks/corretto-1.8.0_442/bin/java 환경에서는 Loader for java.sql.Driver: null

        // .jdks/jbr-17.0.12/bin/java 환경에서는 Loader for java.sql.Driver: jdk.internal.loader.ClassLoaders$PlatformClassLoader@30f39991
    }
}
```

또 다른 예로, 프로젝트에 Spring의 jar 파일이 있다고 해 봅시다. 이 jar는 Web 애플리케이션 간에 공유되므로 `SharedClassLoader`가 로딩합니다(Web 서버가 Tomcat인 경우). 프로젝트에는 Spring을 사용하는 비즈니스 클래스가 있는데, 예를 들어 Spring이 제공하는 인터페이스를 구현하거나 Spring이 제공하는 애노테이션을 사용합니다. 그래서 Spring을 로딩한 클래스 로더(즉 `SharedClassLoader`)가 이 비즈니스 클래스도 로딩하는 데 쓰입니다. 하지만 비즈니스 클래스는 Web 애플리케이션 디렉터리에 있고 `SharedClassLoader`의 로딩 경로에는 없으므로, `SharedClassLoader`는 비즈니스 클래스를 찾을 수 없고 따라서 로딩할 수도 없습니다.

이 문제를 어떻게 해결할까요? 이때 필요한 것이 **스레드 컨텍스트 클래스 로더(`ThreadContextClassLoader`)** 입니다.

Spring 예제로 말하면, Spring이 비즈니스 클래스를 로딩해야 할 때는 자신의 클래스 로더를 쓰지 않고 현재 스레드의 컨텍스트 클래스 로더를 씁니다. 위에서 말한 것을 기억하시나요? 각 Web 애플리케이션마다 별도의 `WebAppClassLoader`가 생성되고, Web 애플리케이션을 시작하는 스레드에서 스레드 컨텍스트 클래스 로더를 `WebAppClassLoader`로 설정한다고 했습니다. 이렇게 하면 상위 계층의 클래스 로더(`SharedClassLoader`)가 자식 클래스 로더(`WebAppClassLoader`)의 도움을 받아 비즈니스 클래스를 로딩할 수 있습니다. 이는 Java의 클래스 로딩 위임 메커니즘을 깨고, 애플리케이션이 클래스 로더를 역방향으로 사용하게 만드는 것입니다.

스레드 컨텍스트 클래스 로더의 원리는 클래스 로더를 스레드 전용 데이터에 저장해 스레드에 바인딩해 두었다가 필요할 때 꺼내 쓰는 것입니다. 이 클래스 로더는 보통 애플리케이션이나 컨테이너(예: Tomcat)가 설정합니다.

`Java.lang.Thread`의 `getContextClassLoader()`와 `setContextClassLoader(ClassLoader cl)`는 각각 스레드의 컨텍스트 클래스 로더를 가져오고 설정하는 데 쓰입니다. `setContextClassLoader(ClassLoader cl)`로 설정하지 않으면 스레드는 부모 스레드의 컨텍스트 클래스 로더를 상속합니다.

Spring이 스레드 컨텍스트 클래스 로더를 가져오는 코드는 다음과 같습니다.

```java
cl = Thread.currentThread().getContextClassLoader();
```

관심 있는 분은 Tomcat이 부모 위임 모델을 깨는 원리를 직접 더 깊이 연구해 보세요. 추천 자료: [《Tomcat & Jetty 심층 분해》(중국어 도서)](http://gk.link/a/10Egr).

## 추천 읽을거리

- 《Java 가상 머신 심층 분해》(중국어 도서)
- Java ClassLoader 원리 심층 분석(중국어 글): <https://blog.csdn.net/xyang81/article/details/7292380>
- Java 클래스 로더(ClassLoader)(중국어 글): <http://gityuan.com/2016/01/24/java-classloader/>
- Class Loaders in Java：<https://www.baeldung.com/java-classloaders>
- Class ClassLoader - Oracle 공식 문서: <https://docs.oracle.com/javase/8/docs/api/java/lang/ClassLoader.html>
- 오래된 난제 Java ClassLoader, 지금 이해하지 못하면 늙어 버립니다(중국어 글): <https://zhuanlan.zhihu.com/p/51374915>
