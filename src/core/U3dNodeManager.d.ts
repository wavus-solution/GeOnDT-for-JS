// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dNode } from "./U3dNode.js";
import type { UEventDispatcher } from "./UEventDispatcher.js";

declare class U3dNodeManager extends UEventDispatcher {
    static Event: {
        LINK_REGISTERED: string;
        BRANCH: string;
    };
    static "__#11848@#instance": any;
    static get Instance(): any;
    constructor();
    get nodes(): Map<any, any>;
    addNode(anchor: any, key: any): any;
    /** 노드 직접 등록(외부에서 만든 node를 관리 하에 넣고 싶을 때) */
    registerNode(node: any): void;
    getNodes(): any[];
    getNode(nodeId: any): any;
    getLinks(): any[];
    /**
     * 노드와 연결된 모든 링크를 해제하고 노드를 관리자에서 제거합니다.
     * 외부 객체(anchor)의 도형·재질은 해제하지 않습니다.
     * 이미 제거된 노드나 다른 관리 대상은 변경하지 않습니다.
     *
     * @param {string | import('@union3d/core/U3dNode').U3dNode} nodeOrId 제거할 노드 또는 식별자
     * @returns {boolean} 현재 관리 중인 노드를 제거했으면 true
     * @throws {TypeError} 문자열이나 U3dNode가 아닌 입력
     */
    removeNode(nodeOrId: string | U3dNode): boolean;
    /**
     * 등록된 모든 연결과 노드를 제거합니다.
     * 관리자의 이벤트 구독과 외부 객체의 렌더 자원은 유지합니다.
     */
    clear(): void;
    /**
     * 서로 다른 두 노드 사이에 방향 연결을 등록하고 식별자를 반환합니다.
     * 같은 key는 기존 연결을 교체합니다. 흐름 파이프는 UUID를 기본 key로 사용하며,
     * 같은 파이프 객체를 서로 다른 연결에 중복 등록할 수 없습니다.
     * 서로 다른 파이프로 같은 노드 쌍을 연결하는 것은 허용합니다.
     *
     * @param {import('@union3d/core/U3dNode').U3dNode} from 시작 노드
     * @param {import('@union3d/core/U3dNode').U3dNode} to 도착 노드
     * @param {string} [key] 연결 식별자
     * @param {Record<string, unknown>} [userData] 연결에 보관할 자료. object에 흐름 파이프를 연결할 수 있음
     * @returns {string} 등록된 연결 식별자
     * @throws {TypeError} 노드 또는 key의 타입이 잘못된 입력
     * @throws {RangeError} 자기 연결, 빈 key, 노드 식별자 충돌 또는 같은 파이프의 중복 연결
     */
    registerLink(from: U3dNode, to: U3dNode, key?: string, userData?: Record<string, unknown>): string;
    /** link 해제 */
    /** link 해제 */
    unregisterLink(linkId: any): void;
    getLink(linkId: any): any;
    /** node에서 downstream(나가는) edge 목록 */
    getOutLinks(node: any): any[];
    getInputLinks(node: any): any[];
    #private;
}

export type { U3dNodeManager };
