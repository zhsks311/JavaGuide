---
title: "AI 음성 기술 상세 해설: ASR, TTS부터 실시간 음성 Agent의 엔지니어링 적용까지"
description: AI 음성 시스템의 엔지니어링 파이프라인을 설명합니다. 오디오 수집, VAD, ASR, LLM, TTS, 스트리밍 재생, 인터럽트 처리, 저지연 최적화는 물론 클라우드 API, 로컬 모델, 클라우드-엣지 하이브리드 선택 기준까지 다룹니다.
category: AI 애플리케이션 개발
head:
  - - meta
    - name: keywords
      content: AI 음성,ASR,TTS,VAD,실시간 음성 Agent,Speech to Speech,음성 인식,음성 합성,클라우드-엣지 하이브리드,Realtime API
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/ai/system-design/ai-voice.md

안녕하세요, 샤오 G입니다.

많은 개발자가 처음 AI 음성 애플리케이션을 만들 때 머릿속에 떠올리는 파이프라인은 대개 이렇습니다. 사용자가 말하면 텍스트로 변환하고, 그것을 대규모 모델에 넘긴 뒤, 답변을 다시 음성으로 재생합니다.

듣기에는 세 번의 호출일 뿐입니다. **ASR -> LLM -> TTS**.

하지만 프로덕션 환경으로 가져가면 문제가 곧바로 나타납니다. 사용자가 아직 말을 끝내지 않았는데 시스템이 끝났다고 오판하고, 사용자가 끼어들려 해도 AI는 제 할 말만 계속 읽습니다. 회의실의 에어컨 소리와 키보드 소리 때문에 ASR이 엉뚱하게 받아 적기 시작하고, 네트워크가 조금만 흔들려도 다운링크 오디오가 뚝뚝 끊깁니다. 텍스트 답변은 멀쩡해 보이는데 음성 상호작용은 한 박자 느린 전화 상담원 같습니다.

텍스트 Agent에 마이크와 스피커를 연결하면 말할 수 있는 Demo는 얻을 수 있습니다. 하지만 프로덕션 시스템은 실시간 오디오, 음성 모델, 대화 상태, 클라우드와 엣지의 협업까지 처리해야 합니다.

이 글에서는 먼저 ASR, TTS, VAD가 각각 무엇을 담당하는지 설명한 다음, interview-guide 프로젝트를 바탕으로 오디오 수집, 스트리밍 전송, 재생 큐, 상태 머신을 다룹니다. 마지막으로 클라우드 API, 로컬 모델, 클라우드-엣지 하이브리드 방식이 각각 어떤 상황에 적합한지 살펴봅니다.

## 용어 설명

읽을 때 혼동이 없도록 이 글에 나오는 핵심 용어를 먼저 정리합니다.

- **엣지** = 클라이언트(브라우저/앱). 사용자 기기에서 동작하는 프런트엔드 코드를 가리킵니다.
- **Barge-in** = 인터럽트/끼어들기. 대규모 모델이 응답하는 도중에 사용자가 직접 AI의 발화를 중단시키는 것을 말합니다.
- **증분 결과** = 스트리밍 출력 = partial results. ASR이 실시간으로 반환하는 중간 인식 결과를 가리킵니다.
- **캐스케이드 방식** = ASR + LLM + TTS를 단계별로 직렬 연결한 아키텍처
- **네이티브 Realtime API** = 실시간 멀티모달 음성 인터페이스. 일반적으로 오디오를 입력받아 오디오를 출력하며, 텍스트 이벤트와 도구 호출 이벤트를 함께 출력할 수도 있습니다.

## AI 음성 시스템은 대체 어떤 문제를 해결하는가?

먼저 우리가 정확히 어떤 문제를 풀려는 것인지 분명히 해 두겠습니다.

음성 Agent는 실시간 협업 시스템에 더 가깝습니다. 사용자가 말하는 동안 시스템은 이해, 생성, 재생을 동시에 수행해야 합니다. 텍스트 대화와 비교하면 음성에는 몇 가지 차원이 더 있습니다.

- **실시간성**: 사용자가 말하는 순간부터 시스템이 작업을 시작해야 하며, 말이 끝나기를 기다렸다가 반응해서는 안 됩니다.
- **멀티모달 정보**: 말투, 멈춤, 감정은 텍스트에서는 모두 사라집니다.
- **인터럽트 능력**: 사람은 대화 중에 서로 끼어들 수 있으므로 기계도 이를 지원해야 합니다.
- **엔드 투 엔드 지연**: 텍스트 채팅에서 1초 느린 것은 참을 수 있지만, 음성에서 1초 느리면 상대가 "반응이 없다"고 느낍니다.

시중의 음성 상호작용은 크게 두 가지로 나뉩니다.

1. **명령형 음성 비서**: 스마트홈과 차량 제어에서 흔히 볼 수 있습니다. 사용자가 "에어컨 켜 줘"라고 말하면 시스템은 음성을 미리 정의된 의도와 기기 명령에 매핑합니다. Siri, 샤오아이 퉁쉐 같은 제품도 개방형 질의응답 기능을 붙이고 있으므로 단순히 고정 메뉴 방식으로 분류할 수는 없습니다.
2. **대규모 모델 음성 Agent**: 개방형 질문을 이해하고, 도구를 호출하며, 여러 턴에 걸쳐 대화를 이어 갈 수 있습니다. "지난주 그 API 타임아웃이 어떻게 된 건지 좀 봐 줘"라고 물으면 의도를 이해하고, 컨텍스트를 검색하고, 답변을 생성하고, 음성으로 다시 확인까지 주고받아야 합니다.

두 유형은 엔지니어링의 중심이 크게 다릅니다. 이 글에서는 대규모 모델 음성 Agent의 엔지니어링 적용을 다룹니다.

## 음성 인식(ASR)은 어떻게 소리를 텍스트로 바꾸는가?

ASR(Automatic Speech Recognition)은 얼핏 "오디오를 넣으면 텍스트가 나오는" 것처럼 보이지만, 그 뒤에는 최소 세 가지 판단이 들어 있습니다.

1. 이 오디오가 어떤 글자를 말하고 있는가.
2. 그 글자들을 어떻게 단어와 문장으로 나눌 것인가.
3. 문장부호, 숫자, 영어, 기술 용어를 어떻게 정규화할 것인가.

예를 들어 사용자가 "Java 21의 가상 스레드 좀 찾아 줘"라고 말하면, ASR은 한국어, 영어, 숫자, 기술 용어를 한꺼번에 인식해야 합니다. 만약 "자바 이십일의 가상 쓰레드"처럼 잘못 인식하면, 뒤의 LLM이 아무리 강력해도 먼저 한참을 추측해야 합니다.

### ASR의 세 가지 기술 노선

