// @ts-check
import {UAnaly} from '@UAnaly';
import {defaultValue} from '@util/defaultValue';
import {defined} from '@util/defined';
import * as THREE from 'three';
import {deferredPromise} from '@util/deferredPromise';
import {UDEF} from '@union3d/core/UDEF';
import {URaycaster} from '@URaycaster';
import {UGroup} from '@union3d/core/UGroup';
import {UBufferGeometry} from '@UBufferGeometry';
import {UMesh} from '@UMesh';
import {__GInfo__, __GError__} from '@U3dMessage';
import {getRootIndexRanges} from '@union3d/lib/meshBVH/src/core/build/geometryUtils';
import {OrientedBox} from '@union3d/lib/meshBVH/src/math/OrientedBox';
import {INTERNAL as SUN_INTERNAL} from '@union3d/analy/UAnalySun.internal';

/** @type {import('three').Matrix4} */
const TMP_WORLD = new THREE.Matrix4();
/** @type {import('three').Vector3} */
const V_LOCAL = new THREE.Vector3();
/** @type {import('three').Vector3} */
const P_LOCAL = new THREE.Vector3();
/** @type {import('three').Vector3} */
const N_LOCAL = new THREE.Vector3();

/**
 * @type {Record<number, {min: number, max: number, color: string}>}
 *
 * @ignore
 */
const defaultStyleRanges = {
    0:   {min: 0,   max: 60,       color: "rgb(255,0,0)"},
    60:  {min: 60,  max: 120,      color: "rgb(255,85,0)"},
    120: {min: 120, max: 180,      color: "rgb(255,170,0)"},
    180: {min: 180, max: 240,      color: "rgb(255,255,0)"},
    240: {min: 240, max: 300,      color: "rgb(170,255,0)"},
    300: {min: 300, max: 360,      color: "rgb(85,255,0)"},
    360: {min: 360, max: Infinity, color: "rgb(0,255,0)"},
};

/** @type {import('@URaycaster').URaycaster} */
const invisibleRay = new URaycaster({usevisible: false});
const TEMP_BOX =  new THREE.Box3();
const TEMP_BOX2 =  new THREE.Box3();


/**
 * ~extends import('@UAnaly').UAnaly <br>
 * `일조량` 분석 클래스 <br/>
 * 3D 월드에서 태양 관련 분석과 일조량 분석을 위해 사용되는 클래스입니다.
 * @group analysis
 * @extends {UAnaly}
 *
 * @example
 * const analy = app.activeAnalysis('SunAmount');
 * await analy.active();
 */
class UAnalySun extends UAnaly {
    /** @type {object | undefined} */ _light;
    /** @type {number} */ _measureRadius;
    /** @type {import('@union3d/draw/UDraw').UDraw | undefined} */ draw;
    /** @type {Function | undefined} */ _onDrawEnd;
    /** @type {number} */ _drawInterval;
    /** @type {Record<number, {min: number, max: number, color: string}>} */ _userStyle;
    /** @type {boolean} */ _needUpdateUserStyle;
    /** @type {Function | undefined} */ _afterClik;
    /** @type {Array<object>} */ _sunPositions;
    /** @type {Array<object>} */ _sunNormals;
    /** @type {string | undefined} */ _clickId;
    /** @type {import('@URenderer').URenderer | undefined} */ _render;
    /** @override
     *
     * @type {import('@union3d/core/UScene').UScene | undefined}
     * */ _sceneComment;
    /** @type {string} */ mode;

    /** @type {import('@UBufferGeometry').UBufferGeometry | undefined} */ #sharedGeometry;
    /** @type {Record<string, import('three').MeshBasicMaterial>} */ #sharedMaterials;
    /** @type {import('@URaycaster').URaycaster} */ #raycaster;
    /** @type {Function | undefined} */ #styleFun;
    /** @type {Map<string, import('@union3d/core/UGroup').UGroup>} */ #cubeGroup;
    /** @type {string} */ #drawType;
    /** @type {Map<string, {world: import('three').Vector3, normal: import('three').Vector3, amount: number}>} */ #analysisData;
    /** @type {number} */ #sunIdCounter;
    /** @type {import('three').DataArrayTexture | undefined} */ #sunTex;
    /** @type {number} */ #sunTexCapacity;
    /** @type {Float32Array | undefined} */ #sunBuffer;
    /** @type {Map<string, number>} */ #sunDataSlots;
    /** @type {Set<string>} */ #dirtySunData;
    /** @type {boolean} */ #sunDataRebuild;
    /** @type {UAnalySunSpatialCache} */ #sunSpatialCache = {index: null, count: 0, radius: NaN, textureLimit: 0};
    /** @type {boolean} */ #sunSpatialRebuild = true;
    /** @type {import('three').Matrix4} */ #tmpWorldMat;
    /** @type {import('three').Matrix4} */ #tmpInstMat;
    /** @type {import('three').Matrix4} */ #tmpToLocalMat;
    /** @type {import('three').Matrix3} */ #tmpNormalMat;

    /**
     * @param {UAnalySunCO} [opt={}]
     */
    constructor(opt = {}) {
        super();
        this.name = defaultValue(opt.name, 'SunAmount');
        this._light = undefined;

        this._measureRadius = 30;
        this.draw = undefined;
        this._onDrawEnd = undefined;
        this._drawInterval = 15;
        this._userStyle = defaultStyleRanges;
        this._needUpdateUserStyle = true;
        this._afterClik = undefined;
        this._sunPositions = [];
        this._sunNormals = [];

        this.#sunIdCounter = 0;
        this.#analysisData = new Map();
        this.#drawType = "color";
        this.#cubeGroup = new Map();
        this.#sharedGeometry = undefined;
        this.#sharedMaterials = {};
        this.#raycaster = new URaycaster();
        this.#styleFun = undefined;

        this.#sunTex = undefined;
        this.#sunTexCapacity = 0;
        this.#sunBuffer = undefined;
        this.#sunDataSlots = new Map();
        this.#dirtySunData = new Set();
        this.#sunDataRebuild = true;

        this.#tmpWorldMat  = new THREE.Matrix4();
        this.#tmpInstMat   = new THREE.Matrix4();
        this.#tmpToLocalMat = new THREE.Matrix4();
        this.#tmpNormalMat = new THREE.Matrix3();
    }

    /** @override */
    active() {
        super.active.call(this);
        const self = this;
        self._light = (/** @type {import('@union3d/app/U3dApp').U3dApp} */(self._app)).getLight();
    }

    /**
     * @param {string} mode
     */
    setMode(mode) {
        if (mode !== UDEF.SUN_AMOUNT_MODE.POINT && mode !== UDEF.SUN_AMOUNT_MODE.AREA) {
            throw new Error('\'' + mode + '\' is not supported. support mode: [\'point\' \'area\']');
        }
        this.mode = mode;
        this.#removeEventListener();
        this.#addEventListener();
    }

