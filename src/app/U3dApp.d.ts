// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dComponentPosition } from "../3dLayer/U3dComponentPosition.js";
import type { U3dGridTileLayer, U3dGridTileLayerCO } from "../3dLayer/U3dGridTileLayer.js";
import type { U3dGroupLayer } from "../3dLayer/U3dGroupLayer.js";
import type { U3dHeightLayer } from "../3dLayer/U3dHeightLayer.js";
import type { U3dHeightXYZLayer, U3dHeightXYZLayerCO } from "../3dLayer/U3dHeightXYZLayer.js";
import type { U3dImageWMSLayer } from "../3dLayer/U3dImageWMSLayer.js";
import type { U3dImageWMTSLayer, U3dImageWMTSLayerCO } from "../3dLayer/U3dImageWMTSLayer.js";
import type { U3dImageXYZLayer, U3dImageXYZLayerCO } from "../3dLayer/U3dImageXYZLayer.js";
import type { U3dLayer } from "../3dLayer/U3dLayer.js";
import type { U3dLayerList, U3dLayerListClassifiedLayersOption } from "../3dLayer/U3dLayerList.js";
import type { U3dModelBIMObjLayer, U3dModelBIMObjLayerCO } from "../3dLayer/U3dModelBIMObjLayer.js";
import type { U3dModelLayerCO } from "../3dLayer/U3dModelLayer.js";
import type { U3dModelTdsLayer } from "../3dLayer/U3dModelTdsLayer.js";
import type { U3dModelU3FLayer } from "../3dLayer/U3dModelU3FLayer.js";
import type { U3dModelWFSLayer } from "../3dLayer/U3dModelWFSLayer.js";
import type { U3dMultipleComponentLayer, U3dMultipleComponentLayerCO } from "../3dLayer/U3dMultipleComponentLayer.js";
import type { U3dOpenLayer, U3dOpenLayerCO } from "../3dLayer/U3dOpenLayer.js";
import type { U3dPatternXYZLayer, U3dPatternXYZLayerCO } from "../3dLayer/U3dPatternXYZLayer.js";
import type { U3dShaderMeasureLayer } from "../3dLayer/U3dShaderMeasureLayer.js";
import type { U3dTerrainLayer } from "../3dLayer/U3dTerrainLayer.js";
import type { CustomLand } from "../analy/CustomLand.js";
import type { UAnaly } from "../analy/UAnaly.js";
import type { UAnalyAlarm } from "../analy/UAnalyAlarm.js";
import type { UAnalyAlignModel } from "../analy/UAnalyAlignModel.js";
import type { UAnalyArea } from "../analy/UAnalyArea.js";
import type { UAnalyAverageHeight } from "../analy/UAnalyAverageHeight.js";
import type { UAnalyClipping } from "../analy/UAnalyClipping.js";
import type { UAnalyContour } from "../analy/UAnalyContour.js";
import type { UAnalyCustomLand } from "../analy/UAnalyCustomLand.js";
import type { UAnalyCustomModel } from "../analy/UAnalyCustomModel.js";
import type { UAnalyDepth } from "../analy/UAnalyDepth.js";
import type { UAnalyDistance } from "../analy/UAnalyDistance.js";
import type { UAnalyGizmoModel } from "../analy/UAnalyGizmoModel.js";
import type { UAnalyHeight } from "../analy/UAnalyHeight.js";
import type { UAnalyHeightLimit } from "../analy/UAnalyHeightLimit.js";
import type { UAnalyLandScape } from "../analy/UAnalyLandScape.js";
import type { UAnalyMultipleComponent } from "../analy/UAnalyMultipleComponent.js";
import type { UAnalyParticle } from "../analy/UAnalyParticle.js";
import type { UAnalyPhysicalFlow } from "../analy/UAnalyPhysicalFlow.js";
import type { UAnalyRoad } from "../analy/UAnalyRoad.js";
import type { UAnalyRoute } from "../analy/UAnalyRoute.js";
import type { UAnalySection } from "../analy/UAnalySection.js";
import type { UAnalySkyLine } from "../analy/UAnalySkyLine.js";
import type { UAnalySlope } from "../analy/UAnalySlope.js";
import type { UAnalySlopeAspect } from "../analy/UAnalySlopeAspect.js";
import type { UAnalySun } from "../analy/UAnalySun.js";
import type { UAnalySurfaceVolume } from "../analy/UAnalySurfaceVolume.js";
import type { UAnalyViewCone } from "../analy/UAnalyViewCone.js";
import type { UAnimationController, UAnimationControllerCO } from "../analy/UAnimationController.js";
import type { UAnimationManager } from "../analy/UAnimationManager.js";
import type { UDevToolView } from "./UDevToolView.js";
import type { UAppCommand } from "../cmd/UAppCommand.js";
import type { U3dObject } from "../core/U3dObject.js";
import type { U3dOverviewMap } from "../core/U3dOverviewMap.js";
import type { U3dStats } from "../core/U3dStats.js";
import type { UBox3 } from "../core/UBox3.js";
import type { UCamera } from "../core/UCamera.js";
import type { UCameraState, UCameraStateJSON } from "../core/UCameraState.js";
import type { UCollapse } from "../core/UCollapse.js";
import type { UDEF } from "../core/UDEF.js";
import type { UDrawArg } from "../core/UDrawArg.js";
import type { UGroup } from "../core/UGroup.js";
import type { UOrthographicCamera } from "../core/UOrthographicCamera.js";
import type { URaycasterCO } from "../core/URaycaster.js";
import type { PostProcessParam, URenderer } from "../core/URenderer.js";
import type { UScene } from "../core/UScene.js";
import type { UHeightSurfaceDirtyBounds, UHeightSurfaceSamples, UTerrainBounds, UTerrainEditCandidates, UTerrainEditor, UTerrainPoint, UTerrainSnapshot } from "../core/height/UTerrainEditor.js";
import type { UMesh } from "../core/mesh/UMesh.js";
import type { UFog } from "../effect/UFog.js";
import type { ULensFlare } from "../effect/ULensFlare.js";
import type { UParticleEngine } from "../effect/UParticleEngine.js";
import type { U3dCloud } from "../env/U3dCloud.js";
import type { ULight } from "../env/ULight.js";
import type { USky } from "../env/USky.js";
import type { UUnderground } from "../env/UUnderground.js";
import type { VolumetricFire } from "../env/VolumetricFire.js";
import type { U3dAppEventHandler } from "../event/U3dAppEventHandler.js";
import type { U3dMouseEvent } from "../event/U3dMouseEvent.js";
import type { U3dPOI, U3dPOICO } from "../geometry/U3dPOI.js";
import type { UFrustumHelper, UFrustumHelperCO } from "../helpers/UFrustumHelper.js";
import type { UFrustumTerrainProjectionHelper, UFrustumTerrainProjectionHelperCO } from "../helpers/UFrustumTerrainProjectionHelper.js";
import type { UIndexManager } from "../manager/UIndexManager.js";
import type { UMixerManager } from "../manager/UMixerManager.js";
import type { UProcessManager } from "../manager/UProcessManager.js";
import type { UTestManager } from "../manager/UTestManager.js";
import type { UShaderTerrainDecalManager } from "../manager/terrain/UShaderTerrainDecalManager.js";
import type { UGeoRect } from "../math/UGeoRect.js";
import type { UCharacterControls } from "../mode/UCharacterControls.js";
import type { UFlyControls } from "../mode/UFlyControls.js";
import type { UMapControls } from "../mode/UMapControls.js";
import type { UOrbitAndPanControls } from "../mode/UOrbitAndPanControls.js";
import type { UPointLockFlyControls } from "../mode/UPointLockFlyControls.js";
import type { UPointerLockControls } from "../mode/UPointerLockControls.js";
import type { UPointerLockDriveControls } from "../mode/UPointerLockDriveControls.js";
import type { UWalkControls } from "../mode/UWalkControls.js";
import type { U3dOverlay, U3dOverlayCO } from "../overlay/U3dOverlay.js";
import type { U3dOverlayManager } from "../overlay/U3dOverlayManager.js";
import type { U3dQuadSet } from "../quadtree/U3dQuadSet.js";
import type { U3dQuadTile } from "../quadtree/U3dQuadTile.js";
import type { U3dSelect } from "../select/U3dSelect.js";
import type { ColorLike, Degree, GeoPosition, GeoPositionVector3, GooglePosition, KeyValue, Radian, ViewState, WorldPosition, WorldPositionVector3 } from "../types/global.js";
import type { DeferredPromise } from "../util/deferredPromise.js";
import type { U3dView, U3dViewCO } from "../view/U3dView.js";
import type { U3dViewLight } from "../view/U3dViewLight.js";
import type { USpotLight } from "../view/USpotLight.js";

/**
 * 특정 지역 타일 Rectangle 옵션
 */
type TargetRectOption = {
    /**
     * 특정지역 구글맵 인덱스 x 값
     */
    x: number;
    /**
     * 특정지역 구글맵 인덱스 y 값
     */
    y: number;
    /**
     * 타일 확대·분할 단계
     */
    level?: number;
    /**
     * 기존 타일 레벨 입력의 별칭. level을 함께 지정하면 level이 우선합니다.
     */
    z?: number;
};

/**
 * Emap 계열 레이어를 만들 때 사용하는 공통 옵션
 */
type U3dEmapLayerCO_Content = {
    /**
     * 레이어 이름
     */
    name?: string;
    /**
     * WMTS 또는 템플릿 주소
     */
    baseurl?: string;
    /**
     * 직접 지정한 서비스 주소
     */
    url?: string;
    /**
     * 서비스 레이어 이름
     */
    layername?: string;
    /**
     * 요청 포맷 확장자
     */
    ext?: string;
    /**
     * 서비스 API 키
     */
    apikey?: string;
    /**
     * 프록시 사용 여부
     */
    useProxy?: boolean;
    /**
     * 프록시 주소
     */
    proxy?: string;
    /**
     * 드로잉 인자
     */
    drawarg?: any;
    /**
     * 서비스 적용 범위
     */
    geoextent?: Array<number>;
    /**
     * WMTS 매트릭스셋 이름
     */
    matrixsetname?: string;
    /**
     * 서비스 스타일 이름
     */
    stylename?: string;
    /**
     * EMap 종류
     */
    ekind?: string | number;
    /**
     * 좌표 순서
     */
    xyorder?: string;
};

/**
 * Emap 계열 레이어를 만들 때 사용하는 공통 옵션
 */
type U3dEmapLayerCO = Omit<Omit<U3dOpenLayerCO, never> & U3dEmapLayerCO_Content, never>;

/**
 * Emap 위성(SAT) 레이어 생성용 옵션
 */
type U3dEmapSatLayerCO_Content = {
    /**
     * 위성 서비스 레이어 이름
     */
    layername?: string;
    /**
     * 이미지 포맷
     */
    ext?: string;
    /**
     * 서비스 API 키
     */
    apikey?: string;
    /**
     * 프록시 사용 여부
     */
    useProxy?: boolean;
    /**
     * 프록시 주소
     */
    proxy?: string;
    /**
     * 드로잉 인자
     */
    drawarg?: any;
    /**
     * 서비스 적용 범위
     */
    geoextent?: Array<number>;
    /**
     * WMTS 매트릭스셋 이름
     */
    matrixsetname?: string;
    /**
     * 서비스 스타일 이름
     */
    stylename?: string;
    /**
     * EMap 종류
     */
    ekind?: string | number;
};

/**
 * Emap 위성(SAT) 레이어 생성용 옵션
 */
type U3dEmapSatLayerCO = Omit<Omit<U3dEmapLayerCO, never> & U3dEmapSatLayerCO_Content, never>;

/**
 * ~extends U3dOpenLayerCO <br>
 *
 * TMS 레이어 생성용 옵션입니다.
 */
type U3dTMSImageLayerCO_Content = {
    /**
     * 레이어 이름
     */
    name?: string;
    /**
     * 타일 서비스 주소
     */
    baseurl: string;
    /**
     * TMS 메타데이터
     */
    metadata: object;
    /**
     * 프록시 사용 여부
     */
    useproxy?: boolean;
    /**
     * 프록시 주소
     */
    proxyurl?: string;
    /**
     * TMS 원본 타일 격자의 포함형 최소 줌 레벨
     */
    minlevel?: number;
    /**
     * TMS 원본 타일 격자의 최대 줌(0~32). mercator는 포함형이고, raster는 1~32의 배타형 값으로 마지막 줌이 maxlevel-1입니다
     */
    maxlevel?: number;
    /**
     * 드로잉 인자
     */
    drawarg?: any;
};

/**
 * ~extends U3dOpenLayerCO <br>
 *
 * TMS 레이어 생성용 옵션입니다.
 */
type U3dTMSImageLayerCO = Omit<Omit<U3dOpenLayerCO, never> & U3dTMSImageLayerCO_Content, never>;

/**
 * 레이어 생성에 자주 쓰이는 공통 옵션
 */
type U3dLayerCommonCO = {
    /**
     * 레이어 이름
     */
    name?: string;
    /**
     * 서비스 주소
     */
    url?: string;
    /**
     * 서비스 기본 주소
     */
    baseurl?: string;
    /**
     * 서비스 레이어 이름
     */
    layername?: string;
    /**
     * 복수 레이어 이름 문자열
     */
    layernames?: string;
    /**
     * 이미지 확장자 또는 포맷
     */
    ext?: string;
    /**
     * 투명 여부
     */
    transparent?: boolean;
    /**
     * Y축 반전 여부
     */
    reverseY?: boolean;
    /**
     * 프록시 사용 여부
     */
    useproxy?: boolean;
    /**
     * 프록시 주소
     */
    proxyurl?: string;
    /**
     * 드로우 인자
     */
    drawarg?: UDrawArg;
    /**
     * 최소 줌/레벨
     */
    minlevel?: number;
    /**
     * 최대 줌/레벨
     */
    maxlevel?: number;
    /**
     * capabilities XML 조회 필요 여부
     */
    needxml?: boolean;
    /**
     * XML 조회 주소
     */
    xmlurl?: string;
    /**
     * 메타데이터
     */
    metadata?: object;
    /**
     * 애니메이션 이름
     */
    animation?: string;
};

/**
 * 3D 모델 그룹 레이어 생성 옵션
 */
type U3dModelGroupLayerCO = U3dLayerCommonCO;

/**
 * U3F 3D 모델 레이어 생성 옵션
 */
type U3d3DFModelLayerCO = {
    /**
     * 레이어 이름
     */
    name: string;
    /**
     * U3F 레이어 이름
     */
    layername: string;
    /**
     * 모델 데이터 기본 주소
     */
    baseurl: string;
    /**
     * U3G 파일 이름 또는 기본 모델 이름
     */
    basename: string;
    /**
     * 모델 확장자
     */
    ext: string;
    /**
     * 그룹 레이어 이름
     */
    grouplayer: string;
    /**
     * 렌더 순서
     */
    renderorder: string;
    /**
     * 최소 레벨
     */
    minlevel?: number;
    /**
     * 최대 레벨
     */
    maxlevel?: number;
    /**
     * 프록시 사용 여부
     */
    useproxy?: boolean;
    /**
     * Y축 반전 여부
     */
    reverseY?: boolean;
    /**
     * 텍스처 사용 여부
     */
    usetexture?: boolean;
    /**
     * 프록시 주소
     */
    proxyurl?: string;
    /**
     * 모델 투명도
     */
    opacity?: number;
    /**
     * U3F 패키지 생성 방식
     */
    makeU3FPackage?: number;
    /**
     * 머티리얼 공유 여부
     */
    isShareMaterial?: number;
    /**
     * 텍스처 갱신 여부
     */
    isTextureUpdate?: boolean;
    /**
     * 텍스처 갱신 거리
     */
    textureDistance?: number;
};

/**
 * TDS 모델 레이어 생성 옵션
 */
type U3dTdsModelLayerCO = {
    /**
     * 레이어 이름
     */
    name: string;
    /**
     * 모델 기본 주소
     */
    baseurl: string;
    /**
     * 레이어 종류
     */
    type?: string;
    /**
     * 모델 파일 확장자
     */
    ext: string;
    /**
     * 외곽선 표시 여부
     */
    drawline?: boolean;
    /**
     * 텍스처 사용 여부
     */
    needtexture?: boolean;
    /**
     * XML 사용 여부
     */
    needxml?: boolean;
    /**
     * XML 주소
     */
    xmlurl?: string;
    /**
     * U3F 사용 여부
     */
    useu3f?: boolean;
    /**
     * U3F 주소
     */
    u3furl?: string;
    /**
     * 모델 목록
     */
    listmodel?: Array<object>;
    /**
     * 위치
     */
    position?: three.Vector3Like;
    /**
     * 크기
     */
    scale?: three.Vector3Like;
    /**
     * 회전
     */
    rotation?: three.Euler | three.Vector3Like;
};

/**
 * WMS 이미지 레이어 생성 옵션
 */
type U3dWMSImageLayerCO = U3dLayerCommonCO;

/**
 * WFS 모델 레이어 생성 옵션
 */
type U3dWFSModelLayerCO = U3dLayerCommonCO;

/**
 *
 * 이동 애니메이션 핸들
 */
type U3dAppPropertyMap = Record<string, any>;

/**
 *
 * 뷰를 순환하며 조회할 때 사용하는 커서 상태
 */
type U3dAppTweenHandle = {
    stop: Function;
};

/**
 * U3dApp에서 공통으로 쓰는 런타임 보조 타입
 */
type U3dAppRoundRobinState = {
    /**
     * 현재 조회 시작 위치
     *
     * 생성자에서 설정되는 화면 영역 정보
     */
    cursor: number;
};

/**
 * U3dApp에서 공통으로 쓰는 런타임 보조 타입
 */
type U3dAppWindowRect = {
    /**
     * 왼쪽 시작 위치
     */
    left: number;
    /**
     * 위쪽 시작 위치
     */
    top: number;
    /**
     * 영역 너비
     */
    width: number;
    /**
     * 영역 높이
     */
    height: number;
};

/**
 * ~extends import('@U3dObject').U3dObject
 *
 * @group app
 * @extends {U3dObject}
 */
