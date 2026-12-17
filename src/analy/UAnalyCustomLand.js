//@ts-check
import {Vector3} from 'three';
import {defined} from "@util/defined";
import {defaultValue} from "@util/defaultValue";
import {UDEF} from "@union3d/core/UDEF";
import {UAnaly} from "@UAnaly";
import {Guid} from "@util/Guid";
import {CustomLand} from "@union3d/analy/CustomLand";
import {UGroup} from "@union3d/core/UGroup";
import {U3dBilboard} from "@union3d/geometry/U3dBilboard";
import {__GError__, __GInfo__, U3dMessage} from "@U3dMessage";
import {UDraw} from "@union3d/draw/UDraw";
import {deferredPromise} from "@util/deferredPromise";
import {ol} from '@union3d/lib/ol/ol-debug.js';
import {INTERNAL} from '@union3d/analy/UAnalyCustomLand.internal';
import {UHeightEditOrderManager} from '@union3d/core/height/UHeightEditOrderManager';
import {UHeightReapplyBatchExecutor} from '@union3d/core/height/UHeightReapplyBatchExecutor';

/**
 * ~extends import('@UAnaly').UAnaly
 *
 * @group analysis
 * @extends {UAnaly}
 *
 * @tutorial {@link https://3d.geon.kr/doc/tutorial-official/customLand.html}
 *
 * @example
 * let analy = app.activeAnalysis('CustomLand');
 */
class UAnalyCustomLand extends UAnaly {
    /** @type {import('@union3d/core/height/UTerrainEditor').UTerrainEditor | null} */
    #terrainEditor = null;
    /** @type {UAnalyCustomLandBrushInput | null} */
    #brushInput = null;
    /** @type {Promise<void>} */
    #brushInputSettling = Promise.resolve();
    /** @type {UAnalyCustomLandDynamicEditInput | null} */
    #dynamicEditInput = null;
    /** @type {Promise<void>} */
    #dynamicEditInputSettling = Promise.resolve();
    /** @type {null | function(): void} */
    #editorUnsubscribe = null;
    /** @type {Map<string, import('@union3d/analy/CustomLand').CustomLand>} */
    #preparedFacades = new Map();
    /** @type {Map<string, {land: import('@union3d/analy/CustomLand').CustomLand, textureUrl: string, record: UTerrainEditRecord, previewVersion: number | null}>} */
    #terrainTextures = new Map();
    /**
     * @type {{clickId: string|null|undefined, dblClickId: string|null|undefined}}
     *
     * @ignore
     */
    #event = {clickId: undefined, dblClickId: undefined};

    /** @type {string} */ name;
    /**
     * @type {number}
     *
     * @ignore
     */ _maxArea;
    /**
     * @type {boolean}
     *
     * @ignore
     */ _endPoint;
    /**
     * @type {Array<{ x: number, y: number }>}
     *
     * @ignore
     */ _pickList;
    /**
     * @type {number}
     *
     * @ignore
     */ _height;
    /**
     * @type {Array<import('@union3d/analy/CustomLand').CustomLand>}
     *
     * @ignore
     */ _customLandList;
    /**
     * @type {string}
     *
     * @ignore
     */ _selectType;
    /**
     * @type {import('three').Object3D | undefined}
     *
     * @ignore
     */ _drawAreaPoi;
    /**
     * @type {Array<import('three').Object3D>}
     *
     * @ignore
     */ _areaPoi;
    /**
     * @type {Array<import('three').Object3D>}
     *
     * @ignore
     */ _guidPoi;
    /**
     * @type {Array<OLFeature>}
     *
     * @ignore
     */ _features;
    /**
     * @type {Record<string, OLFeature | undefined>}
     *
     * @ignore
     */ _topFeature;
    /**
     * @type {OLStyle | CustomLandStyleCO | undefined}
     *
     * @ignore
     */ _style;
    /**
     * @type {OLStyle | undefined}
     *
     * @ignore
     */ _drawStyle;
    /**
     * @type {import('@union3d/draw/UDraw').UDraw | undefined}
     *
     * @ignore
     */ _draw;
    /**
     * @type {import('three').Object3D | undefined}
     *
     * @ignore
     */ _iclineEdit;

    /** @param {UAnalyCustomLandCO} [opt={}] */
    constructor(opt) {
        super();
        opt = opt || {};
        const self = this;
        self._classtype = 'UAnalyCustomLand';
        self.name = defaultValue(opt.name, 'CustomLand');
        self._maxArea = defaultValue(opt.maxarea, 1000000);
        self._endPoint = false;
        self._pickList = [];
        self._height = defaultValue(opt.height, 0);
        self._customLandList = [];
        self._selectType = 'Polygon';
        self._drawAreaPoi = undefined;
        self._areaPoi = [];
        self._guidPoi = [];
        self._poiGroup = new UGroup();
        self._features = [];
        self._topFeature = {};
        self._style = opt.style;
        self._drawStyle = opt.drawStyle;
        self._draw = undefined;
    }

