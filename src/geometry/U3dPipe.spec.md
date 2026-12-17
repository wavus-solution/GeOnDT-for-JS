# U3dPipe 명세

> 상태: 구현 관찰 초안

## 1. 개요

월드 좌표의 경로를 Catmull-Rom 곡선으로 보간하여 원형 단면의 관을 생성한다. U3dGeometry의 좌표·스타일을 상속하고 UMesh를 혼합하여 렌더 메시로 사용한다. U3dFlowPipe는 이 클래스를 상속한다.

좌표 변경에서 버퍼 형식과 연결 관계를 확인하여 본체의 정점·법선과 전용 외곽선 데이터 갱신을 시도하고, 재사용할 수 없으면 형상을 교체한다. 명시적인 반지름·분할·닫힘·장력 변경은 형상을 다시 생성한다. 파이프의 외곽선 생성은 전용 실루엣 메시를 사용하며 공통 컨트롤러가 표시·등록·교체·해제를 관리한다.

## 3. 정규 자연어 수도코드

```spec
U3dPipeCO extends U3dGeometryCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        pathsegments?: number = 64는 경로 분할 수다.
        piperadius?: number = 2는 위도 환산 전 반지름이다.
        radiussegments?: number = 16은 단면 분할 수다.
        radiusSegments?: number = 16은 단면 분할 수의 별칭이다. 두 이름이 있으면 이 값이 우선한다.
        closed?: boolean = false는 경로의 시작과 끝 연결 여부다.
        tension?: number = 0.5는 곡선 장력이다.
        vertices?: Array<WorldPositionVector3>는 월드 경로 좌표다.
        coordinates?: Array<GeoPositionVector3>는 레이어가 월드 좌표로 변환할 위경도 좌표다.

U3dPipeParam extends U3dGeometryStyleParam 부분 타입 명세
    이 명세에서 사용하는 필드:
        piperadius, pathsegments, radiussegments, tension: number는 현재 형상 설정이다.
        closed: boolean은 경로 닫힘 설정이다.

U3dPipeEMI 타입 참조
    U3dGeometryEMI와 같은 이벤트 인터페이스다.

U3dPipeEMD: U3dPipeEMI
    의존: U3dGeometry — 공통 이벤트 복사; 속성 읽기: {EVENT}
    모듈 평가 시 공통 이벤트를 펼쳐 만든 객체다.

U3dPipe extends U3dGeometry 클래스 정의
    의존:
        U3dGeometry — 좌표·스타일 기반; 상속: {U3dGeometry}
        UMesh — 모듈 평가 시 렌더 메시 기능 혼합; 상속: {UMesh}
        subExtends — 메시 기능 혼합; 함수: {subExtends()}

    static EVENT: U3dPipeEMI = U3dPipeEMD
        기반 도형과 같은 이벤트 이름이다.
    pathSegments, tubeRadius, radiusSegments, tension: number
        다음 형상 갱신에 사용하는 경로 분할·반지름·단면 분할·장력이다. 직접 쓰기만으로 형상을 갱신하지 않는다.
    closed: boolean
        다음 형상 갱신에 사용하는 경로 닫힘 설정이다.
    _googleScale: number = 1
        미터 반지름을 월드 길이로 바꾸는 배율이다.
    _needMaterial: boolean
        레이어의 재질 갱신 필요 여부다.

    constructor(opt: U3dPipeCO = {}, isInit: boolean = true)
        의존:
            U3dGeometry — 공통 상태 초기화; 생성자: {super()}; 속성 읽기: {_outlineController}
            U3dOutline(_outlineController) — 외곽선 갱신; 함수: {_update()}
            UMesh — 혼합 생성자 초기화; 생성자: {new UMesh()}
            subExtends — 혼합 생성자 적용; 함수: {subSuper()}
            defaultValue — 파이프 옵션 기본값 선택; 함수: {defaultValue()}
        동작:
            자동 초기화 없이 부모와 UMesh를 초기화한다.
            파이프 필드에 옵션 또는 기본값을 저장한다. radiusSegments가 null 또는 undefined이면 radiussegments를 사용하고 그 값도 미지정이면 16을 사용한다.
            _needMaterial을 false로 저장하고 isInit이 참이면 재질과 초기 형상을 만든다.
            공통 컨트롤러에 외곽선 갱신을 요청한다.

    _init() -> void
        의존:
            THREE — 양면 본체 재질 생성; 생성자: {MeshBasicMaterial}; 상수: {DoubleSide}
            defined — 초기 정점 존재 판정; 함수: {defined()}
            U3dGeometry — 초기 좌표 적용; 함수: {setVertex()}
        동작:
            color로 양면 재질을 만든다. opacity가 1 미만이면 transparent·opacity·needsUpdate를 적용한다.
            _vertices가 정의되어 있으면 setVertex로 좌표 갱신을 요청한다.

    override updateVertex(rebuild: boolean = false) -> void
        의존:
            defined — 정점 존재 판정; 함수: {defined()}
            THREE — 부모 역변환·피벗·새 관 생성; 생성자: {Matrix4, TubeGeometry}; 함수: {BufferGeometry.dispose(), BufferGeometry.computeBoundingBox(), BufferGeometry.computeBoundingSphere()}
            UCatmullRomCurve3 — 로컬 경로 보간; 생성자: {UCatmullRomCurve3}
            UMathEngine — 위도별 반지름 환산; 정적 함수: {getRealScaleAtGeographic()}
            U3dGeometry — 현재 외곽선 조회; 함수: {getOutlineObject()}; 속성 읽기: {_outlineController}
            U3dOutline(_outlineController) — 외곽선 갱신; 함수: {_update()}
            U3dOutline — 기존 외곽선 데이터 재사용; 함수: {updateTubeOutlineGeometry()}
        동작:
            _vertices가 없거나 2개 미만이면 기존 형상을 유지하고 종료한다.
            부모 월드 행렬의 역행렬 또는 단위 행렬로 첫 정점을 변환해 피벗으로 삼는다. 각 정점을 같은 행렬로 변환한 복사본에서 피벗을 빼 로컬 경로를 만든다.
            로컬 경로로 Catmull-Rom 곡선을 만들고 tension·catmullrom 방식·closed를 적용한다.
            첫 위경도 좌표의 y가 null 또는 undefined이면 위도 0을 사용하여 _googleScale을 구하고 tubeRadius에 곱해 월드 반지름을 얻는다. 본체 position에는 피벗을 저장한다.
            rebuild가 거짓이고 현재 TubeGeometry의 경로 분할·단면 분할·닫힘이 같으며, 외곽선이 없거나 닫힌 관이거나 반지름의 양수 여부가 같으면 기존 버퍼 갱신을 시도한다.
            기존 버퍼 갱신이 성공하고 외곽선이 없거나 기존 외곽선 데이터 갱신이 성공하면 종료한다.
            새 TubeGeometry를 만든다. rebuild가 거짓이고 현재 관의 연결 관계가 같으며 외곽선 데이터도 갱신 가능하면 새 position·normal·uv를 기존 버퍼에 복사하고 업로드를 표시한다. 매개변수·프레임을 바꾸고 이미 있는 경계를 재계산한 뒤 임시 새 형상을 해제하고 종료한다.
            재사용하지 못하면 이전 본체 형상을 해제하고 새 형상으로 교체한 뒤 공통 외곽선 갱신을 요청한다.

    override _createOutline(geometry: BufferGeometry, material: Material | undefined, targetMesh: UGeometryOutlineTarget) -> Mesh | undefined
        의존:
            U3dOutline — 기본 형상과 파이프 실루엣 생성; 함수: {INTERNAL.createDefaultOutline(), createTubeOutlineMesh()}
        동작:
            튜브 형상에 본체 재질이 없으면 undefined를 반환한다.
    override setMaterial() -> void
        의존:
            defined — 재질·원래 스타일 존재 판정; 함수: {defined()}
            THREE — 본체 재질 생성; 생성자: {MeshBasicMaterial}; 상수: {DoubleSide}
        동작:
            재질이 없으면 현재 color·opacity로 양면 재질을 만들고 opacity가 1 미만일 때 transparent를 켠다.
            재질이 있으면 _oriColor·_oriOpacity가 미정인 항목을 최초 보관하고 현재 color·opacity·transparent를 적용하여 갱신을 표시한다.
            _needMaterial을 false로 저장한다.

    override setParam(param?: U3dPipeCO) -> void
        의존:
            validateSetParam — 형상 입력 검증; 함수: {assertNonNegative(), assertIntegerAtLeast(), assertFiniteNumber(), assertBoolean()}
            defaultValue — 미지정 값 보존; 함수: {defaultValue()}
            U3dGeometry — 공통 스타일·표시 적용; 함수: {super.setParam()}
        동작:
            인자가 없거나 키가 없는 객체이면 강제 재생성을 선택한다.
            정의된 반지름은 0 이상의 유한한 수, 경로 분할은 1 이상의 정수, 두 단면 분할 이름은 각각 3 이상의 정수, tension은 유한한 수, closed는 boolean인지 먼저 검증한다. 실패하면 예외를 전달한다.
            미지정 형상 값은 현재 값으로 보완한다. 단면 분할은 radiusSegments가 null 또는 undefined이면 radiussegments를 선택한다.
            공통 setParam을 적용한 뒤 파이프 필드를 저장한다. 강제 재생성이거나 형상 값이 바뀌었으면 updateVertex(true)를 실행하고, 그 외에는 추가 형상 갱신을 요청하지 않는다. outline 표시 전환은 앞선 공통 setParam에서 처리한다.

    override getParam() -> U3dPipeParam
        의존: U3dGeometry — 공통 설정 조회; 함수: {super.getParam()}
        동작: 부모 설정에 현재 piperadius·pathsegments·radiussegments·closed·tension을 더한 새 객체를 반환한다. 경로 좌표는 포함하지 않는다.

pipeGeometryUpdates: WeakMap<TubeGeometry, 단면 계산 상태>
    본체 형상별 단면 삼각함수와 재사용 벡터를 보관한다.

updatePipeGeometry(geometry: TubeGeometry, path: Curve<Vector3>, radius: number) -> boolean
    의존:
        THREE — 버퍼 판정·재사용 벡터 구성; 생성자: {Vector3}; 상수: {BufferAttribute}; 함수: {TubeGeometry.computeBoundingBox(), TubeGeometry.computeBoundingSphere()}
        THREE.Curve — 경로 프레임과 단면 중심 계산; 함수: {computeFrenetFrames(), getPointAt()}
    동작:
        position·normal이 Float32Array를 가진 BufferAttribute가 아니거나 itemSize가 3이 아니거나 정점 수가 (tubularSegments+1)×(radialSegments+1)과 다르면 false를 반환한다.
        단면 분할이 같은 캐시가 없으면 각 단면 각도의 sin·음의 cos와 임시 벡터를 만들어 보관한다.
        경로의 Frenet 프레임을 계산하여 본체에 저장한다. 각 경로 단면의 중심과 법선·종법선으로 표면 법선과 반지름만큼 떨어진 정점을 기존 배열에 기록한다. 닫힌 관의 마지막 단면은 첫 단면을 사용한다.
        본체 매개변수의 path·radius를 바꾸고 position·normal의 업로드를 표시한다. UV·인덱스는 유지하며 이미 존재하는 경계 상자·구만 다시 계산한 뒤 true를 반환한다.
```

## 4. 공통 처리 기준과 제약

```spec
공통 좌표·스타일·외곽선 표시 API는 U3dGeometry에서 상속한다. 생성 옵션을 읽는 것과 setParam의 파이프 전용 검증은 같은 단계가 아니다.
본체 형상을 교체할 때 이전 형상은 해제한다. 자동 외곽선의 전용 형상·재질·보조 자원 해제는 U3dOutline의 수명 관리 경로를 따른다.
U3dFlowPipe는 상속한 파이프 외곽선 생성 경로를 사용하며, 이 명세의 구성 소스에는 포함하지 않는다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
