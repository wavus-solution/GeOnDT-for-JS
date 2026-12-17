// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { ULocalDirectory } from "./ULocalFileResources.js";

/**
 * 브라우저에서 선택한 파일 묶음을 분석하고 지도 레이어로 가져옵니다. <br>
 * 파일 선택 UI와 목록·팝업은 호출 화면이 소유합니다. 생성한 런타임의 dispose()는 진행 중인 요청과 로컬 파일 자원을 함께 해제합니다. <br>
 * SDK 기본 형식을 대상으로 하며 확장 형식은 해당 확장의 전용 로딩 기능을 사용합니다.
 *
 * @group Loader
 * @class UFileImporter
 */
declare class UFileImporter {
    /** @type {UFileImportAnalysis} */
    static Analysis: UFileImportAnalysis;
    /** @type {UFileImportDefinition} */
    static Definition: UFileImportDefinition;
    /** @type {UFileImportDirectory} */
    static Directory: UFileImportDirectory;
    /** @type {UFileImportDisplay} */
    static Display: UFileImportDisplay;
    /** @type {UFileImportPlacement} */
    static Placement: UFileImportPlacement;
    /** @type {Record<string,UFileImportSourceType>} */
    static sourceTypes: Record<string, UFileImportSourceType>;
    /**
     * 화면의 기본 레이어에 SDK의 형식별 생성 어댑터를 연결합니다. <br>
     * 기본 클래스는 union3D·app·name·info·options와 표시·해제 상태를 보관합니다. <br>
     * TMS 상세 조회에는 selectServer(), 서버 기반 3D Tiles에는 selectServer()와 정적 readServerData()가 필요합니다. <br>
     * 반환된 어댑터의 create()에 SDK 생성 콜백을 전달해 화면별 생성 방식을 연결할 수 있습니다. <br>
     * 기존 createSdkLayer(options)와 3D Tiles의 prepareSdkLayer(layer) 재정의도 지원합니다.
     * @param {Function} BaseLayer 예제 Layer와 같은 ready·show·showWhenReady·dispose 및 필요한 서버 조회 계약을 제공하는 기본 레이어
     * @param {{tmsUrl?:string,useProxy?:boolean}} [settings={}] TMS 서비스 주소와 프록시 기본값
     * @returns {UFileImportLayerAdapters} 같은 기본 레이어를 상속하는 생성 어댑터
     */
    static createLayerAdapters(BaseLayer: Function, settings?: {
        tmsUrl?: string;
        useProxy?: boolean;
    }): UFileImportLayerAdapters;
    /**
     * 파일 자원과 레이어의 생성·표시·해제를 소유하는 런타임 클래스를 만듭니다. <br>
     * 정의는 Definition.build()로 구성하고 생성한 런타임의 create() 완료 후 show()를 호출합니다.
     * @param {Function} BaseLayer ready·show·showWhenReady·dispose를 제공하는 기본 레이어
     * @param {UFileImportLayerAdapters} constructors createLayerAdapters()의 결과 또는 화면에서 확장한 생성 어댑터
     * @returns {UFileImportRuntimeConstructor} SDK·지도·이름·식별자·생성 정의를 받는 런타임 생성자
     */
    static createRuntime(BaseLayer: Function, constructors: UFileImportLayerAdapters): UFileImportRuntimeConstructor;
}

type UFileImportFile = {
        /**
         * 선택 폴더 기준 상대 경로
         */
        path: string;
        /**
         * 브라우저가 제공한 원본 파일
         */
        file: File;
    };