| 유형         | 대표 방안                                                                                                                                                                  | 장점                                                                    | 단점                                                             | 적합한 시나리오                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------ |
| 클라우드 API     | OpenAI Audio Transcriptions(`gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `whisper-1`, `gpt-4o-transcribe-diarize`), Azure Speech, Google Speech, Deepgram, 알리바바 클라우드 ASR | 도입이 빠르고 지원 언어가 넓으며 운영 비용이 낮음                                          | 비용, 네트워크 지연, 데이터 컴플라이언스에 제약이 있음                                     | 고객 상담, 회의 전사, 경량 음성 비서   |
| 오픈소스 범용 모델 | Whisper, faster-whisper, Whisper.cpp, FunASR                                                                                                                              | 로컬 배포가 가능하고 제어력이 강하며 프라이빗 배포를 지원함. faster-whisper는 Silero VAD를 연결해 필터링할 수 있음 | 실시간성은 직접 엔지니어링으로 최적화해야 함. Whisper turbo는 번역용으로 학습되지 않아 번역 성능이 나쁨 | 프라이빗 전사, 오프라인 자막, 기업 내부망 |
| 도메인 맞춤 모델 | 금융, 의료, 차량용 전용 ASR                                                                                                                                                  | 전문 용어와 억양에 더 잘 맞음                                        | 데이터 준비와 학습 비용이 높음                                     | 빈도 높은 수직 시나리오, 업무 용어 사전이 강하게 필요한 경우 |

**보충 설명**:

- OpenAI의 `gpt-4o-transcribe-diarize`는 화자 레이블을 지원하므로 회의 전사 같은 다인 시나리오에 적합합니다. 현재는 `/v1/audio/transcriptions`에서만 사용할 수 있고 Realtime API는 지원하지 않습니다. 오디오가 30초를 넘으면 `chunking_strategy`를 설정해야 하며, `prompt`, `logprobs`, `timestamp_granularities[]`도 지원하지 않습니다. 화자 레이블이 필요 없다면 `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `whisper-1`을 우선 살펴보세요.
- Whisper turbo(large-v3-turbo)는 large-v3의 추론 최적화 버전으로 속도는 빠르지만 **번역 작업용으로 학습되지 않았습니다**. `--task translate`를 실행하면 영어가 아니라 원래 언어 그대로 출력하므로, 번역이 필요하다면 medium 또는 large를 사용하세요.
- 실시간 전사는 녹음 파일 전사와 구분해서 봐야 합니다. OpenAI의 현재 문서는 저지연 실시간 전사를 Realtime transcription에 두고 있으며 모델은 `gpt-realtime-whisper`입니다. 파일 업로드나 화자 분리 같은 작업은 Audio Transcriptions를 사용합니다.

**선택 가이드**: 핵심 요구 사항이 "실시간 대화"라면 오프라인 WER(Word Error Rate, 단어 오류율)만 보면 안 됩니다. 다음 항목에 더 주목해야 합니다.

- **첫 구간 지연**: 사용자가 말을 마친 뒤 첫 글자가 보이기까지의 시간
- **증분 결과의 안정성**: 인식 진행 상황을 실시간으로 볼 수 있는가
- **엔드포인트 검출 정확도**: 사용자가 말을 끝냈는지 정확히 판단할 수 있는가
- **소음 환경에서의 성능**: 원거리, 다인 발화 상황에서도 정확한가
- **핫워드 기능**: 업무 전용 어휘를 인식할 수 있는가

### 스트리밍 ASR과 비스트리밍 ASR의 차이

첫 글자 지연과 자연스러운 인터럽트에 대한 요구가 높은 실시간 대화에서는 보통 스트리밍 ASR을 사용합니다. 턴이 분명하고 음성이 짧은 시나리오라면 비스트리밍 인식을 써도 됩니다. 둘의 주요 차이는 다음과 같습니다.

- **비스트리밍 ASR**: 사용자가 한 단락을 모두 말할 때까지 기다린 뒤 전체를 한꺼번에 인식합니다. 지연 = 발화 시간 + 인식 시간.
- **스트리밍 ASR**: 말하는 동안 인식하므로 사용자의 말이 끝나자마자 결과를 얻을 수 있습니다. 지연 ≈ 엔드포인트 검출 시간 + 실시간 인식 시간.

interview-guide 프로젝트는 **알리바바 클라우드 DashScope의 qwen3-asr-flash-realtime**을 사용합니다. 이 방식은 WebSocket으로 오디오를 계속 추가하고, 서버 측 VAD가 언제 한 턴의 인식을 제출할지 판단합니다.

```java
// QwenAsrService.java
OmniRealtimeConfig config = OmniRealtimeConfig.builder()
    .modalities(Collections.singletonList(OmniRealtimeModality.TEXT))
    .enableTurnDetection(true)  // 서버 측 VAD 활성화
    .turnDetectionType("server_vad")
    .turnDetectionSilenceDurationMs(400)  // 400 ms 무음이면 사용자가 말을 끝낸 것으로 판정
    .transcriptionConfig(transcriptionParam)
    .build();
```

서버 측 VAD의 장점은 클라이언트가 완전한 음성 활동 검출 로직을 직접 구현할 필요가 없다는 점입니다. 대가 역시 파라미터에 그대로 드러나 있습니다. `turnDetectionSilenceDurationMs(400)`은 무음이 400 ms 지속된 뒤에야 한 문장이 끝난 것으로 본다는 뜻입니다. DashScope 문서가 제시하는 값의 범위는 200-6000 ms이며, 값이 낮을수록 응답은 빨라지지만 자연스러운 멈춤을 잘라 버리기 쉽고, 값이 높을수록 문장 구분이 보수적이 되는 대신 지연이 늘어납니다. 엣지 VAD와 서버 VAD는 함께 쓸 수 있지만 고정된 아키텍처는 아닙니다. 낮은 지연의 인터럽트가 필요하면 엣지가 먼저 `speech_start`를 보고하고 서버가 ASR과 VAD 이벤트를 종합해 턴 종료를 확정하게 할 수 있습니다. 클라이언트가 가볍거나 네트워크 환경이 안정적이라면 서버 측 엔드포인트 검출만 사용해도 됩니다.

## 음성 합성(TTS)은 어떻게 텍스트를 소리로 바꾸는가?

TTS(Text To Speech)는 모델의 응답을 오디오로 합성하는 역할을 합니다. 출력 계층처럼 보이지만 사용자가 Agent 전체를 어떻게 느끼는지에 큰 영향을 줍니다.

같은 "제가 한번 찾아볼게요"라는 문장이라도 TTS에 따라 다음과 같은 차이가 날 수 있습니다.

- 첫 패킷 오디오가 나오기까지 얼마나 기다려야 하는가
- 음색이 자연스러운가, 긴 문장에서 실제 사람처럼 숨을 쉬는가
- 숫자, 코드, 영어 약어를 정확하게 읽는가
- 감정, 말 속도, 멈춤, 음높이 제어를 지원하는가

### TTS의 기술 진화

전통적인 TTS는 여러 단계로 진행됩니다.

```
텍스트 정규화 -> 텍스트 분석 -> 음향 모델 -> 보코더 -> 파형 출력
```

신경망 TTS, 신경망 오디오 코덱, 생성형 음성 모델은 전통적인 파이프라인의 수작업 모듈을 줄이고 있습니다. VALL-E, Fish Speech, CosyVoice는 모델링 방법이 서로 다르며, 음질, 지연, 스트리밍 능력, 배포 비용도 "엔드 투 엔드" 하나만으로 비교할 수 없습니다. 실시간 음성 Agent에서는 한 문장의 음질 외에도 첫 패킷 지연, 스트리밍 재생 가능 여부, 중단 후의 상태 처리를 함께 봐야 합니다.

전체 텍스트가 생성될 때까지 기다려야 합성할 수 있다면 사용자가 느끼는 체감은 매우 느립니다. 짧은 문장 단위, 심지어 토큰 스트림 단위로 합성할 수 있다면 첫 패킷 경험이 훨씬 좋아집니다.

### 실시간 TTS의 두 가지 노선

| 유형         | 대표 방안                                                                                      | 특징                                                                     |
| ------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 클라우드 실시간 TTS | OpenAI Speech, 알리바바 클라우드 qwen3-tts-flash-realtime / Qwen-TTS-Realtime, Azure TTS, ElevenLabs     | 스트리밍 출력, 실시간 합성 지원                                                   |
| 로컬 TTS     | piper1-gpl(GPL-3.0, 기존 Piper는 아카이브됨), Fish Speech(Fish Audio Research License), CosyVoice | 제어력이 강하고 오프라인 시나리오에 적합. 상업적으로 사용하기 전에 코드, 모델 가중치, 음성 리소스의 라이선스를 항목별로 확인해야 함 |

interview-guide도 알리바바 클라우드의 실시간 TTS를 사용하며 WebSocket으로 오디오를 합성합니다. DashScope의 현재 Java SDK 예제에서 권장하는 모델 이름은 `qwen3-tts-flash-realtime`이고, 프로젝트의 래퍼 클래스 이름은 여전히 `QwenTtsRealtime`입니다.

```java
// QwenTtsService.java
QwenTtsRealtimeConfig config = QwenTtsRealtimeConfig.builder()
    .voice(voice)  // 음색 선택
    .responseFormat(QwenTtsRealtimeAudioFormat.PCM_24000HZ_MONO_16BIT)
    .mode("commit")  // 커밋 모드
    .languageType(languageType)
    .speechRate(speechRate)
    .volume(volume)
    .build();

// 텍스트를 보내고 오디오 청크를 실시간으로 수신
qwenTtsRealtime.appendText(text);
qwenTtsRealtime.commit();
```

이 코드는 `commit` 모드를 사용합니다. 클라이언트가 텍스트를 추가한 뒤 직접 `commit()`을 호출해 합성을 트리거합니다. DashScope 문서에는 `server_commit` 모드도 있는데, 서버가 커밋 시점을 판단하므로 지연과 문장 완결성 사이의 트레이드오프가 달라집니다.

## VAD는 대화 턴을 어떻게 제어하는가?

VAD(Voice Activity Detection, 음성 활동 검출)는 자주 간과되는 컴포넌트이지만 사용자 경험에 미치는 영향은 매우 큽니다.

VAD는 발화 내용을 인식하지 않으며, 보통 짧은 오디오 구간에 음성이 포함되어 있을 확률이나 음성의 시작/종료 이벤트를 출력합니다. 애플리케이션은 이를 근거로 다음을 판단합니다.

- 사용자가 말하기 시작했는가?
- 사용자가 말을 끝냈는가?
- 현재의 음성 활동이 인터럽트나 제출을 트리거하기에 충분한가.

일반적인 VAD는 소리가 사용자, 주변 사람, 음악, 스피커 재생음 중 무엇에서 왔는지 단독으로 판단할 수 없습니다. 시스템이 재생한 소리의 에코는 AEC나 재생 참조 신호 처리가 필요하고, 다인 시나리오에서는 화자 분리, 성문, 또는 목표 화자 대상 VAD가 필요할 수도 있습니다. 실제 사용자의 말하는 방식도 엔드포인트 검출을 어렵게 만듭니다.

- 문장 중간에 멈춤이 있습니다: "이 문제는... 하나 여쭤보고 싶은데..."
- 짧은 맞장구가 있습니다: "음", "네", "아니요"
- 생각하면서 말하므로 음량이 들쭉날쭉합니다
- 주변에서 다른 사람이 말하거나 스피커에서 AI의 목소리가 재생되고 있을 수 있습니다

**엣지 VAD인가, 서버 VAD인가?**

| 유형       | 대표 방안                                                                               | 장점                               | 단점                                                 |
| ---------- | -------------------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------- |
| 엣지 VAD   | WebRTC VAD, Silero VAD, @ricky0123/vad-web                                             | 응답이 빠르고 서버 리소스를 소모하지 않음           | 클라이언트에 모델을 배포해야 하고 임계값과 소음 시나리오를 직접 조정해야 함         |
| 서버 VAD | DashScope ASR의 server_vad, OpenAI Realtime turn detection, 일부 클라우드 ASR의 내장 엔드포인트 검출 | 클라이언트 로직이 단순하고 인식 서비스와 더 긴밀하게 통합됨 | 서버 부하가 늘고 네트워크 지연이 있으며 문장 구분 전략이 공급업체 인터페이스에 제약됨 |

> ⚠️ **VAD는 오프라인 정확도만 봐서는 안 됩니다**: 짧은 음성(<1초, 예: "음", "네", "아니요"), 작은 음량의 끼어들기, 원거리 사람 목소리, 스피커 에코는 모두 VAD의 온라인 성능을 실험 데이터셋과 크게 다르게 만듭니다. faster-whisper의 README도 Silero VAD의 기본 전략을 보수적인 편으로 설명합니다. 기본값은 2초를 넘는 무음만 제거합니다. 음성 Agent에서 VAD를 인터럽트의 유일한 판단 기준으로 삼으면 짧은 맞장구를 놓치기 쉽습니다.

interview-guide 프런트엔드는 **@ricky0123/vad-web**을 사용하는데, ONNX 기반의 엣지 VAD입니다.

```typescript
// AudioRecorder.tsx
const vadInstance = await window.vad.MicVAD.new({
  getStream: async () => stream,
  onnxWASMBasePath: "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/",
  baseAssetPath: "https://cdn.jsdelivr.net/npm/@ricky0123/vad-web@0.0.29/dist/",
  onSpeechStart: () => {
    onSpeechStart?.(); // 사용자가 말하기 시작
  },
  onSpeechEnd: () => {
    onSpeechEnd?.(); // 사용자가 말을 끝냄
  },
});
```

엣지 VAD가 `onSpeechEnd`를 트리거했다고 해서 무조건 제출하는 것은 바람직하지 않습니다. 설정 가능한 무음 확인 시간을 추가하거나 서버의 최종 전사 이벤트와 결합해, 사용자가 중간에 잠깐 멈춘 것을 종료로 오인하지 않도록 할 수 있습니다. 확인 시간은 언어, 말하는 속도, 지연 목표에 따라 온라인 샘플로 조정해야 하며, 300-500 ms를 범용 임계값으로 간주해서는 안 됩니다.

제 제안은 이렇습니다. **VAD를 단순한 스위치로만 쓰지 말고, 대화 제어 신호 묶음을 출력하게 하세요.** 예를 들면 다음과 같습니다.

- `speech_start`: 사용자가 말하기 시작함
- `speech_end`: 음성 활동 종료를 검출함(신뢰도를 함께 전달할 수 있음)
- `maybe_barge_in`: 사용자가 끼어드는 것일 수 있음
- `non_speech`: 현재 조각에서 음성 활동이 검출되지 않음

## 완전한 음성 대화는 어떻게 동작하는가?

먼저 파이프라인 전체를 한눈에 봐야 이후에 나오는 지연, 인터럽트, 클라우드-엣지 협업을 이해하기 쉽습니다.

음성 Agent 대화 한 번은 대략 다음 단계를 거칩니다.

1. 오디오 수집: 마이크가 원시 오디오를 수집
2. 전처리: AEC로 에코 제거, NS로 노이즈 억제, AGC로 게인 조정
3. VAD 검출: 사용자가 말하고 있는지, 말을 끝냈는지 판단
4. 오디오 업로드: 처리된 오디오를 서버로 전송
5. ASR 전사: 오디오를 텍스트로 변환(스트리밍으로 증분 결과 출력)
6. 컨텍스트 조립: 시스템 지시문, 대화 기록, 도구 정의를 이어 붙임
7. LLM 추론: 의도를 이해하고 응답을 생성하며 필요하면 도구를 호출
8. TTS 합성: 응답 텍스트를 오디오로 변환(스트리밍으로 오디오 청크 출력)
9. 오디오 다운링크: 클라이언트가 받으면서 바로 재생
10. 상태 기록: 이번 대화를 기록해 다음 턴의 컨텍스트를 준비

실시간 음성 파이프라인에서는 일부 작업을 사용자가 말을 끝내기 전에 미리 끝낼 수 있습니다.

우수한 시스템은 미리 할 수 있는 일을 최대한 앞당깁니다.

- 사용자가 막 말하기 시작할 때 세션 상태와 도구 정의를 먼저 로드
- ASR에서 안정적인 접두어가 나오면 의도를 미리 예측
- LLM이 첫 번째 짧은 문장을 출력하면 TTS가 즉시 합성을 시작
- 도구 호출이 느리면 먼저 자연스러운 연결 멘트를 재생

방법은 간단합니다. 병렬로 처리할 수 있는 단계는 미리 시작하고, 스트리밍 출력으로 대기 시간을 잘게 쪼개는 것입니다.

## 실시간 음성은 왜 텍스트 대화보다 훨씬 어려운가?

음성 대화의 어려움은 어느 한 모델에 있지 않고, 파이프라인 전체가 실시간성이라는 제약에 묶여 있다는 점에 있습니다.

### 난제 1: 지연 예산이 매우 빠듯하다

텍스트 채팅에서 1초 느린 것은 사용자가 대체로 참을 수 있습니다. 음성 대화에서 1초 느리면 사용자는 상대가 "반응이 없다"고 분명하게 느낍니다.

음성 상호작용 한 턴의 지연은 다음 단계에서 발생합니다.

| 단계         | 일반적인 소요 시간                            | 최적화 방향                       |
| ------------ | ----------------------------------- | ------------------------------ |
| 수집 및 인코딩   | 오디오 프레임 크기, 브라우저 버퍼              | 작은 프레임으로 수집, 불필요한 버퍼링 줄이기       |
| VAD 엔드포인트 검출 | 사용자가 말을 끝냈는지 무음으로 확인하며 대기        | 동적 무음 임계값, 짧은 문장은 빠르게 제출     |
| ASR          | 오디오 업로드, 디코딩, 증분 전사 안정화        | 스트리밍 ASR, 핫워드, 엣지 전처리     |
| LLM          | 첫 토큰 지연, 도구 호출, 지나치게 긴 컨텍스트 | Prompt 캐시, 짧은 응답, 비동기 도구  |
| TTS          | 첫 패킷 합성, 긴 문장 분할, 보코더 추론      | 문장 단위 스트리밍 합성, 음색 사전 로딩       |
| 재생         | 네트워크 지터, 디코딩, 플레이어 버퍼        | 받으면서 재생, 재생 큐와 버퍼 제어 |

각 단계가 200 ms씩만 더 걸려도 한 턴 전체가 곧바로 "한 박자 느린" 대화가 됩니다.

그래서 실시간 음성 최적화는 컴포넌트 하나를 이론상 한계까지 끌어올리는 것이 아니라 엔드 투 엔드 P95/P99 지연을 지켜봐야 합니다. 사용자가 느끼는 것은 파이프라인 전체이지 특정 모델의 benchmark가 아닙니다.

### 난제 2: 인터럽트 처리는 일시정지 버튼이 아니다

음성 Agent는 반드시 **Barge-in(끼어들기 인터럽트)**을 지원해야 합니다.

사용자가 "잠깐만요, 그런 뜻이 아니에요"라고 말하면 시스템은 동시에 여러 가지를 해야 합니다.

1. 이것이 배경 소음이나 스피커 에코가 아니라 사용자의 발화임을 식별
2. 로컬 재생 큐를 즉시 중지하고 이전 답변을 끝까지 재생하지 않음
3. 서버에서 아직 생성 중인 LLM과 TTS 스트림을 취소
4. 이미 재생된 내용, 아직 재생되지 않은 내용, 중단된 내용을 대화 상태에 기록
5. 새로운 사용자 오디오로 다음 턴의 이해를 시작

많은 시스템에서 인터럽트가 실패하는 것은 VAD가 부정확해서만은 아니며, 더 흔한 문제는 상태 머신이 취소 의미론을 분명히 정의하지 않았다는 점입니다. 예를 들어 플레이어는 멈췄는데 서버의 TTS는 계속 푸시하고 있거나, LLM은 멈췄는데 기록에는 재생되지 않은 답변이 "이미 말한 것"으로 남아 있는 경우입니다.

interview-guide의 방식은 다음과 같습니다.

```typescript
// VoiceInterviewPage.tsx
const handleAudioData = (audioData: string) => {
  // AI가 재생 중일 때는 오디오 전송을 멈춰 자신의 목소리가 인식되는 것을 방지
  if (isAiSpeakingRef.current) {
    return;
  }
  if (wsRef.current && wsRef.current.isConnected()) {
    wsRef.current.sendAudio(audioData);
  }
};
```

프런트엔드는 `isAiSpeakingRef`로 AI가 말하고 있는지를 표시하고, 말하는 동안에는 오디오 전송을 멈춥니다. 백엔드는 `control` 메시지를 받으면 생성을 취소합니다.

### 난제 3: 소음 환경은 테스트 환경보다 훨씬 복잡하다

음성 Demo는 대개 조용한 사무실에서 돌아가지만, 프로덕션 환경은 다음과 같을 수 있습니다.

- 차 안, 공장, 쇼핑몰, 지하철역
- 원거리 마이크, 사용자가 기기에서 2~3미터 떨어져 있음
- 여러 사람이 동시에 말함
- 사용자가 스피커로 소리를 틀어 놓아 AI의 목소리가 다시 마이크로 들어감

이는 파이프라인 전체에 영향을 줍니다.

- VAD가 소음을 사람 목소리로 오인해 오작동을 일으킴
- ASR이 배경 사람 목소리를 텍스트로 전사해 사용자 의도를 오염시킴
- TTS 재생음이 마이크에 수집되어 스스로를 인터럽트함

interview-guide 프런트엔드는 `getUserMedia`로 흔히 쓰는 오디오 전처리 옵션 3가지를 켜 두었습니다.

```typescript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true, // AEC: 스피커 에코 제거
    noiseSuppression: true, // NS: 배경 소음 억제
    autoGainControl: true, // AGC: 자동 게인, 음량을 더 안정적으로 유지
    sampleRate: 16000,
  },
});
```

이 세 가지 파라미터로 일부 문제는 해결되지만, 모든 시나리오를 커버하기를 기대해서는 안 됩니다. 브라우저는 제약 조건을 받아 최선을 다해 맞출 뿐이며, 실제 효과는 브라우저, 기기, 마이크, 재생 환경의 영향을 받습니다. AEC는 에코가 강한 상황에서는 효과가 제한적이고, NS는 사용자의 목소리를 일부 깎아 먹을 수도 있습니다. 하드웨어나 앱 방안을 만든다면 엣지 오디오 전처리는 매우 현실적인 엔지니어링 투자 항목이 됩니다.

### 난제 4: 컨텍스트는 텍스트 기록만이 아니다

텍스트 Agent의 컨텍스트는 주로 메시지 기록입니다. 음성 Agent의 컨텍스트는 더 많습니다.

- 현재 사용자가 말하고 있는가
- 이전 답변이 어디까지 재생되었는가
- 사용자가 정상적으로 질문하는 것인가, 아니면 끼어드는 것인가
- ASR의 증분 텍스트가 안정적인가
- 사용자의 어조가 질문인지, 부정인지, 망설임인지, 짜증인지
- 현재 실행 중인 도구 호출이 있는가

최종 ASR 텍스트만 LLM에 넘기면 많은 정보가 사라집니다.

예를 들어 사용자가 "아니... 제 말은 지난달 그 주문이요"라고 말하면, 텍스트에서는 정정이라는 점은 보이지만 그가 AI에 끼어든 것인지는 보이지 않습니다. 시스템이 이전 답변이 어디까지 재생되었는지 모르면, 사용자가 어느 문장을 부정하는지 알기 어렵습니다.

interview-guide는 WebSocket 메시지 타입으로 서로 다른 상태를 구분합니다.

```typescript
// voiceInterview.ts
export interface WebSocketSubtitleMessage {
  type: "subtitle";
  text: string;
  isFinal: boolean; // true는 이 구간의 ASR 전사가 끝났거나 안정되었음을 의미할 뿐임
}

export interface WebSocketAudioResponseMessage {
  type: "audio";
  data: string; // Base64 오디오
  text: string; // 대응하는 텍스트
}

export interface WebSocketControlMessage {
  type: "control";
  action: string; // 'submit' | 'cancel' | 'pause'
  data?: Record<string, unknown>;
}
```

`isFinal`은 ASR 이벤트 상태이며, 사용자가 이미 "제출"을 클릭했거나 말했다는 뜻은 아닙니다. 제품이 수동 제출 방식을 택한다면 독립적인 `control: submit` 이벤트로 확인해야 합니다. 자동 턴 모드에서는 엔드포인트 검출, ASR 최종 이벤트, 비즈니스 상태가 함께 제출 여부를 결정하며, 하나의 boolean 값으로 두 계층의 의미를 표현해서는 안 됩니다.

### 난제 5: 에코로 인한 오인터럽트

AI가 재생한 소리가 마이크에 수집되면 VAD나 ASR이 이를 사용자의 발화로 오판해 AI가 스스로를 인터럽트할 수 있습니다.

interview-guide의 현재 방식은 다음과 같습니다.

```typescript
if (isAiSpeakingRef.current) {
  return; // AI가 말할 때는 오디오 전송 중지
}
```

이런 "조용히 버리기" 방식은 자기 인터럽트를 막을 수 있지만, AI가 말하는 동안 사용자가 끼어드는 것도 차단해 버립니다.

더 정교한 방식은 보통 다음과 같이 합니다.

- AI가 말하는 동안에도 오디오를 계속 수신하되 ASR로는 보내지 않음
- 원시 마이크 오디오가 아니라 AEC 처리를 거친 오디오에서 엣지 VAD를 실행
- 에코 참조 신호, 연속 프레임 에너지, VAD 신뢰도, 재생 큐 상태를 종합해 사용자가 실제로 끼어드는 것인지 판단

### 난제 6: 엣지 능력이 경험의 하한선을 결정한다

많은 팀이 모든 기능을 클라우드에 올려 두는데, 그러면 약한 네트워크 환경에서 경험이 금방 무너집니다.

엣지는 최소한 다음 책임을 맡아야 합니다.

- 마이크 수집과 오디오 전처리
- VAD 또는 경량 인터럽트 검출
- 재생 버퍼링과 재생 취소
- 네트워크 끊김 시 안내와 재연결

클라우드 모델은 상한선을 결정하고, 엣지 엔지니어링은 하한선을 결정합니다. 이 말은 음성 시스템에서 매우 현실적입니다.

## interview-guide로 보는 기본형 음성 Agent는 어떻게 구현되는가?

아래에서는 interview-guide 프로젝트를 예로 들어, 기본형 음성 면접 Agent가 어떻게 동작하는지 살펴봅니다.

### 전체 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                        프런트엔드 (React)                     │
├─────────────────────────────────────────────────────────────┤
│  AudioRecorder        WebSocket         VoiceInterviewPage   │
│  - getUserMedia       - sendAudio       - 상태 관리          │
│  - AudioWorklet       - sendControl     - 수동 제출          │
│  - VAD 검출           - 제어 메시지      - 청크 재생          │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                     백엔드 (Spring Boot)                     │
├─────────────────────────────────────────────────────────────┤
│  VoiceInterviewWebSocketHandler                             │
│  - 세션 관리(생성, 일시정지, 재개, 종료)                      │
│  - ASR ready / reconnect 상태 동기화                         │
│  - 오디오를 ASR로 라우팅, 수동 submit 후 LLM 트리거           │
│  - LLM 문장 스트림 출력, TTS가 합성하면서 푸시                │
├─────────────────────────────────────────────────────────────┤
│  QwenAsrService          DashscopeLlmService      QwenTtsService │
│  - qwen3-asr-flash-      - qwen-max / qwen-plus   - qwen-tts-    │
│    realtime              - 도구 호출 지원           realtime       │
└─────────────────────────────────────────────────────────────┘
```

### 프런트엔드: 오디오 수집과 VAD

프런트엔드의 핵심은 `AudioRecorder` 컴포넌트입니다. 이 컴포넌트는 다음 일을 합니다.

**첫 번째 단계, 마이크 권한을 얻고 오디오 파라미터를 설정합니다.**

```typescript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 16000, // ASR은 16 kHz가 필요함
  },
});
```

**두 번째 단계, 엣지 VAD를 초기화합니다.**

```typescript
const vadInstance = await window.vad.MicVAD.new({
  getStream: async () => stream,
  onSpeechStart: () => {
    onSpeechStart?.(); // 콜백 트리거
  },
  onSpeechEnd: () => {
    onSpeechEnd?.();
  },
});
await vadInstance.start();
```

**세 번째 단계, AudioWorklet으로 오디오를 청크 단위로 수집합니다.**

VAD의 `onSpeechEnd`는 음성 활동이 끝났을 수 있다는 뜻일 뿐이며, 오디오는 여전히 청크 단위로 서버에 보내야 합니다. interview-guide의 구현은 다음과 같습니다.

```typescript
await audioContext.audioWorklet.addModule("/audio-worklet/pcm-processor.js");

