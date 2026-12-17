# CustomLand 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

`CustomLand`는 사용자가 지정한 영역과 목표 높이를 보관하고, 선택된 `U3dHeightXYZLayer`의 원본 UMF 타일을 사용하여 편집 전·후 체적과 절토·성토량을 계산한다. 경사면 편집을 사용하면 별도의 경사 메시와 영역을 구성하며, 편집 영역에 대응하는 지형 텍스처도 합성할 수 있다.

### 1.2 책임 범위

- 편집 영역, 목표 고도, 경사면과 텍스처 상태를 소유한다.
- 편집 영역과 교차하는 EPSG:3857 타일 목록 및 표본 마스크를 만든다.
- UMF 원시 표본과 타일별 또는 레이어 전역 복원값으로 원본 고도를 계산한다.
- 실제 고도 표본과 NoData를 구분하여 체적·절토·성토 결과를 집계한다.
- 편집 지형이 포함된 지형 메시의 텍스처를 합성하고 처분 시 원본 상태를 복원한다.
- 책임 경계: 편집 지형의 입력 검증·레이어 선택·앱 등록은 `UAnalyCustomLand`가 담당하고, UMF 요청·압축 해제·버전 파싱·캐시는 `U3dHeightXYZLayer`가 담당한다.

### 1.3 주요 동작 방식

체적 요청 시 편집 다각형과 선택적인 경사 다각형을 생성하고 영역에 포함되는 타일을 구한다. 각 타일은 고도 레이어의 공용 페이로드 조회 흐름을 통해 원시 표본과 UMF 2.0 헤더를 함께 받는다. UMF 2.0은 타일 헤더의 `scale`, `offset`, `noData`, 격자 크기를 사용하고, 헤더가 없는 UMF 1.x는 생성 시 받은 레이어 전역 값을 사용한다. 마스크에 포함된 유효 표본만 높이로 복원하여 체적을 누적하고 모든 요청이 끝나면 결과와 deferredPromise 상태를 완료한다.

### 1.4 주요 사용처와 연계 대상

- `UAnalyCustomLand`가 객체를 생성하고 앱의 편집 높이 목록과 공간 인덱스에 등록한다.
- `U3dHeightXYZLayer`가 분석에 필요한 원시 표본과 타일 헤더를 캐시 또는 원격 UMF에서 제공한다.
- `U3dHeightLayer`와 `UHeightUtil`이 등록된 편집 영역을 현재 지형 지오메트리에 반영한다.
- 이미지 레이어의 로드 이벤트와 표시 그룹의 타일 추가 이벤트로 편집 텍스처를 갱신한다.

## 2. 요구사항과 품질 기준

```spec
- UMF 1.x 타일은 기존 레이어 전역 scale과 offset을 사용하여 이전 토공량 계산 흐름을 유지한다.
- UMF 2.0 타일은 파일마다 선언된 scale, offset과 noData를 해당 타일에만 적용한다.
- NoData는 양자화 복원 전 원시 표본에서 엄격 비교하여 실제 해발 0m와 구분한다.
- 체적 순회에서는 별도 유효성 마스크나 전체 높이 배열을 만들지 않고 원시 표본을 즉시 판정·복원한다.
- 원본 UMF 요청은 고도 레이어의 활성 캐시와 분석용 LRU를 우선 재사용한다.
- 공통 편집기에 연결된 객체의 높이 변경은 편집 정의의 변경으로 전달하며, 투영 중에는 편집 명령을 다시 생성하지 않는다.
- 준비 중 객체는 텍스처 로드·이미지 레이어 연결을 확정 이후까지 미룰 수 있다.
- 공통 편집의 프레임별 텍스처 합성은 해당 타일이 보유한 합성 캔버스와 텍스처를 재사용하고, 변경 범위의 픽셀만 다시 그린다. 원본 방향과 편집 합성 순서는 유지한다.
- 표시 그룹을 사용하는 영상 레이어는 브러시 미리보기와 같은 획의 확정에서 표시 중인 교차 타일을 갱신한다. 숨은 타일의 미반영 영역은 타일이 다시 표시될 때 현재 등록된 편집 순서로 합성한다.
- 활성 브러시 앞의 확정 브러시와 색인 사각형을 등록 순서대로 합성한 바탕은 타일의 출력 캔버스별로 256×256 캔버스 한 장에 보관한다. 활성 브러시의 변경 픽셀은 이 바탕 위에 합성한다.
- 같은 획에서 타일의 합성 순서를 확인하고 사용한 확정 바탕은 앞선 편집 목록을 다시 조회하지 않고 사용한다. 다른 편집의 등록·수정·삭제는 같은 레이어에서 이전 또는 새 범위와 교차한 타일의 확인 결과를 무효화한다.
- GPU에 현재 설정으로 올라간 타일 텍스처에는 변경 사각형만 전송한다. 최초 표시, 컨텍스트 복구 또는 텍스처 설정 변경 시에는 합성 캔버스 전체를 표준 업로드에 사용한다.
- 편집 버전이 달라지면 이전 체적 결과와 진행 중 체적 요청을 재사용하지 않는다.
```

## 3. 정규 자연어 수도코드

