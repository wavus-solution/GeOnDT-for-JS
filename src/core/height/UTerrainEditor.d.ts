// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { RBush } from "../../lib/rbush/rbush.js";

/**
 * 지표면 편집 기록과 이력을 관리하고, 원본 고도가 연결되면 편집 높이를 계산합니다.
 * 높이 계산과 캐시는 편집기가 관리하며 결과의 타일 반영은 앱의 변경 협력자가 수행합니다.
 *
 * @group terrain
 */
declare class UTerrainEditor {
    /**
     * @type {Array<string>}
     *
     * @ignore
     */
    static OPT_KEYS: Array<string>;
    /**
     * 편집 정본을 소유하는 편집기를 생성합니다.
     * historyByteLimit는 이력 JSON의 UTF-16 크기 추정 한도입니다.
     *
     * @param {UTerrainEditorCO} [opt={}] 생성 옵션
     */
    constructor(opt?: UTerrainEditorCO);
    /** @type {boolean} */ _disposed: boolean;
    /**
     * 마지막으로 확정한 변경 번호를 반환합니다.
     *
     * @returns {number} 확정 revision
     */
    getRevision(): number;
    /**
     * 편집기의 종료 여부를 반환합니다.
     *
     * @returns {boolean} 종료 여부
     */
    isDisposed(): boolean;
    /**
     * 확정된 편집 정의를 독립 복사하여 반환합니다.
     *
     * @param {string} editId 편집 식별자
     * @returns {UTerrainEditRecord | null} 편집 정의 또는 null
     */
    get(editId: string): UTerrainEditRecord | null;
    /**
     * 확정된 편집을 적용 순서대로 독립 복사하여 반환합니다.
     *
     * @param {string} [ownerId] 선택할 소유자 또는 분석 이름
     * @returns {Array<UTerrainEditRecord>} 독립 편집 목록
     */
    list(ownerId?: string): Array<UTerrainEditRecord>;
    /**
     * 현재 확정 결과와 최신 미리보기를 담은 독립 자료를 반환합니다.
     *
     * @returns {UTerrainSnapshot} 반영할 전체 편집 정의
     */
    getSnapshot(): UTerrainSnapshot;
    /**
     * 현재 확정·미리보기의 참조를 공유하는 엔진용 읽기 전용 자료입니다.
     *
     * @returns {UTerrainSnapshot} 현재 편집 자료
     * @ignore
     */
    _getSnapshot(): UTerrainSnapshot;
    /**
     * 엔진 내부에서 공유한 영역의 안전한 사각형 추가 시작 위치를 확인합니다.
     *
     * @param {UTerrainRegion | null} previousRegion 이전 편집 영역
     * @param {UTerrainRegion | null} nextRegion 다음 편집 영역
     * @returns {number | null} 이전 영역의 사각형 개수 또는 재사용할 수 없으면 null
     * @ignore
     */
    _getRectangleAppendStart(previousRegion: UTerrainRegion | null, nextRegion: UTerrainRegion | null): number | null;
    /**
     * 같은 획의 브러시 텍스처에서 다시 확인할 첫 표본을 구합니다.
     *
     * @param {UTerrainOperation} previousOperation 이전 미리보기 연산
     * @param {UTerrainOperation} nextOperation 다음 미리보기 연산
     * @returns {number | null} 새 원을 확인할 시작 인덱스 또는 추가 관계를 확인할 수 없으면 null
     * @ignore
     */
    _getBrushAppendStart(previousOperation: UTerrainOperation, nextOperation: UTerrainOperation): number | null;
    /**
     * 타일 표시 영역에 사용할 사각형을 좁힙니다.
     *
     * @param {UTerrainRectanglesRegion} region 사각형 영역
     * @param {UTerrainBounds} bounds 타일 월드 범위
     * @returns {ReadonlyArray<UTerrainBounds>} 읽기 전용 사각형 후보
     * @ignore
     */
    _getRectangleCandidates(region: UTerrainRectanglesRegion, bounds: UTerrainBounds): ReadonlyArray<UTerrainBounds>;
    /**
     * 비동기 표시·조회 결과가 현재 편집 입력에 속하는지 복사 없이 확인합니다.
     *
     * @param {UTerrainSnapshot} snapshot 결과를 준비한 편집 상태
     * @returns {boolean} 현재 확정·미리보기 토큰과의 일치 여부
     *
     * @ignore
     */
    _isSnapshotCurrent(snapshot: UTerrainSnapshot): boolean;
    /**
     * 영역과 보간에 필요한 한 셀의 여유 표본을 비동기로 준비합니다.
     * 편집 자료는 준비와 조회가 끝날 때까지 같은 값으로 유지해야 합니다.
     *
     * @param {UTerrainSnapshot} snapshot 순서 있는 편집 자료
     * @param {UTerrainBounds} bounds EPSG:3857 준비 영역
     * @returns {Promise<void>} 지정 영역의 높이 준비 완료
     */
    prepareRegion(snapshot: UTerrainSnapshot, bounds: UTerrainBounds): Promise<void>;
    /**
     * 준비된 표면에서 해당 XY의 실제 미터 높이를 동기로 조회합니다.
     * 아직 준비되지 않은 조회에는 pending 상태를 반환합니다.
     *
     * @param {number} x EPSG:3857 X
     * @param {number} y EPSG:3857 Y
     * @param {UTerrainSnapshot} snapshot 준비와 조회에 사용하는 편집 자료
     * @returns {UHeightSurfaceSample} 높이와 준비 상태
     */
    sampleHeight(x: number, y: number, snapshot: UTerrainSnapshot): UHeightSurfaceSample;
    /**
     * 여러 위치의 높이와 편집 선택 표시를 입력 순서대로 반환합니다.
     *
     * @param {ReadonlyArray<UTerrainPoint>} points EPSG:3857 조회 위치
     * @param {UTerrainSnapshot} snapshot 준비와 조회에 사용하는 편집 자료
     * @param {boolean} [cachePoints=true] 최종점 결과의 조회·보관 여부
     * @returns {UHeightSurfaceSamples} 높이·유효성·선택 표시의 독립 배열
     */
    samplePoints(points: ReadonlyArray<UTerrainPoint>, snapshot: UTerrainSnapshot, cachePoints?: boolean): UHeightSurfaceSamples;
    /**
     * 준비된 화면 정점 묶음의 높이를 점별 최종 결과 캐시 없이 조회합니다.
     * 마지막 순서에 추가한 높이기·낮추기 미리보기에서는 같은 위치의 확정 높이를 재사용합니다.
     *
     * @param {ReadonlyArray<UTerrainPoint>} points EPSG:3857 화면 정점 목록
     * @param {UTerrainSnapshot} snapshot 준비와 조회에 사용하는 편집 자료
     * @param {boolean} [displayOnly=false] 현재 화면 미리보기에서 단계별 결과 버전 생략과 높이 재사용 허용 여부
     * @returns {UHeightSurfaceSamples} 입력 순서의 높이·유효성·선택 표시
     * @ignore
     */
    _sampleTilePoints(points: ReadonlyArray<UTerrainPoint>, snapshot: UTerrainSnapshot, displayOnly?: boolean): UHeightSurfaceSamples;
    /**
     * 타일과 겹치는 편집 후보를 적용 순서대로 반환합니다.
     * 입력 편집 자료에서 가져온 레코드 참조는 읽기 전용으로 사용합니다.
     *
     * @param {UTerrainSnapshot} snapshot 검색할 편집 자료
     * @param {UTerrainBounds} bounds 검색할 월드 영역
     * @returns {Array<UTerrainEditRecord>} 중복 없는 후보 목록
     * @ignore
     */
    _searchEditRecords(snapshot: UTerrainSnapshot, bounds: UTerrainBounds): Array<UTerrainEditRecord>;
    /**
     * 조회 영역과 겹치는 편집 단계와 적용 순서의 레코드를 반환합니다.
     * 부모 후보는 같은 스냅샷에서 조회 영역을 모두 포함하는 범위로 구한 자료입니다.
     * 부모의 빈 목록도 유효하며 반환 자료는 읽기 전용으로 사용합니다.
     *
     * @param {UTerrainSnapshot} snapshot 검색할 편집 자료
     * @param {UTerrainBounds} bounds 검색할 월드 영역
     * @param {ReadonlyArray<UTerrainEditCandidate>} [parentEntries] 재사용할 부모의 단계별 쓰기 후보
     * @returns {UTerrainEditCandidates} 검색 범위와 그 범위에 걸치는 후보
     * @ignore
     */
    _searchEditCandidates(snapshot: UTerrainSnapshot, bounds: UTerrainBounds, parentEntries?: ReadonlyArray<UTerrainEditCandidate>): UTerrainEditCandidates;
    /**
     * 편집이 바뀐 범위와 그 높이를 읽는 후속 평활화 결과를 무효화합니다.
     *
     * @param {UTerrainChange | null} [change=null] 지역 변경 내용
     * @param {UTerrainSnapshot} [snapshot] 후속 평활화의 영향을 판정할 최신 편집 자료
     * @param {UTerrainSnapshot} [previousSnapshot] 계산 단계의 차이를 비교할 이전 편집 자료
     * @returns {UHeightSurfaceDirtyBounds | null} 영향 영역과 점별 미리보기 토큰. 이전 자료를 비교할 때 null은 변경 없음
     * @ignore
     */
    _invalidateHeightResults(change?: UTerrainChange | null, snapshot?: UTerrainSnapshot, previousSnapshot?: UTerrainSnapshot): UHeightSurfaceDirtyBounds | null;
    /**
     * 바뀐 원본 고도와 그 고도를 사용한 편집 결과를 무효화합니다.
     *
     * @param {UTerrainBounds | null} [bounds=null] 원본 변경 영역, null이면 전체
     * @ignore
     */
    _invalidateHeightSources(bounds?: UTerrainBounds | null): void;
    /**
     * 지정한 미리보기의 높이 결과와 진행 중인 준비를 해제합니다.
     *
     * @param {string} [previewId] 해제할 미리보기 ID, 생략하면 모든 미리보기
     */
    releasePreview(previewId?: string): void;
    /**
     * 정본을 바꾸지 않고 변경 입력을 검증하여 준비합니다.
     * 준비 객체는 발급한 편집기에서 현재 revision에 한 번만 확정할 수 있습니다.
     * 잘못된 타입은 TypeError, 수치·도형 범위 오류는 RangeError로 전달합니다.
     * 같은 소유자의 사용자 ID 또는 편집 식별자가 중복되면 오류로 거절합니다.
     *
     * @param {UTerrainChangeRequest} request 변경 요청
     * @returns {UTerrainPreparedChange} 준비 객체
     */
    prepareChange(request: UTerrainChangeRequest): UTerrainPreparedChange;
    /**
     * 준비한 변경을 확정하고 후속 반영 Promise를 반환합니다.
     * 후속 반영 실패는 applied로 전달하며 확정된 정의를 자동으로 되돌리지 않습니다.
     *
     * @param {UTerrainPreparedChange} prepared 현재 편집기에서 준비한 변경
     * @returns {UTerrainCommitReceipt} 확정 결과와 후속 반영 완료
     */
    commitChange(prepared: UTerrainPreparedChange): UTerrainCommitReceipt;
    /**
     * 하나의 편집 세션을 시작합니다.
     * 브러시는 첫 입력 표본을 포함한 정의로 시작하십시오.
     *
     * @param {UTerrainChangeRequest} request 초기 편집 요청
     * @returns {string} 세션 식별자
     */
    beginSession(request: UTerrainChangeRequest): string;
    /**
     * 신규 사각형 높이 편집의 미리보기를 엔진 타일에 즉시 전달합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @param {Array<UTerrainBounds>} rectangles 새 사각형. 첫 호출에는 빈 배열로 시작 도장을 표시할 수 있습니다.
     * @returns {Promise<void>} 수신자의 후속 반영 완료
     * @ignore
     */
    _previewRectangleSession(sessionId: string, rectangles: Array<UTerrainBounds>): Promise<void>;
    /**
     * 브러시가 표본을 모은 프레임에서 미리보기 반영을 시작합니다.
     * 호출자가 반영 대기를 보관한 뒤 알림을 받을 수 있도록 마이크로태스크에서 시작합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @param {Array<UTerrainBrushSample>} appendSamples 이번 프레임에 모은 브러시 표본
     * @returns {Promise<void>} 해당 표본을 포함한 미리보기 반영 완료
     * @ignore
     */
    _previewBrushSession(sessionId: string, appendSamples: Array<UTerrainBrushSample>): Promise<void>;
    /**
     * 세션 입력을 바꾸고 최신 입력의 미리보기 반영을 기다립니다.
     * appendRectangles는 rectangles 영역의 setHeight 세션에 단독으로 사용합니다.
     * 빈 사각형 배열은 준비된 영역을 미리보기에 반영합니다.
     * appendSamples는 프레임 사이 입력의 적용 시간을 보존합니다.
     * 시간형 raise·lower에는 시작 표본과 같은 방식으로 duration(초)을 포함한 표본을 추가하십시오.
     * 연속된 시간 표본의 XY와 압력이 정확히 같으면 적용 시간을 합산해 보관합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @param {UTerrainSessionUpdate} update 부분 정의, 추가 표본 또는 추가 사각형
     * @returns {Promise<void>} 해당 요청을 포함한 미리보기 반영 완료
     */
    updateSession(sessionId: string, update: UTerrainSessionUpdate): Promise<void>;
    /**
     * 최신 세션 입력을 변경 한 건으로 확정합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @returns {UTerrainCommitReceipt} 확정 결과와 후속 반영 완료
     */
    commitSession(sessionId: string): UTerrainCommitReceipt;
    /**
     * 세션을 취소하고 확정 결과의 재표시를 기다립니다.
     * 확정된 편집과 변경 이력은 바꾸지 않습니다.
     *
     * @param {string} sessionId 세션 식별자
     * @returns {Promise<void>} 확정 결과의 재표시 완료
     */
    cancelSession(sessionId: string): Promise<void>;
    /**
     * 실행 취소할 변경의 존재 여부를 반환합니다.
     *
     * @returns {boolean} 실행 취소 가능 여부
     */
    canUndo(): boolean;
    /**
     * 다시 실행할 변경의 존재 여부를 반환합니다.
     *
     * @returns {boolean} 다시 실행 가능 여부
     */
    canRedo(): boolean;
    /**
     * 보관 중인 변경 이력의 개수와 크기 추정치를 반환합니다.
     *
     * @returns {UTerrainHistoryState} 이력 상태
     */
    getHistoryState(): UTerrainHistoryState;
    /**
     * 마지막 변경의 이전 정의를 새 revision으로 복원합니다.
     *
     * @returns {UTerrainCommitReceipt | null} 복원 결과 또는 이력이 없으면 null
     */
    undo(): UTerrainCommitReceipt | null;
    /**
     * 실행 취소한 변경의 이후 정의를 새 revision으로 복원합니다.
     *
     * @returns {UTerrainCommitReceipt | null} 복원 결과 또는 이력이 없으면 null
     */
    redo(): UTerrainCommitReceipt | null;
    /**
     * 확정 편집을 형식 버전이 있는 독립 저장 자료로 반환합니다.
     *
     * @returns {UTerrainExportState} 저장 자료
     */
    exportState(): UTerrainExportState;
    /**
     * 같은 재생 설정의 저장 자료를 검증한 뒤 전체 편집을 교체합니다.
     * 잘못된 형식이나 중복 식별자는 현재 정본을 바꾸지 않습니다.
     *
     * @param {UTerrainExportState} state 저장 자료
     * @returns {UTerrainCommitReceipt} 전체 교체 결과
     */
    importState(state: UTerrainExportState): UTerrainCommitReceipt;
    /**
     * 변경 리스너를 등록하고 멱등적인 해제 함수를 반환합니다.
     * 한 리스너의 오류는 다른 리스너 호출을 막지 않으며 applied에 전달됩니다.
     *
     * @param {UTerrainChangeListener} listener 변경 수신 함수
     * @param {UTerrainChangeListenerOptions} [options={}] 수신할 변경 옵션
     * @returns {function():void} 등록 해제 함수
     */
    addChangeListener(listener: UTerrainChangeListener, options?: UTerrainChangeListenerOptions): () => void;
    /**
     * 변경과 편집 자료를 읽기 전용으로 공유하는 엔진 리스너를 등록합니다.
     *
     * @param {UTerrainSnapshotListener} listener 엔진의 변경 수신 함수
     * @returns {() => void} 멱등적인 등록 해제 함수
     * @ignore
     */
    _addSnapshotListener(listener: UTerrainSnapshotListener): () => void;
    /**
     * 편집기 종료 시 외부 표시 자원을 해제할 동기 콜백을 등록합니다.
     *
     * @param {() => void} listener 종료 수신 함수
     * @returns {() => void} 멱등적인 등록 해제 함수
     *
     * @ignore
     */
    _addDisposeListener(listener: () => void): () => void;
    /**
     * 편집기를 종료하고 소유 예약·이력·높이 캐시·대기 Promise를 정리합니다.
     * 반복 호출은 무동작입니다.
     */
    dispose(): void;
    #private;
}

