// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dModelLayer, U3dModelLayerCO } from "./U3dModelLayer.js";
import type { U3dQueue } from "../core/U3dQueue.js";
import type { UCheckTime } from "../core/UCheckTime.js";
import type { UDrawArg } from "../core/UDrawArg.js";
import type { UTaskProcessor } from "../core/UTaskProcessor.js";
import type { UFileLoader } from "../core/loader/UFileLoader.js";
import type { UTextureLoader } from "../core/loader/UTextureLoader.js";
import type { ModelMaterial } from "../core/mesh/UModelMesh.js";
import type { TileInfo, U3fPackagedInfo } from "../meta/U3fPackagedInfo.js";
import type { U3dQuadTile } from "../quadtree/U3dQuadTile.js";
import type { Common_Material, KeyValue, ModelMesh } from "../types/global.js";
import type { DeferredPromise } from "../util/deferredPromise.js";

/**
 * ~extends import('@union3d/3dLayer/U3dModelLayer').U3dModelLayer <br>
 *
 * U3F 모델을 타일 단위로 로드하고 표시·편집·해제하는 레이어입니다.
 *
 * @group 3dLayer
 *
 * @example
 *  let Layer = app.create3DFModelLayer({
 *      name: "chuncheon",
 *      basename: "chuncheon",
 *      baseurl: 'https://3d.geon.kr/data/model/gangwondo/chuncheon',
 *      minlevel: 17,
 *      maxlevel: 17,
 *      ext: '.u3f',
 *      useproxy: true
 *  });
 */
