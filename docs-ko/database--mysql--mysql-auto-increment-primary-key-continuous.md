---
title: MySQL 자동 증가 기본 키는 항상 연속적일까?
description: MySQL 자동 증가 기본 키가 연속되지 않는 이유를 상세히 설명합니다. 유니크 키 충돌, 트랜잭션 롤백, 배치 삽입 등의 상황에서 자동 증가 값이 할당되는 메커니즘과 InnoDB 자동 증가 락 모드의 설정 및 영향을 분석합니다.
category: 데이터베이스
tag:
  - MySQL
  - 대기업 면접
head:
  - - meta
    - name: keywords
      content: MySQL 자동 증가 기본 키,AUTO_INCREMENT,기본 키 비연속,트랜잭션 롤백,배치 삽입,유니크 키 충돌,innodb_autoinc_lock_mode
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/database/mysql/mysql-auto-increment-primary-key-continuous.md

> 작성자: 페이톈 샤오뉴러우
>
> 원문: <https://mp.weixin.qq.com/s/qci10h9rJx_COZbHV3aygQ>

잘 알려져 있듯이 자동 증가 기본 키를 사용하면 클러스터링 인덱스에 가능한 한 증가하는 순서로 삽입되게 하여 랜덤 조회를 피할 수 있고, 그 덕분에 조회 효율이 높아집니다.

하지만 실제로 MySQL의 자동 증가 기본 키는 반드시 연속적으로 증가한다고 보장할 수 없습니다.

예를 들어 살펴보겠습니다. 다음과 같이 테이블을 하나 만듭니다.