/**
     * 월드 EPSG:3857 좌표계의 평면 위치입니다.
     */
    type UTerrainPoint = {
        /**
         * 월드 X
         */
        x: number;
        /**
         * 월드 Y
         */
        y: number;
    };

/**
     * 브러시 입력 위치와 압력, 선택적인 적용 시간입니다.
     * raise·lower의 시간 입력은 한 획의 모든 표본에 duration을 제공하십시오.
     * 연속된 시간 표본의 XY와 압력이 정확히 같으면 적용 시간을 합산해 보관합니다.
     * duration이 0인 시작 표본은 높이를 바꾸지 않습니다.
     */
    type UTerrainBrushSample = {
        /**
         * 월드 X
         */
        x: number;
        /**
         * 월드 Y
         */
        y: number;
        /**
         * 0 이상 1 이하의 압력
         */
        pressure?: number;
        /**
         * raise·lower에 적용할 유한한 0 이상 시간(초), 생략하면 거리 기반 입력
         */
        duration?: number;
    };

/**
     * 월드 EPSG:3857 좌표계의 평면 영향 범위입니다.
     */
    type UTerrainBounds = {
        /**
         * 최소 X
         */
        minX: number;
        /**
         * 최소 Y
         */
        minY: number;
        /**
         * 최대 X
         */
        maxX: number;
        /**
         * 최대 Y
         */
        maxY: number;
    };