```spec
CustomLandTerrainTextureShape 타입 정의
    UTerrainBounds와 사각형 또는 원 정보를 합성한다. 원은 중심 x·y와 투영 반지름을 보관한다.

CustomLandTerrainTextureIndex 타입 정의
    tree: RBush
        현재 획의 텍스처 도형을 타일별로 찾는 공간 인덱스다.
    shapes: Array<CustomLandTerrainTextureShape | null>
        입력 순서의 인덱스 항목이다. 칠하지 않는 표본의 항목은 null이다.

CustomLandBrushTextureSource 타입 정의
    owner: CustomLand
        합성 순서에 포함된 브러시의 편집 객체다.
    record: UTerrainEditRecord
        타일 바탕에 합성한 브러시 정의다.
    image: ImageBitmap
        합성한 브러시의 정적 이미지다.
    version: number
        합성할 당시 브러시 텍스처 버전이다.

CustomLandBrushTextureBackground 타입 정의
    base: ImageBitmap
        편집 전 영상 타일의 정적 이미지다.
    baseVersion: number
        합성할 당시 원본 타일 텍스처 버전이다.
    baseFlipped: boolean
        합성할 당시 원본 이미지의 세로 방향 표시다.
    bounds: Array<number>
        바탕을 그릴 때 사용한 타일 월드 경계다.
    brushes: Array<CustomLandBrushTextureSource>
        바탕에 반영한 브러시의 이미지와 정의를 합성 순서대로 보관한다.
    patches: Map<string, {canvas: HTMLCanvasElement, x: number, y: number}>
        동일한 클립 사각형에 재사용할 브러시 합성과 타일 안의 위치다.
    pixelCount: number
        보관한 브러시 합성 조각의 총 픽셀 수다.

CustomLandBrushTextureCache 타입 정의
    tiles: WeakMap<HTMLCanvasElement, CustomLandBrushTextureBackground>
        현재 미리보기가 보관한 합성 타일별 브러시 바탕이다.
    scratch: CanvasRenderingContext2D | null
        브러시 바탕을 그리거나 보관한 조각을 제자리로 복원하는 임시 타일 문맥이다.

CustomLandCommittedTextureSource 타입 정의
    owner: CustomLand
        등록 순서대로 합성한 편집 객체다.
    record: UTerrainEditRecord
        바탕에 반영한 확정 편집 정의다.
    texture: Texture
    image: ImageBitmap
        합성에 사용한 편집 텍스처와 이미지다.
    version: number
    sourceVersion: number
        합성 당시의 편집 텍스처 및 소스 버전이다.

CustomLandCommittedBrushBackground 타입 정의
    context: CanvasRenderingContext2D
        확정 편집을 합성한 타일 문맥이다.
    base: ImageBitmap
    baseTexture: Texture
        합성에 사용한 타일 원본 이미지와 텍스처다.
    baseVersion: number
    baseSourceVersion: number
    baseFlipped: boolean
        합성 당시의 원본 텍스처 및 소스 버전과 원본 이미지의 세로 방향 표시다.
    bounds: Array<number>
    level: number
        영상 타일의 월드 경계와 레벨이다.
    edits: Array<CustomLandCommittedTextureSource>
        바탕에 반영한 확정 편집을 합성 순서대로 보관한다.
    completeFor: {layer: U3dLayer, geometry: UPlaneBufferGeometry, revision: number} | null
        해당 영상 타일의 확정 편집 전체를 반영했다고 확인한 레이어, 격자와 레이어 변경 순번이다.

CustomLandBrushPreviewBackground 타입 정의
    geometry: UPlaneBufferGeometry
        합성 순서를 확인한 타일 격자다.
    background: CustomLandCommittedBrushBackground
        현재 획 앞에 합성된 것으로 확인한 바탕이다.

CustomLandTexturePixelRect 타입 정의
    x: number
        타일 캔버스의 왼쪽 픽셀 좌표다.
    y: number
        타일 캔버스의 위쪽 픽셀 좌표다.
    width: number
        변경 범위의 가로 픽셀 수다.
    height: number
        변경 범위의 세로 픽셀 수다.

CustomLandTextureMaterial 타입 정의
    MeshBasicMaterial과 선택적인 _oriMap: Texture를 합성한다. _oriMap은 편집 전 타일 이미지다.

CustomLandTileComposite 타입 정의
    material: CustomLandTextureMaterial
        합성 텍스처가 처음 연결된 재질이다.
    base: Texture
        그 합성에 보존한 원본 텍스처다.
    context: CanvasRenderingContext2D
        합성 결과를 보관하는 타일 캔버스 문맥이다.

CustomLandTexturePresentation 타입 정의
    group: UGroup
        영상 타일의 표시 그룹이다.
    owners: Set<CustomLand>
        표시 갱신을 공유하는 편집 객체다.
    bounds: UTerrainBounds | null
        브러시 변경을 모두 감싸는 레이어별 범위를 보관한다.
    revision: number
        누적 범위가 갱신된 순번이다.
    applied: WeakMap<Object3D, number>
        타일별로 합성을 확인한 순번이다.
    onTileAdded: function(event: {child: Object3D}): void
        표시 그룹에 붙은 타일의 대기 합성을 연결한다.

CustomLandTextureOwner 타입 정의
    owner: CustomLand
    order: number
        영상 레이어에 등록한 순서다.

CustomLandTextureOwnerIndex 타입 정의
    tree: RBush
        공간 범위가 있는 편집 텍스처의 검색 인덱스다.
    entries: Map<CustomLand, CustomLandTextureOwner | (CustomLandTextureOwner & UTerrainBounds)>
        편집 객체별 등록 항목이다.
    general: Set<CustomLandTextureOwner>
        원래 도형으로 교차를 판정하는 일반 편집 항목이다.
    previews: Set<CustomLand>
        등록된 미확정 편집 소유자다.
    nextOrder: number
        새로 등록하는 편집에 지정할 순서다.

CustomLand 클래스 정의
    static OPT_KEYS: Array<string>
        생성자 옵션의 정본 표기를 정의하며 drawArg를 정본으로 사용하고 기존 drawarg 입력도 정규화한다.
    textureDefaultUrl: string = "default"
        기본 편집 텍스처를 식별하는 값

    static textureCache: Map<string, {texture, count}>
        URL별 공유 텍스처와 참조 수 저장소

    _volumePromise: DeferredPromise<this> | undefined = undefined
        최초 체적 요청에서 생성하며 반복 요청에 같은 완료 결과를 전달한다. 객체 자체는 thenable이 아니다.

    _terrainEditId: string | null = null
        공통 편집기의 정본 정의 ID이며 타일의 커스텀 박스 조회에도 사용한다.
    _terrainEditVersion: number = 0
        체적 결과와 늦은 비동기 응답의 유효성을 구분하는 확정 버전
    _terrainParameterSetter: Function | null = null
        기존 setter 입력을 정본 변경으로 전달하는 호환 연결
    _resourcesActivated: boolean = false
        텍스처 취득과 이미지 이벤트 연결을 한 번만 수행하는 상태
    _terrainApplied: Promise<void>
        이 객체를 생성한 확정의 화면 반영 완료
    _terrainFeature: OLFeature | undefined
        확정 시 기존 분석 피처 저장소에 연결할 준비된 도형
    #terrainTextureRecord: UTerrainEditRecord | null = null
        사각형 묶음이나 브러시의 텍스처에 사용할 공통 편집 정의다.
    #terrainTextureIndex: CustomLandTerrainTextureIndex | null = null
        이 객체가 소유하는 현재 획의 텍스처 도형 인덱스다.
    #terrainTextureDirty: Array<UTerrainBounds> = 빈 배열
        다음 합성까지 재처리를 기다리는 변경 영역이다.
    #terrainTextureFrame: number | null = null
        예약된 합성 프레임 식별자다.
    #terrainTexturePreview: boolean = false
        현재 텍스처 정의가 미리보기 상태인지 나타낸다.
    #terrainTextureStrokePreview: boolean = false
        표시 타일의 확정 바탕을 사용하는 브러시 또는 즉시 사각형 획의 미리보기 여부다.
    #terrainTexturePreviewTiles: Map<Mesh, U3dLayer> = 빈 맵
        획을 미리 보이는 동안 처리한 타일과 그 영상 레이어를 확정 바탕 갱신 후보로 보관한다.
    #terrainTexturePreviewBases: WeakMap<Mesh, CustomLandBrushPreviewBackground> | null = null
        현재 획이 마지막 합성 대상인 타일의 확인 결과다. 획을 끝내거나 교체할 때 해제한다.
    #textureLayers: Set<U3dLayer>
        이미지 로드 리스너와 편집 텍스처 순서에 등록한 레이어다.
    _terrainRayOriginZ: number | null = null
        복원한 사면의 하향 조회 시작 worldZ

    tiles: Array<DemTile>
        체적 분석에 사용할 파싱 완료 타일 목록

    constructor(options: CustomLandCO)
        역할: 편집 영역, 높이, 경사면, 분석과 텍스처 상태를 초기화한다.
        처리 기준:
            heightScale과 heightOffset은 UMF 1.x fallback으로 보관한다.
            경사면 편집이면 입력 외곽선으로 경사 메시를 만든다.
            deferActivation이 true이면 텍스처 취득과 이미지 이벤트 연결은 확정 이후까지 미룬다.
        의존:
            deferredPromise — 텍스처 준비 완료 상태 생성; 함수: {deferredPromise()}
            THREE — 경사 메시와 텍스처 상태 구성; 생성자: {new Shape(), new ExtrudeGeometry(), new MeshBasicMaterial(), new Mesh(), new Box3()}
            UTextureLoader — 편집 텍스처 요청; 생성자: {new UTextureLoader()}; 함수: {load()}
        동작:
            생성자 진입에서 옵션 키를 OPT_KEYS의 정본 표기로 정규화한다.
            입력 또는 기본값으로 공개 상태와 분석 누적값을 초기화한다.
            필요한 경우 경사 메시를 준비하고 deferActivation이 true가 아니면 텍스처 자원을 활성화한다.

    _activateResources() -> void
        역할: 편집 객체의 텍스처와 이미지 레이어 연결을 활성화한다.
        처리 기준: 처분됐거나 이미 활성화했으면 종료한다.
        동작:
            텍스처를 사용하면 URL별 공유 캐시를 우선 사용하고 없으면 비동기로 로드한다. 이미지 레이어에 미리보기 여부와 함께 텍스처 소유자 및 로드 리스너를 등록하고 현재 타일을 갱신한다. 새 소유자와 교차한 타일은 바탕 사용 여부를 다시 확인하고, 새 소유자가 확정 편집이면 교차 타일의 확정 바탕 확인을 무효화한다. 새 원본 영상을 받은 타일은 이전 바탕과 미리보기 확인 결과를 비운다. 표시 그룹을 사용할 수 있으면 레이어별로 타일 추가 리스너를 공유한다.
            브러시나 즉시 사각형 미리보기에서 시작한 영상 취득은 해당 획이 닿는 표시 타일을 갱신한다. 사각형 획은 영상이 준비되기 전에 받은 사각형을 모두 반영한다. 첫 영상이 같은 획의 확정 뒤 도착하면 표시 타일을 합성하고 확정 바탕을 갱신한다. 늦게 등록된 사각형 획이 마지막이며 다른 미리보기가 없으면 유효한 확정 바탕 뒤에 추가한다. 원본 영상 로드 이벤트에는 실제 메시를 꺼내 표시 여부와 처리 순번을 판정한다. 미리보기 중 새 이미지가 숨은 타일에 연결되면 처리 순번을 비워 표시 때 합성한다.
            로드 완료 시 같은 URL을 다른 객체가 먼저 보관했으면 기존 공유분을 취득하고 새 중복 텍스처를 처분한다. 객체가 처분됐다면 텍스처를 취득하지 않는다.
            텍스처 로드 또는 반영 후처리가 실패하면 사용 설정을 끄고 진단하며, 이미 획득한 텍스처와 리스너는 처분 시 반납한다.

    _setTerrainTextureRecord(record: UTerrainEditRecord, appendFrom: number | null = null, directRectangles?: ReadonlyArray<UTerrainBounds>, preview: boolean = false, brushAppend: {from: number, previous: UTerrainEditRecord} | null = null) -> void
        역할: 공통 편집의 사각형 묶음 또는 브러시 영역을 텍스처에 연결한다.
        처리 기준: 처분된 객체이면 종료한다. 고도나 공통 편집 이력은 갱신하지 않는다.
        동작:
            텍스처 영역과 소유자 검색 경계를 현재 정의로 갱신한다. 즉시 미리보기의 새 사각형은 전체 획 조회 없이 도형 인덱스에 추가한다. 편집기가 확인한 사각형 시작 순번과 현재 타일 인덱스가 보관한 정의에 대해 확인한 브러시 시작 순번을 도형 인덱스에 전달한다. 다른 활성 획은 이전 또는 새 편집 범위에 닿는 타일의 바탕을 다시 확인한다. 같은 브러시 또는 즉시 사각형 획은 확정 처리가 끝날 때까지 바탕 확인을 유지하며, 다른 편집으로 교체하면 확인을 비운다.
            편집을 확정하거나 이전에 확정된 편집을 바꾸면 이전 또는 새 범위에 걸친 타일의 확정 바탕 확인을 무효화한다. 같은 획을 확정할 때는 등록 상태를 바꾸기 전에 마지막 등록이 유일한 미리보기인지 확인한다. 조건에 맞으면 해당 획의 확정에 사용할 수 있도록 최신 바탕을 보관한다. 새 미리보기 입력 중에는 확정 바탕의 변경 순번을 유지한다.
            변경 범위를 대기 목록에 보관한다. 사각형 편집의 개별 변경 범위를 알 수 있으면 해당 사각형만 넣는다. 즉시 사각형 미리보기는 프레임당 한 번 합성을 예약한다. 확정 또는 일반 변경이 들어오거나 프레임 예약을 사용할 수 없으면 대기 중인 범위를 동기 반영한다. 동기 반영할 단일 변경에 기존 원의 교체나 제거 없이 원이 추가됐으면 추가 도형을 전달한다.
            브러시 미리보기가 끝나면 타일 GPU 자원을 해제한다. 원 도형이 같으면 미리보기를 보관한 타일의 내부만 Canvas로 다시 합성한다. 도형이 바뀌면 전체 획 범위와 변경 범위를 Canvas 합성 대상으로 등록한다.
            같은 편집 ID와 종류의 브러시 또는 즉시 사각형 획이 확정되면 대기 합성을 마친 뒤 타일의 확정 바탕을 갱신한다. 확정 처리가 끝나면 획의 바탕 확인과 타일 후보를 비운다.
            텍스처 로딩 중 변경된 영역은 로드 완료 이후 사용한다.

    #flushTerrainTexture(brushAdditions?: ReadonlyArray<CustomLandTerrainTextureShape>, finishStroke: boolean = false) -> void
        역할: 변경 범위에 걸친 영상 타일의 합성을 갱신한다.
        의존: UDrawArg — 변경 범위와 교차하는 지형 캐시 후보 조회; 함수: {_searchTerrainTiles()}
        동작:
            브러시 획의 미리보기·확정과 사각형 편집의 변경에서는 레이어의 변경 경계와 순번을 누적한다. 표시 그룹에서 현재 보이면서 변경 범위가 닿는 타일을 찾는다. 사각형 편집의 타일에는 해당 타일과 교차한 개별 변경 범위만 전달한다. 적용한 타일은 처리 순번을 기록한다. 표시 그룹이 없는 레이어는 기존 캐시 조회를 사용한다.
            변경 픽셀, 추가 브러시 도형 및 현재 획의 확정 여부를 기존 합성에 전달하며, 재사용할 수 없으면 원본 복원 또는 최초 합성에 위임한다. 갱신이 있으면 앱에 알린다.
            획을 확정하며 갱신한 타일은 확정 바탕 후보에 기록한다.

    #watchTerrainTexturePresentation(layer: U3dLayer) -> void
        동작: 표시 그룹에 타일 추가 리스너가 없으면 한 번 등록하고 같은 레이어의 편집 객체에 공유한다. 붙은 타일의 처리 순번이 현재 순번보다 오래됐거나 없고 누적 범위와 교차하면 현재 편집 순서로 합성한 뒤 처리 순번을 기록한다.

    #refreshDeferredTerrainTexture(mesh: Mesh, layer: U3dLayer, geometry: UPlaneBufferGeometry, dirty: ReadonlyArray<UTerrainBounds>) -> void
        동작: 현재 편집 순서로 변경 픽셀을 갱신한다. 기존 합성을 쓸 수 없으면 원본을 복원하거나 첫 영상 위에 현재 편집을 등록 순서대로 합성한다.

    #invalidateTerrainTexturePreviewBases(layer: U3dLayer, bounds: UTerrainBounds | null, nextBounds?: UTerrainBounds) -> void
        동작: 해당 레이어의 다른 활성 획이 바탕을 확인한 타일 중 이전 또는 새 범위에 걸리는 확인 결과를 제거한다. 변경 편집에 등록된 공간 범위가 없으면 레이어에서 확인한 결과를 모두 제거한다.

    #invalidateCommittedTerrainTiles(layer: U3dLayer, bounds: UTerrainBounds | null, nextBounds?: UTerrainBounds, keepStrokeBase: boolean = false, rectangleFootprint?: ReadonlyArray<UTerrainBounds> | CustomLandTerrainTextureIndex) -> void
        동작: 확정 바탕을 확인한 레이어의 변경 순번을 올린다. 표시 중이거나 캐시된 타일 중 이전 또는 새 범위와 교차한 타일의 확인을 비우고, 교차하지 않은 타일의 확인은 새 순번으로 이어 간다. 개별 사각형이나 사각형 인덱스가 있으면 실제 도형 범위가 교차한 타일만 대상으로 삼는다. 마지막에 등록된 획의 확정에서는 표시되는 타일의 유효한 바탕을 해당 확정 처리에만 이어서 사용한다.

    #rememberTerrainTexturePreviewBase(mesh: Mesh, layer: U3dLayer, geometry: UPlaneBufferGeometry, background: CustomLandCommittedBrushBackground) -> void
        동작: 타일의 바탕과 확인한 격자를 현재 획에 보관하고, 다른 편집이 바뀌면 확인을 해제할 수 있도록 레이어에 획을 등록한다.

    #releaseTerrainTexturePreviewBases() -> void
        동작: 이 획의 타일 확인 자료를 비우고 각 레이어의 활성 획 등록에서 이 객체를 제거한다.

    #refreshTileTextureRegion(mesh: Mesh, layer: U3dLayer, geometry: UPlaneBufferGeometry, dirty: ReadonlyArray<UTerrainBounds>, brushAdditions?: ReadonlyArray<CustomLandTerrainTextureShape>, finishStroke: boolean = false) -> boolean
        역할: 기존 합성 텍스처의 변경 픽셀을 원본과 현재 편집 순서로 다시 합성한다.
        동작:
            활성 원본 이미지와 재사용 가능한 타일 합성 문맥, 타일 좌표 변환 및 보조 문맥을 확보한다. 구성 요소가 없으면 false를 반환한다. 원본과 타일 매핑이 그대로이고 기본 합성을 사용하면 미리보기와 확정 시 같은 획에서 확인한 바탕을 재사용한다. 새 획에서도 현재 레이어 변경 순번과 격자에서 확정 편집 전체를 합성한 바탕을 보유하고, 현재 획이 마지막에 등록된 유일한 미리보기이면 편집 목록 조회를 생략한다. 유효한 확인이 없으면 소유자를 조회하고 합성 메서드 재정의를 확인한다.
            현재 브러시만 합성한 타일에 원을 추가할 때 새 원마다 픽셀 여유까지 포함해 영상 타일과 비교한다. 모든 새 원이 타일 밖에 있으면 기존 합성을 재사용한다.
            대기 범위를 타일 픽셀 사각형으로 바꾸고 교차한 범위가 없으면 true를 반환한다.
            변경 픽셀이 있고 활성 획이 합성 순서의 마지막이면 출력과 별도로 타일 메시와 영상 레이어를 확정 후보에 기록한다.
            주소의 terrainBrushGpuPreview 쿼리 값이 1일 때 GPU 미리보기 검수 경로를 사용한다. 레벨 18 이상의 단독 브러시 미리보기에서 원만 늘어나고 영상·합성 텍스처와 렌더러를 재사용할 수 있으면 새 원을 타일의 GPU 마스크에 누적한다. GPU 합성은 타일 내부만 갱신한다. 타일 가장자리, 확정과 기존 합성으로 전환하는 경우는 Canvas 합성을 적용한다.
            레벨 18 이상의 타일에 현재 브러시만 합성하며 새 원만 추가됐을 때 변경 범위 전체가 이전 브러시로 덮여 있으면 기존 캔버스를 재사용하고 합성과 GPU 영역 전송을 생략한다. 원 경계가 남은 타일에는 기존 변경 범위와 안티앨리어싱을 적용한다. 합성에 성공한 영역에서 새로 완전히 덮인 픽셀은 이후 추가 갱신에서 재사용할 수 있다.
            활성 브러시 또는 사각형 획이 타일 합성 순서의 마지막이고 앞선 확정 브러시와 색인 사각형의 바탕을 얻으면 활성 획의 변경 픽셀만 그 위에 합성한다. 조회한 소유자가 모두 공통 편집 정의를 사용하면 같은 획에서 다시 사용할 수 있도록 타일 바탕을 확인해 둔다. 활성 획의 유효 경로가 없으면 해당 픽셀을 확정 바탕으로 복원한다. 앞선 편집에 미리보기나 지원하지 않는 합성 방식이 있거나 바탕을 준비할 수 없으면 기존 합성 순서를 사용한다.
            활성 편집을 기존 등록 순서로 조회하여 변경 픽셀에만 합성한다. 첫 유효 편집의 바탕은 원본이고 이후 편집은 직전 합성을 사용한다. 도형이 없는 소유자는 건너뛰며 소유자별 오류를 기록한다. 합성할 편집이 없으면 변경 픽셀을 원본으로 복원한다.
            Path2D를 지원하는 환경에서 색인된 사각형 편집은 타일 캔버스에 보관한 경로를 사용한다. 경로에는 마지막에 확인한 입력 이후의 사각형만 추가하고, 이전 합성은 변경 픽셀 밖에 보존한다.
            색인된 브러시는 변경 픽셀 범위에 대응하는 월드 경계로 도형을 조회한다. 좁힌 범위에서 유효한 경로가 나오지 않으면 타일 전체의 경로를 사용하여 합성 순서와 첫 바탕의 방향을 보존한다.
            현재 갱신하는 브러시는 조회한 순서의 원 경로를 타일 캔버스에서 재사용할 수 있다. 이전 소유자의 순서와 클립 영역은 기존 합성 방식으로 적용한다.

    #paintGpuBrushTile(renderer: WebGLRenderer, texture: UCanvasTexture, baseTexture: Texture, base: ImageBitmap, land: ImageBitmap, output: CanvasRenderingContext2D, scratch: CanvasRenderingContext2D, mapping: {bounds: Array<number>, imageRect: UGeoRect, level: number}, dirty: CustomLandTexturePixelRect, additions: ReadonlyArray<CustomLandTerrainTextureShape>) -> boolean
        역할: 기존 합성 텍스처의 타일 내부를 GPU 미리보기로 갱신한다.
        동작:
            새 원에 닿거나 일부만 덮일 수 있는 가장자리는 기존 Canvas 경로로 합성한다. 불투명하다고 확인한 가장자리는 다음 원 추가에서 재사용한다. Canvas로 반영할 때는 원 자료만 모으고 GPU 작업을 다음 GPU 합성 시점까지 미룬다.
            처음 GPU로 합성하거나 대기 원이 256개를 넘으면 타일에 닿는 현재 원 전체를 사용한다. 다른 경우에는 대기 원과 새 원만 픽셀 좌표로 변환하여 마스크를 갱신한다. GPU 합성 결과는 타일 내부에 복사하고 합성 텍스처와 함께 타일 GPU 자원을 해제한다.

    #restoreTerrainGpuCanvas(owner: CustomLand, texture: Texture, material: CustomLandTextureMaterial, mapping: {bounds: Array<number>, imageRect: UGeoRect, level: number}, keepBorder: boolean = false) -> boolean
        동작: 원래 영상과 기존 미리보기 소유자의 현재 도형을 사용해 타일의 Canvas 합성을 복구한다. 경로가 없으면 원래 영상을 그린다. 도형이 같은 상태에서 획을 확정할 때는 미리보기에서 Canvas로 계산한 가장자리를 유지하고 내부만 교체한다.

    #getCommittedTextureSource(geometry: UPlaneBufferGeometry) -> CustomLandCommittedTextureSource | null | undefined
        동작: 현재 편집이 해당 타일에 적용되지 않으면 undefined를 반환한다. 합성 바탕에 포함할 수 없는 편집은 null을 반환한다. 확정된 색인 브러시 또는 사각형이 기본 합성 메서드와 유효한 ImageBitmap을 사용하면 편집 정의, 텍스처, 이미지와 버전을 반환한다.

    #getCommittedTerrainBackground(output: HTMLCanvasElement, scratch: CanvasRenderingContext2D, geometry: UPlaneBufferGeometry, mapping: {bounds: Array<number>, imageRect: UGeoRect, level: number}, baseTexture: Texture, owners: Array<CustomLand>) -> HTMLCanvasElement | null
        역할: 현재 획보다 먼저 합성하는 확정 브러시와 색인 사각형의 전체 바탕을 준비한다.
        동작:
            유효한 원본 ImageBitmap과 타일에 적용할 소유자를 확인한다. 유효한 후보가 없거나 조건에 맞지 않는 소유자가 있으면 null을 반환한다.
            출력 캔버스를 키로 COMMITTED_TERRAIN_BACKGROUNDS에서 이전 바탕을 찾는다. 타일 레벨과 월드 경계, 원본 텍스처와 이미지, 텍스처 및 소스 버전, 이미지 방향을 대조한다. 저장한 각 편집은 같은 순번의 소유자, 정의, 텍스처, 이미지, 텍스처 및 소스 버전을 대조한다.
            순서가 같고 모든 후보가 이미 기록돼 있으면 이전 바탕을 반환한다. 저장한 순서 뒤에 확정 편집이 늘었으면 뒤에 추가된 편집만 타일 전체에 합성한다. 그 밖에는 원본부터 후보를 등록 순서대로 그린다.
            갱신을 시작하면 이전 기록을 먼저 제거하고, 유효한 합성을 얻으면 바탕과 비교값을 저장해 반환한다. 유효한 합성을 얻지 못하면 null을 반환한다.

    #finishTerrainTextureBackgrounds() -> void
        역할: 미리보기 중 기록한 타일의 바탕에 이번 확정 획을 반영한다.
        동작:
            표시 그룹을 사용하는 레이어에서는 후보 중 현재 보이는 타일만 확인한다. 사각형 획을 확정할 때는 획의 사각형이 닿는 타일만 처리한다. 대상 타일에서 현재 합성 문맥·원본 맵·타일 좌표와 유효한 보조 문맥을 얻는다.
            격자, 원본과 타일 매핑이 일치하는 확인된 바탕에는 최종 획의 도형과 원본 정보만 추가한다. 합성이 진행되는 동안 기존 바탕 기록을 제거하여 실패한 캔버스를 재사용하지 않도록 한다. 확정할 수 있는 바탕 확인이 없으면 현재 소유자를 조회하고, 이 획이 마지막이면 확정 소유자의 순서로 바탕을 갱신한다.
            편집 전체를 반영했다고 확인한 바탕에는 레이어, 격자와 현재 변경 순번을 기록해 다음 획에서 재사용할 수 있게 한다.
            개별 타일에서 실패하면 진단하고 나머지 후보를 처리한 뒤 후보 기록을 비운다.

    #paintTerrainTextureOwner(output: CanvasRenderingContext2D, scratch: CanvasRenderingContext2D, pixels: ReadonlyArray<CustomLandTexturePixelRect>, background: CanvasImageSource, mapping: {bounds: Array<number>, imageRect: UGeoRect, level: number}, searchBounds: Array<number>, reuseBrushPath: boolean = false, copyPixels: ReadonlyArray<CustomLandTexturePixelRect> = pixels) -> boolean
        동작:
            색인 사각형은 Path2D를 사용할 수 있을 때 출력과 확정 바탕 모두 타일의 사각형 경로를 사용한다.
            그 밖에는 지정 범위에서 소유자의 도형을 찾아 클립 안에 합성한다. 현재 브러시에 대해 픽셀 여유를 포함한 클립 경계가 모두 원으로 덮였음을 확인하면 불투명한 사각형 경로를 사용한다. 레벨 18 이상의 영상 타일에서 일부만 완전히 덮였으면 그 블록을 사각형으로 채우고 다른 블록에 닿을 수 있는 원의 경로를 조회 순서대로 유지한다. 그보다 낮은 레벨에서 클립 전체가 덮이지 않았으면 기존 원 경로로 서브픽셀 경계를 유지한다. 원 경로 재사용을 요청했고 Path2D로 경로를 결합할 수 있으면 보관한 원 경로를 사용한다. 좁힌 범위에서 유효한 경로를 찾지 못하면 기존 방식으로 타일 전체 경로를 사용하여 첫 바탕의 방향을 보존한다.
            합성 픽셀을 지정된 복사 범위에 기록했으면 true를 반환한다. 유효한 경로가 없거나 작성하지 못하면 false를 반환한다.

    _bindTerrainEdit(record: UTerrainEditRecord, updateParameter: Function) -> void
        역할: 확정 정의와 기존 조회·setter·체적 결과를 연결한다.
        처리 기준: 연결 ID나 버전이 바뀌면 진행 중 체적 요청을 거절하고 기존 Promise·타일·마스크 도형을 초기화한다.
        동작:
            정본 ID·버전·변경 위임 함수를 기록한다.
            legacySlope이면 숫자로 보관된 월드 삼각형으로 양면 사면 메시를 만들고 이전 메시의 지오메트리·재질을 처분한다.
            평탄 외곽선·경사 외곽선·경계 박스·텍스처 외곽선과 하향 조회 원점을 확정 record에서 복원한다. 현재 화면 지형을 기준으로 사면을 다시 계산하지 않는다.

    getInclineZValue(x: number, y: number, z: number) -> number
        역할: 경사 메시의 지정 평면 위치에 대응하는 편집 후 높이를 반환한다.
        처리 기준:
            x 또는 y가 없으면 UDEF.TERRAIN_NO_DATA를 반환한다.
            경사 메시가 없거나 교차점이 없으면 입력 z를 반환한다.
        의존:
            UMathEngine — EPSG:3857 위치 스케일 계산; 정적 함수: {getRealScaleAtGoogle()}
            THREE.Raycaster — 경사 메시 하향 교차점 조회; 함수: {set(), intersectObject()}
            UDEF — 클라이언트 NoData 식별; 상수: {TERRAIN_NO_DATA}
        동작:
            복원된 원점이 있으면 그 worldZ에서 하향 조회하여 원점에서 교차 거리를 뺀 worldZ를 반환한다.
            원점이 없으면 기존 목표 고도와 위치 스케일로 계산한 원점과 변환식을 사용한다.

    getResolutionMask() -> Map<DemTile, DemMask> | undefined
        역할: 고정 미터 해상도 표본점으로 편집 영역과 경사 영역의 타일별 마스크를 만든다.
        처리 기준:
            fixedResolution 또는 편집 다각형이 없으면 undefined를 반환한다.
            타일이 없거나 편집 영역 밖인 표본은 결과에 포함하지 않는다.
        의존:
            UMathEngine — 실제 거리와 타일 인덱스 계산; 정적 함수: {getMeterDistanceByGooglePoints(), getIndexXY()}
            JSTS — 표본점 생성과 다각형 포함 판정; 함수: {createPoint(), contains()}
        동작:
            편집 영역을 고정 해상도로 순회하여 원본 마스크를 타일별로 묶는다.
            경사 편집이면 타일 격자를 순회하여 원본 영역 밖의 경사 표본과 월드 좌표를 추가한다.

    getTileMask(tile: DemTile) -> DemMask
        역할: 한 DEM 타일의 각 셀 중심이 원본 또는 경사 편집 영역에 포함되는지 기록한다.
        처리 기준:
            셀 중심 좌표식과 행 우선 순서를 유지하고 다각형 경계점은 제외한다. 원본 영역 내부이면 경사 영역에 중복 기록하지 않는다.
            locator는 호출마다 현재 도형에서 만들고 같은 호출의 셀 조회에 재사용하여 도형 변경 뒤 이전 인덱스를 사용하지 않는다.
        의존:
            __UNION3D__.jsts — 셀 조회 좌표와 다각형 위치 인덱스 생성; 생성자: {geom.Coordinate, algorithm.locate.IndexedPointInAreaLocator}; 상수: {geom.Location.INTERIOR}
            JSTS Geometry — 현재 도형 경계 조회; 함수: {getEnvelopeInternal()}
            JSTS Envelope — 원본 경계를 변경하지 않는 후보 범위 구성; 함수: {copy(), expandToInclude(), getMinX(), getMinY(), getMaxX(), getMaxY()}
            JSTS IndexedPointInAreaLocator — 셀 중심의 내부·경계·외부 판정; 함수: {locate()}
            UDrawArg — EPSG:3857 좌표의 월드 좌표 변환; 함수: {getGoogleToWorld()}
        동작:
            원본 인덱스 목록을 만들고 편집 다각형이 없으면 그대로 반환한다. 경사 편집이면 빈 경사 목록도 만든다.
            원본 도형과 활성 경사 도형의 위치 인덱스를 각각 준비하고 원본 경계의 복사본에 경사 경계를 합친다.
            양수·유한한 dx·dy와 유한한 기준점·도형 경계이면 셀 중심에 대응하는 후보 인덱스를 구한다. 반올림 오차로 표본이 누락되지 않도록 한 셀씩 넓히고 타일 격자 안으로 제한한다. 그 밖에는 전체 격자를 후보로 둔다.
            후보 범위를 행·열 순서로 순회하며 좌표 객체 하나에 셀 중심을 기록한다. 원본 인덱스의 위치 결과가 INTERIOR이면 원본 목록에 추가한다.
            원본 내부가 아니고 경사 인덱스의 결과가 INTERIOR이면 월드 좌표를 구해 경사 목록에 추가한다. 구성한 마스크를 반환한다.

    onLoadManager(end?: Function, progressFunc?: Function) -> void
        역할: 준비된 타일의 체적을 계산하고 분석 결과와 deferredPromise를 완료한다.
        처리 기준:
            고정 해상도 마스크 생성에 실패하면 deferredPromise를 거절한다.
            유효 표본이 하나도 없으면 평균·최소·최대 높이를 UDEF.TERRAIN_NO_DATA로 기록한다.
        의존:
            UDEF — 유효 표본이 없는 결과 식별; 상수: {TERRAIN_NO_DATA}
            deferredPromise 객체 — 분석 성공·실패 완료; 콜백: {resolve(), reject()}
        동작:
            고정 해상도 또는 타일 원래 해상도에 맞는 마스크를 구해 일반·경사 체적을 누적한다.
            누적 결과를 객체 속성에 저장하고 진행·완료 callback을 실행한 뒤 객체를 resolve한다.

    상태 조회 책임 그룹
        역할: 현재 편집 지형의 식별자와 설정 상태를 반환한다.

        isDisposed() -> boolean
            동작: 처분 여부를 반환한다.

        isUseTexture() -> boolean
            동작: 텍스처 사용 여부를 반환한다.

        getId() -> string
            동작: 사용자 편집 지형 ID를 반환한다.

        getUid() -> string
            동작: 객체 고유 ID를 반환한다.

        getCenter() -> WorldPositionVector3
            동작: 편집 영역 중심을 반환한다.

        getName() -> string
            동작: 편집 지형 이름을 반환한다.

        getHeight() -> number
            동작: 목표 편집 높이를 반환한다.

        getInclineRate() -> number
            동작: 경사율을 반환한다.

        getInclineBox() -> Box3 | undefined
            동작: 경사 편집 영역을 반환한다.

        getInclineEdit() -> boolean
            동작: 경사면 편집 사용 여부를 반환한다.

        isInsideIncline() -> boolean
            동작: 내부 경사면 모드 여부를 반환한다.

        getBox() -> UBox3 | undefined
            동작: 원본 편집 영역을 반환한다.

        _getFlatOverwriteMode() -> boolean | null
            역할: 연속 편집의 역순 적용에 사용할 기본 평탄 사각형인지 판정한다.
            처리 기준:
                getBox, getHeight, getInclineEdit, getInclineBox, getInclineZValue가 기본 prototype 함수와 다르면 null을 반환하여 목록 전체의 기존 호출 순서를 유지한다.
                기본 조회 함수라도 경사 편집이거나 높이가 유한하지 않으면 false를 반환한다.
            동작:
                box.geoVertex가 유한한 XY의 네 점이거나 첫 점으로 닫은 다섯 점인지 확인한다.
                첫 두 점이 수평이고 마주 보는 변이 각각 같은 X·Y를 가지며 너비·높이가 0이 아닌 축 정렬 사각형이면 true를 반환한다. 나머지는 false이다.

    dispose() -> void
        완료 계약: 진행 중 체적 요청과 텍스처 준비를 UAbortError로 거절하고 늦은 응답은 적용하지 않는다.
        역할: 경사 메시, GPU 브러시 미리보기, 텍스처 이벤트와 공유 텍스처 참조를 정리한다.
        의존:
            Three.js — 소유 지오메트리와 마지막 공유 텍스처 처분; 함수: {dispose()}
            U3dEvent — 이미지 로드 이벤트 식별; 상수: {IMAGE.LOADED}
        동작:
            이미 처분됐으면 종료한다. 처분 상태를 먼저 기록하고 대기 텍스처 합성과 미리보기 타일 추적을 정리한다. setter 위임을 끊은 뒤 진행 중 체적 요청과 텍스처 준비를 거절한다.
            경사 메시를 장면에서 제거하고 지오메트리와 재질을 처분한다.
            이 획의 확인 자료를 해제한다. 텍스처를 보유하면 사용 설정이 꺼져 있어도 등록 레이어에서 소유자와 이벤트 리스너를 제거하고 교차한 활성 획의 타일 확인 결과를 무효화한다. 확정된 편집을 제거할 때는 교차한 타일의 확정 바탕 확인도 무효화한다. 사각형 편집에서의 복원 후보에는 캐시와 표시 그룹의 타일을 포함한다. 타일 텍스처를 복원한 뒤 자기 참조를 반납한다. 레이어에서 마지막 표시 갱신 소유자가 나가면 그룹 이벤트와 대기 자료를 정리한다. 마지막 공유 참조이면 원본 텍스처도 처분한다.
            개별 타일 복원이나 이미지 레이어 조회가 실패하면 진단하고 나머지 정리와 공유 참조 반납을 계속한다.
            공통 편집 텍스처 정의·공간 인덱스와 데이터 레이어 연결을 정리한 뒤 앱 갱신을 요청한다.

    clone() -> undefined
        동작: 현재 구현은 값을 반환하거나 복제 상태를 만들지 않는다.

    getParameter() -> CustomLandCO
        역할: 재생성에 필요한 공개 편집 설정을 반환한다.
        동작: ID, 이름, 높이, 경사 설정, 반환 대상 외곽선과 텍스처 설정을 객체로 만들어 반환한다.

    getVertex() -> Array<GeoPositionVector3>
        처리 기준: 내부 경사면 모드이고 원본 좌표가 있으면 원본 좌표를 반환한다.
        동작: 경사면 모드에 맞는 지리 외곽선 좌표를 반환한다.

    setParameter(parameter: CustomLandCO) -> void
        역할: 저장된 편집 설정을 현재 객체에 반영한다.
        의존:
            defaultValue — 누락 입력에 기본값 적용; 함수: {defaultValue()}
            Guid — 누락 ID 생성; 함수: {Guid()}
        처리 기준: 처분된 객체이면 UAbortError를 던지며 분석에서 현재 객체를 다시 조회하도록 안내한다.
        동작:
            공통 편집기에 연결됐으면 입력을 정본 변경 함수에 전달하고 현재 객체를 직접 수정하지 않는다.
            연결되지 않은 객체이면 ID, 이름, 높이, 좌표, 경사와 텍스처 설정을 입력 또는 기본값으로 교체한다.

    setLandHeight(height: number) -> void
        역할: 목표 높이를 변경하고 교차 지형 타일의 재적용을 요청한다.
        처리 기준: 처분된 객체이면 UAbortError를 던진다.
        동작:
            공통 편집기에 연결됐으면 현재 공개 파라미터와 새 높이를 정본 변경으로 전달한다.
            그 밖에는 높이와 편집 박스 중심을 갱신하고 앱에 해당 범위의 고도 레이어 갱신을 요청한다.

    getVolume(progressFunc?: Function) -> Promise<CustomLand>
        역할: 원본 DEM을 준비하고 편집 전·후 토공량 분석 완료 Promise를 반환한다.
        처리 기준:
            이미 처분된 객체이면 캐시 성공 결과가 있어도 UAbortError로 거절한 Promise를 반환한다.
            최초 호출에서 완료 객체를 저장한 뒤 분석을 시작한다. 해제 상태·URL 누락·시작 예외는 거절한다.
            경사 편집이면 원본과 경사 다각형을 각각 준비한다.
        동작:
            JSTS 분석 다각형을 만들고 고도 타일 로딩을 시작한다.
            객체와 분리한 _volumePromise를 반환한다. 진행 중 반복 호출도 요청을 중복하지 않으며 완료값은 then 없는 원본 CustomLand다.

    getDifference() -> number
        동작: 원본 체적에서 평탄 편집 후 체적을 뺀 값을 반환한다.

    getInclineDifference() -> number
        동작: 경사 편집이면 원본 경사 영역 체적에서 경사 편집 후 체적을 뺀 값을 반환하고 아니면 0을 반환한다.

    changeTexture(object: Mesh | UMesh) -> void
        처리 기준: 처분된 객체이거나 편집 영역과 교차하지 않으면 변경하지 않는다.
        동작: 입력에서 실제 메시를 구하고 편집 영역에 포함되면 합성 이미지 생성에 위임한다.

    removeTexture(object: Mesh | UMesh, layer: U3dLayer) -> void
        역할: 편집 영역 메시의 합성 텍스처를 처분하고 원본 맵을 복원한다.
        동작:
            메시가 편집 영역과 교차하면 복원 대상으로 검사한다. 기본 합성 메서드를 사용하는 브러시나 사각형 인덱스와 타일 좌표를 얻으면 타일 전체의 Canvas 합성과 같은 교차 범위로 도형을 조회한다.
            조회된 도형이 없으면 현재 타일 픽셀을 유지한다. 제거한 획의 정의가 보관된 확정 바탕의 정의와 같으면 해당 참조만 지우고, 정의가 다르면 바탕을 폐기한 뒤 종료한다.
            나머지 복원 대상 타일은 원본 복원과 활성 편집의 재합성을 위임한다.

    #restoreTileTexture(mesh: Mesh, layer: U3dLayer) -> boolean
        역할: 타일에 남은 편집을 원본 이미지 위에 다시 합성한다.
        의존: U3dEvent — 이미지 재처리 알림; 상수: {IMAGE.LOADED}
        동작:
            원본 맵과 현재 맵이 있으면 소유한 합성 맵과 확정 바탕을 처분하고 원본을 복원한다. 복원할 맵이 없으면 false를 반환한다.
            공통 편집 텍스처이면 타일과 겹치는 공통 편집과 일반 편집 소유자를 등록 순서대로 직접 호출한다. 그 밖의 편집은 기존 이미지 로드 이벤트를 전달한다.
            원본을 복원했으면 true를 반환한다.

    isInclude(geometry: UPlaneBufferGeometry) -> boolean
        역할: 지형 지오메트리가 현재 원본 또는 경사 편집 영역과 교차하는지 판정한다.
        동작:
            공통 편집 텍스처가 연결되면 타일과 현재 편집의 월드 XY 경계 교차 여부를 반환한다.
            그 밖에는 정본 ID가 있으면 그 ID로, 없으면 기존 사용자 ID로 등록된 커스텀 박스를 먼저 조회한다. 없으면 지오메트리 바운딩 박스와 현재 편집 박스의 XY 교차 여부를 반환한다.

    _changeImage(mesh: Mesh) -> void
        역할: 지형 메시의 기존 이미지 중 편집 영역에 사용자 텍스처를 합성한다.
        의존:
            Web API — canvas 생성과 2D 합성; 함수: {document.createElement(), drawImage()}
            UCanvasTexture — 합성 결과 텍스처 생성; 생성자: {new UCanvasTexture()}
        동작:
            타일의 월드 경계와 픽셀 변환을 준비하고 공통 편집은 타일과 겹치는 도형만 인덱스에서 조회한다. 이미지, 좌표 변환 또는 대상 도형이 없으면 종료한다.
            공통 편집에 현재 재질의 타일 합성을 재사용할 수 있으면 편집 범위를 픽셀로 바꿔 기존 캔버스에 합성하고 변경 사각형을 전달하여 같은 텍스처를 갱신한다.
            최초 합성이나 재사용할 수 없는 경우에는 새 캔버스를 준비한다. 편집 외곽선과 이미지 방향을 적용하여 현재 타일 이미지에 선택한 텍스처를 합성한다. 최초 재질 맵을 원본으로 보존하고 새 합성 텍스처와 재질·원본·문맥의 관계를 등록한다. 사용을 끝낸 이전 소유 합성 맵은 처분한다.

    #getCompositeContext(texture: Texture, material: CustomLandTextureMaterial) -> CanvasRenderingContext2D | null
        동작: 활성 UCanvasTexture의 등록 재질과 원본 맵이 현재 입력과 같고 등록 문맥의 캔버스가 현재 타일 크기의 텍스처 이미지이면 그 문맥을 반환한다. 조건이 맞지 않으면 null을 반환한다.

    #updateCompositeTexture(texture: Texture, dirty?: ReadonlyArray<CustomLandTexturePixelRect>) -> void
        의존: UDEF — 지도 텍스처의 품질과 기본 설정 적용; 정적 함수: {setTextureImprovement(), noResizeTexture()}
        동작: 앱 품질에 해당하는 샘플링 설정을 적용하고 기본 설정이면 이방성 값을 기본값으로 되돌린다. 변경 범위를 기존 GPU 텍스처에 쓸 수 있으면 부분 업로드한다. 변경 범위가 없거나 부분 업로드를 사용할 수 없으면 needsUpdate로 표준 업로드를 요청한다.

    #getTileTextureMapping(mesh: Mesh) -> {bounds: Array<number>, imageRect: UGeoRect, level: number} | null
        의존: UMathEngine — 타일 인덱스, 월드 경계와 이미지 좌표 변환; 정적 함수: {getIndexXY(), TileBounds(), createUGeoRect()}
        동작: 타일 메타데이터에 사각형과 유한 레벨이 있으면 중심과 레벨에서 타일 월드 경계 및 그 픽셀 변환을 만든다. 메타데이터가 부족하면 null을 반환한다.

    #appendTileTexturePath(context: CanvasRenderingContext2D, imageRect: UGeoRect, shapes: Array<CustomLandTerrainTextureShape> | null) -> boolean
        동작: 공통 편집의 준비 도형을 타일 경로에 추가한다. 일반 편집은 텍스처 외곽선이나 경사 경계를 선택하여 월드 좌표에서 타일 픽셀로 바꾸고 닫힌 경로를 만든다.

    _loadDem(baseUrl: string, start?: Function, end?: Function, progress?: Function, progressFunc?: Function) -> void
        역할: 편집 범위의 DEM 타일 페이로드를 고도 레이어에서 병렬로 준비한다.
        처리 기준:
            요청 시작 버전과 완료 Promise를 보관하고 처분되거나 다른 편집 버전이 된 뒤 도착한 응답·완료·실패는 현재 결과를 변경하지 않는다.
            baseUrl은 호환 시그니처로만 유지하고 URL·프록시·압축·버전 처리는 dataLayer에 위임한다.
            dataLayer가 공용 타일 페이로드 계약을 제공하지 않으면 deferredPromise를 거절한다.
            타일이 없으면 즉시 완료 계산으로 진행한다.
            한 타일이라도 요청·파싱·격자 검증에 실패하면 부분 체적을 만들지 않고 전체 분석을 거절한다.
        의존:
            THREE.LoadingManager — 타일 요청 개수와 완료 callback 관리; 생성자: {new LoadingManager()}; 함수: {itemStart(), itemError(), itemEnd()}
            U3dHeightXYZLayer — 캐시 우선 타일 데이터·헤더 조회; 함수: {_getHeightTilePayload()}
        동작:
            분석 타일 목록을 만들고 LoadingManager callback을 등록한다.
            각 논리 타일에 dataLayer 요청을 시작하고 성공하면 페이로드를 타일 상태로 변환한다.
            전체 요청이 정리되면 실패 타일 존재 여부에 따라 _volumePromise를 거절하거나 체적 계산에 위임한다. 로더 동기 예외와 최종 계산 예외도 반환 Promise로 전달한다.

    _onStartManager(start?: Function, url: string, loaded: number, total: number) -> void
        동작: 이전 타일과 체적 상태를 초기화하고 loading 상태를 기록한 뒤 start callback을 실행한다.

    _onProgressManager(progress?: Function, url: string, loaded: number, total: number) -> void
        동작: 현재 파일 수 진행 문구를 만들고 progress callback이 있으면 실행한다.

    _onErrorManager(url: string) -> void
        동작: 상태를 end로 기록하고 실패한 요청 식별자를 경고한다.

    _onLoad(tile: DemTile, payload: U3dHeightTilePayload) -> void
        역할: 고도 레이어 페이로드를 체적 분석용 타일 상태로 확정한다.
        처리 기준:
            UMF 2.0 헤더가 있으면 그 타일의 scale, offset, noData, width와 height를 사용한다.
            헤더가 없으면 UMF 1.x 레이어 전역 복원값과 격자 크기를 사용한다.
            격자 크기는 양의 정수이고 표본 수와 정확히 일치해야 한다.
        동작:
            원시 표본과 타일 전용 복원 정보를 기록한다.
            셀 해상도와 면적을 계산하고 타일 목록과 인덱스 Map에 등록한다.

    _onProgress(e: ProgressEvent) -> void
        동작: 현재 구현은 진행 이벤트로 상태를 변경하지 않는다.

    _onError(e: ErrorEvent | string) -> void
        동작: 고도 데이터 로드 오류를 경고한다.

    _onAbort(e: ProgressEvent | string) -> void
        동작: 고도 데이터 로드 취소를 경고한다.

    _getTiles() -> Array<DemTile>
        역할: 원본 또는 경사 편집 박스와 교차하는 dataLevel의 타일 목록을 만든다.
        의존:
            UMathEngine — EPSG:3857 위치의 타일 인덱스 계산; 정적 함수: {getIndexXY()}
            UMercator — 타일 인덱스의 EPSG:3857 경계 계산; 함수: {TileBounds()}
        동작: 편집 박스 최소·최대 타일 인덱스 범위를 순회하여 논리 x, y, z, 반전 y와 경계를 가진 항목을 반환한다.

    #calculateVolume(tile: DemTile, mask: DemMask, areaPerCell: number, result?: VolumeResult) -> VolumeResult
        역할: 원본 편집 영역의 유효 표본으로 체적과 높이 통계를 누적한다.
        처리 기준:
            원시 표본이 tile.noData와 엄격히 같거나 복원 높이가 유한수가 아니면 건너뛴다.
            복원 높이는 rawHeight * tile.heightScale + tile.heightOffset으로 계산한다.
        동작: 마스크 인덱스의 유효 높이마다 원본·편집 체적, 절토·성토, 개수와 높이 통계를 누적하여 반환한다.

    #calculateInclineVolume(tile: DemTile, mask: DemMask, areaPerCell: number, result: VolumeResult) -> VolumeResult
        역할: 경사 편집 영역의 유효 표본으로 경사 체적과 절토·성토량을 누적한다.
        처리 기준:
            경사 편집이 아니거나 경사 마스크가 없으면 기존 결과를 반환한다.
            NoData, 비유한 복원 높이와 유효하지 않은 경사 높이는 건너뛴다.
            실제 해발 0m 경사 높이는 유효한 표본으로 계산한다.
        동작: 각 경사 표본의 원본 높이와 경사 메시 높이를 비교하여 경사 절토·성토량을 누적하고 편집 후 체적을 확정한다.

isTerrainTextureTileVisible(layer: U3dLayer, group: UGroup, tile: Object3D) -> boolean
    동작: 레이어와 그룹과 타일의 표시 상태, 그룹에 붙은 실제 부모 관계와 메시의 처분 여부를 확인한다.

recordTerrainTextureChanges(presentation: CustomLandTexturePresentation, dirty: ReadonlyArray<UTerrainBounds>) -> void
    동작: 레이어의 이전 범위와 새 범위를 모두 감싸는 경계를 보관하고 갱신 순번을 증가시킨다.

matchesCommittedTerrainTile(background: CustomLandCommittedBrushBackground, baseTexture: Texture, mapping: {bounds: Array<number>, level: number}) -> boolean
    동작: 바탕을 합성할 때 사용한 원본 이미지와 텍스처, 버전, 방향, 타일 레벨과 월드 경계가 현재 값과 같은지 확인한다.

```

## 4. 공통 처리 기준과 제약

```spec
- DemTile.data는 양자화를 풀기 전 원시 표본을 유지하며 체적 순회 안에서 필요한 표본만 즉시 복원한다.
- DemTile의 scale, offset과 noData는 같은 타일 페이로드의 헤더와 원자적으로 대응해야 한다.
- UMF 1.x에는 타일 헤더가 없으므로 CustomLand 생성 옵션의 레이어 전역 scale과 offset이 fallback이다.
- size는 기존 참조 호환용 X축 표본 수이고 새 격자 순회와 인덱싱은 width와 height를 사용한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