type UFileImportAnalysis = {
        /**
         * 파일 묶음의 생성 후보와 누락 자원 분석. allowMissingTextures는 누락 이미지만 안내 후 형상을 생성하는 명시적 선택입니다.
         */
        analyze: (files: Array<File | UFileImportFile>, settings?: {
            signal?: AbortSignal;
            directories?: Array<ULocalDirectory>;
            allowMissingTextures?: boolean;
            onProgress?: (progress: {
                completed: number;
                total: number;
                path?: string;
            }) => void;
        }) => Promise<{
            items: Array<UFileImportAnalysisItem>;
            warnings: Array<string>;
        }>;
        /**
         * 선택 폴더 안의 상대 경로 정규화
         */
        normalizePath: (value: string) => string;
        /**
         * MTL 텍스처 옵션과 파일명 구분
         */
        parseMaterialTexture: (value: string) => {
            prefix: string;
            reference: string;
        };
        /**
         * 타일 자료의 JSON 진입점 판정
         */
        jsonEntryKind: (name: string, data: object | null, hasDirectory: boolean, hasPbfTiles?: boolean) => string | undefined;
        /**
         * TMS XML 진입점 판정
         */
        isTileMap: (text: string) => boolean;
        /**
         * 독립 이미지 확장자 판정
         */
        isImageFile: (name: string) => boolean;
        /**
         * U3F 타일 자원 파일명 판정
         */
        isU3fTileFile: (name: string) => boolean;
    };

type UFileImportCollectedDirectories = {
        /**
         * 파일을 지연 조회할 폴더 권한
         */
        directories: Array<ULocalDirectory>;
    };

type UFileImportCollectedFiles = Array<UFileImportFile> & UFileImportCollectedDirectories;

type UFileImportDirectory = {
        /**
         * 폴더의 진입 파일과 지연 조회 권한 수집
         */
        read: (handle: FileSystemDirectoryHandle, settings?: {
            signal?: AbortSignal;
            path?: string;
        }) => Promise<UFileImportCollectedFiles>;
        /**
         * 드롭한 파일과 폴더를 원래 상대 경로로 수집
         */
        readDrop: (transfer: DataTransfer, settings?: {
            signal?: AbortSignal;
            beforeRead?: () => void | Promise<void>;
        }) => Promise<UFileImportCollectedFiles>;
    };

type UFileImportInput = {
        /**
         * 선택한 생성 유형
         */
        type?: string;
        /**
         * 지도 목록 표시 이름
         */
        label?: string;
        /**
         * 원본 좌표계 또는 LOCAL
         */
        sourceCRS?: string;
        /**
         * 모델 크기 배율
         */
        scale?: number | string;
        /**
         * 높이 보정값
         */
        height?: number | string;
        /**
         * 건물 높이 필드
         */
        fieldHeight?: string;
        /**
         * 건물 층수 필드
         */
        fieldFloor?: string;
        /**
         * 표시 품질 방식
         */
        displayMode?: string;
        /**
         * 가볍게 표시할 최소 레벨
         */
        lightMinLevel?: number | string;
        /**
         * 외곽선 사용 여부
         */
        drawLine?: boolean;
        /**
         * DXF 메시 테두리 사용 여부
         */
        useEdge?: boolean;
        /**
         * 배치 방식과 선택한 위치
         */
        placement?: string | {
            mode: string;
            position?: {
                x: number;
                y: number;
                z: number;
            };
        };
    };

type UFileImportRuleItem = {
        /**
         * 분석 항목의 기본 이름
         */
        label?: string;
        /**
         * 기본 생성 유형
         */
        selectedType?: string;
        /**
         * 생성 가능한 유형
         */
        candidates?: Array<{
            type: string;
        }>;
        /**
         * 원본 좌표계
         */
        sourceCRS?: string;
        /**
         * 원본 좌표계 입력 필요 여부
         */
        needsCRS?: boolean;
        /**
         * 원본 위치 정보 유무
         */
        hasLocation?: boolean;
        /**
         * 분석한 기본 입력값
         */
        options?: {
            sourceCRS?: string;
        };
    };

type UFileImportInputRules = {
        /**
         * 결정한 생성 유형
         */
        type: string | undefined;
        /**
         * 정규화한 원본 좌표계
         */
        sourceCRS: string;
        /**
         * 원본 좌표계 선택 필요 여부
         */
        requiresSourceCRS: boolean;
        /**
         * 필수 원본 좌표계 미입력 여부
         */
        missingSourceCRS: boolean;
        /**
         * 배치 위치 선택 필요 여부
         */
        needsPlacement: boolean;
        /**
         * 크기 배율 입력 지원 여부
         */
        supportsScale: boolean;
        /**
         * 높이 보정 입력 지원 여부
         */
        supportsHeightOffset: boolean;
        /**
         * 건물 필드 입력 지원 여부
         */
        supportsBuildingFields: boolean;
        /**
         * 정규화한 높이 보정값
         */
        height: number;
        /**
         * 정규화한 건물 높이 필드
         */
        fieldHeight: string | undefined;
        /**
         * 정규화한 층수 필드
         */
        fieldFloor: string | undefined;
        /**
         * 정규화한 표시 이름
         */
        label: string | undefined;
    };