/**
     * 외곽과 선택적 구멍으로 구성한 편집 영역입니다.
     * 각 링은 자기 교차가 없어야 하며 구멍의 경계는 외곽·다른 구멍과 접하거나 교차할 수 없습니다.
     */
    type UTerrainPolygonRegion = {
        /**
         * 영역 종류
         */
        kind: "polygon";
        /**
         * 첫 항목은 외곽, 이후 항목은 구멍인 링 목록
         */
        rings: Array<Array<UTerrainPoint>>;
    };

/**
     * 중심과 지상 반지름으로 구성한 편집 영역입니다.
     */
    type UTerrainCircleRegion = {
        /**
         * 영역 종류
         */
        kind: "circle";
        /**
         * 중심 월드 위치
         */
        center: UTerrainPoint;
        /**
         * 양수 지상 반지름(m)
         */
        radius: number;
    };

/**
     * 축에 평행한 사각형들을 하나의 고도 지정 영역으로 사용합니다.
     * 선택 범위는 사각형 내부와 경계를 합친 영역입니다.
     */
    type UTerrainRectanglesRegion = {
        /**
         * 영역 종류, setHeight 연산과 함께 사용
         */
        kind: "rectangles";
        /**
         * 양의 너비와 높이를 가진 유한한 월드 범위의 비어 있지 않은 목록
         */
        rectangles: Array<UTerrainBounds>;
    };

type UTerrainRegion = UTerrainPolygonRegion | UTerrainCircleRegion | UTerrainRectanglesRegion;

/**
     * 목표 해발 고도로 덮어쓰는 연산입니다.
     */
    type UTerrainSetHeightOperation = {
        /**
         * 연산 종류
         */
        kind: "setHeight";
        /**
         * 목표 고도(m)
         */
        height: number;
    };

/**
     * 이전 연산 결과의 높이를 이동하는 연산입니다.
     */
    type UTerrainOffsetHeightOperation = {
        /**
         * 연산 종류
         */
        kind: "offsetHeight";
        /**
         * 높이 변화(m)
         */
        delta: number;
    };

/**
     * 기준 위치의 목표 높이와 평면 경사를 지정하는 연산입니다.
     */
    type UTerrainSlopeOperation = {
        /**
         * 연산 종류
         */
        kind: "slope";
        /**
         * 기준 위치 목표 고도(m)
         */
        height: number;
        /**
         * 기준 월드 위치
         */
        anchor: UTerrainPoint;
        /**
         * 지상 X 거리당 높이 변화 비율
         */
        slopeX?: number;
        /**
         * 지상 Y 거리당 높이 변화 비율
         */
        slopeY?: number;
    };

/**
     * 순서대로 누적하는 브러시 한 획입니다.
     * duration이 있는 raise·lower는 strength를 초당 높이 변화량으로 사용합니다.
     * 시간 입력은 거리 재표본화 없이 각 위치의 적용 시간을 누적하며 부드러운 곡선으로 가장자리를 감쇠합니다.
     * 연속된 시간 표본의 XY와 압력이 정확히 같으면 같은 효과의 단일 표본으로 보관합니다.
     */
    type UTerrainBrushOperation = {
        /**
         * 연산 종류
         */
        kind: "brush";
        /**
         * 브러시 방식
         */
        mode: "raise" | "lower" | "flatten" | "smooth";
        /**
         * 양수 지상 반지름(m)
         */
        radius: number;
        /**
         * 0 이상 강도, 시간형 raise·lower는 높이 변화 속도(m/s), 거리형 raise·lower는 표본당 높이 변화(m)
         */
        strength?: number;
        /**
         * 0 이상 1 이하의 가장자리 부드러움
         */
        softness?: number;
        /**
         * 거리 입력의 양수 표본 간격(m), 생략하면 반지름의 1/4, 시간 입력에는 미적용
         */
        spacing?: number;
        /**
         * 양수 안전 정수 반복 횟수
         */
        iterations?: number;
        /**
         * flatten의 목표 고도(m)
         */
        height?: number;
        /**
         * 첫 표본을 포함한 순서 있는 입력
         */
        samples: Array<UTerrainBrushSample>;
    };

