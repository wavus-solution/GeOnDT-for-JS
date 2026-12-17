// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";

type ULocalDirectory = {
    /**
     * 선택한 폴더의 상대 경로
     */
    path: string;
    /**
     * 파일 조회 권한을 가진 폴더 핸들
     */
    handle: FileSystemDirectoryHandle;
};

/**
 * 로컬 파일 묶음의 소유 핸들입니다. 마지막 소유자가 해제될 때 자원 주소를 정리합니다.
 */
type ULocalFileSession = {
    /**
     * 파일 묶음의 가상 기준 폴더 주소
     */
    baseUrl: string;
    /**
     * 상대 경로나 가상 주소를 실제 파일 주소로 변환하는 함수
     */
    resolve: (path: string) => string;
    /**
     * 필요한 폴더 파일만 조회하여 실제 주소로 변환하는 함수
     */
    resolveAsync: (path: string, signal?: AbortSignal) => Promise<string>;
    /**
     * 같은 자원을 유지하는 별도 소유 핸들을 만드는 함수
     */
    retain: () => ULocalFileSession;
    /**
     * 이 핸들의 소유권을 한 번 반납하는 함수
     */
    dispose: () => void;
};

export type { ULocalDirectory, ULocalFileSession };
