//@ts-check
import {normalizeOptionKeys} from '@union3d/util/normalizeOptionKeys';
import {deferredPromise} from '@util/deferredPromise';
import {INTERNAL} from '@union3d/core/height/UTerrainEditor.internal';

/**
 * 지표면 편집 기록과 이력을 관리하고, 원본 고도가 연결되면 편집 높이를 계산합니다.
 * 높이 계산과 캐시는 편집기가 관리하며 결과의 타일 반영은 앱의 변경 협력자가 수행합니다.
 *
 * @group terrain
 */
class UTerrainEditor {
    /**
     * @type {Array<string>}
     *
     * @ignore
     */
    static OPT_KEYS = ['onChange', 'historyByteLimit', 'replaySettings', 'sampleBase', 'cacheByteLimit'];

    /** @type {Map<string, UTerrainEditRecord>} */ #records = new Map();
    /** @type {Array<UTerrainEditRecord> | null} */ #orderedRecords = null;
    /** @type {WeakMap<object, UTerrainPreparedData>} */ #prepared = new WeakMap();
    /** @type {Map<UTerrainChangeListener, boolean>} */ #listeners = new Map();
    /** @type {Set<UTerrainSnapshotListener>} */ #snapshotListeners = new Set();
    /** @type {Set<() => void>} */ #disposeListeners = new Set();
    /** @type {Set<UTerrainEditorWaiter>} */ #pendingApplies = new Set();
    /** @type {Array<UTerrainHistoryEntry>} */ #undo = [];
    /** @type {Array<UTerrainHistoryEntry>} */ #redo = [];
    /** @type {UTerrainEditorSession | null} */ #session = null;
    /** @type {object} */ #brushPreviewLineage = {};
    /** @type {WeakMap<UTerrainBrushOperation, {lineage: object, version: number}>} */ #brushPreviewAppends = new WeakMap();
    /** @type {UTerrainChangeListener | null} */ #onChange = null;
    /** @type {UTerrainReplaySettings | null} */ #replaySettings = null;
    /** @type {UTerrainHeightState | null} */ #heightState = null;
    /** @type {number} */ #revision = 0;
    /** @type {number} */ #nextEditId = 1;
    /** @type {number} */ #nextSessionId = 1;
    /** @type {number} */ #nextOrder = 0;
    /** @type {number} */ #historyBytes = 0;
    /** @type {number} */ #historyByteLimit = 16777216;
    /** @type {boolean} */ #notifying = false;
    /** @type {boolean} */ _disposed = false;

