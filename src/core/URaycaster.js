//@ts-check
import {
    BackSide,
    Box3,
    BufferAttribute,
    DoubleSide,
    FrontSide,
    Group,
    LineSegments,
    Matrix4,
    Mesh,
    Object3D,
    OrthographicCamera,
    Ray,
    Raycaster,
    Sphere,
    Triangle,
    Vector2,
    Vector3,
} from "three";
import {defaultValue} from "@util/defaultValue";
import {UDEF} from "@union3d/core/UDEF";
import {defined} from "@util/defined";
import {UGroup} from "@union3d/core/UGroup";
import {UMesh} from "@union3d/core/mesh/UMesh";
import {U3DTilesMesh} from "@union3d/core/mesh/U3DTilesMesh";
import {U3dGeometry} from "@union3d/geometry/U3dGeometry";
import {UScene} from "@union3d/core/UScene";
import {INTERNAL as RAY_INTERNAL} from '@union3d/core/URaycaster.internal';

const targetPosition = new Vector3();
const localPosition = new Vector3();
const TEMP_RAYCAST_BOX = new Box3();
const TEMP_RAYCAST_SPHERE = new Sphere();
const _LOCAL_MAT = new Matrix4(); // 월드→로컬 변환용 역행렬
const _RAY_LOCAL = new Ray();  // 로컬 레이
const _PT_LOCAL = new Vector3(); // 로컬 히트 포인트
const _PT_WORLD = new Vector3(); // 워드 히트 포인트

const _A = new Vector3(), _B = new Vector3(), _C = new Vector3();
const _BARY = new Vector3();
const RAY_INTERSECT_TRIANGLE = Ray.prototype.intersectTriangle;

/**
 * @memberof URaycaster
 * @inner
 *
 * @typedef {object} UIntersectOption
 * @property {import('three').Vector3} [searchPosition] 실행 전 검색 점
 * @property {number} [searchRadius] 실행 전 검색 반경
 * @property {import('three').Vector3} [directionVector] 실행 전 검색 방향
 * @property {number} [directionAngle] 실행 전 검색 방향에서의 각도 범위
 * @property {boolean} [isFaster] 실행 전 검색 가속화 여부
 * @property {boolean} [noLine]
 * @property {boolean} [noPoint]
 * @property {import('three').Frustum} [searchFrustum]
 */

/**
 * ~extends import('three').Vector3
 *
 * @typedef {object} UIntersectPoint_Content
 * @property {boolean} meshed_
 * @property {boolean} grounded_

 * @memberof URaycaster
 * @inner
 *
 * @typedef {import('three').Vector3 & UIntersectPoint_Content} UIntersectPoint
 */


/**
 * ~extends import('three').Raycaster <br>
 * 레이케스터 래퍼. 고도화 기능 추가
 *
 * @group core
 *
 * @extends Raycaster
 */
class URaycaster extends Raycaster{
    /**
     * 지원하는 메시 검색 경로에서 메시별 최근접 교차를 요청합니다.
     * 전체 대상 중 하나만 반환하는 설정은 아니며, 후처리에 전체 교차가 필요한 검색에는 적용하지 않습니다.
     *
     * @type {boolean}
     */
    firstHitOnly = false;

    /** @type {boolean} */ _useFaster;
    /** @type {boolean} */ _useVisible;
    /** @type {boolean} */ #cameraAnchor;
    /** @type {import("three").RaycasterParameters} */ #rayParams;
    /** @type {import("three").RaycasterParameters|{}} */ #userParams;
    /**
     * 직교 화면 광선의 근거리 평면부터 원거리 평면까지 거리입니다.
     *
     * @type {number | undefined}
     */
    #screenRayFar;