/**
     * 기존 경사 메시의 높이 조회를 재현하는 직렬화 연산입니다.
     */
    type UTerrainLegacySlopeOperation = {
        /**
         * 연산 종류
         */
        kind: "legacySlope";
        /**
         * 평탄 영역 목표 고도(m)
         */
        height: number;
        /**
         * 평탄 영역의 월드 링
         */
        flatRings: Array<Array<UTerrainPoint>>;
        /**
         * 월드 XYZ를 삼각형마다 9개씩 나열한 값
         */
        triangles: Array<number>;
        /**
         * 아래 방향 교차 조회의 시작 월드 Z
         */
        originZ: number;
    };

type UTerrainOperation = UTerrainSetHeightOperation | UTerrainOffsetHeightOperation | UTerrainSlopeOperation | UTerrainBrushOperation | UTerrainLegacySlopeOperation;

/**
     * JSON 자료의 한 값입니다. 복합 값의 하위 항목은 저장 경계에서 재귀 검증합니다.
     */
    type UTerrainJsonValue = null | boolean | number | string | Array<unknown> | Record<string, unknown>;

type UTerrainMetadata = Record<string, UTerrainJsonValue>;

/**
     * 편집을 생성하거나 바꾸는 입력 정의입니다.
     */
    type UTerrainEditDefinition = {
        /**
         * 소유자 안의 사용자 ID, 생략하면 editId
         */
        id?: string;
        /**
         * 소유자 또는 분석 이름
         */
        ownerId?: string;
        /**
         * 0 이상 안전 정수 우선순위, 생략하면 기존 값 또는 마지막 순번 다음 값
         */
        order?: number;
        /**
         * 편집 영역, brush는 null 허용
         */
        region?: UTerrainRegion | null;
        /**
         * 편집 연산
         */
        operation: UTerrainOperation;
        /**
         * 비어 있지 않은 표시 텍스처 주소, 생략하면 유지하고 null이면 제거
         */
        textureUrl?: string | null;
        /**
         * 런타임 자원을 포함하지 않는 기존 공개 옵션
         */
        legacyOptions?: UTerrainMetadata;
    };

/**
     * 편집기가 소유하는 확정 편집 자료입니다.
     */
    type UTerrainEditRecord = {
        /**
         * 편집기 안에서 유지하는 식별자
         */
        editId: string;
        /**
         * 소유자 안의 사용자 ID
         */
        id: string;
        /**
         * 소유자 또는 분석 이름
         */
        ownerId: string;
        /**
         * 0 이상 안전 정수 우선순위
         */
        order: number;
        /**
         * 마지막 확정 revision
         */
        version: number;
        /**
         * 형상·연산이 마지막으로 바뀐 revision
         */
        shapeVersion: number;
        /**
         * 편집 영역
         */
        region: UTerrainRegion | null;
        /**
         * 편집 연산
         */
        operation: UTerrainOperation;
        /**
         * 월드 영향 범위
         */
        bounds: UTerrainBounds;
        /**
         * 표시 텍스처 주소
         */
        textureUrl?: string;
        /**
         * 직렬화 가능한 기존 공개 옵션
         */
        legacyOptions?: UTerrainMetadata;
    };

/**
     * 타일 후보에서 재사용하는 한 편집 단계의 읽기 전용 자료입니다.
     */
    type UTerrainEditCandidate = {
        /**
         * 한 편집 단계의 쓰기 범위
         */
        bounds: UTerrainBounds;
        /**
         * 단계에 연결된 입력 편집 레코드
         */
        record: UTerrainEditRecord;
    };

/**
     * 한 타일 조회의 단계 후보와 중복 없는 편집 목록입니다.
     */
    type UTerrainEditCandidates = {
        /**
         * 조회 영역의 복사본
         */
        bounds: UTerrainBounds;
        /**
         * 조회 영역에 걸치는 단계별 후보
         */
        entries: Array<UTerrainEditCandidate>;
        /**
         * 우선순위·식별자 순 편집 레코드
         */
        records: Array<UTerrainEditRecord>;
    };

/**
     * 추가·수정·제거·우선순위 변경 요청입니다.
     */
    type UTerrainChangeRequest = {
        /**
         * 변경 종류
         */
        kind: "add" | "update" | "remove" | "reorder";
        /**
         * 변경 대상, add에서 생략하면 새 식별자 준비
         */
        editId?: string;
        /**
         * add의 정의 또는 update의 상위 필드 변경분
         */
        definition?: Partial<UTerrainEditDefinition>;
        /**
         * reorder의 새 우선순위
         */
        order?: number;
    };

/**
     * 준비한 입력의 읽기 자료이며 발급한 편집기에서 한 번만 확정할 수 있습니다.
     */
    type UTerrainPreparedChange = {
        /**
         * 변경 종류
         */
        kind: "add" | "update" | "remove" | "reorder";
        /**
         * 편집 식별자
         */
        editId: string;
        /**
         * 준비 당시 확정 revision
         */
        baseRevision: number;
        /**
         * 이전 정의
         */
        before: UTerrainEditRecord | null;
        /**
         * 다음 정의
         */
        after: UTerrainEditRecord | null;
        /**
         * 이전·이후 범위 합집합
         */
        bounds: UTerrainBounds;
    };

/**
     * 반영할 전체 편집 정의의 독립 자료입니다.
     */
    type UTerrainSnapshot = {
        /**
         * 확정 revision
         */
        revision: number;
        /**
         * 우선순위·식별자 순 편집 자료
         */
        records: Array<UTerrainEditRecord>;
        /**
         * 미리보기 세션 식별자
         */
        previewId?: string;
        /**
         * 세션 입력 버전
         */
        previewVersion?: number;
    };

/**
     * 협력자에게 전달하는 변경 내용입니다.
     */
    type UTerrainChange = {
        /**
         * 변경 종류
         */
        kind: "add" | "update" | "remove" | "reorder" | "import" | "undo" | "redo" | "cancel";
        /**
         * 이전 자료, 다중 변경이면 null
         */
        before: UTerrainEditRecord | null;
        /**
         * 이후 자료, 다중 변경이면 null
         */
        after: UTerrainEditRecord | null;
        /**
         * 이전·이후 범위 합집합
         */
        bounds: UTerrainBounds | null;
        /**
         * 확정 revision
         */
        revision: number;
        /**
         * 미리보기 또는 그 복구 알림 여부
         */
        preview: boolean;
    };

/**
     * 정본 확정 결과와 후속 반영 완료를 구분한 반환값입니다.
     */
    type UTerrainCommitReceipt = {
        /**
         * 확정 revision
         */
        revision: number;
        /**
         * 단일 변경 식별자, 다중 변경이면 null
         */
        editId: string | null;
        /**
         * 협력자와 변경 리스너의 후속 완료·실패
         */
        applied: Promise<void>;
    };

/**
     * 세션 정의 변경, 브러시 표본 또는 사각형의 추가 입력입니다.
     */
    type UTerrainSessionUpdate = {
        /**
         * 상위 필드 변경분, operation·region·legacyOptions는 각각 교체
         */
        definition?: Partial<UTerrainEditDefinition>;
        /**
         * 기존 brush 뒤에 적용할 입력, 연속된 동일 XY·압력의 시간 표본은 합산
         */
        appendSamples?: Array<UTerrainBrushSample>;
        /**
         * rectangles 영역의 setHeight 세션에 단독 추가할 사각형
         */
        appendRectangles?: Array<UTerrainBounds>;
    };