declare class U3dApp extends U3dObject {
    /** @type {U3dAppEMI} */ static EVENT: U3dAppEMI;
    /** @type {U3dApp_Analysis} */ static ANALYSIS: U3dApp_Analysis;
    /**
     * U3dApp 클래스 생성자입니다. <br>
     * opt.containername으로 지정한 div 엘리먼트를 지도 화면 영역으로 사용하며, 그 안에 지도를 그릴 캔버스를 만듭니다.
     *
     * @param {U3dAppCO} opt 지도 화면, 홈 위치, 품질 및 타일 처리 설정
     */
    constructor(opt: U3dAppCO);
    /** @type {import('@union3d/core/UCamera').UCamera | undefined} */ _camera: UCamera | undefined;
    /**
     * 앱별 모델 탐색 상한입니다. 미지정 시 모델 타일의 공용 기본값을 사용합니다.
     * @type {number | undefined}
     *
     * @ignore
     */
    _modelMaxLevel: number | undefined;
    /**
     * 영역 적용 중 재진입한 그리기와 갱신을 차단합니다.
     *
     * @type {boolean}
     *
     * @ignore
     */
    _mapRegionApplying: boolean;
    /**
     * 트리 교체 중 재진입한 그리기·갱신·재시작을 차단합니다.
     *
     * @type {boolean}
     *
     * @ignore
     */
    _quadTreeChanging: boolean;
    /** @type {string} */
    _classtype: string;
    /** @type {boolean} */
    _disposed: boolean;
    /** @type {typeof THREE} */
    _THREE: typeof three;
    /** @type {boolean} */
    _bInitialized: boolean;
    /** @type {import('@union3d/env/UUnderground').UUnderground | undefined} */
    _underground: UUnderground | undefined;
    /** @type {string | undefined} */
    _undergroundId: string | undefined;
    /** @type {boolean} */
    _stopModel: boolean;
    /** @type {number} */
    _mode: number;
    /** @type {any | undefined} */
    _sunSphere: any | undefined;
    _frustum: any;
    /** @type {import('@union3d/core/UCollapse').UCollapse | undefined} */
    _collapse: UCollapse | undefined;
    /** @type {import('@union3d/mode/UMapControls').UMapControls} */
    _mapControl: UMapControls;
    /** @type {any} */ _undergroundControl: any;
    /** @type {import('@union3d/mode/UWalkControls').UWalkControls | undefined} */ _walkControl: UWalkControls | undefined;
    /** @type {import('@union3d/mode/UFlyControls').UFlyControls | undefined} */ _flyControl: UFlyControls | undefined;
    /** @type {import('@UScene').UScene} */
    _scene: UScene;
    _terrainLayer: U3dTerrainLayer;
    _measureLayer: any;
    /** @type {import('@UScene').UScene} */
    _sceneComment: UScene;
    /** @type {import('@URenderer').URenderer} */
    _renderer: URenderer;
    /** @type {Array<*>} */
    _listQuadtreeSet: Array<any>;
    /** @type {import('@UDrawArg').UDrawArg} */
    _drawArg: UDrawArg;
    _terrainDecalManager: UShaderTerrainDecalManager;
    /** @type {import('@union3d/core/UBox3').UBox3 | undefined} */
    _box: UBox3 | undefined;
    /** @type {*} */
    _overviewmap: any;
    /** @type {boolean} */
    _appUpdate3d: boolean;
    /** @type {import('@union3d/event/U3dAppEventHandler').U3dAppEventHandler | undefined} */
    _eventHandler: U3dAppEventHandler | undefined;
    /** @type {boolean} */
    _isTwenning: boolean;
    /** @type {*} */ _tweenfrom2To: any;
    /** @type {*} */ _tweenMid2To: any;
    /** @type {*} */ _tweenFrom2Mid: any;
    /** @type {*} */ _tweenFrom2Mid2: any;
    /** @type {string | undefined} */
    _gizmoType: string | undefined;
    _stopUpdate: any;
    _stopRender: any;
    _maxProcess: any;
    _maxDistanceModel: any;
    _nameBaseLayer: string;
    _wireFrameRendering: boolean;
    _sizeWorld: number;
    /** @type {U3dAppPropertyMap} */
    _properties: U3dAppPropertyMap;
    /** @type {string | undefined} */
    _idLoad: string | undefined;
    /** @type {import('@UGeoRect').UGeoRect | undefined} */
    _rectangle: UGeoRect | undefined;
    /** @type {boolean} */
    _skirt: boolean;
    /** @type {boolean} */
    _useAutoSpeed: boolean;
    /** @type {boolean} */
    _auto: boolean;
    /** @type {string} */
    _containername: string;
    /** @type {HTMLElement} */
    _container: HTMLElement;
    /** @type {U3dAppWindowRect} */
    _rectBaseWindow: U3dAppWindowRect;
    /** @type {U3dAppWindowRect} */
    _rectSwipeWindow: U3dAppWindowRect;
    /** @type {number} */
    _ratioTileSize: number;
    /** @type {number} */
    _ratioModelTileSize: number;
    /** @type {boolean} */
    _frameOptimize: boolean;
    /** @type {boolean} */
    _autoClear: boolean;
    /** @type {boolean} */
    _logarithmicDepthBuffer: boolean;
    /** @type {boolean} */
    _preserveDrawingBuffer: boolean;
    /** @type {number} */
    _improveTexture: number;
    /** @type {number} */
    _toneExposure: number;
    /** @type {boolean} */
    _useSky: boolean;
    /** @type {boolean} */
    _useFog: boolean;
    /** @type {import('three').ColorRepresentation} */
    _fogColor: three.ColorRepresentation;
    _defaultFog: UFog;
    /** @type {import('three').Color | undefined} */
    _background: three.Color | undefined;
    /** @type {ColorLike} */
    _backgroundColor: ColorLike;
    /** @type {import('@union3d/3dLayer/U3dLayerList').U3dLayerList | undefined} */
    _layerlist: U3dLayerList | undefined;
    /** @type {Array<*>} */ _overlayList: Array<any>;
    /** @type {Array<*>} */ _viewList: Array<any>;
    /** @type {Array<*>} */ _viewLightList: Array<any>;
    /** @type {Array<*>} */ _lightList: Array<any>;
    /** @type {Array<*>} */ _poiList: Array<any>;
    /** @type {Array<*>} */ _objectList: Array<any>;
    /** @type {Map<string, *>} */
    _editHeightBoxList: Map<string, any>;
    /** @type {*} */
    _selected: any;
    getViewLightList: () => any[];
    getSelected: () => any;
    /** @type {TargetRectOption | undefined} */
    _targetrectopt: TargetRectOption | undefined;
    /** @type {number | undefined} */
    _passlevel: number | undefined;
    /** @type {number | undefined} */
    _datalevel: number | undefined;
    /** @type {number | undefined} */
    _startlevel: number | undefined;
    /** @type {number} */
    _viewportRatio: number;
    /** @type {number} */
    _fov: number;
    /** @type {number} */
    _near: number;
    /** @type {number} */
    _far: number;
    /** @type {'perspective' | 'orthographic'} */
    _cameraType: "perspective" | "orthographic";
    /** @type {number} */
    _modelImageDistance: number;
    /** @type {number} */
    _modelImageDefaultLevel: number;
    /** @type {number} */
    _modelUpdateOffset: number;
    /** @type {number} */
    _homeRotateLeft: number;
    /** @type {number} */
    _homeRotateDown: number;
    /** @type {number | undefined} */
    _resolution: number | undefined;
    /** @type {number} */
    _zoomLevel: number;
    /** @type {number} */
    _minZoomLevel: number;
    /** @type {number} */
    _maxZoomLevel: number;
    /** @type {number} */
    _minlevel: number;
    /** @type {number} */
    _maxlevel: number;
    /** @type {boolean} */
    _useSunFlare: boolean;
    /** @type {boolean} */
    _useCloud: boolean;
    /** @type {boolean} */
    _useShadowMap: boolean;
    /** @type {import('@union3d/effect/ULensFlare').ULensFlare | undefined} */
    _sunFlare: ULensFlare | undefined;
    /** @type {boolean} */
    _autoMove: boolean;
    /** @type {Date | undefined} */
    _curtime: Date | undefined;
    _removedModel: any[];
    /** @type {U3dAppTweenHandle | undefined} */
    _currentTween: U3dAppTweenHandle | undefined;
    _isCameraRest: boolean;
    /** @type {Array<*>} */
    _particles: Array<any>;
    /** @type {Array<*>} */
    _fires: Array<any>;
    /** @type {import('three').Plane} */
    _globalPlaneX: three.Plane;
    /** @type {import('three').Plane} */
    _globalPlaneY: three.Plane;
    /** @type {import('three').Plane} */
    _globalPlaneZ: three.Plane;
    /** @type {Array<import('three').Plane>} */
    _clippingPlanes: Array<three.Plane>;
    /** @type {Array<*>} */
    _analysisList: Array<any>;
    /** @type {number} */
    _undergroundDepth: number;
    _undergroundMinDepth: number;
    /** @type {number} */
    _undergroundColor: number;
    /** @type {number} */
    _undergroundOpacity: number;
    /** @type {boolean} */
    _undergroundGrid: boolean;
    /** @type {number} */
    _undergroundGridDivide: number;
    /** @type {boolean} */
    _undergroundSetTexture: boolean;
    /** @type {boolean} */
    _undergroundEdge: boolean;
    /** @type {number} */
    _undergroundEdgeThickness: number;
    /** @type {boolean} */
    _undergroundFog: boolean;
    /** @type {number} */
    _undergroundFogDensity: number;
    /** @type {number} */
    _undergroundFogStartHeight: number;
    /** @type {number} */
    _undergroundFogEndHeight: number;
    /** @type {import('three').ColorRepresentation | import('three').Vector3} */
    _undergroundFogColor: three.ColorRepresentation | three.Vector3;
    /** @type {import('@union3d/core/U3dStats').U3dStats} */
    _rStats: U3dStats;
    /** @type {import('@union3d/core/U3dStats').U3dStats} */
    _uStats: U3dStats;
    /** @type {import('@union3d/core/U3dStats').U3dStats} */
    _uwStats: U3dStats;
    /** @type {import('@union3d/core/U3dStats').U3dStats} */
    _ulStats: U3dStats;
    /** @type {import('@union3d/core/U3dStats').U3dStats} */
    _dStats: U3dStats;
    /** @type {import('@union3d/analy/UAnimationManager').UAnimationManager} */
    _animationManager: UAnimationManager;
    /** @type {import('@union3d/manager/UMixerManager').UMixerManager} */
    _mixerManager: UMixerManager;
    /** @type {U3dAppRoundRobinState} */
    _viewRR: U3dAppRoundRobinState;
    /** @type {import('@union3d/overlay/U3dOverlayManager').U3dOverlayManager | null} */
    _overlayManager: U3dOverlayManager | null;
    /**
     * 동일 앱에서 지도 영역을 전환하고 관련 상태와 시점 적용까지 완료합니다.
     * korea는 한반도 기본 범위, world는 전세계, custom은 사용자 타일 범위입니다.
     * custom 범위를 생략하면 마지막 성공 범위를 사용하며 저장된 범위가 없으면 기본 타일을 사용합니다.
     * 범위가 바뀌면 목적 영역의 기본 줌·최대 거리·far를 계산하고 현재 최소 거리를 유지합니다. 동일 범위는 현재 제한을 유지합니다.
     * 시점은 WGS84 도, 거리는 EPSG:3857 미터입니다. 위도는 약 ±85.05112878도까지 허용합니다.
     * 방위 0은 북쪽, 양수는 서쪽이며 기울기 0은 수직 하향, 90은 수평입니다.
     * 기본 이동 시간은 100ms이고 0은 즉시 적용합니다. 투영·2D/3D 모드와 홈은 유지합니다.
     * @param {MapRegion} region 목적 영역
     * @param {MapRegionTransitionOptions} [options={}] 등록 배경과 시점·시간
     * @returns {Promise<boolean>} 적용과 이동 완료는 true, 대체·사용자 조작·해제 취소는 false. 타일 다운로드는 기다리지 않습니다.
     * @throws {Error} 미준비·해제·입력·적용 오류. 적용 후 이동 실패에서는 적용 영역을 유지합니다.
     */
    setMapRegion(region: MapRegion, options?: MapRegionTransitionOptions): Promise<boolean>;
    /**
     * 실제 적용된 지도 영역을 반환합니다. 취소 결과 false는 이전 영역 복원을 뜻하지 않습니다.
     * @returns {MapRegion} korea, world 또는 custom
     * @throws {Error} 준비되지 않았거나 해제된 앱에서 조회한 경우
     */
    getMapRegion(): MapRegion;
    /**
     * 현재 앱의 생성 옵션을 새 객체로 반환합니다. <br>
     * 중첩 옵션의 참조는 기존대로 유지합니다.
     *
     * @returns {{ name: string; containername: string; idoverview: undefined | string; camTargetType: boolean; homePosition: undefined | import('three').Vector3; homeRotateDown: number; homeRotateLeft: number; maxProcess: any; frameOptimize: boolean; autoClear: boolean; ratioTileSize: number; ratioModelTileSize: number; useSunFlare: boolean; useshadowmap: boolean; intensitylight: number; intensitysunlight: number; toneExposure: number; usesky: boolean; usefog: boolean; useCloud: boolean; backgroundcolor: import('three').ColorRepresentation; fov: number; cameraType: "perspective" | "orthographic"; improveTexture: string; pixelResolution: Array<number>; pixelRatio: number; usePostProcess: boolean; postOption: undefined | PostProcessParam; datalevel: undefined | number; passlevel: undefined | number; minlevel: number; maxlevel: number; size: number; rectangle: undefined | import('@union3d/math/UGeoRect').UGeoRect; useimageopacity: any; imageopacity: any; usemodelopacity: any; modelopacity: any; methodheight: undefined | string; searchtype: string; modelimagedistance: number; modelimagedefaultlevel: number; viewportratio: number; near: number; far: number; minZoomLevel: number; maxZoomLevel: number; automove: boolean; }} 현재 앱의 생성 옵션을 새 객체로 반환하며 앱별 지형 처리 모드를 포함합니다.
     */
    getParam(): {
        name: string;
        containername: string;
        idoverview: undefined | string;
        camTargetType: boolean;
        homePosition: undefined | three.Vector3;
        homeRotateDown: number;
        homeRotateLeft: number;
        maxProcess: any;
        frameOptimize: boolean;
        autoClear: boolean;
        ratioTileSize: number;
        ratioModelTileSize: number;
        useSunFlare: boolean;
        useshadowmap: boolean;
        intensitylight: number;
        intensitysunlight: number;
        toneExposure: number;
        usesky: boolean;
        usefog: boolean;
        useCloud: boolean;
        backgroundcolor: three.ColorRepresentation;
        fov: number;
        cameraType: "perspective" | "orthographic";
        improveTexture: string;
        pixelResolution: Array<number>;
        pixelRatio: number;
        usePostProcess: boolean;
        postOption: undefined | PostProcessParam;
        datalevel: undefined | number;
        passlevel: undefined | number;
        minlevel: number;
        maxlevel: number;
        size: number;
        rectangle: undefined | UGeoRect;
        useimageopacity: any;
        imageopacity: any;
        usemodelopacity: any;
        modelopacity: any;
        methodheight: undefined | string;
        searchtype: string;
        modelimagedistance: number;
        modelimagedefaultlevel: number;
        viewportratio: number;
        near: number;
        far: number;
        minZoomLevel: number;
        maxZoomLevel: number;
        automove: boolean;
    };
    /**
     * U3dApp의 main 카메라를 반환합니다.
     *
     * @returns {import('@UCamera').UCamera | undefined} U3dApp main 카메라
     *
     * @example
     * const camera = app.getCamera();
     */
    getCamera(): UCamera | undefined;
    /**
     * 이 앱에 속한 shader layer가 공유할 terrain decal manager를 반환합니다.
     * 사용하지 않는 앱에서는 worker와 registry를 만들지 않도록 최초 요청 시 생성합니다.
     *
     * @returns {import('@union3d/manager/terrain/UShaderTerrainDecalManager').UShaderTerrainDecalManager} 앱 단위 공유 manager
     */
    getTerrainDecalManager(): UShaderTerrainDecalManager;
    /**
     * 작업 처리기와 측정을 먼저 종료한 뒤 앱이 소유한 자원을 정리합니다. <br>
     * 종료 콜백에서 다시 호출하거나 이미 종료된 경우에는 중복 정리를 하지 않습니다. <br>
     * 동기 해제 오류가 발생해도 다음 자원의 정리를 시도한 뒤 수집한 오류를 전달합니다.
     *
     * @throws {unknown} 단일 실패의 원래 사유 또는 복수 실패를 호출 순서대로 errors에 담은 Error
     */
    dispose(): void;
    getMetaData(): any;
    /**
     * 현재 전체 작업 진행률을 0~1 범위의 비율로 반환한다.
     * @returns {number}
     */
    getLoadingRate(): number;
    /**
     * 현재 완료된 전체 작업량을 반환한다.
     * @returns {number}
     */
    getLoadingNow(): number;
    /**
     * 전체 작업량을 반환한다.
     * @returns {number}
     */
    getLoadingTotal(): number;
    /**
     * 지도화면 resize 함수
     */
    resize(): void;
    /**
     * 화면의 픽셀 비율을 설정합니다.
     *
     * @param {number} [pixelRatio=1] 픽셀 비율
     * @returns {U3dApp | undefined} 현재 앱
     *
     * @example
     * app.setPixelRatio(1.0);
     */
    setPixelRatio(pixelRatio?: number): U3dApp | undefined;
    /**
     * 현재 화면의 픽셀 비율을 반환합니다.
     *
     * @returns {number} 픽셀 비율
     *
     * @example
     * const pixelRatio = app.getPixelRatio();
     */
    getPixelRatio(): number;
    /**
     * 화면을 그릴 때 사용할 기준 해상도를 설정합니다.
     *
     * @param {PIXELRE_SOLUTION_OPTION | Array<number> | number} [width] 해상도 단계, 해상도 배열 또는 가로 크기
     * @param {number} [height] 세로 크기
     * @returns {U3dApp} 현재 앱
     *
     * @example
     * app.setPixelResolution('FHD'); // 또는
     */
    setPixelResolution(width?: PIXELRE_SOLUTION_OPTION | Array<number> | number, height?: number): U3dApp;
    /**
     * 현재 설정된 화면 해상도를 반환합니다.
     *
     * @returns {Array<number>} 가로와 세로 해상도
     *
     * @example
     * const resolution = app.getPixelResolution();
     */
    getPixelResolution(): Array<number>;
    /**
     * 현재 화면 해상도의 단계 이름을 반환합니다.
     *
     * @returns {PIXELRE_SOLUTION_OPTION} 해상도 단계
     *
     * @example
     * const level = app.getPixelResolutionLevel();
     */
    getPixelResolutionLevel(): PIXELRE_SOLUTION_OPTION;
    /**
     * 나중에 다시 불러올 카메라 상태를 저장합니다.
     *
     * @param {import('@union3d/core/UCameraState').UCameraState | UCameraStateJSON} cameraStateInfo 저장할 카메라 상태 또는 직렬화 상태
     *
     * @example
     * app.setSavedCameraState(app.getCameraState());
     */
    setSavedCameraState(cameraStateInfo: UCameraState | UCameraStateJSON): void;
    /**
     * 저장된 카메라 상태를 반환합니다.
     * 저장된 상태가 없으면 `undefined`를 반환합니다.
     *
     * @returns {import('@union3d/core/UCameraState').UCameraState | UCameraStateJSON | undefined} 저장된 카메라 상태 또는 직렬화 상태
     *
     * @example
     * const state = app.getSavedCameraState();
     */
    getSavedCameraState(): UCameraState | UCameraStateJSON | undefined;
    /**
     * 렌더러를 생성하며 재생성할 때는 기존 렌더러의 MSAA 요청값을 유지합니다.
     *
     * @param {HTMLElement} container 3dMap div 객체
     * @returns {import('@union3d/core/URenderer').URenderer} 렌더러 객체
     *
     * @ignore
     */
    createRenderer(container: HTMLElement): URenderer;
    /**
     * 후처리 적용 여부를 반환 하는 함수
     * @returns {boolean} 후처리 적용 여부
     */
    isPostProcess(): boolean;
    /**
     * 화면 전체에 적용하는 후처리(post process) 보정을 켜거나 끕니다.<br>
     * 후처리는 장면을 다 그린 뒤 화면 전체에 대비·밝기·주변광 차폐·빛 번짐·색 띠 완화 같은 품질 보정을 덧입히는 단계입니다.<br>
     * 켜면 setPostOption()으로 저장해 둔 설정을 그대로 다시 적용하고, 끄면 품질 보정 단계만 내려놓습니다.<br>
     * 꺼도 장면을 화면에 내보내는 단계와 분석 기능이 사용하는 단계는 그대로 남으므로 지도 화면은 계속 보입니다.<br>
     * 현재 설정과 같은 값을 넘기면 아무것도 바꾸지 않고 끝납니다.<br>
     * 하늘을 사용 중이면 켜는 경우와 끄는 경우 모두 하늘을 지우고 다시 만들기 때문에 태양 시각이 기본값으로 되돌아가고 구름도 함께 사라집니다.<br>
     * 구름은 앱 생성 옵션 useCloud를 켠 상태에서 후처리를 켤 때만 다시 만들어지므로 후처리를 끄면 구름이 사라진 채로 남습니다.<br>
     * 태양 시각을 직접 설정해 두었다면 이 함수를 호출한 뒤 다시 설정하여 사용을 권합니다.
     *
     * @param {boolean} usePostProcess true이면 후처리 보정을 적용하고 false이면 해제
     */
    setPostProcess(usePostProcess: boolean): void;
    /**
     * 3D 공간에 하늘 영역을 생성하는 함수
     */
    createSky(): void;
    /**
     * 하늘을 제거하는 함수
     */
    removeSky(): void;
    /**
     * 하늘 객체를 반환 하는 함수
     * @returns {import('@union3d/env/USky').USky}
     */
    getSky(): USky;
    /**
     * 구름 객체를 제거하는 함수
     */
    removeCloud(): void;
    _cloud: U3dCloud;
    /**
     * @description 구름을 생성하는 함수
     *
     * @return {import('@union3d/env/U3dCloud').U3dCloud} 구를 객체
     * @ignore
     */
    createCloud(): U3dCloud;
    /**
     * @description 하늘의 생성된 구름을 반환하는 함수
     *
     * @returns {import('@union3d/env/U3dCloud').U3dCloud} 생성된 구름
     */
    getCloud(): U3dCloud;
    /**
     * @description 하늘의 생성된 구름의 출력을 제어하는 함수
     * @param {boolean} isShow 출력여부
     */
    showCloud(isShow: boolean): void;
    /**
     * 후처리 보정 항목의 값을 바꾸고 화면에 반영합니다.<br>
     * 넘긴 항목만 덮어쓰고 넘기지 않은 항목은 지금 값을 그대로 두므로 바꿀 항목 하나만 담아 호출해도 됩니다.<br>
     * PostProcessParam에 없는 이름은 저장하지 않습니다.<br>
     * fxaaSharpness는 이 호출로 값만 저장되고 화면 크기를 다시 계산할 때 반영되므로 곧바로 화면이 달라지지 않습니다.<br>
     * 후처리를 꺼 둔 상태에서 호출하면 값만 저장되며 setPostProcess(true)로 켤 때 화면에 적용됩니다.
     *
     * @param {PostProcessParam} option 바꿀 항목만 담은 후처리 설정
     */
    setPostOption(option: PostProcessParam): void;
    /**
     * 지금 적용 중인 후처리 설정을 반환합니다.<br>
     * 후처리가 켜져 있지 않으면 undefined를 반환하므로 값을 읽기 전에 후처리 사용 여부를 확인하십시오.<br>
     * 반환값은 엔진이 보관 중인 설정 객체 자체이므로 속성을 직접 고쳐도 그것만으로는 화면이 달라지지 않습니다.<br>
     * 고친 값을 적용하려면 고친 객체를 그대로 setPostOption()에 넘기십시오.<br>
     * 고친 값은 다음에 후처리 설정이 적용될 때 함께 반영되므로, 지금 값을 유지하려면 반환값을 복사해서 사용을 권장드립니다.
     *
     * @returns {PostProcessParam | undefined} 모든 항목이 채워진 현재 후처리 설정이며, 후처리가 켜져 있지 않으면 undefined
     */
    getPostOption(): PostProcessParam | undefined;
    hasRenderAfter(): boolean;
    setRenderAfter(key: any, callback: any): void;
    removeRenderAfter(key: any): void;
    exeRenderAfter(renderer: any, scene: any, camera: any): void;
    /**
     * 렌더링 직전에 실행할 콜백이 등록되어 있는지 확인합니다. <br>
     * `key`를 넘기면 그 키로 등록된 콜백이 있는지, 생략하면 등록된 콜백이 하나라도 있는지 반환합니다.
     *
     * @param {string} [key] 확인할 콜백 등록 키
     * @returns {boolean} 콜백 등록 여부
     *
     * @example
     * if (app.hasRenderBefore(HELPER_UPDATE_KEY)) app.removeRenderBefore(HELPER_UPDATE_KEY);
     */
    hasRenderBefore(key?: string): boolean;
    setRenderBefore(key: any, callback: any): void;
    removeRenderBefore(key: any): void;
    exeRenderBefore(renderer: any, scene: any, camera: any): void;
    hasUpdateBefore(key: any): boolean;
    setUpdateBefore(key: any, callback: any): void;
    removeUpdateBefore(key: any): void;
    exeUpdateBefore(curTime: any): void;
    createExecuteCommand(): void;
    getExecuteCommand(): UAppCommand;
    /**
     * 등록된 메인 작업의 프레임 갱신을 수행합니다.
     * 실행 주기를 기다리거나 작업 목록이 없으면 false를 반환합니다.
     * 선택한 콜백은 앱 명령 객체를 this로 사용하며, 콜백의 예외는 호출자에게 전달합니다.
     *
     * @param {number} curTime 프레임 시각(ms)
     * @returns {boolean} 선택한 작업의 호출을 마쳤는지 여부
     *
     * @ignore
     */
    updateWorkFrame(curTime: number): boolean;
    updateLayerFrame(curTime: any): boolean;
    addExecuteCommand(id: any, callback: any, type?: string): boolean;
    removeExecuteCommand(id: any): boolean;
    setCameraTargetType(isTarget: any): void;
    getCameraTargetType(): boolean;
    /**
     * 지도화면 밝기 값을 반환합니다.
     * @returns {number} 화면 밝기 factor
     */
    getIntensityLight(): number;
    /**
     * 지도화면 밝기 설정 함수
     * @param {number} intensity 화면 밝기 factor
     * @returns {boolean} 정상 동작 여부
     */
    setIntensityLight(intensity?: number): boolean;
    /**
     * 지도화면 태양 밝기 값을 반환합니다.
     * @returns {number} 화면 밝기 factor
     */
    getIntensitySunLight(): number;
    /**
     * 지도화면 태양 밝기 설정 함수
     * @param {number} intensity 화면 밝기 factor
     * @returns {boolean} 정상 동작 여부
     */
    setIntensitySunLight(intensity?: number): boolean;
    createLight(size: any, drawArg: any): ULight;
    getVertexLevel(): number;
    getSegVertex(): number;
    /**
     * 시간에 따른 태양 정보(위치/일조량 등)를 설정하는 함수
     * 카메라 타겟 좌표가 없으면 태양 위치 갱신을 생략합니다.
     * @param {Date} date 설정 시간
     * @ignore
     */
    setTimeSun(date: Date): void;
    /**
     * 현재 시간을 반환하는 함수
     * @returns {object}
     * @example Tue Jun 27 2023 17:47:38 GMT+0900 (한국 표준시)
     */
    getTimeSun(): object;
    getLight(): ULight;
    /**
     * 태양 플레어 효과를 설정하는 함수
     * @param {boolean} show 출력 / 비출력 여부
     */
    setSunFlare(show: boolean): void;
    createSunFlare(): void;
    /**
     * 태양 플레어 효과를 설정 여부를 리턴하는 함수
     * @returns {boolean} 태양 플레어 효과를 설정 여부
     */
    getSunFlare(): boolean;
    /**
     * 일조량 분석 결과 초기화 함수
     *
     * @ignore
     */
    endAnalySunAmount(): void;
    /**
     * 일조량 분석 mesh들을 반환 하는 함수
     * @returns {Array<import('@UMesh').UMesh | undefined>}  일조량 분석 mesh 목록
     *
     * @ignore
     */
    getSunAmountDrawMeshes(): Array<UMesh | undefined>;
    /**
     * 분석 mesh 이름을 파라미터로 받아 해당하는 mesh를 제거하는 함수
     * @param {string} name 제거할 분석 mesh 이름
     * @ignore
     */
    removeAnalySunAmount(name: string): void;
    /**
     * 입력한 시간,위치에 그림자가 드는지 계산하는 함수
     * @param {Date} date Date객체
     * @param {GeoPosition} position 계산할 위치 - 위경도 Object ex) {x: 127, y:36, z:10}
     * @returns {boolean} 그림자 여부
     *
     * @ignore
     */
    isShadowAtTime(date: Date, position: GeoPosition): boolean;
    setSunTargetPoint(point: any): boolean;
    getSunAmountParam(): void;
    setShadow(enable: any): boolean;
    /**
     * 일조권 측정 모드로 전환하는 함수
     * @param {boolean} [active=true] 일조권 측정 모드 활성화 여부 [ true : 활성 / false : 비활성 ]
     */
    setSunShineMode(active?: boolean): void;
    /**
     * 지도 그림자 설정 함수 <br>
     * true로 설정하면 지도 화면에 광원에 따른 지형 및 모델의 그림자가 표현된다.
     * @param {boolean} enable 그림자 설정 여부 (true면 설정, false면 설정하지 않는다.)
     */
    enableShadowMap(enable: boolean): boolean;
    /**
     * 그림자를 사용하고 있는지 여부를 리턴하는 함수
     * @returns {boolean} 그림자 사용 여부
     */
    isUseShadow(): boolean;
    /**
     * app의 scene을 반환하는 함수
     * @returns {import('@UScene').UScene} scene
     */
    getScene(): UScene;
    getRenderGroup(): UGroup;
    /**
     * 외부 THREE.js object를 랜더링 하는 Scene을 반환하는 함수
     * @returns {import('@UScene').UScene} scene
     */
    getExternalScene(): UScene;
    /**
     * app의 scene을 생성하는 함수
     * @return {import('@UScene').UScene} scene
     *
     * @ignore
     */
    createScene(): UScene;
    /**
     * 주석(Comment) 전용 Scene을 반환합니다. <br>
     * 지형이나 모델에 가려지지 않고 항상 위에 그려져야 하는 객체를 이 Scene에 추가합니다.
     *
     * @returns {import('@UScene').UScene | undefined} 주석 전용 Scene
     *
     * @example
     * app.getSceneComment().add(markerGroup);
     */
    getSceneComment(): UScene | undefined;
    getCommentRenderGroup(): UGroup;
    /**
     * app의 sceneComment를 생성하는 함수
     * @return {import('@UScene').UScene} app의 sceneComment
     * @ignore
     */
    createSceneComment(): UScene;
    /**
     * 프로세스 메니져 객체를 반환하는 함수
     * @return {import('@union3d/manager/UProcessManager').UProcessManager} 프로세스 메니져 객체
     *
     * @ignore
     */
    getProcessManager(): UProcessManager;
    getIndexManager(): UIndexManager;
    /**
     * @returns {import('@union3d/manager/UTestManager').UTestManager}
     */
    getTestManager(): UTestManager;
    /**
     * 지정한 월드 좌표의 지형 타일 고도가 갱신될 때 실행할 콜백을 등록합니다.
     * 반환한 ID만 보관하면 위치·콜백 수정과 등록 해제가 가능하며, 대상 객체나 기존 좌표를 다시 전달할 필요가 없습니다.
     *
     * @template {object} T
     * @param {number} x 업데이트할 위치의 월드 X 좌표
     * @param {number} y 업데이트할 위치의 월드 Y 좌표
     * @param {T} object 업데이트할 대상 객체
     * @param {function(T, import('@U3dQuadTile').U3dQuadTile, number): void} updateFnc 지형 타일과 새 고도를 대상 객체에 적용할 콜백
     * @returns {symbol | null} 등록 수정·해제에 사용할 ID. 입력이나 인덱스가 유효하지 않으면 null
     */
    addAutoHeightUpdate<T extends unknown>(x: number, y: number, object: T, updateFnc: (arg0: T, arg1: U3dQuadTile, arg2: number) => void): symbol | null;
    /**
     * 자동 높이 등록 ID를 유지한 채 점 위치, 대상 객체 또는 콜백을 바꿉니다.
     * 콜백만 바꾸는 경우 공간 인덱스는 다시 구성하지 않습니다. 좌표는 x와 y를 함께 전달해야 합니다.
     *
     * @param {symbol} updateId addAutoHeightUpdate()가 반환한 등록 ID
     * @param {{x?: number, y?: number, object?: object, updateFnc?: function(object, import('@U3dQuadTile').U3dQuadTile, number): void}} [option={}] 바꿀 등록 내용
     * @returns {boolean} 등록을 찾아 유효한 내용으로 갱신했으면 true
     */
    updateAutoHeightUpdate(updateId: symbol, option?: {
        x?: number;
        y?: number;
        object?: object;
        updateFnc?: (arg0: object, arg1: U3dQuadTile, arg2: number) => void;
    }): boolean;
    /**
     * 기존 좌표·대상 기반 자동 높이 등록을 해제합니다.
     *
     * @param {number} x addAutoHeightUpdate()에 전달한 월드 X 좌표
     * @param {number} y addAutoHeightUpdate()에 전달한 월드 Y 좌표
     * @param {object} object addAutoHeightUpdate()에 전달한 대상 객체
     * @returns {void}
     */
    removeAutoHeightUpdate(x: number, y: number, object: object): void;
    /**
     * 등록 ID에 연결된 자동 높이 등록을 해제합니다.
     *
     * @param {symbol} updateId addAutoHeightUpdate()가 반환한 등록 ID
     * @returns {boolean} 등록을 찾아 제거했으면 true
     */
    removeAutoHeightUpdateById(updateId: symbol): boolean;
    /**
     * 기존 고도 갱신 호출을 현재 쿼드셋에 전달합니다.
     *
     * @param {{data: import('@U3dQuadTile').U3dQuadTile}} event 지형 타일 로드 알림
     * @returns {void}
     * @throws {Error} 고도 조회 또는 등록 콜백 실행에 실패한 경우
     *
     * @ignore
     */
    execAutoHeightUpdate(event: {
        data: U3dQuadTile;
    }): void;
    /**
     * app의 렌더링 대상 컨테이너를 반환하는 함수
     * @returns {HTMLElement | null} 렌더링 대상 컨테이너 DOM 요소. 컨테이너를 찾지 못하면 `null`
     */
    getContainer(): HTMLElement | null;
    /**
     * 오버뷰를 반환하는 함수
     * @returns {import('@union3d/core/U3dOverviewMap').U3dOverviewMap} 오버뷰 객체 (인덱스 맵)
     */
    getOverviewMap(): U3dOverviewMap;
    /**
     * 기존 오버뷰를 해제하고 지정한 DOM 컨테이너에 오버뷰를 생성합니다.
     * @param {string} idoverview 오버뷰 컨테이너의 DOM ID
     * @returns {boolean} 오버뷰 생성 요청 처리 여부
     */
    createOverviewMap(idoverview: string): boolean;
    /**
     * AutoClear 설정을 반환하는 함수
     * @returns {boolean} AutoClear 여부
     */
    isAutoClear(): boolean;
    /**
     * AutoClear 옵션을 설정하는 함수
     * @param {boolean} autoClear 설정할 AutoClear 옵션
     */
    setAutoClear(autoClear: boolean): void;
    getDrawFps(): number;
    /**
     * 일반 렌더링 FPS를 엔진 상한 이내로 설정합니다.
     * 유한한 양수가 아니면 기존 설정을 유지합니다.
     * @param {number} fps 설정할 초당 프레임 수
     * @returns {void} 반환값 없음
     */
    setDrawFps(fps: number): void;
    getIdleDrawFps(): number;
    /**
     * 유휴 렌더링 FPS를 엔진 상한 이내로 설정합니다.
     * 유한한 양수가 아니면 기존 설정을 유지합니다.
     * @param {number} fps 설정할 초당 프레임 수
     * @returns {void} 반환값 없음
     */
    setIdleDrawFps(fps: number): void;
    isIdleDraw(): boolean;
    getUpdateFps(): number;
    setUpdateFps(fps: any): void;
    /**
     * 일정시간동간 렌더링 작업상태를 WORK 상태로 변경한다.
     * @param {number} workTime WORK 상태를 유지할 프래임 수, 20 입력시 20프레임 동안 WORK 상태 유지
     */
    drawWork(workTime: number): void;
    /**
     * 렌더링 작업 속도를 기본 속도보다 빠르게 설정합니다.
     *
     * @example
     * app.drawFast();
     */
    drawFast(): void;
    /**
     * 렌더링 작업 속도를 기본 속도로 설정합니다.
     *
     * @example
     * app.drawDefault();
     */
    drawDefault(): void;
    /**
     * 렌더링 작업 속도를 기본 속도보다 느리게 설정합니다.
     *
     * @example
     * app.drawSlow();
     */
    drawSlow(): void;
    setDrawSpeed(speed?: number): void;
    getDrawSpeed(): number;
    start(time: any): void;
    isFrameMove(): boolean;
    frameMove(): boolean;
    positionX_: number;
    positionY_: number;
    positionZ_: number;
    rotationX_: number;
    rotationY_: number;
    rotationZ_: number;
    /**
     * 애니메이션 루프의 시각에 맞춰 갱신 작업을 진행하고, 그리기 시점이면 한 프레임을 그립니다.
     * 그리기를 건너뛰어도 준비 작업은 진행하며, 중지·해제·미초기화 상태에서는 실행하지 않습니다.
     *
     * @param {number} delta 애니메이션 루프가 전달한 시각(ms)
     * @returns {false | undefined} 그리기 간격을 기다리는 경우 false이며 그 밖에는 반환값 없음
     */
    renderFrame(delta: number): false | undefined;
    updateFrame(delta: any): void;
    tweenFrame(delta: any): void;
    /**
     * 스와이프 영역에 출력 설정된 레이어를 리턴합니다.
     * @returns {Map<string, U3dAppCallbackCopyOption>} 레이어 설정 정보
     * */
    getNameSwipeLayers(): Map<string, U3dAppCallbackCopyOption>;
    /**
     * 스와이프 영역에 출력 될 레이어을 설정합니다.
     * @param {string} name 스와이프 영역에 출력 될 레이어 이름
     * @param {boolean} [isCopy=false] 메인영역에도 함께 출력 될건지의 여부, false 일경우 스와이프영역에만 출력, true 일경우 메인영역과 함께 출력
     * @returns {boolean} 작동 완료 여부
     */
    addNameSwipeLayer(name: string, isCopy?: boolean): boolean;
    /**
     * 스와이프 영역에 출력 설정 된 레이어를 원복합니다.
     * @param {string} name 스와이프 영역에 출력 설정에서 제거될 레이어 이름
     * @returns {boolean} 작동 완료 여부
     */
    removeNameSwipeLayer(name: string): boolean;
    /**
     * 스와이프 영역 출력 여부를 리턴합니다.
     * @returns {boolean} 스와이프 영역 출력 여부
     */
    getEnableSwipe(): boolean;
    /**
     * 스와이프 영역 출력 여부를 설정합니다.
     * @param {boolean} [enable=true] 스와이프 영역 출력 여부
     * @returns {boolean} 스와이프 영역 출력 설정 완료 여부
     */
    setEnableSwipe(enable?: boolean): boolean;
    /**
     * 스와이프 영역 출력 여부를 설정합니다.
     * @param {boolean} [enable=true] 스와이프 영역 출력 여부
     * @returns {boolean} 스와이프 영역 출력 설정 완료 여부
     */
    enableSwipe(enable?: boolean): boolean;
    /**
     * FPS 디버그 정보를 화면에 출력합니다.
     * UDevToolView의 Draw FPS와 같은 측정값을 사용하며, 그리기 통계가 기록될 때 갱신합니다.
     * @param {boolean} [visible=true] FPS 디버그 정보 출력 여부
     * @param {number} [left=1] 화면 좌측부터의 위치 비율 (%)
     * @param {number} [top=1] 화면 상단부터의 위치 비율 (%)
     * @returns {boolean} FPS 디버그 정보 출력 여부
     */
    debugFps(visible?: boolean, left?: number, top?: number): boolean;
    /**
     * 지도 조작을 담당하는 컨트롤 객체를 반환합니다.
     *
     * @returns {import('@union3d/mode/UMapControls').UMapControls | undefined} 지도 컨트롤 객체
     *
     * @example
     * app.getMapControl().getFactor().maxDistance = 10200000;
     */
    getMapControl(): UMapControls | undefined;
    /**
     * CSS 스타일을 지정할 수 있는 로딩 바 컨테이너를 반환합니다.
     *
     * @returns {HTMLDivElement | undefined} 로딩 바 컨테이너. 생성 전이나 제거 후에는 undefined
     */
    getLodingDom(): HTMLDivElement | undefined;
    /**
     * 엔진 작업과 사용자 작업의 진행률을 표시하는 DOM 로딩 바를 생성합니다.
     * `.u3d-loading-bar`로 위치와 크기, `.u3d-loading-bar__fill`로 색상과 모양을 지정할 수 있습니다.
     * 이미 생성된 로딩 바는 재사용하며 ID와 표시 상태를 갱신합니다.
     *
     * @param {string} [id='loading-canvas'] 로딩 바 컨테이너의 DOM ID
     */
    createLoadingCanvas(id?: string): void;
    /**
     * 로딩 바 DOM과 로딩 완료 이벤트의 등록을 해제합니다.
     * 다시 표시하려면 createLoadingCanvas()를 호출하십시오.
     */
    removeLoadingCanvas(): void;
    /**
     * 엔진 작업의 진행률 표시 여부를 설정합니다.
     * false이면 현재 채움 영역을 지우며, 등록된 사용자 작업은 다음 갱신에서 계속 표시합니다.
     *
     * @param {boolean} [visible=true] 엔진 작업 진행률 표시 여부
     */
    setVisibleLoading(visible?: boolean): void;
    addTotalProcessLoading(total?: number): void;
    addNowProcessLoading(now?: number): void;
    addTotalWorkLoading(total?: number): void;
    addNowWorkLoading(now?: number): void;
    addTotalUserLoading(total?: number): void;
    addNowUserLoading(now?: number): void;
    clearUserLoading(): void;
    updateLoading(): void;
    clearLoadingCount(): void;
    /**
     * 등록된 전체 레이어의 경계 상자를 표시하거나 숨깁니다.
     *
     * @param {boolean} isDebug 경계 상자 표시 여부 (true면 표시, false면 숨김)
     *
     * @example
     * app.debugBound(true);
     * app.debugBound(false);
     */
    debugBound(isDebug: boolean): void;
    /**
     * 지표를 고정한 채 지하 배경의 바닥과 벽을 함께 늘립니다. 0이면 기본 깊이로 복원합니다.
     * @param {number} depth 지하 객체를 표시하는 데 필요한 최소 월드 깊이(양수 또는 0)
     */
    setUndergroundMinDepth(depth: number): void;
    /**
     * 지하 안개 색상을 설정합니다.
     * @param {import('three').ColorRepresentation} color 지하 안개 색상
     */
    setUndergroundFogColor(color: three.ColorRepresentation): void;
    /**
     * 지하 안개 색상을 리턴합니다.
     * @returns {import('three').ColorRepresentation} 지하 안개 색상
     */
    getUndergroundFogColor(): three.ColorRepresentation;
    /**
     * 지하 안개 밀도를 설정합니다.
     * @param {number} density 지하 안개 밀도
     */
    setUndergroundFogDensity(density: number): void;
    /**
     * 지하 안개 밀도를 리턴합니다.
     * @returns {number} 지하 안개 밀도
     */
    getUndergroundFogDensity(): number;
    /**
     * 지하 안개 시작 높이를 설정합니다.
     * @param {number} height 지하 안개 시작 높이
     */
    setUndergroundFogStartHeight(height: number): void;
    /**
     * 지하 안개 시작 높이를 리턴합니다.
     * @returns {number} 지하 안개 시작 높이
     */
    getUndergroundFogStartHeight(): number;
    /**
     * 지하 안개 끝 높이를 설정합니다.
     * @param {number} height 지하 안개 끝 높이
     */
    setUndergroundFogEndHeight(height: number): void;
    /**
     * 지하 안개 끝 높이를 리턴합니다.
     * @returns {number} 지하 안개 끝 높이
     */
    getUndergroundFogEndHeight(): number;
    createControls(): void;
    _controls: {};
    _curControl: UMapControls | UFlyControls;
    createMapControls(): void;
    getDrawBufferHeight(): number;
    getDrawBufferWidth(): number;
    /**
     * QuadTree의 업데이트 min level을 설정하는 함수
     * 지형 최소 레벨은 앱 설정으로 보관하여 트리가 없어도 적용하고 재생성 후에도 유지합니다.
     * 실제 타일 레벨이 설정 최소 레벨 미만이면 해당 타일의 하위 탐색을 중단합니다.
     * @param {number} level min level 값
     * @param {string} type 대상 quadTree ( U3dQuadTile : 'terrain', U3dQuadModelTile : 'model')
     * @returns {boolean} 적용 여부. 0 이상의 정수가 아니거나 지형 상한을 넘으면 기존 설정을 유지하고 false를 반환합니다.
     */
    setMinQuadTreeLevel(level: number, type?: string): boolean;
    /**
     * QuadTree의 업데이트 max level을 설정하는 함수
     * QuadTree의 업데이트 대상 최대 레벨을 설정합니다.
     * 지형·모델 상한은 앱 설정으로 보관하며 트리 생성 전·해제 후에도 설정할 수 있습니다.
     * 생성 옵션이 없을 때 지형 기본값은 19이며, 모델은 공용 초기 기본값 17을 따릅니다.
     * @param {number} level max level 값
     * @param {string} type 대상 quadTree ( U3dQuadTile : 'terrain', U3dQuadModelTile : 'model')
     * @returns {boolean} 적용 여부. 0 이상의 정수가 아니거나 해당 최소·시작 레벨보다 낮으면 기존 설정을 유지하고 false를 반환합니다.
     */
    setMaxQuadTreeLevel(level: number, type?: string): boolean;
    /**
     * 앱별 탐색 상한을 반환하며 미지정 시 모델 타일의 공용 기본값을 사용합니다.
     * @returns {number} 모델 탐색 최대 레벨
     */
    getModelMaxLevel(): number;
    /**
     * 앱 설정을 실행 중에 확인하고 바꿀 수 있는 개발 도구(DevTool) 창(View)을 만들어 반환하는 메서드입니다. <br>
     * 창은 앱의 컨테이너 Element 안에 만들어지며 만든 즉시 화면에 표시됩니다. <br>
     * 이미 만든 창이 있으면 새로 만들지 않고 그 창을 그대로 반환합니다. <br>
     * 앱의 컨테이너 Element가 없으면 창을 만들지 않고 undefined를 반환합니다. <br>
     * 반환된 창은 이 앱이 관리하므로 창의 dispose를 직접 호출하지 말고 removeDevToolView로 제거하십시오.
     *
     * @returns {import('@union3d/app/UDevToolView.js').UDevToolView | undefined} 이 앱의 개발 도구 창, 만들 수 없으면 undefined
     */
    createDevToolView(): UDevToolView | undefined;
    /**
     * 이 앱에 만들어 둔 개발 도구(DevTool) 창(View)을 새로 만들지 않고 반환하는 메서드입니다. <br>
     * 창을 아직 만들지 않았거나 removeDevToolView로 제거한 뒤에는 undefined를 반환합니다. <br>
     * 창이 없을 때 새로 만들어야 하면 createDevToolView를 사용하십시오.
     *
     * @returns {import('@union3d/app/UDevToolView.js').UDevToolView | undefined} 이 앱의 개발 도구 창, 없으면 undefined
     */
    getDevToolView(): UDevToolView | undefined;
    /**
     * 이 앱의 개발 도구(DevTool) 창(View)을 해제하고 화면에서 제거하는 메서드입니다. <br>
     * 창에 추가한 탭, 컨트롤러, 그래프와 등록한 갱신 콜백도 함께 사라집니다. <br>
     * 제거한 뒤에는 getDevToolView가 undefined를 반환하며, 다시 필요하면 createDevToolView나 showDevToolView로 새 창을 만드십시오. <br>
     * 창이 없으면 아무 작업도 하지 않습니다.
     */
    removeDevToolView(): void;
    /**
     * 이 앱의 개발 도구(DevTool) 창(View)을 화면에 표시하는 메서드입니다. <br>
     * 창이 없으면 createDevToolView와 같은 방식으로 새 창을 만든 뒤 표시합니다. <br>
     * hideDevToolView로 숨긴 창은 숨기기 전의 구성 그대로 다시 표시합니다.
     */
    showDevToolView(): void;
    /**
     * 이 앱의 개발 도구(DevTool) 창(View)을 화면에서 숨기는 메서드입니다. <br>
     * 숨긴 창은 구성과 등록한 갱신 콜백을 그대로 유지하므로 showDevToolView로 다시 표시할 수 있습니다. <br>
     * 창이 없으면 아무 작업도 하지 않으며 새 창을 만들지도 않습니다.
     */
    hideDevToolView(): void;
    /**
     * 카메라 트랙을 그리고 편집하는 패널을 설정 UI 위에 표시하거나 제거합니다. <br>
     * 패널의 트랙 그리기 도구에서 장면을 클릭하여 점을 추가합니다. <br>
     * 포인트 편집 도구에서 트랙 점·시선 지점·축 기즈모(gizmo)를 드래그하여 위치를 조정합니다. <br>
     * 선택한 트랙 점은 X·Y·Z 좌표를 입력하여 조정할 수도 있습니다. <br>
     * 두 도구에서 빈 장면을 드래그하면 화면이 이동하고 휠로 확대·축소할 수 있습니다. <br>
     * 점이나 기즈모를 잡은 동안 카메라를 고정하고 드래그가 끝나거나 취소되면 지도 조작을 복원합니다. <br>
     * 지정한 시선 지점은 카메라가 트랙을 따라 이동할 때 바라보는 기준이 됩니다. <br>
     * 미리보기를 닫거나 재생을 정지하면 편집 시점을 복원합니다. <br>
     * 이미 모드가 켜져 있으면 현재 패널을 사용하며 false로 종료하면 작성한 트랙과 지점 이벤트를 제거합니다.
     *
     * @param {boolean} [enabled=true] true이면 트랙 카메라 모드 시작, false이면 종료
     * @throws {TypeError} 기본값 적용 후 enabled가 boolean이 아닌 경우
     * @throws {Error} 시작 시 앱 초기화가 끝나지 않았거나 앱이 해제된 경우
     *
     * @example
     * app.setCameraTrackMode();
     * // 트랙 편집과 미리보기를 마친 뒤 종료합니다.
     * app.setCameraTrackMode(false);
     */
    setCameraTrackMode(enabled?: boolean): void;
    /**
     * 이 앱에서 트랙 편집 UI와 카메라를 사용하는지 반환합니다.
     *
     * @returns {boolean} 트랙 카메라 모드 활성 여부
     */
    isCameraTrackMode(): boolean;
    /**
     * 트랙 위치에 배치된 카메라를 반환합니다. <br>
     * 앱이 소유하고 트랙 카메라 모드 중에만 유지되며, 메인 카메라와 같은 투영 방식을 사용합니다. <br>
     * 편집 UI와 재생이 카메라 위치·회전을 갱신하므로 조회 용도로 사용하십시오.
     *
     * @returns {import('three').PerspectiveCamera | import('three').OrthographicCamera | null} 트랙 카메라. 트랙 카메라 모드가 꺼져 있으면 null
     */
    getCameraTrackCamera(): three.PerspectiveCamera | three.OrthographicCamera | null;
    /**
     * 카메라 트랙의 기본 순항 속도를 설정하고 속도 기준 재생으로 전환합니다. <br>
     * 경로를 표본화한 3차원 실제 거리(m)를 사용하며, 트랙을 수정하면 속도를 유지하고 총 재생 시간을 다시 계산합니다. <br>
     * 별도 속도가 설정된 구간은 해당 속도를 사용하며 총 재생 시간에는 가·감속과 정차가 포함됩니다. <br>
     * 재생 중 변경해도 현재 위치와 회차를 유지하며, 설정 변경 자체는 지점 이벤트를 발생시키지 않습니다.
     *
     * @param {number} speed 초당 이동 거리(m/s)이며 유한한 양수
     * @throws {TypeError} speed가 숫자가 아닌 경우
     * @throws {RangeError} speed가 유한한 양수가 아니거나 계산한 재생 시간이 수치 범위를 벗어난 경우
     * @throws {Error} 트랙 카메라 모드가 꺼져 있는 경우
     *
     * @example
     * app.setCameraTrackMode(true);
     * app.setCameraTrackSpeed(10); // 초당 10m로 이동합니다.
     */
    setCameraTrackSpeed(speed: number): void;
    /**
     * 속도 기준에서는 기본 순항 속도, 시간 기준에서는 정차를 포함한 전체 경로의 평균 속도를 반환합니다.
     *
     * @returns {number | null} m/s 단위 속도. 시간 기준의 빈 트랙은 0이며 트랙 카메라 모드가 꺼져 있으면 null
     */
    getCameraTrackSpeed(): number | null;
    /**
     * 카메라 트랙의 기본 이동 시간을 설정하고 시간 기준 재생으로 전환합니다. <br>
     * 구간 속도와 정차가 설정되면 기본 이동 시간으로 기본 속도를 계산하고 실제 재생 시간을 별도로 구합니다. <br>
     * 트랙을 수정하면 기본 이동 시간을 유지합니다. <br>
     * 재생 중 변경하면 현재 위치와 회차를 이어서 사용합니다.
     *
     * @param {number} seconds 기본 이동 시간(초)이며 유한한 양수
     * @throws {TypeError} seconds가 숫자가 아닌 경우
     * @throws {RangeError} seconds가 유한한 양수가 아니거나 계산한 재생 시간이 수치 범위를 벗어난 경우
     * @throws {Error} 트랙 카메라 모드가 꺼져 있는 경우
     */
    setCameraTrackDuration(seconds: number): void;
    /**
     * 구간별 이동과 감속·가속, 포인트 정차를 포함한 카메라 트랙의 전체 재생 시간을 반환합니다.
     *
     * @returns {number | null} 초 단위 재생 시간. 속도 기준의 빈 트랙은 0이며 트랙 카메라 모드가 꺼져 있으면 null
     */
    getCameraTrackDuration(): number | null;
    /**
     * 트랙 카메라에 위치와 로컬 회전 오프셋을 적용합니다. <br>
     * 위치 오프셋은 기본적으로 이동 전 촬영 카메라의 로컬 축을 따르며 positionSpace로 월드 기준을 지정할 수 있습니다. <br>
     * 이동한 위치에서 기본 시선을 계산한 뒤 카메라 로컬 XYZ 회전을 추가합니다. 설정한 기준과 축은 재생 중에도 즉시 적용합니다.
     *
     * @param {U3dAppCameraTrackOffsetOptions} options 위치 기준, 위치 오프셋과 로컬 회전 각도(도)
     * @throws {TypeError} 옵션 구조가 올바르지 않거나 지정한 축 값이 숫자가 아닌 경우
     * @throws {RangeError} 위치 기준이 local 또는 world가 아니거나 지정한 축 값이 유한하지 않은 경우
     * @throws {Error} 트랙 카메라 모드가 꺼져 있는 경우
     * @example
     * app.setCameraTrackMode(true);
     * app.setCameraTrackOffset({position: {x: 50}, positionSpace: 'local'});
     */
    setCameraTrackOffset(options: U3dAppCameraTrackOffsetOptions): void;
    /** @returns {U3dAppCameraTrackOffset | null} 위치·회전 오프셋의 복사본. 트랙 카메라 모드가 꺼져 있으면 null */
    getCameraTrackOffset(): U3dAppCameraTrackOffset | null;
    /**
     * 작성한 카메라 트랙·재생 설정·지점 이벤트를 JSON 저장용 객체로 내보냅니다. <br>
     * 좌표와 이벤트 데이터(data)를 깊이 복사하며 반환값은 JSON.stringify로 저장할 수 있습니다. <br>
     * 구간 속도나 정차는 버전 2, 시선 키프레임이나 카메라 오프셋은 버전 3 이상, 명시한 위치 기준은 버전 4로 내보냅니다. <br>
     * 시선 구간이 있거나 시선 전환 길이가 기본값(10%)에서 바뀌었으면 위치 기준을 포함한 버전 5로 내보냅니다. <br>
     * 트랙 점의 기본 반경과 기본값(100%)에서 바꾼 표시 비율을 함께 저장합니다. <br>
     * 이벤트 데이터는 JSON 호환 값으로 구성하며 데이터가 미지정이면 해당 속성을 생략합니다.
     *
     * @returns {U3dAppCameraTrack} 현재 트랙의 독립적인 저장 객체이며 기본 트랙은 버전 1
     * @throws {Error} 트랙 카메라 모드가 꺼져 있는 경우
     * @throws {TypeError} 이벤트 data를 JSON으로 손실 없이 저장할 수 없는 경우
     *
     * @example
     * const json = JSON.stringify(app.exportCameraTrack(), null, 2);
     * localStorage.setItem('camera-track', json);
     */
    exportCameraTrack(): U3dAppCameraTrack;
    /**
     * JSON 문자열 또는 저장 객체로 카메라 트랙을 교체하고 편집 시작 위치로 돌아갑니다. <br>
     * 버전 1~5의 자료·시선·오프셋·곡선·실제 거리·재생 시간을 검증한 뒤 적용하며 검증 실패 시 기존 트랙과 재생 상태를 유지합니다. <br>
     * 성공하면 트랙 카메라 모드를 켜고 재생·미리보기를 종료하며 진행률을 0으로 초기화합니다. <br>
     * 입력과 이벤트 데이터(data)를 깊이 복사하여 기존 트랙과 지점 등록을 교체합니다. <br>
     * on으로 등록한 수신 함수는 교체한 트랙의 지점을 재생으로 통과할 때 알림을 받을 수 있습니다. <br>
     * 파일에 시선 지점이나 구간이 있으면 복원합니다. 시선 설정을 모두 생략하면 카메라는 진행 방향을 바라봅니다. <br>
     * 시선 전환 길이는 버전 5의 선택 설정입니다. 전체 트랙 호 길이의 5~30%를 정수로 지정하며 생략하면 10%를 적용합니다. <br>
     * 저장한 기본 반경과 표시 비율을 복원합니다. 반경이 없으면 편집 카메라에서 가장 가까운 트랙 점의 화면 구도를 쓰며 표시 비율이 없으면 100%를 적용합니다.
     *
     * @param {U3dAppCameraTrack | string} track exportCameraTrack의 반환 객체 또는 이를 저장한 JSON 문자열
     * @throws {SyntaxError} JSON 문자열의 문법이 잘못된 경우
     * @throws {TypeError} 저장 객체의 구조·속성 타입 또는 이벤트 data가 올바르지 않은 경우
     * @throws {RangeError} 지원하지 않는 버전·좌표계, 잘못된 시선 진행률·구간·전환 길이, 수치 범위 초과 또는 중복 이벤트 id인 경우
     * @throws {Error} 트랙 카메라 모드를 시작할 앱의 초기화가 끝나지 않았거나 앱이 해제된 경우
     *
     * @example
     * const json = localStorage.getItem('camera-track');
     * if (json !== null) app.importCameraTrack(json);
     */
    importCameraTrack(track: U3dAppCameraTrack | string): void;
    /**
     * 카메라 트랙의 진행률에 지점 이벤트를 등록합니다. <br>
     * 재생 중 지점을 통과하면 on('camera-track-event', listener)로 등록한 함수에 U3dAppCameraTrackEventPayload를 전달합니다. <br>
     * 0은 시작점, 1은 끝점이며 반복 재생에서는 매 회차 다시 발생합니다. <br>
     * 슬라이더로 이동하면 그 위치부터 이후 재생의 지점 통과를 판정합니다. <br>
     * 트랙 카메라 모드 종료 또는 트랙 비우기는 지점 등록을 제거하며 off·unkey는 수신 함수를 해제합니다. <br>
     * 수신 함수는 동기 호출됩니다. <br>
     * 수신 함수가 예외를 던지면 재생을 일시정지하고 그 예외를 호출 경로에 전달합니다.
     *
     * @param {U3dAppCameraTrackEventOptions} options 지점 식별자·진행률·사용자 데이터
     * @returns {string} 등록한 지점의 식별자
     * @throws {TypeError} options가 객체가 아니거나 progress가 숫자가 아니거나 id가 비어 있는 문자열 또는 문자열 이외의 값인 경우
     * @throws {RangeError} progress가 유한한 0 이상 1 이하의 값이 아닌 경우
     * @throws {Error} 트랙 카메라 모드가 꺼져 있거나 같은 id가 이미 등록된 경우
     *
     * @example
     * app.setCameraTrackMode(true);
     * const eventId = app.addCameraTrackEvent({id: 'show-building', progress: 1 / 4});
     * const key = app.on('camera-track-event', (event) => {
     *     if (event.id === eventId) console.log('건물 표시 지점에 도착했습니다.', event.position);
     * });
     * // 지점 도착 알림이 더 이상 필요하지 않을 때 수신 함수를 해제합니다.
     * app.unkey('camera-track-event', key);
     */
    addCameraTrackEvent(options: U3dAppCameraTrackEventOptions): string;
    /**
     * 등록한 카메라 트랙 지점을 진행률 순으로 반환하며 같은 진행률에서는 등록 순서를 사용합니다. <br>
     * 배열과 각 지점 정보는 복사하며 객체인 이벤트 데이터(data)는 등록 시 전달한 객체를 참조합니다.
     *
     * @returns {Array<U3dAppCameraTrackEvent>} 트랙 지점 이벤트 목록. 트랙 카메라 모드가 꺼져 있으면 빈 배열
     */
    getCameraTrackEvents(): Array<U3dAppCameraTrackEvent>;
    /**
     * 식별자에 해당하는 카메라 트랙 지점을 제거합니다. <br>
     * on으로 등록한 수신 함수는 다른 지점의 통과 알림을 계속 받을 수 있습니다.
     *
     * @param {string} id addCameraTrackEvent가 반환한 지점 식별자
     * @returns {boolean} 지점을 제거했으면 true. 해당 지점이 없거나 트랙 카메라 모드가 꺼져 있으면 false
     * @throws {TypeError} id가 문자열이 아니거나 비어 있는 경우
     */
    removeCameraTrackEvent(id: string): boolean;
    /**
     * 활성 카메라 트랙에서 등록한 지점 이벤트를 모두 제거합니다. <br>
     * 작성한 트랙에 지점을 다시 등록하면 기존 on 수신 함수로 알림을 받을 수 있습니다.
     */
    clearCameraTrackEvents(): void;
    createApp(opt: any): U3dApp;
    isDisposed(): boolean;
    saveJson(): {
        name: string;
        containername: string;
        idoverview: undefined | string;
        camTargetType: boolean;
        homePosition: undefined | three.Vector3;
        homeRotateDown: number;
        homeRotateLeft: number;
        maxProcess: any;
        frameOptimize: boolean;
        autoClear: boolean;
        ratioTileSize: number;
        ratioModelTileSize: number;
        useSunFlare: boolean;
        useshadowmap: boolean;
        intensitylight: number;
        intensitysunlight: number;
        toneExposure: number;
        usesky: boolean;
        usefog: boolean;
        useCloud: boolean;
        backgroundcolor: three.ColorRepresentation;
        fov: number;
        cameraType: "perspective" | "orthographic";
        improveTexture: string;
        pixelResolution: Array<number>;
        pixelRatio: number;
        usePostProcess: boolean;
        postOption: undefined | PostProcessParam;
        datalevel: undefined | number;
        passlevel: undefined | number;
        minlevel: number;
        maxlevel: number;
        size: number;
        rectangle: undefined | UGeoRect;
        useimageopacity: any;
        imageopacity: any;
        usemodelopacity: any;
        modelopacity: any;
        methodheight: undefined | string;
        searchtype: string;
        modelimagedistance: number;
        modelimagedefaultlevel: number;
        viewportratio: number;
        near: number;
        far: number;
        minZoomLevel: number;
        maxZoomLevel: number;
        automove: boolean;
    };
    /**
     * canvas 화면을 캡쳐하여 스크린샷 이미지를 반환합니다. <br>
     * 기본적으로 WebGL 화면 위에 겹쳐진 DOM 레이어(U3dPOI의 라벨·마커, U3dOverlay 등)도 함께 합성됩니다. <br>
     * DOM 합성에 실패하면 WebGL 화면만 반환합니다. (리소스 제약은 captureDomLayer 참고)
     * @param {Partial<{dom: boolean}>} [opt={}] 캡처 옵션. dom: DOM 레이어 합성 여부, defaultValue(opt.dom, true)
     * @returns {Promise<string>} 스크린샷 이미지의 dataURL 문자열
     */
    capture(opt?: Partial<{
        dom: boolean;
    }>): Promise<string>;
    /**
     * canvas 화면을 캡쳐하여 스크린샷 이미지를 반환합니다. <br>
     * 기본적으로 WebGL 화면 위에 겹쳐진 DOM 레이어(U3dPOI의 라벨·마커, U3dOverlay 등)도 함께 합성됩니다. <br>
     * DOM 합성에 실패하면 WebGL 화면만 반환합니다. (리소스 제약은 captureDomLayer 참고)
     * @param {Partial<{dom: boolean}>} [opt={}] 캡처 옵션. dom: DOM 레이어 합성 여부, defaultValue(opt.dom, true)
     * @returns {Promise<Blob | null>} 스크린샷 Blob. 브라우저가 이미지를 만들지 못하면 null
     */
    captureToBlob(opt?: Partial<{
        dom: boolean;
    }>): Promise<Blob | null>;
    getSearchType(): string;
    /**
     * U3dApp의 작동이 중지된 상태인지 반환합니다.
     * @returns {boolean} 작동 중지 여부
     */
    getStopRender(): boolean;
    /**
     * U3dApp의 작동을 중지 하거나 재게합니다.
     * @param {boolean} stop 작동 중지 / 재게 여부
     */
    setStopRender(stop: boolean): void;
    /**
     * 모델 이미지 제한 거리를 반환합니다.
     * @returns {number} 설정된 모델 이미지 제한 거리
     */
    getModelImageDistance(): number;
    /**
     * 모델 이미지 제한 거리를 설정합니다.
     * @param {number} val 모델 이미지 제한 거리
     */
    setModelImageDistance(val: number): void;
    /**
     * 모델 업데이트 중심점을 카메라 앞 혹은 뒤로 이동시키는 _modelUpdateOffset 속성값을 리턴합니다.
     * @returns {number} 모델 업데이트 중심점 이동 값
     */
    getModelUpdateOffset(): number;
    /**
     * 모델 업데이트 중심점을 카메라 앞 혹은 뒤로 이동시키는 _modelUpdateOffset 속성값을 설정합니다.
     * @param {number} val 모델 업데이트 중심점 이동 값
     */
    setModelUpdateOffset(val: number): void;
    getModelImageDefaultLevel(): number;
    setModelImageDefaultLevel(val: any): void;
    getMethodHeight(): string;
    /**
     * 높이 처리 방식을 변경합니다.
     *
     * @param {string} val 높이 처리 방식(raw·base·1_0)
     *
                                                                           
     */
    setMethodHeight(val: string): void;
    _methodHeight: string;
    setBoundingTree(val: any): void;
    /**
     * 타일 Key 값으로 생성된 타일을 검색하여 반환합니다.
     * @param {string} key 타일 key
     * @param {string} type 타일의 타입(terrain, model)
     * @returns {undefined|import('@U3dQuadTile').U3dQuadTile} 타일
     */
    getTile(key: string, type?: string): undefined | U3dQuadTile;
    setMaxDistanceModel(val: any): void;
    getMaxDistanceModel(): any;
    setStopModel(val: any): void;
    getStopModel(): boolean;
    /**
     * 타일의 가로세로 비율을 설정하는 함수
     * @param {number} [val=0.7] 타일의 가로세로 비율, 값이 증가 할 수록 검색 되어 출력되는 양이 많아집니다. 그러나 속도가 느려질 수 있습니다.
     */
    setRatioTileSize(val?: number): void;
    /**
     * 모델 타일의 가로세로 비율을 설정하는 함수
     * @param {number} val=1.0 타일의 가로세로 비율, 값이 증가 할 수록 검색 되어 출력되는 양이 많아집니다. 그러나 속도가 느려질 수 있습니다.
     */
    setRatioModelTileSize(val: number): void;
    /**
     * 타일의 가로세로 비율을 반환하는 함수
     * @returns {number} 타일의 가로세로 비율
     */
    getRatioTileSize(): number;
    /**
     * 모델 타일의 가로세로 비율을 반환하는 함수
     * @returns {number} 모델 타일의 가로세로 비율
     */
    getRatioModelTileSize(): number;
    MetersToPixels(mx: any, my: any, zoom: any, px: any, py: any): boolean;
    setFrameOptimize(useFrameOptimize?: boolean): void;
    /**
     * 프레임 최적화 사용 여부를 반환합니다.
     *
     * @returns {boolean} 프레임 최적화 사용 여부
     */
    getFrameOptimize(): boolean;
    /**
     * 입력한 이름의 레이어에 투명도를 설정하는 함수
     * @param {string } name 레이어 이름
     * @param {number} val 설정할 투명도
     * @returns {boolean} 실행 결과
     */
    setOpacity(name: string, val: number): boolean;
    /**
     * 입력한 이름의 레이어에 투명도를 리턴하는 함수
     * @returns {number | null} 레이어의 투명도
     */
    getOpacity(name: any): number | null;
    getBox(): UBox3;
    createBox(): three.Box3;
    /**
     * 해당 레이어 범위로 지도 화면을 위치시키는 함수
     * @param {string} layername 레이어 이름
     * @param {boolean} [useFly=false] 이동 시 애니메이션 사용 유무
     * @param {number} [offsetZ=0] 이동 시 카메라 타겟과 카메라와의 거리
     * @param {number} [leftrotate=0] 이동 시 카메라 좌우 각도
     * @param {number} [downrotate=0] 이동 시 카메라 상하 각도
     * @returns {Promise<boolean | void>} 수행여부
     */
    fitLayerExtent(layername: string, useFly?: boolean, offsetZ?: number, leftrotate?: number, downrotate?: number): Promise<boolean | void>;
    drawLayerExtent(layername: any, color: any): DeferredPromise<void>;
    getEditHeightBoxList(): Map<string, any>;
    /**
     * 앱에서 공유하는 지표면 편집 문서를 반환합니다. 기본 분석보다 먼저 설정하려면 앱 생성 시 terrainEditor를 지정하십시오.
     * 편집 좌표는 EPSG:3857이며 높이·브러시 반경은 미터입니다.
     *
     * @param {U3dAppTerrainEditorOption} [options] 최초 생성 설정
     * @returns {import('@union3d/core/height/UTerrainEditor').UTerrainEditor} 편집·미리보기·이력·저장 진입점
     */
    getTerrainEditor(options?: U3dAppTerrainEditorOption): UTerrainEditor;
    /**
     * 화면 LOD와 독립적인 편집 기준 표면의 높이를 준비하여 조회합니다.
     *
     * @param {Array<UTerrainPoint>} points EPSG:3857 좌표 목록
     * @returns {Promise<UHeightSurfaceSamples>} 상태·물리 높이·선택 여부·버전
     */
    getTerrainHeightAtPoints(points: Array<UTerrainPoint>): Promise<UHeightSurfaceSamples>;
    /**
     * 앱에 공통 편집기가 연결되어 있는지 확인합니다.
     *
     * @param {boolean} [requireEdits=false] 실제 편집 기록을 받은 앱으로 한정할지 여부
     * @returns {boolean} 요청한 편집기 조건 충족 여부
     *
     * @ignore
     */
    _hasTerrainEditor(requireEdits?: boolean): boolean;
    /**
     * 최신 편집 표면을 준비한 뒤 원본과 편집 높이를 함께 기록합니다.
     *
     * @param {import('@union3d/3dLayer/U3dHeightLayer').U3dHeightLayer} layer 원본 고도 레이어
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 로딩 중인 타일
     * @param {function():boolean} [isCurrent] 로더 요청 소유권 확인
     * @param {function():void} [writeBase] 표면 준비 뒤 실행할 동기 원본 기록
     * @returns {Promise<void>} 최신 표면 반영 완료
     *
     * @ignore
     */
    _prepareTerrainTile(layer: U3dHeightLayer, tile: U3dQuadTile, isCurrent?: () => boolean, writeBase?: () => void): Promise<void>;
    /**
     * 보류된 편집 높이가 있으면 타일을 표시하기 전에 최신 높이를 준비합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 표시할 타일
     * @returns {boolean} 높이 갱신을 기다리지 않고 표시할 수 있는지 여부
     * @ignore
     */
    _isTerrainTilePresentationReady(tile: U3dQuadTile): boolean;
    /**
     * 높이 준비와 캐시 등록 사이에 바뀐 편집을 등록된 타일에 다시 반영합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 캐시에 등록한 타일
     * @returns {Promise<void>} 필요한 최신 편집 반영 완료
     *
     * @ignore
     */
    _onTerrainTileRegistered(tile: U3dQuadTile): Promise<void>;
    /**
     * 기존 재적용 요청을 새 편집 표면의 비동기 갱신으로 연결합니다.
     *
     * @param {UTerrainBounds} bounds 갱신할 월드 영역
     * @returns {Promise<void>} 배치 안에서는 요청 접수, 배치 밖에서는 표면 반영 완료
     *
     * @ignore
     */
    _refreshTerrainRegion(bounds: UTerrainBounds): Promise<void>;
    /**
     * 같은 앱의 높이 편집을 모아 마지막에 고도 타일을 재적용합니다. <br>
     * 중간 지형 값을 읽거나 레이어 설정을 바꾸는 작업은 배치 밖에서 실행하십시오. <br>
     * 새 편집 체계는 영향 타일을 합치며 기존 경로는 기본 고도 레이어 하나일 때 중복 타일을 생략합니다. <br>
     * 활성 범위에서 같은 앱의 수집 가능한 갱신 요청을 모두 모으므로 동시 편집은 호출자가 조정하십시오. <br>
     * 최종 재적용이 끝나면 살아 있는 앱에 갱신 신호를 반영합니다. <br>
     * 공통 편집 경로의 updateHeightLayers()는 action에서 접수 완료를 반환합니다. 수집된 갱신의 최종 반영은 이 배치의 Promise로 기다립니다. <br>
     * 새 편집기의 receipt.applied는 배치 종료 때 완료되므로 action 안에서 기다리지 마십시오.
     *
     * @param {function(): (void | Promise<void>)} action 순차 높이 편집 작업
     * @returns {Promise<void>} 작업과 최종 재적용의 완료
     */
    runHeightUpdateBatch(action: () => (void | Promise<void>)): Promise<void>;
    /**
     * 지정한 영역에 고도를 다시 적용하거나 활성 고도 갱신 배치에 요청을 추가합니다. <br>
     * 공통 편집을 시작하기 전에는 캐시된 원본 고도를 기존 레벨 범위에 다시 적용합니다. <br>
     * 공통 편집을 시작한 앱은 영역의 XY를 기준으로 편집 표면을 갱신합니다.
     *
     * @param {import('three').Box3 | null | undefined} [box] 고도를 다시 적용할 영역, null·undefined이면 갱신 생략
     * @param {number | null | undefined} [minlevel] 원본 재적용의 최소 타일 레벨. null·undefined이면 현재 화면의 pass 레벨 사용
     * @param {number | null | undefined} [maxlevel] 원본 재적용의 최대 타일 레벨. null·undefined이면 앱의 최대 레벨 사용
     * @returns {Promise<void> | undefined} 원본 재적용 경로는 undefined. 공통 편집 경로는 배치 안에서 접수, 배치 밖에서 반영 완료
     */
    updateHeightLayers(box?: three.Box3 | null | undefined, minlevel?: number | null | undefined, maxlevel?: number | null | undefined): Promise<void> | undefined;
    /**
     * 새 평탄 사각 편집을 기존 타일 결과에 추가하고, 준비되지 않은 타일은 원본에서 복원합니다. <br>
     * 복수 고도 레이어·명시적 배치·재정의된 높이 갱신은 기존 전체 재적용을 사용합니다.
     *
     * @param {import('@union3d/analy/CustomLand').CustomLand} customLand 최신 순서로 등록한 편집
     */
    _updateHeightLayersForAddition(customLand: CustomLand): void;
    defined(value: any): boolean;
    assert(condition: any, message: any): void;
    setHighlightByMesh(mesh: any, opt: any): void;
    removeHighlightByMesh(mesh: any, opt: any): void;
    getPropertiesKeys(): string[];
    addProperties(key: any, value: any): void;
    getProperties(key: any): any;
    setProperties(key: any, value: any): void;
    removeProperties(key: any): void;
    getPoiList(): any[];
    /**
     * 한 프레임당 최대 작업 프로세스를 설정하는 함수
     * @param {number} maxProcess 최대 프로세스 수
     */
    setMaxProcess(maxProcess?: number): void;
    /**
     * 한 프레임당 최대 작업 프로세스 수를 반환하는 함수
     * @returns {number} 최대 프로세스 수
     */
    getMaxProcess(): number;
    applyMaxProcess(maxProcess?: number): void;
    /**
     * @description U3dApp에 출력을 지시하는 함수
     * @param {import('three').Object3D} object 출력할 3D object
     */
    addObject(object: three.Object3D): void;
    /**
     * @description U3dApp에서 출력하고 있는 객체를 제거하는 함수
     * @param {import('three').Object3D} object 제거할 3D object
     */
    removeObject(object: three.Object3D): void;
    /**
     * POI의 id로 해당 POI를 반환하는 함수
     * @param {string} id POI의 id
     * @returns {import('@union3d/geometry/U3dPOI').U3dPOI | undefined} U3dPOI 객체
     */
    getPoiById(id: string): U3dPOI | undefined;
    /**
     * 지도에 POI를 생성하여 추가하는 함수
     * @param {U3dPOICO} opt POI 생성 옵션
     * @param {string} opt.name POI 이름
     * @param {WorldPosition} opt.position POI 생성 위치 (월드 좌표)
     * @param {ColorLike} opt.color POI 츌력 라벨 색상
     * @param {number} opt.size 텍스트 크기
     * @param {string} [opt.image] POI 출력 이미지 경로
     * @param {number} [opt.imageSize] POI 출력 이미지 크기
     * @param {string} [opt.label] POI 출력 라벨
     * @param {import('three').Vector3} [opt.heightOffset] 텍스트 높이 보정 값
     * @param {boolean} [opt.select=false] POI 츌력 박스 여부
     * @param {boolean} [opt.depthTest=false] POI 출력시, 다른 객체에 의해 가려지는지 깊이 계산 실행 여부
     * @returns {Promise<import('@U3dPOI').U3dPOI> | null} 실행 완료 여부
     */
    createPOI(opt: U3dPOICO): Promise<U3dPOI> | null;
    /**
     * POI를 지도에 추가하는 함수
     * @param {import('@union3d/geometry/U3dPOI').U3dPOI} poi U3dPOI 객체
     */
    addPOI(poi: U3dPOI): void;
    /**
     * POI를 지도에서 삭제하는 함수
     * @param {import('@union3d/geometry/U3dPOI').U3dPOI} poi U3dPOI 객체
     */
    removePOI(poi: U3dPOI): void;
    /**
     * 지도에 추가된 모든 POI를 삭제하는 함수
     *
     * @deprecated `removeAllPOI`를 사용하세요. 이 함수는 곧 제거됩니다.
     */
    removeAllPoi(): void;
    /**
     * 지도에 추가된 모든 POI를 삭제합니다.
     *
     */
    removeAllPOI(): void;
    /**
     * 등록된 모든 POI를 지도에서 출력제어하는 함수
     * @param {boolean} show 출력여부
     */
    showAllPOI(show?: boolean): void;
    /**
     * 등록된 POI를 지도에서 출력제어하는 함수
     * @param {boolean} show 출력여부
     * @param {import('@union3d/geometry/U3dPOI').U3dPOI} poi U3dPOI 객체
     */
    showPOI(show: boolean, poi: U3dPOI): void;
    selectPoi(e: any): any;
    removeAllObject(): void;
    getImageLayerByRenderOrder(order: any): U3dLayer;
    getInstanceBaseLayer(): U3dLayer;
    getInstanceBaseHeightLayer(): U3dLayer;
    /**
     * 기본 지도로 사용 중인 이미지 레이어의 이름을 반환합니다.
     *
     * @returns {string} 레이어 이름
     *
     * @example
     * const name = app.getNameBaseLayer();
     */
    getNameBaseLayer(): string;
    /**
     * 기본 지도로 사용할 이미지 레이어의 이름을 설정합니다.
     *
     * @param {string} name 레이어 이름
     *
     * @example
     * app.setNameBaseLayer('satellite');
     */
    setNameBaseLayer(name: string): void;
    getCanvas(): HTMLCanvasElement;
    /**
     * 지도 입력 도구의 그리기 커서를 적용하거나 해제합니다.
     *
     * @param {object} tool 입력 도구
     * @param {boolean} active 마우스 입력을 받고 있는지 여부
     * @param {'crosshair' | 'pencil'} [shape='crosshair'] 도구 기본 커서 모양
     * @ignore
     */
    _setDrawCursorActive(tool: object, active: boolean, shape?: "crosshair" | "pencil"): void;
    /**
     * 로딩 화면으로 사용할 HTML 요소를 등록합니다.
     *
     * @param {string} containerid 로딩 화면으로 사용할 HTML 요소의 ID
     *
     * @example
     * app.createloadingBar('load');
     * app.loadingBar();
     */
    createloadingBar(containerid: string): void;
    /**
     * 등록한 로딩 화면을 표시합니다.
     *
     * 사용하기 전에 `createloadingBar()`로 로딩 화면의 HTML ID를 등록해야 합니다.
     * 작업이 끝나면 `endloadingBar()`로 로딩 화면을 숨깁니다.
     *
     * @example
     * app.createloadingBar('load');
     * app.loadingBar();
     * // 작업 완료 후
     * app.endloadingBar();
     */
    loadingBar(): void;
    /**
     * 등록한 로딩 화면을 종료하고 화면에서 숨깁니다.
     *
     * @example
     * app.loadingBar();
     * // 작업 완료 후
     * app.endloadingBar();
     */
    endloadingBar(): void;
    /**
     * 디버그 화면을 제거합니다.
     *
     * @example
     * app.removeDebugCanvas();
     */
    removeDebugCanvas(): void;
    /**
     * 앱 설정을 확인할 수 있는 디버그 화면을 생성합니다.
     *
     * @example
     * app.createDebugCanvas();
     */
    createDebugCanvas(): void;
    setSizeBaseWindow(left: any, top: any, width: any, height: any): void;
    setSizeSwipeWindow(left: any, top: any, width: any, height: any): void;
    /**
     * 출력되고 있는 모델 레이어들의 전체 투명도 적용 여부를 리턴하는 함수
     * @returns {boolean} 모델 레이어들의 전체 투명도 적용 여부
     */
    getEnableOpacityModelLayers(): boolean;
    /**
     * 출력되고 있는 이미지 레이어들의 전체 투명도 적용 여부를 리턴하는 함수
     * @returns {boolean} 이미지 레이어들의 전체 투명도 적용 여부
     */
    getEnableOpacityImageLayers(): boolean;
    /**
     * 출력되고 있는 모델 레이어들의 설정된 투명도를 적용하는 함수
     * @param {boolean} enable 모델 레이어에 투명도 적용 여부
     */
    setEnableOpacityModelLayers(enable: boolean): boolean;
    /**
     * 출력되고 있는 이미지 레이어들의 설정된 투명도를 적용하는 함수
     * @param {boolean} enable 이미지 레이어에 투명도 적용 여부
     */
    setEnableOpacityImageLayers(enable: boolean): boolean;
    /**
     * 출력되고 있는 모델 레이어들의 전체 투명도 설정 값을 리턴하는 함수
     * @returns {number} 모델 레이어들의 전체 투명도 설정 값
     */
    getOpacityModelLayers(): number;
    /**
     * 출력되고 있는 이미지 레이어들의 전체 투명도 설정 값을 리턴하는 함수
     * @returns {number} 이미지 레이어들의 전체 투명도 설정 값
     */
    getOpacityImageLayers(): number;
    /**
     * 출력되고 있는 모델 레이어들의 투명도를 설정하는 함수
     * @param {number} value 모델 레이어에 적용될 투명도
     */
    setOpacityModelLayers(value: number): void;
    /**
     * 출력되고 있는 이미지 레이어들의 투명도를 설정하는 함수
     * @param {number} value 이미지 레이어에 적용될 투명도
     */
    setOpacityImageLayers(value: number): void;
    /**
     * 전역 클립핑 활성화 함수
     * @param {boolean} enable 활성화 여부
     * @returns {boolean} 실행 성공 여부
     */
    setEnableClipping(enable: boolean): boolean;
    setClippingAxisX(value: any): void;
    setClippingAxisY(value: any): void;
    setClippingAxisZ(value: any): void;
    setClippingAxisHeight(value: any): void;
    /**
     * 전역 클립핑 X축 적용 함수
     * @param {number} value -1 ~ 1 사이의 실수 입력, 카메라의 X축(양수 일때 왼쪽에서 오른쪽, 음수일때 오른쪽에서 왼쪽)으로 입력 값을 비율값으로 환산 후 클립핑 적용
     */
    setClippingAxisXByRatio(value: number): void;
    /**
     * 전역 클립핑 Y축 적용 함수
     * @param {number} value -1 ~ 1 사이의 실수 입력, 카메라의 Y축(양수 음수 상관없이 카메라가 바라보는 방향)으로 입력 값을 비율값으로 환산 후 클립핑 적용
     */
    setClippingAxisYByRatio(value: number): void;
    /**
     * 전역 클립핑 Z축 적용 함수
     * @param {number} value -1 ~ 1 사이의 실수 입력, 해발 고도 0m를 기준으로 (양수 일시 0m 위 방향, 음수 일시 0m 아래 방향)입력 값을 비율값으로 환산 후 클립핑 적용
     */
    setClippingAxisHeightByRatio(value: number): void;
    /**
     * 전역 클립핑 초기화 함수
     */
    clearClippingAxis(): void;
    setClippingAxisZByRatio(value: any): void;
    /**
     * app 초기화(Initialized) 여부를 반환하는 함수
     * @returns {boolean} app 초기화 여부
     */
    isInitialized(): boolean;
    /**
     * 지도의 모드를 지정하는 함수 <br>
     * 모드를 바꾸면 화면에 떠 있던 팝업은 모두 닫힙니다.
     * @param {number} mode 지정할 지도 모드 [1 : Pan] (`UDEF.APP_MODE` 참고)
     */
    setMode(mode: number): void;
    /**
     * 현재 지도의 모드를 반환하는 함수
     * @returns {number} 지도 모드 [1 : Pan]
     */
    getMode(): number;
    isSimulationMode(): boolean;
    /**
     * 현재 설정된 fov(화각, Field of View) 반환 함수
     * @returns {number} fov(화각, Field of View) 수치
     */
    getFov(): number;
    /**
     * Fov(Field of View, 화각) 설정 함수
     * @param {number} fov fov 값
     * @returns {boolean} 실행 결과
     */
    setFov(fov: number): boolean;
    /**
     * 지도화면 fov(화각, Field of View) 설정 함수
     * @param {number} fov 수치
     * @returns {boolean} 설정 성공 여부. 카메라가 없으면 `false`
     */
    setCameraFov(fov: number): boolean;
    /**
     * 현재 설정된 fov(화각, Field of View) 반환 함수
     * @returns {number} fov(화각, Field of View) 수치
     */
    getCameraFov(): number;
    /**
     * 지도이동 모드(Pan 모드)로 전환하는 함수
     * @param {number} [type=1] app 컨트롤 모드 [1 : PAN 모드]
     */
    setPanMode(type?: number): void;
    /**
     * 지하모드 시 지하 공간에 격자를 가시화하는 함수
     * @param {boolean} show 지하격자 가시화 여부 [ true : 활성 / false : 비활성 ]
     */
    showUnderGroundGrid(show: boolean): void;
    /**
     * 지하모드를 활성화 여부 반환 함수
     * @returns {boolean} 지하모드 활성 여부 [ true : 활성 / false : 비활성 ]
     */
    isUnderGroundMode(set: any): boolean;
    /**
     * 지하모드를 활성하는 함수
     * @param {boolean} set 지하모드 활성 여부 [ true : 활성 / false : 비활성 ]
     */
    setUnderGroundMode(set: boolean): void;
    /**
     * 보행모드로 전환하는 함수
     * @ignore
     */
    setWalkMode(position: any, target: any, minHeight: any): any;
    /**
     * 비행모드로 전환하는 함수
     * @ignore
     */
    setFlyMode(): void;
    /**
     * 경사도 측정 모드로 전환하는 함수
     */
    setSlopeMode(): void;
    /**
     * app의 컨트롤 모드를 활성하는 함수
     * @param {string} mode app의 컨트롤 모드 값 `map` `walk` `fly`
     */
    activeMode(mode: string): void;
    /**
     * 지정된 위치로 부드럽게 이동하며 타겟을 바라보는 함수 (Tween 애니메이션 사용)
     * 카메라의 3차원 이동 거리가 월드 좌표 기준 1m 이하이면 첫 트윈 갱신에서 이동을 마칩니다.
     *
     * 2D 지도 모드에서는 시선이 TopView에 고정되므로, target을 화면 중심으로 유지하고
     * 카메라를 그 바로 위 `position.z` 높이에 배치합니다. 이때 `position`의 x, y는 사용되지 않습니다.
     *
     * @param {WorldPosition} position 이동할 3D 월드 좌표
     * @param {WorldPosition} [target] 바라볼 3D 월드 좌표 (생략 시 현재 타겟 유지)
     * @param {number} [duration] 이동에 걸리는 시간 (밀리초)
     * @returns {Promise<void>} 이동 완료 시점의 Promise
     */
    flyToPosition(position: WorldPosition, target?: WorldPosition, duration?: number): Promise<void>;
    /**
     * 입력받은 지리좌표(GeoPosition)로 카메라를 이동시키는 함수
     * @param {GeoPosition} position 이동할 위경도 좌표
     * @param {number} [duration=3000] 애니메이션 시간 (밀리초)
     * @returns {Promise<boolean>} 이동 완료 시점의 Promise
     */
    flyTo(position: GeoPosition, duration?: number): Promise<boolean>;
    /**
     * @deprecated  flyToVector3_ API 가 flyToPosition로 변경 되었습니다. API 호출을 flyToPosition로 변경하여 주십시오.
     *
     * @param {WorldPosition} position 이동 할 3D 월드 좌표
     * @param {WorldPosition} [target] 바라볼 3D 월드 좌표 (생략 시 현재 타겟 유지)
     * @param {number} [duration] 이동에 걸리는 시간 (밀리초)
     * @returns {Promise<boolean>} 이동 완료 시전의 Promise
     */
    flyToVector3_(position: WorldPosition, target?: WorldPosition, duration?: number): Promise<boolean>;
    /**
     * 입력받은 클릭 이벤트로 카메라를 이동시키는 함수
     * @param {import('@U3dMouseEvent').U3dMouseEvent} event 마우스 이벤트 객체
     * @param {number} [offset = 1] 추가 이동 오프셋
     * @returns {Promise<boolean>} 이동 완료 시점의 Promise
     */
    flyToClick(event: U3dMouseEvent, offset?: number): Promise<boolean>;
    /**
     * 카메라가 향해있는 타겟으로 이동하는 함수
     *
     * @param {number} [offset=1] 타겟에서 카메라 쪽으로 떨어질 거리
     * @param {number} [duration=3000] 애니메이션 시간 밀리세컨드 단위
     * @returns {Promise<boolean>} 이동 완료 시점의 Promise
     */
    flyToTarget(offset?: number, duration?: number): Promise<boolean>;
    /**
     * 현재 카메라 타겟의 포지션을 리턴하는 함수
     * @returns {GeoPosition} 위경도 좌표 x,y,z
     */
    getLandTargetPosition(): GeoPosition;
    initOpenLayers(): void;
    /**
     * 기본위치(홈) 정보를 반환하는 함수(경도, 위도, 고도, 방위각, 고도각)
     * @returns {object} {x: {number}, y: {number}, height: {number}, rotateLeft: {number}, rotatedown: {number}}
     */
    getHomePosition(): object;
    /**
     * 기본 위치(홈)를 설정하는 함수
     * @param {number} geox 위경도 x값
     * @param {number} geoy 위경도 y값
     * @param {number} height 고도값
     * @param {number} [rotateleft] 방위각
     * @param {number} [rotatedown] 고도각
     */
    setHomePosition(geox: number, geoy: number, height: number, rotateleft?: number, rotatedown?: number): void;
    _homePosition: three.Vector3;
    /**
     * 설정된 homePosition 의 위치로 이동하는 함수
     * @param {number} duration 카메라가 해당 위치로 이동하는데 소요 시간
     * @returns {Promise<boolean>} 이동 완료 Promise 반환
     */
    updateHomePosition(duration?: number): Promise<boolean>;
    /**
     * OpenLayers 기반 이미지 타일 레이어를 생성하여 앱에 추가합니다.
     * 같은 이름의 레이어가 이미 등록되어 있으면 새로 생성하지 않고 null을 반환합니다.
     *
     * @param {U3dOpenLayerCO} opt U3dOpenLayer 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dOpenLayer').U3dOpenLayer | null} 생성한 레이어 또는 이름 중복 시 null
     */
    createOpenLayer(opt: U3dOpenLayerCO): U3dOpenLayer | null;
    /**
     * OGC WMTS 이미지 레이어를 생성하여 앱에 추가합니다.
     * 같은 이름의 레이어가 이미 등록되어 있으면 새로 생성하지 않고 null을 반환합니다.
     *
     * @param {U3dImageWMTSLayerCO} opt U3dImageWMTSLayer 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dImageWMTSLayer').U3dImageWMTSLayer | null} 생성한 레이어 또는 이름 중복 시 null
     */
    createWMTSImageLayer(opt: U3dImageWMTSLayerCO): U3dImageWMTSLayer | null;
    /**
     * 데칼 영역 및 데칼 표현 레이어를 생성합니다.
     * 같은 이름의 레이어가 이미 등록되어 있으면 오류를 안내하고 null을 반환합니다.
     *
     * @param {U3dPatternXYZLayerCO} opt U3dPatternXYZLayer 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dPatternXYZLayer').U3dPatternXYZLayer | null} 생성한 레이어 또는 이름 중복 시 null
     */
    createPatternLayer(opt: U3dPatternXYZLayerCO): U3dPatternXYZLayer | null;
    /**
     * Emap 기본 지도 레이어를 생성하여 앱에 추가합니다.
     * 같은 이름의 레이어가 이미 등록되어 있으면 새로 생성하지 않고 null을 반환합니다.
     *
     * @param {import('@U3dApp').U3dEmapLayerCO} opt Emap 기본 지도 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dOpenLayer').U3dOpenLayer | null} 생성한 레이어 또는 이름 중복 시 null
     */
    createEmapBaseLayer(opt: U3dEmapLayerCO): U3dOpenLayer | null;
    /**
     * Emap 위성 지도 레이어를 생성하여 앱에 추가합니다.
     * 같은 이름의 레이어가 이미 등록되어 있으면 새로 생성하지 않고 null을 반환합니다.
     *
     * @param {import('@U3dApp').U3dEmapSatLayerCO} opt Emap 위성 지도 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dOpenLayer').U3dOpenLayer | null} 생성한 레이어 또는 이름 중복 시 null
     */
    createEmapSatLayer(opt: U3dEmapSatLayerCO): U3dOpenLayer | null;
    /**
     * Emap 공통 WMTS 템플릿 레이어를 생성하여 앱에 추가합니다.
     * 같은 이름의 레이어가 이미 등록되어 있으면 새로 생성하지 않고 null을 반환합니다.
     *
     * @param {import('@U3dApp').U3dEmapLayerCO} opt Emap 공통 WMTS 템플릿 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dOpenLayer').U3dOpenLayer | null} 생성한 레이어 또는 이름 중복 시 null
     */
    createEmapTemplateLayer(opt: U3dEmapLayerCO): U3dOpenLayer | null;
    /**
     * TMS 이미지 레이어를 생성하는 함수입니다.
     * `minlevel`과 `maxlevel`은 TMS 원본 타일의 줌 범위입니다. `mercator` 프로필에서는 줌 번호 체계가
     * 엔진 쿼드타일 레벨과 같으므로 계산된 값을 레이어의 `minLevel`, `maxLevel`에도 그대로 적용합니다.
     * raster 프로필에서는 `maxlevel`을 배타 상한으로 사용해 `0..maxlevel-1` 해상도를 만들고, 원본의
     * `minlevel` 해상도를 월드 좌표(EPSG:3857) 엔진 레벨로 환산해 안전한 `minLevel` 하한을 자동 적용합니다.
     * 비-Mercator에서 camelCase `minLevel`은 자동 하한보다 더 높은 범위를 요청할 때만 반영합니다.
     * 비-Mercator의 `maxLevel`은 엔진의 포함형 상한이며 앱의 최대 레벨과 지원 상한 32를 넘지 않습니다.
     * 이때 요청한 `maxLevel`이 자동 하한보다 낮으면 안전한 최초 레벨까지 올립니다.
     * 비-Mercator를 안전하게 환산할 레벨이 앱 상한 안에 없으면 타일을 요청하지 않습니다.
     * Mercator는 월드 좌표(EPSG:3857)와 동등한 좌표계만 허용하고 실제 타일 너비를 OpenLayers 격자에 반영합니다.
     * `metadata.tileFormat.reverseY`는 boolean 또는 `"true"`·`"false"` 문자열을 허용하며 생략하면 false입니다.
     * 좌표계·프로필·경계·타일 크기·격자 입력을 검증할 수 없으면 오류를 출력하고 레이어를 생성하지 않습니다.
     *
     * @param {import('@U3dApp').U3dTMSImageLayerCO} opt TMS 이미지 레이어 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dOpenLayer').U3dOpenLayer | null} 생성한 레이어 또는 생성하지 못한 경우 null
     */
    createTMSImageLayer(opt: U3dTMSImageLayerCO): U3dOpenLayer | null;
    /**
     * 입력받은 값으로 TMS 이미지 레이어를 생성합니다.
     *
     * @param {string} name 레이어 이름
     *
     * @param {string} baseurl 레이어 데이터 주소
     * @param {string} srs 데이터 소스 좌표계
     * @param {object} boundingBox 타일 경계 박스
     * @param {'raster' | 'mercator'} profile 타일 프로필
     * @param {string} ext 데이터 포맷 확장자
     * @param {number} minlevel 최소 줌 레벨
     * @param {number} maxlevel 최대 줌 레벨
     * @param {number | undefined} tileWidth 타일 너비. 기본값 256
     * @param {number} maxresolution 최고 해상도
     * @param {string | undefined} proj 좌표계 투사 보정값
     * @param {string} proxyurl 프록시 주소
     * @param {boolean} useproxy 프록시 사용 여부
     * @param {boolean | undefined} reverseY Y 반전 여부. 기본값 false
     * @param {string | undefined} majorFolder 폴더 구조 방식 (ColumFirst:z/x/y ,RowFirst:z/y/x). 기본값 'ColumFirst'
     * @param {{ x: number, y: number } | undefined} origin 원점 좌표
     * @returns {import('@union3d/3dLayer/U3dOpenLayer').U3dOpenLayer | null} 생성한 레이어 또는 생성하지 못한 경우 null
     */
    createTMSImageLayerAsXML(name: string, baseurl: string, srs: string, boundingBox: object, profile: "raster" | "mercator", ext: string, minlevel: number, maxlevel: number, tileWidth: number | undefined, maxresolution: number, proj: string | undefined, proxyurl: string, useproxy: boolean, reverseY: boolean | undefined, majorFolder: string | undefined, origin: {
        x: number;
        y: number;
    } | undefined): U3dOpenLayer | null;
    /**
     * TMS 템플릿 레이어를 생성하는 함수
     * @param {string} baseurl 타일 서비스 주소
     * @param {string} srs 좌표계
     * @param {'raster' | 'mercator'} profile 타일 프로필
     * @param {Array<number>} extent 범위
     * @param {number} tileSize 타일 크기
     * @param {Array<number>} matrixIds 매트릭스 ID 배열
     * @param {Array<number>} resolutions 해상도 배열
     * @param {string} ext 파일 확장자
     * @param {string | undefined} proj proj4 정의 문자열
     * @param {number} minZoom 최소 줌 레벨
     * @param {string} proxyurl 프록시 주소
     * @param {boolean} useproxy 프록시 사용 여부
     * @param {boolean} reverseY Y축 반전 여부
     * @param {string | undefined} majorFolder 폴더 구조 방식
     * @param {{ x: number, y: number } | undefined} origin 원점 좌표
     * @param {object} [sharedSource] U3dOpenLayer가 등록 레이어 단위로 재사용하는 기존 OL source
     * @returns {object} 생성된 타일 레이어 {ol.layer.Tile}
     */
    createTemplateTMSImageLayer(baseurl: string, srs: string, profile: "raster" | "mercator", extent: Array<number>, tileSize: number, matrixIds: Array<number>, resolutions: Array<number>, ext: string, proj: string | undefined, minZoom: number, proxyurl: string, useproxy: boolean, reverseY: boolean, majorFolder: string | undefined, origin: {
        x: number;
        y: number;
    } | undefined, sharedSource?: object): object;
    /**
     * 현재 U3dApp에 등록된 지형(Terrain) 레이어를 반환하는 함수
     * @returns {import('@union3d/3dLayer/U3dTerrainLayer').U3dTerrainLayer | undefined} 지형 레이어
     */
    getTerrainLayer(): U3dTerrainLayer | undefined;
    /**
     * 앱 초기화에 사용할 지형 레이어를 생성·등록하고 보관합니다.
     * 지형 레이어 또는 같은 이름의 레이어가 이미 있으면 null을 반환합니다.
     *
     * @param {U3dModelLayerCO} [opt={}] 지형 레이어 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dTerrainLayer').U3dTerrainLayer | null} 생성한 지형 레이어 또는 생성하지 못한 경우 null
     *
     * @ignore
     */
    _createTerrainLayer(opt?: U3dModelLayerCO): U3dTerrainLayer | null;
    /**
     * 현재 U3dApp에 등록된 측정(Measure) 레이어를 반환하는 함수
     *
     * @returns {import('@union3d/3dLayer/U3dShaderMeasureLayer').U3dShaderMeasureLayer | null | undefined} 측정 레이어. 생성 실패 시 null이며 초기화 전이나 해제 후에는 undefined입니다.
     */
    getMeasureLayer(): U3dShaderMeasureLayer | null | undefined;
    /**
     * 앱 초기화에 사용할 측정 레이어를 생성하여 등록합니다.
     * 반환한 레이어의 _measureLayer 저장과 데이터 갱신은 호출자가 수행합니다.
     * 같은 이름의 레이어가 이미 있으면 null을 반환합니다.
     *
     * @param {object} opt 측정 레이어 생성 옵션. null·undefined이면 빈 옵션을 사용합니다.
     * @returns {import('@union3d/3dLayer/U3dShaderMeasureLayer').U3dShaderMeasureLayer | null} 생성한 측정 레이어 또는 생성하지 못한 경우 null
     *
     * @ignore
     */
    _createMeasureLayer(opt: object): U3dShaderMeasureLayer | null;
    /**
     * 입력 받은 위경도 좌표를 3D 월드 좌표로 변환하는 함수
     * @param {number} geoX 위경도 X좌표
     * @param {number} geoY 위경도 Y좌표
     * @param {number} height 높이
     * @returns {WorldPosition} 3D 월드 좌표
     */
    getGeographicToWorld(geoX: number, geoY: number, height: number): WorldPosition;
    /**
     * 오버뷰 지도의 회전값을 설정합니다.
     *
     * @param {number} rad 회전값(라디안)
     * @returns {boolean} 설정 성공 여부
     *
     * @example
     * app.setRotationOverviewMap(rad);
     */
    setRotationOverviewMap(rad: number): boolean;
    /**
     * 오버뷰 지도의 중심 위치를 설정합니다.
     *
     * @param {number} geox 경도
     * @param {number} geoy 위도
     * @returns {boolean} 설정 성공 여부
     *
     * @example
     * app.setGeoCenterToOverviewMap(127, 37);
     */
    setGeoCenterToOverviewMap(geox: number, geoy: number): boolean;
    /**
     * 지도 화면의 방위각(정북 기준 회전값)을 반환합니다.
     *
     * @param {boolean} [bAngle=false] `true`면 도(degree) 단위로, 생략하거나 `false`면 라디안으로 반환합니다
     * @returns {number | undefined} 방위각. 지도 컨트롤이 방위각을 지원하지 않으면 `undefined`
     *
     * @example
     * const degree = app.getRotation(true);
     */
    getRotation(bAngle?: boolean): number | undefined;
    /**
     * 지도 화면의 극각(카메라가 수직에서 기울어진 회전값)을 반환합니다.
     *
     * @param {boolean} [bAngle=false] `true`면 도(degree) 단위로, 생략하거나 `false`면 라디안으로 반환합니다
     * @returns {number} 극각
     *
     * @example
     * const degree = app.getRotationPolar(true);
     */
    getRotationPolar(bAngle?: boolean): number;
    /**
     * 지도를 한 단계 확대합니다.<br>
     * 카메라와 화면 중심 사이의 거리를 절반으로 줄여 줌 레벨 1칸에 해당하는 만큼 다가갑니다.<br>
     * 목표 레벨을 지정하는 것이 아니라 현재 거리를 기준으로 움직이므로, 지형 충돌 보정으로 요청만큼 다가가지 못해도 다음 호출이 이어서 동작합니다.<br>
     * 현재 레벨이 이미 최대 줌 레벨 이상이면 아무것도 하지 않습니다.<br>
     * 지도 컨트롤이 아직 만들어지지 않았어도 아무것도 하지 않습니다.<br>
     * getZoom()이 돌려주는 레벨은 이 호출이 아니라 다음 화면 갱신에서 실측값으로 바뀝니다.
     */
    zoomIn(): void;
    /**
     * 지도를 한 단계 축소합니다.<br>
     * 카메라와 화면 중심 사이의 거리를 두 배로 늘려 줌 레벨 1칸에 해당하는 만큼 멀어집니다.<br>
     * 원근에서는 최소 줌 레벨, 직교에서는 현재 영역의 최대 거리까지 축소하며, 그 밖의 동작 방식은 zoomIn()과 같습니다.
     *
     * @see {@link U3dApp#zoomIn}
     */
    zoomOut(): void;
    /**
     * 거리에 따른 화면 해상도(Resolution)를 설정하는 함수
     * @param {number} distance 거리
     */
    setResolution(distance: number): void;
    /**
     * 화면 해상도(Resolution)를 반환하는 함수, 카메라와 컨트롤러 타겟의 거리를 의미, onChange 이벤트에서 자동으로 갱신하여 준다.
     * @returns {number} 설정된 화면 해상도 (ex : 350)
     */
    getResolution(): number;
    getResolutionFromZoom(zoom: any): number;
    getZoomFromResolution(resolution: any): number;
    /**
     * 현재 지도의 줌 레벨을 반환합니다.
     *
     * @returns {number} 줌 레벨
     */
    getZoom(): number;
    /**
     * 지도를 지정한 줌 레벨로 곧바로 옮깁니다.<br>
     * 레벨을 카메라와 화면 중심 사이의 거리로 환산한 뒤 현재 바라보는 방향을 유지한 채 그 거리에 카메라를 놓습니다.<br>
     * 레벨이 1 커질 때마다 거리가 절반이 되므로 값이 클수록 확대됩니다.<br>
     * zoomIn()이나 zoomOut()과 달리 최소·최대 줌 레벨을 확인하지 않으므로, 범위를 벗어난 값을 넘기면 그대로 적용을 시도합니다.<br>
     * 배치 뒤 화면을 갱신하면서 지형 충돌 보정이 카메라를 밀어 올릴 수 있어 실제 도달 레벨이 요청값과 달라질 수 있습니다.<br>
     * getZoom()이 돌려주는 레벨은 이 호출이 아니라 다음 화면 갱신에서 실측값으로 바뀝니다.
     *
     * @param {number} zoom 적용할 줌 레벨이며 정수가 아닌 값도 그대로 거리로 환산
     */
    setZoom(zoom: number): void;
    /**
     * 위경도 좌표(EPSG:4326)값을 받아 google 좌표(EPSG:3857)로 변환하는 함수
     * @param {number} geoX 위경도 좌표 X
     * @param {number} geoY 위경도 좌표 Y
     * @param {number} height 해발 고도
     * @returns {GooglePosition} google 좌표
     */
    getGeographicToGoogle(geoX: number, geoY: number, height?: number): GooglePosition;
    /**
     * google 좌표(EPSG:3857)값을 받아 위경도 좌표(EPSG:4326)로 변환하는 함수
     * @param {number} googlex google 좌표 X
     * @param {number} googley google 좌표 Y
     * @param {number} googlez google 좌표 Z
     * @returns {GeoPosition} 위경도 좌표
     */
    getGoogleToGeographic(googlex: number, googley: number, googlez?: number): GeoPosition;
    /**
     * 3D 공간 바닥면 사각형(Rectangle)을 반환하는 함수. `위경도 좌표`를 가지고 있다.
     * @returns {import('@UGeoRect').UGeoRect} 3D 공간 바닥면 사각형(Rectangle)
     */
    getRectangle(): UGeoRect;
    /**
     * 옵션 객체로 고도 레이어를 생성하여 앱에 추가합니다.
     * 장면이나 옵션이 없거나 같은 이름의 레이어가 이미 있으면 null을 반환합니다.
     *
     * @param {U3dHeightXYZLayerCO} opt 이름을 포함한 고도 레이어 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dHeightXYZLayer').U3dHeightXYZLayer | null} 생성한 고도 레이어 또는 생성하지 못한 경우 null
     */
    createHeightXYZLayer(opt: U3dHeightXYZLayerCO): U3dHeightXYZLayer | null;
    /**
     * 타일 레벨에 따른 화면 해상도(Resolution)을 반환하는 함수
     * @param {number} level 타일 레벨
     * @returns {number} 화면 해상도(Resolution)
     */
    googleResolution(level: number): number;
    /**
     * 타일을 순회하면서 callback 함수를 호출하는 함수
     * @param {function} callback 콜백 함수
     */
    traverseTiles(callback: Function): void;
    setWireFrameRendering(value: any): boolean;
    getWireFrameRendering(): boolean;
    /**
     * 레이어의 프로세스 업데이트 여부를 확인하는 함수
     * @param {String} [name] 레이어 이름 (undefined 일 경우 전체 레이어에 해당하는 값 반환)
     * @returns {boolean} 프로세스 업데이트 여부 [true : 업데이트 중, false : 업데이트 완료]
     */
    isUpdateProcess(name?: string): boolean;
    /**
     * 레이어의 프로세스 동작 여부를 반환하는 함수
     * @param {String} [name] 레이어 이름 (undefined 일 경우 전체 레이어에 해당하는 값 반환)
     * @returns {boolean} 프로세스 동작 여부 [true : 동작 중, false : 동작 안함]
     */
    getWorking(name?: string): boolean;
    /**
     * 앱과 표시 레이어의 현재 작업 완료를 감시합니다.
     * LOAD 알림에서 교체된 레이어의 완료 감시는 새 검색까지 보류합니다.
     *
     * @param {unknown} [name] 기존 호출과의 호환용 인수이며 감시 범위에는 사용하지 않습니다.
     * @param {boolean} [modelOnly=false] 내부 모델 검색에서 모델 종류의 완료만 감시할지 여부
     * @returns {void}
     */
    createWorkingEndEvent(name?: unknown, modelOnly?: boolean): void;
    /**
     * 동작 중인 프로세스 수를 반환하는 함수
     * @returns {number} 동작 중인 프로세스 수
     */
    getWorkingCount(): number;
    getWorkingLevel2(): number;
    getWorkingLevel3(): number;
    getWorkingImage(): number;
    getWorkingHeight(name: any): number;
    getWorkingModel(): number;
    getWorkingInDistance(opt: any): number;
    /**
     * 현재 작업이 끝나면 앱을 this로 완료 콜백을 호출합니다.
     * 트리 변경이나 앱 해제 시 이전 대기는 취소합니다.
     *
     * @param {Function} [callback] 작업 완료 콜백
     * @param {unknown} [param] 완료 콜백에 전달할 값
     */
    listenEndWork(callback?: Function, param?: unknown): void;
    /**
     * 3D 모델 레이어를 정적으로 로딩시켜, 한 번 가시화된 모델을 사라지지 않게 설정하는 함수
     * @param {boolean} tileloadall 정적로딩 활성 여부
     * @param {number} [maxDistance] 모델을 사라지지 않게 유지할 최대 거리
     * @returns {Promise<boolean>} 설정 적용이 끝난 시점의 Promise. 트리 변경·앱 해제 시 AbortError로 거절합니다.
     *
     * @example
     * app.keepModelByDistance(true).then(() => console.log('적용 완료'));
     * */
    keepModelByDistance(tileloadall: boolean, maxDistance?: number): Promise<boolean>;
    /**
     * 3D 모델 레이어를 정적으로 로딩시켜, 한 번 가시화된 모델을 사라지지 않게 설정하는 함수
     * @param {object} opt 정적로딩 parameter
     * @param {boolean} opt.tileloadall 정적로딩 활성 여부
     * @param {boolean} [opt.ratiotilesize] 타일 가로세로 비율
     * @param {boolean} [opt.stopmodel] 정적 모델 여부
     * @param {Function} [callback] 콜백함수
     * @param {object} [param] 콜백함수의 parameter
     */
    applyAppFromParameter(opt: {
        tileloadall: boolean;
        ratiotilesize?: boolean;
        stopmodel?: boolean;
    }, callback?: Function, param?: object): void;
    /**
     * dispose된 타일 위의 모델을 전체 제거하는 함수
     */
    disposeTileModelAll(): void;
    redraw(layername: any): void;
    forceOuterDeleteModel(layername: any, limit?: any): void;
    /**
     * 현재 영역과 표시를 유지하며 지형·모델 트리를 모두 재시작합니다.
     *
     * @returns {void}
     * @throws {Error} 트리 해제 또는 생성에 실패한 경우
     */
    restartQuadTree(): void;
    /**
     * 모델 타일과 진행 작업을 유지하며 지형·영상 트리만 재시작합니다.
     *
     * @returns {void}
     * @throws {Error} 트리 해제 또는 생성에 실패한 경우
     */
    restartTerrainQuadTree(): void;
    /**
     * 지형 타일과 고도 캐시를 유지하며 모델 트리만 재시작합니다.
     *
     * @returns {void}
     * @throws {Error} 트리 해제 또는 생성에 실패한 경우
     */
    restartModelQuadTree(): void;
    /**
     * 두 종류의 타일과 소유 작업을 해제합니다.
     *
     * @returns {void}
     * @throws {Error} 자원 정리에 실패한 경우
     */
    disposeQuadTree(): void;
    /**
     * 모델을 유지하며 지형·영상 타일과 해당 완료 대기를 해제합니다.
     *
     * @returns {void}
     * @throws {Error} 자원 정리에 실패한 경우
     */
    disposeTerrainQuadTree(): void;
    /**
     * 지형을 유지하며 모델 타일과 소유 작업을 해제합니다.
     *
     * @returns {void}
     * @throws {Error} 자원 정리에 실패한 경우
     */
    disposeModelQuadTree(): void;
    _quadtreeSet: U3dQuadSet;
    /**
     * U3dApp의 레이어를 삭제하는 함수
     * @param {string | import('@U3dLayer').U3dLayer} name 레이어 이름 또는 레이어 객체
     */
    removeLayer(name: string | U3dLayer): void;
    /**
     * 앱에 등록된 레이어를 관리하는 목록 객체를 반환합니다.
     *
     * @returns {import('@union3d/3dLayer/U3dLayerList').U3dLayerList | undefined} 레이어 목록 객체
     *
     * @example
     * const layerList = app.getLayerList();
     */
    getLayerList(): U3dLayerList | undefined;
    /**
     * 레이어를 화면에 표시하거나 숨깁니다. <br>
     * 표시할 때는 레이어 로딩이 끝난 시점에 완료되므로, 이후 작업을 이어서 하려면 `await`로 기다립니다.
     *
     * @param {string} name 레이어 이름
     * @param {boolean} [show=true] 표시 여부. `false`면 숨깁니다
     * @param {boolean} [deleteCache=false] `true`면 레이어가 들고 있던 캐시를 모두 비우고 다시 불러옵니다
     * @returns {Promise<{result: string, content: import('@U3dLayer').U3dLayer}> | false} 표시(또는 숨김)가 끝난 시점의 Promise. 이름이 없거나 지도가 아직 준비되지 않았으면 `false`를 반환하고, 이름에 해당하는 레이어가 없으면 reject 됩니다
     *
     * @example
     * await app.showLayer('satellite');            // 표시하고 로딩까지 기다립니다.
     * app.showLayer('satellite', false);           // 숨깁니다.
     * app.showLayer('satellite', true, true);      // 캐시를 비우고 다시 표시합니다.
     */
    showLayer(name: string, show?: boolean, deleteCache?: boolean): Promise<{
        result: string;
        content: U3dLayer;
    }> | false;
    /**
     * 이미지 레이어를 화면에 표시하거나 숨깁니다. <br>
     * `showLayer`와 동작이 같으며, 이미지 레이어를 다룰 때 뜻이 드러나도록 만든 별칭입니다.
     *
     * @param {[name: string, show?: boolean, deleteCache?: boolean]} args `showLayer`와 같은 인자
     * @returns {Promise<{result: string, content: import('@U3dLayer').U3dLayer}> | false} `showLayer`의 반환값
     *
     * @example
     * await app.showImageLayer('satellite');
     */
    showImageLayer(name: string, show?: boolean, deleteCache?: boolean): Promise<{
        result: string;
        content: U3dLayer;
    }> | false;
    /**
     * 이름이 같은 레이어를 찾아 반환합니다.
     *
     * @param {string} name 찾을 레이어 이름
     * @returns {import('@U3dLayer').U3dLayer | undefined} 찾은 레이어
     *
     * @example
     * const componentLayer = app.getLayer("component_01");
     */
    getLayer(name: string): U3dLayer | undefined;
    /**
     * 이름이 같은 레이어를 찾아 반환합니다.
     *
     * @param {string} [name] 찾을 레이어 이름
     * @returns {import('@U3dLayer').U3dLayer | undefined} 찾은 레이어
     *
     * @example
     * const layer = app.getLayerByName('satellite');
     */
    getLayerByName(name?: string): U3dLayer | undefined;
    /**
     * 추가된 모든 레이어 목록을 반환하는 함수
     * @returns {Array<import('@U3dLayer').U3dLayer>} 레이어 목록 배열
     */
    getLayers(): Array<U3dLayer>;
    isLoadingHeightLayers(): boolean;
    isLoadingImageLayers(): boolean;
    getInstanceScenesFromAll(): UScene[];
    getInstanceScenesFromVisibleImageLayer(): UScene;
    getInstanceScenesFromVisibleImageLayers(): UScene[];
    /**
     * 첫 번째 지형 레이어의 Scene을 반환합니다.
     *
     * @returns {import('@UScene').UScene | undefined} 지형 Scene. 지형 레이어가 없으면 undefined
     *
     * @example
     * const terrainScene = app.getTerrainScene();
     */
    getTerrainScene(): UScene | undefined;
    getInstanceUserLayers(): U3dLayer[];
    getInstanceMeasureLayers(): U3dLayer[];
    getInstanceMultipleComponentLayers(): U3dLayer[];
    getInstanceVectorTileLayers(): U3dLayer[];
    /**
     * 앱에 등록된 모델 레이어와 지형 레이어를 반환합니다.
     *
     * @returns {Array<import('@U3dLayer').U3dLayer>} 모델 및 지형 레이어 목록
     *
     * @example
     * const layers = app.getInstanceModelAndTerrainLayers();
     */
    getInstanceModelAndTerrainLayers(): Array<U3dLayer>;
    /**
     * 앱에 등록된 지형 레이어를 반환합니다.
     *
     * @returns {Array<import('@U3dLayer').U3dLayer>} 지형 레이어 목록
     *
     * @example
     * const terrainLayers = app.getInstanceTerrainLayers();
     */
    getInstanceTerrainLayers(): Array<U3dLayer>;
    /**
     * 화면에 보이는 사용자 레이어의 Scene을 반환합니다.
     *
     * @returns {Array<import('@UScene').UScene>} Scene 목록
     *
     * @example
     * const scenes = app.getInstanceSceneUserLayers();
     */
    getInstanceSceneUserLayers(): Array<UScene>;
    getInstanceScenesFromModelLayers(): UScene[];
    getInstanceScenesFromTerrainLayers(): UScene[];
    getInstanceScenesFromModelAndTerrainLayers(): UScene[];
    /**
     * U3dApp에 있는 모델(3d) 레이어들을 반환하는 함수
     * @returns {Array} 모델 레이어 목록
     */
    getInstanceModelLayers(): any[];
    getInstanceModelAndGroupLayers(): U3dLayer[];
    /**
     * U3dApp에 있는 애니매이션 모델 레이어들을 반환하는 함수
     * @returns {Array<import('@U3dLayer').U3dLayer>} 애니매이션 모델 레이어 목록
     */
    getInstanceAnimationLayers(): Array<U3dLayer>;
    /**
     * U3dApp에 있는 입력 받은 classtype과 같은 레이어들을 반환 하는 함수
     * @returns {Array<import('@U3dLayer').U3dLayer>} classtype 레이어 목록
     */
    getInstanceByClassTypeLayers(classType: any): Array<U3dLayer>;
    /**
     * U3dApp에 있는 고도 레이어들을 반환하는 함수
     * @returns {Array<import('@U3dLayer').U3dLayer>} 고도 레이어 목록
     */
    getInstanceHeightLayers(): Array<U3dLayer>;
    getInstanceImageAndUserLayers(): U3dLayer[];
    /**
     * U3dApp에 있는 이미지 레이어들을 반환하는 함수
     * @returns {Array<import('@U3dLayer').U3dLayer> | undefined} 이미지 레이어 목록. 레이어 목록이 준비되지 않았으면 `undefined`
     */
    getInstanceImageLayers(): Array<U3dLayer> | undefined;
    /**
     * 이름이 일치하는 첫 번째 이미지 레이어를 반환합니다.
     *
     * @param {string} layername 등록된 레이어 이름
     * @returns {import('@U3dLayer').U3dLayer | null} 일치하는 이미지 레이어. 없으면 `null`
     */
    getImageLayer(layername: string): U3dLayer | null;
    getInstanceClassifiedLayers(opt: any): U3dLayerListClassifiedLayersOption;
    getInstanceLoadingLayers(): U3dLayer[];
    getInstanceTypeLayers(array: any): U3dLayer[];
    /**
     * 이름이 일치하는 첫 번째 높이 레이어를 반환합니다.
     *
     * @param {string} layername 등록된 레이어 이름
     * @returns {import('@U3dLayer').U3dLayer | null} 일치하는 높이 레이어. 없으면 `null`
     */
    getHeightLayer(layername: string): U3dLayer | null;
    /**
     * 등록된 높이(Height) 레이어 배열을 반환합니다.
     *
     * @returns {Array<import('@U3dLayer').U3dLayer>} 높이 레이어 배열
     *
     * @example
     * const heightLayers = app.getHeightLayers();
     */
    getHeightLayers(): Array<U3dLayer>;
    /**
     * 등록된 전체 이미지 레이어 배열을 반환합니다.
     *
     * @returns {Array<import('@U3dLayer').U3dLayer>} 이미지 레이어 배열. 등록된 이미지 레이어가 없으면 빈 배열
     */
    getImageLayers(): Array<U3dLayer>;
    getImageLayerLength(): number;
    getHeightLayerLength(): number;
    getModelLayerLength(): number;
    getUserLayers(): U3dLayer[];
    getUserLayerLength(): number;
    setLineStringMeasureType(): void;
    setPolygonMeasureType(): void;
    setMeasureType(type: any): boolean;
    /**
     * 지도상에 그려진 측정 POI들을 삭제하는 함수
     * @returns {boolean} 결과
     */
    clearMeasure(): boolean;
    /**
     * 지도상에 측정을 위한 POI를 추가하는 함수
     * @param {GeoPosition} geo 위경도 좌표를 담은 object
     * @returns {function} measureLayer.addMeasurePoint(geo) 콜백함수
     * @example
     *  let geo = {x: 126.9380132919261, y: 37.51935824743521, z: 0}
     *  app.addMeasurePoint(geo);
     */
    addMeasurePoint(geo: GeoPosition): Function;
    removeMeasureFeature(feature: any): any;
    commitMeasurePoint(): any;
    getTextPositionToMeasureArea(): any;
    getMeasureArea(): any;
    getMeasureLength(): any;
    getMeasureExtent(): any;
    /**
     * 그룹 레이어를 생성하여 앱에 추가합니다.
     * 옵션이 없거나 같은 이름의 레이어가 이미 등록되어 있으면 null을 반환합니다.
     *
     * @param {import('@U3dApp').U3dModelGroupLayerCO} opt 그룹 레이어 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dGroupLayer').U3dGroupLayer | null} 생성한 그룹 레이어 또는 생성하지 못한 경우 null
     */
    createGroupLayer(opt: U3dModelGroupLayerCO): U3dGroupLayer | null;
    /**
     * 격자 타일 레이어를 생성해 앱에 추가합니다. <br>
     * 옵션이 없거나 같은 이름의 레이어가 이미 있으면 null을 반환하므로, 반환값을 확인한 뒤 사용합니다.
     *
     * @param {U3dGridTileLayerCO} opt 레이어 생성 옵션. `name`이 이미 등록된 이름이면 생성하지 않습니다
     * @returns {import('@union3d/3dLayer/U3dGridTileLayer').U3dGridTileLayer | null} 생성한 격자 타일 레이어 또는 생성하지 못한 경우 null
     *
     * @example
     * const gridLayer = app.createGridTileLayer(opt);
     * if (gridLayer) app.showLayer(opt.name);
     */
    createGridTileLayer(opt: U3dGridTileLayerCO): U3dGridTileLayer | null;
    /**
     * U3F 3D 모델 레이어를 생성하여 앱에 추가합니다.
     * 옵션이 없거나 같은 이름의 레이어가 이미 등록되어 있으면 null을 반환합니다.
     *
     * @param {import('@U3dApp').U3d3DFModelLayerCO} opt U3F 3D 모델 생성 옵션
     * @returns {import('@union3d/3dLayer/U3dModelU3FLayer').U3dModelU3FLayer | null} 생성한 U3F 모델 레이어 또는 생성하지 못한 경우 null
     */
    create3DFModelLayer(opt: U3d3DFModelLayerCO): U3dModelU3FLayer | null;
    /**
     * 여러 컴포넌트로 구성된 모델 레이어를 생성하여 앱에 추가합니다.
     * 옵션이 없거나 같은 이름의 레이어가 이미 등록되어 있으면 null을 반환합니다.
     *
     * @param {import('@union3d/3dLayer/U3dMultipleComponentLayer').U3dMultipleComponentLayerCO} opt 다중 컴포넌트 레이어 옵션
     * @returns {import('@union3d/3dLayer/U3dMultipleComponentLayer').U3dMultipleComponentLayer | null} 생성한 다중 컴포넌트 레이어 또는 생성하지 못한 경우 null
     */
    createMultipleComponentLayer(opt: U3dMultipleComponentLayerCO): U3dMultipleComponentLayer | null;
    /**
     * BIM 객체 모델 레이어를 생성하여 앱에 추가합니다.
     * 옵션이 없거나 같은 이름의 레이어가 이미 등록되어 있으면 null을 반환합니다.
     *
     * @param {U3dModelBIMObjLayerCO} opt BIM 객체 모델 레이어 옵션
     * @returns {import('@union3d/3dLayer/U3dModelBIMObjLayer').U3dModelBIMObjLayer | null} 생성한 BIM 객체 모델 레이어 또는 생성하지 못한 경우 null
     */
    createBIMObjModelLayer(opt: U3dModelBIMObjLayerCO): U3dModelBIMObjLayer | null;
    /**
     * TDS 모델 레이어를 생성하여 앱에 추가합니다.
     * 옵션이 없거나 같은 이름의 레이어가 이미 등록되어 있으면 null을 반환합니다.
     *
     * @param {import('@U3dApp').U3dTdsModelLayerCO} option TDS 모델 레이어 옵션
     * @returns {import('@union3d/3dLayer/U3dModelTdsLayer').U3dModelTdsLayer | null} 생성한 TDS 모델 레이어 또는 생성하지 못한 경우 null
     */
    createTdsModelLayer(option: U3dTdsModelLayerCO): U3dModelTdsLayer | null;
    /**
     * 일반 XYZ 이미지 레이어를 생성하는 함수입니다.
     *
     * @param {U3dImageXYZLayerCO} opt XYZ 이미지 레이어 옵션
     * @returns {import('@union3d/3dLayer/U3dImageXYZLayer').U3dImageXYZLayer | null} 생성한 레이어 또는 생성하지 못한 경우 null
     */
    createXYZImageLayer(opt: U3dImageXYZLayerCO): U3dImageXYZLayer | null;
    /**
     * XYZ 이미지 레이어를 생성하여 앱에 추가합니다.
     *
     * @param {U3dImageXYZLayerCO} opt 이미지 레이어 옵션
     * @returns {import('@union3d/3dLayer/U3dImageXYZLayer').U3dImageXYZLayer | null} 생성한 레이어 또는 생성하지 못한 경우 null
     */
    createImageLayer(opt: U3dImageXYZLayerCO): U3dImageXYZLayer | null;
    /**
     * WMS 이미지 레이어를 생성하는 함수입니다.
     *
     * @param {import('@U3dApp').U3dWMSImageLayerCO} opt WMS 이미지 레이어 옵션
     * @returns {import('@union3d/3dLayer/U3dImageWMSLayer').U3dImageWMSLayer | null} 생성한 레이어 또는 생성하지 못한 경우 null
     */
    createWMSImageLayer(opt: U3dWMSImageLayerCO): U3dImageWMSLayer | null;
    /**
     * WFS 모델 레이어를 생성하여 앱에 추가합니다.
     * 옵션이 없거나 같은 이름의 레이어가 이미 등록되어 있으면 null을 반환합니다.
     *
     * @param {import('@U3dApp').U3dWFSModelLayerCO} opt WFS 모델 레이어 옵션
     * @returns {import('@union3d/3dLayer/U3dModelWFSLayer').U3dModelWFSLayer | null} 생성한 WFS 모델 레이어 또는 생성하지 못한 경우 null
     */
    createWFSModelLayer(opt: U3dWFSModelLayerCO): U3dModelWFSLayer | null;
    /**
     * 지도화면의 컨테이너(div)를 반환하는 함수
     * @returns {HTMLElement} 지도화면의 div Element
     */
    container(): HTMLElement;
    /**
     * 이벤트 핸들러를 생성하는 함수
     * @param {object} container
     * @param {U3dApp} app
     * @return {object} 이벤트 핸들러
     * @ignore
     */
    createEventHandler(container: object, app: U3dApp): object;
    /**
     * 현재 적용된 톤 매핑 노출값을 반환합니다. <br>
     * 설정한 적이 없을 때의 기본값은 `getDefaultToneMappingExposure`로 확인합니다.
     *
     * @returns {number} 현재 노출값
     *
     * @example
     * const exposure = app.getToneMappingExposure();
     */
    getToneMappingExposure(): number;
    /**
     * 기본 톤 매핑 노출값을 반환합니다.
     *
     * @returns {number} 기본 노출값
     *
     * @example
     * const exposure = app.getDefaultToneMappingExposure();
     */
    getDefaultToneMappingExposure(): number;
    /**
     * 화면 밝기를 조절하는 톤 매핑 노출값을 설정합니다.
     *
     * @param {number} exposure 노출값
     *
     * @example
     * app.setToneMappingExposure(1.5);
     */
    setToneMappingExposure(exposure: number): void;
    /**
     * 이 앱의 3D 지도 화면을 그리는 렌더러(renderer) 객체를 반환합니다.<br>
     * 화면이 그려지는 canvas 요소(domElement)나 렌더링 설정을 직접 다룰 때 사용합니다.<br>
     * WebGL 컨텍스트(context)를 잃으면 앱이 렌더러를 새로 만들어 교체하므로, 반환값을 보관해 두지 말고 필요할 때마다 이 메서드로 다시 조회하십시오.
     *
     * @returns {import('@URenderer').URenderer} 현재 3D 지도 화면을 그리고 있는 렌더러
     *
     * @example
     * const canvas = app.getRenderer().domElement;
     */
    getRenderer(): URenderer;
    createSpreadObject(opt: any): UParticleEngine;
    createWindFlow(opt: any): UParticleEngine;
    /**
     * 3D 라이브러리(THREE)를 반환하는 함수
     * @returns {THREE} THREE Libary
     */
    get3DLibrary(): typeof three;
    /**
     * 전체 분석(analaysis)모드를 생성하는 함수
     * @ignore
     */
    createAnalysis(): void;
    /**
     * 분석 타입과 이름을 입력받아 분석모드를 생성하는 함수
     * @param type 분석 모드 타입 ('Area', 'Distance', 'Height' 등...)
     * @param name 분석 모드 이름
     * @returns {void|undefined|*} 분석모드(analy)
     */
    createAnalysisByTypeAndName(type: any, name: any): void | undefined | any;
    /**
     * 분석모드를 추가하는 함수
     * @param {import('@UAnaly').UAnaly} analy 추가할 분석모드
     */
    addAnalysis(analy: UAnaly): void;
    /**
     * 선택(select)을 추가하는 함수
     * @param {import('@union3d/select/U3dSelect').U3dSelect} select 선택 객체
     */
    addSelect(select: U3dSelect): void;
    /**
     * 선택(select)을 제거하는 함수
     * @param {import('@union3d/select/U3dSelect').U3dSelect} select 선택 객체
     */
    removeSelect(select: U3dSelect): void;
    /**
     * 분석모드 이름을 입력받아 분석모드를 제거하는 함수
     * @param {string} name 분석모드 이름
     */
    removeAnalysis(name: string): void;
    /**
     * 입력받은 이름의 분석모드를 반환하는 함수
     *
     * 기본 분석 이름을 전달하면 해당 분석 클래스의 타입을 반환하고,
     * 그 밖의 문자열은 공통 분석 타입으로 반환합니다.
     *
     * @template {string} TAnalysisName
     * @param {TAnalysisName} name 분석모드 이름
     * @returns {(TAnalysisName extends keyof U3dAnalysisTypeMap ? U3dAnalysisTypeMap[TAnalysisName] : import('@UAnaly').UAnaly) | undefined} 해당 이름의 분석모드. 등록되어 있지 않으면 `undefined`
     * @example
     * const averageHeight = app.getAnalysis('AverageHeight'); // UAnalyAverageHeight | undefined
     * const landScape = app.getAnalysis('LandScape'); // UAnalyLandScape | undefined
     * const componentAnaly = app.getAnalysis('multipleComponent'); // UAnalyMultipleComponent | undefined
     */
    getAnalysis<TAnalysisName extends string>(name: TAnalysisName): (TAnalysisName extends keyof U3dAnalysisTypeMap ? U3dAnalysisTypeMap[TAnalysisName] : UAnaly) | undefined;
    /**
     * 입력받은 이름의 Analysis(분석모듈)을 활성화 하는 함수
     * @template {string} TAnalysisName
     * @param {TAnalysisName} name Analysis의 이름
     * @returns {(TAnalysisName extends keyof U3dAnalysisTypeMap ? U3dAnalysisTypeMap[TAnalysisName] : import('@UAnaly').UAnaly) | undefined} 활성화된 분석모드. 이름에 해당하는 분석모드가 없으면 `undefined`
     */
    activeAnalysis<TAnalysisName extends string>(name: TAnalysisName): (TAnalysisName extends keyof U3dAnalysisTypeMap ? U3dAnalysisTypeMap[TAnalysisName] : UAnaly) | undefined;
    /**
     * 입력받은 이름의 Analysis(분석모듈)을 비활성화 하는 함수
     * @param {string} name Analysis의 이름
     * @returns {import('@UAnaly').UAnaly | undefined} 비활성화된 분석모드. 이름에 해당하는 분석모드가 없으면 `undefined`
     */
    deactiveAnalysis(name: string): UAnaly | undefined;
    /**
     * 입력받은 이름의 Analysis(분석모듈)의 내용을 초기화 하는 함수
     * @param {string} name Analysis의 이름
     * @returns {import('@UAnaly').UAnaly | undefined} 내용이 초기화된 분석모드. 이름에 해당하는 분석모드가 없으면 `undefined`
     */
    clearAnalysis(name: string): UAnaly | undefined;
    /**
     * 모든 Analysis(분석모듈)를 비활성화 하는 함수 (ex. UAnalyArea(면적), UAnalyHeight(고도), UAnalyLandScape(조망권) etc.)
     */
    deactiveAllAnalysis(): void;
    /**
     * 모든 Analysis(분석모듈)의 내용을 초기화하는 함수
     */
    clearAllAnalysis(): void;
    /**
     * app의 Camera를 생성하는 함수
     * @param near 카메라 최소 거리
     * @param far 카메라 최대 거리
     * @param fov 카메라 시야각
     * @return {import('@UCamera').UCamera} app의 Camera
     * @ignore
     */
    createCamera(near: any, far: any, fov: any): UCamera;
    /**
     * 요청한 유형으로 카메라를 교체합니다.<br>
     * 전환한 카메라는 타깃과 방향을 유지하고, 화각·배율에 맞는 거리로 화면상 시야 크기를 맞춥니다.<br>
     * 카메라 또는 지도 제어기가 준비되지 않았으면 카메라를 교체하지 않고 현재 값을 반환합니다.
     *
     * @param {'perspective' | 'orthographic'} type 교체할 카메라 유형. perspective(원근) 또는 orthographic(직교)
     * @returns {import('@UCamera').UCamera | import('@union3d/core/UOrthographicCamera').UOrthographicCamera | undefined} 전환 후 사용하는 카메라 또는 카메라가 없을 때의 undefined
     */
    setCameraType(type: "perspective" | "orthographic"): UCamera | UOrthographicCamera | undefined;
    /**
     * 앱에서 사용하는 현재 카메라 유형을 반환합니다.
     *
     * @returns {'perspective' | 'orthographic'} 현재 카메라 유형. perspective(원근) 또는 orthographic(직교)
     */
    getCameraType(): "perspective" | "orthographic";
    /**
     * 한반도를 비추도록 카메라를 이동시키는 함수
     *
     * @param {import('@UCamera').UCamera} camera 이동시킬 카메라
     */
    setCameraFitKorea(camera: UCamera): void;
    /**
     * 카메라 상태를 반환하는 함수 (위경도 좌표)
     * @returns {import('@union3d/core/UCameraState').UCameraState} 카메라 상태 객체
     * @throws {Error} 카메라 또는 타겟 좌표가 없어 완전한 상태를 조회할 수 없는 경우
     * @example
     * return {
     *              camera: {x: 126.78771616171915, y: 37.64258233377268, z: 69.07397201920645},   // 카메라 위경도 좌표
     *              center: {x: 126.78804853837431, y: 37.64305180239932, z: -1.8135857117912865e-15},     // 카메라 센터 위경도 좌표
     *              distance: 91.46842267444386,     // 카메라 거리
     *              azimuth: -0.5047492202833259,    // 카메라 방위각
     *              polar: 0.7148868616164354,       // 카메라 극선
     *              homePosition: [126.78804853837431, 37.64305180239932, 91.46842267444386, -28.92000003475366, 40.95999999997468], // 카메라 초기 세팅 위치
     *              height :855 //해발고도를 기준으로 하는 카메라 높이 (m)
     *         }
     */
    getCameraState(): UCameraState;
    /**
     * 현재 카메라 상태를 저장하는 함수
     * 이후에 loadSavedCameraState API 를 사용 하여 현재의 위치와 각도로 불러오는 방식으로 사용 가능
     *
     * @returns {import('@union3d/core/UCameraState').UCameraState | UCameraStateJSON | undefined} 저장된 카메라 상태
     *
     * @example
     * const info = app.saveCameraState();
     */
    saveCameraState(): UCameraState | UCameraStateJSON | undefined;
    /**
     * saveCameraState API를 통해서 저장된 카메라 상태로 이동 및 회전 하는 함수
     *
     * @param {import('@union3d/core/UCameraState').UCameraState | UCameraStateJSON} [info] 이전에 저장한 카메라 상태 정보.
     * 생략하면 saveCameraState로 저장한 상태를 사용하며, toJSON 결과와 같은 평문 상태 객체도 받는다.
     * @param {number} [duration] 이동 및 회전 완료까지 시간 (밀리초)
     * @returns {undefined | Promise<boolean>} 이동 완료 시점의 Promise. 사용할 카메라 상태가 없거나 형식이 올바르지 않으면 `undefined`
     *
     * @example
     * app.saveCameraState();
     * await app.loadCameraState(undefined, 3000);
     */
    loadCameraState(info?: UCameraState | UCameraStateJSON, duration?: number): undefined | Promise<boolean>;
    /**
     * 카메라 상태를 반환하는 함수(3D world 좌표)
     * @returns {import('@union3d/core/UCameraState').UCameraState} 카메라 상태 객체
     * @example
     * return {
     *              camera: {x: -225320.4408186387, y: 117010.25480977932, z: 69.07397201920645, isVector3: true},         // 카메라 world 좌표
     *              center: {x: -225291.4446548051, y: 117062.7379615423, z: -1.8135857117912865e-15, isVector3: true},    // 카메라 센터 world 좌표
     *              distance: 91.46842267444386,     // 카메라 거리
     *              azimuth: -0.5047492202833259,    // 카메라 방위각
     *              polar: 0.7148868616164354,       // 카메라 극선
     *              homePosition: [126.78804853837431, 37.64305180239932, 91.46842267444386, -28.92000003475366, 40.95999999997468] // 카메라 초기 세팅 위치
     *         }
     */
    getCameraStateFromWorld(): UCameraState;
    /**
     * 카메라의 위치를 반환하는 함수
     * @returns {WorldPositionVector3} 카메라 위치 좌표
     */
    getCameraPosition(): WorldPositionVector3;
    /**
     * 카메라가 비추는 target의 위치를 반환하는 함수
     * @returns {WorldPosition} 카메라 target 위치 좌표
     */
    getCameraTargetPosition(): WorldPosition;
    /**
     * 카메라의 위경도 위치를 반환합니다.
     * @returns {GeoPosition | null} 위경도 위치. 초기화·해제 중 조회 자원이나 좌표가 없으면 null
     */
    getCameraGeographicPosition(): GeoPosition | null;
    /**
     * 지면 높이를 높이를 반영하여 카메라의 고도값을 반환하는 함수
     * @returns {number} 카메라 고도값 (미터)
     */
    getCameraRelativeHeight(): number;
    /**
     * 해발 고도 기준 카메라의 고도값을 반환하는 함수
     * @returns {number} 카메라 고도값 (미터)
     */
    getCameraHeight(): number;
    /**
     * 카메라 타겟의 위경도 좌표를 반환합니다. 카메라 위치나 기본 좌표로 대체하지 않습니다.
     * @returns {GeoPosition | null} 타겟의 위경도 좌표. 컨트롤, 타겟, 변환 자원 또는 변환 결과가 없으면 null
     * @throws {Error} 타겟 복제 또는 좌표 변환에서 발생한 예외는 호출자에게 전달됩니다.
     */
    getCameraGeographicTargetPoint(): GeoPosition | null;
    /**
     * 카메라 타겟의 좌표를 반환하는 함수
     * @returns {WorldPosition} 타켓의 좌표
     */
    getCameraTargetPoint(): WorldPosition;
    /**
     * 위경도 좌표로 지도를 이동하는 함수
     * @param {number} geoX 경도
     * @param {number} geoY 위도
     * @param {number} Z 높이
     * @param {Degree} [leftRotate] 방위각
     * @param {Degree} [downRotate] 고도각
     * @param {number} [targetZ] 카메라 Target의 높이
     * @param {number} [durationTime] 지도 애니매이션(flyTo) 시간(ms). 이동 시 해당 시간 만큼 카메라 애니메이션 재생
     * @returns {Promise<boolean>} 프로미스 반환
     */
    setCameraGeographicPosition(geoX: number, geoY: number, Z: number, leftRotate?: Degree, downRotate?: Degree, targetZ?: number, durationTime?: number): Promise<boolean>;
    /**
     * goolge좌표계로 카메라 위치를 설정하는 함수
     * @param {number} googleX goolge좌표계 X값
     * @param {number} googleY goolge좌표계 Y값
     * @param {number} Z Z값
     * @param {Degree} [leftRotate] 방위각
     * @param {Degree} [downRotate] 고도각
     * @param {number} [targetZ] 카메라 Target의 높이
     * @param {number} [durationTime] 카메라가 해당 위치로 이동하는데 소요 시간
     * @return {Promise<boolean>} 이동 완료 Promise 반환
     */
    setCameraGooglePosition(googleX: number, googleY: number, Z: number, leftRotate?: Degree, downRotate?: Degree, targetZ?: number, durationTime?: number): Promise<boolean>;
    /**
     * 3D 월드 좌표(구글 좌표계 기준)로 카메라 위치를 설정하는 함수
     * @param {object} opt 3D 월드 좌표 옵션
     * @param {Degree} [opt.rotateX] 3D 월드 좌표 x축 회전값(Degree)
     * @param {Degree} [opt.rotateY] 3D 월드 좌표 y축 회전값(Degree)
     * @param {number} opt.x 3D 월드 좌표 x
     * @param {number} opt.y 3D 월드 좌표 y
     * @param {number} opt.z 3D 월드 좌표 z
     * @returns {Promise<boolean> | undefined} 이동 완료 Promise 반환
     */
    setCameraWorldPosition(opt: {
        rotateX?: Degree;
        rotateY?: Degree;
        x: number;
        y: number;
        z: number;
    }): Promise<boolean> | undefined;
    /**
     * 카메라 타겟의 z값을 0으로 조정하는 함수
     */
    setCameraTargetZeroZ(): void;
    /**
     * 카메라 기준 중심점의 높이를 현재 카메라의 높이 값과 동일하게 조정하는 함수
     */
    setCameraTargetZ(): void;
    /**
     * 카메라가 입력된 좌표를 바라보도록 하는 함수
     * @param {object} position 세팅 옵션
     * @param {number} position.x 타겟 x좌표
     * @param {number} position.y 타겟 y좌표
     * @param {number} position.z 타겟 z좌표
     * @param {string} [positionType = 'geographic'] 좌표의 타입 (geographic = 입력좌표가 위경도 좌표, world = 입력좌표가 월드 좌표)
     * @param {number} [distance] 입력 좌표와의 거리 (0보다 큰 수)
     * @returns {Promise<boolean> | undefined}
     * @example
     * u3dApp.setCameraTarget({ x:127.347, y:36.122 },'geographic');
     * u3dApp.setCameraTarget({ x:-211974.7455, y:103035.0117800 },'world', 500);
     */
    setCameraTarget(position: {
        x: number;
        y: number;
        z: number;
    }, positionType?: string, distance?: number): Promise<boolean> | undefined;
    /**
     * 지정한 지점을 바라보도록 카메라를 옮기고 방향과 거리까지 한 번에 맞춥니다.<br>
     * x, y, z는 카메라를 놓을 자리가 아니라 카메라가 바라볼 지점의 월드 좌표(EPSG:3857)이며, 카메라는 그 지점에서 targetZ만큼 떨어진 곳에 자리를 잡습니다.<br>
     * leftrotate와 downrotate는 그 지점을 기준으로 카메라가 어느 방향 어느 높이에 설지를 정합니다.<br>
     * durationTime이 0이거나 카메라의 3차원 이동 거리가 월드 좌표 기준 1000 이하이면 첫 트윈 갱신에서 목적지로 이동하며, 그 밖에는 출발점과 도착점 사이를 한 번 솟아올랐다 내려오는 곡선으로 이동합니다.<br>
     * 호출하면 진행 중이던 카메라 이동과 2D·3D 시점 전환을 먼저 멈춥니다.<br>
     * 카메라나 지도 컨트롤러가 아직 만들어지지 않았으면 아무것도 하지 않고 promise가 reject를 반환하므로 실패 처리를 함께 연결하여 사용을 권장드립니다.
     *
     * @param {number} x 카메라가 바라볼 지점의 월드 좌표(EPSG:3857) X
     * @param {number} y 카메라가 바라볼 지점의 월드 좌표(EPSG:3857) Y
     * @param {number} z 카메라가 바라볼 지점의 높이이며, 그 자리의 지형 높이를 더하지 않은 월드 좌표(EPSG:3857) Z 값
     * @param {Degree} [leftrotate=0] 카메라가 바라볼 방위이며 degree 단위.<br>
     * 0이면 북쪽을 바라보고 값이 커질수록 시선이 왼쪽으로 돌아 90이면 서쪽을 바라봅니다
     * @param {Degree} [downrotate=60] 바라볼 지점에서 카메라 쪽을 올려다본 각도이며 degree 단위.<br>
     * 0이면 바로 위에서 수직으로 내려다보고 90이면 같은 높이에서 수평으로 바라보며, 90을 넘기면 카메라가 그 지점보다 아래에 놓여 올려다보게 됩니다.<br>
     * 0.1보다 작거나 179.9보다 큰 값은 그 범위 안으로 잘립니다
     * @param {number} [targetZ=100] 바라볼 지점에서 카메라까지의 거리이며 월드 좌표(EPSG:3857)와 같은 단위.<br>
     * 값이 클수록 멀리서 보게 되며, 0을 지정하면 기본값 100이 대신 쓰입니다
     * @param {number} [durationTime=100] 이동에 사용할 전체 시간이며 ms 단위
     * @returns {Promise<void>} 이동을 마치고 화면 자료를 모두 불러오면 완료되는 promise이며, 이동이 도중에 멈추면 그 시점에 완료를 반환합니다.
     */
    setCameraPosition(x: number, y: number, z: number, leftrotate?: Degree, downrotate?: Degree, targetZ?: number, durationTime?: number): Promise<void>;
    setCameraPositionDirect(x: any, y: any, z: any, leftrotate: any, downrotate: any): boolean;
    /**
     * UAnimationController 생성 헬퍼.
     * drawArg는 현재 app의 drawArg로 자동 주입된다.
     * @param {Partial<UAnimationControllerCO>} opt
     * @returns {import('@UAnimationController').UAnimationController|undefined}
     */
    makeAnimationController(opt?: Partial<UAnimationControllerCO>): UAnimationController | undefined;
    createCharacterControls(opt: any): UCharacterControls;
    createPointerLockControls(camera: any, renderer: any, pos: any, dir: any, minHeight: any): UPointerLockControls;
    createPointerLockDriveControls(camera: any, renderer: any, pos: any, dir: any, speed: any, minHeight: any, viewType: any, mirrorStat: any): UPointerLockDriveControls;
    /**
     * 포인터 잠금(Pointer Lock)을 요청하고 자유 비행 컨트롤러를 생성합니다. <br>
     * 생성한 컨트롤러는 getFreeFlyControl()로 다시 조회할 수 있습니다.
     *
     * @param {object} option 비행 대상과 포인터·수평선·속도·고도 표시 요소를 담은 필수 설정
     * @param {import('@UCamera').UCamera} [option.camera] 비행 중 제어할 카메라로, 값이 없으면 앱의 카메라를 이 속성에 저장합니다.
     * @param {import('@URenderer').URenderer} [option.renderer] 포인터를 잠글 화면의 렌더러로, 값이 없으면 앱의 렌더러를 이 속성에 저장합니다.
     * @param {import('@union3d/3dLayer/U3dComponentPosition').U3dComponentPosition} option.component 카메라를 따라 이동할 객체의 위치와 자세를 제어하는 컴포넌트
     * @param {number} [option.maxSpeed=400] 전진·후진 속도의 상한으로, 0을 입력하면 기본값 400을 사용합니다.
     * @param {number} [option.minSpeed=0] S키로 가속 입력을 줄일 때의 하한으로, 실제 비행 속도의 최솟값을 보장하지 않습니다.
     * @param {number} [option.accSpeed=10] W키와 S키로 가속 입력을 조절하는 단위로, 0을 입력하면 기본값 10을 사용합니다.
     * @param {number} [option.rollSpeed=0.001] 비행 중 회전량을 조절하는 배율로, 0을 입력하면 기본값 0.001을 사용합니다.
     * @param {{front: number, up: number}} [option.flyShift] 카메라에서 비행 객체를 앞뒤와 위아래로 이동할 거리로, 생략하면 두 값 모두 0입니다. <br>
     * front가 양수이면 카메라가 바라보는 방향으로, up이 양수이면 아래쪽으로 이동합니다.
     * @param {{x: number, y: number, z: number}} [option.flyRotation] 비행 객체의 축별 기본 회전 각도(도)로, 생략하면 세 값 모두 0입니다.
     * @param {HTMLElement | SVGElement | MathMLElement} option.pointerElement 포인터 위치를 표시할 화면 요소로, 스타일을 통해 위치를 변경합니다.
     * @param {HTMLElement | SVGElement | MathMLElement} option.horizonElement 비행 자세에 따라 스타일을 변경하여 수평선을 표시할 화면 요소
     * @param {Element} option.speedElement 현재 속도를 표시할 화면 요소
     * @param {Element} option.heightElement 현재 고도를 표시할 화면 요소
     * @param {number} [option.limitHeight] 컨트롤러에 전달하지만 현재 비행 고도를 제한하지 않는 값
     * @returns {import('@union3d/mode/UPointLockFlyControls').UPointLockFlyControls} 앱에 저장한 자유 비행 컨트롤러
     */
    createPointerLockFlyControls(option: {
        camera?: UCamera;
        renderer?: URenderer;
        component: U3dComponentPosition;
        maxSpeed?: number;
        minSpeed?: number;
        accSpeed?: number;
        rollSpeed?: number;
        flyShift?: {
            front: number;
            up: number;
        };
        flyRotation?: {
            x: number;
            y: number;
            z: number;
        };
        pointerElement: HTMLElement | SVGElement | MathMLElement;
        horizonElement: HTMLElement | SVGElement | MathMLElement;
        speedElement: Element;
        heightElement: Element;
        limitHeight?: number;
    }): UPointLockFlyControls;
    _freeFlyControl: UPointLockFlyControls;
    /**
     * 이 앱에서 마지막으로 생성한 자유 비행 컨트롤러를 조회합니다.
     *
     * @returns {import('@union3d/mode/UPointLockFlyControls').UPointLockFlyControls | undefined} 마지막으로 생성한 컨트롤러 또는 아직 생성하지 않은 경우 undefined
     */
    getFreeFlyControl(): UPointLockFlyControls | undefined;
    createUOrbitAndPanControls(opt: any): Promise<UOrbitAndPanControls>;
    /**
     * 입력 받은 날짜(date)에 따른 일몰(sunset) 시간을 반환하는 함수
     * @param {Date|object} date 날짜
     * @return {{start: Date, end: Date}|{start: Date, end: Date}|*|undefined}
     * @ignore
     */
    getTimeSunset(date: Date | object): {
        start: Date;
        end: Date;
    } | {
        start: Date;
        end: Date;
    } | any | undefined;
    /**
     * 입력 받은 날짜(date)에 따른 일출(sunrise) 시간을 반환하는 함수
     * @param {Date|object} date 날짜
     * @return {{start: Date, end: Date}|{start: Date, end: Date}|*|undefined}
     * @ignore
     */
    getTimeSunrise(date: Date | object): {
        start: Date;
        end: Date;
    } | {
        start: Date;
        end: Date;
    } | any | undefined;
    /**
     * 기본 날짜로 일조량을 설정하는 함수
     * @example
     * 년도 : 2018, 월 : 10, 날짜 : 30, 시간 : 8
     * @ignore
     */
    setDefaultTimeSun(): void;
    /**
     * Quad tree set을 업데이트 하는 함수
     * @param {number} force 업데이트 정도 (force가 클수록 업데이트되는 타일 증가)
     * @ignore
     */
    updateQuadtree(force: number): void;
    /**
     * 설정된 분석 시간과 위치에서 일조량을 계산하는 함수
     * @param {Date} start 분석 시작시간
     * @param {Date} end 분석 종료시간
     * @param {GeoPosition} position 일조량을 계산할 위치 - 위경도 Object ex) {x: 127, y:36, z:10}
     * @param {number} step 분석 시간 간격 (분단위 입력) ex) 10 -> 10분단위로 분석. 기본값 1(분)
     * @param {object} [drawOpt={}] 일조량 분석 결과를 3D 가시화 할 때 옵션
     * @param {boolean} [drawOpt.isDraw] 일조량 분석 결과를 3D 가시화 할지 여부
     * @param {string} [drawOpt.name] 일조량 분석 결과 mesh 큐브 개체 이름, 기본값은 분석지점 0번, 분석지점 1번... 등 자동할당.
     * @param {number} [drawOpt.boxWidth] 일조량 분석 결과 mesh 큐브 한개 당 너비. 기본값 1(m)
     * @param {number} [drawOpt.boxNum] 일조량 분석 결과 mesh 큐브를 구성할 큐브 개수. 6이면 6*6*6 큐브 지정. 기본값 6
     * @param {function} [drawOpt.styleFun] 일조량 분석 결과 mesh 큐브의 사용자 범례 지정 함수
     * @param {number} [dist=5000] 일조량 계산에 포함할 주변 객체의 최대 거리(m)
     * @returns {Array<{start: Date, end: Date, amount: number}>} 구간별 일조 시작시간, 종료시간, 일조량 목록
     * @example
     * // ex) [{start: Date, end: Date, amount: 10}, {start: Date, end: Date, amount: 10} ...]
     * const result = app.analySunAmount(start, end, {x: 127, y: 36, z: 10}, 10);
     * @ignore
     */
    analySunAmount(start: Date, end: Date, position: GeoPosition, step: number, drawOpt?: {
        isDraw?: boolean;
        name?: string;
        boxWidth?: number;
        boxNum?: number;
        styleFun?: Function;
    }, dist?: number): Array<{
        start: Date;
        end: Date;
        amount: number;
    }>;
    /**
     * @description 안개를 설정하는 함수
     * @param {ColorLike} color 안개 색상
     * @param {number} [value=0.0000138] 안개 밀도
     * @param {boolean} isDynamic 카메라 고도에 따른 안개 밀도 동적 설정 여부
     */
    setFog(color?: ColorLike, value?: number, isDynamic?: boolean): void;
    /**
     * @description 안개를 설정을 초기화 하는 함수
     */
    resetFog(): void;
    /**
     * @description 안개를 출력을 설정하는 함수
     * @param {boolean} isShow 출력여부
     */
    showFog(isShow: boolean): void;
    createFire(pos: any, params: any, url1: any, url2: any): VolumetricFire;
    removeFire(fire: any): void;
    createGrid(size: any, divisions: any): void;
    /**
     * 카메라의 가시 범위인 절두체(Frustum)를 표시할 도우미를 생성합니다.
     *
     * @param {import('three').Frustum} frustum 화면에 표시할 절두체
     * @param {UFrustumHelperCO} [options={}] 절두체 표시 옵션
     * @returns {import('@union3d/helpers/UFrustumHelper').UFrustumHelper | undefined} 생성한 도우미 또는 절두체를 전달하지 않은 경우 undefined
     */
    setFrustumHelper(frustum: three.Frustum, options?: UFrustumHelperCO): UFrustumHelper | undefined;
    /**
     * 입력받은 Frustum으로 지면 접촉 전용 UFrustumTerrainProjectionHelper를 생성합니다.
     * 기존 UFrustumHelper의 주요 스타일 인터페이스와 호환하며, terrain:true일 때 OOR 성분을 표시하지 않습니다.
     *
     * @param {import('three').Frustum} frustum
     * @param {UFrustumTerrainProjectionHelperCO} [options]
     * @returns {import('@union3d/helpers/UFrustumTerrainProjectionHelper').UFrustumTerrainProjectionHelper | undefined}
     */
    setFrustumTerrainProjectionHelper(frustum: three.Frustum, options?: UFrustumTerrainProjectionHelperCO): UFrustumTerrainProjectionHelper | undefined;
    createCollapse(camera: any, drawarg: any): void;
    getCollapse(): UCollapse;
    createDrawArg(opt: any, app: any, scene: any, sceneComment: any, camera: any, frustum: any, grRect: any, gr3dRect: any): UDrawArg;
    /**
     * 카메라 이동·회전에 따른 타일 데이터 업데이트의 민감도를 반환합니다.
     * 기본값은 1이며, 값이 클수록 작은 카메라 변화에도 지형·영상·모델 타일을 갱신합니다.
     * 타일이 생성되기 전이나 다시 생성되는 동안에는 앱에 보관된 설정값을 반환합니다.
     *
     * @returns {number} 0보다 큰 유한한 민감도 배율. 기본값 1
     *
     * @example
     * const sensitivity = app.getTileUpdateSensitivity();
     */
    getTileUpdateSensitivity(): number;
    /**
     * 카메라 이동·회전에 따른 타일 데이터 업데이트의 민감도를 설정합니다.
     * 마지막 타일 업데이트 이후 누적된 카메라 이동 거리와 회전각을 기준으로,
     * 지형·영상·모델 타일을 다시 갱신할 만큼 시점이 바뀌었는지를 판단하는 배율입니다.
     *
     * 기본값 1을 기준으로 2는 약 절반의 움직임에도 갱신하고, 0.5는 약 두 배의 움직임까지 기다립니다.
     * 값을 높이면 작은 움직임에 빠르게 반응하는 대신 타일 처리 부하가 늘어날 수 있습니다.
     * 값을 낮추면 작은 움직임을 더 많이 생략하여 갱신 빈도를 줄입니다.
     * 생략한 움직임은 마지막 실제 업데이트 시점부터 누적하여 비교합니다.
     *
     * 설정은 다음 타일 업데이트 판별부터 적용되며, 타일을 다시 생성해도 유지됩니다.
     * 숫자가 아니거나 유한하지 않은 값, 0 이하의 값은 적용하지 않습니다.
     * 잘못된 입력은 __GError__로 원인을 기록하고 기존 설정과 갱신 예약을 유지한 채 현재 앱을 반환합니다.
     *
     * @param {number} sensitivity 0보다 큰 유한한 민감도 배율. 1은 기본, 큰 값은 더 민감한 갱신
     * @returns {U3dApp} 현재 앱
     *
     * @example
     * app.setTileUpdateSensitivity(1);   // 기본 민감도
     * app.setTileUpdateSensitivity(2);   // 더 작은 카메라 움직임에도 갱신
     * app.setTileUpdateSensitivity(0.5); // 작은 움직임을 더 많이 생략
     */
    setTileUpdateSensitivity(sensitivity: number): U3dApp;
    /**
     * 누락된 지형·모델 트리를 생성하고 컨테이너를 반환합니다.
     *
     * @param {import('@UGeoRect').UGeoRect} [rectangle=this._rectangle] 생성 영역
     * @param {number} [minlevel=this._datalevel] 시작 레벨
     * @returns {import('@U3dQuadSet').U3dQuadSet | null} 활성 쿼드셋 또는 생성 불가
     * @throws {Error} 트리 생성에 실패한 경우
     */
    createQuadTreeSet(rectangle?: UGeoRect, minlevel?: number): U3dQuadSet | null;
    /**
     * 모델을 유지하며 누락된 지형·영상 트리를 생성합니다.
     *
     * @param {import('@UGeoRect').UGeoRect} [rectangle=this._rectangle] 생성 영역
     * @param {number} [minlevel=this._datalevel] 시작 레벨
     * @returns {import('@U3dQuadSet').U3dQuadSet | null} 활성 쿼드셋 또는 생성 불가
     * @throws {Error} 트리 생성에 실패한 경우
     */
    createTerrainQuadTreeSet(rectangle?: UGeoRect, minlevel?: number): U3dQuadSet | null;
    /**
     * 지형을 유지하며 누락된 모델 트리를 생성합니다.
     *
     * @param {import('@UGeoRect').UGeoRect} [rectangle=this._rectangle] 생성 영역
     * @param {number} [minlevel=this._datalevel] 시작 레벨
     * @returns {import('@U3dQuadSet').U3dQuadSet | null} 활성 쿼드셋 또는 생성 불가
     * @throws {Error} 트리 생성에 실패한 경우
     */
    createModelQuadTreeSet(rectangle?: UGeoRect, minlevel?: number): U3dQuadSet | null;
    /**
     * 지도 위에 타일 경계 이미지를 출력할지 설정하는 함수
     * @param {boolean} val 이미지 디버그 모드 활성화 여부 [true : 활성, false : 비활성]
     */
    setImageDebug(val: boolean): void;
    /**
     * 이미지 디버그 모드 활성화 여부를 반환하는 함수
     * @returns {boolean} 이미지 디버그 모드 활성화 여부 [true : 활성, false : 비활성]
     */
    isImageDebug(): boolean;
    writeImageDebug(): void;
    /**
     * app의 FPS(초당 프레임 수)를 출력하는 모드를 설정하는 함수
     * @param {boolean} val FPS(초당 프레임 수) 출력 모드 활성 여부 [true : 활성, false : 비활성]
     */
    setDebug(val: boolean): void;
    /**
     *  FPS(초당 프레임 수) 출력 모드 활성 여부를 반환하는 함수
     * @returns {boolean}  FPS(초당 프레임 수) 출력 모드 활성 여부 [true : 활성, false : 비활성]
     */
    isDebug(): boolean;
    updateFrustum(): void;
    getCollapsePosition(vec: any, scenes: any): any;
    getWalkCollapsePosition(vec: any, scenes: any): any;
    isUpdateFrame(): boolean;
    update(list: any, event: any, force: any, change: any): void;
    particleUpdate(): void;
    /**
     * 강력 업데이트 실행 함수
     * @returns {Promise} 업데이트 수행 Promise
     */
    forceUpdate(): Promise<any>;
    /**
     * 업데이트 실행 함수
     */
    changeUpdate(): void;
    /**
     * 생성된 모델 레이어들에게서 입력된 박스 영역의 모델 객체를 타일단위로 강제 로드 하는 함수
     * 수집 전에 폐기된 타일은 표시하지 않으며, 후속 표시 예외는 정리 경로로 전달합니다.
     * 표시 자원 정리 실패도 수집하여 갱신 중지를 복원한 뒤 Promise를 거절합니다.
     * 취소 신호가 전달되면 이 요청의 표시 자원과 리스너를 정리합니다.
     *
     * @param {boolean} visible 검색 영역 표시 여부
     * @param {number} minx box 영역의 min X 좌표 값 (월드 좌표)
     * @param {number} maxx box 영역의 max X 좌표 값 (월드 좌표)
     * @param {number} miny box 영역의 min Y 좌표 값 (월드 좌표)
     * @param {number} maxy box 영역의 max Y 좌표 값 (월드 좌표)
     * @param {AbortSignal} [signal] 이 요청의 취소 신호
     * @returns {Promise<void> | undefined} 완료 또는 취소·정리 오류. 기존 작업 중에는 undefined
     * @throws {Error} 범위 오류, 내부 오류 또는 트리 교체·해제에 따른 취소
     * @ignore
     */
    forceLoadModel(visible?: boolean, minx?: number, maxx?: number, miny?: number, maxy?: number, signal?: AbortSignal): Promise<void> | undefined;
    /**
     * 실내, 객체 내부 또는 자세한 카메라 조작을 지원하는 1인칭 컨트롤 변경 함수
     * @param {boolean} set 1인칭 컨트롤 활성 여부 [ true : 활성 / false : 비활성 ]
     */
    setInteriorPanControl(set: boolean): void;
    /**
     * 카메라 컨트롤 동적타겟 사용 설정 함수
     */
    setDynamicPanControl(checkpick: any): void;
    /**
     * 다음 프래임에서 업데이트시 change 옵션 (타일 검색시 캐쉬된 타일을 사용하며 후처리 작업까지 진행 => tile.loaded 이벤트가 호출 )을 적용하는 함수
     * @ignore
     */
    saveChangeUpdate(): void;
    _saveChange: boolean;
    /**
     * 다음 프래임에서 업데이트시 force 옵션 (타일 검색시 캐쉬된 타일을 사용하지 않고 다시 로드)을 적용하는 함수
     * @ignore
     */
    saveForceUpdate(): void;
    _saveForce: boolean;
    /**
     * 지도화면 새로고침 함수
     * @ignore
     */
    setUpdateDate(event: any): void;
    cancelrenderFrame(time: any): void;
    setSearchPosition(worldX: any, worldY: any): void;
    getSearchPosition(): three.Vector3;
    clearSearchPosition(): void;
    /**
     * U3dApp의 사용 자원을 출력하는 함수
     */
    printResource(): void;
    /**
     * U3dApp의 사용 자원 중 필요없는 자원을 청소하는 함수
     */
    clearResource(): void;
    /**
     * app에 새로운 뷰 (U3dView) 를 생성하고 추가하는 함수
     * @param {import('@U3dView').U3dViewCO} opt 뷰 생성 옵션
     * @returns {Promise<import('@U3dView').U3dView>} 성공 시 U3dView 실패시 에러 메세지
     */
    createView(opt: U3dViewCO): Promise<U3dView>;
    compileAsync(target: any): Promise<three.Object3D<three.Object3DEventMap>>;
    draw(clear: any): void;
    /**
     * 현재 프레임에서 그릴 뷰 목록을 반환합니다.
     * 표시 중이고 카메라가 있는 뷰가 대상이며, 강제 스냅샷 뷰는 일반 뷰보다 먼저 포함합니다.
     * 일반 뷰의 순회 위치는 다음 호출에 이어집니다. 원본 목록과 뷰 객체는 변경하지 않습니다.
     *
     * @param {number} [maxPerTick=5] 일반 뷰의 처리 상한. 0이면 강제 스냅샷 뷰만 반환합니다.
     * @param {number} [maxScanPerTick=10] 일반 뷰의 순회 한도. 처리 상한보다 작은 값은 처리 상한까지 적용합니다.
     * @returns {Array<import('@U3dView').U3dView>} 강제 스냅샷 뷰와 이번 호출에서 선택한 일반 뷰의 새 배열
     */
    getRenderViewList(maxPerTick?: number, maxScanPerTick?: number): Array<U3dView>;
    drawModel(clear: any): void;
    isStopUpdate(): any;
    setStopUpdate(val: any): void;
    /**
     * 화면 위쪽이 북쪽을 향하도록 지도를 돌립니다.<br>
     * 좌우 방위만 되돌리며 내려다보는 상하 각도와 카메라가 서 있는 자리는 그대로 둡니다.<br>
     * 호출하면 진행 중이던 카메라 이동과 2D·3D 시점 전환을 먼저 멈춥니다.<br>
     * 현재 방위 값을 0도까지 줄이는 방향으로 돌기 때문에 북쪽까지 늘 가까운 쪽으로 도는 것은 아닙니다.<br>
     * 지도 컨트롤러가 만들어진 뒤에 올바른 동작이 실행됩니다.
     *
     * @param {number} [duration=1000] 회전에 사용할 시간이며 ms 단위
     * @returns {Promise<void>} 회전을 마치거나 도중에 멈추면 완료되는 promise 객체
     */
    alignNorth(duration?: number): Promise<void>;
    /**
     * 특정 영역(BoundingBox) 으로 카메라를 조정하는 함수
     * @param {object} boundingBox 영역(BoundingBox) 정보
     * @param {object} boundingBox.min 영역의 min x, y, z, 4326 위경도 좌표계가 아닌 3857 world 좌표계입니다.
     * @param {object} boundingBox.max 영역의 max x, y, z  4326 위경도 좌표계가 아닌 3857 world 좌표계입니다.
     * @param {boolean} useFly 이동 시 애니메이션 사용 유무
     * @param {number} offsetZ 이동 시 카메라 타겟과의 거리
     * @param {number} leftrotate 이동 시 카메라 좌우 각도
     * @param {number} downrotate 이동 시 카메라 상하 각도
     */
    fitExtentToBoundingBox(boundingBox: {
        min: object;
        max: object;
    }, useFly: boolean, offsetZ: number, leftrotate?: number, downrotate?: number): DeferredPromise<boolean | void>;
    /**
     * 입력한 오브젝트 범위로 카메라를 조정하는 함수
     * @param {import('three').Object3D} object 이동할 오브젝트
     * @param {boolean} useFly 이동 시 애니메이션 사용 유무
     * @param {number} offsetZ 이동 시 카메라 타겟과의 거리
     * @param {number} leftrotate 이동 시 카메라 좌우 각도
     * @param {number} downrotate 이동 시 카메라 상하 각도
     */
    fitExtentToObject(object: three.Object3D, useFly: boolean, offsetZ: number, leftrotate?: number, downrotate?: number): void;
    refresh(): void;
    /**
     * 지도화면 이동 애니매이션 정지 함수
     */
    /** 영역 이동이 자체 요청을 취소하지 않고 기존 비행·모드 전환을 중단합니다. @ignore */
    _stopMapRegionMotion(): void;
    stopFly(): void;
    /**
     * 휠 줌 감도를 설정합니다.<br>
     * 입력값 자체는 검증하지 않으므로 호출 전에 유한한 양수인지 확인해야 합니다.<br>
     * 0·NaN은 감도 계산 시 기본값으로 대체되며, 음수·Infinity는 그대로 계산에 사용될 수 있습니다.
     * 따라서 0을 입력 비활성화 용도로 사용하지 않습니다.
     *
     * @param {number} [factor=1] 감도 배율. 생략하면 기본값 1로 복원합니다.
     * @returns {boolean} 값을 저장하면 true, 지도 컨트롤러 또는 getFactor가 없으면 변경 없이 false. true는 입력값의 유효성을 보장하지 않습니다.
     */
    setZoomSpeed(factor?: number): boolean;
    /**
     * 팬 이동 감도를 설정합니다.<br>
     * 입력값 자체는 검증하지 않으므로 호출 전에 유한한 양수인지 확인해야 합니다.<br>
     * 0·NaN은 감도 계산 시 기본값으로 대체되며, 음수·Infinity는 그대로 계산에 사용될 수 있습니다.
     * 따라서 0을 입력 비활성화 용도로 사용하지 않습니다.
     *
     * @param {number} [factor=1] 감도 배율. 생략하면 기본값 1로 복원합니다.
     * @returns {boolean} 값을 저장하면 true, 지도 컨트롤러 또는 getFactor가 없으면 변경 없이 false. true는 입력값의 유효성을 보장하지 않습니다.
     */
    setPanSpeed(factor?: number): boolean;
    /**
     * 공통 회전 감도를 설정합니다.<br>
     * 입력값 자체는 검증하지 않으므로 호출 전에 유한한 양수인지 확인해야 합니다.<br>
     * 0·NaN은 감도 계산 시 기본값으로 대체되며, 음수·Infinity는 그대로 계산에 사용될 수 있습니다.
     * 따라서 0을 입력 비활성화 용도로 사용하지 않습니다.
     *
     * @param {number} [factor=1] 감도 배율. 생략하면 기본값 1로 복원합니다.
     * @returns {boolean} 값을 저장하면 true, 지도 컨트롤러 또는 getFactor가 없으면 변경 없이 false. true는 입력값의 유효성을 보장하지 않습니다.
     */
    setRotateSpeed(factor?: number): boolean;
    /**
     * 수평 입력 회전 감도를 공통 회전 감도에 곱할 배율로 설정합니다.
     * 마우스·터치·회전 관성에 적용하며 각도 지정 및 자동 회전에는 적용하지 않습니다.<br>
     * 음수·NaN·Infinity·숫자가 아닌 값은 예외를 던지지 않고 false를 반환하며 기존 값을 유지합니다.<br>
     * 인자를 생략하면 해당 축만 1로 복원하며 공통 회전 감도와 다른 축의 감도는 유지합니다.
     *
     * @param {number} [factor=1] 유한한 0 이상 배율. 0이면 수평 입력 회전을 막습니다.
     * @returns {boolean} 적용하면 true, 잘못된 값이거나 지도 컨트롤러가 없으면 변경 없이 false
     */
    setRotateHorizontalSpeed(factor?: number): boolean;
    /**
     * 수직 입력 회전 감도를 기존 상하 회전량에 곱할 배율로 설정합니다.
     * 마우스·터치·회전 관성에 적용하며 각도 지정 및 자동 회전에는 적용하지 않습니다.<br>
     * 음수·NaN·Infinity·숫자가 아닌 값은 예외를 던지지 않고 false를 반환하며 기존 값을 유지합니다.<br>
     * 인자를 생략하면 해당 축만 1로 복원하며 공통 회전 감도와 다른 축의 감도는 유지합니다.
     *
     * @param {number} [factor=1] 유한한 0 이상 배율. 0이면 수직 입력 회전을 막습니다.
     * @returns {boolean} 적용하면 true, 잘못된 값이거나 지도 컨트롤러가 없으면 변경 없이 false
     */
    setRotateVerticalSpeed(factor?: number): boolean;
    getUseCollison(): boolean;
    setUseCollision(value: any): void;
    setFreePolarAngle(value: any): void;
    /**
     * GeOnDT for JS 버전정보 반환 함수
     * @returns {string} GeOnDT for JS 버전정보
     */
    getVersion(): string;
    /**
     * 지도화면의 domElement(canvas) 반환 함수
     * @returns {undefined | HTMLCanvasElement} canvas Element
     */
    getDomElement(): undefined | HTMLCanvasElement;
    setBackgroundColor(rgbString: any): boolean;
    /**
     * 2D 지도 모드 활성 여부를 반환하는 함수
     * @returns {boolean} 2D 지도 모드 활성 여부
     */
    is2DMode(): boolean;
    /**
     * 수직으로 내려다보는 현재 화면을 다른 지도에 전달할 수 있는 값으로 읽습니다.<br>
     * 기울어진 화면은 먼저 set2DMode()의 완료를 기다려 주세요. 조회 자체는 카메라를 움직이지 않습니다.
     * @returns {ViewState} 중심 경위도, 지상 해상도, 방향, 표시 크기와 네 모서리
     * @throws {Error} 표시 크기가 없거나 수직 시점의 지면 범위를 계산할 수 없는 경우
     * @example
     * await app.set2DMode();
     * const state = app.getViewState();
     */
    getViewState(): ViewState;
    /**
     * 지정한 중심을 수직으로 내려다보도록 카메라를 즉시 이동합니다.<br>
     * 2D 모드의 각도 고정을 풀어 이동 후 사용자가 지도를 기울일 수 있습니다.
     * 중심의 현재 지형 높이를 사용하며 아직 높이 자료가 없으면 0을 사용합니다.<br>
     * 대상 지도에 실제 표시 크기가 잡힌 뒤 호출하세요. 원본 화면 크기와 기기 픽셀 비율은 적용하지 않습니다.
     * @param {Pick<ViewState, 'center' | 'resolution'> & Partial<ViewState>} state 중심 경위도와 지상 해상도(m/CSS 픽셀)는 필수입니다. 방향을 생략하면 정북입니다.
     * @param {object} [options] 화면 복원 방법
     * @param {'resolution'|'extent'} [options.fit='resolution'] resolution은 중심 해상도를 유지합니다. extent는 같은 중심과 방향에서 corners 네 점이 모두 보이도록 배율을 맞춥니다.
     * @returns {Promise<void>} 카메라와 시야를 적용하고 갱신을 요청하면 완료됩니다. 타일 로딩은 기다리지 않습니다. 입력이 잘못되거나 지도 영역·거리·회전 제한을 벗어나면 거절됩니다.
     * @example
     * await app.setViewState({center: {lon: 126.924, lat: 37.522}, resolution: 2, rotation: 30});
     * const state = app.getViewState();
     * await app.setViewState(state, {fit: 'extent'});
     */
    setViewState(state: Pick<ViewState, "center" | "resolution"> & Partial<ViewState>, options?: {
        fit?: "resolution" | "extent";
    }): Promise<void>;
    /**
     * 화면을 2D 지도 모드로 전환하는 함수입니다.<br>
     * 2D 지도 모드에서는 카메라가 지면을 수직으로 내려다보는 시점(TopView)과 화면 위쪽이 북쪽을 향하는 방향으로 고정되어, 일반 2D 지도처럼 이동과 확대·축소만 할 수 있습니다.<br>
     * 전환은 고도각(위아래로 내려다보는 각도)과 방위각(나침반 방향)을 각각 0.5초 동안 회전시키는 애니메이션으로 진행되며, 회전이 끝난 뒤에 두 각도가 고정됩니다.<br>
     * 이미 2D 지도 모드이면 화면을 움직이지 않고 즉시 완료됩니다.<br>
     * 전환이 끝나기 전에 다른 모드 전환이나 카메라 이동 함수가 호출되면 이번 전환은 취소되며, 이때에도 2D 지도 모드 상태이면 각도 고정은 그대로 유지됩니다.
     *
     * @returns {Promise<void>} 전환 결과를 알리는 promise 객체입니다.<br>
     * 전환이 끝나면 값 없이 resolve()되고, 지도 조작 컨트롤이 준비되지 않았거나 전환이 취소되면 reject()됩니다.
     */
    set2DMode(): Promise<void>;
    /**
     * 화면을 3D 지도 모드로 전환하는 함수입니다.<br>
     * 2D 지도 모드에서 걸려 있던 고도각(위아래로 내려다보는 각도)과 방위각(나침반 방향) 고정을 해제하여, 사용자가 다시 화면을 기울이고 회전시킬 수 있게 합니다.<br>
     * 카메라는 지면을 수직으로 내려다보는 방향을 0도로 하는 기준에서 60도 기울인 기본 3D 시점으로 회전합니다.<br>
     * target을 입력하면 각도 해제와 함께 카메라가 그 좌표를 바라보도록 이동하며, 이때 현재 방위각과 카메라·목표 지점 사이의 거리는 그대로 유지됩니다.<br>
     * target 없이 호출했을 때 이미 3D 지도 모드이면 화면을 움직이지 않고 즉시 완료됩니다.<br>
     * 전환이 끝나기 전에 다른 모드 전환이나 카메라 이동 함수가 호출되면 이번 전환은 취소됩니다.
     *
     * @param {null|WorldPositionVector3} [target=null] 카메라가 바라볼 목표 좌표이며 월드 좌표(EPSG:3857)로 입력합니다.<br>
     * null을 입력하면 목표 좌표를 바꾸지 않고 카메라 각도만 3D 시점으로 되돌립니다.
     * @returns {Promise<void>} 전환 결과를 알리는 promise 객체입니다.<br>
     * 전환이 끝나면 target 지정 여부와 관계없이 값 없이 resolve()됩니다.<br>
     * 지도 조작 컨트롤이 준비되지 않았거나 전환이 취소되면 reject()됩니다.
     */
    set3DMode(target?: null | WorldPositionVector3): Promise<void>;
    /**
     * U3dApp에 레이어를 추가하는 함수
     *
     * @param {import('@union3d/3dLayer/U3dLayer').U3dLayer} layer 추가할 레이어 객체 (예: U3dImageXYZLayer, U3dHeightXYZLayer 등)
     * @returns {import('@union3d/3dLayer/U3dLayer').U3dLayer | undefined} 추가된 레이어 객체
     */
    addLayer(layer: U3dLayer): U3dLayer | undefined;
    shareLayer(layer: any): boolean;
    /**
     * U3dApp에 뷰를 추가하는 함수
     * @param {import('@U3dView').U3dView} view U3dView 객체
     * @returns {Promise<import('@U3dView').U3dView>} 추가가 끝난 시점의 Promise. 뷰가 아니거나 이미 추가된 뷰면 reject 됩니다
     *
     * @example
     * app.addView(view).then((added) => console.log(added));
     */
    addView(view: U3dView): Promise<U3dView>;
    /**
     * 카메라뷰 ID로 해당 뷰를 반환하는 함수
     * @param {string} id U3dView의 ID
     * @returns {import('@U3dView').U3dView} U3dView 객체
     */
    getViewById(id: string): U3dView;
    /**
     * 카메라 뷰(화면)를 삭제하는 함수
     * @param {import('@U3dView').U3dView} view 카메라뷰
     */
    removeView(view: U3dView): void;
    /**
     * 이름이 같은 카메라 뷰를 찾아 반환합니다.
     *
     * @param {string} viewName 찾을 카메라 뷰 이름
     * @returns {import('@U3dView').U3dView | undefined} 찾은 카메라 뷰
     *
     * @example
     * const view = app.findViewByName('mainView');
     */
    findViewByName(viewName: string): U3dView | undefined;
    /**
     * 화면에 추가된 카메라뷰를 모두 제거하는 함수
     */
    removeAllView(): void;
    /**
     * @deprecated
     * U3dApp에 광원뷰를 추가하는 함수
     * @param {import('@U3dViewLight').U3dViewLight} viewlight U3dViewLight 광원뷰
     * @ignore
     */
    addViewLight(viewlight: U3dViewLight): void;
    /**
     * @deprecated
     * 광원뷰의 ID로 해당 광원뷰를 반환하는 함수
     * @param {string} id U3dViewLight의 ID
     * @returns {import('@U3dViewLight').U3dViewLight} U3dViewLight 객체
     * @ignore
     */
    getViewLightById(id: string): U3dViewLight;
    /**
     * @deprecated
     * 광원뷰를 삭제하는 함수
     * @param {import('@U3dViewLight').U3dViewLight} viewLight U3dViewLight 객체
     * @ignore
     */
    removeViewLight(viewLight: U3dViewLight): void;
    /**
     * @deprecated
     * 화면에 추가된 광원뷰를 모두 제거하는 함수
     * @ignore
     */
    removeAllViewLight(): void;
    /**
     * 앱에 등록된 오버레이를 반환합니다.
     *
     * @returns {Array<import('@U3dOverlay').U3dOverlay>} 오버레이 목록
     *
     * @example
     * const overlays = app.getOverlayList();
     */
    getOverlayList(): Array<U3dOverlay>;
    /**
     * 앱에 등록된 카메라 뷰를 반환합니다.
     *
     * @returns {Array<import('@U3dView').U3dView>} 카메라 뷰 목록
     *
     * @example
     * const views = app.getViewList();
     */
    getViewList(): Array<U3dView>;
    /**
     * 앱에 등록된 광원을 반환합니다.
     *
     * @returns {Array<import('@USpotLight').USpotLight>} 광원 목록
     *
     * @example
     * const lights = app.getLightList();
     */
    getLightList(): Array<USpotLight>;
    /**
     * 광원을 추가합니다.
     * @param {import('@USpotLight').USpotLight} light USpotLight (광원)
     */
    addLight(light: USpotLight): void;
    /**
     * 광원을 삭제하는 함수
     * @param {import('@USpotLight').USpotLight} light 광원
     */
    removeLight(light: USpotLight): void;
    /**
     * 이름이 같은 광원을 찾아 반환합니다.
     *
     * @param {string} lightName 찾을 광원 이름
     * @returns {import('@USpotLight').USpotLight | undefined} 찾은 광원
     *
     * @example
     * const light = app.findLightByName('mainLight');
     */
    findLightByName(lightName: string): USpotLight | undefined;
    /**
     * 화면에 추가된 광원을 모두 제거하는 함수
     */
    removeAllLight(): void;
    /**
     * 지정한 위치에 HTML 오버레이를 만들어 화면에 추가합니다.
     *
     * @param {string | HTMLElement} html 화면에 표시할 HTML
     * @param {import('@U3dOverlay').U3dOverlayCO} option 오버레이 설정
     * @param {GeoPosition} option.position 표시할 위치
     * @param {string} [option.uuid] 오버레이 ID
     * @param {boolean} [option.useanchor] 앵커 사용 여부
     * @param {Array<number>} [option.anchor] 앵커 위치
     * @param {{ x: number; y: number; }} [option.balloon] 말풍선 꼭지점 위치
     * @returns {import('@U3dOverlay').U3dOverlay | undefined} 생성된 오버레이
     *
     * @example
const overlay = app.createOverlay('<div>서울</div>', {
    position: {x: 126.97, y: 37.56, z: 0}
});
     */
    createOverlay(html: string | HTMLElement, option: U3dOverlayCO): U3dOverlay | undefined;
    /**
     * U3dApp에 오버레이를 추가하는 함수
     * @param {import('@U3dOverlay').U3dOverlay} overlay U3dOverlay 객체
     */
    addOverlay(overlay: U3dOverlay): void;
    /**
     * 오버레이의 ID로 해당 오버레이를 반환하는 함수
     * @param {string} id U3dOverlay의 ID
     * @returns {import('@U3dOverlay').U3dOverlay} U3dOverlay 객체
     */
    getOverlayById(id: string): U3dOverlay;
    /**
     * 오버레이를 삭제하는 함수
     * @param {import('@U3dOverlay').U3dOverlay} overlay U3dOverlay 객체
     */
    removeOverlay(overlay: U3dOverlay): void;
    /**
     * 화면에 추가된 오버레이를 모두 제거하는 함수
     */
    removeAllOverlay(): void;
    /**
     * 설정된 홈 위치로 이동합니다. 이동 Promise를 반환하지 않으며 비동기 실패는 오류 로그에 기록합니다.
     *
     * @param {number} [duration] 홈 위치로 이동 시 애니메이션 시간(ms)
     */
    goToHome(duration?: number): void;
    /**
     * 등록된 canvas에 click 동작을 실행하는 함수
     * @param {import('@U3dMouseEvent').U3dMouseEvent} u3dMouseEvent 마우스 이벤트 정보 객체
     */
    click(u3dMouseEvent: U3dMouseEvent): void;
    /**
     * 등록된 canvas에 double click 동작을 실행하는 함수
     * @param {import('@U3dMouseEvent').U3dMouseEvent} u3dMouseEvent 마우스 이벤트 정보 객체
     */
    dbclick(u3dMouseEvent: U3dMouseEvent): void;
    /**
     * map control 이동 완료 시에 이벤트 등록 함수
     * @param {Function} listener 이동 완료 후 이벤트 등록 함수
     * @param {boolean} once 한번만 실행 여부
     * @param {string} name 이벤트 등록시 설정할 이름
     */
    onFlyEnd(listener: Function, once: boolean, name: string): void;
    /**
     * map control 이동 완료 시에 이벤트 제거 함수
     * @param  {Function} listener 이동 완료 후 등록된 이벤트 제거 함수
     */
    offFlyEnd(listener: Function): void;
    /**
     * 월드 좌표(EPSG:3857)의 투영 높이를 반환합니다.
     * Raycaster를 사용하는 정밀 조회는 기본 조회보다 처리 비용이 큽니다.
     *
     * @param {WorldPosition} world 월드 좌표
     * @param {boolean} [useRaycaster=false] Raycaster를 사용하는 정밀 높이 조회 여부
     * @param {Partial<{ useCache: boolean }>} [options={}] 근접 좌표 높이 캐시 설정
     * @returns {number} 투영 높이 또는 지형 자료 없음 값
     */
    getRenderHeightAtPoint(world: WorldPosition, useRaycaster?: boolean, options?: Partial<{
        useCache: boolean;
    }>): number;
    /**
     * 월드 좌표(EPSG:3857)의 높이를 미터 단위로 반환합니다.
     * Raycaster를 사용하는 정밀 조회는 기본 조회보다 처리 비용이 큽니다.
     *
     * @param {WorldPosition} world 월드 좌표
     * @param {boolean} [useRaycaster=false] Raycaster를 사용하는 정밀 높이 조회 여부
     * @param {Partial<{ useCache: boolean }>} [options={}] 근접 좌표 높이 캐시 설정
     * @returns {number} 미터 높이 또는 지형 자료 없음 값
     */
    getHeightAtPoint(world: WorldPosition, useRaycaster?: boolean, options?: Partial<{
        useCache: boolean;
    }>): number;
    /**
     * 입력받은 위경도 좌표의 높이(고도m)값을 리턴해주는 함수
     * @param {GeoPosition} geo 위경도 좌표
     * @param {boolean} [useRaycaster=false] Raycaster를 사용하여 높이를 정밀하게 측정할건지의 여부, 사용시 API 성능이 떨어질 수 있습니다.
     * @returns {number} 고도값
     */
    getHeightAtGeographicPoint(geo: GeoPosition, useRaycaster?: boolean): number;
    /**
     * 화면에서 선택한 위치와 만나는 3D 객체를 찾습니다. <br>
     * 카메라에 보이는 범위(절두체) 안에 있는 객체만 검색 대상으로 삼습니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent | MouseEvent | import('three').Vector3 | {normalizedX: number | undefined, normalizedY: number | undefined}} e 화면 위치 정보.
     * @param {boolean} [onlyTerrain=true] 지형에서만 찾을지 여부. `false`면 모델·사용자 레이어까지 함께 찾습니다
     * @param {boolean} [recursive] 각 객체의 하위 객체까지 파고들어 찾을지 여부
     * @returns {Array<import('three').Intersection<import('three').Object3D>>} 광선과 만난 객체 목록
     *
     * @example
     * const intersects = app.intersectInFrustum(event);
     * if (intersects.length > 0) console.log(intersects[0].object.name);
     */
    intersectInFrustum(e: U3dMouseEvent | MouseEvent | three.Vector3 | {
        normalizedX: number | undefined;
        normalizedY: number | undefined;
    }, onlyTerrain?: boolean, recursive?: boolean): Array<three.Intersection<three.Object3D>>;
    /**
     * 시작점과 방향을 지정해 광선을 쏘고, 그 광선과 만나는 3D 객체를 찾습니다.
     *
     * @param {WorldPositionVector3} position 광선 시작점 (월드 좌표, EPSG:3857)
     * @param {import('three').Vector3} direction 광선 방향 벡터
     * @param {boolean} [onlyTerrain] 지형에서만 찾을지 여부. `false`면 모델·사용자 레이어까지 함께 찾습니다
     * @param {boolean} [recursive] 각 객체의 하위 객체까지 파고들어 찾을지 여부
     * @returns {Array<import('three').Intersection<import('three').Object3D>>} 광선과 만난 객체 목록
     *
     * @ignore
     */
    intersect_(position: WorldPositionVector3, direction: three.Vector3, onlyTerrain?: boolean, recursive?: boolean): Array<three.Intersection<three.Object3D>>;
    /**
     * 지정한 검색 대상 안에서 3D 객체를 찾습니다. <br>
     * 마우스 이벤트를 넘기면 카메라에서 화면 위치를 향해 광선을 쏘고, 월드 좌표를 넘기면 그 지점의 상공에서 지면을 향해 수직으로 광선을 쏩니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent | MouseEvent | import('three').Vector3 | {normalizedX: number | undefined, normalizedY: number | undefined}} e 화면 위치 정보 또는 월드 좌표 (EPSG:3857)
     * @param {Array<import('three').Object3D>} scenes 검색 대상 목록. 레이어의 Scene뿐 아니라 개별 3D 객체도 넣을 수 있습니다
     * @param {boolean} [recursive] 각 대상의 하위 객체까지 파고들어 찾을지 여부
     * @param {URaycasterCO} [params] 검색 옵션 (보이지 않는 객체 포함 여부, 정밀도 등)
     * @returns {Array<import('three').Intersection<import('three').Object3D>>} 광선과 만난 객체 목록
     *
     * @example
     * const intersects = app.intersectFromScene(event, [layer.getScene()]);
     */
    intersectFromScene(e: U3dMouseEvent | MouseEvent | three.Vector3 | {
        normalizedX: number | undefined;
        normalizedY: number | undefined;
    }, scenes: Array<three.Object3D>, recursive?: boolean, params?: URaycasterCO): Array<three.Intersection<three.Object3D>>;
    /**
     * 화면에서 선택한 위치와 만나는 3D 객체를 찾습니다. <br>
     * 카메라에서 선택 지점을 향해 광선을 쏘아, 그 광선이 지나는 객체를 모두 찾습니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent | MouseEvent | import('three').Vector3 | {normalizedX: number | undefined, normalizedY: number | undefined}} e 화면 위치 정보
     * @param {boolean} [onlyTerrain=false] 지형에서만 찾을지 여부. `true`면 건물·시설물 같은 모델을 무시하고 지표면만 찾습니다
     * @param {boolean} [recursive=true] 각 객체의 하위 객체까지 파고들어 찾을지 여부
     * @param {import('@UScene').UScene | Array<import('@UScene').UScene>} [appendScenes] 기본 검색 대상에 더해서 함께 검색할 Scene
     * @param {URaycasterCO} [params] 검색 옵션 (보이지 않는 객체 포함 여부, 정밀도 등)
     * @returns {Array<import('three').Intersection<import('three').Object3D>>} 광선과 만난 객체 목록
     *
     * @example
     * const intersects = app.intersectAtPixel(event, true);
     *
     * @example
     * app.on('click', (e) => {
     *     const intersects = app.intersectAtPixel(e);
     *     if (intersects.length > 0) console.log(intersects[0].object.name);
     * });
     */
    intersectAtPixel(e: U3dMouseEvent | MouseEvent | three.Vector3 | {
        normalizedX: number | undefined;
        normalizedY: number | undefined;
    }, onlyTerrain?: boolean, recursive?: boolean, appendScenes?: UScene | Array<UScene>, params?: URaycasterCO): Array<three.Intersection<three.Object3D>>;
    /**
     * 지정한 월드 좌표 지점의 상공에서 지면을 향해 수직으로 광선을 쏘아, 그 아래에 있는 3D 객체를 찾습니다.
     *
     * @param {WorldPositionVector3} vec3 검색할 월드 좌표 (EPSG:3857)
     * @param {boolean} [onlyTerrain] 지형에서만 찾을지 여부. `true`면 지표면만 찾습니다
     * @param {boolean} [recursive] 각 객체의 하위 객체까지 파고들어 찾을지 여부
     * @param {import('@UScene').UScene | Array<import('@UScene').UScene>} [appendScenes] 기본 검색 대상에 더해서 함께 검색할 Scene
     * @param {URaycasterCO} [params] 검색 옵션 (보이지 않는 객체 포함 여부, 정밀도 등)
     * @returns {Array<import('three').Intersection<import('three').Object3D>>} 광선과 만난 객체 목록
     *
     * @ignore
     */
    intersectAtVector3_(vec3: WorldPositionVector3, onlyTerrain?: boolean, recursive?: boolean, appendScenes?: UScene | Array<UScene>, params?: URaycasterCO): Array<three.Intersection<three.Object3D>>;
    /**
     * 지정한 월드 좌표와 그 주변 범위를 격자로 훑어, 그 자리에 있는 객체를 찾습니다. <br>
     * 중심에서 `gapPixel`만큼 떨어진 범위를 1단위 간격으로 이동하며 좌표마다 광선을 쏘고, 결과에서 같은 객체는 한 번만 남깁니다.
     *
     * @param {WorldPositionVector3} world 검색할 월드 좌표 (EPSG:3857)
     * @param {number} [gapPixel=5] 중심에서 상하좌우로 훑을 범위. 픽셀이 아니라 월드 좌표 단위입니다
     * @param {boolean} [closedobject=false] `true`면 찾은 객체 목록 대신 교차점 좌표 하나만 반환합니다
     * @param {import('@UScene').UScene | Array<import('@UScene').UScene> | null} [scenes] 검색 대상 Scene 목록. 넘기지 않으면 모델·지형 레이어 전체에서 찾습니다
     * @returns {Array<import('three').Intersection<import('three').Object3D>> | WorldPositionVector3 | undefined} 중복을 제거한 객체 목록. `closedobject`가 `true`면 처음 만난 교차점 좌표이며, 만나는 객체가 없으면 `undefined`
     *
     * @example
     * const intersects = app.intersectModelAtWorldPoint(world, 3);
     */
    intersectModelAtWorldPoint(world: WorldPositionVector3, gapPixel?: number, closedobject?: boolean, scenes?: UScene | Array<UScene> | null): Array<three.Intersection<three.Object3D>> | WorldPositionVector3 | undefined;
    /**
     * 지정한 위경도 좌표와 그 주변 범위를 격자로 훑어, 그 자리에 있는 객체를 찾습니다. <br>
     * 넘긴 위경도를 월드 좌표로 변환한 뒤 검색합니다.
     *
     * @param {GeoPosition} geo 검색할 위경도 좌표 (EPSG:4326)
     * @param {number} [gapPixel] 중심에서 상하좌우로 훑을 범위. 픽셀이 아니라 월드 좌표 단위이며, 넘기지 않으면 `5`가 적용됩니다
     * @param {boolean} [closedobject=false] `true`면 찾은 객체 목록 대신 교차점 좌표 하나만 반환합니다
     * @param {import('@UScene').UScene | Array<import('@UScene').UScene> | null} [scenes] 검색 대상 Scene 목록. 넘기지 않으면 모델·지형 레이어 전체에서 찾습니다
     * @returns {Array<import('three').Intersection<import('three').Object3D>> | WorldPositionVector3 | undefined} 중복을 제거한 객체 목록. `closedobject`가 `true`면 처음 만난 교차점 좌표이며, 만나는 객체가 없으면 `undefined`
     *
     * @example
     * const intersects = app.intersectModelAtGeographicPoint({x: 126.9393, y: 37.5194}, 3);
     */
    intersectModelAtGeographicPoint(geo: GeoPosition, gapPixel?: number, closedobject?: boolean, scenes?: UScene | Array<UScene> | null): Array<three.Intersection<three.Object3D>> | WorldPositionVector3 | undefined;
    /**
     * 화면에서 선택한 위치가 3D 공간의 어느 지점인지 좌표로 반환합니다. <br>
     * 카메라에서 선택 지점을 향해 광선을 쏘아, 가장 가까운 교차 지점의 좌표를 반환합니다. 만나는 객체가 없으면 `undefined`를 반환합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent | MouseEvent | import('three').Vector3 | {normalizedX: number | undefined, normalizedY: number | undefined}} e 화면 위치 정보
     * @param {boolean} [onlyTerrain] 지형만 체크할지 여부. `true`면 건물·시설물 같은 모델을 무시하고 지표면에 닿는 좌표만 구합니다
     * @param {boolean} [recursive] 각 객체의 하위 객체까지 파고들어 찾을지 여부
     * @param {Array<import('@UScene').UScene> | import('@UScene').UScene} [scenes] 기본 검색 대상에 더해서 함께 검색할 Scene
     * @returns {WorldPositionVector3} 가장 가까운 교차점의 월드 좌표 (EPSG:3857)
     *
     * @example
     * app.on('click', (e) => {
     *     const world = app.closestPointAtPixel(e, true);
     *     if (!world) return;
     *     const lonlat = app.vector3ToGeoGraphic(world);
     * });
     */
    closestPointAtPixel(e: U3dMouseEvent | MouseEvent | three.Vector3 | {
        normalizedX: number | undefined;
        normalizedY: number | undefined;
    }, onlyTerrain?: boolean, recursive?: boolean, scenes?: Array<UScene> | UScene): WorldPositionVector3;
    /**
     * 지정한 월드 좌표의 상공에서 지면을 향해 수직으로 광선을 쏘아, 처음 닿는 지점의 좌표를 반환합니다. <br>
     * 만나는 객체가 없으면 `undefined`를 반환합니다.
     *
     * @param {WorldPositionVector3} vec3 검색할 월드 좌표 (EPSG:3857)
     * @param {boolean} [onlyTerrain] 지형만 체크할지 여부. `true`면 지표면 높이만 구합니다
     * @param {boolean} [recursive] 각 객체의 하위 객체까지 파고들어 찾을지 여부
     * @param {import('@UScene').UScene | Array<import('@UScene').UScene>} [scenes] 기본 검색 대상에 더해서 함께 검색할 Scene
     * @returns {WorldPositionVector3} 처음 닿은 지점의 월드 좌표 (EPSG:3857)
     *
     * @ignore
     */
    closestPointAtVector3_(vec3: WorldPositionVector3, onlyTerrain?: boolean, recursive?: boolean, scenes?: UScene | Array<UScene>): WorldPositionVector3;
    /**
     * 지정한 위경도 지점의 상공에서 지면을 향해 수직으로 광선을 쏘아, 처음 닿는 지점의 좌표를 반환합니다. <br>
     * 넘긴 위경도를 월드 좌표로 변환한 뒤 검색하며, 만나는 객체가 없으면 `undefined`를 반환합니다.
     *
     * @param {GeoPosition} position 검색할 위경도 좌표 (EPSG:4326)
     * @param {boolean} [onlyTerrain] 지형만 체크할지 여부. `true`면 건물·시설물을 무시하고 지표면 높이만 구합니다
     * @param {boolean} [recursive] 각 객체의 하위 객체까지 파고들어 찾을지 여부
     * @returns {WorldPositionVector3} 처음 닿은 지점의 월드 좌표 (EPSG:3857)
     *
     * @example
     * const world = app.closestPointAtGeographic({x: 126.9393, y: 37.5194}, true);
     * if (world) console.log(world.z);
     */
    closestPointAtGeographic(position: GeoPosition, onlyTerrain?: boolean, recursive?: boolean): WorldPositionVector3;
    /**
     * 마우스 좌표를 위경도 좌표로 반환하는 함수
     * @param {import('@U3dMouseEvent').U3dMouseEvent} event 마우스 이벤트 결과값 객체
     * @returns {GeoPosition} 위경도 좌표
     */
    getMouseToGeographic(event: U3dMouseEvent): GeoPosition;
    /**
     * 픽셀좌표(화면좌표)를 3D좌표로 변환하는 함수. <br>
     * 교차 검색(intersect)를 통해 픽셀좌표(화면좌표)를 3D좌표로 변환합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e GeOnDT 마우스 이벤트 객체
     * @param {boolean} onlyTerrain 지형만 검색할지 여부(false이면 장면의 모델도 포함)
     * @param {boolean} recursive 교차 검색 시 자식 Object까지 포함할지 여부
     * @returns {WorldPosition} 3D좌표
     */
    pixelToVector3(e: U3dMouseEvent, onlyTerrain: boolean, recursive: boolean): WorldPosition;
    /**
     * 픽셀좌표(화면좌표)를 위경도좌표로 변환하는 함수.<br>
     * 교차 검색(intersect)를 통해 픽셀좌표(화면좌표)를 위경도좌표로 변환한다.
     * @param {import('@U3dMouseEvent').U3dMouseEvent | MouseEvent} e GeOnDT 마우스 이벤트 객체
     * @param {boolean} onlyTerrain 교차 검색 지형만 대상으로 할 것인지 여부. false면 씬에 추가된 모델까지 포함한다.
     * @param {boolean} recursive 교차 검색 시 자식 Object까지 포함할지 여부
     * @returns {GeoPosition} 위경도좌표
     */
    pixelToGeographic(e: U3dMouseEvent | MouseEvent, onlyTerrain: boolean, recursive: boolean): GeoPosition;
    /**
     * 3D 월드 좌표를 픽셀 좌표(화면 좌표)로 변환하는 함수입니다.
     * @param {WorldPositionVector3} vec3 3D 월드 좌표 (EPSG:3857)
     * @returns {import('three').Vector2Like} 픽셀 좌표 (화면 좌표) {x: number, y: number}
     */
    vector3ToPixel(vec3: WorldPositionVector3): three.Vector2Like;
    /**
     * 웹 메르카토르(Web Mercator) 월드 좌표(EPSG:3857)를 WGS84 위경도 좌표계(EPSG:4326)로 변환합니다.<br>
     * 반환 객체의 x는 경도(도), y는 위도(도), z는 지면으로부터의 실제 높이(미터)입니다.<br>
     * 입력 z는 월드 좌표(EPSG:3857)의 z 값이며 위도별 축척을 곱해 실제 높이(미터)로 환산합니다.<br>
     * vec3가 undefined이거나 null이면 변환을 건너뛰고 x·y·z가 모두 0인 벡터를 반환합니다.<br>
     * 이 반환값은 경도 0도·위도 0도 지점과 구분되지 않으므로, 두 경우를 구분해야 하면 호출 전에 vec3가 있는지 확인하십시오.
     *
     * @param {WorldPosition | undefined} vec3 변환할 웹 메르카토르(Web Mercator) 월드 좌표(EPSG:3857) 위치입니다.
     * @returns {GeoPositionVector3} 변환한 WGS84 위경도 좌표계(EPSG:4326) 위치이며, 지도 API나 서버처럼 위경도를 받는 대상에 넘길 때 사용합니다.
     */
    vector3ToGeoGraphic(vec3: WorldPosition | undefined): GeoPositionVector3;
    /**
     * WGS84 위경도 좌표계(EPSG:4326)를 웹 메르카토르(Web Mercator) 월드 좌표(EPSG:3857)로 변환합니다.<br>
     * 입력 x는 경도(도), y는 위도(도), z는 지면으로부터의 실제 높이(미터)입니다.<br>
     * z를 생략하거나 0을 넣으면 높이 0으로 처리합니다.<br>
     * 반환 객체의 x·y는 미터 단위 월드 좌표(EPSG:3857)이고, z는 입력 높이를 위도별 축척으로 나눠 환산한 월드 좌표(EPSG:3857)의 z 값이므로 입력한 미터 값과 같지 않습니다.
     *
     * @param {GeoPosition} position 변환할 WGS84 위경도 좌표계(EPSG:4326) 위치이며, 값을 넘기지 않으면 오류가 발생하므로 반드시 전달하십시오.
     * @returns {WorldPositionVector3} 변환한 웹 메르카토르(Web Mercator) 월드 좌표(EPSG:3857) 위치이며, 3D 장면에 객체를 배치하거나 거리를 계산할 때 사용합니다.
     */
    geographicToVector3(position: GeoPosition): WorldPositionVector3;
    /**
     * 위경도 좌표를 픽셀 좌표(화면 좌표)로 변환하는 함수
     * @param {GeoPosition} position 위경도 좌표
     * @returns {{x: number, y: number}} 픽셀 좌표 (x, y)
     */
    geographicToPixel(position: GeoPosition): {
        x: number;
        y: number;
    };
    /**
     * 카메라 줌, 패닝, 회전속도(factor)를 지면과의 거리에 따라 자동으로 변경하는 기능 사용여부 설정 함수
     *
     * @param {boolean} [use=true] 기능 사용여부
     */
    setAutoSpeed(use?: boolean): void;
    /**
     * U3dApp 데이터 변경 시간을 갱신합니다.
     *
     * @example
     * app.updateData();
     */
    updateData(): void;
    /**
     * 현재 앱의 카메라 움직임을 다른 앱의 카메라에 동기화합니다.
     *
     * @param {U3dApp} app 카메라를 함께 움직일 앱
     * @param {number} [reactiveOffset] 카메라 거리 배율
     * @returns {string | null | undefined} 동기화 해제에 사용할 이벤트 ID
     *
     * @example
     * const syncId = app1.syncCamera(app2);
     * app1.unkey('change', syncId);
     */
    syncCamera(app: U3dApp, reactiveOffset?: number): string | null | undefined;
    /**
     * 건물 지우기 등록 함수 입력받은 데이터에 제거할 건물을 등록합니다.
     *
     * @param {Array<KeyValue> | KeyValue} data 건물 지우기 데이터 배열 또는 오브젝트 (Object 구성 {layer : 레이어이름, uid : 유니크아이디})
     */
    registerRemoveModel(data: Array<KeyValue> | KeyValue): void;
    /**
     * 건물 지우기 등록 함수
     * 입력받은 데이터에 제거할 건물을 등록삭제한다.
     * @param {Array<KeyValue> | KeyValue} data 건물 지우기 데이터 배열 또는 오브젝트 (Object 구성 {layer : 레이어이름, uid : 유니크아이디})
     */
    deleteRemoveModel(data: Array<KeyValue> | KeyValue): void;
    /**
     * 건물 지우기 함수
     * 입력받은 데이터에 해당하는 건물을 제거한다.
     * @param {Array<KeyValue> | KeyValue} data 건물 지우기 데이터 배열 또는 오브젝트 (Object 구성 {layer : 레이어이름, uid : 유니크아이디})
     */
    removeModel(data: Array<KeyValue> | KeyValue): void;
    /**
     * 건물 지우기 내역을 모두 취소하고, 지워진 건물을 가시화 하는 함수.
     */
    cancelAllRemoveModel(): void;
    /**
     * 입력받은 레이어의 UniqueId를 가진 건물을 다시 가시화 하는 함수
     * @param {string} layerName 레이어 이름
     * @param {string|number} uid 건물 UniqueId
     */
    cancelRemoveModel(layerName: string, uid: string | number, autoSave: any): void;
    /**
     * 지워진 건물 목록을 반환 하는 함수
     * @returns {Array<KeyValue>} 지워진 건물 목록 배열
     */
    getRemovedModelList(): Array<KeyValue>;
    /**
     * 레이어 이름과 id를 입력 받아 지워진 건물에 정보를 반환하는 함수
     * @param {string} layerName 레이어 이름
     * @param {string} uid 대상 uid
     * @returns {object} 지워진 건물 정보
     */
    getRemovedModel(layerName: string, uid: string): object;
    /**
     * 지도화면 제어(이동(Pan), 줌(ZoomIn-ZoomOut), 회전(Rotation)) 함수
     * @param {boolean} [bool=true] 지도화면 제어 유무
     */
    disableCameraMove(bool?: boolean): void;
    /**
     * 지도화면 줌(확대/축소) 제어 함수
     * @param {boolean} [bool=true] 지도화면 줌(확대/축소) 제어 유무
     */
    disableCameraZoom(bool?: boolean): void;
    /**
     * 지도화면 이동(Pan) 제어 함수
     * @param {boolean} [bool=true] 지도화면 이동(Pan) 제어 유무
     */
    disableCameraPan(bool?: boolean): void;
    /**
     * 지도화면 회전(Rotation) 제어 함수
     * @param {boolean} [bool=true] 지도화면 회전(Rotation) 제어 유무
     */
    disableCameraRotate(bool?: boolean): void;
    /**
     * 화면 중앙이 바라보는 지점을 중심으로 카메라를 위아래로 돌려 시점의 기울기를 바꿉니다.<br>
     * 목표 각도를 지정하는 것이 아니라 현재 각도에 넘긴 값을 더하며, setCameraPosition()의 downrotate와 같은 기준의 각도입니다.<br>
     * 양수를 넘기면 카메라가 그 지점 주위를 따라 아래로 내려와 수직으로 내려다보던 시점이 수평에 가까워집니다.<br>
     * 음수를 넘기면 반대로 카메라가 올라가 더 내려다보는 시점이 됩니다.<br>
     * 더한 결과는 지도 컨트롤러에 설정된 상하 회전 허용 범위 안으로 잘리며, 기본 범위는 0.1도부터 85도까지입니다.<br>
     * 애니메이션 없이 곧바로 화면에 반영합니다.<br>
     * 지도 컨트롤러가 만들어진 뒤에 올바른 동작이 실행됩니다.
     *
     * @param {number} value 현재 상하 각도에 더할 회전량이며 isDegree에 따라 degree 또는 radian으로 해석
     * @param {boolean} [isDegree=true] 참이면 value를 degree로, 거짓이면 radian으로 해석
     */
    setCameraDownRotate(value: number, isDegree?: boolean): void;
    /**
     * 화면 중앙이 바라보는 지점을 중심으로 카메라를 좌우로 돌려 지도의 방위를 바꿉니다.<br>
     * 목표 각도를 지정하는 것이 아니라 현재 방위 각도에 넘긴 값을 더하며, setCameraPosition()의 leftrotate와 같은 기준의 각도입니다.<br>
     * 양수를 넘기면 시선이 왼쪽으로 돌아 북쪽을 보고 있었다면 서쪽 방향을 향하고, 음수를 넘기면 그 반대쪽으로 돌아갑니다.<br>
     * 상하 회전과 달리 좌우 회전에는 기본적으로 허용 범위 제한이 없어 넘긴 값이 잘리지 않고 그대로 적용됩니다.<br>
     * 애니메이션 없이 곧바로 화면에 반영합니다.<br>
     * 지도 컨트롤러가 만들어진 뒤에 올바른 동작이 실행됩니다.
     *
     * @param {number} value 현재 방위 각도에 더할 회전량이며 isDegree에 따라 degree 또는 radian으로 해석
     * @param {boolean} [isDegree=true] 참이면 value를 degree로, 거짓이면 radian으로 해석
     */
    setCameraLeftRotate(value: number, isDegree?: boolean): void;
    /**
     * @description 카메라의 출력 최소거리와 최대거리를 설정하는 함수
     * @param {Number} min 카메라의 출력 최소거리
     * @param {Number} max 카메라의 출력 최대거리
     */
    setCameraLimitDistance(min: number, max: number): void;
    /**
     * 현재 지도 영역의 기본 카메라 거리 제한으로 복원합니다.
     * @returns {void}
     */
    resetCameraLimitDistance(): void;
    /**
     * UMapcontrol의 충돌계수(collisionFactor)를 설정하는 함수
     * @param {number} factor 충돌계수 (ex:2)
     */
    setCollisionFactor(factor: number): void;
    /**
     * UMapcontrol의 충돌계수(collisionFactor)를 반환하는 함수
     * @returns {number} 충돌계수 (ex:2)
     */
    getCollisionFactor(): number;
    editedMesh(mesh: any, editedEvent: any): void;
    /**
     * 사용자가 선택(클릭)한 USpotLight 반환하는 함수
     * @param {import('@U3dMouseEvent').U3dMouseEvent | MouseEvent} e 사용자 이벤트 (click, mouseover 등)
     * @returns {import('@USpotLight').USpotLight | undefined} 사용자가 선택한 USpotLight. 선택된 광원이 없으면 `undefined`
     *
     * @example
     * app.on('click', (e) => {
     *     const light = app.getLightdIsSelected(e);
     *     if (light) console.log(light.getId());
     * });
     */
    getLightdIsSelected(e: U3dMouseEvent | MouseEvent): USpotLight | undefined;
    /**
     * 사용자가 선택(클릭)한 U3dView를 반환하는 함수
     * @param {import('@U3dMouseEvent').U3dMouseEvent | MouseEvent} e 사용자 이벤트 (click, mouseover 등)
     * @returns {import('@union3d/view/U3dView').U3dView | undefined} 사용자가 선택한 U3dView. 선택된 뷰가 없으면 `undefined`
     *
     * @example
     * app.on('click', (e) => {
     *     const view = app.getViewIsSelected(e);
     *     if (view) console.log(view.getId());
     * });
     */
    getViewIsSelected(e: U3dMouseEvent | MouseEvent): U3dView | undefined;
    /**
     * 각도 값을 라디안 값으로 변환합니다.
     *
     * @param {Degree} degree 각도 값
     * @returns {Radian | undefined} 변환된 라디안 값
     *
     * @example
     * const radian = app.setDegreeToRadian(180);
     */
    setDegreeToRadian(degree: Degree): Radian | undefined;
    /**
     * 라디안 값을 각도 값으로 변환합니다.
     *
     * @param {Radian} radian 라디안 값
     * @returns {Degree | undefined} 변환된 각도 값
     *
     * @example
     * const degree = app.setRadianToDegree(Math.PI);
     */
    setRadianToDegree(radian: Radian): Degree | undefined;
    /**
     * 지면 그림자 출력 레벨를 리턴하는 함수
     * @returns {number} 지면 그림자 출력 레벨 (기본값 13)
     */
    getTerrainShadowLevel(): number;
    /**
     * 지면 그림자 출력 레벨을 설정하는 함수
     * @param {number} [terrainShadowLevel=13] 지면 그림자 출력 레벨 설정 값
     */
    setTerrainShadowLevel(terrainShadowLevel?: number): void;
    /**
     * 향상된 지면처리 여부를 반환하는 함수
     * @returns {string} 향상된 지면처리 여부
     */
    getImproveLevel(): string;
    /**
     * 현재 지면 처리 품질 단계를 반환합니다.
     *
     * @returns {number} 품질 단계 값 (none `0`, low `1`, medium `2`, high `3`, ultra `4`)
     *
     * @example
     * app.setImproveValue('high');
     * const level = app.getImproveValue(); // 3
     */
    getImproveValue(): number;
    /**
     * 지면 처리 품질 단계를 설정합니다.
     *
     * @param {string} value 품질 단계 이름
     *
     * @example
     * app.setImproveValue('high');
     */
    setImproveValue(value: string): void;
    #private;
}