![](https://oss.javaguide.cn/p3-juejin/3e6b80ba50cb425386b80924e3da0d23~tplv-k3u1fbpfcp-zoom-1.png)

## 자동 증가 값은 어디에 저장될까?

`insert into test_pk values(null, 1, 1)`로 데이터 한 행을 삽입한 다음 `show create table` 명령을 실행해 테이블의 구조 정의를 확인해 보겠습니다.

![](https://oss.javaguide.cn/p3-juejin/c17e46230bd34150966f0d86b2ad5e91~tplv-k3u1fbpfcp-zoom-1.png)

위 테이블의 구조 정의는 확장자가 `.frm`인 로컬 파일에 저장되며, 이 `.frm` 파일은 MySQL 설치 디렉터리 아래의 data 폴더에서 찾을 수 있습니다.

![](https://oss.javaguide.cn/p3-juejin/3ec0514dd7be423d80b9e7f2d52f5902~tplv-k3u1fbpfcp-zoom-1.png)

위 테이블 구조를 보면 테이블 정의에 `AUTO_INCREMENT=2`가 나타납니다. 이는 다음에 데이터를 삽입할 때 자동 증가 값을 생성해야 하면 id = 2를 생성한다는 뜻입니다.

하지만 주의할 점은, 자동 증가 값은 이 테이블 구조, 즉 `.frm` 파일에 저장되지 않는다는 것입니다. 엔진마다 자동 증가 값의 저장 전략이 다릅니다.

1）MyISAM 엔진의 자동 증가 값은 데이터 파일에 저장됩니다.

2）InnoDB 엔진의 자동 증가 값은 사실 메모리에 저장되며 영속화되지 않습니다. 테이블을 처음 열 때 자동 증가 값의 최댓값 `max(id)`를 찾고, `max(id)+1`을 이 테이블의 현재 자동 증가 값으로 삼습니다.

예를 들어 지금 테이블의 데이터 행 중 가장 큰 id가 1이고 AUTO_INCREMENT=2라고 해 봅시다. 이때 id=1인 행을 삭제해도 AUTO_INCREMENT는 여전히 2입니다.

![](https://oss.javaguide.cn/p3-juejin/61b8dc9155624044a86d91c368b20059~tplv-k3u1fbpfcp-zoom-1.png)

하지만 곧바로 MySQL 인스턴스를 재시작하면 재시작 후 이 테이블의 AUTO_INCREMENT는 1이 됩니다. 즉 MySQL을 재시작하면 테이블의 AUTO_INCREMENT 값이 바뀔 수 있습니다.

![](https://oss.javaguide.cn/p3-juejin/27fdb15375664249a31f88b64e6e5e66~tplv-k3u1fbpfcp-zoom-1.png)

![](https://oss.javaguide.cn/p3-juejin/dee15f93e65d44d384345a03404f3481~tplv-k3u1fbpfcp-zoom-1.png)

이상은 제 로컬 MySQL 5.x 버전에서 한 실험이며, 실제로는 **MySQL 8.0 버전부터 자동 증가 값의 변경 기록이 redo log에 기록되어 자동 증가 값의 영속화 능력이 제공됩니다.** 즉 "재시작이 발생하더라도 테이블의 자동 증가 값을 redo log를 통해 MySQL 재시작 이전의 값으로 복구할 수 있다"는 것이 구현되었습니다.

따라서 위 예에서는 인스턴스를 재시작한 뒤에도 이 테이블의 AUTO_INCREMENT가 여전히 2입니다.

MySQL 자동 증가 값이 어디에 저장되는지 이해했으니, 이제 자동 증가 값의 수정 메커니즘을 살펴보고 이를 통해 자동 증가 값이 연속되지 않는 첫 번째 상황을 짚어 보겠습니다.

## 자동 증가 값이 연속되지 않는 상황

### 자동 증가 값 비연속 상황 1

MySQL에서 id 필드가 AUTO_INCREMENT로 정의되어 있을 때, 데이터 한 행을 삽입할 때 자동 증가 값의 동작은 다음과 같습니다.

- 데이터를 삽입할 때 id 필드를 0, null로 지정했거나 값을 지정하지 않았다면, 이 테이블의 현재 AUTO_INCREMENT 값을 자동 증가 필드에 채웁니다.
- 데이터를 삽입할 때 id 필드에 구체적인 값을 지정했다면, 문에서 지정한 값을 그대로 사용합니다.

삽입할 값과 현재 자동 증가 값의 크기 관계에 따라 자동 증가 값의 변경 결과도 달라집니다. 이번에 삽입할 값을 `insert_num`, 현재 자동 증가 값을 `autoIncrement_num`이라고 합시다.

- `insert_num < autoIncrement_num`이면 이 테이블의 자동 증가 값은 변하지 않습니다.
- `insert_num >= autoIncrement_num`이면 현재 자동 증가 값을 새로운 자동 증가 값으로 수정해야 합니다.

즉 삽입하는 id가 100이고 현재 자동 증가 값이 90이라면 `insert_num >= autoIncrement_num`이므로 자동 증가 값은 새로운 자동 증가 값인 101로 수정됩니다.

항상 그럴까요?

아닙니다~

분산 id를 접해 본 분이라면, 두 데이터베이스가 생성하는 기본 키가 충돌하지 않도록 한 데이터베이스의 자동 증가 id는 모두 홀수로, 다른 데이터베이스의 자동 증가 id는 모두 짝수로 만들 수 있다는 것을 아실 것입니다.

이 홀수와 짝수는 사실 `auto_increment_offset`과 `auto_increment_increment` 두 파라미터로 결정됩니다. 이 둘은 각각 자동 증가의 초기값과 증가 단계(step)를 나타내며, 기본값은 둘 다 1입니다.

따라서 위 예에서 새 자동 증가 값을 생성하는 단계는 실제로 다음과 같습니다. `auto_increment_offset`에서 시작해 `auto_increment_increment`를 step으로 계속 더해 가면서 100보다 큰 첫 번째 값을 찾아 새 자동 증가 값으로 삼습니다.

그러므로 이 경우 자동 증가 값은 102, 103 등이 될 수 있고, 그 결과 기본 키 id가 연속되지 않게 됩니다.

더 안타깝게도, 자동 증가 초기값과 step 두 파라미터를 모두 1로 설정했을 때조차 자동 증가 기본 키 id가 연속적임을 보장할 수는 없습니다.

### 자동 증가 값 비연속 상황 2

예를 들어 지금 테이블에 (null,1,1) 레코드를 삽입하면 생성되는 기본 키는 1이고 AUTO_INCREMENT=2가 됩니다.

![](https://oss.javaguide.cn/p3-juejin/c22c4f2cea234c7ea496025eb826c3bc~tplv-k3u1fbpfcp-zoom-1.png)

이때 `(null,1,1)`을 삽입하는 명령을 한 번 더 실행하면, 필드 `a`에 유니크 인덱스를 설정해 두었으므로 당연히 `Duplicate entry` 오류가 납니다.

![](https://oss.javaguide.cn/p3-juejin/c0325e31398d4fa6bb1cbe08ef797b7f~tplv-k3u1fbpfcp-zoom-1.png)

그런데 삽입은 실패했지만 자동 증가 값이 여전히 2에서 3으로 증가한 것을 보고 놀라게 될 것입니다!

왜 그럴까요?

이 insert 문의 실행 흐름을 분석해 보겠습니다.

1. 실행기가 InnoDB 엔진 인터페이스를 호출해 레코드 (null,1,1) 한 행을 삽입하려고 준비합니다.
2. InnoDB는 사용자가 자동 증가 id 값을 지정하지 않았음을 확인하고, 테이블 `test_pk`의 현재 자동 증가 값 2를 가져옵니다.
3. 전달받은 레코드를 (2,1,1)로 바꿉니다.
4. 테이블의 자동 증가 값을 3으로 바꿉니다.
5. 데이터 삽입 작업을 계속 실행하는데, 이미 a=1인 레코드가 존재하므로 Duplicate key error가 발생하고 문이 반환됩니다.

보다시피 자동 증가 값을 수정하는 작업은 실제로 데이터를 삽입하는 작업보다 먼저 이루어집니다.

이 문이 실제로 실행될 때 유니크 키 a가 충돌했으므로 id = 2인 행은 삽입에 성공하지 못했지만, 자동 증가 값을 다시 되돌리지도 않았습니다. 그래서 그 이후 새 데이터 행을 삽입할 때 받는 자동 증가 id는 3이 됩니다. 즉 자동 증가 기본 키가 연속되지 않는 상황이 발생한 것입니다.

여기까지 자동 증가 기본 키가 연속되지 않는 두 가지 경우를 정리했습니다.

1. 자동 증가 초기값과 자동 증가 step을 1이 아닌 값으로 설정한 경우
2. 유니크 키 충돌

이 밖에 트랜잭션 롤백도 이런 상황을 일으킵니다.

### 자동 증가 값 비연속 상황 3

지금 테이블에 `(1,1,1)` 레코드가 한 행 있고 AUTO_INCREMENT = 3이라고 합시다.

![](https://oss.javaguide.cn/p3-juejin/6220fcf7dac54299863e43b6fb97de3e~tplv-k3u1fbpfcp-zoom-1.png)

먼저 데이터 `(null, 2, 2)` 한 행을 삽입합니다. 즉 (3, 2, 2)이고, AUTO_INCREMENT는 4가 됩니다.

![](https://oss.javaguide.cn/p3-juejin/3f02d46437d643c3b3d9f44a004ab269~tplv-k3u1fbpfcp-zoom-1.png)

이제 다음과 같은 SQL을 실행합니다.

![](https://oss.javaguide.cn/p3-juejin/faf5ce4a2920469cae697f845be717f5~tplv-k3u1fbpfcp-zoom-1.png)

(null, 3, 3) 레코드를 삽입하긴 했지만 rollback으로 롤백했으므로 데이터베이스에는 이 레코드가 없습니다.

![](https://oss.javaguide.cn/p3-juejin/6cb4c02722674dd399939d3d03a431c1~tplv-k3u1fbpfcp-zoom-1.png)

이처럼 트랜잭션이 롤백되는 경우에도 자동 증가 값은 함께 롤백되지 않습니다! 아래 그림과 같이 자동 증가 값은 여전히 고집스럽게 4에서 5로 증가했습니다.

![](https://oss.javaguide.cn/p3-juejin/e6eea1c927424ac7bda34a511ca521ae~tplv-k3u1fbpfcp-zoom-1.png)

그래서 이때 데이터 (null, 3, 3)를 다시 삽입하면 기본 키 id가 자동으로 `5`가 됩니다.

![](https://oss.javaguide.cn/p3-juejin/80da69dd13b543c4a32d6ed832a3c568~tplv-k3u1fbpfcp-zoom-1.png)

그렇다면 유니크 키 충돌이나 롤백이 발생했을 때 MySQL은 왜 테이블의 자동 증가 값을 원래대로 되돌리지 않을까요? 되돌린다면 자동 증가 id가 연속되지 않는 일이 생기지 않을 텐데요.

사실 이렇게 한 주된 이유는 성능을 높이기 위해서입니다.

귀류법으로 직접 확인해 보겠습니다. MySQL이 트랜잭션을 롤백할 때 자동 증가 값을 되돌린다고 가정하면 무슨 일이 생길까요?

지금 병렬로 실행되는 트랜잭션 A와 B가 있다고 합시다. 자동 증가 값을 요청할 때 두 트랜잭션이 같은 자동 증가 id를 받지 않도록 하려면 당연히 락을 걸고 순서대로 요청해야 합니다.

1. 트랜잭션 A가 id = 1을, 트랜잭션 B가 id=2를 요청해 받았다고 가정하면, 이때 테이블 t의 자동 증가 값은 3이고 이후 계속 실행됩니다.
2. 트랜잭션 B는 정상적으로 커밋되었는데 트랜잭션 A에서 유니크 키 충돌이 발생해 id = 1인 레코드 삽입이 실패했습니다. 이때 트랜잭션 A가 자동 증가 id를 되돌리는 것, 즉 테이블의 현재 자동 증가 값을 1로 되돌리는 것을 허용한다면 이런 상황이 생깁니다. 테이블에는 이미 id = 2인 행이 있는데 현재 자동 증가 id 값은 1입니다.
3. 그러면 이후에 계속 실행되는 다른 트랜잭션이 id=2를 요청해 받게 되고, 이때 삽입 문에서 "기본 키 충돌" 오류가 발생합니다.

![](https://oss.javaguide.cn/p3-juejin/5f26f02e60f643c9a7cab88a9f1bdce9~tplv-k3u1fbpfcp-zoom-1.png)

이 기본 키 충돌을 해결하는 방법은 두 가지입니다.

1. id를 요청하기 전에 매번 테이블에 이 id가 이미 존재하는지 확인하고, 존재하면 이 id를 건너뜁니다.
2. 자동 증가 id의 락 범위를 넓혀서, 한 트랜잭션이 실행을 마치고 커밋될 때까지 기다려야 다음 트랜잭션이 자동 증가 id를 요청할 수 있게 합니다.

두 방법 모두 비용이 높아 성능 문제를 일으킵니다. 그 원인을 따져 보면 우리가 가정한 "자동 증가 id의 롤백을 허용한다"는 데 있습니다.

그래서 InnoDB는 이 설계를 포기했고, 문 실행이 실패해도 자동 증가 id를 되돌리지 않습니다. 바로 이 때문에 자동 증가 id가 증가한다는 것만 보장하고 연속된다는 것은 보장하지 않습니다.

종합하면 자동 증가 값이 연속되지 않는 세 가지 상황을 분석했고, 네 번째 상황으로 배치 데이터 삽입이 있습니다.

### 자동 증가 값 비연속 상황 4

데이터를 배치로 삽입하는 문에 대해 MySQL에는 자동 증가 id를 배치로 요청하는 전략이 있습니다.

1. 문이 실행되는 동안 자동 증가 id를 처음 요청하면 1개를 할당합니다.
2. 1개를 다 쓰고 나서 이 문이 자동 증가 id를 두 번째로 요청하면 2개를 할당합니다.
3. 2개를 다 쓰고 나서 같은 문이 세 번째로 자동 증가 id를 요청하면 4개를 할당합니다.
4. 이런 식으로, 같은 문이 자동 증가 id를 요청할 때마다 받는 자동 증가 id의 개수는 이전의 두 배입니다.

여기서 말하는 배치 데이터 삽입은 일반 insert 문 안에 여러 value 값을 포함하는 것이 아닙니다!!! 이런 문은 자동 증가 id를 요청할 때 필요한 id 개수를 정확히 계산할 수 있어서 한 번에 요청하고, 요청이 끝나면 락을 해제할 수 있기 때문입니다.

반면 `insert … select`, replace …… select, load data 같은 유형의 문에서는 MySQL이 id를 몇 개나 요청해야 하는지 알 수 없습니다. 그래서 이런 배치 요청 전략을 사용하는데, 하나씩 요청하면 너무 느리기 때문입니다.

예를 들어 지금 이 테이블에 다음과 같은 데이터가 있다고 가정해 보겠습니다.

![](https://oss.javaguide.cn/p3-juejin/6453cfc107f94e3bb86c95072d443472~tplv-k3u1fbpfcp-zoom-1.png)

현재 테이블 `test_pk`와 같은 구조 정의를 가진 테이블 `test_pk2`를 만듭니다.

![](https://oss.javaguide.cn/p3-juejin/45248a6dc34f431bba14d434bee2c79e~tplv-k3u1fbpfcp-zoom-1.png)

그런 다음 `insert...select`로 `teset_pk2` 테이블에 데이터를 배치로 삽입합니다.

![](https://oss.javaguide.cn/p3-juejin/c1b061e86bae484694d15ceb703b10ca~tplv-k3u1fbpfcp-zoom-1.png)

데이터가 성공적으로 들어간 것을 볼 수 있습니다.

이제 `test_pk2`의 자동 증가 값이 얼마인지 보겠습니다.

![](https://oss.javaguide.cn/p3-juejin/0ff9039366154c738331d64ebaf88d3b~tplv-k3u1fbpfcp-zoom-1.png)

위 분석대로 6이 아니라 8입니다.

구체적으로 insert……select는 실제로 테이블에 5행의 데이터 (1 1) (2 2) (3 3) (4 4) (5 5)를 삽입했습니다. 그런데 이 다섯 행은 자동 증가 id를 세 번에 나누어 요청했고, 배치 요청 전략에 따라 매번 받는 자동 증가 id의 개수가 이전의 두 배이므로 다음과 같습니다.

- 첫 번째 요청에서 id 하나를 받았습니다. id=1
- 두 번째에는 id 두 개가 할당되었습니다. id=2와 id=3
- 세 번째에는 id 4개를 할당받았습니다. id=4, id = 5, id = 6, id=7

이 문은 실제로 id를 5개만 사용하므로 id=6과 id=7은 낭비됩니다. 이후 `insert into test_pk2 values(null,6,6)`을 실행하면 실제로 삽입되는 데이터는 (8,6,6)입니다.

![](https://oss.javaguide.cn/p3-juejin/51612fbac3804cff8c5157df21d6e355~tplv-k3u1fbpfcp-zoom-1.png)

## 요약

이 글에서 정리한 자동 증가 값이 연속되지 않는 4가지 상황은 다음과 같습니다.

1. 자동 증가 초기값과 자동 증가 step을 1이 아닌 값으로 설정한 경우
2. 유니크 키 충돌
3. 트랜잭션 롤백
4. 배치 삽입(`insert...select` 문 등)