declare class U3dModelU3FLayer extends U3dModelLayer {
    /**
     * 텍스처 품질 선택에 사용하는 변경 가능한 상수 모음입니다. HIGH는 high, LOW는 low입니다.
     *
     * @type {Record<string, string>}
     */
    static TEXTURE_LEVEL: Record<string, string>;
    /**
     * 모든 U3F 레이어가 공유하는 모델 복원 Worker 실행기입니다.
     *
     * @type {import('@union3d/core/UTaskProcessor').UTaskProcessor}
     */
    static g_TaskProcessor: UTaskProcessor;
    /**
     * 병합 모델에서 숨긴 구간에 재사용하는 공용 재질입니다.
     *
     * @type {ModelMaterial | undefined}
     */
    static nonDrawMaterial: ModelMaterial | undefined;
    /**
     * U3dModelU3FLayer 클래스 생성자입니다. <br>
     * 실제 데이터 요청은 initialize에서 시작합니다. <br>
     * baseUrl이 없으면 안내 로그를 남기고 자식 초기화를 중단합니다.
     *
     * @param {U3dModelU3FLayerCO} [opt={}] 모델 주소와 타일·이미지 로딩 및 표시 옵션
     */
    constructor(opt?: U3dModelU3FLayerCO);
    /**
     * 원본 레이어 정보에서 읽은 최소 타일 레벨입니다.
     *
     * @type {number}
     */
    _srcminlevel: number;
    /**
     * 원본 레이어 정보에서 읽은 최대 타일 레벨입니다.
     *
     * @type {number}
     */
    _srcmaxlevel: number;
    /**
     * 타일별 모델 작업 연결을 보관합니다.
     *
     * @type {Record<string, Array<string>>}
     */
    _u3fTiles: Record<string, Array<string>>;
    /**
     * 정리 시 보존할 타일 키 목록입니다.
     *
     * @type {Array<string>}
     */
    _keysPreserved: Array<string>;
    /**
     * 초기화 때 읽은 레이어 정보 참조입니다.
     *
     * @type {KeyValue | undefined}
     */
    _info: KeyValue | undefined;
    /**
     * 텍스처 경계의 반복 방식을 지정하는 Three.js 값입니다.
     *
     * @type {number}
     */
    _wrapping: number;
    /**
     * 최초 텍스처 적용 시 모델 표시도 함께 켤지 결정합니다.
     *
     * @type {boolean}
     */
    _useModelAndTexture: boolean;
    /**
     * 중간 타일 레벨에서 최소 모델 범위를 유지할지 결정합니다.
     *
     * @type {boolean}
     */
    _useMinMaxModel: boolean;
    /**
     * 압축 모델 요청에 사용하는 확장자입니다.
     *
     * @type {string}
     */
    _compressExt: string;
    /**
     * 타일 요청의 Y 인덱스를 반전할지 결정합니다.
     *
     * @type {boolean}
     */
    _reverseY: boolean;
    /**
     * 타일 요청의 X 인덱스를 반전할지 결정합니다.
     *
     * @type {boolean}
     */
    _reverseX: boolean;
    /**
     * 다음 갱신에서 시간 간격 검사와 관계없이 상세 갱신할지 결정합니다.
     *
     * @type {boolean}
     */
    _forceUpdate: boolean;
    /**
     * 최대 이미지 레벨에서 낮출 단계 수입니다.
     *
     * @type {number}
     */
    _minusMaxlevel: number;
    /**
     * 모델에 조명 계산 없는 기본 재질을 사용할지 결정합니다.
     *
     * @type {boolean}
     */
    _useBaseMaterial: boolean;
    /**
     * 파서에 전달할 모델 분할 요청 여부입니다.
     *
     * @type {boolean}
     */
    _useSplitModel: boolean;
    /**
     * 가장 낮은 모델 레벨에 포함할 건물의 높이 기준입니다.
     *
     * @type {number}
     */
    _zeroLevelHeight: number;
    /**
     * 이 레이어가 사용하는 모델 형식 식별자입니다.
     *
     * @type {string}
     */
    _format: string;
    /**
     * 최초 모델 생성 시 사용할 이미지 레벨입니다.
     *
     * @type {number}
     */
    _startImageLevel: number;
    /**
     * 텍스처 상세 갱신을 기다리는 타일 대기열입니다.
     *
     * @type {import('@union3d/core/U3dQueue').U3dQueue}
     */
    _tileBuffer: U3dQueue;
    /**
     * 대기열에 등록한 타일을 키로 찾는 표입니다.
     *
     * @type {Record<string, import('@U3dQuadTile').U3dQuadTile>}
     */
    _tileBufferMap: Record<string, U3dQuadTile>;
    /**
     * 초기화 시 원본 레이어 정보를 요청할지 결정합니다.
     *
     * @type {boolean}
     */
    _needXml: boolean;
    /**
     * 프록시 사용 시 요청 주소 앞에 붙일 접두 URL입니다.
     *
     * @type {string}
     */
    _proxyurl: string;
    /**
     * 모델 요청에 프록시를 사용할지 결정합니다.
     *
     * @type {boolean}
     */
    _useproxy: boolean;
    /**
     * 레이어 정보 요청에 사용할 파일의 기본 이름입니다.
     *
     * @type {string}
     */
    _basename: string;
    /**
     * 타일별로 복원된 모델 식별자를 기록합니다.
     *
     * @type {KeyValue}
     */
    _tileModelMap: KeyValue;
    /**
     * 레이어에 복원된 모델 식별자를 기록합니다.
     *
     * @type {KeyValue}
     */
    _modelIds: KeyValue;
    /**
     * 복원된 모델에 경계 상자 표시를 추가할지 결정합니다.
     *
     * @type {boolean}
     */
    _useBoxHelper: boolean;
    /**
     * 이미지 갱신 작업을 우선 대기열에 등록할지 결정합니다.
     *
     * @type {boolean}
     */
    _immediateUpdateImage: boolean;
    /**
     * 앞선 갱신에서 관찰한 카메라 위치입니다.
     *
     * @type {import('three').Vector3 | undefined}
     */
    _prevPostion: three.Vector3 | undefined;
    /**
     * 현재 갱신에서 관찰한 카메라 위치입니다.
     *
     * @type {import('three').Vector3 | undefined}
     */
    _curPostion: three.Vector3 | undefined;
    /**
     * 카메라 이동 이후 수행한 상세 갱신 횟수입니다.
     *
     * @type {number}
     */
    _updateCount: number;
    /**
     * 모델 재질에 적용할 색상 문자열입니다.
     *
     * @type {string | undefined}
     */
    _meshColor: string | undefined;
    /**
     * 레이어·타일·모델 바이너리를 요청하는 로더입니다.
     *
     * @type {import('@union3d/core/loader/UFileLoader').UFileLoader}
     */
    _loader: UFileLoader;
    /**
     * 이 레이어가 요청한 텍스처의 로딩을 담당합니다.
     *
     * @type {import('@UTextureLoader').UTextureLoader}
     */
    _textureLoader: UTextureLoader;
    /**
     * 패키지 모델 요청 여부이며 초기화 시 원본 정보로 보완됩니다.
     *
     * @type {number | undefined}
     */
    _makeU3FPackage: number | undefined;
    /**
     * 패키지 모델 요청에서 사용할 번호입니다.
     *
     * @type {number}
     */
    _packageIndex: number;
    /**
     * 패키지 모델 요청에서 사용할 기본 이름입니다.
     *
     * @type {string}
     */
    _packageName: string;
    /**
     * 텍스처가 없는 모델 사이에 재질을 공유할지 결정합니다.
     *
     * @type {boolean | number}
     */
    _isShareMaterial: boolean | number;
    /**
     * 모델 복원을 Worker에 요청할지 결정합니다.
     *
     * @type {boolean}
     */
    _useWorker: boolean;
    /**
     * 패키지 타일 정보 JSON의 파일 이름입니다.
     *
     * @type {string | undefined}
     */
    _jsonname: string | undefined;
    /**
     * 패키지 타일 목록의 조회 상태를 보관합니다.
     *
     * @type {import('@union3d/meta/U3fPackagedInfo').U3fPackagedInfo}
     */
    _packagedInfo: U3fPackagedInfo;
    /**
     * 거리별 텍스처 상세 갱신을 사용할지 결정합니다.
     *
     * @type {boolean}
     */
    _isTextureUpdate: boolean;
    /**
     * 이미지 상세 전환 거리를 지정하며 0이면 렌더링 문맥의 값을 사용합니다.
     *
     * @type {number | undefined}
     */
    _textureDistance: number | undefined;
    /**
     * 복원 재질에 전달할 스타일 설정입니다.
     *
     * @type {string | undefined}
     */
    _style: string | undefined;
    /**
     * 이미지 갱신 작업의 실행 간격을 관리합니다.
     *
     * @type {import('@union3d/core/UCheckTime').UCheckTime}
     */
    _checkUpdateImage: UCheckTime;
    /**
     * 원본 레이어 정보에서 읽은 패키지 JSON 사용 상태입니다.
     *
     * @type {number | boolean}
     */
    _makeJson: number | boolean;
    /**
     * 타일 표시와 개별 모델 편집 시 복원할 재질 구간을 보관합니다.
     *
     * @type {KeyValue}
     */
    _refineCache: KeyValue;
    /**
     * 결합 그룹별 개별 모델의 편집 정보를 보관합니다.
     *
     * @type {KeyValue}
     */
    _composedCache: KeyValue;
    /**
     * 타일별로 요청한 모델 URL 목록입니다.
     *
     * @type {Record<string, Array<string>>}
     */
    _modelUrlMap: Record<string, Array<string>>;
    /**
     * 이미지 상세 선택에 적용할 품질 설정입니다.
     *
     * @type {string | undefined}
     */
    _textureLevel: string | undefined;
    /**
     * 이 레이어의 모델들이 재사용하며 dispose에서 해제하는 재질입니다.
     *
     * @type {Common_Material | undefined}
     */
    _sharedMaterial: Common_Material | undefined;
    /**
     * 앞선 상세 갱신에서 관찰한 모델 처리 개수입니다.
     *
     * @type {number | undefined}
     */
    _preUpdateCount: number | undefined;
    /**
     * 앞선 상세 갱신에서 마지막으로 처리한 타일 키입니다.
     *
     * @type {string | undefined}
     */
    _preUpdateLastTile: string | undefined;
    /**
     * 그림자 갱신 대상 그룹을 순회해 메시의 가시 상태와 갱신 시간을 반영합니다.
     *
     * @param {number} updateTime 각 메시의 갱신 여부 검사와 그림자 적용에 전달할 시간
     */
    updateShadow(updateTime: number): void;
    /**
     * 모델 텍스처의 품질 설정을 저장하고 화면 갱신을 요청합니다. <br>
     * high 또는 low 값은 품질 선택에 사용되지만 현재 입력 검사에서는 안내 로그도 출력됩니다. <br>
     * 안내 로그가 발생해도 입력값은 저장됩니다.
     *
     * @param {string} textureLevel 적용할 텍스처 품질
     */
    setTextureLevel(textureLevel: string): void;
    /**
     * 텍스처 품질 고정을 해제하여 거리별 자동 선택으로 돌아갑니다. <br>
     * 이 메서드는 별도의 화면 갱신을 요청하지 않습니다.
     */
    clearTextureLevel(): void;
    /**
     * 메쉬 정점/지오메트리 수를 집계하고 테스트 머터리얼을 적용합니다.
     *
     * @ignore
     */
    testMesh(): void;
    /**
     * 원본 레이어 정보를 읽어 표시 범위와 패키지 로딩 설정을 초기화합니다. <br>
     * 정보 요청·해석·부모 초기화에 실패하면 원래 사유로 레이어의 초기화를 거부합니다. <br>
     * 삭제 시 진행 중인 초기화는 AbortError로 거부하며, 늦은 응답은 적용하지 않습니다. <br>
     * 초기화가 진행 중이면 같은 정보 요청을 반환합니다. 실패 후 내부에서 _resetReady()를 호출하면 재시도할 수 있습니다. <br>
     * needXml이 false이면 부모 초기화와 완료 통지만 수행하며 Promise를 반환하지 않습니다. <br>
     * 패키지 JSON을 요청하는 경우 반환된 Promise와 별도로 초기화가 진행됩니다.
     *
     * @override
     *
     * @param {import('@UDrawArg').UDrawArg} [drawArg] 상위 호출부와 호환되는 렌더링 문맥
     * @returns {Promise<unknown> | undefined} 원본 정보 요청을 연결한 Promise, 원본 정보를 요청하지 않으면 undefined
     */
    override initialize(drawArg?: UDrawArg): Promise<unknown> | undefined;
    /**
     * 초기화된 레이어의 경계 상자를 반환합니다. <br>
     * 반환 객체는 복사본이 아니라 레이어가 보관한 원본 참조입니다.
     *
     * @returns {import('three').Box3} 레이어 경계 상자
     */
    getBoundingBox(): three.Box3;
    /**
     * 프록시·기본 주소·기본 이름을 결합한 레이어 정보 요청 URL을 반환합니다. <br>
     * 이름에 확장자가 이미 있어도 확장자를 다시 덧붙입니다.
     *
     * @returns {string} 레이어 정보 요청 URL
     */
    createU3GURL(): string;
    /**
     * 초기화에서 저장한 원본 레이어 정보를 반환합니다. <br>
     * 반환 객체를 변경하면 레이어가 사용하는 정보에도 반영됩니다.
     *
     * @returns {KeyValue | undefined} 저장된 레이어 정보, 초기화 전이면 undefined
     */
    getInfo(): KeyValue | undefined;
    /**
     * 레이어 정보를 요청하고 원본 최소·최대 타일 레벨을 기록합니다. <br>
     * 요청 실패·중단은 false로, 형식 식별 실패는 undefined로 거부합니다. <br>
     * 요청 생성과 바이너리 해석의 예외는 원래 사유로 거부하며, 손상된 데이터를 복구하지 않습니다. <br>
     * 레이어 삭제 시 대기 요청은 AbortError로 거부하고 늦은 응답은 해석하지 않습니다.
     *
     * @param {string} [url] 요청 URL이며 생략하면 createU3GURL의 결과 사용
     * @param {import('@UDrawArg').UDrawArg} [drawArg] 호출부 호환용 렌더링 문맥이며 현재 구현에서는 사용하지 않음
     * @returns {Promise<object>} 해석한 레이어 정보가 전달되는 완료 객체
     */
    getLayerInfo(url?: string, drawArg?: UDrawArg): Promise<object>;
    /**
     * 레이어 JSON 정보를 로드합니다. <br>
     * 요청 생성 예외는 원래 사유로, 기존 비동기 실패는 undefined로 거부합니다. <br>
     * 레이어 삭제 시 대기 요청은 AbortError로 거부합니다.
     *
     * @param {string} url JSON 요청 URL
     * @returns {Promise<object>} JSON 정보 Promise
     *
     * @ignore
     */
    getLayerJson(url: string): Promise<object>;
    /**
     * 타일 정보를 로드/파싱합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 타일
     * @param {number} indexX 타일 X 인덱스
     * @param {number} indexY 타일 Y 인덱스
     * @param {number} level 타일 레벨
     * @param {string} url 타일 정보 요청 URL
     * @returns {Promise<import('@union3d/meta/U3fPackagedInfo').TileInfo | undefined>} 타일 정보 Promise. 유효한 패키지 타일이 없으면 undefined
     *
     * @ignore
     */
    getTileInfo(tile: U3dQuadTile, indexX: number, indexY: number, level: number, url: string): Promise<TileInfo | undefined>;
    /**
     * 모델 정보를 로드/파싱하여 mesh로 변환합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 타일
     * @param {number} index 모델 인덱스
     * @param {string} url 모델 요청 URL
     * @param {string} baseurl 모델 기본 URL
     * @param {import('@UDrawArg').UDrawArg} drawArg draw 인자
     * @param {import('@union3d/meta/U3fPackagedInfo').TileInfo} tileInfo 타일 정보
     * @returns {Promise<unknown> | undefined} 모델 정보 Promise
     *
     * @ignore
     */
    getModelInfo(tile: U3dQuadTile, index: number, url: string, baseurl: string, drawArg: UDrawArg, tileInfo: TileInfo): Promise<unknown> | undefined;
    /**
     * 다음 상세 갱신에서 시간 간격 제한을 건너뛸지 설정합니다.
     *
     * @param {boolean} force 시간 간격과 관계없이 갱신할지 여부
     *
     * @ignore
     */
    setForceUpdate(force: boolean): void;
    /**
     * 다음 상세 갱신에서 시간 간격 제한을 건너뛸지 반환합니다.
     *
     * @returns {boolean} ForceUpdate 여부
     *
     * @ignore
     */
    getForceUpdate(): boolean;
    /**
     * 보존 목록에 기록된 타일을 순서대로 해제하고 목록을 비웁니다.
     */
    deletekeys(): void;
    /**
     * 진행 중인 초기화·정보 요청을 취소하고 부모 레이어·공간 색인·공유 재질을 해제합니다. <br>
     * 같은 URL을 사용하는 다른 소비자의 다운로드는 유지합니다.
     *
     * @override
     *
     * @param {import('@UDrawArg').UDrawArg} [drawArg] 호출부 호환용 인수이며 부모 해제에는 전달하지 않음
     * @returns {Promise<boolean>} 부모 레이어가 반환한 해제 완료 Promise
     */
    override dispose(drawArg?: UDrawArg): Promise<boolean>;
    /**
     * 텍스처를 로드합니다.
     *
     * @param {import('@union3d/3dLayer/U3dModelU3FLayer').U3dModelU3FLayer} self 레이어 인스턴스
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 타일
     * @param {string} url 텍스처 URL
     * @returns {Promise<import('three').Texture>} 텍스처 promise
     *
     * @ignore
     */
    getTexture(self: U3dModelU3FLayer, tile: U3dQuadTile, url: string): Promise<three.Texture>;
    /**
     * 메모리/캐시를 정리합니다.
     *
     * @ignore
     */
    cleanMemory(): void;
    /**
     * 상세 텍스처를 선택하고 대기 중인 타일 갱신을 처리합니다.
     * 앱의 갱신 중지 중에는 새 상세 요청을 보류하며 재개할 때 선택을 다시 수행합니다.
     *
     * @override
     *
     * @param {import('@UDrawArg').UDrawArg} drawArg draw 인자
     * @param {number} [curTime] 현재 시간
     *
     * @ignore
     */
    override update(drawArg: UDrawArg, curTime?: number): void;
    /**
     * 절두체 기준 타일 상세 업데이트 함수
     * 갱신 중지 중에는 새 텍스처 요청 대신 완료 콜백만 반환합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile
     * @param {import('@UDrawArg').UDrawArg} [opt]
     * @param {boolean | number} [curTime] 현재 시간 또는 force 플래그
     * @param {any} [resolve] resolve 콜백 (.call() 동적 호출 패턴)
     * @returns {any}
     *
     * @ignore
     */
    override updateDetailByFrustum(tile: U3dQuadTile, opt?: UDrawArg, curTime?: boolean | number, resolve?: any): any;
    /**
     * 입력받은 타일에 속한 모델을 레이어 위에 생성합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile
     * @returns {boolean | Promise<unknown> | undefined}
     *
     * @ignore
     */
    override createModel(tile: U3dQuadTile): boolean | Promise<unknown> | undefined;
    /**
     * 타일을 씬에 추가합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile
     *
     * @ignore
     */
    override addTileFromScene(tile: U3dQuadTile): void;
    /**
     * 타일을 씬에서 제거합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile
     *
     * @ignore
     */
    override removeTileFromScene(tile: U3dQuadTile): void;
    /**
     * 절두체 기준 모델 생성 함수
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile
     * @param {import('@UDrawArg').UDrawArg} drawArg
     * @param {boolean} [force]
     * @returns {any}
     *
     * @ignore
     */
    override createModelByFrustum(tile: U3dQuadTile, drawArg: UDrawArg, force?: boolean): any;
    /**
     * 블록 단위로 모델을 로드합니다.
     *
     * @param {import('@union3d/3dLayer/U3dModelU3FLayer').U3dModelU3FLayer} self
     * @param {string} baseurl
     * @param {number} startindex
     * @param {number} endindex
     * @param {number} blocksize
     * @param {number} max
     * @param {import('@U3dQuadTile').U3dQuadTile} tile
     * @param {import('@UDrawArg').UDrawArg} drawArg
     * @param {DeferredPromise<boolean>} endPromise
     *
     * @ignore
     */
    loadBlockModel(self: U3dModelU3FLayer, baseurl: string, startindex: number, endindex: number, blocksize: number, max: number, tile: U3dQuadTile, drawArg: UDrawArg, endPromise: DeferredPromise<boolean>): void;
    /**
     * 메쉬 색상을 설정합니다.
     *
     * @param {string | number} color
     *
     * @ignore
     */
    setMeshColor(color: string | number): void;
    /**
     * 면 단위로 메쉬를 분할하여 병합합니다.
     *
     * @override
     *
     * @param {ModelMesh} mesh
     * @param {number | function(import('three').Object3D, import('@UDrawArg').UDrawArg): void} [faceIndex] faceIndex 또는 afterFunction
     * @param {function(import('three').Object3D, import('@UDrawArg').UDrawArg, string): void} [onAfterFunction] 텍스처 처리 후 모델·렌더링 문맥·모델 ID를 받는 콜백
     * @returns {any}
     *
     * @ignore
     */
    override mergedMeshDivision(mesh: ModelMesh, faceIndex?: number | ((arg0: three.Object3D, arg1: UDrawArg) => void), onAfterFunction?: (arg0: three.Object3D, arg1: UDrawArg, arg2: string) => void): any;
    /**
     * 키에 해당하는 모델에 픽 재질을 설정합니다.
     *
     * @param {string} key
     * @param {string | number} color
     * @param {number} opacity
     * @param {string} meshId
     * @param {boolean} [isSetOutline=false]
     * @returns {Array<ModelMesh> | void}
     *
     * @ignore
     */
    setPickMaterial(key: string, color: string | number, opacity: number, meshId: string, isSetOutline?: boolean): Array<ModelMesh> | void;
    /**
     * 재질 인덱스를 제거합니다.
     *
     * @override
     *
     * @param {ModelMesh} object
     * @param {number} materialIndex
     * @returns {any}
     *
     * @ignore
     */
    override removeMaterialIndex(object: ModelMesh, materialIndex: number): any;
    /**
     * 메쉬의 바운딩 박스 정보를 구합니다.
     *
     * @param {ModelMesh} mesh 병합 그룹 정보를 조회할 메시
     * @returns {Array<{id: string, info: object}> | undefined} 병합 그룹 정보 배열. 메시가 없거나 재질이 배열이 아니면 undefined
     *
     * @ignore
     */
    getBoundingBoxInfo(mesh: ModelMesh): Array<{
        id: string;
        info: object;
    }> | undefined;
    /**
     * 결합 그룹에서 지정 모델의 편집 정보를 찾습니다. <br>
     * 반환값은 저장된 정보의 원본 참조입니다.
     *
     * @param {string} gid 결합 그룹 식별자
     * @param {string} childId 찾을 모델 식별자
     * @returns {U3dModelU3FLayerComposedInfo | undefined} 해당 모델의 편집 정보, 그룹이나 모델을 찾지 못하면 undefined
     */
    getComposedInfo(gid: string, childId: string): U3dModelU3FLayerComposedInfo | undefined;
    /**
     * 레이어의 영역(Rectangle)과 Box3 를 계산합니다.
     *
     * @ignore
     */
    computeRectangle(): void;
    /**
     * 편집된 텍스처를 타일에 적용합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 타일
     * @param {number} level 모델 레벨
     *
     * @ignore
     */
    applyEditedTextures(tile: U3dQuadTile, level: number): void;
    /**
     * 썸네일 raw 이미지로부터 텍스처를 생성합니다.
     *
     * @param {string | ArrayBuffer} thumbimage 썸네일 이미지 데이터
     * @param {any} promise 완료 promise 객체
     *
     * @ignore
     */
    createTextureFromImageRaw(thumbimage: string | ArrayBuffer, promise: any): void;
    /**
     * 머터리얼에 기본 색상/텍스처/스타일을 설정합니다.
     *
     * @param {ModelMaterial} material 머터리얼
     * @param {import('three').Texture} [texture] 재질에 적용할 단일 텍스처
     *
     * @ignore
     */
    setMaterial(material: ModelMaterial, texture?: three.Texture): void;
    /**
     * 파서의 복원 입력을 타일 그룹의 렌더링 메시로 생성합니다. <br>
     * 입력의 버퍼를 소비하며 공유 재질·타일 경계·편집 상태를 함께 갱신합니다. <br>
     * 타일 그룹·입력·렌더링 문맥이 없으면 생성하지 않습니다. <br>
     * 생성한 개별 메시마다 로드 이벤트를 발행하며 편집 분할로 중단한 경우에는 이후 메시를 생성하지 않습니다. <br>
     * 병합 대기 입력은 타일 정보에 등록하고 여기서는 메시를 반환하지 않습니다.
     *
     * @param {Array<U3FParsedObj>} objs 파서가 전달한 복원 입력
     * @param {import('three').Texture | Array<import('three').Texture> | undefined} texture 모델에 적용할 텍스처이며 배열은 ADD 병합 입력에서 사용
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 등록 대상 타일
     * @param {import('@UDrawArg').UDrawArg} drawArg 좌표 변환과 렌더링 문맥
     * @param {import('@union3d/meta/U3fPackagedInfo').TileInfo} tileInfo 타일의 표시 방식과 병합 대기 상태
     * @returns {ModelMesh | undefined} 생성된 루트 메시, 생성하지 않았으면 undefined
     *
     * @ignore
     */
    createModelMesh(objs: Array<U3FParsedObj>, texture: three.Texture | Array<three.Texture> | undefined, tile: U3dQuadTile, drawArg: UDrawArg, tileInfo: TileInfo): ModelMesh | undefined;
    /**
     * 병합 대기 입력을 타일 그룹의 렌더링 메시로 복원합니다. <br>
     * 입력 버퍼를 소비하며 취소로 중단하면 남은 입력의 텍스처와 버퍼 참조를 정리합니다. <br>
     * 지원하지 않는 복원 입력은 오류로 거부됩니다.
     *
     * @param {Array<U3FParsedObj>} objs 병합 대기 입력
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 등록 대상 타일
     * @param {import('@UDrawArg').UDrawArg} drawArg 렌더링 문맥
     * @returns {Promise<ModelMesh | undefined>} 생성된 루트 메시, 중단되었으면 undefined
     *
     * @ignore
     */
    mergeModelMesh(objs: Array<U3FParsedObj>, tile: U3dQuadTile, drawArg: UDrawArg): Promise<ModelMesh | undefined>;
    /**
     * face 인덱스 기준으로 mesh 를 분할합니다.
     *
     * @param {ModelMesh} mesh 대상 mesh
     * @param {number} faceIndex face 인덱스
     * @returns {{materialIndex: number, composedInfo: U3dModelU3FLayerComposedInfo, tileMaxKey: string} | void} 분할 정보
     *
     * @ignore
     */
    divisionMeshFromFace(mesh: ModelMesh, faceIndex: number): {
        materialIndex: number;
        composedInfo: U3dModelU3FLayerComposedInfo;
        tileMaxKey: string;
    } | void;
    /**
     * geometry group 분할 정보를 갱신합니다.
     *
     * @param {ModelMesh} mesh 대상 mesh
     * @param {number} index group 인덱스
     * @param {U3dModelU3FLayerComposedInfo} composedInfo 합성 메시 정보
     * @param {number} targetIndex 대상 머터리얼 인덱스
     * @returns {number | undefined} 적용한 재질 인덱스, 해당 범위가 없으면 undefined
     *
     * @ignore
     */
    setGroupsDivisionRefine(mesh: ModelMesh, index: number, composedInfo: U3dModelU3FLayerComposedInfo, targetIndex: number): number | undefined;
    /**
     * 합성 메시 정보 기준으로 pick 머터리얼을 적용합니다.
     *
     * @param {ModelMesh} mesh 대상 mesh
     * @param {import('three').Object3D} group group 객체
     * @param {Array<U3dModelU3FLayerComposedInfo>} composedInfo 합성 메시 정보
     * @param {boolean} [isSetOutline=false] 외곽선 설정 여부
     *
     * @ignore
     */
    applyPickMaterial(mesh: ModelMesh, group: three.Object3D, composedInfo: Array<U3dModelU3FLayerComposedInfo>, isSetOutline?: boolean): void;
    /**
     * 합성 메시 정보 기준으로 pick 머터리얼을 설정합니다.
     *
     * @param {ModelMesh} mesh
     * @param {U3dModelU3FLayerComposedInfo} composedInfo 합성 메시 정보
     * @param {string | number | import('three').ColorRepresentation} color
     * @param {number} opacity
     * @param {boolean} [isSetColor=true]
     *
     * @ignore
     */
    setPickMaterialByComposedInfo(mesh: ModelMesh, composedInfo: U3dModelU3FLayerComposedInfo, color: string | number | three.ColorRepresentation, opacity: number, isSetColor?: boolean): void;
    /**
     * refine 캐시를 조회합니다.
     *
     * @param {string} type refine 타입
     * @param {string} key 타일 키
     * @returns {Array<KeyValue> | void} refine 캐시
     *
     * @ignore
     */
    getRefineCache(type: string, key: string): Array<KeyValue> | void;
    /**
     * meshInfo 의 유효성을 검증합니다.
     *
     * @param {Array<{id: string | number, oid: string | number}>} meshInfo mesh 정보 배열
     * @param {Array<string>} list 검증 대상 리스트
     * @param {ModelMesh} mesh 대상 mesh
     *
     * @ignore
     */
    validationMeshInfo(meshInfo: Array<{
        id: string | number;
        oid: string | number;
    }>, list: Array<string>, mesh: ModelMesh): void;
}

