---
title: "ZooKeeper 실전 튜토리얼: Docker 배포, zkCli 명령어, Four Letter Words 명령어와 Curator 클라이언트"
category: 분산
description: ZooKeeper 실전 튜토리얼. Docker 설치 및 배포, zkCli 주요 명령어, Four Letter Words 명령어, Curator Java 클라이언트의 CRUD 작업, 그리고 ZooKeeper 기반 분산 락 예제를 다룹니다.
tag:
  - ZooKeeper
head:
  - - meta
    - name: keywords
      content: ZooKeeper,ZooKeeper 실전,ZooKeeper 설치,zkCli,Curator,Four Letter Words,Docker 배포,분산 락,ZooKeeper 튜토리얼
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/distributed-system/distributed-process-coordination/zookeeper/zookeeper-in-action.md

이 글에서는 ZooKeeper의 주요 명령어 사용법과 ZooKeeper Java 클라이언트인 Curator의 기본 사용법을 간단히 시연합니다. 소개하는 내용은 모두 가장 기본적인 작업으로, 일상 업무의 기본적인 필요를 충족할 수 있습니다.

이 글은 실습에 치중하며, ZooKeeper가 왜 코디네이션을 할 수 있는지는 설명하지 않습니다. 먼저 [ZooKeeper 입문 가이드](distributed-system--distributed-process-coordination--zookeeper--zookeeper-intro.md)로 ZNode, Watcher, Session을 이해한 다음, [ZooKeeper 심화 상세 설명](distributed-system--distributed-process-coordination--zookeeper--zookeeper-plus.md)이나 [ZAB 프로토콜 상세 설명](distributed-system--protocol--zab.md)으로 프로토콜과 클러스터 메커니즘을 보충하시길 권장합니다.

글에서 개선하거나 보완해야 할 부분이 있다면 댓글로 알려 주세요. 함께 성장합시다!

## ZooKeeper 설치

### Docker로 ZooKeeper 설치하기

**a. Docker로 ZooKeeper 다운로드**

```shell
docker pull zookeeper:3.5.8
```

**b. ZooKeeper 실행**

```shell
docker run -d --name zookeeper -p 2181:2181 zookeeper:3.5.8
```

### ZooKeeper 서비스에 연결하기

**a. ZooKeeper 컨테이너에 접속**

먼저 `docker ps`로 ZooKeeper의 ContainerID를 확인한 다음, `docker exec -it ContainerID /bin/bash` 명령으로 컨테이너에 접속합니다.

**b. 먼저 bin 디렉터리로 이동한 뒤 `./zkCli.sh -server 127.0.0.1:2181` 명령으로 ZooKeeper 서비스에 연결합니다**

```bash
root@eaf70fc620cb:/apache-zookeeper-3.5.8-bin# cd bin
```

콘솔에 다음과 같은 정보가 성공적으로 출력되면 ZooKeeper 서비스에 연결된 것입니다.

