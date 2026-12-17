# ULight 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

장면의 환경광·태양광을 관리하고 태양과 분석 지점 사이의 교차 검색으로 그림자 여부와 연속 일조 구간을 계산한다.

### 1.2 책임 범위

조명 생성·가시성·세기·그림자 갱신과 해제, 시각별 태양 위치, 분석 대상 선별 및 시간 구간별 일조량을 담당한다.

### 1.3 주요 동작 방식

분석 지점에서 일정 거리 떨어진 태양 위치를 구하고 그 위치에서 분석 지점을 향해 광선을 쏜다. 지정된 시간 간격으로 그림자 여부를 검사하여 연속 일조 구간의 시작·끝·분 단위 길이를 반환한다.

### 1.4 주요 사용처와 연계 대상

U3dApp의 조명·그림자 제어와 UAnalySun의 일조량 분석에서 사용한다. USunLight에 태양광 표현을, URaycaster에 교차 검색을 위임한다.

## 2. 요구사항과 품질 기준

```spec
태양 고도가 0 이하인 밤은 그늘로 처리한다. 낮에도 대상 표면의 교차를 확인하지 못하면 그늘로 처리한다.
연속 일조 구간의 amount는 해당 구간의 누적 밀리초를 60000으로 나눈 값이며 마지막 구간에도 같은 기준을 적용한다.
분석 간격·기존 5 단위 차폐 오프셋·대상 선별·최근접 검색 설정과 구간 반환 형식은 유지한다.
교차 목록을 요청하지 않은 기본 메시 검색은 차폐가 확정되면 남은 후보의 실제 교차 검사를 생략한다. 색상 표출 준비 요청에서는 후속 표면 선택에 필요한 후보 BVH 준비를 유지한다. 사용자 정의 교차와 재귀 검색은 기존 병합 경로를 사용한다.
```

## 3. 정규 자연어 수도코드