    /**
     * 광선과 객체 검색 설정을 초기화합니다.
     *
     * @param {URaycasterCO} [opt={}] 가시성·가속·최근접 검색 설정
     * @param {import("three").Vector3} [origin]
     * @param {import("three").Vector3} [direction]
     * @param {number} [near]
     * @param {number} [far]
     */
    constructor(opt ={}, origin, direction, near, far){
        super(origin, direction, near, far);
        this._useVisible = defaultValue(opt.usevisible, true);
        this._useFaster = defaultValue(opt.useFaster, false);
        this.firstHitOnly = opt.firstHitOnly === true;
        this.#cameraAnchor = opt.cameraAnchor === true;
        this.#rayParams = this.params;
        this.#userParams = opt.params || {};

        this.params = Object.assign({}, this.#rayParams, this.#userParams);

        // this._useModel = defaultValue(opt.useModel, true);
    }

    /**
     * 카메라 앵커 전용 검색인지 반환합니다. 정밀 조회는 기본 검색 목적을 사용합니다.
     *
     * @returns {boolean} 앵커용 대체 표면 검색 여부
     */
    get isCameraAnchor() { return this.#cameraAnchor; }

    /**
     * 준비 검색과 일반 검색이 같은 선·점 제외 옵션을 사용하도록 판정합니다.
     *
     * @param {import('three').Object3D} object 검사할 객체
     * @param {import('@union3d/core/URaycaster').UIntersectOption | undefined} option 검색 옵션
     * @returns {boolean} 옵션에 따라 객체를 제외할지 여부
     *
     * @ignore
     */
    _isExcludedBySearchOption(object, option) {
        // 두 검색 경로에서 객체 종류에 따른 제외 기준이 달라지지 않도록 공유합니다.
        return RAY_INTERNAL.isExcludedBySearchOption(object, option);
    }

    /**
     * 후보 선별이 끝난 삼각형 범위에 가속 또는 원본 교차 검사를 적용합니다.
     * 후보 생성·BVH 탐색은 호출자가 담당하며 이 메서드는 교차 연산만 선택합니다.
     *
     * @param {import('three').Mesh} object 후보 범위의 원본 메시
     * @param {URaycasterMeshRangeQuery} candidates 이번 후보 범위와 최근접 결과의 재사용 자료
     * @returns {boolean} 기본 경로로 위임하기 위해 후보 탐색을 중단할지 여부
     *
     * @ignore
     */
    _intersectMeshRange(object, candidates) {
        if (this._useFaster) return this.#fastHitMesh(object, candidates);
        // 일반 모드에는 원본 BVH가 사용하던 삼각형 교차 연산을 그대로 적용합니다.
        return RAY_INTERNAL.raycastMeshRange(candidates);
    }

    /**
     * 검색 목적과 가시성·가속 옵션을 새 설정으로 교체합니다.
     * firstHitOnly를 생략하면 최근접 검색 요청을 해제합니다.
     *
     * @param {URaycasterCO} [options={}] 교체할 검색 설정
     * @returns {this} 현재 광선 검사기
     */
    setParams(options={}){
        this.#userParams = options.params || {};
        this._useVisible = defaultValue(options.usevisible, true);
        this._useFaster = defaultValue(options.useFaster, false);
        this.firstHitOnly = options.firstHitOnly === true;
        this.#cameraAnchor = options.cameraAnchor === true;
        this.params = Object.assign({},  this.#rayParams, this.#userParams);
        return this;
    }

    /**
     * 월드 좌표(EPSG:3857) 광선을 설정하고 이전 직교 화면 검색의 깊이 제한을 해제합니다.
     *
     * @override
     *
     * @param {import("three").Vector3} origin 광선이 시작하는 월드 좌표(EPSG:3857)입니다.
     * @param {import("three").Vector3} direction 정규화된 광선 방향입니다.
     * @returns {this} 현재 광선 검사기입니다.
     */
    set(origin, direction){
        super.set(origin,direction);
        this.#screenRayFar = undefined;
        return this;
    }

    /**
     * 화면 위치의 광선을 설정합니다. 직교 카메라의 near가 음수이면 근거리 평면에서 시작해 보이는 깊이 전체를 검사합니다.
     * 이 경우 교차 거리는 해당 근거리 평면의 광선 시작점을 기준으로 반환합니다.
     *
     * @override
     *
     * @param {import("three").Vector2} coords 화면 위치의 정규화 좌표입니다.
     * @param {import("three").Camera} camera 화면 투영에 사용하는 카메라입니다.
     * @returns {this} 현재 광선 검사기입니다.
     */
    setFromCamera(coords, camera){
        super.setFromCamera(coords, camera);
        this.#screenRayFar = undefined;
        if (camera instanceof OrthographicCamera && camera.near < 0) {
            // 음수 near에서는 카메라 뒤쪽도 표시되므로 카메라 위치에서 시작하면 해당 객체를 놓칩니다.
            this.ray.origin.set(coords.x, coords.y, -1).unproject(camera);
            this.#screenRayFar = localPosition.set(coords.x, coords.y, 1).unproject(camera).distanceTo(this.ray.origin);
        }
        return this;
    }

    /**
     * 객체의 교차 결과에 기존 필터와 거리 정렬을 적용합니다.
     *
     * @override
     *
     * @template {import('three').Object3D} TIntersected
     * @param {import("three").Object3D} object
     * @param {boolean} [recursive=true]
     * @param {Array<import("three").Intersection<TIntersected>>} [result=[]]
     * @param {import('@union3d/core/URaycaster').UIntersectOption} [option={}]
     * @returns {Array<import("three").Intersection<TIntersected>>}
     */
    intersectObject(
        object,
        recursive= true,
        result= [],
        option= {},
    ){
        if (this.isCameraAnchor ? !(object instanceof Object3D) : !checkInstanceType(object)) return result;

        if (this._useVisible && (!object.visible && (!/** @type {UMesh} */(object)._utype || /** @type {UMesh} */(object)._utype !== UDEF.UMESH_TYPE._tile)))
            return result;

        if (this.isCameraAnchor) {
            this.#intersectCameraAnchor(object, result, recursive, option);
        } else if (option && ((option.searchPosition && option.searchRadius)||option.searchFrustum)) {
            const searchPosition = option.searchPosition, searchRadius = option.searchRadius;
            if (recursive) {
                object.traverse((child) => {
                    if (this.#preSearchObject(child, searchPosition, searchRadius,  option.directionVector, option.directionAngle, option.isFaster, option.searchFrustum))
                        this.#uIntersectObject(child, result, false, option);
                });
            } else {
                if (this.#preSearchObject(object, searchPosition, searchRadius, option.directionVector, option.directionAngle, option.isFaster, option.searchFrustum))
                    this.#uIntersectObject(object, result, false, option);
            }
        } else {
            this.#uIntersectObject(object, result, recursive, option);
        }


        // 머터리얼 visible이 false인 경우 결과에서 제외시켜준다.
        for (let i = 0; i < result.length; i++) {
            if (!this.#isVisibleIntersection(result[i])) result.splice(i--, 1);
        }

        result.sort(ascSort);
        return result;
    }

    /**
     * 화면 깊이와 교차 면의 재질 가시성에 기존 후처리 기준을 적용합니다.
     *
     * @param {import('three').Intersection} hit 검사할 교차
     * @returns {boolean} 결과에 유지할 교차 여부
     */
    #isVisibleIntersection(hit) {
        if (this.#screenRayFar !== undefined && hit.distance > this.#screenRayFar) return false;
        const object = hit.object;
        const material = /** @type {import('three').Mesh} */ (object).material;
        if (!object || !material) return false;
        if (hit.face && defined(hit.face.materialIndex)) {
            if (Array.isArray(material)) {
                const index = hit.face.materialIndex;
                const selected = material[index] !== undefined && material[index] !== null ? material[index] : material[0];
                return !selected || selected.visible !== false;
            }
            return material.visible !== false;
        }
        return Array.isArray(material) || material.visible !== false;
    }

    /**
     * 대상별 교차를 병합하고 같은 객체의 중복을 제거합니다.
     *
     * @override
     *
     * @template {import('three').Object3D} TIntersected
     * @param {Array<import("three").Object3D>} objects
     * @param {boolean} recursive
     * @param {Array<import("three").Intersection<TIntersected>>} [result=[]]
     * @param {object} [option] 검색 범위와 제외 조건
     * @returns {Array<import("three").Intersection<TIntersected>>} 객체별 교차 결과
     */
    intersectObjects(
        objects,
        recursive,
        result=[],
        option
    ){
        if (Array.isArray(objects) === false) {
            console.warn('URaycaster.intersectObjects: objects is not an Array.');
            return result;
        }

        const seenObjects = new Set(result.map(intersect => intersect.object));
        for(const object of objects){
            /** @type {Array<import("three").Intersection<TIntersected>>} */ const res= [];
            this.intersectObject(object, recursive, res, option);
            for(const intersect of res){
                /** @type {any} */const object = intersect.object;
                if (object.isMesh) {
                    const point = /** @type {UIntersectPoint} */(intersect.point);
                    const geometry = object.geometry;
                    geometry.classtype === 'UPlaneBufferGeometry'? point.grounded_ = true : point.meshed_ = true;
                }
                if (!seenObjects.has(object)) {
                    seenObjects.add(object);
                    result.push(intersect);
                }
            }
        }
        if (result.length > 0) result.sort(ascSort);
        return result;
    }

    /**
     * 레이어마다 앵커를 검사하고, 대체 표면이 검색을 처리하면 그 자식은 건너뜁니다.
     *
     * @param {import("three").Object3D} object 현재 검색 대상
     * @param {Array<import("three").Intersection>} result 앵커 교차 결과
     * @param {boolean} recursive 하위 객체 검색 여부
     * @param {UIntersectOption} option 검색 범위와 제외 옵션
     */
    #intersectCameraAnchor(object, result, recursive, option) {
        const tile = /** @type {UMesh} */(object)._utype === UDEF.UMESH_TYPE._tile;
        if (this._useVisible && !object.visible && !tile) return;
        const excluded = this._isExcludedBySearchOption(object, option);
        const material = object instanceof Mesh ? object.material : undefined;
        const hiddenMaterial = material && (Array.isArray(material)
            ? material.every(value => value.visible === false) : material.visible === false);
        let propagate = true;
        if (object.layers.test(this.layers) && !excluded && !hiddenMaterial && checkInstanceType(object)) {
            // 기본 3D 타일은 가시성만 검사하는 래퍼이므로 가속 검색에서는 최근접 삼각형 하나만 구합니다.
            const custom = object.raycast !== Object3D.prototype.raycast
                && object.raycast !== Mesh.prototype.raycast && object.raycast !== UMesh.prototype.raycast
                && !(this._useFaster && object.raycast === U3DTilesMesh.prototype.raycast);
            const candidate = !(object instanceof Mesh) || this.#preSearchObject(
                object, option.searchPosition, option.searchRadius, option.directionVector,
                option.directionAngle, option.isFaster, option.searchFrustum,
            );
            if (custom && candidate) {
                // Three.js와 같이 false를 반환한 대체 표면은 원본 삼각형의 재귀 검색을 대신합니다.
                const firstHit = result.length;
                propagate = this.#raycastObject(object, result) !== false;
                // 그룹의 원점과 실제 표면은 다를 수 있어 이번에 반환된 월드 교차점을 검사합니다.
                let retained = firstHit;
                const center = option.searchPosition ?? this.ray.origin;
                for (let i = firstHit; i < result.length; i++) {
                    const hit = result[i];
                    if (!hit.object.layers.test(this.layers) || hit.distance < this.near || hit.distance > this.far) continue;
                    if (option.searchFrustum && !option.searchFrustum.containsPoint(hit.point)) continue;
                    if (option.searchRadius !== undefined && hit.point.distanceTo(center) > option.searchRadius) continue;
                    if (option.directionVector && option.directionAngle !== undefined &&
                        !withinSearchDirection(hit.point, center, option.directionVector, option.directionAngle)) continue;
                    result[retained++] = hit;
                }
                result.length = retained;
            } else if (!custom && candidate) {
                this.#uIntersectObject(object, result, false, option);
            }
        }
        if (recursive && propagate) {
            for (const child of object.children) this.#intersectCameraAnchor(child, result, true, option);
        }
    }

    /**
     * 객체의 교차 함수를 호출하고 후처리에 필요한 후보를 보존합니다.
     * 앵커 또는 숨긴 재질을 포함하는 메시에서는 전체 교차를 구한 뒤 기존 필터를 적용합니다.
     *
     * @param {import('three').Object3D} object 교차를 검사할 객체
     * @param {Array<import('three').Intersection>} result 교차를 추가할 배열
     * @returns {boolean | void} 객체 교차 함수의 하위 검색 전파 결과
     */
    #raycastObject(object, result) {
        const raycast = /** @type {(raycaster:import('three').Raycaster,hits:Array<import('three').Intersection>)=>boolean|void} */ (object.raycast);
        const material = object instanceof Mesh ? object.material : undefined;
        const needsAllHits = this.isCameraAnchor
            || (Array.isArray(material) && material.some(mat => mat?.visible === false));
        if (!this.firstHitOnly) return raycast.call(object, this, result);
        if (!needsAllHits) return raycast.call(object, this, result);

        // 최근접 후보가 후처리에서 탈락해도 뒤의 유효한 교차를 찾을 수 있어야 합니다.
        const firstHitOnly = this.firstHitOnly;
        this.firstHitOnly = false;
        try {
            return raycast.call(object, this, result);
        } finally {
            this.firstHitOnly = firstHitOnly;
        }
    }

    /**
     * 월드 경계 구와 기본 메시의 BVH 경계로 광선 교차 후보를 선별합니다.
     *
     * @param {import("three").Object3D} object
     * @param {import("three").Vector3} [searchPosition]
     * @param {number} [searchRadius]
     * @param {import("three").Vector3} [directionVector]
     * @param {number} [directionAngle]
     * @param {boolean} [isFaster]
     * @param {import("three").Frustum} [searchFrustum]
     * @returns {boolean} 사전 검색 조건 통과 여부
     *
     * @ignore
     */
    #preSearchObject(
        object,
        searchPosition,
        searchRadius,
        directionVector,
        directionAngle,
        isFaster,
        searchFrustum,
    ) {
        // 인스턴스 메시인 경우 그냥 리턴
        if (/** @type {any} */(object).isInstancedMesh || /** @type {any} */(object).isInstancedMesh2) return true;

        const geometry = /** @type {any} */(object).geometry;
        const material = /** @type {any} */(object).material;
        if (!geometry || !material || !geometry.getAttribute('position') || !object.matrixWorld) {
            return false;
        }

        if(searchFrustum && !searchFrustum.intersectsObject(object)){
            return false;
        }

        if(!searchPosition || !searchRadius) return true;

        if (!geometry.boundingSphere) {
            geometry.computeBoundingSphere();
        }

        targetPosition.copy(geometry.boundingSphere.center).applyMatrix4(object.matrixWorld);

        // AᵀA의 최대 절댓값 행 합으로 확대율을 감싸면 부모의 비균일 스케일과
        // 자식 회전이 결합한 전단에서도 실제 표면보다 작은 구로 후보를 제외하지 않습니다.
        const e = object.matrixWorld.elements;
        const scaleXSquared = e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
        const scaleYSquared = e[4] * e[4] + e[5] * e[5] + e[6] * e[6];
        const scaleZSquared = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
        const xy = Math.abs(e[0] * e[4] + e[1] * e[5] + e[2] * e[6]);
        const xz = Math.abs(e[0] * e[8] + e[1] * e[9] + e[2] * e[10]);
        const yz = Math.abs(e[4] * e[8] + e[5] * e[9] + e[6] * e[10]);
        const worldRadius = geometry.boundingSphere.radius * Math.sqrt(Math.max(
            scaleXSquared + xy + xz,
            scaleYSquared + xy + yz,
            scaleZSquared + xz + yz,
        ));

        if (targetPosition.distanceTo(searchPosition) > (worldRadius + searchRadius)) {
            return false;
        }

        if (directionVector && directionAngle && !withinSearchDirection(targetPosition, searchPosition, directionVector, directionAngle)) return false;

        if (isFaster) {
            localPosition.subVectors(targetPosition, this.ray.origin);
            localPosition.projectOnVector(this.ray.direction).add(this.ray.origin);
            if (localPosition.distanceTo(targetPosition) > worldRadius + 50) {
                return false;
            }

            const mesh = object instanceof Mesh ? object : undefined;
            const boundsTree = geometry.boundsTree;
            if ((!this._useFaster || UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE) && this.firstHitOnly && mesh
                && typeof boundsTree?.getBoundingBox === 'function'
                && !/** @type {any} */(mesh).isSkinnedMesh && !geometry.morphAttributes?.position?.length
                && mesh.getVertexPosition === Mesh.prototype.getVertexPosition
                && Reflect.get(mesh, '_computeIntersections') === Reflect.get(Mesh.prototype, '_computeIntersections')
                && (mesh.raycast === Mesh.prototype.raycast || mesh.raycast === UMesh.prototype.raycast)) {
                // refit 후 geometry.boundingBox가 남아 있어도 현재 BVH 전체를 포함하는 경계를 사용합니다.
                // 월드 AABB에서 공간 교차만 검사하므로 로컬 t와 월드 거리 단위가 섞이지 않습니다.
                boundsTree.getBoundingBox(TEMP_RAYCAST_BOX);
                TEMP_RAYCAST_BOX.applyMatrix4(mesh.matrixWorld);
                const worldPadding = Math.max(1, Math.abs(TEMP_RAYCAST_BOX.min.x), Math.abs(TEMP_RAYCAST_BOX.min.y),
                    Math.abs(TEMP_RAYCAST_BOX.min.z), Math.abs(TEMP_RAYCAST_BOX.max.x), Math.abs(TEMP_RAYCAST_BOX.max.y),
                    Math.abs(TEMP_RAYCAST_BOX.max.z)) * Number.EPSILON * 16;
                TEMP_RAYCAST_BOX.expandByScalar(worldPadding);
                if (!this.ray.intersectsBox(TEMP_RAYCAST_BOX)) return false;
            }
        }
        return true;
    }

    /**
     * @param {import("three").Object3D} object
     * @param {Array<import('three').Intersection>} result
     * @param {boolean} recursive
     * @param {UIntersectOption} option
     *
     * @ignore
     */
    #uIntersectObject(object, result, recursive, option) {
        if (this._useVisible) {
            if (!object.visible && ( !/** @type {any} */(object)._utype || /** @type {any} */(object)._utype !== UDEF.UMESH_TYPE._tile ))
            return;
        }

        if (!checkInstanceType(object)) return;

        if (this._isExcludedBySearchOption(object, option)) return;
        const test = false;
        // 기본 3D 타일은 visible일 때만 Mesh.raycast를 호출하므로 표시된 타일만 가속합니다.
        // 숨긴 타일은 원래 함수에 맡겨 usevisible을 꺼도 표면을 제외하고 자식 검색은 이어갑니다.
        // 인스턴스·스킨·사용자 정의 교차도 각 객체의 구현을 유지합니다.
        if (this._useFaster && object instanceof Mesh
            && !Reflect.get(object, 'isSkinnedMesh')
            && !Reflect.get(object, 'isInstancedMesh')
            && !Reflect.get(object, 'isInstancedMesh2')
            && object.getVertexPosition === Mesh.prototype.getVertexPosition
            && Reflect.get(object, '_computeIntersections') === Reflect.get(Mesh.prototype, '_computeIntersections')
            && (object.raycast === Mesh.prototype.raycast || object.raycast === UMesh.prototype.raycast
                || (object.visible && object.raycast === U3DTilesMesh.prototype.raycast))) {
            // searchRadius는 후보 선별에만 사용하고 실제 교차 범위는 기본 경로의 near/far를 따릅니다.
            const hit = this.#fastHitMesh(object);
            if (hit){
                result.push(hit);
                if(test){
                    /** @type {import('three').Intersection[]} */const tmp = [];
                    object.raycast(this, tmp);
                    if (tmp.length > 0) tmp.sort((a, b) => a.distance - b.distance); // ← 정렬 추가
                    const threeHit = tmp[0];

                    if (!!hit !== !!threeHit) {
                        console.warn('→ 한쪽만 HIT');
                    } else {
                        const distDiff = _n(Math.abs(hit.distance - threeHit.distance));
                        const pointDiff = _n(_v3diff(hit.point, threeHit.point));
                        const uvDiff = _n(_v2diff(hit.uv, threeHit.uv));
                        const faceSame = hit.faceIndex === threeHit.faceIndex;

                        const pass =
                            distDiff < _EPS_DIST &&
                            pointDiff < _EPS_POS &&
                            (Number.isNaN(uvDiff) || uvDiff < _EPS_UV) &&
                            (threeHit.faceIndex == null || faceSame);

                        if(!pass) {
                            console.groupCollapsed('[uIntersectObject][compare]', object.name || object.uuid);
                            console.table({
                                distDiff,
                                pointDiff,
                                uvDiff,
                                faceSame,
                                fastFace: hit.faceIndex,
                                threeFace: threeHit.faceIndex
                        });
                            console.log('❌ FAIL');
                            console.groupEnd();

                        }
                    }
                }
            }
        } else {
            this.#raycastObject(object, result);
        }

        if (recursive) {
            for (let i = 0; i < object.children.length; i++) {
                this.#uIntersectObject(object.children[i], result, true, option);
            }
        }
    }

    /**
     * 선별된 삼각형을 원본과 같은 판정 기준의 경량 수식으로 검사합니다.
     *
     * @param {URaycasterMeshRangeQuery} candidates 후보 범위와 최근접 결과
     * @returns {boolean} 원본 교차 처리로 위임하기 위해 탐색을 중단할지 여부
     */
    #raycastTrianglesLocal(candidates) {
        // 후보 선별과 분리된 직접 스칼라 교차 구현을 실행합니다.
        return RAY_INTERNAL.raycastTrianglesLocal(candidates);
    }

