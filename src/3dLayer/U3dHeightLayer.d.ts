// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dLayer, U3dLayerCO } from "./U3dLayer.js";
import type { CustomLand } from "../analy/CustomLand.js";
import type { UCache } from "../core/UCache.js";
import type { UHeightSurfaceSamples, UTerrainBounds, UTerrainEditRecord, UTerrainRectanglesRegion } from "../core/height/UTerrainEditor.js";
import type { UTerrainNormalSource } from "../core/height/UTerrainNormalUpdater.js";
import type { UPlaneBufferGeometry } from "../geometry/UPlaneBufferGeometry.js";
import type { U3dQuadTile } from "../quadtree/U3dQuadTile.js";

/**
 * ~extends import('@U3dLayer').U3dLayer <br>
 *
 * 타일 고도 적용과 부모 타일 대체 처리를 제공하는 기반 레이어입니다. <br>
 * 표본 복원·병합과 커스텀 편집 후 공간 경계를 확정하여 하위 고도 레이어의 타일 메시에 연결합니다. <br>
 * 같은 실제 타일의 격자를 공동 사용하고 최종 격자 반환은 타일의 종료 정리에 맡깁니다.
 *
 * @group 3dLayer
 * @extends {U3dLayer}
 */
declare class U3dHeightLayer extends U3dLayer {
    /**
     * 고도 레이어의 정적 지형 지오메트리 참조를 보관하는 슬롯입니다. <br>
     * 초기값은 undefined이며 현재 고도 레이어 구현에서는 이 값을 읽거나 사용하지 않습니다.
     *
     * @name U3dHeightLayer.g_taskProcessor
     * @static
     *
     * @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry | undefined}
     */
    static g_taskProcessor: UPlaneBufferGeometry | undefined;
    /**
     * 원래 타일 키별로 공유 지형 지오메트리(terrain geometry)를 보관하는 Map입니다. <br>
     * Map과 지오메트리는 같은 참조로 공유하며 항목 제거만으로 지오메트리를 처분하지 않습니다.
     *
     * @name U3dHeightLayer.terrains
     * @static
     *
     * @type {Map<string, import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry>}
     */
    static terrains: Map<string, UPlaneBufferGeometry>;
    /**
     * 처리 경로가 같은 공유 지형 geometry를 조회합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     * @returns {undefined | import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry}
     */
    static getTerrains(key: string): undefined | UPlaneBufferGeometry;
    /**
     * 기존 정적 키 조회용 격자를 등록합니다. 타일 경로에서 처음 조회할 때까지 자원 수명은 호출자가 관리합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} value 캐시에서 공유할 지오메트리
     */
    static setTerrains(key: string, value: UPlaneBufferGeometry): void;
    /**
     * 기존 정적 키 조회용 참조만 제거합니다. <br>
     * 타일에 귀속된 공동 격자의 최종 반환 예약은 유지합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     */
    static deleteTerrains(key: string): void;
    /**
     * 기존 정적 조회 저장소에 원래 타일 키가 등록되어 있는지 확인합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     * @returns {boolean}
     */
    static hasTerrains(key: string): boolean;
    /**
     * 같은 실제 타일을 사용하는 고도 레이어들의 공동 격자를 조회합니다.
     * 소유자가 없는 기존 정적 등록은 이 타일에 한 번 귀속합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 조회할 실제 타일입니다.
     * @returns {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry | undefined} 타일의 공동 격자이며 없으면 undefined입니다.
     *
     * @ignore
     */
    static _getTerrainForTile(tile: U3dQuadTile): UPlaneBufferGeometry | undefined;
    /**
     * 공동 격자를 실제 타일에 귀속하고 타일의 최종 자원 정리에서 한 번 반환합니다.
     * 정적 키 조회는 호환용으로 유지하며 같은 키의 다른 타일 등록을 해제하지 않습니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 격자의 수명을 소유할 타일입니다. 해제된 타일은 허용하지 않습니다.
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 타일에 소유권을 이전할 격자입니다. 다른 타일 소유 격자는 허용하지 않습니다.
     *
     * @throws {Error} 타일이 해제되었거나 기존 소유권과 충돌하면 발생합니다.
     *
     * @ignore
     */
    static _setTerrainForTile(tile: U3dQuadTile, geometry: UPlaneBufferGeometry): void;
    /**
     * 고도 레이어의 식별자, 부모 타일 대체 레벨과 헤더 캐시를 초기화합니다.
     *
     * @param {U3dHeightLayerCO} [opt={}] 고도 레이어 생성 옵션, 생략하면 빈 객체
     */
    constructor(opt?: U3dHeightLayerCO);
    /**
     * 부모 타일의 고도를 대신 사용할 타일 레벨 번호 목록이며, 하위 클래스가 이 목록으로 대체 여부를 판단합니다.
     *
     * @type {Array<number>}
     */
    _burnLevels: Array<number>;
    /**
     * 고도 헤더가 없을 때 원본 고도 표본에 곱하는 배율입니다.
     *
     * @type {number}
     */
    _dataScale: number;
    /**
     * 고도 헤더가 없을 때 배율을 적용한 고도 표본에 더하는 값입니다.
     *
     * @type {number}
     */
    _dataOffset: number;
    /**
     * 이 레이어가 처리하는 고도 자료 형식의 주 버전입니다.
     *
     * @type {number}
     */
    _majorVersion: number;
    /**
     * 이 레이어가 처리하는 고도 자료 형식의 부 버전입니다.
     *
     * @type {number}
     */
    _minorVersion: number;
    /**
     * 입력 고도 표본 배열의 가로 표본 수이며, 하위 클래스가 고도를 적용하기 전에 설정합니다.
     *
     * @type {number | undefined}
     */
    _width: number | undefined;
    /**
     * @type {number | undefined}
     *
     * @ignore
     */ _height: number | undefined;
    /**
     * 타일 경계의 틈을 가리는 스커트(skirt) 정점을 지형 평면에 포함할지 여부입니다.
     *
     * @type {boolean | undefined}
     */
    _skirt: boolean | undefined;
    /**
     * 지형 평면을 만들 때 사용하는 한 변의 정점 분할 기준값이며, 스커트를 사용하지 않으면 2를 뺀 값이 분할 수가 됩니다.
     *
     * @type {number | undefined}
     */
    _segVertex: number | undefined;
    /**
     * 스커트 가장자리 정점에 채우는 기본 고도입니다.
     *
     * @type {number | undefined}
     */
    _defaultHeight: number | undefined;
    /**
     * 타일 메시의 Z축에 적용하는 지형 높이 배율입니다.
     *
     * @type {number}
     */
    _heightScale: number;
    /**
     * 타일 키별로 고도 타일 헤더를 보관하는 캐시입니다.
     *
     * @type {import('@union3d/core/UCache').UCache | undefined}
     */
    _headerCache: UCache | undefined;
    /**
     * 현재 설정된 지형 높이 배율을 반환합니다.
     *
     * @returns {number} 타일 메시의 Z축에 적용 중인 지형 높이 배율
     */
    getHeightScale(): number;
    /**
     * 원본 고도 자료를 변경하지 않고 지형 타일 메시의 Z축 배율을 설정하여 화면의 높낮이를 조정합니다. <br>
     * 입력값은 기존 배율과 곱하지 않고 새 배율로 저장하며, 0.1 미만이면 0.1로 보정합니다. <br>
     * scale을 생략하거나 undefined 또는 null을 전달하면 초기값 1.0을 적용합니다. <br>
     * 문자열을 전달하면 현재 배율과 타일 메시를 변경하지 않고 TypeError가 발생합니다. <br>
     * 호출 시 레이어 캐시에 등록된 타일 중 현재 메시가 있는 타일에는 즉시 적용하고, 아직 메시가 없는 타일에는 이후 고도가 연결될 때 저장된 배율을 적용합니다. <br>
     * 현재 지도 컨트롤러가 지형 충돌을 사용 중이면 모든 타일 배율을 반영한 뒤 현재 카메라 위치의 충돌 높이도 다시 계산합니다.
     *
     * @param {number | null | undefined} [scale=1.0] 지형 타일 메시의 Z축에 설정할 배율, 생략하거나 undefined·null이면 1.0이며 0.1 미만은 0.1로 보정됨
     *
     * @throws {TypeError} scale이 문자열일 때 발생합니다.
     */
    setHeightScale(scale?: number | null | undefined): void;
    /**
     * 자기 고도 자료를 받지 못한 타일에, 한 단계 위 부모 타일의 고도에서 해당 사분면을 잘라내 대신 적용합니다. <br>
     * 부모가 아직 내려받는 중이면 부모의 로드 완료를 한 번 기다린 뒤 이어서 진행합니다. <br>
     * 성공과 실패는 반환값이 아니라 opt.promise와 타일 작업 상태로 전달합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 부모 고도를 적용할 타일
     * @param {U3dHeightWorkOption} opt 작업 상태와 완료 결과를 받을 옵션
     * @returns {undefined} 항상 undefined이며, 생성 성공 여부는 opt.promise가 받음
     */
    createParentHeight(tile: U3dQuadTile, opt: U3dHeightWorkOption): undefined;
    /**
     * 고도 표본 배열을 해당 타일이 공유하는 지형 지오메트리의 높이에 반영합니다. <br>
     * 표본 수와 격자 크기가 서로 맞지 않거나 레이어에 애플리케이션이 연결되지 않았으면, 지오메트리를 바꾸기 전에 Error를 발생시킵니다. <br>
     * 같은 타일에 다른 고도 레이어가 이미 적용되어 있으면 값이 없는 표본과 레이어의 그리기 순서를 기준으로 두 고도를 합치고, 최종 고도를 적용한 레이어 이름을 타일에 기록합니다. <br>
     * 높이를 반영한 뒤에는 지오메트리의 높이 범위와 바운딩 볼륨을 갱신하고, 이 타일과 겹치는 커스텀 지형 편집 영역을 함께 적용합니다. <br>
     * ioBuf를 생략하면 아무 상태도 바꾸지 않습니다. <br>
     * ioBuf를 전달할 때는 tile과 하위 클래스가 준비한 격자 설정이 있어야 합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} [tile] 고도를 반영할 타일
     * @param {ArrayLike<number>} [ioBuf] 가로 표본 수와 세로 표본 수의 곱만큼 담긴 고도 표본 배열
     * @param {U3dHeightTileHeader} [headerBuf] 현재 표본의 격자·배율·오프셋·NoData 정보(생략하면 기존 캐시 사용)
     * @returns {undefined | boolean} 고도를 반영하면 true, ioBuf를 생략하면 undefined
     */
    override updateHeight(tile?: U3dQuadTile, ioBuf?: ArrayLike<number>, headerBuf?: U3dHeightTileHeader): undefined | boolean;
    /**
     * 이전에 받아 보관해 둔 고도 표본과 헤더를 화면에 있는 같은 타일에 다시 적용합니다. <br>
     * 커스텀 지형 편집처럼 원본 고도는 그대로 두고 결과만 다시 계산해야 할 때 사용합니다. <br>
     * 보관된 고도나 화면 타일을 찾지 못하면 아무 상태도 바꾸지 않고 false를 반환합니다.
     *
     * @param {U3dHeightUserTileInfoOption} _tile 고도를 다시 적용할 타일을 지정하는 정보
     * @param {string} [skey] 보관된 고도를 찾을 키, 생략하면 _tile의 x·y·level로 만든 키
     * @returns {boolean} 원본 고도를 동기로 다시 적용했으면 true, 자료가 없거나 공통 편집 표면의 갱신을 예약했으면 false
     */
    updateHeightByUser(_tile: U3dHeightUserTileInfoOption, skey?: string): boolean;
    /**
     * 직전 편집까지 반영한 타일에 새 평탄 사각 편집만 추가합니다. <br>
     * 원본·격자·적용 순서가 달라졌으면 변경 없이 false를 반환하여 원본 복원을 요청합니다.
     *
     * @param {U3dHeightUserTileInfoOption} info 다시 적용할 타일 정보
     * @param {import('@union3d/analy/CustomLand').CustomLand} customLand 마지막 순서로 추가한 편집
     * @returns {boolean} 증분 반영 완료 여부
     */
    _tryApplyFlatEditAddition(info: U3dHeightUserTileInfoOption, customLand: CustomLand): boolean;
    /**
     * 타일 키로 등록된 공유 지형 지오메트리를 타일 메시에 연결하고 고도 적용이 끝난 상태로 표시합니다. <br>
     * 연결하는 메시에는 현재 지형 높이 배율을 함께 적용합니다. <br>
     * 등록된 지오메트리나 타일 메시가 없으면 아무 상태도 바꾸지 않습니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 지형 지오메트리를 연결할 타일
     */
    changeHeight(tile: U3dQuadTile): void;
    /**
     * 사용자가 지형 높이를 직접 편집해 등록한 영역(CustomLand) 가운데 대상 타일과 겹치는 것을 지형 지오메트리에 반영합니다. <br>
     * 반영하기 전에 이 지오메트리에 이미 적용해 둔 편집 영역을 모두 지우므로, 등록된 편집이 하나도 없으면 편집 이전의 지형으로 돌아갑니다.
     *
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 편집 영역을 반영할 타일의 지형 지오메트리
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 편집 영역을 찾을 검색 범위를 제공하는 타일
     */
    updateGeometryWidthBoxList(geometry: UPlaneBufferGeometry, tile: U3dQuadTile): void;
    /**
     * 준비된 편집 표면을 공유 타일 격자에 기록합니다. 비동기 준비는 앱에서 먼저 끝냅니다.
     * 물리 높이는 정점의 월드 Y에서 렌더 좌표로 환산하며 기존 UV와 인덱스를 유지합니다.
     * 편집된 경계는 같은 XY의 스커트에도 높이와 선택 표시를 적용합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 출력 타일
     * @param {Array<number>} indices 조회점에 대응하는 정점 인덱스
     * @param {UHeightSurfaceSamples} samples 준비된 물리 높이와 선택 표시
     * @param {Array<UTerrainEditRecord>} records 타일 주변 공간 검색으로 고른 현재 편집 기록
     * @param {function(UTerrainRectanglesRegion, UTerrainBounds):ReadonlyArray<UTerrainBounds>} [getRectangleCandidates] 타일 범위의 사각형 후보 조회
     * @param {Float32Array} [localHeights] indices 순서로 준비한 표시 격자의 Z 좌표
     * @returns {boolean} 높이·선택·법선 또는 공유 상태가 달라져 메시를 다시 연결해야 하는지 여부
     * @ignore
     */
    _applyTerrainSurface(tile: U3dQuadTile, indices: Array<number>, samples: UHeightSurfaceSamples, records: Array<UTerrainEditRecord>, getRectangleCandidates?: (arg0: UTerrainRectanglesRegion, arg1: UTerrainBounds) => ReadonlyArray<UTerrainBounds>, localHeights?: Float32Array): boolean;
    /**
     * 새 사각형에 들어오는 정점만 이미 표시 중인 고도 격자에 즉시 덮어씁니다.
     * 적용 순서가 가장 뒤인 새 높이 지정 편집을 호출자가 전달합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 출력 타일
     * @param {ReadonlyArray<UTerrainBounds>} rectangles 이번에 추가하는 사각형
     * @param {UTerrainEditRecord} record 편집 식별자와 목표 높이의 출처
     * @returns {boolean} 처리했으면 true, 기준 표면 경로가 필요하면 false
     * @ignore
     */
    _applyTerrainRectanglePreview(tile: U3dQuadTile, rectangles: ReadonlyArray<UTerrainBounds>, record: UTerrainEditRecord): boolean;
    /**
     * 하위 클래스가 타일 고도를 만들기 전에 공통 선행 조건을 검사합니다. <br>
     * 검사만 수행하며 고도를 직접 만들지는 않습니다. <br>
     * 조건을 만족하지 못하면 필요한 경우 타일 작업 상태를 초기화하고 opt.work에 실패 사유를 전달합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 대상 타일
     * @param {U3dHeightWorkOption} [opt={}] 작업 옵션
     * @returns {boolean | Promise<boolean>} 검사 결과. false면 타일 고도 생성 불가능
     */
    override createHeight(tile: U3dQuadTile, opt?: U3dHeightWorkOption): boolean | Promise<boolean>;
    /**
     * 두 DEM 고도 값의 차이가 2500을 초과하면 앞 값을 선택하고 경고를 출력합니다. <br>
     * 디버그 모드에서는 뒤 값의 위치를 표시하는 POI도 앱에 추가합니다.
     *
     * @param {number} frontBuf 비교 기준인 앞 고도 값
     * @param {number} backBuf 차이가 2500 이하일 때 사용할 뒤 고도 값
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 경고의 타일 식별자와 디버그 표시 위치를 제공하는 타일
     * @param {number} x 디버그 표시 위치를 계산할 가로 표본 인덱스(0 기반)
     * @param {number} y 디버그 표시 위치를 계산할 세로 표본 인덱스(0 기반)
     * @returns {number} 두 값의 절대 차이가 2500을 초과하면 frontBuf, 그 외에는 backBuf
     */
    checkDEMBufValidation(frontBuf: number, backBuf: number, tile: U3dQuadTile, x: number, y: number): number;
    /**
     * 고도 원본과 함께 제공된 표면 방향이 있으면 하위 레이어가 연결합니다.
     * 기본 레이어와 파생 고도는 원본 방향 없이 기존 법선 계산 정책을 따릅니다.
     *
     * @param {ArrayLike<number>} ioBuf 실제 적용한 표본 배열
     * @param {U3dHeightTileHeader | undefined} header 고도 복원에 사용한 정보
     * @returns {UTerrainNormalSource | undefined} 현재 고도와 일치하는 방향 조회기 또는 undefined
     *
     * @ignore
     */
    _getSurfaceNormalSource(ioBuf: ArrayLike<number>, header: U3dHeightTileHeader | undefined): UTerrainNormalSource | undefined;
    #private;
}

