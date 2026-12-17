# UAnalyRoad 명세

> 상태: 구현 관찰 초안

## 1. 개요

도로의 클릭 입력·끝점 편집·기즈모 이동·선택·병합과 교차로 갱신을 앱에 연결하는 분석 클래스다. 직접 그린 도로의 가까운 양 끝이 마주 보면 교차로를 판정하기 전에 연결부를 만든다. 도로 형상·차선·라벨 생성은 U3dRoadExtension에 맡기며 이 분석은 도로 목록과 입력 모드를 관리한다. 개별 도로의 차로·접합·교차 정보를 조회하고, 전체 도로망을 버전 1 JSON으로 저장할 객체를 만들거나 해당 객체에서 복원한다.

- 책임 범위: 도로 생성 설정·복원·저장, 노면 표시 두께와 교차로 방식의 공통값 조절 및 도로별 설정 보존, 앱 이벤트 등록과 해제, 선택·편집 상태, 격자 안내와 그룹 연결, 같은 높이의 교차 영역에서 노면 소유 결정·차선 분할 및 병합 결과 반영.
- 주요 동작 방식: 입력 모드에 따라 click·dblclick·mousemove를 등록하고 앱의 지형 위치를 도로에 전달한다. 교차로 계산은 동기 실행한 뒤 완료된 Promise를 반환하며 병합은 하위 생성 완료를 기다린다.
- 주요 사용처와 연계 대상: U3dApp의 Road 분석 생성, UAnaly, U3dRoadExtension, UGizmoControls, Three.js 및 OpenLayers·JSTS의 도형 교차.

## 3. 정규 자연어 수도코드