    /**
     * 편집 정본을 소유하는 편집기를 생성합니다.
     * historyByteLimit는 이력 JSON의 UTF-16 크기 추정 한도입니다.
     *
     * @param {UTerrainEditorCO} [opt={}] 생성 옵션
     */
    constructor(opt = {}) {
        opt = normalizeOptionKeys(opt, new.target);
        if (opt.onChange !== undefined && typeof opt.onChange !== 'function') throw new TypeError('onChange는 함수여야 합니다.');
        this.#onChange = opt.onChange === undefined ? null : opt.onChange;

        const limit = opt.historyByteLimit === undefined ? 16777216 : opt.historyByteLimit;
        if (typeof limit !== 'number') throw new TypeError('historyByteLimit는 숫자여야 합니다.');
        if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError('historyByteLimit는 0 이상 안전 정수여야 합니다.');
        this.#historyByteLimit = limit;

        // 저장된 편집을 같은 표본 조건에서 다시 계산할 수 있도록 설정을 고정합니다.
        this.#replaySettings = INTERNAL.normalizeReplaySettings(opt.replaySettings);
        if (opt.sampleBase !== undefined) {
            // 재생 설정과 평가에서 같은 격자를 사용하고 편집기의 수명에 높이 캐시를 묶습니다.
            this.#heightState = INTERNAL.createHeightState({sampleBase: opt.sampleBase,
                cellSize: this.#replaySettings?.cellSize, chunkSize: this.#replaySettings?.chunkSize,
                cacheByteLimit: opt.cacheByteLimit});
        }
    }

    /**
     * 마지막으로 확정한 변경 번호를 반환합니다.
     *
     * @returns {number} 확정 revision
     */
    getRevision() { return this.#revision; }

    /**
     * 편집기의 종료 여부를 반환합니다.
     *
     * @returns {boolean} 종료 여부
     */
    isDisposed() { return this._disposed; }

    /**
     * 확정된 편집 정의를 독립 복사하여 반환합니다.
     *
     * @param {string} editId 편집 식별자
     * @returns {UTerrainEditRecord | null} 편집 정의 또는 null
     */
    get(editId) {
        this.#assertLive();
        if (typeof editId !== 'string' || editId.length === 0) throw new TypeError('editId는 비어 있지 않은 문자열이어야 합니다.');
        const record = this.#records.get(editId);
        // 외부 조회 자료의 수정이 정본과 변경 이력을 우회하지 않도록 분리합니다.
        return record ? INTERNAL.copy(record) : null;
    }

    /**
     * 확정된 편집을 적용 순서대로 독립 복사하여 반환합니다.
     *
     * @param {string} [ownerId] 선택할 소유자 또는 분석 이름
     * @returns {Array<UTerrainEditRecord>} 독립 편집 목록
     */
    list(ownerId) {
        this.#assertLive();
        if (ownerId !== undefined && (typeof ownerId !== 'string' || ownerId.length === 0)) throw new TypeError('ownerId는 비어 있지 않은 문자열이어야 합니다.');
        const records = Array.from(this.#records.values()).filter(record => ownerId === undefined || record.ownerId === ownerId);
        records.sort(compareRecords);
        // 읽기 결과에는 정본의 좌표 배열과 옵션 참조를 내보내지 않습니다.
        return INTERNAL.copy(records);
    }

    /**
     * 현재 확정 결과와 최신 미리보기를 담은 독립 자료를 반환합니다.
     *
     * @returns {UTerrainSnapshot} 반영할 전체 편집 정의
     */
    getSnapshot() {
        return INTERNAL.copy(this._getSnapshot());
    }

    /**
     * 현재 확정·미리보기의 참조를 공유하는 엔진용 읽기 전용 자료입니다.
     *
     * @returns {UTerrainSnapshot} 현재 편집 자료
     * @ignore
     */
    _getSnapshot() {
        this.#assertLive();
        return this.#snapshot(this.#session && this.#session.visible ? this.#session : null);
    }

    /**
     * 엔진 내부에서 공유한 영역의 안전한 사각형 추가 시작 위치를 확인합니다.
     *
     * @param {UTerrainRegion | null} previousRegion 이전 편집 영역
     * @param {UTerrainRegion | null} nextRegion 다음 편집 영역
     * @returns {number | null} 이전 영역의 사각형 개수 또는 재사용할 수 없으면 null
     * @ignore
     */
    _getRectangleAppendStart(previousRegion, nextRegion) {
        return INTERNAL.getRectangleAppendStart(previousRegion, nextRegion);
    }

    /**
     * 같은 획의 브러시 텍스처에서 다시 확인할 첫 표본을 구합니다.
     *
     * @param {UTerrainOperation} previousOperation 이전 미리보기 연산
     * @param {UTerrainOperation} nextOperation 다음 미리보기 연산
     * @returns {number | null} 새 원을 확인할 시작 인덱스 또는 추가 관계를 확인할 수 없으면 null
     * @ignore
     */
    _getBrushAppendStart(previousOperation, nextOperation) {
        if (previousOperation.kind !== 'brush' || nextOperation.kind !== 'brush') return null;
        const previous = this.#brushPreviewAppends.get(previousOperation);
        const next = this.#brushPreviewAppends.get(nextOperation);
        if (!previous || !next || previous.lineage !== next.lineage || next.version <= previous.version
            || nextOperation.samples.length < previousOperation.samples.length) return null;

        // 중간 갱신을 건너뛰어도 이전 배열에서 바뀔 수 있는 표본은 마지막 하나뿐입니다.
        const last = previousOperation.samples.length - 1;
        const oldSample = previousOperation.samples[last], newSample = nextOperation.samples[last];
        const oldVisible = oldSample.pressure !== 0 && oldSample.duration !== 0;
        const newVisible = newSample.pressure !== 0 && newSample.duration !== 0;
        return oldSample.x === newSample.x && oldSample.y === newSample.y && oldVisible === newVisible ? last + 1 : last;
    }

    /**
     * 타일 표시 영역에 사용할 사각형을 좁힙니다.
     *
     * @param {UTerrainRectanglesRegion} region 사각형 영역
     * @param {UTerrainBounds} bounds 타일 월드 범위
     * @returns {ReadonlyArray<UTerrainBounds>} 읽기 전용 사각형 후보
     * @ignore
     */
    _getRectangleCandidates(region, bounds) {
        return INTERNAL.getRectangleCandidates(region, bounds);
    }

    /**
     * 비동기 표시·조회 결과가 현재 편집 입력에 속하는지 복사 없이 확인합니다.
     *
     * @param {UTerrainSnapshot} snapshot 결과를 준비한 편집 상태
     * @returns {boolean} 현재 확정·미리보기 토큰과의 일치 여부
     *
     * @ignore
     */
    _isSnapshotCurrent(snapshot) {
        if (this._disposed || !snapshot || snapshot.revision !== this.#revision) return false;
        const session = this.#session && this.#session.visible ? this.#session : null;
        return session ? snapshot.previewId === session.id && snapshot.previewVersion === session.version
            : snapshot.previewId === undefined && snapshot.previewVersion === undefined;
    }

    /**
     * 영역과 보간에 필요한 한 셀의 여유 표본을 비동기로 준비합니다.
     * 편집 자료는 준비와 조회가 끝날 때까지 같은 값으로 유지해야 합니다.
     *
     * @param {UTerrainSnapshot} snapshot 순서 있는 편집 자료
     * @param {UTerrainBounds} bounds EPSG:3857 준비 영역
     * @returns {Promise<void>} 지정 영역의 높이 준비 완료
     */
    async prepareRegion(snapshot, bounds) {
        // 공통 격자의 원본과 편집 결과를 준비하여 타일 LOD가 바뀌어도 재사용합니다.
        await INTERNAL.prepareHeightRegion(this.#getHeightState(), snapshot, bounds);
    }

    /**
     * 준비된 표면에서 해당 XY의 실제 미터 높이를 동기로 조회합니다.
     * 아직 준비되지 않은 조회에는 pending 상태를 반환합니다.
     *
     * @param {number} x EPSG:3857 X
     * @param {number} y EPSG:3857 Y
     * @param {UTerrainSnapshot} snapshot 준비와 조회에 사용하는 편집 자료
     * @returns {UHeightSurfaceSample} 높이와 준비 상태
     */
    sampleHeight(x, y, snapshot) {
        // 지정한 위치의 편집 순서를 평가하고 같은 지역 결과를 재사용합니다.
        return INTERNAL.sampleHeight(this.#getHeightState(), x, y, snapshot);
    }

    /**
     * 여러 위치의 높이와 편집 선택 표시를 입력 순서대로 반환합니다.
     *
     * @param {ReadonlyArray<UTerrainPoint>} points EPSG:3857 조회 위치
     * @param {UTerrainSnapshot} snapshot 준비와 조회에 사용하는 편집 자료
     * @param {boolean} [cachePoints=true] 최종점 결과의 조회·보관 여부
     * @returns {UHeightSurfaceSamples} 높이·유효성·선택 표시의 독립 배열
     */
    samplePoints(points, snapshot, cachePoints = true) {
        if (!Array.isArray(points)) throw new TypeError('points must be an array.');
        const state = this.#getHeightState();
        const heights = new Float64Array(points.length);
        heights.fill(NaN);
        const valid = new Uint8Array(points.length), edited = new Uint8Array(points.length);
        /** @type {'ready' | 'pending'} */ let status = 'ready';
        /** @type {Set<string>} */ const versions = new Set();
        for (let i = 0; i < points.length; i++) {
            // 일회성 출력도 원본과 격자 결과는 재사용하고 최종점 캐시의 조회·저장만 생략할 수 있습니다.
            const value = INTERNAL.sampleHeight(state, points[i].x, points[i].y, snapshot, cachePoints);
            if (value.status === 'pending') status = 'pending';
            if (value.status === 'ready') { heights[i] = /** @type {number} */ (value.height); valid[i] = 1; }
            if (value.edited) edited[i] = 1;
            if (value.version) versions.add(value.version);
        }
        return {status, heights, valid, edited, version: [...versions].sort().join(';')};
    }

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
    _sampleTilePoints(points, snapshot, displayOnly = false) {
        // 화면 지오메트리에 저장할 높이는 타일 정점 묶음에 맞춘 경로로 계산합니다.
        return INTERNAL.sampleTilePoints(this.#getHeightState(), points, snapshot, displayOnly && this._isSnapshotCurrent(snapshot));
    }

    /**
     * 타일과 겹치는 편집 후보를 적용 순서대로 반환합니다.
     * 입력 편집 자료에서 가져온 레코드 참조는 읽기 전용으로 사용합니다.
     *
     * @param {UTerrainSnapshot} snapshot 검색할 편집 자료
     * @param {UTerrainBounds} bounds 검색할 월드 영역
     * @returns {Array<UTerrainEditRecord>} 중복 없는 후보 목록
     * @ignore
     */
    _searchEditRecords(snapshot, bounds) {
        // 높이 계산과 같은 편집 단계 인덱스에서 타일 후보를 찾습니다.
        return INTERNAL.searchEditRecords(this.#getHeightState(), snapshot, bounds);
    }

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
    _searchEditCandidates(snapshot, bounds, parentEntries) {
        // 자식에 필요한 쓰기 단계만 좁혀 브러시 표본 사이의 빈 영역을 걸러냅니다.
        return INTERNAL.searchEditCandidates(this.#getHeightState(), snapshot, bounds, parentEntries);
    }

    /**
     * 편집이 바뀐 범위와 그 높이를 읽는 후속 평활화 결과를 무효화합니다.
     *
     * @param {UTerrainChange | null} [change=null] 지역 변경 내용
     * @param {UTerrainSnapshot} [snapshot] 후속 평활화의 영향을 판정할 최신 편집 자료
     * @param {UTerrainSnapshot} [previousSnapshot] 계산 단계의 차이를 비교할 이전 편집 자료
     * @returns {UHeightSurfaceDirtyBounds | null} 영향 영역과 점별 미리보기 토큰. 이전 자료를 비교할 때 null은 변경 없음
     * @ignore
     */
    _invalidateHeightResults(change = null, snapshot, previousSnapshot) {
        // 원본 캐시는 보관하고 바뀐 결과의 의존 범위까지 타일 갱신 대상으로 반환합니다.
        return INTERNAL.invalidateHeightResults(this.#getHeightState(), change, snapshot, previousSnapshot);
    }

    /**
     * 바뀐 원본 고도와 그 고도를 사용한 편집 결과를 무효화합니다.
     *
     * @param {UTerrainBounds | null} [bounds=null] 원본 변경 영역, null이면 전체
     * @ignore
     */
    _invalidateHeightSources(bounds = null) {
        // 다음 준비가 지정한 원본 영역을 다시 조회하도록 캐시를 비웁니다.
        INTERNAL.invalidateHeightSources(this.#getHeightState(), bounds);
    }

    /**
     * 지정한 미리보기의 높이 결과와 진행 중인 준비를 해제합니다.
     *
     * @param {string} [previewId] 해제할 미리보기 ID, 생략하면 모든 미리보기
     */
    releasePreview(previewId) {
        // 확정 편집과 공유한 원본은 보관하고 미리보기 소유의 계산 결과만 해제합니다.
        INTERNAL.releaseHeightPreview(this.#getHeightState(), previewId);
    }

    /**
     * 정본을 바꾸지 않고 변경 입력을 검증하여 준비합니다.
     * 준비 객체는 발급한 편집기에서 현재 revision에 한 번만 확정할 수 있습니다.
     * 잘못된 타입은 TypeError, 수치·도형 범위 오류는 RangeError로 전달합니다.
     * 같은 소유자의 사용자 ID 또는 편집 식별자가 중복되면 오류로 거절합니다.
     *
     * @param {UTerrainChangeRequest} request 변경 요청
     * @returns {UTerrainPreparedChange} 준비 객체
     */
    prepareChange(request) {
        this.#assertLive();
        const data = this.#prepareChangeData(request);
        const prepared = Object.freeze(INTERNAL.copy(data));
        this.#prepared.set(prepared, data);
        return prepared;
    }

    /**
     * @param {UTerrainChangeRequest} request 변경 요청
     * @param {UTerrainPreparedData | null} [previous=null] 같은 세션에서 앞서 검증한 요청
     * @returns {UTerrainPreparedData} 검증을 마친 내부 준비 자료
     */
    #prepareChangeData(request, previous = null) {
        let candidate = this.#nextEditId;
        while (this.#records.has('terrain-edit-' + candidate)) candidate++;
        if (!Number.isSafeInteger(candidate) || candidate >= Number.MAX_SAFE_INTEGER) throw new RangeError('편집 식별자 범위를 초과했습니다.');
        // 입력과 정본을 분리한 상태에서 수치·도형·영향 범위를 검증합니다.
        return INTERNAL.prepare(request, {records: this.#records, revision: this.#revision,
            editId: 'terrain-edit-' + candidate, nextOrder: this.#nextOrder}, previous);
    }

    /**
     * 준비한 변경을 확정하고 후속 반영 Promise를 반환합니다.
     * 후속 반영 실패는 applied로 전달하며 확정된 정의를 자동으로 되돌리지 않습니다.
     *
     * @param {UTerrainPreparedChange} prepared 현재 편집기에서 준비한 변경
     * @returns {UTerrainCommitReceipt} 확정 결과와 후속 반영 완료
     */
    commitChange(prepared) {
        this.#assertWritable();
        if (this.#session) throw new Error('활성 편집 세션을 먼저 확정하거나 취소하십시오.');
        const data = this.#readPrepared(prepared);
        const receipt = this.#commitRecords(data.kind, data.before ? [data.before] : [], data.after ? [data.after] : [], 'record');
        this.#prepared.delete(prepared);
        return receipt;
    }

    /**
     * 하나의 편집 세션을 시작합니다.
     * 브러시는 첫 입력 표본을 포함한 정의로 시작하십시오.
     *
     * @param {UTerrainChangeRequest} request 초기 편집 요청
     * @returns {string} 세션 식별자
     */
    beginSession(request) {
        this.#assertWritable();
        if (this.#session) throw new Error('같은 편집기에는 세션을 하나만 열 수 있습니다.');
        if (this.#nextSessionId >= Number.MAX_SAFE_INTEGER) throw new RangeError('편집 세션 식별자 범위를 초과했습니다.');
        const prepared = this.#prepareChangeData(request);
        // 이후 표본을 추가해도 같은 편집 식별자와 초기 순번을 사용합니다.
        const sessionRequest = INTERNAL.copy(request);
        sessionRequest.editId = prepared.editId;
        if (prepared.after) sessionRequest.definition = definitionFromRecord(prepared.after);
        const operation = prepared.after?.operation;
        const retainsSmoothInput = prepared.kind === 'add' && operation?.kind === 'brush' && operation.mode === 'smooth';
        const id = 'terrain-session-' + this.#nextSessionId++;
        this.#brushPreviewLineage = {};
        this.#session = {id, baseRevision: this.#revision, request: sessionRequest, prepared, version: 0,
            visible: false, bounds: null, frameId: null, frameMode: null, pending: false, running: false,
            needsPreparation: false, smoothAppendBounds: retainsSmoothInput ? null : undefined,
            waiters: new Set(), queuedWaiters: []};
        return id;
    }

    /**
     * 신규 사각형 높이 편집의 미리보기를 엔진 타일에 즉시 전달합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @param {Array<UTerrainBounds>} rectangles 새 사각형. 첫 호출에는 빈 배열로 시작 도장을 표시할 수 있습니다.
     * @returns {Promise<void>} 수신자의 후속 반영 완료
     * @ignore
     */
    _previewRectangleSession(sessionId, rectangles) {
        this.#assertWritable();
        const session = this.#readSession(sessionId);
        const current = session.prepared;
        if (current.kind !== 'add' || !current.after || current.after.order < this.#nextOrder) {
            throw new TypeError('즉시 미리보기에는 마지막 순서의 신규 사각형 높이 편집이 필요합니다.');
        }
        if (session.pending || session.running) throw new Error('예약 미리보기를 반영 중인 세션은 즉시 표시할 수 없습니다.');
        if (session.version >= Number.MAX_SAFE_INTEGER) throw new RangeError('미리보기 버전 범위를 초과했습니다.');

        const {record, additions: appended} = this.#appendSessionRectangles(session, rectangles, true);
        const additions = session.visible ? appended : record.region.rectangles;
        if (additions.length === 0) return Promise.resolve();

        session.version++;
        session.visible = true;
        const change = /** @type {UTerrainChange} */ ({kind: 'add', before: null, after: record,
            bounds: session.bounds, revision: this.#revision, preview: true});
        // 타일과 텍스처 수신자가 지금 표시를 시작하며 반환 대기는 포인터 입력을 막지 않습니다.
        return this.#notify(change, this.#snapshot(session), additions);
    }

    /**
     * 브러시가 표본을 모은 프레임에서 미리보기 반영을 시작합니다.
     * 호출자가 반영 대기를 보관한 뒤 알림을 받을 수 있도록 마이크로태스크에서 시작합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @param {Array<UTerrainBrushSample>} appendSamples 이번 프레임에 모은 브러시 표본
     * @returns {Promise<void>} 해당 표본을 포함한 미리보기 반영 완료
     * @ignore
     */
    async _previewBrushSession(sessionId, appendSamples) {
        await Promise.resolve();
        return this.#updateSession(sessionId, {appendSamples}, true);
    }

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
    async updateSession(sessionId, update) {
        return this.#updateSession(sessionId, update);
    }

    /**
     * 세션 변경을 검증하고 알림의 완료 대기를 등록합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @param {UTerrainSessionUpdate} update 부분 정의 또는 추가 입력
     * @param {boolean} [useCurrentFrame=false] 호출자가 모은 프레임에서 반영을 시작할지 여부
     * @returns {Promise<void>} 해당 변경을 포함한 미리보기 반영 완료
     */
    #updateSession(sessionId, update, useCurrentFrame = false) {
        this.#assertWritable();
        const session = this.#readSession(sessionId);
        if (!update || typeof update !== 'object' || Array.isArray(update)) throw new TypeError('세션 변경은 객체여야 합니다.');
        if (session.version >= Number.MAX_SAFE_INTEGER) throw new RangeError('미리보기 버전 범위를 초과했습니다.');
        if (update.appendRectangles !== undefined) {
            if (update.definition !== undefined || update.appendSamples !== undefined) {
                throw new TypeError('appendRectangles는 definition 또는 appendSamples와 함께 사용할 수 없습니다.');
            }
            this.#appendSessionRectangles(session, update.appendRectangles);
        } else if (update.definition === undefined && update.appendSamples !== undefined) {
            const operation = session.request.definition?.operation;
            if (!operation || operation.kind !== 'brush') throw new TypeError('표본 추가는 brush 세션에서만 사용할 수 있습니다.');
            // 기존 획 전체를 복사하지 않고 검증된 마지막 표본 대체분과 새 표본만 반영합니다.
            const append = INTERNAL.prepareBrushAppend(update.appendSamples, operation);
            const current = session.prepared;
            if (append.replaceLast) operation.samples[operation.samples.length - 1] = append.replaceLast;
            for (const sample of append.samples) operation.samples.push(sample);
            session.needsPreparation = true;
            if (session.smoothAppendBounds !== undefined) {
                session.smoothAppendBounds = INTERNAL.unionBounds(session.smoothAppendBounds, append.bounds);
            }
            session.bounds = INTERNAL.unionBounds(INTERNAL.unionBounds(session.bounds, current.bounds), append.bounds);
        } else {
            // 검증을 마치기 전에는 현재 세션 입력도 교체하지 않습니다.
            const request = INTERNAL.copy(session.request);
            if (update.definition !== undefined) {
                if (!update.definition || typeof update.definition !== 'object' || Array.isArray(update.definition)) throw new TypeError('definition은 객체여야 합니다.');
                request.definition = {...request.definition, ...INTERNAL.copy(update.definition)};
            }
            if (update.appendSamples !== undefined) {
                if (!Array.isArray(update.appendSamples)) throw new TypeError('appendSamples는 배열이어야 합니다.');
                const operation = request.definition?.operation;
                if (!operation || operation.kind !== 'brush') throw new TypeError('표본 추가는 brush 세션에서만 사용할 수 있습니다.');
                operation.samples = operation.samples.concat(INTERNAL.copy(update.appendSamples));
            }
            const data = this.#prepareChangeData(request, session.prepared);
            if (request.definition && data.after?.operation.kind === 'brush'
                && data.after.operation.samples[0].duration !== undefined) {
                // 전체 정의 입력도 압축한 획을 저장하되 준비 결과와 가변 배열을 공유하지 않습니다.
                request.definition.operation = INTERNAL.copy(data.after.operation);
            }
            session.request = request;
            session.prepared = data;
            session.needsPreparation = false;
            session.smoothAppendBounds = undefined;
            this.#brushPreviewLineage = {};
            session.bounds = INTERNAL.unionBounds(session.bounds, data.bounds);
        }
        session.version++;
        session.visible = true;
        session.pending = true;
        const waiter = makeWaiter();
        session.waiters.add(waiter);
        session.queuedWaiters.push(waiter);
        if (useCurrentFrame && !session.running && session.frameId === null) this.#flushPreview(session);
        else this.#schedulePreview(session);
        return waiter.promise;
    }

    /**
     * 최신 세션 입력을 변경 한 건으로 확정합니다.
     *
     * @param {string} sessionId 세션 식별자
     * @returns {UTerrainCommitReceipt} 확정 결과와 후속 반영 완료
     */
    commitSession(sessionId) {
        this.#assertWritable();
        const session = this.#readSession(sessionId);
        const data = this.#prepareSession(session);
        return this.#commitRecords(data.kind, data.before ? [data.before] : [], data.after ? [data.after] : [], 'record', session);
    }

    /**
     * 세션을 취소하고 확정 결과의 재표시를 기다립니다.
     * 확정된 편집과 변경 이력은 바꾸지 않습니다.
     *
     * @param {string} sessionId 세션 식별자
     * @returns {Promise<void>} 확정 결과의 재표시 완료
     */
    cancelSession(sessionId) {
        this.#assertWritable();
        const session = this.#readSession(sessionId);
        const data = session.prepared;
        this.#dropSession(session);
        return this.#notify({kind: 'cancel', before: data.after, after: data.before,
            bounds: session.bounds || data.bounds, revision: this.#revision, preview: true}, this.#snapshot(null));
    }

    /**
     * 실행 취소할 변경의 존재 여부를 반환합니다.
     *
     * @returns {boolean} 실행 취소 가능 여부
     */
    canUndo() { return !this._disposed && this.#undo.length > 0; }

    /**
     * 다시 실행할 변경의 존재 여부를 반환합니다.
     *
     * @returns {boolean} 다시 실행 가능 여부
     */
    canRedo() { return !this._disposed && this.#redo.length > 0; }

    /**
     * 보관 중인 변경 이력의 개수와 크기 추정치를 반환합니다.
     *
     * @returns {UTerrainHistoryState} 이력 상태
     */
    getHistoryState() {
        return {undoCount: this.#undo.length, redoCount: this.#redo.length, bytes: this.#historyBytes, byteLimit: this.#historyByteLimit};
    }

    /**
     * 마지막 변경의 이전 정의를 새 revision으로 복원합니다.
     *
     * @returns {UTerrainCommitReceipt | null} 복원 결과 또는 이력이 없으면 null
     */
    undo() {
        this.#assertWritable();
        if (this.#session) throw new Error('활성 편집 세션을 먼저 확정하거나 취소하십시오.');
        const entry = this.#undo[this.#undo.length - 1];
        if (!entry) return null;
        return this.#commitRecords('undo', this.#currentRecords(entry), entry.before, 'undo');
    }

    /**
     * 실행 취소한 변경의 이후 정의를 새 revision으로 복원합니다.
     *
     * @returns {UTerrainCommitReceipt | null} 복원 결과 또는 이력이 없으면 null
     */
    redo() {
        this.#assertWritable();
        if (this.#session) throw new Error('활성 편집 세션을 먼저 확정하거나 취소하십시오.');
        const entry = this.#redo[this.#redo.length - 1];
        if (!entry) return null;
        return this.#commitRecords('redo', this.#currentRecords(entry), entry.after, 'redo');
    }

    /**
     * 확정 편집을 형식 버전이 있는 독립 저장 자료로 반환합니다.
     *
     * @returns {UTerrainExportState} 저장 자료
     */
    exportState() {
        this.#assertLive();
        return {format: 'union3d-terrain-editor', version: 1, revision: this.#revision,
            replaySettings: this.#replaySettings ? {...this.#replaySettings} : null, records: this.list()};
    }

    /**
     * 같은 재생 설정의 저장 자료를 검증한 뒤 전체 편집을 교체합니다.
     * 잘못된 형식이나 중복 식별자는 현재 정본을 바꾸지 않습니다.
     *
     * @param {UTerrainExportState} state 저장 자료
     * @returns {UTerrainCommitReceipt} 전체 교체 결과
     */
    importState(state) {
        this.#assertWritable();
        if (this.#session) throw new Error('활성 편집 세션을 먼저 확정하거나 취소하십시오.');
        // 입력 전체를 검증한 후에만 현재 정본의 교체를 시작합니다.
        const input = INTERNAL.copy(state);
        if (!input || input.format !== 'union3d-terrain-editor' || input.version !== 1) throw new TypeError('지원하지 않는 지표면 편집 저장 형식입니다.');
        const replaySettings = INTERNAL.normalizeReplaySettings(input.replaySettings);
        if (JSON.stringify(replaySettings) !== JSON.stringify(this.#replaySettings)) {
            throw new RangeError('현재 편집기와 재생 설정이 다릅니다. 같은 cellSize·chunkSize·dataLevel로 편집기를 생성하십시오.');
        }
        if (!Number.isSafeInteger(input.revision) || input.revision < 0) throw new RangeError('저장 revision이 유효하지 않습니다.');
        if (!Array.isArray(input.records)) throw new TypeError('records는 배열이어야 합니다.');
        const records = input.records.map(record => {
            if (!record || typeof record.editId !== 'string' || record.editId.length === 0) throw new TypeError('저장 레코드에는 editId가 필요합니다.');
            if (typeof record.id !== 'string' || typeof record.ownerId !== 'string') throw new TypeError('저장 레코드에는 id·ownerId가 필요합니다.');
            if (!Number.isSafeInteger(record.version) || record.version < 0 || !Number.isSafeInteger(record.shapeVersion) || record.shapeVersion < 0) throw new RangeError('저장 레코드 version이 유효하지 않습니다.');
            if (record.textureUrl === null) throw new TypeError('저장 레코드의 textureUrl은 비어 있지 않은 문자열이어야 합니다.');
            return INTERNAL.normalizeDefinition(record, null, record.editId, record.order);
        });
        assertUniqueRecords(records);
        return this.#commitRecords('import', Array.from(this.#records.values()), records, 'record');
    }

    /**
     * 변경 리스너를 등록하고 멱등적인 해제 함수를 반환합니다.
     * 한 리스너의 오류는 다른 리스너 호출을 막지 않으며 applied에 전달됩니다.
     *
     * @param {UTerrainChangeListener} listener 변경 수신 함수
     * @param {UTerrainChangeListenerOptions} [options={}] 수신할 변경 옵션
     * @returns {function():void} 등록 해제 함수
     */
    addChangeListener(listener, options = {}) {
        this.#assertLive();
        if (typeof listener !== 'function') throw new TypeError('변경 리스너는 함수여야 합니다.');
        this.#listeners.set(listener, options.includePreview !== false);
        return () => { this.#listeners.delete(listener); };
    }

    /**
     * 변경과 편집 자료를 읽기 전용으로 공유하는 엔진 리스너를 등록합니다.
     *
     * @param {UTerrainSnapshotListener} listener 엔진의 변경 수신 함수
     * @returns {() => void} 멱등적인 등록 해제 함수
     * @ignore
     */
    _addSnapshotListener(listener) {
        this.#assertLive();
        if (typeof listener !== 'function') throw new TypeError('엔진 변경 리스너는 함수여야 합니다.');
        this.#snapshotListeners.add(listener);
        return () => { this.#snapshotListeners.delete(listener); };
    }

    /**
     * 편집기 종료 시 외부 표시 자원을 해제할 동기 콜백을 등록합니다.
     *
     * @param {() => void} listener 종료 수신 함수
     * @returns {() => void} 멱등적인 등록 해제 함수
     *
     * @ignore
     */
    _addDisposeListener(listener) {
        this.#assertLive();
        if (typeof listener !== 'function') throw new TypeError('종료 리스너는 함수여야 합니다.');
        this.#disposeListeners.add(listener);
        return () => { this.#disposeListeners.delete(listener); };
    }

    /**
     * 편집기를 종료하고 소유 예약·이력·높이 캐시·대기 Promise를 정리합니다.
     * 반복 호출은 무동작입니다.
     */
    dispose() {
        if (this._disposed) return;
        this._disposed = true;
        const disposeListeners = Array.from(this.#disposeListeners);
        this.#disposeListeners.clear();
        for (const listener of disposeListeners) {
            try { listener(); }
            catch (error) { console.error('지표면 편집기 종료 리스너 실행 실패:', error); }
        }
        if (this.#session) this.#dropSession(this.#session);
        const error = abortError('지표면 편집기가 종료되었습니다.');
        for (const pending of this.#pendingApplies) pending.reject(error);
        this.#pendingApplies.clear();
        this.#records.clear();
        this.#orderedRecords = null;
        this.#prepared = new WeakMap();
        this.#listeners.clear();
        this.#snapshotListeners.clear();
        this.#undo = []; this.#redo = []; this.#historyBytes = 0;
        this.#onChange = null;
        // 진행 중인 원본 고도 요청을 취소하고 늦게 도착한 높이가 캐시로 돌아오지 않게 합니다.
        if (this.#heightState) INTERNAL.disposeHeightState(this.#heightState);
        this.#heightState = null;
    }

    /** @returns {UTerrainHeightState} 원본 고도가 연결된 편집기의 평가 상태 */
    #getHeightState() {
        this.#assertLive();
        if (!this.#heightState) throw new Error('높이 평가에는 원본 고도 조회 함수가 필요합니다.');
        return this.#heightState;
    }

    /**
     * 정의·순서·이력을 교체한 후 후속 반영을 알립니다.
     *
     * @param {UTerrainChange['kind']} kind 변경 종류
     * @param {Array<UTerrainEditRecord>} before 제거·교체할 현재 정의
     * @param {Array<UTerrainEditRecord>} after 추가·교체할 다음 정의
     * @param {'record' | 'undo' | 'redo'} historyMode 이력 이동 방식
     * @param {UTerrainEditorSession | null} [session=null] 함께 확정할 세션
     * @returns {UTerrainCommitReceipt} 확정 결과
     */
    #commitRecords(kind, before, after, historyMode, session = null) {
        if (this.#revision >= Number.MAX_SAFE_INTEGER - 1) throw new RangeError('편집 revision 범위를 초과했습니다.');
        const revision = this.#revision + 1;
        const records = new Map(this.#records);
        for (const record of before) records.delete(record.editId);
        const stamped = after.map(candidate => {
            // 미리보기의 사각형 영역은 엔진에서 확정 후에도 재사용합니다.
            const region = candidate.region;
            const record = session && region?.kind === 'rectangles'
                ? {...INTERNAL.copy({...candidate, region: null}), region}
                : INTERNAL.copy(candidate);
            const current = this.#records.get(record.editId);
            record.version = revision;
            record.shapeVersion = current && sameShape(current, record) ? current.shapeVersion : revision;
            return record;
        });
        for (const record of stamped) records.set(record.editId, record);
        assertUniqueRecords(Array.from(records.values()));
        const undo = this.#undo.slice(), redo = this.#redo.slice();
        if (historyMode === 'undo') {
            const entry = undo.pop();
            if (!entry) throw new Error('실행 취소 이력이 없습니다.');
            redo.push(entry);
        } else if (historyMode === 'redo') {
            const entry = redo.pop();
            if (!entry) throw new Error('다시 실행 이력이 없습니다.');
            undo.push(entry);
        } else {
            redo.length = 0;
            const entry = {before: INTERNAL.copy(before), after: INTERNAL.copy(stamped), bytes: 0};
            entry.bytes = JSON.stringify([entry.before, entry.after]).length * 2;
            if (entry.bytes <= this.#historyByteLimit && this.#historyByteLimit > 0) undo.push(entry);
            else undo.length = 0;
        }
        let bytes = undo.reduce((total, entry) => total + entry.bytes, 0) + redo.reduce((total, entry) => total + entry.bytes, 0);
        while (bytes > this.#historyByteLimit && undo.length > 0) bytes -= /** @type {UTerrainHistoryEntry} */ (undo.shift()).bytes;
        let bounds = /** @type {UTerrainBounds | null} */ (session ? session.bounds : null);
        // 이전 미리보기와 확정 범위도 남겨 이동·축소·삭제한 자리를 복원합니다.
        for (const record of before.concat(stamped)) bounds = INTERNAL.unionBounds(bounds, record.bounds);
        const changedIds = new Set(before.concat(stamped).map(record => record.editId));
        const editId = changedIds.size === 1 ? changedIds.values().next().value || null : null;
        const change = /** @type {UTerrainChange} */ ({kind, before: before.length === 1 && changedIds.size === 1 ? before[0] : null,
            after: stamped.length === 1 && changedIds.size === 1 ? stamped[0] : null, bounds, revision, preview: false});
        const appendBase = before.length === 0 && stamped.length === 1 && !this.#records.has(stamped[0].editId)
            && stamped[0].order >= this.#nextOrder
            ? this.#orderedRecords : null;
        // 이후의 수신자 오류는 확정 실패와 구별하여 applied에서 전달합니다.
        if (session) this.#dropSession(session);
        this.#records = records;
        this.#orderedRecords = appendBase ? appendBase.concat(stamped[0]) : null;
        this.#revision = revision;
        for (const record of stamped) this.#nextOrder = Math.max(this.#nextOrder, record.order + 1);
        this.#nextEditId++;
        this.#undo = undo; this.#redo = redo; this.#historyBytes = bytes;
        return {revision, editId, applied: this.#notify(change, this.#snapshot(null, appendBase))};
    }

    /**
     * @param {UTerrainHistoryEntry} entry 조회할 이력
     * @returns {Array<UTerrainEditRecord>} 현재 남은 정의
     */
    #currentRecords(entry) {
        const ids = new Set(entry.before.concat(entry.after).map(record => record.editId));
        return Array.from(ids).map(id => this.#records.get(id)).filter(/** @returns {record is UTerrainEditRecord} */ record => record !== undefined);
    }

    /**
     * @param {UTerrainEditorSession | null} session 포함할 미리보기
     * @param {Array<UTerrainEditRecord> | null} [appendBase=null] 이번 확정 단계를 붙이기 전의 확정 목록
     * @returns {UTerrainSnapshot} 외부 전달 전에 복사할 내부 편집 자료
     */
    #snapshot(session, appendBase = null) {
        const revision = this.#revision;
        const committed = this.#orderedRecords ??= Array.from(this.#records.values()).sort(compareRecords);
        // 내부 스냅샷에만 정렬과 순서 보존 관계를 기록하여 이전 높이 계산을 재사용합니다.
        if (!session) return INTERNAL.trackOrderedSnapshot({revision, records: committed}, committed, null, appendBase);

        const data = this.#prepareSession(session);
        const {id: previewId, version: previewVersion} = session;
        const after = data.after;
        if (data.kind === 'add' && after && after.order >= this.#nextOrder) {
            // 타일과 텍스처가 새 입력만 사용하면 확정 목록을 매번 복사할 필요가 없습니다.
            /** @type {Array<UTerrainEditRecord> | undefined} */
            let ordered;
            return INTERNAL.trackOrderedSnapshot({revision, get records() { return ordered ??= committed.concat(after); },
                previewId, previewVersion}, committed, after);
        }
        const records = new Map(this.#records);
        if (after) records.set(data.editId, after);
        else records.delete(data.editId);
        return {revision, records: Array.from(records.values()).sort(compareRecords), previewId, previewVersion};
    }

    /**
     * @param {UTerrainEditorSession} session 갱신할 세션
     * @param {Array<UTerrainBounds>} rectangles 추가할 사각형
     * @param {boolean} [direct=false] 즉시 미리보기면 추가 전용 목록 사용
     * @returns {{record: UTerrainEditRecord & {region: UTerrainRectanglesRegion}, additions: Array<UTerrainBounds>}} 정규화한 현재 편집과 이번 입력
     */
    #appendSessionRectangles(session, rectangles, direct = false) {
        const current = session.prepared;
        const definition = session.request.definition;
        if ((current.kind !== 'add' && current.kind !== 'update') || !current.after || !definition) {
            throw new TypeError('사각형 추가에는 rectangles 영역의 setHeight 편집 정의가 필요합니다.');
        }
        // 새 사각형만 정규화하여 기존 입력과 그 스냅샷을 보존합니다.
        const {record, additions, changedBounds} = INTERNAL.appendRectangleDefinition(current.after, rectangles, direct);
        const bounds = INTERNAL.unionBounds(current.bounds, changedBounds) ?? current.bounds;
        if (record !== current.after) {
            session.prepared = {...current, after: record, bounds};
            session.request.definition = {...definition, region: record.region};
        }
        session.bounds = INTERNAL.unionBounds(session.bounds, bounds);
        return {record, additions};
    }

    /**
     * 추가 표본으로 최신 미리보기의 독립 배열과 범위를 준비합니다.
     *
     * @param {UTerrainEditorSession} session 최신 입력을 가진 세션
     * @returns {UTerrainPreparedData} 최신 입력의 준비 자료
     */
    #prepareSession(session) {
        if (session.needsPreparation) {
            const current = session.prepared, record = current.after;
            const operation = session.request.definition?.operation;
            const appendBounds = session.smoothAppendBounds;
            let data = current;
            if (appendBounds !== undefined && current.baseRevision === this.#revision
                && current.kind === 'add' && record?.operation.kind === 'brush' && operation?.kind === 'brush') {
                if (appendBounds) {
                    // 세션은 검증된 표본 객체를 변경하지 않으므로 이전 미리보기와 배열만 분리합니다.
                    const bounds = INTERNAL.unionBounds(record.bounds, appendBounds) ?? record.bounds;
                    const after = {...record, bounds, operation: {...record.operation, samples: operation.samples.slice()}};
                    data = {...current, after, bounds};
                    session.smoothAppendBounds = null;
                }
            } else {
                data = this.#prepareChangeData(session.request, current);
                session.smoothAppendBounds = undefined;
            }
            session.prepared = data;
            session.needsPreparation = false;
            // 아직 표시하지 않은 입력까지 세션 전체의 복원 범위에 포함합니다.
            session.bounds = INTERNAL.unionBounds(session.bounds, data.bounds);
        }
        const previewOperation = session.prepared.after?.operation;
        if (previewOperation?.kind === 'brush' && !this.#brushPreviewAppends.has(previewOperation)) {
            this.#brushPreviewAppends.set(previewOperation, {lineage: this.#brushPreviewLineage, version: session.version});
        }
        return session.prepared;
    }

    /**
     * 같은 프레임과 진행 중인 반영에 중복 미리보기를 예약하지 않습니다.
     *
     * @param {UTerrainEditorSession} session 예약할 세션
     */
    #schedulePreview(session) {
        if (session.running || session.frameId !== null || this._disposed || this.#session !== session) return;
        const action = () => { session.frameId = null; session.frameMode = null; this.#flushPreview(session); };
        if (typeof globalThis.requestAnimationFrame === 'function') {
            session.frameMode = 'frame';
            session.frameId = globalThis.requestAnimationFrame(action);
        } else {
            session.frameMode = 'timer';
            session.frameId = globalThis.setTimeout(action, 0);
        }
    }

    /**
     * 해당 프레임의 최신 입력을 반영하고 포함된 호출자들을 함께 종결합니다.
     * 반영 도중 접수한 입력은 다음 예약에서 처리합니다.
     *
     * @param {UTerrainEditorSession} session 반영할 세션
     */
    #flushPreview(session) {
        if (this._disposed || this.#session !== session || !session.pending) return;
        session.pending = false;
        session.running = true;
        const waiters = session.queuedWaiters.splice(0);
        /** @type {UTerrainPreparedData} */
        let data;
        try { data = this.#prepareSession(session); }
        catch (error) {
            session.running = false;
            for (const waiter of waiters) {
                session.waiters.delete(waiter);
                waiter.reject(error);
            }
            return;
        }
        const change = /** @type {UTerrainChange} */ ({kind: data.kind, before: data.before, after: data.after,
            bounds: session.bounds || data.bounds, revision: this.#revision, preview: true});
        const finish = (/** @type {boolean} */ success, /** @type {unknown} */ reason) => {
            for (const waiter of waiters) {
                if (!session.waiters.delete(waiter)) continue;
                if (success) waiter.resolve(); else waiter.reject(reason);
            }
            session.running = false;
            if (session.pending && this.#session === session && !this._disposed) this.#schedulePreview(session);
        };
        this.#notify(change, this.#snapshot(session)).then(() => finish(true, null), error => finish(false, error))
            .catch(error => { finish(false, error); if (this.#session === session) this.#dropSession(session); });
    }

    /**
     * 세션의 예약과 미완료 대기를 취소하며 확정 자료는 변경하지 않습니다.
     *
     * @param {UTerrainEditorSession} session 종료할 세션
     */
    #dropSession(session) {
        if (session.frameId !== null) {
            if (session.frameMode === 'frame' && typeof globalThis.cancelAnimationFrame === 'function') globalThis.cancelAnimationFrame(session.frameId);
            else globalThis.clearTimeout(session.frameId);
        }
        session.frameId = null; session.frameMode = null;
        const error = abortError('편집 세션의 미리보기가 종료되었습니다.');
        for (const waiter of session.waiters) waiter.reject(error);
        session.waiters.clear(); session.queuedWaiters = [];
        // 종료한 획의 계산 재사용 자료만 비우고 과거 snapshot의 조회 자료는 보존합니다.
        if (this.#heightState) INTERNAL.forgetHeightCompilation(this.#heightState, session.id);
        if (this.#session === session) this.#session = null;
    }

    /**
     * 수신자를 모두 호출하고 후속 오류를 하나의 대기로 전달합니다.
     *
     * @param {UTerrainChange} change 변경 내용
     * @param {UTerrainSnapshot} snapshot 반영할 자료
     * @param {ReadonlyArray<UTerrainBounds>} [directRectangles] 즉시 표시할 새 사각형
     * @returns {Promise<void>} 모든 수신자의 완료
     */
    #notify(change, snapshot, directRectangles) {
        const pending = makeWaiter();
        this.#pendingApplies.add(pending);
        const callbacks = Array.from(this.#snapshotListeners, callback => ({callback, shared: true}));
        if (this.#onChange) callbacks.unshift({callback: this.#onChange, shared: false});
        for (const [callback, includePreview] of this.#listeners) {
            if (!change.preview || includePreview) callbacks.push({callback, shared: false});
        }
        const results = /** @type {Array<Promise<void>>} */ ([]);
        this.#notifying = true;
        try {
            for (const {callback, shared} of callbacks) {
                if (this._disposed) break;
                try {
                    // 공개 수신자가 자료를 수정해도 편집기와 다른 수신자의 입력에 영향이 없습니다.
                    results.push(Promise.resolve(shared ? callback(change, snapshot, directRectangles)
                        : callback(INTERNAL.copy(change), INTERNAL.copy(snapshot))));
                } catch (error) { results.push(Promise.reject(error)); }
            }
        } finally { this.#notifying = false; }
        Promise.allSettled(results).then(outcomes => {
            if (!this.#pendingApplies.delete(pending)) return;
            const errors = outcomes.filter(/** @returns {result is PromiseRejectedResult} */ result => result.status === 'rejected').map(result => result.reason);
            if (errors.length === 0) pending.resolve();
            else pending.reject(errors.length === 1 ? errors[0] : new AggregateError(errors, '지표면 변경의 후속 반영이 실패했습니다.'));
        }).catch(error => { if (this.#pendingApplies.delete(pending)) pending.reject(error); });
        return pending.promise;
    }

    /**
     * @param {UTerrainPreparedChange} prepared 준비 객체
     * @returns {UTerrainPreparedData} 소유 준비 자료
     */
    #readPrepared(prepared) {
        this.#assertLive();
        const data = prepared && typeof prepared === 'object' ? this.#prepared.get(prepared) : undefined;
        if (!data) throw new Error('현재 편집기가 발급한 미사용 준비 객체가 아닙니다.');
        if (data.baseRevision !== this.#revision) throw new Error('준비 이후 편집이 바뀌었습니다. 변경을 다시 준비하십시오.');
        return data;
    }

    /**
     * @param {string} sessionId 세션 식별자
     * @returns {UTerrainEditorSession} 현재 세션
     */
    #readSession(sessionId) {
        const session = this.#session;
        if (!session || session.id !== sessionId) throw new Error('현재 편집 세션을 찾을 수 없습니다.');
        if (session.baseRevision !== this.#revision) throw new Error('편집 세션의 기준 revision이 바뀌었습니다.');
        return session;
    }

    #assertLive() { if (this._disposed) throw abortError('종료된 지표면 편집기는 사용할 수 없습니다.'); }
    #assertWritable() {
        this.#assertLive();
        if (this.#notifying) throw new Error('변경 알림 안에서 동기 편집을 다시 시작할 수 없습니다.');
    }
}

/**
 * @param {UTerrainEditRecord} first 첫 레코드
 * @param {UTerrainEditRecord} second 둘째 레코드
 * @returns {number} 우선순위 비교 결과
 */
function compareRecords(first, second) {
    return first.order - second.order || (first.editId < second.editId ? -1 : first.editId > second.editId ? 1 : 0);
}
/**
 * @param {UTerrainEditRecord} first 이전 정의
 * @param {UTerrainEditRecord} second 다음 정의
 * @returns {boolean} 형상·연산 일치 여부
 */
function sameShape(first, second) { return JSON.stringify([first.region, first.operation]) === JSON.stringify([second.region, second.operation]); }
/** @param {Array<UTerrainEditRecord>} records */
function assertUniqueRecords(records) {
    const ids = /** @type {Set<string>} */ (new Set());
    const names = /** @type {Map<string, Set<string>>} */ (new Map());
    for (const record of records) {
        if (ids.has(record.editId)) throw new Error('저장 자료에 같은 editId가 중복되어 있습니다.');
        ids.add(record.editId);
        let group = names.get(record.ownerId);
        if (!group) { group = new Set(); names.set(record.ownerId, group); }
        if (group.has(record.id)) throw new Error('같은 ownerId 안에 같은 id의 편집이 중복되어 있습니다.');
        group.add(record.id);
    }
}
/**
 * @param {UTerrainEditRecord} record 편집 레코드
 * @returns {UTerrainEditDefinition} 독립 입력 정의
 */
function definitionFromRecord(record) {
    const definition = /** @type {UTerrainEditDefinition} */ ({id: record.id, ownerId: record.ownerId, order: record.order,
        region: record.region, operation: record.operation, textureUrl: record.textureUrl ?? null});
    if (record.legacyOptions !== undefined) definition.legacyOptions = record.legacyOptions;
    return INTERNAL.copy(definition);
}
/** @returns {UTerrainEditorWaiter} */
function makeWaiter() {
    const deferred = /** @type {DeferredPromise<void>} */ (deferredPromise());
    // 기존 void 호환 경로가 receipt를 보관하지 않아도 거절을 방치하지 않습니다.
    deferred.catch(() => {});
    return {promise: deferred, resolve: () => { deferred.resolve(); }, reject: reason => { deferred.reject(reason); }};
}
/**
 * @param {string} message 취소 사유
 * @returns {Error} AbortError 이름의 오류
 */
function abortError(message) { const error = new Error(message); error.name = 'AbortError'; return error; }

export {UTerrainEditor};
