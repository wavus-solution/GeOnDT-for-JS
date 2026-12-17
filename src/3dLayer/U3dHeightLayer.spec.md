# U3dHeightLayer 명세

## 1. 개요

### 1.1 목적과 의미

`U3dHeightLayer`는 타일 단위 고도 데이터를 지형 지오메트리로 변환하고 타일 메시에 적용하는 고도 레이어의 공통 기반 클래스다. 직접 고도 데이터를 가져올 수 없는 타일에는 부모 타일의 캐시와 지오메트리에서 분할한 데이터를 적용한다.

### 1.2 책임 범위

- 고도 레이어의 종류와 높이 타일 처리 종류를 초기화한다.
- 실제 타일별 공동 `UPlaneBufferGeometry`를 연결하고 정적 키 조회 호환성을 유지한다.
- 고도 버퍼를 좌표계 스케일과 레이어 우선순위에 따라 지형 정점에 반영한다.
- 부모 타일 기반 대체 고도 생성과 타일 작업 상태 전이를 처리한다.
- 캐시된 고도 데이터의 사용자 요청 재적용과 커스텀 지형 편집 영역 반영을 처리한다.
- 월드 경계의 교집합과 geometry의 영향 정점 인덱스를 계산한다.
- 레이어별 캐시 정리와 타일 종료 시 공동 지오메트리 반환을 분리하고 가시성 변경에 필요한 쿼드트리 재생성을 연결한다.
- 책임 경계: 원격 고도 데이터 요청, 압축 해제, 바이너리 형식 변환과 URL 생성은 하위 클래스가 담당한다.

### 1.3 주요 동작 방식

하위 클래스가 준비한 고도 배열을 받으면 실제 타일 객체의 공동 평면 지오메트리를 조회하거나 생성한다. 각 표본에 데이터 스케일·오프셋과 EPSG:3857 위치 보정값을 적용해 정점 Z를 계산하고, 같은 타일에 여러 고도 레이어가 적용되면 NoData 여부와 `renderOrder`를 기준으로 값을 병합한다. 이후 원본 높이의 공간 경계를 기록하고 커스텀 지형 편집 영역이 있으면 표면 높이와 경계를 재집계한다. 품질 설정에 따른 노멀 계산을 수행하고 갱신한 attribute에 GPU 재업로드를 표시한 뒤 지오메트리를 타일 메시에 연결한다.

### 1.4 주요 사용처와 연계 대상

- `U3dHeightXYZLayer`가 이 클래스를 상속한다. 실제 타일 다운로드 전에 `createHeight()`로 공통 조건을 검사하고, 번 레벨·최대 레벨 초과·다운로드 실패 시 `createParentHeight()`를 사용한다.
- `U3dLayer.setApp()`은 높이 타일 처리 종류에 `createHeight()`를 타일 프로세스 콜백으로 등록한다.
- `U3dApp`은 커스텀 지형 편집 범위의 타일에 `updateHeightByUser()`를 호출하고, 고도 레이어 제거 시 쿼드트리를 재구성한다.
- `UHeightUtil`은 부모 고도 데이터 분할과 커스텀 지형 편집을 수행한다.
- `UPlaneBufferGeometry`는 타일별 지형 정점, 노멀, 바운딩 볼륨과 커스텀 편집 영역을 보유한다.

## 2. 요구사항과 품질 기준

### 2.1 편집 기준 표면 통합

```spec
앱의 `UTerrainEditor`가 생성되면 CustomLand 중복 적용을 생략한다. `_applyTerrainSurface(tile,indices,samples,records)`는 `UTerrainEditor`가 계산한 물리 높이를 정점의 월드 Y에서 환산하여 기존 geometry에 기록한다. UV·인덱스·속성 참조를 유지하고 선택 표시·custom box·높이 경계·법선·GPU 갱신·화면 높이 캐시를 갱신한다. 삭제한 편집의 정점은 준비된 원본 높이 또는 NoData로 복원한다. 부모 고도 경로도 원본 기록 callback을 앱에 전달해 편집 준비 이후 완료한다. 기존 geometry는 준비가 끝난 동기 구간에서 원본과 편집을 함께 기록하고, 새 미연결 geometry는 정점 배치 확보를 위해 원본을 먼저 기록한다. 관련 명세: `union3d/app/U3dApp.spec.md`, `union3d/core/height/UTerrainEditor.spec.md`.

동일 높이·선택의 재사용 기준: `_applyTerrainSurface()`는 실제 속성 배열에 기록될 정밀도로 기존 Z와 선택 마스크를 비교한다. 같은 값이면 position의 갱신 번호와 높이 경계 계산을 유지하며, 법선 서비스는 부모 입력·품질 변경 판정을 위해 호출하되 자체 stamp 재사용을 따른다. 높이·선택·법선이 바뀌었거나 표시 메시가 공유 속성을 쓰지 않을 때만 후속 changeHeight가 필요하다는 true를 반환한다. 원본 updateHeight는 화면 높이 조회 캐시를 무효화한다.

적용 순서가 가장 뒤인 동적 사각형 편집은 표시 타일에서 새 사각형의 정점에 목표 물리 높이를 즉시 기록한다. 기존 편집의 custom box와 선택 표시를 유지하고 이 획의 타일 내부 범위만 확장한다. 기준 표면의 비동기 복원과 경계 보정은 앱이 관리한다.
```

## 3. 정규 자연어 수도코드