/**
     * U3F 레이어의 초기화와 정보 요청 소유권을 파일 내부에서 관리하는 상태입니다.
     */
    type U3FLoadState = {
        /**
         * 진행 중 초기화
         */
        initialization: undefined | {
            request: undefined | DeferredPromise<object>;
            cancel: (arg0: unknown) => void;
        };
        /**
         * 이 레이어가 소유한 정보·JSON 요청
         */
        requests: Map<DeferredPromise<object>, {
            loader: UFileLoader;
            id: string;
        }>;
        /**
         * 타일 키별 정보 로딩·모델 큐 등록 요청. 교체·해제한 요청은 새 타일 상태를 변경하지 않습니다.
         */
        tileRequests: Map<string, DeferredPromise<boolean>>;
        /**
         * 타일 키·URL별 다운로드부터 메시 반영까지의 요청
         */
        modelRequests: Map<string, Map<string, U3FModelRequest>>;
    };

/**
     * 다운로드·텍스처·병합을 하나의 타일 그룹에 연결하는 진행 중 요청입니다.
     */
    type U3FModelRequest = {
        /**
         * 요청을 시작한 타일
         */
        tile: U3dQuadTile;
        /**
         * 요청을 시작한 그룹. 같은 키의 새 그룹과 구분합니다.
         */
        group: three.Object3D | undefined;
        /**
         * 이 요청의 호출자에게 전달할 완료 결과
         */
        completion: DeferredPromise<unknown>;
        /**
         * 자기 대기와 결과 반영 권한을 종결하는 함수
         */
        cancel: () => void;
    };

