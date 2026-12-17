import * as THREE from 'three';
import {defined} from '@union3d/util/defined';
import {defaultValue} from '@union3d/util/defaultValue';
import {UDEF} from '@union3d/core/UDEF';
import {USunCalcEx} from '@union3d/env/USunCalcEx';
import {URaycaster} from '@union3d/core/URaycaster';
import {UMesh} from '@union3d/core/mesh/UMesh';
import {DEFAULT_MAX_SUN_INTENSITY, USunLight} from "@union3d/env/USunLight";
import {INTERNAL as SUN_INTERNAL} from '@union3d/env/ULight.internal';

const invisibleRay = new URaycaster({usevisible: false, firstHitOnly : true});
const TEMP_SPHERE = new THREE.Sphere();
export const DEFAULT_ENV_INTENSITY = 1.1;

class ULight {
    #visible = true;
    isDisposed = false;
    initialized = false;

    _sunPosition = new THREE.Vector3();
    _envLight = null;
    _sunLight = null;
    _scene = null;
    _drawArg = null;
    _shadow = false;
    /** @type {ULightSunSearch | null} */ _sunSearch = null;
    constructor(opt) {
        const self = this;

        try{
            if (!defined(opt)) return;

            if (!defined(opt.drawarg)) {
                console.info('ULight constructor is failed. because drawArg is null');
                return;
            }

            self._drawArg = defaultValue(defined(opt) && defined(opt.drawarg) ? opt.drawarg : undefined);
            self._scene = self._drawArg._scene;
            self.visible = defaultValue(opt.visible, true);

            self._envLight = new THREE.AmbientLight(
                defaultValue(opt.colorhemi, 0xFFFFFF),
                defaultValue(opt.intensityEnv, DEFAULT_ENV_INTENSITY)
            );
            self._scene.add(self._envLight); // HemiLight는 기본으로 추가.

            //+ Direction Light ///////////////////////////////////////////////////////////
            self._shadow = defaultValue(opt.shadow, false);
            self._sunLight = new USunLight(
                0xFFFFFF,
                defaultValue(opt.intensitySun, DEFAULT_MAX_SUN_INTENSITY),
                self._shadow,
                self._drawArg
            ); //2.5
            self._scene.add(self._sunLight);

            // 일조량 관련
            self._sunAmountStart = undefined;
            self._sunAmountEnd = undefined;
            self._sunAmountPosition = [];
            self._sunAmountDrawMesh = [];
            // 기본 1분
            self._sunAmountStep = 1;
            self.initialized = true;
        }catch(e){
            self.initialized = false;
        }
    }

    get visible() {
        return this.#visible;
    }

    set visible(visible) {
        this.#visible = visible;
        if(this._envLight)
            this._envLight.visible = visible;

        if(this._sunLight)
            this._sunLight.visible = visible;
    }

    // hskim add 190328
    dispose () {
        this.visible = false;

        if(this._sunLight){
            this._scene.remove(this._sunLight);
            this._sunLight.dispose();
            this._sunLight = null;
        }

        if(this._envLight){
            this._scene.remove(this._envLight);
            this._envLight.dispose();
            this._envLight = null;
        }

        this._scene = null;
        this._drawArg = null;
        this.initialized = false;
        this._shadow = false;
        this.isDisposed = true;
    };

    update(sunPosition, sunDate, drawArg){
        if(this.isDisposed|| !this._sunLight || !this.isInitialized()) return;
        if (!defined(sunPosition) || !defined(drawArg)) return;

        const isForceUpdate = !this._sunPosition.equals(sunPosition);
        const app =  drawArg._app;
        const controller = app._curControl;

        this._sunPosition.copy(sunPosition);

        if (defined(sunDate)){
            const riseTime = app.getTimeSunrise(sunDate).getTime();
            const setTime = app.getTimeSunset(sunDate).getTime();
            const sunTime = sunDate.getTime();
            if(riseTime>sunTime || setTime<sunTime){
                this._sunLight.visible = false;
                return;
            }
        }
        this._sunLight.visible = true;

        this._sunLight.update(this._sunPosition);
        this._sunLight.updateShadow(drawArg._camera, controller, isForceUpdate);
    }

    setIntensityEnviLight(length= DEFAULT_ENV_INTENSITY) {
        if(this._envLight)
            this._envLight.intensity = length;
    };

