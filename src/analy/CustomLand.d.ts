// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dHeightTilePayload, U3dHeightXYZLayer } from "../3dLayer/U3dHeightXYZLayer.js";
import type { U3dLayer } from "../3dLayer/U3dLayer.js";
import type { UBox3 } from "../core/UBox3.js";
import type { UDrawArg } from "../core/UDrawArg.js";
import type { UGroup } from "../core/UGroup.js";
import type { UTerrainBounds, UTerrainEditRecord, UTerrainLegacySlopeOperation, UTerrainMetadata, UTerrainPolygonRegion, UTerrainSetHeightOperation } from "../core/height/UTerrainEditor.js";
import type { UTextureLoader } from "../core/loader/UTextureLoader.js";
import type { UMesh } from "../core/mesh/UMesh.js";
import type { UPlaneBufferGeometry } from "../geometry/UPlaneBufferGeometry.js";
import type { RBush } from "../lib/rbush/rbush.js";
import type { Double_Array, GeoPosition, GeoPositionVector3, WorldPosition, WorldPositionVector3 } from "../types/global.js";
import type { OLFeature } from "../types/ol.js";
import type { DeferredPromise } from "../util/deferredPromise.js";

/**
 * `편집지형`(CustomLand) 관련 클래스 <br>
 * 사용자가 편집한 지형을 나타내는 Object입니다.
 * @group analysis
 *
 * @example
 * let newLand = new CustomLand({
 *     id : '1',
 *     height : 50,
 *     inclineEdit : true,
 *     inclineRate : 10,
 *     geoVertex : [
 *         {x: 126.93775278049368, y: 37.51998524183169, z: 15},
 *         {x: 126.93794142670335, y: 37.51872412274371, z: 15.728418477226512},
 *         {x: 126.94001653500996, y: 37.51982849372652, z: 15}
 *     ]
 * });
 * @see UAnalyCustomLand
 */
