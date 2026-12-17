# UEffectComposer 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

`UEffectComposer`는 Three.js `EffectComposer`를 확장하여 후처리용 렌더 타깃 두 개의 MSAA 요청값과 크기를 함께 관리하고, 패스의 실행 순서를 정한다.

### 1.2 책임 범위

- 장치의 최대 표본 수를 반영하여 두 렌더 타깃의 MSAA 표본 수를 생성·변경한다.
- 논리 크기와 픽셀 배율로 두 타깃의 실제 크기를 맞춘다.
- 패스의 `_order`를 기준으로 삽입 위치를 정하고 제거를 기반 composer에 위임한다.

### 1.3 주요 동작 방식

생성 시 색상 타깃을 기반 composer에 넘기고, 렌더 시작마다 보관한 MSAA 요청값과 실제 표본 수의 차이만 적용한다. 패스는 작은 `_order`부터 실행되도록 삽입한다.

### 1.4 주요 사용처와 연계 대상

`URenderer.initComposer()`가 이 composer를 만들며, Three.js `EffectComposer`가 두 타깃 사이의 교환과 후처리 실행을 담당한다.

## 3. 정규 자연어 수도코드

```spec
UEffectComposer extends EffectComposer 클래스 정의
    의존: EffectComposer — 후처리 기반 구현; 상속: {EffectComposer}

    static DEFAULT_MSAA_SAMPLES: number = 2
        생성자에서 요청값이 생략되면 읽는 공개 기본값이다. 외부에서 값을 변경하면 이후 생성자의 기본 인수에 반영된다.

    #msaaSamples: number
        다음 렌더 시작에 적용할 요청 표본 수다.

    constructor(renderer: WebGLRenderer, msaaSamples: number = UEffectComposer.DEFAULT_MSAA_SAMPLES)
        의존:
            WebGLRenderer — 초기 크기·픽셀 배율·표본 상한; 함수: {getSize(), getPixelRatio()}; 속성 읽기: {capabilities.maxSamples}
            Vector2 — 크기 조회용 값; 생성자: {new Vector2()}
            WebGLRenderTarget — 후처리 타깃 생성; 생성자: {new WebGLRenderTarget()}
            THREE — 색상 저장 형식; 상수: {HalfFloatType}
            EffectComposer — 타깃 쌍 초기화; 생성자: {super()}
        동작:
            요청 표본 수를 검사한다.
            렌더러의 논리 크기와 픽셀 배율을 읽고 실제 타깃 크기를 두 값의 곱으로 계산한다.
            HalfFloatType과 resolveDepthBuffer=false를 사용하고, 요청값과 장치 최대 표본 수 중 작은 값을 samples로 설정하여 타깃을 만든다.
            첫 타깃의 텍스처 이름을 EffectComposer.rt1로 설정하고 기반 생성자에 넘겨 두 번째 타깃을 복제하게 한다.
            요청 표본 수와 논리 너비·높이를 보관한다.

    static validateMsaaSamples(msaaSamples: number) -> void
        동작:
            입력이 안전한 정수가 아니거나 0보다 작으면 RangeError를 던진다.

    setMsaaSamples(msaaSamples: number) -> void
        동작:
            요청 표본 수를 검사한다. 실패하면 이전 요청값을 유지한다.
            입력을 #msaaSamples에 저장한다. 타깃 변경은 다음 render 시작에 적용된다.

    override render(deltaTime?: number) -> void
        의존:
            WebGLRenderer — 장치 표본 상한; 속성 읽기: {capabilities.maxSamples}
            EffectComposer — 타깃 접근과 후처리 실행; 속성 읽기: {renderer, renderTarget1, renderTarget2}; 함수: {super.render()}
            WebGLRenderTarget — GPU 자원 재할당 요청; 함수: {dispose()}; 속성 읽기·쓰기: {samples}
        동작:
            보관한 요청 표본 수와 장치 최대 표본 수 중 작은 값을 이번 렌더의 samples로 정한다.
            두 타깃 각각의 samples가 같으면 건너뛴다. 다르면 타깃을 dispose한 뒤 samples를 변경하여 다음 GPU 사용 시 재할당하게 한다. 타깃과 텍스처 객체 참조는 유지한다.
            deltaTime을 기반 render에 넘겨 후처리를 실행한다. 이 실행 도중 들어온 요청 변경은 다음 호출에 반영된다.

    setDrawingBufferSize(width: number, height: number, pixelRatio: number) -> void
        의존:
            EffectComposer — 렌더 타깃 접근; 속성 읽기: {renderTarget1, renderTarget2}; 속성 쓰기: {_pixelRatio}
            WebGLRenderTarget — 타깃 크기 변경; 함수: {setSize()}
        동작:
            픽셀 배율과 논리 너비·높이를 저장한다.
            너비·높이에 픽셀 배율을 곱하여 두 타깃의 크기를 함께 설정한다.

    override insertPass(pass: Pass, order: number) -> void
        의존:
            EffectComposer — 패스 목록·픽셀 배율 접근; 속성 읽기: {passes, _pixelRatio}
            Pass — 삽입 패스의 크기 반영; 함수: {setSize()}
        동작:
            같은 패스가 이미 있으면 상태를 변경하지 않고 종료한다.
            pass._order에 입력 순서를 저장한다.
            기존 패스가 없으면 첫 항목으로 추가하고 크기를 설정하지 않은 채 종료한다.
            입력보다 _order가 큰 첫 패스 앞에 삽입한다. 없으면 마지막에 추가하므로 같은 순서 값끼리는 기존 순서를 보존한다.
            논리 크기와 픽셀 배율의 곱을 각각 내림하여 삽입 패스에 설정한다.

    override removePass(pass: Pass) -> void
        의존:
            EffectComposer — 패스 제거; 함수: {super.removePass()}
        동작:
            pass._order가 truthy이면 속성을 삭제한다. 0 등 falsy 값은 유지한다.
            기반 removePass에 입력 패스를 전달한다.

    getRenderTarget() -> WebGLRenderTarget
        의존: EffectComposer — 첫 타깃 접근; 속성 읽기: {renderTarget1}
        동작: renderTarget1의 원본 참조를 반환한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
