---
title: Docker 핵심 개념 정리
description: Docker의 핵심 개념과 컨테이너/가상 머신의 차이를 정리하고, 이미지·컨테이너·레지스트리의 관계와 전달·배포에서의 실제 가치를 파악합니다.
category: 개발 도구
tag:
  - Docker
head:
  - - meta
    - name: keywords
      content: Docker,컨테이너,이미지,레지스트리,엔진,격리,가상 머신 비교,배포
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/docker/docker-intro.md

이 글은 Docker의 핵심 개념, 실행 모델, 일반적인 사용 시나리오를 주로 다루며 설치 과정은 다루지 않습니다. 설치, 명령어 연습, 로컬 서비스 실행은 뒤의 [Docker 실전](tools--docker--docker-in-action.md)을 참고하세요.

## 컨테이너 소개

Docker는 대표적인 소프트웨어 컨테이너 플랫폼입니다. Docker를 제대로 이해하려면 먼저 컨테이너가 도대체 어떤 문제를 해결하는지 이해해야 합니다.

### 컨테이너란 무엇인가?

#### 먼저 컨테이너에 대한 비교적 공식적인 설명

**컨테이너를 한 문장으로 요약하면, 컨테이너는 소프트웨어를 개발, 전달, 배포에 쓸 수 있도록 표준화된 단위로 패키징한 것입니다.**

- **컨테이너 이미지는 가볍고 실행 가능한 독립 소프트웨어 패키지**로, 소프트웨어 실행에 필요한 모든 것(코드, 런타임 환경, 시스템 도구, 시스템 라이브러리, 설정)을 포함합니다.
- **컨테이너화된 소프트웨어는 Linux와 Windows 기반 애플리케이션에 모두 적용되며, 어떤 환경에서든 항상 동일하게 실행됩니다.**
- **컨테이너는 소프트웨어에 독립성을 부여**해 외부 환경의 차이(예: 개발 환경과 스테이징 환경의 차이)로부터 영향을 받지 않게 하며, 같은 인프라에서 서로 다른 소프트웨어를 실행할 때 팀 간에 생기는 충돌을 줄이는 데 도움이 됩니다.

#### 컨테이너에 대한 비교적 쉬운 설명

컨테이너를 쉽게 설명하자면, 컨테이너는 물건을 담아 두는 곳이라고 생각합니다. 책가방에 각종 문구를 담고, 옷장에 각종 옷을 걸고, 신발장에 각종 신발을 넣는 것과 같습니다. 지금 말하는 컨테이너에 담기는 것은 웹사이트, 프로그램, 심지어 시스템 환경 같은 애플리케이션에 더 가깝습니다.

