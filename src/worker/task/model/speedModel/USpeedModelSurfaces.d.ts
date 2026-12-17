// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";

/**
 * 격자 좌표의 닫힌 삼각형 표면과 선택적인 꼭짓점 속도값입니다.
 * sideFaces는 삼각형마다 수직 마감면이면 1, 등치면이나 상하면이면 0을 보관합니다.
 * 성분 분할 요청에서는 구간 내 번호, 격자 셀 단위 부피, 깊이 격자 인덱스 범위도 보관합니다.
 */
type SpeedModelSurface = {
    positions: Float32Array;
    indices: Uint32Array;
} & Partial<{
    values: Float32Array;
    bandIndex: number;
    sideFaces: Uint8Array;
    componentId: number;
    componentVolume: number;
    componentDepthRange: number[];
}>;

export type { SpeedModelSurface };
