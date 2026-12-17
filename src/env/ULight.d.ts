// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { URaycaster, URaycasterMeshRangeQuery } from "../core/URaycaster.js";
import type { MeshBVH } from "../lib/meshBVH/src/core/MeshBVH.js";
import type { GeoPosition } from "../types/global.js";

declare class ULight {
    constructor(opt: any);
    isDisposed: boolean;
    initialized: boolean;
    _sunPosition: three.Vector3;
    _envLight: any;
    _sunLight: any;
    _scene: any;
    _drawArg: any;
    _shadow: boolean;
    /** @type {ULightSunSearch | null} */ _sunSearch: ULightSunSearch | null;
    set visible(visible: boolean);
    get visible(): boolean;
    dispose(): void;
    update(sunPosition: any, sunDate: any, drawArg: any): void;
    setIntensityEnviLight(length?: number): void;
    setIntensitySuniLight(length?: number): void;
    setShadow(enable: any): boolean;
    isShadowEnable(): boolean;
    isInitialized(): boolean;
    computeSunPosition(date: any, geo: any, world: any, dist?: number): three.Vector3;
    /**
     * 지정 시각에 태양과 분석 지점 사이의 차폐 여부를 반환합니다.
     * 밤이거나 대상 표면의 교차를 확인하지 못하면 그늘로 처리합니다.
     * 교차 목록을 요청하지 않은 기본 메시 검색은 차폐가 확인되면 종료합니다.
     *
     * @this {import('@union3d/env/ULight').ULight}
     * @param {Date | number} date 분석 시각 또는 밀리초 타임스탬프
     * @param {GeoPosition} position 분석 지점의 위경도 좌표
     * @param {Array<import('three').Intersection>} [intersects] 메시 교차를 누적할 배열
     * @param {Array<import('three').Object3D>} [targets] 검색 대상. 없거나 비어 있으면 모델·지형 장면 사용
     * @param {number} [dist=5000] 월드 분석 지점에서 태양까지의 광선 길이와 검색 반경
     * @returns {boolean} 그늘로 판정되면 true
     */
    isShadowAtTime(this: ULight, date: Date | number, position: GeoPosition, intersects?: Array<three.Intersection>, targets?: Array<three.Object3D>, dist?: number): boolean;
    getParam(): void;
    /**
     * 분석 간격별 그림자 판정을 연속 일조 구간으로 묶어 반환합니다.
     * 마지막 샘플은 종료 시각까지만 누적하며 모든 구간의 amount는 실제 누적 시간의 분 단위 값입니다.
     *
     * @this {import('@union3d/env/ULight').ULight}
     * @param {Date} start 분석 시작 시각
     * @param {Date} end 분석 종료 시각
     * @param {GeoPosition} position 분석 지점의 위경도 좌표
     * @param {number} [step=1] 분 단위 분석 간격
     * @param {number} [dist=5000] 태양 광선 길이와 검색 반경
     * @param {Array<import('three').Intersection>} [intersects] 메시 교차를 누적할 배열
     * @param {Array<import('three').Object3D>} [rtargets] 선별된 검색 대상을 받을 배열
     * @param {boolean} [prepareTargetsOnly=false] 색상 표출용 대상 준비를 유지하며 미사용 교차 누적 생략 <hidden>
     * @returns {Array<{start: Date, end: Date, amount: number}> | false} 연속 일조 구간 배열 또는 초기화·해제 상태 오류
     */
    analySunAmount(this: ULight, start: Date, end: Date, position: GeoPosition, step?: number, dist?: number, intersects?: Array<three.Intersection>, rtargets?: Array<three.Object3D>, prepareTargetsOnly?: boolean): Array<{
        start: Date;
        end: Date;
        amount: number;
    }> | false;
    _sunAmountStep: number;
    #private;
}

/**
     * 일조량 검색에서 사용하는 기존 메시 BVH입니다.
     */
    type ULightSunBoundsTree = MeshBVH;

/**
     * 준비된 검색에서 확인하는 geometry 확장입니다.
     */
    type ULightSunGeometry = three.BufferGeometry & Partial<{
        boundsTree: ULightSunBoundsTree | null;
        computeBoundsTree: Function;
    }>;

