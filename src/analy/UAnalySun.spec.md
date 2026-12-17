# UAnalySun 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

지점별 일조량 계산을 ULight에 요청하고 결과를 색상 후처리 또는 표면과 교차하는 큐브로 표시한다. 점 클릭과 다각형 영역 입력으로 분석 지점을 얻는 기능을 제공한다.

### 1.2 책임 범위

앱·렌더러 연결, 분석 결과별 자료와 GPU 텍스처 관리, 큐브 배치·중첩 병합, 표면 법선 조회, 클릭 이벤트와 영역 격자점 생성을 담당한다.

### 1.3 주요 동작 방식

일조 구간 계산은 동기로 위임한다. 색상 표출은 지점 주변 메시와 법선을 찾아 결과별 자료를 텍스처로 올리고, 큐브 표출은 BVH 충돌 검사를 통과한 상자를 생성한다. 영역 입력은 격자 좌표를 만든 뒤 수직 광선으로 표면 좌표를 얻는다.

### 1.4 주요 사용처와 연계 대상

U3dApp의 일조량 분석·결과 제거 API와 complexShpUserTexture 예제에서 사용한다. ULight, URaycaster, UDraw와 SUNAMOUNT 렌더 패스를 연결한다.

## 3. 정규 자연어 수도코드

