# U3dView 명세

> 상태: 구현 관찰 초안

## 1. 개요

메인 카메라와 별도의 카메라로 장면을 렌더하고 오버레이 캔버스에 표시한다. 카메라 위치·회전·시야·라벨·편집과 가시범위 분석을 관리한다. 앱의 뷰 등록 과정에서 렌더러와 공유 draw context를 연결하며 이미지·분석·보조 객체의 수명을 소유한다.

## 3. 정규 자연어 수도코드

```spec
U3dViewCO extends U3dOverlayCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        usePostProcess?: boolean = false
        canvasStyle?: object = {width: "100%", height: "100%"}
        left?: number = 0
        up?: number = 90
        fov?: number = 45
        aspect?: number = 1
        near?: number = 0.1
        far?: number = 2000
        visiblehelper?: boolean = false
        useHelperObj?: boolean = true
        objScale?: number = 5
        useLabel?: boolean = true
        useBHV?: boolean = false
        position?: GeoPosition | undefined
            기반 오버레이가 보관하고 앱 연결 시 카메라 월드 위치로 변환하는 좌표
        element: HTMLElement
            기반 오버레이가 보관하는 표시 요소

CanvasStyle 부분 타입 명세
    이 명세에서 사용하는 필드:
        width?: string
        height?: string

CameraRotation 부분 타입 명세
    이 명세에서 사용하는 필드:
        horizontality: number
        Perpendicular: number
        type?: string

ViewAnalyOption 부분 타입 명세
    이 명세에서 사용하는 필드:
        color?: ColorRepresentation = "#f25f5c"
        opacity?: number = 0.5
        type?: string = "Cone"
        distance?: number
        widthSegment?: number = 100
        azimuth?: number = 10
        startOffset?: number = 10
        start?: Vector3
        end?: Vector3
        componenet?: U3dComponentPosition
    인터페이스: 공개 JSDoc의 기본값이며 실제 분석 옵션 조립과 다르다. [확인 Q-001]

U3dViewRenderTarget extends WebGLRenderTarget 부분 타입 명세
    이 명세에서 사용하는 필드:
        _outPR: number
            렌더 타깃의 짧은 변과 긴 변의 비율을 내리고 보정한 값

U3dViewCamera extends UCamera 부분 타입 명세
    이 명세에서 사용하는 필드:
        _needUpdate: boolean
        distance: number | undefined

U3dView extends U3dOverlay 클래스 정의
    의존:
        U3dOverlay — 오버레이 위치·DOM·앱 연결과 해제의 기반; 상속: {U3dOverlay}

    color: ColorRepresentation | undefined
        생성자에서 값을 대입하지 않으며 highlight 해제 시 읽는다. [확인 Q-003]
    fov, aspect, near, far: number
        생성 옵션과 카메라 제어에 사용하는 공개 값이며 직접 쓰기가 차단되지 않는다.
    left, up: number
        생성 시 degree 입력을 변환해 보관하는 회전값
    useHelperObj, visibleHelperObj, useLabel: boolean
    objScale: number
    override _app: U3dApp | undefined
    _light: Light | undefined
    _useBHV: boolean
    _shift: Vector3 | undefined
    #renderer: URenderer | undefined
    #drawArg: UDrawArg | undefined
    #scene: UScene | undefined
    #camera: U3dViewCamera | undefined
    #snapshotRT: U3dViewRenderTarget | undefined
    #visible, #disposed, #forceSnapshot, #needUpdate: boolean
    #drawInterval: number
    #lastDrawAt: number | undefined

    constructor(opt: Partial<U3dViewCO> = {})
        의존:
            U3dOverlay — 기반 생성; 생성자: {super()}; 속성 읽기: {element, name}
            defaultValue — 미지정 옵션 기본값; 함수: {defaultValue()}
            defined — 마지막 카메라 초기화 단계의 존재 판정; 함수: {defined()}
            UScene — 뷰 장면; 생성자: {new UScene()}
            UDEF — 장면·카메라 이름과 각도 환산; 정적 함수: {DegToRad()}; 상수: {VIEW_NAME.SCENE, U3DVIEW_CAMERA_NAME}
            UCamera — 별도 카메라; 생성자: {new UCamera()}
            THREE — 보관 위치·회전과 기준 축; 생성자: {Vector3(), Euler()}
            Web API — 표시 요소 판정·대체; 생성자: {HTMLElement}; 속성 읽기: {document.body}
        동작:
            opt를 기반 오버레이 생성자에 그대로 전달한다. 기반은 유효 element가 없으면 로그 후 조기 반환하지만 파생 초기화는 계속한다. 뷰 표식과 클래스 이름을 설정하고 후처리 여부·캔버스 스타일을 보관한다. [확인 Q-006]
            기반 element가 HTMLElement이면 사용하고 아니면 element의 0번 요소를 사용하며 그것도 없으면 document.body를 사용한다.
            UScene을 만들고 VIEW_NAME.SCENE 이름을 설정한다.
            left/up은 각각 0/90 degree 기본값을 각도 변환한 뒤 유한하지 않으면 0/π÷2로 보정한다. 초기 회전값도 별도로 보관한다.
            fov/aspect/near/far는 각각 45/1/0.1/2000을 기본값으로 보관하고 UCamera를 만든다. 이름·Z축 up·ZYX 회전 순서·zoom=1을 적용한다.
            캔버스·GL·타깃·편집·분석 참조를 미초기화하고 이미지 PBO/sync/CPU 저장소를 각각 두 슬롯으로 준비한다. 렌더 크기와 ring index는 0이다.
            useHelperObj/objScale/useLabel은 true/5/true가 기본값이다. visibleHelperObj는 useHelperObj를 따르고 visiblehelper는 별도 가시선 상태에 저장한다.
            초기 위치·회전을 만들고 objectChange callback을 묶어 보관하며 disposed=false와 BVH 사용값을 저장한다.
            카메라가 있으면 up/left 회전을 반영하고 카메라·뷰의 갱신 표식을 켠다.

    get viewBox() -> UViewBox | undefined
        동작: #viewBox를 반환한다.
    get isView() -> boolean
        동작: #isView를 반환한다.
    get usePostProcess() -> boolean
        동작: #usePostProcess를 반환한다.
    get drawInterval() -> number
        동작: #drawInterval을 반환한다.
    get snapshotRT() -> U3dViewRenderTarget | undefined
        동작: #snapshotRT를 반환한다.
    get camera() -> U3dViewCamera | undefined
        동작: #camera를 반환한다.
    get visibleHelper() -> boolean
        동작: #visibleHelper를 반환한다.
    get scene() -> UScene | undefined
        동작: #scene을 반환한다.
    get visible() -> boolean
        동작: #visible을 반환한다.
    get cameraHelper() -> CameraHelper | undefined
        동작: #cameraHelper를 반환한다.
    get boxHelper() -> Box3Helper | undefined
        동작: #boxHelper를 반환한다.
    get useBox() -> boolean
        동작: #useBox를 boolean으로 바꾸어 반환한다.
    set useBox(v: boolean)
        동작: v를 boolean으로 바꾸어 #useBox에 보관한다.
    get forceSnapshot() -> boolean
        동작: #forceSnapshot을 반환한다.
    getWorldPosition() -> Vector3 | undefined
        의존:
            U3dOverlay — 기반 인스턴스 상태 연결; 속성 읽기: {endPoint3D}
            U3dOverlay — 기준점; 속성 읽기: {endPoint3D}
        동작: endPoint3D 참조를 반환한다.

    on(type: string, handler: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) -> EventListenerOrEventListenerObject
        의존: Web API — DOM 이벤트 등록; 함수: {addEventListener()}
        동작: 캔버스가 있으면 캔버스, 없으면 표시 element에 리스너를 등록하고 handler를 반환한다.
    off(type: string, handler: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions)
        의존: Web API — DOM 이벤트 제거; 함수: {removeEventListener()}
        동작: 캔버스가 있으면 캔버스, 없으면 표시 element에서 같은 리스너를 제거한다.

    initRenderTarget(width: number, height: number)
        의존:
            defined — 렌더 자원 존재 판정; 함수: {defined()}
            URenderer — 픽셀 배율; 함수: {getPixelRatio()}
            WebGLRenderTarget — 버퍼 크기 변경; 함수: {setSize()}
        동작:
            타깃이나 렌더러가 없으면 종료한다. 입력 크기에 픽셀 배율을 곱하고 내린 값을 최소 1로 보정한다.
            현재 타깃 크기와 같으면 종료하고 다르면 계산한 크기로 타깃을 변경한다.
            저장한 렌더 크기를 0으로 만들어 다음 읽기에서 PBO를 재할당하게 한다. 타깃 _outPR은 짧은 변/긴 변을 소수 둘째 자리에서 내린 뒤 0.25를 빼되 최소 0.25로 둔다.
    getAnalysisMesh() -> Mesh | undefined
        의존: UViewBox — 현재 분석 결과; 속성 읽기: {mesh}
        동작: #viewBox가 있으면 mesh, 없으면 undefined를 반환한다.
    setCanvasWidthStyle(width: string)
        의존:
            defined — 캔버스·입력 판정; 함수: {defined()}
            Web API — 표시 스타일; 속성 쓰기: {HTMLCanvasElement.style.width}
        동작: 캔버스나 width가 없으면 종료하고 있으면 캔버스 CSS width를 대입한다.
    setCanvasHeightStyle(height: string)
        의존:
            defined — 캔버스·입력 판정; 함수: {defined()}
            Web API — 표시 스타일; 속성 쓰기: {HTMLCanvasElement.style.height}
        동작: 캔버스나 height가 없으면 종료하고 있으면 캔버스 CSS height를 대입한다.

    _setApp(app: U3dApp)
        의존:
            U3dOverlay — 앱·기준점·관리자 연결; 함수: {super.setApp()}; 속성 읽기: {position, name}
            U3dApp — 렌더러와 draw context; 함수: {getRenderer()}; 속성 읽기: {_drawArg}
            URenderer — GL context; 함수: {getContext()}
            UDrawArg — 위경도 위치 변환; 함수: {getGeographicToWorld()}
            THREE — 가시선·영역 helper; 생성자: {CameraHelper(), Box3Helper()}
            defined — 카메라 판정; 함수: {defined()}
            __GError__ — 초기화 불가 안내; 함수: {__GError__()}
        동작:
            기반 setApp으로 앱·오버레이 연결을 먼저 적용한 뒤 렌더러·GL·draw context를 보관한다.
            draw context가 없으면 오류 4820248을 기록하고 종료한다. 타깃을 만든 뒤 카메라가 없으면 오류 8336991을 기록하고 종료한다.
            캔버스와 camera helper를 만들고 position의 위경도 좌표를 월드 위치로 바꿔 카메라에 적용한다. up/left를 반영하고 카메라 갱신 표식을 켠다.
            far 기반 경계와 box helper를 만들고 현재 카메라 위치·회전을 초기 복원 상태로 저장한다.
            useHelperObj이면 현재 objScale로 편집 helper를 만들고 useLabel이면 라벨을 만든다.
            visible과 갱신 표식을 켜고 draw 간격을 5로 설정한다.

    #createCanvas() -> HTMLCanvasElement
        의존:
            URenderer — 후처리 미사용 시 밝기 기준; 속성 읽기: {toneMappingExposure}
            Web API — 캔버스 생성·등록·context; 함수: {document.createElement(), HTMLElement.appendChild(), HTMLCanvasElement.getContext()}; 속성 쓰기: {HTMLCanvasElement.style}
            defined — context fallback 판정; 함수: {defined()}
        동작:
            canvas를 만들고 scaleY(-1)·display=block을 적용한다. 후처리가 꺼져 있으면 렌더러 노출값 또는 1.2로 CSS 밝기를 설정한다.
            표시 element에 추가하고 지정된 width/height 스타일을 적용한다. bitmaprenderer를 먼저 요청하고 없으면 2d context를 보관한 뒤 canvas를 반환한다.
    #createSnapShatRenderTarget() -> U3dViewRenderTarget | undefined
        의존:
            URenderer — 픽셀 배율·GPU 한도; 함수: {getPixelRatio()}; 속성 읽기: {capabilities.maxTextureSize}
            WebGLRenderTarget — 타깃 생성; 생성자: {new WebGLRenderTarget()}
            THREE — 타깃 텍스처 구성; 상수: {UnsignedByteType, LinearFilter, LinearSRGBColorSpace, SRGBColorSpace}
            defined — 렌더러 판정; 함수: {defined()}
            U3dOverlay — 타깃 텍스처 이름; 속성 읽기: {name}
        동작:
            렌더러가 없으면 undefined를 반환한다. 기본 300×200에 픽셀 배율을 곱하고 내린 크기를 최소 1로 보정한다.
            어느 변이 GPU 최대 크기를 넘으면 같은 비율로 두 변을 축소한다. UnsignedByteType·depthBuffer=true·stencilBuffer=false 타깃을 만든다.
            텍스처 필터는 LinearFilter, mipmap=false이고 후처리 사용 시 LinearSRGBColorSpace, 미사용 시 SRGBColorSpace다. 텍스처 이름은 뷰 이름을 사용한다.
            _outPR은 짧은 변/긴 변을 내림·0.25 보정하고 최소 0.25로 둔다. samples=0을 설정하고 타깃을 반환한다.
    drawViewImage()
        의존: Web API — 프레임 시각; 함수: {performance.now()}
        동작: 현재 시각으로 draw 여부를 판단하고 허용 시 이미지를 읽은 뒤 마지막 draw 시각을 기록한다.
    #shouldDraw(now: number = performance.now()) -> boolean
        의존:
            U3dApp — 프레임률 기준; 함수: {getDrawFps()}
            Web API — 기본 시각; 함수: {performance.now()}
        동작:
            disposed이거나 비표시이면 false를 반환한다. forceSnapshot 또는 needUpdate이면 true를 반환한다.
            앱 draw FPS의 truthy 값 또는 60을 20~240으로 제한한다. drawInterval×1000/FPS가 falsy이면 0으로 쓰고 0 이하이면 true를 반환한다.
            now와 마지막 draw 시각 또는 0의 차이가 계산한 간격 이상인지 반환한다.
    setDrawInterval(intervalFps: number)
        동작: number가 아니거나 유한하지 않으면 5를 사용하고 그 외에는 최소 0으로 보정해 #drawInterval에 보관한다.
    #doDraw()
        의존:
            URenderer — 렌더 타깃 픽셀 읽기; 함수: {readRenderTargetPixels()}
            defined — 렌더 자원 판정; 함수: {defined()}
            Web API — GL/PBO·이미지 변환; 생성자: {WebGL2RenderingContext, ImageData}; 함수: {createImageBitmap(), bindBuffer(), bufferData(), createBuffer(), deleteBuffer(), deleteSync(), clientWaitSync(), getBufferSubData(), fenceSync()}
        동작:
            렌더러·타깃·텍스처·GL이 없으면 종료한다. 타깃 너비·높이를 내리고 최소 1로 보정해 RGBA 바이트 수를 계산한다.
            WebGL2가 아니면 크기에 맞는 CPU 버퍼를 재사용·생성하여 픽셀을 동기로 읽는다. 같은 버퍼를 보는 clamped view로 ImageData를 만들고 색공간 변환·premultiplyAlpha를 none으로 지정해 bitmap 변환 후 캔버스로 전달한다. 변환 실패는 console.error에 전달하고 종료한다.
            WebGL2이면 크기나 두 슬롯 자원이 달라졌을 때 이전 sync/buffer를 정리하고 각 CPU/PBO 저장소를 새로 만든다. 생성 실패 PBO는 undefined로 보관한다.
            반대 슬롯의 sync·PBO·CPU가 모두 있으면 비차단 대기한다. 완료이면 CPU로 읽고 sync를 제거한 뒤 bitmap 변환을 예약한다. WAIT_FAILED이면 그 슬롯의 sync/PBO를 제거·비운다.
            두 GL 경로 모두 clamped view가 없거나 바이트 수가 달라질 때만 새로 만든다. GL2 수신 CPU 슬롯이 달라져도 같은 바이트 수이면 이전 buffer를 보는 clamped view를 유지한다. [확인 Q-007]
            발행 슬롯 PBO가 있으면 공간을 다시 확보하고 픽셀 읽기를 발행한 뒤 fence를 보관한다. ring index를 반대 슬롯으로 바꾸고 needUpdate=false로 둔다.
    async #drawToCanvas(bmp: ImageBitmap, width: number, height: number) -> Promise<void>
        의존:
            Web API — 이미지 표시·해제; 함수: {ImageBitmapRenderingContext.transferFromImageBitmap(), CanvasRenderingContext2D.clearRect(), CanvasRenderingContext2D.drawImage(), ImageBitmap.close()}
            defined — 표시 상태 판정; 함수: {defined()}
        동작:
            disposed·캔버스 부재·비표시이면 bmp를 닫지 않고 종료한다. [확인 Q-004]
            캔버스 내부 크기가 다르면 입력 크기로 바꾼다. bitmaprenderer가 있으면 bitmap을 전달하고 아니면 2d context가 있을 때 지우고 그린다. 이후 bmp.close를 호출한다.
    #disposeImage()
        의존:
            defined — GL 존재 판정; 함수: {defined()}
            Web API — GPU·DOM 자원 해제; 함수: {bindBuffer(), deleteSync(), deleteBuffer(), Node.removeChild()}
            WebGLRenderTarget — 타깃 해제; 함수: {dispose()}
        동작:
            GL이 있으면 PBO 바인딩을 풀고 두 슬롯의 sync·buffer 삭제를 시도하며 삭제 오류는 무시한다. 슬롯을 비우고 index=0으로 둔다. PBO 목록이 없으면 이 지점에서 종료한다.
            CPU/clamped 버퍼·렌더 크기를 초기화하고 타깃을 해제·비운다. 부모가 있는 캔버스를 제거하고 context와 캔버스 참조를 비운다.

    override remove()
        의존:
            U3dOverlay — 관리자·POI·기반 해제; 속성 읽기: {_manager}; 함수: {super.remove()}
            U3dOverlayManager — 등록 해제; 함수: {remove()}
            U3dApp — POI 등록 해제; 함수: {removePOI()}
            UScene — helper 분리·장면 해제; 함수: {remove(), dispose()}
            THREE — helper geometry 해제; 함수: {dispose()}
            U3dPOI — POI 해제; 함수: {dispose()}
            defined — 소유 자원 판정; 함수: {defined()}
        동작:
            disposed=true·visible=false로 바꾸고 manager에서 제거한다.
            카메라/박스 helper를 장면에서 분리하고 geometry·재질을 해제·비운다. POI는 앱에서 제거하고 해제·비운다. 편집 helper의 geometry·재질도 해제·비운다.
            Gizmo, 분석 mesh, 이미지 자원을 차례로 정리한다.
            카메라를 비우고 장면을 해제·비운 뒤 기반 remove를 호출한다.
    dispose()
        동작: remove를 호출한다.
    override show()
        의존:
            U3dOverlay — DOM 표시; 함수: {super.show()}
            UScene — helper 부착·분리; 함수: {add(), remove()}
            defined — 장면/자원 판정; 함수: {defined()}
        동작: 기반 show 후 visible=true로 둔다. 장면이 있으면 visibleHelper에 따라 카메라 helper를 추가·제거하고 useBox가 true일 때 box helper도 같은 방식으로 처리한다.
    override hide()
        의존:
            U3dOverlay — DOM 비표시; 함수: {super.hide()}
            UScene — helper 분리; 함수: {remove()}
            defined — 장면/자원 판정; 함수: {defined()}
        동작: 기반 hide 후 visible=false로 두고 장면이 있으면 카메라 helper와 사용 중인 box helper를 제거한다.
    setViewSize(width: number, height: number)
        의존:
            URenderer — 픽셀 배율; 함수: {getPixelRatio()}
            WebGLRenderTarget — 타깃 크기; 함수: {setSize()}
            Web API — element 크기·스타일; 속성 쓰기: {HTMLElement.width, HTMLElement.height, HTMLElement.style}
            defined — 자원 판정; 함수: {defined()}
        동작:
            타깃이나 렌더러가 없으면 종료한다. 배율을 곱한 내림 크기를 최소 1로 계산한다.
            계산 크기가 타깃과 다르면 원래 width/height 인수로 setSize를 호출하고 계산 크기 기준으로 _outPR을 보정한다. [확인 Q-002]
            element가 있으면 width/height 속성에는 계산 크기를, CSS에는 입력 크기와 px를 적용한다.

    moveViewPosition(position: WorldPositionVector3, isAutoUpdate?: boolean)
        의존:
            THREE — 복사 위치; 생성자: {Vector3()}
            U3dApp — 역좌표 변환; 함수: {vector3ToGeoGraphic()}
            U3dOverlay — 기준점·선 갱신; 함수: {super.updateEndPosition()}
            defined — 상태 판정; 함수: {defined()}
        동작: 카메라가 없으면 종료한다. 입력을 복사하고 isAutoUpdate가 명시적으로 false이며 shift가 있으면 shift를 더한다. 카메라와 helper 위치를 바꾸고 앱의 역변환 결과와 월드 위치로 기준점·연결선을 갱신한다.
    updatePositionByShift()
        의존:
            U3dApp — 역좌표 변환; 함수: {vector3ToGeoGraphic()}
            U3dOverlay — 기준 위치·화면 앵커; 함수: {super.setPosition(), super.updateAnchor()}; 속성 읽기: {isBind}
            defined — 카메라 판정; 함수: {defined()}
        동작: 카메라가 없으면 종료한다. 현재 월드 위치를 역변환하고 isBind가 true일 때만 기반 position과 앵커를 갱신한다.
    getScene() -> UScene | undefined
        동작: #scene을 반환한다.
    #setHelperObj(width: number, height: number, depth: number)
        의존:
            THREE — 편집 자원; 생성자: {BoxGeometry(), MeshBasicMaterial()}; 상수: {FrontSide}
            UMesh — 편집 객체; 생성자: {new UMesh()}
            UScene — 등록; 함수: {add()}
            defined — 기존 자원 판정; 함수: {defined()}
        동작: 카메라가 없으면 종료한다. 기존 helper 자원을 해제하고 입력 크기의 상자·반투명 기본 재질로 UMesh를 만든다. AO 제외·그림자 제외·제어 객체 소유 정보를 설정하고 카메라 위치·회전을 복사한다. helper를 보관하고 useHelperObj=true로 두어 장면에 추가한다.
    showControlObj()
        의존: defined — helper 판정; 함수: {defined()}
        동작: helper가 있으면 visible과 visibleHelperObj를 true로 둔다.
    showHelperObj()
        의존: defined — helper 판정; 함수: {defined()}
        동작: helper가 있으면 visible과 visibleHelperObj를 true로 둔다.
    hideControlObj()
        의존: defined — helper 판정; 함수: {defined()}
        동작: helper가 있으면 visible과 visibleHelperObj를 false로 둔다.
    hideHelperObj()
        의존: defined — helper 판정; 함수: {defined()}
        동작: helper가 있으면 visible과 visibleHelperObj를 false로 둔다.
    showHelper(visible: boolean)
        의존:
            UScene — 가시선 등록·제거; 함수: {add(), remove()}
            defined — 자원 판정; 함수: {defined()}
        동작: 가시선 상태를 먼저 저장하고 camera helper·장면이 없으면 종료한다. 지정 상태에 따라 camera helper를 장면에 추가하거나 제거한다.

    viewAnalysis(options: ViewAnalyOption = {}) -> Promise<void>
        의존:
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            defined — 앱·기존 분석·타일 판정; 함수: {defined()}
            U3dApp — BVH 활성·현재 zoom; 함수: {setBoundingTree()}; 속성 읽기: {_drawArg, _zoomLevel}
            UDEF — BVH 방식 판정; 상수: {BOUNDING_METHOD, BOUNDING_TYPE.BOX}
            UViewBox — 분석 생성·타일 선별·충돌; 생성자: {new UViewBox()}; 함수: {getContainedTiles(), detectCollision()}; 속성 읽기: {_boundingSphere, mesh}
            UDrawArg — 모델 장면·지형 타일 저장소; 함수: {getInstanceScenesFromModelLayers()}; 속성 읽기: {_cacheTiles._items}
            THREE — 표시 모델 순회; 함수: {traverseVisible()}
            UScene — 분석 결과 등록; 함수: {add()}
        동작:
            Promise를 만들고 앱이 없으면 이유 없이 reject해 반환한다. draw context는 뷰의 값 또는 앱 값을 사용한다.
            useBHV가 true이고 전역 방식이 BOX이면 앱 BVH를 활성화한다. 분석 옵션에 앱·BVH 상태를 합친다.
            기존 분석이 있으면 제거하고 새 UViewBox를 보관한다.
            모델 장면의 표시 mesh와 geometry가 있는 객체를 순회해 분석 구와 교차하는 후보를 모은다.
            캐시에서 표시 중이며 rlevel이 현재 zoom 이상인 타일을 추리고 분석이 선별한 타일의 mesh geometry를 준비해 후보에 추가한다.
            후보로 충돌 분석을 수행하고 분석 mesh를 뷰 장면에 추가한 뒤 void로 resolve해 반환한다. 이 동기 작업의 예외는 별도 catch로 Promise에 전달하지 않는다. [확인 Q-005]
    #makeAnalysisOpt(option?: ViewAnalyOption) -> object
        의존:
            THREE — 카메라 월드 변환; 함수: {Camera.updateWorldMatrix(), Camera.localToWorld()}
            defined — 카메라 판정; 함수: {defined()}
        동작:
            장면 이름이 비었으면 viewScene으로 만들고 이전 분석 mesh가 이 장면의 자식이면 제거한다.
            카메라가 없으면 빈 객체를 반환한다. 월드 행렬을 갱신하고 카메라 위치와 local -far 지점을 기본 시작/끝 위치로 만든다.
            입력이 undefined인 필드만 color="#f25f5c", opacity=1, type="viewCone", distance=camera.far, widthSegment=80, azimuth=camera.fov, startOffset=0과 기본 시작/끝을 채워 새 객체로 반환한다. componenet는 읽지 않는다. [확인 Q-001]
    #createSearchArea(geometry: BufferGeometry | undefined)
        의존:
            defined — geometry/캐시 판정; 함수: {defined()}
            THREE — 경계·BVH 생성; 함수: {BufferGeometry.computeBoundingBox(), BufferGeometry.computeBoundsTree()}
        동작: geometry가 없으면 종료한다. 경계가 없으면 계산하고 position attribute가 없으면 종료한다. computeBoundsTree 함수가 있고 boundsTree가 없을 때만 이를 생성한다.
    #pushIfIntersect(obj: Object3D, worldSphere: Sphere, out: Array<Object3D>)
        의존:
            defined — geometry·경계 판정; 함수: {defined()}
            THREE — 월드 경계 교차; 함수: {Box3.intersectsSphere()}
        동작: mesh·geometry가 아니면 종료한다. geometry 경계/BVH를 준비하고 경계가 없으면 종료한다. instanced mesh에 _matrixMap이 있으면 각 행렬로 경계를 변환해 하나라도 구와 교차하는지 판정하고, 아니면 obj.matrixWorld로 판정한다. 교차 시 out에 원본 obj를 추가한다.
    removeMesh()
        의존:
            defined — 분석 판정; 함수: {defined()}
            UScene — 분리; 함수: {remove()}
            UViewBox — 분석 자원; 속성 읽기·쓰기: {mesh}
            THREE — geometry 해제; 함수: {BufferGeometry.dispose()}
        동작: 분석이 없으면 종료한다. 장면에서 mesh를 제거하고 geometry·재질을 해제한 뒤 mesh와 #viewBox를 비운다.

    edit(state: boolean, mode: string)
        의존:
            defined — helper/Gizmo 판정; 함수: {defined()}
            UGizmoControls — 편집 모드·대상; 함수: {setMode(), attach()}
            UScene — UI 등록; 함수: {add()}
        동작: helper가 없으면 debug 안내 후 종료한다. state가 true이면 Gizmo를 준비하고 없으면 종료하며 mode를 저장·적용하고 helper를 붙여 장면에 추가한다. false이면 UI를 제거한다.
    reset()
        동작: 초기 편집 위치·회전을 복원한 뒤 Gizmo를 제거한다.
    #initEdit()
        의존: defined — 카메라/helper 판정; 함수: {defined()}
        동작: 카메라나 helper가 없으면 종료한다. 카메라를 초기 위치로 옮기고 기준 위치를 갱신한 뒤 초기 회전을 카메라·helper와 up/left에 적용하고 라벨을 갱신한다.
    #createGizmo()
        의존:
            UGizmoControls — UI 생성·이벤트; 생성자: {new UGizmoControls()}; 함수: {addEventListener()}
            U3dApp — 메인 카메라; 속성 읽기: {_camera}
            URenderer — 입력 요소; 속성 읽기: {domElement}
            __GError__ — 생성 오류; 함수: {__GError__()}
        동작: 메인 카메라·렌더러 DOM·앱으로 Gizmo를 만들고 objectChange에 생성자가 바인딩하여 보관한 callback을 등록한다. 생성 예외는 오류 3340364로 기록하며 다시 던지지 않는다.
    #gizmoChange()
        의존:
            defined — 편집 상태 판정; 함수: {defined()}
            UGizmoControls — 모드; 함수: {getMode()}
            THREE — 회전 추출; 생성자: {Euler()}; 함수: {Euler.setFromQuaternion()}
        동작: Gizmo·helper·카메라가 없으면 종료한다. translate이면 helper 위치로 카메라/기준점과 라벨을 갱신한다. rotate이면 helper quaternion을 ZYX Euler로 바꾸어 up/left와 카메라 회전에 적용한다.
    #removeGizmo()
        의존:
            defined — Gizmo 판정; 함수: {defined()}
            UGizmoControls — 해제; 함수: {removeEventListener(), detach(), dispose()}
            UScene — UI 분리; 함수: {remove()}
        동작: Gizmo가 없으면 종료한다. objectChange 리스너를 해제하고 대상·장면에서 분리한 뒤 dispose하고 참조를 비운다.
    removeGizmoUI()
        의존: defined — Gizmo 판정; 함수: {defined()}
        동작: Gizmo가 있으면 제거한다.

    getRenderer() -> URenderer | undefined
        동작: #renderer를 반환한다.
    override getName() -> string | null | undefined
        의존:
            U3dOverlay — 기반 인스턴스 상태 연결; 속성 읽기: {name}
            U3dOverlay — 이름; 속성 읽기: {name}
        동작: name을 반환한다.
    override getId() -> string | undefined
        의존:
            U3dOverlay — 기반 인스턴스 상태 연결; 속성 읽기: {id}
            U3dOverlay — 식별자; 속성 읽기: {id}
        동작: id를 반환한다.
    setLabel(opt: U3dPOICO = {})
        의존:
            defined — 기존 라벨 판정; 함수: {defined()}
            defaultValue — 옵션 fallback; 함수: {defaultValue()}
            U3dPOI — 라벨 생성; 생성자: {new U3dPOI()}
            U3dApp — 등록; 함수: {addPOI()}
            U3dOverlay — 이름/식별자; 속성 읽기: {name, id}
        동작: 기존 POI가 있으면 갱신 후 종료한다. 위치는 opt.position 또는 카메라 위치, label은 opt.label 또는 뷰 이름, image는 opt.image 또는 undefined로 만들어 ID를 붙이고 앱에 추가해 보관한다.
    updateLabel(opt: U3dPOICO = {})
        의존:
            defined — POI 판정; 함수: {defined()}
            defaultValue — 옵션 fallback; 함수: {defaultValue()}
            U3dPOI — 위치·문구; 함수: {setPosition(), setLabel()}
            U3dOverlay — 이름; 속성 읽기: {name}
        동작: POI가 없으면 종료한다. 입력 위치/label 또는 카메라 위치/뷰 이름으로 기존 라벨을 바꾼다.
    showLabel()
        의존:
            defined — POI 판정; 함수: {defined()}
            U3dPOI — 표시; 속성 쓰기: {visible}
        동작: POI가 있으면 visible=true로 둔다.
    hideLabel()
        의존:
            defined — POI 판정; 함수: {defined()}
            U3dPOI — 표시; 속성 쓰기: {visible}
        동작: POI가 있으면 visible=false로 둔다.
    highlight(isHighlight: boolean)
        의존:
            defined — helper 판정; 함수: {defined()}
            THREE — 색상 판정/생성; 생성자: {Color()}
        동작: helper가 없으면 종료한다. true이면 재질을 #ff0202·opacity=1로 바꾸고 false이면 color가 Color면 그 참조, 아니면 new Color(color)로 색을 정해 opacity=0.5로 되돌린다. [확인 Q-003]

    setRotationLeft(degLeft: number)
        의존:
            defined — 카메라 판정; 함수: {defined()}
            UDEF — degree 환산; 정적 함수: {DegToRad()}
        동작: 카메라가 없으면 종료한다. degree를 변환해 left와 카메라 Z 회전에 적용하고 카메라·뷰 갱신 표식을 켠다.
    setRotationUp(degUp: number)
        의존:
            defined — 카메라 판정; 함수: {defined()}
            UDEF — degree 환산; 정적 함수: {DegToRad()}
        동작: 카메라가 없으면 종료한다. degree를 변환해 up과 카메라 X 회전에 적용하고 카메라·뷰 갱신 표식을 켠다.
    getRotationUp() -> number
        의존: UDEF — degree 환산; 정적 함수: {RadToDeg()}
        동작: up을 degree로 바꾸어 반환한다.
    getRotationLeft() -> number
        의존: UDEF — degree 환산; 정적 함수: {RadToDeg()}
        동작: left를 degree로 바꾸어 반환한다.
    resetRotation(left?: number, up?: number)
        의존:
            defined — 카메라/인수 판정; 함수: {defined()}
            UDEF — degree 환산; 정적 함수: {DegToRad()}
        동작: 카메라가 없으면 종료한다. 제공된 각도는 변환하고 미제공 각도는 생성 시 초기 회전값을 사용한다. 카메라 회전에 반영하고 갱신 표식을 켠다.
    setShift(shiftVal: Vector3)
        동작: _shift에 원본 shiftVal 참조를 보관한다.
    update()
        의존:
            defined — 카메라 판정; 함수: {defined()}
            UCamera — 투영 갱신; 함수: {updateProjectionMatrix()}
        동작: 카메라가 있으면 aspect=1로 고정하고 투영 행렬을 갱신한다.
    getCamera() -> UCamera | undefined
        동작: #camera를 반환한다.
    getCameraPosition() -> Vector3 | undefined
        동작: 카메라가 있으면 position 원본 참조, 없으면 undefined를 반환한다.
    setCameraPosition(position: Vector3)
        의존:
            THREE — Vector3 판정; 생성자: {Vector3}
            defined — 카메라 판정; 함수: {defined()}
        동작: position이 falsy이거나 Vector3가 아니거나 카메라가 없으면 종료한다. 카메라 위치에 복사하고 뷰 갱신 표식을 켠다.
    getCameraRotation(type: string) -> CameraRotation | undefined
        의존:
            defined — 카메라 판정; 함수: {defined()}
            THREE — degree 변환; 정적 함수: {MathUtils.radToDeg()}
        동작: 카메라가 없으면 undefined를 반환한다. Z 회전을 horizontality, X 회전을 Perpendicular로 읽고 type="degree"일 때만 degree로 바꾼다. 두 값과 입력 type을 새 객체로 반환한다.
    getWorldDirection(distance: number = 1) -> Vector3 | undefined
        의존:
            defined — 카메라 판정; 함수: {defined()}
            THREE — 방향 벡터; 생성자: {Vector3()}
            UCamera — 방향 조회; 함수: {getWorldDirection()}
        동작: 카메라가 없으면 undefined를 반환한다. 카메라의 월드 단위 방향을 구하고 현재 위치 복사본에 distance 배를 더해 반환한다.
    moveMainCamera(app: U3dApp | undefined, offset?: Vector3) -> Promise<WorldPositionVector3>
        의존:
            defined — 앱·카메라·타깃 판정; 함수: {defined()}
            deferredPromise — 완료 제어; 함수: {deferredPromise()}
            U3dApp — 메인 카메라; 함수: {getCamera()}; 속성 읽기: {_camera}
            UCamera — 시점 적용; 함수: {lookAt()}
            __GError__ — 누락 안내; 함수: {__GError__()}
        동작:
            입력 앱이 없으면 연결된 앱을 사용한다. 앱이 없거나 메인 카메라가 없으면 오류 4519577/4519810을 기록하고 이유 없이 reject한 Promise를 반환한다.
            try 안에서 뷰 카메라가 없으면 reject한다. 메인 카메라에 뷰 위치를 먼저 복사한 뒤 앞쪽 타깃을 구하며 실패하면 오류 4520138을 기록하고 reject한다.
            offset이 truthy이면 미제공 축은 0으로 써 위치와 타깃 모두에 더한다. lookAt을 적용하고 메인 카메라 position 원본으로 resolve한다. 예외는 console.error 후 이유 없이 reject한다.
    setDistance(distance: number)
        의존:
            defined — 카메라 판정; 함수: {defined()}
            UCamera — 투영 갱신; 함수: {updateProjectionMatrix()}
            THREE — helper 갱신; 함수: {CameraHelper.update(), Box3Helper.updateMatrixWorld()}
        동작: 카메라가 없으면 종료한다. far가 다를 때 far/near/distance를 반영하고 투영·camera helper를 갱신한다. 현재 위치와 far로 경계를 갱신하고 box helper 행렬을 갱신한다.
    setAngle(fov?: number)
        의존:
            defined — 카메라 판정; 함수: {defined()}
            UCamera — 투영 갱신; 함수: {updateProjectionMatrix()}
            THREE — helper 갱신; 함수: {CameraHelper.update()}
        동작: 카메라가 없으면 종료한다. fov가 유한하지 않으면 50을 쓰고 현재값과 다를 때 뷰·카메라 fov와 투영·helper를 갱신한다.
    setZoom(zoom?: number)
        의존:
            defined — 카메라/helper 판정; 함수: {defined()}
            UCamera — 투영 갱신; 함수: {updateProjectionMatrix()}
            THREE — helper 갱신; 함수: {CameraHelper.update()}
        동작: 카메라가 없으면 종료한다. zoom이 유한하지 않으면 1을 쓰고 현재값과 다르면 카메라 zoom·투영·helper를 갱신한다.
    #getBBOX(center: Vector3, far: number) -> Box3
        의존: THREE — 경계 생성·보정; 생성자: {Box3()}; 함수: {Box3.setFromCenterAndSize()}
        동작: 기존 #box가 없으면 만들고 center를 중심으로 각 변 길이가 far×2인 상자를 같은 객체에 설정해 반환한다.
    getLight() -> Light | undefined
        동작: _light를 반환한다.
    setScissorForElement() -> number
        동작: 항상 1을 반환한다.

disposeMaterial(material: Material | Array<Material> | undefined)
    동작: material이 falsy이면 종료한다. 배열이면 각 재질의 dispose가 있을 때 호출하고 단일 재질이면 해당 dispose가 있을 때 호출한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
