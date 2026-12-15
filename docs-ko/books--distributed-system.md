---
title: 분산 시스템 필독 고전 도서
description: 분산 시스템 도서 추천입니다. DDIA, 분산 트랜잭션, 합의 알고리즘, 마이크로서비스 아키텍처 등의 고전 도서를 통해 분산 시스템 설계의 핵심 지식을 익힐 수 있습니다.
category: 컴퓨터 도서
icon: "mdi:transit-connection-variant"
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/books/distributed-system.md

## 『분산 시스템 깊이 이해하기』

![](https://oss.javaguide.cn/github/javaguide/books/deep-understanding-of-distributed-system.png)

**[『분산 시스템 깊이 이해하기』(중국어 도서)](https://book.douban.com/subject/35794814/)** 는 2022년에 출간된 중국어 원작 분산 시스템 도서로, 분산 분야의 기본 개념, 흔히 겪는 어려움, 그리고 합의 알고리즘을 주로 다룹니다.

저자는 분산 분야에서 매우 중요한 합의 알고리즘을 소개하는 데 많은 지면을 할애했고, Go 언어를 바탕으로 합의 알고리즘의 원조인 Paxos 알고리즘을 처음부터 구현해 보도록 이끌어 줍니다.

솔직히 말하면 저는 아직 이 책을 읽기 시작하지 못했습니다. 하지만! 이 책 저자의 블로그에 있는 분산 관련 글은 거의 모두 꼼꼼히 읽었습니다. 저자는 2019년부터 『분산 시스템 깊이 이해하기』를 구상하기 시작해 2020년에 집필에 들어갔고, 거의 2년이 걸려서야 원고를 최종 넘겼습니다.

![](https://oss.javaguide.cn/github/javaguide/books/image-20220706121952258.png)

저자가 이 책의 뒷이야기를 소개하는 글을 따로 썼으니, 관심 있는 분은 직접 찾아보세요: <https://zhuanlan.zhihu.com/p/487534882> .

마지막으로 이 책의 코드 저장소와 정오표 주소를 올려 둡니다: <https://github.com/tangwz/DistSysDeepDive> .

## 『데이터 중심 애플리케이션 설계』

![](https://oss.javaguide.cn/github/javaguide/books/ddia.png)

**[『Designing Data-Intensive Application』](https://book.douban.com/subject/30329536/)** (DDIA, 데이터 중심 애플리케이션 설계)를 강력히 추천합니다. 여러 번 읽을 가치가 있습니다! Douban에서는 이 책을 읽은 사람의 90%에 가까운 인원이 별 다섯 개를 주었습니다.

이 책은 분산 데이터베이스, 데이터 파티셔닝, 트랜잭션, 분산 시스템 등의 내용을 주로 다룹니다.

책에서 소개하는 개념의 대부분은 이전에 들어 본 적이 있을 수 있지만, 책의 내용을 읽고 나면 눈이 확 트이는 경험을 할 수 있습니다. "와! 원래 이런 거였구나! 이게 그 기술의 원리잖아?" 하고 말이죠.

저는 이전에 이 책을 소개하고 추천하는 즈후 답변을 따로 쓴 적이 있으니, 보지 못한 분은 참고하세요: [읽고 나서 무릎을 칠 만큼 속이 시원했던 프로그래밍 책은 무엇인가요?](https://www.zhihu.com/question/50408698/answer/2278198495) . 또한 이 책을 읽을 때 난이도가 높게 느껴지고 이해되지 않는 부분이 많다면, 『분산 시스템 깊이 이해하기』의 저자가 쓴 소책자 [『DDIA 장별 정독』](https://ddia.qtmuniao.com)을 추천합니다.

## 『분산 트랜잭션 깊이 이해하기』

![](https://oss.javaguide.cn/github/javaguide/books/In-depth-understanding-of-distributed-transactions-xiaoyu.png)

**[『분산 트랜잭션 깊이 이해하기』(중국어 도서)](https://book.douban.com/subject/35626925/)** 의 저자 중 한 명은 Apache ShenYu(incubating) 게이트웨이의 창시자이자 Hmily, RainCat, Myth 등 분산 트랜잭션 프레임워크의 창시자입니다.

분산 트랜잭션을 공부할 때 이 책을 참고할 수 있습니다. 작은 오류나 논리가 매끄럽지 않은 부분이 조금 있지만, 다양한 분산 트랜잭션 해결 방안을 소개하는 부분은 전체적으로 괜찮습니다.

## 『Paxos에서 Zookeeper까지』

![](https://oss.javaguide.cn/github/javaguide/books/image-20211216161350118.png)

**[『Paxos에서 Zookeeper까지』(중국어 도서)](https://book.douban.com/subject/26292004/)** 는 분산 이론에 입문하도록 이끌어 주는 좋은 책입니다. 이 책은 몇 가지 대표적인 분산 일관성 프로토콜과 분산 일관성 문제를 해결하는 접근 방식을 주로 소개하며, 특히 Paxos와 ZAB 프로토콜을 중점적으로 설명합니다.

PS: Zookeeper는 요즘 많이 쓰이지 않으므로 중점적으로 공부하지 않아도 되지만, Paxos와 ZAB 프로토콜은 여전히 깊이 연구할 가치가 충분합니다.

## 『분산 합의 알고리즘 깊이 이해하기』

![](https://oss.javaguide.cn/github/javaguide/books/deep-dive-into-distributed-consensus-algorithms.png)

**[『분산 합의 알고리즘 깊이 이해하기』(중국어 도서)](https://book.douban.com/subject/36335459/)** 는 Paxos, Raft, Zab 등 주류 분산 합의 알고리즘의 핵심 원리와 구현 세부 사항을 상세히 분석합니다. 분산 합의 알고리즘을 알고 싶다면 이 책의 정리를 참고해 보셔도 좋습니다.

## 『마이크로서비스 패턴』

![](https://oss.javaguide.cn/github/javaguide/books/microservices-patterns.png)

**[『마이크로서비스 패턴』(Microservices Patterns, 중국어판)](https://book.douban.com/subject/33425123/)** 의 저자 Chris Richardson은 세계 10대 소프트웨어 아키텍트 중 한 명으로 선정되었으며 마이크로서비스 아키텍처의 선구자입니다. 이 책은 서비스 분할, 트랜잭션 관리, 쿼리, 서비스 간 통신 같은 난제를 해결하기 위해 실전에서 검증된 44가지 아키텍처 설계 패턴을 모았습니다. 책의 내용은 이론이 탄탄할 뿐 아니라 풍부한 Java 코드 예제를 통해 독자가 프로덕션 수준의 마이크로서비스 아키텍처 애플리케이션을 개발하고 배포하는 방법을 단계별로 익히도록 이끕니다.

## 『봉황 아키텍처』

![](https://oss.javaguide.cn/github/javaguide/books/f5bec14d3b404ac4b041d723153658b5.png)

**[『봉황 아키텍처』(중국어 도서)](https://book.douban.com/subject/35492898/)** 는 저우즈밍 선생님의 다년간의 아키텍처 및 개발 경험을 정리한 책으로, 내용이 매우 알차고 깊이와 폭을 겸비했으며 이론과 실전을 결합했습니다!

책 이름의 부제 "신뢰할 수 있는 대규모 분산 시스템 구축"이 말하듯, 이 책의 주요 내용은 "어떻게 신뢰할 수 있는 대규모 분산 소프트웨어 시스템을 구축할 것인가"이며, 다음과 같은 내용을 다룹니다.

- 소프트웨어 아키텍처가 모놀리식에서 마이크로서비스, 그리고 서버리스로 진화해 온 길.
- 아키텍트가 아키텍처를 설계할 때 주의해야 할 문제와 좋은 실천 사례.
- 일반적인 분산 합의 알고리즘 Paxos, Multi Paxos 같은 분산의 기반.
- 가상화 컨테이너, 서비스 메시 같은 불변 인프라.
- 마이크로서비스로 나아가는 길의 함정 회피 가이드.

이 책은 제가 여러 번 추천했습니다. 자세한 내용은 이전 글을 참고하세요.

- [저우즈밍 선생님의 또 하나의 명저! 보물을 발견했습니다!(중국어 글)](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247505254&idx=1&sn=04faf3093d6002354f06fffbfc2954e0&chksm=cea19aadf9d613bbba7ed0e02ccc4a9ef3a30f4d83530e7ad319c2cc69cd1770e43d1d470046&scene=178&cur_album_id=1646812382221926401#rd)
- [Java 분야의 또 하나의 명저! 저우즈밍 선생님 YYDS!(중국어 글)](https://mp.weixin.qq.com/s/9nbzfZGAWM9_qIMp1r6uUQ)

## 기타

- [『분산 시스템: 개념과 설계』(Distributed Systems: Concepts and Design, 중국어판)](https://book.douban.com/subject/21624776/): 교재 성격이 강하고 내용은 방대하지만 재미는 없으며, 참고서로 삼을 수 있습니다.
- [『분산 아키텍처 원리와 실전』(중국어 도서)](https://book.douban.com/subject/35689350/): 2021년에 출간되었으며 주목도는 크지 않고, 저도 아직 읽어 보지 못했습니다.
