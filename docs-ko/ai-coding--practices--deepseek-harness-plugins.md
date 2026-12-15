---
title: 설치할 만한 DeepSeek Harness 플러그인 10선
description: 실제 사용 경험을 바탕으로 실용성이 높은 DeepSeek Harness(DSH) 플러그인과 오픈소스 클라이언트 10가지를 골랐습니다. 터미널 멀티 백엔드 전환, 데스크톱 사이드바, 프롬프트 템플릿, 계획 주석, 협업 캔버스, 컨텍스트 분석, 모바일 이어 쓰기, Feishu/WeChat 봇, 원격 데스크톱, 플러그인 마켓을 다룹니다.
category: AI 코딩 실전
tag:
  - AI 코딩
  - DeepSeek Harness
  - 플러그인 추천
head:
  - - meta
    - name: keywords
      content: DeepSeek Harness,DSH,DSH플러그인,dsh-TUI,Better Sidebar,dsh-prompt,Plannotator,DrawAI,dsh-context,DSH Pocket,dsh-im,DSH Market
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai-coding/practices/deepseek-harness-plugins.md

얼마 전 DeepSeek Harness 플러그인을 몇 차례에 걸쳐 추천했고, 영상도 몇 편 찍었습니다.

최근 보름 동안은 DSH를 꽤 자주 썼습니다. 그 사용 경험을 바탕으로, 이번에는 괜찮다고 생각한 DSH 플러그인 10개를 한꺼번에 추천합니다.

이 플러그인들은 대부분의 상황을 다룹니다. 예를 들어 Agent와 함께 코드나 문서를 고치는 용도가 있고, DSH를 휴대폰이나 Feishu에 연결해서 컴퓨터에서 끝내지 못한 일을 이어서 처리하거나 동료와 함께 참여할 수 있게 해 주는 용도도 있습니다.

다만 플러그인을 소개하기 전에, 현재 가장 괜찮은 오픈소스 클라이언트 하나를 먼저 이야기하겠습니다. 정말 잘 만들었습니다.

## dsh-TUI: 오픈소스 터미널 클라이언트

