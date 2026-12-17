// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";

type UIntersectOption = {
    /**
     * 실행 전 검색 점
     */
    searchPosition?: three.Vector3;
    /**
     * 실행 전 검색 반경
     */
    searchRadius?: number;
    /**
     * 실행 전 검색 방향
     */
    directionVector?: three.Vector3;
    /**
     * 실행 전 검색 방향에서의 각도 범위
     */
    directionAngle?: number;
    /**
     * 실행 전 검색 가속화 여부
     */
    isFaster?: boolean;
    noLine?: boolean;
    noPoint?: boolean;
    searchFrustum?: three.Frustum;
};

/**
 * @memberof URaycaster
 * @inner
 *
 * @typedef {object} UIntersectOption
 * @property {import('three').Vector3} [searchPosition] 실행 전 검색 점
 * @property {number} [searchRadius] 실행 전 검색 반경
 * @property {import('three').Vector3} [directionVector] 실행 전 검색 방향
 * @property {number} [directionAngle] 실행 전 검색 방향에서의 각도 범위
 * @property {boolean} [isFaster] 실행 전 검색 가속화 여부
 * @property {boolean} [noLine]
 * @property {boolean} [noPoint]
 * @property {import('three').Frustum} [searchFrustum]
 */
/**
 * ~extends import('three').Vector3
 *
 * @typedef {object} UIntersectPoint_Content
 * @property {boolean} meshed_
 * @property {boolean} grounded_

 * @memberof URaycaster
 * @inner
 *
 * @typedef {import('three').Vector3 & UIntersectPoint_Content} UIntersectPoint
 */
/**
 * ~extends import('three').Raycaster <br>
 * 레이케스터 래퍼. 고도화 기능 추가
 *
 * @group core
 *
 * @extends Raycaster
 */
declare class URaycaster extends Raycaster {
    /**
     * 광선과 객체 검색 설정을 초기화합니다.
     *
     * @param {URaycasterCO} [opt={}] 가시성·가속·최근접 검색 설정
     * @param {import("three").Vector3} [origin]
     * @param {import("three").Vector3} [direction]
     * @param {number} [near]
     * @param {number} [far]
     */
    constructor(opt?: URaycasterCO, origin?: three.Vector3, direction?: three.Vector3, near?: number, far?: number);
    /**
     * 지원하는 메시 검색 경로에서 메시별 최근접 교차를 요청합니다.
     * 전체 대상 중 하나만 반환하는 설정은 아니며, 후처리에 전체 교차가 필요한 검색에는 적용하지 않습니다.
     *
     * @type {boolean}
     */
    firstHitOnly: boolean;
    /** @type {boolean} */ _useFaster: boolean;
    /** @type {boolean} */ _useVisible: boolean;
    /**
     * 카메라 앵커 전용 검색인지 반환합니다. 정밀 조회는 기본 검색 목적을 사용합니다.
     *
     * @returns {boolean} 앵커용 대체 표면 검색 여부
     */
    get isCameraAnchor(): boolean;
    /**
     * 준비 검색과 일반 검색이 같은 선·점 제외 옵션을 사용하도록 판정합니다.
     *
     * @param {import('three').Object3D} object 검사할 객체
     * @param {import('@union3d/core/URaycaster').UIntersectOption | undefined} option 검색 옵션
     * @returns {boolean} 옵션에 따라 객체를 제외할지 여부
     *
     * @ignore
     */
    _isExcludedBySearchOption(object: three.Object3D, option: UIntersectOption | undefined): boolean;
    /**
     * 후보 선별이 끝난 삼각형 범위에 가속 또는 원본 교차 검사를 적용합니다.
     * 후보 생성·BVH 탐색은 호출자가 담당하며 이 메서드는 교차 연산만 선택합니다.
     *
     * @param {import('three').Mesh} object 후보 범위의 원본 메시
     * @param {URaycasterMeshRangeQuery} candidates 이번 후보 범위와 최근접 결과의 재사용 자료
     * @returns {boolean} 기본 경로로 위임하기 위해 후보 탐색을 중단할지 여부
     *
     * @ignore
     */
    _intersectMeshRange(object: three.Mesh, candidates: URaycasterMeshRangeQuery): boolean;
    /**
     * 검색 목적과 가시성·가속 옵션을 새 설정으로 교체합니다.
     * firstHitOnly를 생략하면 최근접 검색 요청을 해제합니다.
     *
     * @param {URaycasterCO} [options={}] 교체할 검색 설정
     * @returns {this} 현재 광선 검사기
     */
    setParams(options?: URaycasterCO): this;
    /**
     * 월드 좌표(EPSG:3857) 광선을 설정하고 이전 직교 화면 검색의 깊이 제한을 해제합니다.
     *
     * @override
     *
     * @param {import("three").Vector3} origin 광선이 시작하는 월드 좌표(EPSG:3857)입니다.
     * @param {import("three").Vector3} direction 정규화된 광선 방향입니다.
     * @returns {this} 현재 광선 검사기입니다.
     */
    override set(origin: three.Vector3, direction: three.Vector3): this;
    /**
     * 화면 위치의 광선을 설정합니다. 직교 카메라의 near가 음수이면 근거리 평면에서 시작해 보이는 깊이 전체를 검사합니다.
     * 이 경우 교차 거리는 해당 근거리 평면의 광선 시작점을 기준으로 반환합니다.
     *
     * @override
     *
     * @param {import("three").Vector2} coords 화면 위치의 정규화 좌표입니다.
     * @param {import("three").Camera} camera 화면 투영에 사용하는 카메라입니다.
     * @returns {this} 현재 광선 검사기입니다.
     */
    override setFromCamera(coords: three.Vector2, camera: three.Camera): this;
    /**
     * 객체의 교차 결과에 기존 필터와 거리 정렬을 적용합니다.
     *
     * @override
     *
     * @template {import('three').Object3D} TIntersected
     * @param {import("three").Object3D} object
     * @param {boolean} [recursive=true]
     * @param {Array<import("three").Intersection<TIntersected>>} [result=[]]
     * @param {import('@union3d/core/URaycaster').UIntersectOption} [option={}]
     * @returns {Array<import("three").Intersection<TIntersected>>}
     */
    override intersectObject<TIntersected extends three.Object3D>(object: three.Object3D, recursive?: boolean, result?: Array<three.Intersection<TIntersected>>, option?: UIntersectOption): Array<three.Intersection<TIntersected>>;
    /**
     * 대상별 교차를 병합하고 같은 객체의 중복을 제거합니다.
     *
     * @override
     *
     * @template {import('three').Object3D} TIntersected
     * @param {Array<import("three").Object3D>} objects
     * @param {boolean} recursive
     * @param {Array<import("three").Intersection<TIntersected>>} [result=[]]
     * @param {object} [option] 검색 범위와 제외 조건
     * @returns {Array<import("three").Intersection<TIntersected>>} 객체별 교차 결과
     */
    override intersectObjects<TIntersected extends three.Object3D>(objects: Array<three.Object3D>, recursive: boolean, result?: Array<three.Intersection<TIntersected>>, option?: object): Array<three.Intersection<TIntersected>>;
    #private;
}