    /**
     * 일반 메시 검색에서 최근접 교차를 반환합니다.
     *
     * @overload
     * @param {import('three').Mesh} obj 원본 메시
     * @returns {import('three').Intersection | undefined} 최근접 교차 또는 미교차
     */
    /**
     * 이미 선별한 삼각형 범위를 직접 검사합니다.
     *
     * @overload
     * @param {import('three').Mesh} obj 원본 메시
     * @param {URaycasterMeshRangeQuery} candidates 후보 범위와 최근접 결과
     * @returns {boolean} 기본 경로로 위임할지 여부
     */
    /**
     * 기본 Mesh.raycast와 같은 기준으로 표시 가능한 최근접 교차를 구합니다.
     * 후보 범위가 제공되면 BVH를 다시 탐색하지 않고 해당 삼각형을 직접 검사합니다.
     * 일반 검색의 BVH 모드는 기존 메시 교차에 위임합니다.
     *
     * @param {import('three').Mesh} obj 기본 정점 조회와 메시 교차 구현을 사용하는 메시
     * @param {URaycasterMeshRangeQuery} [candidates] 별도 후보 선별이 끝난 범위
     * @returns {import('three').Intersection | boolean | undefined} 일반 검색 결과 또는 후보 검색의 중단 여부
     */
    #fastHitMesh(obj, candidates) {
        // 후보를 만든 분석 계층과 분리된 공통 직접 삼각형 검사만 실행합니다.
        if (candidates) return this.#raycastTrianglesLocal(candidates);
        const geometry = obj.geometry;
        const materials = obj.material;
        if (materials === undefined || !geometry.attributes.position) return;

