//@ts-check
import * as THREE from 'three';
import {defaultValue} from '@util/defaultValue';
import {UAnaly} from '@UAnaly';
import {defined} from '@util/defined';
import {URaycaster} from '@URaycaster';
import {UGizmoControls} from '@union3d/mode/UGizmoControls';
import {UGroup} from '@union3d/core/UGroup';
import {U3dRoadExtension} from '@union3d/3dLayer/U3dRoadExtension';
import {deferredPromise} from '@util/deferredPromise';
import {__GError__} from '@U3dMessage';
import {U3dMouseEvent} from '@U3dMouseEvent';
import {normalizeOptionKeys} from '@util/normalizeOptionKeys';
import {INTERNAL} from '@union3d/analy/UAnalyRoad.internal';
const HIGHLIGHT_COLOR = '#fe5f55';

/**
 * @const
 *
 * @type {{NONE: number, CLOSE: number, MAXIMUM_SIZE: number, REDUCE: number}}
 *
 * @ignore
 */
const ROAD_STATE = {NONE: 0, CLOSE: 1, MAXIMUM_SIZE: 2, REDUCE: 3};

// 파일의 차로 수와 표본 간격으로 지나치게 큰 노면 버퍼를 만드는 일을 막습니다.
const MAX_NETWORK_SECTIONS = 100000;

/**
 * ~extends import('@UAnaly').UAnaly <br>
 *
 * 도로 생성·선택·끝점 편집과 교차로·병합 처리를 앱에 연결하는 분석 클래스입니다.
 *
 * @group analysis
 * @extends {UAnaly}
 *
 * @example
 * const roadAnaly = app.getAnalysis('Road');
 * roadAnaly.active();
 * roadAnaly.addRoad(1, 10);
 */
class UAnalyRoad extends UAnaly {
    /**
     * 생성 옵션의 정본 키 목록입니다.
     *
     * @override
     *
     * @ignore
     */
    static OPT_KEYS = [...UAnaly.OPT_KEYS, 'name', 'drawStopLine', 'intersectionMode', 'scale', 'rotation'];

    /**
     * 마우스 이동 등록 키입니다.
     *
     * @type {string | undefined}
     */
    _mouseMoveId;
    /**
     * 연계 벡터 레이어 원본입니다.
     *
     * @type {import('@union3d/3dLayer/U3dVectorLayer').U3dVectorLayer | undefined}
     */
    _layer;
    /**
     * 해제할 앱 입력의 종류·키 목록입니다.
     *
     * @type {Array<{type: string, id: string | null}>}
     */
    _eventKeys;
    /**
     * 선택 도로·편집점 또는 병합 선택 배열 원본입니다.
     *
     * @type {import('@U3dRoadExtension').U3dRoadExtension | import('three').Mesh | Array<import('@U3dRoadExtension').U3dRoadExtension> | undefined}
     */
    _selected;
    /**
     * 선택 직전 머터리얼의 색상과 불투명도를 복원합니다.
     *
     * @type {(() => void) | undefined}
     * @ignore
     */
    #restoreHighlight;
    /**
     * 기즈모 편집 모드입니다.
     *
     * @type {string}
     */
    _editMode;
    /**
     * 이동 기준 구를 만들 때 전달하는 색상입니다.
     *
     * @type {import('three').ColorRepresentation}
     */
    color;
    /**
     * 현재 도로 편집 기즈모입니다.
     *
     * @type {UGizmoControlsEx | undefined}
     */
    _control;
    /**
     * 기즈모가 조작하는 숨김 기준 구입니다.
     *
     * @type {import('three').Mesh | undefined}
     */
    _controlObj;
    /**
     * 기즈모 관련 앱 이벤트 해제 키입니다.
     *
     * @type {string | undefined}
     */
    _controlId;
    /**
     * 입력 중인 도로입니다.
     *
     * @type {import('@U3dRoadExtension').U3dRoadExtension | undefined}
     */
    _road;
    /**
     * 현재 도로 원본 목록입니다.
     *
     * @type {Array<import('@U3dRoadExtension').U3dRoadExtension>}
     */
    _roads;
    /** @type {Map<import('@U3dRoadExtension').U3dRoadExtension, Array<UAnalyRoadJoinEnd>>} */
    #autoConnections = new Map();
    /**
     * 교차 정보 보관용 초기 배열입니다.
     *
     * @type {Array<{line: import('three').Object3D, points: Array<GeoPosition>}>}
     */
    _intersections;
    /**
     * 교차로에 진입하는 차로의 정지선 표시 여부입니다.
     *
     * @type {boolean}
     */
    _isDrawStopLine;
    /** @type {'signal' | 'priority'} */
    #intersectionMode = 'signal';
    // 개별 설정이 없는 도로와 연결부는 같은 분석의 공통 두께 값을 참조합니다.
    #lineWidthScale = {value: 1};
    /**
     * 도로 메시를 연결하는 그룹입니다.
     *
     * @type {import('@union3d/core/UGroup').UGroup}
     */
    _roadGroup;
    /**
     * 병합 그룹 참조입니다.
     *
     * @type {import('@union3d/core/UGroup').UGroup}
     */
    _absorptionGroup;
    /**
     * 차선 그룹 참조입니다.
     *
     * @type {import('@union3d/core/UGroup').UGroup}
     */
    _roadLineGroup;
    /**
     * 생성자에서 초기화하는 도로 색상 보관값입니다.
     *
     * @type {string}
     */
    _roadColor;
    /**
     * 이후 생성할 도로의 차선 수입니다.
     *
     * @type {number}
     */
    _roadLine;
    /**
     * 이후 생성할 도로의 차선당 폭입니다.
     *
     * @type {number}
     */
    _roadWidth;
    /**
     * 이후 생성할 도로의 높이 설정입니다.
     *
     * @type {number}
     */
    _roadHeight;
    /**
     * 생성 옵션의 스케일 원본을 보관하는 상태입니다.
     *
     * @type {import('three').Vector3Like}
     */
    _scale;
    /**
     * 생성 옵션의 회전 원본을 보관하는 상태입니다.
     *
     * @type {import('three').Vector3Like}
     */
    _rotation;
    /**
     * 끝 POI 보관 참조입니다.
     *
     * @type {import('three').Object3D | undefined}
     */
    _endPoi;
    /**
     * 시작 POI 보관 참조입니다.
     *
     * @type {import('three').Object3D | undefined}
     */
    _startPoi;
    /**
     * 진행 도로의 시작·끝 POI 그룹입니다.
     *
     * @override
     *
     * @type {import('@union3d/core/UGroup').UGroup}
     */
    _poiGroup;
    /**
     * 레이어별 상태 보관 객체입니다.
     *
     * @type {Record<string, unknown>}
     */
    _layerMap;
    /**
     * 선택 가능한 편집점 원본 목록입니다.
     *
     * @type {Array<import('three').Object3D>}
     */
    _editPointGroup;
    /**
     * 이후 생성할 도로의 텍스처 주소입니다.
     *
     * @type {string | undefined}
     */
    _roadImageUrl;
    /**
     * 마지막으로 구성한 격자 메시입니다.
     *
     * @type {import('three').Mesh | undefined}
     */
    _grid;

    /**
     * 기즈모에서 놓은 직후 선택 한 번을 억제하는 상태입니다.
     *
     * @type {boolean}
     *
     * @ignore
     */
    _isGizmoMouseUp = false;

    /**
     * 도로 생성·선택·편집 분석의 기본 상태를 구성합니다. <br>
     * 앱은 setApp()으로 연결하며 부모 생성자에는 옵션을 전달하지 않습니다. <br>
     * intersectionMode는 도로망의 공통 방식으로 신호 교차로('signal', 기본값) 또는 비신호 교차로(주도로 우선, 'priority')를 지정합니다. <br>
     * drawStopLine이 false이면 두 방식 모두 정지선을 생략합니다. <br>
     * intersectionMode가 문자열이 아니면 TypeError, 지원하지 않는 문자열이면 RangeError가 발생합니다. <br>
     * scale·rotation은 설정값을 보관하며 이 클래스에서 도로 생성에 추가 적용하지 않습니다.
     *
     * @param {UAnalyRoadCO} [opt={}] 도로 분석 생성 옵션
     */
    constructor(opt = {}) {
        super();
        if (opt) opt = normalizeOptionKeys(opt, new.target);
        this.name = defaultValue(opt.name, 'Road');
        this._mouseMoveId = undefined;
        this._layer = undefined;
        this._eventKeys = [];
        this._selected = undefined;
        this._editMode = 'translate';
        this._control = undefined;
        this._controlObj = undefined;
        this._road = undefined;
        this._roads = [];
        this._intersections = [];
        this._isDrawStopLine = defaultValue(opt.drawStopLine, true);
        if (opt.intersectionMode !== undefined) this.setIntersectionMode(opt.intersectionMode);
        this._roadGroup = new UGroup();
        this._absorptionGroup = new UGroup();
        this._roadLineGroup = new UGroup();
        this._roadGroup.name = "roadMeshGroup";
        this._roadColor = '#000000';
        this._roadLine = 1;
        this._roadWidth = 10;
        this._roadHeight = 10;
        this._scale = defaultValue(opt.scale, {x: 1, y: 1, z: 1});
        this._rotation = defaultValue(opt.rotation, {x: 0, y: 0, z: 0});
        this._endPoi = undefined;
        this._startPoi = undefined;
        this._poiGroup = new UGroup();
        this._layerMap = {};
        this._scene.name = 'analyRoad';
        this._editPointGroup = [];
    }

    /**
     * 도로 분석에 앱과 렌더링 실행 인자를 연결합니다.
     *
     * @override
     *
     * @param {import('@U3dApp').U3dApp} app 연결할 앱
     * @returns {this} 이 분석 객체
     */
    setApp(app) {
        super.setApp(app);
        return this;
    }