declare class CustomLand {
    /**
     * @type {Array<string>}
     * @ignore
     */
    static OPT_KEYS: Array<string>;
    /**
     * geoCoordinates로 들어온 위경도 좌표를 geoVertex로 정리합니다.
     *
     * @template {CustomLandCO | UTerrainMetadata | undefined} T
     * @param {T} options 편집 옵션 또는 저장된 옵션
     * @returns {T} 두 키가 모두 있으면 geoVertex를 사용하는 옵션
     * @ignore
     */
    static _normalizeGeoVertexOptions<T extends CustomLandCO | UTerrainMetadata | undefined>(options: T): T;
    static textureDefaultUrl: string;
    static textureCache: Map<any, any>;
    /**
     * @param {CustomLandCO} options 도형과 경계가 준비된 편집 지형 옵션
     * @param {CustomLandCO} [legacyInput] 준비 과정에서 외곽선이 바뀌기 전의 기존 편집 입력
     */
    constructor(options: CustomLandCO, legacyInput?: CustomLandCO);
    /** @type {string | null} */ _terrainEditId: string | null;
    /** @type {number} */ _terrainEditVersion: number;
    /** @type {null | function(CustomLandCO): void} */ _terrainParameterSetter: null | ((arg0: CustomLandCO) => void);
    /** @type {boolean} */ _resourcesActivated: boolean;
    /** @type {Promise<void>} */ _terrainApplied: Promise<void>;
    /** @type {OLFeature | undefined} */ _terrainFeature: OLFeature | undefined;
    /** @type {number} */ beforeVolume: number;
    /** @type {number} */ volume: number;
    /** @type {number} */ cutVolume: number;
    /** @type {number} */ fillVolume: number;
    /** @type {number} */ inclineBeforeVolume: number;
    /** @type {number} */ inclineVolume: number;
    /** @type {import('three').Mesh | undefined} */ _inclineMesh: three.Mesh | undefined;
    /** @type {Array<GeoPosition>} */ _drawGeoVertex: Array<GeoPosition>;
    /** @type {Array<DemTile>} */ tiles: Array<DemTile>;
    /** @type {{contains: (point: object) => boolean, setSRID: (srid: number) => void} | undefined} */ geometry: {
        contains: (point: object) => boolean;
        setSRID: (srid: number) => void;
    } | undefined;
    /** @type {{contains: (point: object) => boolean, setSRID: (srid: number) => void} | undefined} */ inclineGeometry: {
        contains: (point: object) => boolean;
        setSRID: (srid: number) => void;
    } | undefined;
    uuid: string;
    id: any;
    name: any;
    drawArg: any;
    height: any;
    vertex: any;
    textureGeoVertex: any;
    oriVertex: any;
    box: any;
    center: any;
    geoCenter: any;
    url: any;
    heightScale: any;
    heightOffset: any;
    unitHeight: any;
    dataLevel: any;
    dataLayer: any;
    fixedResolution: any;
    tileMap: Map<any, any>;
    containShellCount: number;
    averageHeight: number;
    minHeight: number;
    maxHeight: number;
    insideError: boolean;
    inclineShellCount: number;
    test: number;
    state: string;
    /** @type {DeferredPromise<this> | undefined} */
    _volumePromise: DeferredPromise<this> | undefined;
    _classtype: string;
    _inclineRate: any;
    _inclineEdit: any;
    _inclineVertex: any;
    _inclineGeoVertex: any;
    _inclineBox: any;
    _insideIncline: any;
    _insidePrecision: any;
    _inclineBevelThickness: any;
    _inclineBevelSize: any;
    _useTexture: any;
    _textureUrl: any;
    /** @type {import('@union3d/core/loader/UTextureLoader').UTextureLoader | undefined} */
    _textureLoader: UTextureLoader | undefined;
    /** @type {import('three').Texture | undefined} */
    _texture: three.Texture | undefined;
    /** @type {DeferredPromise<void> | undefined} */
    _textureReady: DeferredPromise<void> | undefined;
    _disposed: boolean;
    /**
     * 지정한 편집 영역의 텍스처를 취득하고 이미지 레이어에 연결합니다.
     *
     * @ignore
     */
    _activateResources(): void;
    /**
     * 공통 편집의 현재 영역을 텍스처 합성에 연결합니다.
     * 텍스처 적용 영역이 바뀐 타일의 변경 픽셀을 원본에서 다시 합성합니다.
     *
     * @param {UTerrainEditRecord} record 사각형 묶음 또는 브러시 편집 정의
     * @param {number | null} [appendFrom=null] 편집기가 확인한 추가 사각형의 시작 순번
     * @param {ReadonlyArray<UTerrainBounds>} [directRectangles] 직접 편집에서 새로 들어온 사각형
     * @param {boolean} [preview=false] 확정 전 편집인지 여부
     * @param {{from: number, previous: UTerrainEditRecord} | null} [brushAppend=null] 첫 변경 후보 브러시 표본 순번과 앞부분 재사용의 기준이 되는 이전 정의
     * @ignore
     */
    _setTerrainTextureRecord(record: UTerrainEditRecord, appendFrom?: number | null, directRectangles?: ReadonlyArray<UTerrainBounds>, preview?: boolean, brushAppend?: {
        from: number;
        previous: UTerrainEditRecord;
    } | null): void;
    /**
     * 공통 편집기의 정의와 호환 객체를 연결하며 편집 버전이 달라진 체적 결과를 무효화합니다.
     *
     * @param {UTerrainEditRecord} record 확정된 편집 정의
     * @param {function(CustomLandCO): void} updateParameter 기존 setter가 전달할 편집 변경
     * @param {boolean} [preparedMesh=false] 이번 확정 정의를 만든 사면 메시와 외곽선의 재사용 허용 여부
     *
     * @ignore
     */
    _bindTerrainEdit(record: UTerrainEditRecord, updateParameter: (arg0: CustomLandCO) => void, preparedMesh?: boolean): void;
    /**
     * 편집지형 경사면의 Z값(Incline ZValue)을 반환하는 함수
     * @param {number} x x값
     * @param {number} y y값
     * @param {number} z z값
     * @return {number} 경사면의 Z값 (미터 단위)
     */
    getInclineZValue(x: number, y: number, z: number): number;
    getResolutionMask(): Map<any, any>;
    /**
     * DEM 셀 중심이 편집 영역 내부인 표본의 마스크를 만듭니다.
     * 도형 경계 상자로 후보를 줄이고, 경계점은 제외합니다.
     *
     * @param {DemTile} tile 셀 중심과 해상도를 제공하는 DEM 타일
     * @returns {DemMask} 원본 영역과 선택적인 경사 영역의 표본 인덱스
     *
     * @ignore
     */
    getTileMask(tile: DemTile): DemMask;
    /**
     * @param {Function | undefined} end
     * @param {Function | undefined} progressFunc
     */
    onLoadManager(end: Function | undefined, progressFunc: Function | undefined): void;
    /** @return {boolean} */
    isDisposed(): boolean;
    /** @return {boolean} */
    isUseTexture(): boolean;
    /**
     * 편집지형을 제거하는 함수
     */
    dispose(): void;
    /**
     * 편집된 지형의 id를 반환하는 함수
     * @return {string} 편집 지형 ID
     */
    getId(): string;
    /**
     * 편집된 지형의 고유 id를 반환하는 함수
     * @return {string} 편집 지형 고유 ID
     */
    getUid(): string;
    /**
     * 편집된 지형의 중심점을 반환하는 함수
     * @return {WorldPositionVector3} 편집 지형 중심점
     */
    getCenter(): WorldPositionVector3;
    /**
     * 편집된 지형의 이름을 반환하는 함수
     * @return {string} 편집 지형 이름
     */
    getName(): string;
    /**
     * 편집된 지형의 높이를 반환하는 함수
     * @return {number} 편집 지형 높이
     */
    getHeight(): number;
    /**
     * 편집된 지형의 기울기(Incline Rate)를 반환하는 함수
     * @return {number} 편집 지형 기울기
     */
    getInclineRate(): number;
    /**
     * 편집된 지형의 경사면 영역(Incline Box)을 반환하는 함수
     * @return {import('three').Box3 | undefined} Incline Box
     */
    getInclineBox(): three.Box3 | undefined;
    /**
     * 편집된 지형의 경사면 분석 여부를 반환하는 함수
     * @return {boolean} 경사면 분석 여부
     */
    getInclineEdit(): boolean;
    /**
     * 편집된 지형의 내부 경사면 분석 여부를 반환하는 함수
     * @return {boolean} 경사면 분석 여부
     */
    isInsideIncline(): boolean;
    /**
     * 편집된 지형의 바운딩박스 정보 반환
     * @return {import('@union3d/core/UBox3').UBox3 | undefined} 바운딩박스 정보
     *
     * @example
     * {
     *     max: {x: number, y: number, z: number},
     *     min: {x: number, y: number, z: number},
     *     _center: {x: number, y: number, z: number, isVector3: Boolean}
     *     geoVertex: [
     *         {x: number, y: number, z: number},
     *         {x: number, y: number, z: number},
     *         ...
     *     ]
     * }
     */
    getBox(): UBox3 | undefined;
    /**
     * 평탄한 사각 편집의 덮어쓰기 순서를 최적화할 수 있는지 판정합니다. <br>
     * 조회 함수가 재정의된 객체는 호출 순서에 영향을 받을 수 있어 최적화에서 제외합니다.
     *
     * @returns {boolean | null} 기본 평탄 사각형이면 true, 그 밖의 기본 편집이면 false, 조회 함수가 재정의됐으면 null
     *
     * @ignore
     */
    _getFlatOverwriteMode(): boolean | null;
    clone(): void;
    /**
     * 형상을 준비하거나 편집기에 연결할 때 보관한 정의를 반환합니다.
     * 정의가 갱신되기 전에는 같은 객체를 반환합니다. 하위 객체와 배열은 공유 참조이므로 읽기 전용으로 사용합니다.
     *
     * @returns {Readonly<CustomLandEditDefinition>} 최상위 속성이 고정된 편집 정의
     * @throws {Error} 외곽선 또는 사면 메시가 준비되지 않았거나 지형이 해제된 경우
     */
    getEditDefinition(): Readonly<CustomLandEditDefinition>;
    /**
     * 편집 지형의 파라미터를 반환합니다. 저장할 위경도 좌표는 geoVertex로 제공합니다.
     * @return {CustomLandCO} 편집 지형 Parameter
     *
     * @example
     * {
     *     name: string,
     *     height: number,
     *     inclineEdit: boolean,
     *     inclineRate : number,
     *     geoVertex: array,
     *     insideIncline: boolean,
     *     insidePrecision: number,
     *     useTexture: boolean,
     *     textureUrl: string
     * }
     */
    getParameter(): CustomLandCO;
    /**
     * 편집 외곽선의 위경도 좌표를 바꿉니다.
     * @param {Array<GeoPosition>} value 새 위경도 좌표
     */
    set geoVertex(value: Array<GeoPosition>);
    /**
     * 편집 외곽선의 위경도 좌표를 조회합니다.
     * @returns {Array<GeoPosition>} 현재 위경도 좌표
     */
    get geoVertex(): Array<GeoPosition>;
    /** @return {Array<GeoPositionVector3>} */
    getVertex(): Array<GeoPositionVector3>;
    /**
     * @param {CustomLandCO} parameter
     *
     * @example
     * {
     *     id : string,
     *     name : string,
     *     height : number,
     *     vertex : array,
     *     geoVertex: array,
     *     insideIncline: boolean,
     *     insidePrecision: number,
     *     useTexture: boolean,
     *     textureUrl: string
     * }
     *
     * @ignore
     */
    setParameter(parameter: CustomLandCO): void;
    /**
     * 편집된 지형의 높이를 수정하는 함수
     * @param {number} height 수정할 높이
     * @throws {import('@union3d/error/UAbortError').UAbortError} 이 객체가 이미 교체·제거된 경우
     */
    setLandHeight(height: number): void;
    /**
     * 편집 지형의 체적을 계산하고 결과가 저장된 객체로 완료합니다. <br>
     * 최초 호출에서 계산을 시작하며, 반복 호출은 같은 Promise를 반환합니다.
     *
     * @param {Function} [progressFunc]
     * @return {Promise<CustomLand>}
     */
    getVolume(progressFunc?: Function): Promise<CustomLand>;
    /**
     * 편집지형의 부피 차이를 반환 하는 함수 (토공량) <br/>
     * 원본 부피 - 편집 부피
     * @return {number}
     */
    getDifference(): number;
    /**
     * 편집지형의 경사면 부피 차이를 반환 하는 함수 (토공량) <br/>
     * 원본 부피 - 편집 부피
     * @return {number}
     */
    getInclineDifference(): number;
    /**
     * @param {import('three').Mesh | import('@union3d/core/mesh/UMesh').UMesh} object
     */
    changeTexture(object: three.Mesh | UMesh): void;
    /**
     * @param {import('three').Mesh | import('@union3d/core/mesh/UMesh').UMesh} object
     * @param {import('@U3dLayer').U3dLayer} layer
     */
    removeTexture(object: three.Mesh | UMesh, layer: U3dLayer): void;
    /**
     * @param {import('@union3d/geometry/UPlaneBufferGeometry.js').UPlaneBufferGeometry} geometry
     * @return {boolean}
     */
    isInclude(geometry: UPlaneBufferGeometry): boolean;
    /**
     * @param {import('three').Mesh} mesh
     */
    _changeImage(mesh: three.Mesh): void;
    /**
     * @param {string} baseUrl
     * @param {Function | undefined} start
     * @param {Function | undefined} end
     * @param {Function | undefined} progress
     * @param {Function | undefined} progressFunc
     */
    _loadDem(baseUrl: string, start: Function | undefined, end: Function | undefined, progress: Function | undefined, progressFunc: Function | undefined): void;
    /**
     * @param {Function | undefined} start
     * @param {string} url
     * @param {number} loaded
     * @param {number} total
     */
    _onStartManager(start: Function | undefined, url: string, loaded: number, total: number): void;
    /**
     * @param {Function | undefined} progress
     * @param {string} url
     * @param {number} loaded
     * @param {number} total
     */
    _onProgressManager(progress: Function | undefined, url: string, loaded: number, total: number): void;
    /**
     * @param {string} url
     */
    _onErrorManager(url: string): void;
    /**
     * @param {DemTile} tile
     * @param {U3dHeightTilePayload} payload
     */
    _onLoad(tile: DemTile, payload: U3dHeightTilePayload): void;
    /**
     * @param {ProgressEvent} e
     */
    _onProgress(e: ProgressEvent): void;
    /**
     * @param {ErrorEvent | string} e
     */
    _onError(e: ErrorEvent | string): void;
    /**
     * @param {ProgressEvent | string} e
     */
    _onAbort(e: ProgressEvent | string): void;
    /**
     * CustomLand에 포함되는 타일정보 리턴
     * @return {Array<DemTile>} tiles
     *
     * @ignore
     */
    _getTiles(): Array<DemTile>;
    #private;
}