const workletNode = new AudioWorkletNode(audioContext, "pcm-processor");
workletNode.port.onmessage = (event) => {
  if (!recordingActiveRef.current) {
    return;
  }
  const base64 = arrayBufferToBase64(event.data as ArrayBuffer);
  onAudioData(base64); // 200 ms Int16 PCM, 백엔드 ASR로 전송
};

source.connect(workletNode);
workletNode.connect(gainNode);
gainNode.connect(audioContext.destination);
```

`pcm-processor.js`는 오디오 렌더링 스레드에서 실행되며, 브라우저가 입력한 Float32 오디오를 16 kHz, Int16 PCM으로 리샘플링하고 200 ms 단위로 묶어 `postMessage`로 메인 스레드에 돌려줍니다. 이미 deprecated된 `ScriptProcessorNode`와 비교하면 `AudioWorkletNode`는 오디오 처리 부담을 UI 메인 스레드에 얹지 않으므로 지연과 끊김 위험이 더 낮습니다.

여기에는 한 가지 설계상의 선택이 있습니다. **왜 VAD가 `onSpeechEnd`를 트리거한 뒤에야 오디오를 보내지 않는가?**

VAD 검출에는 지연이 있어서, 사용자가 말을 끝냈다고 확인할 때까지 기다렸다가 오디오를 보내기 시작하면 무음 확인 시간만큼 더 기다리게 됩니다. 더 합리적인 방법은 계속 청크로 전송하고, VAD의 `onSpeechEnd`는 백엔드에 "이 구간이 끝났을 수 있으니 LLM에 제출할 준비를 해도 된다"고 알려 주는 용도로만 쓰는 것입니다.

다만 interview-guide의 음성 면접은 "무음이 검출되면 자동 제출"하는 방식을 채택하지 않았습니다. 이 프로젝트는 **ASR이 계속 전사하고, 사용자가 직접 제출을 클릭**합니다. 이렇게 하면 지원자가 중간에 잠깐 멈췄을 때 시스템이 말을 가로채는 일을 피할 수 있고, "뒤에 한 말이 앞의 답변을 덮어쓰는" 경험 문제도 해결할 수 있습니다. 프런트엔드는 ASR 결과를 답변 초안으로만 다루고, 다음 면접 턴으로 넘어갈지는 `submit` 제어 메시지가 결정합니다.

### 프런트엔드: 오디오 재생

interview-guide는 두 가지 오디오 재생 모드를 사용합니다.

**모드 1: HTMLAudioElement(단순한 시나리오):**

```typescript
// VoiceInterviewPage.tsx
const onAudioResponse = (audioData: string, text: string) => {
  if (audioData && audioData.length > 0) {
    setAiAudio(audioData); // src를 설정해 자동 재생 트리거
    setAiText(text);
    setAiSpeaking(true);

    // 타임아웃 watchdog 설정, 오디오 재생 이상으로 멈추는 것을 방지
    const durationMs = estimateWavDurationMs(audioData);
    audioPlaybackWatchdogRef.current = setTimeout(
      finishAiPlayback,
      Math.min(Math.max(durationMs + 1500, 4000), 60_000),
    );
  }
};
```

**모드 2: AudioContext 청크 재생(더 정교한 제어):**

```typescript
// 청크 처리
const handleAudioChunk = (
  base64Wav: string,
  _index: number,
  isLast: boolean,
) => {
  // 1. WAV 디코딩
  const binaryStr = atob(base64Wav);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  // 아래는 프로젝트 약정에 따라 44바이트 WAV 헤더와 24 kHz, 모노, 16-bit PCM을 처리한다.
  // 서버가 다른 WAV 형식을 반환할 가능성이 있다면 먼저 WAV 헤더를 파싱해야 하며, 고정값으로 박아 두면 안 된다.
  const pcmOffset = 44;
  const pcmData = new Int16Array(
    bytes.buffer,
    pcmOffset,
    (bytes.length - pcmOffset) / 2,
  );
  const float32 = new Float32Array(pcmData.length);
  for (let i = 0; i < pcmData.length; i++) {
    float32[i] = pcmData[i] / 32768;
  }

  const audioBuffer = ctx.createBuffer(1, float32.length, 24_000);
  audioBuffer.copyToChannel(float32, 0);

  // 2. 재생 큐에 추가
  chunkQueueRef.current.push(audioBuffer);
  if (!isChunkPlayingRef.current) {
    playNextChunk();
  }

  // 3. 마지막 패킷이거나 서버의 audio_complete 이후에 큐가 다 재생되기를 기다림
  if (isLast) {
    scheduleChunkDrainCompletion();
  }
};

