# U3dQuadModelTile 명세

> 상태: 구현 관찰 초안

## 1. 개요

`U3dQuadModelTile`은 `U3dQuadTile`을 상속하여 모델 타일의 탐색 범위와 갱신 거리를 판정한다. 지형 타일에서 찾은 중심 고도를 모델 경계에 반영하고, 모델 전용 상한으로 자식 탐색을 제어한다. 모델 타일들은 하나의 빈 메시를 공유하며, 실제 모델 레이어 자원의 해제는 앱의 레이어 목록에 위임한다.

주요 사용처는 `U3dQuadSet`의 모델 트리와 기반 타일의 자식 생성이다. 강제 모델 검색은 경계 상자와 모델 상한을 사용하고, 프레임 상태가 갱신·처분 대상을 수집한다.

## 3. 정규 자연어 수도코드

```spec
U3dQuadModelTile extends U3dQuadTile 클래스 정의

    isU3dQuadModelTile: boolean = true
        모델 타일 식별 표식

    static g_minLevel: number = 0
        모델 탐색 최소 레벨

    static g_maxLevel: number = 17
        소속 앱이 없을 때의 모델 탐색 상한

    static g_ratioModelTileMap: Record<number, number> = {10: 1, 11: 1, 12: 1, 13: 0.8, 14: 0.9, 15: 1, 16: 1.4}
        모델 레벨별 갱신 거리 배율

    static g_mesh: UMesh
        이름이 U3dQuadModelTile_Shared_Geometry인 빈 UBufferGeometry를 가진 공유 메시

    constructor(minx: number, maxx: number, miny: number, maxy: number, level: number, scene: UScene, drawArg: UDrawArg, type: string, parent: U3dQuadTile | undefined, startlevel: number, quadname: string, quadset: U3dQuadSet)
        의존:
            U3dQuadTile — 기반 타일 초기화; 생성자: {super()}
        동작:
            전달받은 인수로 기반 타일을 초기화한다.
            _classtype을 'U3dQuadModelTile', _type을 UDEF.TILE_TYPE.MODEL로 설정한다.

    searchTileHeight() -> number
        인터페이스: 반환: 유효한 지형 중심 고도, 기본 고도 0 또는 고도 준비를 기다릴 때 UDEF.TERRAIN_NO_DATA.
        의존:
            UDrawArg — 지형 캐시 조회와 소속 앱; 함수: {getTile()}; 속성 읽기: {_app}
            U3dApp — 적용할 고도 레이어 목록; 함수: {getInstanceHeightLayers()}
            U3dHeightLayer — 생존·가시 상태와 범위 및 레벨 판정; 함수: {getVisible(), isDisposed(), intersects3D()}; 속성 읽기: {_minlevel, _useMaxLevel, _maxlevel}
            U3dQuadModelTile — 부모 모델의 고도 조회 재정의; 함수: {searchTileHeight()}
            U3dQuadTile — 모델의 기반 상태와 지형 조회; 함수: {isDisposed(), isHeightLoaded()}; 속성 읽기: {_drawArg, _rlevel, _key, _parent, _rectangle3d, _centerZ}
        동작:
            최초 타일의 실제 레벨이 10 미만이면 0을 반환한다.
            조회 중인 타일에 그리기 인수가 없으면 0을 반환한다. 같은 키의 지형이 해제되지 않았고 고도 로딩을 마쳤으며 중심 고도가 유한하고 TERRAIN_NO_DATA가 아니면 그 고도를 반환한다.
            최초 타일에서 유효한 캐시 고도를 찾지 못하면 소속 앱의 고도 레이어 목록을 확인한다. 존재하는 목록에 표시 중이고 해제되지 않았으며 최소 레벨, 사용 중인 최대 레벨 및 교차 범위를 충족하는 레이어가 하나도 없으면 0을 반환한다.
            실제 레벨이 10 이상인 부모가 없으면 TERRAIN_NO_DATA를 반환한다. 부모에 조회 재정의가 있으면 부모를 수신자로 호출하여 결과를 반환한다. 기본 구현을 쓰는 부모에서는 고도 레이어의 적용 여부를 다시 판정하지 않고 캐시 조회를 계속한다.

    setMaxLevel(level: number) -> void
        의존:
            U3dQuadTile — 소속 앱의 문맥; 속성 읽기: {_drawArg}
            U3dApp — 앱별 모델 상한 설정; 함수: {setMaxQuadTreeLevel()}
        동작:
            _drawArg._app이 있으면 level과 MODEL 종류로 앱의 상한 설정을 호출한다.
            앱이 없으면 공용 g_maxLevel을 level로 교체한다.

    getMaxLevel() -> number
        의존:
            U3dQuadTile — 소속 앱의 문맥; 속성 읽기: {_drawArg}
            U3dApp — 앱별 모델 상한 조회; 함수: {getModelMaxLevel()}
        동작: _drawArg._app이 있으면 앱의 모델 상한을, 없으면 공용 g_maxLevel을 반환한다.

    boxPossible(box3: Box3) -> boolean
        의존:
            U3dQuadTile — 모델 공간 범위; 속성 읽기: {_rlevel, _boundingbox}
            Box3 — 검색 상자 교차 검사; 함수: {intersectsBox()}
        동작:
            실제 레벨이 g_minLevel 미만이거나 모델 상한 초과이면 false를 반환한다.
            그 밖에는 box3와 현재 _boundingbox의 교차 결과를 반환한다.

    getModelTileSize() -> number
        의존:
            U3dQuadTile — 모델 문맥; 속성 읽기: {_drawArg}
            defined — 그리기 인수 유무; 함수: {defined()}
            UDrawArg — 모델 갱신 거리 설정; 함수: {getRatioModelTileSize()}
        동작: _drawArg가 없으면 1을, 있으면 getRatioModelTileSize() 결과를 반환한다.

    updatePossible() -> boolean
        의존:
            defined — 그리기 인수와 경계 유무; 함수: {defined()}
            UDrawArg — 절두체·카메라 판정; 함수: {intersectsBox(), getCameraPosition()}
            U3dApp — 모델 탐색 카메라 오프셋; 함수: {getModelUpdateOffset()}
            U3dQuadTile — 모델 경계와 거리 판정; 함수: {getTileSize(), checkMode()}; 속성 읽기: {_drawArg, _boundingbox, _rlevel, _rsize, _zsize}; 속성 쓰기: {_centerZ, _center, _boundingbox, _sphere, distance_}
        동작:
            _drawArg 또는 _boundingbox가 없으면 false를 반환한다.
            지형 고도를 탐색하고 기본 고도 0을 포함하여 유한하며 TERRAIN_NO_DATA가 아닌 결과를 _centerZ, _center.z와 _sphere.center.z에 반영한다. 경계 상자의 최대 z는 _zsize + 고도, 최소 z는 그 음수로 설정한다. 값이 유효하지 않거나 고도 준비를 기다리면 이전 경계를 유지한다.
            실제 레벨이 g_minLevel 미만이거나 모델 상한 이상이면 false를 반환한다.
            경계 상자가 절두체와 교차하지 않으면 false를 반환한다.
            현재 레벨의 배율 또는 1에 모델 타일 크기 또는 기반 타일 크기 + 0.6을 곱하고 _rsize를 곱해 갱신 거리를 계산한다.
            앱의 모델 오프셋으로 카메라 위치를 구하고 checkMode(this)가 참이면 임시 카메라의 z를 0으로 설정한다.
            경계 상자까지의 거리를 distance_에 저장하고 갱신 거리 이하이면 true, 초과이면 false를 반환한다.

    getHeightAtPoint(x: number, y: number) -> number
        의존:
            U3dMessage — 미지원 높이 알림; 함수: {info()}
        동작: NOT__SUPPORTED_HEIGHT 알림을 기록하고 300을 반환한다. x와 y는 계산에 사용하지 않는다.

    override update(drawArg: UDrawArg | undefined = this._drawArg, frameState: UFrameState, force: boolean = false, box3?: Box3) -> false | void
        의존:
            defined — 그리기 인수 유무; 함수: {defined()}
            UDrawArg — 검색 수 관리; 함수: {plusSearchTileCount(), minusSearchTileCount()}
            U3dQuadTile — 모델 탐색 상태와 자식 계산; 함수: {computeChildren()}; 속성 읽기: {_drawArg, _disposed, _rlevel, _childTiles}; 속성 쓰기: {_childTiles}
            UFrameState — 프레임 작업 수집; 함수: {addUpdate(), addDispose()}
        동작:
            drawArg가 없거나 이미 해제된 타일이면 false를 반환한다.
            drawArg의 검색 수를 증가시키고 아래 처리를 try/finally로 감싸 성공·실패 뒤 검색 수를 감소시킨다.
            갱신 가능 여부를 판정한다. box3가 있고 실제 레벨이 모델 상한 미만이면 상자 교차 여부도 판정한다.
            둘 중 하나가 참이면 저장된 _drawArg와 모델 종류로 자식을 계산하고 현재 타일·force·box3를 프레임 갱신 대상으로 추가한다.
            각 자식의 update()에 호출 인수 drawArg·frameState·force·box3를 전달하여 갱신한다.
            둘 다 참이 아니면 기존 자식 배열을 비우고 현재 타일을 프레임 처분 대상으로 추가한다.
            예외는 검색 수 복원 뒤 호출자에게 전파하고, 정상 갱신은 반환값이 없다.

    override dispose(callback?: (tile: U3dQuadTile) -> void) -> void
        의존:
            defined — 처분 사유와 캐시 항목 유무; 함수: {defined()}
            U3dQuadTile — 자식·작업·이벤트 정리; 함수: {_disposeChildren(), _notifyDispose(), removeEventListenerAll(), clearWaitWork(), clearEndWork(), setInitialized()}; 속성 읽기: {_drawArg, _key, _disposed, _disposeCause}; 속성 쓰기: {_disposed, _disposeCause, _processed, _worked, _workState, _mesh, _parent}
            UDrawArg — 모델 타일 캐시; 함수: {getTile(), removeTile()}
            ULayerList — 모델 레이어 해제; 함수: {disposeModelTile()}
        동작:
            이미 _disposed이면 아무 작업 없이 반환한다. 처분 사유가 없으면 DISPOSE로 설정한 뒤 _disposed를 true로 바꾼다.
            오류 목록을 만들고 자식 우선 해제를 호출한다. 처분 알림과 이벤트 제거 뒤 _processed와 _worked를 NONE으로 설정한다.
            캐시에 타일이 없거나 캐시 항목이 자신이면 자신의 모델 키를 제거한다. 같은 키의 다른 타일은 보존하며 조회·제거 오류는 목록에 모은다.
            대기 작업과 종료 작업을 각각 정리하고 각 오류를 모은 뒤 _workState를 삭제한다.
            소속 앱의 레이어 목록에 모델 타일 해제를 요청하고 오류를 모은다. _mesh 참조를 끊고 초기화 상태를 false로 설정하며 오류를 모은다. 공유 메시 자체는 해제하지 않는다.
            callback이 함수이면 현재 타일로 호출하고 오류를 모은 뒤 _parent 참조를 끊는다.
            오류가 하나면 원래 오류를, 여러 개면 errors 배열을 가진 새 오류를 던진다. 자식 해제·처분 알림·이벤트 제거 자체의 예외는 이 메서드의 개별 catch로 감싸지 않는다.

    createMesh() -> boolean
        의존:
            U3dQuadTile — 경계와 초기화 상태; 함수: {setInitialized()}; 속성 읽기: {_boundingbox, _zsize}; 속성 쓰기: {_boundingbox, _mesh}
        동작:
            경계 상자 최소·최대 z가 같으면 최대 z를 _zsize, 최소 z를 -_zsize로 설정한다.
            _mesh에 공용 g_mesh를 지정하고 초기화 완료로 설정한 뒤 true를 반환한다.

    distanceToCameraPosition(useSphere: boolean = false, position?: Vector3) -> number
        의존:
            U3dQuadTile — 모델 문맥과 공간 경계; 속성 읽기: {_drawArg, _sphere, _boundingbox}
            defined — 카메라 위치 유무; 함수: {defined()}
            UDrawArg — 카메라 위치; 함수: {getCameraPosition()}
            U3dApp — 모델 탐색 카메라 오프셋; 함수: {getModelUpdateOffset()}
            Sphere — 구 경계 거리; 함수: {distanceToPoint()}
            Box3 — 상자 경계 거리; 함수: {distanceToPoint()}
        동작:
            position이 없으면 모델 오프셋을 적용한 카메라 위치를 구하고, 그 결과도 없으면 0을 반환한다.
            useSphere가 참이고 _sphere가 있으면 구 경계까지의 거리를 반환하고, 그 밖에는 경계 상자까지의 거리를 반환한다.
```

## 4. 공통 처리 기준과 제약

```spec
모델 탐색 상한은 앱의 모델 설정을 사용한다. 상자 교차 판정은 상한 레벨을 포함하지만 일반 갱신·자식 탐색은 상한 레벨에서 중단한다. 지형 탐색 상한과 모델 탐색 상한은 별도 설정이다.

카메라 거리 계산은 모듈의 임시 Vector3를 재사용한다. 공유 메시와 레벨 기본값·배율 표는 클래스 정적 상태이며, 인스턴스 해제는 공유 메시를 처분하지 않는다.

지형 중심 고도는 최초 타일의 캐시를 우선한다. 최초 타일에 적용할 레이어가 없으면 평면을 사용하고, 적용 가능한 레이어가 있으면 실제 레벨 10 이상인 부모의 캐시도 탐색한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