/**
     * UDEF.MAP_REGION의 문자열 값으로 정의한 지도 영역입니다. CUSTOM은 사용자 타일 범위입니다.
     */
    type MapRegion = typeof UDEF.MAP_REGION[keyof typeof UDEF.MAP_REGION];

/**
     * 런타임 지도 영역의 시점입니다. WGS84 도와 EPSG:3857 거리입니다. 생략한 항목은 현재 시점을 사용하며 좌표를 지정하면 타깃 Z는 0입니다.
     */
    type MapRegionView = {
        /**
         * 경도(-180~180도)
         */
        longitude?: number;
        /**
         * 위도(약 -85.05112878~85.05112878도)
         */
        latitude?: number;
        /**
         * 타깃과 카메라 거리(양의 월드 미터)
         */
        distance?: number;
        /**
         * 북쪽 0도, 양수는 서쪽 회전. 수직 시점에서도 화면 방향을 유지하며 생략하면 현재 방위각을 사용
         */
        heading?: number;
        /**
         * 수직 하향 0도, 수평 90도(0~180도). 현재 모드의 회전 제한이 우선하며 0이 허용되면 수직을 유지
         */
        pitch?: number;
    };

/**
     * 런타임 지도 영역 전환 옵션입니다.
     */
    type MapRegionTransitionOptions = {
        /**
         * custom 타일 범위. 생략하면 마지막 custom 범위, 저장된 범위가 없으면 기본 타일(27,19,5)을 사용
         */
        targetrectopt?: TargetRectOption;
        /**
         * 사전 등록된 배경 이미지 레이어. 생략하면 현재 배경 유지
         */
        baseLayerName?: string;
        /**
         * 명시 시점. 전체 또는 일부 생략하면 현재 시점에서 목적 범위와 거리를 보정
         */
        view?: MapRegionView;
        /**
         * 이동 밀리초. 0은 애니메이션 없이 즉시 적용
         */
        duration?: number;
    };