```spec

U3dHeightEditAppliedState 타입 정의
    tile: U3dQuadTile
        반영을 마친 타일
    revision: object
        반영한 편집 등록 상태 식별자
    samples: ArrayLike<number>
        원본 표본 참조
    header: U3dHeightTileHeader | undefined
        원본 헤더 참조
    position: THREE.BufferAttribute
        반영한 정점 속성 참조
    positions: ArrayLike<number>
        반영한 정점 배열 참조
    positionVersion: number
        반영 완료 시 정점 변경 번호
    skirt: boolean | undefined
        반영한 스커트 설정
    width, height: number | undefined
        반영한 원본 표본 크기
    dataScale, dataOffset, defaultHeight: number | undefined
        반영한 레이어의 기본 표본 변환·스커트 고도 설정
    scaleX, scaleY, offsetX, offsetY: number
        반영한 타일 XY 축척과 격자 XY 오프셋
    headerScale, headerOffset, headerNoData: number | undefined
        반영한 헤더의 표본 변환·자료 없음 설정

FULL_EDIT_REVISIONS: WeakMap<UPlaneBufferGeometry, {manager: UHeightEditOrderManager, revision: object}> = 새 WeakMap
    전체 편집 적용에서 모든 검색 결과가 순서 관리자에 등록된 경우에만 해당 관리자·상태를 기록한다. 격자는 약한 키이며 미등록 편집이 섞이면 증분 추가의 출발점으로 인정하지 않는다.

terrainByTile: WeakMap<U3dQuadTile, UPlaneBufferGeometry> = 빈 WeakMap
    실제 타일 객체별 공동 격자를 보관하며 개별 레이어 해제에 영향받지 않는다.

ownedTerrains: WeakSet<UPlaneBufferGeometry> = 빈 WeakSet
    이미 타일에 귀속된 격자의 중복 소유권 등록과 정적 키를 통한 다른 타일의 차용을 막는다.

U3dHeightLayer extends U3dLayer 클래스 정의
    #editAppliedStates: WeakMap<UPlaneBufferGeometry, U3dHeightEditAppliedState> = 새 WeakMap
        레이어가 소유하는 격자별 마지막 반영 상태. 타일 처분 시 제거하고 레이어 처분 시 전체 저장소를 교체한다.
    의존:
        U3dLayer — 공통 레이어 상태와 타일 처리 생명주기 제공; 상속: {U3dLayer}

    _burnLevels: Array<number>
        하위 클래스가 부모 고도 대체 여부를 판단할 때 사용하는 번 레벨 목록

    _dataScale: number = 1.0
        원본 고도 표본에 곱하는 값

    _dataOffset: number = 0.0
        스케일 적용 후 고도 표본에 더하는 값

    _majorVersion, _minorVersion: number = 1, 0
        고도 자료 형식의 주·부 버전이며 생성자가 기록한다.

    _width, _height: number | undefined
        입력 고도 배열의 가로·세로 표본 수

    _skirt: boolean | undefined
        타일 가장자리 스커트 정점 사용 여부

    _segVertex: number | undefined
        지형 평면 생성에 사용하는 정점 분할 기준값

    _defaultHeight: number | undefined
        스커트 가장자리에 적용하는 기본 고도

    _heightScale: number = 1.0
        타일 메시 Z축에 적용하는 지형 높이 배율

    _headerCache: UCache | undefined = 새 UCache
        타일 키별 고도 타일 헤더(scale, offset, noData, 격자 크기)를 보관하는 캐시

    static g_taskProcessor: UPlaneBufferGeometry | undefined = undefined
        초기값이 undefined인 정적 지형 지오메트리 참조 슬롯이며 현재 고도 레이어 구현에서는 읽거나 사용하지 않는다.

    static terrains: Map<string, UPlaneBufferGeometry> = 빈 Map
        원래 타일 키로 최근 등록한 공동 격자를 조회하는 호환 저장소이다. 실제 타일별 소유권은 terrainByTile이 관리한다.
    constructor(opt: U3dHeightLayerCO = {})
        역할: 고도 레이어의 공통 식별자와 부모 고도 대체 설정을 초기화한다.

        인터페이스:
            opt.burnlevels: 부모 타일 고도를 대신 사용할 레벨 목록이며 생략하면 빈 배열을 사용한다.

        의존:
            U3dLayer — 상위 레이어 상태 초기화; 함수: {constructor()}
            UDEF — 고도 레이어와 높이 타일 처리 식별자 제공; 상수: {LAYER_TYPE.HEIGHT, PROCESS.TYPE.HEIGHT}
            UCache — 고도 타일 헤더 캐시 생성; 생성자: {new UCache()}

        동작:
            상위 레이어 생성자에 opt를 전달한다.
            레이어 종류와 타일 처리 종류를 HEIGHT로 설정한다.
            _burnLevels에 opt.burnlevels 또는 빈 배열을 저장한다.
            _useMaxLevel을 false로 설정한다.
            형식 버전 1.0, 데이터 스케일 1.0, 오프셋 0.0, 높이 배율 1.0을 기록하고 빈 헤더 캐시를 만든다.

    공유 지형 저장소 책임 그룹
        역할: 타일 키별 지오메트리 조회·등록·참조 제거의 기존 정적 인터페이스를 유지한다. 실제 수명은 타일이 관리한다.

        static getTerrains(key: string) -> UPlaneBufferGeometry | undefined
            인터페이스: 반환: key에 등록된 공유 지형 지오메트리이며 없으면 undefined
            동작: terrains에서 key의 값을 조회하여 반환한다.

        static setTerrains(key: string, value: UPlaneBufferGeometry) -> void
            인터페이스:
                key: 등록할 타일 키
                value: 공유할 지형 지오메트리
            동작: terrains에 key와 value를 저장한다.

        static deleteTerrains(key: string) -> void
            인터페이스: key: 제거할 타일 키
            동작: terrains에서 key를 삭제한다.

        static hasTerrains(key: string) -> boolean
            인터페이스: 반환: key에 지형 지오메트리가 등록되어 있는지 여부
            동작: terrains의 key 보유 여부를 반환한다.

    static _getTerrainForTile(tile: U3dQuadTile) -> UPlaneBufferGeometry | undefined
        역할: 실제 타일의 공동 격자를 조회하고 소유자 없는 기존 정적 등록을 타일에 귀속한다.
        의존:
            U3dQuadTile — 원래 키와 종료 여부 제공; 함수: {getKey()}; 속성 읽기: {_disposed}
        동작:
            terrainByTile의 등록이 있으면 반환한다. 등록이 없고 타일이 해제 중이면 undefined를 반환한다.
            정적 키의 격자가 없거나 이미 다른 타일에 귀속되었으면 undefined를 반환한다.
            소유자 없는 기존 등록을 현재 타일에 귀속하고 반환한다.

    static _setTerrainForTile(tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> void
        역할: 공동 격자의 수명을 실제 타일에 귀속하고 최종 자원 반환을 예약한다.
        계약:
            같은 타일의 같은 격자를 다시 등록하면 아무 작업도 하지 않는다.
            해제 중인 타일·다른 기존 격자·이미 귀속된 격자는 Error를 던진다.
            레이어·메시 정리를 마친 타일 종료 콜백에서 타일별 등록을 먼저 제거한다. 정적 키가 여전히 같은 격자를 가리킬 때만 제거하고 geometry.dispose()를 한 번 요청한다. 다른 타일의 같은 키 등록은 보존한다.
        의존:
            U3dQuadTile — 키와 종료 여부 제공·최종 반환 예약; 함수: {getKey(), _addDisposeCallback()}; 속성 읽기: {_disposed}
            UPlaneBufferGeometry — 타일이 소유한 공동 격자 반환; 함수: {dispose()}
        동작:
            타일의 기존 등록과 중복 소유권을 검사하고 타일 종료 콜백을 등록한다.
            종료 콜백은 타일 등록과 FULL_EDIT_REVISIONS 기록을 지우고 정적 키의 값이 같은 경우에만 그 키를 제거한 뒤 격자를 반환한다.
            terrainByTile과 ownedTerrains에 귀속을 기록하고 정적 조회 저장소에도 등록한다.

    getHeightScale() -> number
        역할: 현재 지형 높이 배율 설정을 조회한다.
        인터페이스: 반환: _heightScale에 저장된 값
        동작: _heightScale을 반환한다.

    setHeightScale(scale: number | null | undefined = 1.0) -> void
        역할: 지형 높이 배율 설정과 현재 캐시 타일 메시의 Z축 배율을 변경하고 지도 컨트롤러의 충돌 높이를 다시 계산한다.

        인터페이스:
            scale: 지형 높이에 적용할 배율이며 생략하거나 undefined 또는 null이면 1.0을 사용한다.

        처리 기준:
            scale이 문자열이면 현재 배율과 타일 메시를 변경하지 않고 TypeError를 발생시킨다.
            _heightScale에는 기본값 처리한 scale과 0.1 중 큰 값을 저장한다.
            현재 타일 메시에는 _heightScale에 저장한 보정 배율을 적용한다.
            캐시 키, 타일 또는 메시를 찾지 못한 항목은 변경하지 않는다.

        의존:
            U3dLayer — 캐시 키와 draw argument 사용; 함수: {getCacheKeys()}; 속성 읽기: {_drawArg}
            UDrawArg — 캐시 키에 해당하는 현재 타일 조회; 함수: {getTile()}
            U3dQuadTile — 표시 배율과 공간 경계 반영; 함수: {_setHeightScale()}
            U3dApp — 지도 컨트롤러 조회; 함수: {getMapControl()}
            UMapControlBase — 현재 카메라 위치의 충돌 높이 재계산; 함수: {_refreshCollisionHeight()}

        동작:
            _heightScale에 보정한 값을 저장한다.
            캐시 키를 순회해 조회 가능한 타일에 _heightScale의 적용을 요청한다. 실제 메시 배율의 비교·행렬·공간 경계 갱신은 타일에 맡긴다.
            모든 타일의 배율을 반영한 뒤 지도 컨트롤러가 제공되면 현재 카메라 위치의 충돌 높이 갱신을 한 번 요청한다.

    createParentHeight(tile: U3dQuadTile, opt: U3dHeightWorkOption) -> undefined
        역할: 부모 타일의 캐시 데이터와 지오메트리에서 자식 타일의 대체 고도를 생성한다.

        인터페이스:
            tile: 고도를 생성할 자식 타일
            opt.work: 작업 상태 메시지를 받을 객체
            opt.promise: 생성 완료 여부를 받을 선택적 deferred 객체

        처리 기준:
            tile 또는 _drawArg가 없으면 가능한 경우 false로 완료하고 종료한다.
            처분된 tile은 상태를 초기화하고 false로 완료한다.
            부모 타일 또는 부모 메시가 없으면 자식 타일 상태를 END로 기록하고 false로 완료한다.
            부모 고도 데이터 생성에 실패하면 자식 타일을 재시작 가능한 상태로 되돌리고 false로 완료한다.
            자식 지오메트리 반영에 실패하면 자식 데이터·헤더 캐시를 제거하고 재시작 가능한 상태로 되돌린다.
            부모가 로딩 중이면 TILE.LOAD 이벤트를 한 번 기다린다.
            이벤트 시점에 부모 고도가 로드되지 않았거나 자식이 처분되었으면 자식의 LOADING 상태를 해제하고 false로 완료한다.

        의존:
            defined — 선택 입력과 객체 존재 여부 판정; 함수: {defined()}
            U3dLayer — draw argument·고도 캐시 사용과 타일 작업 상태 변경; 함수: {setStateTile(), resetStateTile(), restartTile()}; 속성 읽기: {_drawArg, _cache, _app, _disposed}
            U3dQuadTile(tile) — 자식 타일 상태·부모·키 조회; 함수: {isDisposed(), getParent(), getKey()}; 속성 읽기: {_quadname}
            U3dQuadTile(tileParent) — 부모 메시·키·작업 단계 조회와 로드 이벤트 등록; 함수: {getMesh(), getKey(), getWorkStep(), once()}
            U3dQuadTile(parent) — 이벤트로 전달된 부모의 고도 로드 상태 조회; 함수: {isHeightLoaded()}
            UCache — 부모 데이터·헤더 조회, 자식 데이터·헤더 확정과 실패 항목 제거; 함수: {get(), add(), has(), remove()}
            UHeightUtil — 부모 고도의 자식 사분면 데이터 생성; 정적 함수: {createHeightData()}
            U3dApp — 최신 편집 준비와 앱 수명 확인; 함수: {_prepareTerrainTile(), isDisposed()}
            U3dEvent — 부모 타일 로드 이벤트 이름 제공; 상수: {TILE.LOAD}
            UDEF — 타일 상태와 부모 작업 단계 식별; 상수: {TILE_STATE.{_loading, _end}, PROCESS.WORK_STATE.LOADING}
            U3dHeightWorkOption.work(work) — 작업 상태 전달; 콜백: {setMsg()}
            U3dHeightWorkOption.promise(promise) — 비동기 결과 전달; 콜백: {resolve()}

        동작:
            선행조건을 검사하고 실패 사유에 맞게 타일 상태, 메시지와 promise를 처리한다.
            실제 부모 타일의 공동 지오메트리 존재 여부를 확인한다.
            부모 지오메트리가 있으면 생성 절차를 즉시 실행하여 부모 고도 캐시, 부모 지오메트리와 사분면 이름으로 자식 데이터를 생성한다.
            비동기 생성 절차에서 자식 데이터와 부모 헤더를 기록할 callback을 앱의 편집 준비에 전달하고 완료를 기다린다. 앱이 없으면 원본을 즉시 기록한다. 준비가 끝난 뒤 자식·레이어·앱이 처분되지 않았을 때만 지오메트리를 타일에 연결한다.
            지오메트리 반영이 성공한 경우에만 자식 데이터와 복사한 헤더를 활성 캐시에 저장한다.
            생성이 완료되면 자식 타일 상태를 END로 설정하고 promise를 true로 완료한다.
            부모가 로딩 중이면 TILE.LOAD 콜백에 같은 생성 절차를 위임한다.
                이벤트 시점에 생성 조건을 충족하지 못하면 자식 상태를 초기화하고 promise를 false로 완료한다.
            그 외의 부모 작업 상태는 실패 처리한다.

    override updateHeight(tile?: U3dQuadTile, ioBuf?: ArrayLike<number>, headerBuf?: U3dHeightTileHeader) -> boolean | undefined
        역할: 고도 표본 배열을 타일의 공유 지형 지오메트리 정점에 반영한다.

        인터페이스:
            tile: ioBuf가 있을 때 필요한 갱신 대상이며, ioBuf를 생략한 무동작 호출에서만 함께 생략할 수 있다.
            ioBuf: _width와 _height에 대응하는 고도 표본 배열
            headerBuf: 해당 ioBuf에 적용할 격자 크기·scale·offset·NoData 정보이며 null·undefined이면 같은 타일 키의 헤더 캐시를 사용한다.
            반환: 갱신하면 true이고 ioBuf가 없으면 undefined

        처리 기준:
            ioBuf가 없으면 아무 상태도 변경하지 않는다.
            ioBuf를 전달하면 유효한 tile과 격자 설정이 필요하다. tile이 없으면 무동작으로 처리하지 않고 속성 접근 중 오류가 발생한다.
            ioBuf 길이는 _width와 _height의 곱과 같아야 하며 다르면 지오메트리를 변경하기 전에 Error를 던진다.
            타일 헤더가 있으면 헤더의 width와 height가 레이어 격자 크기와 같아야 한다.
            _width와 _height는 양의 정수여야 하며, 타일 헤더의 width·height와 앱 분할값으로 생성할 지오메트리 격자는 표본 격자와 스커트 정점 수를 포함해 정확히 일치해야 한다. 위반하면 지오메트리를 변경하기 전에 Error를 던진다.
            해제된 타일이면 Error를 던진다. 앱과 기존 병합 대상 레이어는 공유 지오메트리를 만들거나 변경하기 전에 확인한다.
            고도는 `(표본 * scale + offset) * (1 / 실제 좌표 스케일)`로 계산하며, 타일 헤더가 있으면 헤더의 scale·offset·noData를, 없으면 레이어의 _dataScale·_dataOffset을 사용한다.
            원시 NoData와 비유한 계산 결과는 UDEF.TERRAIN_NO_DATA로 변환하며 실제 해발 0m는 유효한 높이로 유지한다.
            다른 레이어와 병합할 때 한 값만 UDEF.TERRAIN_NO_DATA이면 유효한 값을 사용하고, 그 외에는 renderOrder가 높은 레이어의 값을 사용한다.
            tile._layer가 가리키는 기존 레이어를 앱에서 찾지 못하면 `targetLayer is null!` Error를 던진다.
            최소·최대 높이는 undefined 여부로 초기화 상태를 판정하여 0을 유효한 높이로 유지한다.
            원본 고도의 바운딩을 먼저 기록한다. 편집 영역이 있으면 편집 후 스커트를 제외한 표면 정점으로 최소·최대 높이와 바운딩 박스·구를 다시 확정한다. 유효한 0과 기존 NoData 표식은 범위에 포함한다.
            갱신을 마치면 position attribute에, 노멀을 다시 계산한 경우 normal attribute에도 GPU 재업로드 표시(needsUpdate)를 남긴다. 같은 attribute 객체를 공유하는 타일 지오메트리와 지형 메시가 다음 렌더에서 함께 다시 올린다.

        의존:
            defined — 고도 표본 존재 여부 판정; 함수: {defined()}
            U3dLayer — 앱과 레이어 우선순위·이름 사용; 속성 읽기: {_app, _renderOrder, _name, _maxlevel, _drawArg}
            U3dQuadTile — 타일 키와 공간 정보 사용; 함수: {getKey()}; 속성 읽기: {_centerY, _LongitudeSpan, _LatitudeSpan, _minx, _maxy, _layer}; 속성 쓰기: {_layer}
            UMathEngine — EPSG:3857 위치의 실제 좌표 스케일 환산; 정적 함수: {getRealScaleAtGoogle()}
            UPlaneBufferGeometry — 공유 지형 생성, 높이 범위·바운딩 상태 반영, GPU 재업로드 표시; 생성자: {new UPlaneBufferGeometry()}; 속성 읽기: {boundingBox, boundingSphere}; 속성 쓰기: {_maxHeight, _minHeight, attributes.position.needsUpdate, attributes.normal.needsUpdate}
            U3dApp — 기존 고도 레이어와 개선 품질 조회; 함수: {getLayer(), getImproveValue()}
            UDEF — 노멀 재계산 품질 기준 제공; 상수: {IMPROVE_TEXTURE_LEVEL.low}
            TERRAIN_NORMAL_UPDATER — 품질·병합 정책에 따른 법선 준비 또는 지연; 함수: {_update()}
            UDrawArg — 타일별 화면 높이 조회 cache 제거; 함수: {_invalidateTerrainHeightCache()}
            THREE.Box3 — 지형 바운딩 구 갱신; 함수: {getBoundingSphere()}; 속성 쓰기: {min.z, max.z}

        동작:
            ioBuf가 없으면 undefined를 반환한다. 전달한 헤더가 null·undefined이면 타일 키의 헤더 캐시를 선택하고, 이 헤더로 입력 표본 수·격자를 검증한 뒤 앱과 기존 병합 대상 레이어를 확인한다.
            앱의 개선 품질을 타일 갱신당 한 번 조회하여 노멀 재계산 여부를 확정한다.
            스커트 여부에 따라 평면 분할 크기를 정하고 타일 중심 Y에서 좌표 스케일 역수를 계산한다.
            실제 타일의 공동 지오메트리를 조회하고, 없으면 타일 범위와 분할 설정으로 생성해 해당 타일 수명에 귀속한다.
            우선 적용된 레이어 이름을 tile._layer에 기록한다.
            최소·최대 높이를 지오메트리와 boundingBox에 기록하고 boundingSphere를 갱신한다.
            커스텀 지형 편집 영역을 반영한다.
            position 변경을 표시한다. 병합한 표면은 원본 방향을 제외하고, 그 외에는 실제 적용한 고도 배열과 복원 정보로 방향 조회기를 구한다.
            법선 서비스에 최대 레벨, 병합하지 않은 경우의 상속 허용, 품질별 재계산 여부, 방향 조회기와 투영 배율을 전달한다.
            법선 계산·상속·재사용과 normal의 GPU 갱신 표시는 법선 전담 객체가 관리한다.
            해당 타일의 화면 높이 조회 cache를 제거한다.
            갱신을 마치면 true를 반환한다.

    updateHeightByUser(_tile: U3dHeightUserTileInfoOption, skey?: string) -> boolean
        역할: 현재 쿼드트리 타일의 원본 고도를 다시 적용하거나 공통 편집 표면 갱신을 예약한다.

        인터페이스:
            _tile: 다시 적용할 타일의 인덱스와 범위 정보
            skey: 사용할 캐시 키이며 생략하면 _tile.x, _tile.y, _tile.level로 생성한다.
            반환: 원본을 동기로 다시 적용했으면 true, 자료가 없거나 편집 표면 갱신을 예약했으면 false

        처리 기준:
            _tile, 캐시 데이터 또는 현재 타일이 없으면 false를 반환한다.
            원본을 다시 적용할 때 기존 스커트 정보가 있으면 먼저 제거한다.
            메시 지오메트리를 dispose()하지 않으며, 재적용된 정점 자료는 updateHeight()가 남긴 needsUpdate 표시로 다시 올린다. 공유 지오메트리의 dispose()는 공유분 반납이므로 재업로드 강제 수단으로 쓸 수 없다.

        의존:
            defined — 입력·캐시·타일 존재 여부 판정; 함수: {defined()}
            U3dLayer — 고도 캐시와 draw argument 사용; 속성 읽기: {_cache, _drawArg, _app}
            UCache — 타일 캐시 키 생성과 고도 데이터 조회; 함수: {createKey(), get()}
            UDrawArg — 캐시 키에 해당하는 현재 타일 조회; 함수: {getTile()}
            U3dQuadTile — 갱신할 월드 XY와 스커트 정보; 속성 읽기: {_minx, _miny, _maxx, _maxy}; 함수: {getSkirtInfo(), clearSkirtInfo()}
            U3dApp — 실제 편집 사용 여부 확인과 표면 갱신 예약; 함수: {_hasTerrainEditor(), _refreshTerrainRegion()}
            UHeightEditOrderManager — 전체 반영 시작 상태 확인; 정적 함수: {forApp()}; 함수: {_getEditRevision()}

        동작:
            입력으로 캐시 키를 확정하고 캐시 데이터와 현재 타일을 조회한다.
            앱이 공통 편집 기록을 받은 적 있으면 타일의 월드 XY 범위로 표면 갱신을 예약하고 false를 반환한다.
            현재 타일의 스커트 정보를 제거한 뒤 캐시 고도를 지오메트리에 다시 반영한다.
            공유 지오메트리를 타일에 다시 연결한다.
            앱이 있으면 전체 반영 직전의 편집 등록 상태를 보관하고 완료 뒤 격자·원본과 함께 기록한다.
            재적용을 마치면 true를 반환한다.

    _tryApplyFlatEditAddition(info: U3dHeightUserTileInfoOption, customLand: CustomLand) -> boolean
        역할: 원본 복원과 과거 편집 검색 없이 최신 평탄 사각 편집 하나를 현재 타일에 덮어쓴다.
        인터페이스: 처리 완료이면 true, 사전 조건이 맞지 않으면 격자를 변경하지 않고 false이다.
        의존:
            U3dLayer — 앱·draw argument·원본 캐시; 속성 읽기: {_app, _drawArg, _cache, _name, _maxlevel}
            UCache — 원본·헤더 참조 확인; 함수: {createKey(), get()}
            UDrawArg — 현재 타일 조회; 함수: {getTile()}
            UHeightEditOrderManager — 직전 상태 이후 최신 편집 하나의 추가 확인; 정적 함수: {forApp()}; 함수: {_canAppendEdit(), _getEditRevision()}
            UPlaneBufferGeometry — 공유 격자·메타데이터·좌표·축척 확인; 함수: {getOffset(), setCustomBox(), getCustomBox(), markEditedVertex()}; 속성 읽기: {attributes.position}
            U3dQuadTile — 타일 생존·준비·소유 레이어·격자 확인; 함수: {isDisposed(), isHeightLoaded(), getMesh(), getScale(), getSkirtInfo(), clearSkirtInfo()}; 속성 읽기: {_layer}
            UHeightUtil — 신규 평탄 사각 편집 적용; 정적 함수: {_applyFlatEditAddition()}
            TERRAIN_NORMAL_UPDATER — 변경한 고도에 맞는 법선 처리; 함수: {_update()}
            U3dApp — 법선 재계산 품질 조회; 함수: {getImproveValue()}
            UDEF — 법선 재계산 기준; 상수: {IMPROVE_TEXTURE_LEVEL.low}
        동작:
            updateHeightByUser·updateHeight·changeHeight·updateGeometryWidthBoxList가 기본 함수가 아니면 false를 반환한다.
            앱·캐시·헤더 캐시·드로잉 인자가 없거나 타일이 없거나 처분됐거나 고도 미준비이거나 타일의 최종 고도 레이어가 현재 레이어와 다르면 false를 반환한다.
            고도 원본과 메시가 같은 정점·법선 속성, 인덱스, 편집 보호 배열과 범위 Map을 공유하지 않거나 마지막 반영 상태가 없으면 false를 반환한다.
            저장한 타일·정점 속성·배열·변경 번호·원본·헤더 참조·스커트·표본 크기·기본 배율·오프셋·기본 높이·타일 XY 축척·격자 XY 오프셋을 현재 값과 대조한다. 헤더 scale·offset은 엄격 비교, noData는 Object.is로 비교하며 헤더 크기는 저장한 표본 크기와 같아야 한다.
            위 상태가 다르거나 관리자에 직전 상태 이후 이 편집 하나만 최신 순서로 추가된 것이 아니면 false를 반환한다.
            격자의 편집 범위·조회·초기화·정점 보호·오프셋 함수가 기본 함수인지 확인하고 새 편집만 적용한다. 유틸리티가 미지원 조건을 반환하면 false이다.
            기존 편집 보호 표시와 범위 기록은 유지하고 스커트 정보를 비운다. 현재 고도 경계를 갱신하고 position.needsUpdate를 표시한다.
            현재 품질이 low보다 높을 때 법선 재계산을 요청하며 부모 법선 상속은 허용한다. 지오메트리를 타일에 다시 연결하고 새 반영 상태를 기록한 뒤 true를 반환한다.

    #rememberEditAppliedState(tile: U3dQuadTile, samples: ArrayLike<number>, header: U3dHeightTileHeader | undefined, revision: object, addition: boolean = false) -> void
        역할: 다음 신규 추가가 현재 결과에서 시작할 수 있는지 비교할 상태 한 벌을 격자별로 기록한다.
        의존:
            U3dLayer — 편집 상태의 소유 앱; 속성 읽기: {_app}
            UHeightEditOrderManager — 현재 편집 상태 확인; 정적 함수: {forApp()}; 함수: {_getEditRevision()}
            U3dQuadTile — 공유 격자와 타일 축척; 함수: {getScale()}
            UPlaneBufferGeometry — 정점 속성·배열·변경 번호와 격자 오프셋; 함수: {getOffset()}; 속성 읽기: {attributes.position}
        동작:
            실제 타일의 공동 격자가 없으면 종료한다.
            앱이 없거나 반영 도중 등록 상태가 바뀌었거나 타일 메시와 원본이 같은 속성·편집 자료를 공유하지 않으면 저장한 상태를 제거한다.
            전체 복원이면 FULL_EDIT_REVISIONS의 관리자·식별자가 요청 상태와 일치해야 한다. 미등록 편집이 섞인 결과나 빈 편집 결과는 출발점으로 보관하지 않는다.
            증분 완료이거나 위 전체 반영 조건을 만족하면 현재 입력·설정·정점 변경 번호를 새 상태 한 벌로 교체한다. 좌표 배열과 원본은 복사하지 않는다.

    #updateEditedHeightBounds(geometry: UPlaneBufferGeometry, min?: number, max?: number) -> void
        역할: 현재 편집 높이로 공간 경계를 갱신한다.
        동작:
            기록 중 검증한 최솟값·최댓값을 사용한다. 두 값 중 하나라도 없으면 position.count의 제곱근을 격자 너비로 사용하여 스커트 외곽 한 줄을 제외한 표면 정점 Z의 범위를 구한다.
            집계 결과가 비유한 값이거나 boundingBox·boundingSphere가 없으면 종료한다.
            격자 최소·최대 높이와 boundingBox의 Z 범위를 갱신하고 그 박스에서 boundingSphere를 갱신한다.

    changeHeight(tile: U3dQuadTile) -> void
        역할: 실제 타일의 공동 지오메트리를 타일 메시에 연결하고 고도 로드 완료 상태로 표시한다.

        처리 기준:
            공유 지오메트리 또는 tile._mesh가 없으면 아무 작업도 하지 않는다.
            새로 연결하는 메시에는 현재 getHeightScale() 결과를 적용한다.

        의존:
            defined — 공유 지오메트리와 메시 존재 여부 판정; 함수: {defined()}
            TERRAIN_NORMAL_UPDATER — 준비 상태와 장착 후 고도 번호 연결; 함수: {_attach()}
            U3dQuadTile — 타일 키와 배율·지오메트리·로드 상태 변경; 함수: {getKey(), _setHeightScale(), changeGeometry(), setHeightLoaded()}; 속성 읽기: {_mesh}

        동작:
            실제 타일의 공동 지오메트리를 조회한다.
            지오메트리와 메시가 있으면 현재 높이 배율의 적용을 타일에 요청한다.
            공유 지오메트리를 타일에 연결하고 TERRAIN_NORMAL_UPDATER._attach로 준비 상태의 고도 번호를 연결한 뒤 고도 로드 완료로 표시한다.

    updateGeometryWidthBoxList(geometry: UPlaneBufferGeometry, tile: U3dQuadTile) -> void
        역할: 현재 타일과 교차하는 CustomLand 편집 객체를 지형 지오메트리에 반영한다.

        처리 기준:
            앱의 새 편집기가 있으면 기존 CustomLand 적용 대신 커스텀 박스와 정점 보호 표시를 초기화하고 종료한다. 새 표면은 비동기 준비 경로에서 따로 반영한다.
            높이 편집 박스 목록이 없거나 비어 있으면 기존 커스텀 박스를 지우고 종료한다.
            편집 목록이 있으면 기존 커스텀 박스를 모두 지운 뒤 현재 검색 결과로 다시 구성한다.
            앱, 인덱스 관리자와 반복 가능한 검색 결과가 준비된 상태를 전제로 한다.

        의존:
            U3dLayer — draw argument와 앱 사용; 속성 읽기: {_drawArg, _app}
            UDrawArg — 높이 편집 박스 목록 조회; 함수: {getEditHeightBoxList()}
            UPlaneBufferGeometry — 바운딩 박스와 커스텀 박스 관리; 함수: {getCustomBox(), clearCustomBox(), computeBoundingBox()}; 속성 읽기: {boundingBox}
            U3dApp — 새 편집기 여부와 공간 인덱스 관리자 조회; 함수: {_hasTerrainEditor(), getIndexManager()}
            UIndexManager — 타일 범위의 CustomLand 검색; 함수: {search()}
            UIndexItem — 검색된 CustomLand 객체 조회; 속성 읽기: {key}
            UHeightUtil — CustomLand 높이의 지오메트리 반영; 정적 함수: {_applyFlatEditList(), updateGeometryWidthBox()}
            UHeightEditOrderManager — 앱별 편집 순서·반영 식별자 확인; 정적 함수: {forApp()}; 함수: {order(), _getEditRevision(), getSequence()}
            U3dQuadTile — CustomLand 검색 범위 제공; 속성 읽기: {_minx, _miny, _maxx, _maxy}

        동작:
            FULL_EDIT_REVISIONS의 기존 기록을 제거한다. 앱의 편집기가 있으면 커스텀 박스를 비우고 종료한다.
            높이 편집 목록이 비어 있으면 남아 있는 커스텀 박스를 지우고 종료한다.
            필요한 경우 geometry의 boundingBox를 계산한다.
            인덱스 관리자에서 타일 범위와 교차하는 CustomLand 항목을 검색한다.
            기존 커스텀 박스를 지우고 앱별 관리자의 순번 오름차순으로 검색 결과를 정렬한다.
            geometry의 setCustomBox, getCustomBox, markEditedVertex가 기본 UPlaneBufferGeometry 함수이고 목록 최적화 함수가 있으면 _applyFlatEditList로 연속된 평탄 사각 편집의 중복 처리를 줄인다. 처리하지 못하면 각 CustomLand를 순번 오름차순으로 개별 반영한다. 겹친 정점의 최종 높이는 나중 편집을 따른다.
            검색 배열과 중복 항목은 보존한다. 미등록 객체는 등록 객체 뒤에서 기존 검색 순서를 유지한다.
            적용을 마쳤고 검색 결과가 비어 있지 않으며 모든 항목이 관리자에 등록되어 있고 적용 중 식별자가 바뀌지 않았으면 관리자·식별자를 다시 기록한다.

    _applyTerrainSurface(tile: U3dQuadTile, indices: Array<number>, samples: UHeightSurfaceSamples, records: Array<UTerrainEditRecord>, getRectangleCandidates?: function(region: UTerrainRectanglesRegion, bounds: UTerrainBounds): ReadonlyArray<UTerrainBounds>, localHeights?: Float32Array) -> boolean
        역할: 비동기 준비가 끝난 기준 표면을 기존 공유 격자의 선택 정점에 기록한다.
        인터페이스:
            indices: samples 입력 순서에 대응하는 geometry 정점 인덱스
            samples: 물리 높이·유효 여부·편집 영향 선택 표시
            records: 타일 주변의 공간 검색으로 좁힌 현재 편집 후보이며 custom box 파생 목록을 다시 만드는 기준
            localHeights: indices 순서로 미리 환산한 표시 격자의 Z 좌표
            반환: 높이·선택·법선 또는 공유 연결 상태가 바뀌어 최종 메시 재연결이 필요하면 true
        처리 기준:
            samples가 ready가 아니면 기록하지 않고 false를 반환한다.
        동작: 고도 표본과 타일 주변 후보, 준비된 Z 좌표로 공통 기록 경로를 실행하고 메시 재연결 필요 여부를 반환한다.

    _applyTerrainRectanglePreview(tile: U3dQuadTile, rectangles: ReadonlyArray<UTerrainBounds>, record: UTerrainEditRecord) -> boolean
        역할: 이번 입력의 평탄 사각형만 이미 표시된 고도 격자에 동기로 기록한다.
        인터페이스:
            rectangles: 현재 미리보기에 추가한 월드 사각형
            record: 현재 미리보기의 편집 ID, 영역 종류와 목표 높이
            반환: 대상 타일을 직접 처리했으면 true, 기준 표면 경로가 필요하면 false
        처리 기준:
            호출자는 적용 순서가 가장 뒤인 새 높이 지정 편집을 전달한다. 현재 레이어 소유의 로드된 공유 격자, 기본 표면 반영 구현과 유효한 setHeight 사각형 편집에서만 적용한다.
            위치가 세 좌표의 Float32 또는 Float64 속성이며 법선 속성과 정점 수가 일치하는 선택 마스크가 있어야 한다. 격자는 행·열이 같은 정수 크기로 정점 수와 일치해야 한다. 스커트는 레이어 설정과 일치하고 안쪽 격자 크기가 2 이상이어야 한다.
        의존:
            U3dLayer — 상위 레이어 종료 여부 확인; 함수: {isDisposed()}; 속성 읽기: {_name}
            U3dQuadTile — 타일 수명·고도 연결·스케일·소유 레이어와 경계 확인; 함수: {isDisposed(), isHeightLoaded(), getScale()}; 속성 읽기: {_layer, _minx, _miny, _maxx, _maxy}
            UPlaneBufferGeometry — 격자 크기·위치 배열·선택 마스크·월드 오프셋 확인; 함수: {getSkirtIndex(), getOffset()}; 속성 읽기: {_uwidth, _uheight, attributes.position, attributes.normal, editedVertexMask}
        동작:
            지오메트리가 없거나 준비 상태·공유 상태·격자 계약·타일 경계가 맞지 않으면 변경 없이 false를 반환한다.
            이번 사각형들과 타일 경계의 교차 부분을 구한다. 교차 영역이 없으면 변경 없이 true를 반환한다.
            XY 배율이 유한하고 0이 아니며 XY 오프셋이 유한한지 확인한다. 유효하지 않으면 false를 반환한다. 추가 사각형에 들어오는 실제 정점을 비공개 연결 객체의 findTerrainVertices 별칭으로 찾고, 목표 높이와 교차 범위를 공통 기록 경로에 전달한다.
            공통 기록 경로가 메시 재연결을 요청하면 타일의 높이 연결을 갱신한다.
            선택된 정점이 없어도 교차 범위의 편집 자료를 반영하고 true를 반환한다.

    #writeTerrainSurface(tile: U3dQuadTile, indices: Array<number>, samples: UHeightSurfaceSamples | number, records: Array<UTerrainEditRecord>, getRectangleCandidates?: function(region: UTerrainRectanglesRegion, bounds: UTerrainBounds): ReadonlyArray<UTerrainBounds>, addedBounds?: UTerrainBounds, localHeights?: Float32Array) -> boolean
        역할: 기준 표면의 표본과 새 사각형의 일정한 물리 높이에 같은 격자 기록 경로를 제공한다.
        처리 기준:
            공유 geometry가 없거나 타일이 처분됐으면 기록하지 않고 false를 반환한다.
            UV·인덱스·attribute 참조를 유지하며 유효 높이는 정점 월드 Y의 실제 스케일로 렌더 Z에 환산한다.
            NoData 표본은 UDEF.TERRAIN_NO_DATA로 기록하여 삭제한 편집의 예전 높이를 남기지 않는다. edited는 값의 변경 여부가 아니라 편집 영향 선택 표시다. 일정한 물리 높이는 모든 대상 정점에서 유효한 편집 높이다.
            Float32 위치 배열은 환산 높이를 Math.fround로 먼저 맞추어 저장될 값과 비교한다. 같은 높이와 선택은 다시 기록하지 않는다.
            대상 위치 배열과 localHeights가 모두 Float32Array이고 localHeights의 길이가 indices와 같으면 준비된 Z를 사용한다. 그 밖에는 물리 높이부터 직접 환산한다. 편집 선택 표시는 두 경우 모두 원래 samples를 기준으로 기록한다.
        의존:
            U3dLayer — 적용 레벨·품질 및 화면 높이 갱신; 속성 읽기: {_maxlevel, _app, _drawArg}
            U3dQuadTile — 키·수명·축척·스커트 정보; 함수: {getKey(), isDisposed(), getScale(), clearSkirtInfo()}
            UPlaneBufferGeometry — 좌표·선택 배열·편집 범위·법선 변경 번호; 함수: {getOffset(), getCustomBox(), getSkirtIndex(), setCustomBox()}; 속성 읽기·쓰기: {attributes.position, editedVertexMask}; 속성 읽기: {attributes.normal.version, _uwidth, _uheight}
            UMathEngine — 물리 높이와 렌더 좌표 환산; 정적 함수: {getRealScaleAtGoogle()}
            TERRAIN_NORMAL_UPDATER — 법선 상태 갱신; 함수: {_update()}
            U3dApp — 법선 계산 품질 조회; 함수: {getImproveValue()}
            UDEF — NoData와 품질 경계; 상수: {TERRAIN_NO_DATA, IMPROVE_TEXTURE_LEVEL.low}
            UDrawArg — 타일별 화면 높이 조회 cache 제거; 함수: {_invalidateTerrainHeightCache()}
        동작:
            공유 geometry를 조회하고 표시 메시가 같은 지형 속성을 공유하는지 보관한다. 기존 증분 재사용 상태를 제거한다.
            유효 높이의 실제 월드 Y가 직전 환산과 같으면 미터 환산 배율을 재사용한다.
            지정한 정점의 높이와 editedVertexMask를 비교하여 달라진 값만 기록하고 높이·선택의 변경 여부를 따로 모은다. 이번에 기록하지 않는 정점의 보호 표시는 유지한다. 스커트가 있고 높이·선택이 바뀌면 스커트의 편집 경계를 동기화한다.
            위치 배열과 스커트 폭이 경계 집계 조건에 맞는 정사각형 격자에서 외곽 스커트를 제외한 모든 정점이 행 순서대로 한 번씩 기록 대상에 들어오면, 기록과 함께 배열의 실제 Z 범위를 집계한다.
            addedBounds가 없으면 custom box Map을 비우고 지역 records 중 현재 타일과 겹치는 범위로 갱신한다. 사각형 묶음은 조회 함수가 제공한 후보나 전체 목록에서 타일과 실제로 교차하는 부분의 외접 범위를 구한다.
            addedBounds가 있으면 기존 box 기록을 보존하고 새 타일 내부 범위와 현재 편집 ID의 기존 범위만 합친다. 범위는 스커트 포함 격자 인덱스로 바꾸고 타일 중심에서 환산한 높이와 편집 ID를 함께 등록한다. 타일 중심 월드 Y가 직전 환산 위치와 같으면 배율을 재사용한다.
            높이가 달라졌을 때만 편집 후 높이 경계를 갱신하고 position.needsUpdate를 표시한다. 전체 표면의 집계가 검증되면 기록 중 구한 범위를 전달한다. 그 외에는 기존 표면을 다시 읽는다.
            법선 갱신 전 normal의 변경 번호를 보관한다. custom box가 있거나 편집 선택 정점이 전혀 없으면 부모 상속을 허용한다. box 없이 선택 정점이 남아 있으면 부모 상속을 금지하여 간접 편집 영역의 법선을 보존한다.
            높이가 같아도 부모 법선·품질 변경 판정을 위해 법선 서비스를 호출한다. 현재 품질이 low보다 높으면 재계산을 요청하며 실제 재사용 여부는 법선 서비스의 stamp로 판정한다.
            높이·선택·normal 변경 번호가 바뀌었거나 표시 메시가 공유 속성을 쓰지 않았으면 재연결 필요로 판정하고 스커트 정보를 제거한다.
            높이가 달라졌거나 표시 메시가 공유 속성을 쓰지 않았으면 해당 타일의 화면 높이 조회 cache를 제거한다. 재연결 필요 여부를 반환하며 최종 메시 연결은 호출자가 수행한다.

    override disposeTile(tile: U3dQuadTile, opt?: Partial<{deletefunc: Function}>) -> void
        역할: 이 레이어의 활성 헤더와 상위 타일 캐시·상태·요청을 정리한다.
        처리 기준:
            공동 격자는 제거하거나 처분하지 않는다. 실제 타일의 종료 콜백이 모든 레이어·메시 정리 뒤 반환한다.
            헤더 제거가 실패해도 상위 타일 정리를 실행한다. 단일 실패는 원래 오류, 복수 실패는 원래 오류들의 errors 배열을 가진 Error로 전달한다.
        의존:
            U3dLayer — 상위 타일 캐시·상태·취소 작업 정리; 함수: {disposeTile()}
            U3dQuadTile — 활성 헤더 조회 키 제공; 속성 읽기: {_key}
            UCache — 활성 헤더 확인·제거; 함수: {has(), remove()}
        동작:
            타일별 격자가 있으면 이 레이어의 증분 반영 기록만 제거한다.
            같은 타일 키의 활성 헤더 제거와 상위 타일 정리를 각각 실행하여 예외를 수집한다.
            실패가 하나이면 원래 오류를 던지고 여러 개이면 원래 오류들의 errors 배열을 가진 Error를 던진다.

    override show(show: boolean, refresh: boolean = true) -> void
        역할: 고도 레이어 가시성 변경 전에 지형·영상 트리만 재시작한다.

        인터페이스:
            show: 적용할 가시성
            refresh: 상위 가시성 변경 후 앱 갱신 여부로 선언된 값

        처리 기준:
            _drawArg 또는 앱이 없으면 아무 작업도 하지 않는다.
            refresh를 상위 show()에 전달하여 가시성 변경에 따른 즉시 화면 갱신 요청을 제어한다. 쿼드트리 재시작은 refresh와 관계없이 수행한다.

        의존:
            defined — draw argument와 앱 존재 여부 판정; 함수: {defined()}
            U3dLayer — 현재 레이어 수신자로 상위 가시성 직접 호출; 함수: {prototype.show.call()}; 속성 읽기: {_drawArg}
            UDrawArg — 연결된 앱 조회; 속성 읽기: {_app}
            U3dApp — 지형·영상 트리 재시작; 함수: {restartTerrainQuadTree()}

        동작:
            앱의 지형·영상 트리만 재시작하고 모델 루트·프레임·진행 작업은 유지한다.
            show와 refresh를 전달하여 U3dLayer.show()를 호출한다.

    override getWorkingLevel2() -> number
        역할: 높이 타일 프로세스의 전체 진행 작업 수를 Level 2 작업 수로 제공한다.

        의존:
            defined — 타일 프로세스 존재 여부 판정; 함수: {defined()}
            U3dLayer — 현재 타일 프로세스 사용; 속성 읽기: {_tileProcess}
            TileProcess — 전체 진행 작업 수 조회; 함수: {getWorkingCount()}

        동작:
            _tileProcess가 있으면 getWorkingCount()를 반환하고, 없으면 0을 반환한다.

    override getWorkingLevel3() -> number
        역할: 높이 타일 프로세스의 전체 진행 작업 수를 Level 3 작업 수로 제공한다.
        동작: getWorkingLevel2() 결과를 반환한다.

    override createHeight(tile: U3dQuadTile, opt: U3dHeightWorkOption = {}) -> boolean | Promise<boolean>
        역할: 하위 클래스가 고도 생성 작업을 시작하기 전에 공통 선행조건을 검사한다.

        인터페이스:
            tile: 생성 가능 여부를 검사할 타일
            opt: 이 기반 검사에서 옵션 전체를 생략할 수 있다. 명시적으로 전달하는 U3dHeightWorkOption 객체의 work는 타입 계약상 필수이며, 내부 기본값은 빈 객체이며 이 검사는 work가 있을 때만 메시지를 전달한다.
            반환: 고도 생성 훅의 선언 계약은 boolean 또는 Promise<boolean>이다. 이 기반 구현은 동기 검사 결과만 반환하고 XYZ 재정의는 Promise<boolean>으로 완료를 전달한다.

        처리 기준:
            tile, tile._mesh 또는 tile._drawArg가 없으면 false를 반환한다.
            처분된 타일, 보이지 않는 레이어, 최소 레벨 미만 타일과 레이어 범위 밖 타일은 상태를 초기화하고 false를 반환한다.
            타일 상태가 LOADING 이상이면 기존 작업을 유지하고 false를 반환한다.
            opt.work가 있으면 식별 가능한 실패 사유를 setMsg()로 전달한다.

        의존:
            defined — 필수 상태와 객체 존재 여부 판정; 함수: {defined()}
            U3dLayer — 가시성·최소 레벨 사용과 타일 범위·상태 검사·초기화; 함수: {intersects(), getStateTile(), resetStateTile()}; 속성 읽기: {_visible, _minlevel}
            U3dQuadTile — 생성 선행조건과 공간 정보 제공; 속성 읽기: {_mesh, _drawArg, _disposed, _rlevel, _rectangle}
            UDEF — 중복 작업 판정 기준 제공; 상수: {TILE_STATE._loading}
            U3dHeightWorkOption.work(work) — 실패 사유 전달; 콜백: {setMsg()}

        동작:
            필수 타일 상태, 레이어 가시성, 최소 레벨과 공간 교차 여부를 순서대로 검사한다.
            실패 조건에 따라 메시지를 전달하고 필요한 경우 타일 상태를 초기화한다.
            현재 타일 상태가 LOADING 이상인지 검사한다.
            모든 조건을 통과하면 true를 반환하고 그 외에는 false를 반환한다.

    override dispose() -> Promise<boolean>
        역할: 상위 레이어 자원을 처분하고 고도 데이터 캐시 참조를 해제한다.

        처리 기준:
            정적 terrains 저장소는 이 메서드에서 직접 정리하지 않는다.

        의존:
            U3dLayer — 현재 레이어 수신자로 상위 처분 직접 호출; 함수: {prototype.dispose.call()}; 속성 쓰기: {_cache, _disposed}

        동작:
            증분 반영 상태 저장소를 새 WeakMap으로 교체한다.
            U3dLayer.dispose()를 호출한다.
            _cache를 undefined로 설정하고 _disposed를 true로 설정한다.
            상위 처분 Promise를 반환한다.

    _getSurfaceNormalSource(ioBuf: ArrayLike<number>, header: U3dHeightTileHeader | undefined) -> UTerrainNormalSource | undefined
        역할: 하위 레이어가 적용한 고도와 일치하는 원본 방향을 제공할 수 있도록 한다.
        동작: 기본 레이어는 원본 방향을 제공하지 않고 undefined를 반환한다.

    checkDEMBufValidation(frontBuf: number, backBuf: number, tile: U3dQuadTile, x: number, y: number) -> number
        역할: 두 고도 표본 차이가 기준을 넘으면 backBuf를 frontBuf로 대체하고 진단 정보를 남긴다.

        인터페이스:
            frontBuf: 대체에 사용할 앞 고도 값
            backBuf: 검사할 뒤 고도 값
            tile: 오류 위치를 계산할 타일
            x, y: 타일 내부 표본 인덱스
            반환: 유지하거나 대체한 고도 값

        처리 기준:
            디버그 위치 계산은 타일 너비를 64등분한 값을 사용한다.
            현재 updateHeight() 실행 경로에서는 이 메서드를 호출하지 않는다.

        의존:
            U3dLayer — 디버그 설정과 앱 사용; 속성 읽기: {_isDeBug, _app}
            U3dQuadTile — 문제 타일 키와 공간 범위 제공; 속성 읽기: {_key, _rectangle3d}
            UGeoRect — 디버그 위치 계산용 타일 범위 제공; 속성 읽기: {ptLeftBottom, nWidth}
            U3dPOI — 문제 위치 진단 객체 생성; 생성자: {new U3dPOI()}
            U3dApp — 진단 POI 등록; 함수: {addPOI()}
            Web API — 경고 출력; 함수: {console.warn()}

        동작:
            두 값의 절대 차이가 2500을 초과하면 같은 기준 2500을 경고에 출력한다.
            차이가 기준을 초과하고 디버그 모드이면 타일 범위와 x, y 및 backBuf 높이로 문제 위치를 계산해 타일 키 레이블의 U3dPOI를 앱에 추가한다.
            기준을 초과하면 frontBuf를, 그 외에는 backBuf를 반환한다.

hasSharedHeightGeometry(tile: U3dQuadTile, geometry: UPlaneBufferGeometry) -> boolean
    역할: 별도 지오메트리 객체를 쓰는 타일 메시가 고도 원본의 편집 결과를 공유하는지 확인한다.
    의존:
        U3dQuadTile — 표시 메시; 함수: {getMesh()}
        UPlaneBufferGeometry — 공유 속성·선택·범위 자료; 함수: {getCustomBox()}; 속성 읽기: {attributes.position, attributes.normal, index, editedVertexMask}
    동작: 메시가 있고 position·normal·index·editedVertexMask·customBox Map 참조가 원본과 모두 같으면 true를 반환하고 그 밖에는 false이다.

U3dHeightSampleState 타입 정의
    _name: string | undefined
        병합 여부 판정에 사용하는 현재 레이어 이름
    _dataScale, _dataOffset: number
        헤더가 없을 때의 표본 복원 설정
    _defaultHeight: number | undefined
        정점 처리 시점마다 조회하는 가장자리 기본 높이

U3dHeightSampleResult 타입 정의
    maxHeight, minHeight: number | undefined
        가장자리를 제외한 정점의 높이 범위이며 내부 정점이 없으면 undefined
    merged: boolean
        다른 레이어의 기존 높이와 병합한 경우 true

U3dHeightLayerCO_Content 타입 정의
    burnlevels?: Array<number>
        부모 타일 고도를 대신 사용할 번 레벨 목록이며 생략하면 빈 배열을 사용한다.

U3dHeightLayerCO extends U3dLayerCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        U3dHeightLayerCO_Content의 모든 필드
            기반 U3dLayerCO 옵션에 위 고도 레이어 옵션 필드를 합친 생성 옵션 타입이며 필드 의미는 U3dHeightLayerCO_Content 타입 정의에 기록한다.

U3dHeightWorkOption 타입 정의
    work: {setMsg: (msg: string) => void}
        작업 상태 메시지를 받는 객체
    promise?: {resolve: (value: boolean) => void}
        부모 고도 생성 결과를 받는 선택적 deferred 객체

U3dHeightUserTileInfoOption 타입 정의
    x, y, level: number
        캐시 키를 구성하는 타일 인덱스와 레벨
    minx, miny, maxx, maxy: number
        선언된 타일 범위이며 현재 updateHeightByUser() 구현은 직접 사용하지 않는다.

U3dHeightTileHeader 타입 정의
    major, minor: number
        고도 타일 자료 형식의 주·부 버전
    width, height: number
        고도 타일의 X·Y축 표본 수이며 updateHeight()가 레이어 격자 크기와 대조한다.
    sampleType: number
        고도 표본의 자료형 식별값
    scale, offset: number
        updateHeight()가 레이어 기본값보다 우선 적용하는 표본 스케일과 오프셋
    noData: number | undefined
        원시 자료의 NoData 표본값이며 없으면 undefined
    count: number
        고도 타일의 실제 값 개수

```

