// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { URenderer } from "../core/URenderer.js";
import type { UScene } from "../core/UScene.js";
import type { UMesh } from "../core/mesh/UMesh.js";
import type { U3dGeometry } from "./U3dGeometry.js";
import type { USpeedModelFilterMesh } from "./USpeedModelFilter.js";

/**
 * 도형의 생성 훅을 호출하고 자동 외곽선의 등록·교체·렌더 연결·해제를 관리합니다.
 * 도형당 외곽선 렌더 객체 하나를 owner._outline에 보관하며 getOutlineObject()로 조회합니다.
 *
 * @ignore
 */
declare class U3dOutline {
    /**
     * 자동 외곽선에 연결된 AO 계산용 법선 재질을 반환합니다.
     *
     * @param {import('three').Object3D} object AO에 기록할 외곽선
     */
    static _getNormalMaterial(object: three.Object3D): any;
    /**
     * 색상·투명도 등 외곽선 스타일을 갱신할 원본 재질을 반환합니다.
     *
     * @param {import('three').Object3D & Partial<{material: import('three').Material | Array<import('three').Material>}>} object 스타일을 갱신할 객체
     */
    static _getStyleMaterial(object: three.Object3D & Partial<{
        material: three.Material | Array<three.Material>;
    }>): three.Material<three.MaterialEventMap> | three.Material<three.MaterialEventMap>[];
    /**
     * 임시 렌더링 중 스타일 갱신에 사용할 원본 재질을 지정하고 이전 연결을 반환합니다.
     *
     * @param {import('three').Object3D} object 임시 재질을 사용하는 객체
     * @param {import('three').Material | Array<import('three').Material> | undefined} material 원본 재질. undefined면 연결 해제
     */
    static _setStyleMaterial(object: three.Object3D, material: three.Material | Array<three.Material> | undefined): three.Material<three.MaterialEventMap> | three.Material<three.MaterialEventMap>[];
    /**
     * 객체의 재질을 보조 렌더링용으로 교체하고 복원에 필요한 기존 재질과 스타일 연결을 저장합니다.
     * 중첩 패스도 색상 원본을 유지합니다.
     *
     * @param {Array<U3dOutlineMaterialState>} records 복원할 상태를 쌓을 배열
     * @param {import('three').Mesh} object 임시 재질을 적용할 객체
     * @param {import('three').Material | Array<import('three').Material>} material 보조 패스 재질
     * @param {import('three').Material | Array<import('three').Material>} [originalMaterial=object.material] 복원할 재질
     *
     * @ignore
     */
    static _pushMaterialOverride(records: Array<U3dOutlineMaterialState>, object: three.Mesh, material: three.Material | Array<three.Material>, originalMaterial?: three.Material | Array<three.Material>): void;
    /**
     * 보조 렌더링에서 교체한 객체 재질과 스타일 연결을 원래 상태로 복원합니다.
     * 저장한 상태를 역순으로 복원하고 배열을 비웁니다.
     *
     * @param {Array<U3dOutlineMaterialState>} records 복원할 상태
     *
     * @ignore
     */
    static _restoreMaterialOverrides(records: Array<U3dOutlineMaterialState>): void;
    /**
     * 보조 렌더링 함수를 실행한 뒤 렌더러와 장면을 실행 전 상태로 복원합니다.
     * 렌더 타깃·뷰포트·배경 지우기 설정·장면의 임시 재질을 성공·실패 후 모두 복원합니다.
     *
     * @param {import('@union3d/core/URenderer').URenderer} renderer 현재 엔진 렌더러
     * @param {import('@union3d/core/UScene').UScene} scene 보조 그리기의 엔진 장면
     * @param {() => void} render 동기 보조 그리기
     *
     * @ignore
     */
    static _withRenderState(renderer: URenderer, scene: UScene, render: () => void): void;
    /**
     * 외곽선을 관리할 도형을 저장합니다.
     *
     * @param {import('@union3d/geometry/U3dGeometry').U3dGeometry} owner 외곽선 스타일과 _createOutline 생성 훅을 제공하는 도형
     */
    constructor(owner: U3dGeometry);
    /**
     * 외곽선을 추출할 형상을 가지며 생성된 외곽선을 자식으로 포함하는 실제 렌더 메시입니다.
     *
     * @type {UGeometryOutlineTarget | undefined}
     */
    _targetMesh: UGeometryOutlineTarget | undefined;
    /**
     * 현재 도형의 형상과 표시 설정에 맞춰 외곽선을 다시 생성하거나 제거합니다.
     * 도형의 _createOutline 훅을 호출하는 형상 교체·표시 전환의 공통 진입점입니다.
     *
     * @ignore
     */
    _refresh(): void;
    /**
     * 실제 렌더 본체와 상대 렌더 순서를 저장하고 도형의 생성 훅으로 외곽선을 갱신합니다.
     *
     * @param {UGeometryOutlineTarget} [targetMesh] 실제 엔진 렌더 메시. 별도 메시를 사용하는 도형만 지정합니다.
     * @param {number} [renderOrderOffset=0] 본체 renderOrder에 더할 값
     *
     * @ignore
     */
    _update(targetMesh?: UGeometryOutlineTarget, renderOrderOffset?: number): void;
    /**
     * 현재 외곽선을 도형에서 제거하고 외곽선이 소유한 형상과 재질을 해제합니다.
     * 본체·공유 텍스처·사용자 자식은 보존합니다.
     *
     * @ignore
     */
    _dispose(): void;
    /**
     * 도형의 유일한 외곽선을 등록하고 기존 외곽선이 다르면 제거·해제합니다.
     * 도형의 변환·렌더 순서와 보조 렌더링을 연결합니다.
     * 외곽선의 렌더 순서를 도형의 현재 값에 연결합니다.
     * 렌더 목록을 만들 때부터 적용되므로 부모 값을 직접 바꿔도 다음 정렬에 반영됩니다.
     *
     * @param {import('three').Object3D} outline 외곽선 객체
     * @param {number} [renderOrderOffset=0] 본체 renderOrder에 더할 값
     * @param {UGeometryOutlineTarget} [owner] 외곽선을 포함하는 엔진 렌더 객체
     *
     * @ignore
     */
    _register(outline: three.Object3D, renderOrderOffset?: number, owner?: UGeometryOutlineTarget): void;
    /**
     * 도형의 외곽선 불투명도를 재질에 반영하고 투명 처리와 표시 여부를 갱신합니다.
     *
     * @param {import('three').Object3D} outline 소유한 외곽선 객체
     */
    _applyOpacity(outline: three.Object3D): void;
    #private;
}