/**
     * 화면 해상도 옵션
     */
    type PIXELRE_SOLUTION_OPTION = "SD" | "HD" | "FHD" | "QHD" | "UHD" | "CUSTOM";

/**
     * U3dApp에서 제공하는 이벤트 이름의 인터페이스입니다.
     */
    type U3dAppEMI = {
        /**
         * 레이어 생성 시, 호출
         */
        LAYER_CREATE: string;
        /**
         * 정방향·역방향 재생 중 등록한 카메라 트랙 지점을 통과할 때 발생하는 이벤트
         */
        CAMERA_TRACK_EVENT: "camera-track-event";
    };

/**
     * 카메라 트랙에 등록할 지점 이벤트의 옵션입니다.
     */
    type U3dAppCameraTrackEventOptions = {
        /**
         * 비어 있지 않은 고유 식별자이며 생략하면 자동 생성합니다.
         */
        id?: string;
        /**
         * 0(시작) 이상 1(끝) 이하의 유한한 트랙 진행률
         */
        progress: number;
        /**
         * 이벤트 수신 함수에 전달할 사용자 값이며 참조를 유지합니다.
         */
        data?: unknown;
    };

/**
     * 등록한 카메라 트랙 지점의 정보입니다.
     */
    type U3dAppCameraTrackEvent = {
        /**
         * 지점 식별자
         */
        id: string;
        /**
         * 0 이상 1 이하의 트랙 진행률
         */
        progress: number;
        /**
         * 사용자 데이터
         */
        data?: unknown;
    };