        if (UDEF.BOUNDING_METHOD === UDEF.BOUNDING_TYPE.TREE && !geometry.morphAttributes.position) {
            /** @type {Array<import('three').Intersection>} */ const hits = [];
            const firstHitOnly = this.firstHitOnly;
            this.firstHitOnly = true;
            try {
                this.#raycastObject(obj, hits);
                /** @type {import('three').Intersection | undefined} */ let closest;
                for (const hit of hits) {
                    if (this.#isVisibleIntersection(hit) && (!closest || hit.distance < closest.distance)) closest = hit;
                }
                return closest;
            } finally {
                this.firstHitOnly = firstHitOnly;
            }
        }

        const near = this.near, far = this.far;
        if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
        const boundingSphere = geometry.boundingSphere;
        if (!boundingSphere) return;
        TEMP_RAYCAST_SPHERE.copy(boundingSphere).applyMatrix4(obj.matrixWorld);
        _RAY_LOCAL.copy(this.ray).recast(near);
        if (!TEMP_RAYCAST_SPHERE.containsPoint(_RAY_LOCAL.origin)) {
            if (_RAY_LOCAL.intersectSphere(TEMP_RAYCAST_SPHERE, _PT_WORLD) === null) return;
            if (_RAY_LOCAL.origin.distanceToSquared(_PT_WORLD) > (far - near) ** 2) return;
        }

        _LOCAL_MAT.copy(obj.matrixWorld).invert();
        _RAY_LOCAL.copy(this.ray).applyMatrix4(_LOCAL_MAT);
        if (geometry.boundingBox !== null && !_RAY_LOCAL.intersectsBox(geometry.boundingBox)) return;

        const index = geometry.index;
        const position = geometry.attributes.position;
        // 기본 속성 조회와 같은 값을 읽는 배열만 직접 참조합니다.
        const positions = position instanceof BufferAttribute && position.itemSize === 3 && !position.normalized
            && position.getX === BufferAttribute.prototype.getX && position.getY === BufferAttribute.prototype.getY
            && position.getZ === BufferAttribute.prototype.getZ && !geometry.morphAttributes.position ? position.array : null;
        const indices = index instanceof BufferAttribute && index.itemSize === 1 && !index.normalized
            && index.getX === BufferAttribute.prototype.getX ? index.array : null;
        const drawRange = geometry.drawRange;
        const maxCount = index !== null ? index.count : position.count;
        let localX = 0, localY = 0, localZ = 0;
        let worldX = 0, worldY = 0, worldZ = 0;
        let closestDistance = Infinity;
        let closestFaceIndex = -1, closestMaterialIndex = 0;
        let closestA = 0, closestB = 0, closestC = 0;

        // 기본 배열은 동일한 스칼라 수식을 사용하고 사용자 정점·인덱스 조회는 기존 경로에 맡깁니다.
        /** @type {URaycasterMeshRangeQuery | null} */
        let scalarQuery = (positions instanceof Float32Array || positions instanceof Float64Array)
            && (index === null || indices instanceof Uint8Array || indices instanceof Uint16Array || indices instanceof Uint32Array)
            && _RAY_LOCAL.intersectTriangle === RAY_INTERSECT_TRIANGLE ? {
                geometry, positions, indices: /** @type {Uint8Array | Uint16Array | Uint32Array | null} */ (indices), indirect: null,
                offset: 0, count: 0, side: FrontSide, materialIndex: 0, distanceOnly: true, hasNormal: false,
                worldDistance: true, stopAtNear: false, ray: _RAY_LOCAL, worldMatrix: obj.matrixWorld, worldOrigin: this.ray.origin,
                point: _PT_LOCAL, worldPoint: _PT_WORLD, closestPoint: new Vector3(), near, far,
                closestDistance: Infinity, closestTriangle: -1, closestSide: FrontSide, closestMaterialIndex: 0,
                intersection: null, fallback: false, ambiguous: false,
            } : null;

        /**
         * 기본 경로와 같은 정점·면 방향·거리 기준으로 한 재질 구간을 검사합니다.
         *
         * @param {number} start 첫 인덱스 또는 정점 번호
         * @param {number} end 마지막 번호 다음 값
         * @param {import('three').Material} material 구간 재질
         * @param {number} materialIndex 결과 면의 재질 번호
         */
        const intersectRange = (start, end, material, materialIndex) => {
            if (!(start < end)) return;
            // 숨긴 최근접 면을 나중에 버리면서 뒤의 유효한 면까지 잃지 않도록 선택 전에 제외합니다.
            if (material.visible === false) return;
            const side = material.side;
            if (scalarQuery && Number.isInteger(start / 3) && Number.isInteger(end / 3)
                && (side === FrontSide || side === BackSide || side === DoubleSide)) {
                scalarQuery.offset = start / 3;
                scalarQuery.count = (end - start) / 3;
                scalarQuery.side = side;
                scalarQuery.materialIndex = materialIndex;
                // 앞선 특수 범위에서 선택한 최근접 점도 이번 기본 범위의 선택 기준으로 유지합니다.
                scalarQuery.closestDistance = closestDistance;
                scalarQuery.closestPoint.set(localX, localY, localZ);
                if (!this.#raycastTrianglesLocal(scalarQuery)) {
                    if (scalarQuery.closestDistance < closestDistance) {
                        closestDistance = scalarQuery.closestDistance;
                        localX = scalarQuery.closestPoint.x; localY = scalarQuery.closestPoint.y; localZ = scalarQuery.closestPoint.z;
                        _PT_WORLD.copy(scalarQuery.closestPoint).applyMatrix4(obj.matrixWorld);
                        worldX = _PT_WORLD.x; worldY = _PT_WORLD.y; worldZ = _PT_WORLD.z;
                        closestFaceIndex = scalarQuery.closestTriangle;
                        closestMaterialIndex = scalarQuery.closestMaterialIndex;
                        const first = closestFaceIndex * 3;
                        closestA = indices ? indices[first] : first;
                        closestB = indices ? indices[first + 1] : first + 1;
                        closestC = indices ? indices[first + 2] : first + 2;
                    }
                    return;
                }
                // 비정상 수치가 섞인 범위는 기존 조회·선택 순서로 다시 처리합니다.
                scalarQuery = null;
            }
            for (let i = start; i < end; i += 3) {
                const a = indices ? indices[i] : index !== null ? index.getX(i) : i;
                const b = indices ? indices[i + 1] : index !== null ? index.getX(i + 1) : i + 1;
                const c = indices ? indices[i + 2] : index !== null ? index.getX(i + 2) : i + 2;
                if (positions) {
                    const a3 = a * 3, b3 = b * 3, c3 = c * 3;
                    _A.set(positions[a3], positions[a3 + 1], positions[a3 + 2]);
                    _B.set(positions[b3], positions[b3 + 1], positions[b3 + 2]);
                    _C.set(positions[c3], positions[c3 + 1], positions[c3 + 2]);
                } else {
                    obj.getVertexPosition(a, _A);
                    obj.getVertexPosition(b, _B);
                    obj.getVertexPosition(c, _C);
                }

                // 설치된 Three.js의 모서리·시작점 판정을 그대로 사용하며 음수 스케일도 별도로 뒤집지 않습니다.
                const intersection = side === BackSide
                    ? _RAY_LOCAL.intersectTriangle(_C, _B, _A, true, _PT_LOCAL)
                    : _RAY_LOCAL.intersectTriangle(_A, _B, _C, side === FrontSide, _PT_LOCAL);
                if (intersection === null) continue;
                _PT_WORLD.copy(_PT_LOCAL).applyMatrix4(obj.matrixWorld);
                const distance = this.ray.origin.distanceTo(_PT_WORLD);
                if (distance < near || distance > far) continue;
                if (distance >= closestDistance) continue;

                closestDistance = distance;
                localX = _PT_LOCAL.x; localY = _PT_LOCAL.y; localZ = _PT_LOCAL.z;
                worldX = _PT_WORLD.x; worldY = _PT_WORLD.y; worldZ = _PT_WORLD.z;
                closestFaceIndex = Math.floor(i / 3);
                closestMaterialIndex = materialIndex;
                closestA = a; closestB = b; closestC = c;
            }
        };

        if (Array.isArray(materials)) {
            for (const group of geometry.groups) {
                const materialIndex = /** @type {number} */ (group.materialIndex);
                const start = Math.max(group.start, drawRange.start);
                const end = Math.min(maxCount, Math.min(group.start + group.count, drawRange.start + drawRange.count));
                intersectRange(start, end, materials[materialIndex], materialIndex);
            }
        } else {
            intersectRange(Math.max(0, drawRange.start), Math.min(maxCount, drawRange.start + drawRange.count), materials, 0);
        }
        if (closestFaceIndex < 0) return;

        obj.getVertexPosition(closestA, _A);
        obj.getVertexPosition(closestB, _B);
        obj.getVertexPosition(closestC, _C);
        _PT_LOCAL.set(localX, localY, localZ);
        Triangle.getBarycoord(_PT_LOCAL, _A, _B, _C, _BARY);
        /** @type {import('three').Intersection} */
        const hit = {
            object: obj,
            point: new Vector3(worldX, worldY, worldZ),
            distance: closestDistance,
            faceIndex: closestFaceIndex,
            face: {
                a: closestA, b: closestB, c: closestC,
                normal: Triangle.getNormal(_A, _B, _C, new Vector3()),
                materialIndex: closestMaterialIndex,
            },
            barycoord: _BARY.clone(),
        };
        const uv = geometry.attributes.uv;
        const uv1 = geometry.attributes.uv1;
        const normal = geometry.attributes.normal;
        if (uv) hit.uv = Triangle.getInterpolatedAttribute(uv, closestA, closestB, closestC, _BARY, new Vector2());
        if (uv1) hit.uv1 = Triangle.getInterpolatedAttribute(uv1, closestA, closestB, closestC, _BARY, new Vector2());
        if (normal) {
            hit.normal = Triangle.getInterpolatedAttribute(normal, closestA, closestB, closestC, _BARY, new Vector3());
            if (hit.normal.dot(_RAY_LOCAL.direction) > 0) hit.normal.multiplyScalar(-1);
        }
        return hit;
    }
}

