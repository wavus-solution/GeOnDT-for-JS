// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";

declare class MeshBVH {
    static serialize(bvh: any, options?: {}): {
        roots: any;
        index: any;
        indirectBuffer: any;
    };
    static deserialize(data: any, geometry: any, options?: {}): MeshBVH;
    constructor(geometry: any, options?: {});
    get indirect(): boolean;
    geometry: any;
    _roots: any;
    _indirectBuffer: any;
    resolveTriangleIndex: (i: any) => any;
    refit(nodeIndices?: any): void;
    traverse(callback: any, rootIndex?: number): void;
    raycast(ray: any, materialOrSide?: 0, near?: number, far?: number): any[];
    raycastFirst(ray: any, materialOrSide?: 0, near?: number, far?: number): any;
    intersectsGeometry(otherGeometry: any, geomToMesh: any): boolean;
    shapecast(callbacks: any): boolean;
    bvhcast(otherBvh: any, matrixToLocal: any, callbacks: any): boolean;
    intersectsBox(box: any, boxToMesh: any): boolean;
    intersectsSphere(sphere: any): boolean;
    closestPointToGeometry(otherGeometry: any, geometryToBvh: any, target1?: {}, target2?: {}, minThreshold?: number, maxThreshold?: number): {};
    closestPointToPoint(point: any, target?: {}, minThreshold?: number, maxThreshold?: number): {};
    getBoundingBox(target: any): any;
}

export type { MeshBVH };
