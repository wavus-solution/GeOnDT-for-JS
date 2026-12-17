// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { UByteBuffer } from "../UByteBuffer.js";

/**
 * @classdesc
 * `umesh` 파일을 javascript Object 형태로 변환하는 파서(parser) 클래스
 * @memberOf GeOnDT.parser
 * @summary `umesh` 파일을 javascript Object 형태로 변환하는 파서(parser) 클래스
 *
 */
declare class UMeshParser {
    static textDecoder: TextDecoder;
    /**
     * @type {WeakSet<ArrayBuffer | import('@union3d/core/UByteBuffer').UByteBuffer>}
     *
     * 로컬 입력에서 읽은 문자열 버퍼
     *
     */
    static localStringBuffers: WeakSet<ArrayBuffer | UByteBuffer>;
    _classtype: string;
    /**
     * umesh 파일 경로(url)를 통해 파일 데이터를 로드하고 파일을 파싱하는 함수.
     * @param path {String} 파일 경로(url)
     * @param onload {function} 파싱 완료 후 호출되는 함수
     * @param onerror {function} 파싱 오류 시 호출되는 함수
     */
    load(path: string, onload: Function, onerror: Function): void;
    loadResources(path: any, resources: any): Promise<three.Texture<any, three.TextureEventMap>[]>;
    /**
     * UMESH 원본과 선택한 보조 파일을 함께 해석하여 완성된 모델 트리를 전달합니다.
     *
     * @param {FileList | File | Array<File> | ArrayBuffer | import('@union3d/core/UByteBuffer').UByteBuffer} files UMESH 원본 또는 파일 묶음
     * @param {function(Array<import('three').Object3D>): void} onload 파싱과 모델 구성이 완료된 뒤 호출할 함수
     * @returns {Promise<void>} 모델 구성과 완료 콜백까지 기다리는 Promise
     * @throws {Error} 파일을 읽거나 형식을 해석하거나 참조 자원을 구성할 수 없는 경우
     */
    parse(files: FileList | File | Array<File> | ArrayBuffer | UByteBuffer, onload: (arg0: Array<three.Object3D>) => void): Promise<void>;
    readMesh(br: any, vo: any, version: any): void;
    /**
     * 선택 파일의 UTF-8 이름을 복원하며 원격 바이트 입력은 기존 문자열 해석을 유지합니다.
     *
     * @param {import('@union3d/core/UByteBuffer').UByteBuffer} br 읽을 위치를 가진 원본 버퍼
     * @returns {string} 리소스 이름이나 원본 문자열
     */
    readString(br: UByteBuffer): string;
}

export type { UMeshParser };