/**
     * 형식 버전이 있는 저장 자료입니다.
     */
    type UTerrainExportState = {
        /**
         * 형식 이름
         */
        format: "union3d-terrain-editor";
        /**
         * 저장 형식 버전
         */
        version: 1;
        /**
         * 저장 당시 확정 revision
         */
        revision: number;
        /**
         * 생성 당시 격자·원본 재생 설정
         */
        replaySettings: UTerrainReplaySettings | null;
        /**
         * 확정 편집 정의
         */
        records: Array<UTerrainEditRecord>;
    };

/**
     * 저장 자료의 격자와 원본 조회 수준을 고정하는 설정입니다.
     */
    type UTerrainReplaySettings = {
        /**
         * 양수 지상 격자 간격(m)
         */
        cellSize: number;
        /**
         * 양수 안전 정수 청크 표본 수
         */
        chunkSize: number;
        /**
         * 0 이상 안전 정수 원본 조회 레벨
         */
        dataLevel: number;
    };

/**
     * 변경 이력의 개수와 직렬화 크기 추정치입니다.
     */
    type UTerrainHistoryState = {
        /**
         * 실행 취소 개수
         */
        undoCount: number;
        /**
         * 다시 실행 개수
         */
        redoCount: number;
        /**
         * UTF-16 JSON 크기 추정치
         */
        bytes: number;
        /**
         * 보관 크기 한도
         */
        byteLimit: number;
    };

/**
     * 변경과 snapshot을 받아 후속 반영을 수행합니다.
     * 수신자마다 독립 복사본을 전달합니다.
     * 비동기 결과를 기록하기 전에는 revision과 previewId·previewVersion이 여전히 최신인지 확인하십시오.
     */
    type UTerrainChangeListener = (change: UTerrainChange, snapshot: UTerrainSnapshot) => void | Promise<void>;

/**
     * 읽기 전용 변경과 snapshot을 공유하는 엔진의 변경 수신 함수입니다.
     */
    type UTerrainSnapshotListener = (change: UTerrainChange, snapshot: UTerrainSnapshot, directRectangles?: ReadonlyArray<UTerrainBounds>) => void | Promise<void>;

/**
     * 변경 리스너가 수신할 알림 범위입니다.
     */
    type UTerrainChangeListenerOptions = {
        /**
         * 미리보기·취소 알림을 포함할지 여부
         */
        includePreview?: boolean;
    };

/**
     * 지표면 편집기 생성 옵션입니다.
     */
    type UTerrainEditorCO_Content = {
        /**
         * 변경 협력자
         */
        onChange?: UTerrainChangeListener;
        /**
         * 0 이상 안전 정수 이력 보관 한도, 0이면 보관하지 않음
         */
        historyByteLimit?: number;
        /**
         * 저장·복원에서 일치해야 할 설정, 생략하면 null
         */
        replaySettings?: UTerrainReplaySettings | null;
        /**
         * 원본 고도 조회 함수, 설정하면 높이 평가를 제공합니다.
         */
        sampleBase?: UHeightSurfaceBaseSampler;
        /**
         * 원본·편집 높이와 사면 검색 자료의 캐시 예산(바이트)
         */
        cacheByteLimit?: number;
    };

/**
     * 지표면 편집기 생성 옵션입니다.
     */
    type UTerrainEditorCO = UTerrainEditorCO_Content;

/**
     * 준비 단계에 제공하는 확정 자료입니다.
     */
    type UTerrainPrepareContext = {
        /**
         * 확정 레코드
         */
        records: Map<string, UTerrainEditRecord>;
        /**
         * 현재 revision
         */
        revision: number;
        /**
         * 새 편집 식별자 후보
         */
        editId: string;
        /**
         * 새 우선순위 후보
         */
        nextOrder: number;
    };

type UTerrainPreparedData = UTerrainPreparedChange;

/**
     * 편집 정의의 전후 이력입니다.
     */
    type UTerrainHistoryEntry = {
        /**
         * 이전 정의
         */
        before: Array<UTerrainEditRecord>;
        /**
         * 이후 정의
         */
        after: Array<UTerrainEditRecord>;
        /**
         * 직렬화 크기 추정치
         */
        bytes: number;
    };

/**
     * 작업 내부의 완료 제어 자료입니다.
     */
    type UTerrainEditorWaiter = {
        /**
         * 결과 대기
         */
        promise: Promise<void>;
        /**
         * 성공 완료
         */
        resolve: () => void;
        /**
         * 실패 완료
         */
        reject: (arg0: unknown) => void;
    };

/**
     * 편집기가 소유하는 미리보기 세션입니다.
     */
    type UTerrainEditorSession = {
        /**
         * 세션 식별자
         */
        id: string;
        /**
         * 시작 당시 revision
         */
        baseRevision: number;
        /**
         * 최신 입력
         */
        request: UTerrainChangeRequest;
        /**
         * 최신 내부 준비 자료
         */
        prepared: UTerrainPreparedData;
        /**
         * 입력 버전
         */
        version: number;
        /**
         * 미리보기 입력 존재 여부
         */
        visible: boolean;
        /**
         * 누적 영향 범위
         */
        bounds: UTerrainBounds | null;
        /**
         * 소유 예약 식별자
         */
        frameId: number | null;
        /**
         * 예약 방식
         */
        frameMode: "frame" | "timer" | null;
        /**
         * 새 입력 대기 여부
         */
        pending: boolean;
        /**
         * 미리보기 반영 중 여부
         */
        running: boolean;
        /**
         * 추가 표본의 준비 자료 갱신 필요 여부
         */
        needsPreparation: boolean;
        /**
         * 검증한 다듬기 추가 범위, 대기 없으면 null, 추가 전용 경로를 사용하지 않으면 undefined
         */
        smoothAppendBounds: UTerrainBounds | null | undefined;
        /**
         * 미완료 요청
         */
        waiters: Set<UTerrainEditorWaiter>;
        /**
         * 다음 반영 대기
         */
        queuedWaiters: Array<UTerrainEditorWaiter>;
    };

/**
     * 합성된 원본 고도를 실제 미터로 읽습니다. 실패는 거절하고 실제 자료 없음만 NaN으로 반환합니다.
     */
    type UHeightSurfaceBaseSampler = (points: Array<UTerrainPoint>, signal?: AbortSignal) => Promise<Array<number>>;

type UTerrainHeightStateOptions = {
        /**
         * 최종 원본 합성 고도 조회
         */
        sampleBase: UHeightSurfaceBaseSampler;
        /**
         * EPSG:3857 표본 간격
         */
        cellSize?: number;
        /**
         * chunk 한 변의 표본 수
         */
        chunkSize?: number;
        /**
         * 영속 높이 배열·최종점·사면 검색 자료의 캐시 예산(객체 자료는 추정 크기)
         */
        cacheByteLimit?: number;
    };

type UHeightSurfaceSample = {
        /**
         * 동기 조회 상태
         */
        status: "ready" | "pending" | "noData";
        /**
         * ready에서만 제공하는 실제 미터 높이
         */
        height?: number;
        /**
         * 편집 선택의 포함 여부
         */
        edited: boolean;
        /**
         * 사용한 지역 결과의 버전
         */
        version: string;
    };

type UHeightSurfaceSamples = {
        /**
         * 하나라도 미준비이면 pending
         */
        status: "ready" | "pending";
        /**
         * 입력 순서의 실제 미터 높이, 미준비·자료 없음은 NaN
         */
        heights: Float64Array;
        /**
         * 준비된 유효 높이이면 1
         */
        valid: Uint8Array;
        /**
         * 편집 선택이 포함되면 1
         */
        edited: Uint8Array;
        /**
         * 사용한 지역 결과의 버전 조합
         */
        version: string;
    };