type UFileImportDefinition = {
        /**
         * 분석 항목과 입력값으로 실제 생성 정의 구성
         */
        build: (item: object, input: UFileImportInput | undefined, context: {
            app: object;
            files: Array<object>;
            directories?: Array<object>;
        }) => object;
        /**
         * 폼 표시와 생성에 공통으로 사용할 입력 조건과 정규화 결과
         */
        inputRules: (item: UFileImportRuleItem, input?: UFileImportInput) => UFileImportInputRules;
    };

type UFileImportDisplayState = {
        /**
         * 표시 품질 방식
         */
        mode: string;
        /**
         * 실제 표시 시작 레벨
         */
        minLevel?: number;
        /**
         * 원본 표시 시작 레벨
         */
        originalMinLevel?: number;
        /**
         * 사용자가 지정한 표시 시작 레벨
         */
        lightMinLevel?: number;
        /**
         * 생성할 도형 수 제한
         */
        featureLimit?: number;
        /**
         * 타일 상세도 기준
         */
        maximumScreenSpaceError?: number;
        /**
         * 생성기에 전달할 표시 옵션
         */
        options: object;
    };

type UFileImportDisplay = {
        /**
         * 표시 품질 전환 지원 여부
         */
        supports: (type: string) => boolean;
        /**
         * 원본 옵션을 유지하는 표시 품질 설정
         */
        settings: (type: string, originalOptions: object, mode?: string, lightMinLevel?: number | string) => UFileImportDisplayState;
        /**
         * 실제 적용되는 표시 조건 안내
         */
        describe: (type: string, state: Omit<UFileImportDisplayState, "options">) => string;
    };

type UFileImportPlacement = {
        /**
         * 지도에서 파일을 배치할 위치 계산
         */
        position: (app: object, mode: string) => {
            mode: string;
            position: {
                x: number;
                y: number;
                z: number;
            };
        };
        /**
         * 준비한 레이어의 유효한 월드 경계 조회
         */
        getLayerBounds: (wrapper: object) => UFileImportBounds | undefined;
        /**
         * 범위 이동을 막는 경계 오류 조회
         */
        getBoundsIssue: (bounds: object | undefined) => "invalid" | "height" | "width" | undefined;
        /**
         * 현재 관심 지역에 맞는 PBF 카메라 위치 계산
         */
        planPbfCamera: (app: object, wrappers: Array<object>) => {
            target: {
                x: number;
                y: number;
                z: number;
            };
            distance: number;
            minLevel: number;
        } | undefined;
        /**
         * 표시 중인 레이어의 범위로 카메라 이동
         */
        fit: (app: object, wrappers: Array<object>, signal?: AbortSignal, isCurrent?: (wrapper: object) => boolean) => Promise<boolean>;
    };

type UFileImportSourceType = {
        /**
         * 생성 유형의 기본 표시 이름
         */
        label: string;
        /**
         * SDK 생성자 네임스페이스 분류
         */
        group: string;
        /**
         * 생성자가 별도로 속한 네임스페이스
         */
        namespace?: string;
        /**
         * SDK 생성자 이름
         */
        className?: string;
        /**
         * 지도에서 호출할 생성 메서드 이름
         */
        method?: string;
        /**
         * 생성 옵션의 주소 키
         */
        urlKey?: string;
        /**
         * 별도 파서에 전달할 입력 형식
         */
        input?: string;
        /**
         * 해석한 자료의 형식
         */
        data?: string;
        /**
         * 기본 표시 시작 레벨
         */
        minLevel?: number;
    };

type UFileImportCandidate = {
        /**
         * SDK 생성 유형
         */
        type: string;
        /**
         * 생성 유형의 표시 이름
         */
        label: string;
        /**
         * 생성 후보로 제안한 근거
         */
        reason: string;
    };

