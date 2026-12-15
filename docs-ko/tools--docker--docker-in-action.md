---
title: Docker 실전
description: 실전을 통해 Docker의 이미지와 컨테이너 관리를 이해하고, 환경 일관성과 전달 효율 문제를 해결하여 개발·테스트·배포 협업 효율을 높입니다.
category: 개발 도구
tag:
  - Docker
head:
  - - meta
    - name: keywords
      content: Docker 실전,이미지 빌드,컨테이너 관리,환경 일관성,배포,성능
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/docker/docker-in-action.md

## Docker 소개

시작하기 전에 Docker를 간단히 복습해 봅시다. 더 완전한 개념 소개는 이전 글인 [Docker 핵심 개념 정리](tools--docker--docker-intro.md)를 참고하세요.

### Docker란 무엇인가?

다음과 같은 관점에서 Docker를 이해할 수 있습니다.

- Docker는 대표적인 소프트웨어 컨테이너 플랫폼으로, Go 언어로 개발되었습니다.
- Docker는 애플리케이션과 실행 의존성을 이미지에 함께 패키징해서, 개발·테스트·배포 환경이 달라서 생기는 문제를 줄여 줍니다.
- 사용자는 컨테이너를 쉽게 만들고 사용할 수 있으며, 자신의 애플리케이션을 컨테이너에 넣을 수 있습니다. 컨테이너도 일반 코드를 관리하듯 버전 관리, 복제, 공유, 수정을 할 수 있습니다.
- Docker는 **프로세스를 캡슐화해 격리하며, 운영체제 수준의 가상화 기술에 속합니다.** 격리된 프로세스는 호스트와 다른 격리된 프로세스로부터 독립되어 있기 때문에 컨테이너라고도 부릅니다.

공식 사이트: <https://www.docker.com/> .