type CustomLandCO = {
        /**
         * 편집지형 ID
         */
        id?: string;
        /**
         * 편집지형 이름
         */
        name?: string;
        /**
         * 편집지형 drawArg. 기존 소문자 drawarg 입력도 허용
         */
        drawArg?: UDrawArg;
        /**
         * 기존 소문자 입력과의 호환 별칭
         */
        drawarg?: UDrawArg;
        /**
         * 편집지형 높이
         */
        height?: string | number;
        /**
         * 편집지형 vertex 좌표 리스트 (월드, EPSG:3857)
         */
        vertex?: Array<WorldPosition>;
        /**
         * 편집 지형 외곽선의 위경도 좌표 목록
         */
        geoVertex?: Array<GeoPosition>;
        /**
         * 이전 입력과 저장 데이터 호환용 위경도 좌표. geoVertex가 우선합니다.
         */
        geoCoordinates?: Array<GeoPosition>;
        /**
         * 텍스처 매핑용 좌표(위경도)
         */
        textureGeoVertex?: Array<GeoPosition>;
        /**
         * 내부 사면의 평탄부가 안쪽 경계로 바뀌기 전의 입력 위경도 외곽선
         */
        oriVertex?: Array<GeoPosition>;
        /**
         * 편집지형의 Bounding Box
         */
        box?: UBox3;
        /**
         * 편집지형의 가운데점 좌표 (월드, EPSG:3857)
         */
        center?: WorldPosition;
        /**
         * 편집지형의 가운데점 좌표(위경도)
         */
        geoCenter?: GeoPosition;
        /**
         * 지형 데이터가 저장되어 있는 URL 경로
         */
        url?: string;
        /**
         * UMF 1.x에 적용하는 레이어 전역 고도 복원 배율
         */
        heightScale?: number;
        /**
         * UMF 1.x에 적용하는 레이어 전역 고도 복원 오프셋
         */
        heightOffset?: number;
        unitHeight?: number;
        /**
         * 가시화 레벨
         */
        dataLevel?: number;
        dataLayer?: U3dHeightXYZLayer;
        /**
         * 미터단위
         */
        fixedResolution?: number | null;
        insideError?: boolean;
        /**
         * 경사도
         */
        inclineRate?: number;
        /**
         * 경사면 분석 여부
         */
        inclineEdit?: boolean;
        /**
         * 생성시 이미지를 덮어씌울건지 여부
         */
        useTexture?: boolean;
        /**
         * 덮어씌울 이미지의 URL
         */
        textureUrl?: string;
        /**
         * 내부 준비 객체의 텍스처 취득·이미지 레이어 연결을 명시적 활성화까지 지연
         */
        deferActivation?: boolean;
        /**
         * 경사면 vertex 좌표 리스트 (월드, EPSG:3857)
         */
        inclineVertex?: Array<WorldPosition>;
        /**
         * 경사면 vertex 좌표(위경도) 리스트
         */
        inclineGeoVertex?: Array<GeoPosition>;
        /**
         * 경사면 Bounding Box
         */
        inclineBox?: UBox3;
        insideIncline?: boolean;
        insidePrecision?: number;
        inclineBevelThickness?: number;
        inclineBevelSize?: number;
        /**
         * 경사면 시각화용 외곽 좌표(위경도)
         */
        drawGeoVertex?: Array<GeoPosition>;
    };

