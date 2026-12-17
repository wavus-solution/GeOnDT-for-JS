# U3dLayer 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

영상·고도·모델·사용자 레이어가 각자의 장면과 타일을 같은 방식으로 관리하고, 앱에 준비 및 표시 상태를 알릴 수 있게 하는 기반 클래스다.

### 1.2 책임 범위

레이어의 표시 상태와 공간 범위, 타일별 작업·취소·캐시, 이벤트와 자원 해제를 관리한다. 하위 레이어는 데이터를 불러와 장면에 반영하고, 사용할 준비가 된 시점과 원본 요청의 실패를 알린다.

### 1.3 주요 동작 방식

생성자는 장면과 대기 중인 `ready`를 만든다. `setApp()`은 앱의 그리기 문맥과 타일 처리기를 연결한 뒤 해당 레이어의 `initialize()`를 호출한다.

공통 초기화 표시인 `initialized`, 회차별 성공·실패를 전달하는 `ready`, 작업이 잦아든 뒤 구독자에게 알리는 `LOADED`는 서로 다른 상태를 나타낸다. `LOAD_ERROR`는 하위 레이어가 원본 요청의 실패를 알릴 때 사용한다.

### 1.4 주요 사용처와 연계 대상

`U3dApp`이 레이어를 등록할 때 앱의 처리기와 연결한다. 영상·고도·모델 레이어는 타일 처리 함수를 제공하고, 원본을 보관하는 일반 모델 레이어는 숨길 때의 그룹 정리 방식을 재정의한다.

## 3. 정규 자연어 수도코드