/**
     * ~extends import('@U3dLayer').U3dLayerCO <br>
     *
     * U3dHeightLayer 생성자 옵션입니다.
     */
    type U3dHeightLayerCO_Content = {
        /**
         * 부모 타일의 고도를 대신 사용할 타일 레벨 번호 목록
         */
        burnlevels?: Array<number>;
    };

/**
     * ~extends import('@U3dLayer').U3dLayerCO <br>
     *
     * U3dHeightLayer 생성자 옵션입니다.
     */
    type U3dHeightLayerCO = Omit<Omit<U3dLayerCO, never> & U3dHeightLayerCO_Content, never>;

/**
     * 부모 타일 고도 생성 작업의 진행 상황과 결과를 전달받기 위한 옵션입니다.
     */
    type U3dHeightWorkOption = {
        /**
         * 실패 사유 등 작업 상태 메시지를 받는 객체
         */
        work: {
            setMsg: (msg: string) => void;
        };
        /**
         * 생성 성공 여부를 true 또는 false로 받는 객체
         */
        promise?: {
            resolve: (value: boolean) => void;
        };
    };

/**
     * 보관된 고도를 다시 적용할 타일을 지정하는 값 묶음입니다.
     */
    type U3dHeightUserTileInfoOption = {
        /**
         * 타일의 X축 인덱스
         */
        x: number;
        /**
         * 타일의 Y축 인덱스
         */
        y: number;
        /**
         * 타일의 레벨
         */
        level: number;
        /**
         * 타일 영역의 최소 X 월드 좌표(EPSG:3857), 현재 재적용 처리에서는 사용하지 않음
         */
        minx: number;
        /**
         * 타일 영역의 최소 Y 월드 좌표(EPSG:3857), 현재 재적용 처리에서는 사용하지 않음
         */
        miny: number;
        /**
         * 타일 영역의 최대 X 월드 좌표(EPSG:3857), 현재 재적용 처리에서는 사용하지 않음
         */
        maxx: number;
        /**
         * 타일 영역의 최대 Y 월드 좌표(EPSG:3857), 현재 재적용 처리에서는 사용하지 않음
         */
        maxy: number;
    };