/**
     * 편집 지형이 공통 편집기에 제공하는 편집 정의입니다.
     */
    type CustomLandEditDefinition = {
        /**
         * 편집 지형 ID
         */
        id: string;
        /**
         * 영향을 받는 월드 좌표 영역
         */
        region: UTerrainPolygonRegion;
        /**
         * 평탄 높이 또는 사면 연산
         */
        operation: UTerrainSetHeightOperation | UTerrainLegacySlopeOperation;
        /**
         * 외곽선 재편집과 저장·복원에 사용할 옵션
         */
        legacyOptions?: UTerrainMetadata;
    };

/**
     * 영상 타일 검색에 사용하는 월드 좌표계의 텍스처 도형입니다.
     * 원에는 중심 좌표와 투영한 반지름을 함께 보관합니다.
     */
    type CustomLandTerrainTextureShape = UTerrainBounds & ({
        kind: "rectangle";
    } | {
        kind: "circle";
        x: number;
        y: number;
        worldRadius: number;
    });

/**
     * 단일 편집 객체가 소유하는 최신 텍스처 도형 인덱스입니다.
     */
    type CustomLandTerrainTextureIndex = {
        /**
         * 타일 범위로 도형을 찾는 공간 인덱스
         */
        tree: RBush;
        /**
         * 입력 순번별 인덱스 항목. 칠하지 않는 표본은 null
         */
        shapes: Array<CustomLandTerrainTextureShape | null>;
    };