![ZooKeeper 서비스에 연결](https://oss.javaguide.cn/github/javaguide/distributed-system/zookeeper/connect-zooKeeper-service.png)

## ZooKeeper 주요 명령어 시연

### 주요 명령어 보기 (help 명령어)

`help` 명령어로 ZooKeeper의 주요 명령어를 확인합니다.

### 노드 생성 (create 명령어)

`create` 명령어로 루트 디렉터리에 node1 노드를 만들고, 여기에 연결된 문자열은 "node1"입니다.

```shell
[zk: 127.0.0.1:2181(CONNECTED) 34] create /node1 “node1”
```

`create` 명령어로 node1 아래에 node1.1 노드를 만들고, 여기에 연결된 내용은 숫자 123입니다.

```shell
[zk: 127.0.0.1:2181(CONNECTED) 1] create /node1/node1.1 123
Created /node1/node1.1
```

### 노드 데이터 내용 수정 (set 명령어)

```shell
[zk: 127.0.0.1:2181(CONNECTED) 11] set /node1 "set node1"
```

### 노드 데이터 조회 (get 명령어)

`get` 명령어로 지정한 노드의 데이터 내용과 노드 상태를 가져올 수 있습니다. `set` 명령어로 노드 데이터 내용이 "set node1"으로 바뀐 것을 확인할 수 있습니다.

```shell
[zk: zookeeper(CONNECTED) 12] get -s /node1
set node1
cZxid = 0x47
ctime = Sun Jan 20 10:22:59 CST 2019
mZxid = 0x4b
mtime = Sun Jan 20 10:41:10 CST 2019
pZxid = 0x4a
cversion = 1
dataVersion = 1
aclVersion = 0
ephemeralOwner = 0x0
dataLength = 9
numChildren = 1

```

### 특정 경로 아래의 자식 노드 조회 (ls 명령어)

`ls` 명령어로 루트 디렉터리 아래의 노드를 조회합니다.

```shell
[zk: 127.0.0.1:2181(CONNECTED) 37] ls /
[dubbo, ZooKeeper, node1]
```

`ls` 명령어로 node1 디렉터리 아래의 노드를 조회합니다.

```shell
[zk: 127.0.0.1:2181(CONNECTED) 5] ls /node1
[node1.1]
```

ZooKeeper의 ls 명령어는 리눅스 명령어 ls와 비슷하며, 이 명령어는 절대 경로 path 아래의 모든 자식 노드 정보를 나열합니다(1단계만 나열하고 재귀적으로 내려가지는 않습니다).

### 노드 상태 조회 (stat 명령어)

`stat` 명령어로 노드 상태를 조회합니다.

```shell
[zk: 127.0.0.1:2181(CONNECTED) 10] stat /node1
cZxid = 0x47
ctime = Sun Jan 20 10:22:59 CST 2019
mZxid = 0x47
mtime = Sun Jan 20 10:22:59 CST 2019
pZxid = 0x4a
cversion = 1
dataVersion = 0
aclVersion = 0
ephemeralOwner = 0x0
dataLength = 11
numChildren = 1
```

위에 표시된 cversion, aclVersion, numChildren 등의 정보는 앞서 "[ZooKeeper 관련 개념 정리(입문) (중국어 글)](https://javaguide.cn/distributed-system/distributed-process-coordination/zookeeper/zookeeper-intro.html)" 글에서 이미 소개했습니다.

### 노드 정보와 상태 조회 (ls2 명령어)

`ls2` 명령어는 `ls` 명령어와 `stat` 명령어를 합친 것에 가깝습니다. `ls2` 명령어가 반환하는 정보는 두 부분으로 구성됩니다.

1. 자식 노드 목록
2. 현재 노드의 stat 정보

```shell
[zk: 127.0.0.1:2181(CONNECTED) 7] ls2 /node1
[node1.1]
cZxid = 0x47
ctime = Sun Jan 20 10:22:59 CST 2019
mZxid = 0x47
mtime = Sun Jan 20 10:22:59 CST 2019
pZxid = 0x4a
cversion = 1
dataVersion = 0
aclVersion = 0
ephemeralOwner = 0x0
dataLength = 11
numChildren = 1

```

### 노드 삭제 (delete 명령어)

이 명령어는 간단하지만, 어떤 노드를 삭제하려면 그 노드에 자식 노드가 없어야 한다는 점에 유의해야 합니다.

```shell
[zk: 127.0.0.1:2181(CONNECTED) 3] delete /node1/node1.1
```

뒤에서는 Java 클라이언트 API 사용법과, 오픈소스 ZooKeeper 클라이언트인 ZkClient 및 Curator의 사용법을 소개합니다.

## ZooKeeper Java 클라이언트 Curator 간단 사용법

Curator는 Netflix에서 오픈소스로 공개한 ZooKeeper Java 클라이언트 프레임워크입니다. ZooKeeper에 기본 포함된 클라이언트 zookeeper에 비해 Curator는 캡슐화가 더 잘 되어 있어 다양한 API를 비교적 편리하게 사용할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/distributed-system/zookeeper/curator.png)

이제 Curator 사용법을 간단히 시연해 보겠습니다!

Curator 4.0 이상 버전은 ZooKeeper 3.5.x를 비교적 잘 지원합니다. 시작하기 전에 아래 의존성을 프로젝트에 추가하세요.

```xml
<dependency>
    <groupId>org.apache.curator</groupId>
    <artifactId>curator-framework</artifactId>
    <version>4.2.0</version>
</dependency>
<dependency>
    <groupId>org.apache.curator</groupId>
    <artifactId>curator-recipes</artifactId>
    <version>4.2.0</version>
</dependency>
```

### ZooKeeper 클라이언트 연결

`CuratorFrameworkFactory`로 `CuratorFramework` 객체를 생성한 다음 `CuratorFramework` 객체의 `start()` 메서드를 호출하면 됩니다!

```java
private static final int BASE_SLEEP_TIME = 1000;
private static final int MAX_RETRIES = 3;

// Retry strategy. Retry 3 times, and will increase the sleep time between retries.
RetryPolicy retryPolicy = new ExponentialBackoffRetry(BASE_SLEEP_TIME, MAX_RETRIES);
CuratorFramework zkClient = CuratorFrameworkFactory.builder()
    // the server to connect to (can be a server list)
    .connectString("127.0.0.1:2181")
    .retryPolicy(retryPolicy)
    .build();
zkClient.start();
```