type UFileImportAnalysisOptions = {
        /**
         * 원본 좌표계
         */
        sourceCRS?: string;
        /**
         * 표시 시작 레벨
         */
        minLevel?: number;
        /**
         * 파일에 포함된 최대 타일 레벨
         */
        realMaxLevel?: number;
        /**
         * 원본 경위도 범위
         */
        geoExtent?: Array<number>;
        /**
         * PBF 메타정보 사용 여부
         */
        needJson?: boolean;
        /**
         * 영상 타일 확장자
         */
        ext?: string;
        /**
         * 영상 타일 Y축 반전 여부
         */
        reverseY?: boolean;
        /**
         * 원본 모델 파일 목록
         */
        listModel?: Array<object>;
        /**
         * 원본 메타정보
         */
        metaData?: object;
        /**
         * 원본 배치 위치
         */
        location?: {
            x: number;
            y: number;
            z: number;
        };
        /**
         * U3F 모델 압축 여부
         */
        compressmodel?: boolean;
        /**
         * U3F 패키지 사용 플래그
         */
        makeU3FPackage?: 0 | 1;
        /**
         * U3F 메타정보 사용 여부
         */
        useJson?: boolean;
        /**
         * U3F 최소 레벨
         */
        minlevel?: number;
        /**
         * U3F 최대 레벨
         */
        maxlevel?: number;
    };

type UFileImportAnalysisItem = {
        /**
         * 선택 항목을 구분하는 원본 상대 경로
         */
        key: string;
        /**
         * 분석한 파일의 선택 폴더 기준 상대 경로
         */
        path: string;
        /**
         * 기본 표시 이름
         */
        label: string;
        /**
         * 분석한 파일 형식
         */
        kind: string;
        /**
         * 선택 가능한 생성 유형
         */
        candidates: Array<UFileImportCandidate>;
        /**
         * 하위 자원을 연결할 실제 진입 파일
         */
        entryPath?: string;
        /**
         * 권장 생성 유형
         */
        selectedType?: string;
        /**
         * 분석한 원본 생성 옵션
         */
        options: UFileImportAnalysisOptions;
        /**
         * 진입 파일과 연결한 보조 파일
         */
        files: {
            entry: File;
            related: Array<File>;
            dbf?: File;
            prj?: File;
            shx?: File;
            cpg?: File;
        };
        /**
         * 분석한 원본 좌표계
         */
        sourceCRS?: string;
        /**
         * 원본 좌표계 입력 필요 여부
         */
        needsCRS?: boolean;
        /**
         * 원본 위치 정보 유무
         */
        hasLocation?: boolean;
        /**
         * 생성을 막는 파일 오류
         */
        error?: string;
        /**
         * 생성을 허용하는 파일 안내
         */
        warnings?: Array<string>;
        /**
         * 명시적으로 생성을 허용한 누락 텍스처의 원본 경로와 3DS 재질 청크 위치
         */
        missingTextures?: Array<{
            sourcePath: string;
            path: string;
            chunkOffset?: number;
        }>;
        /**
         * 이미 읽은 메타정보
         */
        data?: object | string;
    };

type UFileImportBounds = {
        /**
         * 월드 좌표의 최소 지점
         */
        min: {
            x: number;
            y: number;
            z: number;
        };
        /**
         * 월드 좌표의 최대 지점
         */
        max: {
            x: number;
            y: number;
            z: number;
        };
    };

type UFileImportLayer = {
        /**
         * 생성한 실제 SDK 레이어
         */
        layer: object | null;
        /**
         * 마지막 표시 요청 상태
         */
        isShow: boolean;
        /**
         * 생성 옵션
         */
        options: object;
        /**
         * 파일 묶음과 생성·배치 정의
         */
        definition?: object;
        /**
         * 실제 레이어를 생성하고 준비가 끝날 때 완료
         */
        create: () => Promise<object>;
        /**
         * 마지막 표시 요청 적용
         */
        show: (visible: boolean) => Promise<void>;
        /**
         * 진행 요청·레이어·로컬 자원 해제
         */
        dispose: () => void;
        /**
         * 실제 SDK 레이어 조회
         */
        getLayer: () => object | null;
        /**
         * 지도 등록 식별자 조회
         */
        getName: () => string;
        /**
         * 생성 어댑터에서 재정의할 SDK 생성 호출. 준비 대기와 실패 정리는 create가 담당
         */
        createSdkLayer?: (options: object) => object | null;
        /**
         * 타일셋 어댑터에서 재정의할 지도 등록과 준비 대기. 실패 정리는 create가 담당
         */
        prepareSdkLayer?: (layer: object) => Promise<void>;
        /**
         * 유효한 레이어 경계 조회
         */
        getLayerBounds?: () => UFileImportBounds | undefined;
        /**
         * 생성한 자료의 월드 경계 조회
         */
        getBoundingBox?: () => UFileImportBounds | undefined;
        /**
         * 원본 파일을 재사용하는 표시 품질 변경
         */
        setDisplayMode?: (mode: string, lightMinLevel?: number) => Promise<object>;
    };

