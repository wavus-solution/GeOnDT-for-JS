# URaycaster 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

Three.js Raycaster를 확장하여 객체 가시성·검색 범위·카메라 앵커 목적을 반영한 광선 교차 결과를 제공한다.

### 1.2 책임 범위

광선 설정과 직교 화면 깊이 범위, 객체 및 재질 필터, 객체 재귀 검색, 가속 경로의 메시별 최근접 삼각형 선택과 교차 결과 구성을 담당한다.

### 1.3 주요 동작 방식

일반 검색은 객체의 raycast를 호출한다. 가속을 요청하면 기본 메시에서 표시 가능한 최근접 교차를 선택한다. 카메라 앵커 검색은 사용자 정의 교차의 하위 검색 중단 요청을 따른다. 분석에서 이미 선별한 삼각형 범위는 별도 진입점으로 받아 재탐색을 피한다.

### 1.4 주요 사용처와 연계 대상

U3dApp의 표면 조회, UHeightUtil의 높이 조회, UFrustumHelper의 지형 교차 및 분석 기능에서 사용한다. Three.js Raycaster를 상속하며 UMesh·U3DTilesMesh와 연계한다.

## 2. 요구사항과 품질 기준

```spec
가속 교차의 삼각형 판정 수식, drawRange, 재질 side, 와인딩, 월드 near/far의 양 끝 포함과 동거리 선택 순서를 보존하면서 콜백·임시 할당·불필요한 나눗셈과 제곱근을 줄인다.
로컬 AABB의 정규화한 t에 월드 거리 제한을 직접 적용하지 않는다. 거리 제한은 월드 교차점에서 판정하여 객체 스케일에 따른 잘못된 조기 제외를 방지한다.
직접 삼각형 경로에는 별도 삼각형 BVH를 도입하지 않고 기본 검색 경로의 기존 BVH에는 firstHitOnly 설정을 전달한다. 월드 좌표 변환과 최종 거리 판정을 t 환산이나 제곱한 near/far 비교로 대체하지 않는다.
firstHitOnly는 전체 검색 대상 중 하나만 남기는 설정이 아니다. 기존 메시별 결과 병합과 거리 정렬을 유지하며 숨긴 재질·앵커 후처리에 필요한 교차를 조기에 버리지 않는다.
분석용 후보 생성과 공간 트리 순회는 호출자가 담당한다. 범위 검사는 주어진 자료에 최근접 결과를 누적한다. 반환값 true는 원래 검사로 위임해야 한다는 뜻이며 교차 유무는 누적 결과에서 확인한다.
```

## 3. 정규 자연어 수도코드