/**
     * 광선 검사기의 객체 검색 설정입니다.
     */
    type URaycasterCO = {
        /**
         * 숨긴 객체를 제외할지 여부. 생략하면 true를 사용합니다.
         */
        usevisible?: boolean;
        /**
         * 로컬 삼각형을 직접 검사할지 여부. 생략하면 false를 사용합니다.
         */
        useFaster?: boolean;
        /**
         * 지원하는 메시 검색 경로에서 메시별 최근접 교차를 요청할지 여부. 전체 대상 중 하나만 반환하지는 않습니다.
         */
        firstHitOnly?: boolean;
        /**
         * 카메라 앵커용 대체 표면과 하위 검색 중단을 사용할지 여부
         */
        cameraAnchor?: boolean;
        /**
         * 기반 광선 검사기의 세부 검색 설정
         */
        params?: three.RaycasterParameters;
    };

/**
     * 후보 선별을 완료한 삼각형 범위의 교차 검사 자료입니다.
     * BVH나 분석 시각을 소유하지 않으며 호출자가 확인한 기본 속성 배열을 동기 구간에서 빌려 사용합니다.
     */
    type URaycasterMeshRangeQuery = {
        /**
         * 원본 삼각형 자료
         */
        geometry: three.BufferGeometry;
        /**
         * 기본 xyz 배열
         */
        positions: Float32Array | Float64Array;
        /**
         * 정점 인덱스 배열 또는 비인덱스 검색
         */
        indices: Uint8Array | Uint16Array | Uint32Array | null;
        /**
         * 후보 번호에서 원본 삼각형 번호로의 매핑
         */
        indirect: Uint16Array | Uint32Array | null;
        /**
         * 이번 후보 범위의 첫 삼각형 번호
         */
        offset: number;
        /**
         * 이번 후보 범위의 삼각형 수
         */
        count: number;
        /**
         * 이번 범위의 면 방향
         */
        side: three.Side;
        /**
         * 이번 범위의 원본 재질 번호
         */
        materialIndex: number;
        /**
         * 최근접 거리와 점만 필요한지 여부
         */
        distanceOnly: boolean;
        /**
         * 기본 법선 속성의 존재 여부
         */
        hasNormal: boolean;
        /**
         * 월드 거리로 near/far와 최근접을 비교할지 여부
         */
        worldDistance: boolean;
        /**
         * 원본 검사처럼 말단 범위에서 near 일치 이후를 생략할지 여부
         */
        stopAtNear: boolean;
        /**
         * 이번 검색의 로컬 광선
         */
        ray: three.Ray;
        /**
         * 교차점을 월드로 변환하는 원본 행렬
         */
        worldMatrix: three.Matrix4;
        /**
         * 월드 거리의 기준점
         */
        worldOrigin: three.Vector3;
        /**
         * 이번 로컬 교차점
         */
        point: three.Vector3;
        /**
         * 월드 거리 비교의 임시 점
         */
        worldPoint: three.Vector3;
        /**
         * 선택한 최근접 로컬 교차점
         */
        closestPoint: three.Vector3;
        /**
         * 거리 포함 하한
         */
        near: number;
        /**
         * 거리 포함 상한
         */
        far: number;
        /**
         * 선택한 최근접 거리
         */
        closestDistance: number;
        /**
         * 선택한 원본 삼각형 번호
         */
        closestTriangle: number;
        /**
         * 선택한 면의 방향
         */
        closestSide: three.Side;
        /**
         * 선택한 면의 원본 재질 번호
         */
        closestMaterialIndex: number;
        /**
         * 요청된 최근접 전체 교차 자료
         */
        intersection: Omit<three.Intersection, "object"> | null;
        /**
         * 기존 전체 교차 처리로 위임해야 하는지 여부
         */
        fallback: boolean;
        /**
         * 같은 로컬 거리에서 점 또는 요청한 표면 자료의 선택이 달라질 수 있는지 여부
         */
        ambiguous: boolean;
    };

export type { UIntersectOption, URaycaster, URaycasterCO, URaycasterMeshRangeQuery };