// 다음 청크 재생
const playNextChunk = () => {
  if (chunkQueueRef.current.length === 0) {
    isChunkPlayingRef.current = false;
    return;
  }
  const buffer = chunkQueueRef.current.shift()!;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.onended = () => playNextChunk();
  source.start(0);
};
```

청크 재생의 장점은 완전한 오디오 파일이 로드될 때까지 기다리지 않고 더 빨리 재생을 시작할 수 있다는 점입니다. 대가도 분명합니다. 큐, 순서, 취소, "마지막 패킷"의 의미를 직접 관리해야 합니다.

새 버전 구현에서는 서버가 모든 TTS 조각을 전송한 뒤 `audio_complete` 제어 메시지를 추가로 푸시합니다. 덕분에 프런트엔드는 어떤 오디오 조각이 반드시 `isLast=true`를 달고 와야 하는 데 더 이상 의존하지 않으며, 특정 문장의 TTS 합성이 실패하더라도 이미 성공한 조각의 재생이 끝난 뒤 "면접관이 말하는 중" 상태를 올바르게 종료할 수 있습니다.

> ⚠️ **주의**: 브라우저는 AudioContext를 사용자 상호작용 이후에 생성하거나 재개하도록 요구합니다(autoplay policy). 페이지 로드 시점에 AudioContext를 만들면 대부분의 브라우저는 이를 `suspended` 상태로 둡니다. 사용자가 "면접 시작" 버튼을 클릭할 때 `audioContext.resume()`을 호출해 재생이 정상적으로 되도록 하는 것을 권장합니다.

### 백엔드: WebSocket 세션 관리

백엔드는 `VoiceInterviewWebSocketHandler`로 세션 생명주기를 관리합니다.

```java
// VoiceInterviewWebSocketHandler.java
public class VoiceInterviewWebSocketHandler {
    // 세션 상태: idle -> listening -> thinking -> speaking -> completed
    // 지원: pause(일시정지), resume(재개), end(종료)