type CustomLandBrushTextureSource = {
        /**
         * 브러시 텍스처를 합성하는 편집 객체
         */
        owner: CustomLand;
        /**
         * 합성한 브러시 정의
         */
        record: UTerrainEditRecord;
        /**
         * 합성에 사용한 정적 이미지
         */
        image: ImageBitmap;
        /**
         * 이미지 텍스처 버전
         */
        version: number;
    };

type CustomLandBrushTextureBackground = {
        /**
         * 원본 타일의 정적 이미지
         */
        base: ImageBitmap;
        /**
         * 원본 타일 텍스처 버전
         */
        baseVersion: number;
        /**
         * 원본 이미지의 세로 방향 표시
         */
        baseFlipped: boolean;
        /**
         * 합성에 사용한 타일 월드 경계
         */
        bounds: Array<number>;
        /**
         * 합성 순서의 브러시 원본 정보
         */
        brushes: Array<CustomLandBrushTextureSource>;
        /**
         * 클립 사각형별 브러시 합성 이미지
         */
        patches: Map<string, {
            canvas: HTMLCanvasElement;
            x: number;
            y: number;
        }>;
        /**
         * 저장한 합성 조각의 총 픽셀 수
         */
        pixelCount: number;
    };

type CustomLandBrushTextureCache = {
        /**
         * 합성 타일별 브러시 바탕 캐시
         */
        tiles: WeakMap<HTMLCanvasElement, CustomLandBrushTextureBackground>;
        /**
         * 브러시 바탕을 준비하고 복원하는 공용 문맥
         */
        scratch: CanvasRenderingContext2D | null;
    };