```spec
DEFAULT_ENV_INTENSITY: number = 1.1
    환경광의 기본 세기이며 모듈에서 export한다.

ULight 클래스 정의
    #visible: boolean = true
    isDisposed: boolean = false
    initialized: boolean = false
    _sunPosition: Vector3
    _envLight: AmbientLight | null = null
    _sunLight: USunLight | null = null
    _scene, _drawArg: object | null = null
    _shadow: boolean = false
    _sunAmountStep: number

    constructor(opt: object)
        의존:
            defined — 옵션·drawarg 존재 판정; 함수: {defined()}
            defaultValue — undefined인 옵션의 기본값 선택; 함수: {defaultValue()}
            THREE — 환경광 생성; 생성자: {new AmbientLight()}
            USunLight — 태양광 생성; 생성자: {new USunLight()}; 상수: {DEFAULT_MAX_SUN_INTENSITY}
            Object3D — 조명을 장면에 추가; 함수: {add()}
        동작:
            opt가 없으면 생성자에서 반환하고 drawarg가 없으면 안내 로그 뒤 반환한다.
            opt.drawarg와 그 _scene을 보관하고 visible을 opt.visible 또는 undefined 기본값 true로 설정한다.
            색상은 opt.colorhemi 또는 흰색, 환경광 세기는 opt.intensityEnv 또는 DEFAULT_ENV_INTENSITY로 환경광을 생성하여 장면에 추가한다.
            그림자 여부는 opt.shadow 또는 false, 태양광 세기는 opt.intensitySun 또는 DEFAULT_MAX_SUN_INTENSITY로 태양광을 생성하여 장면에 추가한다.
            분석 시각·지점·표현 배열을 초기화하고 _sunAmountStep을 1, initialized를 true로 설정한다.
            생성 중 예외가 발생하면 initialized를 false로 설정한다.

    get visible() -> boolean
        동작: #visible을 반환한다.

    set visible(visible: boolean) -> void
        의존:
            AmbientLight — 환경광 가시성 반영; 속성 쓰기: {visible}
            USunLight — 태양광 가시성 반영; 속성 쓰기: {visible}
        동작: #visible을 저장하고 생성되어 있는 두 조명의 visible에 전달한다.

    dispose() -> void
        의존:
            Object3D — 장면의 조명 제거; 함수: {remove()}
            USunLight — 태양광 해제; 함수: {dispose()}
            AmbientLight — 환경광 해제; 함수: {dispose()}
        동작:
            visible을 false로 설정한다.
            존재하는 태양광과 환경광을 장면에서 제거하고 각각 dispose를 호출한 뒤 참조를 null로 비운다.
            장면·drawArg 참조를 null로 비우고 initialized·_shadow를 false, isDisposed를 true로 설정한다.

    update(sunPosition: Vector3, sunDate: Date | undefined, drawArg: object) -> void
        의존:
            defined — 위치·drawArg·시각 존재 판정; 함수: {defined()}
            U3dApp — 일출·일몰과 카메라 제어기; 함수: {getTimeSunrise(), getTimeSunset()}; 속성 읽기: {_curControl}
            USunLight — 태양 위치와 그림자 갱신; 함수: {update(), updateShadow()}; 속성 쓰기: {visible}
        동작:
            해제되었거나 태양광이 없거나 초기화되지 않았으면 종료한다.
            sunPosition 또는 drawArg가 없으면 종료한다.
            이전 위치와의 일치 여부로 강제 갱신 여부를 정하고 새 위치를 보관한다.
            sunDate가 있고 그 시각이 일출 전 또는 일몰 후이면 태양광을 숨기고 종료한다.
            태양광을 보이게 하고 위치를 갱신한 뒤 카메라·제어기·강제 갱신 여부로 그림자를 갱신한다.

    setIntensityEnviLight(length: number = DEFAULT_ENV_INTENSITY) -> void
        동작: 환경광이 있으면 intensity를 length로 설정한다.

    setIntensitySuniLight(length: number = DEFAULT_MAX_SUN_INTENSITY) -> void
        동작: 태양광이 있으면 maxIntensity를 length로 설정한다.

    setShadow(enable: boolean) -> boolean
        의존:
            defined — 장면·drawArg 존재 판정; 함수: {defined()}
            USunLight — 그림자 사용 여부 반영; 함수: {setShadow()}
        동작:
            장면 또는 drawArg가 없으면 false를 반환한다.
            _shadow를 저장하고 태양광이 있으면 전달한 뒤 true를 반환한다.

    isShadowEnable() -> boolean
        동작: _shadow를 반환한다.

    isInitialized() -> boolean
        동작: initialized를 반환한다.

    computeSunPosition(date: Date | number, geo: GeoPosition, world: Vector3, dist: number = 5000) -> Vector3
        동작: 태양 위치·밤 여부 계산에서 위치 벡터만 반환한다.

    isShadowAtTime(date: Date | number, position: GeoPosition, intersects?: Array<Intersection>, targets?: Array<Object3D>, dist: number = 5000) -> boolean
        의존:
            U3dApp — 분석 지점의 월드 좌표; 함수: {geographicToVector3()}
            UDrawArg — 검색 장면 대체; 함수: {getInstanceScenesFromModelAndTerrainLayers()}
            URaycaster — 태양에서 분석 지점으로의 검색; 함수: {set(), _getPreparedMeshCandidates(), _intersectPreparedMeshObjects(), intersectObject(), intersectObjects()}; 속성 쓰기: {_useFaster}
            UMesh — 교차 누적 대상과 기본 교차 함수 판정; 함수: {raycast()}; 상수: {UMesh}
            THREE — 광선 방향과 기본 메시 판정; 생성자: {new Vector3()}; 함수: {Mesh.raycast(), Mesh.getVertexPosition()}; 상수: {Mesh}
        동작:
            초기화되지 않았거나 해제되었으면 오류 로그 뒤 false를 반환한다.
            position을 월드 좌표로 변환하고 Date 입력은 타임스탬프로 변환한다.
            시각·지점·dist로 태양 위치와 밤 여부를 구하고 밤이면 true를 반환한다.
            태양에서 분석 지점을 향하는 정규화한 광선을 설정한다.
            targets가 없거나 비어 있으면 모델·지형 장면을 재귀 검색하고 그 밖에는 전달한 대상만 검사한다.
            BVH 유무와 관계없이 원래 raycast 경로를 사용한다. BVH 활성화 시 같은 경로 내부에서 가속한다.
            광선의 기본 far는 Infinity로 유지한다. searchRadius로 대상 표면 교차를 자르지 않고 실제 차폐는 dist와 교차 거리 + 5를 비교한다.
            분석 지점을 중심으로 반경 dist의 사전 검색을 사용하고 선·점 객체를 제외한다.
            비재귀 검색에서는 현재 광선의 준비 후보를 요청하고 일괄 차폐 판정을 시도한다. intersects가 배열인지 교차 수집 요청으로 전달한다.
                준비 판정이 있으면 collectIntersections가 true인 경우에만 교차를 intersects에 추가하고 shadow를 반환한다.
                지원하지 않는 준비 요청은 null로 돌아와 다음 기존 검색을 사용한다.
            intersects가 배열이 아니고 비재귀 검색이며 모든 대상이 기본 정점 조회·기본 Mesh 또는 UMesh 교차 함수를 사용하는 메시이면 결과 수집을 생략한다.
                메시별 필터·정렬을 거친 첫 교차에서 dist >= distance + 5이면 true를 즉시 반환한다.
                끝까지 차폐가 없으면 표면 교차가 하나라도 확인된 경우 false, 하나도 없는 경우 true를 반환한다.
            그 밖에는 전체 대상의 교차를 기존 병합 경로로 구한다.
            intersects가 배열이면 UMesh 또는 THREE.Mesh의 교차를 누적한다.
            교차가 있고 dist가 최근접 교차 거리 + 5 이상이면 true를, 그 밖에는 false를 반환한다.
            교차가 없으면 true를 반환하여 해당 샘플을 그늘로 처리한다.

    getParam() -> void
        동작: 아무 상태도 변경하지 않고 반환값 없이 종료한다.

    analySunAmount(start: Date, end: Date, position: GeoPosition, step: number | undefined, dist: number = 5000, intersects?: Array<Intersection>, rtargets?: Array<Object3D>, prepareTargetsOnly: boolean = false) -> Array<object> | false
        인터페이스: prepareTargetsOnly는 색상 표출을 위해 후보 BVH의 준비를 유지하면서 사용하지 않는 시간별 교차 누적을 생략하는 내부 요청이다. 종일 그늘일 때 수직 교차 보충은 기존대로 수행한다.
        의존:
            defined — step 제공 여부 판정; 함수: {defined()}
            UDEF — 검색 방식 판정; 상수: {BOUNDING_METHOD, BOUNDING_TYPE.BOX, BOUNDING_TYPE.TREE}
            U3dApp — 기존 BVH 검색 활성화·월드 좌표 변환; 함수: {setBoundingTree(), geographicToVector3()}
            URaycaster — 동기 준비 검색과 종일 그늘인 지점의 수직 검색; 함수: {_beginPreparedObjectSearch(), _endPreparedObjectSearch(), set(), intersectObjects()}; 속성 읽기: {firstHitOnly}
            UDrawArg — 검색 대상이 없을 때 장면 대체; 함수: {getInstanceScenesFromModelAndTerrainLayers()}
            THREE — 종일 그늘인 지점의 수직 광선; 생성자: {new Vector3()}
        동작:
            초기화되지 않았거나 해제되었으면 오류 로그 뒤 false를 반환한다.
            start·end가 Date가 아니거나 시작이 끝 이상이면 빈 배열을 반환한다.
            step이 null 또는 undefined이면 1을 사용하고 그 밖에는 Number로 변환한다. NaN 또는 0 이하면 빈 배열을 반환한다.
            _sunAmountStep에 분 간격을 저장하고 밀리초 간격으로 변환한다.
            BOX 모드이면 기존 BVH 검색을 활성화한다.
            거리 기반으로 대상 메시를 선별하고 rtargets가 배열이면 비운 뒤 선별한 메시를 추가한다.
            TREE 모드이고 isShadowAtTime이 모듈 초기화 때 보관한 기본 함수이며 공유 검색기의 firstHitOnly가 truthy인 경우만 준비 검색을 허용한다.
            지점의 월드 좌표를 구하고 허용 여부·좌표 존재에 따라 선별 대상 또는 빈 배열로 준비를 시작한다. recursive와 indexAll은 false로, prepareTargetsOnly는 전달받은 값으로 설정한다.
            시작부터 끝 미만까지 지정한 간격으로 그림자 여부를 검사한다.
            일조인 샘플은 연속 구간 시작을 기록하고 min(현재 시각 + 간격, end)까지의 밀리초를 누적한다.
            그늘인 샘플에서 진행 중인 일조 구간이 있으면 그 시각을 끝으로 하여 누적 밀리초 / 60000을 amount에 기록하고 누적 상태를 비운다.
            반복 중 오류 여부와 관계없이 finally에서 준비 전 검색 상태를 복구한다. 판정 오류는 호출자에게 전파한다.
            반복 후 남은 일조 구간은 end를 끝으로 하여 실제 누적 밀리초 / 60000을 amount에 기록한다.
            모든 샘플이 그늘이고 intersects가 배열이면 지점보다 z가 10 큰 위치에서 아래로 표면을 검색하여 메시 교차를 누적한다.
            연속 일조 구간별 start·end·분 단위 amount 배열을 반환한다.

getIntersectTargetUseTree(position: GeoPosition, dist: number) -> Array<Object3D>
    의존:
        U3dApp — 지점의 월드 좌표; 함수: {geographicToVector3()}
        UDrawArg — 모델·지형 장면; 함수: {getInstanceScenesFromModelAndTerrainLayers()}
        Object3D — 장면 메시 순회; 함수: {traverse()}
        BufferGeometry — 경계 구 준비; 함수: {computeBoundingSphere()}
        Sphere — 변환된 메시 경계 구와 지점의 거리; 함수: {applyMatrix4(), distanceToPoint()}
    동작:
        모델·지형 장면을 순회하고 isMesh가 아닌 객체를 제외한다.
        isInstancedMesh 또는 isInstancedMesh2인 객체는 거리 검사 없이 포함한다.
        geometry가 없는 객체는 제외한다.
        boundingSphere가 없으면 computeBoundingSphere를 호출한 뒤 boundingSphere를 복사한다.
        경계 구를 matrixWorld로 변환하고 지점까지의 표면 거리가 dist 미만인 메시만 반환한다.

computeSunPosition(date: Date | number, geo: GeoPosition, world: Vector3, dist: number) -> object
    의존:
        USunCalcEx — 시각·위경도의 태양 방위·고도각; 함수: {getSunPosition()}
        UDEF — 90도의 라디안 변환; 함수: {radians()}
        THREE — 태양 방향과 위치; 생성자: {new Vector3(), new Ray()}; 함수: {normalize(), at()}
    동작:
        geo.y를 위도, geo.x를 경도로 사용해 태양의 방위각과 고도각을 구한다.
        방위각을 월드 방향에 맞게 바꾸고 고도각이 0 이하이면 밤으로 표시한다.
        삼각함수로 정규화한 태양 방향을 구하고 world에서 그 방향으로 dist 떨어진 위치를 만든다.
        sunPosition과 isNight를 반환한다.
```

## 4. 공통 처리 기준과 제약

```spec
일조 구간은 분석 간격의 시작 시각에서 판정한 그림자 여부를 그 샘플 구간 전체에 적용한다. 실제 천이 시각을 간격 안에서 보간하지 않는다.
교차 검색기는 모듈에서 공유하며 가시성 필터를 끄고 firstHitOnly를 true로 요청한다. 검색 결과를 받는 배열과 일조 구간 배열은 각 분석 호출에서 관리한다.
일조량 분석은 동기로 실행하며 UAnalySun이 결과의 표현을 담당한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