/**
     * 이동 속도를 기준으로 저장하는 재생 설정입니다. <br>
     * 이 설정을 불러오면 저장된 이동 속도를 기준으로 재생 시간을 다시 계산합니다.
     */
    type U3dAppCameraTrackSpeedPlayback = {
        /**
         * 이동 속도 기준
         */
        timingMode: "speed";
        /**
         * 유한한 양수인 기본 이동 속도(m/s)
         */
        speed: number;
        /**
         * 반복 재생 여부
         */
        loop: boolean;
        /**
         * 버전 2 이상에서 지원하는 구간별 이동 속도(m/s). 길이는 max(points.length - 1, 0)이며 각 값은 유한한 양수 또는 기본 속도를 쓰는 null
         */
        segmentSpeeds?: Array<number | null>;
        /**
         * 버전 2 이상에서 지원하는 포인트별 정차 시간(초). 길이는 points.length이며 각 값은 0 이상 유한수, 0은 정차 없음
         */
        pointStops?: Array<number>;
    };

/**
     * 기본 이동 시간을 기준으로 저장하는 재생 설정입니다. <br>
     * 구간 속도와 정차를 반영한 실제 재생 시간과 평균 속도는 불러온 트랙에서 계산합니다.
     */
    type U3dAppCameraTrackDurationPlayback = {
        /**
         * 전체 재생 시간 기준
         */
        timingMode: "duration";
        /**
         * 유한한 양수인 기본 이동 시간(초)이며 구간 속도·정차가 있으면 실제 전체 재생 시간과 다를 수 있음
         */
        duration: number;
        /**
         * 반복 재생 여부
         */
        loop: boolean;
        /**
         * 버전 2 이상에서 지원하는 구간별 이동 속도(m/s). 길이는 max(points.length - 1, 0)이며 각 값은 유한한 양수 또는 기본 속도를 쓰는 null
         */
        segmentSpeeds?: Array<number | null>;
        /**
         * 버전 2 이상에서 지원하는 포인트별 정차 시간(초). 길이는 points.length이며 각 값은 0 이상 유한수, 0은 정차 없음
         */
        pointStops?: Array<number>;
    };