type CustomLandCommittedTextureSource = {
        /**
         * 등록 순서대로 합성한 편집 객체
         */
        owner: CustomLand;
        /**
         * 합성한 확정 정의
         */
        record: UTerrainEditRecord;
        /**
         * 사용한 편집 텍스처
         */
        texture: three.Texture;
        /**
         * 사용한 편집 이미지
         */
        image: ImageBitmap;
        /**
         * 편집 텍스처 버전
         */
        version: number;
        /**
         * 편집 텍스처 소스 버전
         */
        sourceVersion: number;
    };

type CustomLandCommittedBrushBackground = {
        /**
         * 확정된 브러시와 사각형 편집만 합성한 타일 문맥
         */
        context: CanvasRenderingContext2D;
        /**
         * 원본 타일 이미지
         */
        base: ImageBitmap;
        /**
         * 타일 원본 텍스처
         */
        baseTexture: three.Texture;
        /**
         * 타일 원본 텍스처 버전
         */
        baseVersion: number;
        /**
         * 타일 원본 텍스처 소스 버전
         */
        baseSourceVersion: number;
        /**
         * 타일 원본 이미지의 세로 방향 표시
         */
        baseFlipped: boolean;
        /**
         * 타일의 월드 경계
         */
        bounds: Array<number>;
        /**
         * 영상 타일 레벨
         */
        level: number;
        /**
         * 합성 순서의 확정 편집 원본 정보
         */
        edits: Array<CustomLandCommittedTextureSource>;
        /**
         * 모든 확정 편집이 반영됐음을 확인한 타일과 버전
         */
        completeFor: {
            layer: U3dLayer;
            geometry: UPlaneBufferGeometry;
            revision: number;
        } | null;
    };

