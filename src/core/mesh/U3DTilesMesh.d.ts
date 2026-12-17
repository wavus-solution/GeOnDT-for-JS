// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";

/**
 * ~extends import('three').Mesh <br>
 *
 * 3D Tiles의 형상과 배치별 선택 표현을 관리합니다.
 */
declare class U3DTilesMesh extends three.Mesh<three.BufferGeometry<three.NormalBufferAttributes, three.BufferGeometryEventMap>, three.Material<three.MaterialEventMap> | three.Material<three.MaterialEventMap>[], three.Object3DEventMap> {
    constructor(geometry: any, material: any, opt: any);
    /**
     * 데이터 사용자가 원본 콘텐츠·배치·노드 경로로 부여한 식별값입니다.
     * 미등록·일반 복제본은 undefined이며 등록 주체가 새 사용 위치에 맞게 부여합니다.
     *
     * @type {string | undefined}
     */
    puid: string | undefined;
    /**
     * 자동 재로딩 대상은 puid, 일반 복제본은 현재 인스턴스의 uuid를 반환합니다.
     *
     * @returns {string} puid 또는 현재 객체의 uuid
     */
    getUid(): string;
    _ulayername: any;
    _utype: any;
    _disposed: boolean;
    _backgroundColor: any;
    _isBIM: boolean;
    _pickMesh: any;
    _makeLevel: any;
    _BIMLevelLengthList: any[];
    /**
     * 배치별 색상 강조에 필요한 정보가 있는지 확인합니다. <br>
     * 형상이 해제됐거나 정점 위치 또는 배치 번호 속성이 없으면 false를 반환합니다. <br>
     * 교차 결과가 있으면 단일 메시에서 해당 면의 배치 번호를 읽을 수 있는지도 확인합니다. <br>
     * 부모에 배치 표가 있으면 부모가 `UGroup`이고 교차 객체가 있는지만 확인하며, 실제 자식 검색은 `pickMaterial()`에서 수행합니다.
     *
     * @param {Partial<{object: object, face: {b: number} | null, faceIndex: number}>} [intersectInfo] 그룹에서 찾을 교차 객체 또는 단일 메시의 교차 면 정보
     * @returns {boolean} 필요한 정점 속성과 전달된 교차 정보가 위 조건을 충족하면 true
     */
    isPickEnabled(intersectInfo?: Partial<{
        object: object;
        face: {
            b: number;
        } | null;
        faceIndex: number;
    }>): boolean;
    /**
     * 배치 색상 강조를 해제하고 보관한 색상과 재질 설정을 복원합니다. <br>
     * 그룹에서는 선택한 자식의 색상과 불투명도를 복원하며 투명 렌더링 설정은 유지합니다. <br>
     * 단일 메시에서는 기존 정점 색상과 사용 여부를 복원하고, 강조용으로 만든 색상 버퍼는 배경색으로 채워 재사용합니다. <br>
     * 형상이 이미 해제된 메시에는 아무 작업도 하지 않습니다.
     */
    restoreMaterial(): void;
    /**
     * 교차한 면이나 그룹의 자식 메시가 속한 배치를 강조합니다. <br>
     * 단일 메시에서 배치 번호를 찾지 못하면 기존 강조를 유지합니다. <br>
     * 배치 이름 표가 없어도 색상을 적용할 수 있습니다.
     *
     * @param {any} intersectInfo 단일 메시의 `face.b` 또는 `faceIndex`를 담은 교차 결과. 부모에 배치 표가 있으면 `object`에 그룹 안의 실제 자식 메시를 지정합니다.
     * @param {import('three').ColorRepresentation} [color=HIGH_LIGHT_COLOR] 배치에 표시할 색상
     * @param {number} [opacity=HIGH_LIGHT_OPACITY] 그룹에서 선택한 자식 메시의 불투명도. 단일 메시의 정점 색상에는 적용하지 않습니다.
     * @throws {Error} 부모 그룹에서 교차 결과의 자식 메시를 찾지 못한 경우
     */
    pickMaterial(intersectInfo: any, color?: three.ColorRepresentation, opacity?: number): void;
    getUType(): any;
    setUType(type: any): void;
    /**
     * 표시 중인 메시만 광선과의 교차를 검사합니다.
     *
     * @override
     */
    override raycast(a: any, b: any): void;
    getLayerName(): any;
    setLayerName(name: any): void;
    getBatchGroupName(): any;
    getBatchMeshName(): any;
    getBatchGroupMeshNames(): any;
    getParent(): three.Object3D<three.Object3DEventMap>;
    getChildren(): any[];
    setBIMLevelLengthList(list: any): void;
    isBIM(): boolean;
    getBIMLevelLengthList(): any[];
    setMakeLevel(level: any): void;
    getMakeLevel(): any;
    getBBox(): three.Box3;
    getParentfromLevel(level: any): U3DTilesMesh;
    traverseFace(callback: any): void;
    getVertexAsFace(face: any, isAbsolute: any): any[];
    getAbsoluteVertex(vertexX: any, vertexY: any, vertexZ: any): three.Vector3;
}

export type { U3DTilesMesh };
