---
title: GitHub 실용 팁 정리
description: 개인 프로필 페이지, 프로젝트 배지, 코드 읽기, GitHub Actions, Explore/Trending, 오픈소스 협업 효율화 방법 등 GitHub를 효율적으로 사용하는 팁을 모았습니다.
category: 개발 도구
tag:
  - Git
head:
  - - meta
    - name: keywords
      content: GitHub 팁,개인 프로필,README,통계 정보,오픈소스 기여,GitHub Actions,코드 읽기
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/tools/git/github-tips.md

GitHub는 단순한 코드 호스팅 플랫폼이 아닙니다. 개발자에게 GitHub는 프로젝트 소개, 코드 읽기, 오픈소스 협업, 자동화 빌드, 개인 프로필 페이지의 역할을 동시에 합니다. 이 글에서는 비교적 실용적인 GitHub 사용 팁을 정리합니다.

## 클릭 한 번으로 GitHub 이력서와 GitHub 연간 리포트 생성하기

[https://resume.github.io/](https://resume.github.io/) 사이트에서 클릭 한 번으로 온라인 GitHub 이력서를 생성할 수 있습니다.

다만 이력서에 GitHub 링크를 넣을지는 계정의 내용 수준에 따라 판단해야 합니다. 완성도 있는 프로젝트, 꾸준한 유지보수 기록, 명확한 README, 비교적 규범에 맞는 커밋 히스토리가 있다면 GitHub 링크가 가산점이 됩니다. 반면 빈 저장소나 임시로 만든 연습 코드뿐이라면 굳이 넣을 필요가 없습니다. 생성된 결과는 아래 그림과 같습니다.

![GitHub 이력서](https://oss.javaguide.cn/2020-11/image-20201108192205620.png)

<https://www.githubtrends.io/wrapped> 사이트에서는 GitHub 개인 연간 리포트를 생성할 수 있습니다. 이 리포트에는 한 해 동안의 프로젝트 기여 현황, 가장 많이 사용한 프로그래밍 언어, 상세한 기여 정보가 나열됩니다.

![](https://oss.javaguide.cn/github/dootask/image-20211226144607457.png)

## GitHub 프로필 홈 꾸미기

GitHub는 현재 개인 프로필 페이지에 원하는 내용을 직접 꾸며 표시하는 기능을 지원합니다. 표시 결과는 아래 그림과 같습니다.

![개인화된 프로필 홈 표시 결과](https://oss.javaguide.cn/java-guide-blog/image-20210616221212259.png)

이렇게 만드는 방법은 아주 간단합니다. GitHub 계정 이름과 같은 이름의 저장소를 만든 다음 `README.md`의 내용을 원하는 대로 작성하면 됩니다.

프로필 페이지에 표시되는 내용이 바로 이 `README.md`의 내용입니다(_Markdown 문법을 모르신다면 5분 정도 벽을 보고 반성하고 오세요_).

![GitHub 계정과 같은 이름의 저장소 만들기](https://oss.javaguide.cn/java-guide-blog/image-20201107110309341.png)

이 기능은 얼마든지 화려하게 활용할 수 있습니다! 예를 들어 [github-readme-stats](https://hellogithub.com/periodical/statistics/click/?target=https://github.com/anuraghazra/github-readme-stats) 오픈소스 프로젝트를 사용하면 README에 동적으로 생성되는 GitHub 통계 정보를 표시할 수 있습니다. 표시 결과는 아래 그림과 같습니다.

![github-readme-stats로 동적으로 생성한 GitHub 통계 정보](https://oss.javaguide.cn/java-guide-blog/image-20210616221312426.png)

프로필 홈 꾸미기에 대해서는 더 자세히 다루지 않겠습니다. 관심 있는 분들은 직접 찾아보시기 바랍니다.

## 프로젝트 배지 커스터마이징

GitHub에서 보이는 프로젝트 배지는 모두 [https://shields.io/](https://shields.io/) 사이트에서 생성한 것입니다. 제 JavaGuide 프로젝트의 배지는 아래 그림과 같습니다.

![프로젝트 배지](https://oss.javaguide.cn/2020-11/image-20201107143136559.png)

또한 정적 배지뿐 아니라, shield.io는 프로젝트의 상태를 동적으로 읽어 해당 배지를 생성할 수도 있습니다.

![프로젝트 배지 커스터마이징](https://oss.javaguide.cn/2020-11/image-20201107143502356.png)

프로젝트 상태를 나타내도록 생성한 배지는 아래 그림과 같습니다.

![프로젝트 상태를 나타내는 배지](https://oss.javaguide.cn/2020-11/image-20201107143752642.png)

## 프로젝트에 기여 현황 차트 자동으로 추가하기

repobeats 도구를 사용하면 아래 그림과 같은 프로젝트 기여 현황 요약 차트를 GitHub 프로젝트에 추가할 수 있습니다.

![](https://oss.javaguide.cn/github/dootask/repobeats.png)

주소: <https://repobeats.axiom.co/> .

## GitHub 이모지

![GitHub 이모지](https://oss.javaguide.cn/2020-11/image-20201107162254582.png)

GitHub에서 이모지를 사용하고 싶다면 여기서 찾아보면 됩니다: [www.webfx.com/tools/emoji-cheat-sheet/](https://www.webfx.com/tools/emoji-cheat-sheet/).

![온라인 GitHub 이모지](https://oss.javaguide.cn/2020-11/image-20201107162432941.png)

## GitHub 프로젝트 소스 코드를 효율적으로 읽기

GitHub Codespaces는 VS Code와 비슷한 온라인 개발 환경을 제공하므로, 잠깐 코드를 읽거나 디버깅하거나 오픈소스 프로젝트에 빠르게 참여할 때 적합합니다. 다만 규모가 큰 프로젝트이거나 로컬 서비스 의존성이 필요한 프로젝트라면, 로컬에 clone해서 익숙한 IDE로 읽고 디버깅하는 편이 좋습니다.

자주 쓰는 GitHub 프로젝트 소스 코드 읽기 방법 몇 가지를 간단히 소개합니다.

### Chrome 확장 프로그램 Octotree

이미 너무 많이 알려진 방법이지만, 제가 가장 좋아하는 방식입니다. Octotree를 설치하면 웹 페이지 사이드바에 프로젝트가 트리 구조로 표시되어, IDE에서 소스 코드를 읽는 듯한 느낌을 줍니다.

![Chrome 확장 프로그램 Octotree](https://oss.javaguide.cn/2020-11/image-20201107144944798.png)

### Sourcegraph

프로젝트를 로컬에 clone하고 싶지 않을 때는 Sourcegraph 같은 코드 검색·열람 도구를 사용할 수도 있습니다. Sourcegraph는 저장소 간 코드 검색, 참조 이동 등의 기능을 지원하므로 대형 프로젝트를 읽을 때 꽤 도움이 됩니다.

이 확장 프로그램을 설치하면 프로젝트 메인 페이지에 아래 그림과 같은 작은 아이콘이 추가됩니다. 이 아이콘을 클릭하면 온라인으로 프로젝트 소스 코드를 읽을 수 있습니다.

![](https://oss.javaguide.cn/2020-11/image-20201107145749659.png)

Sourcegraph로 코드를 읽으면 아래와 같은 모습입니다. 마찬가지로 코드를 트리 구조로 보여 주며, 클래스 간 이동도 지원합니다.

![](https://oss.javaguide.cn/2020-11/image-20201107150307314.png)

### 프로젝트를 로컬에 클론하기

먼저 프로젝트를 로컬에 클론한 다음 선호하는 IDE로 읽는 방법입니다. 프로젝트를 깊이 이해하고 싶다면 이 방식을 가장 먼저 선택하세요.

```bash
git clone https://github.com/Snailclimb/JavaGuide.git
```

## GitHub 기능 확장하기

**Enhanced GitHub**를 사용하면 GitHub를 더 편리하게 쓸 수 있습니다. 이 브라우저 확장 프로그램은 저장소 크기와 파일 크기를 표시해 주고, 개별 파일을 빠르게 다운로드하는 기능도 지원합니다.

![](https://oss.javaguide.cn/2020-11/image-20201107160817672.png)

## Markdown 파일의 목차 자동 생성하기

Markdown 파일에 목차를 만들고 싶다면 VS Code의 **Markdown Preview Enhanced** 같은 확장 프로그램을 사용하면 됩니다.

생성된 목차는 아래 그림과 같습니다. 목차의 링크를 클릭하면 글의 해당 위치로 바로 이동할 수 있어 읽기 경험이 좋아집니다.

![](<https://oss.javaguide.cn/2020-11/iShot2020-11-07%2016.14.14%20(1).png>)

다만 현재는 GitHub가 Markdown 파일의 목차를 자동으로 생성해 줍니다. 페이지의 목차 버튼을 눌러 펼쳐야 한다는 점만 다릅니다.

![](https://oss.javaguide.cn/github/cosy/image-20211227093215005.png)

## GitHub Explore 잘 활용하기

GitHub에 내장된 Explore는 매우 강력하고 유용한 기능으로, 프로젝트와 토픽, 기술 트렌드를 발견하는 데 적합합니다.

간단히 말해 GitHub Explore는 다음과 같은 서비스를 제공합니다.

1. 개인의 관심사에 맞춰 프로젝트를 추천해 줍니다.
2. GitHub Topics는 일부 프로젝트를 카테고리/주제별로 분류해 모아 둔 것입니다. 예를 들어 [Data visualization](https://github.com/topics/data-visualization)에는 데이터 시각화 관련 오픈소스 프로젝트가, [Awesome Lists](https://github.com/topics/awesome)에는 Awesome 시리즈 저장소가 모여 있습니다.
3. GitHub Trending에서는 최근 인기 있는 오픈소스 프로젝트를 볼 수 있으며, 언어와 기간별로 필터링할 수 있습니다.
4. GitHub Collections는 즐겨찾기 모음집과 비슷합니다. 예를 들어 [Teaching materials for computational social science](https://github.com/collections/teaching-computational-social-science) 컬렉션에는 컴퓨터 관련 강의 오픈소스 자료가, [Learn to Code](https://github.com/collections/learn-to-code) 컬렉션에는 프로그래밍 학습에 도움이 되는 저장소가 모여 있습니다.
5. ……

![](https://oss.javaguide.cn/github/javaguide/github-explore.png)

## GitHub Actions는 강력합니다

GitHub Actions는 GitHub에 내장된 자동화 플랫폼이라고 간단히 이해하면 됩니다. GitHub Actions를 사용하면 GitHub에서 바로 빌드, 테스트, 배포, 의존성 스캔, 예약 작업 등을 처리할 수 있습니다.

GitHub Actions에 대한 자세한 소개는 롼이펑 선생님이 쓴 [GitHub Actions 입문 튜토리얼(중국어 글)](https://www.ruanyifeng.com/blog/2019/09/getting-started-with-github-actions.html) 을 추천합니다.

GitHub Actions에는 공식 마켓플레이스가 있으며, 다른 사람이 올린 Actions가 많이 있어 바로 재사용할 수 있습니다.

![](https://oss.javaguide.cn/github/javaguide/image-20211227100147433.png)

## 마치며

GitHub 팁을 한 번에 전부 기억할 필요는 없습니다. 프로필 페이지, 프로젝트 배지, 코드 읽기, Explore/Trending, GitHub Actions 정도만 먼저 활용해 보아도 일상적인 대부분의 상황을 커버할 수 있습니다.

참고로 이 글에서는 GitHub 검색 문법을 자세히 다루지 않았습니다. 실제로는 키워드 검색, 언어 필터, Star 수 정렬, 업데이트 시간 필터 같은 것이 복잡한 문법을 외우는 것보다 훨씬 자주 쓰입니다.