/**
     * 지형 적용과 조회에 전달하는 해석된 표본 메타데이터입니다. <br>
     * 파일의 바이너리 배치가 아닌, 호출자가 표본과 함께 보관·전달하는 값의 계약입니다.
     */
    type U3dHeightTileHeader = {
        /**
         * 자료의 주 버전
         */
        major: number;
        /**
         * 자료의 부 버전
         */
        minor: number;
        /**
         * 고도 타일 X축 사이즈
         */
        width: number;
        /**
         * 고도 타일 Y축 사이즈
         */
        height: number;
        /**
         * 고도 표본의 자료형 식별값
         */
        sampleType: number;
        /**
         * 원본 고도 표본에 곱하는 배율, 레이어 기본 배율보다 먼저 적용됨
         */
        scale: number;
        /**
         * 배율을 적용한 고도 표본에 더하는 값, 레이어 기본 오프셋보다 먼저 적용됨
         */
        offset: number;
        /**
         * 값이 없는 표본을 나타내는 원본 표본값, 지정하지 않으면 undefined
         */
        noData: number | undefined;
        /**
         * 헤더에 기록된 실제 고도 표본 개수
         */
        count: number;
    };

/**
     * 고도 정점 갱신에 필요한 상태 조회 계약입니다. <br>
     * 실제 레이어의 현재 값을 참조합니다.
     */
    type U3dHeightSampleState = {
        /**
         * 현재 레이어 이름
         */
        _name: string | undefined;
        /**
         * 헤더가 없을 때의 표본 배율
         */
        _dataScale: number;
        /**
         * 헤더가 없을 때의 표본 오프셋
         */
        _dataOffset: number;
        /**
         * 가장자리 기본 고도
         */
        _defaultHeight: number | undefined;
    };