    /**
     * 브러시·동적 편집 입력을 해제하고 앱의 공통 편집기에 편집 지형과 획의 텍스처를 연결합니다.
     *
     * @override
     *
     * @param {import('@U3dApp').U3dApp} app 연결할 앱
     */
    setApp(app) {
        this.setBrushInput(null);
        this.setDynamicEditInput(null);
        this.#editorUnsubscribe?.();
        this.#editorUnsubscribe = null;
        if (this._app && this._app !== app) {
            this.#syncTerrainProjection({revision: 0, records: []});
            this.#syncTerrainTextures({revision: 0, records: []});
            for (const land of this.#preparedFacades.values()) land.dispose();
            this.#preparedFacades.clear();
        }
        this.#terrainEditor = null;
        UAnaly.prototype.setApp.call(this, app);
        if (typeof app.getTerrainEditor === 'function') {
            // 앱의 공통 지형 편집기를 가져옵니다. 편집기가 없으면 앱이 생성합니다.
            this.#terrainEditor = app.getTerrainEditor();
            let projectionOwner = /** @type {string | null} */ (null);
            let textureOwner = /** @type {string | null} */ (null);
            let textureDrawArg = this._drawArg;

            // 편집 변경 콜백을 등록하고, 나중에 그 콜백의 구독을 해제할 함수를 받습니다.
            const unsubscribeChange = this.#terrainEditor._addSnapshotListener((change, snapshot, directRectangles) => {
                // 변경된 편집 상태에 맞춰 기존 편집 객체와 화면 텍스처를 갱신합니다.
                const owner = this.name;
                const drawArg = this._drawArg;
                const {before, after} = change;
                const singleEdit = change.kind !== 'import' && (before !== null || after !== null);
                const textureChange = singleEdit && textureOwner === owner && textureDrawArg === drawArg ? change : null;
                // 호환 객체나 합성 갱신이 실패하면 다음 알림에서 전체 텍스처를 다시 대조합니다.
                textureOwner = null;
                if (!change.preview && (projectionOwner !== owner || !singleEdit
                    || (before?.ownerId === owner && INTERNAL.isLegacyRecord(before))
                    || (after?.ownerId === owner && INTERNAL.isLegacyRecord(after)))) {
                    projectionOwner = null;
                    // 전체 교체, 소유 이름 변경, 직전 목록 갱신 실패에는 호환 목록 전체를 대조합니다.
                    // 단일 편집은 이 분석의 호환 객체에 영향을 줄 때 목록을 갱신합니다.
                    this.#syncTerrainProjection(snapshot);
                    projectionOwner = owner;
                }
                this.#syncTerrainTextures(snapshot, textureChange, directRectangles);
                textureOwner = owner;
                textureDrawArg = drawArg;
            });
            // 편집기가 해제되면 동적 편집 입력과 텍스처 자원을 정리합니다.
            const unsubscribeDispose = this.#terrainEditor._addDisposeListener(() => {
                this.setDynamicEditInput(null);
                this.#syncTerrainTextures({revision: 0, records: []});
            });

            // 앱 연결을 정리할 때 변경 알림과 편집기 해제 알림의 구독을 함께 해제합니다.
            this.#editorUnsubscribe = () => { unsubscribeChange(); unsubscribeDispose(); };

            // 앱을 연결하는 시점의 편집 상태를 읽습니다.
            const snapshot = this.#terrainEditor._getSnapshot();
            // 현재 편집 상태에 맞춰 기존 CustomLand 목록과 공간 인덱스를 갱신합니다.
            this.#syncTerrainProjection(snapshot);
            projectionOwner = this.name;
            // 현재 편집 상태에 맞춰 지도에 표시할 텍스처 자원을 준비하거나 정리합니다.
            this.#syncTerrainTextures(snapshot);
            textureOwner = this.name;
            textureDrawArg = this._drawArg;
        }
    }

    /**
     * 브러시 편집, 실행 취소, 전체 편집 상태 저장에 사용하는 앱의 공통 지형 편집기를 반환합니다.
     *
     * @returns {import('@union3d/core/height/UTerrainEditor').UTerrainEditor} 연결된 공통 편집기
     * @throws {Error} 공통 편집기를 제공하는 앱이 연결되지 않은 경우
     *
     * @example
     * const editor = analy.getTerrainEditor();
     * const session = editor.beginSession({kind: 'add', definition: {
     *   ownerId: analy.name, region: null,
     *   operation: {kind: 'brush', mode: 'raise', radius: 20, strength: 1, samples: [{x: worldX, y: worldY}]}
     * }});
     * await editor.updateSession(session, {appendSamples: [{x: nextWorldX, y: nextWorldY}]});
     * await editor.commitSession(session).applied;
     */
    getTerrainEditor() {
        if (!this.#terrainEditor) throw new Error('공통 지형 편집기를 사용할 수 있는 앱이 연결되지 않았습니다.');
        return this.#terrainEditor;
    }

    /**
     * 마우스·펜 입력으로 지형을 높이거나 낮추거나 주변 높이에 맞춰 다듬는 브러시를 연결합니다.
     * mode·radius·strength·textureUrl을 복사해 보관하며 설정을 바꾸려면 다시 호출합니다.
     * raise·lower는 누른 시간에 따라 적용하고, smooth는 클릭 위치와 드래그 경로에 적용합니다.
     * raise·lower에서 textureUrl을 지정하면 실제로 편집한 획에 이미지를 붙입니다. 'default'는 기본 편집 지형 이미지입니다.
     * 다시 연결하면 진행 중인 획을 취소하고 새 설정으로 입력을 연결합니다.
     * 버튼을 떼면 확정하고 Escape는 취소합니다. null을 전달하면 입력과 커서를 해제하고 현재 획을 취소합니다.
     * 이전 획의 취소가 끝날 때까지 새 획을 시작하지 않으며 종료 반영은 finishBrushInput 또는 cancelBrushInput으로 기다립니다.
     *
     * @param {UAnalyCustomLandBrushInputOptions | null} options 입력 설정 또는 해제
     * @throws {Error} 앱 또는 브러시에 사용할 캔버스가 연결되지 않은 경우
     * @throws {TypeError} 입력 옵션·브러시 모드·텍스처 URL 또는 분석 이름이 올바르지 않은 경우
     * @throws {RangeError} 반경·강도가 양수 유한값이 아니거나 smooth 강도가 1보다 큰 경우
     *
     * @example
     * analy.setBrushInput({mode: 'raise', radius: 20, strength: 1, textureUrl: 'default'});
     */
    setBrushInput(options) {
        if (options !== null) {
            if (!this._app) throw new Error('브러시를 사용할 앱이 연결되지 않았습니다.');
            if (!options || typeof options !== 'object' || !['raise', 'lower', 'smooth'].includes(options.mode)) {
                throw new TypeError('브러시 모드는 raise, lower, smooth 중 하나여야 합니다.');
            }
            if (!Number.isFinite(options.radius) || options.radius <= 0
                || !Number.isFinite(options.strength) || options.strength <= 0) {
                throw new RangeError('브러시 반경과 강도는 0보다 큰 유한한 숫자여야 합니다.');
            }
            if (options.mode === 'smooth' && options.strength > 1) {
                throw new RangeError('다듬기 강도는 1 이하여야 합니다.');
            }
            if (options.textureUrl !== undefined && (typeof options.textureUrl !== 'string' || !options.textureUrl.trim())) {
                throw new TypeError('브러시 텍스처 URL은 비어 있지 않은 문자열이어야 합니다.');
            }
        }
        const previous = this.#brushInput;
        if (previous) {
            const cancellation = previous.cancel();
            previous.dispose();
            this.#brushInput = null;
            const settling = Promise.all([this.#brushInputSettling, cancellation]).then(() => {});
            this.#brushInputSettling = settling;
            // 실패는 기존 입력의 오류 처리와 종료 대기 호출에 전달하고 이후 입력까지 고정하지 않습니다.
            void settling.catch(() => {}).then(() => {
                if (this.#brushInputSettling === settling) this.#brushInputSettling = Promise.resolve();
            });
        }
        if (options !== null) {
            this.stopDraw();
            this.#brushInput = this.#createBrushInput(options, this.#brushInputSettling);
        }
    }

    /**
     * 현재 브러시 획의 입력을 즉시 멈추고 남은 표본을 확정합니다.
     *
     * @returns {Promise<void>} 획의 확정 또는 이전 입력의 종료 반영 완료
     */
    finishBrushInput() {
        return this.#brushInput ? this.#brushInput.finish() : this.#brushInputSettling;
    }

    /**
     * 현재 브러시 획의 입력을 즉시 멈추고 획 시작 전 표면으로 복원합니다.
     *
     * @returns {Promise<void>} 획의 취소 또는 이전 입력의 종료 반영 완료
     */
    cancelBrushInput() {
        return this.#brushInput ? this.#brushInput.cancel() : this.#brushInputSettling;
    }

    /**
     * 드래그한 영역을 목표 높이로 바꾸는 동적 편집 입력을 연결합니다.
     * 입력을 시작할 때 읽은 설정을 한 획에 적용하고, 버튼을 놓으면 편집 한 건으로 확정합니다.
     * null을 전달하거나 입력을 다시 연결하면 진행 중인 획을 취소하고 기존 리스너를 해제합니다.
     *
     * @param {UAnalyCustomLandDynamicEditInputOptions | null} options 입력 설정 또는 해제
     * @throws {Error} 앱·공통 편집기·지도 캔버스가 연결되지 않은 경우
     * @throws {TypeError} 입력 옵션 또는 분석 이름이 올바르지 않은 경우
     */
    setDynamicEditInput(options) {
        const app = this._app;
        if (options !== null) {
            if (!app) throw new Error('동적 편집을 사용할 앱이 연결되지 않았습니다.');
            if (!options || typeof options !== 'object' || typeof options.isEnabled !== 'function'
                || typeof options.readSettings !== 'function' || typeof options.onError !== 'function') {
                throw new TypeError('동적 편집에는 활성 여부, 설정 조회 및 오류 처리 함수가 필요합니다.');
            }
            if (typeof this.name !== 'string' || this.name.length === 0) {
                throw new TypeError('동적 편집의 소유 분석 이름이 필요합니다.');
            }
        }

        const previous = this.#dynamicEditInput;
        if (previous) {
            this.#dynamicEditInput = null;
            const settling = previous.dispose();
            this.#dynamicEditInputSettling = settling;
            void settling.catch(error => console.error('동적 편집 입력 해제 실패:', error)).then(() => {
                if (this.#dynamicEditInputSettling === settling) this.#dynamicEditInputSettling = Promise.resolve();
            });
        }
        if (options !== null && app) {
            this.#dynamicEditInput = INTERNAL.createDynamicEditInput(
                app, this.getTerrainEditor(), this.name, options, this.#dynamicEditInputSettling);
        }
    }

    /**
     * 현재 동적 편집 획의 입력을 즉시 멈추고 확정 또는 취소 반영을 기다립니다.
     *
     * @param {boolean} [cancel=false] 획을 취소하고 편집 시작 전 지형을 복원할지 여부
     * @returns {Promise<void>} 획 또는 이전 입력의 종료 반영 완료
     */
    finishDynamicEditInput(cancel = false) {
        return this.#dynamicEditInput ? this.#dynamicEditInput.finish(cancel) : this.#dynamicEditInputSettling;
    }

    /**
     * 브러시 입력을 해제하고 영역 그리기를 활성화합니다.
     *
     * @override
     */
    active() {
        this.setBrushInput(null);
        UAnaly.prototype.active.call(this);
        const self = this;
        self.addDefaultEvent();
        if (!self._app) return;
        self._app._sceneComment.add(/** @type {import("@UGroup").UGroup} */ (self._poiGroup));
    }

    /**
     * 브러시 입력을 해제하고 영역 그리기를 비활성화합니다.
     *
     * @override
     */
    deactive() {
        this.setBrushInput(null);
        if (!this._isActive) return;
        UAnaly.prototype.deactive.call(this);
        this.stopDraw();
    }

    /**
     * @override
     */
    addDefaultEvent() {
        const self = this;
        if (self.#event.clickId !== undefined || self.#event.dblClickId !== undefined) {
            self.stopDraw();
        }
        const app = /** @type {import('@U3dApp').U3dApp} */ self._app;
        if (!app) return;
        app._mode = UDEF.APP_MODE._AVERAGEHEIGHT;
        app.setPolygonMeasureType();
        self.#event.clickId = app.on((/** @type {{EVENT: {CLICK: string, DBLCLICK: string}}} */ (/** @type {unknown} */ (app.constructor))).EVENT.CLICK, this.#click.bind(this));
        self.#event.dblClickId = app.on((/** @type {{EVENT: {CLICK: string, DBLCLICK: string}}} */ (/** @type {unknown} */ (app.constructor))).EVENT.DBLCLICK, this.#dblClick.bind(this));
        app._setDrawCursorActive?.(this, true, 'pencil');
    }

    /**
     * 분석 지역 그리기를 중단하는 함수 <br>
     * 클릭이벤트와 더블클릭 이벤트가 해제되고 그리기중이던 draw feature 들이 삭제됩니다.
     */
    stopDraw() {
        const self = this;
        const app = /** @type {import('@U3dApp').U3dApp} */ self._app;
        if (!app) return;
        app._setDrawCursorActive?.(this, false);
        if (defined(self.#event.clickId)) {
            app.unkey((/** @type {{EVENT: {CLICK: string, DBLCLICK: string}}} */ (/** @type {unknown} */ (app.constructor))).EVENT.CLICK, self.#event.clickId);
            self.#event.clickId = undefined;
        }
        if (defined(self.#event.dblClickId)) {
            app.unkey((/** @type {{EVENT: {CLICK: string, DBLCLICK: string}}} */ (/** @type {unknown} */ (app.constructor))).EVENT.DBLCLICK, self.#event.dblClickId);
            self.#event.dblClickId = undefined;
        }
        this.#clearState();
    }

    /**
     * 편집 순번을 확정한 뒤 앱 편집 집합과 공간 인덱스에 등록합니다.
     *
     * @param {import('@union3d/analy/CustomLand').CustomLand} customLand 등록할 편집 객체
     * @param {number} [sequence] 저장하거나 수정 전에 발급받은 순번(생략하거나 충돌하면 새 순번 발급)
     * @throws {TypeError} 기존 조회 함수를 재정의했거나 다른 공통 편집기에 연결된 객체인 경우
     */
    setCustomLandToApp(customLand, sequence) {
        if (this.#terrainEditor) {
            if (CustomLand.prototype._getFlatOverwriteMode.call(customLand) === null) {
                throw new TypeError('기존 높이·영역·경사 조회 함수를 재정의한 CustomLand는 저장 가능한 공통 편집 정의로 변환할 수 없습니다.');
            }
            if (customLand._terrainEditId) {
                const current = this.#terrainEditor.get(customLand._terrainEditId);
                if (current?.ownerId === this.name && current.id === customLand.id) return;
                throw new TypeError('다른 편집기에 연결된 CustomLand 객체를 다시 등록할 수 없습니다.');
            }
            const definition = {...customLand.getEditDefinition(), ownerId: this.name, ...(sequence === undefined ? {} : {order: sequence})};
            const editId = String(Guid());
            this.#preparedFacades.set(editId, customLand);
            try {
                const receipt = this.#terrainEditor.commitChange(this.#terrainEditor.prepareChange({kind: 'add', editId, definition}));
                customLand._terrainApplied = receipt.applied;
                this.#observeApplied(receipt.applied);
            } catch (error) {
                this.#preparedFacades.delete(editId);
                throw error;
            }
            return;
        }
        const self = this;
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */ (self._drawArg);
        const app = drawArg._app;

        UHeightEditOrderManager.forApp(app).register(self.name, customLand, sequence);
        if (app._editHeightBoxList.has(self.name)) {
            app._editHeightBoxList.get(self.name).add(customLand);
        } else {
            app._editHeightBoxList.set(self.name, new Set([customLand]));
        }
        /** @type {import('three').Box3 | undefined} */
        let box;
        if (customLand.getInclineEdit()) {
            box = customLand.getInclineBox();
        } else {
            box = customLand.getBox();
        }

        if(!defined(box)) return;

        app.getIndexManager().insert(
            box.min.x, box.min.y, box.max.x, box.max.y,
            customLand, new Map(), 'CustomLand'
        );
    }

    areaPoiClear() {
        const self = this;
        const areaPoiList = self._areaPoi;
        if (!areaPoiList || areaPoiList.length === 0) return;
        for (let i = 0; i < areaPoiList.length; i++) {
            const poi = areaPoiList[i];
            UDEF.disposeObject3D(poi);
            self._poiGroup.remove(poi);
        }
        self._areaPoi = [];
    }

    /**
     * 경사도 추가 분석
     * @param {import('three').Object3D} inclineEdit 선택된 모델
     *
     * @ignore
     */
    setInclineEdit(inclineEdit) {
        this._iclineEdit = inclineEdit;
    }

    /**
     * 분석모드 스타일을 설정하는 함수
     * @param {OLStyle | CustomLandStyleCO} style
     *
     * @example
     * let style = new ol.style.Style({ image: ol.style.Circle, fill: ol.style.Fill, stroke: ol.style.Stroke });
     * analy.setStyle(style);
     */
    setStyle(style) {
        this._style = style;
        if (this._draw) this._draw.setStyle(/** @type {OLStyle} */ (/** @type {unknown} */ (style)));
    }

    /**
     * 분석모드 draw 스타일을 설정하는 함수
     * @param {OLStyle} style OpenLayers 스타일 객체
     *
     * @example
     * let style = new ol.style.Style({ image: ol.style.Circle, fill: ol.style.Fill, stroke: ol.style.Stroke });
     * analy.setDrawStyle(style);
     */
    setDrawStyle(style) {
        this._drawStyle = style;
        if (this._draw) this._draw.setDrawStyle(style);
    }

    /**
     * 브러시 입력과 그리기 표시를 해제하고 옵션에 따라 편집 지형을 제거합니다.
     *
     * @override
     *
     * @param {boolean} [useRemoveEditLandAll=true] 분석영역 삭제 여부
     */
    clear(useRemoveEditLandAll) {
        this.setBrushInput(null);
        if (!defined(useRemoveEditLandAll)) useRemoveEditLandAll = true;
        if (useRemoveEditLandAll) this.removeEditLandAll();
        UAnaly.prototype.clear.call(this);
        this.#clearState();
        this.#clearInDrawFeature();
    }

    /**
     * 편집 지형의 GeoVertex 좌표를 반환하는 함수
     * @return {Array<{ x: number, y: number }>} GeoVertex 좌표 리스트
     */
    getGeoVertex() {
        return this._pickList;
    }

    /**
     * 해당 바운딩 박스에 고도 값이 있는지 확인하는 함수
     * @param {import('@union3d/core/UBox3').UBox3} box 바운딩박스
     * @return {boolean}
     */
    checkHeightByLayer(box) {
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */ (this._drawArg);
        const app = drawArg._app;
        const cloneBox = box.clone();
        cloneBox.min.z = 0;
        cloneBox.max.z = 0;
        const layers = app.getHeightLayers();
        for (let i = 0; i < layers.length; i++) {
            const layer = layers[i];
            if (layer.getVisible() === false) continue;
            if (layer.getBoundingBox().intersectsBox(cloneBox)) return true;
        }
        return false;
    }

    /**
     * 생성 파라미터와 적용 순번을 반환합니다.
     *
     * @returns {Array<CustomLandCO & Partial<{ heightEditOrder: number; }>>} 생성 파라미터와 앱 내 우선순위
     * @throws {Error} 브러시 등 기존 저장 형식으로 표현할 수 없는 편집이 이 분석에 포함된 경우. 전체 상태는 getTerrainEditor().exportState()로 저장합니다.
     *
     * @example
     * param {
     *   name: 'customLand1', height: 50, inclineEdit: true, inclineRate: 10,
     *   geoVertex: [{x: 129.154, y: 35.164, z: 15}]
     * }
     */
    getParam() {
        if (this.#terrainEditor) {
            return this.#terrainEditor.list(this.name).map(record => {
                if (!INTERNAL.isLegacyRecord(record)) {
                    throw new Error('브러시 등 공통 편집은 getTerrainEditor().exportState()로 저장하십시오.');
                }
                const land = this.getCustomLand(record.id);
                const options = CustomLand._normalizeGeoVertexOptions(
                    land ? land.getParameter() : /** @type {CustomLandCO} */ (record.legacyOptions));
                return {...options, id: record.id, heightEditOrder: record.order};
            });
        }
        const param = [];
        const manager = this._app ? UHeightEditOrderManager.forApp(this._app) : null;
        for (let i = 0; i < this._customLandList.length; i++) {
            const land = this._customLandList[i];
            const option = land.getParameter();
            const sequence = manager?.getSequence(land);
            if (sequence != null) Object.assign(option, {heightEditOrder: sequence});
            param.push(option);
        }
        return param;
    }

    /**
     * 위경도 외곽선을 가진 기존 저장 형식과 선택적 적용 순번을 복원합니다.
     *
     * @param {Array<CustomLandCO & Partial<{ heightEditOrder: number; }>>} param getParam으로 저장한 편집 지형 생성 옵션과 적용 순번
     *
     * @see CustomLandCO
     */
    setParam(param) {
        if (this.#terrainEditor) {
            for (const option of param) UHeightEditOrderManager.validateSequence(option.heightEditOrder);
            for (const option of param) {
                const input = /** @type {DataOPT & CustomLandCO} */ (option);
                const finalOption = this.#prepareLegacyOptions(input);
                const land = this.#createCustomLand(finalOption, option.heightEditOrder, false, input);
                if (land) this.#observeApplied(land._terrainApplied);
            }
            return;
        }
        for (const option of param) UHeightEditOrderManager.validateSequence(option.heightEditOrder);
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */ (this._drawArg);
        const app = drawArg._app;
        for (let i = 0; i < param.length; i++) {
            const editLandParam = param[i];
            const customLand = new CustomLand(editLandParam);
            this._customLandList.push(customLand);
            this.setCustomLandToApp(customLand, editLandParam.heightEditOrder);
            app.updateHeightLayers(editLandParam.inclineBox || editLandParam.box);
        }
    }

    /**
     * 커스텀 지형을 선택 시 선택 방식을 지정하는 함수 (Polygon OR Box)
     * @param {string} type 선택 방식 `Polygon` | `Box`
     */
    setSelectType(type) {
        if (type === 'Polygon' || type === 'Box') {
            this._selectType = type;
        }
    }

    /**
     * 커스텀 지형의 feature 리스트를 반환하는 함수
     *
     * @override
     * @return {Array<OLFeature>} feature 리스트
     */
    getFeatures() {
        return this._features;
    }

    /**
     * @deprecated  addCustomLand() 메서드를 사용하세요.
     *
     * @param {DataOPT_Input} options
     * @returns {Promise<void>} 추가 완료. 잘못된 입력이나 처리 오류는 거부합니다.
     */
    addEditLand(options) {
        console.warn('UAnalyCustomLand.addEditLand:', '.addEditLand() is deprecated. please use .addCustomLand() method.');
        return this.addCustomLand(options);
    }

    /**
     * @deprecated getCustomLandList() 메서드를 사용하세요.
     */
    getEditLand() {
        console.warn('UAnalyCustomLand.getEditLand:', '.getEditLand() is deprecated. please use getCustomLandList() method.');
        return this.getCustomLandList();
    }

    /**
     * 편집한 지형을 추가하는 기능
     * @param {DataOPT_Input} options
     * @returns {Promise<void>} 추가와 화면 반영 완료. 활성 고도 배치 안에서는 등록 완료이며 최종 반영은 배치 종료가 기다립니다. 잘못된 입력이나 처리 오류는 거부합니다.
     *
     * @example
     * analy.addCustomLand({
     *   id: "editLand",
     *   height: 55,
     *   geoVertex: [{x: 129.154, y: 35.164, z: 15}]
     * });
     */
    addCustomLand(options) {
        const promise = /** @type {DeferredPromise<void>} */ (deferredPromise());
        const self = this;
        try {
            if (!self._draw && self._app) {
                self._draw = new UDraw({style: /** @type {OLStyle | undefined} */ (/** @type {unknown} */ (self._style)), drawStyle: self._drawStyle});
                self._draw.setApp(self._app);
            }
            if (options instanceof Array) {
                const promiseList = /** @type {Array<function>} */ ([]);
                for (let i = 0; i < options.length; i++) {
                    promiseList.push(this.#addCustomLand_.bind(this, options[i]));
                }
                promiseList.reduce((acc, cur) => {
                    return acc.then(() => cur());
                }, Promise.resolve())
                    .then(() => { promise.resolve(); })
                    .catch(promise.reject);
            } else if (options instanceof Object) {
                this.#addCustomLand_(options).then(function () {
                    promise.resolve();
                }).catch(promise.reject);
            } else {
                promise.reject(new TypeError('편집지형 옵션은 객체 또는 객체 배열이어야 합니다.'));
            }
        } catch (e) {
            promise.reject(e);
            U3dMessage.error(self._classtype, 'AddCustomLand 실행 중 오류가 발생 하였습니다.', '2613781');
        }
        return promise;
    }

    /**
     * 기존 편집의 순번을 유지하면서 지형을 수정합니다.
     *
     * @param {string} id 수정할 편집지형 ID
     * @param {DataOPT_Input} option 새 도형과 목표 높이(m)를 담은 편집 옵션
     * @returns {undefined | Promise<void>} 수정과 화면 반영 완료 또는 입력·대상 지형이 없으면 undefined. 활성 고도 배치 안에서는 등록 완료를 반환합니다.
     *
     * @example
     * analy.editCustomLand("editLand", { id: "editLand_update", height: 55, geoVertex: [{x: 129.154, y: 35.164, z: 15}] });
     */
    editCustomLand(id, option) {
        if (!defined(id)) { console.error("id is undefined"); return; }
        if (!defined(option)) { console.error("option is undefined"); return; }
        UHeightEditOrderManager.validateSequence(option.heightEditOrder);
        const self = this;

        const customLand = self.getCustomLand(id);
        if (!customLand) return;
        if (this.#terrainEditor && customLand._terrainEditId) {
            const record = this.#terrainEditor.get(customLand._terrainEditId);
            if (!record) return;
            try {
                const input = /** @type {DataOPT & CustomLandCO} */ ({...option});
                const prepared = this.#prepareLegacyOptions(input, id, undefined, customLand.getCenter());
                const land = this.#createCustomLand(prepared, record.order, false, input, record.editId);
                this.#clearState();
                return land ? this.#legacyApplied(land) : Promise.reject(new Error('편집 지형을 준비하지 못했습니다.'));
            } catch (error) {
                return Promise.reject(error);
            }
        }
        const sequence = self._app ? UHeightEditOrderManager.forApp(self._app).getSequence(customLand) ?? undefined : undefined;
        const oriCenter = /** @type {import('three').Vector3} */ (customLand.getCenter());
        const promise = /** @type {DeferredPromise<void>} */ (deferredPromise());

        if (!self._draw && self._app) {
            self._draw = new UDraw({style: /** @type {OLStyle | undefined} */ (/** @type {unknown} */ (self._style)), drawStyle: self._drawStyle});
            self._draw.setApp(self._app);
        }

        let landOption = self.#setLandOption(option, id);
        if (!defined(landOption)) { promise.reject(); return promise; }

        if (defined(landOption.center)
            && Math.abs(Math.floor(landOption.center.x) - Math.floor(oriCenter.x)) < 4
            && Math.abs(Math.floor(landOption.center.y) - Math.floor(oriCenter.y)) < 4) {
            landOption.center.z = oriCenter.z;
        }

        let inclineOption = /** @type {DataOPT | undefined} */ (landOption);
        if (landOption.inclineEdit) {
            inclineOption = self.#setInclineLandOption(landOption);
            if (!defined(inclineOption)) { promise.reject(); return promise; }
        }

        const finalOption = self.#setDataOption(/** @type {DataOPT} */ (inclineOption));
        if (!finalOption) {
            __GInfo__(self, '편집 영역에 속해있는 HeightLayer를 찾을 수 없습니다.', '*coed=>');
            promise.reject();
            return promise;
        }

        // 새 입력이 모두 준비된 뒤 기존 객체를 바꿔 실패 시 원래 지형이 유지되도록 합니다.
        self.removeEditLandById(id);
        self.#createCustomLand(finalOption, sequence);
        self.#clearState();
        promise.resolve();
        return promise;
    }

    /**
     * 편집된 지형 리스트를 반환하는 함수
     * @return {Array<import('@union3d/analy/CustomLand').CustomLand>}
     */
    getCustomLandList() {
        if (defined(this._customLandList)) return this._customLandList;
        return [];
    }

    /**
     * 편집된 지형정보를 반환하는 함수
     * @param {string} id 편집지형 아이디값
     * @return {import('@union3d/analy/CustomLand').CustomLand | undefined}
     */
    getCustomLand(id) {
        return this._customLandList.find(function (v) { return v.id === id; });
    }

    /** @param {string} id */
    removeEditLandById(id) {
        if (this.#terrainEditor) {
            const record = this.#terrainEditor.list(this.name).find(item => item.id === id);
            if (!record) return;
            const receipt = this.#terrainEditor.commitChange(this.#terrainEditor.prepareChange({kind: 'remove', editId: record.editId}));
            this.#observeApplied(receipt.applied);
            return;
        }
        const self = this;
        const findIndex = self._customLandList.find(function (item) { return item.id === id; });
        if (!findIndex) return;
        self.#removeAppEditListById(findIndex);
        const index = self._customLandList.indexOf(findIndex);
        self._customLandList[index].dispose();
        self._customLandList.splice(index, 1);
        if (self._customLandList.length === 0 && self._draw) {
            self._draw.dispose();
            self._draw = undefined;
        }
    }

    /**
     * 해당 ID에 해당하는 편집된 지형을 초기화 하는 함수
     * @param {string} id 편집된 지형의 id
     */
    removeCustomLandById(id) { return this.removeEditLandById(id); }

    /**
     * 이 분석의 편집 순번과 공간 등록을 해제하고 기존 방식으로 원본 지형을 재적용합니다.
     */
    removeEditLandAll() {
        if (this.#terrainEditor) {
            for (const record of this.#terrainEditor.list(this.name)) {
                const receipt = this.#terrainEditor.commitChange(this.#terrainEditor.prepareChange({kind: 'remove', editId: record.editId}));
                this.#observeApplied(receipt.applied);
            }
            this.#clearDrawFeature();
            this.#clearInDrawFeature();
            return;
        }
        const self = this;
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */ (self._drawArg);
        const app = drawArg._app;

        app._editHeightBoxList.delete(self.name);

        for (let i = 0; i < self._customLandList.length; i++) {
            const editLand = self._customLandList[i];
            UHeightEditOrderManager.forApp(app).remove(editLand);
            /** @type {import('three').Box3 | undefined} */
            let editLandBox;
            if (editLand.getInclineEdit()) {
                editLandBox = editLand.getInclineBox();
            } else {
                editLandBox = editLand.getBox();
            }
            if(!defined(editLandBox)) continue

            app.getIndexManager().remove(
                editLandBox.min.x, editLandBox.min.y, editLandBox.max.x, editLandBox.max.y,
                editLand, 'CustomLand'
            );
            app.updateHeightLayers(editLandBox);
            editLand.dispose();
        }

        self._customLandList = [];
        this.#clearDrawFeature();
        this.#clearInDrawFeature();
    }

    /**
     * 편집된 모든 지형을 초기화하는 함수
     */
    removeCustomLandAll() { return this.removeEditLandAll(); }

    /**
     * 편집지형의 부피를 계산하는 함수
     * @param {string} id 편집지형 아이디값
     * @param {Function | undefined} [progressFunc]
     *
     * @example
     * analy.getVolume('customLand_ID').then(function(land){
     *   var volume = land.volume;
     *   var difference = land.getDifference();
     * });
     */
    getVolume(id, progressFunc) {
        const customLand = this.getCustomLand(id);
        if (!defined(customLand)) return undefined;
        return customLand.getVolume(progressFunc);
    }

    cancelDrawFeature() {
        const self = this;
        if (!self._app) return;
        const app = /** @type {import('@U3dApp').U3dApp} */ (self._app);
        const measureLayer = app._measureLayer;
        if (self._areaPoi && self._areaPoi.length > 0) {
            const lastPoi = self._areaPoi[self._areaPoi.length - 1];
            lastPoi.visible = false;
            UDEF.disposeObject3D(lastPoi);
            self._poiGroup.remove(lastPoi);
            self._areaPoi.splice(self._areaPoi.length - 1, 1);
        }
        if (self._features && self._features.length > 0) {
            measureLayer?.removeFeature(self._features[self._features.length - 1]);
            self._features.splice(self._features.length - 1, 1);
        }
    }

    // ─── Private methods ──────────────────────────────────────────────────────

    /**
     * @param {import('@union3d/event/U3dMouseEvent').U3dMouseEvent} e 이벤트
     *
     * @ignore
     */
    #click(e) {
        const self = this;
        // 종료 더블클릭의 첫 클릭만 외곽선 정점으로 사용합니다.
        if (self._selectType === 'Polygon' && e.origin?.isTrusted === true && e.origin.detail > 1) return;
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */(self._drawArg);
        const app = drawArg._app;
        /** @type {import('three').Vector3 | undefined} */
        let point3d;
        const measureLayer = app._measureLayer;

        const intersects = app.intersectAtPixel(e, true);
        if (intersects.length > 0) {
            const intersect = intersects[0];
            if (isNaN(intersect.point.z) || intersect.point.z < 0)
                intersect.point.z = 0;
            point3d = intersect.point;
        }
        if (!defined(point3d)) {
            if (UDEF.debug) console.info('picking is null');
            return;
        }

        const geo = drawArg.getWorldToGeographic(point3d.x, point3d.y, point3d?.z ?? 0);
        self._pickList.push(geo);

        /** @type {import('@union3d/annotation/UCssBilboard').UCssBilboard | undefined} */
        let guidPoi;
        if (self._selectType === 'Box') {
            const length = self._pickList.length;
            if (length === 1) {
                self.clear();
                self._pickList = [geo];
                guidPoi = U3dBilboard.makeBilboard({position: point3d, text: 'start'});
                self._poiGroup.add(guidPoi);
            } else if (length === 2) {
                // 두 입력점으로 닫힌 편집 외곽선을 만들어 측정과 지형 입력에 함께 사용합니다.
                const boxPolygonPoints = INTERNAL.boxPolygon(self._pickList[0], self._pickList[1]);
                measureLayer.setMeasurePoints(boxPolygonPoints);
                guidPoi = U3dBilboard.makeBilboard({position: point3d, text: 'end'});
                self._poiGroup.add(guidPoi);
                self._pickList = boxPolygonPoints;
            } else {
                self._pickList = [self._pickList[0], self._pickList[1]];
                return;
            }
        } else if (self._selectType === 'Polygon') {
            guidPoi = U3dBilboard.makeBilboard({position: point3d, text: 'click'});
            self._poiGroup.add(guidPoi);
            measureLayer.addMeasurePoint(geo);
        }
        if (defined(guidPoi)) {
            self._guidPoi.push(guidPoi);
            app._setDrawCursorActive?.(this, true, 'pencil');
        }

        const msize = drawArg.getMeasureArea();
        const pos = drawArg.getTextPositionToMeasureArea();
        if (defined(pos)) {
            const world = drawArg.getGeographicToWorld(pos.x, pos.y);
            let text;
            // 제곱미터로 측정한 면적을 제곱킬로미터로 환산해 안내합니다.
            if (defined(msize)) text = INTERNAL.changeUnitToText(msize);
            else text = '0km²';

            let height = app.getRenderHeightAtPoint(world, true); //확인됨
            if(!defined(height) || height === UDEF.INVALID || height === UDEF.TERRAIN_NO_DATA)
                height = 0;

            const wpos = new Vector3(world.x, world.y, height);

            if (defined(self._drawAreaPoi)) {
                UDEF.disposeObject3D(self._drawAreaPoi);
                self._poiGroup.remove(self._drawAreaPoi);
                const idx = self._areaPoi.indexOf(self._drawAreaPoi);
                if (idx > -1) self._areaPoi.splice(idx, 1);
            }
            const areaPoi = /** @type {import('@union3d/annotation/UCssBilboard').UCssBilboard} */ (U3dBilboard.makeBilboard({position: wpos, text: text}));
            self._drawAreaPoi = areaPoi;
            self._poiGroup.add(areaPoi);
            self._areaPoi.push(areaPoi);
        }
        if (self._app) self._app._sceneComment.add(self._poiGroup);
        drawArg.setUpdateDate();
    }

    /** @ignore */
    #dblClick() {
        const self = this;
        if (!self._app) return;
        const app = /** @type {import('@U3dApp').U3dApp} */ (self._app);
        if (self._guidPoi.length > 0) {
            app._setDrawCursorActive?.(this, false);
        }
        const feature = app.commitMeasurePoint();
        self._features.push(feature);

        if (feature && feature.getMeasureVectors().length <= 2) {
            app.removeMeasureFeature(feature);
            if (self._drawAreaPoi) {
                UDEF.disposeObject3D(self._drawAreaPoi);
                self._poiGroup.remove(self._drawAreaPoi);
            }
        }
        self._drawAreaPoi = undefined;
        self._endPoint = true;
        this.#clearGuidPoi();
    }

    /** @ignore */
    #clearGuidPoi() {
        const self = this;
        for (let i = 0; i < self._guidPoi.length; i++) {
            UDEF.disposeObject3D(self._guidPoi[i]);
            self._poiGroup.remove(self._guidPoi[i]);
        }
        self._guidPoi = [];
    }

    /**
     * 단일 편집의 앱·공간·순번 등록을 해제한 뒤 영향을 받은 고도 타일을 갱신합니다.
     *
     * @param {import('@union3d/analy/CustomLand').CustomLand} findIndex 로컬 목록에서 제거할 편집 지형
     *
     * @ignore
     */
    #removeAppEditListById(findIndex) {
        const self = this;
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */ self._drawArg;
        if(!defined(drawArg)) {
            __GError__(self, 'drawArg not found', '1427723');
            return;
        }
        const app = drawArg._app;
        const index = self._customLandList.indexOf(findIndex);
        if (index < 0) return;

        const customLand = self._customLandList[index];
        UHeightEditOrderManager.forApp(app).remove(customLand);
        if (app._editHeightBoxList.has(self.name)) {
            app._editHeightBoxList.get(self.name).delete(customLand);
            if (app._editHeightBoxList.get(self.name).size === 0) {
                app._editHeightBoxList.delete(self.name);
            }
        }
        let box;
        if (customLand.getInclineEdit()) {
            box = customLand.getInclineBox();
        } else {
            box = customLand.getBox();
        }
        const removeBox = /** @type {import('three').Box3} */(box);
        app.getIndexManager().remove(
            removeBox.min.x, removeBox.min.y, removeBox.max.x, removeBox.max.y,
            customLand, 'CustomLand'
        );
        if (defined(self._draw) && defined(self._topFeature[findIndex.id])) {
            self._draw.removeFeature(/** @type {OLFeature} */ (self._topFeature[findIndex.id]));
            delete self._topFeature[findIndex.id];
            self._topFeature[findIndex.id] = undefined;
        }
        app.updateHeightLayers(box);
    }

    /**
     * @param {DataOPT} opt
     * @param {Array<import('@union3d/3dLayer/U3dHeightXYZLayer').U3dHeightXYZLayer>} [layers]
     * @returns {DataOPT | false}
     *
     * @ignore
     */
    #setDataOption(opt, layers) {
        const option = opt;

        if (!layers) layers = this._drawArg?._app?.getHeightLayers();
        if ((!layers || layers.length === 0) || !option || !option.box) return false;

        // 편집 영역에 맞는 원본 고도 레이어를 선택하고 동일 옵션에 조회 설정을 반영합니다.
        return INTERNAL.selectDataOption(/** @type {DataOPT & {box: import('@union3d/core/UBox3').UBox3}} */ (option), layers);
    }

    /**
     * @param {DataOPT} [options]
     * @param {string} [replacingId] 기존 객체를 교체하는 경우에 허용할 ID
     * @returns {DataOPT | undefined}
     *
     * @ignore
     */
    #setLandOption(options, replacingId) {
        if (!defined(options)) options = {};
        if (!options) return undefined;

        const self = this;
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */ (self._drawArg);
        const app = drawArg._app;
        try {
            if (!defined(options.id)) options.id = String(Guid());

            if (defined(self.getCustomLand(options.id)) && options.id !== replacingId) {
                U3dMessage.error(self._classtype, U3dMessage.CNT.ANALY.EXIST_CUSTOMLAND, '3721954');
                self.cancelDrawFeature();
                return;
            }
            const geoVertex = options.geoVertex === undefined ? options.geoCoordinates : options.geoVertex;
            if (!defined(geoVertex) || !defined(options.height)) return undefined;
            options.geoVertex = geoVertex;

            // 계산에 쓰는 피처를 임시 저장소에 격리하여 준비 실패가 현재 편집 UI를 바꾸지 않게 합니다.
            const pendingOwner = {_draw: self._draw, _topFeature: /** @type {Record<string, OLFeature | undefined>} */ ({}), _classtype: self._classtype};
            const prepared = INTERNAL.prepareLandOption(pendingOwner,
                /** @type {DataOPT & {id: string, geoVertex: Array<GeoPosition>, height: number}} */ (options),
                drawArg, app, size => {
                    if (size.x * size.y > Math.pow(self._maxArea, 2)) {
                        this.dispatchEvent({
                            type: 'error',
                            data: {type: 'Maximum Size', message: '영역이 너무 큽니다.' + self._maxArea.toString() + 'km² 이하로 설정해 주세요.'}
                        });
                        return false;
                    }
                    return true;
                });
            if (prepared) prepared.preparedFeature = pendingOwner._topFeature[options.id];
            return prepared;
        } catch (e) {
            U3dMessage.error(self._classtype, 'LandOption 생성 중 오류가 발생 하였습니다.', '2636045');
            return undefined;
        }
    }

    /**
     * @param {DataOPT} opts
     * @returns {DataOPT | undefined}
     *
     * @ignore
     */
    #setInclineLandOption(opts) {
        if (!defined(opts)) return;
        const options = /** @type {DataOPT & {center: WorldPositionVector3, height: number, geoVertex: Array<GeoPosition>, drawarg: import('@UDrawArg').UDrawArg, geoRingCoordinates: Double_Array<number>}} */ (opts);
        const self = this;
        try {
            if (options.insideError) return;
            if (!defined(self._draw)) return;

            // 경사면에 필요한 좌표·표현 범위·박스를 같은 옵션 원본에 반영합니다.
            return INTERNAL.prepareInclineLandOption(self, options);
        } catch (e) {
            U3dMessage.error(self._classtype, 'InclineLandOption 생성 중 오류가 발생 하였습니다.', '2638663');
            return undefined;
        }
    }

    /**
     * 편집 객체를 만들고 저장 순번 또는 수정 전 순번으로 등록한 후 지형을 다시 적용합니다.
     *
     * @param {DataOPT} options 좌표·박스와 선택적 적용 순번을 준비한 생성 옵션
     * @param {number} [sequence] 수정 전 순번(options.heightEditOrder보다 우선)
     * @param {boolean} [incremental=false] 신규 평탄 편집의 증분 반영 허용 여부
     * @param {CustomLandCO} [legacyInput] 준비 과정에서 외곽선이 바뀌기 전의 편집 입력
     * @param {string} [existingEditId] 교체할 공통 편집 ID
     * @returns {import('@union3d/analy/CustomLand').CustomLand | undefined} 생성한 편집 또는 생성하지 못한 경우 undefined
     *
     * @ignore
     */
    #createCustomLand(options, sequence, incremental = false, legacyInput, existingEditId) {
        if (!defined(options)) return;
        // 편집기가 있으면 ustomLand에서 편집 정의를 만들어 UTerrainEditor에 등록
        if (this.#terrainEditor) {
            const custom = new CustomLand({...options, deferActivation: true}, legacyInput);
            custom._terrainFeature = options.preparedFeature;
            const editId = existingEditId === undefined ? String(Guid()) : existingEditId;

            try {
                const definition = {...custom.getEditDefinition(), ownerId: this.name, ...(sequence === undefined ? {} : {order: sequence})};

                const prepared = this.#terrainEditor.prepareChange({kind: existingEditId === undefined ? 'add' : 'update', editId, definition});
                // 확정 알림에서 준비해 둔 객체를 그대로 등록할 수 있게 먼저 보관합니다.
                this.#preparedFacades.set(editId, custom);
                const receipt = this.#terrainEditor.commitChange(prepared);
                custom._terrainApplied = receipt.applied;
                return custom;
            } catch (error) {
                this.#preparedFacades.delete(editId);
                custom.dispose();
                throw error;
            }
        }
        // 기존 경로
        const self = this;
        /** @type {import('@union3d/analy/CustomLand').CustomLand | undefined} */
        let custom;
        try {
            const drawArg = /** @type {import('@UDrawArg').UDrawArg} */ (self._drawArg);
            const app = drawArg._app;
            custom = new CustomLand(options);
            custom._terrainFeature = options.preparedFeature;
            self._customLandList.push(custom);
            self.setCustomLandToApp(custom, sequence === undefined ? options.heightEditOrder : sequence);
            if (incremental && !custom.getInclineEdit() && typeof app._updateHeightLayersForAddition === 'function') {
                app._updateHeightLayersForAddition(custom);
            } else {
                app.updateHeightLayers(options.inclineBox || options.box);
            }
        } catch (e) {
            U3dMessage.error(self._classtype, 'CustomLand 생성 중 오류가 발생 하였습니다.', '2639384');
        }
        return custom;
    }

    /**
     * 추가 옵션의 저장 순번을 검증하고 기존 도형·데이터 준비 경로로 편집 객체를 생성합니다.
     *
     * @param {DataOPT} options 좌표·박스 계산에 사용할 편집 지형 옵션
     *
     * @ignore
     */
    #addCustomLand_(options) {
        if (this.#terrainEditor) {
            try {
                const input = /** @type {DataOPT & CustomLandCO} */ (options);
                const prepared = this.#prepareLegacyOptions(input);
                const land = this.#createCustomLand(prepared, options.heightEditOrder, false, input);
                if (!land) return Promise.reject(new Error('편집 지형을 준비하지 못했습니다.'));
                this.#clearState();
                return this.#legacyApplied(land);
            } catch (error) {
                return Promise.reject(error);
            }
        }
        const self = this;
        const promise = /** @type {DeferredPromise<void>} */ (deferredPromise());
        try {
            UHeightEditOrderManager.validateSequence(options?.heightEditOrder);
            const layers = /** @type {import('@UDrawArg').UDrawArg} */ (self._drawArg)?._app?.getHeightLayers();
            if (!defined(layers) || layers.length === 0) {
                __GInfo__(self, '생성된 HeightLayer가 존재하지 않습니다.', '5123164');
                promise.reject();
                return promise;
            }
            const landOption = self.#setLandOption(options);
            if (!landOption) { promise.reject(); return promise; }

            let inclineOption = /** @type {DataOPT | undefined} */ (landOption);
            if (landOption.inclineEdit) {
                inclineOption = self.#setInclineLandOption(landOption);
                if (!inclineOption) { promise.reject(); return promise; }
            }

            const finalOption = self.#setDataOption(options, layers);
            if (!finalOption) {
                __GInfo__(self, '편집 영역에 속해있는 HeightLayer를 찾을 수 없습니다.', '5136956');
                promise.reject();
                return promise;
            }

            const land = self.#createCustomLand(finalOption, undefined, options.heightEditOrder === undefined);
            if (land) self.#clearState();
            promise.resolve();
        } catch (e) {
            promise.reject();
        }
        return promise;
    }

    /**
     * 기존 객체를 제거하지 않고 도형·경사·원본 조회 설정을 모두 준비합니다.
     *
     * @param {DataOPT & CustomLandCO} input 레거시 입력
     * @param {string} [replacingId] 교체할 기존 ID
     * @param {UTerrainEditRecord} [record] 복원할 확정 정의. 경사 외곽선을 현재 화면에서 재계산하지 않습니다.
     * @param {WorldPositionVector3} [previousCenter] 수정 전 중심. 같은 위치의 경사를 자기 편집 결과로 다시 계산하지 않습니다.
     * @returns {DataOPT} 준비된 런타임 옵션
     */
    #prepareLegacyOptions(input, replacingId, record, previousCenter) {
        UHeightEditOrderManager.validateSequence(input.heightEditOrder);
        const drawArg = this._drawArg;
        if (!this._app || !drawArg) throw new Error('편집 분석에 앱이 연결되지 않았습니다.');
        if (!this._draw) {
            this._draw = new UDraw({style: /** @type {OLStyle | undefined} */ (this._style), drawStyle: this._drawStyle});
            this._draw.setApp(this._app);
        }
        const normalized = CustomLand._normalizeGeoVertexOptions(input);
        const originalGeoVertex = normalized.geoVertex?.map(point => ({x: point.x, y: point.y, z: point.z}))
            || input.vertex?.map(point => drawArg.getWorldToGeographic(point.x, point.y, point.z));
        const options = /** @type {DataOPT} */ ({...normalized, ...(record ? {inclineEdit: false, insideIncline: false} : {}),
            geoVertex: originalGeoVertex});
        if (record && (record.operation.kind === 'setHeight' || record.operation.kind === 'legacySlope')) {
            options.height = record.operation.height;
            const rings = record.operation.kind === 'legacySlope' ? record.operation.flatRings
                : record.region?.kind === 'polygon' ? record.region.rings : null;
            if (!rings) throw new Error('기존 지형 객체로 표현할 수 없는 공통 편집 영역입니다.');
            options.geoVertex = rings[0].map(point => drawArg.getWorldToGeographic(point.x, point.y));
        }
        const land = this.#setLandOption(options, replacingId);
        if (!land) throw new Error('편집 영역과 목표 높이를 준비하지 못했습니다.');
        // 저장된 기준 높이를 우선합니다. 기준 높이가 없고 위치가 거의 같으면 수정 전 중심 높이를 사용합니다.
        // 이렇게 해야 앞서 바꾼 지형 높이가 사면을 다시 계산할 때 기준에 섞이지 않습니다.
        if (land.center) {
            const referenceZ = record?.legacyOptions?.referenceWorldZ;
            if (typeof referenceZ === 'number' && Number.isFinite(referenceZ)) land.center.z = referenceZ;
            else if (previousCenter && Math.abs(Math.floor(land.center.x) - Math.floor(previousCenter.x)) < 4
                && Math.abs(Math.floor(land.center.y) - Math.floor(previousCenter.y)) < 4) land.center.z = previousCenter.z;
        }
        if (record?.operation.kind === 'legacySlope' && record.region?.kind === 'polygon') {
            land.inclineEdit = true;
            land.insideIncline = input.insideIncline;
            if (land.insideIncline && originalGeoVertex?.length) {
                const {height, flatRings} = record.operation;
                const flatRing = flatRings[0];
                const lastIndex = originalGeoVertex.length - 1;
                const first = originalGeoVertex[0], last = originalGeoVertex[lastIndex];
                // 기록의 링은 폐합점을 생략하므로 같은 월드 좌표 형식에서 평탄부와 비교합니다.
                const originalRingSize = lastIndex > 0 && first.x === last.x && first.y === last.y ? lastIndex : originalGeoVertex.length;
                const hasInnerBoundary = originalRingSize !== flatRing.length || flatRing.some((point, index) => {
                    const original = originalGeoVertex[index];
                    const world = drawArg.getGeographicToWorld(original.x, original.y, height);
                    return world.x !== point.x || world.y !== point.y;
                });
                if (hasInnerBoundary) land.oriVertex = originalGeoVertex.map(point => new Vector3(point.x, point.y));
            }
            land.inclineVertex = record.region.rings[0].map(point => new Vector3(point.x, point.y, 0));
            land.inclineGeoVertex = land.inclineVertex.map(point => drawArg.getWorldToGeographic(point.x, point.y));
            land.inclineBox = Object.assign(
                /** @type {import('@union3d/core/UBox3').UBox3} */ (land.box).clone().setFromPoints(land.inclineVertex),
                {geoVertex: land.inclineVertex});
        } else if (land.inclineEdit) {
            if (!this.#setInclineLandOption(land)) throw new Error('경사 편집 영역을 준비하지 못했습니다.');
        }
        const prepared = this.#setDataOption(land);
        // 저장된 표면 자체는 레이어의 현재 표시 여부와 독립적입니다. 원본이 없으면 체적 조회가 별도로 실패합니다.
        if (!prepared && record) return land;
        if (!prepared) throw new Error('편집 영역을 포함하는 고도 레이어가 없습니다.');
        return prepared;
    }

    /**
     * 확정 편집 정의를 기존 CustomLand 객체 조회와 공간 인덱스에 연결합니다.
     *
     * @param {UTerrainSnapshot} snapshot 확정된 편집 스냅샷
     */
    #syncTerrainProjection(snapshot) {
        const app = this._app;
        if (!app) return;
        const previous = this._customLandList;
        const next = [];
        // 편집이 누적되어도 각 항목에서 전체 목록을 다시 찾지 않도록 조회 자료를 한 번 만듭니다.
        const previousSet = new Set(previous);
        /** @type {Map<string, Map<number, import('@union3d/analy/CustomLand').CustomLand>>} */
        const previousByEditId = new Map();
        for (const land of previous) {
            if (land._terrainEditId === null) continue;
            let versions = previousByEditId.get(land._terrainEditId);
            if (!versions) { versions = new Map(); previousByEditId.set(land._terrainEditId, versions); }
            if (!versions.has(land._terrainEditVersion)) versions.set(land._terrainEditVersion, land);
        }
        /** @type {Map<string, UTerrainEditRecord>} */
        const recordsByEditId = new Map();
        for (const record of snapshot.records) {
            if (record.ownerId !== this.name || !INTERNAL.isLegacyRecord(record)) continue;
            recordsByEditId.set(record.editId, record);
            const current = previousByEditId.get(record.editId)?.get(record.version);
            if (current) { next.push(current); continue; }
            let land = this.#preparedFacades.get(record.editId);
            const preparedMesh = land !== undefined;
            if (!land) {
                const options = this.#prepareLegacyOptions(/** @type {DataOPT & CustomLandCO} */ ({...record.legacyOptions, id: record.id}), record.id, record);
                land = new CustomLand({...options, inclineEdit: false, deferActivation: true});
                land._terrainFeature = options.preparedFeature;
            }
            const facade = land;
            land._bindTerrainEdit(record, parameter => {
                const storedOptions = CustomLand._normalizeGeoVertexOptions(/** @type {CustomLandCO} */ (record.legacyOptions));
                const work = this.editCustomLand(facade.id, /** @type {DataOPT_Input} */ ({...storedOptions, ...facade.getParameter(), ...parameter}));
                if (work) this.#observeApplied(work);
            }, preparedMesh);
            next.push(land);
            this.#preparedFacades.delete(record.editId);
        }
        const manager = UHeightEditOrderManager.forApp(app);
        const nextSet = new Set(next);
        // 교체 목록의 준비가 끝난 뒤 기존 공간 검색과 순서 등록을 해제합니다.
        for (const land of previous) {
            if (nextSet.has(land)) continue;
            const box = land.getInclineEdit() ? land.getInclineBox() : land.getBox();
            if (box) app.getIndexManager()?.remove(box.min.x, box.min.y, box.max.x, box.max.y, land, 'CustomLand');
            manager.remove(land);
            app._editHeightBoxList.get(this.name)?.delete(land);
            delete this._topFeature[land.id];
            land.dispose();
        }
        this._customLandList = next;
        for (const land of next) {
            if (previousSet.has(land)) continue;
            const record = land._terrainEditId === null ? undefined : recordsByEditId.get(land._terrainEditId);
            if (!record) continue;
            manager.register(this.name, land, record.order);
            if (!app._editHeightBoxList.has(this.name)) app._editHeightBoxList.set(this.name, new Set());
            app._editHeightBoxList.get(this.name).add(land);
            const box = land.getInclineEdit() ? land.getInclineBox() : land.getBox();
            if (box) app.getIndexManager()?.insert(box.min.x, box.min.y, box.max.x, box.max.y, land, new Map(), 'CustomLand');
            if (land._terrainFeature) this._topFeature[land.id] = land._terrainFeature;
            land._activateResources();
        }
        if (next.length === 0) app._editHeightBoxList.delete(this.name);
    }

    /**
     * 공통 편집 획의 렌더링 자원을 현재 스냅샷과 맞춥니다.
     * 같은 획의 텍스처는 드래그 중 지형에 임시로 표시할 때부터 확정까지 재사용합니다. URL이 바뀌면 자원을 교체합니다.
     *
     * @param {UTerrainSnapshot} snapshot 확정했거나 획을 그리는 중에 적용할 편집 상태
     * @param {UTerrainChange | null} [change=null] 단일 편집 변경. 전체 동기화에는 null을 사용합니다.
     * @param {ReadonlyArray<UTerrainBounds>} [directRectangles] 현재 획에 새로 들어온 사각형
     */
    #syncTerrainTextures(snapshot, change = null, directRectangles) {
        const drawArg = this._drawArg;
        const editId = change?.after?.editId ?? change?.before?.editId;
        if (editId !== undefined) {
            const record = change?.after;
            const textureUrl = drawArg && record ? this.#resolveTerrainTextureUrl(record) : undefined;
            const current = this.#terrainTextures.get(editId);
            if (current && current.textureUrl !== textureUrl) {
                this.#terrainTextures.delete(editId);
                current.land.dispose();
            }
            if (drawArg && record && textureUrl !== undefined) {
                const previewVersion = record.version > snapshot.revision ? snapshot.previewVersion ?? null : null;
                this.#syncTerrainTextureRecord(drawArg, record, textureUrl, previewVersion, directRectangles);
            }
            return;
        }
        /** @type {Map<string, {record: UTerrainEditRecord, textureUrl: string}>} */
        const records = new Map();
        if (drawArg) {
            for (const record of snapshot.records) {
                const textureUrl = this.#resolveTerrainTextureUrl(record);
                if (textureUrl !== undefined) records.set(record.editId, {record, textureUrl});
            }
        }
        for (const [editId, current] of this.#terrainTextures) {
            if (records.get(editId)?.textureUrl === current.textureUrl) continue;
            this.#terrainTextures.delete(editId);
            current.land.dispose();
        }
        if (!drawArg) return;
        for (const {record, textureUrl} of records.values()) {
            const previewVersion = record.version > snapshot.revision ? snapshot.previewVersion ?? null : null;
            this.#syncTerrainTextureRecord(drawArg, record, textureUrl, previewVersion);
        }
    }

    /**
     * @param {UTerrainEditRecord} record 편집 정의
     * @returns {string | undefined} 이 분석에서 합성할 사각형 또는 시간형 획의 이미지 URL
     */
    #resolveTerrainTextureUrl(record) {
        if (record.ownerId !== this.name) return undefined;
        const {operation} = record;
        if (record.region?.kind === 'rectangles'
            || (operation.kind === 'brush' && operation.samples[0]?.duration !== undefined)) return record.textureUrl;
        return undefined;
    }

    /**
     * 한 편집의 텍스처 자원과 도형을 갱신합니다.
     *
     * @param {import('@UDrawArg').UDrawArg} drawArg 연결된 앱의 그리기 인수
     * @param {UTerrainEditRecord} record 갱신할 정의
     * @param {string} textureUrl 사용할 텍스처 주소
     * @param {number | null} previewVersion 확정 전 획의 갱신 번호. 확정된 편집은 null입니다.
     * @param {ReadonlyArray<UTerrainBounds>} [directRectangles] 이번 입력에서 새로 추가된 사각형
     */
    #syncTerrainTextureRecord(drawArg, record, textureUrl, previewVersion, directRectangles) {
        const {editId, version} = record;
        const current = this.#terrainTextures.get(editId);
        if (current) {
            if (current.record.version === version && current.previewVersion === previewVersion) return;
            // 입력이 새 사각형을 제공하면 그 영역을 사용하고, 그 외에는 기존 정의에서 추가 시작 위치를 찾습니다.
            const appendFrom = directRectangles ? null
                : this.#terrainEditor?._getRectangleAppendStart(current.record.region, record.region) ?? null;
            // 같은 획의 미리보기에서 유지가 확인된 원은 도형 인덱스에 그대로 둡니다.
            const brushAppendFrom = current.previewVersion !== null && previewVersion !== null
                ? this.#terrainEditor?._getBrushAppendStart?.(current.record.operation, record.operation) ?? null
                : null;
            const brushAppend = brushAppendFrom === null ? null : {from: brushAppendFrom, previous: current.record};
            current.land._setTerrainTextureRecord(record, appendFrom, directRectangles, previewVersion !== null, brushAppend);
            current.record = record;
            current.previewVersion = previewVersion;
            return;
        }

        const land = new CustomLand({drawArg, textureUrl, deferActivation: true});
        try {
            land._setTerrainTextureRecord(record, null, directRectangles, previewVersion !== null);
            land._activateResources();
            this.#terrainTextures.set(editId, {land, textureUrl, record, previewVersion});
        } catch (error) {
            land.dispose();
            throw error;
        }
    }

    /**
     * void 형태의 기존 setter·제거 API에서 비동기 반영 실패를 기록합니다.
     *
     * @param {Promise<void>} applied 반영 완료
     */
    #observeApplied(applied) {
        applied.catch(error => U3dMessage.error(this._classtype, `지형 편집 반영 실패: ${String(error)}`, 'terrain-editor-apply'));
    }

    /**
     * 배치 안에서는 등록 완료를 반환하고, 최종 반영 대기는 앱의 배치 종료에 맡깁니다.
     *
     * @param {import('@union3d/analy/CustomLand').CustomLand} land 확정한 편집 객체
     * @returns {Promise<void>} 기존 추가·수정 API의 완료
     */
    #legacyApplied(land) {
        return this._app && UHeightReapplyBatchExecutor.getActive(this._app) !== null ? Promise.resolve() : land._terrainApplied;
    }

    /**
     * 포인터가 지나가는 동안 높이 변화를 지도에 임시로 적용합니다.
     * 획을 확정하면 하나의 편집으로 기록하고 취소하면 획 시작 전 지형을 복원합니다.
     * 브러시 입력을 교체할 때는 앞선 획이 끝난 뒤 새 획을 받습니다.
     *
     * @param {UAnalyCustomLandBrushInputOptions} options 입력 설정과 화면 연결
     * @param {Promise<void>} previousSettling 이전 입력의 비동기 종료
     * @returns {UAnalyCustomLandBrushInput} 분석이 소유할 입력 제어 함수
     */
    #createBrushInput(options, previousSettling) {
        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const ownerId = this.name;
        const {mode, radius, strength, textureUrl, onStatus, createCursor} = options;
        const brushSettings = {mode, radius, strength};
        const isSmooth = mode === 'smooth';
        const brushStyle = {
            raise: {label: '높이기', color: '#60a5fa'},
            lower: {label: '낮추기', color: '#fb923c'},
            smooth: {label: '다듬기', color: '#2dd4bf'}
        }[mode];
        const mapCanvas = app.getDomElement();
        if (!mapCanvas) throw new Error('지형 브러시에 사용할 지도 캔버스가 없습니다.');
        const canvas = mapCanvas;
        if (typeof ownerId !== 'string' || ownerId.length === 0) {
            throw new TypeError('지형 브러시의 소유 분석 이름이 필요합니다.');
        }
        const editor = this.getTerrainEditor();
        const cursor = createCursor ? createCursor() : null;
        try { if (cursor) cursor.setApp(app); }
        catch (error) { if (cursor) cursor.dispose(); throw error; }
        const originalCursor = canvas.style.cursor;
        /**
         * 현재 포인터 입력을 받는 획입니다.
         *
         * @type {UAnalyCustomLandBrushStroke | null}
         */
        let stroke = null;
        /**
         * 입력을 놓은 뒤 확정이나 복원 반영을 기다리는 획입니다. 이 획이 끝나야 다음 획을 시작합니다.
         *
         * @type {UAnalyCustomLandBrushStroke | null}
         */
        let ending = null;
        let settling = previousSettling;
        let waitingForPrevious = true;
        /** @type {number | null} */
        let frame = null;
        let disposed = false;

        /**
         * 활성 입력의 진행 상태를 사용자에게 알립니다.
         *
         * @param {string} message 상태 안내 문구
         */
        function status(message) {
            if (!disposed && onStatus) onStatus(message);
        }

        /**
         * 입력이나 반영 실패의 원인을 기록하고 현재 입력의 상태 안내에 표시합니다.
         *
         * @param {unknown} error 보고할 오류
         */
        function reportError(error) {
            console.error('지형 브러시 반영 실패:', error);
            status('브러시 실패: ' + (error instanceof Error ? error.message : String(error)));
        }

        // 이전 입력의 취소가 끝나야 같은 편집기에 새 획을 시작할 수 있습니다.
        void previousSettling.then(() => {
            waitingForPrevious = false;
            settling = Promise.resolve();
        }, error => {
            waitingForPrevious = false;
            settling = Promise.resolve();
            reportError(error);
        });

        /**
         * 화면 밖이나 지형이 없는 위치에는 표본을 만들지 않습니다.
         *
         * @param {PointerEvent} event 현재 포인터 위치
         * @returns {import('three').Vector3 | null} 지형 교차 위치
         */
        function pick(event) {
            const rect = canvas.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width, y = (event.clientY - rect.top) / rect.height;
            if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) return null;
            return app.closestPointAtPixel({normalizedX: x * 2 - 1, normalizedY: 1 - y * 2}, true, true) || null;
        }

        /**
         * 원형 표시는 지형 도장으로 연결하여 편집한 지표면을 따라 표시합니다.
         *
         * @param {import('three').Vector3 | null} point 현재 지형 위치
         * @param {UAnalyCustomLandBrushSettings | null} settings 활성 설정
         */
        function showCursor(point, settings) {
            canvas.style.cursor = point && settings ? 'crosshair' : originalCursor;
            if (!cursor) return;
            if (!point || !settings) { cursor.setVisible(false); return; }
            // 도장의 원 판정은 투영 XY 반경을 사용하므로 편집기의 지상 반경과 맞춥니다.
            const radius = settings.radius * Math.cosh(point.y / 6378137);
            cursor.update({center: point, radius, color: brushStyle.color});
            cursor.setVisible(true);
        }

        /**
         * 양수인 펜 압력을 사용하고 그 밖의 입력에는 기본 압력 1을 사용합니다.
         *
         * @param {PointerEvent} event 입력 압력을 읽을 포인터
         * @returns {number} 표본에 기록할 압력
         */
        function pressure(event) {
            return event.pointerType === 'pen' && event.pressure > 0 ? event.pressure : 1;
        }

        /**
         * 브러시를 움직이거나 누르는 동안 지도 높이에 반영할 표본을 모읍니다.
         * 높이기·낮추기는 마지막 수집 이후 누른 시간을 이동 구간에 나눕니다. 제자리에 누르고 있는 시간도 표본으로 남깁니다.
         * 다듬기는 위치가 바뀔 때 표본을 추가합니다. 편집기가 이동 경로를 거리 간격에 맞춰 다시 표본화합니다.
         *
         * @param {UAnalyCustomLandBrushStroke} current 입력을 소유한 획
         * @param {number} time 현재 시각(ms)
         * @param {import('three').Vector3} point 새 지형 위치
         * @param {number} nextPressure 새 압력
         */
        function collect(current, time, point, nextPressure) {
            const previous = current.point;
            if (isSmooth) {
                if (point.x !== previous.x || point.y !== previous.y) {
                    current.pending.push({x: point.x, y: point.y, pressure: nextPressure});
                    current.point = point.clone();
                }
                return;
            }
            const duration = Math.max(0, Math.min(0.25, (time - current.time) / 1000));
            // EPSG:3857의 평면 간격을 해당 위도의 지상 거리로 환산합니다.
            const distance = Math.hypot(point.x - previous.x, point.y - previous.y) / Math.cosh(point.y / 6378137);
            const count = Math.max(1, Math.min(256, Math.ceil(distance / (current.settings.radius * 0.25))));
            if (duration > 0) {
                for (let i = 0; i < count; i++) {
                    const t = (i + 0.5) / count;
                    const sample = {x: previous.x + (point.x - previous.x) * t, y: previous.y + (point.y - previous.y) * t,
                        pressure: current.pressure + (nextPressure - current.pressure) * t, duration: duration / count};
                    const last = current.pending[current.pending.length - 1];
                    if (last && last.x === sample.x && last.y === sample.y && last.pressure === sample.pressure) {
                        last.duration = (last.duration === undefined ? 0 : last.duration) + sample.duration;
                    } else current.pending.push(sample);
                }
                current.hasSamples = true;
            }
            current.point = point.clone();
            current.pressure = nextPressure;
            current.time = time;
        }

        /**
         * 수집한 표본을 편집 세션에 전달해 확정 전 지형의 높이를 갱신합니다.
         * 한 번에 한 요청을 처리하며, 반영 중에 들어온 표본은 다음 요청에 담습니다.
         *
         * @param {UAnalyCustomLandBrushStroke} current 반영할 획
         * @param {boolean} [previewStart=false] 세션을 열 때 넣은 첫 표본의 높이 변화를 바로 지도에 표시할지 여부
         * @param {boolean} [useCurrentFrame=false] 표본을 모은 프레임에서 미리보기를 시작할지 여부
         * @returns {Promise<void>} 현재 표본 묶음의 지형 반영 요청 완료
         */
        function submit(current, previewStart = false, useCurrentFrame = false) {
            if (current.applying) return current.applying;
            if ((!previewStart && current.pending.length === 0) || current.error || disposed || editor.isDisposed()) return Promise.resolve();
            const samples = current.pending;
            // 이미 제출한 표본과 다음에 들어올 입력이 섞이지 않도록 대기 배열을 분리합니다.
            current.pending = [];
            const applied = useCurrentFrame ? editor._previewBrushSession(current.id, samples)
                : editor.updateSession(current.id, {appendSamples: samples});
            current.applying = applied.catch(error => {
                current.error = error;
                if (stroke === current) void endStroke(true).catch(reportError);
            }).finally(() => { current.applying = null; });
            return current.applying;
        }

        /**
         * 획을 그리는 동안 프레임마다 모아 둔 표본을 지형에 반영하도록 요청합니다.
         * 높이기·낮추기는 포인터가 멈춰도 누른 시간을 표본으로 남깁니다. 다듬기는 이동 중에 모은 위치 표본을 사용합니다.
         * 입력·앱·편집기가 해제되거나 처리 중 오류가 나면 획을 취소합니다.
         *
         * @param {number} time 브라우저가 전달한 애니메이션 프레임 시각(ms)
         */
        function tick(time) {
            frame = null;
            if (!stroke) return;
            if (disposed || app.isDisposed() || editor.isDisposed()) { void endStroke(true).catch(reportError); return; }
            try {
                if (!isSmooth && time - stroke.time >= 1000 / 30) {
                    collect(stroke, time, stroke.point, stroke.pressure);
                }
                // 높이기·낮추기는 표본을 모은 프레임에서 반영을 시작해 다음 프레임 예약을 겹치지 않습니다.
                void submit(stroke, false, !isSmooth);
                frame = requestAnimationFrame(tick);
            } catch (error) {
                reportError(error);
                void endStroke(true).catch(reportError);
            }
        }

        /**
         * 지형 브러시로 그린 한 획을 끝냅니다.
         * 카메라 조작을 복원하고 포인터 캡처를 즉시 해제한 뒤, 진행 중인 지형 갱신이 끝날 때까지 기다립니다.
         * 확정할 때는 남은 표본까지 반영한 뒤 한 획을 편집 한 건으로 기록합니다.
         * 취소하거나 유효한 표본이 없으면 획 시작 전 지형을 복원합니다.
         *
         * @param {boolean} cancel 취소 요청이면 true, 확정 요청이면 false
         * @returns {Promise<void>} 진행 중인 종료를 포함한 확정 또는 복원 반영 완료
         */
        function endStroke(cancel) {
            if (!stroke) {
                if (cancel && ending && !ending.committed) ending.cancelled = true;
                showCursor(null, null);
                return settling;
            }
            const current = stroke;
            // 높이기·낮추기는 획이 끝나는 시점까지 누른 시간도 마지막 표본에 포함합니다.
            if (!isSmooth && !cancel && !current.error) collect(current, performance.now(), current.point, current.pressure);
            current.cancelled = cancel;
            // 포인터 캡처를 풀 때 발생하는 이벤트가 같은 획을 다시 종료하지 않도록 진행 상태를 먼저 비웁니다.
            stroke = null;
            ending = current;
            if (frame !== null) cancelAnimationFrame(frame);
            frame = null;
            if (current.control && current.controlEnabled !== undefined) current.control.enabled = current.controlEnabled;
            if (canvas.hasPointerCapture(current.pointerId)) canvas.releasePointerCapture(current.pointerId);
            showCursor(null, null);
            settling = (async () => {
                let closed = false;
                try {
                    if (current.applying) await current.applying;
                    while (!current.cancelled && !disposed && !app.isDisposed() && !editor.isDisposed()
                        && !current.error && current.pending.length > 0) {
                        await submit(current);
                    }
                    if (editor.isDisposed()) return;
                    if (current.cancelled || disposed || app.isDisposed() || current.error || !current.hasSamples) {
                        const cancellation = editor.cancelSession(current.id);
                        closed = true;
                        await cancellation;
                        if (current.error) throw current.error;
                        status('브러시 획을 취소했습니다.');
                    } else {
                        const receipt = editor.commitSession(current.id);
                        closed = true;
                        current.committed = true;
                        await receipt.applied;
                        status(brushStyle.label + ' 브러시 획을 확정했습니다.');
                    }
                } catch (error) {
                    if (!closed && !editor.isDisposed()) {
                        try { await editor.cancelSession(current.id); }
                        catch (cleanupError) { console.error('브러시 미리보기 복원 실패:', cleanupError); }
                    }
                    throw error;
                } finally {
                    ending = null;
                    // 종료한 요청의 실패를 다음 초기화·불러오기 작업까지 계속 전달하지 않습니다.
                    settling = Promise.resolve();
                }
            })();
            return settling;
        }

        /**
         * 이전 획의 반영이 끝난 뒤, 주 포인터의 왼쪽 버튼 입력이 지형에 닿으면 새 브러시 획을 시작합니다.
         * 시작 시점의 설정을 획에 고정하고 첫 좌표와 압력을 편집 세션에 담습니다.
         * 드래그 중 지도가 움직이지 않도록 카메라 조작을 잠급니다. 포인터를 캡처해 캔버스를 벗어날 때도 획을 정리할 수 있게 합니다.
         *
         * @param {PointerEvent} event 캔버스에서 브러시 획을 시작하는 포인터 입력
         */
        function onPointerDown(event) {
            if (disposed || app.isDisposed() || event.button !== 0 || !event.isPrimary || stroke) return;
            try {
                const settings = {...brushSettings};
                event.preventDefault();
                event.stopImmediatePropagation();
                if (waitingForPrevious || ending) { status('이전 브러시 획의 반영을 기다리고 있습니다.'); return; }
                const point = pick(event);
                if (!point) { status('브러시를 적용할 지형이 없습니다.'); return; }
                const firstSample = {x: point.x, y: point.y, pressure: pressure(event)};
                // 높이기·낮추기는 누른 시간에 비례하므로 첫 좌표는 경과 시간 0인 시작점으로 등록합니다.
                const id = editor.beginSession({kind: 'add', definition: {
                    ownerId, region: null, textureUrl: isSmooth ? undefined : textureUrl,
                    operation: {kind: 'brush', mode: settings.mode, radius: settings.radius, strength: settings.strength, softness: 1,
                        samples: [isSmooth ? firstSample : {...firstSample, duration: 0}]}}});
                const control = app.getMapControl();
                stroke = {id, pointerId: event.pointerId, settings, point: point.clone(), pressure: firstSample.pressure, time: performance.now(),
                    pending: [], applying: null, error: null, hasSamples: isSmooth, cancelled: false, committed: false,
                    control, controlEnabled: control?.enabled};
                if (control) { control.stopFly(); control.enabled = false; }
                canvas.setPointerCapture(event.pointerId);
                showCursor(point, settings);
                status(brushStyle.label + ' 적용 중 · 버튼을 떼면 확정 · Esc로 취소');
                if (!stroke) return;
                if (isSmooth) void submit(stroke, true);
                frame = requestAnimationFrame(tick);
            } catch (error) {
                reportError(error);
                void endStroke(true).catch(reportError);
            }
        }

        /**
         * 획을 그리는 중에는 같은 포인터의 위치와 압력을 수집합니다.
         * 왼쪽 버튼이 놓였거나 포인터 아래에 지형이 없으면 현재 획을 끝냅니다. 진행 중인 획이 없으면 브러시 위치 표시만 갱신합니다.
         *
         * @param {PointerEvent} event 포인터 이동 입력
         */
        function onPointerMove(event) {
            if (disposed || app.isDisposed()) return;
            if (stroke && event.pointerId !== stroke.pointerId) return;
            try {
                const settings = stroke ? stroke.settings : brushSettings;
                const point = pick(event);
                if (stroke) {
                    if (!(event.buttons & 1) || !point) { void endStroke(false).catch(reportError); return; }
                    collect(stroke, performance.now(), point, pressure(event));
                    event.preventDefault();
                    event.stopImmediatePropagation();
                }
                showCursor(point, settings);
            } catch (error) {
                reportError(error);
                void endStroke(true).catch(reportError);
            }
        }

        /**
         * 획을 시작한 포인터의 왼쪽 버튼이 놓이면 확정을 요청합니다.
         *
         * @param {PointerEvent} event 포인터 버튼 해제 입력
         */
        function onPointerUp(event) {
            if (!stroke || event.pointerId !== stroke.pointerId || event.button !== 0) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            void endStroke(false).catch(reportError);
        }

        /**
         * 획을 시작한 포인터가 취소되거나 캡처를 잃으면 획 시작 전 지형을 복원하도록 요청합니다.
         *
         * @param {PointerEvent} event 포인터 취소 또는 캡처 해제 입력
         */
        function onPointerCancel(event) {
            if (stroke && event.pointerId === stroke.pointerId) void endStroke(true).catch(reportError);
        }

        /** 포커스를 잃으면 버튼 해제를 놓칠 수 있으므로 모은 획의 확정을 요청합니다. */
        function onBlur() { void endStroke(false).catch(reportError); }

        /** 탭이 숨겨지면 포커스가 풀릴 때와 같은 경로로 획을 마감합니다. */
        function onVisibility() { if (document.hidden) onBlur(); }

        /** 진행 중인 획이 없을 때는 캔버스를 벗어난 커서의 브러시 표시를 숨깁니다. */
        function onPointerLeave() { if (!stroke) showCursor(null, null); }

        /**
         * 진행 중인 획에서 Escape를 누르면 획 시작 전 지형을 복원하도록 요청합니다.
         *
         * @param {KeyboardEvent} event 키 입력
         */
        function onKeyDown(event) {
            if (event.key === 'Escape' && stroke) { event.preventDefault(); void endStroke(true).catch(reportError); }
        }

        canvas.addEventListener('pointerdown', onPointerDown, true);
        canvas.addEventListener('pointermove', onPointerMove, true);
        canvas.addEventListener('pointerleave', onPointerLeave);
        canvas.addEventListener('lostpointercapture', onPointerCancel);
        window.addEventListener('pointerup', onPointerUp, true);
        window.addEventListener('pointercancel', onPointerCancel, true);
        window.addEventListener('blur', onBlur);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('keydown', onKeyDown, true);

        return {
            finish: () => endStroke(false),
            cancel: () => endStroke(true),
            dispose() {
                if (disposed) return;
                disposed = true;
                void endStroke(true).catch(reportError);
                canvas.removeEventListener('pointerdown', onPointerDown, true);
                canvas.removeEventListener('pointermove', onPointerMove, true);
                canvas.removeEventListener('pointerleave', onPointerLeave);
                canvas.removeEventListener('lostpointercapture', onPointerCancel);
                window.removeEventListener('pointerup', onPointerUp, true);
                window.removeEventListener('pointercancel', onPointerCancel, true);
                window.removeEventListener('blur', onBlur);
                document.removeEventListener('visibilitychange', onVisibility);
                window.removeEventListener('keydown', onKeyDown, true);
                if (cursor) cursor.dispose();
            }
        };
    }

    /** @ignore */
    #clearDrawFeature() {
        if (!this._app) return;
        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const layer = app._measureLayer;
        if (defined(layer)) {
            layer.clearDrawFeature();
            if (defined(layer) && defined(this._features.length > 0)) {
                for (let i = 0; i < this._features.length; i++) {
                    layer.removeFeature(this._features[i]);
                }
                this._features = [];
            }
        }
    }

    /** @ignore */
    #clearInDrawFeature() {
        if (!defined(this._draw)) return;
        const layer = /** @type {import("@union3d/draw/UDraw").UDraw} */ (this._draw).layer;
        if (!defined(layer)) return;

        let removecount = 0;
        let freshFlag = false;
        const keys = Object.keys(this._topFeature);
        for (let i = 0; i < keys.length; i++) {
            try {
                if (this._draw) this._draw.removeFeature(/** @type {OLFeature} */ (this._topFeature[keys[i]]));
                removecount++;
            } catch (e) {
                console.info('remove error');
            }
        }
        if (removecount > 0) { freshFlag = true; this._topFeature = {}; }
        if (freshFlag) layer.clearDrawFeature();

        if (this._draw) {
            this._draw.dispose();
            this._draw = undefined;
        }
    }

    /** @ignore */
    #clearState() {
        this._endPoint = false;
        this._pickList = [];
        this.#clearDrawFeature();
        if (this._app) this._app.setUpdateDate();
    }
}