    /**
     * 분석을 활성화하고 POI 그룹을 주석 장면에 연결합니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    active() {
        super.active();
        this._sceneComment?.add(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._poiGroup)));
        return this;
    }

    /**
     * 앱 입력과 기즈모를 해제하고 선택·편집점 표시를 정리합니다. <br>
     * 이미 비활성이면 아무 작업 없이 자신을 반환하며 진행 중 도로와 도로 목록은 유지합니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    deactive() {
        if (!this._isActive) return this;
        super.deactive();
        this.#removeEventListener();
        this.#removeGizmo();
        this.clearSelect();
        this._roads.forEach((road) => {
            if (defined(road._editPoints))
                road._editPoints.visible = false;
        });
        (/** @type {import('@U3dApp').U3dApp} */ (this._app)).setUpdateDate();
        return this;
    }

    /**
     * 연계할 벡터 레이어 원본을 저장합니다.
     *
     * @param {import('@union3d/3dLayer/U3dVectorLayer').U3dVectorLayer | undefined} layer 연계 벡터 레이어 원본
     * @returns {this} 이 분석 객체
     */
    setLayer(layer) {
        this._layer = layer;
        return this;
    }

    /**
     * 설정한 벡터 레이어 원본을 반환합니다.
     *
     * @returns {import('@union3d/3dLayer/U3dVectorLayer').U3dVectorLayer | undefined} 설정된 레이어, 없으면 undefined
     */
    getLayer() {
        return this._layer;
    }

    /**
     * 이후 생성할 도로의 텍스처 주소를 저장합니다. <br>
     * 기존 도로의 텍스처는 변경하지 않습니다.
     *
     * @param {string} url 이미지 주소
     * @returns {this} 이 분석 객체
     */
    setRoadImage(url) {
        this._roadImageUrl = url;
        return this;
    }

    /**
     * 현재 도로와 이후 생성하는 도로의 중앙선·차로 구분선·가장자리선·정지선에 적용할 기본 두께를 조절합니다. <br>
     * 도로별로 지정한 배율은 유지하며 개별 설정을 해제하면 이 배율을 적용합니다. <br>
     * 차로 폭과 점선 간격은 유지하며 clearRoad() 후에도 배율을 유지합니다. <br>
     * 숫자가 아니면 TypeError, 유한하지 않거나 범위를 벗어나면 RangeError가 발생합니다.
     *
     * @param {number} scale 0.5 이상 2 이하의 두께 배율. 기본 두께는 1배
     * @returns {this} 이 분석 객체
     */
    setLineWidthScale(scale) {
        if (typeof scale !== 'number') throw new TypeError('차선 두께 배율은 숫자여야 합니다.');
        if (!Number.isFinite(scale) || scale < 0.5 || scale > 2) {
            throw new RangeError('차선 두께 배율은 0.5 이상 2 이하이어야 합니다.');
        }
        if (this.#lineWidthScale.value === scale) return this;
        this.#lineWidthScale.value = scale;
        this._app?.setUpdateDate();
        return this;
    }

    /**
     * 도로별 배율을 지정하지 않은 도로에 적용하는 기본 차선 두께 배율을 반환합니다.
     *
     * @returns {number} 현재 두께 배율. 초기값은 1
     */
    getLineWidthScale() {
        return this.#lineWidthScale.value;
    }

    /**
     * 현재 도로와 이후 생성할 도로의 공통 교차로 방식을 지정합니다. clearRoad() 후에도 유지합니다. <br>
     * 교차하는 두 도로 모두 개별 설정이 없을 때 공통 방식을 사용합니다. 한쪽만 지정하면 그 설정을 따르고 양쪽의 개별 설정이 다르면 신호 방식을 적용합니다. <br>
     * 신호 방식은 모든 진입 차로에, 비신호 방식은 부도로 진입 차로에만 정지선을 표시합니다. <br>
     * 생성 시 drawStopLine을 false로 설정했다면 두 방식 모두 정지선을 생략합니다. <br>
     * T자에서는 이어지는 도로를 우선하고, 양쪽 조건이 같으면 폭이 넓은 도로, 폭까지 같으면 먼저 등록한 도로를 우선합니다. <br>
     * 문자열이 아니면 TypeError, 지원하지 않는 문자열이면 RangeError가 발생합니다.
     *
     * @param {'signal' | 'priority'} mode 신호 교차로('signal') 또는 비신호 교차로(주도로 우선, 'priority')
     * @returns {this} 이 분석 객체
     */
    setIntersectionMode(mode) {
        if (typeof mode !== 'string') throw new TypeError('교차로 방식은 문자열이어야 합니다.');
        if (mode !== 'signal' && mode !== 'priority') {
            throw new RangeError("교차로 방식은 'signal' 또는 'priority'여야 합니다.");
        }
        if (this.#intersectionMode === mode) return this;
        this.#intersectionMode = mode;
        for (const road of this._roads) road._refreshIntersectionMode();
        this._app?.setUpdateDate();
        return this;
    }

    /**
     * 도로망의 공통 교차로 방식을 반환합니다. 특정 교차로의 적용 방식은 해당 도로의 getIntersectionMode(other)로 조회합니다.
     *
     * @returns {'signal' | 'priority'} 공통 교차로 방식. 초기값은 'signal'
     */
    getIntersectionMode() {
        return this.#intersectionMode;
    }

    /**
     * 현재 선택 원본을 반환합니다. <br>
     * 모드에 따라 도로·편집점 메시·병합 선택 배열을 반환합니다.
     *
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | import('three').Mesh | Array<import('@U3dRoadExtension').U3dRoadExtension> | undefined} 선택 원본, 선택 전에는 undefined
     */
    getSelected() {
        return this._selected;
    }

    /**
     * 진행 중 도로를 확정하고 클릭 선택 모드를 전환합니다. <br>
     * 이전 입력·기즈모를 먼저 해제하며 분석 자체를 활성화하지는 않습니다.
     *
     * @param {boolean} active 클릭 선택 모드를 켤지 여부
     * @returns {this} 이 분석 객체
     */
    setSelect(active) {
        this.#removeEventListener();
        this.#removeGizmo();
        this.#finishRoad();
        if (!active) {
            this.clearSelect();
        } else {
            const id = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('click', this.#select.bind(this));
            this._eventKeys.push({type: 'click', id: id});
        }
        return this;
    }

    /**
     * 이전 입력·기즈모를 정리하고 클릭한 도로를 제거하는 모드를 등록합니다.
     *
     * @returns {this} 이 분석 객체
     */
    removeClickedRoad() {
        this.#removeEventListener();
        this.#removeGizmo();
        this.#finishRoad();
        const id = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('click', this.#removeClickedRoadHandler.bind(this));
        this._eventKeys.push({type: 'click', id: id});
        return this;
    }

    /**
     * 부모 정리 후 입력·기즈모·진행 도로·도로 목록·선택을 순서대로 정리합니다. <br>
     * 격자 이미지 자원의 해제까지 수행하는 API는 아닙니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    clear() {
        super.clear();
        this.#removeEventListener();
        this.#removeGizmo();
        this.#finishRoad();
        this.clearRoad();
        this.clearSelect();
        return this;
    }

    /**
     * 현재 선택의 하이라이트를 끄고 선택을 해제합니다. <br>
     * 하이라이트 처리 중 동기 예외가 발생하면 선택 해제에 도달하지 않습니다.
     *
     * @returns {this} 이 분석 객체
     */
    clearSelect() {
        this.#restoreHighlight?.();
        this.#restoreHighlight = undefined;
        this._selected = undefined;
        return this;
    }

    /**
     * 도로와 해당 도로에 접합된 자동·수동 연결부를 분리하고 남은 도로의 끝면과 편집점을 복원합니다. <br>
     * 자동 연결로 잘라 둔 끝점을 되돌리고 교차 영역이 바뀌면 남은 도로의 노면과 차선을 다시 계산합니다. <br>
     * 메시 자원을 직접 dispose하지 않습니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road 대상 도로 원본
     * @returns {this} 이 분석 객체
     */
    removeRoad(road) {
        if (!defined(road)) return this;
        if (road.mesh) this._roadGroup.remove(road.mesh);
        if (this._selected === road || (this._selected instanceof THREE.Mesh && this._selected.parent === road._editPoints)) {
            this.clearSelect();
        }
        if (road._editPoints) {
            this._editPointGroup = this._editPointGroup.filter(point => point.parent !== road._editPoints);
            this._scene.remove(road._editPoints);
        }
        road.removeLabel();
        road.removeNodes();
        road.removeEditPoints();
        const index = this._roads.indexOf(road);
        if (index !== -1) {
            this._roads.splice(index, 1);
            const hadIntersections = road._hasIntersections();
            // 접합 관계는 분리할 때 양쪽에서 사라지므로 연결부와 상대 도로를 먼저 확보합니다.
            const neighbors = this._roads.filter(other => road._isConnectedTo(other));
            road._detachConnections();
            if (!road._isAbsorption) {
                for (const link of neighbors) this.removeRoad(link);
            } else if (!this.#autoConnections.has(road)) {
                for (const other of neighbors) this.#restoreEditPoints(other);
            }
            const restored = this.#restoreAutoEnds(road);
            if (hadIntersections) road._resetIntersections();
            if (hadIntersections || restored) this.#refreshIntersections();
        }
        if (defined(this._controlObj))
            this.#removeGizmo();
        return this;
    }

    /**
     * 등록된 일반 도로나 연결부의 차로 수, 폭, 노면 색상, 개별 차선 두께 배율과 연결·교차 도로를 조회합니다. <br>
     * 색상은 선택 강조를 제외한 원래 노면 색상이며 개별 배율이 null이면 분석의 기본 배율을 사용합니다. <br>
     * intersectionMode는 이 도로에 지정한 개별 방식이며 지정하지 않으면 null입니다. <br>
     * 노면 이미지가 있으면 주소와 색상 적용 여부를, 라벨이 있으면 위치와 표시 여부를 포함합니다. <br>
     * 좌표는 위경도와 높이로 복사하므로 반환값을 변경해도 지도에 영향을 주지 않습니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road getRoads() 또는 선택 이벤트에서 얻은 도로
     * @returns {UAnalyRoadInfo | undefined} 도로 정보. 등록되지 않았거나 아직 그리는 도로이면 undefined
     */
    getRoadInfo(road) {
        if (!road || road === this._road || !this._roads.includes(road)) return undefined;
        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const {connections, intersections} = road._getRoadRelations();
        // 기즈모로 옮긴 양은 입력점뿐 아니라 현재 중심선과 분리할 때 복원할 점에도 한 번만 더합니다.
        const coordinates = (/** @type {import('@U3dRoadExtension').U3dRoadExtension} */ source,
            /** @type {Array<WorldPositionVector3>} */ points) => {
            if (!points.length || !source.center.length) return [];
            const offset = source.mesh.position.clone().sub(source.center[0]);
            return points.map(point => {
                const {x, y, z} = app.vector3ToGeoGraphic(point.clone().add(offset));
                return {x, y, z};
            });
        };
        for (const entry of this.#autoConnections.get(road) ?? []) {
            const end = connections.find(value => value.road === entry.road.name && value.otherEnd === entry.end);
            if (end) end.original = coordinates(entry.road, entry.original);
        }
        /** @type {UAnalyRoadInfo} */
        const info = {
            name: road.name, kind: road._isAbsorption ? 'connection' : 'road',
            line: road.line, width: road.width / road.line, height: road.height,
            color: road.color, lineWidthScale: road.lineWidthScale,
            intersectionMode: road.intersectionMode,
            visible: road.mesh.visible,
            isTRoad: Boolean(/** @type {import('@U3dRoadExtension').U3dRoadExtension & Partial<{_isTRoad: boolean}>} */ (road)._isTRoad),
            positions: road._isAbsorption ? [] : coordinates(road, road.origin),
            center: road._isAbsorption ? [] : coordinates(road, road.center),
            connections, intersections
        };
        if (road._roadImageUrl) {
            info.imageUrl = road._roadImageUrl;
            info.imageTinted = road._imageTinted;
        }
        if (road.poi) {
            // 라벨은 도로 메시와 별도로 지도에 등록되므로 메시 이동량을 다시 더하지 않습니다.
            const {x, y, z} = app.vector3ToGeoGraphic(road.poi._position);
            info.labelPosition = {x, y, z};
            info.labelVisible = road.isVisibleLabel();
        }
        return info;
    }

    /**
     * 현재 도로망을 JSON.stringify()에 전달할 수 있는 새 객체로 반환합니다. <br>
     * 도로 등록 순서, 노면 색상, 공통·개별 차선 두께와 교차로 방식, 자동·수동 연결을 함께 보존합니다. <br>
     * 라벨의 위치와 표시 여부를 보존하며 노면 이미지는 주소로 저장합니다. <br>
     * 그리는 중이거나 도로 이름·연결 관계가 유효하지 않으면 오류를 던집니다. <br>
     * 불러오기와 동일하게 도로별 편도 차로 수와 예상 단면 수의 곱이 100,000을 넘으면 RangeError를 던집니다.
     *
     * @override
     *
     * @returns {UAnalyRoadNetwork} 버전 1 도로망 데이터
     */
    save() {
        if (this.isDrawRoad()) throw new Error('그리는 도로를 더블클릭으로 마친 뒤 저장하세요.');
        /** @type {UAnalyRoadNetwork} */
        const data = {
            version: 1, intersectionMode: this.#intersectionMode, drawStopLine: this._isDrawStopLine,
            lineWidthScale: this.#lineWidthScale.value,
            roads: this._roads.map(road => /** @type {UAnalyRoadInfo} */ (this.getRoadInfo(road)))
        };
        this.#validateNetwork(data);
        return data;
    }

    /**
     * JSON.parse()로 읽은 도로망으로 현재 도로를 교체합니다. <br>
     * 새 도로의 형상과 연결을 준비하고 교차로를 다시 판정한 뒤 기존 입력 모드와 선택을 종료합니다. <br>
     * 도로별 색상이나 차선 두께 배율이 없는 파일에는 기본 노면색과 저장된 공통 배율을 적용합니다. <br>
     * 도로별 intersectionMode가 null이거나 생략된 경우 해당 도로의 교차로 방식을 미지정으로 복원합니다. <br>
     * 그리는 중이거나 형식·좌표·연결이 잘못되면 기존 도로를 유지하고 거절합니다. <br>
     * 과도한 버퍼 생성을 피하기 위해 도로별 편도 차로 수와 예상 단면 수의 곱은 100,000까지 허용합니다. <br>
     * 노면 이미지를 불러온 뒤 라벨 위치와 표시 여부를 복원합니다. 이미지 로딩에 실패하면 기존 도로를 유지합니다. <br>
     * 준비 중 도로를 추가·제거하거나 목록을 교체한 경우에도 불러오기를 취소합니다.
     *
     * @override
     *
     * @param {UAnalyRoadNetwork} data save()로 저장한 버전 1 도로망
     * @returns {Promise<this>} 새 도로망을 장면에 연결하면 이행하는 분석 객체
     */
    async load(data) {
        if (!this._app) throw new Error('앱에 연결한 뒤 도로를 불러오세요.');
        if (this.isDrawRoad()) throw new Error('그리는 도로를 먼저 마치세요.');
        this.#validateNetwork(data);
        const previous = this._roads;
        const snapshot = previous.slice();
        const pending = new UAnalyRoad({drawStopLine: data.drawStopLine, intersectionMode: data.intersectionMode});
        pending.setApp(this._app);
        pending.#lineWidthScale.value = data.lineWidthScale;
        try {
            // 활성 장면과 분리된 목록에서만 연결부와 교차 면을 생성합니다.
            await pending.#restoreNetwork(data.roads);
            if (this._roads !== previous || previous.length !== snapshot.length ||
                snapshot.some((road, i) => road !== previous[i]) || this.isDrawRoad()) {
                throw new Error('도로 목록이 변경되어 불러오기를 취소했습니다.');
            }
            // 라벨은 앱에 즉시 등록되므로 비동기 복원과 목록 확인이 모두 끝난 뒤에만 추가합니다.
            for (const [i, road] of pending._roads.entries()) {
                const {labelPosition, labelVisible} = data.roads[i];
                if (!labelPosition) continue;
                road.setLabel(this._app.geographicToVector3(labelPosition));
                if (!labelVisible) road.hideLabel();
            }
        } catch (error) {
            for (const road of pending._roads) {
                road.removeLabel();
                road._detachConnections(false);
                road.removeEditPoints();
                road.removeAllLine();
                road.geometry.dispose();
                // 윗면 두 재질은 복원 중 생성한 텍스처 하나를 공유합니다.
                road.material[0].map?.dispose();
                for (const material of road.material) material.dispose();
            }
            throw error;
        }

        this.clearRoad();
        this.#intersectionMode = pending.#intersectionMode;
        this._isDrawStopLine = pending._isDrawStopLine;
        this.#lineWidthScale = pending.#lineWidthScale;
        this.#autoConnections = pending.#autoConnections;
        this._roads = pending._roads;
        this._editPointGroup = pending._editPointGroup;
        for (const road of this._roads) {
            road.dispatcher = this;
            this._roadGroup.add(road.mesh);
            if (road._editPoints) this._scene.add(road._editPoints);
        }
        this._scene.add(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._roadGroup)));
        this._app.setUpdateDate();
        return this;
    }

    /**
     * 노면 생성 전에 좌표, 도로 이름, 연결부의 두 끝과 상대 도로의 기록을 대조합니다.
     *
     * @param {UAnalyRoadNetwork} data 검사할 도로망
     *
     * @ignore
     */
    #validateNetwork(data) {
        if (data?.version !== 1 || !Array.isArray(data.roads) ||
            !['signal', 'priority'].includes(data.intersectionMode) || typeof data.drawStopLine !== 'boolean' ||
            !Number.isFinite(data.lineWidthScale) || data.lineWidthScale < 0.5 || data.lineWidthScale > 2) {
            throw new TypeError('버전 1 도로망 JSON과 차선·교차로 설정을 확인하세요.');
        }
        const validPoint = (/** @type {GeoPosition} */ p) =>
            Number.isFinite(p?.x) && Math.abs(p.x) <= 180 && Number.isFinite(p.y) && Math.abs(p.y) < 90 &&
            (p.z === undefined || Number.isFinite(p.z));
        const validPath = (/** @type {Array<GeoPosition> | undefined} */ points, /** @type {number} */ min) =>
            Array.isArray(points) && points.length >= min && points.every((p, i) => validPoint(p) &&
                (i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y));
        /** @type {Map<string, UAnalyRoadInfo>} */
        const records = new Map();
        for (const info of data.roads) {
            if (typeof info?.name !== 'string' || !info.name.trim() || records.has(info.name)) {
                throw new TypeError('도로 이름이 없거나 중복되었습니다.');
            }
            if (!['road', 'connection'].includes(info.kind) || !Number.isSafeInteger(info.line) || info.line < 1 ||
                !Number.isFinite(info.width * info.line) || !Number.isFinite(info.width) || info.width <= 0 ||
                !Number.isFinite(info.height) || info.height <= 0 || typeof info.visible !== 'boolean' ||
                typeof info.isTRoad !== 'boolean' || !Array.isArray(info.connections) || !Array.isArray(info.intersections)) {
                throw new TypeError(info.name + '의 도로 설정이 올바르지 않습니다.');
            }
            if (info.color !== undefined && (typeof info.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(info.color))) {
                throw new TypeError(info.name + '의 노면 색상은 #RRGGBB 형식이어야 합니다.');
            }
            if (info.imageUrl !== undefined && (typeof info.imageUrl !== 'string' || !info.imageUrl.trim())) {
                throw new TypeError(info.name + '의 노면 이미지 주소를 확인하세요.');
            }
            if (info.imageTinted !== undefined && (typeof info.imageTinted !== 'boolean' || !info.imageUrl)) {
                throw new TypeError(info.name + '의 노면 이미지 색상 설정을 확인하세요.');
            }
            if ((info.labelPosition !== undefined || info.labelVisible !== undefined) &&
                (!info.labelPosition || !validPoint(info.labelPosition) || typeof info.labelVisible !== 'boolean')) {
                throw new TypeError(info.name + '의 라벨 위치와 표시 여부를 확인하세요.');
            }
            const scale = info.lineWidthScale;
            if (scale != null && (!Number.isFinite(scale) || scale < 0.5 || scale > 2)) {
                throw new TypeError(info.name + '의 차선 두께 배율은 0.5 이상 2 이하이어야 합니다.');
            }
            const mode = info.intersectionMode;
            if (mode != null && mode !== 'signal' && mode !== 'priority') {
                throw new TypeError(info.name + "의 교차로 방식은 'signal', 'priority' 또는 null이어야 합니다.");
            }
            if (info.kind === 'road' && (!validPath(info.positions, 2) || !validPath(info.center, 2))) {
                throw new TypeError(info.name + '의 입력점 또는 중심선 좌표를 확인하세요.');
            }
            if (info.kind === 'road' && info.line * info.center.length > MAX_NETWORK_SECTIONS) {
                throw new RangeError(info.name + '의 차로 수와 중심선 표본 수를 확인하세요.');
            }
            records.set(info.name, info);
        }

        for (const info of records.values()) {
            if (info.intersections.some(name => name === info.name || !records.has(name))) {
                throw new TypeError(info.name + '의 교차 도로를 찾을 수 없습니다.');
            }
            if (info.kind === 'connection') {
                const [a, b] = info.connections;
                if (info.connections.length !== 2 || a?.end !== 'start' || b?.end !== 'end' ||
                    a.road === b.road || a.automatic !== b.automatic ||
                    !Array.isArray(info.positions) || info.positions.length || !Array.isArray(info.center) || info.center.length) {
                    throw new TypeError(info.name + '의 시작과 끝에 서로 다른 도로가 필요합니다.');
                }
            }
            const links = new Set();
            for (const c of info.connections) {
                const other = records.get(c?.road);
                const link = records.get(c?.link);
                if (other?.kind !== 'road' || other === info || link?.kind !== 'connection' || typeof c.automatic !== 'boolean' ||
                    !['start', 'end'].includes(c.end) || !['start', 'end'].includes(c.otherEnd) ||
                    c.line !== other.line || c.width !== other.width) {
                    throw new TypeError(info.name + '의 연결 대상 또는 차로 정보가 올바르지 않습니다.');
                }
                if (info.kind === 'connection') {
                    if (info !== link || (c.automatic && !validPath(c.original, 1)) ||
                        !other.connections.some(item => item?.link === info.name && item.end === c.otherEnd)) {
                        throw new TypeError(info.name + '의 접합 위치 또는 자동 연결 원본이 올바르지 않습니다.');
                    }
                } else {
                    if (links.has(link) || !link.connections.some(item => item?.road === info.name &&
                        item.otherEnd === c.end && item.automatic === c.automatic) ||
                        !link.connections.some(item => item?.road === c.road && item.otherEnd === c.otherEnd)) {
                        throw new TypeError(info.name + '의 연결 정보가 연결부와 일치하지 않습니다.');
                    }
                    links.add(link);
                }
            }
            if (info.kind === 'connection') {
                const ends = info.connections.map(c => {
                    const other = records.get(c.road);
                    if (!other || !this._app) throw new Error('연결할 도로의 위치를 확인할 수 없습니다.');
                    const center = other.center;
                    return this._app.geographicToVector3(center[c.otherEnd === 'start' ? 0 : center.length - 1]);
                });
                this.#validateConnectionSize(info, ends[0], ends[1]);
            }
        }
    }

    /**
     * 두 도로의 편도 폭을 포함해 연결부의 차로별 단면 수를 추정합니다.
     *
     * @param {UAnalyRoadInfo} info 양쪽 차로와 접합 위치가 확인된 연결부
     * @param {WorldPositionVector3} start 연결부 시작점
     * @param {WorldPositionVector3} end 연결부 끝점
     */
    #validateConnectionSize(info, start, end) {
        const [a, b] = info.connections;
        const span = start.distanceTo(end) + a.width * a.line + b.width * b.line;
        const sections = span * Math.max(a.line, b.line) / (a.automatic ? 1 : info.height);
        if (!Number.isFinite(sections) || sections > MAX_NETWORK_SECTIONS) {
            throw new RangeError(info.name + '의 연결 거리와 단면 간격을 확인하세요.');
        }
    }

    /**
     * 비활성 분석에 등록 순서대로 도로를 준비한 다음 저장된 끝점으로 연결부를 복원합니다.
     * 자동 연결에서 잘라 둔 중심선을 다시 줄이지 않고, 분리할 때 쓸 원래 점들을 따로 보관합니다.
     *
     * @param {Array<UAnalyRoadInfo>} records 형식과 참조를 확인한 도로 목록
     * @returns {Promise<void>} 연결·교차와 편집점 복원을 마치면 이행합니다.
     *
     * @ignore
     */
    async #restoreNetwork(records) {
        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const toWorld = (/** @type {GeoPosition} */ point) => app.geographicToVector3(point);
        /** @type {Map<string, import('@U3dRoadExtension').U3dRoadExtension>} */
        const byName = new Map();
        for (const info of records) {
            const link = info.kind === 'connection';
            const road = new U3dRoadExtension({
                app, dispatcher: this, name: info.name, type: 'road', line: info.line, width: info.width,
                height: info.height, isAbsorption: link, _autoJoin: link && info.connections[0].automatic,
                _lineWidthScale: this.#lineWidthScale
            });
            if (!info.visible) road.hide();
            this._roads.push(road);
            if (info.color !== undefined) road.setColor(info.color);
            if (info.lineWidthScale != null) road.setLineWidthScale(info.lineWidthScale);
            if (info.intersectionMode != null) road.setIntersectionMode(info.intersectionMode);
            byName.set(info.name, road);
            if (link) continue;

            // 입력점을 다시 보간하면 편집 방향이나 표본 수에 따라 곡선과 접합 위치가 달라집니다.
            road.coordinates = info.positions.map(({x, y, z}) => ({x, y, z}));
            road.origin = info.positions.map(toWorld);
            road.center = info.center.map(toWorld);
            for (let i = 1; i < road.origin.length; i++) road.length += road.origin[i - 1].distanceTo(road.origin[i]);
            Object.assign(road, {_isTRoad: info.isTRoad});
            road.update(undefined, true);
        }

        for (const info of records) {
            if (info.kind !== 'connection') continue;
            const link = byName.get(info.name);
            const ends = info.connections.map(c => {
                const road = byName.get(c.road);
                if (!road) throw new Error('연결할 도로가 없습니다.');
                const point = road.center[c.otherEnd === 'start' ? 0 : road.center.length - 1];
                return {road, point, end: c.otherEnd, original: c.original?.map(toWorld) ?? []};
            });
            const [a, b] = ends;
            if (!link) throw new Error('복원할 연결부가 없습니다.');
            const automatic = info.connections[0].automatic;
            // 현재 지형을 반영하면 파일에 저장된 끝점과 높이가 달라질 수 있습니다.
            this.#validateConnectionSize(info, a.point, b.point);
            await link.createAbsorption(a.road, b.road, [a.end, b.end]);
            if (automatic) this.#autoConnections.set(link, ends);
        }
        this.#refreshIntersections();
        for (const road of this._roads) this.#registerEditPoints(road);
        // 생성자에 이미지를 넘기면 로딩 실패를 기다릴 수 없어, 형상 복원 후 순서대로 적용합니다.
        for (const [i, info] of records.entries()) {
            if (!info.imageUrl) continue;
            const road = this._roads[i];
            try {
                await road.setRoadImage(info.imageUrl);
            } catch (error) {
                throw error ?? new Error(info.name + '의 노면 이미지를 불러오지 못했습니다.');
            }
            if (info.imageTinted) road.setColor(road.color);
        }
    }

    /**
     * 단일 도로 데이터 또는 배열에서 도로를 생성하고 교차 갱신을 시작합니다. <br>
     * 좌표가 두 개 미만이면 입력을 무시하며 지정하지 않은 생성 설정은 현재 기본값을 사용합니다. <br>
     * line은 편도 차로 수이고 width는 차로 하나의 폭입니다. <br>
     * 교차·정렬 완료를 기다리지 않고 자신을 반환하며 동기 예외는 호출 지점에 전달합니다.
     *
     * @param {object | Array<object>} options UAnalyRoadData 필드의 단일 객체 또는 배열
     * @returns {this} 이 분석 객체
     *
     * @see UAnalyRoadData
     */
    setRoad(options) {
        if (!defined(options)) return this;
        if (options instanceof Array) {
            options.forEach((option) => this.setRoad(option));
        } else {
            const opts = /** @type {UAnalyRoadData} */ (options);
            const positions = opts.positions;
            if (!positions || positions.length < 2) return this;
            const width = defaultValue(opts.width, this._roadWidth);
            const line = defaultValue(opts.line, this._roadLine);
            const height = defaultValue(opts.height, this._roadHeight);
            const image = defaultValue(opts.imageUrl, this._roadImageUrl);
            const road = new U3dRoadExtension({
                name: this.#nextRoadName('road'),
                type: 'road',
                line: line,
                width: width,
                height: height,
                image: image,
                _lineWidthScale: this.#lineWidthScale,
                app: this._app,
                dispatcher: this,
            });
            if (!defined(road)) return this;
            road.setCoordinates(positions);
            this._roads.push(road);
            if (road.mesh) this._roadGroup.add(road.mesh);
            this._scene.add(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._roadGroup)));
            this.#registerEditPoints(road);
            this.getIntersections(road).then(() => {
                this._roads.forEach((r) => {
                    r.sortLineAndMesh();
                });
            }).catch(error => {
                __GError__(this, String(error), '3060042');
            });
        }
        return this;
    }

    /**
     * 도로 그리기의 격자 평면을 구성하여 주석 장면에 연결합니다. <br>
     * 반환 Promise는 이미지 로딩 완료를 기다리지 않으며 늦은 로딩 실패는 이미 완료된 결과를 바꾸지 않습니다. <br>
     * 새 격자를 설정해도 이전 격자와 자원은 해제하지 않습니다.
     *
     * @param {string} url 이미지 주소
     * @param {number} [opacity=1] 격자 불투명도
     * @returns {Promise<void>} 격자 구성 완료. 이미지 로딩 완료는 기다리지 않음
     */
    setDrawGridImage(url, opacity) {
        const promise = deferredPromise();
        if (!defined(url)) {
            promise.reject("image url is undefined");
            return promise;
        }
        const map = new THREE.TextureLoader().load(url, undefined, undefined, (err) => {
            promise.reject('image loader error : ' + err);
            return promise;
        });
        const material = new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide, map: map});
        const geometry = new THREE.PlaneGeometry(1, 1);
        if (!defined(geometry)) {
            promise.reject("grid geometry is not maked...");
            return promise;
        }
        const plane = new THREE.Mesh(geometry, material);
        if (!defined(plane)) {
            promise.reject("grid mesh is not maked...");
            return promise;
        }
        plane.material.depthWrite = false;
        plane.material.transparent = true;
        plane.material.opacity = defaultValue(opacity, 1);
        plane.visible = false;
        plane.updateMatrixWorld();
        this._grid = plane;
        this._sceneComment?.add(this._grid);
        promise.resolve();
        return promise;
    }

    /**
     * 이미 구성한 격자의 표시 상태를 변경합니다. <br>
     * 격자가 없으면 아무 작업도 하지 않습니다.
     *
     * @param {boolean} [isShow=true] 격자를 표시할지 여부
     * @returns {this} 이 분석 객체
     */
    gridShow(isShow) {
        if (!defined(this._grid)) return this;
        if (!defined(isShow)) isShow = true;
        /** @type {import('three').Mesh} */ (this._grid).visible = isShow;
        return this;
    }

    /**
     * 선택 도로 중심에 기즈모의 이동 기준 구를 구성합니다. <br>
     * 선택이 없으면 아무 작업도 하지 않으며 기존 기준 구는 장면에서만 분리합니다.
     *
     * @returns {this} 이 분석 객체
     */
    editPosition() {
        if (!(this._selected instanceof U3dRoadExtension)) return this;
        const position = this._selected.getRoadCenter();
        if (!position) return this;
        this.active();
        if (!defined(this._control))
            this.#createGizmo();
        if (!this._control) return this;
        this._control.setMode(this._editMode);
        if (defined(this._controlObj))
            this._scene.remove(/** @type {import('three').Object3D} */ (this._controlObj));
        const geometry = new THREE.SphereGeometry(10, 64, 32);
        const material = new THREE.MeshToonMaterial({color: this.color});
        this._controlObj = new THREE.Mesh(geometry, material);
        this._controlObj.userData.initialPosition = position.clone();
        this._controlObj.visible = false;
        this._controlObj.position.copy(position);
        this._scene.add(this._controlObj);
        this._control.attach(this._controlObj);
        this._scene.add(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._control)));
        this._sceneComment?.add(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._control)));
        return this;
    }

    /**
     * 선택 도로와 이동 기준 구를 편집을 시작한 월드 위치로 되돌립니다.
     *
     * @returns {this} 이 분석 객체
     */
    resetGizmo() {
        if (!(this._selected instanceof U3dRoadExtension) || !this._controlObj) return this;
        this._controlObj.position.copy(this._controlObj.userData.initialPosition);
        this.#gizmoChange();
        if (!this._control) return this;
        this._control.update();
        /** @type {import('@U3dApp').U3dApp} */ (this._app).setUpdateDate();
        return this;
    }

    /**
     * 이 분석이 등록한 앱 입력과 자체 리스너를 모두 비웁니다. <br>
     * 부모 메서드와 달리 개별 이벤트를 지정하는 인수를 받지 않습니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    removeEventListener() {
        this.#removeEventListener();
        return this;
    }

    /**
     * 도로 클릭 입력 모드를 등록합니다. <br>
     * 더블클릭으로 도로를 마치면 양 끝에서 진행 방향 차이가 30도 이하인 도로를 찾습니다. <br>
     * 두 끝 사이의 간격은 최대 8m이며, 양쪽 끝의 노면이 겹치면 최대 16m까지 살펴봅니다. <br>
     * 높이가 맞고 두 끝이 서로 마주 보며 여유 공간이 있으면 차로 수가 달라도 자동으로 연결합니다. <br>
     * 연결부는 getRoads() 목록에 추가되며 원래 입력한 위치와 차로 수를 보존합니다. <br>
     * 정의된 차선 수·폭만 갱신하며 비활성 상태이면 활성화합니다. <br>
     * 격자를 요청해도 그 구성 완료를 기다리지 않고 입력을 등록합니다.
     *
     * @param {number} [roadLine] 편도 차로 수
     * @param {number} [roadWidth] 차로 하나의 폭
     * @param {boolean} [useDrawGrid] 격자 생성을 요청할지 여부
     * @returns {this} 이 분석 객체
     */
    addRoad(roadLine, roadWidth, useDrawGrid) {
        this.#removeEventListener();
        if (!this._isActive)
            this.active();
        if (defined(roadLine))
            this._roadLine = /** @type {number} */ (roadLine);
        if (defined(roadWidth))
            this._roadWidth = /** @type {number} */ (roadWidth);
        if (useDrawGrid)
            this.setDrawGridImage('https://dt-data.mappick.co.kr/ServiceData/poi_image/grid2.png', 0.7).catch(error => {
                __GError__(this, String(error), '3060041');
            });
        this._scene.add(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._roadGroup)));
        this.#addRoadAddEventListener();
        return this;
    }

    /**
     * 현재 격자 메시 원본을 반환합니다.
     *
     * @returns {import('three').Mesh | undefined} 현재 격자, 없으면 undefined
     */
    getGrid() {
        return this._grid;
    }

    /**
     * 도로 끝점 편집 모드를 등록합니다. <br>
     * 공개 이름 edtiRoad를 유지하며 진행 중인 도로가 있으면 이유 값 없이 거절합니다. <br>
     * 완료는 입력 등록을 뜻하며 후속 편집 작업 완료를 기다리지 않습니다.
     *
     * @returns {Promise<void>} 편집 입력 등록 완료, 진행 도로가 있으면 이유 없이 거절
     */
    edtiRoad() {
        const promise = deferredPromise();
        if (defined(this._road)) {
            promise.reject();
            return promise;
        }
        this.#finishRoad();
        this.#removeEventListener();
        if (!this._isActive)
            this.active();
        this.clearSelect();
        this._roads.forEach((road) => {
            if (defined(road._editPoints))
                road._editPoints.visible = true;
        });
        (/** @type {import('@U3dApp').U3dApp} */ (this._app)).setUpdateDate();
        this.#addRoadEditEventListener();
        promise.resolve();
        return promise;
    }

    /**
     * 도로 병합 선택 모드를 등록하고 선택 배열을 새로 구성합니다. <br>
     * 진행 중인 도로가 있으면 이유 값 없이 거절합니다. <br>
     * 완료는 선택 모드 등록을 뜻하며 실제 두 도로의 병합 완료는 아닙니다.
     *
     * @returns {Promise<void>} 병합 선택 입력 등록 완료, 진행 도로가 있으면 이유 없이 거절
     */
    combineRoad() {
        const promise = deferredPromise();
        if (defined(this._road)) {
            promise.reject();
            return promise;
        }
        this.#finishRoad();
        this.#removeEventListener();
        if (!this._isActive)
            this.active();
        this.clearSelect();
        this._selected = [];
        this._roads.forEach((road) => {
            if (road._editPoints) road._editPoints.visible = false;
        });
        (/** @type {import('@U3dApp').U3dApp} */ (this._app)).setUpdateDate();
        this.#addRoadCombineEventListener();
        promise.resolve();
        return promise;
    }

    /**
     * 현재 입력 중인 도로가 있는지 반환합니다.
     *
     * @returns {boolean} 진행 도로가 있으면 true
     */
    isDrawRoad() {
        return !!defined(this._road);
    }

    /**
     * 입력 중인 도로의 마지막 구간을 되돌립니다. <br>
     * 원점이 두 개 이하이면 도로를 제거하고 그 외에는 중심선·원점과 끝 POI를 갱신합니다.
     *
     * @returns {this} 이 분석 객체
     */
    revertRoad() {
        if (!defined(this._road)) return this;
        const road = /** @type {import('@U3dRoadExtension').U3dRoadExtension} */ (this._road);
        if (road.origin.length <= 2) {
            this.removeRoad(road);
            this._road = undefined;
            this._poiGroup.clear();
        } else {
            // 입력 되돌리기에 맞춰 중심선·원점의 마지막 구간을 제거합니다.
            INTERNAL.truncateRoadCenter(road);
            if (road._endPoi) this._poiGroup.remove(road._endPoi);
            // 이 그룹에는 도로의 시작·끝 UCssBilboard를 추가합니다. Three의 children은
            // Object3D[]이므로 꺼내는 지점에서 이 그룹이 보관하는 실제 타입을 연결합니다.
            road._endPoi = /** @type {import('@UCssBilboard').UCssBilboard} */ (this._poiGroup.children[this._poiGroup.children.length - 2]);
            road.update();
        }
        (/** @type {import('@U3dApp').U3dApp} */ (this._app)).setUpdateDate();
        return this;
    }

    /**
     * 직접 그린 도로와 자동·수동 연결부를 포함한 현재 도로 배열 원본을 반환합니다. <br>
     * 반환 배열의 외부 변경은 후속 분석에 반영됩니다.
     *
     * @returns {Array<import('@U3dRoadExtension').U3dRoadExtension>} 현재 도로 배열 원본
     */
    getRoads() {
        return this._roads;
    }

    /**
     * 생성 중 도로를 확정한 뒤 도로 사이의 연결·교차 참조와 모든 도로의 라벨·노드·편집점을 분리합니다. <br>
     * 도로·편집점 배열을 교체하고 도로 그룹을 장면에서 분리합니다. <br>
     * 격자와 메시 자원을 직접 dispose하지 않습니다.
     *
     * @returns {this} 이 분석 객체
     */
    clearRoad() {
        this.#removeEventListener();
        this.#removeGizmo();
        this.#finishRoad();
        this.clearSelect();
        if (defined(this._roads)) {
            for (let i = 0; i < this._roads.length; i++) {
                const road = this._roads[i];
                // 전체 제거 중에는 이미 분리한 이웃의 끝면을 다시 만들지 않습니다.
                road._detachConnections(false);
                road.removeLabel();
                road.removeNodes();
                road.removeEditPoints();
                if (road._editPoints) this._scene.remove(road._editPoints);
            }
            this.#autoConnections.clear();
            this._editPointGroup = [];
            this._roadGroup.clear();
            this._roads = [];
            this._road = undefined;
        }
        this._scene.remove(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._roadGroup)));
        return this;
    }

    /**
     * 현재 모든 도로의 라벨을 표시합니다.
     *
     * @returns {this} 이 분석 객체
     */
    showLabel() {
        this._roads.forEach((road) => {
            road.showLabel();
        });
        return this;
    }

    /**
     * 현재 모든 도로의 라벨을 숨깁니다.
     *
     * @returns {this} 이 분석 객체
     */
    hideLabel() {
        this._roads.forEach((road) => {
            road.hideLabel();
        });
        return this;
    }

    /**
     * 이름이 일치하는 첫 도로 원본을 반환합니다.
     *
     * @param {string} name 조회할 도로 이름
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | undefined} 첫 도로 원본, 없으면 undefined
     */
    getRoad(name) {
        const find = this._roads.find((road) => {
            return road.name === name;
        });
        return defined(find) ? find : undefined;
    }

    /**
     * 병합 도로를 먼저 등록하고 하위 병합 생성 완료를 기다립니다. <br>
     * 연결부와 다른 도로의 교차 영역을 반영한 뒤 연결한 두 끝점을 편집 대상에서 제외합니다. <br>
     * 하위 생성이 거절되거나 동기 예외를 던지면 임시 도로를 분리하고 원래 이유로 거절합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road1 첫 도로
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road2 둘째 도로
     * @param {Array<string>} type 각 도로의 start·end 조합
     * @returns {Promise<void>} 하위 병합 생성 완료 또는 원래 실패 이유
     */
    getAbsorption(road1, road2, type) {
        return this.#connectRoads(road1, road2, type);
    }

    /**
     * 수동·자동 연결부의 등록과 실패 정리를 함께 처리합니다.
     * 자동 연결에서는 교차로를 판정하기 전에 양쪽 끝에 차로가 변하는 구간을 확보합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road1 첫 도로
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road2 둘째 도로
     * @param {Array<string>} type 도로별 연결 위치
     * @param {Array<UAnalyRoadJoinEnd>} [ends] 자동 연결에서 조정할 두 단면
     * @returns {Promise<void>} 연결부를 생성하고 접합된 편집점을 정리하면 이행합니다.
     */
    #connectRoads(road1, road2, type, ends) {
        const promise = deferredPromise();
        const absorption = new U3dRoadExtension({
            name: this.#nextRoadName('road_'),
            type: 'road',
            line: this._roadLine,
            width: this._roadWidth,
            height: this._roadHeight,
            image: this._roadImageUrl,
            _lineWidthScale: this.#lineWidthScale,
            app: this._app,
            dispatcher: this,
            isAbsorption: true,
            _autoJoin: ends !== undefined
        });
        this._roads.push(absorption);
        if (absorption.mesh) this._roadGroup.add(absorption.mesh);
        // 생성 중 전체 도로를 비웠다면 늦게 도착한 결과로 새 도로를 변경하지 않습니다.
        const rollback = (/** @type {unknown} */ error) => {
            const index = this._roads.indexOf(absorption);
            try {
                if (absorption.mesh) this._roadGroup.remove(absorption.mesh);
                if (index !== -1) {
                    this._roads.splice(index, 1);
                    const hadIntersections = absorption._hasIntersections();
                    absorption._detachConnections();
                    this.#restoreAutoEnds(absorption);
                    if (hadIntersections) {
                        absorption._resetIntersections();
                        this.#refreshIntersections();
                    }
                }
            } catch (cleanupError) {
                __GError__(this, String(cleanupError), '3060042');
            }
            promise.reject(error);
        };
        try {
            if (ends) {
                this.#autoConnections.set(absorption, ends);
                for (const {road, end, original, point} of ends) {
                    // 접합점을 지나친 보간점까지 함께 빼야 중심선이 뒤로 꺾이지 않습니다.
                    const index = end === 'start' ? 0 : road.center.length - original.length;
                    road.center.splice(index, original.length, point);
                }
                for (const {road} of ends) road.update(undefined, true);
            }
            Promise.resolve(absorption.createAbsorption(road1, road2, type)).then(() => {
                if (this._roads.includes(absorption)) {
                    // 자동 연결은 새 도로의 양쪽 끝을 모두 처리한 다음 교차를 한 번만 다시 계산합니다.
                    if (!ends && this._roads.length > 1) this.#refreshIntersections(absorption);
                    [road1, road2].forEach((road, index) => {
                        const point = road._editPoints?.children.find((/** @type {import('three').Object3D} */ child) => child.type === type[index]);
                        if (!(point instanceof THREE.Mesh)) return;
                        if (this._selected === point) this.clearSelect();
                        road._editPoints?.remove(point);
                        const i = this._editPointGroup.indexOf(point);
                        if (i !== -1) this._editPointGroup.splice(i, 1);
                        // 각 편집점은 자체 구 형상과 단일 머터리얼을 소유합니다.
                        point.geometry.dispose();
                        /** @type {import('three').MeshBasicMaterial} */ (point.material).dispose();
                    });
                }
                promise.resolve();
            }).catch(rollback);
        } catch (error) {
            rollback(error);
        }
        return promise;
    }

    /**
     * 자동 연결부를 제거하거나 연결에 실패하면 남은 도로의 중심선과 편집점을 복원합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} link 분리한 도로
     * @returns {boolean} 자동 연결부의 복원 자료를 사용했는지 여부
     */
    #restoreAutoEnds(link) {
        const ends = this.#autoConnections.get(link);
        if (!ends) return false;
        this.#autoConnections.delete(link);
        for (const {road, end, original} of ends) {
            if (!this._roads.includes(road)) continue;
            // 반대편 끝에도 별도 연결부가 있을 수 있으므로 이쪽 끝의 보간점만 복원합니다.
            road.center.splice(end === 'start' ? 0 : road.center.length - 1, 1, ...original);
            road.update(undefined, true);
            this.#restoreEditPoints(road);
        }
        return true;
    }

    /**
     * 연결부가 사라진 끝에 편집점을 복원하고 반대쪽에 남은 접합과 그룹의 표시 상태를 유지합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road 남은 일반 도로
     *
     * @ignore
     */
    #restoreEditPoints(road) {
        const group = road._editPoints;
        if (!group) return;
        const visible = group.visible;
        if (this._selected instanceof THREE.Mesh && this._selected.parent === group) this.clearSelect();
        this._editPointGroup = this._editPointGroup.filter(point => point.parent !== group);
        road.removeEditPoints();
        this.#registerEditPoints(road);
        group.visible = visible;
    }

    /**
     * 등록된 도로의 차로 수, 차로 폭 또는 표시 상태가 바뀌면 연결부까지 포함해 교차 영역을 다시 배분합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road 변경한 도로
     */
    _refreshRoadLayout(road) {
        if (this._roads.length > 1 && this._roads.includes(road)) this.#refreshIntersections();
    }

    /**
     * 같은 높이에서 겹치는 두 도로의 차선을 분할하고 교차로 방식에 맞춰 겹치는 노면을 한 번만 그립니다. <br>
     * 이전 교차가 있으면 전체 교차 영역을 다시 계산하며 반환값에는 요청한 도로의 교차만 포함합니다. <br>
     * T자 교차 보정은 상대 도로에서 누락된 차선을 찾을 때만 사용하며 진입로의 실제 교차점은 유지합니다. <br>
     * 계산은 동기로 실행하므로 예외는 Promise 반환 전에 전달되며 교차가 없으면 빈 배열로 완료합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} last 새로 추가되거나 편집한 도로
     * @param {boolean} [isTRoad] T자 교차 보정을 수행할지 여부
     * @returns {Promise<Array<{line: import('three').Object3D, points: Array<GeoPosition>}>>} 원시 교차 목록, 교차가 없으면 빈 배열
     */
    getIntersections(last, isTRoad) {
        /** @type {DeferredPromise<Array<{line: import('three').Object3D, points: Array<GeoPosition>}>>} */
        const promise = deferredPromise();
        promise.resolve(this._roads.length ? this.#refreshIntersections(last, isTRoad) : []);
        return promise;
    }

    /**
     * 추가 시에는 해당 도로와의 교차만 모으고, 교차 이력이 있는 도로의 편집이나 제거 시에는
     * 원래의 차선을 복원한 뒤 모든 쌍을 등록 순서로 한 번씩 계산합니다.
     * 차선이 없는 겹침도 포함하여 변경된 도로의 표면은 선 분할 후 한 번에 교체합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} [last] 추가·편집한 도로. 생략하면 남은 도로 전체를 복원합니다.
     * @param {boolean} [isTRoad] 요청한 도로의 T자 보정 여부
     * @returns {Array<UAnalyRoadIntersection>} 요청한 도로의 교차선과 양 끝점
     *
     * @ignore
     */
    #refreshIntersections(last, isTRoad) {
        const rebuild = !last || last._hasIntersections();
        if (rebuild) {
            for (const road of this._roads) road._resetIntersections();
        }

        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        /** @type {Set<import('@U3dRoadExtension').U3dRoadExtension>} */
        const changed = new Set();
        /** @type {Array<UAnalyRoadIntersection>} */
        const intersections = [];
        /** @type {Array<UAnalyRoadIntersection>} */
        const requested = [];
        const targets = rebuild ? this._roads : [last];
        for (const target of targets) {
            if (!target || !target.mesh?.visible) continue;
            const targetIndex = this._roads.indexOf(target);
            const limit = rebuild ? targetIndex : this._roads.length;
            const useT = target === last && isTRoad !== undefined ? isTRoad :
                Boolean(/** @type {import('@U3dRoadExtension').U3dRoadExtension & Partial<{_isTRoad: boolean}>} */ (target)._isTRoad);
            for (let i = 0; i < limit; i++) {
                const other = this._roads[i];
                if (other === target || !other.mesh?.visible || target._isConnectedTo(other)) continue;
                // 면과 양쪽 차선이 같은 교차 영역을 기준으로 잘리도록 원본 윤곽을 공유합니다.
                const areas = INTERNAL.getIntersection(this, other, target);
                const contours = [];
                const offset = intersections.length;
                for (const coord of areas) {
                    const contour = coord.map(point => app.geographicToVector3(point));
                    if (!target._isLevelCrossing(other, contour)) continue;
                    contours.push(contour);
                    this.#collectIntersectionLines(i, target, useT, coord, intersections);
                }
                if (!contours.length) continue;

                const otherOwns = targetIndex === -1 || i < targetIndex;
                other._setIntersection(target, contours, otherOwns, this._isDrawStopLine);
                target._setIntersection(other, contours, !otherOwns, this._isDrawStopLine);
                changed.add(other);
                changed.add(target);
                if (target === last || other === last) {
                    for (let j = offset; j < intersections.length; j++) requested.push(intersections[j]);
                }
            }
        }

        if (intersections.length > 0) {
            // 교차 선과 점을 도로에 반영할 묶음으로 구성합니다.
            const {lineGroup, pointList} = INTERNAL.groupIntersectionLines(intersections);
            for (const idx in lineGroup) {
                const info = {line: lineGroup[idx], points: pointList[idx]};
                this.#intersectionUpdate(info);
            }
        }
        for (const road of changed) {
            if (rebuild || last?._isAbsorption) road.sortLineAndMesh();
            road._flushSurface();
        }
        return requested;
    }

    /**
     * 실제 교차 영역에 걸친 양쪽 차선을 수집합니다. T자 도로의 보정 영역은 누락된 차선에만 적용합니다.
     *
     * @param {number} i 상대 도로의 목록 인덱스
     * @param {import('@U3dRoadExtension').U3dRoadExtension} last 기준 도로
     * @param {boolean} isTRoad T자 보정 여부
     * @param {Array<GeoPosition>} coord 교차 영역의 닫힌 지리 좌표
     * @param {Array<UAnalyRoadIntersection>} intersections 교차선과 양 끝점을 추가할 목록
     *
     * @ignore
     */
    #collectIntersectionLines(i, last, isTRoad, coord, intersections) {
        // 영역과 차선의 교차 판정에는 평면 도형만 필요합니다.
        const area = INTERNAL.createIntersectArea(coord);
        const missingLines = [];
        /** @type {Array<import('three').Vector3>} */
        let correctionVectors = [];

        const searchLines = this._roads[i].lines;
        for (let s = 0; s < searchLines.length; s++) {
            // 영역과 차선의 교차 좌표를 반영 목록에 모읍니다.
            const intersectedPoint = INTERNAL.getIntersection(this, area, searchLines[s]);
            if (intersectedPoint.length > 0) {
                intersectedPoint.forEach((pointList) => {
                    intersections.push({
                        line: searchLines[s],
                        points: [pointList[0], pointList[pointList.length - 1]]
                    });
                });
            } else if (isTRoad) missingLines.push(searchLines[s]);
        }

        const lastLines = last.lines;
        for (let s = 0; s < lastLines.length; s++) {
            const intersectedPoint = INTERNAL.getIntersection(this, area, lastLines[s]);
            if (intersectedPoint.length > 0) {
                for (let a = 0; a < intersectedPoint.length; a++) {
                    const pointList = intersectedPoint[a];
                    // 반대편 차선을 찾는 보정 영역에는 첫 유효 구간만 필요합니다.
                    // 진입로의 중앙선과 점선은 아래에서 실제 교차점으로만 자릅니다.
                    if (missingLines.length && !correctionVectors.length) {
                        correctionVectors = INTERNAL.extendTRoadPoints(this, pointList, i);
                    }
                    intersections.push({
                        line: lastLines[s],
                        points: [pointList[0], pointList[pointList.length - 1]]
                    });
                }
            }
        }

        if (correctionVectors.length) {
            const updatedMesh = this.#updateIntersectMesh(correctionVectors, last.width);
            if (defined(updatedMesh)) {
                for (const line of missingLines) {
                    // 이미 찾은 구간을 두 번 자르지 않도록 누락된 선만 보정합니다.
                    const intersectedPoint = INTERNAL.getIntersection(this, updatedMesh, line);
                    if (intersectedPoint.length > 0) {
                        intersectedPoint.forEach((pointList) => {
                            intersections.push({
                                line,
                                points: [pointList[0], pointList[pointList.length - 1]]
                            });
                        });
                    }
                }
            }
        }
    }

    /**
     * 클릭한 도로를 조회하여 제거 API에 전달합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #removeClickedRoadHandler(e) {
        const selected = this.#getSelectObject(e);
        this.removeRoad(/** @type {import('@U3dRoadExtension').U3dRoadExtension} */ (selected));
    }

    /**
     * 앱 입력 등록과 상속받은 자체 리스너 저장소를 비웁니다.
     *
     * @ignore
     */
    #removeEventListener() {
        this._eventKeys.forEach((v) => (/** @type {import('@U3dApp').U3dApp} */ (this._app)).unkey(v.type, v.id ?? undefined));
        this._eventKeys = [];
        /** @type {any} */ (this)._listeners = {};
    }

    /**
     * 입력 중 도로를 확정하고 임시 POI 연결을 정리합니다.
     *
     * @ignore
     */
    #finishRoad() {
        if (defined(this._road)) {
            if (this._road.origin.length < 2) this.removeRoad(this._road);
            else this._road.update(undefined, true);
            this._road = undefined;
            this._poiGroup.clear();
        }
    }

    /**
     * 기즈모 입력 직후 선택을 억제하고 도로 선택·하이라이트·이벤트를 연결합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #select(e) {
        if (this._isGizmoMouseUp) {
            this._isGizmoMouseUp = false;
            return;
        }
        this.clearSelect();
        const selected = this.#getSelectObject(e);
        if (defined(selected)) {
            this.#highLightColor(selected);
            this._selected = selected;
            const eventData = {selected: this._selected, type: 'road'};
            this.dispatchEvent(/** @type {any} */ ({type: 'select', data: eventData, event: e}));
        } else {
            this.#removeGizmo();
        }
        if (defined(this._control)) this.editPosition();
    }

    /**
     * 화면 광선의 첫 교차 메시와 연결된 도로를 조회합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | undefined} 클릭한 도로 원본, 없으면 undefined
     *
     * @ignore
     */
    #getSelectObject(e) {
        const raycaster = new URaycaster();
        if (!defined(raycaster)) return undefined;
        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const camera = app._camera;
        if (!camera) return;
        raycaster.setFromCamera(/** @type {import('three').Vector2} */ ({x: e.normalizedX, y: e.normalizedY}), camera);
        let selected;
        const road = this.#intersectRoad(raycaster);
        if (defined(road))
            selected = this.#findRoadByMesh(/** @type {import('three').Object3D} */ (road.object));
        return selected;
    }

    /**
     * 현재 도로 외의 교차 메시에서 마지막으로 일치한 도로를 조회합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road 대상 도로 원본
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | undefined} 마지막으로 일치한 도로, 없으면 undefined
     *
     * @ignore
     */
    #checkIsTRoad(e, road) {
        const raycaster = new URaycaster();
        if (!defined(raycaster)) return undefined;
        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const camera = app._camera;
        if (!camera) return;
        raycaster.setFromCamera(/** @type {import('three').Vector2} */ ({x: e.normalizedX, y: e.normalizedY}), camera);
        const intersects = raycaster.intersectObject(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._roadGroup)));
        if (!defined(intersects) || intersects.length === 0) return undefined;
        /** @type {import('@U3dRoadExtension').U3dRoadExtension | undefined} */
        let selected;
        for (let i = 0; i < intersects.length; i++) {
            const hit = this.#findRoadByMesh(intersects[i].object);
            if (hit && hit !== road) selected = hit;
        }
        return selected;
    }

    /**
     * 도로 또는 편집점의 선택 표시를 적용합니다. 강조 중 편집한 노면색은 해제 후에도 유지합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension | import('three').Mesh} selected 선택 도로 또는 편집점
     *
     * @ignore
     */
    #highLightColor(selected) {
        const road = selected instanceof U3dRoadExtension ? selected : null;
        const baseColor = road?.color;
        const materials = Array.isArray(selected.material) ? selected.material : [selected.material];
        const originals = materials.map(material => {
            const mat = /** @type {import('three').MeshBasicMaterial | import('three').MeshLambertMaterial} */ (material);
            return {mat, color: mat.color.clone(), opacity: mat.opacity};
        });
        for (const {mat} of originals) {
            mat.color.set(HIGHLIGHT_COLOR);
            mat.opacity = 0.5;
        }
        this.#restoreHighlight = () => {
            for (const {mat, color, opacity} of originals) {
                // 편집으로 갱신한 윗면 색상을 선택 직전 색상으로 되돌리지 않습니다.
                const edited = road && road.color !== baseColor && (mat === road.material[0] || mat === road.material[1]);
                if (!edited) mat.color.copy(color);
                mat.opacity = opacity;
            }
        };
    }

    /**
     * 현재 앱의 카메라·DOM으로 기즈모와 이동 콜백을 등록합니다.
     *
     * @ignore
     */
    #createGizmo() {
        this._control = /** @type {UGizmoControlsEx} */ (new UGizmoControls({
            camera: /** @type {import('@U3dApp').U3dApp} */ (this._app)._camera,
            domelement: /** @type {import('@U3dApp').U3dApp} */ (this._app)._renderer.domElement,
            app: this._app
        }));
        this._control.addEventListener('objectChange', this.#gizmoChange.bind(this));
        this._control.addEventListener('mouseUp', this.#gizmoMouseUp.bind(this));
    }

    /**
     * 현재 기즈모를 분리·해제하고 기준 객체 참조를 비웁니다.
     *
     * @ignore
     */
    #removeGizmo() {
        if (defined(this._control)) {
            (/** @type {import('@U3dApp').U3dApp} */ (this._app)).unkey('change', this._controlId);
            this._control.detach();
            this._control.dispose();
            this._control = undefined;
            this._scene.remove(/** @type {import('three').Object3D} */ (this._controlObj));
            this._controlObj = undefined;
        }
    }

    /**
     * 기준 객체 위치를 도로 메시와 POI 위치에 반영합니다.
     *
     * @ignore
     */
    #gizmoChange() {
        const road = this._selected;
        if (!(road instanceof U3dRoadExtension) || !road.mesh || !this._controlObj) return;
        // 월드 기준 구에서 로컬 경계 상자의 중심을 빼면 도로 메시의 기준점이 됩니다.
        const center = new THREE.Vector3();
        road.geometry?.boundingBox?.getCenter(center);
        road.mesh.position.copy(this._controlObj.position).sub(center);
        if (defined(road.poi)) {
            road.poi.setPosition(/** @type {import('three').Mesh} */ (this._controlObj).position);
        }
    }

    /**
     * 다음 선택 한 번을 건너뛸 기즈모 입력 상태를 기록합니다.
     *
     * @ignore
     */
    #gizmoMouseUp() {
        this._isGizmoMouseUp = true;
    }

    /**
     * 도로 생성 클릭·더블클릭 입력을 등록하고 해제 키를 보관합니다.
     *
     * @ignore
     */
    #addRoadAddEventListener() {
        const clickId = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('click', this.#roadClick.bind(this));
        this._eventKeys.push({type: 'click', id: clickId});
        const dblClickId = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('dblclick', this.#roadDblClick.bind(this));
        this._eventKeys.push({type: 'dblclick', id: dblClickId});
    }

    /**
     * 끝점 선택·이동·종료 입력을 등록하고 해제 키를 보관합니다.
     *
     * @ignore
     */
    #addRoadEditEventListener() {
        const clickId = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('click', this.#selectEditPoint.bind(this));
        const dblClickId = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('dblclick', this.#endEdit.bind(this));
        const moveId = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('mousemove', this.#editRoad.bind(this));
        this._eventKeys.push({type: 'click', id: clickId});
        this._eventKeys.push({type: 'dblclick', id: dblClickId});
        this._eventKeys.push({type: 'mousemove', id: moveId});
    }

    /**
     * 도로 병합 선택 입력과 해제 키를 등록합니다.
     *
     * @ignore
     */
    #addRoadCombineEventListener() {
        const clickId = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).on('click', this.#combineRoadHandler.bind(this));
        this._eventKeys.push({type: 'click', id: clickId});
    }

    /**
     * 두 도로의 선택·사용자 확인·병합 완료 후 편집점 정리를 연결합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #combineRoadHandler(e) {
        const selectedArr = /** @type {Array<import('@U3dRoadExtension').U3dRoadExtension>} */ (this._selected);
        if (selectedArr.length === 2) {
            selectedArr.splice(0, 1);
        }
        this.#selectRoad(e).then((selected) => {
            const road = /** @type {import('@U3dRoadExtension').U3dRoadExtension} */ (selected);
            if (road._isAbsorption || road.center.length < 2 || selectedArr.includes(road)) return;
            selectedArr.push(road);
            if (selectedArr.length === 2) {
                const isCombine = confirm('병합하시겠습니까?');
                if (isCombine) {
                    const road1 = selectedArr[0];
                    const road2 = selectedArr[1];
                    // 병합 입력 두 도로에서 연결할 끝점 조합을 고릅니다.
                    const type = INTERNAL.findCombineType(road1, road2);
                    if (type.length === 2) {
                        return this.getAbsorption(road1, road2, type).then(() => {
                            selectedArr.length = 0;
                        });
                    }
                } else {
                    selectedArr.length = 0;
                }
            }
            return undefined;
        }).catch((error) => {
            console.log(error);
        });
    }

    /**
     * 광선과 카메라를 확인하고 클릭 도로를 원래 값으로 완료합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     * @returns {Promise<import('@U3dRoadExtension').U3dRoadExtension>} 클릭 도로, 광선·카메라·도로가 없으면 문자열 이유로 거절
     *
     * @ignore
     */
    #selectRoad(e) {
        /** @type {DeferredPromise<import('@U3dRoadExtension').U3dRoadExtension>} */
        const promise = deferredPromise();
        const raycaster = new URaycaster();
        if (!defined(raycaster)) {
            promise.reject('undefined raycaster');
            return promise;
        }

        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const camera = app._camera;
        if (!camera) {
            promise.reject('undefined camera');
            return promise
        }

        raycaster.setFromCamera(/** @type {import('three').Vector2} */ ({x: e.normalizedX, y: e.normalizedY}), camera);
        const selected = this.#getSelectObject(e);
        if (defined(selected)) {
            promise.resolve(selected);
        } else {
            promise.reject('undefined selected');
            return promise;
        }
        return promise;
    }

    /**
     * 선택 해제 후 교차 갱신·정렬을 시작하고 종료 이벤트를 통지합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #endEdit(e) {
        /** @type {import('@U3dRoadExtension').U3dRoadExtension | undefined} */
        let targetRoad;
        if (defined(this._selected)) {
            targetRoad = this._roads.find((road) => {
                return road.name === /** @type {import('@U3dRoadExtension').U3dRoadExtension} */ (this._selected).name;
            });
            this.clearSelect();
        }
        if (defined(targetRoad)) {
            this.getIntersections(/** @type {import('@U3dRoadExtension').U3dRoadExtension} */ (targetRoad)).then(() => {
                this._roads.forEach((road) => {
                    road.sortLineAndMesh();
                });
            }).catch(error => {
                __GError__(this, String(error), '3060043');
            });
        }
        this.dispatchEvent({type: 'dblclick', data: e});
    }

    /**
     * 선택 끝점의 축소·확장·거리 오류와 삭제 확인을 연결합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #editRoad(e) {
        if (!defined(this._selected)) return;
        const editPoint = /** @type {import('three').Mesh & {type: string}} */ (this._selected);
        const clickPoint = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).closestPointAtPixel(e);
        if (!clickPoint) return;
        const targetRoad = this._roads.find((road) => {
            return road.name === editPoint.name;
        });
        if (!defined(targetRoad)) return;
        if (targetRoad.origin.length < 2) return;
        let state;
        if (editPoint.type === "end") {
            const targetPoint = targetRoad.origin[targetRoad.origin.length - 1];
            // 편집 방향으로 축소 여부를 판정하고 나머지 거리 검증은 도로에 맡깁니다.
            if (INTERNAL.isReducingRoad(targetRoad, clickPoint, targetPoint, true)) {
                state = ROAD_STATE.REDUCE;
            } else {
                state = targetRoad.checkDistance.call(targetRoad, clickPoint, targetPoint);
            }
        } else {
            const targetPoint = targetRoad.origin[0];
            // 편집 방향으로 축소 여부를 판정하고 나머지 거리 검증은 도로에 맡깁니다.
            if (INTERNAL.isReducingRoad(targetRoad, clickPoint, targetPoint, false)) {
                state = ROAD_STATE.REDUCE;
            } else {
                state = targetRoad.checkDistance.call(targetRoad, clickPoint, targetPoint);
            }
        }
        if (state === ROAD_STATE.CLOSE) {
            this.dispatchEvent({type: 'error', data: {type: 'close', message: '거리가 너무 가깝습니다.'}});
            return;
        } else if (state === ROAD_STATE.MAXIMUM_SIZE) {
            this.dispatchEvent({type: 'error', data: {type: 'maximum size', message: '최대 길이를 초과했습니다. 도로당 100km 까지 지원합니다.'}});
            return;
        } else if (state === ROAD_STATE.REDUCE) {
            const opposite = editPoint.type === 'end' ? targetRoad.origin[0] : targetRoad.origin[targetRoad.origin.length - 1];
            if (clickPoint.distanceTo(opposite) < targetRoad.height) {
                if (confirm('도로를 삭제하시겠습니까?')) this.removeRoad(targetRoad);
                return;
            }
            targetRoad.reducePoint(clickPoint, editPoint.type === 'end' ? 'end' : 'start');
        } else {
            if (editPoint.type === "end")
                targetRoad.addPoint(clickPoint);
            else
                targetRoad.addPoint(clickPoint, "start");
        }
        (/** @type {import('@U3dApp').U3dApp} */ (this._app)).setUpdateDate();
    }

    /**
     * 첫 교차 편집점을 선택하여 하이라이트하고 입력 이벤트를 통지합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #selectEditPoint(e) {
        const raycaster = new URaycaster();
        if (!defined(raycaster)) return;

        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const camera = app._camera;
        if (!camera) return;

        raycaster.setFromCamera(/** @type {import('three').Vector2} */ ({x: e.normalizedX, y: e.normalizedY}), camera);
        const editPoint = raycaster.intersectObjects(this._editPointGroup, true);
        this.clearSelect();
        if (defined(editPoint[0])) {
            const mesh = /** @type {import('three').Mesh} */ (editPoint[0].object);
            this._selected = mesh;
            this.#highLightColor(mesh);
        }
        this.dispatchEvent({type: 'mousemove', data: e});
    }

    /**
     * 현재 도로 입력과 격자 위치·거리 오류·POI 연결을 처리합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #roadClick(e) {
        const position = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).closestPointAtPixel(e, true);
        if (!position) return;
        if (!defined(this._road)) {
            this._road = new U3dRoadExtension({
                name: this.#nextRoadName('road_'),
                type: 'road',
                line: this._roadLine,
                width: this._roadWidth,
                height: this._roadHeight,
                image: this._roadImageUrl,
                _lineWidthScale: this.#lineWidthScale,
                app: this._app,
                dispatcher: this,
            });
            this._roads.push(this._road);
            if (this._road.mesh) this._roadGroup.add(this._road.mesh);
        }
        const road = /** @type {import('@U3dRoadExtension').U3dRoadExtension} */ (this._road);
        const state = road.checkDistance(position);
        if (road.origin.length === 0 && defined(this._grid)) {
            const size = Math.round(2 ** (19 - /** @type {import('@U3dApp').U3dApp} */ (this._app)._zoomLevel) * 100);
            const grid = /** @type {import('three').Mesh} */ (this._grid);
            grid.scale.x = size;
            grid.scale.y = size;
            grid.scale.z = size;
            grid.visible = true;
            grid.position.x = position.x;
            grid.position.y = position.y;
            grid.position.z = position.z + 0.05;
        }
        if (state === ROAD_STATE.CLOSE) {
            this.dispatchEvent({type: 'error', data: {type: 'close', message: '거리가 너무 가깝습니다.'}});
            return;
        } else if (state === ROAD_STATE.MAXIMUM_SIZE) {
            this.dispatchEvent({type: 'error', data: {type: 'maximum size', message: '최대 길이를 초과했습니다. 도로당 100km 까지 지원합니다.'}});
            return;
        } else {
            if (road.addPoint(position)) {
                if (defined(road._startPoi))
                    this._poiGroup.add(road._startPoi);
                if (defined(road._endPoi))
                    this._poiGroup.add(road._endPoi);
            }
            const geo = (/** @type {import('@U3dApp').U3dApp} */ (this._app)).vector3ToGeoGraphic(position);
            road.coordinates.push(geo);
        }
        this.dispatchEvent({type: 'click', data: e});
    }

    /**
     * 도로 입력을 확정하고 가까이 마주 보는 끝을 먼저 연결한 뒤 남은 교차 영역을 처리합니다.
     *
     * @param {import('@U3dMouseEvent').U3dMouseEvent} e 앱 입력 이벤트
     *
     * @ignore
     */
    #roadDblClick(e) {
        const last = /** @type {(import('@U3dRoadExtension').U3dRoadExtension & {_start: import('three').Vector3, _end: import('three').Vector3, _isTRoad: boolean | undefined}) | undefined} */ (this._road);
        this.#finishRoad();
        this.dispatchEvent({type: 'dblclick', data: e});
        if (!this._road && this._grid) this._grid.visible = false;
        if (!last || !this._roads.includes(last)) return;
        last._start = last.origin[0];
        last._end = last.origin[last.origin.length - 1];
        this.#registerEditPoints(last);
        const intersectRoadResult = this.#checkIsTRoad(e, last);
        /** @type {Array<Promise<void>>} */
        const joins = [];
        let joinedEnd = false;
        for (const end of /** @type {Array<'start' | 'end'>} */ (['start', 'end'])) {
            // 차로 수와 무관하게 이 끝에서 자연스럽게 이어지는 도로만 연결합니다.
            const ends = INTERNAL.findAutoJoin(last, end, this._roads);
            if (!ends) continue;
            if (end === 'end') joinedEnd = true;
            joins.push(this.#connectRoads(last, ends[1].road, [end, ends[1].end], ends).catch(error => {
                __GError__(this, String(error), '3060042');
            }));
        }
        if (!joinedEnd && intersectRoadResult && intersectRoadResult.name !== last.name) {
            last._isTRoad = true;
        }
        const ready = joins.length ? Promise.all(joins).then(() => {
            if (this._roads.includes(last)) this.#refreshIntersections();
        }) : this.getIntersections(last, last._isTRoad);
        ready.then(() => {
            this._roads.forEach((road) => {
                road.sortLineAndMesh();
            });
        }).catch(error => {
            __GError__(this, String(error), '3060042');
        });
    }

    /**
     * 일부 도로를 삭제한 뒤에도 기존 도로와 이름이 겹치지 않게 합니다.
     *
     * @param {string} prefix 생성 경로별 이름 접두사
     * @returns {string} 현재 목록에서 사용하지 않는 이름
     *
     * @ignore
     */
    #nextRoadName(prefix) {
        let index = this._roads.length;
        while (this.getRoad(prefix + index)) index++;
        return prefix + index;
    }

    /**
     * 좌표로 복원하거나 입력을 마친 도로의 양 끝을 편집 대상으로 등록합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road 편집할 도로
     *
     * @ignore
     */
    #registerEditPoints(road) {
        const group = road._editPoints;
        if (!group || group.children.length) return;
        road.createEditPoint();
        group.visible = false;
        this._scene.add(group);
        this._editPointGroup.push(...group.children);
    }

    /**
     * 보정 윤곽을 현재 앱의 지리 좌표로 바꾸어 교차 영역을 구성합니다.
     *
     * @param {Array<import('three').Vector3>} vectors 영역 보정 기준 벡터
     * @param {number} width 보정 폭
     * @returns {IntersectionTarget | undefined} 보정 영역, 유효한 수평 구간이 없으면 undefined
     *
     * @ignore
     */
    #updateIntersectMesh(vectors, width) {
        // 교차 영역을 다시 구성할 닫힌 윤곽을 구합니다.
        const vectorList = INTERNAL.getIntersectionOutline(vectors, width);
        if (vectorList === undefined) return undefined;
        const app = /** @type {import('@U3dApp').U3dApp} */ (this._app);
        const result = vectorList.map(point => app.vector3ToGeoGraphic(point));
        // 윤곽을 후속 선 교차 판정에 사용할 도형으로 구성합니다.
        return INTERNAL.createIntersectArea(result);
    }

    /**
     * 같은 도로 이름의 마지막 도로에 교차 선·점을 반영합니다.
     *
     * @param {UAnalyRoadIntersection} info 반영할 교차 선·원본 점
     *
     * @ignore
     */
    #intersectionUpdate(info) {
        /** @type {import('@U3dRoadExtension').U3dRoadExtension | undefined} */
        let road;
        for (const value of this._roads) {
            if (value.name === /** @type {import('three').Object3D & Partial<{_roadName: string}>} */ (info.line)._roadName)
                road = value;
        }
        if (defined(road))
            road.drawIntersection(info.line, info.points, true);
    }

    /**
     * 선택된 도로 메시 또는 그 하위 객체에서 소속 도로를 조회합니다.
     *
     * @param {import('three').Object3D} obj 조회할 메시
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | undefined} 소속 도로 원본, 없으면 undefined
     *
     * @ignore
     */
    #findRoadByMesh(obj) {
        let mesh = obj;
        while (mesh.parent && mesh.parent.uuid !== this._roadGroup.uuid) mesh = mesh.parent;
        return this._roads.find(road => road.mesh === mesh);
    }

    /**
     * 도로 그룹의 첫 광선 교차를 반환합니다.
     *
     * @param {import('@URaycaster').URaycaster} ray 도로 그룹에 적용할 광선
     * @returns {import('three').Intersection | undefined} 첫 교차, 없으면 undefined
     *
     * @ignore
     */
    #intersectRoad(ray) {
        const intersects = ray.intersectObject(/** @type {import('three').Object3D} */ (/** @type {unknown} */ (this._roadGroup)));
        if (!defined(intersects) || intersects.length === 0)
            return undefined;
        return intersects[0];
    }
}

export {UAnalyRoad};
