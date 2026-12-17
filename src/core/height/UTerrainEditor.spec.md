# UTerrainEditor 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

앱에 속한 지표면 편집의 정의·순서·버전을 한 곳에 보관한다. 자유영역·높이·경사·브러시 편집을 준비한 다음 확정하고, 미리보기·취소·실행 취소·다시 실행·저장과 복원을 같은 정본에서 처리한다. 원본 고도 조회 함수가 연결되면 편집 스냅샷의 연산을 평가해 지정한 월드 XY의 높이를 제공한다.

### 1.2 책임 범위

편집 레코드, 한 개의 편집 세션, 제한된 변경 이력과 재생성 가능한 높이 평가 상태를 소유한다. 높이 평가는 원본 고도 요청, 고정 격자의 높이 준비, 편집 단계의 공간 검색, 계산 결과의 재사용과 지역 무효화를 맡는다. 앱은 원본 레이어를 합성하고 갱신할 타일을 고른다. 고도 레이어가 계산 결과를 타일 지오메트리에 기록한다.

### 1.3 주요 동작 방식

입력을 독립 자료로 검증·정규화한 준비 객체를 발급한다. 확정 시 준비 당시 revision을 확인하여 정본과 변경 이력을 동기적으로 교체하고, 변경 범위와 독립 snapshot을 협력자에게 전달한다. 반영 Promise의 실패는 확정된 정본과 구분한다.

원본과 평활화 표본은 EPSG:3857 원점과 고정 간격의 격자에서 준비한다. 격자 표본은 필요한 단계까지 맞춰 보간하고, 이후 편집은 조회 위치에서 순서대로 적용한다. 경사 삼각형 교차와 높이 보간은 `UHeightUtil`을 사용한다. 변경 범위와 계산 의존 관계로 다시 준비할 높이를 정한다.

### 1.4 주요 사용처와 연계 대상

`U3dApp`이 앱당 한 인스턴스를 제공하고 원본 고도 조회와 `onChange`를 연결한다. 앱은 편집 후보, 타일 정점의 높이와 편집 기준 높이를 같은 편집기에 요청한다. 기존 `CustomLand` 분석의 호환 제어부는 레코드의 `legacyOptions`와 변경 알림으로 공개 핸들을 연결한다. 레코드의 `textureUrl`은 표시 제어부에 전달할 주소이며 편집기는 표시 자원을 소유하지 않는다.

## 2. 요구사항과 품질 기준

```spec
준비·입력 검증·revision 충돌 실패는 확정된 편집을 바꾸지 않는다.
정본과 공개 읽기 결과 사이에서 배열·객체 참조를 공유하지 않는다.
확정 revision과 레코드 version은 실행 취소·복원 때도 감소하지 않는다.
형상 입력이 같은 메타데이터·순서 변경에서는 shapeVersion을 유지한다.
앱당 세션은 하나이며 새 브러시 표본은 기존 표본 뒤에 모두 추가한다.
프레임 안의 미리보기 요청은 최신 입력으로 모으고 각 호출자의 Promise를 종결한다.
실행 취소 이력은 직렬화 크기 추정 한도 안에서 유지한다.
동일한 원본·격자·편집 스냅샷에서 같은 XY의 최종 높이는 격자 청크의 평가 순서와 표시 타일 LOD에 의존하지 않는다.
원본 응답의 실제 NoData는 NaN으로 전달한다. 조회 준비 중에는 pending을 반환하며 원본 요청 실패와 취소는 거절한다.
평탄·경사·높이 이동과 이웃을 읽지 않는 브러시는 조회 위치에서 순서대로 평가한다.
평활화는 작업 격자에서 계산한다. 각 격자 정점에서 마지막 높이 변경 직후의 높이와 편집 단계 위치를 보관한다.
편집 단계의 쓰기 영역과 평활화 읽기 영역을 별도 RBush에 등록하고 지역 후보를 적용 순서대로 평가한다. 같은 스냅샷의 단계와 인덱스는 여러 조회에서 공유한다.
최종점 결과는 정확한 XY와 기여 격자 표본의 버전 및 지역 편집 내용으로 식별한다. 다른 지역의 편집만 바뀌면 유효한 결과를 재사용한다.
브러시 획에 표본을 추가해도 실제 위치·압력·범위와 적용 설정이 같은 앞부분의 단계는 재사용한다.
연속 미리보기에서는 실제 계산 입력이 같은 브러시 앞부분의 계산 자료를 재사용하고, 달라진 끝부분과 새 표본의 단계만 준비한다. 기존 snapshot의 단계·공간 인덱스는 변경하지 않는다.
마지막 순서에 추가하는 높이기·낮추기 미리보기는 같은 월드 XY의 유효한 확정 높이를 재사용한다. 기존 편집 순서, NoData와 미준비의 구분, 편집 선택 여부는 유지한다.
공개 snapshot과 변경 알림 수신자별 독립 복사 계약을 유지하며, 외부로 전달하기 전의 내부 임시 snapshot에서는 중복 깊은 복사를 생략한다.
캐시는 원본·결과 높이 배열, 최종점 결과, 브러시 확정 높이와 사면 검색 자료를 합산하여 설정된 바이트 예산 안에서 보관한다. 필요한 결과가 예산을 초과하면 준비 요청을 거절한다.
```

## 3. 정규 자연어 수도코드

