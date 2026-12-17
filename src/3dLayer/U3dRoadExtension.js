import * as THREE from 'three';
import {defined} from '@union3d/util/defined';
import {defaultValue} from '@union3d/util/defaultValue';
import {UDEF} from '@union3d/core/UDEF';
import {UMesh} from '@union3d/core/mesh/UMesh';
import {U3dPOI} from '@union3d/geometry/U3dPOI';
import {U3dBilboard} from '@union3d/geometry/U3dBilboard';
import {UGroup} from '@union3d/core/UGroup';
import {UMathEngine} from '@union3d/math/UMathEngine';
import {INTERNAL} from '@union3d/3dLayer/U3dRoadExtension.internal';
import {U3dRecoveredFace3} from '@union3d/recover/U3dRecoveredFace3';
import {deferredPromise} from "@union3d/util/deferredPromise";
import {__GError__} from '@U3dMessage';
import {ol} from '@union3d/lib/ol/ol-debug';

const DEBUG = false;
const ROAD_STATE = {NONE: 0, CLOSE: 1, MAXIMUM_SIZE: 2};
const Z_FIGHT_NOMAL_OTP = {polygonOffset: true, polygonOffsetFactor: -10.0, polygonOffsetUnits: 1};
const Z_FIGHT_HIGH_OPT = {polygonOffset: true, polygonOffsetFactor: -20.0, polygonOffsetUnits: 1};
const ROAD_THICKNESS = 0.15;
const DEBUG_GROUP = new UGroup();

/**
 * 원점 목록을 따라 지형 위의 도로 면과 중앙선·차선을 만들고 양 끝 편집과 교차 구간 분할을 처리합니다.
 * 생성 시 line은 편도 차로 수, width는 차로 하나의 폭입니다. 인스턴스의 width에는 두 값을 곱한 편도 폭을 저장합니다.
 * 윗면에 중앙선·차선·흰색 가장자리선을 그리고 교차하는 두 도로의 개별 설정과 도로망 기본값에 따라 진입 정지선을 표시합니다.
 * 지형 또는 입력 높이에서 위로 15cm 두께를 줍니다.
 * 연결부 전용 객체는 createAbsorption()으로 두 도로의 경계와 차선을 잇습니다.
 */
class U3dRoadExtension {
    // 편집·저장에 쓰는 월드 좌표와 렌더링 버퍼의 상대 좌표를 분리합니다.
    #renderOrigin = new THREE.Vector3();
    #paths = [];
    #joints = new Map();
    #autoJoin;
    #intersections = new Map();
    #surfaceDirty = false;

    /**
     * 이 도로만의 차선 두께 배율입니다. null이면 도로망의 공통 배율을 사용합니다.
     *
     * @type {number | null}
     */
    lineWidthScale = null;

    /**
     * 이 도로에 지정한 교차로 방식입니다. null이면 상대 도로의 설정 또는 도로망의 기본값을 따릅니다.
     * 교차하는 두 도로의 노면을 함께 갱신하려면 setIntersectionMode()로 변경합니다.
     *
     * @type {'signal' | 'priority' | null}
     */
    intersectionMode = null;

    constructor(options) {
        options = options || {};
        this.name = defaultValue(options.name, 'U3dRoad');
        this.type = defaultValue(options.type, 'road');
        this.center = [];
        this.coordinates = [];
        this.origin = [];
        this.vertices = [];
        this.lines = [];
        this.faces = [];
        this.uvs = [];
        this.nodes = [];
        this.nodeGroup = new UGroup();
        this.color = '#7a7a7a';
        // 선택 강조로 재질 색이 바뀌어도 이미지에 적용한 노면 색상 여부를 보존합니다.
        this._imageTinted = false;
        const lanes = Number(options.line);
        const width = Number(options.width);
        const height = Number(options.height);
        this.line = Number.isInteger(lanes) && lanes > 0 ? lanes : 1;
        this.width = (Number.isFinite(width) && width > 0 ? width : 10) * this.line;
        this.height = Number.isFinite(height) && height > 0 ? height : 10;
        this.image = defaultValue(options.image, undefined);
        if (defined(this.image)) {
            // 생성자는 로딩을 기다리지 않으므로 자신이 시작한 이미지 요청의 실패를 처리합니다.
            this.setRoadImage(this.image).catch(error => {
                __GError__(this, '도로 이미지 초기화에 실패했습니다. ' + this.image + ' ' + error, '306012');
            });
        }
        this.dispatcher = options.dispatcher;
        this._app = options.app;
        this._drawArg = this._app._drawArg;
        this.length = 0;
        this._layer = defaultValue(options.layer, undefined);
        this.poi = defaultValue(options.poi, undefined);
        this._isAbsorption = defaultValue(options.isAbsorption, false);
        this.#autoJoin = this._isAbsorption && options._autoJoin === true;

        // 선택 시 불투명도를 바꿀 수 있도록 하되 노면이 뒤의 지형과 벽을 가리도록 합니다.
        const param = {color: this.color, transparent: true, depthWrite: true};
        this.material = [
            new THREE.MeshLambertMaterial({...param, ...Z_FIGHT_NOMAL_OTP}),
            new THREE.MeshLambertMaterial({...param, ...Z_FIGHT_HIGH_OPT}),
            new THREE.MeshLambertMaterial({...param, color: '#454545'})
        ];
        // 셰이더를 다시 컴파일하지 않고 개별 배율과 도로망의 최신 배율을 전환합니다.
        const road = this;
        const sharedScale = options._lineWidthScale ?? {value: 1};
        const lineWidthScale = {
            get value() {
                return road.lineWidthScale ?? sharedScale.value;
            }
        };
        INTERNAL.paintLanes(this.material[0], lineWidthScale);
        INTERNAL.paintLanes(this.material[1], lineWidthScale);
        this.geometry = new THREE.BufferGeometry();

        if (this._isAbsorption) {
            this.mesh = new UMesh(this.geometry, this.material);
            this.mesh.name = this.name + "_absorption"
        } else {
            this.mesh = new UMesh(this.geometry, this.material);
            if (!defined(this.mesh)) return;
            this.mesh.name = this.name + "_mesh"

            //차선 생성
            this.#initLines();

            this._show = true;

            //도로 수정점(시작점/끝점)
            this._editPoints = new UGroup();
            this._editPoints.name = "editPoint"
            this._editPoints._roadName = this.name;
        }
    }

    /**
     * 두 도로에서 지정한 끝을 연결하는 도로 면과 차선을 이 연결부 객체에 생성합니다.
     * 두 도로의 방향과 차로 수에 따라 연결할 선과 경계점을 선택합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road1 첫 번째 도로
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road2 두 번째 도로
     * @param {Array<string>} type 도로 순서대로 지정한 두 연결 위치(`start` 또는 `end`)
     * @returns {Promise<void>} 연결부 생성 시 이행하고 연결 위치나 도로 경계가 유효하지 않으면 거절하는 Promise
     */
    async createAbsorption(road1, road2, type) {
        this.#buildConnection(road1, road2, type);
        this._detachConnections();
        for (const [road, end, joint] of [[road1, type[0], 'start'], [road2, type[1], 'end']]) {
            road.#joints.set(this, end);
            this.#joints.set(road, joint);
            road.#updateSurface();
        }
        this.#resetLines();
        this.#refreshRoad(true);
        this._app.setUpdateDate();
    }

    /**
     * 두 도로의 현재 끝 단면을 보간합니다. 폭이나 지형이 바뀌어도 연결부의 양 끝은 입력 도로와 공유합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road1 시작 쪽 도로
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road2 끝 쪽 도로
     * @param {Array<string>} type 각 도로의 연결 위치
     */
    #buildConnection(road1, road2, type) {
        const from = road1.#getSection(type[0], type[0] === 'start');
        const to = road2.#getSection(type[1], type[1] === 'end');
        if (from.center.x === to.center.x && from.center.y === to.center.y) {
            throw new Error('두 도로의 끝점이 겹쳐 연결 구간을 만들 수 없습니다.');
        }
        const distance = Math.max(from.left.distanceTo(to.left), from.right.distanceTo(to.right));
        // 직접 그린 도로를 자동으로 이을 때만 두 끝의 진행 방향을 유지합니다.
        const curve = this.#autoJoin ? INTERNAL.connectionCurve(from, to) : undefined;
        const steps = curve?.steps ?? Math.max(1, Math.floor(distance / this.height));
        const sample = (a, b, t) => curve ? curve.sample(a, b, t) : a.clone().lerp(b, t);

