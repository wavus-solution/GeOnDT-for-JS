# U3dRoadExtension 명세

> 상태: 구현 관찰 초안

## 1. 개요

입력 중심점을 따라 지형 또는 입력 높이에서 두께 15cm의 입체 도로를 구성하고, 도로 양 끝의 연장·축소·곡선 연결·교차로 분할을 수행한다. 윗면에만 중앙선·차로 구분선·흰색 가장자리선을 그리고 교차로 진입 방향에는 설정에 따라 흰색 정지선을 표시한다. 연결부는 absorption 모드로 별도 생성하며 양 끝의 접합면은 생략한다. 일반 도로와 연결부가 맞닿는 곳에는 점선 공백을 양쪽에 절반씩 두어 짧은 점선 조각이 남지 않게 한다. 차로 수가 달라지는 연결부에서는 가장자리선과 간격을 확보할 수 있는 곳에만 새로 생기거나 사라지는 점선을 한 마디씩 그린다. 평면 교차로에서는 한 도로만 겹치는 노면과 바깥 모서리의 곡면을 만든다. 흰색 가장자리선을 두 도로의 접점 사이에서 원호로 잇고 교차로 안쪽의 직선 가장자리선과 내부 측벽을 생략한다. 각 교차로는 두 도로의 개별 설정을 우선하며 둘 다 지정하지 않으면 도로망의 기본값을 따른다. 두 도로의 개별 설정이 다르면 신호 방식을 적용한다. 신호 방식은 모든 진입 방향에 정지선을 둔다. 주도로 우선 방식은 부도로에만 정지선을 두고 주도로의 차로 구분 점선을 이어 준다. 두 방식 모두 교차로 안에서는 중앙선을 비운다. 생성자와 setWidth, setLanes에 전달하는 폭은 차로 한 개의 폭이다. 일반 도로의 차로 수나 폭이 바뀌면 연결부의 단면과 교차 영역도 갱신한다. 도로마다 노면 색상과 차선 두께를 설정할 수 있다. 개별 두께를 지정하지 않은 도로는 도로망의 공통 배율을 따른다. 일반 도로는 이 폭에 편도 차로 수를 곱해 중심에서 각 경계까지의 거리인 width를 저장한다. height는 중심선 샘플 간격과 UV 반복에 사용된다.

## 3. 정규 자연어 수도코드

