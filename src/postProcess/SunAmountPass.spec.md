# SunAmountPass 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

현재 장면의 표면 위치·노멀과 공급된 일조량 자료를 사용해 원본 화면 위에 분석 색상을 합성한다.

### 1.2 책임 범위

표출 셰이더·두 표면 버퍼의 생성·크기 갱신·해제, 예약된 자료 갱신의 실행, 좌표 경계·카메라 상태 전달, 두 번의 장면 override 렌더와 전체 화면 합성을 담당한다.

### 1.3 주요 동작 방식

노멀과 위치를 서로 다른 렌더 타깃에 그린 뒤 원본 색상과 함께 GSunAmountShader에 전달한다. 계산된 일조량의 시간 구간은 이 패스에서 다시 분석하지 않는다.

### 1.4 주요 사용처와 연계 대상

URenderer가 SUNAMOUNT 패스로 생성·등록하고 UAnalySun이 자료와 스타일 uniform을 설정한다. UPass의 공통 override 렌더와 GNormalMaterial·GWorldPositionMaterial을 사용한다.

## 2. 요구사항과 품질 기준

```spec
노멀·위치 버퍼는 실제 합성 대상의 물리 픽셀 크기에 맞춘다. 화면·DPR 변경과 오프스크린 출력에서도 생성 당시 크기를 계속 사용하지 않는다.
자료 갱신은 다음 표출 전에 모아 적용하며 원본 일조량·좌표·노멀·스타일과 셰이더 색상 계산 기준을 유지한다.
```

## 3. 정규 자연어 수도코드

```spec
SunAmountPass extends UPass 클래스 정의
    uniforms: object
    sunAmountMaterial: ShaderMaterial
    normalMaterial: GNormalMaterial
    positionMaterial: GWorldPositionMaterial
    normalRenderTarget, positionRenderTarget: WebGLRenderTarget
    fsQuad: FullScreenQuad
    _renderGBuffer: boolean
        createRenderTarget에서 true로 설정한다.
    _pendingUpdate: (() -> void) | undefined
        자료 공급자가 지정한 다음 표출 전 한 번의 갱신이며 후속 예약이 이전 예약을 대체한다.
    #drawingBufferSize: Vector2
        화면의 현재 물리 픽셀 크기 조회에 재사용한다.

    constructor(scene: Scene, camera: Camera, app: U3dApp, width?: number, height?: number)
        의존:
            UPass — 장면·카메라·앱·크기 초기화; 생성자: {super()}
            GSunAmountShader — 표출 셰이더와 초기 uniform; 속성 읽기: {name, uniforms, vertexShader, fragmentShader}
            UniformsUtils — uniform 복제; 함수: {clone()}
            ShaderMaterial — 표출 재질; 생성자: {new ShaderMaterial()}
            GNormalMaterial — 노멀 재질; 생성자: {new GNormalMaterial()}
            GWorldPositionMaterial — 위치 재질; 생성자: {new GWorldPositionMaterial()}
            U3dApp — 위치 경계; 속성 읽기: {_box}
            FullScreenQuad — 화면 합성; 생성자: {new FullScreenQuad()}
            Vector2 — 재사용 화면 크기; 생성자: {new Vector2()}
        동작:
            부모에 인수를 전달하고 표출 uniform을 복제한다. 폭·높이 미지정 시의 512 기본값은 부모가 적용한다.
            표출 셰이더로 depthWrite=false·transparent=false인 재질을 만든다.
            앱 경계로 위치 재질과 노멀 재질을 만들고 경계·두 렌더 타깃을 설정한다.

            표출 재질의 FullScreenQuad를 만든다.

    setBounds() -> void
        의존:
            U3dApp — 위치 경계; 속성 읽기: {_box}
            GWorldPositionMaterial — 위치 경계 설정; 함수: {setUniform()}
        동작: 앱의 min·max 경계 참조를 표출 셰이더와 존재하는 위치 재질의 uniform에 설정한다.

    createRenderTarget() -> void
        의존:
            WebGLRenderTarget — 표면 버퍼 생성; 생성자: {new WebGLRenderTarget()}
            THREE — 형식과 필터; 상수: {NearestFilter, HalfFloatType, RGBAFormat, FloatType}
        동작:
            _renderGBuffer를 true로 설정한다.
            현재 width·height로 두 타깃을 만든다. 두 타깃의 min·mag 필터는 Nearest다.
            노멀은 HalfFloatType을, 위치는 RGBAFormat·FloatType을 사용한다.

    override setSize(width: number, height: number) -> void
        의존: WebGLRenderTarget — 표면 버퍼 크기 갱신; 함수: {setSize()}
        동작:
            각 크기를 내림한 뒤 1 이상으로 보정하여 width·height에 저장한다.
            존재하는 노멀·위치 타깃을 같은 물리 픽셀 크기로 설정한다.

    override dispose() -> void
        의존:
            Texture — 연결된 노멀·위치 텍스처 해제; 함수: {dispose()}
            Material — 표출·노멀·위치 재질 해제; 함수: {dispose()}
            WebGLRenderTarget — 두 타깃 해제; 함수: {dispose()}
            FullScreenQuad — 화면 합성 자원 해제; 함수: {dispose()}
        동작: 대기 중 자료 갱신을 비운 뒤 존재하는 두 입력 텍스처·세 재질·두 렌더 타깃을 dispose하고 fsQuad를 dispose한다.

    override render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget) -> void
        의존:
            UPass — 카메라 디코딩 상태·표면 렌더; 함수: {updateDecodeState(), renderOverride()}
            WebGLRenderer — 화면 크기·합성 대상·클리어; 함수: {getDrawingBufferSize(), setRenderTarget(), clear()}; 속성 읽기: {autoClearColor, autoClearDepth, autoClearStencil}
            FullScreenQuad — 전체 화면 합성; 함수: {render()}
        동작:
            renderToScreen이면 렌더러의 DPR이 반영된 drawing buffer 크기를, 그 밖에는 writeBuffer 크기를 사용해 두 표면 타깃을 맞춘다.

            _pendingUpdate를 읽고 먼저 비운 뒤 존재하는 갱신을 한 번 실행한다. 갱신 중 새로 예약된 콜백은 다음 표출에 남는다.
            표출 재질의 카메라 디코딩 상태를 갱신한다.
            노멀 override 렌더 후 그 텍스처를 tNormal에, 위치 override 렌더 후 그 텍스처를 tPosition에 설정한다.
            readBuffer.texture를 tDiffuse에 설정하고 표출 재질을 fsQuad에 연결한다.
            renderToScreen이면 기본 화면을 대상으로 합성한다.
            그 밖에는 writeBuffer를 대상으로 설정하고 clear가 참이면 렌더러의 각 autoClear 플래그에 맞춰 지운 뒤 합성한다.

    updateState(camera: Camera) -> void
        동작: 전달된 카메라를 현재 camera에 저장한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
