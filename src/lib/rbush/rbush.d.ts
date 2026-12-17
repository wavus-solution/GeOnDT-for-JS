// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";

declare class RBush {
    constructor(maxEntries?: number);
    _maxEntries: number;
    _minEntries: number;
    all(): any;
    search(bbox: any): any[];
    collides(bbox: any): boolean;
    load(data: any): this;
    data: any;
    insert(item: any): this;
    clear(): this;
    remove(item: any, equalsFn: any): this;
    toBBox(item: any): any;
    compareMinX(a: any, b: any): number;
    compareMinY(a: any, b: any): number;
    toJSON(): any;
    fromJSON(data: any): this;
    _all(node: any, result: any): any;
    _build(items: any, left: any, right: any, height: any): {
        children: any;
        height: number;
        leaf: boolean;
        minX: number;
        minY: number;
        maxX: number;
        maxY: number;
    };
    _chooseSubtree(bbox: any, node: any, level: any, path: any): any;
    _insert(item: any, level: any, isNode: any): void;
    _split(insertPath: any, level: any): void;
    _splitRoot(node: any, newNode: any): void;
    _chooseSplitIndex(node: any, m: any, M: any): any;
    _chooseSplitAxis(node: any, m: any, M: any): void;
    _allDistMargin(node: any, m: any, M: any, compare: any): number;
    _adjustParentBBoxes(bbox: any, path: any, level: any): void;
    _condense(path: any): void;
}

export type { RBush };