    // 클라이언트 오디오 수신
    public void handleAudioMessage(String sessionId, String audioBase64) {
        asrService.sendAudio(sessionId, decodeBase64(audioBase64));
    }

    // 클라이언트 제어 메시지 수신
    public void handleControlMessage(String sessionId, String action, Map data) {
        switch (action) {
            case "submit" -> llmService.triggerResponse(sessionId, data);
            case "cancel" -> cancelCurrentGeneration(sessionId);
            case "pause" -> pauseSession(sessionId);
        }
    }
}
```

interview-guide의 세션 상태 머신:

| 상태        | 의미                           | 전환 가능한 상태          |
| ----------- | ------------------------------ | ----------------- |
| IN_PROGRESS | 면접 진행 중                     | PAUSED, COMPLETED |
| PAUSED      | 일시정지(사용자가 페이지를 떠나거나 직접 일시정지) | IN_PROGRESS       |
| COMPLETED   | 면접 종료                       | -                 |

일시정지/재개 메커니즘은 매우 유용합니다. 예를 들어 사용자가 전화를 받거나 탭을 전환할 때 면접을 일시정지하고, 돌아온 뒤 끊김 없이 이어갈 수 있습니다.

### 백엔드: ASR 서비스

백엔드의 ASR 서비스는 알리바바 클라우드 DashScope의 인터페이스를 감싸고 있습니다.

```java
// QwenAsrService.java
public void startTranscription(
    String sessionId,
    Consumer<String> onFinal,
    Consumer<String> onPartial,
    Runnable onReady,
    Consumer<Throwable> onError
) {
    // 1. 세션을 생성하고 WebSocket 연결을 수립
    OmniRealtimeConversation conversation = new OmniRealtimeConversation(param, callback);
    conversation.connect();

    // 2. 설정: 서버 측 VAD 활성화, 400 ms 무음이면 종료로 판정
    OmniRealtimeConfig config = OmniRealtimeConfig.builder()
        .enableTurnDetection(true)
        .turnDetectionSilenceDurationMs(400)
        .build();

    // 3. 세션 설정을 전송. 여기서 곧바로 로컬 상태를 ready로 바꾸면 안 됨
    conversation.updateSession(config);
}

// 4. callback이 서버의 session.updated 이벤트를 받은 뒤에야 오디오 업링크를 개방
public void onSessionUpdated(String sessionId) {
    AsrSession asrSession = sessions.get(sessionId);
    asrSession.markReady();
    asrSession.getOnReady().run(); // 프런트엔드에 asr_ready 통지
}

public void sendAudio(String sessionId, byte[] audioData) {
    AsrSession session = sessions.get(sessionId);
    if (!session.awaitReady(1200)) {
        throw new IllegalStateException("ASR session not ready");
    }
    String audioBase64 = Base64.getEncoder().encodeToString(audioData);
    session.getConversation().appendAudio(audioBase64);
}
```

이 단계는 매우 중요합니다. `new OmniRealtimeConversation(...)`은 객체만 생성하고, `connect()`가 비로소 연결을 수립합니다. `updateSession(config)`으로 설정을 보낸 뒤에도 서버의 `session.updated` 이벤트를 기다려야 합니다. 프런트엔드는 백엔드의 `asr_ready`를 받기 전까지 마이크를 비활성화해야 합니다. 준비 타임아웃이 발생하거나 `error`를 받으면 백엔드는 이전 연결을 닫고 세션을 다시 수립하며, 재연결 상태를 프런트엔드에 푸시합니다. 위의 콜백 이름은 설명용 표기이며, 실제 이벤트 타입과 메서드 이름은 프로젝트에서 사용하는 DashScope SDK 버전에 맞춰 구현해야 합니다.

서버가 인식 결과를 반환하면 Handler가 증분 텍스트를 프런트엔드로 푸시합니다.

```java
// WebSocket으로 증분 텍스트 푸시
websocket.sendMessage(new WebSocketSubtitleMessage(
    "subtitle",
    transcript,
    isFinal  // true는 최종 결과임을 의미
));
```

### 백엔드: TTS 서비스

```java
// QwenTtsService.java
public byte[] synthesize(String text) throws Exception {
    CountDownLatch latch = new CountDownLatch(1);
    ByteArrayContainer audioContainer = new ByteArrayContainer();

    QwenTtsRealtime qwenTts = new QwenTtsRealtime(param, callback);
    try {
        qwenTts.connect();

        QwenTtsRealtimeConfig config = QwenTtsRealtimeConfig.builder()
            .voice(voice)  // 예: "Cherry"
            .responseFormat(QwenTtsRealtimeAudioFormat.PCM_24000HZ_MONO_16BIT)
            .speechRate(speechRate)
            .build();

        qwenTts.updateSession(config);
        qwenTts.appendText(text);
        qwenTts.commit();

        if (!latch.await(30, TimeUnit.SECONDS)) {
            throw new TimeoutException("TTS synthesis timed out");
        }
        return audioContainer.toByteArray();
    } finally {
        qwenTts.close();
    }
}
```

예제에서는 오디오 콜백과 비즈니스 예외 매핑을 생략했지만, 타임아웃을 성공으로 취급하지는 않았습니다. 실제 구현에서는 취소 시 연결을 닫고, `InterruptedException`을 잡은 뒤 스레드의 인터럽트 플래그를 복원해야 합니다.

Handler는 PCM 데이터를 받으면 WAV로 변환해 프런트엔드로 푸시합니다.

```java
// LLM이 완전한 문장을 하나 출력할 때마다 동시 TTS 큐에 제출
OrderedTtsChunkEmitter chunkEmitter = new OrderedTtsChunkEmitter(session, semaphore);
llmService.chatStreamSentences(userText, sentence -> {
    chunkEmitter.submit(sentence);
});