/**
     * 활성 브러시 또는 동적 사각형 획 앞의 합성 순서를 확인한 타일 바탕입니다.
     */
    type CustomLandBrushPreviewBackground = {
        /**
         * 확인할 당시의 타일 격자
         */
        geometry: UPlaneBufferGeometry;
        /**
         * 확인한 확정 바탕
         */
        background: CustomLandCommittedBrushBackground;
    };

/**
     * 영상 레이어에서 표시를 기다리는 타일 텍스처 변경입니다.
     */
    type CustomLandTexturePresentation = {
        /**
         * 영상 타일의 표시 그룹
         */
        group: UGroup;
        /**
         * 그룹을 사용하는 편집 텍스처 소유자
         */
        owners: Set<CustomLand>;
        /**
         * 레이어의 누적 브러시 변경 범위
         */
        bounds: UTerrainBounds | null;
        /**
         * 누적 범위가 갱신된 순번
         */
        revision: number;
        /**
         * 타일마다 합성을 확인한 순번
         */
        applied: WeakMap<three.Object3D, number>;
        /**
         * 캐시 타일의 표시 직전 갱신 함수
         */
        onTileAdded: (event: {
            child: three.Object3D;
        }) => void;
    };

/**
     * 영상 타일 합성에서 다시 그릴 정수 픽셀 범위입니다.
     */
    type CustomLandTexturePixelRect = {
        /**
         * 좌측 픽셀
         */
        x: number;
        /**
         * 상단 픽셀
         */
        y: number;
        /**
         * 가로 픽셀 수
         */
        width: number;
        /**
         * 세로 픽셀 수
         */
        height: number;
    };

type CustomLandTextureMaterial = three.MeshBasicMaterial & {
        _oriMap?: three.Texture;
    };

/**
     * 기존 합성 자원을 다시 쓸 때 타일 재질과 원본 이미지의 소유 관계를 확인하는 자료입니다.
     */
    type CustomLandTileComposite = {
        /**
         * 합성 텍스처를 처음 연결한 재질
         */
        material: CustomLandTextureMaterial;
        /**
         * 합성의 원본 텍스처
         */
        base: three.Texture;
        /**
         * 합성 픽셀을 보관한 타일 캔버스 문맥
         */
        context: CanvasRenderingContext2D;
    };

/**
     * 영상 레이어에 등록된 편집 텍스처의 합성 순번입니다.
     */
    type CustomLandTextureOwner = {
        owner: CustomLand;
        order: number;
    };