/**
     * 파이프 본체 표면을 기록했을 때의 렌더 조건입니다.
     */
    type UTubeOutlineSurfaceCapture = {
        /**
         * 본체 버퍼·재질·카메라 깊이·깊이 보정·클리핑 조건. 사용자 셰이더는 렌더 호출도 포함
         */
        key: string;
        /**
         * 본체 월드 행렬
         */
        world: three.Matrix4;
        /**
         * 카메라 뷰 행렬
         */
        view: three.Matrix4;
        /**
         * 카메라 투영 행렬
         */
        projection: three.Matrix4;
        /**
         * 출력의 물리 픽셀 뷰포트
         */
        viewport: three.Vector4;
    };

/**
     * 한 파이프가 빌린 화면 영역별 깊이·경로 버퍼입니다.
     */
    type UTubeOutlineSurfaceEntry = {
        /**
         * 깊이와 경로를 기록하는 타깃
         */
        target: three.WebGLRenderTarget;
        /**
         * 할당된 색상·깊이 버퍼의 픽셀 수
         */
        pixels: number;
        /**
         * 출력 픽셀에서의 원점 X·Y와 텍스처 폭·높이
         */
        region: three.Vector4;
        /**
         * 현재 타깃에 기록된 렌더 조건
         */
        capture?: UTubeOutlineSurfaceCapture;
    };

/**
     * 전체 화면 한 장 이내의 파이프 표면 기록 캐시입니다.
     */
    type UTubeOutlineSurfaceCache = {
        /**
         * 등록된 색상 재질과 반납 콜백
         */
        users: Map<three.Material, () => void>;
        /**
         * 최근 사용 순서의 파이프별 기록
         */
        entries: Map<three.Material, UTubeOutlineSurfaceEntry>;
        /**
         * 현재 할당 픽셀 합계
         */
        pixels: number;
        /**
         * 현재 출력 뷰포트의 전체 픽셀 수
         */
        budget: number;
        /**
         * 해제된 사용자의 GPU 버퍼 반납
         */
        release: () => void;
    };

