# UTerrainNormalUpdater 명세

> 상태: 구현 관찰 초안

## 1. 개요

높이 적용과 경계 연결이 같은 법선 갱신 정책을 사용하게 한다. 유효한 UMF 2.1 파일 법선을 먼저 적용하고, 누락 방향은 기하 계산으로 보완한다. 부모 표면 법선으로 전체를 채울 수 있으면 중복된 기하 법선 계산을 생략한다. 편집·병합·NoData·품질 변경의 대체 계산과 GPU 갱신 표시도 이 객체가 관리한다.

## 2. 요구사항과 품질 기준

```spec
부모 고도 보간과 실제 위치·높이·인덱스는 변경하지 않는다.
원본 최대 레벨을 넘는 편집되지 않은 타일에 검증된 원본 법선을 보간한다.
부모 보간이 전체 또는 요청 부분을 덮지 못하면 기하 법선을 계산한 뒤 적용 가능한 부모 법선만 덮어쓴다.
병합 고도는 레이어가 지정한 상속 제외를 이후 경계 갱신에서도 유지한다.
버전·속성·원본·좌표·격자 또는 고도 변경 번호가 달라지면 이전 준비 상태를 재사용하지 않는다.
타일별 준비 상태는 약한 참조로 보관하며 조상 타일·앱의 수명을 별도로 연장하지 않는다.
```

## 3. 정규 자연어 수도코드