```spec
U3dRoadExtension 클래스 정의
    속성 — 입력과 기하
        name: string — options.name 또는 U3dRoad
        type: string — options.type 또는 road
        center: THREE.Vector3[] — 보간·지형 보정한 중심점
        coordinates: Array — 입력 경위도 좌표 참조
        origin: THREE.Vector3[] — 편집 원본 중심점
        vertices: THREE.Vector3[] — 도로 양측 경계의 교차 배열
        lines: THREE.Line[] — 월드 좌표 points, 차선 번호 _laneIndex와 선택적인 분할 위치 _startCut·_endCut을 가진 판정용 선
        #renderOrigin: THREE.Vector3 — 렌더링에 쓸 상대 좌표의 월드 기준점
        #paths: Array<Array<THREE.Vector3>> — 교차 영역을 제외하기 전 중앙선과 차선 전체 경로
        #joints: Map — 직접 접합된 도로별 이 도로의 시작 또는 끝 위치
        #autoJoin: boolean = false — 직접 그린 도로 사이의 자동 연결부인지 여부
        #intersections: Map — 상대 도로별 교차 외곽, 겹친 면의 기본 소유 여부와 정지선 표시 여부
        #surfaceDirty: boolean = false — 노면에 반영할 교차 영역, 모서리 또는 선 분할이 남았는지 여부
        faces: Array — 삼각형 인덱스와 재질 선택
        uvs: Array — face별 텍스처 좌표
        nodes: Array — 점·이전점·다음점·진행 방향
        nodeGroup: UGroup | undefined — 노드 표시 그룹
        color: string = '#7a7a7a' — 노면의 기본 색상 또는 setColor로 설정한 색상
        lineWidthScale: number | null = null — 도로별 차선 두께 배율이며 null이면 도로망 배율을 따른다.
        intersectionMode: 'signal' | 'priority' | null = null — 이 도로의 교차로 방식이며 null이면 개별 지정이 없다.
        line: number — 편도 차로 수이며 기본값은 1이다.
        width: number — 일반 도로의 차로당 폭에 line을 곱한 값이며 연결부에서는 양쪽 도로 중 더 큰 편도 폭이다.
        height: number — 샘플 간격·연결 간격; 기본 10
        image: string | undefined
        dispatcher: object — 각도 오류 이벤트 소유자
        _app: U3dApp — 지도·지형·POI 접근
        _drawArg: UDrawArg — 좌표·화면 갱신 접근
        length: number = 0 — 쓰기 가능한 누적 길이; checkDistance의 거리+length>100000 판정과 끝 POI 표시에 사용한다.
        _layer: object | undefined
        poi: U3dPOI | undefined — 도로명 라벨
        _isAbsorption: boolean — 두 도로의 연결부 여부; 기본 false
        material: THREE.Material[] — 윗면의 일반·큰 깊이 오프셋 재질과 밑면·측벽 공용 재질
        geometry: THREE.BufferGeometry — 노면과 측벽·밑면을 포함하는 입체 기하
        mesh: UMesh — 차선을 윗면 색에 합성하는 도로 메시
        _show: boolean — 일반 도로 생성 시 true
        _editPoints: UGroup — 일반 도로의 시작·끝 편집점
        _shapeVertices: THREE.Vector3[] — OL 폴리곤용 폐합 경계
        _olGeom: ol.geom.Polygon
        _roadImageUrl: string
        _imageTinted: boolean = false — 선택 강조와 구분하여 노면 이미지에 색상을 적용했는지 저장한다.
        _startPoi: U3dBilboard
        _endPoi: U3dBilboard

    constructor(options)
        인터페이스: options는 app·dispatcher와 도로 이름·종류·차로 수·폭·간격·이미지·라벨·연결부 여부를 제공한다. 분석 객체가 전달하는 _lineWidthScale은 노면 표시 두께 배율을 담은 공유 객체이다. 내부 옵션 _autoJoin은 자동 연결부의 곡선 보간을 지정한다.
        의존:
            defaultValue — 옵션 기본값; 함수: {defaultValue()}
            defined — 옵션·생성 결과 존재 확인; 함수: {defined()}
            UGroup — 노드·편집점 그룹; 생성자: {new UGroup()}
            UMesh — 도로 메시; 생성자: {new UMesh()}
            THREE — 기준점·기하·표면 재질; 생성자: {new Vector3(), new BufferGeometry(), new MeshLambertMaterial()}
            __GError__ — 초기 이미지 실패 보고; 함수: {__GError__()}
        동작:
            배열과 이름을 초기화한다. 차로 수는 양의 정수, 차로당 폭과 간격은 유한한 양수로 변환하여 사용한다. 유효하지 않으면 각각 1, 10, 10을 쓴다. image가 있으면 비동기 적용을 시작하고 실패를 306012 코드로 보고한다.
            app에서 drawArg를 연결하고 길이·레이어·라벨·연결부 상태를 저장한다. 연결부이며 options._autoJoin이 true일 때만 #autoJoin을 true로 둔다.
            깊이 쓰기와 투명도 변경을 허용하는 앞면 재질을 만든다. 윗면에는 factor가 각각 -10과 -20이고 units가 1인 재질을 쓰며 측벽과 밑면에는 짙은 회색 재질을 쓴다.
            _lineWidthScale이 null 또는 undefined이면 두께 배율 1을 담은 객체를 도로별로 만든다. 두 윗면이 공유하는 유니폼의 value를 읽을 때마다 이 도로의 lineWidthScale이 null이면 공통 객체의 현재 값을, 아니면 개별 배율을 반환한다.
            _isAbsorption이 truthy이면 연결부 메시를 만들고 차선 초기화는 연결 시점으로 미룬다.
            _isAbsorption이 falsy인 일반 도로이면 메시를 만든다. mesh가 없으면 표시·편집점 초기화 없이 반환한다.
            material·geometry·mesh가 모두 있고 _isAbsorption이 falsy이면 선을 초기화한 뒤 _show=true와 편집점 그룹을 저장한다.

    createAbsorption(road1: U3dRoadExtension, road2: U3dRoadExtension, type: Array<string>) -> Promise<void>
        인터페이스: type의 두 항목은 각 도로의 start 또는 end를 지정한다. 연결부를 만들면 이행하고 끝점이나 경계가 유효하지 않거나 두 중심 끝점의 xy가 같으면 거절한다.
        의존: U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            입력 도로의 현재 단면으로 연결 경로를 만들고 이전 접합을 해제한다.
            두 입력 도로와 연결부에 상대 도로 및 접합 위치를 등록하고 입력 도로의 맞닿는 끝면을 제거한다.
            논리 선을 초기화하고 연결부의 지형·교차 판정 윤곽과 입체 기하를 생성한 뒤 화면을 갱신한다.
    #buildConnection(road1: U3dRoadExtension, road2: U3dRoadExtension, type: Array<string>)
        의존: THREE — 단면과 차선의 위치 보간; 함수: {Vector3.distanceTo(), Vector3.lerp()}
        동작:
            첫 도로의 start와 둘째 도로의 end 단면에서 좌우를 뒤집는다. 지정한 두 중심점의 xy가 같으면 오류를 던진다.
            큰 쪽의 편도 차로 수와 편도 폭을 각각 저장한다. 일반 연결부는 더 긴 경계 거리를 height로 나눈 몫에 따라 최소 한 구간을 만들고 양측 경계와 중심을 같은 비율로 선형 보간한다.
            같은 번호의 차선을 이어 전체 경로를 저장한다. 한쪽에 없는 차선은 그쪽 바깥 경계로 모으고 중앙선은 중심점 배열을 공유한다.
    #getSection(type: string, reverse: boolean) -> object
        의존: THREE — 단면의 차선 위치 보간; 함수: {Vector3.clone(), Vector3.lerp()}
        동작: type이 start·end 외의 값이거나 도로의 두 단면이 없으면 오류를 던진다. 선택한 끝의 좌우 경계를 reverse에 맞추어 정렬한다. 중심선에서 각 경계까지 차로 수에 맞춰 등분한 선 목록과 중심·경계점을 반환한다.

    addPoint(point: WorldPositionVector3, type: string = 'end') -> boolean
        동작: type이 없으면 end이다. 기존 점이 있으면 추가할 쪽 끝점과 xy가 같을 때 false를 반환한다. 다르면 해당 거리만큼 length를 늘리고 끝 POI를 만든다. 첫 원점이면 시작 POI를 만든다. start이면 앞에, 그 외에는 뒤에 원점을 넣고 지형 갱신을 포함한 update 결과를 반환한다.
    reducePoint(point: WorldPositionVector3, type: string = 'end') -> boolean
        동작:
            type이 없으면 end이다. start이면 두 번째 원점에 가장 가까운 center 앞부분과 첫 원점을 제거한다. 새 point와 남은 첫 점 거리가 height/2보다 크면 point를 앞에 넣고 보간점을 앞쪽에 이어 붙인다.
            end이면 끝에서 두 번째 원점에 가까운 center부터 뒷부분과 마지막 원점을 제거한다. 새 point 거리가 height/2보다 크면 끝에 추가하여 보간점을 이어 붙인다.
            start 축소는 update(undefined,true,true), end 축소는 update(undefined,true,false)를 반환한다.
    setRoadImage(imageUrl: string) -> Promise<void>
        인터페이스: 반환 Promise는 두 윗면 재질의 이미지 적용 후 resolve하고 로드·적용 실패 시 reject한다.
        의존:
            deferredPromise — 이미지 적용 완료·실패 전달; 함수: {deferredPromise()}
            THREE — 비동기 이미지·텍스처 설정; 생성자: {new TextureLoader()}; 함수: {TextureLoader.load(), Color.set()}; 상수: {ClampToEdgeWrapping, NearestFilter}
        동작: URL을 저장하고 로드한다. 성공하면 양축 ClampToEdge·Nearest 축소·mipmap 생성 비활성으로 설정한다. 앞의 두 윗면 재질만을 흰색·같은 map·needsUpdate=true로 바꾸고 _imageTinted를 false로 초기화한 뒤 resolve한다. 적용 예외는 오류와 함께 reject하고 로드 실패는 로그 후 인자 없이 reject한다.
    setWidth(width: number)
        인터페이스: width는 차로 하나의 폭이다.
        의존: UAnalyRoad — 폭 변경 후 교차 영역 재계산; 함수: {_refreshRoadLayout()}
        동작: 유한한 양수인 차로당 폭에 line을 곱해 width에 저장하고 지형과 연결부를 갱신한다. dispatcher가 지원하면 교차 배치를 다시 계산한다.
    setLanes(line: number, width: number = this.width / this.line) -> void
        인터페이스: line은 편도 차로 수이고 width는 월드 좌표 기준 차로 하나의 폭이다. 폭을 생략하면 현재 차로당 폭을 유지한다.
        의존: U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            연결부이면 입력을 무시한다. 일반 도로에서 두 인수 중 하나가 숫자가 아니면 TypeError를 던진다. 차로 수가 양의 안전 정수가 아니거나 차로당 폭 또는 전체 편도 폭이 유한한 양수가 아니면 RangeError를 던진다.
            차로 수와 전체 편도 폭이 모두 같으면 반환한다. 차로 수가 달라지면 line을 바꾸고 기존 논리 선을 해제한 뒤 새 차로 수에 맞게 만든다.
            차로당 폭을 적용하여 도로와 연결부의 기하 및 교차 영역을 갱신하고 화면 갱신을 요청한다.
    setColor(color: string) -> void
        인터페이스: color는 대소문자를 구분하지 않는 #rrggbb 형식의 노면 색상이다.
        의존:
            THREE — 윗면 재질의 색상 적용; 함수: {Color.set()}
            U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            문자열이 아니면 TypeError를, # 뒤에 16진수 여섯 자리가 오는 형식과 다르면 RangeError를 던진다.
            소문자로 변환한 색상을 color에 저장하고 두 윗면 재질에 적용한다. 첫 윗면에 이미지가 있으면 _imageTinted를 true로, 없으면 false로 둔다. 노면 표시의 색상과 측벽·밑면 재질은 유지하고 화면 갱신을 요청한다.
    setLineWidthScale(scale: number | null) -> void
        인터페이스: scale은 중앙선·차로 구분선·가장자리선·정지선에 적용할 도로별 두께 배율이다. null은 개별 설정을 해제한다.
        의존: U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            null이 아닌 값이 숫자가 아니면 TypeError를 던진다. 유한하지 않거나 0.5 미만 또는 2 초과인 숫자이면 RangeError를 던진다.
            현재 개별 설정과 같으면 반환한다. 다르면 lineWidthScale에 입력을 저장하고 기하를 다시 만들지 않고 화면 갱신을 요청한다.
    setIntersectionMode(mode: 'signal' | 'priority' | null) -> void
        인터페이스: signal은 신호, priority는 주도로 우선 비신호 방식을 지정한다. null은 개별 지정을 해제한다.
        의존: U3dApp — 화면 갱신; 함수: {setUpdateDate()}
        동작:
            null이 아닌 값이 문자열이 아니면 TypeError를 던지고 지원하지 않는 문자열이면 RangeError를 던진다. 현재 개별 설정과 같으면 반환한다.
            각 교차 상대와의 기존 적용 방식을 보관하고 이 도로의 개별 설정을 교체한다. 상대마다 적용 방식을 다시 구해 달라진 상대의 노면만 갱신한다.
            적용 방식이 바뀐 교차 상대가 하나 이상이면 이 도로의 노면도 한 번 갱신하고 화면 갱신을 요청한다.
    getIntersectionMode(other?: U3dRoadExtension) -> 'signal' | 'priority'
        인터페이스: other는 같은 도로망의 교차 상대이다. 생략하면 이 도로의 개별 설정과 도로망 기본값만 사용한다.
        의존: UAnalyRoad — 도로망의 기본 방식 조회; 함수: {getIntersectionMode()}
        동작:
            자신 또는 상대가 signal을 지정했으면 signal을 반환한다. 그렇지 않으면 자신과 상대 중 priority를 지정한 도로가 있을 때 priority를 반환한다.
            양쪽에 개별 지정이 없으면 연결된 분석의 기본 방식을 반환한다. 분석에 조회 기능이 없거나 값이 없으면 signal을 반환한다.
    setHeight(height: number)
        동작: 유한한 양수인 height만 저장하고 지형을 포함해 기하를 갱신한다.
    setCoordinates(coordinates: Array<GeoPosition>)
        의존: U3dApp — 경위도 변환; 함수: {geographicToVector3()}
        동작: 입력 배열을 저장하고 각 좌표를 월드점으로 바꾸어 추가한 뒤 지형 높이까지 다시 갱신한다. 기존 origin을 먼저 비우지는 않는다.
    show()
        동작: 숨겨진 메시가 있으면 visible과 _show를 true로 바꾸고 접합과 교차를 갱신한다.
    hide()
        동작: 표시 중인 메시가 있으면 visible과 _show를 false로 바꾸고 접합과 교차를 갱신한다.
    #refreshVisibility()
        의존: UAnalyRoad — 표시 중인 도로의 교차 영역 재계산; 함수: {_refreshRoadLayout()}
        동작: 직접 연결된 상대 도로의 끝면을 다시 만들고 dispatcher가 지원하면 교차 배치를 다시 계산한다.
    isVisibleLabel() -> boolean
        동작: poi가 없으면 false, 있으면 poi.visible을 반환한다.
    setLabel(position?: Vector3Like)
        의존:
            THREE — 라벨 위치 생성; 생성자: {new Vector3()}
            U3dPOI — 라벨 객체; 생성자: {new U3dPOI()}
            U3dApp — POI 장면 추가; 함수: {addPOI()}
            UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
        동작: position이 없으면 도로 경계 중심, 그 결과도 없으면 첫 원점을 선택한다. 위치를 복사해 현재 이름의 POI를 새로 만들고 app에 추가한 뒤 갱신한다.
    removeEditPoints()
        의존:
            UGroup — 편집점 연결 제거; 함수: {clear()}
            UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
            THREE — 선택용 구 자원 해제; 함수: {BufferGeometry.dispose(), Material.dispose()}
        동작: 편집점 그룹이 없으면 반환한다. 있으면 각 구의 기하와 재질을 해제하고 그룹을 비운 뒤 갱신한다.
    removeLabel()
        의존:
            U3dApp — POI 제거; 함수: {removePOI()}
            UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
        동작: poi가 없으면 반환한다. app에서 제거하고 참조를 undefined로 바꾼 뒤 갱신한다.
    hideLabel()
        의존: UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
        동작: poi가 있으면 visible=false로 바꾸고 갱신한다.
    showLabel()
        의존: UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
        동작: poi가 없으면 생성한다. visible=true로 바꾸고 갱신한다.
    updateLabel()
        의존: UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
        동작: 기존 라벨을 제거하고 현재 중심·이름으로 새로 만든 뒤 갱신한다.
    showNodeArea()
        의존:
            U3dApp — 노드 장면 연결; 함수: {_sceneComment.add()}
            UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
        동작: nodeGroup이 있으면 주석 장면에 넣고 갱신한다.
    hideNodePoint()
        의존:
            U3dApp — 노드 장면 제거; 함수: {_sceneComment.remove()}
            UDrawArg — 화면 갱신; 함수: {setUpdateDate()}
        동작: nodeGroup이 있으면 주석 장면에서 빼고 갱신한다.
    editName(newName: string)
        동작: name만 입력값으로 바꾼다. 기존 라벨·자식 이름을 함께 바꾸지 않는다.
    getCoordinates() -> Array<GeoPosition>
        의존:
            THREE — 메시 이동량 반영; 생성자: {new Vector3()}
            U3dApp — 경위도 변환; 함수: {vector3ToGeoGraphic()}
        동작: mesh.position에서 #renderOrigin을 뺀 이동량을 각 origin에 더해 경위도 좌표 배열로 반환한다.
    getParam() -> object | undefined
        인터페이스: UAnalyRoadData의 복원용 필드에 이름과 표시 상태를 포함하며, 라벨이 있으면 표시 여부와 위치도 제공한다.
        동작: 경위도 점이 2개 미만이면 undefined이다. 이름·좌표·width/line·차로 수·height·이미지 URL·표시 여부를 담고, poi가 있으면 라벨 표시와 위치 원본도 담는다.
    updateHeightByTerrain()
        동작: 중심점이 두 개 이상이면 전체 지형 높이와 입체 도로를 다시 계산한다.
    getRoadCenter() -> WorldPositionVector3 | undefined
        의존: THREE — 기하 경계 중심; 생성자: {new Vector3()}; 함수: {BufferGeometry.computeBoundingBox(), Box3.getCenter()}
        동작: 결과 Vector3를 만들고 없으면 undefined를 반환한다. 기하 경계 중심을 구하여 mesh.position을 더한 월드 중심을 반환한다.

    update(point?: WorldPositionVector3, updateHeight?: boolean, isEnd?: boolean) -> boolean
        의존:
            defined — 결과 존재 확인; 함수: {defined()}
        동작:
            origin이 2개 미만이면 true로 끝낸다. 새 point가 있고 원점이 2개이면 두 점을 height 간격으로 나누어 center에 이어 붙인다.
            새 point가 있고 origin이 2개보다 많으면 추가 방향에 따라 곡선 생성 여부를 판단한다.
                isEnd가 truthy이면 마지막 center와 point의 거리가 height×2 이상일 때만 computeCurve를 호출한다. 곡선이 없으면 false로 끝내고, 있으면 접속 중복점을 제거하여 곡선을 끝에 잇는다. 곡선 끝이 point와 다르면 나머지 직선을 보간해 끝에 잇는다. 거리 기준 미만이면 point를 끝에 추가한다.
                isEnd가 falsy이면 첫 center와 point의 거리가 height 이상일 때 computeCurve를 호출한다. 곡선이 없으면 false로 끝내고, 있으면 접속 중복점 제거 후 곡선을 앞에 잇는다. 곡선 시작이 point와 다르면 나머지 직선을 보간해 앞에 잇는다. 거리 기준 미만이면 point만 앞에 잇는다.
            중심점이 두 개 미만이면 false를 반환한다. 도로 면과 선을 갱신하고 편집점의 위치를 양 끝에 맞춘 뒤 true를 반환한다.
    updateHeightFromTerrain(tile)
        동작: 중심점이 두 개 이상이면 타일 범위를 지정해 도로 면과 차선 높이를 갱신한다.
    #refreshRoad(updateHeight?: boolean, tile?: object)
        의존:
            U3dApp — 지형 높이 조회; 함수: {closestPointAtVector3_(), getRenderHeightAtPoint()}
            UDEF — 광선 시작 높이와 결측값; 상수: {MAX_HEIGHT, INVALID, TERRAIN_NO_DATA}
        동작:
            updateHeight이면 지정한 타일 안 또는 전체 중심점의 양수 지형 높이를 반영한다. 유한하지 않거나 결측이면 원래 높이를 유지한다.
            일반 도로는 중심선으로 경계를 구한다. updateHeight이면 더 높은 렌더 지형 또는 타일 안의 0이 아닌 유효한 높이를 경계에 반영한다. 두 도로와 접합한 연결부 양 끝의 중심과 경계는 다시 샘플링하지 않는다.
            일반 도로와 연결부 모두 교차 판정용 폐합 외곽을 만든다. 일반 도로는 전체 차선 경로도 다시 구한다.
            기존 메시 이동량을 유지한 채 첫 중심점으로 기준점을 바꾼다. 각 선의 절단점을 전체 경로에 투영하여 남는 구간을 구하고 선과 면을 갱신한다.
            일반 도로에 직접 연결된 두 끝이 모두 접합된 연결부마다 단면을 다시 구한다. 연결부의 편도 차로 수가 달라졌으면 이전 선과 절단점을 버리고 차선 번호를 다시 부여한다.
            같은 지형 조건으로 각 연결부의 기하를 갱신한다. 연결부에서는 다시 전파하지 않는다.
    #updateSurface()
        의존:
            THREE — 이전 기하 해제; 함수: {BufferGeometry.dispose()}
            UMesh — 접합 상대의 표시 상태와 도로 기하 교체; 속성 읽기: {visible}; 속성 쓰기: {geometry}
        동작:
            경계점이 네 개 미만이면 반환한다. 정점 번호를 4로 나눈 나머지와 height/10으로 원본 UV를 구한다. 단면 사이에 좌우 어느 쪽이든 높이 차가 2를 넘으면 재질 1, 나머지는 재질 0을 지정하고 원본 삼각형과 UV를 저장한다.
            남은 선별로 전체 경로의 시작·끝 또는 절단점 투영 위치 사이의 양의 길이 구간을 모은다. 표시 중인 상대와 접합한 끝만 열어 둔다.
            교차 상대마다 두 도로의 설정을 반영한 방식을 구하고 양쪽 도로의 교차 윤곽을 중복 없이 모은다.
            주도로 우선 방식의 주도로는 실제 교차 윤곽만, 그 밖의 도로는 정지선을 표시할 때 윤곽과 원호 접점을 함께 중심선에 투영한다. 투영 위치의 최댓값이 최솟값보다 큰 구간만 사용한다.
    _getRoadRelations() -> {connections: Array<UAnalyRoadConnection>, intersections: Array<string>}
        동작:
            접합 목록을 순서대로 읽는다. 연결부에서는 직접 접합된 상대 도로를 선택하고 일반 도로에서는 해당 연결부에 접합된 자신 이외의 도로를 선택한다. 상대가 없으면 건너뛴다.
            상대 도로 이름과 양쪽 접합 위치, 연결부 이름과 자동 여부, 상대의 편도 차로 수와 차로당 폭을 새 항목에 담는다. 이 목록과 현재 교차 영역이 등록된 도로들의 이름 목록을 함께 반환한다.
    _isConnectedTo(other: U3dRoadExtension) -> boolean
        동작: other와 접합 위치를 등록했는지 반환한다.
    _canAutoJoin(end: string, trim: number = 0) -> boolean
        의존: UMesh — 현재 표시 여부; 속성 읽기: {visible}
        동작:
            end가 start 또는 end가 아니거나, 연결부이거나, 메시가 보이지 않거나, 중심점이 둘 미만이거나, 중심점마다 두 경계점이 없으면 false를 반환한다.
            해당 끝을 다른 연결부가 사용하고 있으면 false를 반환한다. 반대 끝의 접합은 허용한다.
    _detachConnections(restore: boolean = true)
        동작: 상대 도로의 접합 목록에서 자신을 제거하고 restore이면 상대 도로의 끝면을 다시 만든다. 자신의 접합 목록을 비우며 전체 해제인 경우 교차 참조도 비운다.
    _isLevelCrossing(other: U3dRoadExtension, contour: Array<THREE.Vector3>) -> boolean
        의존:
            THREE — 윤곽 대표점; 생성자: {new Vector3()}; 함수: {add(), divideScalar()}
            UMathEngine — 높이 차를 미터로 환산; 정적 함수: {getRealScaleAtGoogle()}
        동작: 마지막 폐합점을 제외한 꼭짓점이 셋 미만이면 false이다. 평균 위치를 양쪽 중심선에 투영한 높이 차가 실제 0.15m 미만이면 true를 반환한다.
    _hasIntersections() -> boolean
        동작: 상대 도로별 교차 기록이 하나 이상이면 true를 반환한다.
    _refreshIntersectionMode()
        동작: 교차 기록이 있으면 기존 교차 윤곽과 논리 선을 유지하고 변경된 방식으로 입체 기하를 교체한다.
    _resetIntersections()
        동작: 교차 기록이 없으면 반환한다. 기록을 비운 뒤 전체 경로로 논리 선과 입체 기하를 복원한다.
    _setIntersection(other: U3dRoadExtension, contours: Array<Array<THREE.Vector3>>, ownsSurface: boolean, drawStopLine: boolean = true)
        동작: 기존 교차 상대의 모서리도 영향을 받으므로 각 상대의 #surfaceDirty를 true로 둔다. 상대별 교차 외곽, 기본 면 소유 여부와 진입 차로의 정지선 표시 여부를 교체하고 자신의 #surfaceDirty를 true로 둔다.
    _flushSurface()
        동작: 자신과 직접 교차하는 상대를 차례로 확인하여 #surfaceDirty가 true인 도로만 선 분할, 모서리와 교차 영역을 함께 반영한다.

    createNodes(pointList?: Array<WorldPositionVector3>)
        의존:
            THREE — 진행 방향; 생성자: {new Vector3()}; 함수: {subVectors(), normalize()}
            UGroup — 제거했던 노드 그룹 다시 생성; 생성자: {new UGroup()}
        동작: 그룹이 없으면 새로 만든다. 목록이 없으면 origin을 쓴다. 각 점에 이전·다음점과 다음점 방향을 붙여 nodes에 추가한다. 양끝 이전·다음은 자신이며 기존 nodes를 먼저 지우지 않는다. 전체 nodes의 표시 구를 만든다.
    removeNodes()
        의존:
            THREE — 표시 구 자원 해제; 함수: {BufferGeometry.dispose(), Material.dispose()}
            UGroup — 노드 자식 분리; 함수: {clear()}
        동작: nodes를 비운다. 그룹이 있으면 장면에서 분리하고 구의 기하와 재질을 해제한 뒤 그룹을 비우고 참조를 해제한다.
    removeNoeds()
        인터페이스: 기존 호출 호환용으로 유지하는 사용 중단 예정 이름이다.
        동작: 노드 제거를 위임한다.
    computeCurve(point: WorldPositionVector3, isEnd: boolean = true) -> Array<WorldPositionVector3> | undefined
        의존: THREE — 2차 곡선 샘플; 생성자: {new QuadraticBezierCurve3()}; 함수: {getPoints()}
        동작:
            isEnd가 없으면 true로 정한다. isEnd가 truthy이면 끝 방향의 제어점을 구한다.
            isEnd가 falsy이면 앞 방향의 제어점을 구한다.
            제어점이 없으면 반환한다. 2차 Bezier 곡선을 만들고 없으면 반환한다. p1·p2·p3를 곡선에 넣는다.
            DEBUG가 truthy이면 제어점 POI를 추가한다.
            곡선을 9분할한 점들을 반환한다.
    getCurvePoints(point: WorldPositionVector3) -> object | undefined
        의존:
            THREE — 방향·각도 계산; 생성자: {new Vector3()}; 함수: {Vector3.angleTo()}
            dispatcher — 입력 거절 이벤트; 함수: {dispatchEvent()}
        동작: center가 2개 미만이면 반환한다. 마지막 두 점과 새 점의 방향각이 130도를 넘으면 마지막 원점을 제거하고 누적 길이를 빼며 error/angle 이벤트로 내각을 알린 뒤 undefined이다. 허용되면 마지막 center 두 개를 제거하고 이전 구간 길이만큼 새 방향으로 연장한 p3를 포함한 제어점을 반환한다.
    getCurvePointsToStart(point: WorldPositionVector3) -> object | undefined
        의존:
            THREE — 앞 방향·각도 계산; 생성자: {new Vector3()}; 함수: {Vector3.angleTo()}
            dispatcher — 입력 거절 이벤트; 함수: {dispatchEvent()}
        동작: center가 2개 미만이면 undefined를 반환한다. 새 점·첫 두 center의 방향각이 130도를 넘으면 첫 원점과 해당 길이를 제거하고 오류 이벤트 후 반환한다. 허용되면 앞 center 두 개를 제거하고 기존 구간 길이에 맞춘 p1·p2·p3를 반환한다.
    debugVertex()
        동작: DEBUG가 truthy이면 경계점을 빨강, 중심점을 초록 POI로 기록한다.
    startPoi(position: WorldPositionVector3)
        의존: U3dBilboard — 시작 표시 생성; 함수: {makeBilboard()}
        동작: position에 Start 텍스트의 빌보드를 만들고 이름을 startPoi로 저장한다.
    endPoi(position: WorldPositionVector3)
        의존: U3dBilboard — 누적 거리 표시; 함수: {makeBilboard()}
        동작: 이전 끝 POI 참조를 비운다. 길이가 1000보다 크면 km 소수 한 자리, 아니면 반올림한 m 문자열로 빌보드를 만들고 endPoi로 저장한다.
    checkDistance(point: WorldPositionVector3, target?: WorldPositionVector3) -> number
        동작: 원점이 있으면 target 또는 마지막 원점과의 거리를 구한다. height×2 미만이면 CLOSE=1, 거리+누적 길이가 100000보다 크면 MAXIMUM_SIZE=2, 그 외에는 NONE=0이다.
    sortLineAndMesh()
        동작: 차선 번호별로 이전 순서를 보존해 구간을 모은다. 각 구간의 중앙선부터 좌우 차선 순으로 존재하는 선만 lines에 저장한다. 교차가 없는 도로와 이미 정렬한 도로에서도 같은 순서를 유지한다.
    createEditPoint()
        의존:
            THREE — 양끝 편집 구; 생성자: {new SphereGeometry(), new MeshBasicMaterial(), new Mesh()}; 함수: {computeBoundingSphere()}
            UGroup — 편집점 부모 연결; 함수: {add()}
        동작: 편집점 그룹이나 중심점이 없으면 반환한다. 기존 구가 있으면 제거한다. 이미 접합된 끝은 건너뛰고 나머지 끝에 반지름 width/2, 32×16분할의 흰색·불투명도0.3·깊이 검사 없는 구를 만든다. 도로 이름과 start 또는 end를 지정해 그룹에 추가한다.
    drawIntersection(line: Object3D, points: Array<GeoPosition>, defer: boolean = false) -> Promise<Array<Object3D>>
        의존: U3dApp — 교차점 월드 좌표 변환; 함수: {geographicToVector3()}
        동작:
            대상 선이 없거나 선점 또는 교차점이 두 개 미만이면 기존 자식 배열로 이행한다. 입력 두 점씩 선에 투영해 높이를 개별 보간한다. 길이가 있는 교차 구간을 진행 순서로 정렬해 겹치는 구간을 합친다. 유효한 구간이 없으면 선을 유지한다. 다른 교차로에서 T자로 끝나는 도로도 현재 교차 구간 이후의 남은 선을 보존한다.
            교차 영역 밖의 양의 길이 구간별로 차선 번호와 양쪽 절단점을 보관하고 판정용 선을 만든다.
            원본 선을 새 선들로 교체하고 노면을 갱신 대상으로 표시한다. defer가 false이면 즉시 기하를 갱신한다. 메시 자식 배열로 이행하는 Promise를 반환한다.
    removeAllLine()
        의존: THREE — 도색 속성 변경; 함수: {BufferGeometry.getAttribute()}; 속성 쓰기: {BufferAttribute.needsUpdate}
        동작: 모든 논리 선을 해제하고 lines를 비운다. roadPaint와 roadSolid 중 존재하는 속성을 각각 -1로 채워 모든 윗면 표시를 끄고 재전송을 요청한다.
    #resetLines()
        동작: 기존 선을 비우고 분할 전의 차선 번호별로 새 선을 만든다.
    #initLines()
        동작: 중앙선부터 좌우 차선 순으로 2×line-1개의 논리 선을 생성한다.
    #createLine(laneIndex: number) -> THREE.Line
        의존: THREE — 교차 판정용 선; 생성자: {new Line()}
        동작: 도로 이름과 차선 번호, 빈 점 배열을 지정하고 0번은 중앙선으로 표시한 뒤 반환한다. 별도 표시 메시는 만들지 않는다.
    #updateLine(line: THREE.Line, points: Array<WorldPositionVector3>)
        의존: THREE — 선의 상대 좌표와 누적 거리; 생성자: {new BufferGeometry()}; 함수: {setFromPoints(), computeLineDistances(), dispose()}
        동작: 선에 월드 좌표를 저장한다. 수평 길이가 없으면 교차 도형을 비우고 반환한다. 교차 판정 도형을 갱신하고 이전 기하를 해제한다. 기준점에 대한 상대 좌표로 논리 기하와 누적 거리를 계산한다.
    #removeLine(line: THREE.Line)
        의존: THREE — 개별 자원 해제; 함수: {BufferGeometry.dispose(), Material.dispose()}
        동작: 논리 선이 소유한 기하와 재질을 해제한다.

projectOnLine(points, target)
    의존: THREE — 투영 위치 제한과 보간; 함수: {MathUtils.clamp(), Vector3.clone(), Vector3.lerp()}
    동작: 수평 길이가 있는 각 선분에서 target의 평면 투영점을 구한다. 가장 가까운 선분 번호와 보간 비율의 합, 그 비율로 높이까지 보간한 좌표를 반환한다.
sliceLine(points, start?, end?)
    동작: 지정한 시작점과 끝점 사이의 원래 정점만 순서대로 포함한다. 생략한 양 끝은 원래 선의 끝점을 사용한다. 역방향이나 길이가 없는 구간이면 빈 목록을 반환한다.
findClosedPoint(point, list)
    동작: 비어 있지 않은 list에서 point와 거리가 가장 가까운 인덱스·거리를 찾는다. 반환의 point 필드는 찾은 점이 아니라 입력 point이다.
createLineOLGeome(line)
    의존:
        UDrawArg — 월드 좌표의 경위도 변환; 함수: {getWorldToGeographic()}
        ol — 경위도 선 생성; 생성자: {new geom.MultiLineString()}
    동작: line.points의 월드 좌표를 경위도로 변환해 한 개 선의 MultiLineString으로 저장한다.
createRoadOLGeome()
    의존:
        UDrawArg — 도로 경계의 경위도 변환; 함수: {getWorldToGeographic()}
        ol — 경위도 폴리곤 생성; 생성자: {new geom.Polygon()}
    동작: 기존 도형을 비우고 _shapeVertices를 경위도로 바꾸어 한 개 외곽선 Polygon을 저장한다.
creatNodeArea(nodeList)
    의존:
        THREE — 노드 표시 구 생성; 생성자: {new SphereGeometry(), new MeshBasicMaterial(), new Mesh()}
        UGroup — 노드 표시 그룹 연결; 함수: {add()}
    동작: 각 노드 위치에 반지름 width/2·32×16분할 구를 도로색·불투명도0.5·깊이검사 없이 만들어 nodeGroup에 추가한다.
appendPointsAry(result, target)
    동작: target이 비면 result 원본을 반환한다. result 끝과 target 첫 점이 xyz 모두 같으면 target 첫 요소를 원본에서 제거하고 두 배열을 연결한 새 배열을 반환한다.
appendPointsAryToFront(result, target)
    동작: target이 비면 result 원본을 반환한다. result 처음과 target 끝의 xy가 같으면 target 끝을 원본에서 제거하고 target+result의 새 배열을 반환한다. z는 중복 판정에 사용하지 않는다.
splitPoints(p1, p2, interval)
    의존: THREE.Vector3 — 선분 방향·보간점; 생성자: {new Vector3()}
    동작: 거리/interval을 floor한 step이 0이면 입력점 원본 두 개를 반환한다. 그 외에는 복제 시작점과 interval 간격의 중간점을 만들고 마지막 p2 원본을 덧붙인다.
getUV(v, ratio)
    의존: THREE.Vector2 — UV 생성; 생성자: {new Vector2()}
    동작: 0은(0,0), 1은(0,1), 2는(ratio,0), 3은(ratio,1)을 반환한다. 그 외는 undefined이다.
computeVertex(points, width)
    동작: 인접 중심점 쌍의 시작 양측점을 순서대로 연결하고 마지막 구간의 끝 양측점을 추가한다.
computeShapeVertex(vertices)
    동작: 각 단면의 왼쪽 경계를 순서대로, 오른쪽 경계를 역순으로 연결하고 첫 왼쪽 점으로 닫은 윤곽을 반환한다.
computeFace(start, end)
    의존:
        THREE — 초기 법선 벡터; 생성자: {new Vector3()}
        U3dRecoveredFace3 — 삼각형 구성; 생성자: {new U3dRecoveredFace3()}
    동작: start 이상 end 미만의 각 i에 대해 짝수는(i,i+1,i+2), 홀수는(i+1,i,i+2)로 만들어 면 방향을 맞춘다. 초기 법선은(0,0,1)이다.
extractRoadPoint(point1, point2, width, end)
    의존: THREE.Vector3 — 좌우 경계점; 생성자: {new Vector3()}
    동작: 두 점이 완전히 같으면 빈 배열이다. 진행 방향과 +Z축의 외적으로 수평 수직방향을 구해 길이를 width로 맞추고 양 끝의 ±경계점을 만든다. 계산한 끝 양측점 x가 NaN이면 빈 배열이다. end이면 끝의 음/양 점, 아니면 시작의 음/양 점을 반환한다.
createRoadLine(centers, width, line)
    동작: l=1부터 line 미만까지 width/line×l 거리의 양측 선점을 만든다. 인접 구간 시작점들과 마지막 구간 끝점을 연결해 왼쪽·오른쪽 선 배열을 차례로 반환한다.
debugPOI(ary, color)
    의존:
        U3dPOI — 디버그 점 객체; 생성자: {new U3dPOI()}
        UGroup — 디버그 그룹 연결; 함수: {add()}
    동작: 각 점 위치에 인덱스 라벨과 지정 색상의 POI를 생성하여 모듈 공유 DEBUG_GROUP에 추가한다.
```

## 4. 공통 처리 기준과 제약

```spec
U3dRoadExtension의 인스턴스 메서드는 클래스 본문에 선언하며, 인스턴스의 for...in 순회나 Object.keys(U3dRoadExtension.prototype) 결과에 메서드 이름이 포함되지 않는다.
도로 생성·편집은 기존 center·origin·geometry를 직접 변경한다. 실패 분기 앞에서 일어난 모든 변경을 자동 복구하는 트랜잭션은 없다.
월드 좌표는 center·vertices·논리 선의 points에 유지한다. 렌더링 버퍼에는 기준점에서의 상대 거리를 저장한다. 교차 판정과 저장은 월드 좌표를 사용한다.
모듈의 DEBUG 기본값은 false이다.
점 배열 연결 함수는 경계 중복 제거를 위해 target 원본을 변경한다. 반복 호출자는 원본 길이 변화와 반환 배열의 공유 점 참조를 고려해야 한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
