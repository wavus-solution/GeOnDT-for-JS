# UAnalyCustomLand 명세

> 상태: 구현 관찰 초안

## 1. 개요

`UAnalyCustomLand`는 지도에서 그리거나 직접 전달한 외곽선과 목표 높이로 편집 지형을 생성·수정·조회·제거하는 호환 분석 진입점이다. 앱의 공통 지형 편집기가 편집 정의·순서·이력을 소유하고, 이 분석은 확정된 정의를 `CustomLand` 객체와 기존 공간 검색 자료로 투영한다. 미리보기·브러시·실행 취소와 전체 상태 저장은 같은 편집기에 연결한다.

일반 소스는 공개 API, 입력·오류 처리와 수명주기 순서를 담당한다. 비공개 소스는 외곽선·경사·경계 박스와 데이터 레이어 선택을 계산한다. UMF 요청·파싱은 `U3dHeightXYZLayer`, 실제 체적 계산은 `CustomLand`의 책임이며 이 분석은 `getVolume()`으로 진입만 연결한다.

`U3dApp.activeAnalysis('CustomLand')` 또는 `getAnalysis('CustomLand')`로 접근한다. `tutorial-official/customLand.html`은 외곽선·높이·경사 설정을 전달해 생성하고 결과를 조회·수정·제거하는 대표 사용처다.

## 2. 요구사항과 품질 기준

```spec
새 편집의 도형·고도 레이어·경사 자료가 준비되기 전에 기존 편집을 제거하지 않는다.
공통 편집기의 확정·실행 취소·다시 실행·상태 복원 결과를 기존 CustomLand 조회 목록과 공간 인덱스에 반영한다.
레거시 저장 형식으로 표현할 수 없는 브러시 편집을 getParam에서 조용히 누락하지 않는다. 전체 편집 상태는 공통 편집기의 exportState/importState를 사용한다.
경사면은 기존 베벨 메시의 월드 삼각형과 하향 조회 시작 높이를 숫자로 보관하여 기존 사면 형상을 재사용한다.
원본 고도 레이어·drawArg·Three.js 객체는 저장 가능한 편집 정의에 포함하지 않는다.
브러시의 포인터·프레임·표시 자원은 분석이 소유한다. 한 획은 공통 편집기의 한 세션으로 미리보고, 유효한 표본이 있는 획은 포인터 해제 때 실행 취소 한 건으로 확정하며 Escape는 취소한다.
입력 교체·해제는 입력과 카메라 잠금을 즉시 풀고 비동기 세션 종료는 별도로 기다린다. 이전 입력의 종료가 끝나기 전에는 새 획을 시작하지 않는다.
```

## 3. 정규 자연어 수도코드