/**
     * 영상 레이어에서 타일별 합성 대상을 찾기 위한 등록 자료입니다.
     */
    type CustomLandTextureOwnerIndex = {
        /**
         * 공간 범위를 가진 편집 텍스처 등록 항목
         */
        tree: RBush;
        /**
         * 소유자별 등록 항목
         */
        entries: Map<CustomLand, CustomLandTextureOwner | (CustomLandTextureOwner & UTerrainBounds)>;
        /**
         * 일반 편집 텍스처 등록 항목
         */
        general: Set<CustomLandTextureOwner>;
        /**
         * 미확정 텍스처 소유자
         */
        previews: Set<CustomLand>;
        /**
         * 다음 등록 순번
         */
        nextOrder: number;
    };

/**
     * Dem 데이터를 파싱하여 생성한 tile 데이터. <br>
     * 타일의 크기, 해상도, 면적, 바운딩 박스, 인덱스 등의 정보가 담겨 있다.
     */
    type DemTile = {
        /**
         * 기존 호환용 X축 타일 그리드 크기
         */
        size: number;
        /**
         * X축 표본 수
         */
        width: number;
        /**
         * Y축 표본 수
         */
        height: number;
        /**
         * 양자화를 풀기 전의 원시 높이 데이터 배열
         */
        data: ArrayLike<number>;
        /**
         * 이 타일에 적용할 고도 복원 배율
         */
        heightScale: number;
        /**
         * 이 타일에 적용할 고도 복원 오프셋
         */
        heightOffset: number;
        /**
         * UMF 2.0 헤더에 선언된 원시 NoData 표본값
         */
        noData: number | undefined;
        /**
         * x축 셀 해상도
         */
        dx: number;
        /**
         * y축 셀 해상도
         */
        dy: number;
        /**
         * 셀당 면적
         */
        areaPerCell: number;
        /**
         * 타일 바운딩 박스 [minX, minY, maxX, maxY]
         */
        box: Array<number>;
        /**
         * 타일 x 인덱스
         */
        x: number;
        /**
         * 타일 y 인덱스
         */
        y: number;
        /**
         * 타일 zoom 레벨
         */
        z: number;
        /**
         * 역방향 y 인덱스
         */
        reverseY: number;
    };

type DemMask = {
        /**
         * 원본 영역에 포함되는 그리드 인덱스 리스트
         */
        original: Double_Array<number>;
        /**
         * 경사면 영역 인덱스 리스트
         */
        incline?: Array<{
            tileIndex: {
                x: number;
                y: number;
            };
            worldCoord: {
                x: number;
                y: number;
            };
        }>;
    };

type VolumeResult = {
        /**
         * 원본 부피
         */
        before: number;
        /**
         * 편집 부피
         */
        after: number;
        /**
         * 절토량
         */
        cut: number;
        /**
         * 성토량
         */
        fill: number;
        /**
         * 포함된 셀 수
         */
        containShellCount: number;
        /**
         * 평균 높이
         */
        averageHeight: number;
        /**
         * 최저 높이
         */
        minHeight: number;
        /**
         * 최고 높이
         */
        maxHeight: number;
        /**
         * 경사면 원본 부피
         */
        inclineBefore?: number;
        /**
         * 경사면 편집 부피
         */
        inclineAfter?: number;
        /**
         * 경사면 절토량
         */
        inclineCut?: number;
        /**
         * 경사면 성토량
         */
        inclineFill?: number;
        /**
         * 경사면 포함된 셀 수
         */
        inclineShellCount?: number;
    };

export type { CustomLand, CustomLandBrushPreviewBackground, CustomLandBrushTextureBackground, CustomLandBrushTextureCache, CustomLandBrushTextureSource, CustomLandCO, CustomLandCommittedBrushBackground, CustomLandCommittedTextureSource, CustomLandEditDefinition, CustomLandTerrainTextureIndex, CustomLandTerrainTextureShape, CustomLandTextureMaterial, CustomLandTextureOwner, CustomLandTextureOwnerIndex, CustomLandTexturePixelRect, CustomLandTexturePresentation, CustomLandTileComposite, DemMask, DemTile, VolumeResult };