    /** @override */
    deactive() {
        if (!this._isActive) return;
        super.deactive.call(this);
        this.#removeEventListener();
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        (/** @type {import('@URenderer').URenderer} */(app_.getRenderer()))?.activePass(UDEF.POSTPASS.SUNAMOUNT, false);
    }

    /** @override */
    clear() {
        this.#analysisData.clear();
        this.#sunDataSlots.clear();
        this.#dirtySunData.clear();
        this.#sunDataRebuild = true;
        // 분석 자료를 비울 때 이에 대응하는 공간 조회 텍스처도 함께 해제합니다.
        SUN_INTERNAL.clearSpatialCache(this.#sunSpatialCache);
        this.#sunSpatialRebuild = true;

        this._sunPositions = [];
        this._sunNormals = [];

        try {
            if (this.#drawType === "color")
                this.clearSunAmountPass();
            else
                this.clearSunAmountCube();
        } catch (e) {
            __GError__(this, "일조량분석 초기화 오류! " + (e instanceof Error ? e.message : String(e)), '8522644');
        }
    }

    /**
     * 색상 표출과 대기 중인 자료 갱신을 초기화합니다.
     */
    clearSunAmountPass() {
        // 패스가 아직 없거나 이미 해제됐어도 분석기가 소유한 조회 자료는 정리합니다.
        SUN_INTERNAL.clearSpatialCache(this.#sunSpatialCache);
        this.#sunSpatialRebuild = true;
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        if (!defined(app_)) return;

        const render = /** @type {import('@URenderer').URenderer} */(app_.getRenderer());
        const sunAmountPass = render?.getPass(UDEF.POSTPASS.SUNAMOUNT)?.instance;
        if (sunAmountPass === undefined) return;

        sunAmountPass._pendingUpdate = undefined;
        SUN_INTERNAL.applySpatialCache(this.#sunSpatialCache, sunAmountPass);
        sunAmountPass.uniforms['sunAmountData'].value = null;
        sunAmountPass.uniforms['sunCount'].value = 0;
        sunAmountPass.uniforms['userStyleData'].value = null;
        sunAmountPass.uniforms['styleCount'].value = 0;
        sunAmountPass.uniforms['radius'].value = 0;
        this._needUpdateUserStyle = true;
    }

    clearSunAmountCube() {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        if (!defined(app_)) return;

        for (const group of this.#cubeGroup.values()) {
            for (const mesh of group.children) {
                UDEF.disposeResource(mesh);
            }
            group.children = [];
            app_._scene.remove(group);
        }

        if (this.#sharedGeometry) this.#sharedGeometry.dispose();
        this.#sharedGeometry = undefined;

        for (let material of Object.values(this.#sharedMaterials)) {
            material.dispose();
        }
        this.#sharedMaterials = {};

        this.#cubeGroup.clear();
    }

    /**
     * @param {string} name
     */
    removeSunAmountByName(name) {
        if (!defined(name) || typeof name !== "string") return;

        if (this.#drawType === "color")
            this.#removeSunAmountShader(name);
        else
            this.#removeSunAmountCube(name);
    }

    /**
     * @override
     *
     * @param {object} app
     */
    setApp(app) {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(app);
        /** @ignore */
        this._app = app_;
        /** @ignore */
        this._drawArg = app_._drawArg;
        this._render = /** @type {import('@URenderer').URenderer} */(app_.getRenderer());
        this._sceneComment = app_._sceneComment;
    }

    /**
     * @param {Record<number, {min: number, max: number, color: string}>} style
     */
    setUserStyle(style) {
        const self = this;
        if (typeof style === "object") {
            self._userStyle = style;
            self._needUpdateUserStyle = true;
        }
    }

    /**
     * @param {number} interval
     */
    setDrawInterval(interval) {
        const self = this;
        if (typeof interval === "number")
            self._drawInterval = interval;
    }

    /**
     * @param {number} radius
     */
    setMeasureRadius(radius) {
        const self = this;
        self._measureRadius = Number(radius);
    }

    /**
     * @param {Function} callback
     */
    setAfterClick(callback) {
        const self = this;
        if (typeof callback === "function") {
            self._afterClik = callback;
        }
    }

    /**
     * 설정된 시간과 위치의 일조 구간을 계산하고 요청한 방식으로 표출합니다.
     * 표출 방식에 필요한 표면 자료를 함께 준비합니다.
     *
     * @param {Date} start 분석 시작 시간
     * @param {Date} end 분석 종료 시간
     * @param {GeoPosition} position 일조량 분석을 수행할 지점 - 위경도 좌표
     * @param {number} [step=1] 분석 시간 간격(분)
     * @param {DrawSunOpt} [drawOpt={}] 일조량 분석 결과 가시화 옵션
     * @param {number} [dist=5000] 태양 광선 길이와 검색 반경(엔진 거리 단위)
     * @returns {Array<object>} 일조량 분석 결과를 담은 배열
     */
    analySunAmount(start, end, position, step = 1, drawOpt = {}, dist = 5000) {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        if (!defined(app_)) return [];

        const light = /** @type {import('@union3d/env/ULight').ULight | undefined} */(app_.getLight());
        if (!light) return [];

        /** @type {Array<import('three').Object3D & InstanceMeshLike>} */ const targets = [];
        /** @type {Array<import('three').Intersection & SunIntersectTarget>} */ const intersects = [];

        let result = /** @type {Array<object>} */(/** @type {unknown} */(light.analySunAmount(
            start, end, position, step, dist, drawOpt.isDraw ? intersects : undefined,
            drawOpt.isDraw ? targets : undefined,
            Boolean(drawOpt.isDraw && (!drawOpt.type || drawOpt.type === 'color')),
        )));
        if (!defined(result)) return [];

        this.#drawType = drawOpt.type ? drawOpt.type : "color";

        if (drawOpt.isDraw) {
            drawOpt.styleFun = drawOpt.styleFun ? drawOpt.styleFun : this.#setStyleDrawSunAmount.bind(this);
            this.#styleFun = drawOpt.styleFun;
            drawOpt.name = drawOpt.name ? drawOpt.name : `지점 분석 ${this.#sunIdCounter}번`;
            this.#sunIdCounter += 1;

            if (this.#drawType === "color")
                this.#drawSunAmountOfShader(position, result, /** @type {Array<InstanceMeshLike>} */(targets), /** @type {string} */(drawOpt.name));
            else {
                let total = 0;
                /** @type {Array<{amount: number}>} */(result).forEach((r) => {
                    total += r.amount;
                });

                drawOpt.boxWidth = drawOpt.boxWidth ? drawOpt.boxWidth : 1;
                drawOpt.boxNum = drawOpt.boxNum ? drawOpt.boxNum : 6;
                drawOpt.usePlane = drawOpt.usePlane ? drawOpt.usePlane : true;

                const vector = app_.geographicToVector3(position);
                let intersect = this.#checkCollisionTarget(vector, intersects);

                this.#drawSunAmountOfCube(light, total, vector, drawOpt, intersect);
            }
        }
        return result;
    }

    /**
     * 화면에 출력되는 일조량 분석 결과 3D 큐브를 반환하는 함수.
     * @return {Array<import('three').Object3D>} 분석 결과 3D 큐브가 담긴 배열
     */
    getSunAmountDrawMeshes() {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        return /** @type {Array<import('three').Object3D>} */(/** @type {unknown} */(app_.getSunAmountDrawMeshes()));
    }

    /**
     * 분석 결과 3D 큐브 이름을 파라미터로 받아 해당 큐브를 제거하는 함수.
     * @param {string} name 제거할 분석 결과 3D 큐브의 이름
     */
    removeAnalySunAmount(name) {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        app_.removeAnalySunAmount(name);
    }

    /**
     * @param {string} name
     *
     * @ignore
     */
    #removeSunAmountShader(name) {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        const render = /** @type {import('@URenderer').URenderer} */(app_?.getRenderer());

        if (!defined(app_) || !defined(render)) return;

        const pass = render.getPass(UDEF.POSTPASS.SUNAMOUNT)?.instance;
        if (!defined(pass)) return;

        if (this.#analysisData.delete(name)) {
            this.#sunDataSlots.delete(name);
            this.#dirtySunData.delete(name);
            this.#sunDataRebuild = true;
            this.#sunSpatialRebuild = true;
        }

        pass.uniforms['sunAmountData'].value = this.#sunTex ?? null;
        pass.uniforms['sunCount'].value = this.#analysisData.size;
        pass.uniforms['radius'].value = this._measureRadius;
        this.#queueSunAmountPassUpdate(pass);
    }

    /**
     * @param {string} name
     *
     * @ignore
     */
    #removeSunAmountCube(name) {
        if (!defined(name) || typeof name !== 'string') return;

        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        if (!defined(app_)) return;

        const group = this.#cubeGroup.get(name);
        if (group) {
            app_._scene.remove(group);
            this.#cubeGroup.delete(name);
        }
    }

    /**
     * @param {GeoPosition} position
     * @param {Array<object>} result
     * @param {Array<InstanceMeshLike>} targets
     * @param {string} name
     *
     * @ignore
     */
    #drawSunAmountOfShader(position, result, targets, name) {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        const render = /** @type {import('@URenderer').URenderer} */(app_?.getRenderer());

        if (!defined(app_) || !defined(render)) return;

        targets = Array.isArray(targets) ? targets : [];

        const world = app_.geographicToVector3(position);
        let meshes = this.#getClosetIntersect(targets, world);
        if (!meshes || meshes.length === 0) return;

        const totalAmount = getTotalSumAmount(/** @type {Array<{amount: number}>} */(result));
        let normal = this.#getClosestNormal(meshes[0], world);

        try {
            const pass = render.getPass(UDEF.POSTPASS.SUNAMOUNT)?.instance;
            if (!defined(pass)) return;

            render.activePass(UDEF.POSTPASS.SUNAMOUNT, true);

            const prevData = this.#analysisData.get(name);

            if (defined(prevData)) {
                if (!prevData.world.equals(world)) this.#sunSpatialRebuild = true;
                prevData.amount = totalAmount;
                prevData.world.copy(world);
                prevData.normal.copy(normal);
            } else {
                this.#sunDataSlots.set(name, this.#analysisData.size);
                this.#analysisData.set(name, {world, normal, amount: totalAmount});
            }
            this.#dirtySunData.add(name);
            if (this._needUpdateUserStyle) {
                pass.uniforms['userStyleData'].value = this.#createStyleTexture();
                pass.uniforms['styleCount'].value = Object.keys(this._userStyle).length;
                this._needUpdateUserStyle = false;
            }
            pass.uniforms['radius'].value = this._measureRadius;
            this.#queueSunAmountPassUpdate(pass);
        } catch (e) {
            __GError__(this, "일조량을 그릴 수 없습니다. " + (e instanceof Error ? e.message : String(e)), '8528160');
        }
    }

    /**
     * @param {import('three').Vector3} vector
     * @param {Array<SunIntersectTarget & {point: import('three').Vector3}>} sunIntersects
     * @return {SunIntersectTarget | undefined}
     *
     * @ignore
     */
    #checkCollisionTarget(vector, sunIntersects) {
        let target;
        let minDist = Infinity;

        for (const item of sunIntersects) {
            let worldPoint = item.point;
            const dist = vector.distanceTo(worldPoint);
            if (dist < minDist) {
                minDist = dist;
                target = item;
            }
        }

        return target;
    }

    /**
     * InstancedMesh2, InstancedMesh와 일반 메시의 실제 표면을 월드 상자와 검사합니다.
     *
     * @param {InstanceMeshLike | undefined} mesh
     * @param {import('three').Box3} cubeBox 월드 좌표계 박스
     * @param {number} [instanceId] 특정 인스턴스만 검사(생략 시 전체 검사)
     * @returns {boolean} 충돌 여부
     *
     * @ignore
     */
    #checkCollision(mesh, cubeBox, instanceId = undefined) {
        if (!mesh) return false;
        const geo = mesh.geometry;
        if (!geo) return false;

        if (!geo.boundsTree && UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE) geo.computeBoundsTree?.();

        const toLocal = this.#tmpToLocalMat ??= new THREE.Matrix4();

        if (!mesh.isInstancedMesh2 && !mesh.isInstancedMesh) {
            toLocal.copy(mesh.matrixWorld).invert();
            return this.#intersectsGeometryBox(geo, cubeBox, toLocal);
        }

        if (!geo.boundingBox) geo.computeBoundingBox();

        if (instanceId !== undefined && instanceId !== null) {
            return this.#isInstanceIntersectsBox(mesh, instanceId, cubeBox);
        }

        const count = mesh.count ?? 0;
        for (let i = 0; i < count; i++) {
            if (mesh.isInstancedMesh2 && mesh.getActiveAndVisibilityAt && !mesh.getActiveAndVisibilityAt(i)) continue;
            if (this.#isInstanceIntersectsBox(mesh, i, cubeBox)) return true;
        }

        return false;
    }

    /**
     * @param {object} light
     * @param {number} total
     * @param {import('three').Vector3} vector
     * @param {DrawSunOpt} drawOpt
     * @param {SunIntersectTarget | undefined} intersect
     *
     * @ignore
     */
    #drawSunAmountOfCube(light, total, vector, drawOpt, intersect) {
        if (!defined(light) || !defined(this._app)) return;
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);

        const width = drawOpt.boxWidth;
        const boxNum = drawOpt.boxNum;
        const name = drawOpt.name;
        if (!width || !boxNum || !name) return;

        if (this.#cubeGroup.has(name)) {
            __GInfo__(this, `[${name}] : 중복된 이름의 분석결과가 존재합니다. `, "5614521");
            return;
        }

        const half = boxNum / 2;
        const center = vector.clone().floor();
        const start = center.clone().subScalar(half);
        const end = center.clone().addScalar(half);

        const rootBox = new THREE.Box3(start, end);

        const group = /** @type {import('@union3d/core/UGroup').UGroup & {_totalSunAmount: number}} */(new UGroup());
        group.name = name;
        group._totalSunAmount = total;
        app_._scene.add(group);

        const intersectCubes = this.#findIntersectingCubes(rootBox, this.#cubeGroup, total, group.uuid);
        const cubes = this.#createCubesOptimized(start, boxNum, width);

        /** @type {import('three').Plane | undefined} */
        let plane = undefined;
        if (drawOpt.usePlane && intersect?.object?.geometry?.classtype !== "UPlaneBufferGeometry") {
            (/** @type {import('@URenderer').URenderer} */(app_.getRenderer())).localClippingEnabled = true;
            const info = this.#getIntersectNormal(center, intersect?.object);
            if (defined(info)) {
                plane = new THREE.Plane().setFromNormalAndCoplanarPoint(info.normal, info.point);
            }
        }

        for (const cube of cubes) {
            if (!this.#checkCollision(intersect?.object, cube, intersect?.instanceId)) continue;

            const mesh = /** @type {import('@UMesh').UMesh & {total: number, setManualUpdate: function(): void}} */(this.#acquireCubeMesh(cube));

            if (plane && plane.distanceToPoint(mesh.position) + (width / 2) < 0) continue;

            let intersectCube = undefined;
            let count = 0;
            let intersectTotal = 0;
            for (let i = 0; i < intersectCubes.length; i++) {
                const intersectCube = /** @type {import('three').Object3D & {total: number}} */(intersectCubes[i]);
                if (mesh.position.distanceTo(intersectCube.position) < (width / 2)) {
                    intersectTotal += intersectCube.total;
                    count++;
                    if (intersectCube.parent)
                        intersectCube.parent.remove(intersectCube);

                    intersectCubes.splice(i, 1);
                    i--;
                }
            }
            let amount = count > 0 ? (intersectTotal + total) / (count + 1) : total;

            mesh.total = amount;
            const color = drawOpt.styleFun?.call(this, mesh, amount) || this.#setStyleDrawSunAmount(mesh, amount);

            const cachedMaterial = this.#getCubeMaterialOptimized(color, plane);
            if (!mesh.material || mesh.material !== cachedMaterial) {
                (/** @type {import('three').Material} */(mesh.material))?.dispose();
                mesh.material = cachedMaterial;
            }

            group.add(mesh);
            mesh.setManualUpdate();
        }

        group.scale.multiplyScalar(width);
        this.#cubeGroup.set(name, group);
    }

    /**
     * 누적 자료 갱신을 다음 표출 직전으로 모읍니다.
     * 같은 패스의 후속 요청은 이전 예약을 대체하고 그 시점의 전체 자료를 반영합니다.
     *
     * @param {import('@union3d/postProcess/SunAmountPass').SunAmountPass} sunAmountPass
     */
    #queueSunAmountPassUpdate(sunAmountPass) {
        sunAmountPass._pendingUpdate = () => {
            try {
                this.#updateSunAmountPass(sunAmountPass);
            } catch (e) {
                __GError__(this, "일조량을 그릴 수 없습니다. " + (e instanceof Error ? e.message : String(e)), '8528160');
            }
        };
    }

    /**
     * 변경된 분석 자료를 기존 슬롯과 형식으로 표출 버퍼에 기록합니다.
     * 삭제·초기화·용량 변경 뒤에는 Map 순서로 전체 슬롯을 다시 배치합니다.
     *
     * @param {SunAmountPassLike} sunAmountPass
     *
     * @ignore
     */
    #updateSunAmountPass(sunAmountPass) {
        if (!sunAmountPass) return;

        if (this.#analysisData.size === 0) {
            sunAmountPass.uniforms['sunAmountData'].value = this.#sunTex ?? null;
            sunAmountPass.uniforms['sunCount'].value = 0;
            // 빈 표출에 이전 셀 참조가 남지 않도록 공간 자료도 비웁니다.
            SUN_INTERNAL.clearSpatialCache(this.#sunSpatialCache);
            SUN_INTERNAL.applySpatialCache(this.#sunSpatialCache, sunAmountPass);
            this.#sunSpatialRebuild = true;
            return;
        }

        const width = Math.max(1, this.#analysisData.size);

        if (width > this.#sunTexCapacity) {
            this.#sunTex?.dispose();
            this.#sunTexCapacity = Math.max(1, Math.pow(2, Math.ceil(Math.log2(width))));
            const depth =3;
            const texWidth = this.#sunTexCapacity;

            this.#sunBuffer = new Float32Array(texWidth * 4 * depth);

            this.#sunTex = new THREE.DataArrayTexture(this.#sunBuffer, texWidth, 1, depth);
            this.#sunTex.format = THREE.RGBAFormat;
            this.#sunTex.type = THREE.FloatType;
            this.#sunTex.magFilter = THREE.NearestFilter;
            this.#sunTex.minFilter = THREE.NearestFilter;
            this.#sunTex.needsUpdate = true;
            this.#sunDataRebuild = true;
        }

        const sunBuffer = /** @type {Float32Array} */(this.#sunBuffer);

        if (this.#sunDataRebuild) {
            this.#sunDataSlots.clear();
            let slot = 0;
            for (const name of this.#analysisData.keys()) {
                this.#sunDataSlots.set(name, slot++);
                this.#writeSunAmountSlot(name);
            }
            // 삭제 후 남는 슬롯만 비웁니다. 일반 추가·변경에서는 기존 층을 다시 순회하지 않습니다.
            const layerLength = this.#sunTexCapacity * 4;
            for (let layer = 0; layer < 3; layer++) {
                sunBuffer.fill(0, layer * layerLength + slot * 4, (layer + 1) * layerLength);
            }
            this.#sunDataRebuild = false;
        } else {
            for (const name of this.#dirtySunData) this.#writeSunAmountSlot(name);
        }
        this.#dirtySunData.clear();

        (/** @type {import('three').DataArrayTexture} */(this.#sunTex)).needsUpdate = true;

        sunAmountPass.uniforms['sunAmountData'].value = this.#sunTex ?? null;
        sunAmountPass.uniforms['sunCount'].value = this.#analysisData.size;
        if (sunAmountPass.uniforms.sunGridCount) {
            // 공간 목록을 구성할 수 없어도 기존 전체 순회로 그 프레임의 결과를 유지합니다.
            sunAmountPass.uniforms.sunGridCount.value = 0;
            SUN_INTERNAL.updateSpatialCache(this.#sunSpatialCache, sunBuffer, this.#sunTexCapacity,
                this.#analysisData.size, sunAmountPass.uniforms.radius.value,
                this._render?.capabilities?.maxTextureSize ?? 0, this.#sunSpatialRebuild);
            SUN_INTERNAL.applySpatialCache(this.#sunSpatialCache, sunAmountPass);
            this.#sunSpatialRebuild = false;
        }
    }

    /**
     * 한 지점의 high·low 좌표와 법선을 기존 3개 층의 같은 슬롯에 기록합니다.
     *
     * @param {string} name 갱신할 분석 결과 이름
     */
    #writeSunAmountSlot(name) {
        const data = this.#analysisData.get(name);
        const slot = this.#sunDataSlots.get(name);
        if (!data || slot === undefined) return;

        const sunBuffer = /** @type {Float32Array} */(this.#sunBuffer);
        const [hx, lx] = splitHighLow(data.world.x);
        const [hy, ly] = splitHighLow(data.world.y);
        const [hz, lz] = splitHighLow(data.world.z);
        let highIdx = slot * 4;
        let lowIdx = this.#sunTexCapacity * 4 + highIdx;
        let normIdx = this.#sunTexCapacity * 8 + highIdx;

        sunBuffer[highIdx++] = hx;
        sunBuffer[highIdx++] = hy;
        sunBuffer[highIdx++] = hz;
        sunBuffer[highIdx] = data.amount;
        sunBuffer[lowIdx++] = lx;
        sunBuffer[lowIdx++] = ly;
        sunBuffer[lowIdx++] = lz;
        sunBuffer[lowIdx] = 0;
        sunBuffer[normIdx++] = data.normal.x;
        sunBuffer[normIdx++] = data.normal.y;
        sunBuffer[normIdx++] = data.normal.z;
        sunBuffer[normIdx] = 0;
    }

    /**
     * @param {import('three').Box3} cubeBox
     * @return {import('@UMesh').UMesh}
     *
     * @ignore
     */
    #acquireCubeMesh(cubeBox) {
        if (!defined(this.#sharedGeometry)) {
            const size = new THREE.Vector3();
            cubeBox.getSize(size);

            const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
            geometry.center();

            const bufferGeometry = new UBufferGeometry();
            bufferGeometry.setAttribute('position', geometry.getAttribute('position'));
            if (geometry.index) bufferGeometry.setIndex(geometry.getIndex());
            this.#sharedGeometry = bufferGeometry;
            this.#sharedGeometry.computeBoundingBox();
        }

        const mesh = new UMesh(this.#sharedGeometry, /** @type {import('three').Material} */(/** @type {unknown} */(undefined)));
        const center = new THREE.Vector3();
        cubeBox.getCenter(center);
        mesh.position.copy(center);

        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.userData.exceptAO = true;

        return mesh;
    }

    /**
     * @param {import('three').Vector3} start
     * @param {number} length
     * @param {number} width
     * @return {Array<import('three').Box3>}
     *
     * @ignore
     */
    #createCubesOptimized(start, length, width) {
        /** @type {Array<import('three').Box3>} */
        const cubes = [];
        const center = new THREE.Vector3();
        const size = new THREE.Vector3(width, width, width);

        for (let i = 0; i < length; i += width) {
            for (let j = 0; j < length; j += width) {
                for (let k = 0; k < length; k += width) {
                    center.set(start.x + i + width / 2, start.y + j + width / 2, start.z + k + width / 2);
                    cubes.push(new THREE.Box3().setFromCenterAndSize(center.clone(), size));
                }
            }
        }
        return cubes;
    }

    /**
     * @param {import('three').Box3} rootBox
     * @param {Map<string, import('@union3d/core/UGroup').UGroup>} prevCubes
     * @param {number} total
     * @param {string} uuid
     * @return {Array<import('three').Object3D>}
     *
     * @ignore
     */
    #findIntersectingCubes(rootBox, prevCubes, total, uuid) {
        /** @type {Array<import('three').Object3D>} */
        const intersectedCubes = [];
        for (let group of prevCubes.values()) {
            if (group.uuid === uuid) return intersectedCubes;
            group.children.forEach((child) => {
                const childMesh = /** @type {import('three').Mesh} */(child);
                if (!defined(childMesh.geometry.boundingBox))
                    childMesh.geometry.computeBoundingBox();

                const bb = childMesh.geometry.boundingBox;
                if (!bb) return;
                let boundingBox = bb.clone().applyMatrix4(child.matrixWorld);
                if (boundingBox.intersectsBox(rootBox)) {
                    intersectedCubes.push(child);
                }
            });
        }
        return intersectedCubes;
    }

    /**
     * 큐브 절단 평면에 사용할 최근접 표면의 월드 점과 면 법선을 구합니다.
     *
     * @param {import('three').Vector3} vector 월드 조회 지점
     * @param {InstanceMeshLike | undefined} mesh 검색 대상 메시
     * @param {number} [iid] 인스턴스 번호
     * @returns {{normal: import('three').Vector3, point: import('three').Vector3, faceIndex: number} | undefined} 표면 정보 또는 조회할 수 없으면 undefined
     *
     * @ignore
     */
    #getIntersectNormal(vector, mesh, iid = undefined) {
        if (!mesh) return undefined;
        const TMP_MAT4 = this.#tmpWorldMat   ??= new THREE.Matrix4();
        const TMP_MAT3 = this.#tmpNormalMat  ??= new THREE.Matrix3();
        const TMP_INST = this.#tmpInstMat    ??= new THREE.Matrix4();

        if (mesh.isInstancedMesh2 && iid !== undefined) {
            mesh.getMatrixAt?.(iid, TMP_INST);
            TMP_MAT4.multiplyMatrices(mesh.matrixWorld, TMP_INST);
        } else {
            TMP_MAT4.copy(mesh.matrixWorld);
        }

        TMP_MAT3.getNormalMatrix(TMP_MAT4);
        TMP_WORLD.copy(TMP_MAT4).invert();

        V_LOCAL.copy(vector).applyMatrix4(TMP_WORLD);

        const geom = mesh.geometry;
        const surface = this.#getClosestSurface(geom, V_LOCAL);
        if (!surface) {
            __GInfo__(this, "clipping plane 생성을 위한 nomarl 값을 찾을 수 없습니다.", "0277402");
            return;
        }

        const position = geom.attributes.position;
        const index = geom.index;
        const offset = surface.faceIndex * 3;
        const triangle = new THREE.Triangle();
        triangle.a.fromBufferAttribute(position, index ? index.getX(offset) : offset);
        triangle.b.fromBufferAttribute(position, index ? index.getX(offset + 1) : offset + 1);
        triangle.c.fromBufferAttribute(position, index ? index.getX(offset + 2) : offset + 2);
        P_LOCAL.copy(surface.point);
        triangle.getNormal(N_LOCAL);

        const pointWorld  = P_LOCAL.clone().applyMatrix4(TMP_MAT4);
        const normalWorld = N_LOCAL.clone().applyMatrix3(TMP_MAT3).normalize();

        return {normal: normalWorld, point: pointWorld, faceIndex: surface.faceIndex};
    }

    /**
     * @param {object} mesh
     * @param {number} total
     * @return {string}
     *
     * @ignore
     */
    #setStyleDrawSunAmount(mesh, total) {
        if (total < 0) {
            return "#6FED9C";
        }
        const maxTotal = 900;
        const minTotal = 0;

        total = Math.max(minTotal, Math.min(total, maxTotal));

        const ranges = [
            {min: 0,   max: 60,  color: {r: 255, g: 0,   b: 0}},
            {min: 60,  max: 120, color: {r: 255, g: 85,  b: 0}},
            {min: 120, max: 180, color: {r: 255, g: 170, b: 0}},
            {min: 180, max: 240, color: {r: 170, g: 255, b: 0}},
            {min: 240, max: 300, color: {r: 85,  g: 255, b: 0}},
            {min: 300, max: 360, color: {r: 0,   g: 255, b: 0}},
        ];

        let selectedRange = ranges.find(range => total >= range.min && total < range.max);

        if (!selectedRange) {
            selectedRange = ranges[ranges.length - 1];
        }

        const {r, g, b} = selectedRange.color;
        return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
    }

    /**
     * @param {string | number} color
     * @param {import('three').Plane | undefined} plane
     * @return {import('three').MeshBasicMaterial}
     *
     * @ignore
     */
    #getCubeMaterialOptimized(color, plane) {
        const keyColor = color.toString();
        let materialKey = keyColor;

        if (plane) {
            const n = plane.normal;
            const c = plane.constant;
            materialKey = `${keyColor}_${c.toFixed(1)}_${Math.round(n.x * 100)}_${Math.round(n.y * 100)}_${Math.round(n.z * 100)}`;
        }

        if (!this.#sharedMaterials[materialKey]) {
            const mat = new THREE.MeshBasicMaterial({
                side: THREE.DoubleSide,
                opacity: 0.8,
                transparent: true,
                color: /** @type {import('three').ColorRepresentation} */(color),
                fog: false,
                forceSinglePass: true,
                precision: "lowp",
            });
            mat.depthTest = true;
            mat.depthWrite = false;
            mat.polygonOffset = true;
            mat.polygonOffsetFactor = -1;
            mat.polygonOffsetUnits  = -2;

            if (plane) mat.clippingPlanes = [plane];
            this.#sharedMaterials[materialKey] = mat;
        }

        return this.#sharedMaterials[materialKey];
    }

    /**
     * @param {Array<InstanceMeshLike>} targets
     * @param {import('three').Vector3} point
     * @return {Array<InstanceMeshLike>}
     *
     * @ignore
     */
    #getClosetIntersect(targets, point) {
        /** @type {Array<InstanceMeshLike>} */
        let contains = [];

        let extension = 1;
        let min = new THREE.Vector3(point.x - extension, point.y - extension, point.z - extension);
        let max = new THREE.Vector3(point.x + extension, point.y + extension, point.z + extension);
        let box = new THREE.Box3(min, max);
        for (let target of targets) {
            if (this.#checkContains(target, box)) {
                contains.push(target);
            }
        }
        return contains;
    }

    /**
     * 분석 지점 주변 상자와 실제 표면이 교차하는지 검사합니다.
     *
     * @param {InstanceMeshLike} target 검색 대상 메시
     * @param {import('three').Box3} box
     * @returns {boolean} 실제 삼각형 표면과의 교차 여부
     *
     * @ignore
     */
    #checkContains(target, box) {
        if (!(target instanceof THREE.Mesh) || !target.geometry) return false;
        // instanceof 후 THREE.Mesh로 좁혀지므로 InstanceMeshLike로 재캐스트
        const mesh = /** @type {InstanceMeshLike} */(/** @type {unknown} */(target));

        if (!mesh.isInstancedMesh2 && !mesh.isInstancedMesh) {
            const toLocal = this.#tmpToLocalMat ??= new THREE.Matrix4();
            toLocal.copy(mesh.matrixWorld).invert();
            return this.#intersectsGeometryBox(mesh.geometry, box, toLocal);
        }

        const count = mesh.count ?? mesh.instanceCount ?? 0;
        for (let i = 0; i < count; i++) {
            if (mesh.isInstancedMesh2 && mesh.getActiveAndVisibilityAt && !mesh.getActiveAndVisibilityAt(i)) continue;
            if (this.#isInstanceIntersectsBox(mesh, i, box)) return true;
        }
        return false;
    }

    /**
     * BVH와 직접 삼각형 검색에 같은 상자 교차 기준을 적용합니다.
     *
     * @param {BVHGeometry} geometry 검색 대상 지오메트리
     * @param {import('three').Box3} box 월드 검색 상자
     * @param {import('three').Matrix4} toLocal 월드에서 지오메트리 로컬로 변환하는 행렬
     * @returns {boolean} 실제 표면과의 교차 여부
     */
    #intersectsGeometryBox(geometry, box, toLocal) {
        const tree = UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE ? geometry.boundsTree : undefined;
        if (tree) return tree.intersectsBox(box, toLocal);

        const position = geometry.attributes.position;
        if (!position) return false;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        const localBox = box.clone().applyMatrix4(toLocal);
        // min/max 데이터만 있는 경계도 판정하도록 직접 만든 Box3에서 검사합니다.
        if (geometry.boundingBox && !localBox.intersectsBox(geometry.boundingBox)) return false;

        // BVH의 intersectsBox와 같은 OBB·삼각형 판정을 사용하여 회전과 비균일 스케일도 반영합니다.
        const orientedBox = new OrientedBox(box.min, box.max, toLocal);
        orientedBox.needsUpdate = true;

        const index = geometry.index;
        const triangle = new THREE.Triangle();
        for (const range of getRootIndexRanges(geometry)) {
            const end = (range.offset + range.count) * 3;
            for (let i = range.offset * 3; i < end; i += 3) {
                triangle.a.fromBufferAttribute(position, index ? index.getX(i) : i);
                triangle.b.fromBufferAttribute(position, index ? index.getX(i + 1) : i + 1);
                triangle.c.fromBufferAttribute(position, index ? index.getX(i + 2) : i + 2);
                if (orientedBox.intersectsTriangle(triangle)) return true;
            }
        }
        return false;
    }

    /**
     * @param {InstanceMeshLike} mesh
     * @param {number} instanceID
     * @param {import('three').Box3} box
     * @returns {boolean}
     *
     * @ignore
     */
    #isInstanceIntersectsBox(mesh, instanceID, box) {
        const geo = mesh.geometry;
        if (!geo) return false;

        if (!geo.boundsTree && UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE) geo.computeBoundsTree?.();

        const world   = this.#tmpWorldMat   ??= new THREE.Matrix4();
        const inst    = this.#tmpInstMat    ??= new THREE.Matrix4();
        const toLocal = this.#tmpToLocalMat ??= new THREE.Matrix4();

        mesh.getMatrixAt?.(instanceID, inst);
        world.multiplyMatrices(mesh.matrixWorld, inst);

        toLocal.copy(world).invert();
        return this.#intersectsGeometryBox(geo, box, toLocal);
    }

    /**
     * @ignore
     */
    #addEventListener() {
        const type = this.mode;
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        if (type === UDEF.SUN_AMOUNT_MODE.POINT) {
            this._clickId = /** @type {string} */(app_.on('click', this.#singleClick.bind(this)));
        } else if (type === UDEF.SUN_AMOUNT_MODE.AREA) {
            this._clickId = /** @type {string} */(app_.on('click', this.#polygonClick.bind(this)));
        }
    }

    /**
     * @ignore
     */
    #removeEventListener() {
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(this._app);
        if (defined(this._clickId)) {
            app_.unkey('click', /** @type {string} */(this._clickId));
            this._clickId = undefined;
        }

        this.draw?.deactive();
    }

    /**
     * @param {MouseEvent} e
     *
     * @ignore
     */
    #singleClick(e) {
        let self = this;
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(self._app);
        let intersects = app_.intersectAtPixel(e);
        let point = intersects[0].point;
        let geoGraphic = app_ ? app_.vector3ToGeoGraphic(point) : point;
        if (self._afterClik && typeof self._afterClik === "function")
            self._afterClik.call(self, geoGraphic);
    }

    /**
     * @ignore
     */
    #polygonClick() {
        let self = this;
        if (!defined(self.draw)) {
            const union3DGlobal = /** @type {{Union3D: {UDraw: Function}}} */(/** @type {unknown} */(globalThis));
            self.draw = /** @type {import('@union3d/draw/UDraw').UDraw} */(Reflect.construct(union3DGlobal.Union3D.UDraw, []));
            self.draw.setApp(/** @type {import('@union3d/app/U3dApp').U3dApp} */(self._app));
            self.draw.setGeometryType('Polygon');
        }

        const draw = /** @type {import('@union3d/draw/UDraw').UDraw} */(self.draw);

        if (!defined(self._onDrawEnd)) {
            self._onDrawEnd = /** @type {function({data: DrawAreaFeature}): Promise<void>} */(async function (e) {
                const drawFeature = /** @type {DrawAreaFeature} */(e.data);
                const vertexes = drawFeature.getGeoVertex();
                if (vertexes === undefined) return;
                if (vertexes.length < 3) {
                    __GInfo__(self, '분석 영역을 그리기 위해선 분석 지점이 3점 이상 필요합니다.', '8525031');
                    self.draw?.clear();
                    self.draw?.active();
                    return;
                }
                self.#drawAnalysisArea(drawFeature).then((/** @type {Array<object>} */ points) => {
                    if (self._afterClik && typeof self._afterClik === "function")
                        self._afterClik.call(self, points);
                }).catch((error) => {
                    __GInfo__(self, error, '8525440');
                });
            });
            draw.on('end', self._onDrawEnd.bind(self));
        }
        draw.active();
    }

    /**
     * 최근접 표면의 정점 법선을 보간합니다.
     *
     * @param {InstanceMeshLike} mesh 검색 대상 메시
     * @param {import('three').Vector3} worldPoint 월드 분석 지점
     * @returns {import('three').Vector3} 법선 패스와 같은 지오메트리 로컬 법선
     *
     * @ignore
     */
    #getClosestNormal(mesh, worldPoint) {
        const localPoint = worldPoint.clone();
        mesh.worldToLocal(localPoint);

        const result = this.#getClosestSurface(mesh.geometry, localPoint);
        let faceNormal = new THREE.Vector3();
        if (result?.faceIndex !== undefined) {
            const index = mesh.geometry.index;
            const position = mesh.geometry.attributes.position;
            const normal = mesh.geometry.attributes.normal;
            const offset = result.faceIndex * 3;
            const i1 = index ? index.getX(offset) : offset;
            const i2 = index ? index.getX(offset + 1) : offset + 1;
            const i3 = index ? index.getX(offset + 2) : offset + 2;

            const v1 = new THREE.Vector3().fromBufferAttribute(position, i1);
            const v2 = new THREE.Vector3().fromBufferAttribute(position, i2);
            const v3 = new THREE.Vector3().fromBufferAttribute(position, i3);

            if (!normal) return new THREE.Triangle(v1, v2, v3).getNormal(faceNormal);

            const n1 = new THREE.Vector3().fromBufferAttribute(normal, i1);
            const n2 = new THREE.Vector3().fromBufferAttribute(normal, i2);
            const n3 = new THREE.Vector3().fromBufferAttribute(normal, i3);

            const barycoord = new THREE.Vector3();
            THREE.Triangle.getBarycoord(result.point, v1, v2, v3, barycoord);
            faceNormal.copy(n1).multiplyScalar(barycoord.x)
                .addScaledVector(n2, barycoord.y)
                .addScaledVector(n3, barycoord.z)
                .normalize();
        }
        return faceNormal;
    }

    /**
     * BVH 유무와 순회 순서에 관계없이 같은 최근접 표면을 선택합니다.
     *
     * @param {BVHGeometry} geometry 검색 대상 지오메트리
     * @param {import('three').Vector3} localPoint 지오메트리 로컬 분석 지점
     * @returns {{point: import('three').Vector3, faceIndex: number} | null} 최근접 표면 또는 표면이 없으면 null
     */
    #getClosestSurface(geometry, localPoint) {
        const position = geometry.attributes.position;
        if (!position) return null;
        if (!geometry.boundsTree && UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE) geometry.computeBoundsTree?.();
        const tree = UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE ? geometry.boundsTree : undefined;
        const index = geometry.index;
        const closestPoint = new THREE.Vector3();
        const point = new THREE.Vector3();
        let distanceSq = Infinity;
        let faceIndex = -1;
        let first = Infinity, second = Infinity, third = Infinity;

        /**
         * @param {import('three').Triangle} triangle 표면 삼각형
         * @param {number} triangleIndex 지오메트리 면 번호
         * @returns {boolean} 전체 순회를 중단하지 않는 false
         */
        const visitTriangle = (triangle, triangleIndex) => {
            triangle.closestPointToPoint(localPoint, point);
            const nextDistanceSq = point.distanceToSquared(localPoint);
            const offset = triangleIndex * 3;
            const a = index ? index.getX(offset) : offset;
            const b = index ? index.getX(offset + 1) : offset + 1;
            const c = index ? index.getX(offset + 2) : offset + 2;
            // BVH가 인덱스 순서를 바꾸어도 경계의 동거리 면은 같은 정점 번호로 선택합니다.
            const precedes = a < first || (a === first && (b < second || (b === second && c < third)));
            if (nextDistanceSq < distanceSq || (nextDistanceSq === distanceSq && precedes)) {
                distanceSq = nextDistanceSq;
                closestPoint.copy(point);
                faceIndex = triangleIndex;
                first = a; second = b; third = c;
            }
            return false;
        };

        if (tree?.shapecast) {
            tree.shapecast({
                boundsTraverseOrder: (box) => box.distanceToPoint(localPoint),
                intersectsBounds: (/** @type {import('three').Box3} */ box) =>
                    point.copy(localPoint).clamp(box.min, box.max).distanceToSquared(localPoint) <= distanceSq,
                intersectsTriangle: visitTriangle,
            });
        } else {
            const triangle = new THREE.Triangle();
            for (const range of getRootIndexRanges(geometry)) {
                const end = (range.offset + range.count) * 3;
                for (let i = range.offset * 3; i < end; i += 3) {
                    triangle.a.fromBufferAttribute(position, index ? index.getX(i) : i);
                    triangle.b.fromBufferAttribute(position, index ? index.getX(i + 1) : i + 1);
                    triangle.c.fromBufferAttribute(position, index ? index.getX(i + 2) : i + 2);
                    visitTriangle(triangle, i / 3);
                }
            }
        }
        return faceIndex < 0 ? null : {point: closestPoint, faceIndex};
    }