```spec
UTerrainPoint 타입 정의
    x, y: number
        유한한 월드 EPSG:3857 평면 좌표
UTerrainBrushSample extends UTerrainPoint 타입 정의
    pressure?: number
        0 이상 1 이하이며 생략하면 1
    duration?: number
        시간형 raise·lower의 유한한 0 이상 적용 시간(초)이며 같은 획의 모든 표본에 제공한다. 0은 높이를 바꾸지 않는다.
UTerrainBounds 타입 정의
    minX, minY, maxX, maxY: number
        월드 EPSG:3857 영향 범위이며 최소가 최대를 넘지 않는다.
UTerrainRegion 타입 정의
    kind: 'polygon' | 'circle' | 'rectangles'
    rings?: Array<Array<UTerrainPoint>>
        polygon의 외곽 링과 구멍 링
    center?: UTerrainPoint
        circle의 중심
    radius?: number
        circle의 양수 지상 반지름(m)
    rectangles?: Array<UTerrainBounds>
        rectangles의 월드 사각형 목록이다. 각 사각형의 내부와 경계를 하나의 영역으로 다룬다.
UTerrainOperation 부분 타입 명세
    이 명세에서 사용하는 필드:
        kind: 'setHeight' | 'offsetHeight' | 'slope' | 'brush' | 'legacySlope'
        height?, delta?, slopeX?, slopeY?: number
            목표 고도·높이 변화(m)와 경사 계수
        anchor?: UTerrainPoint
            slope의 기준 위치
        mode?: 'raise' | 'lower' | 'flatten' | 'smooth'
        radius?, strength?, softness?, spacing?, iterations?: number
            브러시 반지름(m)·강도·0~1 부드러움·표본 간격(m)·양수 정수 반복 수
        samples?: Array<UTerrainBrushSample>
            저장 순서대로 적용할 브러시 표본
        flatRings?: Array<Array<UTerrainPoint>>
            legacySlope의 평탄 영역
        triangles?: Array<number>
            legacySlope의 월드 XYZ 삼각형이며 삼각형마다 9개 유한수
        originZ?: number
            legacySlope의 아래 방향 교차 조회 시작 월드 높이
UTerrainMetadata 타입 정의
    문자열 키별 유한 JSON 값, JSON 배열 또는 JSON 일반 객체
UTerrainEditDefinition 타입 정의
    id?, ownerId?: string
        사용자 ID와 소유 분석 이름
    order?: number
        0 이상 안전 정수 우선순위
    region?: UTerrainRegion | null
        브러시는 null을 허용한다.
    operation: UTerrainOperation
    textureUrl?: string | null
        공백만으로 이뤄지지 않은 표시 텍스처 주소다. 변경에서 생략하면 기존 주소를 유지하며 null을 지정하면 주소를 제거한다.
    legacyOptions?: UTerrainMetadata
        런타임 객체를 제외한 기존 공개 옵션
UTerrainEditRecord 타입 정의
    editId, id, ownerId: string
    order, version, shapeVersion: number
    region: UTerrainRegion | null
    operation: UTerrainOperation
    bounds: UTerrainBounds
    textureUrl?: string
        표시 텍스처 주소다. 주소가 없는 레코드에서는 속성을 생략한다.
    legacyOptions?: UTerrainMetadata
UTerrainEditCandidate 타입 정의
    bounds: UTerrainBounds
        한 편집 단계의 쓰기 범위
    record: UTerrainEditRecord
        해당 단계의 입력 편집 레코드
UTerrainEditCandidates 타입 정의
    bounds: UTerrainBounds
        조회 영역의 복사본
    entries: Array<UTerrainEditCandidate>
        조회 영역과 교차하거나 접촉한 단계별 쓰기 후보
    records: Array<UTerrainEditRecord>
        같은 후보를 편집 ID로 중복 제거한 적용 순서의 레코드
UTerrainChangeRequest 타입 정의
    kind: 'add' | 'update' | 'remove' | 'reorder'
    editId?: string
    definition?: Partial<UTerrainEditDefinition>
    order?: number
UTerrainPreparedChange 타입 정의
    kind: 'add' | 'update' | 'remove' | 'reorder'
    editId: string
    baseRevision: number
    before, after: UTerrainEditRecord | null
    bounds: UTerrainBounds
UTerrainSnapshot 타입 정의
    revision: number
    records: Array<UTerrainEditRecord>
    previewId?: string
    previewVersion?: number
UTerrainChange 타입 정의
    kind: 'add' | 'update' | 'remove' | 'reorder' | 'import' | 'undo' | 'redo' | 'cancel'
    before, after: UTerrainEditRecord | null
        다중 레코드를 바꾼 import와 그 이력에서는 null이며 snapshot이 전체 결과를 제공한다.
    bounds: UTerrainBounds | null
        이전·이후 영향 범위의 합집합
    revision: number
    preview: boolean
UTerrainCommitReceipt 타입 정의
    revision: number
    editId: string | null
    applied: Promise<void>
        협력자와 변경 리스너의 후속 반영 완료·실패이며 원격 전체 타일 로드 완료를 뜻하지 않는다.
UTerrainSessionUpdate 타입 정의
    definition?: Partial<UTerrainEditDefinition>
    appendSamples?: Array<UTerrainBrushSample>
    appendRectangles?: Array<UTerrainBounds>
        rectangles 영역의 setHeight 추가·수정 세션에만 사용할 수 있다. 다른 필드와 함께 사용할 수 없다. 빈 배열은 준비된 영역을 미리보기에 반영한다.
UTerrainExportState 타입 정의
    format: 'union3d-terrain-editor'
    version: 1
    revision: number
    replaySettings: UTerrainReplaySettings | null
        저장 당시 고정한 격자·원본 조회 설정
    records: Array<UTerrainEditRecord>
UTerrainReplaySettings 타입 정의
    cellSize: number
        양수 월드 EPSG:3857 표본 간격
    chunkSize: number
        양수 안전 정수 청크 표본 수
    dataLevel: number
        0 이상 Number.MAX_SAFE_INTEGER 미만 안전 정수 원본 조회 레벨
UTerrainHistoryState 타입 정의
    undoCount, redoCount, bytes, byteLimit: number
UTerrainEditorCO 타입 정의
    onChange?: UTerrainChangeListener
    historyByteLimit?: number
        생략하면 16777216, 0이면 이력을 보관하지 않는다.
    replaySettings?: UTerrainReplaySettings | null
        생략하면 null이며 import에서 저장 설정과 같아야 한다.
    sampleBase?: UHeightSurfaceBaseSampler
        에디터에서 높이 평가를 제공할 때 사용할 합성 원본 고도 조회 함수
    cacheByteLimit?: number
        높이 평가 캐시의 바이트 예산이며 생략하면 67108864이다.
UTerrainChangeListener 함수 타입 정의
    (change: UTerrainChange, snapshot: UTerrainSnapshot) -> void | Promise<void>
    인터페이스: 수신자는 독립 자료를 받는다. 호출할 때 this를 지정하지 않는다. 비동기 협력자는 snapshot의 revision·미리보기 식별자·버전으로 낡은 결과를 버린다.
UTerrainSnapshotListener 함수 타입 정의
    (change: UTerrainChange, snapshot: UTerrainSnapshot, directRectangles?: ReadonlyArray<UTerrainBounds>) -> void | Promise<void>
    인터페이스: 엔진 수신자는 변경과 snapshot을 읽기 전용으로 공유한다. 즉시 미리보기에는 이번에 추가한 사각형을 함께 받는다.
UTerrainChangeListenerOptions 타입 정의
    includePreview?: boolean
        생략하면 true이다. false이면 미리보기 확대·교체·취소 알림을 건너뛴다.

UHeightSurfaceBaseSampler 함수 타입 정의
    (points: Array<UTerrainPoint>, signal?: AbortSignal) -> Promise<Array<number>>
    인터페이스: EPSG:3857 위치의 최종 원본 합성 고도를 실제 미터로 반환한다. NaN만 실제 NoData이며 로딩 실패는 거절한다.

UTerrainHeightStateOptions 타입 정의
    이 명세에서 사용하는 필드:
        sampleBase: UHeightSurfaceBaseSampler
        cellSize?: number
            EPSG:3857 표본 간격이며 생략하면 8이다.
        chunkSize?: number
            격자 청크 한 변 표본 수이며 생략하면 32이다.
        cacheByteLimit?: number
            원본·결과 배열, 최종점 조회 결과와 사면 검색 자료의 합산 예산이며 생략하면 67108864이다. 최종점 결과는 추정 크기로 계산한다.

UHeightSurfaceSample 타입 정의
    status: 'ready' | 'pending' | 'noData'
    height?: number
        ready에서만 제공하는 실제 미터 높이
    edited: boolean
        기여 평활화 표본 또는 조회 위치에 편집 선택이 있는지 여부
    version: string
        사용한 지역 결과 버전의 조합

UHeightSurfaceSamples 타입 정의
    status: 'ready' | 'pending'
    heights: Float64Array
        입력 순서의 미터 높이. 미준비·자료 없음은 NaN
    valid, edited: Uint8Array
        유효 고도와 편집 선택을 각각 0 또는 1로 표시
    version: string
        사용한 지역 결과의 버전 조합

UHeightSurfacePlan 타입 정의
    key: string
    chunkX, chunkY: number
    bounds, readBounds: UTerrainBounds
        출력 영역과 평가에 필요한 원본·앞선 연산 범위
    steps: Array<UHeightSurfaceStep>
    previewId: string | null

UHeightSurfaceSlopeTriangle 부분 타입 명세
    이 명세에서 사용하는 필드:
        minX, minY, maxX, maxY: number
            월드 XY 검색 범위
        offset, cx, cy, aX, aY, bX, bY, determinant, az, bz, cz: number
            배열 순번과 삼각형 교차 계산에 필요한 계수·기준 좌표·정점 높이

UHeightSurfaceSlopeIndex 타입 정의
    key: number
    content: string
        삼각형 수치 배열의 비교 키
    tree: RBush
        월드 XY에 따른 삼각형 후보 검색
    always: Array<UHeightSurfaceSlopeTriangle>
        모든 조회에서 교차를 판정할 수치 불안정 삼각형
    bytes: number

UHeightSurfaceStage 타입 정의
    record: UTerrainEditRecord
        현재 snapshot의 레코드이며 계산 자료를 재사용해도 현재 레코드로 연결한 새 단계 객체를 만든다.
    bounds: UTerrainBounds
        실제 단계의 쓰기 범위
    signature, context, content: string
        짧은 비교값·공유하는 실제 내용·개별 단계의 실제 내용
    dab: UTerrainBrushSample | null
        거리 재표본화한 중심 또는 적용 시간을 보관한 브러시 표본
    radius, pressure, halo: number
        브러시의 투영 반경, 압력, 평활화에서 추가로 읽는 셀 수
    slopeKey: number | null
        보관된 사면 검색 자료의 식별자
    rectangleIndex?: RBush
        사각형 영역의 점 포함 여부를 판정하는 단계별 공간 인덱스

UHeightSurfaceStep 부분 타입 명세
    이 명세에서 사용하는 필드:
        stage: UHeightSurfaceStage
        index: number
            전체 정순 단계 목록에서의 위치
        output: UTerrainBounds

UHeightSmoothPreviewPage 타입 정의
    stageIndex: number
        전체 단계 순번
    firstColumn, firstRow: number
        보관한 월드 격자 사각형의 첫 열과 첫 행
    width: number
        보관한 사각형의 열 수
    heights: Float64Array
        보관한 사각형의 유한 높이이며 미계산 값은 NaN이다.

UHeightSmoothPreviewCache 타입 정의
    previewId: string | null
        다듬기 미리보기 식별자이며 확정 단계만 보관하면 null이다.
    revision: number
        기준 확정 편집 번호
    records: Array<UTerrainEditRecord>
        확정 편집 순서
    stages: Array<UHeightSurfaceStage>
        이전 높이가 유효한 전체 단계 순서
    pages: Map<string, UHeightSmoothPreviewPage>
        단계와 월드 격자 블록별 높이를 보관한다.
    bytes: number
        보관한 높이 배열의 바이트 합계

UHeightSurfaceCacheEntry 부분 타입 명세
    이 명세에서 사용하는 필드:
        heights: Float64Array
            원본 또는 정점별 마지막 smooth 변경 직후의 실제 높이
        edited: Uint8Array | null
            보관한 smooth 결과의 선택이며 원본 항목은 null
        checkpoints: Uint32Array | null
            마지막 smooth 변경 단계의 지역 순번이며 0은 원본, 원본 항목 자체는 null

UHeightSurfaceTileSampling 타입 정의
    stages: Array<UHeightSurfaceStage>
        동기 정점 묶음이 공유하는 같은 snapshot의 전체 단계
    chunkPlan: UHeightSurfacePlan | null
        직전에 조회한 청크의 계획
    chunkEntry: UHeightSurfaceCacheEntry | null
        직전에 조회한 청크의 높이 결과
    cornerCandidates: Map<string, Array<UHeightSurfaceIndexedStage>>
        격자 좌표와 재평가할 단계 범위가 같은 보정 후보

UHeightSurfaceCorner 타입 정의
    x, y, weight, height, resume: number
        월드 XY·삼각 보간 가중치·보관 높이·평가를 재개할 전체 단계 위치
    edited: boolean
        보관한 prefix의 선택 여부
    readBounds: UTerrainBounds
        보관 높이의 읽기 의존 영역
    candidates: Array<UHeightSurfaceIndexedStage>
        같은 위치에서 재평가할 순서 있는 후보

UHeightSurfaceIndexedStage 타입 정의
    UTerrainBounds & {index: number}
        레코드 참조 없이 단계의 경계와 전체 순번만 보관한다. 조회 중인 snapshot의 단계 목록에서 순번으로 실제 단계를 찾는다.

UHeightSurfaceTreeNode 타입 정의
    UTerrainBounds & {leaf: boolean, height: number, children: Array<UHeightSurfaceTreeNode | UHeightSurfaceIndexedStage>}
        선택한 삽입 경로를 복사하는 내부 공간 트리의 노드

UHeightSurfaceStageTree 타입 정의
    RBush & {fork: () -> UHeightSurfaceStageTree}
        포크 뒤 삽입·bulk 등록·검색에 사용하며 이전 snapshot과 공유하는 노드는 변경하지 않는다.

UHeightSurfaceSpatial 타입 정의
    writes, reads: UHeightSurfaceStageTree
        단계 쓰기 영역과 smooth 이웃 읽기 영역 인덱스

UHeightSurfaceBrushCompilation 타입 정의
    context: string
        브러시 공통 설정의 실제 내용
    dabs: Array<UTerrainBrushSample>
        정규화 또는 거리 재표본화한 입력
    stages: Array<UHeightSurfaceStage>
        현재 snapshot의 레코드에 연결한 브러시 단계
    distance: UHeightSurfaceBrushDistance | null
        진행 중인 다듬기 획의 거리 표본 준비 자료

UHeightSurfaceBrushDistance 타입 정의
    samples: ReadonlyArray<UTerrainBrushSample>
        앞부분 비교에 사용할 불변 입력 표본
    path: Array<UTerrainBrushSample>
        중간 표본을 접은 경로
    carries, dabCounts: Array<number>
        경로의 각 점에서 다음 선분으로 넘길 잔여 거리와 그 점까지 생성한 거리 표본 수. 임시 끝 표본은 개수에서 제외한다.

UHeightSurfaceCompilation 타입 정의
    revision: number
    previewId: string
    baseRecords: Array<UTerrainEditRecord> | null
        미리보기 앞쪽에 공유하는 내부 확정 목록
    brushes: Map<string, UHeightSurfaceBrushCompilation>
        편집 ID별 최신 브러시 준비 자료
    stages: Array<UHeightSurfaceStage>
        현재 snapshot의 전체 단계
    spatial, beforeLast: UHeightSurfaceSpatial
        전체 단계와 마지막 단계 삽입 직전의 공간 인덱스

UHeightCommittedCompilation 타입 정의
    records: Array<UTerrainEditRecord>
        편집기가 정렬한 확정 레코드 목록
    stages: Array<UHeightSurfaceStage>
        확정 목록의 평가 단계
    spatial, beforeLast: UHeightSurfaceSpatial
        전체 단계와 마지막 단계 삽입 직전의 공간 인덱스
    brushAppendStart?: number
        이전 확정 목록 끝에 높이기·낮추기 획 한 건만 추가한 관계가 확인된 경우 새로 추가한 단계의 시작 위치

UHeightSurfacePointEntry 타입 정의
    UTerrainBounds & {key: string, value: UHeightSurfaceSample, bytes: number, previewId: string | null, readBounds: UTerrainBounds, brushBaseRevision?: number}
        UTerrainBounds는 조회 XY와 기여 격자 정점의 출력 범위이며 readBounds는 원본 읽기 의존 범위다. brushBaseRevision은 높이기·낮추기 미리보기에 재사용할 확정 높이의 확정 revision이다.

UHeightSurfaceStageDelta 타입 정의
    bounds: UTerrainBounds | null
        추가·삭제 단계의 쓰기 범위 합집합이며 같은 내용이면 null
    firstIndex: number
        현재 목록에서 후속 smooth 전파를 시작할 전체 단계 위치

UHeightSurfaceDirtyBounds 타입 정의
    UTerrainBounds & {pointwisePreview?: string, brushCircles?: ReadonlyArray<UHeightSurfaceBrushCircle>}
        표시 타일에 다시 반영할 영역이다. pointwisePreview는 보간 뒤의 실제 XY에만 작용하는 미리보기의 식별자와 버전을 결합한 값이다. brushCircles는 해당 미리보기의 이전 또는 현재 입력에서 바뀐 원형 범위다.

UHeightSurfaceBrushCircle 타입 정의
    x, y, radius: number
        브러시 표본의 중심과 반경을 같은 월드 좌표계로 나타낸 값이다.

UHeightSurfaceStageGroups 타입 정의
    Map<string, Map<string, Array<UHeightSurfaceStage>>>
        공통 내용·개별 내용별 단계이며 같은 내용의 중복도 보존한다.

UHeightSurfaceJob 부분 타입 명세
    이 명세에서 사용하는 필드:
        readBounds, outputBounds: UTerrainBounds
            원본 읽기 의존 범위와 준비할 출력 범위

UTerrainHeightState 부분 타입 명세
    이 명세에서 사용하는 필드:
        compiled: WeakMap<UTerrainSnapshot, Array<UHeightSurfaceStage>>
        latestCompilation: UHeightSurfaceCompilation | null
            연속 미리보기의 계산과 인덱스를 재사용할 최신 한 건이며 이전 준비 자료의 연결은 보관하지 않는다.
        committedCompilation: UHeightCommittedCompilation | null
            내부 확정 목록에서 재사용할 최신 단계와 인덱스
        committedStageCounts: WeakMap<Array<UTerrainEditRecord>, number>
            알려진 확정 목록을 공통 앞부분으로 삼을 때 건너뛸 단계 수
        previewSignatures: Set<string>
            확정 앞부분을 재사용한 미리보기 끝부분의 비교값 정리 대상
        spatial: WeakMap<Array<UHeightSurfaceStage>, UHeightSurfaceSpatial>
        plans: WeakMap<UTerrainSnapshot, Map<string, UHeightSurfacePlan>>
        points: Map<string, UHeightSurfacePointEntry>
            정확한 XY의 최종 조회 결과와 브러시 확정 높이를 보관하는 LRU다.
        pointOutputs: RBush
            최종점 캐시 항목을 조회 위치와 기여 격자 정점의 출력 범위로 검색한다.
        pointBytes, pointByteLimit: number
        slopeIndices: Map<number, UHeightSurfaceSlopeIndex>
        slopeContents: Map<string, number>
        slopeBytes, slopeByteLimit: number
        cacheByteLimit: number
            높이 배열·다듬기 단계 배열·최종점·브러시 확정 높이·사면 검색 자료의 합산 예산
        bytes: number
            원본·결과 높이 배열과 다듬기 단계 배열의 바이트 합계
        smoothPreviewCache: UHeightSmoothPreviewCache | null
            확정 지형과 다듬기 미리보기에서 재사용할 단계별 높이
        jobs: Set<UHeightSurfaceJob>
        pins: Map<string, number>
            준비 중인 결과의 보관 횟수

UTerrainEditor 클래스 정의
    static OPT_KEYS: Array<string> = ['onChange', 'historyByteLimit', 'replaySettings', 'sampleBase', 'cacheByteLimit']
    #records: Map<string, UTerrainEditRecord> = 빈 Map
    #orderedRecords: Array<UTerrainEditRecord> | null = null
        같은 정본에서 내부 snapshot이 공유하는 순서대로 정렬한 확정 레코드 배열이다. 정본을 교체하거나 편집기를 종료할 때 참조를 비운다.
    #disposeListeners: Set<Function> = 빈 Set
        편집기 종료 시 외부 표시 자원을 해제하는 동기 수신 함수 목록이다.
    #revision: number = 0
    #session: UTerrainEditorSession | null = null
    #brushPreviewLineage: object = 빈 객체
        새 세션을 시작하거나 세션 정의를 교체할 때 갱신하는 브러시 추가 관계 식별자
    #brushPreviewAppends: WeakMap<UTerrainBrushOperation, {lineage: object, version: number}> = 빈 WeakMap
        처음 준비한 브러시 미리보기 연산에 연결한 추가 관계 식별자와 미리보기 버전
    #heightState: UTerrainHeightState | null = null
        원본 고도 조회 함수가 연결된 편집기의 높이 평가 및 캐시 상태
    _disposed: boolean = false

    constructor(opt: UTerrainEditorCO = {})
        의존: normalizeOptionKeys — 생성자 옵션 키 정규화; 함수: {normalizeOptionKeys()}
        동작:
            옵션 키를 정규화하고 onChange 함수 여부와 이력 한도의 0 이상 안전 정수 조건을 확인한다.
            정본·준비 객체·변경 리스너·대기 반영·이력을 초기화한다.
    getRevision() -> number
        동작: 확정 revision을 반환한다.
    isDisposed() -> boolean
        동작: _disposed를 반환한다.
    get(editId: string) -> UTerrainEditRecord | null
        동작: 살아 있는 편집기와 비어 있지 않은 문자열 ID를 확인하고 레코드를 독립 복사하여 반환한다. 해당 ID가 없으면 null이다.
    list(ownerId?: string) -> Array<UTerrainEditRecord>
        동작: 살아 있는 편집기를 확인하고 제공된 ownerId가 비어 있지 않은 문자열인지 확인한다. 확정 레코드를 선택적 ownerId로 걸러 order·editId 순으로 정렬한 독립 배열을 반환한다.
    getSnapshot() -> UTerrainSnapshot
        동작:
            살아 있는 편집기의 내부 snapshot을 구성한다.
    _getSnapshot() -> UTerrainSnapshot
        인터페이스: 엔진에서 읽기 전용으로 사용한다.
        동작: 현재 확정·미리보기의 레코드 참조를 공유한다. 보이는 세션 미리보기에는 식별자·버전을 포함한다.
    _getRectangleAppendStart(previousRegion: UTerrainRegion | null, nextRegion: UTerrainRegion | null) -> number | null
    _getBrushAppendStart(previousOperation: UTerrainOperation, nextOperation: UTerrainOperation) -> number | null
        동작:
            같은 획의 정의를 유지한 채 표본을 추가하여 미리보기 버전이 증가하고 표본 수가 줄지 않았을 때, 이전 마지막 표본의 위치와 텍스처 표시 여부를 대조한다. 둘 다 같으면 이전 표본 수를 반환하고, 그 밖에는 이전 마지막 표본 인덱스를 반환한다.
            추가 관계를 확인할 수 없으면 null을 반환한다.
    _getRectangleCandidates(region: UTerrainRectanglesRegion, bounds: UTerrainBounds) -> ReadonlyArray<UTerrainBounds>
    _isSnapshotCurrent(snapshot: UTerrainSnapshot) -> boolean
        동작: 종료됐거나 확정 revision이 다르면 false이다. 보이는 세션이 있으면 previewId·previewVersion이 현재 세션과 모두 같을 때만 true이며, 없으면 두 표식이 모두 없어야 true이다. 자료 복사는 하지 않는다.

    async prepareRegion(snapshot: UTerrainSnapshot, bounds: UTerrainBounds) -> Promise<void>
        인터페이스: bounds는 EPSG:3857 영역이다. 완료 뒤 해당 영역의 삼각 보간에 필요한 표본을 동기 조회할 수 있다.
        처리 기준: 종료·원본 조회 함수 미설정·입력 오류·원본 실패·상한 초과·작업 취소는 요청을 거절한다.
        동작:
            높이 평가 상태를 구한다.
    sampleHeight(x: number, y: number, snapshot: UTerrainSnapshot) -> UHeightSurfaceSample
        인터페이스: 유한한 월드 XY 위치의 실제 미터 높이와 지역 결과 버전을 반환한다.
        동작:
            높이 평가 상태를 구한다.
    samplePoints(points: ReadonlyArray<UTerrainPoint>, snapshot: UTerrainSnapshot, cachePoints: boolean = true) -> UHeightSurfaceSamples
        인터페이스: cachePoints는 정확한 XY의 최종점 캐시를 조회하고 보관할지 지정한다.
        동작:
            입력이 배열인지 확인하고 높이 평가 상태를 구한다.
            입력 순서대로 독립 높이·유효성·편집 선택 배열을 만든다. 하나라도 준비 중이면 묶음은 pending이다. 지역 버전은 중복을 제거한 뒤 정렬해 연결한다.

    _sampleTilePoints(points: ReadonlyArray<UTerrainPoint>, snapshot: UTerrainSnapshot, displayOnly: boolean = false) -> UHeightSurfaceSamples
        역할: 타일에 기록할 화면 정점 묶음의 높이를 조회한다.
        인터페이스: displayOnly는 현재 브러시 미리보기의 화면 정점 조회에서 단계별 결과 버전 대신 미리보기 버전을 사용하고 화면용 높이 계산을 적용할지 지정한다.
        동작:
            높이 평가 상태를 구한다. displayOnly가 true이면 스냅샷이 현재 입력에 속할 때만 화면 전용 처리를 허용한다.
    _searchEditRecords(snapshot: UTerrainSnapshot, bounds: UTerrainBounds) -> Array<UTerrainEditRecord>
        인터페이스: 반환된 후보의 레코드는 입력 스냅샷과 참조를 공유하므로 읽기 전용으로 사용한다.
        동작:
            높이 평가 상태를 구한다.
    _searchEditCandidates(snapshot: UTerrainSnapshot, bounds: UTerrainBounds, parentEntries?: ReadonlyArray<UTerrainEditCandidate>) -> UTerrainEditCandidates
        인터페이스: parentEntries는 같은 스냅샷에서 현재 조회 영역을 모두 포함하는 범위의 후보이며, 빈 배열도 유효하다. 반환된 자료는 읽기 전용으로 사용한다.
        동작:
            높이 평가 상태를 구한다.
    _invalidateHeightResults(change: UTerrainChange | null = null, snapshot?: UTerrainSnapshot, previousSnapshot?: UTerrainSnapshot) -> UHeightSurfaceDirtyBounds | null
        인터페이스: previousSnapshot을 제공하면 현재 snapshot도 필요하다. 두 스냅샷을 비교할 때 null은 높이 변경 없음을 뜻한다. 이전 스냅샷 없이 변경 범위가 null이면 높이 결과 전체를 무효화한다.
        동작:
            높이 평가 상태를 구한다.
    _invalidateHeightSources(bounds: UTerrainBounds | null = null) -> void
        동작:
            높이 평가 상태를 구한다.
    releasePreview(previewId?: string) -> void
        동작:
            높이 평가 상태를 구한다.
    prepareChange(request: UTerrainChangeRequest) -> UTerrainPreparedChange
        동작:
            편집기가 살아 있는지 확인하고 요청을 검증한다.
            공개 준비 객체와 실제 준비 자료를 분리하여 현재 편집기에서 한 번만 사용할 수 있게 보관한다.

    commitChange(prepared: UTerrainPreparedChange) -> UTerrainCommitReceipt
        동작:
            활성 세션·재진입·종료 상태와 준비 객체 소유권·사용 여부·현재 revision 일치를 확인한다.
            준비한 정본과 이력을 동기적으로 교체하고 준비 객체를 소비한다.

    beginSession(request: UTerrainChangeRequest) -> string
        동작: 다른 세션이 없을 때 요청을 준비하고 독립 세션 ID·초기 정의·기준 revision을 보관한다. 추가는 준비한 editId와 정규화한 정의를 세션에 고정한다. 이후 입력을 추가해도 세션에서 제거한 textureUrl이 복구되지 않도록 주소 없는 레코드의 입력에는 null을 보관한다. 브러시는 첫 표본이 있는 입력으로 시작한다.
    _previewRectangleSession(sessionId: string, rectangles: Array<UTerrainBounds>) -> Promise<void>
        역할: 최신 순서로 추가하는 사각형 높이 지정 세션을 엔진에 즉시 표시한다.
        동작:
            현재 revision의 세션과 추가 순번을 확인한다. 다른 종류의 편집이나 예약 미리보기가 아직 반영 중인 세션을 거절한다.
            새 사각형만 검증하여 추가 전용 목록에 붙이고 취소용 누적 범위를 유지한다. 첫 호출은 초기 정의를 포함한 전체 사각형을 전달하고, 이후 호출은 정규화한 새 사각형을 직접 사용한다. 표시한 뒤 빈 입력이 오면 변경 없이 완료한다.
            세션 미리보기 버전을 올리고 프레임 예약 없이 동일 호출에서 변경을 전달한다. 엔진 수신자는 추가 사각형을 함께 받고 공개 수신자는 독립 복사본을 받는다. 수신자의 비동기 완료는 반환 Promise로 전달한다.
    async _previewBrushSession(sessionId: string, appendSamples: Array<UTerrainBrushSample>) -> Promise<void>
        역할: 브러시가 표본을 모은 프레임에 미리보기 반영을 시작한다.
        동작: 호출자가 반영 대기를 보관할 수 있도록 마이크로태스크로 넘긴 뒤 표본 추가와 현재 프레임 반영을 요청한다. 미리보기 수신자의 반영 완료나 실패를 Promise로 전달한다.
    async updateSession(sessionId: string, update: UTerrainSessionUpdate) -> Promise<void>
        동작: 세션 변경을 검증·등록하고 예약한 프레임의 미리보기 완료나 실패를 Promise로 전달한다.
    commitSession(sessionId: string) -> UTerrainCommitReceipt
        동작: 최신 세션 입력의 준비 결과를 확인하고 이전 미리보기 전체 범위를 포함하여 변경 한 건을 확정한다. 교체 자료 준비가 실패하면 기존 세션과 정본을 보존한다. 성공 직전 세션을 끝내고 미완료 예약 미리보기를 AbortError로 종결한다.
    cancelSession(sessionId: string) -> Promise<void>
        동작: 세션 예약·대기를 취소하고 확정 레코드 snapshot을 preview=true인 cancel 알림으로 전달하여 표시를 복구한다. 확정 revision과 이력은 바꾸지 않는다.

    canUndo() -> boolean
        동작: 실행 취소 이력이 있는지 반환한다.
    canRedo() -> boolean
        동작: 다시 실행 이력이 있는지 반환한다.
    getHistoryState() -> UTerrainHistoryState
        동작: 이력 개수·크기 추정치·한도를 독립 객체로 반환한다.
    undo() -> UTerrainCommitReceipt | null
        동작: 활성 세션이 없을 때 마지막 이력에서 바뀐 ID들의 현재 정의를 조회하고 이전 정의를 새 revision으로 확정한다. 이력을 다시 실행 쪽으로 옮기며 이력이 없으면 null이다.
    redo() -> UTerrainCommitReceipt | null
        동작: 활성 세션이 없을 때 마지막 다시 실행 이력에서 바뀐 ID들의 현재 정의를 조회하고 이후 정의를 새 revision으로 확정한다. 이력을 실행 취소 쪽으로 옮기며 이력이 없으면 null이다.

    exportState() -> UTerrainExportState
        동작: 확정 레코드와 재생 설정만 형식 버전 1의 독립 자료로 반환한다. 확정 레코드의 textureUrl은 값이 있는 경우에 포함한다. 미리보기와 이력은 포함하지 않는다.
    importState(state: UTerrainExportState) -> UTerrainCommitReceipt
        동작:
            활성 세션이 없는지와 형식·버전을 확인하고 모든 레코드를 상태 변경 전에 검증한다.
            중복 editId 또는 같은 ownerId·id 조합은 거절한다.
            새 revision에서 전체 레코드를 교체하고 import 한 건의 이력과 전후 범위 합집합을 기록한다. 저장된 revision·version으로 현재 버전을 되돌리지 않는다.

    addChangeListener(listener: UTerrainChangeListener, options: UTerrainChangeListenerOptions = {}) -> Function
        동작: 함수와 미리보기 수신 여부를 등록하고 멱등적인 해제 함수를 반환한다. 알림 순회는 시작 시점의 리스너 목록으로 수행한다.
    _addSnapshotListener(listener: UTerrainSnapshotListener) -> Function
        인터페이스: 엔진 수신자는 전달받은 변경·snapshot·추가 사각형을 읽기 전용으로 사용한다.
        동작: 편집기가 살아 있고 전달값이 함수인지 확인한 뒤 엔진 수신자로 등록하고 멱등적인 등록 해제 함수를 반환한다.
    _addDisposeListener(listener: Function) -> Function
        역할: 편집기를 사용하는 외부 표시 자원의 종료 처리를 연결한다.
        동작: 편집기가 살아 있고 전달값이 함수인지 확인한 뒤 동기 종료 목록에 등록하고 멱등적인 등록 해제 함수를 반환한다.
    dispose() -> void
        처리 기준: 반복 호출은 무동작이다.
        동작:
            종료 상태를 먼저 기록하고 종료 리스너를 비운 뒤 시작 시점에 등록된 수신 함수를 한 번씩 호출한다. 수신 함수 오류를 기록하고 나머지 함수를 계속 호출한다.
            세션 프레임과 미완료 Promise를 AbortError로 종결한다. 정본·준비 객체·이력·변경 리스너와 onChange 참조를 비운다.
            높이 평가 상태 참조를 비운다.

    #getHeightState() -> UTerrainHeightState
        동작: 편집기의 종료 여부를 확인한다. 원본 조회 함수가 연결된 상태를 반환하며 상태가 없으면 오류를 던진다.

    #prepareChangeData(request: UTerrainChangeRequest, previous: UTerrainPreparedData | null = null) -> UTerrainPreparedData
        동작:
            현재 정본과 충돌하지 않는 새 편집 식별자를 준비한다.
    #commitRecords(kind: string, before: Array<UTerrainEditRecord>, after: Array<UTerrainEditRecord>, historyMode: string, session: UTerrainEditorSession | null = null) -> UTerrainCommitReceipt
        동작:
            revision 범위 초과이면 변경 전에 RangeError로 거절한다. 다음 정본과 변경 이력 자료를 먼저 준비한다.
            다음 정본의 식별자 중복을 확인한다.
            revision을 증가시키고 레코드 version을 새 revision으로 기록한다. 현재 region·operation이 같으면 shapeVersion을 유지하며 그 밖에는 새 revision으로 바꾼다.
            세션의 사각형을 확정할 때는 엔진이 이전 미리보기와 비교할 수 있도록 준비한 영역 참조를 유지한다.
            신규 변경이면 다시 실행 이력을 제거하고 한도를 넘는 오래된 실행 취소 이력을 버린다. 한 건이 한도보다 크거나 한도가 0이면 이전 실행 취소 이력도 비워 현재 상태와 이력의 연결을 보존한다.
            제공된 세션의 누적 미리보기 범위를 이전·이후 범위에 합친다. 교체 준비가 끝났으면 세션을 종료한 뒤 정본·순번 후보·이력 스택과 revision을 교체한다.
            이전 정렬 목록이 있고 그 뒤에 한 건만 추가되면 목록을 복사하여 새 레코드를 끝에 붙이고 이전 목록을 확정 snapshot에 전달한다.
            단일 변경이면 이전·이후 레코드를, 다중 변경이면 null을 넣은 변경과 snapshot을 알린다.
    #currentRecords(entry: UTerrainHistoryEntry) -> Array<UTerrainEditRecord>
        동작: 이력의 전후 ID 합집합에서 현재 존재하는 정의만 반환한다.
    #snapshot(session: UTerrainEditorSession | null, appendBase: Array<UTerrainEditRecord> | null = null) -> UTerrainSnapshot
        인터페이스: 반환 자료는 공개 전달 전에 복사할 내부 snapshot이며 정본·준비 결과의 레코드 참조를 공유한다.
        동작:
            정본에서 order·editId 순으로 정렬한 목록을 기록하고 같은 정본에서 재사용한다. 세션이 없으면 그 목록과 확정 revision으로 snapshot을 반환한다.
            세션은 최신 준비 결과와 previewId·previewVersion을 포함한다. 새 레코드가 마지막 순서의 추가이면, 그 시점의 확정 목록과 추가 레코드를 보관하고 처음 읽을 때만 합친 배열을 만든다. 그 밖에는 새 Map에서 대상 레코드를 교체·제거하고 정렬한다.
    #appendSessionRectangles(session: UTerrainEditorSession, rectangles: Array<UTerrainBounds>, direct: boolean = false) -> {record: UTerrainEditRecord & {region: UTerrainRectanglesRegion}, additions: Array<UTerrainBounds>}
        동작:
            새 사각형이 있으면 이전 사각형을 공유하는 별도 영역으로 준비 결과와 세션 입력을 교체한다. 추가 범위를 합쳐 취소와 확정에 사용할 누적 범위를 보존한다.
    #prepareSession(session: UTerrainEditorSession) -> UTerrainPreparedData
        동작:
            새로 시작한 다듬기 획에 표본만 추가했고 기준 revision이 같으면 검증한 새 범위를 기존 레코드 범위에 합친다. 새 표본이 없으면 현재 자료를 그대로 사용한다. 표본을 추가했으면 세션이 변경하지 않는 기존 표본 객체를 공유하면서 새 스냅샷의 배열은 따로 만든다.
            다른 입력에서는 최신 전체 획을 정규화하여 준비한다.
            내부 준비 자료와 누적 범위를 교체한다. 아직 추가 관계가 연결되지 않은 브러시 연산에 현재 세션의 추가 관계 식별자와 미리보기 버전을 연결한 뒤 준비 자료를 반환한다.
    #updateSession(sessionId: string, update: UTerrainSessionUpdate, useCurrentFrame: boolean = false) -> Promise<void>
        동작:
            현재 세션과 기준 revision을 확인한다.
            부분 정의가 함께 바뀌면 전체 새 요청을 검증한 뒤 세션 입력을 교체하고 그 획의 다듬기 추가 범위 재사용과 브러시 미리보기 추가 관계를 끝낸다. 잘못된 입력은 기존 세션 입력을 보존한다.
            추가 사각형만 있으면 rectangles 영역의 setHeight 추가·수정 정의의 준비 영역을 확장한다.
            준비 결과와 미리보기 버전을 교체하고 이전·이후 범위를 누적한다.
            현재 요청의 완료 대기를 보관한다. useCurrentFrame이 true이고 진행 중인 반영과 프레임 예약이 모두 없으면 같은 프레임에 반영을 시작한다. 그 밖에는 예약 경로로 전달한다.
    #schedulePreview(session: UTerrainEditorSession) -> void
        의존: Web API — 프레임 예약 또는 타이머 대체; 함수: {requestAnimationFrame(), setTimeout()}
        동작: 실행 중이거나 예약이 있으면 중복 예약하지 않고, 프레임 API가 있으면 다음 프레임, 없으면 타이머에 최신 미리보기 반영을 맡긴다.
    #flushPreview(session: UTerrainEditorSession) -> void
        동작: 아직 현재 세션일 때 최신 입력을 준비하고 snapshot과 누적 범위를 알린다. 준비 실패도 해당 요청들의 거절로 종결한다. 반영 중 새 입력이 왔으면 다음 프레임을 예약한다. 후속 처리 자체의 실패로 세션을 정리하면 남은 대기도 거절한다.
    #dropSession(session: UTerrainEditorSession) -> void
        의존: Web API — 소유 예약 취소; 함수: {cancelAnimationFrame(), clearTimeout()}
        동작:
            예약을 취소하고 해당 세션의 미완료 미리보기 Promise를 AbortError로 거절한다.
            아직 현재 세션이면 현재 세션 참조를 비운다.
    #notify(change: UTerrainChange, snapshot: UTerrainSnapshot, directRectangles?: ReadonlyArray<UTerrainBounds>) -> Promise<void>
        동작:
            onChange, 엔진 리스너, 공개 리스너 순서로 알린다. 엔진 리스너는 즉시 미리보기의 추가 사각형을 포함한 읽기 전용 인수를 공유하고 공개 수신자 각각은 복사한 변경과 snapshot을 받는다. 미리보기 제외를 등록한 공개 리스너는 미리보기와 취소 시 호출하지 않는다. 한 수신자의 동기 오류로 다른 수신자 호출을 생략하지 않는다.
            수신자 전체의 완료를 기다리고 오류 하나는 그대로, 여러 오류는 AggregateError로 전달한다. 알림 중 동기 편집 재진입은 거절한다.
            종료 시 미완료 대기를 AbortError로 종결하며 반환 Promise의 미관찰 거절도 내부에서 관찰한다.

    #readPrepared(prepared: UTerrainPreparedChange) -> UTerrainPreparedData
        동작: 편집기가 살아 있고 현재 편집기가 발급한 미사용 객체이며 준비 revision이 현재와 같을 때 소유 자료를 반환한다. 그 밖에는 오류로 거절한다.
    #readSession(sessionId: string) -> UTerrainEditorSession
        동작: 현재 세션 ID와 기준 revision이 맞으면 세션을 반환하고 그 밖에는 오류로 거절한다.
    #assertLive() -> void
        동작: 종료된 편집기이면 AbortError 이름의 오류를 던진다.
    #assertWritable() -> void
        동작: 종료와 변경 알림 안의 동기 편집 재진입을 오류로 거절한다.

assertUniqueRecords(records: Array<UTerrainEditRecord>) -> void
    동작: editId 중복과 같은 ownerId 안의 id 중복을 각각 검사하고 중복이면 오류를 던진다.
definitionFromRecord(record: UTerrainEditRecord) -> UTerrainEditDefinition
    역할: 정규화한 레코드에서 세션의 변경 입력을 만든다.
    동작: 식별자·소유자·순서·영역·연산·텍스처 주소와 기존 옵션을 독립 입력으로 복사한다. 텍스처 주소가 없으면 null을 기록하여 이후 세션 변경에도 주소 제거를 반영한다.
makeWaiter() -> UTerrainEditorWaiter
    의존: deferredPromise — 작업별 완료 제어; 함수: {deferredPromise()}
    동작: 표준 Promise 계약의 결과 대기와 내부 완료 함수를 만들고 미관찰 거절을 관찰한다.

```