// TTS 조각을 문장 순서대로 푸시하고, 마지막에 audio_complete 제어 메시지를 전송
chunkEmitter.finish();
chunkEmitter.awaitCompletion();
```

여기서 줄이려는 것은 전체 대기 시간입니다. **LLM이 문장을 생성하는 동안 TTS가 합성하고, 프런트엔드는 받으면서 재생합니다.** 백엔드는 `max-concurrent-tts-per-session`으로 세션당 동시 TTS 수를 제어하고, `tts-timeout-seconds`로 특정 문장 하나가 한 턴 전체의 재생을 붙잡는 일을 막습니다. 모든 문장 단위 TTS가 실패하면 전체 텍스트 합성으로 폴백합니다.

## 음성 Agent가 인터럽트를 지원하게 하려면?

인터럽트는 음성 Agent에서 자주 맞닥뜨리는 난제이며, 일시정지 버튼 하나로는 해결되지 않습니다.

### 인터럽트의 세 가지 층위

1. **재생 층 인터럽트**: 사용자가 말하면 현재 오디오 재생을 중지
2. **생성 층 인터럽트**: 서버에서 생성 중인 LLM과 TTS를 취소
3. **컨텍스트 층 인터럽트**: 재생된 내용과 재생되지 않은 내용을 정확히 기록

interview-guide의 현재 버전은 아직 진정한 barge-in을 구현하지 않았습니다. 아래 코드는 AI가 재생하는 동안 백엔드로의 마이크 오디오 전송을 멈춰 에코가 ASR을 트리거하는 것을 피할 뿐이며, 그 대가로 사용자의 끼어들기도 함께 버려집니다.

```typescript
// 현재 구현: AI 재생 중에는 마이크 오디오를 버림
const handleAudioData = (audioData: string) => {
  if (isAiSpeakingRef.current) {
    return;
  }
  wsRef.current.sendAudio(audioData);
};

// 오디오 재생이 끝났을 때
const finishAiPlayback = () => {
  aiAudioPendingRef.current = false;
  clearAudioPlaybackWatchdog();
  setAiSpeaking(false);
  setIsSubmitting(false);

  // 정상적으로 재생이 끝난 뒤 전체 텍스트를 제출
  commitAiMessage(aiTextRef.current.trim());
};
```

진정한 인터럽트를 지원하려면, 엣지 VAD가 재생 중에도 계속 사용자 음성을 검출해야 하고, 트리거되면 현재 플레이어를 멈추고 재생 대기 큐를 비운 뒤 `cancel`을 백엔드에서 실행 중인 LLM/TTS로 전달해야 합니다. 컨텍스트도 재생 진행도에 따라 이미 재생된 텍스트를 기록해야 합니다. 현재의 `finishAiPlayback()`은 완전한 재생이 끝난 뒤에만 전체 내용을 제출하므로 이 기능이 없습니다.

### 상태 머신 관점의 인터럽트

상태 머신 관점에서 보면 인터럽트는 거의 모든 상태에서 진입할 수 있는 제어 이벤트입니다.

| 현재 상태     | 사용자 인터럽트     | 올바른 응답                                                           |
| ------------ | ------------ | ------------------------------------------------------------------ |
| listening    | 사용자가 계속 말함 | 계속 수음하고 전사함. 이는 인터럽트에 해당하지 않음                                       |
| thinking     | 사용자가 내용을 보충     | 현재 추론을 취소하고 새 입력으로 다시 트리거                                     |
| speaking     | 사용자가 끼어듦     | 재생을 중지하고 큐를 비움                                                 |
| tool_calling | 사용자가 "됐어요"라고 말함 | 취소 가능한 조회는 즉시 취소하고, 이미 부수 효과가 있는 작업은 멱등성, 보상, 또는 사람의 확인 절차로 넘김 |

시스템에 명확한 취소 의미론이 없으면 "AI가 새 질문을 들으면서 이전 답변을 계속 재생하는" 혼란스러운 경험이 금방 나타납니다.

## 브라우저 오디오 캡처와 전처리는 음성 시스템에서 어떤 역할을 하는가?

WebRTC는 브라우저의 오디오/비디오 기능을 뭉뚱그려 가리키는 말로 자주 쓰입니다. 음성 Agent에서는 브라우저의 오디오 캡처/전처리 API와 WebRTC 실시간 전송 프로토콜을 구분해야 합니다.

**중요한 구분**:

- **Media Capture and Streams API**(`getUserMedia`): 마이크에서 오디오를 수집하며, AEC/NS/AGC, 샘플링 레이트 등의 제약 조건을 전달할 수 있습니다. interview-guide가 실제로 사용하는 것은 이쪽입니다.
- **WebRTC 프로토콜**(RTCPeerConnection): 엔드 투 엔드 실시간 전송을 담당하며 ICE, DTLS-SRTP, RTP 등의 프로토콜을 포함합니다. OpenAI Realtime API의 WebRTC 모드, Azure Voice Live, 또는 자체 구축한 실시간 오디오/비디오 파이프라인에 연결할 때에야 이 전송 계층을 사용하게 됩니다.

interview-guide의 오디오 경로는 다음과 같습니다.

```
getUserMedia → AudioWorklet → Base64 인코딩 → WebSocket 전송
```

이 경로의 전송 계층은 **WebSocket(TCP)**이며, WebRTC의 **RTP/SRTP**가 아닙니다. WebSocket은 순서를 보장하지만 약한 네트워크에서는 TCP 재전송의 영향을 받습니다. WebRTC는 보통 UDP를 우선 사용하고, 지터 버퍼와 패킷 손실 은닉 같은 메커니즘으로 실시간 오디오의 끊김을 줄이며, 네트워크가 제한되면 TCP/TURN으로 fallback할 수도 있습니다.

### 브라우저 오디오 전처리 파이프라인

음성 Agent 시나리오에서는 브라우저 오디오 전처리의 다음 기능을 주로 사용합니다.

```
마이크 입력
    │
    ▼
┌─────────────────────────┐
│  AEC (에코 제거)          │  스피커가 재생한 소리를 제거
└─────────────────────────┘
    │
    ▼
┌─────────────────────────┐
│  NS (노이즈 억제)            │  배경 소음을 억제
└─────────────────────────┘
    │
    ▼
┌─────────────────────────┐
│  AGC (자동 게인 제어)       │  음량을 더 안정적으로 유지
└─────────────────────────┘
    │
    ▼
┌─────────────────────────┐
│  VAD (음성 활동 검출)       │  사람 목소리가 있는지 판단
└─────────────────────────┘
    │
    ▼