## 4. 공통 처리 기준과 제약

```spec
updateHeight()를 호출하기 전에 하위 클래스는 _width, _height, _segVertex, _skirt와 _defaultHeight를 유효한 값으로 준비해야 한다.
지형 갱신 경로는 _app, _drawArg, 레이어 캐시와 타일 메시가 설정된 상태를 전제로 한다.
고도 입력 배열은 _width와 _height의 곱에 해당하는 표본을 정확히 제공해야 하며, 타일 헤더와 앱 분할값으로 생성되는 지오메트리의 격자 크기도 이 값과 일치해야 한다.
지오메트리 내부 NoData는 Float32 정밀도로 정규화된 UDEF.TERRAIN_NO_DATA 예약값을 사용하며 실제 높이 0과 구분한다.
같은 실제 타일 객체를 처리하는 고도 레이어는 하나의 공동 UPlaneBufferGeometry를 사용한다. 다른 실제 타일은 키 문자열이 같아도 각자의 격자를 소유한다.
static terrains는 키별 최근 등록을 조회하는 호환 저장소이며 개별 레이어의 disposeTile()은 공동 격자를 반환하지 않는다. 실제 타일 종료에서 레이어·메시 정리 후 등록을 먼저 분리하고 한 번 반환한다.
createParentHeight()에서 실패 메시지를 기록하는 경로는 opt.work가 제공된 상태를 전제로 한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