/**
     * 한 화면 정점 묶음에서 재사용하는 다각형 변과 현재 행의 교차 자료입니다.
     */
    type UHeightSurfacePolygonEdge = {
        /**
         * 현재 정점의 월드 X
         */
        ax: number;
        /**
         * 현재 정점의 월드 Y
         */
        ay: number;
        /**
         * 이전 정점의 원래 월드 Y
         */
        by: number;
        /**
         * 이전 정점과 현재 정점의 X 차이
         */
        dx: number;
        /**
         * 이전 정점과 현재 정점의 Y 차이
         */
        dy: number;
        /**
         * 변의 최소 월드 X
         */
        minX: number;
        /**
         * 변의 최대 월드 X
         */
        maxX: number;
        /**
         * 변의 최소 월드 Y
         */
        minY: number;
        /**
         * 변의 최대 월드 Y
         */
        maxY: number;
        /**
         * 기존 cross 경계 허용폭
         */
        epsilon: number;
        /**
         * 현재 행의 Y 차이에 X 차이를 곱한 경계 판정 항
         */
        crossOffset: number;
        /**
         * 현재 행의 수평 교차 X, 교차가 없으면 null
         */
        crossing: number | null;
    };

/**
     * 영속 캐시 없이 한 정점 묶음에서만 소유하는 다각형 판정 자료입니다.
     */
    type UHeightSurfaceTilePolygon = {
        /**
         * 원래 링·변 순서를 유지한 변 목록
         */
        edges: Array<Array<UHeightSurfacePolygonEdge>>;
        /**
         * 현재 행의 Y 범위와 겹치는 변 목록
         */
        rows: Array<Array<UHeightSurfacePolygonEdge>>;
        /**
         * 현재 행의 정확한 월드 Y, 미준비 상태는 NaN
         */
        y: number;
    };

type UHeightSurfaceStage = {
        /**
         * 읽기 전용 편집 입력
         */
        record: UTerrainEditRecord;
        /**
         * 단계의 쓰기 범위
         */
        bounds: UTerrainBounds;
        /**
         * 관련 연산 내용 비교값
         */
        signature: string;
        /**
         * 레코드 또는 브러시 공통 설정의 실제 내용
         */
        context: string;
        /**
         * 공통 설정 안에서 개별 단계의 실제 내용
         */
        content: string;
        /**
         * 거리 재표본화한 중심 또는 적용 시간을 보관한 브러시 표본
         */
        dab: UTerrainBrushSample | null;
        /**
         * 브러시의 투영 반경
         */
        radius: number;
        /**
         * 브러시 압력
         */
        pressure: number;
        /**
         * smooth 입력의 격자 확장 수
         */
        halo: number;
        /**
         * 준비한 기존 사면 검색 자료의 식별자, 미보관이면 null
         */
        slopeKey: number | null;
        /**
         * 사각형 영역의 점 포함 여부를 확인할 공간 인덱스
         */
        rectangleIndex?: RBush;
    };

type UHeightSurfaceStep = {
        /**
         * 적용할 단계
         */
        stage: UHeightSurfaceStage;
        /**
         * 전체 정순 단계 목록에서의 위치
         */
        index: number;
        /**
         * 해당 단계에서 필요한 출력 범위
         */
        output: UTerrainBounds;
    };

type UHeightSurfacePlan = {
        /**
         * 결과 cache 키
         */
        key: string;
        /**
         * chunk X
         */
        chunkX: number;
        /**
         * chunk Y
         */
        chunkY: number;
        /**
         * 출력 chunk 영역
         */
        bounds: UTerrainBounds;
        /**
         * 원본·앞선 연산이 필요한 영역
         */
        readBounds: UTerrainBounds;
        /**
         * 정순 평가 단계
         */
        steps: Array<UHeightSurfaceStep>;
        /**
         * 미리보기 소유자
         */
        previewId: string | null;
    };

type UHeightSmoothPreviewPage = {
        /**
         * 전체 단계 순번
         */
        stageIndex: number;
        /**
         * 단계와 겹치는 영역의 첫 월드 격자 열
         */
        firstColumn: number;
        /**
         * 단계와 겹치는 영역의 첫 월드 격자 행
         */
        firstRow: number;
        /**
         * 보관 영역의 열 수
         */
        width: number;
        /**
         * 보관 영역의 유한 높이. NaN은 미계산 표시
         */
        heights: Float64Array;
    };

type UHeightSmoothPreviewCache = {
        /**
         * 다듬기 미리보기의 식별자. 확정 단계만 보관하면 null
         */
        previewId: string | null;
        /**
         * 기준 확정 편집 번호
         */
        revision: number;
        /**
         * 확정 편집 순서
         */
        records: Array<UTerrainEditRecord>;
        /**
         * 이전 높이가 유효한 전체 단계 순서
         */
        stages: Array<UHeightSurfaceStage>;
        /**
         * 단계와 월드 격자 블록별 높이
         */
        pages: Map<string, UHeightSmoothPreviewPage>;
        /**
         * 보관한 높이 배열의 바이트 합계
         */
        bytes: number;
    };

type UHeightSurfaceCacheEntry = {
        /**
         * cache 식별자
         */
        key: string;
        /**
         * 원본 또는 평가 결과
         */
        kind: "base" | "result";
        /**
         * 보관 표본의 영역
         */
        bounds: UTerrainBounds;
        /**
         * 결과가 의존하는 원본 영역
         */
        readBounds: UTerrainBounds;
        /**
         * 원본 또는 마지막 smooth 변경 직후의 실제 미터 높이
         */
        heights: Float64Array;
        /**
         * 저장한 smooth 직후 결과의 편집 선택
         */
        edited: Uint8Array | null;
        /**
         * 정점별 마지막 smooth 변경 단계의 지역 순번, 0은 원본
         */
        checkpoints: Uint32Array | null;
        /**
         * 결과 생성 번호
         */
        version: number;
        /**
         * 미리보기 소유자
         */
        previewId: string | null;
    };

/**
     * 하나의 동기 타일 정점 묶음에서 준비한 격자 조회 자료입니다.
     */
    type UHeightSurfaceTileSampling = {
        /**
         * 같은 snapshot의 전체 단계
         */
        stages: Array<UHeightSurfaceStage>;
        /**
         * 직전에 조회한 청크의 계획
         */
        chunkPlan: UHeightSurfacePlan | null;
        /**
         * 직전에 조회한 청크의 높이 결과
         */
        chunkEntry: UHeightSurfaceCacheEntry | null;
        /**
         * 격자 좌표와 단계 범위가 같은 보정 후보
         */
        cornerCandidates: Map<string, Array<UHeightSurfaceIndexedStage>>;
    };

/**
     * 같은 편집 단계까지 높이를 맞춰 보간할 격자 정점입니다.
     */
    type UHeightSurfaceCorner = {
        /**
         * 월드 X
         */
        x: number;
        /**
         * 월드 Y
         */
        y: number;
        /**
         * 삼각 보간 가중치
         */
        weight: number;
        /**
         * 저장한 prefix 높이
         */
        height: number;
        /**
         * 저장한 prefix의 선택 여부
         */
        edited: boolean;
        /**
         * 저장한 높이 다음에 평가할 전체 단계 위치
         */
        resume: number;
        /**
         * 보관 높이의 원본 읽기 의존 범위
         */
        readBounds: UTerrainBounds;
        /**
         * 해당 정점의 재평가 후보
         */
        candidates: Array<UHeightSurfaceIndexedStage>;
    };