/**
     * U3F 파서가 생성한 불투명한 복원 입력입니다. <br>
     * 입력은 메시 생성 과정에서 소비되므로 완료 뒤 원본 버퍼의 보존을 기대하지 마십시오.
     * 레이어의 식별 준비 이후 id는 puid이며, 원본 피처 속성은 oid에 남습니다.
     * rootPuid는 등록 루트, composedPuid는 여러 조각으로 구성된 편집 단위를 가리킵니다.
     */
    type U3FParsedObj = KeyValue;

/**
     * 모델의 개별 편집 대상을 식별하는 결합 구간 정보입니다.
     * id는 합성 편집 단위의 puid(합성이 없으면 조각 puid), uid는 실제 조각 puid입니다.
     */
    type U3dModelU3FLayerComposedInfo = {
        id: string;
        start: number;
        count: number;
    } & KeyValue;

/**
     * ~extends U3dModelLayerCO <br>
     *
     * U3F 모델 레이어의 로딩과 표시를 설정하는 생성자 옵션입니다. <br>
     * 옵션 키는 대소문자를 구분하지 않으며 기존 소문자 표기도 사용할 수 있습니다.
     */
    type U3dModelU3FLayerCO_Content = {
        /**
         * 레이어 이름
         */
        name?: string;
        /**
         * 레이어 기본 이름
         */
        baseName?: string;
        /**
         * U3F 모델 기본 URL
         */
        baseUrl?: string;
        /**
         * 건물 이미지 포맷
         */
        ext?: string;
        /**
         * Y축반전 여부
         */
        reverseY?: boolean;
        /**
         * 레이어 가시화 최소 레벨
         */
        minLevel?: number;
        /**
         * 레이어 가시화 최대 레벨
         */
        maxLevel?: number;
        /**
         * 이미지 리소스 투명도
         */
        opacity?: number;
        /**
         * 레이어 투명 여부 `false`일 경우 `opacity`가 적용되지 않습니다.
         */
        transparent?: boolean;
        /**
         * `three.js`의 basematerial 사용여부
         */
        useBaseMaterial?: boolean;
        /**
         * 0 level 타일의 높이
         */
        zeroLevelHeight?: number;
        /**
         * Split Model 사용 여부
         */
        useSplitModel?: boolean;
        /**
         * startimagelevel
         */
        startImageLevel?: number;
        /**
         * xml 사용 여부
         */
        needXml?: boolean;
        /**
         * 프록시 URL
         */
        proxyUrl?: string;
        /**
         * 프록시 사용 여부
         */
        useProxy?: boolean;
        /**
         * U3F 모델 boundingbox
         */
        boundingBox?: KeyValue;
        /**
         * Box Helper 사용 여부
         */
        useBoxHelper?: boolean;
        /**
         * 거리에 따라 건물이미지 갱신주기 최우선으로 바꾸는 설정
         */
        immediateUpdateImage?: boolean;
        /**
         * 병합된 u3f.package 파일을 사용할 건지의 여부 (1 사용, 0 미사용)
         */
        makeU3FPackage?: number;
        /**
         * 텍스쳐가 없는 u3f일경우 머터리얼을 공유할건지의 여부 (1 사용, 0 미사용)
         */
        isShareMaterial?: boolean | number;
        /**
         * 텍스쳐가 있는 u3f일경우 텍스쳐 업데이트를 사용하는지의 여부
         */
        isTextureUpdate?: boolean;
        /**
         * 텍스처 업데이트 시 업데이트 거리 강제 설정
         */
        textureDistance?: number;
        /**
         * 텍스처 품질의 최대 해상도를 설정하는 옵션 ['low':최저 품질, 'high':최고 품질]
         */
        textureLevel?: string;
        /**
         * 텍스처 wrapping 모드
         */
        wrapping?: number;
        /**
         * 모델/텍스처 동시 사용 여부
         */
        useModelAndTexture?: boolean;
        /**
         * min/max 모델 사용 여부
         */
        useMinMixModel?: boolean;
        /**
         * 이미지 레벨 다운 값
         */
        minusMaxLevel?: number;
        /**
         * 머터리얼 스타일
         */
        style?: string;
        /**
         * 메쉬 색상
         */
        meshColor?: string;
        /**
         * 웹워커 사용 여부
         */
        useWorker?: boolean;
    };