/**
     * 구 외곽선들이 공유하는 기존 장면 깊이의 GPU 복사본입니다.
     */
    type USphereOutlineDepth = {
        /**
         * 복사본을 소유하는 깊이 텍스처
         */
        texture: three.DepthTexture | null;
        /**
         * 깊이만 연결한 복사 대상
         */
        framebuffer: WebGLFramebuffer | null;
        /**
         * 복사한 렌더 호출 번호
         */
        frame: number;
        /**
         * 원래 렌더 타깃
         */
        target: three.WebGLRenderTarget | null;
        /**
         * 복사한 카메라
         */
        camera: three.Camera | null;
        /**
         * 복사한 장면
         */
        scene: three.Scene | null;
        /**
         * 복사한 물리 픽셀 뷰포트
         */
        viewport: three.Vector4;
        /**
         * 복사한 뷰 행렬
         */
        view: three.Matrix4;
        /**
         * 복사한 투영 행렬
         */
        projection: three.Matrix4;
        /**
         * 복사한 큐브 면
         */
        face: number;
        /**
         * 복사한 밉 단계
         */
        mip: number;
        /**
         * 현재 색상 렌더 목록의 구 외곽선
         */
        objects: Array<three.Mesh>;
        /**
         * 복사 대상 목록의 장면
         */
        objectsScene: three.Scene | null;
        /**
         * 첫 투명 객체의 그리기 직전에 실행할 예약
         */
        beforeDraw: WeakMap<three.Object3D, (scene: three.Scene, camera: three.Camera, material: three.Material) => void>;
        /**
         * 기본 캔버스에서 확인한 깊이 형식
         */
        defaultFormat: {
            format: three.DepthTexture["format"];
            type: three.TextureDataType;
        } | null;
        /**
         * 깊이를 사용하는 외곽선과 반납 콜백
         */
        users: Map<three.Material, () => void>;
        /**
         * 미실행 그리기 예약 취소
         */
        clearReservations: () => void;
        /**
         * 마지막 사용자 이후 GPU 자원과 장면 참조 반납
         */
        release: () => void;
    };

/**
     * 구가 있는 장면의 렌더 준비 콜백과 등록 재질입니다.
     */
    type USphereOutlineScene = {
        /**
         * 이 장면의 구 외곽선 재질
         */
        materials: Set<three.Material>;
        /**
         * 공유 장면 렌더 준비의 등록 해제
         */
        release: () => void;
    };

/**
     * 외곽선을 포함하는 엔진 렌더 본체입니다. 일반 도형의 UMesh와 별도 메시를 쓰는 속도 모델 필터를 포함합니다.
     */
    type UGeometryOutlineTarget = UMesh | USpeedModelFilterMesh;

/**
     * 보조 패스가 임시 교체한 재질과 이전 스타일 연결입니다.
     */
    type U3dOutlineMaterialState = {
        /**
         * 교체한 객체
         */
        object: three.Mesh;
        /**
         * 복원할 재질
         */
        material: three.Material | Array<three.Material>;
        /**
         * 이전 스타일 연결
         */
        styleMaterial: three.Material | Array<three.Material> | undefined;
    };

/**
     * 구의 축소 실루엣과 지형 가림을 기록하는 공유 마스크입니다.
     */
    type USphereOutlineMask = {
        /**
         * 색상 마스크 버퍼
         */
        target: three.WebGLRenderTarget;
        /**
         * 축소 구를 그리는 메시
         */
        mesh: three.Mesh;
        /**
         * 기존 지형 깊이 복사본
         */
        depth: {
            value: three.DepthTexture | null;
        };
        /**
         * 복사한 뷰포트
         */
        captured: {
            value: three.Vector4;
        };
        /**
         * 깊이 텍스처 크기
         */
        size: {
            value: three.Vector2;
        };
        /**
         * 마스크 크기
         */
        viewport: {
            value: three.Vector2;
        };
        /**
         * 지형 가림 검사 여부
         */
        enabled: {
            value: boolean;
        };
        /**
         * 마스크를 사용하는 외곽선과 반납 콜백
         */
        users: Map<three.Material, () => void>;
        /**
         * 사용자가 빌린 형상과 마지막 GPU 자원 반납
         */
        release: () => void;
    };

type UOutlineParentCullingRecord = {
        previous: three.Object3D["intersectsFrustum"];
        descriptor: PropertyDescriptor | undefined;
        check: three.Object3D["intersectsFrustum"];
        users: Set<three.Object3D>;
        epoch: number;
        frustum: three.Frustum | three.FrustumArray | undefined;
        visible: boolean;
    };

/**
     * 실제 튜브 접합부의 기준점과 연결 방향입니다.
     */
    type UOutlineTubeCornerNode = {
        /**
         * 로컬 꼭짓점
         */
        position: three.Vector3;
        /**
         * 꼭짓점에서 이웃으로 향하는 단위 방향
         */
        directions: Array<three.Vector3>;
        /**
         * 방향 텍스처의 시작 인덱스
         */
        offset: number;
    };

/**
     * 조절 가능한 튜브 코너의 생성 자료입니다.
     */
    type UOutlineTubeCornerGraph = {
        /**
         * 접합 메시를 추가할 꼭짓점
         */
        nodes: Array<UOutlineTubeCornerNode>;
        /**
         * 연결 방향을 보관하는 전용 텍스처
         */
        texture: three.DataTexture;
        /**
         * 텍스처 크기
         */
        size: three.Vector2;
    };

export type { U3dOutline, U3dOutlineMaterialState, UGeometryOutlineTarget, UOutlineParentCullingRecord, UOutlineTubeCornerGraph, UOutlineTubeCornerNode, USphereOutlineDepth, USphereOutlineMask, USphereOutlineScene, UTubeOutlineSurfaceCache, UTubeOutlineSurfaceCapture, UTubeOutlineSurfaceEntry };