```spec
UAnalyCustomLandBrushSettings 부분 타입 명세
    이 명세에서 사용하는 필드:
        mode: 'raise' | 'lower' | 'smooth'
            높이기, 낮추기, 주변 높이에 맞춰 다듬기
        radius: number
            0보다 큰 유한한 지상 반경(m)
        strength: number
            높이기·낮추기는 0보다 큰 유한한 중심 높이 변화 속도(m/s), 다듬기는 0 초과 1 이하인 주변 평균 높이의 반영 비율이다.

UAnalyCustomLandBrushInputOptions 부분 타입 명세
    이 명세에서 사용하는 필드:
        mode: 'raise' | 'lower' | 'smooth'
            입력에 연결할 높이기, 낮추기 또는 다듬기 모드
        radius: number
            0보다 큰 유한한 지상 반경(m)
        strength: number
            높이기·낮추기는 0보다 큰 유한한 중심 높이 변화 속도(m/s), 다듬기는 0 초과 1 이하인 주변 평균 높이의 반영 비율이다.
        textureUrl?: string
            실제로 편집한 높이기·낮추기 획에 합성할 이미지 URL이다. 'default'는 기본 편집 지형 이미지이며 생략하면 획 텍스처를 적용하지 않는다.
        onStatus?: function(message: string): void
            진행과 오류 메시지를 받는다.
        createCursor?: function(): UTerrainStamp
            입력 핸들이 소유하고 해제할 원형 표시를 생성한다.

UAnalyCustomLandBrushInput 부분 타입 명세
    이 명세에서 사용하는 필드:
        finish: function(): Promise<void>
            입력을 즉시 멈추고 현재 획의 확정 반영까지 기다린다.
        cancel: function(): Promise<void>
            입력을 즉시 멈추고 미리보기 복원까지 기다린다.
        dispose: function(): void
            입력 리스너와 원형 표시를 해제하고 현재 획을 취소한다.

UAnalyCustomLandDynamicEditSettings 타입 정의
    sizeDegrees: number
        사각형의 가로·세로 위경도 폭(도)이다. 0보다 큰 유한값이다.
    height: number
        목표 해발 고도(m)이다. 유한값을 사용한다.
    textureUrl?: string | null = 'default'
        획에 적용할 이미지 주소다. null이면 텍스처 없이 높이를 반영한다.

UAnalyCustomLandDynamicEditInputOptions 타입 정의
    isEnabled: function(): boolean
        현재 포인터 입력을 시작할 수 있는지 반환한다.
    readSettings: function(): UAnalyCustomLandDynamicEditSettings
        새 획에 고정할 설정을 반환한다.
    onError: function(error: unknown): void
        입력과 반영 실패를 받는다.

UAnalyCustomLandDynamicEditInput 타입 정의
    finish: function(cancel: boolean): Promise<void>
        획 입력을 멈추고 지정한 확정 또는 취소 반영을 기다린다.
    dispose: function(): Promise<void>
        입력 리스너를 해제하고 미리보기 취소 반영을 기다린다.

UAnalyCustomLandBrushStroke 부분 타입 명세
    이 명세에서 사용하는 필드:
        id: string
            공통 편집기의 획 세션 ID
        pointerId: number
            획을 소유한 포인터 ID
        settings: UAnalyCustomLandBrushSettings
            획 시작에 복사한 설정
        point: Vector3
            마지막 지형 위치
        pressure, time: number
            높이기·낮추기의 마지막 압력과 수집 시각(ms)
        pending: Array<UTerrainBrushSample>
            다음 미리보기까지 보관하는 표본
        applying: Promise<void> | null
            진행 중인 한 미리보기
        error: unknown
            미리보기 실패 사유
        hasSamples, cancelled, committed: boolean
            유효한 표본의 존재·취소 요청·확정 여부다. 다듬기는 첫 표본부터 유효하고 높이기·낮추기는 양수 시간 표본이 필요하다.
        control: UMapControls | undefined
            획 시작의 지도 제어기
        controlEnabled: boolean | undefined
            입력 종료 때 복원할 기존 제어 상태

UAnalyCustomLandCO_Content 부분 타입 명세
    이 명세에서 사용하는 필드:
        name?: string
            undefined이면 'CustomLand'이며 앱 편집 목록을 구분하는 키로도 사용한다.
        maxarea?: number
            undefined이면 1000000이다. 선언은 km² 너비로 설명하지만 실제 면적 판정은 _maxArea의 제곱을 사용한다. [확인 Q-005]
        height?: number
            undefined이면 0을 _height에 저장한다. 개별 생성 옵션의 height를 대신 채우지는 않는다.
        style?: CustomLandStyleCO
            draw 생성에 전달할 스타일 원본
        drawStyle?: any
            draw 생성·설정에 전달할 원본

UAnalyCustomLandCO extends UAnalyCO 부분 타입 명세
    UAnalyCustomLandCO_Content를 합성한다. 부모 생성자에는 opt를 전달하지 않는다.

CustomLandStyleCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        fill?: string
            선언 기본값은 'rgba(255,0,0,0.2)'이다.
        stroke?: string
            선언 기본값은 'rgba(255,0,0,0.5)'이다.
        width?: number
            선언 기본값은 1이다.
        radius?: number
            선언 기본값은 3이다. 이 분석의 setStyle은 위 기본값을 직접 주입하지 않는다.

DataOPT_Input 부분 타입 명세
    이 명세에서 사용하는 필드:
        id?: string
            null·undefined이면 GUID를 문자열로 생성한다. 수정 시 기존 ID를 자동 재사용하지 않는다.
        geoVertex: Array<GeoPosition>
            외곽선 위경도 입력. 계산 성공 시 새 Vector3 배열로 교체된다.
        height: number
            목표 지형 높이. 0도 유효하며 입력 전체를 Number로 정규화하지 않는다.
        heightEditOrder?: number
            저장·복원용 앱 내 적용 순번. 제공하면 0 이상 Number.MAX_SAFE_INTEGER 미만 안전한 정수여야 한다. 생략·활성 순번 충돌은 신규 순번을 받고 수정 시 기존 순번을 승계한다.
        inclineEdit?: boolean
            truthy이면 경사 계산 경로를 사용한다.
        insideIncline?: boolean
            inclineEdit도 truthy일 때 내부 경사 생성 경로를 사용한다.
        inclineRate?: number
            사용 시 truthy이면 Number 변환하고 falsy이면 1로 대체한다. 변환 결과를 다시 검증하지 않는다.
        insidePrecision?: number
            내부 경사 보간에서 falsy이면 10으로 대체한다. 정수·양수 검증은 하지 않는다.
        dataLevel?: number
            truthy이면 보존하고 falsy이면 선택 레이어의 _maxlevel로 대체한다.
        name?, textureUrl?: string
            호환 객체의 표시 이름과 확정 후 사용할 텍스처 URL
        useTexture?: boolean
            생략하면 호환 객체의 기본값 true를 사용한다.
        fixedResolution?: number | null
            체적 분석의 미터 표본 간격

DataOPT 부분 타입 명세
    이 명세에서 사용하는 필드:
        id?: string
        geoVertex?: Array<GeoPosition>
        height?, inclineRate?, insidePrecision?, dataLevel?: number
        heightEditOrder?: number
            입력·저장 순번이며 DataOPT_Input과 같은 범위다.
        inclineEdit?, insideIncline?: boolean
            위 입력 필드의 의미는 DataOPT_Input과 같다. 입력과 중간 결과를 같은 옵션 객체에 기록하며 단계별로 미설정일 수 있다.
        insideError?: boolean
            내부 경사 생성 실패 표시. 새 계산 시작 시 자동 초기화하지 않는다.
        drawarg?: UDrawArg
            계산에 사용한 좌표·높이 조회 인자
        center?: WorldPositionVector3
            외곽선 extent 중심의 월드 좌표이며 Z는 렌더 높이 또는 대체값 0이다.
        box?, inclineBox?: UBox3
            기본 편집 영역과 경사 영역의 경계 박스
        geos?: Double_Array<number>
            폐합 지리 좌표. 마지막 항목이 첫 항목과 같은 배열 참조일 수 있다.
        vertex?, inclineVertex?: Array<WorldPositionVector3>
            기본·경사 월드 외곽선
        oriVertex?, textureGeoVertex?, inclineGeoVertex?, drawGeoVertex?: Array<GeoPositionVector3>
            최초 변환 외곽선과 용도별 지리 외곽선. oriVertex는 입력 배열 자체가 아니라 최초 변환 배열이다.
        inclineBevelThickness?, inclineBevelSize?: number
            경사 계산에 사용하는 두께와 버퍼 크기
        url?: string
            선택 레이어의 _baseUrl
        unitHeight?, heightScale?, heightOffset?: number
            선택 레이어에서 전달한 표본 크기와 고도 복원 기본값
        dataLayer?: U3dHeightXYZLayer
            원본 고도 조회를 위임할 실제 레이어 객체
        preparedFeature?: OLFeature
            확정 전 임시 저장소에서 계산한 피처이며 저장 가능한 공통 정의에는 포함하지 않는다.

UAnalyCustomLand extends UAnaly 클래스 정의
    의존: UAnaly — 분석 기반; 상속: {UAnaly}

    name: string = 'CustomLand'
        외부 쓰기가 가능한 분석 이름. 등록·제거 시 현재 값을 앱 편집 목록의 키로 사용한다.
    _classtype: string = 'UAnalyCustomLand'
        부모가 제공한 진단 필드를 이 단위의 이름으로 초기화한다.
    #event: object
        clickId와 dblClickId는 undefined로 시작하는 이벤트 등록 ID다.
    #terrainEditor: UTerrainEditor | null = null
        앱이 소유한 공통 편집기이며 이 분석이 별도의 편집 정본을 만들지 않는다.
    #editorUnsubscribe: Function | null = null
        확정 정의의 호환 객체 투영 구독을 해제하는 함수
    #preparedFacades: Map<string, CustomLand> = 빈 Map
        도형 준비가 끝난 객체를 확정 알림에 넘기는 임시 저장소
    #terrainTextures: Map<string, {land: CustomLand, textureUrl: string, record: UTerrainEditRecord, previewVersion: number | null}> = 빈 Map
        텍스처가 지정된 공통 편집 획의 렌더링 자원을 편집 ID별로 관리한다.
    #brushInput: UAnalyCustomLandBrushInput | null = null
        분석이 소유한 현재 브러시 입력 핸들
    #brushInputSettling: Promise<void> = 완료된 Promise
        교체·해제한 입력의 종료를 이어 기다리며 종료 실패를 다음 조작까지 고정하지 않는다.
    #dynamicEditInput: UAnalyCustomLandDynamicEditInput | null = null
        분석이 소유한 현재 동적 편집 입력 핸들이다.
    #dynamicEditInputSettling: Promise<void> = 완료된 Promise
        교체하거나 해제한 입력의 남은 미리보기 취소를 기다린다.
    _maxArea: number = 1000000
        면적 제한 비교에 제곱하여 사용하는 설정값
    _height: number = 0
        생성 옵션 높이의 보관값이며 현재 단위의 계산 경로에서는 읽지 않는다.
    _endPoint: boolean = false
        더블클릭 완료 시 true, 입력 상태 정리 시 false가 된다.
    _pickList: Array<{x: number, y: number}> = 빈 배열
        현재 외곽선 입력이며 조회 API는 원본 참조를 반환한다.
    _customLandList: Array<CustomLand> = 빈 배열
        생성·복원한 편집 지형 목록
    _selectType: string = 'Polygon'
        지도 입력 방식을 선택한다.
    _poiGroup: UGroup
        입력점과 면적 안내 객체를 연결하는 그룹
    _drawAreaPoi: Object3D | undefined
        마지막 면적 안내 객체
    _areaPoi, _guidPoi: Array<Object3D> = 빈 배열
        면적 안내와 입력점 안내 객체를 각각 보관한다.
    _features: Array<OLFeature> = 빈 배열
        확정한 측정 피처 목록
    _topFeature: Record<string, OLFeature | undefined> = 빈 객체
        ID별 편집 계산 피처
    _style: OLStyle | CustomLandStyleCO | undefined
        스타일 원본
    _drawStyle: OLStyle | undefined
        그리기 스타일 원본
    _draw: UDraw | undefined
        필요할 때 생성하고 정리 시 해제하는 도형 생성기
    _iclineEdit: Object3D | undefined
        setInclineEdit로 저장하는 모델 참조. 생성 옵션의 inclineEdit를 대신하지 않는다.

    constructor(opt?: UAnalyCustomLandCO)
        의존:
            UAnaly — 기본 초기화; 생성자: {new UAnaly()}
            defaultValue — undefined 기본값; 함수: {defaultValue()}
            UGroup — 안내 그룹 생성; 생성자: {new UGroup()}
        동작:
            옵션 없이 부모를 초기화하고 opt가 falsy이면 빈 객체를 사용한다.
            _classtype을 'UAnalyCustomLand'로 지정하고 name·maxarea·height에 undefined 기본값을 적용한다.
            입력·객체·피처·안내 목록을 비우고 Polygon 선택으로 시작한다.
            안내 그룹을 새로 만들고 style·drawStyle은 입력 참조를 보관한다. draw와 마지막 안내는 undefined로 둔다.

    override setApp(app: U3dApp) -> void
        의존:
            UAnaly — 현재 객체에 부모의 앱 연결 적용; 함수: {prototype.setApp.call()}
            U3dApp — 앱의 공통 편집기; 함수: {getTerrainEditor()}
            UTerrainEditor — 엔진용 공유 편집 스냅샷과 해제 알림; 함수: {_addSnapshotListener(), _addDisposeListener(), _getSnapshot()}
        동작:
            앱 연결을 바꾸기 전에 브러시와 동적 편집 입력을 해제한다. 이전 앱의 세션 종료는 별도 대기에 보관한다.
            이전 구독을 해제하고 다른 앱으로 옮기는 경우 이전 호환 객체·인덱스·획 텍스처를 정리한 뒤 부모 setApp에 app을 전달한다. 이전 앱이 소유한 정본 정의는 삭제하지 않는다.
            공통 편집기의 초기 스냅샷에서 호환 객체와 획 텍스처를 맞춘다. 확정 알림은 가져오기·다중 변경, 소유 이름 변경, 직전 투영 실패 또는 이 분석의 호환 객체가 생기거나 사라지거나 바뀌는 경우에 전체 호환 목록을 다시 맞춘다.
            소유 이름과 그리기 인수가 같고 직전 텍스처 동기화가 성공했으면 단일 변경 자료를 전달한다. 그 외에는 전체 스냅샷을 전달한다. 즉시 사각형 미리보기의 새 사각형을 함께 전달하고, 편집기 해제 시 동적 입력과 획 텍스처를 정리한다.

    getTerrainEditor() -> UTerrainEditor
        역할: 브러시·미리보기·실행 취소·전체 상태 저장에 사용하는 앱의 공통 편집기를 반환한다.
        처리 기준: 공통 편집기를 제공하는 앱이 연결되지 않았으면 Error를 던진다.
        동작: 연결된 편집기 원본을 반환한다.

    setBrushInput(options: UAnalyCustomLandBrushInputOptions | null) -> void
        역할: 이 분석에 속한 브러시 입력을 연결하거나 해제한다.
        인터페이스: mode·radius·strength·textureUrl은 연결 때 복사한다. 설정을 바꾸려면 다시 호출하고 입력을 해제하려면 null을 전달한다.
        의존: UAnaly — 연결 앱; 속성 읽기: {_app}
        동작:
            options가 null이 아니면 기존 입력을 해제하기 전에 다음을 검사한다.
                연결 앱이 없으면 Error를 던진다. 옵션이 객체가 아니거나 mode가 raise, lower, smooth 중 하나가 아니면 TypeError를 던진다.
                radius 또는 strength 중 하나라도 양수 유한값이 아니거나 smooth의 strength가 1보다 크면 RangeError를 던진다.
                textureUrl이 주어졌으며 비어 있지 않은 문자열 조건을 충족하지 않으면 TypeError를 던진다.
            기존 입력이 있으면 cancel로 입력을 즉시 멈추고 dispose로 리스너·표시를 해제한다. 이전 종료 대기와 취소 Promise를 합쳐 보관하며 종결 후 여전히 같은 대기이면 완료된 Promise로 교체한다.
            options가 null이면 해제 상태로 끝난다. 옵션이 있으면 도형 입력을 중단하고 이전 종료 대기를 전달해 새 입력을 만들어 소유한다.

    finishBrushInput() -> Promise<void>
        동작: 현재 입력이 있으면 획을 끝내 확정 반영을 기다리고, 없으면 보관한 이전 종료 대기를 반환한다.

    cancelBrushInput() -> Promise<void>
        동작: 현재 입력이 있으면 획을 취소해 미리보기 복원을 기다리고, 없으면 보관한 이전 종료 대기를 반환한다.

    setDynamicEditInput(options: UAnalyCustomLandDynamicEditInputOptions | null) -> void
        역할: 분석에 사각형 동적 편집 입력을 연결하거나 해제한다.
        처리 기준: options가 null이면 입력을 해제한다. 입력을 연결할 때 앱이 없으면 Error를 던진다. 옵션 또는 필수 함수가 없거나 분석 이름이 비어 있으면 TypeError를 던진다.
        동작:
            기존 입력이 있으면 즉시 해제하고 취소 반영 대기를 기록한다. 종료 실패를 진단하고 해당 대기가 끝났으면 완료된 Promise로 교체한다.
            새 설정이 있으면 연결 앱, 공통 편집기, 분석 이름과 이전 종료 대기를 전달하여 동적 편집 입력을 연결한다.

    finishDynamicEditInput(cancel: boolean = false) -> Promise<void>
        동작: 현재 동적 입력이 있으면 확정하거나 cancel이 true일 때 취소한다. 현재 입력이 없으면 이전 입력의 종료 대기를 반환한다.

    #createBrushInput(options: UAnalyCustomLandBrushInputOptions, previousSettling: Promise<void>) -> UAnalyCustomLandBrushInput
        역할: 이 분석의 앱·이름·공통 편집기에 포인터 입력과 획 세션을 연결한다.
        의존:
            UAnaly — 연결 당시 앱; 속성 읽기: {_app}
            options — 진행 안내·원형 표시 생성; 콜백: {onStatus(), createCursor()}
            U3dApp — 캔버스·지형 교차·지도 제어기; 함수: {getDomElement(), closestPointAtPixel(), getMapControl(), isDisposed()}
            UMapControls — 획 시작의 카메라 잠금; 함수: {stopFly()}; 속성 읽기·쓰기: {enabled}
            UTerrainEditor — 획 시작; 함수: {beginSession()}
            UTerrainStamp — 원형 표시의 앱 연결·갱신·해제; 함수: {setApp(), update(), setVisible(), dispose()}
            Web API — 포인터·키·포커스 입력과 표시; 함수: {addEventListener(), removeEventListener(), getBoundingClientRect(), setPointerCapture(), preventDefault(), stopImmediatePropagation(), requestAnimationFrame(), performance.now(), console.error()}; 속성 읽기: {document.hidden}; 속성 읽기·쓰기: {canvas.style.cursor}
        동작:
            연결 당시 앱과 현재 name을 고정하고 mode·radius·strength·textureUrl을 복사하여 이 입력에서 사용한다. 캔버스가 없으면 Error, 이름이 비어 있거나 문자열이 아니면 TypeError를 던진다.
            공통 편집기를 얻고 선택한 원형 표시를 만들어 앱에 연결한다. 표시 연결 실패 시 표시를 해제하고 오류를 다시 던진다.
            진행 획·종료 중 획은 null, 프레임은 null, 해제 여부는 false로 시작한다. 로컬 종료 대기는 previousSettling으로 시작하고 이전 종료 대기 여부는 true로 둔다.
            previousSettling의 성공·실패 모두 이전 종료 대기 여부를 false로 바꾸고 로컬 종료 대기를 완료된 Promise로 바꾼다. 실패는 console과 상태 콜백에 알린다. 해제 후 상태 콜백은 호출하지 않는다.
            포인터 좌표를 캔버스 사각형으로 정규화한다. 유한하지 않거나 0~1 밖이면 지형 위치 없음으로 처리하고, 나머지는 -1~1 좌표로 지형을 조회한다.
            위치·설정이 있으면 캔버스 커서를 crosshair로 바꾸고, 표시가 있으면 반경을 지상 반경 × cosh(월드 Y / 6378137)로 투영 XY에 환산하여 높이기는 파랑, 낮추기는 주황, 다듬기는 청록으로 갱신·표시한다. 위치·설정이 없으면 원래 커서를 복원하고 표시를 숨긴다.
            캔버스의 pointerdown·pointermove, window의 pointerup·pointercancel·keydown은 capture 단계에 등록한다. 캔버스의 pointerleave·lostpointercapture와 window의 blur, document의 visibilitychange도 등록한다.
            pointerdown은 해제된 입력·종료된 앱·왼쪽이 아닌 버튼·주 포인터가 아닌 입력·진행 획이 있으면 무시한다. 그 밖에는 기본 동작과 후속 이벤트 전달을 막고, 이전 종료 대기 또는 종료 중 획이 있으면 상태만 알리고 종료한다.
            지형 위치가 있으면 소유자 name, region null, softness 1인 add 브러시 세션을 시작한다. 최초 표본에 현재 XY와 압력을 담는다. 높이기·낮추기에는 duration 0과 지정된 textureUrl을 넘긴다. 다듬기는 시간·텍스처 없이 첫 표본부터 유효한 획으로 취급한다.
            설정과 위치를 복사하고, 지도 제어기의 기존 enabled를 보관한 뒤 비행을 중단하고 제어를 끄며 포인터를 캡처한다. 표시·진행 안내 뒤 획이 아직 있으면 다듬기 첫 표본의 미리보기를 요청하고 프레임을 예약한다.;
            압력은 양수인 펜 압력을 사용하고 그 밖에는 1을 사용한다. pointermove는 해제된 입력·종료된 앱·진행 획과 다른 포인터를 무시한다. 획이 있을 때 왼쪽 버튼이 없거나 지형을 찾지 못하면 획을 끝내고, 그 밖에는 고정 설정으로 표본을 수집한다. 획이 없으면 입력 생성 때 복사한 설정으로 표시만 갱신한다.
            일치하는 왼쪽 pointerup·blur·문서 숨김은 획을 끝낸다. 일치하는 pointercancel·lostpointercapture 또는 진행 중 Escape는 취소한다. pointerleave는 획이 없을 때만 표시를 숨긴다. 입력 처리 오류는 진단하고 획을 취소한다.
            finish·cancel은 각각 확정·취소로 종료하는 함수를 반환한다. dispose는 반복 호출을 무시하고 해제 상태를 먼저 설정한 뒤 취소를 시작하며 등록한 모든 리스너와 원형 표시를 해제한다. 취소 실패는 진단한다.

        collect(current: UAnalyCustomLandBrushStroke, time: number, point: Vector3, nextPressure: number) -> void
            역할: 브러시 모드에 따라 이동 위치나 누른 시간을 표본으로 수집한다.
            동작:
                다듬기는 XY가 바뀌면 새 위치와 압력을 시간 없이 추가하고 마지막 위치를 갱신한다. 편집기가 경로를 거리에 따라 다시 표본화한다.
                높이기·낮추기는 마지막 수집부터 지난 시간을 초로 환산해 0~0.25초로 제한한다. 투영 XY 이동 거리를 cosh(현재 Y / 6378137)로 나누어 지상 거리로 바꾼다.
                반경의 1/4 간격에 맞춰 구간 수를 올림하고 1~256개로 제한한다. 양수 시간일 때 각 구간 중점의 XY·압력을 보간하고 시간을 균등 배분한다.
                양수 시간 표본을 추가할 때 바로 전 대기 표본과 XY·압력이 같으면 시간만 합치고, 아니면 새 표본을 추가한다. 양수 시간일 때만 hasSamples를 true로 바꾼다. 시간과 관계없이 마지막 위치를 복사하고 압력·시각을 갱신한다.

        submit(current: UAnalyCustomLandBrushStroke, previewStart: boolean = false, useCurrentFrame: boolean = false) -> Promise<void>
            역할: 획의 미리보기 요청을 하나씩 반영한다.
            의존: UTerrainEditor — 표본 추가와 종료 판정; 함수: {_previewBrushSession(), updateSession(), isDisposed()}
            동작:
                진행 중인 반영이 있으면 그 Promise를 반환한다. 오류·입력 해제·편집기 종료 상태이거나 첫 미리보기 요청이 아닌데 대기 표본이 없으면 완료된 Promise를 반환한다.
                대기 배열을 비우고 이전 배열을 세션에 전달한다. useCurrentFrame이 true이면 표본을 모은 프레임에서 반영을 시작하도록 요청하며 그 밖에는 예약 갱신을 요청한다. 요청의 진행 중 Promise를 보관한다. 첫 미리보기는 빈 배열로 세션에 이미 등록한 첫 표본을 표시한다. 실패 원인을 획에 기록하고 아직 진행 획이면 취소를 시작하며 취소 실패를 진단한다. 종결 뒤 진행 중 Promise를 null로 바꾼다.

        tick(time: number) -> void
            의존:
                U3dApp — 앱 종료 판정; 함수: {isDisposed()}
                UTerrainEditor — 편집기 종료 판정; 함수: {isDisposed()}
                options — 실패 안내; 콜백: {onStatus()}
                Web API — 프레임 예약과 실패 진단; 함수: {requestAnimationFrame(), console.error()}
            동작:
                프레임 핸들을 비우고 진행 획이 없으면 종료한다. 입력 해제·앱 종료·편집기 종료이면 취소를 시작하고 종료한다.
                높이기·낮추기는 마지막 수집 후 1/30초 이상 지났으면 같은 위치·압력으로 정지 시간을 수집한다. 모든 모드의 대기 표본을 매 프레임 제출한다. 높이기·낮추기의 제출에는 현재 프레임 반영을 요청한다. 다음 입력 프레임을 예약한다.;
                프레임 처리 오류는 진단하고 획을 취소한다.

        endStroke(cancel: boolean) -> Promise<void>
            역할: 입력 잠금을 즉시 풀고 미리보기·확정 또는 복원을 순서대로 마친다.
            의존:
                U3dApp — 앱 종료 판정; 함수: {isDisposed()}
                UMapControls — 기존 카메라 제어 복원; 속성 쓰기: {enabled}
                UTerrainEditor — 종료 판정·확정·취소; 함수: {isDisposed(), commitSession(), cancelSession()}
                UTerrainStamp — 원형 표시 숨김; 함수: {setVisible()}
                options — 종료·실패 안내; 콜백: {onStatus()}
                Web API — 입력 잠금 해제·실패 진단; 함수: {performance.now(), cancelAnimationFrame(), hasPointerCapture(), releasePointerCapture(), console.error()}; 속성 쓰기: {canvas.style.cursor}
            동작:
                진행 획이 없으면 표시를 숨기고 현재 종료 대기를 반환한다. 이때 cancel이고 아직 확정하지 않은 종료 중 획이 있으면 그 획에도 취소를 표시한다.
                높이기·낮추기의 확정 요청이고 오류가 없으면 마지막 정지 시간을 수집한다. 획의 취소 여부를 기록하고 진행 획을 비운 뒤 종료 중 획으로 옮긴다. 프레임을 취소하고 기존 카메라 enabled·포인터 캡처·표시를 즉시 복원한다.
                비동기 종료 대기를 보관한다. 진행 중 반영을 기다린 뒤 취소·해제·앱 및 편집기 종료·오류가 없을 동안 남은 표본을 순차 제출한다.
                편집기가 종료됐으면 세션 함수를 호출하지 않고 끝낸다. 취소·해제·앱 종료·오류·유효한 표본 없음이면 cancelSession을 호출하고 복원 완료를 기다린다. 기록한 반영 오류가 있으면 그 오류를 다시 던진다.
                그 밖에는 commitSession을 호출하고 확정 여부를 기록한 뒤 receipt.applied까지 기다려 완료를 알린다.
                세션 종료 호출이 정상 반환했다고 기록하기 전에 실패했고 편집기가 살아 있으면 cancelSession으로 복원을 시도한다. 복원 오류는 진단하고 원래 오류를 전파한다. 성공·실패 모두 종료 중 획을 비우고 로컬 종료 대기를 완료된 Promise로 바꾸어 이후 작업에 실패를 고정하지 않는다.

    override active() -> void
        의존:
            UAnaly — 활성화와 앱 참조; 함수: {prototype.active.call()}; 속성 읽기: {_app}
            U3dApp — 안내 장면; 속성 읽기: {_sceneComment}
            THREE.Object3D(_sceneComment) — 안내 그룹 연결; 함수: {add()}
        동작:
            브러시 입력을 먼저 해제한다.
            부모 활성화 뒤 입력 이벤트를 등록한다.
            앱이 falsy이면 종료하고, 아니면 안내 그룹을 앱의 주석 장면에 추가한다.

    override deactive() -> void
        의존: UAnaly — 활성 상태와 비활성화; 속성 읽기: {_isActive}; 함수: {prototype.deactive.call()}
        동작:
            활성 여부를 확인하기 전에 브러시 입력을 해제한다.
            _isActive가 falsy이면 종료한다.
            _isActive가 truthy이면 부모 비활성화 후 입력을 중단한다.

    override addDefaultEvent() -> void
        의존:
            UAnaly — 연결 앱; 속성 읽기: {_app}
            U3dApp — 모드와 이벤트; 속성 쓰기: {_mode}; 함수: {setPolygonMeasureType(), on()}; 상수: {EVENT.CLICK, EVENT.DBLCLICK}
            UDEF — 분석 모드; 상수: {APP_MODE._AVERAGEHEIGHT}
        동작:
            두 등록 ID 중 하나라도 undefined가 아니면 기존 입력을 중단한다.
            _app이 truthy일 때만 다음 등록 단계를 진행하며, falsy이면 종료한다.
                앱 모드를 _AVERAGEHEIGHT로 정하고 다각형 측정 모드를 설정한다.
                앱 생성자의 CLICK·DBLCLICK 이벤트에 현재 분석 객체를 this로 묶은 callback을 등록하고 반환 ID를 보관한다.

    stopDraw() -> void
        의존:
            UAnaly — 연결 앱; 속성 읽기: {_app}
            U3dApp — 이벤트 해제; 함수: {unkey()}; 상수: {EVENT.CLICK, EVENT.DBLCLICK}
            defined — 등록 ID 존재 판정; 함수: {defined()}
        동작:
            _app이 truthy일 때 다음을 수행하며, falsy이면 ID·입력 상태를 유지한 채 종료한다.
                null·undefined가 아닌 각 ID에 대해 이벤트 종류와 ID로 해제하고 해당 ID를 undefined로 바꾼다.
                이후 입력 상태를 정리한다.

    setCustomLandToApp(customLand: CustomLand, sequence?: number) -> void
        의존:
            UHeightEditOrderManager — 편집 순서 등록; 정적 함수: {forApp()}; 함수: {register()}
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            U3dApp — 분석별 편집 Set과 인덱스; 속성 읽기: {_editHeightBoxList}; 함수: {getIndexManager()}
            CustomLand — 사용할 경계 선택; 함수: {getInclineEdit(), getInclineBox(), getBox()}
            UIndexManager — 공간 등록; 함수: {insert()}
            defined — 경계 존재 판정; 함수: {defined()}
        동작:
            공통 편집기가 있으면 호환 객체를 저장 가능한 정의로 변환해 add 변경을 준비·확정한다. 알림에서 호환 목록을 투영하고 receipt.applied를 객체에 기록하며 실패는 진단한다.
            높이·영역·경사 조회 함수를 재정의한 객체는 직렬화로 동작을 보존할 수 없으므로 TypeError로 거절한다.
            이미 같은 정의에 연결된 객체의 재등록은 아무 변경 없이 종료하며 다른 편집기에 연결된 객체는 TypeError로 거절한다.
            공통 편집기가 없는 호환 앱에서는 아래 기존 등록 경로를 수행한다.
            앱별 순서 관리자에 분석 이름·객체·선택적 순번을 먼저 등록한다. 같은 객체는 순번을 유지하며 같은 분석의 다른 객체가 같은 문자열 ID를 쓰면 오류다. 제공 순번이 활성 순번과 충돌하면 신규 순번을 받는다.
            현재 name의 앱 편집 Set을 만들거나 재사용하여 객체를 추가한다.
            경사 편집이면 경사 박스, 아니면 기본 박스를 얻는다. 박스가 null·undefined이면 Set 등록은 남긴 채 종료한다.
            박스의 XY 범위와 객체, 새 metadata Map을 'CustomLand' 인덱스에 등록한다.

    areaPoiClear() -> void
        의존:
            UDEF — 안내 객체 해제; 함수: {disposeObject3D()}
            UGroup — 안내 연결 제거; 함수: {remove()}
        동작: 면적 안내 목록이 없거나 비었으면 종료한다. 아니면 각 객체를 해제·제거하고 _areaPoi를 새 빈 배열로 바꾼다. _drawAreaPoi는 바꾸지 않는다.

    setInclineEdit(inclineEdit: Object3D) -> void
        인터페이스: 선택된 모델 참조이며 경사 생성 여부를 정하는 boolean 옵션이 아니다.
        동작: 입력을 _iclineEdit에 저장한다.

    setStyle(style: OLStyle | CustomLandStyleCO) -> void
        의존: UDraw — 스타일 전달; 함수: {setStyle()}
        동작: 원본 style을 저장하고 _draw가 truthy이면 그대로 전달한다. 누락 필드의 기본값을 이 메서드에서 채우지 않는다.

    setDrawStyle(style: OLStyle) -> void
        의존: UDraw — 그리기 스타일 전달; 함수: {setDrawStyle()}
        동작: 원본 style을 저장하고 _draw가 truthy이면 그대로 전달한다.

    override clear(useRemoveEditLandAll?: boolean) -> void
        의존:
            defined — null·undefined 판정; 함수: {defined()}
            UAnaly — 부모 정리; 함수: {prototype.clear.call()}
        동작:
            브러시 입력을 먼저 해제한다.
            useRemoveEditLandAll이 null·undefined이면 true로 대체한다.
            useRemoveEditLandAll이 truthy이면 편집 지형을 모두 제거한다.
            부모를 정리한 뒤 입력 상태와 내부 도형 생성기를 순서대로 정리한다. false여도 이 단계는 수행한다.

    getGeoVertex() -> Array<{x: number, y: number}>
        동작: 현재 _pickList 원본 참조를 반환한다.

    checkHeightByLayer(box: UBox3) -> boolean
        의존:
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            U3dApp — 고도 레이어 목록; 함수: {getHeightLayers()}
            U3dHeightLayer — 표시·경계 조회; 함수: {getVisible(), getBoundingBox()}
            THREE.Box3 — 교차 판정; 함수: {intersectsBox()}
        동작:
            입력 박스를 복제하고 복제본 min.z와 max.z만 0으로 바꾼다.
            표시값이 정확히 false인 레이어는 건너뛴다. 나머지 실제 경계와 복제본이 교차하면 즉시 true, 끝까지 없으면 false를 반환한다.
            레이어 박스의 Z는 바꾸지 않으므로 단순 XY 교차만으로 판정하지 않는다.

    getParam() -> Array<CustomLandCO & {heightEditOrder?: number}>
        의존:
            CustomLand — 재생성 파라미터; 함수: {getParameter()}
            UHeightEditOrderManager — 등록 순번 조회; 정적 함수: {forApp()}; 함수: {getSequence()}
        동작:
            공통 편집기가 있으면 이 분석 이름의 확정 정의를 순서대로 조회하고 현재 호환 파라미터에 record.id와 record.order를 기록해 반환한다.
            legacyOptions가 없거나 단일 다각형 외곽선의 setHeight·legacySlope로 표현할 수 없으면 전체 상태를 getTerrainEditor().exportState()로 저장하도록 안내하는 Error를 던진다.
            공통 편집기가 없으면 순서 관리자를 조회하고 각 객체의 getParameter 반환 항목에 등록 순번이 있을 때 heightEditOrder를 기록한 뒤 새 배열에 담는다.

    setParam(param: Array<CustomLandCO & {heightEditOrder?: number}>) -> void
        의존:
            UHeightEditOrderManager — 저장 순번 사전 검증; 정적 함수: {validateSequence()}
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            CustomLand — 복원 객체; 생성자: {new CustomLand()}
            U3dApp — 지형 갱신; 함수: {updateHeightLayers()}
        동작:
            모든 항목의 선택적 순번을 상태 변경 전에 검증한다. 타입 오류는 TypeError, 정수·허용 범위 오류는 RangeError를 그대로 전달한다.
            공통 편집기가 있으면 각 위경도 입력을 준비한 뒤 공통 정의로 추가하고 비동기 반영 실패를 진단한다. 기존 목록을 비우지 않으며 전체 배열이 하나의 원자적 트랜잭션인 것은 아니다.
            공통 편집기가 없을 때는 아래 기존 경로를 수행한다.
            항목마다 CustomLand를 생성하고 기존 목록 뒤에 추가한 뒤 해당 heightEditOrder로 앱에 등록한다. 순번이 없으면 신규 순번을 발급한다.
            항목의 inclineBox가 truthy이면 그것을, 아니면 box를 사용하여 지형을 갱신한다. 입력 재계산·중복 ID 검사·기존 목록 초기화는 하지 않으며 예외를 그대로 전달한다.

    setSelectType(type: string) -> void
        동작: type이 'Polygon' 또는 'Box'일 때만 _selectType을 바꾸고 그 밖의 값이면 유지한다.

    getFeatures() -> Array<OLFeature>
        동작: _features 원본 참조를 반환한다.

    addEditLand(options: DataOPT_Input) -> Promise<void>
        의존: Web API — 폐기 예정 경고; 함수: {console.warn()}
        동작: addCustomLand 사용을 안내하는 경고를 출력한 뒤 입력을 전달하고 결과를 그대로 반환한다.

    getEditLand() -> Array<CustomLand>
        의존: Web API — 폐기 예정 경고; 함수: {console.warn()}
        동작: getCustomLandList 사용을 안내하는 경고를 출력한 뒤 해당 반환값을 전달한다.

    addCustomLand(options: DataOPT_Input) -> Promise<void>
        인터페이스: 공개 선언은 단일 옵션이다. 런타임은 Array 입력도 처리한다. [확인 Q-003]
        의존:
            UAnaly — 연결 앱; 속성 읽기: {_app}
            deferredPromise — 완료 객체; 함수: {deferredPromise(), then(), catch(), resolve(), reject()}
            UDraw — 도형 생성기 준비; 생성자: {new UDraw()}; 함수: {setApp()}
            U3dMessage — 동기 예외 기록; 정적 함수: {error()}
        동작:
            새 deferredPromise를 만들고 _draw가 falsy이면서 앱이 truthy이면 현재 스타일로 UDraw를 생성해 앱을 연결한다.
            options가 Array이면 항목별 추가 함수를 현재 this와 입력에 묶고 Promise 체인으로 순차 실행한다. 앞 항목이 거절되면 뒤 항목은 실행하지 않으며 전체 결과를 resolve 또는 reject한다.

            Array가 아니면서 Object이면 한 항목을 즉시 추가하고 그 완료·실패를 전달한다.
            두 종류에 속하지 않는 입력은 TypeError로 거절한다. try 안의 동기 예외는 반환 Promise로 전달하고 '2613781' 오류를 기록한다.
            deferredPromise를 반환한다. 이미 추가한 항목은 후속 실패 시 되돌리지 않는다.

    editCustomLand(id: string, option: DataOPT_Input) -> Promise<void> | undefined
        의존:
            UHeightEditOrderManager — 저장 순번 검증과 수정 전 순번 조회; 정적 함수: {validateSequence(), forApp()}; 함수: {getSequence()}
            defined — 인수·단계 결과 검사; 함수: {defined()}
            UAnaly — 연결 앱; 속성 읽기: {_app}
            CustomLand — 이전 중심 조회; 함수: {getCenter()}
            deferredPromise — 완료 객체; 함수: {deferredPromise(), resolve(), reject()}
            UDraw — 도형 생성기 준비; 생성자: {new UDraw()}; 함수: {setApp()}
            __GInfo__ — 레이어 선택 실패 안내; 함수: {__GInfo__()}
            Web API — 필수 인수 누락 안내; 함수: {console.error()}
        동작:
            id 또는 option이 null·undefined이면 로그 후 undefined를 반환한다. 제공한 heightEditOrder를 기존 객체 삭제 전에 검증하며 잘못된 값의 동기 오류는 그대로 전달한다. 해당 객체가 없을 때는 undefined다.
            공통 편집기에 연결된 객체이면 기존 editId·order를 유지하며 새 도형·경사·고도 레이어를 먼저 준비하고 update 변경을 확정한다. 준비 실패는 기존 편집을 유지하고 Promise로 거절한다. 확정 뒤의 비동기 반영 완료는 반환 Promise에 전달한다. 활성 고도 배치에서는 등록 완료까지만 반환하고 배치 종료가 최종 반영을 기다린다.
            공통 편집기가 없는 호환 앱에서는 아래 기존 경로를 수행한다.
            연결 앱이 있으면 기존 객체의 순번을 보관하고 앱·등록이 없으면 undefined를 사용한다. 기존 등록은 단일 제거 경로에서 해제한다.
            기존 중심 참조를 보관하고 deferredPromise를 만든다. 새 옵션 준비 전에는 기존 객체를 제거하지 않는다.
            draw가 없고 앱이 있으면 생성·연결한다. 전달받은 option을 기존 파라미터와 병합하지 않고 기본 편집 옵션으로 계산하며 결과가 없으면 reject한다.
            새 중심이 존재하고 X·Y 각각의 floor 값 차이의 절댓값이 모두 4 미만이면 새 중심의 Z만 기존 Z로 덮는다.
            inclineEdit가 truthy이면 경사 옵션을 계산하고 결과가 없으면 reject한다.
            현재 고도 목록으로 데이터 옵션을 선택한다. 실패하면 안내 후 reject한다.
            모든 입력 준비 뒤 기존 객체를 제거한다.
            보관한 순번을 새 객체 생성에 전달한다. ID·높이·도형 변경은 순번을 승계하고 입력에 있는 다른 순번보다 기존 순번이 우선한다. 생성 결과와 무관하게 입력 상태를 정리하고 resolve한다. 새 ID는 option.id 또는 새 GUID다. [확인 Q-002]
            별도 바깥 catch가 없으므로 보호되지 않은 단계의 예외는 그대로 호출자에게 전달된다.

    getCustomLandList() -> Array<CustomLand>
        의존: defined — 목록 존재 판정; 함수: {defined()}
        동작: _customLandList가 null·undefined이 아니면 원본을, 아니면 새 빈 배열을 반환한다.

    getCustomLand(id: string) -> CustomLand | undefined
        동작: _customLandList에서 id가 엄격 일치하는 첫 객체를 반환하고 없으면 undefined를 반환한다.

    removeEditLandById(id: string) -> void
        의존:
            CustomLand — 객체 해제; 함수: {dispose()}
            UDraw — 마지막 도형 생성기 해제; 함수: {dispose()}
        동작:
            공통 편집기가 있으면 이 분석 이름과 같은 ID의 정의를 찾아 remove 변경을 확정하고 비동기 반영 실패를 진단한다. 없으면 종료한다.
            공통 편집기가 없는 호환 앱에서는 아래 기존 경로를 수행한다.
            목록에서 ID가 같은 첫 객체를 찾고 없으면 종료한다.
            앱 등록을 제거한 뒤 현재 목록에서 객체의 위치를 다시 찾아 dispose하고 목록에서 제거한다.
            목록이 비었고 draw가 truthy이면 draw를 해제하고 undefined로 바꾼다. 예외는 그대로 전달한다.

    removeCustomLandById(id: string) -> void
        동작: ID를 전달하여 삭제를 실행하고 반환값을 그대로 전달한다.

    removeEditLandAll() -> void
        의존:
            UHeightEditOrderManager — 분석의 활성 편집 순번 해제; 정적 함수: {forApp()}; 함수: {remove()}
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            U3dApp — 앱 편집 목록·갱신; 속성 읽기: {_editHeightBoxList}; 함수: {getIndexManager(), updateHeightLayers()}
            CustomLand — 박스 조회와 해제; 함수: {getInclineEdit(), getInclineBox(), getBox(), dispose()}
            UIndexManager — 공간 등록 제거; 함수: {remove()}
            defined — 박스 존재 판정; 함수: {defined()}
        동작:
            공통 편집기가 있으면 이 분석 이름의 모든 정의를 순서대로 remove 확정하고 실패를 진단한 뒤 측정 피처와 draw를 정리한다. 브러시 등 호환 객체를 만들지 않는 정의도 제거 대상이다.
            공통 편집기가 없는 호환 앱에서는 아래 기존 경로를 수행한다.
            현재 name의 앱 편집 Set을 먼저 삭제한다.
            각 객체의 순번 등록을 먼저 해제하고 경사 여부에 맞는 박스를 고른다. 박스가 null·undefined이면 그 객체의 인덱스 제거·지형 갱신·dispose를 건너뛴다.
            박스가 있으면 인덱스에서 제거하고 지형을 갱신한 뒤 객체를 dispose한다.
            순회 후 목록을 새 빈 배열로 바꾸고 측정 피처와 내부 draw를 정리한다. _pickList·_endPoint를 초기화하는 경로는 호출하지 않는다.

    removeCustomLandAll() -> void
        동작: 전체 제거를 실행하고 반환값을 전달한다.

    getVolume(id: string, progressFunc?: Function) -> Promise<CustomLand> | undefined
        의존:
            defined — 대상 존재 판정; 함수: {defined()}
            CustomLand — 토공량 분석 진입; 함수: {getVolume()}
        동작: ID로 객체를 찾아 없으면 undefined를 반환하고, 있으면 progressFunc를 전달해 받은 결과를 그대로 반환한다.

    cancelDrawFeature() -> void
        의존:
            UAnaly — 앱; 속성 읽기: {_app}
            U3dApp — 측정 레이어; 속성 읽기: {_measureLayer}
            UDEF — 안내 해제; 함수: {disposeObject3D()}
            UGroup — 안내 연결 제거; 함수: {remove()}
            U3dShaderMeasureLayer — 측정 피처 제거; 함수: {removeFeature()}
        동작:
            앱이 falsy이면 종료한다.
            면적 안내가 있으면 마지막 객체를 숨김·해제·그룹 제거한 뒤 목록에서 뺀다.
            측정 피처가 있으면 측정 레이어가 존재할 때 제거를 요청하고 목록에서 마지막 항목을 뺀다. 입력 좌표와 _drawAreaPoi 참조는 바꾸지 않는다.

    #click(e: U3dMouseEvent) -> void
        의존:
            U3dMouseEvent — 원본 클릭 횟수 확인; 속성 읽기: {origin.isTrusted, origin.detail}
            UAnaly — draw 인자와 앱; 속성 읽기: {_drawArg, _app}
            UDrawArg — 좌표·측정·갱신; 속성 읽기: {_app}; 함수: {getWorldToGeographic(), getMeasureArea(), getTextPositionToMeasureArea(), getGeographicToWorld(), setUpdateDate()}
            U3dApp — 교차점·높이·측정 및 장면; 함수: {intersectAtPixel(), getRenderHeightAtPoint()}; 속성 읽기: {_measureLayer, _sceneComment}
            U3dShaderMeasureLayer — 측정 좌표; 함수: {setMeasurePoints(), addMeasurePoint()}
            U3dBilboard — 안내 생성; 정적 함수: {makeBilboard()}
            UDEF — 디버그·무효 높이·해제; 상수: {debug, INVALID, TERRAIN_NO_DATA}; 함수: {disposeObject3D()}
            UGroup — 안내 연결; 함수: {add(), remove()}
            Vector3 — three의 안내 위치 벡터; 생성자: {new Vector3()}
            THREE.Object3D(_sceneComment) — 안내 그룹 연결; 함수: {add()}
            defined — 교차점·측정값·안내 존재 판정; 함수: {defined()}
            Web API — 교차점 부재 안내; 함수: {console.info()}
        동작:
            Polygon 입력에서 브라우저 원본 클릭 횟수가 1보다 크면 종료한다. 종료 더블클릭의 첫 클릭만 꼭짓점 입력으로 처리한다.
            intersectAtPixel(e, true)의 첫 교차점을 사용하고 원본 point.z가 NaN 또는 음수이면 0으로 바꾼다. 점이 없으면 디버그 모드에서 안내 후 종료한다.
            점을 지리 좌표로 바꿔 _pickList에 추가한다.
            Box 입력이면 추가 후 점 개수로 분기한다.
                1개이면 clear를 실행하여 기존 편집 지형까지 제거한 뒤 현재 점 하나로 입력 목록을 다시 만들고 시작 안내를 추가한다.
                2개이면 다음 순서로 처리한다.
                    측정점과 입력 목록에 같은 결과를 사용하며 끝 안내를 추가한다.
                그 밖에는 목록을 앞의 두 점으로 교체하고 이후 안내·갱신 없이 종료한다.
            Polygon이면 클릭 안내를 추가하고 측정 레이어에 현재 지리 좌표를 전달한다. 만든 안내는 _guidPoi에도 보관한다.
            측정 면적과 안내 위치를 조회한다. 위치가 존재하면 월드 XY로 변환한다.
                면적이 없으면 '0km²'로 둔다.
                안내 위치의 렌더 높이가 null·undefined·INVALID·TERRAIN_NO_DATA이면 0으로 대체한다.
                이전 면적 안내가 있으면 해제·그룹 제거하고 _areaPoi에 있으면 뺀다. 새 안내를 _drawAreaPoi·그룹·_areaPoi에 연결한다.
            앱 참조가 truthy이면 주석 장면에 안내 그룹을 연결하고, drawArg의 갱신 시각을 변경한다.

    #dblClick() -> void
        의존:
            UAnaly — 연결 앱; 속성 읽기: {_app}
            U3dApp — 측정 확정·제거; 함수: {commitMeasurePoint(), removeMeasureFeature()}
            OLFeature(feature) — 측정점 개수; 함수: {getMeasureVectors()}
            UDEF — 안내 해제; 함수: {disposeObject3D()}
            UGroup — 안내 연결 제거; 함수: {remove()}
        동작:
            _app이 truthy일 때 다음을 수행하며, falsy이면 종료한다.
                측정을 확정한 반환값을 _features에 추가한다.
                피처가 truthy이고 측정점이 2개 이하이면 앱에서 피처를 제거한다. 이 분기에서 면적 안내가 truthy이면 그것도 해제·그룹 제거한다.
                _features와 _areaPoi의 해당 항목은 이 단계에서 빼지 않는다. _drawAreaPoi를 undefined로, _endPoint를 true로 바꾸고 입력점 안내를 정리한다.

    #clearGuidPoi() -> void
        의존:
            UDEF — 안내 객체 해제; 함수: {disposeObject3D()}
            UGroup — 안내 연결 제거; 함수: {remove()}
        동작: _guidPoi의 각 객체를 해제·그룹 제거하고 새 빈 배열로 바꾼다.

    #removeAppEditListById(findIndex: CustomLand) -> void
        의존:
            UHeightEditOrderManager — 단일 편집 순번·참조 해제; 정적 함수: {forApp()}; 함수: {remove()}
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            defined — draw·피처 존재 판정; 함수: {defined()}
            __GError__ — draw 인자 누락; 함수: {__GError__()}
            U3dApp — 앱 목록·지형 갱신; 속성 읽기: {_editHeightBoxList}; 함수: {getIndexManager(), updateHeightLayers()}
            CustomLand — 박스 선택; 함수: {getInclineEdit(), getInclineBox(), getBox()}
            UIndexManager — 공간 등록 제거; 함수: {remove()}
            UDraw — 편집 피처 제거; 함수: {removeFeature()}
        동작:
            drawArg가 null·undefined이면 '1427723' 오류 후 종료한다. 객체가 현재 목록에 없어도 종료한다.
            앱별 관리자의 객체 순번 등록을 해제하고 앱의 현재 name Set에서 객체를 빼고 Set이 비면 키를 삭제한다.
            경사 여부에 맞는 박스를 골라 해당 XY 인덱스를 제거한다.
            draw와 ID의 top feature가 존재하면 피처를 제거하고 키를 삭제한 뒤 같은 키에 undefined를 다시 대입한다.
            해당 박스로 지형 갱신을 요청한다. 객체 dispose와 로컬 목록 제거는 호출자가 담당한다.

    #setDataOption(opt: DataOPT, layers?: Array<U3dHeightXYZLayer>) -> DataOPT | false
        의존:
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            U3dApp — 고도 목록; 함수: {getHeightLayers()}
        동작:
            layers가 falsy이면 연결 앱의 고도 목록을 조회한다.
            목록이 없거나 비었거나 option 또는 option.box가 falsy이면 false를 반환한다.
    #setLandOption(options?: DataOPT, replacingId?: string) -> DataOPT | undefined
        의존:
            defined — 입력·ID·중복·필수값 확인; 함수: {defined()}
            Guid — 새 ID; 함수: {Guid()}
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            UEventDispatcher — 면적 초과 이벤트; 함수: {dispatchEvent()}
            U3dMessage — 중복·계산 오류; 정적 함수: {error()}; 상수: {CNT.ANALY.EXIST_CUSTOMLAND}
        동작:
            options가 null·undefined이면 새 객체로 대체한다.
            대체 후 options가 truthy이면 다음을 수행하며, falsy이면 undefined를 반환한다.
                drawArg와 app을 얻은 뒤 try 구간으로 진입한다. ID가 null·undefined이면 String(Guid())를 원본 옵션에 기록한다.
                같은 ID의 객체가 있고 replacingId와 다르면 '3721954' 오류를 기록하고 마지막 입력 안내·피처를 취소한 뒤 종료한다.
                geoVertex 또는 height가 null·undefined이면 종료한다. 값 전체의 숫자 정규화·빈 배열 검증은 하지 않는다.
                면적 검증 callback은 계산된 size.x × size.y가 _maxArea²보다 클 때 'Maximum Size' 오류 이벤트를 발행하고 false, 그 밖에는 true를 반환한다. 메시지는 _maxArea에 'km² 이하'를 붙인다. [확인 Q-005]
                try 내부 예외는 '2636045' 오류로 기록하고 undefined를 반환한다. 이미 변경된 옵션·피처 상태는 되돌리지 않는다.

    #setInclineLandOption(opts: DataOPT) -> DataOPT | undefined
        의존:
            defined — 입력·draw 확인; 함수: {defined()}
            U3dMessage — 계산 오류; 정적 함수: {error()}
        동작:
            opts가 null·undefined이면 종료한다. insideError가 truthy이거나 draw가 null·undefined여도 종료한다.
            try 내부 예외는 '2638663' 오류로 기록하고 undefined를 반환하며 부분 변경은 되돌리지 않는다.

    #createCustomLand(options: DataOPT, sequence?: number, incremental: boolean = false, legacyOptions?: UTerrainMetadata, existingEditId?: string) -> CustomLand | undefined
        의존:
            defined — 옵션 존재 판정; 함수: {defined()}
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            CustomLand — 편집 객체; 생성자: {new CustomLand()}
            U3dApp — 신규 증분 추가 또는 기존 지형 복원; 함수: {_updateHeightLayersForAddition(), updateHeightLayers()}
            U3dMessage — 생성·등록 오류; 정적 함수: {error()}
        동작:
            옵션이 null·undefined이면 종료한다.
            공통 편집기가 있으면 텍스처 활성화를 미룬 객체를 만들고 저장 가능한 정의로 변환하여 add 또는 기존 editId의 update 변경을 준비한다. 준비가 끝난 객체를 임시 저장소에 놓고 확정한다.
            확정 후 receipt.applied를 객체에 기록하여 반환한다. 준비·확정의 동기 실패는 임시 저장소와 미활성 객체를 정리한 뒤 다시 던진다. 후속 화면 반영 실패는 정본 확정과 구분하여 applied로 전달한다.
            공통 편집기가 없는 호환 앱에서는 아래 기존 경로를 수행한다.
            CustomLand를 생성하여 로컬 목록에 추가한 뒤 sequence가 undefined이면 options.heightEditOrder를, 아니면 sequence를 전달하여 앱에 등록한다.
            incremental이 true이고 경사 편집이 아니며 앱에 증분 추가 함수가 있으면 새 편집을 그 함수로 전달한다. 그 밖에는 inclineBox가 truthy이면 그것을, 아니면 box를 사용해 지형을 갱신한다. 수정 경로는 기본값 false로 원본 복원을 유지한다.
            try 내부 예외는 '2639384' 오류만 기록한다. 생성 전 실패이면 undefined, 객체 생성 후 실패이면 만들어진 객체를 반환하며 이미 한 등록은 되돌리지 않는다. [확인 Q-002]

    #addCustomLand_(options: DataOPT) -> Promise<void>
        의존:
            UHeightEditOrderManager — 저장 순번 검증; 정적 함수: {validateSequence()}
            UAnaly — draw 인자; 속성 읽기: {_drawArg}
            UDrawArg — 앱; 속성 읽기: {_app}
            U3dApp — 고도 레이어; 함수: {getHeightLayers()}
            defined — 목록 존재 판정; 함수: {defined()}
            deferredPromise — 완료 객체; 함수: {deferredPromise(), resolve(), reject()}
            __GInfo__ — 레이어 부재 안내; 함수: {__GInfo__()}
        동작:
            공통 편집기가 있으면 입력을 복사하여 준비한 뒤 공통 정의로 확정한다. 생성된 객체가 없거나 준비가 실패하면 거절한다. 성공하면 입력 상태를 정리하고 비동기 반영 완료를 반환한다. 활성 고도 배치 안에서는 등록 완료를 반환한다.
            공통 편집기가 없는 호환 앱에서는 아래 기존 경로를 수행한다.
            deferredPromise를 만들고 선택적 저장 순번을 검증한다. 잘못된 타입·범위는 기존 catch에서 reject하며 객체 등록을 시작하지 않는다. 이후 연결 앱의 고도 목록을 한 번 얻는다. 없거나 비었으면 '5123164' 안내 후 reject한다.
            기본 편집 옵션을 계산하고 falsy이면 reject한다.
            계산된 inclineEdit가 truthy이면 경사 옵션을 계산하고 falsy이면 reject한다.
            처음 전달한 옵션과 앞서 얻은 레이어 목록으로 데이터 옵션을 완성한다. 앞 단계는 같은 옵션을 변경하므로 그 결과가 이어진다. falsy이면 '5136956' 안내 후 reject한다.
            저장 순번이 없는 신규 추가만 incremental을 true로 하여 편집 객체를 생성한다. 반환값이 truthy일 때만 입력 상태를 정리한다.
            생성 결과가 undefined여도 resolve한다. 바깥 try로 전달된 예외만 reject하며 deferredPromise를 반환한다. [확인 Q-002]

    #prepareLegacyOptions(input: DataOPT & CustomLandCO, replacingId?: string, record?: UTerrainEditRecord, previousCenter?: WorldPositionVector3) -> DataOPT
        역할: 기존 객체를 제거하지 않고 도형·경사·체적 분석의 원본 고도 조회 설정을 준비한다.
        처리 기준: 앱·그리기 인자·영역이 없거나 경사 계산이 실패하면 Error를 던진다. 신규 입력은 원본 고도 레이어가 없으면 거절하며, 확정 record 복원은 현재 표시 레이어가 없어도 객체를 복원한다.
        동작:
            순번을 검증하고 위경도 입력을 복사한 뒤 기본 도형을 준비한다.
            복원은 legacyOptions.referenceWorldZ로 원래 경사 기준 높이를 유지한다. 같은 위치 수정은 이전 중심 Z를 유지하여 자기 편집 결과를 새 사면의 원래 지형으로 사용하지 않는다.
            복원 record가 있으면 목표 높이·평탄 링·경사 외곽 링을 record에서 읽고 현재 표시 지형으로 경사 범위를 다시 계산하지 않는다. 신규 입력이면 필요한 경사 계산을 수행한다.
            원본 고도 레이어를 선택하여 런타임 옵션을 반환한다.

    #syncTerrainProjection(snapshot: UTerrainSnapshot) -> void
        역할: 확정 정의를 기존 객체 조회·텍스처·공간 검색 자료로 투영한다.
        동작:
            이 분석의 기존 단일 외곽선으로 표현할 수 있는 정의만 호환 객체로 나타낸다. editId와 version이 같은 기존 객체는 재사용한다.
            준비한 객체가 없으면 저장 입력과 확정 record로 객체를 복원한다. setter 변경은 공통 update로 위임하고 원래 확정 경사 삼각형과 조회 원점을 객체에 연결한다.
            교체·삭제한 이전 객체는 앱 Set·순번 관리자에서 해제하고, 공간 인덱스가 있으면 인덱스에서도 제거한 뒤 dispose한다. 새 객체를 같은 자료에 등록한 뒤 텍스처를 활성화하며, 공간 인덱스가 없으면 인덱스 등록만 건너뛴다.
            필요한 확정 변경, 앱 연결과 정리 시 전달된 목록을 투영한다. 미리보기 알림은 이 메서드에 전달하지 않는다.

    #syncTerrainTextures(snapshot: UTerrainSnapshot, change: UTerrainChange | null = null, directRectangles?: ReadonlyArray<UTerrainBounds>) -> void
        역할: 이 분석 소유의 사각형 묶음과 시간형 브러시 획에 지정된 텍스처를 스냅샷과 동기화한다.
        의존: CustomLand — 사라진 획의 텍스처 자원 해제; 함수: {dispose()}
        동작:
            단일 변경이면 그 편집 ID의 기존 자원과 변경 후 URL을 비교한다. 대상이 사라지거나 URL이 바뀌면 자원을 해제한다. 변경 후 대상이 있으면 그 레코드와 미리보기 버전, 새 사각형만 전달한다.
            전체 동기화이면 스냅샷의 대상 레코드를 편집 ID로 구분한다. 사라진 ID 또는 URL이 바뀐 획의 자원을 해제하고 남은 레코드와 미리보기 버전을 전달한다.

    #resolveTerrainTextureUrl(record: UTerrainEditRecord) -> string | undefined
        동작: 이 분석이 소유하고 사각형 묶음 또는 시간형 브러시인 레코드의 textureUrl을 반환한다. 그 밖에는 undefined를 반환한다.

    #syncTerrainTextureRecord(drawArg: UDrawArg, record: UTerrainEditRecord, textureUrl: string, previewVersion: number | null, directRectangles?: ReadonlyArray<UTerrainBounds>) -> void
        역할: 한 획의 텍스처 자원과 도형을 연결한다.
        의존:
            CustomLand — 획별 이미지 합성 자원; 생성자: {new CustomLand()}; 함수: {_setTerrainTextureRecord(), _activateResources(), dispose()}
            UTerrainEditor — 같은 획의 도형 갱신 시작 위치 확인; 함수: {_getRectangleAppendStart(), _getBrushAppendStart()}
        동작:
            기존 획의 미리보기 버전 또는 레코드 버전이 바뀌면 도형을 갱신하고 현재 미리보기 여부를 전달한다. 즉시 미리보기에서는 새 사각형 자체를 전달하고, 그 밖에는 같은 사각형 획의 추가 시작 위치가 확인되면 그 위치를 전달한다. 새 URL 또는 새 획은 도형과 미리보기 여부를 먼저 연결한 뒤 텍스처 자원을 활성화한다.
            기존 레코드와 새 레코드가 모두 미리보기일 때 편집기가 확인한 브러시 갱신 시작 위치와 비교에 사용한 이전 레코드를 전달한다. 시작 위치를 확인할 수 없거나 확정 레코드를 처리할 때는 전체 도형 비교를 사용한다.
            확정·미리보기·취소 및 undo·redo·import가 전달한 스냅샷을 같은 기준으로 처리한다.

    #observeApplied(applied: Promise<void>) -> void
        동작: 기존 void API의 비동기 반영 실패를 진단한다.

    #legacyApplied(land: CustomLand) -> Promise<void>
        의존: UHeightReapplyBatchExecutor — 활성 배치 조회; 정적 함수: {getActive()}
        동작: 활성 배치 안에서는 등록 완료 Promise를, 그 밖에서는 land._terrainApplied를 반환한다.

    #clearDrawFeature() -> void
        의존:
            UAnaly — 연결 앱; 속성 읽기: {_app}
            U3dApp — 측정 레이어; 속성 읽기: {_measureLayer}
            U3dShaderMeasureLayer — 측정 피처 정리; 함수: {clearDrawFeature(), removeFeature()}
            defined — 레이어와 조건값 존재 판정; 함수: {defined()}
        동작:
            앱이 falsy이거나 측정 레이어가 null·undefined이면 종료하여 목록을 유지한다.
            측정 레이어의 현재 그리기 피처를 정리한 뒤 _features의 각 항목을 제거하고 새 빈 배열로 바꾼다. defined(_features.length > 0)은 boolean을 검사하므로 길이 0도 이 경로에 들어간다.

    #clearInDrawFeature() -> void
        의존:
            defined — draw와 layer 존재 판정; 함수: {defined()}
            UDraw — 피처·생성기 해제; 속성 읽기: {layer}; 함수: {removeFeature(), dispose()}
            U3dShaderMeasureLayer — draw 레이어 정리; 함수: {clearDrawFeature()}
            Web API — 피처 제거 오류; 함수: {console.info()}
        동작:
            draw 또는 draw.layer가 null·undefined이면 정리 없이 종료한다.
            _topFeature의 각 키에서 현재 draw가 truthy이면 피처 제거를 시도한다. 항목별 예외는 'remove error'를 출력하고 나머지를 계속한다.
            예외 없이 완료한 항목이 하나라도 있으면 _topFeature를 빈 객체로 바꾸고 처음 얻은 layer의 draw feature를 정리한다. 모두 실패하거나 키가 없으면 저장소를 유지한다.
            마지막에 현재 draw가 truthy이면 dispose하고 undefined로 바꾼다. 마지막 layer 정리·dispose의 예외는 여기서 잡지 않는다.

    #clearState() -> void
        의존:
            UAnaly — 연결 앱; 속성 읽기: {_app}
            U3dApp — 갱신 시각; 함수: {setUpdateDate()}
        동작:
            _endPoint를 false로, _pickList를 새 빈 배열로 바꾼 뒤 측정 피처를 정리한다.
            앱이 truthy이면 갱신 시각을 변경한다.

getStyle(fill: ColorRepresentation, stroke: ColorRepresentation, width: number, radius: number) -> OLStyle
    처리 기준: 현재 모듈에는 호출·export가 없으며 공개 스타일 설정은 이 함수를 거치지 않는다.
    의존: ol — OpenLayers 스타일 조립; 생성자: {new ol.style.Fill(), new ol.style.Stroke(), new ol.style.Circle(), new ol.style.Style()}
    동작: fill 색으로 Fill, stroke 색과 width로 Stroke를 만든다. 같은 채움·선과 radius로 Circle을 만들고 이를 image로, 앞의 채움·선을 fill·stroke로 갖는 새 Style을 반환한다.

```

## 4. 공통 처리 기준과 제약

```spec
생성의 기본 도형·경사·데이터 단계는 같은 옵션 객체를 순차 갱신한다. 중도 실패 시 옵션·피처·이미 등록한 객체를 일괄 원복하는 트랜잭션은 없다.
원본 데이터 선택은 _getHeightTilePayload를 제공하는 실제 레이어를 보존한다. 이 분석에서 포맷을 파싱하지 않으며 레이어 전역 복원값은 CustomLand에 전달할 기본값이다.
입력 상태 정리, 편집 지형 제거, 입력 이벤트 해제는 서로 다른 경계다. clear(false)는 편집 지형을 보존하고, removeEditLandAll은 입력 좌표·종료 상태 초기화를 대신하지 않는다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