![컨테이너 이해하기](https://oss.javaguide.cn/github/javaguide/tools/docker/container.png)

### 그림으로 보는 물리 머신, 가상 머신, 컨테이너

가상 머신과 컨테이너의 비교는 뒤에서 자세히 설명하며, 여기서는 인터넷의 그림을 통해 물리 머신, 가상 머신, 컨테이너 세 가지에 대한 이해를 돕고자 합니다(아래 그림의 출처는 인터넷입니다).

**물리 머신:**

![물리 머신](https://oss.javaguide.cn/github/javaguide/tools/docker/%E7%89%A9%E7%90%86%E6%9C%BA%E5%9B%BE%E8%A7%A3.jpeg)

**가상 머신:**

![가상 머신](https://oss.javaguide.cn/github/javaguide/tools/docker/%E8%99%9A%E6%8B%9F%E6%9C%BA%E5%9B%BE%E8%A7%A3.jpeg)

**컨테이너:**

![](https://oss.javaguide.cn/javaguide/image-20211110104003678.png)

위 세 개의 추상 그림을 통해 대략 다음과 같이 비유적으로 요약할 수 있습니다. **컨테이너는 하드웨어가 아니라 운영체제를 가상화하며, 컨테이너끼리는 같은 운영체제 리소스를 공유합니다. 가상 머신 기술은 하드웨어 한 세트를 가상으로 만든 뒤 그 위에서 완전한 운영체제를 실행합니다. 따라서 컨테이너의 격리 수준은 다소 낮습니다.**

### 컨테이너 VS 가상 머신

컨테이너 이야기가 나오면 가상 머신과의 비교를 피할 수 없습니다. 제 생각에 둘은 어느 쪽이 다른 쪽을 대체한다기보다 조화롭게 공존할 수 있는 관계입니다.

간단히 말하면 **컨테이너와 가상 머신은 비슷한 리소스 격리 및 할당 이점을 갖지만 기능은 다릅니다. 컨테이너는 하드웨어가 아니라 운영체제를 가상화하기 때문에 이식하기 더 쉽고 효율도 더 높습니다.**

전통적인 가상 머신 기술은 하드웨어 한 세트를 가상으로 만든 뒤 그 위에서 완전한 운영체제를 실행하고, 그 시스템 위에서 다시 필요한 애플리케이션 프로세스를 실행합니다. 반면 컨테이너 안의 애플리케이션 프로세스는 호스트의 커널에서 직접 실행되며, 컨테이너에는 자체 커널이 없고 하드웨어 가상화도 이루어지지 않습니다. 따라서 컨테이너는 전통적인 가상 머신보다 훨씬 가볍습니다.

![](https://oss.javaguide.cn/javaguide/2e2b95eebf60b6d03f6c1476f4d7c697.png)

**컨테이너와 가상 머신의 비교**:

![](https://oss.javaguide.cn/javaguide/4ef8691d67eb1eb53217099d0a691eb5.png)

- 컨테이너는 애플리케이션 계층의 추상화로, 코드와 의존 리소스를 함께 패키징하는 데 쓰입니다. 여러 컨테이너가 같은 머신에서 실행되며 운영체제 커널을 공유하지만, 각각 사용자 공간에서 독립된 프로세스로 실행됩니다. 가상 머신과 비교하면 **컨테이너는 차지하는 공간이 적고**(컨테이너 이미지 크기는 보통 수십 MB에 불과합니다), **즉시 시작할 수 있습니다**.

- 가상 머신(VM)은 물리 하드웨어 계층의 추상화로, 서버 한 대를 여러 대의 서버로 바꾸는 데 쓰입니다. 하이퍼바이저를 통해 여러 VM이 한 머신에서 실행될 수 있습니다. 각 VM은 완전한 운영체제 한 세트, 하나 이상의 애플리케이션, 필요한 바이너리 파일과 라이브러리 리소스를 모두 포함하므로 **많은 공간을 차지합니다**. 또한 VM은 **시작도 매우 느립니다**.

Docker 공식 사이트를 통해 Docker의 이런 많은 장점을 알게 되었지만, 그렇다고 가상 머신 기술을 완전히 부정할 필요는 없습니다. 둘은 사용 시나리오가 다르기 때문입니다. **가상 머신은 전체 실행 환경을 철저히 격리하는 데 더 적합합니다.** 예를 들어 클라우드 서비스 업체는 보통 가상 머신 기술로 서로 다른 사용자를 격리합니다. 반면 **Docker는 보통 프런트엔드, 백엔드, 데이터베이스처럼 서로 다른 애플리케이션을 격리하는 데 쓰입니다**.

제 생각에 둘은 어느 쪽이 다른 쪽을 대체한다기보다 조화롭게 공존할 수 있는 관계입니다.

![](https://oss.javaguide.cn/javaguide/056c87751b9dd7b56f4264240fe96d00.png)

## Docker 소개

### Docker란 무엇인가?

다음과 같은 관점에서 Docker를 이해할 수 있습니다.

- **Docker는 소프트웨어 컨테이너 플랫폼입니다.**
- **Docker**는 Go 언어로 개발되었으며, Linux 커널이 제공하는 cgroups, namespaces, UnionFS 등의 기능을 기반으로 프로세스를 캡슐화해 격리하는 운영체제 수준의 가상화 기술입니다.
- Docker는 애플리케이션과 실행 의존성을 이미지에 함께 패키징해서, 개발·테스트·배포 환경이 달라서 생기는 문제를 줄여 줍니다.
- 사용자는 컨테이너를 쉽게 만들고 사용할 수 있으며, 자신의 애플리케이션을 컨테이너에 넣을 수 있습니다. 컨테이너도 일반 코드를 관리하듯 버전 관리, 복제, 공유, 수정을 할 수 있습니다.

**Docker의 사상**:

- **선적 컨테이너**: 해상 운송의 컨테이너처럼, Docker 컨테이너는 애플리케이션과 그 모든 의존성을 포함하여 어떤 환경에서든 동일한 방식으로 실행되도록 보장합니다.
- **표준화**: 운송 방식, 저장 방식, API 인터페이스.
- **격리**: 각 Docker 컨테이너는 자신만의 격리된 환경에서 실행되며, 호스트 및 다른 컨테이너와 격리됩니다.

### Docker 컨테이너의 특징

- **경량** : 한 머신에서 실행되는 여러 Docker 컨테이너는 그 머신의 운영체제 커널을 공유할 수 있습니다. 빠르게 시작되고 컴퓨팅 및 메모리 리소스도 아주 조금만 차지합니다. 이미지는 파일 시스템 레이어로 구성되고 일부 공통 파일을 공유합니다. 덕분에 디스크 사용량을 최대한 줄이고 이미지를 더 빠르게 내려받을 수 있습니다.
- **표준** : Docker 컨테이너는 개방형 표준을 기반으로 하며, 모든 주요 Linux 버전, Microsoft Windows, 그리고 VM, 베어메탈 서버, 클라우드를 포함한 모든 인프라에서 실행할 수 있습니다.
- **보안** : Docker는 애플리케이션에 서로 간의 격리뿐 아니라 하부 인프라로부터의 독립성도 부여합니다. Docker는 기본적으로 가장 강력한 격리를 제공하므로 애플리케이션에 문제가 생겨도 단일 컨테이너의 문제일 뿐 머신 전체로 번지지 않습니다.

### 왜 Docker를 사용할까?

- Docker 이미지는 커널을 제외한 완전한 런타임 환경을 제공해 애플리케이션 실행 환경의 일관성을 보장하므로 "이 코드는 내 머신에서는 문제없는데요" 같은 문제가 더는 생기지 않습니다. ——일관된 실행 환경
- 초 단위, 심지어 밀리초 단위의 시작 시간을 달성할 수 있어 개발, 테스트, 배포 시간을 크게 절약합니다. ——더 빠른 시작 시간
- 공용 서버에서 리소스가 다른 사용자의 영향을 쉽게 받는 상황을 피할 수 있습니다. ——격리성
- 서버 사용 부하가 한꺼번에 몰리는 상황을 잘 처리합니다. ——탄력적 확장, 빠른 확장
- 한 플랫폼에서 실행되던 애플리케이션을 다른 플랫폼으로 쉽게 옮길 수 있으며, 실행 환경 변화로 애플리케이션이 정상 동작하지 않을 걱정이 없습니다. ——손쉬운 마이그레이션
- Docker를 사용하면 애플리케이션 이미지를 맞춤 제작해 지속적 통합, 지속적 전달, 배포를 구현할 수 있습니다. ——지속적 전달과 배포

---

## Docker 기본 개념

Docker에는 매우 중요한 세 가지 기본 개념이 있습니다. 이미지(Image), 컨테이너(Container), 레지스트리(Repository)입니다.

이 세 개념을 이해하면 Docker의 전체 라이프사이클을 이해한 것입니다.

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-build-run.jpeg)

### 이미지(Image): 특수한 파일 시스템

**운영체제는 커널과 사용자 공간으로 나뉩니다.** Linux의 경우 커널이 시작된 뒤 root 파일 시스템을 마운트해 사용자 공간을 지원합니다. Docker 이미지(Image)는 바로 이 root 파일 시스템에 해당합니다.

**Docker 이미지는 특수한 파일 시스템으로, 컨테이너 실행에 필요한 프로그램, 라이브러리, 리소스, 설정 등의 파일을 제공할 뿐 아니라 실행 시에 필요한 몇 가지 설정 매개변수(익명 볼륨, 환경 변수, 사용자 등)도 포함합니다.** 이미지는 어떤 동적 데이터도 포함하지 않으며, 빌드가 끝난 뒤에는 그 내용이 바뀌지 않습니다.

Docker는 설계 시 **Union FS** 기술을 충분히 활용해 **계층형 저장 아키텍처**로 설계되었습니다. 이미지는 실제로 여러 계층의 파일 시스템이 결합되어 구성됩니다.

**이미지를 빌드할 때는 한 층씩 쌓아 올리며, 앞의 층이 뒤의 층의 기반이 됩니다. 각 층은 빌드가 끝나면 더 이상 바뀌지 않고, 뒤쪽 층에서 일어나는 모든 변경은 그 층 자신에게만 반영됩니다.** 예를 들어 앞 층의 파일을 삭제하는 작업은 실제로 앞 층의 파일을 지우는 것이 아니라 현재 층에서 그 파일이 삭제되었다고 표시만 합니다. 컨테이너가 최종 실행될 때는 이 파일이 보이지 않지만, 실제로는 그 파일이 계속 이미지와 함께 따라다닙니다. 따라서 이미지를 빌드할 때는 각별히 조심해야 하며, 각 층에는 그 층에서 추가해야 하는 것만 담고 불필요한 것은 그 층의 빌드가 끝나기 전에 정리해야 합니다.

계층형 저장의 특징 덕분에 이미지의 재사용과 커스터마이징도 훨씬 쉬워집니다. 이미 빌드한 이미지를 기반 층으로 사용하고 새 층을 추가해서 필요한 내용을 맞춤 구성한 새 이미지를 빌드할 수도 있습니다.

### 컨테이너(Container): 이미지가 실행될 때의 실체

이미지(Image)와 컨테이너(Container)의 관계는 객체 지향 프로그래밍의 클래스와 인스턴스 관계와 같습니다. 이미지는 정적인 정의이고, **컨테이너는 이미지가 실행될 때의 실체입니다. 컨테이너는 생성, 시작, 중지, 삭제, 일시 정지 등을 할 수 있습니다.**

**컨테이너의 본질은 프로세스이지만, 호스트에서 직접 실행하는 프로세스와 달리 컨테이너 프로세스는 자신만의 독립된 네임스페이스에서 실행됩니다. 앞서 이미지가 계층형 저장을 사용한다고 했는데 컨테이너도 마찬가지입니다.**

**컨테이너 저장 계층의 수명은 컨테이너와 같아서, 컨테이너가 사라지면 컨테이너 저장 계층도 함께 사라집니다. 따라서 컨테이너 저장 계층에 저장된 모든 정보는 컨테이너 삭제와 함께 사라집니다.**

Docker 모범 사례에 따르면 **컨테이너는 저장 계층에 비즈니스 데이터를 쓰면 안 되며**, 컨테이너 저장 계층은 가능한 한 상태를 갖지 않게 유지해야 합니다. **영속화가 필요한 파일 쓰기에는 볼륨(Volume)이나 호스트 디렉터리 바인딩을 사용해야** 하며, 이런 읽기·쓰기는 컨테이너 저장 계층을 우회해 호스트나 네트워크 스토리지에 직접 기록되므로 성능과 안정성이 더 좋습니다. 볼륨의 라이프사이클은 컨테이너와 독립적이어서, 컨테이너를 삭제해도 볼륨은 자동으로 삭제되지 않습니다.

### 레지스트리(Repository): 이미지 파일을 모아 두는 곳

이미지 빌드가 끝나면 현재 호스트에서는 쉽게 실행할 수 있습니다. 하지만 **다른 서버에서 이 이미지를 사용해야 한다면 이미지를 한곳에 저장하고 배포해 주는 서비스가 필요하며, Docker Registry가 바로 그런 서비스입니다.**

하나의 Docker Registry에는 여러 저장소(Repository)가 있을 수 있고, 각 저장소에는 여러 태그(Tag)가 있을 수 있으며, 각 태그는 이미지 하나에 대응합니다. 즉 **이미지 레지스트리는 Docker가 이미지 파일을 모아 두는 곳으로, 우리가 흔히 쓰던 코드 저장소와 비슷합니다.**

보통 **하나의 저장소에는 같은 소프트웨어의 서로 다른 버전의 이미지가 담기며**, **태그는 그 소프트웨어의 각 버전에 대응하는 데 쓰입니다.** `<저장소 이름>:<태그>` 형식으로 구체적인 이미지를 지정할 수 있습니다. 태그를 주지 않으면 `latest`가 기본 태그로 사용됩니다. 다만 운영 환경에서는 `latest`에 의존하지 않고 버전 태그를 명시적으로 지정하는 것이 좋습니다. 롤백과 문제 추적에 도움이 되기 때문입니다.

**여기서 Docker Registry 공개 서비스와 프라이빗 Docker Registry의 개념을 보충하겠습니다.**

**Docker Registry 공개 서비스**는 사용자에게 개방되어 이미지를 관리할 수 있게 해 주는 Registry 서비스입니다. 보통 이런 공개 서비스에서는 사용자가 공개 이미지를 무료로 업로드하고 내려받을 수 있으며, 프라이빗 이미지를 관리할 수 있는 유료 서비스를 제공하기도 합니다.

가장 많이 쓰는 Registry 공개 서비스는 공식 **Docker Hub**이며, 기본 Registry이기도 하고 고품질 공식 이미지가 많이 있습니다. 주소는 [https://hub.docker.com/](https://hub.docker.com/ "https://hub.docker.com/")입니다. 공식은 Docker Hub를 다음과 같이 소개합니다.

> Docker Hub는 Docker 공식이 제공하는 서비스로, 팀과 함께 컨테이너 이미지를 찾고 공유하는 데 쓰입니다.

예를 들어 원하는 이미지를 검색하려면 다음과 같이 합니다.

![Docker Hub로 이미지 검색하기](https://oss.javaguide.cn/github/javaguide/tools/docker/Screen%20Shot%202019-11-04%20at%208.21.39%20PM.png)

Docker Hub 검색 결과에서는 몇 가지 핵심 정보가 적합한 이미지를 고르는 데 도움이 됩니다.

- **OFFICIAL Image**: Docker 공식이 제공하고 관리하는 이미지라는 뜻으로, 상대적으로 안정성과 보안성이 높습니다.
- **Stars**: 좋아요와 비슷한 의미로, GitHub의 Star와 비슷합니다.
- **Downloads**: 이미지가 pull된 횟수를 나타내며, 이미지가 얼마나 자주 사용되는지를 대체로 보여 줍니다.

물론 Docker Hub 웹사이트에서 직접 이미지를 검색하는 방법 외에 `docker search` 명령으로 Docker Hub의 이미지를 검색할 수도 있으며, 검색 결과는 같습니다.

```bash
➜  ~ docker search mysql
NAME                              DESCRIPTION                                     STARS               OFFICIAL            AUTOMATED
mysql                             MySQL is a widely used, open-source relation…   8763                [OK]
mariadb                           MariaDB is a community-developed fork of MyS…   3073                [OK]
mysql/mysql-server                Optimized MySQL Server Docker images. Create…   650                                     [OK]
```

중국 내에서는 **Docker Hub**에 접근하는 것이 비교적 느릴 수 있어서, 기업 프로젝트에서는 보통 사내 이미지 레지스트리나 클라우드 업체의 이미지 레지스트리를 활용해 이미지 캐시와 배포를 구성합니다.

공개 서비스를 사용하는 것 외에도 **로컬에 프라이빗 Docker Registry를 구축**할 수 있습니다. Docker 공식이 Docker Registry 이미지를 제공하므로 이를 프라이빗 Registry 서비스로 바로 사용할 수 있습니다. 오픈소스 Docker Registry 이미지는 Docker Registry API의 서버 측 구현만 제공하지만 Docker 명령을 지원하기에는 충분하여 사용에 지장이 없습니다. 다만 그래픽 인터페이스와 이미지 유지 관리, 사용자 관리, 접근 제어 같은 고급 기능은 포함되어 있지 않습니다.

### Image, Container, Repository의 관계

아래 그림은 Image, Container, Repository, Registry/Hub 네 가지의 관계를 매우 생생하게 보여 줍니다.

![Docker 아키텍처](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-regitstry.png)

- Dockerfile은 Docker 이미지를 어떻게 빌드할지 정의하는 일련의 명령과 인자를 담은 텍스트 파일입니다. `docker build` 명령을 실행하며 Dockerfile을 지정하면 Docker가 Dockerfile의 명령을 읽어 단계적으로 새 이미지를 빌드하고 로컬에 저장합니다.
- `docker pull` 명령은 지정한 Registry/Hub에서 이미지를 로컬로 내려받을 수 있으며, 기본적으로 Docker Hub를 사용합니다.
- `docker run` 명령은 로컬 이미지로 새 컨테이너를 만들고 시작할 수 있습니다. 로컬에 이미지가 없으면 Docker는 먼저 Registry/Hub에서 이미지를 pull하려고 시도합니다.
- `docker push` 명령은 로컬 Docker 이미지를 지정한 Registry/Hub에 업로드할 수 있습니다.

위에서 Docker의 기본 명령어 몇 가지가 나왔으며, 뒤의 실전 글에서 자세히 소개합니다.

### Build Ship and Run

Docker의 개념은 대부분 설명했으니 이제 Build, Ship, and Run에 대해 이야기해 보겠습니다.

Docker 공식 사이트를 검색하면 **"Docker - Build, Ship, and Run Any App, Anywhere"**라는 문구를 볼 수 있습니다. 그렇다면 Build, Ship, and Run은 구체적으로 무엇을 하는 것일까요?

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-build-ship-run.jpg)

- **Build(이미지 빌드)**: 이미지는 파일과 실행 환경 등의 리소스를 포함한 컨테이너 박스와 같습니다.
- **Ship(이미지 운송)**: 호스트와 레지스트리 사이의 운송으로, 여기서 레지스트리는 거대한 부두와 같습니다.
- **Run(이미지 실행)**: 실행 중인 이미지가 바로 컨테이너이며, 컨테이너는 프로그램이 실행되는 곳입니다.

Docker의 실행 과정은 레지스트리에서 이미지를 로컬로 pull한 다음 명령 하나로 이미지를 실행해 컨테이너로 만드는 것입니다. 그래서 Docker를 흔히 부두 노동자나 하역 노동자라고도 부르는데, 이는 Docker의 중국어 번역인 '운반 노동자'와 같은 맥락입니다.

## Docker 자주 쓰는 명령어

### 기본 명령어

```bash
docker version # Docker 버전 확인
docker images # 내려받은 모든 이미지 확인, docker image ls 명령과 동일
docker container ls # 모든 컨테이너 확인
docker ps # 실행 중인 컨테이너 확인
docker image prune # 사용되지 않는 이미지 파일 정리. -a/--all은 컨테이너가 사용하지 않는 모든 이미지를 삭제
```

### 이미지 pull

`docker pull` 명령이 기본으로 사용하는 Registry는 Docker Hub입니다. Registry 주소를 지정하지 않고 `docker pull` 명령을 실행하면 Docker는 Docker Hub에서 이미지를 가져옵니다.

```bash
docker search mysql # MySQL 관련 이미지 확인
docker pull mysql:8.4 # MySQL 이미지 pull
docker image ls # 내려받은 모든 이미지 확인
```

### 이미지 빌드

`docker build` 명령을 실행하며 Dockerfile을 지정하면 Docker는 Dockerfile의 명령을 읽어 단계적으로 새 이미지를 빌드하고 로컬에 저장합니다.

```bash
# image-name은 이미지 이름, 1.0.0은 이미지 버전 번호 또는 태그
docker build -t image-name:1.0.0 .
```

주의할 점: Dockerfile의 파일 이름이 반드시 Dockerfile일 필요는 없으며, 빌드 컨텍스트의 루트 디렉터리에 있어야 하는 것도 아닙니다. `-f` 또는 `--file` 옵션을 사용하면 어느 위치의 어떤 파일이든 Dockerfile로 지정할 수 있습니다. 물론 보통은 기본 파일 이름인 `Dockerfile`을 쓰고 이미지 빌드 컨텍스트 디렉터리에 두는 것이 관례입니다.

### 이미지 삭제

예를 들어 이미 내려받은 MySQL 이미지를 삭제하려고 합니다.

`docker rmi [image]`(`docker image rm [image]`와 동일)로 이미지를 삭제하기 전에, 먼저 그 이미지를 참조하는 컨테이너가 없는지 확인해야 합니다. 태그 이름이나 이미지 ID로 삭제할 수 있고, 앞에서 설명한 `docker ps` 명령으로 그 이미지를 사용 중인 컨테이너가 있는지 확인할 수 있습니다.

```shell
➜  ~ docker ps
CONTAINER ID        IMAGE               COMMAND                  CREATED             STATUS              PORTS                               NAMES
c4cd691d9f80        mysql:5.7           "docker-entrypoint.s…"   7 weeks ago         Up 12 days          0.0.0.0:3306->3306/tcp, 33060/tcp   mysql
```

`mysql:5.7`이 ID `c4cd691d9f80`인 컨테이너에서 참조되고 있는 것을 볼 수 있으므로, 먼저 `docker stop c4cd691d9f80` 또는 `docker stop mysql`로 이 컨테이너를 중지해야 합니다.

그런 다음 MySQL 이미지의 ID를 확인합니다.

```shell
➜  ~ docker images
REPOSITORY              TAG                 IMAGE ID            CREATED             SIZE
mysql                   5.7                 f6509bac4980        3 months ago        373MB
```

`IMAGE ID` 또는 `REPOSITORY:TAG`로 삭제할 수 있습니다.

```shell
docker rmi f6509bac4980 # 또는 docker rmi mysql:5.7
```

### 이미지 push

`docker push` 명령은 로컬 Docker 이미지를 지정한 Registry/Hub에 업로드하는 데 쓰입니다.

```bash
# 이미지를 프라이빗 이미지 레지스트리 Harbor에 push
# harbor.example.com은 프라이빗 이미지 레지스트리의 주소, ubuntu는 이미지 이름, 18.04는 이미지 버전 태그
docker push harbor.example.com/ubuntu:18.04
```

이미지를 push하기 전에 push할 Docker 이미지가 로컬에 빌드되어 있는지 확인해야 합니다. 또한 반드시 먼저 해당 이미지 레지스트리에 로그인해야 합니다.

## Docker 데이터 관리

컨테이너에서 데이터를 관리하는 방법은 크게 두 가지입니다.

1. 볼륨(Volumes)
2. 호스트 디렉터리 마운트(Bind mounts)

![Docker 데이터 관리](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-data-management.png)

볼륨은 Docker가 관리하는 데이터 저장 영역이며 다음과 같은 특징이 있습니다.

- 컨테이너 간에 공유하고 재사용할 수 있습니다.
- 컨테이너가 삭제되어도 볼륨의 데이터는 자동으로 삭제되지 않아 데이터의 영속성이 보장됩니다.
- 볼륨에 대한 수정은 즉시 반영됩니다.
- 볼륨을 업데이트해도 이미지에는 영향을 주지 않습니다.

```bash
# 볼륨 생성
docker volume create my-vol
# 모든 볼륨 확인
docker volume ls
# 볼륨의 상세 정보 확인
docker volume inspect my-vol
# 지정한 볼륨 삭제
docker volume rm my-vol
```

`docker run` 명령을 사용할 때 `--mount` 플래그로 하나 이상의 볼륨을 컨테이너에 마운트할 수 있습니다.

`--mount` 플래그로 호스트의 파일이나 디렉터리를 컨테이너에 마운트할 수도 있으며, 이렇게 하면 컨테이너가 호스트의 파일 시스템에 직접 접근할 수 있습니다. Docker가 호스트 디렉터리를 마운트할 때의 기본 권한은 읽기·쓰기이며, 사용자는 `readonly`를 추가해 읽기 전용으로 지정할 수도 있습니다.

## Docker Compose

### Docker Compose란 무엇이고 어디에 쓰는가?

Docker Compose는 Docker 공식이 제공하는, 멀티 컨테이너 애플리케이션을 정의하고 실행하는 도구입니다. Compose를 사용하면 개발자가 YAML 파일 하나로 애플리케이션이 의존하는 여러 서비스, 네트워크, 포트, 볼륨을 기술하고, 명령 하나로 서비스 전체를 시작하거나 중지할 수 있습니다.

Docker Compose는 오픈소스 프로젝트이며 주소는 <https://github.com/docker/compose>입니다.

Docker Compose의 핵심 기능:

- **멀티 컨테이너 관리**: 사용자가 YAML 파일 하나에서 여러 컨테이너를 정의하고 관리할 수 있습니다.
- **서비스 오케스트레이션**: 컨테이너 간의 네트워크와 의존 관계를 설정합니다.
- **한 번에 시작·중지**: `docker compose up`, `docker compose down` 등의 명령으로 애플리케이션 전체를 손쉽게 시작하고 중지할 수 있습니다.

Docker Compose는 멀티 컨테이너 애플리케이션의 개발, 테스트, 배포 과정을 단순화하여 개발 팀의 생산성을 높이고, 애플리케이션의 배포 복잡도와 관리 비용을 낮춥니다.

### Docker Compose 파일의 기본 구조

Docker Compose 파일은 Docker Compose 도구의 핵심으로, 멀티 컨테이너 Docker 애플리케이션을 정의하고 설정하는 데 쓰입니다. 이 파일은 보통 `compose.yaml` 또는 `docker-compose.yml`로 이름을 짓고, YAML(YAML Ain't Markup Language) 형식으로 작성합니다.

Docker Compose 파일의 기본 구조는 다음과 같습니다.

- **서비스(services):** 애플리케이션의 각 컨테이너(서비스)를 정의합니다. 각 서비스는 서로 다른 이미지, 환경 설정, 의존 관계를 사용할 수 있습니다.
  - **이미지(image):** 지정한 이미지에서 컨테이너를 시작하며, 저장소, 태그, 이미지 ID를 쓸 수 있습니다.
  - **명령(command):** 선택 사항이며, 컨테이너 시작 후 기본으로 실행되는 명령을 덮어씁니다. 서비스를 시작할 때 특정 명령이나 스크립트를 실행하며, 애플리케이션 시작이나 초기화 스크립트 실행 등에 자주 쓰입니다.
  - **포트(ports):** 선택 사항이며, 컨테이너와 호스트의 포트를 매핑합니다.
  - **의존(depends_on):** 서비스 간의 시작 의존 관계를 설정합니다. 예를 들어 백엔드 서비스가 데이터베이스 서비스에 의존한다면 데이터베이스를 먼저 시작한 뒤 백엔드 서비스를 시작할 수 있습니다.
  - **환경 변수(environment):** 선택 사항이며, 서비스 실행에 필요한 환경 변수를 설정합니다.
  - **재시작(restart):** 선택 사항이며, 컨테이너의 재시작 정책을 제어합니다. 컨테이너가 종료될 때 지정한 정책에 따라 컨테이너를 자동으로 재시작합니다.
  - **서비스 볼륨(volumes):** 선택 사항이며, 서비스가 사용하는 볼륨을 정의하고 데이터 영속화나 컨테이너 간 데이터 공유에 쓰입니다.
  - **빌드(build):** 이미지를 빌드할 Dockerfile 컨텍스트 경로를 지정하거나 상세 설정 객체를 사용합니다.
- **네트워크(networks):** 컨테이너 간의 네트워크 연결을 정의합니다.
- **볼륨(volumes):** 데이터 영속화와 공유를 위한 볼륨 정의입니다. 데이터베이스 저장소, 설정 파일, 로그 등의 데이터를 영속화하는 데 자주 쓰입니다.

```yaml
services:
  service-name-1:
    image: nginx:stable
    command: ["nginx", "-g", "daemon off;"]
    environment:
      TZ: Asia/Shanghai
    volumes:
      - web_data:/usr/share/nginx/html
    networks:
      - app_net
    ports:
      - "8080:80"
    restart: unless-stopped
    depends_on:
      - service-name-2
  service-name-2:
    image: redis:7
    networks:
      - app_net

volumes:
  web_data:

networks:
  app_net:
```

### Docker Compose 자주 쓰는 명령어

#### 시작

`docker compose up`은 Compose 파일에 정의된 서비스에 따라 컨테이너를 만들고 시작하며, Compose가 만든 네트워크에 컨테이너를 연결합니다. 파일에 사용자 정의 네트워크를 선언하지 않으면 Compose가 기본 네트워크를 자동으로 만듭니다.

```bash
# 현재 디렉터리에서 compose.yaml 또는 docker-compose.yml 파일을 찾아 그 안에 정의된 서비스대로 애플리케이션 시작
docker compose up
# 백그라운드로 시작
docker compose up -d
# 이미 존재하더라도 모든 컨테이너를 강제로 다시 생성
docker compose up --force-recreate
# 이미지를 다시 빌드
docker compose up --build
# 모든 서비스가 아니라 시작할 서비스 이름을 지정
# 여러 서비스를 공백으로 구분해 동시에 지정할 수 있음
docker compose up service-name
```

또한 Compose 파일 이름이 `compose.yaml` 또는 `docker-compose.yml`이 아니라면 `-f` 옵션으로 지정할 수 있습니다.

```bash
docker compose -f compose.prod.yaml up
```

#### 중지

`docker compose down`은 `docker compose up`으로 시작한 컨테이너와 네트워크를 중지하고 제거하는 데 쓰입니다.

```bash
# 현재 디렉터리에서 Compose 파일을 찾아
# 그 안의 정의에 따라 시작된 컨테이너와 네트워크를 제거
docker compose down
# 컨테이너를 중지하되 제거하지는 않음
docker compose stop
# 지정한 서비스 중지
docker compose stop service-name
```

마찬가지로 Compose 파일 이름이 `compose.yaml` 또는 `docker-compose.yml`이 아니라면 `-f` 옵션으로 지정할 수 있습니다.

```bash
docker compose -f compose.prod.yaml down
```

#### 조회

`docker compose ps`는 `docker compose up`으로 시작한 모든 컨테이너의 상태 정보를 조회하는 데 쓰입니다.

```bash
# 모든 컨테이너의 상태 정보 조회
docker compose ps
# 서비스 이름만 표시
docker compose ps --services
# 지정한 서비스의 컨테이너 조회
docker compose ps service-name
```

#### 기타

| 명령                     | 설명                           |
| ------------------------ | ------------------------------ |
| `docker compose version` | 버전 확인                      |
| `docker compose images`  | 모든 컨테이너가 사용하는 이미지 나열 |
| `docker compose kill`    | 서비스 컨테이너 강제 중지      |
| `docker compose exec`    | 컨테이너에서 명령 실행         |
| `docker compose logs`    | 로그 확인                      |
| `docker compose pause`   | 서비스 일시 정지               |
| `docker compose unpause` | 서비스 재개                    |
| `docker compose push`    | 서비스 이미지 push             |
| `docker compose start`   | 현재 중지된 서비스 시작        |
| `docker compose stop`    | 현재 실행 중인 서비스 중지     |
| `docker compose rm`      | 중지된 서비스 컨테이너 삭제    |
| `docker compose top`     | 프로세스 확인                  |

## Docker 내부 동작 원리

우선 Docker는 경량 가상화 기술을 기반으로 한 소프트웨어인데, 가상화 기술이란 무엇일까요?

간단히 말해 가상화 기술은 다음과 같이 정의할 수 있습니다.

> 가상화 기술은 리소스 관리 기술로, 컴퓨터의 각종 [물리적 리소스](https://zh.wikipedia.org/wiki/計算機科學)([CPU](https://zh.wikipedia.org/wiki/CPU), [메모리](https://zh.wikipedia.org/wiki/内存), [디스크 공간](https://zh.wikipedia.org/wiki/磁盘空间), [네트워크 어댑터](https://zh.wikipedia.org/wiki/網路適配器) 등)를 추상화·변환하여 나타내고, 이를 분할하거나 조합하여 하나 이상의 컴퓨터 구성 환경으로 만들 수 있게 하는 것입니다. 이를 통해 물리적 구조 사이의 분할 불가능한 장벽을 허물고, 사용자가 원래 구성보다 더 나은 방식으로 이러한 컴퓨터 하드웨어 리소스를 활용할 수 있게 합니다. 이 리소스의 새로운 가상 부분은 기존 리소스의 구성 방식, 지역, 물리적 구성에 제한받지 않습니다. 일반적으로 말하는 가상화 리소스에는 컴퓨팅 능력과 데이터 저장이 포함됩니다.

Docker 기술은 LXC(Linux container, Linux 컨테이너) 가상 컨테이너 기술을 기반으로 합니다.

> LXC는 Linux 소프트웨어 컨테이너(Linux Containers)의 약자에서 이름이 유래했으며, 운영체제 수준 가상화(Operating system–level virtualization) 기술의 하나로 Linux 커널 컨테이너 기능에 대한 사용자 공간 인터페이스입니다. 애플리케이션 소프트웨어 시스템을 하나의 소프트웨어 컨테이너(Container)로 패키징하며, 그 안에는 애플리케이션 소프트웨어 자체의 코드와 필요한 운영체제 코어 및 라이브러리가 들어 있습니다. 통합된 네임스페이스와 공용 API를 통해 서로 다른 소프트웨어 컨테이너가 사용할 수 있는 하드웨어 리소스를 할당하여 애플리케이션의 독립적인 샌드박스 실행 환경을 만들며, Linux 사용자가 시스템 또는 애플리케이션 컨테이너를 쉽게 만들고 관리할 수 있게 합니다.

LXC 기술은 주로 Linux 커널이 제공하는 CGroup 기능과 namespace를 이용해 구현되며, LXC를 통해 소프트웨어에 독립된 운영체제 실행 환경을 제공할 수 있습니다.

**cgroup과 namespace 소개:**

- **namespace는 Linux 커널이 커널 리소스를 격리하는 방식입니다.** namespace를 통해 일부 프로세스는 자신과 관련된 일부 리소스만 볼 수 있게 하고, 다른 프로세스들도 자신과 관련된 리소스만 볼 수 있게 할 수 있어서, 이 두 무리의 프로세스는 서로의 존재를 전혀 느끼지 못합니다. 구체적인 구현 방식은 하나 이상의 프로세스와 관련된 리소스를 같은 namespace에 지정하는 것입니다. Linux namespaces는 전역 시스템 리소스를 캡슐화해 격리하는 방식으로, 서로 다른 namespace에 속한 프로세스가 독립적인 전역 시스템 리소스를 갖게 합니다. 한 namespace의 시스템 리소스를 바꾸면 현재 namespace의 프로세스에만 영향을 주고 다른 namespace의 프로세스에는 영향을 주지 않습니다.

  (위의 namespace 소개 내용은 <https://www.cnblogs.com/sparkdev/p/9365405.html> 에서 가져왔으며, namespace에 대한 더 많은 내용은 이 글을 참고하세요.)

- **CGroup은 Control Groups의 약자로, Linux 커널이 제공하는, 프로세스 그룹(process groups)이 사용하는 물리 리소스(cpu, memory, i/o 등)를 제한, 기록, 격리할 수 있는 메커니즘입니다.**

  (위의 CGroup 소개 내용은 <https://www.ibm.com/developerworks/cn/linux/1506_cgroup/index.html> 에서 가져왔으며, CGroup에 대한 더 많은 내용은 이 글을 참고하세요.)

**cgroup과 namespace의 비교:**

둘 다 프로세스를 그룹으로 나눈다는 점은 같지만 역할에는 본질적인 차이가 있습니다. namespace는 프로세스 그룹 사이의 리소스를 격리하기 위한 것이고, cgroup은 프로세스 그룹에 대해 통합된 리소스 모니터링과 제한을 하기 위한 것입니다.

## 정리

이 글에서는 Docker의 일반적인 개념과 명령어를 자세히 설명했습니다. 처음부터 실전까지 따라 해 보려면 [Docker 입문부터 실전까지](https://javaguide.cn/tools/docker/docker-in-action.html)를 참고하세요. 내용이 매우 자세합니다!

또한 품질이 매우 높은 오픈소스 도서 [《Docker 입문에서 실전까지》](https://yeasy.gitbook.io/docker_practice/introduction/why) (중국어 도서)도 추천합니다. 이 책은 내용이 매우 최신인데, 책의 내용이 오픈소스여서 언제든 개선될 수 있기 때문입니다.

![《Docker 입문에서 실전까지》 웹사이트 첫 페이지](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-getting-started-practice-website-homepage.png)

## 참고

- [Docker Compose: 기초부터 실전 활용까지의 종합 가이드](https://juejin.cn/post/7306756690727747610) (중국어 글)
- [Linux Namespace와 Cgroup](https://segmentfault.com/a/1190000009732550) (중국어 글)
- [LXC vs Docker: Why Docker is Better](https://www.upguard.com/articles/docker-vs-lxc "LXC vs Docker: Why Docker is Better")
- [CGroup 소개, 활용 예시 및 원리 설명](https://www.ibm.com/developerworks/cn/linux/1506_cgroup/index.html) (중국어 글)
