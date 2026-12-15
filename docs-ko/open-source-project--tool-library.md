---
title: Java 자주 쓰는 오픈소스 유틸리티 라이브러리
description: Java 오픈소스 유틸리티 라이브러리 추천. Lombok, Guava, Jackson, Hibernate Validator, Tika, PDFBox 등 자주 쓰는 의존성을 다룹니다.
category: 오픈소스 프로젝트
icon: "mdi:library-outline"
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/open-source-project/tool-library.md

이 페이지에는 Maven 또는 Gradle로 코드에 의존성을 추가해 사용하는 Java 라이브러리를 모았습니다. 별도로 설치하거나 배포해야 하는 GUI, CLI, 관리 플랫폼은 [개발 도구](open-source-project--tools.md)에 정리했습니다.

## 기본 유틸리티

- [Lombok](https://github.com/rzwitserloot/lombok): 애너테이션으로 `getter`, `setter`, `equals`, `hashCode`, `toString`, 생성자, 로그 필드 등 반복적인 보일러플레이트 코드를 생성합니다. 컴파일 시점 애너테이션 처리에 의존하므로, 팀에서 사용하기 전에 IDE 플러그인과 빌드 설정을 통일해야 합니다.
- [Guava](https://github.com/google/guava "guava"): Google이 관리하는 Java 핵심 라이브러리로, `Multimap`, `Multiset`, `BiMap`, 불변 컬렉션과 I/O, 해시, 문자열 처리 등의 유틸리티를 제공합니다.
- [Hutool](https://github.com/looly/hutool "hutool"): 파일, 문자열, 날짜, 암호화, 캐시, 로그 등 일반적인 작업을 아우르는 종합 Java 유틸리티 라이브러리입니다. 모듈이 많으므로 실제 필요에 따라 골라서 추가하는 것이 좋으며, 모든 문제의 기본 해답으로 여기지 않는 것이 좋습니다.

## JSON 처리

- [Jackson Databind](https://github.com/FasterXML/jackson-databind): Jackson의 범용 데이터 바인딩 모듈로, JSON과 Java 객체 사이의 변환에 사용합니다. 업그레이드할 때는 Jackson BOM과 보안 공지를 함께 확인하고, 모듈 버전이 섞이지 않도록 주의해야 합니다.
- [Gson](https://github.com/google/gson): Google이 오픈소스로 공개한 Java JSON 직렬화/역직렬화 라이브러리입니다. API가 단순하고 의존성 규모가 작은 환경에 적합합니다.

## 파라미터 검증

- [Hibernate Validator](https://github.com/hibernate/hibernate-validator): Jakarta Validation의 참조 구현체로, 애너테이션을 통해 필드, 메서드 파라미터, 반환값에 대한 제약 조건을 선언할 수 있습니다.

## 문제 진단과 성능 최적화

- [Arthas](https://github.com/alibaba/arthas "arthas"): 알리바바가 오픈소스로 공개한 Java 진단 도구로, 실행 중인 Java 애플리케이션을 실시간으로 모니터링하고 진단할 수 있습니다. 시작 과정에서의 리소스 소모와 로딩 시간을 포함해 애플리케이션의 성능 문제를 분석하는 다양한 명령과 기능을 제공합니다.
- [Async Profiler](https://github.com/async-profiler/async-profiler): 오버헤드가 낮은 비동기 Java 성능 분석 도구로, 애플리케이션의 성능 데이터를 수집하고 분석하는 데 사용합니다.

## 파일 및 미디어 처리

### 문서 파싱

- [Tika](https://github.com/apache/tika): Apache Tika 툴킷은 PPT, XLS, PDF 등 1,000가지가 넘는 파일 형식에서 메타데이터와 텍스트 콘텐츠를 감지하고 추출할 수 있습니다.

### 이미지 및 미디어 메타데이터

- [TwelveMonkeys ImageIO](https://github.com/haraldk/TwelveMonkeys): Java ImageIO에 더 많은 이미지 포맷 플러그인과 확장을 추가합니다. TIFF, WebP, PSD 등의 포맷을 읽어야 하는 경우에 적합합니다.
- [metadata-extractor](https://github.com/drewnoakes/metadata-extractor): 이미지, 비디오, 오디오에서 EXIF, IPTC, XMP, ICC 등의 메타데이터를 추출합니다.

### Excel

- [FastExcel](https://github.com/fast-excel/fastexcel): Java용 고성능, 저메모리 Excel 읽기/쓰기 도구입니다.
- [Excel Spring Boot Starter](https://github.com/pig-mesh/excel-spring-boot-starter): FastExcel을 기반으로 구현한 Spring Boot Starter로, Excel 읽기/쓰기 작업을 간소화합니다.

### PDF

단순한 PDF 생성이 필요하다면 OpenPDF를, 파싱·변환·텍스트 추출이 필요하다면 Apache PDFBox를 선택할 수 있습니다. iText는 기능이 더 풍부하지만 커뮤니티 버전이 AGPL 라이선스를 따르므로, 비공개 상용 프로젝트에서는 상용 라이선스 구매 여부를 검토해야 합니다.

- [x-easypdf](https://gitee.com/dromara/x-easypdf): PDFBox와 FOP를 기반으로 한 PDF 생성 프레임워크로, PDF 내보내기와 편집을 지원하며 일반적인 문서 생성 시나리오에 적합합니다.
- [iText](https://github.com/itext/itext7): PDF 문서를 생성, 편집, 개선하기 위한 Java 라이브러리입니다. 커뮤니티 버전은 AGPL 라이선스를 따르므로, 비공개 상용 프로젝트에서는 보통 상용 라이선스를 구매해야 합니다.
- [OpenPDF](https://github.com/LibrePDF/OpenPDF): LGPL/MPL 이중 라이선스를 따르는 PDF 라이브러리로, iText의 초기 버전에서 발전했습니다. 일반적인 PDF 생성 및 편집 요구에 적합합니다.
- [Apache PDFBox](https://github.com/apache/pdfbox): Apache 라이선스를 따르며 PDF 생성, 파싱, 변환, 텍스트 추출을 지원합니다. 기능은 완전하지만 API 학습 비용이 상대적으로 높습니다.
- [Apache FOP](https://github.com/apache/xmlgraphics-fop): XSL-FO(Extensible Stylesheet Language Formatting Objects)를 PDF 등의 출력 형식으로 변환하는 데 사용합니다.

## 문자 메시지와 이메일

- [SMS4J](https://github.com/dromara/SMS4J): 문자 메시지 통합 프레임워크로, 여러 SMS SDK를 연동할 때의 번거로운 과정을 해결합니다.
- [Simple Java Mail](https://github.com/bbottema/simple-java-mail): 가벼운 Java 메일 라이브러리로, 첨부 파일, 이미지 삽입, 서명, 암호화 등의 메일 시나리오를 지원합니다.

## 암호학

- [Bouncy Castle for Java](https://github.com/bcgit/bc-java): Bouncy Castle의 Java 배포판으로, 암호 알고리즘, 인증서, CMS, OpenPGP 등의 기능을 제공합니다. 암호학 구현은 직접 조합해서 만들면 안 되며, 사용할 때는 프로젝트 라이선스, 컴플라이언스 요구사항, 보안 업데이트를 고려해 버전을 평가해야 합니다.

## 기타

- [oshi](https://github.com/oshi/oshi "oshi"): JNA 기반으로 Java 언어에서 사용할 수 있는 (네이티브) 운영체제 및 하드웨어 정보 라이브러리입니다.
- [ip2region](https://github.com/lionsoul2014/ip2region): 오프라인 IP 주소 위치 조회 라이브러리로, 다양한 언어의 조회 클라이언트와 컴팩트한 데이터 파일을 제공합니다. IP 위치 조회 결과에는 정확도의 한계가 있으므로, 신원 확인이나 컴플라이언스 판단의 유일한 근거로 삼아서는 안 됩니다.
- [agrona](https://github.com/real-logic/agrona): Java 고성능 데이터 구조(`Buffers`, `Lists`, `Maps`, `Scalable Timer Wheel` 등)와 유틸리티 메서드를 제공합니다.
