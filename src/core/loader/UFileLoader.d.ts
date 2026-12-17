// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { ULocalFileSession } from "./ULocalFileResources.js";

/**
 * 같은 URL의 다운로드 결과를 기다리는 개별 소비자 콜백 정보이다.
 *
 * `loading`과 `callbackMap`은 문자열 URL/ID로 조회하는 공유 맵이므로, 이 타입을 명시하지 않으면
 * TypeScript가 두 정적 필드를 단순한 `{}`로 추론하여 외부 모듈의 문자열 키 접근을 거부한다.
 * 맵에서 삭제된 키를 조회할 수 있는 실제 동작까지 반영하기 위해 각 값에는 `undefined`를 허용한다.
 */
type UFileLoaderCallback = {
    /**
     * 다운로드 완료 콜백. 데이터 형식은 `responseType`을 따른다
     */
    onLoad: undefined | ((arg0: any) => void);
    /**
     * 다운로드 진행 콜백
     */
    onProgress: undefined | ((arg0: ProgressEvent) => void);
    /**
     * 다운로드 실패 또는 콜백 취소 알림
     */
    onError: undefined | ((arg0: unknown) => void);
    /**
     * 같은 URL의 소비자들이 공유하는 취소 컨트롤러
     */
    abortController: AbortController | undefined;
    /**
     * 소비자 콜백을 식별하는 고유 ID
     */
    id: string;
};

/**
 * ~extends import('three').FileLoader <br>
 *
 * 같은 URL의 요청을 하나로 합쳐 내려받는 파일 로더입니다. <br>
 * 정적 맵 `loading`(URL별 소비자 콜백)과 `callbackMap`(ID별 콜백)으로 중복 요청을 합치고, URL마다 하나의
 * `AbortController`를 소비자들이 공유합니다. 부모 `FileLoader`의 인스턴스별 취소 컨트롤러는 쓰지 않으므로
 * `abort`는 인스턴스가 아닌 URL 단위로 동작합니다. <br>
 * `onLoad`에 전달되는 데이터 형식은 인스턴스의 `responseType`에 따라 달라지므로(`arraybuffer` → ArrayBuffer,
 * `json` → object, `text` → string, `blob` → Blob, `document` → Document) 정적으로 하나의 타입을 정할 수 없어 `any`로 둡니다.
 *
 * @extends {THREE.FileLoader<any>}
 */