인코딩 출력
```

### getUserMedia 설정 선택

interview-guide는 가장 기본적인 `getUserMedia` 설정을 사용합니다.

```typescript
navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 16000,
  },
});
```

하지만 이것이 유일한 선택은 아니며, 시나리오에 따라 트레이드오프가 다릅니다.

| 파라미터             | true                             | false                          | 권장                                       |
| ---------------- | -------------------------------- | ------------------------------ | ------------------------------------------ |
| echoCancellation | 스피커 에코를 제거하지만 음질 일부를 잃음 | 원본 음질은 유지되지만 AEC를 직접 구현해야 함 | 켬                                         |
| noiseSuppression | 노이즈를 억제하지만 사용자 목소리도 깎일 수 있음 | NS를 직접 구현해야 함                  | 환경이 시끄러우면 켜고, 조용하면 끔                     |
| autoGainControl  | 음량을 적절한 범위로 자동 조정           | 마이크의 원래 음량에 의존           | 켬                                         |
| sampleRate       | 높을수록 음질은 좋지만 데이터량이 커짐       | 16 kHz면 대부분의 ASR에 충분       | 모델 요구 사항에 맞춰 설정. 브라우저가 제약을 엄격히 따라 출력하지 않을 수 있음 |

AEC/NS/AGC는 브라우저와 기기에 따라 성능 차이가 큽니다. 데스크톱 Chrome, Safari, 모바일 환경을 각각 따로 테스트해야 하며, 테스트 시나리오는 최소한 스피커 외부 출력, 이어폰, 회의실, 모바일 네트워크를 포함해야 합니다.

### WebRTC의 경계

WebRTC는 브라우저 실시간 오디오에 매우 적합하지만, 앱이나 하드웨어 방안을 만든다면 플랫폼 기능과 전력 제약을 따져야 합니다.

모바일 native 개발에서는 다음을 사용할 수 있습니다.

- **iOS**: AVAudioEngine + 시스템 내장 오디오 처리
- **Android**: AudioRecord + Oboe/AAudio, 또는 Google의 WebRTC 라이브러리

하드웨어 시나리오(스마트 스피커, 차량용)에서는 보통 에코, 어레이 빔포밍, 원거리 수음을 처리하기 위한 전용 DSP나 오디오 프런트엔드 알고리즘이 필요하며, 브라우저식 소프트웨어 전처리만으로는 부족합니다.

## 캐스케이드 파이프라인과 네이티브 실시간 모델은 각각 어떤 장단점이 있는가?

이것이 선택 시의 핵심 질문입니다.

### 방안 1: 캐스케이드형 ASR + LLM + TTS

```
오디오 -> VAD -> 스트리밍 ASR -> LLM -> 스트리밍 TTS -> 오디오
```

장점:

- ASR 텍스트를 DB에 저장하고, 감사하고, 오류를 정정할 수 있음
- LLM의 입출력이 모두 텍스트이므로 기존 Agent 프레임워크를 재사용하기 쉬움
- TTS의 음색과 공급업체를 독립적으로 교체할 수 있음
- 각 컴포넌트를 개별적으로 부하 테스트하고 최적화할 수 있음

단점:

- 계층마다 지연이 발생함
- ASR 오류가 LLM으로 전파됨
- 텍스트 중간 계층에서 어조, 멈춤, 감정이 손실됨
- 인터럽트 시 ASR, LLM, TTS, 플레이어를 가로질러 일괄 취소해야 함

interview-guide가 바로 이 방식입니다. 적합한 시나리오는 기업 지식 질의응답, 고객 상담 티켓, 컴플라이언스 감사가 필요한 업무 시스템입니다.

### 방안 2: 네이티브 Realtime Speech-to-Speech

```
오디오 -> 네이티브 멀티모달 모델 -> 오디오
```

대표 방안: OpenAI Realtime API, Gemini Live API, 알리바바 퉁이 Qwen-Omni.

장점:

- 더 낮은 엔드 투 엔드 지연
- 어조, 멈춤, 감정 같은 준언어 정보를 더 많이 보존
- 오디오 입력, 텍스트 이벤트, 도구 호출을 통합해서 처리할 수 있음

단점:

- 중간 과정이 더 블랙박스여서 문제 위치 파악이 공급업체 로그에 더 의존함
- 텍스트 감사와 응대 멘트 제어를 위한 별도 설계가 필요함
- 비용 모델이 오디오 토큰이나 시간 기준으로 과금될 수 있음
- 업무가 프라이빗 배포에 강하게 의존한다면 공급업체 API가 요구 사항을 충족하지 못할 수 있음

**연결 방식 선택**:

OpenAI Realtime API의 현재 문서는 세 가지 연결 방식을 제공합니다.

| 연결 방식  | 적합한 시나리오                                             |
| --------- | ---------------------------------------------------- |
| WebRTC    | 브라우저와 모바일 앱. 마이크를 직접 수집하고 모델 오디오를 재생하기에 적합 |
| WebSocket | 서버 간 미들웨어 시나리오. 저지연이며 제어 가능             |
| SIP       | VoIP 전화 시스템 연동. 콜센터, 전화 상담 시나리오에 적합        |

### 제 제안

빈도가 높고, 실시간성이 강하며, 자연스러운 상호작용을 강조하는 음성 제품이라면 네이티브 Realtime API를 우선 평가해 볼 수 있습니다. ASR 텍스트를 단계별로 감사하거나, 응답 멘트를 제어하거나, 프라이빗 배포가 필요하다면 캐스케이드 파이프라인이 보통 관측하기 쉽고 컴포넌트를 교체하기도 쉽습니다. 다만 컴포넌트가 늘어나는 만큼 타임아웃과 장애 지점도 늘어납니다.

**첫날부터 클라우드-엣지 하이브리드를 만들지 마세요.** 먼저 파이프라인 하나를 끝까지 동작시킨 뒤 점진적으로 교체하세요.

## 프로덕션 환경에서 음성 시스템을 어떻게 최적화할까?

### 1. 오디오 프레임과 업링크 청크 조정

코덱과 음성 처리는 보통 10 ms, 20 ms, 30 ms 같은 프레임 길이를 사용하며, 애플리케이션 계층에서는 여러 프레임을 하나의 네트워크 청크로 합칠 수 있습니다. 프레임 길이와 업링크 청크는 서로 다른 개념입니다. 처리 프레임이 너무 크면 알고리즘 지연이 늘고, 네트워크 청크가 너무 작으면 메시지와 인코딩 오버헤드가 늘어납니다.

interview-guide의 선택은 **200 ms 청크**입니다.

```typescript
// pcm-processor.js
this.targetSampleRate = 16000;
this.samplesPerChunk = 3200; // 16 kHz에서 200 ms
```

이렇게 해도 ASR이 문장 전체가 끝나기를 기다렸다가 작업을 시작하지는 않지만, 업링크 오디오에 최대 한 청크 주기만큼의 지연이 생깁니다. 여기에 서버 VAD의 무음 문장 구분 시간이 더해지면 사용자는 "말이 끝난 뒤에도 잠깐 기다려야 한다"고 느낍니다. 더 잘 만들려면 다음과 같이 할 수 있습니다.

- 청크를 100 ms로 줄이기
- 프런트엔드가 먼저 짧은 구간을 보내 ASR을 "웜 스타트"시키기
- ASR의 안정적인 증분 전사로 의도를 미리 판단하고, VAD 이벤트는 음성 활동과 턴 경계만 제공하도록 하기

### 2. LLM이 먼저 짧은 문장을 말하게 하기

음성 응답은 글을 쓰는 것이 아닙니다. 사용자는 처음부터 500자짜리 완전한 답을 들을 필요가 없습니다.

더 나은 전략은 다음과 같습니다.

- 먼저 확인 멘트를 출력: "한번 볼게요"
- 도구 호출 중에는 연결 멘트를 재생: "가장 최근 주문을 조회하고 있습니다"
- 결과를 찾은 뒤에 결론을 전달
- 긴 설명은 여러 문장으로 나누어, 각 문장이 독립적으로 합성될 수 있게 하기

### 3. TTS를 의미 경계로 분할하기

TTS 분할이 너무 잘게 되면 끊겨서 들리고, 너무 길면 첫 패킷 지연이 높아집니다.

우선순위에 따라 다음과 같이 분할할 것을 권장합니다.

1. 마침표, 물음표, 느낌표
2. 세미콜론, 콜론
3. 비교적 긴 쉼표 구절
4. 초장문은 강제로 분할

동시에 숫자, 영어 약어, 코드 이름이 잘려 나가지 않도록 해야 합니다. 예를 들어 "GPT-4o-mini-tts"를 아무렇게나 여러 조각으로 나누어 읽으면 안 됩니다.

interview-guide가 현재 채택한 것이 바로 이 접근입니다. LLM이 스트리밍으로 출력하는 동안 완전한 문장이 하나 검출되면 즉시 `OrderedTtsChunkEmitter`에 제출해 문장 단위 TTS를 수행합니다. 프런트엔드는 `audio_chunk`를 받으면 곧바로 큐에 넣고 재생하며, `audio_complete`를 받으면 재생 큐가 자연스럽게 비워지기를 기다립니다. 이렇게 하면 첫 구간의 음성이 전체 답변의 생성과 합성이 끝나기를 기다릴 필요가 없습니다.

### 4. 컨텍스트 길이 제어하기

음성 Agent는 모든 전사, 도구 결과, 재생 상태를 컨텍스트에 밀어 넣기 쉽습니다. 단기적으로는 문제가 없지만, 긴 세션에서는 지연과 비용이 함께 상승합니다.

컨텍스트를 세 계층으로 나눌 것을 권장합니다.

- **단기 원문**: 최근 몇 턴의 완전한 전사와 답변
- **세션 요약**: 사용자의 목표, 확인된 사실, 미완료 사항
- **이벤트 상태**: 현재 재생 진행도, 인터럽트 여부, 도구 호출 결과

LLM은 오디오 프레임마다 무슨 일이 일어났는지 알 필요가 없으며, 현재 의사 결정과 관련된 신호 대 잡음비가 높은 상태를 알면 됩니다.

### 5. 전 구간 관측성

interview-guide는 Redis로 세션 상태 캐시를 구현합니다.

```java
// VoiceInterviewService.java
private static final String SESSION_CACHE_KEY_PREFIX = "voice:interview:session:";