```spec
U3dLayerCO 타입 정의
    기반 타입: U3dObjectCO & U3dLayerCO_Content
    공통 객체 옵션에 레이어의 표시·공간·작업 설정을 더한다.

U3dLayerCO_Content 부분 타입 명세
    이 명세에서 사용하는 필드:
        cache?: boolean
            undefined이면 true이며 타일 캐시 객체의 생성 여부를 정한다.
        classType?, type?, crs?, ext?: string
            클래스 이름·종류·좌표계·확장자다. 생략하면 각각 'U3dLayer', 'none', 'EPSG:3857', '.png'를 사용한다.
        tileName?, baseUrl?: string
            타일 처리 종류와 요청 기준 주소다. 기본 처리 종류는 UDEF.PROCESS.TYPE.IMAGE의 값인 'TEXTURE'이고 주소 기본값은 undefined다.
        visible?, animation?, isDeBug?, debugLog?: boolean
            초기 표시·등장 애니메이션·디버그·디버그 로그 설정이며 undefined이면 false다.
        minLevel?, maxLevel?: number
            기본값은 각각 0과 19다. intersects는 하한만, contain은 상한과 하한을 모두 검사한다.
        renderOrder?: number
            렌더 순서다. 생략하면 생성 시점의 순번을 사용한다.
        opacity?, opacityDist?: number
            초기 투명도와 애니메이션의 프레임별 변화량이다. 기본값은 각각 1과 0.02다.
        debugLogLimit?: number
            하위 레이어용 디버그 로그 한도다. 기본값은 500이며 생성자가 숫자로 변환하여 보정한다.
        rectangle?: UGeoRect
            월드 좌표 범위다. 중심·교차·포함 판정과 경계 상자 생성에 사용하는 객체를 직접 받는다.
        rectangle3d?: UGeoRect
            공개 선언에는 별도의 3D 범위가 있으나 기반 생성자는 이 옵션을 읽지 않는다. [확인 Q-001]
        extent?, geoExtent?: Array<number>
            네 숫자로 된 월드 좌표 또는 위경도 경계 배열이다. rectangle이 우선하며 extent, geoExtent 순서로 대체한다.
        groupLayer?: U3dGroupLayer
            부모 그룹 레이어 참조다.
        useShadowUpdate?: boolean
            null 또는 undefined이면 true로 저장하는 그림자 갱신 설정이다.

U3dLayerEMI 부분 타입 명세
    이 명세에서 사용하는 필드:
        CREATE, LOADED, LOAD_ERROR, UPDATE, BEFORE_DISPOSE, DISPOSE, SHOW, HIDE: string
            이벤트 등록에 사용하는 이름이다. U3dLayerEMD가 각 문자열과 통지 목적을 정의한다.

U3dLayerEMD: U3dLayerEMI
    레이어 공통 이벤트 이름을 보관한다.

U3dLayerEMD.CREATE: string = 'layer-create'
    공통 초기화에서 그룹을 장면에 연결하고 _initialized를 true로 설정한 뒤 통지한다.
U3dLayerEMD.LOADED: string = 'layer-loaded'
    공통 완료 검사에서는 작업 대기가 끝나고 현재 회차의 ready가 성공하면 통지한다.
U3dLayerEMD.LOAD_ERROR: string = 'layer-load-error'
    하위 레이어가 현재 원본 요청의 실패를 알릴 때 사용한다. 취소와 정상적인 빈 타일은 실패 통지 대상에서 제외한다.
    이벤트의 data.stage에는 실패한 처리 단계가, data.error에는 원본 오류가 담긴다. 영상 타일은 'tile', 모델 WFS 피처는 'features'를 사용한다.
    기반 클래스의 _rejectReady는 이 이벤트를 발행하지 않는다. 이벤트 발행 자체도 ready의 결과를 바꾸지 않는다.
U3dLayerEMD.UPDATE: string = 'layer-update'
    하위 레이어 갱신 이벤트 종류다.
U3dLayerEMD.BEFORE_DISPOSE: string = 'layer-before-dispose'
    해제 전 이벤트 종류다.
U3dLayerEMD.DISPOSE: string = 'layer-dispose'
    해제 이벤트 종류다.
U3dLayerEMD.SHOW: string = 'layer-show'
    표시 이벤트 종류다.
U3dLayerEMD.HIDE: string = 'layer-hide'
    숨김 이벤트 종류다.

U3dLayerTileCallback 함수 타입 정의
    (tile: U3dQuadTile, opt?: object) -> void
    인터페이스: 처리기가 등록된 레이어를 this로 하여 타일과 선택적 작업 정보를 전달한다. 추가 정보의 해석은 하위 레이어가 맡는다.

TileProcess 부분 타입 명세
    이 명세에서 사용하는 필드:
        _callback: Array<{scope: U3dLayer, fnc: U3dLayerTileCallback}>
            setApp이 레이어와 바인딩하지 않은 처리 함수의 쌍을 등록하는 배열이다.
        add: (tile: U3dQuadTile) -> void
            타일을 처리 대기열에 넣는다.
        getWorkingCount, getWorkingLevel2, getWorkingLevel3: () -> number
            실행 중인 작업 수와 단계별 집계값을 제공한다. 레이어의 완료 검사는 getWorkingLevel3의 결과를 사용한다.
        getWorkingInDistance?: (opt: Partial<{distance: number}>) -> number
            거리 조건을 적용한 작업 수를 조회한다. 이 함수가 없는 처리기도 연결할 수 있다.

U3dLayer extends U3dObject 클래스 정의
    의존: U3dObject — 이름·메타데이터와 이벤트 기반 제공; 상속: {U3dObject}

    getBoundingBox: function | undefined
        하위 레이어가 제공할 수 있는 경계 조회 함수다. 기반 클래스는 이를 직접 구현하지 않고 중심 조회와 디버그 표시에서 사용 여부를 판정한다.
    static EVENT: U3dLayerEMI = U3dLayerEMD
        U3dLayerEMD와 같은 객체다. 인스턴스에서 이벤트 이름을 찾을 때는 실제 생성 클래스의 EVENT를 읽는다.
    static OPT_KEYS: Array<string>
        의존: U3dObject — 상속한 옵션 이름; 속성 읽기: {OPT_KEYS}
        부모의 OPT_KEYS에 U3dLayerCO_Content의 키를 추가하여 재정의한 목록이다.
    _initialized: boolean = false
        공통 초기화 상태이며 대기 중인 레이어의 실패 통지 전에 false로 반영한다.
    _disposed: boolean = false
        기반 dispose에서 자원 정리 후 DISPOSE 통지 직전에 true로 바꾸는 표시다.
    _readyState: 'pending' | 'fulfilled' | 'rejected' = 'pending'
        현재 회차의 중복 성공·실패 통지를 막는다. 같은 Promise에는 여러 번 구독할 수 있다.
    _readyPromise: Promise<this>
        현재 초기화 회차의 네이티브 Promise다.
    _readyResolve: () -> void
        현재 레이어를 성공값으로 전달하는 Promise 완료 함수다.
    _readyReject: (reason: Error) -> void
        현재 회차의 Promise 실패 통지 함수다.
    _taskProcessors: Set<UTaskProcessor>
        이 레이어가 사용권을 획득한 워커 풀을 중복 없이 보관한다. 처음에는 비어 있다.
    _taskProcessorDisposing: boolean = false
        해제에 진입한 뒤 새 워커 작업의 시작을 차단한다.
    #visible: boolean = false
        표시 상태의 저장소다. _visible setter가 변경 이벤트를 통지한 뒤 값을 기록한다.
    _initLoading: boolean = true
        초기 로딩 여부다. show로 표시할 때 다음 LOADED가 발생할 때까지 true로 둔다. ready의 성공·실패와 별도로 관리한다.
    _workCheckGeneration: number = 0
        이전 타이머와 ready에 연결된 완료 통지를 무효화하는 세대 번호다.
    _workCheckId: number | null = null
        작업 완료를 재검사할 타이머의 식별자다. null이면 예약이 없다.
    _countloading: number = 0
        처리기 작업이 사라진 뒤 추가로 기다릴 검사 횟수다.
    _countloadingTile: number = 0
        하위 레이어가 직접 가감하는 로딩 타일 수다. 완료 검사 횟수와 독립적이다.
    _tileProcess: TileProcess | undefined
        앱이 제공하는 타일 처리기 참조다. 여러 레이어가 같은 처리기를 사용할 수 있다.
    _stateTiles: Record<string, number>
        타일 키별 진행 상태다. getStateTiles가 반환한 객체의 변경은 사전을 교체할 때까지 레이어에 반영된다.
    _cancelTiles: Record<string, any>
        타일 키별 취소 대상이다. 단일 값과 배열은 처리 순서와 완료 통지 방식이 다르다.
    _workBuffer, _editWorkBuffer: Record<string, any>
        일반 작업과 편집 작업의 별도 저장소다. 기반 refresh와 dispose는 일반 작업 버퍼만 교체한다.
    _cache: UCache | undefined
        캐시 사용 시 생성하는 레이어 전용 캐시다. 앱의 그리기 문맥이 보관하는 타일 캐시와 구분한다.
    _rectangle, _rectangle3d: UGeoRect | undefined
        일반 범위와 3D 범위다. 생성 시 두 필드는 같은 객체를 가리키며 이후 한 필드를 재할당해도 다른 필드가 자동으로 바뀌지 않는다.
    _oriOpacity: number | undefined
        resetOpacity가 복원할 값이다. 저장 여부를 판정할 때 0도 거짓으로 취급한다. [확인 Q-003]

    get ready() -> Promise<this>
        동작:
            현재 회차의 _readyPromise를 반환한다.
            레이어 본체에는 then을 설치하지 않는다.

    _resetReady() -> this
        동작:
            상태를 pending으로 설정하고 새 Promise와 이 회차 전용 성공·실패 통지 함수를 저장한다.
            이전 Promise의 구독을 옮기거나 대기 중인 이전 회차를 자동으로 종결하지 않는다.
            실제 로딩을 시작하거나 _initialized를 바꾸지 않고 현재 레이어를 반환한다.

    isReady() -> boolean
        동작: 현재 회차가 pending이면 false, 성공하거나 실패하여 종결됐으면 true를 반환한다.

    _resolveReady() -> this
        동작:
            이미 종결되었으면 현재 레이어를 반환한다.
            대기 중이면 상태를 fulfilled로 바꾸고 _readyResolve를 호출하여 자신을 성공값으로 전달한 뒤 현재 레이어를 반환한다.
            구독은 마이크로태스크에서 실행한다.

    _rejectReady(reason: unknown) -> this
        의존: Web API — Error에 속하지 않는 DOM 예외의 식별과 원본 정보 보존; 상수: {DOMException}; 속성 읽기: {name, message}
        동작:
            이미 종결되었으면 현재 레이어를 반환한다.
            대기 중이면 상태를 rejected로 바꾸고 _initialized를 false로 설정한다.
            Error이면 원래 객체를 그대로 실패값으로 사용한다.
            그 밖에는 문자열의 공백을 제거한 결과가 비어 있지 않으면 원문을, 아니면 클래스 이름과 초기화 실패 안내를 메시지로 쓴다.
            새 Error에 원래 값을 cause로 보관한다.
            Error가 아닌 DOMException이면 name과 비어 있지 않은 message도 보존한다.
            _readyReject로 실패값을 전달하고 현재 레이어를 반환한다. 구독은 마이크로태스크에서 실행한다.

    _useTaskProcessor(processor: UTaskProcessor) -> UTaskProcessor
        의존:
            U3dApp — 앱 해제 상태 확인; 함수: {isDisposed()}
            UTaskProcessor — 레이어별 풀 소유권 획득; 함수: {_retain()}
        동작:
            해제 진행·레이어 해제·앱 해제 시 Error를 던진다.
            처음 사용하는 풀에만 _retain을 호출하여 Set에 등록하고 같은 풀을 반환한다.

    _releaseTaskProcessors() -> void
        의존: UTaskProcessor — 레이어별 풀 소유권 반환; 함수: {_release()}
        동작:
            새 풀 사용을 차단하고 등록된 각 풀의 _release에 현재 레이어를 전달한다.
            순회를 마치면 Set을 비운다.
            개별 해제 예외를 잡지 않으므로 예외가 나면 남은 순회와 Set 정리가 중단된다.

    constructor(opt: U3dLayerCO = {})
        의존:
            normalizeOptionKeys — 실제 생성 클래스의 옵션 키 정규화; 함수: {normalizeOptionKeys()}
            U3dObject — 부모 초기화와 장면 이름; 생성자: {super()}; 속성 읽기: {_name}
            defaultValue — undefined 기본값 선택; 함수: {defaultValue()}
            defined — 범위 지정 여부; 함수: {defined()}
            Guid — 레이어 식별자 생성; 함수: {Guid()}
            UScene — 전용 장면 생성과 초기 표시 정보; 생성자: {new UScene()}; 속성 쓰기: {name, renderOrder}
            UGroup(group) — 수동 갱신 그룹 생성; 생성자: {new UGroup()}; 속성 쓰기: {group._renderOrder}; 함수: {setManualUpdate()}
            UCache — 선택적 타일 캐시 생성; 생성자: {new UCache()}
            UCheckTime — 갱신 주기 생성; 생성자: {new UCheckTime()}
            UDEF — 기본 타일 처리 종류와 렌더 순번; 상수: {PROCESS.TYPE.IMAGE}; 속성 읽기·쓰기: {g_countLayer}
        동작:
            new.target의 OPT_KEYS를 기준으로 입력 키의 대소문자를 정규화한다. 같은 옵션의 정식 이름과 다른 대소문자 표기가 함께 있으면 정규화한 별칭 값이 정식 이름의 값을 덮어쓴다.
            정규화한 옵션으로 부모를 초기화하고 장면 이름에 부모가 정한 _name을 복사한다.
            장면의 renderOrder에는 레이어의 _renderOrder를 정하기 전 값인 undefined를 대입한다. 이후 순번을 정할 때 장면에 다시 쓰지 않는다.
            카메라·프러스텀·트리·처리기·경계·조명·캐시 참조를 비우고 초기화·해제 상태를 false로, 상태·취소·작업·편집 버퍼를 빈 객체로 준비한다.
            새 식별자와 초기 로딩 true를 저장한다. cache가 undefined이면 true로 선택하며 참일 때만 UCache를 만든다. false이면 _cache는 undefined로 남는다. [확인 Q-002]
            종류와 클래스명을 저장한다. visible은 _visible setter에 전달하므로 초기 true도 SHOW를 통지한다.
            좌표계·확장자·타일 종류·레벨을 저장하고 _useMaxLevel을 true로 설정한다.
            renderOrder가 undefined이면 증가 전의 UDEF.g_countLayer를 사용한다. 값을 명시해도 순번은 한 번 증가한다.
            초기 투명도는 범위를 제한하지 않고 저장하며 1 미만이면 _transparent가 true다. 변화량·애니메이션·기준 주소를 저장한다.
            useShadowUpdate는 null이나 undefined이면 true로 대체한다.
            초기화 완료를 기다릴 새 Promise를 준비한다.
            부모 그룹을 저장하고 _idReloaded를 undefined로 둔다. 현재 _drawArg를 전달해 UGroup을 생성한다.
            그룹의 _renderOrder에 결정한 순서를 기록하고 수동 갱신으로 설정한다.
            opt.rectangle이 null도 undefined도 아니면 그 참조를 _rectangle에 저장한다.
            rectangle이 없고 extent가 있으면 범위를 변환해 _rectangle에 저장한다.
            두 값이 모두 없고 geoExtent가 있으면 위경도 범위를 변환해 저장한다.
            한 경로를 선택하면 변환 결과가 undefined여도 다음 후보를 시도하지 않는다.
            _rectangle3d에 _rectangle을 그대로 대입한다. opt.rectangle3d만 입력해도 두 범위는 undefined로 남는다. [확인 Q-001]
            로딩 타일 수와 카운터를 0으로 설정하고 갱신 주기 객체와 디버그 설정을 준비한다.
            debugLogLimit은 Number 변환 후 유한한 양수이면 내림하고 그 밖에는 500으로 저장한다. 0보다 크고 1보다 작은 값은 0으로 저장한다.

    get initialized() -> boolean
        동작: this._initialized를 반환한다.

    set initialized(value: boolean) -> void
        동작:
            _initialized에 value를 저장한다.
            ready의 상태는 바꾸지 않는다.

    get isDeBug() -> boolean
        동작: this._isDeBug를 반환한다.

    set isDeBug(value: boolean) -> void
        동작: _isDeBug에 value를 저장한다.

    isDebugLog() -> boolean
        동작: this._debug.log를 반환한다.

    getDebugLog() -> unknown
        동작: 현재 구현은 undefined를 반환한다.

    getDebugLogJson(space: number = 2) -> string | undefined
        동작: 현재 구현은 undefined를 반환한다.

    clearDebugLog() -> boolean
        동작: 현재 구현은 false를 반환한다.

    get _visible() -> boolean
        동작: this.#visible를 반환한다.

    set _visible(value: boolean) -> void
        의존: U3dObject — 가시 상태 이벤트 통지; 함수: {dispatch()}
        동작:
            거짓에서 참으로 바뀌면 실제 생성 클래스의 EVENT.SHOW를, 참에서 거짓으로 바뀌면 EVENT.HIDE를 통지한다.
            이벤트 처리 중에는 이전 표시 값을 읽는다. 통지를 마친 뒤 #visible에 새 값을 저장한다.
            그룹 정리나 작업 취소는 하지 않는다.

    getScene() -> UScene
        동작:
            레이어의 장면 객체 자체를 반환한다.
            dispose가 장면 참조를 제거한 뒤에는 사용할 수 없다.

    isUseShadowUpdate() -> boolean
        동작: this._useShadowUpdate를 반환한다.

    setUseShadowUpdate(use: boolean = true) -> void
        동작: _useShadowUpdate에 use를 저장한다.

    refresh() -> void
        의존:
            defined — 그리기 문맥 유무; 함수: {defined()}
            UDrawArg — 영상·모델 타일 캐시; 속성 읽기: {_cacheTiles, _cacheModelTiles}
            UCache — 캐시 항목·키 조회; 함수: {items(), keys()}
            UGroup — 그룹 연결 비우기; 함수: {clear()}
            work — 등록 작업의 실패 통지; 콜백: {reject()}
        동작:
            타일 상태를 비우고 등록 키마다 작업을 취소한 뒤 취소 사전을 교체한다.
            일반 작업 버퍼에서 reject가 참으로 평가되는 항목에 인수 없이 실패를 통지한 뒤 버퍼를 교체한다.
            _drawArg가 없으면 여기서 종료한다. 그룹과 로딩 타일 수는 그대로 남는다.
            그리기 문맥이 있으면 영상 타일과 모델 타일 캐시를 차례로 순회해 이 레이어의 타일 자원을 정리한다.
            이어서 _cache.keys()로 남은 레이어 캐시 키를 얻는다. 캐시가 없으면 이 호출에서 예외가 발생해 이후 정리는 실행되지 않는다. [확인 Q-002]
            남은 키별로 자원을 정리한다.
            그룹의 자식 연결을 비우고 로딩 타일 수를 0으로 설정한다.

    createWorkingEndEvent() -> void
        의존:
            U3dApp — 해제·지도 전환·영역 변경 상태; 함수: {isDisposed()}; 속성 읽기: {_quadTreeChanging, _mapRegionApplying}
            UEventDispatcher — 완료 이벤트 구독 존재 판정; 함수: {hasEventType()}
            U3dObject — 검사 이름; 속성 읽기: {_name}
        동작:
            해제·앱 해제·지도 전환·영역 변경·기존 예약 중이면 종료한다.
            LOADED 구독자가 있을 때만 #checkWorking을 초기 회차로 호출한다.

    _resetWorkingEndEvent() -> void
        의존: Web API — 예약한 완료 검사 취소; 함수: {clearTimeout()}
        동작: 세대를 올려 이전 예약을 무효화하고 타이머를 해제한 뒤 식별자를 null로, 대기 횟수를 3으로 되돌린다.

    initialize() -> void
        의존:
            UScene — 공통 그룹 등록; 함수: {add()}
            U3dObject — 레이어 생성 통지; 함수: {dispatch()}
            UEventDispatcher — 완료 리스너 등록; 함수: {addEventListener()}
            U3dApp — 앱의 레이어 생성 통지; 함수: {dispatchEvent()}; 상수: {EVENT.LAYER_CREATE}
            defined — 저장 리스너 유무; 함수: {defined()}
        동작:
            그룹을 장면에 추가하고 경계를 준비한 뒤 _initialized를 true로 설정한다.
            실제 생성 클래스의 EVENT.CREATE를 통지하고 앱이 있으면 앱 LAYER_CREATE에 자신을 전달한다.
            _idReloaded가 정의된 경우 LOADED 리스너를 추가한다. 기반 initialize는 ready를 완료하지 않는다.

    isInitialized() -> boolean
        동작: this._initialized를 반환한다.

    isMapDisposed() -> boolean
        동작: this._disposed를 반환한다.

    add(object: Object3D) -> void
        의존:
            THREE.Object3D — 장면 객체 종류 판정; 상수: {Object3D}
            UScene — 객체 연결; 함수: {add()}
            __GInfo__ — 부적합 입력 안내; 함수: {__GInfo__()}
        동작:
            입력이 없거나 Object3D가 아니면 2706879 안내 후 종료한다.
            유효하면 레이어 장면에 직접 추가하며 타일 캐시에는 등록하지 않는다.

    remove(object: Object3D) -> void
        의존:
            THREE.Object3D — 장면 객체 종류 판정; 상수: {Object3D}
            UScene — 객체 연결 제거; 함수: {remove()}
            __GInfo__ — 부적합 입력 안내; 함수: {__GInfo__()}
        동작:
            입력이 없거나 Object3D가 아니면 2707266 안내 후 종료한다.
            유효하면 장면에서 분리하며 geometry·material 자원은 해제하지 않는다.

    isDisposed() -> boolean
        동작: this._disposed를 반환한다.

    getInitLoading() -> boolean
        동작: this._initLoading를 반환한다.

    setInitLoading(val: boolean) -> void
        동작: _initLoading에 val을 저장한다.

    getCenter() -> GooglePositionVector3 | null
        의존:
            defined — 범위·그리기 문맥 유무; 함수: {defined()}
            UGeoRect — 월드 범위의 중심 조회; 함수: {centerMap()}
            Vector3 — 경계 중점 생성; 생성자: {new Vector3()}
            하위 레이어 — 제공된 경계 조회; 콜백: {getBoundingBox()}
        동작:
            범위와 drawArg가 모두 있으면 rectangle.centerMap 결과를 반환한다.
            아니면 getBoundingBox 기능이 있는지 확인하고 레이어를 this로 호출한다. 결과에 min·max가 모두 있으면 각 축의 중점으로 새 Vector3를 반환한다.
            경계를 얻지 못하면 null을 반환한다.

    getCenterGeographic() -> GeoPositionVector3 | null
        의존:
            UMathEngine — 월드 중심을 위경도로 변환; 함수: {getGoogleToGeographic()}
            U3dMessage — 미준비 오류; 함수: {error()}; 상수: {CNT.CMM.NOT_READY_LAYER}
        동작: getCenter 결과가 없으면 1328838 오류 후 null을 반환하고, 있으면 UMathEngine으로 월드 좌표를 위경도로 변환한다.

    isUpdate() -> boolean
        의존: defined — 작업 버퍼 유무; 함수: {defined()}
        동작: 작업 버퍼가 없으면 true를, 있으면 열거 가능한 키가 하나 이상인지 반환한다.

    intersectFrustum(frustum: Frustum) -> boolean
        의존:
            defined — 프러스텀·경계 유무; 함수: {defined()}
            THREE.Frustum — 레이어 경계 교차; 함수: {intersectsBox()}
        동작: 프러스텀이 없으면 false, 경계 상자가 없으면 true, 나머지는 상자 교차 결과를 반환한다.

    getCacheKeys() -> Array<string>
        의존:
            defined — 캐시 유무 판정; 함수: {defined()}
            UCache — 캐시 키 조회; 함수: {getKeys()}
        동작: 캐시가 없으면 새 빈 배열을, 있으면 getKeys 결과를 반환한다.

    getCacheLength() -> number
        의존:
            defined — 캐시 유무 판정; 함수: {defined()}
            UCache — 캐시 키 조회; 함수: {getKeys()}
        동작: 캐시가 없거나 getKeys 결과가 배열이 아니면 0을, 배열이면 그 길이를 반환한다.

    setCancelByTile(tile: U3dQuadTile, value: DeferredPromise<U3dQuadTile>) -> void
        동작:
            타일 키를 구해 취소 사전의 같은 키를 value로 대체한다.
            이전 작업을 취소하지 않는다.

    getCancelByTile(tile: U3dQuadTile) -> Promise<U3dQuadTile> | undefined
        동작:
            타일 키로 등록된 취소 작업 참조를 반환한다.
            키가 없으면 undefined다.

    override once(event: string, callback: EventCallBack, name?: string) -> string
        동작: name이 없으면 빈 문자열로 바꾸고 once=true로 리스너를 등록한 뒤 이 name을 반환한다.

    override on(event: string, callback: EventCallBack, once?: boolean, name?: string) -> string
        의존: UEventDispatcher — 이벤트 등록 구현 재사용; 함수: {prototype.on.call()}
        동작:
            name이 없으면 빈 문자열로 바꾸고 레이어를 this로 하여 event·callback·once·name을 기반 구현에 전달한다.
            등록 결과와 관계없이 입력한 이름 또는 빈 문자열을 반환한다. 기반 구현이 자동으로 만든 이름은 반환하지 않는다.

    override off(event?: string, callback?: Function | string) -> void
        의존: UEventDispatcher — 이벤트 해제 구현 재사용; 함수: {prototype.off.call()}
        동작: 레이어를 this로 하여 event·callback을 기반 off에 그대로 전달한다.

    override unkey(event: string, key: string) -> void
        의존: UEventDispatcher — 키별 이벤트 해제; 함수: {prototype.unkey.call()}
        동작: 레이어를 this로 하여 event·key를 기반 unkey에 그대로 전달한다.

    removeCancelByTile(tile: U3dQuadTile) -> void
        의존: defined — 취소 등록 유무; 함수: {defined()}
        동작:
            키와 등록 값을 조회해 값이 정의되지 않았으면 종료한다.
            있으면 취소를 실행하지 않고 키를 undefined로 설정한 뒤 삭제한다.

    cancelTile(tile: U3dQuadTile) -> void
        동작:
            대상 타일의 키를 구한다.
            해당 키에 등록된 작업의 취소를 요청한다.

    cancelTileByKey(key: string) -> void
        의존:
            defined — 등록 값과 완료 함수 유무; 함수: {defined()}
            등록 취소 객체 — 작업 중단·실패·완료 통지; 콜백: {cancel(), reject(), resolve()}
        동작:
            등록 값이 없으면 종료한다. 배열이면 각 유효 항목의 cancel과 reject가 정의되어 있을 때 차례로 호출하고 resolve가 함수일 때 false로 완료한다. 함수 항목은 key를 인수로 호출한다.
            단일 값이면 cancel·reject를 같은 방식으로 호출하고 함수 값은 key로 호출한다. 단일 값의 resolve는 호출하지 않는다.
            정상 순회를 마치면 키를 삭제한다. 콜백 예외는 잡지 않으므로 이후 항목 처리와 키 삭제를 중단할 수 있다.

    cancelAllTile() -> void
        동작: 시작 시점의 취소 사전 키를 순회해 취소한 뒤 사전을 새 빈 객체로 교체한다.

    setStateTile(tile: U3dQuadTile, state: number) -> void
        동작: 타일 키를 구해 _stateTiles의 같은 키에 state를 저장한다.

    getStateTileLength() -> number
        동작: Object.keys(this._stateTiles).length를 반환한다.

    getStateTiles() -> Record<string, number>
        동작:
            내부 상태 사전 자체를 반환한다.
            반환된 사전에 쓴 값은 같은 사전을 사용하는 상태 조회에 반영된다.

    getStateTileKeys() -> Array<string>
        동작: Object.keys(this._stateTiles)를 반환한다.

    printStateTiles(print?: boolean) -> number
        의존:
            defined — 출력 여부 생략 판정; 함수: {defined()}
            Web API — 타일별 상태와 전체 개수 출력; 함수: {console.info()}
        동작:
            print가 null 또는 undefined이면 true로 대체한다.
            print가 참이면 각 상태와 전체 상태 수를 출력한다.
            출력 여부와 관계없이 count를 증가시키지 않아 0을 반환한다.

    printNotCompleteStateTiles(print?: boolean) -> number
        의존:
            defined — 출력 기본값 판정; 함수: {defined()}
            UDEF — 완료 상태 비교; 상수: {TILE_STATE._end}
            Web API — 미완료 상태와 개수 출력; 함수: {console.info()}
        동작:
            print가 null 또는 undefined이면 true를 사용한다.
            _end와 다른 상태만 집계하며 print가 참이면 해당 항목과 개수를 출력한다.
            출력 여부와 관계없이 집계값을 반환한다.

    setStateTileByKey(key: string, state: number) -> void
        동작: 상태 사전의 key에 state를 저장한다.

    resetStateTileAll() -> void
        동작:
            상태 사전을 새 빈 객체로 교체한다.
            기존 사전이나 레이어 캐시 자체는 비우지 않는다. [확인 Q-006]

    getStateTile(tile: U3dQuadTile) -> number | undefined
        동작: 타일 키로 _stateTiles 값을 반환하며 키가 없으면 undefined다.

    getStateTileByKey(key: string) -> number | undefined
        동작: this._stateTiles[key]를 반환한다.

    resetStateTile(tile: U3dQuadTile) -> void
        동작: 타일에서 키를 얻어 해당 키의 상태를 삭제한다.

    resetStateTileByKey(key: string) -> void
        동작: 상태 사전에서 입력 키의 항목을 삭제한다.

    restartTile(tile: U3dQuadTile) -> void
        동작:
            입력 타일의 상태만 초기화한다.
            직접 타일을 다시 요청하지 않는다.

    getWorking() -> boolean
        의존:
            defined — 처리기 존재 판정; 함수: {defined()}
            U3dProcess — 실행 작업 수 조회; 함수: {getWorkingCount()}
        동작: 처리기가 있고 getWorkingCount가 0보다 클 때만 true를 반환한다.

    getWorkingCount() -> number
        의존:
            defined — 처리기 존재 판정; 함수: {defined()}
            U3dProcess — 실행 작업 수 조회; 함수: {getWorkingCount()}
        동작: 처리기가 있으면 getWorkingCount 결과를, 없으면 0을 반환한다.

    getWorkingLevel2() -> number
        의존:
            defined — 처리기 존재 판정; 함수: {defined()}
            U3dProcess — 단계별 작업 수 조회; 함수: {getWorkingLevel2()}
        동작:
            처리기가 있으면 getWorkingLevel2 결과를, 없으면 0을 반환한다.
            집계 방식은 처리기에 맡긴다.

    getWorkingLevel3() -> number
        의존:
            defined — 처리기 존재 판정; 함수: {defined()}
            U3dProcess — 완료 판정용 작업 수 조회; 함수: {getWorkingLevel3()}
        동작:
            처리기가 있으면 getWorkingLevel3 결과를, 없으면 0을 반환한다.
            기반 레이어가 level2와 같은 값으로 강제하지 않는다.

    getWorkingInDistance(opt?: Partial<{distance: number}>) -> number
        인터페이스: 매개변수 설명은 opt.distance의 기본값을 2000으로 명시한다. [확인 Q-005]
        의존:
            defined — 처리기 존재 판정; 함수: {defined()}
            U3dQuadTileProcess — 선택적 거리별 집계; 함수: {getWorkingInDistance()}
        동작:
            opt 자체가 거짓으로 평가될 때만 distance가 2000인 객체를 만든다. 빈 객체를 받으면 distance를 채우지 않고 그대로 전달한다. [확인 Q-005]
            처리기나 조회 함수가 없거나 반환값이 null 또는 undefined이면 0을 반환한다. 그 밖에는 처리기의 결과를 그대로 반환한다.

    addProcessByTile(tile: U3dQuadTile) -> boolean
        의존:
            defined — 처리기 존재 판정; 함수: {defined()}
            U3dProcess — 타일 예약; 함수: {add()}
        동작:
            처리기가 있으면 add에 타일을 전달한 뒤 true를 반환한다.
            처리기가 없으면 false를 반환한다.

    createKeyFromTile(tile: U3dQuadTile) -> string
        의존: U3dQuadTile — 타일 키 조회; 함수: {getKey()}
        동작: tile.getKey()를 반환한다.

    getCache(tile: U3dQuadTile) -> UMesh | undefined
        의존:
            defined — 캐시 존재 판정; 함수: {defined()}
            UCache — 키별 조회; 함수: {get()}
        동작: 캐시가 있으면 타일 키를 구해 get 결과를 반환하고, 캐시가 없으면 키도 계산하지 않고 undefined를 반환한다.

    getCacheByKey(key: string) -> UMesh | undefined
        의존:
            defined — 캐시 존재 판정; 함수: {defined()}
            UCache — 키별 조회; 함수: {get()}
        동작: 캐시가 있으면 입력 키의 get 결과를, 없으면 undefined를 반환한다.

    getGroupLayer() -> U3dGroupLayer | undefined
        동작: this._groupLayer를 반환한다.

    isGroupLayer() -> boolean
        의존: defined — 부모 그룹 참조 유무; 함수: {defined()}
        동작: _groupLayer가 null도 undefined도 아니면 true를 반환한다.

    setGroupLayer(group: U3dGroupLayer) -> U3dGroupLayer
        동작: _groupLayer에 부모 그룹을 저장하고 같은 객체를 반환한다.

    getGroup() -> UGroup
        동작:
            타일 결과물을 연결하는 내부 그룹 자체를 반환한다.
            장면에 직접 추가한 객체는 이 그룹의 자식에 포함되지 않는다.

    getTileFromScene(tile: U3dQuadTile) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    addTileFromScene(tile: U3dQuadTile) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    removeTileFromScene(tile: U3dQuadTile, skipHandoff: boolean = false) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    suspendTilePresentation(tile: U3dQuadTile) -> boolean
        동작: false를 반환한다.

    getVisible() -> boolean
        동작: _visible getter를 통해 #visible 값을 반환한다.

    setVisible(visible: boolean) -> void
        동작:
            _visible setter에 값을 전달하여 필요하면 표시 이벤트를 통지하고 상태를 저장한다.
            show의 정리·갱신은 수행하지 않는다.

    convertGeographicToGoogleRectangle(array: Array<number>) -> UGeoRect | undefined
    convertRectangle(array: Array<number>) -> UGeoRect | undefined
    setRenderOrder(val: number) -> void
        동작:
            _renderOrder만 변경한다.
            기반 구현은 이 호출에서 장면이나 그룹의 순서 값을 다시 쓰지 않는다.

    getRenderOrder() -> number
        동작: this._renderOrder를 반환한다.

    getRenderOrderAtTile() -> number
        동작: this.getRenderOrder()를 반환한다.

    resetOpacity() -> void
        의존: defined — 원래 투명도 보관 여부; 함수: {defined()}
        동작:
            _oriOpacity가 null 또는 undefined이면 종료한다.
            0을 포함해 보관한 값이 있으면 다시 적용한 뒤 보관 속성을 삭제한다. [확인 Q-003]

    setOpacity(val: number) -> void
        인터페이스: 최초 호출 직전의 투명도를 보관하여 resetOpacity에서 복원하도록 설명한다. [확인 Q-003]
        의존: defined — 투명도 입력 유무; 함수: {defined()}
        동작:
            val이 null 또는 undefined이면 종료한다. 1 초과는 1로, 0 미만은 0으로 제한한다.
            _oriOpacity가 거짓으로 평가되면 변경 전의 _opacity를 저장한다. 보관값이 0이면 다음 호출에서 다시 저장한다. [확인 Q-003]
            보정한 값을 _opacity에 대입하고 1 미만인지에 따라 _transparent를 바꾼다. 재질에는 직접 쓰지 않는다.

    getOpacity() -> number
        동작: this._opacity를 반환한다.

    getLoadingTile() -> number
        동작: this._countloadingTile를 반환한다.

    isLoadingTile() -> boolean
        동작:
            로딩 타일 수가 0보다 클 때만 true를 반환한다.
            0과 음수는 false다.

    plusLoadingTile() -> void
        동작: 로딩 타일 수를 1 늘린다.

    minusLoadingTile() -> void
        동작:
            로딩 타일 수를 1 줄인다.
            0에서도 감소하므로 음수가 될 수 있다.

    update(drawArg?: UDrawArg) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    change(drawArg?: UDrawArg) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    intersects3D(rect3d: UGeoRect) -> boolean
        의존:
            defined — 범위 유무 판정; 함수: {defined()}
            UGeoRect — 교차 판정; 함수: {intersects()}
        동작: _rectangle3d가 없으면 true를, 있으면 입력 범위와의 intersects 결과를 반환한다.

    intersects(rect: UGeoRect, level: number) -> boolean
        의존:
            defined — 범위 유무 판정; 함수: {defined()}
            UGeoRect — 교차 판정; 함수: {intersects()}
        동작:
            최소 레벨 미만이면 false, 범위가 없으면 true, 나머지는 범위 교차 여부를 반환한다.
            최대 레벨은 검사하지 않는다.

    contain(x: number, y: number, level: number) -> boolean
        의존:
            defined — 범위 유무 판정; 함수: {defined()}
            UGeoRect — 좌표 포함 판정; 함수: {contain()}
        동작: 최소 미만 또는 최대 초과 레벨이면 false, 범위가 없으면 true, 나머지는 범위 포함 여부를 반환한다.

    render(drawArg?: UDrawArg) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    _clearGroupOnHide() -> void
        의존: UGroup — 그룹의 자식 연결 정리; 함수: {clear()}
        동작:
            숨김 시 그룹의 자식 연결을 비운다.
            원본 모델을 보관하는 하위 클래스는 이 단계를 재정의할 수 있다.

    show(show: boolean, refresh: boolean = true) -> void
        의존:
            defined — 갱신할 앱 존재 판정; 함수: {defined()}
            UGroup — 그룹 종류 판정과 하위 객체 순회; 상수: {UGroup}; 함수: {traverse()}
            U3dApp — 현재 렌더러 조회와 강제 갱신; 함수: {getRenderer(), forceUpdate()}
            URenderer — 등록된 윤곽선 패스 조회; 함수: {getPass()}
            UOutlinePass — 윤곽선 선택 목록 조회와 개별 해제; 함수: {getSelectedObjects(), removeSelectedObject()}
            UDEF — 윤곽선 패스 종류; 상수: {POSTPASS.OUTLINE}
        동작:
            _visible getter 값이 show와 엄격하게 같으면 갱신 요청을 포함한 나머지 처리를 생략한다.
            다르면 _visible setter로 이벤트와 표시 상태를 반영하고 초기 로딩을 true로 한다.
            숨길 때 그룹이 UGroup이면 후처리 설정과 무관하게 현재 렌더러의 윤곽선 패스에서 선택 목록을 확인한다. 첫 렌더링 전처럼 패스가 없거나 목록이 비어 있거나 배열이 아니면 그룹 순회만 생략한다.
            그룹을 정리하기 전에 그룹에 속한 선택 객체만 removeSelectedObject로 해제한다. 선택 목록을 공유하는 다른 레이어의 선택은 유지하며, 간략 윤곽선 이력 정리와 마지막 선택 해제 시 비활성화는 윤곽선 패스에 맡긴다.
            숨길 때 UGroup은 선택 목록 유무와 관계없이 정리한다. 기본 구현은 그룹을 비우고 일반 모델은 원본을 보존한다.
            _visible이 false이면 그룹 유무와 관계없이 타일 상태를 초기화한 뒤 진행 중인 타일 작업을 취소한다.
            refresh가 참이고 앱이 정의되어 있으면 강제 갱신한다.
            표시할 때는 다음 LOADED에서 초기 로딩을 false로 바꾸는 일회성 콜백을 등록한다.

    dispose() -> Promise<boolean>
        의존:
            deferredPromise — 별도 해제 완료 객체; 함수: {deferredPromise()}
            defined — 리스너·장면·처리기 존재 판정; 함수: {defined()}
            UEventDispatcher — 저장된 값을 이벤트 종류 인수로 전달; 함수: {removeEventListener()}
            _eventHandler — 연결된 이벤트 처리기 해제; 함수: {dispose()}
            U3dObject — 해제 전후 통지와 이름 제거; 함수: {dispatch()}; 속성 쓰기: {_name}
            UScene — 장면 자원 해제; 함수: {dispose()}
            UCache — 캐시 전체 정리; 함수: {deleteAll()}
        동작:
            새 워커 풀 사용을 차단하고 예약된 완료 검사와 이전 세대의 통지를 무효화한다.
            ready와 별도의 완료 객체를 만든 뒤 BEFORE_DISPOSE를 통지하고 경계 디버그 표시를 끈다.
            _idReloaded가 정의되어 있으면 그 값 하나만 removeEventListener의 첫 인수로 전달한다. 이어서 _idReloadEnd를 undefined로 설정한다.
            이름과 카메라 참조를 지우고 타일 상태와 일반 작업 버퍼를 빈 객체로 교체한다. refresh와 달리 버퍼의 reject를 순회하지 않는다.
            _eventHandler가 정의되어 있으면 dispose를 호출한 뒤 해당 참조를 지운다.
            등록된 타일 작업을 취소한다.
            장면이 있으면 해제하고 _scene과 _tileProcess를 undefined로 설정한다. 처리기 자체와 앱의 콜백 배열은 여기서 정리하지 않는다.
            _visible setter에 false를 전달하므로 표시 중이었다면 HIDE가 발생한다. show의 그룹 순회와 강제 갱신은 실행하지 않는다.
            캐시가 있으면 deleteAll에 레이어와 삭제 콜백을 전달한다. 캐시가 각 항목을 삭제할 때 레이어를 this로 하여 항목을 전달한다.
            _disposed를 true로 설정하고 DISPOSE를 통지한 뒤 남은 리스너를 모두 해제한다.
            해제 완료 객체를 true로 이행하여 반환한다. 대기 중인 ready는 이 동작으로 종결되지 않는다.
            정상 반환과 예외 전파에 앞서 finally에서 워커 풀 사용권 반환을 시도한다. 동기 예외는 Promise 거부로 바꾸지 않는다.

    disposeCache() -> void
        동작:
            _stateTiles의 키만 순회해 처분한다.
            상태 사전에 없는 캐시 항목은 이 순회에서 빠진다. [확인 Q-006]

    disposeTile(tile: U3dQuadTile, opt?: Partial<{deletefunc: Function}>) -> void
        의존: defined — 타일 입력 유무; 함수: {defined()}
        동작:
            타일이 없으면 종료한다.
            opt가 거짓으로 평가되면 기본 삭제 옵션을 만든다.
            입력 타일의 키를 구한다.
            해당 키와 옵션을 전달해 타일을 정리하고 그 결과를 반환한다.

    disposeTileByKey(key: string, opt: Partial<{deletefunc: Function}> = {deletefunc: undefined}) -> void
        인터페이스: 삭제 콜백은 현재 레이어를 this로 하여 캐시 항목을 인수로 받는다.
        의존:
            defined — 캐시·메시·삭제 함수 유무; 함수: {defined()}
            UCache — 대상 조회와 콜백 기반 삭제; 함수: {get(), delete()}
            UGroup — 메시 장면 분리; 함수: {remove()}
            opt.deletefunc — 요청자가 지정한 삭제 콜백; 콜백: {deletefunc()}
        동작:
            캐시가 있고 조회한 메시와 그룹이 모두 있으면 그룹에서 메시를 분리한다.
            같은 조건에서 opt.deletefunc가 정의되면 이를, 아니면 fncDeleteGroup을 선택해 캐시에 삭제를 요청한다.
            캐시 처리를 건너뛰거나 정상적으로 마치면 타일 상태를 지운 뒤 등록 작업을 취소한다. 삭제 콜백이 예외를 던지면 이 단계에 도달하지 않는다.

    createKey(tile: U3dQuadTile) -> string
        의존: U3dQuadTile — 타일 키 조회; 함수: {getKey()}
        동작: tile.getKey()를 반환한다.

    createKeyByTile(tile: U3dQuadTile) -> string
        의존: U3dQuadTile — 타일 키 조회; 함수: {getKey()}
        동작: tile.getKey()를 반환한다.

    fncDeleteGroup() -> void
        동작: 기반 구현은 처리 없이 종료한다.

    createTexture(tile: U3dQuadTile, opt?: object) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    createHeight(tile: U3dQuadTile, opt?: object) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    createComment(tile: U3dQuadTile, opt?: object) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    createModel(tile: U3dQuadTile) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    updateHeight(...args: any) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    updateDetail(tile: U3dQuadTile, opt?: object) -> void
        동작: 기반 구현은 처리 없이 종료한다.

    override getMetaData() -> UMeta
        의존:
            U3dObject — 기반 메타데이터와 이름 조회; 함수: {prototype.getMetaData.call()}; 속성 읽기: {_name}
            UMeta — 레이어 정보 추가; 함수: {addChild()}
        동작:
            레이어를 this로 기반 메타데이터를 얻는다.
            이름·종류·클래스·캐시·표시 getter 값·좌표계·확장자·레벨·렌더 순서·투명도·주소·작업 종류·범위 참조를 새 정보 객체로 추가하고 같은 메타데이터를 반환한다.

    setApp(app: U3dApp)
        인터페이스: 정상 호출의 반환값은 현재 레이어의 initialize 결과다. 기반 구현은 void이며 하위 레이어는 별도의 초기화 결과를 반환할 수 있다.
        의존:
            defined — 그룹·타일 처리기 연결 여부; 함수: {defined()}
            U3dApp(_app) — 입력 app의 지역 별칭에서 문맥·트리·처리기를 읽음; 속성 읽기: {_app._camera, _app._frustum, _app._drawArg, _app._quadtreeSet, _app._imageProcess, _app._heightProcess, _app._modelProcess, _app._userProcess}
            UDrawArg — 조명 조회; 함수: {getLight()}
            UGroup(self._group) — 레이어 그룹의 연결 문맥 저장; 속성 쓰기: {_drawArg}
            U3dProcess — 레이어를 수신자로 지정한 콜백 등록; 속성 쓰기: {_callback}
            UDEF — 작업 종류 선택; 상수: {PROCESS.TYPE}
        동작:
            입력 app을 보관하고 앱의 카메라·프러스텀·그리기 문맥·사분 트리와 조명을 레이어에 연결한다. _group이 있으면 그룹의 _drawArg도 같은 문맥으로 바꾼다.
            현재 레이어의 타일 처리 함수를 얻는다. 함수가 없으면 처리기 선택과 등록을 건너뛰고 초기화로 진행한다.
            함수가 있으면 IMAGE·HEIGHT·MODEL에 각각 앱의 _imageProcess·_heightProcess·_modelProcess를 연결한다.
            USER와 MEASURE는 하위 구현이 함수를 제공할 때 _userProcess를 공유한다. 그 밖의 종류는 기존 처리기 참조를 바꾸지 않는다.
            처리 함수와 처리기가 모두 있으면 _callback에 현재 레이어를 scope로, 해당 함수를 fnc로 추가한다. 중복 여부는 검사하지 않는다.
            이 연결 과정의 예외는 아래 초기화 예외 처리 범위에 포함되지 않는다.
            해당 레이어의 initialize를 호출한다.
            결과에 호출 가능한 then이 있으면 거부만 _rejectReady에 연결하고 원래 결과를 반환한다. 성공 시 ready를 직접 완료하지 않는다.
            초기화 호출 또는 실패 관찰자 연결 중 동기 예외가 나면 현재 회차의 종결 여부를 확인한다.
            이미 종결됐으면 예외를 다시 던진다. 대기 중이면 실패를 통지하고 undefined를 반환한다.

    getTileCallback() -> U3dLayerTileCallback | undefined
        의존: UDEF — 처리 종류 선택; 상수: {PROCESS.TYPE}
        동작:
            IMAGE·HEIGHT·MODEL이면 각각 createTexture·createHeight·createModel의 함수 참조를 반환한다.
            USER·MEASURE를 포함한 그 밖의 종류는 undefined를 반환한다.
            함수에 this를 바인딩하지 않고 setApp의 scope 등록에 맡긴다.

    process(curTime?: number) -> number
        동작: 0을 반환한다.

    getType() -> string
        동작: this._type를 반환한다.

    debugBound(isDebug: boolean, color: number = 0xffff00) -> boolean
        인터페이스: color는 헬퍼 색상 인수로 선언되어 있으며 기본값은 0xffff00이다. [확인 Q-004]
        의존:
            U3dObject — 디버그 구독 식별자용 이름; 함수: {getName()}
            UBox3HelperGroup — 레이어·객체 경계 헬퍼; 생성자: {new UBox3HelperGroup()}; 함수: {add(), clear()}
            U3dApp — 외부 장면과 렌더 전 콜백; 함수: {getExternalScene(), setRenderBefore(), removeRenderBefore()}
            외부 장면 — 경계 헬퍼의 연결과 분리; 함수: {add(), remove()}
            경계 헬퍼 — 경계 교체와 자원 해제; 함수: {setBox(), dispose()}
            하위 레이어 — 렌더 시 경계 조회; 콜백: {getBoundingBox()}
        동작:
            수신자가 U3dLayer 인스턴스가 아니거나 이미 요청한 상태이면 false를 반환한다.
            켤 때 식별자가 없으면 getName 결과에 '_debug'를 붙인다. 레이어와 객체 경계용 그룹은 없는 것만 생성한다.
            _debug.isWorking을 true로 설정하고 HIDE에서 표시를 끄도록 한 번만 구독한다.
            두 그룹을 앱의 외부 장면에 넣고 렌더 전 콜백을 등록한다.
            콜백은 isReady가 false이거나 getBoundingBox가 없으면 종료한다. 레이어를 this로 조회한 경계가 없을 때도 종료한다.
            첫 헬퍼는 경계를 복사해 높이를 0부터 10000으로 고정한다. color를 읽지 않고 0xff0000으로 레이어 경계를 추가한다. [확인 Q-004]
            기존 헬퍼는 X·Y의 최소·최대 중 하나라도 달라지면 경계 복사본으로 교체하고 같은 높이 범위를 적용한다.
            끌 때는 _debug.isWorking을 false로 바꾸고 HIDE 구독과 렌더 전 콜백을 해제한다.
            외부 장면에서 두 그룹을 분리하고 각 자식을 해제한 뒤 그룹을 비운다. 그룹 참조와 식별자는 다음 호출에 재사용한다.
            상태 변경을 마치면 true를 반환한다.

    __testCancelTile() -> boolean
        동작: 취소 사전이 비어 있으면 true를, 아니면 false를 반환한다.

    __testStateTile() -> boolean
        의존:
            defined — 그리기 문맥 유무; 함수: {defined()}
            UDrawArg — 타일 캐시 참조; 속성 읽기: {_cacheTiles}
            UCache — 타일 캐시 키 수; 함수: {keys()}
            UDEF — 완료 상태 하한; 상수: {TILE_STATE._end}
        동작:
            drawArg가 없으면 false를 반환한다.
            상태 수가 캐시 키 수보다 많거나 _end 미만 상태가 있으면 false를, 나머지는 true를 반환한다.

    #checkWorking(name: string, reset: boolean = false) -> void
        처리 기준: 검사 세대가 같고 앱과 레이어가 해제되지 않았으며 쿼드 트리나 지도 영역을 변경 중이지 않을 때만 유효하다.
        의존:
            defined — 대기 횟수 초기화 입력 판정; 함수: {defined()}
            Web API — 완료 재검사 예약과 이전 예약 취소; 함수: {setTimeout(), clearTimeout()}
            U3dApp — 수명·지도 전환 유효성; 함수: {isDisposed()}; 속성 읽기: {_quadTreeChanging, _mapRegionApplying}
            UEventDispatcher — 완료 구독 확인과 이벤트 발행; 함수: {hasEventType(), dispatchEvent()}
            __GInfo__ — 완료 콜백 오류 기록; 함수: {__GInfo__()}
        동작:
            현재 세대를 기억하고 유효하지 않으면 종료한다. reset이 true이면 남은 대기 횟수를 3으로 설정한다.
            기존 타이머가 있으면 취소한 뒤 200ms 후에 검사하도록 예약한다.
            타이머가 실행되면 유효성을 다시 확인하고 유효할 때만 예약 식별자를 null로 바꾼다. LOADED 구독자가 없으면 종료한다.
            처리기의 작업 수를 조회한다. 함수나 결과가 없으면 0으로 보고, 조회 직후 다시 유효성을 검사한다.
            작업 수가 양수이면 대기 횟수를 3으로 되돌려 재예약한다. 작업이 없어도 남은 횟수가 0이 아니면 1 줄이고 재예약한다.
            처음부터 작업이 없으면 네 번째 검사에서 대기가 끝난다. 이때 ready getter로 얻은 Promise에 성공·실패 처리를 연결한다.
            성공하면 유효성을 다시 확인하고 LOADED를 통지한다. 실패하면 통지하지 않는다. 통지 중 발생한 예외는 9515164로 기록한다.

    #computeBox3() -> void
        의존:
            defined — 경계·범위·문맥 유무; 함수: {defined()}
            Box3 — 범위 경계 객체 생성; 생성자: {new Box3()}
            UGeoRect — 경계 꼭짓점 참조; 속성 읽기: {ptLeftTop, ptRightBottom}
        동작:
            기존 경계의 min.x와 max.x가 유한하면 유지한다.
            아니면 범위와 drawArg가 있을 때 좌상단·우하단으로 Box3를 만든다.

hasBoundingBox(value: unknown) -> boolean
    동작: 입력이 객체이고 getBoundingBox 프로퍼티가 함수인지 판정한다.

```

## 4. 공통 처리 기준과 제약

```spec
ready는 현재 초기화 회차의 준비 결과만 전달한다. 타일 요청·취소·해제 작업은 각자의 완료 경로를 갖는다.
같은 회차에서는 최초 성공 또는 실패만 반영한다. _resetReady로 새 회차를 열면 새 Promise를 구독해야 한다.
표시 상태만 바꾸는 setVisible과 그룹·타일 작업까지 정리하는 show는 호출 효과가 다르다. 이미 숨겨진 상태에서 show(false)를 호출하면 추가 정리를 실행하지 않는다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
