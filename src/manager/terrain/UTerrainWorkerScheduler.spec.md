# UTerrainWorkerScheduler 명세

> 상태: 구현 관찰 초안

## 목적과 책임

Worker별 실행 순서를 유지하면서 동일 타일의 대기 작업을 최신 세대·리비전으로 병합하고 Admission 한도 안에서 처리한다.

```spec
UTerrainWorkerScheduler
    enqueue(workerIndex, callback, opt):
        동일 tile slot에는 최신 generation과 revision 작업 하나만 유지한다.
        동일 generation의 대기 작업 갱신은 최초 Promise owner를 유지한다.
        새 generation은 revision이 낮아도 이전 generation 대기 작업을 교체한다.
        동일 generation과 revision이 Required Coverage로 승격되면 기존 background 작업을 교체한다.
        Worker별 live 대기 Queue는 Soft Limit 8, Hard Limit 16으로 제한한다.
    _recordPreparationTime(elapsed):
        화면 갱신이 가능한 열린 탭에서는 도형 변경과 모든 Worker 대기열의 메인 스레드 동기 준비 시간을 합산한다.
        누적 6ms 이상이면 다음 작업을 꺼내기 전에 yieldForRendering으로 화면 갱신 기회를 주고 시간을 초기화한다.
        대기 중 최신 요청 병합·취소·우선순위 조정을 허용하며 재개 시 해제 여부와 예산을 다시 확인한다.
        이미 시작한 단일 작업은 중단하지 않는다. 비동기 응답 대기는 합산하지 않으며 숨은 탭에서는 새 화면 대기를 시작하지 않는다.
```

## 공개 계약과 제약

- 실행 중인 작업은 강제 중단하지 않고 dispatch 전 최신성 검사로 결과 반영을 막는다.
- 대기 Queue의 동일 타일 작업은 세대별로 중복 보관하지 않는다.
- Soft·Hard limit 설정값은 live 대기 Queue 상한을 넘을 수 없다.

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