    setIntensitySuniLight(length= DEFAULT_MAX_SUN_INTENSITY) {
        if(this._sunLight)
            this._sunLight.maxIntensity = length;
    };
}

ULight.prototype.setShadow = function (enable) {
    const self = this;
    if (!defined(self._scene) || !defined(self._drawArg))
        return false;

    self._shadow = enable;
    if(self._sunLight)
        self._sunLight.setShadow(enable);
    return true;
};

ULight.prototype.isShadowEnable = function () {
    const self = this;
    return self._shadow;
};

ULight.prototype.isInitialized = function () {
    const self = this;
    return self.initialized;
};

ULight.prototype.computeSunPosition = function (date, geo, world, dist= 5000) {
    const {sunPosition, isNight} = computeSunPosition(date, geo, world, dist);

    return sunPosition;
}

/**
 * 지정 시각에 태양과 분석 지점 사이의 차폐 여부를 반환합니다.
 * 밤이거나 대상 표면의 교차를 확인하지 못하면 그늘로 처리합니다.
 * 교차 목록을 요청하지 않은 기본 메시 검색은 차폐가 확인되면 종료합니다.
 *
 * @this {import('@union3d/env/ULight').ULight}
 * @param {Date | number} date 분석 시각 또는 밀리초 타임스탬프
 * @param {GeoPosition} position 분석 지점의 위경도 좌표
 * @param {Array<import('three').Intersection>} [intersects] 메시 교차를 누적할 배열
 * @param {Array<import('three').Object3D>} [targets] 검색 대상. 없거나 비어 있으면 모델·지형 장면 사용
 * @param {number} [dist=5000] 월드 분석 지점에서 태양까지의 광선 길이와 검색 반경
 * @returns {boolean} 그늘로 판정되면 true
 */
ULight.prototype.isShadowAtTime = function (date, position, intersects, targets, dist= 5000 ) {
    if(!this.isInitialized() || this.isDisposed){
        __GError__(this,'ULight 객체가 생성 중 오류가 발생하였거나 Dispose 되었습니다', '9275433');
        return false;
    }

    const self = this;
    const lengthOffset = 5;
    const target = self._drawArg._app.geographicToVector3(position);
    if (date instanceof Date) {
        date = date.getTime()
    }

    const dir = new THREE.Vector3();
    const {sunPosition, isNight} = computeSunPosition(date, position, target, dist);
    if(isNight) return true; // 밤이면 조기 true

    dir.subVectors(target, sunPosition).normalize();
    invisibleRay.set(sunPosition, dir);

    let recursive = false;
    if(targets === undefined || targets.length < 1) {
        targets = self._drawArg.getInstanceScenesFromModelAndTerrainLayers();
        recursive = true;
    }

    // BVH 메시 비교: false는 원본 raycastFirst, true는 shapecast 후보의 직접 삼각형 교차입니다.
    invisibleRay._useFaster = true;

    const searchOption = {
        searchPosition: target,
        searchRadius: dist,
        isFaster:true,
        noLine: true,
        noPoint: true
    };

    // 일조량 전용 자료로 현재 광선의 후보를 선별하고 차폐 여부를 구합니다.
    const candidates = recursive ? targets : SUN_INTERNAL.getSunCandidates(self._sunSearch, invisibleRay, targets, searchOption);

    // 준비된 검색 자료로 차폐를 판정하고, 처리되면 아래의 일반 교차 검색을 생략합니다.
    const prepared = recursive ? null : SUN_INTERNAL.intersectSunObjects(self._sunSearch, invisibleRay, candidates, searchOption, Array.isArray(intersects));
    if (prepared) {
        if (prepared.collectIntersections && intersects instanceof Array) {
            for (const hit of prepared.intersections) intersects.push(hit);
        }
        return prepared.shadow;
    }

    // 표면 목록이 필요 없는 기본 메시 검색은 차폐 하나만으로 그늘을 확정할 수 있습니다.
    // 사용자 정의 raycast와 재귀 검색은 기존 병합·호출 순서를 유지합니다.
    if (!Array.isArray(intersects) && !recursive && candidates.every(mesh =>
        mesh instanceof THREE.Mesh && mesh.getVertexPosition === THREE.Mesh.prototype.getVertexPosition
        && (mesh.raycast === THREE.Mesh.prototype.raycast || mesh.raycast === UMesh.prototype.raycast)
    )) {
        /** @type {Array<import('three').Intersection>} */ const hits = [];
        let hasSurface = false;
        for (const mesh of candidates) {
            hits.length = 0;
            invisibleRay.intersectObject(mesh, false, hits, searchOption);
            if (hits.length === 0) continue;
            hasSurface = true;
            if (dist >= hits[0].distance + lengthOffset) return true;
        }
        return !hasSurface;
    }

    const objs = invisibleRay.intersectObjects(candidates, recursive, undefined, searchOption);

    if(intersects && intersects instanceof Array){
        for (const obj of objs) {
            const mesh = obj.object;
            if(mesh instanceof UMesh || mesh instanceof THREE.Mesh) {
                intersects.push(obj)
            }
        }
    }

    if(objs.length > 0){
        // const dist = sunPosition.distanceTo(target)
        return dist >= objs[0].distance + lengthOffset;
    }

    // //***************test*******************//
    // const objs2 = raycaster.intersectObjects( self._drawArg.getInstanceScenesFromModelAndTerrainLayers());
    //
    // for(let o1 of objs) {
    //     for(let o2 of objs2) {
    //         if(o1.point.equals(o1.point))
    //             continue
    //         else
    //             debugger
    //     }
    // }

    // 대상 표면의 교차가 확인되지 않으면 일조로 확정하지 않습니다.
    return true;
};