/**
     * ~extends U3dModelLayerCO <br>
     *
     * U3F 모델 레이어의 로딩과 표시를 설정하는 생성자 옵션입니다. <br>
     * 옵션 키는 대소문자를 구분하지 않으며 기존 소문자 표기도 사용할 수 있습니다.
     */
    type U3dModelU3FLayerCO = Omit<Omit<U3dModelLayerCO, never> & U3dModelU3FLayerCO_Content, never>;

/**
     * parseTileInfo에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FParseTileInfoOwner = Pick<U3dModelU3FLayer, "_cache" | "_cacheModelInTile" | "_drawArg" | "_ext" | "_maxlevel" | "_minlevel" | "_useMinMaxModel" | "_zeroLevelHeight">;

/**
     * validationMeshInfo에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FValidationMeshInfoOwner = Pick<U3dModelU3FLayer, "_composedCache">;

/**
     * readLayerInfo에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FReadLayerInfoOwner = Pick<U3dModelU3FLayer, "_srcmaxlevel" | "_srcminlevel">;

/**
     * setGroupsDivisionRefine에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FSetGroupsDivisionRefineOwner = Pick<U3dModelU3FLayer, "_refineCache">;

/**
     * getEditedModelIndex에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FGetEditedModelIndexOwner = Pick<U3dModelU3FLayer, "editedEvent" | "editedList">;

/**
     * restoreModelMeshes에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FRestoreModelMeshesOwner = Omit<Omit<U3FFinishModelOwner, never> & Pick<U3dModelU3FLayer, "_animation" | "_classtype" | "_drawArg" | "_isShareMaterial" | "_modelIds" | "_name" | "_opacity" | "_renderOrder" | "_sharedMaterial" | "_tileModelMap" | "_transparent" | "_useBaseMaterial" | "_useBoxHelper" | "_useEditMode" | "createKeyFromTile" | "createModelMesh" | "getCache" | "setMaterial" | "validationMeshInfo">, never>;

/**
     * mergeModelMesh24에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FMergeModelMesh24Owner = Pick<U3dModelU3FLayer, "_classtype" | "_composedCache" | "_modelIds" | "_name" | "_opacity" | "_refineCache" | "_renderOrder" | "_tileModelMap" | "_transparent" | "_useBoxHelper" | "applyPickMaterial" | "createKeyFromTile" | "editFilter" | "getCache" | "getEditedEventById" | "isTileDisposed" | "setMaterial">;

/**
     * mergeModelMesh25에 필요한 레이어 상태와 호출 권한입니다.
     */
    type U3FMergeModelMesh25Owner = Pick<U3dModelU3FLayer, "_classtype" | "_composedCache" | "_modelIds" | "_name" | "_opacity" | "_refineCache" | "_renderOrder" | "_tileModelMap" | "_transparent" | "_useBoxHelper" | "applyPickMaterial" | "createKeyFromTile" | "dispatchEvent" | "editFilter" | "getCache" | "getEditedEventById" | "isTileDisposed" | "setMaterial">;