/**
 * @param {import('three').Intersection} a
 * @param {import('three').Intersection} b
 * @return {number}
 *
 * @ignore
 */
function ascSort(a, b) {
    return a.distance - b.distance;
}

/**
 * @param {object} obj
 * @return {boolean}
 *
 * @ignore
 */
function checkInstanceType(obj) {
    if (obj instanceof LineSegments) {
        return false;
    } else {
        return obj instanceof UGroup ||
            obj instanceof UMesh ||
            obj instanceof U3dGeometry ||
            obj instanceof UScene ||
            obj instanceof Group ||
            obj instanceof Mesh ||
            obj instanceof Object3D
    }
}

/**
 * 검색 위치의 수평 방위각을 비교합니다. 검색 중심과 같은 수평 위치는 모든 방향에 포함됩니다.
 *
 * @param {import('three').Vector3} point 검사할 위치
 * @param {import('three').Vector3} center 검색 중심
 * @param {import('three').Vector3} direction 검색 방향
 * @param {number} angle 허용하는 최대 수평각(도)
 * @returns {boolean} 지정한 방향 범위 안에 있는지 여부
 */
function withinSearchDirection(point, center, direction, angle) {
    const x = point.x - center.x, y = point.y - center.y;
    if (x === 0 && y === 0) return true;
    const dot = x * direction.x + y * direction.y;
    const cross = x * direction.y - y * direction.x;
    return Math.atan2(Math.abs(cross), dot) * 180 / Math.PI <= angle;
}

const _EPS_DIST = 1e-3, _EPS_POS = 1e-3, _EPS_UV = 1e-3;

/**
 * @param {number} x
 * @return {number}
 *
 * @private
 * @ignore
 */
function _n(x){ return Number(x.toFixed(6)); }

/**
 * @param {import("three").Vector2} [a]
 * @param {import("three").Vector2} [b]
 *
 * @private
 * @ignore
 */
function _v2diff(a, b){
    if (!a || !b) return a===b ? 0 : NaN;
    return a.clone().sub(b).length();
}

/**
 * @param {import("three").Vector3} a
 * @param {import("three").Vector3} b
 * @return {number}
 *
 * @private
 * @ignore
 */
function _v3diff(a, b){
    return a.clone().sub(b).length();
}

export {URaycaster};
