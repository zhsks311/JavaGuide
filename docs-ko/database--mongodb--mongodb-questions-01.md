---
title: MongoDB 면접 질문 총정리(상)
description: MongoDB 면접 질문 총정리 상편. MongoDB 기본 개념, 저장 구조, 데이터 타입, 레플리카 셋 고가용성, 샤딩 클러스터 수평 확장 등 핵심 지식을 자세히 설명하여 백엔드 면접 준비를 돕습니다.
category: 데이터베이스
tag:
  - NoSQL
  - MongoDB
head:
  - - meta
    - name: keywords
      content: MongoDB 면접 질문,문서 데이터베이스,BSON,레플리카 셋,샤딩 클러스터,MongoDB 인덱스,WiredTiger,집계 파이프라인
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mongodb/mongodb-questions-01.md

> 일부 내용은 MongoDB 공식 문서의 설명을 참고했음을 밝혀 둡니다.

## MongoDB 기초

### MongoDB란 무엇인가요?

MongoDB는 **분산 파일 저장**에 기반한 오픈소스 NoSQL 데이터베이스 시스템으로, **C++** 로 작성되었습니다. MongoDB는 **문서 지향** 저장 방식을 제공해서 비교적 단순하고 쉽게 다룰 수 있으며, "**스키마 없는**" 데이터 모델링을 지원하고 비교적 복잡한 데이터 타입도 저장할 수 있는 매우 인기 있는 **문서형 데이터베이스**입니다.

고부하 상황에서 MongoDB는 수평 확장과 고가용성을 기본적으로 지원하므로, 더 많은 노드/인스턴스를 편리하게 추가해서 서비스 성능과 가용성을 보장할 수 있습니다. 많은 시나리오에서 MongoDB는 전통적인 관계형 데이터베이스나 키/값 저장 방식을 대체할 수 있으며, Web 애플리케이션에 확장 가능한 고가용성·고성능 데이터 저장 솔루션을 제공하는 것을 목표로 합니다.

### MongoDB의 저장 구조는 무엇인가요?

MongoDB의 저장 구조는 전통적인 관계형 데이터베이스와 다르며, 주로 다음 세 가지 단위로 구성됩니다.

- **문서(Document)**: MongoDB의 가장 기본적인 단위로, BSON 키-값 쌍(key-value)으로 구성되며 관계형 데이터베이스의 행(Row)과 비슷합니다.
- **컬렉션(Collection)**: 하나의 컬렉션은 여러 문서를 포함할 수 있으며 관계형 데이터베이스의 테이블(Table)과 비슷합니다.
- **데이터베이스(Database)**: 하나의 데이터베이스에는 여러 컬렉션이 포함될 수 있고, MongoDB에서 여러 데이터베이스를 만들 수 있으며 관계형 데이터베이스의 데이터베이스(Database)와 비슷합니다.