[dsh-TUI](https://github.com/ccch1mneyyy/dsh-TUI)는 DeepSeek Harness의 오픈소스 터미널 클라이언트로, 하나의 터미널에서 DSH, Claude Code, Codex를 전환하며 코드 변경과 작업 진행 상황을 볼 수 있습니다.

화면 분할을 지원합니다. 메인 창에서 Agent와 대화하면서 수정 전후의 코드를 나란히 볼 수 있습니다. 여러 Agent가 함께 일할 때는 오른쪽 사이드바에 각 Agent가 맡은 작업과 현재 진행 상황이 나열됩니다. 하단 상태 표시줄에서는 컨텍스트가 얼마나 사용되었는지, 모델이 초당 몇 개의 Token을 생성하는지도 볼 수 있습니다.

![dsh-TUI 작업 영역 전체 모습. 가운데에는 재시도 로직의 코드 변경과 테스트 결과, 오른쪽에는 Agent와 작업 목록이 있다](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-tui-workspace-overview-f20d370b0944.png)

`/kernel`을 입력하면 사용할 도구를 고를 수 있습니다. Claude Code, Codex 등 다른 도구의 과거 대화 기록을 읽기 전용으로 가져오는 기능도 지원하며, 이후 프로젝트별로 세션을 검색하고 타임라인을 따라 다시 보고 싶은 지점으로 이동할 수 있습니다.

![dsh-TUI에서 DSH, Claude Code, Codex 세 가지 백엔드의 화면과 시작 페이지 비교](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-tui-backend-views-69def9097f0e.png)

주소: [**https://dshnav.com/plugins/ccch1mneyyy-dsh-tui**](https://dshnav.com/plugins/ccch1mneyyy-dsh-tui)

## Better Sidebar: 데스크톱 사이드바 워크벤치

[Better Sidebar](https://github.com/omdsh-dev/DSH-better-sidebar)는 DSH 데스크톱 앱의 사이드바 워크벤치로, Agent와 대화하면서 프로젝트 파일을 편집하고 이번 턴에서 Agent가 바꾼 내용을 확인할 수 있습니다.

대화 옆에서 바로 프로젝트 파일을 열어 Markdown을 직접 편집하고, 렌더링된 표와 Mermaid 순서도를 미리 볼 수 있습니다. 예를 들어 API 문서에 필드가 하나 잘못 적혀 있다면 사이드바에서 고친 뒤 바로 대화를 이어 가면 됩니다.

Git 탭에서는 두 가지 보기를 전환할 수 있습니다. 세션 보기는 Agent가 이번 턴에서 바꾼 내용만 따로 보여 주므로 어떤 파일을 고쳤는지 확인하기 좋습니다. 커밋을 준비할 때는 Git 보기에서 작업 영역 전체의 변경 중 스테이징된 것과 아직 스테이징되지 않은 것을 나누어 볼 수 있고, 아래에는 브랜치 라벨이 붙은 커밋 기록 그래프도 있습니다.

![Better Sidebar의 Git 탭. 스테이징 영역, 작업 영역 변경, 브랜치 라벨이 붙은 커밋 그래프](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-sidebar-git-1dfaa2161836.png)

주소: [**https://dshnav.com/plugins/omdsh-dev-dsh-better-sidebar**](https://dshnav.com/plugins/omdsh-dev-dsh-better-sidebar)

## dsh-prompt: 프롬프트 템플릿

[dsh-prompt](https://github.com/FeatherHunter/dsh-prompt)는 DSH용 프롬프트 템플릿 플러그인으로, 자주 쓰는 요구 사항을 저장해 두고 다른 세션에서도 바로 꺼내 쓸 수 있습니다.

자주 쓰는 프롬프트는 태그별로 분류해 입력창 옆에서 고를 수 있고, `/prompt`로 검색할 수도 있습니다. 선택하면 템플릿 문구가 먼저 입력창에 채워집니다. 예를 들어 주간 보고를 쓸 때는 기존 형식 요구 사항을 그대로 두고 "이번 주 지연된 항목은 따로 정리해 줘"라는 한 줄만 덧붙여 Agent에게 보내면 됩니다.

![DSH 입력창 옆에 펼쳐진 프롬프트 템플릿 패널. 템플릿 목록 아래에서 태그로 필터링할 수 있다](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-prompt-panel-4f2305a72c20.jpg)

주소: [**https://dshnav.com/plugins/featherhunter-dsh-prompt**](https://dshnav.com/plugins/featherhunter-dsh-prompt)

## Plannotator for DSH: 계획 주석과 리뷰

[Plannotator for DSH](https://github.com/backnotprop/plannotator/tree/main/apps/dsh-plugin)는 DSH용 계획 리뷰 플러그인으로, 방안에 문단 단위로 주석을 달아 Agent가 의견에 따라 해당 단계를 수정하게 할 수 있습니다.

예를 들어 마이그레이션 방안에 롤백 방법이 분명하게 적혀 있지 않다면, 그 단계를 선택하고 "이미 새 테이블에 기록된 데이터는 어떻게 처리하나요?"라는 주석을 남기면 됩니다. 주석은 해당 문단과 함께 Agent에게 전달되고, Agent는 이어서 계획을 수정합니다. 방안을 실행해도 된다고 판단하면 메모를 붙여 승인할 수도 있습니다.

![Plannotator에서 선택한 계획 문단과 그 옆의 주석 입력 상자](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/backnotprop-plannotator-dsh.png)

주소: [**https://dshnav.com/plugins/backnotprop-plannotator-dsh**](https://dshnav.com/plugins/backnotprop-plannotator-dsh)

## DrawAI: 사람과 AI가 함께 쓰는 캔버스

[DrawAI](https://github.com/fourzkw/dsh-drawai)는 DSH용 캔버스 플러그인으로, 사용자와 Agent가 같은 그림 위에서 노드를 고치고 연결선을 조정하며 함께 흐름을 분명하게 그릴 수 있습니다.

먼저 Agent에게 회의록을 바탕으로 흐름도를 그리게 한 뒤, 직접 위치를 옮기고 상자 안의 글을 고칠 수 있습니다. 아래 그림의 내보내기 분기처럼 확인 단계가 하나 빠졌다면, Agent에게 그 단계를 추가해 달라고 바로 요청해도 됩니다.

![DrawAI 작성자의 예시. "만족하십니까?"에서 내보내기와 계속 수정, 두 갈래로 이어지는 연결선](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-drawai-branches-7dfa94af3040.png)

완성한 그림은 PNG로 내보내 문서에 넣을 수 있고, 작업 영역의 `.drawai` 원본 파일을 남겨 두면 다음에 흐름이 바뀌었을 때 계속 편집할 수 있습니다.

주소: [**https://dshnav.com/plugins/fourzkw-dsh-drawai**](https://dshnav.com/plugins/fourzkw-dsh-drawai)

## dsh-context: 컨텍스트 사용량 분석

[dsh-context](https://github.com/bowenliang123/dsh-context)는 DSH용 컨텍스트 분석 플러그인으로, 요청마다 어떤 내용이 공간을 가장 많이 차지하는지, 그리고 컨텍스트가 어느 단계부터 길어졌는지 볼 수 있습니다.

**Total**은 현재 요청에서 무엇이 가장 많은 공간을 차지하는지 보여 줍니다. 아래 그림에서는 도구 결과가 컨텍스트의 약 54%를 차지합니다. 컨텍스트를 줄이고 싶다면 Agent가 어떤 파일이나 로그를 읽어 들였는지부터 살펴보면 됩니다.

![dsh-context의 Total 보기. 선택한 요청에서 도구 결과가 컨텍스트의 약 54%를 차지한다](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-context-total-2f2c43d708ee.png)

**Delta**는 이번 요청이 이전 단계보다 무엇이 늘었고 줄었는지 보여 줍니다. 다른 그림에서는 새로 늘어난 약 1.9k Token이 주로 어시스턴트 메시지에서 왔고, 도구 결과는 296 Token만 늘었습니다. 분류별 수치는 추정값이며, 특정 요청을 열면 서비스 제공자가 반환한 실제 사용량과 대조해 볼 수도 있습니다.

![다른 요청의 Delta 보기. 어시스턴트 메시지와 도구 결과가 각각 약 1.6k, 296 Token 늘어났다](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-context-delta-461df32118f1.png)

주소: [**https://dshnav.com/plugins/bowenliang123-dsh-context**](https://dshnav.com/plugins/bowenliang123-dsh-context)

## DSH Pocket: 휴대폰에서 세션 이어 가기

[DSH Pocket](https://github.com/shaobeichen/dsh-pocket)은 DSH용 모바일 접속 플러그인으로, 휴대폰 브라우저만으로 컴퓨터에서 진행 중인 세션을 이어서 처리할 수 있습니다.

컴퓨터의 Agent가 결과를 내놓으면 휴대폰으로 바로 볼 수 있습니다. 아래 그림처럼 휴대폰에서 추가 질문을 한 줄 보내면, 컴퓨터 앞으로 돌아왔을 때 원래 대화에서 그 메시지를 확인할 수 있습니다.

두 기기가 같은 Wi-Fi에 연결되어 있으면 로컬 네트워크로 접속하고, 외출했을 때는 필요에 따라 비밀번호가 걸린 공용 네트워크 접속을 켤 수도 있습니다. 두 방식 모두 컴퓨터의 DSH가 계속 실행 중이어야 합니다.

![DSH Pocket 작성자가 보여 준 기기 간 세션. 휴대폰과 컴퓨터 모두 공용 네트워크를 언제 켤지에 관한 같은 추가 질문을 표시하고 있다](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-pocket-sync-e9da605ab55a.jpg)

주소: [**https://dshnav.com/plugins/shaobeichen-dsh-pocket**](https://dshnav.com/plugins/shaobeichen-dsh-pocket)

## dsh-im: 멀티 플랫폼 챗봇

[dsh-im](https://github.com/xmanrui/dsh-im)은 DSH용 챗봇 플러그인으로, Feishu, WeChat, DingTalk에서 로컬 컴퓨터의 Agent에게 작업을 맡기고 결과를 받을 수 있습니다.

전에 영상을 찍을 때 Feishu 봇에게 할 일 세 개를 담당자별로 묶어 달라고 했더니 카드 하나로 답했고, 각 항목의 마감 시간도 그대로 유지되었습니다.

![DSH-IM 설정 화면. Feishu 봇 연동, 작업 영역, 모델 설정이 표시되어 있다](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-im-robot-settings-b387dc19c6e6.png)

Feishu 그룹에서 봇을 @ 하면 기본적으로 그 메시지 아래에 스레드가 열립니다. 이후 추가 질문은 같은 DSH 세션을 이어서 쓰므로, 누군가의 마감 시간이 바뀌었다면 동료가 원래 스레드에서 바로 내용을 보충할 수 있습니다.

주소: [**https://dshnav.com/plugins/xmanrui-dsh-im**](https://dshnav.com/plugins/xmanrui-dsh-im)

## dsh-crossdesk-sidebar: 원격 데스크톱 제어

[dsh-crossdesk-sidebar](https://github.com/kunkundi/crossdesk/blob/5a4b13773029e9606b39535b9fe6952c7abf43e7/apps/mcp/integrations/deepseek-harness/README.md)는 DSH 데스크톱 앱용 원격 데스크톱 플러그인으로, 대화 옆에서 원격 컴퓨터의 화면을 보거나 Agent에게 그 컴퓨터를 조작하도록 권한을 줄 수 있습니다.

동료의 소프트웨어 오류를 조사해 줄 때, 권한을 받은 컴퓨터에 연결하면 동료가 어떤 버튼을 눌렀는지, 팝업 창에 무슨 내용이 적혀 있었는지 볼 수 있습니다.

![CrossDesk의 기기 연결 화면과 최근 연결한 컴퓨터](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/kunkundi-crossdesk-mcp.webp)

Agent가 조작해야 할 때는 원격에서 클릭하거나 입력하도록 따로 권한을 줄 수 있고, 언제든 일시 중지하고 직접 이어받을 수도 있습니다. 사용이 끝나면 연결을 끊어야 합니다. 사이드바를 접어도 연결은 유지됩니다.

주소: [**https://dshnav.com/plugins/kunkundi-crossdesk-mcp**](https://dshnav.com/plugins/kunkundi-crossdesk-mcp)

## DSH Market: AI 검색을 지원하는 플러그인 마켓

[DSH Market](https://github.com/dsh-market/dsh-market)은 DSH의 커뮤니티 플러그인 마켓으로, 이름으로 플러그인을 찾을 수도 있고 필요한 것을 한 문장으로 설명해 AI가 골라 주게 할 수도 있습니다.

AI 검색을 켜면 마켓은 DSH에 설정해 둔 모델로 플러그인을 골라 줍니다. 예를 들어 "다음에 대화할 때도 내가 한 말을 기억해 줬으면 좋겠다"라고 검색하면 여러 세션에 걸쳐 기억을 유지하는 플러그인 몇 가지를 찾을 수 있습니다.

![DSH Market 작성자의 예시. 세션 간 기억이 필요하다는 요구를 한 문장으로 설명하자 검색 결과에 후보 플러그인 몇 개가 나열되었다](https://oss.javaguide.cn/projects/mark-dsh-picks/plugin-intros/dsh-plugin-picks-2026-12-05-market-ai-search-42b7b743649d.png)

검색 결과에는 각 프로젝트의 소개와 스크린샷이 나열됩니다. 적합해 보이는 것이 여러 개라면 일단 즐겨찾기에 담아 두었다가, 나중에 각각 기억을 어떻게 저장하고 읽어 오는지 비교해 보세요.

주소: [**https://dshnav.com/plugins/dsh-market-dshmarket**](https://dshnav.com/plugins/dsh-market-dshmarket)

## 정리

이 DSH 플러그인들은 크게 두 가지 문제를 해결합니다. 하나는 사용자와 Agent가 함께 일하기 편하게 해 주는 것으로, 대화 옆에서 코드 변경을 확인하고, 계획에 주석을 달고, 흐름도를 함께 고치는 일이 여기에 속합니다. 다른 하나는 장소를 바꿔서도 일을 이어 갈 수 있게 해 주는 것입니다. 컴퓨터를 떠나 있을 때는 휴대폰으로 추가 질문을 하고, 동료의 참여가 필요하면 Feishu 그룹에서 바로 논의할 수 있습니다.

용도별로 더 많은 플러그인을 비교하고 싶다면 [DeepSeek Harness 플러그인 디렉터리](https://dshnav.com/)에서 각 플러그인이 어떤 일에 적합한지, 설치 전에 어떤 조건을 갖춰야 하는지 확인해 보세요.
