// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { UTaskProcessor } from "../UTaskProcessor.js";
import type { GLTFLoader } from "../../lib/three/loaders/GLTFLoader.js";

/** subExtends/subSuper의 실제 멤버 선택을 반영한 빌드 전용 선언입니다. */
interface GeOnDTMixedInstance_UGLTFLoader {
"dracoLoader": any;
"ktx2Loader": any;
"meshoptDecoder": any;
"pluginCallbacks": any[];
"load"(url: any, onLoad: any, onProgress: any, onError: any): void;
"setDRACOLoader"(dracoLoader: any): GLTFLoader;
"setDDSLoader"(): void;
"setKTX2Loader"(ktx2Loader: any): GLTFLoader;
"setMeshoptDecoder"(meshoptDecoder: any): GLTFLoader;
"register"(callback: any): GLTFLoader;
"unregister"(callback: any): GLTFLoader;
"parseAsync"(data: any, path: any): Promise<any>;
"crossOrigin": string;
"withCredentials": boolean;
"path": string;
"resourcePath": string;
"manager": three.LoadingManager;
"requestHeader": { [header: string]: string; };
"loadAsync"(url: string, onProgress?: ((event: ProgressEvent<EventTarget>) => void) | undefined): Promise<any>;
"setCrossOrigin"(crossOrigin: string): this;
"setWithCredentials"(value: boolean): this;
"setPath"(path: string): this;
"setResourcePath"(resourcePath: string): this;
"setRequestHeader"(requestHeader: { [header: string]: string; }): this;
"abort"(): this;
}

declare const UGLTFLoader_base: Omit<typeof GLTFLoader, "prototype"> & {
    new (manager?: any): GeOnDTMixedInstance_UGLTFLoader;
    prototype: GeOnDTMixedInstance_UGLTFLoader;
};

declare class UGLTFLoader extends UGLTFLoader_base {
    static dracoLoader: any;
    static ktx2Loader: any;
    static g_useWebWorker: boolean;
    static g_taskProcessor: UTaskProcessor;
    /**
     * GLTF 로더를 생성합니다.
     * @param {import('three').LoadingManager} [manager] 로딩 관리자. 생략하면 기본 관리자를 사용합니다.
     */
    constructor(manager?: three.LoadingManager);
    _classtype: string;
    meshoptDecoder: {
        supported: boolean;
        ready?: undefined;
        useWorkers?: undefined;
        decodeVertexBuffer?: undefined;
        decodeIndexBuffer?: undefined;
        decodeIndexSequence?: undefined;
        decodeGltfBuffer?: undefined;
        decodeGltfBufferAsync?: undefined;
    } | {
        ready: Promise<void>;
        supported: boolean;
        useWorkers: (count?: number) => void;
        decodeVertexBuffer: (target: any, count: any, size: any, source: any, filter: any) => void;
        decodeIndexBuffer: (target: any, count: any, size: any, source: any) => void;
        decodeIndexSequence: (target: any, count: any, size: any, source: any) => void;
        decodeGltfBuffer: (target: any, count: any, size: any, source: any, mode: any, filter: any) => void;
        decodeGltfBufferAsync: (count: any, size: any, source: any, mode: any, filter: any) => Promise<any>;
    };
    /**
     * 원본 모델과 참조 자원을 읽으며 로컬 파일 묶음에는 개별 주소 해석을 적용합니다.
     *
     * @override
     *
     * @param {string} url 모델 주소
     * @param {Parameters<GLTFLoader['load']>[1]} onLoad 완료 콜백
     * @param {Parameters<GLTFLoader['load']>[2]} [onProgress] 진행 콜백
     * @param {Parameters<GLTFLoader['load']>[3]} [onError] 실패 콜백
     * @returns {ReturnType<GLTFLoader['load']>} 부모 로더의 요청 반환값
     */
    override load(url: string, onLoad: Parameters<GLTFLoader["load"]>[1], onProgress?: Parameters<GLTFLoader["load"]>[2], onError?: Parameters<GLTFLoader["load"]>[3]): ReturnType<GLTFLoader["load"]>;
    /**
     * 원본 데이터 준비부터 장면 후처리까지의 실패를 같은 오류 콜백으로 전달합니다.
     *
     * @param {string|ArrayBuffer|object} data glTF/GLB 원본 데이터. b3dm 내부 GLB는 원본 b3dm 버퍼가 그대로 들어올 수 있다.
     * @param {string} path 외부 리소스 기준 경로
     * @param {Function} onLoad 파싱 완료 콜백
     * @param {Function} onError 파싱 실패 콜백
     * @param {object | null} layer 기존 호출 호환용 레이어 인자. 레이어 없이 파싱하면 null을 전달합니다.
     * @param {number} [byteOffset=0] data가 ArrayBuffer일 때 GLB/glTF가 시작되는 위치
     * @param {number} [byteLength] data 안에서 파싱할 GLB/glTF 길이
     * @param {Partial<{skipAnimations: boolean, skipCameras: boolean}>} [parseOptions] 3D Tiles처럼 animation/camera 결과를 쓰지 않는 경로의 선택 최적화 옵션
     * @returns {Promise<void>} 완료 콜백 또는 오류 콜백 처리까지 기다리는 Promise. 오류 콜백이 없으면 원래 오류로 거부됩니다.
     */
    parse(data: string | ArrayBuffer | object, path: string, onLoad: Function, onError: Function, layer: object | null, byteOffset?: number, byteLength?: number, parseOptions?: Partial<{
        skipAnimations: boolean;
        skipCameras: boolean;
    }>): Promise<void>;
    setDracoDecodePath(path: any): void;
    setWorkerLimit(limit: any): void;
    dispose(): void;
}

export type { GeOnDTMixedInstance_UGLTFLoader, UGLTFLoader, UGLTFLoader_base };
