---
title: Java 우수 오픈소스 빅데이터 프로젝트
description: Java 우수 오픈소스 빅데이터 프로젝트 추천으로, Hadoop, Spark, Flink, Beam, SeaTunnel, Iceberg, Hudi, Paimon 등 컴퓨팅, 스토리지, 통합, 레이크하우스 프로젝트를 다룹니다.
category: 오픈소스 프로젝트
icon: "mdi:database-search-outline"
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/open-source-project/big-data.md

빅데이터 프로젝트는 컴퓨팅, 스토리지, 데이터 통합, 레이크하우스에 걸쳐 있으므로 "어느 쪽이 더 인기 있는가"만으로 일률적으로 비교해서는 안 됩니다. 먼저 해결할 문제를 정한 다음 해당 계층의 프로젝트를 선택하세요.

## 분산 컴퓨팅

- [Apache Hadoop](https://github.com/apache/hadoop): 분산 스토리지와 배치 처리 생태계의 기반 프로젝트로, HDFS, MapReduce, YARN 등의 핵심 모듈을 포함합니다.
- [Apache Spark](https://github.com/apache/spark): 대규모 데이터 처리를 위한 통합 분석 엔진으로, 배치 처리, 스트림 처리, SQL, 머신러닝 등의 시나리오를 아우릅니다.
- [Apache Flink](https://github.com/apache/flink): 유한 및 무한 데이터 스트림을 위한 상태 기반(Stateful) 컴퓨팅 프레임워크로, 실시간 데이터 처리와 스트림·배치 통합 작업에 자주 쓰입니다.
- [Apache Beam](https://github.com/apache/beam): 배치 처리와 스트림 처리 작업을 통일되게 기술하는 프로그래밍 모델로, 서로 다른 Runner를 통해 같은 Pipeline을 Flink, Spark 등의 엔진에서 실행할 수 있습니다.
- [Apache Storm](https://github.com/apache/storm): 분산 실시간 컴퓨팅 시스템으로, 초기 스트림 처리 아키텍처를 이해하기에 적합합니다. 새 프로젝트의 기술을 선택할 때는 Flink 및 Spark Structured Streaming과 함께 비교해 보길 권장합니다.

## 분산 스토리지

- [Apache HBase](https://github.com/apache/hbase): Hadoop 생태계 위에 구축된 분산 컬럼형 스토리지로, 대규모 랜덤 읽기/쓰기가 필요한 시나리오에 적합합니다.

## 데이터 통합

- [Apache SeaTunnel](https://github.com/apache/seatunnel): 분산 대용량 데이터 통합 도구로, 다양한 데이터 소스 커넥터를 제공하며 오프라인 동기화와 실시간 동기화에 사용할 수 있습니다.
- [Flink CDC](https://github.com/apache/flink-cdc): Flink 기반의 스트리밍 데이터 통합 도구로, 데이터베이스 변경을 캡처해 실시간 데이터 파이프라인을 구축하는 데 적합합니다.
- [Apache Flume](https://github.com/apache/flume): 로그 데이터를 수집, 집계, 전송하는 분산 시스템입니다. 유지보수는 계속되고 있지만 주로 전통적인 로그 수집 시나리오를 대상으로 하므로, 새 프로젝트의 기술을 선택할 때는 Kafka Connect, SeaTunnel 등의 방안과 함께 평가해야 합니다.

## 레이크하우스 테이블 포맷

- [Apache Iceberg](https://github.com/apache/iceberg): 대규모 분석 데이터셋을 위한 오픈 테이블 포맷으로, Schema 진화, 파티션 진화, 스냅샷 등의 기능을 지원합니다.
- [Apache Hudi](https://github.com/apache/hudi): 데이터 레이크를 위한 증분 처리 플랫폼으로, 갱신, 삭제, 변경 스트림, 증분 쿼리를 강조합니다.
- [Apache Paimon](https://github.com/apache/paimon): 실시간 레이크하우스를 위한 테이블 포맷으로, Flink와 Spark의 스트림·배치 읽기/쓰기를 지원하며 실시간 갱신 능력을 중시하는 시나리오에 적합합니다.