const DEFAULT_SHADOW_AT_TIME = ULight.prototype.isShadowAtTime;

ULight.prototype.getParam = function () {};

/**
 * 월드 경계 구와 검색 반경이 겹치는 분석 대상 메시를 선별합니다.
 * 인스턴스 메시는 거리 검사 없이 포함합니다.
 *
 * @this {import('@union3d/env/ULight').ULight}
 * @param {GeoPosition} position 분석 지점의 위경도 좌표
 * @param {number} dist 월드 검색 반경
 * @returns {Array<import('three').Object3D>} 검색 대상 메시
 */
function getIntersectTargetUseTree  (position, dist) {
    const self = this;
    const targets = [];
    const drawArg = self._drawArg;

    const point = drawArg._app.geographicToVector3(position);
    const scenes = drawArg.getInstanceScenesFromModelAndTerrainLayers();
    for(let scene of scenes) {
        scene.traverse((child)=>{
            if (!child.isMesh) return;

            if(child.isInstancedMesh || child.isInstancedMesh2) {
                targets.push(child);
                return;
            }

            const geometry = child.geometry;
            if (!geometry) return;

            if (!geometry.boundingSphere) {
                geometry.computeBoundingSphere();
            }

            TEMP_SPHERE.copy(geometry.boundingSphere).applyMatrix4(child.matrixWorld);
            const distance = TEMP_SPHERE.distanceToPoint(point);

            if(distance < dist ) {
                //acceleratedRaycast 시 computeBoundsTree함. 중복해서 할 필요 없음.
                // if(!geometry.boundsTree) geometry.computeBoundsTree?.();
                targets.push(child);
            }
        });
    }
    return targets
}

/**
 * 분석 간격별 그림자 판정을 연속 일조 구간으로 묶어 반환합니다.
 * 마지막 샘플은 종료 시각까지만 누적하며 모든 구간의 amount는 실제 누적 시간의 분 단위 값입니다.
 *
 * @this {import('@union3d/env/ULight').ULight}
 * @param {Date} start 분석 시작 시각
 * @param {Date} end 분석 종료 시각
 * @param {GeoPosition} position 분석 지점의 위경도 좌표
 * @param {number} [step=1] 분 단위 분석 간격
 * @param {number} [dist=5000] 태양 광선 길이와 검색 반경
 * @param {Array<import('three').Intersection>} [intersects] 메시 교차를 누적할 배열
 * @param {Array<import('three').Object3D>} [rtargets] 선별된 검색 대상을 받을 배열
 * @param {boolean} [prepareTargetsOnly=false] 색상 표출용 대상 준비를 유지하며 미사용 교차 누적 생략 <hidden>
 * @returns {Array<{start: Date, end: Date, amount: number}> | false} 연속 일조 구간 배열 또는 초기화·해제 상태 오류
 */
