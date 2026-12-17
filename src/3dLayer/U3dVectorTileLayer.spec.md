# U3dVectorTileLayer 명세

> 상태: 구현 관찰 초안

## 1. 개요

모델 타일 레이어를 상속하여 VCTR 콘텐츠를 읽고 포인트와 레이블을 표시한다. 부모의 다운로드·캐시·파서 큐를 사용하지만 타일 탐색과 장면 등록은 재정의한다. 타일 안의 POI를 이름과 공간 위치로 묶어 중복 표시를 제한하고 카메라와의 거리·프러스텀으로 가시 상태를 결정한다. `GeOnDT`의 model 이름공간에 공개되며 `UTestManager`의 벡터 타일 검사 대상이다.

## 3. 정규 자연어 수도코드

```spec
U3dVectorTileLayerCO 타입 정의
    기반 타입: U3dModelTilesLayerCO & U3dVectorTileLayerCO_Content
    모델 타일 설정에 레이블 표시와 공간 그룹 크기를 추가한다.

U3dVectorTileLayerCO_Content 부분 타입 명세
    이 명세에서 사용하는 필드:
        baseurl, name: string
            부모 타일 데이터 주소와 레이어 이름이다.
        font?: string
            파서 생성 시 사용하는 글꼴이며 undefined이면 Roboto, "Noto Sans KR", Arial이다.
        fontSize?: number
            파서 생성 시 사용하는 글자 크기이며 undefined이면 17이다.
        imgUrl?, imgExt?: string
            이미지 파일의 기본 주소와 확장자이며 생성자는 값을 변환하지 않고 파서 옵션으로 전달한다.
        clusterRadius?: number
            위치 키의 평면 좌표를 나누는 크기이며 undefined이면 50을 저장한다. 0·null은 대체하지 않는다.
        cacheSize?: number
            전달한 값과 관계없이 생성자가 원본 옵션 객체의 값을 100으로 덮어쓴다.

VctrTile 타입 정의
    기반 타입: U3DTileset & VctrTile_Content
    상속받은 타일에 벡터 표시 상태를 더한 교차 타입이다.

VctrTile_Content 부분 타입 명세
    이 명세에서 사용하는 필드:
        children?: Array<VctrTile>
            재귀 탐색 대상이다.
        level?, geometricError?: number
            거리 판정과 파서 입력에 사용한다.
        updateId?: string | number
            부모와 같은 갱신 세대 ID를 보관한다.
        userData?: object
            메시 목록과 좌표 참조를 보관한다.
        visible?, disposed?, needPositionUpdate?: boolean
            장면 연결 상태·해제 여부·부모 위치 미준비 상태다.
        boundingVolume?: Partial<{region: object}>
            이 레이어는 region의 존재만 읽는다. 원본 region 배열과 공간 판정용 OBB 객체를 모두 허용한다.
        promise?: DeferredPromise<U3dQuadTile>
            선언상 쿼드 타일 완료 객체지만 실제 부모 setPromise는 U3DTileset을 전달한다. [확인 Q-003]
        complete?: boolean
            선언상 boolean이지만 부모는 TILE_STATE 값을 저장한다. [확인 Q-003]

U3dVectorTileClusterState 부분 타입 명세
    이 명세에서 사용하는 필드:
        _clusterRadius: number
            레이어에서 저장한 위치 그룹 크기를 참조한다.

U3dVectorTileDistanceState 부분 타입 명세
    이 명세에서 사용하는 필드:
        _viewSizeOffset?: number | Function
            레이어에 저장된 거리 배율이며 함수 참조도 호출하지 않고 전달한다.

U3dVectorTileVisibilitySetter 함수 타입 정의
    (poi: Object3D, visible: boolean) -> void
    인터페이스: 전달 객체와 자식의 표시 상태를 반영하며 receiver는 지정하지 않는다.

U3dVectorTileLayer extends U3dModelTilesLayer 클래스 정의
    의존: U3dModelTilesLayer — 다운로드·캐시·타일 상태와 수명주기 제공; 상속: {U3dModelTilesLayer}

    #visibleMap: Map<string, Set<U3dPOI>> = 빈 Map
        위치 키별 등록 순서와 후보 POI 참조를 보유한다.

    static g_useOrigin: boolean = false
        지역별 부모 방향 위치 보정값의 선택을 바꾸는 공개 설정이다.

    constructor(opt: U3dVectorTileLayerCO)
        인터페이스: 부모 타일 옵션과 레이블·이미지·공간 그룹 설정을 받는다.
        의존:
            U3dModelTilesLayer — 기본 초기화; 생성자: {super()}
            defaultValue — undefined 기본값 선택; 함수: {defaultValue()}
        동작:
            원본 opt.cacheSize를 100으로 바꾼 뒤 부모 생성자에 같은 객체를 전달한다.
            클래스 식별자를 U3dVectorTileLayer, 종류를 vectorTile로 저장한다.
            font·fontSize·clusterRadius는 undefined 기본값을 적용하고 imgUrl·imgExt는 전달 값을 저장한다.
            저장한 _font는 파서 생성 입력으로 사용한다. [확인 Q-001]

    _updateLabels(property: 'fontFamily' | 'fontSize', value: string | number) -> undefined
        인터페이스: 캐시된 메시의 직접 자식이 지원하는 글꼴 설정 함수를 호출한다.
        의존:
            U3dModelTilesLayer — 부모 캐시; 속성 읽기: {_dataCache}
            LRUCache — 캐시 항목 순회; 함수: {values()}
            label — 직접 자식의 동적 setter; 콜백: {setFontFamily(), setFontSize()}
        동작:
            레이어의 밑줄 접두어 속성에 값을 저장한다.
            캐시 항목의 메시별 직접 자식에서 속성에 대응하는 setter를 찾고 함수인 경우 자식을 this로 호출한다.
            fontFamily는 _fontFamily에 저장되며 파서 생성 입력 _font는 바뀌지 않는다. [확인 Q-001]

    setFont(font: string) -> undefined
        동작:
            fontFamily 설정을 전달하여 현재 캐시의 레이블 글꼴을 바꾼다.

    setFontSize(size: number) -> undefined
        동작:
            fontSize 설정을 전달하여 저장 크기와 현재 캐시의 레이블 크기를 바꾼다.

    override addParserQueue(fnc: (item: ModelTileParserQueueItem) -> Promise<U3DTileset>, param: ModelTileParserQueueItem) -> Promise<U3DTileset>
        의존:
            U3dModelTilesLayer — 파서 예약; 함수: {addParserQueue()}
            deferredPromise — 즉시 완료 객체; 함수: {deferredPromise()}
        동작:
            VCTR 타입이면 입력 파서를 전용 함수로 바꾸고 requestState를 포함한 param 참조를 부모 큐에 전달한다.
            다른 타입이면 파싱하지 않고 param.tile로 resolve한 완료 객체를 반환한다.

    override update(drawArg: UDrawArg, curTime: number, force: boolean = false) -> undefined
        의존:
            U3dModelTilesLayer — 갱신·표시 범위·시간과 세대 상태; 함수: {isStopUpdate(), _updateTileView(), isStateChange(), updateCancel(), getUpdateId()}; 속성 읽기: {_initializedJson, _box3, _checkTime, _updateCycleTime, _geometricError, _viewSizeOffset, _sphere, _rootTileSet}; 속성 쓰기: {_curPostion, _prevPostion}
            U3dLayer — 초기화와 저장 문맥; 함수: {isInitialized()}; 속성 읽기: {_drawArg, _disposed}
            UDrawArg — 앱 갱신 중지와 카메라·영역 조회; 함수: {isStopUpdate(), getCameraPosition(), intersectsBox()}
            UCheckTime — 갱신 주기; 함수: {isUpdate(), updateTime()}
            defined — 문맥 유무; 함수: {defined()}
        동작:
            앱 또는 레이어 갱신 중지 중 현재 타일을 유지하고 _prevPostion을 비워 같은 위치의 재개 선택을 허용한다.
            레이어가 해제되었거나 중지·미초기화·JSON 미초기화·저장 drawArg 부재·박스 부재이면 끝낸다.
            갱신 주기가 아니고 force가 false이면 다음 주기 시간을 기록하고 끝낸다.
            geometricError와 저장 viewSizeOffset에 2를 곱한 거리 한도를 만들며 함수형 offset은 호출하지 않는다. [확인 Q-002]
            입력 drawArg에서 카메라를 읽고 저장 drawArg로 박스 교차를 검사한다.
            카메라가 없거나 박스 밖이거나 구에서의 거리가 한도를 넘으면 부모의 범위 이탈 처리 후 주기를 기록하고 종료한다. 루트 보관 없이 첫 이탈에서 캐시에 없는 하위 메시도 해제하며, 복귀하면 같은 카메라 위치에서도 다시 선택한다.
            isStateChange가 false이면 주기만 기록한다.
            이전 세대를 취소하고 새 updateId로 루트 타일의 자식 탐색을 시작한 뒤 주기를 기록한다.

    override searchTiles(tile: U3DTileset, parent: U3DTileset | string | number | undefined, updateId?: string | number, isFirst: boolean = true, checkContext?: TileCheckContext) -> undefined
        의존:
            U3dModelTilesLayer — 중지·취소·영역·콘텐츠 요청·해제; 함수: {isStopUpdate(), isCancel(), createViewBox(), checkTile(), setPromise(), disposeTile()}; 속성 쓰기: {_prevPostion}
            U3dLayer — 박스 생성 인수와 레이어 수명 확인; 속성 읽기: {_drawArg, _disposed}
            UDrawArg — 앱의 갱신 중지 판정; 함수: {isStopUpdate()}
            defined — 박스 유무; 함수: {defined()}
        동작:
            앱 또는 레이어 중지 중 새 재귀 탐색·요청은 보류한다. 이미 요청한 결과의 표시 완료는 기존 수명 검사에 따라 허용한다.
            parent가 문자열 또는 숫자이면 기존 두 인수 호출로 해석하여 그 값을 updateId로 사용한다. 그 외에는 세 번째 인수 updateId를 사용한다.
            parent 타일, isFirst와 checkContext는 벡터 탐색에 사용하지 않는다.
            취소 세대이거나 레이어·탐색 시작 타일이 해제되었으면 반환하고 자식이 있으면 각 자식의 updateId를 설정한다.
            viewBox가 없으면 저장 drawArg를 추가 인수로 전달하여 부모 createViewBox를 호출한다.
            checkTile이 true이면 setPromise를 호출하고 해당 자식 promise 참조를 보관하여 성공 콜백을 등록한다.
            자식 목록 tileEx.children이 있으면 각 checkTile true인 요청의 성공 콜백에서:
                자식 promise가 보관한 요청과 같은지, 레이어·시작 타일·완료 타일이 살아 있는지와 갱신 세대를 확인한다.
                유효한 경우 addGroup을 실행한다.
                요청과 완료 타일·레이어의 생존을 다시 확인한 뒤 완료 타일·현재 tile·updateId 순서로 인수를 전달하여 그 타일의 자식을 즉시 탐색한다.
            무효한 결과는 표시하거나 재귀 탐색하지 않는다. 실패는 기반 setPromise의 타일 정리에 맡긴다.
            checkTile이 false인 자식은 disposeTile로 해제한다.
            형제 완료를 기다리지 않고 전체 탐색 완료 Promise도 반환하지 않는다.

    override addGroup(tile: U3DTileset, updateId?: string | number) -> undefined
        의존:
            U3dModelTilesLayer — 취소 판정; 함수: {isCancel()}
            U3dLayer — 저장 문맥·장면 그룹과 레이어 수명 확인; 속성 읽기: {_drawArg, _group, _disposed}
            UDrawArg — 카메라 위치; 함수: {getCameraPosition()}
            UGroup — 메시 장면 등록; 함수: {add()}
        동작:
            취소 세대이거나 레이어·타일이 해제되었으면 끝낸다.
            메시 목록이 비어 있지 않으면 카메라 위치를 얻어 각 메시의 직접 자식 POI 가시 상태를 갱신한다.
            tile.visible이 falsy인 동안 각 메시를 레이어 그룹에 추가한다. 메시 목록이 없거나 비어 있어도 마지막에 tile.visible을 true로 설정한다.

    override deleteMesh(mesh: Object3D) -> undefined
        의존:
            U3dPOI — POI 종류 판정; 상수: {U3dPOI}
            U3dModelTilesLayer — 메시 삭제; 함수: {deleteMesh()}
        동작:
            mesh가 없으면 끝낸다.
            mesh가 있고 U3dPOI이면 가시 맵에서 제거한 뒤 부모 deleteMesh를 호출한다.
            다른 종류의 mesh도 부모 deleteMesh를 호출한다.

    override deallocateMesh(mesh: Object3D) -> undefined
        의존:
            U3dPOI — POI 종류 판정; 상수: {U3dPOI}
            U3dModelTilesLayer — 캐시 보존 해제; 함수: {deallocateMesh()}
        동작:
            mesh가 없으면 끝낸다.
            mesh가 있고 U3dPOI이면 가시 맵에서 제거한 뒤 부모 deallocateMesh를 호출한다.
            다른 종류의 mesh도 부모 deallocateMesh를 호출한다.

    addVisibleState(mesh: U3dPOI) -> boolean
        동작:
            메시가 없으면 false를 반환한다.
            mesh가 있는 경우:
    removeVisibleState(mesh: U3dPOI) -> undefined
        동작:
            mesh가 없으면 끝낸다.
            mesh가 있는 경우:
                기존 visible을 기억한 뒤 메시와 모든 자식을 숨긴다.
    search(name: string) -> Array<{mesh: U3dPOI, position: Vector3 | undefined}>
        동작:
            Map 키가 입력 부분 문자열을 포함하면 해당 Set의 첫 메시와 _position 참조를 결과에 넣는다.
            visible 여부로 거르지 않으며 Map 순서로 새 배열을 반환한다.

    isUpdateVCTRPoint(vctr: U3dPOI, tile: U3DTileset, campos: Vector3) -> boolean
        의존:
            U3dLayer — 저장 판정 문맥; 속성 읽기: {_drawArg}
            UDrawArg — POI 구의 프러스텀 교차; 함수: {intersectsSphere()}
        동작:
            입력 셋 중 하나가 없거나 저장 구가 프러스텀 밖이면 false를 반환한다.
    override setHeightOffset(offset: number) -> undefined
        의존:
            defined — 파서 유무; 함수: {defined()}
            UVctrParser — 파서 높이 상태; 속성 쓰기: {_heightOffset}
            U3dModelTilesLayer — 레이어 높이 저장과 현재 파서 조회; 속성 쓰기: {_heightOffset}; 속성 읽기: {_parser}
        동작:
            _heightOffset에 값을 저장하고 파서가 이미 있으면 파서의 같은 이름 속성에도 값을 쓴다.
            부모 높이 이동 메서드를 호출하지 않고 기존 메시 위치를 순회하지 않는다.

    deleteBoxHelper() -> undefined
        의존:
            THREE.Box3Helper — 장면 자식 종류 판정; 상수: {Box3Helper}
            U3dLayer — 연결 앱; 속성 읽기: {_app}
        동작:
            앱 장면의 직접 자식 배열에서 Box3Helper를 splice하고 인덱스를 되돌린다.
            레이어 소속을 거르거나 dispose를 호출하지 않는다.

    override __$testGroupCheck(showLog: boolean = false) -> boolean
        의존:
            Vector3DTilePoints — 그룹 종류 확인; 상수: {Vector3DTilePoints}
            __GError__ — 불일치 로그; 함수: {__GError__()}
            U3dModelTilesLayer — 타일 판정; 함수: {checkTile()}
            U3dLayer — 저장 문맥과 검사 그룹; 속성 읽기: {_drawArg, _group}
        동작:
            그룹의 직접 자식 종류·연결 타일·타일 visible와 disposed·checkTile 결과를 검사한다.
            POI의 구·키 존재, 거리상 숨겨야 할 POI의 visible, POI와 직접 자식의 visible 일치, 표시 POI 키의 Map 존재를 검사한다.
            발견한 불일치는 로그를 남기고 false로 누적하며 showLog는 읽지 않는다.

    __$testTilesetCheck(showLog: boolean = false, tileset: VctrTile = this._rootTileSet) -> boolean
        의존:
            __GError__ — 불일치 로그; 함수: {__GError__()}
            U3dModelTilesLayer — 루트와 타일 판정; 함수: {checkTile()}; 속성 읽기: {_rootTileSet}
            U3dLayer — 검사 그룹; 속성 읽기: {_group}
        동작:
            각 자식에서 숨김·해제 상태와 그룹 포함 관계를 대조한다.
            표시 타일이면 메시 가시 상태와 표시 POI의 키·Map 존재도 대조한다.
            checkTile이 true인 자식은 부모도 해제된 경우를 제외하고 disposed를 오류로 본다.
            checkTile이 false인데 disposed가 아니어도 오류로 본다.
            모든 자식에 재귀하여 불일치 로그와 false를 누적한다.

    __$testVisibleMap(showLog: boolean = false) -> boolean
        의존:
            __GError__ — 오류 개수 로그; 함수: {__GError__()}
            __GInfo__ — 정상 개수 로그; 함수: {__GInfo__()}
        동작:
            각 Set에서 노드 visible이 true이거나 직접 자식 중 하나가 visible인 노드를 센다.
            개수가 1보다 많으면 오류 로그와 false를 누적한다.
            0개는 실패로 판정하지 않으며 showLog이면 정상 개수도 기록한다.

_parseVCTR(obj: ModelTileParserQueueItem) -> Promise<U3DTileset>
    인터페이스: 레이어를 this로 받아 콘텐츠 버퍼를 해석하며 resolve·reject 값은 타일이다. 공통 큐의 info.tile은 이 진입점에서 VctrTile이며 파서 결과는 points·batchTable 객체 또는 빈 타일의 undefined다.
    의존:
        deferredPromise — 완료 객체; 함수: {deferredPromise()}
        defined — 입력 판정; 함수: {defined()}
        UVctrParser — VCTR 파싱; 생성자: {new UVctrParser()}; 함수: {parse()}
        U3dModelTilesLayer — 세대 취소·영역 확인과 파서 참조; 함수: {isCancel(), checkTile()}; 속성 읽기·쓰기: {_parser}
        U3dLayer — 파서에 전달할 그리기 인자; 속성 읽기: {_drawArg}
    동작:
        obj의 updateId를 지역 값으로 잡고 취소·drawArg 부재·disposed·영역 이탈이면 타일로 reject한다.
        disposed와 영역 이탈에는 failMsg를 기록한다.
        파서가 없으면 이미지·높이·drawArg와 _font·_fontSize로 생성한다. [확인 Q-001]
        byteOffset 0과 타일·info.tileset을 전달하여 parse를 호출한다.
        성공 콜백에서 처음 잡은 세대의 취소와 결과 유무·영역을 다시 검사한다. 취소·결과 undefined/null·영역 이탈은 타일로 reject하며 영역 이탈에는 failMsg도 기록한다.
        result.points가 있으면 포인트 갱신과 등록 완료를 기다린다.
            완료 뒤 points.userData를 준비하고 batchTable이 정의된 경우에만 연결한다.
        result.points가 있는 경우 addVCTR 완료 후 boundingVolume이 없으면 계층에 볼륨을 만든다.
        result.points가 있는 경우 addVCTR 완료 후 _calcPosition의 동기 좌표 처리를 실행한 뒤 그 반환 Promise를 기다리지 않고 타일로 resolve한다.
        points가 없으면 타일로 즉시 resolve한다.
        벡터 파서와 포인트 갱신 실패는 원래 사유를 공통 파서 큐에 전달한다. 큐에서 파싱 오류를 한 번 기록하고 호출자에게 타일로 거부한다.
        비동기 대기 중 부모 requestState가 승계되어도 지역 updateId는 바뀌지 않는다. [확인 Q-004]

addVCTR(result: object, tile: VctrTile, updateId: number) -> Promise<void>
    인터페이스: 레이어를 this로 받아 points 갱신과 타일 등록을 연결한다.
    의존:
        deferredPromise — 완료 객체; 함수: {deferredPromise()}
        defined — 입력·갱신 결과 유무; 함수: {defined()}
        Vector3DTilePoints — 표시용 포인트 생성·갱신; 함수: {update()}; 속성 쓰기: {_level, _geometryError, _viewRatio}
        U3dModelTilesLayer — 완료 시점의 세대 취소 확인; 함수: {isCancel()}; 속성 읽기: {_viewRatio}
    동작:
        result나 tile이 없으면 값 없이 reject한다.
        points가 없으면 값 없이 resolve한다.
        points에 타일 level·geometricError와 레이어 viewRatio를 넣고 update를 호출한다.
        update 결과가 있으면 취소 여부를 검사하여 취소 시 deleteMesh 후 해당 타일로 reject한다.
        취소되지 않은 결과는 등록 함수로 전달한다.
        취소되지 않은 결과를 등록할 때 userData에는 기존 truthy 참조 또는 새 빈 객체를 대입하고 meshes에는 기존 truthy 배열 또는 새 빈 배열을 대입한다.
        결과에 _tileset·_tileLevel을 연결하고 타일의 meshes 배열에 추가한다.
        이 등록에서 타일 type은 vctr로 설정한다.
        refine이 없는 경우(null 또는 undefined)에만 refine을 REPLACE로 설정한다.
        update 결과가 없어도 resolve하며 update 실패는 원래 사유로 reject한다.

_calcPosition(object: Object3D, tile: VctrTile, info: object) -> Promise<void>
    인터페이스: 레이어를 this로 받아 좌표 참조를 기록하고 조건부 부모 방향 보정을 적용한다.
    의존:
        defined — 입력 판정; 함수: {defined()}
        deferredPromise — 완료 객체; 함수: {deferredPromise()}
        Coordinates — 좌표 변환; 함수: {transformPoint()}
        THREE.Vector3 — 중심 벡터; 생성자: {new Vector3()}
        U3dModelTilesLayer — 중심 영역 생성과 보조 박스 표시 설정; 함수: {createWorldBox(), isUseBox()}; 속성 읽기: {_groupComment}
        UDrawArg — 좌표계 변환; 함수: {getWorldToGeographic(), getGeographicToWorld()}
    동작:
        object.userData.rtcCenter가 있으면 사용하고 없으면 타일과 조상 transform 존재 여부를 검사한다.
        transform이 있으면 누적 행렬의 평행이동을 중심으로 사용한다.
        없으면 필요한 worldBox를 만들고 그 중심의 위경도·높이를 EPSG:4978로 변환한다.
        중심을 위경도 좌표계(EPSG:4326)와 월드 좌표(EPSG:3857)로 변환한다.
        object.userData와 info.tile에 geographic·google·epsg4978 참조를 기록하고 별도 world 벡터도 저장한다.
        object.position이 없을 때만 world 벡터를 position으로 설정한다.
        isUseBox이고 기존 boxHelper가 있으면 주석 그룹에 추가한다.
        같은 region·level 조건에서 부모 meshes가 없으면 needPositionUpdate를 true로 설정한다.
        마지막에 값 없이 resolve한 완료 객체를 반환한다.

_createVCTR(tile: VctrTile, object?: Object3D) -> void
    의존: defined — refine과 등록 객체의 정의 여부를 판정한다; 함수: {defined()}
    동작:
        userData와 meshes에 기존의 truthy 참조 또는 새 객체와 배열을 대입한다. 같은 호출에서 tile.type에 vctr를 대입한다.
        refine이 null 또는 undefined인 경우에만 REPLACE로 설정한다. object가 정의되었으면 소유 타일과 레벨을 _tileset과 _tileLevel에 기록하고 meshes에 추가한다.

_transformPoint(vector3: Vector3) -> Vector3Like
    의존: Coordinates — 좌표계 변환; 정적 함수: {transformPoint()}
    동작: EPSG:4978의 지구 중심 좌표를 EPSG:4326 경위도와 높이로 변환하여 반환한다.

_transformPoint3857(vector3: Vector3) -> Vector3Like
    의존: Coordinates — 좌표계 변환; 정적 함수: {transformPoint()}
    동작: EPSG:4978 좌표를 EPSG:3857 월드 좌표로 변환하여 반환한다.

isTransform(info: object) -> boolean
    의존: defined — 현재 타일과 조상 변환의 존재 판정; 함수: {defined()}
    동작: 현재 타일부터 부모 방향으로 검사하여 정의된 transform을 처음 만나면 true를 반환하고 루트까지 없으면 false를 반환한다.

traverseTransform(parentTile: VctrTile | null | undefined, result: Matrix4) -> Matrix4
    의존:
        defined — 부모와 변환 존재 판정; 함수: {defined()}
        THREE.Matrix4 — 조상 변환을 누적한다; 생성자: {new Matrix4()}; 함수: {fromArray(), multiplyMatrices()}
    동작:
        부모가 없으면 전달한 행렬을 그대로 반환한다. 현재 부모에 transform이 있을 때만 그 행렬을 앞에서 곱한 새 행렬로 바꾼다.
        상위 부모가 있으면 그 부모와 누적 행렬에 같은 절차를 적용한 뒤 결과를 반환한다.

computeTransform(info: object) -> Matrix4
    의존:
        defined — 변환 유무; 함수: {defined()}
        THREE.Matrix4 — 행렬 생성; 생성자: {new Matrix4()}
    동작:
        현재 타일 transform.elements를 복사하거나 단위행렬을 만든다.
        부모부터 루트 방향으로 순회하여 transform이 있는 조상의 행렬을 앞에서 곱한 새 행렬로 바꾼다.
        최종 누적 행렬을 반환한다.

_updateVCTRPoint(vctr: Object3D, tile: VctrTile, campos: Vector3) -> boolean
    의존: THREE.Sphere — POI 구 생성; 생성자: {new Sphere()}
    동작:
        레이어를 this로 받아 저장 _shpere가 없으면 _position과 반경 2로 만든다.
        isUpdateVCTRPoint가 true이면 addVisibleState 결과를 반환한다.
        아니면 removeVisibleState 후 false를 반환한다.

createBoundingVolume(tile: VctrTile | undefined) -> undefined
    의존:
        defined — 입력·볼륨 유무; 함수: {defined()}
        U3DTilesBoundingVolume — 타일 볼륨 생성; 생성자: {new U3DTilesBoundingVolume()}
    동작:
        타일이 없으면 끝낸다.
        boundingVolume이 없고 originBoundingValue가 있으면 공유 단위 inverseTileTransform과 undefined 타일 변환으로 볼륨을 만든다.
        자식이 있으면 각 자식에 재귀한다.

setVisiblePOI(poi: Object3D, visible: boolean = false) -> undefined
    동작:
        poi.visible을 지정 값으로 바꾸고 모든 자식에 재귀한다.

```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