/**
     * 한 번의 동기 분석에서 재사용하는 메시별 검색 자료입니다.
     */
    type ULightSunEntry = {
        object: three.Mesh;
        /**
         * 원래 후보 순서
         */
        order: number;
        /**
         * 월드 경계 구 중심
         */
        center: three.Vector3;
        /**
         * 월드 경계 구 반지름
         */
        radius: number;
        /**
         * 고정 검색 반경 통과 여부
         */
        inRange: boolean;
        /**
         * 기존 사전 검색을 통과할 수 있는 대상의 경계
         */
        indexBox: three.Box3;
        /**
         * 월드 행렬의 역행렬
         */
        inverseMatrix: three.Matrix4;
        /**
         * 기존 BVH 거리 환산에 사용하는 축별 배율
         */
        worldScale: three.Vector3;
        /**
         * 마지막으로 확인한 BVH
         */
        boundsTree: ULightSunBoundsTree | null;
        /**
         * 현재 BVH 전체의 월드 경계
         */
        worldBox: three.Box3 | null;
        /**
         * 지형 검색 준비 상태. 미제공이면 아직 준비하지 않은 상태입니다.
         */
        terrain?: ULightSunTerrain | null;
        /**
         * 직접 삼각형 검사의 재사용 자료. BVH가 바뀌면 다시 준비합니다.
         */
        distanceBvh?: ULightSunBvhDistanceCache;
    };

/**
     * 메시 묶음을 한꺼번에 제외하기 위한 공간 검색 노드입니다.
     */
    type ULightSunNode = {
        box: three.Box3;
        /**
         * 말단 노드의 메시 자료
         */
        entries: Array<ULightSunEntry> | null;
        left: ULightSunNode | null;
        right: ULightSunNode | null;
    };

/**
     * 장면이 고정된 동기 검색 구간에서 공유하는 캐시와 공간 인덱스입니다.
     */
    type ULightSunSearch = {
        /**
         * 원래 후보 배열
         */
        objects: Array<three.Object3D>;
        /**
         * 고정 검색 중심
         */
        position: three.Vector3;
        /**
         * 고정 검색 반경
         */
        radius: number;
        entries: Map<three.Object3D, ULightSunEntry>;
        root: ULightSunNode | null;
        stack: Array<ULightSunNode>;
        matches: Array<ULightSunEntry>;
        candidates: Array<three.Object3D>;
        /**
         * 메시별 교차의 재사용 배열
         */
        hits: Array<three.Intersection>;
        /**
         * 직전 시각에 실제 차폐가 확인된 메시
         */
        lastOccluder: three.Object3D | null;
        /**
         * 직선 사전 검색의 임시 투영점
         */
        projectedPoint: three.Vector3;
        /**
         * BVH 검색의 임시 로컬 광선
         */
        localRay: three.Ray;
        /**
         * 거리 환산의 임시 방향
         */
        scaledDirection: three.Vector3;
        /**
         * 분석 호출 안에서 공유하는 지형 블록
         */
        terrainBlocks: Map<three.BufferGeometry, Array<ULightSunTerrainBlock> | null>;
        /**
         * 색상 표출을 위한 BVH 준비 상태만 유지할지 여부
         */
        prepareTargetsOnly: boolean;
    };

/**
     * 분석 전용 교차 검색에서 필요한 반환 자료입니다.
     */
    type ULightSunResult = {
        /**
         * 요청된 메시 교차 목록
         */
        intersections: Array<three.Intersection>;
        /**
         * 그늘 판정
         */
        shadow: boolean;
        /**
         * 교차 목록 수집 여부
         */
        collectIntersections: boolean;
    };

/**
     * 기본 삼각형 교차 구현을 사용하는 지형 메시의 내부 계약입니다.
     */
    type ULightSunTerrainMesh = three.Mesh & {
        _computeIntersections: (raycaster: three.Raycaster, result: Array<three.Intersection>, ray: three.Ray) => void;
    };