// ─── Module-level pure helpers ────────────────────────────────────────────────

/**
 * @param {import('three').ColorRepresentation} fill
 * @param {import('three').ColorRepresentation}stroke
 * @param {number} width
 * @param {number} radius
 *
 * @ignore
 */
function getStyle(fill, stroke, width, radius) {
    const f = getFill(fill);
    const s = getStroke(stroke, width);
    const i = getCircle(f, s, radius);
    return new (/** @type {{style: {Style: (function(new:OLStyle, object))}}} */(ol)).style.Style({image: i, fill: f, stroke: s});
}

/**
 * @param {import('three').ColorRepresentation} color 채움 색
 *
 * @ignore
 */
function getFill(color) { return new (/** @type {{style: {Fill: (function(new:OLFill, object))}}} */(ol)).style.Fill({color: color}); }

/**
 * @param {import('three').ColorRepresentation} color 외곽 색
 * @param {number} width
 *
 * @ignore
 */
function getStroke(color, width) { return new (/** @type {{style: {Stroke: (function(new:OLStroke, object))}}} */(ol)).style.Stroke({color: color, width: width}); }

/**
 * @param {OLFill} fill 채움 스타일
 * @param {OLStroke} stroke 외곽 스타일
 * @param {number} radius
 *
 * @ignore
 */
function getCircle(fill, stroke, radius) { return new (/** @type {{style: {Circle: (function(new:object, object))}}} */(ol)).style.Circle({fill: fill, stroke: stroke, radius: radius}); }


void getStyle;

export {UAnalyCustomLand};