```spec
UAnalyRoad extends UAnaly 클래스 정의
    의존: UAnaly — 분석 기반 기능; 상속: {UAnaly}

    static OPT_KEYS: Array<string> = 부모 OPT_KEYS와 'name', 'drawStopLine', 'intersectionMode', 'scale', 'rotation'
        의존: UAnaly — 부모 옵션 키; 속성 읽기: {OPT_KEYS}
        생성 옵션을 정본 키로 읽기 위한 목록이다.
    name: string = 'Road'
    color: ColorRepresentation
        기즈모 이동 기준 구의 색상이며 생성자에서 값을 설정하지 않는다.
    _mouseMoveId, _controlId: string | undefined
    _layer: U3dVectorLayer | undefined = undefined
    _eventKeys: Array<{type: string, id: string | null}> = 빈 배열
    _selected: U3dRoadExtension | Mesh | Array<U3dRoadExtension> | undefined = undefined
    #restoreHighlight: function() -> void | undefined
        선택 직전 머터리얼 색과 불투명도를 복원할 콜백이다.
    _editMode: string = 'translate'
    _control: UGizmoControlsEx | undefined = undefined
    _controlObj: Mesh | undefined
    _road: U3dRoadExtension | undefined = undefined
    _roads: Array<U3dRoadExtension> = 빈 배열
    #autoConnections: Map<U3dRoadExtension, Array<UAnalyRoadJoinEnd>> = 빈 맵
        직접 그린 도로에 추가한 연결부별로 원래 중심선 끝 구간의 점들과 접합할 위치를 보관한다.
    _intersections: Array<{line: Object3D, points: Array<GeoPosition>}> = 빈 배열
    _isDrawStopLine: boolean = true
    #intersectionMode: 'signal' | 'priority' = 'signal'
        교차하는 두 도로 모두 개별 방식을 지정하지 않았을 때 적용하는 공통 방식이다.
    #lineWidthScale: {value: number} = {value: 1}
        개별 두께를 지정하지 않은 도로와 연결부의 윗면에 적용할 공통 배율이다.
    _roadGroup, _absorptionGroup, _roadLineGroup: UGroup
    _roadColor: string = '#000000'
    _roadLine: number = 1
    _roadWidth, _roadHeight: number = 10
    _scale: Vector3Like = {x: 1, y: 1, z: 1}
    _rotation: Vector3Like = {x: 0, y: 0, z: 0}
    _endPoi, _startPoi: Object3D | undefined = undefined
    _poiGroup: UGroup
    _layerMap: Record<string, unknown> = 빈 객체
    _editPointGroup: Array<Object3D> = 빈 배열
    _roadImageUrl: string | undefined
    _grid: Mesh | undefined
    _isGizmoMouseUp: boolean = false
        입력·편집·공유 그룹 상태다. 밑줄 필드와 원본 목록은 쓰기를 차단하지 않는다.

    constructor(opt: UAnalyRoadCO = {})
        의존:
            UAnaly — 기반 초기화; 생성자: {new UAnaly()}; 속성 읽기: {_scene}
            defaultValue — undefined 기본값; 함수: {defaultValue()}
            normalizeOptionKeys — 생성 옵션 키; 함수: {normalizeOptionKeys()}
            UGroup — 도로·병합·차선·POI 그룹; 생성자: {new UGroup()}
        동작:
            옵션 없이 부모를 초기화한다. opt가 truthy이면 실제 생성 클래스의 OPT_KEYS로 키를 정규화하며 필요한 경우에만 객체를 복사하고 값의 원본 참조를 유지한다. 명시적인 null은 이후 이름 읽기에서 기존대로 예외가 발생한다.
            name이 undefined이면 'Road', drawStopLine이 undefined이면 true를 저장하며 scale·rotation은 입력 원본 또는 선언한 기본 객체를 사용한다.
            도로·이벤트·편집점 목록과 선택·진행 중 도로를 초기화하고 편집 모드를 translate로 설정한다. 도로 그룹 이름을 roadMeshGroup, 장면 이름을 analyRoad로 설정한다.
            drawStopLine을 _isDrawStopLine에 저장한다. intersectionMode가 undefined이면 기본 신호 방식을 유지하고 값이 있으면 검사하여 설정한다. 지원하지 않는 문자열에는 RangeError, 그 외 타입에는 TypeError가 발생한다.
            scale·rotation은 상태로 보관하며 이 클래스의 생성·편집 처리에서 추가로 적용하지 않는다.

    override setApp(app: U3dApp) -> this
        의존: UAnaly — 앱 연결; 함수: {setApp()}
        동작: 부모 setApp(app)을 실행하고 자신을 반환한다.

    override active() -> this
        의존:
            UAnaly — 활성 상태와 주석 장면; 함수: {active()}; 속성 읽기: {_sceneComment}
            Object3D — POI 그룹 연결; 함수: {add()}
        동작: 부모 active()를 실행하고 주석 장면이 있으면 POI 그룹을 추가한 뒤 자신을 반환한다.

    override deactive() -> this
        의존:
            UAnaly — 비활성·앱 연결; 함수: {deactive()}; 속성 읽기: {_isActive, _app}
            U3dRoadExtension — 편집점 상태; 속성 읽기·쓰기: {_editPoints.visible}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
            defined — 존재 판정; 함수: {defined()}
        동작:
            진입 시 _isActive가 falsy이면 자신을 반환한다.
            진입 시 _isActive가 truthy이면:
                부모 deactive()를 실행한 뒤 입력 등록과 기즈모를 해제하고 선택을 복원·해제한다.
                각 도로의 정의된 편집점 그룹을 숨기고 앱 갱신을 요청한 뒤 자신을 반환한다. 진행 중 도로를 확정하거나 도로 목록을 비우지는 않는다.

    setLayer(layer: U3dVectorLayer | undefined) -> this
        동작: layer 원본을 저장하고 자신을 반환한다.

    getLayer() -> U3dVectorLayer | undefined
        동작: 현재 레이어 원본 또는 undefined를 반환한다.

    setRoadImage(url: string) -> this
        동작: 이후 생성할 도로의 이미지 주소를 저장하고 자신을 반환한다. 기존 도로는 다시 설정하지 않는다.

    setLineWidthScale(scale: number) -> this
        인터페이스: scale은 중앙선·차로 구분선·가장자리선·정지선의 기본 두께에 곱할 0.5 이상 2 이하의 배율이다.
        의존:
            UAnaly — 연결한 앱; 속성 읽기: {_app}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            숫자가 아니면 TypeError, 유한하지 않거나 범위를 벗어나면 RangeError를 던지고 기존 배율을 유지한다.
            같은 배율이면 즉시 자신을 반환한다.
            공유 객체의 value를 바꿔 개별 배율이 없는 현재 도로와 이후 생성할 도로에 적용한다. 차로 폭과 도로 기하를 유지하고 연결한 앱에 화면 갱신을 요청한 뒤 자신을 반환한다.

    getLineWidthScale() -> number
        동작: 이 분석에서 공유하는 현재 두께 배율을 반환한다.

    setIntersectionMode(mode: 'signal' | 'priority') -> this
        인터페이스: signal은 모든 진입 방향에 정지선을 두는 신호 방식이고 priority는 부도로 진입부에만 정지선을 두는 주도로 우선 방식이다. drawStopLine이 false이면 양쪽 방식 모두 정지선을 그리지 않는다.
        의존:
            UAnaly — 연결한 앱; 속성 읽기: {_app}
            U3dRoadExtension — 교차 윤곽을 재사용한 노면 교체; 함수: {_refreshIntersectionMode()}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            문자열이 아니면 TypeError, 지원하지 않는 문자열이면 RangeError를 던진다. 기존 방식과 도로를 유지한다.
            같은 방식이면 즉시 자신을 반환한다.
            #intersectionMode를 교체하고 등록한 각 도로에 교차로 표시 갱신을 요청한다. 개별 방식, 진행 중인 그리기와 편집점, 교차 판정용 선을 유지한다.
            양쪽 도로 모두 개별 설정이 없을 때 공통 방식을 적용한다. 한쪽만 지정하면 그 방식을 따르고 양쪽이 서로 다른 방식을 지정하면 신호 방식을 적용한다.
            연결한 앱에 화면 갱신을 요청하고 자신을 반환한다. 이후 생성할 도로에도 같은 기준을 적용하며 clearRoad()로 공통 방식을 초기화하지 않는다.

    getIntersectionMode() -> 'signal' | 'priority'
        동작: 분석의 공통 교차로 표시 방식을 반환한다.

    getSelected() -> U3dRoadExtension | Mesh | Array<U3dRoadExtension> | undefined
        동작: 현재 선택 원본을 반환한다. 모드에 따라 도로·편집점·병합 선택 배열이며 선택 전에는 undefined다.

    setSelect(active: boolean) -> this
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 클릭 등록; 함수: {on()}
        동작:
            입력·기즈모를 해제하고 진행 중 도로를 확정한다.
            active가 falsy이면 선택을 복원·해제한다.
            active가 truthy이면 선택 콜백을 이 객체에 bind하여 click에 등록하고 키를 저장한다. 분석 활성화는 호출하지 않는다. 자신을 반환한다.

    removeClickedRoad() -> this
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 클릭 등록; 함수: {on()}
        동작:
            입력·기즈모를 해제하고 진행 중 도로를 확정한다.
            클릭 제거 콜백을 bind하여 등록·보관하고 자신을 반환한다.

    override clear() -> this
        의존: UAnaly — 기반 정리; 함수: {clear()}
        동작:
            부모 clear()를 먼저 실행한다.
            입력·기즈모 해제, 진행 도로 확정, 모든 도로 정리, 선택 정리를 순서대로 실행하여 자신을 반환한다. 내부 정리 호출의 중복도 실행하며 어느 단계든 동기 예외는 전파한다.

    clearSelect() -> this
        동작: 저장한 복원 콜백이 있으면 실행하고 복원 콜백과 선택을 undefined로 비운 다음 자신을 반환한다.

    removeRoad(road: U3dRoadExtension) -> this
        의존:
            defined — 입력·기즈모 존재; 함수: {defined()}
            UAnaly — 장면; 속성 읽기: {_scene}
            Object3D — 메시·편집점 그룹 분리; 함수: {remove()}
            U3dRoadExtension — 도로 표시 분리와 교차·접합 복원; 함수: {removeLabel(), removeNodes(), removeEditPoints(), _hasIntersections(), _isConnectedTo(), _detachConnections(), _resetIntersections()}; 속성 읽기: {_isAbsorption}
        동작:
            road가 null·undefined이면 자신을 반환한다. 메시가 truthy이면 도로 그룹에서 제거한다.
            이 도로 또는 그 그룹에 속한 편집점 메시가 선택되어 있으면 해제한다.
            편집점 그룹이 있으면 그 자식을 전역 편집 목록에서 빼고 그룹을 장면에서 분리한다. 라벨·노드·편집점을 정리한 다음 같은 도로 원본을 목록에서 찾아 제거한다.
            목록에서 제거하면 교차 이력과 직접 접합된 이웃을 기록하고 접합을 해제한다. 일반 도로를 지우면 그 도로에 직접 붙은 자동·수동 연결부도 제거한다. 수동 연결부는 남은 도로의 편집점을 다시 등록하고 자동 연결부는 원래 끝 구간까지 복원한다.
            교차 이력이 있으면 제거한 도로의 선과 면을 복원한다. 교차 이력이 있거나 자동 연결부를 복원했으면 나머지 도로의 교차를 다시 계산한다.
            road가 정의되어 있고 _controlObj가 정의되어 있으면 기즈모를 해제한다.
            도로·메시 자원을 dispose하지 않고 자신을 반환한다.

    getRoadInfo(road: U3dRoadExtension) -> UAnalyRoadInfo | undefined
        의존:
            U3dRoadExtension — 차로 설정과 접합·교차 대상 조회; 함수: {_getRoadRelations(), isVisibleLabel()}; 속성 읽기: {name, _isAbsorption, line, width, height, color, lineWidthScale, intersectionMode, mesh, _isTRoad, origin, center, _roadImageUrl, _imageTinted, poi}
            U3dPOI — 도로명 라벨의 월드 위치; 속성 읽기: {_position}
            U3dApp — 월드 좌표를 위경도와 실제 높이로 변환; 함수: {vector3ToGeoGraphic()}
            THREE.Vector3 — 메시 이동량과 표시 위치 계산; 함수: {clone(), sub(), add()}
        동작:
            도로가 없거나 현재 입력 중이거나 등록 목록에 없으면 undefined를 반환한다. 해당 도로의 연결 상대와 교차 도로 이름을 받아 사용한다.
            일반 도로는 메시 위치에서 첫 중심점을 뺀 이동량을 원점과 중심선의 각 점에 더해 위경도 좌표로 복사한다. 점이나 중심선이 없으면 빈 배열을 쓴다. 연결부는 두 배열을 비운다.
            자동 연결부의 끝마다 상대 도로 이름과 접합한 끝이 일치하는 항목에 상대 도로 이동량을 반영한 원래 끝 구간을 복사한다.
            이름과 종류, 편도 차로 수, 편도 폭을 차로 수로 나눈 폭, 단면 간격, 표시와 T자 보정 여부, 좌표와 연결·교차 정보를 새 객체로 반환한다. 노면 색상은 선택 강조를 제외한 값이며 개별 차선 배율을 사용하지 않으면 해당 값은 null이다.
            intersectionMode에는 이 도로에 지정한 개별 방식만 담고 미지정이면 null을 반환한다. 상대 도로에 따라 달라지는 교차 지점별 적용 결과는 저장하지 않는다.
            노면 이미지 주소가 있으면 주소와 노면 색상 적용 여부를 담는다. 라벨이 있으면 메시 이동량을 더하지 않고 라벨 자체의 월드 위치를 위경도와 높이로 복사하여 표시 여부와 함께 담는다.

    override save() -> UAnalyRoadNetwork
        동작:
            도로를 입력 중이면 오류를 던진다. 도로 목록 순서대로 정보를 모아 버전 1, 공통 교차로 방식, 정지선 사용 여부와 두께 배율을 함께 담는다.
            불러오기와 같은 형식·연결 관계·단면 수 검사를 거쳐 JSON으로 변환할 수 있는 객체를 반환한다.

    override load(data: UAnalyRoadNetwork) -> Promise<this>
        의존:
            UAnaly — 현재 앱과 분석 장면; 속성 읽기: {_app, _scene}
            U3dRoadExtension — 라벨 복원, 실패 시 자원 정리와 성공 시 분석 변경; 함수: {setLabel(), hideLabel(), removeLabel(), _detachConnections(), removeEditPoints(), removeAllLine()}; 속성 읽기: {mesh, _editPoints, geometry, material}; 속성 쓰기: {dispatcher}
            THREE — 임시 기하·텍스처·재질 해제 및 장면 등록; 함수: {BufferGeometry.dispose(), Texture.dispose(), Material.dispose(), Object3D.add()}
            U3dApp — 라벨 좌표 변환과 화면 갱신; 함수: {geographicToVector3(), setUpdateDate()}
        동작:
            앱이 없거나 도로 입력 중이면 거절한다. 전달된 도로망을 검사하고 기존 목록 참조와 순서대로 복사한 도로 참조를 보관한다.
            저장된 정지선 여부와 공통 교차로 방식으로 임시 도로 분석을 만들어 같은 앱과 저장된 두께 배율을 설정한다. 활성 장면에 연결하지 않고 복원을 기다린다.
            복원 직후 기존 목록의 참조·길이·각 자리의 도로가 달라졌거나 도로 입력 중이면 취소한다.
            위치가 저장된 라벨만 월드 좌표로 변환하여 도로 이름으로 등록하고 표시 여부가 false이면 숨긴다.
            복원 실패 또는 취소 시 임시 라벨과 접합을 제거하고 편집점·논리 선·기하·재질을 해제한 뒤 원래 오류로 거절한다. 두 윗면이 공유하는 임시 텍스처는 한 번만 해제한다.
            준비가 끝나면 이전 입력·선택과 목록을 비운다. 임시 분석의 표시 설정, 자동 연결 복원 자료, 도로 및 편집점 목록을 넘겨받는다.
            각 도로의 dispatcher를 현재 분석으로 바꾸고 메시를 도로 그룹에 넣는다. 편집점 그룹과 도로 그룹을 장면에 추가하고 화면 갱신을 요청한 뒤 자신으로 이행한다.

    #validateNetwork(data: UAnalyRoadNetwork)
        의존: U3dApp — 저장된 접합 위치의 월드 좌표 변환; 함수: {geographicToVector3()}
        동작:
            버전 1, 도로 배열, signal 또는 priority, 불리언 정지선 설정과 유한한 0.5 이상 2 이하 두께 배율을 요구한다. 조건이 맞지 않으면 TypeError를 던진다.
            공백뿐인 이름과 중복 이름을 거부한다. 도로별 종류, 양의 안전한 정수 차로 수, 유한한 양의 폭과 단면 간격, 유한한 편도 폭, 표시·T자 보정 여부와 연결·교차 배열을 검사해 이름별로 모은다.
            도로의 color를 지정하면 # 뒤에 16진수 여섯 자리가 오는 문자열이어야 한다. 도로별 lineWidthScale은 생략하거나 null을 쓸 수 있고, 수치를 지정하면 0.5 이상 2 이하의 유한한 수여야 한다. 조건에 맞지 않으면 TypeError를 던진다.
            이미지 주소를 지정하면 공백뿐인 값이 아닌 문자열이어야 한다. 이미지에 노면 색을 적용할지는 주소가 있을 때만 불리언으로 지정하며 위반하면 TypeError를 던진다.
            라벨 위치와 표시 여부는 함께 생략하거나 유효한 위경도 좌표와 불리언으로 함께 지정한다. 조건에 맞지 않으면 TypeError를 던진다.
            도로별 intersectionMode는 생략하거나 null, 'signal', 'priority' 중 하나를 지정할 수 있다. 그 외의 값이면 TypeError를 던진다.
            일반 도로의 입력점과 중심선은 각각 두 점 이상이어야 한다. 각 경도는 절댓값 180 이하, 위도는 절댓값 90 미만인 유한한 수이며 높이는 생략하거나 유한한 수여야 한다. 연속한 점의 경위도가 같으면 거부한다.
            일반 도로의 편도 차로 수와 중심선 점 수의 곱이 100000을 넘으면 RangeError를 던진다.
            교차 대상은 자신을 제외한 등록 이름이어야 한다. 연결부는 입력점과 중심선을 비우고 시작·끝에 서로 다른 두 일반 도로를 같은 연결 방식으로 지정해야 한다.
            각 연결의 대상·연결부 종류, 양쪽 끝 구분과 상대 차로 수·폭을 대조한다. 연결부는 상대의 접합 기록이 필요하며 자동 연결이면 원래 끝 구간이 한 점 이상이어야 한다. 일반 도로는 같은 연결부를 중복 기록할 수 없으며 양쪽 끝과 연결 방식이 연결부에 기록된 값과 맞아야 한다. 불일치하면 TypeError를 던진다.
            연결부에 지정된 양쪽 도로의 중심선 끝점을 월드 좌표로 바꿔 단면 수를 검사한다. 상대 도로나 앱이 없으면 오류를 던진다.

    #validateConnectionSize(info: UAnalyRoadInfo, start: WorldPositionVector3, end: WorldPositionVector3) -> void
        의존: THREE.Vector3 — 양쪽 접합점 사이 거리 계산; 함수: {distanceTo()}
        동작:
            끝점 사이 거리에 양쪽 편도 폭을 더하고 큰 쪽의 편도 차로 수를 곱한다. 수동 연결이면 이 값을 연결부 단면 간격으로 나눈다.
            추정값이 유한하지 않거나 100000을 넘으면 RangeError를 던진다.

    #restoreNetwork(records: Array<UAnalyRoadInfo>) -> Promise<void>
        의존:
            U3dApp — 입력점·중심선·분리용 좌표 변환; 함수: {geographicToVector3()}
            U3dRoadExtension — 도로 생성과 형상·이미지 복원; 생성자: {new U3dRoadExtension()}; 함수: {setColor(), setLineWidthScale(), setIntersectionMode(), hide(), update(), createAbsorption(), setRoadImage()}; 속성 읽기: {origin, center, length, color}; 속성 쓰기: {coordinates, origin, center, length, _isTRoad}
            THREE.Vector3 — 입력 거리 계산; 함수: {distanceTo()}
        동작:
            이름·폭·차로 수·단면 간격과 연결부·자동 여부를 적용해 등록 순서대로 도로를 생성한다. 숨김 상태, 노면 색상과 개별 배율을 복원하며 색상과 배율을 지정하지 않은 도로는 기본 회색과 공통 배율을 사용한다.
            도로별 intersectionMode가 'signal' 또는 'priority'이면 교차 영역 계산 전에 복원한다. null이거나 생략한 경우에는 해당 도로의 개별 방식을 지정하지 않는다.
            일반 도로는 입력 좌표를 복사하고 원점과 접합 조정이 끝난 중심선을 각각 월드 좌표로 바꾼다. 원점 사이의 누적 길이와 T자 보정 여부를 설정한 뒤 지형을 반영해 형상을 갱신한다.
            연결부마다 시작·끝 상대 도로를 이름으로 찾고 지정한 끝의 현재 중심점과 분리용 원본 좌표를 구한다. 지형 반영으로 높이가 달라질 수 있어 현재 중심점으로 단면 수를 다시 검사한다.
            저장된 양쪽 끝으로 연결부를 생성하고 완료를 기다린다. 자동 연결은 원래 끝 구간과 현재 접합점을 별도로 보관한다. 모든 연결이 끝나면 전체 교차를 다시 판정하고 접합되지 않은 끝에 편집점을 등록한다.
            이미지 주소가 있는 도로와 연결부는 순서대로 이미지 적용을 기다린다. 원색을 기본으로 사용하고 imageTinted가 true이면 저장한 노면 색상을 다시 적용한다.
            이미지 적용에 실패하면 원래 오류로 거절하며 실패 사유가 없으면 해당 도로 이름을 포함한 오류를 전달한다.

    setRoad(options: object | Array<object>) -> this
        의존:
            defined — 존재 판정; 함수: {defined()}
            defaultValue — undefined 기본값; 함수: {defaultValue()}
            UAnaly — 앱·장면; 속성 읽기: {_app, _scene}
            U3dRoadExtension — 생성·복원·정렬; 생성자: {new U3dRoadExtension()}; 함수: {setCoordinates(), sortLineAndMesh()}
            Object3D — 그룹 연결; 함수: {add()}
            __GError__ — 후속 실패; 함수: {__GError__()}
        동작:
            options가 null·undefined이면 자신을 반환한다.
            options가 정의되어 있고 options가 Array이면 forEach 콜백에서 순서대로 각 원소에 setRoad()를 호출하며 완료를 기다리는 비동기 처리는 없다.
            단일 객체의 positions가 falsy이거나 두 개 미만이면 자신을 반환한다. 차로 하나의 폭 width, 편도 차로 수 line, height, imageUrl이 undefined인 경우에만 각각 현재 생성 기본값으로 대체한다.
            road 접두사 이름, type=road, 앱·dispatcher, 공유 두께 배율 객체와 설정으로 도로를 생성한다. 좌표를 설정하고 목록에 추가한 뒤 truthy 메시를 도로 그룹에 넣고 그룹을 장면에 연결한다. 편집점을 등록한다.
            새 도로의 교차 갱신 성공 후 그 시점의 모든 도로를 정렬하는 후속 작업을 등록한다. 비동기 실패·정렬 예외는 3060042에 기록한다. 도로 생성·교차 진입의 동기 예외는 전파하며 자신은 후속 완료 전에 반환한다.

    setDrawGridImage(url: string, opacity?: number) -> Promise<void>
        의존:
            defined — 존재 판정; 함수: {defined()}
            defaultValue — undefined 기본값; 함수: {defaultValue()}
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            THREE.TextureLoader — 이미지 요청 객체; 생성자: {new TextureLoader()}
            THREE.MeshBasicMaterial — 격자 표시; 생성자: {new MeshBasicMaterial()}
            THREE.PlaneGeometry — 격자 형상; 생성자: {new PlaneGeometry()}
            THREE.Mesh — 격자 메시; 생성자: {new Mesh()}
            TextureLoader — 이미지 요청; 함수: {load()}
            UAnaly — 주석 장면; 속성 읽기: {_sceneComment}
            Object3D — 장면 연결·행렬; 함수: {add(), updateMatrixWorld()}
        동작:
            URL이 null·undefined이면 문자열 이유로 거절한 Promise를 반환한다.
            TextureLoader로 이미지를 요청하며 로딩 실패 콜백에서 문자열 거절을 시도한다. 생성된 map으로 DoubleSide 머터리얼과 1×1 평면을 만든다. geometry·mesh가 정의되지 않은 검사 경로도 문자열로 거절한다.
            depthWrite=false, transparent=true, opacity는 undefined일 때만 1, visible=false로 구성하고 행렬을 갱신한다. _grid를 교체하여 주석 장면이 있으면 추가한 뒤 값 없이 성공한다.
            이미지 로딩 완료를 기다리지 않으므로 늦은 오류는 이미 성공한 Promise를 바꾸지 않는다. 기존 격자·자원은 제거하지 않으며 동기 구성 예외는 호출 지점으로 전파한다.

    gridShow(isShow?: boolean) -> this
        의존: defined — 격자·입력 존재; 함수: {defined()}
        동작: 격자가 null·undefined이면 자신을 반환한다. isShow가 null·undefined이면 true로 대체하여 visible에 저장하고 자신을 반환한다.

    editPosition() -> this
        의존:
            defined — 선택·기즈모 존재; 함수: {defined()}
            THREE.SphereGeometry — 이동 기준 형상; 생성자: {new SphereGeometry()}
            THREE.MeshToonMaterial — 이동 기준 표시; 생성자: {new MeshToonMaterial()}
            THREE.Mesh — 이동 기준 메시; 생성자: {new Mesh()}
            U3dRoadExtension — 중심 조회; 함수: {getRoadCenter()}
            UGizmoControls — 편집 연결; 함수: {setMode(), attach()}
            UAnaly — 장면·주석 장면; 속성 읽기: {_scene, _sceneComment}
            Object3D — 연결·분리; 함수: {add(), remove()}
        동작:
            선택이 도로가 아니거나 도로의 월드 중심을 구할 수 없으면 자신을 반환한다. 도로의 중심을 구한 뒤 활성화한다.
            _control이 정의되어 있지 않으면 기즈모를 생성한다. 생성 후에도 없으면 자신을 반환한다.
            현재 모드를 설정하고 기존 기준 객체가 있으면 장면에서만 분리한다. 반지름 10·분할 64×32 구를 현재 color의 머터리얼로 새로 만들어 도로 중심의 복사본을 userData.initialPosition에 저장하고 그 위치에 둔 뒤 숨긴다.
            기준 구를 장면에 추가하고 기즈모를 attach한다. 기즈모를 장면에 먼저 추가한 뒤 주석 장면이 있으면 다시 추가하므로 최종 부모는 주석 장면이다. 자신을 반환한다.

    resetGizmo() -> this
        의존:
            UGizmoControlsEx — 표시 갱신; 함수: {update()}
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작: 선택이 도로가 아니거나 기준 객체가 없으면 자신을 반환한다. 기준 구의 위치를 저장했던 월드 중심으로 복원하고 메시와 POI에 반영한다. 기즈모가 없으면 여기서 반환하며 있으면 update()와 앱 갱신 후 자신을 반환한다.

    override removeEventListener() -> this
        동작: 분석이 등록한 앱 입력과 자체 리스너를 비우고 자신을 반환한다. 부모와 달리 매개변수를 받지 않는다.

    addRoad(roadLine?: number, roadWidth?: number, useDrawGrid?: boolean) -> this
        인터페이스: 더블클릭으로 도로 하나를 완료할 때 시작과 끝에서 진행 방향 차이가 30도 이하인 상대를 찾는다. 두 끝이 떨어져 있으면 8m, 끝의 직선 노면이 겹치면 16m 이내에서 비교한다. 높이가 맞고 마주 보는 두 끝에 공간이 있으면 차로 수와 관계없이 자동으로 연결한다. 연결부는 도로 목록에 추가하며 입력 원점과 차로 수를 유지한다.
        의존:
            defined — 설정 존재; 함수: {defined()}
            UAnaly — 활성·장면; 속성 읽기: {_isActive, _scene}
            Object3D — 도로 그룹 연결; 함수: {add()}
            __GError__ — 격자 실패; 함수: {__GError__()}
        동작:
            입력 등록을 해제한다.
            _isActive가 falsy이면 활성화한다.
            정의된 편도 차로 수 roadLine·차로 하나의 폭 roadWidth만 저장한다. useDrawGrid가 truthy이면 고정 grid2.png 주소·opacity=0.7로 격자 구성을 요청하고 비동기 실패를 3060041에 기록한다.
            도로 그룹을 장면에 추가하고 생성 입력을 등록한다. 기존 도로를 확정하거나 기즈모를 해제하지 않고 자신을 반환한다.

    getGrid() -> Mesh | undefined
        동작: 현재 격자 원본 또는 undefined를 반환한다.

    edtiRoad() -> Promise<void>
        의존:
            defined — 진행 도로·편집점 존재; 함수: {defined()}
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            UAnaly — 활성·앱; 속성 읽기: {_isActive, _app}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            공개 이름 edtiRoad를 유지한다. 진행 중 도로가 정의되어 있으면 이유 없이 거절한 Promise를 반환한다.
            진행 도로 확정과 입력 해제를 실행한다.
            _isActive가 falsy이면 활성화한다.
            선택을 해제하고 정의된 각 편집점 그룹을 표시한다. 앱 갱신 후 편집 입력을 등록하여 값 없이 성공한 Promise를 반환한다. 등록·갱신 동기 예외는 전파한다.

    combineRoad() -> Promise<void>
        의존:
            defined — 진행 도로·편집점 존재; 함수: {defined()}
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            UAnaly — 활성·앱; 속성 읽기: {_isActive, _app}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            진행 중 도로가 정의되어 있으면 이유 없이 거절한 Promise를 반환한다. 진행 도로 확정과 입력 해제를 실행한다.
            _isActive가 falsy이면 활성화한다.
            이전 선택을 해제한 뒤 선택을 새 배열로 바꾸고 존재하는 편집점 그룹을 숨긴다. 앱 갱신 후 병합 입력을 등록하고 값 없이 성공한다. 실제 두 도로의 병합 완료를 뜻하지 않으며 동기 예외는 전파한다.

    isDrawRoad() -> boolean
        의존: defined — 진행 도로 존재; 함수: {defined()}
        동작: _road가 null·undefined가 아니면 true, 아니면 false를 반환한다.

    revertRoad() -> this
        의존:
            defined — 진행 도로; 함수: {defined()}
            U3dRoadExtension — 중심선·입력선과 확정; 속성 읽기·쓰기: {origin, center, _endPoi}; 함수: {update()}
            Object3D — POI 그룹 정리·끝 POI 분리; 함수: {clear(), remove()}
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            진행 도로가 null·undefined이면 자신을 반환한다.
            _road가 정의되어 있으면:
                road.origin 길이가 2 이하이면 도로를 제거하고 진행 참조와 POI 그룹을 비운다.
            앱 갱신 후 자신을 반환한다.

    getRoads() -> Array<U3dRoadExtension>
        동작: 자동·수동 연결부를 포함한 현재 도로 배열 원본을 반환한다. 외부 변경은 후속 작업에 반영된다.

    clearRoad() -> this
        의존:
            defined — 선택·도로 목록·편집점; 함수: {defined()}
            U3dRoadExtension — 접합·교차 참조와 라벨·노드·편집점 제거; 함수: {_detachConnections(), removeLabel(), removeNodes(), removeEditPoints()}
            UAnaly — 장면; 속성 읽기: {_scene}
            Object3D — 그룹·자식 분리; 함수: {remove(), clear()}
        동작:
            입력·기즈모를 해제하고 진행 도로를 확정한다.
            선택을 복원·해제한다. 도로 목록이 정의되어 있으면 각 도로에서 끝면 재생성 없이 연결·교차 참조를 해제하고 라벨·노드·편집점을 순서대로 제거한 뒤 남은 truthy 편집점 그룹을 장면에서 분리한다.
            자동 연결 복원 자료를 비우고 편집점 배열을 교체한다. 그 뒤 도로 그룹을 비우며 도로 배열을 교체하고 진행 도로를 undefined로 만든다. 두께 배율은 유지하고 도로 그룹을 장면에서 분리하여 자신을 반환한다. 격자·병합·차선 그룹을 정리하거나 메시 자원을 직접 dispose하지 않는다.

    showLabel() -> this
        의존: U3dRoadExtension — 표시; 함수: {showLabel()}
        동작: 모든 도로에 showLabel()을 호출하고 자신을 반환한다.

    hideLabel() -> this
        의존: U3dRoadExtension — 숨김; 함수: {hideLabel()}
        동작: 모든 도로에 hideLabel()을 호출하고 자신을 반환한다.

    getRoad(name: string) -> U3dRoadExtension | undefined
        의존: defined — 조회 결과; 함수: {defined()}
        동작: 이름이 엄격히 같은 첫 원본 도로를 반환하고 없으면 undefined를 반환한다.

    getAbsorption(road1: U3dRoadExtension, road2: U3dRoadExtension, type: Array<string>) -> Promise<void>
        동작: 두 도로와 연결할 위치를 전달하고 자동 연결용 단면 변경 없이 수동 연결 결과를 반환한다.

    #connectRoads(road1: U3dRoadExtension, road2: U3dRoadExtension, type: Array<string>, ends?: Array<UAnalyRoadJoinEnd>) -> Promise<void>
        의존:
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            UAnaly — 앱; 속성 읽기: {_app}
            U3dRoadExtension — 병합 도로 생성과 실패 시 교차·접합 복원; 생성자: {new U3dRoadExtension()}; 속성 읽기: {center, mesh, _editPoints}; 함수: {update(), createAbsorption(), _hasIntersections(), _detachConnections(), _resetIntersections()}
            Object3D — 메시 등록·분리, 연결 끝점 분리; 함수: {add(), remove()}
            BufferGeometry·Material — 편집 구 자원 해제; 함수: {dispose()}
            __GError__ — 실패 정리 예외 기록; 함수: {__GError__()}
        동작:
            road_ 접두사 이름과 현재 도로 설정, 공유 두께 배율, isAbsorption=true로 연결부를 만든다. ends가 있으면 _autoJoin을 켠다. 도로 목록과 메시 그룹에 추가한다. 이 구성 단계 동기 예외는 그대로 전파한다.
            자동 연결이면 두 끝의 복원 자료를 보관한다. 저장용 원점은 보존하고 각 중심선의 끝부터 접합 위치까지 지나친 보간점들을 하나의 접합점으로 교체한다. 두 중심선 교체 후 각각의 지형과 도로를 갱신한다.
            createAbsorption(road1, road2, type)의 결과를 Promise.resolve로 관찰한다. 성공 시 연결부가 목록에 있고 다른 도로가 있으면 수동 연결에 한해 연결부의 교차를 계산한다. 자동 연결은 양 끝 처리를 마친 뒤 호출자가 함께 계산한다.
            연결부가 목록에 있으면 입력 도로별로 type이 일치하는 첫 편집 메시를 찾는다. 그 점이 선택되어 있으면 선택을 해제한다. 그룹과 전역 선택 목록에서 해당 점을 제거하고 전용 구 형상과 머터리얼을 해제한다. 값 없이 성공한다.
            하위 호출의 동기 예외 또는 후속 거절이 발생하면 메시를 그룹에서 분리한다. 연결부가 아직 목록에 있으면 목록에서 제거하고 연결됐던 끝면과 자동 연결 양 끝을 복원한다. 교차 이력이 있다면 연결부의 교차를 초기화하고 남은 도로의 교차를 다시 계산한다. 정리 예외는 3060042로 기록하고 원래 이유로 거절한다. 완료 전에 결과 Promise를 반환한다.

    #restoreAutoEnds(link: U3dRoadExtension) -> boolean
        의존: U3dRoadExtension — 중심선 복원; 속성 읽기: {center}; 함수: {update()}
        동작:
            연결부의 복원 자료가 없으면 false를 반환한다. 있으면 맵에서 제거하고 아직 목록에 있는 각 도로의 해당 끝 접합점 하나를 원래 순서의 중심점들로 교체한 뒤 지형과 도로를 갱신한다. 반대편 연결부의 단면은 유지한다.
            복원한 도로의 편집점을 다시 구성하고 true를 반환한다.

    #restoreEditPoints(road: U3dRoadExtension) -> void
        의존:
            U3dRoadExtension — 편집점 그룹과 기존 점 정리; 속성 읽기: {_editPoints}; 함수: {removeEditPoints()}
            THREE.Mesh — 편집점 선택 확인; 속성 읽기: {parent}
            UGroup — 편집점 표시 상태; 속성 읽기: {visible}; 속성 쓰기: {visible}
        동작:
            편집점 그룹이 없으면 반환한다. 그룹의 편집점이 선택되어 있으면 해제하고 전역 편집 목록과 그룹에서 기존 점을 제거한다. 열린 끝의 편집점을 다시 등록하고 표시 상태를 복원한다.

    getIntersections(last: U3dRoadExtension, isTRoad?: boolean) -> Promise<Array<{line: Object3D, points: Array<GeoPosition>}>>
        의존: deferredPromise — 완료 제어; 함수: {deferredPromise()}
        동작: 목록이 비면 빈 배열을, 아니면 요청한 도로와 관련된 원시 교차선 목록을 값으로 성공한 Promise를 반환한다. 계산·반영은 Promise 반환 전에 동기 실행하므로 예외는 동기로 전파한다.

    _refreshRoadLayout(road: U3dRoadExtension) -> void
        동작: 도로가 둘 이상이고 차로 수, 차로 폭 또는 표시 상태가 바뀐 도로가 등록되어 있으면 전체 교차를 다시 계산한다.

    #refreshIntersections(last?: U3dRoadExtension, isTRoad?: boolean) -> Array<UAnalyRoadIntersection>
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 지리 윤곽의 월드 변환; 함수: {geographicToVector3()}
            U3dRoadExtension — 교차 이력·접합·높이 판정과 노면 갱신; 속성 읽기: {mesh, _isTRoad, _isAbsorption}; 함수: {_hasIntersections(), _resetIntersections(), _isConnectedTo(), _isLevelCrossing(), _setIntersection(), sortLineAndMesh(), _flushSurface()}
            UMesh — 도로의 표시 여부; 속성 읽기: {visible}
        동작:
            last가 없거나 교차 이력이 있으면 모든 도로의 원래 선과 면을 복원하고 각 도로를 자신보다 먼저 등록한 도로들과 비교한다. 나머지는 last만 목록 전체와 비교한다.
            T자 보정은 last에 전달한 isTRoad가 있으면 그 값을, 나머지는 기준 도로의 _isTRoad를 사용한다.
            각 윤곽을 월드 좌표로 변환하고 높이가 맞는 영역에 한해 양쪽 차선의 교차 구간을 모은다.
            유효한 윤곽이 있으면 양쪽 도로에 같은 윤곽과 _isDrawStopLine을 전달한다. 먼저 등록된 쪽을 기본 노면 소유 도로로 지정하며 목록에 없는 새 도로보다 목록의 도로가 우선한다. 주도로 우선 방식에서는 각 윤곽의 주도로가 노면을 맡는다. last가 포함된 쌍의 교차선과 점은 반환 목록에도 별도로 모은다.
            각 선과 점 묶음을 도로에 반영한다.
            유효한 윤곽을 등록한 도로마다 전체 재계산 또는 연결부 추가인 경우 선을 정렬한다. 차선 교차가 없어도 해당 도로의 노면을 한 번씩 반영한 뒤 last 관련 원시 교차선 목록을 반환한다.

    #collectIntersectionLines(i: number, last: U3dRoadExtension, isTRoad: boolean, coord: Array<GeoPosition>, intersections: Array<UAnalyRoadIntersection>) -> void
        의존:
            U3dRoadExtension — 차선·폭; 속성 읽기: {lines, width}
            defined — 보정 영역 존재; 함수: {defined()}
        동작:
            last.lines도 실제 교차 영역과 교차시켜 각 구간의 첫 점과 마지막 점을 그대로 교차 목록에 추가한다. 진입로의 중앙선과 점선을 자를 때에는 연장한 끝점을 사용하지 않는다.
            보정 벡터가 있으면 last.width로 보정 영역을 만든다. 영역이 정의된 경우 처음에 교차가 없던 상대 도로의 선만 다시 계산하여 목록에 추가한다. 보정 영역은 노면 소유에 영향을 주지 않는다.

    #removeClickedRoadHandler(e: U3dMouseEvent) -> void
        동작: 클릭한 도로를 구하여 removeRoad()에 전달한다. 미선택도 undefined로 전달하여 그 메서드의 무동작 경로를 사용한다.

    #removeEventListener() -> void
        의존:
            UAnaly — 앱·상속 이벤트 저장소; 속성 읽기: {_app}; 속성 쓰기: {_listeners}
            U3dApp — 이벤트 해제; 함수: {unkey()}
        동작: 등록 순서대로 type·id를 unkey에 전달하되 null·undefined 키는 undefined로 전달한다. 등록 배열을 새 배열로 바꾸고 자체 _listeners를 새 객체로 비운다. 중간 예외는 이후 초기화를 생략하고 전파한다.

    #finishRoad() -> void
        의존:
            defined — 진행 도로; 함수: {defined()}
            U3dRoadExtension — 입력 확정; 함수: {update()}
            Object3D — POI 그룹 분리; 함수: {clear()}
        동작: 진행 도로가 정의되어 있으면 원점이 둘 미만인 도로는 제거하고 그 외에는 update(undefined, true)를 실행한다. 이어 진행 참조를 undefined로 만들고 POI 그룹을 비운다. 입력 이벤트는 해제하지 않는다.

    #select(e: U3dMouseEvent) -> void
        의존:
            defined — 선택·기즈모 존재; 함수: {defined()}
            UAnaly — 선택 이벤트; 함수: {dispatchEvent()}
        동작:
            _isGizmoMouseUp이 truthy이면 false로 초기화하고 종료한다.
            이전 선택을 복원·해제한다.
            클릭 도로를 구한다. 정의된 도로이면 하이라이트 후 선택을 저장하고 selected·type=road·원본 event의 select 이벤트를 보낸다.
            클릭 도로가 없으면 기즈모를 해제한다.
            _control이 정의되어 있으면 현재 도로에 기즈모를 다시 연결한다.

    #getSelectObject(e: U3dMouseEvent) -> U3dRoadExtension | undefined
        의존:
            URaycaster — 화면 광선; 생성자: {new URaycaster()}; 함수: {setFromCamera()}
            defined — 광선·교차 존재; 함수: {defined()}
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 카메라; 속성 읽기: {_camera}
        동작:
            광선 객체가 정의되지 않거나 app._camera가 falsy이면 undefined를 반환한다. 이벤트 정규 좌표와 카메라로 광선을 설정한다.
            app._camera가 truthy이면 도로 그룹 첫 교차를 구하고 정의된 경우 해당 메시의 도로를 찾아 반환한다.

    #checkIsTRoad(e: U3dMouseEvent, road: U3dRoadExtension) -> U3dRoadExtension | undefined
        의존:
            URaycaster — 화면 광선·그룹 교차; 생성자: {new URaycaster()}; 함수: {setFromCamera(), intersectObject()}
            defined — 광선·교차 존재; 함수: {defined()}
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 카메라; 속성 읽기: {_camera}
        동작:
            광선이 정의되지 않거나 카메라가 falsy이면 undefined를 반환한다. 정규 좌표·카메라로 도로 그룹의 교차 목록을 구하며 없거나 비어 있으면 undefined를 반환한다.
            각 교차 객체의 도로를 조회하여 현재 도로와 다른 도로가 확인될 때만 선택을 덮어쓴다. 마지막 일치 도로 또는 undefined를 반환한다.

    #highLightColor(selected: U3dRoadExtension | Mesh) -> void
        의존:
            Color — 색상 보관·선택·복원; 함수: {clone(), set(), copy()}
            U3dRoadExtension — 선택 당시 노면 색상과 윗면 재질 확인; 속성 읽기: {color, material}
        동작:
            단일 머터리얼과 배열을 목록으로 통일해 각각의 색상 복사본과 불투명도를 보관한다. 도로는 노면 색상도 기록한다. 색을 #fe5f55, 불투명도를 0.5로 설정하고 복원 콜백을 #restoreHighlight에 저장한다.
            콜백은 선택한 동안 노면 색상이 바뀐 도로의 두 윗면 색상을 유지한다. 나머지 색상과 모든 불투명도는 선택 전 값으로 복원한다.

    #createGizmo() -> void
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 카메라·DOM; 속성 읽기: {_camera, _renderer.domElement}
            UGizmoControls — 기즈모·이벤트; 생성자: {new UGizmoControls()}; 함수: {addEventListener()}
        동작: camera·domelement·app으로 기즈모를 생성·보관하고 objectChange와 mouseUp 콜백을 이 객체에 bind하여 등록한다.

    #removeGizmo() -> void
        의존:
            defined — 기즈모 존재; 함수: {defined()}
            UAnaly — 앱·장면; 속성 읽기: {_app, _scene}
            U3dApp — 이벤트 해제; 함수: {unkey()}
            UGizmoControlsEx — 분리·해제; 함수: {detach(), dispose()}
            Object3D — 기준 객체 분리; 함수: {remove()}
        동작: 기즈모가 정의되어 있으면 앱의 change·_controlId를 해제하고 detach·dispose 후 _control을 undefined로 만든다. 기준 객체를 분석 장면에서 분리하고 참조를 비운다. 기준 구의 자원을 직접 dispose하거나 주석 장면의 기즈모를 별도로 remove하지 않는다.

    #gizmoChange() -> void
        의존:
            THREE.Vector3 — 중심; 생성자: {new Vector3()}
            defined — 중심·POI 존재; 함수: {defined()}
            Box3 — 도로 형상 중심; 함수: {getCenter()}
            U3dPOI — 라벨 이동; 함수: {setPosition()}
        동작: 선택이 도로가 아니거나 메시·기준 객체가 없으면 종료한다. 기준 구의 월드 위치에서 로컬 경계 상자의 중심을 빼 도로 메시 위치에 기록한다. 경계 상자가 없으면 영벡터를 중심으로 쓰며 POI가 있으면 기준 구의 위치를 전달한다.

    #gizmoMouseUp() -> void
        동작: _isGizmoMouseUp을 true로 설정하여 다음 선택 입력 한 번을 건너뛰게 한다.

    #addRoadAddEventListener() -> void
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 입력 등록; 함수: {on()}
        동작: 생성 click과 dblclick 콜백을 이 객체에 bind하여 순서대로 등록하고 각각 키를 배열에 보관한다.

    #addRoadEditEventListener() -> void
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 입력 등록; 함수: {on()}
        동작: 끝점 선택 click·편집 종료 dblclick·끝점 이동 mousemove를 순서대로 bind 등록한 뒤 세 키를 순서대로 보관한다.

    #addRoadCombineEventListener() -> void
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 입력 등록; 함수: {on()}
        동작: 병합 선택 click 콜백을 bind하여 등록하고 키를 보관한다.

    #combineRoadHandler(e: U3dMouseEvent) -> void
        의존:
            Web API — 사용자 병합 확인; 함수: {confirm()}
            Web API(console) — 실패 기록; 함수: {log()}
        동작:
            현재 선택 배열을 원본 참조로 잡고 길이가 정확히 2이면 첫 항목을 삭제한다.
            클릭 도로 조회 성공 콜백을 등록한다. 연결부·중심점 둘 미만의 도로·이미 선택한 도로는 건너뛴다. 나머지는 같은 배열에 도로를 추가하고 길이가 2이면 사용자 확인을 받는다. 취소하면 배열 길이를 0으로 만든다.
            조합 길이가 2이면 병합 완료를 기다리는 체인을 반환하는 콜백을 등록한다. 성공하면 선택 배열 길이를 0으로 만든다.
            전체 체인의 거절·후속 예외는 console.log로 기록한다. 원래 이벤트 핸들러는 체인을 반환하지 않는다.

    #selectRoad(e: U3dMouseEvent) -> Promise<U3dRoadExtension>
        의존:
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            URaycaster — 입력 광선; 생성자: {new URaycaster()}; 함수: {setFromCamera()}
            defined — 광선·선택 존재; 함수: {defined()}
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 카메라; 속성 읽기: {_camera}
        동작:
            광선 미정의·카메라 falsy이면 각각 문자열 이유로 거절한다. 광선을 설정한 뒤 클릭 도로 조회를 별도로 실행한다.
            도로가 정의되어 있으면 같은 도로로 성공하고 아니면 문자열 이유로 거절한 Promise를 반환한다. 동기 광선·선택 오류는 전파한다.

    #endEdit(e: U3dMouseEvent) -> void
        의존:
            defined — 선택·대상; 함수: {defined()}
            U3dRoadExtension — 차선 정렬; 함수: {sortLineAndMesh()}
            UAnaly — 종료 이벤트; 함수: {dispatchEvent()}
            __GError__ — 후속 실패; 함수: {__GError__()}
        동작:
            _selected가 정의되어 있으면 같은 이름의 첫 도로를 찾고 선택을 복원·해제한다.
            대상 도로가 정의되어 있으면 교차 갱신 성공 후 현재 모든 도로를 정렬하는 후속 작업을 등록하며 실패를 3060043에 기록한다.
            후속 완료를 기다리지 않고 원본 e를 dblclick 이벤트로 통지한다. 교차 진입 등 앞선 동기 예외는 이벤트 통지 전에 전파한다.

    #editRoad(e: U3dMouseEvent) -> void
        의존:
            defined — 선택·대상 도로; 함수: {defined()}
            UAnaly — 앱·오류 이벤트; 속성 읽기: {_app}; 함수: {dispatchEvent()}
            U3dApp — 픽셀 위치·화면 갱신; 함수: {closestPointAtPixel(), setUpdateDate()}
            U3dRoadExtension — 거리 판정·끝점 변경; 함수: {checkDistance(), reducePoint(), addPoint()}
            Web API — 삭제 확인; 함수: {confirm()}
        동작:
            _selected가 null·undefined이거나 이벤트의 월드 위치를 구하지 못하면 종료한다. 편집점 이름과 같은 첫 도로를 찾는다. 도로가 없거나 origin 길이가 2 미만이면 종료한다.
            type=end이면 현재 끝점, 아니면 시작점을 기준으로 고른다.
            _selected가 정의되어 있으면:
            CLOSE이면 close 오류, MAXIMUM_SIZE이면 maximum size 오류를 통지하고 즉시 종료한다.
            REDUCE 경로에서 반대 끝점과의 거리가 road.height 미만이면 사용자 확인을 받아 확인한 경우에만 도로를 제거하고 두 경우 모두 종료한다. 그 외에는 편집 방향에 따라 end 또는 start로 reducePoint를 호출한다.
            다른 상태이면 addPoint를 호출하며 시작 편집에는 start를 전달한다. 끝에서 앱 갱신을 요청한다.

    #selectEditPoint(e: U3dMouseEvent) -> void
        의존:
            URaycaster — 편집점 선택; 생성자: {new URaycaster()}; 함수: {setFromCamera(), intersectObjects()}
            defined — 광선·선택·교차; 함수: {defined()}
            UAnaly — 앱·이벤트; 속성 읽기: {_app}; 함수: {dispatchEvent()}
            U3dApp — 카메라; 속성 읽기: {_camera}
        동작:
            광선이 정의되지 않거나 app._camera가 falsy이면 종료한다. 정규 좌표로 편집점 목록을 재귀 교차한다.
            app._camera가 truthy이면:
                이전 선택을 복원·해제한다. editPoint[0]가 정의되어 있으면 그 메시를 선택하고 하이라이트한다.
                원본 e를 mousemove 이벤트로 통지한다.

    #roadClick(e: U3dMouseEvent) -> void
        의존:
            defined — 진행 도로·격자·POI; 함수: {defined()}
            U3dRoadExtension — 생성·거리·입력; 생성자: {new U3dRoadExtension()}; 함수: {checkDistance(), addPoint()}
            UAnaly — 앱·이벤트; 속성 읽기: {_app}; 함수: {dispatchEvent()}
            U3dApp — 픽셀 위치·좌표 변환·줌; 함수: {closestPointAtPixel(), vector3ToGeoGraphic()}; 속성 읽기: {_zoomLevel}
            Object3D — 도로·POI 연결; 함수: {add()}
        동작:
            closestPointAtPixel(e,true)로 지형 위치를 구하지 못하면 종료한다.
            진행 도로가 없으면 현재 설정, 공유 두께 배율 객체와 road_ 접두사 이름으로 생성하여 목록·truthy 메시를 도로 그룹에 추가한다. 현재 도로에 checkDistance(position)를 호출한다.
            origin이 비어 있고 격자가 정의되어 있으면 round(2^(19-zoomLevel)×100)으로 세 축 scale을 설정하고 표시한다. 위치 x·y는 입력과 같고 z는 0.05를 더한다.
            CLOSE·MAXIMUM_SIZE이면 해당 오류 이벤트를 통지하고 종료한다. 나머지는 addPoint가 truthy일 때 정의된 시작·끝 POI를 그룹에 추가한다.
            addPoint가 falsy여도 입력 위치의 지리 좌표를 coordinates에 추가하고 click 이벤트로 원본 e를 통지한다.

    #roadDblClick(e: U3dMouseEvent) -> void
        의존:
            UAnaly — 종료 이벤트; 함수: {dispatchEvent()}
            U3dRoadExtension — 정렬; 함수: {sortLineAndMesh()}
            __GError__ — 후속 실패; 함수: {__GError__()}
        동작:
            진행 도로 원본을 보관하고 입력을 확정한 뒤 dblclick 이벤트를 먼저 통지한다.
            진행 도로가 없고 격자가 있으면 격자를 숨긴다. 기존 진행 도로가 없거나 목록에서 빠졌으면 종료한다.
            진행 도로의 첫·마지막 origin을 _start·_end로 저장하고 편집점을 등록한다.
            마지막 끝이 자동 연결 대상이 아니고 다른 이름의 도로가 선택된 경우에만 마지막 도로의 _isTRoad를 true로 설정한다.
            자동 연결을 시도했으면 양 끝의 처리가 끝난 뒤 마지막 도로가 아직 목록에 있을 때 모든 도로의 교차를 다시 계산한다. 그 외에는 현재 _isTRoad로 마지막 도로의 교차를 갱신한다. 모든 도로를 정렬하는 후속 작업을 등록하고 비동기 실패는 3060042에 기록한다.

    #nextRoadName(prefix: string) -> string
        동작: 도로 수부터 시작해 기존 도로와 이름이 겹치지 않을 때까지 번호를 늘려 접두사와 번호를 이어 반환한다.

    #registerEditPoints(road: U3dRoadExtension) -> void
        의존:
            U3dRoadExtension — 끝점 생성; 함수: {createEditPoint()}
            UAnaly — 장면; 속성 읽기: {_scene}
            Object3D — 그룹 추가; 함수: {add()}
        동작: 편집점 그룹이 없거나 이미 자식이 있으면 종료한다. 아직 연결되지 않은 끝의 편집점을 생성하고 그룹을 숨겨 장면에 추가한다. 각 자식 원본을 전역 편집점 배열에 추가한다.

    #updateIntersectMesh(vectors: Array<Vector3>, width: number) -> IntersectionTarget | undefined
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 지리 좌표 변환; 함수: {vector3ToGeoGraphic()}
        동작:
            결과가 undefined이면 undefined를 반환한다. 아니면 각 점을 그 시점 앱의 지리 좌표로 변환한다.
    #intersectionUpdate(info: UAnalyRoadIntersection) -> void
        의존:
            defined — 대상 존재; 함수: {defined()}
            U3dRoadExtension — 교차 반영; 함수: {drawIntersection()}
        동작: 모든 도로를 순회하여 name이 info.line._roadName과 같은 마지막 도로를 선택한다. 정의되어 있으면 원본 line·points로 drawIntersection()을 호출하고 세 번째 인수 true로 노면 갱신을 일괄 반영 시점까지 미룬다.

    #findRoadByMesh(obj: Object3D) -> U3dRoadExtension | undefined
        동작: 도로 그룹 바로 아래의 메시까지 부모를 따라 올라가 같은 메시 원본을 가진 첫 도로를 반환한다. 없으면 undefined를 반환한다.

    #intersectRoad(ray: URaycaster) -> Intersection | undefined
        의존:
            URaycaster — 그룹 교차; 함수: {intersectObject()}
            defined — 결과 존재; 함수: {defined()}
        동작: 도로 그룹의 교차 결과가 null·undefined·빈 배열이면 undefined를 반환하고 아니면 첫 교차 원본을 반환한다.

UAnalyRoadCO extends UAnalyCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        name?: string = 'Road'
        drawStopLine?: boolean = true
        intersectionMode?: 'signal' | 'priority' = 'signal'
        scale?: Vector3Like
        rotation?: Vector3Like
            생성자는 이름·변환 설정과 공통 교차로 방식 및 정지선 표시 여부를 보관하며 부모 옵션은 전달하지 않는다. drawStopLine이 false이면 교차로 방식과 관계없이 양쪽 도로의 정지선을 생략한다.

UGizmoControlsEx 부분 타입 명세
    이 명세에서 사용하는 필드:
        update, dispose: function() -> void
        addEventListener: function(type: string, listener: Function) -> void
            UGizmoControls에 필요한 구현 멤버를 합성한 내부 타입이다.

IntersectionTarget 부분 타입 명세
    이 명세에서 사용하는 필드:
        name: string
        _olGeom: object | undefined
        center, points: Array<WorldPositionVector3> | undefined
            교차 비교 이름·OpenLayers 도형과 높이 보정에 쓰는 도로 중심선 또는 차선의 월드 좌표이다.

UAnalyRoadGizmoMembers 부분 타입 명세
    이 명세에서 사용하는 필드:
        update, dispose: function() -> void
        addEventListener: function(type: string, listener: Function) -> void
            UGizmoControlsEx에 합성한 추가 계약이다.

UAnalyRoadData 부분 타입 명세
    이 명세에서 사용하는 필드:
        positions: Array<GeoPosition> | undefined
        width, line, height: number | undefined
        imageUrl: string | undefined
            복원 입력의 지리 좌표·차로 하나의 폭·편도 차로 수·분할 간격·이미지 주소이다.

UAnalyRoadConnection 타입 정의
    road: string
        연결부를 사이에 둔 상대 일반 도로 이름이다. 연결부에서 조회하면 직접 맞닿은 도로 이름이다.
    end, otherEnd: 'start' | 'end'
        조회한 도로와 상대 도로의 접합 위치다.
    link: string
        두 도로를 잇는 연결부의 이름이다.
    automatic: boolean
        직접 그린 도로의 자동 연결 여부다.
    line, width: number
        상대 도로의 편도 차로 수와 차로 하나의 폭이다.
    original?: Array<GeoPosition>
        자동 연결부에서 상대 도로를 분리할 때 되돌릴 중심선 끝 구간이다.

UAnalyRoadInfo 타입 정의
    name: string
        목록에서 고유한 도로 이름이다.
    kind: 'road' | 'connection'
        일반 도로와 연결부를 구분한다.
    line, width, height: number
        편도 차로 수와 차로당 폭, 중심선 표본 간격이다. 연결부는 최대 차로 수와 최대 편도 폭을 사용한다.
    color?: string
        선택 강조를 제외한 노면 색상이다. 저장할 때 #RRGGBB 형식으로 기록하며 이전 파일에서 생략하면 #7a7a7a를 쓴다.
    imageUrl?: string
        노면 이미지의 주소다. 이미지 파일은 포함하지 않는다.
    imageTinted?: boolean
        노면 이미지에 color를 적용하면 true다. 생략하면 원색을 쓴다.
    labelPosition?: GeoPosition
        도로명 라벨의 위경도와 높이다.
    labelVisible?: boolean
        라벨 표시 여부다. 숨김은 false로 보존하고 라벨이 없으면 위치와 표시 여부를 모두 생략한다.
    lineWidthScale?: number | null
        개별 차선 배율은 0.5 이상 2 이하이다. null이거나 생략하면 공통 배율을 적용한다.
    intersectionMode?: 'signal' | 'priority' | null
        이 도로에 지정한 교차로 방식이다. null이거나 생략하면 상대 도로의 개별 방식을 따르고, 상대 도로도 미지정이면 도로망의 공통 방식을 쓴다.
    visible, isTRoad: boolean
        표시 상태와 T자 보정 여부다.
    positions, center: Array<GeoPosition>
        일반 도로의 입력점과 현재 중심선의 위경도 좌표다. 연결부는 두 배열을 비운다.
    connections: Array<UAnalyRoadConnection>
        상대 도로별 접합 정보다. 연결부에서는 시작과 끝 순서로 기록한다.
    intersections: Array<string>
        현재 교차 영역이 등록된 도로 이름들이다.

UAnalyRoadNetwork 타입 정의
    version: 1
        도로망 JSON 형식 버전이다.
    intersectionMode: 'signal' | 'priority'
        두 도로 모두 개별 방식이 없는 교차로에 적용할 공통 방식이다.
    drawStopLine: boolean
        정지선을 사용하는지 나타낸다.
    lineWidthScale: number
        개별 배율이 없는 도로와 연결부에서 쓰는 공통 차선 두께 배율이다.
    roads: Array<UAnalyRoadInfo>
        등록 순서를 보존한 일반 도로와 연결부 목록이다.

UAnalyRoadJoinEnd 부분 타입 명세
    이 명세에서 사용하는 필드:
        road: U3dRoadExtension
        end: 'start' | 'end'
        original: Array<Vector3>
        point: Vector3
            자동 연결 대상 도로와 끝 구분, 분리 시 복원할 중심선 끝 구간의 점들과 접합에 사용할 새 위치다.

UAnalyRoadIntersection 부분 타입 명세
    이 명세에서 사용하는 필드:
        line: Object3D
        points: Array<GeoPosition>
            교차 선과 그 구간의 원본 점이다.

UAnalyRoadAppContext 부분 타입 명세
    이 명세에서 사용하는 필드:
        _app: U3dApp | undefined
            각 좌표 변환에서 현재 앱을 읽는 계약이다.

UAnalyRoadIntersectionContext 부분 타입 명세
    이 명세에서 사용하는 필드:
        _app: U3dApp | undefined
        _roads: Array<U3dRoadExtension>
            T자 보정의 각 변환·폭 계산에서 현재 값을 읽는다.

UAnalyRoadGroupedIntersections 부분 타입 명세
    이 명세에서 사용하는 필드:
        lineGroup: Array<Object3D>
        pointList: Double_Array<GeoPosition>
            같은 인덱스의 선과 반영 점 목록이다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
