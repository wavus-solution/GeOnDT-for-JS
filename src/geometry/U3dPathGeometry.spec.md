# U3dPathGeometry 명세

> 상태: 구현 관찰 초안

## 1. 개요

월드 좌표 경로를 따라 윗면·아랫면·좌우 면으로 구성한 띠 형상을 만들고, 지도 입력과 GizmoModel을 사용한 그리기·편집을 제공한다. U3dGeometry를 상속하고 UMesh를 혼합한다. 첫 점의 XY를 피벗으로 빼고 형상을 계산하여 큰 지도 좌표의 정밀도 손실을 줄인 뒤 편집용 곡선 자료는 월드 좌표로 복원한다.

곡선 띠의 외곽선은 본체 셰이더에서 표현한다. jsts 버퍼 다각형을 돌출하는 createMeshFromVec3 경로는 별도의 굵은 모서리 선을 생성한다. 두 생성 경로의 두께·높이·옵션 기본값은 같지 않으며 각 진입점에서 결정한다.

## 3. 정규 자연어 수도코드

```spec
U3dPathGeometryCO extends U3dGeometryCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        width?: number = 20은 중심선의 한쪽 폭이다.
        minHeight, minheight?: number = 0과 maxHeight, maxheight?: number = 100은 높이 입력이다.
        layerName, layername?: string은 레이어 이름이다.
        tension?: number = 0.5는 곡선 장력이다.
        dynamicSegmentValue, dynamicsegmentvalue?: number = 100은 길이 분할 기준이다.
        segments?: number = 200은 최소 요청 분할 수다.
U3dPathGeometrySetParam 부분 타입 명세
    이 명세에서 사용하는 필드:
        width, tension, segments, opacity?: number와 color?: ColorRepresentation은 변경할 스타일·형상 값이다.
        minheight, minHeight, height?: number는 아랫높이의 우선순위별 이름이다.
        maxheight, maxHeight, pathheight?: number는 윗높이의 우선순위별 이름이다.
        outline?: boolean은 경로 표시 설정이다.
PathGeometryInfo 부분 타입 명세
    이 명세에서 사용하는 필드:
        app?: U3dApp은 좌표·장면·편집 연계다.
        points?: Array<Vector3>는 실제 형상 생성 경로다.
        geopoints?: Array<GeoPositionVector3>는 createMesh에서 변환할 좌표다.
        width, minheight, maxheight, pathheight, height, centerheight, buffer, tension, segments?: number는 진입점별 폭·높이·버퍼·분할 입력이다.
        addstartend?: boolean은 양 끝 좌표 제외 여부다.
        textureUrl?: string은 반복 이미지 주소다.
        color?: ColorRepresentation, opacity?: number, transparent?: boolean, outline?: boolean은 렌더 설정이다.
U3dPathGeometryExport 부분 타입 명세
    이 명세에서 사용하는 필드:
        pathOption: object는 렌더 스타일·폭·높이·장력·분할·외곽선 설정이다.
        coordinates: Array<Vector3>는 보관한 월드 좌표 배열 참조다.
U3dPathGeometryParam extends U3dGeometryStyleParam 부분 타입 명세
    이 명세에서 사용하는 필드:
        width, tension, segments, minheight, maxheight: number와 outline: boolean은 현재 설정이다.
RoadBufferGeometry 부분 타입 명세
    이 명세에서 사용하는 필드:
        curve: CatmullRomCurve3와 points: Array<Vector3>는 제어점 곡선·표본이다.
        _pathPivot?: Vector3는 XY 피벗이다.
        _tension, _widthDistance, _heightDistance, _lengthSegments, lss, len: number는 장력·단면 크기·분할·표본 수·길이다.
        _sidesDistances, sides, _sideSizes, _widthSize는 네 면의 거리·생성 여부·정점 수·폭 분할 자료다.
        vertices, uvs, faceIndices는 위치·UV·인덱스 버퍼다.
        _curvePoints, lenList, normals는 제어점 좌표·누적 길이·수평 법선 자료다.
PathMaterial 타입 참조
    PathShaderMaterial 또는 MeshBasicMaterial에 원래 색·불투명도 보관 필드를 더한 형식이다.
PathShaderMaterial 타입 참조
    PathShaderUniforms를 가진 ShaderMaterial이다.
PathShaderUniforms 부분 타입 명세
    이 명세에서 사용하는 필드: color·opacity·thickness·depthOffset uniform이다. 런타임 셰이더는 outlineMeter·outlineColor도 사용한다.
PathSphere 부분 타입 명세
    이 명세에서 사용하는 필드: 소속 _path·_pathName, 추가 상태 _isAdded와 userData의 insertType·insertIndex·origin은 편집점 연결 정보다.

U3dPathGeometry extends U3dGeometry 클래스 정의
    의존:
        U3dGeometry — 공통 도형 기능; 상속: {U3dGeometry}
        UMesh·subExtends — 메시 기능 혼합; 상속: {UMesh}; 함수: {subExtends()}
    _mode: string
        draw·edit·pan 중 현재 입력 모드다.
    _coordinates: Array<Vector3>
        그리기·편집에서 보관하는 월드 좌표다.
    _pathOption, _indicateOption: PathGeometryInfo | undefined
        본 경로와 임시 표시의 설정이다.
    _guideGroup: UGroup
        편집점 자식을 포함한다.
    _tempPathGeometry, _tempPathGeometry2: U3dPathGeometry | undefined
        확정 전 경로와 현재 포인터까지의 임시 경로다.
    _googleScale: number = 1
        미터 폭·높이의 지도 배율이다.

    constructor(options: U3dPathGeometryCO = {})
        의존:
            U3dGeometry — 별칭 정규화·공통 초기화; 정적 함수: {_normalizeOutlineOptions()}; 생성자: {super()}
            UMesh·UGroup — 메시와 편집 그룹 초기화; 생성자: {UMesh, UGroup}
            UDEF — 사용자 도형 순서; 속성 읽기: {RENDER_ORDER.USER}
        동작: 외곽선 기본값 true로 자동 초기화 없이 부모와 메시를 초기화한다. 좌표·이벤트 키·임시 경로·편집 상태를 비우고 pan 모드로 둔다. 높이·레이어 이름은 camelCase 값이 truthy이면 먼저 사용하고, 분할 기준은 소문자 이름이 truthy이면 먼저 사용한다. 값이 없으면 각 선언 기본값을 저장한다.
    draw(draw: boolean = true, opt?: PathGeometryInfo) -> void
        의존: U3dApp·Web API — 입력 등록; 함수: {on(), unkey(), window.addEventListener()}
        동작: 레이어가 없으면 종료한다. 활성화 전환이면 본 경로·임시 옵션을 만들고 draw 모드와 포인터 보조 메시를 준비한다. 기존 click·dblclick·mousemove 등록을 교체하고 mousewheel을 등록한다. 비활성화 입력이면 경로 입력을 종료한다.
    modify(intersect, endFunction) -> void
        동작: edit 모드로 전환하고 대상 편집점을 준비한 뒤 완료 콜백을 보관한다.
    import(opt: U3dPathGeometryExport) -> this | undefined
        동작: pathOption과 레이어가 없으면 종료한다. 원래 옵션에 레이어 app을 저장하고 coordinates 또는 빈 배열로 경로를 만든다.
    export() -> U3dPathGeometryExport
        동작: 현재 경로 옵션에서 색·외곽선·두께·높이·장력·불투명도·분할·폭을 골라 새 옵션을 만들고 원래 좌표 배열과 함께 반환한다. _pathOption 부재를 별도로 방어하지 않는다.
    setMode(mode: string) -> void
        동작: _mode를 저장한다.
    getMode() -> string
        동작: _mode를 반환한다.
    getDrawModeName() -> string
        동작: draw를 반환한다.
    getEditModeName() -> string
        동작: edit을 반환한다.
    getPanModeName() -> string
        동작: pan을 반환한다.
    setDynamicSegmentValue(value: number) -> void
        동작: 값이 정의되어 있으면 _dynamicSegmentValue를 저장한다.
    getDynamicSegmentValue() -> number
        동작: _dynamicSegmentValue를 반환한다.
    override setColor(color) -> void
        의존: THREE — 색상 보완; 생성자: {Color}
        동작: 미지정 입력·재질 부재이면 종료한다. Vector3·Color·기타 색 입력을 Color로 보완한다. 셰이더이면 color uniform과 최초 원본을, 일반 재질이면 color와 최초 _oriColor를 갱신한다.
    override getColor() -> Color | undefined
        동작: 재질이 없으면 undefined다. 셰이더의 color uniform 값 또는 일반 재질의 color를 반환한다.
    override setOpacity(value: number) -> void
        의존: U3dGeometry — 자식 불투명도; 함수: {_applyChildrenOpacity()}
        동작: 값이 미지정이면 종료한다. 자식에 먼저 적용하고 본체 재질이 없으면 종료한다. 셰이더 uniform 또는 일반 재질의 opacity에 값을 저장하며 최초 원래 값도 보관한다. value가 정확히 1이면 transparent=false·depthWrite=true, 그 밖이면 반대로 둔다.
    override getOpacity() -> number
        동작: 셰이더 opacity uniform 또는 일반 재질의 opacity를 반환한다. 없으면 0이다.
    override setOutlineType(type: 'meter' | 'pixel') -> void
        의존: U3dGeometry — 단위 검증·저장; 함수: {super.setOutlineType()}
        동작: 부모 설정 뒤 존재하는 본 경로·임시 옵션에도 단위를 저장한다.
    override setLineWidth(width: number) -> void
        의존: U3dGeometry — 두께 검증·저장; 함수: {super.setLineWidth()}
        동작: 부모 설정 뒤 존재하는 두 경로 옵션에도 두께를 저장한다.
    override _getOutlineWorldWidth() -> number
        역할: 엔진 내부 외곽선 두께 조회를 경로의 월드 좌표계에 맞춰 재정의한다.
        의존: U3dGeometry — 입력 선폭; 함수: {getLineWidth()}
        동작: 선폭에 _googleScale을 곱해 반환한다.
    override setParam(param: U3dPathGeometrySetParam) -> void
        의존: U3dGeometry — 공통 옵션 정규화·스타일; 정적 함수: {_normalizeOutlineOptions()}; 함수: {super.setParam()}
        동작: 이전 경로 설정·외곽선 상태를 보관하고 부모 설정을 먼저 적용한다. 경로 옵션이 없으면 종료한다. 색·불투명도를 저장하고 높이 별칭을 우선순위대로 선택하여 정의된 형상 값을 Number로 저장한다. 폭·장력·분할·높이·outline이 실제로 바뀌고 app과 2개 이상의 좌표가 있을 때만 경로 형상을 다시 만든다.
    override getParam() -> U3dPathGeometryParam
        의존: U3dGeometry — 공통 저장 값; 함수: {super.getParam()}
        동작: 경로 옵션 또는 필드 기본값에서 폭·장력·분할·높이·외곽선을 골라 부모 결과에 더한다.
    override getOutline() -> boolean
        동작: 경로 옵션의 outline이 null 또는 undefined이면 도형의 outline을, 아니면 옵션 값을 반환한다.
    addPoint(point) -> void
        의존: U3dApp·U3dMouseEvent·THREE — 입력점·교차 선택; 함수: {intersectAtPixel()}; 생성자: {Vector3}
        동작: 마우스 이벤트는 첫 교차가 없거나 경로 자신이면 종료하고 그 밖의 입력은 Vector3 참조 또는 xyz의 새 벡터를 사용한다. 옵션이 없으면 생성한다. 마우스 입력의 높이를 보정하고 DRAW_VECTOR가 0이 아니면 복사한다. 직전 점과 마우스 XY 차이가 각각 0.001 미만이거나 일반 입력의 3D 거리가 0이면 제외한다. 점을 추가하고 보조 메시를 보인 뒤 change를 전달한다.
    updateByPoints(points: Array<Vector3>) -> this | U3dPathGeometry | undefined
        의존: THREE·UMathEngine — 새 버퍼와 위도 배율; 생성자: {BufferGeometry, Box3, Sphere}; 정적 함수: {getRealScaleAtGoogle()}
        동작:
            미지정·빈 좌표이면 종료한다. 확정 전 임시 경로가 있으면 설정·이벤트를 연결하고 그 객체를 갱신 대상으로 삼는다. 기존 길이 분할 자료가 없고 두 번째 임시 경로도 없으면 새 경로를 생성한다.
            좌표 참조와 첫 점 위도 배율을 저장한다. 기존 형상의 단면·분할 자료를 새 BufferGeometry에 옮기고 피벗 상대 곡선·면을 만든다. 중심 위치와 minheight 배율을 적용하고 편집 자료를 월드 좌표로 복원한 뒤 정점을 중심 상대 좌표로 바꿔 갱신 대상을 반환한다.
    removeModifyHelper() -> void
        의존: GizmoModel·UDEF — 편집 대상·자원; 함수: {getAnalysis(), detach(), dispose()}
        동작: 레이어·기즈모 대상·원래 위치가 없으면 종료한다. 원래 위치와 거리가 1 미만이고 기즈모 이름인 대상만 부모에서 제거하고 형상·재질·객체를 해제한 뒤 컨트롤을 분리한다.
    deletePathChildren() -> void
        의존: UDEF — 보조 객체 해제; 함수: {disposeObject3D()}
        동작: guideGroup에서 기즈모·편집점 이름을 가진 자식을 숨기고 해제·제거한다.
    endEvent(e) -> void
        의존: U3dApp — 교차 조회; 함수: {intersectAtPixel()}
        동작: 교차 결과가 정의되고 모드가 draw이면 입력을 종료하고 지도 확대를 허용한다.
    onMouseMove(event) -> void
        의존: U3dApp — 지형점·그리기; 함수: {closestPointAtPixel(), drawWork()}
        동작: draw 모드·레이어·app·렌더 캔버스 조건을 만족하지 않으면 종료한다. 입력 비활성 상태이면 보조 메시를 숨기고 확대를 허용한다. normalizedX·normalizedY가 모두 truthy이면 최근접 점으로 높이와 임시 경로를 갱신하고 drawWork(20)을 요청한다.
    onMouseWheel(event) -> void
        의존: Web API·THREE·U3dBilboard — 기본 입력 제어·높이 보조 형상; 함수: {preventDefault(), makeBilboard()}; 생성자: {BoxGeometry}
        동작: draw 모드와 레이어가 없으면 종료한다. Shift이면 기본 동작·지도 확대를 막고 wheelDelta/20으로 높이를 바꿔 보조 상자·윗면과 밑면 라벨을 갱신하며 임시 경로를 다시 만든다. 그 밖이면 지도 확대를 허용한다.
    endPathPoint(intersect) -> void
        동작: 두 임시 경로를 제거하고 참조를 비운다. 본 좌표가 2개 이상이면 원래 장력을 복원하여 본 경로를 재생성하고 보인다. 입력 비활성·pan 모드로 바꾸고 이벤트와 보조 메시를 해제한 뒤 change·end를 순서대로 전달한다.
    commitModify(index: number, objInfo, height: number, overlay) -> U3dPathGeometry | undefined
        의존: U3dVectorLayer·U3dApp·GizmoModel — 새 경로 등록·편집 종료; 함수: {addGeometry(), getAnalysis(), deactive(), removeOverlay()}
        동작: 레이어·곡선이 없으면 종료한다. 원래 곡선 제어점 높이를 height-minheight로 바꾸고 새 경로를 만든다. 기존 경로와 임시 표시를 숨기거나 제거하고 새 경로를 레이어에 등록한다. 이름·모드·옵션·회전·배율을 새 경로로 옮겨 반환한다.
    createMesh(opt: PathGeometryInfo) -> this | undefined
        의존: UCatmullRomCurve3·U3dApp — 위경도 변환·곡선; 생성자: {UCatmullRomCurve3}; 함수: {getGeographicToWorld(), getPoints()}
        동작: geopoints 또는 app._drawArg가 없으면 로그 후 undefined다. 위경도를 월드 좌표로 바꿔 곡선의 101개 점을 구하고 첫 점 높이±pathheight, 기본 buffer=400·width=40·opacity=0.4·pathcolor=#9f33b2로 돌출 형상을 생성한다. pts 입력은 변환 좌표로 대체한다.
    removePathGeometry(scene?: Scene) -> void
        의존: THREE·U3dVectorLayer — 순회 자원 해제·장면 제거; 함수: {traverse(), BufferGeometry.dispose(), Material.dispose(), Scene.remove(), removeGeometry()}
        동작: 현재 자식들을 순회해 형상·재질을 해제하고 숨긴다. 지정 장면에서 제거한 뒤 객체를 해제하고 레이어가 있으면 장면·레이어에서도 제거하며 좌표를 비운다.
    override dispose() -> void
        의존: UMesh — 메시 수명 종료; 함수: {UMesh.prototype.dispose.call()}
        동작: 레이어가 있으면 두 임시 경로·옵션 점·입력 이벤트를 정리한다. 이후 현재 객체에 UMesh.dispose를 적용한다.
    createMeshFromVec3(pts: Array<Vector3>, opt?: PathGeometryInfo) -> this | undefined
        의존:
            __GEONDT__.jsts — 선 버퍼 다각형; 생성자: {geom.Coordinate, geom.GeometryFactory}; 함수: {createLineString(), buffer(), getCoordinates()}
            THREE·UExtrudeGeometry — 다각형·돌출·본체 재질·모서리; 생성자: {Shape, UExtrudeGeometry, MeshBasicMaterial, EdgesGeometry}
            U3dOutline — 소유 외곽선 정리·등록과 공통 선분 생성; 함수: {_dispose(), _register(), INTERNAL.createOutlineSegments()}
        동작:
            pts가 배열이 아니거나 2개 미만이거나 jsts가 없으면 로그 후 undefined다. outline 별칭·단위·두께를 적용한다. 높이 기본값 0·100의 절댓값 차이를 돌출 깊이로 쓰며 width 기본값은 높이 차이, buffer 기본값은 width다. centerheight가 있으면 두 높이를 그 중심으로 옮긴다.
            addstartend이면 양 끝점을 제외하여 jsts 선을 buffer만큼 확장한다. 외곽선과 이전 본체 형상·재질을 해제한 뒤 양면 돌출 형상과 기본색 0xB2CBD9·opacity=0.5·transparent=true 재질로 교체한다. 위치 z는 minheight다.
            outline이 참이면 임계각 10도의 모서리를 공통 굵은 선으로 생성하고 임시 EdgesGeometry를 해제한다. 선을 공통 등록한 뒤 자식으로 추가하고 this를 반환한다.
    createPathMesh(vertices: Array<Vector3>, opt: PathGeometryInfo) -> this | undefined
        의존: UMathEngine — 미터 길이 배율; 정적 함수: {getRealScaleAtGoogle()}
        동작:
            app이 없거나 좌표가 2개 미만이면 종료한다. 옵션 복사본에 width=50·tension=0.01·segments=200·minheight=0·maxheight=minheight+pathheight(기본 0)·outline=true를 보완한다. addstartend이면 양 끝을 제외한 points를 저장한다.
            첫 입력점의 배율로 경로 형상과 재질을 만든다. 결과가 있으면 원래 vertices를 좌표 참조로 보관하고 피벗을 더한 중심·minheight 배율을 position에 적용한다. 보조 그룹의 반대 위치를 설정하고 편집 자료를 월드 좌표로 복원한 뒤 정점을 중심 상대 좌표로 옮겨 this를 반환한다.
    computeIntersectPoint(targetList: Array<Object3D> = [], isSimple: boolean = false) -> Array<Intersection>
        의존: THREE·U3dMessage — 선분 광선과 자료 부재 안내; 생성자: {Raycaster, Vector3}; 함수: {intersectObjects(), info()}
        동작: 형상 또는 표본점이 없으면 안내 후 빈 배열이다. isSimple이면 연속 제어점 구간마다 모든 교차를, 아니면 곡선 표본을 4칸씩 건너뛴 구간마다 첫 교차만 모은다. 양 끝에 minheight를 더하고 구간 길이까지 재귀 raycast하여 반환한다.
    addPointInPath(point: Vector3, color?: ColorRepresentation, setName?: string) -> object | undefined
        동작: xyz가 없으면 undefined다. 객체 이동분을 곡선 자료에 반영하고 가장 가까운 표본을 찾는다. 폭·높이 범위 안의 제어점 대응과 표본 인덱스 차이로 삽입 인덱스를 정해 범위로 제한한다. 편집 구를 만들고 인덱스·가까운 위치를 반환한다.
    createIntersectSphere(radius: number, color: ColorRepresentation, objName: string) -> void
        의존: U3dSphere — 편집점 생성·해제; 생성자: {U3dSphere}; 함수: {dispose(), setManualUpdate()}
        동작: 각 제어점에 불투명도 0.8의 구를 만들고 이름·소속 경로·삽입 인덱스를 저장한다. 같은 이름의 기존 구를 해제해 교체하고 추가 상태를 이어받아 guideGroup에 연결한다.
    gizmoChangeEvent(data) -> void
        동작: 레이어와 유효 편집점이 없으면 종료한다. 기즈모이면 최초 이동에서 점을 삽입하고 이후 그 점을 교체하며 일반 편집점이면 원래 제어점을 교체한다. 앞·현재·뒤 점 중 존재하는 자료로 임시 경로를 구성한다.
    gizmoEndEvent(data) -> void
        의존: U3dApp — 지리 좌표 환산; 함수: {vector3ToGeoGraphic()}
        동작: 시작 위치와 offset의 합 및 편집 인덱스를 구한다. 유효 편집점이면 지리 좌표로 환산하되 높이는 월드 z로 두고 _modifyEndFunction이 있으면 현재 경로를 this로 index·좌표·편집 객체를 전달한다.

    #addPathPoint(point: Vector3, opt: PathGeometryInfo) -> void
        동작: 점·옵션이 없으면 종료한다. 원래 점 참조를 좌표에 추가하고 2개 이상이면 임시 경로를 갱신한다.
    #createPathByTempPath(opt: PathGeometryInfo) -> void
        동작: 최초 장력을 보관한 뒤 전달 옵션의 장력을 0.01로 바꾼다. 두 번째 임시 경로를 제거하고 첫 임시 경로를 생성·갱신하여 레이어와 장면에 연결한다.
    #getHeightAtMousePoint(e, position: Vector3, app: U3dApp) -> void
        의존: U3dApp — 수직 최근접 점; 함수: {closestPointAtVector3_()}
        동작: 입력 XY·높이 99999의 점에서 최근접 표면을 구한다. 높이 차가 원래 높이의 1/4 이하이면 최소 차이를 적용하고 그 밖에는 원래 높이를 복원한다. 임시 경로와 높이 보조 객체를 갱신한다.
    #drawingPathPoint(app: U3dApp, point: Vector3, opt: PathGeometryInfo, isGizmo?: boolean) -> void
        동작: 점·옵션·기존 좌표가 없으면 종료한다. 일반 입력은 마지막 좌표와 포인터, 기즈모는 현재 좌표 묶음으로 임시 경로를 만든다. 옵션의 장력을 0.01로 바꾸고 이전 임시 경로를 제거한다. 입력 point와 동일 참조가 원래 좌표에 있으면 제거하며 회전·배율을 복사해 장면에 추가한다.
    #setHelperPoi(position: Vector3, resultHeight: number) -> void
        의존: THREE·U3dBilboard — 높이 상자와 라벨; 생성자: {BoxGeometry}; 함수: {makeBilboard(), setPosition(), setLabel()}
        동작: 높이 보조 메시와 높이 값이 없으면 종료한다. 기존 상자를 해제해 resultHeight의 상자로 바꾸고 밑면·윗면 라벨을 생성 또는 갱신한다. 입력 position.z도 현재 높이로 변경한다.
    #removeEvent(app: U3dApp) -> void
        의존: U3dApp·Web API — 입력 구독 해제; 함수: {unkey(), window.removeEventListener()}
        동작: 보관한 앱 이벤트와 mousewheel 구독을 해제하여 키를 비우고 공유 높이 보조 객체를 제거한다.
    #getPathMesh(opt: PathGeometryInfo) -> this | undefined
        의존:
            THREE — 이미지·일반·외곽선 재질; 생성자: {TextureLoader, MeshBasicMaterial, ShaderMaterial, Color}; 함수: {TextureLoader.load(), BufferGeometry.dispose(), Material.dispose()}
            U3dOutline(_outlineController) — 기존 외곽선 정리; 함수: {_dispose()}
        동작:
            minheight·maxheight를 선택하고 maxheight<=minheight이면 maxheight에 minheight를 더한다. centerheight가 있으면 height(기본 minheight)의 절반씩 중심 양옆으로 설정한다. 원래 점의 XY에서 피벗을 빼고 z는 유지하여 네 면의 단면과 곡선 띠를 만든다.
            textureUrl이 있으면 반복 이미지 재질을, 없고 outline이 거짓이면 일반 양면 재질을, 아니면 경계 셰이더 재질을 선택한다. 원래 경계 셰이더는 UV 미분으로 픽셀 또는 실제 표면 길이 기준 두께를 구하고 선색·본체 색을 혼합하며 로그·일반 깊이 보정을 적용한다.
            이전 외곽선·형상·재질을 해제하고 새 결과를 저장한다. 경계 셰이더는 매 렌더에서 단위·선색·위도/DPR/렌더 타깃 기준 두께를 갱신한다. fog·toneMapped를 끄고 highp·forceSinglePass를 적용해 this를 반환한다.
    #createWall(tension: number, curvePoints: Array<number>, lengthSegments: number, sidesDistances: Array<Array<number>>, widthDistance?: number, heightDistance?: number) -> RoadBufferGeometry
        의존: THREE — 형상·경계; 생성자: {BufferGeometry, Vector3, Box3, Sphere}
        동작: 입력 단면 거리·명시 크기 또는 단면 끝의 차이로 폭·높이를 정하고 면별 정점·분할 수를 구성한다. 곡선 표본과 면 버퍼를 만든 뒤 형상을 반환한다.
    #setCurveByPoints(geometry: RoadBufferGeometry, pts: Array<Vector3>) -> void
        의존: THREE.CatmullRomCurve3 — 경로 보간·길이; 생성자: {CatmullRomCurve3}; 함수: {getLength(), getPoints(), getLengths()}
        동작: 좌표를 _curvePoints에 기록하고 3점 이상이면 catmullrom, 그 밖에는 chordal 곡선을 선택한다. 분할 수는 floor(곡선 길이/분할 기준)와 요청 분할 중 큰 값이며 최소 10이다. 점·누적 길이·전체 길이를 저장한다.
    #getPathPivot(points: Array<Vector3>) -> Vector3
        동작: 첫 점의 XY와 z=0인 새 벡터를 반환하며 점이 없으면 영벡터다.
    #toPathLocalPoints(points: Array<Vector3>, pivot: Vector3) -> Array<Vector3>
        동작: 원래 XY에서 pivot을 뺀 새 벡터 배열을 반환하며 z는 유지한다.
    #getWorldCenter(center: Vector3, pivot: Vector3) -> Vector3
        동작: 중심 XY에 피벗을 더한 새 벡터를 반환하며 z는 유지한다.
    #restorePathWorldPoints(geometry: RoadBufferGeometry, pivot: Vector3) -> void
        동작: 형상과 피벗이 있으면 곡선 제어점·표본·평탄화 좌표의 XY에 피벗을 더한다. 기존 배열과 벡터를 직접 변경한다.
    #buildPathWall(geometry: RoadBufferGeometry) -> void
        의존: THREE — 위치·UV·인덱스 속성; 생성자: {BufferAttribute}
        동작: 활성 면과 길이·폭 분할 수로 위치·UV·Uint32 인덱스 버퍼를 할당한다. 각 격자를 두 삼각형으로 연결하고 역방향 표본 누적 길이/(전체 길이+분할 수)의 UV를 기록한다. 수평 법선과 면 정점을 계산한다.
    #setGeomtry(geometry: RoadBufferGeometry) -> void
        동작: 윗면·아랫면은 경로 법선 방향의 단면 거리와 ±반 높이로, 양 옆면은 ±반 폭과 단면 높이로 정점을 계산한다. 각 정점과 경계를 기록하고 vertex normal을 계산한다.
    #setRelativePosition() -> void
        의존: THREE·__GError__ — 본체 경계·오류; 함수: {computeBoundingSphere(), computeBoundingBox(), __GError__()}
        동작: 경계 구를 준비하고 중심이 없으면 오류 후 종료한다. 원래 vertices의 각 xyz에서 중심을 빼고 경계 상자·구를 다시 계산한다.
    #setPathGeometryOptions(opt?: PathGeometryInfo) -> PathGeometryInfo
        동작: 외곽선 별칭·단위·두께를 적용하고 _heightValue·_oriHeightValue를 opt.minheight 또는 100으로 설정한다. app·색·불투명도·폭·윗높이·장력·분할·외곽선은 입력 또는 현재 필드로 보완한 새 객체를 반환한다.
    #setIndicateOptions() -> PathGeometryInfo | undefined
        동작: 레이어가 없으면 undefined다. app과 보라색·현재 높이·외곽선 단위를 담고 나머지 값은 기존 옵션의 truthy 값 또는 도형 필드로 보완한다. 분할 수는 선택한 값의 1/10이다.
    #createHelper(scene: Scene) -> void
        의존: THREE — 깊이 검사 없는 높이 보조 상자·원통·모서리; 생성자: {Mesh, BoxGeometry, CylinderGeometry, MeshBasicMaterial, EdgesGeometry, LineSegments, LineBasicMaterial}
        동작: 공유 mouseHelper를 새 상자로 만들고 반투명 원통·모서리를 자식으로 추가한다. AO 제외 표식과 원통 참조를 저장해 장면에 연결한다.
    #modifyPath(intersect) -> void
        의존: GizmoModel·U3dSphere — 편집점과 이동 이벤트; 생성자: {U3dSphere}; 함수: {active(), setObject(), on(), off(), hasEventListener()}
        동작: 교차점의 z에서 객체 위치를 빼 편집 기준으로 삼는다. 기존 편집점이면 사용하고 아니면 삽입 위치를 찾는다. 기즈모를 활성화하고 기존 대상 정리·해제 연결을 요청한다. 삽입 정보이면 새 편집 구를 만든다. 이전 임시 삽입점을 제거하고 changeIndex를 비운 뒤 바인딩한 변경·종료 이벤트를 연결한다.
    #setCenterOffset() -> void
        동작: 저장 중심과 현재 position이 다르면 그 차이를 기존 곡선 제어점·표본에 더하고 guideGroup에는 반대로 적용한다.

setNormal(geometry: RoadBufferGeometry) -> void
    동작: 고정 수직 종법선과 표본 접선의 교차곱을 수평 정규화해 각 법선을 저장하고 다음 종법선을 계산한다.
getTangent(curve: CatmullRomCurve3, t: number) -> Vector3
    동작: 0~1로 제한한 t±0.005의 곡선 점 차이를 정규화해 공유 임시 벡터로 반환한다.
xyzSet(geometry: RoadBufferGeometry, index: number, x: number, y: number, z: number) -> void
    동작: 위치 배열의 해당 정점을 기록하고 각 축의 min 또는 else-if max를 갱신한 뒤 경계 구를 갱신한다.
setBoundingSphere(geometry: RoadBufferGeometry, x: number, y: number, z: number) -> void
    동작: 경계 구가 있으면 현재 상자 중심을 복사하고 중심 길이가 양수일 때만 현재 반지름과 입력 점까지의 거리 중 큰 값으로 반지름을 정한다.
eventUpdate(oriPath: U3dPathGeometry, dirPath: U3dPathGeometry) -> void
    동작: 원래 리스너의 이름별 배열에서 각 콜백을 대상에 on으로 등록하고 원래 객체에서 off로 제거한다.
findGizmoTarget(targetList) -> PathSphere | undefined
    동작: 대상 배열이 없거나 비어 있으면 undefined다. userData.insertType이 truthy인 첫 객체를 반환한다.
removeHelper(scene: Scene) -> void
    의존: UDEF — 공유 보조 자원 해제; 함수: {disposeObject3D()}
    동작: 공유 높이 보조 메시가 있으면 자식을 순회해 해제·clear하고 자식과 원통 참조를 비운다. 본 메시를 숨기고 해제해 장면에서 제거하며 세 공유 참조를 undefined로 비운다.
```

## 4. 공통 처리 기준과 제약

```spec
mouseHelper·밑면 라벨·윗면 라벨과 기하 임시 벡터는 모듈 공유 상태다. 여러 경로의 그리기·편집 흐름이 같은 보조 객체를 사용한다.
외곽선 생성 경로를 변경하더라도 곡선 띠의 본체 셰이더 경계와 jsts 돌출 경로의 별도 모서리 선을 구분하여 유지한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