즉 MongoDB는 데이터 레코드를 문서(더 구체적으로는 [BSON 문서](https://www.mongodb.com/docs/manual/core/document/#std-label-bson-document-format))로 저장하고, 이 문서들은 컬렉션 안에 모이며, 데이터베이스는 하나 이상의 문서 컬렉션을 저장합니다.

**SQL과 MongoDB의 주요 용어 비교**:

| SQL                      | MongoDB                         |
| ------------------------ | ------------------------------- |
| 테이블(Table)            | 컬렉션(Collection)              |
| 행(Row)                  | 문서(Document)                  |
| 열(Col)                  | 필드(Field)                     |
| 기본키(Primary Key)      | 객체 ID(Objectid)               |
| 인덱스(Index)            | 인덱스(Index)                   |
| 중첩 테이블(Embedded Table) | 내장 문서(Embedded Document) |
| 배열(Array)              | 배열(Array)                     |

#### 문서

MongoDB의 레코드는 BSON 문서이며, 키-값 쌍으로 이루어진 데이터 구조로 JSON 객체와 비슷하고 MongoDB의 기본 데이터 단위입니다. 필드의 값에는 다른 문서, 배열, 문서의 배열이 포함될 수 있습니다.

![MongoDB 문서](https://oss.javaguide.cn/github/javaguide/database/mongodb/crud-annotated-document..png)

문서의 키는 문자열입니다. 몇 가지 예외를 제외하면 키에는 임의의 UTF-8 문자를 사용할 수 있습니다.

- 키에는 `\0`(널 문자)을 포함할 수 없습니다. 이 문자는 키의 끝을 나타내는 데 쓰입니다.
- `.`와 `$`는 특별한 의미가 있어서 특정한 환경에서만 사용할 수 있습니다.
- 밑줄 `_`로 시작하는 키는 예약되어 있습니다(엄격한 요구 사항은 아닙니다).

**BSON [bee·sahn]** 은 Binary [JSON](http://json.org/)의 약칭으로 JSON 문서의 바이너리 표현입니다. 문서와 배열을 다른 문서와 배열 안에 내장하는 것을 지원하며, JSON 사양에 속하지 않는 데이터 타입을 표현할 수 있게 해 주는 확장도 포함합니다. BSON 사양에 대한 내용은 [bsonspec.org](http://bsonspec.org/)를 참고하고, [BSON 타입](https://www.mongodb.com/docs/manual/reference/bson-types/)도 함께 보세요.

위키백과의 BJSON 소개에 따르면 BJSON은 JSON보다 순회 속도가 빠르며, 이것이 MongoDB가 BSON을 선택한 주된 이유이지만 BJSON은 더 많은 저장 공간이 필요합니다.

> JSON과 비교하면 BSON은 저장과 스캔 효율을 높이는 데 초점을 맞춥니다. BSON 문서의 큰 요소는 스캔하기 쉽도록 길이 필드를 접두사로 가집니다. 경우에 따라서는 길이 접두사와 명시적인 배열 인덱스 때문에 BSON이 JSON보다 더 많은 공간을 사용하기도 합니다.

![BSON 공식 사이트 첫 페이지](https://oss.javaguide.cn/github/javaguide/database/mongodb/bsonspec.org.png)

#### 컬렉션

MongoDB 컬렉션은 데이터베이스 안에 존재하며 **고정된 구조가 없습니다.** 즉 **스키마가 없으므로** 컬렉션에 서로 다른 형식과 타입의 데이터를 삽입할 수 있습니다. 다만 일반적으로 컬렉션에 삽입되는 데이터는 어느 정도 연관성이 있습니다.

![MongoDB 컬렉션](https://oss.javaguide.cn/github/javaguide/database/mongodb/crud-annotated-collection.png)

컬렉션은 미리 생성할 필요가 없으며, 첫 번째 문서를 삽입하거나 첫 번째 인덱스를 생성할 때 해당 컬렉션이 존재하지 않으면 새 컬렉션이 생성됩니다.

컬렉션 이름은 다음 조건을 만족하는 임의의 UTF-8 문자열이면 됩니다.

- 컬렉션 이름은 빈 문자열 `""`일 수 없습니다.
- 컬렉션 이름에는 `\0`(널 문자)을 포함할 수 없습니다. 이 문자는 컬렉션 이름의 끝을 나타냅니다.
- 컬렉션 이름은 "system."으로 시작할 수 없습니다. 시스템 컬렉션을 위해 예약된 접두사입니다. 예를 들어 `system.users` 컬렉션은 데이터베이스의 사용자 정보를 저장하고, `system.namespaces` 컬렉션은 모든 데이터베이스 컬렉션의 정보를 저장합니다.
- 컬렉션 이름은 밑줄이나 알파벳 문자로 시작해야 하며 `$`를 포함할 수 없습니다.

#### 데이터베이스

데이터베이스는 모든 컬렉션을 저장하고, 컬렉션은 다시 모든 문서를 저장합니다. 하나의 MongoDB에서 여러 데이터베이스를 만들 수 있으며, 각 데이터베이스는 자신만의 컬렉션과 권한을 가집니다.

MongoDB는 몇 가지 특수한 데이터베이스를 예약해 두고 있습니다.

- **admin**: admin 데이터베이스는 주로 root 사용자와 역할을 저장합니다. 예를 들어 system.users 테이블은 사용자를, system.roles 테이블은 역할을 저장합니다. 일반적으로 사용자가 이 데이터베이스를 직접 조작하는 것은 권장하지 않습니다. 사용자를 이 데이터베이스에 추가하고 admin 데이터베이스에서 dbAdminAnyDatabase라는 역할 권한을 부여하면, 그 사용자는 모든 데이터베이스의 권한을 자동으로 상속합니다. 서버 종료처럼 일부 특정 서버 측 명령도 이 데이터베이스에서만 실행할 수 있습니다.
- **local**: local 데이터베이스는 다른 샤드로 복제되지 않으므로 로컬의 단일 서버에 임의의 collection을 저장하는 데 쓸 수 있습니다. 일반적으로 local 데이터베이스에 어떤 데이터든 저장하는 것은 권장하지 않으며 CRUD 작업도 권장하지 않습니다. 데이터를 정상적으로 백업하고 복구할 수 없기 때문입니다.
- **config**: MongoDB를 샤딩 구성으로 사용할 때 config 데이터베이스는 샤드 관련 정보를 저장하는 데 쓰입니다.
- **test**: 기본으로 생성되는 테스트 데이터베이스입니다. [mongod](https://mongoing.com/docs/reference/program/mongod.html) 서비스에 연결할 때 연결할 구체적인 데이터베이스를 지정하지 않으면 기본적으로 test 데이터베이스에 연결됩니다.

데이터베이스 이름은 다음 조건을 만족하는 임의의 UTF-8 문자열이면 됩니다.

- 빈 문자열 `""`일 수 없습니다.
- `' '`(공백), `.`, `$`, `/`, `\`, `\0`(널 문자)을 포함할 수 없습니다.
- 모두 소문자여야 합니다.
- 최대 64바이트입니다.

데이터베이스 이름은 결국 파일 시스템의 파일이 되며, 이것이 이렇게 제한이 많은 이유입니다.

### MongoDB의 특징은 무엇인가요?

- **데이터 레코드가 문서로 저장됩니다**: MongoDB의 레코드는 BSON 문서이며, 키-값 쌍으로 이루어진 데이터 구조로 JSON 객체와 비슷하고 MongoDB의 기본 데이터 단위입니다.
- **스키마 프리**: 컬렉션 개념은 MySQL의 테이블과 비슷하지만 어떤 스키마도 정의할 필요가 없으며, 더 적은 데이터 객체로 복잡한 도메인 모델 객체를 표현할 수 있습니다.
- **다양한 쿼리 방식 지원**: MongoDB 쿼리 API는 읽기/쓰기 작업(CRUD)뿐 아니라 데이터 집계, 텍스트 검색, 지리 공간 쿼리를 지원합니다.
- **ACID 트랜잭션 지원**: NoSQL 데이터베이스는 보통 확장성과 고성능을 위해 타협하여 트랜잭션을 지원하지 않습니다. 하지만 예외도 있으며 MongoDB는 트랜잭션을 지원합니다. 관계형 데이터베이스와 마찬가지로 MongoDB 트랜잭션도 ACID 특성을 가집니다. MongoDB는 단일 문서에 대해 원자성을 기본으로 지원하며 트랜잭션의 특성도 갖추고 있습니다. MongoDB 4.0에서 다중 문서 트랜잭션 지원이 추가되었지만 레플리카 셋 배포 모드에서의 트랜잭션만 지원했습니다. 즉 트랜잭션의 범위가 하나의 레플리카 셋 안으로 제한되었습니다. MongoDB 4.2에서는 분산 트랜잭션이 도입되어 샤딩 클러스터에서의 다중 문서 트랜잭션 지원이 추가되었고, 레플리카 셋의 기존 다중 문서 트랜잭션 지원과 통합되었습니다.
- **효율적인 바이너리 저장**: 컬렉션에 저장된 문서는 키-값 쌍 형태로 존재합니다. 키는 문서를 고유하게 식별하는 데 쓰이며 보통 ObjectId 타입이고, 값은 BSON 형태로 존재합니다. BSON = Binary JSON이며, JSON을 기반으로 일부 타입과 메타데이터 설명을 추가한 형식입니다.
- **데이터 압축 기능 내장**: 같은 데이터를 저장하는 데 필요한 리소스가 더 적습니다.
- **mapreduce 지원**: 분할 정복 방식으로 복잡한 집계 작업을 수행합니다. 다만 MongoDB 5.0부터는 map-reduce를 공식적으로 더 이상 권장하지 않으며, 대체 방안은 [집계 파이프라인](https://www.mongodb.com/docs/manual/core/aggregation-pipeline/)입니다. 집계 파이프라인은 map-reduce보다 성능과 사용성이 더 좋습니다.
- **다양한 유형의 인덱스 지원**: MongoDB는 단일 필드 인덱스, 복합 인덱스, 멀티키 인덱스, 해시 인덱스, 텍스트 인덱스, 위치 정보 인덱스 등 여러 유형의 인덱스를 지원하며, 인덱스 유형마다 쓰임새가 다릅니다.
- **failover 지원**: 자동 장애 복구 기능을 제공합니다. 프라이머리 노드에 장애가 발생하면 세컨더리 노드 중에서 새 프라이머리 노드를 자동으로 선출하여 클러스터를 정상적으로 사용할 수 있게 하며, 이는 클라이언트 입장에서는 인지되지 않습니다.
- **샤딩 클러스터 지원**: MongoDB는 클러스터가 데이터를 자동으로 분할하도록 지원하여 클러스터가 더 많은 데이터를 저장하고 더 강한 성능을 갖도록 합니다. 데이터를 삽입하고 갱신할 때 자동으로 라우팅하고 저장합니다.
- **대용량 파일 저장 지원**: MongoDB의 단일 문서 저장 공간은 16MB를 넘을 수 없습니다. 16MB를 넘는 대용량 파일은 MongoDB가 GridFS를 제공하여 저장합니다. GridFS를 통해 큰 데이터를 청크로 나누고, 분할된 작은 문서들을 데이터베이스에 저장할 수 있습니다.

### MongoDB는 어떤 애플리케이션 시나리오에 적합한가요?

**MongoDB의 강점은 데이터 모델과 스토리지 엔진의 유연성, 아키텍처의 확장성, 강력한 인덱스 지원에 있습니다.**

MongoDB를 선택할 때는 MongoDB의 강점을 충분히 고려하고 실제 프로젝트의 요구 사항과 결합해서 결정해야 합니다.

- 프로젝트가 발전함에 따라 JSON과 비슷한 형식(BSON)으로 데이터를 저장하는 것이 프로젝트 요구 사항을 만족하는가? MongoDB의 레코드는 BSON 문서이며, 키-값 쌍으로 이루어진 데이터 구조로 JSON 객체와 비슷하고 MongoDB의 기본 데이터 단위입니다.
- 대용량 데이터 저장이 필요한가? 빠른 수평 확장이 필요한가? MongoDB는 샤딩 클러스터를 지원하여 더 많은 노드(인스턴스)를 편리하게 추가하고, 클러스터가 더 많은 데이터를 저장하고 더 강한 성능을 갖게 할 수 있습니다.
- 더 다양한 애플리케이션 시나리오를 만족하기 위해 더 많은 유형의 인덱스가 필요한가? MongoDB는 단일 필드 인덱스, 복합 인덱스, 멀티키 인덱스, 해시 인덱스, 텍스트 인덱스, 위치 정보 인덱스 등 여러 유형의 인덱스를 지원하며, 인덱스 유형마다 쓰임새가 다릅니다.
- ……

## MongoDB 스토리지 엔진

### MongoDB는 어떤 스토리지 엔진을 지원하나요?

스토리지 엔진(Storage Engine)은 데이터베이스의 핵심 구성 요소로, 데이터가 메모리와 디스크에 저장되는 방식을 관리합니다.

MySQL과 마찬가지로 MongoDB도 **플러그인식 스토리지 엔진 아키텍처**를 채택하여 서로 다른 유형의 스토리지 엔진을 지원하고, 스토리지 엔진마다 서로 다른 시나리오의 문제를 해결합니다. 데이터베이스나 컬렉션을 생성할 때 스토리지 엔진을 지정할 수 있습니다.

> 플러그인식 스토리지 엔진 아키텍처는 Server 계층과 스토리지 엔진 계층을 분리할 수 있어서 여러 스토리지 엔진을 지원할 수 있습니다. 예를 들어 MySQL은 B-Tree 구조의 InnoDB 스토리지 엔진뿐 아니라 LSM 구조의 RocksDB 스토리지 엔진도 지원할 수 있습니다.

스토리지 엔진이 처음 나왔을 때는 기본적으로 MMAPV1 스토리지 엔진을 사용했으며, MongoDB 4.x 버전부터는 MMAPv1 스토리지 엔진을 더 이상 지원하지 않습니다.

현재는 주로 다음 두 가지 스토리지 엔진이 있습니다.

- **WiredTiger 스토리지 엔진**: MongoDB 3.2 이후 기본 스토리지 엔진은 [WiredTiger 스토리지 엔진](https://www.mongodb.com/docs/manual/core/wiredtiger/)입니다. 대부분의 워크로드에 매우 적합하며 신규 배포에 권장됩니다. WiredTiger는 문서 수준 동시성 모델, 체크포인트, 데이터 압축(뒤에서 소개합니다) 등의 기능을 제공합니다.
- **In-Memory 스토리지 엔진**: [In-Memory 스토리지 엔진](https://www.mongodb.com/docs/manual/core/inmemory/)은 MongoDB Enterprise에서 사용할 수 있습니다. 문서를 디스크에 저장하지 않고 메모리에 유지하여 더 예측 가능한 데이터 지연 시간을 제공합니다.

또한 MongoDB 3.0은 **플러그 가능한 스토리지 엔진 API**를 제공해서 서드파티가 MongoDB용 스토리지 엔진을 개발할 수 있게 했으며, 이 점도 MySQL과 비슷합니다.

### WiredTiger는 LSM Tree 기반인가요, B+ Tree 기반인가요?

현재 인기 있는 데이터베이스 스토리지 엔진은 대부분 B/B+ Tree 또는 LSM(Log Structured Merge) Tree로 구현되어 있습니다. NoSQL 데이터베이스는 대부분(HBase, Cassandra, RocksDB 등) LSM 트리 기반이지만 MongoDB는 조금 다릅니다.

앞에서 말했듯이 MongoDB 3.2 이후 기본 스토리지 엔진은 WiredTiger 스토리지 엔진입니다. WiredTiger 엔진 공식 사이트를 보면 WiredTiger가 저장 구조로 B+ 트리를 사용한다는 것을 알 수 있습니다.

```plain
WiredTiger maintains a table's data in memory using a data structure called a B-Tree ( B+ Tree to be specific), referring to the nodes of a B-Tree as pages. Internal pages carry only keys. The leaf pages store both keys and values.
```

또한 WiredTiger는 [LSM(Log Structured Merge)](https://source.wiredtiger.com/3.1.0/lsm.html) 트리를 저장 구조로 사용하는 것도 지원하지만, MongoDB가 WiredTiger를 스토리지 엔진으로 사용할 때는 기본적으로 B+ 트리를 사용합니다.

MongoDB가 B+ 트리를 사용하는 이유가 궁금하다면 이 글을 참고하세요: [【면접 단골 지식 반박 시리즈】엉뚱하게 분석하지 마세요, MongoDB는 B+ 트리를 사용하며 여러분이 생각하는 B 트리가 아닙니다](https://zhuanlan.zhihu.com/p/519658576) (중국어 글).

B+ 트리를 사용할 때 WiredTiger는 **page**를 기본 단위로 디스크에 데이터를 읽고 씁니다. B+ 트리의 각 노드가 하나의 page이며, page에는 세 가지 유형이 있습니다.

- **root page(루트 노드)**: B+ 트리의 루트 노드입니다.
- **internal page(내부 노드)**: 실제 데이터를 저장하지 않는 중간 인덱스 노드입니다.
- **leaf page(리프 노드)**: 실제 데이터를 저장하는 리프 노드로, 페이지 헤더(page header), 블록 헤더(block header), 실제 데이터(key/value)를 포함합니다. 페이지 헤더는 페이지의 유형, 페이지 안 실제 페이로드 데이터의 크기, 페이지 안의 레코드 수 등의 정보를 정의하고, 블록 헤더는 이 페이지의 checksum, 디스크상의 블록 주소 위치 등의 정보를 정의합니다.

전체 구조는 아래 그림과 같습니다.

![WiredTiger B+ 트리 전체 구조](https://oss.javaguide.cn/github/javaguide/database/mongodb/mongodb-b-plus-tree-integral-structure.png)

WiredTiger 스토리지 엔진을 깊이 연구하고 싶다면 MongoDB 중국어 커뮤니티의 [WiredTiger 스토리지 엔진 시리즈](https://mongoing.com/archives/category/wiredtiger%e5%ad%98%e5%82%a8%e5%bc%95%e6%93%8e%e7%b3%bb%e5%88%97) (중국어 글)를 읽어 보기를 추천합니다.

## MongoDB 집계

### MongoDB 집계는 어디에 쓰나요?

실제 프로젝트에서는 여러 문서, 심지어 여러 컬렉션을 한데 모아 계산·분석(예: 합계, 최댓값 구하기)하고 계산된 결과를 반환해야 하는 경우가 많은데, 이 과정을 **집계 작업**이라고 합니다.

공식 문서에 따르면 집계 작업을 이용해 다음을 할 수 있습니다.

- 여러 문서의 값을 한데 결합합니다.
- 컬렉션의 데이터에 대해 일련의 연산을 수행합니다.
- 시간에 따른 데이터의 변화를 분석합니다.

### MongoDB는 집계를 실행하는 방법을 어떤 것들 제공하나요?

MongoDB는 집계를 실행하는 두 가지 방법을 제공합니다.

- **집계 파이프라인(Aggregation Pipeline)**: 집계 작업을 실행하는 권장 방법입니다.
- **단일 목적 집계 메서드(Single purpose aggregation methods)**: `count()`, `distinct()`, `estimatedDocumentCount()`처럼 단일 역할의 집계 함수입니다.

대부분의 글에서는 **map-reduce**라는 집계 방법도 언급합니다. 하지만 MongoDB 5.0부터 map-reduce는 공식적으로 더 이상 권장되지 않으며, 대체 방안은 [집계 파이프라인](https://www.mongodb.com/docs/manual/core/aggregation-pipeline/)입니다. 집계 파이프라인은 map-reduce보다 성능과 사용성이 더 좋습니다.

MongoDB 집계 파이프라인은 여러 스테이지로 구성되며, 각 스테이지는 문서가 파이프라인을 통과할 때 문서를 변환합니다. 각 스테이지는 이전 스테이지의 출력을 받아 데이터를 추가로 처리하고, 이를 입력 데이터로 다음 스테이지에 보냅니다.

각 파이프라인의 작업 흐름은 다음과 같습니다.

1. 일련의 원본 데이터 문서를 받습니다.
2. 이 문서들에 대해 일련의 연산을 수행합니다.
3. 결과 문서를 다음 스테이지로 출력합니다.

![파이프라인의 작업 흐름](https://oss.javaguide.cn/github/javaguide/database/mongodb/mongodb-aggregation-stage.png)

**자주 쓰는 스테이지 연산자**:

| 연산자    | 설명                                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------- |
| \$match   | 매칭 연산자로, 문서 집합을 필터링하는 데 사용합니다.                                                                       |
| \$project | 프로젝션 연산자로, 각 문서의 필드를 재구성합니다. 필드 추출, 필드 이름 변경, 기존 필드를 연산한 결과로 새 필드 추가도 가능합니다. |
| \$sort    | 정렬 연산자로, 하나 이상의 필드를 기준으로 문서를 정렬합니다.                                                              |
| \$limit   | 제한 연산자로, 반환할 문서의 수를 제한합니다.                                                                              |
| \$skip    | 건너뛰기 연산자로, 지정한 수만큼 문서를 건너뜁니다.                                                                        |
| \$count   | 카운트 연산자로, 문서의 수를 셉니다.                                                                                       |
| \$group   | 그룹 연산자로, 문서 집합을 그룹으로 묶습니다.                                                                              |
| \$unwind  | 분해 연산자로, 배열의 각 값을 개별 문서로 분리합니다.                                                                      |
| \$lookup  | 조인 연산자로, 같은 데이터베이스의 다른 컬렉션에 연결해 지정한 문서를 가져오며 populate와 비슷합니다.                       |

더 많은 연산자 설명은 공식 문서를 참고하세요: <https://docs.mongodb.com/manual/reference/operator/aggregation/>

스테이지 연산자는 `db.collection.aggregate` 메서드의 배열 파라미터 첫 번째 계층에서 사용합니다.

```sql
db.collection.aggregate( [ { 스테이지 연산자: 표현식 }, { 스테이지 연산자: 표현식 }, ... ] )
```

다음은 MongoDB 공식 문서의 예시입니다.

```sql
db.orders.aggregate([
   # 첫 번째 스테이지: $match 스테이지는 status 필드로 문서를 필터링하고, status가 "A"인 문서를 다음 스테이지로 전달합니다.
    { $match: { status: "A" } },
  # 두 번째 스테이지: $group 스테이지는 cust_id 필드로 문서를 그룹화하여 cust_id의 고유한 값마다 amount의 합계를 계산합니다.
    { $group: { _id: "$cust_id", total: { $sum: "$amount" } } }
])
```

## MongoDB 트랜잭션

> MongoDB 트랜잭션의 원리를 이해하려면 시간이 꽤 걸리며, 저 자신도 완전히 이해하지는 못했습니다. 그래서 여기서는 MongoDB 트랜잭션을 간단히 소개만 합니다. 원리를 알고 싶은 분은 관련 자료를 직접 검색해서 찾아보세요.
>
> 참고할 만한 글을 몇 편 추천합니다.
>
> - [기술 노하우 | MongoDB 트랜잭션 원리](https://mongoing.com/archives/82187) (중국어 글)
> - [MongoDB 일관성 모델의 설계와 구현](https://developer.aliyun.com/article/782494) (중국어 글)
> - [MongoDB 공식 문서의 트랜잭션 소개](https://www.mongodb.com/docs/upcoming/core/transactions/)

NoSQL 데이터베이스를 소개할 때도 말했듯이, NoSQL 데이터베이스는 보통 확장성과 고성능을 위해 타협하여 트랜잭션을 지원하지 않습니다. 하지만 예외도 있으며 MongoDB는 트랜잭션을 지원합니다.

관계형 데이터베이스와 마찬가지로 MongoDB 트랜잭션도 ACID 특성을 가집니다.

- **원자성**(`Atomicity`): 트랜잭션은 실행의 최소 단위이며 분할이 허용되지 않습니다. 트랜잭션의 원자성은 동작이 전부 완료되거나 전혀 반영되지 않음을 보장합니다.
- **일관성**(`Consistency`): 트랜잭션을 실행하기 전후에 데이터가 일관되게 유지됩니다. 예를 들어 송금 업무에서 트랜잭션의 성공 여부와 관계없이 송금자와 수취인의 총액은 변하지 않아야 합니다.
- **격리성**(`Isolation`): 데이터베이스에 동시에 접근할 때 한 사용자의 트랜잭션이 다른 트랜잭션의 방해를 받지 않으며, 동시에 실행되는 트랜잭션들 사이에서 데이터베이스는 독립적입니다. WiredTiger 스토리지 엔진은 읽기 미커밋(read-uncommitted), 읽기 커밋(read-committed), 스냅샷(snapshot) 격리를 지원하며, MongoDB는 시작할 때 기본으로 스냅샷 격리를 선택합니다. 격리 수준에 따라 하나의 트랜잭션이 실행되는 동안 Dirty Read, Non-Repeatable Read, Phantom Read 같은 현상이 나타날 수 있습니다.
- **지속성**(`Durability`): 트랜잭션이 커밋된 후에는 데이터베이스 안의 데이터에 대한 변경이 영구적이며, 데이터베이스에 장애가 발생해도 그 변경에 어떤 영향도 주어서는 안 됩니다.

트랜잭션에 대한 자세한 소개는 이 글에서 더 다루지 않겠습니다. 관심이 있다면 제가 쓴 [MySQL 면접 질문 총정리](database--mysql--mysql-questions-01.md) 글에 자세히 소개되어 있으니 참고하세요.

MongoDB는 단일 문서에 대해 원자성을 기본으로 지원하며 트랜잭션의 특성도 갖추고 있습니다. MongoDB 트랜잭션을 이야기할 때는 보통 **다중 문서**를 가리킵니다. MongoDB 4.0에서 다중 문서 ACID 트랜잭션 지원이 추가되었지만 레플리카 셋 배포 모드에서의 ACID 트랜잭션만 지원했습니다. 즉 트랜잭션의 범위가 하나의 레플리카 셋 안으로 제한되었습니다. MongoDB 4.2에서는 **분산 트랜잭션**이 도입되어 샤딩 클러스터에서의 다중 문서 트랜잭션 지원이 추가되었고, 레플리카 셋의 기존 다중 문서 트랜잭션 지원과 통합되었습니다.

공식 문서의 설명은 다음과 같습니다.

> MongoDB 4.2부터 분산 트랜잭션과 다중 문서 트랜잭션은 MongoDB에서 같은 의미입니다. 분산 트랜잭션은 샤딩 클러스터와 레플리카 셋에서의 다중 문서 트랜잭션을 가리킵니다. MongoDB 4.2부터 다중 문서 트랜잭션(샤딩 클러스터든 레플리카 셋이든)은 분산 트랜잭션이라고도 부릅니다.

대부분의 경우 다중 문서 트랜잭션은 단일 문서 쓰기보다 더 큰 성능 비용이 듭니다. 대부분의 시나리오에서는 [비정규화 데이터 모델(내장 문서와 배열)](https://www.mongodb.com/docs/upcoming/core/data-model-design/#std-label-data-modeling-embedding)이 여전히 최선의 선택입니다. 즉 데이터를 적절히 모델링하면 다중 문서 트랜잭션의 필요성을 최소화할 수 있습니다.

**주의**:

- MongoDB 4.2부터 다중 문서 트랜잭션은 레플리카 셋과 샤딩 클러스터를 지원하며, 프라이머리 노드는 WiredTiger 스토리지 엔진을 사용하고 세컨더리 노드는 WiredTiger 스토리지 엔진 또는 In-Memory 스토리지 엔진을 사용합니다. MongoDB 4.0에서는 WiredTiger 스토리지 엔진을 사용하는 레플리카 셋만 트랜잭션을 지원했습니다.
- MongoDB 4.2 및 이전 버전에서는 트랜잭션 안에서 컬렉션을 생성할 수 없습니다. MongoDB 4.4부터는 트랜잭션 안에서 컬렉션과 인덱스를 생성할 수 있습니다. 자세한 내용은 [트랜잭션에서 컬렉션과 인덱스 생성](https://www.mongodb.com/docs/upcoming/core/transactions/#std-label-transactions-create-collections-indexes)을 참고하세요.

## MongoDB 데이터 압축

WiredTiger 스토리지 엔진(MongoDB 3.2 이후의 기본 스토리지 엔진)을 통해 MongoDB는 모든 컬렉션과 인덱스의 압축을 지원합니다. 압축은 추가 CPU를 대가로 스토리지 사용량을 최소화합니다.

기본적으로 WiredTiger는 [Snappy](https://github.com/google/snappy) 압축 알고리즘(Google 오픈소스, 매우 높은 속도와 적당한 압축을 목표로 하며 압축비는 3~5배)을 사용하여 모든 컬렉션에 블록 압축을, 모든 인덱스에 접두사 압축을 적용합니다.

Snappy 외에 컬렉션에는 다음과 같은 압축 알고리즘도 있습니다.

- [zlib](https://github.com/madler/zlib): 고압축 알고리즘으로, 압축비는 5~7배입니다.
- [Zstandard](https://github.com/facebook/zstd)(줄여서 zstd): Facebook이 오픈소스로 공개한 빠른 무손실 압축 알고리즘으로, zlib 수준의 실시간 압축 시나리오와 더 나은 압축비를 위해 더 높은 압축률과 더 낮은 CPU 사용률을 제공하며 MongoDB 4.2부터 사용할 수 있습니다.

WiredTiger 저널도 압축되며 기본적으로 Snappy 압축 알고리즘을 사용합니다. 저널 레코드가 128바이트 이하이면 WiredTiger는 그 레코드를 압축하지 않습니다.

## Amazon DocumentDB와 MongoDB의 차이

Amazon DocumentDB(MongoDB 호환)는 빠르고 안정적이며 완전 관리형인 데이터베이스 서비스입니다. Amazon DocumentDB를 사용하면 클라우드에서 MongoDB 호환 데이터베이스를 쉽게 설정, 운영, 확장할 수 있습니다.

### `$vectorSearch` 연산자

Amazon DocumentDB는 `$vectorSearch`를 독립 연산자로 지원하지 않습니다. 대신 `$search` 연산자 내부의 `vectorSearch`를 지원합니다. 자세한 내용은 [Amazon DocumentDB 벡터 검색](https://docs.aws.amazon.com/zh_cn/documentdb/latest/developerguide/vector-search.html)을 참고하세요.

### `OpCountersCommand`

Amazon DocumentDB의 `OpCountersCommand` 동작은 MongoDB의 `opcounters.command`와 다음과 같이 다릅니다.

- MongoDB의 `opcounters.command`는 삽입, 업데이트, 삭제를 제외한 모든 명령을 집계하지만, Amazon DocumentDB의 `OpCountersCommand`는 `find` 명령도 제외합니다.
- Amazon DocumentDB는 내부 명령(예: `getCloudWatchMetricsV2`)을 `OpCountersCommand`에 집계합니다.

### 관리 데이터베이스와 컬렉션

Amazon DocumentDB는 admin 또는 local 데이터베이스를 지원하지 않으며, MongoDB의 `system.*` 또는 `startup_log` 컬렉션도 지원하지 않습니다.

### `cursormaxTimeMS`

Amazon DocumentDB에서 `cursor.maxTimeMS`는 `getMore` 요청마다 카운터를 재설정합니다. 따라서 `maxTimeMS`를 3000MS로 지정했을 때 쿼리에 2800MS가 걸리고 이후의 각 `getMore` 요청에 300MS가 걸린다면 커서는 타임아웃되지 않습니다. 커서는 단일 작업(쿼리든 단일 `getMore` 요청이든)이 지정한 `maxTimeMS` 값보다 오래 걸릴 때만 타임아웃됩니다. 또한 커서 실행 시간을 확인하는 스캐너는 5분 간격으로 실행됩니다.

### explain()

Amazon DocumentDB는 분산, 내결함성, 자가 복구 스토리지 시스템을 활용하는 전용 데이터베이스 엔진 위에서 MongoDB 4.0 API를 에뮬레이션합니다. 따라서 쿼리 플랜과 `explain()`의 출력은 Amazon DocumentDB와 MongoDB 사이에 다를 수 있습니다. 쿼리 플랜을 직접 제어하려는 고객은 `$hint` 연산자를 사용해 선호하는 인덱스를 강제로 선택할 수 있습니다.

### 필드 이름 제한

Amazon DocumentDB는 문서 필드 이름에 점 "."을 지원하지 않습니다. 예: `db.foo.insert({‘x.1’:1})`.

Amazon DocumentDB는 필드 이름에 $ 접두사도 지원하지 않습니다.

예를 들어 Amazon DocumentDB 또는 MongoDB에서 다음 명령을 시도해 보세요.

```shell
rs0:PRIMARY< db.foo.insert({"a":{"$a":1}})
```

MongoDB는 다음을 반환합니다.

```shell
WriteResult({ "nInserted" : 1 })
```

Amazon DocumentDB는 에러를 반환합니다.

```shell
WriteResult({
  "nInserted" : 0,
  "writeError" : {
    "code" : 2,
    "errmsg" : "Document can't have $ prefix field names: $a"
  }
})
```

## 참고 문헌

- MongoDB 공식 문서(주요 참고 자료이며 공식 문서가 기준입니다): <https://www.mongodb.com/docs/manual/>
- 《MongoDB 권위 가이드》 (중국어 도서)
- 기술 노하우 | MongoDB 트랜잭션 원리 - MongoDB 중국어 커뮤니티 (중국어 글): <https://mongoing.com/archives/82187>
- Transactions - MongoDB 공식 문서: <https://www.mongodb.com/docs/manual/core/transactions/>
- WiredTiger Storage Engine - MongoDB 공식 문서: <https://www.mongodb.com/docs/manual/core/wiredtiger/>
- WiredTiger 스토리지 엔진 1편: 기본 데이터 구조 분석 (중국어 글): <https://mongoing.com/topic/archives-35143>
