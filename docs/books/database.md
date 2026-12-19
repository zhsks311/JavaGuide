---
title: 데이터베이스 필독 고전 도서
description: 데이터베이스 도서 추천입니다. MySQL, PostgreSQL, Redis 등 데이터베이스 고전 도서를 입문 튜토리얼, 원리 분석, 성능 최적화 등의 내용과 함께 소개합니다.
category: 컴퓨터 도서
icon: "mdi:database-outline"
head:
  - - meta
    - name: keywords
      content: 데이터베이스 도서 엄선
---

> 이 목록은 원작자가 중국 독자를 기준으로 고른 책입니다. 중국 저자의 중국어 도서와 한국에서 구하기 어려운 책이 섞여 있습니다. 한국에서 구할 수 있는 책은 [한국 독자를 위한 추천 도서](./korean-recommendations.md#database)를 보세요.

## 데이터베이스 기초

데이터베이스 기초 분야에서 책이 지루해서 혼자서는 끝까지 읽기 어렵다면, 먼저 괜찮은 영상 강의를 보시길 추천합니다. 베이징사범대학교의 [『데이터베이스 시스템 원리』](https://www.icourse163.org/course/BNU-1002842007) (중국어), 하얼빈공업대학의 [『데이터베이스 시스템(하): 관리와 기술』](https://www.icourse163.org/course/HIT-1001578001) (중국어)이 아주 좋습니다.

[『데이터베이스 시스템 원리』](https://www.icourse163.org/course/BNU-1002842007) (중국어) 강좌는 교수님의 설명이 매우 상세하고, 각 절의 과제도 배운 내용과 잘 맞게 설계되어 있으며, 뒤에는 연계된 실험도 많이 있습니다.

![](../images/oss/github/javaguide/books/up-e113c726a41874ef5fb19f7ac14e38e16ce.png)

직접 손으로 해 보는 것을 좋아하고 이론 지식에는 거부감이 있다면 [『간단한 데이터베이스를 개발하는 방법』(How to Build a Simple Database)](https://cstack.github.io/db_tutorial/)을 추천합니다. 이 project는 간단한 데이터베이스를 직접 작성하는 과정을 손에 잡힐 듯이 알려 줍니다.

![](https://oss.javaguide.cn/github/javaguide/books/up-11de8cb239aa7201cc8d78fa28928b9ec7d.png)

GitHub에는 이미 어떤 고수가 Java로 간단한 데이터베이스를 구현해 둔 것도 있습니다. 소개가 꽤 상세하니 관심 있는 분은 보시기 바랍니다. 주소: [https://github.com/alchemystar/Freedom](https://github.com/alchemystar/Freedom) .

Java로 작성된 이것 외에도 **[db_tutorial](https://github.com/cstack/db_tutorial)** 프로젝트는 해외의 한 고수가 C 언어로 작성한 것이니 한번 살펴보셔도 좋습니다.

**검색 엔진을 잘 활용하면 다양한 언어로 구현된 장난감 데이터베이스를 찾을 수 있습니다.**

![](../images/oss/github/javaguide/books/up-d32d853f847633ac7ed0efdecf56be1f1d2.png)

**책으로만 배운 것은 결국 얕고, 진정으로 알려면 직접 실천해야 합니다! CS 전공자라면 꼭 많이 실습해 보시길 강력히 추천합니다!!!**

### 『데이터베이스 시스템』

[『데이터베이스 시스템』(한빛아카데미)](https://product.kyobobook.co.kr/detail/S000001693775)(원서 *Database System Concepts*)은 데이터베이스 시스템의 전체 개념을 다루고 지식 체계가 명확해서, 데이터베이스 시스템을 배우기에 매우 고전적인 교재입니다! 참고서가 아닙니다!

![](../images/oss/github/javaguide/booksimage-20220409150441742.png)

### 『데이터베이스 시스템 구현』

MySQL의 밑바닥 원리를 연구하고 싶다면 먼저 [『Database System Implementation』(Prentice Hall)](https://www.amazon.com/Database-System-Implementation-Hector-Garcia-Molina/dp/0130402648)을 읽어 보시길 추천합니다.

![](../images/oss/github/javaguide/books/database-system-implementation.png)

MySQL이든 Oracle이든 전체적인 뼈대는 비슷합니다. 다른 점은 데이터베이스 인덱스의 자료구조, 스토리지 엔진의 구현 방식 등 내부 구현입니다.

『Database System Implementation』은 스탠퍼드의 교재이고, 선수 과목에 해당하는 [『데이터베이스 시스템 개론』(그린출판사)](http://m.riss.kr/search/detail/DetailView.do?control_no=026d28d197c2809b&p_mat_type=d7345961987b50bf)(원서 *A First Course in Database Systems*)도 있어서 데이터베이스 입문에 도움이 됩니다.

## MySQL

웹사이트나 APP의 데이터는 모두 데이터베이스를 사용해 저장해야 합니다.

일반적인 기업 프로젝트 개발에서는 MySQL을 많이 씁니다. MySQL을 배우고 싶다면 아래 3권을 볼 수 있습니다.

- **[『MySQL Crash Course』(Addison-Wesley)](https://www.informit.com/store/mysql-crash-course-9780138223021)**: 매우 얇습니다! MySQL 초보자가 읽기에 아주 적합한 훌륭한 입문 교재입니다.
- **[『MySQL 성능 최적화』(위키북스)](https://www.aladin.co.kr/shop/wproduct.aspx?ItemId=301180246)**(원서 *High Performance MySQL*): MySQL 분야의 고전입니다! MySQL을 배운다면 꼭 봐야 합니다! 심화 내용으로, MySQL을 더 잘 사용하는 방법을 주로 알려 줍니다. 이론과 실전이 모두 있습니다! 전부 읽을 시간이 없다면 제5장(고성능 인덱스 만들기)과 제6장(쿼리 성능 최적화)만큼은 꼭 꼼꼼히 읽어 보시길 권합니다.
- **[『MySQL 기술 내막』(MySQL Technology Insider, 중국어 도서)](https://book.douban.com/subject/24708143/)**: MySQL 스토리지 엔진을 깊이 이해하고 싶다면 이 책이 틀림없습니다!

![](../images/oss/github/javaguide/books/up-3d31e762933f9e50cc7170b2ebd8433917b.png)

영상으로는 동력노드(Dongliqiandian)의 중국어 교육 영상 [『MySQL 데이터베이스 튜토리얼 영상』](https://www.bilibili.com/video/BV1fx411X7BD) (중국어)을 볼 수 있습니다. 이 영상은 MySQL의 입문 지식을 거의 다 소개합니다.

또한 **[『MySQL은 어떻게 실행되는가』(중국어 도서)](https://book.douban.com/subject/35231266/)** 를 강력히 추천합니다. 면접 준비에 아주 적합한 내용입니다. 세부 사항까지 자세히 다루면서도 지루하지 않고, 내용이 정말 양심적입니다!

![](../images/oss/github/javaguide/csdn/20210703120643370.png)

## PostgreSQL

MySQL과 마찬가지로 PostgreSQL도 오픈소스이면서 무료이고 기능이 강력한 관계형 데이터베이스입니다. PostgreSQL의 슬로건은 "**세계에서 가장 진보한 오픈소스 관계형 데이터베이스**"입니다.

![](https://oss.javaguide.cn/github/javaguide/books/image-20220702144954370.png)

최근 몇 년 사이 PostgreSQL의 여러 신기능이 매우 훌륭해서, MySQL 대신 PostgreSQL을 사용하는 프로젝트가 점점 늘고 있습니다.

PostgreSQL을 써 볼지 아직 고민 중이라면 중국 Q&A 커뮤니티 즈후의 다음 토픽을 한번 보시길 권합니다: [PostgreSQL은 MySQL에 비해 어떤 장점이 있나요? - 즈후](https://www.zhihu.com/question/20010554) (중국어) .

### 『The Internals of PostgreSQL』

[『The Internals of PostgreSQL』(interdb.jp)](https://www.interdb.jp/pg/index.html)은 데이터베이스 객체의 논리적 구성과 물리적 구현, 프로세스와 메모리 아키텍처 등 PostgreSQL 내부의 동작 원리를 주로 소개합니다. 영어 온라인 문서로 무료로 볼 수 있습니다.

일을 막 시작했을 무렵 PostgreSQL을 써야 해서 내용의 약 1/3을 읽어 보았는데 꽤 괜찮다고 느꼈습니다.

![](../images/oss/github/javaguide/books/PostgreSQL-Guide.png)

### 『PostgreSQL 기술 내막: 쿼리 최적화 심층 탐구』

[『PostgreSQL 기술 내막: 쿼리 최적화 심층 탐구』(중국어 도서)](https://book.douban.com/subject/30256561/)는 PostgreSQL의 쿼리 최적화에 관한 몇 가지 기술 구현 세부 사항을 주로 다루며, PostgreSQL의 쿼리 옵티마이저를 깊이 있게 이해할 수 있게 해 줍니다.

![『PostgreSQL 기술 내막: 쿼리 최적화 심층 탐구』](../images/oss/github/javaguide/books/PostgreSQL-TechnologyInsider.png)

## Redis

**Redis는 C 언어로 개발된 데이터베이스**이지만, 기존 데이터베이스와 다른 점은 **Redis의 데이터는 메모리에 저장된다**는 것입니다. 즉 인메모리 데이터베이스이므로 읽기/쓰기 속도가 매우 빠르고, 그래서 Redis는 캐시 용도로 널리 쓰입니다.

Redis를 배우고 싶다면 아래 두 권을 강력히 추천합니다.

- [『Redis 설계와 구현』(중국어 도서)](https://book.douban.com/subject/25900156/): 주로 Redis 이론 지식 관련 내용으로 비교적 전면적입니다. 저는 이전에 위챗 공식계정에 이 책을 소개하는 글 [『7년 전, 24세에 Redis 명저를 출간하다』(중국어 글)](https://mp.weixin.qq.com/s?__biz=Mzg2OTA0Njk0OA==&mid=2247507030&idx=1&sn=0a5fd669413991b30163ab6f5834a4ad&chksm=cea1939df9d61a8b93925fae92f4cee0838c449534e60731cfaf533369831192e296780b32a6&token=709354671&lang=zh_CN&scene=21#wechat_redirect)을 쓴 적이 있습니다.
- [『Redis 핵심 원리와 실전』(중국어 도서)](https://book.douban.com/subject/26612779/): 소스 코드를 결합해 각종 자료구조와 고급 기능 같은 Redis의 중요한 지식 포인트를 분석합니다.

![『Redis 설계와 구현』과 『Redis 핵심 원리와 실전』](../images/oss/github/javaguide/books/redis-books.png)

또한 [『Redis 개발과 운영』(중국어 도서)](https://book.douban.com/subject/26971561/)도 아주 좋은 책입니다. 기초 소개와 일선 개발·운영 경험 공유가 모두 담겨 있습니다.

![『Redis 개발과 운영』](../images/oss/github/javaguide/books/redis-kaifa-yu-yunwei.png)
