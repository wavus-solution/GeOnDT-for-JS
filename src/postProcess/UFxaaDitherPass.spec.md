# UFxaaDitherPass 명세

> 상태: 구현 관찰 초안

## 1. 개요

공식 Three.js FXAA 셰이더의 계산 뒤에 선택적 Dither를 적용한다. URenderer가 출력 변환 뒤에 등록하는 화면 패스이며, 해상도 설정과 실행 목록은 소유 렌더러가 관리한다. 이 패스는 공유 블루노이즈 텍스처를 빌리고 자체 재질과 화면 사각형의 수명을 관리한다.

## 3. 정규 자연어 수도코드

```spec
UFxaaDitherPass extends ShaderPass 클래스 정의

    #disposed: boolean = false
        소유 자원 해제의 중복 실행 방지 상태

    constructor(blueNoiseTexture: Texture, noiseStrength: number = 1 / 255)
        인터페이스: blueNoiseTexture는 빌려 사용하는 256×256 블루노이즈 텍스처이며 noiseStrength는 출력 RGB에 더할 노이즈 진폭이다.
        처리 기준: 텍스처 표식이 거짓으로 평가되거나 진폭이 유한한 수가 아니면 TypeError를 던진다.
        의존:
            ShaderPass — 기반 화면 패스와 상속 상태; 생성자: {super()}; 속성 읽기: {material, uniforms}
            FXAAShader — 공식 FXAA 구성 재사용; 속성 읽기: {fragmentShader, vertexShader, uniforms}
            three — 노이즈 반복·필터 설정; 상수: {RepeatWrapping, NearestFilter}
            Texture — 공유 노이즈의 샘플링 설정; 속성 읽기: {isTexture}; 속성 쓰기: {wrapS, wrapT, minFilter, magFilter}
        동작:
            텍스처 표식과 유한한 진폭을 검증한 뒤 공식 FXAA 구성을 기반 패스에 전달한다.
            공식 셰이더의 main을 geondtFxaaMain으로 재사용하고 그 함수가 반환한 뒤 Dither를 한 번 적용하는 셰이더를 구성한다.
            useDither가 참이면 픽셀 좌표에 시각과 방향 (17, 31)을 곱한 이동을 더하고 256 주기로 반복하여 노이즈 텍스처의 R을 읽는다.
            읽은 값에서 0.5를 빼고 진폭을 곱한 노이즈를 출력 RGB에 더하며 알파는 유지한다.
            재질의 깊이 검사와 깊이 기록을 끈다.
            빌린 노이즈 텍스처의 두 반복 모드를 RepeatWrapping으로, 두 필터를 NearestFilter로 지정한다.
            기반 패스 생성 뒤 useDither를 참, uBlueNoiseTex를 원본 텍스처 참조, uTime을 0, noiseStrength를 입력 진폭으로 초기화한다.

    updateState() -> void
        의존:
            ShaderPass — 상속한 uniform 상태; 속성 읽기: {uniforms}
            performance — 노이즈 이동 시각; 함수: {now()}
        동작:
            useDither가 참으로 평가되면 현재 시각을 밀리초에서 초로 바꾸어 uTime에 저장한다.
            거짓이면 기존 시각을 유지한다.

    override dispose() -> void
        의존:
            ShaderPass — 소유 재질과 화면 사각형 해제; 함수: {dispose()}
        동작:
            이미 해제한 상태이면 종료한다.
            해제 상태를 먼저 저장한 뒤 기반 패스의 해제를 호출한다.
            빌린 노이즈 텍스처는 해제하지 않는다.

```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