/**
     * 지형의 원래 인덱스 순서를 유지하는 연속 삼각형 블록입니다.
     */
    type ULightSunTerrainBlock = {
        /**
         * 원래 인덱스 배열의 시작 위치
         */
        start: number;
        /**
         * 원래 인덱스 배열의 원소 수
         */
        count: number;
        /**
         * 현재 정점 자료를 포함하는 로컬 경계
         */
        box: three.Box3;
    };

/**
     * 공유 geometry를 변경하지 않는 분석 전용 지형 검색 자료입니다.
     */
    type ULightSunTerrain = {
        /**
         * 전체 교차 목록이 필요할 때 만드는 분석 전용 객체
         */
        facade: three.Mesh | null;
        /**
         * 전체 교차 목록이 필요할 때 만드는 전용 drawRange geometry
         */
        geometry: three.BufferGeometry | null;
        /**
         * 기본 경계 검사를 처음 통과했을 때 준비하는 삼각형 블록
         */
        blocks?: Array<ULightSunTerrainBlock> | null;
        /**
         * 기본 메시 경계 판정과 같은 월드 구
         */
        worldSphere: three.Sphere;
        /**
         * 구 교차 판정의 임시 결과
         */
        sphereHit: three.Vector3;
        /**
         * 거리 전용 검색 자료. null이면 기존 지형 교차를 사용합니다.
         */
        distanceQuery?: URaycasterMeshRangeQuery | null;
    };

/**
     * 동기 분석 동안 같은 BVH의 직접 검사 자료를 보관합니다.
     */
    type ULightSunBvhDistanceCache = {
        /**
         * 확인한 BVH 참조
         */
        tree: ULightSunBoundsTree;
        /**
         * 직접 검사 자료. null이면 기존 교차를 사용합니다.
         */
        query: ULightSunBvhDistanceQuery | null;
    };

/**
     * 공통 교차 자료에 BVH 후보 선별의 상태와 콜백을 더합니다.
     */
    type ULightSunBvhDistanceQuery_Content = {
        /**
         * 준비 시 확인한 재질
         */
        material: three.Material | Array<three.Material>;
        /**
         * 원본 메시
         */
        object: three.Mesh;
        /**
         * 후보 교차 방식을 선택하는 검사기
         */
        raycaster: URaycaster;
        /**
         * shapecast 노드 식별자의 루트별 끝 오프셋
         */
        rootEnds: Array<number>;
        /**
         * 원본 BVH와 같은 루트별 면 방향
         */
        rootSides: Array<three.Side>;
        /**
         * 원본 BVH와 같은 루트별 재질 번호
         */
        rootMaterialIndices: Array<number>;
        /**
         * 현재 방문 중인 루트
         */
        rootIndex: number;
        /**
         * 슬랩 후보 검사의 방향 역수
         */
        inverseDirection: three.Vector3;
        /**
         * 반올림 여유를 포함한 후보 제외 거리
         */
        pruneDistance: number;
        /**
         * 경계 좌표의 크기
         */
        boundsMagnitude: number;
        /**
         * 후보 제외에서만 사용하는 부동소수점 여유
         */
        padding: number;
        /**
         * 원본 shapecast의 후보 선별 콜백
         */
        callbacks: {
            boundsTraverseOrder: (box: three.Box3) => number;
            intersectsBounds: (box: three.Box3, isLeaf: boolean, score: number | undefined) => boolean;
            intersectsRange: (offset: number, count: number, contained: boolean, depth: number, nodeIndex: number) => boolean;
        };
    };

/**
     * BVH 후보 선별과 공통 삼각형 교차를 연결하는 동기 일조량 자료입니다.
     */
    type ULightSunBvhDistanceQuery = Omit<Omit<URaycasterMeshRangeQuery, never> & ULightSunBvhDistanceQuery_Content, never>;

export type { ULight, ULightSunBoundsTree, ULightSunBvhDistanceCache, ULightSunBvhDistanceQuery, ULightSunBvhDistanceQuery_Content, ULightSunEntry, ULightSunGeometry, ULightSunNode, ULightSunResult, ULightSunSearch, ULightSunTerrain, ULightSunTerrainBlock, ULightSunTerrainMesh };