/**
     * 편집 쓰기 또는 smooth 읽기 영역과 전체 단계 번호를 공간 검색하는 항목입니다.
     * 레코드는 보관하지 않고 조회 중인 snapshot의 단계 목록에서 번호로 찾습니다.
     */
    type UHeightSurfaceIndexedStage = UTerrainBounds & {
        index: number;
    };

/**
     * 삽입 시 선택 경로를 복사하는 내부 공간 트리의 노드입니다.
     */
    type UHeightSurfaceTreeNode = UTerrainBounds & {
        leaf: boolean;
        height: number;
        children: Array<UHeightSurfaceTreeNode | UHeightSurfaceIndexedStage>;
    };

/**
     * 이전 snapshot의 노드를 보존하면서 새 삽입 경로만 복사하는 공간 트리입니다.
     * 포크 후 삽입·bulk 등록·검색에만 사용합니다.
     */
    type UHeightSurfaceStageTree = RBush & {
        fork: () => UHeightSurfaceStageTree;
    };

/**
     * 불변 단계 목록에 대응하는 쓰기·읽기 공간 인덱스입니다.
     */
    type UHeightSurfaceSpatial = {
        /**
         * 편집 쓰기 범위
         */
        writes: UHeightSurfaceStageTree;
        /**
         * smooth 이웃 읽기 범위
         */
        reads: UHeightSurfaceStageTree;
    };

/**
     * 같은 브러시 설정의 앞부분 계산을 재사용할 최근 준비 자료입니다.
     */
    type UHeightSurfaceBrushCompilation = {
        /**
         * 브러시 공통 설정의 실제 내용
         */
        context: string;
        /**
         * 정규화 또는 거리 재표본화한 입력
         */
        dabs: Array<UTerrainBrushSample>;
        /**
         * 이번 snapshot의 브러시 단계
         */
        stages: Array<UHeightSurfaceStage>;
        /**
         * 진행 중인 다듬기 획의 거리 표본 준비 자료
         */
        distance: UHeightSurfaceBrushDistance | null;
    };

/**
     * 다음 다듬기 미리보기에서 경로와 거리 표본의 앞부분을 재사용할 자료입니다.
     */
    type UHeightSurfaceBrushDistance = {
        /**
         * 앞부분 비교에 사용할 불변 입력 표본
         */
        samples: ReadonlyArray<UTerrainBrushSample>;
        /**
         * 중간 표본을 접은 경로
         */
        path: Array<UTerrainBrushSample>;
        /**
         * 경로의 각 점에서 다음 선분으로 넘길 잔여 거리
         */
        carries: Array<number>;
        /**
         * 경로의 각 점까지 생성한 거리 표본 수. 임시 끝 표본은 제외
         */
        dabCounts: Array<number>;
    };

/**
     * 연속 미리보기의 계산과 인덱스를 재사용하는 최신 한 건의 자료입니다.
     * 이전 준비 자료를 연결하지 않아 전체 미리보기 이력을 보관하지 않습니다.
     */
    type UHeightSurfaceCompilation = {
        /**
         * 확정 문서 번호
         */
        revision: number;
        /**
         * 미리보기 식별자
         */
        previewId: string;
        /**
         * 현재 미리보기 앞에 놓인 내부 확정 목록
         */
        baseRecords: Array<UTerrainEditRecord> | null;
        /**
         * 편집별 최신 브러시 준비 자료
         */
        brushes: Map<string, UHeightSurfaceBrushCompilation>;
        /**
         * 현재 레코드에 연결한 전체 단계
         */
        stages: Array<UHeightSurfaceStage>;
        /**
         * 전체 단계의 공간 인덱스
         */
        spatial: UHeightSurfaceSpatial;
        /**
         * 마지막 단계 삽입 직전의 공간 인덱스
         */
        beforeLast: UHeightSurfaceSpatial;
    };

/**
     * 현재 확정 목록에서 재사용할 단계와 인덱스입니다.
     */
    type UHeightCommittedCompilation = {
        /**
         * 편집기의 순서가 고정된 확정 목록
         */
        records: Array<UTerrainEditRecord>;
        /**
         * 확정 목록의 평가 단계
         */
        stages: Array<UHeightSurfaceStage>;
        /**
         * 전체 단계의 공간 인덱스
         */
        spatial: UHeightSurfaceSpatial;
        /**
         * 마지막 단계 삽입 직전의 공간 인덱스
         */
        beforeLast: UHeightSurfaceSpatial;
        /**
         * 직전 확정 목록에 한 건 추가된 높이기·낮추기 단계의 시작 위치
         */
        brushAppendStart?: number;
    };

/**
     * 정확한 XY의 조회 결과와 그 결과의 의존 범위입니다.
     * brushBaseRevision은 높이기·낮추기 미리보기에서 다시 쓰는 확정 높이에만 있습니다.
     */
    type UHeightSurfacePointEntry = UTerrainBounds & {
        key: string;
        value: UHeightSurfaceSample;
        bytes: number;
        previewId: string | null;
        readBounds: UTerrainBounds;
        brushBaseRevision?: number;
    };

/**
     * 추가·삭제된 단계가 만드는 실제 출력 변경입니다.
     */
    type UHeightSurfaceStageDelta = {
        /**
         * 추가·삭제된 쓰기 범위의 합집합, 같은 내용이면 null
         */
        bounds: UTerrainBounds | null;
        /**
         * 현재 단계 목록에서 후속 smooth 전파를 시작할 위치
         */
        firstIndex: number;
    };

/**
     * 타일 높이를 다시 준비할 영역입니다. pointwisePreview는 보간 뒤 실제 XY에 적용하는 추가 획의 미리보기 토큰입니다.
     */
    type UHeightSurfaceDirtyBounds = UTerrainBounds & {
        pointwisePreview?: string;
        brushCircles?: ReadonlyArray<UHeightSurfaceBrushCircle>;
    };

/**
     * 반경과 중심이 같은 월드 좌표계로 환산된 브러시 표본입니다.
     */
    type UHeightSurfaceBrushCircle = {
        x: number;
        y: number;
        radius: number;
    };

type UHeightSurfaceStageGroups = Map<string, Map<string, Array<UHeightSurfaceStage>>>;

/**
     * 기존 사면의 XY 후보 검색과 교차 높이 계산에 필요한 삼각형입니다.
     */
    type UHeightSurfaceSlopeTriangle_Content = {
        /**
         * 원본 삼각형 배열에서의 시작 순번
         */
        offset: number;
        /**
         * 마지막 정점의 월드 X
         */
        cx: number;
        /**
         * 마지막 정점의 월드 Y
         */
        cy: number;
        /**
         * 첫 barycentric 좌표의 X 계수
         */
        aX: number;
        /**
         * 첫 barycentric 좌표의 Y 계수
         */
        aY: number;
        /**
         * 둘째 barycentric 좌표의 X 계수
         */
        bX: number;
        /**
         * 둘째 barycentric 좌표의 Y 계수
         */
        bY: number;
        /**
         * 기존 나눗셈 순서를 유지할 분모
         */
        determinant: number;
        /**
         * 첫 정점의 월드 Z
         */
        az: number;
        /**
         * 둘째 정점의 월드 Z
         */
        bz: number;
        /**
         * 마지막 정점의 월드 Z
         */
        cz: number;
    };