    /**
     * @return {import('three').DataTexture}
     *
     * @ignore
     */
    #createStyleTexture() {
        const self = this;
        /** @type {Array<number>} */
        const style = [];
        const keys = Object.keys(self._userStyle);

        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const sumAmount = Number(key);
            let color = new THREE.Color(self._userStyle[Number(key)].color);
            style.push(color.r, color.g, color.b, sumAmount);
        }

        const textureWidth = Math.max(1, keys.length);
        const textureHeight = 1;

        while (style.length < textureWidth * textureHeight * 4) {
            style.push(0, 0, 0, 0);
        }

        const userStyleTexture = new THREE.DataTexture(
            new Float32Array(style),
            textureWidth, textureHeight,
            THREE.RGBAFormat,
            THREE.FloatType
        );
        userStyleTexture.needsUpdate = true;
        return userStyleTexture;
    }

    /**
     * @param {Array<import('three').Vector3>} points
     * @return {Array<object>}
     *
     * @ignore
     */
    #getAreaIntersectedPoint(points) {
        const self = this;
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(self._app);
        const drawArg_ = /** @type {import('@union3d/core/UDrawArg').UDrawArg} */(app_._drawArg);
        /** @type {Array<object>} */
        let tempIntersects = [];
        const scenes = app_.getInstanceScenesFromModelAndTerrainLayers();
        for (let point of points) {
            const worldPoint = drawArg_.getGeographicToWorld(point.x, point.y, point.z);
            invisibleRay.set(new THREE.Vector3(worldPoint.x, worldPoint.y, UDEF.MAX_HEIGHT), new THREE.Vector3(0, 0, -1));
            let intersects = (/** @type {any} */(invisibleRay)).intersectObjects(scenes);
            if (defined(intersects[0])) {
                const geo = app_.vector3ToGeoGraphic(intersects[0].point);
                tempIntersects.push(geo);
            }
        }
        return tempIntersects;
    }

    /**
     * @param {DrawAreaFeature} drawFeature
     * @return {Promise<Array<object>>}
     *
     * @ignore
     */
    async #drawAnalysisArea(drawFeature) {
        const self = this;
        let interval = self._drawInterval;
        /** @type {Array<object> | undefined} */
        let result;
        try {
            let analysisPoints = await self.#drawAreaPoint(drawFeature, interval);
            result = self.#getAreaIntersectedPoint(analysisPoints);
        } catch {
            __GError__(self, '일조량 분석영역을 추가하는 중 오류가 발생했습니다.', '5215295');
        }
        return /** @type {Array<object>} */(result);
    }

    /**
     * @param {DrawAreaFeature} drawFeature
     * @param {number} interval
     * @return {Promise<Array<import('three').Vector3>>}
     *
     * @ignore
     */
    #drawAreaPoint(drawFeature, interval) {
        let self = this;
        /** @type {DeferredPromise<Array<import('three').Vector3>>} */
        const promise = deferredPromise();
        let geom = drawFeature.getGeometry();
        let coords = geom.getCoordinates()[0];

        self.draw?.deactive();
        if (coords.length > 2) {
            let points = self.#getGridPoints(drawFeature.getGeometry(), interval);
            self.draw?.clear();
            self.draw?.active();
            promise.resolve(points);
        } else {
            promise.reject();
        }
        return promise;
    }

    /**
     * @param {DrawAreaGeometry} geometry
     * @param {number} interval
     * @return {Array<import('three').Vector3>}
     *
     * @ignore
     */
    #getGridPoints(geometry, interval) {
        let self = this;
        const app_ = /** @type {import('@union3d/app/U3dApp').U3dApp} */(self._app);

        /** @type {Array<import('three').Vector3>} */
        let result = [];

        let box = geometry.getExtent();
        let minX = box[0], minY = box[1];
        let maxX = box[2], maxY = box[3];

        let geoMin = new THREE.Vector3(minX, minY, 0);
        let geoMax = new THREE.Vector3(maxX, maxY, 0);
        let worldMin = app_.geographicToVector3(geoMin);
        let worldMax = app_.geographicToVector3(geoMax);

        let width = Math.abs(worldMax.x - worldMin.x);
        let height = Math.abs(worldMax.y - worldMin.y);

        let cols = Math.floor(width / interval);
        let rows = Math.floor(height / interval);

        let dx = (box[2] - box[0]) / cols;
        let dy = (box[3] - box[1]) / rows;

        for (let j = 0; j <= rows; j++) {
            for (let i = 0; i <= cols; i++) {
                let x = minX + dx * i;
                let y = minY + dy * j;
                if (geometry.containsXY(x, y)) {
                    const geo = new THREE.Vector3(x, y, 0);
                    // 확인됨. 미터 스케일로 넣으면 getAreaIntersectedPoint에서 다시 변환함
                    geo.z = app_.getHeightAtGeographicPoint(geo);
                    result.push(geo);
                }
            }
        }

        return result;
    }
}

/**
 * @param {Array<{amount: number}>} result
 * @return {number}
 *
 * @ignore
 */
function getTotalSumAmount(result) {
    let total = 0;
    for (let info of result) {
        total += info.amount;
    }
    return total;
}

/**
 * 카메라 위치 uniform과 같은 기준으로 float32 high와 잔여 low를 분리합니다.
 *
 * @param {number} value
 * @returns {Array<number>} float32 high와 잔여 low
 */
function splitHighLow(value) {
    const high = Math.fround(value);
    const low = value - high;
    return [high, low];
}

export {UAnalySun};