기본 파라미터에 대한 설명입니다.

- `baseSleepTimeMs`: 재시도 사이에 대기하는 초기 시간
- `maxRetries`: 최대 재시도 횟수
- `connectString`: 연결할 서버 목록
- `retryPolicy`: 재시도 정책

### 데이터 노드의 생성, 삭제, 수정, 조회

#### 노드 생성

[ZooKeeper 주요 개념 해설](distributed-system--distributed-process-coordination--zookeeper--zookeeper-intro.md)에서 소개했듯이, 보통 znode를 크게 4가지로 분류합니다.

- **영구(PERSISTENT) 노드**: 한 번 생성되면 ZooKeeper 클러스터가 다운되어도 삭제하기 전까지 계속 존재합니다.
- **임시(EPHEMERAL) 노드**: 임시 노드의 수명은 **클라이언트 세션(session)** 에 묶여 있어, **세션이 사라지면 노드도 사라집니다**. 또한 임시 노드는 **리프 노드만 될 수 있으며** 자식 노드를 만들 수 없습니다.
- **영구 순차(PERSISTENT_SEQUENTIAL) 노드**: 영구(PERSISTENT) 노드의 특성에 더해, 자식 노드의 이름에 순서가 부여됩니다. 예를 들어 `/node1/app0000000001`, `/node1/app0000000002` 같은 식입니다.
- **임시 순차(EPHEMERAL_SEQUENTIAL) 노드**: 임시(EPHEMERAL) 노드의 특성에 더해, 자식 노드의 이름에 순서가 부여됩니다.

ZooKeeper를 사용하다 보면 `CreateMode` 클래스에 실제로는 7가지 znode 유형이 있다는 것을 알게 되지만, 가장 많이 쓰이는 것은 위에서 소개한 4가지입니다.

**a. 영구 노드 생성**

아래 두 가지 방법으로 영구 노드를 생성할 수 있습니다.

```java
//주의: 아래 코드는 오류가 발생합니다. 구체적인 이유는 아래에서 설명합니다
zkClient.create().forPath("/node1/00001");
zkClient.create().withMode(CreateMode.PERSISTENT).forPath("/node1/00002");
```

하지만 위 코드를 실행하면 오류가 발생합니다. 부모 노드 `node1`이 아직 생성되지 않았기 때문입니다.

먼저 부모 노드 `node1`을 생성한 뒤 위 코드를 실행하면 오류가 나지 않습니다.

```java
zkClient.create().forPath("/node1");
```

더 권장하는 방법은 아래 코드를 사용하는 것입니다. **`creatingParentsIfNeeded()`는 부모 노드가 없을 때 자동으로 부모 노드를 생성해 주므로 매우 유용합니다.**

```java
zkClient.create().creatingParentsIfNeeded().withMode(CreateMode.PERSISTENT).forPath("/node1/00001");
```

**b. 임시 노드 생성**

```java
zkClient.create().creatingParentsIfNeeded().withMode(CreateMode.EPHEMERAL).forPath("/node1/00001");
```

**c. 노드를 생성하면서 데이터 내용 지정**

```java
zkClient.create().creatingParentsIfNeeded().withMode(CreateMode.EPHEMERAL).forPath("/node1/00001","java".getBytes());
zkClient.getData().forPath("/node1/00001");//노드의 데이터 내용을 가져옵니다. 가져오는 값은 byte 배열입니다
```

**d. 노드가 정상적으로 생성되었는지 확인**

```java
zkClient.checkExists().forPath("/node1/00001");//null이 아니면 노드가 정상적으로 생성된 것입니다
```

#### 노드 삭제

**a. 자식 노드 하나 삭제**

```java
zkClient.delete().forPath("/node1/00001");
```

**b. 노드 하나와 그 아래의 모든 자식 노드 삭제**

```java
zkClient.delete().deletingChildrenIfNeeded().forPath("/node1");
```

#### 노드 데이터 내용 조회/수정

```java
zkClient.create().creatingParentsIfNeeded().withMode(CreateMode.EPHEMERAL).forPath("/node1/00001","java".getBytes());
zkClient.getData().forPath("/node1/00001");//노드의 데이터 내용을 가져옵니다
zkClient.setData().forPath("/node1/00001","c++".getBytes());//노드 데이터 내용을 수정합니다
```

#### 특정 노드의 모든 자식 노드 경로 조회

```java
List<String> childrenPaths = zkClient.getChildren().forPath("/node1");
```
