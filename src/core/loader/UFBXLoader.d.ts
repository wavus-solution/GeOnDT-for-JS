// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { FBXLoader } from "../../lib/three/loaders/FBXLoader.js";

declare class UFBXLoader extends FBXLoader {
    constructor(manager?: three.LoadingManager);
    /**
     * 원본 모델과 참조 자원을 읽으며 로컬 파일 묶음에는 개별 주소 해석을 적용합니다.
     *
     * @override
     *
     * @param {string} url 모델 주소
     * @param {Parameters<FBXLoader['load']>[1]} onLoad 완료 콜백
     * @param {Parameters<FBXLoader['load']>[2]} [onProgress] 진행 콜백
     * @param {Parameters<FBXLoader['load']>[3]} [onError] 실패 콜백
     * @returns {ReturnType<FBXLoader['load']>} 부모 로더의 요청 반환값
     */
    override load(url: string, onLoad: Parameters<FBXLoader["load"]>[1], onProgress?: Parameters<FBXLoader["load"]>[2], onError?: Parameters<FBXLoader["load"]>[3]): ReturnType<FBXLoader["load"]>;
}

export type { UFBXLoader };