private void cacheSession(VoiceInterviewSessionEntity session) {
    String cacheKey = getSessionCacheKey(session.getId());
    RBucket<VoiceInterviewSessionEntity> bucket = redissonClient.getBucket(cacheKey);
    bucket.set(session, Duration.ofHours(CACHE_TTL_HOURS));
}
```

프로덕션 환경에서는 다음도 기록해야 합니다.

- 업링크 오디오 길이
- 유효한 사람 목소리 길이
- ASR 토큰 또는 분 단위 사용량
- LLM 입출력 토큰
- TTS 글자 수, 오디오 초 수, 인터럽트로 잘려 나간 초 수
- 턴마다의 엔드 투 엔드 지연과 취소 횟수

이런 지표가 없으면 음성 Agent의 비용은 수렴시키기 매우 어렵습니다.

## 음성 Agent는 앞으로 어떻게 발전할 수 있는가?

interview-guide는 가장 기본적인 버전이며, 최적화할 수 있는 부분이 아직 많습니다.

### 클라우드-엣지 하이브리드

현재 interview-guide는 기본적으로 "클라우드 중심" 설계입니다. 고도화 방향은 더 많은 기능을 엣지로 내리는 것입니다.

| 단계 | 현재                  | 발전 방향                         |
| ---- | --------------------- | -------------------------------- |
| VAD  | 엣지 VAD + 서버 VAD | 엣지 VAD만 사용해 서버 부담 감소       |
| ASR  | 클라우드 전용                | 단순한 명령은 엣지에서, 복잡한 인식은 클라우드에서   |
| LLM  | 클라우드 전용                | 소형 모델을 엣지의 폴백으로 두어 오프라인에서도 사용 가능         |
| TTS  | 클라우드 전용                | 고정 안내음은 엣지에서, 자연스러운 대화는 클라우드에서 |

클라우드-엣지 하이브리드는 모든 모델을 클라이언트에 밀어 넣는 것이 아닙니다. 더 안정적인 방법은, 실시간성이 강하고 프라이버시에 민감하며 오프라인 폴백이 필요한 기능을 우선 엣지로 내리고, 대규모 모델의 이해, 복잡한 추론, 통합 감사가 필요한 기능은 클라우드에 두는 것입니다.

### 로컬 모델 배포

데이터 컴플라이언스 요구 사항이 있다면 ASR과 TTS를 로컬에 배포하는 것을 고려할 수 있습니다.

- **ASR**: faster-whisper, FunASR, SenseVoice
- **TTS**: piper1-gpl(기존 Piper는 아카이브됨), Fish Speech, CosyVoice

**주의**: 기존 Piper 저장소(rhasspy/piper)는 2025년 10월에 아카이브되었고 개발은 [OHF-Voice/piper1-gpl](https://github.com/OHF-Voice/piper1-gpl)로 이전되었습니다. piper1-gpl은 GPL-3.0을 채택하고 있으므로 상용 프로젝트에서는 오픈소스 컴플라이언스 요구 사항을 평가해야 합니다. 프로젝트가 현재 새로운 메인테이너도 모집하고 있어 장기 지원에는 불확실성이 있습니다. Fish Speech는 Apache 2.0이 아닙니다. 현재 모델, 코드, 문서는 [Fish Audio Research License](https://github.com/fishaudio/fish-speech/blob/main/LICENSE)의 적용을 받으며, 연구 및 비상업적 용도로는 무료로 사용할 수 있지만 상업적 용도는 Fish Audio로부터 별도의 서면 허가를 받아야 합니다. CosyVoice 역시 코드, 모델 가중치, 음성 리소스의 라이선스를 각각 확인해야 합니다.

로컬 배포의 장점은 제어 가능하고 오프라인에서 쓸 수 있다는 점입니다. 단점은 **엔지니어링 비용이 높다**는 것입니다. GPU/메모리/동시성 용량을 직접 부하 테스트해야 하고, 스트리밍 추론, 모델 핫 로딩, VRAM 회수도 모두 직접 구현해야 합니다.

### 네이티브 Realtime API

캐스케이드 파이프라인의 지연과 자연스러움을 더는 끌어올릴 수 없다면 네이티브 Realtime API를 평가해 볼 수 있습니다.

- OpenAI Realtime API(WebRTC, WebSocket, SIP를 지원하며, 구체적인 모델 이름은 설정이나 모델 게이트웨이에서 읽어 옴)
- Gemini Live API
- 알리바바 퉁이 Qwen-Omni

이런 API는 ASR, LLM, TTS를 통합된 멀티모달 파이프라인으로 융합하므로, 지연과 자연스러움에서 보통 우위가 있습니다. 대가 또한 현실적입니다. 중간 과정이 더 블랙박스이고, 비용 모델이 빠르게 바뀌며, 디버깅과 감사에는 별도의 설계가 필요합니다.

OpenAI는 2025년 8월 Realtime API를 GA로 올리면서 전용 음성 모델 `gpt-realtime`을 발표했습니다. Realtime 모델은 업데이트가 빠르므로, 프로덕션 코드에서 모델 이름을 비즈니스 로직 곳곳에 흩어 두지 말고 설정 센터나 모델 게이트웨이에서 일괄 관리하며, 출시 전에 현재 모델 카탈로그를 확인해야 합니다.

GA 발표 시 Realtime API는 다음과 같은 몇 가지 기능을 함께 제공하거나 보강했습니다.

1. **원격 MCP 서버 지원**: 캐스케이드 방식처럼 외부 도구를 호출할 수 있습니다.
2. **이미지 입력 지원**: 모델이 사용자가 보고 있는 화면 내용을 바탕으로 대화할 수 있습니다.
3. **SIP 전화 연동**: 기존 전화망과의 연결을 지원합니다.

가격도 고정해서 적어 두지 마세요. Realtime 모델은 보통 텍스트, 오디오, 캐시 입력, 출력 등으로 과금 기준을 나누므로, 실제로 연동하기 전에는 반드시 공식 pricing 페이지를 기준으로 삼아야 합니다.

### 인터럽트 경험 최적화

현재 interview-guide의 인터럽트는 "조용히 버리기"입니다. AI가 말하는 동안 사용자의 목소리는 아예 전송하지 않습니다. 이 방식은 단순하지만 경험이 충분히 자연스럽지 않습니다.

더 나은 방법은 다음과 같습니다.

- AI가 말하는 동안에도 오디오를 계속 수신하되 ASR로는 보내지 않음
- 사용자 목소리가 검출되면 먼저 AI의 재생 음량을 낮춤(갑자기 멈추는 것이 아니라 점진적으로)
- 인터럽트 후에도 이미 재생된 내용의 컨텍스트를 보존

### 멀티모달 확장

interview-guide는 현재 음성만 지원합니다. 다음과 같이 확장할 수 있습니다.

- **음성 + 화면 공유**: 면접관이 지원자의 IDE를 볼 수 있음
- **음성 + 카메라**: 지원자의 표정과 몸짓 언어를 봄
- **음성 + 화이트보드**: 함께 아키텍처 다이어그램을 그림

이런 멀티모달 기능에는 더 복잡한 스트림 관리와 상태 동기화가 필요합니다.

## 면접에서 AI 음성 시스템 질문에는 어떻게 답할까?

면접관이 "실시간 음성 Agent를 어떻게 설계하시겠습니까?"라고 묻는다면 다음 흐름으로 답할 수 있습니다.

1. **먼저 파이프라인을 분해합니다**: 클라이언트가 오디오를 수집하고, VAD가 발화 경계를 판단하며, ASR이 스트리밍으로 전사하고, LLM이 의도 이해와 도구 호출을 수행하며, TTS가 스트리밍으로 합성하고, 클라이언트는 받으면서 재생합니다.
2. **그다음 난제를 설명합니다**: 실시간 음성의 핵심 난제는 엔드 투 엔드 지연, 사용자 인터럽트, 소음 환경, 컨텍스트 상태, 클라우드-엣지 협업입니다.
3. **그다음 상태 머신을 설명합니다**: listening, thinking, speaking, interrupted 등의 상태를 관리해야 하며, 인터럽트 시에는 재생을 취소하고 생성을 취소하며, 재생된 컨텍스트와 재생되지 않은 컨텍스트를 처리해야 합니다.
4. **마지막으로 선택 기준을 설명합니다**: 클라우드 API는 출시가 빠르고, 로컬 모델은 제어 가능하지만 엔지니어링 비용이 높습니다. 클라우드-엣지 하이브리드와 Speech-to-Speech API가 적합한지는 지연, 컴플라이언스, 비용, 관측성 요구 사항에 따라 평가해야 합니다.

## 정리

AI 음성 Agent는 실시간 오디오 스트림 파이프라인입니다. VAD가 대화 턴을 결정하고, ASR, LLM, TTS는 스트리밍으로 이어져야 하며, 재생, 인터럽트, 취소, 세션 상태는 함께 협력해서 처리되어야 합니다. 캐스케이드 방식은 중간 과정을 제어하고 감사하기 더 쉽고, 네이티브 실시간 모델은 지연과 자연스러움에서 유리할 수 있습니다. 클라우드와 엣지를 어떻게 나눌지는 실시간성, 프라이버시, 오프라인 폴백, 비용, 운영 역량을 종합해 판단해야 합니다. 어떤 방식을 택하든, 세 번의 API 호출을 단순히 직렬로 이은 것이 아니라 취소할 수 있고, 관측할 수 있고, 서비스 저하(Fallback)로 전환할 수 있는 시스템으로 설계해야 합니다.