```spec
URaycasterCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        usevisible?: boolean
            undefined이면 가시성 필터를 활성화한다.
        useFaster?: boolean
            undefined이면 기본 raycast 경로를 사용한다.
        firstHitOnly?: boolean = false
            지원하는 메시 검색 경로에 메시별 최근접 교차를 요청한다.
        cameraAnchor?: boolean = false
            true인 경우에만 카메라 앵커 전용 검색을 사용한다.
        params?: RaycasterParameters
            기반 Raycaster의 params 위에 덮어쓸 검색 설정이다.

UIntersectOption 부분 타입 명세
    이 명세에서 사용하는 필드:
        searchPosition?: Vector3
        searchRadius?: number
        directionVector?: Vector3
        directionAngle?: number
        isFaster?: boolean
        noLine?: boolean
        noPoint?: boolean
        searchFrustum?: Frustum

UIntersectPoint extends Vector3 부분 타입 명세
    이 명세에서 사용하는 필드:
        meshed_: boolean
        grounded_: boolean

URaycasterMeshRangeQuery 부분 타입 명세
    이 명세에서 사용하는 필드:
        geometry: BufferGeometry
            원본 삼각형 자료
        positions: Float32Array | Float64Array
            기본 xyz 배열
        indices: Uint8Array | Uint16Array | Uint32Array | null
            정점 인덱스 배열 또는 비인덱스 검색
        indirect: Uint16Array | Uint32Array | null
            후보 번호에서 원본 삼각형 번호로의 매핑
        offset: number
            이번 후보 범위의 첫 삼각형 번호
        count: number
            이번 후보 범위의 삼각형 수
        side: Side
            이번 범위의 면 방향
        materialIndex: number
            이번 범위의 원본 재질 번호
        distanceOnly: boolean
            최근접 거리와 점만 필요한지 여부
        hasNormal: boolean
            기본 법선 속성의 존재 여부
        worldDistance: boolean
            월드 거리로 near/far와 최근접을 비교할지 여부
        stopAtNear: boolean
            원본 검사처럼 말단 범위에서 near 일치 이후를 생략할지 여부
        ray: Ray
            이번 검색의 로컬 광선
        worldMatrix: Matrix4
            교차점을 월드로 변환하는 원본 행렬
        worldOrigin: Vector3
            월드 거리의 기준점
        point: Vector3
            이번 로컬 교차점
        worldPoint: Vector3
            월드 거리 비교의 임시 점
        closestPoint: Vector3
            선택한 최근접 로컬 교차점
        near: number
            거리 포함 하한
        far: number
            거리 포함 상한
        closestDistance: number
            선택한 최근접 거리
        closestTriangle: number
            선택한 원본 삼각형 번호
        closestSide: Side
            선택한 면의 방향
        closestMaterialIndex: number
            선택한 면의 원본 재질 번호
        intersection: Omit<Intersection, 'object'> | null
            요청된 최근접 전체 교차 자료
        fallback: boolean
            기존 전체 교차 처리로 위임해야 하는지 여부
        ambiguous: boolean
            같은 로컬 거리에서 점 또는 요청한 표면 자료의 선택이 달라질 수 있는지 여부

URaycaster extends Raycaster 클래스 정의
    의존: Raycaster — 광선 및 near/far·layers·params의 기반 구현; 상속: {Raycaster}

    firstHitOnly: boolean = false
        메시별 최근접 검색 요청이다. 직접 변경할 수 있으며 앵커 및 숨긴 재질 검사 중에는 전체 교차를 위해 일시 해제할 수 있다.
    _useFaster: boolean
    _useVisible: boolean
    #cameraAnchor: boolean
    #rayParams: RaycasterParameters
    #userParams: RaycasterParameters | object
    #screenRayFar: number | undefined
    params: RaycasterParameters
        기반 params와 사용자 설정을 합친 객체이며 외부에서 변경할 수 있다.

    constructor(opt: URaycasterCO = {}, origin?: Vector3, direction?: Vector3, near?: number, far?: number)
        의존:
            Raycaster — 광선·거리·params 초기화; 생성자: {super()}
            defaultValue — undefined인 옵션의 기본값 선택; 함수: {defaultValue()}
        동작:
            origin, direction, near, far를 기반 생성자에 전달한다.
            usevisible과 useFaster가 undefined이면 각각 true와 false를 저장하고 cameraAnchor는 true 여부를 저장한다.
            firstHitOnly가 true일 때만 인스턴스의 firstHitOnly를 true로 저장한다.
            기반 params를 보관하고 opt.params 또는 빈 객체를 덮어쓴 새 params 객체를 만든다.

    get isCameraAnchor() -> boolean
        동작: #cameraAnchor를 반환한다.

    _isExcludedBySearchOption(object: Object3D, option: UIntersectOption | undefined) -> boolean
        동작: 일반 검색과 분석용 후보 선별이 공유하는 제외 조건을 반환한다.

    _intersectMeshRange(object: Mesh, candidates: URaycasterMeshRangeQuery) -> boolean
        동작:
            _useFaster이면 이미 선별한 범위를 직접 검사하고 위임 여부를 반환한다.
            그 밖에는 원본 삼각형 교차로 같은 범위를 검사하고 위임 여부를 반환한다.

    setParams(options: URaycasterCO = {}) -> this
        의존:
            defaultValue — undefined인 옵션의 기본값 선택; 함수: {defaultValue()}
        동작:
            사용자 params와 가시성·가속·앵커 설정을 생성자와 같은 기본값으로 교체한다.
            firstHitOnly가 true이면 최근접 검색 요청을 켜고, false이거나 생략하면 해제한다.
            보관한 기반 params 위에 사용자 params를 덮어쓴 새 params를 저장하고 자신을 반환한다.

    override set(origin: Vector3, direction: Vector3) -> this
        의존: Raycaster — 월드 광선 설정; 함수: {super.set()}
        동작:
            기반 광선을 설정하고 #screenRayFar를 undefined로 해제한 뒤 자신을 반환한다.

    override setFromCamera(coords: Vector2, camera: Camera) -> this
        의존:
            Raycaster — 화면 광선 설정; 함수: {super.setFromCamera()}; 속성 읽기: {ray}
            OrthographicCamera — 직교 카메라 판정; 상수: {OrthographicCamera}
            Vector3 — 화면 깊이 양 끝의 월드 좌표와 거리; 함수: {unproject(), distanceTo()}
        동작:
            기반 화면 광선을 설정하고 #screenRayFar를 해제한다.
            camera가 OrthographicCamera이고 near가 0 미만이면 광선 시작점을 NDC 깊이 -1의 월드 위치로 바꾼다.
                NDC 깊이 1의 월드 위치까지 거리를 #screenRayFar에 저장한다.
            자신을 반환한다.

    override intersectObject(object: Object3D, recursive: boolean = true, result: Array<Intersection> = [], option: UIntersectOption = {}) -> Array<Intersection>
        의존:
            Object3D — 대상 종류와 하위 순회; 함수: {traverse()}; 속성 읽기: {visible}
            UDEF — 타일 가시성 예외; 상수: {UMESH_TYPE._tile}
        동작:
            isCameraAnchor가 참이면 Object3D 여부를, 일반 목적에서는 LineSegments를 제외한 Object3D 여부를 확인하고 부적합하면 result를 반환한다.
            가시성 필터가 켜져 있고 객체가 숨겨졌으며 타일 예외가 아니면 result를 반환한다.
            앵커 목적이면 앵커 검색을 수행한다.
            일반 목적에서 searchPosition·searchRadius가 모두 참이거나 searchFrustum이 있으면 사전 검색을 통과한 대상만 교차 검사한다.
                recursive이면 traverse에서 각 대상을 검사하고 교차 검사의 추가 재귀는 끈다.

                비재귀이면 현재 객체의 사전 검색 뒤 교차 검사를 호출한다.
            그 밖에는 요청된 recursive 값으로 일반 교차 검색을 수행한다.
            표시 조건을 통과하지 않는 교차를 result에서 제거한다.
            result를 distance 오름차순으로 정렬하여 반환한다.

    #isVisibleIntersection(hit: Intersection) -> boolean
        의존:
            defined — 면의 재질 인덱스 존재 판정; 함수: {defined()}
        동작:
            화면 far 제한이 있고 distance가 이를 초과하면 false를 반환한다. 교차 객체에서 material을 읽고 재질이 없으면 false를 반환한다.
            face.materialIndex가 존재하고 재질 배열이면 지정 재질 또는 첫 재질을 선택하고 선택 재질이 없거나 visible이 false가 아니면 true를 반환한다.
            그 밖의 단일 재질은 visible이 false가 아니면 true를 반환한다. face의 재질 인덱스가 없는 배열은 true를 반환한다.

    override intersectObjects(objects: Array<Object3D>, recursive: boolean, result: Array<Intersection> = [], option?: object) -> Array<Intersection>
        동작:
            objects가 배열이 아니면 경고를 출력하고 result를 반환한다.
            각 객체에 별도 결과 배열을 사용하여 검색한다.
            메시 교차점의 geometry.classtype이 UPlaneBufferGeometry이면 grounded_를 true로, 그 밖에는 meshed_를 true로 기록한다.
            기존 result의 object 참조로 호출별 Set을 만들고 같은 object가 없을 때만 검색 결과를 추가한다. 기존 result와 각 검색에서 먼저 나온 교차를 유지한다.
            결과가 있으면 distance 오름차순으로 정렬하여 반환한다.

    #intersectCameraAnchor(object: Object3D, result: Array<Intersection>, recursive: boolean, option: UIntersectOption) -> void
        의존:
            Object3D — 기본 raycast 구분; 함수: {raycast()}; 속성 읽기: {layers, children, visible}
            Mesh — 메시 종류와 기본 교차 구분; 함수: {raycast()}
            UMesh — 기본 프로젝트 메시 교차 구분; 함수: {raycast()}
            U3DTilesMesh — 가속 중 기본 타일 교차 구분; 함수: {raycast()}
            UDEF — 타일 가시성 예외; 상수: {UMESH_TYPE._tile}
            Raycaster — 검색 광선·범위·레이어; 속성 읽기: {ray, near, far, layers}
        동작:
            숨긴 비타일 객체는 가시성 필터가 켜져 있으면 하위 검색도 종료한다.
            선·점 제외 여부를 구한다.
            layers를 통과하고 제외 대상·전부 숨긴 메시 재질이 아니며 허용 종류인 객체만 현재 표면 후보로 삼는다.
            Object3D·Mesh·UMesh의 기본 raycast와 가속 중 U3DTilesMesh의 기본 raycast를 제외한 함수를 사용자 정의 표면으로 구분한다.
            메시 후보는 사전 검색을 통과해야 한다.
            사용자 정의 표면이면 현재 객체를 this로 교차 함수를 호출하고 false 반환 시 자식 검색을 중단한다.
                호출 전 결과 길이부터 새 교차만 검사한다. 추가된 결과가 없으면 기존 목록을 유지한다.
                새 교차를 반환 객체 layers·near/far·searchFrustum·searchRadius·수평 방향으로 거른다.
                반경·방향의 기준점은 searchPosition 또는 광선 시작점이다.
            기본 표면 후보이면 일반 검색을 추가 재귀 없이 수행한다.
            recursive이고 하위 전파가 허용되면 각 자식을 같은 앵커 경로로 검색한다.

    #raycastObject(object: Object3D, result: Array<Intersection>) -> boolean | void
        의존:
            Object3D — 객체의 교차 구현과 전파 반환; 함수: {raycast()}
            Mesh — 메시 재질의 후처리 필요 판정; 속성 읽기: {material}
        동작:
            isCameraAnchor가 참이거나 숨긴 재질이 있는 배열이면 전체 교차가 필요한 것으로 표시한다.
            firstHitOnly가 false이면 현재 객체를 this로 원래 교차 함수를 호출하고 그 반환값을 전달한다.
            앵커 검색이 아니고 숨긴 재질을 포함하는 메시 재질 배열도 아니면 firstHitOnly를 true로 전달해 원래 교차 함수를 호출한다.
            그 밖에는 firstHitOnly를 호출 동안 false로 바꾸어 전체 교차를 요청한다.
                교차 함수의 반환값·예외를 전달하고 finally에서 원래 firstHitOnly를 복구한다.

    #preSearchObject(object: Object3D, searchPosition?: Vector3, searchRadius?: number, directionVector?: Vector3, directionAngle?: number, isFaster?: boolean, searchFrustum?: Frustum) -> boolean
        의존:
            Frustum — 객체의 시야 범위 검사; 함수: {intersectsObject()}
            BufferGeometry — 정점 속성 존재와 경계 구 준비; 함수: {getAttribute(), computeBoundingSphere()}; 속성 읽기: {boundingSphere, boundsTree, morphAttributes}
            Vector3 — 월드 중심 변환과 거리·방향 투영; 함수: {applyMatrix4(), distanceTo(), projectOnVector()}
            Matrix4 — 부모 변환을 포함한 선형 변환 계수; 속성 읽기: {elements}
            Mesh — 기본 정점 조회·교차 함수의 정적 메시 판정; 함수: {getVertexPosition(), raycast()}
            UMesh — 기본 프로젝트 메시 교차 판정; 함수: {raycast()}
            MeshBVH — refit을 반영한 현재 전체 로컬 경계; 함수: {getBoundingBox()}
            Box3 — 원본을 보존한 월드 AABB와 반올림 여유; 생성자: {new Box3()}; 함수: {expandByScalar(), applyMatrix4()}
            Ray — 광선과 월드 AABB의 공간 교차; 함수: {intersectsBox()}
            Raycaster — 광선 시작점과 방향; 속성 읽기: {ray}
        동작:
            isInstancedMesh 또는 isInstancedMesh2이면 true를 반환한다.
            geometry·material·position 속성·matrixWorld 중 하나라도 없으면 false를 반환한다.
            searchFrustum이 있고 객체가 교차하지 않으면 false를 반환한다.
            searchPosition 또는 searchRadius가 falsy이면 true를 반환한다.
            없으면 boundingSphere를 계산하고 로컬 구 중심에 matrixWorld 전체를 적용하여 월드 검색 중심을 만든다. 원본 구는 변경하지 않는다.
            matrixWorld의 선형 변환을 A라 할 때 AᵀA의 절댓값 행 합 중 최댓값의 제곱근에 로컬 반지름을 곱하여 월드 반지름을 구한다.
                부모의 비균일 스케일과 자식 회전이 결합한 전단에서도 경계가 작게 계산되지 않도록 최대 확대율의 상한을 사용한다.
            월드 검색 중심과 searchPosition의 거리가 월드 반지름과 searchRadius의 합을 초과하면 false를 반환한다.
            directionVector와 directionAngle이 truthy이고 수평 방위각 차이가 허용 각도 밖이면 false를 반환한다.
            isFaster이면 월드 검색 중심을 광선 직선에 투영하고 두 점 거리가 월드 반지름 + 50을 초과하면 false를 반환한다.
                _useFaster가 꺼져 있거나 TREE 방식이면 다음 조건도 확인한다. firstHitOnly가 true이며 기본 정점 조회·기본 Mesh 또는 UMesh 교차와 getBoundingBox가 있는 BVH를 사용하는 메시이면 추가 AABB 검사를 한다.
                    스킨 메시와 position morph가 있는 메시에는 추가 검사를 적용하지 않는다.
                    BVH 전체의 현재 로컬 AABB를 임시 상자에 읽어 matrixWorld로 변환한다. geometry.boundingBox에 의존하지 않아 refit 후 오래된 경계로 제외하지 않는다.
                    월드 좌표 크기 또는 1 중 큰 값에 Number.EPSILON * 16을 곱한 여유를 더하여 반올림으로 경계가 줄어드는 것을 피한다.
                    광선이 확장된 월드 AABB와 교차하지 않으면 false를 반환한다. 로컬 진입 t에 월드 거리 제한을 적용하지 않는다.
            나머지는 true를 반환한다.

    #uIntersectObject(object: Object3D, result: Array<Intersection>, recursive: boolean, option: UIntersectOption) -> void
        의존:
            Object3D — 대상별 가시성과 하위 검색; 속성 읽기: {visible, children}
            UDEF — 타일 가시성 예외; 상수: {UMESH_TYPE._tile}
            U3DTilesMesh — 표시 중인 타일의 기본 교차 구현 구분; 함수: {raycast()}
        동작:
            가시성·허용 객체 종류와 선·점 제외 조건을 통과하지 못하면 현재 하위 검색을 종료한다.
            _useFaster가 true이고 기본 정점 조회와 교차 구현을 사용하는 메시이면 메시별 최근접 교차 하나를 result에 추가한다. 교차가 없으면 추가하지 않는다.
                Mesh와 UMesh의 기본 교차, visible이 true인 U3DTilesMesh의 기본 교차가 해당한다. 스킨·인스턴스 메시는 제외한다.
            그 밖에는 객체의 교차 구현에 위임한다. 숨긴 기본 타일은 usevisible이 false여도 자체 표면을 반환하지 않는다. 사용자 정의 교차는 일반 검색과 앵커 검색 모두 유지한다.
            내부 진단 비교는 test가 false인 분기로 실행하지 않는다. 이 비교에만 쓰는 반올림·벡터 차이 함수도 현재 결과에 관여하지 않는다.
            recursive이면 각 자식을 같은 일반 경로로 검색한다.

    #raycastTrianglesLocal(candidates: URaycasterMeshRangeQuery) -> boolean
        동작: 지정 범위의 직접 교차 결과를 누적하고 원래 경로로 위임할 필요가 있는지 반환한다.

    #fastHitMesh(obj: Mesh, candidates?: URaycasterMeshRangeQuery) -> Intersection | boolean | undefined
        의존:
            UDEF — 경계 검사 방식 선택; 상수: {BOUNDING_METHOD, BOUNDING_TYPE.TREE}
            Mesh — 변형을 반영한 정점과 월드 변환; 함수: {getVertexPosition()}; 속성 읽기: {geometry, material, matrixWorld}
            BufferGeometry — 월드 구의 원본과 그리기 범위; 함수: {computeBoundingSphere()}; 속성 읽기: {boundingSphere, boundingBox, drawRange, groups, attributes, morphAttributes, index}
            Ray — 구·상자 및 삼각형 교차; 함수: {recast(), intersectSphere(), applyMatrix4(), intersectsBox(), intersectTriangle()}
            Raycaster — 월드 광선과 거리 한계; 속성 읽기: {ray, near, far}
            Vector2 — 보간한 텍스처 좌표; 생성자: {new Vector2()}
            Vector3 — 월드 교차점과 로컬 법선; 생성자: {new Vector3()}
            Triangle — 선택 면의 보간과 법선; 함수: {getBarycoord(), getNormal(), getInterpolatedAttribute()}
        동작:
            candidates가 있으면 지정 범위만 검사하고 중단 여부를 반환한다.
            범위가 없으면 메시별 최근접 교차를 찾는다. 재질이 undefined이거나 position이 없으면 undefined를 반환한다.
            TREE 방식이고 position 변형 속성이 없으면 firstHitOnly를 일시적으로 true로 설정하고 객체 교차에 위임한다.
                표시 가능한 교차 중 가장 가까운 첫 결과 또는 undefined를 반환한다. 예외가 나도 finally에서 원래 설정을 복구한다.
            나머지는 경계 구가 없으면 계산한다. 월드 구가 없거나 near에서 시작한 광선 구간이 구와 만나지 않으면 종료한다.
            원래 광선을 역행렬로 로컬에 옮긴다. 기존 로컬 경계 상자가 있고 광선이 지나지 않으면 종료한다.
            단일 재질은 drawRange와 정점 또는 인덱스 범위를 겹쳐 검사한다. 배열은 각 그룹을 같은 범위로 제한한다. 빈 범위와 숨긴 재질은 건너뛴다.
            기본 접근자를 쓰는 비정규화 xyz와 단일 인덱스만 배열에서 직접 읽는다. position 변형이 있으면 정점 조회를 사용한다.
            실수 좌표, 인덱스 없음 또는 부호 없는 정수 인덱스, 원래 광선 교차 함수, 삼각형 경계 및 표준 면 방향 조건을 모두 만족하면 직접 수식을 쓴다.
                월드 거리로 비교하고 동거리이면 앞선 면을 유지한다. 위임이 필요하면 이번 범위부터 일반 삼각형 검사로 돌아간다.
            일반 삼각형 검사는 배열 또는 정점·인덱스 접근자로 세 점을 읽고 뒷면이면 순서를 뒤집으며 양면이면 뒷면 제거를 끈다.
                교차점을 월드로 옮겨 near 이상 far 이하이며 기존 거리보다 짧을 때만 선택한다.
            선택한 면이 없으면 undefined를 반환한다. 있으면 정점을 다시 읽고 로컬 무게중심 좌표와 면 법선을 구한다.
            객체, 월드 교차점과 거리, 면 번호, 정점·재질 번호와 면 법선, 무게중심 좌표를 담아 반환한다.
                uv·uv1·normal은 해당 속성이 있을 때 각각 보간한다. 보간 법선이 로컬 광선과 같은 쪽이면 뒤집는다.

```

## 4. 공통 처리 기준과 제약

```spec
useFaster는 기본 메시의 최근접 선택을 제어하고 검색 옵션의 isFaster는 사전 범위 검사를 보강한다. 사용자 정의 교차는 여러 결과를 반환할 수 있다.
기본 검색의 객체 종류 필터는 LineSegments와 그 하위 타입을 제외하고 UGroup·UMesh·U3dGeometry·UScene·Group·Mesh·Object3D 계열을 허용한다.
directionVector를 사용하는 수평 방향 판정은 z 성분을 사용하지 않고 xy의 atan2 각도 절댓값을 도 단위 directionAngle과 비교한다. 기준점과 수평 위치가 같으면 통과한다.
직접 구성한 교차의 point와 distance는 월드 기준이다. face.normal은 로컬 면 법선이며 normal은 속성이 있을 때만 제공하는 로컬 보간 법선이다.
일반 메시 결과에는 다음 검색이 덮어쓰지 않는 점과 보간 자료를 담는다. 범위 검사는 호출자가 제공한 임시 점과 누적 자료를 갱신한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