/**
     * 두 병합 경로가 공유하는 레이어 상태와 호출 권한입니다.
     */
    type U3FMergeModelOwner = Omit<Omit<U3FMergeModelMesh24Owner, never> & U3FMergeModelMesh25Owner, never>;

/**
     * 병합 시점에 조회할 공유 재질 보유자입니다.
     */
    type U3FModelRuntime = Pick<typeof U3dModelU3FLayer, "nonDrawMaterial">;

/**
     * 복원 구현에서 사용하는 공개 편집·이벤트·해제 연결입니다.
     */
    type U3FModelHooks = {
        /**
         * 복원 메시의 편집·등록 완료 처리
         */
        finishMesh: U3FFinishModelCallback;
        /**
         * 실패 경로의 텍스처 해제
         */
        deleteTexture: (texture: three.Texture | Array<three.Texture> | undefined) => void;
        /**
         * 로드 이벤트 전달
         */
        notifyLoadedModel: (owner: Pick<U3dModelU3FLayer, "dispatchEvent">, mesh: ModelMesh) => void;
    };

/**
     * 복원 입력에서 제공한 미리보기 이미지입니다.
     */
    type U3FPreviewInput = string | ArrayBuffer | Array<string | ArrayBuffer> | undefined;

/**
     * 복원된 메시의 삭제·편집·이벤트를 연결하는 레이어 권한입니다.
     */
    type U3FFinishModelOwner = Pick<U3dModelU3FLayer, "removeFilter" | "editFilter" | "removedList" | "editedList" | "editedEvent" | "_restoreSplitModels" | "dispatchEvent">;