```spec
DrawSunOpt 부분 타입 명세
    이 명세에서 사용하는 필드:
        isDraw?: boolean
        type?: string
        styleFun?: Function
        name?: string
        boxWidth?, boxNum?: number
        usePlane?: boolean

DrawAreaGeometry 부분 타입 명세
    이 명세에서 사용하는 필드:
        getCoordinates: () -> Double_Array<unknown>
        getExtent: () -> Array<number>
        containsXY: (x: number, y: number) -> boolean

DrawAreaFeature 부분 타입 명세
    이 명세에서 사용하는 필드:
        getGeometry: () -> DrawAreaGeometry
        getGeoVertex: () -> Array<object> | undefined

BVHTree 부분 타입 명세
    이 명세에서 사용하는 필드:
        intersectsBox: (box: Box3, matrix: Matrix4) -> boolean
        closestPointToPoint?: (point: Vector3) -> object
        shapecast?: (callbacks: object) -> boolean

BVHGeometry extends BufferGeometry 부분 타입 명세
    이 명세에서 사용하는 필드:
        boundsTree?: BVHTree
        computeBoundsTree?: () -> void
        classtype?: string

InstanceMeshLike 부분 타입 명세
    이 명세에서 사용하는 필드:
        geometry: BVHGeometry
        matrixWorld: Matrix4
        isInstancedMesh2?, isInstancedMesh?: boolean
        count?, instanceCount?: number
        getActiveAndVisibilityAt?: (index: number) -> boolean
        getMatrixAt?: (index: number, matrix: Matrix4) -> void
        worldToLocal: (point: Vector3) -> Vector3
        getBBox?: () -> Box3

SunIntersectTarget 부분 타입 명세
    이 명세에서 사용하는 필드:
        object: InstanceMeshLike
        instanceId?: number

SunAmountPassLike 부분 타입 명세
    이 명세에서 사용하는 필드:
        uniforms: object
            sunAmountData·sunCount·userStyleData·styleCount·radius의 value를 갱신한다.

UAnalySunCO extends UAnalyCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        name?: string = 'SunAmount'

UAnalySun extends UAnaly 클래스 정의
    name: string
    draw: UDraw | undefined
    mode: string
        setMode 전에는 이 클래스에서 초기화하지 않는다.
    _light: object | undefined
    _measureRadius: number = 30
    _drawInterval: number = 15
    _userStyle: Record<number, object>
    _needUpdateUserStyle: boolean = true
    _afterClik, _onDrawEnd: Function | undefined
    _sunPositions, _sunNormals: Array<object> = 빈 배열
    _clickId: string | undefined
    _render: URenderer | undefined
    _sceneComment: UScene | undefined
    #drawType: string = color
    #cubeGroup: Map<string, UGroup> = 빈 Map
    #analysisData: Map<string, object> = 빈 Map
        각 값은 월드 지점·법선·일조량을 보관한다.
    #sharedGeometry: UBufferGeometry | undefined
    #sharedMaterials: Record<string, MeshBasicMaterial> = 빈 객체
    #sunIdCounter: number = 0
    #sunTex: DataArrayTexture | undefined
    #sunTexCapacity: number = 0
    #sunBuffer: Float32Array | undefined
    #sunDataSlots: Map<string, number> = 빈 Map
        이름별로 3층 버퍼에서 사용하는 동일한 지점 슬롯을 저장한다.
    #dirtySunData: Set<string> = 빈 Set
        다음 표출 전에 기록할 추가·변경 지점 이름이다.
    #sunDataRebuild: boolean = true
        삭제·초기화·용량 증가 후 전체 슬롯 재배치가 필요한지 나타낸다.
    #raycaster: URaycaster
    #styleFun: Function | undefined
    #tmpWorldMat, #tmpInstMat, #tmpToLocalMat: Matrix4
    #tmpNormalMat: Matrix3

    constructor(opt: UAnalySunCO = {})
        의존:
            UAnaly — 기반 초기화; 생성자: {super()}
            defaultValue — 이름 기본값; 함수: {defaultValue()}
            URaycaster — 클래스용 교차 검사기; 생성자: {new URaycaster()}
            THREE — 재사용 변환 행렬; 생성자: {new Matrix4(), new Matrix3()}
        동작:
            부모를 인수 없이 초기화하고 opt.name 또는 SunAmount를 이름으로 사용한다.
            필드의 초기값을 설정하고 결과·큐브 Map과 행렬·검색기를 생성한다.
            _userStyle에는 모듈의 기본 스타일 객체 참조를 저장한다.
                기본 구간은 0·60·120·180·240·300·360분에서 시작하고 마지막 구간의 max는 Infinity다. 색상은 빨강에서 초록 순이다.

    override active() -> void
        의존:
            UAnaly — 활성 상태와 소속 앱; 함수: {active()}; 속성 읽기: {_app}
            U3dApp — 조명 조회; 함수: {getLight()}
        동작: 부모 active를 현재 인스턴스에 적용한 뒤 앱의 조명을 _light에 저장한다.

    setMode(mode: string) -> void
        의존: UDEF — 지원 모드; 상수: {SUN_AMOUNT_MODE.POINT, SUN_AMOUNT_MODE.AREA}
        동작:
            POINT 또는 AREA가 아니면 Error를 던진다.
            mode를 저장하고 기존 클릭 이벤트를 제거한 뒤 선택한 모드의 이벤트를 등록한다.

    override deactive() -> void
        의존:
            UAnaly — 비활성화와 소속 앱; 함수: {deactive()}; 속성 읽기: {_app, _isActive}
            U3dApp — 렌더러 조회; 함수: {getRenderer()}
            URenderer — 색상 패스 비활성화; 함수: {activePass()}
            UDEF — 패스 식별; 상수: {POSTPASS.SUNAMOUNT}
        동작:
            비활성 상태이면 반환한다.
            부모 deactive를 적용하고 클릭 이벤트·그리기를 해제한 뒤 SUNAMOUNT 패스를 끈다.

    override clear() -> void
        의존: __GError__ — 초기화 실패 로그; 함수: {__GError__()}
        동작:
            #analysisData·#sunDataSlots·#dirtySunData를 비우고 #sunDataRebuild를 true로 설정한다. _sunPositions·_sunNormals를 새 배열로 바꾼다.
            color이면 패스 자료를, 그 밖에는 큐브를 초기화한다. 오류는 로그로 처리한다.

    clearSunAmountPass() -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 앱·패스 존재 판정; 함수: {defined()}
            U3dApp — 렌더러 조회; 함수: {getRenderer()}
            URenderer — 패스 조회; 함수: {getPass()}
            UDEF — 패스 식별; 상수: {POSTPASS.SUNAMOUNT}
            SunAmountPass — 예약된 자료 갱신 취소; 속성 쓰기: {_pendingUpdate}
        동작:
            앱 또는 패스가 없으면 반환한다.
            패스의 대기 중 자료 갱신을 비운다.
            패스의 두 텍스처 uniform을 null로, 개수·반경을 0으로 설정하고 스타일 갱신을 예약한다.
            이 경로에서는 보유한 텍스처와 #analysisData를 해제하거나 비우지 않는다.

    clearSunAmountCube() -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 앱 존재 판정; 함수: {defined()}
            UDEF — 자식 메시 자원 정리; 함수: {disposeResource()}
            U3dApp — 장면 제거; 속성 읽기: {_scene}
            Object3D — 그룹 제거; 함수: {remove()}
            BufferGeometry — 공유 지오메트리 해제; 함수: {dispose()}
            Material — 캐시 재질 해제; 함수: {dispose()}
        동작:
            앱이 없으면 반환한다.
            저장한 그룹의 자식별 자원을 정리하고 children을 비운 뒤 장면에서 그룹을 제거한다.
            공유 지오메트리와 캐시 재질을 해제하고 관련 참조·Map을 비운다.

    removeSunAmountByName(name: string) -> void
        의존: defined — 이름 제공 여부 판정; 함수: {defined()}
        동작:
            name이 없거나 문자열이 아니면 반환한다.
            color이면 해당 패스 자료를, 그 밖에는 큐브 그룹을 제거한다.

    override setApp(app: object) -> void
        의존:
            UAnaly — 소속 앱과 그리기 인수; 속성 쓰기: {_app, _drawArg}
            U3dApp — 인수 앱의 상태 연결; 함수: {getRenderer()}; 속성 읽기: {app_._drawArg, app_._sceneComment}
        동작: 앱·그리기 인수·렌더러·주석 장면을 해당 필드에 저장한다.

    setUserStyle(style: Record<number, object>) -> void
        동작: typeof style이 object이면 참조를 _userStyle에 저장하고 스타일 갱신을 예약한다.

    setDrawInterval(interval: number) -> void
        동작: typeof interval이 number이면 추가 범위 검사 없이 _drawInterval에 저장한다.

    setMeasureRadius(radius: number) -> void
        동작: Number(radius)를 _measureRadius에 저장한다.

    setAfterClick(callback: Function) -> void
        동작: 함수이면 _afterClik에 저장한다.

    analySunAmount(start: Date, end: Date, position: GeoPosition, step: number = 1, drawOpt: DrawSunOpt = {}, dist: number = 5000) -> Array<object>
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 앱·결과 존재 판정; 함수: {defined()}
            U3dApp — 조명·월드 지점 조회; 함수: {getLight(), geographicToVector3()}
            ULight — 일조 구간·교차·대상 누적; 함수: {analySunAmount()}
        동작:
            앱 또는 조명이 없으면 빈 배열을 반환한다.
            시간·지점·간격·dist를 조명에 전달하고 isDraw가 truthy인 경우에만 선별 대상 배열과 교차 누적 배열을 전달한다.
                계산만 요청할 때는 두 배열의 수집을 생략한다. isDraw가 truthy이고 type이 falsy 또는 color이면 prepareTargetsOnly를 true로 전달한다. 이 모드는 시간별 교차 누적을 생략하며 후속 표면 선택에 필요한 후보의 BVH 준비를 유지한다.
            결과가 null 또는 undefined이면 빈 배열을 반환한다. false는 이 검사로 제외하지 않는다.
            #drawType에는 drawOpt.type의 truthy 값 또는 color를 저장한다.
            isDraw가 truthy이면 원본 drawOpt에 기본 스타일 콜백과 기본 이름을 채우고 #sunIdCounter를 증가시킨다. 기본 스타일 콜백은 현재 인스턴스에 바인딩한다.
                color이면 색상 표출을 요청한다.
                그 밖에는 결과의 amount를 합산하고 boxWidth·boxNum·usePlane의 falsy 값을 각각 1·6·true로 바꾼다.
                누적 교차 중 분석 지점에 가장 가까운 point를 가진 항목을 선택하고 큐브 표출에 전달한다. 같은 거리에서는 먼저 나온 항목을 유지하고 빈 목록이면 undefined를 사용한다.
            조명에서 받은 결과를 반환한다. [확인 Q-002]

    getSunAmountDrawMeshes() -> Array<Object3D>
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            U3dApp — 결과 메시 조회; 함수: {getSunAmountDrawMeshes()}
        동작: 앱의 결과 메시 조회 반환값을 전달한다.

    removeAnalySunAmount(name: string) -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            U3dApp — 결과 제거; 함수: {removeAnalySunAmount()}
        동작: name을 앱의 결과 제거 함수에 전달한다.

    #removeSunAmountShader(name: string) -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 앱·렌더러·패스 존재 판정; 함수: {defined()}
            U3dApp — 렌더러 조회; 함수: {getRenderer()}
            URenderer — 패스 조회; 함수: {getPass()}
            UDEF — 패스 식별; 상수: {POSTPASS.SUNAMOUNT}
        동작:
            앱·렌더러·패스가 없으면 반환한다.
            이름의 #analysisData가 제거되었으면 #sunDataSlots·#dirtySunData에서도 제거하고 #sunDataRebuild를 true로 설정한다. 없는 이름은 재배치 표식을 바꾸지 않는다.
            기존 텍스처 참조·남은 자료 개수·반경을 uniform에 설정한다.
            남은 자료를 다음 표출 전에 다시 배열하도록 갱신을 예약한다.

    #removeSunAmountCube(name: string) -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 이름·앱 존재 판정; 함수: {defined()}
            U3dApp — 장면 접근; 속성 읽기: {_scene}
            Object3D — 그룹 제거; 함수: {remove()}
        동작:
            name이 없거나 문자열이 아니거나 앱이 없으면 반환한다.
            이름의 그룹이 있으면 장면과 Map에서 제거한다. 자식 자원과 공유 캐시는 이 경로에서 해제하지 않는다.

    #drawSunAmountOfShader(position: GeoPosition, result: Array<object>, targets: Array<InstanceMeshLike>, name: string) -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 앱·렌더러·패스·기존 결과 존재 판정; 함수: {defined()}
            U3dApp — 렌더러·월드 좌표 조회; 함수: {getRenderer(), geographicToVector3()}
            URenderer — 패스 조회·활성화; 함수: {getPass(), activePass()}
            UDEF — 패스 식별; 상수: {POSTPASS.SUNAMOUNT}
            __GError__ — 표출 실패 로그; 함수: {__GError__()}
        동작:
            앱·렌더러가 없으면 반환하고 targets가 배열이 아니면 빈 배열을 사용한다.
            월드 지점 주변의 메시를 조회하고 없으면 반환한다. 결과 amount를 합산하고 첫 메시의 법선을 구한다.

            try 안에서 패스를 조회하고 없으면 반환한 뒤 활성화한다.
            이름의 자료가 있으면 값과 벡터를 갱신하고 없으면 현재 자료 개수를 슬롯으로 배정하여 새 자료를 저장한다. 이름을 #dirtySunData에 추가한다.
            스타일 갱신이 필요하면 새 스타일 텍스처·개수를 uniform에 설정하고 예약을 해제한다.
            반경 uniform을 현재 _measureRadius로 설정하고 분석 자료의 버퍼 갱신은 다음 표출로 예약한다.

            try 안의 오류는 로그로 처리한다.

    #getClosetIntersect(targets: Array<InstanceMeshLike>, point: Vector3) -> Array<InstanceMeshLike>
        의존: THREE — 지점 주변 상자; 생성자: {new Vector3(), new Box3()}
        동작:
            point의 각 축에서 ±1인 상자를 만들고 교차 조건을 통과한 대상을 입력 순서대로 반환한다.

    #checkContains(target: InstanceMeshLike, box: Box3) -> boolean
        의존:
            THREE — 메시 종류·역행렬; 상수: {Mesh}; 생성자: {new Matrix4()}
            InstanceMeshLike — 변환·인스턴스 상태; 함수: {getActiveAndVisibilityAt()}; 속성 읽기: {geometry, matrixWorld, count, instanceCount}
        동작:
            THREE.Mesh가 아니거나 geometry가 없으면 false를 반환한다.
            일반 메시는 월드 역행렬과 box로 실제 표면 교차를 반환한다.
            인스턴스 메시는 count, instanceCount, 0의 nullish 우선순위로 개수를 정한다.
            InstancedMesh2의 비활성·숨긴 항목을 건너뛰고 하나라도 상자와 교차하면 true를 반환한다.

            끝까지 교차가 없으면 false를 반환한다.

    #intersectsGeometryBox(geometry: BVHGeometry, box: Box3, toLocal: Matrix4) -> boolean
        의존:
            UDEF — 현재 BVH 사용 여부; 상수: {BOUNDING_METHOD, BOUNDING_TYPE.TREE}
            BVHTree — 실제 표면과 상자 교차; 함수: {intersectsBox()}
            BufferGeometry — 로컬 경계 준비·삼각형 자료; 함수: {computeBoundingBox()}; 속성 읽기: {boundingBox, index, attributes}
            OrientedBox — 월드 상자의 로컬 변환·교차; 생성자: {new OrientedBox()}; 함수: {intersectsTriangle()}; 속성 쓰기: {needsUpdate}
            Box3 — 보수적인 로컬 검색 경계; 함수: {applyMatrix4(), intersectsBox()}
            geometryUtils — BVH와 같은 drawRange·group 검색 구간; 함수: {getRootIndexRanges()}
            THREE — 삼각형 구성; 생성자: {new Triangle()}
        동작:
            TREE 모드이고 기존 BVH가 있으면 그 상자 교차 결과를 반환한다.
            그 밖에는 position이 없으면 false를 반환한다. 지오메트리 경계를 준비하고 월드 상자를 toLocal로 변환한 보수적 AABB와 겹치지 않으면 false를 반환한다.
            경계의 min/max를 변환된 검색 상자의 intersectsBox에 전달하여 경계 객체에 메서드가 없는 경우도 같은 기준으로 판정한다.
            통과한 상자에 대해서만 OBB를 생성하고 갱신을 요청한다.
            BVH 구성과 같은 검색 구간의 indexed 또는 non-indexed 삼각형을 읽는다.
            BVH와 같은 OBB·삼각형 교차에서 하나라도 통과하면 true, 끝까지 없으면 false를 반환한다.

    #getClosestNormal(mesh: InstanceMeshLike, worldPoint: Vector3) -> Vector3
        의존:
            InstanceMeshLike — 좌표 변환; 함수: {worldToLocal()}
            BVHGeometry — 정점 자료; 속성 읽기: {index, attributes}
            THREE — 정점 법선 보간·면 법선; 생성자: {new Vector3(), new Triangle()}; 함수: {Triangle.getBarycoord(), Triangle.getNormal()}
        동작:
            복제한 지점을 로컬로 변환하고 최근접 표면을 조회한다.
            표면이 없으면 영벡터를 반환한다.
            indexed 또는 non-indexed 면의 세 정점을 읽고 normal 속성이 없으면 면 법선을 반환한다.
            normal 속성이 있으면 최근접점의 무게중심 좌표로 정점 법선을 보간하고 정규화한다. 법선 패스와 같은 로컬 좌표계를 유지한다.

    #getClosestSurface(geometry: BVHGeometry, localPoint: Vector3) -> object | null
        의존:
            UDEF — 현재 BVH 사용 여부; 상수: {BOUNDING_METHOD, BOUNDING_TYPE.TREE}
            BVHGeometry — BVH 준비·삼각형 자료; 함수: {computeBoundsTree()}; 속성 읽기: {boundsTree, index, attributes}
            BVHTree — 경계 순서와 삼각형 순회; 함수: {shapecast()}
            geometryUtils — BVH와 같은 drawRange·group 검색 구간; 함수: {getRootIndexRanges()}
            THREE — 최근접점 계산; 생성자: {new Vector3(), new Triangle()}; 함수: {Triangle.closestPointToPoint()}
        동작:
            position이 없으면 null을 반환한다. TREE 모드이고 트리가 없으면 가능한 생성 함수를 호출한다.
            삼각형의 최근접점과 localPoint의 제곱 거리로 가장 가까운 면과 점을 저장한다.
            거리가 같으면 세 정점 번호를 순서대로 비교하여 작은 면을 선택한다. BVH 인덱스 재배열·순회 순서에 따른 경계 법선 차이를 방지한다.
            TREE 모드이고 shapecast가 있으면 경계의 지점 거리로 순회 순서를 정하고 현재 최소 거리보다 먼 경계를 제외한다. 동거리 경계는 포함한다.
            그 밖에는 BVH 구성과 같은 검색 구간의 indexed 또는 non-indexed 삼각형을 같은 판정으로 순회한다.
            면이 없으면 null, 그 밖에는 지오메트리 로컬 최근접점과 faceIndex를 반환한다.

    #queueSunAmountPassUpdate(sunAmountPass: SunAmountPass) -> void
        의존:
            SunAmountPass — 다음 표출 전 갱신 예약; 속성 쓰기: {_pendingUpdate}
            __GError__ — 버퍼 갱신 실패 로그; 함수: {__GError__()}
        동작:
            패스의 _pendingUpdate를 현재 분석기와 패스를 캡처한 콜백으로 교체한다.
            콜백이 실행되면 그 시점의 누적 자료를 버퍼에 기록하고 오류는 로그로 처리한다.

    #updateSunAmountPass(sunAmountPass: SunAmountPassLike) -> void
        의존:
            THREE — 분석 자료 텍스처; 생성자: {new DataArrayTexture()}; 상수: {RGBAFormat, FloatType, NearestFilter}
            Texture — 기존 분석 텍스처 해제; 함수: {dispose()}
        동작:
            패스가 없으면 반환한다. 누적 자료가 비어 있으면 기존 분석 텍스처 또는 null과 개수 0을 uniform에 설정하고 반환한다.
            필요한 폭은 자료 개수와 1 중 큰 값이다. 용량을 넘으면 기존 텍스처를 해제하고 폭을 다음 2의 거듭제곱으로 늘린다.
                폭 × 1 × 3, RGBA Float32 텍스처와 버퍼를 생성하고 양 필터를 Nearest로 설정한다.
                새 버퍼에서는 #sunDataRebuild를 true로 설정한다.
            #sunDataRebuild가 true이면 슬롯 Map을 비우고 결과 Map의 순서대로 0부터 다시 배정하여 각 지점을 기록한다.
                각 층의 사용하지 않는 꼬리 슬롯을 0으로 채우고 재배치 표식을 false로 바꾼다.
            그 밖에는 #dirtySunData의 지점만 기존 슬롯에 기록한다.
            변경 이름 집합을 비우고 텍스처의 needsUpdate를 true로 설정한다. CPU 기록을 줄이며 GPU 부분 업로드 범위를 지정하지는 않는다.
            분석 텍스처·개수 uniform을 설정한다.

    #writeSunAmountSlot(name: string) -> void
        동작:
            이름의 결과 또는 슬롯이 없으면 반환한다.
            월드 좌표를 Math.fround(value)인 high와 원래 값에서 high를 뺀 low로 분리한다. 카메라 위치 uniform과 같은 분해 기준을 사용한다.
            용량을 기준으로 한 3층의 같은 슬롯에 첫 층 high xyz·amount, 둘째 층 low xyz·0, 셋째 층 normal xyz·0을 기록한다.

    #createStyleTexture() -> DataTexture
        의존: THREE — 스타일 색·텍스처; 생성자: {new Color(), new DataTexture()}; 상수: {RGBAFormat, FloatType}
        동작:
            _userStyle의 Object.keys 순서로 color를 RGB로 변환하고 키를 Number로 변환하여 RGBA의 네 번째 값에 넣는다.
            폭은 키 개수와 1 중 큰 값이고 높이는 1이다. 남은 값을 0으로 채운 Float32 RGBA 텍스처를 생성하여 반환한다.

    #drawSunAmountOfCube(light: object, total: number, vector: Vector3, drawOpt: DrawSunOpt, intersect?: SunIntersectTarget) -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 조명·앱 존재 판정; 함수: {defined()}
            U3dApp — 결과 그룹 장면·렌더러; 함수: {getRenderer()}; 속성 읽기: {_scene}
            UGroup — 결과 그룹; 생성자: {new UGroup()}
            THREE — 큐브 범위와 절단 평면; 생성자: {new Box3(), new Plane()}
            __GInfo__ — 이름 중복 로그; 함수: {__GInfo__()}
            Material — 교체 재질 해제; 함수: {dispose()}
        동작:
            조명·앱 또는 truthy인 폭·개수·이름 중 하나라도 없으면 반환한다. 같은 이름의 그룹이 있으면 안내 후 반환한다.
            내림한 지점의 각 축에 boxNum / 2를 더하고 뺀 루트 상자와 결과 그룹을 만들고 total을 그룹에 저장하여 장면에 추가한다.
            기존 결과의 교차 큐브와 새 격자 상자들을 구한다.

            usePlane이고 선택 대상이 UPlaneBufferGeometry가 아니면 렌더러의 localClippingEnabled를 켠다.
                표면 법선을 얻으면 절단 평면을 만든다. 이 호출에서는 선택 교차의 instanceId를 전달하지 않는다.

            각 상자에서 선택 표면·인스턴스와 충돌하지 않으면 건너뛰고 새 메시를 얻는다.

                절단 평면 뒤에 폭 절반보다 멀리 있으면 건너뛴다.
                중심 거리가 폭 절반보다 작은 기존 큐브들을 부모에서 제거하고 total을 합산하여 새 결과와 평균한다.
                styleFun을 현재 분석기를 this로 호출한 truthy 결과 또는 기본 색상을 사용한다.

                캐시 재질을 구하고 기존 재질과 다르면 기존 재질을 dispose한 뒤 교체한다.

                메시를 그룹에 추가하고 수동 갱신을 요청한다.
            그룹 스케일에 폭을 곱하고 이름으로 Map에 저장한다.

    #checkCollision(mesh: InstanceMeshLike | undefined, cubeBox: Box3, instanceId: number | undefined = undefined) -> boolean
        의존:
            THREE — 월드 역행렬; 생성자: {new Matrix4()}
            BVHGeometry — BVH·경계 준비; 함수: {computeBoundsTree(), computeBoundingBox()}
            UDEF — BVH 준비 허용 여부; 상수: {BOUNDING_METHOD, BOUNDING_TYPE.TREE}
            InstanceMeshLike — 변환·인스턴스 접근; 함수: {getActiveAndVisibilityAt()}; 속성 읽기: {geometry, matrixWorld, count}
        동작:
            메시·지오메트리가 없으면 false를 반환한다. TREE 모드이고 트리가 없으면 가능한 BVH 생성 함수를 호출한다.
            일반 메시는 월드 역행렬로 실제 표면과의 상자 교차를 반환한다.
            인스턴스 메시의 경계 상자를 준비하고 instanceId가 null·undefined가 아니면 해당 항목의 교차를 반환한다.
                ID가 없으면 count 또는 0개를 순회하며 InstancedMesh2의 비활성·숨김 항목을 제외한다.
                하나라도 교차하면 true, 나머지는 false를 반환한다.

    #isInstanceIntersectsBox(mesh: InstanceMeshLike, instanceID: number, box: Box3) -> boolean
        의존:
            THREE — 재사용 변환 행렬의 지연 생성; 생성자: {new Matrix4()}
            InstanceMeshLike — 개별 변환 조회; 함수: {getMatrixAt()}; 속성 읽기: {geometry, matrixWorld}
            BVHGeometry — BVH 준비; 함수: {computeBoundsTree()}
            UDEF — BVH 준비 허용 여부; 상수: {BOUNDING_METHOD, BOUNDING_TYPE.TREE}
        동작:
            지오메트리가 없으면 false를 반환한다. TREE 모드이고 트리가 없으면 가능한 생성 함수를 호출한다.
            가능한 getMatrixAt으로 인스턴스 행렬을 읽고 월드 행렬과 곱한 역행렬로 실제 표면과의 상자 교차를 반환한다.

    #getIntersectNormal(vector: Vector3, mesh: InstanceMeshLike | undefined, iid: number | undefined = undefined) -> object | undefined
        의존:
            InstanceMeshLike — 월드·인스턴스 변환; 함수: {getMatrixAt()}; 속성 읽기: {matrixWorld, geometry}
            BVHGeometry — 삼각형 자료; 속성 읽기: {index, attributes}
            THREE — 변환과 삼각형 최근접점; 생성자: {new Matrix4(), new Matrix3(), new Triangle(), new Vector3()}
            __GInfo__ — 법선 조회 실패 로그; 함수: {__GInfo__()}
        동작:
            mesh가 없으면 undefined를 반환한다.
            InstancedMesh2이고 iid가 제공되면 개별 행렬과 월드 행렬을 합성하고 그 밖에는 월드 행렬만 사용한다.
            역행렬로 지점을 로컬로 바꾸고 normal matrix를 구한 뒤 최근접 표면을 조회한다.
            표면이 없으면 안내 로그 후 undefined를 반환한다.
            반환된 점을 공유 점에 복사하고 해당 indexed 또는 non-indexed 삼각형의 면 법선을 공유 법선에 기록한다.
            점을 월드로, 법선을 normal matrix로 변환·정규화하여 실제 faceIndex와 함께 반환한다.

    #createCubesOptimized(start: Vector3, length: number, width: number) -> Array<Box3>
        의존: THREE — 격자 중심·상자; 생성자: {new Vector3(), new Box3()}
        동작: 세 축에서 0부터 length 미만을 width 간격으로 순회하고 start에 각 오프셋과 폭 절반을 더한 중심·폭의 상자를 반환한다.

    #findIntersectingCubes(rootBox: Box3, prevCubes: Map<string, UGroup>, total: number, uuid: string) -> Array<Object3D>
        의존:
            BufferGeometry — 자식 경계 상자 준비; 함수: {computeBoundingBox()}
            Box3 — 월드 변환·교차; 함수: {applyMatrix4(), intersectsBox()}
        동작:
            기존 그룹 순서로 순회한다. 같은 uuid를 만나면 그때까지의 배열을 즉시 반환한다.
            각 자식의 경계 상자를 준비하고 없으면 건너뛴다. 복제한 상자를 자식 월드 행렬로 변환하여 루트와 교차하는 자식을 누적한다.
            total 인수는 이 계산에 사용하지 않는다.

    #acquireCubeMesh(cubeBox: Box3) -> UMesh
        의존:
            defined — 공유 지오메트리 존재 판정; 함수: {defined()}
            THREE — 큐브 지오메트리·위치; 생성자: {new Vector3(), new BoxGeometry()}
            UBufferGeometry — 공유 지오메트리; 생성자: {new UBufferGeometry()}
            UMesh — 큐브 메시; 생성자: {new UMesh()}
        동작:
            공유 지오메트리가 없으면 상자 크기의 중앙 정렬한 BoxGeometry에서 position과 index를 가져와 UBufferGeometry를 만들고 경계 상자를 계산한다.
            공유 지오메트리를 사용하는 새 메시를 상자 중심에 배치한다.
            castShadow·receiveShadow를 false로, userData.exceptAO를 true로 설정하여 반환한다.

    #setStyleDrawSunAmount(mesh: object, total: number) -> string
        동작:
            total이 음수이면 #6FED9C를 반환한다. 나머지는 0부터 900 사이로 보정한다.
            0·60·120·180·240·300에서 시작하는 60분 구간의 색을 선택하고 범위에 없으면 마지막 구간의 초록을 사용한다.
            RGB를 16진수 색상으로 반환한다. mesh 인수는 사용하지 않는다.

    #getCubeMaterialOptimized(color: string | number, plane: Plane | undefined) -> MeshBasicMaterial
        의존: THREE — 큐브 재질; 생성자: {new MeshBasicMaterial()}; 상수: {DoubleSide}
        동작:
            색상 문자열을 키로 사용한다. 평면이 있으면 상수의 소수 한 자리와 법선 각 성분 × 100의 반올림값을 키에 추가한다.
            캐시에 없으면 DoubleSide·불투명도 0.8·투명·fog false·forceSinglePass true·lowp 재질을 만든다.
                depthTest=true, depthWrite=false, polygonOffset=true, factor=-1, units=-2로 설정하고 평면이 있으면 clippingPlanes에 넣는다.
            캐시의 재질을 반환한다.

    #addEventListener() -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            U3dApp — 클릭 이벤트 등록; 함수: {on()}
            UDEF — 입력 모드; 상수: {SUN_AMOUNT_MODE.POINT, SUN_AMOUNT_MODE.AREA}
        동작:
            POINT이면 지점 클릭을, AREA이면 다각형 클릭을 현재 인스턴스에 바인딩하여 등록하고 키를 _clickId에 저장한다.

    #removeEventListener() -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 그리기 객체 존재 판정; 함수: {defined()}
            U3dApp — 이벤트 해제; 함수: {unkey()}
            UDraw — 그리기 비활성화; 함수: {deactive()}
        동작: _clickId가 있으면 클릭 등록을 해제하고 참조를 비운다. draw가 있으면 비활성화한다.

    #singleClick(e: MouseEvent) -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            U3dApp — 화면 교차·위경도 변환; 함수: {intersectAtPixel(), vector3ToGeoGraphic()}
            Function — 후속 콜백; 함수: {call()}
        동작:
            첫 교차의 point를 별도 빈 배열 검사 없이 읽고 앱이 있으면 위경도로 바꾼다.
            _afterClik이 함수이면 분석기를 this로 하여 좌표를 전달한다.

    #polygonClick() -> void
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 그리기·완료 콜백 존재 판정; 함수: {defined()}
            UDraw — 영역 그리기; 생성자: {globalThis.Union3D.UDraw}; 함수: {setApp(), setGeometryType(), on(), active(), clear()}
            DrawAreaFeature — 정점 조회; 함수: {getGeoVertex()}
            __GInfo__ — 정점 부족·실패 로그; 함수: {__GInfo__()}
        동작:
            draw가 없으면 전역 생성자로 만들고 앱과 Polygon 타입을 지정한다.
            _onDrawEnd가 없으면 end 콜백을 저장하고 분석기를 this로 바인딩하여 등록한다.
                정점이 undefined이면 반환하고 3개 미만이면 안내 후 그리기를 비우고 재활성화한다.
                그 밖에는 영역 분석을 요청하고 성공한 점 배열을 _afterClik에 분석기를 this로 전달한다. 거부는 안내 로그로 처리한다.

            그리기를 활성화한다.

    async #drawAnalysisArea(drawFeature: DrawAreaFeature) -> Promise<Array<object>>
        의존: __GError__ — 영역 분석 실패 로그; 함수: {__GError__()}
        동작:
            현재 _drawInterval로 영역 격자점 Promise를 기다린 뒤 각 점의 표면 좌표를 조회한다.

            오류를 잡으면 로그를 출력하고 초기화하지 않은 결과를 반환하므로 undefined로 이행할 수 있다. [확인 Q-002]

    #drawAreaPoint(drawFeature: DrawAreaFeature, interval: number) -> Promise<Array<Vector3>>
        의존:
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            DrawAreaFeature — 영역 지오메트리; 함수: {getGeometry()}
            DrawAreaGeometry — 첫 윤곽 좌표; 함수: {getCoordinates()}
            UDraw — 그리기 상태 변경; 함수: {deactive(), clear(), active()}
        동작:
            Promise를 만들고 첫 윤곽의 좌표를 읽은 뒤 그리기를 비활성화한다.
            좌표가 2개 초과이면 격자점을 구하고 그리기를 비운 뒤 재활성화하여 점 배열로 resolve한다. 나머지는 이유 없이 reject한다.

    #getGridPoints(geometry: DrawAreaGeometry, interval: number) -> Array<Vector3>
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            DrawAreaGeometry — 범위·내부 판정; 함수: {getExtent(), containsXY()}
            U3dApp — 월드 크기·지형 높이; 함수: {geographicToVector3(), getHeightAtGeographicPoint()}
            THREE — 격자 좌표; 생성자: {new Vector3()}
        동작:
            영역 extent의 두 꼭짓점을 월드로 바꾸고 절댓값 너비·높이를 interval로 나눈 내림값을 열·행 수로 사용한다.
            원본 extent의 축별 차이를 열·행 수로 나누어 좌표 간격을 구한다. interval과 행·열 수의 별도 유효성 검사는 없다.
            행·열의 양 끝을 포함해 순회하고 containsXY인 좌표만 위경도 벡터로 만든다.
            지형 조회 반환값을 z에 대입하여 배열에 추가한다.

    #getAreaIntersectedPoint(points: Array<Vector3>) -> Array<object>
        의존:
            UAnaly — 소속 앱; 속성 읽기: {_app}
            defined — 첫 교차 존재 판정; 함수: {defined()}
            U3dApp — 검색 장면·위경도 변환; 함수: {getInstanceScenesFromModelAndTerrainLayers(), vector3ToGeoGraphic()}
            UDrawArg — 월드 좌표 변환; 함수: {getGeographicToWorld()}
            URaycaster — 공유 수직 검색; 생성자: {new URaycaster()}; 함수: {set(), intersectObjects()}
            UDEF — 검색 시작 높이; 상수: {MAX_HEIGHT}
            THREE — 광선 시작점·방향; 생성자: {new Vector3()}
        동작:
            각 점을 월드로 바꾸고 x·y와 MAX_HEIGHT에서 아래쪽으로 광선을 설정하여 장면을 검색한다.
            첫 교차가 있으면 그 point를 위경도로 바꿔 누적하고 나머지 점은 생략한다.
```

## 4. 공통 처리 기준과 제약

```spec
일조 시간 구간은 ULight의 반환값을 사용하고 표출에서는 amount를 합산한다. 분석 구간을 표출 과정에서 다시 계산하지 않는다.
drawOpt는 분석 호출에서 직접 기본값을 채우는 객체이며 type이 color인 경우에만 색상 패스를 사용한다.
모듈의 수직 검색기와 일부 법선 계산용 행렬·벡터는 공유한다. 기본 스타일 객체도 인스턴스에 복사하지 않고 참조한다.
클릭 후속 콜백과 사용자 큐브 스타일 콜백의 this는 현재 UAnalySun이다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