/**
     * 공유 정점 배열 갱신 후 일반 제어부가 반영할 결과입니다.
     */
    type U3dHeightSampleResult = {
        /**
         * 스커트 가장자리를 제외한 정점의 최대 고도, 집계할 정점이 없으면 undefined
         */
        maxHeight: number | undefined;
        /**
         * 스커트 가장자리를 제외한 정점의 최소 고도, 집계할 정점이 없으면 undefined
         */
        minHeight: number | undefined;
        /**
         * 다른 레이어의 기존 고도와 병합했는지 여부
         */
        merged: boolean;
    };

/**
     * 전체 재적용 또는 증분 추가를 마친 공유 격자의 비교 상태입니다. <br>
     * 레이어가 격자를 약한 키로 보관하며 격자 해제 또는 다음 반영 시 교체합니다.
     */
    type U3dHeightEditAppliedState = {
        /**
         * 상태를 반영한 타일
         */
        tile: U3dQuadTile;
        /**
         * 반영한 편집 등록 상태 식별자
         */
        revision: object;
        /**
         * 원본 고도 표본 참조
         */
        samples: ArrayLike<number>;
        /**
         * 원본 고도 헤더 참조
         */
        header: U3dHeightTileHeader | undefined;
        /**
         * 반영한 정점 속성
         */
        position: three.BufferAttribute;
        /**
         * 반영한 정점 배열 참조
         */
        positions: ArrayLike<number>;
        /**
         * 반영 완료 시점의 정점 변경 번호
         */
        positionVersion: number;
        /**
         * 스커트 설정
         */
        skirt: boolean | undefined;
        /**
         * 원본 표본 가로 크기
         */
        width: number | undefined;
        /**
         * 원본 표본 세로 크기
         */
        height: number | undefined;
        /**
         * 원본 표본의 기본 배율
         */
        dataScale: number | undefined;
        /**
         * 원본 표본의 기본 오프셋
         */
        dataOffset: number | undefined;
        /**
         * 스커트 기본 고도
         */
        defaultHeight: number | undefined;
        /**
         * 타일 X축 축척
         */
        scaleX: number;
        /**
         * 타일 Y축 축척
         */
        scaleY: number;
        /**
         * 격자 X축 오프셋
         */
        offsetX: number;
        /**
         * 격자 Y축 오프셋
         */
        offsetY: number;
        /**
         * 반영한 헤더 배율
         */
        headerScale: number | undefined;
        /**
         * 반영한 헤더 오프셋
         */
        headerOffset: number | undefined;
        /**
         * 반영한 헤더의 자료 없음 값
         */
        headerNoData: number | undefined;
    };

export type { U3dHeightEditAppliedState, U3dHeightLayer, U3dHeightLayerCO, U3dHeightLayerCO_Content, U3dHeightSampleResult, U3dHeightSampleState, U3dHeightTileHeader, U3dHeightUserTileInfoOption, U3dHeightWorkOption };