/**
     * 속도 또는 시간 중 활성 기준의 값만 저장하는 재생 설정입니다.
     */
    type U3dAppCameraTrackPlayback = U3dAppCameraTrackSpeedPlayback | U3dAppCameraTrackDurationPlayback;

/**
     * 트랙에서 촬영 카메라가 지정한 위치 또는 구간에 도달했을 때 바라볼 지점입니다.
     */
    type U3dAppCameraTrackLookAtKeyframe = {
        /**
         * 시선 위치 또는 구간 시작을 나타내는 0 이상 1 이하의 유한한 경로 진행률
         */
        progress: number;
        /**
         * X·Y·Z가 유한한 월드 좌표(EPSG:3857)
         */
        target: three.Vector3Like;
        /**
         * 버전 5에서 지원하는 시선 구간의 종료 진행률. 시작보다 크고 1 이하인 유한수이며 두 끝점을 모두 포함
         */
        endProgress?: number;
    };

/**
     * 위치 오프셋 기준이며 local은 이동 전 촬영 카메라의 로컬 축
     */
    type U3dAppCameraTrackPositionOffsetSpace = "local" | "world";

/**
     * 트랙 전체에 적용되는 위치·회전 오프셋입니다.
     */
    type U3dAppCameraTrackOffset = {
        /**
         * 설정된 로컬 또는 월드 축의 X·Y·Z 이동량
         */
        position: three.Vector3Like;
        /**
         * 기본 시선 계산 뒤 적용하는 카메라 로컬 XYZ 회전 각도(도)
         */
        rotation: three.Vector3Like;
    };

