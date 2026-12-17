// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";

/**
     * 법선 계산의 입력을 비교하는 스냅샷입니다. <br>
     * 타일이나 앱은 보관하지 않습니다.
     */
    type UTerrainNormalStamp = {
        /**
         * 위치 배열
         */
        positions: three.TypedArray;
        /**
         * 법선 배열
         */
        normals: three.TypedArray;
        /**
         * 위치 속성 변경 번호
         */
        positionVersion: number;
        /**
         * 법선 속성 변경 번호
         */
        normalVersion: number;
        /**
         * 고도 적용 변경 번호
         */
        heightRevision: number;
        /**
         * 격자 너비
         */
        width: number | undefined;
        /**
         * 격자 높이
         */
        height: number | undefined;
        /**
         * 스커트 정점 수
         */
        skirt: number;
        /**
         * 타일 최소 X
         */
        minX: number;
        /**
         * 타일 최대 X
         */
        maxX: number;
        /**
         * 타일 최소 Y
         */
        minY: number;
        /**
         * 타일 최대 Y
         */
        maxY: number;
        /**
         * 높이 축척을 결정하는 중심 Y
         */
        centerY: number;
        /**
         * 보관 당시 편집 영역 존재 여부
         */
        edited: boolean;
    };

/**
     * 타일의 유효한 표면 법선과 부모 상속 정책을 보관합니다.
     */
    type UTerrainNormalState = {
        /**
         * 마지막 계산을 마친 대상
         */
        surface: UTerrainNormalStamp;
        /**
         * 상속한 부모의 입력
         */
        source: UTerrainNormalStamp | undefined;
        /**
         * 부모 법선 상속 허용 여부
         */
        allowParent: boolean;
        /**
         * 전체 표면 법선 준비 여부
         */
        ready: boolean;
        /**
         * 경계만 미준비인 0 기반 격자 정점 인덱스의 독립 복사본. 기본 undefined이며 완료·재적용·복원 때 해제
         */
        boundaryPending?: ReadonlyArray<number>;
        /**
         * 준비 출처. 준비 전 undefined, 기하 geometry, 부모 parent, 파일 umf, 파일·기하 보완 mixed
         */
        origin?: UTerrainNormalOrigin | undefined;
    };

/**
     * 고도 적용 시 사용하는 법선 준비 정책입니다.
     */
    type UTerrainNormalUpdateOptions = {
        /**
         * 원본 고도의 최대 레벨
         */
        maxLevel?: number;
        /**
         * 병합하지 않은 고도의 부모 법선 상속 여부
         */
        allowParent?: boolean;
        /**
         * 현재 품질에서 법선을 준비할지 여부
         */
        recomputeNormals?: boolean;
        /**
         * 적용한 고도와 일치하는 표면 방향 조회기
         */
        source?: UTerrainNormalSource;
        /**
         * 고도 기록에 사용한 유한한 양수 투영 높이 배율
         */
        realScale?: number;
    };

/**
     * 완료된 법선 준비 출처입니다. <br>
     * 원본 파일 배열이나 콜백은 상태에 보관하지 않습니다.
     */
    type UTerrainNormalOrigin = "geometry" | "parent" | "umf" | "mixed";

/**
     * 고도 격자와 같은 순서로 방향을 읽는 일회성 조회 계약입니다.
     * read는 0 기반 표본 위치에서 유효한 방향을 찾으면 출력 배열의 첫 세 성분에 기록하고 true를 반환합니다.
     */
    type UTerrainNormalSource = {
        /**
         * 표면 가로 표본 수
         */
        width: number;
        /**
         * 표면 세로 표본 수
         */
        height: number;
        /**
         * 표본 방향 조회 함수
         */
        read: (index: number, target: Float32Array) => boolean;
    };

export type { UTerrainNormalOrigin, UTerrainNormalSource, UTerrainNormalStamp, UTerrainNormalState, UTerrainNormalUpdateOptions };