## 4. 공통 처리 기준과 제약

```spec
order는 0 이상 Number.MAX_SAFE_INTEGER 미만의 안전 정수다. 동률이면 editId 문자열 순서로 결과를 고정한다.
onChange의 비동기 실패는 receipt.applied로 전달하며 확정 정본을 자동으로 되돌리지 않는다.
이력 bytes는 보관 정의의 JSON 문자열 UTF-16 크기 추정치이며 JavaScript 힙 전체의 실제 사용량이 아니다.
높이 준비와 조회는 같은 편집 스냅샷을 사용한다. 새 편집 입력은 새 스냅샷으로 전달하며 원본이 바뀌면 관련 결과를 무효화한다.
원본 표본은 전역 정수 격자 위치로 식별한다. 음수 좌표도 Math.floor를 사용하며 안전 정수 범위를 벗어나면 RangeError를 전달한다.
확정 편집과 미리보기는 높이 결과의 캐시 키를 구분하고 원본 고도 캐시를 공유한다.
높이 캐시의 예산은 원본·결과 배열의 실제 바이트 수와 최종점·사면 검색 자료의 추정 바이트를 합산한다. 준비 중 사용하는 작업창의 크기는 별도로 제한한다.
원본 표본은 높이 8바이트를 사용한다. 결과 표본은 높이 8바이트, 선택 1바이트와 편집 단계 위치 4바이트를 사용한다.
평활화가 높이를 바꾼 격자 정점에 접하는 셀은 보간의 영향을 받는다. 평탄화·경사·높이 이동 등 점별 편집은 실제 조회 위치에서 판정한다.
편집 이력 및 내보내기는 확정 편집 레코드를 사용하며 높이 캐시와 임시 작업 자료의 수명은 편집기의 평가 상태가 관리한다.
앱은 원본 레이어를 합성한 미터 고도를 공급한다. 표시 지오메트리·법선·스커트·GPU 갱신은 높이 결과를 사용하는 고도 레이어가 처리한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