/**
     * 한 타일의 이미지 갱신에서 공유하는 거리와 품질 기준입니다.
     */
    type U3FImageSelectionState = {
        /**
         * 메시 선택 과정에서 갱신되는 타일 거리
         */
        distance: number;
        /**
         * 이미지 상세 전환 거리
         */
        maxDistance: number;
        /**
         * 기본 이미지 레벨
         */
        defaultImageLevel: number;
    };

/**
     * 복원 메시의 편집 상태를 적용하고 나머지 생성의 중단 여부를 반환합니다.
     */
    type U3FFinishModelCallback = (owner: U3FFinishModelOwner, mesh: ModelMesh, obj: U3FParsedObj) => boolean | undefined;

export type { U3FFinishModelCallback, U3FFinishModelOwner, U3FGetEditedModelIndexOwner, U3FImageSelectionState, U3FLoadState, U3FMergeModelMesh24Owner, U3FMergeModelMesh25Owner, U3FMergeModelOwner, U3FModelHooks, U3FModelRequest, U3FModelRuntime, U3FParseTileInfoOwner, U3FParsedObj, U3FPreviewInput, U3FReadLayerInfoOwner, U3FRestoreModelMeshesOwner, U3FSetGroupsDivisionRefineOwner, U3FValidationMeshInfoOwner, U3dModelU3FLayer, U3dModelU3FLayerCO, U3dModelU3FLayerCO_Content, U3dModelU3FLayerComposedInfo };