/**
     * 기존 사면의 XY 후보 검색과 교차 높이 계산에 필요한 삼각형입니다.
     */
    type UHeightSurfaceSlopeTriangle = UTerrainBounds & UHeightSurfaceSlopeTriangle_Content;

/**
     * 원본 고도와 독립적으로 재사용하는 기존 사면의 삼각형 검색 자료입니다.
     */
    type UHeightSurfaceSlopeIndex = {
        /**
         * 작은 수명 식별자
         */
        key: number;
        /**
         * 유한 삼각형 좌표의 정확한 내용 비교 키
         */
        content: string;
        /**
         * 안정적인 XY 경계의 삼각형 검색
         */
        tree: RBush;
        /**
         * 경계 누락을 피하도록 항상 판정할 수치 불안정 삼각형
         */
        always: Array<UHeightSurfaceSlopeTriangle>;
        /**
         * 객체·트리·내용 키를 포함한 추정 크기
         */
        bytes: number;
    };

type UHeightSurfaceJob = {
        /**
         * 작업이 의존하는 영역
         */
        readBounds: UTerrainBounds;
        /**
         * 작업이 준비하는 출력 영역
         */
        outputBounds: UTerrainBounds;
        /**
         * 원본 요청 취소
         */
        controller: AbortController;
        /**
         * 작업 취소 완료
         */
        cancellation: Promise<never>;
        /**
         * 작업 취소 함수
         */
        cancel: () => void;
        /**
         * 취소 상태
         */
        cancelled: boolean;
        /**
         * 미리보기 소유자
         */
        previewId: string | null;
    };

type UTerrainHeightState = {
        /**
         * 원본 callback, 해제 후 null
         */
        sampleBase: UHeightSurfaceBaseSampler | null;
        /**
         * 고정 격자 간격
         */
        cellSize: number;
        /**
         * chunk 한 변 표본 수
         */
        chunkSize: number;
        /**
         * 영속 높이 배열·최종점·사면 검색 자료의 합산 캐시 예산
         */
        cacheByteLimit: number;
        /**
         * 최근 사용 순서의 원본·결과
         */
        cache: Map<string, UHeightSurfaceCacheEntry>;
        /**
         * 영속 배열과 다듬기 단계 배열의 바이트 합계
         */
        bytes: number;
        /**
         * 확정 지형과 다듬기 미리보기에서 재사용할 단계별 높이
         */
        smoothPreviewCache: UHeightSmoothPreviewCache | null;
        /**
         * 다음 결과 생성 번호
         */
        nextVersion: number;
        /**
         * 다음 지역 연산 식별 번호
         */
        nextSignature: number;
        /**
         * 최신 편집 내용의 비교값 재사용
         */
        signatures: Map<string, number>;
        /**
         * 실제 해제 상태
         */
        _disposed: boolean;
        /**
         * 진행 중인 준비 작업
         */
        jobs: Set<UHeightSurfaceJob>;
        /**
         * 진행 중인 작업의 결과 보관 횟수
         */
        pins: Map<string, number>;
        /**
         * 불변 snapshot의 계산 단계
         */
        compiled: WeakMap<UTerrainSnapshot, Array<UHeightSurfaceStage>>;
        /**
         * 연속 미리보기 재사용을 위한 최신 한 건
         */
        latestCompilation: UHeightSurfaceCompilation | null;
        /**
         * 편집기가 전달한 확정 순서 목록의 최신 준비 자료
         */
        committedCompilation: UHeightCommittedCompilation | null;
        /**
         * 확정 목록별로 준비한 평가 단계 수
         */
        committedStageCounts: WeakMap<Array<UTerrainEditRecord>, number>;
        /**
         * 확정 앞부분을 재사용한 이전 미리보기의 끝부분 비교값 내용
         */
        previewSignatures: Set<string>;
        /**
         * 불변 단계 목록의 공간 인덱스
         */
        spatial: WeakMap<Array<UHeightSurfaceStage>, UHeightSurfaceSpatial>;
        /**
         * 불변 snapshot의 지역 의존 계획
         */
        plans: WeakMap<UTerrainSnapshot, Map<string, UHeightSurfacePlan>>;
        /**
         * 정확한 XY의 최종 조회 결과와 브러시 확정 높이의 LRU
         */
        points: Map<string, UHeightSurfacePointEntry>;
        /**
         * 최종 조회 결과의 출력 범위 공간 인덱스
         */
        pointOutputs: RBush;
        /**
         * 최종 조회 결과의 추정 바이트 합계
         */
        pointBytes: number;
        /**
         * 최종 조회 결과 전용 예산(전체 cacheByteLimit의 최대 1/4)
         */
        pointByteLimit: number;
        /**
         * 최근 준비 순서의 기존 사면 검색 자료
         */
        slopeIndices: Map<number, UHeightSurfaceSlopeIndex>;
        /**
         * 보관 중인 삼각형 내용에서 검색 자료 식별자로 연결하는 목록
         */
        slopeContents: Map<string, number>;
        /**
         * 다음 사면 검색 자료 식별자
         */
        nextSlopeIndex: number;
        /**
         * 사면 검색 자료의 추정 바이트 합계
         */
        slopeBytes: number;
        /**
         * 사면 검색 자료 전용 예산(전체 cacheByteLimit의 최대 1/4)
         */
        slopeByteLimit: number;
    };

export type { UHeightCommittedCompilation, UHeightSmoothPreviewCache, UHeightSmoothPreviewPage, UHeightSurfaceBaseSampler, UHeightSurfaceBrushCircle, UHeightSurfaceBrushCompilation, UHeightSurfaceBrushDistance, UHeightSurfaceCacheEntry, UHeightSurfaceCompilation, UHeightSurfaceCorner, UHeightSurfaceDirtyBounds, UHeightSurfaceIndexedStage, UHeightSurfaceJob, UHeightSurfacePlan, UHeightSurfacePointEntry, UHeightSurfacePolygonEdge, UHeightSurfaceSample, UHeightSurfaceSamples, UHeightSurfaceSlopeIndex, UHeightSurfaceSlopeTriangle, UHeightSurfaceSlopeTriangle_Content, UHeightSurfaceSpatial, UHeightSurfaceStage, UHeightSurfaceStageDelta, UHeightSurfaceStageGroups, UHeightSurfaceStageTree, UHeightSurfaceStep, UHeightSurfaceTilePolygon, UHeightSurfaceTileSampling, UHeightSurfaceTreeNode, UTerrainBounds, UTerrainBrushOperation, UTerrainBrushSample, UTerrainChange, UTerrainChangeListener, UTerrainChangeListenerOptions, UTerrainChangeRequest, UTerrainCircleRegion, UTerrainCommitReceipt, UTerrainEditCandidate, UTerrainEditCandidates, UTerrainEditDefinition, UTerrainEditRecord, UTerrainEditor, UTerrainEditorCO, UTerrainEditorCO_Content, UTerrainEditorSession, UTerrainEditorWaiter, UTerrainExportState, UTerrainHeightState, UTerrainHeightStateOptions, UTerrainHistoryEntry, UTerrainHistoryState, UTerrainJsonValue, UTerrainLegacySlopeOperation, UTerrainMetadata, UTerrainOffsetHeightOperation, UTerrainOperation, UTerrainPoint, UTerrainPolygonRegion, UTerrainPrepareContext, UTerrainPreparedChange, UTerrainPreparedData, UTerrainRectanglesRegion, UTerrainRegion, UTerrainReplaySettings, UTerrainSessionUpdate, UTerrainSetHeightOperation, UTerrainSlopeOperation, UTerrainSnapshot, UTerrainSnapshotListener };