type UFileImportRuntimeConstructor = new (sdk: object, app: object, label: string, id: string, definition: object) => UFileImportLayer;

type UFileImportLayerInfo = {
        /**
         * 생성할 레이어 옵션
         */
        options: object;
    };

type UFileImportLayerFactory = (options: object) => object | null;

type UFileImportAdapterBase = Omit<UFileImportLayer, "create" | "show" | "createSdkLayer" | "prepareSdkLayer"> & {
        show(visible: boolean): Promise<void>;
        createSdkLayer?(options: object): object | null;
        prepareSdkLayer?(layer: object): Promise<void>;
    };

type UFileImportAdapterLayer = UFileImportAdapterBase & {
        create(createLayer?: UFileImportLayerFactory): Promise<object>;
    };

type UFileImportTilesAdapterLayer = UFileImportAdapterBase & {
        create(createLayer?: UFileImportLayerFactory, prepareLayer?: (layer: object) => Promise<void>): Promise<object>;
    };

type UFileImportTMSAdapterLayer = UFileImportAdapterBase & {
        create(options?: object, createLayer?: UFileImportLayerFactory): Promise<object>;
    };

type UFileImportLayerConstructor = new (sdk: object, app: object, label: string, id: string, appendDom: undefined, info: UFileImportLayerInfo) => UFileImportAdapterLayer;

type UFileImportTilesConstructor = new (sdk: object, app: object, label: string, id: string, appendDom: undefined, info: UFileImportLayerInfo) => UFileImportTilesAdapterLayer;

type UFileImportTMSStatics = {
        /**
         * TMS XML 메타정보 해석
         */
        parseTileMapResource: (xml: string, maxLevel?: number) => object;
    };

type UFileImportTMSConstructor = (new (sdk: object, app: object, appendDom: undefined, label: string, id: string, info: UFileImportLayerInfo) => UFileImportTMSAdapterLayer) & UFileImportTMSStatics;

type UFileImportLayerAdapters = {
        /**
         * 일반 SDK 자료의 생성 어댑터
         */
        LayerSource: UFileImportRuntimeConstructor;
        /**
         * TMS 이미지 생성 어댑터
         */
        TMSImageLayer: UFileImportTMSConstructor;
        /**
         * 고도 생성 어댑터
         */
        HeightLayer: UFileImportLayerConstructor;
        /**
         * U3F 타일 모델 생성 어댑터
         */
        U3fModelLayer: UFileImportLayerConstructor;
        /**
         * 3D Tiles 생성 어댑터
         */
        TDTilesModelLayer: UFileImportTilesConstructor;
    };

export type { UFileImportAdapterBase, UFileImportAdapterLayer, UFileImportAnalysis, UFileImportAnalysisItem, UFileImportAnalysisOptions, UFileImportBounds, UFileImportCandidate, UFileImportCollectedDirectories, UFileImportCollectedFiles, UFileImportDefinition, UFileImportDirectory, UFileImportDisplay, UFileImportDisplayState, UFileImportFile, UFileImportInput, UFileImportInputRules, UFileImportLayer, UFileImportLayerAdapters, UFileImportLayerConstructor, UFileImportLayerFactory, UFileImportLayerInfo, UFileImportPlacement, UFileImportRuleItem, UFileImportRuntimeConstructor, UFileImportSourceType, UFileImportTMSAdapterLayer, UFileImportTMSConstructor, UFileImportTMSStatics, UFileImportTilesAdapterLayer, UFileImportTilesConstructor, UFileImporter };