/**
     * 카메라 오프셋을 일부 또는 전부 변경하는 옵션입니다. 축 값은 유한해야 합니다.
     */
    type U3dAppCameraTrackOffsetOptions = {
        /**
         * 지정된 위치 축만 수정
         */
        position?: Partial<three.Vector3Like>;
        /**
         * 지정된 카메라 로컬 회전 축만 수정(도)
         */
        rotation?: Partial<three.Vector3Like>;
        /**
         * 위치 오프셋 기준. 생략 시 현재 설정 유지
         */
        positionSpace?: U3dAppCameraTrackPositionOffsetSpace;
    };

/**
     * JSON으로 저장하고 복원할 수 있는 카메라 트랙입니다. <br>
     * 저장 범위는 트랙·재생 설정·시선 지점·이벤트의 독립 복사본이며 카메라 객체·이벤트 함수·현재 재생 위치는 재생 세션에 속합니다. <br>
     * 이벤트 데이터(data)는 null·문자열·boolean·유한수·배열·일반 객체로 구성하며 미지정 데이터는 생략합니다. <br>
     * 기본 설정은 버전 1, 구간 속도나 정차는 버전 2, 시선 키프레임이나 오프셋은 버전 3 이상으로 저장합니다. <br>
     * 위치 오프셋의 기준을 명시해야 하면 버전 4로 저장하고, 시선 구간이 있거나 시선 전환 길이가 기본값에서 바뀌었으면 버전 5로 저장합니다. 버전 3의 저장된 위치 오프셋은 월드 기준입니다. <br>
     * 버전 1을 불러오면 각 구간은 기본 속도로 이동하고 각 점의 정차 시간은 0초로 복원합니다.
     */
    type U3dAppCameraTrack = {
        /**
         * 카메라 트랙의 JSON 저장 형식을 식별하는 고정값
         */
        type: "shooting-track";
        /**
         * 저장 형식 버전
         */
        version: 1 | 2 | 3 | 4 | 5;
        /**
         * 월드 좌표(EPSG:3857)이며 Z도 기존 편집 좌표의 값을 사용
         */
        coordinateSystem: "EPSG:3857";
        /**
         * X·Y·Z 숫자 속성만 가진 트랙 점의 순서 있는 목록이며 빈 목록도 허용
         */
        points: Array<three.Vector3Like>;
        /**
         * 시선 지점의 월드 좌표(EPSG:3857)이며 X·Y·Z는 유한수. 미지정이면 생략
         */
        trackingPoint?: three.Vector3Like;
        /**
         * 버전 3 이상에서 지원하는 시선 설정이며 시작 진행률 중복 없이 오름차순으로 저장
         */
        lookAtKeyframes?: Array<U3dAppCameraTrackLookAtKeyframe>;
        /**
         * 버전 5에서 지원하는 전체 트랙 호 길이 대비 시선 전환 길이의 상한(%)이며 5~30의 정수. 생략하면 10
         */
        lookAtBlendPercent?: number;
        /**
         * 버전 3 이상에서 지원하는 위치 오프셋. 모든 축이 0이면 생략
         */
        positionOffset?: three.Vector3Like;
        /**
         * 버전 4 이상에서 필수인 위치 오프셋 기준
         */
        positionOffsetSpace?: U3dAppCameraTrackPositionOffsetSpace;
        /**
         * 버전 3 이상에서 지원하는 카메라 로컬 XYZ 회전 오프셋(도). 모든 축이 0이면 생략
         */
        rotationOffset?: three.Vector3Like;
        /**
         * 활성 기준의 재생 값과 반복 설정
         */
        playback: U3dAppCameraTrackPlayback;
        /**
         * 새 점에 더할 유한한 월드 좌표(EPSG:3857) 단위의 높이
         */
        height: number;
        /**
         * 트랙 점과 시선 지점의 표시 비율(%)이며 10~200의 정수. 생략하면 100
         */
        pointSize?: number;
        /**
         * 표시 비율을 적용하기 전 트랙 점의 월드 좌표 단위 반경(0.25~12). 생략하면 불러올 때 화면 구도로 계산
         */
        pointRadius?: number;
        /**
         * 부드러운 곡선 보간 여부
         */
        smooth: boolean;
        /**
         * 고유 id·0 이상 1 이하의 진행률·JSON 호환 data를 가진 이벤트 목록
         */
        events: Array<U3dAppCameraTrackEvent>;
    };