declare class UFileLoader extends three.FileLoader<any> {
    /**
     * URL별로 등록된 소비자 콜백 목록입니다.
     *
     * @type {Record<string, Array<UFileLoaderCallback> | undefined>}
     */
    static loading: Record<string, Array<UFileLoaderCallback> | undefined>;
    /**
     * 상대 경로를 보존한 로컬 파일 묶음을 등록합니다. 레이어에 가상 주소를 전달하고 삭제할 때 핸들을 해제합니다.
     *
     * @param {Iterable<File | {path: string, file: Blob}>} files 파일 또는 상대 경로와 원본 바이트 목록
     * @param {{directories?: Array<{path:string,handle:FileSystemDirectoryHandle}>}} [options] 비동기 파일 조회를 지원하는 로더가 요청 시 읽을 폴더. 그 외 형식의 참조 파일은 files에 먼저 등록합니다.
     * @returns {import('@union3d/core/loader/ULocalFileResources').ULocalFileSession} 파일 묶음의 소유 핸들
     * @throws {Error} 상대 경로가 잘못됐거나 중복된 경우
     */
    static registerLocalFiles(files: Iterable<File | {
        path: string;
        file: Blob;
    }>, options?: {
        directories?: Array<{
            path: string;
            handle: FileSystemDirectoryHandle;
        }>;
    }): ULocalFileSession;
    /**
     * 로컬 파일의 가상 주소를 실제 요청 주소로 변환합니다. 외부 주소는 그대로 유지합니다.
     *
     * @param {string} url 요청 주소
     * @returns {string} 실제 파일 주소 또는 외부 주소
     * @throws {Error} 로컬 파일이 없거나 해제된 경우
     */
    static resolveLocalUrl(url: string): string;
    /**
     * 로컬 폴더의 요청된 파일만 읽어 실제 주소로 연결합니다.
     * @param {string} url 원본 요청 주소
     * @param {AbortSignal} [signal] 요청 취소 신호
     * @returns {Promise<string>} 실제 요청 주소
     * @throws {Error} 파일을 찾지 못하거나 취소·해제된 경우
     */
    static resolveLocalUrlAsync(url: string, signal?: AbortSignal): Promise<string>;
    /**
     * 소비자 ID로 조회하는 콜백 맵입니다.
     *
     * @type {Record<string, UFileLoaderCallback | undefined>}
     */
    static callbackMap: Record<string, UFileLoaderCallback | undefined>;
    constructor(manager: any);
    getLoading(url: any): UFileLoaderCallback[];
    deleteCallBack(id: any): void;
    /**
     * 등록된 호출자 하나를 취소하고 더 이상 활성 호출자가 없으면 실제 fetch도 중단합니다.
     * 동일 URL을 공유하는 다른 호출자가 남아 있으면 네트워크 요청은 유지합니다. <br>
     * 예를 들어 이미지 PBF와 벡터 PBF가 같은 URL을 내려받는 동안 이미지 소비자만 취소할 때 사용합니다.
     * URL 전체를 중단하는 abort(url)과 달리, 남아 있는 벡터 소비자는 기존 요청의 결과를 계속 받을 수 있습니다.
     *
     * @param {string} id 취소할 callback 식별자입니다.
     * @returns {boolean} 취소할 callback이 존재했는지 여부입니다.
     */
    cancelById(id: string): boolean;
    isLoading(url: any): boolean;
    /**
     * URL을 기다리는 모든 소비자가 공유하는 취소 컨트롤러를 취소합니다. <br>
     * 부모 `Loader.abort()`와 달리 인스턴스가 아닌 URL 단위로 동작하며, `url`이 없으면 아무 것도 하지 않습니다.
     *
     * @override
     *
     * @param {string} [url] 취소할 요청의 URL
     * @returns {this}
     */
    override abort(url?: string): this;
    /**
     * URL의 파일을 내려받아 `responseType`에 맞는 형식으로 `onLoad`에 전달합니다. <br>
     * 같은 URL의 취소되지 않은 요청이 진행 중이면 콜백만 등록하며, three `Cache`에 있으면 즉시 그 데이터를 반환합니다. <br>
     * 취소 직후 같은 URL을 다시 요청할 수 있으므로, 비동기 응답 처리는 URL의 현재 등록값이 아닌
     * 각 네트워크 요청이 소유한 콜백 목록을 사용합니다. 이전 요청의 종료가 새 요청을 정리하지 않도록 보호합니다.
     * 로컬 묶음의 논리 주소는 서버용 URL 변환기를 거치지 않고 요청 식별자로 유지합니다. <br>
     * 요청 주소·헤더·Request 생성 또는 fetch 시작의 동기 실패도 원래 사유로 onError에 전달합니다. <br>
     * 시작 전 실패에는 itemStart·itemEnd를 호출하지 않으며, 진행 중인 다른 소비자 등록을 정리하지 않습니다.
     *
     * @override
     *
     * @param {string} url 요청 URL
     * @param {(data: any) => void} [onLoad] 완료 콜백. 데이터 형식은 `responseType`을 따릅니다(`arraybuffer` → ArrayBuffer, `json` → object, `text` → string, `blob` → Blob, `document` → Document)
     * @param {(function(ProgressEvent): void) | null} [onProgress] 진행 콜백
     * @param {(function(unknown): void) | null} [onError] 실패 또는 취소 콜백. 취소도 이 콜백으로 전달됩니다
     * @param {(function(unknown): void) | null} [onAbort] 사용하지 않습니다. 기존 호출부 호환을 위해 자리만 유지합니다
     * @param {string} [id] 소비자 콜백 ID. 기본값은 새 UUID
     * @returns {unknown} 캐시에 있으면 그 데이터, 아니면 undefined
     */
    override load(url: string, onLoad?: (data: any) => void, onProgress?: ((arg0: ProgressEvent) => void) | null, onError?: ((arg0: unknown) => void) | null, onAbort?: ((arg0: unknown) => void) | null, id?: string): unknown;
}

export type { UFileLoader, UFileLoaderCallback };