        this.line = Math.max(road1.line, road2.line);
        this.width = Math.max(road1.width, road2.width);
        this.vertices = [];
        this.center = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            this.vertices.push(sample(from.left, to.left, t), sample(from.right, to.right, t));
            this.center.push(sample(from.center, to.center, t));
        }

        this.#paths = Array.from({length: this.line * 2 - 1}, (_, index) => {
            if (index === 0) return this.center;
            // 사라지는 차선은 좁은 쪽 바깥 경계에서 끝나며 반대 방향 연결에서도 좌우를 유지합니다.
            const start = from.lines[index] ?? (index % 2 ? from.left : from.right);
            const end = to.lines[index] ?? (index % 2 ? to.left : to.right);
            return this.center.map((_, i) => sample(start, end, i / steps));
        });
    }

    /**
     * 지정한 끝 단면의 좌우 경계와 각 차선의 위치를 연결 진행 방향에 맞춰 구합니다.
     *
     * @param {string} type 연결할 끝의 구분(`start` 또는 `end`)
     * @param {boolean} reverse 도로 진행 방향과 연결 방향이 반대이면 true
     * @returns {{left: WorldPositionVector3, right: WorldPositionVector3, center: WorldPositionVector3, lines: Array<WorldPositionVector3>}} 연결 방향을 기준으로 정렬한 단면
     */
    #getSection(type, reverse) {
        if ((type !== 'start' && type !== 'end') || this.vertices.length < 4 || this.center.length < 2) {
            throw new Error('연결할 도로의 시작점 또는 끝점을 확인하세요.');
        }

        const index = type === 'start' ? 0 : this.vertices.length - 2;
        const left = this.vertices[index + (reverse ? 1 : 0)];
        const right = this.vertices[index + (reverse ? 0 : 1)];
        const center = type === 'start' ? this.center[0] : this.center[this.center.length - 1];
        const lines = [center];
        for (let i = 1; i < this.line; i++) {
            lines.push(center.clone().lerp(left, i / this.line), center.clone().lerp(right, i / this.line));
        }
        return {left, right, center, lines};
    }

    /**
     * 도로의 시작 또는 끝에 원점을 추가하고 중심선과 지형 높이를 갱신합니다.
     *
     * @param {WorldPositionVector3} point 추가할 월드 좌표
     * @param {string} [type='end'] 추가 방향(`start` 또는 `end`)
     * @returns {boolean} 첫 점을 받거나 갱신하면 true, 끝점이 겹치거나 중심선·곡선을 만들 수 없으면 false
     */
    addPoint(point, type) {
        if (!defined(type))
            type = "end";
        if (this.origin.length > 0) {
            const previous = type === 'start' ? this.origin[0] : this.origin[this.origin.length - 1];
            if (previous.x === point.x && previous.y === point.y) return false;
            this.length += previous.distanceTo(point);
            this.endPoi(point);
        } else {
            this.startPoi(point);
        }

        let isEnd = true;
        if (type === "start") {
            this.origin.unshift(point); // 시작점으로 추가면 origin 앞에 point 추가
            isEnd = false;
        } else {
            this.origin.push(point); // 끝점으로 추가면 origin 뒤에 point 추가
        }

        return this.update(point, true, isEnd);
    }

    /**
     * 선택한 쪽의 끝 구간을 제거하고 남은 끝점과 새 위치 사이의 거리에 따라 구간을 다시 구성합니다.
     *
     * @param {WorldPositionVector3} point 축소할 위치
     * @param {string} [type='end'] 축소 방향(`start` 또는 `end`)
     * @returns {boolean} 도로 갱신 결과. 중심점이 부족하면 false
     */
    reducePoint(point, type) {
        let self = this;

        if (!defined(type))
            type = "end";

        if (type === "start") {
            const closed = findClosedPoint(self.origin[1], this.center);
            let idx = closed.index

            for (let i = 0; i < idx; i++) {
                self.center.splice(i--, 1);
                idx--;
            }

            this.origin.splice(0, 1);
            if (point.distanceTo(this.origin[0]) > this.height / 2) {
                this.origin.unshift(point);
                const centerPoints = splitPoints(this.origin[0], this.origin[1], this.height);
                this.center = appendPointsAryToFront(this.center, centerPoints);
            }

            return this.update(undefined, true, true);
        } else {
            const closed = findClosedPoint(self.origin[self.origin.length - 2], this.center);
            let idx = closed.index

            for (let i = idx; i < self.center.length; i++) {
                self.center.splice(i--, 1);
            }

            this.origin.splice(this.origin.length - 1, 1);
            if (point.distanceTo(this.origin[this.origin.length - 1]) > this.height / 2) {
                this.origin.push(point);
                const centerPoints = splitPoints(this.origin[this.origin.length - 2], this.origin[this.origin.length - 1], this.height);
                this.center = appendPointsAry(this.center, centerPoints);
            }

            return this.update(undefined, true, false);
        }
    }

    /**
     * 이미지를 불러와 도로 윗면에만 같은 텍스처를 적용합니다.
     *
     * @param {string} imageUrl 도로 이미지 URL
     * @returns {Promise<void>} 텍스처 적용 시 이행하고 로드 또는 적용 실패 시 거절하는 Promise
     */
    setRoadImage(imageUrl) {
        const self = this;
        const promise = deferredPromise();

        this._roadImageUrl = imageUrl;
        new THREE.TextureLoader().load(this._roadImageUrl, (texture) => {
            try {
                texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
                texture.minFilter = THREE.NearestFilter;
                texture.generateMipmaps = false;

                self.material.slice(0, 2).forEach((m) => {
                    m.color.set(0xffffff);
                    m.map = texture;
                    m.needsUpdate = true;
                })
                self._imageTinted = false;

                promise.resolve();
            } catch (error) {
                promise.reject(error);
            }
        }, undefined, (err) => {
            console.log('Image loader error' + ' // please Use function [setGridSpriteImage(url, size, opacity) ]', err);
            promise.reject();
        });

        return promise;
    }

    /**
     * 생성자와 같은 차로당 폭을 받아 편도 전체 폭과 도로 형상을 갱신합니다.
     *
     * @param {number} width 차로 하나의 폭. 유한한 양수만 반영합니다.
     */
    setWidth(width) {
        if (!Number.isFinite(width) || width <= 0) return;
        this.width = width * this.line;
        this.update(undefined, true);
        this.dispatcher?._refreshRoadLayout?.(this);
    }

    /**
     * 일반 도로의 편도 차로 수와 차로당 폭을 함께 변경하고 연결부와 교차로를 다시 계산합니다.
     * 연결부의 차로 수와 폭은 양쪽 도로가 결정하므로 연결부에서는 이 호출을 무시합니다.
     * 숫자가 아니면 TypeError, 범위를 벗어나거나 편도 전체 폭이 유한하지 않으면 RangeError가 발생합니다.
     *
     * @param {number} line 편도 차로 수를 나타내는 양의 안전 정수
     * @param {number} [width] 월드 좌표 기준 차로 하나의 폭. 유한한 양수이며 생략 시 기존 차로당 폭 유지
     */
    setLanes(line, width = this.width / this.line) {
        if (this._isAbsorption) return;
        if (typeof line !== 'number' || typeof width !== 'number') {
            throw new TypeError('차로 수와 차로 폭은 숫자여야 합니다.');
        }
        if (!Number.isSafeInteger(line) || line < 1 || width <= 0 || !Number.isFinite(line * width)) {
            throw new RangeError('차로 수는 양의 정수이고 차로 폭과 편도 전체 폭은 유한한 양수여야 합니다.');
        }
        if (line === this.line && line * width === this.width) return;
        if (line !== this.line) {
            this.line = line;
            this.#resetLines();
        }
        this.setWidth(width);
        this._app.setUpdateDate();
    }

    /**
     * 이 도로 또는 연결부의 윗면 색상을 바꾸고 노면 표시와 측면 색상은 유지합니다.
     * 문자열이 아니면 TypeError, 6자리 16진수 색상 형식에 맞지 않으면 RangeError가 발생합니다.
     *
     * @param {string} color 대소문자를 구분하지 않는 #rrggbb 형식의 노면 색상
     */
    setColor(color) {
        if (typeof color !== 'string') throw new TypeError('도로 색상은 문자열이어야 합니다.');
        if (!/^#[0-9a-f]{6}$/i.test(color)) throw new RangeError('도로 색상은 #rrggbb 형식이어야 합니다.');
        this.color = color.toLowerCase();
        this._imageTinted = Boolean(this.material[0].map);
        this.material[0].color.set(this.color);
        this.material[1].color.set(this.color);
        this._app.setUpdateDate();
    }

    /**
     * 이 도로 또는 연결부의 중앙선·차로 구분선·가장자리선·정지선 두께를 조절합니다.
     * null을 전달하면 도로망의 현재 배율을 다시 따릅니다. 도로망이 없으면 1배를 사용합니다.
     * 숫자나 null이 아니면 TypeError, 유한하지 않거나 범위를 벗어나면 RangeError가 발생합니다.
     *
     * @param {number | null} scale 0.5 이상 2 이하의 배율 또는 개별 설정을 해제하는 null
     */
    setLineWidthScale(scale) {
        if (scale !== null) {
            if (typeof scale !== 'number') throw new TypeError('차선 두께 배율은 숫자 또는 null이어야 합니다.');
            if (!Number.isFinite(scale) || scale < 0.5 || scale > 2) {
                throw new RangeError('차선 두께 배율은 0.5 이상 2 이하이어야 합니다.');
            }
        }
        if (scale === this.lineWidthScale) return;
        this.lineWidthScale = scale;
        this._app.setUpdateDate();
    }

    /**
     * 이 도로가 지나는 교차로의 표시 방식을 지정합니다. null을 전달하면 개별 지정을 해제합니다.
     * 실제 적용 방식이 달라진 교차로에서는 양쪽 도로의 정지선과 노면을 함께 갱신합니다.
     * 문자열이나 null이 아니면 TypeError, 지원하지 않는 문자열이면 RangeError가 발생합니다.
     *
     * @param {'signal' | 'priority' | null} mode 신호, 비신호(주도로 우선) 또는 개별 설정 해제
     */
    setIntersectionMode(mode) {
        if (mode !== null && typeof mode !== 'string') {
            throw new TypeError('교차로 방식은 문자열 또는 null이어야 합니다.');
        }
        if (mode !== null && mode !== 'signal' && mode !== 'priority') {
            throw new RangeError('교차로 방식은 signal 또는 priority여야 합니다.');
        }
        if (mode === this.intersectionMode) return;

        const previous = new Map();
        for (const other of this.#intersections.keys()) previous.set(other, this.getIntersectionMode(other));
        this.intersectionMode = mode;

        // 겹친 노면을 담당하는 도로가 바뀔 수 있으므로 양쪽이 같은 방식으로 다시 그려야 합니다.
        let changed = false;
        for (const [other, before] of previous) {
            if (this.getIntersectionMode(other) === before) continue;
            other._refreshIntersectionMode();
            changed = true;
        }
        if (changed) {
            this._refreshIntersectionMode();
            this._app.setUpdateDate();
        }
    }

    /**
     * 두 도로가 만날 때 적용할 교차로 방식을 반환합니다. 상대 도로를 생략하면 이 도로의 설정과 기본값만 확인합니다.
     * 한쪽만 지정하면 그 값을 사용하고 양쪽이 서로 다른 방식을 지정하면 신호 방식을 우선합니다.
     * 양쪽 모두 지정하지 않으면 도로망의 기본값을 사용하며 연결된 분석이 없으면 신호 방식을 사용합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} [other] 같은 도로망에서 교차하는 상대 도로
     * @returns {'signal' | 'priority'} 적용할 교차로 방식
     */
    getIntersectionMode(other) {
        if (this.intersectionMode === 'signal' || other?.intersectionMode === 'signal') return 'signal';
        return this.intersectionMode ?? other?.intersectionMode ?? this.dispatcher?.getIntersectionMode?.() ?? 'signal';
    }

    /**
     * 중심선 보간과 텍스처 반복에 사용하는 간격을 설정하고 도로 형상을 갱신합니다.
     *
     * @param {number} height 선분을 나누는 기준 간격. 유한한 양수만 반영합니다.
     */
    setHeight(height) {
        if (!Number.isFinite(height) || height <= 0) return;
        this.height = height;
        this.update(undefined, true);
    }

    /**
     * 입력 배열을 보관하고 각 위경도 좌표를 월드 좌표로 변환해 기존 도로 끝에 추가합니다.
     *
     * @param {Array<GeoPosition>} coordinates 순서대로 추가할 위경도 좌표
     */
    setCoordinates(coordinates) {
        this.coordinates = coordinates;
        for (let i = 0; i < coordinates.length; i++) {
            const p = coordinates[i];
            const v = this._app.geographicToVector3(p);
            this.addPoint(v);
        }
        this.update(undefined, true);
    }

    /**
     * 윗면의 차선을 포함한 도로를 표시합니다.
     */
    show() {
        if (defined(this.mesh) && !this.mesh.visible) {
            this.mesh.visible = true;
            this._show = true;
            this.#refreshVisibility();
        }
    }

    /**
     * 윗면의 차선을 포함한 도로를 숨깁니다.
     */
    hide() {
        if (defined(this.mesh) && this.mesh.visible) {
            this.mesh.visible = false;
            this._show = false;
            this.#refreshVisibility();
        }
    }

    /** 인접 도로의 노출된 끝면과 교차로 소유권을 현재 표시 상태에 맞춥니다. */
    #refreshVisibility() {
        for (const road of this.#joints.keys()) road.#updateSurface();
        this.dispatcher?._refreshRoadLayout?.(this);
    }

    /**
     * 도로 라벨의 표시 상태를 반환합니다.
     *
     * @returns {boolean} 라벨이 존재하고 표시 중이면 true
     */
    isVisibleLabel() {
        if (!defined(this.poi)) return false;
        return this.poi.visible;
    }

    /**
     * 현재 도로 이름으로 라벨을 생성해 지도에 추가합니다.
     *
     * @param {import('three').Vector3Like} [position] 라벨의 월드 좌표. 생략하면 도로 경계 상자의 중심 또는 첫 원점
     */
    setLabel(position) {
        let poiPosition = new THREE.Vector3();
        if (!defined(position)) {
            // this.mesh.geometry.computeBoundingSphere()
            let roadCenter = this.getRoadCenter();
            if (!defined(roadCenter))
                roadCenter = this.origin[0]

            poiPosition.copy(roadCenter);
        } else {
            poiPosition.copy(position);
        }

        this.poi = new U3dPOI({
            position: poiPosition,
            label: this.name
        });

        if (defined(this.poi))
            this._app.addPOI(this.poi);

        this._drawArg.setUpdateDate();
    }

    /**
     * 편집점 그룹이 있으면 선택용 구와 해당 자원을 제거합니다.
     */
    removeEditPoints() {
        if (!defined(this._editPoints)) return;
        for (const point of this._editPoints.children) {
            point.geometry.dispose();
            point.material.dispose();
        }
        this._editPoints.clear();
        this._drawArg.setUpdateDate();
    }

    /**
     * 지도에서 도로 라벨을 제거하고 라벨 참조를 해제합니다.
     */
    removeLabel() {
        if (!defined(this.poi)) return

        this._drawArg._app.removePOI(this.poi);
        this.poi = undefined;

        this._drawArg.setUpdateDate();
    }

    /**
     * 등록된 도로 라벨을 숨깁니다.
     */
    hideLabel() {
        if (!defined(this.poi)) return
        this.poi.visible = false;

        this._drawArg.setUpdateDate();
    }

    /**
     * 도로 라벨을 표시합니다. 라벨이 없으면 현재 이름으로 생성합니다.
     */
    showLabel() {
        if (!defined(this.poi)) {
            console.log('not setting label. make label now')
            this.setLabel();
        }

        this.poi.visible = true;
        this._drawArg.setUpdateDate();
    }

    /**
     * 기존 라벨을 제거하고 현재 도로 이름과 중심 위치로 다시 생성합니다.
     */
    updateLabel() {
        this.removeLabel();
        this.setLabel();

        this._drawArg.setUpdateDate();
    }

    /**
     * 노드 표시 그룹을 주석 장면에 추가합니다.
     */
    showNodeArea() {
        if (!defined(this.nodeGroup)) return
        this._app._sceneComment.add(this.nodeGroup);

        this._drawArg.setUpdateDate();
    }

    /**
     * 노드 표시 그룹을 주석 장면에서 분리합니다.
     */
    hideNodePoint() {
        if (!defined(this.nodeGroup)) return
        this._app._sceneComment.remove(this.nodeGroup);

        this._drawArg.setUpdateDate();
    }

    /**
     * 도로 이름을 변경합니다. 기존 라벨에 새 이름을 반영하려면 updateLabel()을 호출하십시오.
     *
     * @param {string} newName 새 도로 이름
     */
    editName(newName) {
        this.name = newName;
    }

    /**
     * 도로 원점에 메시의 이동량을 더한 뒤 위경도 좌표로 변환합니다.
     *
     * @returns {Array<GeoPosition>} 원점 순서대로 변환한 좌표 목록
     */
    getCoordinates() {
        const center = this.mesh.position.clone().sub(this.#renderOrigin);
        let coords = [];
        for (let i = 0; i < this.origin.length; i++) {
            const vec3 = new THREE.Vector3();
            if (!defined(vec3)) return coords;

            vec3.addVectors(this.origin[i], center);
            const coord = this._app.vector3ToGeoGraphic(vec3);
            coords.push(coord);
        }
        return coords;
    }

    /**
     * 도로를 저장할 때 쓸 원점 좌표, 차로당 폭, 차로 수, 간격과 표시 설정을 반환합니다.
     * 라벨이 있으면 표시 상태와 위치도 포함합니다.
     *
     * @returns {UAnalyRoadData & {name: string, visible: boolean} & Partial<{labelVisible: boolean, labelcenter: WorldPositionVector3}> | undefined} 도로 저장 데이터. 원점이 두 개 미만이면 undefined
     */
    getParam() {
        const positions = this.getCoordinates();
        if (positions.length < 2) return undefined;

        let param = {
            name: this.name,
            positions: positions,
            width: (this.width / this.line),
            line: this.line,
            height: this.height,
            imageUrl: this._roadImageUrl,
            visible: this._show
        }

        if (defined(this.poi)) {
            param = Object.assign(param, {
                labelVisible: this.poi.visible,
                labelcenter: this.poi._position
            });
        }

        return param
    }

    /**
     * 지형 높이를 다시 조회해 도로 바닥을 갱신합니다. 지형 자료가 없으면 입력 높이를 유지합니다.
     */
    updateHeightByTerrain() {
        if (this.center.length >= 2) this.#refreshRoad(true);
    }

    /**
     * 도로 경계 상자의 중심에 메시 이동량을 반영합니다.
     *
     * @returns {WorldPositionVector3 | undefined} 월드 좌표로 나타낸 중심점. 결과 벡터가 없으면 undefined
     */
    getRoadCenter() {
        const vec3 = new THREE.Vector3();
        if (!defined(vec3)) return undefined;

        this.geometry.computeBoundingBox();
        this.geometry.boundingBox.getCenter(vec3);

        vec3.add(this.mesh.position);
        return vec3;
    }

    /**
     * 입력점과 기존 중심선으로 도로 면, 교차 판정용 윤곽, 차선과 편집점 위치를 갱신합니다.
     * 원점이 두 개 미만이면 도로 면을 만들기 전에 true를 반환합니다.
     *
     * @param {WorldPositionVector3} [point] 새 원점. 생략하면 기존 중심선으로 갱신
     * @param {boolean} [updateHeight] 중심선과 도로 경계에 지형 높이를 반영할지 여부
     * @param {boolean} [isEnd] 새 점의 추가 방향. true이면 끝점, false이면 시작점
     * @returns {boolean} 입력 대기 또는 갱신 성공 시 true, 중심선이나 곡선 생성 실패 시 false
     */
    update(point, updateHeight, isEnd) {
        if (this.origin.length < 2) return true;
        if (defined(point)) {
            if (this.origin.length === 2) {
                const centerPoints = splitPoints(this.origin[0], this.origin[1], this.height);
                this.center = appendPointsAry(this.center, centerPoints);
            } else if (this.origin.length > 2) {
                if (isEnd) { // 끝점 업데이트
                    const lastPoint = this.center[this.center.length - 1];
                    let distance = lastPoint.distanceTo(point);

                    if (distance >= this.height * 2) {
                        const curves = this.computeCurve(point, isEnd);
                        if (defined(curves)) {
                            if (this.center.length > 0) {
                                if (this.center[this.center.length - 1].equals(curves[0]))
                                    curves.splice(0, 1); //점이 겹칠 경우 삭제
                            }
                            this.center = appendPointsAry(this.center, curves);
                            const curveLast = curves[curves.length - 1];

                            if (!curveLast.equals(point)) {
                                const tail = splitPoints(curves[curves.length - 1], point, this.height);
                                this.center = appendPointsAry(this.center, tail);
                            }
                        } else {
                            return false;
                        }
                    } else {
                        this.center.push(point);
                    }
                } else { // 시작점 업데이트
                    const lastPoint = this.center[0];
                    let distance = lastPoint.distanceTo(point);

                    if (distance >= this.height) {
                        const curves = this.computeCurve(point, isEnd);
                        if (defined(curves)) {
                            if (this.center.length > 0) {
                                if (this.center[0].equals(curves[curves.length - 1]))
                                    curves.splice(0, 1); //점이 겹칠 경우 삭제
                            }
                            this.center = appendPointsAryToFront(this.center, curves);
                            const curveStart = curves[0];

                            if (!curveStart.equals(point)) {
                                const tail = splitPoints(point, curves[0], this.height);
                                this.center = appendPointsAryToFront(this.center, tail);
                            }
                        } else {
                            return false;
                        }
                    } else {
                        const centerPoints = [point];
                        this.center = appendPointsAryToFront(this.center, centerPoints);
                    }
                }
            }
        }

        if (this.center.length < 2) return false;
        this.#refreshRoad(updateHeight);
        //editPoint 갱신 /////////////////////////////////////
        if (this._editPoints.children.length > 0) {
            this._editPoints.children.forEach((point) => {
                if (point.type === "start") {
                    point.position.copy(this.center[0]);
                } else {
                    point.position.copy(this.center[this.center.length - 1]);
                }
            })
        }

        return true;
    }

    /**
     * 타일 내부의 중심점과 차선 높이를 다시 구하고 일반 도로 또는 연결부의 지형 보정 기준에 따라 메시를 갱신합니다.
     *
     * @param {{_minx: number, _maxx: number, _miny: number, _maxy: number}} tile 보정할 지형 타일의 월드 좌표 범위
     */
    updateHeightFromTerrain(tile) {
        if (this.center.length < 2) return;
        this.#refreshRoad(true, tile);
    }

    /**
     * 중심선과 경계 높이를 맞추고 도로 면과 차선을 같은 기준점에서 다시 그립니다.
     *
     * @param {boolean} [updateHeight] 지형 높이를 조회할지 여부
     * @param {{_minx: number, _maxx: number, _miny: number, _maxy: number}} [tile] 중심선의 높이를 갱신할 타일
     */
    #refreshRoad(updateHeight, tile) {
        const inTile = point => !tile || (point.x > tile._minx && point.x < tile._maxx &&
            point.y > tile._miny && point.y < tile._maxy);
        const joined = this._isAbsorption && this.#joints.size === 2;
        if (updateHeight) {
            for (const point of this.center) {
                if (joined && (point === this.center[0] || point === this.center[this.center.length - 1])) continue;
                if (!inTile(point)) continue;
                const probe = point.clone();
                probe.z = UDEF.MAX_HEIGHT;
                const hit = this._app.closestPointAtVector3_(probe, true);
                if (hit && Number.isFinite(hit.z) && hit.z > 0 && hit.z !== UDEF.INVALID &&
                    hit.z !== UDEF.TERRAIN_NO_DATA) point.z = hit.z;
            }
        }

        if (!this._isAbsorption) this.vertices = computeVertex(this.center, this.width);
        if (updateHeight) {
            for (let i = 0; i < this.vertices.length; i++) {
                if (joined && (i < 2 || i >= this.vertices.length - 2)) continue;
                const vertex = this.vertices[i];
                const height = this._app.getRenderHeightAtPoint(vertex);
                if (!Number.isFinite(height) || height === UDEF.INVALID || height === UDEF.TERRAIN_NO_DATA) continue;
                if (height > vertex.z || (tile && inTile(vertex) && height !== 0)) vertex.z = height;
            }
        }

        this._shapeVertices = computeShapeVertex(this.vertices);
        createRoadOLGeome.call(this);
        if (!this._isAbsorption) this.#paths = [this.center, ...createRoadLine(this.center, this.width, this.line)];
        // 기준점을 옮겨도 사용자가 이동한 양은 보존하며, 두께는 저장할 원점에 더하지 않습니다.
        this.mesh.position.sub(this.#renderOrigin);
        this.#renderOrigin.copy(this.center[0]);
        this.mesh.position.add(this.#renderOrigin);
        for (const line of this.lines) {
            const lane = this.#paths[line._laneIndex];
            const start = line._startCut && projectOnLine(lane, line._startCut);
            const end = line._endCut && projectOnLine(lane, line._endCut);
            this.#updateLine(line, sliceLine(lane, start, end));
        }
        this.#updateSurface();
        if (!this._isAbsorption) {
            for (const link of this.#joints.keys()) {
                if (!link._isAbsorption || link.#joints.size !== 2) continue;
                // 등록 순서는 연결부의 시작과 끝입니다. 연결부에서는 이 갱신을 다시 전파하지 않습니다.
                const [from, to] = link.#joints.keys();
                const previousLanes = link.line;
                link.#buildConnection(from, to, [from.#joints.get(link), to.#joints.get(link)]);
                // 연결부의 최대 차로 수가 바뀌면 이전 차선 번호와 절단점을 사용할 수 없습니다.
                if (link.line !== previousLanes) link.#resetLines();
                link.#refreshRoad(updateHeight, tile);
            }
        }
    }

    /**
     * 원본 단면과 UV는 편집용으로 유지하고 차선별 표시 구간 및 교차 영역을 반영한 입체 기하를 교체합니다.
     */
    #updateSurface() {
        if (this.vertices.length < 4) return;
        const uv = this.vertices.map((_, i) => getUV(i % 4, this.height / 10));
        this.faces = computeFace(0, this.vertices.length - 2);
        this.uvs = [];
        for (let i = 0; i < this.faces.length; i += 2) {
            const steep = Math.abs(this.vertices[i].z - this.vertices[i + 2].z) > 2 ||
                Math.abs(this.vertices[i + 1].z - this.vertices[i + 3].z) > 2;
            for (const face of [this.faces[i], this.faces[i + 1]]) {
                face.materialIndex = steep ? 1 : 0;
                this.uvs.push([uv[face.a], uv[face.b], uv[face.c]]);
            }
        }

        const ranges = this.#paths.map(() => []);
        for (const line of this.lines) {
            if (line.points.length < 2) continue;
            const path = this.#paths[line._laneIndex];
            const start = line._startCut ? projectOnLine(path, line._startCut).position : 0;
            const end = line._endCut ? projectOnLine(path, line._endCut).position : path.length - 1;
            if (end > start) ranges[line._laneIndex].push([start, end]);
        }
        const joined = new Set();
        for (const [other, end] of this.#joints) if (other.mesh.visible) joined.add(end);
        const intersections = [];
        const corners = [];
        const stopZones = [];
        for (const [other, {contours, ownsSurface: first, drawStopLine}] of this.#intersections) {
            const priority = this.getIntersectionMode(other) === 'priority';
            const neighbors = new Set();
            for (const entry of [...this.#intersections.values(), ...other.#intersections.values()]) {
                for (const ring of entry.contours) neighbors.add(ring);
            }
            for (const contour of contours) {
                // 같은 두 도로가 여러 번 만날 수 있으므로 교차로마다 관통 방향과 주도로를 구합니다.
                const {through, main} = INTERNAL.classifyIntersection(contour, this, other, first);
                const priorityRoad = priority && main;
                const ownsSurface = priority ? main : first;
                intersections.push({contour, ownsSurface, priorityRoad});
                // 모서리와 겹친 노면을 한 도로에서만 생성합니다.
                const curves = INTERNAL.roundCorners(contour, this, other, neighbors);
                for (const curve of curves) corners.push({...curve, ownsSurface});
                if (!drawStopLine && !priorityRoad) continue;
                let start = Infinity, end = -Infinity;
                const points = priorityRoad ? contour : [...contour, ...curves.map(curve => curve.contact)];
                for (const point of points) {
                    const {position} = projectOnLine(this.center, point);
                    start = Math.min(start, position);
                    end = Math.max(end, position);
                }
                if (end <= start) continue;
                if (priorityRoad) {
                    // 교차 판정용 선은 보존하고 윗면의 주도로 점선만 이어 줍니다.
                    INTERNAL.applyPriorityMarkings(ranges, start, end);
                } else {
                    stopZones.push({start, end, through});
                }
            }
        }
        // 연결부에서는 사라지는 점선과 가장자리선을 분리하고 교차로의 진입 방향을 반영합니다.
        const geometry = INTERNAL.buildSurface({
            vertices: this.vertices, paths: this.#paths, ranges, uv, faces: this.faces,
            origin: this.#renderOrigin, thickness: ROAD_THICKNESS, isConnection: this._isAbsorption,
            startCap: !joined.has('start'), endCap: !joined.has('end'),
            intersections, corners, stopZones
        });
        this.geometry.dispose();
        this.geometry = geometry;
        this.mesh.geometry = geometry;
        this.#surfaceDirty = false;
    }

    /**
     * 접합된 일반 도로와 연결부의 양 끝, 교차 도로 이름을 별도 배열에 담습니다.
     * 연결부를 조회하면 시작과 끝 순서를 유지하고 일반 도로를 조회하면 연결부 건너편을 찾습니다.
     *
     * @returns {{connections: Array<UAnalyRoadConnection>, intersections: Array<string>}} 도로 객체를 참조하지 않는 연결·교차 정보
     *
     * @ignore
     */
    _getRoadRelations() {
        /** @type {Array<UAnalyRoadConnection>} */
        const connections = [];
        for (const [neighbor, end] of this.#joints) {
            const link = this._isAbsorption ? this : neighbor;
            const other = this._isAbsorption ? neighbor : [...link.#joints.keys()].find(road => road !== this);
            if (!other) continue;
            connections.push({
                road: other.name, end, otherEnd: other.#joints.get(link),
                link: link.name, automatic: link.#autoJoin,
                line: other.line, width: other.width / other.line
            });
        }
        return {connections, intersections: Array.from(this.#intersections.keys(), road => road.name)};
    }

    /**
     * 끝 단면을 공유하는 두 도로는 별도의 교차로를 만들지 않습니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} other 비교할 도로
     * @returns {boolean} 직접 접합 여부
     */
    _isConnectedTo(other) {
        return this.#joints.has(other);
    }

    /**
     * 다른 연결부나 교차로에 쓰이지 않는 열린 끝인지 확인합니다.
     *
     * @param {string} end 자동으로 이을 도로 끝의 구분(`start` 또는 `end`)
     * @param {number} [trim=0] 접합을 위해 실제로 물릴 평면 거리
     * @returns {boolean} 해당 끝을 자동 연결 후보로 사용할 수 있는지 여부
     */
    _canAutoJoin(end, trim = 0) {
        if (end !== 'start' && end !== 'end') return false;
        if (this._isAbsorption || !this.mesh?.visible || this.center.length < 2 ||
            this.vertices.length !== this.center.length * 2) return false;
        for (const joined of this.#joints.values()) if (joined === end) return false;
        // 다른 쪽 끝의 교차는 유지하고 해당 끝을 줄일 공간만 확인합니다.
        return INTERNAL.hasJoinSpace(this, end, this.#intersections.values(), trim);
    }

    /**
     * 연결을 양쪽에서 해제합니다. 전체 장면을 비울 때에는 재생성 없이 교차 참조도 비웁니다.
     *
     * @param {boolean} [restore=true] 남는 도로의 노출된 끝을 다시 닫을지 여부
     */
    _detachConnections(restore = true) {
        for (const other of this.#joints.keys()) {
            other.#joints.delete(this);
            if (restore) other.#updateSurface();
        }
        this.#joints.clear();
        if (!restore) this.#intersections.clear();
    }

    /**
     * 교차 외곽의 평균 위치를 각 중심선에 투영해 위아래로 떨어져 있는 도로를 구별합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} other 상대 도로
     * @param {Array<import('three').Vector3>} contour 교차 외곽의 월드 좌표
     * @returns {boolean} 두 도로의 두께가 높이 방향으로 겹치는지 여부
     */
    _isLevelCrossing(other, contour) {
        const point = new THREE.Vector3();
        const count = contour.length - 1;
        if (count < 3) return false;
        for (let i = 0; i < count; i++) point.add(contour[i]);
        point.divideScalar(count);
        const z1 = projectOnLine(this.center, point).point.z;
        const z2 = projectOnLine(other.center, point).point.z;
        return Math.abs(z1 - z2) * UMathEngine.getRealScaleAtGoogle(point.y) < ROAD_THICKNESS;
    }

    /**
     * @returns {boolean} 면 또는 차선을 복원할 교차 이력이 있는지 여부
     */
    _hasIntersections() {
        return this.#intersections.size > 0;
    }

    /** 교차로의 표시 방식이 바뀌면 기존 교차 윤곽을 재사용해 노면만 교체합니다. */
    _refreshIntersectionMode() {
        if (this._hasIntersections()) this.#updateSurface();
    }

    /**
     * 전체 교차 재계산에 앞서 잘린 선과 노면을 원래의 단면으로 복원합니다.
     */
    _resetIntersections() {
        if (!this._hasIntersections()) return;
        this.#intersections.clear();
        this.#resetLines();
        for (const line of this.lines) this.#updateLine(line, this.#paths[line._laneIndex]);
        this.#updateSurface();
    }

    /**
     * 도로별 교차 영역을 등록합니다. 차선 분할이 모두 끝나면 기하를 한 번에 교체합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} other 상대 도로
     * @param {Array<Array<import('three').Vector3>>} contours 월드 좌표로 닫힌 교차 윤곽 목록
     * @param {boolean} ownsSurface 신호 교차로의 면과 주도로 우선순위가 같을 때의 면을 담당하는지 여부
     * @param {boolean} [drawStopLine=true] 교차로 진입 차로의 정지선 표시 여부
     */
    _setIntersection(other, contours, ownsSurface, drawStopLine = true) {
        // 새 교차로가 이웃 원호의 반경을 줄일 수 있으므로 반대쪽 도로의 접점도 함께 갱신합니다.
        for (const neighbor of this.#intersections.keys()) neighbor.#surfaceDirty = true;
        this.#intersections.set(other, {contours, ownsSurface, drawStopLine});
        this.#surfaceDirty = true;
    }

    /** 교차 영역이 바뀐 도로와 그 모서리를 공유하는 이웃의 변경분을 반영합니다. */
    _flushSurface() {
        if (this.#surfaceDirty) this.#updateSurface();
        for (const neighbor of this.#intersections.keys()) {
            if (neighbor.#surfaceDirty) neighbor.#updateSurface();
        }
    }

    /**
     * 각 점에 인접점과 진행 방향을 연결해 노드 목록에 추가하고 노드 표시용 구를 생성합니다.
     *
     * @param {Array<WorldPositionVector3>} [pointList] 노드 위치 목록. 생략하면 도로 원점 목록
     */
    createNodes(pointList) {
        let self = this;
        if (!defined(this.nodeGroup)) this.nodeGroup = new UGroup();
        if (!defined(pointList))
            pointList = self.origin;

        for (let i = 0; i < pointList.length; i++) {
            let prev, next;
            if (i === 0)
                prev = pointList[0];
            else
                prev = pointList[i - 1]

            if (i === pointList.length - 1)
                next = pointList[pointList.length - 1]
            else
                next = pointList[i + 1]

            let direction = new THREE.Vector3();
            direction.subVectors(next, pointList[i]).normalize();

            let node = {
                point: pointList[i],
                prev: prev,
                next: next,
                direction: direction
            }

            self.nodes.push(node);
        }

        creatNodeArea.call(self, self.nodes);
    }

    /**
     * 노드 목록을 비우고 주석 장면에서 노드 표시 그룹을 제거한 뒤 참조를 해제합니다.
     */
    removeNodes() {
        this.nodes = [];
        if (!defined(this.nodeGroup)) return;
        this.hideNodePoint();
        for (const node of this.nodeGroup.children) {
            node.geometry.dispose();
            node.material.dispose();
        }
        this.nodeGroup.clear();
        this.nodeGroup = undefined;
    }

    /**
     * 이전 이름을 사용하는 호출에서도 노드와 표시 그룹을 제거합니다.
     *
     * @deprecated removeNodes()를 사용하십시오.
     */
    removeNoeds() {
        this.removeNodes();
    }

    /**
     * 해당 방향의 중심선 두 점을 대체할 2차 베지어 곡선을 9등분합니다.
     *
     * @param {WorldPositionVector3} point 새로 추가한 월드 좌표
     * @param {boolean} [isEnd=true] 끝점 쪽이면 true, 시작점 쪽이면 false
     * @returns {Array<WorldPositionVector3> | undefined} 양 끝을 포함한 곡선 좌표. 제어점이나 곡선을 만들 수 없으면 undefined
     */
    computeCurve(point, isEnd) {
        if (!defined(isEnd))
            isEnd = true;

        let points;
        if (isEnd)
            points = this.getCurvePoints(point);
        else
            points = this.getCurvePointsToStart(point);

        if (!defined(points)) return;

        const curve = new THREE.QuadraticBezierCurve3();
        if (!defined(curve)) return;

        curve.v0 = points.p1;
        curve.v1 = points.p2;
        curve.v2 = points.p3;

        if (DEBUG) debugPOI([points.p1, points.p2, points.p3], 0x0000ff);
        return curve.getPoints(9);
    }

    /**
     * 중심선 끝의 두 점을 꺼내 새 구간과 이어지는 곡선의 제어점을 구성합니다.
     * 방향 변화가 130도를 넘으면 마지막 원점과 누적 거리를 되돌리고 각도 오류를 알립니다.
     *
     * @param {WorldPositionVector3} point 새 끝점
     * @returns {{p1: WorldPositionVector3, p2: WorldPositionVector3, p3: WorldPositionVector3} | undefined} 곡선 제어점. 점이 부족하거나 각도 제한을 넘으면 undefined
     */
    getCurvePoints(point) {
        const length = this.center.length;
        if (length < 2) return

        let p1 = this.center[length - 2];
        let p2 = this.center[length - 1];
        let p3 = point.clone();

        const d12 = new THREE.Vector3();
        if (!defined(d12)) return;
        d12.subVectors(p2, p1).normalize();

        const d23 = new THREE.Vector3();
        if (!defined(d23)) return;
        d23.subVectors(p3, p2).normalize();

        let angle = d12.angleTo(d23);
        angle = (angle * 180 / Math.PI) % 360;

        if (angle > 130) {
            this.length -= this.origin[this.origin.length - 1].distanceTo(this.origin[this.origin.length - 2]);
            this.origin.splice(this.origin.length - 1, 1);
            this.dispatcher.dispatchEvent({
                type: 'error',
                data: {
                    type: 'angle',
                    message: "곡선 각도가 너무 작습니다. (" + Math.abs(180 - angle).toFixed(2) + "˚)",
                    angle: Math.abs(180 - angle)
                }
            });
            return undefined;
        }
        this.center.splice(length - 2, 2);

        const distance = p1.distanceTo(p2);
        p3 = d23.multiplyScalar(distance).add(p2);

        return {p1, p2, p3}
    }

    /**
     * 중심선 앞의 두 점을 꺼내 새 구간과 이어지는 곡선의 제어점을 구성합니다.
     * 방향 변화가 130도를 넘으면 첫 원점을 제거하고 누적 거리를 줄인 뒤 각도 오류를 알립니다.
     *
     * @param {WorldPositionVector3} point 새 시작점
     * @returns {{p1: WorldPositionVector3, p2: WorldPositionVector3, p3: WorldPositionVector3} | undefined} 곡선 제어점. 점이 부족하거나 각도 제한을 넘으면 undefined
     */
    getCurvePointsToStart(point) {
        if (this.center.length < 2) return undefined;
        let p1 = point.clone();
        let p2 = this.center[0];
        let p3 = this.center[1];

        const d12 = new THREE.Vector3();
        if (!defined(d12)) return;
        d12.subVectors(p1, p2).normalize();

        const d23 = new THREE.Vector3();
        if (!defined(d23)) return;
        d23.subVectors(p2, p3).normalize();

        let angle = d23.angleTo(d12);
        angle = (angle * 180 / Math.PI) % 360;

        if (angle > 130) {
            this.length -= this.origin[0].distanceTo(this.origin[1]);
            this.origin.splice(0, 1);
            this.dispatcher.dispatchEvent({
                type: 'error',
                data: {
                    type: 'angle',
                    message: "곡선 각도가 너무 작습니다. (" + Math.abs(180 - angle).toFixed(2) + "˚)",
                    angle: Math.abs(180 - angle)
                }
            });
            return undefined;
        }
        this.center.splice(0, 2);

        const distance = p2.distanceTo(p3);
        p1 = d12.multiplyScalar(distance).add(p2);

        return {p1, p2, p3}
    }

    /**
     * 디버그 모드에서 도로 경계점은 빨간색으로, 중심점은 초록색으로 표시할 POI를 생성합니다.
     */
    debugVertex() {
        if (DEBUG) {
            debugPOI(this.vertices, 0xff0000);
            debugPOI(this.center, 0x00ff00)
        }
    }

    /**
     * 도로 시작 위치를 나타내는 빌보드를 생성합니다.
     *
     * @param {WorldPositionVector3} position 시작 표시를 둘 월드 좌표
     */
    startPoi(position) {
        this._startPoi = U3dBilboard.makeBilboard({position: position, text: 'Start'});
        this._startPoi.name = 'startPoi'
    }

    /**
     * 누적 거리를 표시하는 끝점 빌보드를 생성합니다. 1,000m를 초과하면 km 단위로 표시합니다.
     *
     * @param {WorldPositionVector3} position 거리 표시를 둘 월드 좌표
     */
    endPoi(position) {
        if (defined(this._endPoi)) {
            this._endPoi = undefined;
        }

        let text;
        const length = this.length;
        if (length > 1000)
            text = (length / 1000).toFixed(1) + 'km';
        else
            text = Math.round(length) + 'm';

        this._endPoi = U3dBilboard.makeBilboard({position: position, text: text});
        this._endPoi.name = 'endPoi'
    }

    /**
     * 기존 원점이 있으면 새 점과 기준점 사이의 최소 간격을 먼저 판정한 뒤 누적 길이 제한을 확인합니다.
     *
     * @param {WorldPositionVector3} point 추가할 월드 좌표
     * @param {WorldPositionVector3} [target] 거리 기준점. 생략하면 마지막 원점
     * @returns {number} 허용 시 0, 간격이 height의 두 배 미만이면 1, 누적 길이가 100km를 초과하면 2
     */
    checkDistance(point, target) {
        if (this.origin.length > 0) {
            let last = target;
            if (!defined(target))
                last = this.origin[this.origin.length - 1];

            const distance = last.distanceTo(point);

            if (distance < this.height * 2)
                return ROAD_STATE.CLOSE;

            if (distance + this.length > 100000)
                return ROAD_STATE.MAXIMUM_SIZE;
        }
        return ROAD_STATE.NONE;
    }

    /**
     * 같은 차선의 구간 순서를 유지하면서 각 구간을 중앙선과 좌우 차선 순서로 정렬합니다.
     */
    sortLineAndMesh() {
        const segments = new Map();
        for (const line of this.lines) {
            const index = line._laneIndex;
            if (!segments.has(index)) segments.set(index, []);
            segments.get(index).push(line);
        }

        const lanes = [...segments.keys()].sort((a, b) => a - b);
        const sorted = [];
        for (let i = 0; sorted.length < this.lines.length; i++) {
            for (const lane of lanes) {
                const segment = segments.get(lane)[i];
                if (segment) sorted.push(segment);
            }
        }
        this.lines = sorted;
    }

    /**
     * 도로 이름과 편집 방향을 가진 선택용 구를 아직 연결되지 않은 끝에만 추가합니다.
     */
    createEditPoint() {
        if (!this._editPoints || this.center.length === 0) return;
        if (this._editPoints.children.length) this.removeEditPoints();
        const joined = new Set(this.#joints.values());
        const ends = [this.center[0], this.center[this.center.length - 1]];
        for (const [index, position] of ends.entries()) {
            const type = index === 0 ? 'start' : 'end';
            if (joined.has(type)) continue;
            const geometry = new THREE.SphereGeometry(this.width / 2, 32, 16);
            geometry.computeBoundingSphere();

            const material = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.3,
                depthTest: false
            });
            const sphere = new THREE.Mesh(geometry, material);
            sphere.position.copy(position);
            sphere.name = this.name;
            sphere['type'] = type;
            this._editPoints.add(sphere);
        }
    }

    /**
     * 교차점을 선의 진행 순서로 정렬하고 교차 영역 밖의 논리 선을 남깁니다.
     * 주도로 우선 방식에서는 노면을 그릴 때 주도로의 차로 구분 점선을 이어 줍니다.
     *
     * @param {import('three').Object3D} line 교차하는 중앙선 또는 차선 원본
     * @param {Array<GeoPosition>} points 교차 구간을 나타내는 위경도 좌표
     * @param {boolean} [defer=false] 분석에서 여러 선을 자를 때 노면 갱신을 마지막으로 미룰지 여부
     * @returns {Promise<Array<import('three').Object3D>>} 분할 후 도로 메시의 자식 배열로 이행하는 Promise
     */
    drawIntersection(line, points, defer = false) {
        const index = this.lines.indexOf(line);
        if (index < 0 || line.points.length < 2 || points.length < 2) return Promise.resolve(this.mesh.children);

        // T자 교차 보정 영역과 원래 영역이 겹칠 수 있으므로 각 쌍을 구간으로 유지해 합칩니다.
        const intervals = [];
        for (let i = 0; i + 1 < points.length; i += 2) {
            const a = projectOnLine(line.points, this._app.geographicToVector3(points[i]));
            const b = projectOnLine(line.points, this._app.geographicToVector3(points[i + 1]));
            if (a.position === b.position) continue;
            intervals.push(a.position < b.position ? {start: a, end: b} : {start: b, end: a});
        }
        if (!intervals.length) return Promise.resolve(this.mesh.children);
        intervals.sort((a, b) => a.start.position - b.start.position);
        const merged = [];
        for (const interval of intervals) {
            const previous = merged[merged.length - 1];
            if (!previous || previous.end.position < interval.start.position) {
                merged.push(interval);
            } else if (interval.end.position > previous.end.position) {
                previous.end = interval.end;
            }
        }

        const segments = [];
        // 다른 곳에서 T자로 끝나는 도로도 이 교차로를 지나면 남은 차선이 필요합니다.
        // 실제 끝점까지 잘린 경우에는 sliceLine이 빈 구간을 제외합니다.
        const count = merged.length + 1;
        for (let i = 0; i < count; i++) {
            const start = merged[i - 1]?.end;
            const end = merged[i]?.start;
            const vertices = sliceLine(line.points, start, end);
            if (vertices.length < 2) continue;

            const segment = this.#createLine(line._laneIndex);
            segment._startCut = start ? start.point : line._startCut;
            segment._endCut = end ? end.point : line._endCut;
            this.#updateLine(segment, vertices);
            segments.push(segment);
        }

        this.#removeLine(line);
        this.lines.splice(index, 1, ...segments);
        this.#surfaceDirty = true;
        if (!defer) this._flushSurface();
        return Promise.resolve(this.mesh.children);
    }

    /**
     * 교차 판정용 논리 선을 해제하고 윗면의 모든 노면 표시를 지웁니다.
     */
    removeAllLine() {
        for (const line of this.lines) this.#removeLine(line);
        this.lines = [];
        for (const name of ['roadPaint', 'roadSolid']) {
            const attribute = this.geometry.getAttribute(name);
            if (!attribute) continue;
            attribute.array.fill(-1);
            attribute.needsUpdate = true;
        }
    }

    /** 절단 전 도로의 차선 번호를 복원합니다. */
    #resetLines() {
        this.removeAllLine();
        this.#initLines();
    }

    /** 중앙선과 좌우 차선을 교차 판정에 사용할 순서로 준비합니다. */
    #initLines() {
        for (let i = 0; i < this.line * 2 - 1; i++) this.lines.push(this.#createLine(i));
    }

    /**
     * 별도 표시 메시 없이 교차 판정과 구간 편집에 쓰는 선을 만듭니다.
     *
     * @param {number} laneIndex 중앙선은 0, 이후 안쪽부터 좌우 한 쌍씩 부여한 번호
     * @returns {import('three').Line} 도로 이름과 차선 번호를 보관하는 선
     */
    #createLine(laneIndex) {
        const line = new THREE.Line();
        line._roadName = this.name;
        line._laneIndex = laneIndex;
        line.points = [];
        if (laneIndex === 0) line._type = 'centerLine';
        return line;
    }

    /**
     * 월드 좌표로 교차 판정 도형을 만들고 상대 좌표로 논리 선과 누적 거리를 갱신합니다.
     *
     * @param {import('three').Line} line 갱신할 논리 선
     * @param {Array<WorldPositionVector3>} points 시작부터 끝까지의 월드 좌표
     */
    #updateLine(line, points) {
        line.points = points;
        if (!points.some(point => point.x !== points[0].x || point.y !== points[0].y)) {
            line._olGeom = undefined;
            return;
        }
        createLineOLGeome.call(this, line);
        line.geometry.dispose();
        line.geometry = new THREE.BufferGeometry().setFromPoints(points.map(point => point.clone().sub(this.#renderOrigin)));
        line.position.copy(this.#renderOrigin);
        line.computeLineDistances();
    }

    /**
     * @param {import('three').Line} line 전용 기하와 재질을 해제할 논리 선
     */
    #removeLine(line) {
        line.geometry.dispose();
        line.material.dispose();
    }
}

/**
 * 평면상 가장 가까운 선분에 점을 투영하고 그 선분에서의 비율로 각 교차점의 높이를 보간합니다.
 *
 * @param {Array<WorldPositionVector3>} points 진행 방향으로 정렬된 선
 * @param {WorldPositionVector3} target 투영할 점
 * @returns {{position: number, point: WorldPositionVector3}} 선분 번호에 보간 비율을 더한 위치와 보간된 좌표
 */
function projectOnLine(points, target) {
    let distance = Infinity;
    let position = 0;
    let point = points[0];
    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lengthSq = dx * dx + dy * dy;
        if (lengthSq === 0) continue;
        const ratio = ((target.x - a.x) * dx + (target.y - a.y) * dy) / lengthSq;
        const t = THREE.MathUtils.clamp(ratio, 0, 1);
        const offsetX = target.x - (a.x + t * dx);
        const offsetY = target.y - (a.y + t * dy);
        const squared = offsetX * offsetX + offsetY * offsetY;
        if (squared >= distance) continue;
        distance = squared;
        position = i + t;
        point = a.clone().lerp(b, t);
    }
    return {position, point};
}

/**
 * 두 절단점 사이의 원래 정점을 보존하며 선의 한 구간을 반환합니다.
 *
 * @param {Array<WorldPositionVector3>} points 원래 선
 * @param {{position: number, point: WorldPositionVector3}} [start] 시작 절단점. 생략하면 선의 시작점
 * @param {{position: number, point: WorldPositionVector3}} [end] 끝 절단점. 생략하면 선의 끝점
 * @returns {Array<WorldPositionVector3>} 양 끝점을 포함한 구간. 길이가 없으면 빈 목록
 */
function sliceLine(points, start, end) {
    if (!start && !end) return points;
    const from = start?.position ?? 0;
    const to = end?.position ?? points.length - 1;
    if (to <= from) return [];
    const first = start?.point ?? points[0];
    const last = end?.point ?? points[points.length - 1];
    const middle = points.slice(Math.floor(from) + 1, Math.ceil(to));
    if (!middle.length && Math.hypot(last.x - first.x, last.y - first.y) < 0.001) return [];
    return [first, ...middle, last];
}

function findClosedPoint(point, list) {
    let closed = list[0];
    let index = 0;
    let dist = closed.distanceTo(point);
    for (let i = 1; i < list.length; i++) {
        let calcDist = list[i].distanceTo(point);
        if (calcDist < dist) {
            closed = list[i];
            index = i;
            dist = calcDist;
        }
    }

    return {
        point: point,
        index: index,
        dist: dist
    }
}

/**
 * 교차 판정에 사용하는 차선의 월드 좌표를 위경도 선으로 변환합니다.
 *
 * @this {U3dRoadExtension}
 * @param {import('three').Line} line 교차 판정 도형을 저장할 논리 선
 */
function createLineOLGeome(line) {
    const coordinates = line.points.map(point => {
        const geo = this._drawArg.getWorldToGeographic(point.x, point.y);
        return [geo.x, geo.y];
    });
    line._olGeom = new ol.geom.MultiLineString([coordinates]);
}

/**
 * 도로 외곽을 위경도로 변환하여 교차 판정용 폴리곤을 만듭니다.
 *
 * @this {U3dRoadExtension}
 */
function createRoadOLGeome() {
    let self = this;
    if (self._olGeom)
        self._olGeom = undefined;

    let vectices = this._shapeVertices;
    let coord = [];
    for (let i = 0; i < vectices.length; i++) {
        let p = vectices[i];
        p = self._drawArg.getWorldToGeographic(p.x, p.y);
        const point = [p.x, p.y];
        coord.push(point);
    }

    self._olGeom = new ol.geom.Polygon([coord]);
}

function creatNodeArea(nodeList) {
    let radious = this.width / 2;
    nodeList.forEach((node) => {

        const geometry = new THREE.SphereGeometry(radious, 32, 16);
        const material = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 0.5,
            depthTest: false
        });
        const sphere = new THREE.Mesh(geometry, material);
        sphere.position.copy(node.point);

        this.nodeGroup.add(sphere);
    });
}

function appendPointsAry(result, target) {
    if (target.length === 0) return result;

    // 이미 center가 존재하는경우 (origin.lenght가 2이상인 경우)
    //새로 추가되는 target의 시작점과 기존 center점의 마지막점이 같으면
    // 중복되는 target의 시작점을 제거하여 하나의 배열로 병합
    if (result.length !== 0) {
        const last = result[result.length - 1];
        const first = target[0];
        if (last.equals(first))
            target.splice(0, 1);
    }
    return result.concat(target);
}

function appendPointsAryToFront(result, target) {
    if (target.length === 0) return result;

    if (result.length !== 0) {
        const first = result[0];
        const last = target[target.length - 1];
        if (first.x === last.x && first.y === last.y)
            target.splice(target.length - 1, 1);
    }
    return target.concat(result);
}

function splitPoints(p1, p2, interval) {
    const start = p1.clone();
    const distance = p1.distanceTo(p2);
    const step = Math.floor(distance / interval);
    if (step === 0) return [p1, p2];

    const direction = new THREE.Vector3();
    if (!defined(direction)) return [p1, p2];

    direction.subVectors(p2, p1).normalize();
    let result = [start];
    for (let i = 1; i < step; i++) {
        let point = direction.clone();
        point.multiplyScalar(i * interval);
        point.add(p1);
        result.push(point);
    }
    result.push(p2);
    return result;
}

function getUV(v, ratio) {
    switch (v) {
        case 0 :
            return new THREE.Vector2(0, 0);
        case 1 :
            return new THREE.Vector2(0, 1);
        case 2:
            return new THREE.Vector2(1 * ratio, 0);
        case 3 :
            return new THREE.Vector2(1 * ratio, 1);
    }
}

function computeVertex(points, width) {
    let result = [];
    for (let i = 0; i < points.length - 1; i++) {
        const point = extractRoadPoint(points[i], points[i + 1], width);
        result = result.concat(point)
    }
    const lastPoint = extractRoadPoint(points[points.length - 2], points[points.length - 1], width, true);
    result = result.concat(lastPoint);

    return result;
}

/**
 * 좌우 경계를 서로 반대 방향으로 순회해 첫 점에서 닫히는 도로 외곽을 만듭니다.
 *
 * @param {Array<WorldPositionVector3>} vertices 단면마다 왼쪽과 오른쪽을 번갈아 담은 경계 정점
 * @returns {Array<WorldPositionVector3>} 교차 판정용 외곽 좌표
 */
function computeShapeVertex(vertices) {
    const left = [];
    const right = [];
    for (let i = 0; i < vertices.length; i += 2) {
        left.push(vertices[i]);
        right.push(vertices[i + 1]);
    }
    return left.concat(right.reverse(), left[0]);
}

function computeFace(start, end) {
    let result = [];
    const normal = new THREE.Vector3(0, 0, 1);

    for (let i = start; i < end; i++) {
        //Face 계산
        let face;
        if (i % 2 === 0)
            face = new U3dRecoveredFace3(i, i + 1, i + 2, normal);
        else
            face = new U3dRecoveredFace3(i + 1, i, i + 2, normal)

        result.push(face);
    }
    return result;
}

function extractRoadPoint(point1, point2, width, end) {
    const vector = {
        x: point2.x - point1.x,
        y: point2.y - point1.y,
        z: point2.z - point1.z,
    };
    if (vector.x === 0 && vector.y === 0 && vector.z === 0) return [];

    const uOxz = {x: 0, y: 0, z: 1};
    const vectorVertices = {
        x: vector.y * uOxz.z - vector.z * uOxz.y,
        y: vector.z * uOxz.x - vector.x * uOxz.z,
        z: vector.x * uOxz.y - vector.y * uOxz.x,
    };

    let t = Math.sqrt(1 / (vectorVertices.x * vectorVertices.x + vectorVertices.y * vectorVertices.y + vectorVertices.z * vectorVertices.z));
    t *= width;

    const sidePoint11 = new THREE.Vector3(
        point1.x + vectorVertices.x * t,
        point1.y + vectorVertices.y * t,
        point1.z + vectorVertices.z * t
    );

    const sidePoint12 = new THREE.Vector3(
        point1.x - vectorVertices.x * t,
        point1.y - vectorVertices.y * t,
        point1.z - vectorVertices.z * t
    );

    const sidePoint21 = new THREE.Vector3(
        point2.x + vectorVertices.x * t,
        point2.y + vectorVertices.y * t,
        point2.z + vectorVertices.z * t
    );

    const sidePoint22 = new THREE.Vector3(
        point2.x - vectorVertices.x * t,
        point2.y - vectorVertices.y * t,
        point2.z - vectorVertices.z * t
    );

    if (isNaN(sidePoint21.x)) return [];

    if (end)
        return [sidePoint22, sidePoint21]
    else
        return [sidePoint12, sidePoint11]
}

function createRoadLine(centers, width, line) {
    let linePoint = [];

    let div = width / line;

    for (let l = 1; l < line; l++) {
        let leftLine = [];
        let rightLine = [];
        for (let i = 0; i < centers.length - 1; i++) {
            const point = extractRoadPoint(centers[i], centers[i + 1], div * l);
            leftLine.push(point[0]);
            rightLine.push(point[1]);
        }
        const lastPoint = extractRoadPoint(centers[centers.length - 2], centers[centers.length - 1], div * l, true);
        leftLine.push(lastPoint[0]);
        rightLine.push(lastPoint[1]);

        linePoint.push(leftLine);
        linePoint.push(rightLine);
    }

    return linePoint;
}

function debugPOI(ary, color) {
    for (let i = 0; i < ary.length; i++) {
        DEBUG_GROUP.add(new U3dPOI({
            label: i,
            position: ary[i],
            color: color
        }));
    }
}

export {U3dRoadExtension};