ULight.prototype.analySunAmount = function (start, end, position, step, dist= 5000, intersects, rtargets, prepareTargetsOnly = false) {
    if(!this.isInitialized() || this.isDisposed){
        __GError__(this,'ULight 객체가 생성 중 오류가 발생하였거나 Dispose 되었습니다', '9278720');
        return false;
    }

    const self = this;

    if (!(start instanceof Date) || !(end instanceof Date)) return [];
    const startTime = start.getTime();
    const endTime = end.getTime();
    if (startTime >= endTime) return [];

    const minutes  = defined(step) ?  Number(step) :1;
    if (isNaN(minutes ) || minutes  <= 0) return [];

    self._sunAmountStep = minutes;
    let millisecStep = self._sunAmountStep * 60000; //밀리세컨드로 변환

    if( UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.BOX)
        self._drawArg._app.setBoundingTree(true);


    const result = [];
    let amount = 0;
    let sunstart = undefined;
    let isAllNight = true;

    // 거리 기반 타겟층 선별 & bvh 로 raycasting 속도 개선
    let targets = getIntersectTargetUseTree.call(self, position, dist ) || [];
    if (Array.isArray(rtargets)) { // 기존 타켓 배열이 있을때
        rtargets.length = 0; // 기존 배열 초기화
        rtargets.push(...targets); // 새로운 배열 생성
    }

    // 사용자 재정의가 없는 동기 계산 구간에서만 장면의 고정 경계와 변환을 재사용합니다.
    const canPrepare = UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE
        && self.isShadowAtTime === DEFAULT_SHADOW_AT_TIME && invisibleRay.firstHitOnly;

    const geoPoint = self._drawArg._app.geographicToVector3(position);
    const previousSearch = self._sunSearch;
    // 동기 일조량 분석에서만 후보 공간 트리와 고정 변환 자료를 재사용합니다.
    self._sunSearch = canPrepare && geoPoint
        ? SUN_INTERNAL.createSunSearch(targets, geoPoint, dist, prepareTargetsOnly) : null;

    try {
        for (let i = startTime; i < endTime; i += millisecStep) {
            const sliceEnd = Math.min(i + millisecStep, endTime);
            const isShadow = self.isShadowAtTime(i, position, intersects, targets, dist);

            if (!isShadow) { // 햇빛
                isAllNight = false;
                if (sunstart === undefined) {
                    sunstart = i;
                }
                amount += (sliceEnd - i);
            } else {
                if (sunstart !== undefined) {
                    result.push({
                        start: new Date(sunstart),
                        end: new Date(i),
                        amount: amount / 60000 // 분
                    });
                    sunstart = undefined;
                    amount = 0;
                }
            }
        }
    } finally {
        // 분석 구간이 끝나면 임시 검색 자료의 참조를 놓고 이전 상태를 복구합니다.
        self._sunSearch = previousSearch;
    }

    if (sunstart !== undefined) {
        result.push({
            start: new Date(sunstart),
            end: new Date(endTime),
            amount: amount / 60000 // 분
        });
    }

    //  종일 그늘일 때
    if(isAllNight && Array.isArray(intersects)) {
        const vec3 = self._drawArg._app.geographicToVector3(position);
        vec3.z +=  10;
        const dir  =  new THREE.Vector3(0, 0, -1);
        invisibleRay.set(vec3, dir);
        let recursive = false;
        if(targets === undefined || targets.length < 1) {
            targets = self._drawArg.getInstanceScenesFromModelAndTerrainLayers();
            recursive = true;
        }
        const objs =  invisibleRay.intersectObjects(targets, recursive, undefined, {
            searchPosition: vec3,
            searchRadius: dist,
            isFaster:true,
            noLine: true,
            noPoint: true
        });

        for (const obj of objs) {
            const mesh = obj.object;
            if (mesh instanceof UMesh || mesh instanceof THREE.Mesh) {
                intersects.push(obj);
            }
        }
    }

    return result;
};

function computeSunPosition(date, geo, world, dist) {
    const info = USunCalcEx.getSunPosition(date, geo.y, geo.x);
    const azimuth = -(UDEF.radians(90) + info.azimuth);
    const altitude = info.altitude;

    const isNight = altitude <= 0; // 밤인지 아닌지
    //태양 방향벡터는 구면좌표계 변환이라 반드시 altitude 도  Math.sin(altitude) 해줘야 정확함
    const dir =   new THREE.Vector3(
        Math.cos(azimuth) * Math.cos(altitude),
        Math.sin(azimuth) * Math.cos(altitude),
        Math.sin(altitude)
    ).normalize();

    const sunPosition = new THREE.Vector3();
    const ray = new THREE.Ray(world, dir);
    ray.at(dist, sunPosition);

    return {sunPosition, isNight}
}

export {ULight};