/**
     * 정방향·역방향 재생 중 카메라 트랙 지점을 통과할 때 수신 함수에 전달하는 정보입니다. <br>
     * 수신 함수는 이벤트를 발생시킨 앱을 this로 사용합니다. <br>
     * 한 프레임에 여러 지점을 통과하면 재생 방향의 통과 순서로 전달하며 같은 진행률의 지점은 등록 순서를 사용합니다.
     */
    type U3dAppCameraTrackEventPayload = {
        /**
         * 이벤트 종류
         */
        type: "camera-track-event";
        /**
         * 이벤트를 발생시킨 앱
         */
        target: U3dApp;
        /**
         * 등록 지점 식별자
         */
        id: string;
        /**
         * 통과한 지점의 트랙 진행률
         */
        progress: number;
        /**
         * 현재 프레임에서 트랙 카메라가 위치한 진행률
         */
        playbackProgress: number;
        /**
         * 0부터 시작하는 재생 회차입니다. 정방향과 역방향 모두 반복할 때마다 증가하며 정지·seek·재생 방향 전환·끝에서 다시 재생할 때 0으로 초기화합니다.
         */
        loopIndex: number;
        /**
         * 등록 시 전달한 사용자 데이터
         */
        data?: unknown;
        /**
         * 통과 지점의 월드 좌표(EPSG:3857) 복사본
         */
        position: three.Vector3;
        /**
         * 앱이 소유한 현재 트랙 카메라
         */
        camera: three.PerspectiveCamera | three.OrthographicCamera;
    };

/**
     * U3dApp 분석모드 인터페이스
     */
    type U3dApp_Analysis = {
        /**
         * 면적 측정 분석
         */
        AREA: "Area";
        /**
         * 거리 측정 분석
         */
        DISTANCE: "Distance";
        /**
         * 고도 분석
         */
        HEIGHT: "Height";
        /**
         * 등고선 분석
         */
        CONTOUR: "Contour";
        /**
         * 경관 분석
         */
        LAND_SCAPE: "LandScape";
        /**
         * 표면 체적 분석
         */
        SURFACE_VOLUME: "SurfaceVolume";
        /**
         * 경사 분석
         */
        SLOPE: "Slope";
        /**
         * 모델 기즈모 분석
         */
        GIZMO_MODEL: "GizmoModel";
        /**
         * 모델 정렬 분석
         */
        ALIGN_MODEL: "AlignModel";
        /**
         * 컴포넌트 분석
         */
        MULTIPLE_COMPONENT: "multipleComponent";
        /**
         * 도로 분석
         */
        ROAD: "Road";
        /**
         * 사용자 모델 분석
         */
        CUSTOM_MODEL: "CustomModel";
        /**
         * 경사 방향 분석
         */
        SLOPE_ASPECT: "SlopeAspect";
        /**
         * 사용자 지형 분석
         */
        CUSTOM_LAND: "CustomLand";
        /**
         * 경로 분석
         */
        ROUTE: "Route";
        /**
         * 평균 높이 분석
         */
        AVERAGE_HEIGHT: "AverageHeight";
        /**
         * 높이 제한 분석
         */
        HEIGHT_LIMIT: "HeightLimit";
        /**
         * 시야각 분석
         */
        VIEW_CONE: "ViewCone";
        /**
         * 클리핑 분석
         */
        CLIPPING: "Clipping";
        /**
         * 알람 분석
         */
        ALARM: "Alarm";
        /**
         * 깊이 분석
         */
        DEPTH: "Depth";
        /**
         * 단면 분석
         */
        SECTION: "Section";
        /**
         * 파티클 분석
         */
        PARTICLE: "Particle";
        /**
         * 일조량 분석
         */
        SUN_AMOUNT: "SunAmount";
        /**
         * 물리 흐름 분석
         */
        PHYSICAL_FLOW: "PhysicalFlow";
        /**
         * 스카이라인 분석
         */
        SKY_LINE: "SkyLine";
    };

/**
     * 렌더/업데이트 콜백을 키별로 묶어 보관할 때 쓰는 옵션
     */
    type U3dAppCallbackCopyOption = {
        /**
         * 복사 동작 여부
         */
        copy: boolean;
    };

/**
     *
     * 프레임 갱신 상태
     */
    type U3dAppCallbackMap = Map<string, Array<Function>>;

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppFrameState = {
        /**
         * 업데이트 FPS
         */
        updateFps: number;
        /**
         * 업데이트 주기
         */
        updateFrameUnit: number;
        /**
         * 마지막 업데이트 시각
         */
        updateFrameTime: number;
        /**
         * 작업 업데이트 FPS
         */
        updateWorkFps: number;
        /**
         * 작업 업데이트 주기
         */
        updateWorkFrameUnit: number;
        /**
         * 마지막 작업 업데이트 시각
         */
        updateWorkFrameTime: number;
        /**
         * 레이어 업데이트 FPS
         */
        updateLayerFps: number;
        /**
         * 레이어 업데이트 주기
         */
        updateLayerFrameUnit: number;
        /**
         * 마지막 레이어 업데이트 시각
         */
        updateLayerFrameTime: number;
        /**
         * 그림자 업데이트 시각
         */
        updateShadowFrameTime: number;
        /**
         * 그림자 레이어 순번
         */
        updateShadowLayerCurser: number;
        /**
         * 최대 그리기 FPS
         */
        drawMaxFps: number;
        /**
         * 실제 그리기 FPS
         */
        drawFps: number;
        /**
         * 그리기 주기
         */
        drawFrameUnit: number;
        /**
         * 마지막 그리기 시각
         */
        drawFrameTime: number;
        /**
         * 다음 그리기 예정 시각(ms)
         */
        drawNextFrameTime: number;
        /**
         * 현재 그리기 간격이 시작된 기준 시각(ms)
         */
        drawScheduleStartTime: number;
        /**
         * 현재 일정에 적용된 그리기 간격(ms)
         */
        drawScheduleFrameUnit: number;
        /**
         * 준비 중인 그리기 프레임 수
         */
        drawReadyFrame: number;
        /**
         * 준비 완료 대기 목록
         */
        drawReadyList: Array<Function>;
        /**
         * 유휴 상태 그리기 FPS
         */
        drawIdleFps: number;
        /**
         * 유휴 상태 그리기 주기
         */
        drawIdleFrameUnit: number;
        /**
         * 유휴 상태 그리기 속도
         */
        drawIdleSpeed: number;
        /**
         * 유휴 상태 유지 프레임 수
         */
        drawIdleFrameCount: number;
        /**
         * 유휴 상태 경과 프레임
         */
        drawIdleFrame: number;
        /**
         * 유휴 상태 그리기 여부
         */
        isIdleDraw: boolean;
        /**
         * 트윈 갱신 FPS
         */
        tweenFps: number;
        /**
         * 트윈 갱신 주기
         */
        tweenFrameUnit: number;
        /**
         * 마지막 트윈 갱신 시각
         */
        tweenFrameTime: number;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppDrawState = {
        /**
         * 렌더 해상도
         */
        pixelResolution: [number, number];
        /**
         * 렌더 픽셀 비율
         */
        pixelRatio: number;
        callbackRenderAfter: U3dAppCallbackMap;
        callbackRenderBefore: U3dAppCallbackMap;
        renderGroup: UGroup | undefined;
        externalScene: UScene | undefined;
        commentRenderGroup: UGroup | undefined;
        enableSwipe: boolean;
        nameSwipeLayers: Map<string, U3dAppCallbackCopyOption>;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppUpdateState = {
        /**
         * 업데이트 전 콜백 목록
         */
        callbackUpdateBefore: U3dAppCallbackMap;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppPostProcessState = {
        /**
         * 후처리 사용 여부
         */
        usePostProcess: boolean | undefined;
        /**
         * 후처리 옵션
         */
        postOption: object | undefined;
    };

/**
     * 공통 콜백 맵 타입
     */
    type executeCommandParam = {
        /**
         * 실행 메서드 id
         */
        id: number;
        /**
         * 실행 메서드
         */
        callback: Function;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppProcessState = {
        /**
         * 앱 명령 객체
         */
        appCommand: UAppCommand | undefined;
        /**
         * 실행 중인 명령 목록
         */
        executeCommandList: Array<executeCommandParam> | undefined;
        /**
         * 메인 명령 목록
         */
        executeMainCommandList: Array<executeCommandParam> | undefined;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppOverviewState = {
        /**
         * 카메라 타겟 기준 사용 여부
         */
        camTargetType: boolean;
        /**
         * 인덱스맵 DOM id
         */
        idoverview: string | undefined;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppEnvState = {
        /**
         * 환경 광원 세기
         */
        intensityLight: number;
        /**
         * 태양 광원 세기
         */
        intensitySunLight: number;
        /**
         * 하늘 객체
         */
        sky: USky | undefined;
        /**
         * 광원 객체
         */
        light: ULight | undefined;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppManagerState = {
        /**
         * 인덱스 매니저
         */
        indexManager: UIndexManager | undefined;
        /**
         * 프로세스 매니저
         */
        processManager: UProcessManager | undefined;
        /**
         * 테스트 매니저
         */
        testManager: UTestManager | undefined;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppCameraStateStore = {
        /**
         * 저장된 클래스 또는 직렬화 상태
         */
        savedInfo: UCameraState | UCameraStateJSON | undefined;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dAppDebugState = {
        /**
         * 로딩 바 컨테이너
         */
        loadingBar: HTMLDivElement | undefined;
        /**
         * 진행률을 표시하는 채움 요소
         */
        loadingBarFill: HTMLDivElement | undefined;
        /**
         * 로딩 완료 이벤트 등록 키
         */
        loadingBarEventKey: string | null | undefined;
        /**
         * 엔진 작업 진행률 표시 여부
         */
        loadingVisible: boolean;
        /**
         * 로딩 프레임 카운트
         */
        loadingFrame: number;
        /**
         * 로딩 지연 카운트
         */
        loadingDelayCount: number;
        /**
         * 프로세스 로딩 총량
         */
        loadingProcessTotal: number;
        /**
         * 프로세스 로딩 현재값
         */
        loadingProcessNow: number;
        /**
         * 작업 로딩 총량
         */
        loadingWorkTotal: number;
        /**
         * 작업 로딩 현재값
         */
        loadingWorkNow: number;
        /**
         * 사용자 로딩 총량
         */
        loadingUserTotal: number;
        /**
         * 사용자 로딩 현재값
         */
        loadingUserNow: number;
        /**
         * 전체 로딩 총량
         */
        loadingTotal: number;
        /**
         * 전체 로딩 현재값
         */
        loadingNow: number;
        /**
         * 로딩 진행률
         */
        loadingRate: number;
    };

/**
     * 공통 콜백 맵 타입
     */
    type U3dRemovedModelInfo = {
        /**
         * 레이어 이름
         */
        layer: string;
        /**
         * 모델 고유값
         */
        uid: string;
    };

/**
     * 기본 분석 이름과 분석 클래스의 매핑
     */
    type U3dAnalysisTypeMap = {
        Area: UAnalyArea;
        Distance: UAnalyDistance;
        Height: UAnalyHeight;
        Contour: UAnalyContour;
        LandScape: UAnalyLandScape;
        SurfaceVolume: UAnalySurfaceVolume;
        Slope: UAnalySlope;
        GizmoModel: UAnalyGizmoModel;
        AlignModel: UAnalyAlignModel;
        multipleComponent: UAnalyMultipleComponent;
        Road: UAnalyRoad;
        CustomModel: UAnalyCustomModel;
        SlopeAspect: UAnalySlopeAspect;
        CustomLand: UAnalyCustomLand;
        Route: UAnalyRoute;
        AverageHeight: UAnalyAverageHeight;
        HeightLimit: UAnalyHeightLimit;
        ViewCone: UAnalyViewCone;
        Clipping: UAnalyClipping;
        Alarm: UAnalyAlarm;
        Depth: UAnalyDepth;
        Section: UAnalySection;
        Particle: UAnalyParticle;
        SunAmount: UAnalySun;
        PhysicalFlow: UAnalyPhysicalFlow;
        SkyLine: UAnalySkyLine;
    };

/**
     * 그림자 갱신에 필요한 레이어의 최소 인터페이스입니다.
     * 원본 레이어를 그대로 전달하며 새 레이어를 생성하거나 등록 상태를 변경하지 않습니다.
     */
    type U3dAppShadowLayer = {
        /**
         * 레이어의 표시 여부를 조회합니다.
         */
        getVisible: U3dLayer["getVisible"];
        /**
         * 레이어의 그림자 갱신 허용 여부를 조회합니다.
         */
        isUseShadowUpdate: U3dLayer["isUseShadowUpdate"];
        /**
         * 결과물이 모이는 그룹을 조회합니다.
         */
        getGroup: U3dLayer["getGroup"];
        /**
         * 프레임 시각(ms)을 받아 그림자를 갱신합니다. 없으면 해당 레이어는 건너뜁니다.
         */
        updateShadow?: (arg0: number) => void;
    };

/**
     * ~extends Array<T> <br>
     *
     * 원본 작업 배열과 그 배열의 현재 실행 순번입니다.
     * 등록·제거는 기존 배열을 사용하며, 선택과 순환 처리는 index만 변경합니다.
     */
    type U3dAppCommandQueue<T> = Array<T> & {
        index: number;
    };

/**
     * 프레임 준비 작업이 조회·호출하는 앱 멤버만 지정한 인터페이스입니다.
     * 앱 객체 자체를 참조하여 콜백 실행 전에 교체된 멤버도 조회합니다.
     */
    type U3dAppDrawReadySource = Pick<U3dApp, "_animationManager" | "_mixerManager" | "_freeFlyControl" | "_drawArg" | "_fires" | "_particles" | "getAnalysis" | "getSky" | "getLight">;

/**
     * 절단면 계산에 필요한 초기화된 카메라·지도 컨트롤의 최소 상태입니다.
     */
    type U3dAppClippingPlaneSource = {
        /**
         * 현재 지도 타겟을 제공하는 컨트롤
         */
        _mapControl: {
            target: three.Vector3;
        };
        /**
         * 현재 카메라 위치를 제공하는 카메라
         */
        _camera: {
            position: three.Vector3;
        };
    };

/**
     * U3dApp을 생성할 때 전달하는 초기 설정 옵션입니다.<br>
     * 지도를 그려 넣을 화면 영역, 홈 위치와 카메라 시점, 화면 품질과 성능, 타일·레이어 처리 기준을 한 번에 지정합니다.<br>
     * containername을 제외한 모든 속성은 생략할 수 있으며, 생략하면 각 항목에 적힌 기본값이 적용됩니다.<br>
     * 기본값이 `기기 성능에 따라 결정`이라고 적힌 속성은 실행 기기의 성능 점수에 따라 값이 달라집니다.<br>
     * 생성한 뒤에 값을 바꾸려면 각 항목에 대응하는 U3dApp의 설정 함수를 사용하십시오.
     */
    type U3dAppCO = {
        /**
         * 지도 화면을 그려 넣을 div 엘리먼트의 id
         */
        containername: string;
        /**
         * 기본 분석 생성 전에 확정할 작업 격자·원본 레벨·캐시 설정
         */
        terrainEditor?: U3dAppTerrainEditorOption;
        /**
         * 지도 영역. world는 전세계, korea는 한반도, custom은 targetrectopt 범위이며 타일 옵션을 지정하면 custom으로 처리합니다.
         */
        type?: MapRegion;
        /**
         * 여러 U3dApp을 구분하기 위한 이름입니다.<br>
         * 생략하면 'U3dApp_'에 생성 순번을 붙인 이름이 자동으로 지정됩니다.
         */
        name?: string;
        /**
         * 인덱스맵(overview, 현재 보는 곳을 넓은 범위에서 보여 주는 보조 2D 지도)을 그려 넣을 div 엘리먼트의 id입니다.<br>
         * 값을 입력하면 앱을 만들 때 그 영역에 인덱스맵이 함께 생성되고, 생략하면 인덱스맵을 만들지 않습니다.
         */
        idoverview?: string;
        /**
         * 인덱스맵의 중심을 맞추는 기준입니다.<br>
         * true이면 카메라가 바라보는 지점을, false이면 카메라가 있는 위치를 인덱스맵의 중심으로 사용합니다.
         */
        camTargetType?: boolean;
        /**
         * 홈 위치이며 위경도 좌표계(EPSG:4326)로 입력합니다.<br>
         * x는 경도, y는 위도, z는 고도(m)이며 기본값은 { x: 0, y: 0, z: 0 }입니다.<br>
         * 앱을 만들 때 이 위치로 이동하지는 않으며, updateHomePosition()을 호출하면 카메라가 이 위치로 이동합니다.
         */
        homePosition?: GeoPosition;
        /**
         * 홈 위치로 이동할 때 적용할 방위각이며 0은 북쪽을 바라보는 방향
         */
        homeRotateLeft?: Degree;
        /**
         * 홈 위치로 이동할 때 적용할 고도각이며 0은 지면을 수직으로 내려다보는 방향
         */
        homeRotateDown?: Degree;
        /**
         * 카메라 투영 방식입니다.<br>
         * `perspective`는 멀리 있는 것이 작게 보이는 원근 투영, `orthographic`은 거리와 무관하게 크기가 유지되는 평행 투영입니다.
         */
        cameraType?: "perspective" | "orthographic";
        /**
         * 한 프레임에서 처리할 작업 개수의 상한입니다.<br>
         * 값을 키우면 데이터가 빨리 채워지는 대신 프레임이 끊길 수 있으며, 기본값은 기기 성능에 따라 결정됩니다.
         */
        maxprocess?: number;
        /**
         * 화면 상태에 맞춰 한 프레임의 작업량을 자동으로 조절할지 여부
         */
        frameOptimize?: boolean;
        /**
         * 화면 조작이 멈춘 유휴 상태에서 사용하지 않는 리소스와 메모리를 자동으로 정리할지 여부
         */
        autoClear?: boolean;
        /**
         * 이미지·고도 타일 한 장에 사용할 해상도 비율이며 값이 작을수록 타일이 흐려지고 가벼워짐
         */
        ratiotilesize?: number;
        /**
         * 모델 검색 타일 한 장에 사용할 해상도 비율이며 값이 작을수록 모델을 성기게 검색함
         */
        ratiomodeltilesize?: number;
        /**
         * 카메라 시점 주변에서 그릴 타일을 찾는 범위의 모양입니다.<br>
         * `sphere`는 구, `boundingbox`는 직육면체 범위로 검색합니다.
         */
        searchtype?: "boundingbox" | "sphere";
        /**
         * 지형 고도 데이터를 해석하고 타일 경계의 틈을 메우는 스커트를 만드는 방식
         */
        methodheight?: "raw" | "base" | "1_0";
        /**
         * 카메라 프러스텀(frustum, 화면에 보이는 원뿔 모양 영역)의 세로 시야각이며 도 단위
         */
        fov?: number;
        /**
         * 하늘을 생성할지 여부
         */
        usesky?: boolean;
        /**
         * 지도 화면의 배경색이며 RGB 또는 HEX 문자열
         */
        backgroundcolor?: string;
        /**
         * 먼 거리를 흐리게 보이도록 안개 효과를 적용할지 여부
         */
        useFog?: boolean;
        /**
         * 하늘에 구름 효과를 적용할지 여부
         */
        useCloud?: boolean;
        /**
         * 태양을 바라볼 때 나타나는 빛 번짐(플레어) 효과를 적용할지 여부이며, 기본값은 기기 성능에 따라 결정
         */
        useSunFlare?: boolean;
        /**
         * 그림자를 그릴지 여부
         */
        useShadowMap?: boolean;
        /**
         * 장면 전체를 밝히는 환경 광원의 세기
         */
        intensitylight?: number;
        /**
         * 최종 화면의 노출 밝기이며 값이 클수록 화면이 밝아짐
         */
        toneExposure?: number;
        /**
         * 지면 텍스처 품질 보정 단계이며, 단계가 올라갈수록 선명해지고 연산량이 늘어납니다.<br>
         * 기본값은 기기 성능에 따라 결정됩니다.
         */
        improveTexture?: "none" | "low" | "medium" | "high";
        /**
         * 렌더링에 사용할 해상도이며 사전 정의된 이름 또는 [가로, 세로] 픽셀 배열로 입력합니다.<br>
         * 예: 'FHD' 또는 [1122, 840]이며, 기본값은 기기 성능에 따라 결정됩니다.
         */
        pixelResolution?: "SD" | "HD" | "FHD" | "QHD" | "UHD" | Array<number>;
        /**
         * 로그 깊이 버퍼 사용 여부입니다.<br>
         * logarithmicDepthBuffer 속성을 생략하면 기본값 true를 사용합니다.
         */
        logarithmicDepthBuffer?: boolean;
        /**
         * 해상도에 곱해지는 픽셀 밀도 배율이며 값이 클수록 선명해지고 연산량이 늘어남
         */
        pixelRatio?: number;
        /**
         * 렌더링 결과에 후처리 효과를 적용할지 여부이며, 기본값은 기기 성능에 따라 결정
         */
        usePostProcess?: boolean;
        /**
         * 후처리 효과의 세부 설정이며 생략하면 각 효과의 기본 설정 사용
         */
        postOption?: PostProcessParam;
        /**
         * 지형의 최대 분할 레벨(시작 레벨 이상, 값이 클수록 근거리 지형을 세밀하게 표현)
         */
        maxlevel?: number;
        /**
         * 카메라 프러스텀에서 가장 가까운 평면까지의 거리이며 미터 단위
         */
        near?: number;
        /**
         * 카메라 프러스텀에서 가장 먼 평면까지의 거리이며 미터 단위이고 기본값은 월드 영역 크기
         */
        far?: number;
        /**
         * custom 영역의 타일 인덱스(지정하면 custom 처리, 생략하면 type별 기본 타일 사용)
         */
        targetrectopt?: TargetRectOption;
        /**
         * 타일 경계에 생기는 틈을 가리는 스커트를 생성할지 여부
         */
        skirt?: boolean;
        /**
         * 데이터를 불러오고 그리기 시작하는 최소 타일 레벨이며, 이보다 낮은 레벨의 타일은 화면에 나타나지 않습니다.<br>
         * 생략하면 레벨 제한을 두지 않습니다.
         */
        passlevel?: number;
        /**
         * 모든 이미지 레이어에 공통 투명도를 적용할지 여부
         */
        useimageopacity?: boolean;
        /**
         * 모든 이미지 레이어에 적용할 투명도이며 0은 완전 투명, 1은 불투명
         */
        imageopacity?: number;
        /**
         * 모든 모델 레이어에 공통 투명도를 적용할지 여부
         */
        usemodelopacity?: boolean;
        /**
         * 모든 모델 레이어에 적용할 투명도이며 0은 완전 투명, 1은 불투명
         */
        modelopacity?: number;
        /**
         * 모델 텍스처 해상도를 거리로 나누는 기준 거리이며 미터 단위입니다.<br>
         * 카메라가 이 거리 안에 있으면 가까울수록 높은 해상도의 텍스처를 사용하고, 이 거리보다 멀면 modelimagedefaultlevel의 해상도를 사용합니다.
         */
        modelimagedistance?: number;
        /**
         * modelimagedistance보다 멀리 있는 모델에 적용할 텍스처 해상도 레벨이며 0이 가장 낮은 해상도
         */
        modelimagedefaultlevel?: number;
        /**
         * 카메라 종횡비(화면 가로 길이를 세로 길이로 나눈 값)에 곱하는 보정 배율이며 1은 컨테이너 비율을 그대로 사용
         */
        viewportratio?: number;
        /**
         * 지도 확대 단계를 세는 Zoom 레벨의 시작값입니다.<br>
         * zoomIn()과 zoomOut()이 이 값을 1씩 올리거나 내려 화면을 확대·축소합니다.
         */
        zoomLevel?: number;
        /**
         * 원근 버튼의 최소 줌과 지역 기본 최대 거리 계산 기준. 직교 축소는 현재 영역의 최대 거리 제한을 사용
         */
        minZoomLevel?: number;
        /**
         * zoomIn()으로 올라갈 수 있는 Zoom 레벨의 상한
         */
        maxZoomLevel?: number;
        /**
         * 지면과 카메라 사이의 거리에 따라 확대·이동·회전 속도를 자동으로 조절할지 여부
         */
        useautospeed?: boolean;
        /**
         * 앱을 만들면서 렌더러·카메라·컨트롤·광원·하늘을 자동으로 생성하고 렌더링을 시작할지 여부입니다.<br>
         * false로 지정하면 필요한 구성 요소를 직접 생성한 뒤 start()를 호출하십시오.
         */
        auto?: boolean;
        /**
         * 비행 모드에서 지정한 경로를 따라 카메라가 자동으로 이동할지 여부
         */
        automove?: boolean;
        /**
         * 앱을 만든 직후 화면 그리기를 멈춘 상태로 둘지 여부
         */
        stoprender?: boolean;
        /**
         * 지하 모드에서 안개 효과를 적용할지 여부
         */
        undergroundFog?: boolean;
        /**
         * 지하 안개의 밀도이며 값이 클수록 시야가 빨리 흐려짐
         */
        undergroundFogDensity?: number;
        /**
         * 지하 안개가 시작되는 높이이며 미터 단위
         */
        undergroundFogStartHeight?: number;
        /**
         * 지하 안개가 가장 짙어지는 높이이며 미터 단위
         */
        undergroundFogEndHeight?: number;
        /**
         * 지하 안개 색상이며 x·y·z를 각각 0 이상 1 이하의 R·G·B 값으로 입력합니다.<br>
         * 기본값은 { x: 0.034, y: 0.034, z: 0.034 }입니다.
         */
        undergroundFogColor?: three.Vector3;
    };

/**
     * 편집 기준 표면의 최초 생성 설정입니다.
     */
    type U3dAppTerrainEditorOption = {
        /**
         * EPSG:3857 작업 격자 간격
         */
        cellSize?: number;
        /**
         * 한 캐시 청크의 가로·세로 표본 수
         */
        chunkSize?: number;
        /**
         * 표면 캐시의 바이트 예산
         */
        cacheByteLimit?: number;
        /**
         * 이력 직렬화 크기 예산
         */
        historyByteLimit?: number;
        /**
         * 화면 LOD와 독립적인 원본 조회 레벨
         */
        dataLevel?: number;
    };

/**
     * 앱에 귀속되는 편집기와 갱신 대기 상태입니다.
     */
    type U3dAppTerrainState = {
        /**
         * 편집 정본과 이력, 재생성 가능한 높이 캐시
         */
        editor: UTerrainEditor;
        /**
         * 미리보기를 포함한 편집 기록을 한 번이라도 받은 여부
         */
        hasEditedTerrain: boolean;
        /**
         * 현재 문서·미리보기 버전에서 공유하는 불변 입력
         */
        snapshot: UTerrainSnapshot | null;
        /**
         * 마지막 변경 알림의 입력이며 다음 무효화 범위의 비교 기준
         */
        notifiedSnapshot: UTerrainSnapshot | null;
        /**
         * 로더 준비와 캐시 등록 사이의 편집 변경을 확인할 타일별 기록
         */
        tileStates: WeakMap<U3dQuadTile, U3dAppTerrainTileState>;
        /**
         * 공유 편집 입력과 타일별 후보 조회 결과
         */
        tileEditCandidates: WeakMap<UTerrainSnapshot, WeakMap<U3dQuadTile, UTerrainEditCandidates>>;
        /**
         * 숨긴 타일의 미반영 범위와 표시 전 복원 상태
         */
        deferredTiles: WeakMap<U3dQuadTile, U3dAppDeferredTerrainTile>;
        /**
         * 고정 원본 조회 레벨
         */
        dataLevel: number;
        /**
         * 투영 격자 간격
         */
        cellSize: number;
        /**
         * 청크 한 변의 표본 수
         */
        chunkSize: number;
        /**
         * 진행 결과의 현재성을 확인할 세대
         */
        generation: number;
        /**
         * 다음 반영까지 유지할 영향영역
         */
        dirty: Array<UHeightSurfaceDirtyBounds>;
        /**
         * 반영 완료 대기자
         */
        waiters: Array<{
            resolve: () => void;
            reject: (error: unknown) => void;
        }>;
        /**
         * 갱신 루프 실행 여부
         */
        running: boolean;
        /**
         * 앱 종료에 따른 차단 여부
         */
        disposed: boolean;
        /**
         * 원본 순서·가시성·해석 설정 식별값
         */
        sourceSignature: string;
        /**
         * 앱 수명 취소 신호
         */
        abort: AbortController;
    };

/**
     * 숨긴 타일에 남은 높이 갱신 자료입니다.
     */
    type U3dAppDeferredTerrainTile = {
        /**
         * 마지막 표시 뒤 합친 미반영 범위
         */
        bounds: UTerrainBounds;
        /**
         * 보류 범위를 반영하고 다음 표시 결정을 기다리는지 여부
         */
        ready: boolean;
        /**
         * 표시 요청으로 시작한 갱신이 진행 중인지 여부
         */
        refreshing: boolean;
        /**
         * 실패 뒤 다시 갱신할 수 있는 시각(performance.now 기준)
         */
        retryAfter: number;
    };

/**
     * 한 미리보기의 타일 경계에서 정확히 같은 월드 XY에 재사용하는 결과입니다.
     */
    type U3dAppTerrainPreviewSample = {
        /**
         * 물리 높이(m), 자료 없음이면 NaN
         */
        height: number;
        /**
         * 유효한 높이이면 1, 자료 없음이면 0
         */
        valid: number;
        /**
         * 편집 영역에 포함되면 1
         */
        edited: number;
        /**
         * 이 결과를 준비한 조회 묶음의 버전
         */
        version: string;
    };

/**
     * 여러 타일을 준비하는 같은 미리보기 회차에서만 공유하는 자료입니다.
     */
    type U3dAppTerrainPreviewBatch = {
        /**
         * 정확한 월드 XY별 준비된 경계 표본
         */
        boundarySamples: Map<string, U3dAppTerrainPreviewSample>;
        /**
         * 한 번 표본을 준비한 작업 청크의 키
         */
        preparedChunks: Set<string>;
        /**
         * 입력과 화면에 마지막으로 실행 기회를 준 시각 또는 회차 시작 시각
         */
        sliceStartedAt: number;
    };

/**
     * 타일이 준비된 편집 버전과 그때의 지역 편집 범위입니다. 전체 편집 문서는 보관하지 않습니다.
     */
    type U3dAppTerrainTileState = {
        /**
         * 준비한 확정·미리보기 버전
         */
        token: Pick<UTerrainSnapshot, "revision" | "previewId" | "previewVersion">;
        /**
         * 준비한 앱 갱신 세대
         */
        generation: number;
        /**
         * 삭제·이동된 편집도 복원할 수 있도록 복사한 이전 지역 범위
         */
        bounds: Array<UTerrainBounds>;
    };

export type { MapRegion, MapRegionTransitionOptions, MapRegionView, PIXELRE_SOLUTION_OPTION, TargetRectOption, U3d3DFModelLayerCO, U3dAnalysisTypeMap, U3dApp, U3dAppCO, U3dAppCallbackCopyOption, U3dAppCallbackMap, U3dAppCameraStateStore, U3dAppCameraTrack, U3dAppCameraTrackDurationPlayback, U3dAppCameraTrackEvent, U3dAppCameraTrackEventOptions, U3dAppCameraTrackEventPayload, U3dAppCameraTrackLookAtKeyframe, U3dAppCameraTrackOffset, U3dAppCameraTrackOffsetOptions, U3dAppCameraTrackPlayback, U3dAppCameraTrackPositionOffsetSpace, U3dAppCameraTrackSpeedPlayback, U3dAppClippingPlaneSource, U3dAppCommandQueue, U3dAppDebugState, U3dAppDeferredTerrainTile, U3dAppDrawReadySource, U3dAppDrawState, U3dAppEMI, U3dAppEnvState, U3dAppFrameState, U3dAppManagerState, U3dAppOverviewState, U3dAppPostProcessState, U3dAppProcessState, U3dAppPropertyMap, U3dAppRoundRobinState, U3dAppShadowLayer, U3dAppTerrainEditorOption, U3dAppTerrainPreviewBatch, U3dAppTerrainPreviewSample, U3dAppTerrainState, U3dAppTerrainTileState, U3dAppTweenHandle, U3dAppUpdateState, U3dAppWindowRect, U3dApp_Analysis, U3dEmapLayerCO, U3dEmapLayerCO_Content, U3dEmapSatLayerCO, U3dEmapSatLayerCO_Content, U3dLayerCommonCO, U3dModelGroupLayerCO, U3dRemovedModelInfo, U3dTMSImageLayerCO, U3dTMSImageLayerCO_Content, U3dTdsModelLayerCO, U3dWFSModelLayerCO, U3dWMSImageLayerCO, executeCommandParam };
