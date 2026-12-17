# U3dFlowPipe 명세

> 상태: 구현 관찰 초안

## 1. 개요

U3dPipe를 확장하여 관 표면에 색 띠·채움·화살표 흐름을 표시한다. 곡선 길이로 미터 속도와 띠 길이를 정규화하여 셰이더에 전달하고, UFlowAnimation이 호출하는 프레임 함수에서 진행·완료·구간 진입과 이탈을 알린다. 좌표 갱신은 관 형상을 교체하며 외곽선은 부모의 파이프 생성 훅과 공통 수명 관리를 사용한다.

## 3. 정규 자연어 수도코드

```spec
FlowStyle 부분 타입 명세
    이 명세에서 사용하는 필드:
        color: Color는 흐름 색이다.
        opacity: number는 흐름 불투명도다.
        bandLength, bandGap, bandNum: number는 띠 길이·간격·수다.
        softness: number는 색 띠 가장자리 또는 채움 경계를 부드럽게 하는 정도다.
        autoNum, isWave: boolean은 연속 띠와 채움 물결 설정이다. autoNum을 켜면 첫 띠 전체가 끝점을 지날 때 회차를 마친다.
        arrowWidth, aroundRepeat: number는 화살표 너비와 둘레 반복 수다.
FlowStyleInput 타입 참조
    FlowStyle의 선택 입력이며 color는 ColorRepresentation도 받는다. 생성 시 색 #ffcc00·불투명도 1·길이 30·수 10·간격 10·softness 0.5·autoNum=false·isWave=true·너비 3·둘레 반복 1로 보완한다.
FlowShader 부분 타입 명세
    이 명세에서 사용하는 필드:
        uniforms: Record<string, IUniform>는 복제할 초기 uniform이다.
        vertexShader, fragmentShader: string은 셰이더 소스다.
FlowUniforms 타입 참조
    이름별 IUniform 사전이다.
OnFlowUpdate 함수 타입 정의
    (timeSec: number, progress: number) -> void
    인터페이스: 현재 파이프를 this로 호출하며 경과 초와 0~1 진행률을 전달한다.
OnFlowComplete 함수 타입 정의
    (timeSec: number, progress: number) -> void
    인터페이스: 현재 파이프를 this로 호출하며 완료 시 진행률 1을 전달한다.
U3dFlowPipeCO extends U3dPipeCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        flowType?: string = 'COLOR_BAND'는 COLOR_BAND·COLOR_FILL·ARROW 중 표현 방식이다.
        flowSpeed?: number = 100은 미터/초 속도다.
        loop?: boolean = true는 반복 설정이다.
        flowStyle?: FlowStyleInput은 흐름 스타일이다.
        onUpdate?: OnFlowUpdate는 프레임 콜백이다.
        onComplete?: OnFlowComplete는 기본 반복 완료 동작을 대체하는 콜백이다.
U3dFlowPipeParam extends U3dPipeParam 부분 타입 명세
    이 명세에서 사용하는 필드:
        name, flowType: string은 이름과 표현 방식이다.
        flowSpeed: number는 저장 속도다.
        flowStyle: FlowStyle은 현재 스타일 참조다.
        radiusSegments: number는 단면 분할 수다.
        positions: Array<GeoPositionVector3>와 vertices: Array<WorldPositionVector3>는 현재 좌표 참조다.
        style: {opcity: number, color: Color | ColorRepresentation}은 본체 스타일이다.
U3dFlowPipeEMI 타입 참조
    U3dPipeEMI에 흐름 이벤트 이름을 추가한다.
U3dFlowPipeEMD: U3dFlowPipeEMI
    의존: U3dPipe — 공통 이벤트; 속성 읽기: {EVENT}
    LOW_UPDATE='flowUpdate', FLOW_END='flowEnd', FLOW_HIT='flowHit ', ENTER='enter ', EXIT='exit '를 추가한다. [확인 Q-001]

U3dFlowPipe extends U3dPipe 클래스 정의
    의존:
        U3dPipe — 관과 외곽선 기반; 상속: {U3dPipe}
        UMesh·subExtends — 메시 기능 혼합; 상속: {UMesh}; 함수: {subExtends()}
    static BASIC_TYPE: string = 'COLOR_BAND'
    static FlowType: object
        COLOR_BAND·COLOR_FILL·ARROW의 같은 이름 문자열 상수다.
    static EVENT: U3dFlowPipeEMI = U3dFlowPipeEMD
    _flowStyle: FlowStyle
    _totalLength: number = 0
    _sectionStart, _sectionEnd: number = 0
    _sectionColor: Color = 흰색
    _sectionOpacity: number = 1
    _sectionEnabled, _sectionHitPrev, _sectionHighlight: boolean = false
    _curve: UCatmullRomCurve3 | undefined
    _pivot: Vector3 | undefined
    _previewPipe: U3dPipe | undefined
    #removePreviewRenderCallback: function | null = null
        미리보기 렌더 콜백을 등록한 앱에서 그 콜백을 제거하는 함수다.

    static isValidFlowType(type: string) -> boolean
        동작: 지원하는 세 문자열 중 하나인지 반환한다.
    constructor(opt: U3dFlowPipeCO = {})
        의존:
            U3dGeometry — 별칭 정규화; 정적 함수: {_normalizeOutlineOptions()}
            U3dPipe — 관 초기화; 생성자: {super()}
            defaultValue — 초기 옵션 보완; 함수: {defaultValue()}
            THREE — 스타일 색상과 해제 이벤트 구독; 생성자: {Color}; 함수: {EventDispatcher.addEventListener()}
        동작:
            외곽선 별칭을 정규화한 옵션으로 부모를 초기화한다. 이름 기본값은 빈 문자열이며 지원하지 않는 flowType은 경고 후 기본 방식으로 보완한다.
            속도·반복·스타일을 저장한다. 입력 Color는 참조를 사용하고 나머지 색상 입력은 Color로 만든다.
            완료 콜백이 없으면 정지·초기화 후 loop가 참일 때 재시작하는 함수를 저장하고, 갱신 콜백이 없으면 빈 함수를 저장한다.
            beforeDispose 이벤트에 애니메이션 정지를, dispose 이벤트에 미리보기 렌더 콜백 해제를 연결하고 초기화한다.
    get isFlowPipe() -> boolean
        동작: _isFlowPipe를 반환한다.
    get flowType() -> string
        동작: _flowType을 반환한다.
    get animation() -> function | undefined
        동작: _animation을 반환한다.
    get totalLength() -> number
        동작: _totalLength를 반환한다.
    get sectionHighlight() -> boolean
        동작: _sectionHighlight를 반환한다.
    getName() -> string
        동작: name을 반환한다.
    getLength() -> number | undefined
        의존: UCatmullRomCurve3 — 현재 곡선 길이; 함수: {getLength()}
        동작: 곡선이 있으면 길이를, 없으면 undefined를 반환한다.
    setLoop(isLoop: boolean) -> void
        동작: _animationLoop를 저장한다.
    getPipeRadius() -> number
        동작: tubeRadius를 반환한다.
    override init() -> void
        의존: U3dGeometry — 초기 좌표 반영; 함수: {setVertex()}
        동작:
            정점이 정의되어 있으면 형상 갱신을 요청하고 기존 재질을 해제한다.
            현재 방식의 재질을 생성하여 ShaderMaterial이면 저장한다. 실패는 console.error로 기록하고 진행한다.
            프레임 함수를 현재 객체에 바인딩해 _animation에 저장한다.
    beforeDispose(_e) -> void
        동작: 애니메이션을 정지·초기화한다.
    override setLayer(layer: U3dLayer | undefined) -> void
        의존: U3dGeometry — 도형의 레이어 연결; 함수: {super.setLayer()}
        동작: 레이어가 달라지면 기존 미리보기 렌더 콜백을 해제한 뒤 부모의 레이어 연결을 호출한다.
    override getParam() -> U3dFlowPipeParam
        의존: U3dPipe — 관 설정; 함수: {super.getParam()}
        동작: 부모 설정에 이름·흐름 속도·스타일·방식·반지름·장력·단면 분할·현재 좌표 참조·본체 style을 더해 반환한다. 본체 불투명도 키는 opcity다.
    setOnUpdate(func: OnFlowUpdate) -> void
        동작: 함수이면 저장하고 아니면 경고하여 기존 콜백을 유지한다.
    setFlowColor(color: ColorRepresentation, opacity?: number) -> void
        의존: THREE — 색상 생성; 생성자: {Color}
        동작: 색상이 미지정이거나 단일 ShaderMaterial이 아니면 종료한다. 달라진 색을 스타일에 복사하고 uFlowColor에 입력 색 객체를 연결한다. opacity가 undefined가 아니면 불투명도 변경을 요청한다.
    setFlowOpacity(opacity: number) -> void
        의존: __GSError__ — 숫자 변환 실패 보고; 함수: {__GSError__()}
        동작: 미지정 입력·단일 ShaderMaterial 부재이면 종료한다. Number 변환 뒤 0~1로 제한하며 NaN은 오류 기록 후 종료한다. 달라진 값만 스타일과 uFlowOpacity에 반영하고 투명 상태를 갱신한다.
    override _setGeometryOpacity(opacity: number) -> void
        의존: U3dGeometry — 공통 불투명도 반영; 함수: {super._setGeometryOpacity()}
        동작: 부모의 공통 불투명도를 반영한 뒤 본체 불투명도 uniform을 가진 단일 ShaderMaterial이면 uBaseOpacity를 갱신하고 투명 상태를 맞춘다.
    setBaseColor(color: ColorRepresentation, opacity?: number) -> void
        의존: THREE — 본체 색상 구성; 생성자: {Color}
        동작: 색상이 미지정이거나 단일 ShaderMaterial이 아니면 종료한다. 본체 색을 Color로 보완해 복사하고 uniform을 갱신한다. opacity를 Number로 변환한 값이 NaN이 아니면 0~1로 제한하고 달라진 값을 본체와 uniform에 적용한 뒤 투명 상태를 갱신한다.
    setFlowOptions(options: Pick<U3dFlowPipeCO, 'flowType' | 'flowSpeed' | 'flowStyle'> = {}) -> void
        인터페이스: 제공한 흐름 표현·미터/초 속도·흐름 스타일 항목을 갱신한다. 생략한 항목은 현재 값을 유지한다.
        처리 기준:
            흐름 타입은 지원하는 세 문자열이며 속도·띠 길이·화살표 너비는 유한한 양수, 띠 개수·둘레 반복 수는 1 이상의 정수다. 띠 간격은 유한한 0 이상의 수, 불투명도와 부드러움은 유한한 0~1 범위이고 autoNum·isWave는 boolean이다.
            타입 오류는 TypeError, 수치 범위 위반이나 미지원 표현 방식은 RangeError, 갱신할 재질이 없거나 만들 수 없으면 Error를 전달한다. 경로 형상과 재생 컨트롤러는 유지한다.
        의존:
            THREE — 흐름 재질 확인·독립 색 저장; 생성자: {Color}; 속성 읽기: {ShaderMaterial, ShaderMaterial.uniforms, ShaderMaterial.transparent}; 속성 쓰기: {ShaderMaterial.transparent, ShaderMaterial.needsUpdate}
            validateSetParam — 흐름 스타일 입력 검증; 함수: {assertBoolean(), assertColor(), assertIntegerAtLeast(), assertNonNegative(), assertPositive(), assertRange()}
        동작:
            입력을 검증하고 현재 재질의 필수 uniform을 확인한다. 표현 방식이 같으면 기존 재질을 사용한다. 바뀌면 새 재질을 준비하고 경과 시간과 방향 uniform을 옮긴다.
            새 색은 별도 Color로 저장하고 지정한 스타일·방식·속도만 반영한다. 스타일 uniform과 재질의 투명 상태를 갱신한다.
            재질이 바뀌었으면 새 재질을 연결한다. 경로 길이가 양수이면 길이 비례 uniform을 갱신하고 교체된 재질은 해제한다.
    changeFlowType(type: string) -> void
        동작:
            단일 ShaderMaterial과 uniform이 없거나 같은 방식이면 종료한다. 미지원 방식은 경고 후 종료한다.
            방식을 먼저 저장하고 새 재질 생성을 시도한다. ShaderMaterial이면 지정 uniform을 옮기고 이전 재질을 해제해 교체하며, 실패는 로그를 남기고 기존 재질을 유지한다.
    copyUniformValues(originMat: ShaderMaterial, targetMat: ShaderMaterial) -> void
        동작: UNIFORM_KEYS의 양쪽에 있는 uniform만 옮긴다. 양쪽 값이 Color이면 복사하고 그 밖의 값은 참조를 대입한다.
    initAnimation(drawArg: UDrawArg) -> void
        의존: UFlowAnimation — 실행 컨트롤러 생성; 생성자: {UFlowAnimation}
        동작: drawArg와 현재 _animation으로 컨트롤러를 생성해 저장한다.
    colorFlowAnimation(timeSec: number) -> void
        의존: UEventDispatcher — 흐름 이벤트 전달; 함수: {dispatchEvent()}
        동작:
            단일 ShaderMaterial 또는 배열에서 barrierMaterial을 제외한 첫 ShaderMaterial을 선택한다. uTime이 없으면 종료한다.
            시간과 현재 loop를 uniform에 반영한다. 띠·화살표의 수동 개수는 셰이더의 표시 길이인 `개수 × (띠 길이 + 간격) - 간격`의 0 이상 값을 선두 도착 위치 1에 더해 기본 종료 위치로 삼는다. 자동 개수는 1에 띠 하나의 길이를 더하고, 채움은 1을 쓴다.
            속도와 시간으로 구한 선두 진행 위치를 기본 종료 위치로 나눈 뒤 0~1로 제한해 _onUpdate와 flowUpdate에 전달한다.
            채움만 기본 종료 위치에 softness를 더하고, 물결이 켜져 있으면 파형과 흔들림 진폭의 절댓값도 더해 먼 끝까지 채우는 종료 위치를 구한다.
            선두 진행 위치가 1 이상이면 매 프레임 flowHit를, 종료 위치 이상이면 _onComplete와 flowEnd를 전달한다. 이후 도착 여부를 포함해 구간 진입·이탈을 판정한다.
    #getBandWindowLength(uniforms: FlowUniforms) -> number
        동작: 띠 길이·간격·수를 정규화 uniform에서 읽고 미지정 값은 0을 쓴다. 띠 수에 길이와 간격의 합을 곱해 마지막 간격을 뺀 뒤, 0 이상인 표시 길이 비율을 반환한다.
    getFlowMat(shader: FlowShader) -> ShaderMaterial
        의존: THREE — uniform 복제·재질 생성; 생성자: {Color, ShaderMaterial}; 함수: {UniformsUtils.clone()}
        동작: 원본 uniform을 복제하여 본체·흐름·구간 스타일을 연결한 새 재질을 만들고 투명 상태를 맞춘다. 본체 opacity가 정확히 0이면 exceptAO=true와 그림자 비활성화를 적용한다.
    #syncMaterialTransparency(material: ShaderMaterial) -> void
        동작: 본체·흐름 또는 활성 강조 구간의 불투명도가 1 미만이면 재질의 투명 설정을 켠다. 설정이 바뀌면 재질 갱신 표식을 켠다.
    #applyFlowStyleUniforms(uniforms: FlowUniforms) -> void
        의존: defaultValue — 미지정 흐름 불투명도의 기본값 적용; 함수: {defaultValue()}
        동작: 현재 색·불투명도·부드러움을 uniform에 저장한다. 셰이더에 각 uniform이 있으면 띠 개수·자동 개수·둘레 반복 수·화살표 너비·물결 설정을 함께 반영한다.
    createFlowMaterial(type: string) -> ShaderMaterial | undefined
        의존: GFlowColorBandShader·GFlowColorFillShader·GFlowArrowShader — 방식별 셰이더
        동작:
            지원하는 세 방식의 셰이더를 선택해 재질을 반환한다. 선택 결과가 없으면 undefined다.
            세 셰이더는 로그 깊이 기능을 끈 경우 gl_FragCoord.z를 초기 프래그먼트 깊이로 사용한 뒤 기존 깊이 오프셋을 적용한다.
            색 띠와 화살표는 개수를 직접 지정한 비반복 재생에서 마지막 꼬리가 끝에 닿으면 흐름 표시를 끝낸다. 화살표는 둘레 반복 좌표를 접기 전에 미분해 가장자리 폭을 구한다.
            색 띠의 경계 폭은 한 주기를 넘지 않는다. 첫 주기 이후에는 직전 띠의 꼬리 감쇠를 이어 적용하여 반복 경계의 색을 연속으로 유지한다.
            색 띠의 마지막 꼬리는 표시 범위 안에서 부드러움에 따라 몸통 색과 불투명도로 감쇠한다. 이 감쇠는 종료 위치를 바꾸지 않는다.
            채움의 부드러운 경계 폭은 softness를 넘지 않는다. 물결의 둘레 위상은 한 바퀴에서 정수 번 반복되어 UV 이음새에서 이어진다.
    flowStart() -> void
        의존: UFlowAnimation — 재생 시작; 함수: {start()}
        동작: 컨트롤러가 있으면 시작한다.
    flowStop(isInit: boolean = false) -> void
        의존: UFlowAnimation — 정지·초기화; 함수: {stop()}
        동작: 컨트롤러가 있으면 isInit으로 정지한다.
    flowResume() -> void
        의존: UFlowAnimation — 재개; 함수: {resume()}
        동작: 컨트롤러가 있으면 재개한다.
    flowPause() -> void
        의존: UFlowAnimation — 일시 정지; 함수: {pause()}
        동작: 컨트롤러가 있으면 일시 정지한다.
    insertFilletPoints(pts: Array<Vector3>, fillet: number = 0.5, minAngleDeg: number = 45) -> Array<Vector3>
        의존: THREE.MathUtils — 각도 환산·범위 제한; 함수: {degToRad(), clamp()}
        동작: 2점 미만이면 빈 배열이다. 양 끝과 중간점을 복사하되 길이 1e-6 미만인 인접 변은 보정하지 않는다. 정규화 방향의 내적이 기준 각도의 cos보다 작으면 각 변 길이의 49%와 fillet 중 작은 거리의 앞·뒤 점을 중간점 양옆에 추가한다.
    override updateVertex() -> void
        의존:
            UCatmullRomCurve3 — 곡선 생성·길이; 생성자: {UCatmullRomCurve3}; 함수: {getLength()}
            THREE — 부모 역행렬·관 생성·기존 형상 해제; 생성자: {TubeGeometry}; 함수: {Matrix4.invert(), BufferGeometry.dispose()}
            U3dOutline(_outlineController) — 렌더 본체의 외곽선 갱신; 함수: {_update()}
        동작:
            입력 정점 또는 유효 정점이 2개 미만이면 종료한다. tension이 0이면 반지름 두 배의 필릿을 추가한다.
            부모 역행렬로 좌표를 변환한다. _pivot이 아직 없을 때만 첫 점으로 저장하고, 변환한 각 점에서 이 피벗을 빼 로컬 경로를 만든다.
            tension·closed의 Catmull-Rom 곡선을 저장한다. 분할 수는 요청 pathSegments와 min(max(32, 점 수×8), 200) 중 큰 값이다.
            기존 geometry를 해제하고 tubeRadius를 그대로 사용한 TubeGeometry로 교체한다. 위치를 피벗에 맞추고 길이 uniform 및 외곽선을 갱신한다.
    updateUniform(length: number) -> void
        의존: THREE.MathUtils — 띠 간격 제한; 함수: {clamp()}
        동작: _totalLength를 저장한다. 단일 ShaderMaterial이면 간격/length를 0~0.95로 제한하고 띠 길이/length·속도/length·구간 설정을 uniform에 반영한다. uPipeRadius는 tubeRadius가 falsy이면 2를 쓴다.
    consoleErrorType(type: string, defaultCreate: boolean = false) -> void
        동작: 지원 방식과 입력값을 경고한다. defaultCreate이면 기본 방식 안내를 덧붙인다.
    disposeMaterial(mat: Material | Array<Material> | undefined) -> void
        의존: THREE.Material — 재질 해제; 함수: {dispose()}
        동작: 정의된 재질 또는 배열의 각 Material을 해제한다.
    override addPosition(x: Vector3 | number, y?: number, z?: number) -> void
        의존: U3dPipe — 좌표 추가; 함수: {addPosition()}
        동작: 미리보기를 종료한 뒤 현재 객체를 수신자로 부모의 좌표 추가를 호출한다.
    show() -> void
        동작: 흐름을 재개하고 visible=true로 둔다.
    hide() -> void
        동작: 흐름을 일시 정지하고 visible=false로 둔다.
    endPreviewPipe() -> void
        의존: U3dPipe — 미리보기 좌표 제거; 함수: {setVertex()}
        동작: 미리보기 렌더 콜백을 해제한다. 미리보기가 있으면 빈 좌표를 적용하고 숨긴다. 객체 참조는 보관한다.
    previewPipe(x: number, y: number, z: number) -> void
        의존:
            THREE·U3dPipe — 미리보기 생성·좌표 반영; 생성자: {Vector3, U3dPipe}; 함수: {Object3D.add(), Object3D.updateMatrixWorld(), U3dPipe.setVertex()}
            U3dLayer — 미리보기가 속한 레이어와 표시 상태; 함수: {getVisible()}; 속성 읽기: {_app}
            U3dApp — 미리보기 렌더 콜백과 WORK 요청; 함수: {isDisposed(), setRenderBefore(), removeRenderBefore(), drawWork()}
        동작:
            레이어가 없으면 종료한다. 기존 마지막 정점과 입력 월드 점 또는 입력 한 점을 미리보기 좌표로 삼는다. 미리보기가 없으면 현재 스타일의 파이프를 자식으로 만든다. 월드 행렬 갱신 뒤 미리보기 위치를 0으로 두고 좌표를 반영하여 보인다.
            기존 정점이 없으면 미리보기 렌더 콜백을 해제하고 종료한다. 레이어의 앱이 사용 가능하고 등록된 콜백이 없으면 미리보기 UUID를 포함한 키로 렌더 직전 콜백을 등록하고 해제 함수를 저장한다.
            등록 직후와 렌더 직전마다 레이어가 등록한 앱에 연결되어 있고 레이어와 도형이 표시 상태이면 drawWork(20)을 호출한다.
    #stopPreviewRender() -> void
        동작: 저장한 해제 함수가 있으면 호출하여 앱에서 렌더 콜백을 제거하고 해제 함수를 null로 초기화한다.
    updatePreviewPipe(opt: object = {}) -> void
        동작: 미리보기와 재질이 없으면 종료한다. opt.color가 truthy이면 색을 바꾸고 opt.opacity가 truthy이면 transparent=true와 해당 불투명도를 적용한다. 0 불투명도는 이 경로에서 적용하지 않는다.
    setSectionHighlightNormalized(start: number, end: number, color?: ColorRepresentation, opacity?: number) -> void
        의존: THREE — 구간 제한·색상; 생성자: {Color}; 함수: {MathUtils.clamp()}
        동작: 두 끝을 0~1로 제한하고 역순이면 교환한다. end>start일 때만 구간을 활성화한다. truthy 색과 number 불투명도를 반영하고 단일 ShaderMaterial의 관련 uniform과 투명 상태를 갱신한다.
    setSectionHighlightByLength(startMeter: number, endMeter: number, color?: ColorRepresentation, opacity?: number) -> void
        동작: 전체 길이가 0 이하이면 종료한다. 두 길이를 전체 길이로 나눠 정규화 구간을 적용하고 _sectionHighlight=true로 둔다.
    clearSectionHighlight() -> void
        동작: 구간 끝과 활성 상태를 0·false로 지우고 단일 ShaderMaterial의 활성 uniform을 0으로 갱신한 뒤 투명 상태를 맞춘다. _sectionHighlight=false로 둔다.
    checkSectionHit(uniforms: FlowUniforms, timeSec: number, progress: number, ended: boolean = false) -> void
        의존: UEventDispatcher·__GSError__ — 구간 이벤트와 오류; 함수: {dispatchEvent(), __GSError__()}
        동작:
            구간이 비활성이면 이전 진입 상태를 false로 지우고 종료한다. 제한한 start>=end이면 오류 기록 후 종료한다.
            속도와 시간으로 선두 위치를 구한다. 수동 띠·화살표는 선두에서 표시 길이를 빼 꼬리를 구한다. 자동 개수와 채움은 꼬리 위치를 0으로 둔다.
            이번 회차가 진행 중이고 선두가 start 이상이며 꼬리가 end 이하이면 겹침으로 본다. 이전에 밖에 있었으면 상태를 true로 바꾸고 enter를 전달한다. 이전에 안에 있었고 꼬리가 end를 초과했거나 회차가 끝나면 상태를 false로 바꾸고 exit를 전달한다.
    getProgressByWorldPoint(worldPos: Vector3) -> number | undefined
        의존: UCatmullRomCurve3·THREE — 곡선 표본과 길이; 함수: {getLengths(), getPoint()}; 생성자: {Vector3}
        동작: 2개 이상의 입력 정점·월드 점·현재 곡선과 양수 길이가 없으면 undefined다. 로컬 곡선의 201개 등매개변수 표본과 입력점을 그대로 비교하여 가장 가까운 표본의 누적 길이/전체 길이를 반환한다. [확인 Q-002]
    removeInvalidPoints(minDistance: number = 0.0001) -> Array<Vector3>
        의존: THREE — 좌표 보완; 생성자: {Vector3}
        동작: Vector3 입력은 원래 참조를, xyz 객체는 새 벡터를 사용한다. 마지막 수락점과 제곱 거리가 minDistance 제곱보다 큰 점만 수락하여 새 배열을 반환한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