```spec
TERRAIN_NORMAL_UPDATER: UTerrainNormalUpdater = 새 UTerrainNormalUpdater
    고도 레이어·경계 실행기·UHeightUtil 호환 진입점이 공유하는 법선 서비스

UTerrainNormalUpdateOptions 부분 타입 명세
    이 명세에서 사용하는 필드:
        maxLevel?: number
            원본 고도의 최대 레벨
        allowParent?: boolean = true
            병합하지 않은 부모 법선의 상속 허용 여부
        source?: UTerrainNormalSource
            실제 고도와 일치하는 원본 표면 방향 조회기
        realScale?: number
            파일 방향을 표시 격자에 적용할 실제 높이 배율
        recomputeNormals?: boolean = true
            현재 품질의 법선 준비 여부

UTerrainNormalUpdater 클래스 정의
    #applyUmfNormals(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, options: UTerrainNormalUpdateOptions) -> boolean
        의존: UPlaneBufferGeometry — 일부 파일 방향을 기하 법선으로 보완하고 GPU 변경 표시; 함수: {computeVertexNormals()}; 속성 쓰기: {attributes.normal.needsUpdate}
        동작:
            allowParent가 false이거나 조회기·표시 배율이 없거나 적용 조건을 통과하지 못하면 false를 반환한다.
            방향을 임시 배열에 준비하고 유효 표본 수가 0이면 기존 상태·법선을 쓰지 않고 false를 반환한다.
            유효 표본 수가 조회기의 가로·세로 표본 수의 곱과 같으면 전체 파일 경로이고 그 외에는 혼합 경로이다. 현재 표면을 미준비 상태로 기록한다.
            혼합이면 전체 기하 법선을 계산한다. 전체 파일 경로는 임시 배열 전체를 복사하고 혼합은 0벡터가 아닌 임시 방향만 덮어쓴다.
            스커트가 있으면 가장 바깥 정점의 행·열을 각각 1..height-2 및 1..width-2로 제한한 표면 정점에서 방향 세 성분을 복사한다.
            normal.needsUpdate를 기록하고 부모 원본 없이 출처를 전체 파일이면 umf, 혼합이면 mixed로 ready=true에 보관한 뒤 true를 반환한다. 방향 조회기는 보관하지 않는다.
    _getOrigin(tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> UTerrainNormalOrigin | undefined
        동작:
            현재 상속 정책으로 사용할 부모 원본을 찾는다.
            ready이고 대상의 표면·두 속성 버전과 부모 원본 스냅샷이 모두 같으면 출처를 반환하며 그 외에는 undefined를 반환한다.
    _deferBoundary(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, indices: ReadonlyArray<number>) -> void
        동작:
            상태가 없거나 ready와 기존 경계 예약이 모두 없거나 표면·법선 버전이 다르거나 경계 부분 계산을 지원하지 않으면 기존 상속 정책을 유지해 전체 미준비로 기록하고 종료한다.
            그 외에는 현재 표면 스냅샷을 새로 기록하고 ready=false로 바꾼다. 경계 예약은 indices.slice()의 독립 복사본으로 교체하며 이전 예약과 합치지 않는다.
    _restoreBoundaryState(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, origin: UTerrainNormalOrigin | undefined) -> void
        동작:
            상태가 없거나 같은 표면이 아니면 무동작한다.
            현재 표면 스냅샷과 전달한 출처를 저장하고 ready를 origin !== undefined로 설정하며 boundaryPending을 undefined로 비운다.
    _update(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, options: UTerrainNormalUpdateOptions = {}) -> void
        동작:
            파일 법선 적용이 성공하면 즉시 종료한다.
            실패하면 options의 maxLevel과 기본 true인 allowParent·recomputeNormals를 읽는다.
            recomputeNormals가 참이면 전체 준비를 호출하고 거짓이면 대상과 상속 정책을 미준비로 기록한다.
    #states: WeakMap<U3dQuadTile, UTerrainNormalState> = 빈 WeakMap
    _updateSurface(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, maxLevel: number | undefined = undefined, allowParent: boolean = true) -> boolean
        동작:
            allowParent가 참일 때만 부모 원본을 찾고 원본이 있으면 그 법선을 먼저 준비한다.
            기존 상태의 상속 정책·대상 스냅샷·부모 원본을 비교하고 ready이며 모두 일치하면 false를 반환한다.
            입력이 일치하고 경계 부분 계산을 지원하면 보관한 boundaryPending을 계산 범위로 사용하며 그 외에는 전체 범위를 사용한다.
            선택 범위의 부모 보간·기하 대체 계산을 수행한다.
            부분 범위가 있고 부모 원본이 없으며 이전 출처가 파일 계열이면 mixed를 유지하고, 그 외 출처는 부모 또는 기하 기본값을 선택해 ready=true로 기록한 뒤 true를 반환한다.
    _ensure(tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> boolean
        동작: 병합 상속 정책을 유지하여 현재 법선의 준비 여부를 확인하고 필요한 경우 갱신한다.
    _defer(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, allowParent: boolean) -> void
        동작: 현재 입력과 상속 정책을 ready=false로 기록한다. 법선과 GPU 변경 번호는 쓰지 않으며 품질을 높이면 전체를 준비한다.
    _updateBoundary(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, indices: ReadonlyArray<number>, boundaryOnly: boolean) -> void
        처리 기준: boundaryOnly는 호출자가 비경계 내부의 유효성을 확인한 경우에만 참이다.
        동작:
            보관한 상속 정책을 읽고 허용된 경우 부모 원본을 찾는다. 원본이 있으면 먼저 준비한다.
            boundaryOnly이고 기존 ready 또는 경계 예약이 있으며 대상 표면·부모 원본이 같고 경계 부분 계산을 지원할 때만 전달한 indices를 사용한다. 그 외에는 전체 계산을 선택한다.
            선택 범위의 부모 보간과 기하 대체를 수행한다.
            부분 계산이고 부모 원본이 없으며 이전 출처가 파일 계열이면 mixed로, 그 외에는 부모·기하 기본 출처로 상태를 기록한다.
    _attach(tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> void
        동작: 보관한 surface가 있고 두 배열 참조·position 버전·normal 버전이 모두 같을 때만 surface.heightRevision을 타일의 최신 고도 변경 번호로 바꾼다.
    _acceptBoundaryChange(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, origin: UTerrainNormalOrigin | undefined = undefined) -> void
        동작:
            상태가 없거나 같은 표면이 아니면 반환한다.
            대상 position·normal 버전을 현재 값으로 저장한다. origin이 undefined가 아닐 때만 출처를 덮어쓰며 부모 스냅샷·ready·경계 예약은 변경하지 않는다.
    _applyParentNormals(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, maxLevel: number | undefined = undefined, indices: ReadonlyArray<number> | undefined = undefined) -> boolean
        의존: UPlaneBufferGeometry — 법선 GPU 재업로드 표시; 속성 쓰기: {attributes.normal.needsUpdate}
        동작:
            전달한 상한으로 부모 원본을 선택하고 없으면 false를 반환한다.
            부모 원본을 먼저 준비한 뒤 전체 또는 지정 인덱스에 보간한다. 성공 정점 수는 이 메서드의 반환 판정에 사용하지 않는다.
            normal.needsUpdate를 설정하고 true를 반환한다. 대상 ready 상태는 별도로 기록하지 않는다.
    _getParentNormalSource(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, maxLevel: number | undefined = undefined) -> U3dQuadTile | undefined
        동작:
            maxLevel이 undefined이면 타일의 레이어 이름과 같은 고도 레이어의 _maxlevel을 조회한다.
            상한이 없거나 비정수·음수이거나 타일 실제 레벨이 상한 이하이거나 대상에 편집 박스가 있으면 undefined를 반환한다.
            부모 체인을 따라 상한 이하가 되는 첫 조상을 선택하고 없으면 undefined를 반환한다.
            조상의 지형 격자가 없거나 대상과 같은 격자이거나 편집됐거나 조상 상속 정책이 금지이면 undefined를 반환한다.
            양쪽 레이어 이름이 모두 정의되고 서로 다르면 제외한다. 두 격자의 스커트 제외 행·열이 모두 2 이상이고 법선 배열이 있으며 조상 X·Y 범위가 양수일 때만 조상 타일을 반환한다.
    _getSharedParentNormalSource(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, maxLevel: number | undefined = undefined) -> U3dQuadTile | undefined
        동작: 병합 제외 정책을 먼저 확인하고 허용된 타일만 원본을 선택한다. 경계 연결의 원본 조회도 이 정책을 따른다.
    _createParentNormalWriter(source: U3dQuadTile, tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> ((index: number) -> boolean)
        의존: UMathEngine — 부모·대상 중심 Y의 실제 높이 축척; 정적 함수: {getRealScaleAtGoogle()}
        동작:
            부모 법선을 먼저 준비하고 양쪽 격자·스커트 제외 크기와 높이 축척 비를 읽어 표본 기록 함수를 만든다.
            반환 함수는 대상 인덱스를 표면 비율 0..1로 제한한 뒤 타일 범위로 부모 표본 위치를 환산하고 표본 기록 결과를 그대로 반환한다.
    #calculate(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, source: U3dQuadTile | undefined, indices: ReadonlyArray<number> | undefined = undefined) -> void
        의존: UPlaneBufferGeometry — 경계 또는 전체 기하 법선 계산; 함수: {computeBoundaryVertexNormals(), computeVertexNormals()}; 속성 쓰기: {attributes.normal.needsUpdate}
        동작:
            요청 정점 수는 indices가 정의되면 그 길이이고 그 외에는 전체 position.count이다. 부모 원본이 있으면 해당 범위에 먼저 보간하여 성공 수를 센다.
            부모 원본이 없거나 성공 수가 요청 수와 다르면 indices가 truthy일 때 경계 기하 계산, 그 외에는 전체 기하 계산을 수행한다. 빈 배열도 truthy이므로 경계 계산을 선택한다.
            기하 대체 뒤 부모 보간 성공 수가 양수이면 같은 범위에 부모 법선을 다시 덮어쓴다.
            normal.needsUpdate를 설정한다.
    #inherit(source: U3dQuadTile, tile: U3dQuadTile, geometry: UPlaneBufferGeometry, indices: ReadonlyArray<number> | undefined = undefined) -> number
        의존: UMathEngine — 부모·대상 중심 Y의 실제 높이 축척; 정적 함수: {getRealScaleAtGoogle()}
        동작:
            indices가 undefined가 아니면 단일 정점 기록 함수를 만들고 각 인덱스의 성공 수를 누적해 반환한다.
            전체 경로는 부모 격자·스커트 제외 크기·범위와 부모/대상 중심 Y의 실제 축척 비를 준비한다.
            대상의 전체 행·열을 순회하며 스커트 좌표 비율은 표면 0..1로 제한하고 타일 범위로 부모 표본 위치를 환산해 기록한다. 성공한 정점 수를 반환한다. 위치·인덱스 배열은 변경하지 않는다.
    #allowParent(tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> boolean
        동작: 같은 배열이면 마지막 병합 제외 정책을 반환하고 교체된 격자는 상속을 허용한다.
    #remember(tile: U3dQuadTile, geometry: UPlaneBufferGeometry, source: U3dQuadTile | undefined, allowParent: boolean, origin: UTerrainNormalOrigin = source ? 'parent' : 'geometry') -> void
        동작: source가 있을 때만 부모 격자를 조회한다. source와 부모 격자가 모두 있으면 부모 스냅샷을 기록하고 그 외에는 source를 undefined로 둔다. 대상 스냅샷·정책·출처와 ready=true를 약한 타일 키의 새 상태로 저장한다.

    #prepareParentNormals(source: U3dQuadTile) -> void
        동작:
            조상 타일의 지형 격자가 없으면 반환한다.
            기존 ready 상태에서 같은 표면이고 position 버전도 같으면 normal 버전이 달라졌을 때만 부모 원본 없이 geometry 출처로 다시 기록한 뒤 반환한다. 외부에서 쓴 유효 법선을 중복 계산하지 않는다.
            그 외에는 조상의 상속 정책을 유지해 필요한 법선을 준비한다.

sameArrays(value: UTerrainNormalStamp, geometry: UPlaneBufferGeometry) -> boolean
    동작: 위치·법선 배열의 동일성을 비교한다.
sameSurface(value: UTerrainNormalStamp, tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> boolean
    동작: 배열·높이 번호·격자 크기·스커트·좌표·중심 Y와 편집 박스 존재 여부를 순서대로 비교한다. 둘 중 하나라도 다르면 false이며 모두 같아야 true이다.
matchesStamp(value: UTerrainNormalStamp, tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> boolean
    동작: 같은 표면인지 확인하고 위치·법선의 속성 변경 번호도 비교한다.
matchesSource(value: UTerrainNormalStamp | undefined, source: U3dQuadTile | undefined) -> boolean
    동작: source가 있으면 그 지형 격자를 조회한다. source와 격자가 모두 있으면 value가 존재하고 그 값의 입력이 부모의 현재 스냅샷과 같아야 true이며, 그 외에는 value가 undefined인 경우에만 true이다.
stamp(tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> UTerrainNormalStamp
    동작: 두 배열 참조·각 변경 번호·고도 번호·격자·스커트·좌표·중심 Y와 편집 여부를 새 일반 객체로 기록한다. 타일·앱 자체는 보관하지 않는다.
terrainGeometry(tile: U3dQuadTile) -> UPlaneBufferGeometry | undefined
    동작: 메시의 지형 격자를 반환하며 다른 지오메트리는 제외한다.
hasEdits(geometry: UPlaneBufferGeometry) -> boolean
    동작: 인수 없는 getCustomBox가 반환한 목록의 크기를 사용하며 null·undefined이면 0으로 본다. 이 크기가 0보다 클 때만 true를, 그 외에는 false를 반환한다.
attributeVersion(attribute: BufferAttribute | InterleavedBufferAttribute) -> number
    동작: 일반 속성은 version을 사용하고 교차 배열 속성은 data.version을 사용한다.
createParentNormalSampler(parent: UPlaneBufferGeometry, geometry: UPlaneBufferGeometry, heightRatio: number) -> ((x: number, y: number, index: number) -> boolean)
    동작:
        배열·격자 크기·축척을 보관한 지역 함수를 반환한다. 정점마다 부모 객체에서 같은 속성을 다시 조회하지 않는다.
    지역 함수 copyParentNormal(x: number, y: number, index: number) -> boolean
        의존: UDEF — 기여 표본의 무자료 판정; 상수: {TERRAIN_NO_DATA}
        동작:
            대상 표본이 NoData이면 false를 반환한다. 부모 좌표를 표면 범위로 제한하고 마지막 행·열에서도 셀이 남도록 floor 인덱스를 크기-2 이하로 선택한다.
            셀 안의 dx+dy가 1 이하이면 왼쪽 위·왼쪽 아래·오른쪽 위 삼각형에 (1-dx-dy, dy, dx)를 사용하고 그 외에는 왼쪽 아래·오른쪽 아래·오른쪽 위에 (1-dx, dx+dy-1, 1-dy)를 사용한다.
            가중치가 양수인 부모 꼭짓점이 NoData이면 false를 반환한다. 세 방향의 가중합 중 XY에만 heightRatio를 곱하고 유효한 양수 길이로 정규화해 대상 normal의 세 성분을 쓴 뒤 true를 반환한다.
            길이는 normalLength로 구한다. 비유한·퇴화 방향은 쓰지 않고 false를 반환한다.
normalLength(x: number, y: number, z: number) -> number
    동작: 제곱합이 유한한 정규수이면 sqrt를 사용하며 그 밖에는 hypot로 범위와 극소 수치를 보존한다.

normalizedNormal(x: number, y: number, z: number) -> Array<number> | undefined
    동작: 유효한 방향을 정규화한다. 빠른 제곱합이 범위를 벗어나면 안정적인 길이 계산으로 대체하고 퇴화·비유한 방향은 제외한다.

canApplyUmfNormals(geometry: UPlaneBufferGeometry, source: UTerrainNormalSource, scale: number) -> boolean
    의존: UPlaneBufferGeometry — 표면 격자와 속성 확인; 함수: {getRatio(), getSkirtIndex()}; 속성 읽기: {classtype, _uwidth, _uheight, attributes}
    동작:
        배율이 유한한 양수가 아니거나 표준 UPlaneBufferGeometry·ratio=1이 아니거나 편집이 있으면 false를 반환한다.
        스커트가 0 또는 1이 아니거나 격자가 조회기 크기에 양쪽 스커트를 더한 값과 다르면 false를 반환한다.
        위치·법선이 모두 비정규화된 비인터리브 Float32의 3성분 속성이며 count와 배열 길이가 전체 격자와 일치할 때만 true를 반환한다.

prepareUmfNormals(geometry: UPlaneBufferGeometry, source: UTerrainNormalSource, scale: number) -> {values: Float32Array, count: number}
    의존:
        UPlaneBufferGeometry — 표면과 스커트 위치 확인; 함수: {getSkirtIndex()}; 속성 읽기: {_uwidth, attributes.normal.array}
        UTerrainNormalSource — 표면 정점의 방향 복원; 함수: {read()}
    동작:
        실제 법선 배열 크기의 0으로 채운 임시 배열과 세 성분 표본 출력을 만든다.
        표면의 각 원본 표본에 복원 함수를 호출하고 false이면 건너뛴다. 복원한 방향의 XY에 scale을 곱하고 Z는 유지한 뒤 길이가 유한한 양수일 때만 정규화해 스커트 오프셋을 더한 임시 표면 위치에 기록한다.
        준비한 배열과 유효 표본 수를 반환한다. 이 단계는 실제 지오메트리 배열이나 준비 상태를 쓰지 않는다.

isFileOrigin(origin: UTerrainNormalOrigin | undefined) -> boolean
    동작: origin이 umf 또는 mixed이면 true이며 그 외에는 false를 반환한다.

UTerrainNormalOrigin = 'geometry' | 'parent' | 'umf' | 'mixed' 타입 정의

UTerrainNormalSource 타입 정의
    width, height: number
        스커트를 제외한 원본 표면의 가로·세로 표본 수
    read: (index: number, target: Float32Array) -> boolean
        0 기반 표본 위치의 방향 세 성분을 target의 처음부터 기록하고 유효 여부를 반환한다.

UTerrainNormalStamp 타입 정의
    positions: TypedArray
    normals: TypedArray
    positionVersion: number
    normalVersion: number
    heightRevision: number
    width: number | undefined
    height: number | undefined
    skirt: number
    minX: number
    maxX: number
    minY: number
    maxY: number
    centerY: number
    edited: boolean

UTerrainNormalState 타입 정의
    surface: UTerrainNormalStamp
    source: UTerrainNormalStamp | undefined
    allowParent: boolean
    ready: boolean
    origin?: UTerrainNormalOrigin
    boundaryPending?: ReadonlyArray<number>
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