![컨테이너 이해하기](https://oss.javaguide.cn/github/javaguide/tools/docker/container.png)

### 왜 Docker를 사용할까?

Docker를 사용하면 개발자는 애플리케이션과 의존 패키지를 가볍고 이식 가능한 컨테이너에 패키징해 널리 쓰이는 어떤 Linux 머신에든 배포할 수 있으며, 가상화도 구현할 수 있습니다.

컨테이너는 완전히 샌드박스 메커니즘을 사용해 서로 간에 어떤 인터페이스도 없고(iPhone의 앱과 비슷합니다), 더 중요하게는 컨테이너의 성능 오버헤드가 매우 낮습니다.

전통적인 개발 과정에서 프로젝트는 보통 MySQL, Redis, Kafka 같은 의존 서비스가 필요합니다. 이런 환경을 모두 수동으로 설치하고 설정하면 시스템마다 작업 방식이 크게 다르고, "내 로컬에서는 되는데 네 로컬에서는 안 된다"는 문제도 생기기 쉽습니다.

Docker의 등장은 이 문제를 완벽하게 해결했습니다. 컨테이너에 MySQL, Redis 같은 소프트웨어 환경을 설치해 애플리케이션과 환경 아키텍처를 분리할 수 있으며, 장점은 다음과 같습니다.

1. 일관된 실행 환경으로 더 쉽게 마이그레이션할 수 있습니다.
2. 프로세스를 캡슐화해 격리하므로 컨테이너끼리 서로 영향을 주지 않고 시스템 리소스를 더 효율적으로 활용할 수 있습니다.
3. 이미지로 일관된 컨테이너를 여러 개 복제할 수 있습니다.

또한 오픈소스 도서 [《Docker 입문에서 실전까지》](https://yeasy.gitbook.io/docker_practice/introduction/why) (중국어 도서)에도 Docker를 사용하는 이유가 나와 있습니다.

![](https://oss.javaguide.cn/github/javaguide/tools/docker/20210412220015698.png)

## Docker 설치

### Windows

Windows에서는 Docker Desktop 설치를 권장합니다. Docker 공식 사이트에서 설치 파일을 내려받습니다.

![Docker 설치](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-install-windows.png)

그런 다음 `Get Started`를 클릭합니다.

![Docker 설치](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-install-windows-download.png)

여기서 `Download for Windows`를 클릭하면 내려받을 수 있습니다.

현재 Docker Desktop for Windows는 WSL 2 백엔드 사용을 권장합니다. 설치 전에 시스템이 Docker Desktop의 버전 요구 사항을 충족하는지, 그리고 WSL 2가 활성화되어 있는지 확인하는 것이 좋습니다. 일부 상황에서는 Hyper-V 백엔드를 사용할 수도 있으며, 활성화 방법은 다음과 같습니다. 제어판을 열고 프로그램을 선택합니다.

![Hyper-V 활성화](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-windows-hyperv.png)

`Windows 기능 켜기/끄기`를 클릭합니다.

![Hyper-V 활성화](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-windows-hyperv-enable.png)

`Hyper-V`를 체크하고 확인을 누르면 됩니다.

![Hyper-V 활성화](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-windows-hyperv-check.png)

변경을 마친 뒤에는 컴퓨터를 재시작해야 합니다.

`Hyper-V`를 활성화했다면 Docker Desktop을 설치할 수 있습니다. 설치 프로그램을 열고 잠시 기다린 뒤 `Ok`를 클릭하면 됩니다.

![Docker 설치](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-windows-hyperv-install.png)

설치가 끝난 뒤에도 컴퓨터를 다시 재시작해야 하며, 재시작 후 다음과 같은 내용이 표시될 수 있습니다.

![Docker 설치](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-windows-hyperv-wsl2.png)

설치 중에 WSL 2를 사용하라는 안내가 나오면 일반적으로 WSL 2 백엔드를 우선 선택하는 것이 좋습니다. Windows에서 Linux 컨테이너를 실행할 때 더 흔히 쓰는 방식입니다. 환경상 반드시 Hyper-V를 써야 한다면 그때 Hyper-V 백엔드로 전환하세요.

그래픽 인터페이스 조작이므로 여기서는 Docker Desktop의 구체적인 사용법은 소개하지 않겠습니다.

### macOS

Homebrew로 바로 설치하면 됩니다.

```shell
brew install --cask docker
```

### Linux

이제 Linux에서 Docker를 설치하는 방법을 살펴보겠습니다. 배포판마다 설치 명령이 조금씩 다르므로, 운영 환경에서는 Docker 공식 문서를 우선 참고하세요. 여기서는 테스트나 개발 환경에서 빠르게 설치하는 방법으로 공식 설치 스크립트를 사용해 보겠습니다.

테스트나 개발 환경에서는 Docker 공식이 설치 절차를 단순화하기 위해 편리한 설치 스크립트를 제공합니다. 이 스크립트를 실행하면 모든 준비 작업이 자동으로 이루어지고 Docker의 안정 버전이 시스템에 설치됩니다.

```shell
curl -fsSL get.docker.com -o get-docker.sh
```

```shell
sh get-docker.sh --mirror Aliyun
```

설치가 끝나면 바로 서비스를 시작합니다.

```shell
systemctl start docker
```

부팅 시 자동 시작되도록 설정하는 것을 권장하며, 다음 명령을 실행합니다.

```shell
systemctl enable docker
```

## Docker의 주요 개념

본격적으로 Docker를 배우기 전에 Docker의 몇 가지 핵심 개념을 알아야 합니다.

### 이미지

이미지는 읽기 전용 템플릿입니다. 이미지로 Docker 컨테이너를 만들 수 있고, 하나의 이미지로 여러 컨테이너를 만들 수 있습니다.

### 컨테이너

컨테이너는 이미지로 만든 실행 인스턴스입니다. Docker는 컨테이너를 이용해 하나 또는 한 묶음의 애플리케이션을 독립적으로 실행합니다. 컨테이너는 시작, 실행, 중지, 삭제할 수 있고, 각 컨테이너는 서로 격리되어 안전이 보장되는 플랫폼입니다. 컨테이너를 간단한 Linux 환경과 그 안에서 실행되는 애플리케이션으로 볼 수 있습니다. 컨테이너의 정의는 이미지와 거의 똑같아서, 역시 레이어들을 통합해서 본 것이며 유일한 차이는 컨테이너의 가장 위 레이어가 읽기·쓰기가 가능하다는 점입니다.

### 레지스트리(저장소)

레지스트리는 이미지 파일을 모아서 저장하는 곳입니다. 저장소(repository)와 저장소 등록 서버(registry)는 구분됩니다. 레지스트리 서버에는 보통 여러 저장소가 있고, 각 저장소에는 여러 이미지가 있으며, 각 이미지에는 서로 다른 태그가 있습니다. 저장소는 공개 저장소와 프라이빗 저장소 두 가지 형태로 나뉘며, 가장 흔한 공개 저장소는 Docker Hub로, 바로 내려받을 수 있는 이미지가 많이 저장되어 있습니다.

### 정리

쉽게 말해 이미지 하나는 소프트웨어 하나를 나타내고, 어떤 이미지를 기반으로 실행하면 프로그램 인스턴스가 생성되는데 이 프로그램 인스턴스가 바로 컨테이너입니다. 그리고 저장소는 Docker의 모든 이미지를 저장하는 데 쓰입니다.

저장소는 다시 원격 저장소와 로컬 저장소로 나뉩니다. Maven과 비슷해서, 매번 원격에서 의존성을 내려받으면 효율이 크게 떨어지므로 Maven은 의존성에 처음 접근할 때 로컬 저장소에 내려받고 두 번째, 세 번째 사용할 때는 로컬 저장소의 의존성을 바로 쓰는 전략을 취합니다. Docker의 원격 저장소와 로컬 저장소의 역할도 비슷합니다.

## Docker 첫 체험

이제 Docker를 처음으로 사용해 보겠습니다. 여기서는 MySQL 이미지를 내려받는 것을 예로 듭니다.

GitHub처럼 Docker도 각종 이미지의 주소와 사용 설명을 조회할 수 있는 Docker Hub를 제공합니다. 먼저 Docker Hub에 접속합니다: [https://hub.docker.com/](https://hub.docker.com/)

![Docker Hub](https://oss.javaguide.cn/github/javaguide/tools/docker/dockerhub-com.png)

왼쪽 상단 검색창에 `mysql`을 입력하고 Enter를 누릅니다.

![Docker Hub에서 MySQL 검색](https://oss.javaguide.cn/github/javaguide/tools/docker/dockerhub-mysql.png)

MySQL 관련 이미지가 매우 많은 것을 볼 수 있습니다. 오른쪽 위에 `OFFICIAL IMAGE` 표시가 있으면 공식 이미지이므로, 첫 번째 MySQL 이미지를 클릭합니다.

![MySQL 공식 이미지](https://oss.javaguide.cn/github/javaguide/tools/docker/dockerhub-mysql-official-image.png)

오른쪽에 MySQL 이미지를 내려받는 명령으로 `docker pull mysql`이 나와 있지만, 이 명령은 기본 태그에 해당하는 버전을 가져옵니다. 실제 프로젝트에서는 환경을 통제할 수 없게 되는 것을 피하기 위해 버전 태그를 명시적으로 지정하는 것이 좋습니다.

특정 버전의 이미지를 내려받고 싶다면 아래의 `View Available Tags`를 클릭합니다.

![다른 버전의 MySQL 보기](https://oss.javaguide.cn/github/javaguide/tools/docker/dockerhub-mysql-view-available-tags.png)

여기에서 다양한 버전의 이미지를 볼 수 있고 오른쪽에 내려받는 명령이 있습니다. 예를 들어 8.4 버전의 MySQL 이미지를 내려받고 싶다면 다음을 실행합니다.

```shell
docker pull mysql:8.4
```

일부 네트워크 환경에서는 Docker Hub에서 이미지를 가져오는 것이 느리거나 실패할 수 있습니다. 하지만 인터넷에 있는 서드파티 이미지 가속 주소를 그대로 복사해서 쓰는 것은 권장하지 않습니다. 이런 서비스의 적용 범위, 동기화 정책, 가용성은 언제든 조정될 수 있기 때문입니다.

알리바바 클라우드 컨테이너 이미지 서비스 ACR을 예로 들면, 이 이미지 가속기는 2024년 7월 2일부터 공개 네트워크 접근을 지원하는 알리바바 클라우드 제품 위에서 알리바바 클라우드 사용자만 쓸 수 있고, 한정된 범위의 컨테이너 이미지만 가져올 수 있습니다. 현재 공식 문서에는 이 서비스가 최신 이미지 동기화를 중단했고, 알리바바 클라우드 머신이 아닌 곳에서 가속 주소에 접근하면 HTTP 403이 반환된다는 안내도 있습니다. 구체적인 제한은 [알리바바 클라우드 ACR 이미지 가속기 기능 조정 공지](https://help.aliyun.com/zh/acr/product-overview/product-change-acr-mirror-accelerator-function-adjustment-announcement) (중국어 문서)와 [공식 이미지 가속 문서](https://help.aliyun.com/zh/acr/user-guide/accelerate-the-pulls-of-docker-official-images) (중국어 문서)를 기준으로 하세요.

알리바바 클라우드 ECS를 사용한다면 알리바바 클라우드 콘솔이 제공하는 전용 주소와 공식 문서에 따라 설정하면 됩니다. 알리바바 클라우드가 아닌 환경에서는 위 설정을 그대로 따라 하지 마세요. 운영 환경에서는 외부 공개 이미지 서비스에 대한 강한 의존을 줄이고, 필요한 이미지를 자체 구축했거나 클라우드 업체가 제공하는 프라이빗 이미지 레지스트리에 동기화한 뒤 이미지 버전이나 다이제스트를 고정하는 것이 좋습니다.

## Docker 이미지 명령어

Docker는 이미지를 자주 다루므로 먼저 Docker의 이미지 명령어부터 알아보겠습니다.

Docker에 현재 어떤 이미지가 있는지 보려면 `docker images` 명령을 사용합니다.

```shell
[root@izrcf5u3j3q8xaz ~]# docker images
REPOSITORY    TAG       IMAGE ID       CREATED         SIZE
mysql         8.4       f07dfa83b528   11 days ago     448MB
tomcat        latest    feba8d001e3f   2 weeks ago     649MB
nginx         latest    ae2feff98a0c   2 weeks ago     133MB
hello-world   latest    bf756fb1ae65   12 months ago   13.3kB
```

`REPOSITORY`는 이미지 이름, `TAG`는 버전 표시, `IMAGE ID`는 이미지 id(고유), `CREATED`는 생성 시간입니다. 이 시간은 우리가 이미지를 Docker에 내려받은 시간이 아니라 이미지 제작자가 이미지를 만든 시간이라는 점에 주의하세요. `SIZE`는 이미지 크기입니다.

이 명령으로 특정 이미지 이름을 조회할 수도 있습니다.

```shell
docker images mysql
```

이렇게 하면 Docker에 있는 모든 MySQL 이미지가 조회됩니다.

```shell
[root@izrcf5u3j3q8xaz ~]# docker images mysql
REPOSITORY   TAG       IMAGE ID       CREATED         SIZE
mysql        8.4       0ebb5600241d   11 days ago     589MB
mysql        8.0       f07dfa83b528   11 days ago     596MB
```

이 명령에는 `-q` 옵션도 붙일 수 있습니다: `docker images -q` . `-q`는 이미지 id만 표시한다는 뜻입니다.

```shell
[root@izrcf5u3j3q8xaz ~]# docker images -q
0ebb5600241d
f07dfa83b528
feba8d001e3f
d404d78aa797
```

이미지를 내려받으려면 다음을 사용합니다.

```shell
docker pull mysql:8.4
```

`docker pull`은 고정된 명령이며 뒤에 내려받을 이미지 이름과 버전 태그를 적습니다. 버전 태그를 쓰지 않고 `docker pull mysql`을 바로 실행하면 Docker는 기본 태그에 해당하는 버전을 가져옵니다.

보통 이미지를 내려받기 전에 이미지에 어떤 버전이 있는지 검색해 봐야 특정 버전을 내려받을 수 있으며, 이때 다음 명령을 사용합니다.

```shell
docker search mysql
```

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-search-mysql-terminal.png)

다만 `docker search`는 이미지 저장소만 검색할 수 있고, 어떤 이미지의 모든 태그를 나열하지는 못합니다. MySQL이 어떤 버전을 지원하는지 보고 싶다면 Docker Hub의 Tags 페이지에서 직접 확인하는 것이 좋습니다.

```shell
docker pull mysql:8.4
```

태그가 존재하지 않으면 `docker pull` 실행 시 `manifest unknown` 같은 오류가 반환됩니다.

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-search-mysql-404-terminal.png)

이미지를 삭제하려면 다음 명령을 사용합니다.

```shell
docker image rm mysql:8.4
```

버전을 지정하지 않으면 기본적으로 삭제되는 것도 최신 버전입니다.

이미지 id를 지정해서 삭제할 수도 있습니다.

```shell
docker image rm bf756fb1ae65
```

그런데 이때 오류가 발생합니다.

```shell
[root@izrcf5u3j3q8xaz ~]# docker image rm bf756fb1ae65
Error response from daemon: conflict: unable to delete bf756fb1ae65 (must be forced) - image is being used by stopped container d5b6c177c151
```

삭제하려는 `hello-world` 이미지가 사용 중이어서 삭제할 수 없기 때문이며, 이때는 강제로 삭제해야 합니다.

```shell
docker image rm -f bf756fb1ae65
```

이 명령은 이미지와, 그 이미지로 실행한 컨테이너를 모두 삭제하므로 신중하게 사용해야 합니다.

Docker는 이미지 삭제의 간단한 형태도 제공합니다: `docker rmi 이미지이름:버전표시` .

이제 `rmi`와 `-q`를 이용해 몇 가지 조합 작업을 할 수 있습니다. 예를 들어 모든 MySQL 이미지를 삭제하고 싶다면 MySQL 이미지의 ID를 조회한 다음 그 ID들로 `docker rmi`를 하나씩 실행해 삭제해야 합니다. 다음과 같이 할 수도 있습니다.

```shell
docker rmi -f $(docker images mysql -q)
```

먼저 `docker images mysql -q`로 MySQL의 모든 이미지 ID를 조회하고(`-q`는 ID만 조회한다는 뜻입니다), 이 ID들을 `docker rmi -f` 명령의 인자로 넘기면 모든 MySQL 이미지가 삭제됩니다.

## Docker 컨테이너 명령어

이미지 관련 명령어를 익혔으니 이제 컨테이너 명령어를 알아보겠습니다. 컨테이너는 이미지를 기반으로 합니다.

이미지로 컨테이너를 실행하려면 다음을 사용합니다.

```shell
docker run tomcat:8.0-jre8
```

물론 실행하려면 그 이미지가 있어야 하므로 먼저 이미지를 내려받습니다.

```shell
docker pull tomcat:8.0-jre8
```

내려받기가 끝나면 실행할 수 있고, 실행한 뒤에는 현재 실행 중인 컨테이너를 `docker ps`로 확인합니다.

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-ps-terminal.png)

`CONTAINER_ID`는 컨테이너 id, `IMAGE`는 이미지 이름, `COMMAND`는 컨테이너 안에서 실행되는 명령, `CREATED`는 컨테이너 생성 시간, `STATUS`는 컨테이너 상태, `PORTS`는 컨테이너 안의 서비스가 리슨하는 포트, `NAMES`는 컨테이너 이름입니다.

이 방식으로 실행한 tomcat은 외부에서 직접 접근할 수 없습니다. 컨테이너는 격리되어 있기 때문입니다. 8080 포트로 컨테이너 안의 tomcat에 직접 접근하려면 호스트 포트와 컨테이너 내부 포트를 매핑해야 합니다.

```shell
docker run -p 8080:8080 tomcat:8.0-jre8
```

두 포트(`8080:8080`)의 역할을 설명하면, 첫 번째 8080은 호스트 포트이고 두 번째 8080은 컨테이너 내부 포트입니다. 외부에서 8080 포트에 접근하면 매핑을 통해 컨테이너 내부의 8080 포트에 접근하게 됩니다.

이제 외부에서 Tomcat에 접근할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-run-tomact-8080.png)

다음과 같이 매핑하면

```shell
docker run -p 8088:8080 tomcat:8.0-jre8
```

외부에서는 8088 포트로 접근해야 tomcat에 접근할 수 있습니다. 실행하는 컨테이너는 매번 서로 독립적이므로 tomcat 컨테이너를 여러 개 동시에 실행해도 포트 충돌이 발생하지 않는다는 점에 유의하세요.

컨테이너는 백그라운드로 실행할 수도 있어서 터미널을 점유하지 않습니다.

```shell
docker run -d -p 8080:8080 tomcat:8.0-jre8
```

컨테이너를 시작하면 기본적으로 이름이 하나 부여되는데, 이 이름은 사실 직접 설정할 수 있으며 다음 명령을 사용합니다.

```shell
docker run -d -p 8080:8080 --name tomcat01 tomcat:8.0-jre8
```

이때 컨테이너 이름은 tomcat01이 됩니다. 컨테이너 이름은 반드시 고유해야 합니다.

`docker ps`의 몇 가지 옵션도 더 살펴보겠습니다. 먼저 `-a`입니다.

```shell
docker ps -a
```

이 옵션은 실행 중인 컨테이너와 실행 중이 아닌 컨테이너를 모두 나열합니다.

`-q` 옵션은 실행 중인 컨테이너의 id만 조회합니다: `docker ps -q` .

```shell
[root@izrcf5u3j3q8xaz ~]# docker ps -q
f3aac8ee94a3
074bf575249b
1d557472a708
4421848ba294
```

조합해서 사용하면 실행 중인 것과 아닌 것을 포함한 모든 컨테이너 id를 조회합니다: `docker ps -qa` .

```shell
[root@izrcf5u3j3q8xaz ~]# docker ps -aq
f3aac8ee94a3
7f7b0e80c841
074bf575249b
a1e830bddc4c
1d557472a708
4421848ba294
b0440c0a219a
c2f5d78c5d1a
5831d1bab2a6
d5b6c177c151
```

다음은 컨테이너의 중지와 재시작 명령인데, 매우 간단하므로 자세히 소개하지 않겠습니다.

```shell
docker start c2f5d78c5d1a
```

이 명령으로 중지된 컨테이너를 다시 실행할 수 있으며, 컨테이너 id나 컨테이너 이름으로 시작할 수 있습니다.

```shell
docker restart c2f5d78c5d1a
```

이 명령은 지정한 컨테이너를 재시작합니다.

```shell
docker stop c2f5d78c5d1a
```

이 명령은 지정한 컨테이너를 중지합니다.

```shell
docker kill c2f5d78c5d1a
```

이 명령은 지정한 컨테이너를 즉시 강제 종료(kill)합니다.

위 명령들은 모두 컨테이너 id와 컨테이너 이름 두 방식 모두 사용할 수 있습니다.

---

컨테이너가 중지되면 더 이상 실행되지는 않지만 여전히 존재합니다. 삭제하고 싶다면 다음 명령을 사용합니다.

```shell
docker rm d5b6c177c151
```

컨테이너 id는 전부 쓸 필요 없이 고유하게 식별되기만 하면 된다는 점에 유의하세요.

실행 중인 컨테이너를 삭제하려면 `-f` 옵션을 추가해 강제로 삭제해야 합니다.

```shell
docker rm -f d5b6c177c151
```

모든 컨테이너를 삭제하고 싶다면 다음과 같은 조합 명령을 사용할 수 있습니다.

```shell
docker rm -f $(docker ps -qa)
```

먼저 `docker ps -qa`로 모든 컨테이너의 id를 조회한 다음 `docker rm -f`로 삭제합니다.

---

컨테이너를 백그라운드로 실행하면 컨테이너의 실행 상태를 알 수 없습니다. 이때 컨테이너의 실행 로그를 보려면 다음 명령을 사용합니다.

```shell
docker logs 289cc00dc5ed
```

이 방식으로 표시되는 로그는 실시간이 아니며, 실시간으로 보려면 `-f` 옵션을 사용해야 합니다.

```shell
docker logs -f 289cc00dc5ed
```

`-t` 옵션을 쓰면 로그의 타임스탬프도 표시할 수 있으며, 보통 `-f` 옵션과 함께 사용합니다.

```shell
docker logs -ft 289cc00dc5ed
```

---

컨테이너 안에서 어떤 프로세스가 실행 중인지 보려면 다음 명령을 사용할 수 있습니다.

```shell
docker top 289cc00dc5ed
```

컨테이너와 상호작용하고 싶다면 다음 명령을 사용합니다.

```shell
docker exec -it 289cc00dc5ed bash
```

이렇게 하면 터미널이 컨테이너 내부로 들어가며, 실행하는 명령은 모두 컨테이너 안에서 적용됩니다. 컨테이너 안에서는 ls, cd 같은 비교적 간단한 명령만 실행할 수 있습니다. 컨테이너 터미널에서 나와 다시 CentOS로 돌아오려면 `exit`를 실행하면 됩니다.

이제 컨테이너 터미널에 들어가 관련 작업을 할 수 있게 되었는데, tomcat 컨테이너에 프로젝트를 배포하려면 어떻게 해야 할까요?

```shell
docker cp ./test.html 289cc00dc5ed:/usr/local/tomcat/webapps
```

`docker cp` 명령으로 CentOS의 파일을 컨테이너로 복사할 수 있습니다. `./test.html`은 CentOS 안의 리소스 경로, `289cc00dc5ed`는 컨테이너 id, `/usr/local/tomcat/webapps`는 컨테이너 안의 리소스 경로이며, 이렇게 하면 `test.html` 파일이 해당 경로로 복사됩니다.

```shell
[root@izrcf5u3j3q8xaz ~]# docker exec -it 289cc00dc5ed bash
root@289cc00dc5ed:/usr/local/tomcat# cd webapps
root@289cc00dc5ed:/usr/local/tomcat/webapps# ls
test.html
root@289cc00dc5ed:/usr/local/tomcat/webapps#
```

컨테이너 안의 파일을 CentOS로 복사하고 싶다면 순서를 반대로 쓰면 됩니다.

```shell
docker cp 289cc00dc5ed:/usr/local/tomcat/webapps/test.html ./
```

따라서 프로젝트를 배포하려면 먼저 프로젝트를 CentOS에 업로드하고, CentOS에서 컨테이너 안으로 복사한 뒤 컨테이너를 시작하면 됩니다.

---

Docker로 소프트웨어 환경을 시작하는 것은 매우 간단하지만, 컨테이너 내부의 구체적인 세부 사항(리슨 중인 포트, 바인딩된 ip 주소 등)을 알 수 없다는 문제도 있습니다. 다행히 Docker가 이런 부분도 준비해 두었으며, 다음 명령만 사용하면 됩니다.

```shell
docker inspect 923c969b0d91
```

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-inspect-terminal.png)

## Docker 볼륨

컨테이너 관련 명령어를 배웠으니 이제 Docker의 볼륨(data volume)을 알아보겠습니다. 볼륨은 호스트와 컨테이너 사이의 파일 공유를 가능하게 하며, 장점은 호스트의 파일을 수정하면 컨테이너에 바로 영향을 주므로 호스트의 파일을 다시 컨테이너로 복사할 필요가 없다는 것입니다.

호스트의 `/opt/apps` 디렉터리와 컨테이너의 `webapps` 디렉터리를 하나의 볼륨으로 만들고 싶다면 다음과 같이 명령을 작성합니다.

```shell
docker run -d -p 8080:8080 --name tomcat01 -v /opt/apps:/usr/local/tomcat/webapps tomcat:8.0-jre8
```

그런데 이때 tomcat에 접근해 보면 접근할 수 없습니다.

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-data-volume-webapp-8080.png)

이는 볼륨 설정이 성공했다는 뜻입니다. Docker가 컨테이너 안의 `webapps` 디렉터리와 `/opt/apps` 디렉터리를 동기화하는데, 지금 `/opt/apps` 디렉터리가 비어 있어서 `webapps` 디렉터리도 빈 디렉터리가 되었고, 그래서 접근할 수 없는 것입니다.

이제 `/opt/apps` 디렉터리에 파일을 추가하기만 하면 `webapps` 디렉터리에도 같은 파일이 생겨 파일 공유가 이루어집니다. 테스트해 보겠습니다.

```shell
[root@centos-7 opt]# cd apps/
[root@centos-7 apps]# vim test.html
[root@centos-7 apps]# ls
test.html
[root@centos-7 apps]# cat test.html
<h1>This is a test html!</h1>
```

`/opt/apps` 디렉터리에 `test.html` 파일을 만들었는데, 컨테이너 안의 `webapps` 디렉터리에도 이 파일이 있을까요? 컨테이너 터미널로 들어가 봅니다.

```shell
[root@centos-7 apps]# docker exec -it tomcat01 bash
root@115155c08687:/usr/local/tomcat# cd webapps/
root@115155c08687:/usr/local/tomcat/webapps# ls
test.html
```

컨테이너 안에 실제로 그 파일이 있습니다. 그럼 간단한 Web 애플리케이션을 작성해 보겠습니다.

```java
public class HelloServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.getWriter().println("Hello World!");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        doGet(req,resp);
    }
}
```

매우 간단한 Servlet이며, 이를 패키징해 `/opt/apps`에 업로드하면 컨테이너 안에도 반드시 그 파일이 동기화됩니다. 이제 접근해 보겠습니다.

![](https://oss.javaguide.cn/github/javaguide/tools/docker/docker-data-volume-webapp-8080-hello-world.png)

이 방식은 호스트 디렉터리를 직접 지정하기 때문에 보통 바인드 마운트(bind mount)라고 합니다. Docker는 더 흔히 쓰이는 또 다른 볼륨 방식인 네임드 볼륨(named volume)도 제공합니다.

```shell
docker run -d -p 8080:8080 --name tomcat01 -v aa:/usr/local/tomcat/webapps tomcat:8.0-jre8
```

이때의 `aa`는 호스트 디렉터리가 아니라 볼륨 이름입니다. Docker가 `aa`라는 이름의 볼륨을 자동으로 만들고, 컨테이너 안의 `webapps` 디렉터리에 이미 있던 내용을 볼륨으로 복사합니다. 기본적으로 Docker가 관리하는 볼륨은 `/var/lib/docker/volumes` 디렉터리 아래에 있습니다.

```shell
[root@centos-7 volumes]# pwd
/var/lib/docker/volumes
[root@centos-7 volumes]# cd aa/
[root@centos-7 aa]# ls
_data
[root@centos-7 aa]# cd _data/
[root@centos-7 _data]# ls
docs  examples  host-manager  manager  ROOT
```

이제 이 디렉터리의 내용을 수정하기만 하면 컨테이너에 영향을 줄 수 있습니다. 다만 실제 프로젝트에서는 `/var/lib/docker/volumes` 아래의 파일을 직접 수정하는 것을 권장하지 않으며, 컨테이너나 애플리케이션 또는 명시적인 바인드 마운트 디렉터리를 통해 데이터를 관리하는 것이 좋습니다.

---

마지막으로 컨테이너와 이미지 관련 명령어를 몇 가지 더 소개합니다.

```shell
docker commit -m "설명 정보" -a "이미지 작성자" tomcat01 my_tomcat:1.0
```

이 명령은 컨테이너를 하나의 이미지로 패키징할 수 있으며, 이때 이미지를 조회하면 다음과 같습니다.

```shell
[root@centos-7 _data]# docker images
REPOSITORY          TAG                 IMAGE ID            CREATED             SIZE
my_tomcat           1.0                 79ab047fade5        2 seconds ago       463MB
tomcat              8                   a041be4a5ba5        2 weeks ago         533MB
mysql               8.4                 db2b37ec6181        2 months ago        589MB
```

이미지를 백업하고 싶다면 다음 명령을 사용할 수 있습니다.

```shell
docker save my_tomcat:1.0 -o my-tomcat-1.0.tar
```

```shell
[root@centos-7 ~]# docker save my_tomcat:1.0 -o my-tomcat-1.0.tar
[root@centos-7 ~]# ls
anaconda-ks.cfg  initial-setup-ks.cfg  공개  비디오  문서  음악
get-docker.sh    my-tomcat-1.0.tar     템플릿  사진  다운로드  바탕화면
```

`.tar` 형식의 이미지가 있다면 이를 Docker에 어떻게 불러올까요? 다음 명령을 실행합니다.

```shell
docker load -i my-tomcat-1.0.tar
```

```shell
root@centos-7 ~]# docker load -i my-tomcat-1.0.tar
b28ef0b6fef8: Loading layer [==================================================>]  105.5MB/105.5MB
0b703c74a09c: Loading layer [==================================================>]  23.99MB/23.99MB
......
Loaded image: my_tomcat:1.0
[root@centos-7 ~]# docker images
REPOSITORY          TAG                 IMAGE ID            CREATED             SIZE
my_tomcat           1.0                 79ab047fade5        7 minutes ago       463MB
```

## 자주 쓰는 문제 해결 명령어

Docker에 익숙해진 뒤 실제로 자주 쓰게 되는 것은 문제 해결 명령어입니다. 다음 명령어들은 익혀 두는 것을 권장합니다.

```shell
# 컨테이너 시작 인자, 네트워크, 마운트 디렉터리, 환경 변수 확인
docker inspect tomcat01

# 최근 컨테이너 로그 확인
docker logs --tail=100 tomcat01

# 컨테이너 로그를 계속 확인
docker logs -f tomcat01

# 컨테이너 리소스 사용량 확인
docker stats

# Docker가 사용하는 디스크 공간 확인
docker system df
```

리소스를 정리할 때는 특히 `-f`가 붙은 명령을 조심해야 합니다. `docker system prune`은 사용하지 않는 컨테이너, 네트워크, 이미지, 빌드 캐시를 삭제하며, `--volumes`를 추가하면 사용하지 않는 볼륨까지 정리하므로 데이터베이스나 로컬 테스트 데이터가 삭제될 수 있습니다.
